import { defineConfig, type Plugin } from 'vite';

/* @fontsource の CSS は、1つの文字のファイルを woff2 と woff（古いブラウザ用）の2つの形で書いている。
 * このサイトは es2022 が動くブラウザ（Safari 15 以降など）向けで、どれも woff2 を読めるので、woff の指定を消す。
 * 消さないと、だれも読まない woff（約8MB）が dist に入る。
 * CSS の @import で読むと、この変換を通らない。そのため、文字の CSS は JS から import する（src/styles/fonts.ts）。 */
function woff2Only(): Plugin {
  return {
    name: 'anystep:woff2-only',
    enforce: 'pre',
    transform(code, id) {
      if (!/[\\/]@fontsource[\\/].+\.css(\?|$)/.test(id)) return null;
      return { code: code.replace(/,\s*url\([^)]*\.woff\)\s*format\(['"]woff['"]\)/g, ''), map: null };
    },
  };
}

// ステップごとに1ページ（equation/ など）。base を相対にして、どのパスに置いても動くようにする。
export default defineConfig({
  base: './',
  plugins: [woff2Only()],
  server: { port: 8123, strictPort: true },
  preview: { port: 8124, strictPort: true },
  build: {
    target: 'es2022',
    /* 小さな文字のファイルを CSS の中に埋めこまない。埋めこむと、最初に読む CSS が大きくなり（約200KB）、
     * 画面に出ない文字のぶんまで全部読むことになる。ファイルのままなら、ブラウザは要る文字のぶんだけを読む。 */
    assetsInlineLimit: (file) => (/\.woff2?$/.test(file) ? false : undefined),
    rollupOptions: {
      input: {
        index: 'index.html',
        equation: 'equation/index.html',
      },
    },
  },
});
