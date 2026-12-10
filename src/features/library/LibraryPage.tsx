import { useState } from 'react';
import { useStudio } from '../../app/store';
import { formatBytes } from '../../core/ids';
import type { AssetKind } from '../../core/types';
import { Badge, Button, Card, EmptyState, Select, Stat, downloadBlob, safeFilename } from '../../ui/kit';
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
                  <Button variant="quiet" onClick={() => downloadBlob(asset.blob, safeFilename(asset.name, 'rawi-file', asset.name.includes('.') ? asset.name.split('.').pop() || 'bin' : 'bin'))}>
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
