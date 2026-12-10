import { describe, expect, it, vi } from 'vitest';
import { runQueue, sleep } from '../src/core/queue';

describe('runQueue', () => {
  it('runs tasks one at a time and keeps order', async () => {
    const order: string[] = [];
    const results = await runQueue(
      [1, 2, 3].map((n) => ({
        label: `t${n}`,
        run: async () => {
          order.push(`start${n}`);
          await sleep(5);
          order.push(`end${n}`);
          return n;
        },
      })),
      { minIntervalMs: 0 },
    );
    expect(results).toEqual([1, 2, 3]);
    expect(order).toEqual(['start1', 'end1', 'start2', 'end2', 'start3', 'end3']);
  });

  it('retries a failing task and honours retryAfterMs', async () => {
    let attempts = 0;
    const onRetry = vi.fn();
    const results = await runQueue(
      [
        {
          label: 'flaky',
          run: async () => {
            attempts += 1;
            if (attempts < 2) throw Object.assign(new Error('rate limited'), { retryAfterMs: 10 });
            return 'ok';
          },
        },
      ],
      { minIntervalMs: 0, hooks: { onRetry } },
    );
    expect(results).toEqual(['ok']);
    expect(attempts).toBe(2);
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('stops when aborted', async () => {
    const controller = new AbortController();
    controller.abort();
    const results = await runQueue([{ label: 'x', run: async () => 1 }], { minIntervalMs: 0, signal: controller.signal });
    expect(results).toEqual([]);
  });
});
