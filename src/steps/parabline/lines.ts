/* 交点と直線の式。
 *   two 2点を通る直線　cross 放物線と直線の交点　a 通る点から a を求めて直線へ　ax 交点の x 座標から a を求める
 *   sl 傾きが分かっている直線　rate 変化の割合 a(p＋q) */
import { Q, Q0, Q1, qadd, qdiv, qeq, qmul, qneg, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import type { Scene } from '../../figure/scene.ts';
import { steps, why } from '../../kit/build.ts';
import { ctr, eq } from '../../kit/line.ts';
import { bMx, quadOf } from '../../kit/quad.ts';
import type { KitSolution, Why } from '../../kit/theme.ts';
import { vals, type Vals } from '../../kit/vals.ts';
import { coefMx, nMx, pMx, qnum, sMx } from '../../math/num.ts';
import { AF, EQF, NUM, O, abMx, alt, ask, askW, askN, differ, lnMx, lt, nP, onP, paMx, rA, rLn, rQ, rX, rightUp, rootsOf, suMx, suN, suSq, tLn, tPa, tPt, through, tooBig, yOn, type Eqn, type Ln, type Mod, type Pt, eqMx } from './base.ts';
import { type Cx, type Part } from './board.ts';
import { lineHand, slopeLine, stairOf, toY } from './hands.ts';
import { aHand, crossHand, cxOf, finish, known, suP, whyShort, xMarks, yHand } from './para.ts';

const NEG = '負の数も、分数も打てる';

/* ---- 2点を通る直線 ---- */

interface TwoP {
  k: 'two';
  a: Rat;
  p: Rat;
  q: Rat;
}
const twoCx = (t: TwoP): Cx => cxOf(t.a, [['A', t.p], ['B', t.q]], { later: (g) => g.line('_', through(onP(t.a, t.p), onP(t.a, t.q))) });
export const lineLook = (cx: Cx, l: Ln, id = 'ab', o = 1): Part[] => cx.bd.line(id, l, { pen: 'd', w: 2.4, ...(o < 1 ? { o } : {}) });
/** 傾き a(p＋q)、切片 −apq での確かめ */
export function shortCheck(a: Rat, p: Rat, q: Rat, l: Ln): string {
  const A = qeq(a, Q1) ? '' : qeq(a, Q(-1)) ? '-' : `${nMx(a)}×`,
    s = `${nMx(p)}+${pMx(q)}`;
  return `公式 $y=a(p+q)x-apq$ でも求めてみる。傾きは $${A ? `${A}(${s})` : s}=${nMx(l.a)}$、切片は $-${a.n < 0 ? `(${nMx(a)})×` : A}${pMx(p)}×${pMx(q)}=${nMx(l.b)}$。同じ式になった！`;
}
export const twoMod: Mod<TwoP> = {
  kind: {
    k: 'two',
    name: '2点を通る直線',
    group: '交点と直線の式',
    sub: '放物線の上の2点の x 座標から',
    form: '放物線 $y=$ {0} $x^2$ の上の2点\nA（x 座標 {1}）\nB（x 座標 {2}）\nを通る直線 AB の式',
    f: [AF, { name: 'A の x 座標', ...NUM }, { name: 'B の x 座標', ...NUM }],
    ex: [vals('two', [1, -1, 2]), vals('two', ['[1/2]', -2, 4]), vals('two', [-1, -3, 1]), vals('two', ['[1/4]', 2, 6])],
    note: NEG,
  },
  read(v: Vals) {
    const a = rA(v, 0),
      [p, q] = [rX(v, 1, 'A', a), rX(v, 2, 'B', a)];
    differ(p, q, 'A', 'B');
    return { k: 'two', a, p, q };
  },
  text: (t) => `${tPa(t.a)} の上の2点（x＝${alt(nMx(t.p))}、${alt(nMx(t.q))}）を通る直線`.replace(/(\d+)分の(\d+)/g, '$2/$1'),
  ask: (t) => ({ text: `放物線 $${paMx(t.a)}$ の上に、2点 $A$、$B$ がある。$x$ 座標は、$A$ が $${nMx(t.p)}$、$B$ が $${nMx(t.q)}$。直線 $AB$ の式を求めよう。` }),
  start: () => '2点 A、B を通る直線の式を求める',
  fig0: (t) => {
    const cx = twoCx(t);
    return cx.fig('放物線の上の2点 A、B を通る直線', lineLook(cx, through(onP(t.a, t.p), onP(t.a, t.q)), 'ab', 0.45), xMarks(cx, [['A', t.p], ['B', t.q]]));
  },
  solve(t): KitSolution {
    const b = steps(),
      { a, p, q } = t,
      cx = twoCx(t);
    b.start(ctr(`${paMx(a)}"、A の "x"座標 "${nMx(p)}"、B の "x"座標 "${nMx(q)}`), { label: '図を見る', goal: this.start(t), desc: '分かっているのは、放物線の式と、2点の $x$ 座標（#b{だいだいの点}）。まず、$y$ 座標を求めよう', fig: this.fig0(t) });
    const [A, B] = yHand(b, cx.put('xs', xMarks(cx, [['A', p], ['B', q]])), a, [{ n: 'A', x: p }, { n: 'B', x: q }]);
    const l = lineHand(b, cx, { P: A, Q: B, nP: 'A', nQ: 'B', name: '直線 AB', id: 'ab', pen: 'd', last: whyShort(a, p, q, through(A, B)), more: [[{ a: qmul(a, qsub(q, p)), b: qneg(qmul(a, qmul(p, q))) }, '傾きを、$y$ の増加量 ÷ $x$ の増加量 で、もう一度計算してみよう']] });
    return finish(b, cx, { answer: `$${lnMx(l)}$`, check: shortCheck(a, p, q, l), doneGoal: '直線 AB の式が求められた！' });
  },
};

/* ---- 放物線と直線の交点 ---- */

interface CrossP {
  k: 'cross';
  a: Rat;
  e: Eqn;
}
const crossCx = (t: CrossP): Cx => {
  const xs = rootsOf(quadOf(t.a, qneg(t.e.ln.a), qneg(t.e.ln.b))).map(suN),
    f = (x: number): readonly [number, number] => [x, qnum(t.a) * x * x];
  /* 交わらないときは、放物線と直線がいちばん近づく所を見せる */
  const near = qnum(t.e.ln.a) / (2 * qnum(t.a));
  const cx = cxOf(t.a, [], { see: xs.length ? xs.map(f) : [f(near), [0, qnum(t.e.ln.b)], [near, qnum(t.e.ln.a) * near + qnum(t.e.ln.b)]], name: '①', later: (g) => g.line('_', t.e.ln) });
  return cx.put('ab', cx.bd.line('ab', t.e.ln, { pen: 'd', name: '②' }));
};
export const crossMod: Mod<CrossP> = {
  kind: {
    k: 'cross',
    name: '放物線と直線の交点',
    group: '交点と直線の式',
    sub: '二次方程式で座標を求める',
    form: '放物線 $y=$ {0} $x^2$ と\n直線 {1} の\n交点の座標',
    f: [AF, { name: '直線の式', ...EQF }],
    ex: [vals('cross', [1, 'y=x+2']), vals('cross', ['[1/2]', 'y=-x+4']), vals('cross', [-1, 'y=2x-3']), vals('cross', [1, 'y=2x-1']), vals('cross', [1, 'y=x+1'])],
    note: '直線は $y=x+6$ のように打つ。$x+y=6$ の形でもよい',
  },
  read(v: Vals) {
    const a = rA(v, 0),
      e = rLn(v, 1),
      r = rootsOf(quadOf(a, qneg(e.ln.a), qneg(e.ln.b)));
    for (const x of r) {
      if (Math.abs(suN(x)) > 40 || Math.abs(qnum(a) * suN(x) ** 2) > 250) throw new UserError('交点が、原点からとても遠くなって、グラフにかけません。もう少し小さい数にしてください');
      if (Math.max(x.p.d, x.c.d) > 40 || x.n > 2000) throw new UserError('交点の座標が、とてもこみいった数になります。もう少しかんたんな数にしてください');
    }
    return { k: 'cross', a, e };
  },
  text: (t) => `${tPa(t.a)} と ${tLn(t.e.ln)} の交点`,
  ask: (t) => ({ text: '放物線①と直線②の交点の座標を求めよう。', lines: [ctr(paMx(t.a), { tag: '①' }), ctr(eqMx(t.e), { tag: '②' })] }),
  start: () => '放物線と直線の交点の座標を求める',
  fig0: (t) => crossCx(t).fig('放物線①と直線②'),
  solve(t): KitSolution {
    const b = steps(),
      { a } = t,
      l = t.e.ln,
      cx = crossCx(t);
    b.start([ctr(paMx(a), { tag: '①' }), ctr(eqMx(t.e), { tag: '②' })], { label: '2つのグラフを見る', goal: this.start(t), desc: '交点は、①と②の**両方のグラフの上**にある点', fig: this.fig0(t) });
    toY(b, t.e, '②', 'ab', 'd', cx);
    const n = rootsOf(quadOf(a, qneg(l.a), qneg(l.b))).length;
    const names = n === 2 ? ['A', 'B'] : ['A'];
    const ps = crossHand(b, cx, { a, l, names, nl: '直線', goal: '交点の x 座標を求める式をつくる' });
    if (!ps.length) {
      /* 直線が x 軸に平行なら、x²＝負の数 の形になる */
      const flat = l.a.n ? null : qdiv(l.b, a);
      b.add(ctr('"交点はない"'), {
        label: '解がないとき',
        goal: '方程式に解がないことの、意味を考える',
        desc: flat ? `どんな数も、2乗すると 0 以上。$${nMx(flat)}$ にはならない。だから、①と②は交わらない` : '両方の式に合う $x$ が無い。だから、放物線①と直線②は交わらない',
        ...(flat && qeq(a, Q1) ? { quiz: askW(`$x^2=${nMx(flat)}$ に合う $x$ は、ある？`, '無い', [['1つある', '正の数も負の数も、2乗すると、どんな数になるかな'], ['2つある', '2つあるのは、右辺が正の数のときだよ']]) } : {}),
        fig: cx.fig('放物線と直線は、はなれている'),
        fresh: true,
        why: why('解がないと、なぜ交わらないの？', '交点があれば、その $x$ 座標は、かならずこの方程式の解になる。**解が無いなら、交点も無い**。', [{ lines: ctr(`${coefMx(a, 'x^2')}=${abMx(l.a, l.b)}`), note: 'この式に合う $x$ が、1つも無い' }]),
      });
      return finish(b, cx, { answer: '**交点はない**', check: 'グラフを見ても、放物線①と直線②は、はなれている。', doneGoal: '交わらないことが分かった！' });
    }
    if (n === 1) {
      b.add(ctr(suP('A', ps[0])), {
        label: '1点でふれている',
        goal: '解が1つだけのときの、図の意味を考える',
        desc: '解が1つなので、交点も1つ。直線は、放物線にぴったりふれている',
        fig: cx.fig('直線が、放物線に1点でふれている', cx.bd.dot('A', [ps[0][0].p, ps[0][1].p], { hot: true, pen: 'e' })),
        fresh: true,
        why: why('交点の数は、いつも2つなの？', '交点の数は、**二次方程式の解の数**と同じ。2つのとき、1つのとき、無いときがある。', [{ text: '直線の切片を少しだけ変えると、2点で交わったり、はなれたりする。ちょうどその間が、1点でふれるとき。' }]),
      });
    }
    const chk = ps.map((p, i) => `$${names[i]}$ は $${suMx(suSq(a, p[0]))}$`).join('、');
    return finish(b, cx, {
      answer: ps.map((p, i) => `$${suP(names[i], p)}$`).join('、'),
      check: `$y$ 座標は②で計算したので、①の式でもたしかめる。$x$ 座標を $${paMx(a)}$ に入れると、$y$ は、${chk}。どちらの式でも同じ！`.replace('どちらの式でも同じ！', '②で求めた数と同じ！'),
      doneGoal: '交点の座標が求められた！',
    });
  },
};

/* ---- 通る点から a → 直線 ---- */

interface AP {
  k: 'a';
  A: Pt;
  a: Rat;
  q: Rat;
}
const aCx = (t: AP, all: boolean): Cx => {
  const cx = cxOf(t.a, [['A', t.A[0]], ...(all ? ([['B', t.q]] as const) : [])], { later: (g) => (all ? g.line('_', through(t.A, onP(t.a, t.q))) : []) });
  return known(cx, 'A', t.A);
};
export const aMod: Mod<AP> = {
  kind: {
    k: 'a',
    name: 'a の値と直線',
    group: '交点と直線の式',
    sub: '通る点から a を求めて直線へ',
    form: '放物線 $y=ax^2$ が\n点A（{0}，{1}）を通る\n$x$ 座標が {2} の点を B として\n直線 AB の式を求める',
    f: [{ name: 'A の x 座標', ...NUM }, { name: 'A の y 座標', ...NUM }, { name: 'B の x 座標', ...NUM }],
    ex: [vals('a', [-2, 4, 3]), vals('a', [2, 2, -4]), vals('a', [-3, -3, 6])],
    note: '$a$ の値も、いっしょに求まる',
  },
  read(v: Vals) {
    const A: Pt = [rQ(v.f[0], 'A の x 座標', 30), rQ(v.f[1], 'A の y 座標', 200)];
    if (!A[0].n) throw new UserError(A[1].n ? '放物線 y＝ax² は、原点を通ります。y 軸の上のほかの点は通りません。A の x 座標を、0 でない数にしてください' : '原点は、どの放物線 y＝ax² も通る点です。a が決まらないので、原点でない点を入れてください');
    if (!A[1].n) throw new UserError('放物線 y＝ax² が x 軸と交わるのは、原点だけです。A の y 座標を、0 でない数にしてください');
    const a = qdiv(A[1], qmul(A[0], A[0]));
    if (a.d > 60) throw new UserError('a の値が、分母の大きい分数になります。A の座標を見直してください');
    const q = rX(v, 2, 'B', a);
    differ(A[0], q, 'A', 'B');
    return { k: 'a', A, a, q };
  },
  text: (t) => `点${tPt(t.A)}を通る y=ax² の a と、直線AB`,
  ask: (t) => ({ text: `放物線 $y=ax^2$ が、点 $${nP('A', t.A)}$ を通っている。この放物線の上に、$x$ 座標が $${nMx(t.q)}$ の点 $B$ をとる。$a$ の値と、直線 $AB$ の式を求めよう。` }),
  start: () => 'a の値を求めてから、直線 AB の式を求める',
  fig0: (t) => {
    const cx = aCx(t, false).del('f');
    return cx.fig(`点 ${alt(nP('A', t.A))}。放物線は、まだかけない`, cx.bd.dot('O', O, { v: '', r: 3.5 }));
  },
  solve(t): KitSolution {
    const b = steps(),
      cx = aCx(t, true),
      { A } = t,
      B = onP(t.a, t.q),
      l0 = through(A, B);
    cx.del('f', 'dB');
    b.start(ctr(`y=ax^2"、"${nP('A', A)}"、B の "x"座標 "${nMx(t.q)}`), { label: '図を見る', goal: this.start(t), desc: '$a$ が分からないので、まだ放物線がかけない。まず、通る点 $A$ から $a$ を求めよう', fig: cx.fig(`点 ${alt(nP('A', A))}`, cx.bd.dot('O', O, { v: '', r: 3.5 })) });
    aHand(b, cx, A, 'A');
    yHand(b, cx, t.a, [{ n: 'B', x: t.q }], { why: true });
    const l = lineHand(b, cx, { P: A, Q: B, nP: 'A', nQ: 'B', name: '直線 AB', id: 'ab', pen: 'd', last: whyShort(t.a, A[0], t.q, l0) });
    return finish(b, cx, { answer: `$a=${nMx(t.a)}$、直線 $AB$ は $${lnMx(l)}$`, check: shortCheck(t.a, A[0], t.q, l), doneGoal: 'a の値と、直線の式が求められた！' });
  },
};

/* ---- 交点の x 座標から a ---- */

interface AxP {
  k: 'ax';
  e: Eqn;
  A: Pt;
  a: Rat;
  q: Rat;
}
const axCx = (t: AxP, all: boolean): Cx => {
  const cx = cxOf(t.a, [['A', t.A[0]], ...(all ? ([['B', t.q]] as const) : [])], { see: [[Q0, t.e.ln.b]] });
  return cx.put('ab', cx.bd.line('ab', t.e.ln, { pen: 'd' }));
};
export const axMod: Mod<AxP> = {
  kind: {
    k: 'ax',
    name: '交点から a を求める',
    group: '交点と直線の式',
    sub: '交点の x 座標から a へ',
    form: '放物線 $y=ax^2$ と\n直線 {0} が\n2点 A、B で交わる\nA の x 座標が {1} のとき\n$a$ の値と、B の座標',
    f: [{ name: '直線の式', ...EQF }, { name: 'A の x 座標', ...NUM }],
    ex: [vals('ax', ['y=x+2', -1]), vals('ax', ['y=-x+4', -4]), vals('ax', ['y=2x-3', 1])],
    note: '直線は $y=x+2$ のように打つ',
  },
  read(v: Vals) {
    const e = rLn(v, 0),
      p = rQ(v.f[1], 'A の x 座標', 30);
    if (!p.n) throw new UserError('A の x 座標が 0 だと、a の値が決まりません。0 でない数にしてください');
    const A: Pt = [p, qadd(qmul(e.ln.a, p), e.ln.b)];
    if (!A[1].n) throw new UserError('その x 座標だと、A が x 軸の上の点になります。放物線 y＝ax² が x 軸と交わるのは、原点だけです。A の x 座標を変えてください');
    if (!e.ln.b.n) throw new UserError('直線が原点を通っています。B が原点になるので、原点を通らない直線にしてください');
    const a = qdiv(A[1], qmul(p, p)),
      q = qsub(qdiv(e.ln.a, a), p);
    if (a.d > 60) throw new UserError('a の値が、分母の大きい分数になります。数を見直してください');
    if (qeq(p, q)) throw new UserError('この直線は、放物線に A の1点でふれるだけで、B がありません。A の x 座標か、直線の式を変えてください');
    tooBig([A, onP(a, q)], '点 B');
    return { k: 'ax', e, A, a, q };
  },
  text: (t) => `y=ax² と ${tLn(t.e.ln)} の交点Aのx座標が${tPt([t.A[0], t.A[0]]).slice(1).split(',')[0]}`,
  ask: (t) => ({ text: `放物線 $y=ax^2$ と、下の直線が、2点 $A$、$B$ で交わっている。$A$ の $x$ 座標が $${nMx(t.A[0])}$ のとき、$a$ の値と、点 $B$ の座標を求めよう。`, lines: [ctr(eqMx(t.e))] }),
  start: () => 'a の値と、もう1つの交点 B を求める',
  fig0: (t) => {
    const cx = axCx(t, false).del('f');
    return cx.fig('直線と、その上の点 A。放物線は、まだかけない', cx.bd.dot('A', t.A, { v: 'A' }), xMarks(cx, [['A', t.A[0]]]));
  },
  solve(t): KitSolution {
    const b = steps(),
      cx = axCx(t, true).del('f', 'dB'),
      { A, a } = t,
      l = t.e.ln;
    b.start([ctr('y=ax^2'), ctr(eqMx(t.e))], { label: '図を見る', goal: this.start(t), desc: '$A$ は、直線の上にもある。だから、直線の式で $A$ の $y$ 座標が分かる', fig: cx.fig('直線と、その上の点 A', xMarks(cx, [['A', A[0]]])) });
    toY(b, t.e, '直線の式', 'ab', 'd', cx);
    known(cx, 'A', A);
    const sub = `${qeq(l.a, Q1) ? '' : qeq(l.a, Q(-1)) ? '-' : l.a.n ? `${nMx(l.a)}×` : ''}${l.a.n ? (qeq(l.a, Q1) ? nMx(A[0]) : pMx(A[0])) : ''}${l.a.n ? sMx(l.b) : nMx(l.b)}`;
    b.add(ctr(`y=${sub}${sub === nMx(A[1]) ? '' : `=${nMx(A[1])}`}"、"${nP('A', A)}`), {
      label: 'A の y 座標を求める',
      goal: '直線の式を使って、A の座標を決める',
      desc: `直線の式に $x=${nMx(A[0])}$ を入れる`,
      fig: cx.fig(`点 ${alt(nP('A', A))}`, cx.bd.dot('A', A, { hot: true })),
      fresh: true,
      quiz: ask('先に、どちらの式に $x$ を入れるとよい？', '直線の式', [['放物線の式 $y=ax^2$', '$a$ が分からないので、$y$ も決まらないよ'], ['どちらの式でもよい', '分からない文字の無いほうをえらぼう']]),
      why: why('なぜ、直線の式を使うの？', '交点 $A$ は、放物線と直線の**両方の上**にある。$y=ax^2$ には分からない $a$ があるけれど、直線の式なら、$x$ を入れるだけで $y$ が分かる。', [{ lines: [ctr(`x=${nMx(A[0])}" を入れると"`), ctr(`y=ax^2" → "y=${coefMx(qmul(A[0], A[0]), 'a')}`), ctr(`${lnMx(l)}" → "y=${nMx(A[1])}`)], note: '$a$ が残らないのは、直線のほう' }]),
    });
    aHand(b, cx, A, 'A', 'A の座標を放物線の式に入れて、a の値を求める');
    const pLow = lt(A[0], t.q);
    crossHand(b, cx, { a, l, names: pLow ? ['', 'B'] : ['B', ''], skip: `$x=${nMx(A[0])}$ は、点 $A$ のほう。もう1つが $B$`, nl: '直線', goal: 'もう1つの交点 B の x 座標を求める式をつくる' });
    const B = onP(a, t.q);
    return finish(b, cx, { answer: `$a=${nMx(a)}$、$${nP('B', B)}$`, check: `$B$ の $x$ 座標を $${paMx(a)}$ に入れると、$y=${nMx(a)}×${bMx(t.q)}^2=${nMx(B[1])}$。直線の式で求めた $y$ 座標と同じ！`, doneGoal: 'a の値と、点 B が求められた！' });
  },
};

/* ---- 傾きが分かっている直線 ---- */

interface SlP {
  k: 'sl';
  a: Rat;
  p: Rat;
  m: Rat;
  q: Rat;
  l: Ln;
}
const slCx = (t: SlP): Cx => {
  const cx = cxOf(t.a, [['A', t.p], ['B', t.q]], { see: [[Q0, t.l.b]] });
  return cx;
};
export const slMod: Mod<SlP> = {
  kind: {
    k: 'sl',
    name: '傾きが分かる直線',
    group: '交点と直線の式',
    sub: 'もう1つの交点の座標まで',
    form: '放物線 $y=$ {0} $x^2$ の上の\n点A（x 座標 {1}）を通り\n傾きが {2} の直線の式と、\nもう1つの交点 B',
    f: [AF, { name: 'A の x 座標', ...NUM }, { name: '傾き', ...NUM }],
    ex: [vals('sl', [1, -1, 2]), vals('sl', ['[1/2]', 4, 1]), vals('sl', [-1, 1, 2])],
    note: NEG,
  },
  read(v: Vals) {
    const a = rA(v, 0),
      p = rX(v, 1, 'A', a),
      m = rQ(v.f[2], '傾き', 40),
      A = onP(a, p),
      q = qsub(qdiv(m, a), p);
    if (qeq(p, q)) throw new UserError('この傾きの直線は、放物線に A の1点でふれるだけで、もう1つの交点がありません。傾きを変えてください');
    tooBig([onP(a, q)], '点 B');
    return { k: 'sl', a, p, m, q, l: { a: m, b: qsub(A[1], qmul(m, p)) } };
  },
  text: (t) => `${tPa(t.a)} の上の点を通り、傾き${tPt([t.m, t.m]).slice(1).split(',')[0]}の直線`,
  ask: (t) => ({ text: `放物線 $${paMx(t.a)}$ の上に、$x$ 座標が $${nMx(t.p)}$ の点 $A$ がある。$A$ を通り、傾きが $${nMx(t.m)}$ の直線の式を求めよう。また、この直線と放物線の、もう1つの交点 $B$ の座標を求めよう。` }),
  start: () => '直線の式と、もう1つの交点 B を求める',
  fig0: (t) => {
    const cx = slCx(t).del('dB');
    return cx.fig('放物線の上の点 A を通る直線', lineLook(cx, t.l, 'ab', 0.5), xMarks(cx, [['A', t.p]]));
  },
  solve(t): KitSolution {
    const b = steps(),
      cx = slCx(t).del('dB'),
      { a, l } = t;
    b.start(ctr(`${paMx(a)}"、A の "x"座標 "${nMx(t.p)}"、傾き "${nMx(t.m)}`), { label: '図を見る', goal: this.start(t), desc: '傾きは分かっている。あとは、通る点 $A$ の座標が分かれば、式が決まる', fig: this.fig0(t) });
    const [A] = yHand(b, cx, a, [{ n: 'A', x: t.p }]);
    cx.put('ab', cx.bd.line('ab', l, { pen: 'd', w: 2.4 }));
    if (!t.m.n || !A[0].n)
      b.add(ctr(lnMx(l)), { label: '直線の式を求める', goal: '傾きと、通る点 A から、直線の式を決める', desc: t.m.n ? `$A$ は $y$ 軸の上の点なので、切片は $${nMx(l.b)}$` : `傾きが $0$ なので、$x$ 軸に平行。$y$ 座標は、いつも $${nMx(l.b)}$`, fig: cx.fig(`直線 ${alt(lnMx(l))}`), fresh: true });
    else {
      b.group({
        label: '直線の式を求める',
        goal: '傾きと、通る点 A から、直線の式を決める',
        desc: `$y=${coefMx(l.a, 'x')}+b$ に、$A$ の座標を入れる。切片は $${nMx(l.b)}$`,
        quiz: ask('直線の式は、どれ？', `$${lnMx(l)}$`, [
          [`$${lnMx({ a: l.a, b: A[1] })}$`, `$A$ は、$y$ 軸の上の点ではないよ。$y$ 座標が、そのまま切片になるかな`],
          [`$${lnMx({ a: l.a, b: qadd(A[1], qmul(l.a, A[0])) })}$`, '移項するときに、符号は変えたかな'],
          l.b.n !== 0 && [`$${lnMx({ a: l.a, b: qneg(l.b) })}$`, '切片の符号を、たしかめよう'],
        ]),
      });
      const ax = `${qeq(l.a, Q1) ? '' : qeq(l.a, Q(-1)) ? '-' : `${nMx(l.a)}×`}#b{${qeq(l.a, Q1) ? nMx(A[0]) : pMx(A[0])}}`;
      b.step(ctr(`#c{${nMx(A[1])}}=${ax}+b`), { label: 'A の座標を入れる', desc: `傾きが $${nMx(l.a)}$ なので、$y=${coefMx(l.a, 'x')}+b$。ここに $A$ の座標を入れる`, fig: cx.fig('点 A を通る直線', cx.bd.dot('A', A, { hot: true })), fresh: true, why: why('なぜ、点の座標を入れるの？', '直線が通る点の $x$、$y$ は、**その直線の式に合う**。傾きは分かっているので、分からないのは $b$ だけ。', [{ lines: [ctr(`y=${coefMx(l.a, 'x')}+b`), ctr(nP('A', A))], note: '$x$ と $y$ に、$A$ の座標を入れれば、$b$ が決まる' }]) });
      b.step(ctr(`b=${nMx(A[1])}${sMx(qneg(qmul(l.a, A[0])))}=${nMx(l.b)}"、"${lnMx(l)}`), { label: 'b を求める', desc: `移項して計算すると、$b=${nMx(l.b)}$`, fig: cx.fig(`直線 ${alt(lnMx(l))}`), fresh: true });
    }
    crossHand(b, cx, { a, l, names: lt(t.p, t.q) ? ['', 'B'] : ['B', ''], skip: `$x=${nMx(t.p)}$ は、点 $A$ のほう`, nl: '直線', goal: 'もう1つの交点 B の x 座標を求める式をつくる' });
    const B = onP(a, t.q);
    return finish(b, cx, { answer: `直線の式 $${lnMx(l)}$、$${nP('B', B)}$`, check: `$A$ と $B$ の座標から、傾きを計算しなおす。$[${nMx(B[1])}-${pMx(A[1])}/${nMx(B[0])}-${pMx(A[0])}]=${nMx(t.m)}$。問題の傾きと同じ！`, doneGoal: '直線の式と、点 B が求められた！' });
  },
};

/* ---- 変化の割合の近道 ---- */

interface RateP {
  k: 'rate';
  a: Rat;
  p: Rat;
  q: Rat;
}
const rateCx = (t: RateP): Cx => cxOf(t.a, [['A', t.p], ['B', t.q]]);
function whyRate(a: Rat, p: Rat, q: Rat): Why {
  const A = nMx(a);
  return why(
    'なぜ、a(p＋q) になるの？',
    '$y$ の増加量を**因数分解**すると、$x$ の増加量 $q-p$ が出てきて、約分できる。',
    [
      { lines: [eq('"変化の割合"', '[aq^2-ap^2/q-p]'), eq('', '[a(q^2-p^2)/q-p]'), eq('', '[a(q+p)(q-p)/q-p]'), eq('', 'a(p+q)')], note: '分子を $a$ でくくって、$q^2-p^2=(q+p)(q-p)$ と因数分解した' },
      { lines: eq('"この問題"', `${A}×(${nMx(p)}+${pMx(q)})=${nMx(qmul(a, qadd(p, q)))}`), note: '増加量から求めた数と、同じになる' },
    ],
    '$a(q-p)$ ではないよ。それから、この近道は **$y=ax^2$ のときだけ**。一次関数や反比例には使えない。',
  );
}
export const rateMod: Mod<RateP> = {
  kind: {
    k: 'rate',
    name: '変化の割合の近道',
    group: '交点と直線の式',
    sub: 'a(p＋q) で、すぐに求める',
    form: '関数 $y=$ {0} $x^2$ で\n$x$ が {1} から {2} まで増えるときの\n変化の割合',
    f: [{ ...AF, name: 'a の値' }, { name: 'はじめの x', ...NUM }, { name: 'おわりの x', ...NUM }],
    ex: [vals('rate', [2, 1, 3]), vals('rate', ['[1/2]', -4, 2]), vals('rate', [-1, 2, 5])],
    note: '変化の割合は、2点を通る直線の傾きと同じ',
  },
  read(v: Vals) {
    const a = rA(v, 0, 'a の値'),
      p = rQ(v.f[1], 'はじめの x の値', 30),
      q = rQ(v.f[2], 'おわりの x の値', 30);
    if (qeq(p, q)) throw new UserError('はじめの x と、おわりの x が同じです。x が増えるように、ちがう数にしてください');
    if (lt(q, p)) throw new UserError('「x が増えるとき」なので、おわりの x を、はじめの x より大きい数にしてください');
    tooBig([onP(a, p), onP(a, q)], '放物線の上の点');
    return { k: 'rate', a, p, q };
  },
  text: (t) => `${tPa(t.a)} の x が ${tPt([t.p, t.q]).slice(1, -1).replace(',', ' から ')} までの変化の割合`,
  ask: (t) => ({ text: `関数 $${paMx(t.a)}$ で、$x$ の値が $${nMx(t.p)}$ から $${nMx(t.q)}$ まで増えるときの、変化の割合を求めよう。` }),
  start: () => '変化の割合を求める',
  fig0: (t) => {
    const cx = rateCx(t);
    return cx.fig('放物線の上の2点 A、B', lineLook(cx, through(onP(t.a, t.p), onP(t.a, t.q)), 'ab', 0.45), xMarks(cx, [['A', t.p], ['B', t.q]]));
  },
  solve(t): KitSolution {
    const b = steps(),
      cx = rateCx(t),
      { a, p, q } = t,
      s = qadd(p, q),
      r = qmul(a, s);
    b.start(ctr(`${paMx(a)}"、"x":"${nMx(p)}" → "${nMx(q)}`), { label: '図を見る', goal: this.start(t), desc: '変化の割合は、グラフの上の2点 $A$、$B$ を通る**直線の傾き**と同じ', fig: this.fig0(t) });
    const [A, B] = yHand(b, cx.put('xs', xMarks(cx, [['A', p], ['B', q]])), a, [{ n: 'A', x: p }, { n: 'B', x: q }], { goal: 'はじめとおわりの、y の値を求める' });
    cx.put('ab', cx.bd.line('ab', { a: r, b: qneg(qmul(r, p)).n || A[1].n ? qsub(A[1], qmul(r, p)) : Q0 }, { pen: 'd', w: 2.2 }));
    b.add(slopeLine(A, B, '"変化の割合"'), {
      label: '増加量から求める',
      goal: 'y の増加量を、x の増加量でわる',
      desc: `$A$ から $B$ まで、${rightUp(qsub(q, p), qsub(B[1], A[1]))}。変化の割合は、$y$ の増加量 ÷ $x$ の増加量`,
      fig: cx.fig('x の増加量と、y の増加量', stairOf(cx, A, B)),
      fresh: true,
      quiz: askN('変化の割合は、いくつ？', r, [
        [qsub(B[1], A[1]), 'それは $y$ の増加量。$x$ の増加量でわろう'],
        A[1].n !== B[1].n && qdiv(qsub(q, p), qsub(B[1], A[1])).d < 40 ? [qdiv(qsub(q, p), qsub(B[1], A[1])), 'わる数と、わられる数が逆になっていないかな'] : null,
        r.n !== 0 && [qneg(r), 'ひく順を、$x$ と $y$ でそろえよう'],
        [qmul(a, qsub(q, p)), '$y$ の増加量を、もう一度計算してみよう'],
      ]),
      why: why('変化の割合は、なぜ直線の傾きと同じなの？', '変化の割合は「$x$ が 1 増えるあたりの、$y$ の増え方」。2点を結ぶ直線の傾きも、**右へ 1 進むあたりの、上がり方**。', [{ fig: cx.fig('2点を結ぶ直線と、増加量', stairOf(cx, A, B)), note: `#b{よこ}が $x$ の増加量、#c{たて}が $y$ の増加量` }], '放物線は曲がっているので、$x$ の区間が変わると、変化の割合も変わる。'),
    });
    cx.put('st', stairOf(cx, A, B));
    b.group({
      label: '近道 a(p＋q) を使う',
      goal: '増加量を求めずに、すぐ計算する方法を知る',
      desc: `$a$ に、はじめの $x$ とおわりの $x$ の**和**をかける。$${nMx(r)}$`,
      quiz: ask('$y=ax^2$ で、$x$ が $p$ から $q$ まで増えるときの変化の割合は？', '$a(p+q)$', [['$a(q-p)$', `この問題の数で、たしかめてみよう。$${nMx(a)}×(${nMx(q)}-${pMx(p)})$ は、さっきの答えと同じかな`], ['$a$', '変化の割合がいつも $a$ なのは、一次関数 $y=ax+b$ だよ'], ['$2a$', '$p$ と $q$ が変わると、変化の割合も変わるよ']]),
    });
    b.step(eq('"変化の割合"', `#a{${nMx(a)}}×(#b{${nMx(p)}}+#b{${pMx(q)}})`), { label: '公式に入れる', desc: `$a=${nMx(a)}$、$p=${nMx(p)}$、$q=${nMx(q)}$ を、$a(p+q)$ に入れる`, fig: cx.fig('2点の x 座標', ...[p, q].map((x, i) => (x.n ? cx.bd.dot(`x${i}`, [x, Q0], { v: '', pen: 'b', hot: true }) : []))), fresh: true, why: whyRate(a, p, q) });
    b.step(eq('"変化の割合"', `${nMx(a)}×${pMx(s)}=${nMx(r)}`), { label: '計算する', desc: '増加量から求めた数と、同じになった', fig: cx.fig(`傾きは ${alt(nMx(r))}`) });
    const y1 = qadd(yOn(a, p), qmul(r, qsub(q, p)));
    return finish(b, cx, { answer: `$${nMx(r)}$`, check: `$x$ が $${nMx(qsub(q, p))}$ 増えると、$y$ は $${nMx(r)}×${nMx(qsub(q, p))}=${nMx(qmul(r, qsub(q, p)))}$ 増えるはず。$${nMx(A[1])}${sMx(qmul(r, qsub(q, p)))}=${nMx(y1)}$ で、$B$ の $y$ 座標と合っている！`, doneGoal: '変化の割合が求められた！' });
  },
};
export type { Scene };
