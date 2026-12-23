/* 三角形の角：内角の和・外角・三角形の分類・2つの三角形・三角定規・平行線と三角形 */
import { Q, qadd, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { Board, angleScene, dirW, fitTo, innerW, slideW, turnW, wedge, type AngSpec, type FigSpec, type LineSpec, type NameSpec, type Wedge } from '../../figure/anglefig.ts';
import { RAD, centroid, dirOf, dist, meet, polar } from '../../figure/geom.ts';
import { poly, type El, type P2 } from '../../figure/scene.ts';
import { choose, quiz, steps, why } from '../../kit/build.ts';
import { ctr, eq, say } from '../../kit/line.ts';
import { until } from '../../kit/rng.ts';
import type { Why } from '../../kit/theme.ts';
import { rOpt, vals } from '../../kit/vals.ts';
import { M, MARK, X, angField, col, dg, dt, niceAng, num, rAng, rest, sumQ, type Sub } from './base.ts';
import { an, roughNote, triFig, type Tri } from './figs.ts';
import { dim, flat, hot, minus, quizExt, quizOuter, quizSum, spanR, wrongs } from './hands.ts';
import { frames, whyAlt, whyCor, whyExt, whyLine, whyOuter, whySum } from './whys.ts';

const ASK = '$∠x$ の大きさを求めよう。';
const GOT = '∠x の大きさが分かった';
/** 内角2つの和が 180° 以上なら、三角形ができない */
const checkSum = (a: Rat, b: Rat, n1: string, n2: string, least = 5): Rat => {
  const c = rest(a, b);
  if (num(c) <= 0) throw new UserError(`${n1}と${n2}の和が ${dt(sumQ(a, b))} です。三角形の内角の和は 180° なので、2つの和を 180° より小さくしてください`);
  if (num(c) < least) throw new UserError(`残りの角が ${dt(c)} しかなく、図がつぶれてしまいます。${n1}か${n2}を、小さくしてください`);
  return c;
};

/* ======== 内角2つから ======== */

interface T1 {
  a: Rat;
  b: Rat;
  c: Rat;
  ask: 'in' | 'out';
}
const tri1 = (p: Pick<T1, 'a' | 'b' | 'c'>, h = 200): Tri => triFig(num(p.a), num(p.b), num(p.c), { ext: true, h });
function t1fig(p: T1, blank = false): FigSpec {
  const t = tri1(p),
    [v1, v2] = blank ? MARK : [dg(p.a), dg(p.b)];
  const out = p.ask === 'out';
  return {
    h: t.h,
    lines: [...t.sides, ...(out ? [t.toD] : [])],
    names: [...t.names, ...(out ? [{ p: t.D, v: 'D' }] : [])],
    angs: [an('a', t.wA, v1, 'a'), an('b', t.wB, v2, 'c'), out ? an('x', t.ext, 'x', 'e', { r: 32 }) : an('x', t.wC, 'x', 'e')],
    alt: `三角形 ABC。∠A が ${dt(p.a)}、∠B が ${dt(p.b)}。${out ? '辺 BC を C の先へのばした外角が x' : '∠C が x'}`,
  };
}
export const tri: Sub<T1> = {
  kind: {
    k: 'tri',
    name: '内角2つから',
    group: '三角形',
    sub: '残りの内角・外角を求める',
    form: '三角形 $ABC$ で、\n$∠A=$ {0}°、$∠B=$ {1}°\n{a} の大きさは？',
    f: [angField('∠A'), angField('∠B')],
    o: [
      {
        name: '求める角',
        items: [
          { v: 'in', t: '∠C' },
          { v: 'out', t: '∠C の外角' },
        ],
      },
    ],
    ex: [vals('tri', [60, 50], ['in']), vals('tri', [55, 70], ['out']), vals('tri', [28, 34], ['in'])],
    note: '$∠A$ と $∠B$ の和は、$180°$ より小さく',
  },
  read(v) {
    const a = rAng(v, 0, '∠A', 5, 170),
      b = rAng(v, 1, '∠B', 5, 170);
    return { a, b, c: checkSum(a, b, '∠A', '∠B'), ask: rOpt(v, 0, ['in', 'out']) };
  },
  fig: (p, blank) => angleScene(t1fig(p, blank)),
  text: (p) => `三角形の角：∠A＝${dt(p.a)}、∠B＝${dt(p.b)}${p.ask === 'out' ? '（外角）' : ''}`,
  ask: (p) => ({ text: `三角形 $ABC$ で、$∠A=${dg(p.a)}$、$∠B=${dg(p.b)}$ のとき、\n${p.ask === 'out' ? '$∠C$ の外角 $∠x$' : '$∠C$（$∠x$）'} の大きさを求めよう。` }),
  start: (p) => (p.ask === 'out' ? '∠C の外角の大きさを求める' : '残りの内角の大きさを求める'),
  solve(p) {
    const b = steps(),
      bd = new Board(),
      t = tri1(p),
      s0 = t1fig(p),
      [A, B, x] = s0.angs!,
      V = col('a', dg(p.a)),
      W = col('c', dg(p.b));
    const A2 = an('a2', t.A2, dg(p.a), 'a'),
      B2 = an('b2', t.B2, dg(p.b), 'c');
    const fig = (angs: AngSpec[], alt: string): FigSpec => ({ ...s0, lines: [...t.sides, t.toD], angs, alt });
    if (p.ask === 'in') {
      b.start(eq(X, '"？"'), { label: '問題の図', goal: this.start(p), desc: `分かっている内角は、${M(V)} と ${M(W)}。残りの1つが ${M(X)}${roughNote(t.exact)}`, ...bd.show(s0) });
      b.add(eq(`${V}+${W}+${X}`, '180°'), {
        label: '内角の和は 180°',
        goal: '3つの内角の関係を使う',
        desc: '3つの内角を1か所に集めると、ちょうど**一直線**（$180°$）になる',
        ...bd.move(
          fig([dim(A), dim(B), A2, B2, x, flat('z', t.C, 0)], '3つの内角を頂点 C に集めて、一直線になった図'),
          [
            { id: 'a2', from: 'a', via: 'both', spin: -180, at: [0, 0.6] },
            { id: 'b2', from: 'b', via: 'slide', at: [0.4, 1] },
          ],
          2400,
        ),
        quiz: quizSum(),
        why: whySum(num(p.a), num(p.b), num(p.c), [dg(p.a), dg(p.b), 'x'], ['a', 'c', 'e']),
      });
      minus(b, {
        lhs: X,
        parts: [
          { s: V, q: p.a },
          { s: W, q: p.b },
        ],
        goal: '180° から、分かっている2つの角をひく',
        desc: `$180°$ から、${M(V)} と ${M(W)} をひいた残りが ${M(X)}`,
        end: bd.show({ ...s0, angs: [A, B, an('x', t.wC, dg(p.c), 'e', { bold: true })], alt: `∠C は ${dt(p.c)}` }),
      });
      return b.done({ answer: M(`∠x=${dg(p.c)}`), check: `3つの内角をたすと、${M(`${dg(p.a)}+${dg(p.b)}+${dg(p.c)}=180°`)}。合っている`, doneGoal: GOT });
    }
    const e = sumQ(p.a, p.b);
    b.start(eq(X, '"？"'), { label: '問題の図', goal: this.start(p), desc: `辺 $BC$ を、$C$ の先へのばしてできる角 ${M(X)} が、$∠C$ の **外角**${roughNote(t.exact)}`, ...bd.show(s0), why: whyOuter(p.a, p.b, 'x') });
    b.add(eq(X, `${V}+${W}`), {
      label: '外角のきまりを使う',
      goal: '外角と、2つの内角の関係を使う',
      desc: `外角 ${M(X)} の中に、$∠A$ と $∠B$ が**ぴったり入る**。外角は、となり合わない2つの内角の和`,
      ...bd.move(
        fig([dim(A), dim(B), A2, B2, an('x', t.ext, 'x', 'e', { span: true, r: 58 })], '外角の中に ∠A と ∠B が入った図'),
        [
          { id: 'a2', from: 'a', via: 'both', spin: -180, at: [0, 0.6] },
          { id: 'b2', from: 'b', via: 'slide', at: [0.4, 1] },
        ],
        2400,
      ),
      quiz: [quizOuter(), quizExt('$∠x$（$∠C$ の外角）', '$∠A$', '$∠B$', '$∠C$', { v: [p.a, p.b], after: true })],
      why: whyExt(p.a, p.b),
    });
    b.add(eq(X, dg(e)), {
      label: '2つの内角をたす',
      goal: '式を計算して、∠x の大きさを決める',
      desc: `${M(`${V}+${W}=${dg(e)}`)}。$∠C$ を求めなくても、外角が分かる`,
      ...bd.show(fig([A, B, an('x', t.ext, dg(e), 'e', { r: 32, bold: true })], `∠C の外角は ${dt(e)}`)),
      quiz: choose('$∠x$ の大きさは？', M(dg(e)), [
        [M(dg(p.c)), 'それは、**内角**の $∠C$。求めるのは、そのとなりの外角だよ'],
        [M(dg(qsub(Q(360), p.c))), '外角は、$360°$ から内角をひいた角ではない。辺をのばした線との間の角だよ'],
        [M(dg(qadd(e, Q(10)))), 'たし算を、もう一度ていねいにしてみよう'],
      ]),
      why: why('内角を先に求めてもいいの？', 'もちろんいい。どちらの道でも、**同じ答え**になる。', [
        { lines: [eq('∠C', `180°-(${V}+${W})=${dg(p.c)}`), eq(X, `180°-${dg(p.c)}=${dg(e)}`)], note: '$180°$ から2回ひくと、もとの2つの角の和にもどる。だから、たすだけでよい' },
      ]),
    });
    return b.done({ answer: M(`∠x=${dg(e)}`), check: `$∠C$ は ${M(dg(p.c))}。となりの外角とたすと、${M(`${dg(p.c)}+${dg(e)}=180°`)} で一直線になる`, doneGoal: GOT });
  },
  make(t) {
    return until(() => {
      const a = niceAng(t, 25, 110),
        b = niceAng(t, 25, 110),
        c = 180 - a - b;
      return c >= 22 && c <= 125 && a !== b && b !== c && vals('tri', [a, b], [t.pick(['in', 'out'])]);
    });
  },
};

/* ======== 外角から ======== */

interface T2 {
  a: Rat;
  b: Rat;
  k: 'f1' | 'f2';
  x: Rat;
}
interface T2Fig {
  t: Tri;
  F: P2;
  toF: LineSpec;
  outB: Wedge;
}
/** f1：① が ∠C の外角、② が ∠A、x が ∠B。f2：① が ∠B の外角、② が ∠C の外角、x が ∠A */
function t2geo(p: T2): T2Fig {
  const t0 = p.k === 'f1' ? triFig(num(p.b), num(p.x), num(rest(p.a)), { ext: true, h: 200 }) : null;
  if (t0) return { t: t0, F: t0.B, toF: { id: 'bf', a: t0.B, b: t0.B }, outB: t0.wB };
  const t = triFig(num(p.x), num(rest(p.a)), num(rest(p.b)), { ext: true, h: 200 });
  /* 左がわにも、のばす場所をあける */
  const ps = fitTo(t.ps, { x0: 88, y0: 34, x1: 254, y1: 172 }) as [P2, P2, P2];
  const [A, B, C] = ps,
    g = centroid(ps);
  const D: P2 = [Math.min(324, C[0] + 74), C[1]],
    F: P2 = [Math.max(18, B[0] - 74), B[1]];
  const nt: Tri = {
    ...t,
    A,
    B,
    C,
    D,
    ps,
    g,
    sides: [
      { id: 'ab', a: A, b: B },
      { id: 'bc', a: B, b: C },
      { id: 'ca', a: C, b: A },
    ],
    names: ps.map((q, i) => ({ p: q, v: 'ABC'[i], from: g })),
    toD: { id: 'cd', a: C, b: D },
    wA: innerW(ps, 0),
    wB: innerW(ps, 1),
    wC: innerW(ps, 2),
    ext: { o: C, a0: 0, a1: dirOf(C, A) },
  };
  return { t: nt, F, toF: { id: 'bf', a: B, b: F }, outB: { o: B, a0: dirOf(B, A), a1: 180 } };
}
function t2fig(p: T2, blank = false): FigSpec {
  const { t, F, toF, outB } = t2geo(p),
    [v1, v2] = blank ? MARK : [dg(p.a), dg(p.b)];
  if (p.k === 'f1')
    return {
      h: t.h,
      lines: [...t.sides, t.toD],
      names: [...t.names, { p: t.D, v: 'D' }],
      angs: [an('a', t.ext, v1, 'a', { r: 30 }), an('b', t.wA, v2, 'c'), an('x', t.wB, 'x', 'e')],
      alt: `三角形 ABC。∠C の外角が ${dt(p.a)}、∠A が ${dt(p.b)}、∠B が x`,
    };
  return {
    h: t.h,
    lines: [...t.sides, t.toD, toF],
    names: t.names,
    angs: [an('a', outB, v1, 'a'), an('b', t.ext, v2, 'c'), an('x', t.wA, 'x', 'e')],
    alt: `三角形 ABC。∠B の外角が ${dt(p.a)}、∠C の外角が ${dt(p.b)}、∠A が x。F は ${F[0] < t.B[0] ? '左' : '右'}`.replace(/。F は .$/, ''),
  };
}
export const ext: Sub<T2> = {
  kind: {
    k: 'ext',
    name: '外角から',
    group: '三角形',
    sub: '外角と内角・外角2つ',
    form: '三角形の {a} が、\n①の角 {0}°、②の角 {1}°\nのとき、$∠x$ の大きさは？',
    f: [angField('①の角'), angField('②の角')],
    o: [
      {
        name: '分かっている角',
        items: [
          { v: 'f1', t: '外角と内角' },
          { v: 'f2', t: '外角2つ' },
        ],
      },
    ],
    ex: [vals('ext', [115, 65], ['f1']), vals('ext', [130, 120], ['f2']), vals('ext', [80, 35], ['f1'])],
    note: '図の①が外角。①②の場所は、図で確かめよう',
  },
  read(v) {
    const a = rAng(v, 0, '①の角', 10, 175),
      b = rAng(v, 1, '②の角', 5, 175),
      k = rOpt(v, 0, ['f1', 'f2']);
    if (k === 'f1') {
      const x = qsub(a, b);
      if (num(x) <= 0) throw new UserError('外角①は、内角②より大きくなります。①を、②より大きくしてください');
      if (num(x) < 5) throw new UserError('残りの角が小さすぎて、図がつぶれてしまいます。①を、もう少し大きくしてください');
      return { a, b, k, x };
    }
    const x = qsub(sumQ(a, b), Q(180));
    if (num(x) <= 0) throw new UserError('2つの外角の和は、180° より大きくなります。①か②を、大きくしてください');
    if (num(x) < 5) throw new UserError('残りの角が小さすぎて、図がつぶれてしまいます。①か②を、もう少し大きくしてください');
    return { a, b, k, x };
  },
  fig: (p, blank) => angleScene(t2fig(p, blank)),
  text: (p) => (p.k === 'f1' ? `三角形の外角 ${dt(p.a)} と内角 ${dt(p.b)}` : `三角形の外角2つ：${dt(p.a)} と ${dt(p.b)}`),
  ask: () => ({ text: `図の三角形で、${ASK}` }),
  start: () => '∠x の大きさを求める',
  solve(p) {
    const b = steps(),
      bd = new Board(),
      g = t2geo(p),
      { t } = g,
      s0 = t2fig(p),
      [A, B, x] = s0.angs!,
      V = col('a', dg(p.a)),
      W = col('c', dg(p.b));
    const fig = (angs: AngSpec[], alt: string): FigSpec => ({ ...s0, angs, alt });
    if (p.k === 'f1') {
      b.start(eq(X, '"？"'), { label: '問題の図', goal: '∠x の大きさを求める', desc: `${M(V)} は、辺をのばしてできた **外角**。${M(W)} と ${M(X)} は内角${roughNote(t.exact)}`, ...bd.show(s0), why: whyOuter(p.b, p.x, dg(p.a)) });
      b.add(eq(`${W}+${X}`, V), {
        label: '外角のきまりを使う',
        goal: '外角と、2つの内角の関係を使う',
        desc: `外角 ${M(V)} の中に、となり合わない2つの内角 ${M(W)} と ${M(X)} が**ぴったり入る**`,
        ...bd.move(
          fig([an('a', t.ext, dg(p.a), 'a', { span: true, r: 58 }), dim(B), dim(x), an('b2', t.A2, dg(p.b), 'c'), an('x2', t.B2, 'x', 'e')], '外角の中に2つの内角が入った図'),
          [
            { id: 'b2', from: 'b', via: 'both', spin: -180, at: [0, 0.6] },
            { id: 'x2', from: 'x', via: 'slide', at: [0.4, 1] },
          ],
          2400,
        ),
        quiz: quizExt(`$${dg(p.a)}$ の外角`, `$${dg(p.b)}$`, '$∠x$', 'となりの内角', { v: [p.b, p.x] }),
        why: whyExt(p.b, p.x, { v: [dg(p.b), 'x'] }),
      });
      minus(b, {
        lhs: X,
        from: { s: V, q: p.a },
        parts: [{ s: W, q: p.b }],
        label: '外角からひく',
        goal: '外角から、分かっている内角をひく',
        desc: `外角 ${M(V)} から、${M(W)} をひいた残りが ${M(X)}`,
        ng: [
          [M(dg(rest(p.a))), 'それは、外角の**となりの内角**。$∠x$ は、はなれた所の角だよ'],
          num(rest(p.a, p.b)) > 0 && [M(dg(rest(p.a, p.b))), `$${dg(p.a)}$ は**外角**だよ。内角の和の式に、そのまま入れてはいけないね`],
        ],
        end: bd.show(fig([A, B, an('x', t.wB, dg(p.x), 'e', { bold: true })], `∠B は ${dt(p.x)}`)),
        why: why('内角の和で求めてはいけないの？', 'それでも求められる。ただし、外角を**内角になおしてから**使う。', [
          { lines: [eq('∠C', `180°-${V}=${dg(rest(p.a))}`), eq(X, `180°-(${W}+${dg(rest(p.a))})`), eq('', dg(p.x))], note: '外角のきまりを使うと、ひき算1回ですむ' },
        ]),
      });
      return b.done({ answer: M(`∠x=${dg(p.x)}`), check: `内角の和で確かめると、${M(`${dg(p.b)}+${dg(p.x)}+${dg(rest(p.a))}=180°`)}`, doneGoal: GOT });
    }
    const ib = rest(p.a),
      ic = rest(p.b);
    const IB = an('ib', t.wB, dg(ib), 'b'),
      IC = an('ic', t.wC, dg(ic), 'b');
    b.start(eq(X, '"？"'), { label: '問題の図', goal: '∠x の大きさを求める', desc: `${M(V)} と ${M(W)} は、どちらも **外角**。まず、三角形の中の角になおそう${roughNote(t.exact)}`, ...bd.show(s0), why: whyOuter(p.x, rest(p.a), dg(p.b)) });
    b.group({
      label: '内角になおす',
      goal: '外角のとなりにある、内角を求める',
      desc: '外角と、となりの内角で**一直線**。どちらも $180°$ からひく',
      quiz: choose(`$${dg(p.a)}$ のとなりの内角は？`, M(dg(ib)), [
        [M(dg(qsub(Q(360), p.a))), '外角と内角は、合わせて**一直線**。$360°$ ではなくて $180°$ だよ'],
        [M(dg(p.a)), '外角と、となりの内角は等しくない。たすと $180°$ だよ'],
        [M(dg(qadd(ib, Q(10)))), 'くり下がりに気をつけて、もう一度ひいてみよう'],
      ]),
    });
    b.step(eq('#b{∠B}', `180°-${V}=${dg(ib)}`), { label: '∠B を求める', desc: `${M(V)} のとなりの内角。${M(`180°-${V}=${dg(ib)}`)}`, ...bd.show(fig([A, B, x, IB], `∠B は ${dt(ib)}`)), why: whyLine() });
    b.step(eq('#b{∠C}', `180°-${W}=${dg(ic)}`), { label: '∠C を求める', desc: `${M(W)} のとなりの内角。${M(`180°-${W}=${dg(ic)}`)}`, ...bd.show(fig([A, B, x, IB, IC], `∠C は ${dt(ic)}`)) });
    b.add(eq(`${X}+#b{${dg(ib)}}+#b{${dg(ic)}}`, '180°'), {
      label: '内角の和は 180°',
      goal: '3つの内角の関係を使う',
      desc: '三角形の3つの内角をたすと、$180°$ になる',
      ...bd.show(fig([dim(A), dim(B), hot(x), hot(IB), hot(IC)], '3つの内角に注目した図')),
      quiz: quizSum(),
      why: whySum(num(p.x), num(ib), num(ic), ['x', dg(ib), dg(ic)], ['e', 'c', 'd']),
    });
    minus(b, {
      lhs: X,
      parts: [
        { s: col('b', dg(ib)), q: ib },
        { s: col('b', dg(ic)), q: ic },
      ],
      goal: '180° から、分かった2つの内角をひく',
      desc: '$180°$ から、2つの内角の和をひく',
      end: bd.show(fig([A, B, IB, IC, an('x', t.wA, dg(p.x), 'e', { bold: true })], `∠A は ${dt(p.x)}`)),
    });
    return b.done({ answer: M(`∠x=${dg(p.x)}`), check: `外角のきまりで確かめると、${M(`${dg(p.x)}+${dg(ib)}=${dg(p.b)}`)}。右の外角と同じになる`, doneGoal: GOT });
  },
  make(t) {
    return until(() => {
      const k = t.pick(['f1', 'f1', 'f2'] as const),
        a = niceAng(t, 75, 150),
        b = k === 'f1' ? niceAng(t, 25, 100) : niceAng(t, 80, 150),
        x = k === 'f1' ? a - b : a + b - 180;
      return x >= 24 && x <= 110 && x !== b && vals('ext', [a, b], [k]);
    });
  },
};

/* ======== 三角形の種類 ======== */

interface T3 {
  a: Rat;
  b: Rat;
  c: Rat;
}
const KIND = (m: number): '鋭角三角形' | '直角三角形' | '鈍角三角形' => (m < 90 ? '鋭角三角形' : m === 90 ? '直角三角形' : '鈍角三角形');
const kindWord = (q: Rat): string => (num(q) < 90 ? '鋭角' : num(q) === 90 ? '直角' : '鈍角');
/** 3つの種類を、図でならべる */
function whyKinds(): Why {
  const one = (a: number, b: number, c: number, i: number, name: string): FigSpec => {
    const t = triFig(a, b, c, { h: 150 });
    const w = [t.wA, t.wB, t.wC];
    return { h: t.h, lines: t.sides, angs: w.map((x, k) => ({ id: `w${k}`, w: x, v: dg([a, b, c][k]), pen: k === i ? 'e' : 'a', right: [a, b, c][k] === 90, ...(k === i ? { bold: true } : { o: 0.6 }) })), alt: name };
  };
  return why('三角形の種類は、どう決まる？', '**いちばん大きい角**が、鋭角か・直角か・鈍角かで決まる。', [
    { play: frames(one(70, 60, 50, 0, '鋭角三角形。いちばん大きい角が 70°'), one(50, 90, 40, 1, '直角三角形。1つの角が 90°'), one(35, 115, 30, 1, '鈍角三角形。いちばん大きい角が 115°')), note: '鋭角三角形（$90°$ より小さい）→ 直角三角形（$90°$）→ 鈍角三角形（$90°$ より大きい）', ms: 1300 },
    { text: '**鋭角**は $90°$ より小さい角、**鈍角**は $90°$ より大きく $180°$ より小さい角。' },
  ]);
}
export const kind: Sub<T3> = {
  kind: {
    k: 'kind',
    name: '三角形の種類',
    group: '三角形',
    sub: '鋭角・直角・鈍角三角形',
    form: '三角形の2つの角が\n{0}° と {1}° のとき、\n鋭角・直角・鈍角三角形のどれ？',
    f: [angField('1つめの角'), angField('2つめの角')],
    ex: [vals('kind', [40, 30]), vals('kind', [65, 55]), vals('kind', [35, 55])],
    note: '2つの角の和は、$180°$ より小さく',
  },
  read(v) {
    const a = rAng(v, 0, '1つめの角', 5, 170),
      b = rAng(v, 1, '2つめの角', 5, 170);
    return { a, b, c: checkSum(a, b, '1つめの角', '2つめの角') };
  },
  fig(p, blank) {
    const t = triFig(num(p.c), num(p.a), num(p.b));
    const [v1, v2] = blank ? MARK : [dg(p.a), dg(p.b)];
    return angleScene({ h: t.h, lines: t.sides, angs: [an('a', t.wB, v1, 'a'), an('b', t.wC, v2, 'c'), an('x', t.wA, 'x', 'e')], alt: `三角形。2つの角が ${dt(p.a)} と ${dt(p.b)}、残りが x` });
  },
  text: (p) => `三角形の種類：${dt(p.a)} と ${dt(p.b)}`,
  ask: (p) => ({ text: `2つの内角が $${dg(p.a)}$ と $${dg(p.b)}$ の三角形は、鋭角三角形・直角三角形・鈍角三角形のどれ？` }),
  start: () => '三角形の種類を決める',
  solve(p) {
    const b = steps(),
      bd = new Board(),
      t = triFig(num(p.c), num(p.a), num(p.b));
    const V = col('a', dg(p.a)),
      W = col('c', dg(p.b)),
      A = an('a', t.wB, dg(p.a), 'a'),
      B = an('b', t.wC, dg(p.b), 'c'),
      x = an('x', t.wA, 'x', 'e'),
      x1 = an('x', t.wA, dg(p.c), 'e', { bold: true });
    const fig = (angs: AngSpec[], alt: string): FigSpec => ({ h: t.h, lines: t.sides, angs, alt });
    b.start(say('いちばん大きい角は、何度？'), { label: '問題の図', goal: '三角形の種類を決める', desc: `分かっているのは2つだけ。残りの角 ${M(X)} が、いちばん大きいかもしれない${roughNote(t.exact)}`, ...bd.show(fig([A, B, x], this.fig(p).alt)) });
    minus(b, {
      lhs: X,
      parts: [
        { s: V, q: p.a },
        { s: W, q: p.b },
      ],
      label: '残りの角を求める',
      goal: 'まず、3つめの角を求める',
      desc: '三角形の内角の和は $180°$。分かっている2つをひく',
      why: whySum(num(p.c), num(p.a), num(p.b), ['x', dg(p.a), dg(p.b)], ['e', 'a', 'c']),
      end: bd.show(fig([A, B, x1], `残りの角は ${dt(p.c)}`)),
    });
    const all = [p.a, p.b, p.c].map((q, i) => ({ q, id: ['a', 'b', 'x'][i], w: [t.wB, t.wC, t.wA][i] }));
    const top = all.reduce((m, y) => (num(y.q) > num(m.q) ? y : m)),
      small = all.reduce((m, y) => (num(y.q) < num(m.q) ? y : m)),
      m = num(top.q),
      name = KIND(m);
    const sorted = [...all].sort((y, z) => num(y.q) - num(z.q));
    const pen = { a: 'a', b: 'c', x: 'e' } as const;
    b.add(ctr(sorted.map((y) => col(pen[y.id as 'a' | 'b' | 'x'], dg(y.q))).join('≦').replace(/≦(?=[^≦]*$)/, num(sorted[1].q) === num(sorted[2].q) ? '=' : '<').replace(/^([^≦]*)≦/, num(sorted[0].q) === num(sorted[1].q) ? '$1=' : '$1<')), {
      label: 'いちばん大きい角を見る',
      goal: '種類を決める角をえらぶ',
      desc: `3つの角のうち、いちばん大きいのは ${M(dg(top.q))}`,
      ...bd.show(fig([A, B, x1].map((y) => (y.id === top.id ? hot(y) : dim(y, 0.35))), `いちばん大きい角 ${dt(top.q)} に注目した図`)),
      quiz: quiz('三角形の種類は、どの角で決まる？', 'いちばん大きい角', [
        ['いちばん小さい角', `どの三角形も、いちばん小さい角は $90°$ より小さい。$${dg(small.q)}$ だけでは、区別できないよ`],
        ['はじめに分かっている角', '残りの角が、いちばん大きいこともある。3つとも見てから決めよう'],
        ['2つの角の和', '和ではなくて、1つの角を $90°$ とくらべるんだよ'],
      ]),
      why: whyKinds(),
    });
    const sq: AngSpec = { id: 'sq', w: { o: top.w.o, a0: top.w.a0, a1: top.w.a0 + 90 }, v: '90°', pen: 'b', r: 60, span: true };
    b.add(m === 90 ? eq(dg(top.q), '90°') : ctr(`${dg(top.q)}${m < 90 ? '<' : '>'}90°`), {
      label: '90° とくらべる',
      goal: '鋭角か、直角か、鈍角かを決める',
      desc: m < 90 ? `いちばん大きい角でも、$90°$ より小さい（**鋭角**）。だから、3つとも鋭角の **${name}**` : m === 90 ? `いちばん大きい角が、ちょうど $90°$（**直角**）。だから、**${name}**` : `いちばん大きい角が、$90°$ より大きい（**鈍角**）。だから、**${name}**`,
      /* ちょうど 90° のときは、直角の印（□）をつける */
      ...bd.show(fig([...[A, B, x1].map((y) => (y.id === top.id ? { ...y, bold: true, ...(m === 90 ? { right: true, r: 14 } : {}) } : dim(y, 0.35))), sq], m === 90 ? 'いちばん大きい角に、直角の印をつけた図' : 'いちばん大きい角と 90° をくらべた図')),
      quiz: quiz(`いちばん大きい角が $${dg(top.q)}$ の三角形は？`, name, [
        ...(['鋭角三角形', '直角三角形', '鈍角三角形'] as const)
          .filter((y) => y !== name)
          .map((y): [string, string] => [y, y === '鋭角三角形' ? '$90°$ より小さい角があるだけでは、鋭角三角形とはいえない。3つとも小さいかな' : y === '直角三角形' ? '直角三角形は、$90°$ ちょうどの角があるとき' : '鈍角三角形は、$90°$ より大きい角があるとき']),
      ]),
      why: why('1つの角だけで決めていいの？', '内角の和は $180°$ だから、$90°$ 以上の角は、**1つしか入らない**。', [
        { lines: [ctr('90°+90°=180°')], note: '$90°$ が2つあると、それだけで $180°$。3つめの角が無くなってしまう' },
        { text: `だから、いちばん大きい角 ${M(dg(top.q))} を見れば、ほかの2つがどんな角かも分かる。` },
      ], '1つの角が鋭角でも、鋭角三角形とはかぎらない。**どの三角形にも、鋭角は2つ以上ある**。'),
    });
    return b.done({ answer: `**${name}**`, check: `3つの角は、${all.map((y) => `${M(dg(y.q))}（${kindWord(y.q)}）`).join('、')}`, doneGoal: '三角形の種類が決まった' });
  },
  make(t) {
    return until(() => {
      const a = niceAng(t, 20, 85),
        r = t.rng(),
        b = r < 0.25 ? 90 - a : niceAng(t, 20, 85),
        c = 180 - a - b;
      return b >= 15 && c >= 20 && c <= 135 && vals('kind', [a, b]);
    });
  },
};

/* ======== 2つの三角形（リボンの形） ======== */

interface T4 {
  a: Rat;
  b: Rat;
  c: Rat;
  x: Rat;
}
interface T4Fig {
  A: P2;
  B: P2;
  C: P2;
  D: P2;
  O: P2;
  lines: LineSpec[];
  names: NameSpec[];
}
/** 線分 AD と BC が、点 O で交わる。左の三角形が OAB、右の三角形が OCD。
 * 紙は横に長いので、三角形を左右にならべると、たてにならべるより大きくかける */
function t4geo(p: T4): T4Fig {
  const [a, b, c, d] = [p.a, p.b, p.c, p.x].map(num),
    w = 180 - a - b,
    S = (x: number): number => Math.sin(x * RAD);
  const turn = (b - a) / 6;
  const uA = 90 + w / 2 + turn,
    uB = 90 - w / 2 + turn;
  /* 上と右の三角形の高さを、だいたい同じにする */
  const h1 = Math.max(S(b) * S(uA), S(a) * S(uB)) / S(w),
    h2 = Math.max(S(c) * S(uA), S(d) * S(uB)) / S(w);
  const w1 = Math.max(S(b), S(a)) / S(w),
    w2 = Math.max(S(c), S(d)) / S(w);
  const s1 = Math.min(1 / h1, 1.9 / w1),
    s2 = Math.min(1 / h2, 1.9 / w2);
  const O: P2 = [0, 0];
  /* 上下にならんだ形で決めてから、横にたおす（A が左上、B が左下、C が右上、D が右下に来るように、うら返しながら） */
  const raw = [polar(O, (s1 * S(b)) / S(w), uA), polar(O, (s1 * S(a)) / S(w), uB), polar(O, (s2 * S(d)) / S(w), uB + 180), polar(O, (s2 * S(c)) / S(w), uA + 180), O].map(([x, y]): P2 => [-y, -x]);
  const [A, B, C, D, o] = fitTo(raw, { x0: 34, y0: 28, x1: 309, y1: 186 });
  return {
    A,
    B,
    C,
    D,
    O: o,
    lines: [
      { id: 'ab', a: A, b: B },
      { id: 'ad', a: A, b: D },
      { id: 'bc', a: B, b: C },
      { id: 'cd', a: C, b: D },
    ],
    names: [
      { p: A, v: 'A', from: o },
      { p: B, v: 'B', from: o },
      { p: C, v: 'C', from: o },
      { p: D, v: 'D', from: o },
      /* 上には、あとで ∠y が入る。はじめから下に書いておく */
      { p: o, v: 'O', from: [o[0], o[1] + 20] },
    ],
  };
}
function t4fig(p: T4, blank = false): FigSpec {
  const g = t4geo(p),
    [v1, v2, v3] = blank ? MARK : [dg(p.a), dg(p.b), dg(p.c)];
  return {
    h: 214,
    lines: g.lines,
    names: g.names,
    angs: [an('a', wedge(g.B, g.A, g.O), v1, 'a'), an('b', wedge(g.A, g.B, g.O), v2, 'c'), an('c', wedge(g.O, g.C, g.D), v3, 'd'), an('x', wedge(g.C, g.D, g.O), 'x', 'e')],
    alt: `線分 AD と BC が点 O で交わる図。∠A が ${dt(p.a)}、∠B が ${dt(p.b)}、∠C が ${dt(p.c)}、∠D が x`,
  };
}
export const two: Sub<T4> = {
  kind: {
    k: 'two',
    name: '2つの三角形',
    group: '三角形',
    sub: 'リボンの形・外角を2回使う',
    form: '線分 $AD$ と $BC$ が交わっている。\n$∠A=$ {0}°、$∠B=$ {1}°、\n$∠C=$ {2}° のとき、\n$∠D$（$∠x$）の大きさは？',
    f: [angField('∠A'), angField('∠B'), angField('∠C')],
    ex: [vals('two', [50, 60, 45]), vals('two', [38, 72, 55]), vals('two', [65, 40, 70])],
    note: '$∠A+∠B$ は、$∠C$ より大きく',
  },
  read(v) {
    const a = rAng(v, 0, '∠A', 10, 150),
      b = rAng(v, 1, '∠B', 10, 150),
      c = rAng(v, 2, '∠C', 10, 150);
    checkSum(a, b, '∠A', '∠B', 15);
    const x = qsub(sumQ(a, b), c);
    if (num(x) <= 0) throw new UserError('∠A と ∠B の和は、∠C と ∠D の和と同じになります。∠C を、∠A と ∠B の和より小さくしてください');
    if (num(x) < 10) throw new UserError('∠D が小さすぎて、図がつぶれてしまいます。∠C を、もう少し小さくしてください');
    return { a, b, c, x };
  },
  fig: (p, blank) => angleScene(t4fig(p, blank)),
  text: (p) => `2つの三角形：${dt(p.a)}、${dt(p.b)}、${dt(p.c)} と x`,
  ask: () => ({ text: `線分 $AD$ と $BC$ が、点 $O$ で交わっている。\n${ASK}` }),
  start: () => '∠x の大きさを求める',
  solve(p) {
    const b = steps(),
      bd = new Board(),
      g = t4geo(p),
      s0 = t4fig(p),
      [A, B, C, x] = s0.angs!,
      V = col('a', dg(p.a)),
      W = col('c', dg(p.b)),
      U = col('d', dg(p.c)),
      Y = '#b{∠y}',
      s = sumQ(p.a, p.b);
    const wy = wedge(g.A, g.O, g.C);
    const fig = (angs: AngSpec[], alt: string, o: (id: string) => number = () => 1): FigSpec => ({ ...s0, lines: s0.lines.map((l) => (o(l.id) < 1 ? { ...l, o: o(l.id) } : l)), angs, alt });
    const y = an('y', wy, 'y', 'b', { r: 28 }),
      ys = an('y', wy, 'y', 'b', { span: true, r: spanR([num(p.a), num(p.b)], 0.86 * Math.min(dist(g.O, g.A), dist(g.O, g.C))) });
    /* ∠A は錯角の向き（半回転）、∠B は同位角の向きで、O の上がわに入る */
    const a2 = an('a2', turnW(slideW(A.w, g.O), 180), dg(p.a), 'a'),
      b2 = an('b2', slideW(B.w, g.O), dg(p.b), 'c');
    b.start(eq(X, '"？"'), { label: '問題の図', goal: '∠x の大きさを求める', desc: '三角形が2つ、点 $O$ でくっついている。2つの三角形を**つなぐ角**をさがそう', ...bd.show(s0) });
    b.add(say(`$∠AOC$ を ${M(Y)} とする`), {
      label: '間の角に名前をつける',
      goal: '2つの三角形をつなぐ角を見つける',
      desc: `${M(Y)} は、左の三角形の**外角**。右の三角形の**外角**でもある`,
      ...bd.show(fig([A, B, C, x, hot(y)], '∠AOC を y とした図')),
      quiz: quiz('$∠AOC$ は、どんな角？', '左の三角形と右の三角形、どちらにとっても外角', [
        ['左の三角形の内角', '左の三角形の内角は、$∠A$・$∠B$・$∠AOB$。$∠AOC$ は、三角形の外にあるよ'],
        ['$∠A$ の対頂角', '対頂角は、交わる点で向かいあう角。$∠A$ とは、場所がちがうよ'],
      ]),
      why: why('なぜ、外角に目をつけるの？', `外角は、**2つの内角の和**。左の三角形でも、右の三角形でも、同じ $∠y$ が出てくるから、2つをつなげられる。`, [
        {
          play: frames(
            { ...fig([A, B, C, x, y], '∠y'), h: s0.h },
            fig([A, B, dim(C, 0.2), dim(x, 0.2), y], '左の三角形の外角', (id) => (id === 'cd' ? 0.2 : 1)),
            fig([dim(A, 0.2), dim(B, 0.2), C, x, y], '右の三角形の外角', (id) => (id === 'ab' ? 0.2 : 1)),
          ),
          note: '左の三角形だけを見ても、右の三角形だけを見ても、$∠y$ は外角になっている',
        },
      ]),
    });
    b.add(eq(Y, `${V}+${W}=${dg(s)}`), {
      label: '左の三角形の外角',
      goal: '左の三角形で、∠y の大きさを決める',
      desc: `左の三角形 $OAB$ を見る。外角 ${M(Y)} は、${M(V)} と ${M(W)} の和`,
      ...bd.move(
        fig([A, B, dim(C, 0.3), dim(x, 0.3), ys, a2, b2], '外角 y の中に、∠A と ∠B が入った図', (id) => (id === 'cd' ? 0.3 : 1)),
        [
          { id: 'a2', from: 'a', via: 'both', spin: 180, at: [0, 0.6] },
          { id: 'b2', from: 'b', via: 'slide', at: [0.4, 1] },
        ],
        2400,
      ),
      quiz: quizExt('$∠y$', '$∠A$', '$∠B$', '$∠AOB$', { v: [p.a, p.b] }),
      why: whyExt(p.a, p.b),
    });
    b.add(eq(`${U}+${X}`, `#b{${dg(s)}}`), {
      label: '右の三角形の外角',
      goal: '同じ ∠y を、右の三角形の外角として見る',
      desc: `こんどは、右の三角形 $OCD$ を見る。外角 ${M(Y)} は、${M(U)} と ${M(X)} の和でもある`,
      ...bd.show(fig([dim(A, 0.3), dim(B, 0.3), hot(C), hot(x), an('y', wy, dg(s), 'b', { r: 28 })], '右の三角形に注目した図', (id) => (id === 'ab' ? 0.3 : 1))),
      quiz: quiz(
        '右の三角形で、$∠y$ と等しいのは？',
        '$∠C$ と $∠x$ の和',
        wrongs(
          ['$∠C$ と等しい', '外角は、**2つの**内角の和だよ。あと1つは、どの角かな'],
          ['$180°$ から $∠C$ と $∠x$ をひいた角', 'それは、右の三角形の**内角** $∠COD$ だよ', num(s) === 90],
          ['$∠A$ と $∠x$ の和', '$∠A$ は、左の三角形の角。右の三角形の内角だけを使おう', num(p.a) === num(p.c)],
        ),
      ),
      why: why('2つの三角形を、くらべていいの？', `同じ $∠y$ を、2通りに書いただけ。だから、**2つの和は等しい**。`, [
        { lines: [eq(Y, `${V}+${W}`), eq(Y, `${U}+${X}`), eq(`${V}+${W}`, `${U}+${X}`)], note: '「左の2つの角の和 ＝ 右の2つの角の和」。この形では、いつでも成り立つ' },
      ]),
    });
    minus(b, {
      lhs: X,
      from: { s: col('b', dg(s)), q: s },
      parts: [{ s: U, q: p.c }],
      label: '分かっている角をひく',
      goal: '式を計算して、∠x の大きさを決める',
      desc: `${M(col('b', dg(s)))} から、${M(U)} をひいた残りが ${M(X)}`,
      ng: [
        [M(dg(rest(s))), 'それは、間の $∠AOB$ の大きさ。求めるのは $∠D$ だよ'],
        [M(dg(qsub(sumQ(p.a, p.c), p.b).n > 0 ? qsub(sumQ(p.a, p.c), p.b) : qadd(p.a, p.c))), '同じ三角形にある角どうしを、たそう。$∠A$ と $∠B$、$∠C$ と $∠x$ の組だよ'],
      ],
      end: bd.show(fig([A, B, C, an('x', x.w, dg(p.x), 'e', { bold: true })], `∠D は ${dt(p.x)}`)),
    });
    return b.done({ answer: M(`∠x=${dg(p.x)}`), check: `左の2つの和 ${M(`${dg(p.a)}+${dg(p.b)}=${dg(s)}`)}、右の2つの和 ${M(`${dg(p.c)}+${dg(p.x)}=${dg(s)}`)}。同じになった`, doneGoal: GOT });
  },
  make(t) {
    return until(() => {
      const [a, b, c] = [niceAng(t, 28, 85), niceAng(t, 28, 85), niceAng(t, 28, 85)],
        x = a + b - c;
      return a + b >= 75 && a + b <= 135 && x >= 25 && x <= 90 && x !== a && x !== b && c !== a && c !== b && vals('two', [a, b, c]);
    });
  },
};

/* ======== 三角定規 ======== */

type RK = 'f1' | 'f2' | 'f3';
interface T5 {
  k: RK;
}
interface T5Fig {
  /** 45° の三角定規・30° と 60° の三角定規の頂点 */
  t1: [P2, P2, P2];
  t2: [P2, P2, P2];
  /** 斜辺どうしの交点 */
  X: P2;
  a: AngSpec;
  b: AngSpec;
  x: Wedge;
  ans: number;
}
const R3 = Math.sqrt(3);
function t5geo(k: RK): T5Fig {
  if (k === 'f3') {
    const L = 142,
      s = 96;
    const O: P2 = [92, 30];
    const raw1: [P2, P2, P2] = [O, [O[0] + L, O[1]], [O[0], O[1] + L]],
      raw2: [P2, P2, P2] = [O, [O[0] + s, O[1]], [O[0], O[1] + s * R3]];
    const X = meet(raw1[1], raw1[2], raw2[1], raw2[2])!;
    return { t1: raw1, t2: raw2, X, a: an('a', wedge(O, raw1[1], raw1[2]), '45°', 'a'), b: an('b', wedge(O, raw2[1], raw2[2]), '60°', 'c'), x: wedge(raw2[1], X, raw1[1]), ans: 15 };
  }
  if (k === 'f2') {
    /* 45° と 60° のとがった角を、直線の上の1点でつきあわせる */
    const P: P2 = [178, 30],
      L = 138,
      s = 92;
    const t1: [P2, P2, P2] = [P, [P[0] - L, 30], [P[0] - L, 30 + L]],
      t2: [P2, P2, P2] = [P, [P[0] + s, 30], [P[0] + s, 30 + s * R3]];
    return { t1, t2, X: P, a: an('a', wedge(t1[1], P, t1[2]), '45°', 'a'), b: an('b', wedge(t2[1], P, t2[2]), '60°', 'c'), x: wedge(t1[2], P, t2[2]), ans: 75 };
  }
  const w = 156;
  const P: P2 = [92, 30],
    Qq: P2 = [P[0] + w, 30];
  const t1: [P2, P2, P2] = [P, Qq, [Qq[0], 30 + w]],
    t2: [P2, P2, P2] = [Qq, P, [P[0], 30 + w * Math.tan(30 * RAD)]];
  const X = meet(t1[0], t1[2], t2[0], t2[2])!;
  return { t1, t2, X, a: an('a', wedge(Qq, P, t1[2]), '45°', 'a'), b: an('b', wedge(P, Qq, t2[2]), '30°', 'c'), x: wedge(P, X, Qq), ans: 105 };
}
function t5fig(p: T5): FigSpec {
  const g = t5geo(p.k);
  const rightAt = (t: [P2, P2, P2], id: string, pen: 'a' | 'c'): AngSpec => {
    const i = p.k === 'f3' ? 0 : 1;
    return { id, w: wedge(t[(i + 1) % 3], t[i], t[(i + 2) % 3]), right: true, pen, r: 11 };
  };
  const side = (id: string, t: [P2, P2, P2], pen: 'a' | 'c'): LineSpec[] => t.map((q, i) => ({ id: `${id}${i}`, a: q, b: t[(i + 1) % 3], pen }));
  return {
    h: 206,
    back: [poly('p1', g.t1, { fill: 0.1, pen: 'a', line: false }), poly('p2', g.t2, { fill: 0.1, pen: 'c', line: false })] as El[],
    lines: [...(p.k === 'f2' ? [{ id: 'l', a: [18, 30] as P2, b: [326, 30] as P2 }] : []), ...side('u', g.t1, 'a'), ...side('v', g.t2, 'c')],
    angs: [g.a, g.b, an('x', g.x, 'x', 'e'), rightAt(g.t1, 'r1', 'a'), ...(p.k === 'f3' ? [] : [rightAt(g.t2, 'r2', 'c')])],
    alt: p.k === 'f2' ? '1本の直線の上で、45° の三角定規（青）の角と、60° の三角定規（緑）の角をつきあわせた図。間の角が x' : '45° の三角定規（青）と、30° と 60° の三角定規（緑）を重ねた図。斜めの辺どうしが交わってできる角が x',
  };
}
export const ruler: Sub<T5> = {
  kind: {
    k: 'ruler',
    name: '三角定規',
    group: '三角形',
    sub: '1組の三角定規でできる角',
    form: '1組の三角定規を、図 {a} のように置いた。\n$∠x$ の大きさは？',
    f: [],
    o: [
      {
        name: '置き方',
        items: [
          { v: 'f1', t: 'あ' },
          { v: 'f2', t: 'い' },
          { v: 'f3', t: 'う' },
        ],
      },
    ],
    ex: [vals('ruler', [], ['f1']), vals('ruler', [], ['f2']), vals('ruler', [], ['f3'])],
    note: '置き方を、図を見てえらぶ',
  },
  read: (v) => ({ k: rOpt(v, 0, ['f1', 'f2', 'f3']) }),
  fig: (p) => {
    const s = t5fig(p);
    return angleScene({ ...s, angs: s.angs!.map((a) => (a.id === 'a' || a.id === 'b' ? { ...a, v: '', o: 0.4 } : a)) });
  },
  text: (p) => `三角定規でできる角（図 ${{ f1: 'あ', f2: 'い', f3: 'う' }[p.k]}）`,
  ask: (p) => ({ text: `1組の三角定規を、${p.k === 'f2' ? '直線の上に、図のようにならべた' : '図のように重ねた'}。\n${ASK}` }),
  start: () => '∠x の大きさを求める',
  solve(p) {
    const b = steps(),
      bd = new Board(),
      g = t5geo(p.k),
      s0 = t5fig(p),
      sharp = p.k === 'f1' ? 30 : 60;
    const V = '#a{45°}',
      W = `#c{${sharp}°}`;
    const noAng = s0.angs!.map((a) => (a.id === 'a' || a.id === 'b' ? { ...a, v: '', o: 0.4 } : a));
    const RT = s0.angs!.filter((a) => a.right).map((a) => dim(a, 0.45));
    const base = { ...s0, angs: [g.a, g.b, an('x', g.x, 'x', 'e'), ...RT] };
    const over = (ps: P2[], alt: string): FigSpec => ({ ...base, back: [...s0.back!, poly('mid', ps, { fill: 0.22, pen: 'e', line: false })], alt });
    b.start(eq(X, '"？"'), { label: '問題の図', goal: '∠x の大きさを求める', desc: '角の大きさは、どこにも書いていない。でも、**三角定規の角**は決まった大きさだよ', ...bd.show({ ...s0, angs: noAng }) });
    b.add(say(`#a{青}の角は ${M(V)}、#c{緑}の角は ${M(W)}`), {
      label: '三角定規の角を書く',
      goal: '分かっている角を、図に書きこむ',
      desc: '青い三角定規は $45°$・$45°$・$90°$。緑の三角定規は $30°$・$60°$・$90°$',
      ...bd.show({ ...base, angs: [hot(g.a), hot(g.b), an('x', g.x, 'x', 'e'), ...RT], alt: `青い角が 45°、緑の角が ${sharp}°` }),
      quiz: quiz('三角定規の角の組は、どれとどれ？', '$45°$・$45°$・$90°$ と、$30°$・$60°$・$90°$', [
        ['$60°$・$60°$・$60°$ と、$30°$・$60°$・$90°$', '三角定規には、どちらにも**直角**があるよ'],
        ['$45°$・$45°$・$90°$ と、$40°$・$50°$・$90°$', '細長いほうは、正三角形を半分にした形。$60°$ の半分は何度かな'],
      ]),
      why: why('三角定規の角は、なぜ決まっているの？', '1つは**正方形の半分**、もう1つは**正三角形の半分**の形だから。', [
        { lines: [ctr('90°÷2=#a{45°}'), ctr('60°÷2=#c{30°}')], note: '正方形を対角線で半分にすると $45°$。正三角形を半分にすると、$60°$ の角の1つが $30°$ になる' },
      ]),
    });
    if (p.k === 'f3') {
      b.add(eq(`${V}+${X}`, W), {
        label: '外角を見つける',
        goal: '∠x をふくむ三角形と、その外角をさがす',
        desc: `右下の細長い三角形を見る。${M(W)} は、その三角形の**外角**になっている`,
        ...bd.show(over([g.t2[1], g.t1[1], g.X], '右下の三角形に注目した図')),
        quiz: quiz('$∠x$ と、分かっている角の関係は？', '$45°$ と $∠x$ をたすと、$60°$（外角）', [
          ['$45°$ と $60°$ と $∠x$ をたすと、$180°$', '$60°$ は、$∠x$ のある三角形の**外**の角だよ。内角ではないね'],
          ['$∠x$ は $45°$ と等しい', '図の $∠x$ は、とても細い角。$45°$ より、ずっと小さいよ'],
        ]),
        why: whyExt(Q(15), Q(45), { v: ['x', '45°'] }),
      });
      minus(b, {
        lhs: X,
        from: { s: W, q: Q(60) },
        parts: [{ s: V, q: Q(45) }],
        label: '外角からひく',
        goal: '外角から、分かっている内角をひく',
        desc: `外角 ${M(W)} から、${M(V)} をひいた残りが ${M(X)}`,
        ng: [[M('75°'), '$180°$ からひく形ではないよ。$60°$ は外角だから、$45°$ と $∠x$ の和だね']],
        end: bd.show({ ...base, angs: [g.a, g.b, an('x', g.x, '15°', 'e', { bold: true }), ...RT], alt: 'x は 15°' }),
      });
      return b.done({ answer: M('∠x=15°'), check: `${M('45°+15°=60°')} で、外角とぴったり合う`, doneGoal: GOT });
    }
    if (p.k === 'f1')
      b.add(eq(`${V}+${W}+${X}`, '180°'), {
        label: '三角形を見つける',
        goal: '∠x をふくむ三角形をさがす',
        desc: '2枚が重なった所に、**三角形**ができている。その内角の和は $180°$',
        ...bd.show(over([g.t1[0], g.t2[0], g.X], '2枚が重なった三角形に注目した図')),
        quiz: quiz('$∠x$ を求めるのに使う三角形は？', '2枚が重なった所の三角形', [
          ['青い三角定規そのもの', '$∠x$ は、青い三角定規の角ではないよ。$∠x$ を角にもつ三角形をさがそう'],
          ['緑の三角定規そのもの', '$∠x$ は、緑の三角定規の角ではないよ。$∠x$ を角にもつ三角形をさがそう'],
        ]),
        why: whySum(g.ans, 45, sharp, ['x', '45°', `${sharp}°`], ['e', 'a', 'c']),
      });
    else
      b.add(eq(`${V}+${W}+${X}`, '180°'), {
        label: '一直線を見つける',
        goal: '1点に集まった3つの角の関係を見る',
        desc: `${M(V)}・${M(X)}・${M(W)} が、直線の上でならんでいる。3つで**一直線**（$180°$）`,
        ...bd.show({ ...base, angs: [flat('z', g.X, 0, 56), g.a, g.b, an('x', g.x, 'x', 'e'), ...RT], alt: '3つの角がならんで一直線' }),
        quiz: quiz('ならんだ3つの角の関係は？', 'たすと $180°$（一直線）', [
          ['たすと $90°$（直角）', '直角の印は、三角定規の角にある。つきあわせた点の角ではないよ'],
          ['たすと $360°$（1まわり）', '1まわりは、直線の下がわもふくむ。ここは、直線の上だけだよ'],
        ]),
        why: whyLine(),
      });
    minus(b, {
      lhs: X,
      parts: [
        { s: V, q: Q(45) },
        { s: W, q: Q(sharp) },
      ],
      goal: '180° から、2つの角をひく',
      desc: '$180°$ から、分かっている2つの角の和をひく',
      end: bd.show({ ...base, angs: [g.a, g.b, an('x', g.x, `${g.ans}°`, 'e', { bold: true }), ...RT], alt: `x は ${g.ans}°` }),
    });
    return b.done({ answer: M(`∠x=${g.ans}°`), check: `${p.k === 'f1' ? '重なった三角形の内角' : '3つの角'}をたすと、${M(`45°+${sharp}°+${g.ans}°=180°`)}`, doneGoal: GOT });
  },
  make: (t) => vals('ruler', [], [t.pick(['f1', 'f2', 'f3'])]),
};

/* ======== 平行線と三角形 ======== */

interface T6 {
  a: Rat;
  b: Rat;
  k: 'f1' | 'f2' | 'f3';
  x: Rat;
}
interface T6Fig {
  h: number;
  lines: LineSpec[];
  names: NameSpec[];
  a: Wedge;
  b: Wedge;
  x: Wedge;
  /** うつした先の角 */
  a2: Wedge;
  /** 三角形の頂点（ぬりつぶして見せる） */
  tri: P2[];
  /** 三角形の、残りの内角 */
  c: Wedge;
}
function t6geo(p: Pick<T6, 'a' | 'b' | 'k' | 'x'>): T6Fig {
  const h = 210,
    [a, b] = [p.a, p.b].map(num),
    cot = (d: number): number => 1 / Math.tan(d * RAD);
  const line = (id: string, y: number, name: string): LineSpec => ({ id, a: [16, y], b: [318, y], name, par: 1, parAt: 0.9 });
  if (p.k === 'f1') {
    /* 頂点 A が ℓ の上、B と C が m の上。① は ℓ と AB の間、② は ∠C */
    const lo = Math.min(0, cot(a)),
      hi = Math.max(cot(a), cot(a) + cot(b));
    const H = Math.min(118, 206 / Math.max(0.9, hi - lo));
    const y0 = (h - H) / 2 - 2,
      y1 = y0 + H,
      width = H * (cot(a) + cot(b));
    /* うつす角が B の左がわを通るので、左を広くあける */
    const bx = 178 - (H * (lo + hi)) / 2,
      B: P2 = [bx, y0],
      C: P2 = [bx + width, y0],
      A: P2 = [bx + H * cot(a), y1];
    return {
      h,
      lines: [line('l', y1, 'ℓ'), line('m', y0, 'm'), { id: 'ab', a: A, b: B }, { id: 'ac', a: A, b: C }],
      names: [{ p: A, v: 'A' }, { p: B, v: 'B' }, { p: C, v: 'C' }],
      a: dirW(A, 180, dirOf(A, B)),
      b: wedge(A, C, B),
      x: wedge(B, A, C),
      a2: wedge(A, B, C),
      tri: [A, B, C],
      c: wedge(A, C, B),
    };
  }
  if (p.k === 'f2') {
    /* A・B が ℓ の上、C・D が m の上。AD と BC が O で交わる。① は ∠OAB、② は ∠OCD */
    const H = Math.min(140, 210 / Math.max(0.9, 0.5 * (Math.abs(cot(a)) + Math.abs(cot(b))) * 2 * 0.9));
    const y0 = (h - H) / 2,
      y1 = y0 + H,
      up = H * 0.45,
      dn = H - up;
    /* O をまん中あたりに。A は O の左上（① が鋭角のとき） */
    const raw: P2[] = [[-up * cot(a), y1], [up * cot(b), y1], [-dn * cot(b), y0], [dn * cot(a), y0], [0, y0 + dn]];
    const lo = Math.min(...raw.map((q) => q[0])),
      hi = Math.max(...raw.map((q) => q[0])),
      ox = 162 - (lo + hi) / 2;
    const [A, B, C, D, O] = raw.map((q): P2 => [q[0] + ox, q[1]]);
    return {
      h,
      lines: [line('l', y1, 'ℓ'), line('m', y0, 'm'), { id: 'ad', a: A, b: D }, { id: 'bc', a: B, b: C }],
      names: [{ p: A, v: 'A' }, { p: B, v: 'B' }, { p: C, v: 'C' }, { p: D, v: 'D' }],
      a: wedge(B, A, O),
      b: wedge(O, C, D),
      x: wedge(A, O, C),
      a2: wedge(C, D, O),
      tri: [O, C, D],
      c: wedge(C, D, O),
    };
  }
  /* f3：頂点 A が ℓ の上がわ。① は ℓ と AB の角（A がわ）、② は ∠C の外角 */
  const H = Math.min(150, 200 / Math.max(0.8, Math.abs(cot(a)) + Math.abs(cot(180 - b)) || 0.8));
  const y0 = 34 + (150 - H) / 2,
    y1 = y0 + H * 0.46;
  const B0 = 0,
    ax = H * cot(a),
    C0 = ax + H * cot(180 - b);
  const lo = Math.min(B0, ax, C0),
    hi = Math.max(B0, ax, C0),
    ox = 146 - (lo + hi) / 2;
  const A: P2 = [ax + ox, y0 + H],
    B: P2 = [B0 + ox, y0],
    C: P2 = [C0 + ox, y0];
  const at = (u: P2, v: P2): P2 => [u[0] + ((v[0] - u[0]) * (y1 - y0)) / H, y1];
  const Pp = at(B, A),
    Qp = at(C, A);
  return {
    h,
    lines: [line('l', y1, 'ℓ'), line('m', y0, 'm'), { id: 'ab', a: A, b: B }, { id: 'ac', a: A, b: C }],
    names: [{ p: A, v: 'A' }, { p: B, v: 'B' }, { p: C, v: 'C' }],
    a: wedge(A, Pp, Qp),
    b: dirW(C, 0, dirOf(C, A)),
    x: wedge(B, A, C),
    a2: wedge(A, B, C),
    tri: [A, B, C],
    c: wedge(A, C, B),
  };
}
function t6fig(p: T6, blank = false): FigSpec {
  const g = t6geo(p),
    [v1, v2] = blank ? MARK : [dg(p.a), dg(p.b)];
  return {
    h: g.h,
    lines: g.lines,
    names: g.names,
    angs: [an('a', g.a, v1, 'a'), an('b', g.b, v2, 'c'), an('x', g.x, 'x', 'e')],
    alt: p.k === 'f1' ? `平行な2直線の間に三角形 ABC。A は ℓ の上、B と C は m の上。ℓ と AB の角が ${dt(p.a)}、∠C が ${dt(p.b)}、∠A が x` : p.k === 'f2' ? `平行な2直線の間で、2本の線分が交わる図。左上の角が ${dt(p.a)}、左下の角が ${dt(p.b)}、交わる所の左の角が x` : `三角形 ABC に、辺 BC と平行な直線 ℓ が交わる図。ℓ と AB の角が ${dt(p.a)}、∠C の外角が ${dt(p.b)}、∠A が x`,
  };
}
export const cut: Sub<T6> = {
  kind: {
    k: 'cut',
    name: '平行線と三角形',
    group: '三角形',
    sub: '角をうつして、三角形で考える',
    form: '$ℓ//m$（図 {a}）。\n①の角 {0}°、②の角 {1}°\nのとき、$∠x$ の大きさは？',
    f: [angField('①の角'), angField('②の角')],
    o: [
      {
        name: '図',
        items: [
          { v: 'f1', t: 'あ' },
          { v: 'f2', t: 'い' },
          { v: 'f3', t: 'う' },
        ],
      },
    ],
    ex: [vals('cut', [55, 60], ['f1']), vals('cut', [40, 35], ['f2']), vals('cut', [50, 110], ['f3'])],
    note: '図の あ・い・う をえらんで、①②の角を入れる',
  },
  read(v) {
    const a = rAng(v, 0, '①の角', 15, 150),
      b = rAng(v, 1, '②の角', 15, 165),
      k = rOpt(v, 0, ['f1', 'f2', 'f3']);
    if (k === 'f1') return { a, b, k, x: checkSum(a, b, '①', '②', 10) };
    if (k === 'f2') {
      checkSum(a, b, '①', '②', 15);
      if (num(b) > 150) throw new UserError('②の角は、15° から 150° までにしてください');
      return { a, b, k, x: sumQ(a, b) };
    }
    const x = qsub(b, a);
    if (num(x) < 10) throw new UserError('図「う」では、外角②が、①より大きくなります。②を、①より 10° 以上大きくしてください');
    return { a, b, k, x };
  },
  fig: (p, blank) => angleScene(t6fig(p, blank)),
  text: (p) => `平行線と三角形：${dt(p.a)}、${dt(p.b)} と x`,
  ask: () => ({ text: `$ℓ//m$ のとき、${ASK}` }),
  start: () => '∠x の大きさを求める',
  solve(p) {
    const b = steps(),
      bd = new Board(),
      g = t6geo(p),
      s0 = t6fig(p),
      [A, B, x] = s0.angs!,
      V = col('a', dg(p.a)),
      W = col('c', dg(p.b));
    const a2 = an('a2', g.a2, dg(p.a), 'a');
    const back = [poly('tr', g.tri, { fill: 0.1, pen: 'b', line: false })] as El[];
    const fig = (angs: AngSpec[], alt: string, more: Partial<FigSpec> = {}): FigSpec => ({ ...s0, angs, alt, ...more });
    const place = p.k === 'f2' ? 'D' : 'B',
      nm = p.k === 'f3' ? '同位角' : '錯角';
    b.start(eq(X, '"？"'), { label: '問題の図', goal: '∠x の大きさを求める', desc: `${M(V)} の角は、三角形の**外**にある。$ℓ//m$ を使って、三角形の中にうつせないかな`, ...bd.show(s0) });
    b.add(eq(`#a{∠${place}}`, V), {
      label: `${nm}で、角をうつす`,
      goal: '分かっている角を、三角形の中に集める',
      desc: `$ℓ//m$ だから、**${nm}は等しい**。${M(V)} の角が、$∠${place}$ にうつる`,
      ...bd.move(fig([dim(A, 0.4), B, a2, x], `∠${place} も ${dt(p.a)}`, { back }), [{ id: 'a2', from: 'a', via: p.k === 'f3' ? 'slide' : 'slide-turn', ...(p.k === 'f3' ? {} : { spin: 180 }) }]),
      quiz: quiz(`$ℓ//m$ だから、$${dg(p.a)}$ の角と等しいのは？`, `$∠${place}$（${nm}）`, [
        [`$∠C$（${nm}）`, p.k === 'f3' ? '同位角は、同じ直線 $AB$ の上で、同じ位置にある角だよ' : '間を通る線分を見よう。$' + dg(p.a) + '$ の角と同じ線分が、もう1本の平行線と交わる所だよ'],
        [`$∠x$（${nm}）`, '$∠x$ は、平行線にはさまれた位置の角ではないよ。平行線と線分が交わる所を見よう'],
      ]),
      why: p.k === 'f3' ? whyCor(num(p.a), p.a, 3, '○') : p.k === 'f1' ? whyAlt(num(p.a), p.a, 1, '○') : whyAlt(180 - num(p.a), p.a, 2, '○'),
    });
    if (p.k === 'f1') {
      b.add(eq(`${V}+${W}+${X}`, '180°'), {
        label: '内角の和は 180°',
        goal: '三角形 ABC の3つの内角の関係を使う',
        desc: '三角形 $ABC$ の3つの内角がそろった。たすと $180°$',
        ...bd.show(fig([dim(A, 0.3), hot(a2), hot(B), hot(x)], '三角形の3つの内角に注目した図', { back })),
        quiz: quizSum(),
        why: whySum(num(p.x), num(p.a), num(p.b), ['x', dg(p.a), dg(p.b)], ['e', 'a', 'c']),
      });
      minus(b, {
        lhs: X,
        parts: [
          { s: V, q: p.a },
          { s: W, q: p.b },
        ],
        goal: '180° から、分かっている2つの角をひく',
        desc: '$180°$ から、2つの内角の和をひく',
        end: bd.show(fig([dim(A, 0.4), a2, B, an('x', g.x, dg(p.x), 'e', { bold: true })], `x は ${dt(p.x)}`)),
      });
      return b.done({ answer: M(`∠x=${dg(p.x)}`), check: `$ℓ$ の上で見ると、左から ${M(dg(p.a))}、${M(dg(p.x))}、${M(dg(p.b))}（錯角）。たすと $180°$ の一直線になる`, doneGoal: GOT });
    }
    if (p.k === 'f2') {
      b.add(eq(X, `${W}+${V}`), {
        label: '外角のきまりを使う',
        goal: '∠x が、どの三角形の外角かを見る',
        desc: `${M(X)} は、下の三角形の**外角**。となり合わない2つの内角 ${M(W)} と ${M(V)} の和`,
        ...bd.show(fig([dim(A, 0.3), hot(a2), hot(B), hot(x)], '下の三角形の外角が x', { back })),
        quiz: quizExt('$∠x$', '$∠C$', '$∠D$', '$∠COD$', { v: [p.b, p.a] }),
        why: whyExt(p.b, p.a),
      });
      b.add(eq(X, dg(p.x)), {
        label: '2つの内角をたす',
        goal: '式を計算して、∠x の大きさを決める',
        desc: M(`${W}+${V}=${dg(p.x)}`),
        ...bd.show(fig([dim(A, 0.4), a2, B, an('x', g.x, dg(p.x), 'e', { bold: true })], `x は ${dt(p.x)}`)),
        quiz: choose('$∠x$ の大きさは？', M(dg(p.x)), [
          [M(dg(rest(p.x))), 'それは、$∠x$ の**となり**の内角の大きさだよ'],
          [M(dg(qadd(p.x, Q(10)))), 'たし算を、もう一度ていねいにしてみよう'],
        ]),
      });
      return b.done({ answer: M(`∠x=${dg(p.x)}`), check: `$∠x$ のとなりの内角は、${M(`180°-${dg(p.x)}=${dg(rest(p.x))}`)}。内角の和 ${M(`${dg(p.b)}+${dg(p.a)}+${dg(rest(p.x))}=180°`)} も合う`, doneGoal: GOT });
    }
    b.add(eq(`${V}+${X}`, W), {
      label: '外角のきまりを使う',
      goal: '三角形 ABC の外角に目をつける',
      desc: `${M(W)} は、三角形 $ABC$ の**外角**。となり合わない2つの内角 ${M(V)} と ${M(X)} の和`,
      ...bd.show(fig([dim(A, 0.3), hot(a2), hot(B), hot(x)], '∠C の外角に注目した図', { back })),
      quiz: quizExt(`$${dg(p.b)}$ の外角`, '$∠B$', '$∠x$', '$∠C$', { v: [p.a, p.x] }),
      why: whyExt(p.x, p.a, { v: ['x', dg(p.a)] }),
    });
    minus(b, {
      lhs: X,
      from: { s: W, q: p.b },
      parts: [{ s: V, q: p.a }],
      label: '外角からひく',
      goal: '外角から、分かっている内角をひく',
      desc: `外角 ${M(W)} から、${M(V)} をひいた残りが ${M(X)}`,
      ng: [[M(dg(rest(p.b))), 'それは、$∠C$ の大きさだよ']],
      end: bd.show(fig([dim(A, 0.4), a2, B, an('x', g.x, dg(p.x), 'e', { bold: true })], `x は ${dt(p.x)}`)),
    });
    return b.done({ answer: M(`∠x=${dg(p.x)}`), check: `$∠C$ は ${M(dg(rest(p.b)))}。内角の和 ${M(`${dg(p.x)}+${dg(p.a)}+${dg(rest(p.b))}=180°`)} も合う`, doneGoal: GOT });
  },
  make(t) {
    return until(() => {
      const k = t.pick(['f1', 'f2', 'f3'] as const),
        a = niceAng(t, 32, 78),
        b = k === 'f3' ? niceAng(t, 85, 140) : niceAng(t, 32, 78),
        x = k === 'f1' ? 180 - a - b : k === 'f2' ? a + b : b - a;
      return a !== b && x >= 28 && x <= 130 && x !== a && x !== b && vals('cut', [a, b], [k]);
    });
  },
};
