/* 確率の図その2：何回も投げる実験・座標の点・図形の上を動く点・三角形。 */
import { Plane } from '../../figure/graph.ts';
import { mid, polar, type P2 } from '../../figure/geom.ts';
import { circ, curve, dotp, poly, seg, txt, type El, type Scene } from '../../figure/scene.ts';
import { seeded } from '../../kit/rng.ts';
import { at, boxAt, paper, PW } from './figs.ts';

/* ================ 何回も投げる ================ */

export const TRIAL_N = [10, 30, 60, 100, 300, 600, 1000, 3000];
/** p の割合で起こることを、くり返しためしたときの「起こった割合」。いつも同じ結果になる */
export function trials(p: number, key: string = 'prob'): number[] {
  if (p <= 0 || p >= 1) return TRIAL_N.map(() => p);
  let last: number[] = [];
  /* はじめはばらつき、だんだん落ちつく、という様子がよく分かる例をえらぶ */
  for (let s = 0; s < 80; s++) {
    const r = seeded(`${key}/${p.toFixed(3)}/${s}`);
    let hit = 0,
      n = 0;
    last = TRIAL_N.map((m) => {
      for (; n < m; n++) if (r() < p) hit++;
      return hit / m;
    });
    if (Math.abs(last[0] - p) >= 0.09 && Math.abs(last[1] - p) >= 0.03 && Math.abs(last[7] - p) < 0.008 && Math.abs(last[5] - p) < 0.025) break;
  }
  return last;
}
/** 投げた回数と、出た割合の図。k はいくつめの点まで見せるか */
export function trialFig(p: number, k: number, o: { v: string }): Scene {
  const f = trials(p),
    H = 150,
    x0 = 34,
    top = 22,
    max = Math.min(1, Math.max(0.4, Math.ceil((Math.max(...f, p) + 0.08) * 5) / 5)),
    X = (i: number): number => x0 + 14 + (i * (PW - x0 - 34)) / 7,
    Y = (v: number): number => top + (H - top) * (1 - v / max);
  const els: El[] = [];
  for (let t = 0; t <= max + 1e-9; t += max > 0.6 ? 0.2 : 0.1) {
    const v = Math.round(t * 10) / 10;
    els.push(seg(`g${v}`, at(x0, Y(v)), at(PW, Y(v)), { pen: 'g', w: 0.7, o: 0.6, enter: 'none' }), txt(`gt${v}`, at(x0 - 5, Y(v)), String(v), { size: 11, anchor: 'r' }));
  }
  els.push(seg('p', at(x0, Y(p)), at(PW, Y(p)), { pen: 'b', w: 2, dash: true, enter: 'none' }), txt('pt', at(PW, Y(p) - (f[7] > p ? -14 : 14)), `"確率 "${o.v}`, { size: 13, pen: 'b', anchor: 'r', bold: true }));
  TRIAL_N.forEach((n, i) => els.push(txt(`x${i}`, at(X(i), H + 12), String(n), { size: 11, ...(i === k - 1 ? { bold: true, pen: 'a' as const } : {}) })));
  const pts = f.slice(0, k).map((v, i): P2 => at(X(i), Y(v)));
  for (let i = 1; i < pts.length; i++) els.push(seg(`l${i}`, pts[i - 1], pts[i], { pen: 'a', w: 2 }));
  pts.forEach((q, i) => els.push(dotp(`d${i}`, q, { pen: 'a', r: 4 })));
  els.push(txt('yn', at(0, 7), '"出た割合"', { size: 11.5, anchor: 'l' }), txt('xn', at(PW, H + 28), '"投げた回数（回）"', { size: 11.5, anchor: 'r' }));
  return paper(els, H + 36, `投げた回数と、出た割合の図。${TRIAL_N[k - 1]}回までで、割合は${f[k - 1].toFixed(2)}。確率は${p.toFixed(2)}`, (id) => id.startsWith('gt'));
}

/* ================ さいころの目を座標にした点 ================ */

export interface LatSt {
  all?: boolean;
  hits?: boolean;
}
/** (a, b) の36個の点。xs は、直線や三角形などの、いっしょに描くもの */
export function latFig(hit: (a: number, b: number) => boolean, st: LatSt, xs: (g: Plane) => El[], alt: string, o: { max?: number } = {}): Scene {
  const m = o.max ?? 7;
  const g = new Plane({ x: [-0.6, m + 0.4], y: [-0.6, m + 0.4], sx: 1, sy: 1, nx: 1, ny: 1, h: 236, xName: 'x', yName: 'y' });
  const pts: El[] = [];
  if (st.all)
    for (let a = 1; a <= 6; a++)
      for (let b = 1; b <= 6; b++) {
        const h = !!st.hits && hit(a, b);
        pts.push(dotp(`p${a}-${b}`, [a, b], { pen: h ? 'b' : 'a', r: h ? 6.5 : 3.6, ...(st.hits && !h ? { o: 0.45 } : {}) }));
      }
  return g.scene([...xs(g), ...pts], alt);
}

/* ================ 図形の頂点を動く点 ================ */

export const VN = 'ABCDEFGH';
/** 正多角形の頂点（A が上。反時計まわりに A, B, C, …） */
export const polyPts = (n: number, c: P2, r: number): P2[] => Array.from({ length: n }, (_, i) => polar(c, r, 90 + (360 * i) / n + (n === 4 ? 45 : 0)));
/** 頂点を k 歩進んだ所。歩いた数を、頂点の外がわに書く */
export function walkFig(n: number, k: number, st: { goal?: number; table?: { v: string; to: string; hit: boolean }[]; hits?: boolean }, alt: string): Scene {
  const H = 178,
    cx = st.table ? 86 : PW / 2,
    C = at(cx, n === 3 ? 104 : 92),
    R = n === 3 ? 70 : 60,
    ps = polyPts(n, C, R),
    els: El[] = [poly('g', ps, { w: 1.8, fill: 0.04 })];
  /* 進んだ辺を、向きつきでなぞる（1周より長いときは、最後の1周だけ） */
  for (let i = Math.max(0, k - n); i < k; i++) {
    const a = ps[i % n],
      b = ps[(i + 1) % n];
    els.push(seg(`w${i % n}`, a, b, { pen: 'a', w: 3 }), seg(`wa${i % n}`, a, mid(a, b), { pen: 'a', w: 3, ends: '>' }));
  }
  ps.forEach((_p, i) => {
    const o = polar(C, R + 21, 90 + (360 * i) / n + (n === 4 ? 45 : 0));
    els.push(txt(`V${i}`, o, VN[i], { size: 17, bold: true, ...(st.goal === i ? { pen: 'b' as const } : {}) }));
  });
  if (st.goal !== undefined) els.push(circ('goal', ps[st.goal], 10, { pen: 'b', w: 2.4, fill: 0.2 }));
  els.push(dotp('P', ps[k % n], { r: 6.5, pen: 'a' }));
  if (k > 0) els.push(txt('kn', C, `${k}"つ進む"`, { size: 14, pen: 'a', bold: true }));
  if (st.table) {
    const T = st.table,
      two = T.length > 6,
      rows = two ? Math.ceil(T.length / 2) : T.length,
      cw = two ? 76 : 120,
      rh = 25,
      x0 = two ? 188 - 14 : 200;
    T.forEach((t, i) => {
      const x = x0 + Math.floor(i / rows) * cw,
        y = 12 + (i % rows) * rh,
        h = !!st.hits && t.hit;
      els.push(boxAt(`tb${i}`, x, y, cw - 5, rh - 3, { pen: h ? 'b' : 'a', fill: h ? 0.4 : 0.1, line: false }), txt(`tt${i}`, at(x + (cw - 5) / 2, y + (rh - 3) / 2), `${t.v}→${t.to}`, { size: 14, ...(h ? { bold: true } : {}) }));
    });
  }
  return paper(els, H, alt);
}

/* ================ 三角形ができるか ================ */

/** 底辺 c の両はしから、長さ a、b の辺をのばした図 */
export function triFig(a: number, b: number, c: number, alt: string): Scene {
  const k = Math.min(230 / c, 230 / Math.max(a, b, c), 120 / Math.min(a, b, 6), 40),
    y = 132,
    L = (PW - c * k) / 2,
    A = at(L, y),
    B = at(L + c * k, y);
  const okT = a + b > c && Math.abs(a - b) < c;
  const els: El[] = [seg('c', A, B, { w: 3 }), txt('ct', at(PW / 2, y + 15), `${c}'cm'`, { size: 15 })];
  const up = a + b === c ? 9 : 0;
  let P: P2, Q2: P2;
  if (okT) {
    const x = (a * a - b * b + c * c) / (2 * c),
      h = Math.sqrt(Math.max(0, a * a - x * x));
    P = Q2 = at(L + x * k, y - h * k);
  } else if (a + b === c) {
    /* ぴったり同じ長さ：2本をつなぐと、長い棒に重なる（見えるように、少しだけ上にずらす） */
    P = Q2 = at(L + a * k, y - up);
  } else if (a + b <= c) {
    P = at(L + a * k * 0.985, y - a * k * 0.17);
    Q2 = at(L + (c - b * 0.985) * k, y - b * k * 0.17);
  } else {
    /* 1辺が長すぎて、とどかない */
    const s = a > b ? 1 : -1;
    P = a > b ? at(L + a * k * 0.94, y - a * k * 0.3) : at(L + a * k * 0.5, y - a * k * 0.8);
    Q2 = a > b ? at(L + c * k + b * k * 0.5, y - b * k * 0.8) : at(L + (c - b * 0.94) * k, y - b * k * 0.3);
    void s;
  }
  els.push(seg('a', at(L, y - up), P, { pen: 'a', w: 3 }), seg('b', at(L + c * k, y - up), Q2, { pen: 'c', w: 3 }));
  if (!okT) els.push(dotp('ae', P, { pen: 'a', r: 4 }), dotp('be', Q2, { pen: 'c', r: 4 }));
  /* つながらないときは、寝た棒のすぐ上に長さを書く（遠いと、どの棒の長さか分からない） */
  const flat = a + b <= c,
    ly = y - up - Math.max(a, b) * k * (up ? 0 : 0.17) - 20,
    aAt = flat ? at(Math.max(34, L + (a * k) / 2), ly) : at(40, 12),
    bAt = flat ? at(Math.min(PW - 34, L + c * k - (b * k) / 2), ly) : at(PW - 40, 12);
  els.push(txt('at', aAt, `"辺 "${a}'cm'`, { pen: 'a', size: 15, bold: true }), txt('bt', bAt, `"辺 "${b}'cm'`, { pen: 'c', size: 15, bold: true }), txt('jt', at(PW / 2, y + 36), okT ? '"三角形ができる"' : up ? '"まっすぐに重なって、三角形にならない"' : '"とどかない・つながらない"', { size: 14, pen: okT ? 'c' : 'e', bold: true }));
  return paper(els, y + 48, alt);
}

/* ================ 立体の頂点を移る点 ================ */

/** 正四面体・立方体の見取図と、となりの頂点 */
export const SOLID: Record<'tetra' | 'cube' | 'square', { name: string; v: P2[]; e: [number, number][]; hide: [number, number][] }> = {
  tetra: { name: '正四面体', v: [[0, 1], [-0.95, -0.55], [0.25, -1], [1, -0.35]], e: [[0, 1], [0, 2], [0, 3], [1, 2], [2, 3], [1, 3]], hide: [[1, 3]] },
  cube: { name: '立方体', v: [[-0.8, 0.45], [-0.8, -0.85], [0.35, -0.85], [0.35, 0.45], [-0.3, 0.9], [-0.3, -0.4], [0.85, -0.4], [0.85, 0.9]], e: [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]], hide: [[4, 5], [5, 6], [1, 5]] },
  square: { name: '正方形', v: [[-0.8, 0.8], [-0.8, -0.8], [0.8, -0.8], [0.8, 0.8]], e: [[0, 1], [1, 2], [2, 3], [3, 0]], hide: [] },
};
export const nextOf = (k: keyof typeof SOLID, i: number): number[] =>
  SOLID[k].e.flatMap(([a, b]) => (a === i ? [b] : b === i ? [a] : [])).sort((a, b) => a - b);
/** path は通った頂点。show は、いまいる所から行ける頂点をしめすか */
export function hopFig(k: keyof typeof SOLID, path: readonly number[], st: { next?: boolean; goal?: number }, alt: string): Scene {
  const s = SOLID[k],
    P = s.v.map(([x, y]) => at(PW / 2 + x * 84, 97 - y * 70)),
    els: El[] = [];
  s.e.forEach(([a, b]) => els.push(seg(`e${a}${b}`, P[a], P[b], { w: 1.6, ...(s.hide.some(([x, y]) => x === a && y === b) ? { dash: true, pen: 'g' as const } : {}) })));
  const cur = path[path.length - 1];
  if (st.next) nextOf(k, cur).forEach((j) => els.push(seg(`n${cur}${j}`, P[cur], P[j], { pen: 'a', w: 3.2, ends: '>' })));
  for (let i = 1; i < path.length; i++) els.push(seg(`q${i}`, P[path[i - 1]], P[path[i]], { pen: 'b', w: 3.2, ends: '>' }));
  if (st.goal !== undefined) els.push(circ('goal', P[st.goal], 11, { pen: 'b', w: 2.2, fill: 0.2 }));
  els.push(dotp('P', P[cur], { pen: 'a', r: 6.5 }));
  P.forEach((p, i) => {
    const dx = s.v[i][0] < 0 ? -15 : 15,
      dy = s.v[i][1] > 0 ? -12 : 12;
    els.push(txt(`V${i}`, p, VN[i], { size: 16, bold: true, dx: Math.abs(s.v[i][0]) < 0.1 ? 0 : dx, dy: Math.abs(s.v[i][0]) < 0.1 ? -21 : dy }));
  });
  return paper(els, 189, alt);
}
export { curve };
