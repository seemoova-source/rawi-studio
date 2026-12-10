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
