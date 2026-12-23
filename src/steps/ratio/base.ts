/* 比例式の単元で共通に使う形と、小さな道具。
 *   Word  1つの型（比例式を解く・地図・分ける…）の、入力・出題・読みとり・問題文・解き方のまとまり
 *   Lin   比の1つの数。3 も x+2 も、a×x+b の形でもつ
 *   Prop  比例式 p0:p1 = p2:p3 */
import { Q, Q0, Q1, gcd, lcm, qadd, qdecPlaces, qdiv, qeq, qmul, qneg, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { choose, type Ng } from '../../kit/build.ts';
import type { Line } from '../../kit/line.ts';
import type { Tools } from '../../kit/rng.ts';
import type { Kind, KitSolution, Quiz } from '../../kit/theme.ts';
import { nodesStr, rNum, rPoly, type Vals } from '../../kit/vals.ts';
import type { Pen } from '../../math/m.ts';
import { coefMx, nMx, nTxt, toQ } from '../../math/num.ts';
import { coefOf, pMxs, pvars } from '../../math/poly.ts';
import type { Scene } from '../../figure/scene.ts';

/** 入力の欄の中身 */
export type Nodes = Vals['f'][number];

export interface Word<P> {
  kind: Kind;
  make: (t: Tools) => Vals;
  read: (v: Vals) => P;
  /** タイトル（ただの文字） */
  text: (p: P) => string;
  /** 問題文（rich）。式だけの問題は lines */
  ask: (p: P) => { text?: string; lines?: Line[] };
  start: (p: P) => string;
  solve: (p: P) => KitSolution;
  /** 打っている間に、図（解き方の1枚目と同じ図）を見せるか */
  fig?: boolean;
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
/** 太字の中に書く数。分数だけは $…$ に入れる */
export const bd = (q: Rat): string => (nd(q).includes('[') ? `$${nd(q)}$` : td(q));
/** 割り切れない答えにつける「（およそ 6.7 mL）」 */
export const about = (q: Rat, unit: string): string => (nd(q).includes('[') && num(q) >= 0.05 ? `（およそ ${td(Q(Math.round(num(q) * 10), 10))} ${unit}）` : '');
/** 単位のあとに、かなが続くときの空き（「20 cm の」「20 円の」） */
export const sp = (unit: string): string => (/[A-Za-z]$/.test(unit) ? `${unit} ` : unit);
/** 数えるものの、数のよび方（「整数の金額にならない」） */
export const countName = (unit: string): string => (unit === '円' ? '金額' : unit === '人' ? '人数' : `${unit}数`);
/** 数えられるもの（小数や分数になったら、おかしい）の単位 */
export const isCount = (unit: string): boolean => ['円', '個', '本', '枚', '人', '才', '冊'].includes(unit);
/** 「何円」「何 cm 」。英字の単位だけ、前後をあける */
export const nan = (unit: string): string => (/[A-Za-z]$/.test(unit) ? `何 ${unit} ` : `何${unit}`);
/** 「3 つ」「35 個」。10 からは「つ」と言わない */
export const tsu = (q: Rat | number): string => {
  const r = toQ(q);
  return `$${nd(r)}$ ${r.d === 1 && r.n <= 9 ? 'つ' : '個'}`;
};
/** 図や式の中の、数と単位 */
export const withU = (v: string, unit: string): string => `${v}${/[A-Za-z]/.test(unit) ? `'${unit}'` : unit}`;

/** 文章題の数を読む。0 より大きい数だけ */
export const rPos = (a: Nodes, name: string, max: number = 1e8): Rat => rNum(a, name, { pos: true, max });
/** 比の数を読む。整数でなくてもよい */
export const rPart = (a: Nodes, name: string): Rat => rNum(a, name, { pos: true, max: 10000 });

/** 整数の比にするためにかける数。小数だけなら 10・100…、分数がまじれば分母の最小公倍数 */
export function toIntBy(qs: readonly Rat[], frac: boolean): number {
  const l = qs.reduce((m, q) => lcm(m, q.d), 1);
  if (l === 1) return 1;
  const k = Math.max(...qs.map(qdecPlaces));
  return frac || qs.some((q) => qdecPlaces(q) < 0) || k < 1 ? l : 10 ** k;
}

/* ---- 比の1つの数（a×x+b） ---- */

export interface Lin {
  a: Rat;
  b: Rat;
  /** 書くときの形（外のかっこは無い） */
  s: string;
  v: string;
  dec: boolean;
}
export const K = (q: Rat | number, dec: boolean = true): Lin => ({ a: Q0, b: toQ(q), s: nMx(toQ(q), dec), v: 'x', dec });
export const X = (a: Rat | number = 1, b: Rat | number = 0): Lin => {
  const c = toQ(a),
    k = toQ(b);
  return { a: c, b: k, s: coefMx(c, 'x', true, true) + (k.n ? (k.n > 0 ? '+' : '') + nMx(k, true) : ''), v: 'x', dec: true };
};
export const isNum = (l: Lin): boolean => l.a.n === 0;
export const valAt = (l: Lin, x: Rat): Rat => qadd(qmul(l.a, x), l.b);
/** 比や積の中に置く形。たし算・ひき算の式と、負の数は、かっこに入れる */
export const show = (l: Lin): string => (/[+-]/.test(l.s) ? `(${l.s})` : l.s);

export type Prop = readonly [Lin, Lin, Lin, Lin];
export const propTxt = (p: Prop): string => `${show(p[0])}:${show(p[1])}=${show(p[2])}:${show(p[3])}`;
/** 色と、動きのための id をつけた比例式 */
export const propMx = (p: Prop, pens: readonly (Pen | null)[] = []): string => {
  const c = p.map((l, i) => `@p${i}{${pens[i] ? `#${pens[i]}{${show(l)}}` : show(l)}}`);
  return `${c[0]}:${c[1]}=${c[2]}:${c[3]}`;
};
/** 外側の積 − 内側の積 = 0 の、x² の係数・x の係数・数 */
export function crossOf(p: Prop): { sq: Rat; one: Rat; zero: Rat } {
  const [a, b, c, d] = p;
  return {
    sq: qsub(qmul(a.a, d.a), qmul(b.a, c.a)),
    one: qsub(qadd(qmul(a.a, d.b), qmul(a.b, d.a)), qadd(qmul(b.a, c.b), qmul(b.b, c.a))),
    zero: qsub(qmul(a.b, d.b), qmul(b.b, c.b)),
  };
}
/** 解。x² が残る・1つに決まらないときは null */
export function rootOf(p: Prop): Rat | null {
  const { sq, one, zero } = crossOf(p);
  return sq.n || !one.n ? null : qdiv(qneg(zero), one);
}
/** 数 k × 式 l を、方程式の1つの辺の形で書く（3(x+2)・6x・12） */
export function times(l: Lin, m: Lin): string {
  const [k, e] = isNum(l) ? [l, m] : [m, l];
  const dec = l.dec && m.dec;
  if (isNum(e)) return nMx(qmul(k.b, e.b), dec);
  if (!e.b.n) return coefMx(qmul(k.b, e.a), e.v, true, dec);
  return qeq(k.b, Q1) ? e.s : `${qeq(k.b, Q(-1)) ? '-' : nMx(k.b, dec)}(${e.s})`;
}

/** 欄を、x+2 や 3 の形で読む。typed は打ったままの形 */
export function rLin(a: Nodes, name: string): Lin & { typed: string } {
  const p = rPoly(a, name, { vars: 'abcdefhkmnpqrstuvwxyz', maxDeg: 1 });
  const vs = pvars(p);
  if (vs.length > 1) throw new UserError(`${name}に、文字が2種類あります。求める文字は1つだけにしてください`);
  const v = vs[0] ?? 'x';
  let typed = nodesStr(a);
  /* 外がわのかっこは、比の中ではあとでつけるので、はずしておく */
  const m = /^\(([^()]*)\)$/.exec(typed);
  if (m) typed = m[1];
  const dec = !typed.includes('[');
  const c = coefOf(p, v, 1),
    k = coefOf(p, v, 0);
  if (Math.max(Math.abs(num(c)), Math.abs(num(k))) > 1e6) throw new UserError(`${name}の数が大きすぎます。100万までにしてください`);
  if (!c.n && !k.n) throw new UserError(`${name}が 0 になっています。比には、0 でない数を入れてください`);
  /* 数と x が1回ずつの式なら、打った順のまま。そうでなければ整理した形にする */
  const once = (typed.match(/[a-z]/g) ?? []).length <= 1 && (typed.match(/[+-]/g) ?? []).length <= (typed.startsWith('-') ? 2 : 1);
  const plainForm = !/[()×÷]/.test(typed) && !typed.startsWith('+') && !/\[[^\]]*[a-z]/.test(typed) && (c.n !== 0 || !/\+|.-/.test(typed)) && (!c.n || !k.n || /[+-]/.test(typed.slice(1)));
  const simple = once && plainForm && !/(^|[^\d.])[01][a-z]/.test(typed);
  return { a: c, b: k, v, dec, s: simple ? (c.n ? typed : nMx(k, dec)) : pMxs(p, dec), typed };
}

/* ---- 問い ---- */

/** 比例式をえらぶ問い。解が正解と同じになる比例式（順をそろえて入れかえただけのもの）は、正しいので、まちがいに入れない */
export function askProp(q: string, ok: Prop, ng: readonly (readonly [Prop, string] | null | false)[], good?: string): Quiz[] {
  const r = rootOf(ok);
  const list: Ng[] = [];
  for (const n of ng) {
    if (!n) continue;
    const w = rootOf(n[0]);
    if (w && r && qeq(w, r)) continue;
    list.push([`$${propTxt(n[0])}$`, n[1]]);
  }
  return choose(q, `$${propTxt(ok)}$`, list, good);
}
/** いちばん簡単な整数の比 */
export function simplest(qs: readonly Rat[]): number[] {
  const l = qs.reduce((m, q) => lcm(m, q.d), 1);
  const ns = qs.map((q) => (q.n * l) / q.d);
  const g = ns.reduce((m, n) => gcd(m, Math.abs(n)), 0) || 1;
  return ns.map((n) => n / g);
}
/** 解き方の1枚目の図（入力の画面で、打っている間に見せる） */
export const firstFig = (w: AnyWord, v: Vals): Scene | null => w.solve(w.read(v)).S[0].fig ?? null;
