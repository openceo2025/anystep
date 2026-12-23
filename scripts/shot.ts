/* 画面写真をまとめてとる道具。サーバーは自分で動かす（scripts/serve.ts）ので、これだけで使える。
 *
 *   node scripts/shot.ts signed                    その単元の主な画面を、1枚にならべた写真（一覧）にする
 *   node scripts/shot.ts signed 2                  レベル2の1問を、1手ずつ全部とってならべる（図と式の動きのあと）
 *   node scripts/shot.ts signed 2 -s abc           問題の種を決める（同じ問題が出る）
 *   node scripts/shot.ts signed -q calcE…          そのコードの問題を、1手ずつ
 *   node scripts/shot.ts signed --input            入力の画面（型ごとに、例を入れた所）
 *   node scripts/shot.ts signed --points           まとめの画面
 *   node scripts/shot.ts signed --quiz 2           やってみる（問いの画面）
 *   node scripts/shot.ts signed --why -q calcE…    なぜ？を、1つずつ
 *   node scripts/shot.ts / --page                  好きなページを1枚（パスを書く）
 *   node scripts/shot.ts signed --levels           4つのレベルの1問ずつを、1手ずつ全部（4枚の写真を、1回で）
 *   つけたし：--dark 暗い画面、-w 320 幅、--out 名前 保存する名前、--hi 2倍の細かさ（小さい字やふちを確かめるとき。写真は大きくなる）
 *
 * 写真は test-results/shots/ に入る（コミットされない）。最後に保存した場所を出す。 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium, type Browser, type Page } from '@playwright/test';
import { decodeVals, encodeVals } from '../src/kit/codec.ts';
import { makeTools, seeded } from '../src/kit/rng.ts';
import type { Theme } from '../src/kit/theme.ts';
import { serve } from './serve.ts';

const args = process.argv.slice(2);
const has = (n: string): boolean => args.includes(n);
const flag = (n: string): string | null => (has(n) ? (args[args.indexOf(n) + 1] ?? '') : null);
/* 知らない引数のまま動くと、ほかの写真を上書きしてしまう */
const KNOWN = ['-s', '-q', '-w', '--out', '--input', '--points', '--quiz', '--why', '--page', '--levels', '--dark', '--hi', '--lv'];
const odd = args.filter((a) => a.startsWith('-') && !KNOWN.includes(a) && !/^-?\d/.test(a));
if (odd.length) {
  console.error(`知らない引数：${odd.join(' ')}\n使える引数：${KNOWN.join(' ')}（使い方は、このファイルの先頭）`);
  process.exit(1);
}
const id = args.find((a) => !a.startsWith('-') && !/^\d+$/.test(a));
if (!id) {
  console.error('単元の名前を書いてください（例：node scripts/shot.ts signed --levels --out signed-a）。使い方は、このファイルの先頭');
  process.exit(1);
}
const server = await serve();
const BASE = server.base;
const W = Number(flag('-w') ?? 375);
const OUT = join(process.cwd(), 'test-results', 'shots');
mkdirSync(OUT, { recursive: true });

interface Shot {
  png: Buffer;
  cap: string;
}
const errs: string[] = [];

async function open(b: Browser, path: string, h: number = 740): Promise<Page> {
  const ctx = await b.newContext({ viewport: { width: W, height: h }, deviceScaleFactor: has('--hi') ? 2 : 1, reducedMotion: 'reduce', colorScheme: has('--dark') ? 'dark' : 'light', locale: 'ja-JP' });
  const page = await ctx.newPage();
  /* うまく動かないときに、長く待たないように */
  page.setDefaultTimeout(8000);
  page.on('console', (m) => {
    /* 自分用のサーバーは、読みなおしのための接続を持たない。そのお知らせは無視する */
    if (m.type() === 'error' && !/WebSocket|\[vite\]|Vite server/.test(m.text())) errs.push(m.text());
  });
  page.on('pageerror', (e) => {
    if (!/WebSocket/.test(String(e))) errs.push(String(e));
  });
  await page.goto(BASE + path);
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
  /* 問題のコードがまちがっていると、ホームにもどる。気づかずに待たないように、すぐに止める */
  if (/[?&]q=./.test(path))
    await page
      .locator('#c-next')
      /* 「やってみる」では、このボタンは隠れている。見えるのを待たずに、ページにあるかだけを見る */
      .waitFor({ state: 'attached', timeout: 4000 })
      .catch(() => {
        throw new Error(`問題を開けませんでした（コードがちがうかもしれません）：${path}`);
      });
  return page;
}
const settle = (p: Page): Promise<void> =>
  p.evaluate(async () => {
    await document.fonts.ready;
    await new Promise((r) => setTimeout(r, 60));
  });

/** 写真を、番号と説明をつけて1枚にならべる */
async function sheet(b: Browser, name: string, all: Shot[], cols: number, cell: number): Promise<string> {
  /* たてに長い写真は、読めるように、いくつかの列に切り分ける（同じ写真を、ずらして見せる） */
  const COL = 1500;
  const shots = all.flatMap((s) => {
    const w = s.png.readUInt32BE(16),
      h = (s.png.readUInt32BE(20) * cell) / w;
    if (h <= COL * 1.25) return [{ ...s, y: 0, h }];
    const n = Math.ceil(h / COL);
    return Array.from({ length: n }, (_, i) => ({ ...s, cap: `${s.cap}（${i + 1}/${n}）`, y: Math.max(0, i * COL - 20), h: Math.min(COL + 20, h - Math.max(0, i * COL - 20)) }));
  });
  cols = Math.max(cols, Math.min(shots.length, 4));
  const ctx = await b.newContext({ viewport: { width: cols * (cell + 14) + 14, height: 600 }, deviceScaleFactor: has('--hi') ? 2 : 1 });
  const page = await ctx.newPage();
  await page.setContent(
    `<body style="margin:0;background:#889;font:13px sans-serif"><div style="display:flex;flex-wrap:wrap;gap:14px;padding:14px;align-items:flex-start">${shots
      .map((s, i) => `<div style="width:${cell}px"><div style="background:#223;color:#fff;padding:3px 7px">${i + 1}. ${s.cap.replace(/</g, '&lt;')}</div><div style="height:${s.h}px;overflow:hidden"><img style="display:block;width:${cell}px;margin-top:${-s.y}px" src="data:image/png;base64,${s.png.toString('base64')}"></div></div>`)
      .join('')}</div></body>`,
  );
  const f = join(OUT, `${name}.png`);
  writeFileSync(f, await page.screenshot({ fullPage: true }));
  await ctx.close();
  return f;
}

/** 1問を、1手ずつ：図のカードと、いまの行だけを切りとる */
async function story(b: Browser, path: string): Promise<Shot[]> {
  const page = await open(b, path, 900);
  const out: Shot[] = [];
  const clip = async (cap: string): Promise<void> => {
    await settle(page);
    const box = await page.evaluate(() => {
      /* 図と、いまの行を、続けて写せるように、ほかの行をかくす */
      document.querySelectorAll<HTMLElement>('#steps .row').forEach((r) => (r.style.display = r.classList.contains('cur') ? '' : 'none'));
      document.querySelectorAll<HTMLElement>('.ctrl,.lhead,.hdr,.spacer').forEach((e) => (e.style.visibility = 'hidden'));
      window.scrollTo(0, 0);
      const p = document.querySelector('.pcard')!.getBoundingClientRect();
      const last = [...document.querySelectorAll<HTMLElement>('#steps .row.cur, #done .done-card, #sv-fig:not([hidden])')].map((e) => e.getBoundingClientRect().bottom);
      return { x: 0, y: p.top - 6, width: document.documentElement.clientWidth, height: Math.max(p.bottom, ...last) - p.top + 14 };
    });
    out.push({ png: await page.screenshot({ clip: box, fullPage: true }), cap });
    await page.evaluate(() => {
      document.querySelectorAll<HTMLElement>('#steps .row').forEach((r) => (r.style.display = ''));
      document.querySelectorAll<HTMLElement>('.ctrl,.lhead,.hdr,.spacer').forEach((e) => (e.style.visibility = ''));
    });
  };
  await clip('はじめ');
  for (let i = 0; i < 40; i++) {
    const nx = page.locator('#c-next');
    if (await nx.isDisabled()) break;
    await nx.click();
    await page.waitForFunction(() => !(document.getElementById('c-play') as HTMLButtonElement).disabled);
    await clip((await page.locator('#steps .row.cur .chip').textContent()) ?? '');
  }
  await page.context().close();
  return out;
}

async function whys(b: Browser, path: string): Promise<Shot[]> {
  const page = await open(b, path, 1100);
  const out: Shot[] = [];
  for (let i = 0; i < 40; i++) {
    const nx = page.locator('#c-next');
    if (await nx.isDisabled()) break;
    await nx.click();
    await page.waitForFunction(() => !(document.getElementById('c-play') as HTMLButtonElement).disabled);
    const q = page.locator('#steps .row.cur button[data-act="why"]');
    if (!(await q.count())) continue;
    await q.click();
    await page.locator('#sheet .sheet').waitFor();
    await settle(page);
    /* 動く図は、最後の形になるまで待つ */
    await page.waitForFunction(() => !document.querySelector('#sheet [data-playing]'), undefined, { timeout: 15_000 });
    out.push({ png: await page.locator('#sheet .sheet').screenshot(), cap: (await page.locator('#wt').textContent()) ?? '' });
    await page.click('#w-close');
    await page.waitForTimeout(120);
  }
  await page.context().close();
  return out;
}
/** やってみる：問いが出た所を写し、まちがいをえらんでから、正解をえらんで進む */
async function quizzes(b: Browser, path: string): Promise<Shot[]> {
  const page = await open(b, path, 1000);
  const out: Shot[] = [];
  let last = '';
  for (let i = 0; i < 40; i++) {
    await page.waitForFunction((k) => (!document.getElementById('quiz')!.hidden && document.getElementById('quiz')!.dataset.n !== k) || document.querySelector('#done .done-card'), last);
    if (await page.locator('#done .done-card').count()) break;
    last = (await page.locator('#quiz').getAttribute('data-n')) ?? '';
    const n = await page.locator('#quiz button[data-c]').count();
    let shot = false;
    for (let c = 0; c < n; c++) {
      await page.locator(`#quiz button[data-c="${c}"]`).click();
      if (await page.locator(`#quiz button[data-c="${c}"].ok`).count()) break;
      if (!shot) {
        await settle(page);
        const el = page.locator('#quiz');
        out.push({ png: await el.screenshot(), cap: `問い${i + 1}（1つまちがえた所）` });
        shot = true;
      }
    }
  }
  await settle(page);
  out.push({ png: await page.locator('#done').screenshot(), cap: 'おわり' });
  await page.context().close();
  return out;
}
async function inputs(b: Browser): Promise<Shot[]> {
  const page = await open(b, `/${id}/?s=input`, 900);
  const n = Math.max(1, await page.locator('#fm-kinds button').count());
  const out: Shot[] = [];
  for (let i = 0; i < n; i++) {
    if (n > 1) {
      const pk = page.locator('#fm-pick');
      if ((await pk.count()) && (await pk.getAttribute('aria-expanded')) !== 'true') await pk.click();
      if (i === 0 && (await pk.count())) out.push({ png: await page.screenshot({ fullPage: true }), cap: '型の一覧' });
      await page.locator('#fm-kinds button').nth(i).click();
    }
    await page.click('#ex-fill');
    await settle(page);
    out.push({ png: await page.screenshot({ fullPage: true }), cap: n > 1 ? ((await page.locator('#fm-kinds button').nth(i).textContent()) ?? '').slice(0, 24) : '入力' });
  }
  await page.context().close();
  return out;
}
async function full(b: Browser, path: string, cap: string, before?: (p: Page) => Promise<void>): Promise<Shot> {
  const page = await open(b, path);
  await before?.(page);
  await settle(page);
  /* 下にはりつく操作ボタンは、全体の写真ではじゃまなので、ふつうの場所にもどす */
  await page.addStyleTag({ content: '.ctrl{position:static!important;transform:none!important}.figcard{position:static!important}.spacer{height:0!important}' });
  const png = await page.screenshot({ fullPage: true });
  await page.context().close();
  return { png, cap };
}
const code = async (lv: number, seed: string): Promise<string> => {
  const { theme } = (await import(`../src/steps/${id}/theme.ts`)) as { theme: Theme };
  return encodeVals(theme.make(lv, makeTools(seeded(`${seed}/0`))));
};

const b = await chromium.launch();
const made: string[] = [];
const seed = flag('-s') ?? 'a';
const name = flag('--out') ?? id.replace(/\W+/g, '') + (has('--dark') ? '-dark' : '') + (W !== 375 ? `-${W}` : '');
const lvArg = args.find((a, i) => /^[1-4]$/.test(a) && !['-s', '-w', '--out'].includes(args[i - 1]));
const qArg = flag('-q');
/* 読めないコードだと、画面は「えらぶ画面」にもどるので、写真を待って止まってしまう。先に言う */
if (qArg && id !== 'equation') {
  const v = decodeVals(qArg),
    { theme } = (await import(`../src/steps/${id}/theme.ts`)) as { theme: Theme };
  if (!v || !theme.kinds.some((k) => k.k === v.k)) throw new Error(`読めないコードです：${qArg}`);
}
try {
  if (has('--page')) {
    const s = await full(b, args[0], args[0]);
    const f = join(OUT, `${flag('--out') ?? 'page'}.png`);
    writeFileSync(f, s.png);
    made.push(f);
  } else if (has('--input')) made.push(await sheet(b, `${name}-input`, await inputs(b), 3, W));
  else if (has('--points')) made.push(await sheet(b, `${name}-points`, [await full(b, `/${id}/?s=points`, 'まとめ')], 1, W));
  else if (has('--quiz')) made.push(await sheet(b, `${name}-quiz`, await quizzes(b, qArg ? `/${id}/?q=${qArg}&m=t` : `/${id}/?q=${await code(Number(lvArg ?? 1), seed)}&lv=${lvArg ?? 1}&m=t`), 4, W));
  else if (has('--why')) made.push(await sheet(b, `${name}-why`, await whys(b, qArg ? `/${id}/?q=${qArg}` : `/${id}/?q=${await code(Number(lvArg ?? 1), seed)}&lv=${lvArg ?? 1}`), 4, W));
  else if (qArg || lvArg) made.push(await sheet(b, `${name}-story${lvArg ?? ''}`, await story(b, qArg ? `/${id}/?q=${qArg}` : `/${id}/?q=${await code(Number(lvArg), seed)}&lv=${lvArg}`), 5, W));
  else if (has('--levels')) {
    const got = await Promise.all([1, 2, 3, 4].map(async (lv) => sheet(b, `${name}-lv${lv}`, await story(b, `/${id}/?q=${await code(lv, seed)}&lv=${lv}`), 5, W)));
    made.push(...got);
  } else {
    const toEnd = async (p: Page): Promise<void> => {
      for (let i = 0; i < 40 && !(await p.locator('#c-next').isDisabled()); i++) await p.click('#c-next');
    };
    const list = await Promise.all([
      full(b, `/${id}/`, 'ホーム'),
      ...[1, 2, 3, 4].map(async (lv) => full(b, `/${id}/?q=${await code(lv, seed)}&lv=${lv}`, `レベル${lv}（最後まで）`, toEnd)),
      full(b, `/${id}/?s=input`, '入力', async (p) => {
        /* 型が多い単元は、はじめに一覧がひらいている。1つえらんでから、例を入れる */
        if (!(await p.locator('#ex-fill').isVisible())) await p.locator('#fm-kinds button').first().click();
        await p.click('#ex-fill');
      }),
    ]);
    made.push(await sheet(b, `${name}-all`, list, 6, 300));
  }
} finally {
  await b.close();
  await server.close();
}
made.forEach((f) => console.log(f));
if (errs.length) console.log(`コンソールのエラー：\n${[...new Set(errs)].join('\n')}`);
