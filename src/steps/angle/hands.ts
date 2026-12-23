/* いくつかの型で使う、同じ手：「180° からひく」計算、外角のきまり、一直線の印など。言葉と動きを、どの型でもそろえる。 */
import { Q, qadd, qsub, type Rat } from '../../core/rational.ts';
import type { AngSpec, Shown } from '../../figure/anglefig.ts';
import type { P2 } from '../../figure/scene.ts';
import { choose, quiz, type Builder } from '../../kit/build.ts';
import { eq } from '../../kit/line.ts';
import type { Quiz, Why } from '../../kit/theme.ts';
import { M, dg, num, sumQ } from './base.ts';

export const hot = (a: AngSpec): AngSpec => ({ ...a, hot: true });
export const dim = (a: AngSpec, o: number = 0.3): AngSpec => ({ ...a, o });
/** 一直線（180°）の印。dir は、右はしの向き */
export const flat = (id: string, o: P2, dir: number, r: number = 60): AngSpec => ({ id, w: { o, a0: dir, a1: dir + 180 }, v: '180°', pen: 'b', r, span: true });

/** 1つの角を、いくつかの部分に分けて見せるとき：部分は小さめの弧、全体は大きめの弧にして、部分の数字を2つの弧の間に入れる */
export const PART = { r: 24 } as const;
/** 全体の弧の大きさ。せまい部分があるほど、数字が入る所が頂点から遠くなるので、大きくする。max は、辺の長さなどの上限 */
export const spanR = (parts: readonly number[], max: number = 100): number => Math.min(max, 100, Math.max(62, 9.5 / Math.tan((Math.min(...parts) / 2) * (Math.PI / 180)) + 20));

export type Ng = [string, string] | null | false | undefined;
export interface Part {
  /** 式の中の書き方（色つき） */
  s: string;
  q: Rat;
}
export interface MinusOpt {
  /** 求める角（色つき） */
  lhs: string;
  /** もとになる角。省くと 180° */
  from?: Part;
  parts: readonly Part[];
  label?: string;
  goal: string;
  desc: string;
  /** 答えの問い。省くと「∠x の大きさは？」 */
  q?: string;
  ng?: readonly Ng[];
  why?: Why;
  /** 式を書くときの図・答えが出たときの図 */
  first?: Shown | Record<string, never>;
  end?: Shown | Record<string, never>;
}
const S180: Part = { s: '180°', q: Q(180) };

/** 「もとの角 − 分かっている角」のまとまり。2つ以上ひくときは、先にたしてからひく */
export function minus(b: Builder, o: MinusOpt): Rat {
  const from = o.from ?? S180,
    sum = sumQ(...o.parts.map((p) => p.q)),
    r = qsub(from.q, sum),
    many = o.parts.length > 1;
  const label = o.label ?? `${num(from.q)}° からひく`;
  const bare = o.lhs.replace(/#[a-k]\{(.*)\}/, '$1');
  b.group({
    label,
    goal: o.goal,
    desc: o.desc,
    quiz: choose(o.q ?? `$${bare}$ の大きさは？`, M(dg(r)), [
      ...(o.ng ?? []),
      many && [M(dg(qsub(from.q, o.parts[0].q))), `$${dg(o.parts[1].q)}$ も、ひくのをわすれずに`],
      many && [M(dg(sum)), `それは、分かっている角の和。$${dg(from.q)}$ からの残りを考えよう`],
      [M(dg(qsub(r, Q(10)))), 'くり下がりに気をつけて、もう一度計算してみよう'],
      [M(dg(qadd(r, Q(10)))), 'ひき算を、もう一度ていねいにしてみよう'],
    ]),
  });
  const ps = o.parts.map((p) => p.s).join('+');
  b.step(eq(o.lhs, `${from.s}-${many ? `(${ps})` : ps}`), { label: many ? 'ひき算の式にする' : label, desc: o.desc, ...(o.first ?? {}), ...(o.why ? { why: o.why } : {}) });
  if (many) b.step(eq(o.lhs, `${from.s}-${dg(sum)}`), { label: 'かっこの中をたす', desc: M(`${ps}=${dg(sum)}`) });
  b.step(eq(o.lhs, dg(r)), { label: '計算する', desc: `${M(`${from.s}-${dg(sum)}=${dg(r)}`)} だから、${M(`${o.lhs}=${dg(r)}`)}`, ...(o.end ?? {}) });
  return r;
}

/** まちがいの選択肢をならべる。3つめが true のものは出さない（この問題の数では、たまたま正しくなってしまうもの）。使うのは、はじめの3つまで */
export const wrongs = (...list: readonly (readonly [a: string, why: string, same?: boolean])[]): [string, string][] =>
  list
    .filter((x) => !x[2])
    .slice(0, 3)
    .map(([a, w]) => [a, w]);

/** 内角の和の問い */
export const quizSum = (): Quiz =>
  quiz('どんな三角形でも成り立つ、3つの内角の関係は？', 'たすと $180°$', [
    ['たすと $360°$', '$360°$ は、四角形の4つの角の和だよ。三角形の3つの角を、1か所に集めた形を思い出そう'],
    ['どれも $60°$', 'それは、正三角形のときだけ。形がちがえば、角もちがうよ'],
    ['いちばん大きい角は、ほかの2つの和', 'それは、直角三角形のときだけ。どんな三角形でもいえることを使おう'],
  ]);
/** 外角とは、どの角のことかの問い（∠C の外角） */
export const quizOuter = (): Quiz =>
  quiz('$∠C$ の**外角**は、どの角のこと？', '辺をのばした線と、となりの辺の間の角', [
    ['$360°$ から $∠C$ をひいた角', '1まわりの残りではないよ。辺を1本だけ、$C$ の先へまっすぐのばしてみよう'],
    ['$C$ にできる外角2つを、たした角', 'のばし方が2通りだから、外角も2つできる。でも、「外角」と言うときは、その**1つ分**だよ'],
    ['$∠C$ と向かいあう角（対頂角）', '対頂角は、辺を**2本とも**のばすとできる角。外角は、1本だけのばした角だよ'],
  ]);
/** 外角の問い。a・b がとなり合わない内角、c がとなりの内角。
 *  v は a・b の大きさ。数が決まっている問題では、かならず渡す（大きさが、たまたま正解と同じになるまちがいを、選択肢に出さないため）。
 *  after は、quizOuter のすぐあとに出すとき（同じまちがいを2回ならべない） */
export function quizExt(e: string, a: string, b: string, c: string, o: { v?: readonly [Rat, Rat]; after?: boolean } = {}): Quiz {
  const p = o.v ? num(o.v[0]) : NaN,
    q = o.v ? num(o.v[1]) : NaN,
    r = 180 - p - q;
  /* 大きさが分からない（v が無い）ときは NaN なので、いつも「ちがう」になる */
  const same = (x: number, y: number): boolean => Math.abs(x - y) < 0.01;
  const other = (s: string, k: number): [string, string, boolean] => [`$180°$ から ${s} をひいた角`, `それは、${s} の外角の大きさ。頂点がちがうよ`, same(k, r)];
  return quiz(
    `${e} と等しいのは？`,
    `${a} と ${b} の和`,
    wrongs(
      [`$360°$ から ${c} をひいた角`, '外角は、1まわりの残りではないよ。**辺をのばした線**と、となりの辺の間の角だよ', o.after],
      [`${a} と ${c} の和`, '外角のすぐ**となり**にある内角は、使わないよ。はなれている2つの内角を見よう', same(q, r)],
      [`${c} と等しい`, 'すぐとなりの内角とは、たすと $180°$（一直線）の関係だよ', same(r, 90)],
      other(a, p),
      other(b, q),
    ),
  );
}
