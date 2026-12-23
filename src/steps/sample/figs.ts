/* 標本調査の図。座標は px（幅 327、上から下へ y がふえる）。
 *
 * どの型でも、同じ図を使う：
 *   上の段  母集団の箱（左）と、標本の箱（右）。中の玉は1つずつ id をもっていて、標本に選ばれると右へ動く
 *   下の段  標本の帯と、全体の帯。分かれ目がそろうことで「割合が同じ」を見せる
 * 色のきまり：青 = 母集団（全体）、緑 = 標本、赤 = 目あてのもの（赤玉・不良品・印つき）、紫とだいだい = 比例式の外側と内側 */
import { at, boxAt, paper, PW, scaleX } from '../../figure/chart.ts';
import { circ, curve, poly, seg, txt, type El, type Scene } from '../../figure/scene.ts';
import type { P2 } from '../../figure/geom.ts';
import { mWidth, mx, type Pen } from '../../math/m.ts';
import { makeTools, seeded } from '../../kit/rng.ts';
import { td, wd } from './base.ts';

export { at, boxAt, paper, PW };
export const em = (s: string): number => mWidth(mx(s));
const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));
/** はばに入る文字の大きさ */
export const fitSize = (s: string, w: number, max: number = 13): number => clamp(w / Math.max(1, em(s)), 8, max);

/* ---- 玉・魚・人 ---- */

export type Shape = 'ball' | 'fish' | 'man' | 'box' | 'home' | 'egg' | 'seed';
/** 1つ分の形。r は大きさ（px） */
export function tok(id: string, x: number, y: number, r: number, shape: Shape, pen: Pen | null, o: { hot?: boolean; o?: number } = {}): El {
  const look = { pen: pen ?? ('g' as Pen), fill: pen ? 0.75 : 0.22, w: 1.2, enter: 'fade' as const, ...(o.hot ? { hot: true } : {}), ...(o.o !== undefined ? { o: o.o } : {}) };
  const P = (ps: readonly (readonly [number, number])[]): El => poly(id, ps.map(([a, b]) => at(x + a * r, y + b * r)), look);
  if (shape === 'fish')
    return P([
      [1.25, 0],
      [0.8, -0.5],
      [0.2, -0.72],
      [-0.4, -0.45],
      [-0.8, -0.12],
      [-1.25, -0.6],
      [-1.25, 0.6],
      [-0.8, 0.12],
      [-0.4, 0.45],
      [0.2, 0.72],
      [0.8, 0.5],
    ]);
  if (shape === 'man')
    return P([
      [-0.85, 1.1],
      [-0.8, 0.35],
      [-0.35, 0],
      [-0.5, -0.35],
      [-0.42, -0.85],
      [0, -1.1],
      [0.42, -0.85],
      [0.5, -0.35],
      [0.35, 0],
      [0.8, 0.35],
      [0.85, 1.1],
    ]);
  if (shape === 'home')
    return P([
      [-0.8, 1],
      [-0.8, -0.1],
      [-1.1, -0.1],
      [0, -1.05],
      [1.1, -0.1],
      [0.8, -0.1],
      [0.8, 1],
    ]);
  if (shape === 'box')
    return P([
      [-0.9, 0.9],
      [-0.9, -0.9],
      [0.9, -0.9],
      [0.9, 0.9],
    ]);
  if (shape === 'egg') return circ(id, at(x, y), r * 0.8, { ry: r, ...look });
  if (shape === 'seed') return circ(id, at(x, y), r * 0.6, { ry: r * 0.9, ...look });
  return circ(id, at(x, y), r, look);
}

/** ならべかえ（いつも同じ順になる乱数） */
export const mixOrder = (n: number, seed: string): number[] => makeTools(seeded(seed)).shuffle(Array.from({ length: n }, (_, i) => i));

/** 四角の中に n 個をならべる場所。少しずつ、ずらす */
function slots(n: number, x: number, y: number, w: number, h: number, seed: string, jit: number): { x: number; y: number }[] {
  const r = seeded(`slot${seed}`);
  let c = Math.max(1, Math.round(Math.sqrt((n * w) / h)));
  while (Math.ceil(n / c) * (w / c) > h * 1.12 && c < n) c++;
  const rows = Math.ceil(n / c);
  const cw = w / c,
    ch = h / rows;
  return Array.from({ length: n }, (_, i) => ({ x: x + cw * ((i % c) + 0.5) + (r() - 0.5) * jit * cw, y: y + ch * (Math.floor(i / c) + 0.5) + (r() - 0.5) * jit * ch }));
}

/* ---- 上の段：母集団の箱と、標本の箱 ---- */

export const BAG = { x: 0, y: 20, w: 204, h: 84 },
  TRAY = { x: 215, y: 20, w: 112, h: 84 };
/** 図にかく玉の数。多すぎると見えないので、へらす */
export const drawN = (N: number): number => (N <= 40 ? N : 40);
export interface PotO {
  shape: Shape;
  /** 箱の上の名前 */
  bag: string;
  tray: string;
  /** 図にかく玉の数と、そのうち標本に入る数 */
  D: number;
  m: number;
  /** 標本に入る玉（番号 0〜m−1）は、いまどこにあるか */
  out?: boolean;
  /** i 番の玉の色。null は、まだ分からない（灰色） */
  pen?: (i: number) => Pen | null;
  /** 玉のならび方。変えると、かきまぜたように動く */
  mix?: string;
  /** とくべつなならべ方（かたよった場所にいる、など）：玉の番号の順に、場所の番号 */
  order?: readonly number[];
  hot?: (i: number) => boolean;
  dimBag?: boolean;
  /** 右の箱に出す玉の番号。書くと、out より先に使う（印をつけるためにつかまえた魚など） */
  outIdx?: readonly number[];
}
export function pot(o: PotO): El[] {
  const order = o.order ?? mixOrder(o.D, o.mix ?? 'a');
  const B = slots(o.D, BAG.x + 7, BAG.y + 5, BAG.w - 14, BAG.h - 10, o.mix ?? 'a', 0.24);
  const ids = o.outIdx ?? (o.out ? Array.from({ length: o.m }, (_, i) => i) : []);
  const T = slots(Math.max(1, ids.length || o.m), TRAY.x + 7, TRAY.y + 5, TRAY.w - 14, TRAY.h - 10, 'tray', 0.15);
  const r = clamp(Math.min(Math.sqrt((BAG.w * BAG.h) / o.D), Math.sqrt((TRAY.w * TRAY.h) / Math.max(1, o.m, ids.length))) * 0.29, 3.6, 8);
  const head = (id: string, s: string, b: typeof BAG, pen: Pen): El => txt(id, at(b.x + b.w / 2, 9), wd(s), { pen, bold: true, size: fitSize(wd(s), b.w - 2, 13) });
  const els: El[] = [
    boxAt('bag', BAG.x + 1, BAG.y, BAG.w - 2, BAG.h, { pen: 'a', fill: 0.05, w: 1.8, enter: 'none' }),
    boxAt('tray', TRAY.x + 1, TRAY.y, TRAY.w - 2, TRAY.h, { pen: 'c', fill: ids.length ? 0.08 : 0, w: 1.8, enter: 'none', dash: !ids.length }),
    head('bagt', o.bag, BAG, 'a'),
    head('trayt', o.tray, TRAY, 'c'),
  ];
  for (let i = 0; i < o.D; i++) {
    const j = ids.indexOf(i),
      p = j >= 0 ? T[j] : B[order[i]];
    els.push(tok(`k${i}`, p.x, p.y, r, o.shape, o.pen ? o.pen(i) : null, { ...(o.hot?.(i) ? { hot: true } : {}), ...(o.dimBag && j < 0 ? { o: 0.35 } : {}) }));
  }
  return els;
}
/** 割合 f を、図にかく m 個の中の個数にする。0 と全部は、ほんとうに 0・全部のときだけ */
export const share = (m: number, f: number): number => (f <= 0 ? 0 : f >= 1 ? m : clamp(Math.round(m * f), 1, Math.max(1, m - 1)));

/* ---- 下の段：標本の帯と、全体の帯 ---- */

export interface Bar {
  /** 目あての部分の名前（左の上） */
  l?: string;
  /** 残りの部分の名前（帯の中） */
  in?: string;
  /** 全部の名前（右の上） */
  all?: string;
  hot?: boolean;
}
export const BARY = 116;
/** f は、目あての部分の割合。2本とも同じ所で分ける */
export function strips(f: number, s: Bar | null, w: Bar | null, o: { y?: number; link?: boolean; wf?: number } = {}): El[] {
  const y0 = o.y ?? BARY,
    H = 22;
  const cut = (g: number): number => PW * (g <= 0 ? 0 : g >= 1 ? 1 : clamp(g, 0.07, 0.93));
  const els: El[] = [];
  const one = (id: string, b: Bar, y: number, ly: number, pen: Pen, x: number): void => {
    els.push(boxAt(`${id}B`, 0.8, y, PW - 1.6, H, { pen, fill: 0.1, w: 1.6, enter: 'fade' }));
    if (x > 0) els.push(boxAt(`${id}A`, 0.8, y, Math.max(3, x - 1.6 * (x >= PW ? 1 : 0)), H, { pen: 'e', fill: 0.42, w: 1.6, enter: 'fade', ...(b.hot ? { hot: true } : {}) }));
    const lw = b.l ? em(b.l) : 0,
      aw = b.all ? em(b.all) : 0;
    const size = clamp((PW - 14) / Math.max(1, lw + aw), 9, 13.5);
    if (b.l) els.push(txt(`${id}l`, at(1, ly), b.l, { anchor: 'l', pen: 'e', bold: true, size }));
    if (b.all) els.push(txt(`${id}a`, at(PW - 1, ly), b.all, { anchor: 'r', pen, bold: true, size }));
    if (b.in && x < PW) {
      const room = PW - x - 8,
        sz = Math.min(13, room / em(b.in));
      if (sz >= 9.5) els.push(txt(`${id}i`, at(x + (PW - x) / 2, y + H / 2), b.in, { size: sz }));
      else if (!b.all) els.push(txt(`${id}i`, at(PW - 1, ly), b.in, { anchor: 'r', size: 13 }));
    }
  };
  if (s) one('s', s, y0 + 17, y0 + 7, 'c', cut(f));
  if (w) one('w', w, y0 + 55, y0 + 88, 'a', cut(o.wf ?? f));
  if (s && w && o.link !== false && f > 0 && f < 1 && o.wf === undefined) els.push(seg('lk', at(cut(f), y0 + 17 + H), at(cut(f), y0 + 55), { pen: 'e', dash: true, w: 1.6 }));
  return els;
}
export const FULLH = BARY + 98;
/** 上の段と下の段を合わせて、1枚の図にする。高さはいつも同じにして、がたつかないようにする */
export const sheet = (els: readonly (El | null | false | undefined)[], alt: string, h: number = FULLH): Scene => paper(els, h, alt.replace(/-/g, '−'));

/* ---- 上の段：比例式のカード ---- */

export const OUT: Pen = 'd',
  IN: Pen = 'b';
export function cards(vs: readonly string[], o: { pair?: boolean; /** 計算したあとの、外側の積と内側の積 */ val?: readonly [string, string]; prod?: boolean; pens?: readonly (Pen | null)[] } = {}): El[] {
  const CY = 60,
    CH = 30,
    size = Math.min(17, 200 / Math.max(6, vs.reduce((s, v) => s + em(v), 0)) + 6);
  const ws = vs.map((v) => Math.max(34, em(v) * size + 14));
  const gap = Math.min(24, (PW - ws.reduce((a, b) => a + b, 0)) / 3.4);
  const all = ws.reduce((a, b) => a + b, 0) + gap * 3;
  let x = (PW - all) / 2;
  const xs = ws.map((w) => {
    const c = x + w / 2;
    x += w + gap;
    return c;
  });
  const els: El[] = [];
  vs.forEach((v, i) => {
    const out = i === 0 || i === 3;
    const pen = o.pair ? (out ? OUT : IN) : (o.pens?.[i] ?? 'g');
    els.push(boxAt(`c${i}`, xs[i] - ws[i] / 2, CY - CH / 2, ws[i], CH, { pen, fill: 0.14, w: 1.8, enter: 'fade' }), txt(`ct${i}`, at(xs[i], CY), v, { size, bold: true }));
    if (i < 3) els.push(txt(`cs${i}`, at(xs[i] + ws[i] / 2 + gap / 2, CY), i === 1 ? '=' : ':', { size: 16 }));
  });
  if (o.pair) {
    const arcP = (a: number, b: number, up: boolean, d: number): P2[] =>
      Array.from({ length: 21 }, (_, i) => {
        const t = i / 20;
        return at(a + (b - a) * t, (up ? CY - CH / 2 - 2 : CY + CH / 2 + 2) + (up ? -1 : 1) * d * Math.min(1, 4 * t * (1 - t) * 1.25));
      });
    els.push(curve('ao', arcP(xs[0], xs[3], true, 13), { pen: OUT, w: 2 }), curve('ai', arcP(xs[1], xs[2], false, 9), { pen: IN, w: 2 }));
    const lo = o.val ? `外側の積"  "${o.val[0]}` : o.prod ? `外側の積"  "${vs[0]}×${vs[3]}` : '外側',
      li = o.val ? `内側の積"  "${o.val[1]}` : o.prod ? `内側の積"  "${vs[1]}×${vs[2]}` : '内側';
    els.push(txt('aot', at(PW / 2, 18), lo, { pen: OUT, bold: true, size: fitSize(lo, PW - 10, 13.5) }), txt('ait', at(PW / 2, 97), li, { pen: IN, bold: true, size: fitSize(li, PW - 10, 13.5) }));
  }
  return els;
}

/* ---- 標本を何回も取ったときの、散らばり ---- */

/** 標準正規分布の分位点（つりがねの形にならぶ点を作るため） */
function zOf(p: number): number {
  const a = [2.50662823884, -18.61500062529, 41.39119773534, -25.44106049637],
    b = [-8.4735109309, 23.08336743743, -21.06224101826, 3.13082909833],
    c = [0.3374754822726147, 0.9761690190917186, 0.1607979714918209, 0.0276438810333863, 0.0038405729373609, 0.0003951896511919, 0.0000321767881768, 0.0000002888167364, 0.0000003960315187];
  const y = p - 0.5;
  if (Math.abs(y) < 0.42) {
    const r = y * y;
    return (y * (((a[3] * r + a[2]) * r + a[1]) * r + a[0])) / ((((b[3] * r + b[2]) * r + b[1]) * r + b[0]) * r + 1);
  }
  const r = Math.log(-Math.log(y > 0 ? 1 - p : p));
  const x = c.reduceRight((s, k) => s * r + k, 0);
  return y < 0 ? -x : x;
}
/** 平均 mu、散らばり se の、つりがねの形にならぶ k 個の値。いちばん外でも mu±2se くらい */
export const bell = (mu: number, se: number, k: number = 30): number[] => Array.from({ length: k }, (_, i) => mu + se * zOf((i + 0.5) / k) * 0.94);

export interface SpreadRow {
  id: string;
  name: string;
  v: readonly number[];
  pen: Pen;
  /** 散らばりのはば（矢印） */
  range?: boolean;
  faint?: boolean;
}
export interface SpreadO {
  min: number;
  max: number;
  step: number;
  axis: string;
  rows: readonly (SpreadRow | null)[];
  /** たての線 */
  mu?: { v: number; t: string; pen?: Pen };
  alt: string;
  rowH?: number;
}
export function spread(o: SpreadO): Scene {
  const RH = o.rowH ?? 66,
    top = 22;
  const base = top + RH * o.rows.length + 4;
  const S = scaleX('ax', o.min, o.max, { y: base, step: o.step, name: o.axis, L: 14, R: 14 });
  const els: El[] = [...S.els];
  if (o.mu) {
    const x = S.x(o.mu.v),
      w = em(o.mu.t) * 13;
    els.push(seg('mu', at(x, 18), at(x, base), { pen: o.mu.pen ?? 'e', w: 1.8, dash: true }), txt('mut', at(clamp(x, w / 2 + 2, PW - w / 2 - 2), 9), o.mu.t, { pen: o.mu.pen ?? 'e', bold: true, size: 13 }));
  }
  o.rows.forEach((r, i) => {
    if (!r) return;
    const y = top + RH * (i + 1) - 6;
    const rr = 3.3,
      bin = 2 * rr + 0.4;
    const n: Record<number, number> = {};
    const X = r.v.map((v) => S.x(v));
    const cols = X.map((x) => Math.round(x / bin));
    const most = Math.max(1, ...Object.values(cols.reduce<Record<number, number>>((a, c) => ((a[c] = (a[c] ?? 0) + 1), a), {})));
    const dy = Math.min(bin, (RH - 30) / most);
    X.forEach((_, j) => {
      const c = cols[j];
      n[c] = (n[c] ?? 0) + 1;
      els.push(circ(`${r.id}${j}`, at(c * bin, y - rr - (n[c] - 1) * dy), rr, { pen: r.pen, fill: 0.55, w: 1, enter: 'pop', ...(r.faint ? { o: 0.35 } : {}) }));
    });
    const nw = em(wd(r.name)) * 12.5 + 10,
      mx = o.mu ? S.x(o.mu.v) : PW;
    /* 名前が、真ん中のたての線と重なるときは、右はしへよせる */
    const right = mx < nw + 6 && mx < PW - nw - 6;
    els.push(seg(`${r.id}b`, at(4, y), at(PW - 4, y), { pen: 'g', w: 1 }), txt(`${r.id}n`, at(right ? PW - 4 : 4, y - RH + 18), wd(r.name), { anchor: right ? 'r' : 'l', pen: r.pen, bold: true, size: 12.5, box: true }));
    if (r.range) {
      const [a, b] = [Math.min(...X), Math.max(...X)];
      if (b - a > 8) els.push(seg(`${r.id}r`, at(a, y + 5), at(b, y + 5), { pen: r.pen, w: 2, ends: '<>' }));
    }
  });
  return paper(els, base + 36, o.alt.replace(/-/g, '−'));
}

/* ---- しらべる表（○ と ×） ---- */

/** m は印（○・×・？）。w は右の列に出すことば */
export function checks(rows: readonly { t: string; m: string; pen?: Pen; hot?: boolean }[], y: number = 116, rh: number = 30): El[] {
  const mw = 66;
  return rows.flatMap((r, i) => {
    const y0 = y + i * rh;
    return [
      boxAt(`q${i}`, 0.8, y0, PW - mw - 1, rh - 4, { pen: 'g', fill: 0.07, w: 1.1, enter: 'none', ...(r.hot ? { hot: true } : {}) }),
      boxAt(`qm${i}`, PW - mw + 3, y0, mw - 4, rh - 4, { pen: r.pen ?? 'g', fill: r.pen ? 0.2 : 0.03, w: 1.3, enter: 'none' }),
      txt(`qt${i}`, at(9, y0 + (rh - 4) / 2), wd(r.t), { anchor: 'l', size: fitSize(wd(r.t), PW - mw - 18, 13) }),
      txt(`qr${i}`, at(PW - mw / 2 + 1, y0 + (rh - 4) / 2), wd(r.m), { bold: true, size: 13.5, ...(r.pen ? { pen: r.pen } : { pen: 'g' as Pen }) }),
    ];
  });
}

/* ---- 乱数のカードと、名簿 ---- */

export interface Chip {
  t: string;
  st: 'new' | 'big' | 'same' | 'ok' | 'rest';
}
/** 乱数を区切ったカード。ok は選んだ番号、big は範囲の外、same は2回目 */
export function chipFig(cs: readonly Chip[], N: number, chosen: readonly number[], o: { split: boolean; alt: string }): Scene {
  const wide = Math.max(...cs.map((c) => c.t.length));
  const per = Math.min(cs.length, wide <= 2 ? 10 : wide === 3 ? 8 : 6);
  const cw = (PW - 2) / Math.max(per, 6),
    ch = 30;
  const els: El[] = [];
  /* 区切る前は、数字をつめてならべる。区切る手で、間があいて箱に分かれる */
  const tw = o.split ? cw : Math.min(cw, wide * 6.7),
    x0 = o.split ? 1 : (PW - tw * per) / 2;
  cs.forEach((c, i) => {
    const x = x0 + (i % per) * tw,
      y = 2 + Math.floor(i / per) * ch;
    const pen: Pen | undefined = c.st === 'ok' ? 'c' : c.st === 'big' ? 'e' : c.st === 'same' ? 'b' : undefined;
    if (o.split) els.push(boxAt(`h${i}`, x + 2, y + 2, cw - 4, ch - 6, { pen: pen ?? 'g', fill: c.st === 'ok' ? 0.3 : pen ? 0.12 : 0.05, w: 1.5, enter: 'fade' }));
    els.push(txt(`t${i}`, at(x + tw / 2, y + ch / 2 - 1), wd(c.t), { size: 15, bold: c.st === 'ok', ...(c.st === 'big' || c.st === 'same' || c.st === 'rest' ? { o: 0.5 } : {}) }));
    if (c.st === 'big' || c.st === 'same') els.push(seg(`x${i}`, at(x + 5, y + ch - 7), at(x + cw - 5, y + 5), { pen, w: 1.8 }));
  });
  let y = 2 + Math.ceil(cs.length / per) * ch + 6;
  if (N <= 100) {
    /* 名簿：1 から N までのます。選ばれた番号に色がつく */
    const cols = N <= 40 ? 10 : 20,
      w = PW / cols,
      h = cols === 10 ? 20 : 19;
    els.push(txt('ml', at(1, y + 7), wd(`名簿の番号（1〜${N}）`), { anchor: 'l', size: 12, pen: 'a', bold: true, enter: 'none' }));
    y += 16;
    for (let i = 1; i <= N; i++) {
      const c = (i - 1) % cols,
        r = Math.floor((i - 1) / cols);
      const on = chosen.includes(i);
      els.push(boxAt(`r${i}`, c * w + 0.8, y + r * h, w - 1.6, h - 1.6, { pen: on ? 'c' : 'a', fill: on ? 0.55 : 0.04, w: on ? 1.8 : 0.8, enter: 'none' }), txt(`n${i}`, at((c + 0.5) * w, y + r * h + (h - 1.6) / 2), String(i), { size: cols === 10 ? 12 : i > 99 ? 8 : 9.5, enter: 'none', ...(on ? { bold: true } : { o: 0.7 }) }));
    }
    y += Math.ceil(N / cols) * h + 2;
  } else {
    const s = chosen.length ? `選んだ番号  ${chosen.join('、')}` : `名簿の番号は 1〜${N}`;
    els.push(boxAt('mb', 1, y, PW - 2, 30, { pen: chosen.length ? 'c' : 'a', fill: 0.08, w: 1.4, enter: 'none' }), txt('ml', at(PW / 2, y + 15), wd(s), { size: fitSize(wd(s), PW - 14, 14), bold: true, enter: 'none' }));
    y += 34;
  }
  return paper(els, y, o.alt);
}

/* ---- 標本平均から全体へ（高さをならす図） ---- */

export interface MeanO {
  v: readonly number[];
  /** ならした高さの線 */
  mean?: { v: number; t: string };
  /** 棒を、ならした高さにそろえる */
  flat?: boolean;
  /** 右の、全体の長方形 */
  whole?: { w: string; h?: string; area?: string };
  names: { s: string; all: string };
  alt: string;
  txt: (v: number) => string;
  hot?: boolean;
}
export function meanFig(o: MeanO): Scene {
  const L = o.whole ? 150 : PW,
    base = 158,
    H = 104;
  const max = Math.max(...o.v, 1e-9),
    min = Math.min(...o.v);
  /* 値の差が小さいときは、下をはぶいて、差が見えるようにする */
  const lo = min > 0 && (max - min) / max < 0.35 && max > min ? Math.max(0, min - (max - min) * 1.2) : 0;
  const yOf = (v: number): number => base - Math.max(3, ((v - lo) / (max - lo || 1)) * H);
  const w = Math.min(46, L / o.v.length);
  const x0 = (L - w * o.v.length) / 2;
  const els: El[] = [];
  o.v.forEach((v, i) => {
    const top = yOf(o.flat && o.mean ? o.mean.v : v);
    els.push(boxAt(`b${i}`, x0 + w * i + 1.5, top, w - 3, base - top, { pen: 'c', fill: 0.3, w: 1.3, enter: 'fade', ...(o.hot ? { hot: true } : {}) }));
    const t = o.txt(v);
    const size = Math.min(12.5, (w - 1) / em(t));
    if (!o.flat && size >= 6.5) els.push(txt(`bt${i}`, at(x0 + w * (i + 0.5), top - 8), t, { size, bold: true }));
  });
  els.push(seg('bl', at(o.whole ? 0 : Math.max(0, x0 - 4), base), at(o.whole ? L : Math.min(PW, x0 + w * o.v.length + 4), base), { w: 1.8 }));
  els.push(txt('sn', at(L / 2, base + 12), wd(o.names.s), { pen: 'c', bold: true, size: fitSize(wd(o.names.s), L, 13) }));
  if (o.mean) {
    const y = yOf(o.mean.v);
    els.push(seg('mean', at(0, y), at(o.whole ? PW : L, y), { pen: 'e', w: 2, dash: true }));
    els.push(txt('meant', at(o.whole ? L / 2 : PW / 2, o.flat ? Math.max(10, y - 12) : 30), o.mean.t, { pen: 'e', bold: true, size: fitSize(o.mean.t, L, 13.5) }));
  }
  if (o.whole && o.mean) {
    const x = L + 12,
      y = yOf(o.mean.v);
    els.push(boxAt('whole', x, y, PW - x - 1, base - y, { pen: 'a', fill: 0.14, w: 1.8, enter: 'fade' }));
    els.push(txt('wn', at((x + PW) / 2, base + 12), o.whole.w, { pen: 'a', bold: true, size: fitSize(o.whole.w, PW - x, 13) }));
    if (o.whole.area) els.push(txt('wa', at((x + PW) / 2, (y + base) / 2), o.whole.area, { bold: true, size: fitSize(o.whole.area, PW - x - 8, 15) }));
  }
  if (lo > 0) els.push(txt('cut', at(1, base + 27), wd('※ 棒の下のほうは、はぶいてある'), { anchor: 'l', size: 10.5, pen: 'g', enter: 'none' }));
  return paper(els, base + (lo > 0 ? 36 : 24), o.alt.replace(/-/g, '−'));
}

/* ---- ぜんぶの中の一部（円と円） ---- */

/** 大きい箱の中に、小さい箱。母集団の取りちがえを見せる */
export function nest(big: string, small: string, o: { shape?: Shape; reach?: 'small' | 'big'; alt: string }): Scene {
  const els: El[] = [boxAt('B', 1, 22, PW - 2, 130, { pen: 'a', fill: 0.05, w: 1.8, enter: 'none' }), boxAt('A', 16, 62, 116, 78, { pen: 'c', fill: 0.12, w: 1.8, enter: 'none', ...(o.reach === 'small' ? { hot: true } : {}) })];
  els.push(txt('Bt', at(PW / 2, 10), wd(big), { pen: 'a', bold: true, size: fitSize(wd(big), PW, 13) }), txt('At', at(74, 51), wd(small), { pen: 'c', bold: true, size: fitSize(wd(small), 150, 12.5) }));
  const P = [...slots(12, 24, 68, 100, 66, 'nA', 0.2), ...slots(24, 146, 32, 172, 112, 'nB', 0.25)];
  P.forEach((p, i) => els.push(tok(`p${i}`, p.x, p.y, 6.2, o.shape ?? 'man', i < 12 ? (i % 3 ? 'e' : 'g') : o.reach === 'big' ? 'e' : null, i >= 12 && o.reach === 'small' ? { o: 0.5 } : {})));
  return paper(els, 158, o.alt);
}
export { td };
