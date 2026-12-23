/* 出題。レベルごとに「どの型を、どのくらい出すか」と「数のえらび方」を決める。
 *   1 式と値       … 教科書の例題。式を求める・値を求める・表・2乗に比例するか・図形の場面・落下や坂
 *   2 グラフ       … 教科書の練習。グラフをかく・見分ける・開き方をくらべる・増減・グラフから式・ほかの関数とくらべる・身のまわりの放物線
 *   3 変域と変化の割合 … 定期テスト。y の変域・変域から a・分からない端・変化の割合・a を求める・一次関数と等しい・分からない x
 *   4 利用と動く図形 … 入試。平均の速さ・制動距離・追いつく・はなれる・区間で変わる・重なる面積・動く点・料金・倍々
 * どの数も、手で計算できて、図の目もりにきれいにのるものだけにする。 */
import { Q, qdiv, qmul, qsub, type Rat } from '../../core/rational.ts';
import { until, type Tools } from '../../kit/rng.ts';
import { vals, type Vals } from '../../kit/vals.ts';
import { coefMx, nMx, qnum, sMx } from '../../math/num.ts';
import { sq, sqMx, yAt } from './core.ts';
import { yRange } from './range.ts';

type Gen = (t: Tools) => Vals | null | false;
const mix =
  (list: readonly (readonly [weight: number, gen: Gen])[]): Gen =>
  (t) => {
    let r = t.rng() * list.reduce((s, [w]) => s + w, 0);
    const g = (list.find(([w]) => (r -= w) < 0) ?? list[list.length - 1])[1];
    /* 条件に合わなかったときは、同じ型で作りなおす（型の割合が、くずれないように） */
    return until(() => g(t));
  };
const N = (q: Rat | number): string => nMx(q);
const list = (qs: readonly (Rat | number)[]): string => qs.map(N).join(',');
const S = (a: Rat | number): string => sqMx(sq(a));
const sg = (t: Tools, p: number = 0.4): 1 | -1 => (t.chance(p) ? -1 : 1);
/** 整数の a。1 と −1 は、出すぎないようにする */
const aI = (t: Tools, max: number, neg: number = 0.4): number => sg(t, neg) * (t.chance(0.2) ? 1 : t.ri(2, max));
/** 分数の a と、y が整数になる x の刻み */
const FR: [number, number, number][] = [[1, 2, 2], [1, 3, 3], [1, 4, 2], [3, 2, 2], [2, 3, 3], [3, 4, 2]];
const aF = (t: Tools, neg: number = 0.4): { a: Rat; m: number } => {
  const [n, d, m] = t.pick(FR);
  return { a: Q(sg(t, neg) * n, d), m };
};
/** a と、代入してきれいになる x の刻み */
const aAny = (t: Tools, max: number, frac: number, neg: number = 0.4): { a: Rat; m: number } => (t.chance(frac) ? aF(t, neg) : { a: Q(aI(t, max, neg)), m: 1 });

/* ---- レベル1 ---- */

const eqV: Gen = (t) => {
  const { a, m } = aAny(t, 6, 0.2, 0.35),
    x = Q(sg(t, 0.35) * m * t.ri(m > 1 ? 1 : 2, m > 1 ? 2 : 5)),
    y = yAt(sq(a), x);
  return Math.abs(qnum(y)) <= 100 && vals('eq', [N(x), N(y)], ['v']);
};
const pairY: Gen = (t) => {
  const a = Q(aI(t, 5, 0.3)),
    x = t.ri(2, 4),
    z = sg(t, 0.45) * t.ri(1, 6);
  return Math.abs(z) !== x && vals('pair', [x, N(yAt(sq(a), Q(x))), z], ['y']);
};
const valY: Gen = (t) => {
  const { a, m } = aAny(t, 6, 0.25),
    x = sg(t, 0.55) * m * t.ri(m > 1 ? 1 : 2, m > 1 ? 3 : 6);
  return Math.abs(qnum(yAt(sq(a), Q(x)))) <= 150 && vals('val', [S(a), x], ['y']);
};
const tab: Gen = (t) => {
  const { a, m } = aAny(t, 4, 0.25, 0.25);
  const xs = t.pick([[-2, -1, 0, 1, 2, 3], [0, 1, 2, 3, 4], [1, 2, 3, 4, 5], [-3, -2, -1, 0, 1, 2]]).map((x) => x * m);
  const x0 = t.pick(xs.filter((x) => Math.abs(x) >= 2 * (m > 1 ? 0.5 : 1)));
  const ys = xs.map((x) => qnum(yAt(sq(a), Q(x))));
  return ys.every((y) => Math.abs(y) < 100) && vals('tab', [list(xs), x0, N(yAt(sq(a), Q(x0)))]);
};
const isq: Gen = mix([
  [35, (t) => {
    /* 坂を転がる球：1秒で進む距離は、坂の急さで変わる */
    const a = t.pick([1, 2, 3, 4, 5]),
      xs = t.pick([[1, 2, 3, 4], [0, 1, 2, 3, 4], [1, 2, 3, 4, 5]]);
    return vals('isq', [list(xs), list(xs.map((x) => a * x * x))], ['ball']);
  }],
  [30, (t) => {
    const { a, m } = aAny(t, 5, 0.25);
    const xs = t.pick([[1, 2, 3, 4], [-2, -1, 1, 2, 3], [0, 1, 2, 3, 4]]).map((x) => x * m);
    return vals('isq', [list(xs), list(xs.map((x) => yAt(sq(a), Q(x))))], ['n']);
  }],
  [20, (t) => {
    const a = t.pick([2, 3, 4, 5, -2, -3]);
    return vals('isq', ['0,1,2,3,4', list([0, 1, 2, 3, 4].map((x) => a * x))], ['n']);
  }],
  [15, (t) => {
    const [a, b] = [t.ri(2, 5), t.ri(1, 6)];
    return vals('isq', ['1,2,3,4', list([1, 2, 3, 4].map((x) => a * x + b))], ['n']);
  }],
]);
const ctx: Gen = (t) => vals('ctx', [t.ri(4, 9)], [t.pick(['sqr', 'cir', 'cir', 'cub', 'cub', 'tri', 'tri', 'per', 'vol'])]);
const ctxh: Gen = (t) => {
  const k = t.pick(['pri', 'tpr', 'cyl', 'pyr', 'con', 'rec']);
  const h = k === 'pyr' || k === 'con' ? 3 * t.ri(1, 4) : k === 'tpr' ? 2 * t.ri(1, 5) : t.ri(2, 10);
  return vals('ctxh', [h, t.ri(4, 8)], [k]);
};
const lawY: Gen = mix([
  [45, (t) => vals('law', ['5x^2', t.ri(2, 6)], ['fall', 'y'])],
  [40, (t) => vals('law', [S(t.pick([1, 2, 3, 4])), t.ri(2, 6)], ['slope', 'y'])],
  [15, (t) => vals('law', ['[1/4]x^2', t.pick([2, 4, 6])], ['pend', 'y'])],
]);

/* ---- レベル2 ---- */

const graph: Gen = (t) => vals('graph', [S(t.chance(0.5) ? sg(t, 0.5) * t.pick([1, 2, 2, 3]) : Q(sg(t, 0.5), t.pick([2, 2, 3, 4])))]);
const POOL: Rat[] = [Q(1), Q(2), Q(3), Q(1, 2), Q(1, 3), Q(1, 4)];
const which: Gen = (t) => {
  const n = t.pick([3, 3, 4]),
    a = t.sample(POOL, n).map((q) => qmul(q, Q(sg(t, 0.45))));
  /* 同じ向きで、開き方がにすぎているものは、いっしょに出さない */
  const ok = a.every((p, i) => a.every((q, j) => i >= j || qnum(p) * qnum(q) < 0 || Math.max(qnum(p) / qnum(q), qnum(q) / qnum(p)) >= 1.45));
  return ok && a.some((q) => q.n < 0) && a.some((q) => q.n > 0) && vals('which', [list(a)]);
};
const cmp: Gen = (t) => {
  if (t.chance(0.3)) {
    const a = t.pick(POOL.slice(0, 5));
    return vals('cmp', t.shuffle([S(a), S(qmul(a, Q(-1)))]));
  }
  const [a, b] = t.sample(POOL, 2);
  const s = sg(t, 0.4);
  return vals('cmp', [S(qmul(a, Q(s))), S(qmul(b, Q(t.chance(0.3) ? -s : s)))]);
};
const mono: Gen = (t) => vals('mono', [S(t.chance(0.6) ? aI(t, 4, 0.5) : aF(t, 0.5).a)], [t.pick(['n', 'p'])]);
const eqG: Gen = (t) => {
  const a = t.chance(0.45) ? Q(sg(t, 0.45) * t.pick([1, 2, 3])) : Q(sg(t, 0.45) * t.pick([1, 1, 3]), t.pick([2, 4]));
  const x = a.d > 1 ? 2 * t.pick([1, 2]) : t.pick([1, 2, 2]);
  const y = yAt(sq(a), Q(x));
  return y.d === 1 && Math.abs(y.n) <= 12 && vals('eq', [sg(t, 0.45) * x, N(y)], ['g']);
};
const eqP: Gen = (t) => {
  const { a, m } = aAny(t, 5, 0.5, 0.45),
    x = sg(t, 0.45) * m * t.ri(m > 1 ? 1 : 2, m > 1 ? 2 : 4);
  return vals('eq', [x, N(yAt(sq(a), Q(x)))], ['p']);
};
const valX: Gen = (t) => {
  const { a, m } = aAny(t, 4, 0.35),
    x = m * t.ri(1, m > 1 ? 3 : 6);
  /* ときどき、√ の答えになるものも */
  if (t.chance(0.18)) return vals('val', [S(Q(a.n < 0 ? -1 : 1)), (a.n < 0 ? -1 : 1) * t.pick([2, 3, 5, 6, 7, 8, 12])], ['x']);
  return vals('val', [S(a), N(yAt(sq(a), Q(x)))], ['x']);
};
const para: Gen = mix([
  [40, (t) => {
    const w = t.pick([40, 60, 80, 100]),
      h = w / 2;
    const [d, x] = t.pick([[h * 0.4, h / 2], [h * 0.8, h / 2], [h * 0.2, h / 2]]);
    return Number.isInteger(d) && Number.isInteger(x) && vals('para', [w, d, x], ['ant']);
  }],
  [30, (t) => vals('para', t.pick([[4, 2, 1], [4, 4, 1], [2, 3, '0.5'], [6, 9, 2], [6, 9, 1], [8, 8, 2], [8, 4, 2]]), ['fou'])],
  [30, (t) => vals('para', t.pick([[120, 36, 30], [100, 25, 20], [80, 32, 20], [120, 18, 20], [200, 40, 50], [60, 18, 10]]), ['bri'])],
]);
const sel: Gen = (t) => {
  const neg = (): string => (t.chance(0.5) ? '-' : '');
  const sqs = [S(t.pick([1, 2, 3])), S(Q(-1, t.pick([1, 2, 3])))],
    lins = [`${neg()}${t.ri(2, 5)}x`, `${neg()}${t.ri(2, 4)}x${t.pick(['+', '-'])}${t.ri(1, 5)}`, `${neg()}[${t.pick([4, 6, 8, 12])}/x]`];
  return vals('sel', t.shuffle([...sqs, ...t.sample(lins, 2)]), [t.pick(['org', 'sym', 'con', 'dec', 'inc', 'con'])]);
};

/* ---- レベル3 ---- */

const rng: Gen = (t) => {
  const { a, m } = aAny(t, 3, 0.35, 0.45);
  const cross = t.chance(0.68),
    edge = !cross && t.chance(0.3);
  let p: number, q: number;
  if (cross) [p, q] = [-t.ri(1, m > 1 ? 2 : 4), t.ri(1, m > 1 ? 2 : 4)];
  else if (edge) [p, q] = t.chance(0.5) ? [0, t.ri(2, m > 1 ? 3 : 4)] : [-t.ri(2, m > 1 ? 3 : 4), 0];
  else {
    const lo = t.ri(1, 2),
      hi = lo + t.ri(1, 2);
    [p, q] = t.chance(0.5) ? [lo, hi] : [-hi, -lo];
  }
  const inc = t.chance(0.72) ? ['e', 'e'] : t.pick([['e', 'l'], ['l', 'e'], ['l', 'l']]);
  return vals('rng', [S(a), p * m, q * m], inc);
};
/** 変域の問題に使う、はしの組 */
const ends = (t: Tools, m: number): [number, number] => {
  if (t.chance(0.8)) {
    const [p, q] = [t.ri(1, m > 1 ? 2 : 4), t.ri(1, m > 1 ? 3 : 4)];
    return [-p * m, q * m];
  }
  const lo = t.ri(1, 2),
    hi = lo + t.ri(1, 2);
  return t.chance(0.5) ? [lo * m, hi * m] : [-hi * m, -lo * m];
};
const rrng: Gen = (t) => {
  const { a, m } = aAny(t, 4, 0.45, 0.45),
    [p, q] = ends(t, m),
    Y = yRange(sq(a), [Q(p), Q(q)], [true, true]);
  return vals('rrng', [p, q, N(Y.lo), N(Y.hi)]);
};
/** 一次関数と y の変域が等しい。a を求めるほうは、先に a を決めて、直線をあとから作る */
const rlin: Gen = (t) => {
  const { a, m } = aAny(t, 2, 0.45, 0.3),
    [p, q] = ends(t, m),
    Y = yRange(sq(a), [Q(p), Q(q)], [true, true]),
    s = t.chance(0.5) ? 1 : -1,
    [e0, e1] = s > 0 ? [Y.lo, Y.hi] : [Y.hi, Y.lo],
    k = qdiv(qsub(e1, e0), Q(q - p)),
    c = qsub(e0, qmul(k, Q(p)));
  if (k.d !== 1 || c.d !== 1 || Math.abs(qnum(k)) > 6) return null;
  if (t.chance(0.4)) return vals('rlin', [S(a), p, q], [s > 0 ? 'p' : 'm']);
  return vals('rlin', [`${coefMx(k, 'x')}${c.n ? sMx(c) : ''}`, p, q], ['a']);
};
const rend: Gen = (t) => {
  const { a, m } = aAny(t, 3, 0.3, 0.45),
    [p, q] = ends(t, m);
  const right = t.chance(0.5),
    [e, k] = right ? [p, q] : [q, p];
  if (p < 0 && q > 0 && Math.abs(k) <= Math.abs(e)) return null;
  const Y = yRange(sq(a), [Q(p), Q(q)], [true, true]);
  return vals('rend', [S(a), e, N(Y.lo), N(Y.hi)], [right ? 'r' : 'l']);
};
const twoX = (t: Tools, m: number): [number, number] => {
  const [p, q] = t.sample([-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6], 2).sort((u, v) => u - v);
  return [p * m, q * m];
};
const rate: Gen = (t) => {
  const { a, m } = aAny(t, 4, 0.3, 0.4),
    [p, q] = twoX(t, m);
  return q - p <= 5 * m && Math.abs(p) <= 8 && Math.abs(q) <= 8 && (p + q !== 0 || t.chance(0.1)) && vals('rate', [S(a), p, q]);
};
const rrate: Gen = (t) => {
  const { a, m } = aAny(t, 5, 0.4, 0.45),
    [p, q] = twoX(t, m);
  return q - p <= 5 * m && Math.abs(p) <= 8 && Math.abs(q) <= 8 && p + q !== 0 && Math.abs(p + q) !== 1 && vals('rrate', [p, q, N(qmul(a, Q(p + q)))]);
};
const rsame: Gen = (t) => {
  const { a, m } = aAny(t, 4, 0.35, 0.4),
    [p, q] = twoX(t, m);
  const r = qmul(a, Q(p + q)),
    c = t.nz(-6, 6);
  return q - p <= 5 * m && Math.abs(p) <= 8 && Math.abs(q) <= 8 && Math.abs(p + q) > 1 && r.d === 1 && Math.abs(r.n) <= 15 && vals('rsame', [`${r.n === 1 ? '' : r.n === -1 ? '-' : r.n}x${c > 0 ? '+' : ''}${c}`, p, q]);
};
const rk: Gen = (t) => {
  const a = t.pick([1, 1, 2, 3, -1, -2]),
    d = t.pick([1, 2, 2, 3, 4]),
    k = t.nz(-4, 5);
  return vals('rk', [S(a), d, a * (2 * k + d)]);
};

/* ---- レベル4 ---- */

const spd = (t: Tools): [string, string, number] => t.pick([['5x^2', 'fall', 1], ['2x^2', 'slope', 1], ['3x^2', 'slope', 1], ['x^2', 'slope', 1], ['[1/2]x^2', 'car', 2], ['[1/4]x^2', 'car', 2]] as [string, string, number][]);
const avg: Gen = (t) => {
  const [e, s, m] = spd(t);
  const p = t.ri(0, 4),
    q = p + t.ri(1, 3);
  return !(p === 0 && t.chance(0.5)) && q <= 6 && vals('avg', [e, p * m, q * m], [s]);
};
const avg2: Gen = (t) => {
  const [e, s, m] = spd(t);
  const d = t.ri(1, 2),
    p = t.ri(0, 1),
    q = p + d + t.ri(0, 1);
  return vals('avg2', [e, p * m, (p + d) * m, q * m, (q + d) * m], [s]);
};
const brk: Gen = (t) => {
  if (t.chance(0.55)) {
    const [v0, v1] = t.pick([[30, 60], [40, 80], [20, 60], [30, 90], [50, 100], [40, 60], [40, 100], [20, 80]]);
    const d = t.pick([4, 6, 8, 10, 12, 16]) / (v0 === 20 ? 2 : 1);
    return vals('brk', [v0, d, v1], ['d']);
  }
  const [v0, k] = t.pick([[30, 2], [40, 2], [20, 3], [30, 3], [50, 2], [20, 4]]);
  const d = t.pick([2, 3, 4, 5, 6, 8, 10]);
  return vals('brk', [v0, d, d * k * k], ['v']);
};
const stop: Gen = (t) => {
  const [v0, f0, k] = t.pick([[30, 6, 2], [30, 9, 2], [40, 8, 2], [40, 12, 2], [20, 4, 3], [20, 6, 3], [30, 6, 3], [50, 10, 2], [40, 8, '1.5']] as [number, number, number | string][]);
  const kk = Number(k),
    d0 = kk === 1.5 ? 8 : v0 === 20 ? t.pick([2, 3]) : t.pick([4, 5, 6, 8, 10]);
  return vals('stop', [v0, f0, d0, v0 * kk]);
};
const lawX: Gen = mix([
  [50, (t) => {
    const x = t.ri(2, 6);
    return vals('law', ['5x^2', 5 * x * x], ['fall', 'x']);
  }],
  [25, (t) => {
    const a = t.pick([2, 3, 4]),
      x = t.ri(3, 7);
    return vals('law', [S(a), a * x * x], ['slope', 'x']);
  }],
  [25, (t) => vals('law', ['[1/4]x^2', t.pick([1, 4, 9])], ['pend', 'x'])],
]);
const race: Gen = (t) => {
  const [n, d] = t.pick([[1, 4], [1, 4], [1, 2], [1, 2], [1, 1], [1, 5]]),
    a = n / d,
    v = t.pick([5, 6, 8, 10, 12, 15]);
  const e = S(Q(n, d));
  if (t.chance(0.35)) return v / a <= 40 && vals('race', [e, v, 0], ['m']);
  /* 追いつく時刻を先に決めて、はじめの差を出す */
  const T = Math.round(v / a) + t.ri(1, 10),
    h = a * T * T - v * T;
  if (T > 44 || h <= 0 || h > 160 || !Number.isInteger(h)) return null;
  if (Number.isInteger(h / v) && h / v <= 12 && t.chance(0.6)) return vals('race', [e, v, h / v], ['s']);
  return vals('race', [e, v, h], ['m']);
};
const gap: Gen = (t) => {
  const [n, d] = t.pick([[1, 4], [1, 2], [1, 2], [1, 1]]),
    v = t.pick([4, 5, 6, 8, 10, 12]),
    x = t.ri(2, 12) * (d === 1 ? 1 : 2);
  const [ya, yb] = [(n * x * x) / d, v * x];
  return ya !== yb && ya <= 250 && x <= (v * d * 1.6) / n && vals('gap', [S(Q(n, d)), v, x]);
};
const baton: Gen = (t) => {
  if (t.chance(0.07)) return vals('baton', t.pick([['x^2', 6, 10], ['x^2', 6, 12], ['x^2', 8, 18], ['2x^2', 8, 10]]));
  const [e, p, q] = t.pick([['x^2', 2, 6], ['x^2', 3, 5], ['x^2', 3, 3], ['x^2', 4, 4], ['x^2', 2, 5], ['x^2', 3, 4], ['x^2', 2, 4], ['x^2', 1, 6], ['x^2', 1, 5], ['2x^2', 1, 3], ['2x^2', 2, 2], ['2x^2', 1, 2]] as [string, number, number][]);
  const a = e === 'x^2' ? 1 : 2;
  return vals('baton', [e, a * (p + q), a * p * q]);
};
const coast: Gen = (t) => {
  const [e, a, m] = t.pick([['[1/2]x^2', 0.5, 2], ['x^2', 1, 1], ['2x^2', 2, 1], ['[1/4]x^2', 0.25, 4]] as [string, number, number][]);
  const T = m * t.ri(m === 4 ? 1 : 2, m > 1 ? 5 : 6),
    v = 2 * a * T;
  const x = t.chance(0.78) ? T + t.ri(2, 10) : m * t.ri(1, Math.max(1, T / m - 1));
  return v >= 4 && v <= 24 && x !== T && vals('coast', [e, T, v, x]);
};
const ovl: Gen = (t) => {
  const v = t.pick([1, 1, 2]),
    s = 2 * t.ri(2, 5),
    w = s + 2 * t.ri(t.chance(0.12) ? 0 : 1, 4),
    x = t.ri(1, s / v - 1);
  return vals('ovl', [s, w, v, `${N(Q(v * v * x * x, 2))}`]);
};
const RECT: [number, number, number, number][] = [[6, 6, 2, 1], [8, 8, 2, 1], [8, 12, 2, 1], [4, 8, 1, 1], [6, 12, 1, 1], [6, 12, 2, 1], [10, 10, 2, 1], [6, 8, 2, 1], [6, 10, 1, 1], [8, 6, 2, 1], [6, 9, 3, 1], [12, 8, 3, 1], [6, 6, 1, 1]];
const moving =
  (k: 'dot' | 'vol'): Gen =>
  (t) => {
    const [ab, ad, v, w] = t.pick(RECT),
      T = ab / v,
      end = Math.min(ad / w, (ab + ad) / v);
    const h = k === 'vol' ? t.pick([3, 6, 6, 9]) : 3;
    const x = t.ri(1, Math.floor(end));
    if (x === T && end > T) return null;
    const a = Q(v * w * h, 6),
      y = x <= T ? qmul(a, Q(x * x)) : qmul(Q(ab * w * h, 6), Q(x));
    return vals(k, k === 'vol' ? [ab, ad, v, w, h, N(y)] : [ab, ad, v, w, N(y)]);
  };
const step: Gen = (t) => {
  const [t0, dt] = t.pick([[60, 30], [30, 30], [60, 20], [30, 20], [60, 60]]),
    y0 = t.pick([200, 300, 400, 500]),
    dy = t.pick([100, 150, 200]);
  /* 半分くらいは、ちょうど境目の時間 */
  const n = t.ri(1, 3),
    x = t.chance(0.45) ? t0 + dt * n : t.chance(0.12) ? t0 - 15 : t0 + dt * n - t.pick([5, 10, 15]);
  return x > 0 && vals('step', [t0, y0, dt, dy, x]);
};
const post: Gen = (t) => {
  const [ws, xs] = t.pick([[[2, 5, 10], [1, 2, 4, 5, 7, 8]], [[1, 3, 5], [1, 2, 3, 4]], [[5, 10, 20, 30], [5, 8, 10, 12, 20, 25]], [[2, 4, 6, 8], [1, 2, 3, 4, 5, 7]]] as [number[], number[]][]);
  const y0 = t.pick([500, 600, 700, 800]),
    d = t.pick([100, 200]);
  let y = y0;
  const ys = ws.map((_, i) => (i ? (y += d + 100 * t.ri(0, 1)) : y));
  return vals('post', [list(ws), list(ys), t.pick(xs)]);
};
const dbl: Gen = (t) => (t.chance(0.5) ? vals('dbl', [1, t.ri(5, 8)], ['fold']) : vals('dbl', [t.pick([1, 1, 2, 3, 5]), t.ri(4, 8)], ['cell']));

const LEVELS: Gen[] = [
  mix([[18, eqV], [16, valY], [13, tab], [13, isq], [11, ctx], [9, ctxh], [11, pairY], [9, lawY]]),
  mix([[17, graph], [13, which], [12, cmp], [12, mono], [12, eqG], [8, eqP], [10, valX], [8, para], [8, sel]]),
  mix([[30, rng], [13, rrng], [9, rend], [9, rlin], [18, rate], [13, rrate], [9, rsame], [8, rk]]),
  mix([[11, avg], [6, avg2], [8, brk], [6, stop], [6, lawX], [9, race], [7, gap], [6, baton], [6, coast], [8, ovl], [10, moving('dot')], [5, moving('vol')], [5, step], [3, post], [4, dbl]]),
];
export const make = (lv: number, t: Tools): Vals => until(() => LEVELS[lv - 1](t));
