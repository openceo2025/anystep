/* 4つのレベルの出題。どれも「人が打つ形」（Vals）で返す。
 * 途中の数や答えが、こみいった分数にならないように、先に点を決めてから、式や条件をつくる。 */
import { Q, Q0, qabs, qadd, qdiv, qmul, qneg, qsub, type Rat } from '../../core/rational.ts';
import { until, type Tools } from '../../kit/rng.ts';
import { vals, type Vals } from '../../kit/vals.ts';
import { nMx, qnum } from '../../math/num.ts';
import { between, coefFree, cross, isPar, lnMx, midQ, parallel, pt, same, through, twice, XAX, YAX, type Ln, type Pt } from './base.ts';
import { howOf } from './area.ts';

const f2 = (...ps: Pt[]): string[] => ps.flatMap((p) => [nMx(p[0]), nMx(p[1])]);
const int = (...qs: Rat[]): boolean => qs.every((q) => q.d === 1);
/** 分母が n まで、大きさが m まで */
const mild = (m: number, n: number, ...qs: Rat[]): boolean => qs.every((q) => q.d <= n && Math.abs(qnum(q)) <= m);
const okLn = (l: Ln, d = 2, a = 4): boolean => !!l.h || (l.a.d <= d && l.b.d <= d && Math.abs(qnum(l.a)) <= a && Math.abs(qnum(l.b)) <= 14);
const S2 = (a: Pt, b: Pt, c: Pt): number => Math.abs(qnum(twice(a, b, c)));
/** 見やすい三角形か：つぶれていない（面積と、いちばん長いよこ・たてから見る） */
const fat = (ps: Pt[]): boolean => {
  const xs = ps.map((p) => qnum(p[0])),
    ys = ps.map((p) => qnum(p[1])),
    w = Math.max(...xs) - Math.min(...xs),
    h = Math.max(...ys) - Math.min(...ys);
  return w >= 3 && h >= 3 && S2(ps[0], ps[1], ps[2]) >= 0.34 * w * h;
};
const p = (t: Tools, x0: number, x1: number, y0: number, y1: number): Pt => pt(t.ri(x0, x1), t.ri(y0, y1));

/* ---- レベル1：軸に平行な辺を底辺に ---- */

/** kind: 0 x 軸の上　1 よこ　2 y 軸の上　3 たて。out なら、高さの足が底辺の外に出る */
function triBase(t: Tools, kind: 0 | 1 | 2 | 3, out: boolean): Vals {
  return until(() => {
    const k = kind === 0 || kind === 2 ? 0 : t.nz(-3, 3),
      b0 = t.ri(-5, 2),
      base = t.ri(3, 8),
      b1 = b0 + base,
      h = t.ri(2, 7) * (t.chance(0.72) ? 1 : -1),
      a = out ? (t.chance(0.5) ? b1 + t.ri(1, 3) : b0 - t.ri(1, 3)) : t.ri(b0 + 1, b1 - 1);
    if ((base * h) % 2 && t.chance(0.8)) return null;
    if (b1 > 7 || Math.abs(k + h) > 8 || Math.abs(a) > 8) return null;
    const flip = kind >= 2;
    const q = (u: number, v: number): Pt => (flip ? pt(v, u) : pt(u, v));
    const A = q(a, k + h),
      B = q(b0, k),
      C = q(b1, k);
    /* どの頂点の間が底辺かも、問題によって変える */
    const ps = t.pick([
      [A, B, C],
      [B, A, C],
      [B, C, A],
    ]);
    return vals('tri', f2(...ps), ['auto']);
  });
}
function trapez(t: Tools): Vals {
  return until(() => {
    const para = t.chance(0.35),
      y0 = t.ri(-3, 1),
      h = t.ri(2, 6),
      a = t.ri(-5, 0),
      w1 = t.ri(3, 9),
      w2 = para ? w1 : t.ri(2, 8),
      s = a + t.ri(-1, 4);
    if (!para && (w1 === w2 || ((w1 + w2) * h) % 2)) return null;
    if (para && s === a) return null;
    if (a + w1 > 7 || s + w2 > 8 || y0 + h > 6) return null;
    const q = t.chance(0.72) ? (x: number, y: number): Pt => pt(x, y) : (x: number, y: number): Pt => pt(y, x);
    return vals('quad', f2(q(s, y0 + h), q(a, y0), q(a + w1, y0), q(s + w2, y0 + h)), ['area']);
  });
}
const lv1 = (t: Tools): Vals => {
  const r = t.ri(0, 9);
  if (r < 2) return triBase(t, 0, false);
  if (r < 4) return triBase(t, 1, false);
  if (r < 5) return triBase(t, 2, false);
  if (r < 7) return triBase(t, 3, false);
  if (r < 8) return triBase(t, t.pick([0, 1, 3]), true);
  return trapez(t);
};

/* ---- レベル2：交点を求めてから ---- */

/** 2直線と軸。交点と、軸との交点を先に決める */
function lnAx(t: Tools, ax: 'x' | 'y', form: 'plain' | 'origin' | 'gen'): Vals {
  return until(() => {
    const A = ax === 'x' ? pt(t.ri(-3, 5), t.nz(-6, 7)) : pt(t.nz(-5, 6), t.ri(-3, 6));
    if (!(ax === 'x' ? A[0] : A[1]).n) return null;
    const u = form === 'origin' ? 0 : t.ri(-6, 5),
      v = u + t.ri(3, 9);
    const [B, C] = ax === 'x' ? [pt(u, 0), pt(v, 0)] : [pt(0, u), pt(0, v)];
    if (v > 9 || !fat([A, B, C]) || (S2(A, B, C) % 2 && t.chance(0.7))) return null;
    const ls = [through(A, B), through(A, C)];
    if (!ls.every((l) => okLn(l)) || (form !== 'origin' && ls.some((l) => !!l.h))) return null;
    if (ls.every((l) => l.h || l.a.d > 1)) return null;
    const s = ls.map((l) => (form === 'gen' && !l.h && t.chance(0.7) ? coefFree(l) : lnMx(l)));
    if (form === 'gen' && s.every((x) => x.startsWith('y='))) return null;
    return vals('ln', t.chance(0.5) ? s : [...s].reverse(), [ax]);
  });
}
/** O を頂点にもち、y 軸で分ける三角形／まわりをひく三角形 */
function triSlant(t: Tools, how: 'cut' | 'box'): Vals {
  return until(() => {
    if (how === 'cut') {
      const A = pt(-t.ri(1, 5), t.ri(1, 7)),
        B = pt(t.ri(1, 6), t.ri(1, 8)),
        l = through(A, B);
      if (!okLn(l, 1, 3) || l.b.n < 2 || !l.a.n || !fat([A, B, pt(0, 0)])) return null;
      return vals('tri', f2(A, B, pt(0, 0)), ['auto']);
    }
    const ps = [p(t, -3, 2, 0, 7), p(t, -3, 3, -3, 3), p(t, 2, 7, -2, 6)];
    if (howOf(ps) !== 'box' || !fat(ps) || (S2(ps[0], ps[1], ps[2]) % 2 && t.chance(0.7))) return null;
    return vals('tri', f2(...ps), ['auto']);
  });
}
/** 3直線。flat なら、1本が軸に平行 */
function lines3(t: Tools, flat: boolean): Vals {
  return until(() => {
    const A = p(t, -3, 5, -2, 7),
      B = p(t, -4, 5, -3, 6),
      C = flat ? (t.chance(0.65) ? pt(t.ri(-4, 7), qnum(B[1])) : pt(qnum(B[0]), t.ri(-3, 7))) : p(t, -3, 7, -2, 7);
    if (same(B, C) || same(A, B) || same(A, C) || !twice(A, B, C).n || !fat([A, B, C])) return null;
    if (howOf([A, B, C]) !== (flat ? 'base' : 'box')) return null;
    const ls = [through(A, B), through(B, C), through(C, A)];
    if (!ls.every((l) => okLn(l, flat ? 1 : 2, 3))) return null;
    if (S2(A, B, C) % 2 && t.chance(0.7)) return null;
    if (!flat && ls.filter((l) => l.a.d > 1 || l.b.d > 1).length > 1) return null;
    /* 軸に平行な直線は、さいごに書く（教科書の順） */
    const s = [...ls].sort((l, m) => Number(!!l.h || !l.a.n) - Number(!!m.h || !m.a.n));
    return vals('ln3', s.map(lnMx));
  });
}
const lv2 = (t: Tools): Vals => {
  const r = t.ri(0, 11);
  if (r < 3) return lnAx(t, 'x', 'plain');
  if (r < 5) return lnAx(t, 'y', 'plain');
  if (r < 6) return lnAx(t, 'x', 'origin');
  if (r < 7) return lnAx(t, t.pick(['x', 'y']), 'gen');
  if (r < 9) return triSlant(t, 'cut');
  if (r < 10) return triSlant(t, 'box');
  return lines3(t, true);
};

/* ---- レベル3：2等分・等積変形 ---- */

function half(t: Tools): Vals {
  return until(() => {
    const ps = [p(t, -4, 5, 0, 8), p(t, -5, 4, -3, 5), p(t, 1, 8, -3, 6)],
      v = t.ri(0, 2);
    if (ps.some((a, i) => ps.some((b, j) => i < j && same(a, b))) || !fat(ps)) return null;
    const [i, j] = [0, 1, 2].filter((k) => k !== v),
      M = midQ(ps[i], ps[j]),
      l = through(ps[v], M);
    if (!int(...M) || l.h || !l.a.n || !okLn(l, 2, 5)) return null;
    return vals('half', f2(...ps), ['abc'[v]]);
  });
}
/** 等積変形。C を決めてから、平行線と軸の交点がきれいな数になるものをえらぶ */
function slide(t: Tools, on: 'x' | 'y' | 'l', all: boolean): Vals {
  return until(() => {
    const A = p(t, -3, 3, -2, 5),
      B = p(t, -2, 6, -2, 6),
      C = p(t, -3, 6, -2, 7);
    if (same(A, B) || !twice(A, B, C).n || !fat([A, B, C]) || !C[0].n || !C[1].n) return null;
    const ab = through(A, B);
    if (ab.h || !ab.a.n || !okLn(ab, 2, 3)) return null;
    const g: Ln = on === 'x' ? XAX : on === 'y' ? YAX : { a: Q(t.nz(-2, 2)), b: Q(t.ri(-6, 9)) };
    if (isPar(ab, g)) return null;
    const m = parallel(ab, C),
      m2: Ln = { a: ab.a, b: qsub(qmul(Q(2), ab.b), m.b) },
      P = cross(m, g)!,
      P2 = cross(m2, g)!;
    if (same(P, C) || !mild(9, all ? 1 : 1, ...P) || (all && !mild(10, 1, ...P2))) return null;
    return on === 'l' ? vals('eql', [...f2(A, B, C), lnMx(g)], [all ? 'all' : 'one']) : vals('eqa', f2(A, B, C), [on, all ? 'all' : 'one']);
  });
}
function pgh(t: Tools): Vals {
  return until(() => {
    const A = p(t, -2, 4, 2, 7),
      B = p(t, -4, 1, -2, 3),
      d = pt(t.ri(3, 7), t.pick([0, 0, 1, 2, -1])),
      C: Pt = [qadd(B[0], d[0]), qadd(B[1], d[1])],
      D: Pt = [qadd(A[0], d[0]), qadd(A[1], d[1])],
      M = midQ(A, C),
      P = t.pick([pt(0, 0), p(t, -5, 0, -3, 3), pt(0, t.ri(-3, 3))]);
    if (!int(...M) || !fat([A, B, C]) || same(P, M) || twice(A, B, C).n < 0) return null;
    if ([A, B, C, D].some((q) => same(q, P))) return null;
    const l = through(P, M);
    if (l.h || !l.a.n || !okLn(l, 3, 4) || [...C, ...D].some((q) => qnum(q) > 9)) return null;
    return vals('pgh', f2(A, B, C, D, P));
  });
}
/** 辺の上の点を通る2等分。flat なら、P のある辺が x 軸の上。
 *  P も Q も整数の点になるように、P のある辺を m 等分、Q のある辺を n 等分できる向きから作る（(k/m)×(j/n)＝1/2） */
function halfp(t: Tools, flat: boolean): Vals {
  return until(() => {
    const [k, m, j, n] = t.pick([
        [2, 3, 3, 4],
        [3, 4, 2, 3],
        [3, 5, 5, 6],
      ]),
      U = flat ? pt(0, 0) : p(t, -4, 5, -3, 4);
    const v = flat ? [t.ri(1, 3), 0] : [t.nz(-2, 2), t.nz(-1, 1)],
      w = [flat ? t.ri(0, 2) : t.nz(-2, 2), flat ? t.ri(1, 2) : t.nz(-2, 2)];
    const at = (d: readonly number[], c: number): Pt => [qadd(U[0], Q(d[0] * c)), qadd(U[1], Q(d[1] * c))];
    const V = at(v, m),
      W = at(w, n),
      P = at(v, k),
      X = at(w, j);
    if ([V, W].some((q) => Math.abs(qnum(q[0])) > 9 || Math.abs(qnum(q[1])) > 8) || !twice(U, V, W).n || !fat([U, V, W])) return null;
    if (!between(P, U, V)) return null;
    const l = through(P, X),
      u = through(U, W);
    if (u.h && !flat) return null;
    if (!okLn(u, 2, 4) || (!flat && (l.h || !okLn(through(P, W), 2, 4) || !midQ(U, V).every((q) => q.d <= 2)))) return null;
    const line = flat && !l.h && okLn(l, 3, 6);
    const ps = flat ? [W, U, V] : t.shuffle([U, V, W]);
    return vals('halfp', f2(...ps, P), [line ? t.pick(['line', 'pt']) : 'pt']);
  });
}
/** へこみの無い四角形 */
const convex = (q: Pt[]): boolean => q.every((a, i) => twice(a, q[(i + 1) % 4], q[(i + 2) % 4]).n > 0);
function quadArea(t: Tools): Vals {
  return until(() => {
    const A = p(t, -1, 3, 3, 7),
      B = p(t, -5, -1, -1, 4),
      C = p(t, 0, 4, -4, 0),
      D = p(t, 4, 7, 0, 5);
    if (!convex([A, B, C, D])) return null;
    if (t.chance(0.5) && qnum(B[1]) !== qnum(D[1]) && qnum(A[0]) !== qnum(C[0])) return null;
    if ([[A, B], [B, C], [C, D], [D, A]].some(([a, b]) => qnum(a[0]) === qnum(b[0]) || qnum(a[1]) === qnum(b[1]))) return null;
    return vals('quad', f2(A, B, C, D), ['area']);
  });
}
function parOne(t: Tools, what: 'abcd' | 'all'): Vals {
  return until(() => {
    const ps = [p(t, -2, 3, 1, 6), p(t, -4, 1, -2, 3), p(t, 1, 6, -2, 4)];
    if (same(ps[0], ps[1]) || same(ps[1], ps[2]) || same(ps[0], ps[2]) || !twice(ps[0], ps[1], ps[2]).n || !fat(ps)) return null;
    return vals('par', f2(...ps), [what]);
  });
}
const lv3 = (t: Tools): Vals => {
  const r = t.ri(0, 14);
  if (r < 3) return half(t);
  if (r < 5) return slide(t, 'y', false);
  if (r < 6) return slide(t, 'x', false);
  if (r < 7) return slide(t, 'l', false);
  if (r < 9) return pgh(t);
  if (r < 11) return halfp(t, true);
  if (r < 12) return quadArea(t);
  if (r < 14) return parOne(t, 'abcd');
  return lines3(t, false);
};

/* ---- レベル4：点を文字でおく・最短・範囲 ---- */

function square(t: Tools): Vals {
  return until(() => {
    const what = t.pick(['sq', 'sq', 'sq', 'yoko', 'tate']),
      k = what === 'sq' ? 1 : what === 'yoko' ? 2 : 0.5;
    const l: Ln = { a: Q(t.nz(-3, 3)), b: Q(t.ri(-4, 12)) },
      m: Ln = t.chance(0.25) ? { a: Q0, b: Q0, h: Q0 } : { a: Q(t.nz(-3, 3), t.pick([1, 1, 2])), b: Q(t.ri(-4, 14)) };
    if (isPar(l, m) || l.a.n < 0 === (m.h ? l.a.n > 0 : m.a.n < 0)) return null;
    const A = cross(l, m)!,
      B = cross(l, XAX)!,
      C = cross(m, XAX)!;
    if (A[1].n <= 0 || !mild(16, 1, B[0], C[0]) || !mild(16, 3, ...A) || Math.abs(qnum(qsub(B[0], C[0]))) < 3) return null;
    /* 高さ h のときの、よこの長さは BC×(1−h/yA)。よこ＝k×h を解く */
    const W = Math.abs(qnum(qsub(B[0], C[0]))),
      h = W / (k + W / qnum(A[1])),
      x = (h - qnum(l.b)) / qnum(l.a);
    if (Math.abs(h - Math.round(h)) > 1e-9 || Math.abs(x - Math.round(x)) > 1e-9 || h < 2 || h > 9) return null;
    if (m.a.d === 2 && !Number.isInteger(((h - qnum(m.b)) / qnum(m.a)) * 1)) return null;
    return vals('sq', [lnMx(l), lnMx(m)], [what]);
  });
}
function vseg(t: Tools): Vals {
  return until(() => {
    const l: Ln = { a: Q(t.nz(-3, 3), t.pick([1, 1, 2])), b: Q(t.ri(-4, 7)) },
      m: Ln = t.chance(0.2) ? XAX : { a: Q(t.nz(-3, 3)), b: Q(t.ri(-5, 7)) };
    if (isPar(l, m)) return null;
    const X = cross(l, m)!,
      right = t.chance(0.6),
      v = Math.ceil(qnum(X[0])) + (right ? t.ri(1, 4) : -t.ri(1, 5)),
      d = qsub(qadd(qmul(l.a, Q(v)), l.b), qadd(qmul(m.a, Q(v)), m.b));
    if (Math.abs(v) > 8 || (right ? v <= qnum(X[0]) : v >= qnum(X[0]))) return null;
    if (!int(d) || Math.abs(d.n) < 3 || Math.abs(d.n) > 12 || !mild(10, 3, ...X) || !mild(12, 1, qadd(qmul(l.a, Q(v)), l.b))) return null;
    return vals('vs', [lnMx(l), lnMx(m), nMx(qabs(d))], [right ? 'r' : 'l']);
  });
}
function shortest(t: Tools): Vals {
  return until(() => {
    const ax = t.pick(['x', 'x', 'y'] as const),
      s = t.chance(0.82) ? 1 : -1,
      A = pt(t.ri(-4, 3), t.ri(1, 6)),
      B = pt(t.ri(2, 9), t.ri(1, 7) * s),
      A2: Pt = s > 0 ? [A[0], qneg(A[1])] : A;
    if (qnum(B[0]) - qnum(A[0]) < 3) return null;
    const l = through(A2, B),
      P = cross(l, XAX);
    if (!P || !int(...P) || !mild(9, 2, l.a, l.b) || (s > 0 && qnum(A[1]) === qnum(B[1]) && t.chance(0.8))) return null;
    if (ax === 'x') return vals('min', f2(A, B), ['x']);
    /* y 軸のときは、x と y を入れかえた図にする */
    const sw = (q: Pt): Pt => [q[1], q[0]],
      m = through(sw(A2), sw(B));
    return m.h || okLn(m, 2, 6) ? vals('min', f2(sw(A), sw(B)), ['y']) : null;
  });
}
function range(t: Tools, k: 'rnga' | 'rngb'): Vals {
  return until(() => {
    const out = k === 'rnga' && t.chance(0.22),
      A = pt(out ? -t.ri(1, 3) : t.ri(1, 3), t.ri(-3, 7)),
      B = pt(t.ri(out ? 1 : 3, 7), t.ri(-3, 7)),
      c = k === 'rnga' ? Q(t.ri(-4, 5)) : Q(t.nz(-3, 3), t.pick([1, 1, 1, 2]));
    if (qnum(B[0]) - qnum(A[0]) < 2 || Math.abs(qnum(qsub(A[1], B[1]))) < 2) return null;
    const v = [A, B].map((q) => (k === 'rnga' ? qdiv(qsub(q[1], c), q[0]) : qsub(q[1], qmul(c, q[0]))));
    if (!mild(9, k === 'rnga' ? 3 : 1, ...v) || Math.abs(qnum(qsub(v[0], v[1]))) < 1) return null;
    if (v.filter((q) => q.d > 1).length > 1) return null;
    if (k === 'rnga') {
      const l = through(A, B);
      if (!l.h && qnum(qsub(l.b, c)) === 0) return null;
    }
    const sw = t.chance(0.3);
    return vals(k, [nMx(c), ...(sw ? f2(B, A) : f2(A, B))]);
  });
}
/** AB がななめで、P が軸の上にある（入試でいちばん多い形） */
function areaAx(t: Tools): Vals {
  return until(() => {
    const A = p(t, -4, 0, -1, 6),
      B = p(t, 1, 6, 0, 8),
      onY = t.chance(0.6);
    const w = Math.abs(qnum(onY ? qsub(A[0], B[0]) : qsub(A[1], B[1]))),
      l = through(A, B),
      h = t.ri(2, 6);
    if (l.h || !l.a.n || !okLn(l, 2, 3) || (w * h) % 2) return null;
    const D = cross(l, onY ? { a: Q0, b: Q0, h: Q0 } : XAX);
    if (!D || !int(...D) || !mild(9, 1, ...D, qadd(D[onY ? 1 : 0], Q(h)), qadd(D[onY ? 1 : 0], Q(-h)))) return null;
    return vals('arp', [...f2(A, B), onY ? 'x=0' : 'y=0', (w * h) / 2]);
  });
}
function areaPt(t: Tools): Vals {
  if (t.chance(0.5)) return areaAx(t);
  return until(() => {
    const flat = t.chance(0.75),
      k = t.chance(0.65) ? 0 : t.ri(1, 2),
      a = t.ri(-4, 1),
      b = a + t.ri(3, 8),
      l: Ln = { a: Q(t.nz(-2, 2), t.pick([1, 1, 2])), b: Q(t.ri(-4, 6)) },
      h = t.ri(2, 6);
    if (((b - a) * h) % 2) return null;
    const xs = [k + h, k - h].map((v) => cross(l, flat ? { a: Q0, b: Q(v) } : { a: Q0, b: Q0, h: Q(v) })!);
    if (!xs.every((q) => mild(9, 1, ...q))) return null;
    const [A, B] = flat ? [pt(a, k), pt(b, k)] : [pt(k, a), pt(k, b)];
    return vals('arp', [...f2(A, B), lnMx(l), ((b - a) * h) / 2]);
  });
}
function lines4(t: Tools): Vals {
  return until(() => {
    if (t.chance(0.4)) {
      /* 平行な2直線：台形 */
      const a = Q(t.nz(-2, 2), t.pick([1, 1, 2])),
        s = t.chance(0.5) ? 1 : -1,
        b1 = t.ri(1, 5),
        b2 = b1 + t.ri(1, 5),
        xs = [b1, b2].map((b) => qdiv(Q(-b * s), a));
      if (!int(...xs) || !mild(10, 1, ...xs)) return null;
      return vals('ln4', t.shuffle([lnMx({ a, b: Q(b1 * s) }), lnMx({ a, b: Q(b2 * s) })]));
    }
    const X = pt(t.ri(1, 6), t.ri(1, 7)),
      yi = pt(0, t.ri(1, 7)),
      xi = pt(t.ri(2, 9), 0),
      l = through(yi, X),
      m = through(X, xi);
    if (m.h || !l.a.n || !okLn(l, 2, 3) || !okLn(m, 1, 4) || m.b.n === 0) return null;
    if (!convex([xi, X, yi, pt(0, 0)])) return null;
    if (l.a.n < 0 && qnum(cross(l, XAX)![0]) <= qnum(xi[0])) return null;
    if (m.a.n < 0 && qnum(m.b) <= qnum(yi[1])) return null;
    if (m.a.n > 0) return null;
    if (!mild(12, 3, ...cross(l, XAX)!)) return null;
    return vals('ln4', t.chance(0.6) ? [lnMx(l), lnMx(m)] : [lnMx(m), lnMx(l)]);
  });
}
function quadHalf(t: Tools): Vals {
  return until(() => {
    const A = p(t, -1, 4, 3, 7),
      B = p(t, -4, 0, -2, 1),
      C = t.chance(0.5) ? pt(t.ri(3, 7), qnum(B[1])) : p(t, 3, 7, -2, 1),
      D = p(t, 3, 8, 1, 6);
    if (!convex([A, B, C, D])) return null;
    const s1 = S2(A, B, C),
      s2 = S2(A, C, D);
    if (s2 >= s1 * 0.95) return null;
    const ac = through(A, C),
      bc = through(B, C),
      E = cross(parallel(ac, D), bc),
      M = E && midQ(B, E);
    if (!E || !M || !int(...E) || !mild(12, 2, ...M) || !mild(12, 1, ...E) || !okLn(ac, 2, 4) || !okLn(bc, 1, 2)) return null;
    const l = through(A, M);
    return l.h || okLn(l, 3, 7) ? vals('quad', f2(A, B, C, D), ['half']) : null;
  });
}
const lv4 = (t: Tools): Vals => {
  const r = t.ri(0, 19);
  if (r < 3) return square(t);
  if (r < 4) return areaAx(t);
  if (r < 6) return vseg(t);
  if (r < 9) return shortest(t);
  if (r < 11) return range(t, 'rnga');
  if (r < 13) return range(t, 'rngb');
  if (r < 14) return areaPt(t);
  if (r < 16) return lines4(t);
  if (r < 17) return quadHalf(t);
  if (r < 18) return halfp(t, false);
  if (r < 19) return slide(t, t.pick(['x', 'y', 'l']), true);
  return parOne(t, 'all');
};

export const make = (lv: number, t: Tools): Vals => [lv1, lv2, lv3, lv4][lv - 1](t);
