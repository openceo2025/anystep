import { defineConfig, type Plugin } from 'vite';
import { pageInputs, pages } from './scripts/pages.ts';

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

// 単元ごとに1ページ（equation/ など。HTML は scripts/pages.ts が作る）。base を相対にして、どのパスに置いても動くようにする。
export default defineConfig({
  base: './',
  plugins: [pages(), woff2Only()],
  server: { port: 8123, strictPort: true },
  preview: { port: 8124, strictPort: true },
  build: {
    target: 'es2022',
    /* 小さな文字のファイルを CSS の中に埋めこまない。埋めこむと、最初に読む CSS が大きくなり（約200KB）、
     * 画面に出ない文字のぶんまで全部読むことになる。ファイルのままなら、ブラウザは要る文字のぶんだけを読む。 */
    assetsInlineLimit: (file) => (/\.woff2?$/.test(file) ? false : undefined),
    rollupOptions: {
      input: pageInputs(),
      output: {
        /* 文字の CSS（gzip で約100KB）は、どのステップのページでも同じなので、1つの共通ファイル（fonts-*.css）に分ける。
         * ページごとの CSS に入れると、単元がふえたときに、ページを移るたびに同じものを読みなおすことになる。
         * 共通ファイルなら、ブラウザは1回読めば、ほかのページではキャッシュを使う（assets は1年キャッシュ）。 */
        codeSplitting: {
          groups: [{ name: 'fonts', test: /[\\/]@fontsource[\\/]|[\\/]src[\\/]styles[\\/]fonts\.ts$/ }],
        },
      },
    },
  },
});
