import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

import { parseApiUrl } from './src/config/apiUrl.ts';

export default defineConfig(({ mode }) => {
  // Stops `dev` and `build` at once, instead of shipping a client that cannot work.
  parseApiUrl(loadEnv(mode, import.meta.dirname).VITE_API_URL);

  return {
    plugins: [react(), tailwindcss()],
    // The server allows exactly one client origin, so never move to another port.
    server: { port: 5173, strictPort: true },
    preview: { port: 5173, strictPort: true },
  };
});
