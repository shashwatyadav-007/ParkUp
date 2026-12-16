import { describe, expect, it, vi } from 'vitest';

import { neverAnswer } from '../../tests/neverAnswer';
import { getJson, REQUEST_TIMEOUT_MS } from './http';

describe('getJson', () => {
  // Waits for real: fake timers do not control AbortSignal.timeout.
  it('gives up on a server that never answers', { timeout: 15_000 }, async () => {
    vi.stubGlobal('fetch', neverAnswer);
    const began = performance.now();
    await expect(getJson('/slow', new AbortController().signal)).rejects.toMatchObject({
      name: 'TimeoutError',
    });
    const elapsedMs = performance.now() - began;
    expect(elapsedMs).toBeGreaterThan(REQUEST_TIMEOUT_MS - 100);
    expect(elapsedMs).toBeLessThan(REQUEST_TIMEOUT_MS + 2_000);
  });

  it('stops at once when the caller cancels', async () => {
    vi.stubGlobal('fetch', neverAnswer);
    const caller = new AbortController();
    const result = getJson('/slow', caller.signal);
    caller.abort();
    await expect(result).rejects.toMatchObject({ name: 'AbortError' });
  });
});
