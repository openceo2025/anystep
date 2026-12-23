/* 出題。どのレベルも、4〜8つの型をまぜる。答えが、整数か 0.5 きざみの数になるものだけを出す。 */
import { until, type Tools } from '../../kit/rng.ts';
import { vals, type Vals } from '../../kit/vals.ts';

type Mk = (t: Tools) => Vals;
/** 小数の計算の、こまかい誤差をとる */
const r3 = (v: number): number => Math.round(v * 1000) / 1000;
const isInt = (v: number): boolean => Math.abs(v - Math.round(v)) < 1e-9;
const isHalf = (v: number): boolean => isInt(v * 2);
/** 重みをつけて、型を1つえらぶ */
function mix(t: Tools, xs: readonly (readonly [number, Mk])[]): Vals {
  const all = xs.reduce((s, x) => s + x[0], 0);
  let k = t.rng() * all;
  for (const [w, f] of xs) if ((k -= w) < 0) return f(t);
  return xs[0][1](t);
}

/* ---- 1：一次関数とみなす ---- */

interface Line1 {
  place: string;
  b: number;
  a: number;
  /** x のきざみと、いちばん大きい x */
  dx: number;
  max: number;
}
function place(t: Tools, only?: readonly string[]): Line1 {
  const v = t.pick(only ?? ['heat', 'spring', 'candle', 'alt', 'pool', 'fuel']);
  if (v === 'heat') {
    const b = t.ri(10, 30),
      a = t.ri(3, 8);
    return { place: v, b, a, dx: 1, max: Math.floor((96 - b) / a) };
  }
  if (v === 'spring') return { place: v, b: t.ri(8, 20), a: t.pick([0.1, 0.2, 0.3, 0.4, 0.5]), dx: 10, max: 80 };
  if (v === 'candle') {
    const b = t.ri(10, 24),
      a = t.pick([0.2, 0.25, 0.4, 0.5]);
    return { place: v, b, a: -a, dx: a === 0.25 ? 4 : 2, max: Math.floor((b - 1) / a) };
  }
  if (v === 'dam') {
    const a = t.pick([0.25, 0.5, 1]);
    return { place: v, b: t.ri(40, 60), a: -a, dx: 2, max: 40 };
  }
  if (v === 'pool') return { place: v, b: t.ri(1, 10) * 2, a: t.ri(2, 6), dx: 1, max: 20 };
  if (v === 'fuel') return { place: v, b: t.ri(3, 6) * 10, a: -t.pick([0.05, 0.1]), dx: 20, max: 280 };
  return { place: v, b: t.ri(14, 30), a: -6, dx: 1, max: 6 };
}
const yOf = (l: Line1, x: number): number => r3(l.a * x + l.b);
const grid = (t: Tools, l: Line1, lo: number, hi: number): number => t.ri(Math.ceil(lo / l.dx), Math.floor(hi / l.dx)) * l.dx;

const grow =
  (askX: boolean): Mk =>
  (t) => {
    const l = place(t),
      x = grid(t, l, l.dx * (l.place === 'candle' ? 3 : 1) + (l.place === 'heat' ? 2 : 0), l.place === 'alt' ? 5 : l.max);
    return vals('grow', [l.b, r3(Math.abs(l.a)), askX ? yOf(l, x) : x], [l.place, askX ? 'x' : 'y']);
  };
const two =
  (askX: boolean): Mk =>
  (t) =>
    until(() => {
      const l = place(t, ['heat', 'spring', 'candle', 'dam', 'alt', 'pool', 'fuel']);
      const [x0, x1, x] = [grid(t, l, t.chance(0.25) ? 0 : l.dx, l.max * 0.4), grid(t, l, l.dx * 2, l.max * 0.65), grid(t, l, l.dx * 2, l.max)];
      if (x1 - x0 < l.dx * 2 || x <= x1) return null;
      const f = [x0, yOf(l, x0), x1, yOf(l, x1), askX ? yOf(l, x) : x];
      return f.every((v) => isHalf(v)) ? vals('two', f, [l.place, askX ? 'x' : 'y']) : null;
    });
const tab: Mk = (t) =>
  until(() => {
    const l = place(t, ['heat', 'spring', 'candle']);
    const st = l.place === 'heat' ? t.pick([1, 2]) : l.place === 'spring' ? 10 : t.pick([5, 10]);
    const x0 = l.place === 'spring' ? st : 0;
    const xs = [0, 1, 2, 3, 4].map((i) => x0 + i * st);
    const far = xs[4] + st * t.ri(1, 3);
    const top = yOf(l, far);
    if (top < 1 || (l.place === 'heat' && top > 98) || !xs.every((x) => isHalf(yOf(l, x))) || !isHalf(top)) return null;
    /* 実験の値なので、まん中の2つを少しだけずらす */
    const [i, j] = t.sample([1, 2, 3], 2);
    const e = r3(Math.min(Math.abs(l.a) * st * 0.2, l.place === 'heat' ? 1 : 0.2));
    const d = l.place === 'heat' ? Math.max(1, Math.round(e)) : Math.max(0.1, Math.round(e * 10) / 10);
    if (d > Math.abs(l.a) * st * 0.35) return null;
    const ys = xs.map((x, k) => r3(yOf(l, x) + (k === i ? d : k === j ? -d : 0)));
    return vals('tab', [xs.join(','), ys.join(','), far], [l.place, 'y']);
  });

/* ---- 2：料金 ---- */

interface Two2 {
  s: string;
  a0: number;
  a1: number;
  b0: number;
  b1: number;
}
function plans(t: Tools): Two2 {
  const s = t.pick(['call', 'gym', 'print', 'lamp', 'fridge']);
  if (s === 'call') {
    const b = t.ri(2, 6) * 500;
    return { s, a0: Math.max(0, b - t.ri(1, 4) * 500), a1: t.ri(3, 8) * 5, b0: b, b1: t.ri(1, 4) * 5 };
  }
  if (s === 'gym') return { s, a0: 0, a1: t.ri(3, 8) * 100, b0: t.ri(2, 10) * 500, b1: t.ri(1, 5) * 50 };
  if (s === 'print') return { s, a0: t.ri(0, 6) * 500, a1: t.ri(6, 12) * 100, b0: t.ri(7, 16) * 500, b1: t.ri(3, 10) * 100 };
  if (s === 'fridge') {
    /* 値段の差は 2〜6万円、電気代の差は年に数千円。ほんとうにありそうな数にする */
    const a0 = t.ri(6, 12) * 10000;
    return { s, a0, a1: t.ri(9, 14) * 1000, b0: a0 + t.ri(4, 12) * 5000, b1: t.ri(4, 8) * 1000 };
  }
  return { s, a0: t.ri(1, 4) * 100, a1: t.ri(10, 20) * 100, b0: t.ri(10, 24) * 100, b1: t.ri(3, 9) * 100 };
}
const crossP = (p: Two2): number => (p.b0 - p.a0) / (p.a1 - p.b1);
/** 同じになる量が、その場面でほどよい大きさか */
const okX = (p: Two2, x: number): boolean => p.a1 > p.b1 && p.b0 > p.a0 && (p.s === 'call' ? x >= 20 && x <= 200 : p.s === 'lamp' ? x >= 1 && x <= 8 : p.s === 'fridge' ? x >= 3 && x <= 12 : x >= 3 && x <= 20);
const feeQ =
  (how: 'same' | 'from'): Mk =>
  (t) =>
    until(() => {
      const p = plans(t),
        x = crossP(p);
      if (!okX(p, x)) return null;
      const whole = how === 'same' ? isInt(x) : p.s !== 'call' ? isInt(x * 2) || isInt(x * 3) || isInt(x * 4) : isInt(x);
      if (!whole || (how === 'from' && p.s === 'call')) return null;
      return vals('fee', [p.a0, p.a1, p.b0, p.b1], [p.s, how]);
    });
const feeat: Mk = (t) =>
  until(() => {
    const p = plans(t),
      x = crossP(p);
    if (!okX(p, x)) return null;
    const u = p.s === 'call' ? 10 : 1;
    const q = Math.round((x * t.pick([0.4, 0.6, 1.4, 1.8, 2])) / u) * u;
    return q > 0 && Math.abs(q - x) > u * 0.4 ? vals('feeat', [p.a0, p.a1, p.b0, p.b1, q], [p.s]) : null;
  });
const free =
  (askX: boolean): Mk =>
  (t) => {
    const k = t.ri(2, 10),
      b = t.ri(2, 8) * 500,
      a = t.ri(2, 10) * 50,
      x = !askX && t.chance(0.2) ? t.ri(1, k) : k + t.ri(1, 6);
    return vals('free', [k, b, a, askX ? b + a * (x - k) : x], [askX ? 'x' : 'y']);
  };
const cap: Mk = (t) => {
  const k = t.ri(2, 8),
    b = t.ri(2, 6) * 500,
    a = t.ri(2, 10) * 50,
    n = t.ri(2, 8);
  return vals('cap', [k, b, a, b + a * n]);
};

/* ---- 3：速さ ---- */

const walk = (t: Tools): number => t.ri(5, 9) * 10;
const bike = (t: Tools): number => t.ri(15, 28) * 10;
const meet: Mk = (t) =>
  until(() => {
    const va = walk(t),
      vb = t.chance(0.5) ? walk(t) : bike(t),
      late = t.chance(0.45) ? 0 : t.ri(2, 10),
      x = t.ri(6, 24);
    if (x - late < 3) return null;
    const d = va * x + vb * (x - late);
    return d % 100 === 0 && d >= 800 && d <= 6000 && va * late < d ? vals('meet', [d, va, vb, late], ['m']) : null;
  });
/** 時速・km の出会い（ハイキングや自転車） */
const meetKm: Mk = (t) =>
  until(() => {
    const va = t.ri(3, 6),
      vb = t.chance(0.4) ? t.ri(3, 6) : t.ri(10, 18),
      late = t.chance(0.5) ? 0 : t.pick([0.5, 1, 2]),
      x = t.ri(2, 8) / 2,
      d = va * x + vb * (x - late);
    return x - late >= 0.5 && isInt(d) && d >= 6 && d <= 60 ? vals('meet', [d, va, vb, late], ['km']) : null;
  });
const chase: Mk = (t) =>
  until(() => {
    const va = walk(t),
      vb = bike(t),
      late = t.ri(4, 15),
      x = (vb * late) / (vb - va);
    if (!isInt(x) || x > 32) return null;
    const y = va * x;
    if (y > 4000) return null;
    /* ときどき、着くまでに追いつけない道にする */
    const d = t.chance(0.14) ? Math.floor((va * late + (y - va * late) * 0.6) / 100) * 100 : Math.ceil(y / 100) * 100 + t.ri(1, 8) * 100;
    return d > va * late + 50 && d !== y ? vals('chase', [va, late, vb, d], ['m']) : null;
  });
const chaseKm: Mk = (t) =>
  until(() => {
    const va = t.ri(3, 6),
      vb = t.ri(9, 20),
      late = t.pick([0.5, 1, 1.5, 2, 3]),
      x = (vb * late) / (vb - va);
    if (!isHalf(x) || x > 6) return null;
    return vals('chase', [va, late, vb, Math.ceil(va * x) + t.ri(1, 6)], ['km']);
  });
/** 進む → 休む → 進む（か、もどる）。ときどき、休まずに速さを変える */
function trip(t: Tools): { ts: number[]; ds: number[]; v: number[] } {
  return until(() => {
    const v1 = walk(t),
      t1 = t.ri(3, 9) * 2,
      stop = t.chance(0.85) ? t.ri(3, 10) : 0,
      back = t.chance(0.4),
      d1 = v1 * t1;
    const v2 = back ? walk(t) : t.pick([50, 60, 70, 80, 90, 100, 120, 150, 180, 200]),
      t2 = back ? d1 / v2 : t.ri(3, 9) * 2;
    if (!isInt(t2) || t2 < 4 || v1 === v2 || (!stop && back)) return null;
    const ts = stop ? [0, t1, t1 + stop, t1 + stop + t2] : [0, t1, t1 + t2],
      e = back ? 0 : d1 + v2 * t2,
      ds = stop ? [0, d1, d1, e] : [0, d1, e];
    return Math.max(...ds) <= 3000 ? { ts, ds, v: [v1, back ? -v2 : v2] } : null;
  });
}
/** 時速・km の動き：進む → 休む → 進む（か、もどる）。時間は 30 分きざみ */
function tripKm(t: Tools): { ts: number[]; ds: number[]; v: number[] } {
  return until(() => {
    const by = t.chance(0.5),
      sp = (): number => (by ? t.ri(9, 16) : t.ri(2, 6));
    const v1 = sp(),
      t1 = t.ri(2, 6) / 2,
      stop = t.pick([0.5, 1, 1, 1.5]),
      back = t.chance(0.45),
      v2 = sp(),
      d1 = v1 * t1,
      t2 = back ? d1 / v2 : t.ri(2, 6) / 2;
    if (v1 === v2 || !isInt(d1) || !isHalf(t2) || t2 < 1 || t2 > 4 || !isInt(v2 * t2)) return null;
    return { ts: [0, t1, t1 + stop, t1 + stop + t2], ds: [0, d1, d1, back ? 0 : d1 + v2 * t2], v: [v1, back ? -v2 : v2] };
  });
}
const read: Mk = (t) => {
  const km = t.chance(0.35);
  const p = km
    ? tripKm(t)
    : until(() => {
        const q = trip(t);
        return q.ts.length === 4 ? q : null;
      });
  return vals('read', [p.ts.join(','), p.ds.join(',')], [t.pick(['stop', 'last', 'fast', 'first', 'last']), km ? 'km' : 'm']);
};
const rest: Mk = (t) =>
  until(() => {
    const km = t.chance(0.3),
      p = km ? tripKm(t) : trip(t),
      n = p.ts.length,
      u = km ? 'km' : 'm',
      st = km ? 0.5 : 1,
      x = t.ri(p.ts[n - 2] / st + 1, p.ts[n - 1] / st - 1) * st,
      y = p.ds[n - 2] + p.v[1] * (x - p.ts[n - 2]);
    if (t.chance(0.45)) return vals('rest', [p.ts.join(','), p.ds.join(','), x], ['at', u]);
    /* 行きの時刻も、きれいな数になるときだけ */
    return p.v[1] > 0 || isHalf(y / p.v[0]) ? vals('rest', [p.ts.join(','), p.ds.join(','), y], ['when', u]) : null;
  });
const bus: Mk = (t) =>
  until(() => {
    const T = t.ri(3, 8),
      s = t.ri(2, 8),
      d = t.ri(10, 36) * 100,
      v = t.ri(5, 10) * 10,
      w = d / T,
      over = t.chance(0.4),
      t0 = over ? 2 * (T + s) : T + s;
    /* もどるバス：vx = d − w(x − t0)。次のバス：vx = w(x − t0) */
    const x = over ? (w * t0) / (w - v) : (d + w * t0) / (w + v);
    if (!isInt(w) || w < 200 || !isHalf(x) || x <= t0 || x >= t0 + T || v * x > d) return null;
    return vals('bus', [d, T, s, v], [over ? 'over' : 'back']);
  });
const gap: Mk = (t) =>
  until(() => {
    const va = walk(t),
      vb = bike(t),
      late = t.ri(4, 12),
      top = va * late,
      end = (vb * late) / (vb - va);
    if (!isHalf(end)) return null;
    const x = late + t.ri(1, Math.max(1, Math.ceil(end - late) - 1));
    if (x >= end) return null;
    const y = top - (vb - va) * (x - late);
    if (t.chance(0.5)) return vals('gap', [va, late, vb, x], ['at']);
    return isHalf(y / va) ? vals('gap', [va, late, vb, y], ['when']) : null;
  });

/* ---- 4：とちゅうで変わる ---- */

const tank: Mk = (t) =>
  until(() => {
    const y0 = t.chance(0.5) ? 0 : t.ri(1, 6) * 5,
      r1 = t.ri(2, 6),
      a = t.ri(3, 9),
      r2 = t.ri(2, 6),
      x = a + t.ri(2, 8);
    const y = y0 + r1 * a + (r1 + r2) * (x - a);
    return y <= 120 ? (t.chance(0.5) ? vals('tank', [y0, r1, a, r2, x], ['at']) : vals('tank', [y0, r1, a, r2, y], ['when'])) : null;
  });
const empty: Mk = (t) =>
  until(() => {
    const r1 = t.ri(2, 8),
      r2 = t.ri(2, 9),
      a = t.ri(4, 10),
      z = t.ri(3, 12);
    const y0 = r1 * a + r2 * z;
    return r1 !== r2 && y0 >= 40 && y0 <= 150 ? vals('empty', [y0, r1, a, r2]) : null;
  });
const wall: Mk = (t) =>
  until(() => {
    const s1 = t.ri(2, 8) * 50,
      s2 = t.ri(2, 8) * 50,
      h = t.ri(8, 20),
      r = t.ri(3, 12) * 100;
    const t1 = (s1 * h) / r,
      t2 = ((s1 + s2) * h) / r;
    if (!isHalf(t1) || !isHalf(t2) || t1 < 2 || t2 > 30 || t2 - t1 < 2 || !isInt((r / s1) * 10) || !isInt((r / (s1 + s2)) * 10)) return null;
    const x = t.chance(0.15) ? t.ri(Math.ceil(t1), Math.floor(t2)) : Math.floor(t2) + t.ri(1, 6);
    const y = (r * x) / (s1 + s2);
    if (x > t1 && x < t2) return vals('wall', [s1, s2, h, r, x], ['at']);
    if (x <= t2 || !isInt(y * 10)) return null;
    return t.chance(0.5) ? vals('wall', [s1, s2, h, r, x], ['at']) : vals('wall', [s1, s2, h, r, r3(y)], ['when']);
  });
const dan: Mk = (t) =>
  until(() => {
    /* ときどき、上のほうがせまい水そうも出す */
    const s1 = t.ri(2, 8) * 50,
      s2 = t.chance(0.8) ? s1 + t.ri(1, 8) * 50 : t.ri(2, 8) * 50,
      h = t.ri(6, 20),
      r = t.ri(3, 12) * 100;
    const t1 = (s1 * h) / r,
      a2 = r / s2;
    if (s1 === s2 || !isInt(t1) || t1 < 2 || t1 > 20 || !isInt((r / s1) * 10) || !isInt(a2 * 10) || !isHalf(h - a2 * t1)) return null;
    const x = t1 + t.ri(2, 8),
      y = h + a2 * (x - t1);
    if (!isHalf(y) || x > t1 * 4) return null;
    return t.chance(0.5) ? vals('dan', [s1, h, s2, r, x], ['at']) : vals('dan', [s1, h, s2, r, r3(y)], ['when']);
  });
/** 変域ごとの式だけを答える問題。傾きも切片も整数か 0.5 きざみ */
const dotx: Mk = (t) =>
  until(() => {
    const a = t.ri(3, 10),
      b = t.ri(4, 14),
      v = t.pick([1, 1, 2, 2, 3]),
      way = t.pick(['abcd', 'bcda', 'abc']);
    const p = way === 'bcda' ? b : a,
      q = way === 'bcda' ? a : b;
    if (a === b || !isInt(p / v) || !isInt((p + q) / v) || p / v < 2 || q / v < 2) return null;
    return vals('dotx', [a, b, v], [way]);
  });
const dot: Mk = (t) =>
  until(() => {
    const a = t.ri(3, 10),
      b = t.ri(4, 14),
      v = t.pick([1, 1, 2, 2, 3]),
      way = t.pick(['abcd', 'abcd', 'bcda']);
    const [p, q] = way === 'abcd' ? [a, b] : [b, a];
    const [t1, t2, t3] = [p / v, (p + q) / v, (2 * p + q) / v];
    if (a === b || !isInt(t1) || !isInt(t2) || t1 < 2 || t2 - t1 < 2) return null;
    const S = (a * b) / 2,
      k = (q * v) / 2;
    if (t.chance(0.3)) return vals('dot', [a, b, v, t.ri(t2 + 1, t3 - 1)], [way, 'at']);
    if (t.chance(0.1)) return vals('dot', [a, b, v, S], [way, 'when']);
    const x = t.ri(1, 2 * t1 - 1) / 2,
      y = k * x;
    return isInt(y) ? vals('dot', [a, b, v, y], [way, 'when']) : null;
  });
const dotr: Mk = (t) =>
  until(() => {
    const a = t.ri(3, 10),
      b = t.ri(4, 14),
      v = t.pick([1, 1, 2]);
    const t1 = a / v,
      t2 = (a + b) / v,
      S = (a * b) / 2;
    if (a === b || !isInt(t1) || !isInt(t2) || t1 < 2 || t2 - t1 < 2) return null;
    if (t.chance(0.35)) return vals('dotr', [a, b, v, t.ri(t1 + 1, t2 - 1)], ['at']);
    const x = t.ri(1, 2 * t1 - 1) / 2,
      y = (b * v * x) / 2,
      z = t2 - (y * 2) / (a * v);
    return y < S && isInt(y) && isHalf(z) ? vals('dotr', [a, b, v, y], ['when']) : null;
  });
const dot2: Mk = (t) =>
  until(() => {
    const a = t.ri(2, 5) * 2,
      b = t.ri(8, 18),
      p = t.ri(1, 3),
      q = t.ri(1, 4),
      cb = t.chance(0.5),
      end = b / Math.max(p, q);
    if (cb && p === q) return null;
    const x = t.ri(2, 12);
    if (x > end - 1) return null;
    return vals('dot2', [a, b, p, q, (a / 2) * (cb ? b + (p - q) * x : (p + q) * x)], [cb ? 'cb' : 'bc']);
  });
const ovl: Mk = (t) =>
  until(() => {
    const [h1, h2] = [t.ri(3, 8), t.ri(3, 8)],
      [w1, w2] = [t.ri(4, 12), t.ri(4, 12)],
      v = t.pick([1, 1, 2]);
    const h = Math.min(h1, h2),
      w = Math.min(w1, w2),
      W = Math.max(w1, w2);
    if (!isInt(w / v) || !isInt(W / v) || (w !== W && W - w < 2) || w / v < 2) return null;
    if (t.chance(0.35)) return vals('ovl', [h1, w1, h2, w2, v, t.ri(W / v + 1, (w + W) / v - 1)], ['at']);
    const x = t.ri(1, w / v - 1);
    return vals('ovl', [h1, w1, h2, w2, v, h * v * x], ['when']);
  });
const dread: Mk = (t) => {
  const x1 = t.ri(2, 7),
    x2 = x1 + t.ri(3, 9),
    v = t.ri(1, 3);
  return t.chance(0.5) ? vals('dread', [x1, x2, v], ['v']) : vals('dread', [x1, x2, v * x1], ['ab']);
};

const LEVELS: readonly (readonly (readonly [number, Mk])[])[] = [
  [
    [3, grow(false)],
    [3, grow(true)],
    [3, two(false)],
    [2.5, two(true)],
    [2, tab],
  ],
  [
    [3, feeQ('same')],
    [2.5, feeQ('from')],
    [1.5, feeat],
    [2, free(false)],
    [1.5, free(true)],
    [1.5, cap],
  ],
  [
    [2, meet],
    [0.8, meetKm],
    [2, chase],
    [0.8, chaseKm],
    [2.5, read],
    [2.5, rest],
    [1.5, bus],
    [1.5, gap],
  ],
  [
    [2.6, dot],
    [1.4, dotx],
    [1.5, dotr],
    [1.3, dot2],
    [1.3, ovl],
    [1.3, dread],
    [1.5, tank],
    [1.3, empty],
    [1.4, wall],
    [1.4, dan],
  ],
];
export const make = (lv: number, t: Tools): Vals => mix(t, LEVELS[lv - 1]);
