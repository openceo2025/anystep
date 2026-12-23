/* まとめ：この単元の要点。動かせる図（lab）は、範囲を先に決めた板（Board）で描く（動かしても目もりが変わらないように）。 */
import { Q, Q0, qmul } from '../../core/rational.ts';
import { calc, calc0, ctr } from '../../kit/line.ts';
import type { Point } from '../../kit/theme.ts';
import { vals } from '../../kit/vals.ts';
import { fixed, nMx, numQ } from '../../math/num.ts';
import { ln, pt, type Pt } from './base.ts';
import { Board, type Part } from './board.ts';
import { foldParts } from './spot.ts';

/* ---- 1. 底辺と高さ：頂点を動かす ---- */
const triB = new Board([[-4, 0], [6, 0], [0, 6]], { h: 220 });
const T1: [Pt, Pt] = [pt(-3, 0), pt(5, 0)];
/* ---- 3. 2等分：辺の上の点を動かす ---- */
const halfB = new Board([[0, 0], [8, 0], [2, 6]], { h: 220 });
const H: [Pt, Pt, Pt] = [pt(2, 6), pt(0, 0), pt(8, 0)];
/* ---- 4. 等積変形：平行線の上を動かす ---- */
const SL: [Pt, Pt] = [pt(1, 1), pt(5, 3)];
const slB = new Board([[-2, 0], [6, 7], [0, 0]], { h: 220 });
/** C を通る平行線 y＝x/2＋4 の上の点 */
const onSl = (x: number): Pt => [numQ(x), numQ(x / 2 + 4)];
/* ---- 6. 正方形：P を動かす ---- */
const sqB = new Board([[-1, 0], [8, 0], [2, 6]], { h: 220 });
/* ①y＝2x＋2、②y＝−x＋8 */
const sqR = (t: number): Pt[] => {
  const y = 2 * t + 2,
    r = 8 - y;
  return [
    [numQ(t), numQ(y)],
    [numQ(t), Q0],
    [numQ(r), Q0],
    [numQ(r), numQ(y)],
  ];
};
/* ---- 7. 最短 ---- */
const MA = pt(1, 2),
  MB = pt(7, 4),
  minB = new Board([[0, 0], [8, 0], [1, -2], [7, 5]], { h: 230 });
const way = (p: number): number => Math.hypot(p - 1, 2) + Math.hypot(7 - p, 4);
/* ---- 8. 範囲 ---- */
const RA = pt(2, 5),
  RB = pt(4, 2),
  rgB = new Board([[-1, 0], [7, 0], [0, 7]], { h: 230 });

export const points: Point[] = [
  {
    title: '長さは、座標のひき算',
    text: '軸に平行な線分なら、長さが座標から分かる。\nよこの長さ ＝ **右の $x$ 座標 − 左の $x$ 座標**\nたての長さ ＝ **上の $y$ 座標 − 下の $y$ 座標**',
    lines: [calc0('5-(-3)'), calc('5+3'), calc('8')],
    warn: '長さは、いつも正の数。$x$ 座標が $-3$ と $5$ のとき、$5-3=2$ としないこと。負の数をひくと、たし算になる。',
    ex: vals('tri', [2, 5, -1, 1, 5, 1], ['auto']),
  },
  {
    title: '軸に平行な辺を、底辺にする',
    text: '三角形の面積は、**軸に平行な辺を底辺**にすると、底辺も高さも座標のひき算で求められる。',
    lab: {
      params: [
        { id: 'x', name: 'A の x 座標', min: -4, max: 6, step: 1, init: 1 },
        { id: 'y', name: 'A の y 座標', min: 1, max: 6, step: 1, init: 4 },
      ],
      scene: ({ x, y }) => {
        const A = pt(x, y),
          [B, C] = T1;
        return triB.scene(
          [triB.fill('t', [A, B, C], { fill: 0.2, line: true, w: 2 }), ...triB.bar('b', B, C, '8', { pen: 'b' }), x < -3 || x > 5 ? triB.seg('e', x < -3 ? B : C, pt(x, 0), { pen: 'g', dash: true, w: 1.6 }) : null, ...triB.bar('h', A, pt(x, 0), nMx(y), { pen: 'c', dash: true }), ...triB.dot('A', A, { v: 'A', pen: 'a', r: 6.5 }), ...triB.dot('B', B, { v: 'B' }), ...triB.dot('C', C, { v: 'C' })],
          `底辺 8、高さ ${y} の三角形`,
        );
      },
      say: ({ y }) => `面積は $[1/2]×#b{8}×#c{${y}}=${nMx(Q(8 * y, 2))}$。$A$ が左右に動いても、変わらない`,
      drag: [{ id: 'pA', move: (p) => ({ x: p[0], y: p[1] }) }],
      hint: '頂点 $A$ を、左右と上下に動かしてみよう。面積が変わるのは、どちらかな',
    },
    warn: 'ななめの辺 $AB$ の長さは、高さではない。高さは、底辺に垂直にはかる。',
    ex: vals('tri', [4, 5, 1, -2, 1, 4], ['auto']),
  },
  {
    title: '軸に平行な辺が無いとき',
    text: '**長方形で囲んで、まわりをひく**。または、まん中の頂点を通る**たての線で、2つに分ける**。',
    play: (() => {
      const ps = [pt(1, 1), pt(6, 3), pt(3, 6)],
        bd = new Board(ps, { h: 210 }),
        box = [pt(1, 1), pt(6, 1), pt(6, 6), pt(1, 6)],
        nm = ps.flatMap((q, i) => bd.dot('ABC'[i], q, { v: 'ABC'[i] }));
      return [
        bd.scene([bd.fill('t', ps, { fill: 0.24, line: true }), ...nm], 'どの辺もななめの三角形'),
        bd.scene([bd.fill('b', box, { pen: 'g', fill: 0.24, line: true }), bd.fill('t', ps, { fill: 0.24, line: true }), ...nm], '長方形で囲む'),
        bd.scene([bd.fill('t', ps, { fill: 0.24, line: true }), bd.seg('c', pt(3, 6), pt(3, 1.8 as never), { pen: 'c', w: 3.4 }), ...nm], 'たての線で、左右に分ける'),
      ];
    })(),
    ex: vals('tri', [1, 1, 6, 3, 3, 6], ['box']),
  },
  {
    title: '直線で囲まれた図形は、まず頂点',
    text: '直線で囲まれた三角形は、**頂点の座標**を先に求める。\n・直線どうしの交点 → 連立方程式\n・$x$ 軸との交点 → $y=0$ を入れる\n・$y$ 軸との交点 → 切片',
    lines: [ctr('y=x+2', { tag: '①' }), ctr('y=-2x+8', { tag: '②' }), ctr('"①と②の交点 "(2," "4)')],
    warn: '切片は、$y$ 軸と交わる所。$x$ 軸との交点と、とりちがえないように。',
    ex: vals('ln', ['y=x+2', 'y=-2x+8'], ['x']),
  },
  {
    title: '傾きが等しければ、平行',
    text: '2つの直線の**傾きが等しい**と、平行。平行な直線と軸で囲まれた四角形は、台形になる。\n面積は、$O$ を頂点とする**大きい三角形から、小さい三角形をひく**と求めやすい。',
    fig: (() => {
      const bd = new Board([[0, 0], [6, 0], [0, 6]], { h: 210 });
      return bd.scene([bd.fill('a', [pt(0, 0), pt(6, 0), pt(0, 6)], { fill: 0.24, line: true }), bd.fill('b', [pt(0, 0), pt(2, 0), pt(0, 2)], { pen: 'g', fill: 0.46, line: true }), ...bd.line('l1', ln(-1, 6), { pen: 'd', name: '①' }), ...bd.line('l2', ln(-1, 2), { pen: 'e', name: '②' })], '平行な2つの直線と軸で囲まれた台形。大きい三角形から、小さい三角形をひく');
    })(),
    lines: [calc0('[1/2]×6×6-[1/2]×2×2'), calc('18-2'), calc('16')],
    ex: vals('ln4', ['y=-x+6', 'y=-x+2']),
  },
  {
    title: '頂点を通る、面積の2等分',
    text: '頂点と、**向かい合う辺の中点**を通る直線は、三角形の面積を2等分する。底辺が等しく、高さが共通だから。\n中点の座標は、**たして 2 でわる**。',
    lab: {
      params: [{ id: 'x', name: 'M の場所', min: 1, max: 7, step: 0.5, init: 2, fmt: (v) => fixed(v, 1) }],
      scene: ({ x }) => {
        const [A, B, C] = H,
          M: Pt = [numQ(x), Q0],
          even = x === 4;
        return halfB.scene(
          [halfB.fill('t1', [A, B, M], { pen: 'a', fill: 0.3, line: true }), halfB.fill('t2', [A, M, C], { pen: 'd', fill: 0.3, line: true }), ...halfB.bar('b1', B, M, nMx(numQ(x), true), { pen: 'b', tick: even ? 1 : 0 }), ...halfB.bar('b2', M, C, nMx(numQ(8 - x), true), { pen: 'b', tick: even ? 1 : 0 }), ...halfB.dot('M', M, { v: '', pen: 'e', r: 6.5 }), ...halfB.dot('A', A, { v: 'A' }), ...halfB.dot('C', C, { v: 'C' })],
          `辺の上の点 M で分けた2つの三角形。底辺は ${x} と ${8 - x}`,
        );
      },
      say: ({ x }) => (x === 4 ? '底辺が $4$ と $4$ で等しい。面積も $12$ と $12$ で、**ちょうど半分**！' : `底辺は $${nMx(numQ(x), true)}$ と $${nMx(numQ(8 - x), true)}$。面積は $${nMx(qmul(numQ(x), Q(3)), true)}$ と $${nMx(qmul(numQ(8 - x), Q(3)), true)}$`),
      drag: [{ id: 'pM', move: (p) => ({ x: p[0] }) }],
      hint: '辺の上の点を動かして、2つの面積が等しくなる所をさがそう',
    },
    warn: 'いつでも頂点と中点を通るとはかぎらない。**辺の上の点**を通るときは、半分の面積から、もう1つの点を求める。',
    ex: vals('half', [1, 6, -2, 0, 6, 2], ['a']),
  },
  {
    title: '平行四辺形の2等分',
    text: '平行四辺形（長方形・ひし形もふくむ）の面積を2等分する直線は、**対角線の交点**を通る。対角線の交点は、対角線の中点。',
    lines: [ctr('"直線が通る点："([1+6/2]," "[5+1/2])')],
    ex: vals('pgh', [1, 5, 0, 1, 6, 1, 7, 5, -1, 0]),
  },
  {
    title: '平行四辺形の4つ目の頂点',
    text: '向かい合う辺は、**よことたての動き方が同じ**。四角形 $ABCD$ なら、$B→C$ と同じだけ、$A$ から動いた所が $D$。',
    fig: (() => {
      const [A, B, C, D] = [pt(1, 5), pt(-1, 1), pt(4, 2), pt(6, 6)],
        bd = new Board([A, B, C, D], { h: 210 });
      return bd.scene([bd.fill('q', [A, B, C, D], { fill: 0.16, line: true }), ...bd.bar('ux', B, pt(4, 1), '+5', { pen: 'b', w: 3 }), ...bd.bar('uy', pt(4, 1), C, '+1', { pen: 'c', w: 3 }), ...bd.bar('vx', A, pt(6, 5), '+5', { pen: 'b', w: 3 }), ...bd.bar('vy', pt(6, 5), D, '+1', { pen: 'c', w: 3 }), ...bd.dot('A', A, { v: 'A' }), ...bd.dot('B', B, { v: 'B' }), ...bd.dot('C', C, { v: 'C' }), ...bd.dot('D', D, { v: 'D', pen: 'a' })], '平行四辺形 ABCD。B から C、A から D への動きが同じ');
    })(),
    warn: '頂点の順が決まっていないときは、$D$ は**3つ**ある。',
    ex: vals('par', [1, 5, -1, 1, 4, 2], ['abcd']),
  },
  {
    title: '面積を変えない動かし方',
    text: '底辺はそのままで、頂点を**底辺に平行な直線の上**で動かしても、三角形の面積は変わらない（等積変形）。',
    lab: {
      params: [{ id: 'x', name: '頂点の場所', min: -2, max: 5, step: 0.5, init: 2, fmt: (v) => fixed(v, 1).replace('-', '−') }],
      scene: ({ x }) => {
        const [A, B] = SL,
          C = onSl(x),
          ps: Part[] = [...slB.line('k', ln(Q(1, 2), 4), { pen: 'd', dash: true, w: 2 }), ...slB.line('ab', ln(Q(1, 2), Q(1, 2)), { pen: 'g', w: 1.4 })];
        return slB.scene([...ps, slB.fill('t', [A, B, C], { fill: 0.24, line: true }), slB.seg('bs', A, B, { pen: 'b', w: 4 }), ...slB.dot('A', A, { v: 'A' }), ...slB.dot('B', B, { v: 'B' }), ...slB.dot('C', C, { v: 'C', pen: 'e', r: 6.5 })], '頂点 C が、底辺 AB に平行な直線の上を動く');
      },
      say: ({ x }) => `$C$ の $x$ 座標は $${nMx(numQ(x), true)}$。面積は $7$ のまま${x === 0 ? '。$y$ 軸の上に来た！' : ''}`,
      drag: [{ id: 'pC', move: (p) => ({ x: p[0] }) }],
      hint: '頂点 $C$ を動かして、面積を見よう。$y$ 軸の上に来るのは、どこかな',
    },
    warn: '同じ高さの点は、底辺の**反対がわ**にもある。「すべて求めよ」のときは、両方をさがそう。',
    ex: vals('eqa', [1, 1, 3, 5, 2, 7], ['y', 'one']),
  },
  {
    title: '分からない点は、文字でおく',
    text: '直線 $y=2x+2$ の上の点は、$x$ 座標を $t$ とおくと **$(t," "2t+2)$**。たてとよこの長さを $t$ で表して、方程式をつくる。',
    lab: {
      params: [{ id: 't', name: 't', min: 0, max: 1.8, step: 0.2, init: 0.4, fmt: (v) => fixed(v, 1) }],
      scene: ({ t }) => {
        const r = sqR(t),
          y = 2 * t + 2,
          w = 8 - y - t;
        return sqB.scene([...sqB.line('l1', ln(2, 2), { pen: 'd', name: '①' }), ...sqB.line('l2', ln(-1, 8), { pen: 'e', name: '②' }), sqB.fill('q', r, { fill: 0.24, line: true }), ...sqB.bar('tt', r[0], r[1], nMx(numQ(y), true), { pen: 'c' }), ...sqB.bar('yy', r[0], r[3], nMx(numQ(w), true), { pen: 'b' }), ...sqB.dot('P', r[0], { v: 'P', pen: 'a', r: 6.5 })], `たて ${y}、よこ ${w} の長方形`);
      },
      say: ({ t }) => {
        const y = 2 * t + 2,
          w = 6 - 3 * t;
        return `たて $#c{${nMx(numQ(y), true)}}$、よこ $#b{${nMx(numQ(w), true)}}$。${Math.abs(y - w) < 1e-6 ? '等しいので正方形！' : y < w ? 'よこのほうが長い' : 'たてのほうが長い'}`;
      },
      drag: [{ id: 'pP', move: (p) => ({ t: p[0] }) }],
      hint: '$P$ を動かして、たてとよこの大小が入れかわる所をさがそう。$2t+2=-3t+6$ を解いても、同じ所が分かる',
    },
    ex: vals('sq', ['y=2x', 'y=-x+15'], ['sq']),
  },
  {
    title: '最短は、折り返して一直線',
    text: '$AP+PB$ をいちばん短くするには、**軸について対称な点 $A′$** をとって、$A′$ と $B$ をまっすぐ結ぶ。軸との交点が $P$。',
    lab: {
      params: [{ id: 'p', name: 'P の x 座標', min: 0, max: 8, step: 0.5, init: 6, fmt: (v) => fixed(v, 1) }],
      scene: ({ p }) => {
        const P: Pt = [numQ(p), Q0],
          A2 = pt(1, -2);
        return minB.scene([...foldParts(minB, MA, MB, P, { v: '' }), minB.seg('f3', A2, P, { pen: 'd', w: 2.4, dash: true }), ...minB.dot('A', MA, { v: 'A' }), ...minB.dot('B', MB, { v: 'B' }), ...minB.dot('A′', A2, { v: 'A′', pen: 'd' })], `点 P が x 軸の ${p} の所にあるときの折れ線`);
      },
      say: ({ p }) => `$AP+PB$ は、およそ $${fixed(way(p), 2)}$${p === 3 ? '。$A′$、$P$、$B$ が一直線で、いちばん短い！' : ''}`,
      drag: [{ id: 'pP', move: (q) => ({ p: q[0] }) }],
      hint: '$P$ を動かして、長さがいちばん小さくなる所をさがそう。点線の $A′P$ と、$PB$ の向きに注目',
    },
    warn: '$x$ 軸で折り返すと、変わるのは **$y$ 座標の符号**だけ。$y$ 軸なら、$x$ 座標の符号だけ。',
    ex: vals('min', [1, 2, 7, 4], ['x']),
  },
  {
    title: '線分と交わる範囲は、両はし',
    text: '直線が線分 $AB$ と交わる範囲は、**$A$ を通るとき**と **$B$ を通るとき**を求めて、その間を答える。',
    lab: {
      params: [{ id: 'a', name: '傾き a', min: 0, max: 3, step: 0.25, init: 2.5, fmt: (v) => fixed(v, 2) }],
      scene: ({ a }) => {
        const hit = a >= 0.25 && a <= 2;
        return rgB.scene([rgB.seg('ab', RA, RB, { pen: 'k', w: 3.6 }), ...rgB.line('ea', ln(2, 1), { pen: 'g', w: 1.4, dash: true }), ...rgB.line('eb', ln(Q(1, 4), 1), { pen: 'g', w: 1.4, dash: true }), ...rgB.line('mv', ln(numQ(a), 1), { pen: hit ? 'a' : 'e', w: 3 }), ...rgB.dot('A', RA, { v: 'A' }), ...rgB.dot('B', RB, { v: 'B' }), ...rgB.dot('K', pt(0, 1), { v: '', pen: 'a' })], `傾き ${a} の直線。線分 AB と${hit ? '交わる' : '交わらない'}`);
      },
      say: ({ a }) => `$a=${nMx(numQ(a), true)}$ のとき、線分 $AB$ と**${a >= 0.25 && a <= 2 ? '交わる' : '交わらない'}**。${a === 2 ? '$A$ を通る' : a === 0.25 ? '$B$ を通る' : ''}`,
      hint: '点 $(0," "1)$ を通る直線を回してみよう。交わるのは、$[1/4]≦a≦2$ のとき',
    },
    warn: '片方のはしだけで答えないこと。小さい数を左、大きい数を右に書く。',
    ex: vals('rnga', [1, 2, 7, 4, 3]),
  },
];
