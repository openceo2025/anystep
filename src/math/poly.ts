/* 多項式（いくつかの文字をふくむ式）の計算。係数は有理数。画面には依存しない。
 *
 * 項は { c: 係数, m: 文字の部分 }。m は { x: 2, y: 1 } のような指数の表で、鍵は文字の順にならべて作る。
 * 項のならびは、次数の高い順（同じ次数なら、文字の順）にそろえる。 */
import { Q, Q0, Q1, qadd, qdiv, qeq, qmul, qneg, type Rat } from '../core/rational.ts';
import { UserError } from '../core/step.ts';
import { evalQ, expOf, varsOf, type E } from './ast.ts';
import { coefMx, qnum } from './num.ts';

export type Mono = Readonly<Record<string, number>>;
export interface PT {
  c: Rat;
  m: Mono;
}
export type Poly = readonly PT[];

export const monoKey = (m: Mono): string =>
  Object.keys(m)
    .filter((k) => m[k] !== 0)
    .sort()
    .map((k) => k + m[k])
    .join('');
export const monoDeg = (m: Mono): number => Object.values(m).reduce((s, n) => s + n, 0);
const monoMul = (a: Mono, b: Mono, s: 1 | -1 = 1): Mono => {
  const o: Record<string, number> = { ...a };
  for (const k of Object.keys(b)) {
    o[k] = (o[k] ?? 0) + s * b[k];
    if (o[k] === 0) delete o[k];
  }
  return o;
};
/** 文字の部分 → 記法（x^2y）。文字は順にならべる。π は文字の前（2πr） */
export const monoMx = (m: Mono): string =>
  Object.keys(m)
    .filter((k) => m[k] !== 0)
    .sort((a, b) => (a === 'π' ? -1 : b === 'π' ? 1 : a < b ? -1 : 1))
    .map((k) => (m[k] === 1 ? k : `${k}^{${m[k]}}`))
    .join('');

const cmp = (a: PT, b: PT): number => {
  const d = monoDeg(b.m) - monoDeg(a.m);
  if (d) return d;
  /* 同じ次数なら、先の文字の指数が大きいものから（x² 、xy、y² の順） */
  const ks = [...new Set([...Object.keys(a.m), ...Object.keys(b.m)])].sort();
  for (const k of ks) {
    const e = (b.m[k] ?? 0) - (a.m[k] ?? 0);
    if (e) return e;
  }
  return 0;
};
/** 同じ文字の項をまとめ、0 の項を消し、ならびをそろえる */
export function norm(ts: readonly PT[]): Poly {
  const map = new Map<string, PT>();
  for (const t of ts) {
    const k = monoKey(t.m),
      o = map.get(k);
    map.set(k, o ? { c: qadd(o.c, t.c), m: o.m } : t);
  }
  return [...map.values()].filter((t) => t.c.n !== 0).sort(cmp);
}
export const pc = (v: Rat | number): Poly => norm([{ c: typeof v === 'number' ? Q(v) : v, m: {} }]);
export const pv = (v: string, n: number = 1, c: Rat | number = 1): Poly => norm([{ c: typeof c === 'number' ? Q(c) : c, m: n ? { [v]: n } : {} }]);
export const padd = (a: Poly, b: Poly): Poly => norm([...a, ...b]);
export const pneg = (a: Poly): Poly => a.map((t) => ({ c: qneg(t.c), m: t.m }));
export const psub = (a: Poly, b: Poly): Poly => padd(a, pneg(b));
export const pmul = (a: Poly, b: Poly): Poly => norm(a.flatMap((s) => b.map((t) => ({ c: qmul(s.c, t.c), m: monoMul(s.m, t.m) }))));
export const pscale = (a: Poly, k: Rat | number): Poly => norm(a.map((t) => ({ c: qmul(t.c, typeof k === 'number' ? Q(k) : k), m: t.m })));
export const ppow = (a: Poly, n: number): Poly => {
  let r: Poly = pc(1);
  for (let i = 0; i < n; i++) r = pmul(r, a);
  return r;
};
export const peq = (a: Poly, b: Poly): boolean => psub(a, b).length === 0;
/** 単項式でわる。割り切れない文字があれば null */
export function pdivMono(a: Poly, d: PT): Poly | null {
  const out = a.map((t) => ({ c: qdiv(t.c, d.c), m: monoMul(t.m, d.m, -1) }));
  return out.some((t) => Object.values(t.m).some((n) => n < 0)) ? null : norm(out);
}
/** 1つの文字の多項式として、次数 n の係数（ほかの文字は無いものとする） */
export const coefOf = (a: Poly, v: string, n: number): Rat => a.find((t) => monoKey(t.m) === (n ? v + n : ''))?.c ?? Q0;
export const pdeg = (a: Poly, v?: string): number => Math.max(0, ...a.map((t) => (v ? (t.m[v] ?? 0) : monoDeg(t.m))));
export const pvars = (a: Poly): string[] => [...new Set(a.flatMap((t) => Object.keys(t.m)))].sort();
export const pval = (a: Poly, env: Record<string, Rat>): Rat =>
  a.reduce((s, t) => {
    let v = t.c;
    for (const k of Object.keys(t.m)) for (let i = 0; i < t.m[k]; i++) v = qmul(v, env[k]);
    return qadd(s, v);
  }, Q0);
export const pnum = (a: Poly, env: Record<string, number>): number =>
  a.reduce((s, t) => s + qnum(t.c) * Object.keys(t.m).reduce((p, k) => p * (k === 'π' ? Math.PI : env[k]) ** t.m[k], 1), 0);

/** 1つの項 → 記法。lead が false なら + も書く */
export const ptMx = (t: PT, lead: boolean = true, dec: boolean = false): string => coefMx(t.c, monoMx(t.m), lead, dec);
/** 多項式 → 記法（x^2+5x+6） */
export const pMxs = (a: Poly, dec: boolean = false): string => (a.length ? a.map((t, i) => ptMx(t, i === 0, dec)).join('') : '0');

/** 打った式 → 多項式。文字でわる形など、多項式にならないものは UserError */
export function toPoly(e: E): Poly {
  switch (e.k) {
    case 'n':
      return pc(e.v);
    case 'v':
      return pv(e.v);
    case '(':
      return toPoly(e.e);
    case '+':
      return e.a.reduce<Poly>((s, t) => (t.s < 0 ? psub(s, toPoly(t.e)) : padd(s, toPoly(t.e))), []);
    case '^':
      return ppow(toPoly(e.b), expOf(e.n, 6));
    case '/': {
      const d = toPoly(e.d);
      return divPoly(toPoly(e.n), d);
    }
    case '*': {
      /* 12ab÷3a×2b のように、途中で文字の指数が負になっても、最後に消えればよい */
      let num: Poly = pc(1);
      let den: PT = { c: Q1, m: {} };
      for (const t of e.a) {
        const p = toPoly(t.e);
        if (t.o !== '/') {
          num = pmul(num, p);
          continue;
        }
        if (!p.length) throw new UserError('0 でわることはできません。わる数を、0 でない数にしてください');
        if (p.length > 1) throw new UserError('項が2つ以上ある式でわる計算は、まだあつかえません。わる式を、1つの項にしてください');
        den = { c: qmul(den.c, p[0].c), m: monoMul(den.m, p[0].m) };
      }
      return divPoly(num, [den]);
    }
    case 'q':
      throw new UserError('√ のある式は、ここではあつかえません。√ の無い式を入れてください');
  }
}
function divPoly(n: Poly, d: Poly): Poly {
  if (!d.length) throw new UserError('分母が 0 です。分母を、0 でない数にしてください');
  if (d.length > 1) throw new UserError('分母に、項が2つ以上ある式は、まだあつかえません。分母を、1つの項にしてください');
  const r = pdivMono(n, d[0]);
  if (!r) throw new UserError('わり切れずに、分母に文字が残ります。答えの分母に文字が残らない式を入れてください');
  return r;
}
/** 数だけの式か */
export const isNum = (e: E): boolean => varsOf(e).length === 0;
export { evalQ, qeq };
