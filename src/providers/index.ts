import { createCloudflareProvider } from './cloudflare';
import { pollinationsProvider } from './pollinations';
import { describeProviderError } from './types';
import type { ImageProvider, ImageRequest, ImageResult } from './types';
import type { Settings } from '../core/types';

export function getImageProvider(settings: Settings): ImageProvider {
  if (settings.provider === 'cloudflare') return createCloudflareProvider(settings.cfAccountId, settings.cfToken);
  return pollinationsProvider;
}

export interface RetryInfo {
  attempt: number;
  attempts: number;
  waitMs: number;
  message: string;
}

/**
 * One image, retried on its own. The free tier allows one image every 45 s per IP and answers
 * sooner-than-that attempts with its own retry-after, which can undershoot that window, so the
 * wait is never shorter than the window itself. Used everywhere a single image is requested so
 * the user never has to press the button again.
 */
export async function generateImageWithRetry(
  provider: ImageProvider,
  request: ImageRequest,
  options: { attempts?: number; onWait?: (info: RetryInfo) => void } = {},
): Promise<ImageResult> {
  const attempts = options.attempts ?? 4;
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await provider.generate(request);
    } catch (error) {
      const retryAfterMs = (error as { retryAfterMs?: number }).retryAfterMs ?? 0;
      const rateLimited = (error as { code?: string }).code === 'rate_limited';
      if (attempt >= attempts || (!rateLimited && attempt > 1)) throw error;
      const waitMs = Math.min(Math.max(retryAfterMs, rateLimited ? 46000 : 0), 90000);
      options.onWait?.({ attempt, attempts, waitMs, message: describeProviderError(error) });
      await new Promise((resolve) => setTimeout(resolve, waitMs));
    }
  }
}

export * from './types';
