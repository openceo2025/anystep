/* まとめ（要点と、動かせる図） */
import { centroid, lerpP, triAngles, type P2 } from '../../figure/geom.ts';
import { ang, dotp, poly, seg, txt, type El, type Scene } from '../../figure/scene.ts';
import { paper, table } from '../../figure/chart.ts';
import { ctr, left, say } from '../../kit/line.ts';
import { answerOf } from '../../kit/proof.ts';
import type { Point } from '../../kit/theme.ts';
import { vals } from '../../kit/vals.ts';
import { def } from './defs.ts';
import { Nest, Twin, sheet, sideTag } from './fig.ts';
import { proofOf } from './special.ts';

/* ---- 1. 相似とは ---- */
const T0 = triAngles(62, 44, 10);
const TW = new Twin({ p: T0, q: T0.map((x): P2 => [x[0] * 1.5, x[1] * 1.5]), na: 'ABC', nb: 'DEF', turn: { deg: 90, flip: true } });
const mark = { alt: '相似な2つの三角形 ABC と DEF', angs: ['CAB', 'ABC', 'BCA', 'FDE', 'DEF', 'EFD'].map((a, i) => ({ a, n: (i % 3) + 1, pen: 'c' as const })) };
const sides = { ...mark, angs: [], labs: [{ s: 'AB', v: '6', pen: 'c' as const }, { s: 'DE', v: '9', pen: 'c' as const }, { s: 'BC', v: '4', pen: 'd' as const }, { s: 'EF', v: '#e{x}', pen: 'd' as const }] };

/* ---- 3. 倍率のつまみ ---- */
const O: P2 = [24, 40];
const V: P2[] = [[52, 42], [48, -6], [88, 6]];
const LEN = [6, 5, 7]; /* AB、BC、CA のおよその長さ（図の形に合わせた数） */
const nn = (x: number): string => String(Math.round(x * 100) / 100);
function zoom(k: number): Scene {
  const at = (m: number): P2[] => V.map((v): P2 => [O[0] + v[0] * m, O[1] + v[1] * m]);
  const P = at(1),
    R = at(k),
    g = centroid(P),
    h = centroid(R);
  const m = Math.max(1, k);
  const els: El[] = [
    ...V.map((v, i) => seg(`r${i}`, O, [O[0] + v[0] * m * 1.06, O[1] + v[1] * m * 1.06], { pen: 'g', dash: true, w: 1.6, enter: 'none' })),
    poly('p', P, { pen: 'a', fill: 0.2, w: 2.8, enter: 'none' }),
    poly('q', R, { pen: 'b', fill: 0.14, w: 2.8, enter: 'none' }),
    sideTag('lq', R[0], R[1], nn(LEN[0] * k), h, { pen: 'b', size: 14 }),
    dotp('O', O, { pen: 'e', r: 5 }),
    txt('vO', O, 'O', { dx: -13, dy: 6, pen: 'e', size: 15 }),
    ...R.map((x, i) => dotp(`d${i}`, x, { pen: 'b', r: i ? 3.5 : 6 })),
  ];
  if (k >= 1.5 || k <= 0.6) els.push(sideTag('lp', P[0], P[1], nn(LEN[0]), g, { pen: 'a', size: 14 }));
  els.push(txt('vA', R[0], k === 1 ? 'A' : 'A′', { dy: -14, pen: 'b', size: 15 }));
  return sheet(188, `点 O を中心に、三角形を ${k} 倍した図`, els);
}

/* ---- 4. DE // BC を動かす ---- */
const A4: P2 = [142, 196],
  B4: P2 = [60, 34],
  C4: P2 = [286, 34];
function slide(t: number): Scene {
  const u = t / 10,
    D = lerpP(A4, B4, u),
    E = lerpP(A4, C4, u);
  const ap = (o: P2, a: P2, b: P2, id: string): El => ang(id, a, o, b, { pen: 'c', r: 20, fill: 0.2 });
  return sheet(226, `三角形 ABC の辺 AB の上の点 D から、BC に平行な線 DE をひいた図。AD は ${t}、AB は 10`, [
    poly('big', [A4, B4, C4], { pen: 'b', fill: 0.12, w: 2.8, enter: 'none' }),
    poly('sm', [A4, D, E], { pen: 'a', fill: 0.22, w: 2.8, enter: 'none' }),
    ap(D, A4, E, 'aD'),
    ap(B4, A4, C4, 'aB'),
    dotp('D', D, { pen: 'e', r: 7 }),
    dotp('E', E, { pen: 'a', r: 4 }),
    txt('vA', A4, 'A', { dy: -13, size: 15 }),
    txt('vB', B4, 'B', { dx: -12, dy: 8, size: 15 }),
    txt('vC', C4, 'C', { dx: 12, dy: 8, size: 15 }),
    txt('vD', D, 'D', { dx: -16, dy: -5, pen: 'a', size: 15 }),
    txt('vE', E, 'E', { dx: 15, dy: -5, pen: 'a', size: 15 }),
    txt('lDE', lerpP(D, E, 0.5), nn(12 * u), { dy: 14, pen: 'a', size: 15, bold: true, box: true }),
    txt('lBC', lerpP(B4, C4, 0.5), '12', { dy: 14, pen: 'b', size: 15, bold: true, box: true }),
  ]);
}

/* ---- 5. 条件のくらべ表 ---- */
function compare(): Scene {
  const t = table('t', [['合同条件', '相似条件'], ['3組の辺', { v: '3組の辺の比', pen: 'e', bold: true }], ['2組の辺とその間の角', { v: '2組の辺の比とその間の角', pen: 'e', bold: true }], ['1組の辺とその両端の角', { v: '2組の角', pen: 'e', bold: true }]], { head: 'row', size: 12.5, rowH: 38, cols: [1, 1.08] });
  return paper(t.els, t.h, '合同条件と相似条件をくらべた表。相似条件では、「辺」が「辺の比」に変わっている。3つめは、角が2組だけでよい');
}

/* ---- 7. 直角三角形の3つの三角形 ---- */
const altPics = (): Scene[] => {
  const { q } = proofOf(def('alt'), 'sim');
  const N = new Nest(q.d);
  const alt = '角 A が直角の三角形 ABC に、垂線 AD をひいた図';
  return [N.scene({ alt }), N.scene({ alt: `${alt}。大きい三角形と、左の三角形`, tri: ['ABC', 'DBA'] }), N.scene({ alt: `${alt}。大きい三角形と、右の三角形`, tri: ['ABC', 'DAC'] }), N.scene({ alt: `${alt}。左の三角形と、右の三角形`, tri: ['DBA', 'DAC'] })];
};

/* ---- 8. 影 ---- */
function sun(): Scene {
  const g = 30;
  const tri = (x: number, w: number, h: number, id: string, pen: 'a' | 'b'): El[] => [
    seg(`${id}s`, [x - w * 0.35, g + h * 1.35], [x + w, g], { pen: 'e', w: 2.2, dash: true, enter: 'none' }),
    poly(id, [[x, g + h], [x, g], [x + w, g]], { pen, fill: 0.2, w: 2.8, enter: 'none' }),
    ang(`${id}a`, [x, g + h], [x + w, g], [x, g], { pen: 'c', r: 20, fill: 0.25 }),
    ang(`${id}r`, [x, g + h], [x, g], [x + w, g], { pen: 'd', right: true, r: 10 }),
  ];
  return sheet(196, '棒と木に、平行な太陽の光が当たって、影ができている図。2つの直角三角形は相似', [seg('gr', [8, g], [335, g], { pen: 'g', w: 2.2, enter: 'none' }), ...tri(52, 48, 40, 'p', 'a'), ...tri(170, 138, 115, 'q', 'b'), txt('tp', [76, 14], '棒の影', { pen: 'a', size: 13 }), txt('tq', [240, 14], '木の影', { pen: 'b', size: 13 })]);
}

/* ---- 9. いつも相似 ---- */
function always(): Scene {
  const t = table('t', [['いつも相似', 'そうとはかぎらない'], [{ v: '円', pen: 'c' }, { v: '長方形', pen: 'e' }], [{ v: '正方形', pen: 'c' }, { v: 'ひし形', pen: 'e' }], [{ v: '正三角形', pen: 'c' }, { v: '二等辺三角形', pen: 'e' }], [{ v: '直角二等辺三角形', pen: 'c' }, { v: '直角三角形', pen: 'e' }]], { head: 'row', size: 13.5, rowH: 33 });
  return paper(t.els, t.h, 'いつも相似な図形は、円、正方形、正三角形、直角二等辺三角形。長方形、ひし形、二等辺三角形、直角三角形は、そうとはかぎらない');
}
const form = answerOf(proofOf(def('alt'), 'sim').q.proof!).map((s) => say(s));

export const points: Point[] = [
  {
    title: '相似とは',
    text: '形を変えずに、大きくしたり小さくしたりした図形は、もとの図形と **相似** である。記号 $∽$ で表す。\n回しても、裏返しても、形が同じなら相似。',
    lines: [ctr('#a{△ABC}∽#b{△DEF}')],
    play: [TW.first(mark), TW.align(mark)(0.5), TW.even(mark), TW.one(mark)],
    warn: '頂点は、**対応する順** に書く。アルファベットの順ではない。',
    ex: vals('name', [], ['e', 'f', 'd']),
  },
  {
    title: '相似比と、比の式',
    text: '対応する辺の比は、どこでくらべても同じ。この比を **相似比** という。対応する角は、それぞれ等しい。\n比の式は2通り作れて、どちらでも同じ答えになる。',
    lines: [left('"図形どうし："6:9=4:x'), left('"となり合う辺："6:4=9:x'), ctr('6×x=9×4、x=6')],
    fig: TW.even(sides),
    warn: '左が「小さいほう：大きいほう」なら、右も同じ順にする。片方だけ逆にしないこと。',
    ex: vals('rat', [6, 9, 4], ['bc', 'pair']),
  },
  {
    title: '相似の中心と、拡大・縮小',
    text: '点 $O$ と頂点を通る線の上で、**$O$ からの長さ** を、どれも同じ数だけ何倍かすると、相似な図形がかける。$O$ を **相似の中心** という。',
    lab: {
      params: [{ id: 'k', name: '倍率', min: 0.5, max: 3, step: 0.1, init: 2, fmt: (v) => `${nn(v)}倍` }],
      scene: ({ k }) => zoom(Math.round(k * 10) / 10),
      say: ({ k }) => (Math.round(k * 10) === 10 ? '$1$ 倍だと、**ぴったり重なる**。相似比 $1:1$ は、合同' : `$OA′$ は $OA$ の $${nn(k)}$ 倍。$A′B′=6×${nn(k)}=${nn(6 * k)}$。角の大きさは変わらない`),
      drag: [{ id: 'd0', move: (p) => ({ k: Math.min(3, Math.max(0.5, Math.round((((p[0] - O[0]) * V[0][0] + (p[1] - O[1]) * V[0][1]) / (V[0][0] ** 2 + V[0][1] ** 2)) * 10) / 10)) }) }],
      hint: '点 $A′$ を、線にそって動かしてみよう。形は変わるかな',
    },
    warn: '長さは、頂点 $A$ からではなく、**中心 $O$ から** はかる。',
    ex: vals('cen', [2, 3, 4, 3], ['same']),
  },
  {
    title: '平行線がつくる相似',
    text: '$DE//BC$ なら、同位角が等しいので $△ADE∽△ABC$。点 $D$ をどこに動かしても、2つの三角形は相似のまま。',
    lab: {
      params: [{ id: 't', name: '$AD$', min: 3, max: 9, step: 0.5, init: 5, fmt: (v) => nn(v) }],
      scene: ({ t }) => slide(t),
      say: ({ t }) => `$AD:AB=${nn(t)}:10$、$DE:BC=${nn(1.2 * t)}:12$。どちらも **同じ比**（$${nn(t / 10)}$ 倍）`,
      drag: [{ id: 'D', move: (p) => ({ t: Math.min(9, Math.max(3, Math.round(((A4[1] - p[1]) / (A4[1] - B4[1])) * 20) / 2)) }) }],
      hint: '点 $D$ を動かして、2つの比をくらべてみよう',
    },
    warn: '$AD:DB$ と $DE:BC$ は、同じ比ではない。三角形の辺ぜんたい $AB$ でくらべる。',
    ex: vals('para', [6, 9, 12], ['ab', 'bc']),
  },
  {
    title: '三角形の相似条件は3つ',
    text: '次の **どれか1つ** が言えれば、2つの三角形は相似。合同条件とくらべると、「辺」が **「辺の比」** に変わっている。',
    lines: [say('1．**3組の辺の比** がすべて等しい'), say('2．**2組の辺の比とその間の角** がそれぞれ等しい'), say('3．**2組の角** がそれぞれ等しい')],
    fig: compare(),
    warn: '角は、比をくらべた2つの辺の **間の角**。四角形には使えない。',
    ex: vals('cond', [6, 8, 50, 12, 9, 50], ['s0', 's2', 'a0', 's0', 's1', 'a1']),
  },
  {
    title: '相似の証明の書き方',
    text: '**①** 2つの三角形を書く\n**②** 等しい角を2組、理由をつけて書く\n**③** 相似条件を書く\n**④** $∽$ で、対応する順に書く\n$∠A=90°$ の三角形 $ABC$ に垂線 $AD$ をひいた図なら、こう書ける。',
    lines: form,
    fig: altPics()[1],
    warn: '辺の比が分からないときは、角をさがす。共通な角、対頂角、平行線の同位角と錯角、$90°$ からひいた角など。',
    ex: vals('pf', [], ['alt', 'sim']),
  },
  {
    title: '直角三角形の中の、3つの相似',
    text: '直角の頂点から垂線をひくと、大・左・右の3つの三角形が、**ぜんぶ相似** になる。対応する辺の比から、2乗の式が作れる。',
    lines: [ctr('AB^2=BD×BC'), ctr('AC^2=CD×CB'), ctr('AD^2=BD×CD')],
    play: altPics(),
    warn: '重なったまま考えずに、三角形を取り出して、向きをそろえてかきなおす。',
    ex: vals('alt2', [4, 9], ['ad']),
  },
  {
    title: '影や縮図で、高さをはかる',
    text: '太陽の光は **平行** なので、同じ時刻の「物と影」の三角形は、どれも相似。直接はかれない長さも、比で求められる。\n縮図では、角はそのまま、長さだけを同じ割合で縮める。',
    lines: [ctr('"棒":"棒の影"="木":"木の影"')],
    fig: sun(),
    warn: "目の高さから見上げたときは、さいごに **目の高さをたす**。$'m'$ と $'cm'$ も、そろえること。",
    ex: vals('shad', [1, '1.5', 12], ['tree']),
  },
  {
    title: 'いつも相似な図形・特別な比',
    text: '1つの長さで形が決まる図形は、いつも相似。長方形は、角がぜんぶ $90°$ でも、細長さが変えられるので、そうとはかぎらない。\n半分に切っても相似な長方形の辺の比 $1:√{2}$ を **白銀比**、正方形を切り取った残りが相似になる比 $1:[1+√{5}/2]$ を **黄金比** という。',
    fig: always(),
    warn: '「角が等しいから相似」と言えるのは、三角形だけ。',
    ex: vals('paper', [1], ['c2']),
  },
];
