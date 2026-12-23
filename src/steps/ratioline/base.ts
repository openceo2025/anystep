/* 1問の形（Job）と、型の形（Part）。長さと比の、読み方・書き方。
 *
 * この単元は図の型が多い。型ごとに「打ったもの → 1問」を作る関数を1つ書き、theme.ts でまとめる。 */
import { Q, gcd, lcm, qadd, qdiv, qeq, qmul, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import type { Ng } from '../../kit/build.ts';
import type { Ask, FieldDef, KitSolution, Kind, OptDef } from '../../kit/theme.ts';
import { nodesStr, rInt, rNum, type Vals } from '../../kit/vals.ts';
import { plain } from '../../math/m.ts';
import { nMx, qnum } from '../../math/num.ts';

export { Q, gcd, lcm, qadd, qdiv, qeq, qmul, qsub, qnum, type Rat };

export interface Job {
  /** 題・共有の文（ただの文字） */
  text: string;
  ask: Ask;
  /** 「いまの目的」のはじめの文 */
  start: string;
  solve(): KitSolution;
}
export interface Part {
  kind: Kind;
  read(v: Vals): Job;
}

/** 長さ（記法）。4.5 や 6.75 のように、きれいな小数になるものは小数、ほかは分数で書く */
export const nv = (r: Rat): string => nMx(r, 100 % r.d === 0);
/** ただの文字（タイトルに） */
export const nt = (r: Rat): string => (100 % r.d === 0 ? plain(nv(r)) : `${r.n}/${r.d}`);
export const cm = (r: Rat): string => `$${nv(r)}'cm'$`;
export const less = (a: Rat, b: Rat): boolean => a.n * b.d < b.n * a.d;
export const half = (r: Rat): Rat => qdiv(r, Q(2));
export const twice = (r: Rat): Rat => qmul(r, Q(2));

/** いちばん簡単な整数の比 */
export function low(a: Rat, b: Rat): [number, number] {
  const m = lcm(a.d, b.d),
    x = (a.n * m) / a.d,
    y = (b.n * m) / b.d,
    g = gcd(x, y) || 1;
  return [x / g, y / g];
}
/** もう、いちばん簡単な整数の比になっているか */
export const isLow = (a: Rat, b: Rat): boolean => a.d === 1 && b.d === 1 && gcd(a.n, b.n) === 1;

/** 長さの欄を読む。x なら 'x'、y なら 'y'、空なら null（unk を true にしたとき） */
export type Len = Rat | 'x' | 'y' | null;
export function rLen(v: Vals, i: number, name: string, max: number = 200): Rat {
  const r = rNum(v.f[i], /[A-Za-z]$/.test(name) ? `${name} ` : name, { pos: true, max, noFrac: true });
  if (100 % r.d !== 0) throw new UserError(`${name} の小数は、小数第2位までにしてください`);
  return r;
}
export function rLenX(v: Vals, i: number, name: string, max: number = 200): Len {
  const s = nodesStr(v.f[i]);
  if (!s) return null;
  if (s === 'x' || s === 'y') return s;
  if (/[a-zπ]/.test(s)) throw new UserError(`${name} には、数か、x か y だけを入れてください`);
  return rLen(v, i, name, max);
}
/** 比の数（1〜12 の整数） */
export const rRat = (v: Vals, i: number, name: string, max: number = 12): number => rInt(v.f[i], /[A-Za-z]$/.test(name) ? `${name} ` : name, { min: 1, max });

export const fL = (name: string): FieldDef => ({ name, ops: '.', size: 's' });
export const fX = (name: string): FieldDef => ({ name, ops: '.', size: 's', keys: ['x', 'y'] });
export const fI = (name: string): FieldDef => ({ name, ops: '', size: 's' });
export const opt = (name: string, items: [string, string][]): OptDef => ({ name, items: items.map(([v, t]) => ({ v, t })) });
/** 求める x が1つだけの型で、x の場所をさがす */
export function oneX(vs: Len[], names: string[], need: string): number {
  if (vs.includes('y')) throw new UserError('この型で求められるのは x の1つだけです。y は使わないでください');
  const n = vs.filter((x) => x === 'x').length;
  if (n !== 1) throw new UserError(`求めたい長さの欄1つに x を入れて、ほかの欄（${need}）には数を入れてください`);
  const e = vs.indexOf(null);
  if (e >= 0) throw new UserError(`${names[e]} が空です。数を入れてください`);
  return vs.indexOf('x');
}
/** 長さの答えの、まちがいの候補。正の数で、答えが整数のときは、分数になるものを除く（考えなくても消せてしまうから） */
export const lenNg = (ok: Rat, list: readonly (readonly [Rat | null, string] | null | false)[], mk: (r: Rat) => string = cm, last?: readonly [Rat, string]): Ng[] => {
  const seen: Rat[] = [ok];
  const good = list.filter((x): x is readonly [Rat, string] => {
    if (!x || !x[0] || x[0].n <= 0 || seen.some((s) => qeq(s, x[0]!))) return false;
    seen.push(x[0]);
    return true;
  });
  const nice = good.filter(([r]) => (ok.d === 1 ? r.d === 1 : r.d <= 20) && qnum(r) < 6 * qnum(ok) + 10);
  /* どれも使えないときだけ、計算ちがいの値を1つ出す */
  if (!nice.length && last) nice.push(last);
  return (nice.length ? nice : good.slice(0, 2)).map(([r, w]): Ng => [mk(r), w]);
};
