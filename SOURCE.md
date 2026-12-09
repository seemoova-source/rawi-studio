# SOURCE - code of Rawi Studio

> Same files as the project. The real project builds with Vite (see README.md).

## ARCHITECTURE.md
```md
# ARCHITECTURE

## Shape

Client-only React 19 + TypeScript app built with Vite. No backend, no database server: the
browser is the runtime, IndexedDB is the database, and every model call goes straight from the
browser to the free provider (both endpoints send CORS headers).

```
UI (features/*)  ->  core/*  ->  providers/*  ->  free model APIs
      |                 |
      |                 +->  db.ts (IndexedDB: projects, assets, settings)
      +->  render/*  ->  canvas -> WebCodecs (H.264) -> mp4-muxer -> Blob
```

## Layers

| Layer | Files | Responsibility |
| --- | --- | --- |
| Domain | core/types.ts, core/ids.ts | Project / Scene / Asset / Settings models, style presets |
| Persistence | core/db.ts | Typed IndexedDB wrapper, one store per entity, blobs kept as Blobs |
| Planning | core/planner.ts, core/prompts.ts | Idea to scene plan via the free text model, with a deterministic fallback; prompt composition per style |
| Scheduling | core/queue.ts | Serial queue with minimum spacing, retry-after honouring, abort support |
| Providers | providers/pollinations.ts, providers/cloudflare.ts | Two interchangeable image providers behind one ImageProvider interface |
| Rendering | render/timeline.ts, render/draw.ts, render/video.ts, render/poster.ts | Pure timeline math, canvas primitives, MP4 encoding, poster export |
| Quality | render/quality.ts | Laplacian-variance sharpness score used to pick the best of two candidates |
| UI | ui/kit.tsx, ui/AssetImage.tsx, features/* | Design-system primitives and the seven screens |

## Data flow of one video

1. buildPlan() asks the text model for strict JSON (title, caption, hashtags, scenes), strips code
   fences, validates, and falls back to fallbackPlan() on any failure.
2. StudioPage persists a Project to IndexedDB immediately, so a refresh never loses work.
3. runQueue() generates one image per scene, spacing requests by settings.imageIntervalMs
   (default 47 s, just above the provider's 45 s per-IP limit). A ProviderError carrying
   retryAfterMs is retried after the provider's own delay.
4. Each image is stored as an Asset (Blob) and the scene records imageAssetId.
5. renderVideo() builds a Timeline (intro 2.2 s + N x scene + outro 2.4 s), draws each frame with
   drawFrame(), encodes it with VideoEncoder (H.264, 8 Mbps, 30 fps) and muxes to MP4.
   MediaRecorder is the fallback when WebCodecs is unavailable.
6. The MP4 becomes an Asset and is downloadable from the studio and the library.

## Decisions worth knowing

- Single-file build. vite-plugin-singlefile inlines JS, CSS and the Arabic fonts into one
  dist/index.html, so the app can be hosted on GitHub Pages with no build step on the server.
- Fonts bundled, not fetched. Amiri (headings) and Cairo (UI) come from @fontsource, so the look
  survives a blocked Google Fonts or an offline device. Canvas rendering waits for
  document.fonts.ready before drawing Arabic text.
- Pacing is a setting, not a constant. The 45 s limit is a provider rule; the queue treats it as
  configuration so a keyed route can run faster without code changes.
- Candidate picking is local. Choosing the best image needs no second model: a sharpness score on
  a 128x128 copy is cheap, deterministic and testable.
- No credentials, ever. The app never asks for a social login; publishing is a manual
  copy-and-upload step until a platform integration is agreed.

## Testing

npm test runs vitest over the pure layers: timeline layout and crossfades, queue ordering, retry
and abort, prompt composition, and the planner fallback (15 tests). The rendered output was
verified end to end in a headless Chrome run: 3 scenes, 3 images, 498 frames, a 16.6 s
1080x1920 H.264 MP4.
```

## README.md
```md
# استوديو الروائي — Rawi Studio

مصنع محتوى عربي خاص بحمدي خالد: تكتب الفكرة أو تلصق نص من رواية، فيطلع مشاهد وصور، ثم فيديو ريلز عمودي 1080×1920 بمونتاج ونص متحرك، وملف MP4 جاهز للتنزيل. كل ده من المتصفح على الموبايل أو الكمبيوتر، بنماذج مجانية ومن غير أي كريدت مدفوع.

**التطبيق شغّال:** https://seemoova-source.github.io/rawi-studio/

## المميزات

| القسم | إيه اللي بيعمله |
| --- | --- |
| الاستوديو | فكرة/نص → خطة مشاهد (كابشن عربي + وصف بصري إنجليزي) → صور → فيديو MP4 |
| الصور | وصف واحد بعدة ستايلات (سينمائي، أنمي، واقعي، فانتازيا، نوار، حبر عربي) |
| الأغلفة | غلاف رواية 1080×1600، بوستر 1080×1350، ستوري 1080×1920 — إطار ذهبي وتصدير PNG |
| النصوص | كابشن + هاشتاجات، إعادة صياغة، تكثيف، عناوين، برومبت بصري |
| المكتبة | كل ملف اتعمل محفوظ على الجهاز مع إعادة تنزيل وحذف |
| النشر | كابشن جاهز للنسخ + روابط المنصات (النشر التلقائي مرحلة تانية) |

## النماذج المجانية المستخدمة (متحقَّق منها ٩ ديسمبر ٢٠٢٦)

| النموذج | الاستخدام | الترخيص / الاستخدام التجاري | الحدود | مفتاح؟ |
| --- | --- | --- | --- | --- |
| Pollinations — صور (`image.pollinations.ai`) | توليد صور المشاهد | موديل Sana برخصة Apache 2.0 (ترخيص الأوزان اتغيّر لـ Apache 2.0 في ٣١ يوليو ٢٠٢٦) — الاستخدام التجاري مسموح. شروط Pollinations بتقول صراحة «Model licences vary; verify before commercial use» | صورة واحدة كل ٤٥ ثانية لكل IP، أقصى دقة ≈ 0.59 ميجابكسل (≈576×1024 عمودي) | لا |
| Pollinations — نصوص (`text.pollinations.ai`) | خطة المشاهد والكابشن والهاشتاجات | نفس الشروط؛ المخرجات ملك المستخدم («You retain all rights to data you submit») | ١٠٠ رد يوميًا في الطبقة المجانية | لا |
| Cloudflare Workers AI — `@cf/black-forest-labs/flux-1-schnell` | بديل أعلى دقة للصور | أوزان FLUX.1 schnell برخصة Apache 2.0 — الاستخدام التجاري مسموح | ١٠٠٠٠ نيورون يوميًا مجانًا (≈٥٠ صورة 512²) | نعم (حساب Cloudflare مجاني + توكن) |
| مولّد الفيديو | مونتاج وتجميع الفيديو | كود التطبيق نفسه (canvas + WebCodecs + mp4-muxer برخصة MIT) | لا حدود، بيشتغل على جهازك | لا |

**ملاحظة صريحة:** مفيش نموذج توليد فيديو بالـ text-to-video متاح مجانًا من غير حساب ومفتاح في ديسمبر ٢٠٢٦ — اللي موجود كله تجارب مؤقتة أو حصص صغيرة على منصات محتاجة تسجيل (CogVideoX-Flash على منصة Zhipu، BytePlus، إلخ). عشان كده الفيديو هنا بيتبني من صور حقيقية + حركة كاميرا (Ken Burns) + نص متحرك + انتقالات، وبيترمّز MP4 على الجهاز بـ WebCodecs — نتيجة قابلة للنشر على إنستجرام/تيك توك من غير أي تكلفة.

## إزاي بيشتغل

1. **الفكرة → خطة**: نموذج النصوص المجاني بيرجّع JSON فيه عنوان، كابشن، هاشتاجات، ومشاهد (كابشن عربي قصير + وصف بصري إنجليزي). لو النموذج وقع، فيه خطة بديلة محلية من غير إنترنت.
2. **الصور**: كل مشهد بيتولّد عبر طابور متسلسل بيحترم حد الـ ٤٥ ثانية (وبعيد المحاولة تلقائيًا مع `retry-after`). لو «مرشحين لكل مشهد = ٢»، بيختار الأحسن بدرجة حِدّة (variance of Laplacian).
3. **الفيديو**: الإطارات بترسم على canvas (حركة كاميرا، تعتيم سفلي، نص عربي بيظهر كلمة كلمة، علامة مائية، كارت بداية ونهاية) وبتترمّز H.264 وتتجمّع في MP4 عبر `mp4-muxer`. لو المتصفح مش بيدعم WebCodecs، فيه مسار احتياطي بـ MediaRecorder.

## التشغيل محليًا

```bash
npm install
npm run dev      # تطوير
npm test         # ١٥ اختبار وحدة
npm run build    # يطلع dist/index.html واحد جاهز للنشر
```

## البنية

```
src/
  core/        الأنواع، التخزين (IndexedDB)، المخطط، الطابور، البرومبتات
  providers/   Pollinations (بدون مفتاح) و Cloudflare Workers AI
  render/      الخط الزمني، الرسم على canvas، ترميز MP4، الأغلفة، تقييم جودة الصور
  ui/          مكوّنات الواجهة المشتركة
  features/    الاستوديو، الصور، الأغلفة، النصوص، المكتبة، النشر، الإعدادات
tests/         اختبارات vitest
```

التفاصيل الكاملة في `ARCHITECTURE.md`، والكود كامل في `SOURCE.md`.

## الخصوصية

مفيش سيرفر بيشوف حاجة: المشاريع والصور والفيديو متخزنة في متصفح جهازك (IndexedDB)، والطلبات بتروح مباشرة من المتصفح لمزوّد النموذج. مفيش أي بيانات دخول لأي منصة، ومفيش نشر تلقائي.

## المرحلة التانية (مش متعملة)

- نشر تلقائي على إنستجرام/فيسبوك/تيك توك/يوتيوب (محتاج ربط رسمي لكل منصة وموافقة).
- موسيقى خلفية بترخيص واضح.
- فيديو حركة حقيقية (image-to-video) لو حبيت تضيف مفتاح مجاني لمنصة تدعمها.
```

## index.html
```html
<!doctype html>
<html lang="ar" dir="rtl">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
    <meta name="theme-color" content="#080b0c" />
    <title>استوديو الروائي — مصنع محتوى حمدي خالد</title>
    <meta name="description" content="استوديو خاص: فكرة أو نص من رواية، صور، فيديو مونتاج جاهز، أغلفة ونصوص — بنماذج مجانية." />
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

## package.json
```json
{
  "name": "rawi-studio",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "description": "استوديو الروائي — مصنع محتوى خاص بحمدي خالد (صور، فيديو، نصوص، أغلفة) بنماذج مجانية",
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview",
    "test": "vitest run"
  },
  "dependencies": {
    "@fontsource/amiri": "^5.2.5",
    "@fontsource/cairo": "^5.2.5",
    "mp4-muxer": "^5.1.5",
    "react": "^19.1.1",
    "react-dom": "^19.1.1"
  },
  "devDependencies": {
    "@types/react": "^19.1.9",
    "@types/react-dom": "^19.1.7",
    "@vitejs/plugin-react": "^5.0.0",
    "typescript": "^5.9.2",
    "vite": "^7.1.2",
    "vite-plugin-singlefile": "^2.3.0",
    "vitest": "^3.2.4"
  }
}
```

## src/App.tsx
```tsx
import { useState } from 'react';
import { useStudio } from './app/store';
import { StudioPage } from './features/studio/StudioPage';
import { ImagesPage } from './features/images/ImagesPage';
import { CoversPage } from './features/covers/CoversPage';
import { TextPage } from './features/text/TextPage';
import { LibraryPage } from './features/library/LibraryPage';
import { PublishPage } from './features/publish/PublishPage';
import { SettingsPage } from './features/settings/SettingsPage';

type PageId = 'studio' | 'images' | 'covers' | 'text' | 'library' | 'publish' | 'settings';

const NAV: { id: PageId; label: string; glyph: string; hint: string }[] = [
  { id: 'studio', label: 'الاستوديو', glyph: '✦', hint: 'فكرة ← فيديو' },
  { id: 'images', label: 'الصور', glyph: '❖', hint: 'توليد صور' },
  { id: 'covers', label: 'الأغلفة', glyph: '▣', hint: 'أغلفة وبوسترات' },
  { id: 'text', label: 'النصوص', glyph: '✎', hint: 'كتابة وكابشن' },
  { id: 'library', label: 'المكتبة', glyph: '❒', hint: 'كل الملفات' },
  { id: 'publish', label: 'النشر', glyph: '↗', hint: 'كابشن ومنصات' },
  { id: 'settings', label: 'الإعدادات', glyph: '⚙', hint: 'النماذج' },
];

export function App() {
  const [page, setPage] = useState<PageId>('studio');
  const { toasts, settings } = useStudio();

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">✦</div>
          <div>
            <div className="brand-name">استوديو الروائي</div>
            <div className="brand-sub">مصنع محتوى {settings.brand}</div>
          </div>
        </div>

        <nav className="nav">
          {NAV.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`nav-item ${page === item.id ? 'is-active' : ''}`}
              onClick={() => setPage(item.id)}
            >
              <span className="nav-glyph">{item.glyph}</span>
              <span className="nav-text">
                <span className="nav-label">{item.label}</span>
                <span className="nav-hint">{item.hint}</span>
              </span>
            </button>
          ))}
        </nav>

        <div className="sidebar-foot">
          <span className="dot" />
          <span>نماذج مجانية · بدون كريدت مدفوع</span>
        </div>
      </aside>

      <main className="main">
        {page === 'studio' && <StudioPage />}
        {page === 'images' && <ImagesPage />}
        {page === 'covers' && <CoversPage />}
        {page === 'text' && <TextPage />}
        {page === 'library' && <LibraryPage />}
        {page === 'publish' && <PublishPage />}
        {page === 'settings' && <SettingsPage />}
      </main>

      <nav className="tabbar">
        {NAV.map((item) => (
          <button key={item.id} type="button" className={`tab ${page === item.id ? 'is-active' : ''}`} onClick={() => setPage(item.id)}>
            <span className="tab-glyph">{item.glyph}</span>
            <span className="tab-label">{item.label}</span>
          </button>
        ))}
      </nav>

      <div className="toasts">
        {toasts.map((toast) => (
          <div key={toast.id} className={`toast toast-${toast.tone}`}>
            {toast.text}
          </div>
        ))}
      </div>
    </div>
  );
}
```

## src/app/store.tsx
```tsx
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
```

## src/core/db.ts
```ts
import type { Asset, Project, Settings } from './types';

/**
 * IndexedDB store. One database per browser profile, three object stores:
 * projects, assets (blobs live here) and settings (single record).
 * All writes are awaited so the UI can trust what it shows.
 */
const DB_NAME = 'rawi-studio';
const DB_VERSION = 1;

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains('projects')) db.createObjectStore('projects', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('assets')) db.createObjectStore('assets', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('settings')) db.createObjectStore('settings', { keyPath: 'id' });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return dbPromise;
}

async function tx<T>(store: string, mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb();
  return new Promise<T>((resolve, reject) => {
    const transaction = db.transaction(store, mode);
    const request = run(transaction.objectStore(store));
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export const db = {
  putProject: (project: Project) => tx('projects', 'readwrite', (s) => s.put(project)),
  getProject: (id: string) => tx<Project | undefined>('projects', 'readonly', (s) => s.get(id)),
  allProjects: () => tx<Project[]>('projects', 'readonly', (s) => s.getAll()),
  deleteProject: (id: string) => tx('projects', 'readwrite', (s) => s.delete(id)),

  putAsset: (asset: Asset) => tx('assets', 'readwrite', (s) => s.put(asset)),
  getAsset: (id: string) => tx<Asset | undefined>('assets', 'readonly', (s) => s.get(id)),
  allAssets: () => tx<Asset[]>('assets', 'readonly', (s) => s.getAll()),
  deleteAsset: (id: string) => tx('assets', 'readwrite', (s) => s.delete(id)),

  getSettings: () => tx<{ id: string; value: Settings } | undefined>('settings', 'readonly', (s) => s.get('app')),
  putSettings: (value: Settings) => tx('settings', 'readwrite', (s) => s.put({ id: 'app', value })),
};
```

## src/core/ids.ts
```ts
/** Small id helpers; no external dependency needed. */
export function uid(prefix = ''): string {
  const rand = crypto.getRandomValues(new Uint32Array(2));
  const tail = rand[0].toString(36) + rand[1].toString(36);
  return `${prefix}${Date.now().toString(36)}${tail}`;
}

export function slugify(input: string): string {
  return input
    .trim()
    .replace(/[\\/:*?"<>|]+/g, '')
    .replace(/\s+/g, '-')
    .slice(0, 60) || 'asset';
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} بايت`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} ك.ب`;
  return `${(bytes / 1024 / 1024).toFixed(1)} م.ب`;
}
```

## src/core/planner.ts
```ts
import { buildImagePrompt } from './prompts';
import { pollinationsChat } from '../providers/pollinations';
import type { StyleId } from './types';

export interface PlanScene {
  caption: string;
  prompt: string;
}

export interface Plan {
  title: string;
  caption: string;
  hashtags: string[];
  scenes: PlanScene[];
  source: 'model' | 'fallback';
}

export interface PlanOptions {
  idea: string;
  style: StyleId;
  sceneCount: number;
  brand: string;
}

const SYSTEM_PROMPT = `أنت مخرج ومونتير إعلانات لروائي عربي.
تاخد فكرة أو مقطع من رواية، وترجّع خطة فيديو قصير (ريلز عمودي 9:16) بالشكل ده بالظبط:
{"title": "عنوان قصير بالعربي", "caption": "كابشن نشر بالعربي فيه سطر تشويقي ونداء لطيف", "hashtags": ["#...","#..."], "scenes": [{"caption": "سطر عربي قصير جدًا يظهر على الشاشة (أقل من 40 حرف)", "prompt": "English visual description for an image model"}]}
قواعد:
- كل caption عربي فصيح بسيط، فيه إيقاع، ومش مكرر.
- كل prompt إنجليزي، يوصف مشهد بصري واحد واضح (مكان، شخص، إضاءة، مزاج) من غير أي نص أو حروف داخل الصورة.
- التتابع يحكي قصة: بداية، تصعيد، ذروة، خاتمة.
- من غير أي كلام عن الذكاء الاصطناعي أو الأدوات.
ارجّع JSON فقط.`;

function stripFences(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/);
  return (fenced ? fenced[1] : trimmed).trim();
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value.trim() : fallback;
}

/** Deterministic fallback so the studio still works if the text model is down. */
export function fallbackPlan(options: PlanOptions): Plan {
  const clean = options.idea.replace(/\s+/g, ' ').trim();
  const sentences = clean
    .split(/[.،؛!؟\n]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 3);
  const chunks: string[] = [];
  const per = Math.max(1, Math.ceil(sentences.length / options.sceneCount));
  for (let i = 0; i < sentences.length && chunks.length < options.sceneCount; i += per) {
    chunks.push(sentences.slice(i, i + per).join('، '));
  }
  while (chunks.length < options.sceneCount) chunks.push(clean || 'مشهد صامت');

  return {
    title: clean.split(/[.،\n]/)[0]?.slice(0, 48) || 'فكرة جديدة',
    caption: `${clean.slice(0, 120)}…`,
    hashtags: ['#روايات', '#حمدي_خالد', '#كتابة'],
    scenes: chunks.slice(0, options.sceneCount).map((chunk) => ({
      caption: chunk.slice(0, 38),
      prompt: `Cinematic illustration of this moment: ${chunk}. Dramatic light, atmospheric depth, no text.`,
    })),
    source: 'fallback',
  };
}

export async function buildPlan(options: PlanOptions): Promise<Plan> {
  const userPrompt = `عدد المشاهد المطلوب: ${options.sceneCount}.
اسم صاحب العمل (يظهر في النهاية، من غير ما تحطه في الكابشن): ${options.brand}.
الفكرة أو النص:
"""
${options.idea.slice(0, 6000)}
"""`;

  try {
    const raw = await pollinationsChat([
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: userPrompt },
    ]);
    const parsed = JSON.parse(stripFences(raw)) as {
      title?: unknown;
      caption?: unknown;
      hashtags?: unknown;
      scenes?: { caption?: unknown; prompt?: unknown }[];
    };
    const scenes = (parsed.scenes ?? [])
      .map((scene) => ({ caption: asString(scene.caption), prompt: asString(scene.prompt) }))
      .filter((scene) => scene.prompt.length > 8)
      .slice(0, options.sceneCount);

    if (scenes.length === 0) throw new Error('empty plan');

    return {
      title: asString(parsed.title, options.idea.slice(0, 40)),
      caption: asString(parsed.caption, options.idea.slice(0, 120)),
      hashtags: Array.isArray(parsed.hashtags)
        ? parsed.hashtags.map((tag) => asString(tag)).filter(Boolean).slice(0, 8)
        : [],
      scenes: scenes.map((scene) => ({
        caption: scene.caption || scene.prompt.slice(0, 38),
        prompt: buildImagePrompt(scene.prompt, { style: options.style }),
      })),
      source: 'model',
    };
  } catch {
    const plan = fallbackPlan(options);
    return {
      ...plan,
      scenes: plan.scenes.map((scene) => ({
        ...scene,
        prompt: buildImagePrompt(scene.prompt, { style: options.style }),
      })),
    };
  }
}
```

## src/core/prompts.ts
```ts
import { STYLE_PRESETS, type StyleId } from './types';

export interface PromptOptions {
  style: StyleId;
  /** Appended to every prompt, e.g. a recurring character description. */
  extra?: string;
  vertical?: boolean;
}

/** Builds the final English prompt for one scene. */
export function buildImagePrompt(scenePrompt: string, options: PromptOptions): string {
  const preset = STYLE_PRESETS[options.style];
  const framing =
    options.vertical === false
      ? 'wide editorial framing'
      : 'vertical 9:16 composition, subject centered, room for a caption at the bottom';
  return [scenePrompt.trim(), framing, preset.suffix, options.extra?.trim()].filter(Boolean).join(', ');
}

export function negativePrompt(style: StyleId): string {
  return STYLE_PRESETS[style].negative;
}
```

## src/core/queue.ts
```ts
/**
 * A tiny serial queue with pacing and retry.
 *
 * The free image route allows one image every 45 seconds per IP, so requests
 * must never overlap and must respect the provider's `retry-after`. Everything
 * the studio sends goes through this queue.
 */
export interface QueueTask<T> {
  run: () => Promise<T>;
  label: string;
}

export interface QueueHooks {
  onStart?: (label: string, index: number, total: number) => void;
  onDone?: (label: string, index: number, total: number) => void;
  onRetry?: (label: string, attempt: number, waitMs: number, reason: string) => void;
}

export const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export interface RunOptions {
  /** Minimum gap between the end of one task and the start of the next. */
  minIntervalMs: number;
  maxAttempts?: number;
  hooks?: QueueHooks;
  signal?: AbortSignal;
}

export async function runQueue<T>(tasks: QueueTask<T>[], options: RunOptions): Promise<T[]> {
  const { minIntervalMs, maxAttempts = 3, hooks = {}, signal } = options;
  const results: T[] = [];
  let lastFinishedAt = 0;

  for (let index = 0; index < tasks.length; index += 1) {
    if (signal?.aborted) break;
    const task = tasks[index];

    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      const wait = lastFinishedAt + minIntervalMs - Date.now();
      if (wait > 0) await sleep(wait);
      if (signal?.aborted) break;

      hooks.onStart?.(task.label, index, tasks.length);
      try {
        results.push(await task.run());
        lastFinishedAt = Date.now();
        hooks.onDone?.(task.label, index, tasks.length);
        break;
      } catch (error) {
        lastFinishedAt = Date.now();
        const retryAfter = (error as { retryAfterMs?: number }).retryAfterMs;
        const isLast = attempt === maxAttempts;
        if (isLast) throw error;
        const waitMs = Math.max(retryAfter ?? 0, minIntervalMs);
        hooks.onRetry?.(task.label, attempt, waitMs, (error as Error).message);
        await sleep(waitMs);
      }
    }
  }

  return results;
}
```

## src/core/types.ts
```ts
/** Shared domain types for the studio. Everything the app persists is here. */

export type StyleId = 'cinematic' | 'anime' | 'realistic' | 'fantasy' | 'noir' | 'ink';

export type SceneStatus = 'idle' | 'queued' | 'generating' | 'ready' | 'error';

export interface Scene {
  id: string;
  index: number;
  /** Arabic caption burned into the video. */
  caption: string;
  /** English visual prompt sent to the image model. */
  prompt: string;
  imageAssetId?: string;
  candidates: string[];
  status: SceneStatus;
  error?: string;
}

export interface Project {
  id: string;
  title: string;
  idea: string;
  style: StyleId;
  scenes: Scene[];
  caption: string;
  hashtags: string[];
  createdAt: number;
  updatedAt: number;
  videoAssetId?: string;
}

export type AssetKind = 'image' | 'video' | 'poster';

export interface Asset {
  id: string;
  kind: AssetKind;
  name: string;
  mime: string;
  blob: Blob;
  width?: number;
  height?: number;
  durationMs?: number;
  createdAt: number;
  meta?: Record<string, string | number>;
}

export interface Settings {
  /** Which free image model route to use. */
  provider: 'pollinations' | 'cloudflare';
  /** Cloudflare Workers AI (free 10k neurons/day) needs an account id + token. */
  cfAccountId: string;
  cfToken: string;
  brand: string;
  watermark: boolean;
  sceneSeconds: number;
  /** Pollinations keyless allows 1 image / 45s per IP; we pace a little slower. */
  imageIntervalMs: number;
  candidatesPerScene: number;
}

export const DEFAULT_SETTINGS: Settings = {
  provider: 'pollinations',
  cfAccountId: '',
  cfToken: '',
  brand: 'حمدي خالد',
  watermark: true,
  sceneSeconds: 4,
  imageIntervalMs: 47000,
  candidatesPerScene: 1,
};

export const STYLE_PRESETS: Record<StyleId, { label: string; suffix: string; negative: string }> = {
  cinematic: {
    label: 'سينمائي',
    suffix:
      'cinematic still, anamorphic lens, volumetric light, deep shadows, rich gold and emerald palette, 35mm film grain, dramatic composition, ultra detailed',
    negative: 'text, watermark, logo, low quality, deformed hands, extra limbs, cartoon',
  },
  anime: {
    label: 'أنمي',
    suffix:
      'cinematic anime key visual, hand painted background, dramatic rim light, detailed eyes, atmospheric dust, muted jewel tones, high detail',
    negative: 'photo, 3d render, text, watermark, blurry',
  },
  realistic: {
    label: 'واقعي',
    suffix: 'photorealistic editorial photograph, natural light, shallow depth of field, 50mm, fine texture, high dynamic range',
    negative: 'illustration, painting, text, watermark, plastic skin',
  },
  fantasy: {
    label: 'فانتازيا',
    suffix: 'epic fantasy concept art, painterly, glowing runes, ancient stone, mist, emerald and gold light, intricate detail',
    negative: 'modern objects, text, watermark, low detail',
  },
  noir: {
    label: 'نوار',
    suffix: 'film noir still, hard key light, rain, smoke, high contrast monochrome with a single gold accent, moody',
    negative: 'flat lighting, bright colors, text, watermark',
  },
  ink: {
    label: 'حبر عربي',
    suffix: 'arabic ink wash illustration, manuscript texture, gold leaf accents, calligraphic swirls, aged paper, elegant',
    negative: 'photo, 3d, text, watermark, clutter',
  },
};
```

## src/features/covers/CoversPage.tsx
```tsx
import { useState } from 'react';
import { useStudio } from '../../app/store';
import { getImageProvider } from '../../providers';
import { buildImagePrompt } from '../../core/prompts';
import { renderPoster, type PosterTemplate } from '../../render/poster';
import { Badge, Button, Card, Field, Progress, Select, TextArea, TextInput, downloadBlob, useObjectUrl } from '../../ui/kit';
import type { StyleId } from '../../core/types';

const TEMPLATES: { value: PosterTemplate; label: string }[] = [
  { value: 'cover', label: 'غلاف رواية (1080×1600)' },
  { value: 'poster', label: 'بوستر (1080×1350)' },
  { value: 'story', label: 'ستوري (1080×1920)' },
];

export function CoversPage() {
  const { assets, settings, notify, addAsset } = useStudio();
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [author, setAuthor] = useState(settings.brand);
  const [template, setTemplate] = useState<PosterTemplate>('cover');
  const [imagePrompt, setImagePrompt] = useState('');
  const [selectedAssetId, setSelectedAssetId] = useState('');
  const [poster, setPoster] = useState<{ blob: Blob; width: number; height: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState({ percent: 0, note: '' });
  const posterUrl = useObjectUrl(poster?.blob);

  const images = assets.filter((asset) => asset.kind === 'image');

  async function loadBitmap(): Promise<ImageBitmap | null> {
    if (selectedAssetId) {
      const asset = assets.find((item) => item.id === selectedAssetId);
      if (asset) return createImageBitmap(asset.blob);
    }
    if (imagePrompt.trim().length > 3) {
      const provider = getImageProvider(settings);
      const prompt = buildImagePrompt(imagePrompt, { style: 'cinematic' as StyleId, vertical: template === 'poster' });
      const image = await provider.generate({ prompt, width: 1080, height: 1920 });
      const asset = await addAsset({ kind: 'image', blob: image.blob, name: `cover-art-${image.model}`, width: image.width, height: image.height });
      setSelectedAssetId(asset.id);
      return createImageBitmap(asset.blob);
    }
    return null;
  }

  async function render() {
    if (!title.trim()) {
      notify('اكتب عنوان الغلاف', 'error');
      return;
    }
    setBusy(true);
    setProgress({ percent: 20, note: 'بنجهّز الخلفية' });
    try {
      const bitmap = await loadBitmap();
      setProgress({ percent: 70, note: 'بنرسم الغلاف' });
      const result = await renderPoster({ template, title, subtitle, author, image: bitmap });
      bitmap?.close();
      setPoster(result);
      setProgress({ percent: 100, note: 'تم' });
      notify('الغلاف جاهز', 'ok');
    } catch (error) {
      notify(`تعذّر عمل الغلاف: ${(error as Error).message}`, 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <header className="page-head">
        <h1 className="page-title">الأغلفة والبوسترات</h1>
        <p className="page-sub">عنوان + خلفية + إطار ذهبي — PNG جاهز للنشر أو الطباعة.</p>
      </header>

      <Card title="بيانات الغلاف">
        <div className="grid-2">
          <Field label="العنوان">
            <TextInput value={title} onChange={setTitle} placeholder="مثال: كتاب ياسين" />
          </Field>
          <Field label="سطر تحت العنوان">
            <TextInput value={subtitle} onChange={setSubtitle} placeholder="رواية — الطبعة الأولى" />
          </Field>
          <Field label="اسم الكاتب">
            <TextInput value={author} onChange={setAuthor} />
          </Field>
          <Field label="المقاس">
            <Select value={template} onChange={setTemplate} options={TEMPLATES} />
          </Field>
        </div>
        <div className="grid-2">
          <Field label="خلفية من المكتبة">
            <Select
              value={selectedAssetId}
              onChange={setSelectedAssetId}
              options={[{ value: '', label: 'بدون — خلفية داكنة فخمة' }, ...images.map((asset) => ({ value: asset.id, label: asset.name }))]}
            />
          </Field>
          <Field label="أو ولّد خلفية جديدة" hint="لو اخترت من المكتبة، الوصف ده بيتجاهل">
            <TextArea value={imagePrompt} onChange={setImagePrompt} rows={2} placeholder="قلعة قديمة على تل، ضباب، ضوء ذهبي…" />
          </Field>
        </div>
        <Button variant="primary" loading={busy} onClick={render}>
          اعمل الغلاف
        </Button>
        {busy && <Progress percent={progress.percent} note={progress.note} />}
      </Card>

      {poster && posterUrl && (
        <Card
          title="النتيجة"
          actions={
            <Button variant="primary" onClick={() => downloadBlob(poster.blob, `${title || 'cover'}.png`)}>
              تنزيل PNG
            </Button>
          }
        >
          <div className="preview-frame">
            <img src={posterUrl} alt={title} />
          </div>
          <div className="row" style={{ marginTop: 10 }}>
            <Badge tone="muted">
              {poster.width}×{poster.height}
            </Badge>
          </div>
        </Card>
      )}
    </div>
  );
}
```

## src/features/images/ImagesPage.tsx
```tsx
import { useState } from 'react';
import { useStudio } from '../../app/store';
import { STYLE_PRESETS, type StyleId } from '../../core/types';
import { buildImagePrompt, negativePrompt } from '../../core/prompts';
import { runQueue } from '../../core/queue';
import { getImageProvider } from '../../providers';
import { Badge, Button, Card, Field, Progress, Range, Select, TextArea, downloadBlob } from '../../ui/kit';
import { AssetImage } from '../../ui/AssetImage';
import type { Asset } from '../../core/types';

const STYLE_OPTIONS = (Object.keys(STYLE_PRESETS) as StyleId[]).map((id) => ({ value: id, label: STYLE_PRESETS[id].label }));

export function ImagesPage() {
  const { settings, addAsset, notify } = useStudio();
  const [prompt, setPrompt] = useState('');
  const [style, setStyle] = useState<StyleId>('cinematic');
  const [count, setCount] = useState(1);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState({ percent: 0, note: '' });
  const [results, setResults] = useState<Asset[]>([]);

  async function generate() {
    if (prompt.trim().length < 4) {
      notify('اكتب وصف الصورة الأول', 'error');
      return;
    }
    setBusy(true);
    setProgress({ percent: 0, note: 'بنبدأ' });
    const provider = getImageProvider(settings);
    const finalPrompt = buildImagePrompt(prompt, { style });
    const tasks = Array.from({ length: count }, (_, index) => ({
      label: `صورة ${index + 1}`,
      run: async () => {
        const image = await provider.generate({ prompt: finalPrompt, width: 1080, height: 1920, seed: Math.floor(Math.random() * 1_000_000) });
        const asset = await addAsset({
          kind: 'image',
          blob: image.blob,
          name: `image-${style}-${image.model}`,
          width: image.width,
          height: image.height,
          meta: { model: image.model, prompt: finalPrompt, negative: negativePrompt(style) },
        });
        setResults((current) => [asset, ...current]);
        return asset.id;
      },
    }));

    try {
      await runQueue(tasks, {
        minIntervalMs: settings.imageIntervalMs,
        hooks: {
          onStart: (_label, index) => setProgress({ percent: (index / count) * 100, note: `صورة ${index + 1} من ${count}` }),
          onDone: (_label, index) => setProgress({ percent: ((index + 1) / count) * 100, note: 'خلصت' }),
          onRetry: (label, attempt, waitMs, reason) =>
            setProgress({ percent: progress.percent, note: `${label}: ${reason} — محاولة ${attempt + 1} بعد ${Math.round(waitMs / 1000)} ث` }),
        },
      });
      notify('الصور جاهزة', 'ok');
    } catch (error) {
      notify(`وقف التوليد: ${(error as Error).message}`, 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <header className="page-head">
        <h1 className="page-title">الصور</h1>
        <p className="page-sub">وصف واحد، ستايل، وكام صورة — كلها بتتحفظ في المكتبة تلقائيًا.</p>
      </header>

      <Card title="وصف الصورة" hint="اكتب بالإنجليزي أو بالعربي — البرومبت بيتجمّع مع الستايل تلقائيًا">
        <Field label="الوصف">
          <TextArea value={prompt} onChange={setPrompt} rows={4} placeholder="صحراء وقت الغروب، مسافر وحيد، ضوء ذهبي…" />
        </Field>
        <div className="grid-2">
          <Field label="الستايل">
            <Select value={style} onChange={setStyle} options={STYLE_OPTIONS} />
          </Field>
          <Field label="عدد الصور">
            <Range value={count} onChange={setCount} min={1} max={4} suffix="صورة" />
          </Field>
        </div>
        <Button variant="primary" loading={busy} onClick={generate}>
          ولّد الصور
        </Button>
        {busy && <Progress percent={progress.percent} note={progress.note} />}
      </Card>

      {results.length > 0 && (
        <Card title="آخر النتائج" hint="محفوظة في المكتبة">
          <div className="media-grid">
            {results.map((asset) => (
              <div className="media-card" key={asset.id}>
                <div className="media-thumb">
                  <AssetImage blob={asset.blob} alt={asset.name} />
                </div>
                <div className="media-body">
                  <span className="media-name">{asset.name}</span>
                  <div className="row">
                    <Button variant="quiet" onClick={() => downloadBlob(asset.blob, `${asset.name}.jpg`)}>
                      تنزيل
                    </Button>
                    <Badge tone="muted">{asset.width}×{asset.height}</Badge>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
```

## src/features/library/LibraryPage.tsx
```tsx
import { useState } from 'react';
import { useStudio } from '../../app/store';
import { formatBytes } from '../../core/ids';
import type { AssetKind } from '../../core/types';
import { Badge, Button, Card, EmptyState, Select, Stat, downloadBlob } from '../../ui/kit';
import { AssetImage, AssetVideo } from '../../ui/AssetImage';

const FILTERS: { value: AssetKind | 'all'; label: string }[] = [
  { value: 'all', label: 'الكل' },
  { value: 'image', label: 'صور' },
  { value: 'video', label: 'فيديو' },
  { value: 'poster', label: 'أغلفة' },
];

export function LibraryPage() {
  const { assets, removeAsset, notify } = useStudio();
  const [filter, setFilter] = useState<AssetKind | 'all'>('all');

  const shown = filter === 'all' ? assets : assets.filter((asset) => asset.kind === filter);
  const totalBytes = assets.reduce((sum, asset) => sum + asset.blob.size, 0);

  async function remove(id: string) {
    await removeAsset(id);
    notify('اتحذف من المكتبة', 'ok');
  }

  return (
    <div>
      <header className="page-head">
        <h1 className="page-title">المكتبة</h1>
        <p className="page-sub">كل اللي اتعمل محفوظ هنا على جهازك — نزّله في أي وقت.</p>
      </header>

      <Card>
        <div className="spread">
          <div className="row" style={{ gap: 26 }}>
            <Stat label="ملف" value={String(assets.length)} />
            <Stat label="المساحة" value={formatBytes(totalBytes)} />
            <Stat label="فيديو" value={String(assets.filter((asset) => asset.kind === 'video').length)} />
          </div>
          <div style={{ minWidth: 160 }}>
            <Select value={filter} onChange={setFilter} options={FILTERS} />
          </div>
        </div>
      </Card>

      {shown.length === 0 ? (
        <Card>
          <EmptyState title="المكتبة فاضية" text="أول ما تولّد صورة أو فيديو من الاستوديو، هيظهر هنا." />
        </Card>
      ) : (
        <div className="media-grid">
          {shown.map((asset) => (
            <div className="media-card" key={asset.id}>
              <div className="media-thumb">
                {asset.kind === 'video' ? <AssetVideo blob={asset.blob} /> : <AssetImage blob={asset.blob} alt={asset.name} />}
              </div>
              <div className="media-body">
                <span className="media-name">{asset.name}</span>
                <div className="row">
                  <Badge tone="muted">{formatBytes(asset.blob.size)}</Badge>
                  {asset.kind === 'video' && asset.durationMs ? <Badge tone="gold">{Math.round(asset.durationMs / 1000)} ث</Badge> : null}
                </div>
                <div className="row">
                  <Button variant="quiet" onClick={() => downloadBlob(asset.blob, asset.name.includes('.') ? asset.name : `${asset.name}.bin`)}>
                    تنزيل
                  </Button>
                  <Button variant="quiet" onClick={() => remove(asset.id)}>
                    حذف
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
```

## src/features/publish/PublishPage.tsx
```tsx
import { useState } from 'react';
import { useStudio } from '../../app/store';
import { Badge, Button, Card, EmptyState, Select } from '../../ui/kit';

const PLATFORMS = [
  { label: 'إنستجرام', url: 'https://www.instagram.com/' },
  { label: 'فيسبوك', url: 'https://www.facebook.com/' },
  { label: 'تيك توك', url: 'https://www.tiktok.com/upload' },
  { label: 'يوتيوب', url: 'https://studio.youtube.com/' },
];

export function PublishPage() {
  const { projects, notify } = useStudio();
  const [projectId, setProjectId] = useState(projects[0]?.id ?? '');
  const project = projects.find((item) => item.id === projectId) ?? projects[0];

  const text = project ? `${project.caption}\n\n${project.hashtags.join(' ')}` : '';

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      notify('الكابشن اتنسخ — الصقه في المنصة', 'ok');
    } catch {
      notify('النسخ التلقائي ممنوع هنا — حدّد النص وانسخه يدوي', 'error');
    }
  }

  return (
    <div>
      <header className="page-head">
        <h1 className="page-title">النشر</h1>
        <p className="page-sub">المرحلة الأولى: تجهيز الكابشن والهاشتاجات والفيديو. النشر التلقائي لسه مش مفعّل.</p>
      </header>

      {projects.length === 0 ? (
        <Card>
          <EmptyState title="مفيش مشاريع" text="اعمل مشروع من الاستوديو الأول، وبعدها الكابشن والهاشتاجات هتظهر هنا." />
        </Card>
      ) : (
        <>
          <Card title="المشروع">
            <div style={{ maxWidth: 420 }}>
              <Select
                value={project?.id ?? ''}
                onChange={setProjectId}
                options={projects.map((item) => ({ value: item.id, label: item.title }))}
              />
            </div>
          </Card>

          {project && (
            <Card
              title="الكابشن الجاهز"
              actions={
                <>
                  <Button variant="primary" onClick={copy}>
                    انسخ الكابشن
                  </Button>
                  <Badge tone="muted">{project.hashtags.length} هاشتاج</Badge>
                </>
              }
            >
              <p style={{ whiteSpace: 'pre-wrap', lineHeight: 1.9 }}>{project.caption}</p>
              <p style={{ marginTop: 10, color: 'var(--gold-bright)' }}>{project.hashtags.join(' ')}</p>
            </Card>
          )}

          <Card title="المنصات" hint="افتح المنصة وارفع الفيديو اللي نزّلته من المكتبة — من غير أي بيانات دخول عندنا">
            <div className="row">
              {PLATFORMS.map((platform) => (
                <a key={platform.label} className="btn btn-ghost" href={platform.url} target="_blank" rel="noreferrer">
                  {platform.label}
                </a>
              ))}
            </div>
            <p style={{ marginTop: 14, color: 'var(--text-dim)', fontSize: 12.5 }}>
              النشر التلقائي على الحسابات محتاج ربط رسمي لكل منصة، وده مرحلة تانية بعد ما توافق.
            </p>
          </Card>
        </>
      )}
    </div>
  );
}
```

## src/features/settings/SettingsPage.tsx
```tsx
import { useState } from 'react';
import { useStudio } from '../../app/store';
import { db } from '../../core/db';
import { formatBytes } from '../../core/ids';
import { Badge, Button, Card, Field, Range, Select, TextInput, Toggle } from '../../ui/kit';

export function SettingsPage() {
  const { settings, updateSettings, assets, projects, notify } = useStudio();
  const [cfAccount, setCfAccount] = useState(settings.cfAccountId);
  const [cfToken, setCfToken] = useState(settings.cfToken);

  const totalBytes = assets.reduce((sum, asset) => sum + asset.blob.size, 0);

  async function clearAll() {
    for (const asset of assets) await db.deleteAsset(asset.id);
    for (const project of projects) await db.deleteProject(project.id);
    notify('اتمسحت كل البيانات من المتصفح', 'ok');
    window.location.reload();
  }

  return (
    <div>
      <header className="page-head">
        <h1 className="page-title">الإعدادات</h1>
        <p className="page-sub">النموذج، الهوية، وسرعة التوليد.</p>
      </header>

      <Card title="نموذج الصور" hint="الافتراضي مجاني تمامًا وبدون أي مفتاح">
        <div style={{ maxWidth: 460 }}>
          <Field label="المزوّد">
            <Select
              value={settings.provider}
              onChange={(value) => updateSettings({ provider: value })}
              options={[
                { value: 'pollinations', label: 'Pollinations — بدون مفتاح (صورة كل 45 ثانية)' },
                { value: 'cloudflare', label: 'Cloudflare Workers AI — FLUX.1 schnell (مفتاح مجاني)' },
              ]}
            />
          </Field>
        </div>
        {settings.provider === 'cloudflare' && (
          <>
            <div className="grid-2">
              <Field label="Cloudflare Account ID">
                <TextInput value={cfAccount} onChange={setCfAccount} placeholder="a1b2c3…" />
              </Field>
              <Field label="API Token (صلاحية Workers AI)">
                <TextInput value={cfToken} onChange={setCfToken} placeholder="token" type="password" />
              </Field>
            </div>
            <Button
              variant="ghost"
              onClick={() => {
                void updateSettings({ cfAccountId: cfAccount, cfToken });
                notify('اتحفظت بيانات Cloudflare على الجهاز', 'ok');
              }}
            >
              احفظ المفتاح
            </Button>
          </>
        )}
        <p style={{ marginTop: 14, fontSize: 12, color: 'var(--text-dim)' }}>
          Pollinations: مجاني بدون تسجيل — صورة كل ٤٥ ثانية لكل IP، موديل Sana (رخصة Apache 2.0). Cloudflare: ١٠ آلاف نيورون يوميًا مجانًا، موديل FLUX.1 schnell (رخصة Apache 2.0، الاستخدام التجاري مسموح).
        </p>
      </Card>

      <Card title="الهوية">
        <div className="grid-2">
          <Field label="الاسم اللي يظهر في الفيديو">
            <TextInput value={settings.brand} onChange={(value) => updateSettings({ brand: value })} />
          </Field>
          <Field label="علامة مائية">
            <Toggle checked={settings.watermark} onChange={(value) => updateSettings({ watermark: value })} label={settings.watermark ? 'ظاهرة' : 'مخفية'} />
          </Field>
        </div>
      </Card>

      <Card title="سرعة ومدة">
        <div className="grid-2">
          <Field label="ثواني المشهد">
            <Range value={settings.sceneSeconds} onChange={(value) => updateSettings({ sceneSeconds: value })} min={2} max={7} suffix="ث" />
          </Field>
          <Field label="الفاصل بين الصور" hint="٤٥ ثانية هو حد النموذج المجاني">
            <Range
              value={Math.round(settings.imageIntervalMs / 1000)}
              onChange={(value) => updateSettings({ imageIntervalMs: value * 1000 })}
              min={45}
              max={90}
              suffix="ث"
            />
          </Field>
          <Field label="مرشحين لكل مشهد" hint="اتنين = يختار الأحسن تلقائيًا، بس الوقت بيتضاعف">
            <Range value={settings.candidatesPerScene} onChange={(value) => updateSettings({ candidatesPerScene: value })} min={1} max={2} />
          </Field>
        </div>
      </Card>

      <Card
        title="البيانات"
        actions={
          <Button variant="danger" onClick={clearAll}>
            امسح كل حاجة
          </Button>
        }
      >
        <div className="row">
          <Badge tone="muted">{assets.length} ملف</Badge>
          <Badge tone="muted">{projects.length} مشروع</Badge>
          <Badge tone="muted">{formatBytes(totalBytes)}</Badge>
        </div>
        <p style={{ marginTop: 10, fontSize: 12, color: 'var(--text-dim)' }}>كل حاجة متخزنة في متصفح جهازك (IndexedDB) — مفيش سيرفر بيشوف ملفاتك.</p>
      </Card>
    </div>
  );
}
```

## src/features/studio/StudioPage.tsx
```tsx
import { useMemo, useRef, useState } from 'react';
import { useStudio } from '../../app/store';
import { buildPlan } from '../../core/planner';
import { runQueue } from '../../core/queue';
import { STYLE_PRESETS, type Project, type Scene, type StyleId } from '../../core/types';
import { getImageProvider } from '../../providers';
import { pickBest, scoreImage } from '../../render/quality';
import { renderVideo, type SceneVisual } from '../../render/video';
import { Badge, Button, Card, Field, Progress, Range, Select, TextArea, downloadBlob, useObjectUrl } from '../../ui/kit';
import { uid } from '../../core/ids';
import { AssetImage } from '../../ui/AssetImage';

const STYLE_OPTIONS = (Object.keys(STYLE_PRESETS) as StyleId[]).map((id) => ({ value: id, label: STYLE_PRESETS[id].label }));

export function StudioPage() {
  const { settings, addAsset, saveProject, notify, assets, projects } = useStudio();
  const [idea, setIdea] = useState('');
  const [style, setStyle] = useState<StyleId>('cinematic');
  const [sceneCount, setSceneCount] = useState(4);
  const [project, setProject] = useState<Project | null>(null);
  const [planning, setPlanning] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [genProgress, setGenProgress] = useState({ percent: 0, note: '' });
  const [rendering, setRendering] = useState(false);
  const [renderProgress, setRenderProgress] = useState({ percent: 0, note: '' });
  const abortRef = useRef<AbortController | null>(null);

  const videoAsset = project?.videoAssetId ? assets.find((asset) => asset.id === project.videoAssetId) : undefined;
  const videoUrl = useObjectUrl(videoAsset?.blob);

  const imageFor = (scene: Scene) => assets.find((asset) => asset.id === scene.imageAssetId);
  const readyCount = project?.scenes.filter((scene) => scene.status === 'ready').length ?? 0;

  const estimateMinutes = useMemo(() => {
    const perImage = settings.imageIntervalMs / 60000;
    return Math.ceil((sceneCount * Math.max(1, settings.candidatesPerScene) * perImage) * 10) / 10;
  }, [sceneCount, settings.imageIntervalMs, settings.candidatesPerScene]);

  async function handlePlan() {
    if (idea.trim().length < 8) {
      notify('اكتب الفكرة أو الصق نص من رواية الأول', 'error');
      return;
    }
    setPlanning(true);
    try {
      const plan = await buildPlan({ idea, style, sceneCount, brand: settings.brand });
      const next: Project = {
        id: uid('proj'),
        title: plan.title,
        idea,
        style,
        caption: plan.caption,
        hashtags: plan.hashtags,
        scenes: plan.scenes.map((scene, index) => ({
          id: uid('scene'),
          index,
          caption: scene.caption,
          prompt: scene.prompt,
          candidates: [],
          status: 'idle',
        })),
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      setProject(next);
      await saveProject(next);
      notify(plan.source === 'model' ? 'خطة المشاهد جاهزة — راجعها وعدّل زي ما تحب' : 'النموذج مش متاح دلوقتي، عملت خطة مبدئية من النص', 'ok');
    } catch (error) {
      notify(`تعذّر تجهيز الخطة: ${(error as Error).message}`, 'error');
    } finally {
      setPlanning(false);
    }
  }

  function updateScene(id: string, patch: Partial<Scene>) {
    setProject((current) => {
      if (!current) return current;
      const next = { ...current, scenes: current.scenes.map((scene) => (scene.id === id ? { ...scene, ...patch } : scene)) };
      void saveProject(next);
      return next;
    });
  }

  async function generateImages() {
    if (!project) return;
    const provider = getImageProvider(settings);
    const pending = project.scenes.filter((scene) => scene.status !== 'ready' || !scene.imageAssetId);
    if (pending.length === 0) {
      notify('كل المشاهد عندها صور بالفعل. لو عايز تغيّر مشهد، استخدم «صورة تانية».', 'info');
      return;
    }
    setGenerating(true);
    setGenProgress({ percent: 0, note: 'بنبدأ التوليد' });
    const controller = new AbortController();
    abortRef.current = controller;
    const total = pending.length * Math.max(1, settings.candidatesPerScene);
    let done = 0;

    try {
      const tasks = pending.map((scene) => ({
        label: `مشهد ${scene.index + 1}`,
        run: async () => {
          updateScene(scene.id, { status: 'generating', error: undefined });
          const results = [];
          for (let attempt = 0; attempt < Math.max(1, settings.candidatesPerScene); attempt += 1) {
            const image = await provider.generate({
              prompt: scene.prompt,
              width: 1080,
              height: 1920,
              seed: Math.floor(Math.random() * 1_000_000),
            });
            results.push(image);
            done += 1;
            setGenProgress({ percent: (done / total) * 100, note: `${scene.caption || scene.prompt.slice(0, 30)}` });
          }
          const bitmaps = await Promise.all(results.map((result) => createImageBitmap(result.blob)));
          const scores = await Promise.all(bitmaps.map((bitmap) => scoreImage(bitmap)));
          const bestIndex = pickBest(scores);
          bitmaps.forEach((bitmap) => bitmap.close());

          const best = results[bestIndex];
          const asset = await addAsset({
            kind: 'image',
            blob: best.blob,
            name: `scene-${scene.index + 1}-${best.model}`,
            width: best.width,
            height: best.height,
            meta: { scene: scene.index + 1, model: best.model },
          });
          updateScene(scene.id, { imageAssetId: asset.id, status: 'ready' });
          return asset.id;
        },
      }));

      await runQueue(tasks, {
        minIntervalMs: settings.imageIntervalMs,
        maxAttempts: 3,
        signal: controller.signal,
        hooks: {
          onRetry: (label, attempt, waitMs, reason) => {
            setGenProgress({ percent: (done / total) * 100, note: `${label}: ${reason} — محاولة ${attempt + 1} بعد ${Math.round(waitMs / 1000)} ثانية` });
          },
        },
      });
      notify('الصور خلصت وحُفظت في المكتبة', 'ok');
    } catch (error) {
      notify(`وقف التوليد: ${(error as Error).message}`, 'error');
    } finally {
      setGenerating(false);
      abortRef.current = null;
    }
  }

  async function regenerateScene(scene: Scene) {
    const provider = getImageProvider(settings);
    updateScene(scene.id, { status: 'generating' });
    try {
      const image = await provider.generate({ prompt: scene.prompt, width: 1080, height: 1920 });
      const asset = await addAsset({
        kind: 'image',
        blob: image.blob,
        name: `scene-${scene.index + 1}-${image.model}`,
        width: image.width,
        height: image.height,
        meta: { scene: scene.index + 1, model: image.model },
      });
      updateScene(scene.id, { imageAssetId: asset.id, status: 'ready', error: undefined });
    } catch (error) {
      updateScene(scene.id, { status: 'error', error: (error as Error).message });
      notify(`تعذّر توليد المشهد: ${(error as Error).message}`, 'error');
    }
  }

  async function makeVideo() {
    if (!project) return;
    const visuals: SceneVisual[] = [];
    for (const scene of project.scenes) {
      const asset = imageFor(scene);
      if (!asset) {
        notify(`المشهد ${scene.index + 1} لسه من غير صورة`, 'error');
        return;
      }
      const bitmap = await createImageBitmap(asset.blob);
      visuals.push({ caption: scene.caption, image: bitmap });
    }

    setRendering(true);
    setRenderProgress({ percent: 0, note: 'بنجهّز الإطارات' });
    try {
      const result = await renderVideo(
        visuals,
        {
          width: 1080,
          height: 1920,
          fps: 30,
          sceneSeconds: settings.sceneSeconds,
          brand: settings.brand,
          title: project.title,
          watermark: settings.watermark,
        },
        (percent, note) => setRenderProgress({ percent, note }),
      );
      visuals.forEach((visual) => visual.image?.close());

      const extension = result.mime.includes('mp4') ? 'mp4' : 'webm';
      const asset = await addAsset({
        kind: 'video',
        blob: result.blob,
        name: `${project.title || 'video'}.${extension}`,
        width: result.width,
        height: result.height,
        durationMs: result.durationMs,
        meta: { encoder: result.encoder, mime: result.mime },
      });
      const next = { ...project, videoAssetId: asset.id, updatedAt: Date.now() };
      setProject(next);
      await saveProject(next);
      notify(`الفيديو جاهز (${result.encoder === 'webcodecs' ? 'MP4' : 'نسخة احتياطية'})`, 'ok');
    } catch (error) {
      notify(`تعذّر عمل الفيديو: ${(error as Error).message}`, 'error');
    } finally {
      setRendering(false);
    }
  }

  return (
    <div>
      <header className="page-head">
        <h1 className="page-title">الاستوديو</h1>
        <p className="page-sub">اكتب الفكرة أو الصق نص من رواية — يطلع لك مشاهد، صور، وفيديو مونتاج جاهز للتنزيل.</p>
      </header>

      {projects.length > 0 && (
        <Card title="مشاريعك" hint="ارجع لأي مشروع قديم وكمّل عليه">
          <div style={{ maxWidth: 460 }}>
            <Select
              value={project?.id ?? ''}
              onChange={(id) => setProject(projects.find((item) => item.id === id) ?? null)}
              options={[{ value: '', label: 'مشروع جديد' }, ...projects.map((item) => ({ value: item.id, label: item.title }))]}
            />
          </div>
        </Card>
      )}

      <Card
        title="١. الفكرة"
        hint={`التوليد بيشتغل بمعدل صورة كل ${Math.round(settings.imageIntervalMs / 1000)} ثانية على النموذج المجاني`}
        actions={<Badge tone="emerald">متوقع {estimateMinutes} دقيقة للصور</Badge>}
      >
        <Field label="الفكرة أو نص من الرواية">
          <TextArea value={idea} onChange={setIdea} rows={6} placeholder="مثال: بحّار يوصل لمدينة مدفونة تحت الرمال، ويلاقي فيها مكتبة بتتكلم…" />
        </Field>
        <div className="grid-2">
          <Field label="الستايل">
            <Select value={style} onChange={setStyle} options={STYLE_OPTIONS} />
          </Field>
          <Field label="عدد المشاهد">
            <Range value={sceneCount} onChange={setSceneCount} min={2} max={8} suffix="مشهد" />
          </Field>
        </div>
        <div className="row">
          <Button variant="primary" loading={planning} onClick={handlePlan}>
            خطّط المشاهد
          </Button>
          {project && (
            <Button variant="quiet" onClick={() => setProject(null)}>
              مشروع جديد
            </Button>
          )}
        </div>
      </Card>

      {project && (
        <Card
          title="٢. المشاهد"
          hint={`${project.title} — ${readyCount} من ${project.scenes.length} جاهز`}
          actions={
            <>
              <Button variant="primary" loading={generating} onClick={generateImages} disabled={generating || rendering}>
                ولّد الصور
              </Button>
              {generating && (
                <Button variant="danger" onClick={() => abortRef.current?.abort()}>
                  وقف
                </Button>
              )}
            </>
          }
        >
          {generating && <Progress percent={genProgress.percent} note={genProgress.note} />}
          <div className="scenes" style={{ marginTop: 14 }}>
            {project.scenes.map((scene) => {
              const asset = imageFor(scene);
              return (
                <article className="scene" key={scene.id}>
                  <div className="scene-media">
                    {asset ? (
                      <AssetImage blob={asset.blob} alt={scene.caption} />
                    ) : (
                      <div className="scene-placeholder">
                        {scene.status === 'generating' ? 'بنولّد الصورة…' : 'من غير صورة بعد'}
                      </div>
                    )}
                  </div>
                  <div className="scene-body">
                    <div className="spread">
                      <span className="scene-index">مشهد {scene.index + 1}</span>
                      <Badge tone={scene.status === 'ready' ? 'emerald' : scene.status === 'error' ? 'error' : 'muted'}>
                        {scene.status === 'ready' ? 'جاهز' : scene.status === 'generating' ? 'بيتولّد' : scene.status === 'error' ? 'خطأ' : 'مستني'}
                      </Badge>
                    </div>
                    <textarea
                      className="input scene-caption"
                      value={scene.caption}
                      rows={2}
                      onChange={(event) => updateScene(scene.id, { caption: event.target.value })}
                    />
                    <p className="scene-prompt">{scene.prompt}</p>
                    <div className="scene-foot">
                      <Button variant="quiet" onClick={() => regenerateScene(scene)} disabled={generating}>
                        صورة تانية
                      </Button>
                      {asset && (
                        <Button variant="quiet" onClick={() => downloadBlob(asset.blob, `${scene.index + 1}-${scene.caption || 'scene'}.jpg`)}>
                          تنزيل
                        </Button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </Card>
      )}

      {project && readyCount > 0 && (
        <Card
          title="٣. الفيديو"
          hint={`${settings.sceneSeconds} ثانية للمشهد — ${(project.scenes.length * settings.sceneSeconds + 4.6).toFixed(0)} ثانية إجمالًا، 1080×1920`}
          actions={
            <Button variant="primary" loading={rendering} onClick={makeVideo} disabled={rendering || generating}>
              اعمل الفيديو
            </Button>
          }
        >
          {rendering && <Progress percent={renderProgress.percent} note={renderProgress.note} />}
          {videoUrl && (
            <div style={{ marginTop: 14 }}>
              <div className="preview-frame">
                <video src={videoUrl} controls playsInline />
              </div>
              <div className="row" style={{ marginTop: 12 }}>
                <Button
                  variant="primary"
                  onClick={() => videoAsset && downloadBlob(videoAsset.blob, `${project.title || 'rawi-video'}.${videoAsset.mime.includes('mp4') ? 'mp4' : 'webm'}`)}
                >
                  تنزيل الفيديو
                </Button>
                <Badge tone="muted">{videoAsset ? `${Math.round((videoAsset.durationMs ?? 0) / 1000)} ثانية` : ''}</Badge>
                <Badge tone="gold">{videoAsset?.mime}</Badge>
              </div>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
```

## src/features/text/TextPage.tsx
```tsx
import { useState } from 'react';
import { useStudio } from '../../app/store';
import { pollinationsChat } from '../../providers/pollinations';
import { Badge, Button, Card, Field, Select, TextArea } from '../../ui/kit';

type Mode = 'caption' | 'rewrite' | 'shorten' | 'titles' | 'visual';

const MODES: { value: Mode; label: string; hint: string }[] = [
  { value: 'caption', label: 'كابشن + هاشتاجات', hint: 'منشور جاهز لإنستجرام/فيسبوك' },
  { value: 'rewrite', label: 'إعادة صياغة', hint: 'نفس المعنى بأسلوب أنضف' },
  { value: 'shorten', label: 'تكثيف', hint: 'نفس الفكرة في سطرين' },
  { value: 'titles', label: 'عناوين مقترحة', hint: 'خمس عناوين لفصل أو رواية' },
  { value: 'visual', label: 'برومبت بصري', hint: 'وصف إنجليزي لمشهد تبعته لنموذج الصور' },
];

const SYSTEM: Record<Mode, string> = {
  caption: 'أنت كاتب محتوى عربي لروائي. اكتب كابشن قصير جذاب (٣ أسطر كحد أقصى) بلغة فصيحة بسيطة، وبعده ٥ هاشتاجات مناسبة. من غير مقدمات ولا شرح.',
  rewrite: 'أعد صياغة النص التالي بنفس المعنى وبأسلوب عربي فصيح أنضف وأقوى. رجّع النص بس من غير تعليق.',
  shorten: 'لخّص النص التالي في سطرين كحد أقصى، بنفس روحه. رجّع النص بس.',
  titles: 'اقترح ٥ عناوين قصيرة جذابة بالعربي للفكرة التالية، كل عنوان في سطر، من غير ترقيم ولا شرح.',
  visual: 'حوّل الفكرة التالية إلى وصف بصري واحد بالإنجليزي (مكان، شخص، إضاءة، مزاج) جاهز لنموذج توليد صور، من غير نص داخل الصورة. رجّع الوصف بس.',
};

export function TextPage() {
  const { notify } = useStudio();
  const [mode, setMode] = useState<Mode>('caption');
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [busy, setBusy] = useState(false);

  async function run() {
    if (input.trim().length < 4) {
      notify('اكتب النص أو الفكرة الأول', 'error');
      return;
    }
    setBusy(true);
    try {
      const text = await pollinationsChat(
        [
          { role: 'system', content: SYSTEM[mode] },
          { role: 'user', content: input },
        ],
        false,
      );
      setOutput(text.trim());
    } catch (error) {
      notify(`تعذّر تشغيل النموذج: ${(error as Error).message}`, 'error');
    } finally {
      setBusy(false);
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(output);
      notify('اتنسخ', 'ok');
    } catch {
      notify('المتصفح منع النسخ التلقائي — حدّد النص وانسخه يدوي', 'error');
    }
  }

  const active = MODES.find((item) => item.value === mode);

  return (
    <div>
      <header className="page-head">
        <h1 className="page-title">النصوص</h1>
        <p className="page-sub">كابشن، إعادة صياغة، عناوين، أو برومبت بصري — بنفس النموذج المجاني.</p>
      </header>

      <Card title="اكتب أو الصق" hint={active?.hint}>
        <div className="grid-2">
          <Field label="نوع المطلوب">
            <Select value={mode} onChange={setMode} options={MODES.map(({ value, label }) => ({ value, label }))} />
          </Field>
        </div>
        <Field label="النص">
          <TextArea value={input} onChange={setInput} rows={5} placeholder="فكرة، مقطع من رواية، أو منشور قديم…" />
        </Field>
        <Button variant="primary" loading={busy} onClick={run}>
          شغّل
        </Button>
      </Card>

      {output && (
        <Card
          title="النتيجة"
          actions={
            <>
              <Button variant="ghost" onClick={copy}>
                انسخ
              </Button>
              <Badge tone="muted">{output.split(/\s+/).length} كلمة</Badge>
            </>
          }
        >
          <p style={{ whiteSpace: 'pre-wrap', lineHeight: 1.9 }}>{output}</p>
        </Card>
      )}
    </div>
  );
}
```

## src/main.tsx
```tsx
import React from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/amiri/400.css';
import '@fontsource/amiri/700.css';
import '@fontsource/cairo/400.css';
import '@fontsource/cairo/600.css';
import '@fontsource/cairo/700.css';
import './styles/app.css';
import { App } from './App';
import { StudioProvider } from './app/store';

const container = document.getElementById('root');
if (!container) throw new Error('root element missing');

createRoot(container).render(
  <React.StrictMode>
    <StudioProvider>
      <App />
    </StudioProvider>
  </React.StrictMode>,
);
```

## src/providers/cloudflare.ts
```ts
import { ProviderError, type ImageProvider, type ImageRequest, type ImageResult } from './types';

/**
 * Cloudflare Workers AI — free allowance of 10,000 neurons/day on every account.
 * Model: @cf/black-forest-labs/flux-1-schnell (Apache-2.0 weights, commercial use allowed).
 * Needs an account id and an API token with the "Workers AI" permission — both free.
 * Kept optional: the studio works without it, this is the higher-resolution route.
 */
export function createCloudflareProvider(accountId: string, token: string): ImageProvider {
  return {
    id: 'cloudflare',
    label: 'Cloudflare Workers AI — FLUX.1 schnell (مفتاح مجاني)',
    ready: () => accountId.trim().length > 0 && token.trim().length > 0,
    async generate(request: ImageRequest): Promise<ImageResult> {
      if (!accountId.trim() || !token.trim()) {
        throw new ProviderError('auth', 'محتاج Account ID و API Token من Cloudflare في الإعدادات.');
      }
      const url = `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/@cf/black-forest-labs/flux-1-schnell`;
      let response: Response;
      try {
        response = await fetch(url, {
          method: 'POST',
          headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
          body: JSON.stringify({ prompt: request.prompt, steps: 6 }),
        });
      } catch {
        throw new ProviderError('network', 'تعذّر الوصول لـ Cloudflare. لو المتصفح منع الطلب، شغّل التطبيق محليًا.');
      }
      if (!response.ok) {
        throw new ProviderError('bad_response', `Cloudflare رفض الطلب (${response.status}). راجع المفتاح أو الحد اليومي.`);
      }
      const data = (await response.json()) as { result?: { image?: string }; success?: boolean };
      const base64 = data.result?.image;
      if (!base64) throw new ProviderError('bad_response', 'Cloudflare رجّع رد بدون صورة.');
      const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
      const blob = new Blob([bytes], { type: 'image/jpeg' });
      const bitmap = await createImageBitmap(blob);
      const result: ImageResult = { blob, width: bitmap.width, height: bitmap.height, model: 'flux-1-schnell' };
      bitmap.close();
      return result;
    },
  };
}
```

## src/providers/index.ts
```ts
import { createCloudflareProvider } from './cloudflare';
import { pollinationsProvider } from './pollinations';
import type { ImageProvider } from './types';
import type { Settings } from '../core/types';

export function getImageProvider(settings: Settings): ImageProvider {
  if (settings.provider === 'cloudflare') return createCloudflareProvider(settings.cfAccountId, settings.cfToken);
  return pollinationsProvider;
}

export * from './types';
```

## src/providers/pollinations.ts
```ts
import { ProviderError, type ChatMessage, type ImageProvider, type ImageRequest, type ImageResult } from './types';

/**
 * Pollinations "Classic" API — free, no sign-up, no key.
 *  - Images: GET image.pollinations.ai/prompt/{prompt}  (1 image every 45 s per IP, model: sana)
 *  - Text:   POST text.pollinations.ai/openai (OpenAI-compatible chat completions, free tier)
 * Verified 2026-12-09: 200 OK + `access-control-allow-origin: *`, so the browser can call it directly.
 */
const IMAGE_BASE = 'https://image.pollinations.ai/prompt/';
const TEXT_BASE = 'https://text.pollinations.ai/openai';

export async function pollinationsImage(request: ImageRequest): Promise<ImageResult> {
  const params = new URLSearchParams({
    width: String(request.width),
    height: String(request.height),
    nologo: 'true',
    seed: String(request.seed ?? Math.floor(Math.random() * 1_000_000)),
  });
  if (request.negative) params.set('negative', request.negative);
  const url = `${IMAGE_BASE}${encodeURIComponent(request.prompt)}?${params.toString()}`;

  let response: Response;
  try {
    response = await fetch(url);
  } catch {
    throw new ProviderError('network', 'تعذّر الوصول لمزوّد الصور. اتأكد من الإنترنت.');
  }

  if (!response.ok) {
    const retryAfter = Number(response.headers.get('retry-after') ?? '0');
    let message = `المزوّد رفض الطلب (${response.status}).`;
    let code = 'rate_limited';
    try {
      const body = (await response.json()) as { error?: { code?: string; message?: string } };
      if (body.error?.message) message = body.error.message;
      if (body.error?.code && body.error.code !== 'FREE_LIMIT') code = 'bad_response';
    } catch {
      /* keep the generic message */
    }
    throw new ProviderError(
      code === 'rate_limited' ? 'rate_limited' : 'bad_response',
      message,
      retryAfter ? retryAfter * 1000 : undefined,
    );
  }

  const blob = await response.blob();
  const bitmap = await createImageBitmap(blob);
  const result: ImageResult = {
    blob,
    width: bitmap.width,
    height: bitmap.height,
    model: response.headers.get('x-model-used') ?? 'pollinations',
  };
  bitmap.close();
  return result;
}

export async function pollinationsChat(messages: ChatMessage[], json = true): Promise<string> {
  let response: Response;
  try {
    response = await fetch(TEXT_BASE, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        model: 'openai',
        messages,
        ...(json ? { response_format: { type: 'json_object' } } : {}),
      }),
    });
  } catch {
    throw new ProviderError('network', 'تعذّر الوصول لنموذج النصوص. اتأكد من الإنترنت.');
  }

  if (!response.ok) {
    throw new ProviderError('bad_response', `نموذج النصوص رفض الطلب (${response.status}).`);
  }

  const data = (await response.json()) as { choices?: { message?: { content?: string } }[] };
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new ProviderError('bad_response', 'رد فارغ من نموذج النصوص.');
  return content;
}

export const pollinationsProvider: ImageProvider = {
  id: 'pollinations',
  label: 'Pollinations — مجاني بدون مفتاح',
  ready: () => true,
  generate: pollinationsImage,
};
```

## src/providers/types.ts
```ts
export interface ImageRequest {
  prompt: string;
  width: number;
  height: number;
  seed?: number;
  negative?: string;
}

export interface ImageResult {
  blob: Blob;
  width: number;
  height: number;
  model: string;
}

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface ImageProvider {
  id: 'pollinations' | 'cloudflare';
  label: string;
  /** True when the provider has everything it needs to make a call. */
  ready(): boolean;
  generate(request: ImageRequest): Promise<ImageResult>;
}

export type ProviderErrorCode = 'rate_limited' | 'auth' | 'network' | 'bad_response';

export class ProviderError extends Error {
  code: ProviderErrorCode;
  retryAfterMs?: number;

  constructor(code: ProviderErrorCode, message: string, retryAfterMs?: number) {
    super(message);
    this.name = 'ProviderError';
    this.code = code;
    this.retryAfterMs = retryAfterMs;
  }
}
```

## src/render/draw.ts
```ts
/** Canvas drawing primitives shared by the video renderer and the poster maker. */

export const COLORS = {
  ink: '#060a09',
  inkSoft: '#0b1210',
  emerald: '#0f5d4a',
  emeraldBright: '#1fa37c',
  gold: '#d9b45b',
  goldBright: '#f3dc9a',
  parchment: '#f4ecd9',
  muted: '#a9a294',
};

export const HEADING_FONT = 'Amiri';
export const BODY_FONT = 'Cairo';

export function font(size: number, weight = 700, family = HEADING_FONT): string {
  return `${weight} ${size}px "${family}", "Amiri", "Cairo", serif`;
}

export function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export interface WrappedLine {
  words: { text: string; x: number; width: number }[];
  width: number;
  y: number;
}

/** Wraps Arabic (or any) text to a pixel width, keeping per-word positions for kinetic reveals. */
export function wrapWords(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  lineHeight: number,
  startY: number,
): WrappedLine[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: WrappedLine[] = [];
  let current: WrappedLine = { words: [], width: 0, y: startY };
  const space = ctx.measureText(' ').width;

  for (const word of words) {
    const width = ctx.measureText(word).width;
    const extra = current.words.length > 0 ? space + width : width;
    if (current.width + extra > maxWidth && current.words.length > 0) {
      lines.push(current);
      current = { words: [{ text: word, x: 0, width }], width, y: current.y + lineHeight };
    } else {
      current.words.push({ text: word, x: 0, width });
      current.width += extra;
    }
  }
  if (current.words.length > 0) lines.push(current);

  // Position words right-to-left inside each line (RTL reading order).
  for (const line of lines) {
    let cursor = 0;
    for (let i = line.words.length - 1; i >= 0; i -= 1) {
      const word = line.words[i];
      word.x = cursor;
      cursor += word.width + space;
    }
  }
  return lines;
}

export interface KineticOptions {
  centerX: number;
  maxWidth: number;
  lineHeight: number;
  fill: string;
  reveal: number; // 0..1
  glow?: string;
}

/** Draws wrapped text word by word, each word fading and rising into place. */
export function drawKineticText(ctx: CanvasRenderingContext2D, text: string, topY: number, options: KineticOptions): void {
  const lines = wrapWords(ctx, text, options.maxWidth, options.lineHeight, topY);
  const totalWords = lines.reduce((sum, line) => sum + line.words.length, 0);
  const revealed = Math.max(0, Math.min(1, options.reveal)) * totalWords;
  let seen = 0;

  ctx.save();
  ctx.textAlign = 'right';
  ctx.textBaseline = 'alphabetic';
  ctx.direction = 'rtl';
  for (const line of lines) {
    for (let i = line.words.length - 1; i >= 0; i -= 1) {
      const word = line.words[i];
      const order = seen + (line.words.length - 1 - i);
      const local = Math.max(0, Math.min(1, revealed - order));
      if (local > 0) {
        const alpha = local;
        const rise = (1 - local) * 26;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = options.fill;
        if (options.glow) {
          ctx.shadowColor = options.glow;
          ctx.shadowBlur = 24;
        }
        ctx.fillText(word.text, options.centerX + line.width / 2 - word.x, line.y + rise);
        ctx.shadowBlur = 0;
      }
    }
    seen += line.words.length;
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

/** Vertical gradient scrim so captions stay readable over any image. */
export function drawScrim(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  const gradient = ctx.createLinearGradient(0, height * 0.42, 0, height);
  gradient.addColorStop(0, 'rgba(4,8,7,0)');
  gradient.addColorStop(0.55, 'rgba(4,8,7,0.62)');
  gradient.addColorStop(1, 'rgba(3,6,6,0.96)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, height * 0.42, width, height * 0.58);
}

export function drawVignette(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  const gradient = ctx.createRadialGradient(width / 2, height / 2, Math.min(width, height) * 0.25, width / 2, height / 2, Math.max(width, height) * 0.75);
  gradient.addColorStop(0, 'rgba(0,0,0,0)');
  gradient.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
}

let grainTile: HTMLCanvasElement | null = null;

function getGrainTile(): HTMLCanvasElement {
  if (grainTile) return grainTile;
  const size = 220;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const image = ctx.createImageData(size, size);
    for (let i = 0; i < image.data.length; i += 4) {
      const value = 120 + Math.random() * 135;
      image.data[i] = value;
      image.data[i + 1] = value;
      image.data[i + 2] = value;
      image.data[i + 3] = 22;
    }
    ctx.putImageData(image, 0, 0);
  }
  grainTile = canvas;
  return canvas;
}

/** Light film grain hides upscaling softness and adds a printed feel. */
export function drawGrain(ctx: CanvasRenderingContext2D, width: number, height: number, frame: number): void {
  const tile = getGrainTile();
  const pattern = ctx.createPattern(tile, 'repeat');
  if (!pattern) return;
  ctx.save();
  ctx.globalAlpha = 0.5;
  ctx.translate((frame * 37) % tile.width, (frame * 53) % tile.height);
  ctx.fillStyle = pattern;
  ctx.fillRect(-tile.width, -tile.height, width + tile.width * 2, height + tile.height * 2);
  ctx.restore();
}

/** Draws an image covering the frame with a slow zoom/pan (Ken Burns). */
export function drawCover(
  ctx: CanvasRenderingContext2D,
  image: ImageBitmap | HTMLImageElement,
  width: number,
  height: number,
  zoom: number,
  panX: number,
  panY: number,
): void {
  const imageWidth = 'width' in image ? image.width : 1;
  const imageHeight = 'height' in image ? image.height : 1;
  const baseScale = Math.max(width / imageWidth, height / imageHeight);
  const scale = baseScale * zoom;
  const drawWidth = imageWidth * scale;
  const drawHeight = imageHeight * scale;
  const x = (width - drawWidth) / 2 + panX * (drawWidth - width) * 0.5;
  const y = (height - drawHeight) / 2 + panY * (drawHeight - height) * 0.5;
  ctx.drawImage(image, x, y, drawWidth, drawHeight);
}

/** Gold ring ornament used on the title and end cards. */
export function drawOrnament(ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number, progress: number): void {
  const p = Math.min(1, Math.max(0, progress));
  ctx.save();
  ctx.strokeStyle = COLORS.gold;
  ctx.lineWidth = 3;
  ctx.globalAlpha = 0.9 * p;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * (0.85 + 0.15 * p), -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p);
  ctx.stroke();

  ctx.globalAlpha = 0.55 * p;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.78, 0, Math.PI * 2);
  ctx.stroke();

  ctx.globalAlpha = p;
  ctx.fillStyle = COLORS.goldBright;
  ctx.beginPath();
  ctx.moveTo(cx, cy - radius * 0.32);
  ctx.lineTo(cx + radius * 0.22, cy);
  ctx.lineTo(cx, cy + radius * 0.32);
  ctx.lineTo(cx - radius * 0.22, cy);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
```

## src/render/poster.ts
```ts
import { COLORS, drawCover, drawGrain, drawVignette, font, roundRect } from './draw';

export type PosterTemplate = 'cover' | 'poster' | 'story';

export interface PosterOptions {
  template: PosterTemplate;
  title: string;
  subtitle: string;
  author: string;
  image: ImageBitmap | null;
}

const SIZES: Record<PosterTemplate, { width: number; height: number }> = {
  cover: { width: 1080, height: 1600 },
  poster: { width: 1080, height: 1350 },
  story: { width: 1080, height: 1920 },
};

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (ctx.measureText(candidate).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** Renders a book cover / promo poster / story card to a PNG blob. */
export async function renderPoster(options: PosterOptions): Promise<{ blob: Blob; width: number; height: number }> {
  const { width, height } = SIZES[options.template];
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas unavailable');

  await document.fonts.ready;

  ctx.fillStyle = COLORS.ink;
  ctx.fillRect(0, 0, width, height);

  if (options.image) {
    ctx.filter = 'saturate(0.95) contrast(1.06) brightness(0.92)';
    drawCover(ctx, options.image, width, height, 1.02, 0, 0);
    ctx.filter = 'none';
    const shade = ctx.createLinearGradient(0, 0, 0, height);
    shade.addColorStop(0, 'rgba(4,8,7,0.35)');
    shade.addColorStop(0.45, 'rgba(4,8,7,0.15)');
    shade.addColorStop(1, 'rgba(4,8,7,0.94)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, width, height);
  } else {
    const gradient = ctx.createRadialGradient(width / 2, height * 0.35, 30, width / 2, height * 0.5, height * 0.85);
    gradient.addColorStop(0, '#123a30');
    gradient.addColorStop(0.6, COLORS.inkSoft);
    gradient.addColorStop(1, '#040706');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
  }

  drawVignette(ctx, width, height);

  const inset = Math.round(width * 0.055);
  ctx.strokeStyle = 'rgba(217,180,91,0.85)';
  ctx.lineWidth = 3;
  ctx.strokeRect(inset, inset, width - inset * 2, height - inset * 2);
  ctx.strokeStyle = 'rgba(217,180,91,0.35)';
  ctx.lineWidth = 1.5;
  const inset2 = inset + 12;
  ctx.strokeRect(inset2, inset2, width - inset2 * 2, height - inset2 * 2);

  ctx.save();
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';

  ctx.fillStyle = COLORS.goldBright;
  ctx.font = font(30, 600, 'Cairo');
  ctx.fillText('ديوان الروائي', width / 2, inset + 74);

  ctx.fillStyle = COLORS.parchment;
  ctx.font = font(options.template === 'poster' ? 92 : 104, 700);
  const titleLines = wrap(ctx, options.title.trim() || 'بلا عنوان', width - inset * 4);
  const titleTop = height * (options.template === 'poster' ? 0.5 : 0.56);
  titleLines.slice(0, 4).forEach((line, index) => {
    ctx.fillText(line, width / 2, titleTop + index * (options.template === 'poster' ? 108 : 122));
  });

  const ruleY = titleTop + titleLines.slice(0, 4).length * 118 + 26;
  ctx.strokeStyle = 'rgba(217,180,91,0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(width / 2 - 120, ruleY);
  ctx.lineTo(width / 2 + 120, ruleY);
  ctx.stroke();

  if (options.subtitle.trim()) {
    ctx.fillStyle = COLORS.muted;
    ctx.font = font(34, 400, 'Cairo');
    wrap(ctx, options.subtitle.trim(), width - inset * 4)
      .slice(0, 3)
      .forEach((line, index) => ctx.fillText(line, width / 2, ruleY + 62 + index * 48));
  }

  ctx.fillStyle = COLORS.goldBright;
  ctx.font = font(44, 600, 'Cairo');
  ctx.fillText(options.author.trim() || 'حمدي خالد', width / 2, height - inset - 84);

  ctx.fillStyle = 'rgba(217,180,91,0.9)';
  roundRect(ctx, width / 2 - 34, height - inset - 56, 68, 2, 1);
  ctx.fill();
  ctx.restore();

  drawGrain(ctx, width, height, 7);

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('تعذّر تصدير الصورة');
  return { blob, width, height };
}
```

## src/render/quality.ts
```ts
/**
 * Picks the better of two generated candidates without a model:
 * a cheap sharpness + contrast score on a downscaled copy (variance of the
 * Laplacian, which drops on blurry or flat images).
 */
export async function scoreImage(bitmap: ImageBitmap): Promise<number> {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return 0;
  ctx.drawImage(bitmap, 0, 0, size, size);
  const { data } = ctx.getImageData(0, 0, size, size);

  const gray = new Float32Array(size * size);
  for (let i = 0; i < gray.length; i += 1) {
    const p = i * 4;
    gray[i] = 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2];
  }

  let sum = 0;
  let sumSq = 0;
  let count = 0;
  for (let y = 1; y < size - 1; y += 1) {
    for (let x = 1; x < size - 1; x += 1) {
      const i = y * size + x;
      const laplacian = 4 * gray[i] - gray[i - 1] - gray[i + 1] - gray[i - size] - gray[i + size];
      sum += laplacian;
      sumSq += laplacian * laplacian;
      count += 1;
    }
  }
  const mean = sum / count;
  return sumSq / count - mean * mean;
}

export function pickBest(scores: number[]): number {
  let best = 0;
  for (let i = 1; i < scores.length; i += 1) if (scores[i] > scores[best]) best = i;
  return best;
}
```

## src/render/timeline.ts
```ts
/** Pure timeline math for the video renderer — no canvas, no DOM, unit tested. */

export interface TimelineOptions {
  sceneSeconds: number;
  fps: number;
  introSeconds: number;
  outroSeconds: number;
  /** Crossfade length at the head of every scene. */
  transitionSeconds: number;
}

export interface Segment {
  index: number;
  start: number;
  duration: number;
}

export interface Timeline {
  intro: Segment;
  scenes: Segment[];
  outro: Segment;
  total: number;
  fps: number;
  totalFrames: number;
  transitionSeconds: number;
}

export const DEFAULT_TIMELINE: Omit<TimelineOptions, 'sceneSeconds'> = {
  fps: 30,
  introSeconds: 2.2,
  outroSeconds: 2.4,
  transitionSeconds: 0.45,
};

export function buildTimeline(sceneCount: number, options: TimelineOptions): Timeline {
  const count = Math.max(1, sceneCount);
  const scenes: Segment[] = [];
  let cursor = options.introSeconds;
  for (let index = 0; index < count; index += 1) {
    scenes.push({ index, start: cursor, duration: options.sceneSeconds });
    cursor += options.sceneSeconds;
  }
  const outro: Segment = { index: count, start: cursor, duration: options.outroSeconds };
  const total = cursor + options.outroSeconds;
  return {
    intro: { index: -1, start: 0, duration: options.introSeconds },
    scenes,
    outro,
    total,
    fps: options.fps,
    totalFrames: Math.round(total * options.fps),
    transitionSeconds: options.transitionSeconds,
  };
}

export type FramePhase = 'intro' | 'scene' | 'outro';

export interface FrameState {
  phase: FramePhase;
  /** Index of the scene being drawn; -1 for intro, scenes.length for outro. */
  sceneIndex: number;
  /** 0..1 inside the current segment. */
  progress: number;
  /** Previous scene still visible under a crossfade, when applicable. */
  previousSceneIndex: number | null;
  /** 0..1 crossfade weight of the current scene over the previous one. */
  transition: number;
}

export function locate(timeline: Timeline, time: number): FrameState {
  const t = Math.min(Math.max(time, 0), timeline.total - 1e-6);
  if (t < timeline.intro.duration) {
    return { phase: 'intro', sceneIndex: -1, progress: t / timeline.intro.duration, previousSceneIndex: null, transition: 1 };
  }
  for (const scene of timeline.scenes) {
    if (t >= scene.start && t < scene.start + scene.duration) {
      const local = t - scene.start;
      const progress = local / scene.duration;
      const previous = scene.index > 0 ? scene.index - 1 : null;
      if (previous !== null && local < timeline.transitionSeconds) {
        return {
          phase: 'scene',
          sceneIndex: scene.index,
          progress,
          previousSceneIndex: previous,
          transition: local / timeline.transitionSeconds,
        };
      }
      return { phase: 'scene', sceneIndex: scene.index, progress, previousSceneIndex: null, transition: 1 };
    }
  }
  const outroProgress = (t - timeline.outro.start) / timeline.outro.duration;
  return {
    phase: 'outro',
    sceneIndex: timeline.scenes.length,
    progress: Math.min(1, Math.max(0, outroProgress)),
    previousSceneIndex: null,
    transition: 1,
  };
}

/** Smooth ease-in-out used for every motion in the video. */
export function easeInOut(value: number): number {
  const t = Math.min(1, Math.max(0, value));
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

export function easeOut(value: number): number {
  const t = Math.min(1, Math.max(0, value));
  return 1 - Math.pow(1 - t, 3);
}
```

## src/render/video.ts
```ts
import { ArrayBufferTarget, Muxer } from 'mp4-muxer';
import { buildTimeline, easeInOut, easeOut, locate, type Timeline } from './timeline';
import {
  COLORS,
  drawCover,
  drawGrain,
  drawKineticText,
  drawOrnament,
  drawScrim,
  drawVignette,
  font,
} from './draw';

export interface SceneVisual {
  caption: string;
  image: ImageBitmap | null;
}

export interface VideoOptions {
  width: number;
  height: number;
  fps: number;
  sceneSeconds: number;
  brand: string;
  title: string;
  watermark: boolean;
}

export interface VideoResult {
  blob: Blob;
  mime: string;
  durationMs: number;
  width: number;
  height: number;
  encoder: 'webcodecs' | 'mediarecorder';
}

export type ProgressFn = (percent: number, note: string) => void;

const DEFAULT_OPTIONS: VideoOptions = {
  width: 1080,
  height: 1920,
  fps: 30,
  sceneSeconds: 4,
  brand: 'حمدي خالد',
  title: '',
  watermark: true,
};

function drawBackdrop(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  const gradient = ctx.createRadialGradient(width / 2, height * 0.42, 40, width / 2, height * 0.5, height * 0.8);
  gradient.addColorStop(0, '#0d2a24');
  gradient.addColorStop(0.55, COLORS.inkSoft);
  gradient.addColorStop(1, '#040706');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
}

function drawIntro(ctx: CanvasRenderingContext2D, options: VideoOptions, progress: number): void {
  const { width, height } = options;
  drawBackdrop(ctx, width, height);
  const p = easeOut(progress);
  drawOrnament(ctx, width / 2, height * 0.4, 150, p);

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.direction = 'rtl';
  ctx.globalAlpha = Math.min(1, p * 1.4);
  ctx.fillStyle = COLORS.goldBright;
  ctx.font = font(34, 600, 'Cairo');
  ctx.fillText('استوديو الروائي', width / 2, height * 0.4 - 210);

  ctx.fillStyle = COLORS.parchment;
  ctx.font = font(96, 700);
  const title = options.title.trim() || 'حكاية جديدة';
  const words = title.split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (ctx.measureText(candidate).width > width * 0.78 && line) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);
  const startY = height * 0.4 + 190;
  lines.slice(0, 3).forEach((text, index) => {
    ctx.fillText(text, width / 2, startY + index * 118);
  });

  ctx.globalAlpha = p * 0.85;
  ctx.strokeStyle = COLORS.gold;
  ctx.lineWidth = 2;
  const rule = width * 0.22 * p;
  ctx.beginPath();
  ctx.moveTo(width / 2 - rule, startY + lines.length * 118 + 30);
  ctx.lineTo(width / 2 + rule, startY + lines.length * 118 + 30);
  ctx.stroke();
  ctx.restore();
}

function drawSceneFrame(
  ctx: CanvasRenderingContext2D,
  options: VideoOptions,
  scene: SceneVisual,
  index: number,
  progress: number,
  previous: SceneVisual | null,
  transition: number,
): void {
  const { width, height } = options;
  ctx.fillStyle = COLORS.ink;
  ctx.fillRect(0, 0, width, height);

  const direction = index % 2 === 0 ? 1 : -1;
  const zoom = 1.04 + 0.11 * easeInOut(progress);
  const panX = direction * (easeInOut(progress) - 0.5) * 0.5;
  const panY = (index % 3 === 0 ? -1 : 1) * (easeInOut(progress) - 0.5) * 0.25;

  if (previous?.image && transition < 1) {
    ctx.globalAlpha = 1;
    ctx.filter = 'saturate(1.02) contrast(1.03)';
    drawCover(ctx, previous.image, width, height, 1.04 + 0.11 * 0.5, 0, 0);
    ctx.filter = 'none';
    ctx.globalAlpha = transition;
  }

  if (scene.image) {
    ctx.filter = 'saturate(1.05) contrast(1.05)';
    drawCover(ctx, scene.image, width, height, zoom, panX, panY);
    ctx.filter = 'none';
  } else {
    drawBackdrop(ctx, width, height);
  }
  ctx.globalAlpha = 1;

  drawVignette(ctx, width, height);
  drawScrim(ctx, width, height);

  // Caption: words rise into place early in the scene.
  const reveal = Math.max(0, Math.min(1, (progress - 0.12) / 0.35));
  ctx.save();
  ctx.font = font(76, 700, 'Cairo');
  drawKineticText(ctx, scene.caption, height * 0.7, {
    centerX: width / 2,
    maxWidth: width * 0.84,
    lineHeight: 104,
    fill: COLORS.parchment,
    reveal,
    glow: 'rgba(0,0,0,0.65)',
  });
  ctx.restore();

  // Gold index and hairline.
  ctx.save();
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = COLORS.gold;
  ctx.font = font(30, 600, 'Cairo');
  ctx.textAlign = 'left';
  ctx.direction = 'ltr';
  ctx.fillText(String(index + 1).padStart(2, '0'), 56, 96);
  ctx.fillRect(56, 116, 46, 2);
  ctx.restore();

  if (options.watermark) {
    ctx.save();
    ctx.globalAlpha = 0.72;
    ctx.fillStyle = COLORS.goldBright;
    ctx.font = font(26, 600, 'Cairo');
    ctx.textAlign = 'right';
    ctx.direction = 'rtl';
    ctx.fillText(options.brand, width - 56, 96);
    ctx.restore();
  }
}

function drawOutro(ctx: CanvasRenderingContext2D, options: VideoOptions, progress: number): void {
  const { width, height } = options;
  drawBackdrop(ctx, width, height);
  const p = easeOut(progress);
  drawOrnament(ctx, width / 2, height * 0.42, 130, p);

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.direction = 'rtl';
  ctx.globalAlpha = p;
  ctx.fillStyle = COLORS.parchment;
  ctx.font = font(68, 700, 'Cairo');
  ctx.fillText('من إنشاء', width / 2, height * 0.42 + 230);
  ctx.fillStyle = COLORS.goldBright;
  ctx.font = font(96, 700);
  ctx.fillText(options.brand, width / 2, height * 0.42 + 340);
  ctx.globalAlpha = p * 0.7;
  ctx.fillStyle = COLORS.muted;
  ctx.font = font(28, 400, 'Cairo');
  ctx.fillText('روايات · قصص · محتوى', width / 2, height * 0.42 + 420);
  ctx.restore();
}

/** Draws one frame of the finished video. Exported so the poster maker can reuse it. */
export function drawFrame(
  ctx: CanvasRenderingContext2D,
  timeline: Timeline,
  scenes: SceneVisual[],
  options: VideoOptions,
  time: number,
  frameIndex: number,
): void {
  const state = locate(timeline, time);
  const { width, height } = options;
  ctx.clearRect(0, 0, width, height);

  if (state.phase === 'intro') {
    drawIntro(ctx, options, state.progress);
  } else if (state.phase === 'scene') {
    const scene = scenes[state.sceneIndex] ?? { caption: '', image: null };
    const previous = state.previousSceneIndex !== null ? scenes[state.previousSceneIndex] ?? null : null;
    drawSceneFrame(ctx, options, scene, state.sceneIndex, state.progress, previous, state.transition);
  } else {
    drawOutro(ctx, options, state.progress);
  }
  drawGrain(ctx, width, height, frameIndex);
}

async function pickAvcConfig(width: number, height: number, fps: number, bitrate: number): Promise<VideoEncoderConfig | null> {
  if (typeof VideoEncoder === 'undefined') return null;
  const codecs = ['avc1.640028', 'avc1.4D0028', 'avc1.42E028', 'avc1.640033'];
  for (const codec of codecs) {
    try {
      const support = await VideoEncoder.isConfigSupported({ codec, width, height, bitrate, framerate: fps });
      if (support.supported) {
        return { codec, width, height, bitrate, framerate: fps, latencyMode: 'quality' };
      }
    } catch {
      /* try the next codec */
    }
  }
  return null;
}

async function renderWithWebCodecs(
  canvas: HTMLCanvasElement,
  timeline: Timeline,
  scenes: SceneVisual[],
  options: VideoOptions,
  onProgress: ProgressFn,
): Promise<VideoResult | null> {
  const bitrate = 8_000_000;
  const config = await pickAvcConfig(options.width, options.height, options.fps, bitrate);
  if (!config) return null;

  const muxer = new Muxer({
    target: new ArrayBufferTarget(),
    video: { codec: 'avc', width: options.width, height: options.height, frameRate: options.fps },
    fastStart: 'in-memory',
  });

  let encoderError: Error | null = null;
  const encoder = new VideoEncoder({
    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
    error: (error) => {
      encoderError = error;
    },
  });
  encoder.configure(config);

  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('canvas 2d context unavailable');

  const frameDuration = 1_000_000 / options.fps;
  for (let frame = 0; frame < timeline.totalFrames; frame += 1) {
    if (encoderError) throw encoderError;
    drawFrame(ctx, timeline, scenes, options, frame / options.fps, frame);
    const videoFrame = new VideoFrame(canvas, { timestamp: Math.round(frame * frameDuration), duration: Math.round(frameDuration) });
    encoder.encode(videoFrame, { keyFrame: frame % (options.fps * 2) === 0 });
    videoFrame.close();
    if (encoder.encodeQueueSize > 6) {
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
    }
    if (frame % 15 === 0) onProgress((frame / timeline.totalFrames) * 100, 'جاري ترميز الفيديو');
  }

  await encoder.flush();
  encoder.close();
  muxer.finalize();
  const buffer = muxer.target.buffer;
  onProgress(100, 'تم');
  return {
    blob: new Blob([buffer], { type: 'video/mp4' }),
    mime: 'video/mp4',
    durationMs: Math.round(timeline.total * 1000),
    width: options.width,
    height: options.height,
    encoder: 'webcodecs',
  };
}

async function renderWithMediaRecorder(
  canvas: HTMLCanvasElement,
  timeline: Timeline,
  scenes: SceneVisual[],
  options: VideoOptions,
  onProgress: ProgressFn,
): Promise<VideoResult> {
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('canvas 2d context unavailable');
  const stream = canvas.captureStream(options.fps);
  const mimeCandidates = ['video/mp4;codecs=avc1.42E01E', 'video/webm;codecs=vp9', 'video/webm'];
  const mime = mimeCandidates.find((type) => MediaRecorder.isTypeSupported(type)) ?? 'video/webm';
  const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 6_000_000 });
  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (event) => {
    if (event.data.size > 0) chunks.push(event.data);
  };

  const finished = new Promise<void>((resolve) => {
    recorder.onstop = () => resolve();
  });

  recorder.start(250);
  const startedAt = performance.now();
  await new Promise<void>((resolve) => {
    const step = () => {
      const elapsed = (performance.now() - startedAt) / 1000;
      const frame = Math.min(timeline.totalFrames - 1, Math.round(elapsed * options.fps));
      drawFrame(ctx, timeline, scenes, options, frame / options.fps, frame);
      onProgress(Math.min(99, (elapsed / timeline.total) * 100), 'جاري التسجيل');
      if (elapsed >= timeline.total) resolve();
      else requestAnimationFrame(step);
    };
    step();
  });
  recorder.stop();
  await finished;
  stream.getTracks().forEach((track) => track.stop());
  onProgress(100, 'تم');
  return {
    blob: new Blob(chunks, { type: mime }),
    mime,
    durationMs: Math.round(timeline.total * 1000),
    width: options.width,
    height: options.height,
    encoder: 'mediarecorder',
  };
}

export async function renderVideo(
  scenes: SceneVisual[],
  partial: Partial<VideoOptions>,
  onProgress: ProgressFn = () => {},
): Promise<VideoResult> {
  const options: VideoOptions = { ...DEFAULT_OPTIONS, ...partial };
  const timeline = buildTimeline(scenes.length, {
    sceneSeconds: options.sceneSeconds,
    fps: options.fps,
    introSeconds: 2.2,
    outroSeconds: 2.4,
    transitionSeconds: 0.45,
  });

  const canvas = document.createElement('canvas');
  canvas.width = options.width;
  canvas.height = options.height;

  await document.fonts.ready;
  await Promise.all([
    document.fonts.load(`700 96px "${'Amiri'}"`),
    document.fonts.load(`700 76px "Cairo"`),
    document.fonts.load(`600 34px "Cairo"`),
  ]);

  const viaWebCodecs = await renderWithWebCodecs(canvas, timeline, scenes, options, onProgress);
  if (viaWebCodecs) return viaWebCodecs;
  onProgress(0, 'المتصفح مش بيدعم الترميز السريع، بنسجّل بالطريقة الاحتياطية');
  return renderWithMediaRecorder(canvas, timeline, scenes, options, onProgress);
}

export { DEFAULT_OPTIONS };
```

## src/styles/app.css
```css
:root {
  --ink: #060a09;
  --ink-2: #0a1110;
  --panel: #0d1514;
  --panel-2: #101b18;
  --gold: #d9b45b;
  --gold-bright: #f3dc9a;
  --gold-dim: rgba(217, 180, 91, 0.22);
  --emerald: #1fa37c;
  --emerald-deep: #0f5d4a;
  --parchment: #f4ecd9;
  --muted: #9d9a8c;
  --text: #ece5d5;
  --text-dim: #a9a294;
  --danger: #d8715f;
  --radius: 18px;
  --shadow: 0 24px 60px rgba(0, 0, 0, 0.45);
}

* { box-sizing: border-box; }

html, body, #root { height: 100%; }

body {
  margin: 0;
  background:
    radial-gradient(1200px 700px at 85% -10%, rgba(31, 163, 124, 0.16), transparent 60%),
    radial-gradient(900px 600px at 10% 110%, rgba(217, 180, 91, 0.09), transparent 60%),
    #060a09;
  color: var(--text);
  font-family: 'Cairo', system-ui, sans-serif;
  font-size: 15px;
  line-height: 1.7;
  -webkit-font-smoothing: antialiased;
}

h1, h2, h3, h4 { font-family: 'Amiri', serif; margin: 0; font-weight: 700; letter-spacing: 0; }
p { margin: 0; }
button { font-family: inherit; }

.app {
  display: grid;
  grid-template-columns: 280px 1fr;
  min-height: 100vh;
}

/* ---------- sidebar ---------- */

.sidebar {
  position: sticky;
  top: 0;
  height: 100vh;
  padding: 26px 20px;
  display: flex;
  flex-direction: column;
  gap: 26px;
  background: linear-gradient(180deg, rgba(12, 20, 18, 0.96), rgba(7, 11, 10, 0.98));
  border-inline-end: 1px solid var(--gold-dim);
}

.brand { display: flex; align-items: center; gap: 12px; }
.brand-mark {
  width: 44px; height: 44px; display: grid; place-items: center;
  border-radius: 14px; color: var(--gold-bright); font-size: 20px;
  background: radial-gradient(circle at 30% 20%, rgba(217,180,91,0.28), rgba(15,93,74,0.35));
  border: 1px solid var(--gold-dim);
}
.brand-name { font-family: 'Amiri', serif; font-size: 21px; color: var(--gold-bright); }
.brand-sub { font-size: 11.5px; color: var(--text-dim); }

.nav { display: flex; flex-direction: column; gap: 6px; flex: 1; }
.nav-item {
  display: flex; align-items: center; gap: 12px;
  padding: 10px 12px; border-radius: 12px; cursor: pointer;
  background: transparent; border: 1px solid transparent; color: var(--text);
  text-align: start; transition: background 160ms ease, border-color 160ms ease;
}
.nav-item:hover { background: rgba(217, 180, 91, 0.06); }
.nav-item.is-active {
  background: linear-gradient(90deg, rgba(217, 180, 91, 0.14), rgba(31, 163, 124, 0.06));
  border-color: var(--gold-dim);
}
.nav-glyph { color: var(--gold); width: 18px; text-align: center; font-size: 15px; }
.nav-text { display: flex; flex-direction: column; line-height: 1.3; }
.nav-label { font-weight: 600; font-size: 14px; }
.nav-hint { font-size: 10.5px; color: var(--text-dim); }

.sidebar-foot { display: flex; align-items: center; gap: 8px; font-size: 11px; color: var(--text-dim); }
.dot { width: 7px; height: 7px; border-radius: 50%; background: var(--emerald); box-shadow: 0 0 12px var(--emerald); }

/* ---------- main ---------- */

.main { padding: 34px 40px 90px; max-width: 1180px; width: 100%; }

.page-head { margin-bottom: 22px; }
.page-title { font-size: 30px; color: var(--parchment); }
.page-sub { color: var(--text-dim); font-size: 13.5px; margin-top: 4px; }

.card {
  background: linear-gradient(180deg, rgba(18, 27, 25, 0.92), rgba(9, 14, 13, 0.94));
  border: 1px solid var(--gold-dim);
  border-radius: var(--radius);
  padding: 22px;
  box-shadow: var(--shadow), inset 0 1px 0 rgba(255, 255, 255, 0.03);
  margin-bottom: 18px;
}
.card-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; margin-bottom: 16px; }
.card-title { font-size: 20px; color: var(--gold-bright); }
.card-hint { font-size: 12px; color: var(--text-dim); margin-top: 2px; }
.card-actions { display: flex; gap: 8px; flex-wrap: wrap; }

/* ---------- controls ---------- */

.btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 8px;
  padding: 10px 18px; border-radius: 12px; cursor: pointer; font-size: 14px; font-weight: 600;
  border: 1px solid var(--gold-dim); background: transparent; color: var(--text);
  transition: transform 120ms ease, box-shadow 160ms ease, background 160ms ease;
}
.btn:disabled { opacity: 0.55; cursor: not-allowed; }
.btn-primary {
  background: linear-gradient(180deg, #f0d89a, #cf9f45);
  color: #1a1206; border-color: rgba(255, 236, 189, 0.6);
  box-shadow: 0 10px 26px rgba(217, 180, 91, 0.22);
}
.btn-primary:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 14px 30px rgba(217, 180, 91, 0.3); }
.btn-ghost:hover:not(:disabled) { background: rgba(217, 180, 91, 0.08); }
.btn-quiet { border-color: transparent; color: var(--text-dim); padding: 6px 10px; }
.btn-quiet:hover { color: var(--gold-bright); }
.btn-danger { border-color: rgba(216, 113, 95, 0.45); color: #e8a598; }

.spinner {
  width: 14px; height: 14px; border-radius: 50%;
  border: 2px solid rgba(255, 255, 255, 0.25); border-top-color: var(--gold-bright);
  animation: spin 700ms linear infinite;
}
@keyframes spin { to { transform: rotate(360deg); } }

.field { display: flex; flex-direction: column; gap: 6px; margin-bottom: 14px; }
.field-label { font-size: 12.5px; color: var(--gold); letter-spacing: 0.2px; }
.field-hint { font-size: 11px; color: var(--text-dim); }
.input {
  width: 100%; padding: 11px 14px; border-radius: 12px;
  background: #08100f; color: var(--text);
  border: 1px solid rgba(217, 180, 91, 0.18); font-family: inherit; font-size: 14px;
  outline: none; transition: border-color 160ms ease, box-shadow 160ms ease;
}
.input:focus { border-color: rgba(217, 180, 91, 0.55); box-shadow: 0 0 0 3px rgba(217, 180, 91, 0.1); }
.textarea { resize: vertical; line-height: 1.8; }
.select { appearance: none; }

.range { display: flex; align-items: center; gap: 12px; }
.range input[type='range'] { flex: 1; accent-color: var(--gold); }
.range-value { font-size: 12.5px; color: var(--gold-bright); min-width: 64px; text-align: end; }

.toggle {
  display: inline-flex; align-items: center; gap: 10px; padding: 8px 14px;
  border-radius: 999px; border: 1px solid var(--gold-dim); background: transparent;
  color: var(--text-dim); cursor: pointer; font-size: 13px;
}
.toggle.is-on { color: var(--gold-bright); border-color: rgba(217, 180, 91, 0.5); background: rgba(217, 180, 91, 0.08); }
.toggle-dot { width: 10px; height: 10px; border-radius: 50%; background: #2c3a36; }
.toggle.is-on .toggle-dot { background: var(--gold); box-shadow: 0 0 10px var(--gold); }

.grid-2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px; }
.row { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; }
.spread { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; }

/* ---------- progress ---------- */

.progress { margin-top: 14px; }
.progress-track { height: 6px; border-radius: 999px; background: rgba(255, 255, 255, 0.07); overflow: hidden; }
.progress-fill { height: 100%; background: linear-gradient(90deg, var(--emerald), var(--gold)); transition: width 240ms ease; }
.progress-note { display: flex; justify-content: space-between; font-size: 11.5px; color: var(--text-dim); margin-top: 6px; }

/* ---------- scenes ---------- */

.scenes { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 14px; }
.scene {
  border: 1px solid var(--gold-dim); border-radius: 16px; overflow: hidden;
  background: rgba(8, 13, 12, 0.7); display: flex; flex-direction: column;
}
.scene-media { aspect-ratio: 9 / 16; background: #070c0b; position: relative; display: grid; place-items: center; overflow: hidden; }
.scene-media img { width: 100%; height: 100%; object-fit: cover; display: block; }
.scene-placeholder { color: var(--text-dim); font-size: 12px; text-align: center; padding: 12px; }
.scene-body { padding: 12px; display: flex; flex-direction: column; gap: 8px; flex: 1; }
.scene-index { font-size: 11px; color: var(--gold); }
.scene-caption { font-size: 13px; line-height: 1.5; }
.scene-prompt { font-size: 10.5px; color: var(--text-dim); max-height: 48px; overflow: hidden; }
.scene-foot { display: flex; gap: 6px; margin-top: auto; }

.badge { display: inline-flex; align-items: center; padding: 2px 10px; border-radius: 999px; font-size: 11px; }
.badge-gold { background: rgba(217, 180, 91, 0.14); color: var(--gold-bright); }
.badge-emerald { background: rgba(31, 163, 124, 0.16); color: #6fe0b8; }
.badge-muted { background: rgba(255, 255, 255, 0.06); color: var(--text-dim); }
.badge-error { background: rgba(216, 113, 95, 0.16); color: #e8a598; }

.empty { text-align: center; padding: 40px 16px; color: var(--text-dim); }
.empty-ornament { font-size: 26px; color: var(--gold); margin-bottom: 8px; }
.empty h3 { font-size: 18px; color: var(--parchment); margin-bottom: 6px; }

.stat { display: flex; flex-direction: column; gap: 2px; }
.stat-value { font-family: 'Amiri', serif; font-size: 22px; color: var(--gold-bright); }
.stat-label { font-size: 11.5px; color: var(--text-dim); }

/* ---------- library / media ---------- */

.media-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: 12px; }
.media-card { border: 1px solid var(--gold-dim); border-radius: 14px; overflow: hidden; background: rgba(8, 13, 12, 0.7); }
.media-thumb { aspect-ratio: 3 / 4; background: #070c0b; display: grid; place-items: center; overflow: hidden; }
.media-thumb img, .media-thumb video { width: 100%; height: 100%; object-fit: cover; }
.media-body { padding: 10px; display: flex; flex-direction: column; gap: 6px; }
.media-name { font-size: 11.5px; color: var(--text-dim); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.preview-frame { border-radius: 16px; overflow: hidden; border: 1px solid var(--gold-dim); background: #040807; }
.preview-frame video { width: 100%; display: block; max-height: 70vh; background: #000; }
.preview-frame img { width: 100%; display: block; }

/* ---------- toasts ---------- */

.toasts { position: fixed; inset-block-end: 20px; inset-inline-start: 20px; display: flex; flex-direction: column; gap: 8px; z-index: 60; }
.toast {
  padding: 11px 16px; border-radius: 12px; font-size: 13px; max-width: 360px;
  background: rgba(14, 22, 20, 0.96); border: 1px solid var(--gold-dim); box-shadow: var(--shadow);
}
.toast-ok { border-color: rgba(31, 163, 124, 0.5); }
.toast-error { border-color: rgba(216, 113, 95, 0.55); color: #f0b8ad; }

/* ---------- mobile ---------- */

.tabbar { display: none; }

@media (max-width: 880px) {
  .app { grid-template-columns: 1fr; }
  .sidebar { display: none; }
  .main { padding: 20px 16px 110px; }
  .page-title { font-size: 24px; }
  .tabbar {
    display: grid; grid-auto-flow: column; gap: 2px;
    position: fixed; inset-inline: 0; inset-block-end: 0; z-index: 50;
    padding: 8px 6px calc(8px + env(safe-area-inset-bottom));
    background: rgba(8, 13, 12, 0.97);
    border-top: 1px solid var(--gold-dim);
    overflow-x: auto;
  }
  .tab {
    display: flex; flex-direction: column; align-items: center; gap: 2px;
    background: none; border: 0; color: var(--text-dim); font-size: 10px; padding: 4px 8px; border-radius: 10px;
  }
  .tab.is-active { color: var(--gold-bright); background: rgba(217, 180, 91, 0.1); }
  .tab-glyph { font-size: 15px; }
  .card { padding: 16px; border-radius: 16px; }
  .toasts { inset-inline: 12px; inset-block-end: 84px; }
  .toast { max-width: none; }
}
```

## src/ui/AssetImage.tsx
```tsx
import { useObjectUrl } from './kit';

/** Shows an image blob from the library without leaking object URLs on every render. */
export function AssetImage({ blob, alt, className }: { blob: Blob; alt: string; className?: string }) {
  const url = useObjectUrl(blob);
  if (!url) return null;
  return <img src={url} alt={alt} className={className} loading="lazy" />;
}

export function AssetVideo({ blob, className }: { blob: Blob; className?: string }) {
  const url = useObjectUrl(blob);
  if (!url) return null;
  return <video src={url} className={className} controls playsInline />;
}
```

## src/ui/kit.tsx
```tsx
import { useEffect, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';

type ButtonVariant = 'primary' | 'ghost' | 'quiet' | 'danger';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  loading?: boolean;
  icon?: ReactNode;
}

export function Button({ variant = 'ghost', loading = false, icon, children, className = '', disabled, ...rest }: ButtonProps) {
  return (
    <button type="button" className={`btn btn-${variant} ${className}`} disabled={disabled || loading} {...rest}>
      {loading ? <span className="spinner" aria-hidden /> : icon}
      <span>{children}</span>
    </button>
  );
}

export function Card({ title, hint, actions, children, className = '' }: { title?: string; hint?: string; actions?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`card ${className}`}>
      {(title || actions) && (
        <header className="card-head">
          <div>
            {title && <h2 className="card-title">{title}</h2>}
            {hint && <p className="card-hint">{hint}</p>}
          </div>
          {actions && <div className="card-actions">{actions}</div>}
        </header>
      )}
      {children}
    </section>
  );
}

export function Badge({ children, tone = 'gold' }: { children: ReactNode; tone?: 'gold' | 'emerald' | 'muted' | 'error' }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

export function EmptyState({ title, text }: { title: string; text: string }) {
  return (
    <div className="empty">
      <div className="empty-ornament">✦</div>
      <h3>{title}</h3>
      <p>{text}</p>
    </div>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  );
}

export function TextArea({ value, onChange, rows = 5, placeholder }: { value: string; onChange: (value: string) => void; rows?: number; placeholder?: string }) {
  return <textarea className="input textarea" rows={rows} value={value} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} />;
}

export function TextInput({ value, onChange, placeholder, type = 'text' }: { value: string; onChange: (value: string) => void; placeholder?: string; type?: string }) {
  return <input className="input" type={type} value={value} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} />;
}

export function Select<T extends string>({ value, onChange, options }: { value: T; onChange: (value: T) => void; options: { value: T; label: string }[] }) {
  return (
    <select className="input select" value={value} onChange={(event) => onChange(event.target.value as T)}>
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}

export function Range({ value, onChange, min, max, step = 1, suffix }: { value: number; onChange: (value: number) => void; min: number; max: number; step?: number; suffix?: string }) {
  return (
    <div className="range">
      <input type="range" min={min} max={max} step={step} value={value} onChange={(event) => onChange(Number(event.target.value))} />
      <span className="range-value">
        {value}
        {suffix ? ` ${suffix}` : ''}
      </span>
    </div>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (value: boolean) => void; label: string }) {
  return (
    <button type="button" className={`toggle ${checked ? 'is-on' : ''}`} onClick={() => onChange(!checked)} aria-pressed={checked}>
      <span className="toggle-dot" />
      <span>{label}</span>
    </button>
  );
}

export function Progress({ percent, note }: { percent: number; note?: string }) {
  return (
    <div className="progress">
      <div className="progress-track">
        <div className="progress-fill" style={{ width: `${Math.max(0, Math.min(100, percent))}%` }} />
      </div>
      <div className="progress-note">
        <span>{note ?? 'جاري التنفيذ'}</span>
        <span>{Math.round(percent)}%</span>
      </div>
    </div>
  );
}

export function useObjectUrl(blob: Blob | undefined): string | undefined {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    if (!blob) {
      setUrl(undefined);
      return;
    }
    const next = URL.createObjectURL(blob);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [blob]);
  return url;
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = 'noopener';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="stat">
      <span className="stat-value">{value}</span>
      <span className="stat-label">{label}</span>
    </div>
  );
}
```

## tests/planner.test.ts
```ts
import { describe, expect, it } from 'vitest';
import { fallbackPlan } from '../src/core/planner';

describe('fallbackPlan', () => {
  it('splits the idea into the requested number of scenes', () => {
    const plan = fallbackPlan({
      idea: 'بحار يبحث عن مدينة. الرمال تكشف الطريق. المدينة بتتكلم. النهاية مفتوحة.',
      style: 'cinematic',
      sceneCount: 3,
      brand: 'حمدي خالد',
    });
    expect(plan.scenes).toHaveLength(3);
    expect(plan.source).toBe('fallback');
    expect(plan.scenes.every((scene) => scene.prompt.length > 10)).toBe(true);
  });

  it('pads when the idea is shorter than the scene count', () => {
    const plan = fallbackPlan({ idea: 'فكرة قصيرة', style: 'ink', sceneCount: 4, brand: 'حمدي خالد' });
    expect(plan.scenes).toHaveLength(4);
  });
});
```

## tests/prompts.test.ts
```ts
import { describe, expect, it } from 'vitest';
import { buildImagePrompt, negativePrompt } from '../src/core/prompts';
import { STYLE_PRESETS } from '../src/core/types';

describe('buildImagePrompt', () => {
  it('keeps the scene prompt, adds framing and style', () => {
    const prompt = buildImagePrompt('a sailor on a wooden ship', { style: 'cinematic' });
    expect(prompt).toContain('a sailor on a wooden ship');
    expect(prompt).toContain('9:16');
    expect(prompt).toContain(STYLE_PRESETS.cinematic.suffix);
  });

  it('appends extra direction when given', () => {
    const prompt = buildImagePrompt('a gate', { style: 'anime', extra: 'same hero, green cloak' });
    expect(prompt.endsWith('same hero, green cloak')).toBe(true);
  });

  it('exposes a negative prompt per style', () => {
    expect(negativePrompt('noir')).toContain('text');
  });
});
```

## tests/queue.test.ts
```ts
import { describe, expect, it, vi } from 'vitest';
import { runQueue, sleep } from '../src/core/queue';

describe('runQueue', () => {
  it('runs tasks one at a time and keeps order', async () => {
    const order: string[] = [];
    const results = await runQueue(
      [1, 2, 3].map((n) => ({
        label: `t${n}`,
        run: async () => {
          order.push(`start${n}`);
          await sleep(5);
          order.push(`end${n}`);
          return n;
        },
      })),
      { minIntervalMs: 0 },
    );
    expect(results).toEqual([1, 2, 3]);
    expect(order).toEqual(['start1', 'end1', 'start2', 'end2', 'start3', 'end3']);
  });

  it('retries a failing task and honours retryAfterMs', async () => {
    let attempts = 0;
    const onRetry = vi.fn();
    const results = await runQueue(
      [
        {
          label: 'flaky',
          run: async () => {
            attempts += 1;
            if (attempts < 2) throw Object.assign(new Error('rate limited'), { retryAfterMs: 10 });
            return 'ok';
          },
        },
      ],
      { minIntervalMs: 0, hooks: { onRetry } },
    );
    expect(results).toEqual(['ok']);
    expect(attempts).toBe(2);
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('stops when aborted', async () => {
    const controller = new AbortController();
    controller.abort();
    const results = await runQueue([{ label: 'x', run: async () => 1 }], { minIntervalMs: 0, signal: controller.signal });
    expect(results).toEqual([]);
  });
});
```

## tests/timeline.test.ts
```ts
import { describe, expect, it } from 'vitest';
import { buildTimeline, easeInOut, locate } from '../src/render/timeline';

const options = { sceneSeconds: 4, fps: 30, introSeconds: 2.2, outroSeconds: 2.4, transitionSeconds: 0.45 };

describe('buildTimeline', () => {
  it('lays intro, scenes and outro back to back', () => {
    const timeline = buildTimeline(3, options);
    expect(timeline.intro.start).toBe(0);
    expect(timeline.scenes[0].start).toBeCloseTo(2.2);
    expect(timeline.scenes[2].start).toBeCloseTo(2.2 + 8);
    expect(timeline.outro.start).toBeCloseTo(2.2 + 12);
    expect(timeline.total).toBeCloseTo(2.2 + 12 + 2.4);
    expect(timeline.totalFrames).toBe(Math.round(timeline.total * 30));
  });

  it('never returns zero scenes', () => {
    const timeline = buildTimeline(0, options);
    expect(timeline.scenes).toHaveLength(1);
  });
});

describe('locate', () => {
  const timeline = buildTimeline(2, options);

  it('reports the intro first', () => {
    const state = locate(timeline, 1);
    expect(state.phase).toBe('intro');
    expect(state.progress).toBeGreaterThan(0.4);
  });

  it('reports a crossfade at the head of the second scene', () => {
    const state = locate(timeline, timeline.scenes[1].start + 0.2);
    expect(state.phase).toBe('scene');
    expect(state.sceneIndex).toBe(1);
    expect(state.previousSceneIndex).toBe(0);
    expect(state.transition).toBeCloseTo(0.2 / 0.45, 5);
  });

  it('drops the previous scene once the transition ends', () => {
    const state = locate(timeline, timeline.scenes[1].start + 1);
    expect(state.previousSceneIndex).toBeNull();
    expect(state.transition).toBe(1);
  });

  it('lands on the outro at the end', () => {
    const state = locate(timeline, timeline.total + 5);
    expect(state.phase).toBe('outro');
    expect(state.progress).toBeLessThanOrEqual(1);
  });
});

describe('easeInOut', () => {
  it('is symmetric and clamped', () => {
    expect(easeInOut(0)).toBe(0);
    expect(easeInOut(0.5)).toBeCloseTo(0.5);
    expect(easeInOut(1)).toBe(1);
    expect(easeInOut(-3)).toBe(0);
    expect(easeInOut(9)).toBe(1);
  });
});
```

## tsconfig.json
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "skipLibCheck": true,
    "isolatedModules": true,
    "resolveJsonModule": true,
    "allowImportingTsExtensions": false,
    "noEmit": true,
    "types": ["vite/client"]
  },
  "include": ["src", "tests"]
}
```

## vite.config.ts
```ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

/**
 * The studio is a client-only app: every model call goes straight from the
 * browser to the free provider, and video rendering happens on the device.
 * The production build is a single self-contained index.html so it can be
 * hosted on GitHub Pages (or opened straight from disk) with no server.
 */
export default defineConfig({
  base: './',
  plugins: [react(), viteSingleFile()],
  build: {
    target: 'es2022',
    cssCodeSplit: false,
    assetsInlineLimit: 100_000_000,
    chunkSizeWarningLimit: 4000,
  },
});
```
