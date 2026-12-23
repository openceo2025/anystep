/* 式に数を入れる・増加量から逆にたどる。
 *   val  … x の値から y の値、y の値から x の値を求める（教科書のいちばんはじめの練習）
 *   xinc … y の増加量から、x の増加量を求める（inc の逆）
 * val の図は「x 軸から直線へ上がって、y 軸へ行く」。y が分かっているときは、逆向きにたどる。 */
import { Q, qabs, qadd, qdiv, qeq, qmul, qneg, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { dotp, seg, txt, type El, type P2, type Scene } from '../../figure/scene.ts';
import { LinEq } from '../../kit/algebra.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { calc, calc0, ctr, eq } from '../../kit/line.ts';
import { rNum, rOpt, vals } from '../../kit/vals.ts';
import { nMx, pMx, qnum, sMx } from '../../math/num.ts';
import { Given, alt, altLin, byValue, checkSize, fOf, fitPlane, linMx, linPen, nOf, rLin, sOf, subLine, subMx, subRows, tallOn, whyRate, yAt, type Mod, type Src } from './core.ts';

/** 「$3$ 増える」「$2$ 減る」。負の数を「−2 増える」と書くと、はじめて習う子には分かりにくい */
const moves = (a: Rat, dec: boolean): string => `$${nMx(qabs(a), dec)}$ ${a.n < 0 ? '減る' : '増える'}`;

/* ---- val：値を求める ---- */

interface Val {
  k: 'val';
  src: Src;
  /** 分かっているほう */
  by: 'x' | 'y';
  v: Rat;
}
function solveVal(p: Val): ReturnType<Mod<Val>['solve']> {
  const { l } = p.src,
    { by, v } = p,
    b = steps(),
    G = new Given(p.src),
    N = (q: Rat): string => nMx(q, l.dec);
  const x = by === 'x' ? v : qdiv(qsub(v, l.b), l.a),
    y = by === 'x' ? yAt(l, v) : v;
  const at: P2 = [qnum(x), qnum(y)];
  const g = fitPlane([at, [0, qnum(l.b)], [at[0], 0], [0, at[1]]], { h: 236, least: 9, leastY: 8, tall: tallOn(N, [x], [y]) });
  const line = (o: number): El[] => g.line('f', qnum(l.a), qnum(l.b), { o });
  /* 直線までの線と、その数。軸の上の点のときは、長さのない線を出さない */
  const legX = (hot: boolean): El[] => [...(y.n ? [seg('vx', [at[0], 0], at, { pen: 'b', dash: true, w: 1.8 })] : []), dotp('dx', [at[0], 0], { pen: 'b', r: 4.4 }), txt('tx', [at[0], 0], N(x), { pen: 'b', bold: true, size: 14, dy: at[1] >= 0 ? 14 : -13, box: true, hot })],
    legY = (hot: boolean): El[] => [...(x.n ? [seg('vy', at, [0, at[1]], { pen: 'c', dash: true, w: 1.8 })] : []), dotp('dy', [0, at[1]], { pen: 'c', r: 4.4 }), txt('ty', [0, at[1]], N(y), { pen: 'c', bold: true, size: 14, dx: at[0] >= 0 ? -8 : 8, anchor: at[0] >= 0 ? 'r' : 'l', box: true, hot })];
  const first = by === 'x' ? legX : legY,
    both = [...legX(false), ...(x.n || y.n ? legY(false) : []), dotp('pt', at, { pen: 'e', r: 6.2 })];
  const sc = (els: readonly El[], a: string): Scene => g.scene([...line(els.length ? 0.55 : 0.9), ...els], a);

  b.start(G.line(), {
    label: '問題の式',
    goal: `$${by}=${N(v)}$ のときの $${by === 'x' ? 'y' : 'x'}$ の値を求める`,
    desc: `分かっているのは、$${by}$ の値。$${by}$ の所に $${N(v)}$ を入れる`,
    fig: sc([], `${altLin(l)} のグラフ`),
  });
  G.tidy(b);
  if (by === 'x') {
    const ng = byValue(y, [
      l.b.n !== 0 && [qmul(l.a, v), `$y=${N(qmul(l.a, v))}$`, `さいごの $${sOf(l, l.b)}$ をわすれているよ`],
      v.n !== 0 && [yAt(l, qneg(v)), `$y=${N(yAt(l, qneg(v)))}$`, 'かけ算の符号を、たしかめよう'],
      l.b.n !== 0 && [qsub(qmul(l.a, v), l.b), `$y=${N(qsub(qmul(l.a, v), l.b))}$`, `$${sOf(l, l.b)}$ の符号を、たしかめよう`],
      [qadd(qadd(l.a, v), l.b), `$y=${N(qadd(qadd(l.a, v), l.b))}$`, `$${nMx(l.a, l.dec)}x$ は「$${nMx(l.a, l.dec)}×x$」。たし算ではないよ`],
    ]);
    b.add(eq('y', subMx(l, v)), {
      label: 'x の値を入れる',
      goal: '式の $x$ を、分かっている数に置きかえる',
      desc: v.n < 0 ? `$x$ の所に $${N(v)}$ を入れる。負の数には（　）をつける` : `$x$ の所に $${N(v)}$ を入れる`,
      fig: sc(first(true), `x 軸の ${alt(N(v))} から、直線まで進む`),
      why: why('$x$ の所に、数を入れていいの？', '$x$ は、いろいろな数の代わりをする文字。$x$ が決まると、$y$ もただ1つに決まる。', [{ lines: [Q(0), Q(1), Q(2)].map((q) => ctr(`x=#b{${N(q)}}" → "y=#c{${N(yAt(l, q))}}`)), note: `$x$ が 1 増えるたびに、$y$ は ${moves(l.a, l.dec)}` }], '負の数を入れるときは、（　）をつけると、符号をまちがえにくい。'),
      quiz: [],
      fresh: true,
    });
    b.add(subRows(l, [v]), {
      label: '計算する',
      goal: '$y$ の値を求める',
      desc: `グラフでも、$x=${N(v)}$ の点の高さは $${N(y)}$`,
      fig: sc(both, `直線の上の点 (${alt(N(x))}, ${alt(N(y))})`),
      quiz: choose(`$x=${N(v)}$ のとき、$y$ の値は？`, `$y=${N(y)}$`, ng),
      fresh: true,
    });
  } else {
    const E = new LinEq(linMx(l), N(v), { v: 'x' });
    b.add([eq(N(v), linMx(l)), E.line()], {
      label: 'y の値を入れる',
      goal: '$y$ のほうに数を入れて、$x$ の方程式をつくる',
      desc: `$y$ の所に $${N(v)}$ を入れて、左右を入れかえる`,
      fig: sc(first(true), `y 軸の ${alt(N(v))} から、直線まで進む`),
      why: why('$y$ のほうに入れるの？', `「$y=${N(v)}$ のとき」だから、分かっているのは $y$ の値。$y$ に入れると、$x$ の**方程式**になる。`, [{ lines: [eq('y', linMx(l)), eq(N(v), linMx(l))], note: `$y$ のかわりに $${N(v)}$ を書いた` }], '$x$ に入れてしまうと、「$x$ のときの $y$」を求める問題になってしまうよ。'),
      quiz: choose(`$y=${N(v)}$ のときの $x$ を求める方程式は、どれ？`, `$${linMx(l)}=${N(v)}$`, [
        !qeq(yAt(l, yAt(l, v)), v) && [`$x=${subMx(l, v, 'k').replace(/#k\{([^}]*)\}/g, '$1')}$`, `$${N(v)}$ は $y$ の値。どちらの文字に入れるかな`],
        l.b.n !== 0 && [`$${linMx({ ...l, b: Q(0) })}=${N(v)}$`, `$${sOf(l, l.b)}$ をわすれているよ`],
        [`$${linMx({ ...l, a: qneg(l.a) })}=${N(v)}$`, `式は $y=${linMx(l)}$ だよ`],
      ]),
      fresh: true,
    });
    E.solve(b, { fold: '方程式を解く', goal: `$y=${N(v)}$ になるときの $x$ を求める`, quiz: true });
    b.step(ctr(`y=#c{${N(v)}}" → "x=#b{${N(x)}}`), { label: 'グラフで見る', desc: `$y=${N(v)}$ の点から $x$ 軸へ進むと、$x=${N(x)}$`, fig: sc(both, `直線の上の点 (${alt(N(x))}, ${alt(N(y))})`), fresh: true });
  }
  return b.done({
    answer: by === 'x' ? `$y=${N(y)}$` : `$x=${N(x)}$`,
    check:
      by === 'x'
        ? `逆にたどってみよう。$y=${N(y)}$ ${l.b.n ? `から $${pMx(l.b, l.dec)}$ をひいて、` : 'を '}$${N(l.a)}$ でわると $x=${N(x)}$。もとの数にもどる！`
        : `$x=${N(x)}$ を式に入れると $y=${subLine(l, x, 'k', 'k')}$。問題の $y$ と同じ！`,
    doneGoal: `$${by === 'x' ? 'y' : 'x'}$ の値が分かった！`,
  });
}
export const valMod: Mod<Val> = {
  kind: {
    k: 'val',
    name: '値を求める',
    group: '一次関数の式',
    sub: 'xからyを、yからxを求める',
    form: '$y=$ {0}\n{a} {1} のときの、もう一方の値',
    f: [
      { name: '式', keys: ['x', 'frac', 'paren'], size: 'l' },
      { name: '分かっている値', keys: ['frac'], ops: '-.', size: 's' },
    ],
    o: [{ name: '分かっているほう', items: [{ v: 'x', t: 'x ＝' }, { v: 'y', t: 'y ＝' }] }],
    ex: [vals('val', ['3x-2', '4'], ['x']), vals('val', ['-2x+5', '-3'], ['x']), vals('val', ['2x+3', '-5'], ['y']), vals('val', ['-[2/3]x+1', '5'], ['y'])],
  },
  read(v) {
    const src = rLin(v.f[0]),
      by = rOpt(v, 0, ['x', 'y'] as const),
      q = rNum(v.f[1], '分かっている値', { max: 1000 });
    checkSize('分かっている値', q);
    const w = by === 'x' ? yAt(src.l, q) : qdiv(qsub(q, src.l.b), src.l.a);
    if (Math.abs(qnum(w)) > 9999 || (w.d > 60 && 100 % w.d !== 0)) throw new UserError('答えが、大きすぎるか、こまかい分数になります。もう少し、きりのよい数にしてください');
    return { k: 'val', src, by, v: q };
  },
  text: (p) => `y＝${alt(p.src.s)} で、${p.by}＝${alt(nMx(p.v, p.src.l.dec))} のときの ${p.by === 'x' ? 'y' : 'x'}`,
  ask: (p) => ({ text: `次の一次関数で、$${p.by}=${nMx(p.v, p.src.l.dec)}$ のときの $${p.by === 'x' ? 'y' : 'x'}$ の値を求めよう。`, lines: [eq('y', p.src.s)] }),
  start: (p) => `$${p.by === 'x' ? 'y' : 'x'}$ の値を求める`,
  solve: solveVal,
};

/* ---- xinc：y の増加量から x の増加量 ---- */

interface Xinc {
  k: 'xinc';
  src: Src;
  d: Rat;
}
function solveXinc(p: Xinc): ReturnType<Mod<Xinc>['solve']> {
  const { l } = p.src,
    dy = p.d,
    dx = qdiv(dy, l.a),
    b = steps(),
    G = new Given(p.src),
    N = (q: Rat): string => nMx(q, l.dec),
    P = (q: Rat): string => pMx(q, l.dec),
    S = (q: Rat): string => sMx(q, l.dec),
    f = fOf(l),
    D = qnum(dx);
  const g = fitPlane([[0, f(0)], [D, f(D)]], { h: 236, least: 9, leastY: 7 });
  const sc = (els: readonly El[], a: string): Scene => g.scene([...g.line('f', qnum(l.a), qnum(l.b), { o: els.length ? 0.45 : 0.9 }), ...els], a);
  const stair = (tx: string): El[] => [...g.stair('s', [0, f(0)], D, f(D) - f(0), { tx, ty: S(dy) }), dotp('p0', [0, f(0)], { r: 4.8 }), dotp('p1', [D, f(D)], { r: 4.8 })];
  const altY = `たてへ ${alt(S(dy))} 進む階段`;
  b.start(G.line(), {
    label: '問題の式',
    goal: '$x$ の増加量を求める',
    desc: `$y$ が $${N(dy)}$ ${dy.n < 0 ? `増える（$${N(qneg(dy))}$ 減る）` : '増える'}とき、$x$ はいくつ増えるかを考える`,
    fig: sc([], `${altLin(l)} のグラフ`),
  });
  G.tidy(b);
  b.add([eq('y', linPen(l)), calc0(`(変化の割合)=#c{${N(l.a)}}`)], {
    label: '変化の割合を読み取る',
    goal: '$x$ が 1 増えたとき、$y$ がいくつ増えるかを読み取る',
    desc: `一次関数の変化の割合は、$x$ についている数。$x$ が 1 増えるごとに、$y$ は ${moves(l.a, l.dec)}`,
    why: whyRate(l),
    quiz: choose('変化の割合は、どれ？', `$${N(l.a)}$`, [l.b.n !== 0 && [`$${N(l.b)}$`, 'それは切片。$x$ についている数を見よう'], [`$${N(qneg(l.a))}$`, '符号も、変化の割合のうちだよ'], [`$${N(dy)}$`, 'それは $y$ の増加量だよ']]),
    fresh: true,
  });
  b.add([calc0('(yの増加量)=#c{a}×#b{(xの増加量)}'), ctr(`#c{${N(dy)}}=${N(l.a)}×#b{(xの増加量)}`)], {
    label: '分かっている数を入れる',
    goal: '$y$ の増加量と、変化の割合を式に入れる',
    desc: `$y$ の増加量が $${N(dy)}$、変化の割合が $${N(l.a)}$。分からないのは、$x$ の増加量だけ`,
    fig: sc(stair('"？"'), `${altY}。よこの長さは、まだ分からない`),
    why: why('なぜ、この式になるの？', '$y$ の増加量は、「1 増えるごとの分」が**何回分あるか**で決まる。$x$ の増加量が、その回数。', [{ lines: [calc0('変化の割合=[#c{yの増加量}/#b{xの増加量}]'), calc0('#c{yの増加量}=変化の割合×#b{xの増加量}')], note: '上の式の両辺に $x$ の増加量をかけると、下の式になる' }], `$${N(dy)}$ を式の $y$ に入れないこと。$y$ の**値**ではなく、**増えた分**だよ。`),
    fresh: true,
    quiz: choose('$x$ の増加量を求める計算は、どれ？', `$${N(dy)}÷${P(l.a)}$`, byValue(dx, [
      [qmul(dy, l.a), `$${N(dy)}×${P(l.a)}$`, 'それは、$x$ の増加量が分かっているときの計算だよ'],
      [qdiv(l.a, dy), `$${N(l.a)}÷${P(dy)}$`, 'わられる数は、どちらかな。$y$ の増加量の中に、1 回分がいくつあるかを考えよう'],
      l.b.n !== 0 && [qdiv(qsub(dy, l.b), l.a), `$(${N(dy)}${S(qneg(l.b))})÷${P(l.a)}$`, `それは $y=${N(dy)}$ のときの $x$ の**値**。増加量とは、ちがうよ`],
    ])),
  });
  b.group({ label: 'x の増加量を計算する', goal: '$x$ の増加量を求める', desc: '$y$ の増加量を、変化の割合でわると、$x$ の増加量になる' });
  b.step(calc0(`#b{(xの増加量)}=#c{${N(dy)}}÷${P(l.a)}`), { label: '変化の割合でわる', desc: `両辺を $${N(l.a)}$ でわる`, fresh: true });
  b.step(calc(`#b{${N(dx)}}`), { label: '計算する', desc: `${dx.n < 0 ? '左' : '右'}へ $${N(qabs(dx))}$ 進むと、${dy.n < 0 ? '下' : '上'}へ $${N(qabs(dy))}$ 動く`, fig: sc(stair(S(dx)), `よこへ ${alt(S(dx))}、${altY}`) });
  return b.done({
    answer: `$x$ の増加量は $${N(dx)}$`,
    check: `$x$ が $0$ から $${N(dx)}$ まで変わると、$y$ は $${N(l.b)}$ から $${N(yAt(l, dx))}$。$${N(yAt(l, dx))}-${P(l.b)}=${N(dy)}$ で、合っている！`,
    doneGoal: '$x$ の増加量が分かった！',
  });
}
export const xincMod: Mod<Xinc> = {
  kind: {
    k: 'xinc',
    name: 'xの増加量',
    group: '変化の割合',
    sub: 'yの増加量から求める',
    form: '$y=$ {0}\n$y$ の増加量が {1} のときの、\n$x$ の増加量',
    f: [
      { name: '式', keys: ['x', 'frac', 'paren'], size: 'l' },
      { name: 'y の増加量', keys: ['frac'], ops: '-.', size: 's' },
    ],
    ex: [vals('xinc', ['2x+3', '6']), vals('xinc', ['-3x+1', '12']), vals('xinc', ['[2/3]x-2', '-4'])],
  },
  read(v) {
    const src = rLin(v.f[0]),
      d = rNum(v.f[1], 'y の増加量', { max: 1000 });
    if (!d.n) throw new UserError('y の増加量が 0 だと、x も変わりません。0 でない数を入れてください');
    checkSize('y の増加量', d);
    const x = qdiv(d, src.l.a);
    if (x.d > 60 || Math.abs(qnum(x)) > 1000) throw new UserError('x の増加量が、大きすぎるか、こまかい分数になります。もう少し、きりのよい数にしてください');
    return { k: 'xinc', src, d };
  },
  text: (p) => `y＝${alt(p.src.s)}、y の増加量 ${alt(nMx(p.d, p.src.l.dec))} のときの x の増加量`,
  ask: (p) => ({ text: `一次関数で、$y$ の増加量が $${nOf(p.src.l, p.d)}$ のとき、$x$ の**増加量**を求めよう。`, lines: [eq('y', p.src.s)] }),
  start: () => '$x$ の増加量を求める',
  solve: solveXinc,
};
