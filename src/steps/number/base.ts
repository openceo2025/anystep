/* この単元のどの型も使うもの：数の読み書き、問いの作り方、型ごとの部品（Sub）の形、色のきまり。
 *
 * 色のきまり（図・式・文で、いつも同じ）
 *   正の数・＋の向き：青 a ／ 負の数・−の向き：赤 e ／ 0：黒
 *   求めるもの・答え・絶対値：緑 c ／ 基準：だいだい b ／ とちゅうの動き：紫 d */
import { Q, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { choose as choose0 } from '../../kit/build.ts';
import type { Tools } from '../../kit/rng.ts';
import type { Ask, Kind, KitSolution, Quiz } from '../../kit/theme.ts';
import { evalQ, nodesOf, nodesStr, rExpr, rNum, type NumOpt, type Vals } from '../../kit/vals.ts';
import { plain, type Pen } from '../../math/m.ts';
import { nMx, qnum, sMx } from '../../math/num.ts';

/** 欄の中身（打ったもの） */
export type Field = Vals['f'][number];

/** 1つの型（入力の型1つに、読む・問題文・解く・出題、が1組） */
export interface Sub<T> {
  kind: Omit<Kind, 'preview'>;
  read: (v: Vals) => T;
  text: (p: T) => string;
  ask: (p: T) => Ask;
  start: (p: T) => string;
  solve: (p: T) => KitSolution;
  /** 出題。lv はレベル（同じ型でも、レベルでむずかしさを変える） */
  make: (t: Tools, lv: number) => Vals;
}

/* ---- 数 ---- */

/** 1つの数。s は打ったとおりの書き方（小数は小数、分数は分数のまま見せる） */
export interface Num {
  q: Rat;
  v: number;
  s: string;
}
const bare = (s: string): string => (/^\(.*\)$/.test(s) ? bare(s.slice(1, -1)) : s);
/** 数 → Num */
export function numOf(x: Rat | number): Num {
  const q = typeof x === 'number' ? Q(Math.round(x * 1000), 1000) : x;
  return { q, v: qnum(q), s: nMx(q, true) };
}

export function rN(a: Field, name: string, o: NumOpt = {}, plus: boolean = false): Num {
  const q = rNum(a, name, o);
  /* 「+5」と打たれたとき、符号は解き方のほうでつけるので、ここではとる（残すと「++5」になる）。
     数の列（plus）では、「+6」のように、打ったとおりに見せる */
  const raw = plus ? bare(nodesStr(a)) : bare(nodesStr(a)).replace(/^\+/, '');
  /* 「3÷2」のように打たれたときなどは、数の形に直して見せる */
  const s = /^[+-]?(\d+(\.\d+)?|\[-?\d+\/\d+\])$/.test(raw) ? raw : nMx(q, true);
  return { q, v: qnum(q), s: q.n === 0 ? '0' : s };
}
/** 「,」で区切った数の列 */
export function rNs(a: Field, name: string, o: NumOpt & { least?: number; most?: number } = {}): Num[] {
  if (!a.length) throw new UserError(`${name}が空です`);
  const parts: Field[] = [[]];
  for (const n of a) {
    if (n.t === 'c' && n.v === ',') parts.push([]);
    else parts[parts.length - 1].push(n);
  }
  if (parts.length > 1 && !parts[parts.length - 1].length) parts.pop();
  if (parts.some((p) => !p.length)) throw new UserError(`${name}の「,」が続いています`);
  if (o.least && parts.length < o.least) throw new UserError(`${name}は、${o.least}個以上入れてください（「,」で区切ります）`);
  if (o.most && parts.length > o.most) throw new UserError(`${name}は、${o.most}個までにしてください`);
  return parts.map((p, i) => rN(p, `${name}の${i + 1}つめ`, o, true));
}
/** 図に入れられる細かさの数だけを通す */
export function fine(ns: readonly Num[], name: string, d: number = 100): void {
  if (ns.some((n) => n.q.d > d)) throw new UserError(`${name}は、もう少しおおまかな数にしてください（小数第2位まで、分母は ${d} まで）`);
}

export const r6 = (v: number): number => Math.round(v * 1e6) / 1e6;
/** 小数で書ける数は小数で、そうでなければ分数で */
export const dMx = (v: Rat | number): string => nMx(typeof v === 'number' ? r6(v) : v, true);
/** 符号をかならずつけた数 */
export const sg = (v: Rat | number): string => sMx(typeof v === 'number' ? r6(v) : v, true);
/** 符号の色 */
export const penOf = (v: number): Pen => (v < 0 ? 'e' : v > 0 ? 'a' : 'k');
export const col = (p: Pen, s: string): string => `#${p}{${s}}`;
/** 符号の色をつけた数 */
export const cN = (v: number, s: string): string => (v === 0 ? s : col(penOf(v), s));
/** 符号をとった書き方（絶対値） */
export const abS = (s: string): string => s.replace(/^[+-]/, '').replace('[-', '[');
/** 式を、文章の中に書く形にする */
export const M = (s: string): string => `$${s}$`;
/** 「3、−5、0」（文章の中に） */
export const listT = (ss: readonly string[]): string => ss.map(M).join('、');
/** ただの文字にした数（タイトル用） */
export const T = (s: string): string => plain(s);
export const clip = (s: string, n: number = 45): string => ([...s].length > n ? `${[...s].slice(0, n - 1).join('')}…` : s);

/* ---- 問い ---- */

/** 選択肢が数や式だけなら、その値。ことばがまじっていれば null */
function valueOf(s: string): number | null {
  const m = /^\$([^$]+)\$$/.exec(s.trim());
  if (!m) return null;
  try {
    const bareS = m[1].replace(/#[a-g]\{([^{}]*)\}/g, '$1');
    return qnum(evalQ(rExpr(nodesOf(bareS), '式')));
  } catch {
    return null;
  }
}
/** やってみるの問い（kit の choose と同じ使い方）。
 *  べつの考え方で出した数が、たまたま正解と同じ値になることがある。値が同じ選択肢は、まちがいとして出さない */
export const choose = (q: string, ok: string, ng: Parameters<typeof choose0>[2], good?: string): Quiz[] => {
  const v = valueOf(ok);
  return choose0(q, ok, ng, good, (a) => {
    const x = valueOf(a);
    return v !== null && x !== null && Math.abs(x - v) < 1e-9;
  });
};

/** 同じ型の中で、よく出る形を多めにえらぶ */
export function weigh<X>(t: Tools, list: readonly (readonly [number, X])[]): X {
  let r = t.rng() * list.reduce((s, x) => s + x[0], 0);
  for (const [w, x] of list) if ((r -= w) < 0) return x;
  return list[list.length - 1][1];
}
/** 数のならび → 入力の欄の文字列 */
export const csv = (vs: readonly (string | number)[]): string => vs.map((v) => (typeof v === 'number' ? dMx(v) : v)).join(',');

/** 単位の書き方（式の中） */
export const UNIT: Record<string, string> = { yen: '円', m: "'m'", cm: "'cm'", kg: "'kg'", g: "'g'", ten: '点', nin: '人', min: '分', hi: '日', deg: '"℃"', satsu: '冊', kai: '回', page: 'ページ', no: '' };
/** 単位の書き方（文の中・ただの文字） */
export const UT: Record<string, string> = { yen: '円', m: ' m', cm: ' cm', kg: ' kg', g: ' g', ten: '点', nin: '人', min: '分', hi: '日', deg: '℃', satsu: '冊', kai: '回', page: 'ページ', no: '' };
