/* 打った式を、「1手ずつ変えていける形」の木にする。画面には依存しない。
 *
 * 途中式の1手は、木の一部を書きかえて、式ぜんぶを書き直すだけ。部品（項・かける数・かっこ・分数の線）に id があるので、
 * 変わらない所はその場に残り、変わった所だけが動いて見える。
 *
 *   Sum   項やかたまりの、たし算のならび
 *   Tm    1つの項（3x、−5、[2x/3]）。raw は「まだ計算していない見た目」（(5+2)x や、打ったままの 1x）
 *   Prod  かけ算・わり算のかたまり。3x×(−4)、2(3x−1)、(9x−6)÷3、[2x−1/3]、−(x−5)
 *           NFac 数や文字の項 ／ GFac （ ）に入った式 ／ FFac 分子が式になっている分数 */
import { Q, Q1, gcd, qdiv, qeq, qmul, qneg, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { term1, termMx, tid, type Group, type Item, type Term } from '../../kit/algebra.ts';
import { eMx, unpar, varsOf, type E } from '../../math/ast.ts';
import type { TermKind } from '../../math/m.ts';
import { nMx } from '../../math/num.ts';
import { monoDeg, monoKey, norm, pmul, toPoly, type Mono, type Poly } from '../../math/poly.ts';

export type Op = '' | '*' | '/';
export type Look = (m: Mono) => TermKind;
export interface Tm extends Term {
  raw?: string;
  /** 0 の項の前が − だった（x−0 を、x＋0 と書いてしまわないため） */
  neg0?: boolean;
}
export interface NFac {
  k: 'n';
  id: string;
  o: Op;
  c: Rat;
  m: Mono;
  dec?: boolean;
  over?: boolean;
  /** (−4) のように、かっこに入っている */
  par?: boolean;
  /** かける数・わる数。札にせず、赤で書く */
  hot?: boolean;
  raw?: string;
  /** 分数のとき、分子と分母の id（逆数にすると、上下が入れかわって動く） */
  up?: string;
  dn?: string;
}
export interface GFac {
  k: 'g';
  id: string;
  o: Op;
  a: Sum;
}
export interface FFac {
  k: 'f';
  id: string;
  o: Op;
  a: Sum;
  d: number;
  /** 途中だけの、分母の見た目（約分の線） */
  dn?: string;
}
export type Fac = NFac | GFac | FFac;
export interface Prod {
  k: 'p';
  id: string;
  s: 1 | -1;
  fs: Fac[];
  /** 途中だけの見た目（約分の線など） */
  raw?: string;
}
export type Nd = Tm | Prod;
export interface Sum {
  a: Nd[];
  /** 共通の部品（fracexp など）が書いた式を、そのまま置くとき */
  raw?: string;
}

const err = (m: string): UserError => new UserError(m);

/* ---- 読む ---- */

const hasDec = (e: E): boolean => {
  switch (e.k) {
    case 'n':
      return e.f === 'd';
    case '+':
      return e.a.some((t) => hasDec(t.e));
    case '*':
      return e.a.some((t) => hasDec(t.e));
    case '(':
      return hasDec(e.e);
    case '/':
      return hasDec(e.n) || hasDec(e.d);
    default:
      return false;
  }
};
/** 項が2つ以上ならんでいるか（かっこ・かけ算の中もふくむ） */
const isSum = (e: E): boolean => {
  const x = unpar(e);
  if (x.k === '+') return x.a.length > 1 || x.a.some((t) => isSum(t.e));
  if (x.k === '*') return x.a.some((t) => isSum(t.e));
  if (x.k === '/') return isSum(x.n) || isSum(x.d);
  return false;
};
const hasFrac = (e: E): boolean => (e.k === '/' ? varsOf(e).length > 0 : e.k === '*' ? e.a.some((t) => hasFrac(t.e)) : e.k === '+' ? e.a.some((t) => hasFrac(t.e)) : e.k === '(' ? hasFrac(e.e) : false);

/** 1つの項（数・文字・3x・[x/3] など）を読む */
function mono(e: E, what: string): { c: Rat; m: Mono; dec?: boolean; over?: boolean } {
  let p: Poly;
  if (e.k === '/' && varsOf(e.d).length) throw err('分母に文字がある分数は、ここではあつかえません。分母は数にしてください');
  try {
    p = toPoly(e);
  } catch (x) {
    if (x instanceof UserError) throw x;
    throw err(`${what}の形を確認してください`);
  }
  const c = p.length ? p[0].c : Q(0),
    m = p.length ? p[0].m : {};
  const dec = hasDec(e);
  return { c, m, ...(dec ? { dec } : {}), ...(!dec && hasFrac(e) && monoDeg(m) ? { over: true } : {}) };
}
/** 正しい書き方にしたときの見た目 */
const tidyMx = (x: { c: Rat; m: Mono; dec?: boolean; over?: boolean }): string => termMx({ k: 't', id: '', ...x });

function facsOf(x: E, what: string): Fac[] {
  const parts: { o: Op; es: E[] }[] = [];
  const soft = (e: E): boolean => e.k === 'n' || e.k === 'v' || e.k === '^' || (e.k === '/' && !isSum(e));
  for (const t of x.k === '*' ? x.a : [{ o: '' as Op, e: x }]) {
    const last = parts[parts.length - 1];
    if (t.o === '' && last && soft(t.e) && last.es.every(soft)) last.es.push(t.e);
    else parts.push({ o: t.o, es: [t.e] });
  }
  return parts.map(({ o, es }): Fac => {
    const e: E = es.length > 1 ? { k: '*', a: es.map((q) => ({ o: '' as const, e: q })) } : es[0];
    const id = tid('f');
    if (e.k === '(') {
      const inn = unpar(e);
      if (isSum(inn) || (inn.k === '*' && inn.a.some((t) => t.o !== ''))) return { k: 'g', id, o, a: sumOf(inn, what) };
      const v = mono(inn, what),
        raw = eMx(inn);
      return { k: 'n', id, o, ...v, par: true, ...(raw !== tidyMx(v) ? { raw } : {}) };
    }
    if (e.k === '/' && isSum(e.n)) {
      if (isSum(e.d) || varsOf(e.d).length) throw err('分数の分母は、数だけにしてください');
      const d = toPoly(e.d)[0]?.c;
      if (!d || d.d !== 1 || d.n < 1) throw err('分数の分母は、正の整数にしてください');
      return { k: 'f', id, o, a: sumOf(unpar(e.n), what), d: d.n };
    }
    const v = mono(e, what),
      raw = eMx(e);
    return { k: 'n', id, o, ...v, ...(raw !== tidyMx(v) ? { raw } : {}) };
  });
}
function ndOf(x: E, s: 1 | -1, plus: boolean, what: string): Nd {
  const fs = facsOf(x, what);
  const f = fs[0];
  if (fs.length === 1 && f.k === 'n' && !f.par) {
    const raw = f.raw ?? (plus ? tidyMx(f) : undefined);
    return { ...term1(s < 0 ? qneg(f.c) : f.c, f.m, !!f.dec), ...(f.over ? { over: true } : {}), ...(raw !== undefined ? { raw: (s < 0 ? '-' : plus ? '+' : '') + raw } : {}), ...(s < 0 && f.c.n === 0 ? { neg0: true } : {}) };
  }
  markHot(fs);
  return { k: 'p', id: tid('p'), s, fs };
}
/** かける数・わる数に印をつける。3x×(−4) なら −4、2(3x−1) なら 2 */
export function markHot(fs: Fac[]): void {
  const allN = fs.every((f) => f.k === 'n');
  const base = allN ? Math.max(0, fs.findIndex((f) => f.k === 'n' && monoDeg(f.m) > 0)) : -1;
  fs.forEach((f, i) => {
    if (f.k !== 'n') return;
    if (i !== base && !monoDeg(f.m)) f.hot = true;
    else delete f.hot;
  });
}
export function sumOf(e: E, what: string = '式'): Sum {
  if (e.k !== '+') return { a: [ndOf(e, 1, false, what)] };
  return { a: e.a.map((t) => ndOf(t.e, t.s, !!t.plus, what)) };
}

/* ---- 調べる ---- */

export const single = (n: Nd): n is Tm => n.k === 't';
export const isNum = (f: Fac): f is NFac => f.k === 'n' && monoDeg(f.m) === 0;
/** その式が表す多項式（たしかめ・答え合わせに使う） */
export function polyOf(s: Sum): Poly {
  return norm(s.a.flatMap((n) => polyNd(n).map((t) => ({ ...t }))));
}
export function polyNd(n: Nd): Poly {
  if (n.k === 't') return [{ c: n.c, m: n.m }];
  let p: Poly = [{ c: Q(n.s), m: {} }];
  for (const f of n.fs) {
    if (f.k === 'n') {
      if (f.o === '/') p = p.map((t) => ({ c: qdiv(t.c, f.c), m: t.m }));
      else p = pmul(p, norm([{ c: f.c, m: f.m }]));
      continue;
    }
    const q = polyOf(f.a);
    if (f.o === '/') {
      if (!q.length) throw err('0 でわることはできません。わる数を、0 でない数にしてください');
      p = p.map((t) => ({ c: qdiv(t.c, q[0].c), m: t.m }));
    } else p = pmul(p, f.k === 'f' ? q.map((t) => ({ c: qdiv(t.c, Q(f.d)), m: t.m })) : q);
  }
  return norm(p);
}
/** この単元で解ける式か（だめなら、画面に出せる文で断る） */
export function checkSum(s: Sum): void {
  for (const n of s.a) {
    if (n.k === 't') {
      checkDeg(monoDeg(n.m));
      continue;
    }
    let deg = 0;
    for (const f of n.fs) {
      if (f.k !== 'n') checkSum(f.a);
      const d = f.k === 'n' ? monoDeg(f.m) : Math.max(0, ...polyOf(f.a).map((t) => monoDeg(t.m)));
      if (f.o === '/') {
        if (d) throw err('÷ のうしろに文字がある式は、中2で習います。わる数は、文字の無い数にしてください');
        if (f.k === 'n' ? f.c.n === 0 : !polyOf(f.a).length) throw err('0 でわることはできません。わる数を、0 でない数にしてください');
      }
      deg += d;
    }
    checkDeg(deg);
  }
}
const checkDeg = (d: number): void => {
  if (d > 1) throw err('文字どうしをかけた項（x² や xy）がある式は、中2・中3で習います。3x や −5 のような項だけの式を入れてください');
};
/** 項の数（かっこの中もふくむ） */
export const countTerms = (s: Sum): number => s.a.reduce((a, n) => a + (n.k === 't' ? 1 : n.fs.reduce((b, f) => b + (f.k === 'n' ? 1 : countTerms(f.a)), 0)), 0);
/** 木の中のすべての部品を、順に見る */
export function each(s: Sum, f: (n: Nd, s: Sum) => void): void {
  for (const n of s.a) {
    f(n, s);
    if (n.k === 'p') for (const q of n.fs) if (q.k !== 'n') each(q.a, f);
  }
}

/* ---- 書く ---- */

/** 色つきの札で書く。look が null なら、選択肢や文章に使う、ふつうの式 */
export function sumMx(s: Sum, look: Look | null): string {
  if (s.raw !== undefined) return s.raw;
  if (!s.a.length) return look ? '&c{0}' : '0';
  return s.a.map((n, i) => ndMx(n, i === 0, look)).join('');
}
export function ndMx(n: Nd, first: boolean, look: Look | null): string {
  if (n.k === 't') {
    const v = n.raw ?? (n.neg0 && !first && n.c.n === 0 ? `-${termMx(n)}` : termMx(n));
    if (look) return `&${look(n.m)}@${n.id}{${v}}`;
    return first || v.startsWith('-') || v.startsWith('+') ? v : `+${v}`;
  }
  const body = n.raw ?? facsMx(n, look);
  /* 途中の見た目が − で始まるときは、＋ を書かない（5x−2(…) の形） */
  const sg = n.s < 0 ? '-' : first || (n.raw !== undefined && body.startsWith('-')) ? '' : '+';
  return sg + body;
}
/** まちがいの例：（ ）をつけずに式を入れた形。前の符号や数は、はじめの項にしか、かからない（−3 と x−4 → −3×x−4） */
export function bareMx(s: Sum, k: Rat, sg: '+' | '-' | ''): string {
  const [h, ...r] = s.a.map((n, i) => ndMx(n, i === 0, null));
  const one = qeq(k, Q1);
  const f = h.startsWith('-') && (sg !== '' || !one) ? `(${h})` : h;
  return `${sg}${one ? '' : `${nMx(k)}×`}${f}${r.join('')}`;
}
/** かけ算・わり算のかたまり。かける数・わる数は赤で書く */
export function facsMx(n: Prod, look: Look | null): string {
  return n.fs
    .map((f) => {
      const o = f.o === '*' ? '×' : f.o === '/' ? '÷' : '';
      if (f.k === 'g') return `${o}${look ? `@${f.id}{(${sumMx(f.a, look)})}` : `(${sumMx(f.a, null)})`}`;
      if (f.k === 'f') return `${o}${look ? `@${f.id}B{[${sumMx(f.a, look)}/@${f.id}D{${f.dn ?? f.d}}]}` : `[${sumMx(f.a, null)}/${f.d}]`}`;
      return o + facMx(f, look);
    })
    .join('');
}
/** 数・項の因数1つ */
export function facMx(f: NFac, look: Look | null): string {
  const v = f.raw ?? tidyMx(f),
    par = f.par || (f.c.n < 0 && f.o !== '');
  if (!look) return par ? `(${v})` : v;
  if (!f.hot || monoDeg(f.m)) return par ? `(&${look(f.m)}@${f.id}{${v}})` : `&${look(f.m)}@${f.id}{${v}}`;
  let w = v;
  if (f.up && f.dn && !f.raw && !f.dec) {
    const a = Math.abs(f.c.n),
      s = f.c.n < 0 ? '-' : '';
    w = f.c.d === 1 ? `${s}@${f.up}{${a}}` : `${s}[@${f.up}{${a}}/@${f.dn}{${f.c.d}}]`;
    return par ? `#e{(${w})}` : `#e{${w}}`;
  }
  return par ? `#e{(@${f.id}{${w}})}` : `#e{@${f.id}{${w}}}`;
}

/* ---- 変える ---- */

export const nfac = (c: Rat, o: Op = '', id: string = tid('f'), x: Partial<NFac> = {}): NFac => ({ k: 'n', id, o, c, m: {}, ...(c.n < 0 ? { par: true } : {}), ...x });
export const gfac = (a: Nd[], o: Op = '', id: string = tid('f')): GFac => ({ k: 'g', id, o, a: { a } });
export const prod = (s: 1 | -1, fs: Fac[], id: string = tid('p')): Prod => ({ k: 'p', id, s, fs });
export const tm = (c: Rat, m: Mono, x: Partial<Tm> = {}): Tm => ({ ...term1(c, m), ...x });
/** 項の符号を逆にする。打ったままの書き方（1x や [x/1]）が残っているときは、その前に − を書く */
export function negTm(t: Tm): Tm {
  const r = t.raw;
  return { ...t, c: qneg(t.c), ...(r !== undefined ? { raw: r.startsWith('-') ? r.slice(1) : `-${r.replace(/^\+/, '')}` } : {}), ...(t.c.n === 0 ? { neg0: !t.neg0 } : {}) };
}

/** 項・分数・数×かっこ を、共通の部品（algebra.ts・fracexp.ts）の形にする。できなければ null */
export function itemOf(n: Nd): Item | null {
  if (n.k === 't') return { k: 't', id: n.id, c: n.c, m: n.m, ...(n.dec ? { dec: true } : {}), ...(n.over ? { over: true } : {}) };
  const terms = (s: Sum): Term[] | null => (s.a.length > 1 && s.a.every((t) => t.k === 't') ? s.a.map((t) => itemOf(t) as Term) : null);
  const [f, g] = n.fs;
  const mk = (id: string, c: Rat, ts: Term[] | null, over: boolean, dec: boolean = false): Group | null => (ts ? { k: 'g', id, c: n.s < 0 ? qneg(c) : c, m: {}, ts, ...(over ? { over } : {}), ...(dec ? { dec } : {}) } : null);
  if (n.fs.length === 1) {
    if (f.k === 'g') return mk(f.id, Q1, terms(f.a), false);
    if (f.k === 'f') {
      const t = terms(f.a);
      if (t) return mk(f.id, Q(1, f.d), t, true);
      const h = f.a.a[0];
      /* [2(x−1)/3] の形 */
      if (f.a.a.length === 1 && h.k === 'p' && h.fs.length === 2 && h.fs[0].k === 'n' && isNum(h.fs[0]) && h.fs[1].k === 'g' && h.fs[1].o !== '/') return mk(f.id, qdiv(qmul(Q(h.s), h.fs[0].c), Q(f.d)), terms(h.fs[1].a), true);
    }
    return null;
  }
  if (n.fs.length === 2 && isNum(f) && g.k === 'g' && g.o !== '/') return mk(f.id, f.c, terms(g.a), false, !!f.dec);
  return null;
}
/** 共通の部品の形 → 木 */
export function ndFrom(it: Item): Nd {
  if (it.k === 't') return { ...it };
  const s: 1 | -1 = it.c.n < 0 ? -1 : 1,
    a = Math.abs(it.c.n);
  const inner = it.ts.map((t): Nd => ({ ...t }));
  if (it.over && it.c.d !== 1) return prod(s, [{ k: 'f', id: it.id, o: '', d: it.c.d, a: { a: a === 1 ? inner : [prod(1, [nfac(Q(a)), gfac(inner)])] } }]);
  return a === 1 && it.c.d === 1 ? prod(s, [gfac(inner)]) : prod(s, [nfac(Q(a, it.c.d), '', it.id, it.dec ? { dec: true } : {}), gfac(inner)]);
}
/** 文字の部分が同じ項が、2つ以上あるか */
export const hasLike = (a: readonly Nd[]): boolean => {
  const ks = a.filter(single).map((t) => monoKey(t.m));
  return new Set(ks).size !== ks.length;
};
export const isInt = (s: Sum): boolean => s.a.every((n) => n.k === 't' && n.c.d === 1);
/** 分子の全部の項が、分母でわり切れるか */
export const divides = (s: Sum, d: number): boolean => s.a.length > 0 && s.a.every((n) => n.k === 't' && (n.dec ? true : n.c.d === 1 && gcd(n.c.n, d) === d));
export const same = (a: Rat, b: Rat): boolean => qeq(a, b);
export { nMx };
