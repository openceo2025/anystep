/* へこんだ形（ブーメランの形）の角。
 * 四角形 ABDC の D が、へこんだ所。∠BDC ＝ ∠A＋∠B＋∠C。
 * 補助線は2通り：BD をのばして外角を2回使う／A と D をむすんで、左右の三角形の外角を合わせる。 */
import { Q, qadd, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { Board, angleScene, fitTo, slideW, turnW, wedge, type AngSpec, type FigSpec, type LineSpec, type NameSpec, type Wedge } from '../../figure/anglefig.ts';
import { RAD, dirOf, dist, meet, polar, rot } from '../../figure/geom.ts';
import { poly, type El, type P2 } from '../../figure/scene.ts';
import { choose, quiz, steps, why } from '../../kit/build.ts';
import { ctr, eq, say } from '../../kit/line.ts';
import { until } from '../../kit/rng.ts';
import type { Quiz, Why } from '../../kit/theme.ts';
import { rOpt, vals } from '../../kit/vals.ts';
import { M, MARK, X, angField, col, dg, dt, niceAng, num, rAng, rest, sumQ, type Sub } from './base.ts';
import { an } from './figs.ts';
import { dim, minus, quizExt, wrongs } from './hands.ts';
import { frames, whyExt } from './whys.ts';

const GOT = '∠x の大きさが分かった';

export interface BoomFig {
  h: number;
  A: P2;
  B: P2;
  C: P2;
  D: P2;
  /** BD をのばした線と、AC の交点 */
  E: P2;
  /** AD をのばした先（右と左を分ける補助線のはし） */
  F: P2;
  lines: LineSpec[];
  names: NameSpec[];
  wA: Wedge;
  wB: Wedge;
  wC: Wedge;
  /** へこんだ所の角 ∠BDC */
  wD: Wedge;
  /** ∠BEC と、その中の ∠A・∠B */
  wE: Wedge;
  aE: Wedge;
  bE: Wedge;
  /** D にうつした角：∠BEC・∠C（のばすやり方）、∠B・∠A の左・∠A の右・∠C（むすぶやり方） */
  eD: Wedge;
  cD: Wedge;
  bD: Wedge;
  a1D: Wedge;
  a2D: Wedge;
  a1: Wedge;
  a2: Wedge;
}
/** 角 A・B・C（度）のへこんだ形。AB と AC の長さが、なるべくそろうように D の場所を決める */
export function boomGeo(a: number, b: number, c: number, h: number = 236): BoomFig {
  const S = (x: number): number => Math.sin(x * RAD);
  let best = 0.5,
    gap = Infinity;
  for (let k = 0.2; k <= 0.801; k += 0.02) {
    const g = Math.abs(Math.log((S(a * k + b) / S(b)) / (S(a * (1 - k) + c) / S(c))));
    if (g < gap - 1e-9) {
      gap = g;
      best = k;
    }
  }
  const a1 = a * best,
    a2 = a - a1;
  const O: P2 = [0, 0],
    d0: P2 = [0, -1],
    b0 = polar(O, S(a1 + b) / S(b), 270 - a1),
    c0 = polar(O, S(a2 + c) / S(c), 270 + a2);
  /* BC が水平になるように回す。下は、へこんだ所の角の大きい弧と、その大きさの文字が入るように、すこし広くあける */
  const t = -dirOf(b0, c0);
  const fit = fitTo([O, b0, c0, d0].map((p) => rot(p, t)) as [P2, P2, P2, P2], { x0: 34, y0: 38, x1: 309, y1: h - 26 });
  const [A, B, C, D] = fit;
  const E = meet(B, D, A, C)!;
  const away = polar(D, Math.min(44, Math.max(22, D[1] - 12)), dirOf(A, D));
  const wA = wedge(B, A, C),
    wB = wedge(A, B, D),
    wC = wedge(D, C, A),
    w1 = wedge(B, A, D),
    w2 = wedge(D, A, C);
  const wE = wedge(B, E, C);
  return {
    h,
    A,
    B,
    C,
    D,
    E,
    F: away,
    lines: [
      { id: 'ab', a: A, b: B },
      { id: 'bd', a: B, b: D },
      { id: 'dc', a: D, b: C },
      { id: 'ca', a: C, b: A },
    ],
    names: [
      { p: A, v: 'A', from: D },
      { p: B, v: 'B', from: D },
      { p: C, v: 'C', from: D },
      { p: D, v: 'D' },
    ],
    wA,
    wB,
    wC,
    wD: wedge(B, D, C),
    wE,
    aE: slideW(wA, E),
    bE: turnW(slideW(wB, E), 180),
    eD: slideW(wE, D),
    cD: turnW(slideW(wC, D), -180),
    bD: turnW(slideW(wB, D), 180),
    a1D: slideW(w1, D),
    a2D: slideW(w2, D),
    a1: w1,
    a2: w2,
  };
}
export const toE = (g: BoomFig): LineSpec => ({ id: 'de', a: g.D, b: g.E, help: true });
export const fillE = (g: BoomFig, w: 'abe' | 'cde'): El[] => [poly(`t${w}`, w === 'abe' ? [g.A, g.B, g.E] : [g.D, g.C, g.E], { fill: 0.1, pen: 'b', line: false })];

/** 1つの角の中に写しを入れるときの、写しの弧（小さめ。まわりが混みあうため） */
const PART = { r: 21 } as const;
/** D の角 ∠x の、全体の弧の大きさ */
const wideD = (g: BoomFig): number => Math.min(62, 0.94 * Math.min(dist(g.D, g.B), dist(g.D, g.C)), g.D[1] - 6);
/** いま見ていない角：数字も消す（せまい所に、使う数字だけを残す） */
const mute = (a: AngSpec): AngSpec => ({ ...a, v: '', o: 0.22 });

const quizAux = (how: 'ext' | 'join'): Quiz =>
  how === 'ext'
    ? quiz('このままでは、三角形が無い。どこに補助線をひく？', '$BD$ をのばして、$AC$ と交わらせる', [
        ['$A$ から、下へまっすぐな（垂直な）線をひく', '垂直な線をひいても、分かっている角とつながる三角形にならないよ。いまある辺をのばしてみよう'],
        ['$∠A$ を二等分する線をひく', '二等分する線は、$D$ を通るとはかぎらない。$D$ の角と、つながらないよ'],
      ])
    : quiz('このままでは、三角形が無い。どこに補助線をひく？', '$A$ と $D$ をむすんで、先へのばす', [
        ['$A$ から、下へまっすぐな（垂直な）線をひく', '垂直な線は、$D$ を通るとはかぎらない。$∠x$ を分けられる線を考えよう'],
        ['$∠A$ を二等分する線をひく', '二等分する線は、$D$ を通るとはかぎらない。$D$ の角と、つながらないよ'],
      ]);
/** 補助線の決め方：三角形を作って、外角を使えるようにする。d は、へこんだ所の角の文字（求める角なら x、分かっているならその大きさ） */
function whyLines(g: BoomFig, how: 'ext' | 'join', d?: Rat): Why {
  const s = { h: g.h, names: g.names };
  const x = d ? an('x', g.wD, dg(d), 'd') : an('x', g.wD, 'x', 'e'),
    it = d ? `${M(col('d', dg(d)))} の角` : '$∠x$ ',
    nm = d ? dt(d) : 'x';
  const e: LineSpec[] = [...g.lines, toE(g)],
    j: LineSpec[] = [...g.lines, { id: 'af', a: g.A, b: g.F, help: true }];
  const one = frames({ ...s, lines: g.lines, angs: [x], alt: 'へこんだ形' }, { ...s, lines: e, angs: [x], back: fillE(g, 'cde'), alt: `BD をのばすと、${nm} は三角形 CDE の外角になる` });
  const two = frames({ ...s, lines: g.lines, angs: [x], alt: 'へこんだ形' }, { ...s, lines: j, angs: [x], back: [poly('t1', [g.A, g.B, g.D], { fill: 0.1, pen: 'a', line: false }), poly('t2', [g.A, g.C, g.D], { fill: 0.1, pen: 'c', line: false })], alt: 'A と D をむすぶと、左と右に三角形ができる' });
  const a = { play: one, note: `$BD$ をのばす：${it}が、小さい三角形の**外角**になる` },
    b = { play: two, note: `$A$ と $D$ をむすぶ：左と右に三角形ができて、${it}が2つの外角に分かれる` };
  return why('どうして、そこに補助線をひくの？', '角の大きさのきまりが使えるのは、**三角形**や**平行線**。だから、三角形ができるように、**辺をのばす**か**点をむすぶ**。', how === 'ext' ? [a, b] : [b, a], '補助線をひいたら、「**どの三角形の、どの角か**」を、ことばで言ってみよう。');
}
/** 180° より大きいほうの角とまちがえないための図 */
const whyBig = (g: BoomFig, x: Rat): Why =>
  why(
    '∠x は、D のどちらがわの角？',
    '点 $D$ のまわりには、角が2つある。$∠x$ は、$180°$ より**小さいほう**。',
    [
      {
        fig: angleScene({
          h: g.h,
          lines: g.lines,
          names: g.names,
          angs: [an('x', g.wD, dg(x), 'e', { bold: true }), an('big', wedge(g.B, g.D, g.C, true), dg(qsub(Q(360), x)), 'g', { r: 36 })],
          alt: `D のまわりの2つの角。小さいほうが ${dt(x)}、四角形の中の大きいほうが ${dt(qsub(Q(360), x))}`,
        }),
        note: `灰色は、四角形 $ABDC$ の**内がわ**の角。$360°$ から $∠x$ をひいた ${M(dg(qsub(Q(360), x)))} になる`,
      },
    ],
  );

/* ======== へこんだ所の角を求める ======== */

interface Bm {
  a: Rat;
  b: Rat;
  c: Rat;
  x: Rat;
  how: 'ext' | 'join';
}
function bmFig(p: Bm, blank = false): FigSpec {
  const g = boomGeo(num(p.a), num(p.b), num(p.c)),
    v = [p.a, p.b, p.c].map((q, i) => (blank ? MARK[i] : dg(q)));
  return {
    h: g.h,
    lines: g.lines,
    names: g.names,
    angs: [an('a', g.wA, v[0], 'a'), an('b', g.wB, v[1], 'c'), an('c', g.wC, v[2], 'd'), an('x', g.wD, 'x', 'e')],
    alt: `へこんだ四角形 ABDC。∠A が ${dt(p.a)}、∠B が ${dt(p.b)}、∠C が ${dt(p.c)}。へこんだ所の角 ∠BDC が x`,
  };
}
const read3 = (a: Rat, b: Rat, c: Rat): Rat => {
  const x = sumQ(a, b, c);
  if (num(x) >= 180) throw new UserError(`3つの角の和が ${dt(x)} です。180° 以上だと、へこんだ形になりません。和を 172° 以下にしてください`);
  if (num(x) > 172) throw new UserError('へこんだ所の角が 180° に近すぎて、図がつぶれてしまいます。3つの角の和を 172° 以下にしてください');
  return x;
};
export const boom: Sub<Bm> = {
  kind: {
    k: 'boom',
    name: 'へこんだ所の角',
    group: 'へこんだ形',
    sub: 'とがった3つの角から求める',
    form: '$∠A=$ {0}°、$∠B=$ {1}°、\n$∠C=$ {2}° のとき、\nへこんだ所の $∠x$ の大きさは？\n補助線は {a}',
    f: [angField('∠A'), angField('∠B'), angField('∠C')],
    o: [
      {
        name: '補助線',
        items: [
          { v: 'ext', t: '辺をのばす' },
          { v: 'join', t: 'AとDをむすぶ' },
        ],
      },
    ],
    ex: [vals('boom', [50, 30, 35], ['ext']), vals('boom', [50, 30, 35], ['join']), vals('boom', [62, 25, 41], ['ext'])],
    note: '3つの角の和は、$180°$ より小さく',
  },
  read(v) {
    const [a, b, c] = [rAng(v, 0, '∠A', 12, 150), rAng(v, 1, '∠B', 10, 140), rAng(v, 2, '∠C', 10, 140)];
    return { a, b, c, x: read3(a, b, c), how: rOpt(v, 0, ['ext', 'join']) };
  },
  fig: (p, blank) => angleScene(bmFig(p, blank)),
  text: (p) => `へこんだ形の角：${dt(p.a)}、${dt(p.b)}、${dt(p.c)} と x`,
  ask: () => ({ text: '図のような、へこんだ形がある。\n$∠x$ の大きさを求めよう。' }),
  start: () => 'へこんだ所の角の大きさを求める',
  solve(p) {
    const b = steps(),
      bd = new Board(),
      g = boomGeo(num(p.a), num(p.b), num(p.c)),
      s0 = bmFig(p),
      [A, B, C, x] = s0.angs!,
      V = col('a', dg(p.a)),
      W = col('c', dg(p.b)),
      U = col('d', dg(p.c));
    const xs: AngSpec = { ...x, span: true, r: wideD(g) };
    const done = an('x', g.wD, dg(p.x), 'e', { bold: true });
    const big = qsub(Q(360), p.x);
    const finish = {
      answer: M(`∠x=${dg(p.x)}`),
      check: `四角形 $ABDC$ の4つの角は、${M(dg(p.a))}、${M(dg(p.b))}、${M(dg(p.c))} と、$D$ の内がわの ${M(`360°-${dg(p.x)}=${dg(big)}`)}。たすと $360°$ になる`,
      doneGoal: GOT,
    };
    const lastQuiz = choose('$∠x$ の大きさは？', M(dg(p.x)), [
      [M(dg(big)), 'それは、$180°$ より大きいほうの、四角形の**内がわ**の角だよ'],
      [M(dg(rest(p.x))), '$180°$ からひくと、のばした線のとなりの角になってしまうよ'],
      [M(dg(sumQ(p.b, p.c))), `$∠A$ の $${dg(p.a)}$ も、わすれずにたそう`],
      [M(dg(qadd(p.x, Q(10)))), 'たし算を、もう一度ていねいにしてみよう'],
    ]);
    b.start(eq(X, '"？"'), { label: '問題の図', goal: 'へこんだ所の角の大きさを求める', desc: 'このままでは、三角形が1つも無い。**線を1本**かき足して、三角形を作ろう', ...bd.show(s0) });
    if (p.how === 'ext') {
      const K = [toE(g)],
        names = [...g.names, { p: g.E, v: 'E' }];
      const e = sumQ(p.a, p.b),
        Y = '#b{∠BEC}';
      const fig = (angs: AngSpec[], alt: string, w?: 'abe' | 'cde'): FigSpec => ({ ...s0, lines: [...g.lines, ...K], names, angs, alt, ...(w ? { back: fillE(g, w) } : {}) });
      /* E のまわりはせまいので、写しは色だけ。合わせた大きさ（だいだい）だけを数字で書く */
      const wide: AngSpec = an('y', g.wE, dg(e), 'b', { span: true, r: 34 });
      b.add(say('$BD$ をのばして、$AC$ との交点を $E$ とする'), {
        label: '補助線をひく',
        goal: '三角形ができるように、線をかき足す',
        desc: 'だいだいの点線が、**補助線**。三角形 $ABE$ と、三角形 $CDE$ ができた',
        ...bd.show(fig([A, B, C, x], 'BD をのばして、AC との交点を E とした図')),
        quiz: quizAux('ext'),
        why: whyLines(g, 'ext'),
      });
      b.add(eq(Y, `${V}+${W}=${dg(e)}`), {
        label: '三角形 ABE の外角',
        goal: '大きいほうの三角形で、外角を求める',
        desc: `三角形 $ABE$ を見る。$∠BEC$ は**外角**だから、$∠A$ と $∠B$ の和`,
        ...bd.move(
          fig([A, B, mute(C), mute(x), wide, an('a2', g.aE, '', 'a', { r: 26 }), an('b2', g.bE, '', 'c', { r: 26 })], '∠BEC の中に、∠A と ∠B が入った図', 'abe'),
          [
            { id: 'a2', from: 'a', via: 'slide', at: [0, 0.6] },
            { id: 'b2', from: 'b', via: 'both', spin: 180, at: [0.4, 1] },
          ],
          2400,
        ),
        quiz: quizExt('$∠BEC$', '$∠A$', '$∠B$', '$∠AEB$', { v: [p.a, p.b] }),
        why: whyExt(p.a, p.b),
      });
      const E = an('y', g.wE, dg(e), 'b');
      b.group({
        label: '三角形 CDE の外角',
        goal: '小さいほうの三角形で、∠x を求める',
        desc: `三角形 $CDE$ を見る。${M(X)} は**外角**だから、$∠DEC$ と $∠C$ の和`,
        quiz: quiz('$∠x$ は、どの三角形の外角？', '三角形 $CDE$（$∠DEC+∠C$ と等しい）', [
          ['三角形 $ABE$（$∠A+∠B$ と等しい）', '$∠x$ の頂点は $D$。$D$ を頂点にもつ三角形をさがそう'],
          ['どの三角形の外角でもない', '$BD$ をのばした線 $DE$ と、$DC$ が、三角形の2つの辺になっているよ'],
        ]),
      });
      b.step(eq(X, `#b{${dg(e)}}+${U}`), {
        label: '外角の式にする',
        desc: `外角 ${M(X)} の中に、${M(`#b{${dg(e)}}`)} と ${M(U)} がぴったり入る`,
        ...bd.move(
          fig([dim(A, 0.3), dim(B, 0.3), dim(C, 0.4), { ...dim(E, 0.4), v: '' }, xs, an('e2', g.eD, dg(e), 'b', PART), an('c2', g.cD, dg(p.c), 'd', PART)], '∠x の中に、∠DEC と ∠C が入った図', 'cde'),
          [
            { id: 'e2', from: 'y', via: 'slide', at: [0, 0.6] },
            { id: 'c2', from: 'c', via: 'both', spin: -180, at: [0.4, 1] },
          ],
          2400,
        ),
        why: whyBig(g, p.x),
      });
      b.step(eq(X, dg(p.x)), { label: '計算する', desc: M(`#b{${dg(e)}}+${U}=${dg(p.x)}`), ...bd.show(fig([A, B, C, done], `x は ${dt(p.x)}`)) });
      b.add(eq(X, `${V}+${W}+${U}`), {
        label: '式をふり返る',
        goal: 'いつでも使える形に、まとめる',
        desc: `けっきょく、${M(X)} は**とがった3つの角の和**。どんなへこんだ形でも、こうなる`,
        ...bd.move(
          fig([A, B, C, { ...xs, v: dg(p.x), bold: true }, an('b3', g.bD, dg(p.b), 'c', PART), an('a3', slideW(g.wA, g.D), dg(p.a), 'a', PART), an('c3', g.cD, dg(p.c), 'd', PART)], '∠x の中に、3つの角がならんだ図'),
          [
            { id: 'b3', from: 'b', via: 'both', spin: 180, at: [0, 0.5] },
            { id: 'a3', from: 'a', via: 'slide', at: [0.25, 0.75] },
            { id: 'c3', from: 'c', via: 'both', spin: -180, at: [0.5, 1] },
          ],
          2600,
        ),
        quiz: lastQuiz.length
          ? quiz(
              '$∠x$ と、3つの角の関係は？',
              '$∠x$ は、とがった3つの角の**和**',
              wrongs(
                ['$∠x$ は、$360°$ から3つの角の和をひいた角', 'それは、四角形の内がわの大きいほうの角だよ。$∠x$ は、その反対がわだね'],
                ['$∠x$ は、$180°$ から3つの角の和をひいた角', '3つの角は、1つの三角形の内角ではないよ。図の中の、3つの角の入り方を見よう', num(p.x) === 90],
              ),
            )
          : undefined,
      });
      return b.done(finish);
    }
    /* A と D をむすぶ */
    const K: LineSpec[] = [{ id: 'af', a: g.A, b: g.F, help: true }];
    const back = (l: number, r: number): El[] => [poly('t1', [g.A, g.B, g.D], { fill: l, pen: 'a', line: false }), poly('t2', [g.A, g.C, g.D], { fill: r, pen: 'c', line: false })];
    const fig = (angs: AngSpec[], alt: string, l = 0, r = 0): FigSpec => ({ ...s0, lines: [...g.lines, ...K], angs, alt, back: back(l, r) });
    const a1 = an('p', g.a1, 'a', 'a'),
      a2 = an('q', g.a2, 'b', 'a');
    b.add(say('$A$ と $D$ をむすんで、$D$ の先へのばす'), {
      label: '補助線をひく',
      goal: '三角形ができるように、線をかき足す',
      desc: `だいだいの点線が、**補助線**。左と右に、三角形が1つずつできた`,
      ...bd.show(fig([A, B, C, x], 'A と D をむすんで、先へのばした図', 0.1, 0.1)),
      quiz: quizAux('join'),
      why: whyLines(g, 'join'),
    });
    b.add(ctr(`#a{∠a}+#a{∠b}=${V}`), {
      label: '∠A を2つに分けて考える',
      goal: '分かれた角に、名前をつける',
      desc: `補助線で、$∠A$ が2つに分かれた。左を $∠a$、右を $∠b$ とする。1つずつは分からなくても、**和は** ${M(V)}`,
      ...bd.show(fig([a1, a2, B, C, x], '∠A が、a と b に分かれた図', 0.1, 0.1)),
      quiz: quiz('$∠a$ と $∠b$ について、分かることは？', `和が $${dg(p.a)}$`, [
        ['$∠a$ と $∠b$ は等しい', '$AD$ は、$∠A$ を半分にする線とはかぎらないよ'],
        ['何も分からない', '1つずつは分からないけれど、合わせると $∠A$ になるね'],
      ]),
      why: why('分からない角のまま、進めていいの？', '最後に $∠a+∠b$ の形で使えれば、1つずつの大きさは**分からなくてもよい**。', [
        { lines: [eq('∠A', `${V}`), eq('#a{∠a}+#a{∠b}', `${V}`)], note: '分け方がちがっても、和は変わらない' },
      ]),
    });
    b.group({
      label: '左右の三角形の外角',
      goal: '∠x を、左の部分と右の部分に分けて求める',
      desc: '補助線で、$∠x$ も左と右に分かれる。左は三角形 $ABD$ の外角、右は三角形 $ACD$ の外角',
      quiz: quizExt('$∠x$ の**左の部分**', '$∠a$', '$∠B$', '$∠ADB$'),
    });
    const bD = an('b2', g.bD, dg(p.b), 'c', PART),
      a1D = an('p2', g.a1D, 'a', 'a', PART),
      a2D = an('q2', g.a2D, 'b', 'a', PART),
      cD = an('c2', g.cD, dg(p.c), 'd', PART);
    b.step(eq('"左の部分"', `#a{∠a}+${W}`), {
      label: '左の三角形の外角',
      desc: `$∠x$ の左の部分は、三角形 $ABD$ の外角。$∠a$ と $∠B$ が、ぴったり入る`,
      ...bd.move(
        fig([a1, dim(a2, 0.4), dim(B, 0.4), dim(C, 0.4), xs, bD, a1D], '左の外角に、a と ∠B が入った図', 0.14, 0),
        [
          { id: 'p2', from: 'p', via: 'slide', at: [0, 0.6] },
          { id: 'b2', from: 'b', via: 'both', spin: 180, at: [0.4, 1] },
        ],
        2400,
      ),
      why: whyExt(Q(40), p.b, { eg: true }),
    });
    b.step(eq('"右の部分"', `#a{∠b}+${U}`), {
      label: '右の三角形の外角',
      desc: `$∠x$ の右の部分は、三角形 $ACD$ の外角。$∠b$ と $∠C$ が、ぴったり入る`,
      ...bd.move(
        fig([dim(a1, 0.4), dim(a2, 0.4), dim(B, 0.4), dim(C, 0.4), xs, bD, a1D, a2D, cD], '右の外角に、b と ∠C が入った図', 0, 0.14),
        [
          { id: 'q2', from: 'q', via: 'slide', at: [0, 0.6] },
          { id: 'c2', from: 'c', via: 'both', spin: -180, at: [0.4, 1] },
        ],
        2400,
      ),
    });
    b.group({ label: '左と右をたす', goal: '左の部分と右の部分を合わせて、∠x にする', desc: `$∠a$ と $∠b$ を合わせると、$∠A$ の ${M(V)} になる`, quiz: lastQuiz });
    b.step(eq(X, `#a{∠a}+${W}+#a{∠b}+${U}`), { label: '左と右を合わせる', desc: `${M(X)} は、左の部分と右の部分を合わせた角` });
    b.step(eq(X, `${V}+${W}+${U}`), { label: '∠a＋∠b をまとめる', desc: `$#a{∠a}+#a{∠b}$ は、$∠A$ の ${M(V)}`, ...bd.show(fig([A, dim(B, 0.4), dim(C, 0.4), xs, bD, an('a4', slideW(g.wA, g.D), dg(p.a), 'a', PART), cD], '∠x の中に、3つの角がならんだ図')), why: whyBig(g, p.x) });
    b.step(eq(X, dg(p.x)), { label: '計算する', desc: M(`${V}+${W}+${U}=${dg(p.x)}`), ...bd.show(fig([A, B, C, done], `x は ${dt(p.x)}`)) });
    return b.done(finish);
  },
  make(t) {
    return until(() => {
      const [a, b, c] = [niceAng(t, 35, 75), niceAng(t, 20, 48), niceAng(t, 20, 48)];
      return new Set([a, b, c]).size === 3 && a + b + c >= 95 && a + b + c <= 150 && vals('boom', [a, b, c], [t.pick(['ext', 'ext', 'join'])]);
    });
  },
};

/* ======== へこんだ所の角から、とがった角を求める ======== */

interface Bm2 {
  b: Rat;
  c: Rat;
  d: Rat;
  x: Rat;
}
function bm2Fig(p: Bm2, blank = false): FigSpec {
  const g = boomGeo(num(p.x), num(p.b), num(p.c)),
    v = [p.b, p.c, p.d].map((q, i) => (blank ? MARK[i] : dg(q)));
  return {
    h: g.h,
    lines: g.lines,
    names: g.names,
    angs: [an('x', g.wA, 'x', 'e'), an('b', g.wB, v[0], 'a'), an('c', g.wC, v[1], 'c'), an('d', g.wD, v[2], 'd')],
    alt: `へこんだ四角形 ABDC。∠B が ${dt(p.b)}、∠C が ${dt(p.c)}、へこんだ所の角 ∠BDC が ${dt(p.d)}。∠A が x`,
  };
}
export const boom2: Sub<Bm2> = {
  kind: {
    k: 'boom2',
    name: 'とがった所の角',
    group: 'へこんだ形',
    sub: 'へこんだ所の角から、逆に求める',
    form: '$∠B=$ {0}°、$∠C=$ {1}°、\nへこんだ所の $∠BDC=$ {2}°\n$∠A$（$∠x$）の大きさは？',
    f: [angField('∠B'), angField('∠C'), angField('∠BDC')],
    ex: [vals('boom2', [30, 35, 115]), vals('boom2', [28, 42, 130]), vals('boom2', [40, 25, 105])],
    note: '$∠BDC$ は、$∠B$ と $∠C$ の和より大きく',
  },
  read(v) {
    const [b, c, d] = [rAng(v, 0, '∠B', 10, 140), rAng(v, 1, '∠C', 10, 140), rAng(v, 2, '∠BDC', 30, 172)];
    const x = qsub(d, sumQ(b, c));
    if (num(x) < 12) throw new UserError('へこんだ所の角は、∠A・∠B・∠C の和になります。∠BDC を、∠B と ∠C の和より 12° 以上大きくしてください');
    return { b, c, d, x };
  },
  fig: (p, blank) => angleScene(bm2Fig(p, blank)),
  text: (p) => `へこんだ形：∠B＝${dt(p.b)}、∠C＝${dt(p.c)}、∠BDC＝${dt(p.d)}`,
  ask: () => ({ text: '図のような、へこんだ形がある。\n$∠x$ の大きさを求めよう。' }),
  start: () => 'とがった所の角の大きさを求める',
  solve(p) {
    const b = steps(),
      bd = new Board(),
      g = boomGeo(num(p.x), num(p.b), num(p.c)),
      s0 = bm2Fig(p),
      [x, B, C, D] = s0.angs!,
      V = col('a', dg(p.b)),
      W = col('c', dg(p.c)),
      U = col('d', dg(p.d)),
      e = qsub(p.d, p.c),
      Y = '#b{∠y}';
    const K = [toE(g)],
      names = [...g.names, { p: g.E, v: 'E' }];
    const fig = (angs: AngSpec[], alt: string, w?: 'abe' | 'cde'): FigSpec => ({ ...s0, lines: [...g.lines, ...K], names, angs, alt, ...(w ? { back: fillE(g, w) } : {}) });
    b.start(eq(X, '"？"'), { label: '問題の図', goal: 'とがった所の角の大きさを求める', desc: `こんどは、へこんだ所の角 ${M(U)} が分かっている。三角形を作って、**外角から逆に**たどろう`, ...bd.show(s0) });
    b.add(say('$BD$ をのばして、$AC$ との交点を $E$ とする'), {
      label: '補助線をひく',
      goal: '三角形ができるように、線をかき足す',
      desc: 'だいだいの点線が、**補助線**。三角形 $ABE$ と、三角形 $CDE$ ができた',
      ...bd.show(fig([x, B, C, D], 'BD をのばして、AC との交点を E とした図')),
      quiz: quizAux('ext'),
      why: whyLines(g, 'ext', p.d),
    });
    const y = an('y', g.wE, 'y', 'b'),
      E = an('y', g.wE, dg(e), 'b');
    b.add(eq(`${Y}+${W}`, U), {
      label: '三角形 CDE の外角',
      goal: '分かっている外角のある三角形から始める',
      desc: `$∠DEC$ を ${M(Y)} とする。${M(U)} は、三角形 $CDE$ の**外角**だから、${M(Y)} と $∠C$ の和`,
      ...bd.move(
        fig([dim(x, 0.3), dim(B, 0.3), dim(C, 0.4), y, { ...D, span: true, r: wideD(g) }, an('e2', g.eD, 'y', 'b', PART), an('c2', g.cD, dg(p.c), 'c', PART)], '∠BDC の中に、∠DEC と ∠C が入った図', 'cde'),
        [{ id: 'c2', from: 'c', via: 'both', spin: -180 }],
        1900,
      ),
      quiz: quiz(`$${dg(p.d)}$ は、どの三角形の外角？`, '三角形 $CDE$（$∠y+∠C$ と等しい）', [
        ['三角形 $ABE$（$∠A+∠B$ と等しい）', '頂点は $D$ だよ。$D$ を頂点にもつ三角形をさがそう'],
        ['三角形 $ABC$（$∠B+∠C$ と等しい）', '図に、辺 $BC$ はひいていないよ。補助線でできた三角形を見よう'],
      ]),
      why: whyExt(e, p.c, { v: ['y', dg(p.c)] }),
    });
    minus(b, {
      lhs: Y,
      from: { s: U, q: p.d },
      parts: [{ s: W, q: p.c }],
      label: '∠y を求める',
      goal: '外角から、分かっている内角をひく',
      desc: `外角 ${M(U)} から、${M(W)} をひく`,
      q: '$∠y$ の大きさは？',
      ng: [[M(dg(rest(p.d))), 'それは、三角形 $CDE$ の内角 $∠CDE$ の大きさだよ']],
      end: bd.show(fig([dim(x, 0.4), dim(B, 0.4), C, D, E], `∠y は ${dt(e)}`, 'cde')),
    });
    b.add(eq(`${X}+${V}`, `#b{${dg(e)}}`), {
      label: '三角形 ABE の外角',
      goal: '∠x のある三角形にうつる',
      desc: `三角形 $ABE$ を見る。${M(Y)} は、この三角形の**外角**でもある。だから、${M(X)} と $∠B$ の和`,
      ...bd.move(
        fig([x, B, mute(C), mute(D), an('y', g.wE, dg(e), 'b', { span: true, r: 34 }), an('a2', g.aE, '', 'e', { r: 26 }), an('b2', g.bE, '', 'a', { r: 26 })], '∠BEC の中に、∠x と ∠B が入った図', 'abe'),
        [
          { id: 'a2', from: 'x', via: 'slide', at: [0, 0.6] },
          { id: 'b2', from: 'b', via: 'both', spin: 180, at: [0.4, 1] },
        ],
        2400,
      ),
      quiz: quizExt('$∠y$', '$∠x$', '$∠B$', '$∠AEB$', { v: [p.x, p.b] }),
      why: why('∠y は、2つの三角形の角なの？', '$B$、$D$、$E$ は一直線。だから $∠y$ は、小さい三角形の**内角**で、大きい三角形の**外角**でもある。', [
        {
          play: frames(
            fig([an('y', g.wE, dg(e), 'b')], '三角形 CDE の角として見た図', 'cde'),
            fig([an('y', g.wE, dg(e), 'b')], '三角形 ABE の外角として見た図', 'abe'),
          ),
          note: '小さい三角形では内角、大きい三角形では外角',
        },
      ]),
    });
    minus(b, {
      lhs: X,
      from: { s: `#b{${dg(e)}}`, q: e },
      parts: [{ s: V, q: p.b }],
      label: '∠x を求める',
      goal: '外角から、もう1つの内角をひく',
      desc: `外角 ${M(`#b{${dg(e)}}`)} から、${M(V)} をひいた残りが ${M(X)}`,
      ng: [[M(dg(qsub(p.d, p.b))), '$∠C$ のぶんも、もうひいてあるかな。$∠y$ からひこう']],
      end: bd.show(fig([an('x', g.wA, dg(p.x), 'e', { bold: true }), B, C, D], `x は ${dt(p.x)}`)),
    });
    return b.done({ answer: M(`∠x=${dg(p.x)}`), check: `へこんだ所の角は、とがった3つの角の和。${M(`${dg(p.x)}+${dg(p.b)}+${dg(p.c)}=${dg(p.d)}`)} で合う`, doneGoal: GOT });
  },
  make(t) {
    return until(() => {
      const [x, b, c] = [niceAng(t, 35, 75), niceAng(t, 20, 45), niceAng(t, 20, 45)],
        d = x + b + c;
      return b !== c && x !== b && x !== c && d >= 95 && d <= 150 && vals('boom2', [b, c, d]);
    });
  },
};
