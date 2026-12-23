/* 打った式を「1手ずつ書きかえていける形」にする。画面には依存しない。
 *
 *   Term   1つの項。上（up）と下（dn）の、かける数・文字のならび。dn が null なら、分数の線は無い
 *   It     ならびの1つ。前の記号（× ÷ か、省いて何も書かない ''）と、中身
 *   Fac    中身。Num 数 ／ Let 文字（と指数）／ Grp （ ）に入った式 ／ Frc 分数の形の式
 *
 * 数と文字には、ずっと変わらない id をつける。だから、数が前へすべる・文字が分母へおりる、が目で追える。 */
import { Q, Q1, qdiv, qmul, qpow, type Rat } from './rat.ts';
import { UserError, type EdNode } from '../../core/step.ts';
import { evalQ, expOf, parseE, unpar, varsOf, type E } from '../../math/ast.ts';
import { nMx } from '../../math/num.ts';

export type Op = '' | '×' | '÷';
export interface Num {
  k: 'n';
  id: string;
  v: Rat;
  dec?: boolean;
  /** 負の数を、かっこなしで書いてよい（× を省いて、式の先頭に来たとき） */
  open?: boolean;
  /** (+3) のように、+ が書いてある */
  plus?: boolean;
  /** 数の累乗（3^2） */
  e?: number;
  /** 約分の線を引いて、横に書く数 */
  cut?: number;
}
export interface Let {
  k: 'v';
  id: string;
  v: string;
  e: number;
}
export interface Grp {
  k: 'g';
  id: string;
  a: Term[];
  e: number;
  /** 1つだけで置かれているとき、かっこを書かない（分数の線が、かっこの代わりをする） */
  bare?: boolean;
}
export interface Frc {
  k: 'f';
  id: string;
  n: It[];
  d: It[];
}
export type Fac = Num | Let | Grp | Frc;
export interface It {
  o: Op;
  f: Fac;
}
export interface Term {
  id: string;
  s: 1 | -1;
  /** 式の先頭なのに + が書いてある */
  plus?: boolean;
  up: It[];
  dn: It[] | null;
}
export type Sum = Term[];

export const err = (m: string): UserError => new UserError(m);
let seq = 0;
export const nid = (p: string): string => `${p}${(++seq).toString(36)}`;

/** この単元で使える文字（l は 1 と、o は 0 とまちがえやすいけれど、打たれたら受ける） */
export const ABC = 'abcdefghijklmnopqrstuvwxyzπ';

/* ---- 読む ---- */

export const num = (v: Rat, x: Partial<Num> = {}): Num => ({ k: 'n', id: nid('n'), v, ...x });
export const let1 = (v: string, e: number = 1): Let => ({ k: 'v', id: nid('v'), v, e });
/** 符号のついた数1つだけか（(−3)、(+3)、(5)） */
function signedNum(e: E): Num | null {
  if (e.k === 'n') return num(e.v, e.f === 'd' ? { dec: true } : {});
  if (e.k === '+' && e.a.length === 1 && e.a[0].e.k === 'n') {
    const t = e.a[0],
      n = t.e as Extract<E, { k: 'n' }>;
    return num(t.s < 0 ? qmul(n.v, Q(-1)) : n.v, { ...(n.f === 'd' ? { dec: true } : {}), ...(t.s > 0 ? { plus: true } : {}) });
  }
  return null;
}
/** 項が2つ以上ある式か */
const isSum = (e: E): boolean => e.k === '+' && e.a.length > 1;

function facOf(e: E): Fac {
  switch (e.k) {
    case 'n':
      return num(e.v, e.f === 'd' ? { dec: true } : {});
    case 'v':
      return let1(e.v);
    case '^': {
      const n = expOf(e.n, 6);
      if (e.b.k === 'v') return let1(e.b.v, n);
      if (e.b.k === '(' || e.b.k === 'n') {
        const s = signedNum(unpar(e.b));
        if (s) return n > 1 ? { ...s, e: n } : s;
        const inn = unpar(e.b);
        if (isSum(inn)) return { k: 'g', id: nid('g'), a: treeOf(inn), e: n };
        /* (−x)² や (2x)²。式の値では使える。書き方の型では、forms.ts の readForm が断る */
        return { k: 'g', id: nid('g'), a: treeOf(inn), e: n };
      }
      throw err('累乗の形を確認してください');
    }
    case '(': {
      const inn = unpar(e),
        s = signedNum(inn);
      if (s) return s;
      return { k: 'g', id: nid('g'), a: treeOf(inn), e: 1 };
    }
    case '/':
      return { k: 'f', id: nid('f'), n: listOf(e.n), d: listOf(e.d) };
    case '*':
      return { k: 'g', id: nid('g'), a: [termOf(e, 1)], e: 1, bare: true };
    case '+':
      return { k: 'g', id: nid('g'), a: treeOf(e), e: 1, bare: true };
    default:
      throw err('ここでは √ は使えません');
  }
}
/** 分子・分母の中身 */
function listOf(e: E): It[] {
  if (e.k === '+') return [{ o: '', f: { k: 'g', id: nid('g'), a: treeOf(e), e: 1, bare: true } }];
  if (e.k === '*') return e.a.map((t) => ({ o: t.o === '*' ? '×' : t.o === '/' ? '÷' : '', f: facOf(t.e) }));
  return [{ o: '', f: facOf(e) }];
}
function termOf(e: E, s: 1 | -1, plus?: boolean): Term {
  const head = { id: nid('t'), s, ...(plus ? { plus } : {}) };
  if (e.k === '/') return { ...head, up: listOf(e.n), dn: listOf(e.d) };
  return { ...head, up: listOf(e), dn: null };
}
export function treeOf(e: E): Sum {
  if (e.k !== '+') return [termOf(e, 1)];
  return e.a.map((t) => termOf(t.e, t.s, t.plus));
}
/** 欄や記法 → 木。0 をふくむ式・√ など、この単元であつかわないものは断る */
export const readE = (a: readonly EdNode[], what: string): E => parseE(a, { what, vars: ABC, digits: 6 });

/* ---- 書く ---- */

export interface Look {
  /** 色と id をつけるか（つけないものは、選択肢や文の中で使う） */
  pen: boolean;
  /** id はつけずに、文字だけ青くする（図の中の式に使う） */
  hue?: boolean;
  /** 項の中身を、べつのものに置きかえる（まちがいの例を作る） */
  swap?: Map<Term, { s?: 1 | -1; body: string }>;
  /** 中身を、べつの文字列に置きかえる（まちがいの例を作る） */
  fac?: Map<Fac, string>;
  /** 文字のかわりに書くもの（式の値） */
  sub?: Record<string, { v: Rat; dec?: boolean }>;
  /** 文字ごとの色（図の札の色と合わせる）。無いものは青 */
  vpen?: Record<string, string>;
}
export const PLAIN: Look = { pen: false };
export const PEN: Look = { pen: true };

function numMx(f: Num, L: Look, open: boolean): string {
  const neg = f.v.n < 0,
    v = nMx(neg ? Q(-f.v.n, f.v.d) : f.v, f.dec);
  const par = (neg && !open) || (f.plus && !open) || (!!f.e && (f.v.d !== 1 && !f.dec));
  const ex = f.e && f.e > 1 ? `^{${f.e}}` : '';
  if (!L.pen) return par || (neg && ex) ? `(${neg ? '-' : f.plus ? '+' : ''}${v})${ex}` : `${neg ? '-' : ''}${v}${ex}`;
  const body = f.cut !== undefined ? `@${f.id}{~{${v}}{${f.cut}}}` : `@${f.id}{${v}}`;
  const sg = neg ? `@${f.id}m{-}` : f.plus && par ? `@${f.id}m{+}` : '';
  return `#b{${par || (neg && ex) ? `@${f.id}p{(${sg}${body})}` : `${sg}${body}`}${ex}}`;
}
function facMx(f: Fac, L: Look, alone: boolean, open: boolean): string {
  const w = L.fac?.get(f);
  if (w !== undefined) return w;
  switch (f.k) {
    case 'n':
      return numMx(f, L, open && !!f.open);
    case 'v': {
      const ex = f.e > 1 ? `^{${f.e}}` : '',
        c = L.vpen?.[f.v] ?? 'a';
      const s = L.sub?.[f.v];
      if (s) {
        const neg = s.v.n < 0,
          v = nMx(neg ? Q(-s.v.n, s.v.d) : s.v, s.dec),
          par = neg || (f.e > 1 && s.v.d !== 1 && !s.dec);
        if (!L.pen) {
          const s1 = par ? `(${neg ? '-' : ''}${v})${ex}` : v + ex;
          return L.hue ? `#${c}{${s1}}` : s1;
        }
        return `#${c}{${par ? `(${neg ? '-' : ''}@${f.id}{${v}})` : `@${f.id}{${v}}`}${ex}}`;
      }
      return L.pen ? `#${c}{@${f.id}{${f.v}}${ex}}` : L.hue ? `#${c}{${f.v}${ex}}` : f.v + ex;
    }
    case 'g': {
      const inn = sumMx(f.a, L);
      if (f.bare && f.e === 1 && (alone || (f.a.length === 1 && f.a[0].s > 0 && f.a[0].up.every((x) => x.o === '')))) return inn;
      const ex = f.e > 1 ? `^{${f.e}}` : '';
      return (L.pen ? `@${f.id}{(${inn})}` : `(${inn})`) + ex;
    }
    default: {
      const s = `[${listMx(f.n, L)}/${listMx(f.d, L)}]`;
      return L.pen ? `@${f.id}{${s}}` : s;
    }
  }
}
export const listMx = (a: readonly It[], L: Look): string => a.map((x, i) => x.o + facMx(x.f, L, a.length === 1, i === 0)).join('');
/** 項の中身（前の符号は書かない） */
export function bodyMx(t: Term, L: Look): string {
  if (!t.dn) return listMx(t.up, L);
  const s = `[${listMx(t.up, L)}/${listMx(t.dn, L)}]`;
  return L.pen ? `@${t.id}{${s}}` : s;
}
export function sumMx(a: Sum, L: Look): string {
  return a
    .map((t, i) => {
      const w = L.swap?.get(t);
      const s = w?.s ?? t.s;
      const body = w ? w.body : bodyMx(t, L);
      /* 先頭の項の − は、そのまま前につく */
      return (s < 0 ? '-' : i || t.plus ? '+' : '') + body;
    })
    .join('');
}
export const plainOf = (a: Sum): string => sumMx(a, PLAIN);
export const facTxt = (f: Fac): string => facMx(f, PLAIN, false, false);

/* ---- 調べる ---- */

/** 木の中の項を、内がわ（かっこの中）から順に。first は「その式の先頭の項か」、only は「その式の、ただ1つの項か」 */
export interface At {
  t: Term;
  first: boolean;
  only: boolean;
  top: boolean;
}
export function allTerms(a: Sum, top: boolean = true): At[] {
  const out: At[] = [];
  a.forEach((t, i) => {
    const dive = (f: Fac): void => {
      if (f.k === 'g') out.push(...allTerms(f.a, false));
      else if (f.k === 'f') [...f.n, ...f.d].forEach((x) => dive(x.f));
    };
    [...t.up, ...(t.dn ?? [])].forEach((x) => dive(x.f));
    out.push({ t, first: i === 0, only: a.length === 1, top });
  });
  return out;
}
export const lettersIn = (a: readonly It[]): string[] => a.flatMap((x) => (x.f.k === 'v' ? [x.f.v] : x.f.k === 'g' && x.f.a.length === 1 ? lettersIn([...x.f.a[0].up, ...(x.f.a[0].dn ?? [])]) : []));

/** 文字に数を入れたときの値（たしかめに使う。式の木 E のまま計算するので、書きかえの手とは別の計算になる） */
export const valueAt = (e: E, env: Record<string, Rat>): Rat => evalQ(e, env);
/** 記法の式の値 */
export { varsOf, qdiv, qmul, qpow, Q, Q1 };
