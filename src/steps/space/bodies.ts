/* 立体の計算：名前のついた立体（直方体・三角柱など）と、辺・面の位置関係、正多面体。画面には依存しない。
 *
 * 位置関係は、全部座標から計算する（「AB と平行なのは DC」のような表を手で書かない。書きまちがいを防ぐため）。 */
import { UserError } from '../../core/step.ts';
import { add3, edgeKey, mul3, prism, pyramid, rect, regular, type Cam, type P3, type Solid } from '../../figure/solid.ts';
import type { P2 } from '../../figure/geom.ts';

export const sub3 = (a: P3, b: P3): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const dot3 = (a: P3, b: P3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross3 = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm3 = (a: P3): number => Math.hypot(a[0], a[1], a[2]);
export const cen3 = (a: readonly P3[]): P3 => mul3(a.reduce((s, p) => add3(s, p), [0, 0, 0] as P3), 1 / a.length);
const EPS = 1e-6;

/** 名前のついた立体 */
export interface Body {
  k: string;
  name: string;
  /** 問題文に書く、形の説明 */
  note: string;
  s: Solid;
  /** 頂点の名前（番号の順） */
  names: string;
  cam: Cam;
}
export type BodyK = 'cube' | 'box' | 'tri' | 'rtri' | 'trap' | 'pent' | 'hex' | 'pyr' | 'tetra';
const BOXN = 'FGHEBCDA';
const midRect = (a: number, b: number): P2[] => rect(a, b).map((p): P2 => [p[0] - a / 2, p[1] - b / 2]);
export const BODY: Record<BodyK, Body> = {
  cube: { k: 'cube', name: '立方体', note: '立方体', s: prism(midRect(3, 3), 3), names: BOXN, cam: { yaw: 26, pitch: 20 } },
  box: { k: 'box', name: '直方体', note: '直方体', s: prism(midRect(4.4, 3), 2.7), names: BOXN, cam: { yaw: 26, pitch: 20 } },
  tri: { k: 'tri', name: '正三角柱', note: '正三角柱（底面が正三角形の三角柱）', s: prism(regular(3, 2.2), 3), names: 'EFDBCA', cam: { yaw: 20, pitch: 20 } },
  rtri: { k: 'rtri', name: '三角柱', note: '$∠ABC=90°$ の三角柱', s: prism([[-2, -1.3], [2, -1.3], [-2, 1.7]], 2.8), names: 'EFDBCA', cam: { yaw: 24, pitch: 22 } },
  trap: { k: 'trap', name: '台形の四角柱', note: '底面が $AD//BC$、$AB=DC$ の台形になっている四角柱', s: prism([[-2.3, -1.2], [2.3, -1.2], [1.2, 1.2], [-1.2, 1.2]], 2.6), names: BOXN, cam: { yaw: 7, pitch: 24 } },
  pent: { k: 'pent', name: '正五角柱', note: '正五角柱', s: prism(regular(5, 2.1), 2.7), names: 'HIJFGCDEAB', cam: { yaw: 10, pitch: 24 } },
  hex: { k: 'hex', name: '正六角柱', note: '正六角柱', s: prism(regular(6, 2.2), 2.7), names: 'IJKLGHCDEFAB', cam: { yaw: 12, pitch: 24 } },
  pyr: { k: 'pyr', name: '正四角錐', note: '正四角錐（底面が正方形）', s: pyramid(midRect(3.6, 3.6), [0, 0, 3.4]), names: 'BCDAO', cam: { yaw: 24, pitch: 18 } },
  tetra: { k: 'tetra', name: '三角錐', note: '三角錐', s: pyramid(regular(3, 2.4), [0, 0, 3.2]), names: 'BCAO', cam: { yaw: 10, pitch: 18 } },
};
export const bodyOf = (k: string): Body => {
  const b = BODY[k as BodyK];
  if (!b) throw new UserError('立体を、えらび直してください');
  return b;
};

/** 辺（頂点の番号の組） */
export type Edge = readonly [number, number];
export function edgesOf(s: Solid): Edge[] {
  const m = new Map<string, Edge>();
  for (const f of s.f) f.forEach((a, i) => m.set(edgeKey(a, f[(i + 1) % f.length]), [Math.min(a, f[(i + 1) % f.length]), Math.max(a, f[(i + 1) % f.length])]));
  return [...m.values()];
}
const byName = (a: string, b: string): number => (a === 'O' ? -1 : b === 'O' ? 1 : a < b ? -1 : 1);
/** 辺の名前（アルファベット順。角錐の頂点 O は先に書く） */
export const eName = (b: Body, e: Edge): string => [b.names[e[0]], b.names[e[1]]].sort(byName).join('');
/** 面の名前：いちばん前の文字から、まわりの順 */
export function fName(b: Body, i: number): string {
  const l = b.s.f[i].map((k) => b.names[k]),
    n = l.length;
  const k = l.indexOf([...l].sort(byName)[0]);
  const fw = l.map((_, j) => l[(k + j) % n]),
    bw = l.map((_, j) => l[(k - j + n) % n]);
  return (byName(fw[1], bw[1]) < 0 ? fw : bw).join('');
}
/** 名前の順にならべた辺・面 */
export const sortE = (b: Body, es: readonly Edge[]): Edge[] => [...es].sort((x, y) => (eName(b, x) < eName(b, y) ? -1 : 1));
export const allEdges = (b: Body): Edge[] => sortE(b, edgesOf(b.s));
export const allFaces = (b: Body): number[] => b.s.f.map((_, i) => i).sort((x, y) => (fName(b, x) < fName(b, y) ? -1 : 1));

/** 頂点の名前 → 番号 */
export function vOf(b: Body, c: string): number {
  const i = b.names.indexOf(c);
  if (i < 0) throw new UserError(`${b.name}には、頂点 ${c} がありません。図の中の名前からえらんでください`);
  return i;
}
/** 2つの頂点の名前 → 辺 */
export function edgeOf(b: Body, p: string, q: string): Edge {
  const i = vOf(b, p),
    j = vOf(b, q);
  if (i === j) throw new UserError(`同じ頂点 ${p} が2つえらばれています。辺の両はしの、ちがう頂点をえらんでください`);
  const e = edgesOf(b.s).find((x) => (x[0] === i && x[1] === j) || (x[0] === j && x[1] === i));
  if (!e) throw new UserError(`${p} と ${q} を結ぶ線は、この立体の辺ではありません。図を見て、辺の両はしの頂点をえらんでください${b.k === 'box' || b.k === 'cube' ? '（対角線は、「対角線とねじれ」の型で調べられます）' : ''}`);
  return e;
}
/** 3つの頂点の名前 → その3点をふくむ面 */
export function faceOf(b: Body, cs: readonly string[]): number {
  const vs = cs.map((c) => vOf(b, c));
  if (new Set(vs).size < 3) throw new UserError('同じ頂点が2回えらばれています。ちがう頂点を3つえらんでください');
  const i = b.s.f.findIndex((f) => vs.every((v) => f.includes(v)));
  if (i < 0) throw new UserError(`${cs.join('・')} を通る面は、この立体の面ではありません。同じ面の上にある頂点を3つえらんでください`);
  return i;
}

/* ---- 位置関係 ---- */

/** 2つの辺の関係：same 同じ、par 平行、perp 垂直に交わる、meet 垂直でなく交わる、ext のばすと交わる、skew ねじれの位置 */
export type LL = 'same' | 'par' | 'perp' | 'meet' | 'ext' | 'skew';
export function rel(s: Solid, e: Edge, g: Edge): LL {
  if (e[0] === g[0] && e[1] === g[1]) return 'same';
  const u = sub3(s.v[e[1]], s.v[e[0]]),
    w = sub3(s.v[g[1]], s.v[g[0]]),
    d = sub3(s.v[g[0]], s.v[e[0]]);
  const k = norm3(u) * norm3(w);
  if (norm3(cross3(u, w)) < EPS * k) return 'par';
  if (e.some((x) => g.includes(x))) return Math.abs(dot3(u, w)) < EPS * k ? 'perp' : 'meet';
  return Math.abs(dot3(cross3(u, w), d)) < EPS * k * 10 ? 'ext' : 'skew';
}
/** 頂点で交わる2つの辺の角の大きさが、立体の名前だけで決まるか。
 *  三角錐は、底面も高さも自由。正四角錐の、向かいあう側面の辺（OA と OC）は、高さしだいで 90° にもなる。
 *  だから、図の中では 90° に見えなくても、「垂直ではない」とは言えない */
export const angleKnown = (b: Body, e: Edge, g: Edge): boolean => b.k !== 'tetra' && b.s.f.some((f) => [...e, ...g].every((i) => f.includes(i)));
/** 垂直な辺や面をさがす問題で、形が決まっていない立体は断る */
export function needAngle(b: Body, loose: boolean): void {
  if (b.k === 'tetra' || (b.k === 'pyr' && loose)) throw new UserError(`${b.name}は、高さなどで角の大きさが変わるので、垂直かどうかを決められません。ほかの立体にするか、垂直のほかをえらんでください`);
}
/** のばすと交わる点 */
export function meetAt(s: Solid, e: Edge, g: Edge): P3 {
  const u = sub3(s.v[e[1]], s.v[e[0]]),
    w = sub3(s.v[g[1]], s.v[g[0]]),
    d = sub3(s.v[g[0]], s.v[e[0]]),
    c = cross3(u, w);
  return add3(s.v[e[0]], mul3(u, dot3(cross3(d, w), c) / dot3(c, c)));
}
export function normal(s: Solid, f: number): P3 {
  const [a, b, c] = s.f[f].map((i) => s.v[i]);
  const n = cross3(sub3(b, a), sub3(c, a));
  return mul3(n, 1 / norm3(n));
}
/** 辺と面：in 面の上にある、par 平行、perp 垂直、cross 交わる（垂直でない） */
export type LF = 'in' | 'par' | 'perp' | 'cross';
export function relF(s: Solid, e: Edge, f: number): LF {
  if (e.every((x) => s.f[f].includes(x))) return 'in';
  const n = normal(s, f),
    u = sub3(s.v[e[1]], s.v[e[0]]),
    k = norm3(u);
  if (Math.abs(dot3(n, u)) < EPS * k) return 'par';
  return norm3(cross3(n, u)) < EPS * k ? 'perp' : 'cross';
}
/** 面と面：par 平行、perp 垂直、cross 交わる（垂直でない） */
export type FF = 'same' | 'par' | 'perp' | 'cross';
export function relFF(s: Solid, f: number, g: number): FF {
  if (f === g) return 'same';
  const a = normal(s, f),
    b = normal(s, g);
  if (norm3(cross3(a, b)) < EPS) return 'par';
  return Math.abs(dot3(a, b)) < EPS ? 'perp' : 'cross';
}

/* ---- 正多面体 ---- */

/** 頂点の集まりから、いちばん外側の面をさがして立体にする（面が3角形でなくてもよい） */
export function hull(v: P3[]): Solid {
  const fs = new Map<string, number[]>();
  const n = v.length;
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++)
      for (let k = j + 1; k < n; k++) {
        let c = cross3(sub3(v[j], v[i]), sub3(v[k], v[i]));
        const L = norm3(c);
        if (L < 1e-9) continue;
        c = mul3(c, 1 / L);
        const h = v.map((p) => dot3(sub3(p, v[i]), c));
        if (h.every((x) => x > -1e-6)) c = mul3(c, -1);
        else if (!h.every((x) => x < 1e-6)) continue;
        const on = v.map((_, q) => q).filter((q) => Math.abs(h[q]) < 1e-6);
        const key = on.join();
        if (fs.has(key)) continue;
        const g = cen3(on.map((q) => v[q])),
          ex = sub3(v[on[0]], g),
          ey = cross3(c, ex);
        fs.set(
          key,
          on.sort((p, q) => Math.atan2(dot3(sub3(v[p], g), ey), dot3(sub3(v[p], g), ex)) - Math.atan2(dot3(sub3(v[q], g), ey), dot3(sub3(v[q], g), ex))),
        );
      }
  return { v, f: [...fs.values()] };
}
export type RegK = 'r4' | 'r6' | 'r8' | 'r12' | 'r20';
export interface Reg {
  k: RegK;
  name: string;
  /** 面の形（正 side 角形）、1つの頂点に集まる面の数 */
  side: number;
  per: number;
  F: number;
  E: number;
  V: number;
  s: Solid;
}
const G = (1 + Math.sqrt(5)) / 2;
const pm = [1, -1];
/** 上下が正しく見えるように、軸 a を真上に向ける */
function upright(v: P3[], a: P3): P3[] {
  const z = mul3(a, 1 / norm3(a));
  const t: P3 = Math.abs(z[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
  const x0 = cross3(t, z),
    x = mul3(x0, 1 / norm3(x0)),
    y = cross3(z, x);
  return v.map((p): P3 => [dot3(p, x), dot3(p, y), dot3(p, z)]);
}
const sized = (v: P3[], r: number): P3[] => v.map((p) => mul3(p, r / norm3(p)));
const icoV: P3[] = pm.flatMap((a) => pm.flatMap((b): P3[] => [[0, a, b * G], [a, b * G, 0], [b * G, 0, a]]));
const dodV: P3[] = [...pm.flatMap((a) => pm.flatMap((b) => pm.map((c): P3 => [a, b, c]))), ...pm.flatMap((a) => pm.flatMap((b): P3[] => [[0, a / G, b * G], [a / G, b * G, 0], [b * G, 0, a / G]]))];
const solidR = (v: P3[]): Solid => hull(sized(v, 2.4));
const tetraV: P3[] = [[0, 0, 1], ...regular(3, Math.sqrt(8) / 3).map((p): P3 => [p[0], p[1], -1 / 3])];
export const REG: Record<RegK, Reg> = {
  r4: { k: 'r4', name: '正四面体', side: 3, per: 3, F: 4, E: 6, V: 4, s: solidR(tetraV) },
  r6: { k: 'r6', name: '正六面体（立方体）', side: 4, per: 3, F: 6, E: 12, V: 8, s: solidR(pm.flatMap((a) => pm.flatMap((b) => pm.map((c): P3 => [a, b, c])))) },
  r8: { k: 'r8', name: '正八面体', side: 3, per: 4, F: 8, E: 12, V: 6, s: solidR([[1, 0, 0], [0, 1, 0], [-1, 0, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) },
  /* 正十二面体は面を、正二十面体は頂点を、真上に向ける */
  r12: { k: 'r12', name: '正十二面体', side: 5, per: 3, F: 12, E: 30, V: 20, s: solidR(upright(dodV, [0, 1, G])) },
  r20: { k: 'r20', name: '正二十面体', side: 3, per: 5, F: 20, E: 30, V: 12, s: solidR(upright(icoV, [0, 1, G])) },
};
export const regName = (r: Reg): string => (r.k === 'r6' ? '正六面体' : r.name);

/** 面の中心を結んでできる立体（少しだけ外へ出さず、面の上にぴったり置く） */
export const dualOf = (s: Solid): Solid => hull(s.f.map((f) => cen3(f.map((i) => s.v[i]))));
