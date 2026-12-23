/* いくつもの型で使う「なぜ？」。どれも、その問題の数と文字で書く。 */
import { angleScene, dirW, turnW, wedge, type LineSpec } from '../../figure/anglefig.ts';
import { mid, type P2 } from '../../figure/geom.ts';
import { poly, type Scene } from '../../figure/scene.ts';
import { why } from '../../kit/build.ts';
import { eq, say } from '../../kit/line.ts';
import type { Why } from '../../kit/theme.ts';
import { nameAll, pgFig, ptsOf, turnFrames, turnPg, type Pg } from './base.ts';

/** 対角線をひいて、2つの合同な三角形に分けた図（2枚）。性質の証明 */
export function splitFigs(g: Pg, of: 'side' | 'ang' = 'side'): Scene[] {
  const base = { h: 206, s: { AD: { par: 1 }, BC: { par: 1 }, AB: { par: 2 }, DC: { par: 2 } }, alt: '平行四辺形 ABCD。向かい合う辺は平行' };
  return [
    pgFig(g, base),
    pgFig(g, { ...base, s: { ...base.s, AC: { help: true } }, back: [poly('t1', [g.A, g.B, g.C], { pen: 'a', fill: 0.16, line: false }), poly('t2', [g.C, g.D, g.A], { pen: 'b', fill: 0.16, line: false })], angs: [{ id: 'p', w: wedge(g.B, g.A, g.C), pen: 'c' }, { id: 'q', w: wedge(g.D, g.C, g.A), pen: 'c' }, { id: 'r', w: wedge(g.B, g.C, g.A), pen: 'd', n: 2 }, { id: 's', w: wedge(g.D, g.A, g.C), pen: 'd', n: 2 }], alt: '対角線 AC をひいて、三角形 ABC と三角形 CDA に分けた図。錯角が2組、等しい' }),
    pgFig(g, {
      ...base,
      s: of === 'side' ? { AB: { pen: 'a', w: 4, tick: 1 }, DC: { pen: 'a', w: 4, tick: 1 }, AD: { pen: 'c', w: 4, tick: 2 }, BC: { pen: 'c', w: 4, tick: 2 }, AC: { help: true } } : { AC: { help: true } },
      back: [poly('t1', [g.A, g.B, g.C], { pen: 'a', fill: 0.16, line: false }), poly('t2', [g.C, g.D, g.A], { pen: 'b', fill: 0.16, line: false })],
      angs: of === 'ang' ? [{ id: 'x', w: wedge(g.A, g.B, g.C), pen: 'a' }, { id: 'y', w: wedge(g.C, g.D, g.A), pen: 'a' }] : [],
      alt: of === 'side' ? '合同だから、AB と DC、AD と BC が、それぞれ等しい' : '合同だから、角 B と角 D が等しい',
    }),
  ];
}
const PROOF = '$AC$ は共通で、平行線の **錯角** が2組等しい。だから $△ABC≡△CDA$（1組の辺とその両端の角）。';
export const whySide = (b: number): Why =>
  why(
    'なぜ、向かい合う辺は等しいの？',
    '対角線の交点を中心に半回転させると、平行四辺形は **自分にぴったり重なる**。',
    [
      { play: turnFrames(b, 'side'), ms: 500, note: '$AB$ は $CD$ に、$AD$ は $CB$ に重なる' },
      { play: splitFigs(turnPg(b)), note: `証明では、対角線をひく。${PROOF}` },
    ],
    '等しいのは **向かい合う** 辺。となり合う $AB$ と $BC$ は、等しいとはかぎらない。',
  );
export const whyOpp = (b: number): Why =>
  why(
    'なぜ、向かい合う角は等しいの？',
    '対角線の交点を中心に半回転させると、平行四辺形は **自分にぴったり重なる**。',
    [
      { play: turnFrames(b, 'ang'), ms: 500, note: '$∠A$ は $∠C$ に、$∠B$ は $∠D$ に重なる' },
      { play: splitFigs(turnPg(b), 'ang'), note: `証明では、対角線をひく。${PROOF}対応する角も等しい` },
    ],
    '等しいのは **向かい合う** 角。となり合う角は、たすと $180°$。',
  );
export const whyDia = (b: number): Why =>
  why(
    'なぜ、対角線はまん中で交わるの？',
    '交点 $O$ を中心に半回転させると、平行四辺形は **自分にぴったり重なる**。',
    [
      { play: turnFrames(b, 'dia'), ms: 500, note: '$OA$ は $OC$ に、$OB$ は $OD$ に重なる' },
      { text: '証明では、$AB=CD$ と、平行線の錯角2組を使って $△ABO≡△CDO$ を言う。対応する辺だから、$OA=OC$、$OB=OD$。' },
    ],
    '$AC$ と $BD$ が同じ長さ、という意味ではない。**1本ずつが、まん中で分かれる**。',
  );
/** となり合う角：∠B を、AB のまん中のまわりに半回転させて、∠A のとなりに置く */
export function whyAdj(p: string, q: string, vp: string): Why {
  const g = turnPg(66),
    E: P2 = [g.A[0] - 62, g.A[1]];
  const L: LineSpec[] = [{ id: 'ex', a: g.A, b: E, help: true }];
  const wa = wedge(g.B, g.A, g.D),
    wb = wedge(g.A, g.B, g.C);
  const s = (n: number): Scene =>
    pgFig(g, {
      s: { AD: { par: 1 }, BC: { par: 1 } },
      lines: n ? L : [],
      angs: [{ id: 'a', w: wa, pen: 'a', v: '●' }, { id: 'b', w: wb, pen: 'c', v: '○' }, ...(n ? [{ id: 'b2', w: turnW(wb, 180, mid(g.A, g.B)), pen: 'c' as const, v: '○' }] : [])],
      alt: n ? '角 B と等しい錯角を、角 A のとなりにならべると、一直線になる図' : '平行四辺形 ABCD の、となり合う角 A と B',
    });
  return why(
    'なぜ、となり合う角の和は 180° なの？',
    '平行線の **錯角** を使って、1つの角をとなりへ写すと、**一直線** になる。',
    [
      { play: [s(0), s(1)], note: '●と○で、まっすぐな線。だから $180°$' },
      { lines: [eq(`${p}+${q}`, '180°'), eq(q, `180°-${vp}`)] },
    ],
    'となり合う角は「等しい」のではない。等しいのは、向かい合う角。',
  );
}
/** 錯角 */
export function whyAlt(par: string, p: string, q: string): Why {
  const A: P2 = [96, 132],
    B: P2 = [206, 46],
    O = mid(A, B);
  const w = dirW(A, -38, 0);
  const s = (n: number): Scene =>
    angleScene({
      h: 178,
      lines: [{ id: 'l', a: [30, 132], b: [310, 132], par: 1 }, { id: 'm', a: [30, 46], b: [310, 46], par: 1 }, { id: 't', a: A, b: B, ext: 26 }],
      angs: [{ id: 'p', w, pen: 'a', v: '●' }, ...(n ? [{ id: 'q', w: turnW(w, 180, O), pen: 'a' as const, v: '●' }] : [])],
      alt: n ? '平行線と、それに交わる直線。Z の形の位置にある2つの角が等しい' : '平行な2直線に、1本の直線が交わる図',
    });
  return why('なぜ、錯角は等しいの？', '平行な2直線に1本の直線が交わる図も、半回転させると **自分に重なる**。', [{ play: [s(0), s(1)], note: `${par} だから、${p} と ${q} は、この Z の形の位置にある` }], '錯角が等しいのは、2直線が **平行なときだけ**。平行四辺形では、向かい合う辺が平行だから使える。');
}
/** 平行四辺形の線と、点の名前（角を求める図の土台） */
export const pgLines = (g: Pg): LineSpec[] => [
  { id: 'AB', a: g.B, b: g.A },
  { id: 'DC', a: g.C, b: g.D },
  { id: 'AD', a: g.A, b: g.D },
  { id: 'BC', a: g.B, b: g.C },
];
export { nameAll, ptsOf, say };
