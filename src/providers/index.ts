import { createCloudflareProvider } from './cloudflare';
import { pollinationsProvider } from './pollinations';
import type { ImageProvider } from './types';
import type { Settings } from '../core/types';

export function getImageProvider(settings: Settings): ImageProvider {
  if (settings.provider === 'cloudflare') return createCloudflareProvider(settings.cfAccountId, settings.cfToken);
  return pollinationsProvider;
}

export * from './types';
