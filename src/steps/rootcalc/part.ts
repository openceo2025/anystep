/* この単元の「型」1つぶんの形と、どの型でも使う小さな道具。
 * 型ごとの中身は calc.ts（計算）・value.ts（式の値）・equation.ts（方程式）・area.ts（面積と長さ）・life.ts（身のまわり）に分けてある。 */
import { UserError, type EdNode } from '../../core/step.ts';
import { surdMx } from '../../kit/roots.ts';
import type { Tools } from '../../kit/rng.ts';
import type { Ask, Kind, KitSolution } from '../../kit/theme.ts';
import { nodesStr, rExpr, type Vals } from '../../kit/vals.ts';
import { mWidth, mx } from '../../math/m.ts';
import { rMx, rnum, toRad, type Rad } from '../../math/radical.ts';

export interface Part<P> {
  kind: Kind;
  /** 1問つくる。lv は 1〜4 */
  make: (t: Tools, lv: number) => Vals;
  read: (v: Vals) => P;
  /** タイトルと共有の文（ただの文字） */
  text: (p: P) => string;
  ask: (p: P) => Ask;
  start: (p: P) => string;
  solve: (p: P) => KitSolution;
}
/** いろいろな型を、1つのならびに入れるため */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnyPart = Part<any>;

/** 長さ（cm）。数か c√n。s は打ったとおりの形、v は計算した値 */
export interface Len {
  s: string;
  v: Rad;
  /** およその大きさ */
  x: number;
}
/** 長さを1つ読む。two なら √3+1 のような2つの項でもよい */
export function readLen(a: readonly EdNode[], name: string, o: { two?: boolean; max?: number } = {}): Len {
  const v = toRad(rExpr(a, name, { root: true })),
    x = rnum(v),
    s = nodesStr(a);
  if (x <= 0) throw new UserError(`${name}は、0 より大きい数にしてください`);
  if (v.length > (o.two ? 2 : 1)) throw new UserError(`${name}は、${o.two ? '2√3 や √3＋1' : '3 や 2√3'} のような形で入れてください`);
  if (v.some((t) => t.n > 1000 || Math.abs(t.c.n) > 1000 || t.c.d > 100) || x > (o.max ?? 1000)) throw new UserError(`${name}の数が大きすぎます。もう少し小さい数にしてください`);
  /* 1+2 や √2+√8（1つの長さとして使う所）は、計算した形になおしてから使う */
  const one = /^(\d+(\.\d+)?|\d*√\{\d+\}|\[(\d+|\d*√\{\d+\})\/\d+\])$/.test(s);
  /* √5−0 のような 0 の項も、とりのぞく（計算する所が無くなって、途中の式が作れない） */
  if (!one && (!o.two || /[×÷()^]/.test(s) || /(^|[+-])0+(\.0*)?($|[+-])/.test(s))) return { s: rMx(v), v, x };
  if (mWidth(mx(s)) > 9) throw new UserError(`${name}の式が長すぎます。計算した形で入れてください`);
  return { s, v, x };
}
/** 値の記法 */
export const lenMx = (l: Len): string => rMx(l.v);
/** 記法の、かっこや分数の外に ＋・− があるか。√2+√50 のように、計算すると1つの項になる数も、置くときはかっこが要る。
 *  だから、計算した値ではなく、書いてある形で決める */
export const isSum = (s: string): boolean => {
  let d = 0;
  for (let i = 0; i < s.length; i++) {
    if ('([{'.includes(s[i])) d++;
    else if (')]}'.includes(s[i])) d--;
    else if (!d && i && (s[i] === '+' || s[i] === '-')) return true;
  }
  return false;
};
/** 2つの項があるなら、かっこに入れる（かけ算・2乗の前に置くとき） */
export const wrapMx = (s: string): string => (isSum(s) || s.startsWith('-') ? `(${s})` : s);
/** 「たしかめ」の文で「同じ」と言う前に、ほんとうに同じかを見る。ちがっていたら、まちがった答えを見せずに止める */
export function sure(got: number, want: number, what: string): void {
  if (!(Math.abs(got - want) <= 1e-6 * Math.max(1, Math.abs(got), Math.abs(want)))) throw new Error(`たしかめが合わない：${what}（${got} と ${want}）`);
}

/** 2乗の記法。数が1つならそのまま 7^2、√や分数があれば (5√2)^2 */
export const sqMx = (s: string): string => (/^\d+(\.\d+)?$/.test(s) ? `${s}^2` : `(${s})^2`);

/** 四捨五入した小数（「約 7.07」の数の所。割り切れるときは、けたをつめる） */
export const near = (v: number, k: number = 2): string => {
  const s = v.toFixed(k);
  return (Math.abs(v - Math.round(v)) < 1e-9 ? String(Math.round(v)) : s).replace('-', '−');
};
/** ちょうどの数なら「＝」、およその数なら「≒」 */
export const about = (v: number, k: number = 2): string => (Math.abs(v * 10 ** k - Math.round(v * 10 ** k)) < 1e-9 ? '=' : '≒') + near(v, k);

/** √n を外の数 k と中の数 m に分けたときの、出題に使いやすい組（k√m の形で書ける数） */
export const NICE = [8, 12, 18, 20, 24, 27, 28, 32, 40, 45, 48, 50, 54, 63, 72, 75, 80, 98] as const;
export { surdMx };
