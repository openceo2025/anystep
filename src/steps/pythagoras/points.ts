/* まとめ（要点と、動かせる図） */
import { polar, type P2 } from '../../figure/geom.ts';
import { ang, circ, dotp, poly, seg, txt, type El, type Scene } from '../../figure/scene.ts';
import { ctr, eq, left } from '../../kit/line.ts';
import { fourFig, rootLen, squaresOn } from '../../kit/pythag.ts';
import type { Point } from '../../kit/theme.ts';
import { vals } from '../../kit/vals.ts';
import { Q } from '../../core/rational.ts';
import { grid } from './coord.ts';
import { draw, FW, type Geo } from './fig.ts';

const rt = (n: number): string => rootLen(Q(n)).s;
const r1 = (x: number): string => String(Math.round(x * 10) / 10);
const paper = (h: number, alt: string, els: El[]): Scene => ({ view: { x0: 0, y0: 0, x1: FW, y1: h }, pad: [0, 0, 0, 0], h, alt, els });

/* ---- 1. 3つの正方形 ---- */
const sqs = (a: number, b: number): Scene => squaresOn({ a, b, st: 1, areas: [`${a * a}`, `${b * b}`, `${a * a + b * b}`], alt: `直角をはさむ2辺が ${a} と ${b} の直角三角形と、3つの正方形` });

/* ---- 3. 角を変えると、2乗の和はどうなるか ---- */
function open(d: number): Scene {
  const u = 27,
    C: P2 = [150, 122],
    B: P2 = [C[0] + 4 * u, C[1]],
    A = polar(C, 3 * u, d);
  const c2 = 25 - 24 * Math.cos((d * Math.PI) / 180);
  const w = 6.4,
    x0 = 30;
  const right = d === 90;
  const bar = (id: string, x: number, y: number, n: number, pen: 'a' | 'c' | 'b', v: string): El[] => [poly(id, [[x, y], [x + n * w, y], [x + n * w, y + 20], [x, y + 20]], { pen, fill: 0.25, w: 1.6, enter: 'none' }), txt(`${id}t`, [x + (n * w) / 2, y + 10], v, { pen, bold: true, size: 14, enter: 'none' })];
  return paper(238, `2辺が 3 と 4 で、その間の角が ${d}度の三角形。下の帯は、2乗の和と、いちばん長い辺の2乗`, [
    seg('CB', C, B, { pen: 'a', w: 3.2, enter: 'none' }),
    seg('CA', C, A, { pen: 'c', w: 3.2, enter: 'none' }),
    seg('AB', A, B, { pen: 'b', w: 3.2, enter: 'none' }),
    dotp('dA', A, { pen: 'c', r: 6 }),
    txt('l4', [C[0] + 2 * u, C[1] - 13], '4', { pen: 'a', bold: true, size: 16, enter: 'none' }),
    txt('l3', [(C[0] + A[0]) / 2 + 14 * Math.cos(((d + 90) * Math.PI) / 180), (C[1] + A[1]) / 2 + 14 * Math.sin(((d + 90) * Math.PI) / 180)], '3', { pen: 'c', bold: true, size: 16, enter: 'none' }),
    txt('lc', [(A[0] + B[0]) / 2 + 12, (A[1] + B[1]) / 2 + 13], 'c', { pen: 'b', bold: true, size: 16, enter: 'none' }),
    ang('dg', B, C, A, { r: 16, w: 1.6, fill: 0.14, ...(right ? { right: true, r: 12, pen: 'e' as const } : {}), enter: 'none' }),
    txt('deg', polar(C, 34, d / 2), `${d}°`, { size: 14, enter: 'none', ...(right ? { pen: 'e' as const, bold: true } : {}) }),
    ...bar('b9', x0, 56, 9, 'c', '9'),
    ...bar('b16', x0 + 9 * w, 56, 16, 'a', '16'),
    ...bar('bc', x0, 28, c2, 'b', r1(c2)),
    seg('mk', [x0 + 25 * w, 22], [x0 + 25 * w, 82], { pen: 'e', dash: true, w: 2, enter: 'none' }),
  ]);
}

/* ---- 4. なわで直角 ---- */
const rope = (): Scene => {
  const u = 34,
    C: P2 = [104, 40];
  const at = (x: number, y: number): P2 => [C[0] + x * u, C[1] + y * u];
  const ks: P2[] = [...[0, 1, 2, 3].map((i) => at(i, 0)), ...[0, 1, 2, 3, 4].map((i) => at(4 - i * 0.8, i * 0.6)), ...[2, 1].map((i) => at(0, i))];
  return paper(176, '12等分したなわを、3、4、5 の長さで折って作った直角三角形', [
    seg('r4', at(0, 0), at(4, 0), { pen: 'a', w: 3 }), seg('r3', at(0, 0), at(0, 3), { pen: 'c', w: 3 }), seg('r5', at(4, 0), at(0, 3), { pen: 'b', w: 3 }),
    ...ks.map((p, i) => circ(`k${i}`, p, 4, { fill: 1, w: 1 })), circ('k12', at(0, 3), 4, { fill: 1, w: 1 }),
    txt('t4', [C[0] + 2 * u, C[1] - 18], '4', { pen: 'a', bold: true, size: 17 }), txt('t3', [C[0] - 18, C[1] + 1.5 * u], '3', { pen: 'c', bold: true, size: 17 }), txt('t5', [C[0] + 2 * u + 16, C[1] + 1.5 * u + 14], '5', { pen: 'b', bold: true, size: 17 }),
    poly('ra', [[C[0], C[1] + 13], [C[0] + 13, C[1] + 13], [C[0] + 13, C[1]]], { open: true, pen: 'e', w: 2.2 }),
  ]);
};

/* ---- 5. 特別な直角三角形 ---- */
const both = (): Scene => {
  const A: P2[] = [[40, 44], [140, 44], [140, 144]],
    k = 58,
    B: P2[] = [[222, 44], [222 + k, 44], [222, 44 + k * Math.sqrt(3)]];
  const lab = (id: string, x: number, y: number, v: string, pen?: 'a' | 'b' | 'c'): El => txt(id, [x, y], v, { size: pen ? 17 : 13, ...(pen ? { pen, bold: true } : {}) });
  const sq = (id: string, p: P2, d: 1 | -1): El => poly(id, [[p[0], p[1] + 11], [p[0] + 11 * d, p[1] + 11], [p[0] + 11 * d, p[1]]], { open: true, w: 1.8 });
  return paper(184, '45度・45度・90度の三角形は 1:1:√2、30度・60度・90度の三角形は 1:2:√3', [
    poly('t1', A, { pen: 'b', fill: 0.08, line: false }), poly('t2', B, { pen: 'b', fill: 0.08, line: false }),
    seg('a1', A[0], A[1], { pen: 'a', w: 3.2 }), seg('a2', A[1], A[2], { pen: 'a', w: 3.2 }), seg('a3', A[0], A[2], { pen: 'b', w: 3.2 }),
    seg('b1', B[0], B[1], { pen: 'a', w: 3.2 }), seg('b2', B[0], B[2], { pen: 'c', w: 3.2 }), seg('b3', B[1], B[2], { pen: 'b', w: 3.2 }),
    sq('q1', A[1], -1), sq('q2', B[0], 1),
    lab('l1', 90, 28, '1', 'a'), lab('l2', 154, 94, '1', 'a'), lab('l3', 78, 104, '√{2}', 'b'),
    lab('m1', 222 + k / 2, 28, '1', 'a'), lab('m2', 202, 94, '√{3}', 'c'), lab('m3', 268, 100, '2', 'b'),
    lab('g1', 74, 53, '45°'), lab('g2', 128, 112, '45°'), lab('g3', 256, 56, '60°'), lab('g4', 236, 92, '30°'),
  ]);
};

/* ---- 6・7. 補助線 ---- */
const isoG: Geo = { P: { A: [0, 1.25], B: [-0.8, 0], C: [0.8, 0], H: [0, 0] }, segs: ['AB', 'BC', 'CA'], h: 190 };
const highs = [
  draw(isoG, { names: 'ABC', alt: '二等辺三角形 ABC' }),
  draw(isoG, { names: 'ABCH', help: ['AH'], tick: { BH: 1, HC: 1 }, more: ['BH', 'HC'], angs: [{ a: 'AHB', right: true }], alt: '頂点 A から底辺に垂線 AH をひいた図。H は底辺の真ん中' }),
  draw(isoG, { names: 'ABCH', help: ['AH'], tri: ['BH', 'AH', 'AB'], dim: true, alt: '左半分の直角三角形 ABH に色がついた図' }),
];
const cir: Geo = { P: { O: [0, 0], A: [-0.8, -0.6], B: [0.8, -0.6], H: [0, -0.6], P: [2.3, 0], T: polar([0, 0], 1, (Math.acos(1 / 2.3) * 180) / Math.PI) }, segs: ['AB', 'PT', { s: 'OP', o: 0.6, w: 1.8 }], circs: [{ c: 'O', r: 1 }], h: 210, box: { x0: 24, x1: 315, y0: 20, y1: 20 } };
const circlePic = draw(cir, { names: 'OABHPT', help: ['OA', 'OH', 'OT'], fills: [{ p: 'OAH', pen: 'a', fill: 0.2 }, { p: 'OTP', pen: 'c', fill: 0.2 }], angs: [{ a: 'OHA', right: true }, { a: 'OTP', right: true }], alt: '円 O の弦 AB に中心から垂線 OH をひき、円の外の点 P からの接線 PT に半径 OT をひいた図' });

/* ---- 8. 2点間の距離 ---- */
const RG = { x0: -5, x1: 6, y0: -3, y1: 5 };
const U = 27,
  O8: P2 = [5 * U + 24, 3 * U + 14];
const f8 = (p: P2): P2 => [O8[0] + p[0] * U, O8[1] + p[1] * U];
const A8: P2 = [-2, -1];
const cl = (x: number, a: number, b: number): number => Math.min(b, Math.max(a, Math.round(x)));
function two(x: number, y: number): Scene {
  const A = f8(A8),
    B = f8([x, y]),
    C = f8([x, A8[1]]);
  const [dx, dy] = [Math.abs(x - A8[0]), Math.abs(y - A8[1])];
  const els: El[] = [...grid(RG)(f8, U).filter((e) => !e.id.startsWith('t_')), txt('o8', f8([0, 0]), '"O"', { dx: -9, dy: 9, size: 13, enter: 'none' })];
  if (dx && dy) els.push(poly('tri', [A, B, C], { pen: 'b', fill: 0.12, line: false, enter: 'none' }));
  if (dx) els.push(seg('dx', A, C, { pen: 'a', w: 2.6, dash: true, enter: 'none' }), txt('tx', [(A[0] + C[0]) / 2 + (x + A8[0] === 0 ? 11 : 0), A[1]], `${dx}`, { dy: y >= A8[1] ? 13 : -13, pen: 'a', bold: true, size: 15, enter: 'none' }));
  if (dy) els.push(seg('dy', C, B, { pen: 'c', w: 2.6, dash: true, enter: 'none' }), txt('ty', [C[0], (B[1] + C[1]) / 2], `${dy}`, { dx: x >= A8[0] ? 12 : -12, pen: 'c', bold: true, size: 15, enter: 'none' }));
  if (dx || dy) els.push(seg('ab', A, B, { pen: 'b', w: 3, enter: 'none' }));
  els.push(dotp('A', A, { r: 5 }), dotp('B', B, { pen: 'e', r: 8 }), txt('nA', A, 'A', { dx: x >= A8[0] ? -13 : 13, dy: y >= A8[1] ? 13 : -13, size: 15, enter: 'none' }), txt('nB', B, 'B', { dx: x >= A8[0] ? 15 : -15, dy: y >= A8[1] || y < -2 ? -13 : 12, pen: 'e', bold: true, size: 15, enter: 'none' }));
  return paper(8 * U + 32, `点 A(−2, −1) と 点 B(${x}, ${y}) を結んだ図`.replace(/-/g, '−'), els);
}

/* ---- 9. うずまき ---- */
const spiral = (n: number): Scene => {
  const o: P2 = [176, 66],
    k = 50;
  const ps: P2[] = [[o[0] + k, o[1]]];
  let d = 0;
  for (let i = 1; i <= n; i++) {
    d += (Math.atan(1 / Math.sqrt(i)) * 180) / Math.PI;
    ps.push(polar(o, k * Math.sqrt(i + 1), d));
  }
  return paper(212, `長さ1の辺をつぎつぎにつないだ、直角三角形${n}個のうずまき`, ps.slice(1).flatMap((p, i) => [
    poly(`f${i}`, [o, ps[i], p], { pen: i % 2 ? 'a' : 'b', fill: 0.12, line: false }),
    seg(`u${i}`, ps[i], p, { pen: 'c', w: 2.6 }), seg(`r${i}`, o, p, { pen: 'b', w: 2.4 }),
    txt(`t${i}`, polar(o, k * Math.sqrt(i + 2) * 0.72, (Math.atan2(p[1] - o[1], p[0] - o[0]) * 180) / Math.PI), rt(i + 2), { box: true, size: 13, pen: 'b' }),
  ]).concat([seg('r', o, ps[0], { w: 2.4 }), txt('t', [o[0] + k / 2, o[1] - 12], '1', { size: 14 })]));
};

/* ---- 10. 高さの2乗を2通りに ---- */
const t3: Geo = { P: { A: [5, 12], B: [0, 0], C: [14, 0], H: [5, 0] }, segs: ['AB', 'BC', 'CA'], h: 200 };
const triX = draw(t3, { names: 'ABCH', labs: { AB: '13', CA: '15', BH: { v: 'x', pen: 'e' }, HC: { v: '14-x', pen: 'e' } }, more: [{ s: 'AH', pen: 'e', w: 3, dash: true }], fills: [{ p: 'ABH', pen: 'a', fill: 0.24 }, { p: 'ACH', pen: 'c', fill: 0.24 }], angs: [{ a: 'AHB', right: true }], alt: '3辺が 13、14、15 の三角形を、高さ AH で2つに分けた図' });

export const points: Point[] = [
  {
    title: '三平方の定理',
    text: '直角三角形の、直角をはさむ2辺を $#a{a}$、$#c{b}$、**斜辺**を $#b{c}$ とすると、いつでも\n$#a{a^2}+#c{b^2}=#b{c^2}$\nこれを**三平方の定理**（ピタゴラスの定理）という。2つの正方形の面積の和が、大きい正方形の面積になる。',
    lab: {
      params: [{ id: 'a', name: '$a$', min: 2, max: 8, step: 1, init: 3 }, { id: 'b', name: '$b$', min: 2, max: 8, step: 1, init: 4 }],
      scene: ({ a, b }) => sqs(a, b),
      say: ({ a, b }) => `$#a{${a * a}}+#c{${b * b}}=#b{${a * a + b * b}}$。だから、斜辺は $c=${rt(a * a + b * b)}$`,
      hint: '$a$ と $b$ を動かしてみよう。斜辺が整数になるのは、どんなとき？',
    },
    warn: '$c=a+b$ ではない。長さではなく、**2乗**をたす。2乗のまま答えず、さいごに平方根になおすこと。',
    ex: vals('leg', [6, 8], ['hyp']),
  },
  {
    title: 'なぜ成り立つの？',
    text: '同じ直角三角形4枚を、1辺 $a+b$ の正方形の中にならべる。置き方を変えても、**すきまの面積は同じ**。はじめのすきまは $#b{c^2}$、あとのすきまは $#a{a^2}$ と $#c{b^2}$。',
    play: [fourFig(0), fourFig(1), fourFig(2)],
    lines: [eq('(a+b)^2-4×[1/2]ab', 'a^2+b^2')],
    warn: '$(a+b)^2$ を展開したときの $2ab$ を落とさないこと。三角形4枚の面積 $2ab$ と、ちょうど消し合う。',
    ex: vals('pf', [], ['four']),
  },
  {
    title: '斜辺でない辺は、ひき算',
    text: '斜辺は、**直角の向かい**にある、いちばん長い辺。求めるのが斜辺ならたし算、斜辺でない辺ならひき算になる。',
    lines: [left('"斜辺："c^2=a^2+b^2'), left('"ほかの辺："a^2=c^2-b^2')],
    fig: squaresOn({ a: 3, b: 4, st: 0, sides: ['a', 'b', 'c'], hot: 'c', alt: '直角の向かいの斜辺が光っている直角三角形' }),
    warn: '図の下や右にある辺が、斜辺とはかぎらない。先に**直角の印**をさがす。',
    ex: vals('leg', [13, 5], ['leg']),
  },
  {
    title: '三平方の定理の逆',
    text: '3辺の長さに $a^2+b^2=c^2$ が成り立てば、その三角形は、$c$ の向かいの角が $90°$ の**直角三角形**。成り立たないときは、くらべた大きさで、鋭角か鈍角かもわかる。',
    lab: {
      params: [{ id: 'd', name: '角', min: 70, max: 140, step: 5, init: 70, fmt: (v) => `${v}°` }],
      scene: ({ d }) => open(d),
      say: ({ d }) => (d === 90 ? '$3^2+4^2=c^2$。**ぴったり同じ**になるのは、$90°$ のときだけ' : d < 90 ? '$3^2+4^2>c^2$。$c$ が短いので、**鋭角三角形**' : '$3^2+4^2<c^2$。$c$ が長いので、**鈍角三角形**'),
      drag: [{ id: 'dA', move: (p) => ({ d: Math.min(140, Math.max(70, Math.round((Math.atan2(p[1] - 122, p[0] - 150) * 180) / Math.PI / 5) * 5)) }) }],
      hint: '点を動かして、2本の帯の長さが同じになる角をさがそう',
    },
    warn: 'くらべるのは、**いちばん長い辺**の2乗。「三平方の定理が成り立つから」ではなく「三平方の定理の**逆**から」と書く。',
    ex: vals('inv', [8, 17, 15]),
  },
  {
    title: 'よく出る整数の組',
    text: '$a^2+b^2=c^2$ を満たす自然数の組を**ピタゴラス数**という。何倍かしても成り立つ（$3、4、5$ → $6、8、10$）。\n昔の人は、12等分した**なわ**を $3$・$4$・$5$ に折って、直角を作ったといわれている。',
    lines: [ctr('(3, 4, 5)"  "(5, 12, 13)"  "(8, 15, 17)'), ctr('(7, 24, 25)"  "(20, 21, 29)')],
    fig: rope(),
    warn: '$3$ と $4$ があっても、$4$ が斜辺なら、残りは $5$ ではなく $√{7}$。',
    ex: vals('inv', [5, 13, 12]),
  },
  {
    title: '特別な直角三角形の、辺の比',
    text: '$45°$・$45°$・$90°$ は**正方形の半分**で $1:1:√{2}$。$30°$・$60°$・$90°$ は**正三角形の半分**で $1:2:√{3}$。1辺がわかれば、残りの2辺が求められる。',
    fig: both(),
    warn: '$2$ は**斜辺**、$√{3}$ は2番目に長い辺。取りちがえに注意。角度がわからないときは、この比は使えない。',
    ex: vals('sp', [8], ['h30']),
  },
  {
    title: '高さをひいて、直角三角形を作る',
    text: '直角が無い図形では、**垂線**をひいて直角三角形を作る。二等辺三角形や正三角形の高さは、底辺を2等分する。台形は、長方形と直角三角形に、正六角形は、正三角形6つに分ける。',
    play: highs,
    lines: [left('"1辺が "a" の正三角形"'), ctr('"高さ" [√{3}/2]a"　面積" [√{3}/4]a^2')],
    warn: '底辺を半分にするのをわすれない。面積を聞かれているなら、高さで止まらないこと。',
    ex: vals('iso', [5, 6]),
  },
  {
    title: '円の弦と接線',
    text: '**弦**：中心から垂線をひくと、弦を2等分する。半径が斜辺になる。\n**接線**：接点に半径をひくと、垂直に交わる。中心と外の点を結ぶ線が斜辺になる。\n直径を1辺とする三角形は、円周角が $90°$ の直角三角形。',
    fig: circlePic,
    warn: '求めた $AH$ は、弦の**半分**。2倍するのをわすれない。直径を半径として使わないこと。',
    ex: vals('chord', [5, 3], ['ab']),
  },
  {
    title: '2点間の距離',
    text: '座標平面では、$x$座標の差と $y$座標の差が、直角をはさむ2辺になる。ななめの距離は、三平方の定理で求める。',
    lab: {
      params: [{ id: 'x', name: 'Bのx座標', min: -5, max: 5, step: 1, init: 2 }, { id: 'y', name: 'Bのy座標', min: -3, max: 4, step: 1, init: 2 }],
      scene: ({ x, y }) => two(x, y),
      say: ({ x, y }) => {
        const [p, q] = [Math.abs(x + 2), Math.abs(y + 1)];
        if (!p && !q) return '$A$ と $B$ が同じ点。距離は $0$';
        if (!p || !q) return `まっすぐなので、差がそのまま距離。$AB=${p + q}$`;
        return `$AB^2=#a{${p}^2}+#c{${q}^2}=${p * p + q * q}$。だから $AB=${rt(p * p + q * q)}$`;
      },
      drag: [{ id: 'B', move: (p) => ({ x: cl((p[0] - O8[0]) / U, -5, 5), y: cl((p[1] - O8[1]) / U, -3, 4) }) }],
      hint: '点 $B$ を指で動かしてみよう。$A$ は $(-2, ""-1)$',
    },
    warn: '負の座標の差に注意。$3$ と $-2$ の差は、$3-(-2)=5$。差をそのままたしたものは、距離ではない。',
    ex: vals('dist', [-2, 3, 4, -1]),
  },
  {
    title: '√の長さを作図する',
    text: '直角をはさむ2辺が $1$ と $1$ なら、斜辺は $√{2}$。その斜辺に、また長さ $1$ の垂線をつなぐと $√{3}$。くり返すと、$√{4}$、$√{5}$、…と、どの自然数の √ も作れる。',
    play: [spiral(1), spiral(2), spiral(3), spiral(4)],
    warn: '数直線に $√{5}$ をとるときは、$1^2+2^2=5$ のように、**2乗の和**になる2つの数をさがす。',
    ex: vals('spi', [5], ['line']),
  },
  {
    title: 'わからない長さを x とおく',
    text: '直接求められないときは、$x$ とおいて、三平方の定理で**方程式**を作る。\n**3辺から高さ**：共通な高さの2乗を、2通りに表す。\n**折り返し**：折った辺は、もとの辺と等しい。図に $x$ を書きこむ。',
    lines: [ctr('13^2-x^2=15^2-(14-x)^2')],
    fig: triX,
    warn: '$(14-x)^2$ は $196-28x+x^2$。真ん中の項を落とさない。垂線が底辺を2等分するとはかぎらない。長さなので、負の解は捨てる。',
    ex: vals('tri3', [13, 14, 15]),
  },
  {
    title: '応用問題の、考える順番',
    text: '**①** 求める長さを1辺にもつ**直角三角形**をさがす。無ければ、垂線や半径をひく\n**②** 3辺のうち2辺がわかれば、三平方の定理\n**③** 1辺しかわからなければ、特別な角・相似・円の性質で、もう1辺を求める\n**④** それでもだめなら、$x$ とおくか、**面積を2通り**に表す\n前の問いで求めた長さは、つぎの問いで使うことが多い。',
    warn: '点と直線の距離は、**垂線**の長さ。軸との交点までの長さではない。',
    ex: vals('ptl', ['-[3/4]', 3]),
  },
];
