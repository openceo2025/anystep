/* この単元の土台：問題の型（P）・数の書き方・よく使う計算の行。画面には依存しない。
 *
 * 体積や面積は「有理数」か「有理数 × π」のどちらかになる。π は最後まで π のまま書く（中1 の約束）ので、
 * 数は { c: 有理数, pi: π がつくか } の組（Qt）で持ち、3.14 にはしない。 */
import { UserError } from '../../core/step.ts';
import { sceneProblems, type Scene } from '../../figure/scene.ts';
import { Q, qadd, qdiv, qeq, qmul, qneg, qsub, type Rat } from '../../core/rational.ts';
import { steps, type Builder } from '../../kit/build.ts';
/* 半径 2 や 3 では、円周と面積、表面積と体積の式の値が、ぐうぜん等しくなる。正しい値になる「まちがい」は出さない */
import { chooseVal as choose } from '../../kit/value.ts';
import { calc, calc0, ctr, eq, lineMinWidth, say, type Line } from '../../kit/line.ts';
import { MAX_EM, MAX_ROWS } from '../../kit/lint.ts';
import type { KitSolution, Quiz } from '../../kit/theme.ts';
import { vals as kitVals, type Vals } from '../../kit/vals.ts';
import { coefMx, nMx, nTxt, qnum } from '../../math/num.ts';

export { Q, calc, calc0, choose, ctr, eq, qadd, qdiv, qeq, qmul, qneg, qnum, qsub, say, steps };
export type { Builder, Line, Quiz, Rat };

/* ---- 問題 ---- */

/** 求めるもの：v 体積、s 表面積、l 側面積 */
export type Want = 'v' | 's' | 'l';
export type RevShape = 'rect' | 'rtri' | 'semi' | 'quar' | 'trap' | 'trapb' | 'ell' | 'rectri' | 'dtri' | 'ring' | 'qrect' | 'qtri';
export type CombShape = 'tower' | 'bore' | 'pipe' | 'drop' | 'dome' | 'twin' | 'scoop';
export type P = {
  /** 小数で打った数があるか（あれば、答えもできるだけ小数で書く） */
  dec: boolean;
} & (
  | { k: 'box'; a: Rat; b: Rat; h: Rat; w: Want }
  | { k: 'tri'; a: Rat; h: Rat; p: Rat | null; q: Rat | null; H: Rat; w: 'v' | 's'; lie: boolean }
  | { k: 'trap'; a: Rat; c: Rat; h: Rat; p: Rat | null; q: Rat | null; H: Rat; w: 'v' | 's' }
  | { k: 'quad'; s: 'rhom' | 'para'; a: Rat; h: Rat; H: Rat }
  | { k: 'ell'; W: Rat; T: Rat; a: Rat; h: Rat; H: Rat; w: 'v' | 's' }
  | { k: 'stair'; W: Rat; T: Rat; n: number; H: Rat; w: 'v' | 's' }
  | { k: 'cyl'; r: Rat; d: boolean; h: Rat; w: Want }
  | { k: 'pie'; r: Rat; g: Rat; h: Rat; w: 'v' | 's' }
  | { k: 'area'; s: 'pri' | 'cone'; S: Qt; h: Rat }
  | { k: 'house'; a: Rat; h: Rat; t: Rat | null; l: Rat | null; w: 'v' | 's' }
  | { k: 'pyr'; a: Rat; h: Rat | null; l: Rat | null; w: Want }
  | { k: 'tpyr'; a: Rat; h: Rat; H: Rat | null; l: Rat | null; w: Want }
  | { k: 'cone'; r: Rat; d: boolean; h: Rat | null; l: Rat | null; w: Want }
  | { k: 'fan'; r: Rat; l: Rat; w: 'ang' | 'l' | 's' }
  | { k: 'fan2'; l: Rat; g: Rat; w: 'r' | 'l' | 's' }
  | { k: 'ball'; r: Rat; d: boolean; half: boolean; w: 'v' | 's' }
  | { k: 'fit'; r: Rat; w: 'v' | 's' | 'gap' }
  | { k: 'ratio'; s1: 'cyl' | 'cone'; r1: Rat; h1: Rat; s2: 'cyl' | 'cone'; r2: Rat; h2: Rat }
  | { k: 'proj'; f: 'rect' | 'tri'; t: 'circ' | 'quad' | 'tri'; w: Rat; h: Rat; d: Rat }
  | { k: 'rev'; s: RevShape; x: (Rat | null)[]; w: 'v' | 's' }
  | { k: 'comb'; s: CombShape; x: (Rat | null)[]; w: 'v' | 's' }
  | { k: 'frus'; R: Rat; H: Rat; L: Rat | null; r: Rat; h: Rat; l: Rat | null; w: 'v' | 's' }
  | { k: 'cut'; a: Rat; b: Rat; h: Rat; x: Rat; y: Rat; z: Rat; w: 'cut' | 'rest' }
  | { k: 'fold'; a: Rat; w: 'v' | 's' | 'h' }
  | { k: 'slant'; r: Rat; a: Rat; b: Rat }
  | { k: 'wedge'; a: Rat; b: Rat; H: Rat; p: Rat; q: Rat; w: 'cut' | 'rest' }
  | { k: 'octa'; a: Rat }
  | { k: 'back'; s: 'cyl' | 'cone'; g: 'v' | 'l' | 's'; r: Rat; G: Qt }
  | { k: 'backr'; s: BackR; G: Qt; h: Rat | null }
  | { k: 'backp'; s: 'pri' | 'pyr'; g: 'S' | 'sq'; a: Rat; V: Rat }
  | { k: 'water'; s: 'box' | 'cyl'; a: Rat; b: Rat | null; V: Qt }
  | { k: 'tilt'; s: 'wedge' | 'trap' | 'tetra'; a: Rat; b: Rat; h: Rat; x: Rat | null; w: 'v' | 'd' }
  | { k: 'pour'; f: 'cone' | 'cyl' | 'half'; r: Rat; h: Rat | null; t: 'cyl' | 'cube'; R: Rat }
  | { k: 'sink'; R: Rat; r: Rat; n: number }
  | { k: 'fill'; R: Rat; r: Rat; V: Qt }
  | { k: 'roll'; s: 'cone' | 'cup'; l: Rat; r: Rat; r2: Rat | null; w: 'n' | 'l' }
  | { k: 'join'; r1: Rat; r2: Rat; w: 'l' | 'a' }
);
export type BackR = 'cyl' | 'cone' | 'ball' | 'balls' | 'cyll' | 'conel';
export type Of<K extends P['k']> = Extract<P, { k: K }>;

/** 問題の値。小数は、人が打つのと同じ「2.5」の形にする（数のまま渡すと、分数の形になってしまう） */
export const vals = (k: string, f: readonly (string | number)[], o: readonly string[] = []): Vals => kitVals(k, f.map(String), o);

/* ---- 量（π がつくか、つかないか） ---- */

export interface Qt {
  c: Rat;
  pi: boolean;
}
export const qt = (c: Rat | number, pi: boolean = false): Qt => ({ c: typeof c === 'number' ? Q(c) : c, pi });
export const pi = (c: Rat | number): Qt => qt(c, true);
export const tAdd = (a: Qt, b: Qt): Qt => ({ c: qadd(a.c, b.c), pi: a.pi });
export const tSub = (a: Qt, b: Qt): Qt => ({ c: qsub(a.c, b.c), pi: a.pi });
export const tMul = (a: Qt, k: Rat): Qt => ({ c: qmul(a.c, k), pi: a.pi });
export const sq = (a: Rat): Rat => qmul(a, a);
export const half = (a: Rat): Rat => qdiv(a, Q(2));
export const dbl = (a: Rat): Rat => qmul(a, Q(2));
export const THIRD: Rat = Q(1, 3);

/* ---- 書き方 ---- */

export type Unit = 'cm' | 'cm2' | 'cm3';
const UNIT: Record<Unit, string> = { cm: "'cm'", cm2: "'cm'^2", cm3: "'cm'^3" };
/** 数を、記法・文章・ただの文字にする。dec は、割り切れるとき小数で書くか */
export class Fm {
  readonly dec: boolean;
  constructor(dec: boolean) {
    this.dec = dec;
  }
  /** 数（記法） */
  n = (v: Rat | number): string => nMx(v, this.dec);
  /** c × π（記法。1π は π と書く） */
  pi = (c: Rat | number): string => coefMx(c, 'π', true, this.dec);
  /** 量（記法） */
  q = (a: Qt): string => (a.pi ? this.pi(a.c) : this.n(a.c));
  /** 量と単位（記法）。例 12'cm'^3 */
  u = (a: Qt | Rat, u: Unit = 'cm'): string => ('pi' in a ? this.q(a) : this.n(a)) + UNIT[u];
  /** 文章の中の長さ。例「$3$ cm」 */
  t = (v: Rat): string => `$${this.n(v)}$ cm`;
  /** 文章の中の量と単位。例「$12'cm'^3$」 */
  tu = (a: Qt | Rat, u: Unit): string => `$${this.u(a, u)}$`;
  /** ただの文字（タイトル用） */
  p = (v: Rat): string => nTxt(v, this.dec);
  /** ただの文字の量 */
  pq = (a: Qt): string => (a.pi ? (qeq(a.c, Q(1)) ? 'π' : `${a.c.d === 1 || (this.dec && !nMx(a.c, true).startsWith('[')) ? this.p(a.c) : `${a.c.n}/${a.c.d} `}π`) : this.p(a.c));
}
/* ---- 約分 ---- */

/** [1/k] × A × B … の、約分した形。nums は整数の因数（pi つきは、うしろに π をつけて書く）。色も指定できる。
 *  約分する所が無ければ null */
export function cancel(k: number, fs: readonly { v: Rat; pi?: boolean; pen?: string }[], f: Fm): string | null {
  let d = k;
  const out: string[] = [];
  let any = false;
  for (const x of fs) {
    let s = x.pi ? f.pi(x.v) : f.n(x.v);
    if (x.v.d === 1 && d > 1) {
      const g = gcdN(x.v.n, d);
      if (g > 1) {
        any = true;
        const left = x.v.n / g;
        s = `~{${x.v.n}}{${left}}${x.pi ? 'π' : ''}`;
        d /= g;
      }
    }
    out.push(x.pen ? `#${x.pen}{${s}}` : s);
  }
  if (!any) return null;
  return `[1/~{${k}}{${d}}]×${out.join('×')}`;
}
export function gcdN(a: number, b: number): number {
  while (b) [a, b] = [b, a % b];
  return Math.abs(a) || 1;
}

/** 問題ごとに決まる番号（同じ問題なら、いつも同じ）。問いの種類を、問題によって変えるのに使う */
export const seedOf = (...v: readonly (Rat | number | null)[]): number => v.reduce<number>((s, x) => (s * 31 + (x === null ? 7 : typeof x === 'number' ? Math.round(x * 10) : x.n * 3 + x.d)) % 9973, 17);

/* ---- 途中の式や図が、画面に入るか ---- */

/** a÷b の書き方。ふつうは分数の形。どちらかに分数が入っていると、分数の中に分数がきて読みにくいので、÷ で書く */
export const per = (a: string, b: string): string => (/\[/.test(a + b) ? `${a}÷${b}` : `[${a}/${b}]`);
/** 「両辺を 12π でわる」。数が長くて名前に入らないときは、数を書かずに言う */
export const byLabel = (s: string): string => ([...s].length > 7 ? '両辺を、前についた数でわる' : `両辺を ${s} でわる`);
/** けた数の多い数や、細かい小数を入れると、途中の式や図の文字が、せまい画面に入りきらなくなる。そのときは、解かずに知らせる */
export function fits(sol: KitSolution): void {
  const long = (l: Line): boolean => lineMinWidth(l) > MAX_EM;
  const bad = sol.S.some(
    (s) =>
      s.lines.some(long) ||
      [...s.label].length > 18 ||
      s.why?.blocks.some((b) => 'lines' in b && (Array.isArray(b.lines) ? b.lines : [b.lines]).some(long)),
  );
  if (bad || sol.S.filter((s) => !s.mid).length > MAX_ROWS) throw new UserError('けた数が多くて、途中の式が画面に入りません。もう少し小さい数や、きりのよい数にしてください');
  const out = (f: Scene): boolean => sceneProblems(f).length > 0;
  if (sol.S.some((s) => (s.fig && out(s.fig)) || s.why?.blocks.some((b) => ('fig' in b ? out(b.fig) : 'play' in b ? b.play.some(out) : false)))) throw new UserError('図の中に、数や文字が入りきりません。けた数を少なくするか、長さどうしのちがいを小さくしてください');
}
