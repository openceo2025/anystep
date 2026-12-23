/* まとめ。この単元の要点を10個。うち5つは、つまみや指で動かして確かめる図。
 *   図の色は、本文と同じ：x のもの＝だいだい、y のもの＝緑、a・グラフ＝青、変化の割合（直線の傾き）＝紫、注意＝赤。 */
import { Q } from '../../core/rational.ts';
import { at, paper } from '../../figure/chart.ts';
import { Board, RangeFig, clearScale, isScaleNum } from '../../figure/funcfig.ts';
import { Plane } from '../../figure/graph.ts';
import { dotp, poly, seg, txt, type El, type P2, type Scene } from '../../figure/scene.ts';
import { ctr } from '../../kit/line.ts';
import type { Lab, Point } from '../../kit/theme.ts';
import { vals } from '../../kit/vals.ts';
import { nMx } from '../../math/num.ts';
import { alt, eq, sq, sqMx } from './core.ts';
import { famTable } from './graph.ts';
import { MoveFig, baseOf, firstQuad } from './movefig.ts';
import { RaceFig } from './race.ts';
import { offCircle } from './steps.ts';

/** つまみの数（0.5 きざみなど）を、記法にする */
const D = (v: number): string => nMx(v, true);

/* ---- 2乗に比例：正方形が大きくなる ---- */

const sqLab: Lab = {
  params: [{ id: 'x', name: '$x$（1辺）', min: 1, max: 6, step: 1, init: 2 }],
  scene: ({ x }) => {
    const B = new Board(firstQuad(6, 36), { x: 188, y: 14, w: 122, h: 164 }),
      u = 21,
      L = 14,
      Y = 158;
    const els: El[] = [];
    for (let i = 0; i < x; i++) for (let j = 0; j < x; j++) els.push(poly(`c${i}-${j}`, [at(L + i * u, Y - j * u), at(L + (i + 1) * u, Y - j * u), at(L + (i + 1) * u, Y - (j + 1) * u), at(L + i * u, Y - (j + 1) * u)], { pen: i + j ? 'a' : 'e', fill: i + j ? 0.14 : 0.3, w: 1.6 }));
    els.push(txt('xl', at(L + (x * u) / 2, Y + 15), `#b{${x}}`, { size: 16, bold: true }));
    els.push(...baseOf(B), ...B.put([B.g.parab('f', 1, { pen: 'a', from: 0, to: 6.2 })]), ...clearScale(B.put([seg('v', [x, 0], [x, x * x], { pen: 'b', dash: true, w: 1.8 }), seg('h', [x, x * x], [0, x * x], { pen: 'c', dash: true, w: 1.8 }), dotp('p', [x, x * x], { pen: 'e', r: 7, hot: true })])));
    return paper(els, 206, `1辺が ${x} の正方形に、1辺が 1 の正方形が ${x * x} こ入る。グラフの点は（${x}, ${x * x}）`, isScaleNum);
  },
  say: ({ x }) => `$x$ が $1$ の $#b{${x}}$ 倍なら、$y$ は $#b{${x}}^2=#c{${x * x}}$ 倍`,
  hint: 'つまみで1辺をのばそう。赤い正方形が、何こ入るかな。グラフは、だんだん急に上がっていく',
};

/* ---- a と開き方 ---- */

const aLab: Lab = {
  params: [{ id: 'a', name: '$a$', min: -3, max: 3, step: 0.5, init: 2 }],
  scene: ({ a }) => {
    const g = new Plane({ x: [-5, 5], y: [-6.4, 6.4], sx: 1, sy: 1, nx: 2, ny: 2, h: 262 });
    return g.scene([g.parab('o', 1, { pen: 'g', dash: true, w: 1.8 }), a ? g.parab('f', a, { pen: 'a', w: 3 }) : seg('f0', [-5, 0], [5, 0], { pen: 'a', w: 3 }), seg('v', [1, 0], [1, a || 0.001], { pen: 'b', dash: true, w: 1.8 }), dotp('p', [1, a], { pen: 'e', r: 7.5, hot: true })], `y＝${a ? alt(sqMx(sq(Q(a * 2, 2), true))) : '0'} のグラフ。灰色の点線は y＝x²`);
  },
  say: ({ a }) => (a ? `$y=${sqMx(sq(Q(a * 2, 2), true))}$：**${a > 0 ? '上' : '下'}**に開く。$y=x^2$ とくらべて、開き方は${Math.abs(a) > 1 ? '**小さい**（細い）' : Math.abs(a) < 1 ? '**大きい**（広い）' : '同じ'}` : '$a=0$ だと、いつも $y=0$。放物線にはならない'),
  drag: [{ id: 'p', move: (p) => ({ a: p[1] }) }],
  hint: '赤い点を上下に動かそう。赤い点の高さが、$a$ の値。灰色の点線は $y=x^2$',
};

/* ---- 変域 ---- */

const rgLab: Lab = {
  params: [
    { id: 'p', name: '左のはし', min: -3, max: 2, step: 1, init: -2 },
    { id: 'w', name: '変域のはば', min: 1, max: 4, step: 1, init: 3 },
  ],
  scene: ({ p, w }) => {
    const q = Math.min(4, p + w),
      f = (x: number): number => x * x;
    const g = new Plane({ x: [-5, 5.4], y: [-2.6, 17.6], sx: 1, sy: 2, nx: 1, ny: 4, h: 270 });
    const R = new RangeFig(g, { f, x: [p, q], xt: [D(p), D(q)], yt: [D(f(p)), D(f(q))], ...(p < 0 && q > 0 ? { turn: { x: 0, t: '0' } } : {}) });
    const [lo, hi] = rg(p, q);
    return g.scene([g.parab('f', 1, { pen: 'a', o: 0.35 }), ...R.at(4), dotp('hp', [p, 0], { pen: 'b', r: 7, hot: true }), dotp('hq', [q, 0], { pen: 'b', r: 7, hot: true })], `y＝x² で、x の変域が ${D(p)} から ${D(q)} のとき、y の変域は ${lo} から ${hi}`);
  },
  say: ({ p, w }) => {
    const q = Math.min(4, p + w),
      [lo, hi] = rg(p, q);
    return `$#b{${D(p)}}≦x≦#b{${D(q)}}$ のとき、$#c{${lo}}≦y≦#c{${hi}}$。\n${p <= 0 && q >= 0 ? '$0$ をふくむので、いちばん小さい $y$ は $0$' : '$0$ をふくまないので、両はしの $y$ で決まる'}`;
  },
  drag: [
    { id: 'hp', move: (z) => ({ p: z[0] }) },
    { id: 'hq', move: (z, v) => ({ w: z[0] - v.p }) },
  ],
  hint: 'だいだいの帯を動かそう。帯が $0$ をまたぐと、緑の帯の下のはしが $0$ になる',
};
const rg = (p: number, q: number): [number, number] => [p <= 0 && q >= 0 ? 0 : Math.min(p * p, q * q), Math.max(p * p, q * q)];

/* ---- 変化の割合 ---- */

const rateLab: Lab = {
  params: [
    { id: 'p', name: '左の点の $x$', min: -3, max: 2, step: 1, init: 0 },
    { id: 'd', name: '$x$ の増加量', min: 1, max: 2, step: 1, init: 1 },
  ],
  scene: ({ p, d }) => {
    const q = p + d,
      m = p + q;
    const g = new Plane({ x: [-5, 5.4], y: [-3, 17.6], sx: 1, sy: 2, nx: 2, ny: 4, h: 262 });
    return g.scene([g.parab('f', 1, { pen: 'a' }), ...g.line('ch', m, p * p - m * p, { pen: 'd', w: 2.4 }), seg('sx', [p, p * p], [q, p * p], { pen: 'b', w: 2.6, ends: '>' }), ...(m ? [seg('sy', [q, p * p], [q, q * q], { pen: 'c', w: 2.6, ends: '>' })] : []), dotp('pp', [p, p * p], { pen: 'e', r: 7, hot: true }), dotp('qq', [q, q * q], { pen: 'e', r: 7, hot: true })], `y＝x² の上の、x が ${D(p)} と ${D(q)} の2点を結んだ直線。傾きは ${D(m)}`);
  },
  say: ({ p, d }) => {
    const q = p + d;
    return `$x$ が $${D(p)}$ から $${D(q)}$ まで：$[#c{${D(q * q - p * p)}}/#b{${d}}]=#d{${D(p + q)}}$\n2つの $x$ の和と、同じになる`;
  },
  drag: [
    { id: 'pp', move: (z) => ({ p: z[0] }) },
    { id: 'qq', move: (z, v) => ({ d: z[0] - v.p }) },
  ],
  hint: '赤い点を動かして、場所を変えてみよう。紫の直線の傾きが、変わっていく',
};

/* ---- 平均の速さ ---- */

const TQ = sq(2);
const mvLab: Lab = {
  params: [{ id: 't', name: '区間のはじめ（秒）', min: 0, max: 3, step: 1, init: 0 }],
  scene: ({ t }) => {
    const F = new MoveFig(TQ, 'slope', 4),
      f = F.f;
    return F.scene({ marks: [{ x: t, v: `${t}"秒"` }, { x: t + 1, v: `${t + 1}"秒"` }], on: [seg('cx', [t, f(t)], [t + 1, f(t)], { pen: 'b', w: 2.4 }), seg('cy', [t + 1, f(t)], [t + 1, f(t + 1)], { pen: 'c', w: 2.4 }), seg('cl', [t, f(t)], [t + 1, f(t + 1)], { pen: 'd', w: 3 })] }, `坂を転がる球の、${t}秒から ${t + 1}秒までの場所とグラフ`);
  },
  say: ({ t }) => `$${t}$ 秒から $${t + 1}$ 秒まで：$${2 * (t + 1) ** 2}-${2 * t * t}=#c{${2 * (2 * t + 1)}}$ m 進む。\n平均の速さは、秒速 $#d{${2 * (2 * t + 1)}}$ m`,
  hint: 'つまみを右へ動かそう。同じ1秒間でも、あとの区間ほど、長く進む',
};

const RF = new RaceFig(sq(Q(1, 2)), 10, 0, 20, '電車', 'バス');
const meet: Scene[] = [0, 10, 20].map((t) => RF.scene({ t }, `${t}秒後の、電車とバスの場所とグラフ`));
/** 増減のしかた：点が左から右へ動く */
const walkFig = (a: number, x: number): Scene => {
  const g = new Plane({ x: [-4, 4], y: a > 0 ? [-1.6, 10] : [-10, 1.6], sx: 1, sy: 2, nx: 2, ny: 4, h: 214 });
  const P: P2 = [x, a * x * x];
  return g.scene([g.parab('f', a, { pen: 'a' }), dotp('p', P, { pen: 'e', r: 7, hot: true })], `${a > 0 ? 'y＝x²' : 'y＝−x²'} のグラフの、x が ${D(x)} の点`);
};
/** ●と○の階段 */
const stairs = (): Scene => {
  const g = new Plane({ x: [0, 130], y: [0, 590], sx: 30, sy: 100, nx: 30, ny: 100, h: 214, xName: '"（分）"', yName: '"（円）"', noO: true });
  const els: El[] = [[0, 60, 300], [60, 90, 400], [90, 120, 500]].flatMap(([p, q, y], i) => [seg(`s${i}`, [p, y], [q, y], { pen: 'a', w: 3.4 }), dotp(`o${i}`, [p, y], { pen: 'a', hollow: true, r: 5 }), dotp(`c${i}`, [q, y], { pen: 'a', r: 5 })]);
  return offCircle(g.scene(els, '60分まで300円、90分まで400円、120分まで500円の、階段の形のグラフ'), 300);
};

export const points: Point[] = [
  { title: '2乗に比例する関数', text: '$y=ax^2$ の形で表せるとき、**$y$ は $x$ の2乗に比例する**という。$x$ が2倍、3倍になると、$y$ は**4倍、9倍**になる。', lines: [eq('y', '#a{a}x^2')], lab: sqLab, warn: '$x$ が2倍のとき $y$ も2倍、は比例 $y=ax$ のこと。2乗に比例とは、ちがうよ。', ex: vals('isq', ['1,2,3,4', '2,8,18,32'], ['ball']) },
  { title: '式の求め方', text: '$y=ax^2$ とおいて、分かっている $x$ と $y$ を入れると、$a$ が求められる。$x$ は**先に2乗**する。', lines: [eq('y', '#a{a}x^2'), eq('#c{12}', '#a{a}×#b{2}^2'), eq('#a{a}', '3')], warn: '$x$ が負の数のときは、かっこをつけて2乗する。$(-3)^2=9$ で、$-9$ ではないよ。', ex: vals('eq', [2, 12], ['v']) },
  { title: 'グラフは放物線', text: '原点を通り、**$y$ 軸について対称**ななめらかな曲線になる。$a>0$ なら上に開き、$x<0$ で $y$ は減少、$x>0$ で増加する。$a<0$ なら下に開き、増減は**反対**になる。', play: [walkFig(1, -3), walkFig(1, 0), walkFig(1, 3)], warn: '点を直線で結んだり、原点をとがらせたりしないこと。', ex: vals('graph', ['x^2']) },
  { title: 'a と開き方', text: '$a$ の**絶対値が大きいほど**、開き方は**小さく**なる。$a$ の符号だけがちがう2つのグラフは、$x$ 軸について対称。', lab: aLab, warn: '「$a$ が大きいほど、大きく開く」は、まちがい。同じ $x$ での高さが大きいので、細くなるよ。', ex: vals('cmp', ['x^2', '3x^2']) },
  { title: 'yの変域', text: '$x$ の変域に **$0$ があるか**を、先に見る。あれば、$y$ のはしの1つは $0$（$a>0$ なら最小、$a<0$ なら最大）。もう1つは、$0$ から遠いはしの $y$。\n一次関数は折り返さないので、両はしの $y$ がそのままはしになる。', lab: rgLab, warn: '両はしの $y$ だけで答えないこと。$-1≦x≦2$ のとき $y=x^2$ の変域は、$1≦y≦4$ ではなく $0≦y≦4$。', ex: vals('rng', ['x^2', -1, 2], ['e', 'e']) },
  { title: '変化の割合', text: '$y$ の増加量を $x$ の増加量でわる。$y=ax^2$ では**一定ではない**。$x$ が $p$ から $q$ までのとき、$a(p+q)$ でも求められる。', lines: [ctr('"（変化の割合）"=[#c{y}"の増加量"/#b{x}"の増加量"]')], lab: rateLab, warn: '$a$ が、そのまま変化の割合になるのは一次関数だけ。', ex: vals('rate', ['x^2', 1, 3]) },
  { title: '平均の速さ', text: '平均の速さは、**その間に進んだ距離**を、**かかった時間**でわる。グラフでは、2点を結ぶ直線の傾き。', lab: mvLab, warn: 'あとの時刻の $y÷x$ で求めると、はじめからの平均になってしまうよ。', ex: vals('avg', ['2x^2', 1, 3], ['slope']) },
  { title: 'グラフで追いつく', text: 'だんだん速くなるものは**曲線**、一定の速さのものは**直線**。2つのグラフの**交点**が、追いつく時刻と場所を表す。', play: meet, warn: '方程式の解のうち、出発した時刻の $0$ や、負の数は、場面に合わないので答えにしない。', ex: vals('race', ['[1/2]x^2', 10, 0], ['m']) },
  { title: 'ほかの関数とくらべる', text: '式の形と、グラフの形を、組にしておぼえよう。変化の割合が一定なのは、比例と一次関数だけ。', fig: famTable(), ex: vals('sel', ['2x^2', '-3x', '2x+1', '-[1/2]x^2'], ['org']) },
  { title: 'いろいろな関数', text: '$x$ を決めると $y$ が**1つに決まる**なら、階段の形でも関数。● はその点を**ふくむ**、○ は**ふくまない**。', fig: stairs(), warn: 'ちょうど $60$ 分のときの料金は、● のある $300$ 円の段で読む。', ex: vals('step', [60, 300, 30, 100, 100]) },
];
