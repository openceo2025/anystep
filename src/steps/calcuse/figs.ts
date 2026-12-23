/* 図の部品。座標は px（幅 327、上から下へ）。
 *   Lfig      大きい正方形から小さい正方形をひいた残り（L の形）を、1本の長方形にならべかえる
 *   ringFig   まん中に小さい正方形をおいて、まわりを4本の帯に分ける（2つちがいの数の、2乗の差）
 *   pmFig     まん中の数の正方形と、両はしの数の長方形（角が1つ欠ける）
 *   sqRow     正方形をならべる（2乗の和）
 *   flowFig   代入の流れ（入れる数 → 計算するはこ → 答え）
 * どれも、小さい整数のときは「ます目」が見えるので、個数を数えてたしかめられる。 */
import { at, boxAt, paper, PW } from '../../figure/chart.ts';
import { curve, poly as polyEl, seg, txt, type El, type P2, type Pen, type Scene } from '../../figure/scene.ts';
import { fitSize } from '../../figure/areafig.ts';
import { mText, mx } from '../../math/m.ts';
import type { FigStep } from './core.ts';

export const plainOf = (s: string): string => mText(mx(s));

/* ---- 動かせる長方形 ---- */

export interface Rect {
  /** まん中（px）・はば・高さ・まわした角（度、時計まわり） */
  cx: number;
  cy: number;
  w: number;
  h: number;
  a?: number;
}
export const turn = (cx: number, cy: number, x: number, y: number, a: number): P2 => {
  const r = (a * Math.PI) / 180;
  return at(cx + x * Math.cos(r) - y * Math.sin(r), cy + x * Math.sin(r) + y * Math.cos(r));
};
export const lerpN = (a: number, b: number, t: number): number => a + (b - a) * t;
export const lerpRect = (p: Rect, q: Rect, t: number): Rect => ({ cx: lerpN(p.cx, q.cx, t), cy: lerpN(p.cy, q.cy, t), w: p.w, h: p.h, a: lerpN(p.a ?? 0, q.a ?? 0, t) });
/** ますの線を、1本の折れ線で書く（まわしても、くずれない） */
function snake(r: Rect, nx: number, ny: number): P2[] {
  const { cx, cy, w, h, a = 0 } = r;
  const P = (i: number, j: number): P2 => turn(cx, cy, -w / 2 + (w * i) / nx, -h / 2 + (h * j) / ny, a);
  const out: P2[] = [];
  for (let i = 0; i <= nx; i++) out.push(...(i % 2 ? [P(i, ny), P(i, 0)] : [P(i, 0), P(i, ny)]));
  /* 右のはしから、よこの線へ */
  const right = nx % 2 ? 0 : ny;
  for (let k = 0; k <= ny; k++) {
    const j = right ? ny - k : k;
    out.push(...(k % 2 ? [P(0, j), P(nx, j)] : [P(nx, j), P(0, j)]));
  }
  return out;
}
export interface RectOpt {
  pen?: Pen;
  fill?: number;
  hot?: boolean;
  o?: number;
  dash?: boolean;
  /** ます目の数（よこ・たて） */
  n?: readonly [number, number];
}
export function rectEl(id: string, r: Rect, o: RectOpt = {}): El[] {
  const { cx, cy, w, h, a = 0 } = r;
  const p = [turn(cx, cy, -w / 2, -h / 2, a), turn(cx, cy, w / 2, -h / 2, a), turn(cx, cy, w / 2, h / 2, a), turn(cx, cy, -w / 2, h / 2, a)];
  const { n, ...q } = o;
  const grid = n && n[0] * n[1] <= 400 && w / n[0] >= 6 && !o.dash;
  return [polyEl(id, p, { fill: 0.16, enter: 'fade', ...q }), ...(grid ? [curve(`${id}g`, snake(r, n[0], n[1]), { open: true, w: 0.8, o: 0.45 * (o.o ?? 1), pen: o.pen, enter: 'fade' })] : [])];
}
/** 左上と大きさから */
export const R = (x: number, y: number, w: number, h: number, a = 0): Rect => ({ cx: x + w / 2, cy: y + h / 2, w, h, a });
/** 四角の中の文字（はばに合わせて小さくする） */
export const inT = (id: string, r: Rect, v: string | undefined, o: { pen?: Pen; max?: number; box?: boolean; bold?: boolean } = {}): El | null => {
  if (!v) return null;
  const turned = Math.abs(((r.a ?? 0) % 180) - 90) < 1;
  const w = turned ? r.h : r.w,
    h = turned ? r.w : r.h;
  const max = o.max ?? 16;
  const s = fitSize(v, Math.max(w - 4, 22), max, 10.5, h);
  return txt(id, at(r.cx, r.cy), v, { size: s, pen: o.pen, bold: o.bold ?? true, ...(o.box || h < s * 1.25 || w < fw(v, s) ? { box: true } : {}) });
};
/** 文字のはばの見積もり（px） */
const fw = (v: string, s: number): number => {
  for (let k = 8; k < 400; k += 4) if (fitSize(v, k, s, 1) >= s - 0.01) return k;
  return 400;
};
/** 1つぶんの長さ（px）。大きい数は、形だけ */
export const unit = (n: number, max: number, top = 26): number => Math.min(top, max / n);

/* ---- L の形（大きい2乗 − 小さい2乗） ---- */

export interface LLab {
  /** 辺の長さ（大・小）と、差・和 */
  big: string;
  small: string;
  diff?: string;
  sum?: string;
  /** 帯の中の文字（上の帯・横の帯） */
  strip?: readonly [string, string];
  /** 答えの面積 */
  area?: string;
  /** 正方形の中の文字 */
  sqBig?: string;
  sqSmall?: string;
}
/** 0 大きい正方形と小さい正方形、1 小さい正方形をとった L の形（帯2本）、2 帯を1本につないだ長方形 */
export type LSt = 0 | 1 | 2;
/** 左の、たての長さ（65−35 など）を書く所のはば */
export const LD_ROOM = 56;
export function Lfig(B: number, S: number, st: LSt, L: LLab, alt: string): FigStep {
  const D = 124,
    x = LD_ROOM + 10,
    y = 26;
  /* ひとつひとつの長さは数に合わせる。差がとても小さいときだけ、見える太さにとどめる */
  const s = Math.max(20, Math.min(D - 17, (D * S) / B)),
    d = D - s;
  const grid = Number.isInteger(B) && Number.isInteger(S) && B <= 13 && Math.abs(s - (D * S) / B) < 0.01;
  const g = (a: number, b: number): Pick<RectOpt, 'n'> => (grid ? { n: [a, b] } : {});
  const top = R(x, y, D, d);
  /* 横の帯：もとは右下。右へ 90° まわして、上の帯の右につける */
  const from: Rect = { cx: x + s + d / 2, cy: y + d + s / 2, w: s, h: d, a: 90 },
    to: Rect = { cx: x + D + s / 2, cy: y + d / 2, w: s, h: d, a: 0 };
  const H = y + D + 26;
  const scene = (t: number, end: boolean): Scene => {
    const mv = lerpRect(from, to, t);
    const els: (El | null | false)[] = [];
    if (st === 0) {
      els.push(...rectEl('b', R(x, y, D, D), { pen: 'a', fill: 0.13, ...g(B, B) }), ...rectEl('s', R(x, y + d, s, s), { pen: 'b', fill: 0.3 }));
      els.push(L.sqSmall ? inT('ts', R(x, y + d, s, s), L.sqSmall, { pen: 'b' }) : null, L.sqBig ? inT('tb', top, L.sqBig, { pen: 'a' }) : null);
      els.push(txt('lb', at(x + D / 2, y - 12), L.big, { size: 15, pen: 'a' }), txt('lbl', at(x - 8, y + D / 2), L.big, { size: 15, pen: 'a', anchor: 'r' }), txt('ls', at(x + s / 2, y + D + 13), L.small, { size: 15, pen: 'b' }));
    } else {
      els.push(...rectEl('s', R(x, y + d, s, s), { pen: 'g', fill: 0, dash: true, o: end && st === 2 ? 0.45 : 0.8 }));
      els.push(...rectEl('p', top, { pen: 'c', fill: 0.24, ...g(B, B - S) }), ...rectEl('q', mv, { pen: 'd', fill: 0.24, hot: end && st === 2, ...g(S, B - S) }));
      if (st === 1) {
        els.push(txt('lb', at(x + D / 2, y - 12), L.big, { size: 15, pen: 'c' }), txt('lq', at(x + D + 8, y + d + s / 2), L.small, { size: 15, pen: 'd', anchor: 'l' }));
        if (L.diff && L.diff.length <= 8) els.push(txt('ld', at(x - 8, y + d / 2), L.diff, { size: fitSize(L.diff, LD_ROOM, 15, 11), anchor: 'r' }));
        if (L.strip) els.push(inT('tp', top, L.strip[0], { pen: 'c' }), inT('tq', from, L.strip[1], { pen: 'd' }));
      } else if (end) {
        els.push(txt('lb', at(x + (D + s) / 2, y - 12), L.sum ?? `${L.big}+${L.small}`, { size: 15 }));
        if (L.diff && L.diff.length <= 8) els.push(txt('ld', at(x - 8, y + d / 2), L.diff, { size: fitSize(L.diff, LD_ROOM, 15, 11), anchor: 'r' }));
        if (L.area) els.push(txt('ta', at(x + (D + s) / 2, y + d / 2), L.area, { size: Math.min(17, Math.max(12, d * 0.75)), bold: true, box: true }));
        else if (L.strip) els.push(inT('tp', top, L.strip[0], { pen: 'c' }), inT('tq', to, L.strip[1], { pen: 'd' }));
      }
    }
    return paper(els, H, alt);
  };
  return st === 2 ? { fig: scene(1, true), tween: (t) => scene(t, t >= 1), ms: 1700 } : { fig: scene(0, true) };
}

/* ---- まわりの4本の帯（2つちがいの2乗の差） ---- */

export interface RingLab {
  big: string;
  small: string;
  /** 1本の帯の長さ・はば */
  len?: string;
  wid?: string;
  /** 1本の帯の面積 */
  strip?: string;
  /** 右にならべた、4本分の式 */
  total?: string;
}
/** 0 大と小の正方形、1 小をとって帯4本に分ける、2 4本を右にならべる */
export function ringFig(B: number, S: number, st: 0 | 1 | 2, L: RingLab, alt: string): FigStep {
  const D = 150,
    x = 42,
    y = 26;
  const u = D / B,
    d = ((B - S) / 2) * u,
    s = S * u,
    len = s + d;
  const n: [number, number] = [(B + S) / 2, (B - S) / 2];
  /* 風車の形に4本。どれも、長さ s+d・はば d */
  const base: Rect[] = [
    { cx: x + len / 2, cy: y + d / 2, w: len, h: d, a: 0 },
    { cx: x + D - d / 2, cy: y + len / 2, w: len, h: d, a: 90 },
    { cx: x + D - len / 2, cy: y + D - d / 2, w: len, h: d, a: 180 },
    { cx: x + d / 2, cy: y + D - len / 2, w: len, h: d, a: 270 },
  ];
  const x1 = x + D + 26,
    k = Math.min(1, (PW - x1 - 4) / len, 112 / (4 * d));
  const gap = Math.max(d * k + 9, 25);
  const y0 = y + D / 2 - 1.5 * gap;
  const goal: Rect[] = base.map((r, i) => ({ cx: x1 + (len * k) / 2, cy: y0 + i * gap, w: len, h: d, a: r.a! > 180 ? 360 : r.a === 90 ? 0 : r.a! }));
  const pens: Pen[] = ['c', 'd', 'c', 'd'];
  const scene = (t: number, end: boolean): Scene => {
    const els: (El | null)[] = [];
    const c = R(x + d, y + d, s, s);
    if (st === 0) {
      els.push(...rectEl('b', R(x, y, D, D), { pen: 'a', fill: 0.14, n: [B, B] }), ...rectEl('s', c, { pen: 'b', fill: 0.3 }));
      els.push(txt('lb', at(x + D / 2, y - 12), L.big, { size: 15, pen: 'a' }), txt('ls', at(c.cx, c.cy), L.small, { size: 15, pen: 'b', bold: true, box: true }));
      els.push(txt('la', at(x + D + 14, y + D / 2 - 14), '"外の1辺"', { size: 12.5, pen: 'a', anchor: 'l' }), txt('la2', at(x + D + 14, y + D / 2 + 4), L.big, { size: 15, pen: 'a', anchor: 'l' }));
    } else {
      els.push(...rectEl('s', c, { pen: 'g', fill: 0, dash: true, o: 0.6 }));
      for (let i = 0; i < 4; i++) {
        const r = st === 2 ? lerpRect(base[i], goal[i], t) : base[i];
        const kk = st === 2 ? lerpN(1, k, t) : 1;
        els.push(...rectEl(`p${i}`, { ...r, w: r.w * kk, h: r.h * kk }, { pen: pens[i], fill: 0.26, n }));
      }
      if (st === 2)
        for (let i = 0; i < 4; i++) els.push(...rectEl(`h${i}`, base[i], { pen: 'g', fill: 0, dash: true, o: 0.35 }));
      if (st === 1) {
        if (L.len) els.push(txt('ll', at(x + len / 2, y - 12), L.len, { size: 15, pen: 'c' }));
        els.push(txt('ls', at(c.cx, c.cy), '"とる"', { size: 13, pen: 'g' }));
      } else if (end) {
        if (L.len) els.push(txt('ll', at(x1 + (len * k) / 2, y0 - (d * k) / 2 - 12), L.len, { size: 15 }));
        if (L.strip) for (let i = 0; i < 4; i++) els.push(txt(`t${i}`, at(goal[i].cx, goal[i].cy), L.strip, { size: 13.5, bold: true, box: true, pen: pens[i] }));
        if (L.total) els.push(txt('tt', at(c.cx, c.cy), L.total, { size: 15, bold: true, box: true }));
      }
    }
    return paper(els, y + D + 10, alt);
  };
  return st === 2 ? { fig: scene(1, true), tween: (t) => scene(t, t >= 1), ms: 1700 } : { fig: scene(0, true) };
}

/* ---- まん中の正方形と、両はしの長方形 ---- */

export interface PmLab {
  mid: string;
  lo: string;
  hi: string;
  /** 欠けた角の文字 */
  hole?: string;
  /** 正方形の中の文字 */
  area?: string;
}
/** 0 たて lo・よこ hi の長方形、1 右のはしを切って下につける（角が欠けた正方形）、2 角をうめた正方形 */
export function pmFig(m: number, d: number, st: 0 | 1 | 2, L: PmLab, alt: string): FigStep {
  const D = 132,
    x = 62,
    y = 26,
    u = D / m,
    e = d * u;
  const from: Rect = { cx: x + D + e / 2, cy: y + (D - e) / 2, w: D - e, h: e, a: -90 },
    to: Rect = { cx: x + (D - e) / 2, cy: y + D - e / 2, w: D - e, h: e, a: 0 };
  const scene = (t: number, end: boolean): Scene => {
    const els: (El | null)[] = [];
    if (st) els.push(...rectEl('o', R(x, y, D, D), { pen: 'b', fill: 0, dash: true }));
    els.push(...rectEl('p', R(x, y, D, D - e), { pen: 'a', fill: 0.18, n: [m, m - d] }));
    els.push(...rectEl('q', st ? lerpRect(from, to, t) : from, { pen: 'c', fill: 0.28, n: [m - d, d] }));
    if (!st) {
      els.push(txt('lt', at(x + (D + e) / 2, y - 12), L.hi, { size: 15, pen: 'd' }), txt('ll', at(x - 8, y + (D - e) / 2), L.lo, { size: 15, pen: 'c', anchor: 'r' }));
    } else if (end) {
      els.push(txt('lt', at(x + D / 2, y - 12), L.mid, { size: 15 }), txt('ll', at(x - 8, y + D / 2), L.mid, { size: 15, anchor: 'r' }));
      const c = R(x + D - e, y + D - e, e, e);
      if (st === 2) els.push(...rectEl('c', c, { pen: 'e', fill: 0.34, hot: true, n: [d, d] }));
      if (L.hole) els.push(st === 2 || e > 34 ? inT('tc', c, L.hole, { pen: 'e', box: true }) : txt('tc', at(x + D + 10, y + D - e / 2), L.hole, { size: 15, pen: 'e', bold: true, anchor: 'l' }));
      if (L.area) els.push(txt('ta', at(x + D / 2, y + (D - e) / 2), L.area, { size: 17, bold: true, pen: 'a', box: true }));
    }
    return paper(els, y + D + 12, alt);
  };
  return st === 1 ? { fig: scene(1, true), tween: (t) => scene(t, t >= 1), ms: 1700 } : { fig: scene(1, true) };
}

/* ---- 正方形をならべる（2乗の和） ---- */

export interface SqItem {
  n: number;
  side: string;
  area?: string;
}
/** pick：同じ大きさの正方形（1辺 core）を、それぞれの中に色で見せる */
export function sqRow(it: readonly SqItem[], alt: string, o: { hot?: boolean; core?: { n: number; v?: string } } = {}): Scene {
  const tot = it.reduce((a, x) => a + x.n, 0),
    big = Math.max(...it.map((x) => x.n));
  const u = Math.min(24, (PW - 26 * (it.length - 1) - 10) / tot, 128 / big);
  const W = tot * u + 26 * (it.length - 1);
  let x = (PW - W) / 2;
  const base = 24 + big * u;
  const pens: Pen[] = ['a', 'd', 'c'];
  const els: (El | null)[] = [];
  it.forEach((q, i) => {
    const w = q.n * u,
      r = R(x, base - w, w, w);
    els.push(...rectEl(`q${i}`, r, { pen: pens[i % 3], fill: 0.16, hot: o.hot, n: Number.isInteger(q.n) ? [q.n, q.n] : undefined }));
    if (o.core) els.push(...rectEl(`k${i}`, R(x, base - o.core.n * u, o.core.n * u, o.core.n * u), { pen: 'b', fill: 0.34 }));
    if (o.core?.v) els.push(inT(`kt${i}`, R(x, base - o.core.n * u, o.core.n * u, o.core.n * u), o.core.v, { pen: 'b', box: true }));
    els.push(txt(`s${i}`, at(x + w / 2, base + 13), q.side, { size: Math.min(15, 15), pen: pens[i % 3] }));
    if (q.area) els.push(txt(`a${i}`, at(x + w / 2, base - w / 2), q.area, { size: fitSize(q.area, Math.max(30, w + 14), 15, 10.5), bold: true, box: true, pen: pens[i % 3] }));
    if (i) els.push(txt(`+${i}`, at(x - 13, base - (big * u) / 2 + 6), '+', { size: 18 }));
    x += w + 26;
  });
  return paper(els, base + 26, alt);
}

/* ---- 代入の流れ ---- */

export interface FlowBox {
  /** 上に書く式 */
  e: string;
  /** 計算した値。まだなら undefined */
  v?: string;
  pen?: Pen;
}
/** 入れる数 → はこ → 答え。はこの数（＝計算の数）が、式を変形すると少なくなるのが見える */
export function flowFig(input: readonly string[], boxes: readonly FlowBox[], op: '+' | '×' | '', result: string | undefined, o: { note?: string; alt: string; hot?: boolean; front?: string } ): Scene {
  const els: (El | null)[] = [];
  const n = boxes.length;
  const gap = n > 1 ? 20 : 0,
    fr = o.front ? 34 : 0;
  const bw = Math.min(150, (PW - fr - gap * (n - 1)) / n);
  const W = bw * n + gap * (n - 1) + fr;
  let x = (PW - W) / 2;
  /* 入れる数 */
  const inW = input.length * 92;
  input.forEach((s, i) => {
    const cx = PW / 2 - inW / 2 + 46 + i * 92;
    els.push(boxAt(`i${i}`, cx - 42, 2, 84, 28, { pen: i ? 'c' : 'a', fill: 0.14 }), txt(`it${i}`, at(cx, 16), s, { size: fitSize(s, 78, 16, 11, 28), pen: i ? 'c' : 'a', bold: true }));
  });
  const y = 58,
    h = 66;
  if (o.front) {
    els.push(txt('fr', at(x + 14, y + h / 2), o.front, { size: 17, bold: true }));
    x += fr;
  }
  boxes.forEach((b, i) => {
    const cx = x + bw / 2;
    els.push(seg(`w${i}`, at(PW / 2 + (cx - PW / 2) * 0.35, 32), at(cx, y - 2), { pen: 'g', w: 1.6, ends: '>' }));
    els.push(boxAt(`b${i}`, x, y, bw, h, { pen: b.pen ?? 'b', fill: 0.1, hot: o.hot && b.v !== undefined }));
    els.push(txt(`e${i}`, at(cx, y + 19), b.e, { size: fitSize(b.e, bw - 8, 17, 10.5, 34), pen: b.pen ?? 'b' }));
    els.push(b.v === undefined ? txt(`v${i}`, at(cx, y + 47), '"？"', { size: 16, pen: 'g' }) : txt(`v${i}`, at(cx, y + 47), b.v, { size: fitSize(b.v, bw - 8, 18, 10.5, 34), bold: true }));
    if (i && op) els.push(txt(`o${i}`, at(x - gap / 2, y + h / 2), op, { size: 18 }));
    els.push(seg(`z${i}`, at(cx, y + h + 2), at(PW / 2 + (cx - PW / 2) * 0.3, y + h + 24), { pen: 'g', w: 1.6 }));
    x += bw + gap;
  });
  const ry = y + h + 26;
  els.push(boxAt('r', PW / 2 - 70, ry, 140, 32, { pen: result === undefined ? 'g' : 'e', fill: result === undefined ? 0.06 : 0.14, hot: result !== undefined }));
  els.push(txt('rt', at(PW / 2, ry + 16), result ?? '"値は ？"', { size: result ? fitSize(result, 130, 18, 11, 34) : 14, pen: result === undefined ? 'g' : 'e', bold: result !== undefined }));
  return paper(els, ry + 36, o.alt);
}
