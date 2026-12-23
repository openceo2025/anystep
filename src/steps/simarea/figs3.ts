/* 立体の図：ならべた相似な立体、底面に平行な平面で切った円錐・角錐、円錐の容器の水。座標は px（figs.ts と同じ）。 */
import { RAD, bounds, type P2 } from '../../figure/geom.ts';
import { arc, circ, poly, seg, txt, type El, type Pen, type Scene } from '../../figure/scene.ts';
import { ballEls, coneEls, cylEls, prism, pyramid, rect, regular, solidEls, view3, type P3, type Solid } from '../../figure/solid.ts';
import { W, canTile, frame, legend, parts, shown, tag, under, type Leg, type PairO } from './figs.ts';

const SP = Math.sin(20 * RAD),
  CP = Math.cos(20 * RAD);

/** 図の部品を、よこ dx・たて dy だけずらす */
export function shift(els: readonly El[], dx: number, dy: number): El[] {
  const m = (p: P2): P2 => [p[0] + dx, p[1] + dy];
  return els.map((e): El => {
    if (e.k === 'seg' || e.k === 'dim') return { ...e, a: m(e.a), b: m(e.b) };
    if (e.k === 'poly') return { ...e, p: e.p.map(m) };
    if (e.k === 'circ' || e.k === 'arc' || e.k === 'ang') return { ...e, c: m(e.c) };
    if (e.k === 'dot' || e.k === 'txt') return { ...e, p: m(e.p) };
    return e;
  });
}

/* ---- 立方体（小さい立方体に分ける線つき） ---- */
/** 1辺 s px の立方体。n こずつに分ける。lit は、色をぬる小さい立方体の数（'one' 1個、'row' 1列、'layer' 1だん、'all' 全部） */
export function cubeEls(id: string, s: number, n: number, pen: Pen, lit?: 'one' | 'row' | 'layer', hot?: boolean): El[] {
  const c = prism(rect(s, s), s),
    u = s / n,
    v = (x: number, y: number, z: number): P2 => view3([x * u, y * u, z * u]);
  const out: El[] = solidEls(id, c, { pen: 'k', noHidden: n > 1, faces: Object.fromEntries(c.f.map((_, i) => [i, { pen, fill: i === 1 || i === 2 || i === 5 ? 0.17 : 0 }])) });
  /* 見えるのは、上（z=n）・手前（y=0）・左（x=0）の面 */
  const face = (k: string, a: P2, b: P2, c2: P2, d: P2, o: number): El => poly(`${id}${k}`, [a, b, c2, d], { pen: 'e', fill: o, line: false, enter: 'fade' });
  if (lit) {
    const X = lit === 'one' ? 1 : n,
      Y = lit === 'layer' ? n : 1;
    out.push(face('u1', v(0, 0, 0), v(X, 0, 0), v(X, 0, 1), v(0, 0, 1), 0.42));
    out.push(face('u2', v(0, 0, 0), v(0, Y, 0), v(0, Y, 1), v(0, 0, 1), 0.42));
    if (n === 1) out.push(face('u3', v(0, 0, 1), v(1, 0, 1), v(1, 1, 1), v(0, 1, 1), 0.42));
  }
  for (let k = 1; k < n; k++) {
    const g = (nm: string, a: P2, b: P2): El => seg(`${id}g${nm}${k}`, a, b, { w: 1.1, pen: 'g', o: 0.8 });
    out.push(g('a', v(k, 0, 0), v(k, 0, n)), g('b', v(0, 0, k), v(n, 0, k)), g('c', v(0, k, 0), v(0, k, n)), g('d', v(0, 0, k), v(0, n, k)), g('e', v(k, 0, n), v(k, n, n)), g('f', v(0, k, n), v(n, k, n)));
  }
  return hot ? out.map((e) => (e.k === 'seg' && e.id.includes('-e') ? { ...e, hot: true } : e)) : out;
}

export type Body = 'cube' | 'ball' | 'cyl' | 'cone' | 'pyr';
export const BODY: Record<Body, string> = { cube: '立方体', ball: '球', cyl: '円柱', cone: '円錐', pyr: '正四角錐' };
/** 立体の図と、その大きさ（左はし・右はし・下・上） */
export function body(id: string, k: Body, s: number, pen: Pen, o: { tile?: number; hot?: boolean; lit?: 'one' | 'row' | 'layer'; tall?: number } = {}): { els: El[]; x0: number; x1: number; y0: number; y1: number } {
  const look = { side: { pen, fill: 0.2 }, w: 2 };
  if (k === 'cube') {
    const els = cubeEls(id, s, o.tile ?? 1, pen, o.lit, o.hot),
      b = bounds(prism(rect(s, s), s).v.map((p) => view3(p)));
    return { els, ...b };
  }
  const r = s / 2;
  if (k === 'ball') return { els: ballEls(id, r, look), x0: -r, x1: r, y0: -r, y1: r };
  if (k === 'cyl') {
    const h = r * (o.tall ?? 2.3);
    return { els: cylEls(id, r, h, { ...look, top: { pen, fill: 0.12 } }), x0: -r, x1: r, y0: -r * SP, y1: h * CP + r * SP };
  }
  if (k === 'cone') {
    const h = r * (o.tall ?? 2.5);
    return { els: coneEls(id, r, h, look), x0: -r, x1: r, y0: -r * SP, y1: h * CP };
  }
  const q = regular(4, r * 1.2),
    P = pyramid(q, [0, 0, r * 2.4]);
  return { els: solidEls(id, P, { faces: Object.fromEntries([1, 2, 3, 4].map((i) => [i, { pen, fill: 0.12 }])) }), ...bounds(P.v.map((p) => view3(p))) };
}

export interface Pair3 extends Omit<PairO, 'shape' | 'glow' | 'one'> {
  shape: Body;
  lit?: 'one' | 'row' | 'layer';
  /** 表面を目立たせる */
  skin?: boolean;
  /** 高さ ÷ 半径（相似でない立体をかくとき。1つずつ） */
  tall?: readonly [number, number];
}
export const canTile3 = (a: number, b: number): boolean => Math.max(a, b) <= 5 && canTile(a, b);
export function pair3(o: Pair3): Scene {
  const [ka, kb] = shown(o.a, o.b, o.shape === 'cone' || o.shape === 'pyr' ? 2.6 : 3.4),
    tile = !!o.tile && o.shape === 'cube' && canTile3(o.a, o.b);
  const probe = [ka, kb].map((k, i) => body('x', o.shape, k * 100, 'a', { tall: o.tall?.[i] }));
  const wx = probe.map((p) => (p.x1 - p.x0) / 100),
    hy = probe.map((p) => (p.y1 - p.y0) / 100);
  const s = Math.min(272 / (wx[0] + wx[1]), 126 / Math.max(...hy));
  const w = wx.map((x) => x * s),
    gap = Math.min(66, (W - w[0] - w[1]) / 3),
    x0 = (W - w[0] - w[1] - gap) / 2,
    X = [x0, x0 + w[0] + gap],
    [dl, dv, base] = under(o.side, o.val),
    topH = o.top ? (o.top.includes('[') ? 60 : 44) : 22,
    H = base + Math.max(...hy) * s + topH;
  const nm = o.names ?? ['P', 'Q'],
    pens: Pen[] = ['a', 'b'];
  const els: El[] = [];
  [0, 1].forEach((i) => {
    const id = i ? 'q' : 'p',
      b = body(id, o.shape, [ka, kb][i] * s, pens[i], { tile: tile ? [o.a, o.b][i] : 1, lit: o.lit, hot: o.hot === i || o.hot === 2, tall: o.tall?.[i] });
    let g = shift(b.els, X[i] - b.x0, base - b.y0);
    if (o.skin) g = g.map((e) => (e.k === 'poly' && e.fill && !e.id.includes('u') ? { ...e, fill: 0.42 } : e.k === 'circ' && e.fill ? { ...e, fill: 0.42 } : e));
    if (o.hot === i || o.hot === 2) g = g.map((e) => (e.k === 'circ' && e.line !== false ? { ...e, hot: true } : e));
    els.push(...g);
    const cx = X[i] + w[i] / 2,
      cy = base + (hy[i] * s) / 2;
    if (o.side?.[i]) els.push(txt(`${id}l`, [cx, base - dl], o.side[i]!, { pen: 'c', size: 15, bold: true }));
    if (o.val?.[i]) els.push(txt(`${id}v`, [cx, base - dv], o.val[i]!, { pen: pens[i], size: 15, bold: true }));
    if (o.tags?.[i] !== undefined) els.push(...tag(`${id}t`, o.shape === 'cone' || o.shape === 'pyr' ? [cx, base + hy[i] * s * 0.36] : [cx, cy], o.tags[i]!, { pen: pens[i] }));
    els.push(txt(`${id}n`, [cx, base + hy[i] * s + 11], nm[i], { size: 16, pen: pens[i], bold: true }));
  });
  if (o.top) els.push(txt('top', [W / 2, H - (topH > 50 ? 19 : 11)], o.top, { pen: 'e', size: 15, bold: true }));
  return frame(els, H, o.alt ?? `${o.tall ? '' : '相似な'}2つの${BODY[o.shape]} ${nm.join(' と ').replace(/"/g, '')}`);
}

/** 大きい立体1つと、小さい立体 b³ 個を、本当の大きさの割合でならべた図（b は 2〜4） */
export function manyFig(k: Body, b: number, top: string): Scene {
  const big = b === 2 ? 90 : b === 3 ? 84 : 88,
    u = big / b,
    cols = b === 2 ? 4 : b === 3 ? 6 : 8,
    rows = Math.ceil(b ** 3 / cols),
    B = body('big', k, big, 'b', { tile: k === 'cube' ? b : 1 }),
    s = body('x', k, u, 'a'),
    cw = Math.min(s.x1 - s.x0 + 3, (W - 138) / cols),
    ch = s.y1 - s.y0 + 3,
    bh = B.y1 - B.y0,
    H = Math.max(rows * ch, bh) + 34,
    mid = (H - 30) / 2 + 2;
  const els: El[] = [...shift(B.els, 6 - B.x0, mid - bh / 2 - B.y0), txt('eq', [118, mid], '=', { size: 20, bold: true })];
  for (let i = 0; i < b ** 3; i++) els.push(...shift(body(`m${i}`, k, u, 'a').els, 134 - s.x0 + (i % cols) * cw, mid + (rows * ch) / 2 - (Math.floor(i / cols) + 1) * ch + 1.5 - s.y0));
  els.push(txt('top', [W / 2, H - 13], top, { pen: 'e', size: 15, bold: true }));
  return frame(els, H, `大きい${BODY[k]}1つと、小さい${BODY[k]}${b ** 3}個をならべた図`);
}

/* ---- 底面に平行な平面で切った立体 ---- */
export type Tip = 'cone' | 'tri' | 'quad';
export const TIP: Record<Tip, string> = { cone: '円錐', tri: '三角錐', quad: '四角錐' };
export interface CutO {
  kind: Tip;
  /** 頂点から順に、高さを分ける比 */
  cuts: readonly number[];
  /** 切りはなすすきま（0〜1） */
  gap?: number;
  tags?: readonly (number | string | undefined)[];
  hot?: number | 'all';
  marks?: readonly (string | undefined)[] | false;
  legend?: readonly (Leg | null | undefined | false)[];
  alt?: string;
}
const CUT_PENS: Pen[] = ['a', 'b', 'c'];
export function cutFig(o: CutO): Scene {
  const n = o.cuts.length,
    R = 66,
    HH = 138,
    cx = 126,
    /* 切りはなしたときに、上の立体が下の切り口に重ならない高さ */
    up1 = o.kind === 'cone' ? 26 : 32,
    lift = up1 * (o.gap ?? 0),
    y0 = 30,
    H = y0 + HH * CP + up1 * (n - 1) + 14;
  const f = parts(o.cuts, n > 2 ? 0.26 : 0.3);
  const cum = [0, ...f.map((_, i) => f.slice(0, i + 1).reduce((a, b) => a + b, 0))];
  const e = R * SP,
    th = Math.asin(e / (HH * CP)),
    lvl = (t: number): P2 => [cx, y0 + HH * (1 - t) * CP];
  const els: El[] = [];
  const pt = (c: P2, r: number, a: number): P2 => [c[0] + r * Math.cos(a), c[1] + r * SP * Math.sin(a)];
  const run = (c: P2, r: number, a0: number, a1: number): P2[] => Array.from({ length: 33 }, (_, i) => pt(c, r, a0 + ((a1 - a0) * i) / 32));
  const PI = Math.PI;
  const mids: P2[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const up = lift * (n - 1 - i),
      hot = o.hot === i || o.hot === 'all',
      fill = o.hot === undefined || hot ? 0.24 : 0.07,
      pen = CUT_PENS[i],
      c0 = lvl(cum[i]),
      c1 = lvl(cum[i + 1]),
      a: P2 = [c0[0], c0[1] + up],
      b: P2 = [c1[0], c1[1] + up],
      r0 = R * cum[i],
      r1 = R * cum[i + 1];
    mids[i] = [cx, i === 0 ? b[1] + (a[1] - b[1]) * 0.3 - r1 * SP * 0.4 : (a[1] + b[1]) / 2 - ((r0 + r1) / 2) * SP * 0.7];
    if (o.kind === 'cone') {
      const id = `c${i}`;
      els.push(poly(`${id}f`, [...run(b, r1, PI - th, 2 * PI + th), ...(i ? run(a, r0, 2 * PI + th, PI - th) : [a])], { pen, fill, line: false, enter: 'none' }));
      if (i) els.push(circ(`${id}c`, a, r0, { ry: r0 * SP, pen, fill: lift ? 0.3 : 0.05, line: false, enter: 'none' }));
      if (i) els.push(arc(`${id}k`, a, r0, 0, 180, { ry: r0 * SP, w: 1.5, dash: !lift, pen: 'k', enter: 'none' }));
      els.push(
        arc(`${id}b`, b, r1, th / RAD, 180 - th / RAD, { ry: r1 * SP, dash: true, w: 1.4, pen: 'g', enter: 'none' }),
        arc(`${id}d`, b, r1, 180 - th / RAD, 360 + th / RAD, { ry: r1 * SP, w: 2, pen: 'k', enter: 'none' }),
        seg(`${id}l`, pt(b, r1, PI - th), i ? pt(a, r0, PI - th) : a, { w: 2, pen: 'k', enter: 'none', ...(hot ? { hot: true } : {}) }),
        seg(`${id}r`, pt(b, r1, th), i ? pt(a, r0, th) : a, { w: 2, pen: 'k', enter: 'none', ...(hot ? { hot: true } : {}) }),
      );
    } else {
      const m = o.kind === 'tri' ? 3 : 4,
        z1 = HH * (1 - cum[i + 1]),
        z0 = HH * (1 - cum[i]),
        q1 = regular(m, r1 * 1.12),
        q0 = regular(m, r0 * 1.12);
      const S: Solid = i ? { v: [...q1.map((p): P3 => [p[0], p[1], z1]), ...q0.map((p): P3 => [p[0], p[1], z0])], f: prism(q1, 1).f } : { v: [...q1.map((p): P3 => [p[0], p[1], z1]), [0, 0, z0]], f: pyramid(q1, [0, 0, 1]).f };
      const g = solidEls(`c${i}`, S, { faces: Object.fromEntries(S.f.map((_, k) => [k, { pen, fill: k === 0 ? 0 : fill * 0.7 }])) });
      els.push(...shift(g, cx, y0 + up).map((x) => ({ ...x, enter: 'none' as const, ...(hot && x.k === 'seg' && !x.dash ? { hot: true } : {}) })));
    }
  }
  /* 高さの比。立体の左に、高さの線を立てて書く */
  const x = 30,
    top = HH * CP + y0 + lift * (n - 1);
  if (o.marks !== false) {
    cum.slice(1).forEach((t, i) => {
      const up = lift * (n - 1 - i),
        a = lvl(cum[i])[1] + up,
        b = lvl(t)[1] + up;
      els.push(seg(`k${i}`, [x, a - 1], [x, b + 1], { pen: 'c', w: 2.4, ends: '<>' }), txt(`k${i}t`, [x - 15, (a + b) / 2], o.marks ? (o.marks[i] ?? '') : String(o.cuts[i]), { pen: 'c', size: 15, bold: true }));
      els.push(seg(`k${i}g`, [x, b], [cx - R * t, b], { pen: 'g', dash: true, w: 1, o: 0.6 }));
    });
    els.push(seg('kt', [x, top], [cx, top], { pen: 'g', dash: true, w: 1, o: 0.6 }));
  }
  o.tags?.forEach((t, i) => {
    if (t !== undefined) els.push(...tag(`t${i}`, mids[i], t, { pen: CUT_PENS[i], hot: o.hot === i }));
  });
  if (o.legend) els.push(...legend(o.legend, 206, H - 2));
  return frame(els, H, o.alt ?? `${TIP[o.kind]}を、底面に平行な平面で${n > 2 ? '3つ' : '2つ'}に切った図`);
}

/* ---- 円錐の容器の水 ---- */
export interface WatO {
  /** 容器の深さと、水の深さの比 */
  full: number;
  deep: number;
  /** いまの水のほかに、いっぱいまで入れた所を色で見せる */
  rest?: boolean;
  marks?: readonly [string | undefined, string | undefined];
  tags?: readonly [number | string | undefined, number | string | undefined];
  hot?: 'water' | 'all' | 'rest';
  legend?: CutO['legend'];
  alt?: string;
}
export function watFig(o: WatO): Scene {
  const R = 72,
    HH = 140,
    cx = 128,
    y0 = 14,
    H = y0 + HH * CP + R * SP + 12,
    t = parts([o.deep, o.full - o.deep], 0.26)[0];
  const th = Math.asin((R * SP) / (HH * CP));
  const c = (k: number): P2 => [cx, y0 + HH * k * CP],
    pt = (k: number, a: number): P2 => [cx + R * k * Math.cos(a), c(k)[1] + R * k * SP * Math.sin(a)];
  const PI = Math.PI,
    run = (k: number, a0: number, a1: number): P2[] => Array.from({ length: 33 }, (_, i) => pt(k, a0 + ((a1 - a0) * i) / 32));
  /* 頂点が下なので、ふちの線は、だ円の手前がわに接する */
  const lo = PI + th,
    hi = 2 * PI - th;
  const els: El[] = [];
  if (o.rest) els.push(poly('rest', [...run(t, lo, 0), ...run(1, 0, lo)], { pen: 'b', fill: o.hot === 'rest' ? 0.36 : 0.2, line: false, enter: 'fade' }));
  els.push(poly('water', [[cx, y0], ...run(t, hi, lo + 2 * PI)], { pen: 'a', fill: o.hot === 'rest' ? 0.16 : 0.4, line: false, enter: 'fade' }));
  els.push(circ('wt', c(t), R * t, { ry: R * t * SP, pen: 'a', fill: 0.25, w: 1.8, ...(o.hot === 'water' ? { hot: true } : {}) }));
  els.push(circ('rim', c(1), R, { ry: R * SP, pen: 'k', w: 2, ...(o.rest ? { fill: 0.08 } : {}), ...(o.hot === 'all' ? { hot: true } : {}) }));
  els.push(seg('cl', [cx, y0], pt(1, lo), { w: 2.2 }), seg('cr', [cx, y0], pt(1, hi), { w: 2.2 }));
  if (o.marks) {
    const mk = (id: string, x: number, k: number, v: string | undefined, pen: Pen): void => {
      if (!v) return;
      els.push(seg(`${id}g`, [x, c(k)[1]], [cx, c(k)[1]], { pen: 'g', dash: true, w: 1, o: 0.7 }), seg(id, [x, y0], [x, c(k)[1]], { pen, w: 2.2, ends: '<>' }), txt(`${id}t`, [x, y0 + (c(k)[1] - y0) * 0.36], v, { pen, size: 14, bold: true, box: true }));
    };
    mk('dh', 24, 1, o.marks[0], 'c');
    mk('dw', 66, t, o.marks[1], 'a');
    els.push(seg('dg', [24, y0], [cx, y0], { pen: 'g', dash: true, w: 1, o: 0.7 }));
  }
  if (o.tags?.[0] !== undefined) els.push(...tag('tw', [cx, c(t)[1] - Math.min(24, HH * t * 0.42)], o.tags[0]!, { pen: 'a', hot: o.hot === 'water' }));
  if (o.tags?.[1] !== undefined) els.push(...tag('tr', [cx, (c(t)[1] + c(1)[1]) / 2], o.tags[1]!, { pen: 'b', hot: o.hot === 'rest' }));
  if (o.legend) els.push(...legend(o.legend, 208, H - 2));
  return frame(els, H, o.alt ?? '頂点を下にした円錐の形の容器に、とちゅうまで水が入っている図');
}
