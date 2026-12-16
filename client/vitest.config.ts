import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: './tests/setup.ts',
    // Fixed here, so that tests never depend on a developer's .env file.
    env: { VITE_API_URL: 'http://api.test' },
    sequence: { shuffle: true },
    // Longer than a single wait in tests/setup.ts, so that the wait can explain a failure.
    testTimeout: 15_000,
  },
});
