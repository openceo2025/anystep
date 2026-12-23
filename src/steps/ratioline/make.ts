/* 出題（レベルごと）。きれいな答えになる数を先に決めて、問題のほうを作る。
 *
 * レベル1：三角形と比・平行かどうか　レベル2：3本以上の平行線・台形・作図
 * レベル3：中点連結定理と、その証明　レベル4：角の二等分線・連比・補助線 */
import { UserError } from '../../core/step.ts';
import { until, type Tools } from '../../kit/rng.ts';
import { vals, type Vals } from '../../kit/vals.ts';
import { gcd, type Part } from './base.ts';
import { fill } from './twokind.ts';

type Mk = (t: Tools) => Vals;
type Row = Record<string, number | string>;
/** 0.5 きざみなどの数を、打つ形に（1.5 → '1.5'） */
const n = (x: number | string): string => (typeof x === 'number' ? String(Math.round(x * 100) / 100) : x);
const V = (k: string, f: readonly (number | string)[], o: string[] = []): Vals => vals(k, f.map(n), o);

/** 分かれ方の比 m:n。1:1 は少なめに */
const RATIO: [number, number][] = [[2, 1], [1, 2], [3, 2], [2, 3], [3, 1], [1, 3], [3, 4], [4, 3], [5, 3], [2, 5], [3, 5], [4, 1], [5, 2], [1, 1]];
const ratio = (t: Tools): [number, number] => t.pick(RATIO);
/** 倍率を、ちがうもの2つか3つ（同じ数がならぶと、どれがどれか見分けにくいので） */
const muls = (t: Tools, m: number, max: number = 15): number[] => {
  const hi = Math.max(2, Math.floor(max / m));
  const a = t.shuffle(Array.from({ length: hi }, (_, i) => i + 1));
  while (a.length < 3) a.push(a.length + 1);
  return a;
};

/* ---- レベル1 ---- */
const PY = ['AD', 'DB', 'AB', 'AE', 'EC', 'AC', 'DE', 'BC'];
const pyr: Mk = (t) => {
  const [m, k] = ratio(t),
    [g, h, i] = muls(t, m + k, 20);
  const a: Row = { AD: m * g, DB: k * g, AB: (m + k) * g, AE: m * h, EC: k * h, AC: (m + k) * h, DE: m * i, BC: (m + k) * i };
  const use = t.pick([
    ['AD DB AE', 'EC'],
    ['AD DB EC', 'AE'],
    ['AD DB AC', 'AE'],
    ['AD AB DE', 'BC'],
    ['AD DB BC', 'DE'],
    ['AD DB DE', 'BC'],
    ['AD AB AC BC', 'AE DE'],
    ['AD DB EC DE', 'AE BC'],
    ['AE AC AD BC', 'DB DE'],
  ]);
  return V('pyr', fill(PY, { ...Object.fromEntries(use[0].split(' ').map((x) => [x, a[x]])), ...Object.fromEntries(use[1].split(' ').map((x, j) => [x, 'xy'[j]])) }));
};
const hourLike =
  (k: string, f: string[], sets: [string, string][]): Mk =>
  (t) => {
    const [m, q] = until(() => {
      const r = ratio(t);
      return r[0] !== r[1] && r;
    });
    const [g, h, i] = muls(t, Math.max(m, q), 15);
    const v = [m * g, q * g, (m + q) * g, m * h, q * h, (m + q) * h, m * i, q * i];
    const a = Object.fromEntries(f.map((x, j) => [x, v[j]]));
    const [give, ask] = t.pick(sets);
    return V(k, fill(f, { ...Object.fromEntries(give.split(' ').map((x) => [x, a[x]])), ...Object.fromEntries(ask.split(' ').map((x, j) => [x, 'xy'[j]])) }));
  };
const hour = hourLike('hour', ['OA', 'OD', 'AD', 'OB', 'OC', 'BC', 'AB', 'CD'], [
  ['OA OD OB', 'OC'],
  ['OA OD AB', 'CD'],
  ['OB OC CD', 'AB'],
  ['AB CD OA', 'OD'],
  ['OA OD OC AB', 'OB CD'],
  ['AB CD BC', 'OB'],
]);
const ext = hourLike('ext', ['AD', 'AB', 'BD', 'AE', 'AC', 'CE', 'DE', 'BC'], [
  ['AD AB AC', 'AE'],
  ['AD AB DE', 'BC'],
  ['AE AC BC', 'DE'],
  ['AD AB AC BC', 'AE DE'],
  ['DE BC AB', 'AD'],
]);
/** 平行かどうか。半分くらいは、平行でない（少しだけちがう）数にする */
const inv: Mk = (t) => {
  /* 上の三角形が小さすぎると、比の印が図に入りきらない */
  const [a, b] = ratio(t),
    [m, k] = b > 2 * a ? [b, a] : [a, b],
    [g, h] = muls(t, m + k, 20);
  const ok = t.chance(0.55);
  const AD = m * g,
    DB = k * g,
    AE = m * h,
    EC = ok ? k * h : Math.max(1, k * h + t.pick([-1, 1, 2]));
  const [l, r] = [t.pick(['db', 'db', 'ab']), t.pick(['ec', 'ec', 'ac'])];
  return V('inv', [AD, l === 'db' ? DB : AD + DB, AE, r === 'ec' ? EC : AE + EC], [l, r]);
};
/** 3辺のうち、平行になるものが1本か2本のものを多く */
const inv3: Mk = (t) => {
  const [m, k] = ratio(t),
    [g, h, i] = muls(t, m + k, 20);
  /* D と E を同じ比（B から m:k）にとると DE//AC。F はちがう比にする */
  const [p, q] = t.chance(0.35) ? [k, m] : ratio(t);
  const v = [k * g, m * g, m * h, k * h, p * i, q * i];
  const s = t.ri(0, 2) * 2;
  return V('inv3', [...v.slice(s), ...v.slice(0, s)]);
};
const pf =
  (...w: string[]): Mk =>
  (t) =>
    V('pf', [], [t.pick(w)]);

/* ---- レベル2 ---- */
const TH = ['AB', 'BC', 'AC', 'DE', 'EF', 'DF'];
const three: Mk = (t) => {
  const [m, k] = ratio(t),
    [g, h] = muls(t, m + k, 20);
  const a: Row = { AB: m * g, BC: k * g, AC: (m + k) * g, DE: m * h, EF: k * h, DF: (m + k) * h };
  const [give, ask] = t.pick([
    ['AB BC DE', 'EF'],
    ['AB BC EF', 'DE'],
    ['AB DE EF', 'BC'],
    ['AB AC DF', 'DE'],
    ['AB BC DF', 'DE'],
    ['AC BC DF', 'EF'],
    ['AB DE DF', 'BC'],
  ]);
  return V('three', fill(TH, { ...Object.fromEntries(give.split(' ').map((x) => [x, a[x]])), [ask]: 'x' }), [t.pick(['sep', 'sep', 'x'])]);
};
const four: Mk = (t) => {
  const [a, b, c] = until(() => {
    const r = [t.ri(1, 5), t.ri(1, 5), t.ri(1, 5)];
    return new Set(r).size > 1 && r.reduce((x, y) => gcd(x, y)) === 1 && r;
  });
  const [g, h] = t.sample([1, 2, 3, 4], 2);
  const p = [a, b, c].map((x) => x * g),
    q = [a, b, c].map((x) => x * h);
  /* 1か所は両方の長さが分かる。残りの2か所は、片方ずつ */
  const [i, j] = t.sample([0, 1, 2], 2);
  const f: (number | string)[] = [...p, ...q];
  const [x, y] = [i, j].map((z) => z + (t.chance(0.5) ? 3 : 0)).sort((u, v) => u - v);
  f[x] = 'x';
  f[y] = 'y';
  return V('four', f);
};
const trap: Mk = (t) => {
  const [m, k] = until(() => {
    const r = ratio(t);
    return Math.max(...r) <= 4 && r;
  });
  const s = m + k,
    d = s * t.pick([1, 2, 3]) * t.pick([1, 1, -1]);
  const AD = t.ri(2, 14),
    BC = AD + d,
    g = t.ri(1, 3);
  if (BC < 2 || BC > 24) return trap(t);
  const EF = AD + (d * m) / s;
  /* 対角線で解くと、EG と GF に分けて計算する。どちらも整数になるときだけ、対角線にする */
  const nice = (BC * m) % s === 0;
  const way = nice ? t.pick(['par', 'dia']) : 'par';
  if (nice && t.chance(0.2)) return V('trap', ['x', BC, EF, m * g, k * g], ['dia']);
  return t.chance(0.75) ? V('trap', [AD, BC, 'x', m * g, k * g], [way]) : V('trap', [AD, 'x', EF, m * g, k * g], [way]);
};
const cross: Mk = (t) => {
  const [m, k] = until(() => {
    const r = ratio(t);
    return Math.max(...r) <= 4 && r;
  });
  const g = (m + k) * t.pick([1, 1, 2, 3]);
  const AB = m * g,
    CD = k * g,
    EF = (m * k * g) / (m + k);
  if (AB > 36 || CD > 36) return cross(t);
  return V('cross', t.pick([[AB, CD, 'x'], [AB, CD, 'x'], [AB, 'x', EF], ['x', CD, EF]]));
};
const div: Mk = (t) => V('div', t.pick([[3, 2], [2, 3], [1, 2], [2, 1], [1, 3], [3, 1], [3, 4], [2, 5], [4, 1], [1, 4]]));
const divn: Mk = (t) => V('divn', [t.pick([3, 3, 4, 5, 6])]);
const nest: Mk = (t) => {
  const [m, k] = until(() => {
    const r = ratio(t);
    return r[0] + r[1] <= 5 && r;
  });
  const s = m + k,
    g = t.pick(s * m <= 6 ? [1, 2] : [1]);
  /* AD が (m+k) の倍数だと、AF も整数になる */
  return V('nest', [m * s * g, k * s * g], [t.pick(['af', 'fd'])]);
};

/* ---- レベル3 ---- */
const mid: Mk = (t) => {
  const a = t.ri(5, 20),
    b = t.ri(4, 16),
    w = t.pick(['mid', 'mid', 'para']);
  return t.pick([V('mid', [a, 'x', '', ''], [w]), V('mid', ['x', a / 2 + 1, '', ''], [w]), V('mid', [a, 'x', b, 'y'], [w]), V('mid', ['x', a / 2 + 1, 'y', b / 2], [w])]);
};
const tri3 = (t: Tools, lo: number, hi: number): [number, number, number] =>
  until(() => {
    const r = [t.ri(lo, hi), t.ri(lo, hi), t.ri(lo, hi)] as [number, number, number];
    const m = Math.max(...r);
    return r[0] + r[1] + r[2] > 2.25 * m && new Set(r).size === 3 && r;
  });
const midp: Mk = (t) => V('midp', tri3(t, 5, 16));
const midt: Mk = (t) => {
  const AD = t.ri(3, 10),
    BC = AD + t.ri(1, 6) * (t.chance(0.7) ? 2 : 1);
  if (t.chance(0.5)) return V('midt', t.pick([[AD, BC, 'x'], [AD, BC, 'x'], [AD, 'x', (AD + BC) / 2], ['x', BC, (AD + BC) / 2]]), ['mn']);
  if (BC - AD < 4) return midt(t);
  return V('midt', t.pick([[AD, BC, 'x'], [AD, BC, 'x'], [AD, 'x', (BC - AD) / 2], ['x', BC, (BC - AD) / 2]]), ['pq']);
};
const midq: Mk = (t) => {
  const a = t.ri(6, 16),
    b = t.chance(0.45) ? a : t.ri(6, 16);
  return V('midq', [a, b], [t.pick(['no', 'yes'])]);
};
const third: Mk = (t) => {
  const u = t.pick([1, 1.5, 2, 2.5, 3, 4]),
    U: Record<string, number> = { dp: 1, em: 2, cp: 3, cd: 4 };
  /* EM と CD だけの問題は、定理1回で終わってしまうので出さない（入力はできる） */
  const [a, b] = until(() => {
    const p = t.sample(['em', 'cd', 'dp', 'cp'], 2);
    return !(p.includes('em') && p.includes('cd')) && p;
  });
  return V('third', [U[a] * u], [a, b]);
};
const mida: Mk = (t) => {
  const be = t.ri(10, 25) * 2,
    al = be + t.ri(15, 40) * 2;
  return al > 130 ? mida(t) : V('mida', [al, be]);
};

/* ---- レベル4 ---- */
const bis: Mk = (t) => {
  const [m, k] = until(() => {
    const r = ratio(t);
    return Math.max(...r) <= 5 && r[0] / r[1] < 2.6 && r[1] / r[0] < 2.6 && r[0] !== r[1] && r;
  });
  const g = t.ri(2, 5),
    h = t.ri(1, 5);
  const [AB, AC, BD, DC] = [m * g, k * g, m * h, k * h],
    BC = BD + DC;
  if (AB > 20 || AC > 20 || AB + AC < BC * 1.12 || Math.abs(AB - AC) * 1.12 > BC) return bis(t);
  return V('bis', t.pick([[AB, AC, BD, 'x', ''], [AB, AC, 'x', '', BC], [AB, AC, 'x', '', BC], [AB, AC, '', 'x', BC], [AB, 'x', BD, DC, ''], ['x', AC, BD, DC, ''], [AB, 'x', BD, 'y', BC]]));
};
const inc: Mk = (t) =>
  until(() => {
    const [a, b, c] = tri3(t, 4, 15);
    /* BD がきりのよい数になるものだけ */
    return ((a * b * 2) / (a + c)) % 1 === 0 && V('inc', [a, b, c]);
  });
const small = (t: Tools, max: number): [number, number] =>
  until(() => {
    const r: [number, number] = [t.ri(1, max), t.ri(1, max)];
    return gcd(r[0], r[1]) === 1 && r;
  });
const link: Mk = (t) => {
  const [a, b] = small(t, 7),
    [c, d] = small(t, 7);
  return b === 1 || c === 1 || (b === c && t.chance(0.7)) ? link(t) : V('link', [a, b, c, d]);
};
const line: Mk = (t) => {
  const [a, b] = small(t, 5),
    [c, d] = small(t, 5);
  /* 近すぎると、P と Q が重なって見える */
  const x = c / (c + d) - a / (a + b);
  return x < 0.12 ? line(t) : V('line', [a, b, c, d]);
};
const para1: Mk = (t) => V('para1', small(t, 5), [t.pick(['pd', 'po', 'po'])]);
const para: Mk = (t) => V('para', [...small(t, 3), ...small(t, 3)]);
const aux: Mk = (t) => V('aux', [...small(t, 3), ...small(t, 3)], [t.pick(['af', 'cf'])]);

const LV: (readonly (readonly [number, Mk])[])[] = [
  [[3.4, pyr], [2.4, hour], [1.4, ext], [1.6, inv], [0.9, inv3], [0.5, pf('tri')]],
  [[2.8, three], [1.4, four], [2, trap], [1.6, cross], [0.9, div], [0.8, divn], [1.1, nest]],
  [[2, mid], [1.2, midp], [2, midt], [1.3, midq], [1.4, third], [0.9, mida], [1.6, pf('mid', 'para', 'rhom', 'rect', 'iso')]],
  [[2.4, bis], [1, inc], [1.3, link], [1.2, line], [1.3, para1], [1.3, para], [1.2, aux], [0.6, pf('bis')]],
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
        return v;
      } catch (e) {
        if (e instanceof UserError) return null; /* 三角形ができない数などは、作りなおす */
        throw e;
      }
    });
  };
}
