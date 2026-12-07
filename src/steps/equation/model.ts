/* 一次方程式の「項」のモデルと、その上の計算。DOM には依存しない。
 *
 *  k:'n' 数            {v, fmt}
 *  k:'x' x の項        {c, fmt}
 *  k:'p' かっこ        {c, cfmt, items}
 *  k:'f' 分数のまとまり {items, den}
 *  ↓ ここから下は「動きを見せるための表示用」で、問題そのものには出てこない
 *  k:'q'  表示用の割り算   {numT, dk}
 *  k:'m'  表示用の「M×項」 {M, t}
 *  k:'mp' 分配の途中      {M, t}
 *  k:'fq' 係数でわった直後の分数 {n, d}
 *
 *  s: +1 / -1（符号は項の持ち物）
 *  fmt: 'i' 整数  'd' 小数  'f' 分数  'xf' x/3 の形
 */
import { Q, Q0, gcd, lcm, qabs, qadd, qdecPlaces, qdiv, qint, qmul, qneg, qsub, type Rat } from '../../core/rational.ts';

export type Fmt = 'i' | 'd' | 'f' | 'xf';

interface TermBase {
  id: string;
  s: number;
  /** 表示用：オレンジの枠で強調 */
  hl?: boolean;
  /** 表示用：打ち消し線 */
  cx?: boolean;
}
export interface NumTerm extends TermBase {
  k: 'n';
  v: Rat;
  fmt: Fmt;
  /** 移項で辺が空になったときに置く 0 */
  z?: boolean;
}
export interface XTerm extends TermBase {
  k: 'x';
  c: Rat;
  fmt: Fmt;
}
export interface ParenTerm extends TermBase {
  k: 'p';
  c: Rat;
  cfmt: Fmt;
  items: Term[];
  /** 表示用：省略されている × を見せる */
  showX?: boolean;
}
export interface FracTerm extends TermBase {
  k: 'f';
  items: Term[];
  den: number;
}
export interface QuotTerm extends TermBase {
  k: 'q';
  numT: Term;
  dk: { id: string; s: number; v: Rat };
}
export interface TimesTerm extends TermBase {
  k: 'm';
  M: number;
  t: Term;
}
export interface DistTerm extends TermBase {
  k: 'mp';
  M: { s: number; v: Rat; fmt: Fmt };
  t: Term;
}
export interface FqPart {
  id: string;
  s: number;
  v: Rat;
  /** 符号を 1× / (−1)× に分けて書く */
  u?: boolean;
  /** 約分のメモ（斜線で消して横に書く数） */
  memo?: Rat;
}
export interface FracQTerm extends TermBase {
  k: 'fq';
  n: FqPart;
  d: FqPart;
}
export type Term = NumTerm | XTerm | ParenTerm | FracTerm | QuotTerm | TimesTerm | DistTerm | FracQTerm;

export interface Equation {
  L: Term[];
  R: Term[];
}

/** a·x + b の形 */
export interface Lin {
  a: Rat;
  b: Rat;
}

export type Result = { none?: false; x: Rat } | { none: true; all: boolean };

let _id = 0;
export const nid = (): string => 't' + (++_id);
/** テスト用：項の番号を振り直す */
export function resetIds(n: number = 0): void {
  _id = n;
}

const autoFmt = (q: Rat): Fmt => (qint(q) ? 'i' : 'f');
export function fmtFor(q: Rat, prefer?: Fmt | null): Fmt {
  if (qint(q)) return 'i';
  if (prefer === 'd' && qdecPlaces(q) > 0) return 'd';
  if (prefer === 'xf') return 'xf';
  return 'f';
}
export function tN(q: Rat, fmt?: Fmt | null): NumTerm {
  return { id: nid(), k: 'n', s: q.n < 0 ? -1 : 1, v: qabs(q), fmt: fmt ? fmtFor(q, fmt) : autoFmt(q) };
}
export function tX(q: Rat, fmt?: Fmt | null): XTerm {
  return { id: nid(), k: 'x', s: q.n < 0 ? -1 : 1, c: qabs(q), fmt: fmt ? fmtFor(q, fmt) : autoFmt(q) };
}
export function tP(q: Rat, items: Term[], cfmt?: Fmt | null): ParenTerm {
  return { id: nid(), k: 'p', s: q.n < 0 ? -1 : 1, c: qabs(q), cfmt: cfmt ? fmtFor(q, cfmt) : autoFmt(q), items };
}
export function tF(s: number, items: Term[], den: number): FracTerm {
  return { id: nid(), k: 'f', s, items, den };
}
export const clone = <T>(o: T): T => JSON.parse(JSON.stringify(o)) as T;

export function lin(t: Term): Lin {
  let r: Lin;
  if (t.k === 'n') r = { a: Q0, b: t.v };
  else if (t.k === 'x') r = { a: t.c, b: Q0 };
  else if (t.k === 'p') {
    const s = linSum(t.items);
    r = { a: qmul(t.c, s.a), b: qmul(t.c, s.b) };
  } else if (t.k === 'f') {
    const s = linSum(t.items),
      d = Q(t.den);
    r = { a: qdiv(s.a, d), b: qdiv(s.b, d) };
  } else if (t.k === 'q') {
    const s = lin(t.numT),
      d = t.dk.s < 0 ? qneg(t.dk.v) : t.dk.v;
    r = { a: qdiv(s.a, d), b: qdiv(s.b, d) };
  } else if (t.k === 'm') {
    const s = lin(t.t);
    r = { a: qmul(s.a, Q(t.M)), b: qmul(s.b, Q(t.M)) };
  } else if (t.k === 'mp') {
    const s = lin(t.t),
      m = t.M.s < 0 ? qneg(t.M.v) : t.M.v;
    r = { a: qmul(s.a, m), b: qmul(s.b, m) };
  } else {
    const n = t.n.s < 0 ? qneg(t.n.v) : t.n.v,
      d = t.d.s < 0 ? qneg(t.d.v) : t.d.v;
    r = { a: Q0, b: qdiv(n, d) };
  }
  if (t.s < 0) r = { a: qneg(r.a), b: qneg(r.b) };
  return r;
}
export function linSum(items: Term[]): Lin {
  let a = Q0,
    b = Q0;
  for (const t of items) {
    const r = lin(t);
    a = qadd(a, r.a);
    b = qadd(b, r.b);
  }
  return { a, b };
}
export function evalSum(items: Term[], x: Rat): Rat {
  const r = linSum(items);
  return qadd(qmul(r.a, x), r.b);
}
export function solveLin(eq: Equation): Result {
  const L = linSum(eq.L),
    R = linSum(eq.R);
  const A = qsub(L.a, R.a),
    B = qsub(R.b, L.b);
  if (A.n === 0) return { none: true, all: B.n === 0 };
  return { x: qdiv(B, A) };
}
export function hasX(t: Term): boolean {
  if (t.k === 'x') return true;
  if (t.k === 'p' || t.k === 'f') return t.items.some(hasX);
  if (t.k === 'q') return hasX(t.numT);
  if (t.k === 'mp') return hasX(t.t);
  return false;
}
export function nonInt(t: Term): boolean {
  if (t.k === 'n') return !qint(t.v);
  if (t.k === 'x') return !qint(t.c);
  if (t.k === 'p') return !qint(t.c) || t.items.some(nonInt);
  if (t.k === 'f') return true;
  return false;
}

/** 整数にするために必要な倍数。
 *  小数だけなら 10・100 倍、分数がまじれば分母の最小公倍数（0.5 と 1/3 なら 6 倍）。 */
export function needMult(items: Term[]): { M: number; dec: boolean; frac: boolean } {
  let M10 = 1,
    Md = 1,
    dec = false,
    frac = false;
  const see = (q: Rat, fmt: Fmt) => {
    if (qint(q)) return;
    Md = lcm(Md, q.d);
    const k = fmt === 'd' ? qdecPlaces(q) : -1;
    if (k > 0) {
      dec = true;
      M10 = lcm(M10, Math.pow(10, k));
    } else {
      frac = true;
      M10 = lcm(M10, q.d);
    }
  };
  const walk = (t: Term) => {
    if (t.k === 'n') see(t.v, t.fmt);
    else if (t.k === 'x') see(t.c, t.fmt);
    else if (t.k === 'p') {
      see(t.c, t.cfmt);
      t.items.forEach(walk);
    } else if (t.k === 'f') {
      Md = lcm(Md, t.den);
      M10 = lcm(M10, t.den);
      frac = true;
      t.items.forEach(walk);
    }
  };
  items.forEach(walk);
  return { M: frac ? Md : M10, dec, frac };
}

/** 項に M をかける（両辺を M 倍するときの1項ぶん） */
export function mulTerm(t: Term, M: number): Term[] {
  const m = Q(M);
  if (t.k === 'n') {
    const v = qmul(t.v, m);
    return [{ ...t, v, fmt: fmtFor(v, t.fmt) }];
  }
  if (t.k === 'x') {
    const c = qmul(t.c, m);
    return [{ ...t, c, fmt: fmtFor(c, t.fmt === 'xf' ? 'xf' : t.fmt) }];
  }
  if (t.k === 'p') {
    const c = qmul(t.c, m);
    return [{ ...t, c, cfmt: fmtFor(c, t.cfmt) }];
  }
  if (t.k === 'f') {
    const g = gcd(M, t.den),
      mm = M / g,
      dd = t.den / g;
    if (dd === 1) {
      if (mm === 1 && t.s > 0) return t.items.map((x) => ({ ...x }));
      return [{ id: t.id, k: 'p', s: t.s, c: Q(mm), cfmt: 'i', items: t.items }];
    }
    return [{ ...t, den: dd, items: t.items.flatMap((x) => mulTerm(x, mm)) }];
  }
  return [t];
}

/** かっこを分配する */
export function distTerm(p: ParenTerm): Term[] {
  const out: Term[] = [];
  for (const t of p.items) {
    const s = p.s * t.s;
    if (t.k === 'n') {
      const v = qmul(t.v, p.c);
      out.push({ ...t, s, v, fmt: fmtFor(v, t.fmt === 'd' || p.cfmt === 'd' ? 'd' : t.fmt) });
    } else if (t.k === 'x') {
      const c = qmul(t.c, p.c);
      out.push({ ...t, s, c, fmt: fmtFor(c, t.fmt === 'd' || p.cfmt === 'd' ? 'd' : t.fmt) });
    } else if (t.k === 'p') {
      out.push({ ...t, s, c: qmul(t.c, p.c) });
    } else out.push({ ...t, s });
  }
  return out;
}

export const zeroT = (): NumTerm => ({ id: nid(), k: 'n', s: 1, v: Q0, fmt: 'i', z: true });
export const dropZero = (a: Term[]): Term[] => (a.length > 1 ? a.filter((t) => !(t.k === 'n' && t.z)) : a);
export const sideHasX = (items: Term[]): boolean => items.some(hasX);
