import { ProviderError, type ChatMessage, type ImageProvider, type ImageRequest, type ImageResult } from './types';

/**
 * Pollinations "Classic" API — free, no sign-up, no key.
 *  - Images: GET image.pollinations.ai/prompt/{prompt}  (1 image every 45 s per IP, model: sana)
 *  - Text:   POST text.pollinations.ai/openai (OpenAI-compatible chat completions, free tier)
 * Verified 2026-12-09: 200 OK + `access-control-allow-origin: *`, so the browser can call it directly.
 */
const IMAGE_BASE = 'https://image.pollinations.ai/prompt/';
const TEXT_BASE = 'https://text.pollinations.ai/openai';

export async function pollinationsImage(request: ImageRequest): Promise<ImageResult> {
  const params = new URLSearchParams({
    width: String(request.width),
    height: String(request.height),
    nologo: 'true',
    seed: String(request.seed ?? Math.floor(Math.random() * 1_000_000)),
  });
  if (request.negative) params.set('negative', request.negative);
  const url = `${IMAGE_BASE}${encodeURIComponent(request.prompt)}?${params.toString()}`;

  let response: Response;
  try {
    response = await fetch(url);
  } catch {
    throw new ProviderError('network', 'تعذّر الوصول لمزوّد الصور. اتأكد من الإنترنت.');
  }

  if (!response.ok) {
    const retryAfter = Number(response.headers.get('retry-after') ?? '0');
    let message = `المزوّد رفض الطلب (${response.status}).`;
    let code = 'rate_limited';
    try {
      const body = (await response.json()) as { error?: { code?: string; message?: string } };
      if (body.error?.message) message = body.error.message;
      if (body.error?.code && body.error.code !== 'FREE_LIMIT') code = 'bad_response';
    } catch {
      /* keep the generic message */
    }
    throw new ProviderError(
      code === 'rate_limited' ? 'rate_limited' : 'bad_response',
      message,
      retryAfter ? retryAfter * 1000 : undefined,
    );
  }

  const blob = await response.blob();
  const bitmap = await createImageBitmap(blob);
  const result: ImageResult = {
    blob,
    width: bitmap.width,
    height: bitmap.height,
    model: response.headers.get('x-model-used') ?? 'pollinations',
  };
  bitmap.close();
  return result;
}

export async function pollinationsChat(messages: ChatMessage[], json = true): Promise<string> {
  let response: Response;
  try {
    response = await fetch(TEXT_BASE, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        model: 'openai',
        messages,
        ...(json ? { response_format: { type: 'json_object' } } : {}),
      }),
    });
  } catch {
    throw new ProviderError('network', 'تعذّر الوصول لنموذج النصوص. اتأكد من الإنترنت.');
  }

  if (!response.ok) {
    throw new ProviderError('bad_response', `نموذج النصوص رفض الطلب (${response.status}).`);
  }

  const data = (await response.json()) as { choices?: { message?: { content?: string } }[] };
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new ProviderError('bad_response', 'رد فارغ من نموذج النصوص.');
  return content;
}

export const pollinationsProvider: ImageProvider = {
  id: 'pollinations',
  label: 'Pollinations — مجاني بدون مفتاح',
  ready: () => true,
  generate: pollinationsImage,
};
