/* 比例式の単元の図。どれも「紙」（幅 327、左上が (0,0)、下へ y がふえる）の上に置く。
 *   chips     比例式の4つの数のカード。外側どうし・内側どうしが、弧をえがいて出会い、かけ算になる
 *   sameTape  2つの比を、同じ長さの帯にした図（同じ所で分かれれば、等しい比）
 *   dual      上下にならべた2本の数直線（地図と実際、本数と重さ…）
 *   mapFig・shadeFig  地図と実際の道、棒と木の影 */
import { PW, at, boxAt } from '../../figure/chart.ts';
import { curve, dotp, seg, circ, poly, txt, type El, type P2, type Scene } from '../../figure/scene.ts';
import { bars, brace, icon, sheet, wOf, type BarPart, type BarRow, type Block } from '../../figure/story.ts';
import type { Pen } from '../../math/m.ts';

/** 外側の数の色と、内側の数の色（式の色ペンと同じ） */
export const OUT: Pen = 'd';
export const IN: Pen = 'c';

const page = (els: El[], h: number): Block => ({ els, h });
const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
/** 図の読み上げ文に入れる、ただの文字 */
export const altOf = (s: string): string =>
  s
    .replace(/#[a-g]\{([^{}]*)\}/g, '$1')
    .replace(/\[([^\]/]*)\/([^\]]*)\]/g, '$1/$2')
    .replace(/['"$]/g, '')
    .replace(/-/g, '−');

/* ---- 比例式の4枚のカード ---- */

const CY = 60,
  CH = 36,
  CARD_H = 124;
interface Slots {
  xs: number[];
  ws: number[];
  gaps: number[];
  size: number;
}
/** 4枚のカードを、間をあけて横にならべたときの、まん中の位置と幅 */
function slots(vs: readonly string[]): Slots {
  let size = 20,
    ws: number[] = [];
  const gap = 25;
  for (; size > 11; size -= 1) {
    ws = vs.map((v) => Math.max(42, wOf(v, size) + 16));
    if (ws.reduce((a, b) => a + b, 0) + gap * 3 <= PW - 4) break;
  }
  const sum = ws.reduce((a, b) => a + b, 0) + gap * 3;
  let x = (PW - sum) / 2;
  const xs: number[] = [],
    gaps: number[] = [];
  ws.forEach((w) => {
    xs.push(x + w / 2);
    x += w + gap;
    gaps.push(x - gap / 2);
  });
  return { xs, ws, gaps: gaps.slice(0, 3), size };
}
const chip = (i: number, x: number, y: number, w: number, v: string, size: number, pen: Pen, o: { hot?: boolean; fill?: number } = {}): El[] => [
  boxAt(`c${i}`, x - w / 2, y - CH / 2, w, CH, { pen, fill: o.fill ?? 0.14, w: 1.8, enter: 'fade', ...(o.hot ? { hot: true } : {}) }),
  txt(`c${i}-t`, at(x, y), v, { size }),
];
const sign = (id: string, x: number, v: string, o: number = 1): El => txt(id, at(x, CY), v, { size: 20, o });
/** 弧。up なら上にふくらむ */
function bow(id: string, x0: number, x1: number, up: boolean, h: number, pen: Pen, o: number = 1): El {
  const ps: P2[] = [];
  const c = (x0 + x1) / 2,
    r = (x1 - x0) / 2,
    y = up ? CY - CH / 2 - 3 : CY + CH / 2 + 3;
  for (let i = 0; i <= 24; i++) {
    const t = Math.PI * (1 - i / 24);
    ps.push(at(c + r * Math.cos(t), y + (up ? -1 : 1) * h * Math.sin(t)));
  }
  return curve(id, ps, { pen, w: 2.2, o });
}
const PENS4: readonly Pen[] = [OUT, IN, IN, OUT];

/** 比例式のカード。pair なら、外側どうし・内側どうしの弧つき。rel は まん中の記号 */
export function chips(vs: readonly string[], o: { pair?: boolean; rel?: string; pens?: readonly Pen[]; alt?: string; hot?: readonly number[]; arcO?: number } = {}): Scene {
  const s = slots(vs);
  const pens = o.pens ?? (o.pair ? PENS4 : ['g', 'g', 'g', 'g']);
  const els: El[] = [];
  if (o.pair) {
    els.push(bow('arcO', s.xs[0], s.xs[3], true, 34, OUT), txt('arcO-t', at((s.xs[0] + s.xs[3]) / 2, CY - CH / 2 - 21), '外側どうし', { size: 13, pen: OUT, bold: true }));
    els.push(bow('arcI', s.xs[1], s.xs[2], false, 20, IN), txt('arcI-t', at((s.xs[1] + s.xs[2]) / 2, CY + CH / 2 + 36), '内側どうし', { size: 13, pen: IN, bold: true }));
  }
  vs.forEach((v, i) => els.push(...chip(i, s.xs[i], CY, s.ws[i], v, s.size, pens[i], o.hot?.includes(i) ? { hot: true } : {})));
  els.push(sign('s1', s.gaps[0], ':'), sign('eq', s.gaps[1], o.rel ?? '='), sign('s2', s.gaps[2], ':'));
  const a = vs.map(altOf);
  return sheet(o.alt ?? `${a[0]} 対 ${a[1]} と、${a[2]} 対 ${a[3]} の4つの数のカード${o.pair ? '。外側どうし、内側どうしが弧で結ばれている' : ''}`, [() => page(els, CARD_H)]);
}
/** 積の形にならべた図。ord は左から順の、カードの番号（[0,3,1,2] なら 外側＝内側） */
export function products(vs: readonly string[], ord: readonly number[]): Scene {
  const s = slots(ord.map((i) => vs[i]));
  const els: El[] = [];
  ord.forEach((c, i) => els.push(...chip(c, s.xs[i], CY, s.ws[i], vs[c], s.size, PENS4[c])));
  els.push(sign('m1', s.gaps[0], '×'), sign('eq', s.gaps[1], '='), sign('m2', s.gaps[2], '×'));
  const L = ord[0] === 0 || ord[0] === 3;
  const cap = (id: string, a: number, b: number, out: boolean): El[] => brace(id, s.xs[a] - s.ws[a] / 2, s.xs[b] + s.ws[b] / 2, CY + CH / 2 + 4, out ? '外側の積' : '内側の積', { down: true, pen: out ? OUT : IN, size: 13, bold: true });
  els.push(...cap('capL', 0, 1, L), ...cap('capR', 2, 3, !L));
  const a = ord.map((i) => altOf(vs[i]));
  return sheet(`${L ? '外側' : '内側'}の積 ${a[0]}×${a[1]} と、${L ? '内側' : '外側'}の積 ${a[2]}×${a[3]} が等しい`, [() => page(els, CARD_H)]);
}
/** 弧にそって動き、かけ算の形になる動き。外側の数は上を、内側の数は下を通る */
export function meetMove(vs: readonly string[], ord: readonly number[]): { fig: Scene; tween: (t: number) => Scene; ms: number } {
  const A = slots(vs),
    B = slots(ord.map((i) => vs[i])),
    fig = products(vs, ord);
  const tween = (t: number): Scene => {
    if (t >= 1) return fig;
    const u = t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
    const fade = clamp(1 - t * 3, 0, 1),
      show = clamp(t * 3 - 2, 0, 1);
    const els: El[] = [];
    if (fade > 0) els.push(bow('arcO', A.xs[0], A.xs[3], true, 34, OUT, fade), bow('arcI', A.xs[1], A.xs[2], false, 20, IN, fade), sign('s1', A.gaps[0], ':', fade), sign('s2', A.gaps[2], ':', fade));
    vs.forEach((v, i) => {
      const k = ord.indexOf(i),
        dx = B.xs[k] - A.xs[i],
        lift = Math.min(38, Math.abs(dx) * 0.6) * Math.sin(Math.PI * u) * (PENS4[i] === OUT ? -1 : 1);
      els.push(...chip(i, A.xs[i] + dx * u, CY + lift, A.ws[i] + (B.ws[k] - A.ws[i]) * u, v, A.size + (B.size - A.size) * u, PENS4[i]));
    });
    els.push(sign('eq', A.gaps[1] + (B.gaps[1] - A.gaps[1]) * u, '='));
    if (show > 0) els.push(sign('m1', B.gaps[0], '×', show), sign('m2', B.gaps[2], '×', show));
    return { ...fig, els };
  };
  return { fig, tween, ms: 1700 };
}
/** 計算したあとの、左の積と右の積。left・right は記法 */
export function twoSides(l: string, r: string, leftOut: boolean): Scene {
  let size = 20;
  while (size > 11 && wOf(l, size) + wOf(r, size) + 40 > PW - 30) size--;
  const wl = Math.max(70, wOf(l, size) + 26),
    wr = Math.max(70, wOf(r, size) + 26);
  const x0 = (PW - wl - wr - 30) / 2,
    xl = x0 + wl / 2,
    xr = x0 + wl + 30 + wr / 2;
  const els: El[] = [];
  for (const [id, x, w, v, out] of [
    ['L', xl, wl, l, leftOut],
    ['R', xr, wr, r, !leftOut],
  ] as const) {
    const pen = out ? OUT : IN;
    els.push(boxAt(`p${id}`, x - w / 2, CY - CH / 2, w, CH, { pen, fill: 0.14, w: 1.8, enter: 'fade' }), txt(`p${id}-t`, at(x, CY), v, { size }), ...brace(`cap${id}`, x - w / 2, x + w / 2, CY + CH / 2 + 4, out ? '外側の積' : '内側の積', { down: true, pen, size: 13, bold: true }));
  }
  els.push(sign('eq', x0 + wl + 15, '='));
  return sheet(`${leftOut ? '外側' : '内側'}の積 ${altOf(l)} と、${leftOut ? '内側' : '外側'}の積 ${altOf(r)} が等しい`, [() => page(els, CARD_H)]);
}

/* ---- 帯 ---- */

/** 横にならぶ文字の、まん中の位置。せまい所に集まっているときは、重ならない所まではなし、紙の外にも出さない */
export function spread(cs: readonly number[], ws: readonly number[]): number[] {
  const x = [...cs];
  const gap = (i: number): number => (ws[i] + ws[i + 1]) / 2 + 6;
  x.forEach((_, i) => {
    x[i] = Math.max(x[i], i ? x[i - 1] + gap(i - 1) : ws[0] / 2);
  });
  for (let i = x.length - 1; i >= 0; i--) x[i] = Math.min(x[i], i < x.length - 1 ? x[i + 1] - gap(i) : PW - ws[i] / 2);
  return x;
}

/** 2つの比を、同じ長さの帯にした図。rs は [前の数, 後ろの数, 前の文字, 後ろの文字]。x は、求めた数の場所（段, 前か後ろか） */
export function sameTape(rs: readonly (readonly [number, number, string, string])[], o: { hot?: readonly (readonly [number, number])[]; alt?: string } = {}): Scene {
  const same = Math.abs(rs[0][0] * rs[1][1] - rs[0][1] * rs[1][0]) < 1e-9;
  const row = (r: (typeof rs)[number], i: number): BarRow => {
    const f = clamp(r[0] / (r[0] + r[1]), 0.07, 0.93);
    const mark = (j: number): Partial<BarPart> => (o.hot?.some((h) => h[0] === i && h[1] === j) ? { hot: true } : {});
    return { parts: [{ n: f, v: r[2], pen: 'a', id: `t${i}a`, ...mark(0) }, { n: 1 - f, v: r[3], pen: 'b', id: `t${i}b`, ...mark(1) }] };
  };
  const B = bars('t', rs.map(row), { y: 10, h: 32, gap: 24, max: 1, size: 15 });
  const els = [...B.els];
  const x = B.X(1, 0);
  if (same) els.push(seg('cut', at(x, 2), at(x, B.top(1) + 40), { pen: 'c', w: 2, dash: true }), txt('cut-t', at(x > PW / 2 ? x - 62 : x + 62, B.top(0) + 44), '同じ所で分かれる', { size: 12.5, pen: 'c', bold: true }));
  else els.push(txt('cut-t', at(PW / 2, B.h + 14), '分かれる所が、ちがう', { size: 12.5, pen: 'e', bold: true }));
  const nm = rs.map((r) => `${altOf(r[2])} 対 ${altOf(r[3])}`);
  return sheet(o.alt ?? `${nm[0]} と ${nm[1]} を、同じ長さの帯にした図。${same ? '同じ所で分かれる' : '分かれる所がちがう'}`, [() => page(els, same ? B.h : B.h + 24)], { min: CARD_H });
}
/** 1つの比の帯。mark は、帯の上の「×10」などの印。cut は、比の数で区切るとき */
export function oneTape(a: number, b: number, va: string, vb: string, o: { mark?: string; cut?: readonly [number, number]; names?: readonly [string, string]; hot?: boolean } = {}): Scene {
  const f = clamp(a / (a + b), 0.1, 0.9);
  const cut = o.cut && o.cut[0] + o.cut[1] <= 40 ? o.cut : null;
  /* 区切った帯では、数を帯の中に書かず、下の波かっこに書く（区切りの線に、文字がかからないように） */
  const B = bars('t', [{ parts: [{ n: f, pen: 'a', id: 'a', ...(cut ? { cut: cut[0] } : { v: va }) }, { n: 1 - f, pen: 'b', id: 'b', ...(cut ? { cut: cut[1] } : { v: vb }) }] }], { y: 34, h: 36, max: 1, size: 17 });
  const [x0, x1, x2] = [B.X(0), B.X(1), B.X(2)];
  const els = [...B.els];
  if (o.mark)
    for (const [k, x] of [
      ['a', (x0 + x1) / 2],
      ['b', (x1 + x2) / 2],
    ] as const)
      els.push(txt(`mk${k}`, at(x, 18), o.mark, { size: 15, pen: 'e', bold: true }));
  if (cut) els.push(...brace('ba', x0, x1, 74, va, { down: true, pen: 'a', size: 16, bold: true }), ...brace('bb', x1, x2, 74, vb, { down: true, pen: 'b', size: 16, bold: true }));
  return sheet(`${altOf(va)} 対 ${altOf(vb)} の割合に分かれた帯${o.mark ? `。両方に ${altOf(o.mark)}` : ''}`, [() => page(els, 108)]);
}

/* ---- 上下の数直線 ---- */

export interface DualPair {
  /** 目もりの場所を決める数 */
  p: number;
  top: string;
  bot: string;
  tPen?: Pen;
  bPen?: Pen;
  hot?: boolean;
}
/** 2本の数直線。上と下の、同じ場所の数が、組になる。k は、目もり1から2への「×4」の矢印 */
export function dual(names: readonly [string, string], ps: readonly DualPair[], o: { k?: string; alt?: string } = {}): Scene {
  const NW = Math.max(...names.map((n) => wOf(n, 13))) + 8;
  const X0 = NW + 10,
    yT = 60,
    yB = 104,
    H = 164;
  const S = 15;
  const list = [...ps].sort((a, b) => a.p - b.p);
  const w = list.map((q) => Math.max(wOf(q.top, S), wOf(q.bot, S)));
  const right = 314 - w[w.length - 1] / 2;
  const xs = list.map((q) => X0 + ((right - X0) * q.p) / list[list.length - 1].p);
  /* 近すぎる目もりは、文字が重ならない所まではなす（図の長さは、だいたいでよい） */
  xs.forEach((_, i) => {
    if (i === xs.length - 1) return;
    xs[i] = clamp(xs[i], X0 + w[i] / 2 + 14, right - (w[i] + w[i + 1]) / 2 - 12);
  });
  const els: El[] = [];
  names.forEach((n, i) => els.push(txt(`n${i}`, at(0, i ? yB : yT), n, { size: 13, anchor: 'l', bold: true, pen: i ? 'b' : 'a', enter: 'none' })));
  els.push(seg('lt', at(X0, yT), at(PW - 1, yT), { ends: '>', w: 2 }), seg('lb', at(X0, yB), at(PW - 1, yB), { ends: '>', w: 2 }));
  els.push(seg('z', at(X0, yT - 6), at(X0, yB + 6), { w: 1.4, pen: 'g' }), txt('z0', at(X0, yT - 18), '0', { size: 13, pen: 'g' }), txt('z1', at(X0, yB + 18), '0', { size: 13, pen: 'g' }));
  list.forEach((q, i) => {
    const id = `q${ps.indexOf(q)}`,
      x = xs[i];
    els.push(seg(`${id}-l`, at(x, yT), at(x, yB), { dash: true, w: 1.6, pen: 'g' }), dotp(`${id}-a`, at(x, yT), { pen: 'a', r: 4.5 }), dotp(`${id}-b`, at(x, yB), { pen: 'b', r: 4.5 }));
    els.push(txt(`${id}-t`, at(x, yT - 19), q.top, { size: S, pen: q.tPen ?? 'k', ...(q.hot ? { bold: true } : {}) }), txt(`${id}-u`, at(x, yB + 19), q.bot, { size: S, pen: q.bPen ?? 'k', ...(q.hot ? { bold: true } : {}) }));
  });
  if (o.k && list.length === 2) {
    const from = xs[list.indexOf(ps[0])],
      to = xs[list.indexOf(ps[1])];
    const arr = (id: string, y: number, s: number): El[] => {
      const p: P2[] = [];
      for (let i = 0; i <= 16; i++) p.push(at(from + ((to - from) * i) / 16, y + s * 9 * Math.sin((Math.PI * i) / 16)));
      const a = Math.sign(to - from);
      return [curve(id, p, { pen: 'e', w: 2 }), seg(`${id}h`, at(to - a * 5, y + s * 4.2), at(to, y), { pen: 'e', w: 2, ends: '>' }), txt(`${id}t`, at((from + to) / 2, y + s * 19), o.k!, { size: 14, pen: 'e', bold: true })];
    };
    els.push(...arr('ku', yT - 31, -1), ...arr('kd', yB + 31, 1));
  }
  const say = ps.map((q) => `${altOf(q.top)} と ${altOf(q.bot)}`).join('、');
  return sheet(o.alt ?? `上が${altOf(names[0])}、下が${altOf(names[1])}の数直線。同じ場所にあるのは、${say}`, [() => page(els, H)]);
}

/* ---- 地図と実際 ---- */

/** 左に地図、右に実際の道。k は、間の矢印に書く「1:25000」 */
export function mapFig(m: string, r: string, k: string, o: { mPen?: Pen; rPen?: Pen; hot?: 'm' | 'r' } = {}): Scene {
  const els: El[] = [];
  const W = 116,
    R0 = 187;
  /* 地図のカード：うすい緑の紙に、川と、2つの場所をつなぐ道 */
  els.push(boxAt('mp', 0, 6, W, 84, { pen: 'c', fill: 0.1, w: 1.6, enter: 'fade' }));
  els.push(curve('rv', [...Array(13)].map((_, i) => at(4 + ((W - 8) * i) / 12, 72 + 5 * Math.sin(i * 0.9))), { pen: 'a', w: 5, o: 0.35, enter: 'fade' }));
  els.push(seg('mr', at(20, 48), at(W - 20, 48), { pen: 'b', w: 3 }), dotp('m0', at(20, 48), { pen: 'b', r: 4.5 }), dotp('m1', at(W - 20, 48), { pen: 'b', r: 4.5 }));
  els.push(txt('mt', at(W / 2, 28), m, { size: 16, ...(o.mPen ? { pen: o.mPen } : {}), ...(o.hot === 'm' ? { bold: true } : {}) }));
  els.push(txt('mn', at(W / 2, 104), '地図', { size: 13, bold: true, pen: 'g' }), txt('rn', at((R0 + PW) / 2, 104), '実際', { size: 13, bold: true, pen: 'g' }));
  /* 実際の道 */
  els.push(seg('rr', at(R0 + 10, 82), at(PW - 10, 82), { pen: 'b', w: 4 }), ...icon('h', R0 + 14, 80, 'house', 0.9), ...icon('g', PW - 14, 80, 'bldg', 0.9));
  els.push(txt('rt', at((R0 + PW) / 2, 28), r, { size: 16, ...(o.rPen ? { pen: o.rPen } : {}), ...(o.hot === 'r' ? { bold: true } : {}) }));
  /* 間の矢印 */
  els.push(seg('ar', at(W + 10, 56), at(R0 - 10, 56), { ends: '>', w: 2.2, pen: 'e' }), txt('ark', at((W + R0) / 2, 40), k, { size: wOf(k, 13) > 66 ? 11 : 13, pen: 'e', bold: true }));
  return sheet(`縮尺 ${altOf(k)} の地図の上の長さ ${altOf(m)} と、実際の長さ ${altOf(r)}`, [() => page(els, 114)]);
}

/* ---- 影 ---- */

/** 棒と、高いもの（木・建物・鉄塔）の、高さと影。r は 影÷高さ */
export function shadeFig(kind: 'tree' | 'bldg' | 'tower', name: string, t: { h: string; s: string; H: string; S: string }, r: number, o: { hot?: boolean } = {}): Scene {
  const k = clamp(r, 0.55, 1.45),
    G = 118;
  const els: El[] = [];
  els.push(circ('sun', at(14, 16), 9, { pen: 'b', fill: 0.5, line: false, enter: 'none' }));
  els.push(seg('gr', at(0, G), at(PW, G), { pen: 'g', w: 1.6 }));
  const one = (id: string, x: number, h: number, th: string, ts: string, big: boolean): void => {
    const s = h * k;
    els.push(poly(`${id}-f`, [at(x, G), at(x + s, G), at(x, G - h)], { pen: 'b', fill: 0.1, line: false, enter: 'fade' }));
    els.push(seg(`${id}-r`, at(x, G - h), at(x + s, G), { pen: 'b', dash: true, w: 1.6 }));
    els.push(seg(`${id}-s`, at(x, G + 2), at(x + s, G + 2), { pen: 'b', w: 5 }));
    if (!big) els.push(seg(`${id}-o`, at(x, G), at(x, G - h), { w: 4, pen: 'a' }));
    else if (kind === 'tree') els.push(seg(`${id}-o`, at(x, G), at(x, G - h + 14), { w: 5, pen: 'a' }), circ(`${id}-c`, at(x, G - h + 17), 17, { pen: 'a', fill: 0.35, w: 1.6 }));
    else if (kind === 'bldg') els.push(boxAt(`${id}-o`, x - 11, G - h, 22, h, { pen: 'a', fill: 0.3, w: 1.8 }));
    else els.push(poly(`${id}-o`, [at(x - 12, G), at(x, G - h), at(x + 12, G)], { pen: 'a', fill: 0.18, w: 2 }));
    els.push(txt(`${id}-h`, at(x - (big ? 22 : 8), G - h * (big ? 0.42 : 0.5)), th, { size: 15, anchor: 'r', pen: 'a', ...(big && o.hot ? { bold: true } : {}) }));
    els.push(txt(`${id}-w`, at(x + Math.max(s / 2, wOf(ts, 15) / 2), G + 18), ts, { size: 15, pen: 'b' }));
  };
  one('p', 62, 38, t.h, t.s, false);
  one('q', 196, 84, t.H, t.S, true);
  els.push(txt('pn', at(62, G - 52), '棒', { size: 13, bold: true }), txt('qn', at(196 + 28 + wOf(name, 13) / 2, G - 88), name, { size: 13, bold: true }));
  return sheet(`高さ ${altOf(t.h)} の棒の影が ${altOf(t.s)}、高さ ${altOf(t.H)} の${name}の影が ${altOf(t.S)}`, [() => page(els, 148)]);
}
