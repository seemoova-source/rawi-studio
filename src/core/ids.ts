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
