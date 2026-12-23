/* この単元のどの型も使うもの：角の数の読み書き、型ごとの部品（Sub）の形、色のきまり。
 *
 * 色のきまり（図・式・文で、いつも同じ）
 *   わかっている角：1つめ 青 a、2つめ 緑 c、3つめ 紫 d、4つめ 灰 g
 *   求める角 x：赤 e　／　とちゅうで出てくる角・補助線：だいだい b
 * 角を写しても、色は変えない。「同じ色＝同じ大きさ」が、見ただけで分かるように。 */
import { Q, qadd, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import type { Scene } from '../../figure/scene.ts';
import type { Tools } from '../../kit/rng.ts';
import type { Ask, Kind, KitSolution } from '../../kit/theme.ts';
import { rNum, type Vals } from '../../kit/vals.ts';
import { plain, type Pen } from '../../math/m.ts';
import { nMx, qnum } from '../../math/num.ts';

/** 1つの型（入力の型1つに、読む・図・解く、が1組） */
export interface Sub<T> {
  kind: Omit<Kind, 'preview'>;
  read: (v: Vals) => T;
  /** 問題の図。blank なら、角の大きさのかわりに ①② を書く（入力の画面で、どの欄がどの角かが分かるように） */
  fig: (p: T, blank?: boolean) => Scene;
  text: (p: T) => string;
  ask: (p: T) => Ask;
  start: (p: T) => string;
  solve: (p: T) => KitSolution;
  /** 出題。lv はレベル（同じ型でも、レベルでむずかしさを変える） */
  make: (t: Tools, lv: number) => Vals;
}

/** 角の大きさ（記法）。67.5° のような小数も、そのまま書く */
export const dg = (q: Rat | number): string => `${nMx(q, true)}°`;
/** 角の大きさ（ただの文字） */
export const dt = (q: Rat | number): string => plain(dg(q));
export const num = qnum;
export const Q180: Rat = Q(180);
export const Q90: Rat = Q(90);
export const sumQ = (...a: readonly Rat[]): Rat => a.reduce((s, x) => qadd(s, x), Q(0));
/** 180° − a − b … */
export const rest = (...a: readonly Rat[]): Rat => a.reduce((s, x) => qsub(s, x), Q180);
/** 色をつける */
export const col = (pen: Pen, s: string): string => `#${pen}{${s}}`;
/** わかっている角の色。1つめ 青、2つめ 緑、3つめ 紫、4つめ 灰 */
export const GIVEN: readonly Pen[] = ['a', 'c', 'd', 'g'];
export const X = '#e{∠x}';
export const MARK = ['①', '②', '③', '④'] as const;

/** 角の大きさを1つ読む。図がかける範囲（min〜max）の、小数第1位まで */
export function rAng(v: Vals, i: number, name: string, min: number = 10, max: number = 170): Rat {
  const q = rNum(v.f[i] ?? [], name, { noFrac: true });
  const n = qnum(q);
  if (n <= 0) throw new UserError(`${name}は、0° より大きい角にしてください`);
  if (n >= 180) throw new UserError(`${name}は、180° より小さい角にしてください`);
  if (n < min || n > max) throw new UserError(`${name}は、${min}° から ${max}° までにしてください（図がつぶれて、見えなくなるため）`);
  if (10 % q.d) throw new UserError(`${name}は、小数第1位までにしてください`);
  return q;
}
/** 角の欄。整数と小数を打てる */
export const angField = (name: string): Kind['f'][number] => ({ name, ops: '.', size: 's' });

/** 式を、文章の中に書く形にする */
export const M = (s: string): string => `$${s}$`;
/** 5° きざみが多め、ときどき1° きざみの角 */
export const niceAng = (t: Tools, a: number, b: number): number => (t.chance(0.55) ? t.ri(Math.ceil(a / 5), Math.floor(b / 5)) * 5 : t.ri(a, b));
