/* 放物線と図形。
 *   par 平行四辺形の4つ目の頂点　rat 線分の比 AC：CB　ratb 比から点 B と直線を求める
 *   min AP＋PB がいちばん短くなる点　rev 三角形を軸のまわりに回転した立体　rng 変域が一致する一次関数 */
import { Q, Q0, Q1, qabs, qadd, qdiv, qeq, qmul, qneg, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import type { P2, Scene } from '../../figure/scene.ts';
import { steps, why, type Builder } from '../../kit/build.ts';
import { ctr, eq } from '../../kit/line.ts';
import type { KitSolution, Why } from '../../kit/theme.ts';
import { rOpt, vals, type Vals } from '../../kit/vals.ts';
import { coefMx, nMx, qnum, sMx } from '../../math/num.ts';
import { AF, NUM, O, XAX, YAX, alt, ask, askP, askW, between, cross, differ, isOn, lnMx, lt, midQ, minus, nP, notO, onP, padd, pMxy, pair, paMx, psb, qmax, qmin, rA, rQ, rX, side, tPa, tooBig, through, yAt, yOn, type Ln, type Mod, type Pt } from './base.ts';
import { Board, type AnyP, type Cx, type Part } from './board.ts';
import { axisHand, lineHand } from './hands.ts';
import { abLine, cutC, triLook, tx } from './area.ts';
import { lineLook } from './lines.ts';
import { cxOf, finish, xMarks, yHand } from './para.ts';
import { morph } from './rects.ts';

const head = (t: { a: Rat; p: Rat; q: Rat }): string => `放物線 $${paMx(t.a)}$ の上に、2点 $A$、$B$ がある。$x$ 座標は、$A$ が $${nMx(t.p)}$、$B$ が $${nMx(t.q)}$。`;
const startLine = (t: { a: Rat; p: Rat; q: Rat }) => ctr(`${paMx(t.a)}"、A の "x"座標 "${nMx(t.p)}"、B の "x"座標 "${nMx(t.q)}`);
const ABF = [AF, { name: 'A の x 座標', ...NUM }, { name: 'B の x 座標', ...NUM }];
/** a と、A・B の x 座標（どれも、原点ではない、ちがう2点） */
function rAB(v: Vals, no: string): { a: Rat; p: Rat; q: Rat } {
  const a = rA(v, 0),
    [p, q] = [rX(v, 1, 'A', a), rX(v, 2, 'B', a)];
  notO(p, 'A', no);
  notO(q, 'B', no);
  differ(p, q, 'A', 'B');
  return { a, p, q };
}

/* ---- 平行四辺形 ---- */

interface ParP {
  k: 'par';
  a: Rat;
  p: Rat;
  q: Rat;
  o: 'oadb' | 'oabd';
}
const parD = (t: ParP): Pt => (t.o === 'oadb' ? padd(onP(t.a, t.p), onP(t.a, t.q)) : psb(onP(t.a, t.q), onP(t.a, t.p)));
const parCx = (t: ParP): Cx => cxOf(t.a, [['A', t.p], ['B', t.q]], { see: [parD(t)] }).put('dO', []);
const quadOfP = (t: ParP): Pt[] => {
  const [A, B, D] = [onP(t.a, t.p), onP(t.a, t.q), parD(t)];
  return t.o === 'oadb' ? [O, A, D, B] : [O, A, B, D];
};
const go = (d: Pt): string => `${d[0].n < 0 ? '左' : '右'}へ $#b{${nMx(qabs(d[0]))}}$、${d[1].n ? `${d[1].n < 0 ? '下' : '上'}へ $#c{${nMx(qabs(d[1]))}}$` : '上下には動かない'}`;
const signed = (q: Rat): string => (q.n > 0 ? sMx(q) : nMx(q));
export const parMod: Mod<ParP> = {
  kind: {
    k: 'par',
    name: '平行四辺形の頂点',
    group: '図形と放物線',
    sub: 'O、A、B と点 D',
    form: '放物線 $y=$ {0} $x^2$ の上の2点\nA（x 座標 {1}）\nB（x 座標 {2}）\n四角形 {a} が平行四辺形になる点D',
    f: ABF,
    o: [{ name: '四角形', items: [{ v: 'oadb', t: 'OADB' }, { v: 'oabd', t: 'OABD' }] }],
    ex: [vals('par', [1, -1, 2], ['oadb']), vals('par', ['[1/2]', 2, -4], ['oabd']), vals('par', [1, 1, 3], ['oabd'])],
  },
  read(v: Vals) {
    const t: ParP = { k: 'par', ...rAB(v, '四角形ができません'), o: rOpt(v, 0, ['oadb', 'oabd']) };
    tooBig([parD(t)], '点 D');
    return t;
  },
  text: (t) => `${tPa(t.a)}（x＝${tx(t.p)}、${tx(t.q)}）、平行四辺形${t.o.toUpperCase()}の点D`,
  ask: (t) => ({ text: `${head(t)}原点を $O$ とする。四角形 $${t.o.toUpperCase()}$ が平行四辺形になるとき、点 $D$ の座標を求めよう。` }),
  start: () => '平行四辺形になる点 D の座標を求める',
  fig0: (t) => {
    const cx = parCx(t),
      [, x, y, z] = quadOfP(t);
    return cx.fig('放物線の上の2点 A、B と原点 O', t.o === 'oadb' ? [cx.bd.seg('s1', O, x, { pen: 'a', w: 2.4 }), cx.bd.seg('s2', O, z, { pen: 'a', w: 2.4 })] : [cx.bd.seg('s1', O, x, { pen: 'a', w: 2.4 }), cx.bd.seg('s2', x, y, { pen: 'a', w: 2.4 })], xMarks(cx, [['A', t.p], ['B', t.q]]));
  },
  solve(t): KitSolution {
    const b = steps(),
      cx = parCx(t),
      { bd } = cx,
      { a, p, q } = t,
      D = parD(t),
      f = t.o === 'oadb';
    b.start(startLine(t), { label: '図を見る', goal: this.start(t), desc: `頂点は、$${t.o.toUpperCase().split('').join('→')}$ の順にならぶ。向かい合う辺を、考えよう`, fig: this.fig0(t) });
    cx.put('s1', bd.seg('s1', O, onP(a, p), { pen: 'a', w: 2.4 })).put('s2', f ? bd.seg('s2', O, onP(a, q), { pen: 'a', w: 2.4 }) : bd.seg('s2', onP(a, p), onP(a, q), { pen: 'a', w: 2.4 }));
    cx.put('xs', xMarks(cx, [['A', p], ['B', q]]));
    const [A, B] = yHand(b, cx, a, [{ n: 'A', x: p }, { n: 'B', x: q }]);
    cx.del('xs');
    /* OADB：O→A と B→D が同じ。OABD：A→O と B→D が同じ */
    const [from, to, m] = f ? ['O', 'A', A] : ['A', 'O', [qneg(p), qneg(A[1])] as Pt],
      [F, T] = f ? [O, A] : [A, O],
      ps = quadOfP(t);
    const arrow = (id: string, P: Pt, R: Pt): Part[] => {
      const M: Pt = [R[0], P[1]];
      return [bd.seg(`${id}x`, P, M, { pen: 'b', w: 3, dash: true }), bd.seg(`${id}y`, M, R, { pen: 'c', w: 3, dash: true }), bd.seg(`${id}d`, P, R, { pen: 'e', w: 3, ends: '>' })];
    };
    b.add(ctr(`${from}"→"${to}"：よこ "#b{${signed(m[0])}}"、たて "#c{${signed(m[1])}}`), {
      label: `${from} から ${to} への動きを読む`,
      goal: '向かい合う辺の、よことたての動きをしらべる',
      desc: `$${from}→${to}$ は、${go(m)}。平行四辺形では、$B→D$ も同じ動きになる`,
      fig: cx.fig(`${from} から ${to} への動き`, arrow('m', F, T)),
      fresh: true,
      why: why('なぜ、同じ動きになるの？', '平行四辺形の向かい合う辺は、**平行で、長さが等しい**。だから、よことたての動き方も、まったく同じ。', [{ play: [cx.fig(`${from} から ${to} への動き`, arrow('m', F, T)), cx.fig('B から D への動き', arrow('m', F, T), arrow('n', B, D), [bd.fill('q', ps, { fill: 0.18, line: true })])], ms: 1400, note: `$${from}→${to}$ と $B→D$ は、同じ向きに、同じだけ動いている` }], '頂点の順に気をつけよう。順が変わると、向かい合う辺も変わる。'),
      quiz: askW(`四角形 $${t.o.toUpperCase()}$ で、$B→D$ と同じ動きになるのは、どれ？`, `$${from}→${to}$`, [[`$${to}→${from}$`, '向きが反対。それでは、辺がねじれてしまうよ'], [f ? '$A→B$' : '$A→B$', `$AB$ は、${f ? '対角線' : '辺 $BD$ のとなりの辺'}だよ`], [f ? '$B→O$' : '$B→O$', `$OB$ は、${f ? '$BD$ のとなりの辺' : '対角線'}だよ`]]),
    });
    b.add(ctr(`${pair(`#b{${nMx(B[0])}${sMx(m[0])}}`, `#c{${nMx(B[1])}${sMx(m[1])}}`)}"、"${nP('D', D)}`), {
      label: 'B から同じだけ動く',
      goal: '点 B から同じ動きをして、点 D の座標を求める',
      desc: `$B${pMxy(B)}$ から、${go(m)} 動いた所が $D$`,
      ...morph(cx, 'B から同じ動きをした所が D', (u) => {
        const P: P2 = [qnum(B[0]) + qnum(m[0]) * u, qnum(B[1]) + qnum(m[1]) * u];
        return [...arrow('m', F, T), bd.seg('nd', B, P, { pen: 'e', w: 3 }), ...bd.dot('D', P, { v: `D${pMxy(D)}`, pen: 'e' })];
      }, 0.02, 1),
      fresh: true,
      quiz: askP('点 $D$ の座標は、どれ？', D, [[psb(B, m), '動く向きが反対になっていないかな'], [m, 'それは、動きの大きさ。$B$ から動いた所を求めよう'], [midQ(A, B), 'それは、$AB$ のまん中の点だよ']]),
    });
    cx.del('s1', 's2').put('q', bd.fill('q', ps, { fill: 0.2, line: true, w: 2.2 })).put('dD', bd.dot('D', D, { pen: 'e' }));
    b.add(ctr(nP('D', D)), { label: '平行四辺形を見る', goal: 'できた四角形を見て、たしかめる', desc: '向かい合う辺が、2組とも平行になっている', fig: cx.fig(`平行四辺形 ${t.o.toUpperCase()}`), fresh: true });
    const [d1, d2, n1, n2] = f ? [midQ(O, D), midQ(A, B), 'OD', 'AB'] : [midQ(O, B), midQ(A, D), 'OB', 'AD'];
    return finish(b, cx, { answer: `$${nP('D', D)}$`, check: `対角線 $${n1}$ の中点は $${pMxy(d1)}$、対角線 $${n2}$ の中点は $${pMxy(d2)}$。対角線が、それぞれのまん中で交わっているので、平行四辺形！`, doneGoal: '点 D の座標が求められた！' });
  },
};

/* ---- 線分の比 ---- */

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
/** 比をかんたんな整数の比に */
/** 比をかんたんにするときに、両方にかける（両方をわる）数を言う */
const byNum = (u: Rat, m: Rat): string => {
  const k = qdiv(m, u);
  return k.n === 1 ? `両方を $${nMx(qdiv(u, m))}$ でわると、もっともかんたんな整数の比になる` : `両方に $${nMx(k)}$ をかけると、もっともかんたんな整数の比になる`;
};
const ratio = (u: Rat, v: Rat): [Rat, Rat] => {
  const r = qdiv(qabs(u), qabs(v)),
    g = gcd(r.n, r.d);
  return [Q(r.n / g), Q(r.d / g)];
};
interface RatP {
  k: 'rat';
  a: Rat;
  p: Rat;
  q: Rat;
  ax: 'x' | 'y';
  l: Ln;
  C: Pt;
}
const ratCx = (t: RatP): Cx => {
  const cx = cxOf(t.a, [['A', t.p], ['B', t.q]], { see: [t.C], later: (g) => g.line('_', t.l) });
  return cx.put('ab', lineLook(cx, t.l, 'ab', 0.6)).put('dC', cx.bd.dot('C', t.C, { v: 'C', pen: 'e' }));
};
/** 軸に下ろした垂線の足 */
const feet = (t: { ax: 'x' | 'y' }, A: Pt, B: Pt): [Pt, Pt] => (t.ax === 'y' ? [[Q0, A[1]], [Q0, B[1]]] : [[A[0], Q0], [B[0], Q0]]);
function whyRat(cx: Cx, A: Pt, B: Pt, C: Pt, F: [Pt, Pt], ax: 'x' | 'y'): Why {
  const { bd } = cx,
    pen = ax === 'y' ? 'b' : 'c';
  const t1 = [bd.fill('t1', [C, A, F[0]], { pen: 'a', fill: 0.3, line: true })],
    t2 = [bd.fill('t2', [C, B, F[1]], { pen: 'e', fill: 0.24, line: true })];
  return why(
    'なぜ、軸からのきょりの比と同じなの？',
    `垂線をひくと、**${ax === 'y' ? 'よこ' : 'たて'}の線は平行**。だから、色のついた2つの直角三角形は相似で、辺の比がどれも同じになる。`,
    [{ play: [cx.fig('A のほうの三角形', t1, [bd.seg('k1', A, F[0], { pen, w: 4 })]), cx.fig('B のほうの三角形', t2, [bd.seg('k2', B, F[1], { pen, w: 4 })]), cx.fig('2つの三角形は相似', t1, t2, [bd.seg('k1', A, F[0], { pen, w: 4 }), bd.seg('k2', B, F[1], { pen, w: 4 })])], ms: 1300, note: `$AC:CB$ は、${ax === 'y' ? 'よこ' : 'たて'}の辺の比と同じ` }],
    'ななめの長さ $AC$ と $CB$ を、三平方の定理で求めなくてもよい。',
  );
}
export const ratMod: Mod<RatP> = {
  kind: {
    k: 'rat',
    name: '線分の比 AC：CB',
    group: '図形と放物線',
    sub: '直線 AB と軸の交点 C',
    form: '放物線 $y=$ {0} $x^2$ の上の2点\nA（x 座標 {1}）\nB（x 座標 {2}）\n直線 AB と {a} の交点を C とするとき\nAC：CB',
    f: ABF,
    o: [{ name: '軸', items: [{ v: 'y', t: 'y軸' }, { v: 'x', t: 'x軸' }] }],
    ex: [vals('rat', [1, -2, 3], ['y']), vals('rat', ['[1/2]', -2, 4], ['x']), vals('rat', [1, 1, 3], ['x'])],
  },
  read(v: Vals) {
    const t = rAB(v, '比が決まりません'),
      ax = rOpt(v, 0, ['y', 'x']),
      l = through(onP(t.a, t.p), onP(t.a, t.q));
    if (ax === 'x' && !l.a.n) throw new UserError('A と B の高さが同じなので、直線 AB は x 軸と交わりません。x 座標を変えるか、「y軸」をえらんでください');
    const C = cross(l, ax === 'x' ? XAX : YAX)!;
    tooBig([C], '点 C');
    return { k: 'rat', ...t, ax, l, C };
  },
  text: (t) => `${tPa(t.a)}（x＝${tx(t.p)}、${tx(t.q)}）、${t.ax}軸との交点CとAC：CB`,
  ask: (t) => ({ text: `${head(t)}直線 $AB$ と $${t.ax}$ 軸の交点を $C$ とするとき、$AC:CB$ をもっともかんたんな整数の比で表そう。` }),
  start: () => 'AC：CB を求める',
  fig0: (t) => {
    const cx = ratCx(t);
    return cx.fig(`直線 AB と ${t.ax} 軸の交点 C`, xMarks(cx, [['A', t.p], ['B', t.q]]));
  },
  solve(t): KitSolution {
    const b = steps(),
      cx = ratCx(t),
      { bd } = cx,
      { a, p, q, ax, C } = t,
      [A, B] = [onP(a, p), onP(a, q)],
      F = feet(t, A, B),
      onY = ax === 'y',
      pen = onY ? 'b' : 'c',
      i = onY ? 0 : 1,
      [u, w] = [qabs(A[i]), qabs(B[i])],
      [m, n] = ratio(u, w);
    b.start(startLine(t), { label: '図を見る', goal: this.start(t), desc: onY && qeq(A[1], B[1]) ? '$AB$ は、$x$ 軸に平行な線。$C$ は $y$ 軸の上' : `$C$ は $${ax}$ 軸の上。ななめの長さをはからずに、比だけを求めよう`, fig: this.fig0(t) });
    cx.put('xs', xMarks(cx, [['A', p], ['B', q]]));
    if (!onY) yHand(b, cx, a, [{ n: 'A', x: p }, { n: 'B', x: q }]);
    const same = onY && qeq(A[1], B[1]);
    cx.put('t1', same ? [] : bd.fill('t1', [C, A, F[0]], { pen: 'a', fill: 0.22, line: true, w: 1.8 })).put('t2', same ? [] : bd.fill('t2', [C, B, F[1]], { pen: 'e', fill: 0.18, line: true, w: 1.8 }));
    const [H, K] = same ? ['C', 'C'] : ['H', 'K'];
    if (!same) cx.put('dH', bd.dot('H', F[0], { v: 'H', pen: 'g' })).put('dK', bd.dot('K', F[1], { v: 'K', pen: 'g' }));
    b.add(ctr(same ? '"AC、BC は、"y" 軸までのきょり"' : `AC:CB=#${pen}{${side('A', H)}}:#${pen}{${side('B', K)}}`), {
      label: same ? 'y 軸からのきょりを見る' : `${ax} 軸に垂線をひく`,
      goal: same ? 'AC と BC の長さが、どこから分かるかを考える' : `ななめの比を、${onY ? 'よこ' : 'たて'}の長さの比におきかえる`,
      desc: same ? '$AB$ はよこの線。$C$ までの長さは、$x$ 座標から分かる' : `$A$、$B$ から $${ax}$ 軸に垂線 $AH$、$BK$ をひく。色のついた2つの三角形は相似`,
      fig: cx.fig(`${ax} 軸に垂線をひく`, [bd.seg('k1', A, F[0], { pen, w: 4, hot: true }), bd.seg('k2', B, F[1], { pen, w: 4, hot: true })]),
      fresh: true,
      why: same
        ? why('なぜ、x 座標から長さが分かるの？', '$A$ と $B$ は、$y$ 座標が同じ。$AB$ は**よこにまっすぐ**なので、目もりをよこに数えるだけで、長さになる。', [
            { fig: cx.fig('A、C、B は、よこ一直線', [bd.seg('k1', A, C, { pen, w: 4 }), bd.seg('k2', C, B, { pen: 'e', w: 4 })]), note: '$C$ は $y$ 軸の上なので、$x$ 座標は 0。0 から何目もりはなれているかを見る' },
          ])
        : whyRat(cx, A, B, C, F, ax),
      quiz: askW('$AC:CB$ と同じ比になるのは、どれ？', `$A$、$B$ から $${ax}$ 軸までのきょりの比`, [
        [`$A$、$B$ から $${onY ? 'x' : 'y'}$ 軸までのきょりの比`, `$C$ は $${ax}$ 軸の上の点。$${ax}$ 軸に垂線をひくと、三角形はどうなるかな`],
        ['$OA:OB$', '原点からの長さは、直線 $AB$ の上の比とはちがうよ'],
        ['直線 $AB$ の傾きと切片の比', '傾きは「かたむきぐあい」。長さの比ではないよ'],
      ]),
    });
    b.group({
      label: 'きょりを求めて、比にする',
      goal: `${ax} 軸までのきょりを、座標から求める`,
      desc: `$${side('A', H)}=${nMx(u)}$、$${side('B', K)}=${nMx(w)}$ なので、$${nMx(m)}:${nMx(n)}$`,
      quiz: ask('$AC:CB$ は、どれ？', `$${nMx(m)}:${nMx(n)}$`, [
        [`$${nMx(n)}:${nMx(m)}$`, '順番に気をつけよう。先に書くのは $AC$ だよ'],
        [`$${nMx(ratio(A[1 - i], B[1 - i])[0])}:${nMx(ratio(A[1 - i], B[1 - i])[1])}$`, `$${ax}$ 軸までのきょりは、$${onY ? 'x' : 'y'}$ 座標から求めるよ`],
        [`$${nMx(m)}:${nMx(qadd(m, n))}$`, 'それは、かたほうが全体になっているよ'],
      ].filter((x) => !['$1:1$'].includes(x[0]) || !qeq(m, n)) as [string, string][]),
    });
    cx.put('k1', bd.bar('k1', A, F[0], nMx(u), { pen, w: 4 }));
    b.step(eq(side('A', H), `#${pen}{${nMx(u)}}`), { label: `${side('A', H)} の長さ`, desc: `$A$ の $${onY ? 'x' : 'y'}$ 座標は $${nMx(A[i])}$。${A[i].n < 0 ? '長さなので、符号をとる' : 'そのまま、きょりになる'}`, fig: cx.fig('A から軸までのきょり'), fresh: true });
    cx.put('k2', bd.bar('k2', B, F[1], nMx(w), { pen, w: 4 }));
    b.step(eq(side('B', K), `#${pen}{${nMx(w)}}`), { label: `${side('B', K)} の長さ`, desc: `$B$ の $${onY ? 'x' : 'y'}$ 座標は $${nMx(B[i])}$。${B[i].n < 0 ? '長さなので、符号をとる' : 'そのまま、きょりになる'}`, fig: cx.fig('B から軸までのきょり'), fresh: true });
    b.step(ctr(`AC:CB=${nMx(u)}:${nMx(w)}${qeq(u, m) && qeq(w, n) ? '' : `=${nMx(m)}:${nMx(n)}`}`), {
      label: '比をかんたんにする',
      desc: qeq(u, m) && qeq(w, n) ? 'これが、もっともかんたんな整数の比' : byNum(u, m),
      fig: cx.fig('AC と CB の比', [bd.seg('ac', A, C, { pen: 'a', w: 4, hot: true }), bd.seg('cb', C, B, { pen: 'e', w: 4, hot: true })]),
      fresh: true,
    });
    const v = onY ? 'y' : 'x',
      [d1, d2] = [qabs(qsub(A[1 - i], C[1 - i])), qabs(qsub(B[1 - i], C[1 - i]))];
    return finish(b, cx, {
      answer: `$AC:CB=${nMx(m)}:${nMx(n)}$`,
      check: same ? `$A$ と $B$ は、$y$ 軸について対称。だから、$C$ は $AB$ のまん中で、$1:1$ になる！` : `$C${pMxy(C)}$ を求めて、$${v}$ 座標の差でもくらべる。$A$ と $C$ は $${nMx(d1)}$、$B$ と $C$ は $${nMx(d2)}$ だけちがう。${qeq(d1, m) && qeq(d2, n) ? `こちらも $${nMx(m)}:${nMx(n)}$` : `$${nMx(d1)}:${nMx(d2)}=${nMx(ratio(d1, d2)[0])}:${nMx(ratio(d1, d2)[1])}$`} で、同じ比になる！`,
      doneGoal: 'AC：CB が求められた！',
    });
  },
};

/* ---- 比から点 B へ ---- */

interface RatbP {
  k: 'ratb';
  a: Rat;
  p: Rat;
  m: Rat;
  n: Rat;
  q: Rat;
}
const ratbCx = (t: RatbP): Cx => {
  const l = through(onP(t.a, t.p), onP(t.a, t.q)),
    cx = cxOf(t.a, [['A', t.p], ['B', t.q]], { see: [[Q0, l.b]], later: (g) => g.line('_', l) });
  return cx.put('ab', lineLook(cx, l, 'ab', 0.5)).put('dC', cx.bd.dot('C', [Q0, l.b], { v: 'C', pen: 'c' }));
};
export const ratbMod: Mod<RatbP> = {
  kind: {
    k: 'ratb',
    name: '比から直線の式を求める',
    group: '図形と放物線',
    sub: 'AC：CB が分かっている',
    form: '放物線 $y=$ {0} $x^2$ の上の\n点A（x 座標 {1}）\n$y$ 軸の上の点C\n放物線の上の点B が\nこの順に一直線にならび\nAC：CB＝ {2} ： {3} の\n直線 AB の式',
    f: [AF, { name: 'A の x 座標', ...NUM }, { name: 'AC の比', ops: '', size: 's' }, { name: 'CB の比', ops: '', size: 's' }],
    ex: [vals('ratb', [1, -1, 1, 3]), vals('ratb', ['[1/2]', -2, 1, 2]), vals('ratb', [1, 4, 2, 1])],
  },
  read(v: Vals) {
    const a = rA(v, 0),
      p = rX(v, 1, 'A', a),
      [m, n] = [rQ(v.f[2], 'AC の比', 100), rQ(v.f[3], 'CB の比', 100)];
    notO(p, 'A', 'C と同じ点になってしまいます');
    if (m.n <= 0 || n.n <= 0) throw new UserError('比の数は、0 より大きい数にしてください');
    const q = qneg(qdiv(qmul(p, n), m));
    tooBig([onP(a, q)], '点 B');
    return { k: 'ratb', a, p, m, n, q };
  },
  text: (t) => `${tPa(t.a)}、A の x＝${tx(t.p)}、AC：CB＝${tx(t.m)}：${tx(t.n)} の直線`,
  ask: (t) => ({ text: `放物線 $${paMx(t.a)}$ の上に、$x$ 座標が $${nMx(t.p)}$ の点 $A$ がある。$A$ を通る直線が、$y$ 軸と点 $C$ で交わり、放物線と $A$ とはちがう点 $B$ で交わる。$C$ は線分 $AB$ の上にあり、$AC:CB=${nMx(t.m)}:${nMx(t.n)}$ のとき、直線 $AB$ の式を求めよう。` }),
  start: () => '比から点 B を求めて、直線の式をつくる',
  fig0: (t) => ratbCx(t).fig('点 A と B を通る直線と、y 軸の交点 C'),
  solve(t): KitSolution {
    const b = steps(),
      cx = ratbCx(t),
      { bd } = cx,
      { a, p, q, m, n } = t,
      [A, B] = [onP(a, p), onP(a, q)],
      l = through(A, B),
      C: Pt = [Q0, l.b],
      F = feet({ ax: 'y' }, A, B),
      [u, w] = [qabs(p), qabs(q)],
      same = qeq(u, w);
    b.start(ctr(`${paMx(a)}"、A の "x"座標 "${nMx(p)}"、"AC:CB=${nMx(m)}:${nMx(n)}`), { label: '図を見る', goal: this.start(t), desc: '分からないのは、$B$ の場所。$C$ が $y$ 軸の上にあることを使う', fig: this.fig0(t) });
    if (!same) cx.put('t1', bd.fill('t1', [C, A, F[0]], { pen: 'a', fill: 0.22, line: true, w: 1.8 })).put('t2', bd.fill('t2', [C, B, F[1]], { pen: 'e', fill: 0.18, line: true, w: 1.8 }));
    cx.put('k1', bd.bar('k1', A, F[0], nMx(u), { pen: 'b', w: 4 }));
    b.add(ctr(`#b{${nMx(u)}}:#b{"（B から "y" 軸）"}=${nMx(m)}:${nMx(n)}`), {
      label: 'よこの長さの比にする',
      goal: 'ななめの比を、よこの長さの比におきかえる',
      desc: `$A$ から $y$ 軸までのきょりは $${nMx(u)}$。$B$ から $y$ 軸までのきょりとの比が、$${nMx(m)}:${nMx(n)}$ になる`,
      fig: cx.fig('y 軸までのよこの長さをくらべる', [bd.seg('k2', B, F[1], { pen: 'b', w: 4, dash: true, hot: true })]),
      fresh: true,
      why: same ? why('なぜ、よこの長さの比でいいの？', '比が $1:1$ なら、$C$ は $AB$ の**まん中**。$y$ 軸までのきょりも、左右で同じになる。', [{ fig: cx.fig('左右で同じ長さ'), note: '$A$ と $B$ は、$y$ 軸について対称な点になる' }]) : whyRat(cx, A, B, C, F, 'y'),
      quiz: askW('$AC:CB$ と同じ比になるのは、どれ？', '$A$、$B$ から $y$ 軸までのきょりの比', [['$A$、$B$ から $x$ 軸までのきょりの比', '$C$ は $y$ 軸の上の点だよ。$y$ 軸に垂線をひいて考えよう'], ['$A$ と $B$ の $y$ 座標の比', 'それは、$x$ 軸までのきょりの比だよ'], ['$OA:OB$', '原点からの長さは、直線 $AB$ の上の比とはちがうよ']]),
    });
    cx.put('k2', bd.bar('k2', B, F[1], nMx(w), { pen: 'b', w: 4 }));
    b.add(ctr(`${nMx(u)}×${qeq(m, Q1) ? nMx(n) : n.d > 1 || m.d > 1 ? `(${nMx(n)}÷${nMx(m)})` : `[${nMx(n)}/${nMx(m)}]`}=${nMx(w)}"、B の "x"座標は "${nMx(q)}`), {
      label: 'B の x 座標を求める',
      goal: '比から、B の x 座標を求める',
      desc: `きょりは $${nMx(w)}$。$B$ は、$y$ 軸をはさんで $A$ の反対がわなので、$x=${nMx(q)}$`,
      fig: cx.fig('B の x 座標が分かった', bd.dot('xB', [q, Q0], { v: '', pen: 'b', hot: true })),
      fresh: true,
      quiz: ask('$B$ の $x$ 座標は、どれ？', `$${nMx(q)}$`, [[`$${nMx(qneg(q))}$`, '$C$ は $A$ と $B$ の間。$B$ は、$A$ と反対がわにあるよ'], [`$${nMx(qneg(qdiv(qmul(p, m), n)))}$`, '比の順番に気をつけよう。$A$ のほうが $' + nMx(m) + '$ だよ'], [`$${nMx(n)}$`, 'それは比の数。$A$ のほうのきょりと、くらべよう']]),
    });
    cx.del('t1', 't2', 'k1', 'k2').put('xs', xMarks(cx, [['A', p], ['B', q]]));
    yHand(b, cx, a, [{ n: 'A', x: p }, { n: 'B', x: q }], { quiz: false });
    const L = lineHand(b, cx, { P: A, Q: B, nP: 'A', nQ: 'B', name: '直線 AB', id: 'ab', pen: 'd' });
    return finish(b, cx, { answer: `$${lnMx(L)}$`, check: `$C${pMxy(C)}$。$y$ 軸までのきょりは、$A$ が $${nMx(u)}$、$B$ が $${nMx(w)}$ なので、${qeq(u, m) && qeq(w, n) ? `$${nMx(m)}:${nMx(n)}$` : `$${nMx(u)}:${nMx(w)}=${nMx(m)}:${nMx(n)}$`}。問題の比と合っている！`, doneGoal: '直線 AB の式が求められた！' });
  },
};

/* ---- いちばん短い道 ---- */

interface MinP {
  k: 'min';
  a: Rat;
  p: Rat;
  q: Rat;
  ax: 'x' | 'y';
}
const flip = (p: Pt, ax: 'x' | 'y'): Pt => (ax === 'x' ? [p[0], qneg(p[1])] : [qneg(p[0]), p[1]]);
function minSolve(t: MinP): { A: Pt; B: Pt; opp: boolean; A2: Pt; P: Pt } {
  const [A, B] = [onP(t.a, t.p), onP(t.a, t.q)],
    opp = t.ax === 'y' && t.p.n > 0 !== t.q.n > 0,
    A2 = opp ? A : flip(A, t.ax);
  return { A, B, opp, A2, P: cross(through(A2, B), t.ax === 'x' ? XAX : YAX)! };
}
/** 軸の上の、答えではない点（はじめの図で、折れ線を見せるため） */
function minGuess(t: MinP): Pt {
  const s = minSolve(t),
    i = t.ax === 'x' ? 0 : 1,
    far = Math.abs(qnum(qsub(s.A[i], s.P[i]))) > Math.abs(qnum(qsub(s.B[i], s.P[i]))) ? s.A : s.B;
  const v = qeq(far[i], s.P[i]) ? qadd(s.P[i], Q(2)) : qadd(s.P[i], qmul(Q(3, 5), qsub(far[i], s.P[i])));
  return i === 0 ? [v, Q0] : [Q0, v];
}
const foldParts = (bd: Board, A: AnyP, B: AnyP, P: AnyP, v: string = 'P'): Part[] => [bd.seg('f1', A, P, { pen: 'd', w: 2.8 }), bd.seg('f2', P, B, { pen: 'e', w: 2.8 }), ...bd.dot('P', P, { v, pen: 'c' })];
const minCx = (t: MinP): Cx => {
  const s = minSolve(t);
  return cxOf(t.a, [['A', t.p], ['B', t.q]], { see: [s.A2, s.P, minGuess(t)], h: 255 });
};
export const minMod: Mod<MinP> = {
  kind: {
    k: 'min',
    name: 'AP＋PB が最短になる点',
    group: '図形と放物線',
    sub: '折れ線を、まっすぐに',
    form: '放物線 $y=$ {0} $x^2$ の上の2点\nA（x 座標 {1}）\nB（x 座標 {2}）と\n{a} の上の点Pで\nAP＋PB がいちばん短くなる点P',
    f: ABF,
    o: [{ name: '点 P のある軸', items: [{ v: 'x', t: 'x軸' }, { v: 'y', t: 'y軸' }] }],
    ex: [vals('min', [1, -1, 2], ['x']), vals('min', [1, 1, 3], ['y']), vals('min', ['[1/2]', -2, 4], ['x'])],
  },
  read(v: Vals) {
    const t: MinP = { k: 'min', ...rAB(v, 'P も原点にすれば、いちばん短くなります'), ax: rOpt(v, 0, ['x', 'y']) };
    tooBig([minSolve(t).P], '点 P');
    return t;
  },
  text: (t) => `${tPa(t.a)}（x＝${tx(t.p)}、${tx(t.q)}）でAP＋PBが最短の${t.ax}軸上の点P`,
  ask: (t) => ({ text: `${head(t)}$${t.ax}$ 軸の上に点 $P$ をとる。$AP+PB$ の長さがいちばん短くなるときの、点 $P$ の座標を求めよう。` }),
  start: () => 'AP＋PB がいちばん短くなる点 P を求める',
  fig0: (t) => {
    const cx = minCx(t),
      s = minSolve(t);
    return cx.fig(`A から ${t.ax} 軸の上の P を通って B へ行く折れ線`, foldParts(cx.bd, s.A, s.B, minGuess(t)));
  },
  solve(t): KitSolution {
    const b = steps(),
      cx = minCx(t),
      { bd } = cx,
      s = minSolve(t),
      g = minGuess(t),
      { ax } = t,
      nA = s.opp ? 'A' : 'A′',
      stand = !s.opp && qeq(s.A2[0], s.B[0]);
    b.start(startLine(t), { label: '図を見る', goal: this.start(t), desc: `$A$ から $${ax}$ 軸の上の $P$ を通って、$B$ へ行く。$P$ の場所で、道のりが変わる`, fig: this.fig0(t) });
    cx.put('xs', xMarks(cx, [['A', t.p], ['B', t.q]]));
    const [A, B] = yHand(b, cx, t.a, [{ n: 'A', x: t.p }, { n: 'B', x: t.q }]);
    cx.del('xs');
    const level = ax === 'x' && qeq(A[1], B[1]);
    if (!s.opp) {
      const f = (P: Pt, two: boolean): Scene => cx.fig(two ? 'A′ から P までの長さは、AP と同じ' : 'A から P、P から B の折れ線', foldParts(bd, A, B, P), two ? [bd.seg('f3', s.A2, P, { pen: 'd', w: 2.8, dash: true }), ...bd.dot('A′', s.A2, { v: 'A′', pen: 'd' })] : []);
      b.add(ctr(`${nP('A', A)}"→"${nP('A′', s.A2)}`), {
        label: 'A を折り返す',
        goal: '折れ線を、まっすぐな線におきかえる準備をする',
        desc: `$${ax}$ 軸について $A$ と対称な点を $A′$ とする。$${ax === 'x' ? 'y' : 'x'}$ 座標の符号だけが変わる`,
        fig: cx.fig('A と対称な点 A′', foldParts(bd, A, B, g), [bd.seg('f3', s.A2, g, { pen: 'd', w: 2.4, dash: true }), bd.seg('rf', A, s.A2, { pen: 'g', dash: true, w: 1.6 })], bd.dot('A′', s.A2, { pen: 'd', hot: true })),
        why: why('なぜ、折り返すの？', `$${ax}$ 軸を折り目にして $A$ を折り返すと、**$AP$ と $A′P$ は同じ長さ**。折れ線 $AP+PB$ を、$A′P+PB$ におきかえられる。`, [{ play: [f(g, false), f(g, true), f(s.P, true)], ms: 1400, note: '$A′$、$P$、$B$ が**一直線にならんだとき**、いちばん短い' }]),
        fresh: true,
        quiz: [
          ...askW('いちばん短い道を見つけるには、どうする？', `$${ax}$ 軸について、$A$ と対称な点をとる`, [
            ['$A$ と $B$ を、そのまま線で結ぶ', `$A$ と $B$ は、$${ax}$ 軸の同じがわにあるよ。間に、$${ax}$ 軸の点はあるかな`],
            [`$A$ から $${ax}$ 軸に、垂直な線をひく`, '$AP$ は短くなるけれど、$PB$ が長くなってしまうよ'],
            !level && [`$P$ を、$A$ と $B$ のまん中あたりにとる`, '「あたり」では決まらないよ。まっすぐな線を使って考えよう'],
          ]),
          ...askP('$A$ と対称な点 $A′$ の座標は、どれ？', s.A2, [[flip(A, ax === 'x' ? 'y' : 'x'), `$${ax}$ 軸で折り返すと、変わるのはどちらの座標かな`]]),
        ],
      });
      cx.put('dA2', bd.dot('A′', s.A2, { pen: 'd' }));
    }
    const mo = morph(cx, `${nA}、P、B が一直線にならぶ`, (u) => {
      const z: P2 = ax === 'x' ? [u, 0] : [0, u];
      return [...(s.opp ? [] : [bd.seg('f3', s.A2, z, { pen: 'd', w: 2.8, dash: true })]), ...foldParts(bd, A, B, z)];
    }, qnum(g[ax === 'x' ? 0 : 1]), qnum(s.P[ax === 'x' ? 0 : 1]));
    b.add(ctr(s.opp ? 'AP+PB≧AB' : 'AP+PB=A′P+PB≧A′B'), {
      label: 'まっすぐに結ぶ',
      goal: 'いちばん短くなるときの、P の場所を決める',
      desc: s.opp ? '$A$ と $B$ は、$y$ 軸の反対がわ。そのまままっすぐ結べば、とちゅうで $y$ 軸を通る' : `$A′$、$P$、$B$ が一直線にならぶとき、いちばん短い。直線 $A′B$ と $${ax}$ 軸の交点が $P$`,
      ...mo,
      why: why('なぜ、まっすぐがいちばん短いの？', '2つの点を結ぶ線のうち、**いちばん短いのは、まっすぐな線分**。とちゅうで曲がると、かならず遠回りになる。', [{ play: [g, midQ(g, s.P), s.P].map((P) => cx.fig('折れ線が、まっすぐに近づく', [bd.seg('st', s.A2, B, { pen: 'g', w: 1.6, dash: true }), bd.seg('u1', s.A2, P, { pen: 'd', w: 3 }), bd.seg('u2', P, B, { pen: 'e', w: 3 }), ...bd.dot('P', P, { v: 'P', pen: 'c' })])), ms: 1200, note: `$P$ が、点線（$${nA}B$）に近づくほど、道が短くなる` }]),
      fresh: true,
      quiz: askW('$AP+PB$ がいちばん短くなるのは、いつ？', `$${nA}$、$P$、$B$ が一直線にならぶとき`, [!level && ['$AP=PB$ になるとき', '長さが等しくても、曲がっていれば遠回りだよ'], s.P[0].n || s.P[1].n ? ['$P$ が原点にあるとき', '$A$ と $B$ の場所によって、$P$ の場所も変わるよ'] : null, ['$P$ がどこにあっても、長さは同じ', '$P$ を遠くに動かした図を、思いうかべてみよう']].filter((x) => !!x) as [string, string][]),
    });
    cx.put('fold', [...(s.opp ? [] : [bd.seg('f3', s.A2, s.P, { pen: 'd', w: 2, dash: true, o: 0.6 })]), ...foldParts(bd, A, B, s.P)]);
    const l = lineHand(b, cx, { P: s.A2, Q: B, nP: nA, nQ: 'B', name: `直線 ${nA}B`, id: 'ln', pen: 'g', w: 1.8, more: s.opp || stand ? [] : [[through(A, B), 'それは、折り返す前の $A$ を通る直線だよ']] });
    axisHand(b, cx, { l, tag: `直線 ${nA}B`, ax, n: 'P', pen: 'c', goal: `直線 ${nA}B と ${ax} 軸の交点 P を求める` });
    const B2 = flip(B, ax),
      l2 = through(A, B2);
    return finish(b, cx, {
      answer: `$${nP('P', s.P)}$`,
      check: s.opp ? `直線 $AB$ の式 $${lnMx(l)}$ に $x=0$ を入れると、$y=${nMx(s.P[1])}$。$P$ はたしかに、線分 $AB$ の上にある！` : `$A$ のかわりに $B$ を折り返しても、$B′${pMxy(B2)}$ で、直線 $AB′$ は $${lnMx(l2)}$。${isOn(l2, s.P) ? `$${ax}$ 軸との交点は、同じ $${pMxy(s.P)}$ になる！` : ''}`,
      doneGoal: 'いちばん短くなる点 P が求められた！',
    });
  },
};

/* ---- 回転体 ---- */

interface RevP {
  k: 'rev';
  a: Rat;
  p: Rat;
  q: Rat;
  tri: 'obc' | 'oac' | 'oab';
}
const revCx = (t: RevP): Cx => {
  const [A, B] = [onP(t.a, t.p), onP(t.a, t.q)],
    l = through(A, B);
  if (t.tri === 'oab') {
    const E = l.a.n ? cross(l, XAX)! : O;
    const cx = cxOf(t.a, [['A', t.p], ['B', t.q]], { see: [[A[0], qneg(A[1])], [B[0], qneg(B[1])], E], h: 265 });
    return cx.put('tri', triLook(cx, [O, A, B]));
  }
  const V = t.tri === 'oac' ? A : B;
  const cx = cxOf(t.a, [['A', t.p], ['B', t.q]], { see: [[Q0, l.b], [qneg(V[0]), V[1]]], h: 255, later: (g) => g.line('_', l) });
  return cx.put('ab', lineLook(cx, l, 'ab', 0.5)).put('dC', cx.bd.dot('C', [Q0, l.b], { v: 'C', pen: 'c' })).put('tri', triLook(cx, [O, V, [Q0, l.b]]));
};
/** 回転でできる円を、ななめから見た形（だ円）。upto は、どこまで回ったか（0〜1） */
function ring(bd: Board, id: string, ax: 'x' | 'y', at: number, r: number, upto: number, pen: 'b' | 'c'): Part {
  const n = 40,
    p = Array.from({ length: Math.max(2, Math.round(n * upto) + 1) }, (_, i) => spin(bd, ax, at, r, (i / n) * Math.PI * 2));
  const e = bd.fill(id, p, { pen, line: true, w: 2, fill: 0 });
  return e.k === 'poly' ? { ...e, open: upto < 1 } : e;
}
/** 軸のまわりに角 w だけ回った点（ななめから見た場所） */
function spin(bd: Board, ax: 'x' | 'y', at: number, r: number, w: number): P2 {
  const { x0, x1, y0, y1, h } = bd.g,
    [ux, uy] = [335 / (x1 - x0), h / (y1 - y0)];
  return ax === 'y' ? [r * Math.cos(w), at + (Math.abs(r) * ux * 0.22 * Math.sin(w)) / uy] : [at + (Math.abs(r) * uy * 0.22 * Math.sin(w)) / ux, r * Math.cos(w)];
}
const piMx = (q: Rat): string => coefMx(q, 'π');
const cone = (r: Rat, h: Rat): Rat => qmul(Q(1, 3), qmul(qmul(r, r), h));
const coneMx = (r: Rat, h: Rat): string => `[1/3]×π×#b{${r.d > 1 ? `(${nMx(r)})` : nMx(r)}}^2×#c{${nMx(h)}}`;
const revText = (t: RevP): [tri: string, ax: 'x' | 'y'] => (t.tri === 'oab' ? ['△OAB', 'x'] : [t.tri === 'oac' ? '△OAC' : '△OBC', 'y']);
export const revMod: Mod<RevP> = {
  kind: {
    k: 'rev',
    name: '回転した立体の体積',
    group: '図形と放物線',
    sub: '三角形を、軸のまわりに1回転',
    form: '放物線 $y=$ {0} $x^2$ の上の2点\nA（x 座標 {1}）\nB（x 座標 {2}）\n直線 AB と $y$ 軸の交点を C とする\n{a} に1回転してできる立体の体積',
    f: ABF,
    o: [{ name: '回転のしかた', items: [{ v: 'obc', t: '△OBC を y軸のまわり' }, { v: 'oac', t: '△OAC を y軸のまわり' }, { v: 'oab', t: '△OAB を x軸のまわり' }] }],
    ex: [vals('rev', [1, -1, 2], ['obc']), vals('rev', ['[1/2]', -2, 4], ['oac']), vals('rev', [1, -1, 1], ['oab'])],
    note: '長さの単位は、考えない',
  },
  read(v: Vals) {
    const t: RevP = { k: 'rev', ...rAB(v, '立体ができません'), tri: rOpt(v, 0, ['obc', 'oac', 'oab']) };
    if (t.tri === 'oab' && t.p.n > 0 === t.q.n > 0) throw new UserError('△OAB を回転するときは、A と B が y 軸の両がわにある場合を解きます。x 座標を、負の数と正の数にしてください');
    if (t.tri === 'oab') {
      const l = through(onP(t.a, t.p), onP(t.a, t.q));
      if (l.a.n) tooBig([cross(l, XAX)!], '直線 AB と x 軸の交点');
    }
    return t;
  },
  text: (t) => `${tPa(t.a)}（x＝${tx(t.p)}、${tx(t.q)}）、${revText(t)[0]}を${revText(t)[1]}軸のまわりに回転`,
  ask: (t) => ({ text: `${head(t)}${t.tri === 'oab' ? '' : '直線 $AB$ と $y$ 軸の交点を $C$ とする。'}$${revText(t)[0]}$ を、$${revText(t)[1]}$ 軸のまわりに1回転してできる立体の体積を求めよう。円周率は $π$ とする。` }),
  start: () => '回転してできる立体の体積を求める',
  fig0: (t) => {
    const cx = revCx(t);
    return cx.fig(`${revText(t)[1]} 軸のまわりに回転する三角形`, xMarks(cx, [['A', t.p], ['B', t.q]]));
  },
  solve(t): KitSolution {
    const b = steps(),
      cx = revCx(t),
      { a, p, q } = t,
      [tri, ax] = revText(t);
    b.start(startLine(t), { label: '図を見る', goal: this.start(t), desc: `色のついた $${tri}$ を、$${ax}$ 軸のまわりに回す。どんな立体になるかな`, fig: this.fig0(t) });
    cx.put('xs', xMarks(cx, [['A', p], ['B', q]]));
    const [A, B] = yHand(b, cx, a, [{ n: 'A', x: p }, { n: 'B', x: q }]);
    cx.del('xs');
    return t.tri === 'oab' ? revX(b, cx, t, A, B) : revY(b, cx, t, A, B);
  },
};
/** 1つの円錐の体積の行 */
const coneStep = (b: Builder, n: string, r: Rat, h: Rat, fig: Scene, w?: Why, from?: string): void => {
  b.step(eq(n, `${coneMx(r, h)}=${piMx(cone(r, h))}`), { label: `${n.replace(/"/g, '')}の体積`, desc: from ? `底面の半径は $y$ 座標から $${nMx(r)}$。高さは、${from} の $x$ 座標の差で $${nMx(h)}$` : `底面の半径 $${nMx(r)}$、高さ $${nMx(h)}$ の円錐`, fig, fresh: true, ...(w ? { why: w } : {}) });
};
const whyCone = (r: Rat, h: Rat): Why => why('円錐の体積は、どう求めるの？', '円錐の体積は、底面と高さが同じ**円柱の3分の1**。', [{ lines: [eq('"円柱"', `π×${r.d > 1 ? `(${nMx(r)})` : nMx(r)}^2×${nMx(h)}=${piMx(qmul(qmul(r, r), h))}`), eq('"円錐"', `[1/3]×${piMx(qmul(qmul(r, r), h))}=${piMx(cone(r, h))}`)], note: '底面積は、半径×半径×$π$' }]);

function revY(b: Builder, cx: Cx, t: RevP, A: Pt, B: Pt): KitSolution {
  const { bd } = cx,
    l = abLine(b, cx, t.a, A, B),
    C = cutC(b, cx, l, { why: false }),
    [V, n] = t.tri === 'oac' ? [A, 'A'] : [B, 'B'],
    H: Pt = [Q0, V[1]],
    r = qabs(V[0]),
    [h1, h2] = [qabs(V[1]), qabs(qsub(V[1], C[1]))],
    one = !h2.n,
    sum = !one && between(H, O, C),
    oc = qabs(C[1]),
    x = qnum(V[0]),
    y = qnum(V[1]),
    M: Pt = [qneg(V[0]), V[1]],
    tri = `△O${n}C`;
  const shape = one ? '円錐が1つ' : sum ? '2つの円錐を合わせた形' : '大きい円錐から、小さい円錐をくりぬいた形';
  cx.put('back', bd.fill('back', [O, M, C], { pen: 'a', fill: 0.1, line: true, w: 1.6, dash: true }));
  b.add(ctr(`"立体："${sum || one ? `"${shape}"` : '"大きい円錐 − 小さい円錐"'}`), {
    label: '回転した形を見る',
    goal: 'y 軸のまわりに回して、どんな立体になるかを見る',
    desc: `点 $${n}$ が、$y$ 軸のまわりに円をかく。できるのは、${shape}`,
    ...morph(cx, 'y 軸のまわりに1回転した', (u) => [bd.fill('mv', [O, C, spin(bd, 'y', y, x, u * Math.PI * 2)], { pen: 'e', fill: 0.22, line: true, w: 2 }), ring(bd, 'ov', 'y', y, x, u, 'b')], 0.02, 1),
    ms: 2200,
    fresh: true,
    why: why('なぜ、円錐になるの？', `**直角三角形を、直角をはさむ辺のまわりに回すと、円錐**になる。$${n}$ から $y$ 軸に垂線 $${n}H$ をひくと、直角三角形が見えてくる。`, [
      one ? { fig: cx.fig('半径と高さをはさむ直角三角形', [bd.fill('c1', [O, V, H], { pen: 'd', fill: 0.34, line: true }), ring(bd, 'ov', 'y', y, x, 1, 'b')]), note: '半径 $BC$、高さ $OC$ の円錐になる'.replace('BC', side(n, 'C')) } : { play: [cx.fig('O のほうの直角三角形', [bd.fill('c1', [O, V, H], { pen: 'd', fill: 0.34, line: true }), ring(bd, 'ov', 'y', y, x, 1, 'b')]), cx.fig('C のほうの直角三角形', [bd.fill('c2', [C, V, H], { pen: 'e', fill: 0.3, line: true }), ring(bd, 'ov', 'y', y, x, 1, 'b')])], ms: 1500, note: sum ? '$O$ が頂点の円錐と、$C$ が頂点の円錐が、底面でくっついている' : '大きい円錐の中から、小さい円錐の分がへこんでいる' },
    ]),
    quiz: askW('どんな立体になる？', shape, [['円柱', 'たてとよこの長方形を回すと、円柱になるよ'], ['球', '半円を回すと、球になるよ'], sum ? ['大きい円錐から、小さい円錐をくりぬいた形', `$${n}$ から $y$ 軸にひいた垂線は、$O$ と $C$ の間に来るよ`] : ['2つの円錐を合わせた形', `$${n}$ から $y$ 軸にひいた垂線は、$O$ と $C$ の間に来るかな`]]),
  });
  cx.put('ov', ring(bd, 'ov', 'y', y, x, 1, 'b')).put('r', bd.bar('r', H, V, nMx(r), { pen: 'b', w: 3.4 }));
  if (!one) cx.put('dH', bd.dot('H', H, { v: 'H', pen: 'g' }));
  const Vv = cone(r, oc);
  b.group({ label: '半径と高さを求める', goal: '円錐の底面の半径と、高さを座標から読む', desc: `半径 $#b{${nMx(r)}}$、高さは $#c{${nMx(h1)}}$${one ? '' : ` と $#c{${nMx(h2)}}$`}`, quiz: ask('底面の半径は、どれ？', `$${nMx(r)}$`, [[`$${nMx(h1)}$`, 'それは $y$ 座標。半径は、$y$ 軸からのよこのきょりだよ'], [`$${nMx(oc)}$`, 'それは、たての長さ $OC$ だよ'], [`$${nMx(qmul(Q(2), r))}$`, 'それは直径だよ']]) });
  b.step(eq('"半径"', `#b{${nMx(r)}}`), { label: '底面の半径', desc: `$${n}$ の $x$ 座標は $${nMx(V[0])}$。$y$ 軸からのきょりが、半径になる`, fig: cx.fig('底面の半径'), fresh: true });
  const b1 = bd.bar('h1', O, H, nMx(h1), { pen: 'c', w: 4 }),
    b2 = one ? [] : bd.bar('h2', H, C, nMx(h2), { pen: 'd', w: 4 });
  if (one) b.step(eq('"高さ"', `#c{${nMx(oc)}}`), { label: '高さ', desc: '$O$ から底面の中心 $C$ まで', fig: cx.fig('円錐の高さ', b1), fresh: true });
  else {
    b.step(eq('OH', `#c{${nMx(h1)}}`), { label: 'O が頂点の円錐の高さ', desc: `$H$ の $y$ 座標は、$${n}$ と同じ $${nMx(V[1])}$`, fig: cx.fig('O が頂点の円錐の高さ', b1), fresh: true });
    b.step(eq('CH', `${minus(qmax(V[1], C[1]), qmin(V[1], C[1]))}=#c{${nMx(h2)}}`), { label: 'C が頂点の円錐の高さ', desc: '$C$ と $H$ の $y$ 座標の差', fig: cx.fig('C が頂点の円錐の高さ', b2), fresh: true });
  }
  b.group({
    label: '体積を計算する',
    goal: one ? '円錐の体積の公式に入れる' : sum ? '2つの円錐の体積を求めて、たす' : '大きい円錐から、小さい円錐をひく',
    desc: `体積は $${piMx(Vv)}$`,
    quiz: ask('体積を求める式は、どれ？', one ? `$[1/3]×π×${bq(r)}^2×${nMx(oc)}$` : `$[1/3]×π×${bq(r)}^2×(${sum ? `${nMx(h1)}+${nMx(h2)}` : `${nMx(qmax(h1, h2))}-${nMx(qmin(h1, h2))}`})$`, [
      [one ? `$π×${bq(r)}^2×${nMx(oc)}$` : `$π×${bq(r)}^2×(${sum ? `${nMx(h1)}+${nMx(h2)}` : `${nMx(qmax(h1, h2))}-${nMx(qmin(h1, h2))}`})$`, 'それは円柱の体積。円錐は、その3分の1だよ'],
      !one && [`$[1/3]×π×${bq(r)}^2×(${sum ? `${nMx(qmax(h1, h2))}-${nMx(qmin(h1, h2))}` : `${nMx(h1)}+${nMx(h2)}`})$`, sum ? '2つの円錐は、くっついているよ。体積はたすよ' : '小さい円錐は、くりぬかれている部分だよ'],
      [`$[1/3]×π×${nMx(r)}×${nMx(oc)}$`, '底面積は、半径×半径×$π$ だよ'],
    ]),
  });
  if (one) coneStep(b, '"体積"', r, oc, cx.fig('できた円錐'), whyCone(r, oc));
  else {
    coneStep(b, '"円錐①"', r, h1, cx.fig('O が頂点の円錐', b1, [bd.fill('c1', [O, V, M], { pen: 'd', fill: 0.3, line: true })]), whyCone(r, h1));
    coneStep(b, '"円錐②"', r, h2, cx.fig('C が頂点の円錐', b2, [bd.fill('c2', [C, V, M], { pen: 'e', fill: 0.26, line: true })]));
    const [v1, v2] = [cone(r, h1), cone(r, h2)];
    b.step(eq('"体積"', `${piMx(sum || lt(v2, v1) ? v1 : v2)}${sum ? '+' : '-'}${piMx(sum || lt(v2, v1) ? v2 : v1)}=${piMx(Vv)}`), { label: sum ? '2つをたす' : '小さいほうをひく', desc: sum ? '2つの円錐を、合わせた体積' : '大きい円錐から、くりぬいた分をひく', fig: cx.fig('できた立体'), fresh: true });
  }
  return finish(b, cx, { answer: `$${piMx(Vv)}$`, check: one ? `円柱の体積 $${piMx(qmul(qmul(r, r), oc))}$ の3分の1になっている！` : `底面が共通なので、高さをまとめてもよい。高さの${sum ? '和' : '差'}は、ちょうど $OC=${nMx(oc)}$。$[1/3]×π×${bq(r)}^2×${nMx(oc)}=${piMx(Vv)}$ で、同じ体積になった！`, doneGoal: `$${tri}$ を回転した立体の体積が求められた！`.replace(/\$/g, '') });
}
const bq = (r: Rat): string => (r.d > 1 ? `(${nMx(r)})` : nMx(r));

/** △OAB を x 軸のまわりに：円錐台（円柱）から、O が頂点の円錐を2つひく */
function revX(b: Builder, cx: Cx, t: RevP, A: Pt, B: Pt): KitSolution {
  const { bd } = cx,
    l = through(A, B),
    flat = !l.a.n,
    [rA2, rB] = [qabs(A[1]), qabs(B[1])],
    [hA, hB] = [qabs(A[0]), qabs(B[0])],
    bigB = lt(rA2, rB),
    [W, N, nW, nN, rW, rN, hW, hN] = bigB ? ([B, A, 'B', 'A', rB, rA2, hB, hA] as const) : ([A, B, 'A', 'B', rA2, rB, hA, hB] as const);
  if (!flat) abLine(b, cx, t.a, A, B);
  const down = (z: Pt): Pt => [z[0], qneg(z[1])];
  const rings = (u: number): Part[] => [ring(bd, 'oA', 'x', qnum(A[0]), qnum(A[1]), u, 'b'), ring(bd, 'oB', 'x', qnum(B[0]), qnum(B[1]), u, 'b')];
  const whole = [cone(rW, hW), cone(rN, hN)];
  cx.put('back', bd.fill('back', [O, down(A), down(B)], { pen: 'a', fill: 0.1, line: true, w: 1.6, dash: true }));
  b.add(ctr(`"立体："${flat ? '"円柱 − 円錐2つ"' : '"円錐台 − 円錐2つ"'}`), {
    label: '回転した形を見る',
    goal: 'x 軸のまわりに回して、どんな立体になるかを見る',
    desc: `外がわは${flat ? '円柱' : '、円錐の先を切った形（円錐台）'}。左右から、円錐の形にへこんでいる`,
    ...morph(cx, 'x 軸のまわりに1回転した', (u) => [bd.fill('mv', [O, spin(bd, 'x', qnum(A[0]), qnum(A[1]), u * Math.PI * 2), spin(bd, 'x', qnum(B[0]), qnum(B[1]), u * Math.PI * 2)], { pen: 'e', fill: 0.22, line: true, w: 2 }), ...rings(u)], 0.02, 1),
    ms: 2200,
    fresh: true,
    why: why('なぜ、円錐をひくの？', '$△OAB$ は、$x$ 軸にくっついているのが $O$ だけ。**左右の直角三角形の分は、中身がない**ので、へこんだ形になる。', [{ play: [cx.fig('x 軸までの台形', [bd.fill('z', [A, B, [B[0], Q0], [A[0], Q0]], { pen: 'd', fill: 0.26, line: true }), ...rings(1)]), cx.fig('左右の直角三角形の分は、へこむ', [bd.fill('z1', [O, A, [A[0], Q0]], { pen: 'e', fill: 0.3, line: true }), bd.fill('z2', [O, B, [B[0], Q0]], { pen: 'e', fill: 0.3, line: true }), ...rings(1)])], ms: 1500, note: '全体の立体から、$O$ が頂点の円錐を2つとりのぞく' }]),
    quiz: askW('どんな立体になる？', flat ? '円柱から、円錐を2つくりぬいた形' : '円錐台から、円錐を2つくりぬいた形', [['円錐を2つ合わせた形', '$AB$ は、$x$ 軸からはなれているよ。回すと、外がわの面になる'], [flat ? '円柱' : '円錐台', '$O$ から $A$、$B$ までの、三角形の外の部分には、中身がないよ'], ['球', '半円を回すと、球になるよ']]),
  });
  cx.put('ov', rings(1)).put('rA', bd.bar('rA', [A[0], Q0], A, nMx(rA2), { pen: 'b', w: 3.2 })).put('rB', bd.bar('rB', [B[0], Q0], B, nMx(rB), { pen: 'b', w: 3.2 }));
  let out: Rat;
  if (flat) {
    const w = qadd(hA, hB);
    out = qmul(qmul(rB, rB), w);
    b.add(eq('"円柱"', `π×#b{${bq(rB)}}^2×#c{${nMx(w)}}=${piMx(out)}`), { label: '円柱の体積を求める', goal: '全体の円柱の体積を求める', desc: `底面の半径は $y$ 座標の $${nMx(rB)}$、高さは $A$ から $B$ までの $${nMx(w)}$`, fig: cx.fig('全体の円柱', [bd.fill('z', [A, B, down(B), down(A)], { pen: 'd', fill: 0.2, line: true })]), fresh: true, quiz: ask('円柱の体積を求める式は、どれ？', `$π×${bq(rB)}^2×${nMx(w)}$`, [[`$[1/3]×π×${bq(rB)}^2×${nMx(w)}$`, 'それは円錐の体積だよ'], [`$π×${nMx(rB)}×${nMx(w)}$`, '底面積は、半径×半径×$π$ だよ'], [`$π×${bq(rB)}^2×${nMx(hB)}$`, '高さは、$A$ から $B$ まで、全体の長さだよ']]) });
  } else {
    const E = axisHand(b, cx, { l, tag: '直線 AB', ax: 'x', n: 'E', pen: 'd', goal: '円錐台を、大きい円錐の一部とみる準備をする', quiz: false, why: false }),
      [eW, eN] = [qabs(qsub(E[0], W[0])), qabs(qsub(E[0], N[0]))];
    out = qsub(cone(rW, eW), cone(rN, eN));
    cx.put('ex', bd.seg('ex', E, W, { pen: 'd', w: 2, dash: true }));
    b.group({ label: '円錐台の体積を求める', goal: '大きい円錐から、先の小さい円錐をひく', desc: `円錐台は、$E$ が頂点の円錐の先を切った形。体積は $${piMx(out)}$`, quiz: ask('大きい円錐（頂点 $E$）の、底面の半径と高さは？', `"半径 "${nMx(rW)}"、高さ "${nMx(eW)}`.replace(/^/, '$').replace(/$/, '$'), [[`$"半径 "${nMx(eW)}"、高さ "${nMx(rW)}$`, '半径は、$x$ 軸からのたてのきょり。高さは、$x$ 軸の向きだよ'], [`$"半径 "${nMx(rW)}"、高さ "${nMx(hW)}$`, '高さは、頂点 $E$ からはかろう'], [`$"半径 "${nMx(rN)}"、高さ "${nMx(eN)}$`, 'それは、切りとられる小さい円錐だよ']]) });
    coneStep(b, '"大きい円錐"', rW, eW, cx.fig('E が頂点の、大きい円錐', [bd.fill('z', [E, W, down(W)], { pen: 'd', fill: 0.24, line: true })]), whyCone(rW, eW), `$E$ と $${nW}$`);
    coneStep(b, '"小さい円錐"', rN, eN, cx.fig('先の、小さい円錐', [bd.fill('z', [E, N, down(N)], { pen: 'e', fill: 0.3, line: true })]), undefined, `$E$ と $${nN}$`);
    b.step(eq('"円錐台"', `${piMx(cone(rW, eW))}-${piMx(cone(rN, eN))}=${piMx(out)}`), { label: '円錐台の体積', desc: '大きい円錐から、先の小さい円錐をひく', fig: cx.fig('円錐台', [bd.fill('z', [A, B, down(B), down(A)], { pen: 'd', fill: 0.2, line: true })]), fresh: true });
  }
  const V = qsub(out, qadd(whole[0], whole[1]));
  b.group({ label: 'へこんだ分をひく', goal: 'O が頂点の円錐を2つひいて、答えを求める', desc: `体積は $${piMx(V)}$`, quiz: ask('$O$ が頂点の、$' + nW + '$ のほうの円錐の体積は？', `$${piMx(whole[0])}$`, [[`$${piMx(qmul(Q(3), whole[0]))}$`, 'それは円柱の体積。3分の1にしよう'], [`$${piMx(whole[1])}$`, `それは、$${nN}$ のほうの円錐だよ`], [`$${piMx(cone(hW, rW))}$`, '半径と高さが、入れかわっていないかな']]) });
  coneStep(b, `"${nW}のほうの円錐"`, rW, hW, cx.fig(`O が頂点の、${nW} のほうの円錐`, [bd.fill('z', [O, W, down(W)], { pen: 'e', fill: 0.3, line: true })]), flat ? whyCone(rW, hW) : undefined, `$O$ と $${nW}$`);
  coneStep(b, `"${nN}のほうの円錐"`, rN, hN, cx.fig(`O が頂点の、${nN} のほうの円錐`, [bd.fill('z', [O, N, down(N)], { pen: 'e', fill: 0.3, line: true })]), undefined, `$O$ と $${nN}$`);
  b.step(eq('"体積"', `${piMx(out)}-${piMx(whole[0])}-${piMx(whole[1])}=${piMx(V)}`), { label: '全体からひく', desc: `${flat ? '円柱' : '円錐台'}から、2つの円錐をひく`, fig: cx.fig('できた立体'), fresh: true });
  const share = qdiv(V, out);
  return finish(b, cx, { answer: `$${piMx(V)}$`, check: `$${piMx(V)}+${piMx(whole[0])}+${piMx(whole[1])}=${piMx(out)}$。へこんだ分をもどすと、${flat ? '円柱' : '円錐台'}の体積になる！${flat && qeq(share, Q(2, 3)) ? '2つの円錐の高さを合わせると円柱と同じなので、円柱の $[2/3]$ になっている。' : ''}`, doneGoal: '△OAB を回転した立体の体積が求められた！' });
}

/* ---- 変域が一致する ---- */

interface RngP {
  k: 'rng';
  a: Rat;
  s: Rat;
  e: Rat;
  sg: 'pos' | 'neg' | 'both';
}
/** 放物線の y の変域 */
const rangeOf = (t: { a: Rat; s: Rat; e: Rat }): [lo: Rat, hi: Rat] => {
  const [u, v] = [yOn(t.a, t.s), yOn(t.a, t.e)],
    zero = t.s.n <= 0 && t.e.n >= 0;
  return [zero && t.a.n > 0 ? Q0 : qmin(u, v), zero && t.a.n < 0 ? Q0 : qmax(u, v)];
};
const rngLn = (t: RngP, up: boolean): Ln => {
  const [lo, hi] = rangeOf(t);
  return through([t.s, up ? lo : hi], [t.e, up ? hi : lo]);
};
const rngCx = (t: RngP): Cx => {
  const [lo, hi] = rangeOf(t),
    cx = cxOf(t.a, [], { see: [[t.s, lo], [t.e, hi], [t.s, hi], [t.e, lo]] }),
    { bd } = cx;
  cx.put('f', [...bd.para('f', t.a, { o: 0.3, w: 1.8 }), ...bd.para('f2', t.a, { w: 3, from: qnum(t.s), to: qnum(t.e) })]);
  return cx.put('vs', [...bd.g.vert('v1', qnum(t.s), { pen: 'b', dash: true, w: 1.6 }), ...bd.g.vert('v2', qnum(t.e), { pen: 'b', dash: true, w: 1.6 })]);
};
const rgMx = (lo: Rat, hi: Rat, v: string): string => `${nMx(lo)}≦${v}≦${nMx(hi)}`;
export const rngMod: Mod<RngP> = {
  kind: {
    k: 'rng',
    name: '変域が一致する一次関数',
    group: '交点と直線の式',
    sub: 'y の変域から a、b を求める',
    form: '$x$ の変域が {1} 以上 {2} 以下のとき\n関数 $y=$ {0} $x^2$ と\n一次関数 $y=ax+b$ の\n$y$ の変域が同じになる $a$、$b$（{a}）',
    f: [{ ...AF, name: 'x² の係数' }, { name: 'x の変域のはじめ', ...NUM }, { name: 'x の変域のおわり', ...NUM }],
    o: [{ name: 'a の条件', items: [{ v: 'pos', t: 'a＞0' }, { v: 'neg', t: 'a＜0' }, { v: 'both', t: '両方' }] }],
    ex: [vals('rng', ['[1/2]', -2, 4], ['both']), vals('rng', [1, -1, 3], ['pos']), vals('rng', [-1, -3, 1], ['neg'])],
  },
  read(v: Vals) {
    const a = rA(v, 0, 'x² の係数'),
      [s, e] = [rQ(v.f[1], 'x の変域のはじめ', 30), rQ(v.f[2], 'x の変域のおわり', 30)];
    if (!lt(s, e)) throw new UserError('x の変域は、はじめの数を、おわりの数より小さくしてください');
    tooBig([onP(a, s), onP(a, e)], '放物線の上の点');
    return { k: 'rng', a, s, e, sg: rOpt(v, 0, ['pos', 'neg', 'both']) };
  },
  text: (t) => `${tPa(t.a)}（${tx(t.s)}≦x≦${tx(t.e)}）と変域が同じ一次関数`,
  ask: (t) => ({ text: `$x$ の変域が $${rgMx(t.s, t.e, 'x')}$ のとき、2つの関数 $${paMx(t.a)}$ と $y=ax+b$ の、$y$ の変域が同じになる。${t.sg === 'both' ? '$a$、$b$ の値を、ぜんぶ求めよう。' : `$${t.sg === 'pos' ? 'a>0' : 'a<0'}$ のとき、$a$、$b$ の値を求めよう。`}` }),
  start: () => 'y の変域が同じになる a、b を求める',
  fig0: (t) => {
    const cx = rngCx(t);
    return cx.fig(`放物線 ${alt(paMx(t.a))} の、${alt(nMx(t.s))} から ${alt(nMx(t.e))} までの部分`);
  },
  solve(t): KitSolution {
    const b = steps(),
      cx = rngCx(t),
      { bd } = cx,
      { a, s, e } = t,
      [lo, hi] = rangeOf(t),
      [S, E] = [onP(a, s), onP(a, e)],
      zero = s.n < 0 && e.n > 0;
    b.start([ctr(paMx(a)), ctr(`y=ax+b"　（"${rgMx(s, e, 'x')}"）"`)], { label: '図を見る', goal: this.start(t), desc: 'まず、放物線の $y$ の変域を求める。直線は、そのあとで考える', fig: this.fig0(t) });
    cx.put('xs', xMarks(cx, [['S', s], ['E', e]]));
    b.group({ label: '放物線の y の変域を求める', goal: '放物線のほうの、y の変域を求める', desc: `$${rgMx(lo, hi, 'y')}$`, quiz: ask('放物線の $y$ の変域は、どれ？', `$${rgMx(lo, hi, 'y')}$`, [
      !qeq(S[1], E[1]) && [`$${rgMx(qmin(S[1], E[1]), qmax(S[1], E[1]), 'y')}$`, `$x$ の変域に $0$ が入っているよ。頂点の $y$ 座標は、いくつかな`],
      [`$${rgMx(s, e, 'y')}$`, 'それは $x$ の変域だよ'],
      zero && (a.n > 0 ? [`$${rgMx(qneg(S[1]), E[1], 'y')}$`, '負の数を2乗すると、正の数になるよ。はしの点の高さを、図で見てみよう'] : [`$${rgMx(Q0, qmax(qabs(S[1]), qabs(E[1])), 'y')}$`, 'グラフは、$x$ 軸の上がわかな、下がわかな']),
    ]) });
    const ends = [...bd.dot('eS', S, { v: pMxy(S), pen: 'e' }), ...bd.dot('eE', E, { v: pMxy(E), pen: 'e' })];
    b.step(ctr(`x=${nMx(s)}" → "y=${nMx(S[1])}"、"x=${nMx(e)}" → "y=${nMx(E[1])}`), { label: '両はしの y を求める', desc: `$${paMx(a)}$ に、$x=${nMx(s)}$ と $x=${nMx(e)}$ を入れる`, fig: cx.fig('グラフの両はしの点', ends), fresh: true });
    const yb = bd.bar('yr', [Q0, lo], [Q0, hi], null, { pen: 'c', w: 6, o: 0.75 });
    b.step(ctr(`#c{${rgMx(lo, hi, 'y')}}`), {
      label: 'y の変域を読む',
      desc: zero ? `$x$ の変域に $0$ が入っているので、${a.n > 0 ? '最小' : '最大'}値は頂点の $0$` : 'この範囲では、両はしの $y$ が、最小と最大になる',
      fig: cx.fig('y の変域は、たての緑の部分', yb, ends, zero ? bd.dot('eO', O, { v: '', pen: 'e', hot: true }) : []),
      fresh: true,
      why: why(zero ? `なぜ、${a.n > 0 ? '最小' : '最大'}値は 0 なの？` : 'なぜ、両はしを見ればいいの？', zero ? `放物線は、$x=0$ の所で向きが変わる。**$x$ の変域に $0$ が入るときは、頂点 $O$ がいちばん${a.n > 0 ? '下' : '上'}**。` : '$x=0$ は、変域の間に入っていない（はしにあるか、外にある）。だから、グラフは**上がりつづけるか、下がりつづけるか**のどちらか。', [{ play: [cx.fig('グラフの両はしの点', ends), cx.fig('y の変域', ends, yb)], ms: 1400, note: '両はしだけでなく、間のグラフも見よう' }]),
    });
    cx.del('xs').put('yr', yb).put('ends', []);
    const list = (t.sg === 'both' ? [true, false] : [t.sg === 'pos']).map((up) => ({ up, l: rngLn(t, up) }));
    list.forEach(({ up, l }, i) => {
      const [P, R]: Pt[] = [[s, up ? lo : hi], [e, up ? hi : lo]],
        c = up ? 'a>0' : 'a<0';
      const box = bd.fill('bx', [[s, lo], [e, lo], [e, hi], [s, hi]], { pen: 'c', fill: 0.1, line: true, w: 1.4, dash: true });
      if (i) cx.del('ab', 'dP', 'dQ');
      b.add(ctr(`${c}": "${nP('P', P)}"、"${nP('Q', R)}`), {
        label: `${up ? 'a＞0' : 'a＜0'} の直線が通る点`,
        goal: `${up ? '右上がり' : '右下がり'}の直線が、どの2点を通るかを決める`,
        desc: up ? '$a>0$ だと右上がり。左はしでいちばん小さく、右はしでいちばん大きくなる' : '$a<0$ だと右下がり。左はしでいちばん大きく、右はしでいちばん小さくなる',
        fig: cx.fig(`${up ? '右上がり' : '右下がり'}の直線が通る2点`, [box, bd.seg('pr', P, R, { pen: 'd', w: 3 })], bd.dot('P', P, { pen: 'e' }), bd.dot('Q', R, { pen: 'e' })),
        fresh: true,
        why: i ? undefined : why('なぜ、はしの点を通るの？', '直線は、**曲がらない**。だから、いちばん小さい所と、いちばん大きい所は、かならず両はしに来る。', [{ play: [true, false].map((k) => cx.fig(k ? '右上がりの直線' : '右下がりの直線', [box, k ? bd.seg('pr', [s, lo], [e, hi], { pen: 'd', w: 3 }) : bd.seg('pr', [s, hi], [e, lo], { pen: 'd', w: 3 })])), ms: 1400, note: '四角のわくの、かどからかどへ進む直線は、右上がりと右下がりの2つ' }]),
        quiz: i ? undefined : askW(`$${c}$ のとき、直線が通る2点は、どれ？`, `$${pMxy(P)}$ と $${pMxy(R)}$`, [[`$${pMxy([s, up ? hi : lo])}$ と $${pMxy([e, up ? lo : hi])}$`, up ? 'それは右下がり。$a<0$ のときだよ' : 'それは右上がり。$a>0$ のときだよ'], !(qeq(S[1], P[1]) && qeq(E[1], R[1])) && !(qeq(S[1], R[1]) && qeq(E[1], P[1])) && [`$${pMxy(S)}$ と $${pMxy(E)}$`, 'それは、放物線の両はしの点。変域は、頂点まで広がっているよ']]),
      });
      cx.put('bx', box).put('dP', bd.dot('P', P, { pen: 'e' })).put('dQ', bd.dot('Q', R, { pen: 'e' }));
      lineHand(b, cx, { P, Q: R, nP: 'P', nQ: 'Q', name: list.length > 1 ? `直線 PQ（${up ? 'a＞0' : 'a＜0'}）` : '直線 PQ', id: 'ab', pen: 'd', quiz: !i, why: !i });
      void l;
    });
    const ans = list.map(({ l }) => `$a=${nMx(l.a)}$、$b=${nMx(l.b)}$`);
    if (list.length > 1) b.add(list.map(({ l }) => ctr(`a=${nMx(l.a)}"、"b=${nMx(l.b)}`)), { label: '答えをまとめる', goal: 'a が正の場合と、負の場合を、両方答える', desc: '右上がりと右下がりの、どちらの直線も条件に合う', fig: cx.fig('2つの直線', list.map(({ up }) => bd.seg(up ? 'l1' : 'l2', [s, up ? lo : hi], [e, up ? hi : lo], { pen: up ? 'd' : 'e', w: 3 }))), fresh: true });
    const L = list[0].l,
      two = list[1]?.l,
      more = two ? `$${lnMx(two)}$ でも、$y$ は $${nMx(yAt(two, s))}$ から $${nMx(yAt(two, e))}$ まで変わるので、同じ変域になる。` : '';
    return finish(b, cx, { answer: list.length > 1 ? `${ans[0]} と、${ans[1]}` : ans[0], check: `$${lnMx(L)}$ で、$x=${nMx(s)}$ のとき $y=${nMx(yAt(L, s))}$、$x=${nMx(e)}$ のとき $y=${nMx(yAt(L, e))}$。$y$ の変域は $${rgMx(lo, hi, 'y')}$ で、放物線と同じ！${more}`, doneGoal: 'a、b の値が求められた！' });
  },
};
