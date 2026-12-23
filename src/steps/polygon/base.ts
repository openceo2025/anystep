/* この単元のどの型も使うもの：多角形の名前、角の数の読み書き、型ごとの部品（Sub）の形、色のきまり、よく使う手。
 *
 * 色のきまり（図・式・文で、いつも同じ）
 *   三角形に分けたとき・いくつかの角：1つめ 青 a、2つめ 緑 c、3つめ 紫 d、4つめ だいだい b、のくり返し
 *   求める角 x・気をつける角：赤 e */
import { Q, qadd, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import type { Shown } from '../../figure/anglefig.ts';
import type { Scene } from '../../figure/scene.ts';
import type { Builder } from '../../kit/build.ts';
import { eq } from '../../kit/line.ts';
import type { Tools } from '../../kit/rng.ts';
import type { Ask, Kind, KitSolution, Why } from '../../kit/theme.ts';
import { chooseVal } from '../../kit/value.ts';
import { rInt, rNum, type Vals } from '../../kit/vals.ts';
import { plain, type Pen } from '../../math/m.ts';
import { nMx, qnum } from '../../math/num.ts';

/** 1つの型（入力の型1つに、読む・図・解く、が1組） */
export interface Sub<T> {
  kind: Omit<Kind, 'preview'>;
  read: (v: Vals) => T;
  /** 問題の図 */
  fig: (p: T) => Scene;
  text: (p: T) => string;
  ask: (p: T) => Ask;
  start: (p: T) => string;
  solve: (p: T) => KitSolution;
  /** 出題。lv はレベル（同じ型でも、レベルでむずかしさを変える） */
  make: (t: Tools, lv: number) => Vals;
}

export const num = qnum;
/** 角の大きさ（記法）。108° や 67.5° */
export const dg = (q: Rat | number): string => {
  const s = nMx(q, true);
  /* 360÷7 のように割り切れない角は、分数のまま書く。° が分母だけにつかないように、かっこに入れる */
  return s.includes('/') ? `(${s})°` : `${s}°`;
};
/** 角の大きさ（ただの文字） */
export const dt = (q: Rat | number): string => plain(dg(q));
/** 式を、文章の中に書く形にする */
export const M = (s: string): string => `$${s}$`;
export const col = (pen: Pen, s: string): string => `#${pen}{${s}}`;
export const X = '#e{∠x}';
/** 三角形や角の色。となりどうしがちがう色になるように、4色をくり返す */
export const CYC: readonly Pen[] = ['a', 'c', 'd', 'b'];
/** 輪になってならぶ n 個の、i 番めの色。最後と最初が同じ色にならないようにする */
export const ringPen = (i: number, n: number): Pen => (n % 4 === 1 && i === n - 1 ? 'c' : CYC[i % 4]);
export const sumQ = (...a: readonly Rat[]): Rat => a.reduce((s, x) => qadd(s, x), Q(0));

/* ---- 名前 ---- */

/** 3つ・12個（「12つ」とは言わないので、10 からは「個」にする） */
export const tu = (n: number): string => (n < 10 && Number.isInteger(n) ? `${n}つ` : `${n}個`);
/** 式の中に書くとき */
export const tuM = (n: number): string => tu(n).replace(/(つ|個)$/, '"$1"');

const KAN = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
/** 3〜100 の漢数字 */
export function kanji(n: number): string {
  if (n === 100) return '百';
  const t = Math.floor(n / 10),
    o = n % 10;
  return (t > 1 ? KAN[t] : '') + (t ? '十' : '') + KAN[o];
}
/** 五角形・十二角形 */
export const gon = (n: number): string => (n <= 100 ? `${kanji(n)}角形` : `${n}角形`);
/** 正三角形・正方形・正五角形 */
export const reg = (n: number): string => (n === 4 ? '正方形' : `正${gon(n)}`);

/** 内角の和（度） */
export const inSum = (n: number): number => 180 * (n - 2);
/** 正 n 角形の1つの外角・内角 */
export const outOf = (n: number): Rat => Q(360, n);
export const inOf = (n: number): Rat => qsub(Q(180), Q(360, n));

/* ---- 読む ---- */

/** 何角形の「何」を読む */
export function rGon(v: Vals, i: number, name: string, max: number = 100, over?: string): number {
  const n = rInt(v.f[i] ?? [], name);
  if (n < 3) throw new UserError(`${name}は、3 以上の整数にしてください（いちばん少ない角の数は、三角形の 3 です）`);
  if (n > max) throw new UserError(over ?? `${name}は、${max} までにしてください`);
  return n;
}
/** 角の大きさを1つ読む（小数第1位まで） */
export function rAng(v: Vals, i: number, name: string, min: number, max: number, why: string = '図がつぶれて、見えなくなるため'): Rat {
  const q = rNum(v.f[i] ?? [], name, { noFrac: true });
  checkAng(q, name);
  const n = num(q);
  if (n < min || n > max) throw new UserError(`${name}は、${min}° から ${max}° までにしてください（${why}）`);
  return q;
}
/** 0°〜180° の角か */
export function checkAng(q: Rat, name: string, more = '（へこみのない多角形だけを考えます）'): void {
  if (num(q) <= 0) throw new UserError(`${name}は、0° より大きい角にしてください`);
  if (num(q) >= 180) throw new UserError(`${name}は、180° より小さい角にしてください${more}`);
  if (10 % q.d) throw new UserError(`${name}は、小数第1位までにしてください`);
}
export const gonField = (name: string): Kind['f'][number] => ({ name, ops: '', size: 's' });
export const angField = (name: string): Kind['f'][number] => ({ name, ops: '.', size: 's' });

/* ---- 手 ---- */

export type Ng = [string, string] | null | false | undefined;
type Fig = Shown | Record<string, never>;
export interface Part {
  s: string;
  q: Rat;
}
export interface MinusOpt {
  /** 求めるもの（色つき） */
  lhs: string;
  from: Part;
  parts: readonly Part[];
  label?: string;
  goal: string;
  desc: string;
  /** 答えの問い */
  q?: string;
  ng?: readonly Ng[];
  why?: Why;
  first?: Fig;
  end?: Fig;
}
/** 「全体 − 分かっている角」のまとまり。2つ以上ひくときは、先にたしてからひく */
export function minus(b: Builder, o: MinusOpt): Rat {
  const sum = sumQ(...o.parts.map((p) => p.q)),
    r = qsub(o.from.q, sum),
    many = o.parts.length > 1;
  const label = o.label ?? `${dt(o.from.q)} からひく`;
  const last = o.parts[o.parts.length - 1];
  b.group({
    label,
    goal: o.goal,
    desc: o.desc,
    quiz: chooseVal(o.q ?? '$∠x$ の大きさは？', M(dg(r)), [
      ...(o.ng ?? []),
      many && [M(dg(qadd(r, last.q))), `${M(last.s)} も、ひくのをわすれずに`],
      many && num(sum) < 180 && [M(dg(sum)), `それは、分かっている角の和。${M(dg(o.from.q))} からの残りを考えよう`],
      num(r) > 10 && [M(dg(qsub(r, Q(10)))), 'ひいた数は、合っているかな？ もう一度たしかめよう'],
      num(r) < 170 && [M(dg(qadd(r, Q(10)))), 'ひき算を、もう一度ていねいにしてみよう'],
    ]),
  });
  const ps = o.parts.map((p) => p.s).join('+');
  b.step(eq(o.lhs, `${o.from.s}-${many ? `(${ps})` : ps}`), { label: many ? 'ひき算の式にする' : label, desc: o.desc, ...(o.first ?? {}), ...(o.why ? { why: o.why } : {}) });
  if (many) b.step(eq(o.lhs, `${o.from.s}-${dg(sum)}`), { label: 'かっこの中をたす', desc: `分かっている角を、先にたす。和は ${M(dg(sum))}` });
  b.step(eq(o.lhs, dg(r)), { label: '計算する', desc: `${M(`${o.from.s}-${dg(sum)}=${dg(r)}`)} だから、${M(`${o.lhs}=${dg(r)}`)}`, ...(o.end ?? {}) });
  return r;
}
/** 式と文を作るときに、ほかのファイルからも使う */
export { nMx, Q, qadd, qsub };
