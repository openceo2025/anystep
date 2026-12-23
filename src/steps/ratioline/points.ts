/* まとめ（要点と、動かせる図） */
import { dist, lerpP, mid, type P2 } from '../../figure/geom.ts';
import { dotp, poly, seg, txt, type El, type Scene } from '../../figure/scene.ts';
import { ctr, say } from '../../kit/line.ts';
import type { Point, Why } from '../../kit/theme.ts';
import { vals } from '../../kit/vals.ts';
import { Q, low } from './base.ts';
import { bisPic, whyBis } from './bis.ts';
import { sheet, type Pic } from './fig.ts';
import { whyInv } from './inv.ts';
import { linkScenes } from './link.ts';
import { quadPic } from './mid.ts';
import { divFig } from './more.ts';
import { hourPic, pyrPic } from './tri.ts';

const nn = (x: number): string => String(Math.round(x * 100) / 100);
/** 中点の図の、1cm にあたる長さと、0.5 きざみにする計算 */
const CM = 220 / 12;
const half = (x: number): number => Math.round(x * 2) / 2;
const clip = (x: number, a: number, b: number): number => Math.min(b, Math.max(a, x));
/** 「なぜ？」の中の、順に動く図 */
const playOf = (w: Why): Scene[] => w.blocks.flatMap((b) => ('play' in b && b.play ? b.play : []));
const num = (id: string, a: P2, b: P2, v: string, dx: number, dy: number, pen: 'a' | 'b' | 'd' | 'c'): El => txt(id, lerpP(a, b, 0.5), v, { dx, dy, pen, size: 15, bold: true, box: true });

/** t : (10 − t) を、いちばん簡単な整数の比に */
const easy = (t: number): string => low(Q(Math.round(t * 2)), Q(20 - Math.round(t * 2))).join(':');

/* ---- 1. DE を動かす。AB = 10、AC = 12 ---- */
const A1: P2 = [140, 196],
  B1: P2 = [62, 34],
  C1: P2 = [288, 34];
function slide(t: number): Scene {
  const u = t / 10,
    D = lerpP(A1, B1, u),
    E = lerpP(A1, C1, u);
  return sheet(222, `三角形 ABC の中で、BC に平行な線 DE を動かす図。AD は ${nn(t)}、DB は ${nn(10 - t)}`, [
    poly('big', [A1, B1, C1], { pen: 'k', fill: 0.03, w: 2, enter: 'none' }),
    poly('sm', [A1, D, E], { pen: 'a', fill: 0.14, line: false, enter: 'none' }),
    seg('ad', A1, D, { pen: 'a', w: 5, enter: 'none' }),
    seg('db', D, B1, { pen: 'b', w: 5, enter: 'none' }),
    seg('ae', A1, E, { pen: 'a', w: 5, enter: 'none' }),
    seg('ec', E, C1, { pen: 'b', w: 5, enter: 'none' }),
    seg('de', D, E, { pen: 'd', w: 2.6, par: 1, enter: 'none' }),
    seg('bc', B1, C1, { w: 2, par: 1, enter: 'none' }),
    dotp('D', D, { pen: 'e', r: 7 }),
    dotp('E', E, { pen: 'd', r: 4 }),
    txt('vA', A1, 'A', { dy: -13, size: 15 }),
    txt('vB', B1, 'B', { dx: -12, dy: 8, size: 15 }),
    txt('vC', C1, 'C', { dx: 12, dy: 8, size: 15 }),
    txt('vD', D, 'D', { dx: 15, dy: 12, size: 15 }),
    txt('vE', E, 'E', { dx: 15, dy: -5, size: 15 }),
    num('n1', A1, D, nn(t), -22, -4, 'a'),
    num('n2', D, B1, nn(10 - t), -22, -4, 'b'),
    num('n3', A1, E, nn(1.2 * t), 24, -6, 'a'),
    num('n4', E, C1, nn(12 - 1.2 * t), 24, -6, 'b'),
  ]);
}

/* ---- 2. 2つの形 ---- */
const two = (): Scene[] => {
  const p = pyrPic([10, 11, 12], 0.6, 206),
    q = hourPic({ O: 'O', a: 'A', b: 'B', c: 'D', d: 'C' }, 6, 6.6, 7, 1.5, false, 206);
  return [
    p.scene({ fill: [{ id: 'bg', t: 'ABC', pen: 'b', f: 0.13 }, { id: 'sm', t: 'ADE', pen: 'a', f: 0.26 }], par: [['DE', 1], ['BC', 1]], alt: 'ピラミッド形。小さい三角形 ADE と大きい三角形 ABC が重なっている' }),
    p.scene({ fill: [{ id: 'bg', t: 'ABC', pen: 'b', f: 0.08 }, { id: 'sm', t: 'ADE', pen: 'a', f: 0.14 }], hi: [{ s: 'AB', pen: 'd' }, { s: 'AD', pen: 'a' }, { s: 'DE', pen: 'a' }, { s: 'BC', pen: 'd' }], labs: [{ s: 'AD', r: '3', rpen: 'a' }, { s: 'AB', r: '5', rpen: 'd' }, { s: 'DE', r: '3', rpen: 'a' }, { s: 'BC', r: '5', rpen: 'd' }], alt: 'ピラミッド形で、AD と AB、DE と BC の比がどちらも 3：5 の図' }),
    q.scene({ fill: [{ id: 'bg', t: 'ODC', pen: 'b', f: 0.16 }, { id: 'sm', t: 'OAB', pen: 'a', f: 0.26 }], hi: [{ s: 'AB', pen: 'a' }, { s: 'CD', pen: 'b' }, { s: 'OA', pen: 'a' }, { s: 'OD', pen: 'b' }], labs: [{ s: 'AB', r: '2', rpen: 'a' }, { s: 'CD', r: '3', rpen: 'b' }, { s: 'OA', r: '2', rpen: 'a' }, { s: 'OD', r: '3', rpen: 'b' }], alt: '砂時計形で、OA と OD、AB と CD の比がどちらも 2：3 の図' }),
  ];
};

/* ---- 4. 3本の平行線。まん中の直線を動かす ---- */
const Y4 = [186, 26] as const;
const T4: [P2, P2] = [[96, Y4[0]], [70, Y4[1]]],
  U4: [P2, P2] = [[196, Y4[0]], [282, Y4[1]]];
/* 本当の図の長さに合わせて、2本めの線の長さを決める（左を 10 とする） */
const K4 = Math.round((dist(...U4) / dist(...T4)) * 10);
function three(t: number): Scene {
  const u = t / 10,
    B = lerpP(T4[0], T4[1], u),
    E = lerpP(U4[0], U4[1], u);
  const L = (id: string, y: number, n: string): El[] => [seg(id, [20, y], [318, y], { w: 1.8, enter: 'none' }), txt(`v${id}`, [329, y], n, { size: 15, enter: 'none' })];
  const P: [string, P2, number][] = [['A', T4[0], -12], ['B', B, -18], ['C', T4[1], -12], ['D', U4[0], 13], ['E', E, 13], ['F', U4[1], 14]];
  return sheet(212, `平行な3本の直線に、2本の直線が交わる図。まん中の直線を動かしても、比は等しい。AB は ${nn(t)}`, [
    ...L('l', Y4[0], 'ℓ'),
    ...L('m', B[1], 'm'),
    ...L('n', Y4[1], 'n'),
    seg('ab', T4[0], B, { pen: 'a', w: 5, enter: 'none' }),
    seg('bc', B, T4[1], { pen: 'b', w: 5, enter: 'none' }),
    seg('de', U4[0], E, { pen: 'a', w: 5, enter: 'none' }),
    seg('ef', E, U4[1], { pen: 'b', w: 5, enter: 'none' }),
    dotp('B', B, { pen: 'e', r: 7 }),
    dotp('E', E, { pen: 'd', r: 4 }),
    ...P.map(([n, p, dx]) => txt(`v${n}`, p, n, { dx, dy: -11, size: 15 })),
    num('n1', T4[0], B, nn(t), 20, 0, 'a'),
    num('n2', B, T4[1], nn(10 - t), 20, 0, 'b'),
    num('n3', U4[0], E, nn((K4 * t) / 10), -24, 0, 'a'),
    num('n4', E, U4[1], nn((K4 * (10 - t)) / 10), -24, 0, 'b'),
  ]);
}

/* ---- 6. 中点連結定理。頂点 A を動かす ---- */
const B6: P2 = [52, 34],
  C6: P2 = [292, 34];
function midLab(x: number, y: number): Scene {
  const A: P2 = [x, y],
    M = mid(A, B6),
    N = mid(A, C6);
  return sheet(224, '三角形 ABC の2辺の中点 M、N を結んだ図。頂点 A を動かしても、MN は BC の半分', [
    poly('bg', [A, B6, C6], { pen: 'k', fill: 0.03, w: 2, enter: 'none' }),
    poly('sm', [A, M, N], { pen: 'a', fill: 0.16, line: false, enter: 'none' }),
    ...([['k1', A, M, 1], ['k2', M, B6, 1], ['k3', A, N, 2], ['k4', N, C6, 2]] as [string, P2, P2, number][]).map(([id, p, q, n]) => seg(id, p, q, { w: 2, tick: n, enter: 'none' })),
    seg('mn', M, N, { pen: 'a', w: 5, enter: 'none' }),
    seg('bc', B6, C6, { pen: 'b', w: 5, enter: 'none' }),
    dotp('A', A, { pen: 'e', r: 7 }),
    txt('vA', A, 'A', { dy: -21, size: 15 }),
    txt('vB', B6, 'B', { dx: -12, dy: 8, size: 15 }),
    txt('vC', C6, 'C', { dx: 12, dy: 8, size: 15 }),
    txt('vM', M, 'M', { dx: -15, dy: -3, size: 15 }),
    txt('vN', N, 'N', { dx: 15, dy: -3, size: 15 }),
    txt('nm', lerpP(M, N, 0.5), '6', { dy: 14, pen: 'a', size: 15, bold: true, box: true }),
    txt('nb', lerpP(B6, C6, 0.5), '12', { dy: 14, pen: 'b', size: 15, bold: true, box: true }),
  ]);
}

/* ---- 7. 四角形の中点 ---- */
const quads = (): Scene[] => {
  const mk = (ac: number, bd: number, perp: boolean, name: string): Scene => {
    const p: Pic = quadPic(ac, bd, perp);
    return p.scene({ aux: ['AC', 'BD'], fill: [{ id: 'pg', t: 'EFGH', pen: 'c', f: 0.24 }], hi: [{ s: 'EF', pen: 'a' }, { s: 'GH', pen: 'a' }, { s: 'FG', pen: 'd' }, { s: 'HE', pen: 'd' }], ...(perp ? { angs: [{ a: 'FEH', right: true, pen: 'e' }] } : {}), alt: `4辺の中点を結ぶと、${name}になる図` });
  };
  return [mk(10, 7.5, false, '平行四辺形'), mk(10, 10, false, 'ひし形'), mk(10, 7.5, true, '長方形'), mk(10, 10, true, '正方形')];
};

/* ---- 8. 二等分線 ---- */
const bisFig = (): Scene => {
  const p = bisPic(9, 6, 10);
  return p.scene({ angs: [{ a: 'BAD', pen: 'c' }, { a: 'CAD', pen: 'c' }], hi: [{ s: 'AB', pen: 'a' }, { s: 'BD', pen: 'a' }, { s: 'AC', pen: 'b' }, { s: 'DC', pen: 'b' }], labs: [{ s: 'AB', v: '9', pen: 'a', r: '3', rpen: 'a' }, { s: 'AC', v: '6', pen: 'b', r: '2', rpen: 'b' }, { s: 'BD', r: '3', rpen: 'a' }, { s: 'DC', r: '2', rpen: 'b' }] });
};

export const points: Point[] = [
  {
    title: '三角形と比の定理',
    text: '$DE//BC$ なら、平行線は**2つの辺を同じ比に切り分ける**。点 $D$ をどこに動かしても、いつも成り立つ。',
    lines: [ctr('#a{AD}:#b{DB}=#a{AE}:#b{EC}')],
    lab: {
      params: [{ id: 't', name: '$AD$', min: 2, max: 8, step: 0.5, init: 6, fmt: (v) => nn(v) }],
      scene: ({ t }) => slide(t),
      say: ({ t }) => `$AD:DB=${nn(t)}:${nn(10 - t)}$、$AE:EC=${nn(1.2 * t)}:${nn(12 - 1.2 * t)}$。簡単にすると、どちらも **$${easy(t)}$**`,
      drag: [{ id: 'D', move: (p) => ({ t: clip(Math.round(((A1[1] - p[1]) / (A1[1] - B1[1])) * 20) / 2, 2, 8) }) }],
      hint: '点 $D$ を上下に動かして、左右の長さをくらべてみよう',
    },
    warn: '部分どうし（$AD:DB$）か、部分と全体（$AD:AB$）か。左と右で、同じ種類の比にそろえる。',
    ex: vals('pyr', [6, 3, '', 8, 'x', '', '', '']),
  },
  {
    title: '底辺の比は、三角形の辺どうしで',
    text: '$DE$ と $BC$ の比は、**三角形の辺どうし**でくらべる。ピラミッド形なら、相手は全体の $AB$。砂時計形なら、向かい合う辺になる。',
    lines: [say('ピラミッド形：$#a{AD}:#d{AB}=#a{DE}:#d{BC}$'), say('砂時計形：$#a{OA}:#b{OD}=#a{AB}:#b{CD}$')],
    play: two(),
    warn: '$AD:DB=DE:BC$ は、まちがい。$DB$ は、どちらの三角形の辺でもない。',
    ex: vals('pyr', [4, 6, '', '', '', '', 6, 'x']),
  },
  {
    title: '平行かどうかを、比でたしかめる',
    text: '反対に、$AD:DB=AE:EC$ が成り立てば、$DE//BC$ と言える。長さから比を計算して、**等しいかどうか**で決める。',
    lines: [ctr('AD:DB=AE:EC → DE//BC')],
    play: playOf(whyInv()),
    warn: '$AD:AB=DE:BC$ だけでは、平行と決められない。同じ長さの線は、ちがう向きにもひける。',
    ex: vals('inv', [6, 4, 8, 5], ['db', 'ec']),
  },
  {
    title: '平行線と線分の比',
    text: '平行線が3本でも4本でも、切り分けられる線分の比は等しい。2本の線が交わっていても、同じことが言える。',
    lines: [ctr('#a{AB}:#b{BC}=#a{DE}:#b{EF}')],
    lab: {
      params: [{ id: 't', name: '$AB$', min: 2, max: 8, step: 0.5, init: 4, fmt: (v) => nn(v) }],
      scene: ({ t }) => three(t),
      say: ({ t }) => `$AB:BC=${nn(t)}:${nn(10 - t)}$、$DE:EF=${nn((K4 * t) / 10)}:${nn((K4 * (10 - t)) / 10)}$。簡単にすると、どちらも **$${easy(t)}$**`,
      drag: [{ id: 'B', move: (p) => ({ t: clip(Math.round(((Y4[0] - p[1]) / (Y4[0] - Y4[1])) * 20) / 2, 2, 8) }) }],
      hint: '点 $B$ を動かすと、直線 $m$ が平行なまま動く。比はどうなるかな',
    },
    warn: 'くらべるのは、**切り分けられた線分**。平行線そのものの長さの比ではない。',
    ex: vals('three', [6, 9, '', 8, 'x', ''], ['sep']),
  },
  {
    title: '線分を、決まった比に分ける',
    text: '線分 $AB$ を $3:2$ に分けるには、$A$ からひいた半直線に、同じ間かくの目もりを **$3+2=5$ 個**とる。5個めと $B$ を結び、3個めから平行な線をひく。',
    play: [divFig(5, { ray: true }), divFig(5, { ray: true, marks: 5, split: 3 }), divFig(5, { ray: true, marks: 5, split: 3, join: true }), divFig(5, { ray: true, marks: 5, split: 3, join: true, cut: [3] })],
    warn: '目もりの数は、$3$ でも $2$ でもなく、**合計の $5$ 個**。平行線をひかずに、目分量で分けないこと。',
    ex: vals('div', [3, 2]),
  },
  {
    title: '中点連結定理',
    text: '三角形の2辺の**中点**を結ぶと、残りの辺に**平行**で、長さは**半分**。頂点をどこに動かしても、変わらない。',
    lines: [ctr('#a{MN}//#b{BC}、#a{MN}=[1/2]#b{BC}')],
    lab: {
      params: [
        { id: 'x', name: '左右', min: -6, max: 6, step: 0.5, init: -1.5, fmt: (v) => (v === 0 ? '中央' : `${v < 0 ? '左' : '右'} ${nn(Math.abs(v))}`) },
        { id: 'y', name: '高さ', min: 4, max: 8.5, step: 0.5, init: 8, fmt: (v) => nn(v) },
      ],
      scene: ({ x, y }) => midLab(172 + x * CM, 34 + y * CM),
      say: ({ x }) => (x < -4 ? '$A$ を左によせても、$MN$ は $6$ のまま。**いつも $BC$ の半分**' : x > 4 ? '$A$ を右によせても、$MN$ は $6$ のまま。**いつも $BC$ の半分**' : '$BC=12$、$MN=6$。$MN$ は、$BC$ と平行なまま'),
      drag: [{ id: 'A', move: (p) => ({ x: clip(half((p[0] - 172) / CM), -6, 6), y: clip(half((p[1] - 34) / CM), 4, 8.5) }) }],
      hint: '頂点 $A$ を、いろいろな所に動かしてみよう',
    },
    warn: '半分になるのは $MN$ のほう。$BC$ を求めるときは2倍する。**中点でない点**には使えない。',
    ex: vals('mid', [14, 'x', '', ''], ['mid']),
  },
  {
    title: '四角形の、4辺の中点を結ぶと',
    text: 'どんな四角形でも、4辺の中点を順に結ぶと**平行四辺形**になる。対角線の条件で、もっとくわしい形に決まる。',
    lines: [say('$AC=BD$ → ひし形'), say('$AC⊥BD$ → 長方形'), say('$AC=BD$ と $AC⊥BD$ の両方 → 正方形')],
    play: quads(),
    warn: '証明では、対角線をひいて三角形をつくる。**平行**と**長さ**の両方を言うこと。',
    ex: vals('pf', [], ['para']),
  },
  {
    title: '角の二等分線と比',
    text: '$∠A$ の二等分線と $BC$ の交点を $D$ とすると、**角 $A$ をはさむ2辺の比**が、そのまま $BC$ の分かれ方になる。',
    lines: [ctr('#a{AB}:#b{AC}=#a{BD}:#b{DC}')],
    play: [bisFig(), ...playOf(whyBis(bisPic(9, 6, 10))).slice(1)],
    warn: '$AB$ のがわに $BD$、$AC$ のがわに $DC$。全体の $BC$ から求めるときは、比の数も合計にする。',
    ex: vals('bis', [9, 6, 'x', '', 10]),
  },
  {
    title: '2つの比を、1つにつなぐ',
    text: 'ちがう比をつなぐときは、**両方に出てくる長さ**の数を、最小公倍数にそろえる。めもり1つの大きさが同じになって、ならべられる。',
    lines: [ctr('#a{a}:#c{b}=2:3=#a{10}:#c{15}'), ctr('#c{b}:#b{c}=5:2=#c{15}:#b{6}'), ctr('#a{a}:#c{b}:#b{c}=#a{10}:#c{15}:#b{6}')],
    play: linkScenes([2, 3, 5, 2]),
    warn: '数をそろえる前に、たしたり、ひいたり、ならべたりしない。',
    ex: vals('link', [2, 3, 5, 2]),
  },
];
