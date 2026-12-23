/* 4つのレベルの出題。どれも「人が打つ形」（Vals）で返す。
 * 点（x 座標）を先に決めてから、式や条件をつくる。こうすると、答えが整数か、かんたんな分数になる。 */
import { Q, Q0, Q1, qabs, qadd, qdiv, qeq, qmul, qneg, qsub, type Rat } from '../../core/rational.ts';
import { quadOf } from '../../kit/quad.ts';
import { until, type Tools } from '../../kit/rng.ts';
import { vals, type Vals } from '../../kit/vals.ts';
import { nMx, qnum } from '../../math/num.ts';
import { XAX, YAX, areaQ, cross, lnMx, midQ, onP, rootsOf, through, yOn, O, type Ln, type Pt } from './base.ts';

const H = Q(1, 2);
const n = nMx;
/** 分母が d まで、大きさが m まで */
const mild = (m: number, d: number, ...qs: Rat[]): boolean => qs.every((q) => q.d <= d && Math.abs(qnum(q)) <= m);
const sq = (x: number): boolean => x >= 0 && Number.isInteger(Math.sqrt(x));

interface AB {
  a: Rat;
  p: Rat;
  q: Rat;
  A: Pt;
  B: Pt;
  l: Ln;
}
interface AbO {
  as?: readonly Rat[];
  /** x 座標の大きさの上限 */
  m?: number;
  /** y 座標の大きさの上限 */
  y?: number;
  /** y 軸の両がわ（true）／同じがわ（false）／どちらでも */
  opp?: boolean;
  /** 左右対称（p＝−q）でもよい */
  even?: boolean;
  /** A が右、B が左になることもある */
  swap?: number;
}
const BASIC = [Q1, Q1, H, Q(-1), Q(2)],
  WIDE = [Q1, Q1, H, H, Q(-1), Q(2), Q(1, 4), Q(-1, 2), Q(1, 3)];
/** 放物線の上の2点。座標は整数、直線の式もかんたんになるもの */
function ab(t: Tools, o: AbO = {}): AB {
  return until(() => {
    const a = t.pick(o.as ?? WIDE),
      m = o.m ?? 6,
      [u, v] = [t.nz(-m, m), t.nz(-m, m)];
    if (u >= v || v - u < (u * v > 0 ? 2 : 3)) return null;
    if (o.opp !== undefined && u * v < 0 !== o.opp) return null;
    if (u === -v && !o.even) return null;
    const [p, q] = t.chance(o.swap ?? 0.15) ? [Q(v), Q(u)] : [Q(u), Q(v)],
      [A, B] = [onP(a, p), onP(a, q)],
      l = through(A, B);
    if (!mild(o.y ?? 18, 1, A[1], B[1]) || !mild(6, 2, l.a) || !mild(24, 1, l.b)) return null;
    /* ほとんど同じ高さの2点や、つぶれた形は、図が見にくい */
    if (u !== -v && Math.max(Math.abs(qnum(A[1])), Math.abs(qnum(B[1]))) < 2) return null;
    return { a, p, q, A, B, l };
  });
}
/** 三角形 OAB が見やすい形か */
const fat = (z: AB): boolean => {
  const w = Math.max(qnum(z.p), qnum(z.q), 0) - Math.min(qnum(z.p), qnum(z.q), 0),
    h = Math.max(Math.abs(qnum(z.A[1])), Math.abs(qnum(z.B[1])));
  return qnum(areaQ(O, z.A, z.B)) >= (z.p.n > 0 === z.q.n > 0 ? 0.09 : 0.14) * w * h;
};
/** 3点の三角形が、細長くつぶれていないか */
const fat3 = (...ps: [Pt, Pt, Pt]): boolean => {
  const [w, h] = [0, 1].map((i) => Math.max(...ps.map((p) => qnum(p[i]))) - Math.min(...ps.map((p) => qnum(p[i]))));
  return qnum(areaQ(...ps)) >= 0.13 * w * h;
};
const tri = (t: Tools, o: AbO = {}): AB =>
  until(() => {
    const z = ab(t, o);
    return fat(z) ? z : null;
  });
const f3 = (z: AB): string[] => [n(z.a), n(z.p), n(z.q)];

/* ---- レベル1：交点と直線の式 ---- */

const lv1 = (t: Tools): Vals => {
  const r = t.ri(0, 11);
  if (r < 3) return vals('two', f3(ab(t, { as: BASIC, m: 5, even: t.chance(0.15) })));
  if (r < 6) {
    const z = ab(t, { as: BASIC, m: 5, even: t.chance(0.12) });
    return vals('cross', [n(z.a), lnMx(z.l)]);
  }
  if (r < 7) {
    const z = ab(t, { as: BASIC, m: 5 });
    return vals('a', [n(z.p), n(z.A[1]), n(z.q)]);
  }
  if (r < 8) {
    const z = ab(t, { as: BASIC, m: 5 });
    return vals('ax', [lnMx(z.l), n(z.p)]);
  }
  if (r < 10) {
    const z = until(() => {
      const k = ab(t, { as: BASIC, m: 5, swap: 0.4 });
      return k.l.a.n ? k : null;
    });
    return vals('sl', [n(z.a), n(z.p), n(z.l.a)]);
  }
  return until(() => {
    const a = t.pick([Q1, Q(2), Q(3), H, Q(-1), Q(-2), Q(1, 4)]),
      p = t.ri(-6, 5),
      q = p + t.ri(2, 6),
      [u, v] = [yOn(a, Q(p)), yOn(a, Q(q))];
    if (q > 8 || p === -q || !mild(40, 1, u, v)) return null;
    return vals('rate', [n(a), p, q]);
  });
};

/* ---- レベル2：三角形の面積 ---- */

const lv2 = (t: Tools): Vals => {
  const r = t.ri(0, 13);
  if (r < 3) return vals('oab', f3(tri(t, { opp: t.chance(0.75), even: t.chance(0.15) })));
  if (r < 5) {
    const z = tri(t, { as: BASIC, m: 5, opp: t.chance(0.85) });
    return vals('oabl', [n(z.a), lnMx(z.l)]);
  }
  if (r < 7)
    return until(() => {
      const z = tri(t, { as: BASIC, m: 5, opp: true }),
        ax = t.pick(['x', 'y'] as const);
      if (ax === 'x' && !z.l.a.n) return null;
      const C = cross(z.l, ax === 'x' ? XAX : YAX)!;
      if (!mild(9, 1, C[0], C[1])) return null;
      const w = t.pick(['a', 'b'] as const),
        S = areaQ(O, C, w === 'a' ? z.A : z.B);
      return mild(60, 2, S) ? vals('oac', f3(z), [w, ax]) : null;
    });
  if (r < 9)
    return until(() => {
      const z = ab(t, { as: BASIC, m: 5, swap: 0 }),
        s = t.ri(Math.round(qnum(z.p)) + 1, Math.round(qnum(z.q)) - 1),
        P = onP(z.a, Q(s));
      /* P が、はしに近すぎないように。原点のときは oab と同じになる */
      if (!s || s - qnum(z.p) < 1 || !mild(18, 1, P[1]) || !fat3(z.A, z.B, P)) return null;
      return vals('pab', [...f3(z), s]);
    });
  if (r < 10) {
    const z = tri(t, { as: [Q1, H, Q(2), Q(1, 4), Q(1, 3)], m: 6, opp: true });
    return vals('ars', [n(z.p), n(z.q), n(areaQ(O, z.A, z.B))]);
  }
  if (r < 12)
    return until(() => {
      /* 答えの点を先に決める。P の x 座標は整数、y 座標も整数 */
      const a = t.pick([Q1, H, Q(2), Q(-1), Q(1, 4), Q(1, 3), Q(-1, 2)]),
        x = Q(t.ri(2, 6)),
        y = qabs(yOn(a, x)),
        ax = t.pick(['y', 'x'] as const),
        c = t.ri(2, 8) * (ax === 'y' ? Math.sign(a.n) : t.chance(0.2) ? -1 : 1),
        S = qmul(qmul(H, Q(Math.abs(c))), ax === 'y' ? x : y);
      return mild(18, 1, y) && qnum(y) >= 2 && mild(60, 1, S) ? vals('arp', [n(a), c, n(S)], [ax]) : null;
    });
  return two2(t, 'area');
};
function two2(t: Tools, want: 'line' | 'area'): Vals {
  return until(() => {
    const [a, c] = [t.pick([Q1, H, Q(2), Q(-1), Q(1, 4), Q(-1, 2)]), t.pick([Q1, H, Q(-1), Q(1, 4), Q(-1, 2)])],
      [p, q] = [Q(t.nz(-4, 4)), Q(t.nz(-4, 4))];
    if (qeq(a, c) || Math.abs(qnum(p) - qnum(q)) < 3) return null;
    const [A, B] = [onP(a, p), onP(c, q)],
      l = through(A, B);
    if (!mild(16, 1, A[1], B[1]) || !mild(4, 2, l.a) || !mild(16, 1, l.b) || !l.b.n || !l.a.n) return null;
    if (want === 'area' && (p.n > 0 === q.n > 0 || !mild(60, 2, areaQ(O, A, B)) || qnum(areaQ(O, A, B)) < 3)) return null;
    return vals('two2', [n(a), n(p), n(c), n(q)], [want]);
  });
}

/* ---- レベル3：2等分・等積変形・変域 ---- */

const okLn = (l: Ln, d: number = 2): boolean => mild(12, d, l.a) && mild(24, d, l.b);
const lv3 = (t: Tools): Vals => {
  const r = t.ri(0, 13);
  if (r < 3)
    return until(() => {
      const z = tri(t, { m: 5, opp: true }),
        at = t.pick(['o', 'a', 'b'] as const),
        [V, P, R]: Pt[] = at === 'o' ? [O, z.A, z.B] : at === 'a' ? [z.A, O, z.B] : [z.B, O, z.A],
        M = midQ(P, R);
      return !qeq(M[0], V[0]) && mild(20, 1, M[0], M[1]) && okLn(through(V, M)) ? vals('half', f3(z), [at]) : null;
    });
  if (r < 4)
    return until(() => {
      const z = tri(t, { m: 6, opp: true }),
        d = qmul(H, qsub(qabs(z.q), qabs(z.p))),
        G = d.n > 0 ? z.B : z.A,
        x = G[0].n < 0 ? qneg(qabs(d)) : qabs(d);
      if (!mild(6, 1, x)) return null;
      const D: Pt = [x, qmul(qdiv(G[1], G[0]), x)];
      return mild(20, 1, D[1]) && okLn(through([Q0, z.l.b], D)) ? vals('half', f3(z), ['c']) : null;
    });
  if (r < 7) return eqa(t, 'p');
  if (r < 8) return eqa(t, 'all');
  if (r < 9) return eqa(t, t.pick(['x', 'y'] as const));
  if (r < 11) return twice(t);
  if (r < 12)
    return until(() => {
      const z = ab(t, { as: BASIC, m: 4, swap: 0 }),
        s = t.chance(0.5) ? qnum(z.p) - t.ri(1, 2) : qnum(z.q) + t.ri(1, 2),
        P = onP(z.a, Q(s));
      return s && mild(25, 1, P[1]) && fat3(z.A, z.B, P) ? vals('pab', [...f3(z), s]) : null;
    });
  return until(() => {
    const a = t.pick([Q1, H, Q(2), Q(-1), Q(-1, 2)]),
      [s, e] = [-t.ri(1, 4), t.ri(1, 5)],
      sg = t.pick(['pos', 'neg', 'both', 'both'] as const);
    if (Math.abs(s) === e) return null;
    const top = yOn(a, Q(Math.max(-s, e))),
      m = qdiv(top, Q(e - s));
    return mild(18, 1, top) && mild(9, 3, m, qmul(m, Q(s)), qmul(m, Q(e))) ? vals('rng', [n(a), s, e], [sg]) : null;
  });
};
function eqa(t: Tools, on: 'p' | 'all' | 'x' | 'y'): Vals {
  return until(() => {
    const z = tri(t, { m: 5, y: on === 'all' ? 12 : 18, opp: true }),
      s = qadd(z.p, z.q);
    if (on !== 'y' && !s.n) return null;
    if (on === 'all') {
      const [p, q] = [qnum(z.p), qnum(z.q)];
      if (!sq(p * p - 6 * p * q + q * q)) return null;
    }
    if (on === 'x' && !mild(12, 1, qdiv(qmul(Q(-2), z.l.b), z.l.a))) return null;
    return vals('eqa', f3(z), [on]);
  });
}
function twice(t: Tools): Vals {
  return until(() => {
    const on = t.pick(['ocp', 'ocp', 'pab', 'yp'] as const),
      z = tri(t, { m: 4, y: 16, opp: true }),
      k = t.pick([Q1, Q(2), H, Q(3), Q(3, 2)]),
      w = qabs(qsub(z.q, z.p));
    if (on === 'ocp') {
      const h = qmul(k, w);
      return mild(8, 1, h) && mild(32, 1, yOn(z.a, h)) && !qeq(h, qabs(z.p)) ? vals('twice', [...f3(z), n(k)], [on]) : null;
    }
    const y = qmul(z.l.b, qadd(Q1, k));
    if (!mild(30, 1, y) || !z.l.a.n) return null;
    if (on === 'pab') {
      const xs = rootsOf(quadOf(z.a, qneg(z.l.a), qneg(y)));
      if (xs.length < 2 || xs.some((x) => x.c.n || !mild(8, 1, x.p) || !mild(32, 1, yOn(z.a, x.p)))) return null;
    }
    return vals('twice', [...f3(z), n(k)], [on]);
  });
}

/* ---- レベル4：図形と放物線 ---- */

const lv4 = (t: Tools): Vals => {
  const r = t.ri(0, 17);
  if (r < 2) return vals('sq', ...t.pick([[['1'], ['s']], [['2'], ['s']], [['[1/2]'], ['s']], [['-1'], ['s']], [['-[1/2]'], ['s']], [['1'], ['w']], [['[1/2]'], ['w']], [['1'], ['h']], [['2'], ['h']], [['-[1/4]'], ['w']], [['[1/3]'], ['s']], [['[2/3]'], ['s']]] as [string[], string[]][]));
  if (r < 3)
    return until(() => {
      const [a, c] = [t.pick([Q1, H, Q(2), Q(3, 2)]), t.pick([Q(-1), Q(-1, 2), H, Q(-1, 4), Q1])],
        d = qabs(qsub(a, c)),
        s = t.pick(['s', 's', 'w', 'h'] as const);
      if (!d.n) return null;
      const x = qdiv(Q(s === 's' ? 2 : s === 'w' ? 1 : 4), d);
      return mild(4, 1, x) && mild(20, 2, yOn(a, x), yOn(c, x)) ? vals('sq2', [n(a), n(c)], [s]) : null;
    });
  if (r < 4)
    return until(() => {
      const a = t.pick([Q1, H, Q(2), Q(-1), Q(-1, 2)]),
        x = Q(t.ri(1, 6)),
        L = qmul(Q(2), qadd(qabs(yOn(a, x)), qmul(Q(2), x)));
      return mild(18, 1, yOn(a, x), L) || (L.d === 1 && qnum(L) <= 60 && mild(18, 1, yOn(a, x))) ? vals('peri', [n(a), n(L)]) : null;
    });
  if (r < 6)
    return until(() => {
      const a = t.pick([Q1, H, Q(2)]),
        x = Q(t.ri(1, 4)),
        m = Q(t.nz(-2, 3)),
        b = qsub(qadd(x, yOn(a, x)), qmul(m, x));
      return b.n > 0 && mild(14, 1, b, yOn(a, x)) ? vals('sql', [n(a), lnMx({ a: m, b })]) : null;
    });
  if (r < 8)
    return until(() => {
      const z = ab(t, { as: [Q1, H, Q(-1), Q(2)], m: 5, y: 16, opp: t.chance(0.8), swap: 0 }),
        inn = t.chance(0.6),
        [p, q] = [qnum(z.p), qnum(z.q)],
        s = inn ? t.ri(p + 1, q - 1) : p - t.ri(1, 2),
        s2 = p + q - s,
        L = qabs(qmul(z.a, Q((s - p) * (s - q))));
      return mild(16, 1, L) && s2 !== s && mild(30, 1, yOn(z.a, Q(s)), yOn(z.a, Q(s2))) ? vals('vs', [n(z.a), lnMx(z.l), n(L)], [inn ? 'in' : 'out']) : null;
    });
  if (r < 9)
    return until(() => {
      const [a, c] = [t.pick([Q1, H, Q(2)]), t.pick([Q(-1), Q(-1, 2), H, Q(1, 4), Q1])],
        x = Q(t.ri(1, 6)),
        L = qabs(qmul(qsub(a, c), qmul(x, x)));
      return L.n && mild(40, 1, L, yOn(a, x), yOn(c, x)) ? vals('vs2', [n(a), n(c), n(L)]) : null;
    });
  if (r < 10)
    return until(() => {
      const a = t.pick([Q1, H, Q(2)]),
        x = Q(t.nz(-4, 4)),
        m = qmul(a, x);
      return mild(4, 1, m) && mild(16, 1, yOn(a, x)) ? vals('pgq', [n(a), lnMx({ a: m, b: Q(t.ri(1, 7)) })]) : null;
    });
  if (r < 11) return vals('par', f3(ab(t, { as: BASIC, m: 4, y: 12 })), [t.pick(['oadb', 'oabd'])]);
  if (r < 12)
    return until(() => {
      const z = ab(t, { m: 6, opp: t.chance(0.8) || undefined });
      return t.chance(0.5) ? vals('rat', f3(z), ['y']) : z.l.a.n && mild(12, 4, qdiv(z.l.b, z.l.a)) ? vals('rat', f3(z), ['x']) : null;
    });
  if (r < 13)
    return until(() => {
      const z = ab(t, { m: 6, opp: true, swap: 0.4 }),
        [u, v] = [Math.abs(qnum(z.p)), Math.abs(qnum(z.q))],
        g = [6, 5, 4, 3, 2].find((k) => u % k === 0 && v % k === 0) ?? 1;
      return vals('ratb', [n(z.a), n(z.p), u / g, v / g]);
    });
  if (r < 15)
    return until(() => {
      const ax = t.pick(['x', 'x', 'y'] as const),
        z = ab(t, { m: 6, y: 16, opp: ax === 'x', swap: 0 }),
        A2: Pt = ax === 'x' ? [z.p, qneg(z.A[1])] : [qneg(z.p), z.A[1]],
        l = through(A2, z.B),
        P = cross(l, ax === 'x' ? XAX : YAX)!;
      return okLn(l, 3) && mild(18, 1, P[0], P[1]) ? vals('min', f3(z), [ax]) : null;
    });
  if (r < 17)
    return until(() => {
      const k = t.pick(['obc', 'oac', 'oab', 'oab'] as const);
      if (k === 'oab') {
        const z = ab(t, { as: [Q1, H, Q(2)], m: 4, y: 9, opp: true, even: true, swap: 0 });
        if (!z.l.a.n) return vals('rev', f3(z), [k]);
        if (t.chance(0.5) || !mild(9, 1, qdiv(z.l.b, z.l.a))) return null;
        /* 円錐の体積が、整数か3分のいくつになるもの */
        return vals('rev', f3(z), [k]);
      }
      const z = tri(t, { as: BASIC, m: 6, y: 16, opp: true }),
        rr = k === 'obc' ? z.q : z.p;
      return qmul(qmul(rr, rr), z.l.b).n % 3 === 0 || t.chance(0.15) ? vals('rev', f3(z), [k]) : null;
    });
  return two2(t, 'line');
};

export const make = (level: number, t: Tools): Vals => [lv1, lv2, lv3, lv4][level - 1](t);
