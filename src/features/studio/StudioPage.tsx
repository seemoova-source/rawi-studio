import { useEffect, useMemo, useRef, useState } from 'react';
import { useStudio } from '../../app/store';
import { buildPlan } from '../../core/planner';
import { runQueue } from '../../core/queue';
import { STYLE_PRESETS, type Project, type Scene, type StyleId } from '../../core/types';
import { generateImageWithRetry, getImageProvider } from '../../providers';
import { pickBest, scoreImage } from '../../render/quality';
import { renderVideo, type SceneVisual } from '../../render/video';
import { Badge, Button, Card, Field, Progress, Range, Select, TextArea, downloadBlob, safeFilename, useObjectUrl } from '../../ui/kit';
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
  const restoredRef = useRef(false);

  // Reopen the most recent project after a refresh, so closing the tab never loses the studio view.
  useEffect(() => {
    if (restoredRef.current || project || projects.length === 0) return;
    restoredRef.current = true;
    setProject(projects[0]);
  }, [projects, project]);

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
    // Reuse the generation progress bar so a rate-limit wait is visible instead of silent.
    setGenerating(true);
    setGenProgress({ percent: 10, note: `مشهد ${scene.index + 1}: بنولّد صورة تانية` });
    try {
      const image = await generateImageWithRetry(
        provider,
        { prompt: scene.prompt, width: 1080, height: 1920 },
        {
          onWait: ({ attempt, attempts, waitMs, message }) =>
            setGenProgress({
              percent: genProgress.percent,
              note: `${message} — إعادة المحاولة لوحدها بعد ${Math.round(waitMs / 1000)} ثانية (${attempt + 1} من ${attempts})`,
            }),
        },
      );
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
    } finally {
      setGenerating(false);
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
                        <Button variant="quiet" onClick={() => downloadBlob(asset.blob, safeFilename(`scene-${scene.index + 1}-${scene.caption || ''}`, `scene-${scene.index + 1}`, 'jpg'))}>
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
                  onClick={() => videoAsset && downloadBlob(videoAsset.blob, safeFilename(project.title || '', 'rawi-video', videoAsset.mime.includes('mp4') ? 'mp4' : 'webm'))}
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
