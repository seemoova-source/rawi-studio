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
