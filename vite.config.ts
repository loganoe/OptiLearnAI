import path from 'path';
import { fileURLToPath } from 'url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  server: {
    port: 2999,
    host: 'localhost',
    allowedHosts: ['logan-vimalaraj-z690-c-d5.tail7579f5.ts.net'],
  },
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(dirname, '.'),
    }
  }
});
