/* まとめ。動かせる図は3つ：円の上をすべる頂点・弧の長さのつまみ・円の内外へ動く点。 */
import { angleScene } from '../../figure/anglefig.ts';
import { dist } from '../../figure/geom.ts';
import { dotp } from '../../figure/scene.ts';
import type { Point } from '../../kit/theme.ts';
import { H, dirOf, figOf, polar, ring, segOf, specOf, wOf, wedge, type Geo, type P2, type Scene } from './ring.ts';
import { eq, say, vals } from './kitx.ts';
import { arcFrames, diaFrames, halfFrames, quadFrames, tanFig } from './whys.ts';

const O: P2 = [171, H / 2],
  R = 88;
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
const norm = (a: number): number => ((a % 360) + 360) % 360;
/** 円周の上を動く点 P。弧 AB（中心角 100°）は下にある */
function slideLab(a: number, half = 50): Geo {
  return ring({ A: 270 - half, B: 270 + half, P: a }, 'OA OB PA PB', { O: true, c: O, R, alt: '円 O の周の上の点 A、B、P' });
}
const slideScene = (a: number): Scene => {
  const g = slideLab(a);
  return figOf(g, [{ id: 'p', w: wOf(g, 'APB'), v: '50°', pen: 'e', bold: true }, { id: 'o', w: wOf(g, 'AOB'), v: '100°', pen: 'a' }], { arc: 'AB', els: [dotp('drag', g.P.P, { pen: 'e', r: 8 })], alt: '弧 AB に対する中心角は 100 度、円周角 APB は 50 度。点 P を動かしても変わらない' });
};
const arcScene = (c: number): Scene => {
  const g = slideLab(108, c / 2);
  const big = c > 180;
  return figOf(g, [{ id: 'p', w: wOf(g, 'APB'), v: `${c / 2}°`, pen: 'e', bold: true, ...(c === 180 ? { right: true } : {}) }, { id: 'o', w: wOf(g, big ? 'AOB!' : 'AOB'), v: `${c}°`, pen: 'a' }], { arc: 'AB', els: [dotp('dragB', g.P.B, { pen: 'b', r: 8 })], alt: `弧 AB に対する中心角は ${c} 度、円周角は ${c / 2} 度` });
};
/** 円の内外へ動く点 P。いつも、円の中心の真上から少し右の線の上 */
const DIR = 78;
const HA = 54;
function moveGeo(d: number): Geo {
  const c: P2 = [171, 104],
    r = 72;
  const g = ring({ A: 270 - HA, B: 270 + HA, C: 142 }, 'AB CA CB', { c, R: r, h: 236, alt: '円と、弧 AB に対する円周角 ACB' });
  const P = polar(c, (r * d) / 100, DIR);
  return { ...g, P: { ...g.P, P }, names: [...g.names, { p: P, v: 'P', from: [c[0], c[1] - 40] }], lines: [...g.lines, { id: 'PA', a: P, b: g.P.A, pen: 'e' }, { id: 'PB', a: P, b: g.P.B, pen: 'e' }] };
}
const seen = (g: Geo): number => {
  const w = wedge(g.P.A, g.P.P, g.P.B);
  return Math.round(w.a1 - w.a0);
};
const moveScene = (d: number): Scene => {
  const g = moveGeo(d);
  return angleScene(specOf(g, [{ id: 'c', w: wOf(g, 'ACB'), v: `${HA}°`, pen: 'a' }, { id: 'p', w: wOf(g, 'APB'), v: `${seen(g)}°`, pen: 'e', bold: true }], { arc: 'AB', els: [dotp('dragP', g.P.P, { pen: 'e', r: 8 })], alt: `円周角 ACB は ${HA} 度、点 P から見た角は ${seen(g)} 度` }));
};
const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));

export const points: Point[] = [
  {
    title: '円周角の定理',
    text: '円の周の一部が **弧**。弧 $AB$ の両はしと、中心 $O$ を結んでできる $∠AOB$ が **中心角**。円の周の上の点 $P$ と結んでできる $∠APB$ が **円周角**。\n1つの弧に対する **円周角は、どこから見ても同じ大きさ** で、その弧に対する **中心角の半分**。',
    lab: {
      params: [{ id: 'a', name: '点 P の場所', min: -34, max: 214, step: 2, init: 110, fmt: (v) => (v > 130 ? '左のほう' : v < 50 ? '右のほう' : '上のほう') }],
      scene: (v) => slideScene(v.a),
      say: () => '中心角 $#a{100°}$ の半分で、円周角 $∠APB$ は、いつも $#e{50°}$。$P$ がどこにあっても、変わらない。',
      drag: [{ id: 'drag', move: (p) => ({ a: ((q) => (q > 270 - 56 ? (q > 326 ? q - 360 : q > 270 ? -34 : 214) : q))(Math.round(norm(dirOf(O, p)) / 2) * 2) }) }],
      hint: '点 $P$ を、円の周の上ですべらせてみよう',
    },
    warn: '等しいのは、**同じ弧** に対する円周角だけ。どの弧を見ている角なのかを、いつもたしかめる。',
    ex: vals('cen', [100], ['p', 'in']),
  },
  {
    title: 'なぜ、半分になるの？',
    text: '直径を1本ひくと、**半径を2辺にもつ二等辺三角形** ができる。外角は、等しい2つの底角の和なので、底角の2倍。',
    play: halfFrames(110, 'in'),
    lines: [say('$#a{⌒{AB}}$ の中心角 ＝ $2×∠APB$'), eq('∠APB', '[1/2]∠AOB')],
    warn: '中心角から円周角は **半分**、円周角から中心角は **2倍**。逆にしないように。',
    ex: vals('cpf', [], ['in']),
  },
  {
    title: '直径と円周角',
    text: '半円の弧に対する円周角は、**いつも $90°$**。逆に、円周角が $90°$ なら、その弦は直径。',
    play: diaFrames(),
    warn: '問題文に「直径」とあったら、**直径の両はしと円の周の上の点** を結んで、直角を作ってみよう。',
    ex: vals('dia2', [35], ['a']),
  },
  {
    title: '弧の長さと円周角',
    text: '1つの円では、**円周角の大きさは、弧の長さに比例する**。弧が2倍なら円周角も2倍。円周ぜんぶの円周角は $180°$。',
    lab: {
      params: [{ id: 'c', name: '弧 AB の中心角', min: 40, max: 240, step: 10, init: 80, fmt: (v) => `${v}°` }],
      scene: (v) => arcScene(v.c),
      say: (v) => `弧は円周の $[${v.c / 10 / gcd(v.c / 10, 36)}/${36 / gcd(v.c / 10, 36)}]$。中心角は $#a{${v.c}°}$、円周角は、その半分の $#e{${v.c / 2}°}$。${v.c === 180 ? '**半円** なので、$90°$ になった。' : v.c > 180 ? '半円より長い弧では、円周角は $90°$ より大きい。' : ''}`,
      drag: [{ id: 'dragB', move: (p) => ({ c: clamp(Math.round((norm(dirOf(O, p) + 90 + 60) - 60) / 5) * 10, 40, 240) }) }],
      hint: 'つまみを動かして、弧を2倍、3倍にしてみよう',
    },
    warn: '比例するのは **弧** の長さ。**弦** の長さは、弧が2倍になっても2倍にはならない。',
    ex: vals('arc', [3, 4, 5], ['a']),
  },
  {
    title: '円周角の定理の逆',
    text: '2点 $C$、$P$ が直線 $AB$ の **同じ側** にあって、$∠ACB=∠APB$ なら、4点は **1つの円の周の上** にある。',
    lab: {
      params: [{ id: 'd', name: '中心からのきょり', min: 40, max: 170, step: 2, init: 134, fmt: (v) => `半径の${v / 100}倍` }],
      scene: (v) => moveScene(v.d),
      say: (v) => (v.d === 100 ? `$P$ は円の **周の上**。$∠APB=#e{${HA}°}$ で、円周角 $#a{∠ACB}$ と等しい。` : v.d < 100 ? `$P$ は円の **内側**。$∠APB=#e{${seen(moveGeo(v.d))}°}$ は、円周角 $#a{${HA}°}$ より **大きい**。` : `$P$ は円の **外側**。$∠APB=#e{${seen(moveGeo(v.d))}°}$ は、円周角 $#a{${HA}°}$ より **小さい**。`),
      drag: [{ id: 'dragP', move: (p) => ({ d: clamp(Math.round((dist([171, 104], p) / 72) * 50) * 2, 40, 170) }) }],
      hint: '点 $P$ を、円の内側や外側に動かしてみよう',
    },
    warn: '「**同じ側** にある」ことを、かならず先にたしかめる。',
    ex: vals('inv', [50, 50], ['same']),
  },
  {
    title: '円に内接する四角形',
    text: '4つの頂点が円の上にある四角形では、**向かい合う角の和は $180°$**。2つの角の中心角を合わせると、1周 $360°$ になるから。',
    play: quadFrames(70),
    warn: '平行四辺形とちがって、向かい合う角は「等しい」のではなく「たすと $180°$」。',
    ex: vals('quad', [70], ['opp']),
  },
  {
    title: '円の接線',
    text: '接線は、接点を通る半径に **垂直**。円の外の1点からひいた2本の接線の **長さは等しい**。',
    play: [tanFig(56, { angs: false }), tanFig(56), tanFig(56, { ticks: true })],
    lines: [eq('PA', 'PB'), eq('∠OAP', '∠OBP=90°')],
    warn: '接線を作図するときは、$PO$ を **直径** とする円をかいて、$90°$ を作る。',
    ex: vals('len', [8, 9, 7], ['a']),
  },
  {
    title: '円の中の相似な三角形',
    text: '弦が交わると、**同じ弧の円周角** と対頂角（または共通な角）で、相似な三角形ができる。長さは、対応する辺の比で求める。',
    fig: crossPic(),
    lines: [say('$△PAC∽△PDB$ → $PA:PD=PC:PB$')],
    warn: '証明では「$⌒{BC}$ に対する円周角は等しいから」のように、**どの弧か** を書く。',
    ex: vals('sim', [4, 6, 3], ['pd']),
  },
];
function crossPic(): Scene {
  const g = ring({ A: 165, C: 238, B: 350, D: 78 }, 'AB CD AC DB', { c: O, R, alt: '円の弦 AB と CD が点 P で交わる図。角 A と角 D、角 APC と角 DPB が等しい' });
  const [a, b, c, d] = ['A', 'B', 'C', 'D'].map((k) => g.P[k]);
  const den = (a[0] - b[0]) * (c[1] - d[1]) - (a[1] - b[1]) * (c[0] - d[0]);
  const t = ((a[0] - c[0]) * (c[1] - d[1]) - (a[1] - c[1]) * (c[0] - d[0])) / den;
  const P: P2 = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const g2: Geo = { ...g, P: { ...g.P, P }, names: [...g.names, { p: P, v: 'P' }] };
  return figOf(g2, [{ id: 'a', w: wOf(g2, 'BAC'), v: '●', pen: 'd' }, { id: 'd', w: wOf(g2, 'CDB'), v: '●', pen: 'd' }, { id: 'p', w: wOf(g2, 'APC'), v: '○', pen: 'c' }, { id: 'q', w: wOf(g2, 'DPB'), v: '○', pen: 'c' }], { lines: [segOf(g2.P, 'AC', { pen: 'a', w: 3 }), segOf(g2.P, 'DB', { pen: 'b', w: 3 })], alt: g.alt });
}
export { arcFrames };
