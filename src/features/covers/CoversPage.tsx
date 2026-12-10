import { useState } from 'react';
import { useStudio } from '../../app/store';
import { getImageProvider } from '../../providers';
import { ProviderError } from '../../providers/types';
import { buildImagePrompt } from '../../core/prompts';
import { renderPoster, type PosterTemplate } from '../../render/poster';
import { Badge, Button, Card, Field, Progress, Select, TextArea, TextInput, downloadBlob, safeFilename, useObjectUrl } from '../../ui/kit';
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

  /**
   * The free image tier allows one image every 45 s per IP. A second click inside that window
   * comes back as a rate-limit error with its own retry-after, so wait it out and try again
   * instead of asking the user to click once more.
   */
  async function generateBackground(prompt: string) {
    const provider = getImageProvider(settings);
    const maxAttempts = 4;
    for (let attempt = 1; ; attempt += 1) {
      try {
        return await provider.generate({ prompt, width: 1080, height: 1920 });
      } catch (error) {
        const retryAfterMs = error instanceof ProviderError ? error.retryAfterMs : undefined;
        if (attempt >= maxAttempts || (!retryAfterMs && attempt > 1)) throw error;
        // The provider's retry-after can undershoot its own 45 s window, so never come back
        // sooner than the window itself.
        const waitMs = Math.min(Math.max(retryAfterMs ?? 0, 46000), 90000);
        setProgress({ percent: 20, note: `النموذج المجاني مشغول — إعادة المحاولة لوحدها بعد ${Math.round(waitMs / 1000)} ثانية` });
        await new Promise((resolve) => window.setTimeout(resolve, waitMs));
        setProgress({ percent: 30, note: `بنعيد المحاولة (${attempt + 1} من ${maxAttempts})` });
      }
    }
  }

  async function loadBitmap(): Promise<ImageBitmap | null> {
    if (selectedAssetId) {
      const asset = assets.find((item) => item.id === selectedAssetId);
      if (asset) return createImageBitmap(asset.blob);
    }
    if (imagePrompt.trim().length > 3) {
      const prompt = buildImagePrompt(imagePrompt, { style: 'cinematic' as StyleId, vertical: template === 'poster' });
      const image = await generateBackground(prompt);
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
            <Button variant="primary" onClick={() => downloadBlob(poster.blob, safeFilename(title || '', 'rawi-cover', 'png'))}>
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
