import { describeProviderError } from '../providers/types';

/**
 * A tiny serial queue with pacing and retry.
 *
 * The free image route allows one image every 45 seconds per IP, so requests
 * must never overlap and must respect the provider's `retry-after`. Everything
 * the studio sends goes through this queue.
 */
export interface QueueTask<T> {
  run: () => Promise<T>;
  label: string;
}

export interface QueueHooks {
  onStart?: (label: string, index: number, total: number) => void;
  onDone?: (label: string, index: number, total: number) => void;
  onRetry?: (label: string, attempt: number, waitMs: number, reason: string) => void;
}

export const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** The free image route allows one image every 45 s per IP; a retry never comes back sooner. */
export const RATE_LIMIT_WINDOW_MS = 46000;

export interface RunOptions {
  /** Minimum gap between the end of one task and the start of the next. */
  minIntervalMs: number;
  maxAttempts?: number;
  hooks?: QueueHooks;
  signal?: AbortSignal;
}

export async function runQueue<T>(tasks: QueueTask<T>[], options: RunOptions): Promise<T[]> {
  const { minIntervalMs, maxAttempts = 4, hooks = {}, signal } = options;
  const results: T[] = [];
  let lastFinishedAt = 0;

  for (let index = 0; index < tasks.length; index += 1) {
    if (signal?.aborted) break;
    const task = tasks[index];

    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      const wait = lastFinishedAt + minIntervalMs - Date.now();
      if (wait > 0) await sleep(wait);
      if (signal?.aborted) break;

      hooks.onStart?.(task.label, index, tasks.length);
      try {
        results.push(await task.run());
        lastFinishedAt = Date.now();
        hooks.onDone?.(task.label, index, tasks.length);
        break;
      } catch (error) {
        lastFinishedAt = Date.now();
        const retryAfter = (error as { retryAfterMs?: number }).retryAfterMs ?? 0;
        const rateLimited = (error as { code?: string }).code === 'rate_limited';
        const isLast = attempt === maxAttempts;
        if (isLast) throw error;
        const waitMs = Math.max(retryAfter, minIntervalMs, rateLimited ? RATE_LIMIT_WINDOW_MS : 0);
        hooks.onRetry?.(task.label, attempt, waitMs, describeProviderError(error));
        await sleep(waitMs);
      }
    }
  }

  return results;
}
