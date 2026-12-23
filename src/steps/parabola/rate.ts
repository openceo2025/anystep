/* 変化の割合。一次関数とちがって、**区間によって変わる**。
 *   rate  … x が p から q まで増加するときの、変化の割合
 *   rrate … 変化の割合から a を求める
 *   rsame … 一次関数と変化の割合が等しくなる a
 *   rk    … x が k から k＋d まで増加するときの変化の割合から、k を求める
 * 図は、2点と、2点を結ぶ直線。その直線の傾きが、変化の割合。 */
import { Q, qadd, qdiv, qeq, qmul, qneg, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { FuncFig, HOP, hop, stairsOn } from '../../figure/funcfig.ts';
import { fitPlane, neat, offAxis, scaleOf } from '../../figure/planefit.ts';
import { dotp, seg, txt, type El, type P2, type Scene } from '../../figure/scene.ts';
import { LinEq } from '../../kit/algebra.ts';
import { choose, steps, why } from '../../kit/build.ts';
import type { Why } from '../../kit/theme.ts';
import { chooseVal } from '../../kit/value.ts';
import { rNum, rPoly, vals } from '../../kit/vals.ts';
import { coefMx, nMx, pMx, qnum, sMx } from '../../math/num.ts';
import { coefOf } from '../../math/poly.ts';
import { alt, altSq, calc, calc0, checkSize, ctr, decOf, eq, fOf, num, okNum, powMx, rSq, sq, sqMx, sqPen, subLine, whyShort, yAt, noPen, type Mod, type Sq } from './core.ts';
import { NUM } from './form.ts';

/** 矢印のそばの数。たてに積む分数だと図からはみ出すので、1行で書く */
const flat = (t: string): string => t.replace(/\[(\d+)\/(\d+)\](a?)/g, (_m, n: string, d: string, z: string) => (z ? `(${n}"/"${d})a` : `${n}"/"${d}`));
/** わり算：整数や小数どうしなら分数の形、そうでなければ ÷ */
export const over = (dy: Rat, dx: Rat, dec: boolean): string => {
  const ok = (q: Rat): boolean => q.d === 1 || dec;
  return ok(dy) && ok(dx) ? `[#c{${nMx(dy, dec)}}/#b{${nMx(dx, dec)}}]` : `#c{${pMx(dy, dec)}}÷#b{${pMx(dx, dec)}}`;
};
const minus = (a: Rat, b: Rat, dec: boolean): string => `${nMx(a, dec)}-${pMx(b, dec)}`;

/** 放物線の上の2点・階段・2点を結ぶ直線 */
export class ChordFig {
  readonly g: ReturnType<typeof fitPlane>;
  readonly f: (x: number) => number;
  readonly q: Sq;
  readonly p: number;
  readonly r: number;
  private readonly st: El[];

  constructor(q: Sq, x1: Rat, x2: Rat, h: number = 246) {
    this.q = q;
    this.f = fOf(q);
    [this.p, this.r] = [qnum(x1), qnum(x2)];
    const N = num(q.dec),
      [lo, hi] = [Math.min(this.p, this.r), Math.max(this.p, this.r)];
    const far = Math.max(Math.abs(lo), Math.abs(hi));
    this.g = fitPlane([[this.p, this.f(this.p)], [this.r, this.f(this.r)], [far, this.f(far)], [-far * 0.7, 0]], { h, least: 7, leastY: 6 });
    const dy = qsub(yAt(q, x2), yAt(q, x1)),
      dx = qsub(x2, x1);
    const raw = offAxis(stairsOn(this.g, 's', this.f, [this.p, this.r], { tx: () => (dx.n < 0 ? N(dx) : `+${N(dx)}`), ty: () => (dy.n > 0 ? `+${N(dy)}` : N(dy)) }), scaleOf(this.g));
    this.st = neat(raw, (els) => this.g.scene([...els, ...this.pts(2)], '_'));
  }
  pts(n: number): El[] {
    return [dotp('p1', [this.p, this.f(this.p)], { pen: 'e', r: 6 }), ...(n > 1 ? [dotp('p2', [this.r, this.f(this.r)], { pen: 'e', r: 6 })] : [])];
  }
  chord(): El[] {
    const m = (this.f(this.r) - this.f(this.p)) / (this.r - this.p);
    return this.g.line('ch', m, this.f(this.p) - m * this.p, { pen: 'd', w: 2.4 });
  }
  scene(o: { pts?: number; st?: 'x' | 'xy' | 'none'; chord?: boolean }, a: string): Scene {
    const st = o.st === 'xy' ? this.st : o.st === 'x' ? this.st.filter((e) => /x(t)?$/.test(e.id)) : [];
    return this.g.scene([this.g.parab('f', qnum(this.q.a), { pen: 'a' }), ...(o.chord ? this.chord() : []), ...st, ...this.pts(o.pts ?? 2)], a);
  }
}
/** 変化の割合が、一定でないわけ */
export function whyVary(q: Sq, from: number = 0): Why {
  const s = [0, 1, 2].map((i) => from + i),
    N = num(q.dec);
  const g = fitPlane([[0, 0], [from + 3, fOf(q)(from + 3)], [-1, 0]], { h: 220 });
  const f = fOf(q);
  const one = (i: number): Scene => {
    const [p, r] = [s[i], s[i] + 1],
      m = f(r) - f(p);
    return g.scene([g.parab('f', qnum(q.a), { pen: 'a' }), ...g.line('ch', m, f(p) - m * p, { pen: 'd', w: 2.4 }), dotp('p1', [p, f(p)], { pen: 'e' }), dotp('p2', [r, f(r)], { pen: 'e' })], `x が ${p} から ${r} までの2点を結んだ直線`);
  };
  const rate = (i: number): string => N(qmul(q.a, Q(2 * s[i] + 1)));
  return why('変化の割合は、いつも同じではないの？', '放物線は曲がっているので、**とる場所によって変わる**。だから、「どこからどこまで」がいつも必要になる。', [{ play: [one(0), one(1), one(2)], note: `$x$ が1ずつ増えるときの変化の割合は、順に $${rate(0)}$、$${rate(1)}$、$${rate(2)}$` }], `「変化の割合は $a$」と言えるのは、一次関数のとき。$y=${sqMx(q)}$ では、いつも $${N(q.a)}$ にはならないよ。`);
}
/** 変化の割合の意味 */
export const whyMean = (F: ChordFig): Why =>
  why('変化の割合は、グラフのどこ？', '**2点を結んだ直線の傾き**が、変化の割合。$x$ が1増えるとき、$y$ が平均していくつ増えるかを表す。', [{ play: [F.scene({ st: 'none' }, '放物線の上の2点'), F.scene({ st: 'xy' }, '横と、たての増加量'), F.scene({ st: 'xy', chord: true }, '2点を結んだ直線')], note: 'たての増加量を、横の増加量でわると、直線の傾きになる' }], '$x$ と $y$ の、ひく順番をそろえること。どちらも「あと − まえ」だよ。');
const ORDER = '[#c{y}"の増加量"/#b{x}"の増加量"]';

/* ---- 変化の割合（rate） ---- */

interface RateP {
  k: 'rate';
  q: Sq;
  x1: Rat;
  x2: Rat;
}
function solveRate(p: RateP): ReturnType<Mod<RateP>['solve']> {
  const { q, x1, x2 } = p,
    N = num(q.dec),
    b = steps(),
    F = new ChordFig(q, x1, x2);
  const [y1, y2] = [yAt(q, x1), yAt(q, x2)],
    dx = qsub(x2, x1),
    dy = qsub(y2, y1),
    r = qdiv(dy, dx);
  b.start(eq('y', sqPen(q)), { label: '問題の式', goal: '変化の割合を求める', desc: `$x$ が $${N(x1)}$ から $${N(x2)}$ まで動くときを、グラフで見る`, fig: F.scene({ st: 'none' }, `${altSq(q)} のグラフと、x が ${alt(N(x1))} と ${alt(N(x2))} の点`) });
  b.add(ctr(`"（変化の割合）"=${ORDER}`), {
    label: '求め方を思い出す',
    goal: '何を何でわるかを決める',
    desc: '一次関数のときと、同じ決まり',
    fresh: true,
    why: whyVary(q),
    quiz: choose('変化の割合は、どう求める？', '（$y$ の増加量）÷（$x$ の増加量）', [['（$x$ の増加量）÷（$y$ の増加量）', '「$x$ が1増えるとき」の量だから、何でわればいいかな'], ['いつも $a$ と同じ', 'それは一次関数のとき。放物線は、曲がっているね'], ['（$y$ の値）÷（$x$ の値）', '値ではなく、**増加量**を使うよ']]),
  });
  b.add(calc0(`#b{${minus(x2, x1, q.dec)}}=#b{${N(dx)}}`), { label: 'x の増加量', goal: '$x$ がいくつ増えたかを求める', desc: `$x$ は $${N(x1)}$ から $${N(x2)}$ へ。「あと − まえ」で求める`, fig: F.scene({ st: 'x' }, `横の増加量は ${alt(N(dx))}`), fresh: true });
  b.group({ label: 'y の増加量', goal: '2つの $y$ の値を求めて、差をとる', desc: `$y$ は $${N(y1)}$ から $${N(y2)}$ へ。増加量は $#c{${N(dy)}}$`, quiz: chooseVal('$y$ の増加量は？', `$${N(dy)}$`, [[`$${N(qneg(dy))}$`, '$x$ と同じ順で、「あと − まえ」にしよう'], [`$${N(y2)}$`, 'はじめの $y$ を、ひいたかな'], [`$${N(qmul(q.a, qmul(dx, dx)))}$`, '増加量を2乗するのではなく、$y$ を2つ求めてからひくよ'], [`$${N(qmul(q.a, dx))}$`, '$x$ は、2乗してから $a$ をかけるよ']]) });
  b.step(eq('y', x1.n ? subLine(q, x1) : '#c{0}'), { label: `x＝${alt(N(x1))} のときの y`, desc: `はじめの $y$ は $#c{${N(y1)}}$`, fresh: true });
  b.step(eq('y', x2.n ? subLine(q, x2) : '#c{0}'), { label: `x＝${alt(N(x2))} のときの y`, desc: `あとの $y$ は $#c{${N(y2)}}$`, fresh: true });
  b.step(calc0(`#c{${minus(y2, y1, q.dec)}}=#c{${N(dy)}}`), { label: 'あと − まえ', desc: dy.n > 0 ? `$y$ は $${N(dy)}$ 増えた` : dy.n < 0 ? `$y$ は減ったので、増加量は負の数` : '左右で同じ高さなので、増えも減りもしない', fig: F.scene({ st: 'xy' }, `たての増加量は ${alt(N(dy))}`), fresh: true });
  const ov = over(dy, dx, q.dec);
  b.add(noPen(ov) === N(r) ? calc0(`"（変化の割合）"=${ov}`) : calc0(`"（変化の割合）"=${ov}=#d{${N(r)}}`), {
    label: '変化の割合を求める',
    goal: '$y$ の増加量を、$x$ の増加量でわる',
    desc: `2点を結ぶ直線の傾きが、$#d{${N(r)}}$`,
    fig: F.scene({ st: 'xy', chord: true }, `2点を結ぶ直線の傾きは ${alt(N(r))}`),
    fresh: true,
    why: whyMean(F),
    quiz: chooseVal('変化の割合は？', `$${N(r)}$`, [dy.n !== 0 && [`$${N(qdiv(dx, dy))}$`, 'わる数と、わられる数が逆だよ'], [`$${N(q.a)}$`, '$a$ がそのまま変化の割合になるのは、一次関数だけだよ'], dy.n !== 0 && [`$${N(dy)}$`, '$x$ の増加量で、わるのをわすれていないかな'], x2.n !== 0 && [`$${N(qdiv(y2, x2))}$`, '値ではなく、増加量どうしをわるよ'], [`$${N(qneg(r))}$`, '$x$ と $y$ で、ひく順番をそろえよう']]),
  });
  const s = `${N(x1)}${sMx(x2, q.dec)}`;
  const pre = `${N(q.a)}×`;
  b.add(calc0(`#a{a}(#b{p+q})=${pre}(#b{${s}})=#d{${N(r)}}`), { label: '速い方法でも求める', goal: '$a(p+q)$ の式で、もう一度求めて確かめる', desc: `$a$ に、2つの $x$ の**和**をかけるだけで、同じ答えになる`, fresh: true, why: whyShort(q, x1, x2), quiz: chooseVal(`$a(p+q)$ に、数を入れた式は？`, `$${pre}(${s})$`, [[`$${pre}(${N(x2)}${sMx(qneg(x1), q.dec)})$`, 'ひくのではなく、2つの $x$ を**たす**よ'], [`$${pre}${pMx(x1, q.dec)}×${pMx(x2, q.dec)}$`, '2つの $x$ は、かけるのではなく、たすよ'], !qeq(q.a, Q(1)) && [`$${s}$`, '$a$ をかけるのを、わすれていないかな']]) });
  return b.done({ answer: `$${N(r)}$`, check: `ふつうの求め方の $${noPen(ov)}$ と、$a(p+q)$ の2つの方法で、同じ $${N(r)}$ になった。`, doneGoal: '変化の割合が分かった！' });
}
export const rateMod: Mod<RateP> = {
  kind: {
    k: 'rate',
    name: '変化の割合',
    group: '変化の割合',
    sub: 'xがどこからどこまでか',
    form: '$y=$ {0}\n$x$ が {1} から {2} まで増加',
    f: [{ name: '式', keys: ['x', 'sq', 'frac'], ops: '-.', size: 'l' }, { name: 'はじめの x', ...NUM }, { name: 'あとの x', ...NUM }],
    ex: [vals('rate', ['x^2', 1, 3]), vals('rate', ['2x^2', -3, -1]), vals('rate', ['-[1/2]x^2', 2, 4]), vals('rate', ['-3x^2', -2, 1])],
  },
  read: (v) => {
    const q = rSq(v.f[0]),
      x1 = rNum(v.f[1], 'はじめの x', { max: 100 }),
      x2 = rNum(v.f[2], 'あとの x', { max: 100 });
    if (qeq(x1, x2)) throw new UserError('はじめとあとの x が同じです。ちがう数を入れてください');
    if (qnum(x1) > qnum(x2)) throw new UserError('「増加」なので、はじめの x より、あとの x を大きい数にしてください');
    checkSize('x', x1, 100, 10);
    checkSize('x', x2, 100, 10);
    okNum(yAt(q, x1), yAt(q, x2));
    q.dec = decOf(v, q.a, x1, x2, yAt(q, x1), yAt(q, x2), qmul(q.a, qadd(x1, x2)));
    return { k: 'rate', q, x1, x2 };
  },
  text: (p) => `${altSq(p.q)}、x が ${alt(nMx(p.x1, p.q.dec))} から ${alt(nMx(p.x2, p.q.dec))} の変化の割合`,
  ask: (p) => ({ text: `次の関数で、$x$ の値が $${nMx(p.x1, p.q.dec)}$ から $${nMx(p.x2, p.q.dec)}$ まで増加するときの、**変化の割合**を求めよう。`, lines: [eq('y', sqMx(p.q))] }),
  start: () => '変化の割合を求める',
  solve: solveRate,
};

/* ---- 変化の割合から a（rrate・rsame） ---- */

interface RrateP {
  k: 'rrate' | 'rsame';
  x1: Rat;
  x2: Rat;
  r: Rat;
  /** 一次関数の切片（rsame） */
  c?: Rat;
  a: Rat;
  dec: boolean;
}
function solveRrate(p: RrateP): ReturnType<Mod<RrateP>['solve']> {
  const { x1, x2, r, a, dec } = p,
    N = num(dec),
    b = steps();
  const s1 = qmul(x1, x1),
    s2 = qmul(x2, x2),
    dx = qsub(x2, x1),
    ds = qsub(s2, s1),
    m = qdiv(ds, dx);
  const A = (c: Rat): string => (c.n ? coefMx(c, 'a', true, dec) : '0');
  const T = new FuncFig({ xs: [x1, x2], ys: (x) => qmul(a, qmul(x, x)), plane: false, top: HOP, bottom: HOP, dec, rowH: 30 });
  const fig = (o: { m?: Record<number, string>; hx?: boolean; hy?: string; end?: boolean }, alt0: string): Scene => T.scene({ y: o.end ? 'all' : 'none', mark: o.m ?? { 0: '？', 1: '？' }, hops: [...(o.hx ? [hop('x', 0, 1, flat(dx.n < 0 ? N(dx) : `+${N(dx)}`))] : []), ...(o.hy ? [hop('y', 0, 1, flat(o.hy))] : [])], alt: alt0 });
  const M = { 0: A(s1), 1: A(s2) };
  const L = p.c ? coefMx(r, 'x', true, dec) + (p.c.n ? sMx(p.c, dec) : '') : '';
  b.start(p.c ? [eq('y', '#a{a}x^2'), eq('y', L)] : [eq('y', '#a{a}x^2'), ctr(`"（変化の割合）"=#d{${N(r)}}`)], { label: '分かっていること', goal: '$a$ の値を求める', desc: `$x$ は $${N(x1)}$ から $${N(x2)}$ まで増加する。まず、$y$ を $a$ で表す`, fig: fig({}, `x が ${alt(N(x1))} と ${alt(N(x2))} の表。y は分からない`) });
  if (p.c) b.add(ctr(`"（一次関数の変化の割合）"=#d{${N(r)}}`), { label: '一次関数のほうを見る', goal: '一次関数の変化の割合を、式から読む', desc: `一次関数の変化の割合は、いつも**傾き**と同じ。だから $#d{${N(r)}}$`, fresh: true, why: why('一次関数は、計算しなくていいの？', '一次関数のグラフは直線。**どこで測っても傾きは同じ**なので、$x$ の前の数がそのまま変化の割合になる。', [{ lines: [eq('y', L), ctr(`"変化の割合 → "#d{${N(r)}}`)], note: '$x$ がどこからどこまででも、変わらない' }], '$y=ax^2$ のほうは、場所によって変わる。計算しないと分からないよ。'), quiz: chooseVal(`$y=${L}$ の変化の割合は？`, `$${N(r)}$`, [p.c.n !== 0 && [`$${N(p.c)}$`, 'それは切片。$y$ 軸と交わる所の値だよ'], [`$${N(qmul(r, dx))}$`, 'それは $y$ の増加量。1増えるときの量を答えよう'], [`$${N(qadd(r, p.c))}$`, 'それは $x=1$ のときの $y$ だよ']]) });
  b.add([eq('y', `a×${powMx(x1, dec)}=${A(s1)}`), eq('y', `a×${powMx(x2, dec)}=${A(s2)}`)], {
    label: 'y を a で表す',
    goal: 'はじめとあとの $y$ を、$a$ を使って書く',
    desc: `$x=#b{${N(x1)}}$ と $x=#b{${N(x2)}}$ を、$y=ax^2$ に入れる`,
    fig: fig({ m: M }, `y の段に、${alt(A(s1))} と ${alt(A(s2))}`),
    fresh: true,
    why: why('a が分からないのに、書いていいの？', '分からない数も、**文字のまま**使える。あとで方程式にして、$a$ を求める。', [{ fig: fig({ m: M }, '表に、a を使った y の値を書いた'), note: '数のときと同じように、$x$ を2乗して $a$ をかける' }]),
    quiz: chooseVal(`$x=${N(x2.n ? x2 : x1)}$ のとき、$y$ は？`, `$${A(x2.n ? s2 : s1)}$`, [[`$${A(x2.n ? x2 : x1)}$`, '$x$ は、2乗するよ'], [`$${A(qmul(x2.n ? x2 : x1, Q(2)))}$`, '2乗は、2をかけることではないよ'], [`$a+${N(x2.n ? s2 : s1)}$`, '$a$ は、$x^2$ に**かける**数だよ']]),
  });
  const dyS = `${A(s2)}-${s1.n ? A(s1) : '0'}`;
  b.add(calc0(`#c{${dyS}}=#c{${A(ds)}}`), { label: 'y の増加量', goal: '「あと − まえ」で、$y$ の増加量を求める', desc: `$x$ の増加量は $${N(x2)}${sMx(qneg(x1), dec)}=#b{${N(dx)}}$、$y$ の増加量は $#c{${A(ds)}}$`.replace('+0=', '-0='), fig: fig({ m: M, hx: true, hy: ds.n > 0 ? `+${A(ds)}` : A(ds) }, `x の増加量は ${alt(N(dx))}、y の増加量は ${alt(A(ds))}`), fresh: true });
  const ok = (q: Rat): boolean => q.d === 1 || dec;
  const ov = ok(ds) && ok(dx) ? `[#c{${A(ds)}}/#b{${N(dx)}}]` : `#c{${A(ds)}}÷#b{${N(dx)}}`;
  b.add(qeq(dx, Q(1)) ? calc0(`"（変化の割合）"=${ov}=${A(m)}`) : calc0(`"（変化の割合）"=${ov}=${A(m)}`), {
    label: '変化の割合を a で表す',
    goal: '$y$ の増加量を、$x$ の増加量でわる',
    desc: `変化の割合は $${A(m)}$ と表せる`,
    fresh: true,
    why: whyShort(sq(1), x1, x2),
    quiz: chooseVal('変化の割合を $a$ で表すと？', `$${A(m)}$`, [[`$${A(ds)}$`, '$x$ の増加量で、わろう'], ['$a$', '$a$ がそのまま変化の割合になるのは、一次関数だけだよ'], [`$${A(qmul(ds, dx))}$`, 'かけるのではなく、わるよ'], [`$${A(qneg(m))}$`, '符号を、もう一度たしかめよう']]),
  });
  b.group({ label: '方程式を解く', goal: `変化の割合が $${N(r)}$ になるように、$a$ を決める`, desc: `$a=#a{${N(a)}}$ になる`, quiz: chooseVal('$a$ の値は？', `$a=${N(a)}$`, [r.n !== 0 && [`$a=${N(qdiv(m, r))}$`, 'わる数と、わられる数が逆だよ'], [`$a=${N(qneg(a))}$`, '符号を、もう一度たしかめよう'], [`$a=${N(r)}$`, `$${A(m)}=${N(r)}$ を解こう`], [`$a=${N(qmul(r, m))}$`, '両辺を、$a$ の前の数でわるよ']]) });
  b.step(eq(A(m), `#d{${N(r)}}`), { label: '等式をつくる', desc: p.c ? '2つの変化の割合が等しい' : '変化の割合を、2通りに表した', fresh: true, ...(p.c ? {} : { why: why('なぜ、等しいと書けるの？', '左も右も、**同じ「変化の割合」**を表している。だから、等号で結べる。', [{ lines: ctr(`${A(m)}=#d{${N(r)}}`), note: '左は $a$ を使って計算したもの、右は問題に書いてある数' }]) }) });
  if (!qeq(m, Q(1))) b.step(eq('a', `#a{${N(a)}}`), { label: qeq(m, Q(-1)) ? '両辺に −1 をかける' : `両辺を ${alt(N(m))} でわる`, desc: `$${N(r)}÷${pMx(m, dec)}=${N(a)}$`, fig: fig({ end: true, hx: true, hy: (() => { const d = qmul(a, ds); return d.n > 0 ? `+${N(d)}` : N(d); })() }, `a が ${alt(N(a))} のときの表`) });
  const Y1 = qmul(a, s1),
    Y2 = qmul(a, s2);
  return b.done({ answer: `$a=${N(a)}$`, check: `$y=${sqMx(sq(a, dec))}$ なら、$y$ は $${N(Y1)}$ から $${N(Y2)}$ へ。$${noPen(over(qsub(Y2, Y1), dx, dec))}$ を計算すると $${N(r)}$ で合っている。`, doneGoal: '変化の割合から $a$ が決まった！' });
}
function readRr(x1: Rat, x2: Rat, r: Rat): Rat {
  if (qeq(x1, x2)) throw new UserError('はじめとあとの x が同じです。ちがう数を入れてください');
  if (qnum(x1) > qnum(x2)) throw new UserError('「増加」なので、はじめの x より、あとの x を大きい数にしてください');
  checkSize('x', x1, 100, 10);
  checkSize('x', x2, 100, 10);
  const m = qadd(x1, x2);
  if (!m.n) throw new UserError(`x が ${alt(nMx(x1, true))} から ${alt(nMx(x2, true))} まで（符号だけちがう数）では、変化の割合はいつも 0 で、a が決まりません。ちがう範囲にしてください`);
  if (!r.n) throw new UserError('変化の割合が 0 だと、a も 0 になってしまいます。0 ではない数にしてください');
  const a = qdiv(r, m);
  okNum(a);
  if (a.d > 200) throw new UserError('a が、こまかい分数になります。もう少し、きりのよい数にしてください');
  return a;
}
export const rrateMod: Mod<RrateP> = {
  kind: {
    k: 'rrate',
    name: '変化の割合からa',
    group: '変化の割合',
    sub: 'y＝ax² の a を求める',
    form: '$y=ax^2$ で、$x$ が {0} から {1} まで\n増加するときの変化の割合が {2}',
    f: [{ name: 'はじめの x', ...NUM }, { name: 'あとの x', ...NUM }, { name: '変化の割合', ...NUM }],
    ex: [vals('rrate', [1, 3, 8]), vals('rrate', [2, 4, -3]), vals('rrate', [-3, 0, 6])],
  },
  read: (v) => {
    const x1 = rNum(v.f[0], 'はじめの x', { max: 100 }),
      x2 = rNum(v.f[1], 'あとの x', { max: 100 }),
      r = rNum(v.f[2], '変化の割合', { max: 1000 }),
      a = readRr(x1, x2, r);
    return { k: 'rrate', x1, x2, r, a, dec: decOf(v, x1, x2, r, a) };
  },
  text: (p) => `x が ${alt(nMx(p.x1, p.dec))} から ${alt(nMx(p.x2, p.dec))} で、変化の割合が ${alt(nMx(p.r, p.dec))} の a`,
  ask: (p) => ({ text: `関数 $y=ax^2$ で、$x$ の値が $${nMx(p.x1, p.dec)}$ から $${nMx(p.x2, p.dec)}$ まで増加するときの変化の割合が $${nMx(p.r, p.dec)}$ である。$a$ の値を求めよう。` }),
  start: () => '変化の割合から、$a$ を求める',
  solve: solveRrate,
};
export const rsameMod: Mod<RrateP> = {
  kind: {
    k: 'rsame',
    name: '一次関数と等しい',
    group: '変化の割合',
    sub: '変化の割合が等しくなる a',
    form: '$y=ax^2$ と $y=$ {0} で、\n$x$ が {1} から {2} まで増加するときの\n変化の割合が等しい',
    f: [{ name: '一次関数の式', keys: ['x', 'frac'], ops: '+-.', size: 'l' }, { name: 'はじめの x', ...NUM }, { name: 'あとの x', ...NUM }],
    ex: [vals('rsame', ['6x+1', 1, 2]), vals('rsame', ['-4x+3', 1, 3]), vals('rsame', ['2x-5', 0, 4])],
  },
  read: (v) => {
    const l = rPoly(v.f[0], '一次関数の式', { vars: 'x', maxDeg: 1 }),
      r = coefOf(l, 'x', 1),
      c = coefOf(l, 'x', 0);
    if (!r.n) throw new UserError('一次関数の式に x がありません。2x＋3 のような式を入れてください');
    checkSize('x の前の数', r, 200, 12);
    checkSize('うしろの数', c, 200, 12);
    const x1 = rNum(v.f[1], 'はじめの x', { max: 100 }),
      x2 = rNum(v.f[2], 'あとの x', { max: 100 }),
      a = readRr(x1, x2, r);
    return { k: 'rsame', x1, x2, r, c, a, dec: decOf(v, x1, x2, r, c, a) };
  },
  text: (p) => `y＝ax² と y＝${alt(coefMx(p.r, 'x', true, p.dec) + (p.c!.n ? sMx(p.c!, p.dec) : ''))} の変化の割合が等しい a`,
  ask: (p) => ({ text: `2つの関数 $y=ax^2$ と $y=${coefMx(p.r, 'x', true, p.dec)}${p.c!.n ? sMx(p.c!, p.dec) : ''}$ は、$x$ の値が $${nMx(p.x1, p.dec)}$ から $${nMx(p.x2, p.dec)}$ まで増加するときの変化の割合が等しい。$a$ の値を求めよう。` }),
  start: () => '変化の割合が等しくなる $a$ を求める',
  solve: solveRrate,
};

/* ---- 分からない x（rk） ---- */

interface RkP {
  k: 'rk';
  q: Sq;
  d: Rat;
  r: Rat;
  x: Rat;
}
function solveRk(p: RkP): ReturnType<Mod<RkP>['solve']> {
  const { q, d, r, x } = p,
    N = num(q.dec),
    b = steps(),
    a = q.a;
  const A = (c: Rat, l: string, lead: boolean = true): string => coefMx(c, l, lead, q.dec);
  const kd = `(k+${N(d)})`;
  const pre = qeq(a, Q(1)) ? '' : qeq(a, Q(-1)) ? '-' : N(a);
  const c1 = qmul(a, qmul(Q(2), d)),
    c0 = qmul(a, qmul(d, d)),
    m1 = qmul(a, Q(2)),
    m0 = qmul(a, d);
  /* k がまだ分からないので、数の目もりのない図にする。手が進むごとに、分かったものを k の式で書きこむ。
   *   y … 2点の高さ　dy … たての増加量　m … 直線の傾き
   * 2点は、傾きの符号に合わせて、原点の右か左に置く（傾きが負なのに、右上がりの直線にならないように） */
  const kd1 = `k+${N(d)}`,
    up = Math.sign(qnum(a)),
    side = Math.sign(r.n) * up,
    PX: [number, number] = side > 0 ? [1.1, 2.4] : side < 0 ? [-2.4, -1.1] : [-1.4, 1.4];
  const sch = (o: { y?: boolean; dy?: string; m?: string }, al: string): Scene => {
    const F = (t: number): P2 => [t, up * t * t],
      [P, R] = [F(PX[0]), F(PX[1])],
      [x0, x1] = side > 0 ? [-1.5, 2.75] : side < 0 ? [-2.75, 1.5] : [-2.6, 2.6],
      below = up > 0 ? 14 : -14,
      /* 傾きの文字を、直線の外がわ（y 軸と反対の側）に書けるように、そちらを広くとる */
      wide = alt(`${mT}=${N(r)}`).length > 10 ? 1.2 : 0,
      [v0, v1] = side > 0 ? [-2.1, 5.5 + wide] : side < 0 ? [-5.5 - wide, 2.1] : [-3, 4.6 + wide];
    const els: El[] = [seg('ax', [v0 + 0.1, 0], [v1 - 0.1, 0], { ends: '>', w: 1.6 }), seg('ay', [0, up * -0.8], [0, up * 8], { ends: up > 0 ? '>' : '<', w: 1.6 })];
    els.push({ k: 'poly', id: 'f', open: true, pen: 'a', w: 2.6, p: Array.from({ length: 41 }, (_, i) => F(x0 + ((x1 - x0) * i) / 40)) });
    [P, R].forEach((pt, i) => els.push(seg(`v${i}`, [pt[0], 0], pt, { pen: 'b', dash: true, w: 1.6 }), txt(`t${i}`, [pt[0], 0], i ? kd1 : 'k', { dy: below, size: 15, pen: 'b', bold: true })));
    if (o.m) {
      const g = (R[1] - P[1]) / (R[0] - P[0]);
      els.push(seg('ch', [P[0] - 0.3, P[1] - 0.3 * g], [R[0] + 0.2, R[1] + 0.2 * g], { pen: 'd', w: 2.6 }));
      if (!side) els.push(txt('ct', [R[0] + 0.45, P[1] * 0.45], `"傾き "${o.m}`, { anchor: 'l', size: 14, pen: 'd', bold: true }));
      else els.push(txt('ct', [side * 2.4, up * 3.4], `"傾き "${o.m}`, { dx: side * 10, anchor: side > 0 ? 'l' : 'r', size: 14, pen: 'd', bold: true }));
    }
    if (o.dy !== undefined && side) {
      els.push(seg('sx', P, [R[0], P[1]], { pen: 'b', w: 2.4, ends: '>' }), seg('sy', [R[0], P[1]], R, { pen: 'c', w: 2.4, ends: '>' }));
      if (o.dy) els.push(txt('st', [R[0], P[1] + (R[1] - P[1]) * (side > 0 ? 0.42 : 0.5)], o.dy, { dx: 9, anchor: 'l', size: 14, pen: 'c', bold: true, box: true }));
    }
    if (o.y) [P, R].forEach((pt, i) => els.push(txt(`y${i}`, pt, i ? `${pre}(${kd1})^2` : A(a, 'k^2'), { dx: pt[0] < 0 ? -11 : 11, anchor: pt[0] < 0 ? 'r' : 'l', size: 14, pen: 'c', bold: true, box: true })));
    els.push(dotp('p0', P, { pen: 'e', r: 6 }), dotp('p1', R, { pen: 'e', r: 6 }));
    return { view: { x0: v0, x1: v1, y0: up > 0 ? -1.2 : -8.2, y1: up > 0 ? 8.2 : 1.2 }, els, alt: al, h: 196, stretch: true };
  };
  const dyT = `${A(c1, 'k')}${sMx(c0, q.dec)}`,
    mT = `${A(m1, 'k')}${sMx(m0, q.dec)}`,
    two = `x が k と k＋${alt(N(d))} の2点`;
  /* 答えが出たあとは、本当の数の目もりで、同じ2点を見せる */
  const real = new ChordFig(q, x, qadd(x, d), 230);
  b.start([eq('y', sqPen(q)), ctr(`"（変化の割合）"=#d{${N(r)}}`)], { label: '分かっていること', goal: '$k$ の値を求める', desc: `$x$ は $k$ から $k+${N(d)}$ まで、$${N(d)}$ だけ増加する`, fig: sch({ m: N(r) }, `放物線の上の、${two}を結んだ直線。傾きは ${alt(N(r))}`) });
  b.add([eq('y', `${A(a, 'k^2')}`), eq('y', `${pre}${kd}^2`)], { label: 'y を k で表す', goal: '2つの $y$ を、$k$ を使って書く', desc: `$x=k$ と $x=k+${N(d)}$ を、式に入れる`, fig: sch({ y: true }, `${two}の高さを、k の式で書いた図`), fresh: true, why: why('文字のままで、代入できるの？', '$x$ の所に、**$k$ や $k+${n}$ をまるごと**入れる。数のときと、やり方は同じ。'.replace('${n}', N(d)), [{ lines: [eq('y', sqMx(q)), eq('y', `${pre}${kd}^2`)], note: 'かっこをつけて、まるごと2乗する' }], `$(k+${N(d)})^2$ を $k^2+${N(qmul(d, d))}$ としないこと。`), quiz: chooseVal(`$x=k+${N(d)}$ のとき、$y$ は？`, `$${pre}${kd}^2$`, [(pre !== '' || !qeq(d, Q(1))) && [`$${pre}k^2+${N(d)}$`, '$k+${n}$ をまるごと2乗しよう'.replace('${n}', N(d))], [pre === '' ? `$k^2+${N(qmul(d, d))}$` : `$${pre}(k^2+${N(qmul(d, d))})$`, 'かっこの2乗は、それぞれの2乗のたし算ではないよ'], [`$${pre}${kd}$`, '2乗を、わすれているよ']]) });
  b.group({ label: 'y の増加量', goal: '「あと − まえ」を、展開して計算する', desc: `$k^2$ の項が消えて、$#c{${A(c1, 'k')}${sMx(c0, q.dec)}}$ になる`, quiz: chooseVal('$y$ の増加量は？', `$${A(c1, 'k')}${sMx(c0, q.dec)}$`, [[`$${N(c0)}$`, `$${kd}^2$ を展開すると、$k$ の項も出てくるよ`], [`$${A(qmul(a, d), 'k')}${sMx(c0, q.dec)}$`, 'まん中の項は、2倍になるよ'], [`$${A(c1, 'k')}${sMx(m0, q.dec)}$`, 'うしろの数は、2乗するよ']]) });
  b.step(calc0(`${pre}${kd}^2${sMx(qneg(a), q.dec).replace(/^([+−-])1$/, '$1')}k^2`), { label: 'ひき算の式をつくる', desc: 'あとの $y$ から、はじめの $y$ をひく', fig: sch({ dy: '' }, `${two}の、横とたての増加量`), fresh: true });
  b.step(calc(`${pre === '' ? '' : pre}${pre === '' ? `k^2+${A(qmul(Q(2), d), 'k')}+${N(qmul(d, d))}` : `(k^2+${A(qmul(Q(2), d), 'k')}+${N(qmul(d, d))})`}${sMx(qneg(a), q.dec).replace(/^([+−-])1$/, '$1')}k^2`), { label: '2乗を展開する', desc: `$${kd}^2=k^2+${A(qmul(Q(2), d), 'k')}+${N(qmul(d, d))}$` });
  b.step(calc(`#c{${A(c1, 'k')}${sMx(c0, q.dec)}}`), { label: 'まとめる', desc: '$k^2$ の項は、たすと $0$ になって消える', fig: sch({ dy: dyT }, `たての増加量は ${alt(dyT)}`) });
  b.add(calc0(`"（変化の割合）"=${qeq(d, Q(1)) ? '' : `[${A(c1, 'k')}${sMx(c0, q.dec)}/${N(d)}]=`}${A(m1, 'k')}${sMx(m0, q.dec)}`), { label: '変化の割合を k で表す', goal: `$y$ の増加量を、$x$ の増加量 $${N(d)}$ でわる`, desc: qeq(d, Q(1)) ? '$1$ でわっても、変わらない' : `どちらの項も、$${N(d)}$ でわる`, fig: sch({ dy: '', m: mT }, `2点を結ぶ直線の傾きは ${alt(mT)}`), fresh: true, why: why('もっと速く作れないの？', '$x$ が $p$ から $q$ までのとき、変化の割合は $a(p+q)$。**$p=k$、$q=k+d$** を入れても、同じ式になる。'.replace('k+d', `k+${N(d)}`), [{ lines: [calc0(`${pre}(k+k+${N(d)})`), calc(`${pre}(2k+${N(d)})`), calc(`${A(m1, 'k')}${sMx(m0, q.dec)}`)] , note: '展開しなくても、同じ式ができた' }]) });
  const E = new LinEq(`${A(m1, 'k')}${sMx(m0, q.dec)}`, N(r), { v: 'k' });
  b.add(E.line(), { label: '方程式をつくる', goal: `変化の割合が $${N(r)}$ になることを、式にする`, desc: '変化の割合を、2通りに表して、等号で結ぶ', fig: sch({ m: `${mT}=${N(r)}` }, `傾きの ${alt(mT)} が、${alt(N(r))} と等しい`), fresh: true, quiz: chooseVal('どの方程式になる？', `$${A(m1, 'k')}${sMx(m0, q.dec)}=${N(r)}$`, [!qeq(d, Q(1)) && [`$${A(c1, 'k')}${sMx(c0, q.dec)}=${N(r)}$`, 'それは $y$ の増加量。$x$ の増加量でわったかな'], [`$${A(m1, 'k')}${sMx(m0, q.dec)}=0$`, '変化の割合は、$0$ ではないね'], [`$${sqMx(q).replace('x', 'k')}=${N(r)}$`, 'それは $y$ の値。変化の割合の式を使おう']]) });
  E.solve(b, { fold: '方程式を解く', goal: '$k$ について解く', fig: (done) => (done ? { fig: real.scene({ st: 'xy', chord: true }, `x が ${alt(N(x))} から ${alt(N(qadd(x, d)))} までの2点を結んだ直線。傾きは ${alt(N(r))}`) } : null) });
  const [u, w] = [x, qadd(x, d)];
  return b.done({ answer: `$k=${N(x)}$`, check: `$x$ が $${N(u)}$ から $${N(w)}$ まで増加すると、$y$ は $${N(yAt(q, u))}$ から $${N(yAt(q, w))}$ へ。$${noPen(over(qsub(yAt(q, w), yAt(q, u)), d, q.dec))}$ は $${N(r)}$ で合っている。`, doneGoal: '$k$ の値が求まった！' });
}
export const rkMod: Mod<RkP> = {
  kind: {
    k: 'rk',
    name: '分からない x',
    group: '変化の割合',
    sub: 'kからk＋2まで増加、など',
    form: '$y=$ {0}\n$x$ が $k$ から $k+$ {1} まで増加するときの\n変化の割合が {2}',
    f: [{ name: '式', keys: ['x', 'sq', 'frac'], ops: '-.', size: 'l' }, { name: '増える量', ops: '.', keys: ['frac'], size: 's' }, { name: '変化の割合', ...NUM }],
    ex: [vals('rk', ['x^2', 2, 8]), vals('rk', ['2x^2', 1, 14]), vals('rk', ['-x^2', 3, 5])],
    note: 'はじめの $x$ を $k$ とする',
  },
  read: (v) => {
    const q = rSq(v.f[0]),
      d = rNum(v.f[1], '増える量', { pos: true, max: 50 }),
      r = rNum(v.f[2], '変化の割合', { max: 1000 });
    checkSize('増える量', d, 50, 10);
    if (Math.abs(qnum(q.a)) > 30) throw new UserError('x² の前の数は、30 までの数にしてください');
    const x = qdiv(qsub(qdiv(r, q.a), d), Q(2));
    if (x.d > 60) throw new UserError('k が、こまかい分数になります。もう少し、きりのよい数にしてください');
    okNum(yAt(q, x), yAt(q, qadd(x, d)));
    q.dec = decOf(v, q.a, d, r, x);
    return { k: 'rk', q, d, r, x };
  },
  text: (p) => `${altSq(p.q)}、x が k から k＋${alt(nMx(p.d, p.q.dec))} で変化の割合 ${alt(nMx(p.r, p.q.dec))}`,
  ask: (p) => ({ text: `次の関数で、$x$ の値が $k$ から $k+${nMx(p.d, p.q.dec)}$ まで増加するときの変化の割合が $${nMx(p.r, p.q.dec)}$ である。$k$ の値を求めよう。`, lines: [eq('y', sqMx(p.q))] }),
  start: () => '$k$ の値を求める',
  solve: solveRk,
};
