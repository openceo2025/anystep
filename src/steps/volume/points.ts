/* まとめ。この単元の「大切なこと」を9つ。
 *
 * つまみで動かす図が多い。立体は、動かしてみるのがいちばん分かりやすいから。
 *   円柱と円錐の体積 ／ 展開図をひらく ／ おうぎ形の中心角 ／ 回転体 ／ かたむけた水 ／ 長さを k 倍にした立方体 */
import type { Point } from '../../kit/theme.ts';
import { Q, eq, vals } from './base.ts';
import { CompFig } from './fcomp.ts';
import {
  CAM3,
  RAD,
  arc,
  ball,
  beside,
  circ,
  dim,
  dotp,
  ensure,
  fit,
  frameOf,
  mixFrame,
  netCone,
  netCyl,
  netPyr,
  netTube,
  poly,
  prism,
  put,
  ramp,
  round,
  seg,
  solidEls,
  tone,
  txt,
  view3,
  type El,
  type P2,
  type P3,
  type Pen,
  type Scene,
} from './figs.ts';
import { PrismFig } from './fprism.ts';

const CP = Math.cos(20 * RAD),
  SP = Math.sin(20 * RAD);

/* ---- 1. 柱の体積 ---- */

/** 底面の三角形が、高さのぶんだけ積み重なって、三角柱になっていく */
function growTri(): Scene[] {
  const f = new PrismFig(
    '三角柱',
    {
      b: [[0, 0], [6, 0], [2.4, 4]],
      need: [
        { id: 'front', a: [0, 0], b: [6, 0], v: "6'cm'", d: -13 },
        { id: 'h', a: [2.4, 4], b: [2.4, 0], c: [6, 0], v: "4'cm'", d: 20, inner: true },
      ],
    },
    Q(5),
    "5'cm'",
    { width: 6, cam: { yaw: -18, pitch: 30 } },
  );
  return [f.start(), ...f.grows([0, 0.2, 0.4, 0.6, 0.8, 1], "12'cm'^2"), f.total("12'cm'^2", "60'cm'^3")];
}

/* ---- 2. 円柱と円錐 ---- */

const R0 = 4,
  H0 = 12,
  XL = -5.2,
  XR = 5.4;
/** 同じ底面・同じ高さの、円柱と円錐。円柱の下の3分の1が、円錐の体積と同じ */
function duo(r: number, h: number): El[] {
  const V = r * r * h;
  const y = -R0 * SP;
  return [
    ...round('w', r, r, h / 3, { at: [XL, 0, 0], side: { pen: 'a', fill: 0.34 }, top: { pen: 'a', fill: 0.24 }, pen: 'a', w: 1.3 }),
    arc('k2', [XL, ((h * 2) / 3) * CP], r, 180, 360, { ry: r * SP, w: 1.2, pen: 'g' }),
    ...round('g', r, r, h, { at: [XL, 0, 0], side: { fill: 0.03 }, top: { fill: 0.04 } }),
    ...round('c', r, 0, h, { at: [XR, 0, 0], side: { pen: 'a', fill: 0.34 } }),
    /* 同じ高さ・同じ底面だと分かるように、上と下を点線でむすぶ */
    seg('up', [XL + r, h * CP], [XR, h * CP], { pen: 'c', dash: true, w: 1.5 }),
    seg('hl', [XR, h * CP], [XR, 0], { pen: 'c', dash: true, w: 1.6 }),
    dim('hh', [XL - r, 0], [XL - r, h * CP], `${h}'cm'`, { pen: 'c', off: 18 }),
    seg('rl', [XR, 0], [XR + r, 0], { pen: 'b', w: 2.4 }),
    txt('rt', [XR + r, 0], `${r}'cm'`, { pen: 'b', dx: 12, dy: 0, anchor: 'l' }),
    dotp('pt', [XR, h * CP], { pen: 'c', r: 6 }),
    dotp('pr', [XR + r, 0], { pen: 'b', r: 6 }),
    txt('V1', [XL, y], `${V}π'cm'^3`, { bold: true, size: 17, dy: 16 }),
    txt('V2', [XR, y], `${V / 3 === 1 ? '' : V / 3}π'cm'^3`, { bold: true, size: 17, dy: 16, pen: 'a' }),
  ];
}
const duoFrame = frameOf([duo(R0, H0), duo(R0, 3)], { maxH: 230 });

/* ---- 3. 円錐・球・円柱 ---- */

/** 半径が同じで、高さが直径と同じ円錐・球・円柱。体積は 1：2：3 */
function trio(): Scene {
  const r = 3,
    d = (2 * r) / CP,
    w = 2 * r + 1.5;
  const X = [-w, 0, w];
  const y = -r * SP;
  return fit(
    [
      round('a', r, 0, d, { at: [X[0], 0, 0], side: { pen: 'd', fill: 0.26 } }),
      ball('b', r, { at: [X[1], 0, r / CP], side: { pen: 'a', fill: 0.3 } }),
      round('c', r, r, d, { at: [X[2], 0, 0], side: { pen: 'c', fill: 0.24 }, top: { pen: 'c', fill: 0.18 } }),
      seg('up', [X[0], d * CP], [X[2] - r, d * CP], { pen: 'g', dash: true, w: 1.2 }),
      ...(['円錐', '球', '円柱'] as const).flatMap((n, i): El[] => [
        txt(`t${i}`, [X[i], y], n, { dy: 15, size: 15, bold: true }),
        txt(`n${i}`, [X[i], y], String(i + 1), { dy: 38, size: 23, bold: true, pen: (['d', 'a', 'c'] as const)[i] }),
        ...(i ? [txt(`c${i}`, [(X[i - 1] + X[i]) / 2, y], '：', { dy: 38, size: 21, pen: 'g' })] : []),
      ]),
      seg('rl', [X[1], r], [X[1] + r, r], { pen: 'b', w: 2.2 }),
      dotp('o', [X[1], r], { r: 3, pen: 'b' }),
      txt('rt', [X[1] + r / 2, r], 'r', { pen: 'b', dy: -11 }),
    ],
    '半径と高さをそろえた円錐・球・円柱。体積の比は 1 対 2 対 3',
  );
}

/* ---- 4. 展開図をひらく ---- */

interface Unfold {
  name: string;
  els: (t: number) => El[];
  /** ひらききったときの、面の名前 */
  tag: El[];
  /** ひらいている途中の文・ひらききったときの文 */
  mid: string;
  say: string;
}
const MID = '#b{太い線}の長さは、ひらいても変わらない。どこへ動くかな';
const TRI: P2[] = [[0, 0], [3, 0], [1.1, 2.3]];
const SQ: P2[] = [[0, 0], [3, 0], [3, 3], [0, 3]];
const side = (a: P2, b: P2): number => Math.hypot(a[0] - b[0], a[1] - b[1]);
const around = side(TRI[0], TRI[1]) + side(TRI[1], TRI[2]) + side(TRI[2], TRI[0]);
/** 底面のまわりにあたる線。ひらいても長さは変わらない */
const rim = (id: string, p: readonly P2[]): El => poly(id, p, { pen: 'b', w: 3.6, open: true, fill: 0, enter: 'none' });
const name = (id: string, p: P2, t: string, pen: Pen): El => txt(id, p, t, { pen, bold: true, size: 15 });
const UNFOLD: Unfold[] = [
  {
    name: '三角柱',
    els: (t) => {
      const e = netTube('p', TRI, 3.4, t, { yaw: -18, pitch: 28 }).els;
      const low = [0, 1, 2].flatMap((i) => {
        const q = e.find((x) => x.id === `p-s${i}`);
        return q?.k === 'poly' ? [rim(`pe${i}`, [q.p[0], q.p[1]])] : [];
      });
      return [...e, ...low];
    },
    tag: [name('t0', [around / 2, 1.7], '側面', 'a'), name('t1', [1.36, -0.8], '底面', 'b'), name('t2', [1.36, 4.2], '底面', 'b')],
    mid: MID,
    say: '側面は、ぜんぶつながって1つの#a{長方形}。横の長さは、#b{底面のまわり}の長さと同じ。#b{底面}は2つ',
  },
  {
    name: '円柱',
    els: (t) => {
      const n = netCyl('q', 1.25, 3.2, t).els;
      const lo = n.find((x) => x.id === 'q-lo');
      return [...n, ...(lo?.k === 'poly' ? [rim('qe', lo.p)] : [])];
    },
    tag: [name('t0', [0, 1.6], '側面', 'a'), name('t1', netCyl('q', 1.25, 3.2, 1).at.a, '底面', 'b'), name('t2', netCyl('q', 1.25, 3.2, 1).at.b, '底面', 'b')],
    mid: MID,
    say: '側面は#a{長方形}。横の長さは、#b{底面の円周}と同じ。#b{底面}の円は2つ',
  },
  {
    name: '四角錐',
    els: (t) => netPyr('r', SQ, [1.5, 1.5, 3], t).els,
    tag: [name('t1', [1.5, 1.5], '底面', 'b'), name('t0', [1.5, -1.1], '側面', 'a'), name('t2', [1.5, 4.1], '側面', 'a')],
    mid: '側面の三角形が、外がわへたおれていく。面はいくつあるかな',
    say: '側面は、同じ形の#a{三角形}が4つ。#b{底面}は1つだけ（上は、とがった頂点）',
  },
  {
    name: '円錐',
    els: (t) => {
      const n = netCone('s', 1.3, 3.9, t).els;
      const e = n.find((x) => x.id === 's-rim');
      return [...n, ...(e?.k === 'poly' ? [rim('se', e.p)] : [])];
    },
    tag: [name('t0', [netCone('s', 1.3, 3.9, 1).at.a[0], netCone('s', 1.3, 3.9, 1).at.a[1] - 2.3], '側面', 'a'), name('t1', netCone('s', 1.3, 3.9, 1).at.b, '底面', 'b')],
    mid: MID,
    say: '側面は#a{おうぎ形}。弧の長さは、#b{底面の円周}と同じ。#b{底面}の円は1つだけ',
  },
];
function unfoldFig(k: number, t: number): Scene {
  const u = UNFOLD[k];
  const els = u.els(t),
    end = u.els(1);
  const f = mixFrame(mixFrame(frameOf([u.els(0)], { maxH: 214, maxS: 34 }), frameOf([els], { maxH: 214, maxS: 34 }), ramp(t, 0, 0.3)), frameOf([[...end, ...u.tag]], { maxH: 214, maxS: 34 }), ramp(t, 0.55, 1));
  const o = ramp(t, 0.9, 1);
  return put(ensure(f, els), [els, o > 0 ? u.tag.map((e): El => ({ ...e, o })) : null], `${u.name}の${t >= 1 ? '展開図' : t <= 0 ? '見取図' : '側面がひらいていく図'}`);
}

/* ---- 5. 円錐のおうぎ形 ---- */

/** 母線 l・底面の半径 r の円錐と、その展開図。どちらも同じ縮尺 */
function fanFig(r: number, l: number): El[] {
  const deg = (360 * r) / l,
    h = Math.sqrt(l * l - r * r);
  const cx = -14.5,
    base = -11.5;
  const a: P2 = [6, 0];
  const s = 270 - deg / 2;
  const e: P2 = [a[0] + l * Math.cos((s + deg) * RAD), a[1] + l * Math.sin((s + deg) * RAD)];
  const c: P2 = [a[0], a[1] - l - r];
  return [
    ...round('k', r, 0, h, { at: [cx, 0, base / CP], side: { pen: 'a', fill: 0.26 }, base: { pen: 'b', fill: 0.22 } }),
    arc('f', a, l, s, s + deg, { pie: true, pen: 'a', fill: 0.26, w: 2 }),
    arc('fe', a, l, s, s + deg, { pen: 'b', w: 3.6 }),
    circ('b', c, r, { pen: 'b', fill: 0.3, w: 2 }),
    seg('rl', c, [c[0] + r, c[1]], { pen: 'b', w: 2.2 }),
    dotp('o', c, { r: 2.6, pen: 'b' }),
    txt('rt', [c[0] + r, c[1]], `${r}'cm'`, { pen: 'b', dx: 7, anchor: 'l' }),
    seg('ll', a, e, { pen: 'd', w: 2.6 }),
    beside('lt', a, e, `${l}'cm'`, deg > 170 ? -13 : 17, { pen: 'd', at: 0.6 }),
    { k: 'ang', id: 'g', c: a, a0: s, a1: s + deg, r: 14, pen: 'e', w: 2 },
    txt('gt', a, `${deg}°`, { pen: 'e', bold: true, size: 16, dy: deg >= 120 ? 27 : -13 }),
    txt('ct', [cx, base], '組み立てた円錐', { size: 13, pen: 'g', dy: 26 }),
  ];
}
const fanFrame = frameOf([fanFig(1, 12), fanFig(5, 12), fanFig(5, 6), fanFig(4, 6)], { maxH: 230 });

/* ---- 6. 回転体 ---- */

const SPIN = [
  { f: new CompFig('円柱', 'cyl', { R: 3, h: 4.4 }, { R: 'r' }), from: '長方形', to: '円柱' },
  { f: new CompFig('円錐', 'cone', { R: 3, h: 4.6 }, { R: 'r' }), from: '直角三角形', to: '円錐' },
  { f: new CompFig('球', 'ball', { R: 3 }, { R: 'r' }), from: '半円', to: '球' },
];
const spinFrame = frameOf(SPIN.map((x) => [...x.f.sweep(359), ...x.f.body(), seg('ax', [0, -1.4], [0, 7.3])]), { maxH: 226 });
function spinFig(i: number, deg: number): Scene {
  const { f, from, to } = SPIN[i];
  const done = deg >= 360;
  const top = Math.max(...f.prof.map((p) => p[1])) * CP + 1.6;
  return put(
    spinFrame,
    [
      ...f.sweep(done ? 359.9 : deg).filter((e) => e.id !== 'ax').map((e): El => (done ? { ...e, o: 0 } : e)),
      seg('ax', [0, -1.4], [0, top], { pen: 'k', w: 1.8, dash: true }),
      done ? f.body({ paint: { side: { pen: 'a', fill: 0.26 }, base: { pen: 'b', fill: 0.2 }, lid: { pen: 'a', fill: 0.2 } } }) : null,
      txt('l', [0, top], 'ℓ', { dx: 12, dy: 6, size: 16 }),
      f.labels().filter((e) => deg <= 0 || done || e.id !== 'Rt'),
    ],
    done ? `${from}を1回転させてできた${to}` : `${from}を、軸 ℓ のまわりに ${deg}° まわした図`,
  );
}

/* ---- 7. 組み合わせた立体 ---- */

/** 円柱の上に円錐がのった形を、2つに分ける → くっついていた面に色をつける */
function splitPlay(): Scene[] {
  const f = new CompFig('円柱の上に円錐がのった立体', 'tower', { R: 3, h: 4, k: 4 }, { R: "3'cm'", h: "4'cm'", k: "4'cm'", l: "5'cm'" });
  const s = f.start();
  const mid = f.split(s);
  return [s, mid.fig, put({ view: mid.fig.view, h: mid.fig.h ?? 220 }, [f.body({ sep: 1, paint: { side: { pen: 'a', fill: 0.24 }, top: { pen: 'a', fill: 0.24 }, base: { pen: 'a', fill: 0.24 }, join: { pen: 'e', fill: 0.42 } } }), txt('j', [3, 4 * CP], '表面に出ない', { pen: 'e', bold: true, size: 14, dx: 8, dy: -10, anchor: 'l' })], 'くっついていた2つの円に、赤い色をつけた図')];
}

/* ---- 8. かたむけた水 ---- */

/** 正面から見た容器（1辺 8 cm）。半分まで水を入れて、q 度かたむける。水の面積は、いつも同じ */
function tiltFig(q: number): Scene {
  const w = 8,
    d = 4;
  const k = Math.tan(q * RAD);
  /* 右下のかどを下にして、時計まわりにかたむける。左の深さ・右の深さ */
  const l = d - (w / 2) * k,
    r = d + (w / 2) * k;
  const at = (p: P2): P2 => {
    const c = Math.cos(-q * RAD),
      s = Math.sin(-q * RAD);
    return [w + (p[0] - w) * c - p[1] * s, (p[0] - w) * s + p[1] * c];
  };
  const box: P2[] = [[0, w], [0, 0], [w, 0], [w, w]];
  const wet: P2[] = [[0, 0], [w, 0], [w, r], [0, Math.max(0, l)]];
  return put(
    tiltFrame,
    [
      poly('w', wet.map(at), { pen: 'a', fill: 0.36, line: false }),
      seg('wt', at([0, Math.max(0, l)]), at([w, r]), { pen: 'a', w: 2.6 }),
      poly('b', box.map(at), { open: true, w: 2.4, fill: 0 }),
      seg('gr', [-5, 0], [15, 0], { pen: 'g', w: 1.5 }),
      q === 0
        ? dim('dd', at([w, 0]), at([w, d]), "4'cm'", { pen: 'c', off: -18 })
        : null,
      /* 水の形（台形）の、つり合う点に数字を置く */
      txt('v', at([((w / 3) * (l + 2 * r)) / (l + r), (l * l + l * r + r * r) / (3 * (l + r))]), "160'cm'^3", { pen: 'a', bold: true, size: 17 }),
      dim('ww', at([0, 0]), at([w, 0]), "8'cm'", { off: -18, size: 14 }),
    ],
    `水の入った容器を ${q}° かたむけた図。水面はいつも水平`,
  );
}
const tiltFrame = frameOf(
  [
    [
      poly('_', [[-5, 0], [15, 11.6]], { open: true, line: false }),
      txt('_t', [4, 0], '8', { dy: 20, size: 14 }),
    ],
  ],
  { maxH: 206 },
);

/* ---- 9. 長さを k 倍にする ---- */

/** 1辺 1 cm の立方体を、たて・横・高さに k 個ずつならべた立方体 */
function cubes(k: number): Scene {
  const e: El[] = tone(solidEls('b', prism([[0, 0], [k, 0], [k, k], [0, k]], k), { cam: CAM3, fill: 0.12 }), () => null);
  const p = (x: number, y: number, z: number): P2 => view3([x, y, z] as P3, CAM3);
  const L = (id: string, u: P2, v: P2): void => void e.push(seg(id, u, v, { w: 1, pen: 'a', o: 0.75, enter: 'fade' }));
  for (let i = 1; i < k; i++) {
    L(`tx${i}`, p(i, 0, k), p(i, k, k));
    L(`fx${i}`, p(i, 0, 0), p(i, 0, k));
    L(`ty${i}`, p(0, i, k), p(k, i, k));
    L(`sy${i}`, p(k, i, 0), p(k, i, k));
    L(`fz${i}`, p(0, 0, i), p(k, 0, i));
    L(`sz${i}`, p(k, 0, i), p(k, k, i));
  }
  /* もとの立方体（左の手前の下の1つ）を、橙で見せる */
  const one = solidEls('o', prism([[0, 0], [1, 0], [1, 1], [0, 1]], 1), { cam: CAM3, fill: 0.4, pen: 'b', noHidden: true });
  return put(cubeFrame, [e, one, dim('kk', p(0, 0, 0), p(k, 0, 0), `${k}'cm'`, { pen: 'b', off: -17 })], `1辺 ${k} cm の立方体。1辺 1 cm の立方体 ${k ** 3} 個分`);
}
const cubeFrame = frameOf([[...solidEls('b', prism([[0, 0], [4, 0], [4, 4], [0, 4]], 4), { cam: CAM3 }), dim('kk', view3([0, 0, 0], CAM3), view3([4, 0, 0], CAM3), "4'cm'", { off: -17 })]], { maxH: 214 });

/* ---- まとめ ---- */

const coef = (v: number): string => (v === 1 ? 'π' : `${v}π`);

export const points: Point[] = [
  {
    title: '柱の体積は、底面積×高さ',
    text: '角柱も円柱も、#b{底面}と同じ形が、#c{高さ}のぶんだけ積み重なった立体。\nまず#b{底面積}を求めて、それに#c{高さ}をかける。\n（$\\S$ は底面積、$h$ は高さ、$r$ は半径）\n半径 $3$ cm、高さ $5$ cm の円柱なら、$π×3^2×5=45π\'cm\'^3$。',
    play: growTri(),
    lines: [eq('角柱', '#b{\\S}×#c{h}'), eq('円柱', '#b{πr^2}×#c{h}')],
    warn: '円の図に書いてあるのが**直径**のときは、先に半分にして半径にする。三角柱では、底面の三角形の高さと、柱の高さを取りちがえないように。',
    ex: vals('tri', [6, 4, '', '', 5], ['v', 'up']),
  },
  {
    title: '錐の体積は、柱の3分の1',
    text: '円錐や角錐の体積は、底面と高さが同じ柱の、ちょうど **3分の1**。\n下の図の#a{青い所}は、左と右で同じ体積だよ。\n三角錐は、どの面を底面にしてもいい。高さが分かる面をえらぼう。',
    lab: {
      params: [
        { id: 'r', name: '半径', min: 1, max: 4, step: 1, init: 3 },
        { id: 'h', name: '高さ', min: 3, max: 12, step: 3, init: 6 },
      ],
      scene: ({ r, h }) => put(duoFrame, duo(r, h), `半径 ${r} cm、高さ ${h} cm の円柱と円錐`),
      say: ({ r, h }) => `円柱 $π×${r}^2×${h}=${coef(r * r * h)}$\n円錐 $[1/3]×${coef(r * r * h)}=${coef((r * r * h) / 3)}$`,
      drag: [
        { id: 'pt', move: (p) => ({ h: p[1] / CP }) },
        { id: 'pr', move: (p) => ({ r: p[0] - XR }) },
      ],
      hint: '高さを2倍にすると、体積は何倍？ 半径を2倍にすると？ 動かして確かめよう',
    },
    warn: '$[1/3]$ のかけわすれが、とても多い。式を書くとき、いちばん先に $[1/3]$ と書いておこう。',
    ex: vals('cone', [3, 4, 5], ['r', 'v']),
  },
  {
    title: '球の体積と表面積',
    text: '半径と高さをそろえると、体積は **円錐：球：円柱＝1：2：3** になる。\n体積は cm**³** だから $r$ を**3回**、表面積は cm**²** だから $r$ を**2回**かける、とおぼえよう。',
    fig: trio(),
    lines: [eq('球の体積', '[4/3]πr^3'), eq('球の表面積', '4πr^2')],
    warn: '半球の表面積は、丸い面（球の半分）に、平らな**円の面**もたす。',
    ex: vals('ball', [3], ['r', 'half', 's']),
  },
  {
    title: '表面積は、展開図で考える',
    text: '表面積は、外がわの面を**ぜんぶ**合わせた面積。\n柱は **側面積＋底面積×2**、錐は **側面積＋底面積**。',
    lab: {
      params: [
        { id: 'k', name: '立体', min: 1, max: 4, step: 1, init: 2, fmt: (v) => UNFOLD[v - 1].name },
        { id: 't', name: 'ひらく', min: 0, max: 100, step: 5, init: 0, fmt: (v) => `${v}%` },
      ],
      scene: ({ k, t }) => unfoldFig(k - 1, t / 100),
      say: ({ k, t }) => (t >= 100 ? UNFOLD[k - 1].say : t <= 0 ? `${UNFOLD[k - 1].name}。「ひらく」のつまみを、右へ動かしてみよう` : UNFOLD[k - 1].mid),
      hint: '「立体」のつまみで、4つの立体を切りかえられる',
    },
    warn: '円柱の側面の横の長さは、直径ではなく**円周** $2πr$。底面は2つあるので、たしわすれにも気をつけよう。',
    ex: vals('cyl', [3, 7], ['r', 's']),
  },
  {
    title: '円錐の側面は、おうぎ形',
    text: '円錐の頂点から、底面のふちまでのななめの長さを#d{母線}という。\nおうぎ形の半径は#d{母線}、弧の長さは#b{底面の円周}と同じ。\nだから、側面積は **π×母線×半径** で求められる。',
    lines: [eq('側面積', 'π×#d{母線}×#b{半径}'), eq('中心角', '360°×[#b{半径}/#d{母線}]')],
    lab: {
      params: [
        { id: 'r', name: '半径', min: 1, max: 5, step: 1, init: 3 },
        { id: 'l', name: '母線', min: 6, max: 12, step: 3, init: 9 },
      ],
      scene: ({ r, l }) => put(fanFrame, fanFig(r, l), `底面の半径 ${r} cm、母線 ${l} cm の円錐と、その展開図。中心角は ${(360 * r) / l}°`),
      say: ({ r, l }) => `中心角 $360°×[${r}/${l}]=${(360 * r) / l}°$\n側面積 $π×${l}×${r}=${coef(l * r)}'cm'^2$`,
      hint: '半径を大きくすると、おうぎ形はどう変わる？ 円錐の形はどうなる？',
    },
    warn: '側面積に使うのは**母線**。円錐の高さは、体積のときだけ使う。',
    ex: vals('cone', [3, '', 5], ['r', 's']),
  },
  {
    title: '回転体は、軸のまわりにまわした立体',
    text: '図形を、直線 $ℓ$（回転の軸）のまわりに1回転させてできる立体。\n#b{軸からのきょり}が、円の**半径**になる。',
    lab: {
      params: [
        { id: 'k', name: '図形', min: 1, max: 3, step: 1, init: 1, fmt: (v) => SPIN[v - 1].from },
        { id: 'q', name: 'まわす', min: 0, max: 360, step: 15, init: 60, fmt: (v) => `${v}°` },
      ],
      scene: ({ k, q }) => spinFig(k - 1, q),
      say: ({ k, q }) => (q >= 360 ? `1回転すると、**${SPIN[k - 1].to}** になる` : q <= 0 ? `${SPIN[k - 1].from}を、軸 $ℓ$ のまわりにまわしてみよう` : '通ったあとが、立体の形になっていく'),
      hint: '「まわす」を 360° まで動かそう',
    },
    warn: '半円や長方形をまわしたとき、図形の**横の長さ**が、そのまま円の半径。直径にしないように。',
    ex: vals('rev', [3, 4, 5], ['rtri', 'v']),
  },
  {
    title: '組み合わせた立体は、分けて考える',
    text: '**体積**：分けて求めて、たす。くりぬいた所や、切り取った所は、ひく。\n**表面積**：外から見える面だけをたす。#e{くっついている面}は入れない。',
    play: splitPlay(),
    warn: '1つずつの表面積を求めてたすと、#e{くっついている面}を2回分、多くたしてしまう。',
    ex: vals('comb', [3, 4, '', 4, 5], ['tower', 's']),
  },
  {
    title: '水の体積は、かたむけても同じ',
    text: '入れ物をかたむけても、別の入れ物にうつしても、水の**体積は変わらない**。\n深さが分からないときは、$x$ cm とおいて、体積の式をつくる。',
    lines: [eq('8×5×x', '160'), eq('40x', '160'), eq('x', '4')],
    lab: {
      params: [{ id: 'q', name: '角度', min: 0, max: 45, step: 5, init: 0, fmt: (v) => `${v}°` }],
      scene: ({ q }) => tiltFig(q),
      say: ({ q }) => (q === 0 ? "水の体積は $8×5×4=160'cm'^3$" : q >= 45 ? "水の形は、三角柱。$[1/2]×8×8×5=160'cm'^3$ で、やっぱり同じ" : '形は変わっても、体積は同じ。水面は、いつも水平'),
      hint: '正面から見た図。おく行きは 5 cm。かたむけると、水の形はどう変わる？',
    },
    warn: 'かたむけた水の形は、直方体ではなくなる。横から見た**三角形**を底面と考えて、$[1/2]$ をわすれないように。',
    ex: vals('tilt', [8, 5, 8, ''], ['wedge', 'v']),
  },
  {
    title: '長さを2倍にすると、体積は8倍',
    text: 'たて・横・高さが、ぜんぶ $k$ 倍になると、\n**面積**は $k×k$ 倍、**体積**は $k×k×k$ 倍になる。',
    lab: {
      params: [{ id: 'k', name: '1辺', min: 1, max: 4, step: 1, init: 2, fmt: (v) => `${v} cm` }],
      scene: ({ k }) => cubes(k),
      say: ({ k }) => (k === 1 ? '#b{もとの立方体}。表面積は $6\'cm\'^2$、体積は $1\'cm\'^3$' : `表面積は $${k}×${k}=${k * k}$ 倍、体積は $${k}×${k}×${k}=${k ** 3}$ 倍`),
      hint: '#b{橙の立方体}が、いくつ分になるかな',
    },
    warn: '円柱や円錐で、**半径だけ**を2倍にしたときは、体積は4倍（半径を2回かけるから）。高さだけなら2倍。',
    ex: vals('ratio', [2, 3, 4, 6], ['cyl', 'cyl']),
  },
];
