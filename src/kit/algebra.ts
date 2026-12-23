/* 文字式と方程式の、共通の手。どの単元でも同じ見た目・同じ動き・同じ言葉で出すために、ここにまとめる。
 * 画面には依存しない。
 *
 *   項の札：   const ts = termsOf('5x-3+2x+8');  cards(ts) → '&x@…{5x}&c@…{-3}…'（x の項は青、数は黄、2つめの文字は緑、2次は赤）
 *   まとめる： collect(b, ts, { line: calc })        同じ文字の項を集める → 1つにまとめる（2まとまり）
 *   かっこ：   const g = itemsOf('3(2x-5)-2(x-4)');  expand(b, g, { line: calc })
 *   方程式：   const E = new LinEq('120x+80(10-x)', '1000');  b.add(E.line(), …);  const x = E.solve(b, { fold: true });
 *
 * 札の id は、行をまたいで同じものを使う。だから、ならべかえも、かっこから出る動きも、自動でつながって見える。 */
import { Q, Q0, Q1, lcm, qabs, qadd, qdecPlaces, qdiv, qeq, qmul, qneg, type Rat } from '../core/rational.ts';
import { UserError } from '../core/step.ts';
import { parseE, type E } from '../math/ast.ts';
import { mWidth, mx, type TermKind } from '../math/m.ts';
import { coefMx, nMx, pMx } from '../math/num.ts';
import { monoDeg, monoKey, monoMx, peq, toPoly, type Mono, type Poly } from '../math/poly.ts';
import { choose, why, type Builder, type Ng, type StepOpt } from './build.ts';
import { calc, calc0, ctr, eq, type Line } from './line.ts';
import type { Quiz, Why } from './theme.ts';
import { nodesOf } from './vals.ts';

/* ---- 項とかっこのまとまり ---- */

/** 1つの項（係数 c、文字の部分 m）。dec は、小数で書く項。over は、[2x/3] のように文字を分子にのせて書く項 */
export interface Term {
  k: 't';
  id: string;
  c: Rat;
  m: Mono;
  dec?: boolean;
  over?: boolean;
}
/** かっこのまとまり c(…)。over なら [(…)/d] の形で書く（c = 1/d か −1/d） */
export interface Group {
  k: 'g';
  id: string;
  c: Rat;
  m: Mono;
  ts: Term[];
  dec?: boolean;
  over?: boolean;
}
export type Item = Term | Group;

let seq = 0;
/** 動きのための、新しい id */
export const tid = (p: string = 'q'): string => `${p}${(++seq).toString(36)}`;
export const term1 = (c: Rat | number, m: Mono = {}, dec: boolean = false, id: string = tid()): Term => ({ k: 't', id, c: typeof c === 'number' ? Q(c) : c, m, ...(dec ? { dec } : {}) });
export const isNumT = (t: Term): boolean => monoDeg(t.m) === 0;

/** 文字の部分 → 札の色。1つめの文字（x、a など）は青、2つめの文字は緑、数は黄、2次の項は赤、ほかはわくだけ */
export function lookOf(vars: readonly string[]): (m: Mono) => TermKind {
  const v = [...vars].sort();
  return (m) => {
    const k = monoKey(m),
      d = monoDeg(m);
    if (!d) return 'c';
    if (d === 1) return k === v[0] + '1' ? 'x' : k === v[1] + '1' ? 'y' : 'b';
    return k === v[0] + '2' ? 'z' : 'b';
  };
}
export const varsOfItems = (its: readonly Item[]): string[] => [...new Set(its.flatMap((t) => [...Object.keys(t.m), ...(t.k === 'g' ? t.ts.flatMap((u) => Object.keys(u.m)) : [])]))].sort();

/** 1つの項の中身（符号つき） */
export const termMx = (t: Term, lead: boolean = true): string => {
  if (t.over && t.c.d !== 1 && monoDeg(t.m)) {
    const a = Math.abs(t.c.n);
    return `${t.c.n < 0 ? '-' : lead ? '' : '+'}[${a === 1 ? '' : a}${monoMx(t.m)}/${t.c.d}]`;
  }
  return coefMx(t.c, monoMx(t.m), lead, !!t.dec);
};
/** 1つの項の札 */
export const card = (t: Term, look: (m: Mono) => TermKind): string => `&${look(t.m)}@${t.id}{${termMx(t)}}`;
/** 札をならべた式（空なら 0） */
export function cards(its: readonly Item[], look: (m: Mono) => TermKind = lookOf(varsOfItems(its))): string {
  if (!its.length) return '&c{0}';
  return its
    .map((t, i) => {
      if (t.k === 't') return card(t, look);
      const neg = t.c.n < 0,
        a = qabs(t.c),
        s = neg ? '-' : i ? '+' : '';
      const inner = t.ts.map((u) => card(u, look)).join('');
      if (t.over) return `${s}[${t.c.n === 1 || t.c.n === -1 ? '' : Math.abs(t.c.n)}${t.c.n === 1 || t.c.n === -1 ? inner : `(${inner})`}/${t.c.d}]`;
      const k = qeq(a, Q1) && monoDeg(t.m) ? monoMx(t.m) : qeq(a, Q1) ? '' : coefMx(a, monoMx(t.m), true, !!t.dec);
      return `${s}${k ? `@${t.id}{${k}}` : ''}(${inner})`;
    })
    .join('');
}
/** 札を使わない、ふつうの式（文章や選択肢の中に） */
export function plainMx(its: readonly Item[]): string {
  if (!its.length) return '0';
  return its
    .map((t, i) => {
      if (t.k === 't') return termMx(t, i === 0);
      const inner = plainMx(t.ts),
        a = qabs(t.c),
        s = t.c.n < 0 ? '-' : i ? '+' : '';
      if (t.over) return `${s}[${a.n === 1 ? inner : `${a.n}(${inner})`}/${t.c.d}]`;
      return `${s}${qeq(a, Q1) ? monoMx(t.m) : coefMx(a, monoMx(t.m), true, !!t.dec)}(${inner})`;
    })
    .join('');
}

/** 式の文字列（記法）→ 項とかっこのまとまり。入れ子のかっこは読まない */
export const itemsOf = (s: string): Item[] => itemsE(parseE(nodesOf(s), { what: '式', vars: LETTERS }));
export function itemsE(e: E, sign: 1 | -1 = 1): Item[] {
  if (e.k === '+') return e.a.flatMap((t) => itemsE(t.e, (t.s * sign) as 1 | -1));
  const sg = (c: Rat): Rat => (sign < 0 ? qneg(c) : c);
  const dec = hasDec(e);
  const sum = (x: E): Term[] | null => {
    if (x.k === '(') return sum(x.e);
    if (x.k !== '+' || x.a.length < 2) return null;
    const r = itemsE(x);
    return r.every((t): t is Term => t.k === 't') ? r : null;
  };
  if (e.k === '(') {
    const s = sum(e.e);
    return s ? [{ k: 'g', id: tid(), c: sg(Q1), m: {}, ts: s }] : itemsE(e.e, sign);
  }
  if (e.k === '/') {
    const s = sum(e.n),
      d = toPoly(e.d);
    if (s && d.length === 1 && !monoDeg(d[0].m)) return [{ k: 'g', id: tid(), c: sg(qdiv(Q1, d[0].c)), m: {}, ts: s, over: true }];
  }
  if (e.k === '*') {
    /* 数や単項式 × (…) の形。かっこは1つだけ */
    const ps = e.a.filter((t) => sum(t.e));
    if (ps.length === 1 && ps[0].o !== '/') {
      let c = Q1;
      const m: Record<string, number> = {};
      let ok = true;
      for (const t of e.a) {
        if (t === ps[0]) continue;
        const p = toPoly(t.e);
        if (p.length !== 1 || (t.o === '/' && monoDeg(p[0].m))) {
          ok = false;
          break;
        }
        c = t.o === '/' ? qdiv(c, p[0].c) : qmul(c, p[0].c);
        for (const k of Object.keys(p[0].m)) m[k] = (m[k] ?? 0) + p[0].m[k];
      }
      if (ok) return [{ k: 'g', id: tid(), c: sg(c), m, ts: sum(ps[0].e)!, ...(e.a.some((t) => t !== ps[0] && hasDec(t.e)) ? { dec: true } : {}) }];
    }
  }
  const p = toPoly(e);
  if (!p.length) return [term1(0)];
  const over = e.k === '/' || (e.k === '*' && e.a.some((t) => t.e.k === '/'));
  return p.map((t) => ({ ...term1(sg(t.c), t.m, dec), ...(over ? { over } : {}) }));
}
/** 小数で打たれた数をふくむか */
function hasDec(e: E): boolean {
  switch (e.k) {
    case 'n':
      return e.f === 'd';
    case 'v':
      return false;
    case '(':
      return hasDec(e.e);
    case 'q':
      return hasDec(e.e);
    case '+':
      return e.a.some((t) => hasDec(t.e));
    case '*':
      return e.a.some((t) => hasDec(t.e));
    case '^':
      return hasDec(e.b);
    case '/':
      return false;
  }
}
/** 項だけの式として読む。かっこのある式は、断る文を出す（使う単元のほうで、先に展開してからわたす） */
export function termsOf(s: string): Term[] {
  const r = itemsOf(s);
  if (!r.every((t): t is Term => t.k === 't')) throw new UserError('ここには、かっこのない式を入れてください（先に、かっこをはずしておこう）');
  return r;
}

/* ---- 同じ文字の項を集めて、まとめる ---- */

/** 文字の部分が同じ項を、となりにならべる（はじめに出てきた順） */
export function gather(ts: readonly Term[]): Term[] {
  const ks = [...new Set(ts.map((t) => monoKey(t.m)))];
  return ks.flatMap((k) => ts.filter((t) => monoKey(t.m) === k));
}
/** 同じ文字の項を1つにする。merge は、まとまる動き（できあがる id → もとの id たち） */
export function sumLike(ts: readonly Term[]): { ts: Term[]; merge: Record<string, string[]> } {
  const out: Term[] = [],
    merge: Record<string, string[]> = {};
  for (const k of [...new Set(ts.map((t) => monoKey(t.m)))]) {
    const g = ts.filter((t) => monoKey(t.m) === k);
    if (g.length === 1) {
      out.push(g[0]);
      continue;
    }
    const c = g.reduce((s, t) => qadd(s, t.c), Q0);
    const n = term1(c, g[0].m, g.some((t) => t.dec));
    if (c.n !== 0) {
      out.push(n);
      merge[n.id] = g.map((t) => t.id);
    }
  }
  if (!out.length) {
    const z = term1(0);
    out.push(z);
    if (ts.length) merge[z.id] = ts.map((t) => t.id);
  }
  return { ts: out, merge };
}
const same = (a: readonly Term[], b: readonly Term[]): boolean => a.length === b.length && a.every((t, i) => t.id === b[i].id);

/** 「5x と −3x」のように、項をならべた文 */
export const listTerms = (ts: readonly Term[]): string => ts.map((t) => `$${termMx(t)}$`).join(' と ');
/** (5−3)x の形。係数のたし算を見せる */
export const coefSum = (g: readonly Term[]): string => {
  const cs = g.map((t, i) => (i ? coefMx(t.c, '', false, !!t.dec) : nMx(t.c, !!t.dec))).join('');
  const l = monoMx(g[0].m);
  return l ? `(${cs})${l}` : cs;
};

export const whyGather = (ts: readonly Term[], g: readonly Term[]): Why =>
  why(
    '項をならべかえてもいいの？',
    '式は「項」のたし算。たし算は、**ならべる順番を変えても**答えが同じ。',
    [
      { lines: [plainLine(ts), plainLine(g)], note: '符号も、項といっしょに動かす' },
      { text: '$5-3$ は $(+5)+(-3)$ のこと。だから $-3$ を $-3$ のまま動かせば、$-3+5$ も同じ答えになるよ。' },
    ],
    '動かすときに、前の符号を置いていかないこと。符号は、うしろの数や文字の持ちもの。',
  );
const plainLine = (ts: readonly Term[]): Line => ctr(plainMx(ts));
export function whyLike(g: readonly Term[], r: Term): Why {
  const l = monoMx(g[0].m);
  if (!l)
    return why('数の項どうしの計算', '数だけの項は、ふつうの**正負の数のたし算**と同じ。', [{ lines: [calc0(plainMx(g)), calc(termMx(r))] }]);
  return why(
    `${plainTxt(l)} の項は、なぜまとめられるの？`,
    /* 文字の部分が ab のときに「aab+bab」と書くと、意味が分からない */
    `分配法則：$${/[ab]/.test(l) ? `m×${l}+n×${l}=(m+n)×${l}` : `a${l}+b${l}=(a+b)${l}`}$。**係数どうし**を計算して、文字はそのまま。`,
    [
      { lines: [calc0(plainMx(g)), calc(coefSum(g)), calc(termMx(r))], note: `$${l}$ が、あわせて何個ぶんあるかを数えている` },
      { text: `$${l}$ の項と数だけの項は、**種類がちがう**ので、まとめられない。` },
    ],
    `$${l}$ の部分は変わらない。$${l}$ を2回たしても、$${l}$ が2乗になったりはしないよ。`,
  );
}
const plainTxt = (l: string): string => l.replace(/\^\{?2\}?/g, '²').replace(/\^\{?3\}?/g, '³');

export interface CollectOpt {
  /** 札のならびを、行にする（ctr・calc・calc0 など） */
  line: (mx: string) => Line;
  look?: (m: Mono) => TermKind;
  /** やってみるの問いを出すか（省くと出す） */
  quiz?: boolean;
  /** 「1つにまとめる」のなぜ？を、その単元の言葉に変える（同じ説明が何度も出ないように、null で消すこともできる） */
  whyLike?: (g: readonly Term[], r: Term) => Why | null;
}
/** 同じ文字の項を集める → まとめる。まとめたあとの項を返す。1手も要らなければ何もしない */
export function collect(b: Builder, ts: readonly Term[], o: CollectOpt): Term[] {
  const look = o.look ?? lookOf(varsOfItems(ts));
  const g = gather(ts);
  const r = sumLike(g);
  if (same(r.ts, ts)) return [...ts];
  if (!same(g, ts)) {
    b.add(o.line(cards(g, look)), {
      label: '同じ文字の項を集める',
      goal: '文字の部分が同じ項を、となりに集める',
      desc: '項は、前の符号といっしょに動かす',
      why: whyGather(ts, g),
      ...(o.quiz === false ? {} : { quiz: quizGather(ts, g) }),
    });
  }
  const big = [...new Set(g.map((t) => monoKey(t.m)))].map((k) => g.filter((t) => monoKey(t.m) === k)).filter((x) => x.length > 1);
  const desc = big.map((x) => `$${plainMx(x)}=${termMx(sumLike(x).ts[0])}$`).join('、');
  const main = big.find((x) => monoDeg(x[0].m)) ?? big[0],
    w = (o.whyLike ?? whyLike)(main, sumLike(main).ts[0]);
  b.add(o.line(cards(r.ts, look)), {
    label: '1つにまとめる',
    goal: '同じ文字の項を計算して、1つにまとめる',
    desc,
    merge: r.merge,
    ...(w ? { why: w } : {}),
    ...(o.quiz === false ? {} : { quiz: quizSum(g, r.ts) }),
  });
  return r.ts;
}
function quizGather(ts: readonly Term[], g: readonly Term[]): Quiz[] {
  /* まちがい：動かした項の符号を、前の項に置いてきてしまう */
  const moved = g.find((t, i) => t.c.n < 0 && i > 0 && ts[i]?.id !== t.id);
  const flip = moved ? g.map((t) => (t.id === moved.id ? { ...t, c: qneg(t.c) } : t)) : null;
  const pos = g.find((t, i) => t.c.n > 0 && i > 0 && ts[i]?.id !== t.id);
  const flip2 = pos ? g.map((t) => (t.id === pos.id ? { ...t, c: qneg(t.c) } : t)) : null;
  return choose('項をならべかえると、どれ？', `$${plainMx(g)}$`, [
    flip && [`$${plainMx(flip)}$`, `$${termMx(moved!)}$ の $-$ も、いっしょに動かすよ`],
    flip2 && [`$${plainMx(flip2)}$`, `$${termMx(pos!)}$ の符号は、動かしても変わらないよ`],
  ], undefined, sameExpr);
}
const LETTERS = 'abcdefghijklmnopqrstuvwxyzπ';
const polyOf = (choice: string): Poly => toPoly(parseE(nodesOf(choice.replace(/\$/g, '')), { vars: LETTERS }));
/** 選択肢の式どうしが、見た目はちがっても等しいか（正しいまちがい、を出さないため） */
export function sameExpr(a: string, b: string): boolean {
  try {
    return peq(polyOf(a), polyOf(b));
  } catch {
    return false;
  }
}
/** 選択肢の等式どうしが、同じ解をもつか */
function sameEq(v: string): (a: string, b: string) => boolean {
  const root = (c: string): string => {
    const [l, r] = c.replace(/\$/g, '').split('=');
    const x = new LinEq(l, r, { v }).root;
    return x ? `${x.n}/${x.d}` : '';
  };
  return (a, b) => {
    try {
      return root(a) === root(b);
    } catch {
      return false;
    }
  };
}
/** まとめたあとの式をえらぶ問い */
export function quizSum(g: readonly Term[], r: readonly Term[], q: string = 'まとめると、どれ？'): Quiz[] {
  const ks = [...new Set(g.map((t) => monoKey(t.m)))];
  const ng: ([string, string] | null)[] = [];
  const swap = (k: string, c: Rat): Term[] => r.map((t) => (monoKey(t.m) === k ? { ...t, c } : t)).filter((t) => t.c.n !== 0);
  /* 種類のちがう項までまとめてしまう */
  if (r.length === 2 && r.some(isNumT)) {
    const x = r.find((t) => !isNumT(t))!,
      n = r.find(isNumT)!;
    const c = qadd(x.c, n.c);
    if (c.n !== 0) ng.push([`$${termMx({ ...x, c })}$`, `$${termMx(x)}$ と $${termMx(n)}$ は種類がちがうので、まとめられないよ`]);
  }
  for (const k of ks) {
    const t = g.filter((x) => monoKey(x.m) === k);
    if (t.length < 2) continue;
    /* 符号をまちがえる：2つめからを、反対の符号で計算してしまう */
    const c = t.slice(1).reduce((s, x) => qadd(s, qneg(x.c)), t[0].c);
    const w = swap(k, c);
    if (w.length && !qeq(c, Q0)) ng.push([`$${plainMx(w)}$`, `${listTerms(t)} を、符号もふくめて計算しよう`]);
  }
  for (const k of ks) {
    const t = g.filter((x) => monoKey(x.m) === k);
    if (t.length < 2) continue;
    const c = qneg(t.reduce((s, x) => qadd(s, x.c), Q0));
    const w = swap(k, c);
    if (w.length && c.n !== 0) ng.push([`$${plainMx(w)}$`, `$${coefSum(t)}$ の符号を、もう一度たしかめよう`]);
  }
  return choose(q, `$${plainMx(r)}$`, ng, undefined, sameExpr);
}

/* ---- かっこをはずす ---- */

/** かっこの前の数・式。−1 なら「−」 */
const headTxt = (g: Group): string => (g.over ? nMx(g.c) : monoDeg(g.m) ? coefMx(g.c, monoMx(g.m), true, !!g.dec) : nMx(g.c, !!g.dec));
export const expandOne = (g: Group): Term[] =>
  g.ts.map((t) => {
    const m: Record<string, number> = { ...t.m };
    for (const k of Object.keys(g.m)) m[k] = (m[k] ?? 0) + g.m[k];
    return term1(qmul(g.c, t.c), m, !!(g.dec || t.dec), t.id);
  });
export const expandAll = (its: readonly Item[]): Term[] => its.flatMap((t) => (t.k === 't' ? [t] : expandOne(t)));

export function whyExpand(g: Group): Why {
  const out = expandOne(g),
    neg = g.c.n < 0,
    unit1 = qeq(qabs(g.c), Q1) && !monoDeg(g.m);
  const h = headTxt(g),
    hm = h.startsWith('-') || h.includes('/') ? `(${h})` : h;
  if (unit1)
    return why(
      neg ? 'かっこの前の − は、どうするの？' : 'かっこの前の ＋ は、どうするの？',
      neg ? 'かっこの前の $-$ は「$-1$ をかける」こと。中の**すべての項の符号が変わる**。' : 'かっこの前が $+$ のときは、**そのまま**かっこをはずせる。',
      [{ lines: [calc0(plainMx([g])), ...(neg ? [calc(g.ts.map((t, i) => `${i ? '+' : ''}(-1)×${nMxT(t)}`).join(''))] : []), calc(plainMx(out))] }],
      neg ? 'うしろの項の符号を変えわすれるのが、いちばん多いまちがい。' : undefined,
    );
  return why(
    'かっこの前の数は、どこにかけるの？',
    '分配法則：$a(b+c)=ab+ac$。かっこの前の数を、中の**すべての項**にかける。',
    [{ lines: [calc0(plainMx([g])), calc(g.ts.map((t, i) => `${i ? '+' : ''}#e{${hm}}×${nMxT(t)}`).join('')), calc(plainMx(out))], note: `$${h}$ を、${g.ts.map((t) => `$${termMx(t)}$`).join('にも ')}にもかける` }],
    neg ? '前の数が負のときは、中のすべての項の符号が変わる。' : 'うしろの項に、かけわすれないように。',
  );
}
const nMxT = (t: Term): string => (t.c.n < 0 ? `(${termMx(t)})` : termMx(t));

/** かっこをぜんぶはずす（1まとまり）。はずしたあとの項を返す。かっこが無ければ何もしない */
export function expand(b: Builder, its: readonly Item[], o: CollectOpt): Term[] {
  const gs = its.filter((t): t is Group => t.k === 'g');
  const out = expandAll(its);
  if (!gs.length) return out;
  const look = o.look ?? lookOf(varsOfItems(its));
  const main = gs.find((g) => g.c.n < 0) ?? gs[0];
  b.add(o.line(cards(out, look)), {
    label: 'かっこをはずす',
    goal: '分配法則で、かっこをはずす',
    desc: descExpand(gs),
    merge: {},
    why: whyExpand(main),
    ...(o.quiz === false ? {} : { quiz: quizExpand(its, main) }),
  });
  return out;
}
/** 「3 と −2 を、それぞれのかっこの中のすべての項にかける」 */
function descExpand(gs: readonly Group[]): string {
  const minus = gs.some((g) => qeq(g.c, Q(-1)) && !monoDeg(g.m)),
    hs = gs.filter((g) => !(qeq(qabs(g.c), Q1) && !monoDeg(g.m))).map((g) => `$${headTxt(g)}$`);
  return [hs.length ? `${hs.join(' と ')} を、${hs.length > 1 ? 'それぞれの' : ''}かっこの中のすべての項にかける` : '', minus ? '前が $-$ のかっこは、中の符号がすべて変わる' : ''].filter(Boolean).join('。') || '前が $+$ のかっこは、そのままはずせる';
}
export function quizExpand(its: readonly Item[], g: Group): Quiz[] {
  const ok = plainMx(expandAll(its));
  const wrong = (f: (t: Term, i: number) => Term): string => plainMx(its.flatMap((t) => (t === g ? expandOne(g).map(f) : t.k === 't' ? [t] : expandOne(t))));
  const neg = g.c.n < 0;
  return choose('かっこをはずすと、どれ？', `$${ok}$`, [
    neg && [`$${wrong((t, i) => (i ? { ...t, c: qneg(t.c) } : t))}$`, 'うしろの項にも、前の $-$ をかけよう。符号が変わるよ'],
    !qeq(qabs(g.c), Q1) && [`$${wrong((t, i) => (i ? { ...t, c: g.c.n < 0 ? qneg(g.ts[i].c) : g.ts[i].c } : t))}$`, `$${headTxt(g)}$ は、うしろの項にもかけるよ`],
    neg && [`$${wrong((t) => ({ ...t, c: qneg(t.c) }))}$`, 'かっこの前は $-$。符号をたしかめよう'],
    !neg && [`$${wrong((t, i) => (i ? { ...t, c: qneg(t.c) } : t))}$`, 'かっこの前は正の数。中の符号は変わらないよ'],
  ], undefined, sameExpr);
}

/* ---- 一次方程式 ---- */

export interface SolveOpt {
  /** 「ふつう」では1行にまとめる（文章題など、方程式を解くこと自体が目当てでないとき）。文字を書くと、まとまりの名前になる */
  fold?: boolean | string;
  /** まとまりの「いまの目的」 */
  goal?: string;
  /** やってみるの問い（省くと出す） */
  quiz?: boolean;
  /** 手のたびに、図を変えたいとき。done は、解けた手（x＝… になった行）か。null を返すと、前の図のまま */
  fig?: (done: boolean) => Pick<StepOpt, 'fig' | 'tween' | 'ms'> | null | undefined;
  /** 分母をはらわずに、分数のまま移項する（9/2＋b＝1 のように、求める文字の係数が 1 のとき、手が2つへる） */
  keepFrac?: boolean;
}
/** 「この方程式の解は？」のまちがい。生徒が本当に出しそうな、整数のまちがいから先に出す（x＝1/7 のような数は、さいごの手段） */
export function wrongRoots(v: string, x: Rat, list: readonly (false | null | readonly [value: Rat | null, why: string])[], miss?: (q: Rat) => string): Ng[] {
  const got: { q: Rat; why: string; i: number }[] = [];
  list.forEach((c, i) => {
    if (!c || !c[0] || qeq(c[0], x) || got.some((g) => qeq(g.q, c[0]!))) return;
    got.push({ q: c[0], why: c[1], i });
  });
  const size = (q: Rat): number => Math.abs(q.n / q.d);
  /** 正解とけたが大きくちがう数（x＝9 のときの 1920 など）は、見ただけで外せてしまう */
  const wild = (q: Rat): boolean => size(q) > 7 * Math.max(size(x), 1);
  const hard = (q: Rat): number => (wild(q) ? 2 : q.d === 1 ? 0 : q.d <= Math.max(6, x.d) ? 1 : 2);
  got.sort((a, b) => hard(a.q) - hard(b.q) || a.i - b.i);
  const easy = got.filter((g) => hard(g.q) < 2);
  /* 足りない分は、正解の近くの数。式に入れると合わないことを言う（たしかめの練習になる） */
  if (miss && easy.length < 3 && x.n !== 0) {
    const a = size(x),
      step = a >= 100 ? 10 ** Math.floor(Math.log10(a) - 1) : a >= 20 ? (a % 5 === 0 ? 5 : 2) : 1;
    for (const d of [step, -step, 2 * step]) {
      const q = qadd(x, Q(d));
      if (easy.length < 3 && q.n !== 0 && q.n > 0 === x.n > 0 && !got.some((g) => qeq(g.q, q))) easy.push({ q, why: miss(q), i: 99 });
    }
  }
  /* けたの多い分数や、大きくちがう数は、ほかに2つあれば出さない */
  return (easy.length >= 2 ? easy : got).map((g): Ng => [`$${v}=${nMx(g.q)}$`, g.why]);
}
export interface EqOpt {
  /** 求める文字（省くと x） */
  v?: string;
  /** 式の番号（①など） */
  tag?: string;
}
type Pair = [Item[], Item[]];

/** 一次方程式。はじめの式を E.line() で出し、E.solve(b) で解く手を足す */
export class LinEq {
  readonly v: string;
  L: Item[];
  R: Item[];
  private readonly tag?: string;

  constructor(L: string | readonly Item[], R: string | readonly Item[], o: EqOpt = {}) {
    this.v = o.v ?? 'x';
    this.tag = o.tag;
    this.L = typeof L === 'string' ? itemsOf(L) : [...L];
    this.R = typeof R === 'string' ? itemsOf(R) : [...R];
  }
  private get look(): (m: Mono) => TermKind {
    return lookOf([this.v, ...varsOfItems([...this.L, ...this.R]).filter((k) => k !== this.v)]);
  }
  /** いまの式の行 */
  line(): Line {
    return eq(cards(this.L, this.look), cards(this.R, this.look), '=', this.tag ? { tag: this.tag } : {});
  }
  /** 記法（L = R） */
  text(): string {
    return `${plainMx(this.L)}=${plainMx(this.R)}`;
  }
  private coef(its: readonly Item[]): { a: Rat; b: Rat } {
    let a = Q0,
      b = Q0;
    for (const t of expandAll(its)) {
      const k = monoKey(t.m);
      if (k === '') b = qadd(b, t.c);
      else if (k === this.v + '1') a = qadd(a, t.c);
      else throw new UserError(`${this.v} の一次方程式になりません`);
    }
    return { a, b };
  }
  /** 解（1つに決まらないときは null） */
  get root(): Rat | null {
    const l = this.coef(this.L),
      r = this.coef(this.R);
    const a = qadd(l.a, qneg(r.a));
    return a.n === 0 ? null : qdiv(qadd(r.b, qneg(l.b)), a);
  }

  /** 解く手を足す。解を返す */
  solve(b: Builder, o: SolveOpt = {}): Rat | null {
    const x = this.root;
    if (!x) return null;
    const v = this.v,
      ask = o.quiz !== false;
    /* はじめから「a＝3」の形なら、解く手が1つも無い。行の無いまとまりができないように、ここで終わる */
    if (this.text() === `${v}=${nMx(x)}`) return x;
    /** まちがった数を入れると、左と右が同じにならないことを言う */
    const miss =
      (l: { a: Rat; b: Rat }, r: { a: Rat; b: Rat }) =>
      (q: Rat): string =>
        `$${v}=${nMx(q)}$ を入れると、左は $${nMx(qadd(qmul(l.a, q), l.b))}$、右は $${nMx(qadd(qmul(r.a, q), r.b))}$。同じにならないよ`;
    const fold = !!o.fold;
    if (fold) {
      const ok = `$${v}=${nMx(x)}$`;
      const l = this.coef(this.L),
        r = this.coef(this.R);
      const a = qadd(l.a, qneg(r.a)),
        /* 移項で符号を変えわすれたとき、わる数とわられる数を逆にしたとき */
        w1 = qadd(l.a, r.a).n !== 0 ? qdiv(qadd(r.b, qneg(l.b)), qadd(l.a, r.a)) : null,
        w2 = l.b.n !== 0 ? qdiv(qadd(r.b, l.b), a) : null,
        w3 = qadd(r.b, qneg(l.b)).n !== 0 ? qdiv(a, qadd(r.b, qneg(l.b))) : null;
      b.group({
        label: typeof o.fold === 'string' ? o.fold : '方程式を解く',
        goal: o.goal ?? `方程式を解いて、${v} の値を求める`,
        desc: `$${v}=${nMx(x)}$`,
        ...(ask
          ? {
              quiz: choose('この方程式の解は、どれ？', ok, wrongRoots(v, x, [
                [w2, '移項したら、符号が変わるよ'],
                r.a.n !== 0 && [w1, `$${v}$ の項を移項したときの符号を、たしかめよう`],
                !qeq(qabs(a), Q1) && [qadd(qadd(r.b, qneg(l.b)), qneg(a)), `$${coefMx(a, v)}$ は、$${nMx(a)}×${v}$ のこと。ひくのではなく、わるよ`],
                x.n !== 0 && [qneg(x), '符号を、もう一度たしかめよう'],
                !qeq(qabs(a), Q1) && [w3, `$${v}$ の係数で、両辺をわるよ`],
              ], miss(l, r))),
            }
          : {}),
      });
    }
    /** 1手足す：まとめるときは step、そうでなければ add */
    const put = (label: string, goal: string, desc: string, s0: Parameters<Builder['step']>[1], quiz?: Quiz[]): void => {
      const solved = this.L.length === 1 && this.L[0].k === 't' && monoDeg(this.L[0].m) === 1 && qeq(this.L[0].c, Q1) && this.R.every((t) => t.k === 't' && monoDeg(t.m) === 0) && this.R.length <= 1;
      const s = { ...s0, ...(o.fig?.(solved) ?? {}) };
      if (fold) b.step(this.line(), { label, desc, ...s });
      else b.add(this.line(), { label, goal, desc, ...s, ...(ask && quiz?.length ? { quiz } : {}) });
    };
    const snap = (): Line => eq(plainMx(this.L), plainMx(this.R));

    /* x が右辺だけにあるとき */
    if (this.coef(this.L).a.n === 0 && this.coef(this.R).a.n !== 0) {
      const p = snap();
      [this.L, this.R] = [this.R, this.L];
      put('左右を入れかえる', `${v} のある辺を、左にする`, '等式は、左右を入れかえても成り立つ', { why: why('左右を入れかえてもいいの？', '$A=B$ ならば $B=A$。等しいものは、どちらから見ても等しい。', [{ lines: [p, snap()] }]) });
    }
    /* 小数・分数をなくす */
    const M = o.keepFrac && ![...this.L, ...this.R].some((t) => t.k === 'g' || (t.m[v] && t.c.d !== 1)) ? 1 : this.needMult();
    if (M > 1) {
      const p = snap(),
        dec = [...this.L, ...this.R].some((t) => t.dec || (t.k === 'g' && t.ts.some((u) => u.dec)));
      const up = (t: Item): Item[] => {
        if (t.k === 't') return [{ ...t, c: qmul(t.c, Q(M)), dec: false, over: false }];
        const c = qmul(t.c, Q(M));
        return [{ ...t, c, dec: false, over: false }];
      };
      this.L = this.L.flatMap(up);
      this.R = this.R.flatMap(up);
      put(`両辺を${M}倍`, dec ? '小数をなくして、整数だけの式にする' : '分母をはらって、分数をなくす', `両辺のすべての項に $${M}$ をかける`, {
        badge: `×${M}`,
        why: why(`なぜ両辺に ${M} をかけていいの？`, `等しいもの（$A=B$）に同じ数をかけても、**等しいまま**（$A×C=B×C$）。`, [{ lines: p, note: dec ? '小数があると、計算しにくい' : '分母があると、計算しにくい' }, { lines: snap(), note: `両辺のすべての項に $${M}$ をかけると、整数だけになる` }], `かけるのは**すべての項**。整数の項にも $${M}$ をかけよう。`),
      });
    }
    /* かっこをはずす */
    const gs = [...this.L, ...this.R].filter((t): t is Group => t.k === 'g');
    if (gs.length) {
      const main = gs.find((g) => g.c.n < 0) ?? gs[0];
      const qz = quizExpand(this.L.includes(main) ? this.L : this.R, main);
      this.L = expandAll(this.L);
      this.R = expandAll(this.R);
      put('かっこをはずす', '分配法則で、かっこをはずす', descExpand(gs), { merge: {}, why: whyExpand(main) }, qz);
    }
    /* 移項する */
    const L = this.L as Term[],
      R = this.R as Term[];
    const isX = (t: Term): boolean => monoDeg(t.m) > 0;
    const cL = L.filter((t) => !isX(t) && t.c.n !== 0),
      xR = R.filter((t) => isX(t));
    if (cL.length || xR.length) {
      const p = snap();
      const fl = (t: Term): Term => ({ ...t, c: qneg(t.c) });
      const nl = [...L.filter(isX), ...xR.map(fl)],
        nr = [...R.filter((t) => !isX(t) && t.c.n !== 0), ...cL.map(fl)];
      const bad = eqTxt([...L.filter(isX), ...xR], [...R.filter((t) => !isX(t) && t.c.n !== 0), ...cL]);
      const half = xR.length && cL.length ? eqTxt([...L.filter(isX), ...xR.map(fl)], [...R.filter((t) => !isX(t) && t.c.n !== 0), ...cL]) : null;
      const half2 = xR.length && cL.length ? eqTxt([...L.filter(isX), ...xR], [...R.filter((t) => !isX(t) && t.c.n !== 0), ...cL.map(fl)]) : null;
      this.L = nl;
      this.R = nr;
      /* 同じ数が2つあるときは、「18 を2つとも右辺へ」とまとめて言う */
      const names = (ts: readonly string[], to: string): string[] =>
        [...new Set(ts)].map((x) => {
          const n = ts.filter((y) => y === x).length;
          return `$${x}$ を${n === 2 ? '2つとも' : n > 2 ? 'ぜんぶ' : ''}${to}`;
        });
      const say = [...names(cL.map((t) => termMx(t)), '右辺へ'), ...names(xR.map((t) => termMx(t)), '左辺へ')].join('、');
      const t0 = cL[0] ?? xR[0],
        f0 = fl(t0);
      put(
        '移項する',
        `${v} の項を左辺に、数の項を右辺に集める`,
        `${say}。＝ をこえると、符号が変わる`,
        {
          over: [...cL, ...xR].map((t) => t.id),
          merge: {},
          why: why(
            '移項すると、なぜ符号が変わるの？',
            '両辺に**同じ数をたしても**、等式は成り立つ。',
            /* 数が大きくて、1行に入らないときは、小さい数の式で見せる */
            mWidth(mx(`${plainMx(L)}${coefMx(f0.c, monoMx(f0.m), false)}`)) + mWidth(mx(`${plainMx(R)}${coefMx(f0.c, monoMx(f0.m), false)}`)) > 21
              ? [
                  { lines: eq(`${v}+5`, '12'), note: '小さい数の式で見てみよう。左辺の $+5$ を消したい' },
                  { lines: eq(`${v}+5#e{-5}`, '12#e{-5}'), note: '両辺から $5$ をひくと、左辺の $+5$ が消える' },
                  { lines: eq(v, '12#e{-5}'), note: '$+5$ が ＝ をこえて、$-5$ になったように見える。これが**移項**' },
                ]
              : [
              { lines: p, note: `$${termMx(t0)}$ を、${cL.length ? '左辺' : '右辺'}から消したい` },
              { lines: cL.length ? eq(`${plainMx(L)}#e{${coefMx(f0.c, monoMx(f0.m), false, !!f0.dec)}}`, `${plainMx(R)}#e{${coefMx(f0.c, monoMx(f0.m), false, !!f0.dec)}}`) : eq(`${plainMx(L)}#e{${coefMx(f0.c, monoMx(f0.m), false)}}`, `${plainMx(R)}#e{${coefMx(f0.c, monoMx(f0.m), false)}}`), note: `両辺に $${coefMx(f0.c, monoMx(f0.m), false, !!f0.dec)}$ をたすと、${cL.length ? '左辺' : '右辺'}の $${termMx(t0)}$ が消える` },
              { text: `だから、$${termMx(t0)}$ が ＝ をこえて $${coefMx(f0.c, monoMx(f0.m), false, !!f0.dec)}$ になったように見える。これが**移項**。` },
            ],
          ),
        },
        choose('移項すると、どれ？', `$${eqTxt(nl, nr)}$`, [
          !!half && [`$${half}$`, '右辺へ動かした項の符号も、変わるよ'],
          !!half2 && [`$${half2}$`, '左辺へ動かした項の符号も、変わるよ'],
          [`$${bad}$`, '＝ をこえた項は、符号が変わるよ'],
        ], undefined, sameEq(v)),
      );
    }
    /* まとめる */
    if (this.L.length > 1 || this.R.length > 1) {
      const p = snap(),
        a = sumLike(this.L as Term[]),
        c = sumLike((this.R.length ? this.R : [term1(0)]) as Term[]);
      const parts = [this.L.length > 1 ? `$${plainMx(this.L)}=${plainMx(a.ts)}$` : '', this.R.length > 1 ? `$${plainMx(this.R)}=${plainMx(c.ts)}$` : ''].filter(Boolean);
      const wl = this.L as Term[],
        wr = this.R as Term[];
      const wrongR = wr.length > 1 ? wr.slice(1).reduce((s, t) => qadd(s, qneg(t.c)), wr[0].c) : null,
        wrongL = wl.length > 1 ? wl.slice(1).reduce((s, t) => qadd(s, qneg(t.c)), wl[0].c) : null;
      this.L = a.ts;
      this.R = c.ts;
      put(
        '計算してまとめる',
        '両辺を、それぞれ計算する',
        parts.join('、'),
        { merge: { ...a.merge, ...c.merge }, why: why('ここは、何をしているの？', '方程式の操作ではなく、左辺の中・右辺の中だけの**ふつうの計算**。', [{ lines: [p, snap()] }]) },
        choose('計算すると、どれ？', `$${eqTxt(a.ts, c.ts)}$`, [
          wrongR && wrongR.n !== 0 && [`$${eqTxt(a.ts, [{ ...(c.ts[0] as Term), c: wrongR }])}$`, '右辺の計算を、たしかめよう'],
          wrongL && wrongL.n !== 0 && [`$${eqTxt([{ ...(a.ts[0] as Term), c: wrongL }], c.ts)}$`, '左辺の計算を、たしかめよう'],
        ], undefined, sameEq(v)),
      );
    }
    /* 係数でわる */
    if (!this.R.length) this.R = [term1(0)];
    const xt = this.L[0] as Term,
      nt = this.R[0] as Term;
    if (!qeq(xt.c, Q1)) {
      const p = snap(),
        A = xt.c,
        r = term1(x, {}, !!(nt.dec && qdecPlaces(x) >= 0));
      const inv = qeq(qabs(A), Q1) ? null : A.d !== 1;
      this.L = [{ ...xt, c: Q1 }];
      this.R = [r];
      const at = nMx(A);
      /* わりきれないときに「12000÷7＝12000/7」と書くと、同じことの言いなおしになる。分数にするわけと、約分する前の形を言う */
      const frac = x.d !== 1 && !r.dec && nt.c.d === 1 && A.d === 1;
      const how = !frac
        ? `$${nMx(nt.c)}÷${pMx(A)}=${nMx(x)}$`
        : Math.abs(nt.c.n) === Math.abs(x.n)
          ? 'わりきれないので、分数で書く'
          : `$${nMx(nt.c)}÷${pMx(A)}=${x.n < 0 ? '-' : ''}[${Math.abs(nt.c.n)}/${Math.abs(A.n)}]=${nMx(x)}$`;
      put(
        inv ? '逆数をかける' : `両辺を${at.replace('-', '−')}でわる`,
        `${v} の係数を 1 にする`,
        inv ? `両辺に $${nMx(qdiv(Q1, A))}$ をかける` : `両辺を $${at}$ でわる。${how}`,
        {
          badge: inv ? `×${nMx(qdiv(Q1, A)).replace(/\[(\d+)\/(\d+)\]/, '$1/$2').replace('-', '−')}` : `÷${A.n < 0 ? `(−${-A.n})` : A.n}`,
          merge: { [r.id]: [nt.id] },
          why: why('なぜ、係数でわるの？', '等しいもの（$A=B$）を同じ数でわっても、**等しいまま**（$A÷C=B÷C$）。', [
            { lines: p, note: `$${v}$ に $${at}$ がかかっている。$${v}$ だけにしたい` },
            { lines: eq(`[${termMx(xt)}/${at}]`, `[${nMx(nt.c)}/${at}]`), note: `両辺を $${at}$ でわる` },
            { lines: snap() },
          ], '係数でわるときは、移項とちがって、符号は変わらない。'),
        },
        choose(
          `$${v}$ の値は、どれ？`,
          `$${v}=${nMx(x)}$`,
          wrongRoots(v, x, [
            nt.c.n !== 0 && [qdiv(A, nt.c), `わるのは、$${v}$ の係数の $${at}$ のほうだよ`],
            x.n !== 0 && [qneg(x), 'わり算の符号を、たしかめよう'],
            [qadd(nt.c, qneg(A)), `$${termMx(xt)}$ は $${at}×${v}$ のこと。ひくのではなく、わるよ`],
          ], miss({ a: A, b: Q(0) }, { a: Q(0), b: nt.c })),
        ),
      );
    }
    return x;
  }

  /** 分母をはらうために、両辺にかける数（要らなければ 1） */
  private needMult(): number {
    const cs: Rat[] = [];
    for (const t of [...this.L, ...this.R]) {
      if (t.k === 't') cs.push(t.c);
      else cs.push(t.c, ...t.ts.map((u) => qmul(u.c, t.c)));
    }
    return cs.reduce((m, c) => lcm(m, c.d), 1);
  }
}
const eqTxt = (l: Pair[0], r: Pair[1]): string => `${plainMx(l)}=${plainMx(r)}`;
