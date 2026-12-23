/* 図の土台：立体の見取図に色をつける・見る向きを変える・回転体・投影図。画面には依存しない。
 *
 * 1つの問題の間は、図の範囲（Fit）を変えない。手がすすむたびに図の大きさが変わると、何が動いたのか分からなくなるため。 */
import { RAD, bounds, type P2 } from '../../figure/geom.ts';
import { arc, circ, curve, dotp, poly, seg, txt, type El, type Scene, type TxtEl, type View } from '../../figure/scene.ts';
import { add3, edgeKey, far3, lerp3, mid3, mul3, prism, pyramid, regular, solidEls, view3, type Cam, type P3, type Solid } from '../../figure/solid.ts';
import type { Pen } from '../../math/m.ts';
import { cen3, cross3, edgesOf, fName, meetAt, norm3, normal, sub3, type Body, type Edge } from './bodies.ts';

export type { Scene, El, P2, P3, Cam, Pen };
/** 手につける、図と動き */
export interface Shot {
  fig: Scene;
  tween?: (t: number) => Scene;
  ms?: number;
}
export interface Fit {
  view: View;
  h: number;
  pad: readonly [number, number, number, number];
}
export const fitPts = (ps: readonly P2[], h: number = 200, pad: Fit['pad'] = [20, 24, 20, 24]): Fit => ({ view: bounds(ps), h, pad });
export const put = (f: Fit, els: readonly (El | null | undefined | false | readonly El[])[], alt: string): Scene => ({ view: f.view, h: f.h, pad: f.pad, els: els.flat().filter((e): e is El => !!e), alt });
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const mixCam = (a: Cam, b: Cam, t: number): Cam => ({ yaw: lerp(a.yaw, b.yaw, t), pitch: lerp(a.pitch, b.pitch, t) });
export const mixView = (a: View, b: View, t: number): View => ({ x0: lerp(a.x0, b.x0, t), y0: lerp(a.y0, b.y0, t), x1: lerp(a.x1, b.x1, t), y1: lerp(a.y1, b.y1, t) });
/** t が a〜b の間に 0→1 になる */
export const ramp = (t: number, a: number, b: number): number => Math.min(1, Math.max(0, (t - a) / (b - a)));

/* ---- 名前のついた立体 ---- */

export interface Hi {
  /** 色をつける辺・面・頂点（名前 → 色） */
  e?: Record<string, Pen>;
  f?: Record<string, Pen>;
  v?: Record<string, Pen>;
  /** 光らせる辺 */
  hot?: readonly string[];
  /** のばした線（もとの辺と、相手の辺） */
  ext?: readonly (readonly [Edge, Edge, Pen])[];
  /** 直角の印（頂点と、そこから出る2つの辺の先） */
  ra?: readonly (readonly [string, string, string])[];
  /** 辺・面のそばに書く名前（ℓ や P） */
  tag?: readonly (readonly [at: string, text: string, pen: Pen])[];
  /** 頂点の名前を書かない */
  bare?: boolean;
  fill?: number;
  /** ほかに置く部品 */
  more?: (cam: Cam) => El[];
}
export function bodyFit(b: Body, more: readonly P3[] = [], h: number = 204, sway: number = 34): Fit {
  const ps: P2[] = [];
  for (const y of [-sway, -sway / 2, 0, sway / 2, sway]) for (const v of b.s.v) ps.push(view3(v, { yaw: b.cam.yaw + y, pitch: b.cam.pitch }));
  for (const v of more) ps.push(view3(v, b.cam));
  return fitPts(ps, h);
}
const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));
/** 面の名前（P・Q）を置く点。まん中が辺（とくに、色のついた辺）に重なるときは、面の中で、いちばんはなれた所へずらす。
 * ほかの名前つきの面と重なって見える所も、できればさける（どちらの面の名前か、分からなくなるため）。
 * いつもの向き（b.cam）で決めた1点を使うので、立体をゆらしても、名前が面の上でとばない。 */
function tagSpot(b: Body, face: string, es: readonly string[], others: readonly string[]): P3 {
  const at = (c: string): P3 => b.s.v[b.names.indexOf(c)];
  const cs = [...face].map(at),
    g = cen3(cs);
  const segs = es.map((e) => [view3(at(e[0]), b.cam), view3(at(e[1]), b.cam)] as const);
  const rest = edgesOf(b.s).map((e) => [view3(b.s.v[e[0]], b.cam), view3(b.s.v[e[1]], b.cam)] as const);
  const gap = (p: P3, ls: typeof segs = segs): number => {
    const q = view3(p, b.cam);
    return Math.min(
      9,
      ...ls.map(([u, w]) => {
        const d: P2 = [w[0] - u[0], w[1] - u[1]],
          k = clamp01(((q[0] - u[0]) * d[0] + (q[1] - u[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2));
        return Math.hypot(q[0] - u[0] - d[0] * k, q[1] - u[1] - d[1] * k);
      }),
    );
  };
  const inside = (p: P3): boolean => {
    const q = view3(p, b.cam);
    return others.some((o) => {
      const s = [...o].map((c) => view3(at(c), b.cam)).map((u, i, l) => {
        const w = l[(i + 1) % l.length];
        return Math.sign((w[0] - u[0]) * (q[1] - u[1]) - (w[1] - u[1]) * (q[0] - u[0]));
      });
      return s.every((x) => x === s[0]);
    });
  };
  const free = !inside(g);
  if (free && gap(g) > 0.42 && gap(g, rest) > 0.2) return g;
  const spots = [0.35, 0.5, 0.65].flatMap((k) => cs.flatMap((c, i) => [lerp3(g, c, k), lerp3(g, mid3(c, cs[(i + 1) % cs.length]), k)]));
  /* 色のない辺にも、できるだけ重ねない */
  const ok = (p: P3): number => Math.min(gap(p), 1.4 * gap(p, rest));
  const best = (l: readonly P3[]): P3 | null => (l.length ? l.reduce((m, p) => (ok(p) > ok(m) + 1e-6 ? p : m)) : null);
  return best(spots.filter((p) => !inside(p) && gap(p) > 0.42 && gap(p, rest) > 0.24)) ?? (gap(g) > 0.42 && gap(g, rest) > 0.2 ? g : best([g, ...spots])!);
}
const eKey = (b: Body, name: string): string => edgeKey(b.names.indexOf(name[0]), b.names.indexOf(name[1]));
export function bodyEls(b: Body, hi: Hi = {}, cam: Cam = b.cam): El[] {
  const s = b.s;
  const at = (c: string): P3 => s.v[b.names.indexOf(c)];
  const faces: Record<number, { pen: Pen; fill: number }> = {};
  s.f.forEach((_, i) => {
    const p = hi.f?.[fName(b, i)];
    if (p) faces[i] = { pen: p, fill: 0.3 };
  });
  const edges: Record<string, { pen: Pen; hot?: boolean }> = {};
  for (const [n, p] of Object.entries(hi.e ?? {})) edges[eKey(b, n)] = { pen: p, ...(hi.hot?.includes(n) ? { hot: true } : {}) };
  const out = solidEls('s', s, { cam, faces, edges, fill: hi.fill ?? 0.05, ...(hi.bare ? {} : { names: b.names }) });
  const v2 = (p: P3): P2 => view3(p, cam);
  const back: El[] = (hi.ext ?? []).flatMap(([e, g, pen], i) => {
    const m = meetAt(s, e, g);
    const far = (x: Edge): P3 => (norm3(sub3(s.v[x[0]], m)) < norm3(sub3(s.v[x[1]], m)) ? s.v[x[0]] : s.v[x[1]]);
    return [seg(`xa${i}`, v2(far(e)), v2(m), { pen: 'a', dash: true, w: 1.8 }), seg(`xb${i}`, v2(far(g)), v2(m), { pen, dash: true, w: 1.8 }), dotp(`xm${i}`, v2(m), { r: 4, pen })];
  });
  const marks: El[] = (hi.ra ?? []).map(([c, p, q], i) => {
    const o = at(c),
      u = mul3(sub3(at(p), o), 0.34 / norm3(sub3(at(p), o))),
      w = mul3(sub3(at(q), o), 0.34 / norm3(sub3(at(q), o)));
    return curve(`ra${i}`, [v2(add3(o, u)), v2(add3(add3(o, u), w)), v2(add3(o, w))], { open: true, pen: 'b', w: 1.8 });
  });
  const dots: El[] = Object.entries(hi.v ?? {}).map(([c, p]) => dotp(`d${c}`, v2(at(c)), { pen: p, r: 5 }));
  const g = v2(cen3(s.v));
  const tags: El[] = (hi.tag ?? []).map(([a, t, pen], i) => {
    if (a.length === 2) {
      const p = v2(at(a[0])),
        q = v2(at(a[1])),
        m = v2(mid3(at(a[0]), at(a[1])));
      let nx = -(q[1] - p[1]),
        ny = q[0] - p[0];
      const L = Math.hypot(nx, ny) || 1;
      if (nx * (m[0] - g[0]) + ny * (m[1] - g[1]) < 0) (nx = -nx), (ny = -ny);
      /* 「12cm」のような横に長い文字は、横へはなす */
      const w = 13 + (t.length > 2 ? 12 * Math.abs(nx / L) : 0);
      return txt(`g${i}`, m, t, { dx: (nx / L) * w, dy: (-ny / L) * w, pen, size: t.length > 2 ? 15 : 16, bold: true, box: t.length <= 2 });
    }
    return txt(`g${i}`, v2(tagSpot(b, a, Object.keys(hi.e ?? {}), (hi.tag ?? []).map((x) => x[0]).filter((x) => x.length > 2 && x !== a))), t, { pen, size: 17, bold: true });
  });
  /* 頂点の名前は、いちばん上に */
  const names = out.filter((e) => e.k === 'txt'),
    rest = out.filter((e) => e.k !== 'txt');
  for (const e of names) {
    const c = b.names[Number(e.id.split('-v')[1])];
    if (hi.v?.[c]) Object.assign(e, { pen: hi.v[c], bold: true });
  }
  return [...back, ...rest, ...marks, ...(hi.more?.(cam) ?? []), ...dots, ...names, ...tags];
}
/** 立体の見取図（色つき） */
export const bodyFig = (b: Body, fit: Fit, hi: Hi, alt: string, cam: Cam = b.cam): Scene => put(fit, bodyEls(b, hi, cam), alt);

/** 見る向きを変えている間の、頂点の名前の置き場所を、はじめと終わりの間でなめらかにつなぐ */
export function smoothNames(els: El[], a: readonly El[], b: readonly El[], t: number): El[] {
  const pos = (l: readonly El[], id: string): TxtEl | undefined => l.find((e): e is TxtEl => e.k === 'txt' && e.id === id);
  return els.map((e) => {
    if (e.k !== 'txt') return e;
    const p = pos(a, e.id),
      q = pos(b, e.id);
    return p && q ? { ...e, dx: lerp(p.dx ?? 0, q.dx ?? 0, t), dy: lerp(p.dy ?? 0, q.dy ?? 0, t) } : e;
  });
}
/** 立体を左右にゆらして見せる（終わりは、いつもの向き）。色は、終わりの図と同じ */
export function sway(b: Body, fit: Fit, hi: Hi, alt: string, amp: number = 32, ms: number = 2800): Shot {
  const end = bodyEls(b, hi);
  return {
    fig: put(fit, end, alt),
    ms,
    tween: (t) => {
      const cam = { yaw: b.cam.yaw + amp * Math.sin(2 * Math.PI * t), pitch: b.cam.pitch };
      return put(fit, smoothNames(bodyEls(b, hi, cam), end, end, t), alt);
    },
  };
}

/* ---- 名前のない立体（角柱・角錐・正多面体） ---- */

const pad3 = (s: Solid): { c: P3; R: number } => {
  const c = cen3(s.v);
  return { c, R: Math.max(...s.v.map((v) => norm3(sub3(v, c)))) };
};
/** どの向きに回しても入る範囲 */
export function ballFit(s: Solid, h: number = 200, cam: Cam = { yaw: 0, pitch: 20 }): Fit {
  const { c, R } = pad3(s),
    p = view3(c, cam);
  return fitPts([[p[0] - R, p[1] - R], [p[0] + R, p[1] + R]], h, [10, 14, 10, 14]);
}
export interface SHi {
  f?: Record<number, Pen>;
  e?: Record<string, Pen>;
  v?: Record<number, Pen>;
  hot?: readonly string[];
  pen?: Pen;
  fill?: number;
  /** 面の塗りのこさ */
  ff?: number;
}
export function plainEls(id: string, s: Solid, hi: SHi, cam: Cam): El[] {
  const faces = Object.fromEntries(Object.entries(hi.f ?? {}).map(([k, pen]) => [k, { pen, fill: hi.ff ?? 0.32 }])),
    edges = Object.fromEntries(Object.entries(hi.e ?? {}).map(([k, pen]) => [k, { pen, w: 3.2, ...(hi.hot?.includes(k) ? { hot: true } : {}) }]));
  return [...solidEls(id, s, { cam, faces, edges, fill: hi.fill ?? 0.06, ...(hi.pen ? { pen: hi.pen } : {}) }), ...Object.entries(hi.v ?? {}).map(([k, pen]) => dotp(`${id}-d${k}`, view3(s.v[Number(k)], cam), { pen, r: 5 }))];
}
/** 1回ゆっくり回してから、cam の向きで止まる */
export function spin(id: string, s: Solid, fit: Fit, hi: SHi, alt: string, cam: Cam, turn: number = 90, ms: number = 2200): Shot {
  return { fig: put(fit, plainEls(id, s, hi, cam), alt), ms, tween: (t) => put(fit, plainEls(id, s, hi, { yaw: cam.yaw - turn * (1 - t), pitch: cam.pitch }), alt) };
}

/* ---- 回転体 ---- */

/** 下から順に積んだ部分。r0 が下、r1 が上の半径（円柱なら r0 = r1、円錐なら r1 = 0） */
export interface Part {
  r0: number;
  z0: number;
  r1: number;
  z1: number;
}
/** まわしてできる立体。hole は、まん中の空洞の半径。ball は球（half は半球） */
export interface Rot {
  parts?: Part[];
  hole?: number;
  ball?: { r: number; z: number; half?: boolean };
}
const ryOf = (r: number, pitch: number): number => r * Math.sin(pitch * RAD);
const lift = (z: number, pitch: number): number => z * Math.cos(pitch * RAD);
const oval = (y: number, r: number, e: number, a0: number, a1: number, n: number = 36): P2[] => Array.from({ length: n + 1 }, (_, i) => [r * Math.cos((a0 + ((a1 - a0) * i) / n) * RAD), y + e * Math.sin((a0 + ((a1 - a0) * i) / n) * RAD)]);
/** 回転体の見取図。円は、見える所を実線、かくれる所を点線にする（真横・真上から見ても合うように、見える範囲を計算する） */
export function rotEls(id: string, q: Rot, pitch: number, o: { fill?: number; pen?: Pen; o?: number } = {}): El[] {
  const p = Math.min(89.6, Math.max(0.6, pitch)),
    T = Math.tan(p * RAD),
    pen = o.pen ?? 'k',
    fill = o.fill ?? 0.09,
    op = o.o === undefined ? {} : { o: o.o };
  const back: El[] = [],
    fore: El[] = [];
  if (q.ball) {
    const { r, z, half } = q.ball,
      y = lift(z, p),
      e = ryOf(r, p);
    if (half) {
      back.push(arc(`${id}-bb`, [0, y], r, 0, 180, { ry: e, dash: true, w: 1.5, pen, ...op }));
      return [poly(`${id}-sf`, [...oval(y, r, r, 0, 180), ...oval(y, r, e, 180, 360)], { fill, line: false, pen: 'a', enter: 'fade' }), ...back, arc(`${id}-bt`, [0, y], r, 180, 360, { ry: e, w: 2, pen, ...op }), arc(`${id}-t`, [0, y], r, 0, 180, { w: 2, pen, ...op })];
    }
    return [circ(`${id}-sf`, [0, y], r, { fill, line: false, pen: 'a', enter: 'fade' }), arc(`${id}-bb`, [0, y], r, 0, 180, { ry: e, dash: true, w: 1.3, pen: 'g', ...op }), arc(`${id}-bt`, [0, y], r, 180, 360, { ry: e, w: 1.3, pen: 'g', ...op }), circ(`${id}-t`, [0, y], r, { w: 2, pen, ...op })];
  }
  const parts = q.parts ?? [];
  const slope = (a: Part): number => (a.r0 - a.r1) / (a.z1 - a.z0);
  parts.forEach((a, i) => {
    const s = slope(a) * T,
      ok = Math.abs(s) < 1,
      f = ok ? Math.asin(s) / RAD : 0;
    const y0 = lift(a.z0, p),
      y1 = lift(a.z1, p),
      e0 = ryOf(a.r0, p),
      e1 = ryOf(a.r1, p);
    if (fill) back.push(ok ? poly(`${id}-f${i}`, [...oval(y0, a.r0, e0, 180 - f, 360 + f), ...oval(y1, a.r1, e1, f, 180 - f)], { fill, line: false, pen: 'a', enter: 'fade' }) : circ(`${id}-f${i}`, [0, s > 0 ? y0 : y1], Math.max(a.r0, a.r1), { ry: s > 0 ? e0 : e1, fill, line: false, pen: 'a', enter: 'fade' }));
    if (ok)
      [f, 180 - f].forEach((g, j) => fore.push(seg(`${id}-l${i}-${j}`, [a.r0 * Math.cos(g * RAD), y0 + e0 * Math.sin(g * RAD)], [a.r1 * Math.cos(g * RAD), y1 + e1 * Math.sin(g * RAD)], { w: 2, pen, ...op })));
  });
  /* 円：となりの面のどちらかが見えていれば、見える */
  const ring = (k: string, r: number, z: number, lim: number, occ: number = 0): void => {
    if (r < 1e-9) return;
    const y = lift(z, p),
      e = ryOf(r, p);
    if (lim >= 1) {
      if (!occ || p > 60) fore.push(circ(`${id}-r${k}`, [0, y], r, { ry: e, w: 2, pen, ...op }));
      else {
        const g = Math.acos(occ / r) / RAD;
        back.push(arc(`${id}-h${k}`, [0, y], r, g, 180 - g, { ry: e, dash: true, w: 1.4, pen, ...op }));
        fore.push(arc(`${id}-r${k}`, [0, y], r, 180 - g, 360 + g, { ry: e, w: 2, pen, ...op }));
      }
      return;
    }
    const f = Math.asin(Math.max(-1, lim)) / RAD;
    back.push(arc(`${id}-h${k}`, [0, y], r, f, 180 - f, { ry: e, dash: true, w: 1.4, pen, ...op }));
    fore.push(arc(`${id}-r${k}`, [0, y], r, 180 - f, 360 + f, { ry: e, w: 2, pen, ...op }));
  };
  parts.forEach((a, i) => {
    const s = slope(a) * T,
      nx = parts[i + 1],
      pv = parts[i - 1];
    if (!pv) ring(`${i}b`, a.r0, a.z0, s);
    if (!nx) ring(`${i}t`, a.r1, a.z1, 2);
    else if (Math.abs(nx.r0 - a.r1) < 1e-9) ring(`${i}t`, a.r1, a.z1, Math.max(s, slope(nx) * T));
    else {
      ring(`${i}t`, a.r1, a.z1, 2, nx.r0);
      ring(`${i}n`, nx.r0, nx.z0, slope(nx) * T);
    }
  });
  if (q.hole) {
    const h = q.hole,
      z0 = parts[0].z0,
      z1 = parts[parts.length - 1].z1,
      y0 = lift(z0, p),
      y1 = lift(z1, p),
      e = ryOf(h, p);
    if (p < 80) back.push(circ(`${id}-hb`, [0, y0], h, { ry: e, dash: true, w: 1.4, pen, ...op }), seg(`${id}-hl`, [-h, y0], [-h, y1], { dash: true, w: 1.4, pen, ...op }), seg(`${id}-hr`, [h, y0], [h, y1], { dash: true, w: 1.4, pen, ...op }));
    fore.push(circ(`${id}-ht`, [0, y1], h, { ry: e, w: 2, pen, ...op }));
  }
  return [...back, ...fore];
}

/* ---- 投影図 ---- */

/** 平面の形：わく・中の線・円・点 */
export interface Flat {
  /** 形の名前（長方形・円 など） */
  name: string;
  out?: P2[];
  segs?: { a: P2; b: P2; dash: boolean }[];
  circs?: number[];
  dot?: boolean;
  /** 半円（平らな所が下） */
  half?: number;
}
export interface Proj {
  k: string;
  name: string;
  /** 正面から見た形（z は 0 から上）、真上から見た形（中心が原点） */
  front: Flat;
  plan: Flat;
  els: (cam: Cam) => El[];
  cam: Cam;
  /** 立体の点（図の範囲を決めるため） */
  pts: P3[];
}
/** 点の集まりをかこむ、いちばん小さい多角形 */
function outline(ps: readonly P2[]): P2[] {
  const s = [...ps].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (l: readonly P2[]): P2[] => {
    const h: P2[] = [];
    for (const p of l) {
      while (h.length > 1) {
        const [a, b] = [h[h.length - 2], h[h.length - 1]];
        if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 1e-9) break;
        h.pop();
      }
      h.push(p);
    }
    return h.slice(0, -1);
  };
  return [...half(s), ...half([...s].reverse())];
}
/** 平らな面の立体を、正面（top なら真上）から見た形にする */
export function flatOf(s: Solid, top: boolean, name: string): Flat {
  const pr = (p: P3): P2 => (top ? [p[0], p[1]] : [p[0], p[2]]);
  const see = s.f.map((_, i) => (top ? normal(s, i)[2] : -normal(s, i)[1]) > 1e-6);
  const out = outline(s.v.map(pr));
  const onOut = (a: P2, b: P2): boolean =>
    out.some((p, i) => {
      const q = out[(i + 1) % out.length],
        on = (x: P2): boolean => Math.abs((q[0] - p[0]) * (x[1] - p[1]) - (q[1] - p[1]) * (x[0] - p[0])) < 1e-6;
      return on(a) && on(b);
    });
  const m = new Map<string, { a: P2; b: P2; dash: boolean }>();
  for (const e of edgesOf(s)) {
    let [a, b] = [pr(s.v[e[0]]), pr(s.v[e[1]])];
    if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-6 || onOut(a, b)) continue;
    if (a[0] > b[0] + 1e-9 || (Math.abs(a[0] - b[0]) < 1e-9 && a[1] > b[1])) [a, b] = [b, a];
    const vis = s.f.some((f, i) => see[i] && e.every((x) => f.includes(x)));
    const key = [...a, ...b].map((x) => x.toFixed(4)).join();
    const old = m.get(key);
    m.set(key, { a, b, dash: old ? old.dash && !vis : !vis });
  }
  return { name, out, segs: [...m.values()] };
}
const NAME4 = ['', '', '', '三角形', '四角形', '五角形', '六角形'];
const KANS = ['', '', '', '三', '四', '五', '六'];
const base = (n: number): P2[] => regular(n, n === 4 ? 2.5 : n === 3 ? 2.3 : 2.1);
const polyProj = (k: string, name: string, s: Solid, front: string, plan: string): Proj => ({ k, name, front: flatOf(s, false, front), plan: flatOf(s, true, plan), pts: s.v, cam: { yaw: 24, pitch: 22 }, els: (cam) => solidEls('z', s, { cam, fill: 0.1 }) });
/** 正 n 角柱・正 n 角錐 */
export const prismP = (n: number): Proj => polyProj(`p${n}`, `${KANS[n]}角柱`, prism(base(n), 3), '長方形', NAME4[n]);
export const pyrP = (n: number): Proj => ({ ...polyProj(`y${n}`, `${KANS[n]}角錐`, pyramid(base(n), [0, 0, 3.4]), '三角形', NAME4[n]), cam: { yaw: n === 3 ? 10 : 24, pitch: 22 } });
const ringPts = (r: number, z: number): P3[] => [[-r, 0, z], [r, 0, z], [0, -r, z], [0, r, z]];
const rotProj = (k: string, name: string, q: Rot, front: Flat, plan: Flat): Proj => ({ k, name, front, plan, cam: { yaw: 0, pitch: 22 }, pts: q.ball ? [[-q.ball.r, 0, q.ball.z], [q.ball.r, 0, q.ball.z + q.ball.r], [0, 0, q.ball.half ? q.ball.z - q.ball.r * 0.45 : q.ball.z - q.ball.r]] : (q.parts ?? []).flatMap((a) => [...ringPts(a.r0, a.z0), ...ringPts(a.r1, a.z1)]), els: (cam) => rotEls('z', q, cam.pitch) });
const R = 1.9;
export const cylP: Proj = rotProj('cyl', '円柱', { parts: [{ r0: R, z0: 0, r1: R, z1: 3 }] }, { name: '長方形', out: [[-R, 0], [R, 0], [R, 3], [-R, 3]] }, { name: '円', circs: [R] });
export const coneP: Proj = rotProj('cone', '円錐', { parts: [{ r0: R, z0: 0, r1: 0, z1: 3.4 }] }, { name: '三角形', out: [[-R, 0], [R, 0], [0, 3.4]] }, { name: '円', circs: [R], dot: true });
export const ballP: Proj = rotProj('ball', '球', { ball: { r: R, z: R } }, { name: '円', circs: [R] }, { name: '円', circs: [R] });
export const halfP: Proj = rotProj('half', '半球', { ball: { r: R, z: 0, half: true } }, { name: '半円', half: R }, { name: '円', circs: [R] });
const houseP: Proj = rotProj('house', '円柱の上に円錐をのせた立体', { parts: [{ r0: R, z0: 0, r1: R, z1: 1.8 }, { r0: R, z0: 1.8, r1: 0, z1: 3.8 }] }, { name: '長方形と三角形', out: [[-R, 0], [R, 0], [R, 1.8], [0, 3.8], [-R, 1.8]], segs: [{ a: [-R, 1.8], b: [R, 1.8], dash: false }] }, { name: '円', circs: [R], dot: true });
const stepP: Proj = rotProj('step', '大小の円柱を重ねた立体', { parts: [{ r0: R, z0: 0, r1: R, z1: 1.6 }, { r0: 1.05, z0: 1.6, r1: 1.05, z1: 3.3 }] }, { name: '2つの長方形', out: [[-R, 0], [R, 0], [R, 1.6], [1.05, 1.6], [1.05, 3.3], [-1.05, 3.3], [-1.05, 1.6], [-R, 1.6]], segs: [{ a: [-1.05, 1.6], b: [1.05, 1.6], dash: false }] }, { name: '2つの円', circs: [R, 1.05] });
const b4 = base(4);
const towerS: Solid = { v: [...b4.map((p): P3 => [p[0], p[1], 0]), ...b4.map((p): P3 => [p[0], p[1], 1.9]), [0, 0, 3.9]], f: [[3, 2, 1, 0], ...[0, 1, 2, 3].map((i) => [i, (i + 1) % 4, 4 + ((i + 1) % 4), 4 + i]), ...[0, 1, 2, 3].map((i) => [4 + i, 4 + ((i + 1) % 4), 8])] };
const towerP: Proj = polyProj('tower', '四角柱の上に四角錐をのせた立体', towerS, '長方形と三角形', '四角形');
/* 横にたおした三角柱：底面が正面を向き、上に山の線がくる */
const lieS: Solid = (() => {
  const t: P2[] = [[-2, 0], [2, 0], [0, 2.8]];
  return { v: [...t.map((p): P3 => [p[0], -1.6, p[1]]), ...t.map((p): P3 => [p[0], 1.6, p[1]])], f: [[0, 1, 2], [5, 4, 3], [0, 3, 4, 1], [1, 4, 5, 2], [2, 5, 3, 0]] };
})();
const lieP: Proj = polyProj('lie', '横にたおした三角柱', lieS, '三角形', '長方形');
export const PROJ: Proj[] = [cylP, coneP, ballP, halfP, prismP(3), lieP, prismP(4), prismP(5), prismP(6), pyrP(3), pyrP(4), pyrP(6), houseP, stepP, towerP];

/** 平面の形を、位置をずらしてかく */
export function flatEls(id: string, f: Flat, at: P2, pen: Pen): El[] {
  const m = (p: P2): P2 => [p[0] + at[0], p[1] + at[1]];
  return [
    ...(f.out ? [poly(`${id}-o`, f.out.map(m), { pen, fill: 0.14, w: 2.2 })] : []),
    ...(f.half ? [poly(`${id}-o`, oval(0, f.half, f.half, 0, 180).map(m), { pen, fill: 0.14, w: 2.2 })] : []),
    ...(f.circs ?? []).map((r, i) => circ(`${id}-c${i}`, m([0, f.name === '円' && id === 'fr' ? r : 0]), r, { pen, ...(i ? {} : { fill: 0.14 }), w: 2.2 })),
    ...(f.segs ?? []).map((s, i) => seg(`${id}-s${i}`, m(s.a), m(s.b), { pen, w: s.dash ? 1.8 : 2, dash: s.dash })),
    ...(f.dot ? [dotp(`${id}-d`, m([0, 0]), { r: 3, pen })] : []),
  ];
}
export const boxOf = (f: Flat): { x0: number; x1: number; y0: number; y1: number } => {
  const r = f.half ?? f.circs?.[0] ?? 0;
  return f.out ? bounds(f.out) : { x0: -r, x1: r, y0: f.half ? 0 : -r, y1: r };
};
const GAP = 0.55;
/** 立面図を上、平面図を下にならべた投影図 */
export function projFig(p: { front: Flat; plan: Flat }, o: { front?: boolean; plan?: boolean; guide?: boolean; name?: boolean; more?: (y: number) => El[] } = {}, alt: string = '投影図。上が立面図、下が平面図'): Scene {
  const a = boxOf(p.front),
    b = boxOf(p.plan),
    ball = p.front.name === '円' ? a.y1 : 0;
  const y = -GAP - b.y1,
    w = Math.max(a.x1, b.x1),
    top = GAP + a.y1 + ball;
  const X = w + 0.7;
  const els: El[] = [seg('bl', [-w - 1, 0], [w + 1, 0], { pen: 'g', w: 1.4 })];
  if (o.guide) for (const [i, x] of [b.x0, b.x1].entries()) els.push(seg(`gd${i}`, [x, GAP + ball], [x, y + (p.plan.circs ? 0 : b.y0)], { pen: 'g', dash: true, w: 1.3 }));
  if (o.front !== false) els.push(...flatEls('fr', p.front, [0, GAP], 'a'));
  if (o.plan !== false) els.push(...flatEls('pl', p.plan, [0, y], 'b'));
  if (o.name !== false) els.push(txt('tf', [X, GAP + (a.y1 + ball) / 2], o.front === false ? '"？"' : '立面図', { pen: 'a', size: 14, anchor: 'l' }), txt('tp', [X, y], o.plan === false ? '"？"' : '平面図', { pen: 'b', size: 14, anchor: 'l' }));
  els.push(...(o.more?.(y) ?? []));
  return { view: { x0: -w - 1.4, x1: w + 1.4, y0: y + b.y0, y1: top }, h: 236, pad: [12, 44, 12, 44], els, alt };
}
/** 立体を、向き cam から見た図。どの向きでも同じ大きさで見せる */
export function projBody(p: Proj, cam: Cam, alt: string, cap?: [string, Pen]): Scene {
  const all: P2[] = [
    [-2.4, 0],
    [2.4, 0],
  ];
  for (const c of [p.cam, { yaw: 0, pitch: 0 }, { yaw: 0, pitch: 90 }]) all.push(...p.pts.map((q) => view3(q, c)));
  const f = fitPts(all, 212, [12, 20, 32, 20]);
  return put(f, [p.els(cam), cap ? txt('cap', [0, f.view.y0], cap[0], { dy: 18, size: 15, pen: cap[1], bold: true }) : null], alt);
}
export { arc, circ, curve, dotp, poly, seg, txt, view3, far3, add3, sub3, mul3, lerp3, cross3, norm3, cen3 };
