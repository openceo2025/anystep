/* 因数分解STEP：問題の形（P）と、打ったものの読みとり・タイトル・問題文。解き方は flow.ts・hole.ts・think.ts。 */
import { Q, qdiv, type Rat } from '../../core/rational.ts';
import { UserError, type EdNode } from '../../core/step.ts';
import { ctr, type Line } from '../../kit/line.ts';
import { multOf, type MItem } from '../../kit/multi.ts';
import type { Ask } from '../../kit/theme.ts';
import { nodesStr, rExpr, rInt, rNum, rOpt, type Vals } from '../../kit/vals.ts';
import { mWidth, mx, plain } from '../../math/m.ts';
import { coefMx, nMx, nTxt, sMx } from '../../math/num.ts';

/** 式を因数分解する */
export interface PFac {
  k: 'fac';
  its: MItem[];
  s: string;
}
/** かけて c、たして b になる2つの数 */
export interface PPq {
  k: 'pq';
  b: number;
  c: number;
}
/** x² 1まい、x が b まい、1 が c まいのタイルで、長方形を作る */
export interface PTile {
  k: 'tile';
  b: number;
  c: number;
}
/** 穴うめ。(x+a)(x+d)=x²+sx+m。prod：m が分かっていて s を求める／sum：s が分かっていて m を求める */
export interface PHole {
  k: 'hole';
  a: Rat;
  d: Rat;
  s: Rat;
  m: Rat;
  given: 'prod' | 'sum';
}
/** 2乗の形になる □。lead は x² の係数（r の2乗） */
export interface PHsq {
  k: 'hsq';
  r: number;
  /** mid：まん中の数 v から、おわりを求める／last：おわりの数 v（t の2乗）から、まん中を求める */
  given: 'mid' | 'last';
  v: number;
  /** (rx±t)² の t（正） */
  t: Rat;
}
/** x²+□x+c が因数分解できる整数 □ をぜんぶ */
export interface PCnt {
  k: 'cnt';
  c: number;
}
/** 因数分解した答えが、合っているか */
export interface PChk {
  k: 'chk';
  its: MItem[];
  s: string;
  ans: MItem[];
  t: string;
}
export type P = PFac | PPq | PTile | PHole | PHsq | PCnt | PChk;

const VARS = 'abcdefghijklmnopqrstuvwxyz';
const err = (m: string): UserError => new UserError(m);
type Nodes = readonly EdNode[];

/** x²+bx+c（0 の項は書かない） */
export const quad = (b: number, c: number, v: string = 'x'): string => `${v}^2${b ? coefMx(Q(b), v, false) : ''}${c ? sMx(Q(c)) : ''}`;

/** 因数分解する式を読む */
function readExpr(a: Nodes, name: string): { its: MItem[]; s: string } {
  const s = nodesStr(a);
  if (s.includes('.')) throw err('小数は、分数になおして入れてください（0.25 なら 1/4）');
  if (s.includes('=')) throw err('= は使わずに、式だけを入れてください');
  const its = multOf(rExpr(a, name, { vars: VARS }));
  /* 65²−35² は、因数分解を使う数の計算。ここでは解けないので、どこで解けるかを言う */
  if (!/[a-z]/.test(s)) throw err('65²−35² のような数の計算は、「式の利用STEP」の「計算のくふう」で解けます。ここには、文字のある式を入れてください');
  if (mWidth(mx(s)) > 18) throw err('式が長すぎます。もう少し短い式にしてください');
  if (its.length > 6) throw err('項の数が多すぎます。6つまでにしてください');
  const big = (q: Rat): boolean => Math.abs(q.n) > 9999 || q.d > 144;
  if (its.some((it) => (it.k !== 'd' && big(it.c)) || (it.k === 'p' && it.fs.some((f) => f.some((t) => big(t.c)))))) throw err('数が大きすぎます。4けたまでの数にしてください');
  return { its, s };
}
/** 打ったもの → 問題 */
export function readP(v: Vals): P {
  const num = (i: number, name: string, o: Parameters<typeof rNum>[2] = {}): Rat => rNum(v.f[i], name, o),
    int = (i: number, name: string, o: Parameters<typeof rNum>[2] = {}): number => rInt(v.f[i], name, o);
  switch (v.k) {
    case 'fac':
      return { k: 'fac', ...readExpr(v.f[0], '式') };
    case 'fx': {
      const b = int(0, 'x の係数', { min: -200, max: 200 }),
        c = int(1, '数の項', { min: -2500, max: 2500 });
      if (!b && !c) throw err('x² だけになってしまいます。どちらかに、0 でない数を入れてください');
      const s = quad(b, c);
      return { k: 'fac', its: multOf(s), s };
    }
    case 'pq': {
      const c = int(0, 'かけた数', { min: -500, max: 500 }),
        b = int(1, 'たした数', { min: -200, max: 200 });
      if (!c) throw err('かけて 0 になるのは、どちらかが 0 のときです。0 でない数を入れてください');
      return { k: 'pq', b, c };
    }
    case 'tile': {
      const b = int(0, 'x のタイルのまい数', { min: 1 }),
        c = int(1, '1 のタイルのまい数', { min: 1 });
      if (b > 12 || c > 36) throw err('タイルが多すぎて、図に入りません。x のタイルは 12 まい、1 のタイルは 36 まいまでにしてください');
      return { k: 'tile', b, c };
    }
    case 'hole': {
      const given = rOpt(v, 0, ['prod', 'sum'] as const),
        a = num(0, 'かっこの中の数', { nz: true, min: -100, max: 100 }),
        g = num(1, given === 'prod' ? '数の項' : 'x の係数', { min: -2500, max: 2500 });
      if (given === 'prod' && !g.n) throw err('数の項は、0 でない数にしてください');
      const d = given === 'prod' ? qdiv(g, a) : Q(g.n * a.d - a.n * g.d, g.d * a.d);
      if (!d.n) throw err('この数だと、△ が 0 になってしまいます。数を変えてください');
      if (Math.max(Math.abs(d.n), d.d) > 999) throw err('答えの数が大きくなりすぎます。数を変えてください');
      return { k: 'hole', a, d, given, s: Q(a.n * d.d + d.n * a.d, a.d * d.d), m: Q(a.n * d.n, a.d * d.d) };
    }
    case 'hsq': {
      const given = rOpt(v, 0, ['mid', 'last'] as const),
        L = int(0, 'x² の係数', { pos: true, max: 400 }),
        r = Math.round(Math.sqrt(L));
      if (r * r !== L) throw err('x² の係数は、1、4、9、16 のように、同じ整数を2回かけた数にしてください');
      const w = int(1, given === 'mid' ? 'x の係数' : '数の項', { nz: true, min: -400, max: 2500 });
      if (given === 'mid') return { k: 'hsq', r, given, v: w, t: Q(Math.abs(w), 2 * r) };
      const t = w > 0 ? Math.round(Math.sqrt(w)) : 0;
      if (t * t !== w) throw err(w < 0 ? '数の項が負の数のときは、2乗の形になりません。正の数にしてください' : '数の項は、1、4、9、16、25 のように、同じ整数を2回かけた数にしてください');
      return { k: 'hsq', r, given, v: w, t: Q(t) };
    }
    case 'cnt': {
      const c = int(0, '数の項', { nz: true, min: -100, max: 100 });
      return { k: 'cnt', c };
    }
    case 'chk': {
      const e = readExpr(v.f[0], 'もとの式'),
        a = readExpr(v.f[1], '出した答え');
      if ([...e.its, ...a.its].some((it) => it.k === 'd')) throw err('÷ は使わずに入れてください');
      return { k: 'chk', its: e.its, s: e.s, ans: a.its, t: a.s };
    }
    default:
      throw err('この問題の型は、読めません');
  }
}

/** 穴うめの式。□ がまん中・△ がかっこの中（prod）／□ がおわり（sum） */
export const holeL = (p: PHole): string => (p.given === 'prod' ? `x^2+□x${sMx(p.m)}` : `x^2${p.s.n ? coefMx(p.s, 'x', false) : ''}+□`);
export const holeR = (p: PHole): string => `(x${sMx(p.a)})(x+△)`;
/** 2乗の形の穴うめの式 */
export const hsqMx = (p: PHsq): string => `${coefMx(Q(p.r * p.r), 'x^2', true)}${p.given === 'mid' ? `${coefMx(Q(p.v), 'x', false)}+□` : `+□x${sMx(Q(p.v))}`}`;

export function textP(p: P): string {
  switch (p.k) {
    case 'fac':
      return plain(p.s);
    case 'pq':
      return `かけて ${nTxt(p.c)}、たして ${nTxt(p.b)} になる2つの数`;
    case 'tile':
      return `x²が1まい、xが${p.b}まい、1が${p.c}まいのタイル`;
    case 'hole':
      return `${plain(holeL(p))} = ${plain(holeR(p))}`;
    case 'hsq':
      return `${plain(hsqMx(p))} が2乗の形`;
    case 'cnt':
      return `${plain(`x^2+□x${sMx(Q(p.c))}`)} が因数分解できる□`;
    case 'chk': {
      const s = `${plain(p.s)} → ${plain(p.t)} は合っている？`;
      return [...s].length > 44 ? '因数分解の、まちがいさがし' : s;
    }
  }
}
export function askP(p: P): Ask {
  const L = (s: string): Line[] => [ctr(s)];
  switch (p.k) {
    case 'fac':
      return { text: '次の式を因数分解しよう。', lines: L(p.s) };
    case 'pq':
      return { text: `かけて $${nMx(p.c)}$、たして $${nMx(p.b)}$ になる2つの整数を見つけよう。` };
    case 'tile':
      return { text: `1辺が $x$ の正方形が1まい、たて $x$・よこ $1$ の長方形が $${p.b}$ まい、1辺が $1$ の正方形が $${p.c}$ まいある。\nぜんぶを、すきまなくならべて長方形を作ると、たてとよこの長さは？` };
    case 'hole':
      return { text: '□ と △ にあてはまる数を求めよう。', lines: L(`${holeL(p)}=${holeR(p)}`) };
    case 'hsq':
      return { text: '次の式が $(○+△)^2$ や $(○-△)^2$ の形に因数分解できるように、□ にあてはまる数を求めよう。', lines: L(hsqMx(p)) };
    case 'cnt':
      return { text: '次の式が因数分解できるような、整数 □ をすべて求めよう。', lines: L(`x^2+□x${sMx(Q(p.c))}`) };
    case 'chk':
      return { text: `因数分解したら、次のようになった。合っているかな？ まちがっていたら直そう。`, lines: [ctr(p.s), ctr(`"→"　${p.t}`)] };
  }
}
export function startP(p: P): string {
  switch (p.k) {
    case 'fac':
      return '式を、かけ算の形に書きかえる';
    case 'pq':
      return '2つの条件に合う数を見つける';
    case 'tile':
      return 'ばらばらのタイルを、1つの長方形にする';
    case 'hole':
      return '左と右をくらべて、△ から順に求める';
    case 'hsq':
      return '2乗の形になるように、□ をきめる';
    case 'cnt':
      return '因数分解できる □ を、のこさず見つける';
    case 'chk':
      return '答えを展開して、もとの式とくらべる';
  }
}
