/* 図だけを、まとめて見る道具（画面を作る前に、図の部品や単元の図を確かめる）。サーバーは自分で動かす（scripts/serve.ts）。
 *
 *   node scripts/figs.ts <ファイル.ts>            そのファイルが書き出した図（Scene か、Scene の配列か、名前 → 図）をならべて写真にする
 *   node scripts/figs.ts <ファイル.ts> --dark     暗い画面
 *   つけたし：--out 名前、-c 1行にならべる数（省くと 4）
 * 写真は test-results/shots/ に入る。図のおかしい所（文字の重なり・はみ出し）も、いっしょに出す。 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';
import { sceneProblems, sceneToHTML, type Scene } from '../src/figure/scene.ts';
import { serve } from './serve.ts';

const args = process.argv.slice(2);
const flag = (n: string): string | null => (args.includes(n) ? (args[args.indexOf(n) + 1] ?? '') : null);
const file = args.find((a) => a.endsWith('.ts'));
if (!file) throw new Error('図を書き出すファイルを書いてください');
const mod = (await import(pathToFileURL(resolve(file)).href)) as Record<string, unknown>;
const list: { name: string; s: Scene }[] = [];
const isScene = (x: unknown): x is Scene => !!x && typeof x === 'object' && 'els' in x && 'view' in x;
const walk = (name: string, x: unknown): void => {
  if (isScene(x)) list.push({ name, s: x });
  else if (Array.isArray(x)) x.forEach((y, i) => walk(`${name}[${i}]`, y));
  else if (x && typeof x === 'object') for (const [k, y] of Object.entries(x)) walk(name === 'default' ? k : `${name}.${k}`, y);
};
for (const [k, v] of Object.entries(mod)) walk(k, v);
if (!list.length) throw new Error('このファイルは、図（Scene）を1つも書き出していません。export const 図の名前 = … の形で書き出してください（関数は、呼んだ結果を書き出す）');

const cols = Number(flag('-c') ?? 4);
const server = await serve();
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: cols * 357 + 14, height: 600 }, colorScheme: args.includes('--dark') ? 'dark' : 'light' });
const page = await ctx.newPage();
/* 本物の書体と見た目で写すために、できている単元のページを開いて、中身だけを図に入れかえる */
await page.goto(`${server.base}/signed/`);
await page.evaluate((h) => {
  document.body.innerHTML = h;
  document.body.className = 'kit';
  document.body.insertAdjacentHTML('beforeend', '<style>body::before,body::after{display:none!important}html,body{height:auto!important}</style>');
}, `<div style="display:flex;flex-wrap:wrap;gap:14px;padding:14px;align-items:flex-start">${list
    .map(({ name, s }) => {
      const bad = sceneProblems(s);
      return `<div style="width:343px"><div style="font:12px sans-serif;padding:2px 4px">${name}：${s.alt.replace(/</g, '&lt;')}</div><div style="background:var(--surface);border-radius:14px;overflow:hidden">${sceneToHTML(s)}</div>${bad.map((x) => `<div style="font:11px sans-serif;color:#d33">★ ${x.replace(/</g, '&lt;')}</div>`).join('')}</div>`;
    })
    .join('')}</div>`);
/* 図の文字の書体が届くのを待つ */
await page.waitForTimeout(300);
await page.evaluate(async () => {
  await document.fonts.ready;
});
const out = join(import.meta.dirname, '..', 'test-results', 'shots');
mkdirSync(out, { recursive: true });
const f = join(out, `${flag('--out') ?? 'figs'}.png`);
writeFileSync(f, await page.screenshot({ fullPage: true }));
await b.close();
await server.close();
console.log(f);
for (const { name, s } of list) for (const p of sceneProblems(s)) console.log(`★ ${name}：${p}`);
