/* 表・棒・ヒストグラム・箱ひげ図・ドットプロット・樹形図など、「紙の上に置く図」。画面には依存しない。
 *
 * ここの図は、座標がそのまま px（幅 327、上から下へ y がふえる）。paper(els, 高さ, 説明) で図（Scene）にする。
 *   const t = table('t', [['x', '1', '2'], ['y', '3', '6']], { head: 'col' });
 *   paper(t.els, t.h, 'x と y の表')
 * 同じ id のものは、前の図からなめらかに動く（表のますの色が変わる、棒がのびる、など）。 */
import { mWidth, mx } from '../math/m.ts';
import { nMx } from '../math/num.ts';
import { niceStep } from './numline.ts';
import { declutter, dotp, poly, seg, txt, type El, type P2, type Pen, type Scene } from './scene.ts';

/** 図の中で使えるよこの幅（px） */
export const PW = 327;
/** 上から下へ数える px の点を、図の座標にする */
export const at = (x: number, y: number): P2 => [x, -y];

/** px で置いた部品を、図にする */
export function paper(els: readonly (El | null | undefined | false)[], h: number, alt: string, low?: (id: string) => boolean): Scene {
  const s: Scene = { view: { x0: 0, x1: PW, y0: -h, y1: 0 }, stretch: true, h: h + 16, pad: [8, 8, 8, 8], els: els.filter((e): e is El => !!e), alt };
  return low ? declutter(s, low) : s;
}
const box = (id: string, x: number, y: number, w: number, h: number, o: Partial<{ pen: Pen; fill: number; line: boolean; w: number; o: number; hot: boolean; dash: boolean; enter: El['enter'] }> = {}): El =>
  poly(id, [at(x, y), at(x + w, y), at(x + w, y + h), at(x, y + h)], { enter: 'fade', ...o });
export const boxAt = box;

/* ---- 表 ---- */

export interface Cell {
  /** 中身（mx の記法。ことばは、かな・漢字ならそのまま、記号や英字がまじるなら "…"） */
  v: string;
  pen?: Pen;
  /** ますの塗り */
  fill?: Pen;
  bold?: boolean;
  hot?: boolean;
}
export interface TableOpt {
  /** 見出し：'row' は1行目、'col' は1列目、'both' は両方 */
  head?: 'row' | 'col' | 'both' | 'none';
  /** ますの高さ（px）。省くと 34 */
  rowH?: number;
  /** 列の幅の割合。省くと、中身の長さから決める */
  cols?: number[];
  /** 左上の位置と、全体の幅 */
  x?: number;
  y?: number;
  w?: number;
  size?: number;
}
export interface Table {
  els: El[];
  h: number;
  w: number;
  /** r 行 c 列のますの、真ん中（px） */
  mid(r: number, c: number): [number, number];
  /** r 行 c 列のますの四角（左, 上, 幅, 高さ） */
  cell(r: number, c: number): [number, number, number, number];
}
/** 表。ますの文字の id は id-r-c、塗りは id-f-r-c */
export function table(id: string, rows: readonly (readonly (string | Cell | null)[])[], o: TableOpt = {}): Table {
  const head = o.head ?? 'none',
    rh = o.rowH ?? 34,
    x0 = o.x ?? 0,
    y0 = o.y ?? 0,
    W = o.w ?? PW,
    size = o.size ?? 15;
  const nc = Math.max(...rows.map((r) => r.length)),
    nr = rows.length;
  const cellOf = (c: string | Cell | null | undefined): Cell | null => (c === null || c === undefined || c === '' ? null : typeof c === 'string' ? { v: c } : c);
  const need = Array.from({ length: nc }, (_, c) => Math.max(24, ...rows.map((r) => (cellOf(r[c]) ? mWidth(mx(cellOf(r[c])!.v)) * size + 14 : 0))));
  const total = need.reduce((a, b) => a + b, 0);
  /* 余った幅は、同じ幅になるように配る（はみ出すときは、ちぢめる） */
  const even = W / nc;
  const cw = o.cols ? o.cols.map((c) => (c / o.cols!.reduce((a, b) => a + b, 0)) * W) : total >= W ? need.map((n) => (n / total) * W) : need.every((n) => n <= even) ? need.map(() => even) : need.map((n) => n + (W - total) / nc);
  const X = [x0];
  cw.forEach((w) => X.push(X[X.length - 1] + w));
  const H = rh * nr;
  const els: El[] = [];
  if (head === 'row' || head === 'both') els.push(box(`${id}-hr`, x0, y0, W, rh, { pen: 'g', fill: 0.16, line: false, enter: 'none' }));
  if (head === 'col' || head === 'both') els.push(box(`${id}-hc`, x0, y0, cw[0], H, { pen: 'g', fill: 0.16, line: false, enter: 'none' }));
  rows.forEach((r, ri) =>
    r.forEach((c0, ci) => {
      const c = cellOf(c0);
      if (c?.fill) els.push(box(`${id}-f-${ri}-${ci}`, X[ci], y0 + ri * rh, cw[ci], rh, { pen: c.fill, fill: 0.2, line: false }));
    }),
  );
  for (let i = 0; i <= nr; i++) els.push(seg(`${id}-h${i}`, at(x0, y0 + i * rh), at(x0 + W, y0 + i * rh), { w: i === 0 || i === nr ? 1.5 : 1, pen: 'g', enter: 'none' }));
  for (let i = 0; i <= nc; i++) els.push(seg(`${id}-v${i}`, at(X[i], y0), at(X[i], y0 + H), { w: i === 0 || i === nc ? 1.5 : 1, pen: 'g', enter: 'none' }));
  rows.forEach((r, ri) =>
    r.forEach((c0, ci) => {
      const c = cellOf(c0);
      if (!c) return;
      const w = mWidth(mx(c.v)) * size;
      els.push(txt(`${id}-${ri}-${ci}`, at((X[ci] + X[ci + 1]) / 2, y0 + (ri + 0.5) * rh), c.v, { size: w > cw[ci] - 5 ? Math.max(9.5, (size * (cw[ci] - 5)) / w) : size, ...(c.pen ? { pen: c.pen } : {}), ...(c.bold ? { bold: true } : {}), ...(c.hot ? { hot: true } : {}) }));
    }),
  );
  return {
    els,
    h: y0 + H,
    w: W,
    mid: (r, c) => [(X[c] + X[c + 1]) / 2, y0 + (r + 0.5) * rh],
    cell: (r, c) => [X[c], y0 + r * rh, cw[c], rh],
  };
}

/* ---- ヒストグラム・度数折れ線・棒 ---- */

export interface HistOpt {
  /** 階級のはじまりと幅 */
  from: number;
  step: number;
  /** たての目もりの上限（省くと、いちばん大きい度数から決める） */
  max?: number;
  h?: number;
  xName?: string;
  yName?: string;
  /** 目立たせる棒（番号 → 色） */
  pick?: Record<number, Pen>;
  /** 度数折れ線（度数分布多角形）を重ねる */
  line?: boolean;
  /** 棒を描かない（折れ線だけ） */
  noBar?: boolean;
  pen?: Pen;
  /** 棒の上に度数を書く */
  nums?: boolean;
  /** よこの数字を、何個おきに書くか */
  every?: number;
}
/** ヒストグラム。棒の id は id-b0…、折れ線は id-p */
export function histogram(id: string, freq: readonly number[], o: HistOpt): { els: El[]; h: number; x(v: number): number; y(f: number): number } {
  const h = o.h ?? 200,
    L = 34,
    R = 12,
    T = 24,
    B = 40;
  const n = freq.length;
  const lo = o.from - o.step,
    hi = o.from + o.step * (n + 1);
  const top = Math.max(...freq, 1);
  const st = Math.max(top <= 1.01 ? 0.05 : 1, niceStep(o.max ?? top, 6));
  const max = o.max ?? (Math.floor(top / st + 1e-9) + 1) * st;
  const x = (v: number): number => L + ((v - lo) / (hi - lo)) * (PW - L - R),
    y = (f: number): number => h - B - (f / max) * (h - T - B);
  const els: El[] = [];
  for (let i = 0; i * st <= max + 1e-9; i++) {
    const v = Math.round(i * st * 1e6) / 1e6;
    if (i) els.push(seg(`${id}-g${i}`, at(L, y(v)), at(PW - R, y(v)), { pen: 'g', w: 0.8, o: 0.4, enter: 'none' }));
    els.push(txt(`${id}-yn${i}`, at(L - 5, y(v)), nMx(v, true), { size: 11.5, pen: 'g', anchor: 'r', enter: 'none' }));
  }
  const pen = o.pen ?? 'a';
  if (!o.noBar)
    freq.forEach((f, i) => {
      const a = x(o.from + i * o.step),
        b = x(o.from + (i + 1) * o.step),
        p = o.pick?.[i];
      els.push(poly(`${id}-b${i}`, [at(a, y(0)), at(a, y(f)), at(b, y(f)), at(b, y(0))], { pen: p ?? pen, fill: p ? 0.42 : 0.2, w: 1.6, enter: 'fade' }));
      if (o.nums && f) els.push(txt(`${id}-bn${i}`, at((a + b) / 2, y(f) - 9), nMx(f, true), { size: 12.5, bold: true, pen: p ?? 'k' }));
    });
  els.push(seg(`${id}-ax`, at(L, y(0)), at(PW - R + 4, y(0)), { w: 1.8, enter: 'none' }), seg(`${id}-ay`, at(L, y(0)), at(L, T - 8), { w: 1.8, enter: 'none' }));
  const ev = o.every ?? Math.ceil(n / 8);
  for (let i = 0; i <= n; i += ev) els.push(txt(`${id}-xn${i}`, at(x(o.from + i * o.step), y(0) + 12), nMx(Math.round((o.from + i * o.step) * 1e6) / 1e6, true), { size: 11.5, pen: 'g', enter: 'none' }));
  if (o.xName) els.push(txt(`${id}-xname`, at(PW - R + 6, h - 9), o.xName, { size: 12, anchor: 'r', enter: 'none' }));
  if (o.yName) els.push(txt(`${id}-yname`, at(L - 26, 8), o.yName, { size: 12, anchor: 'l', enter: 'none' }));
  if (o.line) {
    const ps = [-1, ...freq.keys(), n].map((i) => at(x(o.from + (i + 0.5) * o.step), y(freq[i] ?? 0)));
    els.push(poly(`${id}-p`, ps, { open: true, pen: 'b', w: 2.6 }));
    ps.forEach((p, i) => els.push(dotp(`${id}-pd${i}`, p, { pen: 'b', r: 3.6 })));
  }
  return { els, h, x, y };
}

/* ---- 箱ひげ図・ドットプロット（よこの数直線を共通に使う） ---- */

export interface Scale {
  els: El[];
  x(v: number): number;
  /** 数直線のたての位置（px） */
  y: number;
}
/** よこの目もり（下に数直線、上へ点線の方眼） */
export function scaleX(id: string, min: number, max: number, o: { y: number; top?: number; step?: number; name?: string; L?: number; R?: number }): Scale {
  const L = o.L ?? 20,
    R = o.R ?? 20;
  const st = o.step ?? niceStep(max - min, 8);
  const a = Math.floor(min / st + 1e-9) * st,
    b = Math.ceil(max / st - 1e-9) * st;
  const x = (v: number): number => L + ((v - a) / (b - a || 1)) * (PW - L - R);
  const els: El[] = [];
  for (let i = 0; a + i * st <= b + 1e-9; i++) {
    const v = Math.round((a + i * st) * 1e6) / 1e6;
    if (o.top !== undefined) els.push(seg(`${id}-g${i}`, at(x(v), o.top), at(x(v), o.y), { pen: 'g', w: 0.8, o: 0.4, enter: 'none' }));
    els.push(seg(`${id}-k${i}`, at(x(v), o.y - 4), at(x(v), o.y + 4), { w: 1.4, pen: 'g', enter: 'none' }), txt(`${id}-n${i}`, at(x(v), o.y + 15), nMx(v, true), { size: 11.5, pen: 'g', enter: 'none' }));
  }
  els.push(seg(`${id}-ax`, at(L - 8, o.y), at(PW - R + 8, o.y), { w: 1.8, enter: 'none' }));
  if (o.name) els.push(txt(`${id}-name`, at(PW - R + 14, o.y + 30), o.name, { size: 12, anchor: 'r', enter: 'none' }));
  return { els, x, y: o.y };
}
export interface Five {
  min: number;
  q1: number;
  q2: number;
  q3: number;
  max: number;
}
/** 箱ひげ図1つ。y は箱の真ん中（px）。part で、出す所を順にふやせる（'ends' 最小・最大、'box' 箱、'med' 中央値） */
export function boxPlot(id: string, f: Five, s: Scale, y: number, o: { pen?: Pen; size?: number; name?: string; mean?: number; parts?: ('ends' | 'med' | 'box' | 'whisk')[]; hot?: 'box' | 'med' | 'whisk' } = {}): El[] {
  const H = (o.size ?? 34) / 2,
    pen = o.pen ?? 'a',
    parts = o.parts ?? ['ends', 'med', 'box', 'whisk'];
  const els: El[] = [];
  if (parts.includes('box')) els.push(poly(`${id}-box`, [at(s.x(f.q1), y - H), at(s.x(f.q3), y - H), at(s.x(f.q3), y + H), at(s.x(f.q1), y + H)], { pen, fill: 0.2, w: 2.2, enter: 'fade', ...(o.hot === 'box' ? { hot: true } : {}) }));
  if (parts.includes('whisk')) els.push(seg(`${id}-w0`, at(s.x(f.q1), y), at(s.x(f.min), y), { pen, w: 2.2 }), seg(`${id}-w1`, at(s.x(f.q3), y), at(s.x(f.max), y), { pen, w: 2.2 }));
  if (parts.includes('ends')) els.push(seg(`${id}-e0`, at(s.x(f.min), y - H * 0.6), at(s.x(f.min), y + H * 0.6), { pen, w: 2.2 }), seg(`${id}-e1`, at(s.x(f.max), y - H * 0.6), at(s.x(f.max), y + H * 0.6), { pen, w: 2.2 }));
  if (parts.includes('med')) els.push(seg(`${id}-m`, at(s.x(f.q2), y - H), at(s.x(f.q2), y + H), { pen: 'e', w: 3.2, ...(o.hot === 'med' ? { hot: true } : {}) }));
  if (o.mean !== undefined) els.push(txt(`${id}-mean`, at(s.x(o.mean), y), '"+"', { size: 17, bold: true, pen: 'c' }));
  if (o.name) els.push(txt(`${id}-name`, at(2, y - H - 9), o.name, { size: 13, anchor: 'l' }));
  return els;
}
/** ドットプロット。同じ値は上に積む。id は id-0…（小さい順） */
export function dotPlot(id: string, vs: readonly number[], s: Scale, o: { r?: number; pick?: (i: number, v: number) => Pen | null; pen?: Pen } = {}): El[] {
  const r = o.r ?? 5.5;
  const n = new Map<number, number>();
  return [...vs]
    .sort((a, b) => a - b)
    .map((v, i) => {
      const k = n.get(v) ?? 0;
      n.set(v, k + 1);
      return dotp(`${id}-${i}`, at(s.x(v), s.y - r - 5 - k * (r * 2 + 1.5)), { r, pen: o.pick?.(i, v) ?? o.pen ?? 'a' });
    });
}

/* ---- 樹形図 ---- */

export interface TreeNode {
  v: string;
  /** 枝の先 */
  to?: TreeNode[];
  pen?: Pen;
  /** 目立たせる（条件に合う道） */
  hit?: boolean;
  /** いちばん右に書くメモ（組の結果など） */
  note?: string;
}
/** 樹形図。左から右へ枝分かれする。id は、文字が id-n-0-1、枝が id-l-0-1 */
export function tree(id: string, roots: readonly TreeNode[], o: { rowH?: number; heads?: string[]; x0?: number; colW?: number; size?: number; noteW?: number } = {}): { els: El[]; h: number } {
  const depth = (n: TreeNode): number => 1 + Math.max(0, ...(n.to ?? []).map(depth));
  const D = Math.max(...roots.map(depth));
  const leaves = (n: TreeNode): number => (n.to?.length ? n.to.reduce((s, k) => s + leaves(k), 0) : 1);
  const all = roots.reduce((s, n) => s + leaves(n), 0);
  const rh = o.rowH ?? Math.min(26, Math.max(15, 250 / all)),
    size = o.size ?? Math.min(15, rh * 0.82),
    top = o.heads ? 24 : 4,
    x0 = o.x0 ?? 26,
    noteW = o.noteW ?? 0,
    cw = o.colW ?? Math.min(96, (PW - x0 - 26 - noteW) / Math.max(1, D - 1 || 1));
  const els: El[] = [];
  let row = 0;
  const X = (d: number): number => x0 + d * cw;
  const draw = (n: TreeNode, d: number, key: string, from: [number, number] | null): number => {
    const start = row;
    if (!n.to?.length) row++;
    const ys = (n.to ?? []).map((k, i) => draw(k, d + 1, `${key}-${i}`, null));
    const y = n.to?.length ? (ys[0] + ys[ys.length - 1]) / 2 : top + (start + 0.5) * rh;
    const pen = n.pen ?? (n.hit ? 'e' : undefined);
    (n.to ?? []).forEach((k, i) => {
      els.push(seg(`${id}-l${key}-${i}`, at(X(d) + size * 0.95, y), at(X(d + 1) - size * 0.95, ys[i]), { w: k.hit ? 2.4 : 1.5, pen: k.hit ? 'e' : 'g' }));
    });
    els.push(txt(`${id}-n${key}`, at(X(d), y), n.v, { size, ...(pen ? { pen, bold: true } : {}) }));
    if (n.note) els.push(txt(`${id}-m${key}`, at(X(D - 1) + size * 1.6, y), n.note, { size: size * 0.9, anchor: 'l', ...(n.hit ? { pen: 'e' as const, bold: true } : { pen: 'g' as const }) }));
    void from;
    return y;
  };
  roots.forEach((r, i) => draw(r, 0, `-${i}`, null));
  o.heads?.forEach((t, i) => els.push(txt(`${id}-h${i}`, at(X(i), 10), t, { size: 12.5, pen: 'g' })));
  return { els, h: top + all * rh + 4 };
}

/* ---- 帯・線分図 ---- */

/** 線分図・帯の図。parts は [長さの割合, 名前, 色] のならび。y は帯の上（px） */
export function tape(id: string, parts: readonly { n: number; v?: string; pen?: Pen; fill?: number }[], o: { x?: number; w?: number; y?: number; h?: number; size?: number } = {}): El[] {
  const x0 = o.x ?? 0,
    W = o.w ?? PW,
    y = o.y ?? 0,
    h = o.h ?? 30;
  const sum = parts.reduce((s, p) => s + p.n, 0) || 1;
  let x = x0;
  return parts.flatMap((p, i) => {
    const w = (W * p.n) / sum,
      a = x;
    x += w;
    return [box(`${id}-${i}`, a, y, w, h, { pen: p.pen ?? 'a', fill: p.fill ?? 0.2, w: 1.8 }), ...(p.v ? [txt(`${id}-t${i}`, at(a + w / 2, y + h / 2), p.v, { size: o.size ?? 14 })] : [])];
  });
}
