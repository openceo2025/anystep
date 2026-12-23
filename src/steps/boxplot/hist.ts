/* ヒストグラム（度数の列）と箱ひげ図の対応の計算。画面には依存しない。
 *
 * 度数だけからは、1つずつの値はわからない。わかるのは「四分位数が、どの階級に入るか」まで。
 * だから、箱ひげ図が合うかどうかは、5つの値がそれぞれの階級に入っているかで決める。 */
import { Q, qadd, qdiv, qmul, qsub, type Rat } from '../../core/rational.ts';
import { cut, mean2, V, type Cut, type Five } from './stat.ts';

export interface HisCut {
  n: number;
  C: Cut;
  /** 累積度数 */
  cum: number[];
  /** 5つの値が入る階級（a と b がちがうのは、平均する2つが、別の階級にあるとき） */
  cls: { a: number; b: number }[];
  /** その箱ひげ図は、この度数に合うか */
  fits(f: Five, from: Rat, step: Rat): boolean;
}
export function hisCut(freq: readonly number[]): HisCut {
  let s = 0;
  const cum = freq.map((f) => (s += f)),
    C = cut(s),
    cl = (r: number): number => cum.findIndex((c) => c >= r),
    cls = C.pos.map((p) => ({ a: cl(p.a), b: cl(p.b) }));
  return {
    n: s,
    C,
    cum,
    cls,
    fits: (f, from, step) =>
      cls.every(({ a, b }, k) => {
        const u = (V(f[k]) - V(from)) / V(step),
          lo = (a + b) / 2;
        return u >= lo - 1e-9 && u < lo + 1 - 1e-9;
      }),
  };
}
/** 階級の中に、だいたい同じ間かくで散らばっているとして、5つの値を決める（図をかくための値） */
export function fiveIn(freq: readonly number[], from: Rat, step: Rat): Five {
  const c = hisCut(freq);
  const at = (r: number): Rat => {
    const i = c.cum.findIndex((x) => x >= r),
      j = r - (c.cum[i] - freq[i]),
      t = Math.min(9, Math.max(1, Math.round((10 * (j - 0.5)) / freq[i])));
    return qadd(from, qmul(step, Q(10 * i + t, 10)));
  };
  return c.C.pos.map((p) => mean2(at(p.a), at(p.b))) as unknown as Five;
}
export type CandKind = 'ok' | 'mirror' | 'left' | 'right' | 'wide' | 'narrow';
export interface Cand {
  name: string;
  f: Five;
  kind: CandKind;
}
/** 箱ひげ図の候補を3つ作る（正しいもの1つと、まちがい2つ）。最小値・最大値はそろえて、四分位数で見分けるようにする */
export function candidates(freq: readonly number[], from: Rat, step: Rat, c: HisCut): Cand[] {
  const ok = fiveIn(freq, from, step),
    u = ok.map((q) => Math.round((V(qdiv(qsub(q, from), step)) + 0) * 20) / 20);
  const [m0, q1, q2, q3, m1] = u;
  const mk = (a: number, b: number, d: number): number[] | null => {
    const r = (v: number): number => Math.round(v * 20) / 20;
    const A = Math.max(m0 + 0.3, r(a)),
      B = Math.max(A + 0.3, r(b)),
      D = Math.min(m1 - 0.3, Math.max(B + 0.3, r(d)));
    return B + 0.25 <= D ? [m0, A, B, D, m1] : null;
  };
  const list: [CandKind, number[] | null][] = [
    ['mirror', mk(m0 + m1 - q3, m0 + m1 - q2, m0 + m1 - q1)],
    ['wide', mk(q1 - 1.4, q2, q3 + 1.4)],
    ...[1.6, 2.4, 1.1].flatMap((d): [CandKind, number[] | null][] => [
      ['right', mk(q1 + d, q2 + d, q3 + d)],
      ['left', mk(q1 - d, q2 - d, q3 - d)],
    ]),
    ['narrow', mk(q1 + 1.1, q2, q3 - 1.1)],
    ['wide', mk(q1 - 0.9, q2, q3 + 0.9)],
  ];
  const got: { kind: CandKind; u: number[] }[] = [{ kind: 'ok', u }];
  for (const [kind, w] of list) {
    if (!w || got.length >= 3) continue;
    const f = toFive(w, from, step);
    if (c.fits(f, from, step)) continue;
    if (got.some((g) => Math.max(...g.u.map((x, i) => Math.abs(x - w[i]))) < 0.8)) continue;
    got.push({ kind, u: w });
  }
  if (got.length < 3) return [];
  const seed = freq.reduce((s, f, i) => s + f * (i + 2), 0),
    order = [[0, 1, 2], [1, 0, 2], [1, 2, 0], [2, 0, 1], [0, 2, 1], [2, 1, 0]][seed % 6];
  return order.map((j, i) => ({ name: ['ア', 'イ', 'ウ'][i], kind: got[j].kind, f: j === 0 ? ok : toFive(got[j].u, from, step) }));
}
const toFive = (u: readonly number[], from: Rat, step: Rat): Five => u.map((x) => qadd(from, qmul(step, Q(Math.round(x * 20), 20)))) as unknown as Five;
