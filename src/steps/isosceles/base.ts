/* この単元のどの型も使うもの：型ごとの部品（Sub）の形、角の数の読み書き、色のきまり。
 *
 * 色のきまり（図・式・文で、いつも同じ）
 *   問題で分かっている角 青 a　／　とちゅうで分かる角 緑 c・紫 d　／　求める角 x 赤 e　／　等しい2つの辺・補助線 だいだい b
 * 等しい角には、同じ色を使う。「同じ色＝同じ大きさ」が、見ただけで分かるように。 */
import { Q, qadd, qdiv, qmul, qsub, type Rat } from '../../core/rational.ts';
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
  make: (t: Tools, lv: number) => Vals;
}

export const G_ISO = '二等辺三角形の角',
  G_MIX = '角の応用',
  G_RT = '直角三角形の合同',
  G_PF = '証明（二等辺・正三角形）',
  G_PR = '証明（直角三角形）',
  G_LOG = 'ことがら・逆・折り紙';

/** 角の大きさ（記法）。67.5° のような小数も、そのまま書く */
export const dg = (q: Rat | number): string => `${nMx(q, true)}°`;
/** 角の大きさ（ただの文字） */
export const dt = (q: Rat | number): string => plain(dg(q));
export const num = qnum;
export const sumQ = (...a: readonly Rat[]): Rat => a.reduce((s, x) => qadd(s, x), Q(0));
/** 180° − a − b … */
export const rest = (...a: readonly Rat[]): Rat => a.reduce((s, x) => qsub(s, x), Q(180));
export const half = (q: Rat): Rat => qdiv(q, Q(2));
export const twice = (q: Rat): Rat => qmul(q, Q(2));
export const col = (pen: Pen, s: string): string => `#${pen}{${s}}`;
/** 式を、文章の中に書く形にする */
export const M = (s: string): string => `$${s}$`;
export const X = '#e{∠x}';
export const GOT = '∠x の大きさが分かった';

/** 角の大きさを1つ読む。図がかける範囲（min〜max）の、小数第1位まで */
export function rAng(v: Vals, i: number, name: string, min: number, max: number, how: string = '図がつぶれて、見えなくなるため'): Rat {
  const q = rNum(v.f[i] ?? [], name, { noFrac: true });
  const n = qnum(q);
  if (n <= 0) throw new UserError(`${name.replace(/([A-Z])$/, '$1 ')}は、0° より大きい角にしてください`);
  if (n >= 180) throw new UserError(`${name.replace(/([A-Z])$/, '$1 ')}は、180° より小さい角にしてください`);
  if (n < min || n > max) throw new UserError(`${name.replace(/([A-Z])$/, '$1 ')}は、${min}° から ${max}° までにしてください（${how}）`);
  if (10 % q.d) throw new UserError(`${name.replace(/([A-Z])$/, '$1 ')}は、小数第1位までにしてください`);
  return q;
}
/** 長さを1つ読む（小数第1位まで） */
export function rLen(v: Vals, i: number, name: string, max: number = 100): Rat {
  const q = rNum(v.f[i] ?? [], name, { noFrac: true });
  const n = qnum(q);
  if (n <= 0) throw new UserError(`${name.replace(/([A-Z])$/, '$1 ')}は、0 cm より長くしてください`);
  if (n > max) throw new UserError(`${name.replace(/([A-Z])$/, '$1 ')}は、${max} cm までにしてください`);
  if (10 % q.d) throw new UserError(`${name.replace(/([A-Z])$/, '$1 ')}は、小数第1位までにしてください`);
  return q;
}
export const numField = (name: string): Kind['f'][number] => ({ name, ops: '.', size: 's' });
/** 5° きざみが多め、ときどき1° きざみの角 */
export const niceAng = (t: Tools, a: number, b: number): number => (t.chance(0.5) ? t.ri(Math.ceil(a / 5), Math.floor(b / 5)) * 5 : t.ri(a, b));
/** 2でわっても整数になる角 */
export const evenAng = (t: Tools, a: number, b: number): number => t.ri(Math.ceil(a / 2), Math.floor(b / 2)) * 2;

export type Ng = [string, string];
/** 式の値つきの、まちがいの選択肢。値が正解と同じになるもの（この問題の数だと、たまたま合ってしまうもの）は出さない */
export const ngv = (ok: Rat, list: readonly (readonly [expr: string, v: Rat, why: string])[]): Ng[] => list.filter((x) => num(x[1]) > 0 && Math.abs(num(x[1]) - num(ok)) > 1e-9).map(([e, , w]) => [M(e), w]);
/** 角の大きさをえらぶ問いの、まちがいの候補 */
export const ngd = (ok: Rat, list: readonly (readonly [v: Rat, why: string])[]): Ng[] => ngv(ok, list.map(([v, w]) => [dg(v), v, w] as const));
