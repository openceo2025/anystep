/* 二等分線が交わってできる角。∠B と ∠C は1つずつ分からなくても、「半分どうしの和（差）」が分かれば解ける。
 *   in  内角2つの二等分線        ∠BIC = 90°＋∠A÷2
 *   mix 内角 B と、外角 C の二等分線  ∠BIC = ∠A÷2
 *   out 外角2つの二等分線        ∠BIC = 90°−∠A÷2
 * 半分の角を、文字 a・b でおいて、大きい三角形と小さい三角形の2つの式をくらべる。 */
import { Q, qadd, qdiv, qmul, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { Board, angleScene, dirW, fitTo, partW, wedge, type AngSpec, type FigSpec, type LineSpec, type NameSpec, type Shown, type Wedge } from '../../figure/anglefig.ts';
import { centroid, dirOf, meet, polar, triAngles } from '../../figure/geom.ts';
import { poly, type El, type P2, type Pen } from '../../figure/scene.ts';
import { choose, quiz, steps, why, type Builder } from '../../kit/build.ts';
import { eq, say } from '../../kit/line.ts';
import { until } from '../../kit/rng.ts';
import type { Why } from '../../kit/theme.ts';
import { rOpt, vals } from '../../kit/vals.ts';
import { M, X, angField, dg, dt, num, rAng, rest, type Sub } from './base.ts';
import { an } from './figs.ts';
import { dim, hot, quizExt } from './hands.ts';
import { frames, whyExt, whySum } from './whys.ts';

const GOT = '∠x の大きさが分かった';
const half = (q: Rat): Rat => qdiv(q, Q(2));
const twice = (q: Rat): Rat => qmul(q, Q(2));

type BK = 'in' | 'mix' | 'out';
interface Bi {
  k: BK;
  /** 分かっている角：∠A か ∠BIC */
  give: 'a' | 'i';
  v: Rat;
  A: Rat;
  I: Rat;
  x: Rat;
}
export interface BiFig {
  h: number;
  A: P2;
  B: P2;
  C: P2;
  I: P2;
  lines: LineSpec[];
  names: NameSpec[];
  wA: Wedge;
  wI: Wedge;
  /** 二等分される角（B・C のところ）と、その半分 */
  b: Wedge;
  c: Wedge;
  /** 図の ∠B・∠C（たしかめの文で使う） */
  Bd: number;
  Cd: number;
}
/** Bdeg は、∠B の大きさを自分で決めるとき（まとめの、動かせる図で使う） */
export function biGeo(p: Pick<Bi, 'k' | 'A'>, Bdeg?: number): BiFig {
  const a = num(p.A),
    h = p.k === 'out' ? 230 : 216;
  /* ∠B と ∠C は問題に出てこない。図では、すこしちがう大きさにして、二等辺三角形に見えないようにする */
  const tot = 180 - a;
  let Bd = Math.round((tot * 0.54) / 2) * 2;
  if (!Number.isInteger(tot / 2)) Bd = tot * 0.54;
  if (Bdeg !== undefined) Bd = Bdeg;
  const Cd = tot - Bd;
  const raw = triAngles(Bd, Cd);
  const [A0, B0, C0] = raw;
  const bDir = p.k === 'out' ? -(180 - Bd) / 2 : Bd / 2,
    cDir = p.k === 'in' ? 180 - Cd / 2 : p.k === 'mix' ? (180 - Cd) / 2 : 180 + (180 - Cd) / 2;
  const I0 = meet(B0, polar(B0, 1, bDir), C0, polar(C0, 1, cDir))!;
  const wd = C0[0] - B0[0];
  const pts: P2[] = [A0, B0, C0, I0];
  /* のばす線の場所もとる */
  if (p.k === 'mix') pts.push([C0[0] + wd * 0.55, C0[1]]);
  if (p.k === 'out') pts.push(polar(B0, wd * 0.5, dirOf(A0, B0)), polar(C0, wd * 0.5, dirOf(A0, C0)));
  const fit = fitTo(pts, { x0: 30, y0: 28, x1: 313, y1: h - 26 });
  const [A, B, C, I] = fit,
    g = centroid([A, B, C]);
  const ext: LineSpec[] = p.k === 'mix' ? [{ id: 'cd', a: C, b: [Math.min(326, fit[4][0] + 14), C[1]] }] : p.k === 'out' ? [{ id: 'be', a: B, b: fit[4] }, { id: 'cf', a: C, b: fit[5] }] : [];
  const D: P2 = p.k === 'mix' ? (ext[0].b as P2) : [C[0] + 10, C[1]];
  const bw = p.k === 'out' ? dirW(B, dirOf(A, B), 360) : wedge(C, B, A),
    cw = p.k === 'in' ? wedge(A, C, B) : p.k === 'mix' ? wedge(D, C, A) : dirW(C, 180, dirOf(A, C));
  return {
    h,
    A,
    B,
    C,
    I,
    lines: [
      { id: 'ab', a: A, b: B },
      { id: 'bc', a: B, b: C },
      { id: 'ca', a: C, b: A },
      ...ext,
      { id: 'bi', a: B, b: I, pen: 'g' },
      { id: 'ci', a: C, b: I, pen: 'g' },
    ],
    names: [
      { p: A, v: 'A', from: g },
      { p: B, v: 'B', from: p.k === 'out' ? [B[0] + 20, B[1] - 4] : g },
      { p: C, v: 'C', from: p.k === 'out' ? [C[0] - 20, C[1] - 4] : g },
      { p: I, v: 'I', from: p.k === 'in' ? [I[0], I[1] - 20] : [(B[0] + C[0]) / 2, (B[1] + C[1]) / 2] },
      ...(p.k === 'mix' ? [{ p: D, v: 'D' }] : []),
    ],
    wA: wedge(B, A, C),
    wI: wedge(B, I, C),
    b: bw,
    c: cw,
    Bd,
    Cd,
  };
}
const BW = { in: '∠B と ∠C ', mix: '∠B と、∠C の外角', out: '∠B の外角と、∠C の外角' } as const;
function biFig(p: Bi, blank = false): FigSpec {
  const g = biGeo(p),
    v = blank ? '①' : dg(p.v);
  /* 等しい角の印（弧の数）を、はじめから図にかいておく */
  const mark = (id: string, w: Wedge, pen: Pen, n: number): AngSpec[] => [0, 1].map((i) => an(`${id}${i}`, partW(w, i / 2, (i + 1) / 2), '', pen, { n, fill: 0.16, r: n > 1 ? 24 : 20 }));
  return {
    h: g.h,
    lines: g.lines,
    names: g.names,
    angs: [an('A', g.wA, p.give === 'a' ? v : 'x', p.give === 'a' ? 'a' : 'e'), an('I', g.wI, p.give === 'i' ? v : 'x', p.give === 'i' ? 'a' : 'e'), ...mark('b', g.b, 'c', 1), ...mark('c', g.c, 'd', 2)],
    alt: `三角形 ABC で、${BW[p.k]}の二等分線が点 I で交わる図。${p.give === 'a' ? `∠A が ${dt(p.v)}、∠BIC が x` : `∠BIC が ${dt(p.v)}、∠A が x`}`,
  };
}
/** 分からない角を文字でおくわけ */
function whyLetter(k: BK, g: BiFig): Why {
  const base = { h: g.h, lines: g.lines, names: g.names };
  const pair = (id: string, w: Wedge, v: string, pen: Pen): AngSpec[] => [an(`${id}0`, partW(w, 0, 0.5), v, pen), an(`${id}1`, partW(w, 0.5, 1), v, pen)];
  return why(
    '分からない角に、なぜ文字をつけるの？',
    '二等分線は、角を**同じ大きさ2つ**に分ける。等しい角に**同じ文字**をつけると、どこがつながっているかが見えてくる。',
    [
      {
        play: frames(
          { ...base, angs: [an('b0', g.b, '', 'c')], alt: '二等分する前の角' },
          { ...base, angs: pair('b', g.b, 'a', 'c'), alt: '同じ大きさの a が2つ' },
          { ...base, angs: [...pair('b', g.b, 'a', 'c'), ...pair('c', g.c, 'b', 'd')], alt: 'a が2つと、b が2つ' },
        ),
        note: `1つの角が $a$ と $a$ に、もう1つの角が $b$ と $b$ に分かれる${k === 'in' ? '' : '（外角も、同じように半分になる）'}`,
      },
    ],
    '$a$ と $b$ は、同じ大きさとはかぎらない。また、**1つずつ求めようとすると、そこで止まってしまう**。',
  );
}
const whyTwo = (k: BK): Why =>
  why(
    'a と b が分からないのに、解けるの？',
    k === 'mix' ? '必要なのは、$a$ と $b$ の**差**だけ。差が分かれば、1つずつは分からなくてもよい。' : '必要なのは、$a$ と $b$ の**和**だけ。和が分かれば、1つずつは分からなくてもよい。',
    [
      k === 'mix'
        ? { lines: [eq('30°-10°', '20°'), eq('45°-25°', '20°'), eq('62°-42°', '20°')], note: 'ちがう大きさの組でも、差が同じなら、答えは同じになる' }
        : { lines: [eq('30°+30°', '60°'), eq('35°+25°', '60°'), eq('42°+18°', '60°')], note: 'ちがう大きさの組でも、和が同じなら、答えは同じになる' },
    ],
    '$∠B$ や $∠C$ の大きさを、図を見て「だいたい何度」と決めてはいけない。',
  );

/** 外角が2つのとき：内角と外角の組が2つで 360° */
function whyPairs(g: BiFig): Why {
  const base = { h: g.h, lines: g.lines.map((l) => (l.id === 'bi' || l.id === 'ci' ? { ...l, o: 0.25 } : l)), names: g.names };
  const [e, f] = [g.lines[3].b, g.lines[4].b];
  const B: AngSpec[] = [an('zb', dirW(g.B, dirOf(g.B, e), dirOf(g.B, g.A)), '180°', 'b', { span: true, r: 46 }), an('B', wedge(g.C, g.B, g.A), '', 'g'), an('b', g.b, '2a', 'c')],
    C: AngSpec[] = [an('zc', dirW(g.C, dirOf(g.C, g.A), dirOf(g.C, f)), '180°', 'b', { span: true, r: 46 }), an('C', wedge(g.A, g.C, g.B), '', 'g'), an('c', g.c, '2b', 'd')];
  return why(
    '「2組で 360°」って、どういうこと？',
    '内角と、そのとなりの外角は、合わせて**一直線**（$180°$）。$B$ の組と $C$ の組で、$360°$ になる。',
    [
      { play: frames({ ...base, angs: B, alt: 'B の内角と外角で、一直線' }, { ...base, angs: [...B, ...C], alt: 'B と C で、一直線が2組' }), note: '$B$ でも $C$ でも、内角と外角がならんで一直線になる' },
      { lines: [eq('∠B+#c{2a}', '180°'), eq('∠C+#d{2b}', '180°'), eq('(∠B+∠C)+(#c{2a}+#d{2b})', '360°')], note: '2つの式を、左どうし・右どうしでたした形' },
    ],
  );
}

export const bis: Sub<Bi> = {
  kind: {
    k: 'bis',
    name: '二等分線の角',
    group: '二等分線・折り返し',
    sub: '2本の二等分線が交わる角',
    form: '三角形 $ABC$ の、$B$ と $C$ の\n{a}\nの二等分線が、点 $I$ で交わる。\n{b} が {0}° のとき、\n$∠x$ の大きさは？',
    f: [angField('分かっている角')],
    o: [
      {
        name: '二等分する角',
        items: [
          { v: 'in', t: '内角2つ' },
          { v: 'mix', t: '内角と外角' },
          { v: 'out', t: '外角2つ' },
        ],
      },
      {
        name: '分かっている角',
        items: [
          { v: 'a', t: '∠A' },
          { v: 'i', t: '∠BIC' },
        ],
      },
    ],
    ex: [vals('bis', [70], ['in', 'a']), vals('bis', [80], ['mix', 'a']), vals('bis', [64], ['out', 'a']), vals('bis', [125], ['in', 'i'])],
    note: '$∠A$ か $∠BIC$ の、どちらか1つを入れる',
  },
  read(v) {
    const k = rOpt(v, 0, ['in', 'mix', 'out']),
      give = rOpt(v, 1, ['a', 'i']);
    const lim: Record<BK, [number, number]> = { in: [20, 140], mix: [30, 130], out: [24, 120] };
    const [lo, hi] = lim[k];
    if (give === 'a') {
      const A = rAng(v, 0, '∠A', lo, hi);
      const I = k === 'in' ? qadd(Q(90), half(A)) : k === 'mix' ? half(A) : qsub(Q(90), half(A));
      return { k, give, v: A, A, I, x: I };
    }
    const I = rAng(v, 0, '∠BIC', 5, 175),
      A = k === 'in' ? qsub(twice(I), Q(180)) : k === 'mix' ? twice(I) : qsub(Q(180), twice(I));
    if (num(A) < lo || num(A) > hi) {
      const [p, q] = k === 'in' ? [90 + lo / 2, 90 + hi / 2] : k === 'mix' ? [lo / 2, hi / 2] : [90 - hi / 2, 90 - lo / 2];
      throw new UserError(`この形では、∠BIC は ${p}° から ${q}° までにしてください${k === 'in' ? '（内角の二等分線がつくる角は、かならず 90° より大きくなります）' : k === 'out' ? '（外角の二等分線がつくる角は、かならず 90° より小さくなります）' : '（∠A が大きすぎたり小さすぎたりすると、図がつぶれるため）'}`);
    }
    return { k, give, v: I, A, I, x: A };
  },
  fig: (p, blank) => angleScene(biFig(p, blank)),
  text: (p) => `二等分線の角（${{ in: '内角2つ', mix: '内角と外角', out: '外角2つ' }[p.k]}）：${p.give === 'a' ? '∠A' : '∠BIC'}＝${dt(p.v)}`,
  ask: (p) => ({ text: `三角形 $ABC$ で、${{ in: '$∠B$ の二等分線と $∠C$ の二等分線', mix: '$∠B$ の二等分線と $∠C$ の外角の二等分線', out: '$∠B$ の外角の二等分線と $∠C$ の外角の二等分線' }[p.k]}が、点 $I$ で交わっている。\n$∠x$ の大きさを求めよう。` }),
  start: (p) => (p.give === 'a' ? '二等分線がつくる角の大きさを求める' : '∠A の大きさを求める'),
  solve(p) {
    const b = steps(),
      bd = new Board(),
      g = biGeo(p),
      s0 = biFig(p);
    const V = `#a{${dg(p.v)}}`,
      a = '#c{a}',
      c = '#d{b}',
      a2 = '#c{2a}',
      c2 = '#d{2b}';
    const [wA, wI] = s0.angs!;
    const pair = (id: string, w: Wedge, v: string, pen: Pen, o?: Partial<AngSpec>): AngSpec[] => [0, 1].map((i) => an(`${id}${i}`, partW(w, i / 2, (i + 1) / 2), v, pen, { n: pen === 'c' ? 1 : 2, r: pen === 'c' ? 21 : 25, ...o }));
    const as = pair('b', g.b, 'a', 'c'),
      cs = pair('c', g.c, 'b', 'd');
    const tri = (big: boolean): El[] => [poly(big ? 'big' : 'small', big ? [g.A, g.B, g.C] : [g.I, g.B, g.C], { fill: 0.12, pen: 'b', line: false })];
    const fig = (angs: AngSpec[], alt: string, back?: El[], o: (id: string) => number = () => 1): FigSpec => ({ ...s0, lines: s0.lines.map((l) => (o(l.id) < 1 ? { ...l, o: o(l.id) } : l)), angs, alt, ...(back ? { back } : {}) });
    const big = (alt: string): FigSpec => fig([p.give === 'a' ? hot(wA) : hot(wA), dim(wI, 0.25), ...as, ...cs], alt, tri(true), (id) => (id === 'bi' || id === 'ci' ? 0.45 : 1));
    const small = (alt: string): FigSpec => fig([dim(wA, 0.25), hot(wI), ...as, ...cs], alt, tri(false), (id) => (id === 'ab' || id === 'ca' ? 0.35 : 1));
    b.start(eq(X, '"？"'), {
      label: '問題の図',
      goal: this.start(p),
      desc: `分かっている角は ${M(V)} だけ。$∠B$ も $∠C$ も、**1つずつは求められない**。どうすればよいかな`,
      ...bd.show(s0),
    });
    b.add(say(p.k === 'in' ? `$∠B$ の半分を ${M(a)}、$∠C$ の半分を ${M(c)} とする` : p.k === 'mix' ? `$∠B$ の半分を ${M(a)}、$∠C$ の外角の半分を ${M(c)} とする` : `$∠B$ の外角の半分を ${M(a)}、$∠C$ の外角の半分を ${M(c)} とする`), {
      label: '等しい角に文字をつける',
      goal: '分からない角を、式にできるようにする',
      desc: `二等分線だから、同じ大きさの角が2つずつ。等しい角に、**同じ文字**を書く`,
      ...bd.show(fig([wA, wI, ...as.map(hot), ...cs.map(hot)], '等しい角に、a と b を書いた図')),
      quiz: quiz('図の等しい角に、どう文字をつける？', '$B$ の所の2つに同じ文字、$C$ の所の2つに別の同じ文字', [
        ['4つとも、同じ文字', '$∠B$ と $∠C$ は、同じ大きさとはかぎらないよ。二等分線で等しくなるのは、どことどこかな'],
        ['4つとも、ちがう文字', '二等分線は、角を同じ大きさに分ける線。等しい角があるはずだよ'],
      ]),
      why: whyLetter(p.k, g),
    });
    const end = (): Shown =>
      bd.show(fig([p.give === 'a' ? wA : an('A', g.wA, dg(p.x), 'e', { bold: true }), p.give === 'a' ? an('I', g.wI, dg(p.x), 'e', { bold: true }) : wI, ...as, ...cs], `x は ${dt(p.x)}`));
    if (p.give === 'a') solveFromA(b, bd, p, { V, a, c, a2, c2, big, small, end, g });
    else solveFromI(b, bd, p, { V, a, c, a2, c2, big, small, end, g });
    /* ∠B・∠C をひとつ決めて、数で確かめる */
    const [B0, C0] = [g.Bd, g.Cd];
    const ok = Number.isInteger(B0 / 2) && Number.isInteger(C0 / 2);
    const [Bn, Cn] = ok ? [B0, C0] : [num(rest(p.A)) / 2, num(rest(p.A)) / 2];
    const n = (x: number): string => dg(Q(Math.round(x * 100), 100));
    const check =
      p.k === 'in'
        ? `たとえば ${M(`∠B=${n(Bn)}`)}、${M(`∠C=${n(Cn)}`)} の三角形なら、${M(`180°-(${n(Bn / 2)}+${n(Cn / 2)})=${dg(p.I)}`)}。${p.give === 'a' ? '同じ答えになる' : '問題の角と合う'}`
        : p.k === 'mix'
          ? `たとえば ${M(`∠B=${n(Bn)}`)} なら、$∠C$ の外角は ${M(n(num(p.A) + Bn))}。${M(`${n((num(p.A) + Bn) / 2)}-${n(Bn / 2)}=${dg(p.I)}`)} で、${p.give === 'a' ? '同じ答えになる' : '問題の角と合う'}`
          : `たとえば ${M(`∠B=${n(Bn)}`)}、${M(`∠C=${n(Cn)}`)} なら、外角の半分は ${M(n((180 - Bn) / 2))} と ${M(n((180 - Cn) / 2))}。${M(`180°-(${n((180 - Bn) / 2)}+${n((180 - Cn) / 2)})=${dg(p.I)}`)} で、${p.give === 'a' ? '同じ答えになる' : '問題の角と合う'}`;
    return b.done({ answer: M(`∠x=${dg(p.x)}`), check, doneGoal: GOT });
  },
  make(t) {
    return until(() => {
      const k = t.pick(['in', 'in', 'mix', 'out'] as const),
        give = t.chance(0.7) ? 'a' : 'i';
      const A = t.ri(18, 52) * 2;
      const I = k === 'in' ? 90 + A / 2 : k === 'mix' ? A / 2 : 90 - A / 2;
      return A !== 60 && A !== I && vals('bis', [give === 'a' ? A : I], [k, give]);
    });
  },
};
interface Ctx {
  V: string;
  a: string;
  c: string;
  a2: string;
  c2: string;
  big: (alt: string) => FigSpec;
  small: (alt: string) => FigSpec;
  /** 答えを書きこんだ、終わりの図 */
  end: () => Shown;
  g: BiFig;
}
/** ∠A から ∠BIC を求める */
function solveFromA(b: Builder, bd: Board, p: Bi, c: Ctx): void {
  const A = dg(p.A),
    hA = dg(half(p.A)),
    S = `#b{(${c.a}+${c.c})}`;
  if (p.k === 'in') {
    const s = rest(p.A),
      hs = half(s);
    b.group({
      label: '大きい三角形で式をつくる',
      goal: 'a と b の和を求める',
      desc: `三角形 $ABC$ の内角は、${M(c.V)} と ${M(c.a2)} と ${M(c.c2)}。たすと $180°$`,
      quiz: choose('$a+b$ の大きさは？', M(dg(hs)), [
        [M(dg(s)), 'それは $2a+2b$ の大きさ。$a$ と $b$ が2つずつあるよ'],
        [M(hA), 'それは $∠A$ の半分。まず、$180°$ から $∠A$ をひこう'],
        [M(dg(qsub(Q(90), p.A))), '先に $180°$ からひいて、そのあと半分にしよう。順番に気をつけてね'],
        [M(dg(twice(s))), '$2a+2b$ から $a+b$ にするには、2でわるんだよ'],
      ]),
    });
    b.step(eq(`${c.V}+${c.a2}+${c.c2}`, '180°'), { label: '内角の和は 180°', desc: '$∠B$ は $a$ が2つで $2a$、$∠C$ は $b$ が2つで $2b$', ...bd.show(c.big('大きい三角形 ABC に注目した図')), why: whySum(num(p.A), num(rest(p.A)) * 0.54, num(rest(p.A)) * 0.46, [A, '2a', '2b'], ['a', 'c', 'd']) });
    b.step(eq(`${c.a2}+${c.c2}`, `180°-${c.V}=${dg(s)}`), { label: '∠A をひく', desc: `$180°$ から ${M(c.V)} をひく` });
    b.step(eq(`${c.a}+${c.c}`, dg(hs)), { label: '2でわる', desc: `$2a+2b$ は、$a+b$ の2つ分。だから、半分の ${M(dg(hs))}`, why: whyTwo('in') });
    b.group({
      label: '小さい三角形で考える',
      goal: '∠x を求める',
      desc: `三角形 $IBC$ の内角は、${M(X)} と ${M(c.a)} と ${M(c.c)}。たすと $180°$`,
      quiz: choose('$∠x$ の大きさは？', M(dg(p.x)), [
        [M(dg(rest(s))), '小さい三角形の角は、$2a$ と $2b$ ではなくて、半分の $a$ と $b$ だよ'],
        [M(dg(hs)), 'それは $a+b$ の大きさ。$∠x$ は、$180°$ の残りだよ'],
        [M(dg(rest(p.A))), '$∠A$ をひくのは、大きい三角形のとき。$∠x$ は、小さい三角形の角だよ'],
      ]),
    });
    b.step(eq(`${X}+${S}`, '180°'), { label: '内角の和は 180°', desc: `$∠x$ と $a$ と $b$ が、三角形 $IBC$ の3つの内角`, ...bd.show(c.small('小さい三角形 IBC に注目した図')) });
    b.step(eq(X, `180°-#b{${dg(hs)}}`), { label: 'a＋b をおきかえる', desc: `$a+b$ のかたまりに、${M(dg(hs))} を入れる` });
    b.step(eq(X, dg(p.x)), { label: '計算する', desc: `${M(`180°-${dg(hs)}=${dg(p.x)}`)}。図で見ても、${num(p.x) > 90 ? '$90°$ より大きい角' : 'そのくらいの角'}`, ...c.end() });
    return;
  }
  if (p.k === 'mix') {
    b.group({
      label: '大きい三角形の外角',
      goal: 'a と b の関係を、式にする',
      desc: `三角形 $ABC$ で、外角 $∠ACD$ は ${M(c.c2)}。となり合わない2つの内角 ${M(c.V)} と ${M(c.a2)} の和`,
      quiz: quiz('大きい三角形 $ABC$ で、成り立つ式は？', `$2b=${A}+2a$`, [
        [`$2b+2a+${A}=180°$`, '$2b$ は、三角形の**外**の角だよ。内角の和の式には入らないね'],
        [`$b=${A}+a$`, '外角ぜんぶは $b$ が2つ、$∠B$ は $a$ が2つだよ'],
        [`$2a=${A}+2b$`, '外角のほうが大きい。外角になっているのは、どちらかな'],
      ]),
    });
    b.step(eq(c.c2, `${c.V}+${c.a2}`), { label: '外角のきまりを使う', desc: `外角 $2b$ は、$∠A$ と $∠B$（$2a$）の和`, ...bd.show(c.big('大きい三角形 ABC の外角に注目した図')), why: whyExt(p.A, Q(num(p.A) > 90 ? 40 : 60), { v: [c.V.replace(/^#[a-g]\{|\}$/g, ''), '2a'] }) });
    b.step(eq(c.c, `#a{${hA}}+${c.a}`), { label: '2でわる', desc: `両辺を2でわる。$${A}$ も半分の $${hA}$ になる` });
    b.group({
      label: '小さい三角形の外角',
      goal: '同じ a と b で、もう1つ式をつくる',
      desc: `三角形 $IBC$ で見ると、${M(c.c)} が外角。となり合わない2つの内角 ${M(X)} と ${M(c.a)} の和`,
      quiz: quizExt('$b$（$∠ICD$）', '$∠x$', '$a$', '$∠ICB$'),
    });
    b.step(eq(c.c, `${X}+${c.a}`), { label: '外角のきまりを使う', desc: '小さい三角形でも、外角は、となり合わない2つの内角の和', ...bd.show(c.small('小さい三角形 IBC の外角に注目した図')) });
    b.add(eq(X, `#a{${hA}}`), {
      label: '2つの式をくらべる',
      goal: 'a を消して、∠x だけを残す',
      desc: `どちらも $b$ を表す式。$${hA}+a$ と $∠x+a$ が等しいから、${M(`∠x=${hA}`)}`,
      quiz: choose('2つの式から、$∠x$ は？', M(hA), [
        [M(A), '大きい三角形の式を、2でわったかな。$b$ は外角の半分だよ'],
        [M(dg(qsub(Q(90), half(p.A)))), '$90°$ からひく所は、この問題には無いよ。2つの $b$ の式を見くらべよう'],
        [M(dg(qadd(Q(90), half(p.A)))), 'それは、内角2つの二等分線のとき。こんどは、2つの $b$ の式を見くらべよう'],
      ]),
      why: whyTwo('mix'),
      ...c.end(),
    });
    return;
  }
  /* 外角2つ */
  const s = rest(p.A),
    e = qadd(Q(180), p.A),
    he = half(e);
  b.group({
    label: 'まず、∠B＋∠C を求める',
    goal: '2つの外角の和を出す準備をする',
    desc: `三角形 $ABC$ の内角の和から、$∠B+∠C$ が分かる`,
    quiz: choose('$∠B+∠C$ は？', M(dg(s)), [
      [M(dg(half(s))), '半分にするのは、もうすこしあと。まず、2つの内角の和を出そう'],
      [M(dg(e)), 'それは、2つの**外角**の和になるよ。まず、内角のほうを考えよう'],
      [M(dg(qsub(Q(360), p.A))), '三角形の内角の和は、$180°$ だよ'],
    ]),
  });
  b.step(eq('∠B+∠C', `180°-${c.V}=${dg(s)}`), { label: '内角の和から求める', desc: `$180°$ から、$∠A$ の ${M(c.V)} をひく`, ...bd.show(c.big('大きい三角形 ABC に注目した図')), why: whySum(num(p.A), num(s) * 0.54, num(s) * 0.46, [A, 'B', 'C'], ['a', 'c', 'd']) });
  b.group({
    label: 'a＋b を求める',
    goal: '2つの外角の和から、半分どうしの和を出す',
    desc: '内角と外角は、合わせて $180°$。2組で $360°$',
    quiz: choose('$a+b$ の大きさは？', M(dg(he)), [
      [M(dg(e)), 'それは $2a+2b$ の大きさ。$a$ と $b$ が2つずつあるよ'],
      [M(dg(half(s))), 'それは、内角の和の半分。$a$ と $b$ は、外角のほうの半分だよ'],
      [M(dg(qsub(Q(360), s).n ? half(qsub(Q(360), p.A)) : half(e))), '$360°$ からひくのは、$∠B+∠C$ の大きさだよ'],
    ]),
  });
  b.step(eq(`${c.a2}+${c.c2}`, `360°-${dg(s)}=${dg(e)}`), { label: '外角の和を求める', desc: `$B$ でも $C$ でも、内角と外角で $180°$。2組の $360°$ から、$∠B+∠C$ をひく`, why: whyPairs(c.g) });
  b.step(eq(`${c.a}+${c.c}`, dg(he)), { label: '2でわる', desc: `$2a+2b$ は、$a+b$ の2つ分。だから、半分の ${M(dg(he))}`, why: whyTwo('out') });
  b.group({
    label: '小さい三角形で考える',
    goal: '∠x を求める',
    desc: `三角形 $IBC$ の内角は、${M(X)} と ${M(c.a)} と ${M(c.c)}。たすと $180°$`,
    quiz: choose('$∠x$ の大きさは？', M(dg(p.x)), [
      [M(dg(he)), 'それは $a+b$ の大きさ。$∠x$ は、$180°$ の残りだよ'],
      [M(dg(half(p.A))), '内角と外角の二等分線なら、そうなる。こんどは、三角形 $IBC$ の内角の和を使おう'],
      [M(dg(qadd(Q(90), half(p.A)))), 'それは、内角2つの二等分線のとき。もう一度、$180°$ からひいてみよう'],
    ]),
  });
  b.step(eq(`${X}+${S}`, '180°'), { label: '内角の和は 180°', desc: `$∠x$ と $a$ と $b$ が、三角形 $IBC$ の3つの内角`, ...bd.show(c.small('小さい三角形 IBC に注目した図')) });
  b.step(eq(X, `180°-#b{${dg(he)}}`), { label: 'a＋b をおきかえる', desc: `$a+b$ のかたまりに、${M(dg(he))} を入れる` });
  b.step(eq(X, dg(p.x)), { label: '計算する', desc: `${M(`180°-${dg(he)}=${dg(p.x)}`)}。図で見ても、$90°$ より小さい角`, ...c.end() });
}
/** ∠BIC から ∠A を求める */
function solveFromI(b: Builder, bd: Board, p: Bi, c: Ctx): void {
  const I = dg(p.I);
  if (p.k === 'mix') {
    b.group({
      label: '小さい三角形の外角',
      goal: 'a と b の関係を、式にする',
      desc: `三角形 $IBC$ で見ると、${M(c.c)} が外角。となり合わない2つの内角 ${M(c.V)} と ${M(c.a)} の和`,
      quiz: quizExt('$b$（$∠ICD$）', `$${I}$`, '$a$', '$∠ICB$'),
    });
    b.step(eq(c.c, `${c.V}+${c.a}`), { label: '外角のきまりを使う', desc: '小さい三角形の外角は、となり合わない2つの内角の和', ...bd.show(c.small('小さい三角形 IBC の外角に注目した図')), why: whyExt(p.I, Q(35), { v: [dg(p.I), 'a'] }) });
    b.step(eq(c.c2, `#a{${dg(twice(p.I))}}+${c.a2}`), { label: '2倍する', desc: `大きい三角形では $2b$ と $2a$ が出てくるので、両辺を2倍しておく。$${I}$ も2倍になる` });
    b.group({
      label: '大きい三角形の外角',
      goal: '同じ a と b で、もう1つ式をつくる',
      desc: `三角形 $ABC$ で見ると、${M(c.c2)} が外角。となり合わない2つの内角 ${M(X)} と ${M(c.a2)} の和`,
      quiz: quizExt('$2b$（$∠ACD$）', '$∠x$', '$2a$', '$∠ACB$'),
    });
    b.step(eq(c.c2, `${X}+${c.a2}`), { label: '外角のきまりを使う', desc: '大きい三角形でも、外角は、となり合わない2つの内角の和', ...bd.show(c.big('大きい三角形 ABC の外角に注目した図')) });
    b.add(eq(X, `#a{${dg(p.x)}}`), {
      label: '2つの式をくらべる',
      goal: 'a を消して、∠x だけを残す',
      desc: `どちらも $2b$ を表す式。$${dg(twice(p.I))}+2a$ と $∠x+2a$ が等しいから、${M(`∠x=${dg(p.x)}`)}`,
      quiz: choose('2つの式から、$∠x$ は？', M(dg(p.x)), [
        [M(I), '小さい三角形の式を、2倍したかな。大きい三角形の外角は $2b$ だよ'],
        [M(dg(half(p.I))), '半分ではなくて、2倍だよ。大きい三角形のほうが、角も大きいね'],
        [M(dg(rest(p.x))), '$180°$ からひく所は、この問題には無いよ。2つの $2b$ の式を見くらべよう'],
      ]),
      why: whyTwo('mix'),
      ...c.end(),
    });
    return;
  }
  const s = rest(p.I),
    d = twice(s);
  b.group({
    label: '小さい三角形で式をつくる',
    goal: 'a と b の和を求める',
    desc: `三角形 $IBC$ の内角は、${M(c.V)} と ${M(c.a)} と ${M(c.c)}。たすと $180°$`,
    quiz: choose('$a+b$ の大きさは？', M(dg(s)), [
      [M(dg(d)), 'それは $2a+2b$ の大きさ。小さい三角形の角は、$a$ と $b$ が1つずつだよ'],
      [M(dg(half(s))), '小さい三角形には、$a$ と $b$ が1つずつ。半分にしなくてよいよ'],
      [M(dg(qsub(Q(360), p.I))), '三角形の内角の和は、$180°$ だよ'],
    ]),
  });
  b.step(eq(`${c.V}+${c.a}+${c.c}`, '180°'), { label: '内角の和は 180°', desc: '分かっている角と $a$ と $b$ が、三角形 $IBC$ の3つの内角', ...bd.show(c.small('小さい三角形 IBC に注目した図')), why: whySum(num(p.I), num(s) * 0.52, num(s) * 0.48, [I, 'a', 'b'], ['a', 'c', 'd']) });
  b.step(eq(`${c.a}+${c.c}`, `180°-${c.V}=${dg(s)}`), { label: '分かっている角をひく', desc: `$180°$ から ${M(c.V)} をひく`, why: whyTwo(p.k) });
  if (p.k === 'in') {
    b.group({
      label: '大きい三角形で考える',
      goal: '∠x（∠A）を求める',
      desc: `三角形 $ABC$ の内角は、${M(X)} と ${M(c.a2)} と ${M(c.c2)}`,
      quiz: choose('$∠x$（$∠A$）の大きさは？', M(dg(p.x)), [
        [M(dg(d)), 'それは、$∠B$ と $∠C$ の和。$∠x$ は、$180°$ の残りだよ'],
        [M(I), '小さい三角形にもどってしまうよ。大きい三角形の角は、$2a$ と $2b$ だね'],
        [M(dg(half(p.x))), '$2a+2b$ を $180°$ からひけば、そのまま $∠x$ になるよ'],
      ]),
    });
    b.step(eq(`${c.a2}+${c.c2}`, `${dg(s)}×2=${dg(d)}`), { label: '2倍する', desc: `$2a+2b$ は、$a+b$ の2つ分`, ...bd.show(c.big('大きい三角形 ABC に注目した図')) });
    b.step(eq(X, `180°-#b{${dg(d)}}`), { label: '内角の和からひく', desc: `$180°$ から、$∠B$ と $∠C$ の和 ${M(dg(d))} をひく` });
    b.step(eq(X, dg(p.x)), { label: '計算する', desc: M(`180°-${dg(d)}=${dg(p.x)}`), ...c.end() });
    return;
  }
  const bc = qsub(Q(360), d);
  b.group({
    label: '∠B＋∠C を求める',
    goal: '外角の和から、内角の和にもどす',
    desc: '内角と外角は、合わせて $180°$。2組で $360°$',
    quiz: choose('$∠B+∠C$ は？', M(dg(bc)), [
      [M(dg(d)), 'それは、2つの**外角**の和。内角は、$180°$ の残りのほうだよ'],
      [M(dg(rest(s))), '$a$ と $b$ は、外角の**半分**。外角ぜんぶにもどすには、2倍だよ'],
      [M(dg(half(bc))), '外角の和を2倍したかな。$2a+2b$ を使おう'],
    ]),
  });
  b.step(eq(`${c.a2}+${c.c2}`, `${dg(s)}×2=${dg(d)}`), { label: '2倍する', desc: `2つの外角の和 $2a+2b$ は、$a+b$ の2つ分`, ...bd.show(c.big('大きい三角形 ABC に注目した図')) });
  b.step(eq('∠B+∠C', `360°-${dg(d)}=${dg(bc)}`), { label: '内角の和にもどす', desc: `$B$ でも $C$ でも、内角と外角で $180°$。2組の $360°$ から、外角の和をひく`, why: whyPairs(c.g) });
  b.add(eq(X, `180°-${dg(bc)}=${dg(p.x)}`), {
    label: '∠x を求める',
    goal: '大きい三角形の内角の和を使う',
    desc: `$180°$ から、$∠B+∠C$ の ${M(dg(bc))} をひく`,
    quiz: choose('$∠x$ の大きさは？', M(dg(p.x)), [
      [M(dg(bc)), 'それは $∠B+∠C$ の大きさ。$∠x$ は、$180°$ の残りだよ'],
      [M(dg(half(p.x))), '半分にする必要は、もうないよ。三角形 $ABC$ の内角の和を使おう'],
      [M(dg(qadd(p.x, Q(10)))), 'ひき算を、もう一度ていねいにしてみよう'],
    ]),
    ...c.end(),
  });
}
