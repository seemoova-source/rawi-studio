import { ProviderError, type ImageProvider, type ImageRequest, type ImageResult } from './types';

/**
 * Cloudflare Workers AI — free allowance of 10,000 neurons/day on every account.
 * Model: @cf/black-forest-labs/flux-1-schnell (Apache-2.0 weights, commercial use allowed).
 * Needs an account id and an API token with the "Workers AI" permission — both free.
 * Kept optional: the studio works without it, this is the higher-resolution route.
 */
export function createCloudflareProvider(accountId: string, token: string): ImageProvider {
  return {
    id: 'cloudflare',
    label: 'Cloudflare Workers AI — FLUX.1 schnell (مفتاح مجاني)',
    ready: () => accountId.trim().length > 0 && token.trim().length > 0,
    async generate(request: ImageRequest): Promise<ImageResult> {
      if (!accountId.trim() || !token.trim()) {
        throw new ProviderError('auth', 'محتاج Account ID و API Token من Cloudflare في الإعدادات.');
      }
      const url = `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/@cf/black-forest-labs/flux-1-schnell`;
      let response: Response;
      try {
        response = await fetch(url, {
          method: 'POST',
          headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
          body: JSON.stringify({ prompt: request.prompt, steps: 6 }),
        });
      } catch {
        throw new ProviderError('network', 'تعذّر الوصول لـ Cloudflare. لو المتصفح منع الطلب، شغّل التطبيق محليًا.');
      }
      if (!response.ok) {
        throw new ProviderError('bad_response', `Cloudflare رفض الطلب (${response.status}). راجع المفتاح أو الحد اليومي.`);
      }
      const data = (await response.json()) as { result?: { image?: string }; success?: boolean };
      const base64 = data.result?.image;
      if (!base64) throw new ProviderError('bad_response', 'Cloudflare رجّع رد بدون صورة.');
      const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
      const blob = new Blob([bytes], { type: 'image/jpeg' });
      const bitmap = await createImageBitmap(blob);
      const result: ImageResult = { blob, width: bitmap.width, height: bitmap.height, model: 'flux-1-schnell' };
      bitmap.close();
      return result;
    },
  };
}
