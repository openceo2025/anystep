/* まとめ。この単元の要点を9つ。うち4つは、つまみや指で動かして確かめる図。
 *   図の色は、本文と同じ：x のもの＝だいだい、y のもの＝緑、比例定数（長方形の広さ）＝紫、曲線＝青。 */
import { Q, qdiv } from '../../core/rational.ts';
import { at, boxAt, paper, table } from '../../figure/chart.ts';
import { FuncFig, RangeFig, hop } from '../../figure/funcfig.ts';
import { Plane } from '../../figure/graph.ts';
import { ptTag } from '../../figure/planefit.ts';
import { dotp, seg, txt, type El, type P2, type Scene } from '../../figure/scene.ts';
import { ctr, eq } from '../../kit/line.ts';
import type { Lab, Point } from '../../kit/theme.ts';
import { vals } from '../../kit/vals.ts';
import { nMx } from '../../math/num.ts';
import { alt, altInv, Boxes, inv, invMx, invPen, pair, rectOn, slash, tiles } from './core.ts';

const J = (v: number): string => String(v).replace('-', '−');
/** つまみの数を、記法にする（0.5 きざみなど） */
const D = (v: number): string => nMx(v, true);

/* ---- 長方形：a とよこを動かす ---- */

const RL = 46,
  RB = 158,
  KX = 20,
  KY = 5.4;
const rectLab: Lab = {
  params: [
    { id: 'a', name: '比例定数 $a$', min: 6, max: 24, step: 6, init: 12 },
    { id: 'x', name: 'よこ $x$', min: 1, max: 12, step: 1, init: 3 },
  ],
  scene: ({ a, x }) => {
    const y = a / x,
      w = x * KX,
      h = y * KY,
      ys = slash(nMx(Q(a, x)));
    const els: El[] = [
      seg('ax', at(RL, RB), at(318, RB), { pen: 'g', w: 1.4, enter: 'none' }),
      seg('ay', at(RL, RB), at(RL, 12), { pen: 'g', w: 1.4, enter: 'none' }),
      boxAt('r', RL, RB - h, w, h, { pen: 'd', fill: 0.24, w: 2 }),
      ...(Number.isInteger(y) && a > 1 ? [tiles('t', RL, RB - h, w, h, x, y)] : []),
      txt('X', at(RL + w / 2, RB + 15), String(x), { pen: 'b', bold: true, size: 17 }),
      txt('Y', at(RL - 8, RB - h / 2), ys, { pen: 'c', bold: true, size: 17, anchor: 'r' }),
      dotp('c', at(RL + w, RB - h), { pen: 'e', r: 8, hot: true }),
    ];
    return paper(els, 184, `よこ ${x}、たて ${alt(nMx(Q(a, x)))} の長方形。広さは ${a}`);
  },
  say: ({ a, x }) => `$#b{x}×#c{y}=#b{${x}}×#c{${nMx(Q(a, x))}}=#d{${a}}$\nよこを変えても、広さ $#d{${a}}$ は**変わらない**`,
  drag: [{ id: 'c', move: (p) => ({ x: (p[0] - RL) / KX }) }],
  hint: '赤い点を左右に動かしてみよう。よこを2倍にすると、たてはどうなるかな',
};

/* ---- 何倍になるか・負の数の表 ---- */

const T1 = new Boxes({ xs: [1, 2, 3, 6].map((x) => Q(x)), ys: [12, 6, 4, 2].map((y) => Q(y)), hops: 2, tall: true, prod: true });
const halves: Scene[] = [
  T1.scene({ y: 'all', alt: 'y＝12÷x の表と、4つの長方形' }),
  T1.scene({ y: 'all', hops: [hop('x', 0, 1, '×2'), hop('y', 0, 1, '×[1/2]')], alt: 'x が2倍になると、y は半分' }),
  T1.scene({ y: 'all', hops: [hop('x', 0, 1, '×2'), hop('y', 0, 1, '×[1/2]'), hop('x', 0, 2, '×3', { lift: 2 }), hop('y', 0, 2, '×[1/3]', { lift: 2 })], alt: 'x が3倍になると、y は3分の1' }),
  T1.scene({ y: 'all', prod: [0, 1, 2, 3], alt: 'x×y は、どの列も 12' }),
];
const negTable: Scene = new FuncFig({ xs: [-3, -2, -1, 0, 1, 2, 3], ys: (x) => (x.n ? qdiv(Q(6), x) : null), plane: false, top: 4, bottom: 4 }).scene({ y: 'all', pick: { 3: 'e' }, alt: 'y＝6÷x の表。x＝0 の列だけ、値がなくて × になっている' });

/* ---- グラフのかき方：点 → 細かい点 → 2つの曲線 ---- */

const drawing: Scene[] = (() => {
  const g = new Plane({ x: [-7, 7], y: [-7, 7], sx: 1, sy: 1, nx: 4, ny: 4, h: 252 }),
    xs = [1, 2, 3, 6],
    big = [...xs, ...xs.map((x) => -x)].map((x) => dotp(`p${x}`, [x, 6 / x], { pen: 'a', r: 5.4 })),
    small = [1.25, 1.5, 1.75, 2.5, 3.6, 4.2, 4.8, 5.4].flatMap((x) => [x, -x]).map((x) => dotp(`q${Math.round(x * 100)}`, [x, 6 / x], { pen: 'a', r: 2.8 })),
    c = g.hyper('f', 6);
  return [
    g.scene(big, '表の点を8つとる'),
    g.scene([...big, ...small], '間の点もとると、曲がってならぶ'),
    g.scene([...big, c[0]], '右上の点を、なめらかな曲線でつなぐ'),
    g.scene([...big, ...c], '左下の点も、なめらかな曲線でつなぐ'),
  ];
})();

/* ---- グラフ：a と点を動かす ---- */

/* はしを 9.8 にして、−10 の目もりを出さない（軸に近い曲線が、はしの数に重なるため） */
const pg = new Plane({ x: [-9.8, 9.8], y: [-9.8, 9.8], sx: 1, sy: 1, nx: 5, ny: 5, h: 256 });
/** 点が図の外に出ないように、x をなおす */
const inX = (a: number, x: number): number => {
  const m = Math.ceil(Math.abs(a) / 9.6 / 0.5) * 0.5,
    s = x < 0 ? -1 : 1;
  return s * Math.min(9.5, Math.max(Math.abs(x), m, 0.5));
};
const graphLab: Lab = {
  params: [
    { id: 'a', name: '比例定数 $a$', min: -24, max: 24, step: 2, init: 12, fmt: J },
    { id: 'x', name: '点の $x$ 座標', min: -9, max: 9, step: 0.5, init: 4, fmt: J },
  ],
  scene: ({ a, x: x0 }) => {
    if (!a) return pg.scene([dotp('P', [x0, 0], { pen: 'g', r: 8 })], 'a が 0 のとき、y はいつも 0');
    const x = inX(a, x0),
      p: P2 = [x, a / x],
      c = pg.hyper('f', a);
    return pg.scene([...rectOn(pg, 'r', p), ...c, dotp('P', p, { pen: 'e', r: 8, hot: true })], `${altInv(inv(a))} のグラフ。点と原点でつくる長方形の広さは ${Math.abs(a)}`);
  },
  say: ({ a, x: x0 }) => {
    if (!a) return '$a=0$ だと、$y$ はいつも $0$。これは反比例とはいわない';
    const x = inX(a, x0);
    return `$y=${invPen(inv(a))}$ … **${a > 0 ? '右上と左下' : '左上と右下'}**\n$x=${D(x)}$ のとき $y${Number.isInteger((a / x) * 100) ? '=' : '≒'}${D(Math.round((a / x) * 100) / 100)}$。長方形の広さは、いつも $#d{${Math.abs(a)}}$`;
  },
  drag: [{ id: 'P', move: (p) => ({ x: p[0] }) }],
  hint: '$a$ を負の数にすると、曲線は反対がわへ動く。赤い点を動かしても、長方形の広さは変わらない',
};

/* ---- 式を求める：点を動かすと、式が決まる ---- */

const findLab: Lab = {
  params: [
    { id: 'x', name: '点の $x$ 座標', min: 1, max: 8, step: 1, init: 3 },
    { id: 'y', name: '点の $y$ 座標', min: -8, max: 8, step: 1, init: 4, fmt: J },
  ],
  scene: ({ x, y }) => {
    const p: P2 = [x, y],
      P = dotp('P', p, { pen: 'e', r: 8, hot: true });
    if (!y) return pg.scene([P], `点 (${x}, 0) は x 軸の上`);
    const c = pg.hyper('f', x * y);
    return pg.scene([...rectOn(pg, 'r', p), ...c, P, ptTag(pg, 'Pn', p, pair(nMx(x), nMx(y)), { avoid: [...c, P], pen: 'e', bold: true, size: 15, box: true })], `点 (${x}, ${J(y)}) を通る双曲線 ${altInv(inv(x * y))}`);
  },
  say: ({ x, y }) => (y ? `$#d{a}=#b{x}×#c{y}=${x}×${y < 0 ? `(${y})` : y}=#d{${x * y}}$\nだから、$y=${invPen(inv(x * y))}$` : '$y=0$ の点は $x$ 軸の上。反比例のグラフは、ここを通らない'),
  drag: [{ id: 'P', move: (p) => ({ x: p[0], y: p[1] }) }],
  hint: '赤い点を動かしてみよう。通る点が**1つ**決まると、式も**1つ**に決まる',
};

/* ---- 変域：帯の端と、a を動かす ---- */

const rangeLab: Lab = {
  params: [
    { id: 'l', name: '左の端', min: 1, max: 4, step: 1, init: 2 },
    { id: 'r', name: '右の端', min: 5, max: 9, step: 1, init: 6 },
    { id: 'a', name: '比例定数 $a$', min: -12, max: 12, step: 6, init: 12, fmt: J },
  ],
  scene: ({ l, r, a }) => {
    const up = a < 0,
      g = new Plane({ x: [-1, 10], y: up ? [-13, 2] : [-2, 13], sx: 1, sy: 1, nx: 2, ny: 4, h: 250 });
    if (!a) return g.scene([], 'a が 0 のとき、y はいつも 0');
    const N = (x: number): string => nMx(Q(a, x));
    return g.scene([...g.hyper('f', a, { o: 0.35 }), ...new RangeFig(g, { f: (x) => a / x, x: [l, r], yt: [N(l), N(r)] }).at(4)], `${altInv(inv(a))} で、x が ${l} から ${r} までのときの y の範囲`);
  },
  say: ({ l, r, a }) => {
    if (!a) return '$a=0$ だと、$y$ はいつも $0$。反比例ではない';
    const [p, q] = a > 0 ? [r, l] : [l, r];
    return `$y=${invMx(inv(a))}$ で $#b{${l}}≦x≦#b{${r}}$ のとき、$#c{${nMx(Q(a, p))}}≦y≦#c{${nMx(Q(a, q))}}$\n${a > 0 ? '右へ行くほど下がる：**左**の端で、$y$ がいちばん大きい' : '右へ行くほど上がる：**右**の端で、$y$ がいちばん大きい'}`;
  },
  drag: [
    { id: 'rg-x0', move: (p) => ({ l: p[0] }) },
    { id: 'rg-x1', move: (p) => ({ r: p[0] }) },
  ],
  hint: 'だいだいの帯の端を動かしてみよう。$a$ の符号を変えると、いちばん大きい端が入れかわる',
};

/* ---- 比例と反比例の見くらべ ---- */

const compareFig: Scene = (() => {
  const T = table(
    'c',
    [
      ['', { v: '比例', pen: 'a', bold: true }, { v: '反比例', pen: 'a', bold: true }],
      ['式', 'y=#d{a}x', 'y=[#d{a}/x]'],
      ['一定', { v: 'y÷x=#d{a}', fill: 'd' }, { v: 'x×y=#d{a}', fill: 'd' }],
      ['"x が2倍"', '"y も2倍"', '"y は"[1/2]"倍"'],
      ['"x＝0"', '"y＝0"', '値がない'],
      ['グラフ', '"原点を通る直線"', '双曲線'],
      ['a>0', '"右上がり"', '右上と左下'],
      ['a<0', '"右下がり"', '左上と右下'],
    ],
    { head: 'both', rowH: 34, cols: [0.72, 1.1, 1.1], size: 14 },
  );
  return paper(T.els, T.h, '比例と反比例の見くらべ表。比例は y÷x が一定、反比例は x×y が一定');
})();
/* ---- 増えるか、減るか：左の曲線の中、右の曲線の中で、点を右へ動かす ---- */

const falling: Scene[] = [-6, -4, -2, 2, 4, 6].map((x) => {
  const g = new Plane({ x: [-8, 8], y: [-8, 8], sx: 1, sy: 1, nx: 4, ny: 4, h: 230 }),
    c = g.hyper('f', 12).map((e) => ({ ...e, o: (x > 0) === (e.id === 'f-p') ? 1 : 0.3 })),
    p = dotp(x > 0 ? 'Q' : 'P', [x, 12 / x], { pen: 'e', r: 7 });
  return g.scene([...g.guide('gd', [x, 12 / x], { x: '', y: '', px: 'b', py: 'c' }), ...c, p, txt(x > 0 ? 'Qn' : 'Pn', [x, 12 / x], pair(nMx(x), nMx(12 / x)), { dx: Math.sign(x) * (Math.abs(x) > 5 ? 6 : 28), dy: Math.sign(x) * (Math.abs(x) > 5 ? -21 : -15), pen: 'e', bold: true, size: 15 })], `${x > 0 ? '右' : '左'}の曲線の上の点。x が ${J(x)} のとき y は ${J(12 / x)}`);
});

export const points: Point[] = [
  {
    title: '反比例と、比例定数',
    text: '$y$ が $x$ の関数で、$y=[a/x]$ の形に表されるとき、$y$ は $x$ に**反比例する**という。決まった数 $#d{a}$ が**比例定数**。\n$x×y$ が、いつも $a$ になる。',
    lines: [eq('y', '[#d{a}/x]'), eq('#b{x}×#c{y}', '#d{a}')],
    lab: rectLab,
    warn: '比例定数は、比例なら $y÷x$、反比例なら $x×y$。まぜないようにしよう。',
    ex: vals('ctx', [12], ['rect']),
  },
  {
    title: 'xが2倍なら、yは半分',
    text: '$x$ が2倍、3倍になると、$y$ は $[1/2]$ 倍、$[1/3]$ 倍になる。\n$x$ が大きくなった分だけ $y$ が小さくなって、**積が変わらない**。',
    play: halves,
    warn: '「減っていけば反比例」ではない。$y=10-x$ も減っていくけれど、$x×y$ が同じにならないので、反比例ではない。となりの $y$ との**差**も、一定ではないよ。',
    ex: vals('chg', [12, 3], ['t']),
  },
  {
    title: '負の数と、x＝0',
    text: '$x$ も比例定数も、**負の数**でよい。\n$x=0$ のときは、$0$ でわることになるので、$y$ の**値がない**。表には × と書く。',
    fig: negTable,
    lines: [ctr('#d{6}÷#b{0}" … 計算できない"')],
    warn: '$x=0$ のとき $y=0$、と書かないこと。それは比例のときの話。',
    ex: vals('tbl', [2, 6, '-3,-2,0,3,4']),
  },
  {
    title: 'グラフのかき方',
    text: '① 表をつくって、点をとる。\n② **なめらかな曲線**でつなぐ。$x>0$ と $x<0$ で、**2つ**の曲線になる。\n③ 軸には近づくけれど、ぶつけない。',
    play: drawing,
    warn: '点を直線で結んで、カクカクの折れ線にしない。片方だけで終わらない。2つの曲線をつなげない。',
    ex: vals('graph', [6]),
  },
  {
    title: '双曲線',
    text: '反比例のグラフの、2つの曲線を**双曲線**という。\n$a>0$ なら**右上と左下**、$a<0$ なら**左上と右下**。$a$ の絶対値が大きいほど、原点からはなれる。',
    lab: graphLab,
    warn: '$y$ は、同じ数ずつ変わるのではない。$x$ が $0$ に近い所では大きく変わり、遠い所では少ししか変わらない。',
    ex: vals('match', ['12,4,-8'], ['f']),
  },
  {
    title: '増えるか、減るか',
    text: '$x>0$ と $x<0$ を、**別々に**考える。\n$a>0$ なら、どちらの曲線でも、$x$ が増えると $y$ は**減る**。$a<0$ なら、どちらでも**増える**。',
    lines: [ctr('y=[12/x]" … 減る　　"y=-[12/x]" … 増える"')],
    play: falling,
    warn: '「$x$ が増えると、いつも $y$ は減る」はまちがい。$y=[12/x]$ でも、$x$ が $-1$ から $1$ になると、$y$ は $-12$ から $12$ にとぶ。',
    ex: vals('dir', [-6], ['p']),
  },
  {
    title: '反比例の式を求める',
    text: '① $y=[a/x]$ とおく。\n② 分かっている $x$ と $y$ の値を入れる。\n③ $a=x×y$ を計算して、式に書く。\nグラフから求めるときは、**方眼の交点**を通る点を読む。',
    lines: [ctr('"例："x=#b{-3}" のとき "y=#c{8}'), eq('#d{a}', '(#b{-3})×#c{8}=#d{-24}'), eq('y', '-[#d{24}/x]')],
    lab: findLab,
    warn: '$y=ax$ とおいて、$a=y÷x$ としてしまうまちがいが多い。問題の文が「比例」か「反比例」かを、はじめに見よう。',
    ex: vals('pair', [-3, 8, 4], ['x']),
  },
  {
    title: 'xの変域とyの変域',
    text: '変域の**両はし**の $y$ を求めて、小さい数から書く。\n$a>0$ のときは、$x$ と $y$ で大小の順が**入れかわる**。',
    lab: rangeLab,
    warn: '$y=[12/x]$ で $2≦x≦6$ なら、$2≦y≦6$。$6≦y≦2$ とは書かない。',
    ex: vals('rng', [12, 2, 6], ['e', 'e']),
  },
  {
    title: '比例と反比例の見くらべ',
    text: '表では **$y÷x$ か $x×y$ か**、式では **$x$ の場所**、グラフでは**直線か双曲線か**で見分ける。',
    fig: compareFig,
    warn: '増えるか減るかだけで見分けない。比例定数が負の数なら、比例でも減り、反比例でも増える。',
    ex: vals('judge', ['1,2,3,4', '24,12,8,6']),
  },
];
