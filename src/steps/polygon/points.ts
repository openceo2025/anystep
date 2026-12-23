/* まとめ：この単元の大切なこと。動かせる図では、「数や形を変えても、変わらないもの」を、自分の指で確かめられる。 */
import { angleScene, fitFn, fitR, innerW, midW, type AngSpec, type Wedge } from '../../figure/anglefig.ts';
import { RAD, add, centroid, dirOf, dist, mul, polar, signedArea, sub } from '../../figure/geom.ts';
import { dotp, poly, type P2, type Pen, type Scene } from '../../figure/scene.ts';
import { calc, calc0, eq } from '../../kit/line.ts';
import type { Point } from '../../kit/theme.ts';
import { vals } from '../../kit/vals.ts';
import { tu, CYC, M, dg, gon, inOf, inSum, num, outOf, reg, ringPen } from './base.ts';
import { an, edge, fan, frames, hub, outs, rayOf, regFig, ring, sidesOf } from './figs.ts';
import { tileFig } from './regs.ts';
import { starFig } from './star.ts';

/** つまみで動かす図の角。文字の場所を角の大きさだけで決めて、動かしている間に文字がとびはねないようにする */
const la = (id: string, w: Wedge, v: string, pen: Pen, o: Partial<AngSpec> = {}): AngSpec => {
  const m = midW(w) * RAD;
  return an(id, w, v, pen, { at: { d: fitR(w, v) - 13 * Math.abs(Math.cos(m)) - 8 * Math.abs(Math.sin(m)) }, ...o });
};
/** 四捨五入した角。たした和が、かならず total になるように、いちばん大きい角でちょうせいする */
function whole(as: readonly number[], total: number): number[] {
  const r = as.map(Math.round),
    k = as.indexOf(Math.max(...as));
  r[k] += total - r.reduce((s, x) => s + x, 0);
  return r;
}

/* ---- 頂点を動かす五角形 ---- */
const PENTA: P2[] = [
  [171, 190],
  [52, 112],
  [96, 26],
  [252, 26],
  [296, 118],
];
/** 頂点 A を動かした五角形。へこむ所へは動かせない */
const okA = (p: P2): boolean => {
  const ps = [p, ...PENTA.slice(1)];
  return ps.every((_, i) => {
    const w = innerW(ps, i);
    return w.a1 - w.a0 > 24 && w.a1 - w.a0 < 176 && signedArea([ps[(i + 4) % 5], ps[i], ps[(i + 1) % 5]]) > 0;
  });
};
function pentaFig(x: number, y: number): Scene {
  const ps: P2[] = [[x, y], ...PENTA.slice(1)],
    ws = ps.map((_, i) => innerW(ps, i)),
    vs = whole(ws.map((w) => w.a1 - w.a0), 540);
  return angleScene({ h: 216, lines: sidesOf(ps), angs: ws.map((w, i) => la(`a${i}`, w, `${vs[i]}°`, ringPen(i, 5))), els: [dotp('p', ps[0], { pen: 'k', r: 7 })], alt: `五角形。内角は ${vs.map((v) => `${v}°`).join('、')}` });
}
const pentaSum = (x: number, y: number): string => {
  const ps: P2[] = [[x, y], ...PENTA.slice(1)];
  return whole(ps.map((_, i) => { const w = innerW(ps, i); return w.a1 - w.a0; }), 540).map((v) => `${v}°`).join('+');
};

/* ---- 星形 ---- */
const STAR: P2[] = [
  [171, 196],
  [66, 138],
  [94, 30],
  [240, 30],
  [280, 140],
];
const starVals = (ps: readonly P2[]): number[] => whole([0, 1, 2, 3, 4].map((i) => {
  const d = Math.abs(dirOf(ps[i], ps[(i + 2) % 5]) - dirOf(ps[i], ps[(i + 3) % 5]));
  return Math.min(d, 360 - d);
}), 180);
const starAt = (x: number, y: number): P2[] => [[x, y], ...STAR.slice(1)];

/* ---- どんな三角形・四角形でもしきつめられる ---- */
/** 形 q を、1つの点のまわりにすきまなくならべる。半回転させたものと、ずらしたものを使う */
function anyTile(q: readonly P2[], u: P2, v: P2, alt: string): Scene {
  const c = add(q[0], q[1]);
  const flip = q.map((p) => sub(c, p));
  const all = [q, flip].flatMap((s) => [-2, -1, 0, 1, 2].flatMap((i) => [-2, -1, 0, 1, 2].map((j) => s.map((p) => add(p, add(mul(u, i), mul(v, j)))))));
  const O = q[0];
  const near = all.filter((s) => s.some((p) => dist(p, O) < 1e-6));
  const f = fitFn(near.flat(), { x0: 40, y0: 14, x1: 303, y1: 176 });
  return angleScene({
    h: 190,
    back: near.map((s, i) => poly(`g${i}`, s.map(f), { pen: 'g', fill: 0.07, w: 1.8 })),
    lines: [],
    angs: near.map((s, i) => {
      const k = s.findIndex((p) => dist(p, O) < 1e-6);
      return an(`a${i}`, innerW(s.map(f), k), '', CYC[k], { r: 26, fill: 0.5 });
    }),
    els: [dotp('O', f(O), { pen: 'k', r: 4.5 })],
    alt,
  });
}
const T3: P2[] = [
    [0, 0],
    [5, 0],
    [1.6, 3.2],
  ],
  T4: P2[] = [
    [0, 0],
    [4.4, 0.4],
    [5, 3.4],
    [0.8, 2.8],
  ];

/* ---- 4つの辺が等しい四角形 ---- */
function rhomb(a: number): Scene {
  const L = 118,
    raw: P2[] = [[0, 0], [L, 0], add(polar([0, 0], L, a), [L, 0]), polar([0, 0], L, a)];
  const c = centroid(raw),
    ps = raw.map((p) => add(sub(p, c), [171, 94]));
  return angleScene({ h: 190, back: [poly('f', ps, { pen: 'a', fill: 0.12, line: false })], lines: sidesOf(ps, { tick: 1 }), angs: [la('a', innerW(ps, 0), `${a}°`, 'e'), la('b', innerW(ps, 1), `${180 - a}°`, 'c')], alt: `4つの辺がどれも等しい四角形。1つの角が ${a}°` });
}

export const points: Point[] = [
  {
    title: '内角・外角・対角線',
    text: '多角形の、となりあう辺がつくる中の角が **内角**。1つの辺と、となりの辺をのばした線がつくる角が **外角**。となりあわない頂点を結ぶ線分が **対角線**。\nこの単元では、**へこみのない多角形**だけを考える。',
    fig: angleScene({
      h: 206,
      lines: [...sidesOf(ring(5)), rayOf(ring(5), 3, 46), { id: 'd', a: ring(5)[0], b: ring(5)[2], pen: 'b', w: 2.2 }],
      angs: [an('i', innerW(ring(5), 3), '内角', 'a'), an('o', { o: ring(5)[3], a0: dirOf(ring(5)[2], ring(5)[3]), a1: dirOf(ring(5)[3], ring(5)[4]) }, '外角', 'c', { r: 24 })],
      alt: '五角形の1つの頂点に、内角と外角の印。だいだいの線は対角線',
    }),
    warn: '外角は、1つの頂点に2つかけるが、大きさは等しい。和を考えるときは、**1つの頂点に1つずつ**。',
  },
  {
    title: '内角の和は 180°×(n−2)',
    text: '1つの頂点から対角線をひくと、$n$ 角形は $n-2$ 個の三角形に分かれる。だから、$n$ 角形の内角の和は $180°×(n-2)$。',
    lab: {
      params: [{ id: 'n', name: '角の数', min: 3, max: 12, step: 1, init: 5 }],
      scene: ({ n }) => angleScene(fan(n, 2)),
      say: ({ n }) => `${gon(n)}：三角形は ${tu(n - 2)}（$${n}-2$）。内角の和は $180°×${n - 2}=${inSum(n)}°$`,
      hint: '角の数を1つふやすと、三角形も1つふえて、和は $180°$ ふえる',
    },
    warn: '$n-2$ は**三角形の数**。角の数 $n$ や、対角線の数 $n-3$ とまちがえないように。',
    ex: vals('sum', [5], ['sum']),
  },
  {
    title: '分け方を変えても、同じ和になる',
    text: '**中の点**から分けると、三角形は $n$ 個。まわりの $360°$ をひく。\n**辺の上の点**から分けると、三角形は $n-1$ 個。一直線の $180°$ をひく。',
    play: [angleScene(fan(5, 2)), ...frames(hub(5, 1), hub(5, 3)), ...frames(edge(5, 1), edge(5, 3))],
    lines: [eq('頂点から', '180°×(5-2)=540°'), eq('中の点から', '180°×5-360°=540°'), eq('辺の上から', '180°×4-180°=540°')],
    warn: '点 $P$ に集まる角は、多角形の内角ではない。**ひきわすれ**に気をつけよう。穴のあいた多角形でも、どの角をたして、どの角をひくのかを、図に印をつけて確かめよう。',
    ex: vals('way', [5], ['in']),
  },
  {
    title: '形が変わっても、和は変わらない',
    text: '内角の和は、**角の数だけ**で決まる。形や大きさには、関係がない。',
    lab: {
      params: [
        { id: 'x', name: 'よこ', min: 90, max: 250, step: 1, init: 171 },
        { id: 'y', name: 'たて', min: 150, max: 200, step: 1, init: 190 },
      ],
      scene: ({ x, y }) => (okA([x, y]) ? pentaFig(x, y) : pentaFig(171, 190)),
      say: ({ x, y }) => (okA([x, y]) ? `$${pentaSum(x, y)}=540°$` : 'ここへ動かすと、へこんでしまう。もう少し上へ動かそう'),
      drag: [{ id: 'p', move: (p, v) => (okA(p) ? { x: p[0], y: p[1] } : v) }],
      hint: '上の頂点を、指で動かしてみよう。1つの角が大きくなると、ほかの角が小さくなる',
    },
    ex: vals('mis', ['110,95,x,120,105'], ['in']),
  },
  {
    title: '外角の和は、いつも 360°',
    text: '多角形をちぢめていくと、外角は1点に集まって、**ちょうど1周**になる。角の数がいくつでも、外角の和は $360°$。',
    lab: {
      params: [
        { id: 'k', name: '大きさ', min: 0, max: 100, step: 1, init: 100, fmt: (v) => `${v}%` },
        { id: 'n', name: '角の数', min: 3, max: 10, step: 1, init: 5 },
      ],
      scene: ({ k, n }) => angleScene(outs(n, k / 100, { total: k <= 4 })),
      say: ({ k, n }) => (k <= 4 ? `${gon(n)}の外角 ${tu(n)}で、ちょうど1周。$360°$` : `${gon(n)}。外角は ${tu(n)}。小さくしても、1つ1つの外角の大きさは変わらない`),
      hint: '「大きさ」を 0 まで小さくしてみよう。角の数を変えても、同じことが起きる',
    },
    warn: '頂点がふえても、外角の和はふえない。ふえるのは、**内角**の和だけ。',
    ex: vals('out', [5]),
  },
  {
    title: '正多角形の1つの角',
    text: '正多角形は、角の大きさがぜんぶ等しい。\n**1つの外角** ＝ $360°÷n$\n**1つの内角** ＝ $180°-$ 外角',
    lab: {
      params: [{ id: 'n', name: '角の数', min: 3, max: 12, step: 1, init: 5 }],
      scene: ({ n }) => angleScene(regFig(n, { inV: dg(inOf(n)), outV: dg(outOf(n)) })),
      say: ({ n }) => `${reg(n)}：外角は $360°÷${n}=${dg(outOf(n))}$、内角は $180°-${dg(outOf(n))}=${dg(inOf(n))}$`,
      hint: '角の数をふやすと、外角は小さく、内角は $180°$ に近くなる。形は、円に近づいていく',
    },
    warn: '$360°$ や、内角の和を**角の数でわる**のをわすれずに。1つ分の角を求めている。',
    ex: vals('reg', [5], ['in']),
  },
  {
    title: '角から、何角形かを求める',
    text: '内角の和が分かっているとき：$180°$ でわって、三角形の数を出し、**2 をたす**。\n正多角形の1つの角が分かっているとき：**外角になおして**、$360°$ をその角でわる。\n下の式は、内角の和が $900°$ の多角形（七角形）と、1つの内角が $140°$ の正多角形（正九角形）の例。',
    lines: [eq('三角形の数', '900°÷180°=5'), eq('角の数', '5+2=7'), eq('1つの外角', '180°-140°=40°'), eq('角の数', '360°÷40°=9')],
    warn: '$360°$ をわるのは、**外角**。内角でわっても、角の数は出ない。',
    ex: vals('find', [140], ['in']),
  },
  {
    title: '対角線の本数',
    text: '1つの頂点からひける対角線は $n-3$ 本（自分と、両どなりをのぞく）。\nどの頂点からも数えると、同じ線を2回ずつ数えるので、全部では $n(n-3)÷2$ 本。',
    play: [4, 5, 6].map((n) => angleScene(fan(n, 1))),
    lines: [calc0('6×(6-3)÷2'), calc('18÷2'), calc('9"本（六角形）"')],
    warn: '2 でわるのをわすれると、$AC$ と $CA$ を、べつの線として数えたことになる。',
    ex: vals('diag', [6], ['all']),
  },
  {
    title: 'しきつめられる正多角形',
    text: '1つの点のまわりに、内角が**ちょうど** $360°$ 集まれば、しきつめられる。1種類でできるのは、**正三角形・正方形・正六角形**だけ。はちの巣が正六角形なのは、すきまができず、同じ長さのかべで、いちばん広い部屋が作れるから。',
    lab: {
      params: [{ id: 'n', name: '角の数', min: 3, max: 10, step: 1, init: 5 }],
      scene: ({ n }) => {
        const a = num(inOf(n)),
          k = Math.floor(360 / a + 1e-9);
        return angleScene(tileFig(n, k, 360 - a * k > 0.01 ? { gap: '' } : {}));
      },
      say: ({ n }) => {
        const a = num(inOf(n)),
          k = Math.floor(360 / a + 1e-9);
        return 360 - a * k < 0.01 ? `${reg(n)}：${M(`${dg(inOf(n))}×${k}=360°`)}。ぴったり！` : `${reg(n)}：${tu(k)}ならべると、赤いすきまができる。${tu(k + 1)}だと、重なってしまう`;
      },
      hint: 'どの正多角形なら、赤いすきまができないかな？',
    },
    warn: '正五角形（$108°$）は、3つで $324°$。しきつめられない。',
    ex: vals('tile', [6]),
  },
  {
    title: 'どんな三角形・四角形でも、しきつめられる',
    text: '**三角形**は、3つの角を2組集めると $180°×2=360°$。**四角形**は、4つの角を1つずつ集めると $360°$。だから、どんな形でも、向きを変えてならべれば、すきまができない。',
    play: [anyTile(T3, sub(T3[1], T3[0]), sub(T3[2], T3[0]), '同じ三角形を、1つの点のまわりに6つならべた図。3色の角が2つずつ集まる'), anyTile(T4, sub(T4[2], T4[0]), sub(T4[3], T4[1]), '同じ四角形を、1つの点のまわりに4つならべた図。4色の角が1つずつ集まる')],
  },
  {
    title: '星形の先の角の和',
    text: '三角形の**外角**を使って、先の角を**1つの三角形**に集める。星形五角形の先の角の和は、どんな形でも $180°$。',
    lab: {
      params: [
        { id: 'x', name: 'よこ', min: 120, max: 224, step: 1, init: 171 },
        { id: 'y', name: 'たて', min: 172, max: 200, step: 1, init: 194 },
      ],
      scene: ({ x, y }) => {
        const ps = starAt(x, y);
        return angleScene(starFig(ps, starVals(ps).map((v) => `${v}°`), [dotp('p', ps[0], { pen: 'k', r: 7 })]));
      },
      say: ({ x, y }) => `$${starVals(starAt(x, y)).map((v) => `${v}°`).join('+')}=180°$`,
      drag: [{ id: 'p', move: (p) => ({ x: p[0], y: p[1] }) }],
      hint: '上の先を、指で動かしてみよう。5つの色は、いつも上の三角形に集まる',
    },
    warn: 'まん中の五角形の角は、先の角ではない。まぜてたさないように。',
    ex: vals('star', [], ['5']),
  },
  {
    title: '四角形は、辺の長さだけでは決まらない',
    text: '三角形は、3つの辺が決まると、形も決まる。でも**四角形**は、4つの辺がどれも等しくても、角が変われば、ちがう形になる。だから、4つの辺が等しいだけでは、**合同とはいえない**。',
    lab: {
      params: [{ id: 'a', name: '1つの角', min: 40, max: 140, step: 5, init: 60, fmt: (v) => `${v}°` }],
      scene: ({ a }) => rhomb(a),
      say: ({ a }) => (a === 90 ? '4つの角がどれも $90°$ になると、**正方形**' : `辺の長さは同じまま、角が $${a}°$ と $${180 - a}°$ の形（ひし形）。内角の和は、いつも $360°$`),
      hint: '辺の長さは変えずに、角だけを動かしてみよう。形は、いくつでもできる',
    },
  },
];
