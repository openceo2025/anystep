import { defineConfig } from 'vite';

// ステップごとに1ページ（equation/ など）。base を相対にして、どのパスに置いても動くようにする。
export default defineConfig({
  base: './',
  server: { port: 8123, strictPort: true },
  preview: { port: 8124, strictPort: true },
  build: {
    target: 'es2022',
    rollupOptions: {
      input: {
        index: 'index.html',
        equation: 'equation/index.html',
      },
    },
  },
});
