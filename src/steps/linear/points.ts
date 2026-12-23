/* まとめ。この単元の要点を9つ。うち4つは、つまみや指で動かして確かめる図。
 *   図の色は、本文と同じ：x のもの＝だいだい、y のもの・傾き＝緑、切片＝紫、直線＝青。 */
import { Q, qadd, qmul } from '../../core/rational.ts';
import { Board, FuncFig, HOP, RangeFig, hop, hopsAll, isScaleNum } from '../../figure/funcfig.ts';
import { at, paper } from '../../figure/chart.ts';
import { Plane } from '../../figure/graph.ts';
import { dotp, seg, txt, type El, type P2, type Scene } from '../../figure/scene.ts';
import { ctr } from '../../kit/line.ts';
import type { Lab, Point } from '../../kit/theme.ts';
import { vals } from '../../kit/vals.ts';
import { nMx, sMx, toQ } from '../../math/num.ts';
import { alt, fitPlane, lin, linMx, linPen, stairsFig } from './core.ts';
import { towersFig } from './mean.ts';

/** つまみの数（0.5 きざみなど）を、記法にする */
const D = (v: number): string => nMx(v, true);
const DS = (v: number): string => sMx(v, true);
const near = (v: number): number => Math.round(v * 1000) / 1000;

/* ---- 変化の割合：直線の上の点を動かして、階段を見る ---- */

const RATE = lin(2, 1),
  rf = (x: number): number => 2 * x + 1;
const rateLab: Lab = {
  params: [
    { id: 'x', name: '出発点の $x$', min: -3, max: 2, step: 1, init: -2 },
    { id: 'd', name: '$x$ の増加量', min: 1, max: 3, step: 1, init: 1 },
  ],
  scene: ({ x, d }) => {
    const g = new Plane({ x: [-5, 7], y: [-6, 12], sx: 1, sy: 2, nx: 2, ny: 4, h: 250 });
    return g.scene(
      [
        ...g.line('f', 2, 1, { o: 0.75 }),
        ...g.stair('s', [x, rf(x)], d, 2 * d, { tx: `+${d}`, ty: `+${2 * d}` }),
        dotp('q', [x + d, rf(x + d)], { pen: 'a', r: 6 }),
        dotp('p', [x, rf(x)], { pen: 'a', r: 8, hot: true }),
        txt('n', [6.8, -4.9], `y=${linPen(RATE)}`, { pen: 'a', bold: true, size: 16, anchor: 'r' }),
      ],
      `y＝2x＋1 の直線。x が ${alt(D(x))} から ${d} 増えると、y は ${2 * d} 増える`,
    );
  },
  say: ({ x, d }) => `$x$ が $${D(x)}$ から $#b{${d}}$ 増えると、$y$ は $#c{${2 * d}}$ 増える。\n変化の割合は $[#c{${2 * d}}/#b{${d}}]=2$`,
  drag: [
    { id: 'p', move: (p) => ({ x: p[0] }) },
    { id: 'q', move: (p, v) => ({ d: p[0] - v.x }) },
  ],
  hint: '左の青い点を動かして、場所を変えてみよう。増加量も変えてみよう。**変化の割合**だけは、変わらない',
};

/* ---- 傾きと切片：a と b のつまみで、直線と表が動く ---- */

const XS = [-2, -1, 0, 1, 2];
const abFig = (a: number, b: number): FuncFig => new FuncFig({ xs: XS, ys: (x) => qadd(qmul(toQ(a), x), Q(b)), align: false, plane: { x: [-6, 6], y: [-3.6, 3.6], sx: 1, sy: 1, nx: 2, ny: 2 }, rowH: 24, bottom: HOP, dec: true, h: 264 });
const abLab: Lab = {
  params: [
    { id: 'a', name: '傾き $a$', min: -3, max: 3, step: 0.5, init: 2 },
    { id: 'b', name: '切片 $b$', min: -3, max: 3, step: 1, init: 1 },
  ],
  scene: ({ a, b }) => {
    const F = abFig(a, b),
      g = F.g,
      e = near(a + b);
    /* 平行移動：y＝ax（点線）を、b だけ上下に動かしたもの。ずらす矢印は、数の無いほうに書く */
    const base: El[] = b ? [...g.line('o', a, 0, { pen: 'g', dash: true, w: 2 }), seg('m', [0, 0], [0, b], { pen: 'd', w: 3.4, ends: '>' })] : [];
    const inside = e <= g.y1 && e >= g.y0;
    return F.scene({
      pick: { 2: 'd' },
      dots: [2, 3],
      hops: [hop('y', 2, 3, DS(a))],
      on: [...base, ...g.line('f', a, b), ...(inside && a ? g.stair('s', [0, b], 1, a, {}) : [])],
      alt: `y＝${alt(linMx(lin(Q(a * 2, 2), b, true)))} の表とグラフ。y 軸の ${alt(D(b))} を通り、右へ 1 進むと ${alt(DS(a))}`,
    });
  },
  say: ({ a, b }) =>
    a
      ? `$y=${linPen(lin(Q(a * 2, 2), b, true))}$\n$y$ 軸の $#d{${D(b)}}$ を通り、右へ $1$ 進むと${a > 0 ? '上' : '下'}へ $#c{${D(Math.abs(a))}}$ 進む`
      : `$y=#d{${D(b)}}$\n傾きが $0$ だと、平らな直線になる（一次関数ではない）`,
  drag: [
    { id: 'fp-2', move: (p, v) => ({ b: abFig(v.a, v.b).inv(p)[1] }) },
    { id: 'fp-3', move: (p, v) => ({ a: abFig(v.a, v.b).inv(p)[1] - v.b }) },
  ],
  hint: '$b$ だけを動かすと、直線は**上下に平行移動**する。$a$ だけを動かすと、向きと急さが変わる',
};

/* ---- 変域：帯の端と、傾きを動かす ---- */

const rangeLab: Lab = {
  params: [
    { id: 'l', name: '左の端', min: -4, max: 0, step: 1, init: -2 },
    { id: 'r', name: '右の端', min: 1, max: 4, step: 1, init: 3 },
    { id: 'a', name: '傾き $a$', min: -2, max: 2, step: 1, init: 1 },
  ],
  scene: ({ l, r, a }) => {
    const g = new Plane({ x: [-6, 6], y: [-8, 10], sx: 1, sy: 2, nx: 2, ny: 4, h: 250 }),
      f = (x: number): number => a * x + 1;
    const line = g.line('f', a, 1, { o: 0.35 });
    const ay = [f(l), f(r)].sort((u, v) => u - v);
    return g.scene([...line, ...new RangeFig(g, { f, x: [l, r] }).at(4)], `y＝${a ? alt(linMx(lin(a, 1))) : '1'} で、x が ${alt(D(l))} から ${r} までのとき、y は ${alt(D(ay[0]))} から ${alt(D(ay[1]))} まで`);
  },
  say: ({ l, r, a }) => {
    const p = a * l + 1,
      q = a * r + 1;
    if (!a) return `$y=1$ は、いつも $1$。$x$ が動いても、$y$ は動かない`;
    return `$y=${linMx(lin(a, 1))}$ で $#b{${D(l)}}≦x≦#b{${r}}$ のとき、$#c{${D(Math.min(p, q))}}≦y≦#c{${D(Math.max(p, q))}}$\n${a > 0 ? '右上がり：右の端で、$y$ がいちばん大きい' : '右下がり：**左**の端で、$y$ がいちばん大きい'}`;
  },
  drag: [
    { id: 'rg-x0', move: (p) => ({ l: p[0] }) },
    { id: 'rg-x1', move: (p) => ({ r: p[0] }) },
  ],
  hint: 'だいだいの帯の端を動かしてみよう。傾きを負の数にすると、**いちばん大きい端**が入れかわる',
};

/* ---- 反比例とのちがい：同じだけ進んで、増え方をくらべる ---- */

const invLab: Lab = {
  params: [{ id: 's', name: '出発点の $x$', min: 1, max: 5, step: 1, init: 1 }],
  scene: ({ s }) => {
    const one = (pre: string, x: number, name: string, f: (x: number) => number, curve: (g: Plane) => El[]): El[] => {
      const g = new Plane({ x: [0, 6.6], y: [0, 13.2], sx: 1, sy: 2, nx: 1, ny: 4, noO: true });
      const B = new Board(g, { x, y: 40, w: 126, h: 176 }, pre);
      return [
        ...B.base(),
        ...B.put([...curve(g), ...g.stair('s', [s, f(s)], 1, f(s + 1) - f(s), { tx: '+1', ty: DS(near(f(s + 1) - f(s))) }), dotp('p', [s, f(s)], { pen: 'a', r: 5 }), dotp('q', [s + 1, f(s + 1)], { pen: 'a', r: 5 })]),
        txt(`${pre}n`, at(x + 63, 13), name, { bold: true, size: 15, pen: 'a' }),
      ];
    };
    return paper([...one('l', 24, 'y=2x', (x) => 2 * x, (g) => g.line('f', 2, 0)), ...one('i', 184, 'y=[12/x]', (x) => 12 / x, (g) => [g.fn('f', (x) => 12 / x, { from: 0.92, to: 6.6 })])], 240, `左は y＝2x、右は y＝12÷x のグラフ。x が ${s} から ${s + 1} まで増えたときの、y の変わり方`, isScaleNum);
  },
  say: ({ s }) => `$x$ が $${s}$ から $${s + 1}$ まで増えると\n$y=2x$ は $#c{+2}$、$y=[12/x]$ は $#c{${DS(near(12 / (s + 1) - 12 / s))}}$`,
  hint: '出発点を右へ動かして、緑の矢印の長さをくらべよう。いつも同じなのは、どちらかな',
};

/* ---- 順に動く図 ---- */

/** 傾きを変えて、直線を回す */
const turns: Scene[] = [3, 1, 0.5, -0.5, -1, -3].map((a) => {
  const g = new Plane({ x: [-5, 5], y: [-3.6, 3.6], sx: 1, sy: 1, nx: 2, ny: 2, h: 250 });
  const q = nMx(Q(a * 2, 2)),
    d = Math.abs(a) < 1 ? 2 : 1;
  return g.scene(
    [...g.line('f', a, 0), ...g.stair('s', [0, 0], d, a * d, { tx: `+${d}`, ty: DS(a * d) }), txt('n', [-4.8, a > 0 ? 2.8 : -2.8], `a=#c{${q}}`, { bold: true, size: 17, anchor: 'l', box: true })],
    `傾き ${alt(q)} の直線。${a > 0 ? '右上がり' : '右下がり'}`,
  );
});
/** かき方：切片 → 右へ・上へ → 点 → 直線 */
const drawing: Scene[] = (() => {
  const l = lin(Q(2, 3), 1),
    P: P2[] = [[0, 1], [3, 3], [6, 5]];
  const g = fitPlane([...P, [-2, 0]], { h: 236, least: 10, leastY: 8 });
  const d = (i: number): El => dotp(`p${i}`, P[i], { pen: i ? 'a' : 'd', r: 5.6 });
  const st = (i: number, k: 1 | 2): El[] => g.stair(`s${i}`, P[i], 3, 2, { tx: '+3', ty: '+2' }).filter((e) => k === 2 || !e.id.includes('-y'));
  const name = txt('n', [g.x1 - 0.3, g.y0 + 0.8], `y=${linPen(l)}`, { pen: 'a', bold: true, size: 16, anchor: 'r', box: true });
  return [
    g.scene([name, d(0)], 'y 軸の 1 に点を打つ'),
    g.scene([name, d(0), ...st(0, 1)], 'そこから右へ 3'),
    g.scene([name, d(0), ...st(0, 2), d(1)], '上へ 2 進んで、点を打つ'),
    g.scene([name, d(0), ...st(0, 2), d(1), ...st(1, 2), d(2)], '同じように、もう1回進む'),
    g.scene([name, ...g.line('f', 2 / 3, 1), d(0), d(1), d(2)], '3つの点を通る直線をひく'),
  ];
})();
/** 表・式・グラフの、同じ a と b */
const three: Scene[] = (() => {
  const F = new FuncFig({ xs: [-1, 0, 1, 2, 3], ys: (x) => qadd(qmul(Q(2), x), Q(1)), top: HOP, bottom: HOP, h: 264 });
  const line = F.g.line('f', 2, 1),
    s = F.g.stair('s', [0, 1], 1, 2, {});
  return [
    F.scene({ on: line, eq: 'y=2x+1', alt: 'y＝2x＋1 の表と式とグラフ' }),
    F.scene({ on: line, pick: { 1: 'd' }, drops: [1], eq: 'y=2x#d{+1}', alt: '表の x＝0 の列、式の ＋1、グラフが y 軸と交わる点は、どれも切片の 1' }),
    F.scene({ on: [...line, ...s], hops: [...hopsAll('x', 5, '+1'), ...hopsAll('y', 5, '+2')], eq: 'y=#c{2}x+1', alt: '表の増え方、式の 2、グラフの階段の高さは、どれも傾きの 2' }),
    F.scene({ on: [...line, ...s], hops: [...hopsAll('x', 5, '+1'), ...hopsAll('y', 5, '+2')], pick: { 1: 'd' }, eq: 'y=#c{2}x#d{+1}', alt: '表・式・グラフのどれにも、傾き 2 と切片 1 が出ている' }),
  ];
})();

const INC = lin(3, -2);
export const points: Point[] = [
  {
    title: '一次関数とは',
    text: '$y$ が $x$ の一次式で表されるとき、$y$ は $x$ の**一次関数**であるという。式の形は $y=ax+b$。\n「はじめの量 $#d{b}$」に「$1$ あたりの量 $#c{a}$」が $x$ 個分つみ重なる、と見るとよい。',
    play: [0, 1, 2, 3].map((k) => towersFig(lin(2, 3), k)),
    lines: [ctr('y=2x+3'), ctr('#b{x=4}" のとき　"y=2×#b{4}+3=#c{11}'), ctr('#c{y=11}" のとき　"#c{11}=2x+3"　だから　"#b{x=4}')],
    warn: '$y=4x$ のような**比例**も、$b=0$ の一次関数。いっぽう、反比例 $y=[6/x]$ や、$y=x^2$ は一次関数ではない。',
    ex: vals('isl', ['4-3x']),
  },
  {
    title: '変化の割合は、いつも a',
    text: '$x$ の増加量に対する $y$ の増加量の割合を、**変化の割合**という。一次関数 $y=ax+b$ では、どこで計算しても $a$ になる。',
    lines: [ctr('"変化の割合"=[#c{(yの増加量)}/#b{(xの増加量)}]=a')],
    lab: rateLab,
    warn: '$y$ の差だけを見て決めないこと。$x$ が $3$ 増えて $y$ が $6$ 増えたのなら、変化の割合は $6$ ではなく $2$。',
    ex: vals('rate', ['2x+3', 1, 4], ['r']),
  },
  {
    title: 'yの増加量を求める',
    text: '$x$ が $1$ 増えるごとに $y$ は $a$ 増える。だから、$x$ が $4$ 増えれば、$y$ は $a$ の $4$ 倍だけ増える。',
    lines: [ctr('(yの増加量)=#c{a}×#b{(xの増加量)}'), ctr('#b{(xの増加量)}=(yの増加量)÷#c{a}')],
    play: [1, 2, 3, 4].map((k) => stairsFig(INC, { n: 4, show: k, alt: `y＝3x−2 の直線。右へ 1、上へ 3 の階段が ${k} 段` })),
    warn: '$y=3x-2$ で $x$ の増加量が $4$ のとき、$y$ の増加量は $3×4=12$。$x=4$ を式に入れた $3×4-2=10$ は、「$x=4$ のときの $y$ の**値**」で、別のもの。',
    ex: vals('inc', ['3x-2', 4]),
  },
  {
    title: '傾きと切片',
    text: '$y=ax+b$ のグラフは直線。$a$ を**傾き**、$b$ を**切片**という。\n$b$ は、$y$ 軸と交わる所の高さ。$y=ax$ のグラフを、$y$ 軸の方向に $b$ だけ**平行移動**した直線になる。',
    lab: abLab,
    warn: '平行移動は、横ではなく**上下**。$x$ 軸と交わる所の数は、切片ではない。',
    ex: vals('cmp', ['2x', '2x+3']),
  },
  {
    title: 'aの符号と大きさ',
    text: '$a>0$ なら**右上がり**（$x$ が増えると $y$ も増える）。$a<0$ なら**右下がり**（$x$ が増えると $y$ は減る）。\n$a$ の**絶対値**（符号をとった大きさ）が大きいほど、**急**になる。',
    play: turns,
    warn: '目もりの無いグラフでも、向きで $a$ の符号、$y$ 軸のどこを通るかで $b$ の符号が分かる。この2つを、取りちがえないように。',
    ex: vals('sign', [''], ['d', 'p', 's']),
  },
  {
    title: 'グラフのかき方',
    text: '① 切片の点を、$y$ 軸の上に打つ。\n② 傾きの**分母だけ右へ、分子だけ上（負なら下）へ**進んで、点を打つ。\n③ 点を通る直線を、はしまでひく。\n切片が分数のときは、$x$ も $y$ も整数になる点を2つさがす。',
    play: drawing,
    warn: '傾き $[2/3]$ は、右へ $3$、上へ $2$。右へ $2$、上へ $3$ とすると、傾き $[3/2]$ の直線になってしまう。',
    ex: vals('graph', ['-[2/3]x+1']),
  },
  {
    title: '変域とグラフ',
    text: '$x$ の変域に入る部分だけを、グラフから切り取る。**両はしの** $y$ を求めて、小さいほうから書く。\n$x≧3$ のように片側だけのときは、端の点から、$y$ がどちらへ動くかを見る。',
    lab: rangeLab,
    warn: '$a<0$ のときは、大小が入れかわる。$y=-2x+1$ で $x≧3$ なら $y≦-5$。≦ と ＜（ふくむ・ふくまない）も、端の点といっしょに動かす。',
    ex: vals('rng', ['-2x+3', -1, 3], ['e', 'l']),
  },
  {
    title: '反比例は、一定ではない',
    text: '一次関数でない関数では、変化の割合が**場所によって変わる**。反比例は、同じだけ $x$ が増えても、$y$ の変わり方がだんだん小さくなる。',
    lab: invLab,
    warn: '「変化の割合はいつも $a$」と言えるのは、一次関数だけ。反比例では、区間ごとに計算しよう。',
    ex: vals('rate', ['[12/x]', 2, 6], ['r']),
  },
  {
    title: '表・式・グラフは、同じもの',
    text: '同じ $a$ と $b$ が、3つの場所に出てくる。\n$#d{b}$ … 表の $x=0$ の列、式の数の項、グラフが $y$ 軸と交わる高さ。\n$#c{a}$ … 表の増え方、式の $x$ の係数、グラフの傾き。',
    play: three,
    lines: [ctr('#c{a}=[#c{(yの増加量)}/#b{(xの増加量)}]')],
    warn: '$x$ が $1$ ずつ増えていない表では、$y$ の差を、そのまま $a$ にしないこと。',
    ex: vals('tbl', ['-3,-1,0,2,5', -1, 1, 2, 7]),
  },
];
