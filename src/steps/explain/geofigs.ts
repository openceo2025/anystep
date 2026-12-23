/* 図形の説明の図：円のまわり（road・rope）、半円の弧（semi）、何倍かした図形（flat）・立体（vol）。
 * どれも、大きさは見やすい形にとどめてある（数が大きくても、図がこわれないように）。 */
import { PW } from '../../figure/chart.ts';
import { arc, circ, curve, dim, dotp, poly, seg, txt, type El, type P2, type Pen, type Scene } from '../../figure/scene.ts';

const at = (x: number, y: number): P2 => [x, -y];
/** たてよこの縮尺が同じ紙（円がゆがまない） */
export function geo(els: readonly (El | false | null | undefined)[], h: number, alt: string): Scene {
  return { view: { x0: 0, x1: PW, y0: -h, y1: 0 }, h: h + 16, pad: [8, 8, 8, 8], els: els.filter((e): e is El => !!e), alt };
}

/* ---- 円のまわり ---- */

export interface RingOpt {
  /** 0 図だけ、1 半径の名前、2 1周をまっすぐにのばした帯、3 差だけを目立たせる */
  stage: 0 | 1 | 2 | 3;
  track?: boolean;
  /** 幅の字（1、h など） */
  w: string;
  /** 帯の字 */
  l1?: string;
  l2?: string;
  diff?: string;
  /** もとの半径（px） */
  r?: number;
  gap?: number;
  alt: string;
}
export function ringFig(o: RingOpt): Scene {
  const els: El[] = [];
  const r = o.r ?? 40,
    g = o.gap ?? 16,
    R = r + g;
  const cy = 66;
  const s = o.stage;
  const hotW: Partial<{ hot: boolean }> = s === 0 ? { hot: true } : {};
  if (o.track) {
    const L = 58,
      cx = PW / 2;
    const path = (q: number): P2[] => {
      const p: P2[] = [];
      for (let i = 0; i <= 24; i++) p.push(at(cx + L + q * Math.sin((Math.PI * i) / 24), cy - q * Math.cos((Math.PI * i) / 24)));
      for (let i = 0; i <= 24; i++) p.push(at(cx - L - q * Math.sin((Math.PI * i) / 24), cy + q * Math.cos((Math.PI * i) / 24)));
      return p;
    };
    els.push(poly('o', path(R), { pen: 'b', w: 2.4, fill: 0.16, enter: 'none' }), poly('i', path(r), { pen: 'a', w: 2.4, fill: 0.14, enter: 'none' }));
    els.push(seg('d1', at(cx + L, cy - r), at(cx + L, cy + r), { pen: 'g', dash: true, w: 1.2 }), seg('d2', at(cx - L, cy - r), at(cx - L, cy + r), { pen: 'g', dash: true, w: 1.2 }));
    if (s >= 1) els.push(dotp('c', at(cx + L, cy), { r: 3 }), seg('r', at(cx + L, cy), at(cx + L + r, cy), { pen: 'a', w: 2 }), txt('rt', at(cx + L + r / 2, cy - 10), 'r', { pen: 'a', bold: true }), txt('at', at(cx, cy + r - 11), 'a', { pen: 'c', bold: true }));
    els.push(seg('w', at(cx + L + r, cy), at(cx + L + R, cy), { pen: 'e', w: 3, ...hotW }), txt('wt', at(cx + L + R + 6, cy), o.w, { pen: 'e', bold: true, anchor: 'l' }));
  } else {
    const cx = PW / 2;
    els.push(circ('o', at(cx, cy), R, { pen: 'b', w: 2.4, fill: 0.16, enter: 'none' }), circ('i', at(cx, cy), r, { pen: 'a', w: 2.4, fill: 0.14, enter: 'none' }));
    els.push(dotp('c', at(cx, cy), { r: 3 }));
    if (s >= 1) els.push(seg('r', at(cx, cy), at(cx + r, cy), { pen: 'a', w: 2 }), txt('rt', at(cx + r / 2, cy - 10), 'r', { pen: 'a', bold: true }));
    els.push(seg('w', at(cx + r, cy), at(cx + R, cy), { pen: 'e', w: 3, ...hotW }), txt('wt', at(cx + R + 6, cy), o.w, { pen: 'e', bold: true, anchor: 'l' }));
  }
  let h = cy * 2 + 2;
  if (s >= 2) {
    const x = 8,
      y1 = 150,
      y2 = 180,
      base = 90 + (r - 20) * 2.2,
      ex = 74;
    const strip = (id: string, x0: number, y: number, w: number, pen: Pen, hot = false): El => poly(id, [at(x0, y), at(x0 + w, y), at(x0 + w, y + 20), at(x0, y + 20)], { pen, fill: hot ? 0.4 : 0.22, w: 1.6, ...(hot ? { hot: true } : {}) });
    els.push(strip('s1', x, y1, base, 'a'), strip('s2', x, y2, base, 'b'), strip('s3', x + base, y2, ex, 'e', s === 3));
    els.push(txt('t1', at(x + base + 8, y1 + 10), o.l1 ?? '"内がわの1周"', { pen: 'a', size: 13, bold: true, anchor: 'l' }));
    els.push(txt('t2', at(x + base / 2, y2 + 10), o.l2 ?? '"外がわの1周"', { pen: 'b', size: 13, bold: true }));
    els.push(txt('t3', at(x + base + ex / 2, y2 + 10), s === 3 && o.diff ? o.diff : '"差"', { pen: 'e', size: 13, bold: true }));
    h = 204;
  }
  return geo(els, h, o.alt);
}

/* ---- 半円の弧 ---- */

/** 直径を rs の比に切った、小さい半円と大きい半円。names は小さい半円の半径の名前 */
export function semiFig(rs: readonly number[], o: { names?: readonly string[]; big?: string; stage: 0 | 1 | 2 | 3; alt: string }): Scene {
  const els: El[] = [];
  const W = 270,
    x0 = (PW - W) / 2,
    R = W / 2,
    y = R + 6;
  const tot = rs.reduce((a, b) => a + b, 0);
  els.push(arc('big', at(PW / 2, y), R, 0, 180, { pen: 'a', w: 3, fill: 0.1, pie: true, enter: 'none', ...(o.stage === 2 ? { hot: true } : {}) }));
  let x = x0;
  const P: Pen[] = ['b', 'c', 'd', 'b', 'c', 'd'];
  rs.forEach((q, i) => {
    const r = (q / tot) * R;
    const pen: Pen = rs.every((z) => z === rs[0]) ? 'b' : P[i];
    els.push(arc(`s${i}`, at(x + r, y), r, 0, 180, { pen, w: 3, fill: 0.18, pie: true, enter: 'none', ...(o.stage === 1 ? { hot: true } : {}) }));
    if (o.names) {
      els.push(dotp(`c${i}`, at(x + r, y), { pen, r: 2.6 }), seg(`r${i}`, at(x + r, y), at(x + 2 * r, y), { pen, w: 3 }), txt(`n${i}`, at(x + 1.5 * r, y + 13), o.names[i], { pen, bold: true, size: 15 }));
    }
    x += 2 * r;
  });
  els.push(txt('A', at(x0 - 10, y + 3), 'A', {}), txt('B', at(x0 + W + 10, y + 3), 'B', {}));
  if (o.big) els.push(dim('bd', at(PW / 2, y + 22), at(x0 + W, y + 22), o.big, { pen: 'a', off: -12, size: 14 }));
  return geo(els, y + (o.big ? 48 : 24), o.alt);
}

/* ---- 何倍かした図形・立体 ---- */

const fitK = (k: number): number => Math.max(0.5, Math.min(2.5, k));

/** 左に もとの図形、右に k 倍の図形。cells は、右を「もとの何個分」に分ける線（正方形のとき） */
export function flatFig(shape: 'circle' | 'square', k: number, o: { a: string; b: string; area: boolean; stage: 0 | 1 | 2; alt: string }): Scene {
  const els: El[] = [];
  const s = fitK(k);
  const u = 62 / Math.max(1, s),
    v = u * s;
  const c1 = 74,
    c2 = 226,
    cy = 72;
  const mk = (id: string, cx: number, r: number, pen: Pen, lab: string): void => {
    if (shape === 'circle') {
      els.push(circ(id, at(cx, cy), r, { pen, w: o.area ? 1.6 : 3.4, fill: o.area ? 0.26 : 0.04, enter: 'none', ...(o.stage === 1 ? { hot: true } : {}) }), dotp(`${id}c`, at(cx, cy), { r: 2.6, pen }), seg(`${id}r`, at(cx, cy), at(cx + r, cy), { pen, w: 2 }));
      els.push(r > 40 ? txt(`${id}t`, at(cx + r / 2, cy - 10), lab, { pen, bold: true }) : txt(`${id}t`, at(cx, cy + r + 13), lab, { pen, bold: true }));
    } else {
      els.push(poly(id, [at(cx - r, cy - r), at(cx + r, cy - r), at(cx + r, cy + r), at(cx - r, cy + r)], { pen, w: o.area ? 1.6 : 3.4, fill: o.area ? 0.26 : 0.04, enter: 'none', ...(o.stage === 1 ? { hot: true } : {}) }), txt(`${id}t`, at(cx, cy + r + 13), lab, { pen, bold: true }));
    }
  };
  mk('p', c1, u, 'a', o.a);
  mk('q', c2, v, 'b', o.b);
  if (o.stage === 2 && shape === 'square' && Number.isInteger(k) && k <= 2.5) for (let i = 1; i < k; i++) els.push(seg(`g${i}`, at(c2 - v + (2 * v * i) / k, cy - v), at(c2 - v + (2 * v * i) / k, cy + v), { pen: 'b', w: 1.4 }), seg(`h${i}`, at(c2 - v, cy - v + (2 * v * i) / k), at(c2 + v, cy - v + (2 * v * i) / k), { pen: 'b', w: 1.4 }));
  els.push(seg('ar', at(c1 + 68, cy), at(c1 + 84, cy), { pen: 'g', w: 2, ends: '>', enter: 'none' }));
  return geo(els, 158, o.alt);
}

export type SolidId = 'cyl' | 'cone' | 'prism' | 'pyr';
/** 立体の、もと（左）と、半径 a 倍・高さ b 倍（右） */
export function solidFig(id: SolidId, ka: number, kb: number, o: { l1: [string, string]; l2?: [string, string]; hot?: 'base' | 'h'; alt: string }): Scene {
  const els: El[] = [];
  const A = fitK(ka),
    B = fitK(kb);
  const r0 = 58 / Math.max(1, A),
    h0 = 104 / Math.max(1, B) > 70 ? 70 : 104 / Math.max(1, B);
  const base = 138;
  const draw = (p: string, cx: number, r: number, h: number, pen: Pen, lab: [string, string]): void => {
    const e = 0.3,
      top = base - h;
    const hb = o.hot === 'base' ? { hot: true } : {};
    const hh = o.hot === 'h' ? { hot: true } : {};
    if (id === 'cyl' || id === 'cone') {
      const half = (y: number, a0: number, a1: number): P2[] => Array.from({ length: 25 }, (_, i) => { const t = ((a0 + ((a1 - a0) * i) / 24) * Math.PI) / 180; return at(cx + r * Math.cos(t), y + r * e * Math.sin(t)); });
      els.push(poly(`${p}b`, [...half(base, 0, 180), ...half(base, 180, 360)], { pen, fill: 0.28, line: false, enter: 'none' }), curve(`${p}f`, half(base, 0, 180), { pen, w: 2, open: true, enter: 'none', ...hb }), curve(`${p}k`, half(base, 180, 360), { pen, w: 1.4, dash: true, open: true, enter: 'none' }));
      if (id === 'cyl') {
        els.push(poly(`${p}t`, [...half(top, 0, 180), ...half(top, 180, 360)], { pen, w: 2, fill: 0.12, enter: 'none' }));
        els.push(seg(`${p}1`, at(cx - r, base), at(cx - r, top), { pen, w: 2, enter: 'none' }), seg(`${p}2`, at(cx + r, base), at(cx + r, top), { pen, w: 2, enter: 'none' }));
      } else els.push(seg(`${p}1`, at(cx - r, base), at(cx, top), { pen, w: 2, enter: 'none' }), seg(`${p}2`, at(cx + r, base), at(cx, top), { pen, w: 2, enter: 'none' }));
      els.push(dotp(`${p}c`, at(cx, base), { r: 2.4, pen }), seg(`${p}r`, at(cx, base), at(cx + r, base), { pen, w: 1.8, enter: 'none' }), txt(`${p}rt`, at(cx, base + r * e + 13), lab[0], { pen, bold: true, size: 14 }));
    } else {
      const q: P2[] = [at(cx - r, base + r * 0.24), at(cx + r * 0.62, base + r * 0.24), at(cx + r, base - r * 0.24), at(cx - r * 0.62, base - r * 0.24)];
      els.push(poly(`${p}b`, q, { pen, fill: 0.28, line: false, enter: 'none' }));
      els.push(curve(`${p}f`, [q[0], q[1], q[2]], { pen, w: 2, open: true, enter: 'none', ...hb }), curve(`${p}k`, [q[2], q[3], q[0]], { pen, w: 1.4, dash: true, open: true, enter: 'none' }));
      if (id === 'prism') {
        const t = q.map((v): P2 => [v[0], v[1] + h]);
        els.push(poly(`${p}t`, t, { pen, w: 2, fill: 0.12, enter: 'none' }));
        [0, 1, 2].forEach((i) => els.push(seg(`${p}${i}`, q[i], t[i], { pen, w: 2, enter: 'none' })));
        els.push(seg(`${p}3`, q[3], t[3], { pen, w: 1.4, dash: true, enter: 'none' }));
      } else {
        const t = at(cx, base - h);
        [0, 1, 2].forEach((i) => els.push(seg(`${p}${i}`, q[i], t, { pen, w: 2, enter: 'none' })));
        els.push(seg(`${p}3`, q[3], t, { pen, w: 1.4, dash: true, enter: 'none' }));
      }
      els.push(txt(`${p}rt`, at(cx - r * 0.2, base + r * 0.24 + 13), lab[0], { pen, bold: true, size: 14 }));
    }
    const hx = cx - r - 11;
    els.push(seg(`${p}h`, at(hx, base), at(hx, top), { pen, w: 1.6, ends: '<>', enter: 'none', ...hh }), txt(`${p}ht`, at(hx - 5, base - h / 2), lab[1], { pen, bold: true, size: 14, anchor: 'r' }));
  };
  draw('p', 88, r0, h0, 'a', o.l1);
  if (o.l2) draw('q', 256, r0 * A, h0 * B, 'b', o.l2);
  return geo(els, 174, o.alt);
}
