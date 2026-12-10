export interface ImageRequest {
  prompt: string;
  width: number;
  height: number;
  seed?: number;
  negative?: string;
}

export interface ImageResult {
  blob: Blob;
  width: number;
  height: number;
  model: string;
}

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface ImageProvider {
  id: 'pollinations' | 'cloudflare';
  label: string;
  /** True when the provider has everything it needs to make a call. */
  ready(): boolean;
  generate(request: ImageRequest): Promise<ImageResult>;
}

export type ProviderErrorCode = 'rate_limited' | 'auth' | 'network' | 'bad_response';

export class ProviderError extends Error {
  code: ProviderErrorCode;
  retryAfterMs?: number;

  constructor(code: ProviderErrorCode, message: string, retryAfterMs?: number) {
    super(message);
    this.name = 'ProviderError';
    this.code = code;
    this.retryAfterMs = retryAfterMs;
  }
}
