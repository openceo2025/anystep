/* 三角形と比：ピラミッド形・砂時計形・延長した砂時計形。 */
import { UserError } from '../../core/step.ts';
import { lerpP, rot, type P2 } from '../../figure/geom.ts';
import { poly, type Scene } from '../../figure/scene.ts';
import { choose, why } from '../../kit/build.ts';
import { ctr } from '../../kit/line.ts';
import type { Why } from '../../kit/theme.ts';
import { nt, nv, qnum, type Part, type Rat } from './base.ts';
import { Pic, ghost, place, triOf, triOk } from './fig.ts';
import { twoPart, type Ctx } from './twokind.ts';

export const G_TRI = '三角形と比';
const num = (c: Ctx, n: string): number | null => (c.all.has(n) ? qnum(c.all.get(n)!) : null);
export const clamp = (x: number, a: number, b: number): number => Math.min(b, Math.max(a, x));

/* ---- ピラミッド形 ---- */

/** △ABC と、BC に平行な DE。r = AD ÷ AB */
export function pyrPic(sides: [number | null, number | null, number | null], r: number, h: number = 214): Pic {
  const t = place(triOf(...sides), { x0: 56, y0: 28, x1: 287, y1: h - 24 });
  const k = clamp(r, 0.2, 0.8);
  return new Pic({ P: { ...t, D: lerpP(t.A, t.B, k), E: lerpP(t.A, t.C, k) }, h, edges: ['AB', 'AC', 'BC', 'DE'], alt: '三角形 ABC の辺 AB の上に点 D、辺 AC の上に点 E があり、DE と BC が平行な図' });
}
const PYR = [
  { id: 'big', t: 'ABC', pen: 'b' as const, f: 0.13 },
  { id: 'sm', t: 'ADE', pen: 'a' as const, f: 0.26 },
];
const angP = [
  { a: 'ADE', n: 1, pen: 'c' as const },
  { a: 'ABC', n: 1, pen: 'c' as const },
];
/** 小さい三角形が、そのまま大きくなって、ぴったり重なる */
export function whyPyrSim(p: Pic): Why {
  const at = (k: number): Scene => {
    const s = p.scene({ fill: [PYR[0]], angs: angP, par: [['DE', 1], ['BC', 1]] });
    const A = p.P.A;
    return { ...s, els: [...s.els, poly('gz', [A, lerpP(A, p.P.B, k), lerpP(A, p.P.C, k)], { pen: 'a', fill: 0.28, w: 3, enter: 'none' })] };
  };
  const r = Math.hypot(p.P.D[0] - p.P.A[0], p.P.D[1] - p.P.A[1]) / Math.hypot(p.P.B[0] - p.P.A[0], p.P.B[1] - p.P.A[1]);
  return why('なぜ、2つの三角形は相似なの？', '$DE//BC$ だから、同位角が等しい。$∠A$ は共通。**2組の角がそれぞれ等しい**ので、相似になる。', [{ play: [at(r), at(r + (1 - r) / 2), at(1)], note: '小さい △ADE をそのまま大きくすると、△ABC にぴったり重なる。だから、どの辺も同じ割合で大きくなる' }], '対応する頂点は、A と A、D と B、E と C。');
}
/** AD:DB = AE:EC のわけ。D から AC に平行な線をひいて、下の三角形とくらべる。f は、補助線と BC の交点の名前（問題に F があるときは、ほかの字にする） */
export function whyPyrPart(p: Pic, f: string = 'F'): Why {
  const P = p.P;
  const k = Math.hypot(P.D[0] - P.A[0], P.D[1] - P.A[1]) / Math.hypot(P.B[0] - P.A[0], P.B[1] - P.A[1]);
  const q = new Pic({ ...p.o, P: { ...P, [f]: lerpP(P.B, P.C, 1 - k) }, later: f, auxs: ['D' + f] });
  const f1 = { id: 'f1', t: 'ADE', pen: 'a' as const },
    f2 = { id: 'f2', t: 'DB' + f, pen: 'b' as const },
    f3 = { id: 'f3', t: `D${f}CE`, pen: 'c' as const, f: 0.16 };
  return why(
    'なぜ、$DB$ と $EC$ の比になるの？',
    `$D$ から $AC$ に平行な線 $D${f}$ をひくと、$△ADE∽△DB${f}$。だから $AD:DB=AE:D${f}$ で、$D${f}$ は $EC$ と同じ長さ。`,
    [
      { play: [q.scene({ fill: [f1] }), q.scene({ fill: [f1, f2], aux: ['D' + f], pts: f }), q.scene({ fill: [f1, f2, f3], aux: ['D' + f], pts: f, hi: [{ s: 'D' + f, pen: 'c' }, { s: 'EC', pen: 'c' }] })], note: `四角形 D${f}CE は平行四辺形。向かい合う辺だから、$D${f}=EC$` },
      { lines: [ctr('#a{AD}:#b{DB}=#a{AE}:#b{EC}')], note: '平行線が、2つの辺を同じ比に切り分けている' },
    ],
  );
}
/** DE:BC は AD:DB ではない */
export function whyPyrBase(p: Pic, all: Map<string, Rat>): Why {
  const P = p.P;
  const D = lerpP(P.A, P.B, 0.5),
    E = lerpP(P.A, P.C, 0.5);
  const q = new Pic({ ...p.o, P: { ...P, D, E } });
  const g = (n: string): string | null => (all.has(n) ? nv(all.get(n)!) : null);
  const ad = g('AD'),
    db = g('DB');
  return why(
    '$AD:DB$ とくらべたら、だめなの？',
    '$DE$ は **△ADE の辺**、$BC$ は **△ABC の辺**。$△ABC$ の辺で $AD$ に対応するのは、$DB$ ではなく**全体の $AB$**。',
    [
      { fig: q.scene({ fill: PYR, tick: [['AD', 2], ['DB', 2]], alt: '点 D と E が、辺のまん中にある図' }), note: '$D$ がまん中のとき、$AD:DB$ は $1:1$。でも、$DE$ と $BC$ は同じ長さではない' },
      ...(ad && db && all.has('AB') ? [{ lines: [ctr(`#a{AD}:#d{AB}=${ad}:${nv(all.get('AB')!)}`)], note: 'この問題では、この比を使う' }] : []),
    ],
    '$DB$ は、どちらの三角形の辺でもないよ。',
  );
}
/** 三角形ができる長さかを調べる */
function triCheck(c: Ctx, n: [string, string, string]): void {
  const v = n.map((x) => num(c, x));
  if (v.every((x): x is number => x !== null) && !triOk(v[0], v[1], v[2])) throw new UserError(`この長さだと、${n.map((x) => `${x}=${nt(c.all.get(x)!)}`).join('、')} となり、三角形ができません。1つの辺が、ほかの2つの和より短くなるようにしてください`);
}
/** 一部を、全体に取りかえる（問いの、まちがいの式をつくるときに使う） */
const SWAP: Record<string, string> = { AD: 'AB', DB: 'AB', AE: 'AC', EC: 'AC' };
const partOf = (c: Ctx): string => c.xs.map((x) => `$${x[0]}$`).join('、');

const pyr = twoPart({
  k: 'pyr',
  name: 'ピラミッド形',
  group: G_TRI,
  sub: '△ABC で DE//BC',
  form: '△ABC で、DE // BC（単位は cm）\nAD = {0}　DB = {1}　AB = {2}\nAE = {3}　EC = {4}　AC = {5}\nDE = {6}　BC = {7}',
  f: ['AD', 'DB', 'AB', 'AE', 'EC', 'AC', 'DE', 'BC'],
  ex: [[{ AD: 6, DB: 3, AE: 8, EC: 'x' }], [{ AD: 4, DB: 6, DE: 6, BC: 'x' }], [{ AD: 6, AB: 10, AC: 15, AE: 'x', DE: 9, BC: 'y' }], [{ AD: 9, DB: 6, AE: 'x', EC: 8, BC: 20, DE: 'y' }]],
  two: () => ({
    rows: [
      { u: 'AD', l: 'DB', w: 'AB' },
      { u: 'AE', l: 'EC', w: 'AC' },
    ],
    base: { u: 'DE', w: 'BC' },
  }),
  bad: 'DE と BC が平行になりません',
  intro: () => '$△ABC$ の辺 $AB$ 上に点 $D$、辺 $AC$ 上に点 $E$ があり、$DE//BC$ である。',
  title: () => 'DE//BC',
  check: (c) => triCheck(c, ['AB', 'AC', 'BC']),
  pic: (c) => pyrPic([num(c, 'AB'), num(c, 'AC'), num(c, 'BC')], c.r),
  setup: (d) => (d.par = [['DE', 1], ['BC', 1]]),
  start: (c) => `$DE$ と $BC$ は平行。赤い文字の長さ（${partOf(c)}）を求める`,
  open(b, d) {
    const fig = d.look({ fill: PYR, angs: angP });
    b.add(ctr('#a{△ADE}∽#b{△ABC}'), {
      label: 'ピラミッド形を見つける',
      goal: '平行線がつくる、相似な三角形を見つける',
      desc: '小さい #a{$△ADE$} と、大きい #b{$△ABC$} が、頂点 $A$ で重なっている。これを**ピラミッド形**とよぶことにしよう',
      why: whyPyrSim(d.pic),
      quiz: choose('$DE//BC$ から、相似といえる三角形は？', '$△ADE$ と $△ABC$', [
        ['$△ADE$ と $△DBE$', '$DB$ をふくむ三角形は、角がそろうかな？ 同位角をさがそう'],
        ['$△ABC$ と $△DBC$', '図に、線分 $DC$ はひいていないよ。平行線がつくる三角形を見よう'],
      ]),
      fig,
      ...ghost(fig, d.pic.pts('ADE'), d.pic.pts('ABC'), 'a'),
    });
  },
  look: (d, c) => ({
    slip: true,
    look: () => ({ fill: [{ ...PYR[0], f: 0.08 }, { ...PYR[1], f: 0.14 }] }),
    why: (dst, src, pair) => (dst.u === 'DE' || src.u === 'DE' ? whyPyrBase(d.pic, c.given) : pair.join('') === 'uw' ? null : whyPyrPart(d.pic)),
    desc: (dst, src, pair) =>
      dst.u === 'DE' || src.u === 'DE'
        ? '$DE$ と $BC$ は、2つの三角形の対応する辺。もう1組も、三角形の辺どうしでくらべる'
        : pair.join('') === 'ul'
          ? '平行線は、辺 $AB$ と辺 $AC$ を、同じ比に切り分ける'
          : '同じ線の上では、「一部と全体」の比も、左右で等しい',
    bad: (dst, src, [x, y, z, w]) => {
      const base = dst.u === 'DE' ? dst : src.u === 'DE' ? src : null,
        side = base === dst ? src : dst;
      return [
        ...(base ? [[side.u!, side.l!, 'DE', 'BC', '$DE$ と $BC$ は三角形の辺。$BC$ のある大きい三角形の辺は、どこからどこまで？'] as [string, string, string, string, string]] : []),
        ...(!base && y !== 'AB' ? [['AD', 'DB', 'DE', 'BC', '$BC$ は大きい三角形の辺。$DB$ とは対応しないよ'] as [string, string, string, string, string]] : []),
        [x, y, w, z, '左の比は、どちらからどちらの順かな？ 右の比も、順をそろえよう'],
        ...(!base ? [[x, y, z, SWAP[w] ?? (z === 'AD' ? 'DB' : z === 'DB' ? 'AD' : z === 'AE' ? 'EC' : 'AE'), '片方だけが、全体の長さになっているよ。左と右で、同じ場所どうしをくらべよう'] as [string, string, string, string, string]] : []),
        [x, z, w, y, '線分の組を、図でたどってみよう。どれとどれが対応するかな？'],
      ];
    },
  }),
  done: '',
});

/* ---- 砂時計形 ---- */

interface Hour {
  O: string;
  /** 上の辺の両はし（左・右）、下の辺の両はし（左の相手・右の相手） */
  a: string;
  b: string;
  c: string;
  d: string;
}
/** 点 O で交わる砂時計形。a–O–c、b–O–d が一直線 */
export function hourPic(n: Hour, oa: number | null, ob: number | null, ab: number | null, k: number, down: boolean, h: number = 236): Pic {
  const t = triOf(oa, ob, ab);
  const f = clamp(k, 0.36, 2.8);
  const s = down ? 1 : -1;
  const A: P2 = [t.B[0] - t.A[0], s * -t.A[1]],
    B: P2 = [t.C[0] - t.A[0], s * -t.A[1]];
  const P = place({ [n.O]: [0, 0] as P2, [n.a]: A, [n.b]: B, [n.c]: [-A[0] * f, -A[1] * f] as P2, [n.d]: [-B[0] * f, -B[1] * f] as P2 }, { x0: 44, y0: 35, x1: 299, y1: h - 43 });
  return new Pic({ P, h, edges: [n.a + n.c, n.b + n.d, n.a + n.b, n.c + n.d], alt: `線分 ${n.a}${n.c} と ${n.b}${n.d} が点 ${n.O} で交わり、${n.a}${n.b} と ${n.d}${n.c} が平行な図` });
}
export function whyHour(p: Pic, n: Hour, top: string, bot: string): Why {
  const O = p.P[n.O];
  const T0 = p.pts(n.a + n.b),
    T1 = p.pts(n.c + n.d);
  const len = (x: P2): number => Math.hypot(x[0] - O[0], x[1] - O[1]);
  const at = (t: number): Scene => {
    const s = p.scene({ fill: [{ id: 'bt', t: n.O + n.c + n.d, pen: 'b', f: 0.14 }], angs: [{ a: n.O + n.a + n.b, pen: 'c' }, { a: n.O + n.c + n.d, pen: 'c' }], par: [[n.a + n.b, 1], [n.d + n.c, 1]] });
    const q = T0.map((x, i): P2 => {
      const r = rot(x, 180 * t, O),
        f = (len(x) + (len(T1[i]) - len(x)) * t) / len(x);
      return [O[0] + (r[0] - O[0]) * f, O[1] + (r[1] - O[1]) * f];
    });
    return { ...s, els: [...s.els, poly('gz', [O, ...q], { pen: 'a', fill: 0.28, w: 3, enter: 'none' })] };
  };
  return why('なぜ、上と下の三角形は相似なの？', '平行線の**錯角**が等しく、**対頂角**も等しい。2組の角がそれぞれ等しいから、相似になる。', [{ play: [0, 0.25, 0.5, 0.75, 1].map(at), ms: 600, note: `$${top}$ を半回転して大きさを変えると、$${bot}$ にぴったり重なる` }], `$${n.a}$ に対応するのは、まっすぐ反対側の $${n.c}$。真下の点ではないよ。`);
}
function hourPart(k: string, name: string, sub: string, n: Hour, down: boolean, f: string[], form: string, ex: Record<string, string | number>[], intro: string, title: string): Part {
  /* f は [上側・下側・全体] ×2 と、平行な辺2つ */
  const top = `△${n.O}${n.a}${n.b}`,
    bot = `△${n.O}${n.c}${n.d}`;
  const F = [
    { id: 'tp', t: n.O + n.a + n.b, pen: 'a' as const, f: 0.26 },
    { id: 'bt', t: n.O + n.c + n.d, pen: 'b' as const, f: 0.16 },
  ];
  return twoPart({
    k,
    name,
    group: G_TRI,
    sub,
    form,
    f,
    ex: ex.map((e) => [e]),
    two: () => ({
      rows: [
        { u: f[0], l: f[1], w: f[2] },
        { u: f[3], l: f[4], w: f[5] },
      ],
      base: { u: f[6], l: f[7] },
    }),
    bad: `${f[6]} と ${f[7]} が平行になりません`,
    intro: () => intro,
    title: () => title,
    check: (c) => {
      triCheck(c, [f[0], f[3], f[6]]);
    },
    pic: (c) => hourPic(n, num(c, f[0]), num(c, f[3]), num(c, f[6]), (1 - c.r) / c.r, down),
    setup: (d) => (d.par = [[n.a + n.b, 1], [n.d + n.c, 1]]),
    start: (c) => `$${f[6]}$ と $${f[7]}$ は平行。赤い文字の長さ（${partOf(c)}）を求める`,
    open(b, d) {
      const fig = d.look({ fill: F, angs: [{ a: n.O + n.a + n.b, pen: 'c' }, { a: n.O + n.c + n.d, pen: 'c' }] });
      b.add(ctr(`#a{${top}}∽#b{${bot}}`), {
        label: '砂時計形を見つける',
        goal: '平行線がつくる、相似な三角形を見つける',
        desc: `#a{$${top}$} と #b{$${bot}$} が、点 $${n.O}$ で向かい合っている。これを**砂時計形**とよぶことにしよう`,
        why: whyHour(d.pic, n, top, bot),
        quiz: choose(`点 $${n.a}$ に対応する点は、どれ？`, `点 $${n.c}$`, [
          [`点 $${n.d}$`, `錯角を見よう。$∠${n.O}${n.a}${n.b}$ と等しい角は、どこにある？`],
          [`点 $${n.O}$`, `$${n.O}$ は、2つの三角形がくっついている点。$${n.O}$ は $${n.O}$ に対応するよ`],
        ]),
        fig,
        ...ghost(fig, d.pic.pts(n.O + n.a + n.b), d.pic.pts(n.O + n.c + n.d), 'a', { spin: { c: d.pic.P[n.O], deg: 180 } }),
      });
    },
    look: () => ({
      look: () => ({ fill: [{ ...F[0], f: 0.14 }, { ...F[1], f: 0.09 }] }),
      why: (dst, src) => {
        const b0 = dst.u === f[6] || src.u === f[6];
        return why(
          '対応する辺は、どうやって見つけるの？',
          `頂点の対応は $${n.O}$ と $${n.O}$、$${n.a}$ と $${n.c}$、$${n.b}$ と $${n.d}$。三角形の名前を**対応する順**に書けば、辺の組が見える。`,
          [
            { lines: [ctr(`△#a{${n.O}${n.a}}${n.b}∽△#b{${n.O}${n.c}}${n.d}`)], note: `1番目と2番目の文字から、$${f[0]}$ と $${f[1]}$ が対応する` },
            { lines: [ctr(b0 ? `△${n.O}#a{${n.a}${n.b}}∽△${n.O}#b{${n.c}${n.d}}` : `△#a{${n.O}}${n.a}#a{${n.b}}∽△#b{${n.O}}${n.c}#b{${n.d}}`)], note: b0 ? `2番目と3番目の文字から、$${f[6]}$ と $${f[7]}$ が対応する` : `1番目と3番目の文字から、$${f[3]}$ と $${f[4]}$ が対応する` },
          ],
          `たてに並んだ $${n.a}$ と $${n.d}$ を組にしないように。`,
        );
      },
      desc: (_d, _s, pair) => (pair.includes('w') ? '「一部と全体」の比も、2本の線で等しい' : `#a{上の三角形}：#b{下の三角形} の順で、対応する辺をならべる`),
      bad: (_d, src, [x, y, z, w]) => [
        [x, y, w, z, '左の比は「上：下」になっているかな？ 右の比も、順をそろえよう'],
        [x, f[3] === z ? w : f[4], f[3] === z ? z : f[3], y, '交わる線にそって、向かい合う辺どうしをくらべよう'],
        ...(src.w ? [[src.u!, src.w, z, w, '片方だけが、全体の長さになっているよ'] as [string, string, string, string, string]] : []),
        [f[0], f[4], f[3], f[1], `$${f[0]}$ と一直線につながるのは、どの線分かな？`],
      ],
    }),
    done: '',
  });
}
const hour = hourPart(
  'hour',
  '砂時計形',
  'AB//CD で、線が交わる',
  { O: 'O', a: 'A', b: 'B', c: 'D', d: 'C' },
  false,
  ['OA', 'OD', 'AD', 'OB', 'OC', 'BC', 'AB', 'CD'],
  'AD と BC が点 O で交わる\nAB // CD（単位は cm）\nOA = {0}　OD = {1}　AD = {2}\nOB = {3}　OC = {4}　BC = {5}\nAB = {6}　CD = {7}',
  [{ OA: 4, OD: 6, AB: 6, CD: 'x' }, { OA: 6, OD: 9, OB: 8, OC: 'x' }, { OA: 'x', OD: 10, OB: 6, OC: 12, AB: 7, CD: 'y' }, { AB: 6, CD: 9, BC: 20, OB: 'x' }],
  '線分 $AD$ と $BC$ が点 $O$ で交わり、$AB//CD$ である。',
  'AB//CD',
);
const ext = hourPart(
  'ext',
  '延長した砂時計形',
  'BA と CA を、A の先へのばす',
  { O: 'A', a: 'D', b: 'E', c: 'B', d: 'C' },
  false,
  ['AD', 'AB', 'BD', 'AE', 'AC', 'CE', 'DE', 'BC'],
  '△ABC の辺 BA、CA を延長し、\nその上に D、E をとる\nDE // BC（単位は cm）\nAD = {0}　AB = {1}　BD = {2}\nAE = {3}　AC = {4}　CE = {5}\nDE = {6}　BC = {7}',
  [{ AD: 4, AB: 8, AC: 10, AE: 'x' }, { AD: 6, AB: 9, DE: 8, BC: 'x' }, { BD: 15, AD: 6, AE: 'x', AC: 12, BC: 15, DE: 'y' }],
  '$△ABC$ の辺 $BA$、$CA$ を $A$ の先へのばした直線上に、点 $D$、$E$ があり、$DE//BC$ である。',
  '延長上で DE//BC',
);
export const TRI: Part[] = [pyr, hour, ext];
