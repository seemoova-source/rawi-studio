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
