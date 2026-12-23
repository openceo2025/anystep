/* 連立方程式の単元の、入力の型1つ分の形（Sub）と、欄の読み方。画面には依存しない。
 *
 * 型ごとの中身は、同じフォルダの sys.ts（連立方程式を解く）・sols.ts（解をさがす・確かめる）・forms.ts（A＝B＝C・比・分母に文字）・
 * coefs.ts（係数を求める）にある。theme.ts は、それをならべて1つの単元にまとめるだけ。 */
import { qadd, qdiv, qmul, qsub, type Rat } from '../../core/rational.ts';
import { UserError, type EdNode } from '../../core/step.ts';
import { sceneProblems } from '../../figure/scene.ts';
import { MAX_EM, MAX_ROWS } from '../../kit/lint.ts';
import { lineMinWidth } from '../../kit/line.ts';
import { Simul, type SimulOpt } from '../../kit/simul.ts';
import type { Ask, FieldDef, FnKey, Kind, KitSolution } from '../../kit/theme.ts';
import { nodesStr, rSides, type Vals } from '../../kit/vals.ts';
import { mx, plain } from '../../math/m.ts';

/** 入力の型1つ分 */
export interface Sub<P> {
  kind: Kind;
  read(v: Vals): P;
  /** タイトルと共有の文（ただの文字） */
  text(p: P): string;
  ask(p: P): Ask;
  /** 「いまの目的」のはじめの文 */
  start(p: P): string;
  solve(p: P): KitSolution;
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnySub = Sub<any>;

/* ---- 入力の欄 ---- */

export const KEYS: FnKey[] = ['x', 'y', '=', 'frac', 'paren'];
export const KEYS_AB: FnKey[] = ['x', 'y', 'a', 'b', '=', 'paren'];
/** 式を入れる欄 */
export const eqField = (name: string, keys: FnKey[] = KEYS): FieldDef => ({ name, keys, size: 'full' });
export const numField = (name: string): FieldDef => ({ name, keys: ['frac'], ops: '-.', size: 's' });

/* 分母が大きい・数が大きい入力は、途中の式が画面に入らなくなる。使う数の大きさを、はじめにしぼる */
const BIG = 5000;

/** 「左辺＝右辺」の欄を、記法の文字列にする */
export function eqOf(a: readonly EdNode[], name: string): string {
  if (!a.length) throw new UserError(`${name}が空です`);
  const [l, r] = rSides(a, name);
  return `${nodesStr(l)}=${nodesStr(r)}`;
}
/** 2つの欄 → 連立方程式 */
export function readPair(v: Vals, i: number = 0, o: SimulOpt = {}): Simul {
  const tags = o.tags ?? ['①', '②'];
  const S = new Simul(eqOf(v.f[i], `${tags[0]}の式`), eqOf(v.f[i + 1], `${tags[1]}の式`), o);
  S.std.forEach((e, n) => e.forEach((q) => small(q, `${tags[n]}の式`)));
  return S;
}
export function small(q: Rat, name: string): void {
  if (Math.abs(q.n / q.d) > BIG || q.d > 200) throw new UserError(`${name}の数が大きすぎます。もう少し小さい数にしてください`);
}
/** 途中の式や図が画面に入らないときは、解かずに知らせる（どの型も、読んだあとで通す） */
export function fits(sol: KitSolution): void {
  const wide = sol.S.some((s) => s.lines.some((l) => lineMinWidth(l) > MAX_EM) || (s.why?.blocks ?? []).some((b) => 'lines' in b && (Array.isArray(b.lines) ? b.lines : [b.lines]).some((l) => lineMinWidth(l) > MAX_EM)));
  const out = sol.S.some((s) => s.fig && sceneProblems(s.fig).some((p) => p.includes('わくの外')));
  if (wide || out) throw new UserError('数が大きくて、途中の式が画面に入りません。もう少し小さい数や、短い式にしてください');
  if (sol.S.filter((s) => !s.mid).length > MAX_ROWS) throw new UserError('途中の式が長くなりすぎます。もう少し短い式にしてください');
}

/* ---- 小さな道具 ---- */

/** 文の中の式 $…$ は、画面では1つの箱になる。箱のすぐ後ろでは行が変わってよいことになっているので、「、」や「。」が行の頭に来ることがある。
 *  すぐ後ろの句読点と、すぐ前の開きかっこを、箱の中へ入れて、いっしょに動くようにする */
const tie = (s: string): string =>
  s.replace(/([（「]?)\$([^$]+)\$([、。」）]*)/g, (all, a: string, x: string, b: string) => (a || b ? `$${a && `"${a}"`}${x}${b && `"${b}"`}$` : all));
/* 図と式の中身には、文が無い */
const SKIP = new Set(['hint', 'fig', 'tween', 'lines', 'play', 'scene', 'preview', 'ex', 'f', 'o']);
/** 中にある文を、ぜんぶ tie に通す（もとの物は変えない） */
export function tied<T>(x: T): T {
  if (typeof x === 'string') return (x.includes('$') ? tie(x) : x) as T;
  /* まとめの「動かして確かめる図」の文は、値といっしょに変わる関数 */
  if (typeof x === 'function') return ((...a: unknown[]) => tied(x(...a))) as T;
  if (Array.isArray(x)) return x.map(tied) as T;
  if (!x || typeof x !== 'object') return x;
  return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, SKIP.has(k) ? v : tied(v)])) as T;
}

/** 記法 → ただの文字（タイトルに使う） */
export const pt = (s: string): string => plain(mx(s)).replace(/\s*([=＝])\s*/g, '＝').replace(/\s+/g, '');
export const TAGS = ['①', '②', '③', '④'] as const;
/** a・b・c（ax+by=c）を、いちばん小さい整数の比にそろえる。はじめの 0 でない係数を正にする */
export function tidy(s: readonly [Rat, Rat, Rat]): [Rat, Rat, Rat] {
  const m = s.reduce((k, q) => (k * q.d) / gcdN(k, q.d), 1);
  const ns = s.map((q) => (q.n * m) / q.d);
  const g = ns.reduce((k, n) => gcdN(k, Math.abs(n)), 0) || 1;
  const sg = (ns[0] || ns[1]) < 0 ? -1 : 1;
  return ns.map((n) => ({ n: (n / g) * sg || 0, d: 1 })) as [Rat, Rat, Rat];
}
export const gcdN = (a: number, b: number): number => (b ? gcdN(b, a % b) : Math.abs(a));
/** a・x＋b・y */
export const at2 = (s: readonly [Rat, Rat, Rat], x: Rat, y: Rat): Rat => qadd(qmul(s[0], x), qmul(s[1], y));
/** ax+by=c で、x の値から y の値を出す */
export const yOf = (s: readonly [Rat, Rat, Rat], x: Rat): Rat => qdiv(qsub(s[2], qmul(s[0], x)), s[1]);
export const isInt = (q: Rat): boolean => q.d === 1;
export const num = (q: Rat): number => q.n / q.d;
