/* 「なぜ？」の中身。どれも、その問題の数で図をかいて、中2までに習ったこと（二等辺三角形・外角・合同）にもどって説明する。 */
import { H, dirW, figOf, mid, namesOf, polar, ring, segOf, wOf, wedge, type AngSpec, type Geo, type LineSpec, type P2, type Scene, type ShowOpt } from './ring.ts';
import { M, Q, dg, half, num, qsub, rest, twice, type Pen, type Rat } from './base.ts';
import { eq, say, why, type Why } from './kitx.ts';

/** 中心 O が、円周角の「辺の上・内側・外側」のどこにあるか */
export type Where = 'in' | 'side' | 'out';
/** 弧 AB（下がわ、中心角 c）と、円周の上の点 P */
export function cenPts(c: number, where: Where): Record<string, number> {
  const A = 270 - c / 2,
    B = 270 + c / 2;
  const P = where === 'side' ? 90 - c / 2 : where === 'in' ? 90 + Math.min(16, c / 5) : 90 - c / 2 - (180 - c) * 0.42;
  return { A, B, P };
}
export const cenGeo = (c: number, where: Where, segs = 'OA OB PA PB'): Geo => ring(cenPts(c, where), segs, { O: true, alt: `円 O の周の上に、3点 A、B、P がある図。中心 O は、角 APB の${{ in: '内側', side: '辺の上', out: '外側' }[where]}` });

const A = (g: Geo, k: string, v: string, pen: Pen, o: Partial<AngSpec> = {}): AngSpec => ({ id: k, w: wOf(g, k), v, pen, ...o });
/** 円の図を、1枚かく */
const pic = (g: Geo, angs: AngSpec[], o: ShowOpt & { alt: string }, prev?: Scene | null): Scene => figOf(g, angs, o, prev);
const seq = (g: Geo, xs: [AngSpec[], ShowOpt & { alt: string }][]): Scene[] => {
  const out: Scene[] = [];
  for (const [a, o] of xs) out.push(pic(g, a, o, out[out.length - 1]));
  return out;
};

/** 直径 PQ をひいて、二等辺三角形と外角で、中心角が円周角の2倍になるようす */
export function halfFrames(c: number, where: Where): Scene[] {
  const pts = cenPts(c, where);
  if (where === 'side') {
    const g = ring(pts, 'PA PB OB', { O: true, alt: '' });
    const r: Partial<LineSpec> = { tick: 1, pen: 'c', w: 3 };
    const eqs = [segOf(g.P, 'OP', r), segOf(g.P, 'OB', r)];
    return seq(g, [
      [[], { alt: '中心 O が、辺 PA の上にある円周角 APB' }],
      [[A(g, 'OPB', '●', 'a')], { lines: eqs, tri: 'OPB', alt: 'OP と OB は半径だから等しく、三角形 OPB は二等辺三角形' }],
      [[A(g, 'OPB', '●', 'a'), A(g, 'OBP', '●', 'a')], { lines: eqs, tri: 'OPB', alt: '底角が等しいので、角 OPB と角 OBP は同じ大きさ' }],
      [[A(g, 'OPB', '●', 'a'), A(g, 'OBP', '●', 'a'), A(g, 'AOB', '●●', 'e', { hot: true })], { arc: 'AB', alt: '外角の性質から、中心角 AOB は、底角2つ分' }],
    ]);
  }
  const g = ring({ ...pts, Q: pts.P + 180 }, 'PA PB OA OB', { O: true, alt: '' });
  const d = segOf(g.P, 'PQ', { help: true });
  const r: Partial<LineSpec> = { tick: 1, pen: 'c', w: 3 };
  const eqs = [segOf(g.P, 'OA', r), segOf(g.P, 'OB', r)];
  const g0 = { ...g, names: g.names.filter((n) => n.v !== 'Q') };
  const first = pic(g0, [], { alt: `中心 O が、円周角 APB の${where === 'in' ? '内側' : '外側'}にある図` });
  const a1 = [A(g, 'APO', '●', 'a'), A(g, 'OAP', '●', 'a')],
    b1 = [A(g, 'BPO', '○', 'c'), A(g, 'OBP', '○', 'c')];
  const list = seq(g, [
    [[], { lines: [d], alt: 'P を通る直径 PQ をひいた図' }],
    [[...a1, A(g, 'AOQ', '●●', 'a', { hot: true })], { lines: [d, ...eqs], tri: 'OPA', alt: '三角形 OPA は二等辺三角形。角 AOQ は、角 APO の2倍' }],
    [[...b1, A(g, 'BOQ', '○○', 'c', { hot: true })], { lines: [d, ...eqs], tri: 'OPB', alt: '三角形 OPB も二等辺三角形。角 BOQ は、角 BPO の2倍' }],
  ]);
  return [first, ...list, pic(g, [A(g, 'AOB', where === 'in' ? '●●○○' : '', 'e', { hot: true }), A(g, 'APB', where === 'in' ? '●○' : '', 'e', { hot: true })], { lines: [d], arc: 'AB', alt: where === 'in' ? '2つをたすと、中心角 AOB は、円周角 APB の2倍' : '大きいほうから小さいほうをひくと、中心角 AOB は、円周角 APB の2倍' }, list[2])];
}
const HALF_NOTE: Record<Where, string> = {
  side: '$△OPB$ は、$OP=OB$ の二等辺三角形。底角の $●$ が2つ。**外角** の $∠AOB$ は、$●$ が2つ分',
  in: '直径 $PQ$ で、左右の二等辺三角形に分ける。中心角は $●●$ と $○○$、円周角は $●$ と $○$。だから、ちょうど2倍',
  out: '直径 $PQ$ をひく。$∠BOQ$ は $○○$、$∠AOQ$ は $●●$。ひき算すると、中心角は、円周角（$○$ と $●$ の差）の2倍',
};
export const whyHalf = (c: number, where: Where, warn?: string): Why =>
  why('なぜ、円周角は中心角の半分なの？', '**半径はどれも等しい**。だから、円の中に二等辺三角形ができる。その **外角** を見ると、ちょうど2倍になっている。', [{ play: halfFrames(Math.min(150, Math.max(50, c)), where), note: HALF_NOTE[where] }], warn ?? '半分になるのは **円周角** のほう。中心角と逆にしないように、「中心は大きい」とおぼえておこう。');

/** P が円の上をすべっても、角が変わらない */
export function slideFrames(p: number, v: string): Scene[] {
  const c = Math.min(150, Math.max(40, 2 * p));
  const lo = c / 2 - 90,
    hi = 270 - c / 2;
  return [0.2, 0.4, 0.6, 0.8].map((t) => {
    const g = ring({ A: 270 - c / 2, B: 270 + c / 2, P: lo + (hi - lo) * t }, 'PA PB', { alt: '点 P が円の上を動いても、角 APB の大きさは変わらない', O: true });
    return pic(g, [A(g, 'APB', v, 'a')], { arc: 'AB', lines: [segOf(g.P, 'OA', { o: 0.4 }), segOf(g.P, 'OB', { o: 0.4 })], alt: g.alt });
  });
}
/** ex は、角の大きさが決まっていない問題（証明）で、数を例として出すとき */
export const whySame = (p: Rat, ex = false): Why =>
  why('なぜ、頂点が動いても同じ大きさなの？', '同じ弧に対する **中心角は1つだけ**。円周角は、どれもその半分だから、みんな等しい。', [
    { play: slideFrames(num(p), '●'), note: `点 $P$ が円の上をすべっても、弧と中心角は動かない。だから、角も変わらない` },
    { lines: [eq('"中心角"', `2×${dg(p)}=${dg(twice(p))}`), eq('"円周角"', `[1/2]×${dg(twice(p))}=${dg(p)}`)], note: ex ? `たとえば、円周角が $${dg(p)}$ の弧なら、中心角は $${dg(twice(p))}$ に決まる` : 'この問題の弧なら、中心角は1つに決まる' },
  ], '**同じ弧** を見ている角どうしだけ。角の2つの辺が、どの弧の両はしに届いているかを、指でなぞろう。');

/** 弧を大きくしていくと、直径のとき 90° */
export function diaFrames(): Scene[] {
  return [100, 140, 180].map((c) => {
    const g = ring({ A: 270 - c / 2, B: 270 + c / 2, P: 112 }, 'PA PB OA OB', { O: true, alt: `中心角が ${c} 度のとき、円周角は ${c / 2} 度` });
    return pic(g, [A(g, 'APB', dg(c / 2), 'e', c === 180 ? { right: true } : {}), ...(c === 180 ? [{ id: 'AOB', w: dirW(g.P.O, 180, 360), v: '180°', pen: 'a' as Pen, r: 24 }] : [A(g, 'AOB', dg(c), 'a')])], { arc: 'AB', alt: g.alt });
  });
}
export const whyDia = (): Why =>
  why('なぜ、直径だと 90° になるの？', '直径の両はしまでの **中心角は、一直線だから $180°$**。円周角は、その半分の $90°$。', [{ play: diaFrames(), note: '$[1/2]×100°=50°$、$[1/2]×140°=70°$、$[1/2]×180°=90°$。直径になったとき、ちょうど直角' }], '**直径のときだけ**。中心を通らない弦だと、$90°$ にはならない。');

/** 弧が2倍なら、円周角も2倍 */
export function arcFrames(a: number, k: number): Scene[] {
  const u = Math.min(60, 2 * a);
  const n = Math.max(2, Math.min(3, k));
  const from = 270 - (u * n) / 2;
  const at: Record<string, number> = { P: 90 };
  for (let i = 0; i <= n; i++) at['ABCD'[i]] = from + u * i;
  const g = ring(at, [...'ABCD'.slice(0, n + 1)].map((q) => `P${q}`).join(' '), { alt: '' });
  const pens: Pen[] = ['a', 'c', 'd'];
  return Array.from({ length: n }, (_, i) => {
    const ks = Array.from({ length: i + 1 }, (_, j) => j);
    return pic(g, ks.map((j) => A(g, `${'ABCD'[j]}P${'ABCD'[j + 1]}`, '●', pens[j])), { arc: ks.map((j) => [`${'ABCD'[j]}${'ABCD'[j + 1]}`, pens[j]] as const), alt: `同じ長さの弧 ${i + 1} つ分に対する円周角は、1つ分の ${i + 1} 倍` });
  });
}
export const whyArc = (note = '同じ長さの弧を1つたすたびに、円周角も $●$ が1つずつふえる'): Why =>
  why('なぜ、弧が2倍なら円周角も2倍なの？', '同じ長さの弧に対する中心角は等しい。だから、その半分の **円周角も等しい**。弧を2つならべると、角も2つならぶ。', [{ play: arcFrames(24, 3), note }], '比例するのは **弧の長さ**。まっすぐな **弦** の長さは、2倍にはならない。');
export const whyWhole = (): Why =>
  why('なぜ、円周ぜんぶで 180° なの？', '1周分の **中心角は $360°$**。円周角はその半分だから、円周ぜんぶの弧を集めても **$180°$**。', [
    { fig: triFig(), note: '円周を3つの弧に分けると、3つの円周角は、1つの三角形の3つの内角になる。たすと $180°$' },
  ], '円周角の合計を $360°$ としない。$360°$ は、中心角の合計。');
function triFig(): Scene {
  const g = ring({ A: 100, B: 200, C: 325 }, 'AB BC CA', { alt: '円周の上の3点でできる三角形。3つの角は、3つの弧に対する円周角' });
  return pic(g, [A(g, 'BAC', '●', 'a'), A(g, 'ABC', '○', 'c'), A(g, 'ACB', '×', 'd')], { arc: [['BC', 'a'], ['CA', 'c'], ['AB', 'd']], alt: g.alt });
}

/** 円に内接する四角形：向かい合う角 */
export function quadFrames(a: number): Scene[] {
  const c = 2 * Math.min(125, Math.max(55, a));
  const at = { B: 270 - c / 2, D: 270 + c / 2, A: 98, C: 262 };
  const g = ring(at, 'AB BC CD DA OB OD', { O: true, alt: '' });
  const up: AngSpec = { id: 'm', w: dirW(g.P.O, 270 - c / 2, 270 + c / 2), v: '●●', pen: 'a', r: 26 },
    lo: AngSpec = { id: 'n', w: dirW(g.P.O, 270 + c / 2, 630 - c / 2), v: '○○', pen: 'c', r: 20 };
  return seq(g, [
    [[A(g, 'BAD', '●', 'a'), up], { arc: [['BD', 'a']], alt: '角 A は、下の弧 BD に対する円周角。中心角はその2倍' }],
    [[A(g, 'BAD', '●', 'a'), up, A(g, 'BCD', '○', 'c'), lo], { arc: [['BD', 'a'], ['DB', 'c']], alt: '角 C は、上の弧 BD に対する円周角。中心角はその2倍。2つの中心角で、ちょうど1周' }],
  ]);
}
export const whyQuad = (a: number): Why =>
  why('なぜ、向かい合う角の和は 180° なの？', '2つの角が見ている弧を合わせると、**ちょうど円1周**。中心角の合計が $360°$ だから、円周角の合計は、その半分の $180°$。', [
    { play: quadFrames(a), note: '$●●+○○=360°$ だから、$●+○=180°$' },
  ], '4つの頂点が **ぜんぶ円の上** にあるときだけ使える。');

/** 半径と接線 */
export const whyPerp = (): Why => {
  const g = ring({ A: 0 }, 'OA', { O: true, alt: '円の接線と、接点を通る半径は垂直', c: [130, H / 2], R: 84 });
  const X: P2 = [g.P.A[0], 24],
    Y: P2 = [g.P.A[0], 208];
  const g2: Geo = { ...g, P: { ...g.P, X, Y } };
  const Z: P2 = [g.P.A[0], 170];
  return why('なぜ、接線と半径は垂直なの？', '接線は、円に **1点だけ** でふれる直線。中心から接線までの、いちばん短い線が半径になる。', [
    { fig: figOf(g2, [{ id: 'r', w: wedge(g.P.O, g.P.A, X), right: true, pen: 'e' }], { lines: [{ id: 'l', a: X, b: Y, pen: 'c', w: 3 }, { id: 'z', a: g.P.O, b: Z, dash: true, o: 0.6 }], alt: g.alt }), note: '点線のように、ほかの点へひくと、かならず円の外まで出て長くなる。いちばん短い線は **垂線**' },
  ], '直角ができるのは、**接点** の所だけ。');
};
/** 2本の接線の長さが等しい */
export function tanFig(p: number, o: { ticks?: boolean; tri?: string; angs?: boolean } = {}): Scene {
  const g = tanGeo(Math.min(80, Math.max(40, p)), 'OA OB OP PA PB');
  return figOf(g, o.angs === false ? [] : [A(g, 'OAP', '', 'c', { right: true }), A(g, 'OBP', '', 'c', { right: true })], { tri: o.tri, lines: [segOf(g.P, 'OA', { tick: 1, pen: 'c', w: 3 }), segOf(g.P, 'OB', { tick: 1, pen: 'c', w: 3 }), segOf(g.P, 'OP', { pen: 'b', w: 3 }), ...(o.ticks ? [segOf(g.P, 'PA', { tick: 2, pen: 'e', w: 4 }), segOf(g.P, 'PB', { tick: 2, pen: 'e', w: 4 })] : [])], alt: `点 P から円 O へひいた2本の接線 PA、PB${o.ticks ? '。長さは等しい' : ''}` });
}
/** 円の外の点 P（左）から、接線 PA（上）・PB（下）をひいた図。∠APB＝p 度 */
export function tanGeo(p: number, segs: string, more: Record<string, number> = {}): Geo {
  const s = Math.sin((p * Math.PI) / 360);
  const R = Math.min(88, 268 / (1 / s + 1)),
    O: P2 = [171 + (268 / 2 - R) * 1 - Math.max(0, (268 - R * (1 / s + 1)) / 2), H / 2];
  const g = ring({ A: 90 + p / 2, B: 270 - p / 2, ...more }, '', { c: O, R, O: true, alt: `点 P から円 O へ、2本の接線 PA、PB をひいた図。A、B は接点`, more: { P: [O[0] - R / s, O[1]] } });
  return { ...g, lines: segs.split(' ').map((k) => segOf(g.P, k, k === 'PA' || k === 'PB' ? { ext: [0, 26] } : {})) };
}
export const whyTanLen = (p: number): Why =>
  why('なぜ、2本の接線の長さは等しいの？', '$△PAO$ と $△PBO$ は、直角三角形で、**斜辺 $PO$ が共通**、$OA=OB$（半径）。だから合同で、$PA=PB$。', [
    { play: [tanFig(p, { angs: false }), tanFig(p), tanFig(p, { ticks: true })], note: '直角三角形の合同条件「斜辺と他の1辺がそれぞれ等しい」' },
  ], '等しいのは、**同じ点からひいた** 2本。ちがう点からひいた接線とは、くらべられない。');

/** 半径の二等辺三角形 */
export const whyIso = (apex: number, nm: readonly [string, string] = ['A', 'B']): Why => {
  const c = Math.min(150, Math.max(50, apex));
  const g = ring({ [nm[0]]: 270 - c / 2, [nm[1]]: 270 + c / 2 }, `O${nm[0]} O${nm[1]} ${nm[0]}${nm[1]}`, { O: true, alt: '' });
  const r = [`O${nm[0]}`, `O${nm[1]}`].map((k) => segOf(g.P, k, { tick: 1, pen: 'c', w: 3.4 }));
  const m = mid(g.P[nm[0]], g.P[nm[1]]);
  return why('なぜ、二等辺三角形と分かるの？', '中心から円周までの長さは、どこでも同じ **半径**。だから、半径を2つの辺にもつ三角形は、いつも二等辺三角形。', [
    { play: seq(g, [[[], { lines: r, alt: `O${nm[0]} と O${nm[1]} は、どちらも円の半径` }], [[A(g, `O${nm[0]}${nm[1]}`, '●', 'a'), A(g, `O${nm[1]}${nm[0]}`, '●', 'a')], { lines: [...r, { id: 'mm', a: g.P.O, b: m, help: true }], alt: 'まん中の線で折ると、左右がぴったり重なるので、底角が等しい' }]]), note: 'まん中の点線で折ると、左右がぴったり重なる。だから、底角も等しい' },
  ], '問題文に「二等辺三角形」と書いていなくても、**半径が2本** あったら、さがしてみよう。');
};

/** 三角形の外角 */
/** back は、外角から1つの内角をひいて、もう1つを出すとき */
export const whyExt = (p: Rat | number, q: Rat | number, name = 'この角', back = false): Why => {
  const a = Math.min(110, Math.max(25, num(q2(p)))),
    b = Math.min(150 - a, Math.max(25, num(q2(q))));
  const B: P2 = [50, 40],
    C: P2 = [225, 40];
  const ta = Math.tan((a * Math.PI) / 180),
    k = 175;
  /* 底角 a（左）と、上の角 b。右の外角 = a + b */
  const cAng = 180 - a - b;
  const s = (k * Math.sin((cAng * Math.PI) / 180)) / Math.sin((b * Math.PI) / 180);
  const f = Math.min(1, 130 / Math.max(1, s * Math.sin((a * Math.PI) / 180)));
  const Bp: P2 = [C[0] - k * f, 40],
    T: P2 = polar(Bp, s * f, a),
    D: P2 = [312, 40];
  void ta;
  const g: Geo = { h: 196, O: [0, 0], R: 0, P: { T, B: Bp, C, D }, lines: [{ id: 'tb', a: T, b: Bp }, { id: 'tc', a: T, b: C }, { id: 'bd', a: Bp, b: D }], names: [], o: false, bare: true, alt: '三角形の外角は、となりにない2つの内角の和に等しい' };
  void B;
  const par: LineSpec = { id: 'pp', a: C, b: polar(C, Math.min(100, 78 / Math.max(0.6, Math.sin((a * Math.PI) / 180))), a), help: true };
  const x1 = [{ id: 'a', w: wedge(T, Bp, C), v: '●', pen: 'a' as Pen }, { id: 'b', w: wedge(Bp, T, C), v: '○', pen: 'd' as Pen }];
  return why(back ? 'なぜ、外角からひくの？' : 'なぜ、2つの角をたせばいいの？', `三角形の **外角は、となりにない2つの内角の和** に等しい（中2で学んだ性質）。${back ? 'だから、外角から片方をひくと、**もう片方** が残る。' : ''}`, [
    { play: [figOf(g, x1, { alt: '三角形と、2つの内角' }), figOf(g, [...x1, { id: 'a2', w: dirW(C, 0, a), v: '●', pen: 'a' }, { id: 'b2', w: dirW(C, a, a + b), v: '○', pen: 'd' }], { lines: [par], alt: '平行な線をひくと、2つの内角が、外角の所にならぶ' })], note: back ? `平行な線をひくと、外角の所に $●$ と $○$ が集まる。${name}が、その $●+○$。$●$ をひけば、$○$ が残る` : `平行な線をひくと、2つの内角が外角の所に集まる。${name}も、同じしくみ` },
  ], back ? `$180°$ からひくのは、3つの **内角** で考えるとき。${name}は **外角** だから、そこからひく。` : 'たすのは **となりにない** 2つ。となりの内角とたすと、$180°$ になってしまう。');
};
const q2 = (x: Rat | number): Rat => (typeof x === 'number' ? Q(Math.round(x * 10), 10) : x);
export const whySum = (v: readonly string[]): Why =>
  why('なぜ、180° からひくの？', '三角形の3つの内角をたすと、**いつも $180°$**。だから、2つが分かれば、残りはひき算で出る。', [{ lines: [eq(`${v.join('+')}+"残り"`, '180°'), eq('"残り"', `180°-${v.length > 1 ? `(${v.join('+')})` : v[0]}`)] }], 'どの三角形を見ているのかを、図に色をぬって、たしかめよう。');

/** 直角三角形の、直角いがいの2つの角 */
export const whyRight = (v: string): Why =>
  why('なぜ、90° からひくの？', '三角形の3つの内角の和は $180°$。1つが $90°$ なら、**残りの2つの和は、いつも $90°$** になる。', [{ lines: [eq(`90°+${v}+"残り"`, '180°'), eq(`${v}+"残り"`, '90°'), eq('"残り"', `90°-${v}`)] }], 'この近道が使えるのは、**直角三角形** のときだけ。');
/** 直角二等辺三角形の底角 */
export const why45 = (): Why =>
  why('なぜ、MO＝MA だと ∠AOB＝90° なの？', '$△OAM$ は、$∠M=90°$ で $MO=MA$ の **直角二等辺三角形**。底角はどちらも $45°$。右の $△OBM$ も同じ形になる。', [{ lines: [eq('∠AOM', '(180°-90°)÷2=45°'), eq('∠AOB', '45°+45°=90°'), eq('"円周角"', '[1/2]×90°=45°')], note: '中心角が $90°$ なので、円周角は、ほしかった $45°$ になる' }], '$MO$ が長いほど $∠AOB$ は小さく、短いほど大きくなる。');

/** 円の内側・外側の点。d はその点の名前。s から d をのばした（または途中の）円の上の点が Q、t はもう1つのはし。
 *  flip は、問題の図で t が右にあるとき（左右を合わせる） */
export const whyInOut = (into: boolean, o: { d?: string; t?: string; s?: string; flip?: boolean } = {}): Why => {
  const { d = 'P', t = 'A', s = 'B', flip = false } = o;
  const c = 100,
    R = into ? 90 : 74,
    C: P2 = into ? [171, H / 2] : [160, 96];
  const T = polar(C, R, 270 - c / 2),
    S = polar(C, R, 270 + c / 2),
    q = polar(C, R, 70),
    k = into ? -0.45 : 0.36;
  const D: P2 = [q[0] + (q[0] - S[0]) * k, q[1] + (q[1] - S[1]) * k];
  const m = (p: P2): P2 => (flip ? [342 - p[0], p[1]] : p);
  const P: Record<string, P2> = { O: m(C), [t]: m(T), [s]: m(S), Q: m(q), [d]: m(D) };
  const g: Geo = { h: H, O: P.O, R, P, o: false, lines: [segOf(P, 'Q' + t), segOf(P, into ? 'Q' + s : d + s), segOf(P, d + t)], names: namesOf(P, P.O, 'O' + d).concat({ p: P[d], v: d }), alt: '' };
  const [a, b] = [t, s].sort();
  const at = (x: string): string => `${a}${x}${b}`,
    ek = `${d}${t}Q`;
  return why(into ? 'なぜ、内側の点だと大きくなるの？' : 'なぜ、外側の点だと小さくなるの？', into ? '円の内側の点の角は、三角形の **外角** になる。外角は、円周角より大きい。' : '円周角のほうが、三角形の **外角** になる。だから、外側の点の角は、円周角より小さい。', [
    { fig: figOf(g, [A(g, at('Q'), '●', 'a'), into ? A(g, at(d), '●+○', 'e', { r: 20 }) : A(g, at(d), '', 'e', { r: 26 }), A(g, ek, '○', 'c', { r: 40 })], { arc: flip ? s + t : t + s, alt: into ? `円の内側の点 ${d} の角は、円周角 ${at('Q')} と角 ${ek} の和` : `円周角 ${at('Q')} は、外側の点 ${d} の角と角 ${ek} の和` }), note: into ? `$∠${at(d)}=∠${at('Q')}+∠${ek}$。$○$ の分だけ大きい` : `$∠${at('Q')}=∠${at(d)}+∠${ek}$。$○$ の分だけ、$∠${at(d)}$ は小さい` },
  ], '近づくほど大きく見え、はなれるほど小さく見える、と考えるとおぼえやすい。');
};
export { half, qsub, rest, M, say };
