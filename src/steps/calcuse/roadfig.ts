/* 道の図。まわりの道を切って、まっすぐならべると、はば a・長さ ℓ の長方形になる。
 * 道を小さな片（台形・おうぎの帯）に分けておき、1つずつ、形を変えずに動かす。
 * 台形やおうぎの片は、交互に上下を逆にすると、すき間なくならぶ。
 * どの片にも「まん中を通る線」を書いておくので、つなぐと ℓ がそのまま長方形の長さになるのが見える。 */
import { at, paper, PW } from '../../figure/chart.ts';
import { circ, curve, poly as polyEl, seg, txt, type El, type P2, type Scene } from '../../figure/scene.ts';
import type { FigStep } from './core.ts';

/** w・h は、内がわの たて よこ（円は半径 r、トラックは直線 w と半径 r）。x は中心角（度） */
export type Road = { t: 'rect'; w: number; h: number } | { t: 'circle'; r: number } | { t: 'track'; w: number; r: number } | { t: 'fan'; r: number; x: number };
export interface RoadLab {
  /** 内がわの長さ（よこ・半径）と、もう1つ（たて・直線） */
  in?: string;
  in2?: string;
  a?: string;
  /** 外がわの長さ */
  out?: string;
  out2?: string;
  /** まん中の線の長さ */
  mid?: string;
  mid2?: string;
  /** ならべたときの、長さ */
  len?: string;
  /** 内がわの名前（池・土地） */
  name?: string;
}
interface Bit {
  /** 片の形（まん中が原点、外がわが上） */
  p: [number, number][];
  /** まん中の線 */
  m: [number, number][];
  /** まん中の線の長さ */
  l: number;
  x: number;
  y: number;
  a: number;
  flip: boolean;
}

const rot = (x: number, y: number, a: number): [number, number] => {
  const r = (a * Math.PI) / 180;
  return [x * Math.cos(r) - y * Math.sin(r), x * Math.sin(r) + y * Math.cos(r)];
};
const rad = (d: number): number => (d * Math.PI) / 180;

/** 片に分ける（px。まん中が原点） */
function bits(g: Road, A: number): Bit[] {
  const out: Bit[] = [];
  /* 四角いまわりの、かどを斜めに切った台形。half は、上の辺を右半分・左半分に分けたもの */
  const trap = (L: number, x: number, y: number, a: number, half?: 'r' | 'l'): void => {
    const f = out.length % 2 === 1;
    if (!half) {
      out.push({ p: [[-L / 2 - A, -A / 2], [L / 2 + A, -A / 2], [L / 2, A / 2], [-L / 2, A / 2]], m: [[-(L + A) / 2, 0], [(L + A) / 2, 0]], l: L + A, x, y, a, flip: f });
      return;
    }
    const l = (L + A) / 2,
      s = half === 'r' ? 1 : -1;
    const p: [number, number][] = [[-l / 2, -A / 2], [l / 2 + A / 2, -A / 2], [l / 2 - A / 2, A / 2], [-l / 2, A / 2]];
    out.push({ p: p.map(([u, v]) => [u * s, v]), m: [[-l / 2, 0], [l / 2, 0]], l, x: x + (s * l) / 2, y, a, flip: f });
  };
  const wedge = (cx: number, cy: number, r: number, from: number, to: number, n: number): void => {
    const rm = r + A / 2,
      b = rad((to - from) / n) / 2;
    for (let i = 0; i < n; i++) {
      const phi = from + ((to - from) * (i + 0.5)) / n;
      const ks = [-1, -0.5, 0, 0.5, 1];
      const arcOf = (R: number): [number, number][] => ks.map((k) => [R * Math.sin(b * k), rm - R * Math.cos(b * k)]);
      out.push({ p: [...arcOf(r + A), ...arcOf(r).reverse()], m: arcOf(rm), l: 2 * b * rm, x: cx + rm * Math.sin(rad(phi)), y: cy - rm * Math.cos(rad(phi)), a: phi, flip: i % 2 === 1 });
    }
  };
  if (g.t === 'rect') {
    trap(g.w, 0, -g.h / 2 - A / 2, 0, 'r');
    trap(g.h, g.w / 2 + A / 2, 0, 90);
    trap(g.w, 0, g.h / 2 + A / 2, 180);
    trap(g.h, -g.w / 2 - A / 2, 0, 270);
    trap(g.w, 0, -g.h / 2 - A / 2, 360, 'l');
  } else if (g.t === 'circle') wedge(0, 0, g.r, 0, 360, 18);
  else if (g.t === 'fan') wedge(0, 0, g.r, -g.x / 2, g.x / 2, Math.max(4, 2 * Math.round(g.x / 40)));
  else {
    const y = g.r + A / 2,
      h = g.w / 2;
    const bar = (l: number, x: number, yy: number, a: number): void => void out.push({ p: [[-l / 2, -A / 2], [l / 2, -A / 2], [l / 2, A / 2], [-l / 2, A / 2]], m: [[-l / 2, 0], [l / 2, 0]], l, x, y: yy, a, flip: false });
    bar(h, h / 2, -y, 0);
    wedge(h, 0, g.r, 0, 180, 10);
    bar(g.w, 0, y, 180);
    wedge(-h, 0, g.r, 180, 360, 10);
    bar(h, -h / 2, -y, 360);
  }
  return out;
}

const T0 = 24;
/** はば（px）と、図の倍率を決める。はばが細すぎる・太すぎるときは、形だけにする */
function fit(g: Road, a: number): { g: Road; A: number } {
  const W = 200,
    H = 150;
  const size = (q: Road, A: number): [number, number] => {
    if (q.t === 'rect') return [q.w + 2 * A, q.h + 2 * A];
    if (q.t === 'circle') return [2 * (q.r + A), 2 * (q.r + A)];
    if (q.t === 'track') return [q.w + 2 * (q.r + A), 2 * (q.r + A)];
    const R = q.r + A,
      s = q.x >= 180 ? 1 : Math.sin(rad(q.x / 2));
    return [2 * R * s, R + Math.max(0, -Math.cos(rad(q.x / 2)) * R)];
  };
  /* 内がわと道の比を、見やすい範囲にそろえる */
  const big = g.t === 'rect' ? Math.max(g.w, g.h) : g.r;
  const lo = g.t === 'rect' ? 0.26 : 0.38,
    hi = g.t === 'rect' ? 0.36 : 0.55;
  const aa = big * Math.min(hi, Math.max(lo, a / big));
  let q = g;
  if (g.t === 'rect') q = { t: 'rect', w: Math.max(g.w, big * 0.45), h: Math.max(g.h, big * 0.45) };
  if (g.t === 'track') q = { t: 'track', r: g.r, w: Math.min(g.r * 1.7, Math.max(g.r * 1.2, g.w)) };
  const [w, h] = size(q, aa);
  const u = Math.min(W / w, H / h);
  const A = aa * u;
  if (q.t === 'rect') return { g: { t: 'rect', w: q.w * u, h: q.h * u }, A };
  if (q.t === 'circle') return { g: { t: 'circle', r: q.r * u }, A };
  if (q.t === 'track') return { g: { t: 'track', w: q.w * u, r: q.r * u }, A };
  return { g: { t: 'fan', r: q.r * u, x: q.x }, A };
}

export type RoadSt = 'base' | 'out' | 'mid' | 'strip';
export function roadFig(road: Road, a: number, st: RoadSt, L: RoadLab, alt: string): FigStep {
  const { g, A } = fit(road, a);
  const bs = bits(g, A);
  /* まん中の位置 */
  const hh = g.t === 'rect' ? g.h / 2 + A : g.t === 'fan' ? g.r + A : g.r + A;
  const CX = PW / 2 + (g.t === 'rect' && L.in2 ? 4 : 0),
    CY = T0 + hh;
  const bottom = g.t === 'fan' ? CY + Math.max(14, -Math.cos(rad(g.x / 2)) * (g.r + A) + 8) : CY + hh;
  const V = (x: number, y: number): P2 => at(CX + x, CY + y);
  /* ならべた帯 */
  const ell = bs.reduce((s, b) => s + b.l, 0),
    k = Math.min(1, (PW - 44) / ell);
  const sx = (PW - ell * k) / 2 + 8,
    sy = bottom + 44;
  let run = 0;
  const goal = bs.map((b) => {
    const c = sx + (run + b.l / 2) * k;
    run += b.l;
    /* いちばん近い向きへまわす */
    let r = b.flip ? 180 : 0;
    while (r - b.a > 180) r -= 360;
    while (b.a - r > 180) r += 360;
    return { x: c, y: sy, a: r };
  });
  const H = st === 'strip' ? sy + (A * k) / 2 + 12 : bottom + (st === 'base' ? 12 : 30);
  const lerp = (p: number, q: number, t: number): number => p + (q - p) * t;
  const scene = (t: number, end: boolean): Scene => {
    const els: (El | null)[] = [];
    const strip = st === 'strip';
    /* 内がわ */
    const inner = (id: string, r: number, o: object): El[] => {
      if (g.t === 'rect') return [polyEl(id, [V(-g.w / 2 - r, -g.h / 2 - r), V(g.w / 2 + r, -g.h / 2 - r), V(g.w / 2 + r, g.h / 2 + r), V(-g.w / 2 - r, g.h / 2 + r)], o)];
      if (g.t === 'circle') return [circ(id, V(0, 0), g.r + r, o)];
      if (g.t === 'track') {
        const R = g.r + r,
          pts: P2[] = [];
        for (let i = 0; i <= 18; i++) pts.push(V(g.w / 2 + R * Math.sin(rad(i * 10)), -R * Math.cos(rad(i * 10))));
        for (let i = 0; i <= 18; i++) pts.push(V(-g.w / 2 - R * Math.sin(rad(i * 10)), R * Math.cos(rad(i * 10))));
        return [polyEl(id, pts, o)];
      }
      const R = g.r + r,
        pts: P2[] = [];
      for (let i = 0; i <= 24; i++) pts.push(V(R * Math.sin(rad(-g.x / 2 + (g.x * i) / 24)), -R * Math.cos(rad(-g.x / 2 + (g.x * i) / 24))));
      return [polyEl(id, [V(0, 0), ...pts], o)];
    };
    els.push(...inner('in', 0, strip ? { pen: 'g', dash: true, o: 0.6 } : { pen: 'b', fill: 0.12 }));
    if (strip) els.push(...inner('ou', A, { pen: 'g', dash: true, o: 0.6 }));
    bs.forEach((b, i) => {
      const q = strip ? { x: lerp(CX + b.x, goal[i].x, t), y: lerp(CY + b.y, goal[i].y, t), a: lerp(b.a, goal[i].a, t), k: lerp(1, k, t) } : { x: CX + b.x, y: CY + b.y, a: b.a, k: 1 };
      const P = ([u, v]: [number, number]): P2 => {
        const [x, y] = rot(u * q.k, v * q.k, q.a);
        return at(q.x + x, q.y + y);
      };
      els.push(polyEl(`r${i}`, b.p.map(P), { pen: strip ? (i % 2 ? 'd' : 'c') : 'c', fill: 0.26, w: strip ? 1 : 0, enter: 'fade' }));
      if (st === 'mid' || strip) els.push(curve(`m${i}`, b.m.map(P), { open: true, pen: 'e', w: 2.4, enter: 'fade' }));
    });
    if (!strip) els.push(...inner('ou', A, { pen: 'k', w: 1.6 }));
    if (!strip || end) label(els, strip);
    return paper(els, H, alt);
  };
  /* 長さの文字 */
  function label(els: (El | null)[], strip: boolean): void {
    const bar = (id: string, p: P2, q: P2, v: string | undefined, pen: 'a' | 'b' | 'c' | 'e' | 'k', o: { at?: P2; anchor?: 'l' | 'r' } = {}): void => {
      if (!v) return;
      els.push(seg(id, p, q, { pen, w: 1.8, ends: '<>' }));
      els.push(txt(`${id}t`, o.at ?? at((p[0] + q[0]) / 2, -(p[1] + q[1]) / 2), v, { size: 15, bold: true, pen, box: true, anchor: o.anchor }));
    };
    if (strip) {
      const x0 = sx,
        x1 = sx + ell * k,
        h = (A * k) / 2;
      els.push(txt('lt', at((x0 + x1) / 2, sy - h - 13), L.len ?? 'ℓ', { size: 16, bold: true, pen: 'e' }), txt('la', at(x0 - 7, sy), L.a ?? 'a', { size: 15, bold: true, pen: 'c', anchor: 'r' }));
      els.push(txt('nm', V(0, g.t === 'fan' ? -g.r * 0.55 : 0), '"切って、ならべる"', { size: 12.5, pen: 'g', box: true }));
      return;
    }
    const yb = bottom + 14;
    if (g.t === 'rect') {
      const X = g.w / 2,
        Y = g.h / 2;
      if (st === 'base') {
        bar('di', V(-X, Y - 16), V(X, Y - 16), L.in, 'b');
        if (L.in2) bar('dj', V(-X + 14, -Y), V(-X + 14, Y - 26), L.in2, 'b');
        if (L.name) els.push(txt('nm', V(L.in2 ? 12 : 0, -Y / 2 + 2), `"${L.name}"`, { size: 13, pen: 'b' }));
      }
      if (st === 'out') {
        bar('do', at(CX - X - A, yb), at(CX + X + A, yb), L.out, 'a');
        bar('di', V(-X, Y - 14), V(X, Y - 14), L.in, 'b');
        if (L.out2) bar('dp', at(CX - X - A - 12, CY - Y - A), at(CX - X - A - 12, CY + Y + A), L.out2, 'a', { at: at(CX - X - A - 16, CY), anchor: 'r' });
        if (L.in2) bar('dj', V(-X + 14, -Y), V(-X + 14, Y - 26), L.in2, 'b');
      }
      if (st === 'mid') {
        bar('dm', at(CX - X - A / 2, yb), at(CX + X + A / 2, yb), L.mid, 'e');
        if (L.mid2) bar('dn', at(CX - X - A - 12, CY - Y - A / 2), at(CX - X - A - 12, CY + Y + A / 2), L.mid2, 'e', { at: at(CX - X - A - 16, CY), anchor: 'r' });
        els.push(txt('nm', V(0, 0), 'ℓ', { size: 18, bold: true, pen: 'e' }));
      }
      /* はばは、右の道に */
      if (L.a) bar('da', V(X, -Y / 2), V(X + A, -Y / 2), L.a, 'k', { at: at(CX + X + A + 8, CY - Y / 2), anchor: 'l' });
      return;
    }
    /* まるい形：中心から線をひく */
    const ox = g.t === 'track' ? g.w / 2 : 0;
    const r = g.r;
    const dir = g.t === 'fan' ? 0 : 90;
    const ray = (R: number, d: number): P2 => V(ox + R * Math.sin(rad(d)), -R * Math.cos(rad(d)));
    els.push(circ('ctr', V(ox, 0), 2.4, { pen: 'k', fill: 1 }));
    if (g.t === 'track') {
      els.push(seg('sp', V(ox, -g.r), V(ox, g.r), { pen: 'g', dash: true, w: 1 }), seg('sq', V(-ox, -g.r), V(-ox, g.r), { pen: 'g', dash: true, w: 1 }));
      bar('dj', V(-ox, g.r - 14), V(ox, g.r - 14), L.in2, 'b');
    }
    const R = st === 'out' ? r + A : st === 'mid' ? r + A / 2 : r;
    const v = st === 'out' ? L.out : st === 'mid' ? L.mid : L.in;
    const pen = st === 'out' ? 'a' : st === 'mid' ? 'e' : 'b';
    if (g.t === 'fan') {
      const wide = 2 * r * Math.sin(rad(Math.min(90, g.x / 2)));
      bar('dr', V(0, 0), ray(R, dir), v, pen, { at: V(0, -r * (wide < 90 ? 0.72 : 0.5)) });
      els.push(txt('ang', V(0, 0 + (g.x > 200 ? -18 : 10)), `${road.t === 'fan' ? road.x : ''}°`, { size: 13, pen: 'k' }));
      /* はばは、右のはしの切り口に */
      const e = g.x / 2;
      const p = ray(r, e),
        q = ray(r + A, e);
      const nx = Math.cos(rad(e)) * 13,
        ny = Math.sin(rad(e)) * 13;
      if (L.a) els.push(seg('da', p, q, { pen: 'k', w: 2.6 }), txt('dat', at((p[0] + q[0]) / 2 + nx, -(p[1] + q[1]) / 2 + ny), L.a, { size: 15, bold: true }));
      return;
    }
    bar('dr', V(ox, 0), ray(R, dir), v, pen, { at: g.t === 'track' ? at(CX + ox + R / 2, CY) : V(R / 2, 0) });
    if (st === 'mid') els.push(txt('nm', V(g.t === 'track' ? -ox / 2 : -r / 2, g.t === 'track' ? -g.r / 2 : 0), 'ℓ', { size: 18, bold: true, pen: 'e' }));
    else if (st === 'base' && L.name) els.push(txt('nm', V(g.t === 'track' ? -ox / 2 : 0, -r / 2), `"${L.name}"`, { size: 13, pen: 'b' }));
    if (L.a) {
      const e = 45;
      const p = ray(r, e),
        q = ray(r + A, e);
      els.push(seg('da', p, q, { pen: 'k', w: 2.2, ends: A > 24 ? '<>' : undefined }), txt('dat', at(q[0] + 11, -q[1] - 9), L.a, { size: 15, bold: true }));
    }
  }
  return st === 'strip' ? { fig: scene(1, true), tween: (t) => scene(t, t >= 1), ms: 2200 } : { fig: scene(0, true) };
}
