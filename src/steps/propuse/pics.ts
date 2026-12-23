/* 左の絵。どれも、量が変わると、長さ・高さ・数がそのとおりに変わる。
 * 紙の (0, 0)〜(148, 200) の中に描く。x のものは だいだい、y のものは緑。 */
import { at, boxAt } from '../../figure/chart.ts';
import { circ, curve, dotp, poly, seg, txt, type El, type P2, type Pen } from '../../figure/scene.ts';
import { beaker, walker } from '../../figure/story.ts';
import { mWidth, mx as mxOf } from '../../math/m.ts';
import type { Pic } from './base.ts';

const CX = 72;
const lab = (id: string, x: number, y: number, v: string, pen: Pen, size = 15): El[] => (v ? [txt(id, at(x, y), v, { pen, size, bold: true })] : []);
const word = (id: string, x: number, y: number, v: string, size = 12): El => txt(id, at(x, y), v, { pen: 'g', size });

/** 絵1つが、いくつ分か。全部かけるときは1。数とちがう個数の絵を、だまって見せないため */
function per(mx: number, cap: number): number {
  for (let t = 1; ; t *= 10) for (const k of [1, 2, 5]) if (mx <= k * t * cap) return k * t;
}
const many = (x: number, u: number): number => Math.max(1, Math.round(x / u));
/** 絵のことわり書き。絵1つ分より ずっと少ないときに「約50枚」と書くと、20枚と合わないので「めやす」とだけ書く */
const note = (x: number, u: number, unit: string): string => (Math.abs(many(x, u) * u - x) <= 0.3 * x ? `絵1つは、約${u}${unit}` : '絵の数は、めやす');

/** よこの帯（量の大きさ）。上に名前、右に文字 */
export function hbar(id: string, y: number, k: number, v: string, pen: Pen, name: string, o: { x?: number; W?: number; h?: number } = {}): El[] {
  const x = o.x ?? 8,
    W = o.W ?? 130,
    h = o.h ?? 18;
  return [word(`${id}-n`, x + W / 2, y - 11, name), boxAt(`${id}-bg`, x, y, W, h, { pen: 'g', fill: 0.05, w: 1, o: 0.5 }), boxAt(`${id}-b`, x, y, Math.max(3, W * k), h, { pen, fill: 0.35, w: 2 }), ...lab(`${id}-t`, x + W / 2, y + h + 12, v, pen)];
}
/** デジタルのはかり。表示に文字を出す */
function scale(y: number, v: string, pen: Pen): El[] {
  return [
    seg('sc-pan', at(16, y), at(128, y), { w: 4, pen: 'g' }),
    boxAt('sc-box', 26, y + 5, 92, 32, { pen: 'g', fill: 0.12, w: 2 }),
    boxAt('sc-win', 36, y + 10, 72, 22, { pen: 'g', fill: 0.02, w: 1.2 }),
    ...lab('sc-t', CX, y + 21, v, pen, 14.5),
  ];
}
/** つぶの数や、紙の厚さがふえていく。はかりの上にのっている */
export const pile =
  (paperLike: boolean, unit = '個'): Pic =>
  ({ x, mx, xt, yt }) => {
    const els: El[] = [],
      u = per(mx, paperLike ? 16 : 30),
      n = many(x, u);
    if (u > 1) els.push(word('per', CX, 18, note(x, u, unit)));
    if (paperLike) {
      for (let i = 0; i < n; i++) els.push(boxAt(`it-${i}`, 40, 142 - 5.4 * (i + 1), 64, 4.4, { pen: 'b', fill: 0.3, w: 1 }));
    } else {
      for (let i = 0; i < n; i++) els.push(circ(`it-${i}`, at(42 + 12.2 * (i % 6), 137 - 12.6 * Math.floor(i / 6)), 5, { pen: 'b', fill: 0.45, w: 1.2, enter: 'pop' }));
      els.push(curve('cup', [at(33, 74), at(33, 144), at(111, 144), at(111, 74)], { pen: 'g', w: 2, enter: 'none' }));
    }
    return [...els, ...lab('xt', CX, 38, xt, 'b'), ...scale(148, yt, 'c')];
  };
/** 針金などの長さと重さ */
export const wire: Pic = ({ x, mx, xt, yt }) => {
  const W = 118 * (x / mx),
    p: P2[] = Array.from({ length: 61 }, (_, i) => at(14 + (W * i) / 60, 100 - 5 * Math.sin(i * 0.9)));
  return [curve('wi', p, { pen: 'b', w: 3.4 }), ...lab('xt', CX, 72, xt, 'b'), ...scale(148, yt, 'c')];
};
/** 量と代金の帯が、いっしょにのびる */
export const two =
  (nx: string, ny: string): Pic =>
  ({ x, y, mx, my, xt, yt }) => [...hbar('u', 50, x / mx, xt, 'b', nx), ...hbar('v', 124, y / my, yt, 'c', ny)];

/** 太陽と影。x が影、y が高さ */
export const shadow: Pic = ({ x, y, mx, my, xt, yt, first }) => {
  const k = Math.min(84 / mx, 112 / my),
    X = 100,
    G = 160,
    w = k * x,
    h = k * y,
    r = Math.hypot(w, h) || 1,
    /* 日光の線を、棒の先から太陽のほうへのばす */
    t = Math.min((138 - X) / (w / r), (G - h - 24) / (h / r), 60);
  return [
    seg('gr', at(4, G), at(146, G), { pen: 'g', w: 2, enter: 'none' }),
    circ('sun', at(134, 18), 9, { pen: 'b', fill: 0.4, w: 1.6, enter: 'none' }),
    poly('tri', [at(X, G), at(X - w, G), at(X, G - h)], { pen: 'g', fill: 0.1, line: false }),
    seg('ray', at(X + (t * w) / r, G - h - (t * h) / r), at(X - w, G), { dash: true, pen: 'b', w: 1.6 }),
    seg('sh', at(X - w, G), at(X, G), { pen: 'b', w: 6 }),
    ...(first ? [] : [circ('leaf', at(X, G - h + Math.min(16, h * 0.28)), Math.min(16, h * 0.28), { pen: 'c', fill: 0.22, w: 1.4, enter: 'fade' })]),
    seg('ob', at(X, G), at(X, G - h), { pen: 'c', w: first ? 5 : 4 }),
    ...lab('xt', Math.max(28, X - w / 2), G + 17, xt, 'b'),
    ...(yt ? [txt('yt', at(X + 6, G - Math.max(12, h / 2)), yt, { pen: 'c', size: 14.5, bold: true, anchor: 'l' })] : []),
  ];
};
/** 左に材料の山、右に計量カップ（または時間の帯） */
export const cook =
  (nx: string, ny: string, water: boolean): Pic =>
  ({ x, y, mx, my, xt, yt }) => {
    const hx = 92 * (x / mx),
      hy = y / my;
    /* 人数のときは、材料の山ではなく、人数分のお皿をならべる */
    const plates = nx === '人数' && mx <= 32,
      left: El[] = plates
        ? Array.from({ length: Math.max(1, Math.round(x)) }, (_, i) => circ(`pl${i}`, at(12 + 17 * (i % 4), 149 - 17 * Math.floor(i / 4)), 7.2, { pen: 'b', fill: 0.35, w: 1.8 }))
        : [poly('mt', [at(37 - 30 * Math.sqrt(x / mx), 158), at(37, 158 - hx), at(37 + 30 * Math.sqrt(x / mx), 158)], { pen: 'b', fill: 0.35, w: 2 })];
    const right = water
      ? beaker('cu', { x: 86, y: 58, w: 50, h: 100, level: hy * 0.96, pen: 'c' })
      : [boxAt('cu-bg', 92, 60, 38, 98, { pen: 'g', fill: 0.05, w: 1, o: 0.5 }), boxAt('cu-b', 92, 158 - 98 * hy, 38, 98 * hy, { pen: 'c', fill: 0.35, w: 2 })];
    return [
      word('nx', 37, 18, nx),
      word('ny', 111, 18, ny),
      ...left,
      seg('tb', at(2, 159), at(74, 159), { pen: 'g', w: 2, enter: 'none' }),
      ...right,
      ...lab('xt', 37, 177, xt, 'b', 14.5),
      ...lab('yt', 111, 177, yt, 'c', 14.5),
    ];
  };
/** ばね。何もつるさないときの長さから、のびた分を緑で示す */
export const spring: Pic = ({ x, y, mx, my, xt, yt }) => {
  const n0 = 34,
    ext = 78 * (y / my),
    L = n0 + ext,
    X = 50,
    p: P2[] = [at(X, 14), ...Array.from({ length: 13 }, (_, i) => at(X + (i % 2 ? 11 : -11), 19 + ((L - 10) * i) / 12)), at(X, 14 + L)];
  const s = 20 + 16 * Math.sqrt(x / mx);
  return [
    seg('cl', at(14, 13), at(92, 13), { w: 4, pen: 'g', enter: 'none' }),
    curve('sp', p, { w: 2.4 }),
    seg('nat', at(30, 14 + n0), at(100, 14 + n0), { dash: true, pen: 'g', w: 1.4, enter: 'none' }),
    seg('ext', at(92, 14 + n0), at(92, 14 + L), { pen: 'c', w: 3, ends: '>' }),
    seg('low', at(X, 14 + L), at(100, 14 + L), { dash: true, pen: 'c', w: 1.4 }),
    poly('wt', [at(X - s / 2 + 3, 14 + L), at(X + s / 2 - 3, 14 + L), at(X + s / 2, 14 + L + s), at(X - s / 2, 14 + L + s)], { pen: 'b', fill: 0.4, w: 2 }),
    ...(yt ? [txt('yt', at(104, 14 + n0 + Math.max(12, ext / 2)), yt, { pen: 'c', size: 14.5, bold: true, anchor: 'l' })] : []),
    ...lab('xt', X + 2, 186, xt, 'b'),
  ];
};
/** 線香。上から燃えていく。y＝燃えた長さ、my＝はじめの長さ */
export const incense: Pic = ({ y, my, xt, yt }) => {
  const H = 122,
    top = 28,
    b = H * Math.min(1, y / my),
    X = 60;
  return [
    boxAt('bowl', 36, top + H, 48, 14, { pen: 'g', fill: 0.2, w: 2, enter: 'none' }),
    seg('gone', at(X, top), at(X, top + b), { dash: true, pen: 'c', w: 3 }),
    seg('stick', at(X, top + b), at(X, top + H), { w: 6, pen: 'k', o: b >= H - 0.5 ? 0 : 0.75 }),
    circ('fire', at(X, top + b), 4.2, { pen: 'e', fill: 0.9, w: 1 }),
    curve('smoke', Array.from({ length: 13 }, (_, i) => at(X + 5 * Math.sin(i / 1.8), top + b - 5 - i * 1.5)), { pen: 'g', w: 1.6, o: 0.6 }),
    ...(b > 4 ? brace3('bb', X + 14, top, top + b) : []),
    ...(yt ? [txt('yt', at(X + 24, top + Math.max(9, b / 2)), yt, { pen: 'c', size: 14.5, bold: true, anchor: 'l' })] : []),
    ...lab('xt', CX, 184, xt, 'b'),
  ];
};
/** 水そうに水がたまっていく。深さが y */
export const fill: Pic = ({ y, my, xt, yt }) => {
  const H = 108,
    bot = 158,
    x0 = 14,
    w = 66,
    h = H * Math.min(1, y / my);
  return [
    /* じゃ口と、落ちる水 */
    curve('tap', [at(20, 30), at(44, 30), at(50, 37)], { pen: 'g', w: 7, enter: 'none' }),
    boxAt('fall', 48, 38, 5, Math.max(1, bot - h - 38), { pen: 'a', fill: 0.35, line: false }),
    boxAt('water', x0, bot - h, w, Math.max(0.5, h), { pen: 'a', fill: 0.28, w: 1.6 }),
    curve('glass', [at(x0, bot - H), at(x0, bot), at(x0 + w, bot), at(x0 + w, bot - H)], { pen: 'k', w: 2.4, enter: 'none' }),
    ...(h > 4 ? brace3('bb', x0 + w + 12, bot - h, bot) : []),
    ...(yt ? [txt('yt', at(x0 + w + 20, bot - Math.max(9, h / 2)), yt, { pen: 'c', size: 14.5, bold: true, anchor: 'l' })] : []),
    ...lab('xt', x0 + w / 2, 177, xt, 'b'),
  ];
};
/** たての寸法（上下のはしに短い線） */
const brace3 = (id: string, x: number, y0: number, y1: number): El[] => [seg(`${id}-l`, at(x, y0), at(x, y1), { pen: 'c', w: 1.8 }), seg(`${id}-a`, at(x - 4, y0), at(x + 4, y0), { pen: 'c', w: 1.8 }), seg(`${id}-b`, at(x - 4, y1), at(x + 4, y1), { pen: 'c', w: 1.8 })];

const person = (id: string, x: number, y: number, pen: Pen, k = 1, o = 1): El[] => [
  circ(`${id}-h`, at(x, y - 15 * k), 4.2 * k, { pen, fill: 0.7, w: 1, o, enter: 'pop' }),
  poly(`${id}-b`, [at(x - 5 * k, y), at(x - 3.5 * k, y - 10 * k), at(x + 3.5 * k, y - 10 * k), at(x + 5 * k, y)], { pen, fill: 0.7, w: 1, o, enter: 'pop' }),
];
/** x 人の絵。21人までは人数どおり。もっと多いときは「絵1つは、約5人」とことわる */
function people(x: number, mx: number): El[] {
  const big = mx <= 10,
    u = mx <= 21 ? 1 : per(mx, 14),
    c = big ? 5 : 7,
    [y0, dy, k] = big ? [48, 28, 1.1] : u === 1 ? [42, 23, 0.9] : [60, 26, 1],
    els: El[] = u > 1 ? [word('per', CX, 29, note(x, u, '人'))] : [];
  for (let i = 0; i < many(x, u); i++) els.push(...person(`p${i}`, 17 + (big ? 27 : 18) * (i % c), y0 + dy * Math.floor(i / c), 'b', k));
  return els;
}
/** 行列の人と、待ち時間 */
export const queue: Pic = ({ x, y, mx, my, xt, yt }) => [word('nx', CX, 13, '前にならぶ人'), ...people(x, mx), ...lab('xt', CX, 103, xt, 'b'), ...hbar('v', 140, y / my, yt, 'c', '待つ時間')];
/** 震源と観測した所、地震計のゆれ */
export const quake: Pic = ({ x, y, mx, my, xt, yt }) => {
  const d = 14 + 104 * (y / my),
    s = 12 + 74 * (x / mx),
    wave: P2[] = Array.from({ length: 121 }, (_, i) => {
      const X = 8 + (132 * i) / 120,
        amp = X < 18 ? 0 : X < 18 + s ? 3.5 : 14 * Math.exp(-(X - 18 - s) / 70);
      return at(X, 140 + amp * Math.sin(i * 1.35));
    });
  return [
    word('n1', 20, 16, '震源'),
    seg('gd', at(12, 36), at(12 + d, 36), { pen: 'c', w: 3 }),
    circ('c1', at(12, 36), 9, { pen: 'e', w: 1.5, o: 0.6 }),
    dotp('c0', at(12, 36), { pen: 'e', r: 5 }),
    poly('st', [at(12 + d - 7, 36), at(12 + d, 24), at(12 + d + 7, 36)], { pen: 'c', fill: 0.6, w: 1.4 }),
    ...lab('yt', CX, 56, yt, 'c'),
    word('n2', CX, 100, '地震計のゆれ'),
    curve('wv', wave, { w: 1.7, pen: 'k' }),
    seg('pa', at(18, 122), at(18, 164), { pen: 'b', w: 1.4, dash: true }),
    seg('sa', at(18 + s, 122), at(18 + s, 164), { pen: 'b', w: 1.4, dash: true }),
    seg('ps', at(18, 164), at(18 + s, 164), { pen: 'b', w: 2.4, ends: '<>' }),
    ...lab('xt', Math.max(34, 18 + s / 2), 181, xt, 'b'),
  ];
};
/** 形のぐにゃっとしたふち（正方形 → いろいろな形 へ、なめらかに変わる） */
export const sheetShape =
  (sq: number): Pic =>
  ({ x, y, my, xt, yt, first }) => {
    const m = first ? 0 : Math.min(1, (3 * Math.abs(y - sq)) / sq);
    const R = 41 * Math.sqrt(y / my),
      p: P2[] = Array.from({ length: 48 }, (_, i) => {
        const a = (i / 48) * Math.PI * 2,
          c = Math.cos(a),
          s = Math.sin(a),
          q = 1 / Math.max(Math.abs(c), Math.abs(s)),
          b = 1.13 + 0.16 * Math.sin(3 * a + 0.6) + 0.1 * Math.cos(5 * a),
          r = R * (q * (1 - m) + b * m);
        return at(CX + r * c, 74 + r * s);
      });
    return [poly('pp', p, { pen: 'c', fill: 0.25, w: 2 }), ...lab('yt', CX, mWidth(mxOf(yt)) * 14 > 2 * R - 8 ? 74 - R * 1.3 - 12 : 74, yt, 'c', 14), ...scale(148, xt, 'b')].filter((e) => x > 0 || e.id !== 'pp');
  };

/* ================ 反比例 ================ */

/** 歯車の形。n は歯の数、r は歯のまん中までの半径、a は回した角（度） */
export function gear(id: string, cx: number, cy: number, r: number, n: number, a: number, pen: Pen, o = 1): El[] {
  const h = Math.min(4.6, (r * 2.4) / n + 1.2),
    p: P2[] = [];
  for (let i = 0; i < n; i++)
    for (const [t, d] of [[-0.3, -h], [-0.17, h], [0.17, h], [0.3, -h]] as const) {
      const w = (((i + t) * 360) / n + a) * (Math.PI / 180);
      p.push(at(cx + (r + d) * Math.cos(w), cy - (r + d) * Math.sin(w)));
    }
  const m = (a * Math.PI) / 180;
  return [
    poly(`${id}-g`, p, { pen, fill: 0.22, w: 1.7, o, enter: 'fade' }),
    seg(`${id}-m`, at(cx, cy), at(cx + (r - h - 1) * Math.cos(m), cy - (r - h - 1) * Math.sin(m)), { pen, w: 3, o }),
    circ(`${id}-c`, at(cx, cy), 3.5, { pen, fill: 0.9, w: 1, o }),
  ];
}
/** 図にかく歯の数。比を変えずに、読めるくらいまでへらす */
export function drawn(a: number, b: number): [number, number] {
  const k = Math.max(1, Math.ceil(Math.max(a, b) / 26));
  return [Math.max(5, Math.round(a / k)), Math.max(5, Math.round(b / k))];
}
/** かみ合う2つの歯車。A は決まっていて、B の歯の数が x、回転数が y。turn は A が何回まわったか */
export const gears =
  (ta: number, A: { t: string; n: string }): Pic =>
  ({ x, xt, yt, turn, first }) => {
    const S = 63,
      ra = Math.max(9, Math.min(54, (S * ta) / (ta + x))),
      rb = S - ra,
      [na, nb] = drawn(ta, x),
      xa = 10 + ra,
      xb = xa + S,
      y = 94;
    /* かみ合う所（A の右、B の左）で、A の歯と B のみぞが向かい合うように置く */
    return [
      ...gear('A', xa, y, ra, na, -turn * 360, 'b'),
      ...gear('B', xb, y, rb, nb, 180 + 180 / nb + ((turn * 360) * na) / nb, 'c', first ? 0.35 : 1),
      word('An', 30, 15, '"歯車A"', 13),
      ...lab('At', 30, 176, A.t, 'g', 13),
      ...lab('Ay', 30, 193, A.n, 'g', 13),
      word('Bn', 112, 15, '"歯車B"', 13),
      /* 分数は背が高いので、少しはなす */
      ...lab('xt', 112, (xt + yt).includes('[') ? 164 : 176, xt, 'b', 14),
      ...lab('yt', 112, (xt + yt).includes('[') ? 188 : 193, yt, 'c', 14),
    ];
  };
/** 水そうに水を入れる（またはぬく）。x＝1分間の量（水の太さ）、y＝時間 */
export const tank =
  (out: boolean): Pic =>
  ({ x, y, mx, my, xt, yt }) => {
    const w = 3 + 15 * (x / mx);
    return [
      ...beaker('tk', { x: 24, y: 58, w: 84, h: 58, level: 0.94, pen: 'a' }),
      ...(out
        ? [boxAt('fl', 108, 108, 16, 5, { pen: 'a', fill: 0.3, w: 1.4 }), boxAt('st', 124 - w / 2, 112, w, 34, { pen: 'b', fill: 0.45, line: false })]
        : [curve('fc', [at(18, 26), at(60, 26), at(66, 32)], { pen: 'g', w: 7, enter: 'none' }), boxAt('st', 66 - w / 2, 32, w, 34, { pen: 'b', fill: 0.45, line: false })]),
      ...(xt ? [txt('xt', out ? at(CX, 42) : at(80, 20), xt, { pen: 'b', size: 13.5, bold: true, anchor: out ? 'c' : 'l' })] : []),
      ...hbar('v', 150, y / my, yt, 'c', out ? '空になるまで' : 'いっぱいまで', { h: 14 }),
    ];
  };
/** てんびん。左は決まっている。右の重さ x、きょり y。turn は、かたむき（0 でつりあい） */
export const balance =
  (wl: number, dl: number, tl: string, el: string): Pic =>
  ({ x, y, mx, my, xt, yt, turn, first }) => {
    const D = Math.max(dl, my),
      W = Math.max(wl, mx),
      k = 60 / D,
      cy = 62,
      a = turn * 0.16,
      P = (d: number): [number, number] => [CX + d * k * Math.cos(a), cy + d * k * Math.sin(a)];
    const box = (id: string, d: number, w: number, pen: Pen): El[] => {
      const [px, py] = P(d),
        s = 13 + 14 * Math.sqrt(w / W);
      return [seg(`${id}-s`, at(px, py), at(px, py + 22), { pen: 'g', w: 1.6 }), boxAt(`${id}-b`, px - s / 2, py + 22, s, s, { pen, fill: 0.4, w: 2 })];
    };
    const e0 = P(-D * 1.04),
      e1 = P(D * 1.04);
    return [
      poly('fu', [at(CX - 11, cy + 88), at(CX, cy + 3), at(CX + 11, cy + 88)], { pen: 'g', fill: 0.1, w: 1.6, enter: 'none' }),
      seg('bm', at(...e0), at(...e1), { w: 4.5 }),
      ...box('L', -dl, wl, 'g'),
      ...(first ? [] : box('R', y, x, 'b')),
      seg('dl', at(CX - dl * k, 40), at(CX - 2, 40), { pen: 'g', w: 1.8, ends: '<>' }),
      ...lab('dlt', Math.max(24, CX - (dl * k) / 2), 25, el, 'g', 13),
      ...(first ? [] : [seg('dr', at(CX + 2, 40), at(CX + y * k, 40), { pen: 'c', w: 2.4, ends: '<>' })]),
      ...lab('yt', Math.min(120, CX + 10 + (y * k) / 2), 25, yt, 'c', 14),
      ...lab('wlt', 32, 170, tl, 'g', 13.5),
      ...lab('xt', 112, 170, xt, 'b', 14.5),
    ];
  };
/** 電子レンジ */
export const oven: Pic = ({ x, y, mx, my, xt, yt }) => {
  const k = x / mx,
    els: El[] = [];
  for (let i = 0; i < 4; i++) els.push(curve(`w${i}`, Array.from({ length: 17 }, (_, j) => at(26 + 15 * i + (2 + 4 * k) * Math.sin(j / 1.6), 48 + 2.5 * j)), { pen: 'b', w: 1 + 2.4 * k }));
  return [
    boxAt('ob', 6, 34, 132, 74, { pen: 'g', fill: 0.1, w: 2.2, enter: 'none' }),
    boxAt('ow', 14, 42, 74, 58, { pen: 'g', fill: 0.02, w: 1.5, enter: 'none' }),
    ...els,
    ...lab('xt', 113, 62, xt, 'b', 13),
    circ('kn', at(113, 88), 7, { pen: 'g', w: 2, enter: 'none' }),
    ...hbar('v', 144, y / my, yt, 'c', 'あたためる時間'),
  ];
};
/** 人数と日数。たてが人、よこが日の長方形（仕事の全体） */
export const work =
  (unit: string): Pic =>
  ({ x, y, mx, my, xt, yt }) =>
    [word('nx', CX, 12, 'はたらく人'), ...people(x, mx), ...lab('xt', CX, 102, xt, 'b'), ...hbar('v', 140, y / my, yt, 'c', unit)];
/** ランドルト環。すき間 x。全体の直径は、すき間の5倍 */
export const ring: Pic = ({ x, mx, xt, yt }) => {
  const g = Math.max(3, 17 * (x / mx)),
    R = 2.5 * g,
    r = 2 * g,
    a = (Math.asin(0.5 / 2) * 180) / Math.PI,
    cy = 84;
  const p: P2[] = [],
    A = (deg: number, q: number): P2 => at(66 + q * Math.cos((deg * Math.PI) / 180), cy - q * Math.sin((deg * Math.PI) / 180));
  for (let i = 0; i <= 40; i++) p.push(A(a * 0.8 + ((360 - 1.6 * a) * i) / 40, R));
  for (let i = 40; i >= 0; i--) p.push(A(a + ((360 - 2 * a) * i) / 40, r));
  return [
    poly('rg', p, { fill: 0.85, w: 1 }),
    seg('gp', at(66 + R + 5, cy - g / 2), at(66 + R + 5, cy + g / 2), { pen: 'b', w: 3 }),
    word('nx', 104, 11, 'すき間'),
    seg('gl', at(66 + R + 6, cy - g / 2 - 2), at(110, 40), { pen: 'b', w: 1, dash: true }),
    ...lab('xt', 108, 28, xt, 'b', 14.5),
    word('ny', CX, 160, '見分けられる人の視力'),
    ...lab('yt', CX, 180, yt, 'c', 16),
  ];
};
/** 同じ道のりを進む。x＝速さ（矢印の長さ）、y＝時間 */
export const run =
  (by: 'walk' | 'bike' | 'car', dist: string): Pic =>
  ({ x, y, mx, my, xt, yt }) => [
    seg('rd', at(6, 74), at(140, 74), { w: 3, pen: 'g', enter: 'none' }),
    dotp('r0', at(6, 74), { pen: 'g', r: 4 }),
    dotp('r1', at(140, 74), { pen: 'g', r: 4 }),
    ...lab('dst', CX, 90, dist, 'd', 14),
    ...walker('mv', 28, 72, { by, pen: 'b' }),
    seg('sp', at(52, 56), at(56 + 80 * (x / mx), 56), { pen: 'b', w: 3.4, ends: '>' }),
    ...lab('xt', 92, 36, xt, 'b', 14),
    ...hbar('v', 134, y / my, yt, 'c', 'かかる時間'),
  ];
/** 長方形。よこ x、たて y、面積 a */
export const rectPic =
  (area: string): Pic =>
  ({ x, y, mx, my, xt, yt }) => {
    const w = 90 * (x / mx),
      h = 120 * (y / my);
    /* 長方形が細くて、中に面積の数が入らないときは、上に出す */
    const aw = mWidth(mxOf(area)) * 13.5,
      thin = aw > w - 6;
    return [
      boxAt('rc', 52, 158 - h, w, h, { pen: 'd', fill: 0.2, w: 2 }),
      ...(area ? [txt('ar', thin ? at(52 + Math.max(w / 2, aw / 2 - 20), 158 - h - 12) : at(52 + w / 2, 158 - h / 2), area, { pen: 'd', size: 13.5, bold: true })] : []),
      ...lab('xt', 52 + Math.max(w / 2, 16), 176, xt, 'b', 14),
      ...(yt ? [txt('yt', at(48, 158 - h / 2), yt, { pen: 'c', size: 13, bold: true, anchor: 'r' })] : []),
    ];
  };
