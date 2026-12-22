/* やってみる：方程式の「次の1手」の選択肢を作る。画面には依存しない。
 *
 * まちがいの選択肢は、よくあるまちがい方（docs/PHASE1.md 6.4）を、その式に実際にあてはめて作る。
 * でたらめな数をならべると、考えなくても見た目で当てられてしまうし、どこでつまずいたかも伝えられないため。
 * 作ったあとで、もとの式と解がちがうことを必ず確かめる（たまたま正しくなったものは使わない）。
 *
 * 途中式の作り方（steps.ts）には手を入れない。ここは、できあがった途中式を読むだけ。 */
import { Q0, Q1, qabs, qadd, qdecPlaces, qdiv, qeq, qint, qmul, qneg, qsub, type Rat } from '../../core/rational.ts';
import type { QuizView } from '../../core/step.ts';
import { makeTools, seeded } from '../../kit/rng.ts';
import { rich } from '../../math/m.ts';
import { clone, distTerm, linSum, mulTerm, nonInt, solveLin, tN, tX, type Equation, type Fmt, type Term } from './model.ts';
import { eqText, pq, renderEq } from './render.ts';
import type { Solution, StepState } from './steps.ts';

/** まちがいの種類（テストで「どれも本当に出てくるか」を見るのに使う） */
export type Bug =
  | 'swap-sign'
  | 'mult-num'
  | 'mult-skip'
  | 'mult-den'
  | 'mult-paren'
  | 'dist-first'
  | 'dist-sign'
  | 'dist-add'
  | 'move-keep'
  | 'move-both'
  | 'move-other'
  | 'comb-one'
  | 'comb-sign'
  | 'comb-diff'
  | 'comb-add'
  | 'div-sign'
  | 'div-flip'
  | 'div-move'
  | 'div-zero';
export const BUGS: readonly Bug[] = ['swap-sign', 'mult-num', 'mult-skip', 'mult-den', 'mult-paren', 'dist-first', 'dist-sign', 'dist-add', 'move-keep', 'move-both', 'move-other', 'comb-one', 'comb-sign', 'comb-diff', 'comb-add', 'div-sign', 'div-flip', 'div-move', 'div-zero'];

/** 選択肢（式か、短い文） */
export interface Choice {
  /** 式の選択肢 */
  eq?: Equation;
  /** 文の選択肢（rich の記法） */
  say?: string;
  bug?: Bug;
  /** えらんだ人に出す一言（rich の記法） */
  why: string;
}
export interface EqQuiz {
  q: string;
  ok: Choice;
  ng: Choice[];
  hint: string;
  /** 正しくえらべたときの一言 */
  good: string;
}
/** 1つの問いに出す、まちがいの数。多すぎると、読むだけでつかれてしまう */
const MAX_NG = 3;

/* ---- 項 → 記法（一言の中に書く式） ---- */
const mxQ = (q: Rat, fmt?: Fmt): string => (q.d === 1 || (fmt === 'd' && qdecPlaces(q) >= 0) ? pq(q, fmt) : `[${q.n}/${q.d}]`);
function mxT(t: Term, lead: boolean): string {
  const sg = t.s < 0 ? '-' : lead ? '' : '+';
  switch (t.k) {
    case 'n':
      return sg + mxQ(t.v, t.fmt);
    case 'x':
      if (t.fmt === 'xf' && !qint(t.c)) return `${sg}[${t.c.n === 1 ? '' : t.c.n}x/${t.c.d}]`;
      return `${sg}${qeq(t.c, Q1) ? '' : mxQ(t.c, t.fmt)}x`;
    case 'p':
      return `${sg}${qeq(t.c, Q1) ? '' : mxQ(t.c, t.cfmt)}(${mxS(t.items)})`;
    case 'f':
      return `${sg}[${mxS(t.items)}/${t.den}]`;
    default:
      throw new Error(`一言には書かない項：${t.k}`);
  }
}
const mxS = (items: readonly Term[]): string => items.map((t, i) => mxT(t, i === 0)).join('');
/** 符号つきの項（+3、−5x） */
const signed = (t: Term): string => `$${mxT(t, false)}$`;
/** 符号のある数を式の中に書くとき（負の数はかっこに入れる） */
const wrapQ = (q: Rat): string => (q.n < 0 ? `(-${mxQ(qabs(q))})` : mxQ(q));
const sq = (q: Rat): string => (q.n < 0 ? `-${mxQ(qabs(q))}` : mxQ(q));

const flip = (t: Term): Term => ({ ...clone(t), s: -t.s });
const flipIn = (eq: Equation, ids: readonly string[]): Equation => {
  const f = (a: Term[]): Term[] => a.map((t) => (ids.includes(t.id) ? flip(t) : t));
  return { L: f(eq.L), R: f(eq.R) };
};
/** 解が同じか（解なし・いつでも成り立つ、もふくめて） */
function sameRoot(a: Equation, b: Equation): boolean {
  const x = solveLin(a),
    y = solveLin(b);
  if (x.none || y.none) return !!x.none && !!y.none && x.all === y.all;
  return qeq(x.x, y.x);
}

/* ---- 手ごとの、問いの作り方 ---- */

interface Ctx {
  before: Equation;
  after: Equation;
  /** このまとまりの中の手（動きの途中もふくむ） */
  sts: StepState[];
}
type Made = Pick<EqQuiz, 'q' | 'hint' | 'good'> & {
  /** 正解を、次の行の式とはちがう形で出すとき（文か、式） */
  ok?: string | Equation;
  ng: Choice[];
  /** ならべた順に使う（ふだんは、ちがう種類のまちがいを先に使う） */
  inOrder?: boolean;
};

function swapQ({ before, after }: Ctx): Made {
  const why = '左辺と右辺を、まるごと入れかえるだけ。項を動かす「移項」とはちがうから、符号は変わらないよ';
  return {
    q: 'x のある辺を左にすると、どうなる？',
    hint: '等式は、左右を入れかえても成り立つ。符号はそのまま',
    good: '入れかえるだけなら、符号はそのまま',
    ng: [
      { bug: 'swap-sign', eq: flipIn(after, before.L.map((t) => t.id)), why },
      { bug: 'swap-sign', eq: flipIn(after, before.R.map((t) => t.id)), why },
    ],
  };
}

/** 式の中の分母（重なりなし・小さい順）と、小数のけた数 */
function denoms(eq: Equation): { dens: number[]; tens: number[]; dec: Record<number, string> } {
  const dens = new Set<number>(),
    tens = new Set<number>(),
    dec: Record<number, string> = {};
  const see = (q: Rat, fmt: Fmt): void => {
    if (qint(q)) return;
    const k = fmt === 'd' ? qdecPlaces(q) : -1;
    if (k > 0) {
      tens.add(10 ** k);
      dec[10 ** k] ??= pq(q, fmt);
    } else dens.add(q.d);
  };
  const walk = (t: Term): void => {
    if (t.k === 'n') see(t.v, t.fmt);
    else if (t.k === 'x') see(t.c, t.fmt);
    else if (t.k === 'p') {
      see(t.c, t.cfmt);
      t.items.forEach(walk);
    } else if (t.k === 'f') {
      dens.add(t.den);
      t.items.forEach(walk);
    }
  };
  [...eq.L, ...eq.R].forEach(walk);
  const up = (s: Set<number>): number[] => [...s].sort((a, b) => a - b);
  return { dens: up(dens), tens: up(tens), dec };
}
/** 両辺に何をかければ、小数や分数がなくなるか */
function multNumQ(before: Equation, M: number): Made | null {
  const { dens, tens, dec } = denoms(before);
  const ng: Choice[] = [];
  const add = (n: number, why: string): void => {
    if (n > 1 && n !== M && n % M !== 0) ng.push({ bug: 'mult-num', say: `両辺に $${n}$ をかける`, why });
  };
  if (dens.length) {
    /* 分母のうち、大きいほうだけを見てえらぶまちがい */
    for (const n of [...dens].reverse()) {
      const rest = dens.find((d) => n % d !== 0);
      if (rest) add(n, `$${n}$ をかけても、分母の $${rest}$ が約分しきれないよ。どの分母でもわりきれる数（公倍数）をえらぼう`);
      else if (tens.length) add(n, `$${n}$ をかけても、小数の $${dec[tens[0]]}$ が整数にならないよ`);
    }
    if (dens.length > 1) {
      const s = dens[0] + dens[1],
        rest = dens.find((d) => s % d !== 0);
      if (rest) add(s, `分母は、たすのではなく、公倍数を考えるよ。$${s}$ では、分母の $${rest}$ が約分しきれない`);
    }
    if (tens.length) {
      const n = tens[tens.length - 1],
        rest = dens.find((d) => n % d !== 0);
      if (rest) add(n, `$${n}$ をかけると小数はなくなるけれど、分母の $${rest}$ が残るよ。小数も分数にして考えよう`);
    }
  } else if (M > 10) add(10, `$10$ 倍だけだと、$${dec[M]}$ がまだ小数のままだよ。いちばん下のけたに合わせよう`);
  else add(100, '');
  /* 小数が1けただけのとき、100 倍でも小数はなくなる（まちがいではない）ので、問いにしない */
  if (!ng.length || (!dens.length && M <= 10)) return null;
  const what = dens.length && tens.length ? '小数と分数' : dens.length ? '分数' : '小数';
  return {
    q: `${what}をなくすには、両辺に何をかける？`,
    ok: `両辺に $${M}$ をかける`,
    hint: dens.length ? `どの分母でもわりきれる、いちばん小さい数（最小公倍数）をさがそう${tens.length ? '。小数は、分数になおして考える' : ''}` : '10 倍すると小数点が1つ、100 倍すると2つ、右へ動くよ',
    good: dens.length ? 'どの分母も約分できて、整数だけの式になるね' : 'どの小数も、整数になるね',
    ng,
  };
}
function multQ({ before }: Ctx, M: number): Made {
  const all = [...before.L, ...before.R];
  /** i 番めの項だけ、まちがった形にする */
  const put = (id: string, items: Term[]): Equation => {
    const f = (a: Term[]): Term[] => a.flatMap((t) => (t.id === id ? items : mulTerm(t, M)));
    return { L: f(before.L), R: f(before.R) };
  };
  const ng: Choice[] = [];
  /* 整数の項に、かけわすれる（いちばん多いまちがい） */
  for (const t of all)
    if (!nonInt(t) && linSum([t]).a.n + linSum([t]).b.n !== 0) ng.push({ bug: 'mult-skip', eq: put(t.id, [clone(t)]), why: `$${mxT(t, true)}$ にも $${M}$ をかけるよ。小数や分数でない項も、わすれずに` });
  for (const t of all) {
    const den = t.k === 'f' ? t.den : t.k === 'x' && t.fmt !== 'd' ? t.c.d : t.k === 'n' && t.fmt !== 'd' ? t.v.d : 1;
    const right = mulTerm(t, M);
    if (den > 1 && M / den > 1 && M % den === 0)
      ng.push({
        bug: 'mult-den',
        eq: put(t.id, mulTerm(t, den)),
        why: `$${mxT({ ...clone(t), s: 1 }, true)}×${M}$ は、$${den}$ と $${M}$ を約分しても、まだ $×${M / den}$ が残るよ。分母を消すだけでは足りない`,
      });
    if (t.k === 'f' && t.items.length > 1 && right.length === 1 && right[0].k === 'p') {
      /* 分子が式のとき、かっこをつけずに、はじめの項だけにかけてしまう */
      const p = right[0];
      ng.push({
        bug: 'mult-paren',
        eq: put(t.id, [distTerm(p)[0], ...clone(t.items.slice(1))]),
        why: `分子の $${mxS(t.items)}$ は、ひとまとまり。かっこをつけてから、${p.s < 0 ? `$-$ や ` : ''}かける数を、ぜんぶの項にかけるよ`,
      });
    }
  }
  return { q: `両辺を ${M} 倍すると、どうなる？`, hint: 'どの項にも、同じ数をかける。整数の項も、わすれずに', good: 'どの項にも、もれなくかけられたね', ng };
}

function distQ({ before, sts }: Ctx): Made {
  const ps = sts.flatMap((s) => (s.w?.kind === 'dist' ? [{ p: s.w.p, out: s.w.out }] : []));
  const put = (id: string, items: Term[]): Equation => {
    const f = (a: Term[]): Term[] => a.flatMap((t) => (t.id === id ? items : (ps.find((x) => x.p.id === t.id)?.out ?? [t]))).map(clone);
    return { L: f(before.L), R: f(before.R) };
  };
  const ng: Choice[] = [];
  for (const { p, out } of ps) {
    if (p.items.length < 2) {
      /* −(−3) のように、中が1つだけ */
      if (p.s < 0) ng.push({ bug: 'dist-sign', eq: put(p.id, [flip(out[0])]), why: `かっこの前の $-$ も、いっしょにかけるよ。$${mxT(p, true)}$ は $${mxT(out[0], true)}$` });
      continue;
    }
    const cs = `${p.s < 0 ? '-' : ''}${qeq(p.c, Q1) ? '' : mxQ(p.c, p.cfmt)}`;
    const tail = p.items.slice(1);
    const c1 = qeq(p.c, Q1);
    if (!c1)
      ng.push({
        bug: 'dist-first',
        eq: put(p.id, [out[0], ...tail]),
        why: `$${cs}$ は、うしろの ${signed(tail[0])} にもかけるよ。かっこの中の、すべての項にかけよう`,
      });
    if (p.s < 0)
      ng.push({
        bug: 'dist-sign',
        eq: put(p.id, [out[0], ...out.slice(1).map(flip)]),
        why: c1
          ? `かっこの前が $-$ のときは、中のすべての項の符号が変わる。${signed(tail[0])} は ${signed(out[1])} になるよ`
          : tail[0].s < 0
            ? `$${cs}$ も ${signed(tail[0])} も $-$。$-$ どうしをかけると、符号は $+$ になるよ`
            : `$${cs}$ と ${signed(tail[0])} をかけると、符号は $-$ になるよ。かっこの前の $-$ も、いっしょにかけよう`,
      });
    else if (out[1].s < 0)
      ng.push({
        bug: 'dist-sign',
        eq: put(p.id, [out[0], ...out.slice(1).map(flip)]),
        why: c1 ? `かっこの前が $+$ のときは、中の符号はそのままだよ` : `${signed(tail[0])} に $${cs}$ をかけても、符号は $-$ のまま。中の $-$ を、わすれないで`,
      });
    const t = tail[0];
    if (!c1 && t.k === 'n' && qint(t.v) && qint(p.c)) {
      const sum = qadd(p.s < 0 ? qneg(p.c) : p.c, t.s < 0 ? qneg(t.v) : t.v);
      if (sum.n !== 0) ng.push({ bug: 'dist-add', eq: put(p.id, [out[0], { ...tN(sum), id: t.id }, ...out.slice(2)]), why: `$${cs}$ と ${signed(t)} は、たすのではなく、かけるよ。$${cs}×${t.s < 0 ? `(${mxT(t, true)})` : mxT(t, true)}$ を計算しよう` });
    }
  }
  return { q: 'かっこをはずすと、どうなる？', hint: 'かっこの前の数を、中のすべての項にかける。符号もいっしょに', good: '中のすべての項に、符号もいっしょにかけられたね', ng };
}

function moveQ({ before, after, sts }: Ctx): Made {
  const moved = sts.flatMap((s) => (s.w?.kind === 'move' ? [s.w.id] : []));
  const was = (id: string): Term => [...before.L, ...before.R].find((t) => t.id === id)!;
  const ng: Choice[] = moved.map((id) => {
    const t = was(id);
    return { bug: 'move-keep', eq: flipIn(after, [id]), why: `${signed(t)} は ＝ をこえて${before.L.some((u) => u.id === id) ? '右辺' : '左辺'}へ動いたから、符号が変わるよ` };
  });
  /* 数の項と x の項のまちがいを、1つずつ先に */
  const kindOf = (c: Choice): string => was(moved[ng.indexOf(c)]).k;
  const lead = ng.filter((c, i) => ng.findIndex((d) => kindOf(d) === kindOf(c)) === i);
  ng.splice(0, ng.length, ...lead, ...ng.filter((c) => !lead.includes(c)));
  if (moved.length > 1) ng.splice(lead.length, 0, { bug: 'move-both', eq: flipIn(after, moved), why: '＝ をこえた項は、どれも符号が変わるよ' });
  for (const t of [...after.R, ...after.L]) {
    if (moved.includes(t.id) || (t.k === 'n' && t.v.n === 0)) continue;
    ng.push({ bug: 'move-other', eq: flipIn(after, [t.id]), why: `${signed(t)} は動いていないから、符号はそのままだよ。変わるのは、＝ をこえた項だけ` });
  }
  return { q: '移項すると、どうなる？', hint: '＝ をこえた項は、符号が変わる。動いていない項は、そのまま', good: '動いた項だけ、符号が変わるね', ng, inOrder: true };
}

/** 項の列（x の項だけ、または数の項だけ）を、まちがえてまとめた値 */
function badSums(items: Term[]): { bug: Bug; v: Rat; why: string }[] {
  const isX = items[0].k === 'x';
  const val = (t: Term): Rat => {
    const r = linSum([t]);
    return isX ? r.a : r.b;
  };
  const vs = items.map(val),
    T = vs.reduce(qadd, Q0),
    n = vs.length;
  const unit = isX ? 'x' : '';
  const show = (q: Rat): string => (isX ? mxT(tX(q), true) : sq(q));
  /** 計算する式（x の項なら、係数だけの式） */
  const calc = `$${vs.map((v, i) => (i && v.n >= 0 ? '+' : '') + sq(v)).join('')}$`;
  const co = isX ? `係数どうしの ${calc} を計算するよ。` : '';
  const out: { bug: Bug; v: Rat; why: string }[] = [];
  const one = items.find((t) => t.k === 'x' && qeq(t.c, Q1));
  if (one) out.push({ bug: 'comb-one', v: qsub(T, val(one)), why: `$${mxT(one, true)}$ は $${one.s < 0 ? '-' : ''}1x$ のこと。係数どうしの ${calc} を計算しよう` });
  if (n === 2) {
    const [a, b] = vs,
      sum = qadd(qabs(a), qabs(b)),
      dif = qsub(qabs(a), qabs(b));
    if (a.n < 0 && b.n < 0) {
      out.push({ bug: 'comb-sign', v: sum, why: `${co}どちらも $-$ だから、まとめても $-$ になるよ` });
      out.push({ bug: 'comb-diff', v: dif.n > 0 ? qneg(dif) : dif, why: `${co}同じ符号の2つをまとめるときは、絶対値の「和」をとるよ` });
    } else if (a.n > 0 && b.n > 0) out.push({ bug: 'comb-diff', v: qabs(dif), why: `${co}どちらも $+$ だから、そのまま、たし算だよ` });
    else {
      out.push({ bug: 'comb-add', v: T.n < 0 ? qneg(sum) : sum, why: `${co}符号がちがう2つをまとめるときは、絶対値の「差」をとるよ` });
      out.push({ bug: 'comb-sign', v: qneg(T), why: `符号がちがう2つをまとめるときは、絶対値の大きい $${show(Math.abs(a.n / a.d) > Math.abs(b.n / b.d) ? a : b)}$ のほうの符号になるよ` });
    }
  } else {
    const last = vs[n - 1];
    out.push({ bug: 'comb-add', v: qsub(T, qadd(last, last)), why: `$${last.n < 0 ? '' : '+'}${sq(last)}${unit}$ の符号に気をつけて、もう一度計算してみよう` });
    out.push({ bug: 'comb-sign', v: qneg(T), why: `${co}正の項どうし、負の項どうしを先にまとめると、符号をまちがえにくいよ` });
  }
  return out;
}
function combQ({ before, after }: Ctx): Made {
  const left = before.L.length > 1 ? badSums(before.L).map((b) => ({ ...b, eq: { L: [b.v.n ? tX(b.v) : tN(Q0)], R: clone(after.R) } })) : [],
    right = before.R.length > 1 ? badSums(before.R).map((b) => ({ ...b, eq: { L: clone(after.L), R: [tN(b.v)] } })) : [];
  /* 両方の辺を計算するときは、左と右のまちがいをまぜて出す */
  const mix = [];
  for (let i = 0; i < Math.max(left.length, right.length); i++) mix.push(left[i], right[i]);
  const both = left.length > 0 && right.length > 0;
  return {
    q: both ? '左辺と右辺を、それぞれ計算すると？' : `${left.length ? '左辺' : '右辺'}を計算すると？`,
    good: both ? 'x の項どうし、数の項どうしで、まとめられたね' : '1つの項に、まとめられたね',
    hint: both ? 'x の項は、係数どうしを計算する。数の項は、数どうしで計算する' : left.length ? 'x の項は、係数どうしを計算する。x は 1x のこと' : '符号に気をつけて、2つの数を1つにまとめよう',
    ng: mix.filter((m) => !!m && !!(m.v.n || m.eq.L[0].k === 'x')).map((m) => ({ bug: m!.bug, eq: m!.eq, why: m!.why })),
  };
}

function divQ({ before }: Ctx): Made {
  const A = linSum(before.L).a,
    B = linSum(before.R).b,
    x = qdiv(B, A);
  const is = (v: Rat): Equation => ({ L: [tX(Q1)], R: [tN(v)] });
  const a = sq(A),
    b = sq(B),
    ax = mxT(tX(A), true);
  const ng: Choice[] = [];
  if (B.n === 0) {
    const why = `$0$ を、$0$ でないどんな数でわっても、答えは $0$ だよ`;
    ng.push({ bug: 'div-zero', eq: is(A), why }, { bug: 'div-zero', eq: is(qneg(A)), why });
  } else {
    if (A.n < 0 || B.n < 0)
      ng.push({
        bug: 'div-sign',
        eq: is(qneg(x)),
        why: qeq(qabs(A), Q1) ? `$-x=${b}$ は $(-1)×x=${b}$ のこと。両辺を $-1$ でわると、右辺の符号が変わるよ` : `$${b}÷${wrapQ(A)}$ の符号を、もう一度考えよう。${(A.n < 0) === (B.n < 0) ? '同じ符号のわり算は $+$' : 'ちがう符号のわり算は $-$'} だよ`,
      });
    ng.push({
      bug: 'div-move',
      eq: is(qsub(B, A)),
      why: `$${ax}$ は $${wrapQ(A)}×x$ のこと。たし算でつながっているのではないから、移項ではなく、わり算で消すよ`,
    });
    if (!qeq(qabs(A), Q1)) ng.push({ bug: 'div-flip', eq: is(qdiv(A, B)), why: `わられる数とわる数が、逆になっているよ。$x$ の係数の $${a}$ で、$${b}$ をわろう` });
    ng.push({ bug: 'div-move', eq: is(qmul(A, B)), why: `$${ax}=${b}$ の $x$ は、$${b}$ を $${a}$ で「わる」と出てくるよ` });
  }
  return { q: 'x だけにすると、どうなる？', hint: 'x の係数で、両辺をわる。わり算だから、移項とちがって、係数の符号は変えない', good: '係数でわると、x だけが残るね', ok: is(x), ng };
}

/** その手（まとまり gi）の前に出す問い。まちがいが作れない手は、空（自動で進む） */
export function practice(eq0: Equation, sol: Solution, gi: number): EqQuiz[] {
  const g = sol.G[gi];
  const sts = sol.S.filter((s) => s.g === gi);
  const real = sts.filter((s) => !s.mid);
  if (gi < 1 || !g || !real.length) return [];
  const ctx: Ctx = { before: sol.S[g.from].eq, after: real[real.length - 1].eq, sts };
  const made: (Made | null)[] = [];
  const m = sts.find((s) => s.w?.kind === 'mult')?.w;
  if (g.key === 'swap') made.push(swapQ(ctx));
  else if (g.key === 'mult' && m?.kind === 'mult') made.push(multNumQ(ctx.before, m.M), multQ(ctx, m.M));
  else if (g.key === 'dist') made.push(distQ(ctx));
  else if (g.key === 'move') made.push(moveQ(ctx));
  else if (g.key === 'comb') made.push(combQ(ctx));
  else if (g.key === 'div') made.push(divQ(ctx));

  const out: EqQuiz[] = [];
  for (const q of made) {
    if (!q) continue;
    const ok: Choice = typeof q.ok === 'string' ? { say: q.ok, why: '' } : { eq: q.ok ?? ctx.after, why: '' };
    const nameOf = (c: Choice): string => c.say ?? eqText(c.eq!);
    const seen = new Set([nameOf(ok)]);
    const pass = q.ng.filter((c) => {
      /* もとの式と解が同じなら、まちがいとは言えない */
      if (c.eq && sameRoot(c.eq, eq0)) return false;
      const n = nameOf(c);
      if (seen.has(n)) return false;
      seen.add(n);
      return true;
    });
    /* ちがう種類のまちがいを先に。足りなければ、同じ種類からも入れる */
    const kinds = new Set<string>();
    const first = pass.filter((c) => !kinds.has(c.bug!) && kinds.add(c.bug!));
    const ng = (q.inOrder ? pass : [...first, ...pass.filter((c) => !first.includes(c))]).slice(0, MAX_NG);
    if (ng.length) out.push({ q: q.q, ok, ng, hint: q.hint, good: q.good });
  }
  return out;
}

/** 選択肢を画面に出す形にする。ならびは、問題と手の番号から決める（開き直しても同じ） */
export function practiceView(eq0: Equation, sol: Solution, gi: number): QuizView[] {
  /* 式は <button> の中に入るので、div ではなく span で書く。動きに使う data-id も外しておく（途中式の行とまざらないように） */
  const eqH = (e: Equation): string => `<span class="eqbox plain">${renderEq(e).replace(/<(\/?)div/g, '<$1span').replace(/ data-id="[^"]*"/g, '')}</span>`;
  return practice(eq0, sol, gi).map((q, i) => {
    const all = [q.ok, ...q.ng].map((c, n) => ({ html: c.eq ? eqH(c.eq) : `<span class="ct">${rich(c.say!)}</span>`, line: !!c.eq, ok: n === 0, why: rich(c.why) }));
    return { q: rich(q.q), choices: makeTools(seeded(`${eqText(eq0)}/${gi}/${i}`)).shuffle(all), good: rich(q.good), hint: rich(q.hint) };
  });
}
