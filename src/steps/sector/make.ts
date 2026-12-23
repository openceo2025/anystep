/* 4つのレベルの問題をつくる。どの問題も、答えと途中の数がきれいになるものだけを出す。 */
import { Q, qadd, qdiv, qmul, qsub, type Rat } from '../../core/rational.ts';
import { until, type Tools } from '../../kit/rng.ts';
import { vals, type Vals } from '../../kit/vals.ts';
import { nMx, qnum } from '../../math/num.ts';
import { sq } from './base.ts';

/** よく出る中心角 */
const ANG = [30, 36, 40, 45, 60, 60, 72, 80, 90, 90, 100, 108, 120, 120, 135, 144, 150, 160, 200, 210, 216, 225, 240, 270, 300];
const share = (a: number): Rat => Q(a, 360);
const pi = (c: Rat): string => (c.n === 1 && c.d === 1 ? 'π' : `${nMx(c)}π`);
const mk = (k: string, f: (string | number)[], o: string[] = []): Vals => vals(k, f.map(String), o);

/** 弧の長さ・面積の π の係数が、整数（ときどき、分母が3までの分数）になる組 */
function pair(t: Tools, w: 'arc' | 'area', o: { max?: number; frac?: number; angs?: readonly number[] } = {}): { r: number; a: number; c: Rat } {
  return until(() => {
    const r = t.ri(2, o.max ?? 18),
      a = t.pick(o.angs ?? ANG),
      c = qmul(w === 'arc' ? Q(2 * r) : Q(r * r), share(a));
    if (c.d !== 1 && !(c.d <= 3 && t.chance(o.frac ?? 0))) return null;
    if (qnum(c) > 60 || r * r > 330) return null;
    return { r, a, c };
  });
}
const WA = ['arc', 'area'] as const;

function lv1(t: Tools): Vals {
  const x = t.rng();
  if (x < 0.5) {
    const by = t.pick(['r', 'r', 'd']),
      w = t.pick(['len', 'area']);
    if (t.chance(0.12)) return mk('circ', [t.pick(['1.5', '2.5', '0.5', '3.5'])], ['r', w]);
    return mk('circ', [by === 'r' ? t.ri(2, 15) : 2 * t.ri(2, 12)], [by, w]);
  }
  if (x < 0.62) return mk('cback', [pi(Q(2 * t.ri(2, 15)))], ['len', t.pick(['r', 'r', 'd'])]);
  if (x < 0.69) return mk('chord', [t.ri(2, 15)], [t.pick(['max', 'max', 'tan'])]);
  if (x < 0.8) return mk('word', [], [t.pick(['arc', 'arc', 'perp', 'tan'])]);
  if (x < 0.95) return mk('arc', [2 * t.ri(1, 8), 180], [t.pick(['arc', 'per', 'per', 'area'])]);
  const n = t.pick([3, 4, 5, 6, 8, 9, 10, 12]);
  return mk('div', [n, 1]);
}
function lv2(t: Tools): Vals {
  const x = t.rng();
  if (x < 0.56) {
    const w = t.pick(['arc', 'arc', 'area', 'area', 'per'] as const);
    const p = pair(t, w === 'area' ? 'area' : 'arc', { max: 15, frac: 0.12 });
    return mk('arc', [p.r, p.a], [w]);
  }
  if (x < 0.64) return mk('part', [t.pick(ANG)]);
  if (x < 0.71) {
    const n = t.pick([5, 6, 8, 9, 10, 12]);
    return mk('div', [n, t.ri(2, n - 1)]);
  }
  if (x < 0.83) {
    const { a, b, c } = until(() => {
      const a = t.pick([20, 30, 40, 45, 60, 72, 80, 90]),
        k = t.pick([Q(2), Q(3), Q(4), Q(5), Q(3, 2), Q(5, 2), Q(1, 2), Q(4, 3)]),
        b = qmul(Q(a), k),
        c = t.ri(2, 12);
      return b.d === 1 && b.n < 360 && b.n >= 20 && qmul(Q(c), k).d === 1 && { a, b: b.n, c };
    });
    return mk('prop', [a, pi(Q(c)), b], [t.pick([...WA])]);
  }
  if (x < 0.92) {
    const w = t.pick(['apo', 'apb', 'oab']);
    return mk('tang', [w === 'apo' ? t.ri(8, 13) * 5 : w === 'apb' ? t.ri(17, 26) * 5 : 2 * t.ri(20, 75)], [w]);
  }
  if (x < 0.97) return mk('draw', [], [t.pick(['cen', 'tan', 'tri'])]);
  return mk('word', [], ['twice']);
}
function lv3(t: Tools): Vals {
  const x = t.rng();
  if (x < 0.3) {
    const w = t.pick([...WA]),
      p = pair(t, w);
    return mk('cen', [p.r, pi(p.c)], [w]);
  }
  if (x < 0.58) {
    const w = t.pick([...WA]),
      p = pair(t, w, { max: 15 });
    return mk('rad', [p.a, pi(p.c)], [w]);
  }
  if (x < 0.69) {
    const p = pair(t, 'arc');
    return mk('sl', [pi(p.c), p.r]);
  }
  if (x < 0.76) {
    const p = until(() => {
      const q = pair(t, 'arc');
      const S = qmul(Q(q.r * q.r), share(q.a));
      return S.d === 1 && S.n < 200 && q.r > 2 && { ...q, S };
    });
    return mk('sla', [p.r, pi(p.S)]);
  }
  if (x < 0.88) {
    const p = until(() => {
      const q = pair(t, 'arc');
      const S = qmul(Q(q.r * q.r), share(q.a));
      return S.d === 1 && S.n < 200 && { ...q, S };
    });
    return mk('slr', [pi(p.c), pi(p.S)], [t.pick(['r', 'a'])]);
  }
  return t.chance(0.6) ? mk('cback', [pi(Q(t.ri(3, 12) ** 2))], ['area', t.pick(['r', 'len', 'd'])]) : mk('cback', [pi(Q(2 * t.ri(3, 12)))], ['len', 'area']);
}
function lv4(t: Tools): Vals {
  const x = t.rng();
  if (x < 0.38) {
    const s = t.pick(['leaf', 'leaf', 'four', 'corner', 'segm', 'diag', 'wave', 'reul', 'qsemi']);
    const m = s === 'segm' || s === 'diag' ? 'area' : s === 'reul' ? 'per' : t.pick(['area', 'area', 'per']);
    const a = s === 'wave' || s === 'qsemi' ? 4 * t.ri(1, 6) : s === 'reul' ? 3 * t.ri(1, 6) : 2 * t.ri(2, 10);
    return mk('fig', [a], [s, m]);
  }
  if (x < 0.46) {
    const p = 4 * t.ri(1, 4),
      q = 4 * t.ri(1, 4);
    return mk('semi', [p, q], [t.pick(['area', 'area', 'per'])]);
  }
  if (x < 0.54) {
    const m = t.pick(['area', 'area', 'per']);
    const [a, d] = until(() => {
      const a = 2 * t.ri(2, 10),
        d = t.pick([30, 40, 45, 60, 72, 90]);
      return qmul(m === 'area' ? Q(a * a) : Q(2 * a), share(d)).d === 1 && ([a, d] as const);
    });
    return mk('turn', [a, d], [m]);
  }
  if (x < 0.61) return mk('track', [2 * t.ri(2, 10), t.ri(5, 20)], [t.pick(['area', 'per'])]);
  if (x < 0.71) {
    const m = t.pick(['area', 'per']);
    if (t.chance(0.25)) {
      const R = t.ri(4, 13);
      return mk('ring', [R, t.ri(2, R - 2), 360], [m]);
    }
    const [R, r, a] = until(() => {
      const R = t.ri(4, 15),
        r = t.ri(2, R - 2),
        a = t.pick([40, 45, 60, 72, 80, 90, 120, 135, 144, 150, 240]);
      const v = (x: number): Rat => qmul(m === 'area' ? Q(x * x) : Q(2 * x), share(a));
      return v(R).d === 1 && v(r).d === 1 && ([R, r, a] as const);
    });
    return mk('ring', [R, r, a], [m]);
  }
  if (x < 0.77) return mk('belt', [t.ri(2, 15)], [t.pick(['n3', 'n3', 'n2', 'n4'])]);
  if (x < 0.83) {
    const [a, b, c] = t.pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15], [12, 16, 20], [8, 15, 17]]);
    return t.chance(0.6) ? mk('roll', [a, b, c]) : mk('roll', [b, a, c]);
  }
  if (x < 0.88) return mk('rollt', [3 * t.ri(1, 8)]);
  if (x < 0.94) return mk('around', [t.ri(1, 4), t.ri(4, 12), t.ri(6, 16)], [t.pick(['len', 'area'])]);
  const [h, w, L] = until(() => {
    const h = t.ri(3, 9),
      w = t.ri(3, 10),
      L = t.ri(4, 12);
    if (L >= h + w || L > 1.9 * Math.min(h, w)) return null;
    const g = (s: number): Rat => (L > s ? qdiv(sq(Q(L - s)), Q(4)) : Q(0));
    const all = qadd(qadd(qmul(Q(L * L), Q(3, 4)), g(w)), g(h));
    return all.d === 1 && qsub(all, Q(0)).n > 0 && L > Math.min(h, w) && ([h, w, L] as const);
  });
  return mk('rope', [h, w, L]);
}
const LV = [lv1, lv2, lv3, lv4];
export const make = (lv: number, t: Tools): Vals => LV[lv - 1](t);
