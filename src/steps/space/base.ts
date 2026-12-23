/* この単元のどの型も使うもの：型ごとの部品（Sub）の形、名前のならべ方、漢数字、頂点をえらぶ選択肢。
 *
 * 色のきまり（図・式・文で、いつも同じ）
 *   調べているもの（もとの辺・面・点）：青 a　　平行・底面・立面図の相手：緑 c　　交わる・垂直・側面：だいだい b
 *   ねじれの位置・答えの点・気をつける所：赤 e　　そのほかの面や頂点：紫 d */
import { UserError } from '../../core/step.ts';
import type { Scene } from '../../figure/scene.ts';
import type { Tools } from '../../kit/rng.ts';
import type { Ask, Kind, KitSolution, OptDef } from '../../kit/theme.ts';
import { rNum, type Vals } from '../../kit/vals.ts';
import type { Rat } from '../../core/rational.ts';
import type { Pen } from '../../math/m.ts';
import { nMx, qnum } from '../../math/num.ts';

/** 1つの型（入力の型1つに、読む・図・解く、が1組） */
export interface Sub<T> {
  kind: Omit<Kind, 'preview'>;
  read: (v: Vals) => T;
  /** 問題の図 */
  fig: (p: T) => Scene;
  text: (p: T) => string;
  ask: (p: T) => Ask;
  start: (p: T) => string;
  solve: (p: T) => KitSolution;
  /** まだ辺や点がえらべていないときの、入力の図（名前の入った立体だけ） */
  blank?: (v: Vals) => Scene | null;
  /** 出題 */
  make: (t: Tools) => Vals;
}
export type Ng = [string, string] | null | false | undefined;

/** 式を、文章の中に書く形にする */
export const M = (s: string | number): string => `$${s}$`;
export const col = (pen: Pen, s: string | number): string => `#${pen}{${s}}`;
/** 色をつけた式を、文章の中に書く */
export const C = (pen: Pen, s: string | number): string => `$#${pen}{${s}}$`;
/** 数（小数で書けるものは小数で） */
export const n$ = (q: Rat | number): string => nMx(q, true);
export const num = qnum;

/** 「$AB$、$CD$」のようにならべる。1つも無ければ「ない」 */
export const listJ = (a: readonly string[], pen?: Pen): string => (a.length ? a.map((s) => (pen ? C(pen, s) : M(s))).join('、') : 'ない');
/** 式の行の中に、名前をならべる */
export const listM = (a: readonly string[], pen?: Pen): string => (a.length ? a.map((s) => (pen ? col(pen, s) : s)).join(', ') : '"ない"');

const KAN = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
/** 1〜100 の漢数字 */
export function kanji(n: number): string {
  if (n === 100) return '百';
  const t = Math.floor(n / 10),
    o = n % 10;
  return (t > 1 ? KAN[t] : '') + (t ? '十' : '') + KAN[o];
}
/** 六角形・六角柱 など */
export const gon = (n: number): string => (n <= 100 ? `${kanji(n)}角形` : `${n}角形`);
export const reg = (n: number): string => (n === 4 ? '正方形' : `正${gon(n)}`);

/* ---- 選択肢 ---- */

const LET = [...'ABCDEFGHIJKLMNO'];
/** 頂点をえらぶ選択肢（A〜）。last を O にすると、角錐の頂点 O も入れる */
export const letters = (name: string, upTo: string, o: boolean = false): OptDef => ({
  name,
  items: [...LET.filter((c) => c <= upTo && c !== 'O'), ...(o ? ['O'] : [])].map((c) => ({ v: c.toLowerCase(), t: c })),
});
/** えらんだ文字（大文字にする） */
export function rLet(v: Vals, i: number): string {
  const s = v.o[i];
  if (!/^[a-o]$/.test(s ?? '')) throw new UserError('点の名前を、えらびなおしてください');
  return s.toUpperCase();
}
export const opt = (name: string, items: Record<string, string>): OptDef => ({ name, items: Object.entries(items).map(([v, t]) => ({ v, t })) });

/** 長さを1つ読む（0 より大きい数。小数第1位まで） */
export function rLen(v: Vals, i: number, name: string, max: number = 100): Rat {
  const q = rNum(v.f[i] ?? [], name, { noFrac: true });
  if (qnum(q) <= 0) throw new UserError(`${name}は、0 より大きい数にしてください`);
  if (qnum(q) > max) throw new UserError(`${name}は、${max} cm までにしてください`);
  if (10 % q.d) throw new UserError(`${name}は、小数第1位までにしてください`);
  return q;
}
export const lenField = (name: string): Kind['f'][number] => ({ name, ops: '.', size: 's' });
export const intField = (name: string): Kind['f'][number] => ({ name, ops: '', size: 's' });
/** 「15 cm」を式の中に */
export const cm = (q: Rat | number): string => `${n$(q)}'cm'`;
export const clamp = (x: number, a: number, b: number): number => Math.min(b, Math.max(a, x));
