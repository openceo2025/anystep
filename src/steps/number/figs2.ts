/* 紙の上に置く図：基準からの出入りの棒（仮平均）、順につなぐ図（前の日とのちがい）、時刻の帯、数の集まり、魔方陣、符号のカード、一の位の輪。 */
import { at, boxAt, paper, PW, table } from '../../figure/chart.ts';
import { arc, circ, curve, dotp, seg, txt, type El, type Scene } from '../../figure/scene.ts';
import type { Pen } from '../../math/m.ts';
import { penOf, sg } from './base.ts';
import { wpx } from './figs.ts';

const fit = (s: string, size: number, room: number): number => Math.max(9, Math.min(size, (size * room) / Math.max(1, wpx(s, size))));

/* ---- 基準からの出入り（仮平均） ---- */

export type BasePhase = 'raw' | 'line' | 'diff' | 'level';
/** 棒の上のほうだけを大きくして見せる。下のほうは、とちゅうを省いた印（なみ線）をつける */
export class BaseFig {
  private u: number;
  private Y0: number;
  private slot: number;
  private B = 156;
  private L = 54;
  /** 基準の数（書き方） */
  private base: string;
  private ds: readonly number[];
  private vs: readonly string[] | null;
  private names: readonly string[];
  constructor(base: string, ds: readonly number[], vs: readonly string[] | null, names: readonly string[]) {
    this.base = base;
    this.ds = ds;
    this.vs = vs;
    this.names = names;
    const hi = Math.max(0, ...ds),
      lo = Math.min(0, ...ds);
    this.u = hi === lo ? 1 : 80 / (hi - lo);
    this.Y0 = 40 + hi * this.u + (hi === lo ? 40 : 0);
    this.slot = (PW - this.L) / ds.length;
  }
  private y(d: number): number {
    return this.Y0 - d * this.u;
  }
  private x(i: number): number {
    return this.L + (i + 0.5) * this.slot;
  }
  scene(o: { phase: BasePhase; mean?: number; meanS?: string; vals?: boolean; pick?: (i: number) => boolean; range?: [number, number, string] }, alt: string): Scene {
    const { L, B, Y0, slot } = this,
      bw = Math.min(34, slot * 0.66);
    const els: El[] = [];
    const lev = o.phase === 'level' ? (o.mean ?? 0) : 0;
    this.ds.forEach((d, i) => {
      const x = this.x(i) - bw / 2,
        on = !o.pick || o.pick(i),
        op = on ? 1 : 0.3;
      const cut = o.phase === 'diff' || o.phase === 'level';
      const topV = o.phase === 'level' ? Math.min(0, lev) : cut ? Math.min(0, d) : d;
      els.push(boxAt(`b${i}`, x, this.y(topV), bw, B - this.y(topV), { pen: 'g', fill: 0.22, w: 1.4, o: op }));
      const w = o.phase === 'level' ? lev : cut ? d : 0;
      /* 基準より上の分は青、足りない分は赤のわく。ならすと、同じ高さになる */
      if (w > 0) els.push(boxAt(`up${i}`, x, this.y(w), bw, w * this.u, { pen: 'a', fill: 0.34, w: 1.6, o: op }));
      if (w < 0) els.push(boxAt(`dn${i}`, x, Y0, bw, -w * this.u, { pen: 'e', fill: 0.1, w: 1.6, dash: true, o: op }));
      if (o.phase === 'diff') {
        const s = d === 0 ? '0' : sg(d);
        els.push(txt(`d${i}`, at(this.x(i), Math.min(this.y(d), Y0) - 10), s, { pen: penOf(d), size: fit(s, 14, slot - 3), bold: true, o: op }));
      }
      els.push(txt(`nm${i}`, at(this.x(i), B + 32), this.names[i], { size: fit(this.names[i], 12.5, slot - 3), pen: 'g', enter: 'none' }));
      const vs = o.vals === false ? null : this.vs;
      if (vs) els.push(txt(`v${i}`, at(this.x(i), B + 13), vs[i], { size: fit(vs[i], 13.5, slot - 4), o: op, ...(o.phase === 'raw' ? { bold: true } : {}) }));
    });
    /* 棒の下のほうを省いた印 */
    const wave = (dy: number): [number, number][] => Array.from({ length: 41 }, (_, i) => [L + ((PW - L) * i) / 40, -(B - 9 + dy + (i % 2 ? 2 : -2))]);
    els.push(curve('w1', wave(0), { pen: 'g', w: 1.2, o: 0.55, enter: 'none' }), seg('bx', at(L, B), at(PW, B), { w: 1.6, enter: 'none' }));
    if (o.phase !== 'raw') {
      els.push(seg('bl', at(L - 4, Y0), at(PW, Y0), { pen: 'b', w: 2.6, ...(o.phase === 'line' ? { hot: true } : {}) }));
      els.push(txt('bt', at(L - 8, Y0), this.base, { pen: 'b', size: fit(this.base, 14, 44), bold: true, anchor: 'r' }));
      els.push(txt('bn', at(L - 8, Y0 + (lev < 0 ? -15 : 15)), '基準', { pen: 'b', size: 11.5, anchor: 'r' }));
    }
    if (o.phase === 'level' && o.meanS) {
      const ym = this.y(lev),
        /* 分数はたてに長いので、基準の数からもっとはなす */
        g = o.meanS.includes('[') ? 29 : 16;
      els.push(seg('ml', at(L, ym), at(PW, ym), { pen: 'c', w: 2.6, hot: true }));
      els.push(txt('mt', at(L - 8, lev >= 0 ? Math.min(ym, Y0 - g) : Math.max(ym, Y0 + g)), o.meanS, { pen: 'c', size: fit(o.meanS, 14, 44), bold: true, anchor: 'r' }));
    }
    if (o.range) {
      const [i, j, s] = o.range,
        yi = this.y(this.ds[i]),
        yj = this.y(this.ds[j]),
        x = this.x(i) < this.x(j) ? Math.min(this.x(j) + bw / 2 + 5, PW - 4) : this.x(i) + bw / 2 + 5;
      els.push(seg('rg1', at(this.x(i), yi), at(x, yi), { pen: 'c', w: 1.4, dash: true }), seg('rg2', at(this.x(j), yj), at(x, yj), { pen: 'c', w: 1.4, dash: true }), seg('rg', at(x, yj), at(x, yi), { pen: 'c', w: 3, ends: '<>', hot: true }));
      const w = wpx(s, 15);
      els.push(txt('rgt', at(Math.min(x + 7 + w, PW) - w / 2, 10), s, { pen: 'c', size: 15, bold: true, box: true }));
    }
    return paper(els, B + 42, alt);
  }
}

/* ---- 前の日とのちがいを、順につなぐ ---- */

/** hs は高さ、ds は「前とのちがい」（ds[i] は i から i+1 へ）。bar は棒、path は山道 */
export class ChainFig {
  private u: number;
  private hi: number;
  private slot: number;
  private B: number;
  private hs: readonly number[];
  private ds: readonly number[];
  private names: readonly string[];
  private style: 'bar' | 'path';
  constructor(hs: readonly number[], ds: readonly number[], names: readonly string[], style: 'bar' | 'path') {
    this.hs = hs;
    this.ds = ds;
    this.names = names;
    this.style = style;
    const hi = Math.max(...hs),
      lo = Math.min(...hs);
    this.hi = hi;
    this.u = hi === lo ? 1 : 80 / (hi - lo);
    this.slot = PW / hs.length;
    this.B = style === 'bar' ? 144 : 128;
  }
  private x(i: number): number {
    return (i + 0.5) * this.slot;
  }
  private y(h: number): number {
    return 28 + (this.hi - h) * this.u;
  }
  /** from〜to 番めまでが見えている。label はその所に書く数 */
  scene(o: { from: number; to: number; label: (i: number) => string | null; hot?: number; pick?: number | readonly number[]; level?: number }, alt: string): Scene {
    const { hs, ds, slot, B } = this,
      bw = Math.min(36, slot * 0.6);
    /* えらんだ所（同じ高さで2つ以上あることもある） */
    const picked = (i: number): boolean => (typeof o.pick === 'number' ? o.pick === i : !!o.pick?.includes(i));
    const els: El[] = [];
    if (this.style === 'bar') els.push(seg('bx', at(0, B), at(PW, B), { w: 1.6, enter: 'none' }));
    if (o.level !== undefined) els.push(seg('lv', at(0, this.y(o.level)), at(PW, this.y(o.level)), { pen: 'b', w: 1.6, dash: true }));
    hs.forEach((h, i) => {
      const on = i >= o.from && i <= o.to,
        x = this.x(i),
        y = this.y(h);
      els.push(txt(`nm${i}`, at(x, B + 14), this.names[i], { size: fit(this.names[i], 13, slot - 3), enter: 'none', ...(picked(i) ? { pen: 'c', bold: true } : {}) }));
      if (i < ds.length) {
        const s = ds[i] === 0 ? '0' : sg(ds[i]),
          m = (x + this.x(i + 1)) / 2;
        els.push(seg(`j${i}`, at(x + slot * 0.16, B + 27), at(this.x(i + 1) - slot * 0.16, B + 27), { pen: 'g', w: 1.2, ends: '>', enter: 'none' }));
        els.push(txt(`d${i}`, at(m, B + 40), s, { pen: penOf(ds[i]), size: fit(s, 14, slot - 4), bold: true, enter: 'none', ...(o.hot === i ? { hot: true } : {}) }));
      }
      if (!on) return;
      if (this.style === 'bar') els.push(boxAt(`b${i}`, x - bw / 2, y, bw, B - y, { pen: picked(i) ? 'c' : 'g', fill: picked(i) ? 0.4 : 0.22, w: 1.4 }));
      if (i > o.from) {
        /* 前の高さを点線でのばし、そこから上がった分・下がった分を矢印で見せる */
        const yp = this.y(hs[i - 1]),
          d = ds[i - 1];
        if (this.style === 'path') els.push(seg(`p${i}`, at(this.x(i - 1), yp), at(x, y), { w: 2.4, pen: 'k', o: 0.75 }));
        els.push(seg(`c${i}`, at(this.x(i - 1) + (this.style === 'bar' ? bw / 2 : 6), yp), at(x + bw / 2, yp), { pen: 'g', w: 1.2, dash: true }));
        if (d) els.push(seg(`a${i}`, at(x + bw / 2 - 5, yp), at(x + bw / 2 - 5, y), { pen: penOf(d), w: 3, ends: '>', ...(o.hot === i - 1 ? { hot: true } : {}) }));
      }
      if (this.style === 'path') els.push(dotp(`b${i}`, at(x, y), { r: picked(i) ? 7 : 5, pen: picked(i) ? 'c' : 'k' }));
      const s = o.label(i);
      if (s) {
        /* 下がった所は、矢印とぶつからないように、内がわ（下）に書く */
        const down = i > o.from && ds[i - 1] < 0;
        els.push(txt(`h${i}`, at(x - (down && this.style === 'bar' ? 3 : 0), y + (down ? 13 : this.style === 'path' ? -16 : -12)), s, { size: fit(s, 14, slot - 2), bold: true, pen: picked(i) ? 'c' : 'k', halo: true }));
      }
    });
    return paper(els, B + 50, alt);
  }
}

/* ---- 時刻の帯（前の日・その日・次の日） ---- */

export interface TimePt {
  id: string;
  /** その日の0時からの時間。負なら前の日 */
  h: number;
  s: string;
  pen: Pen;
  hot?: boolean;
}
export function timeFig(vs: readonly number[], pts: readonly TimePt[], jump: { a: number; b: number; s: string; pen: Pen } | null, alt: string): Scene {
  let lo = Math.floor((Math.min(...vs) - 2) / 6) * 6,
    hi = Math.ceil((Math.max(...vs) + 2) / 6) * 6;
  lo = Math.min(lo, 0);
  hi = Math.max(hi, 24);
  const x = (h: number): number => 8 + ((h - lo) / (hi - lo)) * (PW - 16);
  const els: El[] = [];
  const DAY: [number, string, Pen][] = [
    [-24, '前の日', 'd'],
    [0, 'その日', 'b'],
    [24, '次の日', 'c'],
  ];
  for (const [d, name, pen] of DAY) {
    const a = Math.max(lo, d),
      b = Math.min(hi, d + 24);
    if (b <= a) continue;
    els.push(boxAt(`day${d}`, x(a), 72, x(b) - x(a), 20, { pen, fill: 0.18, line: false, enter: 'none' }));
    if (x(b) - x(a) > 44) els.push(txt(`dn${d}`, at((x(a) + x(b)) / 2, 122), name, { size: 13, bold: true, pen, enter: 'none' }));
  }
  els.push(seg('ax', at(x(lo) - 4, 92), at(PW - 2, 92), { w: 2, ends: '>', enter: 'none' }));
  for (let h = lo; h <= hi; h += 3) {
    const big = h % 6 === 0,
      mid = h % 24 === 0;
    els.push(seg(`t${h}`, at(x(h), mid ? 70 : big ? 87 : 89), at(x(h), 96), { w: mid ? 2.2 : 1.2, pen: mid ? 'k' : 'g', enter: 'none' }));
    if (big && h < hi) els.push(txt(`tn${h}`, at(x(h), 105), String(((h % 24) + 24) % 24), { size: 11.5, pen: mid ? 'k' : 'g', bold: mid, enter: 'none' }));
  }
  if (jump && jump.a !== jump.b) {
    els.push(seg('jp', at(x(jump.a), 62), at(x(jump.b), 62), { pen: jump.pen, w: 3, ends: '>' }));
    /* 矢印が短いと、ことばが2本のたての線にかかる。そのときは、矢印の横のあいた所に書く */
    const w = wpx(jump.s, 13.5),
      l = Math.min(x(jump.a), x(jump.b)),
      r = Math.max(x(jump.a), x(jump.b)),
      side = r - l < w + 10 ? (l > w + 10 ? 'r' : 'l') : 'c';
    els.push(txt('jpt', side === 'c' ? at((l + r) / 2, 51) : at(side === 'r' ? l - 8 : r + 8, 60), jump.s, { pen: jump.pen, size: 13.5, bold: true, anchor: side }));
  }
  pts.forEach((p, i) => {
    const w = wpx(p.s, 14) / 2 + 2,
      y = i ? 30 : 11;
    els.push(seg(`${p.id}-l`, at(x(p.h), y + 9), at(x(p.h), 82), { w: 1.2, pen: p.pen, o: 0.6, enter: 'fade' }));
    els.push(dotp(p.id, at(x(p.h), 82), { pen: p.pen, r: 6, ...(p.hot ? { hot: true } : {}) }));
    els.push(txt(`${p.id}-n`, at(Math.min(PW - w, Math.max(w, x(p.h))), y), p.s, { pen: p.pen, size: 14, bold: true, box: true }));
  });
  return paper(els, 132, alt, (id) => id === 'jpt');
}

/* ---- 数の集まり（自然数・整数・数全体） ---- */

export type Zone = 'nat' | 'int' | 'num';
export interface Ball {
  id: string;
  s: string;
  /** null は、まだ分けていない（下にならべる） */
  zone: Zone | null;
  hot?: boolean;
  /** うすくする（いま見ていない数） */
  dim?: boolean;
}
const ZONE: Record<Zone, { x: number; y: number; w: number; cols: number }> = {
  nat: { x: 26, y: 96, w: 40, cols: 3 },
  int: { x: 152, y: 58, w: 42, cols: 2 },
  num: { x: 238, y: 26, w: 43, cols: 2 },
};
export function setFig(balls: readonly Ball[], o: { on?: Zone | null; tray?: boolean; out?: boolean }, alt: string): Scene {
  const els: El[] = [];
  const zone = (z: Zone, x: number, y: number, w: number, h: number, name: string, pen: Pen): void => {
    const on = o.on === z;
    els.push(boxAt(`z-${z}`, x, y, w, h, { pen, fill: on ? 0.2 : 0.07, w: on ? 3 : 1.8, enter: 'none', ...(on ? { hot: true } : {}) }));
    els.push(txt(`zn-${z}`, at(x + 8, y + 13), name, { pen, size: 13.5, bold: true, anchor: 'l', enter: 'none' }));
  };
  zone('num', 1, 1, PW - 2, 186, '数全体', 'g');
  zone('int', 10, 26, 222, 152, '整数', 'b');
  zone('nat', 20, 64, 124, 106, '自然数', 'a');
  const used: Record<string, number> = {};
  const tray = balls.filter((b) => !b.zone).length ? balls.length : 0;
  balls.forEach((b, i) => {
    let x: number, y: number;
    if (b.zone) {
      const Z = ZONE[b.zone],
        k = (used[b.zone] = (used[b.zone] ?? -1) + 1);
      x = Z.x + Z.w * ((k % Z.cols) + 0.5) - 3;
      y = Z.y + 32 * Math.floor(k / Z.cols) + (b.zone === 'num' ? 8 : 0);
    } else {
      x = ((i + 0.5) * PW) / tray;
      y = 208;
    }
    const pen: Pen = b.s === '0' ? 'k' : /^-/.test(b.s) ? 'e' : 'a';
    els.push(txt(b.id, at(x, y), b.s, { pen, size: fit(b.s, 15.5, 39), bold: true, ...(b.hot ? { hot: true } : {}), ...(b.dim ? { o: 0.28 } : {}) }));
  });
  return paper(els, o.tray ? 228 : 190, alt);
}

/** 四則がいつもできるか、の表。cells は [行（数の集まり）][＋ − × ÷] */
export function setTable(cells: readonly (readonly (string | null)[])[], hot: [number, number] | null, alt: string): Scene {
  const mark = (s: string | null, r: number, c: number): { v: string; pen: Pen; bold: boolean; fill?: Pen } => ({
    v: s ?? '',
    pen: s === '○' ? 'a' : 'e',
    bold: true,
    ...(hot && hot[0] === r && hot[1] === c ? { fill: 'b' as Pen } : {}),
  });
  const t = table('st', [['', '加法 +', '減法 −', '乗法 ×', '除法 ÷'].map((s) => (s ? `"${s}"` : '')), ...['自然数', '整数', '数全体'].map((n, r) => [n, ...cells[r].map((s, c) => (s === null ? null : mark(s, r, c)))])], { head: 'both', rowH: 36, size: 14.5, cols: [1.15, 1, 1, 1, 1] });
  return paper(t.els, t.h, alt);
}

/* ---- 魔方陣 ---- */

const CELL = 50;
export function magicFig(g: readonly (string | null)[], o: { given: readonly boolean[]; line?: readonly number[]; line2?: readonly number[]; hot?: number; note?: string; mark?: Record<number, string> }, alt: string): Scene {
  const x0 = (PW - 3 * CELL) / 2,
    y0 = o.note === undefined ? 6 : 34;
  const els: El[] = [];
  const cell = (i: number): [number, number] => [x0 + (i % 3) * CELL, y0 + Math.floor(i / 3) * CELL];
  for (let i = 0; i < 9; i++) {
    const [x, y] = cell(i),
      in1 = o.line?.includes(i),
      in2 = o.line2?.includes(i);
    if (in1) els.push(boxAt(`f${i}`, x + 2, y + 2, CELL - 4, CELL - 4, { pen: 'b', fill: 0.22, line: false }));
    if (in2) els.push(boxAt(`g${i}`, x + 5, y + 5, CELL - 10, CELL - 10, { pen: 'd', fill: 0.2, line: false }));
  }
  for (let i = 0; i <= 3; i++)
    els.push(seg(`h${i}`, at(x0, y0 + i * CELL), at(x0 + 3 * CELL, y0 + i * CELL), { w: i % 3 ? 1.4 : 2.4, enter: 'none' }), seg(`v${i}`, at(x0 + i * CELL, y0), at(x0 + i * CELL, y0 + 3 * CELL), { w: i % 3 ? 1.4 : 2.4, enter: 'none' }));
  g.forEach((s, i) => {
    const [x, y] = cell(i),
      m = s ?? o.mark?.[i];
    if (!m) return;
    els.push(txt(`n${i}`, at(x + CELL / 2, y + CELL / 2), m, { size: fit(m, 20, CELL - 8), bold: true, pen: s === null ? 'd' : o.given[i] ? 'k' : 'c', ...(o.hot === i ? { hot: true } : {}) }));
  });
  if (o.note) els.push(txt('note', at(PW / 2, 14), o.note, { size: 15.5, bold: true, pen: 'b' }));
  return paper(els, y0 + 3 * CELL + 6, alt);
}

/* ---- 符号のカード（積・商・累乗の符号） ---- */

/** かける数を1枚ずつのカードにして、赤（負）が何枚あるかを数える */
export function cardsFig(fs: readonly { s: string; neg: boolean | null }[], res: { s: string; neg: boolean | null } | null, alt: string): Scene {
  const n = fs.length,
    w = Math.min(62, (PW - 20) / n - 12),
    gap = 20,
    x0 = (PW - (n * w + (n - 1) * gap)) / 2;
  const els: El[] = [];
  fs.forEach((f, i) => {
    const x = x0 + i * (w + gap),
      pen: Pen = f.neg === null ? 'g' : f.neg ? 'e' : 'a';
    els.push(boxAt(`c${i}`, x, 8, w, 66, { pen, fill: 0.16, w: 2 }), txt(`cs${i}`, at(x + w / 2, 28), f.s, { size: fit(f.s, 20, w - 6), pen, bold: true }));
    if (f.neg !== null) els.push(txt(`cg${i}`, at(x + w / 2, 57), f.neg ? '-' : '+', { size: 24, pen, bold: true }));
    if (i) els.push(txt(`cx${i}`, at(x - gap / 2, 41), '×', { size: 16, pen: 'g' }));
  });
  if (res) {
    const pen: Pen = res.neg === null ? 'g' : res.neg ? 'e' : 'a';
    els.push(seg('ra', at(PW / 2, 80), at(PW / 2, 98), { pen: 'g', w: 2.4, ends: '>' }), txt('rs', at(PW / 2, 116), res.s, { size: 17, pen, bold: true, hot: true }));
  }
  return paper(els, 130, alt);
}

/* ---- 一の位の輪 ---- */

/** digits はくり返す一の位。at0 は、くり返しが始まる回。shown は見せる数、hot は光らせる位置 */
export function ringFig(digits: readonly number[], o: { shown: number; hot?: number; times?: readonly string[]; mid?: string }, alt: string): Scene {
  const n = digits.length,
    cx = PW / 2,
    cy = 92,
    R = 58;
  const pos = (i: number): [number, number] => {
    const a = Math.PI / 2 - (2 * Math.PI * i) / n;
    return n === 1 ? [cx, cy] : [cx + R * 1.25 * Math.cos(a), cy - R * Math.sin(a)];
  };
  const els: El[] = [];
  const c = (p: readonly [number, number]): ReturnType<typeof at> => at(p[0], p[1]);
  digits.forEach((_, i) => {
    if (n === 1 || i >= o.shown) return;
    const a = pos(i),
      b = pos((i + 1) % n),
      L = Math.hypot(b[0] - a[0], b[1] - a[1]),
      ux = (b[0] - a[0]) / L,
      uy = (b[1] - a[1]) / L,
      off = n === 2 ? 8 : 0;
    if (i + 1 < o.shown || o.shown > n || i + 1 === n)
      if (i + 1 < n || o.shown > n) els.push(seg(`e${i}`, at(a[0] + ux * 21 - uy * off, a[1] + uy * 21 + ux * off), at(b[0] - ux * 23 - uy * off, b[1] - uy * 23 + ux * off), { pen: 'd', w: 2.4, ends: '>' }));
  });
  if (n === 1 && o.shown > 1) els.push(arc('e0', at(cx, cy - 30), 17, -40, 220, { pen: 'd', w: 2.4 }));
  digits.forEach((d, i) => {
    if (i >= o.shown) return;
    const p = pos(i),
      hot = o.hot === i;
    els.push(circ(`k${i}`, c(p), 18, { pen: hot ? 'c' : 'a', fill: hot ? 0.4 : 0.14, w: hot ? 3 : 1.8, ...(hot ? { hot: true } : {}) }), txt(`kd${i}`, c(p), String(d), { size: 20, bold: true, pen: hot ? 'c' : 'k' }));
    const t = o.times?.[i];
    if (t) {
      const side = n === 1 ? 0 : i === 0 ? 0 : i === n / 2 ? 0 : i < n / 2 ? 1 : -1;
      const y = n === 1 ? p[1] + 30 : side ? p[1] : i === 0 ? p[1] - 27 : p[1] + 28;
      els.push(txt(`kt${i}`, at(p[0] + side * 24, y), t, { size: 12.5, pen: hot ? 'c' : 'g', anchor: side > 0 ? 'l' : side < 0 ? 'r' : 'c', bold: hot }));
    }
  });
  if (o.mid && n > 1) els.push(txt('mid', at(cx, cy), o.mid, { size: 13, pen: 'd', bold: true }));
  return paper(els, 186, alt);
}
