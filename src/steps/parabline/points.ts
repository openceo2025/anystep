/* まとめ：この単元の要点。動かせる図（lab）は、範囲を先に決めた板（Board）で描く（動かしても目もりが変わらないように）。 */
import { Q, Q0, Q1, qabs, qsub, type Rat } from '../../core/rational.ts';
import type { P2 } from '../../figure/scene.ts';
import { ctr, eq } from '../../kit/line.ts';
import type { Point } from '../../kit/theme.ts';
import { vals } from '../../kit/vals.ts';
import { fixed, nMx, numQ, pMx } from '../../math/num.ts';
import { O, areaQ, lnMx, midQ, onP, parallel, pMxy, through, yAt, type Pt } from './base.ts';
import { Board } from './board.ts';

const H = Q(1, 2),
  C2 = Q(1, 3);
const at = (x: number, a: Rat = H): Pt => onP(a, numQ(x));

/* ---- 2. A・B を動かす ---- */
const abB = new Board([[-4, 0], [4, 0], [0, 8]], { h: 235 });
/* ---- 4. P を動かす ---- */
const pB = new Board([[-4, 8], [6, 0], [0, 12]], { h: 240 }),
  [PA, PB] = [onP(C2, Q(-3)), onP(C2, Q(6))],
  PL = through(PA, PB);
/* ---- 7. 正方形 ---- */
const sqB = new Board([[-3, 0], [3, 0], [0, 6]], { h: 240, same: true });
const SQ = [1, 1.5, 2, 2.4];
/** 2等分・等積変形・比の図で使う三角形 */
const [TA, TB] = [onP(H, Q(-2)), onP(H, Q(4))],
  TL = through(TA, TB),
  tB = new Board([TA, TB, [0, 0]], { h: 210 }),
  TM = midQ(TA, TB),
  TP = onP(H, Q(2));
const base3 = [...tB.para('f', H), tB.fill('t', [O, TA, TB], { fill: 0.18, line: true }), ...tB.dot('A', TA, { v: 'A' }), ...tB.dot('B', TB, { v: 'B' })];
const minA = onP(H, Q(-2)),
  minB = onP(H, Q(4)),
  mB = new Board([minA, minB, [0, -3]], { h: 210 }),
  mP: Pt = [Q(-4, 5), Q0],
  mA2: Pt = [Q(-2), Q(-2)];

export const points: Point[] = [
  {
    title: '交点は、y を等しいとおく',
    text: '交点は、放物線と直線の**両方の式に合う点**。右辺どうしを ＝ でつないで、二次方程式を解く。$y$ 座標は、かんたんなほうの式に入れて求める。',
    lines: [ctr('x^2=x+2'), ctr('(x+1)(x-2)=0'), ctr('x=-1"、"x=2')],
    warn: '$x$ を求めて終わりではない。**交点の座標**なので、$y$ も求めよう。',
    ex: vals('cross', [1, 'y=x+2']),
  },
  {
    title: '放物線の上の2点を通る直線',
    text: '$x$ 座標を $y=ax^2$ に入れて、2点の $y$ 座標を出す。あとは一次関数と同じで、傾き → 切片の順に求める。\n近道：$x$ 座標が $p$、$q$ の2点を通る直線は、**傾き $a(p+q)$、切片 $-apq$**。たしかめにも使える。',
    lines: [ctr('y=a(p+q)x-apq')],
    lab: {
      params: [
        { id: 'p', name: 'A の x 座標', min: -4, max: -1, step: 1, init: -2 },
        { id: 'q', name: 'B の x 座標', min: 1, max: 4, step: 1, init: 4 },
      ],
      scene: ({ p, q }) => {
        const [A, B] = [at(p), at(q)],
          l = through(A, B),
          C: Pt = [Q0, l.b];
        return abB.scene([...abB.para('f', H), ...abB.line('l', l, { pen: 'd' }), abB.fill('t1', [O, A, C], { pen: 'a', fill: 0.28 }), abB.fill('t2', [O, B, C], { pen: 'e', fill: 0.2 }), abB.seg('oc', O, C, { pen: 'c', w: 4 }), ...abB.dot('A', A, { v: 'A', r: 6.5, pen: 'a' }), ...abB.dot('B', B, { v: 'B', r: 6.5, pen: 'e' }), ...abB.dot('C', C, { v: 'C', pen: 'c' })], `放物線の上の2点 A（x＝${p}）、B（x＝${q}）と、原点の三角形`);
      },
      say: ({ p, q }) => {
        const [A, B] = [at(p), at(q)],
          l = through(A, B);
        return `直線は $${lnMx(l)}$。傾き $[1/2]×(${nMx(Q(p))}+${pMx(Q(q))})=${nMx(l.a)}$、切片 $-[1/2]×(${nMx(Q(p))})×${nMx(Q(q))}=${nMx(l.b)}$。$△OAB=${nMx(areaQ(O, A, B))}$`;
      },
      drag: [{ id: 'pA', move: (z) => ({ p: z[0] }) }, { id: 'pB', move: (z) => ({ q: z[0] }) }],
      hint: '$y=[1/2]x^2$ の上の $A$、$B$ を動かそう。直線と、三角形の面積がどう変わるかな',
    },
    warn: '変化の割合 $a(p+q)$ が使えるのは、**$y=ax^2$ のときだけ**。$a(q-p)$ とまちがえないように。',
    ex: vals('two', ['[1/2]', -2, 4]),
  },
  {
    title: '△OAB は、y 軸で2つに分ける',
    text: '直線 $AB$ の切片を $C$ とする。$OC$ を**共通の底辺**とみると、高さは $A$、$B$ の **$x$ 座標**から分かる。',
    play: [
      abB.scene([...abB.para('f', H), abB.fill('t', [O, TA, TB], { fill: 0.24, line: true }), ...abB.dot('A', TA, { v: 'A' }), ...abB.dot('B', TB, { v: 'B' })], 'どの辺もななめの三角形 OAB'),
      abB.scene([...abB.para('f', H), abB.fill('t1', [O, TA, [Q0, TL.b]], { pen: 'a', fill: 0.3, line: true }), abB.fill('t2', [O, TB, [Q0, TL.b]], { pen: 'e', fill: 0.22, line: true }), ...abB.bar('oc', O, [Q0, TL.b], '4', { pen: 'c', w: 4.5 }), ...abB.bar('h1', [Q0, TA[1]], TA, '2', { pen: 'b', dash: true }), ...abB.bar('h2', [Q0, TB[1]], TB, '4', { pen: 'b', dash: true }), ...abB.dot('A', TA, { v: 'A' }), ...abB.dot('B', TB, { v: 'B' })], 'y 軸で分けた2つの三角形。底辺 4、高さ 2 と 4'),
    ],
    lines: [eq('△OAB', '[1/2]×#c{4}×(#b{2}+#b{4})=12')],
    warn: '$A$ と $B$ が $y$ 軸の**同じがわ**にあるときは、たすのではなく、大きいほうから小さいほうをひく。',
    ex: vals('oab', ['[1/2]', -2, 4]),
  },
  {
    title: 'どの三角形も、たての線で分けられる',
    text: '頂点 $P$ を通る**たての線**をひいて、直線 $AB$ との交点を $D$ とする。$PD$ を底辺とみれば、$y$ 軸で分けたときと同じように計算できる。',
    lab: {
      params: [{ id: 'x', name: 'P の x 座標', min: -2, max: 5, step: 1, init: 3 }],
      scene: ({ x }) => {
        const P = at(x, C2),
          D: Pt = [numQ(x), yAt(PL, numQ(x))];
        return pB.scene([...pB.para('f', C2), pB.fill('t', [P, PA, PB], { fill: 0.24, line: true }), ...pB.bar('pd', P, D, nMx(qabs(qsub(D[1], P[1]))), { pen: 'c', w: 4 }), ...pB.dot('A', PA, { v: 'A' }), ...pB.dot('B', PB, { v: 'B' }), ...pB.dot('P', P, { v: 'P', pen: 'e', r: 6.5 }), ...pB.dot('D', D, { v: 'D', pen: 'c' })], `放物線の上の点 P（x＝${x}）と、A、B の三角形`);
      },
      say: ({ x }) => {
        const P = at(x, C2),
          d = qabs(qsub(yAt(PL, numQ(x)), P[1])),
          S = areaQ(P, PA, PB);
        return `$PD=${nMx(d)}$、$A$ と $B$ の $x$ 座標の差は $9$。面積は $[1/2]×${nMx(d)}×9=${nMx(S)}$`;
      },
      drag: [{ id: 'pP', move: (z) => ({ x: z[0] }) }],
      hint: '$P$ を動かして、面積を見よう。同じ面積になる場所は、2つずつあるかな',
    },
    ex: vals('pab', [1, -2, 3, 1]),
  },
  {
    title: '面積の2等分は、中点を通る',
    text: '**頂点**を通って面積を2等分する直線は、向かいの辺の**中点**を通る。中点は、$x$ 座標どうし、$y$ 座標どうしをたして 2 でわる。',
    fig: tB.scene([...base3, tB.fill('u', [O, TM, TB], { pen: 'e', fill: 0.22 }), tB.seg('m', O, TM, { pen: 'e', w: 3 }), tB.seg('m1', TA, TM, { pen: 'b', w: 3, tick: 1 }), tB.seg('m2', TM, TB, { pen: 'b', w: 3, tick: 1 }), ...tB.dot('M', TM, { v: `M${pMxy(TM)}`, pen: 'e' })], '原点 O と、AB の中点 M を通る直線で2等分する'),
    warn: '$AB$ と $y$ 軸の交点 $C$ は、中点とはかぎらない。$C$ を通って2等分するときは、足りない面積を考える。',
    ex: vals('half', ['[1/2]', -2, 4], ['o']),
  },
  {
    title: '面積が等しい点は、平行線の上',
    text: '$AB$ を底辺とみる。頂点 $O$ を通って **$AB$ に平行な直線**の上なら、どこでも高さが同じなので、面積も同じ。放物線との交点が $P$。',
    play: [
      tB.scene([...base3, ...tB.line('g', parallel(TL, O), { pen: 'e', dash: true })], 'O を通り、AB に平行な直線'),
      tB.scene([...base3.filter((e) => !e || e.id !== 't'), ...tB.line('g', parallel(TL, O), { pen: 'e', dash: true }), tB.fill('t', [TP, TA, TB], { pen: 'e', fill: 0.22, line: true }), ...tB.dot('P', TP, { v: 'P', pen: 'e' })], '頂点が、平行線の上を O から P まで動いた'),
    ],
    warn: '「すべて求めよ」のときは、$AB$ の**反対がわ**の平行線も考える。',
    ex: vals('eqa', ['[1/2]', -2, 4], ['p']),
  },
  {
    title: '動く点は、x 座標を t とおく',
    text: '放物線 $y=ax^2$ の上の点は **$(t," "at^2)$** と書ける。ほかの点や長さも $t$ で表して、「たて＝よこ」などの方程式をつくる。',
    lab: {
      params: [{ id: 'i', name: 'A の場所', min: 0, max: SQ.length - 1, step: 1, init: 0, fmt: (v) => `t＝${fixed(SQ[v], 1).replace(/\.0$/, '')}` }],
      scene: ({ i }) => {
        const t = SQ[i],
          y = t * t,
          ps: P2[] = [[t, y], [t, 0], [-t, 0], [-t, y]],
          even = t === 2;
        return sqB.scene([...sqB.para('f', Q1), sqB.fill('r', ps, { pen: even ? 'e' : 'a', fill: 0.24, line: true }), ...sqB.bar('v', ps[0], ps[1], fixed(y, 2).replace(/\.?0+$/, ''), { pen: 'c', tick: even ? 1 : 0 }), ...sqB.bar('h', ps[1], ps[2], fixed(2 * t, 1).replace(/\.0$/, ''), { pen: 'b', tick: even ? 1 : 0 }), ...sqB.dot('A', ps[0], { v: 'A', pen: 'e', r: 6.5 })], `放物線と x 軸の間の長方形。たて ${fixed(y, 2)}、よこ ${fixed(2 * t, 1)}`);
      },
      say: ({ i }) => (SQ[i] === 2 ? 'たても、よこも $4$。$t=2$ で、**正方形になった**！' : `たて $t^2$ は $${fixed(SQ[i] ** 2, 2).replace(/\.?0+$/, '')}$、よこ $2t$ は $${fixed(2 * SQ[i], 1).replace(/\.0$/, '')}$。${SQ[i] < 2 ? 'まだ、よこのほうが長い' : 'たてのほうが、長くなった'}`),
      hint: '$y=x^2$ の上の $A$ を動かして、正方形になる所をさがそう',
    },
    warn: '方程式の解には、$t=0$ や負の数もまじる。**問題の条件に合う $t$** だけを答えにする。',
    ex: vals('sq', [1], ['s']),
  },
  {
    title: 'ななめの比は、軸からの距離の比',
    text: '直線 $AB$ と $y$ 軸の交点を $C$ とすると、$AC:CB$ は、$A$、$B$ から **$y$ 軸までの距離の比**と同じ（相似な直角三角形）。',
    fig: tB.scene([...tB.para('f', H), tB.fill('k1', [TA, [Q0, TA[1]], [Q0, TL.b]], { pen: 'a', fill: 0.3, line: true }), tB.fill('k2', [TB, [Q0, TB[1]], [Q0, TL.b]], { pen: 'e', fill: 0.22, line: true }), ...tB.bar('b1', TA, [Q0, TA[1]], '2', { pen: 'b' }), ...tB.bar('b2', TB, [Q0, TB[1]], '4', { pen: 'b' }), ...tB.dot('A', TA, { v: 'A' }), ...tB.dot('B', TB, { v: 'B' }), ...tB.dot('C', [Q0, TL.b], { v: 'C', pen: 'c' })], '直線 AB と y 軸の交点 C。よこの長さは 2 と 4'),
    lines: [ctr('AC:CB=#b{2}:#b{4}=1:2')],
    ex: vals('rat', ['[1/2]', -2, 4], ['y']),
  },
  {
    title: 'いちばん短い道は、折り返してまっすぐ',
    text: '$AP+PB$ がいちばん短くなる点は、軸について $A$ と対称な点 $A′$ をとり、**$A′$ と $B$ をまっすぐ結ぶ**と見つかる。',
    fig: mB.scene([...mB.para('f', H), mB.seg('f1', minA, mP, { pen: 'd', w: 2.8 }), mB.seg('f2', mP, minB, { pen: 'e', w: 2.8 }), mB.seg('f3', mA2, mP, { pen: 'd', w: 2.4, dash: true }), ...mB.dot('A', minA, { v: 'A' }), ...mB.dot('B', minB, { v: 'B' }), ...mB.dot('A′', mA2, { v: 'A′', pen: 'd' }), ...mB.dot('P', mP, { v: 'P', pen: 'c' })], 'A と対称な点 A′ と B を結ぶ直線が、x 軸と交わる点 P'),
    warn: '$y$ 軸の上の $P$ で、$A$ と $B$ が $y$ 軸の両がわにあるときは、折り返さずに、そのまま結べばよい。',
    ex: vals('min', ['[1/2]', -2, 4], ['x']),
  },
];
