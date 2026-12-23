/* ページの HTML を、単元の一覧（src/catalog.ts）から組み立てる Vite のプラグイン。
 *
 * 単元は30をこえる。どれも中身のほとんど同じ index.html を手で書くと、1か所の直しを全部に入れることになり、
 * 入れわすれも出る。そこで HTML のファイルは置かず、開発サーバーでもビルドでも、ここで作ったものを使う。
 *   /          テーマを選ぶホーム（src/home/）
 *   /<id>/     各単元（src/steps/<id>/main.ts）
 * <title>・説明・OGP は、検索や、リンクを送ったときの表示に使われるので、JavaScript に頼らず HTML に書いておく。 */
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite';
import { THEMES, type ThemeInfo } from '../src/catalog.ts';
import { HOME_ABOUT, HOME_NAME, homeHTML } from '../src/home/markup.ts';
import { kindIndex } from './kinds.ts';

const esc = (s: string): string => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/** 公開している場所。OGP の画像とページの場所は、https:// から始まる全部の形で書く決まりなので、ここに書く */
export const SITE = 'https://step.mind-atlas.org';

function page(o: { id: string; title: string; about: string; css: string[]; body: string; script: string; cls?: string; head?: string }): string {
  return `<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(o.title)}</title>
<!-- 限定公開のあいだは、検索に出さない。公開するとき（docs/PLAN.md の P0-10）に外す -->
<meta name="robots" content="noindex">
<meta name="description" content="${esc(o.about)}">
<meta name="format-detection" content="telephone=no">
<meta name="theme-color" content="#F2F6FB" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#0E1626" media="(prefers-color-scheme: dark)">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${HOME_NAME}">
<meta property="og:url" content="${SITE}/${o.id === 'home' ? '' : `${o.id}/`}">
<meta property="og:title" content="${esc(o.title)}">
<meta property="og:description" content="${esc(o.about)}">
<!-- リンクを送ったときの画像とアイコンは、scripts/og.ts が作る -->
<meta property="og:image" content="${SITE}/og/${o.id}.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/manifest.webmanifest">
${o.head ? `${o.head}\n` : ''}${o.css.map((c) => `<link rel="stylesheet" href="/src/styles/${c}.css">`).join('\n')}
</head>
<body${o.cls ? ` class="${o.cls}"` : ''}>
${o.body}
<script type="module" src="${o.script}"></script>
</body>
</html>
`;
}
export const stepPage = (t: ThemeInfo): string =>
  page({
    id: t.id,
    title: t.step,
    about: t.about,
    css: ['app', 'kit'],
    body: `<noscript><p class="nojs">このページは JavaScript を使って、式を動かして見せます。ブラウザの設定で JavaScript を有効にしてから、もう一度開いてください。</p></noscript>
<div class="app"><!-- 画面（ホーム・問題を入力・解く）は、シェル（src/shell/markup.ts）がステップ定義から組み立てる --></div>
<div id="sheet" hidden></div>
<div id="toast" class="toast" role="status" aria-live="polite"></div>`,
    script: `/src/steps/${t.id}/main.ts`,
    /* kit：新しい単元の印。方程式STEP の見た目は、もとのままにする */
    cls: t.id === 'equation' ? '' : 'kit',
  });
export const homePage = (): string =>
  page({
    id: 'home',
    title: `${HOME_NAME}｜1手ずつ動くから、分かる`,
    about: HOME_ABOUT,
    css: ['app', 'kit', 'home'],
    body: homeHTML(),
    script: '/src/home/main.ts',
    cls: 'kit',
    /* はじめのころ、方程式STEP は / にあった。そのころに配った問題のリンク（/?q=…）を生かす */
    head: `<script>if(/[?&](q|lv|s)=/.test(location.search))location.replace('equation/'+location.search+location.hash)</script>`,
  });

const STEPS = fileURLToPath(new URL('../src/steps/', import.meta.url));
/** ページのファイル名（root からの相対パス） → 中身。main.ts がまだ無い単元（作っている途中）は、ページも作らない */
export function allPages(): Map<string, string> {
  const m = new Map<string, string>([['index.html', homePage()]]);
  for (const t of THEMES) if (existsSync(resolve(STEPS, t.id, 'main.ts'))) m.set(`${t.id}/index.html`, stepPage(t));
  return m;
}

/** 入口の名前 → ページのファイル名（ビルドの設定に渡す） */
export const pageInputs = (): Record<string, string> => Object.fromEntries([...allPages().keys()].map((f) => [f === 'index.html' ? 'index' : f.split('/')[0], f]));

/** ホームが、さがしはじめたときに読む、問題の型の一覧（scripts/kinds.ts） */
const KINDS = 'virtual:kinds';

export function pages(): Plugin {
  let all = allPages();
  let root = process.cwd();
  const nameOf = (id: string): string | null => {
    for (const f of all.keys()) if (id === f || resolve(root, f).split('\\').join('/') === id.split('\\').join('/')) return f;
    return null;
  };
  return {
    name: 'anystep:pages',
    enforce: 'pre',
    configResolved(c) {
      root = c.root;
    },
    /* ビルド：ファイルが無くても、あるものとしてあつかう */
    resolveId(id) {
      if (id === KINDS) return '\0' + KINDS;
      const f = nameOf(id);
      return f ? resolve(root, f).split('\\').join('/') : null;
    },
    async load(id) {
      if (id === '\0' + KINDS) return `export const KINDS = JSON.parse(${JSON.stringify(JSON.stringify(await kindIndex()))});`;
      const f = nameOf(id);
      return f ? all.get(f)! : null;
    },
    /* 開発サーバー：/signed/ などに来たら、その場で作って返す */
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = new URL(req.url ?? '/', 'http://localhost');
        const path = url.pathname;
        /* 単元のファイルを足したときに、開発サーバーを起動しなおさなくてよいように */
        if (path.endsWith('/') || path.endsWith('.html')) all = allPages();
        if (all.has(`${path.slice(1)}/index.html`)) {
          res.writeHead(302, { Location: `${path}/${url.search}` });
          res.end();
          return;
        }
        const f = path.endsWith('/') ? `${path.slice(1)}index.html` : path.slice(1);
        const html = all.get(f);
        if (!html) {
          next();
          return;
        }
        server
          .transformIndexHtml(`/${f}`, html)
          .then((h) => {
            res.setHeader('Content-Type', 'text/html; charset=utf-8');
            res.setHeader('Cache-Control', 'no-cache');
            res.end(h);
          })
          .catch(next);
      });
    },
  };
}
