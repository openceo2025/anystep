/* 平方根の図（その2）：小数点の移動・数の集まり・わり算とあまり・循環小数の差・真の値の範囲・素因数の組・2乗の数の数直線・整数部分の帯・丸太。 */
import { at, paper, PW } from '../../figure/chart.ts';
import { circ, curve, dotp, gridEl, poly, seg, txt, type El, type Pen, type Scene } from '../../figure/scene.ts';
import { mWidth, mx } from '../../math/m.ts';
import { axis, boxP, type Tick } from './figs.ts';

const fit = (v: string, w: number, size: number): number => Math.min(size, w / mWidth(mx(v)));

/* ---- 小数点の移動 ---- */

export interface Tape {
  id: string;
  /** 左の見出し（√2 など） */
  name: string;
  /** 数字のならび。小数点は digits の at 文字めのあと */
  digits: string;
  at: number;
  /** 小数点が動いた先（省くと、動かない） */
  to?: number;
  pen: Pen;
  /** とんだ数を書く文（「2けた」など） */
  note?: string;
}
/** 数字のますをならべて、小数点だけを動かす。moved が true なら動いたあと。たりない所には 0 が入る */
export function shiftFig(rows: readonly Tape[], moved: readonly boolean[], alt: string): Scene {
  const span = (r: Tape): [number, number] => {
    const to = r.to ?? r.at;
    return [Math.min(0, r.at - 1, to - 1), Math.max(r.digits.length, r.at, to)];
  };
  const lo = Math.min(...rows.map((r) => span(r)[0] - r.at)),
    hi = Math.max(...rows.map((r) => span(r)[1] - r.at));
  const head = 62;
  const cw = Math.min(31, (PW - head - 6) / (hi - lo));
  /* はじめの小数点を、上下の段でそろえる */
  const base = head + (PW - head - 4 - cw * (hi - lo)) / 2 - lo * cw;
  const els: El[] = [];
  rows.forEach((r, k) => {
    const y = 22 + k * 84,
      go = moved[k] && r.to !== undefined,
      p = go ? r.to! : r.at,
      X = (i: number): number => base + (i - r.at) * cw;
    const [a, b] = span(r);
    els.push(txt(`${r.id}n`, at(2, y + 17), r.name, { size: fit(r.name, 58, 17), pen: r.pen, bold: true, anchor: 'l' }));
    for (let i = a; i < b; i++) {
      const real = i >= 0 && i < r.digits.length;
      /* いまの小数点の位置で、書く必要のある 0 か（0.02 の 0、200 の 0） */
      const need = real ? (i < p ? true : true) : i >= p ? i < r.digits.length || i < p : i >= Math.min(p - 1, 0) && i < p;
      if (!real && !need) continue;
      els.push(boxP(`${r.id}b${i}`, X(i) + 1.5, y, cw - 3, 34, { pen: real ? r.pen : 'g', fill: real ? 0.13 : 0.05, w: real ? 1.6 : 1, dash: !real }));
      els.push(txt(`${r.id}d${i}`, at(X(i) + cw / 2, y + 17), real ? r.digits[i] : '0', { size: Math.min(19, cw * 0.72), pen: real ? r.pen : 'g', bold: real }));
    }
    /* 小数点。整数のときは、右はしに、うすく置く */
    const last = p >= r.digits.length;
    els.push(dotp(`${r.id}p`, at(X(p), y + 31), { pen: last ? 'g' : 'e', r: last ? 3 : 4.4, o: last && !go ? 0.6 : 1 }));
    if (go && r.to !== r.at) {
      const s = r.to! > r.at ? 1 : -1;
      for (let i = r.at; i !== r.to; i += s) {
        const x0 = X(i),
          x1 = X(i + s);
        els.push(curve(`${r.id}h${i}`, Array.from({ length: 9 }, (_, j) => at(x0 + ((x1 - x0) * j) / 8, y + 38 + 11 * Math.sin((Math.PI * j) / 8))), { pen: 'e', w: 1.7 }));
      }
      if (r.note) els.push(txt(`${r.id}t`, at((X(r.at) + X(r.to!)) / 2, y + 60), r.note, { size: 13, pen: 'e', bold: true }));
    }
  });
  return paper(els, rows.length * 84 + 8, alt);
}

/* ---- 有効数字 ---- */

/** 数字のます。keep 個めまでを有効数字として囲み、その次の数字を見て四捨五入する。
 *  st：0 ならべる、1 有効数字を囲む、2 四捨五入のあと、3 小数点を動かした所 */
export function sigFig(o: { digits: string; at: number; first: number; keep: number; next?: number; st: 0 | 1 | 2 | 3; hops: number; alt: string }): Scene {
  const n = o.digits.length,
    cw = Math.min(31, (PW - 8) / Math.max(n, 5)),
    x0 = (PW - cw * n) / 2,
    y = 44;
  const X = (i: number): number => x0 + i * cw;
  const els: El[] = [];
  for (let i = 0; i < n; i++) {
    const sig = i >= o.first && i < o.first + o.keep;
    const look = o.st >= 1 && sig;
    const gone = o.st >= 2 && i >= o.first + o.keep;
    els.push(boxP(`b${i}`, X(i) + 1.5, y, cw - 3, 38, { pen: look ? 'a' : o.st === 1 && i === o.next ? 'b' : 'g', fill: look ? 0.16 : 0.05, w: look ? 1.8 : 1, hot: o.st === 1 && i === o.next, o: i < o.first ? 0.5 : 1 }));
    els.push(txt(`d${i}`, at(X(i) + cw / 2, y + 19), o.digits[i], { size: Math.min(20, cw * 0.72), pen: look ? 'a' : o.st === 1 && i === o.next ? 'b' : gone || i < o.first ? 'g' : 'k', bold: look }));
  }
  if (o.st >= 1) {
    const a = X(o.first) + 2,
      b = X(o.first + o.keep) - 2;
    els.push(seg('br', at(a, y - 8), at(b, y - 8), { pen: 'a', w: 2 }), txt('bt', at(Math.max(38, Math.min(PW - 38, (a + b) / 2)), y - 23), `"有効数字 "${o.keep}" けた"`, { size: 13, pen: 'a', bold: true }));
    if (o.next !== undefined && o.next < n && o.st === 1) els.push(txt('nx', at(Math.max(60, Math.min(PW - 60, X(o.next) + cw / 2)), y + 54), 'この数字を四捨五入', { size: 12.5, pen: 'b' }));
  }
  const p = o.st === 3 ? o.first + 1 : o.at;
  els.push(dotp('pt', at(X(p), y + 35), { pen: p === n ? 'g' : 'e', r: p === n ? 3 : 4.6 }));
  if (o.st === 3 && o.hops) {
    const s = o.at > p ? 1 : -1;
    for (let i = p; i !== o.at; i += s) {
      const a = X(i),
        b = X(i + s);
      els.push(curve(`h${i}`, Array.from({ length: 9 }, (_, j) => at(a + ((b - a) * j) / 8, y + 43 + 11 * Math.sin((Math.PI * j) / 8))), { pen: 'e', w: 1.7 }));
    }
    els.push(txt('ht', at(Math.max(30, Math.min(PW - 30, (X(p) + X(o.at)) / 2)), y + 66), `${Math.abs(o.hops)}けた`, { size: 13.5, pen: 'e', bold: true }));
  }
  return paper(els, 122, o.alt);
}

/* ---- 数の集まり ---- */

export interface Chip {
  id: string;
  t: string;
  /** 入る所：w まだ（上でまつ）、i 整数、f 整数でない有理数、x 無理数 */
  to: 'w' | 'i' | 'f' | 'x';
  hot?: boolean;
}
export function setsFig(cs: readonly Chip[], alt: string, o: { names?: boolean } = {}): Scene {
  const y0 = 66,
    h = 148;
  const els: El[] = [
    boxP('rq', 2, y0, 222, h, { pen: 'a', fill: 0.07, w: 2, enter: 'none' }),
    boxP('rx', 230, y0, 95, h, { pen: 'b', fill: 0.07, w: 2, enter: 'none' }),
    boxP('ri', 9, y0 + 26, 97, h - 33, { pen: 'c', fill: 0.09, w: 1.6, enter: 'none' }),
    txt('nq', at(166, y0 + 14), '有理数', { size: 14, pen: 'a', bold: true, enter: 'none' }),
    txt('nx', at(277, y0 + 14), '無理数', { size: 14, pen: 'b', bold: true, enter: 'none' }),
    txt('ni', at(57, y0 + 39), '整数', { size: 13, pen: 'c', bold: true, enter: 'none' }),
    ...(o.names ? [txt('nd', at(166, y0 + 39), '分数・小数', { size: 12, pen: 'a', enter: 'none' as const })] : []),
  ];
  const put = (list: Chip[], cx: number, w: number, top: number, room: number, pen: Pen): void => {
    const two = list.length > 3,
      rows = two ? Math.ceil(list.length / 2) : list.length,
      rh = Math.min(33, room / Math.max(1, rows));
    list.forEach((c, i) => {
      const x = two ? cx + (i % 2 ? 1 : -1) * (w / 4) : cx;
      const y = top + room / 2 + ((two ? Math.floor(i / 2) : i) - (rows - 1) / 2) * rh;
      els.push(txt(`c${c.id}`, at(x, y), c.t, { size: fit(c.t, two ? w / 2 - 6 : w - 8, c.t.includes('[') ? 12.5 : 16), pen, bold: true }));
    });
  };
  const wait = cs.filter((c) => c.to === 'w');
  const per = Math.max(4, Math.ceil(wait.length / 2));
  const rows = Math.ceil(wait.length / per);
  wait.forEach((c, i) => {
    const row = Math.floor(i / per),
      inRow = Math.min(per, wait.length - row * per),
      w = PW / inRow;
    els.push(txt(`c${c.id}`, at(w * ((i % per) + 0.5), rows === 1 ? 32 : 16 + row * 32), c.t, { size: fit(c.t, w - 8, c.t.includes('[') ? 13 : 17), pen: c.hot ? 'e' : 'k', bold: true }));
  });
  put(cs.filter((c) => c.to === 'i'), 57, 94, y0 + 48, h - 58, 'c');
  put(cs.filter((c) => c.to === 'f'), 165, 112, y0 + 48, h - 54, 'a');
  put(cs.filter((c) => c.to === 'x'), 277, 92, y0 + 28, h - 34, 'b');
  return paper(els, y0 + h + 4, alt);
}

/* ---- わり算と、あまり ---- */

/** 商の数字と、あまりを、左から順にならべる。loop は、同じあまりが出た2つの所（番号）。dots は、点をつける数字の範囲 */
export function divFig(o: { int: string; digits: readonly number[]; rems: readonly number[]; show: number; total: number; loop?: [number, number]; dots?: [number, number]; end?: boolean; alt: string }): Scene {
  const L = 50,
    n = Math.max(6, o.total + 1),
    cw = Math.min(34, (PW - L - 4) / n),
    y1 = 40,
    y2 = 104;
  const X = (i: number): number => L + (i + 0.5) * cw;
  const els: El[] = [txt('h1', at(2, y1), '商', { size: 14, pen: 'a', anchor: 'l', bold: true }), txt('h2', at(2, y2), 'あまり', { size: 13, pen: 'b', anchor: 'l', bold: true })];
  const fs = Math.min(20, cw * 0.72);
  els.push(boxP('q0', X(0) - cw / 2 + 1.5, y1 - 17, cw - 3, 34, { pen: 'a', fill: 0.05, w: 1.2 }), txt('qt0', at(X(0), y1), o.int, { size: fit(o.int, cw - 5, fs), pen: 'a', bold: true }));
  els.push(boxP('r0', X(0) - cw / 2 + 1.5, y2 - 16, cw - 3, 32, { pen: 'b', fill: 0.05, w: 1.2, hot: o.loop?.[0] === 0 }), txt('rt0', at(X(0), y2), String(o.rems[0]), { size: fit(String(o.rems[0]), cw - 5, fs * 0.94), pen: 'b', bold: true }));
  if (o.total > 0) els.push(dotp('pt', at(X(0) + cw / 2, y1 + 15), { pen: 'k', r: 2.8 }));
  for (let i = 1; i <= o.show; i++) {
    const inLoop = o.loop && i > o.loop[0] && i <= o.loop[1];
    els.push(boxP(`q${i}`, X(i) - cw / 2 + 1.5, y1 - 17, cw - 3, 34, { pen: 'a', fill: inLoop ? 0.24 : 0.05, w: 1.2 }), txt(`qt${i}`, at(X(i), y1), String(o.digits[i - 1]), { size: fs, pen: 'a', bold: true }));
    const z = o.rems[i] === 0;
    els.push(boxP(`r${i}`, X(i) - cw / 2 + 1.5, y2 - 16, cw - 3, 32, { pen: z ? 'c' : 'b', fill: z ? 0.25 : 0.05, w: 1.2, hot: (o.loop && (i === o.loop[0] || i === o.loop[1])) || (z && o.end) }));
    els.push(txt(`rt${i}`, at(X(i), y2), String(o.rems[i]), { size: fit(String(o.rems[i]), cw - 5, fs * 0.94), pen: z ? 'c' : 'b', bold: true }));
    els.push(seg(`a${i}`, at(X(i - 1) + 3, y2 - 18), at(X(i) - 3, y1 + 21), { pen: 'g', w: 1, ends: '>' }));
  }
  if (o.loop) {
    const [a, b] = o.loop,
      xa = X(a),
      xb = X(b);
    els.push(curve('lp', [at(xb, y2 + 18), at(xb, y2 + 31), at(xa, y2 + 31), at(xa, y2 + 18)], { pen: 'e', w: 2 }));
    els.push(poly('lh', [at(xa - 5, y2 + 25), at(xa, y2 + 17), at(xa + 5, y2 + 25)], { pen: 'e', fill: 1, w: 1 }));
    els.push(txt('lt', at(Math.max(62, (xa + xb) / 2), y2 + 45), '同じあまりにもどる', { size: 13, pen: 'e', bold: true }));
  }
  if (o.dots) for (const i of new Set(o.dots)) els.push(dotp(`dd${i}`, at(X(i), y1 - 25), { pen: 'e', r: 3.6 }));
  return paper(els, 160, o.alt);
}

/* ---- 循環小数を分数に：小数点より右をそろえてひく ---- */

export interface RepRow {
  id: string;
  name: string;
  int: string;
  frac: string;
  pen: Pen;
}
/** 小数点をそろえて、2つの小数をたてにならべる。tail は、消える小数の部分を光らせる／消す */
export function repFig(rows: readonly RepRow[], o: { tail?: 'mark' | 'cut'; ans?: { name: string; v: string }; alt: string }): Scene {
  const cw = 24,
    xp = 172;
  const els: El[] = [];
  rows.forEach((r, k) => {
    const y = 26 + k * 44;
    els.push(txt(`${r.id}n`, at(2, y), r.name, { size: 17, pen: r.pen, bold: true, anchor: 'l' }), txt(`${r.id}e`, at(74, y), '=', { size: 16 }));
    [...r.int].forEach((d, i) => els.push(txt(`${r.id}i${r.int.length - i}`, at(xp - (r.int.length - i - 0.5) * cw - 4, y), d, { size: 20, pen: r.pen, bold: true })));
    els.push(dotp(`${r.id}p`, at(xp, y + 8), { r: 2.8 }));
    [...r.frac].slice(0, 5).forEach((d, i) => els.push(txt(`${r.id}f${i}`, at(xp + (i + 0.5) * cw + 4, y), d, { size: 20, pen: o.tail === 'cut' ? 'g' : r.pen, bold: !o.tail || o.tail === 'mark' })));
    els.push(txt(`${r.id}x`, at(xp + 5.5 * cw + 6, y), '…', { size: 18, pen: 'g' }));
    if (o.tail === 'cut') els.push(seg(`${r.id}c`, at(xp + 6, y), at(xp + 5.9 * cw, y), { pen: 'e', w: 2 }));
  });
  if (o.tail) els.push(boxP('tl', xp + 4, 6, 6.1 * cw, rows.length * 44 - 4, { pen: 'e', fill: 0.1, w: 1.8, dash: true, hot: o.tail === 'mark' }), txt('tt', at(xp + 4 + 3.05 * cw, rows.length * 44 + 14), o.tail === 'cut' ? 'ひくと 0' : '同じならび', { size: 13, pen: 'e', bold: true }));
  if (rows.length === 2) els.push(seg('ln', at(2, 94), at(xp - 4, 94), { w: 1.6, o: o.ans ? 1 : 0.25 }));
  if (o.ans) els.push(txt('zn', at(2, 114), o.ans.name, { size: 17, pen: 'c', bold: true, anchor: 'l' }), txt('ze', at(74, 114), '=', { size: 16 }), txt('zv', at(xp - 6, 114), o.ans.v, { size: 20, pen: 'c', bold: true, anchor: 'r' }));
  return paper(els, 134, o.alt);
}

/* ---- 真の値の範囲 ---- */

/** 近似値 v と、1つの位 u の数直線。lo・hi を出し、はしの点（ふくむ・ふくまない）と帯をつける */
export function bandFig(o: { v: number; u: number; f: (v: number) => string; st: 0 | 1 | 2 | 3; name?: string; alt: string }): Scene {
  const y = 86,
    { v, u, f } = o;
  const ticks: Tick[] = [];
  for (let i = -15; i <= 15; i++) {
    if (Math.abs(i) > 13) continue;
    const w = v + (i * u) / 10;
    ticks.push({ v: w, big: i % 10 === 0 || (i % 5 === 0 && o.st > 0), ...(i % 10 === 0 ? { t: f(w), pen: i ? ('g' as Pen) : ('k' as Pen), bold: !i } : {}) });
  }
  const A = axis('ax', y, v - u * 1.35, v + u * 1.35, ticks, { L: 18, R: PW - 20 });
  const a = A.X(v - u / 2),
    b = A.X(v + u / 2),
    c = A.X(v);
  const els: El[] = [];
  if (o.st >= 1) els.push(boxP('bd', a, y - 20, (o.st >= 2 ? b : c) - a, 20, { pen: 'c', fill: 0.28, line: false }));
  els.push(...A.els);
  if (o.st >= 1) {
    els.push(txt('la', at(a, y - 36), f(v - u / 2), { size: 15, pen: 'a', bold: true }), txt('lt', at(a, y - 56), 'ふくむ', { size: 12, pen: 'a' }), seg('ls', at(a, y - 26), at(a, y), { pen: 'a', w: 1.6 }), dotp('da', at(a, y), { pen: 'a', r: 6 }));
  }
  if (o.st >= 2) els.push(txt('lb', at(b, y - 36), f(v + u / 2), { size: 15, pen: 'b', bold: true }), txt('lu', at(b, y - 56), 'ふくまない', { size: 12, pen: 'b' }), seg('lr', at(b, y - 26), at(b, y), { pen: 'b', w: 1.6 }), dotp('db', at(b, y), { pen: 'b', r: 6, hollow: true }));
  if (o.st >= 3) {
    els.push(seg('w1', at(c, y + 34), at(a, y + 34), { pen: 'e', w: 2, ends: '<>' }), seg('w2', at(c, y + 34), at(b, y + 34), { pen: 'e', w: 2, ends: '<>' }));
    els.push(txt('e1', at((a + c) / 2, y + 48), f(u / 2), { size: 13, pen: 'e', bold: true }), txt('e2', at((b + c) / 2, y + 48), f(u / 2), { size: 13, pen: 'e', bold: true }));
  }
  els.push(dotp('dv', at(c, y), { pen: 'k', r: 4.5 }));
  return paper(els, 146, o.alt);
}

/** 真の値と近似値の点と、その差の矢印 */
export function gapFig(o: { t: number; a: number; tT: string; aT: string; gap?: string; alt: string }): Scene {
  const y = 78,
    x1 = o.t <= o.a ? 92 : PW - 92,
    x2 = PW - x1;
  const same = o.t === o.a;
  const xt = same ? PW / 2 : x1,
    xa = same ? PW / 2 : x2;
  const els: El[] = [
    seg('ax', at(12, y), at(PW - 6, y), { w: 2, ends: '>', enter: 'none' }),
    seg('s1', at(xt, y - 6), at(xt, y + 6), { pen: 'c', w: 2 }),
    seg('s2', at(xa, y - 6), at(xa, y + 6), { pen: 'a', w: 2 }),
    dotp('p1', at(xt, y), { pen: 'c', r: 6 }),
    txt('n1', at(xt, y + 40), o.tT, { size: 17, pen: 'c', bold: true }),
    txt('m1', at(xt, y + 17), '真の値', { size: 12.5, pen: 'c' }),
  ];
  if (!same) els.push(dotp('p2', at(xa, y), { pen: 'a', r: 6 }), txt('n2', at(xa, y + 40), o.aT, { size: 17, pen: 'a', bold: true }), txt('m2', at(xa, y + 17), '近似値', { size: 12.5, pen: 'a' }));
  if (o.gap !== undefined && !same) els.push(seg('g', at(xt, y - 20), at(xa, y - 20), { pen: 'e', w: 2.6, ends: '>' }), txt('gt', at(PW / 2, y - (o.gap.includes('[') ? 47 : 37)), o.gap, { size: 17, pen: 'e', bold: true }));
  return paper(els, 140, o.alt);
}

/* ---- √(kn) が整数：素因数の組 ---- */

/** 素因数の札を、同じ数どうし上下2段の組にならべる。
 *  st：0 ばらばら、1 組にする（1まいだけの数は、下が点線のあき）。fill は、あきに入れる札（n）、drop は、わって消す札 */
export function pairsFig(ps: readonly number[], st: 0 | 1, o: { fill?: boolean; drop?: boolean; hot?: boolean; row?: string; extra?: readonly number[]; alt: string }): Scene {
  /* 組：同じ素数を2まいずつ */
  const cols: { p: number; two: boolean; ids: string[] }[] = [];
  ps.forEach((p, i) => {
    const c = cols.find((x) => x.p === p && !x.two);
    if (c) {
      c.two = true;
      c.ids.push(`p${i}`);
    } else cols.push({ p, two: false, ids: [`p${i}`] });
  });
  const single = cols.filter((c) => !c.two);
  const ord = [...cols.filter((c) => c.two), ...single];
  const n = ps.length;
  const cw = Math.min(46, (PW - 76) / Math.max(ord.length, 1), st === 0 ? (PW - 8) / Math.max(1, n) : 99),
    w = cw - 8,
    y1 = 24,
    y2 = 78;
  const els: El[] = [];
  const tile = (id: string, x: number, y: number, v: number, pen: Pen, op: { o?: number; hot?: boolean; dash?: boolean } = {}): void => {
    els.push(boxP(`${id}b`, x, y, w, 40, { pen, fill: 0.16, w: 1.8, ...op }));
    els.push(txt(`${id}t`, at(x + w / 2, y + 20), String(v), { size: fit(String(v), w - 4, 20), pen, bold: true, ...(op.o !== undefined ? { o: op.o } : {}) }));
  };
  if (st === 0) {
    const x0 = (PW - n * cw) / 2 + 4;
    ps.forEach((p, i) => {
      tile(`p${i}`, x0 + i * cw, 50, p, 'a');
      if (i) els.push(txt(`m${i}`, at(x0 + i * cw - 4, 70), '×', { size: 11, pen: 'g' }));
    });
    return paper(els, 146, o.alt);
  }
  const x0 = (PW - 66 - ord.length * cw) / 2 + 4;
  ord.forEach((c, i) => {
    const x = x0 + i * cw;
    const pen: Pen = c.two ? 'a' : 'e';
    if (c.two) {
      els.push(boxP(`${c.ids[0]}f`, x - 3, y1 - 5, w + 6, y2 - y1 + 50, { pen: 'a', fill: 0.05, w: 1.3 }));
      tile(c.ids[0], x, y1, c.p, pen);
      tile(c.ids[1], x, y2, c.p, pen);
    } else {
      tile(c.ids[0], x, y1, c.p, o.fill ? 'a' : pen, o.drop ? { o: 0.25 } : { hot: o.hot && !o.fill });
      if (o.fill) tile(`n${i}`, x, y2, c.p, 'b', { hot: true });
      else if (o.drop) els.push(seg(`x${i}`, at(x - 2, y1 + 42), at(x + w + 2, y1 - 2), { pen: 'e', w: 2.4 }));
      else els.push(boxP(`n${i}b`, x, y2, w, 40, { pen: 'e', dash: true, w: 1.6 }), txt(`n${i}t`, at(x + w / 2, y2 + 20), '？', { size: 17, pen: 'e' }));
    }
  });
  if (o.row) {
    const x = x0 + ord.length * cw + 2;
    els.push(txt('rt1', at(x, y1 + 20), `=${o.row}`, { size: 17, pen: 'c', bold: true, anchor: 'l' }), txt('rt2', at(x, y2 + 20), `=${o.row}`, { size: 17, pen: 'c', bold: true, anchor: 'l' }));
  }
  if (!ord.length) els.push(txt('one', at(PW / 2, 70), '1', { size: 22, pen: 'a', bold: true }));
  return paper(els, 146, o.alt);
}

/* ---- √(k−n)・√(k+n) が整数：2乗の数の数直線 ---- */

/** 数直線に、2乗の数（0、1、4、9…）を印す。k からの矢印が n（name で 3n などに変えられる）。pick は、いま見ている2乗の数 */
export function squaresFig(k: number, o: { to: number; from?: number; pick?: readonly number[]; done?: readonly number[]; mark?: boolean; sign: 1 | -1; name?: string; alt: string }): Scene {
  const y = 112,
    from = o.from ?? 0;
  const v0 = from - (o.to - from) * 0.03,
    v1 = o.to + (o.to - from) * 0.04;
  const A = axis('ax', y, v0, v1, [], { L: 18, R: PW - 22 });
  const els: El[] = [...A.els];
  let last = Infinity;
  for (let r = Math.floor(Math.sqrt(o.to)); r >= 0; r--) {
    const v = r * r;
    if (v < from) break;
    const x = A.X(v),
      on = o.pick?.includes(v) || o.done?.includes(v);
    els.push(seg(`s${v}`, at(x, y - 7), at(x, y + 7), { pen: o.mark ? 'a' : 'g', w: 2 }));
    if (o.mark) els.push(dotp(`d${v}`, at(x, y), { pen: 'a', r: on ? 6 : 4 }));
    const w = String(v).length * 8 + 7;
    if (last - x > w) {
      els.push(txt(`t${v}`, at(x, y + 18), String(v), { size: 13.5, pen: o.mark ? 'a' : 'g', bold: o.mark }));
      if (o.mark && last - x > 26 && r > 0) els.push(txt(`r${v}`, at(x, y + 36), `${r}^2`, { size: 11.5, pen: 'a', o: 0.85 }));
      last = x;
    } else if (v === 0) {
      /* 0 と 1 はとても近い。√0＝0 を見おとさないように、0 の字は少し左へずらして書く */
      els.push(txt('t0', at(x - 7, y + 18), '0', { size: 13.5, pen: o.mark ? 'a' : 'g', bold: o.mark }));
    }
  }
  const kx = A.X(k);
  const isSq = Number.isInteger(Math.sqrt(k));
  els.push(dotp('k', at(kx, y), { pen: 'e', r: 6 }), txt('kt', at(kx, y - 17), String(k), { size: 16, pen: 'e', bold: true, box: true }));
  if (isSq && o.mark) els.push(seg('kk', at(kx, y - 7), at(kx, y + 7), { pen: 'a', w: 2 }));
  (o.pick ?? []).forEach((v, i) => {
    if (v === k) return;
    const x = A.X(v),
      h = 34 + i * 21;
    els.push(curve(`j${i}`, [at(kx, y - 27), at(kx, y - h - 4), at(x, y - h - 4), at(x, y - 12)], { pen: 'c', w: 2 }));
    els.push(poly(`jh${i}`, [at(x - 5, y - 17), at(x, y - 8), at(x + 5, y - 17)], { pen: 'c', fill: 1, w: 1 }));
    els.push(txt(`jt${i}`, at((x + kx) / 2, y - h - 14), `${o.name ?? 'n'}=${Math.abs(k - v)}`, { size: 14, pen: 'c', bold: true }));
  });
  return paper(els, 156, o.alt);
}

/* ---- 整数部分と小数部分 ---- */

/** 0 から数までの帯を、整数部分（青）と小数部分（だいだい）に分ける。st：0 まだ分けない、1 整数部分、2 両方。hide は、まだ場所が分からないとき（点を打たない） */
export function partFig(o: { v: number; t: string; int: number; st: 0 | 1 | 2; fracT?: string; near?: boolean; hide?: boolean; alt: string }): Scene {
  const y = 110,
    n = o.int;
  /* 大きい数のときは、整数部分の近くだけを大きく見せる */
  const v0 = n > 6 ? n - 3 : 0,
    v1 = Math.max(n + 2, v0 + 3) + 0.35;
  const ticks: Tick[] = [];
  for (let i = v0; i <= v1; i++) ticks.push({ v: i, big: true, t: String(i), ...(o.near && (i === n || i === n + 1) ? { bold: true, pen: 'k' as Pen } : {}) });
  const A = axis('ax', y, v0 - 0.1, v1, ticks, { L: 18, R: PW - 22 });
  const X = A.X,
    x0 = X(v0),
    xi = X(n),
    xv = X(o.v);
  const els: El[] = [];
  const h = 30;
  if (o.hide) els.push(txt('ask', at(PW / 2, 48), `${o.t}" は、どこ？"`, { size: 16, pen: 'c', bold: true }));
  else if (o.st === 0) els.push(boxP('bi', x0, y - 14 - h, xv - x0, h, { pen: 'c', fill: 0.18, w: 1.8 }));
  else {
    if (n > 0) els.push(boxP('bi', x0, y - 14 - h, xi - x0, h, { pen: 'a', fill: 0.18, w: 1.8 }));
    els.push(boxP('bf', xi, y - 14 - h, Math.max(2, xv - xi), h, { pen: o.st === 2 ? 'b' : 'g', fill: o.st === 2 ? 0.3 : 0.08, w: 1.8, hot: o.st === 2 }));
    if (n > 0) els.push(txt('ti', at((x0 + xi) / 2, y - 14 - h / 2), v0 ? `"0 から "${n}` : String(n), { size: 17, pen: 'a', bold: true }));
    if (o.st === 2) {
      const w = mWidth(mx(o.fracT ?? '')) * 16,
        cx = Math.max(w / 2 + 4, Math.min(PW - w / 2 - 4, (xi + xv) / 2));
      els.push(seg('tl', at((xi + xv) / 2, y - 16 - h), at((xi + xv) / 2, y - 32 - h), { pen: 'b', w: 1.4 }), txt('tf', at(cx, y - 44 - h), o.fracT ?? '', { size: 16, pen: 'b', bold: true }));
    }
  }
  if (v0) els.push(txt('dd', at(x0 - 9, y - 14 - h / 2), '…', { size: 15, pen: 'g' }));
  els.push(...A.els);
  if (!o.hide) els.push(seg('vl', at(xv, y - 14), at(xv, y + 26), { pen: 'c', w: 1.5, dash: true }), dotp('vd', at(xv, y), { pen: 'c', r: 5.5 }), txt('vt', at(Math.min(xv, PW - 24), y + 38), o.t, { size: 17, pen: 'c', bold: true }));
  return paper(els, 160, o.alt);
}

/* ---- 丸太と角材・さしがね ---- */

/** st：0 丸太、1 切り口の正方形、2 対角線で4つに分ける、3 面積、4 裏の目もりを当てる */
export function logFig(o: { d: string; st: 0 | 1 | 2 | 3 | 4; area?: string; side?: string; read?: string; alt: string }): Scene {
  const c: [number, number] = [112, 100],
    r = 84;
  const pt = (a: number): [number, number] => [c[0] + r * Math.cos((a * Math.PI) / 180), c[1] - r * Math.sin((a * Math.PI) / 180)];
  const ps = [45, 135, 225, 315].map((a) => pt(a - 45));
  const els: El[] = [circ('lg', at(...c), r, { pen: 'g', fill: 0.12, w: 2.2, enter: 'none' }), circ('lg2', at(...c), r * 0.97, { pen: 'g', w: 0.8, o: 0.5, enter: 'none' })];
  if (o.st >= 1) els.push(poly('sq', ps.map((p) => at(...p)), { pen: 'a', fill: o.st >= 3 ? 0.22 : 0.1, w: 2.4, hot: o.st === 1 || o.st === 3 }));
  if (o.st === 2 || o.st === 3) {
    els.push(poly('out', [at(c[0] - r, c[1] - r), at(c[0] + r, c[1] - r), at(c[0] + r, c[1] + r), at(c[0] - r, c[1] + r)], { pen: 'b', dash: true, w: 1.8 }));
    els.push(seg('dv', at(c[0], c[1] - r), at(c[0], c[1] + r), { pen: 'b', w: 1.4, dash: true }));
  }
  els.push(seg('dh', at(c[0] - r, c[1]), at(c[0] + r, c[1]), { pen: 'b', w: 2.2, ...(o.st === 0 ? { ends: '<>' as const } : {}) }));
  if (o.st < 4) els.push(txt('dt', at(c[0] + (o.st >= 2 ? r / 2 : 0), c[1] - 12), o.d, { size: 16, pen: 'b', bold: true, box: o.st !== 0 }));
  const tx = 226;
  if (o.st >= 1 && o.st < 4) els.push(txt('n1', at(tx, 30), '切り口', { size: 13, pen: 'a', anchor: 'l' }));
  if (o.st === 2 || o.st === 3) els.push(txt('n2', at(tx, 78), '点線の正方形', { size: 12.5, pen: 'b', anchor: 'l' }), txt('n3', at(tx, 98), 'の半分', { size: 12.5, pen: 'b', anchor: 'l', o: o.st === 2 ? 0 : 1 }));
  if (o.st >= 3 && o.area && o.st < 4) els.push(txt('ar', at(tx, 54), o.area, { size: fit(o.area, 98, 18), pen: 'a', bold: true, anchor: 'l' }));
  if (o.side && o.st >= 3) {
    const p = ps[0],
      q = ps[3];
    els.push(seg('sl', at((p[0] + q[0]) / 2 + 2, (p[1] + q[1]) / 2 + 2), at(218, 172), { pen: 'a', w: 1.4 }), txt('sd', at(223, 174), o.side, { size: fit(o.side, 98, 17), pen: 'a', bold: true, anchor: 'l' }));
  }
  if (o.st === 4) {
    /* 裏の目もり：1つ分が、表の √2 倍の長さ */
    const x0 = c[0] - r,
      x1 = c[0] + r,
      y = c[1];
    els.push(boxP('ru', x0, y - 1, x1 - x0 + 10, 24, { pen: 'e', fill: 0.16, w: 1.6 }));
    for (let i = 0; i <= 14; i++) {
      const x = x0 + ((x1 - x0) * i) / 14;
      els.push(seg(`rt${i}`, at(x, y - 1), at(x, y + (i % 5 === 0 ? 11 : 6)), { pen: 'e', w: 1.2 }));
    }
    els.push(txt('rn', at(tx, 96), '裏の目もりで', { size: 13, pen: 'e', anchor: 'l' }), txt('rv', at(tx, 118), o.read ?? '', { size: fit(o.read ?? '1', 98, 17), pen: 'e', bold: true, anchor: 'l' }), txt('rm', at(tx, 140), 'と読める', { size: 13, pen: 'e', anchor: 'l' }));
  }
  return paper(els, 200, o.alt);
}

/** 面積 a の正方形を、10×10 にならべた図 */
export function hundredFig(a: string): Scene {
  const x = 96,
    y = 12,
    s = 150;
  return paper(
    [
      gridEl('g', { x0: x, y0: -(y + s), x1: x + s, y1: -y }, s / 10, s / 10, { pen: 'g' }),
      boxP('big', x, y, s, s, { pen: 'b', fill: 0.05, w: 2 }),
      boxP('one', x, y + s - s / 10, s / 10, s / 10, { pen: 'a', fill: 0.45, w: 1.8 }),
      txt('t1', at(x - 8, y + s - s / 20), `"面積 "${a}`, { size: 13.5, pen: 'a', bold: true, anchor: 'r' }),
      txt('t2', at(x + s / 2, y + s + 17), '1辺が10倍', { size: 14, pen: 'b', bold: true }),
      txt('t3', at(x + s + 8, y + s / 2), '面積は', { size: 13.5, pen: 'b', anchor: 'l' }),
      txt('t4', at(x + s + 8, y + s / 2 + 20), '100倍', { size: 15, pen: 'b', bold: true, anchor: 'l' }),
    ],
    188,
    `面積 ${a} の正方形を、たてに10個、よこに10個ならべた大きい正方形`,
  );
}
