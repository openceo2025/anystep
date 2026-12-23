/* この単元の「型」1つぶんの形と、どの型でも使う小さな道具。
 * 型ごとの中身は、平方根の意味（s-sq.ts・s-tile.ts）、大小（s-cmp.ts・s-btw.ts）、およその値（s-apx.ts・s-log.ts）、
 * 数の分類（s-cls.ts・s-rep.ts）、近似値（s-err.ts・s-sig.ts）、応用（s-nat.ts・s-part.ts）に分けてある。 */
import { Q, qmul, type Rat } from '../../core/rational.ts';
import { UserError, type EdNode } from '../../core/step.ts';
import { ctr, eq, type Line } from '../../kit/line.ts';
import type { Tools } from '../../kit/rng.ts';
import type { Ask, Kind, KitSolution } from '../../kit/theme.ts';
import { nodesStr, rExpr, rNum, type NumOpt, type Vals } from '../../kit/vals.ts';
import { unpar } from '../../math/ast.ts';
import { mWidth, mx } from '../../math/m.ts';
import { nMx, qnum } from '../../math/num.ts';
import { rnum, toRad } from '../../math/radical.ts';

export interface Part<P> {
  kind: Kind;
  /** 1問つくる。lv は 1〜4 */
  make: (t: Tools, lv: number) => Vals;
  read: (v: Vals) => P;
  /** タイトルと共有の文（ただの文字） */
  text: (p: P) => string;
  ask: (p: P) => Ask;
  start: (p: P) => string;
  solve: (p: P) => KitSolution;
}
/** いろいろな型を、1つのならびに入れるため */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnyPart = Part<any>;

/** 打った数。dec は「小数で打った」（見せるときも小数で書く） */
export interface N {
  q: Rat;
  dec: boolean;
  /** 記法 */
  s: string;
}
export const numOf = (q: Rat, dec: boolean = false): N => ({ q, dec, s: nMx(q, dec) });
export function readN(a: readonly EdNode[], name: string, o: NumOpt = {}): N {
  const q = rNum(a, name, o);
  const dec = JSON.stringify(a).includes('"."');
  if (q.d > 10000 || Math.abs(q.n) > 1e7) throw new UserError(`${name}のけた数が多すぎます。もう少し短い数にしてください`);
  return numOf(q, dec);
}

/** 整数の平方根（ちょうどでなければ null） */
export function isqrt(n: number): number | null {
  if (n < 0) return null;
  const r = Math.round(Math.sqrt(n));
  return r * r === n ? r : null;
}
/** 有理数の平方根（ちょうどでなければ null） */
export function qsqrt(q: Rat): Rat | null {
  const a = isqrt(q.n),
    b = isqrt(q.d);
  return a === null || b === null ? null : Q(a, b);
}
export const qsq = (q: Rat): Rat => qmul(q, q);
/** 終わる小数で書けるか（分母が 2 と 5 だけ） */
export const finite = (q: Rat): boolean => {
  let d = q.d;
  while (d % 2 === 0) d /= 2;
  while (d % 5 === 0) d /= 5;
  return d === 1;
};
/** 数を小数の文字で。終わらないときは k けたまで（≒ をつけるのは使う側） */
export const decS = (q: Rat, k: number = 2): string => (finite(q) ? String(Number(qnum(q).toFixed(8))) : qnum(q).toFixed(k)).replace('-', '−');
/** 浮動小数を、けたの多い尾を落として書く */
export const flo = (v: number, k: number = 6): string => String(Number(v.toFixed(k))).replace('-', '−');

/** 大小をくらべる数：±c√n、有理数、π。 */
export interface Real {
  /** 打ったとおりの記法 */
  s: string;
  sg: -1 | 0 | 1;
  /** 2乗した数（π は null） */
  sq: Rat | null;
  /** およその大きさ */
  v: number;
  /** √ がついた形で打ったか */
  root: boolean;
  /** √ の外の数（√7 なら 1）。root のときだけ使う */
  c: Rat;
  /** √ の中の数（打ったまま）。√2/3 のような分数の形では、2乗した数 */
  in: Rat | null;
  /** 分数の形（√2/3・2/√3）のとき：√ を見ないで読んだ大きさ（よくあるまちがいの順番に使う） */
  nv?: number;
  /** 有理数なら、その値 */
  q: Rat | null;
  dec: boolean;
}
/** 数を1つ、実数として読む（√・分数・小数・負の数・π） */
export function readReal(a: readonly EdNode[], name: string, o: { pi?: boolean } = {}): Real {
  if (!a.length) throw new UserError(`${name}が空です`);
  const s = nodesStr(a);
  if (s === 'π' || s === '-π') {
    if (!o.pi) throw new UserError(`${name}には、π は使えません`);
    const sg = s[0] === '-' ? -1 : 1;
    return { s, sg, sq: null, v: sg * Math.PI, root: false, c: Q(1), in: null, q: null, dec: false };
  }
  if (s.includes('π')) throw new UserError(o.pi ? `${name}の π は、π か −π だけで入れてください（2π のような形は使えません）` : `${name}には、π は使えません`);
  const e = rExpr(a, name, { root: true });
  let r;
  try {
    r = toRad(e);
  } catch (x) {
    if (x instanceof UserError && /√\{?-/.test(s)) throw new UserError(`${name}の √ の中が、負の数になっています。0 以上の数にしてください`);
    throw x;
  }
  if (r.length > 1) throw new UserError(`${name}には、√5 や 3、2√3 のように、項が1つの数を入れてください`);
  const v = rnum(r);
  const t = r[0] ?? { c: Q(0), n: 1 };
  const root = s.includes('√');
  /* 見た目を打ったとおりに残せるのは「符号・外の数・√(数)」の形だけ。ほかは、計算した形にしてもらう */
  const m = /^\(?(-?)(\d*)√\{(\d+(?:\.\d+)?|\[\d+\/\d+\])\}\)?$/.exec(s);
  /* √2/3・2/√3 のような、分数の形 */
  const fm = /^\(?-?\[(\d*)(?:√\{(\d+)\})?\/(\d*)(?:√\{(\d+)\})?\]\)?$/.exec(s);
  if (root && !m && !fm) throw new UserError(`${name}は、√5、−√5、2√3、√2/3 のような形で入れてください`);
  if (!root && !/^[-()\d.[\]/]+$/.test(s)) throw new UserError(`${name}は、計算した1つの数で入れてください`);
  const q = t.n === 1 ? t.c : null;
  if (Math.abs(v) > 1000) throw new UserError(`${name}が大きすぎます。1000 以下の数にしてください`);
  if (t.c.d > 1000) throw new UserError(`${name}のけた数が多すぎます。もう少し短い数にしてください`);
  const dec = s.includes('.');
  let inn: Rat | null = null;
  if (m) {
    const f = /^\[(\d+)\/(\d+)\]$/.exec(m[3]);
    inn = f ? Q(Number(f[1]), Number(f[2])) : Q(Math.round(Number(m[3]) * 10000), 10000);
  }
  const sq = qmul(qmul(t.c, t.c), Q(t.n));
  if (root && fm) inn = sq;
  const at = (i: number): number => Number(fm![i] || 1) * Number(fm![i + 1] || 1);
  return {
    s: root ? s.replace(/^\((.*)\)$/, '$1') : nMx(q!, dec),
    sg: v > 0 ? 1 : v < 0 ? -1 : 0,
    sq,
    v,
    ...(root && fm ? { nv: at(1) / at(3) } : {}),
    root,
    c: m ? Q(m[2] === '' ? 1 : Number(m[2])) : Q(1),
    in: inn,
    q,
    dec,
  };
}
/** 欄を「,」で分ける（かっこや分数の中は切らない） */
export function splitComma(a: readonly EdNode[], name: string, min: number, max: number): EdNode[][] {
  if (!a.length) throw new UserError(`${name}が空です`);
  const out: EdNode[][] = [[]];
  for (const n of a) {
    if (n.t === 'c' && n.v === ',') out.push([]);
    else out[out.length - 1].push(n);
  }
  if (out.length > 1 && !out[out.length - 1].length) out.pop();
  if (out.some((x) => !x.length)) throw new UserError(`${name}の「,」が続いています`);
  if (out.length < min) throw new UserError(`${name}は、${min}個以上入れてください（「,」で区切ります）`);
  if (out.length > max) throw new UserError(`${name}は、${max}個までにしてください`);
  return out;
}
export { unpar };

/** 数のならび。「、」で区切って、1つの式にする */
export const listMx = (a: readonly string[]): string => a.join('"、"');
/** 「180−4n ＝ 169、144、…」のような、左がわ ＝ 数のならび。1行に入らないときは、2行め・3行めへ続ける */
export function listLines(head: string, a: readonly string[], most: number = 21): Line[] {
  const w = (s: string): number => mWidth(mx(s));
  if (w(`${head}=${listMx(a)}`) <= most) return [ctr(`${head}=${listMx(a)}`)];
  const rows: string[][] = [[]];
  for (const x of a) {
    const row = rows[rows.length - 1];
    if (row.length && w(`${listMx([...row, x])}"、"`) > most - w(head) - 1.5) rows.push([x]);
    else row.push(x);
  }
  return rows.map((r, i) => eq(i ? '' : head, listMx(r) + (i < rows.length - 1 ? '"、"' : ''), i ? '' : '='));
}
/** 答えの欄の数のならび。1つの式のままだと折り返せずに、画面からはみ出すので、区切りの所で式を分ける */
export const wrapMx = (s: string): string => `$${s.replaceAll('"、"', '$、$').replaceAll('"、…、"', '$、…、$')}$`;
/** 文章の中の数のならび：$1$、$2$、$3$。多いときは、まん中を … にする */
export const listTx = (a: readonly (string | number)[], most: number = 10): string => {
  const s = a.map((x) => `$${typeof x === 'number' ? nMx(x) : x}$`);
  return s.length <= most ? s.join('、') : `${s.slice(0, 3).join('、')}、…、${s[s.length - 1]}`;
};
/** 2乗の形に、色をつけて書く（7 なら 7²、√5 なら (√5)²） */
export const sqPen = (s: string, pen: 'a' | 'e'): string => (/^\d+(\.\d+)?$/.test(s) ? `#${pen}{${s}}^2` : `(#${pen}{${s}})^2`);
/** 2乗の記法。整数・小数はそのまま、ほかは（ ）に入れる */
export const sqOf = (s: string): string => (/^\d+(\.\d+)?$/.test(s) ? `${s}^2` : `(${s})^2`);

/** 「3 から 7 まで」。1つだけなら「3 だけ」 */
export const spanTx = (a: number, b: number): string => (a > b ? '1つも無い' : a === b ? `$${nMx(a)}$ だけ` : `$${nMx(a)}$ から $${nMx(b)}$ まで`);
/** 「3 と 4 の間」のまちがいの選択肢。その間に v が入ってしまうもの（正しいことになるもの）は出さない */
export const between = (v: number, a: number, b: number, say: string): [string, string] | null => (a < v && v < b ? null : [`$${nMx(a)}$ と $${nMx(b)}$ の間`, say]);

/** 素因数分解 [素数, 個数] */
export function factor(n: number): [number, number][] {
  const out: [number, number][] = [];
  for (let p = 2; p * p <= n; p++) {
    let k = 0;
    while (n % p === 0) {
      n /= p;
      k++;
    }
    if (k) out.push([p, k]);
  }
  if (n > 1) out.push([n, 1]);
  return out;
}
/** 素因数分解の記法 2^3×5 */
export const factorMx = (n: number): string => (n === 1 ? '1' : factor(n).map(([p, k]) => (k === 1 ? `${p}` : `${p}^{${k}}`)).join('×'));

/** 位の名前。10^e の位 */
export function placeName(e: number): string {
  if (e < 0) return `小数第${-e}位`;
  return ['一', '十', '百', '千', '一万', '十万', '百万', '千万', '一億', '十億', '百億', '千億'][e] + 'の位';
}
/** 循環小数の点（くり返す所の印）をつけた数字。root.css で、上に点をかく。
 *  見えない文字（U+200B）は、読みくらべのとき「点のある数字」と「ない数字」を別のものとして見分けるため */
export const dotD = (d: string): string => `#k{'${d}\u200b'}`;
/** くり返す所のはじめと終わりに点をつけた、循環小数の記法 */
export const cycMx = (int: string, pre: string, cyc: string): string => `${int}'.'${pre ? `'${pre}'` : ''}${cyc.length === 1 ? dotD(cyc) : `${dotD(cyc[0])}${cyc.length > 2 ? `'${cyc.slice(1, -1)}'` : ''}${dotD(cyc[cyc.length - 1])}`}`;
/** 0.1212… の記法（少なくとも least けた出す） */
export const longMx = (int: string, pre: string, cyc: string, least: number = 4): string => {
  let s = pre + cyc + cyc;
  while (s.length < Math.max(least, pre.length + 2)) s += cyc;
  return `${int}.${s}…`;
};
/** 打ったままの数字のならび（2.30 の、終わりの 0 も残す） */
export const nMxS = (a: readonly EdNode[]): string => nodesStr(a);
