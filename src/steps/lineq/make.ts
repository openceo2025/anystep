/* 出題。1つのレベルに、5〜9つの型をまぜる。答えと途中の数が、きれいになるものだけを出す。 */
import { Q, qeq, qmul, type Rat } from '../../core/rational.ts';
import { until, type Tools } from '../../kit/rng.ts';
import { nodesOf, vals, type Vals } from '../../kit/vals.ts';
import { coefMx, nMx, qnum, sMx } from '../../math/num.ts';
import { cross, ln, lnMx, pt, rEqn, slopeAt, yAt, type Ln, type Pt } from './base.ts';
import { solutions } from './lat.ts';

type Maker = (t: Tools) => Vals;
/** 重みをつけて、型をえらぶ */
const mix =
  (list: readonly (readonly [number, Maker])[]): Maker =>
  (t) => {
    let r = t.rng() * list.reduce((s, [w]) => s + w, 0);
    for (const [w, f] of list) if ((r -= w) < 0) return f(t);
    return list[0][1](t);
  };
const small = (q: Rat, m: number): boolean => Math.abs(qnum(q)) <= m;
const FR: readonly (readonly [number, number])[] = [
  [1, 2],
  [1, 3],
  [2, 3],
  [3, 2],
  [3, 4],
  [4, 3],
  [1, 4],
  [5, 2],
];
const frac = (t: Tools): Rat => {
  const [n, d] = t.pick(FR);
  return Q(t.chance(0.5) ? n : -n, d);
};
const slope = (t: Tools, pf: number, m = 4): Rat => (t.chance(pf) ? frac(t) : Q(t.nz(-m, m)));
/** ax＋by＝c の記法 */
const std = (a: number, b: number, c: number): string => `${coefMx(a, 'x')}${coefMx(b, 'y', false)}=${nMx(c)}`;

/* ---- レベル1：傾きと1点から ---- */

/** 傾き a の直線の上の、きれいな点。y 軸の上の点は出さない */
const ptOn = (t: Tools, a: Rat, bmax = 7): { p: Pt; b: number } | null => {
  const x = t.nz(-4, 4) * (a.d > 1 && Math.abs(a.d) <= 4 ? a.d : 1),
    b = t.ri(-bmax, bmax);
  if (Math.abs(x) > 8) return null;
  const y = yAt({ a, b: Q(b) }, x);
  return y.d === 1 && small(y, 10) ? { p: pt(x, y), b } : null;
};
const sp =
  (w: 's' | 'r', pf: number): Maker =>
  (t) =>
    until(() => {
      const a = slope(t, pf),
        q = ptOn(t, a);
      return q && vals('sp', [a, q.p[0], q.p[1]], [w]);
    });
const ip: Maker = (t) =>
  until(() => {
    const a = slope(t, 0.25),
      q = ptOn(t, a);
    return q && q.b !== 0 && vals('ip', [q.b, q.p[0], q.p[1]]);
  });
const par: Maker = (t) =>
  until(() => {
    const a = slope(t, 0.2),
      q = ptOn(t, a),
      m = t.ri(-6, 6);
    return q && m !== q.b && vals('par', [lnMx(ln(a, m)), q.p[0], q.p[1]]);
  });
const inc: Maker = (t) =>
  until(() => {
    const a = slope(t, 0.3, 3),
      q = ptOn(t, a),
      dx = a.d > 1 ? a.d * t.ri(1, 2) : t.ri(2, 4),
      dy = qmul(a, Q(dx));
    return q && small(dy, 9) && vals('inc', [dx, dy, q.p[0], q.p[1]]);
  });
const readCut: Maker = (t) =>
  until(() => {
    const a = slope(t, 0.45, 3),
      b = t.ri(-4, 4),
      k = t.chance(0.5) ? 1 : -1,
      y = b + k * a.n;
    return Math.abs(y) <= 6 && vals('read', k > 0 ? [0, b, a.d, y] : [-a.d, y, 0, b]);
  });

/* ---- レベル2：2点を通る直線 ---- */

const twoPts = (t: Tools, pf: number, m = 3): [Pt, Pt] | null => {
  const a = slope(t, pf, m),
    x1 = t.nz(-5, 4),
    dx = a.d * t.ri(1, a.d > 1 ? 2 : 4),
    x2 = x1 + dx,
    b = t.ri(-7, 7),
    y1 = yAt({ a, b: Q(b) }, x1),
    y2 = yAt({ a, b: Q(b) }, x2);
  if (!x2 || x2 > 7 || y1.d !== 1 || y2.d !== 1 || !small(y1, 9) || !small(y2, 9)) return null;
  const p = pt(x1, y1),
    q = pt(x2, y2);
  return t.chance(0.75) ? [p, q] : [q, p];
};
const two =
  (how: 's' | 'e', pf: number): Maker =>
  (t) =>
    until(() => {
      const z = twoPts(t, pf);
      return z && vals('two', [...z[0], ...z[1]], [how]);
    });
/** 切片と x 軸との交点（軸の上の2点） */
const twoAxes: Maker = (t) =>
  until(() => {
    const h = t.nz(-5, 5),
      k = t.nz(-6, 6);
    return Math.abs(h) !== Math.abs(k) && vals('two', t.chance(0.5) ? [h, 0, 0, k] : [0, k, h, 0], ['s']);
  });
const twoFlat: Maker = (t) =>
  until(() => {
    const k = t.nz(-5, 5),
      [u, v] = t.sample([-4, -3, -1, 1, 2, 4, 5], 2);
    return u !== k && v !== k && vals('two', t.chance(0.5) ? [k, u, k, v] : [u, k, v, k], ['s']);
  });
const vt: Maker = (t) =>
  until(() => {
    const z = twoPts(t, 0.25);
    return z && vals('vt', [...z[0], ...z[1]]);
  });
/** 切片が目もりの間にある直線 */
const readMid: Maker = (t) =>
  until(() => {
    const a = frac(t),
      x = t.ri(-4, 2),
      y = t.ri(-4, 4),
      l = slopeAt(a, pt(x, y));
    return x !== 0 && x + a.d !== 0 && l.b.d > 1 && small(l.b, 5) && Math.abs(y + a.n) <= 5 && vals('read', [x, y, x + a.d, y + a.n]);
  });

/* ---- レベル3：方程式のグラフ ---- */

const eqForm: Maker = (t) =>
  until(() => {
    const a = t.nz(-4, 4),
      b = t.nz(-4, 4),
      k = t.ri(-4, 4),
      c = t.chance(0.72) ? b * k : t.ri(-9, 9),
      l = ln(Q(-a, b), Q(c, b));
    if (Math.abs(b) === 1 && t.chance(0.5)) return null;
    if (a < 0 && b < 0) return null;
    /* 切片が分数のときは、近くに、かどを通る点があるものだけ */
    if (l.b.d > 1 && ![1, -1, 2, -2, 3, -3].some((x) => yAt(l, x).d === 1 && small(yAt(l, x), 6))) return null;
    return a >= -3 && vals('eqg', [std(a, b, c)], ['form']);
  });
const eqCut: Maker = (t) =>
  until(() => {
    const h = t.nz(-5, 5),
      k = t.nz(-5, 5),
      [a, b, c] = red(k, h, h * k);
    return a > 0 && Math.abs(c) <= 24 && Math.abs(h) !== Math.abs(k) && vals('eqg', [std(a, b, c)], ['cut']);
  });
/** 整数の組を、公約数でわって小さくする。はじめの数は正にする */
function red(...z: number[]): number[] {
  const g = z.reduce((x, y) => {
    let [u, v] = [Math.abs(x), Math.abs(y)];
    while (v) [u, v] = [v, u % v];
    return u;
  });
  const s = z[0] < 0 ? -1 : 1;
  return z.map((v) => (s * v) / g + 0);
}
const eqFlat: Maker = (t) => {
  const v = t.pick(['x', 'y']),
    k = t.nz(-5, 5),
    c = t.ri(2, 4);
  const s = t.pick([`${v}=${nMx(k)}`, `${c}${v}=${nMx(c * k)}`, `${c}${v}${sMx(-c * k)}=0`, `${c}${v}${sMx(-c * k)}=0`]);
  return vals('eqg', [s], ['form']);
};
const axis: Maker = (t) =>
  until(() => {
    if (t.chance(0.5)) {
      const a = t.nz(-4, 4),
        h = t.nz(-5, 5);
      return Math.abs(a * h) <= 12 && vals('axis', [lnMx(ln(a, -a * h))], ['x']);
    }
    const a = t.ri(1, 5),
      b = t.nz(-5, 5),
      w = t.pick(['x', 'x', 'y']),
      k = t.nz(-4, 4),
      c = (w === 'x' ? a : b) * k;
    return Math.abs(b) > 1 && vals('axis', [std(a, b, c)], [w]);
  });
/** 交点が決まっている2直線の式 */
const lineThru = (t: Tools, X: readonly [number, number], form: 'y' | 's'): string | null => {
  if (form === 'y') {
    const a = t.nz(-4, 4),
      b = X[1] - a * X[0];
    return Math.abs(b) <= 9 ? lnMx(ln(a, b)) : null;
  }
  const a = t.ri(1, 4),
    b = t.nz(-4, 4),
    c = a * X[0] + b * X[1];
  /* 3x−3y＝12 のように、全体をわれる式は、問題として不自然なので出さない */
  return Math.abs(c) <= 18 && red(a, b, c)[0] === a ? std(a, b, c) : null;
};
const lnOf = (s: string): Ln => rEqn(nodesOf(s), '式').ln;
const cross2 =
  (f1: 'y' | 's', f2: 'y' | 's', how: 'calc' | 'graph', m = 5): Maker =>
  (t) =>
    until(() => {
      const X = [t.ri(-m, m), t.ri(-m, m)] as const,
        s1 = lineThru(t, X, f1),
        s2 = lineThru(t, X, f2);
      if (!s1 || !s2 || (!X[0] && !X[1])) return null;
      const l = lnOf(s1),
        k = lnOf(s2);
      if (qeq(l.a, k.a) || Math.abs(qnum(l.a) - qnum(k.a)) < 0.6) return null;
      if (how === 'graph' && ![l, k].every((z) => z.b.d === 1 && small(z.b, 6) && z.a.d <= 3 && Math.abs(z.a.n) <= 4)) return null;
      return vals('cross', [s1, s2], [how]);
    });
/** 平行で、交わらない2直線（ときどき出す） */
const crossPar: Maker = (t) => {
  const a = t.nz(-3, 3),
    [b, c] = t.sample([-5, -4, -3, -2, -1, 1, 2, 3, 4, 5], 2);
  /* 2本目は ax＋by＝c の形。見ただけでは、平行と分かりにくい */
  return vals('cross', [lnMx(ln(a, b)), a > 0 ? std(a, -1, -c) : std(-a, 1, c)], ['calc']);
};
const pass: Maker = (t) =>
  until(() => {
    const x = t.nz(-4, 4),
      y = t.nz(-4, 4),
      a = t.nz(-5, 5),
      k = t.nz(-4, 4);
    const f = t.ri(0, 2);
    const c = f === 0 ? k * x + a * y : f === 1 ? a * x + k * y : y - a * x;
    if (Math.abs(c) > 16 || x === y) return null;
    const s = f === 0 ? `${coefMx(k, 'x')}+ay=${nMx(c)}` : f === 1 ? `ax${coefMx(k, 'y', false)}=${nMx(c)}` : `y=ax${c ? sMx(c) : ''}`;
    if (f === 0 && k < 0) return null;
    return vals('pass', [s, x, y]);
  });
/** 点 (a, 7) が直線の上にあるときの a。x が分からない・y が分からない・式が Ax＋By＝C の3通り */
const onp: Maker = (t) =>
  until(() => {
    const x = t.nz(-4, 5),
      m = t.nz(-4, 4),
      k = t.nz(-7, 7);
    if (t.chance(0.3)) {
      const B = t.ri(2, 4),
        A = t.ri(1, 4),
        y = t.nz(-4, 4),
        c = A * x + B * y;
      return A === B || x === y ? null : vals('onp', [`${coefMx(A, 'x')}${coefMx(B, 'y', false)}=${nMx(c)}`, ...(t.chance(0.5) ? ['a', y] : [x, 'a'])]);
    }
    const y = m * x + k;
    return Math.abs(y) > 12 || y === x ? null : vals('onp', [`y=${coefMx(m, 'x')}${sMx(k)}`, ...(t.chance(0.6) ? ['a', y] : [x, 'a'])]);
  });
const readFlat: Maker = (t) => {
  const k = t.nz(-5, 5),
    [u, v] = [t.ri(-4, -1), t.ri(1, 4)];
  return vals('read', t.chance(0.5) ? [k, u, k, v] : [u, k, v, k]);
};
const parStd: Maker = (t) =>
  until(() => {
    const a = t.ri(1, 4),
      b = t.nz(-4, 4),
      l = ln(Q(-a, b), 0),
      q = ptOn(t, l.a),
      c = b * t.ri(-4, 4);
    return q && Math.abs(b) > 1 && Q(c, b).n !== q.b && vals('par', [std(a, b, c), q.p[0], q.p[1]]);
  });

/* ---- レベル4：直線の応用 ---- */

/** 1点で交わる3直線の、a のない2本と交点 */
const trio = (t: Tools): { s1: string; s2: string; X: readonly [number, number] } | null => {
  const X = [t.nz(-4, 4), t.ri(-5, 5)] as const,
    s1 = lineThru(t, X, t.pick(['y', 's'])),
    s2 = lineThru(t, X, t.pick(['y', 's']));
  if (!s1 || !s2) return null;
  const l = lnOf(s1),
    k = lnOf(s2);
  return Math.abs(qnum(l.a) - qnum(k.a)) < 0.7 || !small(l.b, 9) || !small(k.b, 9) ? null : { s1, s2, X };
};
const three: Maker = (t) =>
  until(() => {
    const z = trio(t);
    if (!z) return null;
    const a = t.nz(-5, 5),
      [x, y] = z.X,
      f = t.ri(0, 2);
    let s: string, l: Ln;
    if (f === 0) {
      const c = y - a * x;
      if (!c || Math.abs(c) > 9) return null;
      s = `y=ax${sMx(c)}`;
      l = ln(a, c);
    } else if (f === 1) {
      const c = a * x + y;
      if (Math.abs(c) > 12) return null;
      s = `ax+y=${nMx(c)}`;
      l = ln(-a, c);
    } else {
      const m = t.nz(-3, 3);
      if (y - m * x === 0) return null;
      s = `y=${coefMx(m, 'x')}+a`;
      l = ln(m, y - m * x);
    }
    if ([z.s1, z.s2].some((q) => qeq(lnOf(q).a, l.a))) return null;
    return vals('three', [z.s1, z.s2, s]);
  });
const col: Maker = (t) =>
  until(() => {
    const z = twoPts(t, 0.25);
    if (!z) return null;
    const l = slopeAt(Q(z[1][1].n - z[0][1].n, z[1][0].n - z[0][0].n), z[0]);
    const x = t.ri(-6, 8),
      y = yAt(l, x);
    if (y.d !== 1 || !small(y, 10) || [z[0][0].n, z[1][0].n].includes(x)) return null;
    const third: [string | number, string | number] = t.chance(0.6) ? [x, 'a'] : ['a', y.n];
    const ps: (string | number | Rat)[][] = [[...z[0]], [...z[1]]];
    ps.splice(t.pick([2, 2, 1, 0]), 0, third);
    return vals('col', ps.flat());
  });
const notri: Maker = (t) =>
  until(() => {
    const X = [t.nz(-3, 4), t.ri(-3, 6)] as const,
      s1 = lineThru(t, X, 'y'),
      s2 = lineThru(t, X, t.pick(['y', 's'])),
      c = t.ri(-4, 4),
      a = Q(X[1] - c, X[0]);
    if (!s1 || !s2 || a.d > 1 || !small(a, 5)) return null;
    const l = lnOf(s1),
      k = lnOf(s2);
    if (l.a.d > 1 || k.a.d > 1 || Math.abs(qnum(l.a) - qnum(k.a)) < 1 || qeq(a, l.a) || qeq(a, k.a) || !small(l.b, 8) || !small(k.b, 8)) return null;
    return vals('notri', [s1, s2, `y=ax${c ? sMx(c) : ''}`]);
  });
const lat: Maker = (t) =>
  until(() => {
    const a = t.ri(1, 5),
      b = t.ri(1, 5),
      w = t.pick(['nat', 'nat', 'non'] as const),
      c = t.ri(7, 30);
    if (red(a, b)[0] !== a || (a === 1 && b === 1)) return null;
    const s = std(a, b, c),
      z = solutions(rEqn(nodesOf(s), '式'), w);
    return z.list.length >= 2 && z.list.length <= 5 && qnum(z.list[0][0]) <= 5 && small(z.list[0][1], 12) && vals('lat', [s], [w]);
  });
const figx: Maker = (t) =>
  until(() => {
    const one = (): Pt[] | null => {
      const a = slope(t, 0.35, 3),
        cut = t.chance(0.7),
        x = cut ? 0 : t.ri(-4, 3),
        y = t.ri(-4, 5),
        l = slopeAt(a, pt(x, y));
      return Math.abs(y + a.n) <= 6 && l.b.d <= 3 && small(l.b, 6) ? [pt(x, y), pt(x + a.d, y + a.n)] : null;
    };
    const p = one(),
      q = one();
    if (!p || !q) return null;
    const l = slopeAt(Q(p[1][1].n - p[0][1].n, p[1][0].n - p[0][0].n), p[0]),
      m = slopeAt(Q(q[1][1].n - q[0][1].n, q[1][0].n - q[0][0].n), q[0]),
      X = cross(l, m);
    return X && X[0].d > 1 && X[0].d <= 7 && X[1].d <= 7 && small(X[0], 5) && small(X[1], 6) && vals('figx', [...p, ...q].flat());
  });
/** ある直線と軸の上で交わり、1点を通る直線 */
const axp: Maker = (t) =>
  until(() => {
    const w = t.pick(['x', 'x', 'y'] as const),
      a = t.nz(-3, 3),
      k = t.nz(-5, 5),
      X = w === 'x' ? pt(k, 0) : pt(0, k),
      m = slopeAt(Q(a), X),
      g = slope(t, 0.25, 3),
      x = X[0].n + t.nz(-3, 3) * g.d,
      l = slopeAt(g, X),
      y = yAt(l, x);
    if (qeq(g, Q(a)) || !x || !y.n || y.d !== 1 || !small(y, 9) || Math.abs(x) > 7 || !small(m.b, 9) || !small(l.b, 9)) return null;
    /* 半分くらいは、もとの直線を ax＋by＝c の形で出す */
    const s = t.chance(0.6) ? lnMx(m) : a < 0 ? std(-a, 1, m.b.n) : std(a, -1, -m.b.n);
    return vals('axp', [s, x, y], [w]);
  });
const crossF: Maker = (t) =>
  until(() => {
    /* 2x−4y＝6 のように、全体をわれる式は出さない */
    const one = (): string => std(...(red(t.ri(1, 4), t.nz(-4, 4), t.ri(-9, 9)) as [number, number, number]));
    const l = one(),
      m = t.chance(0.5) ? lnMx(ln(t.nz(-3, 3), t.ri(-6, 6))) : one(),
      X = cross(lnOf(l), lnOf(m));
    return X && X[0].d > 1 && X[0].d <= 7 && X[1].d <= 7 && small(X[0], 6) && small(X[1], 6) && vals('cross', [l, m], ['calc']);
  });

const LEVELS: readonly Maker[] = [
  mix([
    [20, sp('s', 0.22)],
    [14, sp('r', 0.15)],
    [17, ip],
    [18, par],
    [21, readCut],
    [10, inc],
  ]),
  mix([
    [32, two('s', 0.25)],
    [15, two('e', 0)],
    [15, vt],
    [18, readMid],
    [14, twoAxes],
    [6, twoFlat],
  ]),
  mix([
    [17, eqForm],
    [11, eqCut],
    [12, eqFlat],
    [12, axis],
    [9, cross2('y', 'y', 'calc')],
    [6, cross2('y', 's', 'calc')],
    [5, cross2('s', 's', 'calc')],
    [12, cross2('s', 's', 'graph', 4)],
    [8, pass],
    [9, onp],
    [4, crossPar],
    [4, readFlat],
    [4, parStd],
  ]),
  mix([
    [20, three],
    [21, col],
    [17, notri],
    [18, lat],
    [16, figx],
    [9, crossF],
    [12, axp],
  ]),
];
export const make = (lv: number, t: Tools): Vals => LEVELS[lv - 1](t);
