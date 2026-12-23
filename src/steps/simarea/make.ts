/* 出題（レベルごと）。きれいな答えになる「比の1つ分」を先に決めて、問題の数のほうを作る。
 *
 * レベル1：相似な図形の面積比　レベル2：高さが等しい三角形
 * レベル3：相似な立体の体積比　レベル4：図形の中の面積比（台形・平行四辺形）と、利用 */
import { until, type Tools } from '../../kit/rng.ts';
import { vals, type Vals } from '../../kit/vals.ts';

type Mk = (t: Tools) => Vals;
const V = (k: string, f: (number | string)[], o: string[] = []): Vals => vals(k, f.map((x) => (typeof x === 'number' ? String(Math.round(x * 100) / 100) : x)), o);

/** やさしい相似比（小さいほうが先） */
const EASY: [number, number][] = [[1, 2], [2, 3], [1, 3], [3, 4], [3, 5], [2, 5]];
const either = (t: Tools, r: [number, number]): [number, number] => (t.chance(0.3) ? [r[1], r[0]] : r);
const ratio = (t: Tools, list: readonly [number, number][] = EASY): [number, number] => either(t, t.pick(list));
/** ときどき、簡単にしていない比にする */
const raw = (t: Tools, r: readonly number[], p: number, max: number = 24): number[] => {
  const ks = [2, 3, 4, 5].filter((k) => Math.max(...r) * k <= max);
  const k = ks.length && t.chance(p) ? t.pick(ks) : 1;
  return r.map((x) => x * k);
};

/* ---- レベル1 ---- */
const area: Mk = (t) => {
  const [a, b] = ratio(t),
    shape = t.pick(['tri', 'tri', 'rect', 'pent', 'circ']),
    p = t.chance(0.65),
    N = p ? a * a : b * b,
    M = p ? b * b : a * a;
  const u = until(() => {
    const x = t.ri(2, 9);
    return x * N <= 180 && x * M <= 200 && N * x >= 5 && x;
  });
  return V('area', [...raw(t, [a, b], 0.25, 12), shape === 'circ' ? `${u * N}π` : u * N], [shape, p ? 'p' : 'q']);
};
const side: Mk = (t) => {
  const [a, b] = ratio(t),
    k = until(() => {
      const x = t.ri(2, 6);
      return Math.max(a, b) * x <= 24 && x;
    });
  return V('side', [a * k, b * k], [t.pick(['tri', 'rect', 'pent'])]);
};
const rev: Mk = (t) => {
  const [a, b] = ratio(t),
    shape = t.pick(['tri', 'tri', 'rect', 'circ']),
    k = t.pick(shape === 'circ' ? [1] : [1, 2, 2, 3, 5]);
  const f = (x: number): string | number => (shape === 'circ' ? `${x * x}π`.replace(/^1π$/, 'π') : x * x * k);
  return V('rev', [f(a), f(b)], [shape]);
};
const revlen: Mk = (t) => {
  const [a, b] = ratio(t),
    k = t.pick([2, 3, 5]),
    u = t.ri(2, 5);
  return V('revlen', [a * a * k, b * b * k, a * u]);
};
const CUTS: [number, number][] = [[1, 1], [1, 2], [2, 1], [2, 3], [3, 2], [3, 1], [1, 3]];
/** 長さの比の、あたえ方（AD:DB、AD:AB、DE:BC）。ならべた数だけ、出やすい */
const cutBy = (t: Tools, [a, c]: readonly [number, number], ms: readonly string[]): [number[], string] => {
  const m = t.pick(ms);
  return [raw(t, m === 'db' ? [a, c] : [a, a + c], m === 'db' ? 0.2 : 0.5, 15), m];
};
const cut: Mk = (t) => {
  const [ns, m] = cutBy(t, t.pick(CUTS), ['db', 'db', 'db', 'bc', 'ab']);
  return V('cut', ns, [m]);
};
const cutv = (list: readonly [number, number][], ks: readonly string[], most: number, ms: readonly string[]): Mk => (t) => {
  const [a, c] = t.pick(list),
    n = a + c,
    N: Record<string, number> = { ade: a * a, abc: n * n, dbce: n * n - a * a };
  const [k1, k2] = t.sample(ks, 2);
  const u = until(() => {
    const x = t.ri(2, 9);
    return x * n * n <= most && x;
  });
  const [ns, m] = cutBy(t, [a, c], ms);
  return V('cutv', [...ns, N[k1] * u], [k1, k2, m]);
};

/* ---- レベル2 ---- */
const SPLIT: [number, number][] = [[1, 2], [2, 1], [2, 3], [3, 2], [1, 3], [3, 1], [3, 4], [2, 5], [3, 5], [4, 3]];
const bd: Mk = (t) => {
  const [p, q] = t.pick(SPLIT),
    N: Record<string, number> = { abd: p, adc: q, abc: p + q },
    [k1, k2] = t.pick([['abc', 'abd'], ['abc', 'adc'], ['abd', 'adc'], ['adc', 'abd'], ['abd', 'abc'], ['adc', 'abc']]),
    u = t.ri(3, 9);
  return V('bd', [...raw(t, [p, q], 0.3, 15), N[k1] * u], [k1, k2]);
};
const bc3: Mk = (t) => {
  const r = t.pick([[1, 1, 1], [1, 2, 1], [2, 1, 1], [2, 3, 1], [1, 2, 2], [2, 2, 3], [1, 3, 2], [3, 1, 2]]),
    n = r[0] + r[1] + r[2];
  return V('bc3', [...raw(t, r, 0.2, 9), n * t.ri(3, 9)], [t.pick(['ade', 'ade', 'abd', 'aec', 'abe', 'adc'])]);
};
const bdinv: Mk = (t) => {
  const [p, q] = t.pick(SPLIT),
    [u, w] = [t.ri(3, 8), t.ri(1, 4)];
  return V('bdinv', [p * u, q * u, (p + q) * w]);
};
const base = (hard: boolean): Mk => (t) => {
  const [p, q] = t.pick(SPLIT.slice(0, hard ? 10 : 6)),
    [m, n] = t.pick(SPLIT.slice(0, hard ? 7 : 6)),
    D = (p + q) * (m + n);
  const w = t.chance(0.5) && D * 2 <= 90 ? D * t.pick([1, 2].filter((x) => D * x <= 90 && D * x >= 12)) : '';
  return V('base', [p, q, m, n, w], [t.pick(['abe', 'bde', 'ace', 'dce', ...(hard ? ['bce', 'bce'] : ['bce'])])]);
};
const TWO: [number, number][] = [[1, 1], [1, 2], [2, 1], [2, 3], [3, 1], [3, 2], [1, 3]];
const twoT = (ks: readonly string[]): Mk => (t) =>
  until(() => {
    const [p, q] = t.pick(TWO),
      [m, n] = t.pick(TWO),
      D = (p + q) * (m + n);
    if (p * n === q * m) return null;
    return V('two', [p, q, m, n, t.chance(0.5) && D <= 40 ? D * t.pick([2, 3, 4]) : ''], [t.pick(ks)]);
  });

/* ---- レベル3 ---- */
const RS: [number, number][] = [[1, 2], [2, 3], [1, 3], [3, 4], [2, 5]];
const BODIES = ['cube', 'ball', 'cyl', 'cone', 'pyr'] as const;
const sol: Mk = (t) => {
  const [a, b] = ratio(t, RS),
    k = t.pick([1, 2, 3, 3, 4]);
  return V('sol', [a * k, b * k], [t.pick(BODIES)]);
};
const vol: Mk = (t) => {
  const [a, b] = ratio(t, RS),
    vo = t.chance(0.65),
    k = vo ? 3 : 2,
    p = t.chance(0.6),
    [N, M] = p ? [a ** k, b ** k] : [b ** k, a ** k];
  const u = until(() => {
    const x = t.ri(1, 9);
    return x * Math.max(N, M) <= (vo ? 640 : 400) && x * N >= 3 && x;
  });
  const s = t.pick(BODIES),
    round = s !== 'cube' && s !== 'pyr' && t.chance(0.6);
  return V('vol', [...raw(t, [a, b], 0.2, 12), round ? `${u * N}π` : u * N], [s, p ? 'p' : 'q', vo ? 'vol' : 'surf']);
};
const vrev: Mk = (t) => {
  const [a, b] = ratio(t, RS),
    vo = t.chance(0.7),
    k = vo ? 3 : 2,
    u = t.pick(vo ? [1, 1, 2, 3] : [1, 2, 3, 5]);
  return V('vrev', [a ** k * u, b ** k * u], [t.pick(BODIES), vo ? 'vol' : 'surf']);
};
const vlen: Mk = (t) => {
  const [a, b] = ratio(t, RS),
    vo = t.chance(0.75),
    k = vo ? 3 : 2,
    s = t.pick(['cyl', 'cone', 'pyr']),
    p = s !== 'pyr' && t.chance(0.4) ? 'π' : '';
  /* 高さにくらべて、体積や表面積が小さすぎる（針のように細い）立体や、平たすぎる立体にならない数をえらぶ */
  const [x, u] = until((): [number, number] | null => {
    const h = t.ri(2, 5),
      m = t.ri(1, 24),
      size = (m * (p ? Math.PI : 1)) / h ** k;
    return Math.max(a, b) * h <= 24 && a * h >= 4 && m * Math.max(a, b) ** k <= (vo ? 1000 : 600) && size >= (vo ? 0.12 : 1) && size <= (vo ? 1.2 : 5) ? [m, h] : null;
  });
  return V('vlen', [`${a ** k * x}${p}`, `${b ** k * x}${p}`, a * u], [s, vo ? 'vol' : 'surf']);
};
const simq: Mk = (t) => {
  const [a, b] = ratio(t, RS),
    ok = t.chance(0.5);
  return until(() => {
    const r = t.ri(1, 3),
      h = t.ri(2, 5);
    if (r === h || Math.max(a, b) * h > 20) return null;
    const h2 = ok ? b * h : b * h + t.pick([-2, -1, 1, 2]);
    if (h2 < 2 || Math.max(a * h, h2) > 22) return null;
    return V('simq', [a * r, a * h, b * r, h2], [t.pick(['cyl', 'cone'])]);
  });
};
const KUT: [number, number][] = [[1, 1], [1, 2], [2, 1], [2, 1], [1, 1], [3, 1], [2, 3]];
const TIPS = ['cone', 'cone', 'quad', 'tri'] as const;
const cone: Mk = (t) => {
  const side = t.chance(0.3);
  return V('cone', raw(t, t.pick(KUT), 0.25, 10), [t.pick(side ? ['cone', 'cone', 'quad'] : TIPS), side ? 'side' : 'vol']);
};
const conev: Mk = (t) => {
  const [a, c] = t.pick(KUT.slice(0, 5)),
    n = a + c,
    N: Record<string, number> = { top: a ** 3, all: n ** 3, bot: n ** 3 - a ** 3 };
  const [k1, k2] = t.pick([['all', 'bot'], ['all', 'bot'], ['top', 'bot'], ['all', 'top'], ['top', 'all'], ['bot', 'all'], ['bot', 'top']]),
    u = t.ri(1, n === 2 ? 12 : 6),
    s = t.pick(TIPS);
  return V('conev', [a, c, s === 'cone' && t.chance(0.6) ? `${N[k1] * u}π`.replace(/^1π$/, 'π') : N[k1] * u], [s, k1, k2]);
};
const wat: Mk = (t) => {
  const [d, f] = t.pick([[1, 2], [1, 2], [2, 3], [2, 3], [1, 3], [3, 4]] as [number, number][]),
    k = until(() => {
      const x = t.ri(3, 9);
      return x * f <= 30 && x * f >= 9 && x;
    });
  const un = t.pick(['cm3', 'ml', 'cup', 'min']),
    rest = t.chance(0.75) || un === 'min';
  const u = until(() => {
    const x = un === 'cup' || un === 'min' ? t.ri(1, 4) : t.ri(2, 12) * 5;
    const tot = x * f ** 3;
    return tot <= (un === 'cup' || un === 'min' ? 64 : 1800) && x;
  }, 400);
  return V('wat', [f * k, u * d ** 3, d * k], [un, rest ? 'rest' : 'all']);
};
const watr: Mk = (t) => {
  const [d, f] = t.pick([[1, 2], [2, 3], [1, 3]] as [number, number][]),
    k = t.ri(3, 6),
    u = t.ri(2, f === 2 ? 40 : 15);
  return V('watr', [f * k, u * f ** 3, d * k]);
};
const use: Mk = (t) => {
  const [a, b] = ratio(t, [[1, 2], [2, 3], [1, 3], [3, 4]]),
    s = t.pick(['water', 'mass', 'paint', 'paper', 'paint']),
    k = s === 'water' || s === 'mass' ? 3 : 2;
  const h = until(() => {
    const x = t.pick([4, 5, 6, 10]);
    return Math.max(a, b) * x <= 40 && x;
  });
  const u = until(() => {
    const x = t.pick([1, 2, 3, 4, 5, 10, 20, 30]),
      m = x * Math.max(a, b) ** k;
    return m <= 1500 && x * Math.min(a, b) ** k >= 5 && x;
  });
  return V('use', [a * h, b * h, u * a ** k], [s]);
};
const cup: Mk = (t) => {
  const s = t.pick(['cup', 'cup', 'melt', 'dice']),
    [a, b] = t.pick<[number, number]>(s === 'cup' ? [[1, 2], [2, 3], [1, 3], [3, 4]] : [[1, 2], [1, 3], [1, 4]]),
    k = until(() => {
      const x = t.ri(2, 6);
      return b * x <= 16 && x;
    });
  return V('cup', [a * k, b * k], [s]);
};

/* ---- レベル4 ---- */
const TR: [number, number][] = [[1, 2], [2, 3], [1, 3], [3, 4], [3, 5], [2, 5], [4, 5]];
const trap: Mk = (t) => V('trap', raw(t, either(t, t.pick(TR)), 0.4, 15));
const trapv: Mk = (t) => {
  const [a, b] = t.pick(TR.slice(0, 5)),
    N: Record<string, number> = { oad: a * a, oab: a * b, obc: b * b, ocd: a * b, all: (a + b) ** 2 };
  const [k1, k2] = t.pick([['oad', 'all'], ['oad', 'all'], ['oad', 'oab'], ['obc', 'ocd'], ['oab', 'all'], ['all', 'obc'], ['all', 'oad'], ['obc', 'all'], ['ocd', 'oad']]);
  const u = until(() => {
    const x = t.ri(1, 6);
    return x * N.all <= 260 && x * N[k1] >= 3 && x;
  });
  return V('trapv', [...raw(t, [a, b], 0.3, 12), N[k1] * u], [k1, k2]);
};
const PA: [number, number][] = [[1, 1], [1, 2], [2, 1], [1, 1], [3, 1], [1, 3], [2, 3]];
const para: Mk = (t) => {
  const [p, q] = t.pick(PA),
    s = p + q,
    W = 2 * s * (p + s),
    k = t.pick(['bef', 'bef', 'fecd', 'fecd', 'abf', 'afd', 'abe']);
  const w = t.chance(0.45) ? (k === 'abe' ? 2 * s * t.ri(3, 8) : W <= 84 ? W * t.pick(W <= 24 ? [2, 3, 4] : [1, 2]) : '') : '';
  return V('para', [p, q, w], [k]);
};
const paraf: Mk = (t) => {
  const list: [number, number][] = [[1, 1], [1, 2], [2, 1], [1, 1], [3, 1], [1, 3]];
  const [p, q] = t.pick(list),
    [m, n] = t.pick(list),
    D = 2 * (p + q) * (m + n);
  return V('paraf', [p, q, m, n, t.chance(0.4) ? D * t.pick(D <= 16 ? [2, 3, 4] : [1, 2]) : '']);
};
const strip: Mk = (t) => V('strip', t.pick([[1, 1, 1], [1, 1, 1], [2, 1, 1], [1, 2, 1], [1, 1, 2], [1, 2, 3], [2, 1, 2]]));
const perp: Mk = (t) => {
  const [a, b] = ratio(t, [[1, 2], [2, 3], [3, 4], [3, 5]]);
  return V('perp', raw(t, [a, b], 0.8, 15));
};
const cone3: Mk = (t) => V('cone3', t.pick([[1, 1, 1], [1, 1, 1], [2, 1, 1], [1, 2, 1], [1, 1, 2]]), [t.pick(TIPS)]);
const shop: Mk = (t) => {
  const s = t.pick(['pizza', 'pizza', 'melon', 'jar']);
  return until(() => {
    const [a, b] = t.pick([[2, 3], [3, 4], [1, 2], [4, 5]] as const),
      k = s === 'pizza' ? 2 : 3;
    if (k === 3 && b > 3) return null;
    const c = s === 'pizza' ? t.pick([10, 8, 7]) : s === 'melon' ? t.pick([8, 9, 10]) : t.pick([3, 4, 5]);
    const [x, y] = [a * c, b * c];
    if (s === 'pizza' ? x < 15 || y > 40 : s === 'melon' ? x < 10 || y > 32 : y > 18) return null;
    const one = t.ri(4, 60) * 10,
      p = one * a ** k,
      fair = one * b ** k;
    const [lo, hi, top] = s === 'pizza' ? [800, 2400, 4200] : s === 'melon' ? [600, 2000, 5200] : [160, 600, 2000];
    if (p < lo || p > hi || fair > top) return null;
    const q = Math.round((fair * t.pick([0.7, 0.8, 0.85, 1.15, 1.2])) / 10) * 10;
    if (q <= p || q === fair) return null;
    return V('shop', [x, p, y, q], [s]);
  }, 4000);
};
const map: Mk = (t) => V('map', [t.pick([500, 1000, 2000, 5000, 10000, 25000, 50000]), t.pick([2, 3, 4, 6, 8, '2.5', '1.5'])]);
const box: Mk = (t) => V('box', t.pick([[12, 6, 4], [12, 4, 6], [20, 10, 5], [24, 12, 8], [18, 9, 6], [24, 8, 6], [30, 15, 10], [12, 12, 4], [24, 24, 8]]));
const frac: Mk = (t) => V('frac', [t.pick([2, 3, 3, 4])]);

/** 型と、出る割合 */
const LEVELS: [Mk, number][][] = [
  [[area, 5], [side, 4], [rev, 4], [revlen, 2], [cut, 4], [cutv([[1, 1], [1, 2], [2, 1]], ['ade', 'abc', 'dbce'], 120, ['db', 'db', 'bc']), 3]],
  [[bd, 5], [bc3, 4], [bdinv, 3], [base(false), 4], [twoT(['ade']), 4]],
  [[sol, 4], [vol, 5], [vrev, 3], [vlen, 3], [simq, 2], [cone, 3], [conev, 4], [wat, 4], [watr, 2], [use, 3], [cup, 2]],
  [[trap, 4], [trapv, 4], [para, 5], [paraf, 4], [strip, 3], [perp, 2], [base(true), 2], [twoT(['dbce', 'ade']), 2], [cutv([[2, 1], [3, 2], [2, 3], [3, 1], [1, 3]], ['ade', 'dbce', 'dbce'], 200, ['db', 'bc', 'ab']), 2], [cone3, 2], [shop, 2], [map, 1], [box, 1], [frac, 2]],
];
export function make(lv: number, t: Tools): Vals {
  const ks = LEVELS[lv - 1],
    n = ks.reduce((s, x) => s + x[1], 0);
  let r = t.ri(1, n);
  for (const [f, w] of ks) {
    r -= w;
    if (r <= 0) {
      /* 同じ図形を2回えらんだときは、作り直す */
      return until(() => {
        const v = f(t);
        return !(v.k === 'cutv' && v.o[0] === v.o[1]) && v;
      });
    }
  }
  throw new Error('出題の割合がおかしい');
}
