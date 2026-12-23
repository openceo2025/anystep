/* 立体の図：角柱・角錐・円柱・円錐・球の見取図、展開図がひらく動き、回転体。画面には依存しない。
 *
 * 立体の座標は [x, y, z]：x は右、y は奥、z は上。斜め上から見た平行投影で、平面の図（scene.ts）になおす。
 * 見える辺は実線、かくれる辺は点線（教科書の見取図と同じ）。
 *
 *   const s = prism([[0,0],[4,0],[4,3],[0,3]], 5);                     // 底面（上から見て反時計まわり）と高さ
 *   solidEls('s', s, { names: 'EFGHABCD', faces: { 0: { pen: 'b', fill: 0.3 } } })
 *   cylEls('c', 3, 5)   coneEls('c', 3, 4)   ballEls('b', 3)
 *   openTube('n', 底面, 高さ, t)   openCyl('n', r, h, t)   openCone('n', r, 母線, t)   openPyr('n', 底面, 頂点, t)
 *       t = 0 が組み立てた形、t = 1 がひらいた展開図。StepOpt の tween や、まとめの lab で t を動かす。 */
import { RAD, bounds, centroid, signedArea, type P2 } from './geom.ts';
import { arc, circ, curve, poly, seg, vtxFree, type El, type Pen, type View } from './scene.ts';

export type P3 = readonly [number, number, number];
/** 見る向き。yaw は立体を回す角、pitch は見下ろす角（0 で真横、90 で真上） */
export interface Cam {
  yaw: number;
  pitch: number;
}
export const CAM: Cam = { yaw: 24, pitch: 20 };

/** 立体の点 → 平面の点 */
export function view3(p: P3, c: Cam = CAM): P2 {
  const a = c.yaw * RAD,
    q = c.pitch * RAD;
  const x = p[0] * Math.cos(a) - p[1] * Math.sin(a),
    y = p[0] * Math.sin(a) + p[1] * Math.cos(a);
  return [x, p[2] * Math.cos(q) + y * Math.sin(q)];
}
/** 見る人からの遠さ（大きいほど奥） */
export function far3(p: P3, c: Cam = CAM): number {
  const a = c.yaw * RAD,
    q = c.pitch * RAD;
  return (p[0] * Math.sin(a) + p[1] * Math.cos(a)) * Math.cos(q) - p[2] * Math.sin(q);
}
export const add3 = (a: P3, b: P3): P3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const mul3 = (a: P3, k: number): P3 => [a[0] * k, a[1] * k, a[2] * k];
export const lerp3 = (a: P3, b: P3, t: number): P3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const mid3 = (a: P3, b: P3): P3 => lerp3(a, b, 0.5);
export const len3 = (a: P3): number => Math.hypot(a[0], a[1], a[2]);

/** 平らな面でできた立体。f は面（外から見て反時計まわりの頂点の番号） */
export interface Solid {
  v: P3[];
  f: number[][];
}
const ccw = (b: readonly P2[]): P2[] => (signedArea(b) < 0 ? [...b].reverse() : [...b]);

/** 角柱。頂点は、下の底面 0〜n−1、上の底面 n〜2n−1（下の i の真上が n+i）。面は、下・上・側面（i は辺 i→i+1 の上）の順 */
export function prism(base: readonly P2[], h: number, z: number = 0): Solid {
  const b = ccw(base),
    n = b.length;
  return {
    v: [...b.map((p): P3 => [p[0], p[1], z]), ...b.map((p): P3 => [p[0], p[1], z + h])],
    f: [Array.from({ length: n }, (_, i) => n - 1 - i), Array.from({ length: n }, (_, i) => n + i), ...Array.from({ length: n }, (_, i) => [i, (i + 1) % n, n + ((i + 1) % n), n + i])],
  };
}
/** 角錐。頂点は、底面 0〜n−1、いちばん上が n。面は、底面・側面の順 */
export function pyramid(base: readonly P2[], apex: P3): Solid {
  const b = ccw(base),
    n = b.length;
  return {
    v: [...b.map((p): P3 => [p[0], p[1], 0]), apex],
    f: [Array.from({ length: n }, (_, i) => n - 1 - i), ...Array.from({ length: n }, (_, i) => [i, (i + 1) % n, n])],
  };
}
/** 正 n 角形（半径 r）。1つの辺が手前（y の小さいほう）を向く */
export const regular = (n: number, r: number): P2[] => Array.from({ length: n }, (_, i) => [r * Math.cos((-90 - 180 / n + (360 / n) * i) * RAD), r * Math.sin((-90 - 180 / n + (360 / n) * i) * RAD)]);
/** 直方体の底面（よこ a、おく b）。手前の左が 0 番 */
export const rect = (a: number, b: number): P2[] => [
  [0, 0],
  [a, 0],
  [a, b],
  [0, b],
];

interface Look {
  pen?: Pen;
  w?: number;
  hot?: boolean;
  fill?: number;
}
export interface SolidOpt {
  cam?: Cam;
  pen?: Pen;
  /** 面のうすい塗り（0 で塗らない） */
  fill?: number;
  /** 頂点の名前（番号の順。空白は書かない） */
  names?: string;
  /** 目立たせる面（面の番号 → 見た目） */
  faces?: Record<number, Look>;
  /** 目立たせる辺（'0-1' のように、小さい番号-大きい番号） */
  edges?: Record<string, Look>;
  /** かくれる辺を描かない */
  noHidden?: boolean;
  w?: number;
}
export const edgeKey = (a: number, b: number): string => (a < b ? `${a}-${b}` : `${b}-${a}`);

const cross3 = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** へこみの無い立体か（どの面から見ても、ほかの頂点がぜんぶ内がわにある） */
function convex(s: Solid): boolean {
  const size = Math.max(...s.v.map(len3), 1);
  return s.f.every((f) => {
    const [a, b] = [s.v[f[0]], s.v[f[1]]];
    let n: P3 = [0, 0, 0];
    for (let i = 2; i < f.length && len3(n) < 1e-9; i++) n = cross3(add3(b, mul3(a, -1)), add3(s.v[f[i]], mul3(a, -1)));
    const side = s.v.map((v) => (v[0] - a[0]) * n[0] + (v[1] - a[1]) * n[1] + (v[2] - a[2]) * n[2]);
    const eps = 1e-6 * size * len3(n);
    return side.every((x) => x <= eps) || side.every((x) => x >= -eps);
  });
}
/** 辺 a-b のうち、手前の面のうしろになって見えない所（0〜1 の区間）。へこみのある立体（L字形の柱など）でだけ起こる */
function behind(s: Solid, p: readonly P2[], front: readonly boolean[], cam: Cam, a: number, b: number): [number, number][] {
  const faces = s.f.filter((f, i) => front[i] && !(f.includes(a) && f.includes(b)));
  const A = p[a],
    d: P2 = [p[b][0] - A[0], p[b][1] - A[1]];
  const size = Math.max(...s.v.map(len3), 1);
  /* 見え方が変わるのは、面のふちと交わる所だけ */
  const cut = [0, 1];
  for (const f of faces)
    f.forEach((i, k) => {
      const c = p[i],
        q = p[f[(k + 1) % f.length]],
        e: P2 = [q[0] - c[0], q[1] - c[1]];
      const D = d[0] * e[1] - d[1] * e[0];
      if (Math.abs(D) < 1e-12) return;
      const t = ((c[0] - A[0]) * e[1] - (c[1] - A[1]) * e[0]) / D,
        u = ((c[0] - A[0]) * d[1] - (c[1] - A[1]) * d[0]) / D;
      if (t > 1e-6 && t < 1 - 1e-6 && u > -1e-6 && u < 1 + 1e-6) cut.push(t);
    });
  cut.sort((x, y) => x - y);
  const out: [number, number][] = [];
  for (let i = 0; i + 1 < cut.length; i++) {
    if (cut[i + 1] - cut[i] < 1e-5) continue;
    const m = lerp3(s.v[a], s.v[b], (cut[i] + cut[i + 1]) / 2),
      q = view3(m, cam),
      z = far3(m, cam);
    const hid = faces.some((f) => {
      let odd = false;
      f.forEach((x, k) => {
        const u = p[x],
          v = p[f[(k + 1) % f.length]];
        if (u[1] > q[1] !== v[1] > q[1] && q[0] < u[0] + ((q[1] - u[1]) / (v[1] - u[1])) * (v[0] - u[0])) odd = !odd;
      });
      if (!odd) return false;
      /* その面が、同じ場所で、辺より手前にあるか */
      for (let k = 2; k < f.length; k++) {
        const [i0, i1, i2] = [f[0], f[1], f[k]];
        const [P, Q2, R] = [p[i0], p[i1], p[i2]];
        const D = (Q2[0] - P[0]) * (R[1] - P[1]) - (Q2[1] - P[1]) * (R[0] - P[0]);
        if (Math.abs(D) < 1e-9 * size * size) continue;
        const u = ((q[0] - P[0]) * (R[1] - P[1]) - (q[1] - P[1]) * (R[0] - P[0])) / D,
          v = ((Q2[0] - P[0]) * (q[1] - P[1]) - (Q2[1] - P[1]) * (q[0] - P[0])) / D;
        const [z0, z1, z2] = [i0, i1, i2].map((j) => far3(s.v[j], cam));
        return z0 + u * (z1 - z0) + v * (z2 - z0) < z - 1e-6 * size;
      }
      return false;
    });
    if (!hid) continue;
    const last = out[out.length - 1];
    if (last && cut[i] - last[1] < 1e-5) last[1] = cut[i + 1];
    else out.push([cut[i], cut[i + 1]]);
  }
  return out;
}

/** 立体の見取図。id は、面が id-f0、辺が id-e0-1、頂点の名前が id-v0。
 *  へこみのある立体では、手前の面にかくれる所だけを点線にする（その所の id は id-h0-1） */
export function solidEls(id: string, s: Solid, o: SolidOpt = {}): El[] {
  const cam = o.cam ?? CAM;
  const p = s.v.map((v) => view3(v, cam));
  const front = s.f.map((f) => signedArea(f.map((i) => p[i])) > 1e-9);
  const out: El[] = [];
  /* 奥の面 → 手前の面 の順に塗る */
  const order = s.f.map((_, i) => i).sort((a, b) => Number(front[a]) - Number(front[b]));
  for (const i of order) {
    const lk = o.faces?.[i];
    const fill = lk?.fill ?? (lk ? 0.28 : front[i] ? (o.fill ?? 0.06) : 0);
    if (fill)
      out.push(
        poly(
          `${id}-f${i}`,
          s.f[i].map((k) => p[k]),
          { fill, line: false, pen: lk?.pen ?? o.pen ?? 'a', enter: 'fade' },
        ),
      );
  }
  const seen = new Map<string, { a: number; b: number; vis: boolean }>();
  s.f.forEach((f, fi) =>
    f.forEach((a, k) => {
      const b = f[(k + 1) % f.length],
        key = edgeKey(a, b);
      const e = seen.get(key) ?? { a: Math.min(a, b), b: Math.max(a, b), vis: false };
      e.vis ||= front[fi];
      seen.set(key, e);
    }),
  );
  const segs = [...seen].map(([key, e]) => {
    const lk = o.edges?.[key];
    return { key, e, lk };
  });
  /* かくれる辺を先に、目立たせる辺を最後に */
  segs.sort((x, y) => Number(x.e.vis) - Number(y.e.vis) || Number(!!x.lk) - Number(!!y.lk));
  const dent = !convex(s);
  /* 真正面から見ると、奥の辺と手前の辺が重なる。点線が実線の上に出ないように、かくれる所を先に描く */
  const back: El[] = [],
    fore: El[] = [];
  for (const { key, e, lk } of segs) {
    const line = (name: string, t0: number, t1: number, vis: boolean): void => {
      if (!vis && o.noHidden && !lk) return;
      const at = (t: number): P2 => (t === 0 ? p[e.a] : t === 1 ? p[e.b] : [p[e.a][0] + (p[e.b][0] - p[e.a][0]) * t, p[e.a][1] + (p[e.b][1] - p[e.a][1]) * t]);
      (vis || lk ? fore : back).push(seg(`${id}-${name}`, at(t0), at(t1), { w: lk?.w ?? (lk ? 3.4 : (o.w ?? (vis ? 2 : 1.5))), dash: !vis, pen: lk?.pen ?? o.pen ?? 'k', ...(lk?.hot ? { hot: true } : {}) }));
    };
    const hid = dent && e.vis ? behind(s, p, front, cam, e.a, e.b) : [];
    if (!hid.length || (hid[0][0] === 0 && hid[0][1] === 1)) {
      line(`e${key}`, 0, 1, e.vis && !hid.length);
      continue;
    }
    /* かくれる所と、見える所に分ける */
    hid.forEach(([x, y], i) => line(`h${key}${i ? `-${i}` : ''}`, x, y, false));
    let from = 0,
      n = 0;
    for (const [x, y] of [...hid, [1, 1] as const]) {
      if (x - from > 1e-5) line(`e${key}${n ? `-${n}` : ''}`, from, x, true), n++;
      from = y;
    }
  }
  out.push(...back, ...fore);
  if (o.names) {
    const g = centroid(p),
      b = bounds(p),
      k = Math.min(290 / (b.x1 - b.x0 || 1), 165 / (b.y1 - b.y0 || 1));
    const lines = segs.map(({ e }) => [p[e.a], p[e.b]] as const);
    [...o.names].forEach((n, i) => {
      if (n !== ' ' && p[i]) out.push(vtxFree(`${id}-v${i}`, p[i], n, lines, k, { size: 14, d: 12, from: g }));
    });
  }
  return out;
}

/* ---- まるい立体 ---- */

export interface RoundOpt {
  cam?: Cam;
  /** 底面の中心（立体の座標） */
  at?: P3;
  pen?: Pen;
  fill?: number;
  /** 底面・上の面・側面を目立たせる */
  base?: Look;
  top?: Look;
  side?: Look;
  w?: number;
  noHidden?: boolean;
}
const ry = (r: number, c: Cam): number => r * Math.sin(c.pitch * RAD);
/** 横にたおれただ円の、上半分・下半分をまわる点（塗りつぶしの形を作るのに使う） */
const oval = (c: P2, rx: number, r2: number, a0: number, a1: number, n: number = 40): P2[] => Array.from({ length: n + 1 }, (_, i) => [c[0] + rx * Math.cos((a0 + ((a1 - a0) * i) / n) * RAD), c[1] + r2 * Math.sin((a0 + ((a1 - a0) * i) / n) * RAD)]);

/** 円柱（底面の半径 r、高さ h） */
export function cylEls(id: string, r: number, h: number, o: RoundOpt = {}): El[] {
  const cam = o.cam ?? CAM,
    at = o.at ?? [0, 0, 0],
    pen = o.pen ?? 'k',
    w = o.w ?? 2;
  const b = view3(at, cam),
    t = view3(add3(at, [0, 0, h]), cam),
    e = ry(r, cam);
  const out: El[] = [];
  const sf = o.side ? (o.side.fill ?? 0.26) : (o.fill ?? 0.06);
  if (sf) out.push(poly(`${id}-sf`, [...oval(b, r, e, 180, 360), ...oval(t, r, e, 360, 180)], { fill: sf, line: false, pen: o.side?.pen ?? 'a', enter: 'fade' }));
  if (o.base) out.push(circ(`${id}-bf`, b, r, { ry: e, fill: o.base.fill ?? 0.3, line: false, pen: o.base.pen ?? 'b', enter: 'fade' }));
  if (o.top ?? o.fill !== 0) out.push(circ(`${id}-tf`, t, r, { ry: e, fill: o.top ? (o.top.fill ?? 0.3) : 0.1, line: false, pen: o.top?.pen ?? 'a', enter: 'fade' }));
  if (!o.noHidden) out.push(arc(`${id}-bb`, b, r, 0, 180, { ry: e, dash: true, w: 1.5, pen }));
  out.push(
    arc(`${id}-bt`, b, r, 180, 360, { ry: e, w, pen }),
    seg(`${id}-l`, [b[0] - r, b[1]], [t[0] - r, t[1]], { w, pen }),
    seg(`${id}-r`, [b[0] + r, b[1]], [t[0] + r, t[1]], { w, pen }),
    circ(`${id}-t`, t, r, { ry: e, w, pen }),
  );
  return out;
}
/** 円錐（底面の半径 r、高さ h） */
export function coneEls(id: string, r: number, h: number, o: RoundOpt = {}): El[] {
  const cam = o.cam ?? CAM,
    at = o.at ?? [0, 0, 0],
    pen = o.pen ?? 'k',
    w = o.w ?? 2;
  const b = view3(at, cam),
    a = view3(add3(at, [0, 0, h]), cam),
    e = ry(r, cam),
    H = a[1] - b[1];
  /* ふちの線は、頂点からだ円に引いた接線 */
  const th = Math.abs(H) > e ? Math.asin(e / Math.abs(H)) / RAD : 89;
  const s = H < 0 ? -1 : 1;
  const L: P2 = [b[0] - r * Math.cos(th * RAD), b[1] + s * e * Math.sin(th * RAD)],
    R: P2 = [b[0] + r * Math.cos(th * RAD), L[1]];
  const out: El[] = [];
  const sf = o.side ? (o.side.fill ?? 0.26) : (o.fill ?? 0.06);
  if (sf) out.push(poly(`${id}-sf`, [a, ...oval(b, r, e, 180 - s * th, 360 + s * th)], { fill: sf, line: false, pen: o.side?.pen ?? 'a', enter: 'fade' }));
  if (o.base) out.push(circ(`${id}-bf`, b, r, { ry: e, fill: o.base.fill ?? 0.3, line: false, pen: o.base.pen ?? 'b', enter: 'fade' }));
  if (!o.noHidden) out.push(arc(`${id}-bb`, b, r, s * th, 180 - s * th, { ry: e, dash: true, w: 1.5, pen }));
  out.push(arc(`${id}-bt`, b, r, 180 - s * th, 360 + s * th, { ry: e, w, pen }), seg(`${id}-l`, L, a, { w, pen }), seg(`${id}-r`, R, a, { w, pen }));
  return out;
}
/** 球（中心 at、半径 r）。half で半球（平らな面が下） */
export function ballEls(id: string, r: number, o: RoundOpt & { half?: boolean } = {}): El[] {
  const cam = o.cam ?? CAM,
    c = view3(o.at ?? [0, 0, 0], cam),
    pen = o.pen ?? 'k',
    w = o.w ?? 2,
    e = ry(r, cam);
  const fill = o.side ? (o.side.fill ?? 0.26) : (o.fill ?? 0.08),
    fp = o.side?.pen ?? 'a';
  if (o.half)
    return [
      poly(`${id}-sf`, [...oval(c, r, r, 0, 180), ...oval(c, r, e, 180, 360)], { fill, line: false, pen: fp, enter: 'fade' }),
      ...(o.base ? [circ(`${id}-bf`, c, r, { ry: e, fill: o.base.fill ?? 0.3, line: false, pen: o.base.pen ?? 'b', enter: 'fade' as const })] : []),
      arc(`${id}-bb`, c, r, 0, 180, { ry: e, dash: true, w: 1.5, pen }),
      arc(`${id}-bt`, c, r, 180, 360, { ry: e, w, pen }),
      arc(`${id}-t`, c, r, 0, 180, { w, pen }),
    ];
  return [
    circ(`${id}-sf`, c, r, { fill, line: false, pen: fp, enter: 'fade' }),
    arc(`${id}-bb`, c, r, 0, 180, { ry: e, dash: true, w: 1.3, pen: 'g' }),
    arc(`${id}-bt`, c, r, 180, 360, { ry: e, w: 1.3, pen: 'g' }),
    circ(`${id}-t`, c, r, { w, pen }),
  ];
}

/* ---- 展開図（ひらく動き） ---- */

export interface NetOpt {
  /** 側面・底面の色 */
  side?: Pen;
  base?: Pen;
  fill?: number;
  /** 底面（ふた）をつけない */
  open?: boolean;
  yaw?: number;
  pitch?: number;
}
export interface Net {
  els: El[];
  /** 図に入れる範囲。t = 0 と 1 の両方が入るようにしたいときは、両方の view を netView でまとめる */
  view: View;
  /** 名前のついた点（寸法や文字を置くのに使う）。展開図（t = 1）では、本当の長さの図になっている */
  at: Record<string, P2>;
}
const viewOf = (ps: readonly P2[], pad: number): View => {
  const b = bounds(ps);
  const k = Math.max(b.x1 - b.x0, b.y1 - b.y0) * pad;
  return { x0: b.x0 - k, x1: b.x1 + k, y0: b.y0 - k, y1: b.y1 + k };
};
/** いくつかの図を、同じ縮尺で見せるための範囲 */
export const netView = (...vs: View[]): View => ({ x0: Math.min(...vs.map((v) => v.x0)), y0: Math.min(...vs.map((v) => v.y0)), x1: Math.max(...vs.map((v) => v.x1)), y1: Math.max(...vs.map((v) => v.y1)) });

interface Face3 {
  id: string;
  p: P3[];
  pen: Pen;
  /** ふちの線を引かない（まるい側面の細かい面） */
  soft?: boolean;
}
/** 面のならびを、奥から順に描く */
function faces3(fs: readonly Face3[], cam: Cam, fill: number): { els: El[]; pts: P2[] } {
  const d = fs.map((f) => ({ f, z: f.p.reduce((s, p) => s + far3(p, cam), 0) / f.p.length }));
  d.sort((a, b) => b.z - a.z);
  const pts: P2[] = [];
  const els = d.map(({ f }): El => {
    const p = f.p.map((q) => view3(q, cam));
    pts.push(...p);
    return poly(f.id, p, { pen: f.pen, fill, w: 1.8, ...(f.soft ? { line: false } : {}) });
  });
  return { els, pts };
}

/** 角柱の側面を、よこ1列にひらく。base の辺 0→1 が手前の面（動かない面）になる。
 *  at：s0 s1（側面全体の下の左はし・右はし）、t0（上の左はし）、b（下の底面の中心）、a（上の底面の中心） */
export function openTube(id: string, base: readonly P2[], h: number, t: number, o: NetOpt = {}): Net {
  const b = ccw(base),
    n = b.length;
  /* 手前の辺がよこ向きになるように、底面をまわしておく */
  const a0 = Math.atan2(b[1][1] - b[0][1], b[1][0] - b[0][0]);
  const B = b.map((p): P2 => {
    const x = p[0] - b[0][0],
      y = p[1] - b[0][1];
    return [x * Math.cos(-a0) - y * Math.sin(-a0), x * Math.sin(-a0) + y * Math.cos(-a0)];
  });
  const cam: Cam = { yaw: (o.yaw ?? CAM.yaw) * (1 - t), pitch: (o.pitch ?? CAM.pitch) * (1 - t) };
  const L = B.map((p, i) => Math.hypot(B[(i + 1) % n][0] - p[0], B[(i + 1) % n][1] - p[1]));
  const dir = B.map((p, i) => Math.atan2(B[(i + 1) % n][1] - p[1], B[(i + 1) % n][0] - p[0]));
  /* 右へ：辺 1, 2, … をつないでいく。曲がる角を (1−t) 倍にすると、まっすぐに近づく */
  const pts: P2[] = [B[0], B[1]];
  let ang = 0;
  for (let i = 1; i < n; i++) {
    let turn = dir[i] - dir[i - 1];
    while (turn < 0) turn += 2 * Math.PI;
    ang += turn * (1 - t);
    const q = pts[pts.length - 1];
    pts.push([q[0] + L[i] * Math.cos(ang), q[1] + L[i] * Math.sin(ang)]);
  }
  const side = o.side ?? 'a',
    bp = o.base ?? 'b';
  const fs: Face3[] = Array.from({ length: n }, (_, i) => {
    const p = pts[i],
      q = pts[i + 1];
    return { id: `${id}-s${i}`, pen: side, p: [[p[0], p[1], 0], [q[0], q[1], 0], [q[0], q[1], h], [p[0], p[1], h]] };
  });
  /* 底面は、手前の面の下の辺・上の辺で折れる */
  const w = (Math.PI / 2) * t;
  const low = B.map((p): P3 => [p[0], p[1] * Math.cos(w), -p[1] * Math.sin(w)]),
    up = B.map((p): P3 => [p[0], p[1] * Math.cos(w), h + p[1] * Math.sin(w)]);
  if (!o.open) fs.push({ id: `${id}-b`, pen: bp, p: low }, { id: `${id}-t`, pen: bp, p: up });
  const { els, pts: all } = faces3(fs, cam, o.fill ?? 0.16);
  const g = centroid(B);
  const v = (p: P3): P2 => view3(p, cam);
  return {
    els,
    view: viewOf(all, 0.06),
    at: {
      s0: v([pts[0][0], pts[0][1], 0]),
      s1: v([pts[n][0], pts[n][1], 0]),
      t0: v([pts[0][0], pts[0][1], h]),
      t1: v([pts[n][0], pts[n][1], h]),
      b: v([g[0], g[1] * Math.cos(w), -g[1] * Math.sin(w)]),
      a: v([g[0], g[1] * Math.cos(w), h + g[1] * Math.sin(w)]),
      m: v([L[0] / 2, 0, h / 2]),
    },
  };
}

/** とじている間は、つなぎ目が奥にあって見えない。かわりに、左右のはしの輪郭の線を引く（ひらくにつれて消す）。
 *  ends は側面のふちの点、key は左右のならび、line は i 番目の所の線の両はし */
function outline(els: El[], id: string, pen: Pen, t: number, ends: readonly P2[], key: (p: P2) => number, line: (i: number) => [P2, P2]): void {
  const vis = 1 - Math.min(1, Math.max(0, (t - 0.12) / 0.28));
  if (vis <= 0) return;
  const k = ends.map(key);
  const l = k.indexOf(Math.min(...k)),
    r = k.indexOf(Math.max(...k));
  els.push(seg(`${id}-ol`, ...line(l), { pen, w: 1.8, o: vis }), seg(`${id}-or`, ...line(r), { pen, w: 1.8, o: vis }));
}

/** 円柱の側面を、左右にひらく。at：s0 s1 t0 t1（側面の長方形の角）、b a（下・上の底面の中心）、br（下の底面の右はし） */
export function openCyl(id: string, r: number, h: number, t: number, o: NetOpt = {}): Net {
  const cam: Cam = { yaw: 0, pitch: (o.pitch ?? CAM.pitch) * (1 - t) };
  const n = 48,
    half = Math.PI * r;
  const at = (s: number): P2 => {
    const k = (1 - t) / r;
    return k < 1e-6 ? [s, -r] : [Math.sin(s * k) / k, -r + (1 - Math.cos(s * k)) / k];
  };
  const side = o.side ?? 'a',
    bp = o.base ?? 'b';
  const ps = Array.from({ length: n + 1 }, (_, i) => at(-half + (2 * half * i) / n));
  const fill = o.fill ?? 0.16;
  const fs: Face3[] = Array.from({ length: n }, (_, i) => ({
    id: `${id}-s${i}`,
    pen: side,
    soft: true,
    p: [[...ps[i], 0] as unknown as P3, [...ps[i + 1], 0] as unknown as P3, [...ps[i + 1], h] as unknown as P3, [...ps[i], h] as unknown as P3],
  }));
  const w = (Math.PI / 2) * t;
  const disk = (z: number, s: 1 | -1): P3[] =>
    Array.from({ length: n }, (_, i) => {
      const a = (2 * Math.PI * i) / n;
      const y = r + r * Math.sin(a);
      return [r * Math.cos(a), -r + y * Math.cos(w), z + s * y * Math.sin(w)];
    });
  if (!o.open) fs.push({ id: `${id}-b`, pen: bp, p: disk(0, -1) }, { id: `${id}-t`, pen: bp, p: disk(h, 1) });
  const { els, pts } = faces3(fs, cam, fill);
  const v = (p: P3): P2 => view3(p, cam);
  /* 側面のふち：上と下の曲線、左右のはし */
  const row = (z: number): P2[] => ps.map((p) => v([p[0], p[1], z]));
  /* つなぎ目は、とじている間は奥にあって見えない */
  const seam = Math.min(1, t / 0.25);
  els.push(curve(`${id}-lo`, row(0), { pen: side, w: 1.8 }), curve(`${id}-hi`, row(h), { pen: side, w: 1.8 }), seg(`${id}-e0`, v([...ps[0], 0] as unknown as P3), v([...ps[0], h] as unknown as P3), { pen: side, w: 1.8, o: seam }), seg(`${id}-e1`, v([...ps[n], 0] as unknown as P3), v([...ps[n], h] as unknown as P3), { pen: side, w: 1.8, o: seam }));
  const lo = row(0),
    hi = row(h);
  outline(els, id, side, t, lo, (p) => p[0], (i) => [lo[i], hi[i]]);
  const c = (z: number, s: 1 | -1, x: number = 0): P2 => v([x, -r + r * Math.cos(w), z + s * r * Math.sin(w)]);
  return {
    els,
    view: viewOf(pts, 0.06),
    at: { s0: v([...ps[0], 0] as unknown as P3), s1: v([...ps[n], 0] as unknown as P3), t0: v([...ps[0], h] as unknown as P3), t1: v([...ps[n], h] as unknown as P3), b: c(0, -1), br: c(0, -1, r), a: c(h, 1), ar: c(h, 1, r), m: v([0, -r, h / 2]) },
  };
}

/** 円錐の側面を、おうぎ形にひらく（l は母線）。at：a（頂点）、p0 p1（弧の左右のはし）、m（弧の真ん中）、b（底面の中心）、br（底面の右はし） */
export function openCone(id: string, r: number, l: number, t: number, o: NetOpt = {}): Net {
  const cam: Cam = { yaw: 0, pitch: (o.pitch ?? CAM.pitch) * (1 - t) };
  const al0 = Math.asin(r / l),
    al = al0 + (Math.PI / 2 - al0) * t,
    w = (Math.PI / 2) * t;
  /* 軸 a と、手前の向き f を、いっしょに 90° まわす */
  const rotYZ = (y: number, z: number): P3 => [0, y * Math.cos(w) - z * Math.sin(w), y * Math.sin(w) + z * Math.cos(w)];
  const ax = rotYZ(0, -1),
    f = rotYZ(-1, 0);
  const top: P3 = [0, 0, Math.sqrt(l * l - r * r)];
  const B = (Math.PI * (r / l)) / Math.sin(al);
  const n = 48;
  const gen = (b: number): P3 => add3(add3(mul3(ax, Math.cos(al)), mul3(f, Math.sin(al) * Math.cos(b))), [Math.sin(al) * Math.sin(b), 0, 0]);
  const rim = Array.from({ length: n + 1 }, (_, i) => add3(top, mul3(gen(-B + (2 * B * i) / n), l)));
  const side = o.side ?? 'a',
    bp = o.base ?? 'b';
  const fs: Face3[] = Array.from({ length: n }, (_, i) => ({ id: `${id}-s${i}`, pen: side, soft: true, p: [top, rim[i], rim[i + 1]] }));
  const p0 = add3(top, mul3(gen(0), l));
  const u: P3 = [0, Math.cos(w), -Math.sin(w)];
  const disk = Array.from({ length: n }, (_, i): P3 => {
    const a = (2 * Math.PI * i) / n;
    return add3(add3(p0, mul3(u, r + r * Math.sin(a))), [r * Math.cos(a), 0, 0]);
  });
  if (!o.open) fs.push({ id: `${id}-b`, pen: bp, p: disk });
  const { els, pts } = faces3(fs, cam, o.fill ?? 0.16);
  const v = (p: P3): P2 => view3(p, cam);
  const seam = Math.min(1, t / 0.25);
  els.push(curve(`${id}-rim`, rim.map(v), { pen: side, w: 1.8 }), seg(`${id}-e0`, v(top), v(rim[0]), { pen: side, w: 1.8, o: seam }), seg(`${id}-e1`, v(top), v(rim[n]), { pen: side, w: 1.8, o: seam }));
  const V = v(top);
  outline(els, id, side, t, rim.map(v), (q) => Math.atan2(q[0] - V[0], V[1] - q[1]), (i) => [V, v(rim[i])]);
  const c = add3(p0, mul3(u, r));
  return { els, view: viewOf([...pts, v(top)], 0.06), at: { a: v(top), p0: v(rim[0]), p1: v(rim[n]), m: v(p0), b: v(c), br: v(add3(c, [r, 0, 0])) } };
}

/** 角錐を、底面のまわりにひらく。真上から見た展開図になる。at：b（底面の中心）、v0…（側面の先） */
export function openPyr(id: string, base: readonly P2[], apex: P3, t: number, o: NetOpt = {}): Net {
  const b = ccw(base),
    n = b.length;
  const cam: Cam = { yaw: (o.yaw ?? CAM.yaw) * (1 - t), pitch: (o.pitch ?? CAM.pitch) + (90 - (o.pitch ?? CAM.pitch)) * t };
  const side = o.side ?? 'a',
    bp = o.base ?? 'b';
  const fs: Face3[] = [];
  if (!o.open) fs.push({ id: `${id}-b`, pen: bp, p: b.map((p): P3 => [p[0], p[1], 0]) });
  const tips: P2[] = [];
  for (let i = 0; i < n; i++) {
    const p = b[i],
      q = b[(i + 1) % n];
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]),
      ux = (q[0] - p[0]) / L,
      uy = (q[1] - p[1]) / L;
    /* 外向き（反時計まわりなので、進む向きの右） */
    const nx = uy,
      ny = -ux;
    const dx = apex[0] - p[0],
      dy = apex[1] - p[1];
    const along = dx * ux + dy * uy,
      outw = dx * nx + dy * ny;
    const R = Math.hypot(outw, apex[2]),
      th = Math.atan2(apex[2], outw) * (1 - t);
    const tip: P3 = [p[0] + ux * along + nx * R * Math.cos(th), p[1] + uy * along + ny * R * Math.cos(th), R * Math.sin(th)];
    fs.push({ id: `${id}-s${i}`, pen: side, p: [[p[0], p[1], 0], [q[0], q[1], 0], tip] });
    tips.push(view3(tip, cam));
  }
  const { els, pts } = faces3(fs, cam, o.fill ?? 0.16);
  const g = centroid(b);
  return { els, view: viewOf(pts, 0.06), at: { b: view3([g[0], g[1], 0], cam), ...Object.fromEntries(tips.map((p, i) => [`v${i}`, p])) } };
}

/* ---- 回転体 ---- */

/** 平面の図形（軸からのきょり r と高さ z の点のならび）を、軸のまわりに turn（0〜1 回転）だけまわしたあと。
 *  id：まわる図形 id-p、頂点の通ったあと id-c0…、軸 id-ax */
export function revolve(id: string, prof: readonly P2[], turn: number, o: { cam?: Cam; pen?: Pen; axis?: boolean; ext?: number } = {}): El[] {
  const cam = o.cam ?? { yaw: 0, pitch: 20 };
  const zs = prof.map((p) => p[1]),
    z0 = Math.min(...zs),
    z1 = Math.max(...zs),
    ext = (o.ext ?? 0.18) * (z1 - z0);
  const out: El[] = [];
  const at = (r: number, z: number, deg: number): P2 => view3([r * Math.cos(deg * RAD), r * Math.sin(deg * RAD), z], cam);
  const deg = -360 * turn;
  if (o.axis !== false) out.push(seg(`${id}-ax`, view3([0, 0, z0 - ext], cam), view3([0, 0, z1 + ext], cam), { pen: 'g', w: 1.6, dash: true, enter: 'none' }));
  prof.forEach((p, i) => {
    if (p[0] < 1e-9 || turn <= 0) return;
    const c = view3([0, 0, p[1]], cam);
    const f = turn >= 0.999;
    if (f) out.push(circ(`${id}-c${i}`, c, p[0], { ry: ry(p[0], cam), w: 1.6, pen: o.pen ?? 'a' }));
    else out.push(arc(`${id}-c${i}`, c, p[0], deg, 0, { ry: ry(p[0], cam), w: 1.6, pen: o.pen ?? 'a' }));
  });
  out.push(
    poly(
      `${id}-p`,
      prof.map((p) => at(p[0], p[1], deg)),
      { pen: o.pen ?? 'a', fill: 0.22, w: 2.2 },
    ),
  );
  return out;
}
