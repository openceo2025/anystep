/* 出題（レベルごと）。きれいな答えになる数を先に決めて、問題のほうを作る。
 *
 * レベル1：相似比と長さ・拡大図　レベル2：相似条件・図の中の相似（やさしい形）
 * レベル3：証明して長さへ　レベル4：影・縮図・折り返し・場合分け */
import { UserError } from '../../core/step.ts';
import { until, type Tools } from '../../kit/rng.ts';
import { vals, type Vals } from '../../kit/vals.ts';
import type { Part } from './job.ts';
import { roomy } from './rat.ts';

type Mk = (t: Tools) => Vals;
/** 0.5 きざみなどの数を、打つ形に（1.5 → '1.5'） */
const n = (x: number): string => String(Math.round(x * 100) / 100);
const V = (k: string, f: (number | string)[], o: string[] = []): Vals => vals(k, f.map((x) => (typeof x === 'number' ? n(x) : x)), o);

/** 相似比（小さいほうが先） */
const RATIO: [number, number][] = [[2, 3], [1, 2], [3, 4], [3, 5], [2, 5], [4, 5], [1, 3], [2, 3], [3, 4]];
const ratio = (t: Tools): [number, number] => t.pick(RATIO);
/** どちらが先でもよいとき */
const ratio2 = (t: Tools): [number, number] => {
  const [a, b] = ratio(t);
  return t.chance(0.5) ? [a, b] : [b, a];
};
/** m:n に合う長さの組（15 くらいまで） */
const span = (t: Tools, m: number, k: number, max: number = 15, min: number = 2): [number, number] => {
  const g = until(() => {
    const x = t.ri(1, 6);
    return Math.max(m, k) * x <= max && Math.min(m, k) * x >= min && x;
  });
  return [m * g, k * g];
};

/* ---- レベル1 ---- */
const name: Mk = (t) => V('name', [], t.pick([['e', 'f', 'd'], ['f', 'd', 'e'], ['e', 'd', 'f'], ['d', 'f', 'e'], ['f', 'e', 'd']]));
const rat: Mk = (t) => {
  const [m, k] = ratio2(t),
    [ab, de] = span(t, m, k),
    [p, q] = span(t, m, k);
  /* 同じ数が2回出ると、どれがどれか見分けにくい。割合が大きいと、三角形が細長くなって、図を数に合わせられない */
  if (p === ab || p / ab < 0.55 || p / ab > 1.85) return rat(t);
  const s = t.pick(['bc', 'ca', 'ef', 'fd']);
  return V('rat', [ab, de, 'bc ca'.includes(s) ? p : q], [s, t.chance(0.7) ? 'pair' : 'side']);
};
const ratq: Mk = (t) => {
  const [m, k] = ratio2(t),
    [ab, ef] = span(t, m, k, 12),
    [p, q] = span(t, m, k, 12);
  if (p === ab || p / ab < 0.5 || p / ab > 1.7) return ratq(t);
  const s = t.pick(['bc', 'cd', 'da', 'fg', 'gh', 'he']);
  return V('ratq', [ab, ef, 'bc cd da'.includes(s) ? p : q, t.ri(13, 22) * 5, t.ri(13, 22) * 5, t.ri(13, 22) * 5], [s]);
};
const alw: Mk = (t) => V('alw', [], [t.pick(['sq', 'rect', 'rect', 'tri', 'rhom', 'iso', 'rit', 'rtri', 'hex', 'para', 'circ', 'circ', 'same'])]);
const grid: Mk = (t) => {
  const v = t.pick(['x2', 'x2', 'x3', 'h2', 'h2', 'h3']),
    d = v[0] === 'h' ? Number(v[1]) : 1;
  const [b, c, u] = v === 'x3' ? [t.ri(2, 3), t.ri(1, 3), t.ri(1, 2)] : v === 'x2' ? [t.ri(2, 4), t.ri(1, 4), t.ri(1, 3)] : [t.ri(2, d === 2 ? 4 : 3) * d, t.ri(1, 3) * d, t.ri(1, d === 2 ? 3 : 2) * d];
  return V('grid', [b, c, u], [v]);
};
const cen: Mk = (t) => {
  const k = t.pick(['2', '2', '3', '[1/2]', '[1/2]', '1.5', '[1/3]']);
  const d = k === '[1/2]' ? 2 : k === '[1/3]' ? 3 : k === '1.5' ? 2 : 1;
  const [a, b, c] = until(() => {
    const x = [t.ri(2, 6) * d, t.ri(2, 6) * d, t.ri(2, 5) * d];
    return x[0] < x[1] + x[2] && x[1] < x[0] + x[2] && x[2] < x[0] + x[1] && Math.max(...x) <= 15 && x[0] !== x[1] && x;
  });
  return V('cen', [k, a, b, c], [t.chance(0.72) ? 'same' : 'opp']);
};
const cfind: Mk = (t) => {
  const [m, k] = ratio(t),
    opp = t.chance(0.35),
    [s, u] = span(t, m, k, 12),
    h = t.ri(2, 4);
  return V('cfind', [s, u, (opp ? m + k : k - m) * h], [opp ? 'opp' : 'same']);
};
const sca: Mk = (t) => {
  const N = t.pick([100, 200, 500, 1000, 2000, 5000, 25000]);
  if (t.chance(0.5)) return V('sca', [N, t.pick([2, 3, 4, 5, 6, 8, 2.5, 3.5])], ['map']);
  return V('sca', [N, (t.pick([2, 3, 4, 5, 6, 8, 2.5, 3.5]) * N) / 100], ['real']);
};

/* ---- レベル2 ---- */
const PERM = [[0, 1, 2], [1, 2, 0], [2, 0, 1], [0, 2, 1], [2, 1, 0], [1, 0, 2]];
/** 頂点 u と v の間の辺の番号 */
const sideAt = (u: number, v: number): number => ((u + 1) % 3 === v ? u : v);
const TRIP: number[][] = [[4, 5, 6], [2, 3, 4], [3, 4, 6], [5, 6, 8], [4, 6, 7], [3, 5, 6], [4, 5, 7]];
const cond: Mk = (t) => {
  const p = t.pick(PERM),
    way = t.pick(['aa', 'aa', 'rar', 'rar', 'rrr', 'rrr', 'ssa', 'no', 'no']);
  const put = (x: [string, number][], y: [string, number][]): Vals => {
    const s = (a: [string, number][]): [string, number][] => (t.chance(0.5) ? a : t.shuffle(a));
    const [X, Y] = [s(x), s(y)];
    const fill = (a: [string, number][]): [string, number | string][] => (a.length === 2 ? [...a, ['x0', '']] : a);
    const all = [...fill(X), ...fill(Y)];
    return V('cond', all.map((e) => e[1]), all.map((e) => e[0]));
  };
  if (way === 'aa' || (way === 'no' && t.chance(0.4))) {
    const A = until(() => {
      const a = [t.ri(7, 18) * 5, t.ri(7, 18) * 5];
      const c = 180 - a[0] - a[1];
      return c >= 30 && new Set([...a, c]).size === 3 && [...a, c];
    });
    const q: number[] = [];
    p.forEach((j, i) => (q[j] = A[i]));
    if (way === 'no') {
      const i = t.ri(0, 2);
      q[i] += 10;
      q[(i + 1) % 3] -= 5;
      q[(i + 2) % 3] -= 5;
    }
    const i = t.ri(0, 2),
      j = t.ri(0, 2);
    return put([[`a${i}`, A[i]], [`a${(i + 1) % 3}`, A[(i + 1) % 3]]], [[`a${j}`, q[j]], [`a${(j + 1) % 3}`, q[(j + 1) % 3]]]);
  }
  const [m, k] = until(() => {
    const r = ratio2(t);
    return r[0] + r[1] > 3 && r;
  });
  const S = t.shuffle(t.pick(TRIP));
  if (way === 'rrr' || (way === 'no' && t.chance(0.5))) {
    const x = S.map((s) => s * (m > 3 || k > 3 ? 1 : 1) * m),
      y: number[] = [];
    p.forEach((_, i) => (y[sideAt(p[i], p[(i + 1) % 3])] = S[i] * k));
    if (way === 'no') y[t.ri(0, 2)] += t.pick([1, 2]);
    return put(x.map((v, i) => [`s${i}`, v]), y.map((v, i) => [`s${i}`, v]));
  }
  /* 2辺とその間の角（ssa なら、間でない角） */
  const v = t.ri(0, 2),
    a = t.ri(7, 16) * 5,
    [s1, s2] = until(() => {
      const z = [t.ri(2, 5), t.ri(2, 5)];
      return z[0] !== z[1] && z;
    });
  const h = (v + 2) % 3,
    sb = (i: number): number => sideAt(p[i], p[(i + 1) % 3]);
  if (way === 'ssa') {
    /* 角は、短いほうの辺の向かい（同じ材料から、形のちがう三角形が2つできる） */
    const [big, small] = s1 > s2 ? [v, h] : [h, v];
    const at = [0, 1, 2].find((q) => sideAt((q + 1) % 3, (q + 2) % 3) === small)!;
    const L: Record<number, number> = { [v]: s1, [h]: s2 };
    const w = [55, 50, 45, 40, 35, 30, 25].find((q) => L[small] > L[big] * Math.sin((q * Math.PI) / 180) * 1.06) ?? 20;
    return put([[`s${big}`, L[big] * m], [`s${small}`, L[small] * m], [`a${at}`, w]], [[`s${sb(big)}`, L[big] * k], [`s${sb(small)}`, L[small] * k], [`a${p[at]}`, w]]);
  }
  const off = way === 'no' ? 1 : 0;
  return put([[`s${v}`, s1 * m], [`s${h}`, s2 * m], [`a${v}`, a]], [[`s${sb(v)}`, s1 * k + off], [`s${sb(h)}`, s2 * k], [`a${p[v]}`, a]]);
};
const more: Mk = (t) => V('more', [], t.pick([['a', 'b'], ['b', 'c'], ['a', 'ca'], ['b', 'ab'], ['bc', 'c'], ['a', 'ab'], ['bc', 'b'], ['c', 'ca'], ['b', 'ca'], ['ab', 'c'], ['ab', 'bc'], ['ca', 'ab']]));
const sel: Mk = (t) => {
  const [a, b] = t.sample(TRIP, 2),
    [m, k] = until(() => {
      const r = [t.ri(1, 4), t.ri(1, 4)];
      return r[0] !== r[1] && r;
    });
  const none = t.chance(0.15);
  const L = t.shuffle([a.map((x) => x * m), (none ? a.map((x) => x + 2) : a.map((x) => x * k)), b.map((x) => x * t.pick([1, 2]))]);
  return V('sel', L.map((s) => t.shuffle(s).join(',')));
};
const para: Mk = (t) => {
  const [m, k] = t.pick([[2, 3], [1, 2], [3, 5], [2, 5], [3, 4]] as [number, number][]),
    [ad, ab] = span(t, m, k),
    [p, q] = span(t, m, k);
  const db = t.chance(0.45),
    s = t.pick(['de', 'bc', 'ae', 'ac']);
  /* 比の数と長さが同じ（3:5=3:x）だと、どれがどれか見分けにくい。割合は、図をかける所まで */
  if (p === m || p / ad < 0.7 || p / ad > ('de bc'.includes(s) ? 1.95 : 1.4)) return para(t);
  return V('para', [ad, db ? ab - ad : ab, 'de ae'.includes(s) ? p : q], [db ? 'db' : 'ab', s]);
};
const hour: Mk = (t) => {
  const [m, k] = ratio2(t),
    [a, d] = span(t, m, k),
    [p, q] = span(t, m, k),
    s = t.pick(['ab', 'cd', 'ob', 'oc']);
  if (p === m || p / a < ('ab cd'.includes(s) ? 0.8 : 0.6) || p / a > ('ab cd'.includes(s) ? 2.1 : 1.7)) return hour(t);
  return V('hour', [a, d, 'ab ob'.includes(s) ? p : q], [s]);
};

/* ---- レベル3 ---- */
const trap: Mk = (t) => {
  const [m, k] = ratio2(t),
    [a, c] = span(t, m, k, 15, 3),
    h = t.ri(1, 4),
    x = t.pick(['a', 'b']);
  /* AC の上なら OA・OC、BD の上なら OD・OB */
  const [s, l] = x === 'a' ? ['oa', 'oc'] : ['od', 'ob'];
  const w = t.pick([0, 1, 2]);
  if (Math.max(m, k) * (h + 1) > Math.max(a, c) * 1.05 || (m + k) * h > a + c || (m + k) * h < (a + c) * 0.45) return V('trap', [a, c, 0], [s, l]); /* 0 は読めないので、作りなおしになる */
  if (w === 0) return V('trap', [a, c, (m + k) * h], [x === 'a' ? 'ac' : 'bd', t.pick([s, l])]);
  const u = (w === 1 ? m : k) * (h + 1);
  if (u === a || u === c) return trap(t);
  return V('trap', [a, c, u], w === 1 ? [s, l] : [l, s]);
};
const pg: Mk = (t) => {
  const [m, k] = t.pick([[2, 3], [1, 2], [3, 5], [3, 4]] as [number, number][]),
    [e, a] = span(t, m, k),
    [p, q] = span(t, m, k, 12),
    s = t.pick(['af', 'ef', 'df', 'bf']);
  if (p === e) return pg(t);
  return V('pg', [a, e, 'af df'.includes(s) ? q : p], [s]);
};
const anti: Mk = (t) => {
  const [m, k] = t.pick([[1, 2], [2, 3], [3, 5], [2, 5]] as [number, number][]),
    [ad, ac] = span(t, m, k),
    [p, q] = span(t, m, k),
    s = t.pick(['ae', 'ab', 'de', 'bc']);
  if (p === ad) return anti(t);
  return V('anti', [ad, ac, 'ae de'.includes(s) ? p : q], [s]);
};
const share: Mk = (t) => {
  const [m, k, g] = t.pick([[2, 3, 1], [2, 3, 2], [3, 4, 1], [1, 2, 2], [1, 2, 3], [4, 5, 1], [3, 5, 1], [2, 3, 3]]);
  const [ad, ab, ac] = [m * m * g, m * k * g, k * k * g];
  const w = t.pick(['1', '2', '3', '4']);
  return w === '1' ? V('share', [ad, ab], ['ab', 'ac']) : w === '2' ? V('share', [ad, ab], ['ab', 'dc']) : w === '3' ? V('share', [ad, ac - ad], ['dc', 'ab']) : V('share', [ad, ac], ['ac', 'ab']);
};
const rar: Mk = (t) => {
  const [m, k] = t.pick([[1, 2], [2, 3], [1, 3], [2, 5]] as [number, number][]),
    [g, h, l] = [t.ri(2, 5), t.ri(2, 5), t.ri(2, 5)];
  /* △ADE∽△ACB：AD:AC＝AE:AB＝m:k。D や E が、辺のちょうどまん中だと、長さの数と名前が重なるので、さける */
  const mid = [(m * g) / (k * h), (m * h) / (k * g)].some((x) => Math.abs(x - 0.5) < 0.07);
  if (mid || g === h || l === g || l === h) return rar(t); /* 二等辺三角形にしない（どの辺がどれか、見分けにくい） */
  return V('rar', [k * h, k * g, m * g, m * h, k * l]);
};
const TRI345: number[][] = [[3, 4, 5], [4, 3, 5], [6, 8, 10], [8, 6, 10], [9, 12, 15], [12, 9, 15], [15, 20, 25], [20, 15, 25], [5, 12, 13]];
const alt: Mk = (t) => {
  const [a, c, h] = t.pick(TRI345);
  return V('alt', [a, h, c], [t.pick(['ad', 'ad', 'bd', 'cd'])]);
};
const sq: Mk = (t) => {
  const [m, k] = ratio2(t),
    [ab, ec] = span(t, m, k, 12, 3),
    [be] = span(t, m, k, 12);
  if (be === ab) return sq(t);
  return V('sq', [ab, be, ec]);
};
const eq60: Mk = (t) => V('eq60', t.pick([[9, 3], [10, 4], [12, 6], [8, 2], [12, 3], [12, 4], [10, 5], [15, 5], [15, 3], [6, 2], [9, 6], [8, 6], [12, 9]]));
/** 1つの図で、示すこと2通り */
const PF3: [string, string][] = [['alt', 'sim'], ['altc', 'sim'], ['alt2', 'sim'], ['perp2', 'sim'], ['perp2', 'ratio'], ['anti', 'sim'], ['anti', 'ratio'], ['share', 'ratio'], ['eq60', 'sim'], ['eq60', 'ratio'], ['trap', 'ratio'], ['pg', 'ratio'], ['hour', 'ratio'], ['para', 'sim'], ['sq', 'sim'], ['rar', 'sim']];
const pf3: Mk = (t) => V('pf', [], t.pick(PF3));

/* ---- レベル4 ---- */
const shad: Mk = (t) => {
  const a = t.pick([1, 1.5, 2, 1.2]),
    s = t.pick([0.8, 1.2, 1.5, 1.6, 2, 2.4, 2.5]);
  return V('shad', [a, s, s * t.ri(4, 9)], [t.pick(['tree', 'bld', 'pole'])]);
};
const wall: Mk = (t) => {
  const a = t.pick([1, 1.5, 2]),
    s = t.pick([1.2, 1.5, 1.6, 2, 2.5]);
  return V('wall', [a, s, s * t.ri(3, 6), t.pick([1, 1.5, 2, 2.5])]);
};
const lamp: Mk = (t) => {
  const s = t.pick([1.5, 2, 2.5, 3]);
  return V('lamp', [t.pick([1.5, 1.6, 1.8, 1.4]), s * t.pick([1, 1.5, 2, 3]), s]);
};
const river: Mk = (t) => {
  const [m, k] = t.pick([[1, 2], [1, 3], [2, 3], [2, 5]] as [number, number][]),
    g = t.ri(4, 8),
    h = t.pick([5, 6, 7.5, 8, 9]);
  return V('river', [k * g, m * g, m * h]);
};
const map: Mk = (t) => V('map', [t.pick([10, 12, 15, 20, 25, 30]), t.pick([25, 30, 35, 40, 45, 50]), t.pick([1.4, 1.5, 1.6]), t.pick([200, 500])]);
const pond: Mk = (t) => V('pond', [t.pick([25, 30, 36, 40, 45, 50]), t.pick([28, 30, 35, 40, 48, 54]), t.pick([50, 60, 70, 80, 90, 100]), t.pick([500, 1000])]);
const fold: Mk = (t) => V('fold', t.pick([[8, 6, 10], [12, 9, 15], [4, 3, 5], [12, 5, 13], [16, 12, 20], [15, 8, 17], [6, 8, 10]]), [t.pick(['ce', 'ef'])]);
const tri60: Mk = (t) => V('tri60', t.pick([[8, 3, 7], [16, 6, 14], [16, 10, 14], [15, 7, 13], [8, 5, 7], [24, 9, 21]]), [t.pick(['ce', 'ef'])]);
const multi: Mk = (t) => {
  const [a, w] = t.pick([[[2, 3, 4], 12], [[2, 3, 4], 6], [[3, 4, 6], 12], [[3, 4, 6], 24], [[4, 4, 6], 12], [[3, 5, 6], 30], [[4, 5, 8], 40], [[5, 5, 2], 10], [[3, 4, 5], 60], [[2, 4, 5], 20]] as [number[], number][]);
  return V('multi', [...a, w]);
};
const paper: Mk = (t) => {
  const c = t.pick(['c2', 'c2', 'c3', 'c4', 'sq', 'sq']);
  return V('paper', [t.pick(c === 'sq' ? [1, 2, 4, 10] : [1, 2, 5, 10, 21])], [c]);
};
const alt2: Mk = (t) => {
  const w = t.pick(['ad', 'ab', 'ac']);
  const [a, b] = t.pick(w === 'ad' ? [[4, 9], [2, 8], [9, 4], [3, 12], [9, 16], [3, 6], [2, 6], [4, 5]] : [[4, 5], [5, 4], [3, 9], [9, 7], [7, 9], [2, 6], [3, 5]]);
  return V('alt2', [a, b], [w]);
};
const pf4: Mk = (t) => V('pf', [], t.pick([['alt', 'prod'], ['altc', 'prod'], ['alt2', 'prod'], ['anti', 'prod'], ['share', 'prod'], ['perp2', 'prod'], ['fold', 'sim'], ['tri60', 'sim'], ['tri60', 'ratio']]));

const LV: (readonly (readonly [number, Mk])[])[] = [
  [[1.4, name], [3, rat], [1.8, ratq], [1.2, alw], [1.2, grid], [1.4, cen], [1, cfind], [1, sca]],
  [[3.2, cond], [1.4, more], [1.4, sel], [1.8, para], [1.8, hour]],
  [[2.4, pf3], [1.3, share], [1.3, anti], [1.2, alt], [1.1, trap], [1, eq60], [1, sq], [1, pg], [1, rar]],
  [[1.2, shad], [1, wall], [0.9, lamp], [0.8, river], [1, map], [0.8, pond], [1.2, fold], [0.9, tri60], [0.9, multi], [0.8, paper], [1, alt2], [1.2, pf4]],
];
/** 型を1つえらんで、解ける数になるまで作りなおす */
export function maker(partOf: (k: string) => Part): (lv: number, t: Tools) => Vals {
  return (lv, t) => {
    const L = LV[lv - 1];
    let r = t.rng() * L.reduce((s, [w]) => s + w, 0),
      f = L[L.length - 1][1];
    for (const [w, g] of L)
      if ((r -= w) < 0) {
        f = g;
        break;
      }
    return until(() => {
      const v = f(t);
      try {
        partOf(v.k).read({ ...v, f: [...v.f], o: [...v.o] });
        return v.k !== 'ratq' || roomy(v) ? v : null;
      } catch (e) {
        if (e instanceof UserError) return null; /* 図がつぶれる数・きりのわるい数は、作りなおす */
        throw e;
      }
    });
  };
}
