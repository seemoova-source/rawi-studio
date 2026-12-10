import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

/**
 * The studio is a client-only app: every model call goes straight from the
 * browser to the free provider, and video rendering happens on the device.
 * The production build is a single self-contained index.html so it can be
 * hosted on GitHub Pages (or opened straight from disk) with no server.
 */
export default defineConfig({
  base: './',
  plugins: [react(), viteSingleFile()],
  build: {
    target: 'es2022',
    cssCodeSplit: false,
    assetsInlineLimit: 100_000_000,
    chunkSizeWarningLimit: 4000,
  },
});
