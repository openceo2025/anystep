/* リンクを送ったときに出る画像（OGP）と、ホーム画面に置いたときのアイコンを作る道具。
 *
 *   node scripts/og.ts            ぜんぶ作りなおす（public/og/<id>.png・home.png と、public/ のアイコン）
 *   node scripts/og.ts linear     その単元の画像だけ
 *
 * 単元の名前・一言・絵（src/catalog.ts・src/home/art.ts）を変えたら、動かして、できた画像もいっしょにコミットする。
 * ビルドのたびに作らないのは、写真をとるのにブラウザが要り、公開の作業が重くなるから。
 * 色・文字・絵は、ホームの画面と同じ CSS を使う（ホームを開いて、中身だけを入れかえて写す）。 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import { AREAS, READY, type ThemeInfo } from '../src/catalog.ts';
import { artSVG } from '../src/home/art.ts';
import { HOME_NAME } from '../src/home/markup.ts';
import { serve } from './serve.ts';

const only = process.argv[2];
const pub = join(import.meta.dirname, '..', 'public');
mkdirSync(join(pub, 'og'), { recursive: true });

const CSS = `
*{box-sizing:border-box}
body{margin:0;background:#fff}
/* 画面のかざりの丸は、写さない */
body::before,body::after{display:none!important}
.og{position:relative;width:1200px;height:630px;overflow:hidden;background:var(--bg);padding:58px 64px;font-family:var(--ui);color:var(--ink)}
.og::before,.og::after{content:"";position:absolute;border-radius:50%;background:var(--c);opacity:.13}
.og::before{width:560px;height:560px;right:-130px;top:-210px}.og::after{width:360px;height:360px;left:-150px;bottom:-190px}
.og>*{position:relative;z-index:1}
.og-top{display:flex;align-items:center;gap:22px;font-size:34px;font-weight:900}
.og-top b{color:var(--accent)}
.og-chip{font-size:27px;font-weight:700;padding:7px 24px 8px;border-radius:99px;color:#fff;background:var(--c)}
.og-main{display:flex;align-items:center;gap:52px;height:400px;margin-top:6px}
.og-txt{flex:1;min-width:0}
.og-name{margin:0;font-weight:900;font-size:92px;line-height:1.16;letter-spacing:-.01em;white-space:nowrap;transform-origin:left center;width:max-content}
.og-desc{margin:22px 0 0;font-size:35px;font-weight:700;line-height:1.5;color:var(--ink-2)}
.og-pic{flex:none;width:474px;padding:26px;border-radius:44px;background:var(--surface);box-shadow:0 22px 50px -18px rgba(28,60,110,.32);color:var(--c)}
.og-pic .art{border-radius:26px;background:color-mix(in srgb,var(--c) 9%,var(--surface))}
.og-foot{display:flex;gap:34px;align-items:center;font-size:30px;font-weight:700;color:var(--ink-2)}
.og-foot i{font-style:normal;display:inline-flex;align-items:center;gap:12px}
.og-foot i::before{content:"";width:14px;height:14px;border-radius:50%;background:var(--c)}
.og-home .og-main{height:330px}.og-home .og-txt{max-width:540px}.og-home .og-foot{flex-wrap:wrap;gap:12px 34px;width:540px}
.og-home .og-name{font-size:104px}.og-home .og-name b{color:var(--accent)}
.og-grid{position:absolute;right:0;top:-44px;display:grid;grid-template-columns:repeat(2,232px);gap:18px}
.og-grid span{padding:10px;border-radius:26px;background:var(--surface);box-shadow:0 14px 30px -16px rgba(28,60,110,.3)}
.og-grid .art{border-radius:18px;background:color-mix(in srgb,currentColor 9%,var(--surface))}
.icon{display:grid;place-items:center;background:#3D8BF2;color:#fff;font:italic 700 74px/1 "Noto Serif",serif}
.icon span{transform:translateY(-6%)}
`;
const FOOT = `<div class="og-foot"><i>1手ずつ動く解説</i><i>自分の問題を入れて解ける</i><i>4つのレベル</i></div>`;
const card = (t: ThemeInfo): string => `<div class="og" style="--c:var(${AREAS[t.area].color})">
<div class="og-top"><span>中学数学<b>STEP</b></span><span class="og-chip">中${t.grade}・${AREAS[t.area].name}</span></div>
<div class="og-main"><div class="og-txt"><p class="og-name">${t.step}</p><p class="og-desc">${t.desc}</p></div><div class="og-pic">${artSVG(t.id, t.name)}</div></div>
${FOOT}</div>`;
/** ホームの画像にならべる単元（学年と分野がまざるように） */
const HOME = ['equation', 'linear', 'volume', 'prob', 'similar', 'quadratic'];
const homeCard = (): string => {
  const list = HOME.map((id) => READY.find((t) => t.id === id)).filter((t): t is ThemeInfo => !!t);
  return `<div class="og og-home" style="--c:var(--accent)">
<div class="og-top"><span class="og-chip">中1・中2・中3</span></div>
<div class="og-main"><div class="og-txt"><p class="og-name">中学数学<b>STEP</b></p><p class="og-desc">1手ずつ動くから、分かる。</p></div>
<div class="og-grid">${list.map((t) => `<span style="color:var(${AREAS[t.area].color})">${artSVG(t.id, t.name)}</span>`).join('')}</div></div>
${FOOT}</div>`;
};

const server = await serve();
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, colorScheme: 'light' });
  await page.goto(`${server.base}/`, { waitUntil: 'networkidle' });
  await page.addStyleTag({ content: CSS });
  const shoot = async (html: string, file: string, w: number, h: number): Promise<void> => {
    await page.setViewportSize({ width: w, height: h });
    await page.evaluate(async (x) => {
      document.body.className = 'kit';
      document.body.innerHTML = x;
      /* 名前が長い単元は、入る大きさまで字をちぢめる */
      const n = document.querySelector<HTMLElement>('.og-name');
      const box = n?.parentElement?.clientWidth ?? 0;
      if (n && n.scrollWidth > box) n.style.fontSize = `${Math.floor((parseFloat(getComputedStyle(n).fontSize) * box) / n.scrollWidth)}px`;
      await Promise.all([...document.fonts].filter((f) => f.status === 'loading').map((f) => f.loaded));
      await document.fonts.ready;
    }, html);
    await page.waitForTimeout(120);
    writeFileSync(join(pub, file), await page.screenshot({ clip: { x: 0, y: 0, width: w, height: h } }));
    console.log(file);
  };
  for (const t of READY) if (!only || only === t.id) await shoot(card(t), `og/${t.id}.png`, 1200, 630);
  if (!only || only === 'home') await shoot(homeCard(), 'og/home.png', 1200, 630);
  if (!only || only === 'icon')
    for (const [file, s] of [['apple-touch-icon.png', 180], ['icon-192.png', 192], ['icon-512.png', 512]] as const)
      await shoot(`<div class="icon" style="width:${s}px;height:${s}px;font-size:${Math.round(s * 0.66)}px"><span>x</span></div>`, file, s, s);
  console.log(HOME_NAME);
} finally {
  await browser.close();
  await server.close();
}
