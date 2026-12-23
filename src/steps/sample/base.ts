/* 標本調査の単元で共通に使う形と、小さな道具。
 *   Word  1つの型（全数か標本か・割合から推定・印をつける…）の、入力・出題・読みとり・問題文・解き方のまとまり
 *   がい数・数の書き方・個数の読みとり */
import { Q, qdecPlaces, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { chooseVal } from '../../kit/value.ts';
import { choose, type Ng } from '../../kit/build.ts';
import type { Line } from '../../kit/line.ts';
import type { Tools } from '../../kit/rng.ts';
import type { Kind, KitSolution, Quiz } from '../../kit/theme.ts';
import { nodesStr, rInt, type Vals } from '../../kit/vals.ts';
import { fixed, nMx, nTxt, toQ } from '../../math/num.ts';
import type { Scene } from '../../figure/scene.ts';

export type Nodes = Vals['f'][number];

export interface Word<P> {
  kind: Kind;
  make: (t: Tools, lv: number) => Vals;
  read: (v: Vals) => P;
  /** タイトル（ただの文字） */
  text: (p: P) => string;
  ask: (p: P) => { text?: string; lines?: Line[] };
  start: (p: P) => string;
  solve: (p: P) => KitSolution;
}
/** 中の問題の形を忘れて、同じ形でならべられるようにする */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnyWord = Word<any>;

/* ---- 数 ---- */

export const num = (q: Rat): number => q.n / q.d;
/** 式の中の数。割り切れるものは小数で書く */
export const nd = (q: Rat | number): string => nMx(toQ(q), true);
/** ただの文字の数（タイトルや図の読み上げ文） */
export const td = (q: Rat | number): string => nTxt(toQ(q), true).replace(/-/g, '−');
/** 小数で、短く書けるか */
export const short = (q: Rat, k: number = 2): boolean => qdecPlaces(q) >= 0 && qdecPlaces(q) <= k;
/** 図の中の数。割り切れないものは、小数第1位までにする */
export const near = (q: Rat): string => (short(q, 2) ? td(q) : fixed(q, 1));
/** 図の中のことば（英字や記号がまじってもよいように、"" でくるむ） */
export const wd = (s: string): string => `"${s}"`;

/** 四捨五入して、s の倍数にする（s = 1, 10, 100） */
export const roundTo = (q: Rat, s: number): number => Math.floor((2 * q.n + q.d * s) / (2 * q.d * s)) * s;

/** 個数の欄を読む。1 以上の整数 */
export const rCount = (a: Nodes, name: string, max: number = 1e8): number => {
  /* 式を読む道具は 7けたまで。世帯や人の数は 8けたになることがある（1800万世帯など）ので、数字だけならここで読む */
  const s = nodesStr(a);
  return /^[1-9]\d{7,8}$/.test(s) && Number(s) <= max ? Number(s) : rInt(a, name, { min: 1, max });
};
/** 標本の中の、目あてのものの数。0 も読む（0 のときは、型ごとに説明する） */
export const rHit = (a: Nodes, name: string, n: number, all: string): number => {
  const k = rInt(a, name, { min: 0, max: 1e8 });
  if (k > n) throw new UserError(`${name}（${k}）が、${all}（${n}）より多くなっています。数を見直してください`);
  return k;
};
/** 標本は、母集団の一部。全部を取ったら全数調査になる */
export function checkPart(n: number, N: number, all: string, part: string): void {
  if (n > N) throw new UserError(`${part}（${n}）が、${all}（${N}）より多くなっています。数を見直してください`);
  if (n === N) throw new UserError(`${part}が、${all}と同じ数です。これは全部を調べる「全数調査」なので、推定はいりません。${part}を、${all}より小さくしてください`);
}

/* ---- 比 ---- */

/** 比例式の4つの数。x がどこかに1つ入る */
export type Four = readonly [Rat | 'x', Rat | 'x', Rat | 'x', Rat | 'x'];
export const fourMx = (p: Four): string => {
  const f = (v: Rat | 'x'): string => (v === 'x' ? 'x' : nd(v));
  return `${f(p[0])}:${f(p[1])}=${f(p[2])}:${f(p[3])}`;
};
export function rootOf(p: Four): number {
  const i = p.indexOf('x');
  const v = p.map((x) => (x === 'x' ? 1 : num(x)));
  const j = i ^ 1,
    c = i ^ 2,
    d = j ^ 2;
  return (v[j] * v[c]) / v[d];
}
/** 比例式をえらぶ問い。順をそろえて入れかえただけの、正しい比例式は、まちがいに入れない */
export function askProp(q: string, ok: Four, ng: readonly (readonly [Four, string] | null | false)[], good?: string): Quiz[] {
  const seen = [rootOf(ok)];
  const list: Ng[] = [];
  for (const n of ng) {
    if (!n) continue;
    const r = rootOf(n[0]);
    if (!Number.isFinite(r) || r === 0 || seen.some((s) => Math.abs(s - r) < 1e-9 * Math.max(1, s))) continue;
    seen.push(r);
    list.push([`$${fourMx(n[0])}$`, n[1]]);
  }
  return choose(q, `$${fourMx(ok)}$`, list, good);
}

/** 数をえらぶ問い。値が同じもの・0 以下・正解と同じものは除く */
export const askNum = (q: string, ok: number | Rat, u: string, ng: readonly (readonly [number | Rat | null, string] | null | false)[], good?: string): Quiz[] => {
  const w = (v: number | Rat): string => (u ? `$${nd(v)}$ ${u}` : `$${nd(v)}$`);
  const seen = new Set([nd(ok)]);
  const list: Ng[] = [];
  for (const n of ng) {
    if (!n || n[0] === null) continue;
    const v = toQ(n[0]);
    if (v.n < 0 || seen.has(nd(v))) continue;
    seen.add(nd(v));
    list.push([w(v), n[1]]);
  }
  return (u ? choose : chooseVal)(q, w(ok), list, good);
};

/** 解き方の1枚目の図（入力の画面で、打っている間に見せる） */
export const firstFig = (w: AnyWord, v: Vals): Scene | null => w.solve(w.read(v)).S[0].fig ?? null;
export const q1 = (n: number): Rat => Q(n);
