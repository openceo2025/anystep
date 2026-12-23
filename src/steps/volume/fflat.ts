/* 「なぜ？」とまとめで使う、説明の図。平面の図（三角形は長方形の半分・円を切ってならべる…）と、
 * 立方体を3つの四角錐に分ける図・水を3杯うつす図。どれも、順に動かす図（Scene のならび）を返す。 */
import { ang } from '../../figure/scene.ts';
import { rot } from '../../figure/geom.ts';
import {
  CAM3,
  CAMR,
  RAD,
  arc,
  ball,
  beside,
  circ,
  clamp,
  dim,
  dotp,
  fit,
  flat,
  frameOf,
  poly,
  prism,
  put,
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
  type Solid,
} from './figs.ts';

const CP = Math.cos(CAMR.pitch * RAD);
/** 多角形を、点 o のまわりに回す */
const spin = (ps: readonly P2[], deg: number, o: P2): P2[] => ps.map((p) => rot(p, deg, o));
const BOX = { maxH: 178 };

/** 三角形を2つに分けて、同じ形をさかさにして合わせると、長方形になる。a 底辺、h 高さ、x 頂点の足 */
export function triHalf(a: number, h: number, x: number, la: string, lh: string): Scene[] {
  const L: P2[] = [[0, 0], [x, 0], [x, h]],
    R: P2[] = [[x, 0], [a, 0], [x, h]];
  const base = (n: number): (El | null)[] => [
    x > 0.01 ? poly('tL', L, { pen: 'b', fill: 0.36, w: 2 }) : null,
    x < a - 0.01 ? poly('tR', R, { pen: 'b', fill: 0.26, w: 2 }) : null,
    seg('th', [x, 0], [x, h], { pen: 'b', dash: true, w: 1.6 }),
    ang('ta', [a, 0], [x, 0], [x, h], { right: true, r: 9, w: 1.3, pen: 'b' }),
    beside('la', [0, 0], [a, 0], la, -14, { pen: 'b' }),
    n > 0 ? dim('lh', [a, h], [a, 0], lh, { pen: 'b', off: 17 }) : beside('lh', [x, 0], [x, h], lh, -20, { pen: 'b', at: 0.4 }),
  ];
  /* さかさにした同じ形。d だけはなれた所から、すべりこむ */
  const mv = (ps: readonly P2[], dx: number, dy: number): P2[] => ps.map((p): P2 => [p[0] + dx, p[1] + dy]);
  const copy = (d: number): (El | null)[] => [
    x > 0.01 ? poly('cL', mv(spin(L, 180, [x / 2, h / 2]), -0.17 * a * d, 0.16 * h * d), { pen: 'a', fill: 0.2, w: 1.8, dash: true }) : null,
    x < a - 0.01 ? poly('cR', mv(spin(R, 180, [(a + x) / 2, h / 2]), 0.17 * a * d, 0.16 * h * d), { pen: 'a', fill: 0.2, w: 1.8, dash: true }) : null,
  ];
  const f = frameOf([flat([...base(0), ...base(1), ...copy(1), ...copy(0)]).filter((e, i, w) => w.findIndex((q) => q.id === e.id && q === e) === i)], BOX);
  const alt = '三角形と、同じ形をさかさにしたものを合わせると、長方形になる図';
  return [put(f, base(0), '三角形の底辺と高さ'), put(f, [...copy(1), ...base(0)], alt), put(f, [...copy(0), ...base(1)], alt)];
}
/** 同じ台形を、さかさにして合わせると、平行四辺形になる。a 下の辺、c 上の辺、x 上の辺の左はし */
export function trapTwo(a: number, c: number, h: number, x: number, la: string, lc: string, lh: string): Scene[] {
  const T: P2[] = [[0, 0], [a, 0], [x + c, h], [x, h]];
  const o: P2 = [(a + x + c) / 2, h / 2];
  const g = x + Math.min(c * 0.3, 0.6);
  const base: El[] = flat([
    poly('t', T, { pen: 'b', fill: 0.34, w: 2 }),
    beside('la', [0, 0], [a, 0], la, -14, { pen: 'b' }),
    beside('lc', [x, h], [x + c, h], lc, 13, { pen: 'b' }),
    seg('lhl', [g, h], [g, 0], { pen: 'b', dash: true, w: 1.6 }),
    beside('lh', [g, 0], [g, h], lh, -20, { pen: 'b', at: 0.45 }),
  ]);
  const copy = (d: number): El[] => [poly('u', spin(T, 180, o).map((p): P2 => [p[0] + 0.16 * a * d, p[1]]), { pen: 'a', fill: 0.2, w: 1.8, dash: true })];
  const last: El[] = [beside('ma', [x + c, h], [x + c + a, h], la, 13, { pen: 'a' }), beside('mc', [a, 0], [a + c, 0], lc, -14, { pen: 'a' })];
  const f = frameOf([[...base, ...copy(1).map((e): El => ({ ...e, id: 'u1' })), ...copy(0), ...last]], BOX);
  const alt = '台形と、同じ台形をさかさにしたものを合わせると、平行四辺形になる図';
  return [put(f, base, '台形'), put(f, [...copy(1), ...base], alt), put(f, [...copy(0), ...base, ...last], alt)];
}

/* ---- 円・おうぎ形を細く切ってならべかえる ---- */

/** 細く切った1切れ。弧のまん中 m と、先から弧への向き th（度） */
function sliver(id: string, r: number, d: number, m: P2, th: number, pen: Pen, fill: number): El {
  const c: P2 = [m[0] - r * Math.cos(th * RAD), m[1] - r * Math.sin(th * RAD)];
  const p: P2[] = [c];
  for (let k = 0; k <= 4; k++) p.push([c[0] + r * Math.cos((th - d / 2 + (d * k) / 4) * RAD), c[1] + r * Math.sin((th - d / 2 + (d * k) / 4) * RAD)]);
  return poly(id, p, { pen, fill, w: 1.2 });
}
/** 弧を、まがり s（1 もとのまま、0 まっすぐ）までのばしたときの、弧の点と向き。x は弧にそった長さ、dir は弧の向き（1 上、−1 下） */
function unbend(r: number, s: number, x: number, dir: 1 | -1): { m: P2; th: number } {
  if (s < 1e-6) return { m: [x, dir * r], th: 90 * dir };
  const R = r / s,
    q = x / R;
  return { m: [R * Math.sin(q), dir * (r - R + R * Math.cos(q))], th: dir * (90 - q / RAD) };
}
/** 円を細く切る → 上と下の半分を、それぞれまっすぐにのばす → かみ合わせると長方形に近づく。横は円周の半分、たては半径 */
export function circleToRect(r: number, lab: { r: string; w: string }): Scene[] {
  const n = 16,
    m = n / 2,
    d = 360 / n,
    W = r * d * RAD;
  const at = (s: number, gap: number, fit1: number): El[] =>
    Array.from({ length: n }, (_, i) => {
      const up = i < m,
        k = up ? i : i - m;
      const x = (k - (m - 1) / 2) * W;
      const u = unbend(r, s, x, up ? 1 : -1);
      /* かみ合わせ：上の半分を、半切れぶん横にずらして、下へおろす */
      const dx = up ? (fit1 * W) / 2 : 0,
        dy = up ? gap / 2 - fit1 * (gap + r * Math.cos((d / 2) * RAD)) : -gap / 2;
      return sliver(`s${i}`, r, d, [u.m[0] + dx, u.m[1] + dy], u.th, up ? 'b' : 'g', up ? 0.42 : 0.24);
    });
  const x0 = (-m * W) / 2,
    x1 = (m * W) / 2 + W / 2,
    y1 = -0.4,
    y0 = y1 - r;
  const alt = '円を細く切って、上の半分と下の半分をかみ合わせると、長方形に近づく図';
  return [
    fit([at(1, 0, 0), seg('r0', [0, 0], [r, 0], { pen: 'b', w: 2.6 }), txt('rt', [r / 2, 0], lab.r, { pen: 'b', dy: -12, box: true, size: 14 })], '細く切った円', BOX),
    fit([at(0.55, 0.4, 0)], alt, BOX),
    fit([at(0.2, 0.8, 0)], alt, BOX),
    fit([at(0, 0.8, 0)], alt, BOX),
    fit([at(0, 0.8, 1), dim('dw', [x1, y0], [x0, y0], lab.w, { pen: 'b', off: 15 }), dim('dh', [x0 - W / 2, y0], [x0 - W / 2, y1], lab.r, { pen: 'b', off: 15 })], alt, BOX),
  ];
}
/** おうぎ形を細く切る → 弧をまっすぐにのばす → 右の半分をさかさにして、かみ合わせる。横は弧の半分、たては母線 */
export function fanToRect(r: number, sw: number, lab: { l: string; arc: string; w: string }): Scene[] {
  const m = sw > 200 ? 7 : 6,
    n = 2 * m,
    d = sw / n,
    W = r * d * RAD,
    hh = r * Math.cos((d / 2) * RAD);
  const at = (s: number, u: number): El[] =>
    Array.from({ length: n }, (_, i) => {
      const x = (i - (n - 1) / 2) * W;
      const q = unbend(r, s, x, -1);
      const right = i >= m;
      let c: P2 = q.m,
        th = q.th;
      if (right && u > 0) {
        /* 右の半分を、かたまりのまま半回転させて、左の半分のすきまへ */
        const o: P2 = [(m * W) / 2, -r / 2],
          to: P2 = [(-m * W) / 2 + W / 2, -r / 2 - (r - hh) / 2];
        const p = rot(c, 180 * u, o);
        c = [p[0] + (to[0] - o[0]) * u, p[1] + (to[1] - o[1]) * u + r * 1.05 * Math.sin(Math.PI * u)];
        th += 180 * u;
      }
      return sliver(`s${i}`, r, d, c, th, right ? 'd' : 'a', right ? 0.26 : 0.36);
    });
  const e: P2 = [r * Math.cos((270 + sw / 2) * RAD), r * Math.sin((270 + sw / 2) * RAD)];
  const alt = 'おうぎ形を細く切って、右の半分をさかさにしてかみ合わせると、長方形に近づく図';
  const xL = -m * W,
    xR = W / 2;
  return [
    fit([at(1, 0), seg('r0', [0, 0], e, { pen: 'd', w: 2.6 }), beside('rt', [0, 0], e, lab.l, e[1] > 0 ? 13 : 14, { pen: 'd', size: 14 }), txt('ac', [0, -r], lab.arc, { pen: 'b', bold: true, dy: 14, size: 14 })], '細く切ったおうぎ形', BOX),
    fit([at(0.5, 0)], alt, BOX),
    fit([at(0, 0), dim('dw', [m * W, -r], [-m * W, -r], lab.arc, { pen: 'b', off: 15 })], alt, BOX),
    fit([at(0, 0.34)], alt, BOX),
    fit([at(0, 0.67)], alt, BOX),
    fit([at(0, 1), dim('dw', [xR, -r], [xL, -r], lab.w, { pen: 'b', off: 15 }), dim('dh', [xL - W / 2, -r], [xL - W / 2, 0], lab.l, { pen: 'd', off: 15 })], alt, BOX),
  ];
}

/** 立方体を、形も大きさも同じ3つの四角錐に分ける */
export function threePyr(): Scene[] {
  const n = 4;
  const V: P3 = [0, n, n];
  const sq: { id: string; pen: Pen; b: P3[]; m: P3 }[] = [
    { id: 'pa', pen: 'a', b: [[0, 0, 0], [0, n, 0], [n, n, 0], [n, 0, 0]], m: [0.5, -0.4, -2.6] },
    { id: 'pb', pen: 'b', b: [[0, 0, 0], [n, 0, 0], [n, 0, n], [0, 0, n]], m: [-3, -1.6, -0.2] },
    { id: 'pc', pen: 'c', b: [[n, 0, 0], [n, n, 0], [n, n, n], [n, 0, n]], m: [2.6, 0.6, 0.3] },
  ];
  const at = (t: number): El[] =>
    sq.flatMap(({ id, pen, b, m }) => {
      const v: P3[] = [...b, V].map((p): P3 => [p[0] + m[0] * t, p[1] + m[1] * t, p[2] + m[2] * t]);
      const s: Solid = { v, f: [[0, 1, 2, 3], [1, 0, 4], [2, 1, 4], [3, 2, 4], [0, 3, 4]] };
      return tone(solidEls(id, s, { cam: CAM3, fill: 0.24, pen }), () => null);
    });
  const f = frameOf([at(1), at(0)], { maxH: 214 });
  return [0, 0.5, 1].map((t) => put(f, at(t), t ? '立方体が、合同な3つの四角錐に分かれる図' : '1つの頂点から切った立方体'));
}
/** 円錐の容器いっぱいの水を、同じ底面・同じ高さの円柱へ、3回うつす */
export function threeCups(r: number, h: number): Scene[] {
  const R = 1.9,
    H = clamp((h / r) * R, 2, 3.8);
  const xL = -R - 0.6,
    xR = R + 0.6;
  const s = (l: number, q: number, t: string): Scene => {
    const k = Math.max(0.02, l);
    return put(
      f,
      [
        round('lw', 0, R * k, H * k, { at: [xL, 0, 0], side: { pen: 'a', fill: l ? 0.34 : 0 }, top: { pen: 'a', fill: l ? 0.2 : 0 }, pen: 'a', w: 1.3 }).map((e): El => ({ ...e, o: l ? 1 : 0 })),
        round('lg', 0, R, H, { at: [xL, 0, 0], side: { fill: 0.02 }, top: { fill: 0 } }),
        round('rw', R, R, Math.max(0.02, H * q), { at: [xR, 0, 0], side: { pen: 'a', fill: q ? 0.34 : 0 }, top: { pen: 'a', fill: q ? 0.2 : 0 }, pen: 'a', w: 1.3 }).map((e): El => ({ ...e, o: q ? 1 : 0 })),
        round('rg', R, R, H, { at: [xR, 0, 0], side: { fill: 0.02 }, top: { fill: 0 } }),
        t ? txt('t', [xR, (H * CP * Math.max(q, 0.34)) / 2], t, { pen: 'e', bold: true, size: 17, box: true }) : null,
      ],
      '円錐の容器の水を、同じ底面・同じ高さの円柱の容器にうつす図',
    );
  };
  const f = frameOf([[...round('lg', 0, R, H, { at: [xL, 0, 0] }), ...round('rg', R, R, H, { at: [xR, 0, 0] })]], { maxH: 176 });
  return [s(1, 0, ''), s(0, 1 / 3, '1杯'), s(1, 1 / 3, '1杯'), s(0, 2 / 3, '2杯'), s(1, 2 / 3, '2杯'), s(0, 1, '3杯')];
}

/** 1辺 1 cm の立方体をならべた、直方体の1だん目と全部 */
export function unitCubes(a: number, b: number, h: number, k: number): Scene[] {
  const cut = (z: number): El[] => {
    const e: El[] = solidEls('b', prism([[0, 0], [a, 0], [a, b], [0, b]], z), { cam: CAM3, fill: 0.1, faces: { 1: { pen: 'b', fill: 0.34 } } });
    const p = (x: number, y: number, w: number): P2 => view3([x, y, w], CAM3);
    const L = (id: string, u: P2, v: P2): void => void e.push(seg(id, u, v, { w: 1, pen: 'b', o: 0.7, enter: 'fade' }));
    for (let i = 1; i < a; i++) L(`tx${i}`, p(i, 0, z), p(i, b, z)), L(`fx${i}`, p(i, 0, 0), p(i, 0, z));
    for (let j = 1; j < b; j++) L(`ty${j}`, p(0, j, z), p(a, j, z)), L(`sy${j}`, p(a, j, 0), p(a, j, z));
    for (let w = 1; w < z; w++) L(`fz${w}`, p(0, 0, w), p(a, 0, w)), L(`sz${w}`, p(a, 0, w), p(a, b, w));
    return e;
  };
  const f = frameOf([cut(h)], { maxH: 186 });
  const steps = [...new Set([1, Math.ceil(h / 2), h])].slice(0, k);
  return steps.map((z) => put(f, cut(z), `1辺 1 cm の立方体を、${z}だんまで積んだ図`));
}

/** 球の表面積は、同じ半径の円の4つ分 */
export function fourDisks(r: string): Scene[] {
  const R = 1.25;
  const els = (n: number): El[] =>
    flat([
      ball('b', R, { at: [-3.9, 0, 0], side: { pen: 'a', fill: 0.3 } }),
      seg('rl', [-3.9, 0], [-3.9 + R, 0], { pen: 'b', w: 2.4 }),
      txt('rt', [-3.9 + R / 2, 0], r, { pen: 'b', dy: -11, size: 14 }),
      txt('eq', [-2.05, 0], '=', { size: 20 }),
      Array.from({ length: n }, (_, i): El[] => {
        const c: P2 = [-0.45 + (i % 2) * 2.65, i < 2 ? 1.32 : -1.32];
        return [circ(`d${i}`, c, R, { pen: 'a', fill: 0.3, w: 2 }), seg(`dl${i}`, c, [c[0] + R, c[1]], { pen: 'b', w: 2 }), txt(`dt${i}`, [c[0] + R / 2, c[1]], r, { pen: 'b', dy: -10, size: 13 })];
      }).flat(),
    ]);
  const f = frameOf([els(4)], { maxH: 178 });
  return [1, 2, 3, 4].map((n) => put(f, els(n), '球の表面積は、同じ半径の円4つ分と等しい'));
}

/** 半径を 2 倍にした円は、もとの円の 4 倍の広さ（大きさくらべ） */
export function twoDisks(k: number, r1: string, r2: string): Scene[] {
  const R = 1,
    B = clamp(k, 1.2, 4);
  const els = (n: number): El[] =>
    flat([
      circ('s', [-B - R - 0.5, 0], R, { pen: 'a', fill: 0.3, w: 2 }),
      seg('sl', [-B - R - 0.5, 0], [-B - 0.5, 0], { pen: 'b', w: 2.2 }),
      txt('st', [-B - R / 2 - 0.5, 0], r1, { pen: 'b', dy: -11, size: 14 }),
      n > 0 ? [circ('g', [0, 0], B, { pen: 'd', fill: 0.2, w: 2 }), seg('gl', [0, 0], [B, 0], { pen: 'b', w: 2.2 }), txt('gt', [B / 2, 0], r2, { pen: 'b', dy: -11, size: 14 })] : null,
    ]);
  const f = frameOf([els(1)], BOX);
  return [0, 1].map((n) => put(f, els(n), '半径がちがう2つの円の、大きさくらべ'));
}

/** 1辺を 2 倍にした立方体は、もとの立方体の 8 つ分 */
export function eightCubes(k: number = 2): Scene[] {
  const m = 1.6;
  const list: [number, number, number][] = [];
  for (let z = 0; z < k; z++) for (let y = k - 1; y >= 0; y--) for (let x = 0; x < k; x++) list.push([x, y, z]);
  const cube = (i: number, [x, y, z]: [number, number, number]): El[] => solidEls(`c${i}`, { v: prism([[x * m, y * m], [(x + 1) * m, y * m], [(x + 1) * m, (y + 1) * m], [x * m, (y + 1) * m]], m, z * m).v, f: prism([[0, 0], [1, 0], [1, 1], [0, 1]], 1).f }, { cam: CAM3, fill: 0.3, noHidden: true, w: 1.6 });
  const all = (n: number): El[] => list.slice(0, n).flatMap((c, i) => cube(i, c));
  const f = frameOf([all(list.length)], BOX);
  return [1, k * k, k ** 3].map((n) => put(f, all(n), `1辺を ${k} 倍にした立方体は、もとの立方体の ${k ** 3} 個分`));
}

/** 中心角と、弧の長さ・面積は、円全体の同じ割合になる */
export function sectorPart(l: string, deg: number, a: string, c: string): Scene {
  const R = 3,
    s = 90 - deg / 2;
  return fit(
    [
      circ('o', [0, 0], R, { pen: 'g', dash: true, w: 1.5 }),
      arc('s', [0, 0], R, s, s + deg, { pie: true, pen: 'a', fill: 0.26, w: 2 }),
      arc('e', [0, 0], R, s, s + deg, { pen: 'b', w: 4 }),
      { k: 'ang', id: 'g', c: [0, 0], a0: s, a1: s + deg, r: 17, pen: 'e', w: 2 },
      txt('gt', [0, 0], a, { pen: 'e', dy: deg > 170 ? 14 : 13, bold: true, size: 14 }),
      beside('lt', [0, 0], [R * Math.cos(s * RAD), R * Math.sin(s * RAD)], l, -13, { pen: 'd' }),
      txt('ct', [0, R], c, { pen: 'b', dy: -13, bold: true }),
      dotp('p', [0, 0], { r: 3 }),
    ],
    `半径 ${l.replace(/'/g, '')}、中心角 ${a} のおうぎ形`,
    { maxH: 190 },
  );
}
/** 平行四辺形の、はみ出した三角形を切って、反対がわへ動かすと、長方形になる。x は上の辺のずれ */
export function paraCut(a: number, h: number, x: number, la: string, lh: string): Scene[] {
  const d = 0.12 * a;
  const at = (t: number): El[] => flat([
    poly('p', [[x, 0], [a, 0], [a + x, h], [x, h]], { pen: 'b', fill: 0.34, w: 2 }),
    poly('c', ([[0, 0], [x, 0], [x, h]] as P2[]).map((p): P2 => [p[0] + a * t, p[1]]), { pen: 'a', fill: 0.3, w: 2 }),
    t < 1 ? beside('la', [0, 0], [a, 0], la, -14, { pen: 'b' }) : beside('la', [x, 0], [a + x, 0], la, -14, { pen: 'b' }),
    beside('lh', [x, 0], [x, h], lh, t < 1 ? -20 : 20, { pen: 'b', at: 0.45 }),
  ]);
  const f = frameOf([at(0), [poly('_', [[-d, 0], [a + x + d, h]], { open: true, line: false })]], BOX);
  return [0, 0.5, 1].map((t) => put(f, at(t), '平行四辺形の三角形の部分を動かすと、長方形になる図'));
}
/** ひし形は、対角線がたてと横になる長方形の、ちょうど半分 */
export function rhombHalf(a: number, h: number, la: string, lh: string): Scene[] {
  const m = a / 2,
    n = h / 2;
  const R: P2[] = [[m, 0], [a, n], [m, h], [0, n]];
  const base = [poly('r', R, { pen: 'b', fill: 0.34, w: 2 }), seg('d1', [0, n], [a, n], { pen: 'b', dash: true, w: 1.6 }), seg('d2', [m, 0], [m, h], { pen: 'b', dash: true, w: 1.6 })];
  const C: P2[][] = [[[0, 0], [m, 0], [0, n]], [[a, 0], [a, n], [m, 0]], [[a, h], [m, h], [a, n]], [[0, h], [0, n], [m, h]]];
  const f = frameOf([[...base, poly('_', [[0, 0], [a, h]], { open: true, line: false }), dim('la', [0, 0], [a, 0], la, { off: -14 }), dim('lh', [a, h], [a, 0], lh, { off: 16 })]], BOX);
  return [
    put(f, [...base, dim('la', [0, 0], [a, 0], la, { pen: 'b', off: -14 }), dim('lh', [a, h], [a, 0], lh, { pen: 'b', off: 16 })], 'ひし形と、2本の対角線'),
    put(f, [...C.map((c, i) => poly(`c${i}`, c, { pen: 'a', fill: 0.2, w: 1.7, dash: true })), ...base, dim('la', [0, 0], [a, 0], la, { pen: 'b', off: -14 }), dim('lh', [a, h], [a, 0], lh, { pen: 'b', off: 16 })], 'ひし形の外がわに、同じ直角三角形が4つある図'),
  ];
}
/** L字の形：大きい長方形から、欠けた所をひく／2つの長方形に分ける */
export function ellParts(W: number, T: number, a: number, h: number, v: { all: string; cut: string }): Scene[] {
  const E: P2[] = [[0, 0], [W, 0], [W, T - h], [W - a, T - h], [W - a, T], [0, T]];
  const f = frameOf([[poly('e', E), poly('_', [[0, 0], [W, T]], { open: true })]], BOX);
  return [
    put(f, [poly('e', [[0, 0], [W, 0], [W, T], [W, T], [0, T], [0, T]], { pen: 'b', fill: 0.3, w: 2 }), txt('t', [W / 2, T / 2], v.all, { pen: 'b', bold: true, box: true })], '欠けた所をうめた、大きい長方形'),
    put(f, [poly('e', E, { pen: 'b', fill: 0.3, w: 2 }), poly('k', [[W - a, T - h], [W, T - h], [W, T], [W - a, T]], { pen: 'e', fill: 0.16, dash: true, w: 1.8 }), txt('k1', [W - a / 2, T - h / 2], v.cut, { pen: 'e', bold: true, size: 14 }), txt('t', [(W - a) / 2, T * 0.42], '残り', { pen: 'b', bold: true, size: 15 })], '大きい長方形から、欠けた所の長方形をひいた形'),
  ];
}
