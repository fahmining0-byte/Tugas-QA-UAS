import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));

// Hasil build ditulis ke ../public supaya Express (src/app.js) tetap melayani UI tanpa perubahan.
export default defineConfig({
  root,
  base: './',
  plugins: [vue()],
  build: { outDir: '../public', emptyOutDir: true },
  server: {
    port: 5173,
    proxy: {
      '/auth': 'http://localhost:3000',
      '/products': 'http://localhost:3000',
      '/orders': 'http://localhost:3000',
      '/health': 'http://localhost:3000',
    },
  },
});
