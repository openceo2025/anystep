/* ランダム出題。乱数を外から渡せるので、同じ種から同じ問題を再現できる。DOM には依存しない。 */
import { Q, Q0, Q1, qFromStr, qadd, qdecPlaces, qdiv, qeq, qint, qmul, qneg, qsub, type Rat } from '../../core/rational.ts';
import { evalSum, lin, needMult, solveLin, tF, tN, tP, tX, type Equation, type Term } from './model.ts';
import { solveSteps, type Solution } from './steps.ts';

export type Level = 1 | 2 | 3 | 4;
export interface Problem {
  eq: Equation;
  sol: Solution;
}

/** 出題の型の中で「あとで数を決める場所」 */
type Slot = Term | { ph: true };
type Pref = 'i' | 'd' | 'f';
type Template = [Slot[], Slot[], Rat, Pref] | { eq: Equation; x?: Rat } | null;

const isPh = (t: Slot): t is { ph: true } => 'ph' in t;
const K = (): Slot => ({ ph: true });
const inner = (k: number, m: number): Term[] => [tX(Q(k)), tN(Q(m))];
const FRS: [number, number][] = [[1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [1, 5], [2, 5], [1, 6], [5, 6], [3, 2], [4, 3]];
const neg = (q: Rat): Rat => qneg(q);

/** 答えが x になるように、空いている場所の数を決める */
export function mkEq(L: Slot[], R: Slot[], x: Rat, pref: Pref, lim?: number): Equation | null {
  lim = lim || 30;
  let side: 'L' | 'R' = 'R',
    i = R.findIndex(isPh);
  if (i < 0) {
    side = 'L';
    i = L.findIndex(isPh);
  }
  const Lz: Term[] = L.map((t) => (isPh(t) ? tN(Q0) : t)),
    Rz: Term[] = R.map((t) => (isPh(t) ? tN(Q0) : t));
  if (i < 0) return { L: Lz, R: Rz };
  const vl = evalSum(Lz, x),
    vr = evalSum(Rz, x);
  const Kv = side === 'R' ? qsub(vl, vr) : qsub(vr, vl);
  if (Kv.n === 0 || Math.abs(Kv.n / Kv.d) > lim) return null;
  let t: Term;
  if (qint(Kv)) t = tN(Kv);
  else if (pref === 'd') {
    const k = qdecPlaces(Kv);
    if (k < 1 || k > 2) return null;
    t = tN(Kv, 'd');
  } else if (pref === 'f') {
    if (Kv.d > 6) return null;
    t = tN(Kv, 'f');
  } else return null;
  (side === 'R' ? Rz : Lz)[i] = t;
  return { L: Lz, R: Rz };
}

function flags(items: Term[]): { d: boolean; f: boolean; p: boolean } {
  const f = { d: false, f: false, p: false };
  const w = (t: Term): void => {
    const fmt = 'fmt' in t ? t.fmt : undefined,
      cfmt = 'cfmt' in t ? t.cfmt : undefined;
    if (fmt === 'd' || cfmt === 'd') f.d = true;
    if (fmt === 'f' || fmt === 'xf' || cfmt === 'f' || t.k === 'f') f.f = true;
    if (t.k === 'p' || t.k === 'f') f.p = true;
    if ('items' in t) t.items.forEach(w);
  };
  items.forEach(w);
  return f;
}

/** 出題してよい問題か（答え・数の大きさ・レベルの条件）を確かめて、途中式を返す */
export function acceptEq(eq: Equation, lv: Level, x: Rat | null): Solution | null {
  const r = solveLin(eq);
  if (r.none) return null;
  if (x && !qeq(r.x, x)) return null;
  const v = r.x;
  if (!x) {
    if (!(qint(v) || (lv >= 3 && v.d <= 3)) || Math.abs(v.n / v.d) > 15) return null;
  }
  const all = [...eq.L, ...eq.R];
  if (needMult(all).M > 60) return null;
  if (lv === 4) {
    const f = flags(all);
    if (!(f.d && f.f && f.p)) return null;
  }
  const sol = solveSteps(eq);
  if (sol.res.none || !qeq(sol.res.x, v)) return null;
  for (const s of sol.S) {
    for (const side of [s.eq.L, s.eq.R])
      for (const t of side) {
        const l = lin(t);
        if (Math.abs(l.a.n) > 600 || Math.abs(l.b.n) > 600) return null;
      }
  }
  if (sol.S.length < 2) return null;
  return sol;
}

export const FALLBACK: Record<Level, () => Equation> = {
  1: () => ({ L: [tX(Q(5)), tN(Q(-8))], R: [tN(Q(-17)), tX(Q(-4))] }),
  2: () => ({ L: [tP(Q(3), inner(1, -2))], R: [tX(Q(2)), tN(Q(5))] }),
  3: () => ({ L: [tF(1, inner(2, 3), 4)], R: [tX(Q1), tN(Q(-1, 2), 'f')] }),
  4: () => ({ L: [tP(qFromStr('0.3'), inner(1, -2), 'd'), tF(-1, inner(2, 1), 5)], R: [tX(Q(1, 2), 'f'), tN(Q(-3, 2), 'f')] }),
};

/** 乱数 rng を使う出題器をつくる */
export function makeGenerator(rng: () => number = Math.random): { generate: (lv: Level) => Problem } {
  const ri = (a: number, b: number): number => a + Math.floor(rng() * (b - a + 1));
  const pick = <T>(a: T[]): T => a[Math.floor(rng() * a.length)];
  const nz = (a: number, b: number): number => {
    let v: number;
    do {
      v = ri(a, b);
    } while (v === 0);
    return v;
  };
  const dec = (): Rat => qFromStr(pick(['0.2', '0.3', '0.4', '0.5', '0.6', '0.7', '0.8', '1.2', '1.5']));
  const dec2 = (): Rat => qFromStr(pick(['0.25', '0.75', '0.15', '0.05', '1.25']));
  const fr = (): Rat => {
    const f = pick(FRS);
    return Q(f[0], f[1]);
  };
  const rs = (q: Rat): Rat => (rng() < 0.5 ? q : qneg(q));
  const fracX = (): Rat => pick([Q(1, 2), Q(3, 2), Q(5, 2), Q(-1, 2), Q(-3, 2), Q(2, 3), Q(4, 3), Q(-5, 3), Q(7, 2)]);

  /* 初級：移項・係数 */
  function T1(): Template {
    const x = Q(nz(-6, 10)),
      a = pick([2, 3, 4, 5, 6, 7, 8, 9, -2, -3, -4, -5]),
      b = nz(-12, 12);
    let c: number;
    do {
      c = nz(-6, 9);
    } while (c === a);
    switch (pick(['a', 'a', 'b', 'b', 'c', 'c', 'c', 'd', 'd', 'd', 'd', 'e', 'f', 'g'])) {
      case 'a':
        return [[tX(Q1), tN(Q(nz(-9, 9)))], [K()], x, 'i'];
      case 'b':
        return [[tX(Q(a))], [K()], x, 'i'];
      case 'c':
        return [[tX(Q(a)), tN(Q(b))], [K()], x, 'i'];
      case 'd':
        return [[tX(Q(a)), tN(Q(b))], rng() < 0.3 ? [K(), tX(Q(c))] : [tX(Q(c)), K()], x, 'i'];
      case 'e':
        return [[K()], [tX(Q(a)), tN(Q(b))], x, 'i'];
      case 'f':
        return [[tX(Q(a))], [tX(Q(c)), K()], x, 'i'];
      default:
        return [[tN(Q(ri(2, 15))), tX(Q(-Math.abs(a)))], [K()], x, 'i'];
    }
  }
  /* 中級：分配法則 */
  function T2(): Template {
    const x = Q(nz(-6, 9)),
      a = pick([2, 3, 4, 5, 6, -2, -3, -4]),
      b = nz(-9, 9),
      c = pick([2, 3, 4, 5, -2, -3]),
      d = nz(-8, 8);
    switch (pick(['A', 'B', 'C', 'D', 'E', 'F', 'G'])) {
      case 'A':
        return [[tP(Q(a), inner(1, b))], [K()], x, 'i'];
      case 'B': {
        const k = pick([2, 3]);
        let e: number;
        do {
          e = nz(-5, 7);
        } while (e === a * k);
        return [[tP(Q(a), inner(k, b))], [tX(Q(e)), K()], x, 'i'];
      }
      case 'C': {
        let e: number;
        do {
          e = nz(-5, 9);
        } while (e === c);
        return [[tX(Q(e)), K()], [tP(Q(c), inner(1, d))], x, 'i'];
      }
      case 'D': {
        if (a === c) return null;
        const dd = qdiv(qsub(qmul(Q(a), qadd(x, Q(b))), qmul(Q(c), x)), Q(c));
        if (!qint(dd) || dd.n === 0 || Math.abs(dd.n) > 12) return null;
        return { eq: { L: [tP(Q(a), inner(1, b))], R: [tP(Q(c), inner(1, dd.n))] }, x };
      }
      case 'E': {
        const k = pick([1, 2, 3]);
        let e: number;
        do {
          e = nz(2, 9);
        } while (e === k);
        return [[tX(Q(e)), tP(Q(-1), inner(k, b))], [K()], x, 'i'];
      }
      case 'F': {
        const p = Math.abs(a),
          q = Math.abs(c);
        if (p === q) return null;
        return [[tP(Q(p), inner(1, b)), tP(Q(-q), inner(1, d))], [K()], x, 'i'];
      }
      default:
        return [[tN(Q(ri(2, 12))), tP(Q(-Math.abs(a)), inner(1, b))], [tX(Q(pick([1, 2, 3]))), K()], x, 'i'];
    }
  }
  /* 上級：小数・分数 */
  function T3(): Template {
    const x = rng() < 0.2 ? fracX() : Q(nz(-6, 9));
    const a = pick([2, 3, 4, 5, 6]),
      b = nz(-9, 9),
      d = pick([2, 3, 4, 5, 6]);
    switch (pick(['D1', 'D2', 'D3', 'D4', 'F1', 'F2', 'F3', 'F4', 'F5', 'F6'])) {
      case 'D1':
        return [[tX(dec(), 'd'), tN(rs(dec()), 'd')], [K()], x, 'd'];
      case 'D2': {
        const p = dec2(),
          r = dec();
        if (qeq(p, r)) return null;
        return [[tX(p, 'd'), tN(neg(dec()), 'd')], [tX(r, 'd'), K()], x, 'd'];
      }
      case 'D3':
        return [[tP(dec(), inner(1, b), 'd')], [tX(dec(), 'd'), K()], x, 'd'];
      case 'D4':
        return [[tX(dec(), 'd'), tN(Q(b))], [K()], x, 'd'];
      case 'F1':
        return [[tX(Q(1, a), 'xf'), tN(rng() < 0.5 ? Q(b) : rs(fr()), 'f')], [K()], x, 'f'];
      case 'F2': {
        const p = fr(),
          q = fr();
        if (qeq(p, q)) return null;
        return [[tX(p, 'f'), tN(Q(b))], [tX(q, 'f'), K()], x, 'f'];
      }
      case 'F3':
        return [[tF(1, [tX(Q(pick([1, 2, 3]))), tN(Q(b))], d)], [tX(Q1), K()], x, 'f'];
      case 'F4': {
        const e = nz(-8, 8),
          f = pick([2, 3, 4, 5, 6]);
        if (d === f) return null;
        return { eq: { L: [tF(1, inner(1, b), d)], R: [tF(1, inner(1, e), f)] } };
      }
      case 'F5': {
        const f = pick([2, 3, 4, 5, 6]);
        if (d === f) return null;
        return [[tF(1, inner(1, b), d), tF(-1, inner(1, nz(-6, 6)), f)], [K()], x, 'f'];
      }
      default: {
        const f = pick([2, 3, 4, 5, 6]);
        if (a === f) return null;
        return [[tX(Q(1, a), 'xf'), tX(Q(-1, f), 'xf')], [K()], x, 'f'];
      }
    }
  }
  /* 鬼：総合（小数・分数・かっこがすべて入る） */
  function T4(): Template {
    const x = rng() < 0.3 ? fracX() : Q(nz(-7, 9));
    switch (pick(['O1', 'O2', 'O3', 'O4', 'O5'])) {
      case 'O1':
        return [[tP(dec(), inner(1, nz(-6, 6)), 'd'), tF(-1, inner(ri(1, 3), nz(-7, 7)), pick([3, 4, 5, 6]))], [tX(fr(), 'f'), K()], x, 'f'];
      case 'O2':
        return [
          [tF(1, inner(1, nz(-8, 8)), pick([2, 3, 4, 6])), tP(neg(dec()), inner(pick([1, 2, 3]), nz(-6, 6)), 'd')],
          [K(), tX(Q(-1, pick([2, 3, 4])), 'xf')],
          x,
          'f',
        ];
      case 'O3':
        return [[tX(dec(), 'd'), tF(-1, inner(1, nz(-9, 9)), pick([2, 3, 4, 5]))], [tP(dec(), inner(pick([1, 2]), nz(-5, 5)), 'd'), K()], x, 'f'];
      case 'O4':
        return [[tF(1, inner(pick([1, 2, 3]), nz(-9, 9)), pick([3, 4, 6])), tN(rs(dec()), 'd')], [tP(fr(), inner(1, nz(-6, 6)), 'f'), K()], x, 'f'];
      default:
        return [[tP(dec2(), inner(4, nz(-8, 8)), 'd'), tX(rs(fr()), 'f')], [tF(-1, inner(pick([1, 2]), nz(-6, 6)), 3), K()], x, 'd'];
    }
  }

  const TEMPLATES: Record<Level, () => Template> = { 1: T1, 2: T2, 3: T3, 4: T4 };

  function generate(lv: Level): Problem {
    const T = TEMPLATES[lv];
    for (let n = 0; n < 1500; n++) {
      const r = T();
      if (!r) continue;
      let eq: Equation | null,
        x: Rat | null = null;
      if (Array.isArray(r)) {
        eq = mkEq(r[0], r[1], r[2], r[3]);
        x = r[2];
      } else {
        eq = r.eq;
        x = r.x || null;
      }
      if (!eq) continue;
      const sol = acceptEq(eq, lv, x);
      if (sol) return { eq, sol };
    }
    const eq = FALLBACK[lv]();
    return { eq, sol: solveSteps(eq) };
  }
  return { generate };
}

/** ふつうの乱数（Math.random）で出題する */
export const generate: (lv: Level) => Problem = makeGenerator().generate;
