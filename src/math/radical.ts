/* √ をふくむ数の計算。「有理数 × √整数」の和で持つ。画面には依存しない。
 *   3+2√5 → [{c:3,n:1},{c:2,n:5}]（n は、それ以上 √ の外に出せない形にそろえる） */
import { Q, Q0, Q1, qadd, qdiv, qmul, qneg, type Rat } from '../core/rational.ts';
import { UserError } from '../core/step.ts';
import { expOf, type E } from './ast.ts';
import { nMx, qnum, sMx } from './num.ts';

export interface RT {
  c: Rat;
  n: number;
}
export type Rad = readonly RT[];

/** √n = k√m（m は、2乗の数でわれない） */
export function simpRoot(n: number): { k: number; m: number } {
  if (n === 0) return { k: 1, m: 0 };
  let k = 1,
    m = 1,
    r = n;
  /* p³ が残りより大きくなったら、残りの素因数は多くて2つ。だから、残りが「何かの2乗」かどうかだけを見ればよい。
   * p² まで調べるより、ずっとはやい（13けたの数で、300万回が2万回になる） */
  for (let p = 2; p * p * p <= r; p++) {
    let e = 0;
    while (r % p === 0) {
      r /= p;
      e++;
    }
    if (e) {
      k *= p ** (e >> 1);
      if (e & 1) m *= p;
    }
  }
  const s = Math.round(Math.sqrt(r));
  return s * s === r ? { k: k * s, m } : { k, m: m * r };
}
const normR = (ts: readonly RT[]): Rad => {
  const map = new Map<number, Rat>();
  for (const t of ts) {
    if (t.n === 0) continue;
    const { k, m } = simpRoot(t.n);
    map.set(m, qadd(map.get(m) ?? Q0, qmul(t.c, Q(k))));
  }
  return [...map.entries()]
    .filter(([, c]) => c.n !== 0)
    .sort((a, b) => a[0] - b[0])
    .map(([n, c]) => ({ c, n }));
};
export const rq = (c: Rat | number): Rad => normR([{ c: typeof c === 'number' ? Q(c) : c, n: 1 }]);
export const rroot = (n: number, c: Rat | number = 1): Rad => normR([{ c: typeof c === 'number' ? Q(c) : c, n }]);
export const radd = (a: Rad, b: Rad): Rad => normR([...a, ...b]);
export const rneg = (a: Rad): Rad => a.map((t) => ({ c: qneg(t.c), n: t.n }));
export const rsub = (a: Rad, b: Rad): Rad => radd(a, rneg(b));
export const rmul = (a: Rad, b: Rad): Rad => normR(a.flatMap((s) => b.map((t) => ({ c: qmul(s.c, t.c), n: s.n * t.n }))));
/** 1つの項（k√n）でわる：分母を有理化する */
export function rdiv(a: Rad, b: Rad): Rad {
  if (!b.length) throw new UserError('0 でわることはできません。わる数を、0 でない数にしてください');
  if (b.length > 1) throw new UserError('分母に項が2つある √ の式は、まだあつかえません。分母を、1つの項にしてください');
  const d = b[0];
  return normR(a.map((t) => ({ c: qdiv(t.c, qmul(d.c, Q(d.n))), n: t.n * d.n })));
}
export const req = (a: Rad, b: Rad): boolean => rsub(a, b).length === 0;
export const rnum = (a: Rad): number => a.reduce((s, t) => s + qnum(t.c) * Math.sqrt(t.n), 0);
/** 1つの項 → 記法。分数の係数は [3√2/4] の形（√ は分子に）にする */
export function rtMx(t: RT, lead: boolean = true): string {
  if (t.n === 1) return lead ? nMx(t.c) : sMx(t.c);
  const a = Math.abs(t.c.n);
  const core = `${a === 1 ? '' : a}√{${t.n}}`;
  return (t.c.n < 0 ? '-' : lead ? '' : '+') + (t.c.d === 1 ? core : `[${core}/${t.c.d}]`);
}
export const rMx = (a: Rad): string => (a.length ? a.map((t, i) => rtMx(t, i === 0)).join('') : '0');

/** 打った式（文字なし） → √ をふくむ数 */
export function toRad(e: E): Rad {
  switch (e.k) {
    case 'n':
      return rq(e.v);
    case 'v':
      throw new UserError('ここには、文字の入らない式を入れてください');
    case '(':
      return toRad(e.e);
    case '+':
      return e.a.reduce<Rad>((s, t) => (t.s < 0 ? rsub(s, toRad(t.e)) : radd(s, toRad(t.e))), []);
    case '*':
      return e.a.reduce<Rad>((s, t) => (t.o === '/' ? rdiv(s, toRad(t.e)) : rmul(s, toRad(t.e))), rq(1));
    case '/':
      return rdiv(toRad(e.n), toRad(e.d));
    case '^': {
      const n = expOf(e.n, 6);
      const b = toRad(e.b);
      let r: Rad = rq(1);
      for (let i = 0; i < n; i++) r = rmul(r, b);
      return r;
    }
    case 'q': {
      const v = toRad(e.e);
      if (!v.length) return [];
      if (v.length > 1 || v[0].n !== 1) throw new UserError('√ の中には、√ の無い数を入れてください');
      const q = v[0].c;
      if (q.n < 0) throw new UserError('√ の中が負の数になっています。0 以上の数にしてください');
      /* √(a/b) = √(ab)/b */
      if (q.n * q.d > 1e9) throw new UserError('√ の中の数が、大きくなりすぎます。もう少し小さい数か、小数のけたの少ない数にしてください');
      return rroot(q.n * q.d, qdiv(Q1, Q(q.d)));
    }
  }
}
