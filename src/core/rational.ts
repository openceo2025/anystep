/* 有理数（分数）の計算。どのステップからも使える共通部品。DOM には依存しない。 */
import { UserError } from './step.ts';

export interface Rat {
  n: number;
  d: number;
}

export function gcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) {
    const t = a % b;
    a = b;
    b = t;
  }
  return a || 1;
}

export function lcm(a: number, b: number): number {
  return Math.abs(a * b) / gcd(a, b);
}

/** 約分ずみの有理数をつくる。分母はつねに正。
 *  JS の数は、およそ 9000兆（2^53）をこえると、下のけたを正しく表せない。だまってまちがった答えを出さないように、画面に出せる文で断る。 */
export function Q(n: number, d: number = 1): Rat {
  if (d < 0) {
    n = -n;
    d = -d;
  }
  if (Math.abs(n) > Number.MAX_SAFE_INTEGER || d > Number.MAX_SAFE_INTEGER) throw new UserError('計算のとちゅうの数が、大きくなりすぎます。もう少し小さい数か、小数のけたの少ない数にしてください');
  const g = gcd(n, d);
  return { n: n / g, d: d / g };
}

export const Q0: Rat = Q(0);
export const Q1: Rat = Q(1);

export const qadd = (a: Rat, b: Rat): Rat => Q(a.n * b.d + b.n * a.d, a.d * b.d);
export const qsub = (a: Rat, b: Rat): Rat => Q(a.n * b.d - b.n * a.d, a.d * b.d);
export const qmul = (a: Rat, b: Rat): Rat => Q(a.n * b.n, a.d * b.d);
export const qdiv = (a: Rat, b: Rat): Rat => Q(a.n * b.d, a.d * b.n);
export const qneg = (a: Rat): Rat => ({ n: -a.n, d: a.d });
export const qabs = (a: Rat): Rat => ({ n: Math.abs(a.n), d: a.d });
export const qint = (a: Rat): boolean => a.d === 1;
export const qeq = (a: Rat, b: Rat): boolean => a.n === b.n && a.d === b.d;

/** 小数で書くときに必要な桁数（0〜4）。有限小数で書けなければ -1。 */
export function qdecPlaces(a: Rat): number {
  for (let k = 0; k <= 4; k++) {
    if ((Math.abs(a.n) * Math.pow(10, k)) % a.d === 0) return k;
  }
  return -1;
}

/** "0.25" や "12" のような文字列から有理数をつくる。 */
export function qFromStr(s: string): Rat {
  const i = s.indexOf('.');
  if (i < 0) return Q(parseInt(s, 10));
  const k = s.length - i - 1;
  return Q(parseInt(s.replace('.', ''), 10) || 0, Math.pow(10, k));
}

export function qText(a: Rat): string {
  const s = a.n < 0 ? '−' : '';
  const m = qabs(a);
  return s + (m.d === 1 ? m.n : m.n + '/' + m.d);
}
