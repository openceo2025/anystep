/* 出題（レベルごと）。答えがきれいになる数を先に決めて、問題のほうを作る。
 *
 * レベル1：直角三角形の2辺から残りの辺・逆・作図・証明の意味　レベル2：特別な直角三角形と、正方形・正三角形
 * レベル3：四角形・円・座標の長さ　レベル4：方程式・折り返し・融合問題 */
import { until, type Tools } from '../../kit/rng.ts';
import { vals, type Vals } from '../../kit/vals.ts';

type Mk = (t: Tools) => Vals;
type W = readonly [number, Mk];
const s2 = (n: number, r: number): string | number => (r === 1 ? n : n === 1 ? `√{${r}}` : `${n}√{${r}}`);

/** 整数の組（直角をはさむ2辺, 斜辺）。後ろほど大きい */
const TR: [number, number, number][] = [[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15], [8, 15, 17], [12, 16, 20], [7, 24, 25], [15, 20, 25]];
const small = TR.slice(0, 5);
const swap = (t: Tools, a: number, b: number): [number, number] => (t.chance(0.5) ? [a, b] : [b, a]);
/** 平方数でない数か（√ が残る答えになる） */
const isSq = (n: number): boolean => Number.isInteger(Math.sqrt(n));
/** n の √ が、外に出るか（√12 = 2√3 など） */
const outer = (n: number): number => {
  let k = 1;
  for (let i = 2; i * i <= n; i++) if (n % (i * i) === 0) k = i;
  return k;
};
/** 直角をはさむ2辺 a, b で、斜辺が √ のきれいな数（√の中が 20 以下）になるもの */
const legsR = (t: Tools, max: number = 9): [number, number] =>
  until(() => {
    const a = t.ri(1, max),
      b = t.ri(1, max),
      q = a * a + b * b;
    return a !== b && !isSq(q) && q / outer(q) ** 2 <= 17 && ([a, b] as [number, number]);
  });
/** 斜辺 c と1辺 a で、残りが √ のきれいな数になるもの */
const hypR = (t: Tools, max: number = 12): [number, number] =>
  until(() => {
    const c = t.ri(3, max),
      a = t.ri(1, c - 1),
      q = c * c - a * a;
    return !isSq(q) && q / outer(q) ** 2 <= 15 && a / c > 0.24 && a / c < 0.95 && ([c, a] as [number, number]);
  });

/* ---- レベル1 ---- */
const legHyp: Mk = (t) => {
  const [a, b] = t.pick(small);
  return vals('leg', swap(t, a, b), ['hyp']);
};
const legLeg: Mk = (t) => {
  const [a, b, c] = t.pick(small);
  return vals('leg', [c, t.pick([a, b])], ['leg']);
};
const legHypR: Mk = (t) => vals('leg', legsR(t, 7), ['hyp']);
const legLegR: Mk = (t) => vals('leg', hypR(t, 9), ['leg']);
const grid: Mk = (t) => {
  const a = t.ri(1, 3),
    b = until(() => { const x = t.ri(1, 4); return x !== a && x; });
  return vals('grid', [a, b]);
};
const inv: Mk = (t) => {
  if (t.chance(0.55)) {
    const [a, b, c] = t.pick(TR.slice(0, 6));
    return vals('inv', t.shuffle([a, b, c]));
  }
  if (t.chance(0.35)) return vals('inv', t.shuffle(t.pick([[1, 2, '√{5}'], [2, 3, '√{13}'], [1, 3, '√{10}'], [2, 4, '2√{5}'], [3, 6, '3√{5}']])));
  return vals('inv', t.shuffle(until(() => {
    const a = t.ri(3, 8), b = t.ri(a + 1, 10), c = t.ri(b + 1, 13);
    return a + b > c + 1 && a * a + b * b !== c * c && [a, b, c];
  })));
};
const spi: Mk = (t) => vals('spi', [t.pick([2, 3, 5, 5, 10, 13])], ['line']);
const spiS: Mk = (t) => vals('spi', [t.pick([3, 5, 6])], ['spi']);

/* ---- レベル2 ---- */
const sp: Mk = (t) => {
  const k = t.pick(['l45', 'h45', 's30', 'm30', 'h30']);
  const n = t.ri(2, 8);
  const v = k === 'l45' ? (t.chance(0.7) ? n : s2(t.ri(1, 4), 2)) : k === 'h45' ? (t.chance(0.5) ? s2(n, 2) : 2 * t.ri(1, 6)) : k === 's30' ? n : k === 'm30' ? (t.chance(0.6) ? s2(n, 3) : 3 * t.ri(1, 4)) : 2 * t.ri(1, 7);
  return vals('sp', [v], [k]);
};
const std: Mk = (t) => vals('std', [2 * t.ri(1, 6)], [t.pick(['quad', 'tri60', 'tri30'])]);
const angA: Mk = (t) => {
  const a = t.pick(['30', '45', '60', '60', '120', '120', '135', '150']);
  const p = a === '45' || a === '135' ? (t.chance(0.6) ? s2(t.ri(2, 5), 2) : 2 * t.ri(2, 5)) : 2 * t.ri(2, 5);
  return vals('ang', [p, t.ri(4, 12)], [a, 'area']);
};
const sq: Mk = (t) => (t.chance(0.5) ? vals('sq', [t.ri(2, 12)], ['diag']) : vals('sq', [t.chance(0.6) ? 2 * t.ri(2, 8) : s2(t.ri(2, 7), 2)], ['side']));
const eqt: Mk = (t) => vals('eq', [t.chance(0.85) ? 2 * t.ri(1, 7) : s2(2 * t.ri(1, 2), 3)]);

/* ---- レベル3 ---- */
const rect: Mk = (t) => {
  if (t.chance(0.35)) {
    const [c, a] = t.chance(0.6) ? ((q) => [q[2], t.pick([q[0], q[1]])])(t.pick(small)) : hypR(t, 9);
    return vals('rect', [a, c], ['dia']);
  }
  return vals('rect', t.chance(0.4) ? ((x) => [x[0], x[1]])(t.pick(small)) : legsR(t), ['side']);
};
const rho: Mk = (t) => {
  const [a, b, c] = t.pick(small.slice(0, 4));
  if (t.chance(0.5)) return vals('rho', swap(t, ...(t.chance(0.6) ? ([2 * a, 2 * b] as [number, number]) : (legsR(t, 6).map((x) => 2 * x) as [number, number]))), ['dd']);
  const [s, h] = t.chance(0.5) ? [c, t.pick([a, b])] : hypR(t, 9);
  return vals('rho', [s, 2 * h], ['sd']);
};
const iso: Mk = (t) => {
  if (t.chance(0.45)) {
    const [a, b, c] = t.pick(small);
    const h = t.pick([a, b]);
    return vals('iso', [c, 2 * h]);
  }
  const [c, a] = hypR(t);
  return a * 2 === c ? iso(t) : vals('iso', [c, 2 * a]);
};
const trap: Mk = (t) => {
  const isI = t.chance(0.6);
  const [a, b, c] = t.pick(small.slice(0, 3));
  const e = t.pick([a, b]);
  const [l, ex] = t.chance(0.55) ? [c, e] : hypR(t, 9);
  const u = t.ri(3, 9);
  return vals('trap', [u, u + (isI ? 2 : 1) * ex, l], [isI ? 'iso' : 'right']);
};
const chord: Mk = (t) => {
  const o = t.pick(['ab', 'ab', 'oh', 'r']);
  if (o === 'r') {
    const [a, b] = t.chance(0.6) ? swap(t, ...(t.pick(small).slice(0, 2) as [number, number])) : legsR(t, 7);
    return vals('chord', [2 * a, b], ['r']);
  }
  const [r, x] = t.chance(0.5) ? ((q) => [q[2], t.pick([q[0], q[1]])])(t.pick(small)) : hypR(t, 10);
  return vals('chord', [r, o === 'ab' ? x : 2 * x], [o]);
};
const tan: Mk = (t) => {
  if (t.chance(0.25)) {
    const [a, b] = t.pick(small);
    return vals('tan', swap(t, a, b), ['op']);
  }
  const [c, a] = t.chance(0.5) ? ((q) => [q[2], t.pick([q[0], q[1]])])(t.pick(small)) : hypR(t, 10);
  return vals('tan', [a, c], ['pa']);
};
const dist: Mk = (t) =>
  until(() => {
    const p = [t.ri(-5, 5), t.ri(-5, 5), t.ri(-5, 5), t.ri(-5, 5)];
    const dx = Math.abs(p[0] - p[2]), dy = Math.abs(p[1] - p[3]), q = dx * dx + dy * dy;
    return dx >= 2 && dy >= 2 && q / outer(q) ** 2 <= 41 && Math.min(...p) < 0 && vals('dist', p);
  });
const shape: Mk = (t) => {
  /* 直角二等辺・直角・二等辺・ふつう を、まんべんなく。u は1辺の向き、v はもう1辺の向き */
  const w = t.pick(['ri', 'ri', 'r', 'r', 'i', 'i', 'n']);
  return until(() => {
    const u = [t.nz(-4, 4), t.ri(-4, 4)], k = t.pick([1, 2]);
    let v: number[];
    if (w === 'ri') v = [-u[1], u[0]];
    else if (w === 'r') v = [-u[1] * k * 1, u[0] * k].map((x) => (k === 1 ? 2 * x : x));
    else if (w === 'i') v = t.pick([[-u[0], u[1]], [u[1], u[0]], [u[0], -u[1]]]);
    else v = [t.ri(-5, 5), t.ri(-5, 5)];
    const c = [t.ri(-3, 3), t.ri(-3, 3)];
    const P = [c, [c[0] + u[0], c[1] + u[1]], [c[0] + v[0], c[1] + v[1]]];
    if (P.flat().some((x) => Math.abs(x) > 6)) return false;
    const cr = u[0] * v[1] - u[1] * v[0], d = (a: number[], b: number[]): number => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
    const D = [d(P[0], P[1]), d(P[1], P[2]), d(P[2], P[0])];
    if (Math.abs(cr) < 5 || Math.min(...D) < 5 || Math.max(...D) > 100) return false;
    /* つぶれた形は、文字が入らないのでさける */
    if (Math.abs(cr) / Math.max(...D) < 0.3) return false;
    return vals('shape', t.shuffle(P).flat());
  });
};
const semi: Mk = (t) => {
  const [c, a] = t.chance(0.5) ? ((q) => [q[2], t.pick([q[0], q[1]])])(t.pick(small)) : hypR(t, 10);
  return vals('semi', [c, a]);
};
const alt: Mk = (t) => {
  if (t.chance(0.7)) {
    const [a, b] = t.pick([[3, 4], [6, 8], [5, 12], [9, 12], [15, 20], [8, 15]]);
    return vals('alt', swap(t, a, b));
  }
  return vals('alt', t.pick([[1, 2], [2, 4], [3, 6], [2, 6], [1, 3], [4, 8], [4, 4], [6, 6]]));
};
/* 直角三角形を2回使う。共通な辺が整数か、きれいな √ になる数だけ */
const two: Mk = (t) => {
  const o = t.pick(['ht', 'ht', 'quad', 'in']);
  const q = o === 'ht'
    ? [[13, 5, 9], [15, 12, 5], [10, 8, 6], [15, 9, 5], [20, 12, 12], [5, 3, 2], [6, 4, 4], [7, 5, 1], [13, 5, 6], [10, 6, 15], [17, 15, 6], [4, 2, 6]]
    : o === 'quad'
      ? [[7, 4, 1], [6, 8, 5], [3, 4, 4], [7, 1, 5], [8, 6, 6], [6, 2, 2], [7, 6, 2], [8, 1, 4], [5, 5, 1], [9, 7, 3]]
      : [[17, 10, 6], [15, 13, 5], [20, 13, 5], [20, 15, 9], [10, 7, 2], [9, 7, 2], [13, 6, 4], [17, 9, 4], [10, 9, 6]];
  return vals('two', t.pick(q), [o]);
};
const hexa: Mk = (t) => vals('hexa', [2 * t.ri(1, 6)]);
const pf3: Mk = (t) => vals('pf', [], [t.pick(['sim', 'conv'])]);

/* ---- レベル4 ---- */
const tri3: Mk = (t) =>
  vals('tri3', t.pick([[13, 14, 15], [15, 14, 13], [10, 21, 17], [17, 21, 10], [13, 21, 20], [7, 9, 8], [5, 6, 7], [7, 8, 5], [5, 8, 7], [4, 6, 5], [6, 7, 5], [9, 10, 8], [13, 11, 20], [25, 28, 17], [7, 6, 5], [8, 7, 5], [8, 10, 7], [7, 5, 8]]));
const foldD: Mk = (t) => vals('fold', t.pick([[4, 8], [6, 8], [3, 9], [6, 12], [5, 10], [6, 9], [4, 6], [8, 12], [8, 16], [9, 12], [5, 15], [10, 15]]), ['dia']);
const foldA: Mk = (t) => vals('fold', t.pick([[8, 10], [12, 13], [12, 15], [4, 5], [3, 5], [9, 15], [6, 10], [15, 17], [16, 20]]), ['ae']);
const foldp: Mk = (t) => vals('foldp', t.pick([[8, 4], [9, 3], [6, 3], [6, 2], [12, 6], [10, 5], [12, 4], [18, 6], [16, 8], [4, 2], [15, 5], [12, 8]]));
const xeq: Mk = (t) => {
  if (t.chance(0.3)) {
    /* 3辺を同じ長さ x だけ短くすると、整数の組になる（7−x、14−x、15−x など） */
    const [a, b, c] = t.pick(TR.slice(0, 5));
    const x = t.ri(1, 4);
    /* もう1つの解でも3辺が正になる問題は、答えが2組になる。ここでは1組のものだけ */
    const o = [a + x, b + x, c + x];
    const sum = 2 * (o[0] + o[1] - o[2]);
    if (sum - x < o[0]) return xeq(t);
    return vals('xeq', t.shuffle(o).map((q) => `${q}-x`), ['max']);
  }
  if (t.chance(0.5)) {
    /* 斜辺の長さと、残りの2辺の差（または和）がわかっている問題 */
    const [a, b, c] = t.pick(TR.slice(0, 6));
    return vals('xeq', ['x', t.chance(0.6) ? t.pick([`x+${b - a}`, `x-${b - a}`]) : `${a + b}-x`, c], ['third']);
  }
  const [a, b, c] = t.pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15], [8, 15, 17], [12, 16, 20], [7, 24, 25]]);
  const m = t.pick([a, a, b]);
  const e = (v: number): string => (v === m ? 'x' : v > m ? `x+${v - m}` : `x-${m - v}`);
  return vals('xeq', t.shuffle([a, b, c]).map(e), ['max']);
};
const ptl: Mk = (t) => {
  const [m, k] = t.pick<[string | number, number]>([['-[3/4]', 3], ['-[4/3]', 4], ['[3/4]', 6], ['[4/3]', -8], ['-[3/4]', 6], [-1, 4], [1, -6], [2, -4], [-2, 4], ['-[1/2]', 2], ['[1/2]', -3], ['-[4/3]', 8], ['-[3/4]', 9], ['[3/4]', -3], [-2, 6]]);
  return vals('ptl', [m, k]);
};
const inc: Mk = (t) => {
  if (t.chance(0.35)) {
    const [a, b] = t.pick([[3, 4], [6, 8], [5, 12], [9, 12], [8, 15], [8, 6], [12, 9]]);
    return vals('inc', [a, b], ['cone']);
  }
  const [a, b] = t.pick([[3, 4], [6, 8], [5, 12], [9, 12], [8, 15], [12, 16], [4, 4], [2, 2], [6, 6]]);
  return vals('inc', swap(t, a, b), ['tri']);
};
const moon: Mk = (t) => {
  const o = t.pick(['moon', 'moon', 'circ', 'tri']);
  return vals('moon', swap(t, ...(t.pick([[3, 4], [6, 8], [4, 6], [2, 4], [5, 12], [4, 8], [6, 10], [8, 10]]) as [number, number])), [o]);
};
const spin: Mk = (t) =>
  until(() => {
    if (t.chance(0.5)) {
      /* 底辺が x軸か y軸に平行で、軸をまたぐ三角形：いちばん近い点が、垂線の足 */
      const h = t.ri(1, 4), a = t.ri(1, 4), b = t.ri(1, 4), top = [t.ri(-2, 2), h + t.ri(2, 4)];
      const P = t.shuffle([[-a, h], [b, h], top]);
      return vals('spin', (t.chance(0.5) ? P : P.map(([x, y]) => [y, x])).flat());
    }
    const P = [[t.ri(1, 4), t.ri(0, 2)], [t.ri(4, 6), t.ri(0, 3)], [t.ri(2, 5), t.ri(3, 6)]];
    const [A, B, C] = P;
    const cr = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]);
    const far = P.map((p) => p[0] ** 2 + p[1] ** 2).sort((x, y) => y - x);
    /* いちばん近い点が、頂点 A になる形だけ（ななめの辺への垂線は、計算が重い） */
    const ok = [B, C].every((q) => A[0] * (q[0] - A[0]) + A[1] * (q[1] - A[1]) >= 0);
    return Math.abs(cr) >= 5 && ok && far[0] !== far[1] && vals('spin', P.flat());
  });
const bow: Mk = (t) => {
  const d = t.pick(['60', '90', '120']);
  return vals('bow', [d === '90' ? 2 * t.ri(1, 5) : t.pick([2, 4, 6, 6, 12])], [d]);
};
const ctan: Mk = (t) => {
  const ext = t.chance(0.6);
  const [r1, r2, d] = ext ? t.pick([[8, 3, 13], [9, 4, 13], [5, 2, 9], [4, 2, 6], [7, 1, 10], [6, 3, 9], [4, 1, 5]]) : t.pick([[4, 2, 10], [3, 2, 13], [2, 1, 5], [3, 1, 5], [4, 1, 13], [3, 2, 7], [2, 2, 6], [5, 3, 17]]);
  return vals('ctan', [r1, r2, d], [ext ? 'ext' : 'int']);
};
const para: Mk = (t) => vals('para', [t.pick([1, 2, '[1/2]', '[1/3]', '[1/4]', '[2/3]', 3])]);
const simp: Mk = (t) => vals('simp', t.pick([[9, 6, 6], [8, 12, 2], [6, 8, 3], [12, 16, 9], [10, 5, 4], [12, 8, 6], [6, 9, 4], [9, 12, 3], [8, 6, 4], [12, 9, 8], [16, 12, 4]]));
const tetra: Mk = (t) => vals('tetra', [t.pick([2, 4, 6, 6, 12])]);
const angS: Mk = (t) => vals('ang', t.pick([[4, 5], [6, 8], [4, 6], [6, 5], [8, 10], [2, 3]]), [t.pick(['60', '120']), 'side']);

/** レベルごとの型と、出やすさ */
const LV: Record<number, W[]> = {
  1: [[2, grid], [4, legHyp], [4, legLeg], [3, legHypR], [3, legLegR], [4, inv], [1, spi], [1, spiS], [1, () => vals('pf', [], ['four'])]],
  2: [[6, sp], [3, std], [4, angA], [3, sq], [4, eqt]],
  3: [[3, rect], [2, rho], [3, iso], [3, trap], [4, chord], [3, tan], [4, dist], [3, shape], [2, semi], [3, alt], [3, two], [1.5, hexa], [1, pf3]],
  4: [[4, tri3], [3, foldD], [3, foldA], [3, foldp], [3, xeq], [3, ptl], [2, inc], [2, moon], [2, spin], [2, bow], [2, ctan], [1.5, para], [2, simp], [1.5, tetra], [1.5, angS]],
};
export function make(lv: number, t: Tools): Vals {
  const ws = LV[lv] ?? LV[1];
  let r = t.rng() * ws.reduce((s, w) => s + w[0], 0);
  for (const [w, f] of ws) if ((r -= w) < 0) return f(t);
  return ws[0][1](t);
}
