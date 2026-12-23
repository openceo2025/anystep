/* 平行線と面積：面積の等しい三角形をさがす（eqa）、底辺の比と面積の比（rat）。 */
import { Q, qadd, qdiv, qmul, qsub } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { angleScene, wedge, type LineSpec } from '../../figure/anglefig.ts';
import { area, foot, meet } from '../../figure/geom.ts';
import { poly, type El, type Scene } from '../../figure/scene.ts';
import { eq, say } from '../../kit/line.ts';
import { until } from '../../kit/rng.ts';
import type { Why } from '../../kit/theme.ts';
import { rNum, rOpt, vals } from '../../kit/vals.ts';
import type { Pen } from '../../math/m.ts';
import { CIRC, G_AREA, M, centroid, cm2, half, lerpP, mid, mx, ngv, num, numField, pgAt, rLen, tx, type P2, type Rat, type Sub } from './base.ts';
import { choose, steps, why, tsu } from './kitx.ts';
import { lenTxt } from './len.ts';

/* ================= 図 ================= */

export type Pts = Record<string, P2>;
export interface Af {
  h: number;
  P: Pts;
  /** いつも出す線（はしの点の名前2つ） */
  L: string[];
  alt: string;
  /** 名前を置く向きのもと。省くと、図のまん中 */
  from?: Record<string, P2>;
}
type TriSpec = readonly [pts: string | readonly P2[], pen: Pen, fill?: number, id?: string];
export interface AfOpt {
  T?: TriSpec[];
  /** 目立たせる線 */
  hi?: Record<string, Partial<LineSpec>>;
  /** 足す線 */
  add?: LineSpec[];
  els?: El[];
  names?: Record<string, P2>;
  h?: number;
  /** 読み上げの文に足す、この手で変わったこと */
  alt?: string;
}
export function af(g: Af, o: AfOpt = {}, prev?: Scene | null): Scene {
  const c = centroid(Object.values(g.P));
  const hi = o.hi ?? {};
  const ks = [...g.L, ...Object.keys(hi).filter((k) => !g.L.includes(k))];
  const P = { ...g.P, ...o.names };
  const T = (o.T ?? []).map(([p, pen, fill, id], i) => poly(id ?? `t${i}`, typeof p === 'string' ? [...p].map((n) => P[n]) : p, { pen, fill: fill ?? 0.24, line: false }));
  return angleScene(
    {
      h: g.h,
      back: T,
      lines: [...ks.map((k): LineSpec => ({ id: k, a: P[k[0]], b: P[k[1]], ...hi[k] })), ...(o.add ?? [])],
      names: Object.entries(P).map(([v, p]) => ({ p, v, from: g.from?.[v] ?? c })),
      els: o.els,
      alt: g.alt + (o.alt ? `。${o.alt}` : ''),
    },
    prev,
  );
}
/** なめらかに動きはじめて、なめらかに止まる */
const ease = (t: number): number => (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t));

/* ---- 平行線の間で、面積が変わらないわけ ---- */
const RY = { b: 36, t: 156 };
export function railFig(x: number, o: { h?: string; b?: string; drag?: El } = {}): Scene {
  const B: P2 = [92, RY.b],
    C: P2 = [232, RY.b],
    A: P2 = [x, RY.t],
    F: P2 = [x, RY.b];
  return angleScene({
    h: 190,
    back: [poly('tri', [A, B, C], { pen: 'a', fill: 0.22, line: false })],
    lines: [
      { id: 'top', a: [14, RY.t], b: [329, RY.t], par: 1, parAt: 0.95, pen: 'b' },
      { id: 'bot', a: [14, RY.b], b: [329, RY.b], par: 1, parAt: 0.95, pen: 'b' },
      { id: 'base', a: B, b: C, pen: 'c', w: 5 },
      { id: 'ab', a: A, b: B, pen: 'a', w: 3 },
      { id: 'ac', a: A, b: C, pen: 'a', w: 3 },
      { id: 'h', a: A, b: F, dash: true, pen: 'e', w: 2.6 },
    ],
    angs: [{ id: 'r', w: wedge(A, F, x > 162 ? B : C), right: true, pen: 'e' }],
    names: [{ p: B, v: 'B', from: [162, 120] }, { p: C, v: 'C', from: [162, 120] }, { p: A, v: 'A', from: F }],
    els: [...(o.h ? [lenTxt('hh', A, F, o.h, [x > 162 ? 400 : -100, 90], 'e', 23)] : []), ...(o.b ? [lenTxt('bb', B, C, o.b, A, 'c')] : []), ...(o.drag ? [o.drag] : [])],
    alt: '平行な2直線の間にある三角形 ABC。底辺 BC は同じまま、頂点 A だけが、もう1本の直線の上にある',
  });
}
export const whyRail = (base: string = 'BC', line: string = '$l$'): Why => why('なぜ、動かしても面積が変わらないの？', '三角形の面積は **底辺×高さ÷2**。底辺も高さも変わらないなら、形が変わっても面積は同じ。', [{ play: [railFig(110), railFig(162), railFig(250), railFig(300)], note: `底辺は同じまま。頂点が平行線の上を動いても、**高さ（平行線の間のきょり）は同じ**` }], `頂点は、底辺 $${base}$ に **平行な線の上** だけを動かす。${line === '$l$' ? '' : `ここでは ${line} の上。`}`);

/* ================= 面積の等しい三角形 ================= */

type Ek = 'tr' | 'pa' | 'pe' | 'pb' | 'ex' | 'th' | 'mp';
/** 等しい三角形の見つけ方。1つが1手になる */
type How =
  | { how: 'slide'; T: string; of: string; base: string; a: string; b: string; par: [string, string]; aux?: boolean }
  | { how: 'sub'; T: string; of: string; big: [string, string]; com: string; com2?: string; plus?: boolean }
  | { how: 'half'; T: string; of: string; mid: string; seg: string; top: string };
interface Ask1 {
  v: string;
  g: Ek;
  tri: string;
  hs: How[];
  /** 等しくない三角形（問いのまちがい用） */
  no: [string, string][];
}
const sl = (of: string, T: string, base: string, a: string, b: string, p1: string, p2: string, aux = false): How => ({ how: 'slide', T, of, base, a, b, par: [p1, p2], aux });
export const EQA: Ask1[] = [
  { v: 'tr1', g: 'tr', tri: 'ABC', hs: [sl('ABC', 'DBC', 'BC', 'A', 'D', 'AD', 'BC')], no: [['△ACD', '底辺を $AD$ とみると、$BC$ より短い。高さは同じだから、面積はちがうよ'], ['△OBC', '$△ABC$ の一部だよ。面積は小さくなるね']] },
  { v: 'tr2', g: 'tr', tri: 'ABD', hs: [sl('ABD', 'ACD', 'AD', 'B', 'C', 'BC', 'AD')], no: [['△ABC', '底辺を $BC$ とみると、$AD$ より長い。高さは同じだから、面積はちがうよ'], ['△OAD', '$△ABD$ の一部だよ。面積は小さくなるね']] },
  { v: 'tr3', g: 'tr', tri: 'ABO', hs: [sl('ABC', 'DBC', 'BC', 'A', 'D', 'AD', 'BC', true), { how: 'sub', T: 'DCO', of: 'ABO', big: ['ABC', 'DBC'], com: 'OBC' }], no: [['△AOD', '$AD$ と $BC$ の長さはちがうよ。$O$ は、対角線のまん中ではないね'], ['△BOC', '$△ABO$ のとなり。$O$ が $AC$ のまん中のときだけ、等しくなるよ']] },
  { v: 'pa1', g: 'pa', tri: 'ABC', hs: [sl('ABC', 'DBC', 'BC', 'A', 'D', 'AD', 'BC'), sl('ABC', 'ABD', 'AB', 'C', 'D', 'DC', 'AB'), sl('ABD', 'ACD', 'AD', 'B', 'C', 'BC', 'AD')], no: [['△ABO', '$△ABC$ の一部だよ。面積は小さくなるね'], ['△OBC', '$△ABC$ の一部だよ。面積は小さくなるね']] },
  { v: 'pa2', g: 'pa', tri: 'ABO', hs: [{ how: 'half', T: 'BCO', of: 'ABO', mid: 'O', seg: 'AC', top: 'B' }, { how: 'half', T: 'CDO', of: 'BCO', mid: 'O', seg: 'BD', top: 'C' }, { how: 'half', T: 'DAO', of: 'CDO', mid: 'O', seg: 'AC', top: 'D' }], no: [['△ABC', '$△ABO$ をふくむ、大きい三角形だよ'], ['△ABD', '$△ABO$ をふくむ、大きい三角形だよ']] },
  { v: 'pe1', g: 'pe', tri: 'ACE', hs: [sl('ACE', 'ACF', 'AC', 'E', 'F', 'EF', 'AC'), sl('ACE', 'AED', 'AE', 'C', 'D', 'DC', 'AB'), sl('ACF', 'CFD', 'CF', 'A', 'D', 'AD', 'BC')], no: [['△BEF', '$△ACE$ と、底辺も高さも共通なものが無いよ'], ['△ACD', '平行四辺形の半分。$△ACE$ より大きいね']] },
  { v: 'pe2', g: 'pe', tri: 'AED', hs: [sl('AED', 'ACE', 'AE', 'D', 'C', 'DC', 'AB'), sl('ACE', 'ACF', 'AC', 'E', 'F', 'EF', 'AC'), sl('ACF', 'CFD', 'CF', 'A', 'D', 'AD', 'BC')], no: [['△BEF', '$△AED$ と、底辺も高さも共通なものが無いよ'], ['△BCE', '高さは同じだけれど、底辺 $BE$ と $AE$ の長さがちがうよ']] },
  { v: 'pb1', g: 'pb', tri: 'EBC', hs: [sl('EBC', 'ABC', 'BC', 'E', 'A', 'AD', 'BC'), sl('ABC', 'ACD', 'AC', 'B', 'D', '', '')], no: [['△ABE', '底辺を $AE$ とみると、$BC$ より短い。高さは同じだから、面積はちがうよ'], ['△CDE', '底辺を $ED$ とみると、$BC$ より短い。高さは同じだから、面積はちがうよ']] },
  { v: 'pb2', g: 'pb', tri: 'ABE', hs: [sl('ABE', 'ACE', 'AE', 'B', 'C', 'BC', 'AD')], no: [['△CDE', '高さは同じだけれど、底辺 $AE$ と $ED$ の長さがちがうよ'], ['△ABC', '底辺を $BC$ とみると、$AE$ より長い。高さは同じだから、面積はちがうよ']] },
  { v: 'ex1', g: 'ex', tri: 'ABE', hs: [sl('ABE', 'DBE', 'BE', 'A', 'D', 'AD', 'BC'), sl('DBF', 'CBF', 'BF', 'D', 'C', 'DC', 'AF', true), { how: 'sub', T: 'CEF', of: 'DBE', big: ['DBF', 'CBF'], com: 'BEF' }], no: [['△BEF', '底辺を $BE$ とみると、高さがちがうよ'], ['△CDE', '底辺を $EC$ とみると、$BE$ と長さがちがうよ']] },
  { v: 'th1', g: 'th', tri: 'DBE', hs: [sl('DBE', 'DCE', 'DE', 'B', 'C', 'BC', 'DE')], no: [['△ADE', '底辺 $DE$ は同じ。でも、高さはちがうよ'], ['△DBC', '底辺を $BC$ とみると、$DE$ より長いよ']] },
  { v: 'th2', g: 'th', tri: 'DBF', hs: [sl('DBC', 'EBC', 'BC', 'D', 'E', 'DE', 'BC', true), { how: 'sub', T: 'ECF', of: 'DBF', big: ['DBC', 'EBC'], com: 'FBC' }], no: [['△DEF', '$DE$ と $BC$ の長さはちがうよ。$F$ は、$BE$ のまん中ではないね'], ['△FBC', '$△DBF$ のとなり。$F$ が $CD$ のまん中のときだけ、等しくなるよ']] },
  { v: 'th3', g: 'th', tri: 'ABE', hs: [sl('DBE', 'DCE', 'DE', 'B', 'C', 'BC', 'DE', true), { how: 'sub', T: 'ACD', of: 'ABE', big: ['DBE', 'DCE'], com: 'ADE', plus: true }], no: [['△DBC', '底辺を $BC$ とみると、$DE$ との関係が分からないよ'], ['△EBC', '$△ABE$ のとなり。$E$ が $AC$ のまん中のときだけ、等しくなるよ']] },
  { v: 'mp1', g: 'mp', tri: 'ABM', hs: [{ how: 'half', T: 'ACM', of: 'ABM', mid: 'M', seg: 'BC', top: 'A' }], no: [['△ABP', '$△ABM$ の一部だよ。面積は小さくなるね'], ['△PBC', '底辺は2倍。でも、高さは半分とはかぎらないよ']] },
  { v: 'mp2', g: 'mp', tri: 'ABP', hs: [{ how: 'half', T: 'ACM', of: 'ABM', mid: 'M', seg: 'BC', top: 'A' }, { how: 'half', T: 'PCM', of: 'PBM', mid: 'M', seg: 'BC', top: 'P' }, { how: 'sub', T: 'ACP', of: 'ABP', big: ['ABM', 'ACM'], com: 'PBM', com2: 'PCM' }], no: [['△PBM', '$△ABP$ のとなり。$P$ が $AM$ のまん中のときだけ、等しくなるよ'], ['△PCM', '$P$ が $AM$ のまん中のときだけ、等しくなるよ']] },
];
const EB = new Map(EQA.map((e) => [e.v, e]));
const GT: Record<Ek, { t: string; intro: string; par: string }> = {
  tr: { t: '台形', intro: '$AD//BC$ の台形 $ABCD$ で、対角線の交点を $O$ とする。', par: '$AD//BC$' },
  pa: { t: '平行四辺形の対角線', intro: '$▱ABCD$ で、対角線の交点を $O$ とする。', par: '$AD//BC$、$AB//DC$' },
  pe: { t: '平行四辺形と EF // AC', intro: '$▱ABCD$ の辺 $AB$、$BC$ の上に、$EF//AC$ となる点 $E$、$F$ をとる。', par: '$AD//BC$、$AB//DC$、$EF//AC$' },
  pb: { t: '平行四辺形と AD 上の点 E', intro: '$▱ABCD$ の辺 $AD$ の上に点 $E$ をとる。', par: '$AD//BC$' },
  ex: { t: '平行四辺形と延長線', intro: '$▱ABCD$ で、点 $D$ を通る直線が、辺 $BC$ と点 $E$ で、辺 $AB$ の延長と点 $F$ で交わっている。', par: '$AD//BC$、$AF//DC$' },
  th: { t: '三角形と DE // BC', intro: '$△ABC$ の辺 $AB$、$AC$ の上に、$DE//BC$ となる点 $D$、$E$ をとり、$BE$ と $CD$ の交点を $F$ とする。', par: '$DE//BC$' },
  mp: { t: '三角形と中点 M', intro: '$△ABC$ の辺 $BC$ の中点を $M$、$AM$ の上の点を $P$ とする。', par: '' },
};
const fmtTri = (s: string): string => `$△${s}$`;
export function eqGeo(k: Ek, z: number): Af {
  const b = [62, 76, 112][z];
  if (k === 'tr') {
    const x = [96, 60, 128][z],
      w = [104, 120, 92][z];
    const P: Pts = { A: [x, 168], B: [36, 34], C: [307, 34], D: [x + w, 168] };
    P.O = meet(P.A, P.C, P.B, P.D)!;
    return { h: 206, P, L: ['AB', 'BC', 'DC', 'AD', 'AC', 'BD'], alt: 'AD と BC が平行な台形 ABCD。対角線 AC と BD が、点 O で交わっている', from: { O: [P.O[0], P.O[1] - 30] } };
  }
  if (k === 'th') {
    const P: Pts = { A: [[150, 200, 110][z], 178], B: [40, 32], C: [303, 32] };
    /* ちょうど半分（0.5）にすると、△ADE までたまたま同じ面積になるので、さける */
    const r = [0.45, 0.4, 0.57][z];
    P.D = lerpP(P.A, P.B, r);
    P.E = lerpP(P.A, P.C, r);
    P.F = meet(P.B, P.E, P.C, P.D)!;
    return { h: 212, P, L: ['AB', 'AC', 'BC', 'DE', 'BE', 'CD'], alt: '三角形 ABC の辺 AB、AC の上に、DE と BC が平行になる点 D、E があり、BE と CD が点 F で交わっている', from: { F: [P.F[0], P.F[1] + 30] } };
  }
  if (k === 'mp') {
    const P: Pts = { A: [[130, 210, 96][z], 178], B: [40, 32], C: [303, 32] };
    P.M = mid(P.B, P.C);
    P.P = lerpP(P.A, P.M, [0.58, 0.62, 0.4][z]);
    return { h: 212, P, L: ['AB', 'AC', 'BM', 'MC', 'AM', 'PB', 'PC'], alt: '三角形 ABC の辺 BC の中点 M と A を結び、その上に点 P をとって、B、C と結んだ図', from: { M: [P.M[0], 120], P: [P.P[0] - 26, P.P[1] - 22] } };
  }
  if (k === 'ex') {
    const g = pgAt([66, 74, 104][z], [104, 100, 96][z], [150, 160, 140][z], 90, [190, 178, 160][z]);
    const E = lerpP(g.B, g.C, [0.62, 0.6, 0.64][z]);
    const F = meet(g.D, E, g.A, g.B)!;
    const P: Pts = { A: g.A, B: g.B, C: g.C, D: g.D, E, F };
    const dy = 24 - F[1];
    for (const n of Object.keys(P)) P[n] = [P[n][0], P[n][1] + dy];
    const h = P.A[1] + 28;
    return { h: Math.round(h), P, L: ['AF', 'BC', 'DC', 'AD', 'DF', 'AE', 'BD', 'CF'], alt: '平行四辺形 ABCD。D を通る直線が、辺 BC と点 E で、AB の延長と点 F で交わる。AE、BD、CF もひいてある', from: { E: [P.E[0] - 8, P.E[1] + 30], B: [P.B[0] + 40, P.B[1]], F: [P.F[0], P.F[1] + 40] } };
  }
  const g = pgAt(b, k === 'pe' ? 148 : 146, [188, 200, 180][z], 32);
  const P: Pts = { A: g.A, B: g.B, C: g.C, D: g.D };
  if (k === 'pa') {
    P.O = g.O;
    return { h: 206, P, L: ['AB', 'BC', 'DC', 'AD', 'AC', 'BD'], alt: '平行四辺形 ABCD。対角線 AC と BD が、点 O で交わっている', from: { O: [g.O[0], g.O[1] - 30] } };
  }
  if (k === 'pe') {
    const r = [0.45, 0.55, 0.4][z];
    P.E = lerpP(g.A, g.B, r);
    P.F = lerpP(g.C, g.B, r);
    return { h: 206, P, L: ['AB', 'BC', 'DC', 'AD', 'AC', 'EF', 'CE', 'AF', 'DE', 'DF'], alt: '平行四辺形 ABCD の辺 AB の上に E、辺 BC の上に F があり、EF と AC が平行。CE、AF、DE、DF もひいてある' };
  }
  P.E = lerpP(g.A, g.D, [0.6, 0.38, 0.66][z]);
  return { h: 206, P, L: ['AB', 'BC', 'DC', 'AD', 'AC', 'BE', 'CE'], alt: '平行四辺形 ABCD の辺 AD の上に点 E があり、BE、CE、AC をひいた図' };
}
/** 図の線の名前（はしの順がちがっても同じ線） */
const lineOf = (g: Af, k: string): string => g.L.find((l) => l === k || l === k[1] + k[0]) ?? k;
const SHAPES = [
  { v: 's0', t: '形1' },
  { v: 's1', t: '形2' },
  { v: 's2', t: '形3' },
];
interface EqP {
  a: Ask1;
  z: number;
}
const listT = (a: Ask1): string[] => a.hs.filter((h) => !(h.how === 'slide' && h.aux) && !(a.v === 'mp2' && h.how === 'half')).map((h) => h.T);
export const answersOf = (v: string): string[] => listT(EB.get(v)!);
const tag = (a: Ask1): string => `${GT[a.g].t}：△${a.tri}`;
export const eqa: Sub<EqP> = {
  kind: {
    k: 'eqa',
    name: '面積の等しい三角形',
    group: G_AREA,
    sub: '平行線の間でさがす',
    form: '{a}\n（図は {b}）\nと面積の等しい三角形を、すべて答える',
    f: [],
    o: [
      { name: '図と三角形', items: EQA.map((e) => ({ v: e.v, t: tag(e) })) },
      { name: '図の形', items: SHAPES },
    ],
    ex: [vals('eqa', [], ['tr1', 's0']), vals('eqa', [], ['tr3', 's0']), vals('eqa', [], ['pe1', 's0']), vals('eqa', [], ['ex1', 's0']), vals('eqa', [], ['pa2', 's0'])],
    note: '図の形を変えても、同じ考え方で見つかる',
  },
  read: (v) => ({ a: EB.get(rOpt(v, 0, EQA.map((e) => e.v)))!, z: Number(rOpt(v, 1, ['s0', 's1', 's2'] as const)[1]) }),
  fig: (p) => af(eqGeo(p.a.g, p.z), { T: [[p.a.tri, 'a']] }),
  text: (p) => `面積の等しい三角形：${tag(p.a)}（形${p.z + 1}）`,
  ask: (p) => ({ text: `${GT[p.a.g].intro}\n図の中で、${fmtTri(p.a.tri)} と面積の等しい三角形を、**すべて** 答えよう。` }),
  start: (p) => `△${p.a.tri} と面積の等しい三角形をさがす`,
  solve(p) {
    const b = steps(),
      a = p.a,
      g = eqGeo(a.g, p.z),
      P = g.P,
      ans = listT(a);
    const goal = `△${a.tri} と面積の等しい三角形をさがす`;
    const T0: TriSpec = [a.tri, 'a', 0.26, 'giv'];
    let last = af(g, { T: [T0] });
    b.start(say(`${fmtTri(a.tri)} と面積の等しい三角形は？`), { label: '問題の図', goal, desc: a.g === 'mp' ? '$BM=MC$ が手がかり。**底辺と高さ** に注目しよう' : `平行な線は ${GT[a.g].par}。**底辺と高さ** に注目しよう`, fig: last });
    if (a.v === 'tr3' || a.v === 'th2' || a.v === 'th3') b.add(say(`${fmtTri(a.tri)} は、平行な線の上に底辺が **無い**`), { label: a.v === 'th3' ? '分けて考える' : '大きい三角形で考える', goal: a.v === 'th3' ? '△ABE を、2つの三角形に分ける' : '共通な部分をふくむ、大きい三角形を見る', desc: a.v === 'th3' ? '$△ABE$ は、$△ADE$ と $△DBE$ に分けられる。$△DBE$ なら、平行線が使える' : `${fmtTri(a.tri)} をふくむ ${fmtTri((a.hs[0] as { of: string }).of)} なら、平行線が使える`, fig: (last = af(g, { T: [T0, [(a.hs[0] as { of: string }).of, 'b', 0.14, 'big']] }, last)) });
    /** つぶれていなくて、面積もちがう三角形か（まちがいの選択肢に使えるか） */
    const ar = (t: string): number => area([...t].map((n) => P[n]));
    const differ = (t: string, of: string): boolean => ar(t) > 200 && Math.abs(ar(t) - ar(of)) > 0.03 * ar(of);
    let railDone = false;
    a.hs.forEach((h, i) => {
      const isAns = ans.includes(h.T);
      if (h.how === 'slide') {
        const base = lineOf(g, h.base);
        const [p1, p2] = h.par;
        const other = Object.keys(P).filter((n) => !h.of.includes(n) && n !== h.b);
        const apex = h.a;
        const at = (q: P2): P2[] => [...h.of].map((n) => (n === apex ? q : P[n]));
        if (!p1) {
          /* 平行四辺形を対角線で分けた2つ */
          const f = af(g, { T: [T0, [h.of, 'b', 0.2, 'mv'], [h.T, 'e', 0.26, 'got']], hi: { [base]: { pen: 'c', w: 4.5 } } }, last);
          b.add(eq(`△${h.of}`, `#e{△${h.T}}`), { label: '対角線で2等分', goal: 'もう1つ、同じ面積の三角形をさがす', desc: `対角線 $${h.base}$ は、平行四辺形を **合同な2つの三角形** に分ける。だから、面積も等しい`, fig: f, quiz: choose(`${fmtTri(h.of)} と面積の等しい三角形は？`, fmtTri(h.T), a.no.map(([t, w]) => [`$${t}$`, w])), why: why('なぜ、対角線で半分になるの？', '向かい合う辺がそれぞれ等しく、対角線は共通。**3組の辺がそれぞれ等しい** から、合同。', [{ lines: [eq('△ABC', '△CDA', '≡'), eq('△ABC', '△CDA')], note: '合同なら、面積も等しい' }], '「面積が等しい」（$=$）だけでは、合同（$≡$）とは言えない。逆に注意。') });
          last = f;
          return;
        }
        const l1 = lineOf(g, p1),
          l2 = lineOf(g, p2);
        const hi: Record<string, Partial<LineSpec>> = { [l1]: { pen: 'b', w: 3.4, par: 1 }, [l2]: { pen: 'b', w: 3.4, par: 1 } };
        const bar: LineSpec = { id: 'bar', a: P[h.base[0]], b: P[h.base[1]], pen: 'c', w: 5.5 };
        if (!railDone) {
          railDone = true;
          last = af(g, { T: [[h.of, 'a', 0.26, 'giv']], hi, add: [bar] }, last);
          b.add(say(`底辺 $#c{${h.base}}$ と $#b{${p1}//${p2}}$`), {
            label: '底辺と平行線を見る',
            goal: '底辺に平行な線を見つける',
            desc: `${fmtTri(h.of)} の底辺を $${h.base}$ とみる。頂点 $${apex}$ は、底辺に **平行な線** $${p1}$ の上にある`,
            fig: last,
            quiz: choose(`底辺 $${h.base}$ のまま、頂点 $${apex}$ を動かす。面積が変わらない線は？`, `$${h.base}$ に平行な $${p1}$`, [[`辺 $${apex}${h.base[0]}$`, `$${h.base[0]}$ に近づくと、高さはどうなる？ 高さが変わらない線をさがそう`], [`辺 $${apex}${h.base[1]}$`, `$${h.base[1]}$ に近づくと、高さはどうなる？ 高さが変わらない線をさがそう`]]),
            why: whyRail(h.base, `$${p1}$`),
          });
        }
        const f = af(g, { T: [T0, [at(P[h.b]), isAns ? 'e' : 'b', 0.26, 'mv']], hi, add: [bar] }, last);
        const mvT = (t: number): Scene => af(g, { T: [T0, [at(lerpP(P[apex], P[h.b], ease(t))), isAns ? 'e' : 'b', 0.26, 'mv']], hi, add: [bar, { id: 'm1', a: P[h.base[0]], b: lerpP(P[apex], P[h.b], ease(t)), pen: isAns ? 'e' : 'b', w: 2.4 }, { id: 'm2', a: P[h.base[1]], b: lerpP(P[apex], P[h.b], ease(t)), pen: isAns ? 'e' : 'b', w: 2.4 }] });
        const wrong: [string, string][] = other.filter((n) => n !== 'O' && n !== 'P' && differ(h.base + n, h.of)).slice(0, 1).map((n) => [`$△${h.base}${n}$`, `点 $${n}$ は、$${h.base}$ に平行な線 $${p1}$ の上にあるかな？`]);
        b.add(eq(`△${h.of}`, `#${isAns ? 'e' : 'b'}{△${h.T}}`), {
          label: i ? '底辺をかえて見る' : '頂点をすべらせる',
          goal: i ? 'べつの辺を底辺にして、またさがす' : '面積を変えずに、頂点を動かす',
          desc: `$${p1}//${p2}$ だから、底辺 $#c{${h.base}}$ が共通で **高さが等しい**。頂点を $${apex}$ から $${h.b}$ へ動かしても、面積は同じ`,
          fig: f,
          tween: mvT,
          ms: 2200,
          quiz: choose(i ? `底辺 $${h.base}$ が共通で、${fmtTri(h.of)} と面積の等しい三角形は？` : `${fmtTri(h.of)} と ${fmtTri(h.T)} について、言えることは？`, i ? fmtTri(h.T) : '面積が等しい', i ? [...wrong, ...a.no.filter(([t]) => differ(t.slice(1), h.of)).map(([t, w]): [string, string] => [`$${t}$`, w])].filter(([t]) => t !== fmtTri(h.T)).slice(0, 2) : [['合同である', '形はちがっているね。底辺と高さだけが、同じだよ'], ['まわりの長さが等しい', 'ななめの辺の長さは、変わっているよ']]),
          why: i ? (i === 1 ? why('なぜ、底辺をかえるの？', '三角形の底辺は、**3つの辺のどれでもよい**。底辺をかえると、べつの平行線が使える。', [{ fig: f, note: `こんどは、底辺 $${h.base}$ と、それに平行な $${p1}$` }], '底辺をかえたら、頂点も高さもかわる。**平行な組** を、もう一度たしかめよう。') : undefined) : why('「面積が等しい」と「合同」は、ちがうの？', '合同は **形も大きさも** 同じこと。面積が等しいだけなら、形はちがってよい。', [{ lines: [eq('△ABC', '△DEF'), eq('△ABC', '△DEF', '≡')], note: '上の $=$ は **面積** が等しい。下の $≡$ は **合同**' }], '合同なら面積も等しい。でも、面積が等しくても、合同とはかぎらない。'),
        });
        last = f;
      } else if (h.how === 'sub') {
        const op = h.plus ? '+' : '-';
        const C2 = h.com2 ?? h.com;
        const f = af(g, { T: [[h.of, 'a', 0.28, 'giv'], [h.T, 'e', 0.28, 'got'], [h.com, 'g', 0.2, 'com'], ...(C2 === h.com ? [] : [[C2, 'g', 0.2, 'com2'] as TriSpec])] }, last);
        b.group({ label: h.plus ? '同じ部分をたす' : '同じ部分をひく', goal: h.plus ? '等しい面積に、共通な部分をたす' : '等しい面積から、共通な部分をひく', desc: C2 === h.com ? `${fmtTri(h.big[0])} と ${fmtTri(h.big[1])} の両方${h.plus ? 'に、' : 'から、'}**共通な** ${fmtTri(h.com)} を${h.plus ? 'たす' : 'ひく'}` : `${fmtTri(h.big[0])}、${fmtTri(h.big[1])} から、面積の等しい ${fmtTri(h.com)}、${fmtTri(C2)} をひく`, quiz: choose(`${fmtTri(h.big[0])} と ${fmtTri(h.big[1])} の両方${h.plus ? 'に' : 'から'}、何を${h.plus ? 'たす' : 'ひく'}？`, C2 === h.com ? `共通な ${fmtTri(h.com)}` : `面積の等しい ${fmtTri(h.com)} と ${fmtTri(C2)}`, [[fmtTri(h.of), `${fmtTri(h.of)} を作りたいんだね。${h.plus ? 'たりない' : 'よぶんな'}部分は、どこかな？`], [fmtTri(h.T), `${h.plus ? 'たりない' : 'よぶんな'}部分は、どこかな？ 図で見くらべよう`]]) });
        b.step(eq(`△${h.big[0]}${op}#g{△${h.com}}`, `△${h.big[1]}${op}#g{△${C2}}`), { label: `両方${h.plus ? 'にたす' : 'からひく'}`, desc: `同じ面積${h.plus ? 'に、同じ面積をたしても' : 'から、同じ面積をひいても'}、等しいまま`, fig: f, why: why(`なぜ、${h.plus ? 'たしても' : 'ひいても'}等しいの？`, `等式の性質と同じ。**等しいもの${h.plus ? 'に、等しいものをたしても' : 'から、等しいものをひいても'}、等しい**。`, [{ fig: f, note: `灰色が、${C2 === h.com ? '両方に共通な部分' : '面積の等しい部分'}` }], '底辺が平行線の上に無い三角形は、**たす・ひく** の形で考える。') });
        b.step(eq(`#a{△${h.of}}`, `#e{△${h.T}}`), { label: '残りをくらべる', desc: `${h.plus ? 'たしてできた' : '残った'}三角形の面積も等しい` });
        last = f;
      } else {
        const sg = lineOf(g, h.seg);
        const [u, w] = [h.seg[0], h.seg[1]];
        const f = af(g, { T: [[h.of, 'a', 0.26, 'giv'], [h.T, isAns ? 'e' : 'c', 0.26, 'got']], add: [{ id: 'x1', a: P[u], b: P[h.mid], pen: 'b', w: 5, tick: 1 }, { id: 'x2', a: P[h.mid], b: P[w], pen: 'b', w: 5, tick: 1 }, { id: 'ht', a: P[h.top], b: foot(P[h.top], P[u], P[w]), dash: true, pen: 'g' }] }, last);
        void sg;
        b.add(eq(`△${h.of}`, `#${isAns ? 'e' : 'c'}{△${h.T}}`), {
          label: '底辺の長さが同じ',
          goal: `中点 ${h.mid} で分かれた2つの三角形をくらべる`,
          desc: `$${u}${h.mid}=${h.mid}${w}$ で、頂点 $${h.top}$ が共通。**底辺の長さも高さも等しい** から、面積は同じ`,
          fig: f,
          quiz: choose(`底辺を $${u}${h.mid}$、$${h.mid}${w}$ とみると、高さは？`, `頂点 $${h.top}$ が同じだから、等しい`, [['三角形の形がちがうから、ちがう', `高さは、頂点 $${h.top}$ から直線 $${h.seg}$ までのきょり。頂点は同じだね`], [`$${h.top}${u}$ と $${h.top}${w}$ の長さによる`, `高さは、直線 $${h.seg}$ に **垂直に** はかるよ`]]),
          why: why('なぜ、高さが同じなの？', `2つの底辺は **同じ直線の上**。頂点も同じ点だから、その直線までのきょりは1つしかない。`, [{ fig: f, note: `点線が、2つの三角形に **共通な高さ**` }], '形がちがっても、底辺と高さが同じなら、面積は等しい。'),
        });
        last = f;
      }
    });
    if (ans.length > 1) b.add(say(ans.map((t) => `$△${t}$`).join('、')), { label: 'すべて答える', goal: '見つけた三角形を、ぜんぶならべる', desc: `**すべて** と言われたら、底辺をかえながら、もれなくさがす。ぜんぶで $${ans.length}$ つ`, fig: af(g, { T: [T0, ...ans.map((t, i): TriSpec => [t, (['e', 'c', 'd'] as const)[i], 0.16, `r${i}`])] }, last) });
    const chkL: Record<Ek, string> = { tr: `合同ではないが、底辺と高さが同じ（または、同じ部分をひいた残り）になっている。`, pa: '対角線で分けた4つの小さい三角形は、どれも平行四辺形の4分の1。大きい三角形は、どれも半分。', pe: '底辺を $AC$、$AE$、$CF$ とかえて、平行な線を3組とも使った。', pb: '$△EBC$ は、点 $E$ がどこにあっても、平行四辺形の半分。', ex: '底辺を $BE$、$BF$ とかえて、平行な線を2組とも使った。', th: '$DE//BC$ なら、左右の三角形の面積は、いつも等しい。', mp: '$AM$ は、三角形の面積を2等分する線。点 $P$ がどこにあっても、左右の面積は等しい。' };
    return b.done({ answer: ans.map((t) => `$△${t}$`).join('、'), check: chkL[a.g], doneGoal: 'すべて見つかった' });
  },
  make: (t) => vals('eqa', [], [t.pick(EQA).v, t.pick(SHAPES).v]),
};

/* ================= 底辺の比と面積の比 ================= */

type Rk = 'bd' | 'md' | 'pg' | 'dg';
interface RatP {
  k: Rk;
  s: Rat;
  m: Rat;
  n: Rat;
}
const RT: Record<Rk, { t: string; w: string; sg: [string, string, string]; intro: (r: string) => string; big: string }> = {
  bd: { t: '△ABC の辺 BC 上の点 D → △ABD', w: 'ABD', sg: ['B', 'D', 'C'], intro: (r) => `$△ABC$ の辺 $BC$ の上に、$BD:DC=${r}$ となる点 $D$ をとる。`, big: 'ABC' },
  md: { t: '△ABC で、AD の中点 E → △EBD', w: 'EBD', sg: ['B', 'D', 'C'], intro: (r) => `$△ABC$ の辺 $BC$ の上に、$BD:DC=${r}$ となる点 $D$ をとり、$AD$ の中点を $E$ とする。`, big: 'ABC' },
  pg: { t: '▱ABCD の辺 BC 上の点 E → △ABE', w: 'ABE', sg: ['B', 'E', 'C'], intro: (r) => `$▱ABCD$ の辺 $BC$ の上に、$BE:EC=${r}$ となる点 $E$ をとる。`, big: 'ABC' },
  dg: { t: '▱ABCD の対角線 BD 上の点 P → △ABP', w: 'ABP', sg: ['B', 'P', 'D'], intro: (r) => `$▱ABCD$ の対角線 $BD$ の上に、$BP:PD=${r}$ となる点 $P$ をとる。`, big: 'ABD' },
};
const isPg = (k: Rk): boolean => k === 'pg' || k === 'dg';
function ratGeo(p: RatP): Af {
  /* 比が大きいときも、図がつぶれないように、見やすい所にとどめる */
  const r = Math.min(0.8, Math.max(0.2, num(p.m) / (num(p.m) + num(p.n))));
  if (isPg(p.k)) {
    const g = pgAt(64, 140, 196, 40);
    const P: Pts = { A: g.A, B: g.B, C: g.C, D: g.D };
    if (p.k === 'pg') P.E = lerpP(g.B, g.C, r);
    else P.P = lerpP(g.B, g.D, r);
    return { h: 206, P, L: p.k === 'pg' ? ['AB', 'BC', 'DC', 'AD', 'AE'] : ['AB', 'BC', 'DC', 'AD', 'BD', 'AP'], alt: p.k === 'pg' ? '平行四辺形 ABCD の辺 BC の上に点 E をとり、A と結んだ図' : '平行四辺形 ABCD の対角線 BD の上に点 P をとり、A と結んだ図', ...(p.k === 'dg' ? { from: { P: g.A } } : {}) };
  }
  /* A の真下と D が近いと、高さの点線が AD と重なって見えないので、A を左右にずらす */
  const P: Pts = { A: [r > 0.28 && r < 0.5 ? 200 : 140, 182], B: [40, 42], C: [303, 42] };
  P.D = lerpP(P.B, P.C, r);
  if (p.k === 'md') P.E = mid(P.A, P.D);
  return { h: 212, P, L: ['AB', 'AC', 'BC', 'AD', ...(p.k === 'md' ? ['BE'] : [])], alt: `三角形 ABC の辺 BC の上に点 D をとり、A と結んだ図${p.k === 'md' ? '。AD のまん中の点 E と B も結んである' : ''}`, ...(p.k === 'md' ? { from: { E: P.B } } : {}) };
}
export const rat: Sub<RatP> = {
  kind: {
    k: 'rat',
    name: '底辺の比と面積',
    group: G_AREA,
    sub: '高さが同じ三角形をくらべる',
    form: '{a}\nもとの図形の面積：{0} cm²\n辺を分ける比　{1} ： {2}',
    f: [numField('もとの面積'), numField('比の左'), numField('比の右')],
    o: [{ name: '図と求める面積', items: (['bd', 'md', 'pg', 'dg'] as const).map((k) => ({ v: k, t: RT[k].t })) }],
    ex: [vals('rat', [30, 2, 3], ['bd']), vals('rat', [40, 3, 1], ['pg']), vals('rat', [48, 1, 2], ['md']), vals('rat', [36, 1, 2], ['dg'])],
  },
  read(v) {
    const k = rOpt(v, 0, ['bd', 'md', 'pg', 'dg'] as const),
      s = rLen(v, 0, 'もとの面積', 1000, 'cm²');
    const rd = (i: number, w: string): Rat => {
      const q = rNum(v.f[i] ?? [], w, { noFrac: true });
      if (num(q) <= 0) throw new UserError(`${w}は、0 より大きい数にしてください`);
      if (q.d !== 1) throw new UserError(`${w}は、整数にしてください`);
      if (num(q) > 20) throw new UserError(`${w}は、20 までにしてください`);
      return q;
    };
    return { k, s, m: rd(1, '比の左'), n: rd(2, '比の右') };
  },
  fig: (p, blank) => ratFig(p, {}, null, blank),
  text: (p) => `面積の比：${isPg(p.k) ? '平行四辺形' : '三角形'} ${tx(p.s)}cm²、${tx(p.m)}：${tx(p.n)} で △${RT[p.k].w}`,
  ask: (p) => ({ text: `${RT[p.k].intro(`${tx(p.m)}:${tx(p.n)}`)}\n${isPg(p.k) ? '平行四辺形' : '$△ABC$'} の面積が $${cm2(p.s)}$ のとき、$△${RT[p.k].w}$ の面積を求めよう。` }),
  start: (p) => `△${RT[p.k].w} の面積を求める`,
  solve(p) {
    const b = steps(),
      R = RT[p.k],
      [u, x, w] = R.sg,
      sum = qadd(p.m, p.n),
      S = isPg(p.k) ? half(p.s) : p.s;
    const T1 = p.k === 'md' ? 'ABD' : R.w,
      v1 = qdiv(qmul(S, p.m), sum),
      v = p.k === 'md' ? half(v1) : v1;
    let last = ratFig(p, {});
    b.start(say(`$${u}${x}:${x}${w}=#a{${tx(p.m)}}:#c{${tx(p.n)}}$`), { label: '問題の図', goal: `△${R.w} の面積を求める`, desc: `${isPg(p.k) ? '平行四辺形' : '$△ABC$'} の面積は $${cm2(p.s)}$。比から、面積を考える`, fig: last });
    if (isPg(p.k)) {
      last = ratFig(p, { T: [[R.big, 'b', 0.2, 'half']], ...(p.k === 'pg' ? { add: [{ id: 'AC', a: ratGeo(p).P.A, b: ratGeo(p).P.C, help: true }] } : {}) }, last);
      b.add(eq(`△${R.big}`, `${tx(p.s)}÷2=#b{${cm2(S)}}`), { label: '平行四辺形の半分', goal: '対角線で、三角形をつくる', desc: `${p.k === 'pg' ? '対角線 $AC$ をひく。' : ''}対角線は、平行四辺形の面積を **2等分** する`, fig: last, quiz: choose(`$△${R.big}$ の面積は？`, M(cm2(S)), ngv(S, [[cm2(p.s), p.s, 'それは、平行四辺形ぜんぶの面積だよ'], [cm2(qdiv(p.s, Q(4))), qdiv(p.s, Q(4)), '対角線1本で分けると、いくつの三角形になる？'], [cm2(qdiv(p.s, Q(3))), qdiv(p.s, Q(3)), '合同な2つの三角形に分かれるよ']])), why: why('なぜ、ちょうど半分なの？', '対角線で分けた2つの三角形は、**合同** だから。', [{ lines: [eq('AB', 'CD'), eq('BC', 'DA'), say(`$${p.k === 'pg' ? 'AC' : 'BD'}$ は共通`)], note: '3組の辺がそれぞれ等しい' }], '対角線は2本あるが、**どちらで切っても** 半分になる。') });
    }
    const other = `A${x}${w}`;
    last = ratFig(p, { T: [[T1, 'a', 0.26, 'x1'], [other, 'c', 0.2, 'x2']], ht: true, ...(p.k === 'pg' ? { add: [{ id: 'AC', a: ratGeo(p).P.A, b: ratGeo(p).P.C, pen: 'b' as Pen }] } : {}) }, last);
    b.add(eq(`△A${u}${x}:△${other}`, `#a{${tx(p.m)}}:#c{${tx(p.n)}}`), { label: '高さが同じ', goal: `直線 ${u}${w} の上に底辺がある2つをくらべる`, desc: `底辺を $${u}${x}$、$${x}${w}$ とみると、頂点 $A$ が共通で **高さが同じ**。だから、面積の比は底辺の比と同じ`, fig: last, quiz: choose(`$△A${u}${x}$ と $△${other}$ の面積の比は？`, M(`${tx(p.m)}:${tx(p.n)}`), num(p.m) === num(p.n) ? [['$1:2$', '底辺の長さが同じだよ。高さも同じだね'], ['決まらない', '高さは、どちらも頂点 $A$ から同じ直線までのきょりだよ']] : [[`$${tx(p.n)}:${tx(p.m)}$`, `順番に気をつけよう。$${u}${x}$ は、どちらの三角形の底辺？`], ['$1:1$', '高さは同じだね。底辺の長さは、どうかな？']]), why: why('なぜ、面積の比が底辺の比になるの？', '面積は 底辺×高さ÷2。**高さが同じ** なら、底辺が2倍、3倍になると、面積も2倍、3倍になる。', [{ fig: last, note: '点線が、2つの三角形に共通な高さ' }], '高さが **ちがう** 三角形どうしでは、底辺の比だけでは決まらない。') });
    const fr = `[${tx(p.m)}/${tx(sum)}]`;
    b.group({ label: '全体の何分のいくつ', goal: `△${T1} が、△${R.big} のどれだけかを出す`, desc: `$${tx(p.m)}:${tx(p.n)}$ に分けると、全体は $${tx(p.m)}+${tx(p.n)}=${tx(sum)}$。$△${T1}$ は、そのうちの $${tx(p.m)}$`, quiz: choose(`$△${T1}$ は、$△${R.big}$ の何倍？`, `$${fr}$ 倍`, [...(num(p.m) !== num(p.n) ? [[`$${num(p.n) === 1 ? tx(p.m) : `[${tx(p.m)}/${tx(p.n)}]`}$ 倍`, `それは、$△${other}$ とくらべた割合。全体は、$${tx(p.m)}+${tx(p.n)}$ だよ`] as [string, string], [`$[${tx(p.n)}/${tx(sum)}]$ 倍`, `それは、$△${other}$ のほうの割合だよ`] as [string, string]] : [['$1$ 倍', `$△${T1}$ は、$△${R.big}$ の一部だよ`] as [string, string], ['$[1/3]$ 倍', '同じ大きさの2つに分かれているよ'] as [string, string]])]) });
    b.step(eq(`△${T1}`, `${tx(S)}×${fr}`), { label: '式にする', desc: `$△${R.big}=${cm2(S)}$ に、割合をかける`, why: why('なぜ、比の数をたすの？', `全体の底辺 $${u}${w}$ は、$${u}${x}$ と $${x}${w}$ を **合わせたもの** だから。`, [{ lines: [eq('"全体"', `${tx(p.m)}+${tx(p.n)}=${tx(sum)}`)], note: `全体を $${tx(sum)}$ 等分した、${tsu(tx(p.m))}分が $△${T1}$` }], `$${num(p.n) === 1 ? tx(p.m) : `[${tx(p.m)}/${tx(p.n)}]`}$ をかけると、「もう一方の三角形とくらべた割合」になってしまう。`) });
    b.step(eq(`△${T1}`, `#${p.k === 'md' ? 'a' : 'e'}{${cm2(v1)}}`), { label: '計算する', desc: M(`${tx(S)}×${fr}=${mx(v1)}`) });
    if (p.k === 'md') {
      const g = ratGeo(p);
      last = ratFig(p, { T: [['EBD', 'e', 0.26, 'x1'], ['ABE', 'g', 0.16, 'x2']], add: [{ id: 'y1', a: g.P.A, b: g.P.E, pen: 'b', w: 4, tick: 1 }, { id: 'y2', a: g.P.E, b: g.P.D, pen: 'b', w: 4, tick: 1 }] }, last);
      b.add(eq('△EBD', `△ABD÷2=#e{${cm2(v)}}`), { label: '中点でさらに半分', goal: '△ABD を、BE で2つに分ける', desc: '底辺を $AE$、$ED$ とみると、長さが同じで、頂点 $B$ が共通。面積は **半分ずつ**', fig: last, quiz: choose('$△EBD$ の面積は？', M(cm2(v)), ngv(v, [[cm2(v1), v1, 'それは、$△ABD$ ぜんぶの面積だよ'], [cm2(qdiv(v1, Q(4))), qdiv(v1, Q(4)), '底辺は半分。でも、高さは同じままだよ'], [cm2(half(p.s)), half(p.s), 'まず $△ABD$ の面積を出して、その半分を考えよう']])) });
    }
    const rest1 = qsub(S, v1);
    return b.done({ answer: `$△${R.w}=${cm2(v)}$`, check: p.k === 'md' ? `$△EBD$ の2つ分が $△ABD=${cm2(v1)}$。$△ADC=${tx(p.s)}-${mx(v1)}=${mx(rest1)}$ で、$${mx(v1)}:${mx(rest1)}=${tx(p.m)}:${tx(p.n)}$ になっている。` : `残りの $△${other}$ は $${tx(S)}-${mx(v1)}=${mx(rest1)}$。$${mx(v1)}:${mx(rest1)}=${tx(p.m)}:${tx(p.n)}$ になっている。`, doneGoal: '面積が分かった' });
  },
  make: (t) =>
    until(() => {
      const k = t.pick(['bd', 'md', 'pg', 'dg'] as const),
        m = t.ri(1, 5),
        n = t.ri(1, 5);
      if (m === n) return null;
      const g = (a: number, b: number): number => (b ? g(b, a % b) : a);
      if (g(m, n) > 1) return null;
      const u = (m + n) * (k === 'bd' ? 1 : 2);
      const s = u * t.ri(2, 8);
      return s <= 90 && s >= 12 && vals('rat', [s, m, n], [k]);
    }),
};
function ratFig(p: RatP, o: AfOpt & { ht?: boolean } = {}, prev?: Scene | null, blank?: boolean): Scene {
  const g = ratGeo(p),
    [u, x, w] = RT[p.k].sg,
    F = foot(g.P.A, g.P[u], g.P[w]);
  const from: P2 = p.k === 'dg' ? g.P.C : [171, 160];
  return af(g, { ...o, T: o.T ?? [[RT[p.k].w, 'a']], add: [...(o.add ?? []), ...(o.ht ? [{ id: 'ht', a: g.P.A, b: F, dash: true, pen: 'b' as Pen, w: 2.4 }] : [])], els: [lenTxt('rm', g.P[u], g.P[x], blank ? CIRC[1] : tx(p.m), from, 'a', 17), lenTxt('rn', g.P[x], g.P[w], blank ? CIRC[2] : tx(p.n), from, 'c', 17), ...(o.els ?? [])] }, prev);
}
