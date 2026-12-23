/* 数直線の図。目もり・点・矢印（加法の動き）・範囲。画面には依存しない。
 *
 * 数直線の図は、よこ（数の大きさ）とたて（段）の縮尺を別にする（stretch）。
 *   たての 0 が数直線、1・2・3… が、その上に積む矢印の段。1段は ROW px。 */
import { dotp, seg, txt, type El, type P2, type Pen, type Scene } from './scene.ts';
import { nMx } from '../math/num.ts';
import type { Rat } from '../core/rational.ts';

/** 矢印1段の高さ（px）。数字が分数のときは、たてに長いので TALL にする */
const ROW = 27;
export const TALL = 42;

export interface AxisOpt {
  min: number;
  max: number;
  /** 目もりの数字の間かく。省くと、見やすいものを選ぶ */
  major?: number;
  /** 小さい目もりの間かく */
  minor?: number;
  /** 目もりの数字（省くと、major ごとの数） */
  label?: (v: number) => string | null;
}
/** 1・2・5・10… の中から、n 本くらいになる間かくを選ぶ */
export function niceStep(range: number, n: number = 9): number {
  const raw = range / n,
    p = 10 ** Math.floor(Math.log10(raw));
  for (const k of [1, 2, 5, 10]) if (k * p >= raw - 1e-9) return Math.round(k * p * 1e6) / 1e6;
  return 10 * p;
}
const clean = (v: number): number => Math.round(v * 1e6) / 1e6;

/** 数直線そのもの（線・目もり・数字） */
export function axis(o: AxisOpt): El[] {
  const range = o.max - o.min;
  const major = o.major ?? niceStep(range);
  const minor = o.minor ?? (range / major <= 4 ? major / 5 : major >= 5 && range / (major / 5) <= 44 ? major / 5 : major / 2);
  const out: El[] = [seg('axis', [o.min, 0], [o.max, 0], { w: 2, ends: '>', enter: 'none' })];
  const small = range / minor <= 60 && minor >= 0.05 ? minor : major;
  for (let i = Math.ceil(o.min / small - 1e-9); i * small <= o.max + 1e-9; i++) {
    const v = clean(i * small);
    if (v > o.max - range * 0.012) break;
    const big = Math.abs(v / major - Math.round(v / major)) < 1e-6;
    out.push(seg(`tk${v}`, [v, big ? 0.2 : 0.11], [v, big ? -0.2 : -0.11], { w: v === 0 ? 2.4 : big ? 1.6 : 1, pen: v === 0 ? 'k' : 'g', enter: 'none' }));
    if (!big) continue;
    const t = o.label ? o.label(v) : nMx(v, true);
    if (t) out.push(txt(`tn${v}`, [v, 0], t, { dy: 16, size: 12.5, pen: v === 0 ? 'k' : 'g', bold: v === 0, enter: 'none' }));
  }
  return out;
}
/** たての範囲と高さ。rows は数直線の上に積む段の数、below は数直線の下にあける高さ（px。数字のさらに下に答えを書くとき 46） */
export const lineFrame = (min: number, max: number, rows: number, below: number = 30, rowPx: number = ROW): Pick<Scene, 'view' | 'stretch' | 'h' | 'pad'> => ({
  view: { x0: min, x1: max, y0: 0, y1: Math.max(0.5, rows) },
  stretch: true,
  h: Math.round(Math.max(0.5, rows) * rowPx + (rowPx > ROW ? 30 : 16) + below),
  pad: [rowPx > ROW ? 30 : 16, 18, below, 18],
});

/** 数直線の上の動き（a から b へ、高さ y の段の矢印と、その上の数字） */
export function jump(id: string, a: number, b: number, y: number, label: string, pen: Pen): El[] {
  const at = (x: number): P2 => [x, y];
  /* 分数はたてに長いので、矢印に重ならないように、もっと上に書く */
  const dy = label.includes('[') ? -19 : -10;
  if (a === b) return [dotp(`${id}-a`, at(a), { pen, r: 4 }), txt(`${id}-t`, at(a), label, { pen, dy: dy - 1, size: 13.5 })];
  return [seg(`${id}-a`, at(a), at(b), { pen, w: 3, ends: '>' }), txt(`${id}-t`, at((a + b) / 2), label, { pen, dy, size: 13.5, bold: true, halo: true })];
}
/** 段と段をつなぐ、たての点線 */
export const drop = (id: string, x: number, y0: number, y1: number): El => seg(id, [x, y0], [x, y1], { dash: true, w: 1.2, pen: 'g', enter: 'fade' });

/** 図に入れる数がすべて見える範囲（まわりに少し余白をとる） */
export function lineRange(vs: readonly number[], least: number = 6): { min: number; max: number } {
  const lo = Math.min(0, ...vs),
    hi = Math.max(0, ...vs);
  const pad = Math.max((hi - lo) * 0.09, 0.02);
  let min = lo - pad,
    max = hi + pad * 1.35;
  if (max - min < least) {
    const k = (least - (max - min)) / 2;
    min -= k;
    max += k;
  }
  return { min: clean(min), max: clean(max) };
}
export const qn = (q: Rat): number => q.n / q.d;
