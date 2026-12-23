/* 等積変形：四角形・五角形を三角形にする、折れた境界線を直す、面積を2等分する直線（trans）。 */
import type { LineSpec } from '../../figure/anglefig.ts';
import { add, meet, sub as minus } from '../../figure/geom.ts';
import { dotp, type Scene } from '../../figure/scene.ts';
import { eq, say } from '../../kit/line.ts';
import type { KitSolution, Why } from '../../kit/theme.ts';
import { rOpt, vals } from '../../kit/vals.ts';
import type { Builder } from '../../kit/build.ts';
import { af, whyRail, type Af, type AfOpt, type Pts } from './area.ts';
import { G_AREA, lerpP, mid, type P2, type Sub } from './base.ts';
import { choose, steps, why } from './kitx.ts';

type Tk = 'q4' | 'q5' | 'bd' | 'hq' | 'ht';
interface TrP {
  k: Tk;
  z: number;
}
const TT: Record<Tk, { t: string; ask: string; goal: string }> = {
  q4: { t: '四角形 ABCD → 三角形 ABE', ask: '四角形 $ABCD$ と面積の等しい $△ABE$ をかこう。点 $E$ は、辺 $BC$ を $C$ のほうへのばした直線の上にとる。', goal: '四角形と面積の等しい三角形をかく' },
  q5: { t: '五角形 ABCDE → 三角形 AFG', ask: '五角形 $ABCDE$ と面積の等しい $△AFG$ をかこう。点 $F$、$G$ は、辺 $CD$ をのばした直線の上にとる。', goal: '五角形と面積の等しい三角形をかく' },
  bd: { t: '折れ曲がった土地の境界線', ask: '土地が、折れ線 $ABC$ で **ア** と **イ** に分かれている。どちらの面積も変えずに、点 $A$ を通る1本の **まっすぐな境界線** に直そう。', goal: 'まっすぐな境界線に直す' },
  hq: { t: '四角形を、頂点 A を通る直線で2等分', ask: '四角形 $ABCD$ の面積を、頂点 $A$ を通る直線で **2等分** しよう。', goal: 'A を通って面積を2等分する直線をひく' },
  ht: { t: '三角形を、辺 BC 上の点 P を通る直線で2等分', ask: '$△ABC$ の面積を、辺 $BC$ の上の点 $P$ を通る直線で **2等分** しよう。', goal: 'P を通って面積を2等分する直線をひく' },
};
/** 点 p を通り、a→b に平行な直線と、直線 c–d の交点 */
const parMeet = (p: P2, a: P2, b: P2, c: P2, d: P2): P2 => meet(p, add(p, minus(b, a)), c, d)!;
export function trGeo(k: Tk, z: number): Pts {
  if (k === 'q4' || k === 'hq') {
    const [A, B, C, D] = ([
      [[92, 176], [28, 36], [168, 36], [204, 118]],
      [[120, 180], [30, 36], [176, 36], [212, 100]],
      [[70, 172], [34, 36], [158, 36], [196, 132]],
    ] as [P2, P2, P2, P2][])[z];
    const E = parMeet(D, A, C, B, C);
    return { A, B, C, D, E, ...(k === 'hq' ? { M: mid(B, E) } : {}) };
  }
  if (k === 'q5') {
    const [A, B, C, D, E] = ([
      [[168, 184], [84, 118], [118, 36], [212, 36], [252, 114]],
      [[160, 184], [90, 100], [112, 36], [210, 36], [262, 126]],
      [[182, 184], [80, 126], [128, 36], [220, 36], [262, 104]],
    ] as [P2, P2, P2, P2, P2][])[z];
    return { A, B, C, D, E, F: parMeet(B, A, C, C, D), G: parMeet(E, A, D, C, D) };
  }
  if (k === 'bd') {
    const [A, B, C] = ([
      [[150, 180], [206, 112], [132, 34]],
      [[190, 180], [118, 104], [206, 34]],
      [[132, 180], [204, 96], [176, 34]],
    ] as [P2, P2, P2][])[z];
    return { A, B, C, D: parMeet(B, A, C, [0, 34], [343, 34]) };
  }
  const [A, B, C, r] = ([
    [[140, 182], [34, 36], [306, 36], 0.7],
    [[196, 182], [34, 36], [306, 36], 0.74],
    [[110, 182], [34, 36], [306, 36], 0.66],
  ] as [P2, P2, P2, number][])[z];
  const M = mid(B, C),
    P = lerpP(B, C, r);
  return { A, B, C, M, P, Q: parMeet(M, A, P, A, B) };
}
const ease = (t: number): number => (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t));
/** 点 p を通る、方向 d の直線（紙の中だけ） */
function longLine(id: string, p: P2, q: P2, k0: number, k1: number, o: Partial<LineSpec>): LineSpec {
  return { id, a: lerpP(p, q, k0), b: lerpP(p, q, k1), ...o };
}
const COM = why('なぜ、図形を三角形に直すの？', '三角形なら、**底辺と高さ** だけで面積が分かる。くらべたり、2等分したりしやすい。', [{ text: '頂点を1つ、面積を変えずに動かして、**角の数を1つへらす** のが等積変形。' }], '動かしてよいのは、**底辺に平行な線の上** だけ。');
const whyRest = (keep: string, was: string, now: string): Why => why('なぜ、もとの面積と同じなの？', '**変わらない部分** に、**面積の等しい部分** をたしているから。', [{ lines: [eq('"もと"', `△${keep}+△${was}`), eq('"新しい図形"', `△${keep}+△${now}`)], note: `$△${was}=△${now}$ なので、合計も同じ` }], '形が変わっても、合計の面積は変わらない。');

/** 頂点 v を、x→y に平行な線の上で w まで動かす3手（平行線をひく → 交点をとる → 面積が等しい） */
interface Slide {
  g: Af;
  v: string;
  w: string;
  /** 動いた先の点 */
  W: P2;
  x: string;
  y: string;
  /** 交点をとる直線の言い方 */
  on: string;
  onNo: [string, string][];
  parNo: [string, string][];
  T: AfOpt['T'];
  hi: AfOpt['hi'];
  names: Pts;
  add: LineSpec[];
  short?: boolean;
  /** 三角形の名前（前・後）。たし算の式と、同じ名前にそろえるとき */
  tn?: [string, string];
}
function slide3(b: Builder, s: Slide, last: Scene): Scene {
  const P = { ...s.g.P, ...s.names, [s.w]: s.W };
  const V = P[s.v],
    W = P[s.w],
    X = P[s.x],
    Y = P[s.y];
  const rail = longLine('rail' + s.v, V, W, -0.25, 1.25, { pen: 'b', w: 2.8, par: 1, parAt: 0.94, dash: true });
  const diag: LineSpec = { id: 'dg' + s.v, a: X, b: Y, pen: 'b', w: 4, par: 1, parAt: 0.3 };
  /* 向きをそろえる（印の > が、同じ向きになるように） */
  if ((W[0] - V[0]) * (Y[0] - X[0]) + (W[1] - V[1]) * (Y[1] - X[1]) < 0) [diag.a, diag.b] = [Y, X];
  const f1 = af(s.g, { alt: `${s.v} を通り、${s.x}${s.y} に平行な直線をひいてある`, T: s.T, hi: s.hi, names: s.names, add: [...s.add, diag, rail] }, last);
  b.add(say(`$${s.v}$ を通り、$#b{${s.x}${s.y}}$ に **平行な直線** をひく`), {
    label: '平行な直線をひく',
    goal: `頂点 ${s.v} を動かしてよい線をひく`,
    desc: `$△${s.tn?.[0] ?? s.x + s.y + s.v}$ の底辺を $${s.x}${s.y}$ とみる。底辺に平行な線の上なら、頂点 $${s.v}$ を動かしても面積は変わらない`,
    fig: f1,
    quiz: choose(`$${s.v}$ を通る直線は、どの線に平行にひく？`, `底辺にする $${s.x}${s.y}$`, s.parNo),
    why: s.short ? why('なぜ、1つずつ動かすの？', '2つの頂点を同時に動かすと、**面積が変わっていないか** を、たしかめられないから。', [{ text: '左は終わったので、こんどは右。底辺を $AD$ にかえて、**同じ手順** をくり返す。' }], '底辺がかわったら、ひく平行線の向きも変わる。') : whyRail(`${s.x}${s.y}`, `$${s.v}$ を通る平行線`),
  });
  const T2: AfOpt['T'] = [...(s.T ?? []).filter((t) => t[3] !== 'mv'), [[X, Y, W], 'e', 0.24, 'mv']];
  const names = { ...s.names, [s.w]: W };
  const f2 = af(s.g, { alt: `頂点 ${s.v} を、${s.x}${s.y} に平行な直線の上で、${s.w} まで動かして、三角形 ${s.x}${s.y}${s.w} ができている`, T: T2, hi: s.hi, names, add: [...s.add, diag, rail, { id: 'n1' + s.v, a: X, b: W, pen: 'e', w: 3 }] }, f1);
  const base = s;
  b.add(say(`平行な直線と、${s.on}の **交点** を $#e{${s.w}}$ とする`), {
    label: '交点をとる',
    goal: `頂点 ${s.v} を、${s.w} まですべらせる`,
    desc: `頂点を $${s.v}$ から $${s.w}$ へ、平行線の上を動かす。${s.on}の上に来たので、角が1つへる`,
    fig: f2,
    tween: (t) => {
      const q = lerpP(V, W, ease(t));
      return af(base.g, { T: [...(base.T ?? []).filter((u) => u[3] !== 'mv'), [[X, Y, q], 'e', 0.24, 'mv']], hi: base.hi, names: base.names, add: [...base.add, diag, rail, { id: 'n1' + base.v, a: X, b: q, pen: 'e', w: 3 }, { id: 'n2' + base.v, a: Y, b: q, pen: 'e', w: 2 }], els: [dotp('mvp', q, { pen: 'e', r: 5 })] });
    },
    ms: 2400,
    quiz: choose(`交点 $${s.w}$ は、どの直線の上にとる？`, s.on, s.onNo),
    why: s.short ? undefined : why('なぜ、そこで止めるの？', '3つの点が **一直線** にならぶと、そこには角ができない。だから、**角が1つへる**。', [{ fig: f2, note: `$${s.w}$ は、底の線の上にある` }], '平行線の上なら、どこで止めても面積は同じ。でも、角がへるのは、ここだけ。'),
  });
  b.add(eq(`△${s.tn?.[0] ?? s.x + s.y + s.v}`, `#e{△${s.tn?.[1] ?? s.x + s.y + s.w}}`), {
    label: '面積は等しい',
    goal: '動かす前と、動かした後をくらべる',
    desc: `$${s.v}${s.w}//${s.x}${s.y}$ だから、底辺 $${s.x}${s.y}$ が共通で高さが等しい`,
    fig: af(s.g, { alt: `三角形 ${s.x}${s.y}${s.v} と三角形 ${s.x}${s.y}${s.w} が、底辺 ${s.x}${s.y} の上に重なっている`, T: [...(s.T ?? []).map((t) => (t[3] === 'mv' ? ([t[0], 'b', 0.2, 'was'] as const) : t)), [[X, Y, W], 'e', 0.24, 'mv']], hi: s.hi, names, add: [...s.add, diag, rail, { id: 'n1' + s.v, a: X, b: W, pen: 'e', w: 3 }] }, f2),
  });
  return f2;
}

const geoAf = (P: Pts, ks: string, L: string[], alt: string, from?: Pts): Af => ({ h: 208, P: Object.fromEntries([...ks].map((n) => [n, P[n]])), L, alt, ...(from ? { from } : {}) });
const EXT = (id: string, y: number): LineSpec => ({ id, a: [8, y], b: [335, y], pen: 'g', w: 1.8 });
function baseGeo(p: TrP): Af {
  const P = trGeo(p.k, p.z);
  if (p.k === 'q4' || p.k === 'hq') return geoAf(P, 'ABCD', ['AB', 'BC', 'CD', 'DA'], '四角形 ABCD');
  if (p.k === 'q5') return geoAf(P, 'ABCDE', ['AB', 'BC', 'CD', 'DE', 'EA'], '五角形 ABCDE');
  if (p.k === 'bd') return geoAf(P, 'ABC', ['AB', 'BC'], '上と下のふちが平行な土地が、折れ線 ABC で、左のアと右のイに分かれている図', { A: [P.A[0], 120], C: [P.C[0], 100], B: mid(P.A, P.C) });
  return geoAf(P, 'ABCP', ['AB', 'BC', 'CA'], '三角形 ABC と、辺 BC の上の点 P');
}
const FY = 180,
  GY = 34;
/** 土地の図：わくと、ア・イの色 */
function landOpt(cut: P2[]): Pick<AfOpt, 'T' | 'add' | 'names'> {
  return {
    T: [
      [[[14, FY], ...cut, [14, GY]], 'a', 0.16, 'la'],
      [[[329, FY], ...cut, [329, GY]], 'c', 0.14, 'lb'],
    ],
    add: [
      { id: 'ft', a: [14, FY], b: [329, FY] },
      { id: 'fb', a: [14, GY], b: [329, GY] },
      { id: 'fl', a: [14, GY], b: [14, FY] },
      { id: 'fr', a: [329, GY], b: [329, FY] },
    ],
  };
}
/* 文字は、直す前も後も同じ所に置く */
const LET: Pts = { ア: [52, 74], イ: [292, 74] };
export function trFig(p: TrP): Scene {
  const g = baseGeo(p);
  if (p.k === 'bd') return land(g, [g.P.A, g.P.B, g.P.C], {});
  return af(g, { ...(p.k === 'ht' ? { els: [dotp('pp', g.P.P, { pen: 'e', r: 4.5 })] } : { T: [[[...(p.k === 'q5' ? 'ABCDE' : 'ABCD')].map((n) => g.P[n]), 'a', 0.14]] }) });
}
function land(g: Af, cut: P2[], o: AfOpt, prev?: Scene | null): Scene {
  const L = landOpt(cut),
    n = LET;
  const s = af(g, { ...o, T: [...L.T!, ...(o.T ?? [])], add: [...L.add!, ...(o.add ?? [])], els: [...(o.els ?? []), { k: 'txt', id: 'ta', p: n['ア'], v: '"ア"', size: 18, bold: true, pen: 'a' }, { k: 'txt', id: 'ti', p: n['イ'], v: '"イ"', size: 18, bold: true, pen: 'c' }] }, prev);
  return s;
}

function solveQ(p: TrP): KitSolution {
  const b = steps(),
    P = trGeo(p.k, p.z),
    g = baseGeo(p),
    five = p.k === 'q5',
    y = P.C[1];
  let last = trFig(p);
  b.start(say(five ? '五角形 → 四角形 → 三角形' : '四角形 → 三角形'), { label: '問題の図', goal: TT[p.k].goal, desc: `面積を変えずに、角の数を **1つずつ** へらしていく${p.k === 'hq' ? '。三角形に直せば、2等分しやすい' : ''}`, fig: last, why: COM });
  const ext = EXT('ext', y);
  const sh = (alt: string, T: AfOpt['T'], a: LineSpec[] = [], names: Pts = {}): Scene => (last = af(g, { alt, T, add: [ext, ...a], names }, last));
  if (!five) {
    sh('対角線 AC で、三角形 ABC と三角形 ACD に分けてある', [['ABC', 'a', 0.2, 'keep'], ['ACD', 'b', 0.24, 'mv']], [{ id: 'dgD', a: P.A, b: P.C, pen: 'b', w: 4 }]);
    b.add(say('四角形 $ABCD$ ＝ $#a{△ABC}$ ＋ $#b{△ACD}$'), { label: '対角線で分ける', goal: '動かす頂点を決めて、三角形に分ける', desc: '$△ABC$ は **そのまま**。頂点 $D$ をふくむ $△ACD$ だけを、形を変えて動かす', fig: last, quiz: choose(p.k === 'hq' ? '$A$、$B$ を残して三角形に直す。どの対角線で分ける？' : '$A$、$B$ を残したい。どの対角線で分ける？', '$AC$', [['$BD$', '$BD$ で分けると、$A$ か $C$ を動かすことになるよ。動かしたいのは、どの頂点かな？'], ['どちらでもよい', '残したいのは $A$ と $B$。動かす頂点だけを、切りはなせる線をえらぼう']]) });
    last = slide3(b, { g, v: 'D', w: 'E', W: P.E, x: 'A', y: 'C', on: '辺 $BC$ の延長', onNo: [['辺 $CD$ の延長', '$D$ は、その直線の上にもういるね。三角形にするには、$B$、$C$ と一直線にしたいよ'], ['辺 $AB$ の延長', '$A$、$B$、$E$ が一直線になると、三角形ができないよ']], parNo: [['底の辺 $BC$', '$BC$ に平行に動かすと、$△ACD$ の高さは変わらないかな？ 底辺は $AC$ だよ'], ['辺 $AB$', '$△ACD$ の辺ではないよ。動かさない2点 $A$、$C$ を結ぶ線を見よう']], T: [['ABC', 'a', 0.2, 'keep'], ['ACD', 'b', 0.24, 'mv']], hi: {}, names: {}, add: [ext] }, last);
    const tri: LineSpec[] = [{ id: 'n1D', a: P.A, b: P.E, pen: 'e', w: 4 }, { id: 'eb', a: P.B, b: P.E, pen: 'e', w: 4 }, { id: 'ea', a: P.A, b: P.B, pen: 'e', w: 4 }];
    sh('面積の等しい三角形 ABE が、重ねてかいてある', [[[P.A, P.B, P.E], 'e', 0.2, 'mv']], tri, { E: P.E });
    b.add([eq('"四角形"ABCD', '#a{△ABC}+#b{△ACD}'), eq('', '#a{△ABC}+#e{△ACE}=△ABE')], { label: 'もとの三角形とたす', goal: '四角形と、新しい三角形をくらべる', desc: '$△ACD$ を $△ACE$ に取りかえても、合計は同じ。**四角形が三角形になった**', fig: last, quiz: choose('四角形 $ABCD$ と面積の等しい三角形は？', '$△ABE$', [['$△ACE$', 'これは、$△ACD$ と等しい三角形。残しておいた $△ABC$ もたそう'], ['$△DBE$', '頂点 $D$ は、$E$ に動かしたね。残っている頂点は、どれかな？']]), why: whyRest('ABC', 'ACD', 'ACE') });
    if (p.k === 'q4') return b.done({ answer: '$△ABE$（$DE//AC$、$E$ は $BC$ の延長の上）', check: '重なっていない所をくらべると、へった三角形とふえた三角形が、同じ面積になっている。', doneGoal: '三角形に直せた' });
    sh('BE の中点 M と A を結んで、三角形 ABE を2つに分けてある', [[[P.A, P.B, P.M], 'a', 0.24, 'h1'], [[P.A, P.M, P.E], 'c', 0.18, 'h2']], [{ id: 'q1', a: P.B, b: P.M, pen: 'b', w: 5, tick: 1 }, { id: 'q2', a: P.M, b: P.E, pen: 'b', w: 5, tick: 1 }, { id: 'am', a: P.A, b: P.M, pen: 'e', w: 4.5 }, { id: 'n1D', a: P.A, b: P.E, pen: 'e', w: 2 }], { E: P.E, M: P.M });
    b.add(say('$BE$ の **中点** を $#e{M}$ とする'), { label: '三角形を2等分する', goal: '△ABE を、A を通る直線で2等分する', desc: '$BM=ME$ なら、底辺の長さが同じで、頂点 $A$ が共通。面積は半分ずつ', fig: last, quiz: choose('$△ABE$ を $A$ を通る直線で2等分するには？', '$BE$ の中点を通る', [['$BC$ の中点を通る', '2等分したいのは $△ABE$。底辺は、どこからどこまで？'], ['$∠A$ の二等分線をひく', '角を2等分しても、底辺が2等分されるとはかぎらないよ']]), why: why('なぜ、中点を通ると2等分なの？', '**底辺の長さが同じ** で、**高さも同じ** だから。', [{ fig: last }], '底辺は $BC$ ではなく、$BE$。まちがえやすいので注意。') });
    last = af(g, { alt: '直線 AM で、2つに分けてある', T: [[[P.A, P.B, P.M], 'a', 0.26, 'h1'], [[P.A, P.M, P.C, P.D], 'c', 0.2, 'h2']], add: [{ id: 'am', a: P.A, b: P.M, pen: 'e', w: 5 }], names: { M: P.M } }, last);
    b.add([eq('△ABM', '△ABE÷2'), say('$=$ 四角形 $ABCD$ の **半分**')], { label: 'もとの四角形にもどす', goal: '四角形の中で、面積をたしかめる', desc: '$△ABE$ の半分は、四角形の半分。残りの部分も、もう半分になっている', fig: last, quiz: choose('四角形 $ABCD$ の面積を2等分する直線は？', '直線 $AM$', [['直線 $AC$', '$△ABC$ と $△ACD$ の面積は、等しいとはかぎらないよ'], ['直線 $AE$', '$AE$ は、四角形の外を通っているよ']]) });
    return b.done({ answer: '直線 $AM$（$DE//AC$ となる $E$ を $BC$ の延長の上にとり、$M$ は $BE$ の中点）', check: '$△ABM$ は四角形の中にあり、面積は $△ABE$ の半分。残りの四角形 $AMCD$ も、全体から半分をひいた残りなので、半分。', doneGoal: '面積を2等分できた' });
  }
  /* 五角形 */
  sh('対角線 AC と AD で、3つの三角形に分けてある', [['ACD', 'a', 0.2, 'keep'], ['ABC', 'b', 0.24, 'mv'], ['ADE', 'd', 0.2, 'mvE']], [{ id: 'dgB', a: P.A, b: P.C, pen: 'b', w: 4 }, { id: 'dgE', a: P.A, b: P.D, pen: 'd', w: 4 }]);
  b.add(say('五角形 ＝ $#b{△ABC}$ ＋ $#a{△ACD}$ ＋ $#d{△ADE}$'), { label: '対角線で分ける', goal: '3つの三角形に分ける', desc: '$△ACD$ は **そのまま**。左の $B$ と、右の $E$ を、1つずつ動かす', fig: last, quiz: choose('$A$、$C$、$D$ を残したい。どの対角線で分ける？', '$AC$ と $AD$', [['$BE$ と $BD$', '残したい3点 $A$、$C$、$D$ を結ぶ線をえらぼう'], ['$BD$ と $CE$', '残したい3点 $A$、$C$、$D$ を結ぶ線をえらぼう']]) });
  last = slide3(b, { g, v: 'B', w: 'F', tn: ['ABC', 'AFC'], W: P.F, x: 'A', y: 'C', on: '直線 $CD$ ', onNo: [['直線 $BC$', '$B$ は、その直線の上にもういるね。$C$、$D$ と一直線にしたいよ'], ['直線 $AE$', '底の線にそろえると、角がへるよ']], parNo: [['底の辺 $CD$', '$△ABC$ の底辺は、$AC$ とみているよ'], ['辺 $AE$', '$△ABC$ の辺ではないよ。動かさない2点を結ぶ線を見よう']], T: [['ACD', 'a', 0.2, 'keep'], ['ABC', 'b', 0.24, 'mv'], ['ADE', 'd', 0.2, 'mvE']], hi: {}, names: {}, add: [ext] }, last);
  last = slide3(b, { g, v: 'E', w: 'G', W: P.G, x: 'A', y: 'D', on: '直線 $CD$ ', onNo: [['直線 $DE$', '$E$ は、その直線の上にもういるね。$C$、$D$ と一直線にしたいよ'], ['直線 $AF$', '$F$ と同じように、底の線の上にそろえよう']], parNo: [['直線 $AC$', 'それは、左がわの三角形の底辺。こんどは $△ADE$ を動かすよ'], ['底の辺 $CD$', '$△ADE$ の底辺は、$AD$ とみているよ']], T: [['ACD', 'a', 0.2, 'keep'], [[P.A, P.C, P.F], 'b', 0.22, 'doneF'], ['ADE', 'd', 0.24, 'mv']], hi: {}, names: { F: P.F }, add: [ext], short: true }, last);
  sh('面積の等しい三角形 AFG が、重ねてかいてある', [[[P.A, P.F, P.G], 'e', 0.2, 'mv']], [{ id: 'x1', a: P.A, b: P.F, pen: 'e', w: 4 }, { id: 'x2', a: P.F, b: P.G, pen: 'e', w: 4 }, { id: 'x3', a: P.G, b: P.A, pen: 'e', w: 4 }], { F: P.F, G: P.G });
  b.add([eq('"五角形"', '#b{△ABC}+#a{△ACD}+#d{△ADE}'), eq('', '#b{△AFC}+#a{△ACD}+#d{△ADG}'), eq('', '#e{△AFG}')], { label: '3つをたす', goal: '五角形と、新しい三角形をくらべる', desc: '左も右も、面積の等しい三角形に取りかえた。**五角形が三角形になった**', fig: last, quiz: choose('五角形 $ABCDE$ と面積の等しい三角形は？', '$△AFG$', [['$△ACD$', 'これは、動かさなかった部分だけだよ'], ['$△AFD$', '右の $△ADE$ のぶんも、たそう']]), why: whyRest('ACD', 'ABC', 'AFC') });
  return b.done({ answer: '$△AFG$（$BF//AC$、$EG//AD$、$F$、$G$ は直線 $CD$ の上）', check: '五角形 → 四角形 $AFDE$ → 三角形 $AFG$ と、面積を変えずに、角が1つずつへっている。', doneGoal: '三角形に直せた' });
}
function solveBd(p: TrP): KitSolution {
  const b = steps(),
    P = trGeo('bd', p.z),
    g = baseGeo(p);
  const cut0 = [P.A, P.B, P.C];
  let last = trFig(p);
  b.start(say('折れ線 $ABC$ → まっすぐな線 $AD$'), { label: '問題の図', goal: TT.bd.goal, desc: 'アとイの面積を変えないで、境界線を **1本の線** にしたい。上のふちの点 $A$ は、そのまま', fig: last });
  const ac: LineSpec = { id: 'dg', a: P.A, b: P.C, pen: 'b', w: 4 };
  last = land(g, cut0, { alt: 'A と C を結んで、三角形 ABC ができている', T: [['ABC', 'b', 0.28, 'mv']], add: [ac] }, last);
  b.add(say('$A$ と $C$ を結んで、$#b{△ABC}$ をつくる'), { label: '三角形をつくる', goal: '折れ目 B を頂点とする三角形をつくる', desc: '動かしたいのは、折れ目の $B$。動かさない2点 $A$、$C$ を結んで、**底辺** にする', fig: last, quiz: choose('折れ目 $B$ を動かしたい。底辺にする線は？', '$A$ と $C$ を結ぶ線', [['$A$ と $B$ を結ぶ線', '$B$ は、これから動かす点だよ。動かさない2点を結ぼう'], ['土地の下のふち', '$B$ を頂点にもつ三角形の底辺を、考えよう']]), why: COM });
  const rail = longLine('rail', P.B, P.D, -0.3, 1.12, { pen: 'b', w: 2.8, dash: true, par: 1, parAt: 0.2 });
  const d2: LineSpec = { ...ac, a: P.A, b: P.C, par: 1, parAt: 0.75 };
  last = land(g, cut0, { alt: 'B を通り、AC に平行な直線をひいてある', T: [['ABC', 'b', 0.28, 'mv']], add: [d2, rail] }, last);
  b.add(say('$B$ を通り、$#b{AC}$ に **平行な直線** をひく'), { label: '平行な直線をひく', goal: '頂点 B を動かしてよい線をひく', desc: '底辺 $AC$ に平行な線の上なら、頂点 $B$ を動かしても、$△ABC$ の面積は変わらない', fig: last, quiz: choose('$B$ を通る直線は、どの線に平行にひく？', '底辺にする $AC$', [['土地の下のふち', '下のふちに平行に動かすと、$AC$ からのきょりが変わってしまうよ'], ['境界線 $AB$', '$AB$ は、これから消す線だよ。底辺は、どの線だった？']]), why: whyRail('AC', '$B$ を通る平行線') });
  const cut1 = [P.A, P.D];
  const f1 = land({ ...g, alt: '上と下のふちが平行な土地の図', L: [], P: { A: P.A, C: P.C } }, cut1, { alt: '平行な直線と下のふちの交点が D。アとイのさかいは、まっすぐな線 AD になった', names: { D: P.D }, T: [[[P.A, P.D, P.C], 'e', 0.24, 'mv']], add: [d2, rail, { id: 'ad', a: P.A, b: P.D, pen: 'e', w: 5 }] }, last);
  b.add(say('平行な直線と、下のふちの **交点** を $#e{D}$ とする'), { label: '交点をとる', goal: '折れ目 B を、ふちの上まですべらせる', desc: '$B$ が下のふちに着くと、折れ目が消えて、境界線が **まっすぐ** になる', fig: f1, tween: (t) => { const q = lerpP(P.B, P.D, ease(t)); return land({ ...g, L: [], P: { A: P.A, C: P.C } }, [P.A, q, P.C], { T: [[[P.A, q, P.C], 'e', 0.24, 'mv']], add: [d2, rail, { id: 'ad', a: P.A, b: q, pen: 'e', w: 5 }, { id: 'qc', a: q, b: P.C, pen: 'e', w: 5 }], els: [dotp('mvp', q, { pen: 'e', r: 5 })] }); }, ms: 2600, quiz: choose('交点 $D$ は、どの線の上にとる？', '土地の下のふち', [['土地の上のふち', '$A$ は、上のふちの点。境界線は、上と下のふちを結ぶ線だよ'], ['直線 $AC$', '$AC$ と平行な線は、$AC$ とは交わらないよ']]) });
  last = f1;
  b.add(eq('△ABC', '#e{△ADC}'), { label: '面積は等しい', goal: '境界線を直す前と後をくらべる', desc: '$BD//AC$ だから、底辺 $AC$ が共通で高さが等しい。直線 $AC$ でくぎった土地に、**同じ面積** をたしたり、ひいたりしている', fig: land({ ...g, alt: '上と下のふちが平行な土地の図' }, cut1, { alt: '新しいさかいは線 AD。三角形 ABC と三角形 ADC が重ねてかいてある', names: { D: P.D }, T: [['ABC', 'b', 0.22, 'was'], [[P.A, P.D, P.C], 'e', 0.22, 'mv']], add: [d2, { id: 'ad', a: P.A, b: P.D, pen: 'e', w: 5 }] }, last), quiz: choose('アの面積が変わらないのは、なぜ？', '$△ABC=△ADC$ だから', [['$AB=AD$ だから', '境界線の長さは、変わっているよ。くらべるのは、長さではなく面積だね'], ['$△ABC≡△ADC$ だから', '形はちがっているね。等しいのは、面積だけだよ']]), why: why('なぜ、アもイも変わらないの？', '土地を、いったん直線 $AC$ で分けて考える。境界線は、そこから **三角形1つ分** だけ出っぱった形。', [{ lines: [say('直す前：直線 $AC$ から、$△ABC$ のぶん出っぱる'), say('直した後：同じがわに、$△ADC$ のぶん出っぱる')], note: '$△ABC=△ADC$ なので、どちらの面積も変わらない' }], '$D$ は、直線 $AC$ から見て、$B$ と **同じがわ** にできる。') });
  return b.done({ answer: '直線 $AD$（$BD//AC$、$D$ は下のふちの上）', check: '新しい境界線 $AD$ は、折れ線 $ABC$ と1回交わる。アからイへうつった所と、イからアへうつった所の面積が等しい。', doneGoal: '境界線がまっすぐになった' });
}
function solveHt(p: TrP): KitSolution {
  const b = steps(),
    P = trGeo('ht', p.z),
    g = baseGeo(p);
  let last = trFig(p);
  const dot = dotp('pp', P.P, { pen: 'e', r: 4.5 });
  b.start(say('$P$ を通って、$△ABC$ を **2等分**'), { label: '問題の図', goal: TT.ht.goal, desc: '頂点を通る直線なら、中点を通せばよい。まず、**かんたんな2等分** から始める', fig: last });
  const half: LineSpec[] = [{ id: 'b1', a: P.B, b: P.M, pen: 'b', w: 5, tick: 1 }, { id: 'b2', a: P.M, b: P.C, pen: 'b', w: 5, tick: 1 }];
  last = af(g, { alt: 'BC の中点 M と A を結んである', T: [['ABM', 'a', 0.24, 'h']], names: { M: P.M }, add: [...half, { id: 'am', a: P.A, b: P.M, pen: 'a', w: 4 }], els: [dot] }, last);
  b.add(eq('△ABM', '△ABC÷2'), { label: '中点で2等分する', goal: '頂点 A を通る直線で、2等分しておく', desc: '$BC$ の中点を $M$ とする。$BM=MC$ で、頂点 $A$ が共通だから、$△ABM$ は半分', fig: last, quiz: choose('$A$ を通って、$△ABC$ を2等分する直線は？', '$BC$ の中点 $M$ を通る直線', [['点 $P$ を通る直線', '$BP$ と $PC$ の長さは、同じかな？'], ['$∠A$ の二等分線', '角を2等分しても、底辺が2等分されるとはかぎらないよ']]), why: why('なぜ、中点を通ると2等分なの？', '**底辺の長さが同じ** で、**高さも同じ** だから。', [{ fig: last }], 'この線は $P$ を通っていない。ここから、面積を変えずに直していく。') });
  const ap: LineSpec = { id: 'ap', a: P.A, b: P.P, pen: 'b', w: 4, par: 1, parAt: 0.3 };
  const dir: LineSpec = longLine('rail', P.Q, P.M, -0.35, 1.12, { pen: 'b', w: 2.8, dash: true, par: 1, parAt: 0.9 });
  last = af(g, { alt: 'M を通り、AP に平行な直線をひいてある', T: [['ABM', 'a', 0.24, 'h']], names: { M: P.M }, add: [ap, dir, { id: 'am', a: P.A, b: P.M, pen: 'a', w: 3 }], els: [dot] }, last);
  b.add(say('$M$ を通り、$#b{AP}$ に **平行な直線** をひく'), { label: '平行な直線をひく', goal: 'A と P を結び、平行な線をひく', desc: '$△APM$ の底辺を $AP$ とみる。頂点 $M$ は、$AP$ に平行な線の上なら動かしてよい', fig: last, quiz: choose('$M$ を通る直線は、どの線に平行にひく？', '$A$ と $P$ を結ぶ線', [['辺 $AB$', '動かさない2点は、$A$ と $P$。底辺にする線を考えよう'], ['辺 $AC$', '動かさない2点は、$A$ と $P$。底辺にする線を考えよう']]), why: whyRail('AP', '$M$ を通る平行線') });
  const pq: LineSpec = { id: 'pq', a: P.P, b: P.Q, pen: 'e', w: 4.5 };
  const f = af(g, { alt: '平行な直線と辺 AB の交点が Q。三角形 PQM ができている', T: [['BMQ', 'a', 0.24, 'h'], [[P.Q, P.M, P.P], 'e', 0.24, 'mv']], names: { M: P.M, Q: P.Q }, add: [ap, dir, pq], els: [dot] }, last);
  b.add(say('平行な直線と、辺 $AB$ の **交点** を $#e{Q}$ とする'), { label: '交点をとる', goal: '面積の等しい三角形に取りかえる', desc: '$QM//AP$ だから、底辺 $QM$ が共通で、$△AQM$ と $△PQM$ の面積は等しい', fig: f, tween: (t) => { const q = lerpP(P.A, P.P, ease(t)); return af(g, { T: [['BMQ', 'a', 0.24, 'h'], [[P.Q, P.M, q], 'e', 0.24, 'mv']], names: { M: P.M, Q: P.Q }, add: [ap, dir, { id: 'pq', a: q, b: P.Q, pen: 'e', w: 4.5 }, { id: 'mm', a: q, b: P.M, pen: 'e', w: 3 }], els: [dot, dotp('mvp', q, { pen: 'e', r: 5 })] }); }, ms: 2600, quiz: choose('$QM//AP$ から、面積が等しいと言えるのは？', '$△AQM$ と $△PQM$', [['$△BMQ$ と $△PQM$', '共通な底辺 $QM$ に平行な線の上にある頂点は、どれとどれ？'], ['$△APQ$ と $△BMQ$', '共通な底辺 $QM$ に平行な線の上にある頂点は、どれとどれ？']]) });
  last = af(g, { alt: '直線 PQ で、三角形 QBP と四角形 AQPC に分けてある', T: [[[P.B, P.P, P.Q], 'a', 0.26, 'h'], [[P.Q, P.P, P.C, P.A], 'c', 0.18, 'h2']], names: { Q: P.Q }, add: [{ ...pq, w: 5 }], els: [dot] }, f);
  b.add([eq('△QBP', '△BMQ+△PQM'), eq('', '△BMQ+△AQM=△ABM')], { label: '面積をくらべる', goal: '△QBP が半分になっているかを見る', desc: '$△QBP$ は $△ABM$ と面積が等しい。だから、$△ABC$ の **半分**', fig: last, quiz: choose('$△ABC$ を2等分する直線は？', '直線 $PQ$', [['直線 $QM$', '$QM$ は、点 $P$ を通っていないよ'], ['直線 $AP$', '$P$ は $BC$ の中点ではないから、半分にはならないよ']]), why: whyRest('BMQ', 'AQM', 'PQM') });
  return b.done({ answer: '直線 $PQ$（$M$ は $BC$ の中点、$QM//AP$、$Q$ は $AB$ の上）', check: '$△QBP$ が半分なので、残りの四角形 $AQPC$ も半分。直線は、たしかに点 $P$ を通っている。', doneGoal: '面積を2等分できた' });
}
export const trans: Sub<TrP> = {
  kind: {
    k: 'trans',
    name: '等積変形',
    group: G_AREA,
    sub: '面積を変えずに形を変える',
    form: '{a}\n（図は {b}）',
    f: [],
    o: [
      { name: '問題', items: (Object.keys(TT) as Tk[]).map((k) => ({ v: k, t: TT[k].t })) },
      { name: '図の形', items: [0, 1, 2].map((i) => ({ v: `s${i}`, t: `形${i + 1}` })) },
    ],
    ex: [vals('trans', [], ['q4', 's0']), vals('trans', [], ['bd', 's0']), vals('trans', [], ['q5', 's0']), vals('trans', [], ['hq', 's0']), vals('trans', [], ['ht', 's0'])],
    note: '平行線の上を、頂点がすべっていく',
  },
  read: (v) => ({ k: rOpt(v, 0, ['q4', 'q5', 'bd', 'hq', 'ht'] as const), z: Number(rOpt(v, 1, ['s0', 's1', 's2'] as const)[1]) }),
  fig: (p) => trFig(p),
  text: (p) => `等積変形：${TT[p.k].t}（形${p.z + 1}）`,
  ask: (p) => ({ text: TT[p.k].ask }),
  start: (p) => TT[p.k].goal,
  solve: (p) => (p.k === 'bd' ? solveBd(p) : p.k === 'ht' ? solveHt(p) : solveQ(p)),
  make: (t) => vals('trans', [], [t.pick(['q4', 'q4', 'q5', 'bd', 'bd', 'hq', 'ht'] as const), t.pick(['s0', 's1', 's2'] as const)]),
};
