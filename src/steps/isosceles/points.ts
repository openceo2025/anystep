/* まとめ。動かせる図は2つ：頂角を変えると底角が変わる図と、円の半径でできる二等辺三角形。 */
import { angleScene, fitR, wedge, type AngSpec, type LineSpec } from '../../figure/anglefig.ts';
import { paper, table } from '../../figure/chart.ts';
import { dirOf, polar, type P2 } from '../../figure/geom.ts';
import { circ, dotp, poly, type Scene } from '../../figure/scene.ts';
import { eq, say } from '../../kit/line.ts';
import type { Point } from '../../kit/theme.ts';
import { vals } from '../../kit/vals.ts';
import { partFig } from './basic.ts';
import { foldFrames } from './chase.ts';
import { joinFrames } from './right.ts';
import { FACTS, cvFig, e3Fig } from './word.ts';

const RAD = Math.PI / 180;
const LEG = 142;
/** 頂角 a の二等辺三角形。等しい2つの辺の長さは、いつも同じ */
function apexLab(a: number): Scene {
  const w = LEG * Math.sin((a / 2) * RAD),
    h = LEG * Math.cos((a / 2) * RAD);
  const A: P2 = [171, 26 + h],
    B: P2 = [171 - w, 26],
    C: P2 = [171 + w, 26],
    base = (180 - a) / 2;
  const ang = (id: string, W: AngSpec['w'], v: string, pen: AngSpec['pen']): AngSpec => ({ id, w: W, v, pen, at: { d: Math.min(96, fitR(W, v) - 12) } });
  return angleScene({
    h: 204,
    back: [poly('f', [A, B, C], { pen: 'a', fill: 0.07, line: false })],
    lines: [
      { id: 'ab', a: A, b: B, tick: 1, pen: 'b', w: 3.2 },
      { id: 'ac', a: A, b: C, tick: 1, pen: 'b', w: 3.2 },
      { id: 'bc', a: B, b: C },
    ],
    angs: [ang('a', wedge(B, A, C), `${a}°`, 'e'), ang('b', wedge(A, B, C), `${base}°`, 'a'), ang('c', wedge(A, C, B), `${base}°`, 'a')],
    els: [dotp('drag', C, { pen: 'b', r: 8 })],
    names: [
      { p: A, v: 'A', from: [171, 26] },
      { p: B, v: 'B', from: [171, 60] },
      { p: C, v: 'C', from: [171, 60] },
    ],
    alt: `頂角が ${a} 度、底角が ${base} 度の二等辺三角形`,
  });
}
const O: P2 = [171, 104],
  R = 82;
/** 円の半径でできる二等辺三角形。a は ∠OAB */
function circLab(a: number): Scene {
  const A: P2 = [O[0] - R, O[1]],
    C: P2 = [O[0] + R, O[1]],
    B = polar(O, R, 2 * a);
  const L = (id: string, p: P2, q: P2, x: Partial<LineSpec> = {}): LineSpec => ({ id, a: p, b: q, ...x });
  const ang = (id: string, W: AngSpec['w'], v: string, pen: AngSpec['pen']): AngSpec => ({ id, w: W, v, pen, at: { d: Math.min(58, fitR(W, v) - 12) } });
  return angleScene({
    h: 212,
    back: [circ('o', O, R, { w: 1.8 }), poly('f', [O, A, B], { pen: 'b', fill: 0.12, line: false })],
    lines: [L('ac', O, C), L('oa', O, A, { pen: 'b', w: 3.4, tick: 1 }), L('ob', O, B, { pen: 'b', w: 3.4, tick: 1 }), L('ab', A, B)],
    angs: [ang('a', wedge(O, A, B), `${a}°`, 'a'), ang('b', wedge(A, B, O), `${a}°`, 'a'), ang('x', wedge(B, O, C), `${2 * a}°`, 'e')],
    els: [dotp('drag', B, { pen: 'b', r: 8 })],
    names: [
      { p: A, v: 'A', from: O },
      { p: B, v: 'B', from: O },
      { p: C, v: 'C', from: O },
      { p: O, v: 'O', from: [O[0], O[1] + 30] },
    ],
    alt: `円 O と、直径 AC、円周上の点 B。角 OAB が ${a} 度、角 BOC が ${2 * a} 度`,
  });
}
const defTable = (): Scene => {
  const t = table(
    'd',
    [
      ['', '定義（言葉の約束）', '定理（証明できること）'],
      ['二等辺三角形', '2つの辺が等しい', '2つの底角が等しい'],
      ['正三角形', '3つの辺が等しい', '3つの角が等しい'],
      ['斜辺', '直角の向かいの辺', '（いちばん長い辺）'],
    ],
    { head: 'both', rowH: 44, cols: [0.27, 0.35, 0.38], size: 12.5 },
  );
  return paper(t.els, t.h, '定義と定理のちがいの表。二等辺三角形の定義は2つの辺が等しいこと、定理は2つの底角が等しいこと');
};
const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));

export const points: Point[] = [
  {
    title: '頂角・底角・底辺',
    text: '**2つの辺が等しい三角形** を、二等辺三角形という。等しい2つの辺の間の角が **頂角**、その向かいの辺が **底辺**、底辺の両端の角が **底角**。',
    play: (['u', 's', 'd'] as const).map((dir) => partFig({ side: 'ab', ask: 't', dir }, 5)),
    warn: '「下にある角が底角」ではない。向きが変わっても、**等しい2つの辺** から見つけよう。',
    ex: vals('part', [], ['ba', 'b', 's']),
  },
  {
    title: '底角は等しい',
    text: '二等辺三角形の2つの **底角は等しい**。頂角が分かれば底角が、底角が分かれば頂角が求められる。',
    lines: [eq('"底角"', '(180°-"頂角")÷2'), eq('"頂角"', '180°-"底角"×2')],
    lab: {
      params: [{ id: 'a', name: '頂角', min: 20, max: 140, step: 2, init: 50, fmt: (v) => `${v}°` }],
      scene: (v) => apexLab(v.a),
      say: (v) => `頂角 $#e{${v.a}°}$ のとき、底角は $(180°-${v.a}°)÷2=#a{${(180 - v.a) / 2}°}$。${v.a === 60 ? '3つとも $60°$。**正三角形** になった。' : v.a === 90 ? '頂角が直角の **直角二等辺三角形**。' : '2つの底角は、いつも同じ大きさ。'}`,
      drag: [{ id: 'drag', move: (p) => ({ a: clamp(Math.round((Math.asin(clamp((p[0] - 171) / LEG, 0.05, 0.99)) * 2) / RAD / 2) * 2, 20, 140) }) }],
      hint: '点 $C$ を動かして、頂角を $60°$ や $90°$ にしてみよう',
    },
    warn: '分かっている角が **頂角か、底角か** を、先にたしかめる。',
    ex: vals('ang', [50], ['a', 'c']),
  },
  {
    title: '頂角の二等分線',
    text: '二等辺三角形の **頂角の二等分線** は、底辺を **垂直に2等分** する。まん中で折ると、左右がぴったり重なる。',
    play: foldFrames(56, ['A', 'B', 'C'], '●'),
    lines: [say('$AD$ が $∠A$ の二等分線なら、$BD=CD$、$AD⊥BC$')],
    warn: '「垂直」と「2等分」は、**両方** 言う。ふつうの三角形では、成り立たない。',
    ex: vals('cut', [8, 25], ['b']),
  },
  {
    title: '円の半径と二等辺三角形',
    text: '円の **半径はどれも等しい**。中心と、円周上の2点を結ぶと、かならず二等辺三角形ができる。「等しい」と書いていなくても、見つけよう。',
    lab: {
      params: [{ id: 'a', name: '∠OAB', min: 15, max: 75, step: 1, init: 35, fmt: (v) => `${v}°` }],
      scene: (v) => circLab(v.a),
      say: (v) => `$OA=OB$ だから、$∠OAB=∠OBA=#a{${v.a}°}$。外角の $∠BOC$ は、2つの和で $${v.a}°+${v.a}°=#e{${2 * v.a}°}$。`,
      drag: [{ id: 'drag', move: (p) => ({ a: clamp(Math.round((p[1] < O[1] ? (p[0] > O[0] ? 0 : 180) : dirOf(O, p)) / 2), 15, 75) }) }],
      hint: '点 $B$ を動かしても、$∠BOC$ は、いつも $∠OAB$ の2倍',
    },
    ex: vals('chain', [35], ['cir']),
  },
  {
    title: '二等辺三角形になる条件',
    text: '**2つの角が等しい三角形は、二等辺三角形**。証明では、合同な三角形や平行線から等しい角を2つ見つけて、これを使う。',
    lines: [eq('"性質："AB=AC', '∠B=∠C', '→'), eq('"条件："∠B=∠C', 'AB=AC', '→')],
    warn: '性質と条件は、**向きが反対**。二等辺三角形だと言えるまでは、「底角」という言葉を使わない。',
    ex: vals('pfold', [], ['is']),
  },
  {
    title: '正三角形',
    text: '**3つの辺が等しい三角形** が、正三角形。二等辺三角形の特別なものだから、底角の性質が使える。3つの角はどれも $60°$。逆に、3つの角が等しい三角形は、正三角形。',
    play: [e3Fig({ sides: { AB: 'b', CA: 'b' }, angs: { B: 'a', C: 'a' }, tri: true }), e3Fig({ sides: { AB: 'b', BC: 'b' }, angs: { A: 'a', C: 'a' }, tri: true }), e3Fig({ sides: { AB: 'b', BC: 'b', CA: 'b' }, angs: { A: 'a', B: 'a', C: 'a' }, v: '60°' })],
    warn: '2つの正三角形が重なった図では、「$60°$ に、同じ角をたす（ひく）」という形で、等しい角を見つける。',
    ex: vals('eq3', [], ['s']),
  },
  {
    title: '直角三角形の合同条件',
    text: '直角三角形で **斜辺が等しい** ときは、あと1つで合同といえる。\n・**斜辺と1つの鋭角** がそれぞれ等しい\n・**斜辺と他の1辺** がそれぞれ等しい',
    play: joinFrames('b'),
    warn: '直角（$90°$）と **斜辺** の2つを、かならず書く。斜辺が等しくないときは、ふつうの合同条件で考える。',
    ex: vals('rt', [], ['h', 'b', 'm']),
  },
  {
    title: 'ことがらの逆と反例',
    text: '仮定と結論を入れかえたものを **逆** という。もとが正しくても、逆が正しいとはかぎらない。正しくないと言うには、**反例を1つ** あげればよい。',
    fig: cvFig(FACTS[0], { t: 1, role: true, venn: 3 }),
    warn: '反例は、**仮定に合っていて、結論に合わない** 例。仮定に合わないものは、反例にならない。',
    ex: vals('conv', [], ['pos']),
  },
  {
    title: '定義と定理',
    text: '**定義** は、言葉の意味を決めた約束。**定理** は、証明されたことがらのうち、よく使うもの。証明の理由には、どちらも使える。',
    fig: defTable(),
    warn: '「底角が等しい三角形」は、二等辺三角形の定義ではない。定義は「2つの **辺** が等しい三角形」。',
    ex: vals('def', [], ['t1']),
  },
];
