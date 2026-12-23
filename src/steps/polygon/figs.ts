/* この単元の図。どれも「幅 343 の紙」の上の点を決めて、anglefig の angleScene で図にする。
 *
 *   ring     へこみのない n 角形（わざと少しゆがめて、正多角形の話だと思われないようにする）
 *   fan      1つの頂点から対角線で分けた図　　hub  中の1点から分けた図　　edge  辺の上の1点から分けた図
 *   outs     外角をならべた図。小さくすると、外角が1点に集まる
 *   tanGon   外角の大きさを決めて作る多角形（角の大きさが、図の上でも正しい）
 *   corner   何角形かが、まだ分からないとき・角が多すぎるときの、1つの頂点のまわりだけの図
 *   pencil   辺にそって進み、頂点で向きを変える鉛筆 */
import { angleScene, fitTo, innerW, outerW, slideW, type AngSpec, type Box, type FigSpec, type LineSpec, type NameSpec, type Wedge } from '../../figure/anglefig.ts';
import { add, centroid, dirOf, lerpP, mid, mul, polar, sub } from '../../figure/geom.ts';
import { circ, curve, dotp, poly, txt, type El, type P2, type Pen, type Scene } from '../../figure/scene.ts';
import { gon, reg, tu, CYC, ringPen } from './base.ts';

export const H = 212;
const BOX: Box = { x0: 44, y0: 24, x1: 299, y1: 188 };
/** 角を1つ書く */
export const an = (id: string, w: Wedge, v: string, pen: Pen, o: Partial<AngSpec> = {}): AngSpec => ({ id, w, v, pen, ...o });

/** 図のならび。前の図の文字の場所を、なるべく受けつぐ */
export function frames(...ss: readonly FigSpec[]): Scene[] {
  const out: Scene[] = [];
  for (const s of ss) out.push(angleScene(s, out[out.length - 1]));
  return out;
}

/* ---- へこみのない多角形 ---- */

/** これより角が多いと、とちゅうを「…」にした図にする */
export const EXACT = 12;
const JIT = [0, 0.13, -0.1, 0.1, -0.13, 0.09, -0.06, 0.1, -0.1, 0.06, -0.08, 0.07];
/** だ円の上に、少しずらしながら点をならべる（だ円の上の点をつなぐと、かならずへこみのない形になる）。左まわり、A がはじめ */
export function ring(n: number, box: Box = BOX): P2[] {
  const c: P2 = [(box.x0 + box.x1) / 2, (box.y0 + box.y1) / 2],
    rx = (box.x1 - box.x0) / 2,
    ry = (box.y1 - box.y0) / 2;
  const from = n === 4 ? 128 : n === 3 ? 104 : 96;
  return Array.from({ length: n }, (_, i): P2 => {
    const a = ((from + ((i + (n <= EXACT ? JIT[i] : 0)) * 360) / n) * Math.PI) / 180;
    return [c[0] + rx * Math.cos(a), c[1] + ry * Math.sin(a)];
  });
}
/** 角が多いときの省略図：上の A から、左に4つ・右に4つだけ頂点をかき、下は「…」 */
function bigRing(box: Box = BOX): { ps: P2[]; gap: P2[] } {
  const c: P2 = [(box.x0 + box.x1) / 2, (box.y0 + box.y1) / 2],
    rx = (box.x1 - box.x0) / 2,
    ry = (box.y1 - box.y0) / 2;
  const at = (d: number): P2 => [c[0] + rx * Math.cos((d * Math.PI) / 180), c[1] + ry * Math.sin((d * Math.PI) / 180)];
  const S = 33;
  return { ps: [...[0, 1, 2, 3, 4].map((i) => at(90 + S * i)), ...[4, 3, 2, 1].map((i) => at(90 - S * i))], gap: Array.from({ length: 13 }, (_, i) => at(90 + S * 4 + ((360 - 8 * S) * i) / 12)) };
}
export interface Shape {
  n: number;
  big: boolean;
  ps: P2[];
  /** 三角形に分けるときの、となりあう頂点の組（省略した所はのぞく）と、その番号 */
  edges: { a: P2; b: P2; i: number; no: string }[];
  sides: LineSpec[];
  back: El[];
}
/** n が大きいか、null（まだ分からない）なら省略図 */
export function shape(n: number | null, box: Box = BOX): Shape {
  if (n !== null && n <= EXACT) {
    const ps = ring(n, box);
    return { n, big: false, ps, edges: ps.map((a, i) => ({ a, b: ps[(i + 1) % n], i, no: `${i + 1}` })), sides: ps.map((a, i) => ({ id: `s${i}`, a, b: ps[(i + 1) % n], w: 2.4 })), back: [] };
  }
  const { ps, gap } = bigRing(box),
    m = ps.length;
  const edges = ps.flatMap((a, i) => (i === 4 ? [] : [{ a, b: ps[(i + 1) % m], i, no: i < 4 ? `${i + 1}` : n === null ? '？' : `${n - (m - 1 - i)}` }]));
  return { n: n ?? 0, big: true, ps, edges, sides: edges.map((e) => ({ id: `s${e.i}`, a: e.a, b: e.b, w: 2.4 })), back: [curve('gap', gap, { dash: true, o: 0.6 }), txt('dots', lerpP(gap[6], [171, 106], 0.17), '…', { size: 20, pen: 'g' })] };
}
/** 塗った三角形。色は番号の順 */
const triEl = (i: number, p: P2, a: P2, b: P2, o: Partial<{ pen: Pen; fill: number }> = {}): El => poly(`t${i}`, [p, a, b], { pen: o.pen ?? CYC[i % 4], fill: o.fill ?? 0.17, line: false });
/** 三角形の番号などを書く場所：分ける点から見て、向かいの辺に近いほう */
const labelAt = (p: P2, a: P2, b: P2, k: number = 0.68): P2 => lerpP(p, mid(a, b), k);
/** 三角形 pab の中で、文字（はばの半分 hx、高さの半分 hy）が、どの辺からもいちばんはなれる所。arc は、頂点にある角の印の大きさ（印にもかからないようにする）。room が負なら、文字が辺にかかる */
function spot(p: P2, a: P2, b: P2, hx: number, hy: number, arc = 0): { at: P2; room: number } {
  const ts = [p, a, b];
  let best = { at: labelAt(p, a, b), room: -Infinity };
  for (let k = 0.4; k < 0.9; k += 0.04)
    for (let s = 0.3; s < 0.71; s += 0.05) {
      const at = lerpP(p, lerpP(a, b, s), k);
      const room = Math.min(
        ...ts.map((u, i) => {
          const v = ts[(i + 1) % 3],
            [nx, ny] = [v[1] - u[1], u[0] - v[0]],
            L = Math.hypot(nx, ny);
          return (Math.abs((at[0] - u[0]) * nx + (at[1] - u[1]) * ny) - hx * Math.abs(nx) - hy * Math.abs(ny)) / L;
        }),
        ...(arc ? ts.map((u) => Math.hypot(Math.max(0, Math.abs(at[0] - u[0]) - hx), Math.max(0, Math.abs(at[1] - u[1]) - hy)) - arc) : []),
      );
      if (room > best.room) best = { at, room };
    }
  return best;
}
/** 1つの頂点 p から分けた三角形。色と番号つき（番号は 1 から） */
export function triMarks(ts: readonly { p: P2; a: P2; b: P2 }[]): El[] {
  return ts.flatMap((t, i) => [triEl(i, t.p, t.a, t.b), txt(`n${i}`, spot(t.p, t.a, t.b, 5, 7).at, `${i + 1}`, { pen: CYC[i % 4], size: 15, bold: true })]);
}
/** 三角形の3つの角の印 */
const corners = (i: number, p: P2, a: P2, b: P2, pen: Pen): AngSpec[] =>
  [0, 1, 2].map((k) => {
    const w = innerW([p, a, b], k);
    return { id: `c${i}-${k}`, w, pen, r: w.a1 - w.a0 < 24 ? 26 : 17, fill: 0.5 };
  });

/** 1つの頂点から分ける。st：0 多角形だけ、1 対角線、2 三角形に番号、3 三角形の角に色（どれも 180°） */
export function fan(n: number | null, st: 0 | 1 | 2 | 3, o: { h?: number; alt?: string } = {}): FigSpec {
  const h = o.h ?? H,
    s = shape(n, { ...BOX, y1: h - 24 }),
    A = s.ps[0],
    m = s.ps.length;
  /* A をふくまない辺1つにつき、三角形が1つ */
  const es = s.edges.filter((e) => e.i !== 0 && e.i !== m - 1);
  const no = (e: { i: number }): string => (s.big ? (e.i < 4 ? `${e.i}` : n === null ? '？' : `${n - 2 - (m - 2 - e.i)}`) : `${e.i}`);
  const pen = (e: { i: number }): Pen => CYC[(e.i - 1) % 4];
  const tris = st >= 2 ? es.map((e) => triEl(e.i, A, e.a, e.b, { pen: pen(e) })) : [];
  const small = !s.big && s.n > 6;
  /* 番号や 180° は、三角形の中に入る所へ置く。180° が入らない細い三角形には、書かない（1つは、かならず書く） */
  const size = st === 3 ? (small || s.big ? 11 : 13) : small || s.big ? 13 : 16;
  const at = es.map((e) => spot(A, e.a, e.b, st === 3 ? size : size * 0.28 * no(e).length, size * 0.45, st === 3 ? 17 : 0));
  const top = Math.max(...at.map((q) => q.room));
  return {
    h,
    back: [...s.back, ...tris],
    lines: [...s.sides, ...(st >= 1 ? s.ps.slice(2, m - 1).map((p, i): LineSpec => ({ id: `d${i}`, a: A, b: p, pen: 'b', w: 2.2 })) : [])],
    angs: st === 3 ? es.flatMap((e) => corners(e.i, A, e.a, e.b, pen(e))) : [],
    els: st === 2 || st === 3 ? es.map((e, i) => txt(`n${e.i}`, at[i].at, st === 3 ? '180°' : no(e), { pen: pen(e), size, bold: true })).filter((_, i) => st !== 3 || at[i].room >= Math.min(1, top)) : [],
    names: [{ p: A, v: 'A', from: centroid(s.ps), dot: true }],
    alt: o.alt ?? `${n === null ? '何角形か、まだ分からない多角形' : gon(n)}${st ? 'を、頂点 A からの対角線で三角形に分けた図' : ''}`,
  };
}
/** 中の1点 P から分ける。st：0 多角形と点、1 三角形に番号、2 三角形の角に色、3 P のまわりの 360° が目立つ */
export function hub(n: number, st: 0 | 1 | 2 | 3, o: { h?: number } = {}): FigSpec {
  const h = o.h ?? H,
    s = shape(n, { ...BOX, y1: h - 24 }),
    P = add(centroid(s.ps), [4, -3]);
  const pen = (i: number): Pen => ringPen(i, n);
  const small = n > 8;
  return {
    h,
    back: st ? s.edges.map((e) => triEl(e.i, P, e.a, e.b, { pen: pen(e.i), fill: st === 3 ? 0.08 : 0.17 })) : [],
    lines: [...s.sides, ...(st ? s.ps.map((p, i): LineSpec => ({ id: `d${i}`, a: P, b: p, pen: 'b', w: 2 })) : [])],
    angs: st === 2 ? s.edges.flatMap((e) => corners(e.i, P, e.a, e.b, pen(e.i))) : st === 3 ? s.edges.flatMap((e) => corners(e.i, P, e.a, e.b, pen(e.i)).slice(1)) : [],
    els: [
      ...(st === 1 || st === 2 ? s.edges.map((e) => txt(`n${e.i}`, labelAt(P, e.a, e.b, st === 2 ? 0.6 : 0.62), st === 2 ? '180°' : e.no, { pen: pen(e.i), size: st === 2 ? 12 : 15, bold: true })).filter((_, i) => st !== 2 || !small || i % 2 === 0) : []),
      ...(st === 3 ? [circ('full', P, 17, { pen: 'e', fill: 0.3, hot: true }), txt('f', P, '360°', { pen: 'e', size: 14, bold: true, box: true, dy: -30 })] : []),
      dotp('P', P, { pen: 'k', r: 4 }),
    ],
    names: st === 0 ? [{ p: P, v: 'P' }] : [],
    alt: `${gon(n)}${st ? `を、中の点 P から ${tu(n)}の三角形に分けた図` : 'と、その中の点 P'}${st === 3 ? '。P のまわりの角に印' : ''}`,
  };
}
/** 辺の上の1点 P から分ける。st は hub と同じ（3 は、P に集まる一直線の角） */
export function edge(n: number, st: 0 | 1 | 2 | 3, o: { h?: number } = {}): FigSpec {
  const h = o.h ?? H,
    s = shape(n, { ...BOX, y1: h - 24 });
  /* いちばん下にある辺をえらぶ */
  const k = s.edges.reduce((m, e) => (e.a[1] + e.b[1] < s.edges[m].a[1] + s.edges[m].b[1] ? e.i : m), 0),
    P = mid(s.edges[k].a, s.edges[k].b);
  const es = Array.from({ length: n - 1 }, (_, j) => ({ ...s.edges[(k + 1 + j) % n], j }));
  const small = n > 8;
  return {
    h,
    back: st ? es.map((e) => triEl(e.j, P, e.a, e.b, { fill: st === 3 ? 0.08 : 0.17 })) : [],
    lines: [...s.sides, ...(st ? es.slice(1).map((e): LineSpec => ({ id: `d${e.j}`, a: P, b: e.a, pen: 'b', w: 2 })) : [])],
    angs: [
      ...(st === 2 ? es.flatMap((e) => corners(e.j, P, e.a, e.b, CYC[e.j % 4])) : st === 3 ? es.flatMap((e) => corners(e.j, P, e.a, e.b, CYC[e.j % 4]).slice(1)) : []),
      ...(st === 3 ? [an('flat', { o: P, a0: dirOf(P, s.edges[k].b), a1: dirOf(P, s.edges[k].b) + 180 }, '180°', 'e', { r: 26, hot: true, over: false })] : []),
    ],
    els: [...(st === 1 || st === 2 ? es.map((e) => txt(`n${e.j}`, labelAt(P, e.a, e.b, 0.68), st === 2 ? '180°' : `${e.j + 1}`, { pen: CYC[e.j % 4], size: st === 2 ? 12 : 15, bold: true })).filter((_, i) => st !== 2 || !small || i % 2 === 0) : []), dotp('P', P, { pen: 'k', r: 4 })],
    names: st === 0 ? [{ p: P, v: 'P' }] : [],
    alt: `${gon(n)}${st ? `を、辺の上の点 P から ${tu(n - 1)}の三角形に分けた図` : 'と、その辺の上の点 P'}${st === 3 ? '。P に集まる角は一直線' : ''}`,
  };
}

/* ---- 角の大きさを決めた多角形 ---- */

/** 外角 es（たすと 360°）の多角形。どの辺も1つの円にぴったりさわるように作るので、かならず閉じる。左まわり。最後の頂点と最初の頂点の間の辺が、下に来る */
export function tanGon(es: readonly number[]): P2[] {
  let f = -90;
  return es.map((e) => {
    const p = polar([0, 0], 1 / Math.cos((e * Math.PI) / 360), f + e / 2);
    f += e;
    return p;
  });
}
export const regPts = (n: number, box: Box = BOX): P2[] => fitTo(tanGon(Array<number>(n).fill(360 / n)), box) as P2[];
export const sidesOf = (ps: readonly P2[], o: Partial<LineSpec> = {}, pre: string = 's'): LineSpec[] => ps.map((a, i) => ({ id: `${pre}${i}`, a, b: ps[(i + 1) % ps.length], w: 2.4, ...o }));
/** 頂点 i の先へ、前の辺をのばした線 */
export const rayOf = (ps: readonly P2[], i: number, L: number = 42): LineSpec => ({ id: `r${i}`, a: ps[i], b: polar(ps[i], L, dirOf(ps[(i + ps.length - 1) % ps.length], ps[i])), pen: 'g', w: 1.8, dash: true });

/* ---- 外角を集める ---- */

/** 外角の図で、本当の数だけ角をかくのは、ここまで。これより多いと、角が細くて見えない */
export const OUT_MAX = 24;
/** 外角に色をつけた多角形。inn は、内角にも同じ色をつけるときの濃さ（内角と外角で一直線になるのが見える）。one は、その頂点だけを目立たせるとき。k は大きさ（1 もとのまま、0 に近いほど小さい）。ps が無ければ ring */
export function outs(n: number, k: number, o: { h?: number; labels?: readonly string[]; ps?: P2[]; total?: boolean; pens?: readonly Pen[]; on?: boolean; one?: number; inn?: number } = {}): FigSpec {
  const h = o.h ?? H;
  const ps0 = o.ps ?? ring(Math.min(n, OUT_MAX), { x0: 74, y0: 42, x1: 269, y1: h - 42 }),
    m = ps0.length,
    c: P2 = [171, h / 2],
    g = centroid(ps0);
  /* 小さくしても 0 にはしない（向きが分からなくなるため）。小さくなるほど、紙のまん中へ */
  const s = Math.max(0.02, k);
  const ps = ps0.map((p) => add(lerpP(c, g, s), mul(sub(p, g), s)));
  /* 1点に集まるほど、おうぎ形を大きくする（集まって1周になったことが、見えるように） */
  const grow = 16 * (1 - s) * (1 - s);
  const L = 32 + grow;
  const pens = o.pens ?? ps.map((_, i) => ringPen(i, m));
  return {
    h,
    lines: [...sidesOf(ps), ...ps.map((_, i): LineSpec => ({ ...rayOf(ps, i, L), w: 2 }))],
    angs:
      o.on === false
        ? []
        : ps.flatMap((p, i) => {
            const far = o.one !== undefined && o.one !== i;
            return [
              an(`e${i}`, slideW(outerW(ps0, i), p), o.labels?.[i] ?? '', pens[i], { r: 24 + grow, fill: 0.42, ...(far ? { o: 0.25 } : {}) }),
              ...(o.inn && !far ? [an(`i${i}`, innerW(ps0, i), '', pens[i], { r: m > 10 ? 12 : 24, fill: 0.2, ...(o.inn < 1 ? { o: o.inn } : {}) })] : []),
            ];
          }),
    els: o.total ? [circ('full', c, 54, { pen: 'e', w: 2.6 }), txt('f', [c[0], c[1] + 70], '360°', { pen: 'e', size: 18, bold: true })] : [],
    alt: `${gon(n)}の外角${o.inn ? 'と内角に色をつけた図' : o.total ? 'が、1点のまわりに集まって 360° になった図' : 'に色をつけた図'}`,
  };
}

/* ---- 1つの頂点のまわり ---- */

export interface CornerOpt {
  /** 図にかく外角の大きさ（度） */
  e: number;
  inV?: string;
  outV?: string;
  h?: number;
  alt: string;
}
/** 何角形か分からない正多角形の、1つの頂点。のこりは点線 */
export function corner(o: CornerOpt): FigSpec {
  const e = Math.max(14, o.e),
    h = o.h ?? 176,
    O: P2 = [e > 75 ? 190 : 172, 34],
    L = Math.min(104, (h - 60) / Math.sin(Math.min(90, e) * (Math.PI / 180)));
  const A: P2 = [O[0] - 104, O[1]],
    B = polar(O, L, e);
  const l2 = Math.min(34, B[1] + 34 > h - 8 ? 14 : 34);
  return {
    h,
    lines: [
      { id: 'l', a: A, b: O, w: 2.4, tick: 1 },
      { id: 'm', a: O, b: B, w: 2.4, tick: 1 },
      { id: 'r', a: O, b: [O[0] + 104, O[1]], pen: 'g', dash: true, w: 1.8 },
      { id: 'p', a: A, b: polar(A, 34, 180 - e), dash: true, o: 0.5 },
      { id: 'q', a: B, b: polar(B, l2, 2 * e), dash: true, o: 0.5 },
    ],
    angs: [...(o.inV !== undefined ? [an('in', { o: O, a0: e, a1: 180 }, o.inV, 'a', { r: 30 })] : []), ...(o.outV !== undefined ? [an('out', { o: O, a0: 0, a1: e }, o.outV, 'c', e < 40 ? { r: 46, at: { d: e < 24 ? 84 : 66 } } : { r: 32 })] : [])],
    alt: o.alt,
  };
}
/** 図の角が、本当の大きさとちがうときの一言 */
export const rough = (e: number): string => (e < 14 ? '（図の角は、見やすいように大きくかいてある）' : '');

/** 正 n 角形ぜんたい。v 番めの頂点に、内角・外角の印 */
export function regFig(n: number, o: { inV?: string; outV?: string; all?: 'out' | 'in'; h?: number; alt?: string } = {}): FigSpec {
  const h = o.h ?? H,
    ps = regPts(n, { x0: 70, y0: 26, x1: 273, y1: h - 26 });
  const L = 40;
  return {
    h,
    lines: [...sidesOf(ps, n <= 10 ? { tick: 1 } : {}), ...(o.all === 'out' ? ps.map((_, i) => rayOf(ps, i, 26)) : o.outV !== undefined ? [rayOf(ps, 0, L)] : [])],
    angs: [
      ...(o.all ? ps.map((_, i) => an(`e${i}`, o.all === 'out' ? outerW(ps, i) : innerW(ps, i), '', o.all === 'out' ? 'c' : 'a', { r: o.all === 'out' ? 20 : 16, fill: 0.4, o: i ? 1 : 0.99 })) : []),
      ...(o.inV !== undefined ? [an('in', innerW(ps, 0), o.inV, 'a')] : []),
      ...(o.outV !== undefined ? [an('out', outerW(ps, 0), o.outV, 'c', { r: 26 })] : []),
    ],
    alt: o.alt ?? `${reg(n)}${o.inV !== undefined ? '。1つの内角に印' : ''}${o.outV !== undefined ? '。1つの外角に印' : ''}`,
  };
}

/* ---- 鉛筆 ---- */

/** 先が点 p にあって、向き dir へ進む鉛筆 */
export function pencil(p: P2, dir: number): El[] {
  const q = (x: number, y: number): P2 => add(polar(p, x, dir), polar([0, 0], y, dir + 90));
  return [poly('pb', [q(-10, 5), q(-40, 5), q(-40, -5), q(-10, -5)], { pen: 'b', fill: 0.75, enter: 'none' }), poly('pt', [q(0, 0), q(-10, 5), q(-10, -5)], { pen: 'k', fill: 0.7, w: 1.4, enter: 'none' })];
}
/** 鉛筆が、多角形の辺にそって進む図。u は「向きを変えた回数」。小数の部分は、いまの頂点でどこまで向きを変えたか */
export function pencilFig(ps: readonly P2[], u: number, o: { h: number; alt: string; at?: P2 }): FigSpec {
  const n = ps.length,
    i = Math.min(n - 1, Math.floor(u)),
    f = Math.min(1, u - i);
  const w = (k: number): Wedge => outerW(ps, k);
  const at = ps[i],
    size = w(i).a1 - w(i).a0;
  let turned = 0;
  for (let k = 0; k < i; k++) turned += w(k).a1 - w(k).a0;
  turned += size * f;
  return {
    h: o.h,
    lines: [...sidesOf(ps), ...ps.slice(0, i + 1).map((_, k) => rayOf(ps, k, 34))],
    angs: ps.slice(0, i + 1).flatMap((_, k) => (k < i || f > 0.02 ? [an(`e${k}`, k < i ? w(k) : { ...w(k), a1: w(k).a0 + size * f }, '', ringPen(k, n), { r: 24, fill: 0.45 })] : [])),
    els: [...pencil(at, w(i).a0 + size * f), txt('sum', o.at ?? [171, o.h / 2], `${Math.round(turned)}°`, { pen: 'e', size: 22, bold: true })],
    alt: `${o.alt}。ここまでに向きを変えた角は ${Math.round(turned)}°`,
  };
}
export type { FigSpec, LineSpec, NameSpec, AngSpec, Wedge };
