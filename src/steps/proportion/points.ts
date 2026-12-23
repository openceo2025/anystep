/* まとめ。この単元の要点を9つ。うち5つは、つまみや指で動かして確かめる図。
 *   図の色は、本文と同じ：x のもの＝だいだい、y のもの＝緑、比例定数＝紫、直線＝青。 */
import { Q, qmul, type Rat } from '../../core/rational.ts';
import { FuncFig, HOP, RangeFig, hop } from '../../figure/funcfig.ts';
import { Plane } from '../../figure/graph.ts';
import { axis, lineFrame } from '../../figure/numline.ts';
import { dotp, seg, txt, type El, type P2, type Scene } from '../../figure/scene.ts';
import { ctr, eq } from '../../kit/line.ts';
import type { Lab, Point } from '../../kit/theme.ts';
import { vals } from '../../kit/vals.ts';
import { nMx, sMx } from '../../math/num.ts';
import { alt, altPro, pair, pro, proMx, proPen, spotAt, Towers } from './core.ts';
import { FNS, mapFig } from './mean.ts';

/** つまみの数（0.5 きざみなど）を、記法にする */
const D = (v: number): string => nMx(v, true);
const half = (v: number): Rat => Q(Math.round(v * 2), 2);

/* ---- 比例：a と「何倍」を動かす ---- */

const towerLab: Lab = {
  params: [
    { id: 'a', name: '比例定数 $a$', min: 1, max: 6, step: 1, init: 3 },
    { id: 'k', name: '$x$ を何倍', min: 2, max: 5, step: 1, init: 3 },
  ],
  scene: ({ a, k }) => {
    const xs = [1, 2, 3, 4, 5].map((x) => Q(x)),
      T = new Towers({ xs, ys: xs.map((x) => qmul(Q(a), x)), unit: a });
    return T.scene({ y: 'all', pick: { 0: 'b', [k - 1]: 'b' }, hops: [hop('x', 0, k - 1, `×${k}`, k > 2 ? { lift: 2 } : {}), hop('y', 0, k - 1, `×${k}`, k > 2 ? { lift: 2 } : {})], alt: `y＝${a === 1 ? '' : a}x の表。x が ${k}倍になると、y も ${k}倍` });
  },
  say: ({ a, k }) => `$y=${proPen(pro(a))}$ で、$x$ が $1$ から $${k}$ へ $${k}$ 倍になると、$y$ も $${a}$ から $${a * k}$ へ $${k}$ 倍`,
  hint: '比例定数を変えると、ブロック1つの大きさが変わる。でも、「何倍か」は、いつも $x$ と $y$ で同じ',
};

/* ---- 座標：点を指で動かす ---- */

const pg = new Plane({ x: [-6, 6], y: [-4.3, 4.3], sx: 1, sy: 1, nx: 2, ny: 2, h: 252 });
const spotsOf = (p: P2): { dx: number; dy: number; anchor: 'c' | 'l' | 'r' }[] => {
  const h = p[0] < 0 ? -1 : 1,
    v = p[1] < 0 ? 1 : -1;
  return [[h, v], [-h, v], [h, -v], [-h, -v]].map(([a, b]) => ({ dx: a * 9, dy: b * 13, anchor: a > 0 ? ('l' as const) : ('r' as const) }));
};
const coordLab: Lab = {
  params: [
    { id: 'x', name: '$x$ 座標', min: -5, max: 5, step: 1, init: 3, fmt: (v) => String(v).replace('-', '−') },
    { id: 'y', name: '$y$ 座標', min: -4, max: 4, step: 1, init: 2, fmt: (v) => String(v).replace('-', '−') },
  ],
  scene: ({ x, y }) => {
    const mir: [string, P2, 'a' | 'd' | 'g'][] = [['X', [x, -y], 'a'], ['Y', [-x, y], 'd'], ['O', [-x, -y], 'g']];
    const way: El[] = [...(x ? [seg('ax', [0, 0], [x, 0], { pen: 'b', w: 3, ends: '>' })] : []), ...(y ? [seg('ay', [x, 0], [x, y], { pen: 'c', w: 3, ends: '>' })] : [])];
    const v = pair(nMx(x), nMx(y));
    return pg.scene([...mir.map(([id, p, pen]) => dotp(id, p, { pen, r: 5, o: 0.75 })), ...way, dotp('P', [x, y], { pen: 'e', r: 8, hot: true }), txt('P-n', [x, y], v, { ...spotAt(pg, [x, y], v, spotsOf([x, y]), way), size: 15, bold: true, pen: 'e', box: true })], `点 (${alt(nMx(x))}, ${alt(nMx(y))}) と、軸・原点について対称な点`);
  },
  say: ({ x, y }) => `赤い点は $${pair(`#b{${nMx(x)}}`, `#c{${nMx(y)}}`)}$\n$x$ 軸について対称 … $${pair(`#a{${nMx(x)}}`, `#a{${nMx(-y)}}`)}$\n$y$ 軸について対称 … $${pair(`#d{${nMx(-x)}}`, `#d{${nMx(y)}}`)}$\n原点について対称 … $${pair(nMx(-x), nMx(-y))}$`,
  drag: [{ id: 'P', move: (p) => ({ x: p[0], y: p[1] }) }],
  hint: '赤い点を、指で動かしてみよう。どちらの符号が変わるかな',
};

/* ---- グラフ：a を動かすと、表と直線が変わる ---- */

const aFig = (a: number): FuncFig => new FuncFig({ xs: [-2, -1, 0, 1, 2], ys: (x) => qmul(half(a), x), plane: { x: [-6, 6], y: [-3.6, 3.6], sx: 1, sy: 1, nx: 2, ny: 2 }, align: false, rowH: 24, bottom: HOP, dec: true, h: 264 });
const aLab: Lab = {
  params: [{ id: 'a', name: '比例定数 $a$', min: -3, max: 3, step: 0.5, init: 1.5, fmt: (v) => String(v).replace('-', '−') }],
  scene: ({ a }) => {
    const F = aFig(a),
      g = F.g;
    return F.scene({ dots: [2, 3], pick: { 3: 'e' }, hops: [hop('y', 2, 3, sMx(half(a), true))], on: [...g.line('f', a, 0), ...(a ? g.stair('s', [0, 0], 1, a, { py: 'c' }) : [])], alt: a ? `${altPro(pro(half(a), true))} の表とグラフ。原点を通り、右へ 1 進むと ${alt(sMx(half(a), true))}` : 'y＝0。x 軸と重なる' });
  },
  say: ({ a }) => (a ? `$y=${proPen(pro(half(a), true))}$\n原点を通り、右へ $1$ 進むと${a > 0 ? '上' : '下'}へ $${D(Math.abs(a))}$。**${a > 0 ? '右上がり' : '右下がり'}**` : '$a=0$ だと、$y$ はいつも $0$。これは比例とはいわない'),
  drag: [{ id: 'fp-3', move: (p, v) => ({ a: aFig(v.a).inv(p)[1] }) }],
  hint: '赤い点を上下に動かしてみよう。$a$ が負の数になると、向きが変わる。原点だけは、いつも通る',
};

/* ---- 式を求める：点を動かすと、式が決まる ---- */

const findLab: Lab = {
  params: [
    { id: 'x', name: '点の $x$ 座標', min: 1, max: 5, step: 1, init: 2 },
    { id: 'y', name: '点の $y$ 座標', min: -4, max: 4, step: 1, init: 3, fmt: (v) => String(v).replace('-', '−') },
  ],
  scene: ({ x, y }) => {
    const l = pro(Q(y, x)),
      v = pair(nMx(x), nMx(y)),
      line = pg.line('f', y / x, 0, y ? {} : { pen: 'g', o: 0.5 });
    return pg.scene([...line, ...pg.guide('g', [x, y], { x: '', y: '', px: 'b', py: 'c' }), dotp('O', [0, 0], { pen: 'k', r: 4.5 }), dotp('P', [x, y], { pen: 'e', r: 8, hot: true }), txt('P-n', [x, y], v, { ...spotAt(pg, [x, y], v, spotsOf([x, y]), line), size: 15, bold: true, pen: 'e', box: true })], y ? `原点と点 (${x}, ${alt(nMx(y))}) を通る直線 ${altPro(l)}` : `点 (${x}, 0) は x 軸の上`);
  },
  say: ({ x, y }) => (y ? `$#d{a}=#c{y}÷#b{x}=${nMx(y)}÷${x}=#d{${nMx(Q(y, x))}}$\nだから、$y=${proPen(pro(Q(y, x)))}$` : '$y=0$ だと、$a=0$ になってしまう。比例のグラフにはならない'),
  drag: [{ id: 'P', move: (p) => ({ x: p[0], y: p[1] }) }],
  hint: '赤い点を動かしてみよう。原点と、あと1つの点で、直線も式も**1つに決まる**',
};

/* ---- 変域：帯の端と、a を動かす ---- */

const rangeLab: Lab = {
  params: [
    { id: 'l', name: '左の端', min: -4, max: 0, step: 1, init: -2, fmt: (v) => String(v).replace('-', '−') },
    { id: 'r', name: '右の端', min: 1, max: 4, step: 1, init: 3 },
    { id: 'a', name: '比例定数 $a$', min: -2, max: 2, step: 1, init: -2, fmt: (v) => String(v).replace('-', '−') },
  ],
  scene: ({ l, r, a }) => {
    const g = new Plane({ x: [-6, 6], y: [-9, 9], sx: 1, sy: 2, nx: 2, ny: 4, h: 250 }),
      f = (x: number): number => a * x;
    const s = [f(l), f(r)].sort((u, v) => u - v);
    return g.scene([...g.line('f', a, 0, { o: 0.35 }), ...(a ? new RangeFig(g, { f, x: [l, r] }).at(4) : [])], a ? `${altPro(pro(a))} で、x が ${alt(D(l))} から ${r} までのとき、y は ${alt(D(s[0]))} から ${alt(D(s[1]))} まで` : 'a が 0 のとき、y はいつも 0');
  },
  say: ({ l, r, a }) => {
    if (!a) return '$a=0$ だと、$y$ はいつも $0$。比例ではない';
    const p = a * l || 0,
      q = a * r;
    return `$y=${proMx(pro(a))}$ で $#b{${D(l)}}≦x≦#b{${r}}$ のとき、$#c{${D(Math.min(p, q))}}≦y≦#c{${D(Math.max(p, q))}}$\n${a > 0 ? '右上がり：右の端で、$y$ がいちばん大きい' : '右下がり：**左**の端で、$y$ がいちばん大きい'}`;
  },
  drag: [
    { id: 'rg-x0', move: (p) => ({ l: p[0] }) },
    { id: 'rg-x1', move: (p) => ({ r: p[0] }) },
  ],
  hint: 'だいだいの帯の端を動かしてみよう。$a$ の符号を変えると、**いちばん大きい端**が入れかわる',
};

/* ---- 順に動く図・動かない図 ---- */

/** 負の数もふくむ表：右へも左へも、同じだけ変わる */
const negs: Scene[] = (() => {
  const F = new FuncFig({ xs: [-3, -2, -1, 0, 1, 2, 3], ys: (x) => qmul(Q(-2), x), plane: false, top: HOP, bottom: HOP });
  return [
    F.scene({ y: [3, 4, 5, 6], alt: 'y＝−2x の表。x が 0 から 3 まで' }),
    F.scene({ y: [3, 4, 5, 6], hops: [hop('x', 4, 5, '×2'), hop('y', 4, 5, '×2')], alt: 'x が 1 から 2 へ2倍になると、y も2倍' }),
    F.scene({ y: 'all', alt: 'x が負の数の所もうめた' }),
    F.scene({ y: 'all', hops: [hop('x', 2, 1, '×2'), hop('y', 2, 1, '×2')], alt: 'x が −1 から −2 へ2倍になっても、y は2倍' }),
  ];
})();
/** かき方：表の2点 → 直線 */
const drawing: Scene[] = (() => {
  const g = new Plane({ x: [-6, 6], y: [-4.3, 4.3], sx: 1, sy: 1, nx: 2, ny: 2, h: 252 }),
    name = txt('n', [-5.6, 3.4], 'y=#d{[2/3]}x', { pen: 'a', bold: true, size: 16, anchor: 'l', box: true }),
    O = dotp('o', [0, 0], { pen: 'a', r: 5.6 }),
    P = dotp('p', [3, 2], { pen: 'e', r: 6 });
  const st = g.stair('s', [0, 0], 3, 2, { tx: '+3', ty: '+2', py: 'c' });
  return [
    g.scene([name, O], '原点に点を打つ'),
    g.scene([name, O, ...st.filter((e) => !e.id.includes('-y'))], '右へ 3 進む'),
    g.scene([name, O, ...st, P], '上へ 2 進んで、点を打つ'),
    g.scene([name, ...g.line('f', 2 / 3, 0), O, P], '原点と、その点を通る直線をひく'),
  ];
})();
/** ● と ○ */
const marks: Scene = {
  ...lineFrame(-1.4, 9.4, 1.6, 40),
  els: [...axis({ min: -1.4, max: 9.4, major: 1, minor: 1 }), seg('b', [2, 0.75], [7, 0.75], { pen: 'b', w: 6, o: 0.55 }), seg('d0', [2, 0.75], [2, 0], { pen: 'b', dash: true, w: 1.6 }), seg('d1', [7, 0.75], [7, 0], { pen: 'b', dash: true, w: 1.6 }), dotp('p', [2, 0.75], { pen: 'b', r: 7 }), dotp('q', [7, 0.75], { pen: 'b', r: 7, hollow: true }), txt('t0', [2, 0.75], '"2 以上"', { pen: 'b', bold: true, size: 14, dy: -20 }), txt('t1', [7, 0.75], '"7 未満"', { pen: 'b', bold: true, size: 14, dy: -20 })],
  alt: '数直線。2 は黒丸でふくむ。7 は白丸でふくまない。その間に帯',
};
const fn = (v: string): (typeof FNS)[number] => FNS.find((s) => s.v === v)!;

export const points: Point[] = [
  {
    title: '関数とは',
    text: 'いろいろな値をとる文字を**変数**という。$x$ の値を $1$ つ決めると、$y$ の値が**ただ** $1$ **つに決まる**とき、「$y$ は $x$ の**関数**である」という。',
    play: [mapFig(fn('sq'), 0), mapFig(fn('sq'), 3), mapFig(fn('body'), 0), mapFig(fn('body'), 2)],
    warn: '式に表せなくても、比例でなくても、$y$ がただ1つに決まれば関数。「…は…の関数」の順番にも気をつけよう。',
    ex: vals('fun', [], ['body']),
  },
  {
    title: '比例と、比例定数',
    text: '$y$ が $x$ の関数で、$y=ax$ の形に表されるとき、$y$ は $x$ に**比例する**という。決まった数 $#d{a}$ が**比例定数**。\n$x$ が2倍、3倍になると、$y$ も2倍、3倍になる。',
    lines: [eq('y', '#d{a}x'), eq('#d{a}', '#c{y}÷#b{x}')],
    lab: towerLab,
    warn: '増えれば比例、ではない。$y=x+3$ は、$x$ が2倍でも $y$ が2倍にならないので、比例ではない。',
    ex: vals('ctx', [120], ['pen']),
  },
  {
    title: '負の数にひろげる',
    text: '$x$ も、比例定数も、**負の数**でよい。$a<0$ のときは、$x$ が増えると $y$ は**減る**。それでも、$x$ が2倍なら $y$ も2倍。',
    play: negs,
    warn: '「比例なら、$y$ はいつも増える」ではない。負の数×負の数＝正の数にも気をつけよう。',
    ex: vals('tbl', [-4, 12, '-2,0,2,4']),
  },
  {
    title: '座標',
    text: 'よこの数直線が $x$ **軸**、たての数直線が $y$ **軸**。交わる点が**原点 O**。点の場所は （$x$ **座標**, $y$ **座標**） で表す。',
    lab: coordLab,
    warn: '左の数が横、右の数がたて。$(3," "0)$ は $x$ 軸の上、$(0," "3)$ は $y$ 軸の上の点。',
    ex: vals('pt', [-4, 3], ['x']),
  },
  {
    title: '比例のグラフ',
    text: '比例 $y=ax$ のグラフは、**原点を通る直線**。\n$a>0$ なら**右上がり**、$a<0$ なら**右下がり**。右へ $1$ 進むと、たてに $a$ 進む。',
    lab: aLab,
    warn: '右下がりだから反比例、ではない。まっすぐで原点を通っていれば、比例のグラフ。',
    ex: vals('match', ['2,-1,[1/2]']),
  },
  {
    title: 'グラフのかき方',
    text: '**原点**と、**もう1つの点**をとって、直線をひく。\n比例定数が分数のときは、$x$ に**分母の数**を入れると、$y$ が整数になる。',
    play: drawing,
    warn: '$[2/3]$ は、右へ $3$、上へ $2$。右へ $2$、上へ $3$ とすると、$y=[3/2]x$ になってしまう。直線は、点の先までのばそう。',
    ex: vals('graph', ['[2/3]']),
  },
  {
    title: '比例の式を求める',
    text: '① $y=ax$ とおく。\n② 分かっている $x$ と $y$ の値を入れる。\n③ $a$ を求めて、式に書く。\nグラフから求めるときは、**方眼の交点**を通る点を読む。',
    lines: [ctr('"例："x=#b{-4}" のとき "y=#c{12}'), eq('#c{12}', '#d{a}×(#b{-4})'), eq('#d{a}', '#c{12}÷(#b{-4})=#d{-3}'), eq('y', '#d{-3}x')],
    lab: findLab,
    warn: '$a$ は $x÷y$ ではなく、$y÷x$。右下がりのグラフなら、$a$ は負の数になっているかを、たしかめよう。',
    ex: vals('pair', [-4, 12, 6], ['x']),
  },
  {
    title: '変域の表し方',
    text: '変数のとることのできる値の範囲を**変域**という。\n**以上・以下**は、その数を**ふくむ**。≦ と ● で表す。\n**未満・より大きい・より小さい**は、**ふくまない**。＜ と ○ で表す。',
    fig: marks,
    lines: [ctr('#b{2}≦x<#b{7}')],
    warn: '「7 未満」に、7 は入らない。',
    ex: vals('ineq', [-3, 5], ['g', 'l']),
  },
  {
    title: 'xの変域とyの変域',
    text: 'グラフの**両はし**の $y$ を求めて、小さい数から書く。グラフは、変域の中だけをかく。\n場面の問題では、**始まりと終わり**から $x$ の変域を決める。',
    lab: rangeLab,
    warn: '$a<0$ のときは、大小が入れかわる。$y=-2x$ で $-1≦x≦3$ なら、$-6≦y≦2$。$2≦y≦-6$ とは書かない。',
    ex: vals('rng', [-3, -2, 1], ['e', 'l']),
  },
];
