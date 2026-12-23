/* データの分析（中1）：問題の形（P）と、データから数えて分かること。画面には依存しない。
 *
 * 計算は、ぜんぶ分数（Rat）で行う。0.1+0.2 のようなずれが出ると、境目の値を入れる階級をまちがえるため。 */
import { Q, Q0, qadd, qdecPlaces, qdiv, qeq, qmul, qsub, type Rat } from '../../core/rational.ts';
import { UserError, type EdNode } from '../../core/step.ts';
import type { OptDef } from '../../kit/theme.ts';
import { rInt, rList, rNum, rOpt, type Vals } from '../../kit/vals.ts';
import { fixed, nMx, qnum, qround } from '../../math/num.ts';

const err = (m: string): UserError => new UserError(m);

/* ---- 何のデータか（単位と、ことばの言いかえ） ---- */

export interface Ctx {
  v: string;
  /** えらぶ所に出す文字 */
  t: string;
  /** 「○○のデータ」の○○ */
  what: string;
  /** 値の単位 */
  u: string;
  /** 数え方（人・日・個） */
  n: string;
  /** 「15 m 以上の○○」の○○ */
  who: string;
  /** 値が大きいこと・小さいことの言い方 */
  big: string;
  small: string;
}
export const CTX: readonly Ctx[] = [
  { v: 'num', t: '数だけ（単位なし）', what: '数', u: '', n: '個', who: 'データ', big: '大きい', small: '小さい' },
  { v: 'pt', t: '小テスト（点）', what: '小テストの得点', u: '点', n: '人', who: '人', big: '高い', small: '低い' },
  { v: 'min', t: '通学時間（分）', what: '通学時間', u: '分', n: '人', who: '人', big: '長い', small: '短い' },
  { v: 'ball', t: 'ハンドボール投げ（m）', what: 'ハンドボール投げの記録', u: 'm', n: '人', who: '人', big: '長い', small: '短い' },
  { v: 'run', t: '50m走（秒）', what: '50 m 走の記録', u: '秒', n: '人', who: '人', big: '遅い', small: '速い' },
  { v: 'grip', t: '握力（kg）', what: '握力', u: 'kg', n: '人', who: '人', big: '強い', small: '弱い' },
  { v: 'jump', t: '立ちはばとび（cm）', what: '立ちはばとびの記録', u: 'cm', n: '人', who: '人', big: '長い', small: '短い' },
  { v: 'sit', t: '上体起こし（回）', what: '上体起こしの回数', u: '回', n: '人', who: '人', big: '多い', small: '少ない' },
  { v: 'book', t: '読んだ本（冊）', what: '1か月に読んだ本の数', u: '冊', n: '人', who: '人', big: '多い', small: '少ない' },
  { v: 'sleep', t: 'すいみん時間（時間）', what: 'すいみん時間', u: '時間', n: '人', who: '人', big: '長い', small: '短い' },
  { v: 'temp', t: '最高気温（℃）', what: '1日の最高気温', u: '℃', n: '日', who: '日', big: '高い', small: '低い' },
  { v: 'egg', t: 'たまごの重さ（g）', what: 'たまごの重さ', u: 'g', n: '個', who: 'たまご', big: '重い', small: '軽い' },
];
export const CTX_OPT: OptDef = { name: '何のデータか', items: CTX.map(({ v, t }) => ({ v, t })) };
const CTX_KEYS = CTX.map((c) => c.v);
export const rCtx = (v: Vals, i: number): Ctx => CTX.find((c) => c.v === rOpt(v, i, CTX_KEYS))!;

/** 単位をつけた数（文章用）。m・kg のような英字の単位の前だけ、少しあける */
export const uq = (c: Ctx, m: string): string => `$${m}$${uTail(c)}`;
export const uTail = (c: Ctx): string => (c.u ? (/^[a-z]/i.test(c.u) ? ' ' : '') + c.u : '');
/** 単位をつけた数（式の中用） */
export const um = (c: Ctx, m: string): string => (c.u ? (/^[a-z℃]/i.test(c.u) ? `${m}'${c.u}'` : `${m}"${c.u}"`) : m);
/** 図の見出しなどの「（m）」。単位が無ければ空 */
export const par = (u: string): string => (u ? `（${u}）` : '');

/** 数えるものに合わせた言い方：人数・日数・個数／いる・ある */
export const cntOf = (n: string): string => (n === '人' ? '人数' : n === '日' ? '日数' : n === '回' ? '回数' : '個数');
export const iru = (n: string): string => (n === '人' ? 'いる' : 'ある');

/** 小数のけたをそろえて書く（7.0 と 7.5 のように） */
export const fm = (q: Rat, dp: number): string => (dp > 0 ? fixed(q, dp) : nMx(q, true));

/* ---- 1つ1つのデータ ---- */

export interface Data {
  c: Ctx;
  /** 打った順のデータ */
  v: Rat[];
  n: number;
  /** 小数第何位までの数か */
  dp: number;
  /** 小さい順にならべたときの、もとの番号 */
  ord: number[];
}
const places = (qs: readonly Rat[], name: string, max: number = 2): number => {
  const k = Math.max(0, ...qs.map((q) => (qdecPlaces(q) < 0 ? 9 : qdecPlaces(q))));
  if (k > max) throw err(`${name}は、小数第${max}位までの数にしてください`);
  return k;
};
export function dataOf(v: readonly Rat[], c: Ctx): Data {
  return { c, v: [...v], n: v.length, dp: places(v, 'データ'), ord: v.map((_, i) => i).sort((a, b) => qnum(v[a]) - qnum(v[b]) || a - b) };
}
export function rData(a: readonly EdNode[], name: string, c: Ctx, o: { min?: number; max?: number } = {}): Data {
  const v = rList(a, name, { noFrac: true, minLen: o.min ?? 5, maxLen: o.max ?? 40, min: -9999, max: 99999 });
  places(v, name);
  return dataOf(v, c);
}
/** i 番目に小さい値（1 から数える） */
export const nth = (D: Data, i: number): Rat => D.v[D.ord[i - 1]];
export const dv = (D: Data, q: Rat): string => fm(q, D.dp);
export const total = (v: readonly Rat[]): Rat => v.reduce(qadd, Q0);
export const meanOf = (D: Data): Rat => qdiv(total(D.v), Q(D.n));
/** 中央値の位置（1つか2つ）と、その値 */
export function medOf(D: Data): { at: number[]; v: Rat } {
  const h = Math.floor(D.n / 2);
  if (D.n % 2) return { at: [h + 1], v: nth(D, h + 1) };
  return { at: [h, h + 1], v: qdiv(qadd(nth(D, h), nth(D, h + 1)), Q(2)) };
}
/** 値ごとの個数（小さい順） */
export function counts(D: Data): { q: Rat; ids: number[] }[] {
  const out: { q: Rat; ids: number[] }[] = [];
  for (const i of D.ord) {
    const last = out[out.length - 1];
    if (last && qeq(last.q, D.v[i])) last.ids.push(i);
    else out.push({ q: D.v[i], ids: [i] });
  }
  return out;
}
export function modeOf(D: Data): { n: number; vs: Rat[] } {
  const cs = counts(D),
    n = Math.max(...cs.map((c) => c.ids.length));
  return { n, vs: cs.filter((c) => c.ids.length === n).map((c) => c.q) };
}
/** ほかからひどくはなれた値（外れ値）。1つだけ、はしにあって、すきまが残りの広がりと同じくらい大きいとき */
export function outlier(D: Data): { i: number; side: 'hi' | 'lo' } | null {
  if (D.n < 5) return null;
  const s = D.ord.map((i) => qnum(D.v[i])),
    n = s.length;
  const hi = s[n - 1] - s[n - 2],
    lo = s[1] - s[0];
  const rh = s[n - 2] - s[0],
    rl = s[n - 1] - s[1];
  if (hi > 0 && hi >= Math.max(rh * 0.9, 1e-9) && hi >= lo) return { i: D.ord[n - 1], side: 'hi' };
  if (lo > 0 && lo >= Math.max(rl * 0.9, 1e-9)) return { i: D.ord[0], side: 'lo' };
  return null;
}

/* ---- 度数分布表 ---- */

export interface Tab {
  c: Ctx;
  /** はじめの階級のはじまり */
  lo: Rat;
  /** 階級の幅 */
  w: Rat;
  f: number[];
  /** 度数の合計 */
  N: number;
  /** 階級の境目を、小数第何位まで書くか */
  dp: number;
  /** 累積度数 */
  cum: number[];
}
export function mkTab(c: Ctx, lo: Rat, w: Rat, f: readonly number[]): Tab {
  let s = 0;
  return { c, lo, w, f: [...f], N: f.reduce((a, b) => a + b, 0), dp: places([lo, w], '階級のはじめの数と幅'), cum: f.map((x) => (s += x)) };
}
export const K = (T: Tab): number => T.f.length;
export const loQ = (T: Tab, i: number): Rat => qadd(T.lo, qmul(T.w, Q(i)));
export const hiQ = (T: Tab, i: number): Rat => loQ(T, i + 1);
export const midQ = (T: Tab, i: number): Rat => qdiv(qadd(loQ(T, i), hiQ(T, i)), Q(2));
export const edge = (T: Tab, i: number): string => fm(loQ(T, i), T.dp);
/** 階級値。小数になっても、割り切れるところまで書く */
export const midS = (T: Tab, i: number): string => nMx(midQ(T, i), true);
/** 「10以上15未満」（式・図の中用） */
export const cls = (T: Tab, i: number): string => `${edge(T, i)}以上${edge(T, i + 1)}未満`;
/** 「10 m 以上 15 m 未満」（文章用） */
export const clsT = (T: Tab, i: number): string => `${uq(T.c, edge(T, i))}以上${uq(T.c, edge(T, i + 1))}未満`;
/** ただの文字の「10以上15未満」（手の名前用） */
export const clsP = (T: Tab, i: number): string => cls(T, i).replace(/-/g, '−');
/** その値が入る階級の番号（範囲の外なら −1 か K） */
export function classOf(T: Tab, q: Rat): number {
  const r = qdiv(qsub(q, T.lo), T.w);
  const i = Math.floor(r.n / r.d);
  return i < 0 ? -1 : Math.min(i, K(T));
}
/** 階級の境目の値か（その番号。境目でなければ −1） */
export function edgeAt(T: Tab, q: Rat): number {
  const r = qdiv(qsub(q, T.lo), T.w);
  return r.d === 1 && r.n >= 0 && r.n <= K(T) ? r.n : -1;
}
/** 度数がいちばん大きい階級（同じなら、ぜんぶ） */
export const topCls = (T: Tab): number[] => T.f.map((_, i) => i).filter((i) => T.f[i] === Math.max(...T.f));
/** 階級値を使った平均値 */
export const tabMean = (T: Tab): Rat => qdiv(T.f.reduce((s, f, i) => qadd(s, qmul(midQ(T, i), Q(f))), Q0), Q(T.N));
/** 小さいほうから k 番目が入る階級 */
export const clsAt = (T: Tab, k: number): number => T.cum.findIndex((c) => c >= k);
/** 山（となりより高い所）の数 */
export function peaks(f: readonly number[]): number[] {
  const out: number[] = [];
  for (let i = 0; i < f.length; i++) {
    let j = i;
    while (j + 1 < f.length && f[j + 1] === f[i]) j++;
    if (f[i] > 0 && (i === 0 || f[i - 1] < f[i]) && (j === f.length - 1 || f[j + 1] < f[i])) out.push(Math.floor((i + j) / 2));
    i = j;
  }
  return out;
}

/** 相対度数の書き方：割り切れるなら小数第3位まで、割り切れなければ小数第2位までの四捨五入 */
export interface RelFmt {
  dp: number;
  /** 四捨五入した数がまじっているか */
  round: boolean;
}
export function relFmt(fs: readonly number[], N: number): RelFmt {
  const ks = fs.map((f) => qdecPlaces(Q(f, N)));
  if (ks.some((k) => k < 0 || k > 3)) return { dp: 2, round: true };
  return { dp: Math.max(2, ...ks), round: false };
}
export const relQ = (f: number, N: number, F: RelFmt): Rat => qround(Q(f, N), F.dp);
export const relS = (f: number, N: number, F: RelFmt): string => fixed(Q(f, N), F.dp);
/** わり切れたか（= と ≒ の書き分け） */
export const relEq = (f: number, N: number, F: RelFmt): boolean => qeq(relQ(f, N, F), Q(f, N));

/** 階級のはじめと幅を読む */
function rEdges(v: Vals, i: number, name: string = '階級の幅'): { lo: Rat; w: Rat } {
  const lo = rNum(v.f[i], 'はじめの数', { noFrac: true, min: -9999, max: 9999 }),
    w = rNum(v.f[i + 1], name, { noFrac: true, pos: true, max: 9999 });
  places([lo], 'はじめの数');
  places([w], name);
  return { lo, w };
}
/** 度数の列を読む */
export function rFreq(a: readonly EdNode[], name: string): number[] {
  const f = rList(a, name, { int: true, min: 0, max: 9999, minLen: 3, maxLen: 10 }).map((q) => q.n);
  if (!f.some((x) => x > 0)) throw err(`${name}がぜんぶ 0 です。1つ以上のデータが入る表にしてください`);
  return f;
}
export function rTab(v: Vals, i: number, c: Ctx): Tab {
  const f = rFreq(v.f[i], '度数'),
    { lo, w } = rEdges(v, i + 1);
  return mkTab(c, lo, w, f);
}
/** データを、階級に分ける。入らない値がある・階級が多すぎるときは、どう直せばよいかを伝える */
export function tabOf(D: Data, lo: Rat, w: Rat): Tab {
  const T0 = mkTab(D.c, lo, w, [0]);
  const min = nth(D, 1),
    max = nth(D, D.n);
  const say = (q: Rat): string => nMx(q, true).replace('-', '−');
  if (qnum(min) < qnum(lo)) throw err(`いちばん小さい値 ${say(min)} が、はじめの階級に入りません。はじめの数を ${say(min)} 以下にしてください`);
  const r = qdiv(qsub(max, lo), w),
    k = Math.floor(r.n / r.d) + 1;
  if (k > 10) throw err(`階級が ${k}個になります。幅を大きくして、10個までにしてください`);
  if (qeq(min, max)) throw err('データが、ぜんぶ同じ値です。ちがう値もまぜて入れてください');
  if (k < 2) throw err('全部が1つの階級に入ってしまいます。階級の幅を小さくしてください');
  const f = Array.from({ length: k }, () => 0);
  for (const q of D.v) {
    const x = qdiv(qsub(q, T0.lo), T0.w);
    f[Math.floor(x.n / x.d)]++;
  }
  return mkTab(D.c, lo, w, f);
}
/** その階級に入るデータの番号（打った順） */
export const members = (D: Data, T: Tab, i: number): number[] => D.v.map((_, j) => j).filter((j) => classOf(T, D.v[j]) === i);

/* ---- 投げる・ためす ---- */

export interface Toss {
  v: string;
  t: string;
  /** 「ボトルキャップを」 */
  o: string;
  /** 投げる・投げた・投げて */
  do: [string, string, string];
  /** 「表向きになる」「表向きになった」 */
  ev: [string, string];
  /** 「表向きになりやすい」（2つをくらべる問題で使う） */
  yo: string;
  /** 表の見出しなどに使う短い名前 */
  s: string;
  /** 数え方（回・人・日） */
  n: string;
  /** 「82 回 表向きになった」「120 日で雨がふった」の、数のあとの言葉 */
  j: string;
  /** くらべる2つの名前 */
  ab: [string, string];
}
export const TOSS: readonly Toss[] = [
  { v: 'cap', t: 'キャップが表向き', o: 'ボトルキャップを', do: ['投げる', '投げた', '投げて'], ev: ['表向きになる', '表向きになった'], yo: '表向きになりやすい', s: '表', n: '回', j: '、', ab: ['キャップA', 'キャップB'] },
  { v: 'pin', t: '画びょうが上向き', o: '画びょうを', do: ['投げる', '投げた', '投げて'], ev: ['針が上を向く', '針が上を向いた'], yo: '針が上を向きやすい', s: '上向き', n: '回', j: '、', ab: ['画びょうA', '画びょうB'] },
  { v: 'cup', t: '紙コップが横向き', o: '紙コップを', do: ['投げる', '投げた', '投げて'], ev: ['横向きになる', '横向きになった'], yo: '横向きになりやすい', s: '横向き', n: '回', j: '、', ab: ['コップA', 'コップB'] },
  { v: 'dice', t: 'さいころの1の目', o: 'さいころを', do: ['投げる', '投げた', '投げて'], ev: ['$1$ の目が出る', '$1$ の目が出た'], yo: '$1$ の目が出やすい', s: '1の目', n: '回', j: '、', ab: ['さいころA', 'さいころB'] },
  { v: 'shot', t: 'シュートが入る', o: 'シュートを', do: ['打つ', '打った', '打って'], ev: ['入る', '入った'], yo: '入りやすい', s: '入った', n: '回', j: '、', ab: ['Aさん', 'Bさん'] },
  { v: 'ring', t: '輪投げが入る', o: '輪投げの輪を', do: ['投げる', '投げた', '投げて'], ev: ['棒に入る', '棒に入った'], yo: '棒に入りやすい', s: '入った', n: '回', j: '、', ab: ['Aさん', 'Bさん'] },
  { v: 'lot', t: 'くじが当たる', o: 'くじを', do: ['ひく', 'ひいた', 'ひいて'], ev: ['当たる', '当たった'], yo: '当たりやすい', s: '当たり', n: '回', j: '、', ab: ['くじA', 'くじB'] },
  { v: 'girl', t: '生まれた子が女の子', o: '生まれた子どもを', do: ['調べる', '調べた', '調べて'], ev: ['女の子である', '女の子だった'], yo: '女の子である割合が大きい', s: '女の子', n: '人', j: 'が', ab: ['A市', 'B市'] },
];
/** 「投げた回数」「調べた人数」 */
export const allN = (w: Toss): string => `${w.do[1]}${w.n}数`;
/** 「表の回数」「入った回数」「女の子の人数」 */
export const hitN = (w: Toss): string => `${w.s}${/た$/.test(w.s) ? '' : 'の'}${w.n}数`;
export const TOSS_OPT: OptDef = { name: '起こること', items: TOSS.map(({ v, t }) => ({ v, t })) };
const TOSS_KEYS = TOSS.map((c) => c.v);
/** 「82 回、表向きになった」 */
export const evT = (w: Toss, h: string): string => `$${h}$ ${w.n}${w.j}${w.ev[1]}`;
/** 「ボトルキャップを 200 回投げた」（i で、投げる・投げた・投げて） */
export const doT = (w: Toss, n: string, i: 0 | 1 | 2): string => `${w.o} $${n}$ ${w.n}${w.do[i]}`;

/* ---- 何を調べたか（質的データ・量的データ） ---- */

export interface Topic {
  v: string;
  t: string;
  what: string;
  /** q 質的（種類で答える）、n 量的（1人ずつの値）、s 量的で、時間といっしょに変わるもの */
  kind: 'q' | 'n' | 's';
  /** 種類の名前（質的データ）、または、時期の名前（s） */
  cats: string[];
  /** 数字で書かれているけれど、量ではないもの */
  num?: boolean;
  /** 値の単位・数え方 */
  u: string;
  n: string;
}
const kinds = (s: string): string[] => s.split(' ');
export const TOPIC: readonly Topic[] = [
  { v: 'food', t: '好きな給食', what: '好きな給食', kind: 'q', cats: kinds('カレー パスタ うどん 牛どん ピザ パン'), u: '', n: '人' },
  { v: 'back', t: '好きな背番号', what: '好きな背番号', kind: 'q', cats: kinds('10番 7番 1番 11番 5番 9番'), num: true, u: '', n: '人' },
  { v: 'way', t: '通学の方法', what: '通学の方法', kind: 'q', cats: kinds('徒歩 自転車 バス 電車 車'), u: '', n: '人' },
  { v: 'town', t: '住んでいる丁目', what: '住んでいる丁目', kind: 'q', cats: kinds('1丁目 2丁目 3丁目 4丁目 5丁目'), num: true, u: '', n: '人' },
  { v: 'subj', t: '好きな教科', what: '好きな教科', kind: 'q', cats: kinds('数学 国語 英語 理科 社会 体育'), u: '', n: '人' },
  { v: 'min', t: '通学時間（分）', what: '通学時間', kind: 'n', cats: [], u: '分', n: '人' },
  { v: 'run', t: '50m走の記録（秒）', what: '50 m 走の記録', kind: 'n', cats: [], u: '秒', n: '人' },
  { v: 'book', t: '読んだ本の数（冊）', what: '1か月に読んだ本の数', kind: 'n', cats: [], u: '冊', n: '人' },
  { v: 'ball', t: 'ハンドボール投げ（m）', what: 'ハンドボール投げの記録', kind: 'n', cats: [], u: 'm', n: '人' },
  { v: 'mtemp', t: '月ごとの平均気温（℃）', what: '月ごとの平均気温', kind: 's', cats: kinds('1月 2月 3月 4月 5月 6月 7月 8月 9月 10月 11月 12月'), u: '℃', n: 'か月' },
  { v: 'tall', t: '年れいごとの身長（cm）', what: '年れいごとの身長', kind: 's', cats: kinds('6才 7才 8才 9才 10才 11才 12才 13才 14才 15才'), u: 'cm', n: '年' },
];
export const TOPIC_OPT: OptDef = { name: '調べたこと', items: TOPIC.map(({ v, t }) => ({ v, t })) };

/** 売れた数・仕入れ */
export interface Ware {
  v: string;
  t: string;
  name: string;
  /** 数え方 */
  n: string;
  u: string;
}
export const WARE: readonly Ware[] = [
  { v: 'shoe', t: 'くつ', name: 'くつ', n: '足', u: 'cm' },
  { v: 'uwa', t: '上ばき', name: '上ばき', n: '足', u: 'cm' },
  { v: 'hat', t: 'ぼうし', name: 'ぼうし', n: '個', u: 'cm' },
  { v: 'glove', t: '軍手', name: '軍手', n: '組', u: 'cm' },
];
export const WARE_OPT: OptDef = { name: '品物', items: WARE.map(({ v, t }) => ({ v, t })) };

/* ---- 問題の形 ---- */

export type RawQ = 'range' | 'mean' | 'med' | 'mode' | 'all';
export type FreqQ = 'mode' | 'mean' | 'med' | 'rel' | 'cum' | 'crel';
export type ReadQ = 'cls' | 'mid' | 'ge' | 'lt' | 'pge' | 'plt';
export type SayQ = 'near' | 'half' | 'upper';
export interface Tbl {
  k: 'tbl';
  D: Data;
  T: Tab;
  to: 't' | 'h' | 'p';
}
export interface Wid {
  k: 'wid';
  D: Data;
  A: Tab;
  B: Tab;
}
export interface Raw {
  k: 'raw';
  D: Data;
  q: RawQ;
}
export interface Lack {
  k: 'lack';
  c: Ctx;
  /** わからない所は null */
  v: (Rat | null)[];
  m: Rat;
  dp: number;
}
export interface Read {
  k: 'read';
  T: Tab;
  v: Rat;
  q: ReadQ;
}
export interface Freq {
  k: 'freq';
  T: Tab;
  q: FreqQ;
}
export interface Pos {
  k: 'pos';
  T: Tab;
  side: 's' | 'l';
  n: Rat;
  by: 'n' | 'p';
}
export interface Rel {
  k: 'rel';
  c: Ctx;
  /** 分かっているほう：all 度数の合計、one その階級の度数 */
  by: 'all' | 'one';
  n: number;
  r: Rat;
}
export interface Miss {
  k: 'miss';
  T: Tab;
  /** わからない階級の番号（T.f では 0 にしてある） */
  at: number;
  by: 'sum' | 'rel' | 'mean';
  g: Rat;
}
export interface Two {
  k: 'two';
  A: Tab;
  B: Tab;
  nm: [string, string];
}
export interface Say {
  k: 'say';
  T: Tab;
  m: Rat;
  s: SayQ;
}
export interface Cmp {
  k: 'cmp';
  A: Data;
  B: Data;
  good: 'big' | 'small';
}
export interface Axis {
  k: 'axis';
  v: Rat[];
  lo: Rat;
  dp: number;
}
export interface Prob {
  k: 'prob';
  w: Toss;
  n: number;
  h: number;
  m: number;
}
export interface Trial {
  k: 'trial';
  w: Toss;
  n: number[];
  h: number[];
}
export interface Sel {
  k: 'sel';
  w: Toss;
  a: [number, number];
  b: [number, number];
}
export interface Stock {
  k: 'stock';
  g: Ware;
  /** サイズ（小さい順） */
  sz: Rat[];
  dp: number;
  f: number[];
  N: number;
  m: number;
}
/** 質的データか量的データかを見分けて、合うグラフをえらぶ */
export interface Graph {
  k: 'graph';
  /** 何を調べたか */
  tp: Topic;
  /** 質的データなら種類ごとの人数、量的データなら1つずつの値 */
  v: Rat[];
  dp: number;
}
/** 似た天気の日の記録から、降水確率を求める */
export interface Rain {
  k: 'rain';
  n: number;
  h: number;
  to: 'mean' | 'bag';
}
export type P = Graph | Rain | Tbl | Wid | Raw | Lack | Read | Freq | Pos | Rel | Miss | Two | Say | Cmp | Axis | Prob | Trial | Sel | Stock;

/** 2つの集まりの名前（two のえらぶもの） */
export const PAIRS: Record<string, [string, string]> = { ab: ['A', 'B'], kumi: ['1組', '2組'], nen: ['1年', '3年'], han: ['A班', 'B班'] };

const splitComma = (a: readonly EdNode[]): EdNode[][] => {
  const out: EdNode[][] = [[]];
  for (const n of a) {
    if (n.t === 'c' && n.v === ',') out.push([]);
    else out[out.length - 1].push(n);
  }
  if (out.length > 1 && !out[out.length - 1].length) out.pop();
  return out;
};
const isX = (a: readonly EdNode[]): boolean => a.length === 1 && a[0].t === 'c' && a[0].v === 'x';
/** x が1つだけ入った数の列を読む。x の所は null */
function rListX(a: readonly EdNode[], name: string, read: (p: EdNode[], nm: string) => Rat, min: number, max: number): (Rat | null)[] {
  if (!a.length) throw err(`${name}が空です`);
  const ps = splitComma(a);
  if (ps.some((p) => !p.length)) throw err(`${name}の「,」が続いています`);
  if (ps.length < min) throw err(`${name}は、${min}個以上入れてください（「,」で区切ります）`);
  if (ps.length > max) throw err(`${name}は、${max}個までにしてください`);
  const n = ps.filter(isX).length;
  if (n === 0) throw err(`${name}の、わからない所に x を入れてください（例：3,x,8）`);
  if (n > 1) throw err(`x は1つだけにしてください。わからない所が2つあると、1つに決まりません`);
  return ps.map((p, i) => (isX(p) ? null : read(p, `${name}の${i + 1}つめ`)));
}
/** 確かめて数を読む：回数（自然数） */
const rTimes = (a: readonly EdNode[], name: string, max: number = 99999): number => rInt(a, name, { pos: true, max });

export function readP(v: Vals): P {
  switch (v.k) {
    case 'tbl': {
      const c = rCtx(v, 0),
        D = rData(v.f[0], 'データ', c),
        { lo, w } = rEdges(v, 1);
      return { k: 'tbl', D, T: tabOf(D, lo, w), to: rOpt(v, 1, ['t', 'h', 'p']) };
    }
    case 'graph': {
      const tp = TOPIC.find((x) => x.v === rOpt(v, 0, TOPIC.map((y) => y.v)))!;
      if (tp.kind === 'q') {
        const f = rList(v.f[0], '人数', { int: true, min: 0, max: 999, minLen: 2, maxLen: tp.cats.length });
        if (!f.some((q) => q.n > 0)) throw err('人数がぜんぶ 0 です。1人以上の種類を入れてください');
        return { k: 'graph', tp, v: f, dp: 0 };
      }
      if (tp.kind === 's') {
        const s = rList(v.f[0], tp.what, { noFrac: true, min: -99, max: 999, minLen: 3, maxLen: tp.cats.length });
        return { k: 'graph', tp, v: s, dp: places(s, tp.what, 1) };
      }
      const d = rList(v.f[0], tp.what, { noFrac: true, min: 0, max: 9999, minLen: 5, maxLen: 30 });
      return { k: 'graph', tp, v: d, dp: places(d, tp.what) };
    }
    case 'rain': {
      const n = rTimes(v.f[0], '似た天気の日の数'),
        h = rInt(v.f[1], '雨がふった日の数', { min: 0 });
      if (h > n) throw err(`雨がふった日の数が、似た天気の日の数 ${n} をこえています。数を確認してください`);
      return { k: 'rain', n, h, to: rOpt(v, 0, ['mean', 'bag']) };
    }
    case 'wid': {
      const c = rCtx(v, 0),
        D = rData(v.f[0], 'データ', c),
        { lo, w } = rEdges(v, 1, '1つめの幅');
      const w2 = rNum(v.f[3], '2つめの幅', { noFrac: true, pos: true, max: 9999 });
      if (qeq(w, w2)) throw err('2つの幅が同じです。ちがう幅を入れてください');
      return { k: 'wid', D, A: tabOf(D, lo, w), B: tabOf(D, lo, w2) };
    }
    case 'raw': {
      const c = rCtx(v, 0);
      return { k: 'raw', D: rData(v.f[0], 'データ', c, { min: 3 }), q: rOpt(v, 1, ['range', 'mean', 'med', 'mode', 'all']) };
    }
    case 'lack': {
      const c = rCtx(v, 0);
      const vs = rListX(v.f[0], 'データ', (p, nm) => rNum(p, nm, { noFrac: true, min: -9999, max: 99999 }), 3, 12);
      const m = rNum(v.f[1], '平均値', { noFrac: true, min: -9999, max: 99999 });
      const known = vs.filter((q): q is Rat => !!q);
      return { k: 'lack', c, v: vs, m, dp: Math.max(places(known, 'データ'), 0) };
    }
    case 'read': {
      const c = rCtx(v, 0),
        T = rTab(v, 0, c),
        x = rNum(v.f[3], '調べる値', { noFrac: true });
      places([x], '調べる値');
      const q = rOpt(v, 1, ['cls', 'mid', 'ge', 'lt', 'pge', 'plt']);
      const e = edgeAt(T, x),
        i = classOf(T, x);
      const from = nMx(loQ(T, 0), true).replace('-', '−'),
        to = nMx(loQ(T, K(T)), true).replace('-', '−');
      if (q === 'cls' || q === 'mid') {
        if (i < 0 || i >= K(T)) throw err(`調べる値が、表の外にあります。${from} 以上 ${to} 未満の数にしてください`);
      } else if (e < 0 && (i < 0 || i >= K(T))) throw err(`調べる値が、表の外にあります。${from} から ${to} までの数にしてください`);
      return { k: 'read', T, v: x, q };
    }
    case 'freq':
      return { k: 'freq', T: rTab(v, 0, rCtx(v, 0)), q: rOpt(v, 1, ['mode', 'mean', 'med', 'rel', 'cum', 'crel']) };
    case 'pos': {
      const T = rTab(v, 0, rCtx(v, 0)),
        side = rOpt(v, 1, ['s', 'l']),
        by = rOpt(v, 2, ['n', 'p']);
      if (by === 'n') {
        const n = rInt(v.f[3], '何番目か', { pos: true });
        if (n > T.N) throw err(`全部で ${T.N} ${T.c.n}なので、何番目かは ${T.N} 以下にしてください`);
        return { k: 'pos', T, side, n: Q(n), by };
      }
      const n = rNum(v.f[3], '何％か', { pos: true, max: 100, noFrac: true });
      places([n], '何％か', 1);
      return { k: 'pos', T, side, n, by };
    }
    case 'rel': {
      const c = rCtx(v, 0),
        by = rOpt(v, 1, ['all', 'one']),
        n = rTimes(v.f[0], by === 'all' ? '度数の合計' : '度数'),
        r = rNum(v.f[1], '相対度数', { pos: true });
      if (qnum(r) > 1) throw err('相対度数は、1 より大きくなりません。0.25 のような、0 から 1 までの数にしてください');
      if (qdecPlaces(r) < 0) throw err('相対度数は、0.25 のように、小数で入れてください');
      return { k: 'rel', c, by, n, r };
    }
    case 'miss': {
      const c = rCtx(v, 0),
        by = rOpt(v, 1, ['sum', 'rel', 'mean']);
      const fs = rListX(v.f[0], '度数', (p, nm) => rNum(p, nm, { int: true, min: 0, max: 9999 }), 3, 10);
      const { lo, w } = rEdges(v, 1);
      const at = fs.indexOf(null),
        T = mkTab(c, lo, w, fs.map((q) => (q ? q.n : 0)));
      if (!T.N) throw err('わかっている度数が、ぜんぶ 0 です。ほかの階級の度数も入れてください');
      const g = rNum(v.f[3], by === 'sum' ? '度数の合計' : by === 'rel' ? '相対度数' : '平均値', by === 'sum' ? { int: true, pos: true, max: 99999 } : by === 'rel' ? { min: 0 } : { noFrac: true });
      if (by === 'sum' && g.n < T.N) throw err(`わかっている度数だけで ${T.N} あります。合計は ${T.N} 以上にしてください`);
      if (by === 'rel' && qnum(g) >= 1) throw err('相対度数は、1 より小さい数にしてください（ほかの階級にもデータがあるため）');
      if (by === 'mean') {
        const M = qnum(g),
          lo0 = qnum(midQ(T, 0)),
          hi0 = qnum(midQ(T, K(T) - 1));
        if (M <= lo0 || M >= hi0) throw err(`平均値は、いちばん小さい階級値 ${nMx(midQ(T, 0), true).replace('-', '−')} と、いちばん大きい階級値 ${nMx(midQ(T, K(T) - 1), true).replace('-', '−')} の間の数にしてください`);
        if (qeq(g, midQ(T, at))) throw err('平均値が、x の階級の階級値と同じです。その階級の度数がいくつでも平均値は動かないので、x が決まりません。数を確認してください');
      }
      return { k: 'miss', T, at, by, g };
    }
    case 'two': {
      const c = rCtx(v, 0),
        nm = PAIRS[rOpt(v, 1, Object.keys(PAIRS))];
      const fa = rFreq(v.f[0], '1つめの度数'),
        fb = rFreq(v.f[1], '2つめの度数'),
        { lo, w } = rEdges(v, 2);
      if (fa.length !== fb.length) throw err(`階級の数がちがいます（${fa.length} と ${fb.length}）。同じ階級の表にしてください。データの無い階級は 0 を入れます`);
      return { k: 'two', A: mkTab(c, lo, w, fa), B: mkTab(c, lo, w, fb), nm };
    }
    case 'say': {
      const T = rTab(v, 0, rCtx(v, 0)),
        m = rNum(v.f[3], '平均値', { noFrac: true });
      places([m], '平均値');
      /* 表と合わない平均値なら、どんな値ならよいかを伝える（1人ずつの値は、階級のはしからはしまで動ける） */
      const a = qdiv(T.f.reduce((s, f, i) => qadd(s, qmul(loQ(T, i), Q(f))), Q0), Q(T.N)),
        b = qadd(a, T.w);
      if (qnum(m) < qnum(a) || qnum(m) >= qnum(b)) throw err(`平均値が、この表とあいません。この表なら、平均値は ${fixed(qround(a, 1), 1)} と ${fixed(qround(b, 1), 1)} の間になります`.replace(/-/g, '−'));
      return { k: 'say', T, m, s: rOpt(v, 1, ['near', 'half', 'upper']) };
    }
    case 'cmp': {
      const c = rCtx(v, 0);
      return { k: 'cmp', A: rData(v.f[0], 'A のデータ', c, { min: 3, max: 25 }), B: rData(v.f[1], 'B のデータ', c, { min: 3, max: 25 }), good: rOpt(v, 1, ['big', 'small']) };
    }
    case 'axis': {
      const vs = rList(v.f[0], '値', { noFrac: true, pos: true, max: 99999, minLen: 2, maxLen: 6 }),
        lo = rNum(v.f[1], '目もりのはじまり', { noFrac: true, min: 0 });
      const min = vs.reduce((a, b) => (qnum(b) < qnum(a) ? b : a));
      if (qnum(lo) >= qnum(min)) throw err(`目もりのはじまりは、いちばん小さい値 ${nMx(min, true)} より小さくしてください`);
      if (qeq(vs[0], vs[vs.length - 1])) throw err('はじめと終わりの値が同じです。くらべられるように、ちがう値にしてください');
      return { k: 'axis', v: vs, lo, dp: places([...vs, lo], '値') };
    }
    case 'prob': {
      const w = TOSS.find((x) => x.v === rOpt(v, 0, TOSS_KEYS))!;
      const n = rTimes(v.f[0], 'ためした回数'),
        h = rInt(v.f[1], '起こった回数', { min: 0 }),
        m = rTimes(v.f[2], '予想する回数');
      if (h > n) throw err(`起こった回数が、ためした回数 ${n} をこえています。数を確認してください`);
      return { k: 'prob', w, n, h, m };
    }
    case 'trial': {
      const w = TOSS.find((x) => x.v === rOpt(v, 0, TOSS_KEYS))!;
      const n = rList(v.f[0], 'ためした回数', { int: true, pos: true, max: 99999, minLen: 3, maxLen: 8 }).map((q) => q.n),
        h = rList(v.f[1], '起こった回数', { int: true, min: 0, max: 99999, minLen: 3, maxLen: 8 }).map((q) => q.n);
      if (n.length !== h.length) throw err(`回数の個数がちがいます（${n.length} と ${h.length}）。同じ個数にしてください`);
      n.forEach((x, i) => {
        if (i && x <= n[i - 1]) throw err('ためした回数は、小さい順に入れてください（例：50,100,200）');
        if (h[i] > x) throw err(`${i + 1}つめの起こった回数 ${h[i]} が、ためした回数 ${x} をこえています`);
        if (i && h[i] < h[i - 1]) throw err('起こった回数は、とちゅうまでの合計を入れてください（あとのほうが少なくなることはありません）');
        if (i && h[i] - h[i - 1] > x - n[i - 1]) throw err(`${i + 1}つめは、ふえた回数より、起こった回数のふえ方が多くなっています。数を確認してください`);
      });
      return { k: 'trial', w, n, h };
    }
    case 'sel': {
      const w = TOSS.find((x) => x.v === rOpt(v, 0, TOSS_KEYS))!;
      const one = (i: number, nm: string): [number, number] => {
        const n = rTimes(v.f[i], `${nm} のためした回数`),
          h = rInt(v.f[i + 1], `${nm} の起こった回数`, { min: 0 });
        if (h > n) throw err(`${nm} の起こった回数が、ためした回数 ${n} をこえています`);
        return [n, h];
      };
      return { k: 'sel', w, a: one(0, 'A'), b: one(2, 'B') };
    }
    case 'stock': {
      const g = WARE.find((x) => x.v === rOpt(v, 0, WARE.map((y) => y.v)))!;
      const f = rFreq(v.f[0], '売れた数'),
        lo = rNum(v.f[1], 'いちばん小さいサイズ', { noFrac: true, pos: true, max: 999 }),
        w = rNum(v.f[2], 'サイズのきざみ', { noFrac: true, pos: true, max: 99 }),
        m = rTimes(v.f[3], '仕入れる数', 9999);
      return { k: 'stock', g, f, N: f.reduce((a, b) => a + b, 0), sz: f.map((_, i) => qadd(lo, qmul(w, Q(i)))), dp: places([lo, w], 'サイズ'), m };
    }
  }
  throw err('問題を読みとれませんでした');
}
