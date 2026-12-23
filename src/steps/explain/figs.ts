/* 図：棒（連続する数）、組のドット（偶数・奇数・余り）、かけ算の面積、十の棒と一のタイル（2けたの数）、位のタイル（3・4けた）、カレンダー。
 *
 * どの図も「文字の部分 = 青（1つめ）・緑（2つめ）」「数の部分 = だいだい」。式の項の札と、同じ色の組み合わせにしてある。
 * 同じ id の部品は、次の図へすべって動く。だから、段階（stage）を変えるだけで「ならす」「くっつける」動きになる。 */
import { at, boxAt as box, paper, PW } from '../../figure/chart.ts';
import { dotp, seg, txt, type El, type Pen, type Scene } from '../../figure/scene.ts';
import { mWidth, mx } from '../../math/m.ts';

/** 幅に合わせた文字の大きさ */
export const fitSize = (v: string, w: number, max = 15): number => Math.max(9.5, Math.min(max, (w - 3) / Math.max(0.6, mWidth(mx(v)))));

/* ---- 棒 ---- */

export interface BarsOpt {
  k: number;
  /** となりとの差 */
  step: number;
  /** いちばん小さい数の、青い部分からの +□（真ん中を n とおくときは負） */
  off: number;
  /** 青い部分に書く字 */
  base: string;
  /** 棒の上の字 */
  tops: readonly string[];
  stage: 'up' | 'level' | 'pair';
  /** 明るくする棒（省くと全部） */
  only?: readonly number[];
  alt: string;
}
const HB = 62,
  FLOOR = 152;
export function bars(o: BarsOpt): Scene {
  const { k, step, off, stage } = o;
  const els: El[] = [];
  const units = Array.from({ length: k }, (_, i) => off + step * i);
  const top = Math.max(1, units[k - 1]);
  const sel = o.only ?? units.map((_, i) => i);
  const lit = (i: number): boolean => sel.includes(i);
  let hb = HB,
    u = Math.min(13, 68 / Math.max(top, 1 + step * (k - 1)));
  const slot = PW / Math.max(k, 3);
  const bw = Math.min(58, slot - 8);
  const x0 = (PW - slot * k) / 2;
  const cx = (i: number): number => x0 + slot * (i + 0.5);
  /* その列の、p 番目の +1 の置き場所（床からの高さ） */
  const unit = (id: string, x: number, bottom: number, p: number, o1: Partial<{ pen: Pen; o: number; dash: boolean; fill: number }> = {}): El =>
    box(id, x - bw / 2, bottom - hb - (p + 1) * u, bw, u, { pen: 'b', fill: 0.42, w: 1, enter: 'none', ...o1 });
  const ghost = (i: number, p: number): El => box(`g${i}_${p}`, cx(i) - bw / 2, FLOOR - hb - (p + 1) * u, bw, u, { pen: 'g', fill: 0, w: 1, dash: true, enter: 'fade' });

  if (stage === 'pair') {
    /* 小さい棒の上に、大きい棒をのせて、同じ高さの組にする */
    const n = k / 2,
      tot = units[0] + units[k - 1];
    hb = 40;
    u = Math.min(12, 46 / Math.max(1, tot));
    const s2 = PW / Math.max(n, 2),
      xx = (PW - s2 * n) / 2;
    const w2 = 58;
    for (let i = 0; i < k; i++) {
      const hi = i >= n,
        pi = hi ? k - 1 - i : i;
      const x = xx + s2 * (pi + 0.5);
      const low = hb + units[pi] * u;
      const bot = FLOOR - (hi ? low : 0);
      els.push(box(`c${i}`, x - w2 / 2, bot - hb, w2, hb, { pen: 'a', fill: hi ? 0.32 : 0.2, w: 1.4, enter: 'none' }));
      els.push(txt(`b${i}`, at(x, bot - hb / 2), o.base, { pen: 'a', size: fitSize(o.base, w2) }));
      for (let p = 0; p < units[i]; p++) els.push(box(`u${i}_${p}`, x - w2 / 2, bot - hb - (p + 1) * u, w2, u, { pen: 'b', fill: 0.42, w: 1, enter: 'none' }));
      if (!hi) els.push(txt(`t${i}`, at(x, FLOOR - low - hb - units[k - 1 - i] * u - 11), o.tops[i] ?? '', { size: 14, bold: true }));
    }
  } else {
    const avg = stage === 'level' ? off + (step * (sel[0] + sel[sel.length - 1])) / 2 : 0;
    for (let i = 0; i < k; i++) {
      const o1 = lit(i) ? undefined : 0.22;
      const lvl = stage === 'level' && lit(i);
      const low = Math.min(0, units[i]);
      const h = hb + low * u;
      els.push(box(`c${i}`, cx(i) - bw / 2, FLOOR - h, bw, h, { pen: 'a', fill: 0.22, w: 1.4, enter: 'none', ...(o1 ? { o: o1 } : {}) }));
      els.push(txt(`b${i}`, at(cx(i), FLOOR - Math.min(h, hb) / 2), o.base, { pen: 'a', size: fitSize(o.base, bw), ...(o1 ? { o: o1 } : {}) }));
      if (low < 0 && !lvl) for (let p = low; p < 0; p++) els.push(ghost(i, p));
      for (let p = 0; p < units[i]; p++) {
        /* ならすとき：平均より上の分は、反対がわの低い棒へ引っこす */
        const goes = lvl && p >= avg;
        const j = goes ? sel[sel.length - 1] + sel[0] - i : i;
        const q = goes ? units[j] + (p - avg) : p;
        els.push(unit(`u${i}_${p}`, cx(j), FLOOR, q, { ...(o1 ? { o: o1 } : {}), ...(goes ? { fill: 0.75 } : {}) }));
      }
      const hTop = lvl ? hb + avg * u : hb + units[i] * u;
      els.push(txt(`t${i}`, at(cx(i), FLOOR - hTop - 11), o.tops[i] ?? '', { size: fitSize(o.tops[i] || 'n', slot - 1, 15), bold: true, ...(o1 ? { o: o1 } : {}) }));
      if (lvl && avg < 0) for (let p = avg; p < 0; p++) els.push(ghost(i, p));
    }
    if (stage === 'level') els.push(seg('lv', at(4, FLOOR - hb - avg * u), at(PW - 4, FLOOR - hb - avg * u), { pen: 'e', dash: true, w: 1.6 }));
  }
  els.push(seg('fl', at(2, FLOOR), at(PW - 2, FLOOR), { pen: 'g', w: 2, enter: 'none' }));
  return paper(els, FLOOR + 4, o.alt);
}

/* ---- 組のドット ---- */

export interface Num {
  id: 'a' | 'b';
  /** 組の数。文字なら「…」をはさむ */
  cols: number | string;
  /** 余り */
  r: number;
  /** 右に書く字 */
  t?: string;
}
const penOf = (id: string): Pen => (id === 'a' ? 'a' : 'c');
/** たてに q 個で1組。two は上下にならべる、sum は横につなげる、dif は、ひいた残り */
export function blocks(q: number, ns: readonly Num[], stage: 'two' | 'sum' | 'dif', alt: string, o: { left?: string; carry?: boolean; join?: string } = {}): Scene {
  const els: El[] = [];
  const two = stage === 'two';
  const gap = Math.min(18, (two && ns.length > 1 ? 66 : 92) / q);
  const sw = two ? 29 : 22;
  const r = Math.min(6.5, gap * 0.4);
  const bh = q * gap;
  const y0 = 6;
  const wOf = (n: Num): number => (typeof n.cols === 'number' ? n.cols : 5) * sw;
  /** 組のならび（左上 x,y）。返すのは、右はしの x */
  const region = (n: Num, x: number, y: number, op?: number): number => {
    const w = wOf(n),
      pen = penOf(n.id),
      m = op ? { o: op } : {};
    if (w) els.push(box(`${n.id}r`, x, y, w, bh, { pen, fill: 0.13, w: 1.2, enter: 'fade', ...m }));
    const slots = typeof n.cols === 'number' ? Array.from({ length: n.cols }, (_, i) => i) : [0, 1, 2, 4];
    for (const c of slots) {
      if (q <= 9) els.push(box(`${n.id}g${c}`, x + c * sw + 2.5, y + 2, sw - 5, bh - 4, { pen, fill: 0.16, line: false, enter: 'fade', ...m }));
      for (let i = 0; i < q; i++) els.push(dotp(`${n.id}${c}_${i}`, at(x + (c + 0.5) * sw, y + (i + 0.5) * gap), { pen, r, enter: 'fade', ...m }));
    }
    if (typeof n.cols === 'string') els.push(txt(`${n.id}d`, at(x + 3.5 * sw, y + bh / 2), '"…"', { pen, size: 16, ...m }));
    return x + w;
  };
  const extra = (id: string, i: number, x: number, y: number, k: number): void => {
    /* k 番目の余りの置き場所（たてに q 個ずつ） */
    els.push(dotp(`x${id}${i}`, at(x + (Math.floor(k / q) + 0.5) * sw + (o.join && k >= q ? 7 : 0), y + ((k % q) + 0.5) * gap), { pen: 'b', r, enter: 'fade' }));
  };
  const lab = (id: string, x: number, y: number, v: string, pen: Pen): void => {
    els.push(txt(id, at(x, y), v, { pen, size: 15, bold: true }));
  };
  let h = 0;
  if (two) {
    ns.forEach((n, i) => {
      const y = y0 + i * (bh + 34);
      const x = region(n, 6, y);
      for (let k = 0; k < n.r; k++) extra(n.id, k, x + 5, y, k);
      if (typeof n.cols === 'string') lab(`${n.id}l`, 6 + wOf(n) / 2, y + bh + 12, `"${q}個の組が "${n.cols}" 組"`, penOf(n.id));
      else if (n.cols) lab(`${n.id}l`, 6 + wOf(n) / 2, y + bh + 12, `${q}×${n.cols}`, penOf(n.id));
      if (n.r) lab(`${n.id}m`, x + 5 + sw / 2, y + bh + 12, `${n.r}`, 'b');
      if (n.t) els.push(txt(`${n.id}t`, at(PW - 8, y + bh / 2), n.t, { size: fitSize(n.t, 96, 19), anchor: 'r', bold: true }));
      h = y + bh + 22;
    });
  } else if (stage === 'sum') {
    const [a, b] = ns;
    const y = y0 + 12;
    const xa = region(a, 4, y);
    const xb = region(b, xa + 3, y);
    const s = a.r + b.r;
    const xe = xb + 7;
    if (s >= q && o.carry !== false) els.push(box('car', xe + 1, y - 2, sw - 2, bh + 4, { pen: 'd', fill: 0.18, w: 2, hot: true }));
    for (let k = 0; k < a.r; k++) extra('a', k, xe, y, k);
    for (let k = 0; k < b.r; k++) extra('b', k, xe, y, a.r + k);
    const num = (n: Num): string => (typeof n.cols === 'string' ? `"${''}"${q}${n.cols}` : `${q}×${n.cols}`);
    if (o.join) {
      /* くくったあと：全部の組を、1つのまとまりとして見せる */
      const w = xb + (s >= q ? sw + 8 : 0) - 4;
      els.push(box('jr', 1, y - 4, w + 6, bh + 8, { pen: 'd', w: 2, hot: true, enter: 'draw' }));
      lab('jl', 4 + w / 2, y + bh + 17, `"${q}個の組が "${o.join}" 組"`, 'd');
      const t = mod(s, q);
      if (t) lab('xl', xe + sw * (s >= q ? 1.5 : 0.5) + (s >= q ? 7 : 4), y + bh + 17, `${t}`, 'b');
      return paper(els, y + bh + 30, alt);
    }
    if (wOf(a)) lab('al', 4 + wOf(a) / 2, y + bh + 13, num(a), 'a');
    if (wOf(b)) lab('bl', xa + 3 + wOf(b) / 2, y + bh + 13, num(b), 'c');
    if (s >= q) {
      lab('cl', xe + sw / 2, y + bh + 13, `${q}`, 'd');
      if (s > q) lab('xl', xe + sw * 1.5, y + bh + 13, `${s - q}`, 'b');
    } else if (s) lab('xl', xe + sw / 2, y + bh + 13, `${s}`, 'b');
    h = y + bh + 24;
  } else {
    /* ひいた残り：うしろの分をうすくする */
    const [a, b] = ns;
    const y = y0 + 12;
    const t = mod(a.r - b.r, q);
    const xa = region(a, 4, y);
    for (let k = 0; k < t; k++) extra('a', k, xa + 5, y, k);
    const xb = xa + (t ? sw + 12 : 8);
    region(b, xb, y, 0.3);
    els.push(seg('cut', at(xb - 2, y + bh + 2), at(xb + wOf(b) + 2, y - 2), { pen: 'e', w: 2.4 }));
    lab('al', 4 + wOf(a) / 2, y + bh + 13, `${o.left ?? 'm-n'}" 組"`, 'a');
    if (t) lab('xl', xa + 5 + sw / 2, y + bh + 13, `${t}`, 'b');
    lab('bl', xb + wOf(b) / 2 + 8, y + bh + 13, '"ひいた分"', 'e');
    h = y + bh + 24;
  }
  return paper(els, h, alt);
}
const mod = (a: number, q: number): number => ((a % q) + q) % q;

/** かけ算の面積。(q m+r1)×(q' n+r2) を、たてよこに切る */
export function prodFig(o: { w: [string, number]; h: [string, number]; stage: 0 | 1 | 2; name: string; corner?: string; alt: string }): Scene {
  const els: El[] = [];
  const X = 62,
    Y = 24,
    W = o.w[1] ? 178 : 224,
    H = o.h[1] ? 84 : 112,
    we = o.w[1] ? 54 : 0,
    he = o.h[1] ? 34 : 0;
  const cut = o.stage >= 1,
    two = o.stage >= 2;
  /* よこ・たての両方に余りがあるときは、左の列をまるごと1つと見る（2m×(2n+1) のまま使うので、切らない）。
   * 余りがたてだけのときは、よこに切る */
  const low = !!he && !we && cut;
  els.push(box('p1', X, Y, W, H + (low ? 0 : he), { pen: 'a', fill: cut ? 0.2 : 0.1, w: 1.6, enter: 'none' }));
  if (low) els.push(box('p1b', X, Y + H, W, he, { pen: 'c', fill: 0.2, w: 1.6, enter: 'fade' }));
  if (we) els.push(box('p2', X + W, Y, we, H + (two ? 0 : he), { pen: two ? 'c' : cut ? 'c' : 'a', fill: cut ? 0.2 : 0.1, w: 1.6, enter: 'none' }));
  if (we && he && two) els.push(box('p3', X + W, Y + H, we, he, { pen: 'b', fill: 0.4, w: 2, hot: true }));
  els.push(txt('w1', at(X + W / 2, Y - 11), o.w[0], { pen: 'a', bold: true }));
  if (we) els.push(txt('w2', at(X + W + we / 2, Y - 11), `${o.w[1]}`, { pen: 'b', bold: true }));
  els.push(txt('h1', at(X - 8, Y + H / 2), o.h[0], { pen: 'c', bold: true, anchor: 'r' }));
  if (he) els.push(txt('h2', at(X - 8, Y + H + he / 2), `${o.h[1]}`, { pen: 'b', bold: true, anchor: 'r' }));
  if (two || (cut && !(we && he))) {
    els.push(txt('n1', at(X + W / 2, Y + (low ? H : H + he) / 2), `"${o.name}"`, { pen: 'a', size: 14 }));
    if (we) els.push(txt('n2', at(X + W + we / 2, Y + H / 2 - 8), `"${o.name.slice(0, -2)}"`, { pen: 'c', size: 12 }), txt('n4', at(X + W + we / 2, Y + H / 2 + 8), '"倍数"', { pen: 'c', size: 12 }));
    if (low) els.push(txt('n5', at(X + W / 2, Y + H + he / 2), `"${o.name}"`, { pen: 'c', size: 14 }));
    if (we && he) els.push(txt('n3', at(X + W + we / 2, Y + H + he / 2), o.corner ?? `${o.w[1] * o.h[1]}`, { pen: 'b', bold: true }));
  }
  return paper(els, Y + H + he + 6, o.alt);
}

/* ---- 十の棒と、一のタイル ---- */

/** 2けたの数。a 本の「10の棒」と b 個の「1のタイル」。
 *  one 1つだけ、two 入れかえた数とならべる、sum 11 の棒、dif 9 の棒どうしでひく、ds 各位の数の和をひく */
export function sticks(a: number, b: number, stage: 'one' | 'two' | 'sum' | 'dif' | 'ds', o: { ta?: string; tb?: string; ta2?: string; tb2?: string; alt?: string } = {}): Scene {
  const els: El[] = [];
  const u = stage === 'dif' ? 7.2 : 10;
  const w = 10,
    sp = 13;
  /* 棒は、目もりをつけて「1が10個」と分かるようにする */
  const stick = (id: string, x: number, bottom: number, n: number, pen: Pen, op?: number): void => {
    const m = op ? { o: op } : {};
    els.push(box(id, x, bottom - n * u, w, n * u, { pen, fill: 0.24, w: 1.3, enter: 'fade', ...m }));
    els.push({ k: 'grid', id: `${id}g`, box: { x0: x, x1: x + w, y0: -bottom, y1: -(bottom - n * u) }, sx: w, sy: u, pen, o: op ?? 0.55, enter: 'fade' } as El);
  };
  const tile = (id: string, x: number, bottom: number, pen: Pen, op?: number): void => {
    els.push(box(id, x, bottom - u, w, u, { pen, fill: 0.6, w: 1.3, enter: 'fade', ...(op ? { o: op } : {}) }));
  };
  const lab = (id: string, x: number, y: number, v: string, pen: Pen): void => {
    els.push(txt(id, at(x, y), v, { pen, size: 15, bold: true }));
  };
  const B = 112;
  const ta = o.ta ?? '10a',
    tb = o.tb ?? 'b';
  let h = B + 24;
  if (stage === 'one' || stage === 'two') {
    const wide = (n: number): number => Math.max(34, n * sp);
    const w1 = wide(a) + 34,
      w2 = stage === 'two' ? wide(b) + 34 : 0;
    const x0 = (PW - w1 - w2 - (w2 ? 18 : 0)) / 2;
    for (let i = 0; i < a; i++) stick(`p${i}`, x0 + i * sp, B, 10, 'a');
    for (let i = 0; i < b; i++) tile(`q${i}`, x0 + wide(a) + 10, B - i * (u + 1), 'c');
    if (a) lab('la', x0 + (a * sp) / 2, B + 13, ta, 'a');
    if (b) lab('lb', x0 + wide(a) + 16, B + 13, tb, 'c');
    if (stage === 'two') {
      const x2 = x0 + w1 + 18;
      els.push(seg('mid', at(x2 - 10, 4), at(x2 - 10, B + 16), { pen: 'g', dash: true, w: 1.4 }));
      for (let i = 0; i < b; i++) stick(`r${i}`, x2 + i * sp, B, 10, 'c');
      for (let i = 0; i < a; i++) tile(`s${i}`, x2 + wide(b) + 10, B - i * (u + 1), 'a');
      if (b) lab('lc', x2 + (b * sp) / 2, B + 13, o.ta2 ?? '10b', 'c');
      if (a) lab('ld', x2 + wide(b) + 16, B + 13, o.tb2 ?? 'a', 'a');
    }
  } else if (stage === 'sum') {
    const gap = a && b ? 22 : 0,
      x0 = (PW - (a + b) * sp - gap) / 2;
    for (let i = 0; i < a; i++) {
      stick(`p${i}`, x0 + i * sp, B + 4, 10, 'a');
      tile(`s${i}`, x0 + i * sp, B + 4 - 10 * u, 'a');
    }
    const x2 = x0 + a * sp + gap;
    for (let i = 0; i < b; i++) {
      stick(`r${i}`, x2 + i * sp, B + 4, 10, 'c');
      tile(`q${i}`, x2 + i * sp, B + 4 - 10 * u, 'c');
    }
    if (a) lab('la', x0 + (a * sp) / 2, B + 17, `11${o.ta ?? 'a'}`, 'a');
    if (b) lab('lb', x2 + (b * sp) / 2, B + 17, `11${o.tb ?? 'b'}`, 'c');
    h = B + 28;
  } else if (stage === 'dif') {
    /* 上に 9 の棒 a 本、下に 9 の棒 b 本。同じ数ずつ、組にして消す */
    const m = Math.min(a, b),
      x0 = 78;
    const y1 = 70,
      y2 = 146;
    for (let i = 0; i < a; i++) stick(`p${i}`, x0 + i * (sp + 4), y1, 9, 'a', i < m ? 0.28 : undefined);
    for (let i = 0; i < b; i++) stick(`r${i}`, x0 + i * (sp + 4), y2, 9, 'c', i < m ? 0.28 : undefined);
    els.push(txt('la', at(x0 - 12, y1 - 32), o.ta ?? '9a', { pen: 'a', bold: true, anchor: 'r' }));
    els.push(txt('lb', at(x0 - 12, y2 - 32), o.tb ?? '9b', { pen: 'c', bold: true, anchor: 'r' }));
    for (let i = 0; i < m; i++) els.push(seg(`z${i}`, at(x0 + i * (sp + 4) + w / 2, y1 - 30), at(x0 + i * (sp + 4) + w / 2, y2 - 34), { pen: 'e', w: 1.5, o: 0.7 }));
    if (a !== b) {
      const n = Math.abs(a - b),
        yy = a > b ? y1 : y2;
      els.push(txt('lr', at(x0 + (m + n) * (sp + 4) + 8, yy - 32), `"残り "${n}" 本"`, { pen: 'e', bold: true, size: 13, anchor: 'l' }));
    }
    h = y2 + 6;
  } else {
    const x0 = (PW - a * sp - 70) / 2;
    for (let i = 0; i < a; i++) {
      stick(`p${i}`, x0 + i * sp, B, 9, 'a');
      tile(`s${i}`, x0 + i * sp, B - 9 * u - 3, 'e', 0.35);
    }
    for (let i = 0; i < b; i++) tile(`q${i}`, x0 + a * sp + 28, B - i * (u + 1), 'e', 0.35);
    lab('la', x0 + (a * sp) / 2, B + 13, o.ta ?? '9a', 'a');
    if (b) lab('lb', x0 + a * sp + 34, B + 13, '"ひいた分"', 'e');
  }
  return paper(els, h, o.alt ?? `10 の棒 ${a} 本と、1 のタイル ${b} 個の図`);
}

/* ---- 位のタイル（3・4けた） ---- */

/** 位ごとのタイル。ds は上の位から。stage: 0 ならべる、1 「99と1」に分ける、2 1 だけを下に集める */
export function placeTiles(ds: readonly number[], stage: 0 | 1 | 2, by: 9 | 3 | 4, alt: string): Scene {
  const els: El[] = [];
  const n = ds.length,
    cw = PW / n;
  const H = 9 * 14 + 4;
  let s = 0;
  const tot = ds.reduce((a, b) => a + b, 0);
  const uw = Math.min(16, (PW - 8) / Math.max(1, tot));
  ds.forEach((d, c) => {
    const v = 10 ** (n - 1 - c);
    const x = cw * c + cw / 2;
    els.push(txt(`h${c}`, at(x, 8), v === 1 ? '"一の位"' : v === 10 ? '"十の位"' : v === 100 ? '"百の位"' : '"千の位"', { size: 12, pen: 'g' }));
    for (let i = 0; i < d; i++) {
      const y = 18 + H - (i + 1) * 14;
      if (by === 4) {
        const ok = stage >= 1 && v >= 100;
        els.push(box(`t${c}_${i}`, x - 24, y, 48, 12, { pen: ok ? 'a' : stage >= 1 ? 'b' : 'k', fill: ok ? 0.28 : stage >= 1 ? 0.35 : 0.08, w: 1.2, enter: 'fade' }));
        els.push(txt(`v${c}_${i}`, at(x, y + 6), v >= 100 && stage >= 1 ? `4×${v / 4}` : `${v}`, { size: 10.5 }));
        continue;
      }
      if (v > 1) {
        els.push(box(`t${c}_${i}`, x - 26, y, stage ? 36 : 52, 12, { pen: stage ? 'a' : 'k', fill: stage ? 0.26 : 0.08, w: 1.2, enter: 'fade' }));
        els.push(txt(`v${c}_${i}`, at(stage ? x - 8 : x, y + 6), stage ? `${v - 1}` : `${v}`, { size: 10.5 }));
      }
      const ones = stage === 2 ? ([4 + s * uw, 18 + H + 12, uw - 1.5, 13] as const) : v > 1 ? ([x + 12, y, 14, 12] as const) : ([x - 7, y, 14, 12] as const);
      if (stage || v === 1) els.push(box(`o${c}_${i}`, ones[0], ones[1], ones[2], ones[3], { pen: stage ? 'b' : 'k', fill: stage ? 0.5 : 0.08, w: 1.1, enter: v === 1 ? 'fade' : 'pop' }));
      s++;
    }
  });
  els.push(seg('f', at(2, 19 + H), at(PW - 2, 19 + H), { pen: 'g', w: 1.6, enter: 'none' }));
  if (stage === 2) els.push(txt('sum', at(4, 18 + H + 37), `"1 のタイルが "${ds.join('+')}" 個"`, { pen: 'b', anchor: 'l', size: 14, bold: true }));
  return paper(els, 18 + H + (stage === 2 ? 48 : 6), alt);
}

/* ---- カレンダー・数の表 ---- */

export interface CalOpt {
  /** 1段の個数 */
  w: number;
  /** わくの中の、真ん中（2×2 のときは左上）からのずれ */
  offs: readonly number[];
  /** その数の位置 */
  c: number;
  /** 何を書くか：num 数、let 文字の式、flat ぜんぶ n */
  stage: 'num' | 'let' | 'flat';
  /** ますに書く字（let・flat のとき） */
  names?: readonly string[];
  /** ますの色 */
  pens?: readonly (Pen | undefined)[];
  alt: string;
}
/** カレンダーの1日の曜日（日曜から数えた位置）。7 のときだけ使う */
export const START = 3;
export const colOf = (n: number, w: number): number => (n - 1 + (w === 7 ? START : 0)) % w;
export const rowOf = (n: number, w: number): number => Math.floor((n - 1 + (w === 7 ? START : 0)) / w);
export function calFig(o: CalOpt): Scene {
  const { w, offs, c, stage } = o;
  const els: El[] = [];
  const cal = w === 7;
  const lead = cal ? START : 0;
  if (stage === 'num') {
    const cw = Math.min(44, PW / w),
      ch = 25,
      X = (PW - cw * w) / 2,
      top = cal ? 20 : 2;
    const r0 = cal ? 0 : Math.max(0, rowOf(c, w) - 2);
    const rows = 5;
    const set = new Set(offs.map((d) => c + d));
    if (cal) '日月火水木金土'.split('').forEach((d, i) => els.push(txt(`w${i}`, at(X + (i + 0.5) * cw, 9), d, { size: 12, pen: i === 0 ? 'e' : i === 6 ? 'a' : 'g' })));
    offs.forEach((d, i) => {
      const n = c + d;
      els.push(box(`f${i}`, X + colOf(n, w) * cw + 1, top + (rowOf(n, w) - r0) * ch + 1, cw - 2, ch - 2, { pen: o.pens?.[i] ?? 'b', fill: 0.3, w: 2, enter: 'fade' }));
    });
    for (let r = 0; r < rows; r++)
      for (let k = 0; k < w; k++) {
        const n = (r + r0) * w + k + 1 - lead;
        if (n < 1 || (cal && n > 31)) continue;
        const i = offs.indexOf(n - c);
        els.push(txt(i >= 0 ? `n${i}` : `d${n}`, at(X + (k + 0.5) * cw, top + (r + 0.5) * ch), `${n}`, { size: 14, ...(set.has(n) ? { bold: true } : { o: 0.55 }), enter: 'fade' }));
      }
    return paper(els, top + rows * ch + 2, o.alt);
  }
  /* わくの中だけを、大きくする */
  const pos = offs.map((d) => {
    let best: [number, number] = [0, 0];
    for (const r of [-1, 0, 1]) for (const k of [-1, 0, 1]) if (r * w + k === d && Math.abs(best[0]) + Math.abs(best[1]) === 0) best = [k, r];
    return best;
  });
  const xs = pos.map((p) => p[0]),
    ys = pos.map((p) => p[1]);
  const cw = 78,
    ch = 40;
  const x0 = PW / 2 - ((Math.max(...xs) + Math.min(...xs)) / 2 + 0.5) * cw,
    nr = Math.max(...ys) - Math.min(...ys) + 1,
    y0 = 6 + ((3 - nr) * ch) / 2 - Math.min(...ys) * ch;
  offs.forEach((_, i) => {
    const [k, r] = pos[i];
    els.push(box(`f${i}`, x0 + k * cw + 2, y0 + r * ch + 2, cw - 4, ch - 4, { pen: o.pens?.[i] ?? 'b', fill: 0.24, w: 2, enter: 'fade' }));
    els.push(txt(`n${i}`, at(x0 + (k + 0.5) * cw, y0 + (r + 0.5) * ch), o.names?.[i] ?? 'n', { size: 18, bold: true, enter: 'fade' }));
  });
  return paper(els, 3 * ch + 12, o.alt);
}
