/* 出題。1つのレベルに、8〜12の型をまぜる。答えと途中の数がきれいで、現実にありそうな数だけを出す。 */
import { Q, qdiv, qmul, qsub, type Rat } from '../../core/rational.ts';
import { until, type Tools } from '../../kit/rng.ts';
import { vals, type Vals } from '../../kit/vals.ts';
import { nMx } from '../../math/num.ts';

type Maker = (t: Tools) => Vals;
/** 重みをつけて、型をえらぶ */
const mix =
  (list: readonly (readonly [number, Maker])[]): Maker =>
  (t) => {
    let r = t.rng() * list.reduce((s, [w]) => s + w, 0);
    for (const [w, f] of list) if ((r -= w) < 0) return f(t);
    return list[0][1](t);
  };
/** 小数のずれをとって、欄に入れる形にする */
const d = (n: number): string => nMx(Q(Math.round(n * 1000), 1000), true);
const int = (x: number): boolean => Math.abs(x - Math.round(x)) < 1e-9;
/** 小数第 k 位までの数か */
const dec = (x: number, k: number): boolean => int(x * 10 ** k);

/* ---- レベル1 ---- */
const weight: Maker = (t) =>
  until(() => {
    const [th, unit, n0, lo, hi] = t.pick([['clip', 0.5, [10, 20, 30, 40], 60, 400], ['nail', 0.2, [10, 20, 25], 60, 300], ['paper', 1, [20, 25, 50], 100, 800], ['bead', 0.1, [20, 40, 50], 100, 600], ['wire', 5, [2, 3, 4, 5], 6, 24]] as const);
    const one = unit * t.ri(3, 9),
      x0 = t.pick(n0),
      y0 = x0 * one,
      x1 = t.ri(lo, hi),
      y1 = x1 * one;
    if (!int(y0) || !int(y1) || x1 < 1.5 * x0 || x1 % 5 && th !== 'wire') return null;
    return t.chance(0.65) ? vals('weight', [x0, d(y0), d(y1)], [th, 'g']) : vals('weight', [x0, d(y0), x1], [th, 'n']);
  });
const rate: Maker = (t) =>
  until(() => {
    const [k, xs, ps] = t.pick([['meat', [100, 150, 200, 250, 300, 350, 400, 500], [1.2, 1.4, 1.5, 1.6, 1.8, 2, 2.2, 2.4]], ['ribbon', [2, 3, 4, 5, 6, 7, 8, 9], [60, 80, 90, 110, 120, 150]], ['gas', [5, 10, 12, 15, 18, 20, 25], [95, 100, 105, 110, 120]], ['rice', [2, 3, 5, 8, 10], [380, 400, 420, 450, 500]]] as const);
    const [x0, x1] = t.sample<number>(xs, 2),
      p = t.pick<number>(ps);
    if (!int(x0 * p) || !int(x1 * p) || x1 % x0 === 0) return null;
    return t.chance(0.6) ? vals('rate', [x0, Math.round(x0 * p), x1], [k, 'x']) : vals('rate', [x0, Math.round(x0 * p), Math.round(x1 * p)], [k, 'y']);
  });
const each: Maker = (t) =>
  until(() => {
    const [k, xs, ps] = t.pick([['car', [5, 6, 8, 10, 12, 15, 20, 25, 30, 40], [12, 14, 15, 16, 18, 20]], ['thick', [50, 100, 200, 300, 400, 500, 800], [0.08, 0.09, 0.1, 0.12]], ['print', [2, 3, 4, 5, 8, 10, 12, 15], [30, 40, 45, 50, 60]], ['paint', [2, 3, 4, 5, 6, 8, 10], [6, 7, 7.5, 8]]] as const);
    const [x0, x1] = t.sample<number>(xs, 2),
      p = t.pick<number>(ps),
      r = (x: number): number => Math.round(x * p * 100) / 100;
    if (!int(r(x0)) || !int(r(x1)) || x1 < x0 || x1 % x0 === 0) return null;
    return t.chance(0.5) ? vals('each', [x0, r(x0), x1], [k, 'x']) : vals('each', [x0, r(x0), r(x1)], [k, 'y']);
  });
const shadow: Maker = (t) =>
  until(() => {
    const h = t.pick([1, 1.2, 1.5, 2]),
      s = t.pick([0.6, 0.8, 1, 1.2, 1.5, 1.6, 1.8, 2.4, 2.5, 3]),
      tree = t.ri(3, 16),
      by = t.chance(0.7);
    const other = by ? (h / s) * tree : (s / h) * tree;
    if (h === s || !dec(h / s, 2) || !dec(other, 1) || (by && (other < 3 || other > 20))) return null;
    return vals('shadow', [d(h), d(s), tree], [by ? 'sh' : 'h']);
  });
const cook: Maker = (t) =>
  until(() => {
    const [k, xs, r, lo, hi] = t.pick([['cake', [100, 150, 200], [0.6, 0.7, 0.75, 0.8], 120, 500], ['rice', [1, 2, 3], [180, 200, 210, 220], 2, 8], ['curry', [2, 4, 5, 6], [50, 60, 75, 80], 3, 20], ['jam', [200, 300, 400, 500], [0.3, 0.4, 0.5, 0.6], 250, 1500]] as const);
    const x0 = t.pick<number>(xs),
      a = t.pick<number>(r),
      x1 = t.ri(lo, hi) * 1;
    if ((k === 'cake' || k === 'jam') && x1 % 10) return null;
    if (x1 === x0 || !int(x0 * a) || !int(x1 * a) || (k !== 'rice' && (x1 * a) % 5)) return null;
    return t.chance(0.6) ? vals('cook', [x0, d(x0 * a), x1], [k, 'x']) : vals('cook', [x0, d(x0 * a), d(x1 * a)], [k, 'y']);
  });
const spring: Maker = (t) =>
  until(() => {
    const x0 = t.pick([10, 20, 25, 30, 40, 50]),
      a = t.pick([0.05, 0.1, 0.12, 0.15, 0.2, 0.25]),
      L = t.pick([100, 120, 150, 200]),
      x1 = t.ri(3, 40) * 5,
      over = t.chance(0.2);
    if (x1 === x0 || L <= x0 || !dec(a * x0, 1) || !dec(a * x1, 1) || (over ? x1 <= L || x1 > 2 * L : x1 > L)) return null;
    return over || t.chance(0.55) ? vals('spring', [x0, d(a * x0), L, x1], ['x']) : vals('spring', [x0, d(a * x0), L, d(a * x1)], ['y']);
  });
const burn: Maker = (t) =>
  until(() => {
    const a = t.pick([2, 2.5, 3, 3.5, 4, 5]),
      x0 = t.pick([4, 5, 6, 8, 10]),
      T = t.ri(20, 45);
    if (!int(a * x0) || !int(a * T) || T <= x0 || a * T > 160) return null;
    return vals('burn', [Math.round(a * T), x0, Math.round(a * x0)], [t.pick(['end', 'rule'])]);
  });
const depth: Maker = (t) =>
  until(() => {
    const a = t.pick([0.5, 0.8, 1, 1.2, 1.5, 2, 2.5, 3]),
      x0 = t.pick([3, 4, 5, 6, 8, 10]),
      T = t.ri(12, 40),
      L = a * T;
    if (!dec(a * x0, 1) || !int(L) || T < 2 * x0 || T % x0 === 0 && t.chance(0.6) || L < 15 || L > 80) return null;
    return vals('depth', [Math.round(L), x0, d(a * x0)], [t.pick(['end', 'rule'])]);
  });
const wait: Maker = (t) =>
  until(() => {
    const x0 = t.pick([10, 12, 15, 16, 20, 24]),
      y0 = t.ri(3, 8),
      x1 = t.ri(5, 24) * 5;
    return x1 > x0 && int((x1 * y0) / x0) && dec(y0 / x0, 3) && vals('wait', [x0, y0, x1]);
  });
const quake: Maker = (t) =>
  until(() => {
    const a = t.pick([6, 6.5, 7, 7.5, 8]),
      [x0, x1] = [t.ri(4, 15), t.ri(4, 25)];
    if (x0 === x1 || !int(a * x0) || !int(a * x1)) return null;
    return t.chance(0.6) ? vals('quake', [x0, a * x0, x1], ['x']) : vals('quake', [x0, a * x0, a * x1], ['y']);
  });
const sheet: Maker = (t) =>
  until(() => {
    const s = t.pick([10, 10, 20, 30]),
      x0 = t.pick([4, 5, 8, 10, 12, 16, 20]),
      x1 = t.ri(3, 40),
      a = (s * s) / x0;
    return x1 !== x0 && x1 % x0 !== 0 && dec(a, 1) && int(a * x1) && a * x1 < 3000 && vals('sheet', [s, x0, x1]);
  });

/* ---- レベル2 ---- */
/** 積が同じ2組 (x0, y0) と (x1, y1) */
const twin = (t: Tools, xs: readonly number[], ys: readonly number[], ok: (x1: number, y1: number, x0: number, y0: number) => boolean = () => true): [number, number, number, number] =>
  until(() => {
    const [x0, x1] = t.sample(xs, 2),
      y0 = t.pick(ys),
      y1 = (x0 * y0) / x1;
    return int(y1) && y1 !== y0 && ok(x1, y1, x0, y0) && ([x0, y0, x1, Math.round(y1)] as [number, number, number, number]);
  });
const R = (a: number, b: number, s = 1): number[] => Array.from({ length: Math.floor((b - a) / s) + 1 }, (_, i) => a + s * i);
const gear: Maker = (t) => {
  const [x0, y0, x1, y1] = twin(t, R(12, 60, 2), R(4, 40), (_, y) => y >= 3 && y <= 60);
  return t.chance(0.6) ? vals('gear', [x0, y0, x1], ['t']) : vals('gear', [x0, y0, y1], ['r']);
};
const tankY: Maker = (t) => {
  const [x0, y0, , y1] = twin(t, R(2, 20), R(6, 45), (_, y) => y >= 4 && y <= 60);
  return vals('tank', [x0, y0, y1], [t.pick(['in', 'out']), 'y']);
};
const tankX: Maker = (t) => {
  const [x0, y0, x1] = twin(t, R(2, 20), R(6, 45), (_, y) => y >= 4 && y <= 60);
  return vals('tank', [x0, y0, x1], [t.pick(['in', 'in', 'out']), 'x']);
};
const speed: Maker = (t) => {
  const car = t.chance(0.4);
  const [x0, y0, x1, y1] = car ? twin(t, R(30, 80, 5), R(2, 6), (_, y) => y >= 1 && y <= 8) : twin(t, [50, 60, 65, 70, 75, 80, 90, 100, 150, 200, 240], R(6, 30), (_, y) => y >= 3 && y <= 40);
  return t.chance(0.6) ? vals('speed', [x0, y0, x1], [car ? 'car' : 'walk', 'x']) : vals('speed', [x0, y0, y1], [car ? 'car' : 'walk', 'y']);
};
const work: Maker = (t) => {
  if (t.chance(0.15))
    return until(() => {
      /* 人数が整数にならないとき（切り上げる） */
      const [x, y, q] = [t.ri(4, 10), t.ri(6, 15), t.ri(4, 14)];
      return (x * y) % q !== 0 && q < y && vals('work', [x, y, q], ['day', 'y']);
    });
  const u = t.pick(['day', 'hour', 'min']);
  const [x0, y0, x1, y1] = twin(t, R(3, 15), u === 'min' ? R(8, 30) : u === 'hour' ? R(2, 9) : R(4, 20), (_, y) => y >= 2);
  return t.chance(0.55) ? vals('work', [x0, y0, x1], [u, 'x']) : vals('work', [x0, y0, y1], [u, 'y']);
};
const bal: Maker = (t) => {
  const [x0, y0, x1, y1] = twin(t, R(10, 80, 5), R(6, 30), (_, y) => y >= 4 && y <= 40);
  return t.chance(0.6) ? vals('bal', [x0, y0, x1], ['x']) : vals('bal', [x0, y0, y1], ['y']);
};
const watt: Maker = (t) =>
  until(() => {
    const [w, q] = t.sample([500, 600, 700, 800, 1000, 1500], 2),
      m = t.chance(0.35),
      s = m ? t.pick([1, 2, 3, 4, 5, 1.5, 2.5]) : t.pick([30, 40, 60, 90, 120, 140, 150, 180]),
      r = (w * s * (m ? 60 : 1)) / q;
    return int(r) && r >= 20 && r <= 400 && vals('watt', [w, d(s), q], [m ? 'm' : 's']);
  });
const sight: Maker = (t) =>
  t.chance(0.5)
    ? vals('sight', ['1.5', 1, t.pick(['3', '5', '7.5', '15', '2.5', '0.75'])], ['x'])
    : until(() => {
        const [x0, y0] = t.pick([[1.5, 1], [3, 0.5], [15, 0.1], [5, 0.3], [7.5, 0.2]] as const),
          y = t.pick([0.1, 0.2, 0.3, 0.5, 0.6, 1.2, 1.5, 2]);
        return y !== y0 && vals('sight', [d(x0), d(y0), d(y)], ['y']);
      });
const abc: Maker = (t) => {
  const s = t.pick(['rect', 'dist', 'cost']),
    f = t.pick(['a', 'b', 'c']);
  const n = f === 'a' ? (s === 'rect' ? t.pick([12, 16, 18, 24, 30, 36, 48, 60]) : s === 'dist' ? t.pick([600, 900, 1200, 1500, 1800, 2400]) : t.pick([600, 900, 1200, 1800, 2400, 3000])) : s === 'rect' ? t.ri(3, 15) : s === 'dist' ? (f === 'b' ? t.pick([50, 60, 65, 70, 75, 80, 90]) : t.ri(5, 25)) : f === 'b' ? t.pick([60, 80, 90, 120, 150, 180]) : t.ri(3, 12);
  return vals('abc', [n], [s, f]);
};

/* ---- レベル3 ---- */
/** 速さ2つと、わりきれる道のり */
const pair = (t: Tools): [number, number, number] =>
  until(() => {
    const [a, b] = t.sample([50, 60, 70, 75, 80, 90, 100, 120, 150, 180, 200], 2),
      L = t.pick([600, 900, 1000, 1200, 1400, 1500, 1600, 1800, 2000, 2100, 2400, 3000]);
    const r = Math.max(a, b) / Math.min(a, b);
    return L % a === 0 && L % b === 0 && r >= 1.15 && r <= 3.2 && L / Math.min(a, b) <= 40 && ([a, b, L] as [number, number, number]);
  });
const walk: Maker = (t) => {
  const [a, b, L] = pair(t),
    [f, s] = [L / Math.max(a, b), L / Math.min(a, b)];
  /* 4回に1回くらいは、1人がもう着いている時間 */
  const q = t.chance(0.28) && s - f >= 2 ? t.ri(Math.floor(f) + 1, Math.ceil(s) - 1) : t.ri(3, Math.max(3, Math.floor(f) - 1));
  return vals('walk', [a, b, L, q]);
};
const gap: Maker = (t) =>
  until(() => {
    const [a, b, L] = pair(t),
      dv = Math.abs(a - b),
      f = L / Math.max(a, b),
      x = t.ri(3, Math.ceil(f * 1.3)),
      g = dv * x;
    if (x > f ? t.chance(0.6) || g >= L : false) return null;
    return vals('gap', [a, b, L, g]);
  });
const arrive: Maker = (t) => vals('arrive', pair(t), [t.pick(['diff', 'diff', 'rest', 'rule'])]);
const read: Maker = (t) =>
  until(() => {
    const [a, b] = t.sample([50, 60, 70, 75, 80, 90, 100, 120, 150], 2),
      [t1, t2] = [t.ri(2, 10), t.ri(2, 10)],
      y1 = a * t1,
      y2 = b * t2;
    if (y1 % 50 || y2 % 50 || Math.max(a, b) / Math.min(a, b) > 3 || (t1 === t2 && y1 === y2)) return null;
    if (t.chance(0.5)) return vals('read', [t1, y1, t2, y2, t.ri(3, 15)], ['v']);
    const m = t.pick([300, 600, 900, 1200, 1500, 1800]);
    return m % a === 0 && m % b === 0 && m / Math.min(a, b) <= 30 && vals('read', [t1, y1, t2, y2, m], ['h']);
  });
const wave: Maker = (t) =>
  until(() => {
    const [p, s] = t.pick([[6, 3], [6, 4], [8, 4], [7.5, 5], [6, 3.6], [7, 3.5]] as const),
      D = t.ri(3, 24) * 10,
      T = D / s - D / p;
    if (!int(D / s) || !int(D / p) || T < 3) return null;
    return t.chance(0.6) ? vals('wave', [d(p), d(s), D], ['d']) : vals('wave', [d(p), d(s), Math.round(T)], ['t']);
  });
const alert: Maker = (t) =>
  until(() => {
    const s = t.pick([3, 3.5, 4, 5]),
      D = t.ri(3, 30) * 5,
      T = D / s,
      q = t.ri(4, 12);
    return dec(T, 1) && T > q + 2 ? vals('alert', [d(s), D, q]) : int(T) && T <= q && T >= 4 && t.chance(0.3) && vals('alert', [d(s), D, q]);
  });

/* ---- レベル4 ---- */
const FR = [Q(1, 2), Q(3, 2), Q(2, 3), Q(1, 3), Q(3, 4), Q(1, 4)];
const coef = (t: Tools, pf: number, m = 4): Rat => (t.chance(pf) ? t.pick(FR) : Q(t.ri(1, m)));
const sgn = (t: Tools, q: Rat, p = 0.3): Rat => (t.chance(p) ? Q(-q.n, q.d) : q);
const ok = (q: Rat, m = 24): boolean => q.d === 1 && Math.abs(q.n) <= m;
const cross: Maker = (t) =>
  until(() => {
    const a = sgn(t, coef(t, 0.4)),
      r = Q(t.ri(1, 6)),
      y = qmul(a, r);
    if (!ok(y, 12) || (r.n === 1 && a.n === a.d)) return null;
    if (t.chance(0.1)) return vals('cross', [a, qmul(Q(-1), qmul(r, y))]);
    return vals('cross', [a, qmul(r, y)]);
  });
const crossa: Maker = (t) =>
  until(() => {
    const p = t.chance(0.5),
      x = sgn(t, Q(t.ri(2, 6)), 0.4),
      a = sgn(t, coef(t, 0.4), 0.3),
      y = qmul(a, x);
    return ok(y, 12) && vals('crossa', [p ? a : qmul(x, y), x], [p ? 'p' : 'h']);
  });
const crossp: Maker = (t) =>
  until(() => {
    const [x, y] = [t.nz(-8, 8), t.nz(-9, 9)];
    return Math.abs(x) !== Math.abs(y) && Math.abs(x) > 1 && Math.abs(x * y) <= 48 && vals('crossp', [x, y]);
  });
const foot: Maker = (t) => vals('foot', [t.ri(3, 24)], [t.pick(['a', 's']), t.pick(['rect', 'tri', 'tri'])]);
const tri: Maker = (t) =>
  until(() => {
    const x = t.ri(1, 6),
      y = t.nz(-8, 8),
      q = t.nz(-8, 8),
      onX = t.chance(0.6),
      both = t.chance(0.4);
    if (x < (onX ? 1 : 3) || Math.abs(y) < 2 || Math.abs(y) > 6 * x || Math.abs(x * y) < 4 || Math.abs(x * y) > 36 || Math.abs(q) < 3 || (y < 0 && t.chance(0.5)) || (onX && q === x && t.chance(0.8))) return null;
    return vals('tri', [x * y, x, q], [onX ? 'x' : 'y', both ? 'abc' : 'oab']);
  });
const two: Maker = (t) =>
  until(() => {
    const a = sgn(t, coef(t, 0.4, 3), 0.2),
      c = sgn(t, coef(t, 0.5, 3), 0.3),
      x = sgn(t, Q(t.ri(2, 6)), 0.25);
    const [y1, y2] = [qmul(a, x), qmul(c, x)];
    return ok(y1, 12) && ok(y2, 12) && Math.abs(y1.n - y2.n) >= 2 && qdiv(a, c).d > 0 && qsub(a, c).n !== 0 && vals('two', [a, c, x]);
  });
const lat: Maker = (t) => {
  const a = t.pick([4, 6, 8, 9, 10, 12, 15, 16, 18, 20, 24, 25, 28, 30, 32, 36, 40, 48, 60]);
  return vals('lat', [t.chance(0.3) ? -a : a], [t.chance(0.75) ? 'all' : 'pos']);
};
const dotM =
  (at: boolean): Maker =>
  (t) =>
    until(() => {
      const [h, w, v] = [t.ri(3, 12), t.ri(5, 16), t.pick([1, 1, 2, 2, 3, 0.5])];
      if (!int(w / v) || !dec((h * v) / 2, 1) || w / v > 24) return null;
      const g = t.chance(0.7) ? 'rect' : 'tri';
      if (!at) return vals('dot', [h, w, d(v)], [g]);
      const x = t.ri(2, Math.ceil((w / v) * 1.15)),
        S = (h * v * x) / 2;
      return int(S) && x !== w / v && vals('dotat', [h, w, d(v), S], [g]);
    });
const shift: Maker = (t) =>
  until(() => {
    const inv = t.chance(0.4),
      p = inv && t.chance(0.6) ? 0 : t.nz(-5, 5),
      q = t.nz(-4, 4),
      x0 = t.ri(-3, 6),
      x1 = t.ri(-4, 7),
      a = t.nz(-5, 5);
    const X = x0 + q,
      X1 = x1 + q;
    if (!X || !X1 || x0 === x1 || Math.abs(X) < 2) return null;
    if (!inv) return Math.abs(a * X + p) <= 25 && vals('shift', [p, q, x0, a * X + p, x1], ['p']);
    const Y = a;
    return (X * Y) % X1 === 0 && X1 !== 1 && vals('shift', [p, q, x0, Y + p, x1], ['h']);
  });
const chain: Maker = (t) =>
  until(() => {
    const [i1, i2] = t.pick([[false, true], [true, false], [true, true], [false, false]] as const);
    const x0 = t.ri(2, 6),
      y2 = t.ri(2, 6),
      a = i1 ? x0 * t.ri(2, 6) : t.ri(2, 5),
      c = i2 ? y2 * t.ri(2, 8) : t.ri(2, 5),
      x1 = t.ri(1, 8);
    const y0 = i1 ? a / x0 : a * x0,
      z2 = i2 ? c / y2 : c * y2,
      y1 = i1 ? a / x1 : a * x1,
      z1 = i2 ? c / y1 : c * y1,
      k = i1 !== i2 ? (i1 ? a * c : c / a) : i1 ? c / a : a * c;
    if (!int(z1) || z1 > 60 || k > 120 || x0 === x1 || y0 === y2 || !(int(k) || (i1 && i2 && dec(k, 1)))) return null;
    return vals('chain', [x0, y0, y2, z2, x1], [i1 ? 'h' : 'p', i2 ? 'h' : 'p']);
  });

const LEVELS: Maker[] = [
  mix([[3, weight], [2, rate], [2.4, each], [2, shadow], [2, cook], [2, spring], [1.6, burn], [1.6, depth], [1.5, wait], [1.5, quake], [1.5, sheet]]),
  mix([[3, gear], [1.2, tankX], [1.2, tankY], [2, speed], [2, work], [2, bal], [1.6, watt], [1.5, sight], [2, abc]]),
  mix([[3, walk], [2, gap], [3, arrive], [2.5, read], [1.6, wave], [1.4, alert]]),
  mix([[1.6, cross], [1.6, crossa], [1.4, crossp], [1.5, foot], [2.2, tri], [1.4, two], [1.4, lat], [2, dotM(false)], [1.4, dotM(true)], [1.5, shift], [1.3, chain]]),
];
export const make = (lv: number, t: Tools): Vals => LEVELS[lv - 1](t);
