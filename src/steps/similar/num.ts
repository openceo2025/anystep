/* 長さと比の書き方。 */
import { Q, gcd, lcm, qadd, qdiv, qmul, qsub, type Rat } from '../../core/rational.ts';
import { nMx, qnum } from '../../math/num.ts';
import { plain } from '../../math/m.ts';

export { Q, qadd, qdiv, qmul, qsub, qnum, type Rat };
/** 長さ（記法）。4.5 や 6.75 のように、きれいな小数になるものは小数、ほかは分数で書く */
export const nv = (r: Rat): string => nMx(r, 100 % r.d === 0);
/** ただの文字（タイトルに） */
export const nt = (r: Rat): string => (100 % r.d === 0 ? plain(nv(r)) : `${r.n}/${r.d}`);
/** いちばん簡単な整数の比 */
export function low(a: Rat, b: Rat): [number, number] {
  const m = lcm(a.d, b.d),
    x = (a.n * m) / a.d,
    y = (b.n * m) / b.d,
    g = gcd(x, y);
  return [x / g, y / g];
}
export const low3 = (a: readonly Rat[]): number[] => {
  const m = a.reduce((s, r) => lcm(s, r.d), 1),
    x = a.map((r) => (r.n * m) / r.d),
    g = x.reduce((s, r) => gcd(s, r), 0);
  return x.map((r) => r / g);
};
/** √n → k√m（k と m は整数） */
export function rootOf(n: number): [number, number] {
  let k = 1,
    m = n;
  for (let i = Math.floor(Math.sqrt(n)); i > 1; i--)
    if (m % (i * i) === 0) {
      k = i;
      m /= i * i;
      break;
    }
  return [k, m];
}
export const rootMx = (n: number): string => {
  const [k, m] = rootOf(n);
  return m === 1 ? `${k}` : `${k === 1 ? '' : k}√{${m}}`;
};
export const same = (a: Rat, b: Rat): boolean => a.n * b.d === b.n * a.d;
export const less = (a: Rat, b: Rat): boolean => qnum(a) < qnum(b) - 1e-12;
