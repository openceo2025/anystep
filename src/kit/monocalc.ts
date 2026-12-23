/* 単項式の乗法・除法・累乗を、1手ずつ組み立てる共通の手。中2の「式の計算」、中3の「多項式の計算」などで使う。画面には依存しない。
 *
 * ---- 使い方 ----
 *
 *   const ex = readMono('12x^2y÷(-4x)×3y');            // 読む（記法の文字列か、式の木 E）。だめな式は UserError
 *   const pic = monoPic(ex);                             // 図にできなければ null（文字や数が多すぎるとき）
 *   b.start(calc0(monoMx(ex)), { …, ...(pic ? { fig: pic.first } : {}) });   // はじめの行は、使う単元が出す
 *   const r = monoCalc(b, ex, { line: calc, pic });      // あとの行をぜんぶ足す
 *   return b.done({ answer: `$${r.mx}$`, check: monoCheck(ex, r), … });       // r.mx は '-9xy^{2}'
 *
 * 出てくる行：
 *   かけ算だけ（係数が整数）  3x×(-4y) → 3×(-4)×x×y → -12xy
 *   累乗がある              (-3a)^2×2b → (-3a)×(-3a)×2b → 9a^2×2b → …
 *   わり算・分数がある        12x^2y÷(-4x)×3y
 *                          → -(12x^2y÷4x×3y)          符号を先に決める（負の数の個数を数える）
 *                          → -(12x^2y×[1/4x]×3y)      わる式を逆数にして、かけ算に（2つの式の、かんたんなわり算では省く）
 *                          → -[12x^2y×3y/4x]          1つの分数にまとめる
 *                          → -[12×3×x×x×y×y/4×x]      数と文字にほどく
 *                          → 数を約分 → 文字を約分 → -9xy^2
 *   係数が分数の式でわる      ÷[2/3]b → ÷[2b/3] → ×[3/2b]（逆数にする前に、文字を分子にのせる。[3/2]b とするまちがいを防ぐ）
 *
 * 図（MonoPic）：数と文字を1まいずつのカードにする。x^2 は x のカードが2まい。
 *   累乗では、まとまりごと2つにふえる。わる式のカードは、線の下へ動く。上と下の同じカードが、ペアで消える。
 *   色は、数がだいだい、1つめの文字が青、2つめが緑、3つめが紫（式の色と同じ）。
 *   pic.value(r, { x: '-2', y: '3' }) … 答えの文字のカードに、数を入れた図（式の値を求めるとき）
 *
 * ---- 部品だけを使う ----
 *   areaFig(3, 2, 'a', 'b')  たて 3a・よこ 2b の長方形を、ab の長方形に分けた図（show で、出す所を順にふやせる）
 *   whyMul・whyPow・whySign・whyInv・whyFrac・whyCut・whyExp  「なぜ？」だけを使うとき
 *   evalMono(ex, env)  文字に数を入れた値（有理数）
 *   sameValue('$…$', '$…$')  選択肢の式どうしが、いつも同じ値か（choose の5つめに渡す。文字でわる式でもよい）
 *
 * ---- 読めるもの ----
 *   × ÷ でつないだ単項式（いくつでも。1行に入るまで）。係数は整数・分数・小数。[2ab/3] のように、分数の形の単項式。
 *   (…)^n の累乗、-(2a)^2 のような前の −。答えの分母に文字が残ってもよい（6a÷2b → [3a/b]）。
 *
 * ---- できないこと ----
 *   ・たし算・ひき算のある式（多項式）、かっこの中のわり算、√。
 *   ・図は、カードが1列に入らないほど多いとき（x^9 など）には作れない（null を返す。式だけの手順になる）。
 *   ・小数の係数は、はじめに分数になおす。 */
import { Q, Q1, gcd, qdiv, qeq, qmul, qneg, type Rat } from '../core/rational.ts';
import { UserError } from '../core/step.ts';
import { PW, at, boxAt, paper } from '../figure/chart.ts';
import { seg, txt, type El, type Pen, type Scene } from '../figure/scene.ts';
import { eMx, evalE, evalQ, parseE, type E } from '../math/ast.ts';
import { mWidth, mx, plain } from '../math/m.ts';
import { nMx } from '../math/num.ts';
import { choose, why, type Builder, type StepOpt } from './build.ts';
import { passing, pickEnv, type Env } from './fracexp.ts';
import { calc, calc0, lineMinWidth, type Line } from './line.ts';
import { MAX_EM } from './lint.ts';
import type { Quiz, Why } from './theme.ts';
import { nodesOf } from './vals.ts';

/* ---- 式の持ち方 ---- */

/** 数のカード（正の整数） */
export interface MNum {
  id: string;
  v: number;
}
/** 文字のカード1まい。x^2 は2まい */
export interface MLet {
  id: string;
  v: string;
}
/** × か ÷ でつながった、1つの単項式 */
export interface MonoFac {
  id: string;
  /** 前の記号。先頭は '*' */
  o: '*' | '/';
  /** 係数が負か */
  neg: boolean;
  /** 係数の分子・分母 */
  n: MNum;
  d: MNum;
  up: MLet[];
  dn: MLet[];
  /** [2ab/3] のように、文字を分子にのせて書く */
  over: boolean;
  /** (…)^n の n。累乗でなければ 1 */
  pow: number;
  /** 累乗の外の −（-(2a)^2） */
  out: boolean;
  /** （ ）をつけて書く */
  par: boolean;
  /** 打ったままの書き方（ととのえる前の 0.5a、1a など） */
  raw?: string;
}
export interface MonoEx {
  fs: MonoFac[];
  /** 出てくる文字（abc 順） */
  vars: string[];
  e: E;
}
export interface MonoRes {
  neg: boolean;
  n: number;
  d: number;
  /** 分子・分母に残った文字（文字 → 指数） */
  up: Record<string, number>;
  dn: Record<string, number>;
  /** 答えの記法 */
  mx: string;
  /** 別の書き方（[3ab/2] に対する [3/2]ab）。無ければ空 */
  alt: string;
  /** 答えを表す部品（図で使う） */
  c: Rat;
}

const err = (m: string): UserError => new UserError(m);
const LETTERS = 'abcdefghijklmnopqrstuvwxyzπ';
let serial = 0;
const nid = (): string => `m${(serial = (serial + 1) % 1e6)}`;

/* ---- 読む ---- */

interface Raw {
  c: Rat;
  up: string[];
  dn: string[];
  over: boolean;
}
/** かけ算だけの、1つの単項式として読む */
function simple(e: E): Raw {
  const rep = (v: string, n: number): string[] => Array.from({ length: n }, () => v);
  switch (e.k) {
    case 'n':
      return { c: e.v, up: [], dn: [], over: false };
    case 'v':
      return { c: Q1, up: [e.v], dn: [], over: false };
    case '(':
      return simple(e.e);
    case '+': {
      if (e.a.length > 1) throw err('たし算・ひき算のある式は、ここではあつかえません。× と ÷ だけの式を入れてください');
      const r = simple(e.a[0].e);
      return e.a[0].s < 0 ? { ...r, c: qneg(r.c) } : r;
    }
    case '*': {
      let r: Raw = { c: Q1, up: [], dn: [], over: false };
      for (const t of e.a) {
        if (t.o === '/') throw err('かっこの中のわり算は、分数の形で書いてください');
        const q = simple(t.e);
        r = { c: qmul(r.c, q.c), up: [...r.up, ...q.up], dn: [...r.dn, ...q.dn], over: r.over || q.over };
      }
      return r;
    }
    case '^': {
      const r = simple(e.b),
        n = powOf(e.n);
      let c = Q1;
      for (let i = 0; i < n; i++) c = qmul(c, r.c);
      const many = (a: string[]): string[] => (new Set(a).size > 1 ? Array.from({ length: n }, () => a).flat() : a.flatMap((v) => rep(v, n)));
      return { c, up: many(r.up), dn: many(r.dn), over: r.over };
    }
    case '/': {
      const a = simple(e.n),
        b = simple(e.d);
      if (!b.c.n) throw err('分母が 0 です');
      return { c: qdiv(a.c, b.c), up: [...a.up, ...b.dn], dn: [...b.up, ...a.dn], over: a.up.length > 0 || b.up.length > 0 };
    }
    case 'q':
      throw err('√ のある式は、ここではあつかえません');
  }
}
function powOf(n: E): number {
  if (n.k !== 'n' || n.f !== 'i' || n.v.n < 1 || n.v.n > 9) throw err('累乗の右上の数は、1〜9 の整数にしてください');
  return n.v.n;
}
function facOf(r: Raw, o: '*' | '/', x: Partial<MonoFac> = {}): MonoFac {
  const id = nid();
  return {
    id,
    o,
    neg: r.c.n < 0,
    n: { id: `${id}n`, v: Math.abs(r.c.n) },
    d: { id: `${id}d`, v: r.c.d },
    up: r.up.map((v, i) => ({ id: `${id}u${i}`, v })),
    dn: r.dn.map((v, i) => ({ id: `${id}w${i}`, v })),
    over: r.over,
    pow: 1,
    out: false,
    par: false,
    ...x,
  };
}
/** 単項式の乗除の式を読む */
export function readMono(src: string | E): MonoEx {
  const e = typeof src === 'string' ? parseE(nodesOf(src), { what: '式', vars: LETTERS }) : src;
  let top = e,
    lead = false;
  if (top.k === '+') {
    if (top.a.length > 1) throw err('たし算・ひき算のある式は、ここではあつかえません。× と ÷ だけの式を入れてください');
    lead = top.a[0].s < 0;
    top = top.a[0].e;
  }
  const parts: { o: '*' | '/'; es: E[] }[] = [];
  const lone = (x: E): boolean => x.k === '(' || (x.k === '^' && x.b.k !== 'v');
  for (const t of top.k === '*' ? top.a : [{ o: '' as const, e: top }]) {
    const last = parts[parts.length - 1];
    if (!last || t.o || lone(t.e) || (last.es.length === 1 && lone(last.es[0]))) parts.push({ o: t.o === '/' ? '/' : '*', es: [t.e] });
    else last.es.push(t.e);
  }
  const fs = parts.map(({ o, es }): MonoFac => {
    const only = es.length === 1 ? es[0] : null;
    let f: MonoFac;
    if (only && only.k === '^' && only.b.k !== 'v') {
      const n = powOf(only.n);
      const base: E = only.b;
      if (base.k === '(' && base.e.k === '^') throw err('累乗の累乗は、ここではあつかえません');
      f = facOf(simple(base), o, { pow: n, par: base.k === '(', out: false });
    } else f = facOf(simple(only ?? { k: '*', a: es.map((x) => ({ o: '', e: x })) }), o, { par: !!only && only.k === '(' });
    if (f.pow === 1 && only?.k === '(' && only.e.k === '^' && only.e.b.k === '(') throw err('累乗の外のかっこを、はずして入れてください');
    if (f.o === '/' && f.n.v === 0) throw err('0 でわることはできません');
    /* 打ったままの書き方が、ととのえた書き方とちがうときは、はじめの行に、打ったとおりに出す */
    const typed = es.map(eMx).join('');
    if (plain(typed) !== plain(facMx(f, false)) && plain(typed) !== plain(facMx(f, true))) f.raw = typed;
    return f;
  });
  if (lead) {
    if (fs[0].pow > 1) fs[0].out = true;
    else if (fs[0].raw !== undefined || fs[0].neg) {
      fs[0].raw = `-${fs[0].raw ?? facMx({ ...fs[0], par: true }, false)}`;
      fs[0].neg = !fs[0].neg;
    } else {
      fs[0].neg = true;
      fs[0].par = false;
    }
  }
  if (fs.length === 1 && fs[0].pow === 1 && fs[0].raw === undefined) throw err('単項式が1つだけです。× や ÷ でつないだ式を入れてください');
  for (const f of fs) if (f.n.v > 9999 || f.d.v > 9999) throw err('数が大きすぎます。4けたまでにしてください');
  return { fs, vars: [...new Set(fs.flatMap((f) => [...f.up, ...f.dn].map((t) => t.v)))].sort(), e };
}
export const evalMono = (ex: MonoEx, env: Env): Rat => evalQ(ex.e, env);

/* ---- 書く ---- */

type Paint = ((v: string) => Pen) | null;
const PENS: readonly Pen[] = ['a', 'c', 'd', 'g'];
const NUM: Pen = 'b';
export const penOf =
  (vars: readonly string[]) =>
  (v: string): Pen =>
    PENS[Math.min(PENS.length - 1, Math.max(0, vars.indexOf(v)))];

const numMx = (n: MNum, p: Paint, s: string = ''): string => (p ? `@${n.id}{#${NUM}{${s}${n.v}}}` : `${s}${n.v}`);
/** 同じ文字をまとめて書く：x,x,y → x^2y */
function lets(ts: readonly MLet[], p: Paint, sort: boolean = false, id?: (v: string) => string): string {
  const vs = [...new Set(ts.map((t) => t.v))];
  if (sort) vs.sort((a, b) => (a === 'π' ? -1 : b === 'π' ? 1 : a < b ? -1 : 1));
  return vs
    .map((v) => {
      const g = ts.filter((t) => t.v === v),
        s = g.length === 1 ? v : `${v}^{${g.length}}`;
      return p ? `@${id ? id(v) : g[0].id}{#${p(v)}{${s}}}` : s;
    })
    .join('');
}
/** 数と文字をならべた1つの部分（1 は書かない） */
const piece = (n: MNum, ts: readonly MLet[], p: Paint): string => (n.v !== 1 || !ts.length ? numMx(n, p) : '') + lets(ts, p);
/** 1つの単項式 */
export function facMx(f: MonoFac, first: boolean, p: Paint = null): string {
  if (f.raw !== undefined) return f.raw;
  const frac = f.d.v !== 1 && !f.over && !f.dn.length;
  const body = f.over || f.dn.length ? (f.d.v === 1 && !f.dn.length ? piece(f.n, f.up, p) : `[${piece(f.n, f.up, p)}/${piece(f.d, f.dn, p)}]`) : frac ? `[${numMx(f.n, p)}/${numMx(f.d, p)}]${lets(f.up, p)}` : piece(f.n, f.up, p);
  let s = (f.neg ? '-' : '') + body;
  const single = f.up.length + f.dn.length + (f.n.v !== 1 || !f.up.length ? 1 : 0) + (f.d.v !== 1 ? 1 : 0) === 1 && !f.neg;
  if (f.par || (f.pow > 1 && !single) || (f.neg && !first)) s = `(${s})`;
  if (f.pow > 1) s += `^{${f.pow}}`;
  if (f.out) s = first ? `-${s}` : `(-${s})`;
  return s;
}
const rowMx = (fs: readonly MonoFac[], p: Paint): string => fs.map((f, i) => (i ? (f.o === '/' ? '÷' : '×') : '') + facMx(f, i === 0, p)).join('');
/** はじめの式（色つき） */
export const monoMx = (ex: MonoEx, color: boolean = true): string => rowMx(ex.fs, color ? penOf(ex.vars) : null);

/* ---- 手ごとの状態 ---- */

interface CNum extends MNum {
  /** 約分したあとの数 */
  to: number;
}
interface CLet extends MLet {
  cut: boolean;
}
type St =
  /** 単項式を × ÷ でつないだ形。sign は、前に出した符号（まだなら null） */
  | { k: 'row'; fs: MonoFac[]; sign: boolean | null }
  /** 1つの分数。tops・bots は、もとの単項式ごとのまとまり */
  | { k: 'big'; neg: boolean; tops: { n: MNum; ts: MLet[] }[]; bots: { n: MNum; ts: MLet[] }[] }
  /** 数と文字にほどいた分数。show は、いま約分の線を引くもの */
  | { k: 'un'; neg: boolean; tn: CNum[]; tl: CLet[]; bn: CNum[]; bl: CLet[]; show: 'n' | 'l' | null }
  /** 数 × 数 × 文字 × 文字 */
  | { k: 'mul'; ns: (MNum & { neg: boolean })[]; ls: MLet[]; per: MLet[][] }
  | { k: 'end'; r: MonoRes; id: string };

const resMx = (r: Omit<MonoRes, 'mx' | 'alt' | 'c'>, p: Paint, id: string): string => {
  const ts = (o: Record<string, number>, w: string): MLet[] => Object.keys(o).flatMap((v) => Array.from({ length: o[v] }, () => ({ id: `${id}${w}${v === 'π' ? 'pi' : v}`, v })));
  const up = ts(r.up, 'u'),
    dn = ts(r.dn, 'w');
  const part = (v: number, t: MLet[], w: string): string => (v !== 1 || !t.length ? numMx({ id: `${id}${w}`, v }, p) : '') + lets(t, p, true);
  const top = part(r.n, up, 'n');
  return (r.neg ? '-' : '') + (r.d === 1 && !dn.length ? top : `[${top}/${part(r.d, dn, 'd')}]`);
};
function unMx(s: Extract<St, { k: 'un' }>, p: Paint, flat: boolean): string {
  const num = (a: readonly CNum[]): string[] =>
    a.flatMap((n) => {
      if (s.show === 'l') return n.to === 1 ? [] : [numMx({ id: n.id, v: n.to }, p)];
      if (s.show === 'n' && n.to !== n.v) return [p ? `@${n.id}{~{#${NUM}{${n.v}}}{#${NUM}{${n.to}}}}` : `~{${n.v}}{${n.to}}`];
      return n.v === 1 ? [] : [numMx(n, p)];
    });
  const cutOf = (a: string, memo?: string): string => `~{${a}}${memo ? `{${memo}}` : ''}`;
  const let1 = (a: readonly CLet[]): string[] => {
    if (!flat) return a.map((t) => (s.show === 'l' && t.cut ? (p ? `@${t.id}{${cutOf(`#${p(t.v)}{${t.v}}`)}}` : cutOf(t.v)) : p ? `@${t.id}{#${p(t.v)}{${t.v}}}` : t.v));
    return [...new Set(a.map((t) => t.v))].map((v) => {
      const g = a.filter((t) => t.v === v),
        c = g.filter((t) => t.cut).length,
        w = (n: number): string => (n === 0 ? '1' : n === 1 ? v : `${v}^{${n}}`),
        col = (x: string): string => (p ? `#${p(v)}{${x}}` : x);
      const x = s.show === 'l' && c ? cutOf(col(w(g.length)), c === g.length ? undefined : col(w(g.length - c))) : col(w(g.length));
      return p ? `@${g[0].id}{${x}}` : x;
    });
  };
  const top = [...num(s.tn), ...let1(s.tl)],
    bot = [...num(s.bn), ...let1(s.bl)];
  const t = top.join('×') || '1';
  return (s.neg ? '-' : '') + (bot.length ? `[${t}/${bot.join('×')}]` : t);
}
function stMx(s: St, p: Paint, flat: boolean = false): string {
  switch (s.k) {
    case 'row': {
      const m = rowMx(s.fs, p);
      return s.sign ? (s.fs.length > 1 ? `-(${m})` : `-${m}`) : m;
    }
    case 'big': {
      const j = (a: { n: MNum; ts: MLet[] }[]): string =>
        a
          .filter((x, _, all) => x.n.v !== 1 || x.ts.length > 0 || all.length === 1)
          .map((x) => piece(x.n, x.ts, p))
          .join('×') || '1';
      const bot = j(s.bots);
      return `${s.neg ? '-' : ''}${bot === '1' || /^@[^{]+\{#b\{1\}\}$/.test(bot) ? j(s.tops) : `[${j(s.tops)}/${bot}]`}`;
    }
    case 'un':
      return unMx(s, p, flat);
    case 'mul': {
      const ns = s.ns.filter((n, _, a) => n.v !== 1 || n.neg || (a.length === 1 && !s.ls.length)).map((n, i) => (n.neg ? (i ? `(${numMx(n, p, '-')})` : numMx(n, p, '-')) : numMx(n, p)));
      const ls = flat ? s.per.map((g) => lets(g, p)) : s.ls.map((t) => (p ? `@${t.id}{#${p(t.v)}{${t.v}}}` : t.v));
      return [...ns, ...ls].join('×') || '1';
    }
    case 'end':
      return resMx(s.r, p, s.id);
  }
}

/* ---- 手順を決める ---- */

type Move = 'tidy' | 'pow1' | 'pow2' | 'split' | 'sign' | 'over' | 'inv' | 'big' | 'un' | 'cutn' | 'cutl' | 'end';
interface Plan {
  first: St;
  steps: { m: Move; s: St }[];
  res: MonoRes;
}
/** 累乗のまとまりを、n こにほどく */
function copies(f: MonoFac): MonoFac[] {
  return Array.from({ length: f.pow }, (_, i) =>
    i
      ? { ...f, id: `${f.id}c${i}`, o: f.o, pow: 1, out: false, n: { ...f.n, id: `${f.n.id}c${i}` }, d: { ...f.d, id: `${f.d.id}c${i}` }, up: f.up.map((t) => ({ ...t, id: `${t.id}c${i}` })), dn: f.dn.map((t) => ({ ...t, id: `${t.id}c${i}` })) }
      : { ...f, pow: 1, out: false },
  );
}
function powed(f: MonoFac): MonoFac {
  const cs = copies(f),
    neg = (f.neg && f.pow % 2 === 1) !== f.out;
  return { ...f, neg, n: { id: `${f.n.id}p`, v: f.n.v ** f.pow }, d: { id: `${f.d.id}p`, v: f.d.v ** f.pow }, up: cs.flatMap((c) => c.up).sort((a, b) => (a.v < b.v ? -1 : a.v > b.v ? 1 : 0)), dn: cs.flatMap((c) => c.dn).sort((a, b) => (a.v < b.v ? -1 : a.v > b.v ? 1 : 0)), pow: 1, out: false, par: false };
}
const plans = new WeakMap<MonoEx, Plan>();
function planOf(ex: MonoEx): Plan {
  const old = plans.get(ex);
  if (old) return old;
  let fs = ex.fs;
  const first: St = { k: 'row', fs, sign: null };
  const steps: Plan['steps'] = [];
  const row = (m: Move, sign: boolean | null = null): void => void steps.push({ m, s: { k: 'row', fs, sign } });
  if (fs.some((f) => f.raw !== undefined)) {
    fs = fs.map((f) => ({ ...f, raw: undefined }));
    row('tidy');
  }
  if (fs.some((f) => f.pow > 1)) {
    /* わる式の累乗は、÷(3a)^2 を ÷(3a)÷(3a) とほどくと分かりにくいので、いっぺんに計算する。前に − のついた累乗も同じ */
    if (fs.every((f) => f.pow === 1 || (f.o === '*' && !f.out))) {
      const all = fs;
      fs = fs.flatMap((f) => (f.pow > 1 ? copies(f) : [f]));
      row('pow1');
      fs = all.map((f) => (f.pow > 1 ? powed(f) : f));
    } else fs = fs.map((f) => (f.pow > 1 ? powed(f) : f));
    row('pow2');
  }
  const negs = fs.filter((f) => f.neg).length,
    neg = negs % 2 === 1;
  const zero = fs.some((f) => f.n.v === 0);
  const simpleMul = fs.every((f) => f.o === '*' && f.d.v === 1 && !f.dn.length);
  const count = (a: readonly MLet[]): Record<string, number> => {
    const o: Record<string, number> = {};
    for (const t of a) o[t.v] = (o[t.v] ?? 0) + 1;
    return o;
  };
  const bySort = <T extends MLet>(a: readonly T[]): T[] => [...a].sort((x, y) => (x.v < y.v ? -1 : x.v > y.v ? 1 : 0));
  const finish = (n: number, d: number, ng: boolean, up: Record<string, number>, dn: Record<string, number>): MonoRes => {
    const r = { neg: ng && n !== 0, n, d, up: n ? up : {}, dn: n ? dn : {} };
    const m = resMx(r, null, 'z');
    const alt = r.d > 1 && !Object.keys(r.dn).length && Object.keys(r.up).length ? `${r.neg ? '-' : ''}[${r.n}/${r.d}]${resMx({ ...r, neg: false, n: 1, d: 1 }, null, 'z')}` : '';
    return { ...r, mx: m, alt, c: Q(r.neg ? -n : n, d) };
  };
  let res: MonoRes;
  const endId = nid();
  if (zero) {
    res = finish(0, 1, false, {}, {});
  } else if (simpleMul) {
    const ns = fs.map((f) => ({ ...f.n, neg: f.neg })),
      per = fs.map((f) => f.up).filter((g) => g.length);
    const ls = bySort(per.flat());
    res = finish(
      ns.reduce((s, n) => s * n.v, 1),
      1,
      neg,
      count(ls),
      {},
    );
    if (fs.length > 1) steps.push({ m: 'split', s: { k: 'mul', ns, ls, per: per.flatMap((g) => [...new Set(g.map((t) => t.v))].map((v) => g.filter((t) => t.v === v))).sort((a, b) => (a[0].v < b[0].v ? -1 : a[0].v > b[0].v ? 1 : 0)) } });
  } else {
    if (negs && fs.length > 1) {
      fs = fs.map((f) => ({ ...f, neg: false, par: false }));
      row('sign', neg);
    }
    const sg = negs && fs.length > 1 ? neg : null;
    const divs = fs.filter((f) => f.o === '/');
    if (divs.length) {
      if (divs.some((f) => f.d.v > 1 && !f.over && f.up.length)) {
        fs = fs.map((f) => (f.o === '/' && f.d.v > 1 && f.up.length ? { ...f, over: true } : f));
        row('over', sg);
      }
      /* 2つの式の、分母の無いわり算は、教科書と同じように、そのまま分数の形にする */
      if (fs.length > 2 || divs.some((f) => f.d.v > 1 || f.dn.length)) {
        fs = fs.map((f) => (f.o === '/' ? { ...f, o: '*', n: f.d, d: f.n, up: f.dn, dn: f.up, over: true, par: false } : f));
        row('inv', sg);
      }
    }
    /* 上と下に分ける */
    const tops = fs.map((f) => (f.o === '/' ? { n: f.d, ts: f.dn } : { n: f.n, ts: f.up })),
      bots = fs.map((f) => (f.o === '/' ? { n: f.n, ts: f.up } : { n: f.d, ts: f.dn }));
    const big: St = { k: 'big', neg, tops, bots };
    const prev = steps.length ? steps[steps.length - 1].s : first;
    if (stMx(big, null) !== stMx(prev, null)) steps.push({ m: 'big', s: big });
    /* ほどいて約分する */
    const tn: CNum[] = tops.map((x) => ({ ...x.n, to: x.n.v })),
      bn: CNum[] = bots.map((x) => ({ ...x.n, to: x.n.v }));
    for (const b of bn)
      for (const a of tn) {
        const g = gcd(a.to, b.to);
        if (g > 1) {
          a.to /= g;
          b.to /= g;
        }
      }
    const tl: CLet[] = bySort(tops.flatMap((x) => x.ts)).map((t) => ({ ...t, cut: false })),
      bl: CLet[] = bySort(bots.flatMap((x) => x.ts)).map((t) => ({ ...t, cut: false }));
    for (const b of bl) {
      const a = tl.find((t) => t.v === b.v && !t.cut);
      if (a) a.cut = b.cut = true;
    }
    const un = { k: 'un' as const, neg, tn, tl, bn, bl };
    if (stMx({ ...un, show: null }, null) !== stMx(big, null)) steps.push({ m: 'un', s: { ...un, show: null } });
    if (tn.some((n) => n.to !== n.v)) steps.push({ m: 'cutn', s: { ...un, show: 'n' } });
    if (tl.some((t) => t.cut)) steps.push({ m: 'cutl', s: { ...un, show: 'l' } });
    res = finish(
      tn.reduce((s, n) => s * n.to, 1),
      bn.reduce((s, n) => s * n.to, 1),
      neg,
      count(tl.filter((t) => !t.cut)),
      count(bl.filter((t) => !t.cut)),
    );
  }
  const last = steps.length ? steps[steps.length - 1] : null;
  /* 約分だけで終わったとき（[~x/~x] など）も、累乗だけで終わったとき（(-3a)^2 → 9a^2）も、最後の形をそろえる */
  if (!last || last.s.k !== 'row' || stMx(last.s, null) !== res.mx) steps.push({ m: 'end', s: { k: 'end', r: res, id: endId } });
  const p = { first, steps, res };
  plans.set(ex, p);
  return p;
}

/* ---- 図：数と文字のカード ---- */

const tw = (v: string, size: number): number => mWidth(mx(v)) * size;
class Wide extends Error {}

interface CardIn {
  id: string;
  v: string;
  pen: Pen;
  cut?: boolean;
  num?: boolean;
  /** 約分したあとの数。low は、下の段か */
  memo?: string;
  low?: boolean;
}
/** 単項式の乗除の図。手の順は planOf と同じ */
export class MonoPic {
  readonly first: Scene;
  private readonly made = new Map<St, Scene>();
  private readonly u: number;
  private readonly pen: (v: string) => Pen;
  private readonly ex: MonoEx;

  constructor(ex: MonoEx, u: number) {
    this.u = u;
    this.ex = ex;
    this.pen = penOf(ex.vars);
    const p = planOf(ex);
    this.first = this.scene(p.first);
    for (const s of p.steps) this.scene(s.s);
  }
  /** その手の図 */
  at(s: St): Scene {
    return this.scene(s);
  }
  private get H(): number {
    return this.u * 2 + 62;
  }
  private card(id: string, x: number, y: number, w: number, v: string, pen: Pen, cut: boolean = false): El[] {
    const u = this.u;
    return [
      boxAt(id, x, y - u / 2, w, u, { pen: cut ? 'g' : pen, fill: cut ? 0.05 : 0.18, w: 1.6, ...(cut ? { dash: true } : {}) }),
      txt(`${id}t`, at(x + w / 2, y), v, { size: u * 0.62, pen: cut ? 'g' : pen, bold: true }),
      ...(cut ? [seg(`${id}k`, at(x + 3, y + u / 2 - 3), at(x + w - 3, y - u / 2 + 3), { pen: 'e', w: 2.2 })] : []),
    ];
  }
  private numW(v: string): number {
    return Math.max(this.u, tw(v, this.u * 0.62) + this.u * 0.36);
  }
  /** カードを横にならべたときの、部品と幅 */
  private line(cs: readonly CardIn[], y: number): { w: number; put: (x: number) => El[] } {
    const g = 4,
      ws = cs.map((c) => (c.num ? this.numW(c.v) : this.u * 0.9));
    const w = ws.reduce((s, x) => s + x + g, 0) - (cs.length ? g : 0);
    return {
      w: Math.max(0, w),
      put: (x) => {
        const out: El[] = [];
        cs.forEach((c, i) => {
          out.push(...this.card(c.id, x, y, ws[i], c.v, c.pen, c.cut));
          /* 約分したあとの数は、上の段ならカードの上、下の段ならカードの下に、小さく書く */
          if (c.memo) out.push(txt(`${c.id}m`, at(x + ws[i] / 2, y + (c.low ? 1 : -1) * (this.u / 2 + 9)), c.memo, { size: 15, pen: 'e', bold: true }));
          x += ws[i] + g;
        });
        return out;
      },
    };
  }
  private cardsOf(n: MNum, ts: readonly MLet[]): { id: string; v: string; pen: Pen; num?: boolean }[] {
    return [...(n.v !== 1 || !ts.length ? [{ id: n.id, v: String(n.v), pen: NUM, num: true }] : []), ...ts.map((t) => ({ id: t.id, v: t.v, pen: this.pen(t.v) }))];
  }
  private scene(s: St): Scene {
    const old = this.made.get(s);
    if (old) return old;
    const r = this.draw(s);
    this.made.set(s, r);
    return r;
  }
  private draw(s: St): Scene {
    const u = this.u,
      H = this.H,
      cy = u + 25,
      dy = u / 2 + 7;
    const els: El[] = [];
    let x = 0;
    const word = (id: string, v: string, size: number, pen: Pen, w: number): void => {
      els.push(txt(id, at(x + w / 2, cy), v, { size, pen, bold: true }));
      x += w;
    };
    const say = `${plain(stMx(s, null))} を、数と文字のカードで表した図`;
    /** 線の上と下にカードをならべる。w は全体の幅 */
    const deck = (top: ReturnType<MonoPic['line']>, bot: ReturnType<MonoPic['line']>, id: string, min: number = 0): void => {
      const w = Math.max(top.w, bot.w, min);
      els.push(...top.put(x + (w - top.w) / 2), seg(id, at(x - 4, cy), at(x + w + 4, cy), { w: 2.2 }), ...bot.put(x + (w - bot.w) / 2));
      x += w;
    };
    const foot = plain(stMx(s, null)).length < 40 && s.k === 'end' ? stMx(s, this.pen) : null;
    if (s.k === 'row') {
      if (s.sign) word('sg', '-', u * 1.1, 'e', u * 0.75);
      const wrap = s.sign && s.fs.length > 1;
      if (wrap) word('pl', '"("', u * 1.5, 'k', u * 0.45);
      s.fs.forEach((f, i) => {
        if (i) word(`${f.id}o`, f.o === '/' ? '÷' : '×', u * 0.8, f.o === '/' ? 'e' : 'k', u * 0.95);
        if (f.out) word(`${f.id}q`, '-', u * 0.9, 'e', u * 0.6);
        const x0 = x,
          tall = f.d.v !== 1 || f.dn.length > 0;
        const boxed = f.par || f.pow > 1 || f.up.length + f.dn.length > 0;
        if (boxed) x += 6;
        /* 分数の前では、− が分数の線につながって見えないように、少しあける */
        if (f.neg) {
          word(`${f.id}m`, '-', u * 0.85, 'e', u * 0.55);
          if (tall) x += 7;
        }
        if (!tall) {
          const l = this.line(this.cardsOf(f.n, f.up), cy);
          els.push(...l.put(x));
          x += l.w;
        } else if (!f.over && !f.dn.length && f.up.length) {
          /* [2/3]b：分数の数と、文字を、べつべつに置く */
          deck(this.line(this.cardsOf(f.n, []), cy - dy), this.line(this.cardsOf(f.d, []), cy + dy), `${f.id}L`);
          x += 10;
          const l = this.line(this.cardsOf(f.n, f.up).filter((c) => !c.num), cy);
          els.push(...l.put(x));
          x += l.w;
        } else deck(this.line(this.cardsOf(f.n, f.up), cy - dy), this.line(this.cardsOf(f.d, f.dn), cy + dy), `${f.id}L`);
        if (boxed) {
          x += 6;
          const h = tall ? u * 2 + 26 : u + 12;
          els.unshift(boxAt(`${f.id}B`, x0, cy - h / 2, x - x0, h, { pen: 'g', fill: 0.05, w: 1.3 }));
          if (f.pow > 1) {
            els.push(txt(`${f.id}e`, at(x + u * 0.26, cy - h / 2 + 3), String(f.pow), { size: u * 0.6, pen: 'e', bold: true }));
            x += u * 0.5;
          }
        }
      });
      if (wrap) word('pr', '")"', u * 1.5, 'k', u * 0.45);
    } else if (s.k === 'big' || s.k === 'un') {
      if (s.neg) word('sg', '-', u * 1.1, 'e', u * 1.05);
      if (s.k === 'big') {
        const one = (a: { n: MNum; ts: MLet[] }[]): { id: string; v: string; pen: Pen; num?: boolean }[] => {
          const c = a.filter((q) => q.n.v !== 1 || q.ts.length).flatMap((q) => this.cardsOf(q.n, q.ts));
          return c.length ? c : [{ id: a[0].n.id, v: '1', pen: NUM, num: true }];
        };
        deck(this.line(one(s.tops), cy - dy), this.line(one(s.bots), cy + dy), 'L');
      } else {
        const one = (ns: CNum[], ls: CLet[], low: boolean): CardIn[] => {
          const c = [
            ...ns.flatMap((n) => {
              const v = s.show === 'l' ? n.to : n.v;
              if (v === 1) return [];
              return [{ id: n.id, v: String(v), pen: NUM, num: true, ...(s.show === 'n' && n.to !== n.v ? { cut: true, memo: String(n.to), low } : {}) }];
            }),
            ...ls.map((t) => ({ id: t.id, v: t.v, pen: this.pen(t.v), cut: s.show === 'l' && t.cut })),
          ];
          return c.length ? c : [{ id: ns[0].id, v: '1', pen: NUM, num: true }];
        };
        deck(this.line(one(s.tn, s.tl, false), cy - dy), this.line(one(s.bn, s.bl, true), cy + dy), 'L');
      }
    } else if (s.k === 'mul') {
      const nums = s.ns.filter((n, _, a) => n.v !== 1 || n.neg || a.every((q) => q.v === 1 && !q.neg));
      const pack = (cs: { id: string; v: string; pen: Pen; num?: boolean }[], id: string, pen: Pen): void => {
        const l = this.line(cs, cy),
          x0 = x;
        els.push(...l.put(x + 8));
        x += l.w + 16;
        els.unshift(boxAt(id, x0, cy - u / 2 - 8, x - x0, u + 16, { pen, fill: 0.04, w: 1.4, dash: true }));
      };
      pack(nums.map((n) => ({ id: n.id, v: `${n.neg ? '-' : ''}${n.v}`, pen: NUM, num: true })), 'Bn', NUM);
      if (s.ls.length) {
        word('mo', '×', u * 0.8, 'k', u * 1.1);
        pack(s.ls.map((t) => ({ id: t.id, v: t.v, pen: this.pen(t.v) })), 'Bl', 'a');
      }
    } else this.fin(s.r, s.id, null, els, () => x, (v) => (x = v), cy, dy);
    return this.close(els, x, foot, cy, say, H);
  }
  /** 答えのカード。put があれば、文字のかわりに数を書く */
  private fin(r: MonoRes, id: string, put: Readonly<Record<string, string>> | null, els: El[], gx: () => number, sx: (v: number) => void, cy: number, dy: number): void {
    const u = this.u;
    const ts = (o: Record<string, number>, w: string): { id: string; v: string; pen: Pen; num?: boolean }[] =>
      Object.keys(o)
        .sort()
        .flatMap((v) => Array.from({ length: o[v] }, (_, i) => ({ id: `${id}${w}${v === 'π' ? 'pi' : v}${i}`, v: put?.[v] ?? v, pen: this.pen(v), ...(put?.[v] ? { num: true } : {}) })));
    const up = ts(r.up, 'u'),
      dn = ts(r.dn, 'w');
    const num = (v: number, w: string, t: unknown[], neg: boolean): { id: string; v: string; pen: Pen; num: boolean }[] => (v !== 1 || neg || !t.length ? [{ id: `${id}${w}`, v: `${neg ? '-' : ''}${v === 1 && t.length ? '1' : v}`, pen: NUM, num: true }] : []);
    let x = gx();
    if (r.d === 1 && !dn.length) {
      const l = this.line([...num(r.n, 'n', up, r.neg), ...up], cy);
      els.push(...l.put(x));
      x += l.w;
    } else {
      if (r.neg) {
        els.push(txt('sg', at(x + u * 0.45, cy), '-', { size: u * 1.1, pen: 'e', bold: true }));
        x += u * 0.9;
      }
      const a = this.line([...num(r.n, 'n', up, false), ...up], cy - dy),
        b = this.line([...num(r.d, 'd', dn, false), ...dn], cy + dy),
        w = Math.max(a.w, b.w);
      els.push(...a.put(x + (w - a.w) / 2), seg('L', at(x - 4, cy), at(x + w + 4, cy), { w: 2.2 }), ...b.put(x + (w - b.w) / 2));
      x += w;
    }
    sx(x);
  }
  private close(els: El[], w: number, foot: string | null, cy: number, say: string, H: number): Scene {
    if (w > PW) throw new Wide();
    const dx = (PW - w) / 2;
    const m = (q: readonly [number, number]): readonly [number, number] => [q[0] + dx, q[1]];
    const out = els.map((e): El => (e.k === 'txt' ? { ...e, p: m(e.p) } : e.k === 'poly' ? { ...e, p: e.p.map(m) } : e.k === 'seg' ? { ...e, a: m(e.a), b: m(e.b) } : e));
    /* 答えの式は、カードの下に書く。分数の答えは、カードの形がそのまま答えなので書かない */
    if (foot && !foot.includes('/')) out.push(txt('ft', at(PW / 2, cy + this.u * 0.5 + 26), foot, { size: 21, bold: true }));
    return paper(out, H, say);
  }
  /** 答えの文字のカードに、数を入れた図。put は文字 → 書く数（負の数は '-2' の形でよい） */
  value(r: MonoRes, put: Readonly<Record<string, string>>): Scene | null {
    const p = planOf(this.ex),
      last = p.steps[p.steps.length - 1]?.s,
      els: El[] = [];
    let x = 0;
    const cy = this.u + 25;
    this.fin(r, last && last.k === 'end' ? last.id : 'v', put, els, () => x, (v) => (x = v), cy, this.u / 2 + 7);
    try {
      return this.close(els, x, null, cy, `${plain(r.mx)} の文字のカードに、数を入れた図`, this.H);
    } catch {
      return null;
    }
  }
}
/** 図を作る。大きいカードから順にためして、どの手も1列に入るものを使う。入らなければ null */
export function monoPic(ex: MonoEx): MonoPic | null {
  if (ex.fs.some((f) => f.raw !== undefined) || ex.vars.length > 4) return null;
  if (planOf(ex).res.n === 0) return null;
  for (const u of [30, 27, 24, 21, 18.5, 16.5]) {
    try {
      return new MonoPic(ex, u);
    } catch (e) {
      if (!(e instanceof Wide)) throw e;
    }
  }
  return null;
}

/* ---- 「なぜ？」の図 ---- */

/** たて m·la、よこ n·lb の長方形を、la×lb の長方形に分けた図。show：0 わくだけ、1 分ける線、2 数える。同じ文字どうし（la = lb）なら正方形 */
export function areaFig(m: number, n: number, la: string, lb: string, show: 0 | 1 | 2 = 2, pens: readonly [Pen, Pen] = ['a', 'c']): Scene {
  const sq = la === lb,
    ch = Math.min(34, 118 / m),
    cw = sq ? ch : Math.min(62, 240 / n),
    W = cw * n,
    H = ch * m,
    x0 = (PW - W) / 2 + 12,
    y0 = 30;
  const els: El[] = [boxAt('R', x0, y0, W, H, { pen: 'd', fill: 0.08, w: 2.2 })];
  const c = (k: number, l: string): string => `${k === 1 ? '' : k}${l}`;
  els.push(txt('la', at(x0 - 22, y0 + H / 2), c(m, la), { pen: pens[0], size: 18, bold: true }), txt('lb', at(x0 + W / 2, 14), c(n, lb), { pen: pens[1], size: 18, bold: true }));
  if (show > 0) {
    for (let i = 1; i < m; i++) els.push(seg(`h${i}`, at(x0, y0 + ch * i), at(x0 + W, y0 + ch * i), { pen: 'd', w: 1.4 }));
    for (let j = 1; j < n; j++) els.push(seg(`v${j}`, at(x0 + cw * j, y0), at(x0 + cw * j, y0 + H), { pen: 'd', w: 1.4 }));
  }
  const name = sq ? `${la}^2` : `${la}${lb}`;
  if (show > 1 && cw > 25 && ch > 15) for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) els.push(txt(`c${i}-${j}`, at(x0 + cw * (j + 0.5), y0 + ch * (i + 0.5)), name, { pen: 'd', size: Math.min(15, ch * 0.6) }));
  return paper(els, y0 + H + 8, `たて ${plain(c(m, la))}、よこ ${plain(c(n, lb))} の長方形を、${plain(name)} の長方形 ${m * n} こに分けた図`);
}
const areaPlay = (m: number, n: number, a: string, b: string, pens?: readonly [Pen, Pen]): Scene[] => ([0, 1, 2] as const).map((k) => areaFig(m, n, a, b, k, pens));

const V = (s: string): string => `$${s}$`;
/** なぜ、数どうし・文字どうしをかけるの？ */
export function whyMul(m: number, n: number, a: string, b: string): Why {
  const ok = m >= 1 && n >= 1 && m <= 5 && n <= 6 && m * n > 1,
    [p, q] = ok ? [m, n] : [3, 2];
  const sq = a === b,
    name = sq ? `${a}^2` : `${a}${b}`,
    c = (k: number, l: string): string => `${k === 1 ? '' : k}${l}`;
  return why('なぜ、数と文字を分けてかけるの？', 'かけ算は、**順番を変えても**答えが同じ。だから、数どうし・文字どうしを集めて、かけられる。', [
    { play: areaPlay(p, q, a, b), note: `たて $${c(p, a)}$、よこ $${c(q, b)}$ の長方形の面積。$${name}$ の${sq ? '正方形' : '長方形'}が $${p}×${q}=${p * q}$ こ分` },
    { lines: [calc0(`${c(p, a)}×${c(q, b)}`), calc(`${p}×${q}×${a}×${b}`), calc(`${p * q}${name}`)] },
  ], `数はかけ算、文字もかけ算。$${p}+${q}$ としないように。`);
}
/** なぜ、かっこの中を全部2回かけるの？ */
export function whyPow(f: MonoFac): Why {
  const base = facMx({ ...f, pow: 1, out: false, par: false, raw: undefined }, true),
    wrap = `(${base})`,
    n = f.pow,
    r = powed({ ...f, out: false, raw: undefined }),
    v = [...new Set(f.up.map((t) => t.v))];
  const small = n === 2 && f.d.v === 1 && f.n.v > 1 && f.n.v <= 5 && v.length === 1 && f.up.length === 1;
  return why('かっこの2乗・3乗は、何をかけるの？'.replace('2乗・3乗', `${n}乗`), `指数の $${n}$ は、**かっこの中ぜんぶ**についている。$${wrap}$ を ${n} 回かける、という意味。`, [
    { lines: [calc0(`${wrap}^{${n}}`), calc(Array.from({ length: Math.min(n, 4) }, () => wrap).join('×')), calc(facMx(r, true))] },
    ...(small ? [{ play: areaPlay(f.n.v, f.n.v, v[0], v[0], ['a', 'a']), note: `1辺が $${f.n.v}${v[0]}$ の正方形。$${v[0]}^2$ の正方形が $${f.n.v}×${f.n.v}=${f.n.v ** 2}$ こ` }] : []),
    ...(f.neg ? [{ text: `$-$ も ${n} 回かける。負の数を${n % 2 ? '奇数' : '偶数'}回かけると、符号は $${n % 2 ? '-' : '+'}$ になるよ。` }] : []),
  ], f.n.v > 1 ? `数にも指数がかかる。$${f.n.v}$ を $${f.n.v}×${n}$ にしたり、$${f.n.v}$ のままにしたりしないように。` : undefined);
}
/** なぜ、負の数の個数で符号が決まるの？ */
export function whySign(k: number): Why {
  return why('なぜ、符号を先に決めるの？', 'かけ算・わり算の符号は、**負の数の個数**だけで決まる。偶数個なら $+$、奇数個なら $-$。', [
    { lines: [ctr2('(-2)×(-3)=6'), ctr2('(-2)×(-3)×(-1)=-6')], note: '$-$ が2つそろうたびに、$+$ にもどる' },
    { text: `この式には、$-$ のついた式が ${k} つ。${k % 2 ? '奇数' : '偶数'}個だから、答えの符号は $${k % 2 ? '-' : '+'}$。先に決めると、あとは正の数の計算だけになるよ。` },
  ], 'わる式についた $-$ も、1つと数える。');
}
const ctr2 = (s: string): Line => calc0(s);
/** なぜ、逆数の文字は分母に行くの？（[2/3]b の逆数は [3/2b]） */
export function whyInv(f: MonoFac): Why {
  const g = { ...f, neg: false, par: false, raw: undefined };
  const src = facMx({ ...g, over: f.over }, true),
    over = facMx({ ...g, over: true }, true),
    inv = facMx({ ...g, n: g.d, d: g.n, up: g.dn, dn: g.up, over: true }, true);
  const v = g.up[0]?.v;
  if (!v || g.d.v === 1)
    return why('なぜ、逆数をかけるの？', 'わる数の**分母と分子を入れかえた**ものが逆数。わることは、逆数をかけることと同じ。', [
      { lines: [calc0('6÷2=3'), calc0('6×[1/2]=3')], note: '2 でわることと、$[1/2]$ をかけることは同じ' },
      { lines: calc0(`${over}×${inv.includes('/') ? inv : `[${inv}/1]`}=1`), note: 'かけて 1 になる2つの数が、逆数どうし' },
    ], g.up.length ? '数だけでなく、文字もいっしょに分母へ行く。' : undefined);
  const wrong = `[${g.d.v}/${g.n.v}]${lets(g.up, null)}`;
  /* 同じ文字をもつ式に 1 を入れると差が見えないので、2 か 3 を入れて確かめる */
  const val = g.n.v % 2 === 0 ? 3 : 2;
  const env = Object.fromEntries([...g.up, ...g.dn].map((t) => [t.v, Q(val)]));
  const e = (s: string): Rat => evalQ(parseE(nodesOf(s), { what: '', vars: LETTERS }), env);
  return why('なぜ、文字も分母に行くの？', `$${src}$ は $${over}$ のこと。文字は**分子にのっている**。だから、ひっくり返すと、文字は分母へ行く。`, [
    { lines: [calc0(src), calc(over)], note: `$${src}$ は「$${g.n.v === 1 ? '' : g.n.v}${lets(g.up, null)}$ を $${g.d.v}$ でわったもの」` },
    { lines: [calc0(`${over}×${inv}=1`)], note: 'かけて 1 になるから、これが正しい逆数' },
    { text: `${[...new Set(g.up.map((t) => t.v))].map((x) => V(`${x}=${val}`)).join('、')} でたしかめよう。$${src}$ は $${nMx(e(src))}$。逆数の $${inv}$ は $${nMx(e(inv))}$ で、かけると 1。でも $${wrong}$ は $${nMx(e(wrong))}$ で、かけても 1 にならないよ。` },
  ], `$${wrong}$ は、とても多いまちがい。逆数にする前に、文字を分子にのせて書こう。`);
}
/** なぜ、わる式だけが分母に行くの？ */
export function whyFrac(mixed: boolean): Why {
  return mixed
    ? why('どの式が、分母に行くの？', '**すぐ前に ÷ がついた式だけ**が分母へ行く。× のついた式は、分子のまま。', [
        { lines: [calc0('12÷4×3'), calc('[12×3/4]'), calc('9')], note: '左から順に計算しても、$12÷4=3$、$3×3=9$' },
        { text: 'もし 3 も分母に入れると、$[12/4×3]=1$。これは $12÷4÷3$ の答えで、ちがう式だよ。' },
      ], '÷ のあとにある × の式まで、分母に入れないように。')
    : why('なぜ、分数の形にするの？', '$A÷B$ は $[A/B]$ と同じ。分数の形にすると、上と下の**同じもの**を約分できる。', [
        { lines: [calc0('6÷2=[6/2]=3')], note: '数のわり算と同じ考え方' },
        { text: 'わられる式が上（分子）、わる式が下（分母）。わる式は、文字もふくめて、まるごと下に行くよ。' },
      ]);
}
/** なぜ、文字も約分できるの？ */
export function whyCut(v: string | null): Why {
  const x = v ?? 'x',
    /* となりにならべる、消えない文字。消す文字とちがうもの */
    z = x === 'y' ? 'x' : x === 'a' ? 'b' : 'y',
    left = x < z ? `${x}${z}` : `${z}${x}`;
  return why('なぜ、文字も約分できるの？', `分子と分母を**同じものでわっても**、分数の大きさは変わらない。文字も数を表すので、同じ。`, [
    { lines: [calc0(`[${x}×${x}×${z}/${x}]`), calc(`[~{${x}}×${x}×${z}/~{${x}}]`), calc(left)], note: `上と下を、どちらも $${x}$ でわった。$${x}÷${x}=1$ だから、消える` },
    { text: `$${x}=3$、$${z}=5$ なら、$[3×3×5/3]=3×5$。上と下の 3 が、1つずつ消えるね。` },
  ], `消えるのは、上の1つと下の1つの**ペア**だけ。$${x}^2$ と $${x}$ なら、$${x}$ が1つ残る。`);
}
/** なぜ、指数はたすの？（a²×a³ = a⁵） */
export function whyExp(v: string, a: number, c: number): Why {
  const rep = (n: number): string => Array.from({ length: n }, () => v).join('×');
  const p = (n: number): string => (n === 1 ? v : `${v}^{${n}}`);
  const [m, n] = a + c <= 7 ? [a, c] : [2, 3];
  return why('なぜ、文字の個数を数えるの？', `$${p(m)}$ は $${v}$ が $${m}$ こ、$${p(n)}$ は $${v}$ が $${n}$ こ。あわせて $${m + n}$ この $${v}$ をかけている。`, [{ lines: [calc0(`${p(m)}×${p(n)}`), calc(`${rep(m)}×${rep(n)}`), calc(p(m + n))] }, { text: `指数は、$${v}$ が**何こあるか**を表す数。だから、たした $${m + n}$ が新しい指数になるよ。` }], m * n !== m + n ? `指数どうしをかけて $${p(m * n)}$ としないように。` : undefined);
}

/* ---- やってみるの問い ---- */

/** 選択肢の式どうしが、いつも同じ値になるか */
export function sameValue(a: string, b: string): boolean {
  const val = (s: string, k: number): number => {
    const e = parseE(nodesOf(s.replace(/\$/g, '')), { what: '', vars: LETTERS });
    const env = Object.fromEntries([...LETTERS].map((c, i) => [c, 1.3 + ((i * 7 + k * 3) % 11) * 0.37]));
    return evalE(e, env);
  };
  try {
    return [1, 2, 3].every((k) => {
      const x = val(a, k),
        y = val(b, k);
      return Math.abs(x - y) <= 1e-9 * Math.max(1, Math.abs(x));
    });
  } catch {
    return false;
  }
}
const D = (s: string): string => `$${s}$`;
/** [3/2]b のように、分数のうしろに文字を書く形。[3/2b] と、読み上げの文が同じにならないように、うすい空きを入れる */
const beside = (n: number, d: number, l: string): string => `[${n}/${d}]${l ? `"\u2009"${l}` : ''}`;
function quizPow(f: MonoFac): Quiz[] {
  const g = { ...f, raw: undefined },
    ok = powed(g),
    show = (x: MonoFac): string => D(facMx({ ...x, par: false }, true));
  const n = f.pow;
  const src = facMx({ ...g, par: g.par || g.neg }, true);
  const flip = { ...ok, neg: !ok.neg };
  return choose(`$${src}$ を計算すると、どれ？`, show(ok), [
    (f.neg || f.out) && [show(flip), f.out && !f.neg ? 'かっこの外の $-$ は、2乗しないよ。そのまま残そう' : `$-$ も、かっこの中にあるよ。$-$ を ${n} 回かけると、符号はどうなる？`],
    f.n.v > 1 && [show({ ...ok, n: { ...ok.n, v: f.n.v } }), `指数は、かっこの中の数 $${f.n.v}$ にもかかるよ`],
    f.n.v > 1 && [show({ ...ok, n: { ...ok.n, v: f.n.v * n } }), `$${f.n.v}×${n}$ ではなく、$${f.n.v}$ を ${n} 回かけよう`],
    f.up.length > 0 && [show({ ...ok, up: f.up }), '指数は、文字にもかかるよ'],
    f.d.v > 1 && [show({ ...ok, d: f.d }), '分母も、同じ回数だけかけよう'],
  ], undefined, sameValue);
}
const quizSign = (neg: boolean, k: number): Quiz[] => [
  {
    q: '答えの符号は、どっち？',
    ok: neg ? '$-$（マイナス）' : '$+$（プラス）',
    ng: [{ a: neg ? '$+$（プラス）' : '$-$（マイナス）', why: `$-$ のついた式の個数を、数えてみよう${k > 1 ? '。わる式の $-$ も数えるよ' : ''}` }],
  },
];
function quizInv(f: MonoFac): Quiz[] {
  const g = { ...f, neg: false, par: false, raw: undefined },
    src = facMx(g, true),
    L = lets(g.up, null);
  const inv = facMx({ ...g, n: g.d, d: g.n, up: g.dn, dn: g.up, over: true }, true);
  return choose(`$${src}$ の逆数は、どれ？`, D(inv), [
    g.up.length > 0 && g.d.v > 1 && [D(beside(g.d.v, g.n.v, L)), `$${L}$ は、分子にのっているよ。ひっくり返すと、どこへ行く？`],
    g.up.length > 0 && g.d.v === 1 && g.n.v > 1 && [D(beside(1, g.n.v, L)), '文字も、わる式のなかま。いっしょに分母へ行くよ'],
    g.d.v > 1 && [D(`[${g.n.v === 1 ? '' : g.n.v}${L || (g.n.v === 1 ? '1' : '')}/${g.d.v}]`), 'もとの式のままだよ。分母と分子を入れかえよう'],
    g.d.v > 1 && [D(`[${g.n.v}/${g.d.v}${L}]`), '数の分母と分子も、入れかえよう'],
    [D(`-${inv}`), '逆数にしても、符号は変わらないよ'],
  ], undefined, sameValue);
}
function quizBig(s: Extract<St, { k: 'big' }>, before: readonly MonoFac[]): Quiz[] {
  const ok = stMx(s, null),
    sg = s.neg ? '-' : '';
  const strip = (a: { n: MNum; ts: MLet[] }[]): { n: MNum; ts: MLet[] }[] => a.filter((x) => x.n.v !== 1 || x.ts.length > 0);
  const T = strip(s.tops),
    B = strip(s.bots);
  const show = (t: typeof T, b: typeof B): string => D(stMx({ k: 'big', neg: s.neg, tops: t.length ? t : [{ n: { id: 'q', v: 1 }, ts: [] }], bots: b.length ? b : [{ n: { id: 'q', v: 1 }, ts: [] }] }, null));
  const mul = before.length > 2;
  return choose('1つの分数にまとめると、どれ？', D(ok), [
    mul && T.length > 1 && [show(T.slice(0, 1), [...B, ...T.slice(1)]), '分母に行くのは、÷ のついた式だけ。× の式は、分子のまま'],
    [show(B, T), 'わる式が、下（分母）に行くよ'],
    B.length > 0 && B[0].ts.length > 0 && [show([...T, { n: { id: 'q', v: 1 }, ts: B[0].ts }], [{ n: B[0].n, ts: [] }, ...B.slice(1)]), 'わる式の文字も、数といっしょに分母へ行くよ'],
    [D(`${sg ? '' : '-'}${ok.replace(/^-/, '')}`), sg ? 'さきに決めた符号を、そのまま使おう' : '負の数は、どこにも無いよ'],
  ], undefined, sameValue);
}
function quizEnd(r: MonoRes, prev: St, q: string): Quiz[] {
  const show = (x: Partial<MonoRes>): string => D(resMx({ ...r, ...x }, null, 'z'));
  const vs = Object.keys(r.up);
  const big = vs.find((v) => r.up[v] > 1);
  const ng: ([string, string] | null)[] = [];
  if (prev.k === 'mul') {
    const vals = prev.ns.map((n) => n.v);
    const sum = vals.reduce((a, b) => a + b, 0);
    const v = big;
    if (v) {
      const k = prev.per.filter((g) => g[0].v === v).map((g) => g.length),
        p = k.reduce((a, b) => a * b, 1);
      if (k.length > 1) ng.push([show({ up: { ...r.up, [v]: p === r.up[v] ? 1 : p } }), `$${v}$ は、ぜんぶで何こある？ 個数を数えよう`]);
    }
    /* −8×b のように、かける数が 1 だけのときは、たすまちがいは起きない */
    if (prev.ns.filter((n) => n.v !== 1).length > 1 && sum !== r.n) ng.push([show({ n: sum }), '数どうしは、たすのではなく、かけるよ']);
    ng.push([show({ neg: !r.neg }), 'マイナスの個数を、数えてみよう']);
    if (vs.length > 1) ng.push([show({ up: { [vs[0]]: 1 } }), '文字を、かき忘れていないかな']);
    ng.push([show({ n: r.n + 1 }), '数のかけ算を、たしかめよう']);
  } else {
    const cut = prev.k === 'un' ? prev.tl.find((t) => t.cut) : undefined;
    if (cut) ng.push([show({ up: { ...r.up, [cut.v]: (r.up[cut.v] ?? 0) + 1 } }), `分母の $${cut.v}$ と、分子の $${cut.v}$ 1つが、ペアで消えるよ`]);
    if (big) ng.push([show({ up: { ...r.up, [big]: r.up[big] - 1 } }), `消えずに残った $${big}$ は、何こある？`]);
    if (Object.keys(r.dn).length) ng.push([show({ up: { ...r.up, ...r.dn }, dn: {} }), '消えずに残った分母の文字は、分母のまま']);
    if (r.d > 1) ng.push([show({ n: r.n * r.d, d: 1 }), '分母に残った数も、わすれずに書こう']);
    ng.push([show({ neg: !r.neg }), r.neg ? '符号は $-$。書き忘れないように' : '答えの符号は、$+$ のままだよ']);
    ng.push([show({ n: r.n * 2 }), '残った数だけを、かけ合わせよう']);
  }
  return choose(q, D(r.mx), ng, undefined, sameValue);
}

/* ---- 手をならべる ---- */

export interface MonoOpt {
  /** 式を行にする（calc など） */
  line: (mx: string) => Line;
  /** monoPic(ex)。省くと図なし */
  pic?: MonoPic | null;
  /** やってみるの問いを出すか（省くと出す） */
  quiz?: boolean;
  /** 「なぜ？」を出すか（省くと出す） */
  why?: boolean;
}
/** 単項式の乗除を、最後まで計算する（はじめの行は、呼ぶ前に出しておく） */
export function monoCalc(b: Builder, ex: MonoEx, o: MonoOpt): MonoRes {
  const plan = planOf(ex),
    p = penOf(ex.vars),
    pic = o.pic ?? null;
  const fits = (m: string): boolean => lineMinWidth(o.line(m)) <= MAX_EM;
  const line = (s: St): Line => {
    const m = stMx(s, p);
    if (fits(m)) return o.line(m);
    /* x×x×x… が長いときは、x^3 の形のまま約分する */
    const f = stMx(s, p, true);
    if (!fits(f)) throw err('とちゅうの式が長くなりすぎて、画面に入りません。式を2つに分けて入れてください');
    return o.line(f);
  };
  let shown = pic ? pic.first : null;
  const shot = (s: St): Pick<StepOpt, 'fig' | 'tween' | 'ms'> => {
    if (!pic || !shown) return {};
    const fig = pic.at(s),
      a = shown;
    shown = fig;
    return { fig, tween: passing(a, [[fig, 1]]), ms: 1100 };
  };
  const ask = (q: Quiz[]): void => {
    if (o.quiz !== false && q.length) b.ask(q);
  };
  const w = (x: Why): { why?: Why } => (o.why === false ? {} : { why: x });
  let prev: St = plan.first;
  const has = (m: Move): boolean => plan.steps.some((s) => s.m === m);
  const negN = (s: St): number => (s.k === 'row' ? s.fs.filter((f) => f.neg).length : 0);
  const list = (fs: readonly MonoFac[]): string => fs.map((f) => D(facMx({ ...f, par: false }, true))).join(' と ');
  for (let i = 0; i < plan.steps.length; i++) {
    const { m, s } = plan.steps[i];
    /* ほどくと1行に入らない手は、とばす */
    if (m === 'pow1' && !fits(stMx(s, p))) continue;
    const before = prev;
    const rowOf = (x: St): readonly MonoFac[] => (x.k === 'row' ? x.fs : []);
    switch (m) {
      case 'tidy': {
        const dec = rowOf(before).some((f) => f.raw?.includes('.'));
        b.add(line(s), {
          label: dec ? '小数を分数になおす' : '書き方をととのえる',
          goal: '計算しやすい書き方になおす',
          desc: rowOf(before)
            .map((f, j) => (f.raw === undefined ? '' : `$${f.raw}$ は $${facMx(rowOf(s)[j], true)}$`))
            .filter(Boolean)
            .join('、'),
          ...shot(s),
          ...w(dec ? why('なぜ、分数になおすの？', '分数にすると、わり算を逆数のかけ算になおせて、**約分**も使える。', [{ lines: calc0('0.5=[5/10]=[1/2]') }]) : why('なぜ、書き方をととのえるの？', '係数の 1 をはぶいたり、分数を約分したりしておくと、あとの計算がらくになる。', [{ lines: calc0('1a=a') }])),
        });
        break;
      }
      case 'pow1':
      case 'pow2': {
        const src = (i && has('tidy') ? rowOf(plan.steps.find((q) => q.m === 'tidy')!.s) : rowOf(plan.first)).filter((f) => f.pow > 1);
        const main = src.find((f) => f.neg) ?? src[0];
        const d2 = src.map((f) => `$${facMx({ ...f, par: true, out: false }, true)}=${facMx(powed({ ...f, out: false }), true)}$`).join('、');
        if (m === 'pow1' || !b2(plan, 'pow1', p, fits)) {
          b.group({ label: '累乗を計算する', goal: 'かっこの累乗を、先に計算する', desc: d2 });
          ask(quizPow(main));
        }
        if (m === 'pow1') b.step(line(s), { label: '累乗をほどく', desc: src.map((f) => `$${facMx({ ...f, par: true }, true)}$ は、$(${facMx({ ...f, pow: 1, par: false }, true)})$ を ${f.pow} 回かけること`).join('。'), ...shot(s), ...w(whyPow(main)) });
        else b.step(line(s), { label: 'かけて、まとめる', desc: `${d2}${src.some((f) => f.out) ? '。かっこの外の $-$ は、そのまま残る' : ''}`, ...shot(s), ...(b2(plan, 'pow1', p, fits) ? {} : w(whyPow(main))) });
        break;
      }
      case 'split': {
        const ls = s.k === 'mul' ? s.ls : [];
        const dup = [...new Set(ls.map((t) => t.v))].find((v) => ls.filter((t) => t.v === v).length > 1);
        const fs = rowOf(before),
          one = fs.find((f) => f.up.length),
          two = [...fs].reverse().find((f) => f.up.length && f !== one);
        b.add(line(s), {
          label: '数と文字に分ける',
          goal: '数どうし、文字どうしを集める',
          desc: dup ? `数を前に、文字をうしろに集める。$${lets(ls.filter((t) => t.v === dup), null)}$ は、$${dup}$ が ${ls.filter((t) => t.v === dup).length} こ` : '数を前に、文字をうしろに集める',
          ...shot(s),
          ...w(one && two ? whyMul(one.n.v, two.n.v, one.up[0].v, two.up[0].v) : whyMul(3, 2, ls[0]?.v ?? 'a', ls[1]?.v ?? 'b')),
        });
        ask(quizSplit(s, before, sameValue));
        break;
      }
      case 'sign': {
        const k = negN(before),
          neg = s.k === 'row' && !!s.sign;
        b.add(line(s), {
          label: '符号を決める',
          goal: '負の数の個数を数えて、答えの符号を決める',
          desc: `$-$ のついた式は ${k} つ。${k % 2 ? '奇数' : '偶数'}個だから、答えの符号は $${neg ? '-' : '+'}$`,
          ...shot(s),
          ...w(whySign(k)),
        });
        ask(quizSign(neg, k));
        break;
      }
      case 'over':
      case 'inv': {
        const src = has('over') ? rowOf(m === 'over' ? before : plan.steps[i - 2]?.s ?? plan.first) : rowOf(before);
        const divs = src.filter((f) => f.o === '/'),
          main = divs.find((f) => f.d.v > 1 && f.up.length) ?? divs.find((f) => f.up.length) ?? divs[0];
        const inv = (f: MonoFac): string => facMx({ ...f, neg: false, par: false, n: f.d, d: f.n, up: f.dn, dn: f.up, over: true }, true);
        if (m === 'over' || !has('over')) {
          b.group({ label: 'わる式を逆数にする', goal: 'わり算を、逆数のかけ算になおす', desc: divs.map((f) => `$÷${facMx({ ...f, par: false, neg: false }, true)}$ は $×${inv(f)}$`).join('、') });
          ask(quizInv(main));
        }
        if (m === 'over') b.step(line(s), { label: '文字を分子にのせる', desc: divs.filter((f) => f.d.v > 1 && f.up.length && !f.over).map((f) => `$${facMx({ ...f, neg: false, par: false }, true)}$ は $${facMx({ ...f, neg: false, par: false, over: true }, true)}$ と同じ`).join('、'), ...shot(s), ...w(whyInv(main)) });
        else b.step(line(s), { label: '逆数をかける', desc: `÷ を × に変えて、分母と分子を入れかえる。${divs.some((f) => f.up.length) ? '文字は分母へ行く' : ''}`, ...shot(s), ...(has('over') ? {} : w(whyInv(main))) });
        break;
      }
      case 'big': {
        const fs = rowOf(before),
          dv = fs.filter((f) => f.o === '/');
        b.add(line(s), {
          label: '1つの分数にまとめる',
          goal: '上と下を見くらべられるように、分数の形にする',
          desc: dv.length ? `わる式の ${list(dv)} を、分母に書く` : '分子どうし、分母どうしを、かけ算でつなぐ',
          ...shot(s),
          ...w(whyFrac(ex.fs.length > 2 && ex.fs.some((f) => f.o === '/'))),
        });
        if (s.k === 'big') ask(quizBig(s, ex.fs));
        break;
      }
      case 'un':
      case 'cutn':
      case 'cutl': {
        const u = s as Extract<St, { k: 'un' }>;
        const cn = u.tn.some((n) => n.to !== n.v),
          cl = u.tl.some((t) => t.cut);
        if (m === 'un' || (m === 'cutn' && !has('un')) || (m === 'cutl' && !has('un') && !has('cutn'))) {
          b.group({ label: cn || cl ? '約分する' : 'かけ算の形にほどく', goal: cn || cl ? '上と下の、同じものを消す' : '数と文字に、分けてならべる', desc: cn && cl ? '数どうし、文字どうしを約分する' : cn ? '数どうしを約分する' : cl ? '上と下の同じ文字を、1つずつ消す' : '数を前に、文字をうしろにならべる' });
          if (cn || cl) ask(quizEnd(plan.res, u, '約分して計算すると、どれ？'));
        }
        const cv = [...new Set(u.bl.filter((t) => t.cut).map((t) => t.v))];
        if (m === 'un') b.step(line(s), { label: '数と文字にほどく', desc: pw(u) ? `$${pw(u)!.a}$ は $${pw(u)!.b}$。数を前に、文字をうしろに` : '数を前に、文字をうしろにならべる', ...shot(s), ...(cn || cl ? {} : w(whyFrac(false))) });
        else if (m === 'cutn') {
          const a = u.tn.find((n) => n.to !== n.v)!,
            z = u.bn.find((n) => n.to !== n.v)!;
          b.step(line(s), { label: '数を約分する', desc: u.tn.filter((n) => n.to !== n.v).length === 1 && u.bn.filter((n) => n.to !== n.v).length === 1 ? `$${a.v}$ と $${z.v}$ を、どちらも $${gcd(a.v, z.v)}$ でわる` : '上の数と下の数を、同じ数でわる', ...shot(s), ...(cl ? {} : w(whyCut(ex.vars[0] ?? null))) });
        } else
          b.step(line(s), {
            label: '文字を約分する',
            desc: `上と下の ${cv.map((v) => `$${v}$ を ${u.bl.filter((t) => t.cut && t.v === v).length} こ`).join('、')}ずつ消す`,
            ...shot(s),
            ...w(whyCut(cv[0])),
          });
        break;
      }
      case 'end': {
        const r = plan.res;
        const cut = before.k === 'un' && (has('cutn') || has('cutl'));
        const ls = before.k === 'mul' ? before.ls : before.k === 'un' ? before.tl.filter((t) => !t.cut) : [];
        const dup = [...new Set(ls.map((t) => t.v))].find((v) => ls.filter((t) => t.v === v).length > 1);
        const ks = before.k === 'mul' && dup ? before.per.filter((g) => g[0].v === dup).map((g) => g.length) : [];
        const zero = r.n === 0;
        const merge: Record<string, string[]> = {};
        if (s.k === 'end' && (before.k === 'mul' || before.k === 'un')) {
          const ns = before.k === 'mul' ? before.ns.filter((n) => n.v !== 1 || n.neg) : before.tn.filter((n) => n.to !== 1 || !cut);
          if (r.n !== 1 || !Object.keys(r.up).length) merge[`${s.id}n`] = ns.map((n) => n.id);
          for (const v of Object.keys(r.up)) merge[`${s.id}u${v === 'π' ? 'pi' : v}`] = ls.filter((t) => t.v === v).map((t) => t.id);
        }
        b.add(o.line(stMx(s, p)), {
          label: zero ? '0 をかけると 0' : cut ? '残ったものをかける' : 'かけて、まとめる',
          goal: zero ? '0 がある式の答えを考える' : cut ? '消えずに残ったものだけで、答えを書く' : '数の積に、文字の積をつなげる',
          desc: zero ? '$0$ に何をかけても、$0$ になる' : descEnd(before, r),
          ...(Object.keys(merge).length ? { merge } : {}),
          ...shot(s),
          ...w(
            zero
              ? why('なぜ、0 になるの？', '$0$ が何こあっても、あわせて $0$。だから、何をかけても $0$ になる。', [{ lines: calc0('0×5=0') }])
              : dup && ks.length > 1
                ? whyExp(dup, ks[0], ks[1])
                : why('答えは、どんな順に書くの？', '**符号 → 数 → 文字（abc の順）** に書く。同じ文字がいくつもあるときは、指数で書く。', [{ lines: [calc0('b×3×a×(-1)×a'), calc('-3a^2b')] }, { text: `答えの $${r.mx}$ も、この順になっているよ。` }], '数が 1 のときは、1 を書かない。'),
          ),
        });
        if (zero) ask(choose('この式の答えは、どれ？', '$0$', [['$1$', '0 をかけると、どうなるかな'], [D(ex.vars[0] ?? '-1'), '0 が何こあっても、あわせて 0 だよ']]));
        else if (!cut) ask(quizEnd(r, before, '計算すると、どれ？'));
        break;
      }
    }
    prev = s;
  }
  return plan.res;
}
/** その手が、行として出ているか（長すぎて、とばしていないか） */
const b2 = (plan: Plan, m: Move, p: Paint, fits: (s: string) => boolean): boolean => plan.steps.some((s) => s.m === m && fits(stMx(s.s, p)));
/** ほどいた累乗の、説明に使う1つ */
function pw(u: Extract<St, { k: 'un' }>): { a: string; b: string } | null {
  for (const l of [u.tl, u.bl])
    for (const v of new Set(l.map((t) => t.v))) {
      const n = l.filter((t) => t.v === v).length;
      if (n > 1 && n <= 5) return { a: `${v}^{${n}}`, b: Array.from({ length: n }, () => v).join('×') };
    }
  return null;
}
function descEnd(s: St, r: MonoRes): string {
  const sg = (n: MNum & { neg: boolean }, i: number): string => (n.neg ? (i ? `(-${n.v})` : `-${n.v}`) : String(n.v));
  if (s.k === 'mul') {
    const ns = s.ns.filter((n) => n.v !== 1 || n.neg);
    const num = ns.length > 1 ? `$${ns.map(sg).join('×')}=${r.neg ? '-' : ''}${r.n}$` : '';
    const L = lets(s.ls, null, true);
    const let2 = s.ls.length > 1 ? `$${s.ls.length <= 6 ? s.ls.map((t) => t.v).join('×') : s.per.map((g) => lets(g, null)).join('×')}=${L}$` : '';
    return [num, let2].filter(Boolean).join('、') || '数と文字を、つなげて書く';
  }
  if (s.k === 'un') {
    const up = s.tn.map((n) => (s.show ? n.to : n.v)).filter((n) => n !== 1);
    const L = resMx({ neg: false, n: 1, d: 1, up: r.up, dn: {} }, null, 'z');
    return `上に残ったのは、${[up.length ? `数の $${up.join('×')}$` : '', Object.keys(r.up).length ? `文字の $${L}$` : ''].filter(Boolean).join(' と、') || '$1$ だけ'}${r.d > 1 || Object.keys(r.dn).length ? '。下に残ったものは、分母に書く' : ''}`;
  }
  return '数と文字を、つなげて書く';
}
function quizSplit(s: St, before: St, same: (a: string, b: string) => boolean): Quiz[] {
  if (s.k !== 'mul' || before.k !== 'row') return [];
  const flat = stMx(s, null).length > 34;
  const show = (x: Extract<St, { k: 'mul' }>): string => D(stMx(x, null, flat));
  const k = s.ns.findIndex((n) => n.neg),
    dup = s.ls.findIndex((t, i) => i > 0 && s.ls[i - 1].v === t.v);
  const drop = (i: number): Extract<St, { k: 'mul' }> => ({ ...s, ls: s.ls.filter((_, j) => j !== i), per: s.per.map((g) => g.filter((t) => t.id !== s.ls[i]?.id)).filter((g) => g.length) });
  return choose('数と文字に分けると、どれ？', show(s), [
    k >= 0 && [show({ ...s, ns: s.ns.map((n, i) => (i === k ? { ...n, neg: false } : n)) }), '数についている $-$ も、いっしょに動かそう'],
    dup > 0 && [show(drop(dup)), `$${s.ls[dup].v}$ が何こあるか、もう一度数えよう`],
    s.ns.length > 1 && [D(show(s).replace(/\$/g, '').replace('×', '+')), '項はぜんぶ、かけ算でつながっているよ'],
    s.ls.length > 0 && [show(drop(s.ls.length - 1)), '文字が1つ、たりないよ'],
  ], undefined, same);
}

/* ---- たしかめ ---- */

/** 文字に数を入れて、もとの式と答えをくらべる文 */
export function monoCheck(ex: MonoEx, r: MonoRes): string {
  if (!ex.vars.length) return `もとの式を左から順に計算しても、$${r.mx}$ になる`;
  const vars = ex.vars.filter((v) => v !== 'π');
  const hit = pickEnv(vars, (env) => {
    /* 負の数や、大きくなりすぎる数は、できるだけ使わない */
    if (vars.some((v) => env[v].n < 0)) return Q(99999);
    try {
      return evalMono(ex, { ...env, π: Q(3) });
    } catch {
      return Q(99998);
    }
  });
  if (!hit || hit.v.n >= 99998 || ex.vars.includes('π')) return '答えに、わった式をかけて（かけた式でわって）、もとにもどるかを見てみよう';
  const pw2 = (o: Record<string, number>): Rat => Object.keys(o).reduce((s, v) => Array.from({ length: o[v] }).reduce<Rat>((t) => qmul(t, hit.env[v]), s), Q1);
  const v2 = qmul(r.c, qdiv(pw2(r.up), pw2(r.dn)));
  if (!qeq(v2, hit.v)) throw new Error('単項式の計算が合わない');
  return `${hit.text} を入れて、くらべよう。\nもとの式は $${nMx(hit.v)}$、答えの $${r.mx}$ も $${nMx(v2)}$ で、同じ！`;
}
