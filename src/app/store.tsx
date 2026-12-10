import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { db } from '../core/db';
import { uid } from '../core/ids';
import { DEFAULT_SETTINGS, type Asset, type AssetKind, type Project, type Settings } from '../core/types';

export interface Toast {
  id: string;
  text: string;
  tone: 'ok' | 'error' | 'info';
}

interface StudioContextValue {
  ready: boolean;
  settings: Settings;
  updateSettings: (patch: Partial<Settings>) => Promise<void>;
  assets: Asset[];
  projects: Project[];
  saveProject: (project: Project) => Promise<void>;
  removeProject: (id: string) => Promise<void>;
  addAsset: (input: { kind: AssetKind; blob: Blob; name: string; width?: number; height?: number; durationMs?: number; meta?: Record<string, string | number> }) => Promise<Asset>;
  removeAsset: (id: string) => Promise<void>;
  getAsset: (id: string) => Asset | undefined;
  toasts: Toast[];
  notify: (text: string, tone?: Toast['tone']) => void;
}

const StudioContext = createContext<StudioContextValue | null>(null);

export function StudioProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      // Each store loads independently: one failing store must not blank the others.
      const [storedSettings, storedAssets, storedProjects] = await Promise.all([
        db.getSettings().catch(() => undefined),
        db.allAssets().catch(() => [] as Asset[]),
        db.allProjects().catch(() => [] as Project[]),
      ]);
      if (cancelled) return;
      if (storedSettings?.value) setSettings({ ...DEFAULT_SETTINGS, ...storedSettings.value });
      setAssets(storedAssets.sort((a, b) => b.createdAt - a.createdAt));
      setProjects(storedProjects.sort((a, b) => b.updatedAt - a.updatedAt));
      setReady(true);
    })();
    return () => {
      cancelled = true;
      timers.current.forEach((timer) => window.clearTimeout(timer));
    };
  }, []);

  const notify = useCallback((text: string, tone: Toast['tone'] = 'info') => {
    const id = uid('toast');
    setToasts((current) => [...current, { id, text, tone }]);
    const timer = window.setTimeout(() => setToasts((current) => current.filter((toast) => toast.id !== id)), 5200);
    timers.current.push(timer);
  }, []);

  const updateSettings = useCallback(async (patch: Partial<Settings>) => {
    setSettings((current) => {
      const next = { ...current, ...patch };
      void db.putSettings(next);
      return next;
    });
  }, []);

  const saveProject = useCallback(async (project: Project) => {
    const stamped = { ...project, updatedAt: Date.now() };
    await db.putProject(stamped);
    setProjects((current) => {
      const others = current.filter((item) => item.id !== stamped.id);
      return [stamped, ...others].sort((a, b) => b.updatedAt - a.updatedAt);
    });
  }, []);

  const removeProject = useCallback(async (id: string) => {
    await db.deleteProject(id);
    setProjects((current) => current.filter((item) => item.id !== id));
  }, []);

  const addAsset = useCallback<StudioContextValue['addAsset']>(async (input) => {
    const asset: Asset = {
      id: uid('asset'),
      kind: input.kind,
      name: input.name,
      mime: input.blob.type || 'application/octet-stream',
      blob: input.blob,
      width: input.width,
      height: input.height,
      durationMs: input.durationMs,
      createdAt: Date.now(),
      meta: input.meta,
    };
    await db.putAsset(asset);
    setAssets((current) => [asset, ...current]);
    return asset;
  }, []);

  const removeAsset = useCallback(async (id: string) => {
    await db.deleteAsset(id);
    setAssets((current) => current.filter((asset) => asset.id !== id));
  }, []);

  const getAsset = useCallback((id: string) => assets.find((asset) => asset.id === id), [assets]);

  const value = useMemo<StudioContextValue>(
    () => ({
      ready,
      settings,
      updateSettings,
      assets,
      projects,
      saveProject,
      removeProject,
      addAsset,
      removeAsset,
      getAsset,
      toasts,
      notify,
    }),
    [ready, settings, updateSettings, assets, projects, saveProject, removeProject, addAsset, removeAsset, getAsset, toasts, notify],
  );

  return <StudioContext.Provider value={value}>{children}</StudioContext.Provider>;
}

export function useStudio(): StudioContextValue {
  const context = useContext(StudioContext);
  if (!context) throw new Error('useStudio must be used inside StudioProvider');
  return context;
}
