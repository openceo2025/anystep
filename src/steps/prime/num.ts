/* 整数の計算と、素因数分解した式の書き方。画面には依存しない。
 *
 * 素数には、どの図・どの式でも同じ色をつける（2 青、3 だいだい、5 緑、7 紫、11 赤）。
 * 色を見れば「どの素数のことか」が、図と式のあいだで、すぐにつながるように。 */
import type { Pen } from '../../figure/scene.ts';

/** 素数と指数の組。小さい素数から順 */
export type Fac = readonly (readonly [number, number])[];

/** 小さい素数から順にわっていく。2乗がのこりをこえたら、のこりは素数 */
export function factor(n: number): [number, number][] {
  const out: [number, number][] = [];
  let m = n;
  for (let p = 2; p * p <= m; p += p === 2 ? 1 : 2) {
    let e = 0;
    while (m % p === 0) {
      m /= p;
      e++;
    }
    if (e) out.push([p, e]);
  }
  if (m > 1) out.push([m, 1]);
  return out;
}
/** 素因数を、1つずつならべる（12 → 2, 2, 3） */
export const flat = (f: Fac): number[] => f.flatMap(([p, e]) => Array.from({ length: e }, () => p));
export const product = (a: readonly number[]): number => a.reduce((x, y) => x * y, 1);
export const isPrime = (n: number): boolean => n > 1 && factor(n)[0][0] === n;
export const primesTo = (n: number): number[] => Array.from({ length: Math.max(0, n - 1) }, (_, i) => i + 2).filter(isPrime);
/** 2乗が n をこえない素数（素数かどうかを調べるときに、ためす数） */
export const testPrimes = (n: number): number[] => primesTo(Math.floor(Math.sqrt(n) + 1e-9));
export const nextPrime = (p: number): number => {
  let q = p + 1;
  while (!isPrime(q)) q++;
  return q;
};
/** 約数（小さい順） */
export function divisors(n: number): number[] {
  const lo: number[] = [],
    hi: number[] = [];
  for (let i = 1; i * i <= n; i++)
    if (n % i === 0) {
      lo.push(i);
      if (i * i !== n) hi.unshift(n / i);
    }
  return [...lo, ...hi];
}
/** その素数の指数（無ければ 0） */
export const expOf = (f: Fac, p: number): number => f.find((x) => x[0] === p)?.[1] ?? 0;
/** いくつかの数に出てくる素数（小さい順） */
export const primesOf = (fs: readonly Fac[]): number[] => [...new Set(fs.flatMap((f) => f.map((x) => x[0])))].sort((a, b) => a - b);

const gcd2 = (a: number, b: number): number => (b ? gcd2(b, a % b) : a);
export const gcdAll = (a: readonly number[]): number => a.reduce((x, y) => gcd2(x, y));
export const lcmAll = (a: readonly number[]): number => a.reduce((x, y) => (x / gcd2(x, y)) * y);

/* ---- 色 ---- */

const FIX: Record<number, Pen> = { 2: 'a', 3: 'b', 5: 'c', 7: 'd', 11: 'e' };
export type Pens = (p: number) => Pen;
/** 問題に出てくる素数 → 色。13 からの素数は、あいている色を順に使う */
export function pensFor(ps: readonly number[]): Pens {
  const used = new Set(ps.filter((p) => FIX[p]).map((p) => FIX[p]));
  const rest = (['d', 'e', 'c', 'b', 'a'] as Pen[]).filter((c) => !used.has(c));
  const m = new Map<number, Pen>();
  for (const p of ps) m.set(p, FIX[p] ?? rest.shift() ?? 'k');
  return (p) => m.get(p) ?? FIX[p] ?? 'k';
}

/* ---- 式 ---- */

const pw = (p: number, e: number): string => (e === 1 ? `${p}` : `${p}^${e < 10 ? e : `{${e}}`}`);
/** 1つの素数の累乗。pen を渡すと色つき */
export const powMx = (p: number, e: number, pen?: Pens): string => (pen ? `#${pen(p)}{${pw(p, e)}}` : pw(p, e));
/** 2^3×3^2×5 の形。pen を渡すと色つき */
export const facMx = (f: Fac, pen?: Pens): string => {
  const g = f.filter((x) => x[1] > 0);
  return g.length ? g.map(([p, e]) => powMx(p, e, pen)).join('×') : '1';
};
/** 2×2×2×3 の形 */
export const flatMx = (ps: readonly number[], pen?: Pens): string => (ps.length ? ps.map((p) => (pen ? `#${pen(p)}{${p}}` : `${p}`)).join('×') : '1');
/** 「2、3、5」のようにならべる（文の中） */
export const listMx = (a: readonly number[]): string => a.map((x) => `$${x}$`).join('、');
/** 長いならびは、はじめと終わりだけ */
export const listShort = (a: readonly number[], max: number = 6): string => (a.length <= max ? listMx(a) : `${listMx(a.slice(0, max - 2))}、…、$${a[a.length - 1]}$`);
export const andMx = (a: readonly number[]): string => a.map((x) => `$${x}$`).join(' と ');

/* ---- わりきれるかの見分け方 ---- */

export const digits = (n: number): number[] => [...String(n)].map(Number);
export const digitSum = (n: number): number => digits(n).reduce((a, b) => a + b, 0);
/** その素数でわれる・われないの、手がかりの文 */
export function clue(n: number, p: number): string {
  const ok = n % p === 0,
    last = n % 10;
  if (n < p) return `$${n}$ は $${p}$ より小さいから、$${p}$ ではわりきれない`;
  if (p === 2) return ok ? `一の位が $${last}$ で偶数だから、$2$ でわりきれる` : `一の位が $${last}$ で奇数だから、$2$ ではわりきれない`;
  if (p === 5) return ok ? `一の位が $${last}$ だから、$5$ でわりきれる` : `一の位が $0$ でも $5$ でもないから、$5$ ではわりきれない`;
  if (p === 3 && n >= 10) {
    const s = `${digits(n).join('+')}=${digitSum(n)}`;
    return ok ? `位の数をぜんぶたすと $${s}$。$3$ の倍数だから、$3$ でわりきれる` : `位の数をぜんぶたすと $${s}$。$3$ の倍数でないから、$3$ ではわりきれない`;
  }
  return ok ? `$${n}÷${p}=${n / p}$ で、わりきれる` : `$${p}×${Math.floor(n / p)}=${p * Math.floor(n / p)}$ だから、$${p}$ でわると $${n % p}$ あまる`;
}

/** 選択肢が「見た目はちがうが、答えの数は同じ」か（35 枚 と 7×5=35（枚）、4÷2=2 と 4−2=2 など） */
export function sameNum(a: string, b: string): boolean {
  const last = (s: string): string | null => {
    const t = s.slice(s.lastIndexOf('=') + 1).match(/\d+/g);
    return t?.length === 1 && !/[×÷^+]/.test(s.slice(s.lastIndexOf('=') + 1)) ? t[0] : null;
  };
  /* 「2 だけ」「□ の倍数」のような、数の答えではない文は、くらべない */
  const word = /[ぁ-ん一-龠]/;
  const tail = (s: string): string => s.replace(/\$[^$]*\$/g, '').replace(/[（）()個枚回人 ]/g, '');
  if (word.test(tail(a)) || word.test(tail(b))) return false;
  const x = last(a);
  return x !== null && x === last(b);
}
/** 小さいほうから見て、とばした素数（p より前で、m をわりきれないもの） */
export const skipped = (from: number, p: number): number[] => primesTo(p - 1).filter((q) => q > from);
/** 「2、3 ではわりきれない。」（とばした素数が無ければ、何も書かない） */
export const skipText = (from: number, p: number): string => {
  const q = skipped(from, p);
  return q.length ? `${listShort(q, 5)} では${q.length > 1 ? 'どれも' : ''}わりきれない。` : '';
};
