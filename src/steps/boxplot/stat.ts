/* 箱ひげ図STEP の、データと四分位数の計算。画面には依存しない。
 *
 * 四分位数は教科書の方法：小さい順にならべて真ん中で2つに分け（個数が奇数なら中央値はのぞく）、前半・後半の中央値をとる。
 * 数はぜんぶ有理数（Rat）。7.95 のような平均も、ずれずに出る。 */
import { Q, qadd, qdecPlaces, qdiv, qeq, qmul, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import type { OptDef } from '../../kit/theme.ts';
import { rInt, rList, rNum, rOpt, type Vals } from '../../kit/vals.ts';
import type { Pen } from '../../math/m.ts';
import { nMx, pMx, qnum } from '../../math/num.ts';

type Field = Vals['f'][number];

export const T = (q: Rat | number): string => nMx(q, true);
export const PT = (q: Rat | number): string => pMx(q, true);
export const V = qnum;
export const cmpQ = (a: Rat, b: Rat): number => V(a) - V(b);
export const mean2 = (a: Rat, b: Rat): Rat => qdiv(qadd(a, b), Q(2));
export const sumQ = (a: readonly Rat[]): Rat => a.reduce((s, q) => qadd(s, q), Q(0));

/* ---- 5つの値 ---- */

/** 最小値・第1四分位数・中央値・第3四分位数・最大値（この順） */
export type Five = readonly [Rat, Rat, Rat, Rat, Rat];
export const NAME5 = ['最小値', '第1四分位数', '中央値', '第3四分位数', '最大値'] as const;
/** 図・式・文で、いつも同じ色にする */
export const PEN5: readonly Pen[] = ['c', 'b', 'e', 'd', 'c'];
/** 色つきの名前（文の中） */
export const N5 = (k: number): string => `#${PEN5[k]}{${NAME5[k]}}`;
/** 色つきの名前（式の中） */
export const M5 = (k: number): string => `#${PEN5[k]}{"${NAME5[k]}"}`;
export const rangeOf = (f: Five): Rat => qsub(f[4], f[0]);
export const iqrOf = (f: Five): Rat => qsub(f[3], f[1]);

/* ---- 何番目か ---- */

/** a 番目。a と b がちがえば「a 番目と b 番目の平均」 */
export interface Pos {
  a: number;
  b: number;
}
const midPos = (from: number, len: number): Pos => (len % 2 ? { a: from + (len - 1) / 2, b: from + (len - 1) / 2 } : { a: from + len / 2 - 1, b: from + len / 2 });
export interface Cut {
  n: number;
  /** 半分の個数（奇数なら中央値をのぞく） */
  h: number;
  odd: boolean;
  /** pos[1]〜pos[3] が四分位数。pos[0]・pos[4] は最小値・最大値 */
  pos: readonly [Pos, Pos, Pos, Pos, Pos];
}
export function cut(n: number): Cut {
  const h = Math.floor(n / 2);
  return { n, h, odd: n % 2 === 1, pos: [{ a: 1, b: 1 }, midPos(1, h), midPos(1, n), midPos(n - h + 1, h), { a: n, b: n }] };
}
export const one = (p: Pos): boolean => p.a === p.b;
export const posT = (p: Pos): string => (one(p) ? `$${p.a}$番目` : `$${p.a}$番目と $${p.b}$番目`);
export const posT2 = (p: Pos): string => (one(p) ? `$${p.a}$番目` : `$${p.a}$番目と $${p.b}$番目の平均`);

export function fiveOf(s: readonly Rat[]): Five {
  const c = cut(s.length);
  return c.pos.map((p) => mean2(s[p.a - 1], s[p.b - 1])) as unknown as Five;
}

/* ---- データ ---- */

export interface Data {
  /** 打った順の値 */
  v: Rat[];
  n: number;
  /** 小さい順にならべたときの、打った順の番号 */
  ord: number[];
  /** 小さい順の値 */
  s: Rat[];
  five: Five;
  cut: Cut;
  sorted: boolean;
}
export function dataOf(v: Rat[]): Data {
  const ord = v.map((_, i) => i).sort((a, b) => cmpQ(v[a], v[b]) || a - b),
    s = ord.map((i) => v[i]);
  return { v, n: v.length, ord, s, five: fiveOf(s), cut: cut(v.length), sorted: ord.every((x, i) => x === i) };
}

/* ---- 読む ---- */

const BIG = { min: -9999, max: 9999, noFrac: true } as const;
export const okDec = (q: Rat, name: string): Rat => {
  const k = qdecPlaces(q);
  if (k < 0 || k > 2) throw new UserError(`${name}は、小数第2位までの数にしてください`);
  return q;
};
export const readData = (a: Field, name: string, lo: number = 5, hi: number = 40): Data => dataOf(rList(a, name, { ...BIG, minLen: lo, maxLen: hi }).map((q) => okDec(q, name)));
export const readNum = (a: Field, name: string): Rat => okDec(rNum(a, name, BIG), name);
export const readN = (a: Field, name: string, lo: number, hi: number): number => rInt(a, name, { min: lo, max: hi });
/** 5つの値の大小を確かめる。who は「A の」など */
export function checkFive(q: readonly Rat[], who: string = ''): Five {
  for (let i = 0; i < 4; i++)
    if (cmpQ(q[i], q[i + 1]) > 0) throw new UserError(`${who}${NAME5[i]}が、${NAME5[i + 1]}より大きくなっています。最小値から順に、小さい順に入れてください`);
  if (qeq(q[0], q[4])) throw new UserError(`${who}最小値と最大値が同じなので、箱ひげ図がつぶれてしまいます。ちがう数にしてください`);
  return q as unknown as Five;
}
export const readFive = (v: Vals, from: number = 0): Five => checkFive(NAME5.map((n, i) => readNum(v.f[from + i], n)));
/** 「3,5,8,10,15」のように、1つの欄に5つの値を入れるとき */
export function readList5(a: Field, name: string): Five {
  const q = rList(a, name, { ...BIG, minLen: 1, maxLen: 40 });
  if (q.length !== 5) throw new UserError(`${name}には、最小値・第1四分位数・中央値・第3四分位数・最大値の 5つを、「,」で区切って入れてください（いまは ${q.length}個）`);
  q.forEach((x) => okDec(x, name));
  return checkFive(q, `${name}の`);
}

/* ---- 何のデータか ---- */

export interface Ctx {
  v: string;
  t: string;
  /** 単位（空もある） */
  u: string;
  /** 数え方と、数えるもの */
  c: string;
  who: string;
  /** 2つをくらべるときの名前 */
  ab: readonly [string, string];
  /** 値が大きいことの言い方 */
  hi: string;
  lo: string;
  /** 「いちばん〜の人」 */
  top: string;
  /** 決めつけの結論の例 */
  cause: string;
  /** 出題する数の範囲ときざみ */
  gen: readonly [number, number, number];
}
export const CTX: readonly Ctx[] = [
  { v: 'pt', t: '小テストの点数', u: '点', c: '人', who: '人', ab: ['A組', 'B組'], hi: '点数が高い', lo: '点数が低い', top: '点数がいちばん高い人', cause: '毎朝、練習問題を解いたから', gen: [4, 50, 1] },
  { v: 'ball', t: 'ボール投げの記録', u: 'm', c: '人', who: '人', ab: ['A組', 'B組'], hi: '記録がよい', lo: '記録が短い', top: '記録がいちばんよい人', cause: '毎日、投げる練習をしたから', gen: [8, 40, 1] },
  { v: 'min', t: '通学時間', u: '分', c: '人', who: '人', ab: ['A組', 'B組'], hi: '通学時間が長い', lo: '通学時間が短い', top: '通学時間がいちばん長い人', cause: 'バスで通う人が多いから', gen: [2, 45, 1] },
  { v: 'book', t: '1か月に読んだ本の数', u: '冊', c: '人', who: '人', ab: ['A組', 'B組'], hi: '読んだ本が多い', lo: '読んだ本が少ない', top: '読んだ本がいちばん多い人', cause: '朝の読書をしているから', gen: [0, 20, 1] },
  { v: 'temp', t: '最高気温', u: '℃', c: '日', who: '日', ab: ['A市', 'B市'], hi: '気温が高い', lo: '気温が低い', top: '気温がいちばん高い日', cause: '海に近いから', gen: [8, 36, 1] },
  { v: 'mikan', t: 'みかんの重さ', u: 'g', c: '個', who: 'みかん', ab: ['A農園', 'B農園'], hi: 'みかんが重い', lo: 'みかんが軽い', top: 'いちばん重いみかん', cause: '新しい肥料を使ったから', gen: [70, 140, 2] },
  { v: 'none', t: '数のデータ', u: '', c: '個', who: 'データ', ab: ['A', 'B'], hi: '値が大きい', lo: '値が小さい', top: 'いちばん大きい値', cause: '集め方をくふうしたから', gen: [1, 50, 1] },
];
export const ctxOf = (v: string): Ctx => CTX.find((c) => c.v === v) ?? CTX[CTX.length - 1];
export const CTX_OPT: OptDef = { name: '何のデータか', items: CTX.map((c) => ({ v: c.v, t: c.t })) };
export const rCtx = (v: Vals, i: number): Ctx => ctxOf(rOpt(v, i, CTX.map((c) => c.v)));
/** 単位つきの数（文の中）。英字の単位だけ、間をあける */
export const U = (q: Rat | number, c: Ctx): string => `$${T(q)}$${/^[a-z]/.test(c.u) ? ` ${c.u}` : c.u}`;
/** ただの文字（読み上げ・タイトル） */
export const X = (q: Rat | number): string => T(q).replace(/-/g, '−');
/** 「10人」 */
export const C = (n: number | string, c: Ctx): string => `$${n}$${c.c}`;
export const five5T = (f: Five, c: Ctx): string => f.map((q, k) => `${NAME5[k]} ${U(q, c)}`).join('、');
export const fiveAlt = (f: Five): string => f.map((q, k) => `${NAME5[k]} ${X(q)}`).join('、');
/** 平均・ひき算の式（負の数はかっこに入れる） */
export const avgMx = (a: Rat, b: Rat): string => `[${T(a)}+${PT(b)}/2]`;
export const subMx = (a: Rat, b: Rat): string => `${T(a)}-${PT(b)}`;

/* ---- かならず何人いるか ---- */

export type Dir = 'ge' | 'le';
/** 「v 以上（以下）の人は、かならず何人いるか」。箱ひげ図の5つの値のうち、どれ（j）を手がかりにするかも返す */
export function sure(n: number, f: Five, v: Rat, dir: Dir, strict: boolean = false): { k: number; j: number } {
  const c = cut(n);
  if (dir === 'ge') {
    const j = f.findIndex((q) => (strict ? cmpQ(q, v) > 0 : cmpQ(q, v) >= 0));
    return j < 0 ? { k: 0, j: -1 } : { k: n - c.pos[j].b + 1, j };
  }
  let j = -1;
  f.forEach((q, i) => {
    if (strict ? cmpQ(q, v) < 0 : cmpQ(q, v) <= 0) j = i;
  });
  return j < 0 ? { k: 0, j: -1 } : { k: c.pos[j].a, j };
}
/** 平均する2つの値には「2つの和が決まっている」という、もう1つの条件がある。
 *  それを使うと、あと1人だけ多く言えてしまう特別な数かどうか（その数は、問題としてむずかしすぎるので断る） */
export function extra(n: number, f: Five, v: Rat, dir: Dir, strict: boolean = false): boolean {
  const c = cut(n),
    s = sure(n, f, v, dir, strict);
  for (const k of [1, 2, 3]) {
    const p = c.pos[k];
    if (one(p)) continue;
    const twice = qmul(f[k], Q(2));
    if (dir === 'ge') {
      /* 小さいほうの値の、下の限り */
      const lo = [f[k - 1], qsub(twice, f[k + 1])].sort(cmpQ)[1];
      if ((strict ? cmpQ(lo, v) > 0 : cmpQ(lo, v) >= 0) && n - p.a + 1 > s.k) return true;
    } else {
      const hi = [f[k + 1], qsub(twice, f[k - 1])].sort(cmpQ)[0];
      if ((strict ? cmpQ(hi, v) < 0 : cmpQ(hi, v) <= 0) && p.b > s.k) return true;
    }
  }
  return false;
}
/** 同じ箱ひげ図になる、いちばん小さいほうによせたデータ・大きいほうによせたデータ（平均値の限り） */
export function lean(n: number, f: Five, up: boolean): Rat[] {
  const c = cut(n);
  return Array.from({ length: n }, (_, i) => {
    const r = i + 1;
    for (let k = 0; k < 5; k++) if (r === c.pos[k].a || r === c.pos[k].b) return f[k];
    for (let k = 0; k < 4; k++) if (r > c.pos[k].b && r < c.pos[k + 1].a) return f[up ? k + 1 : k];
    return f[0];
  });
}
export const meanOf = (a: readonly Rat[]): Rat => qdiv(sumQ(a), Q(a.length));
