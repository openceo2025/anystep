/* 出題。レベルごとに「どの型を、どのくらい出すか」と「数のえらび方」を決める。
 *   1 反比例の式     … 教科書の例題。場面を式に・式を見て・表から比例定数・値を入れて計算・x が2倍のとき（正の数が中心）
 *   2 反比例のグラフ … 教科書の練習。グラフをかく・式と組にする・点を通るか・増えるか減るか・負の数の計算
 *   3 式を求める     … ワークや定期テスト。1組の値から・グラフから・表をうめる・負の数の表
 *   4 変域と見分け方 … 難問・入試。変域（両向き・場面）・変域から比例定数・見分け・面積・分数の値から
 * どの数も、手で計算できて、図の目もりにきれいにのるものだけにする。 */
import { Q, qmul, type Rat } from '../../core/rational.ts';
import { until, type Tools } from '../../kit/rng.ts';
import { vals, type Vals } from '../../kit/vals.ts';
import { nMx } from '../../math/num.ts';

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
const list = (qs: readonly (Rat | number)[]): string => qs.map((q) => nMx(q)).join(',');
const sg = (t: Tools, p: number = 0.5): 1 | -1 => (t.chance(p) ? -1 : 1);
/** 約数が多く、計算しやすい比例定数 */
const EASY = [6, 8, 12, 12, 16, 18, 20, 24, 24, 30, 36];
const divs = (n: number, lo: number = 1, hi: number = 99): number[] => Array.from({ length: Math.abs(n) }, (_, i) => i + 1).filter((d) => n % d === 0 && d >= lo && d <= hi);

/* ---- レベル1 ---- */

const ctx: Gen = mix([
  [16, (t) => vals('ctx', [t.pick([12, 18, 24, 30, 36, 48, 60])], ['rect'])],
  [9, (t) => vals('ctx', [t.pick([12, 24, 36, 48, 60, 120, 240])], ['dist'])],
  [8, (t) => vals('ctx', [t.pick([600, 1200, 1800, 2400])], ['walk'])],
  [15, (t) => vals('ctx', [t.pick([24, 36, 48, 60, 72, 120])], ['tank'])],
  [12, (t) => vals('ctx', [t.pick([12, 24, 36, 48, 60, 72])], ['share'])],
  [10, (t) => vals('ctx', [t.pick([24, 48, 60, 72, 120, 240])], ['tape'])],
  [12, (t) => vals('ctx', [t.pick([20, 24, 28, 30, 36, 40])], ['peri'])],
  [8, (t) => vals('ctx', [t.pick([120, 150, 180, 200, 240])], ['book'])],
  [6, (t) => vals('ctx', [t.pick([60, 80, 90, 100, 120, 150])], ['pen'])],
]);
const isi: Gen = mix([
  [40, (t) => vals('isi', [`[${t.pick([5, 6, 8, 9, 10, 12, 15, 18, 20, 24, 30])}/x]`], ['y'])],
  [14, (t) => vals('isi', [`-[${t.pick([4, 6, 8, 10, 12, 18])}/x]`], ['y'])],
  [20, (t) => vals('isi', [t.pick([6, 8, 12, 15, 18, 20, 24, 36, -6, -12])], ['xy'])],
  [14, (t) => vals('isi', [t.chance(0.6) ? `[x/${t.ri(2, 8)}]` : `${t.ri(2, 9)}x`], ['y'])],
  [12, (t) => vals('isi', [`${t.ri(6, 15)}-x`], ['y'])],
]);
const tc: Gen = (t) => {
  const xs = t.pick([[1, 2, 3, 4], [1, 2, 3, 6], [2, 4, 6, 8], [1, 2, 4, 8], [2, 3, 4, 6], [3, 4, 6, 9], [1, 2, 5, 10], [2, 4, 5, 10]]),
    m = xs.reduce((a, b) => (a * b) / g(a, b), 1),
    a = m * t.pick([1, 2, 3]);
  return a < 6 || a > 72 ? null : vals('tc', [list(xs), list(xs.map((x) => a / x))]);
};
const g = (a: number, b: number): number => (b ? g(b, a % b) : a);
/** 値を入れて計算（正の数だけ） */
const val1: Gen = (t) => {
  const a = t.pick([...EASY, 40, 42, 45, 48, 56, 60]),
    d = t.pick(divs(a, 2, 12));
  return a / d < 2 ? null : vals('val', [a, d], [t.chance(0.65) ? 'x' : 'y']);
};
const chg: Gen = (t) => {
  const m = t.pick([2, 2, 3, 3, 4]),
    a = m * t.pick([4, 6, 8, 12]);
  return vals('chg', [a, m], [t.chance(0.7) ? 't' : 'd']);
};

/* ---- レベル2 ---- */

const graph: Gen = (t) => vals('graph', [sg(t, 0.45) * t.pick([4, 6, 6, 8, 9, 10, 12, 12, 16, 18])]);
const match: Gen = (t) => {
  const as = t.sample([4, 6, 8, 12, 16, 20, 24], 3).map((a) => a * sg(t, 0.4));
  const near = as.some((a, i) => as.slice(i + 1).some((b) => a * b > 0 && Math.max(a / b, b / a) < 1.9));
  return near || as.every((a) => a < 0) ? null : vals('match', [list(as)], [t.chance(0.65) ? 'f' : 't']);
};
const onp: Gen = (t) => {
  const a = sg(t) * t.pick([6, 8, 10, 12, 15, 16, 18, 20, 24]),
    x = sg(t) * t.pick(divs(a, 2, 9)),
    y = a / x;
  if (Math.abs(y) < 2 || Math.abs(y) > 10) return null;
  /* 通る点と、よくあるまちがい（符号・1つちがい）の点を、半分ずつ */
  return vals('onp', [a, x, t.chance(0.5) ? y : t.pick([-y, y + 1, y - 1])]);
};
const dir: Gen = (t) => vals('dir', [sg(t) * t.pick([4, 6, 8, 12, 16, 18, 24])], [t.pick(['p', 'n'])]);
/** 負の数もふくむ計算 */
const val2: Gen = (t) => {
  const a = sg(t) * t.pick([...EASY, 32, 40, 42, 45, 48]),
    d = sg(t, 0.6) * t.pick(divs(a, 2, 12));
  return (a > 0 && d > 0) || Math.abs(a / d) < 2 ? null : vals('val', [a, d], [t.chance(0.65) ? 'x' : 'y']);
};

/* ---- レベル3 ---- */

const pair: Gen = (t) => {
  const a = sg(t) * t.pick([12, 18, 20, 24, 24, 30, 36, 40, 48]),
    ds = divs(a, 2, 12),
    x0 = sg(t) * t.pick(ds),
    y0 = a / x0;
  if (Math.abs(y0) < 2 || Math.abs(y0) > 16) return null;
  const want = t.pick(['x', 'x', 'y', 'e']);
  if (want === 'e') return vals('pair', [x0, y0, ''], ['e']);
  const q = sg(t) * t.pick(ds);
  return Math.abs(a / q) > 16 || q === (want === 'x' ? x0 : y0) || a / q === (want === 'x' ? y0 : x0) ? null : vals('pair', [x0, y0, q], [want]);
};
const read: Gen = (t) => {
  const x = sg(t) * t.ri(1, 6),
    y = sg(t) * t.ri(1, 6),
    a = Math.abs(x * y);
  return a < 4 || a > 24 || (Math.abs(x) === 1 && a > 6) ? null : vals('read', [x, y]);
};
const tbl: Gen = (t) => {
  const s = t.pick([
      [4, [1, 2, 4]],
      [6, [1, 2, 3]],
      [6, [2, 3, 6]],
      [8, [2, 4, 8]],
      [12, [2, 3, 4]],
      [12, [2, 4, 6]],
      [12, [3, 4, 6]],
      [18, [3, 6, 9]],
      [24, [4, 6, 8]],
      [36, [6, 9, 12]],
    ] as const),
    a = s[0] * sg(t),
    all = [...s[1].map((x) => -x).reverse(), 0, ...s[1]],
    x0 = t.pick(all.filter((x) => x));
  const rest = all.filter((x) => x !== x0);
  /* 列が多いと手が長いので、4つえらぶ。x＝0 の列は、いつも入れる */
  const four = [0, ...t.sample(rest.filter((x) => x), 3)].sort((p, q) => p - q);
  return four.filter((x) => x < 0).length === 0 || four.filter((x) => x > 0).length === 0 ? null : vals('tbl', [x0, a / x0, list(four)]);
};
/** 負の数の入った表から、比例定数を答える */
const tc3: Gen = (t) => {
  const s = t.pick([[1, 2, 3], [2, 3, 6], [1, 2, 4], [2, 4, 8], [2, 4, 6], [3, 6, 9]]),
    m = s.reduce((a, b) => (a * b) / g(a, b), 1),
    a = m * t.pick([1, 2, 3]) * sg(t, 0.6);
  if (Math.abs(a) < 6 || Math.abs(a) > 60) return null;
  const xs = t.chance(0.6) ? [-s[1], -s[0], s[0], s[1]] : s;
  return a > 0 && xs[0] > 0 ? null : vals('tc', [list(xs), list(xs.map((x) => a / x))]);
};
/** 三角形の面積の場面は、比例定数が「面積の2倍」になる */
const tri: Gen = (t) => vals('ctx', [t.pick([6, 9, 10, 12, 15, 18, 24, 30, 36])], ['tri']);

/* ---- レベル4 ---- */

const signs = (t: Tools): string[] => (t.chance(0.6) ? ['e', 'e'] : t.pick([['e', 'l'], ['l', 'e'], ['l', 'l']]));
const ends = (t: Tools, a: number): [number, number] | null => {
  const ds = divs(a, 1, 12).filter((d) => Math.abs(a) / d <= 24);
  if (ds.length < 2) return null;
  const [p, q] = t.sample(ds, 2).sort((u, v) => u - v);
  if (q / p > 6 || (p === 1 && q === 2 && Math.abs(a) < 6)) return null;
  return t.chance(0.35) ? [-q, -p] : [p, q];
};
const rng: Gen = (t) => {
  const a = sg(t, 0.4) * t.pick(EASY),
    e = ends(t, a);
  return e && vals('rng', [a, ...e], signs(t));
};
const rback: Gen = (t) => {
  const a = sg(t, 0.4) * t.pick(EASY),
    e = ends(t, a);
  return e && vals('rback', [a, ...e], signs(t));
};
const ctxr: Gen = mix([
  [40, (t) => {
    const [n, a, b] = t.pick([[24, 4, 6], [12, 3, 6], [12, 4, 6], [60, 12, 20], [60, 10, 15], [120, 30, 60], [120, 40, 60], [180, 45, 60], [240, 40, 80], [36, 9, 12], [90, 30, 45]]);
    return vals('ctxr', [n, a, b], ['dist']);
  }],
  [14, (t) => vals('ctxr', t.pick([[1200, 60, 80], [1800, 60, 90], [2400, 60, 80], [900, 60, 75], [1200, 40, 60], [3000, 60, 75]]), ['walk'])],
  [35, (t) => {
    const [n, a, b] = t.pick([[60, 3, 12], [60, 4, 10], [48, 4, 12], [72, 6, 9], [120, 5, 15], [120, 8, 20], [36, 3, 9], [90, 6, 15], [80, 4, 10], [100, 5, 20]]);
    return vals('ctxr', [n, a, b], ['tank']);
  }],
  [25, (t) => {
    const [n, a, b] = t.pick([[24, 3, 8], [36, 4, 9], [48, 6, 12], [30, 3, 6], [60, 5, 12], [18, 2, 6], [40, 4, 10]]);
    return vals('ctxr', [n, a, b], ['rect']);
  }],
]);
const rr: Gen = (t) => {
  const a = sg(t, 0.4) * t.pick(EASY),
    e = ends(t, a);
  if (!e) return null;
  const y = e.map((x) => a / x).sort((p, q) => p - q);
  const hole = t.pick([-1, 0, 1]);
  return vals('rr', [...e, hole === 0 ? '' : y[0], hole === 1 ? '' : y[1]]);
};
const judge: Gen = mix([
  [42, (t) => {
    const xs = t.pick([[1, 2, 3, 4], [2, 4, 6, 8], [2, 3, 4, 6], [-6, -3, 3, 6], [-4, -2, 2, 4], [-2, -1, 1, 2]]),
      m = xs.reduce((a, b) => Math.abs((a * b) / g(Math.abs(a), Math.abs(b))), 1),
      a = m * t.pick([1, 2, 3]) * sg(t, 0.45);
    return Math.abs(a) < 6 || Math.abs(a) > 48 ? null : vals('judge', [list(xs), list(xs.map((x) => a / x))]);
  }],
  /* 負の比例定数の比例：減っていくけれど、反比例ではない */
  [28, (t) => {
    const a = t.chance(0.6) ? -t.ri(2, 5) : t.ri(2, 6),
      xs = t.pick([[1, 2, 3, 4], [2, 4, 6, 8], [-2, -1, 1, 2]]);
    return vals('judge', [list(xs), list(xs.map((x) => a * x))]);
  }],
  /* 和が一定：同じ数ずつ減る */
  [18, (t) => {
    const c = t.ri(7, 14);
    return vals('judge', [list([1, 2, 3, 4]), list([1, 2, 3, 4].map((x) => c - x))]);
  }],
  /* 1次式：同じ数ずつ増える */
  [12, (t) => {
    const a = t.ri(2, 3),
      c = t.ri(1, 5);
    return vals('judge', [list([1, 2, 3, 4]), list([1, 2, 3, 4].map((x) => a * x + c))]);
  }],
]);
const area: Gen = (t) => {
  const tr = t.chance(0.5);
  return vals('area', [tr ? t.pick([3, 4, 5, 6, 7, 8, 9, 10, 12]) : t.pick([6, 8, 10, 12, 15, 16, 18, 20, 24])], [tr ? 't' : 'r', t.pick(['p', 'n'])]);
};
/** 分数の値から式を求める */
const pairF: Gen = (t) => {
  const x = Q(sg(t) * t.pick([1, 2, 3, 5]), t.pick([2, 3, 4])),
    y = Q(sg(t) * t.pick([2, 4, 6, 8, 9, 12]));
  const a = qmul(x, y);
  if (x.d === 1 || a.d !== 1 || Math.abs(a.n) < 3 || Math.abs(a.n) > 18) return null;
  const q = sg(t) * t.pick(divs(a.n, 1, 9));
  return vals('pair', [x, y, q], ['x']);
};

const LEVELS: Gen[] = [
  mix([[32, ctx], [18, isi], [17, tc], [18, val1], [15, chg]]),
  mix([[34, graph], [20, match], [17, onp], [15, dir], [14, val2]]),
  mix([[34, pair], [24, read], [20, tbl], [12, tc3], [10, tri]]),
  mix([[21, rng], [11, rback], [13, ctxr], [13, rr], [18, judge], [14, area], [10, pairF]]),
];
export const make = (lv: number, t: Tools): Vals => LEVELS[lv - 1](t)!;
