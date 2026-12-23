/* 展開図を、ほんとうに折って組み立てる計算。
 *
 * 展開図は、平らな面（2次元の多角形）が、折り目（となりの面といっしょに使う辺）でつながったもの。
 * 折る計算は、いちばん先の面から順に、折り目のまわりに回すだけ。どの点とどの点が重なるか、どの面が向かい合うかは、
 * 折ったあとの位置をくらべて決める（表を手で書かない）。 */
import { UserError } from '../../core/step.ts';
import { RAD, signedArea, type P2 } from '../../figure/geom.ts';
import { cen3, cross3, dot3, norm3, sub3 } from './bodies.ts';
import { dotp, lerp, mixView, poly, seg, txt, view3, far3, type Cam, type El, type P3, type Pen, type Scene } from './figs.ts';
import { vtxFree, type View } from '../../figure/scene.ts';

export interface NetD {
  k: string;
  name: string;
  /** 面（反時計まわり）と、ますの場所（立方体だけ） */
  f: P2[][];
  cells?: P2[];
  /** 折り目ごとの、2つの面のつくる角（度） */
  dih: (a: number, b: number) => number;
  /** 面の名前 */
  labels?: string;
}
export interface Net extends NetD {
  root: number;
  par: number[];
  /** 折り目の両はし（親の面で反時計まわりの向き） */
  hinge: ([P2, P2] | null)[];
  /** ふちの点（反時計まわり）と名前 */
  rim: P2[];
  names: string;
  /** 折ったあとの、ふちの点の番号（同じ番号なら重なる） */
  cls: number[];
  /** ふちの辺 i（rim[i]→rim[i+1]）とくっつく辺の番号 */
  mate: number[];
}
const same = (a: P2, b: P2): boolean => Math.abs(a[0] - b[0]) < 1e-6 && Math.abs(a[1] - b[1]) < 1e-6;
const near3 = (a: P3, b: P3): boolean => norm3(sub3(a, b)) < 1e-4;
export const cenP = (p: readonly P2[]): P2 => [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length];

/** 折る木をつくる（root の面を動かさず、となりへ順につなぐ）。名前や重なりの計算は finish で */
function tree(d: NetD): Pick<Net, 'root' | 'par' | 'hinge'> {
  const share = (a: number, b: number): [P2, P2] | null => {
    for (let i = 0; i < d.f[a].length; i++) {
      const p = d.f[a][i],
        q = d.f[a][(i + 1) % d.f[a].length];
      for (let j = 0; j < d.f[b].length; j++) if (same(d.f[b][j], q) && same(d.f[b][(j + 1) % d.f[b].length], p)) return [p, q];
    }
    return null;
  };
  const n = d.f.length;
  const deg = d.f.map((_, i) => d.f.filter((_, j) => i !== j && share(i, j)).length);
  const all = cenP(d.f.map(cenP));
  const dst = (i: number): number => Math.hypot(cenP(d.f[i])[0] - all[0], cenP(d.f[i])[1] - all[1]);
  const root = d.f.map((_, i) => i).sort((a, b) => deg[b] - deg[a] || dst(a) - dst(b) || a - b)[0];
  const par = Array<number>(n).fill(-2),
    hinge = Array<[P2, P2] | null>(n).fill(null);
  par[root] = -1;
  const q = [root];
  while (q.length) {
    const a = q.shift()!;
    for (let b = 0; b < n; b++) {
      if (par[b] !== -2) continue;
      const h = share(a, b);
      if (!h) continue;
      par[b] = a;
      hinge[b] = h;
      q.push(b);
    }
  }
  return { root, par, hinge };
}
/** 面 i の点 p を、t（0 平ら〜1 組み立てた形）だけ折った場所 */
export function foldPt(n: Pick<Net, 'par' | 'hinge' | 'dih'>, i: number, p: P2, t: number): P3 {
  let q: P3 = [p[0], p[1], 0];
  for (let k = i; n.par[k] >= 0; k = n.par[k]) {
    const [a, b] = n.hinge[k]!,
      w = (180 - n.dih(n.par[k], k)) * t * RAD;
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]),
      u: P2 = [(b[0] - a[0]) / L, (b[1] - a[1]) / L],
      o: P2 = [u[1], -u[0]];
    const s = (q[0] - a[0]) * u[0] + (q[1] - a[1]) * u[1],
      d = (q[0] - a[0]) * o[0] + (q[1] - a[1]) * o[1],
      z = q[2];
    const d2 = d * Math.cos(w) + z * Math.sin(w),
      z2 = -d * Math.sin(w) + z * Math.cos(w);
    q = [a[0] + u[0] * s + o[0] * d2, a[1] + u[1] * s + o[1] * d2, z2];
  }
  return q;
}
export const foldFace = (n: Pick<Net, 'par' | 'hinge' | 'dih' | 'f'>, i: number, t: number): P3[] => n.f[i].map((p) => foldPt(n, i, p, t));

/** ふちをたどって、左上から反時計まわりに A, B, C, … と名前をつける */
export function build(d: NetD): Net {
  const f = d.f.map((p) => (signedArea(p) < 0 ? [...p].reverse() : p));
  const D = { ...d, f };
  const T = tree(D);
  const es: { a: P2; b: P2; f: number }[] = [];
  f.forEach((p, i) =>
    p.forEach((a, k) => {
      const b = p[(k + 1) % p.length];
      if (!f.some((q, j) => j !== i && q.some((x, m) => same(x, b) && same(q[(m + 1) % q.length], a)))) es.push({ a, b, f: i });
    }),
  );
  /* 左上のかどから。同じ点を2回通ること（点でだけくっつく所）はない形だけを使う */
  let at = es.reduce((x, e) => (e.a[1] > x.a[1] + 1e-6 || (Math.abs(e.a[1] - x.a[1]) < 1e-6 && e.a[0] < x.a[0]) ? e : x), es[0]);
  const loop: typeof es = [];
  for (let i = 0; i < es.length; i++) {
    loop.push(at);
    at = es.find((e) => same(e.a, at.b))!;
  }
  const rim = loop.map((e) => e.a);
  const pos = loop.map((e) => foldPt({ ...D, ...T }, e.f, e.a, 1));
  const cls: number[] = [];
  pos.forEach((p, i) => {
    const j = pos.findIndex((q) => near3(p, q));
    cls.push(j < i ? cls[j] : i);
  });
  const N = rim.length;
  const mate = rim.map((_, i) => rim.findIndex((_, j) => j !== i && cls[j] === cls[(i + 1) % N] && cls[(j + 1) % N] === cls[i]));
  return { ...D, ...T, rim, names: 'ABCDEFGHIJKLMNOPQRST'.slice(0, N), cls, mate };
}

/* ---- 展開図の種類 ---- */

const cell = (x: number, y: number): P2[] => [
  [x, y],
  [x + 1, y],
  [x + 1, y + 1],
  [x, y + 1],
];
export const cellsToFaces = (c: readonly P2[]): P2[][] => c.map(([x, y]) => cell(x, y));
/** 立方体の展開図 11 種類（上の段から、ますの横の位置） */
const CUBES: number[][][] = [
  [[0], [0, 1, 2, 3], [0]],
  [[0], [0, 1, 2, 3], [1]],
  [[0], [0, 1, 2, 3], [2]],
  [[0], [0, 1, 2, 3], [3]],
  [[1], [0, 1, 2, 3], [1]],
  [[1], [0, 1, 2, 3], [2]],
  [[0, 1], [1, 2, 3], [1]],
  [[0, 1], [1, 2, 3], [2]],
  [[0, 1], [1, 2, 3], [3]],
  [[0, 1], [1, 2], [2, 3]],
  [[0, 1, 2], [2, 3, 4]],
];
export const rowsToCells = (rows: readonly (readonly number[])[]): P2[] => rows.flatMap((r, i) => r.map((x): P2 => [x, rows.length - 1 - i]));
const NUM = '①②③④⑤⑥⑦⑧⑨⑩⑪';
const cubeNet = (i: number): Net => {
  const cells = rowsToCells(CUBES[i]);
  return build({ k: `c${i + 1}`, name: '立方体', cells, f: cellsToFaces(cells), dih: () => 90, labels: 'アイウエオカ' });
};
const poly2 = (...a: P2[]): P2[] => a;
const h3 = Math.sqrt(3) / 2;
const box = (): Net => {
  const [a, b, h] = [1.9, 1.1, 1.3];
  /* 上の面を、まん中の面（手前）の上に、下の面を下につける。側面は横1列 */
  const x = [0, b, b + a, 2 * b + a, 2 * b + 2 * a];
  return build({ k: 'box', name: '直方体', dih: () => 90, f: [...[0, 1, 2, 3].map((i) => poly2([x[i], 0], [x[i + 1], 0], [x[i + 1], h], [x[i], h])), poly2([x[1], h], [x[2], h], [x[2], h + b], [x[1], h + b]), poly2([x[1], -b], [x[2], -b], [x[2], 0], [x[1], 0])] });
};
const tri = (): Net => {
  const s = 1.2,
    h = 1.4;
  return build({ k: 'tri', name: '三角柱', dih: (a, b) => (a < 3 && b < 3 ? 60 : 90), f: [...[0, 1, 2].map((i) => poly2([i * s, 0], [(i + 1) * s, 0], [(i + 1) * s, h], [i * s, h])), poly2([s, h], [2 * s, h], [1.5 * s, h + s * h3]), poly2([1.5 * s, -s * h3], [2 * s, 0], [s, 0])] });
};
const deg = (x: number): number => x / RAD;
const pyr = (): Net => {
  const l = 1.35;
  /* 1辺 1、側面の三角形の高さ l。側面と底面のつくる角は cos = 0.5 / l */
  return build({ k: 'pyr', name: '正四角錐', dih: () => deg(Math.acos(0.5 / l)), f: [cell(0, 0), poly2([1, 0], [1 + l, 0.5], [1, 1]), poly2([0, 1], [1, 1], [0.5, 1 + l]), poly2([0, 1], [-l, 0.5], [0, 0]), poly2([0, 0], [0.5, -l], [1, 0])] });
};
const TET = deg(Math.acos(1 / 3)),
  OCT = deg(Math.acos(-1 / 3));
/** 正三角形のます目：(i, j) の点 */
const tp = (i: number, j: number): P2 => [i + j / 2, j * h3];
const up = (i: number, j: number): P2[] => [tp(i, j), tp(i + 1, j), tp(i, j + 1)];
const dn = (i: number, j: number): P2[] => [tp(i + 1, j), tp(i + 1, j + 1), tp(i, j + 1)];
const NETS: Record<string, () => Net> = {
  ...Object.fromEntries(CUBES.map((_, i) => [`c${i + 1}`, () => cubeNet(i)])),
  box,
  tri,
  pyr,
  ta: () => build({ k: 'ta', name: '正四面体', dih: () => TET, f: [up(0, 0), up(1, 0), up(0, 1), dn(0, 0)] }),
  tb: () => build({ k: 'tb', name: '正四面体', dih: () => TET, f: [up(0, 0), dn(0, 0), up(1, 0), dn(1, 0)] }),
  oc: () => build({ k: 'oc', name: '正八面体', dih: () => OCT, f: [up(0, 1), dn(0, 1), up(1, 1), dn(1, 1), up(2, 1), dn(2, 1), up(0, 2), dn(2, 0)] }),
};
const memo = new Map<string, Net>();
export function netOf(k: string): Net {
  const o = memo.get(k);
  if (o) return o;
  const mk = NETS[k];
  if (!mk) throw new UserError('展開図を、えらびなおしてください');
  const n = mk();
  memo.set(k, n);
  return n;
}
export const CUBE_KEYS = CUBES.map((_, i) => `c${i + 1}`);
const TYPE = (i: number): string => (i < 6 ? '1・4・1' : i < 9 ? '2・3・1' : i < 10 ? '2・2・2' : '3・3');
export const CUBE_OPT: Record<string, string> = Object.fromEntries(CUBES.map((_, i) => [`c${i + 1}`, `${NUM[i]}（${TYPE(i)}型）`]));
export const NET_OPT: Record<string, string> = { ...Object.fromEntries(CUBES.map((_, i) => [`c${i + 1}`, `立方体 ${NUM[i]}（${TYPE(i)}型）`])), box: '直方体', tri: '三角柱', pyr: '正四角錐', ta: '正四面体（大きい三角形）', tb: '正四面体（平行四辺形）', oc: '正八面体' };

/* ---- 図 ---- */

const FOLD: Cam = { yaw: 24, pitch: 34 };
export interface NHi {
  /** 面の色・ふちの辺の色（番号）・点の色（番号） */
  f?: Record<number, Pen>;
  e?: Record<number, Pen>;
  v?: Record<number, Pen>;
  /** くっつく点を結ぶ線（番号の組） */
  link?: readonly (readonly [number, number, Pen])[];
  /** 点の名前・面の名前を出すか */
  pts?: boolean;
  faces?: boolean;
  more?: El[];
}
const area2 = (p: readonly P2[]): number => p.reduce((s, q, i) => s + q[0] * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * q[1], 0);
function bbox(ps: readonly P2[]): View {
  return { x0: Math.min(...ps.map((p) => p[0])), x1: Math.max(...ps.map((p) => p[0])), y0: Math.min(...ps.map((p) => p[1])), y1: Math.max(...ps.map((p) => p[1])) };
}
const H = 216;
/** 展開図を t だけ折った図。t = 0 は真上から見た平らな展開図、t = 1 は組み立てた立体 */
export function netFig(n: Net, t: number, hi: NHi = {}, alt?: string): Scene {
  const cam: Cam = { yaw: FOLD.yaw * t, pitch: lerp(90, FOLD.pitch, t) };
  const fs = n.f.map((_, i) => foldFace(n, i, t));
  const p2 = fs.map((f) => f.map((p) => view3(p, cam)));
  const flat = bbox(n.f.flat()),
    end = bbox(n.f.flatMap((_, i) => foldFace(n, i, 1).map((p) => view3(p, FOLD))));
  /* 立体は、展開図の1.6倍くらいの大きさで見せる */
  const k = Math.max((end.x1 - end.x0) * 1.25, (flat.x1 - flat.x0) * 0.62),
    cx = (end.x0 + end.x1) / 2;
  const cube: View = { x0: cx - k / 2, x1: cx + k / 2, y0: end.y0, y1: end.y1 };
  const view = mixView(flat, cube, t);
  const els: El[] = [];
  const order = fs.map((f, i) => ({ i, z: f.reduce((s, p) => s + far3(p, cam), 0) / f.length })).sort((a, b) => b.z - a.z);
  const done = t > 0.985;
  /* 折っている間は、面が見た目より外へふくらむので、少し引いて見る */
  const out = Math.sin(Math.PI * Math.min(1, Math.max(0, t))) * 0.09,
    gx = (view.x1 - view.x0) * out,
    gy = (view.y1 - view.y0) * out;
  const wide: View = { x0: view.x0 - gx, x1: view.x1 + gx, y0: view.y0 - gy, y1: view.y1 + gy };
  for (const { i } of order) {
    const pen = hi.f?.[i];
    els.push(poly(`f${i}`, p2[i], { pen: pen ?? 'a', fill: pen ? (done && area2(p2[i]) <= 1e-6 ? (Object.keys(hi.f ?? {}).length > 2 ? 0 : 0.18) : 0.36) : 0.07, ...(done ? { line: false } : { w: 1.8 }), ...(done ? {} : { pen: pen ?? 'k' }) }));
  }
  if (done) {
    /* 組み立てた形：かくれる辺は点線 */
    const see = p2.map((p) => area2(p) > 1e-6);
    const seen = new Map<string, { a: P2; b: P2; vis: boolean }>();
    fs.forEach((f, i) =>
      f.forEach((a, j) => {
        const b = f[(j + 1) % f.length],
          m = cen3([a, b]).map((x) => x.toFixed(3)).join();
        const o = seen.get(m) ?? { a: p2[i][j], b: p2[i][(j + 1) % f.length], vis: false };
        o.vis ||= see[i];
        seen.set(m, o);
      }),
    );
    [...seen.values()].sort((a, b) => Number(a.vis) - Number(b.vis)).forEach((e, j) => els.push(seg(`q${j}`, e.a, e.b, { w: e.vis ? 2.1 : 1.5, dash: !e.vis })));
  }
  const N = n.rim.length;
  const where = n.rim.map((p) => {
    const i = n.f.findIndex((f) => f.some((q) => same(q, p)));
    return view3(foldPt(n, faceAt(n, p, i), p, t), cam);
  });
  const edgeEnds = (i: number): [P2, P2] => {
    const a = n.rim[i],
      b = n.rim[(i + 1) % N],
      f = n.f.findIndex((q) => q.some((x, j) => same(x, a) && same(q[(j + 1) % q.length], b)));
    return [view3(foldPt(n, f, a, t), cam), view3(foldPt(n, f, b, t), cam)];
  };
  for (const [i, pen] of Object.entries(hi.e ?? {})) els.push(seg(`h${i}`, ...edgeEnds(Number(i)), { pen, w: 4.2 }));
  (hi.link ?? []).forEach(([a, b, pen], i) => {
    if (t > 0.02) return;
    els.push(seg(`k${i}`, where[a], where[b], { pen, dash: true, w: 2, ends: '<>' }));
  });
  for (const [i, pen] of Object.entries(hi.v ?? {})) els.push(dotp(`d${i}`, where[Number(i)], { pen, r: 5 }));
  if (hi.faces && n.labels)
    [...n.labels].forEach((c, i) => {
      if (done && area2(p2[i]) <= 1e-6 && (!hi.f?.[i] || Object.keys(hi.f).length > 2)) return;
      /* 折っている間に、ほかの面の名前とぶつかるものは、手前のほうだけ書く */
      const m = cenP(p2[i]);
      if (t > 0.02 && els.some((e) => e.k === 'txt' && Math.hypot(e.p[0] - m[0], e.p[1] - m[1]) < (view.x1 - view.x0) * 0.09)) return;
      els.push(txt(`n${i}`, cenP(p2[i]), c, { size: 17, pen: hi.f?.[i] ?? 'k', bold: true, ...(done && area2(p2[i]) <= 1e-6 ? { o: 0.75 } : {}) }));
    });
  if (hi.pts) {
    if (t < 0.02) {
      const ls = n.f.flatMap((f) => f.map((p, j) => [p, f[(j + 1) % f.length]] as const));
      const K = Math.min(290 / (flat.x1 - flat.x0), (H - 52) / (flat.y1 - flat.y0)),
        g = cenP(n.rim);
      n.rim.forEach((p, i) => els.push(vtxFree(`v${i}`, p, n.names[i], ls, K, { size: 14, d: 12, from: g, ...(hi.v?.[i] ? { pen: hi.v[i], bold: true } : {}) })));
    } else if (hi.v) {
      /* 折っている間は、点の印だけ（名前は動いてぶつかるので書かない）。組み立てたら、重なった点の名前を1つにまとめて書く */
      const ks = Object.keys(hi.v).map(Number);
      if (done) {
        const gs = new Map<number, number[]>();
        for (const i of ks) gs.set(n.cls[i], [...(gs.get(n.cls[i]) ?? []), i]);
        const c = cenP([[cube.x0, cube.y0], [cube.x1, cube.y1]]);
        for (const l of gs.values()) {
          const p = where[l[0]],
            dx = p[0] - c[0],
            dy = p[1] - c[1],
            L = Math.hypot(dx, dy) || 1;
          els.push(txt(`v${l[0]}`, p, l.map((i) => n.names[i]).join('・'), { size: 16, bold: true, pen: hi.v[l[0]], dx: (dx / L) * (12 + l.length * 5), dy: (-dy / L) * 17, box: true }));
        }
      }
    }
  }
  els.push(...(hi.more ?? []));
  return { view: wide, h: H, pad: done && hi.pts ? [30, 44, 32, 44] : [22, 26, 22, 26], els, alt: alt ?? (t < 0.02 ? `${n.name}の展開図` : done ? `展開図を組み立てた${n.name}` : `${n.name}の展開図を折っている図`) };
}
/** その点がのっている面（ふちの辺のもとの面をえらぶ） */
const faceAt = (_n: Net, _p: P2, i: number): number => i;
/** 折っていく動き */
export const foldShot = (n: Net, hi: NHi, alt: string, ms: number = 3000): { fig: Scene; tween: (t: number) => Scene; ms: number } => ({ fig: netFig(n, 1, hi, alt), tween: (t) => netFig(n, t, hi, alt), ms });

/* ---- ファスナーのように、ふちをとじる順 ---- */

/** ふちの辺の組 (i, j)。間にはさまれた組を先にとじる。span は間の辺の数、tip は、はさまれた点（すぐとなりのとき） */
export interface Zip {
  i: number;
  j: number;
  span: number;
}
export function zipsFor(n: Net, want: (z: Zip) => boolean): Zip[] {
  const N = n.rim.length,
    out = new Map<string, Zip>();
  const mk = (a: number): Zip => {
    const b = n.mate[a],
      s = (b - a - 1 + N) % N;
    return s <= N - 2 - s ? { i: a, j: b, span: s } : { i: b, j: a, span: N - 2 - s };
  };
  const add = (z: Zip): void => {
    const k = `${Math.min(z.i, z.j)}-${Math.max(z.i, z.j)}`;
    if (out.has(k)) return;
    for (let d = 1; d <= z.span; d++) add(mk((z.i + d) % N));
    out.set(k, z);
  };
  const seen = new Set<string>();
  const all: Zip[] = [];
  for (let a = 0; a < N; a++) {
    const z = mk(a),
      k = `${Math.min(z.i, z.j)}-${Math.max(z.i, z.j)}`;
    if (!seen.has(k)) seen.add(k), all.push(z);
  }
  all.sort((x, y) => x.span - y.span);
  for (const z of all) if (want(z)) add(z);
  return [...out.values()];
}
/** 辺の名前（アルファベット順） */
export const rimE = (n: Net, i: number): string => [n.names[i], n.names[(i + 1) % n.rim.length]].sort().join('');
/** 点 x と重なる点をぜんぶ見つけるのに、とじる辺の組（いちばん手間のかかる組は使わない） */
export function zipsPoint(n: Net, x: number): Zip[] {
  const N = n.rim.length,
    c = n.cls[x];
  const touch = (z: Zip): boolean => [z.i, (z.i + 1) % N].some((v) => n.cls[v] === c);
  const members = n.cls.filter((v) => v === c).length;
  let best = zipsFor(n, touch);
  /* 点が m 個なら、m−1 組でつながる。1組ずつぬいてみて、つながったままで、手が少ないものをえらぶ */
  const own = best.filter(touch);
  for (const skip of own) {
    const use = own.filter((z) => z !== skip);
    const join = new Map<number, number>();
    const root = (v: number): number => (join.has(v) ? root(join.get(v)!) : v);
    for (const z of use) for (const [a, b] of [[z.i, (z.j + 1) % N], [(z.i + 1) % N, z.j]] as const) if (root(a) !== root(b)) join.set(root(a), root(b));
    const g = new Set(n.cls.flatMap((v, i) => (v === c ? [root(i)] : [])));
    if (g.size > 1 || members === 1) continue;
    const l = zipsFor(n, (z) => use.some((u) => (u.i === z.i && u.j === z.j) || (u.i === z.j && u.j === z.i)));
    if (l.length < best.length) best = l;
  }
  return best;
}

/* ---- 立方体になるか ---- */

/** 折ったとき、同じ場所に来る面の組（立方体にならない形をさがす） */
export function clash(cells: readonly P2[]): [number, number] | null {
  const d: NetD = { k: 'x', name: '', f: cellsToFaces(cells), dih: () => 90 };
  const T = tree(d);
  const c = d.f.map((_, i) => cen3(foldFace({ ...d, ...T }, i, 1)));
  for (let i = 0; i < c.length; i++) for (let j = i + 1; j < c.length; j++) if (near3(c[i], c[j])) return [i, j];
  return null;
}
/** 折った立方体で、向かい合う面 */
export function opposite(n: Net, i: number): number {
  const nm = n.f.map((_, k) => {
    const f = foldFace(n, k, 1);
    return cross3(sub3(f[1], f[0]), sub3(f[2], f[0]));
  });
  return nm.findIndex((v) => dot3(v, nm[i]) < -0.99 * norm3(v) * norm3(nm[i]));
}
export interface Roll {
  /** ころがす面 */
  move: number;
  /** 1回ずつの [前, 後, まわる中心, 向き（+1 は反時計まわり）] */
  path: [P2, P2, P2, 1 | -1][];
  at: P2;
}
/** 面を、へこんだ角のまわりに 90° ずつころがして、面 b とまっすぐ1つおきにならべる道すじ。
 * へこんだ角の両がわの辺は、組み立てるとくっつく。だから、そこへ回してはりなおしても、同じ立体になる */
export function rollTo(cells: readonly P2[], a: number, b: number): Roll | null {
  const go = (m: number, o: number): Roll | null => {
    /* ころがす面をはずしたとき、相手の面とつながったままの所だけを使う */
    const goal = cells[o],
      rest = cells.filter((_, i) => i !== m),
      con = [goal];
    for (let i = 0; i < con.length; i++) for (const r of rest) if (!con.includes(r) && Math.abs(r[0] - con[i][0]) + Math.abs(r[1] - con[i][1]) === 1) con.push(r);
    const has = (p: P2): boolean => con.some((q) => same(p, q)),
      full = (p: P2): boolean => rest.some((q) => same(p, q));
    const good = (p: P2): boolean => {
      const d: P2 = [goal[0] - p[0], goal[1] - p[1]];
      return Math.abs(d[0]) + Math.abs(d[1]) === 2 && d[0] * d[1] === 0 && has([p[0] + d[0] / 2, p[1] + d[1] / 2]);
    };
    const q: { p: P2; path: Roll['path'] }[] = [{ p: cells[m], path: [] }];
    const seen = new Set([String(cells[m])]);
    while (q.length) {
      const c = q.shift()!;
      if (good(c.p)) return { move: m, path: c.path, at: c.p };
      for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]] as const)
        for (const s of [1, -1]) {
          /* (ex, ey)：いまくっついている面のほう。(dx, dy)：動くほう */
          const ex = dy * s,
            ey = dx * s;
          const to: P2 = [c.p[0] + dx, c.p[1] + dy];
          if (seen.has(String(to)) || full(to) || !has([c.p[0] + ex, c.p[1] + ey]) || !has([to[0] + ex, to[1] + ey])) continue;
          seen.add(String(to));
          const piv: P2 = [c.p[0] + 0.5 + (dx + ex) / 2, c.p[1] + 0.5 + (dy + ey) / 2];
          /* 中心から見た、前と後の向きの外積で、回る向きがきまる */
          const v0: P2 = [c.p[0] + 0.5 - piv[0], c.p[1] + 0.5 - piv[1]],
            v1: P2 = [to[0] + 0.5 - piv[0], to[1] + 0.5 - piv[1]];
          q.push({ p: to, path: [...c.path, [c.p, to, piv, v0[0] * v1[1] - v0[1] * v1[0] > 0 ? 1 : -1]] });
        }
    }
    return null;
  };
  const x = go(a, b),
    y = go(b, a);
  return x && (!y || x.path.length <= y.path.length) ? x : y;
}
