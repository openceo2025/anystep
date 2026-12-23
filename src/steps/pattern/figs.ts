/* 規則性の図：「n 番目の図」を部品（棒・碁石・タイル）のならびで作り、増え方・数え方で色を分ける。
 *
 * どの部品も「はじめの分（u = 0）」「何回目に増えた分か（u = 1, 2, 3…）」を知っている。
 * だから、増えた所だけを光らせる・はじめの分と増える分で色を分ける、が、どの図でも同じ書き方でできる。
 * 色の約束：青 a ＝ はじめの分、橙 b ＝ 増える分、緑 c ＝ 1番目の図まるごと（別の数え方）、赤 e ＝ 2回数えた所。 */
import { at, boxAt as box, paper, PW } from '../../figure/chart.ts';
import { dim, dotp, poly, seg, txt, type El, type Scene } from '../../figure/scene.ts';
import type { P2 } from '../../figure/geom.ts';
import type { Pen } from '../../math/m.ts';

export type XY = readonly [number, number];
export interface Item {
  id: string;
  /** seg 棒、dot 碁石・人・画びょう、cell 色つきタイル、back 数えないもの（紙・テーブル・白いタイル） */
  k: 'seg' | 'dot' | 'cell' | 'back';
  /** 棒・紙は両はし（左上と右下）、碁石・タイルは真ん中。下へ行くほど y が大きい */
  p: XY;
  q?: XY;
  /** 0 はじめの分、1〜 何回目に増えた分か、−1 数えない */
  u: number;
  /** 正方形の周りなどの、どの辺（うで）にあるか */
  arm?: number;
}
export interface Look {
  pen?: Pen;
  hot?: boolean;
  o?: number;
}
export type Geo = 'sq' | 'tri' | 'hex' | 'two' | 'table' | 'pin' | 'gosq' | 'gotri' | 'cross' | 'ell' | 'tile' | 'peri' | 'full' | 'rect' | 'stairs';

const R3 = Math.sqrt(3);

/** n 番目の図の部品と、大きさ（よこ・たて。1 は棒1本・碁石1つの間） */
export function itemsOf(g: Geo, n: number): { it: Item[]; w: number; h: number } {
  const it: Item[] = [];
  const sg = (id: string, p: XY, q: XY, u: number): void => void it.push({ id, k: 'seg', p, q, u });
  const dt = (id: string, p: XY, u: number, arm?: number, k: Item['k'] = 'dot'): void => void it.push({ id, k, p, u, arm });
  const bk = (id: string, p: XY, q: XY): void => void it.push({ id, k: 'back', p, q, u: -1 });
  switch (g) {
    case 'sq':
      sg('b', [0, 0], [0, 1], 0);
      for (let i = 1; i <= n; i++) {
        sg(`u${i}t`, [i - 1, 0], [i, 0], i);
        sg(`u${i}r`, [i, 0], [i, 1], i);
        sg(`u${i}d`, [i - 1, 1], [i, 1], i);
      }
      return { it, w: n, h: 1 };
    case 'tri': {
      const P = (j: number): XY => [j / 2, j % 2 ? 0 : R3 / 2];
      sg('b', P(0), P(1), 0);
      for (let i = 1; i <= n; i++) {
        sg(`u${i}h`, P(i - 1), P(i + 1), i);
        sg(`u${i}r`, P(i), P(i + 1), i);
      }
      return { it, w: (n + 1) / 2, h: R3 / 2 };
    }
    case 'hex':
      sg('b', [0, 0.5], [0, 1.5], 0);
      for (let i = 1; i <= n; i++) {
        const x = (i - 1) * R3;
        sg(`u${i}a`, [x, 0.5], [x + R3 / 2, 0], i);
        sg(`u${i}b`, [x + R3 / 2, 0], [x + R3, 0.5], i);
        sg(`u${i}c`, [x + R3, 0.5], [x + R3, 1.5], i);
        sg(`u${i}d`, [x + R3, 1.5], [x + R3 / 2, 2], i);
        sg(`u${i}e`, [x + R3 / 2, 2], [x, 1.5], i);
      }
      return { it, w: R3 * n, h: 2 };
    case 'two':
      sg('b1', [0, 0], [0, 1], 0);
      sg('b2', [0, 1], [0, 2], 0);
      for (let i = 1; i <= n; i++) {
        sg(`u${i}a`, [i - 1, 0], [i, 0], i);
        sg(`u${i}b`, [i - 1, 1], [i, 1], i);
        sg(`u${i}c`, [i - 1, 2], [i, 2], i);
        sg(`u${i}d`, [i, 0], [i, 1], i);
        sg(`u${i}e`, [i, 1], [i, 2], i);
      }
      return { it, w: n, h: 2 };
    case 'table':
      for (let i = 1; i <= n; i++) bk(`t${i}`, [0.6 + 2 * (i - 1), 0.6], [0.6 + 2 * i, 1.6]);
      dt('b1', [0.25, 1.1], 0);
      for (let i = 1; i <= n; i++) {
        const x = 0.6 + 2 * (i - 1);
        dt(`u${i}a`, [x + 0.5, 0.25], i);
        dt(`u${i}b`, [x + 1.5, 0.25], i);
        dt(`u${i}c`, [x + 0.5, 1.95], i);
        dt(`u${i}d`, [x + 1.5, 1.95], i);
      }
      dt('b2', [2 * n + 0.95, 1.1], 0);
      return { it, w: 2 * n + 1.2, h: 2.2 };
    case 'pin':
      for (let i = 1; i <= n; i++) bk(`t${i}`, [1.5 * (i - 1), 0], [1.5 * i + 0.3, 1.1]);
      dt('b1', [0.15, 0.17], 0);
      dt('b2', [0.15, 0.93], 0);
      for (let i = 1; i <= n; i++) {
        dt(`u${i}a`, [1.5 * i + 0.15, 0.17], i);
        dt(`u${i}b`, [1.5 * i + 0.15, 0.93], i);
      }
      return { it, w: 1.5 * n + 0.3, h: 1.1 };
    case 'gosq':
      for (let i = 1; i <= n; i++) {
        dt(`u${i}a`, [i - 0.5, 0.5], i, 0);
        dt(`u${i}b`, [n + 0.5, i - 0.5], i, 1);
        dt(`u${i}c`, [n + 1.5 - i, n + 0.5], i, 2);
        dt(`u${i}d`, [0.5, n + 1.5 - i], i, 3);
      }
      return { it, w: n + 1, h: n + 1 };
    case 'gotri': {
      const A: XY = [0.5, (n * R3) / 2 + 0.5],
        B: XY = [n + 0.5, (n * R3) / 2 + 0.5],
        C: XY = [n / 2 + 0.5, 0.5];
      const on = (p: XY, q: XY, k: number): XY => [p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n];
      for (let i = 1; i <= n; i++) {
        dt(`u${i}a`, on(A, B, i - 1), i, 0);
        dt(`u${i}b`, on(B, C, i - 1), i, 1);
        dt(`u${i}c`, on(C, A, i - 1), i, 2);
      }
      return { it, w: n + 1, h: (n * R3) / 2 + 1 };
    }
    case 'cross':
      dt('b', [n + 0.5, n + 0.5], 0);
      for (let i = 1; i <= n; i++) {
        dt(`u${i}a`, [n + 0.5, n + 0.5 - i], i, 0);
        dt(`u${i}b`, [n + 0.5 + i, n + 0.5], i, 1);
        dt(`u${i}c`, [n + 0.5, n + 0.5 + i], i, 2);
        dt(`u${i}d`, [n + 0.5 - i, n + 0.5], i, 3);
      }
      return { it, w: 2 * n + 1, h: 2 * n + 1 };
    case 'ell':
      dt('b', [0.5, n - 0.5], 1);
      for (let i = 2; i <= n; i++) {
        dt(`u${i}a`, [0.5, n - 0.5 - (i - 1)], i, 0);
        dt(`u${i}b`, [0.5 + (i - 1), n - 0.5], i, 1);
      }
      return { it, w: n, h: n };
    case 'tile':
      for (let r = 1; r <= n; r++) for (let c = 1; c <= n; c++) it.push({ id: `w${r}-${c}`, k: 'back', p: [c, r], q: [c + 1, r + 1], u: -1 });
      dt('b1', [0.5, 0.5], 0, 0, 'cell');
      dt('b2', [n + 1.5, 0.5], 0, 1, 'cell');
      dt('b3', [n + 1.5, n + 1.5], 0, 2, 'cell');
      dt('b4', [0.5, n + 1.5], 0, 3, 'cell');
      for (let i = 1; i <= n; i++) {
        dt(`u${i}a`, [i + 0.5, 0.5], i, 0, 'cell');
        dt(`u${i}b`, [n + 1.5, i + 0.5], i, 1, 'cell');
        dt(`u${i}c`, [n + 1.5 - i, n + 1.5], i, 2, 'cell');
        dt(`u${i}d`, [0.5, n + 1.5 - i], i, 3, 'cell');
      }
      return { it, w: n + 2, h: n + 2 };
    case 'peri':
      /* 1辺 1 cm の正方形の階段。中の線は数えず、外がわの辺だけを、右の列から順に「何回目に増えたか」で分ける */
      for (let c = 1; c <= n; c++) for (let r = 1; r <= c; r++) it.push({ id: `w${c}-${r}`, k: 'back', p: [c - 1, n - r], q: [c, n - r + 1], u: -1 });
      for (let i = 1; i <= n; i++) {
        sg(`u${i}a`, [i - 1, n - i], [i, n - i], i);
        sg(`u${i}b`, [n, n - i], [n, n - i + 1], i);
        sg(`u${i}c`, [i - 1, n], [i, n], i);
        sg(`u${i}d`, [i - 1, n - i], [i - 1, n - i + 1], i);
      }
      return { it, w: n, h: n };
    case 'full':
      /* 左下のかどから大きくなる。u は「何番目で増えたか」 */
      for (let r = 1; r <= n; r++) for (let c = 1; c <= n; c++) dt(`r${r}c${c}`, [c - 0.5, n - r + 0.5], Math.max(r, c), r);
      return { it, w: n, h: n };
    case 'rect':
      for (let r = 1; r <= n; r++) for (let c = 0; c <= n; c++) dt(`r${r}c${c}`, [c + 0.5, n - r + 0.5], Math.max(r, c), r);
      return { it, w: n + 1, h: n };
    case 'stairs':
      for (let c = 1; c <= n; c++) for (let r = 1; r <= c; r++) dt(`c${c}r${r}`, [c - 0.5, n - r + 0.5], c, c, 'cell');
      return { it, w: n, h: n };
  }
}

/** 横に1列にのびる図か（たてに3つならべて見せる）。そうでなければ、よこに3つならべる */
export const isRow = (g: Geo): boolean => ['sq', 'tri', 'hex', 'two', 'table', 'pin'].includes(g);

export type Mode = 'plain' | 'grow' | 'main' | 'alt';
/** 部品の色。n は何番目の図か */
export function lookOf(g: Geo, mode: Mode, it: Item, n: number): Look {
  if (it.u < 0) return { pen: 'g' };
  if (mode === 'grow') return it.u === n && n > 1 ? { pen: 'b', hot: true } : {};
  if (mode === 'main') return it.u === 0 || (g === 'ell' && it.u === 1) ? { pen: 'a' } : { pen: 'b' };
  if (mode === 'alt') {
    if (g === 'gosq' || g === 'gotri') return it.u === 1 ? { pen: 'e', hot: true } : {};
    if (g === 'ell') return it.u === 1 ? { pen: 'e', hot: true } : {};
    if (g === 'tile') return { pen: 'c' };
    return it.u <= 1 ? { pen: 'c' } : { pen: 'b' };
  }
  return {};
}

/** 部品1つを描く。T は、図の中の場所 → px */
export function drawItem(id: string, it: Item, T: (p: XY) => [number, number], U: number, l: Look): El {
  const o = l.o === undefined ? {} : { o: l.o };
  const st = { ...(l.pen ? { pen: l.pen } : {}), ...(l.hot ? { hot: true } : {}), ...o };
  if (it.k === 'seg') {
    /* 1本ずつ数えられるように、棒の両はしを少しあける */
    const [x0, y0] = T(it.p),
      [x1, y1] = T(it.q!);
    const d = Math.hypot(x1 - x0, y1 - y0),
      c = Math.min(3, d * 0.09) / d;
    return seg(id, at(x0 + (x1 - x0) * c, y0 + (y1 - y0) * c), at(x1 - (x1 - x0) * c, y1 - (y1 - y0) * c), { w: U > 26 ? 4 : 3.2, ...st });
  }
  if (it.k === 'back') {
    const [x0, y0] = T(it.p),
      [x1, y1] = T(it.q!);
    return box(id, x0, y0, x1 - x0, y1 - y0, { pen: 'g', fill: 0.1, w: 1.2, ...o });
  }
  const [x, y] = T(it.p);
  if (it.k === 'cell') return box(id, x - U / 2 + 1, y - U / 2 + 1, U - 2, U - 2, { fill: 0.62, w: 1.2, ...st });
  return dotp(id, at(x, y), { r: Math.max(3.4, Math.min(8, U * 0.33)), ...st });
}

/** まとまりをかこむ、角の丸いわく（p から q まで、半径 r px） */
export function capsule(id: string, p: XY, q: XY, r: number, pen: Pen, o: { fill?: number; dash?: boolean; hot?: boolean } = {}): El {
  const a = Math.atan2(q[1] - p[1], q[0] - p[0]);
  const pts: P2[] = [];
  for (let i = 0; i <= 8; i++) pts.push(at(q[0] + r * Math.cos(a - Math.PI / 2 + (Math.PI * i) / 8), q[1] + r * Math.sin(a - Math.PI / 2 + (Math.PI * i) / 8)));
  for (let i = 0; i <= 8; i++) pts.push(at(p[0] + r * Math.cos(a + Math.PI / 2 + (Math.PI * i) / 8), p[1] + r * Math.sin(a + Math.PI / 2 + (Math.PI * i) / 8)));
  return poly(id, pts, { pen, fill: o.fill ?? 0.12, w: 1.6, enter: 'fade', ...(o.dash ? { dash: true } : {}), ...(o.hot ? { hot: true } : {}) });
}

export interface ThreeOpt {
  mode?: Mode;
  /** 何番目まで個数を書くか（0 なら書かない） */
  count?: number;
  unit?: string;
  /** 増える数。書くと、図の間に「＋3」を出す */
  plus?: (number | string)[];
  /** この番号だけをはっきり見せる（ほかはうすく） */
  focus?: number;
  /** 個数のかわりに書くもの */
  tag?: (n: number) => string;
}

/** 1番目・2番目・3番目をならべた図。横にのびる図は、左をそろえて、たてにならべる */
export function three(g: Geo, name: string, o: ThreeOpt = {}): Scene {
  const mode = o.mode ?? 'plain';
  const els: El[] = [];
  const F = [1, 2, 3].map((n) => itemsOf(g, n));
  const cnt = (n: number): number => F[n - 1].it.filter((x) => x.u >= 0).length;
  const dimO = (n: number): Partial<Look> => (o.focus && o.focus !== n ? { o: 0.25 } : {});
  const label = (n: number): string => (o.tag ? o.tag(n) : `${cnt(n)}"${o.unit ?? ''}"`);
  const done = o.count ?? 0;
  let H: number;
  if (isRow(g)) {
    const big = F[2];
    const U = Math.min(196 / big.w, 46 / big.h, 44);
    const rh = Math.max(big.h * U + 22, 50);
    H = rh * 3 + 4;
    [1, 2, 3].forEach((n) => {
      const y = 2 + rh * (n - 0.5);
      const f = F[n - 1];
      els.push(txt(`l${n}`, at(25, y), th0(n), { size: 14, ...dimO(n) }));
      for (const it of f.it) els.push(drawItem(`f${n}-${it.id}`, it, (p) => [56 + p[0] * U, y + (p[1] - f.h / 2) * U], U, { ...lookOf(g, mode, it, n), ...dimO(n) }));
      if (n <= done) els.push(txt(`c${n}`, at(294, y), label(n), { size: 17, bold: true, ...dimO(n) }));
      if (o.plus && n < 3) {
        els.push(seg(`p${n}`, at(294, y + 12), at(294, y + rh - 12), { ends: '>', pen: 'b', w: 1.8 }));
        els.push(txt(`q${n}`, at(276, y + rh / 2), `+${o.plus[n - 1]}`, { pen: 'b', size: 14, bold: true }));
      }
    });
  } else {
    const wide = g === 'rect';
    const U = Math.min(wide ? 24 : 26, 250 / (F[0].w + F[1].w + F[2].w), 118 / F[2].h);
    const gap = (PW - 12 - U * (F[0].w + F[1].w + F[2].w)) / 3;
    const base = F[2].h * U + 8;
    H = base + 24 + (done ? 24 : 0);
    let x = 6 + gap / 2;
    const cx: number[] = [];
    [1, 2, 3].forEach((n) => {
      const f = F[n - 1];
      const X = x;
      const mid = X + (f.w * U) / 2;
      cx.push(mid);
      for (const it of f.it) els.push(drawItem(`f${n}-${it.id}`, it, (p) => [X + p[0] * U, base - (f.h - p[1]) * U], U, { ...lookOf(g, mode, it, n), ...dimO(n) }));
      els.push(txt(`l${n}`, at(mid, base + 13), th0(n), { size: 14, ...dimO(n) }));
      if (n <= done) els.push(txt(`c${n}`, at(mid, base + 35), label(n), { size: 17, bold: true, ...dimO(n) }));
      x += f.w * U + gap;
    });
    if (o.plus)
      [1, 2].forEach((n) => {
        /* 下の数（「12 cm」など）の幅の分だけ、矢印を短くする */
        const pad = (k: number): number => Math.max(22, 4.6 * plainLen(label(k)) + 8);
        const a = cx[n - 1] + pad(n),
          b = cx[n] - pad(n + 1);
        els.push(seg(`p${n}`, at(a, base + 40), at(b, base + 40), { ends: '>', pen: 'b', w: 1.8 }));
        els.push(txt(`q${n}`, at((a + b) / 2, base + 27), `+${o.plus![n - 1]}`, { pen: 'b', size: 14, bold: true }));
      });
  }
  return paper(els, H, `${name}の1番目、2番目、3番目の図${mode === 'grow' ? '。増えた所に色がついている' : mode === 'plain' ? '' : '。数え方で色を分けてある'}`);
}
const th0 = (n: number): string => `${n}番目`;

/** うで（辺）ごとの、はじめと終わりの部品 */
function armsOf(g: Geo, n: number): { p: XY; q: XY; j: number }[] {
  const { it } = itemsOf(g, n);
  const js = [...new Set(it.filter((x) => x.arm !== undefined && x.u > 0).map((x) => x.arm!))];
  return js.map((j) => {
    const a = it.filter((x) => x.arm === j && x.u > 0).sort((x, y) => x.u - y.u);
    return { p: a[0].p, q: a[a.length - 1].p, j };
  });
}

/** 階段の周り。stage 0 はそのまま、1 は上と左のでこぼこを外がわへずらして、正方形にしたもの。t は1辺の長さ */
export function periFig(k: number, stage: 0 | 1, t: string): Scene {
  const U = Math.min(30, 130 / k),
    x0 = (PW - k * U) / 2,
    y0 = 34;
  const T = (p: XY): [number, number] => [x0 + p[0] * U, y0 + p[1] * U];
  const pen: Pen = stage ? 'c' : 'b';
  const els: El[] = itemsOf('peri', k).it.map((it) => {
    if (it.k === 'back') return drawItem(`f3-${it.id}`, it, T, U, {});
    const j = it.id.slice(-1);
    const mv = (p: XY): XY => (!stage ? p : j === 'a' ? [p[0], 0] : j === 'd' ? [0, p[1]] : p);
    return drawItem(`f3-${it.id}`, { ...it, p: mv(it.p), q: mv(it.q!) }, T, U, { pen });
  });
  const L = k * U;
  const lab = (id: string, x: number, y: number): void => void els.push(txt(id, at(x, y), t, { pen, size: 15, bold: true }));
  const d = 12 + 4 * plainLen(t);
  lab('pb', x0 + L / 2, y0 + L + 15);
  lab('pr', x0 + L + d, y0 + L / 2);
  if (stage) {
    lab('pt', x0 + L / 2, y0 - 15);
    lab('pl', x0 - d, y0 + L / 2);
  }
  return paper(els, y0 + L + 28, stage ? '階段の上と左のでこぼこを外がわへずらして、正方形にした図' : '正方形を階段の形にならべた図。外がわの辺に色がついている');
}

/** n 番目の図。とちゅうを「…」で省き、まとまりごとに個数を書く。v は「n」や「20」 */
export function gen(g: Geo, name: string, mode: 'main' | 'alt', w: { base?: string; per: string; times: string; first?: string }): Scene {
  if (g === 'peri') return periFig(5, mode === 'main' ? 0 : 1, w.times);
  const els: El[] = [];
  if (isRow(g)) {
    const M = 5,
      f = itemsOf(g, M);
    /* 「…」の場所。棒がななめの図・ますがせまい図は、さいごの1つを少しはなす */
    const sh = g === 'tri' ? 0.75 : g === 'two' ? 0.35 : 0;
    const U = Math.min(296 / (f.w + sh), 60 / f.h, 48);
    const x0 = (PW - (f.w + sh) * U) / 2,
      y0 = 48;
    const T = (p: XY): [number, number] => [x0 + p[0] * U, y0 + p[1] * U];
    const unitX = (i: number): [number, number] => {
      const xs = f.it.filter((x) => x.u === i).flatMap((x) => (x.k === 'seg' ? [x.p[0], x.q![0]] : [x.p[0] - 0.2, x.p[0] + 0.2]));
      return [Math.min(...xs), Math.max(...xs)];
    };
    for (const it of f.it) {
      if (it.u === 4 || it.id === 't4') continue;
      els.push(drawItem(`f3-${it.id}`, it, it.u === M ? (p) => T([p[0] + sh, p[1]]) : T, U, lookOf(g, mode, it, M)));
    }
    const mid4 = (unitX(3)[1] + (g === 'pin' ? 1.5 * 4 : unitX(5)[0] + sh)) / 2;
    els.push(txt('dots', at(...T([mid4, f.h / 2])), '"…"', { size: 22, pen: 'b' }));
    const from = mode === 'main' ? 1 : 2;
    const a = T([unitX(from)[0], 0]),
      b = T([unitX(M)[1] + sh, 0]);
    els.push(dim('dm', at(a[0] + 2, a[1] - 5), at(b[0] - 2, b[1] - 5), `${w.per}"ずつ "${w.times}"回"`, { pen: 'b', off: 22, size: 15 }));
    const yb = y0 + f.h * U + 17;
    if (mode === 'main') {
      if (g === 'table') {
        els.push(txt('bl', at(x0 + 4, yb - 6), `1"人"`, { pen: 'a', size: 15, bold: true, anchor: 'c' }));
        els.push(txt('bl2', at(x0 + f.w * U - 4, yb - 6), `1"人"`, { pen: 'a', size: 15, bold: true, anchor: 'c' }));
      } else els.push(txt('bl', at(Math.max(20, x0 + 2), yb), w.base ?? '', { pen: 'a', size: 15, bold: true }));
    } else els.push(txt('bl', at((T([unitX(1)[0], 0])[0] + T([unitX(1)[1], 0])[0]) / 2, yb), w.first ?? '', { pen: 'c', size: 15, bold: true }));
    return paper(els, yb + 14, `${name}の n 番目の図。${mode === 'main' ? 'はじめの分と、同じだけ増える分' : '1番目の図と、そのあとに増える分'}に色を分けてある`);
  }
  const M = 5,
    f = itemsOf(g, M);
  const U = Math.min(26, (g === 'cross' ? 168 : 138) / f.h);
  const x0 = (PW - f.w * U) / 2,
    y0 = 26;
  const T = (p: XY): [number, number] => [x0 + p[0] * U, y0 + p[1] * U];
  const C: [number, number] = g === 'ell' ? [x0 + f.w * U * 0.75, y0 + f.h * U * 0.25] : g === 'gotri' ? T([f.w / 2, 0.5 + (f.h - 1) * (2 / 3)]) : T([f.w / 2, f.h / 2]);
  const full = mode === 'alt' && (g === 'gosq' || g === 'gotri' || g === 'ell');
  const r = U * 0.46;
  /* まとまりのわく */
  const arms = armsOf(g, M);
  for (const { p, q, j } of arms) {
    let a = p,
      b = q;
    if (full) {
      /* 辺の両はし（かど）まで入れる */
      if (g === 'ell') a = [0.5, f.h - 0.5];
      else b = arms[(j + 1) % arms.length].p;
    } else if (g === 'tile' && mode === 'alt') {
      /* かど1つと、辺のタイル n 個で、1つのまとまり */
      a = f.it.find((x) => x.u === 0 && x.arm === j)!.p;
    }
    const A = T(a),
      B = T(b);
    const pen: Pen = full ? 'c' : g === 'tile' && mode === 'alt' ? 'c' : 'b';
    els.push(capsule(`cap${j}`, A, B, r + (full ? 2.5 : 0), pen));
    /* わくの外がわ（十字は、わくの横）に個数 */
    let mx = (A[0] + B[0]) / 2,
      my = (A[1] + B[1]) / 2;
    const L = Math.hypot(B[0] - A[0], B[1] - A[1]);
    let nx = -(B[1] - A[1]) / L,
      ny = (B[0] - A[0]) / L;
    if (g !== 'cross' && (mx + nx - C[0]) ** 2 + (my + ny - C[1]) ** 2 < (mx - nx - C[0]) ** 2 + (my - ny - C[1]) ** 2) {
      nx = -nx;
      ny = -ny;
    }
    const d = r + (Math.abs(nx) > 0.5 ? 12 + 4 * plainLen(w.times) : 14);
    mx += nx * d;
    my += ny * d;
    els.push(txt(`cl${j}`, at(mx, my), w.times, { pen, size: 15, bold: true }));
  }
  for (const it of f.it) {
    /* 白いタイルは、まとめて1枚の紙のように見せる */
    if (it.k === 'back') continue;
    const l = full ? (it.u === 1 ? { pen: 'e' as Pen, hot: true } : { pen: 'g' as Pen }) : lookOf(g, mode, it, M);
    if (it.u === 3 && it.arm !== undefined) {
      const [x, y] = T(it.p);
      const n2 = T(f.it.find((z) => z.arm === it.arm && z.u === 4)!.p);
      for (const k of [-1, 0, 1]) els.push(dotp(`e${it.arm}-${k}`, at(x + (n2[0] - x) * 0.32 * k, y + (n2[1] - y) * 0.32 * k), { r: 1.7, ...(l.pen ? { pen: l.pen } : {}) }));
      continue;
    }
    els.push(drawItem(`f3-${it.id}`, it, T, U, l));
  }
  if (g === 'tile') {
    const a = T([1, 1]),
      b = T([M + 1, M + 1]);
    els.push(box('white', a[0] + 2, a[1] + 2, b[0] - a[0] - 4, b[1] - a[1] - 4, { pen: 'g', fill: 0.06, w: 1.2 }));
    els.push(txt('wl', at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), '白いタイル', { pen: 'g', size: 13 }));
  }
  if (w.base && mode === 'main') {
    if (g === 'cross') els.push(txt('bl', at(x0 + f.w * U * 0.16, y0 + f.h * U - 12), `"まん中 "${w.base}`, { pen: 'a', size: 14, bold: true }));
    else if (g === 'ell') els.push(txt('bl', at(x0 - 18, y0 + f.h * U - 2), w.base, { pen: 'a', size: 14, bold: true }));
  }
  return paper(els, y0 + f.h * U + 26, `${name}の n 番目の図。${full ? '1辺ずつを、わくでかこんである。かどは2つのわくに入っている' : 'まとまりごとに、わくでかこんである'}`);
}
const plainLen = (s: string): number => s.replace(/[^0-9a-zA-Z+\-()]/g, '').length;

/** 横にのびる図で、1つずつばらばらに作ってから、くっつける。重なる所（2回数える所）は赤 */
export function apart(g: Geo, name: string, stage: 0 | 1 | 2): Scene {
  const M = 3,
    f = itemsOf(g, M),
    one = itemsOf(g, 1);
  const gap = stage === 0 ? 0.42 * (g === 'table' ? 1.6 : g === 'hex' ? 1.4 : 1) : 0;
  const pitch = g === 'tri' ? 0.5 : g === 'hex' ? R3 : g === 'table' ? 2 : g === 'pin' ? 1.5 : 1;
  const W = f.w + 0.42 * 2 * (g === 'table' ? 1.6 : g === 'hex' ? 1.4 : 1);
  const U = Math.min(270 / W, 66 / f.h, 56);
  const x0 = (PW - (f.w + gap * 2) * U) / 2,
    y0 = 14;
  const els: El[] = [];
  const T =
    (i: number) =>
    (p: XY): [number, number] => [x0 + (p[0] + gap * (i - 1)) * U, y0 + p[1] * U];
  for (const it of f.it.filter((x) => x.u < 0)) els.push(drawItem(`s-${it.id}`, it, T(Number(it.id.slice(1))), U, { pen: 'g' }));
  for (const it of f.it.filter((x) => x.u > 0)) els.push(drawItem(`s-${it.id}`, it, T(it.u), U, {}));
  const b0 = one.it.filter((x) => x.u === 0);
  for (let i = 1; i <= M; i++)
    b0.forEach((b, j) => {
      /* i 個めの図だけで見たときの、はじめの分。2個め以降は、となりと重なる */
      let p: XY = [b.p[0] + pitch * (i - 1), b.p[1]],
        q: XY | undefined = b.q && [b.q[0] + pitch * (i - 1), b.q[1]];
      if (g === 'tri') {
        const P = (k: number): XY => [k / 2, k % 2 ? 0 : R3 / 2];
        p = P(i - 1);
        q = P(i);
      }
      /* テーブルは、くっつけた所の両はしのいすが、2つとも無くなる */
      const lost = g === 'table' ? (j === 0 ? i > 1 : i < M) : i > 1;
      if (stage === 2 && lost) return;
      els.push(drawItem(`s-b${i}-${j}`, { ...b, p, q }, T(i), U, lost ? { pen: 'e', hot: stage === 1 } : {}));
    });
  return paper(els, y0 * 2 + f.h * U, `${name}を、1つずつばらばらに作ったものと、くっつけたもの。重なる所が赤い`);
}
