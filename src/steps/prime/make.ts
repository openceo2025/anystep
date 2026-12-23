/* 出題。どの問題も「人が打つ形（Vals）」で返す。画面には依存しない。
 *   1 素因数分解の例題 ／ 2 約数と倍数 ／ 3 最大公約数・最小公倍数 ／ 4 2乗にする数・文章題・応用 */
import { until, type Tools } from '../../kit/rng.ts';
import { vals, type Vals } from '../../kit/vals.ts';
import { divisors, factor, flat, gcdAll, isPrime, lcmAll, primesOf, product, type Fac } from './num.ts';

const val = (f: Fac): number => product(f.map(([p, e]) => p ** e));
/** 小さい素数だけでできた数（計算が、手で楽にできる） */
const smooth = (n: number, big: number = 7): boolean => factor(n).every((x) => x[0] <= big);
/** [重み, 作り方] のならびから、1つえらぶ */
function mix(t: Tools, a: readonly (readonly [number, () => Vals])[]): Vals {
  let r = t.rng() * a.reduce((s, x) => s + x[0], 0);
  for (const [w, f] of a) if ((r -= w) < 0) return f();
  return a[0][1]();
}

/* ---- レベル1 ---- */

/** 素数に見えやすい、素数ではない数 */
const TRAPS = [51, 57, 87, 91, 93, 111, 117, 119, 39, 49, 27, 33, 63, 77, 69];
const lv1 = (t: Tools): Vals =>
  mix(t, [
    /* 素因数が3つか4つの数 */
    [30, () => vals('pf', [until(() => { const n = t.ri(12, 150); return smooth(n, 7) && [3, 4].includes(flat(factor(n)).length) ? n : null; })])],
    /* 1種類の素数だけ・少し大きい素数がまじる */
    [12, () => vals('pf', [t.pick([16, 27, 32, 64, 81, 125, 49, 121, 26, 34, 39, 44, 51, 52, 66, 68, 76, 78, 92, 99, 104, 110])])],
    [16, () => vals('pf', [until(() => { const n = t.ri(150, 400); return smooth(n, 7) && [4, 5, 6].includes(flat(factor(n)).length) ? n : null; })])],
    [16, () => {
      const [p, q] = t.sample([2, 3, 5, 7], 2),
        a = t.ri(2, 4),
        c = t.ri(1, 3);
      const s = [...Array(a).fill(p), ...Array(c).fill(q)];
      return vals('pow', [(t.chance(0.5) ? t.shuffle(s) : s).join('×')]);
    }],
    [20, () => vals('isp', [t.chance(0.5) ? t.pick(TRAPS) : until(() => { const n = t.ri(11, 109); return isPrime(n) ? n : null; })])],
    /* いくつかの数から、素数をえらぶ */
    [16, () => {
      const m = t.pick([4, 5, 6]),
        ps = t.sample([2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97], m === 6 ? 3 : 2),
        ng = t.sample([1, 1, 9, 15, 21, 25, ...TRAPS].filter((x, i, z) => z.indexOf(x) === i), m - ps.length);
      return vals('sel', [[...ps, ...ng].sort((x, y) => x - y).join(',')]);
    }],
    [10, () => t.pick([vals('sieve', [1, 20]), vals('sieve', [1, 30]), vals('sieve', [1, 40]), vals('sieve', [1, 50]), vals('sieve', [20, 40]), vals('sieve', [30, 60]), vals('sieve', [40, 70])])],
  ]);

/* ---- レベル2 ---- */

const divN = (t: Tools, lo: number, hi: number, cs: readonly number[]): number =>
  until(() => {
    const n = t.ri(lo, hi);
    return smooth(n, 7) && cs.includes(divisors(n).length) ? n : null;
  });
const lv2 = (t: Tools): Vals =>
  mix(t, [
    /* 素数が1種類 → 2種類 → 3種類 */
    [10, () => vals('divs', [t.pick([8, 16, 27, 32, 49, 64, 81, 25, 125, 9])], ['all'])],
    [28, () => vals('divs', [divN(t, 12, 108, [6, 8, 9, 10, 12])], ['all'])],
    [12, () => vals('divs', [t.pick([30, 42, 60, 70, 84, 90, 105, 66, 78, 110, 126, 140, 150])], ['all'])],
    [22, () => vals('divs', [divN(t, 24, 400, [8, 9, 10, 12, 15, 16, 18, 20, 24])], ['cnt'])],
    [18, () => {
      const b = t.pick([6, 12, 15, 18, 20, 21, 24, 28, 35, 36, 45]);
      if (t.chance(0.6)) return vals('mul', [b * t.pick([3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 15, 21]), b]);
      /* 惜しい：素因数が1枚だけたりない */
      const f = factor(b),
        [p] = t.pick(f);
      return vals('mul', [(b / p) * until(() => { const k = t.ri(4, 25); return k % p ? k : null; }), b]);
    }],
    [10, () => vals('pf', [until(() => { const n = t.ri(300, 1500); return smooth(n, 11) && flat(factor(n)).length <= 7 ? n : null; })])],
  ]);

/* ---- レベル3 ---- */

/** 最大公約数が 1 より大きく、数どうしが倍数の関係でない2つの数 */
const pair = (t: Tools, max: number, gs: readonly number[]): [number, number] =>
  until(() => {
    const g = t.pick(gs),
      x = t.ri(2, 9),
      y = t.ri(2, 9);
    return x !== y && gcdAll([x, y]) === 1 && g * x <= max && g * y <= max && smooth(x * y * g, 7) ? [g * x, g * y] : null;
  });
const lv3 = (t: Tools): Vals =>
  mix(t, [
    [16, () => vals('gcm', [pair(t, 150, [6, 8, 9, 10, 12, 14, 15, 18, 20, 24]).join(',')], ['g', 'lad'])],
    [16, () => vals('gcm', [pair(t, 90, [2, 3, 4, 5, 6, 8, 9, 10, 12]).join(',')], ['l', 'lad'])],
    [12, () => vals('gcm', [pair(t, 180, [6, 9, 10, 12, 14, 15, 18, 20, 30]).join(',')], ['g', 'exp'])],
    [12, () => vals('gcm', [pair(t, 100, [4, 6, 9, 10, 12, 14, 15, 18]).join(',')], ['l', 'exp'])],
    [14, () => {
      const w = t.pick(['g', 'l'] as const);
      const a = until(() => {
        const g = w === 'g' ? t.pick([4, 6, 8, 9, 12, 14, 15, 18]) : t.pick([2, 3, 4, 5, 6]);
        const s = t.sample([2, 3, 4, 5, 6, 7], 3).map((x) => x * g);
        const pf = primesOf(s.map(factor));
        return pf.length <= 4 && (w === 'l' ? lcmAll(s) <= 720 && Math.max(...s) <= 40 : gcdAll(s) === g && Math.max(...s) <= 126) ? s.sort((x, y) => x - y) : null;
      });
      return vals('gcm', [a.join(',')], [w, t.pick(['lad', 'exp'])]);
    }],
    [10, () => vals('tile', pair(t, 96, [4, 6, 8, 9, 12, 15, 16, 18]), ['cut'])],
    [9, () => {
      const [a, c] = until(() => { const q = pair(t, 30, [2, 3, 4, 5, 6]); return lcmAll(q) <= 90 ? q : null; });
      return vals('tile', [a, c], ['join']);
    }],
    [11, () => {
      const [a, c] = until(() => { const q = pair(t, 30, [2, 3, 4, 5, 6]); return lcmAll(q) <= 120 && Math.min(...q) >= 6 ? q : null; });
      return vals('bus', [a, c, t.ri(6, 11), t.pick([0, 0, 0, 10, 15, 20, 30, 40, 45, 50])]);
    }],
    [10, () => vals('share', [...pair(t, 72, [6, 8, 9, 12]), 0, 0], ['over', 'over'])],
  ]);

/* ---- レベル4 ---- */

const sqN = (t: Tools, k: 2 | 3): number =>
  until(() => {
    const ps = t.sample([2, 3, 5, 7], t.pick([2, 2, 3])).sort((a, b) => a - b);
    const f: Fac = ps.map((p) => [p, p <= 3 ? t.ri(1, 4) : t.ri(1, 2)] as const);
    const n = val(f);
    const up = product(f.map(([p, e]) => p ** Math.ceil(e / k)));
    return n >= 24 && n <= (k === 2 ? 1000 : 600) && up <= (k === 2 ? 100 : 30) && f.some(([, e]) => e % k) && flat(f).length <= 7 ? n : null;
  });
const lv4 = (t: Tools): Vals =>
  mix(t, [
    [20, () => vals('sq', [sqN(t, 2)], ['x', 'p2'])],
    [14, () => vals('sq', [sqN(t, 2)], ['d', 'p2'])],
    /* 何の2乗か（ときどき、2乗にならない数） */
    [9, () => (t.chance(0.2) ? vals('rt', [t.pick([216, 1000, 125, 343, 1728, 512, 2744, 3375])], ['p3']) : t.chance(0.2) ? vals('rt', [t.pick([240, 180, 360, 300, 392, 432, 500, 648])], ['p2']) : vals('rt', [until(() => { const r = t.ri(12, 45); return smooth(r, 7) ? r * r : null; })], ['p2']))],
    [7, () => {
      const w = t.pick(['cut', 'join'] as const);
      const d = until(() => {
        const g = w === 'cut' ? t.pick([4, 5, 6, 8, 9, 10, 12]) : t.pick([1, 2, 3, 5]);
        const s = t.sample([1, 2, 3, 4, 5, 6], 3).map((x) => x * g);
        return w === 'cut' ? (gcdAll(s) === g ? s : null) : Math.min(...s) >= 3 && Math.max(...s) <= 20 && lcmAll(s) <= 60 ? s : null;
      });
      return vals('box', d, [w]);
    }],
    [5, () => vals('sq', [sqN(t, 3)], [t.pick(['x', 'x', 'd']), 'p3'])],
    [12, () => {
      /* あまり・たりない がまじる、分ける問題 */
      const [a, c] = pair(t, 96, [8, 9, 12, 14, 15, 16]),
        g = gcdAll([a, c]);
      const r = t.ri(1, Math.min(5, g - 1)),
        s = t.ri(1, Math.min(5, g - 1)),
        o = t.pick(['over', 'over', 'short'] as const);
      return vals('share', [a + r, o === 'over' ? c + s : c - s, r, s], ['over', o]);
    }],
    [10, () => {
      const [a, c] = pair(t, 200, [4, 6, 8, 9, 10, 12, 14, 15]),
        g = gcdAll([a, c]);
      return vals('gl', [g, lcmAll([a, c]), a]);
    }],
    [7, () => {
      const g = t.pick([2, 3, 4, 5, 6, 7, 8, 9, 12, 15]),
        k = t.pick([6, 10, 12, 14, 15, 18, 20, 24, 28]);
      return vals('gl2', [g, g * k]);
    }],
    [9, () => {
      const [a, c] = pair(t, 160, [12, 14, 15, 16, 18, 20, 24]),
        g = gcdAll([a, c]);
      const w = t.pick(['max', 'all'] as const),
        m = Math.min(6, g - 1);
      return vals('rem', [a + t.ri(1, m), 0, c, 0].map((x, i, z) => (i === 1 ? z[0] - a : x)).map((x, i) => (i === 2 ? c + 2 : i === 3 ? 2 : x)), [w]);
    }],
    [9, () => {
      const [a, c] = until(() => { const q = pair(t, 30, [2, 3, 4, 6]); return lcmAll(q) <= 90 && Math.min(...q) >= 4 ? q : null; });
      return vals('lrem', [a, c, t.ri(1, Math.min(a, c, 8) - 1), t.pick([50, 100, 100, 200])]);
    }],
    [8, () => {
      const [n, p] = t.pick([[10, 2], [12, 2], [15, 2], [16, 2], [20, 2], [24, 2], [18, 3], [20, 3], [27, 3], [30, 3], [25, 5], [30, 5], [40, 5], [50, 5], [100, 5], [50, 7]] as const);
      return vals('fact', [n, p]);
    }],
    [8, () => t.pick([vals('cyc', [13, 17], ['y']), vals('cyc', [4, 6], ['d']), vals('cyc', [6, 8], ['d']), vals('cyc', [10, 14], ['d']), vals('cyc', [12, 15], ['m']), vals('cyc', [40, 60], ['s']), vals('cyc', [45, 60], ['s']), vals('cyc', [7, 5], ['y']), vals('cyc', [13, 12], ['y'])])],
    [6, () => vals('divs', [divN(t, 400, 2000, [12, 15, 16, 18, 20, 21, 24, 28, 30])], ['cnt'])],
  ]);

export const make = (lv: number, t: Tools): Vals => [lv1, lv2, lv3, lv4][lv - 1](t);
