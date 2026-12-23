/* この単元のどの型も使うもの：型ごとの部品（Sub）の形、数の読み書き、まちがいの選択肢。
 *
 * 色のきまり（図・式・文で、いつも同じ）
 *   問題で分かっている角 青 a（2つめは 紫 d）／ とちゅうで分かる角 緑 c ／ 求めるもの 赤 e ／ いま見ている弧・補助線 だいだい b
 * 等しい角には、同じ色を使う。「同じ色＝同じ大きさ」が、見ただけで分かるように。 */
import { Q, qadd, qdiv, qmul, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import type { Scene } from '../../figure/scene.ts';
import type { Ng } from '../../kit/build.ts';
import type { Tools } from '../../kit/rng.ts';
import type { Ask, Kind, KitSolution } from '../../kit/theme.ts';
import { rNum, type Vals } from '../../kit/vals.ts';
import { plain, type Pen } from '../../math/m.ts';
import { nMx, qnum } from '../../math/num.ts';

/** 1つの型（入力の型1つに、読む・図・解く、が1組） */
export interface Sub<T> {
  kind: Omit<Kind, 'preview'>;
  read: (v: Vals) => T;
  /** 問題の図。blank なら、数のかわりに ①② を書く（入力の画面で、どの欄がどこかが分かるように） */
  fig: (p: T, blank?: boolean) => Scene;
  text: (p: T) => string;
  ask: (p: T) => Ask;
  start: (p: T) => string;
  solve: (p: T) => KitSolution;
  make: (t: Tools, lv: number) => Vals;
}

export const G_CEN = '円周角と中心角',
  G_DIA = '直径と円周角',
  G_ARC = '弧と円周角',
  G_INV = '定理の逆・四角形',
  G_TAN = '接線',
  G_SIM = '円と相似（長さ）',
  G_PF = '証明',
  G_USE = '作図と利用';

/** 角の大きさ（記法） */
export const dg = (q: Rat | number): string => `${nMx(q, true)}°`;
export const cm = (q: Rat | number): string => `${nMx(q, true)}'cm'`;
/** ただの文字 */
export const tx = (q: Rat | number): string => plain(nMx(q, true));
export const mx = (q: Rat | number): string => nMx(q, true);
export const num = qnum;
export const sumQ = (...a: readonly Rat[]): Rat => a.reduce((s, x) => qadd(s, x), Q(0));
/** 180 − a − b … */
export const rest = (...a: readonly Rat[]): Rat => a.reduce((s, x) => qsub(s, x), Q(180));
export const half = (q: Rat): Rat => qdiv(q, Q(2));
export const twice = (q: Rat): Rat => qmul(q, Q(2));
export const col = (pen: Pen, s: string): string => `#${pen}{${s}}`;
export const M = (s: string): string => `$${s}$`;
export const CIRC = ['"①"', '"②"', '"③"', '"④"'];

/** 「∠A は、」。記号のあとだけ、空きを入れる */
export const ha = (name: string): string => `${name}${/[A-Za-z0-9]$/.test(name) ? ' ' : ''}は、`;
/** 角の大きさを1つ読む */
export function rAng(v: Vals, i: number, name: string, min: number, max: number, how: string = '図がつぶれて、見えなくなるため'): Rat {
  const q = rNum(v.f[i] ?? [], name, { noFrac: true });
  const n = qnum(q);
  if (n <= 0) throw new UserError(`${ha(name)}0° より大きい角にしてください`);
  if (n >= 360) throw new UserError(`${ha(name)}360° より小さい角にしてください`);
  if (n < min || n > max) throw new UserError(`${ha(name)}${min}° から ${max}° までにしてください（${how}）`);
  if (10 % q.d) throw new UserError(`${ha(name)}小数第1位までにしてください`);
  return q;
}
/** 長さを1つ読む */
export function rLen(v: Vals, i: number, name: string, max: number = 100): Rat {
  const q = rNum(v.f[i] ?? [], name, { noFrac: true });
  const n = qnum(q);
  if (n <= 0) throw new UserError(`${ha(name)}0 より大きい数にしてください`);
  if (n > max) throw new UserError(`${ha(name)}${max} cm までにしてください`);
  if (10 % q.d) throw new UserError(`${ha(name)}小数第1位までにしてください`);
  return q;
}
export const numField = (name: string, ops: string = '.'): Kind['f'][number] => ({ name, ops, size: 's' });
/** 5° きざみが多め、ときどき1° きざみの角 */
export const niceAng = (t: Tools, a: number, b: number): number => (t.chance(0.5) ? t.ri(Math.ceil(a / 5), Math.floor(b / 5)) * 5 : t.ri(a, b));
export const evenAng = (t: Tools, a: number, b: number): number => (t.chance(0.6) ? t.ri(Math.ceil(a / 10), Math.floor(b / 10)) * 10 : t.ri(Math.ceil(a / 2), Math.floor(b / 2)) * 2);

/** 値つきの、まちがいの選択肢。値が正解と同じになるもの・0 以下になるものは出さない */
export const ngv = (ok: Rat, list: readonly (false | null | readonly [expr: string, v: Rat, why: string])[]): Ng[] => {
  const seen = [num(ok)];
  const out: Ng[] = [];
  for (const x of list) {
    if (!x || num(x[1]) <= 0 || seen.some((s) => Math.abs(s - num(x[1])) < 1e-9)) continue;
    seen.push(num(x[1]));
    out.push([M(x[0]), x[2]]);
  }
  return out;
};
export const ngd = (ok: Rat, list: readonly (false | null | readonly [v: Rat, why: string])[]): Ng[] => ngv(ok, list.map((x) => x && ([dg(x[0]), x[0], x[1]] as const)));
export const ngl = (ok: Rat, list: readonly (false | null | readonly [v: Rat, why: string])[]): Ng[] => ngv(ok, list.map((x) => x && ([cm(x[0]), x[0], x[1]] as const)));

export { Q, qadd, qdiv, qmul, qsub, UserError };
export type { Rat, Pen };
