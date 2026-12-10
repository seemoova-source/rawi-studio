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
