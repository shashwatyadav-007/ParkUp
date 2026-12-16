import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';

beforeEach(() => {
  // A test that does not say how the server answers must not reach a real one.
  vi.stubGlobal('fetch', () => Promise.reject(new Error('This test did not stub fetch.')));
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
});
