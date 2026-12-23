/* 出題。レベルごとに「どの型を、どのくらい出すか」と「数のえらび方」を決める。
 *   1 関数と比例の式 … 教科書の例題。関数かどうか・場面を式に・式や表を見て比例か・値を入れて計算・x が2倍のとき・以上と未満
 *   2 座標とグラフ  … 教科書の練習。点をとる・対称な点・動かした点・グラフをかく・点を通るか・式とグラフを組に
 *   3 式を求める    … ワークや定期テスト。1組の値から・グラフから・表をうめる
 *   4 変域と総合    … 難問・入試。変域（両向き）・場面の変域・変域から比例定数・三角形の面積・分数の値から式
 * どの数も、手で計算できて、図の目もりにきれいにのるものだけにする。 */
import { Q, qmul, type Rat } from '../../core/rational.ts';
import { until, type Tools } from '../../kit/rng.ts';
import { vals, type Vals } from '../../kit/vals.ts';
import { nMx, qnum } from '../../math/num.ts';
import { FNS } from './mean.ts';

type Gen = (t: Tools) => Vals | null;
/** 重みにしたがって、型を1つえらぶ */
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
const sg = (t: Tools, p: number = 0.45): 1 | -1 => (t.chance(p) ? -1 : 1);
/** 整数の比例定数。1 と −1 は、出すぎないようにする */
const coef = (t: Tools, max: number, neg: number = 0.45): number => sg(t, neg) * (t.chance(0.12) ? 1 : t.ri(2, max));
const FR: [number, number][] = [[1, 2], [3, 2], [1, 3], [2, 3], [4, 3], [1, 4], [3, 4], [5, 2], [2, 5]];
const coefF = (t: Tools, neg: number = 0.45): Rat => {
  const [n, d] = t.pick(FR);
  return Q(sg(t, neg) * n, d);
};

/* ---- レベル1 ---- */

const fun: Gen = (t) => vals('fun', [], [t.pick(FNS).v]);
const ctx: Gen = mix([
  [16, (t) => vals('ctx', [t.pick([50, 60, 80, 90, 100, 110, 120, 150])], ['pen'])],
  [14, (t) => vals('ctx', [t.pick([5, 8, 12, 15, 18, 20, 25, 30, 40])], ['wire'])],
  [14, (t) => vals('ctx', [t.pick([50, 60, 65, 70, 75, 80, 180, 200])], ['walk'])],
  [12, (t) => vals('ctx', [t.ri(2, 9)], ['tank'])],
  [10, (t) => vals('ctx', [t.pick([3, 5, 6, 8])], ['poly'])],
  [10, (t) => vals('ctx', [t.pick([4, 6, 8, 10, 12])], ['tria'])],
  [9, (t) => vals('ctx', [t.pick([4, 5, 6, 8, 10, 12])], ['more'])],
  [6, (t) => vals('ctx', [t.pick([5, 30, 50, 100])], ['bag'])],
  [8, (t) => vals('ctx', [t.pick([120, 150, 180, 200, 240, 300])], ['read'])],
  [8, (t) => (t.chance(0.5) ? vals('ctx', [t.pick([12, 24, 36, 48, 60])], ['share']) : vals('ctx', [t.pick([24, 48, 72, 120])], ['dist']))],
]);
const isp: Gen = mix([
  [30, (t) => vals('isp', [N(Q(coef(t, 9))) === '1' ? 'x' : `${({ '-1': '-' } as Record<string, string>)[N(coef(t, 1))] ?? ''}${t.ri(2, 9)}x`])],
  [10, (t) => vals('isp', [`-${t.ri(2, 9)}x`])],
  [16, (t) => vals('isp', [t.chance(0.5) ? `[x/${t.ri(2, 6)}]` : `[${t.pick([1, 3, 5])}/${t.pick([2, 4])}]x`])],
  [18, (t) => vals('isp', [t.pick([() => `x+${t.ri(1, 9)}`, () => `${t.ri(2, 5)}x+${t.ri(1, 9)}`, () => `${t.ri(2, 5)}x-${t.ri(1, 4)}`, () => `${t.ri(12, 20)}-x`])()])],
  [14, (t) => vals('isp', [`[${t.pick([6, 12, 18, 24, 36])}/x]`])],
  [8, (t) => vals('isp', [t.pick(['x^2', '2x^2', '3x^2'])])],
  [4, () => vals('isp', ['-x'])],
]);
/** 「y＝」の形でない等式。比例しない式も、同じくらい出す */
const ieq: Gen = mix([
  [26, (t) => vals('ieq', ['[y/x]', t.pick([2, 3, 4, 5, 6, 8, -2, -3])])],
  [24, (t) => {
    const [p, q] = t.pick([[2, 3], [3, 2], [4, 3], [1, 4], [5, 2], [3, 5], [2, 1], [6, 2]]),
      c = (n: number, v: string): string => (n === 1 ? v : `${n}${v}`);
    return t.chance(0.5) ? vals('ieq', [c(p, 'x'), c(q, 'y')]) : vals('ieq', [`${c(p, 'x')}${t.chance(0.5) ? '-' : '+'}${c(q, 'y')}`, 0]);
  }],
  [24, (t) => vals('ieq', ['xy', t.pick([6, 8, 12, 18, 24, -6, -12])])],
  [16, (t) => vals('ieq', ['x+y', t.ri(5, 12)])],
]);
const tj: Gen = mix([
  /* 比例する表 */
  [44, (t) => {
    const a = t.ri(2, 9),
      xs = t.pick([[1, 2, 3, 4], [1, 2, 3, 4, 5], [2, 4, 6, 8], [0, 1, 2, 3], [1, 3, 5, 6]]);
    return vals('tj', [list(xs), list(xs.map((x) => a * x))]);
  }],
  [12, (t) => {
    const a = -t.ri(2, 6);
    return vals('tj', [list([1, 2, 3, 4]), list([1, 2, 3, 4].map((x) => a * x))]);
  }],
  /* 一定の数ずつ増えるけれど、比例ではない */
  [24, (t) => {
    const a = t.ri(1, 4),
      b = t.ri(1, 6);
    return vals('tj', [list([1, 2, 3, 4]), list([1, 2, 3, 4].map((x) => a * x + b))]);
  }],
  /* 反比例 */
  [14, (t) => {
    const k = t.pick([12, 24, 36]);
    return vals('tj', [list([1, 2, 3, 4]), list([1, 2, 3, 4].map((x) => k / x))]);
  }],
  [6, (t) => {
    const c = t.pick([10, 12, 15]);
    return vals('tj', [list([1, 2, 3, 4]), list([1, 2, 3, 4].map((x) => c - x))]);
  }],
]);
const times: Gen = (t) => vals('chg', [t.chance(0.2) ? coefF(t, 0.2) : coef(t, 9, 0.3), t.ri(2, 5)], ['t']);
const ineq: Gen = mix([
  [40, (t) => vals('ineq', [0, t.ri(4, 20)], ['e', t.pick(['e', 'e', 'l'])])],
  [45, (t) => {
    const a = t.ri(-9, 4);
    return vals('ineq', [a, a + t.ri(3, 10)], [t.pick(['e', 'g']), t.pick(['e', 'l', 's'])]);
  }],
  [15, (t) => (t.chance(0.5) ? vals('ineq', ['', t.ri(-4, 9)], ['n', t.pick(['e', 'l'])]) : vals('ineq', [t.ri(-6, 6), ''], [t.pick(['e', 'g']), 'n']))],
]);

/** 値を入れて計算。レベル1は整数の比例定数、レベル2からは分数も */
const val: Gen = (t) => {
  const a = coef(t, 9),
    x = t.chance(0.06) ? 0 : t.nz(-9, 9);
  return t.chance(0.6) ? vals('val', [a, x], ['x']) : x ? vals('val', [a, a * x], ['y']) : null;
};
const valF: Gen = (t) => {
  const a = coefF(t),
    x = t.nz(-4, 4) * a.d;
  return Math.abs(x) > 16 ? null : t.chance(0.5) ? vals('val', [a, x], ['x']) : vals('val', [a, qmul(a, Q(x))], ['y']);
};

/* ---- レベル2 ---- */

const pt: Gen = (t) => {
  const zero = t.chance(0.13),
    [x, y] = zero ? t.shuffle([0, t.nz(-5, 5)]) : [t.nz(-6, 6), t.nz(-5, 5)];
  if (Math.abs(x) === Math.abs(y)) return null;
  return vals('pt', [x, y], [zero ? t.pick(['d', 'r']) : t.pick(['d', 'd', 'r', 'r', 'x', 'y', 'o', 'o'])]);
};
const mv: Gen = (t) => {
  const [x, y, dx, dy] = [t.ri(-4, 4), t.ri(-4, 4), t.ri(1, 7), t.ri(1, 6)],
    h = t.pick(['r', 'l']),
    v = t.pick(['u', 'd']);
  const x2 = x + (h === 'r' ? dx : -dx),
    y2 = y + (v === 'u' ? dy : -dy);
  return Math.abs(x2) <= 6 && Math.abs(y2) <= 5 && x2 !== y2 && (x || y) ? vals('mv', [x, y, dx, dy], [h, v]) : null;
};
const graph: Gen = (t) => vals('graph', [t.chance(0.42) ? coefF(t) : coef(t, 4, 0.5)]);
const onp: Gen = (t) => {
  const a = t.chance(0.3) ? coefF(t) : Q(coef(t, 4)),
    x = t.nz(-4, 4) * a.d;
  if (Math.abs(x) > 8) return null;
  const y = qnum(qmul(a, Q(x)));
  if (Math.abs(y) > 12) return null;
  /* 通る点と、よくあるまちがい（符号・x と y が逆・1つちがい）の点を、半分ずつ */
  return vals('onp', [a, x, t.chance(0.5) ? y : t.pick([-y, y + 1, y - 1])]);
};
const plus: Gen = (t) => {
  if (t.chance(0.3)) {
    const a = coefF(t);
    return Math.abs(a.n) < 5 ? vals('chg', [a, a.d * t.ri(1, 2)], ['p']) : null;
  }
  return vals('chg', [coef(t, 4, 0.5), t.ri(2, 4)], ['p']);
};
const match: Gen = (t) => {
  const ps: Rat[] = [Q(1), Q(2), Q(3), Q(1, 2), Q(2, 3), Q(1, 3), Q(3, 2)];
  const qs = t.sample(ps, 3).map((q) => (t.chance(0.45) ? Q(-q.n, q.d) : q));
  const ang = qs.map((q) => (Math.atan(qnum(q)) * 180) / Math.PI);
  const near = ang.some((p, i) => ang.slice(i + 1).some((q) => Math.min(Math.abs(p - q), 180 - Math.abs(p - q)) < 15));
  return near || qs.every((q) => q.n < 0) ? null : vals('match', [list(qs)]);
};

/* ---- レベル3 ---- */

/** 1組の値から式。neg は負の数の割合 */
const pair: Gen = (t) => {
  const frac = t.chance(0.3),
    a = frac ? coefF(t) : Q(coef(t, 8, 0.55)),
    x0 = t.nz(frac ? -3 : -8, frac ? 3 : 8) * a.d;
  if (Math.abs(x0) < 2 || Math.abs(x0) > 12) return null;
  const y0 = qmul(a, Q(x0)),
    want = t.pick(['e', 'x', 'x', 'y']);
  if (Math.abs(qnum(y0)) > 48) return null;
  if (want === 'e') return vals('pair', [x0, y0, ''], ['e']);
  const x1 = t.nz(frac ? -3 : -9, frac ? 3 : 9) * a.d;
  if (x1 === x0 || Math.abs(x1) > 12) return null;
  return vals('pair', [x0, y0, want === 'x' ? x1 : qmul(a, Q(x1))], [want]);
};
const readG: Gen = (t) => {
  const [n, d] = t.pick([[1, 1], [2, 1], [3, 1], [4, 1], [1, 2], [3, 2], [5, 2], [1, 3], [2, 3], [4, 3], [5, 3], [1, 4], [3, 4], [5, 4]]),
    s = sg(t, 0.5);
  return vals('read', [d, s * n]);
};
const tbl: Gen = (t) => {
  const a = t.chance(0.3) ? coefF(t) : Q(coef(t, 6, 0.5)),
    k = t.pick([[-2, -1, 0, 1, 2], [-3, -1, 0, 2, 3], [-2, -1, 1, 2, 3], [-4, -2, 0, 2, 4]]),
    xs = k.map((x) => x * a.d),
    x0 = t.pick(xs.filter((x) => x !== 0));
  if (Math.max(...xs) > 12) return null;
  return vals('tbl', [x0, qmul(a, Q(x0)), list(xs.filter((x) => x !== x0))]);
};

/* ---- レベル4 ---- */

const ends = (t: Tools, d: number): [number, number] =>
  until(() => {
    const a = t.ri(-4, 2),
      b = t.ri(1, 5);
    return b - a >= 2 ? [a * d, b * d] : null;
  });
const LE = (t: Tools): string => (t.chance(0.3) ? 'l' : 'e');
const rng: Gen = (t) => {
  const a = t.chance(0.35) ? coefF(t, 0.6) : Q(coef(t, 4, 0.65)),
    [x0, x1] = ends(t, a.d);
  return Math.max(Math.abs(x0), Math.abs(x1)) > 10 ? null : vals('rng', [a, x0, x1], [LE(t), LE(t)]);
};
const rback: Gen = (t) => {
  const a = t.chance(0.3) ? coefF(t, 0.6) : Q(coef(t, 4, 0.6)),
    [x0, x1] = ends(t, a.d),
    y = [qmul(a, Q(x0)), qmul(a, Q(x1))].sort((p, q) => qnum(p) - qnum(q));
  return (a.d === 1 && Math.abs(a.n) < 2) || Math.max(Math.abs(x0), Math.abs(x1)) > 12 ? null : vals('rback', [a, y[0], y[1]], [LE(t), LE(t)]);
};
const ctxr: Gen = mix([
  [30, (t) => {
    const r = t.ri(2, 8);
    return vals('ctxr', [r * t.pick([5, 6, 8, 10, 12, 15, 20]), r], ['tank']);
  }],
  [28, (t) => {
    const r = t.pick([60, 70, 75, 80]);
    return vals('ctxr', [r * t.pick([8, 10, 12, 15, 20]), r], ['walk']);
  }],
  [14, (t) => vals('ctxr', [t.pick([4, 5, 6, 8, 10, 12]), t.pick([15, 20, 25, 30, 40])], ['wire'])],
  [28, (t) => vals('ctxr', [t.ri(5, 12), t.pick([4, 6, 8, 10])], ['dot'])],
]);
const rr: Gen = (t) => {
  const a = coef(t, 4, 0.6),
    [x0, x1] = ends(t, 1);
  if (x0 >= 0 && t.chance(0.6)) return null;
  const y = [a * x0, a * x1].sort((p, q) => p - q);
  return vals('rr', [x0, x1, y[0], y[1]]);
};
const tri: Gen = (t) => {
  const p = (): [number, number] => [t.ri(-5, 5), t.ri(-4, 4)];
  const a = p(),
    b = p(),
    c = p();
  if (t.chance(0.45)) b[1] = a[1];
  const s = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
  if (s < 12 || s > 90) return null;
  const min = Math.min(Math.hypot(a[0] - b[0], a[1] - b[1]), Math.hypot(a[0] - c[0], a[1] - c[1]), Math.hypot(c[0] - b[0], c[1] - b[1]));
  return min < 3 ? null : vals('tri', [...a, ...b, ...c]);
};
/** 分数・大きい数の、1組の値から（入試の小問） */
const pairH: Gen = (t) => {
  const a = coefF(t, 0.65),
    x0 = sg(t, 0.6) * t.ri(2, 4) * a.d,
    x1 = t.nz(-6, 6) * a.d;
  if (Math.abs(x0) > 16 || Math.abs(x1) > 18 || x0 === x1) return null;
  const want = t.pick(['x', 'y']);
  return vals('pair', [x0, qmul(a, Q(x0)), want === 'x' ? x1 : qmul(a, Q(x1))], [want]);
};

const LEVELS: Gen[] = [
  mix([[19, fun], [24, ctx], [14, isp], [7, ieq], [14, tj], [7, times], [8, ineq], [12, val]]),
  mix([[27, pt], [10, mv], [26, graph], [10, onp], [11, plus], [12, match], [6, valF]]),
  mix([[44, pair], [28, readG], [22, tbl], [6, onp]]),
  mix([[34, rng], [11, rback], [16, ctxr], [12, rr], [14, tri], [11, pairH]]),
];
export const make = (lv: number, t: Tools): Vals => LEVELS[lv - 1](t)!;
