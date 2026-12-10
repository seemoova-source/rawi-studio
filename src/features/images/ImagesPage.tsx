import { useState } from 'react';
import { useStudio } from '../../app/store';
import { STYLE_PRESETS, type StyleId } from '../../core/types';
import { buildImagePrompt, negativePrompt } from '../../core/prompts';
import { runQueue } from '../../core/queue';
import { getImageProvider } from '../../providers';
import { Badge, Button, Card, Field, Progress, Range, Select, TextArea, downloadBlob, safeFilename } from '../../ui/kit';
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
                    <Button variant="quiet" onClick={() => downloadBlob(asset.blob, safeFilename(asset.name, 'rawi-image', 'jpg'))}>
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
