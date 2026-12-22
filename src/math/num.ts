/* 数の見せ方：有理数（Rat）を、式の記法（mx）の文字列にする。画面には依存しない。
 *
 *   nMx(−3/4)      '-[3/4]'      nMx(0.5, true)  '0.5'（小数で見せる）
 *   sMx(3)         '+3'          かならず符号をつける
 *   pMx(−3)        '(-3)'        負の数なら、かっこに入れる（2×(−3) のように、記号のあとに置くとき）
 *   coefMx(−1,'x') '-x'          係数と文字（1 は書かない） */
import { Q, qabs, qdecPlaces, qneg, type Rat } from '../core/rational.ts';

export const toQ = (v: Rat | number): Rat => (typeof v === 'number' ? numQ(v) : v);
/** 小数をふくむ JS の数 → 有理数（小数第6位まで） */
export function numQ(v: number): Rat {
  if (Number.isInteger(v)) return Q(v);
  const s = v.toFixed(6).replace(/0+$/, '');
  const k = s.length - s.indexOf('.') - 1;
  return Q(Math.round(v * 10 ** k), 10 ** k);
}
export const qnum = (q: Rat): number => q.n / q.d;
export const qsign = (q: Rat): -1 | 0 | 1 => (q.n < 0 ? -1 : q.n > 0 ? 1 : 0);

/** 符号なしの部分。dec なら、割り切れるとき小数で書く */
function absMx(q: Rat, dec: boolean): string {
  const a = qabs(q);
  if (a.d === 1) return String(a.n);
  if (dec) {
    const k = qdecPlaces(a);
    if (k > 0) return (a.n / a.d).toFixed(k);
  }
  return `[${a.n}/${a.d}]`;
}
/** 数。負の数は先頭に − がつく */
export const nMx = (v: Rat | number, dec: boolean = false): string => {
  const q = toQ(v);
  return (q.n < 0 ? '-' : '') + absMx(q, dec);
};
/** 符号をかならずつけた数 */
export const sMx = (v: Rat | number, dec: boolean = false): string => {
  const q = toQ(v);
  return (q.n < 0 ? '-' : '+') + absMx(q, dec);
};
/** 負の数なら、かっこに入れる */
export const pMx = (v: Rat | number, dec: boolean = false): string => {
  const q = toQ(v);
  return q.n < 0 ? `(${nMx(q, dec)})` : nMx(q, dec);
};
/** 係数と文字の部分。1x → x、−1x → −x、0x → 0。lead が false なら + も書く（2つめからの項） */
export function coefMx(c: Rat | number, letters: string, lead: boolean = true, dec: boolean = false): string {
  const q = toQ(c);
  if (!letters) return lead ? nMx(q, dec) : sMx(q, dec);
  if (q.n === 0) return lead ? '0' : '+0';
  const a = qabs(q);
  return (q.n < 0 ? '-' : lead ? '' : '+') + (a.n === 1 && a.d === 1 ? '' : absMx(a, dec)) + letters;
}
/** ただの文字（タイトルや選択肢の値くらべに）。分数は 3/4 の形 */
export const nTxt = (v: Rat | number, dec: boolean = false): string =>
  nMx(v, dec)
    .replace(/\[(\d+)\/(\d+)\]/, '$1/$2')
    .replace('-', '−');

/** 3けたごとのコンマ（代金など、大きい数を文章に出すとき） */
export const comma = (n: number): string => {
  const [i, d] = Math.abs(n).toString().split('.');
  return (n < 0 ? '−' : '') + i.replace(/\B(?=(\d{3})+$)/g, ',') + (d ? '.' + d : '');
};

/** 四捨五入（小数第 k 位まで）。0.5 のずれを出さないように有理数で行う */
export function qround(v: Rat, k: number): Rat {
  const m = 10 ** k,
    n = Math.abs(v.n) * m;
  const r = Math.floor((2 * n + v.d) / (2 * v.d));
  return Q(v.n < 0 ? -r : r, m);
}
/** 四捨五入した小数の文字（1.50 のように、けたをそろえて 0 も書く） */
export const fixed = (v: Rat | number, k: number): string => {
  const r = qround(toQ(v), k);
  return (Math.abs(r.n) / r.d).toFixed(k).replace(/^/, r.n < 0 ? '-' : '');
};
export { qneg };
