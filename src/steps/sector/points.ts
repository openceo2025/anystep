/* まとめ：この単元の要点。動かせる図は3つ（半径・中心角・弦の位置）。 */
import { Q, qmul } from '../../core/rational.ts';
import { dirOf, polar, type P2 } from '../../figure/geom.ts';
import { arc, circ, dotp, seg, txt, type Scene } from '../../figure/scene.ts';
import { calc, calc0, eq } from '../../kit/line.ts';
import type { Point } from '../../kit/theme.ts';
import { vals } from '../../kit/vals.ts';
import { Fm, frMx } from './base.ts';
import { flat, onion, pic, SC, sec, slices, SR, W } from './figs.ts';

const f = new Fm(false);
/** 半径 r（1めもり 15px）の円。半径1の円とくらべる */
const rFig = (r: number): Scene => {
  const u = 15,
    c: P2 = [W / 2, 98];
  return pic(196, [
    circ('C', c, r * u, { pen: 'b', w: 3.4, fill: 0 }),
    arc('S', c, r * u, 0, 359.99, { pie: true, pen: 'c', fill: 0.2, line: false }),
    circ('B', c, 2 * u, { pen: 'g', dash: true, w: 1.8 }),
    seg('r', c, [c[0] + r * u, c[1]], { pen: 'a', w: 3 }),
    dotp('O', c, { r: 3 }),
    dotp('h', [c[0] + r * u, c[1]], { pen: 'a', r: 7 }),
    txt('t', [W - 42, 26], `"半径" ${r}'cm'`, { pen: 'a', size: 14 }),
    txt('b', [44, 42], '"点線は"', { pen: 'g', size: 12 }),
    txt('b2', [44, 26], '"半径 2 cm"', { pen: 'g', size: 12 }),
  ], `半径${r}cmの円と、半径2cmの点線の円`);
};
const R0 = 6;
const aFig = (a: number): Scene => {
  const s = sec({ a, al: `${a}°`, rl: `${R0}'cm'`, hot: 'b' });
  return { ...s, els: [...s.els, dotp('h', polar(SC, SR, a), { pen: 'e', r: 7.5 })] };
};
const wFig = (): Scene => {
  const c: P2 = [W / 2, 104],
    R = 76,
    A = polar(c, R, 75),
    B = polar(c, R, -15);
  return pic(208, [
    circ('C', c, R, { w: 1.6, pen: 'g' }),
    arc('S', c, R, -15, 75, { pie: true, pen: 'c', fill: 0.16, line: false }),
    seg('oa', c, A, { pen: 'a', w: 2.4 }),
    seg('ob', c, B, { pen: 'a', w: 2.4 }),
    seg('ab', A, B, { pen: 'd', w: 3 }),
    arc('A', c, R, -15, 75, { pen: 'b', w: 4 }),
    { k: 'ang', id: 'g', c, a0: -15, a1: 75, r: 18, pen: 'e', fill: 0.2 },
    seg('t', [c[0] - 100, c[1] - R], [c[0] + 100, c[1] - R], { w: 2.4 }),
    seg('ot', c, [c[0], c[1] - R], { pen: 'a', w: 1.8, dash: true }),
    { k: 'ang', id: 'q', c: [c[0], c[1] - R], a0: 0, a1: 90, right: true, pen: 'e' },
    txt('l1', polar(c, R + 18, 32), '弧', { pen: 'b', bold: true }),
    txt('l2', polar(c, R * 0.62, 32), '弦', { pen: 'd', bold: true }),
    txt('l3', [c[0] - 42, c[1] + 6], '中心角', { pen: 'e', size: 14 }),
    txt('l4', [c[0] - 122, c[1] - R], '接線', { size: 15 }),
    txt('l5', [c[0] - 4, c[1] - R], '接点', { dy: 14, size: 13 }),
    dotp('O', c),
    dotp('T', [c[0], c[1] - R]),
    txt('An', A, 'A', { dy: -13 }),
    txt('Bn', B, 'B', { dx: 14, dy: 4 }),
  ], '円の弧・弦・中心角・接線の図');
};
const CX: P2 = [W / 2, 100];
const cFig = (y: number): Scene => {
  const R = 76,
    x = Math.sqrt(Math.max(0, R * R - y * y));
  const on = Math.abs(y) >= R - 0.5;
  return pic(200, [
    circ('C', CX, R, {}),
    seg('l', [28, CX[1] + y], [W - 28, CX[1] + y], { pen: on ? 'b' : 'g', w: on ? 3.4 : 1.6, hot: on }),
    !on && seg('ch', [CX[0] - x, CX[1] + y], [CX[0] + x, CX[1] + y], { pen: 'd', w: 4 }),
    seg('p', CX, [CX[0], CX[1] + y], { pen: 'a', w: 2.6 }),
    Math.abs(y) > 14 && { k: 'ang' as const, id: 'q', c: [CX[0], CX[1] + y] as const, a0: y > 0 ? 180 : 0, a1: y > 0 ? 270 : 90, right: true, pen: 'e' as const },
    dotp('O', CX),
    txt('On', CX, 'O', { dx: -14, dy: y > 0 ? 10 : -8 }),
    dotp('h', [CX[0], CX[1] + y], { pen: 'e', r: 7 }),
  ], on ? '円の接線' : '円の弦と、中心からの垂線');
};

export const points: Point[] = [
  {
    title: '円の周の長さと面積',
    text: '円周率は **π** という文字で表す。半径を $#a{r}$ とすると、\n**円周** は $2πr$（直径 × π）、**面積** は $πr^2$（半径 × 半径 × π）。',
    lab: {
      params: [{ id: 'r', name: '半径', min: 1, max: 6, step: 1, init: 4, fmt: (v) => `${v} cm` }],
      scene: ({ r }) => rFig(r),
      say: ({ r }) => `円周 $#b{${f.pi(2 * r)}}'cm'$、面積 $#c{${f.pi(r * r)}}'cm'^2$。点線の円とくらべると、円周は $${f.n(Q(r, 2))}$ 倍、面積は $${f.n(Q(r * r, 4))}$ 倍`,
      drag: [{ id: 'h', move: (p) => ({ r: Math.hypot(p[0] - W / 2, p[1] - 98) / 15 }) }],
      hint: '半径を 2 cm から 4 cm にしてみよう。円周は2倍、面積は**4倍**になる',
    },
    warn: '$2πr$ は長さ、$πr^2$ は面積。図に**直径**が書いてあるときは、まず2でわって半径にする。',
    ex: vals('circ', [5], ['r', 'len']),
  },
  {
    title: '面積の公式のわけ',
    text: '円を細いおうぎ形に切って、互いちがいにならべると、長方形に近づく。\nたては**半径**、よこは**円周の半分**だから、$r×πr=πr^2$。',
    play: [slices(0, {}), slices(1, { top: '"円周の半分 "πr', side: 'r' })],
    warn: '答えは π のまま書く。3.14 は使わない。数を先に、π をうしろに書く。',
    ex: vals('circ', [4], ['r', 'area']),
  },
  {
    title: '弧・弦・中心角・接線',
    text: '#b{弧}は円周の一部分で、曲がっている。記号は $⌒{AB}$。\n#d{弦}は円周の上の2点を結ぶ線分。いちばん長い弦は**直径**。\n**接線**は円に1点（接点）でふれる直線で、接点を通る半径に**垂直**。',
    fig: wFig(),
    warn: '弧 AB には、短いほうと長いほうがある。ふつうは、短いほうをさす。',
    ex: vals('word', [], ['arc']),
  },
  {
    title: '弦と接線を動かす',
    text: '中心から弦にひいた垂線は、弦の**まん中**を通る。だから、**弦の垂直二等分線は、中心を通る**。円の中心の作図に使う。\n弦を円のはしまで動かすと、接線になる。',
    lab: {
      params: [{ id: 'y', name: '弦の場所', min: 0, max: 10, step: 1, init: 4 }],
      scene: ({ y }) => cFig(y * 7.6),
      say: ({ y }) => (y === 0 ? '中心を通る弦。**直径**で、いちばん長い' : y >= 10 ? '1点だけでふれた。これが**接線**。半径と垂直に交わる' : '#d{弦}は、#a{中心からの垂線}で、ちょうど2等分されている'),
      drag: [{ id: 'h', move: (p) => ({ y: (p[1] - CX[1]) / 7.6 }) }],
      hint: '赤い点を上へ動かしてみよう。弦が短くなって、さいごに1点になる',
    },
    ex: vals('draw', [], ['cen']),
  },
  {
    title: 'おうぎ形は、円の一部',
    text: '弧と2つの半径でかこまれた形が **おうぎ形**。\n円の1まわりは $360°$ だから、中心角が $#e{a}°$ のおうぎ形は、円の $[#e{a}/360]$。',
    lab: {
      params: [{ id: 'a', name: '中心角', min: 15, max: 345, step: 15, init: 60, fmt: (v) => `${v}°` }],
      scene: ({ a }) => aFig(a),
      say: ({ a }) => {
        const s = Q(a, 360);
        return `円の $#e{${frMx(s)}}$。弧は $#b{${f.pi(qmul(Q(12), s))}}'cm'$、面積は $#c{${f.pi(qmul(Q(36), s))}}'cm'^2$`;
      },
      drag: [{ id: 'h', move: (p) => ({ a: dirOf(SC, p) }) }],
      hint: '中心角を 60° から 120° にしてみよう。割合も、弧も、面積も、ちょうど2倍になる',
    },
    warn: '中心角に比例するのは、**弧の長さ**と**面積**。弦の長さは比例しない。くらべてよいのは、半径が同じときだけ。',
    ex: vals('prop', [40, '3π', 120], ['arc']),
  },
  {
    title: '弧の長さと面積の公式',
    text: '円周にも、円の面積にも、**同じ割合**をかける。\n半径 $6$ cm、中心角 $120°$ なら、割合は $[120/360]=[1/3]$。\n弧は $2π×6×[1/3]=4π$ cm、面積は $π×6^2×[1/3]=12π\'cm\'^2$。',
    lines: [eq('ℓ', '2π#a{r}×[#e{a}/360]'), eq('\\S', 'π#a{r}^2×[#e{a}/360]')],
    play: [sec({ a: 359.9, whole: 'len', R: 66 }), sec({ a: 120, al: '120°', hot: 'b', parts: 3, R: 66 }), sec({ a: 120, al: '120°', hot: 's', parts: 3, R: 66 })],
    warn: 'もとにするのは $360°$。半円の $180°$ ではないよ。割合を先に約分しておくと、計算がらくになる。',
    ex: vals('arc', [9, 80], ['area']),
  },
  {
    title: '周の長さは、まわり全部',
    text: 'おうぎ形の**周の長さ**は、弧と**半径2本**。\n曲がった所だけでなく、まっすぐな所もたす。',
    play: [flat({ a: 60, per: true, lab: "2π'cm'", labR: "6'cm'" }, 0), flat({ a: 60, per: true, lab: "2π'cm'", labR: "6'cm'" }, 1)],
    lines: [calc0('#b{2π}+#a{6}+#a{6}'), calc('#b{2π}+#a{12}')],
    warn: '$2π+12$ を $14π$ としない。π のつく数と、つかない数は、まとめられない。',
    ex: vals('arc', [6, 60], ['per']),
  },
  {
    title: '中心角や半径を求める',
    text: '円全体とくらべて、**比例式**か**方程式**をつくる。\n中心角 … 一部 : 全体 の比が、角でも弧でも等しい。\n半径 … 円全体の大きさにもどしてから、公式にあてはめる。',
    lines: [eq('#e{x}:360', '#b{2π}:#d{12π}'), eq('#e{x}:360', '1:6'), eq('#e{x}', '60')],
    warn: '弧は円周と、面積は円の面積とくらべる。半径のちがう円とは、くらべられない。',
    ex: vals('cen', [6, '2π'], ['arc']),
  },
  {
    title: '弧と半径から面積',
    text: '弧をまっすぐにのばすと、底辺が弧 $#b{ℓ}$、高さが半径 $#a{r}$ の**三角形**になる。中心角がわからなくても、面積が出せる。',
    lines: [eq('\\S', '[1/2]#b{ℓ}#a{r}')],
    play: [onion(0, 100), onion(0.5, 100), onion(1, 100, 'ℓ', 'r')],
    warn: '$[1/2]$ を忘れない。三角形の面積と同じ形。',
    ex: vals('sl', ['6π', 9]),
  },
  {
    title: '組み合わせた図形のこつ',
    text: '面積は、**たす・ひく・移す** のどれかで、公式のある形にする。\n① 中心と半径を見つける\n② 知っている形で、式に表す\n③ 計算する\n周の長さは、**色の部分のふち**を指でなぞって、弧と直線に分ける。',
    play: leafPlay(),
    warn: '図の中の線は、周の長さに入れない。外のまっすぐな線は、忘れずにたす。',
    ex: vals('fig', [10], ['leaf', 'area']),
  },
];
/** 葉の形：全体 → おうぎ形 − 三角形 → 半分 → 2つ */
function leafPlay(): Scene[] {
  const x = 96,
    y = 24,
    s = 150,
    B: P2 = [x, y],
    D: P2 = [x + s, y + s],
    A: P2 = [x, y + s],
    C: P2 = [x + s, y];
  const p = (st: number): Scene => pic(196, [
    seg('s1', A, B, { w: 1.6, pen: 'g' }),
    seg('s2', B, C, { w: 1.6, pen: 'g' }),
    seg('s3', C, D, { w: 1.6, pen: 'g' }),
    seg('s4', D, A, { w: 1.6, pen: 'g' }),
    arc('a', B, s, 0, 90, { pen: 'k', w: 2, pie: false }),
    arc('b', D, s, 180, 270, { pen: 'k', w: 2 }),
    st === 1 && arc('f', B, s, 0, 90, { pie: true, pen: 'd', fill: 0.26, line: false }),
    st >= 1 && { k: 'poly' as const, id: 't', p: [A, B, C], pen: 'g' as const, fill: st === 2 ? 0.4 : 0, w: 1.6 },
    (st === 0 || st >= 2) && { k: 'poly' as const, id: 'h1', p: Array.from({ length: 25 }, (_, i) => polar(B, s, (90 * i) / 24)), pen: 'c' as const, fill: 0.36, w: 2 },
    (st === 0 || st === 3) && { k: 'poly' as const, id: 'h2', p: Array.from({ length: 25 }, (_, i) => polar(D, s, 180 + (90 * i) / 24)), pen: 'c' as const, fill: 0.36, w: 2 },
    txt('t0', [W - 46, y + s / 2], ['"葉の形"', '"おうぎ形"', '"三角形をひく"', '"2つ分"'][st], { size: 13, pen: st === 1 ? 'd' : st === 2 ? 'g' : 'c' }),
  ], '葉の形の面積を、おうぎ形から三角形をひいて、2倍する図');
  return [p(0), p(1), p(2), p(3)];
}
