/* 円とおうぎ形（中1）の、問題の型と、数・π・式の書き方。
 *
 * この単元の量は「有理数」「有理数 × π」「その2つの和（2π+12 など）」のどれか。
 * π は最後まで π のまま書く（中1 の約束）ので、3.14 にはしないで { p: π の係数, k: 数の部分 } の組で持つ。 */
import { gcd, Q, Q0, qadd, qdiv, qeq, qmul, qneg, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import type { Scene } from '../../figure/scene.ts';
import { choose, type Builder } from '../../kit/build.ts';
import { eq, type Line } from '../../kit/line.ts';
import type { Ask, Kind, KitSolution, Quiz } from '../../kit/theme.ts';
import { nodesStr, rExpr, rNum, rOpt, type Vals } from '../../kit/vals.ts';
import { toPoly } from '../../math/poly.ts';
import { coefMx, nMx, nTxt, qnum } from '../../math/num.ts';

/** 1つの入力の型。読む・問題文・図・解き方を、型ごとに1か所にまとめる */
export interface Def<T = any> {
  kind: Omit<Kind, 'preview'>;
  read: (v: Vals) => T;
  /** タイトルと共有の文（ただの文字） */
  text: (d: T) => string;
  ask: (d: T) => Ask;
  start: (d: T) => string;
  /** 問題の図。入力中の図にも使う。打った数の文字は、id を i0・i1・i2 にする（空の欄は「？」にして見せる） */
  fig: (d: T) => Scene;
  solve: (d: T) => KitSolution;
}
/** 読みとった問題 */
export interface P {
  k: string;
  d: unknown;
}

export const no = (m: string): UserError => new UserError(m);

/** まちがいの選択肢と、えらんだ人への一言 */
export type Ng = [a: string, why: string];

/* ---- 数の書き方 ---- */

export const half = (a: Rat): Rat => qdiv(a, Q(2));
export const dbl = (a: Rat): Rat => qmul(a, Q(2));
export const sq = (a: Rat): Rat => qmul(a, a);
export const R360 = Q(360);

/** 数を、記法・文章・ただの文字にする。dec は、割り切れるとき小数で書くか（小数で打たれた問題は、答えも小数で書く） */
export class Fm {
  readonly dec: boolean;
  constructor(dec: boolean) {
    this.dec = dec;
  }
  /** 数（記法） */
  n = (v: Rat | number): string => nMx(v, this.dec);
  /** c × π（記法。1π は π と書く） */
  pi = (c: Rat | number): string => coefMx(c, 'π', true, this.dec);
  /** 2乗。分数のときは、かっこをつける */
  sq = (v: Rat): string => (this.n(v).startsWith('[') ? `(${this.n(v)})^2` : `${this.n(v)}^2`);
  /** ただの文字（タイトル用） */
  t = (v: Rat | number): string => nTxt(v, this.dec);
  tpi = (c: Rat): string => (qeq(c, Q(1)) ? 'π' : `${this.t(c)}π`);
}
/** 小数で打たれた欄が1つでもあるか */
export const decOf = (v: Vals): boolean => v.f.some((a) => nodesStr(a).includes('.'));

/** π の係数と、数の部分の組 */
export interface Qp {
  p: Rat;
  k: Rat;
}
export const qp = (p: Rat | number, k: Rat | number = 0): Qp => ({ p: typeof p === 'number' ? Q(p) : p, k: typeof k === 'number' ? Q(k) : k });
export const qpNum = (a: Qp): number => qnum(a.p) * Math.PI + qnum(a.k);
/** 2π+12、100−25π、50π−100 のように書く。kFirst なら、数のほうを先に書く */
export function qpMx(a: Qp, f: Fm, kFirst = false): string {
  if (a.p.n === 0) return f.n(a.k);
  if (a.k.n === 0) return f.pi(a.p);
  const s = (c: Rat, w: (v: Rat) => string, lead: boolean): string => (c.n < 0 ? `-${w(qneg(c))}` : `${lead ? '' : '+'}${w(c)}`);
  return kFirst ? s(a.k, f.n, true) + s(a.p, f.pi, false) : s(a.p, f.pi, true) + s(a.k, f.n, false);
}
export const CM = "'cm'";
export const CM2 = "'cm'^2";

/* ---- 欄を読む ---- */

export const rLen = (v: Vals, i: number, name: string): Rat => rNum(v.f[i], name, { pos: true, max: 1000 });
/** 中心角。0° より大きく 360° より小さい */
export function rDeg(v: Vals, i: number, name = '中心角'): Rat {
  const a = rNum(v.f[i], name, { pos: true });
  if (qeq(a, R360)) throw no(`${name}が 360° だと、おうぎ形ではなく円になります。360 より小さい数にしてください`);
  if (qnum(a) > 360) throw no(`${name}が 360° をこえています。360 より小さい数にしてください`);
  return a;
}
/** 4π のように、π のついた量を読む。返すのは π の係数 */
export const rPi = (v: Vals, i: number, name: string): Rat => rAmt(v, i, name, false).c;
/** free が true なら、π のつかない量（弧の長さ 6cm など）もそのまま受ける。くらべるだけの問題では、π が無くても解ける */
export function rAmt(v: Vals, i: number, name: string, free: boolean): { c: Rat; pi: boolean } {
  const a = v.f[i];
  if (!a.length) throw no(`${name}が空です`);
  const p = toPoly(rExpr(a, name, { vars: 'π' }));
  /* 0π や 3π−3π は、文字式にすると項がなくなる */
  if (!p.length) throw no(`${name}は、0 より大きい数にしてください`);
  if (p.length !== 1 || (p[0].m['π'] ?? 0) > 1) throw no(`${name}には、4π のような数を1つだけ入れてください`);
  if (p[0].c.n <= 0) throw no(`${name}は、0 より大きい数にしてください`);
  const pi = !!p[0].m['π'];
  if (!pi && !free) throw no(`${name}には、π をつけてください。4π のように打てます`);
  if (qnum(p[0].c) > 1e5) throw no(`${name}が大きすぎます。もう少し小さい数にしてください`);
  return { c: p[0].c, pi };
}
export { rOpt };
/** 欄の形 */
export const LEN = (name: string): Kind['f'][number] => ({ name, ops: '.', size: 's' });
export const PI = (name: string): Kind['f'][number] => ({ name, keys: ['π', 'frac'], ops: '.', size: 'm' });

/** 2回かけると a になる正の数。きりのよい数でなければ null（平方根は中3 で習う） */
export function rootOf(a: Rat): Rat | null {
  const n = Math.round(Math.sqrt(a.n)),
    d = Math.round(Math.sqrt(a.d));
  return n * n === a.n && d * d === a.d ? Q(n, d) : null;
}

/* ---- 途中式 ---- */

/** 式に置く、かけ算の数1つ */
export interface Fac {
  v: Rat;
  /** うしろに π をつける（2π など） */
  pi?: boolean;
  pen?: string;
}
const wrap = (pen: string | undefined, s: string): string => (pen ? `#${pen}{${s}}` : s);
export const facMx = (x: Fac, f: Fm): string => wrap(x.pen, x.pi ? f.pi(x.v) : f.n(x.v));
/** 分数。上の数だけ色をつけられる */
export const frMx = (v: Rat): string => (v.d === 1 ? `${v.n}` : `[${v.n}/${v.d}]`);

/** 数のならび × 分数 の、約分の線を引いた形。約分する所が無ければ null */
export function cutMx(fs: readonly Fac[], fr: Rat, f: Fm): string | null {
  let d = fr.d,
    any = false;
  const out = fs.map((x) => {
    if (x.v.d !== 1 || d === 1) return facMx(x, f);
    const g = gcd(x.v.n, d);
    if (g === 1) return facMx(x, f);
    any = true;
    d /= g;
    return wrap(x.pen, `~{${x.v.n}}{${x.v.n / g}}${x.pi ? 'π' : ''}`);
  });
  return any ? `${out.join('×')}×[${fr.n}/~{${fr.d}}{${d}}]` : null;
}
export const prod = (fs: readonly (Fac | Rat)[]): Rat => fs.reduce<Rat>((s, x) => qmul(s, 'v' in x ? x.v : x), Q(1));

/** 「数のならび × 分数」を計算する行を足す（約分 → 答え）。π の係数を返す */
export function mulRows(b: Builder, L: string, fs: readonly Fac[], fr: Rat | null, f: Fm, o: { cutFig?: Scene; end: { desc: string; label?: string; fig?: Scene; tween?: (t: number) => Scene; ms?: number }; post?: string }): Rat {
  const r = prod(fr ? [...fs, fr] : fs);
  const cut = fr ? cutMx(fs, fr, f) : null;
  if (cut) b.step(eq(L, cut), { label: '約分する', desc: `$${frMx(fr!)}$ の下の数と、かける数を約分する` });
  b.step(eq(L, f.pi(r) + (o.post ?? '')), { label: '計算する', ...o.end });
  return r;
}
export const line2 = (L: string, R: string): Line => eq(L, R);

/* ---- やってみるの問い ---- */

/** 記法の式の、だいたいの値（π もふくむ）。計算できないものは null */
export function valOf(s: string): number | null {
  const t = s
    .replace(/^\$|\$$/g, '')
    .replace(/'[^']*'(\^2)?/g, '')
    .replace(/#[a-g]\{([^{}]*)\}/g, '$1')
    .replace(/[°{}]/g, (c) => (c === '{' ? '(' : c === '}' ? ')' : ''))
    .replace(/\[([^[\]/]+)\/([^[\]/]+)\]/g, '(($1)/($2))')
    .replace(/−/g, '-');
  if (!/^[\d.π+\-×÷()/^ ]+$/.test(t)) return null;
  const js = t
    .replace(/\^\(?2\)?/g, '**2')
    .replace(/(\d|\))(?=[π(])/g, '$1×')
    .replace(/π(?=[\d(])/g, 'π×')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/π/g, 'Math.PI');
  return calcStr(js);
}
/** かけ算・わり算・たし算・ひき算・2乗だけの式を計算する（選択肢が、正解と同じ値でないかを見るため） */
function calcStr(s: string): number | null {
  const tk = s.match(/Math\.PI|\*\*|\d+(?:\.\d+)?|[+\-*/()]/g) ?? [];
  let i = 0;
  const atom = (): number => {
    const t = tk[i++];
    let v: number;
    if (t === '(') {
      v = sum();
      i++;
    } else if (t === '-') return -atom();
    else v = t === 'Math.PI' ? Math.PI : Number(t);
    while (tk[i] === '**') {
      i++;
      v = v ** Number(tk[i++]);
    }
    return v;
  };
  const mul = (): number => {
    let v = atom();
    while (tk[i] === '*' || tk[i] === '/') v = tk[i++] === '*' ? v * atom() : v / atom();
    return v;
  };
  const sum = (): number => {
    let v = mul();
    while (tk[i] === '+' || tk[i] === '-') v = tk[i++] === '+' ? v + mul() : v - mul();
    return v;
  };
  const v = sum();
  return Number.isFinite(v) ? v : null;
}
const sameVal = (a: string, b: string): boolean => {
  const x = valOf(a),
    y = valOf(b);
  return x !== null && y !== null && Math.abs(x - y) < 1e-9 * Math.max(1, Math.abs(x));
};
/** 式をえらぶ問い。正解と値が同じものは、まちがいに入れない */
export const ask = (q: string, ok: string, ng: readonly (Ng | null | undefined | false)[], good?: string): Quiz[] => choose(q, `$${ok}$`, ng.map((x) => (x ? [`$${x[0]}$`, x[1]] : x)), good, sameVal);
/** ことばをえらぶ問い */
export const askT = (q: string, ok: string, ng: readonly (Ng | null | undefined | false)[], good?: string): Quiz[] => choose(q, ok, ng, good);

/** だいたいの大きさ（π を 3.14 とみる）。小数第1位まで */
export const about = (v: number): string => `${Math.round(v * 10) / 10}`;
export const add2 = (a: Rat, b: Rat): Rat => qadd(a, b);
export const ZERO = Q0;
