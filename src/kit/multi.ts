/* 多項式のかけ算（展開）と、多項式 ÷ 単項式を、1手ずつ見せる共通の手。画面には依存しない。
 * 式の展開・因数分解（たしかめと、公式の逆）・式の計算の利用・二次方程式・相似などで使う。
 *
 * ■ いちばん短い使い方（1つの式を展開する問題）
 *     const b = steps();
 *     const M = new Multi(b, '(x+3)(x+5)', { fig: true });
 *     b.start(M.line(), { label: '問題の式', goal: '…', desc: '…', fig: M.fig() });
 *     M.run();                                   // 使う公式をえらぶ → 公式にあてはめる → 計算する
 *     return b.done({ answer: M.answer, check: M.check() });
 *   式は、記法の文字列・ast.ts の木（E）・multOf の結果のどれでもよい。
 *   run() のあとに読めるもの：M.terms 答えの項のならび／M.result 答えの式（記法。$ なし）／M.answer 答えの欄に書く形（$ つき。
 *   項が多くて長い式は、スマホのせまい画面で折り返せるように、2つの $…$ に分かれる）。
 *   M.picKind は、はじめの図の種類（'area' 長方形／'pair' 組を結ぶ弧／'box' かけ算の表。図が無い・表・わり算なら null）。
 *   「長方形の面積と同じ」のような文を、図のあるときだけ書きたいときに見る。
 *
 * ■ ほかの計算のとちゅうで使う（1まとまりにする）
 *     // 二次方程式 (x+3)(x-2)=6 の左辺だけを展開する。行は「x²+x−6 = 6」の形で出る
 *     const M = new Multi(b, '(x+3)(x-2)', { fold: '左辺を展開する', line: (m) => eq(m, '6') });
 *     const left = M.run();                      // Term[]（x², x, −6）
 *   ・fold：ぜんぶの手を1まとまりにする（文字を書くと、まとまりの名前になる。18字まで）。line：式をどんな行にするか。
 *   ・図は、使う側のものを出すのがふつうなので、fig を書かないと付かない。quiz: false で、問いも出さない。
 *   ・line を書くと、公式の行（(x+a)(x+b)=…）は出さず、式の行だけで進む。
 *   ・pick: false で、「使う公式をえらぶ」手を出さない（問題の中に、もう公式が書いてあるとき）。keep: true で、(3+x)² を (x+3)² にならべかえない。
 *
 * ■ できること
 *   かけ算：(…)(…)、2乗・3乗、前や後ろに数・文字がついた形（2(x+1)^2、x(x-3)、(x-3y)×(-2x)）、3つ以上の積、それらの和と差、
 *           (…)÷単項式、[(…)/2x] の形。文字は、いくつでも読める（色が分かれるのは5種類くらいまで）。分数・小数の係数もよい。
 *   公式：judge(F, G) が、平方の公式 sq・和と差の積 pm・(x+a)(x+b) ab・なし dist を見分ける。
 *         順番がちがう (3+x)(x+5)、係数つき (2x+1)(2x-5)、2文字 (x+2y)(x-5y)、項が3つの (x+y+3)(x+y-2)・(x+y-3)(x-y+3)（A とおく）もよい。
 *         dist: true にすると、公式を使わずに、全部の組を1つずつかける。
 *   ÷ の読み方：6x^2y÷3xy は 6x²y÷(3xy)（学校の約束。ast.ts がそう読む。groupDiv は、ほかで作った木を渡されたときのため）。
 * ■ できないこと
 *   かっこの中のかっこ、√ のある式（src/kit/roots.ts を使う）、多項式でわる式、分母に文字が残るわり算。どれも、画面に出せる文の UserError になる。
 *   因数分解の手そのもの（公式の式 formulaMx・図 MulPic・なぜ？ whyAB などは、そのまま使える）。
 *
 * ■ 部品だけを使う（途中式は自分で書くとき）
 *     const j = judge(termsOf('x+3'), termsOf('x-7'));      // { form: 'ab', X: x, a: 3, b: -7, … }
 *     formulaMx(j).L / .R          公式（'(x+#c{a})(x+#d{b})' と 'x^2+(…)x+…'。a は緑、b は紫。図の辺の色と同じ）
 *                                  問題の中の文字とまぎれるとき（(2a−3b)²・(3x−2)(3x+5)・(5+x)(5−x) など）は、○・△・□ で、(○−△)² の形に書く
 *     applied(j).join('')          公式の右辺に、数を入れた式（x^2+\{3+(-7)\}x+3×(-7)）
 *     resultOf(j)                  計算した項
 *     mistakes(F, G)               中学生がやりがちな、まちがいの答えと一言（問いの選択肢に。sameMul を choose の5つめに渡す）
 *     数だけの計算にも使える：judge([term1(100), term1(-1)], [term1(100), term1(1)]) は、和と差の積（99×101 のくふう）。
 *     new MulPic(F, G, { form }).all() / .like(答え)        面積の図（長方形にできないときは、組を結ぶ弧か、かけ算の表）
 *     new SumTable([{ label, k, ts }, …]).view(['out', 'in'])   いくつかの式を、同類項ごとにたてにそろえてたす表
 *     whyAll・whyAB・whySq・whyPM・whyPow・whyKeepPar・whyOpen・whyMono・whyLet     それぞれの「なぜ？」（その問題の数と図で出る）
 *     checkBy(式, 答え)             数を入れて、もとの式と答えをくらべる文（checkBy(multOf('(x+3)(x+5)'), M.terms)）
 *     ansMx(項)                     答えの欄に書く形（$ つき。長いときは、折り返せるように分ける）
 *
 * 色：札（青・黄・緑・赤・紫）と、図のますの色は、いつも同じ種類の項が同じ色になる（areafig.ts の pensOf）。
 *     札の色は5つしかないので、6種類めの項は、札にしないで黒い字で書く（ほかの種類と、同じ色にしないため）。
 *     公式の a は緑、b は紫、x に x いがいのもの（2x や、おきかえた A）が入るときは青。図の辺の文字も、同じ色。 */
import { Q, Q0, Q1, qabs, qadd, qdiv, qeq, qmul, qneg, type Rat } from '../core/rational.ts';
import { UserError } from '../core/step.ts';
import { AreaFig, BoxFig, emWide, fits, fitSize, pairFig, pensOf, type PairOpt } from '../figure/areafig.ts';
import { at, boxAt, type Cell, paper, PW, table } from '../figure/chart.ts';
import { sceneProblems, txt, type Pen, type Scene } from '../figure/scene.ts';
import { expOf, parseE, type E } from '../math/ast.ts';
import { mWidth, mx, plain, type TermKind } from '../math/m.ts';
import { nMx, pMx } from '../math/num.ts';
import { monoDeg, monoKey, monoMx, norm, toPoly, type Mono, type PT } from '../math/poly.ts';
import { card, coefSum, isNumT, plainMx, quizSum, sumLike, term1, termMx, tid, whyLike, type Term } from './algebra.ts';
import { choose, why, type Builder, type StepOpt } from './build.ts';
import { sameValue } from './value.ts';
import { calc, calc0, ctr, lineMinWidth, lineText, type Line } from './line.ts';
import type { Quiz, Why, WhyBlock } from './theme.ts';
import { nodesOf } from './vals.ts';

type Rec = Record<string, string[]>;
type Ng = [string, string] | null | undefined | false;

/* ==== 項の道具 ==== */

/** A・M のような大文字の文字は、斜体で書く（$\A$） */
const up = (s: string): string => s.replace(/(^|[^\\A-Za-z@_])([A-Z])/g, '$1\\$2');
const mulM = (a: Mono, b: Mono): Mono => {
  const o: Record<string, number> = { ...a };
  for (const k of Object.keys(b)) {
    o[k] = (o[k] ?? 0) + b[k];
    if (!o[k]) delete o[k];
  }
  return o;
};
const invM = (m: Mono): Mono => Object.fromEntries(Object.keys(m).map((k) => [k, -m[k]]));
type AnyT = PT & { dec?: boolean };
const T = (c: Rat | number, m: Mono = {}, dec: boolean = false): Term => term1(c, m, dec);
const mul = (a: AnyT, b: AnyT): Term => T(qmul(a.c, b.c), mulM(a.m, b.m), !!a.dec || !!b.dec);
const absT = (t: Term): Term => ({ ...t, c: qabs(t.c) });
const negT = (t: Term): Term => ({ ...t, c: qneg(t.c) });
const key = (t: PT): string => monoKey(t.m);
const sameT = (a: PT, b: PT): boolean => qeq(a.c, b.c) && key(a) === key(b);
const antiT = (a: Term, b: Term): boolean => sameT(a, negT(b));
const fresh = (t: Term): Term => ({ ...t, id: tid() });
/** 項 → 記法（符号つき） */
const tx = (t: Term, lead: boolean = true): string => up(termMx(t, lead));
/** × や ＋ のあとに置く形（負なら、かっこに入れる） */
const px = (t: Term): string => (t.c.n < 0 ? `(${tx(t)})` : tx(t));
/** 2乗したとき、かっこが要らないもの（x や 3） */
const bare = (t: Term): boolean => t.c.n > 0 && (t.c.d === 1 || !!t.dec) && (monoDeg(t.m) === 0 || (qeq(t.c, Q1) && monoDeg(t.m) === 1));
/** 2乗の形。2x なら (2x)^2 */
const pw = (t: Term): string => (bare(t) ? `${tx(t)}^2` : `(${tx(t)})^2`);
/** ならんだ項 → 記法 */
export const sumMx = (ts: readonly Term[]): string => up(plainMx(ts));
const listT = (ts: readonly Term[]): string => ts.map((t) => `$${tx(t)}$`).join(' と ');
export const expandProd = (F: readonly Term[], G: readonly Term[]): Term[] => F.flatMap((f) => G.map((g) => mul(f, g)));
/** 同類項をまとめて、次数の高い順にならべた項 */
export function tidy(ts: readonly Term[]): Term[] {
  const dec = ts.some((t) => t.dec);
  return norm(ts).map((t) => T(t.c, t.m, dec));
}
const isOne = (it: { c: Rat; m: Mono }): boolean => qeq(it.c, Q1) && !monoDeg(it.m);
const isMinus = (it: { c: Rat; m: Mono }): boolean => qeq(it.c, Q(-1)) && !monoDeg(it.m);
/** 答えの欄に書く形（$ つき）。1つの $…$ は、とちゅうで行をかえられない。項が多くて長い式は、2つに分けて、せまい画面で折り返せるようにする */
export function ansMx(ts: readonly Term[]): string {
  const all = sumMx(ts) || '0';
  if (ts.length < 4 || emWide(all) < 9.5) return `$${all}$`;
  const back = (i: number): string => `${ts[i].c.n < 0 ? '' : '+'}${sumMx(ts.slice(i))}`,
    wide = (i: number): number => Math.max(emWide(sumMx(ts.slice(0, i))), emWide(back(i)));
  /* 長いほうが、いちばん短くなる所で分ける */
  const cut = ts.map((_, i) => i).slice(1).reduce((p, i) => (wide(i) < wide(p) ? i : p), 1);
  return `$${sumMx(ts.slice(0, cut))}$ $${back(cut)}$`;
}
/** 同類項どうし（2つ以上あるもの）のまとまり */
const likeGroups = (ts: readonly Term[]): Term[][] => [...new Set(ts.map(key))].map((k) => ts.filter((t) => key(t) === k)).filter((g) => g.length > 1);

const KIND: Record<Pen, TermKind> = { a: 'x', b: 'c', c: 'y', d: 'b', e: 'z', g: 'b', k: 'b' };
export type Look = (m: Mono) => TermKind;
/** 札の色。面積の図（areafig.ts）の色と、いつも同じになる */
export const lookMul = (ts: readonly PT[]): Look => {
  const p = pensOf(ts.map((t) => t.m));
  return (m) => KIND[p(m)];
};
/** 項を札にする。札の色が足りない種類（図で黒いもの）は、札にしないで書く */
const cardP = (t: Term, pens: (m: Mono) => Pen, first: boolean): string => (pens(t.m) === 'k' ? idT(t, first) : up(card(t, (m) => KIND[pens(m)])));
const cardsOf = (ts: readonly Term[], pens: (m: Mono) => Pen): string[] => (ts.length ? ts.map((t, i) => cardP(t, pens, i === 0)) : ['&c{0}']);

/* ==== 式を読む ==== */

/** かけ算のまとまり c·m·(…)(…)。fs が1つなら、かっこの前に数や文字がついた形 */
export interface Prod {
  k: 'p';
  id: string;
  c: Rat;
  m: Mono;
  dec?: boolean;
  fs: Term[][];
  /** 累乗の形で書く所：(x+1)^2(x-2) なら [2, 1]。省くと、ぜんぶ1つずつ書く */
  pw?: number[];
  /** 数や文字を、かっこのうしろに × で書く（(x-3y)×(-2x)） */
  tail?: boolean;
}
/** わり算 (…)÷by。bar なら、分数の形で書いてある。neg なら、前に − がついている */
export interface Quot {
  k: 'd';
  id: string;
  ts: Term[];
  by: Term;
  bar?: boolean;
  neg?: boolean;
}
export type MItem = Term | Prod | Quot;

/** ÷ のあとに、× を省いて続くものは、ひとまとまりのわる数（6x²÷3xy は 6x²÷(3xy)）。学校の約束に合わせて、木をなおす */
export function groupDiv(e: E): E {
  switch (e.k) {
    case '+':
      return { ...e, a: e.a.map((t) => ({ ...t, e: groupDiv(t.e) })) };
    case '(':
      return { k: '(', e: groupDiv(e.e) };
    case '^':
      return { ...e, b: groupDiv(e.b) };
    case '/':
      return { k: '/', n: groupDiv(e.n), d: groupDiv(e.d) };
    case '*': {
      const a: typeof e.a = [];
      for (const t of e.a) {
        const x = groupDiv(t.e),
          p = a[a.length - 1];
        if (t.o === '' && p?.o === '/') p.e = p.e.k === '*' ? { k: '*', a: [...p.e.a, { o: '', e: x }] } : { k: '*', a: [{ o: '', e: p.e }, { o: '', e: x }] };
        else a.push({ o: t.o, e: x });
      }
      return { k: '*', a };
    }
    default:
      return e;
  }
}
const LETTERS = 'abcdefghijklmnopqrstuvwxyz';
const err = (m: string): UserError => new UserError(m);
const NEST = 'かっこの中に、さらにかっこのある式です。中のかっこを、先に計算してから入れてください';

/** 中に「項のたし算」があるか */
const plus = (x: E): boolean =>
  x.k === '+' ? x.a.length > 1 || plus(x.a[0].e) : x.k === '*' ? x.a.some((t) => plus(t.e)) : x.k === '^' ? plus(x.b) : x.k === '/' ? plus(x.n) || plus(x.d) : x.k === '(' ? plus(x.e) : false;
const hasDec = (e: E): boolean => {
  switch (e.k) {
    case 'n':
      return e.f === 'd';
    case '+':
      return e.a.some((t) => hasDec(t.e));
    case '*':
      return e.a.some((t) => hasDec(t.e));
    case '(':
      return hasDec(e.e);
    case '^':
      return hasDec(e.b);
    default:
      return false;
  }
};
/** 1つの項として読めれば、その項（中に項の和があれば null） */
function monoOf(e: E): Term | null {
  if (plus(e)) return null;
  const p = toPoly(e);
  if (p.length > 1) return null;
  return p.length ? T(p[0].c, p[0].m, hasDec(e)) : T(0);
}
/** かっこの中が「項だけの和」なら、その項。かけ算のかっこがあれば null */
function sumOf(e: E): Term[] | null {
  if (e.k === '(') return sumOf(e.e);
  if (e.k !== '+') {
    const t = monoOf(e);
    return t ? [t] : null;
  }
  const out: Term[] = [];
  for (const t of e.a) {
    const s = monoOf(t.e);
    if (!s) return null;
    out.push(t.s < 0 ? negT(s) : s);
  }
  return out;
}
/** 式を、項・かけ算・わり算のならびとして読む。ここであつかえない形は UserError（文は、そのまま画面に出せる） */
export function multOf(src: string | E): MItem[] {
  return read(groupDiv(typeof src === 'string' ? parseE(nodesOf(src), { what: '式', vars: LETTERS }) : src), 1);
}
function read(e: E, sign: 1 | -1): MItem[] {
  const sg = (c: Rat): Rat => (sign < 0 ? qneg(c) : c);
  if (e.k === '+') return e.a.flatMap((t) => read(t.e, (t.s * sign) as 1 | -1));
  const one = monoOf(e);
  if (one) return [{ ...one, c: sg(one.c) }];
  if (e.k === '(') {
    const s = sumOf(e.e);
    if (s) return [{ k: 'p', id: tid(), c: sg(Q1), m: {}, fs: [checkSum(s)] }];
    if (sign > 0) return read(e.e, 1);
    throw err(NEST);
  }
  /* かけ算・わり算 */
  let k = T(1),
    by: Term | null = null,
    bar = false,
    last: 'k' | 'f' = 'f',
    first: 'k' | 'f' | '' = '';
  const fs: Term[][] = [],
    pows: number[] = [];
  const parts = e.k === '*' ? e.a : [{ o: '' as const, e }];
  for (const t of parts) {
    if (t.o === '/') {
      const d = sumOf(t.e);
      if (!d || d.length !== 1) throw err('わる式は、項が1つのものにしてください（例：2x や −3ab）');
      if (d[0].c.n === 0) throw err('0 でわることはできません。わる数を、0 でない数にしてください');
      by = by ? mul(by, d[0]) : d[0];
      continue;
    }
    let x: E = t.e;
    while (x.k === '(' && x.e.k !== '+') x = x.e;
    const q = monoOf(x);
    last = q ? 'k' : 'f';
    first ||= last;
    if (q) {
      k = mul(k, q);
      continue;
    }
    if (x.k === '^') {
      const s = sumOf(x.b);
      if (!s) throw err(NEST);
      const n = expOf(x.n, 9);
      if (n > 3) throw err('かっこの累乗は、3乗までにしてください');
      if (n < 1) throw err('かっこの累乗は、2乗か3乗にしてください');
      checkSum(s);
      for (let i = 0; i < n; i++) fs.push(s.map(fresh));
      pows.push(n);
      continue;
    }
    if (x.k === '/') {
      const s = sumOf(x.n),
        d = sumOf(x.d);
      if (!s) throw err('分子にかっこのある分数は、まだあつかえません。かっこの式だけを入れてください');
      if (!d || d.length !== 1) throw err('分母は、項が1つのものにしてください');
      if (d[0].c.n === 0) throw err('分母が 0 です。0 でない数にしてください');
      fs.push(checkSum(s));
      pows.push(1);
      by = by ? mul(by, d[0]) : d[0];
      bar = true;
      continue;
    }
    const s = sumOf(x);
    if (!s) throw err(NEST);
    fs.push(checkSum(s));
    pows.push(1);
  }
  if (k.c.n === 0) throw err('0 がかかっています。0 でない数にしてください');
  if (by) {
    const d = by.m;
    if (fs.length === 1 && isOne(k) && fs[0].some((t) => Object.keys(d).some((v) => (t.m[v] ?? 0) < d[v]))) throw err('わり切れずに、分母に文字が残ります。わる式を見直してください');
    if (fs.length === 1 && isOne(k)) return [{ k: 'd', id: tid(), ts: fs[0], by, ...(bar && parts.length === 1 ? { bar } : {}), ...(sign < 0 ? { neg: true } : {}) }];
    k = T(qdiv(k.c, by.c), mulM(k.m, invM(by.m)), k.dec);
    if (Object.values(k.m).some((n) => n < 0)) throw err('わり切れずに、分母に文字が残ります。わる式を見直してください');
  }
  return [{ k: 'p', id: tid(), c: sg(k.c), m: k.m, ...(k.dec ? { dec: true } : {}), fs, ...(pows.some((n) => n > 1) ? { pw: pows } : {}), ...(first === 'f' && last === 'k' && fs.length === 1 && !by && !isOne(k) ? { tail: true } : {}) }];
}
/** かっこの中の項を確かめる */
function checkSum(ts: Term[]): Term[] {
  if (ts.some((t) => t.c.n === 0)) throw err('かっこの中の 0 は、消してから入れてください');
  if (new Set(ts.map(key)).size < ts.length) throw err('かっこの中に、まとめられる項（同類項）があります。先にまとめてから入れてください');
  return ts;
}
/** そのまとまりを計算した項（積の中の同類項は、まとめてある） */
export function valueOf(it: MItem): Term[] {
  if (it.k === 't') return [it];
  if (it.k === 'd') return it.ts.map((t) => T(qmul(qdiv(t.c, it.by.c), Q(it.neg ? -1 : 1)), mulM(t.m, invM(it.by.m)), t.dec));
  return it.fs.reduce<Term[]>((a, f) => tidy(expandProd(a, f)), [T(1)]).map((t) => mul(t, it));
}
/** 式ぜんぶの答え（同類項をまとめ、次数の高い順。和と差の積だけは 25−x² の順） */
export function answerOf(its: readonly MItem[]): Term[] {
  const one = its.length === 1 ? its[0] : null;
  if (one?.k === 'p' && one.fs.length === 2 && isOne(one)) {
    const j = judge(one.fs[0], one.fs[1]);
    if (j.form === 'pm' && !j.A) return resultOf(j).map((x) => x.t);
  }
  return tidy(its.flatMap(valueOf));
}
/** かっこ（かけ算・わり算）が、1つでもあるか */
export const hasPar = (its: readonly MItem[]): boolean => its.some((x) => x.k !== 't');

/* ---- 書く ---- */

/** 項に id をつけて書く（札にしない） */
function idT(t: Term, first: boolean): string {
  const s = tx(absT(t));
  return t.c.n < 0 ? `@${t.id}{#k{-${s}}}` : `${first ? '' : '+'}@${t.id}{#k{${s}}}`;
}
const inPar = (ts: readonly Term[]): string => ts.map((t, i) => idT(t, i === 0)).join('');
/** 積の、かっこの部分。swap の所（かっこ2つぶん）は、かわりの式にする */
function factorsMx(it: Prod, draw: (ts: readonly Term[]) => string, swap?: { at: number; s: string }): string {
  const P = it.pw ?? it.fs.map(() => 1);
  const one = (ts: readonly Term[], n: number): string => (n ? `(${draw(ts)})${n > 1 ? `^${n}` : ''}` : '');
  let k = 0,
    out = '';
  for (let g = 0; g < P.length; g++) {
    if (swap && k === swap.at) {
      out += swap.s;
      if (P[g] >= 2) out += one(it.fs[k + 2] ?? [], P[g] - 2);
      else g++;
      k += Math.max(2, P[g] >= 2 ? P[g] : 2);
      continue;
    }
    out += one(it.fs[k], P[g]);
    k += P[g];
  }
  return out;
}
/** at 番目と、その次のかっこを、展開した r にかえる */
function replace2(it: Prod, at: number, r: Term[]): Prod {
  const P = it.pw ?? it.fs.map(() => 1),
    pows: number[] = [];
  let k = 0;
  for (let g = 0; g < P.length; g++) {
    if (k === at) {
      pows.push(1);
      if (P[g] > 2) pows.push(P[g] - 2);
      if (P[g] >= 2) k += P[g];
      else {
        g++;
        k += 2;
      }
      continue;
    }
    pows.push(P[g]);
    k += P[g];
  }
  const { pw: _p, ...rest } = it;
  return { ...rest, fs: [...it.fs.slice(0, at), r, ...it.fs.slice(at + 2)], ...(pows.some((n) => n > 1) ? { pw: pows } : {}) };
}
const headT = (it: Prod): Term => T(qabs(it.c), it.m, it.dec);
/** 式ぜんぶ → 記法（id も札もつけない。文・タイトル・選択肢に使う） */
export function multMx(its: readonly MItem[]): string {
  return its
    .map((it, i) => {
      if (it.k === 't') return tx(it, i === 0);
      if (it.k === 'd') return `${it.neg ? '-' : i ? '+' : ''}${it.bar ? `[${sumMx(it.ts)}/${tx(it.by)}]` : `(${sumMx(it.ts)})÷${px(it.by)}`}`;
      if (it.tail) return `${i ? '+' : ''}(${sumMx(it.fs[0])})×${px(T(it.c, it.m, it.dec))}`;
      const k = headT(it);
      return `${it.c.n < 0 ? '-' : i ? '+' : ''}${isOne(k) ? '' : tx(k)}${factorsMx(it, sumMx)}`;
    })
    .join('');
}

/* ==== どの公式かの判定 ==== */

/** sq 平方の公式、pm 和と差の積、ab (x+a)(x+b)、dist 公式なし（全部の組をかける） */
export type Form = 'sq' | 'pm' | 'ab' | 'dist';
export interface Judge {
  form: Form;
  /** 公式の x・a・b にあたる項（符号つき。pm の a は、いつも正。sq・pm の b は a と同じ） */
  X: Term;
  a: Term;
  b: Term;
  /** 公式の形にならべた、2つのかっこ */
  F: Term[];
  G: Term[];
  /** もとのならびから、項の順番を入れかえたか */
  moved: boolean;
  /** おきかえ：1つの文字 A とみるまとまり（無ければ null）。X・a・F・G の中では { A: 1 } という文字になっている */
  A: Term[] | null;
  /** A が、公式の x のところ（true）か、a のところ（false）か */
  inX: boolean;
}
const vA = (): Term => T(1, { A: 1 });
const isA = (t: PT): boolean => key(t) === 'A1';

/** 2つのかっこの積が、どの公式にあてはまるか。(3+x)² は、ふつう (x+3)² とみる。keep: true なら、打ったままの順番でみる（○ に 3、△ に x と決まっているとき） */
export function judge(F: readonly Term[], G: readonly Term[], keep: boolean = false): Judge {
  const none: Judge = { form: 'dist', X: F[0], a: F[0], b: F[0], F: [...F], G: [...G], moved: false, A: null, inX: false };
  if (F.length !== G.length || F.length < 2 || F.length > 3) return none;
  const C = F.filter((f) => G.some((g) => sameT(f, g))),
    O = F.filter((f) => G.some((g) => antiT(f, g))),
    P = F.filter((f) => !C.includes(f)),
    R = G.filter((g) => !F.some((f) => sameT(f, g)));
  const order = (x: readonly Term[], y: readonly Term[]): boolean => x.some((t, i) => !sameT(t, y[i]));
  if (F.length === 2) {
    if (C.length === 2) {
      /* (3+x)² は (x+3)² と見る。(5−x)² は、そのまま */
      const flip = !keep && isNumT(F[0]) && !isNumT(F[1]) && F[1].c.n > 0;
      const [X, a] = flip ? [F[1], F[0]] : [F[0], F[1]];
      return { ...none, form: 'sq', X, a, b: a, F: [X, a], G: [X, a].map(fresh), moved: order([X, a], F) || order([X, a], G) };
    }
    if (C.length !== 1) return none;
    const X = C[0],
      p = P[0],
      q = R[0],
      nf = [X, p],
      ng = [G.find((g) => sameT(g, X))!, q],
      moved = order(nf, F) || order(ng, G);
    if (antiT(p, q)) return { ...none, form: 'pm', X, a: absT(p), b: absT(p), F: nf, G: ng, moved };
    const nums = [...F, ...G].every(isNumT);
    if (key(p) === key(q) && (monoDeg(X.m) > 0 || nums) && X.c.n > 0) return { ...none, form: 'ab', X, a: p, b: q, F: nf, G: ng, moved };
    return none;
  }
  /* 項が3つどうし：同じ部分を A とみる */
  if (C.length === 3) {
    const a = F.find(isNumT) ?? F[2],
      A = F.filter((f) => f !== a);
    return { ...none, form: 'sq', X: vA(), a, b: a, F: [vA(), a], G: [vA(), fresh(a)], A, inX: true };
  }
  if (C.length === 2 && O.length === 1) return { ...none, form: 'pm', X: vA(), a: absT(O[0]), b: absT(O[0]), F: [vA(), O[0]], G: [vA(), R[0]], A: C, inX: true };
  if (C.length === 1 && O.length === 2) {
    const neg = O[0].c.n < 0,
      A = neg ? O.map(negT) : O;
    return { ...none, form: 'pm', X: C[0], a: vA(), b: vA(), F: [C[0], neg ? negT(vA()) : vA()], G: [fresh(C[0]), neg ? vA() : negT(vA())], A, inX: false };
  }
  if (C.length === 2 && key(P[0]) === key(R[0])) return { ...none, form: 'ab', X: vA(), a: P[0], b: R[0], F: [vA(), P[0]], G: [vA(), R[0]], A: C, inX: true };
  return none;
}

/** 公式に出てくる文字。公式の x・a・b が、問題の中の文字とまぎれるときは、○・△・□ で書く。
 *  まぎれるのは：問題に a や b がある、2x のような「文字1つではないもの」を x に入れる、(5+x)(5−x) のように x が公式の a のところに来る、のどれか */
export interface Names {
  x: string;
  a: string;
  b: string;
}
const LATIN: Names = { x: 'x', a: 'a', b: 'b' },
  SHAPE: Names = { x: '○', a: '△', b: '□' };
const clash = (X: PT, F: readonly PT[], G: readonly PT[], A: readonly PT[] = []): boolean =>
  [...F, ...G, ...A].some((t) => t.m.a || t.m.b) || !(qeq(X.c, Q1) && monoDeg(X.m) === 1) || (key(X) !== 'x1' && [...F, ...G].some((t) => t.m.x));
export const namesOf = (j: Judge): Names => (clash(j.X, j.F, j.G, j.A ?? []) ? SHAPE : LATIN);
/** 公式の x に、そのまま文字の x が入るか（ちがうものが入るときは、青で書いて、見分けられるようにする） */
const isX = (j: Judge): boolean => key(j.X) === 'x1' && namesOf(j) === LATIN;

export type FormulaKey = 'ab' | 'sq' | 'sqm' | 'pm';
export const formulaOf = (j: Judge): FormulaKey => (j.form === 'sq' ? (j.a.c.n < 0 ? 'sqm' : 'sq') : j.form === 'pm' ? 'pm' : 'ab');
export const FORMULA_NAME: Record<FormulaKey, string> = { ab: '(x+a)(x+b) の公式', sq: '和の平方の公式', sqm: '差の平方の公式', pm: '和と差の積の公式' };
/** 公式の左辺 L と右辺 R（記法）。a は緑、b は紫。x に、x いがいのものが入るときは、x も青くする。
 *  問題の中の文字とまぎれるときは、(○+△)^2 の形で書く（namesOf）。names で、書き方を決めることもできる */
export function formulaMx(j: Judge | FormulaKey, names?: Names): { L: string; R: string } {
  const f = typeof j === 'string' ? j : formulaOf(j),
    blue = typeof j !== 'string' && !isX(j),
    n = names ?? (typeof j === 'string' ? LATIN : namesOf(j));
  const x = blue ? `#a{${n.x}}` : n.x,
    x2 = blue ? `#a{${n.x}^2}` : `${n.x}^2`,
    a = `#c{${n.a}}`,
    a2 = `#c{${n.a}^2}`,
    b = `#d{${n.b}}`;
  if (f === 'ab') return { L: `(${x}+${a})(${x}+${b})`, R: `${x2}+(${a}+${b})${x}+${a}${b}` };
  if (f === 'pm') return { L: `(${x}+${a})(${x}-${a})`, R: `${x2}-${a2}` };
  const s = f === 'sq' ? '+' : '-';
  return { L: `(${x}${s}${a})^2`, R: `${x2}${s}2${a}${x}+${a2}` };
}

/** 公式の右辺に、数や式を入れた形（まだ計算しない）。はじめ・まん中・おわり のまとまりごとに返す。
 *  id を渡すと、動きのための id がつく。short なら、和を (3−7) のように短く書く（かっこの中に入れるとき） */
export function applied(j: Judge, id: string = '', short: boolean = false): string[] {
  const I = (n: string, s: string): string => (id ? `@${id}${n}{${s}}` : s);
  const one = bare(j.X) && monoDeg(j.X.m) > 0,
    A = absT(j.a);
  const X = (n: string, s: string): string => I(n, isX(j) ? `#k{${s}}` : `#a{${s}}`);
  const ca = (n: string, s: string): string => I(n, `#c{${s}}`),
    cb = (n: string, s: string): string => I(n, `#d{${s}}`);
  const head = X('m0', pw(j.X));
  if (j.form === 'sq') return [head, I('m1', `#k{${j.a.c.n < 0 ? '-' : '+'}2×${ca('a1', tx(A))}×${X('x1', px(j.X))}}`), I('m2', `#k{+${ca('a2', pw(A))}}`)];
  if (j.form === 'pm') return [head, I('m2', `#k{-${ca('a2', pw(A))}}`)];
  const neg = j.a.c.n < 0 || j.b.c.n < 0;
  const [o, c] = neg && !short ? ['\\{', '\\}'] : ['(', ')'];
  const sum = short ? `${ca('a1', tx(j.a))}${cb('b1', tx(j.b, false))}` : `${ca('a1', px(j.a))}+${cb('b1', px(j.b))}`;
  return [head, I('m1', `#k{+${o}${sum}${c}${one ? '' : '×'}${X('x1', px(j.X))}}`), I('m2', `#k{+${ca('a2', px(j.a))}×${cb('b2', px(j.b))}}`)];
}
/** 公式で計算した項（0 になった項は除く）。part は、applied のどのまとまりから来たか */
export function resultOf(j: Judge): { t: Term; part: string }[] {
  const X2 = { t: mul(j.X, j.X), part: 'm0' };
  const all =
    j.form === 'sq'
      ? [X2, { t: mul(mul(T(2), j.a), j.X), part: 'm1' }, { t: mul(j.a, j.a), part: 'm2' }]
      : j.form === 'pm'
        ? [X2, { t: negT(mul(j.a, j.a)), part: 'm2' }]
        : [X2, { t: mul(T(qadd(j.a.c, j.b.c), j.a.m, j.a.dec || j.b.dec), j.X), part: 'm1' }, { t: mul(j.a, j.b), part: 'm2' }];
  return all.filter((x) => x.t.c.n !== 0);
}
/** (x+3)(x-7) や (x+3)^2。公式の順にならべたもの */
const prodMx = (j: Judge): string => (j.form === 'sq' ? `(${sumMx(j.F)})^2` : `(${sumMx(j.F)})(${sumMx(j.G)})`);

/* ==== よくあるまちがい ==== */

/** その積で、中学生がやりがちなまちがいの答えと、その一言。多いものから順 */
export function mistakes(F: readonly Term[], G: readonly Term[], keep: boolean = false): { ts: Term[]; why: string }[] {
  const j = judge(F, G, keep);
  const out: { ts: Term[]; why: string }[] = [];
  const add = (ts: (Term | null | false)[], w: string): void => void out.push({ ts: tidy(ts.filter((t): t is Term => !!t)), why: w });
  const { X, a, b } = j;
  if (j.form !== 'dist' && !j.A) {
    const X2 = mul(X, X),
      a2 = mul(a, a),
      m2 = mul(mul(T(2), a), X);
    /* 2x の 2 を2乗し忘れる：(2x)² を 2x² にする */
    const noSq = (t: Term): Term | null => (!bare(t) && !qeq(qabs(t.c), Q1) && monoDeg(t.m) ? T(qabs(t.c), mulM(t.m, t.m)) : null);
    const half = noSq(X),
      halfA = noSq(a);
    if (j.form === 'sq') {
      add([X2, a2], `まん中の項が足りないよ。たて $${tx(absT(a))}$、よこ $${tx(X)}$ の長方形が2つある`);
      if (a.c.n < 0) add([X2, m2, negT(a2)], `おわりは $${px(a)}×${px(a)}$。負の数を2回かけると、符号はどうなる？`);
      if (half) add([half, m2, a2], `はじめは $${pw(X)}$。$${nMx(X.c)}$ も2乗するよ`);
      if (halfA) add([X2, m2, halfA], `おわりは $${pw(absT(a))}$。$${nMx(qabs(a.c))}$ も2乗するよ`);
      add([X2, mul(a, X), a2], 'まん中の長方形は、1つだけかな？ 図で数えてみよう');
      if (a.c.n < 0) add([X2, negT(a2)], '2乗の差になるのは、符号だけがちがう2つのかっこのときだよ');
      if (a.c.n > 0) add([X2, m2, mul(T(2), a)], `おわりは、$${tx(a)}$ の2倍ではなく2乗だよ`);
    } else if (j.form === 'pm') {
      add([X2, a2], '和と差の積は、2乗の**差**になるよ');
      if (half) add([half, negT(a2)], `はじめは $${pw(X)}$。$${nMx(X.c)}$ も2乗するよ`);
      if (halfA) add([X2, negT(halfA)], `おわりは $${pw(a)}$。$${nMx(a.c)}$ も2乗するよ`);
      add([X2, negT(m2), negT(a2)], 'まん中の2つの項は、たすとどうなる？');
      add([a2, negT(X2)], `ひく順番をたしかめよう。符号が同じ項は $${tx(X)}$ だよ`);
      if (!qeq(a.c, Q1)) add([X2, T(qneg(a.c), mulM(a.m, a.m), a.dec)], `おわりは $${pw(a)}$。2乗するのをわすれていない？`);
      add([X2, m2, a2], '同じかっこの2乗とは、ちがう形だよ。符号をくらべよう');
    } else {
      const s = qadd(a.c, b.c),
        p = qmul(a.c, b.c),
        xm = mulM(a.m, X.m),
        km = mulM(a.m, b.m),
        dec = !!a.dec || !!b.dec,
        S = (v: Rat): Term => T(qmul(v, X.c), xm, dec),
        K = (v: Rat): Term => T(v, km, dec);
      if (!qeq(s, p) && isNumT(a)) add([X2, S(p), K(s)], qeq(X.c, Q1) ? `$${monoMx(X.m)}$ の係数は和、数の項は積。取りちがえていないかな？` : 'まん中は和、おわりは積。取りちがえていないかな？');
      if (half) add([half, S(s), K(p)], `はじめは $${pw(X)}$。$${nMx(X.c)}$ も2乗するよ`);
      if (a.c.n < 0 && b.c.n < 0) add([X2, S(s), K(qneg(p))], `$${px(a)}×${px(b)}$ の符号は、どうなる？ 負の数が2つあるよ`);
      else if (a.c.n * b.c.n < 0) {
        add([X2, S(qneg(s)), K(p)], `和の符号をたしかめよう。$${px(a)}+${px(b)}$ だよ`);
        add([X2, S(s), K(qneg(p))], `$${px(a)}×${px(b)}$ の符号を、たしかめよう`);
      }
      if (!bare(X)) add([X2, T(s, xm, dec), K(p)], `まん中は、和に $${px(X)}$ をかけるよ`);
      add([X2, K(p)], 'まん中の項が足りないよ。長方形は、あと2つある');
      add([X2, S(s), T(s, km, dec)], '数の項は、たし算ではなく、かけ算だよ');
    }
  }
  /* 公式を使わないとき・あとの候補：かけもれと、符号 */
  const all = expandProd(F, G),
    n = G.length;
  const pair = (k: number): string => `$${px(F[Math.floor(k / n)])}×${px(G[k % n])}$`;
  if (F.length === 2 && n === 2) add([all[0], all[3]], `かける組は4つ。${pair(1)} と ${pair(2)} も、かけよう`);
  if (F.length > 1 && n > 2) add(all.slice(0, -1), `${pair(all.length - 1)} の組を、かけわすれていないかな？`);
  const i = all.findIndex((_, k) => F[Math.floor(k / n)].c.n < 0 && G[k % n].c.n < 0);
  if (i >= 0) add(all.map((t, k) => (k === i ? negT(t) : t)), `${pair(i)} の符号を、たしかめよう。負の数が2つあるよ`);
  const q = all.findIndex((t, k) => t.c.n < 0 && k > 0);
  if (q >= 0) add(all.map((t, k) => (k === q ? negT(t) : t)), `${pair(q)} の符号を、たしかめよう`);
  add(all.slice(0, -1), `${pair(all.length - 1)} の組を、かけわすれていないかな？`);
  /* 正しい答えと同じもの・0 になるものは、まちがいにしない */
  const seen = new Set([sumMx(tidy(all))]);
  return out.filter((x) => {
    const s = sumMx(x.ts);
    if (!x.ts.length || seen.has(s)) return false;
    seen.add(s);
    return true;
  });
}
/** まちがいの答えを、選択肢にする。項は、正しい答えと同じ順にならべる（ならび方で、見分けられないように） */
function missNg(F: readonly Term[], G: readonly Term[], k: Term = T(1), keep: boolean = false): [string, string][] {
  const j = judge(F, G, keep),
    ok = j.form === 'dist' ? [] : resultOf(j).map((x) => x.t),
    back = ok.length > 1 && sumMx(ok) !== sumMx(tidy(ok));
  return mistakes(F, G, keep).map((x) => {
    const ts = tidy(x.ts.map((t) => mul(t, k)));
    return [`$${sumMx(back ? ts.reverse() : ts)}$`, x.why];
  });
}
/** 選択肢の式どうしが、見た目はちがっても等しいか（choose の5つめに渡す）。色ペン・中かっこ・A も読める（A と文字の a は、べつの文字） */
export const sameMul = (a: string, b: string): boolean => sameValue(a, b) === '=';

/* ==== 図 ==== */

export type PicKind = 'area' | 'pair' | 'box';
/** 積の図。長方形にできれば面積の図（area）、できなければ、組を結ぶ弧（pair）か、かけ算の表（box） */
export class MulPic {
  readonly F: readonly Term[];
  readonly G: readonly Term[];
  readonly kind: PicKind;
  readonly A: AreaFig | null;
  readonly B: BoxFig | null;
  private readonly pens: ((m: Mono) => Pen) | undefined;
  /** form：使う公式（省くと、公式なしの dist。負の項のある dist は、面積の図にしない）。kind：図の種類を決める。roomy：2つめの長さを長めにかく。
   *  pens：種類ごとの色（省くと、図の中の項で決める。式の札と同じ色にしたいときに）。sumMax：合わせた所にあとで書く、いちばん長い式（areafig.ts） */
  constructor(F: readonly Term[], G: readonly Term[], o: { form?: Form; kind?: PicKind; roomy?: boolean; pens?: (m: Mono) => Pen; sumMax?: string } = {}) {
    this.F = F;
    this.G = G;
    const form = o.form ?? 'dist',
      neg = [...F, ...G].some((t) => t.c.n < 0),
      all = expandProd(F, G),
      like = new Set(all.map(key)).size < all.length;
    const wide = mWidth(mx(`(${sumMx(F)})(${sumMx(G)})`)) > 15 || all.reduce((s, t) => s + mWidth(mx(tx(t, false))) + 1, 0) > 22;
    this.kind = o.kind ?? (fits(F, G) && (!neg || form !== 'dist' || F.length === 1) ? 'area' : F.length === 2 && G.length <= 3 && !like && !wide ? 'pair' : 'box');
    /* 辺の文字の色は、公式の色と同じ：a は緑、b は紫。平方の公式・和と差の積は、たても よこも a。x に、ちがうものが入るときは青 */
    const x: Pen = form === 'dist' || (key(F[0]) === 'x1' && !clash(F[0], F, G)) ? 'k' : 'a';
    /* かっこが1つのとき（2a(3a−5b)）は、よこの辺の色を、式の札（3a・−5b）と同じにする */
    const one = F.length === 1,
      pens = o.pens ?? (one ? pensOf([...all, ...G].map((t) => t.m)) : undefined);
    this.pens = pens;
    const P = pens ? { pens } : {},
      edge = one && pens ? G.map((t) => pens(t.m)) : null;
    this.A = this.kind === 'area' ? new AreaFig(F, G, { rowPen: [x, 'c'], colPen: edge ?? [x, form === 'sq' || form === 'pm' ? 'c' : 'd'], ...P, ...(o.roomy ? { roomy: true } : {}), ...(o.sumMax ? { sumMax: o.sumMax } : {}) }) : null;
    this.B = this.kind === 'box' ? new BoxFig(F, G, { tray: like, ...P, ...(edge ? { colPen: edge } : {}) }) : null;
  }
  private pair(n: number, o: PairOpt = {}): Scene {
    return pairFig(this.F, this.G, n, { ...(this.pens ? { pens: this.pens } : {}), ...o });
  }
  /** 分ける前（かけ算をする前） */
  start(): Scene {
    return this.A ? this.A.start() : this.B ? this.B.view({ show: 0 }) : this.pair(0, { mark: 'par' });
  }
  /** 前のかっこの項ごとに分けた所。かっこが1つだけ（2a(3a−5b)）なら、ますに分けて、まだ計算しない 2a×3a の形で書く */
  strips(): Scene {
    const { F, G, A, B } = this;
    if (F.length === 1) {
      const cellT = (_i: number, j: number): string => {
        const s = `${px(F[0])}×${px(G[j])}`;
        return (A ? A.holds(j, s) : fitSize(s, 320 / (G.length + 0.5)) > 10.5) ? s : '？';
      };
      return A ? A.view({ cellT }) : B ? B.view({ cellT }) : this.pair(0, { mark: 'front' });
    }
    return A ? A.view({ cut: 'row' }) : B ? B.view({ show: 0, hotHead: { row: 0 } }) : this.pair(0, { mark: 'front' });
  }
  /** はじめの n こまで（最後の hot こが光る） */
  upto(n: number, hot: number = 1): Scene {
    const nc = this.G.length,
      h = (i: number, j: number): boolean => i * nc + j < n && i * nc + j >= n - hot;
    return this.A ? this.A.view({ show: n, hot: h }) : this.B ? this.B.view({ show: n, hot: h }) : this.pair(n);
  }
  /** 全部のますに、積を書いた図。j を渡すと、まだ計算しない形（(2x)²・3×5）で書く（公式にあてはめた式と、くらべやすいように） */
  all(j?: Judge): Scene {
    return this.A ? (this.A.isPM ? this.A.view({ swing: 0 }) : this.A.view(j ? { cellT: this.raw(j) } : {})) : this.B ? this.B.view() : this.pair(this.F.length * this.G.length, { hot: false });
  }
  /** まだ計算しない形の、ますの式。ますに入らなければ、計算した形のまま */
  private raw(j: Judge): (p: number, q: number) => string | null {
    const a = pw(absT(j.a)),
      A = this.A!,
      ab = `${px(j.a)}×${px(j.b)}`,
      /* (−4)×(−2) が入らないときは、図の長さで 4×2 と書く（どちらも同じ値） */
      end = j.form === 'sq' ? a : j.form === 'pm' ? `-${a}` : j.a.c.n < 0 && j.b.c.n < 0 && !A.holds(1, ab) ? `${tx(absT(j.a))}×${tx(absT(j.b))}` : ab;
    return (p, q) => (p && q ? (A.holds(1, end) ? end : null) : p + q || !A.holds(0, pw(j.X)) ? null : pw(j.X));
  }
  /** 公式にあてはめた所（まん中の2つの長方形をならべる・切ってはめる）。おわりのますは、まだ計算しない形で書く */
  used(j: Judge): { fig: Scene; tween?: (t: number) => Scene; ms?: number } {
    const A = this.A;
    if (A?.isPM) {
      const fig = A.view({ swing: 1, cellT: this.raw(j) });
      return { fig, tween: A.swinging(fig), ms: 1900 };
    }
    if (A?.canJoin) {
      const fig = A.view({ join: 1, cellT: this.raw(j) });
      return { fig, tween: A.joining(fig), ms: 1700 };
    }
    return { fig: this.all() };
  }
  /** 同類項をまとめた図と、その動き */
  like(ans: readonly Term[]): { fig: Scene; tween?: (t: number) => Scene; ms?: number } {
    const A = this.A;
    if (A?.isPM) {
      const fig = A.view({ swing: 1 });
      return { fig, tween: A.swinging(fig), ms: 1900 };
    }
    if (A?.canJoin) {
      const fig = A.view(this.joined(ans));
      return { fig, tween: A.joining(fig), ms: 1700 };
    }
    if (this.B?.o.tray) {
      const fig = this.B.view({ tray: ans });
      return { fig, tween: this.B.dropping(fig, { tray: ans }), ms: 1500 };
    }
    return { fig: this.all() };
  }
  /** まん中の長方形を1つに合わせた図の指定 */
  joined(ans: readonly Term[]): { join: number; sum: string; sumLen?: string } {
    const m = mulM(this.F[1].m, this.G[0].m),
      t = ans.find((x) => key(x) === monoKey(m)),
      len = qadd(this.F[1].c, this.G[1].c);
    return { join: 1, sum: t ? tx(t) : '', ...(len.n ? { sumLen: tx(T(qabs(len), this.F[1].m, this.F[1].dec)) } : {}) };
  }
}

/** 同類項を、たてにそろえてたす表（展開した式どうしをまとめるとき） */
export interface SumRow {
  /** 左に書く式 */
  label: string;
  /** かっこの前の数・式（1 なら、そのまま書く） */
  k: Term;
  /** かっこの中（k をかける前）の項 */
  ts: readonly Term[];
}
/** none まだ、in かっこの中のまま（−(x²) の形）、out かっこをはずした形 */
export type SumState = 'none' | 'in' | 'out';
export class SumTable {
  private readonly rows: readonly SumRow[];
  private readonly cols: Mono[];
  private readonly pens: (m: Mono) => Pen;
  constructor(rows: readonly SumRow[], pens?: (m: Mono) => Pen) {
    this.rows = rows;
    const all = rows.flatMap((r) => r.ts.map((t) => ({ c: Q1, m: mulM(t.m, r.k.m) })));
    this.pens = pens ?? pensOf(all.map((t) => t.m));
    this.cols = norm(all).map((t) => t.m);
  }
  view(st: readonly SumState[], o: { sum?: boolean; hot?: number; alt?: string } = {}): Scene {
    const val = (r: SumRow, m: Mono): Term | null => {
      const t = r.ts.find((x) => monoKey(mulM(x.m, r.k.m)) === monoKey(m));
      return t ? mul(t, r.k) : null;
    };
    const cells = this.rows.map((r, i): Cell[] =>
      this.cols.map((m) => {
        const s = st[i] ?? 'none',
          v = s === 'none' ? null : val(r, m);
        if (!v) return { v: '' };
        const pen = this.pens(m),
          t = r.ts.find((x) => monoKey(mulM(x.m, r.k.m)) === monoKey(m))!;
        const inner = isMinus(r.k) ? `-(${tx(t)})` : `${px(r.k)}×${px(t)}`;
        return { v: s === 'in' && !isOne(r.k) ? inner : tx(v), pen, fill: pen, bold: true, ...(o.hot === i ? { hot: true } : {}) };
      }),
    );
    const tot = this.cols.map((m): Cell => {
      const c = this.rows.reduce((s, r) => qadd(s, val(r, m)?.c ?? Q0), Q0);
      return o.sum ? { v: c.n ? tx(T(c, m, this.rows.some((r) => r.ts.some((t) => t.dec)))) : '0', pen: c.n ? this.pens(m) : 'g', bold: true } : { v: '' };
    });
    const head: Cell[] = [{ v: '' }, ...this.cols.map((m): Cell => ({ v: monoDeg(m) ? up(monoMx(m)) : '数', pen: 'g' }))];
    /* ますの中の式は、ここで大きさを決めて書く（表の部品は、かっこの多い式の幅を小さく見積もるので、はみ出すことがある） */
    const lw = Math.min(this.cols.length > 3 ? 118 : 138, Math.max(56, ...this.rows.map((r) => emWide(r.label) * 14 + 14))),
      cw = (327 - lw) / this.cols.length;
    const blank = (c: Cell): Cell => ({ ...c, v: '' });
    const body: Cell[][] = [head, ...this.rows.map((_, i) => [{ v: '' }, ...cells[i].map(blank)]), ...(this.rows.length > 1 ? [[{ v: '合計', pen: 'g' as const }, ...tot]] : [])];
    const t = table('s', body, { head: 'both', rowH: this.rows.length > 2 ? 32 : 36, cols: [lw, ...this.cols.map(() => cw)], size: 15 });
    this.rows.forEach((r, i) => {
      t.els.push(txt(`sl${i}`, at(...t.mid(i + 1, 0)), r.label, { size: fitSize(r.label, lw, 14, 9), enter: 'none' }));
      cells[i].forEach((c, k) => c.v && t.els.push(txt(`sc${i}-${k}`, at(...t.mid(i + 1, k + 1)), c.v, { size: fitSize(c.v, cw, 15, 9), pen: c.pen, bold: true, enter: 'pop', ...(c.hot ? { hot: true } : {}) })));
    });
    const said = this.rows.map((r, i) => (st[i] === 'none' ? '' : `${plain(r.label)} は ${plain(sumMx(r.ts.map((x) => mul(x, r.k))))}`)).filter(Boolean);
    return paper(t.els, t.h, o.alt ?? `同類項を、たてにそろえた表。${said.join('、') || '中は、まだ空'}${o.sum ? '。いちばん下に合計' : ''}`);
  }
}

/* ==== なぜ？ ==== */

const areaOf = (j: Judge): AreaFig | null => new MulPic(j.F, j.G, { form: j.form }).A;
/** 「1つぶんの長さ」のうすい線の説明を出すか（小さい整数どうしのとき） */
const smallInt = (t: Term, m: number): boolean => t.c.d === 1 && t.c.n > 0 && t.c.n <= m;

/** なぜ、全部の組をかけるのか */
export function whyAll(F: readonly Term[], G: readonly Term[]): Why {
  const n = F.length * G.length,
    all = expandProd(F, G),
    two = F.length === 2 && G.length === 2;
  const p = new MulPic(F, G),
    area = p.A ?? (two && fits(F, G) && all.every((t) => t.c.n > 0) ? new MulPic(F, G, { kind: 'area' }).A : null);
  const blocks: WhyBlock[] = [];
  if (F.length === 2 && G.length <= 3 && new MulPic(F, G, { kind: 'pair' }).kind === 'pair' && mWidth(mx(`(${sumMx(F)})(${sumMx(G)})`)) < 16) blocks.push({ play: [...Array(n).keys()].map((i) => pairFig(F, G, i + 1)), note: 'かける組を、もれなく1回ずつ' });
  if (area) blocks.push({ play: [area.start(), area.view({ cut: 'row' }), area.view()], note: `長方形を分けると、部分は $${n}$ つ。ぜんぶたして、はじめて、もとの面積になる` });
  else blocks.push({ lines: [calc0('(10+2)×(10+3)'), calc('100+30+20+6'), calc('156')], note: '数でも同じ。$12×13=156$ になるのは、4つの組をぜんぶたしたとき' });
  if (!blocks.some((x) => 'play' in x)) blocks.push({ text: `前のかっこに $${F.length}$ 項、うしろのかっこに $${G.length}$ 項。だから、組は $${F.length}×${G.length}=${n}$ つある。` });
  return why(
    `なぜ、${n}つもかけるの？`,
    '前のかっこの**どの項も**、うしろのかっこの**どの項にも**、1回ずつかける。',
    blocks,
    two ? `$${sumMx([all[0], all[3]])}$ だけにすると、$${tx(all[1])}$ と $${tx(all[2])}$ がぬけてしまう。` : 'かけたあとで、項の数をかぞえると、かけわすれを見つけられるよ。',
  );
}
/** 長方形を合わせるとちゅうの1枚。分数の長さだと、とちゅうで文字が重なることがあるので、重ならない所をえらぶ */
const midJoin = (A: AreaFig): Scene[] => [0.5, 0.35, 0.65, 0.2, 0.8].map((t) => A.view({ join: t })).filter((s) => !sceneProblems(s).length).slice(0, 1);
/** (x+a)(x+b)：なぜ和と積になるのか */
export function whyAB(j: Judge): Why {
  const A = areaOf(j),
    s = qadd(j.a.c, j.b.c),
    one = bare(j.X),
    x = tx(j.X),
    op = expandProd(j.F, j.G),
    sum = `${px(j.a)}+${px(j.b)}`;
  const mid = mul(T(s, j.a.m, j.a.dec), j.X);
  return why(
    'なぜ、和と積が出てくるの？',
    `$${x}$ のつく長方形は2つあるので、**たす**。角の長方形は、たてとよこの長さを**かける**。`,
    [
      ...(A?.canJoin ? [{ play: [A.start(), A.view(), ...midJoin(A), A.view({ join: 1, sum: s.n ? tx(mid) : '', ...(s.n ? { sumLen: tx(absT(T(s, j.a.m, j.a.dec))) } : {}) })], note: `$${tx(op[1])}$ と $${tx(op[2])}$ は、どちらも長さ $${x}$ の長方形。ならべると1つになる` }] : []),
      { lines: [calc0(sumMx(op)), calc(`${tx(op[0])}+\\{${sum}\\}${one ? '' : '×'}${px(j.X)}+${px(j.a)}×${px(j.b)}`)], note: `まん中は $${sum}$、おわりは $${px(j.a)}×${px(j.b)}$` },
    ],
    j.a.c.n < 0 || j.b.c.n < 0 ? `$${namesOf(j).a}$ や $${namesOf(j).b}$ に入るものに $-$ がつくときは、**符号ごと**入れる。和も積も、正負の数の計算になるよ。` : '「まん中が和、おわりが積」。反対にしないように。',
  );
}
/** 平方の公式：なぜ、まん中が2倍なのか・ひくのに、なぜおわりが ＋ なのか */
export function whySq(j: Judge): Why {
  const A = areaOf(j),
    a = absT(j.a),
    r = resultOf(j).map((x) => x.t),
    X2 = tx(r[0]),
    a2 = tx(r[2]);
  if (j.a.c.n < 0) {
    const band = tx(mul(a, j.X));
    return why(
      'なぜ、おわりの符号は ＋ なの？',
      '帯を2本ひくと、角を**2回ひいた**ことになる。1回ぶん、**たしてもどす**。',
      [
        ...(A?.canJoin ? [{ play: A.peel(), ms: 950, note: `$${band}$ の帯を2本とりたい。でも、角が $${a2}$ だけ足りないので、先にたしておく` }] : []),
        { lines: ctr(`${pw(j.a)}=${px(j.a)}×${px(j.a)}=+${a2}`), note: '負の数どうしの積は、正の数' },
      ],
      `おわりの項は $-${a2}$ ではないよ。`,
    );
  }
  const num = isNumT(j.a) && key(j.X) === 'x1' && bare(j.X) && a.c.d === 1 && a.c.n < 10;
  return why(
    'なぜ、まん中は2倍になるの？',
    `たて $${tx(a)}$、よこ $${tx(j.X)}$ の長方形が、**2つ**できるから。`,
    [
      ...(A?.canJoin ? [{ play: [A.start(), A.view({ show: 1 }), A.view({ show: 2 }), A.view({ show: 3 }), A.view(), A.view({ join: 0.5 }), A.view({ join: 1, sum: tx(r[1]), sumLen: tx(mul(T(2), a)) })], note: `同じ大きさの長方形が2つ。合わせて $2×${tx(mul(a, j.X))}$` }] : []),
      ...(num ? [{ lines: [calc0(`(10+${nMx(a.c)})^2`), calc(`${10 + a.c.n}^2=${(10 + a.c.n) ** 2}`)], note: `数でたしかめると、$10^2+${nMx(a.c)}^2=${100 + a.c.n ** 2}$ では足りない` }] : [{ lines: [calc0(sumMx(expandProd(j.F, j.G))), calc(sumMx(r))], note: 'まん中の2つは、同じ項' }]),
    ],
    `$${X2}+${a2}$ とするのが、いちばん多いまちがい。まん中の長方形2つを、わすれないように。`,
  );
}
/** 和と差の積：なぜ、まん中が消えるのか */
export function whyPM(j: Judge): Why {
  const A = areaOf(j),
    o = expandProd(j.F, j.G);
  return why(
    'なぜ、まん中の項は消えるの？',
    `$${tx(o[1])}$ と $${tx(o[2])}$ は、符号だけがちがう。たすと **0** になる。`,
    [
      ...(A?.isPM ? [{ play: [0, 0.3, 0.5, 0.7, 1].map((t) => A.view({ swing: t })), ms: 600, note: `はみ出した部分を切って、横にはめる。正方形 $${tx(o[0])}$ から、角の $${tx(negT(o[3]))}$ だけが欠けた形` }] : []),
      { lines: [calc0(sumMx(o)), calc(sumMx([o[0], o[3]]))], note: '残るのは、2乗の項が2つだけ' },
    ],
    `順番に気をつけよう。**符号が同じ項**の2乗から、**符号がちがう項**の2乗をひく。`,
  );
}
/** (3x)² は、なぜ 9x² なのか */
export function whyPow(X: Term): Why {
  const k = X.c,
    a = absT(X),
    l = monoMx(X.m),
    bad = tx(T(qabs(k), mulM(X.m, X.m), X.dec));
  if (!l || qeq(qabs(k), Q1))
    return why(`${plain(pw(X))} は、どう計算するの？`, '2乗は「同じものを**2回かける**」こと。', [{ lines: [calc0(pw(X)), calc(`${px(X)}×${px(X)}`), calc(tx(mul(X, X)))] }], '2倍（$×2$）と、まちがえないように。');
  return why(
    `${plain(pw(a))} は、${plain(bad)} ではないの？`,
    `2乗は「$${tx(a)}$ を2回かける」こと。前の数も、文字も、**どちらも2回**かける。`,
    [
      ...(smallInt(a, 5) && a.c.n > 1 && monoDeg(a.m) === 1 ? [{ fig: new AreaFig([a], [a]).view(), note: `1辺が $${tx(a)}$ の正方形。中に、1辺 $${l}$ の正方形が $${a.c.n}×${a.c.n}=${a.c.n ** 2}$ こある` }] : []),
      { lines: [calc0(`(${tx(a)})^2`), calc(`${nMx(a.c)}×${nMx(a.c)}×${l}×${l}`), calc(tx(mul(a, a)))] },
    ],
    `かっこの2乗は、かっこの中の**ぜんぶ**にかかる。かっこの無い $${bad}$ とは、ちがう式だよ。`,
  );
}
/** 展開した式を、かっこに入れたまま書くわけ。k は、かっこの前の数や式 */
export function whyKeepPar(k: Term, inner: readonly Term[]): Why {
  const neg = k.c.n < 0,
    unit = isMinus(k),
    h = unit ? '-' : tx(k),
    n = qabs(k.c).d === 1 && !qeq(qabs(k.c), Q1) ? nMx(qabs(k.c)) : '2';
  return why(
    'なぜ、かっこに入れたまま書くの？',
    `前の $${h}$ は、展開した式の**ぜんぶ**にかかる。かっこは、その目印。`,
    [
      neg
        ? { lines: [calc0('10-(3+2)'), calc('10-5=5')], note: 'かっこをつけずに $10-3+2$ と書くと、$9$ になってしまう' }
        : { lines: [calc0(`${n}(3+4)`), calc(`${n}×7=${Number(n) * 7}`)], note: `かっこをつけずに $${n}×3+4$ と書くと、$${Number(n) * 3 + 4}$ になってしまう` },
      { lines: ctr(`${h}(${sumMx(inner)})`), note: `いちばんうしろの $${tx(inner[inner.length - 1])}$ にも、$${h}$ がかかっている` },
    ],
    'かっこは、次の手で1つずつはずす。いっぺんにやろうとすると、符号をまちがえやすいよ。',
  );
}
/** かっこをはずす手の「なぜ？」 */
export function whyOpen(k: Term, inner: readonly Term[]): Why {
  const out = inner.map((t) => mul(t, k));
  if (isMinus(k)) {
    const ps = inner.map((t, i) => `${i ? '+' : ''}(-1)×${px(t)}`),
      h = lineMinWidth(calc(ps.join(''))) > 23 ? Math.ceil(ps.length / 2) : ps.length;
    return why(
      'かっこの前の − は、どうするの？',
      '$-(…)$ は、$-1$ をかけること。中の**すべての項の符号が変わる**。',
      [{ lines: [calc0(`-(${sumMx(inner)})`), calc(ps.slice(0, h).join('')), ...(h < ps.length ? [calc0(ps.slice(h).join(''))] : []), calc(sumMx(out))] }],
      'はじめの項だけ符号を変えて、うしろを変えわすれるまちがいが、とても多い。',
    );
  }
  if (isOne(k))
    return why(
      '前が ＋ のかっこは、どうするの？',
      '$+(…)$ は、中の式を**そのまま**たすこと。符号は変わらない。',
      [{ lines: [calc0('10+(3-2)'), calc('10+3-2'), calc('11')], note: 'かっこがあっても無くても、同じ答え' }],
      '符号が変わるのは、前が $-$ のかっこだけ。',
    );
  const p = new MulPic([k], inner);
  return why(
    'かっこの前は、どこにかけるの？',
    `$${tx(k)}$ を、かっこの中の**どの項にも**かける。`,
    [p.A ? { play: [p.start(), p.all()], note: `長方形を分けると、部分は $${inner.length}$ つ。どれも、たては $${tx(k)}$` } : { lines: [calc0(`${tx(k)}(${sumMx(inner)})`), calc(inner.map((t, i) => `${i ? '+' : ''}${px(k)}×${px(t)}`).join('')), calc(sumMx(out))].filter((l) => lineMinWidth(l) < 23) }],
    'うしろの項に、かけわすれないように。符号も、つけたままかけるよ。',
  );
}
/** 単項式どうしのかけ算：係数どうし・文字どうし */
export function whyMono(a: Term, b: Term): Why {
  const r = mul(a, b),
    la = monoMx(a.m),
    lb = monoMx(b.m),
    v = la && la === lb ? la : '';
  const tile = smallInt(a, 5) && smallInt(b, 6) && la && lb && a.c.n * b.c.n > 1 && monoDeg(a.m) === 1 && monoDeg(b.m) === 1;
  return why(
    v ? `${plain(v)}×${plain(v)} は、2${plain(v)} ではないの？` : la && lb ? '文字と文字は、どうかけるの？' : '数と文字の項は、どうかけるの？',
    `係数どうし、文字どうしを、べつべつにかける。${v ? `$${v}×${v}$ は、$${v}$ を**2回かける**ので $${tx(mul(T(1, a.m), T(1, b.m)))}$。` : ''}`,
    [
      ...(tile ? [{ fig: new AreaFig([a], [b]).view(), note: `$${tx(mul(T(1, a.m), T(1, b.m)))}$ のますが、$${nMx(a.c)}×${nMx(b.c)}=${a.c.n * b.c.n}$ こならんでいる` }] : []),
      { lines: [calc0(`${px(a)}×${px(b)}`), ...(la && lb && !(qeq(a.c, Q1) && qeq(b.c, Q1)) ? [calc(`${pMx(a.c)}×${pMx(b.c)}×${la}×${lb}`)] : []), calc(tx(r))] },
    ],
    v ? `たし算の $${v}+${v}=2${v}$ と、かけ算の $${v}×${v}=${tx(mul(T(1, a.m), T(1, b.m)))}$ は、ちがう計算だよ。` : undefined,
  );
}
/** 1つの項を、かっこの全部の項にかけるわけ */
export function whyEach(k: Term, ts: readonly Term[]): Why {
  const p = new MulPic([k], ts);
  return why(
    'なぜ、全部の項にかけるの？',
    `$${tx(k)}×(…)$ は、かっこの中の**ぜんぶ**に $${tx(k)}$ をかけること。`,
    [
      { play: [p.start(), ...ts.map((_, i) => p.upto(i + 1))], note: p.A ? `たて $${tx(k)}$ の長方形を分けると、どの部分も、たては $${tx(k)}$` : `$${tx(k)}$ の行の、どのますもうめる` },
      { lines: [calc0('2×(3+4)'), calc('2×3+2×4'), calc('14')], note: '$2×3+4=10$ では、$4$ に $2$ をかけていない' },
    ],
    `$${sumMx([mul(k, ts[0]), ...ts.slice(1)])}$ のように、うしろの項にかけわすれるまちがいが多い。`,
  );
}
/** A とおいていいわけ。pen は、A の色（公式の x にあたるなら青、a にあたるなら緑） */
export function whyLet(A: readonly Term[], F: readonly Term[], G: readonly Term[], pen: 'a' | 'c' = 'a'): Why {
  const s = sumMx(A);
  const show = (H: readonly Term[]): [string, string] => {
    const same = A.every((a) => H.some((h) => sameT(h, a)));
    const rest = H.filter((h) => !A.some((a) => sameT(same ? a : negT(a), h)));
    if (same && sameT(H[0], A[0])) {
      const r = rest.map((t) => tx(t, false)).join('');
      return [`#${pen}{${s}}${r}`, `#${pen}{\\A}${r}`];
    }
    const r = sumMx(rest),
      g = same ? '+' : '-';
    return [`${r}${g}#${pen}{(${s})}`, `${r}${g}#${pen}{\\A}`];
  };
  const f = show(F),
    g = show(G),
    par = (x: string): string => (x.includes('(') ? `\\{${x}\\}` : `(${x})`);
  return why(
    'A とおいても、いいの？',
    `同じ式には、同じ名前をつけてよい。$${s}$ を、**1つのもの**とみる。`,
    [
      { lines: [ctr(`${par(f[0])}${par(g[0])}`), ctr(`(${f[1]})(${g[1]})`)], note: '項が3つの式が、項が2つの式に見える' },
      { text: `このままかけると、組は $3×3=9$ つ。項が2つになれば、おぼえた公式が使える。` },
    ],
    `さいごに、$\\A$ を $${s}$ に**もどす**のをわすれないように。`,
  );
}

/* ==== 手を組み立てる ==== */

export interface MultiOpt {
  /** 式を行にする。first は、はじめの行。省くと「= 式」（はじめの行は = なし） */
  line?: (mx: string, first: boolean) => Line;
  /** やってみるの問いをつける（省くと、つける） */
  quiz?: boolean;
  /** 図をつける（省くと、つけない） */
  fig?: boolean;
  /** ぜんぶの手を1まとまりにする。文字を書くと、まとまりの名前になる */
  fold?: boolean | string;
  /** fold のときの、いまの目的 */
  goal?: string;
  /** 公式を使わず、全部の組を1つずつかける */
  dist?: boolean;
  /** false なら、「使う公式をえらぶ」手を出さない（問題の中に、もう公式が書いてあるとき） */
  pick?: boolean;
  /** (3+x)² を (x+3)² にならべかえない（公式のどこに何を入れるかが、もう決まっているとき） */
  keep?: boolean;
}
/** kA の A を、もとの式 s にもどした形。6A は 6(x+y)、2cA は 2c(a+b)。A のほかの文字も、わすれずにつける */
const backA = (t: Term, s: string): string => {
  const k = T(t.c, Object.fromEntries(Object.entries(t.m).filter(([v]) => v !== 'A')), t.dec);
  return `${isOne(k) ? '' : isMinus(k) ? '-' : tx(k)}(${s})`;
};
/** 1行の幅の上限（em）。これをこえたら、2行に分ける */
const WIDE = 22.4;
const cut40 = (s: string): string => ([...s].length > 40 ? [...s].slice(0, 39).join('') + '…' : s);
/** 説明の文の中の式が長すぎるときは、省く */
const short = (list: readonly string[], max: number = 60): string => {
  const out: string[] = [];
  let n = 0;
  for (const s of list) {
    n += plain(s.replace(/\$/g, '')).length;
    if (n > max && out.length) return `${out.join('、')} など`;
    out.push(s);
  }
  return out.join('、');
};
type Move = { fig?: Scene; tween?: (t: number) => Scene; ms?: number };

/** 式を展開して、同類項をまとめるまで。使い方は、このファイルの先頭 */
export class Multi {
  readonly b: Builder;
  /** はじめの式 */
  readonly src: readonly MItem[];
  /** いまの式 */
  its: MItem[];
  readonly o: MultiOpt;
  private readonly pens: (m: Mono) => Pen;
  /** solo かっこの積が1つ／one 1つだが、前に数がある・3つ以上の積／div わり算1つ／sum いくつかの和 */
  private readonly mode: 'solo' | 'one' | 'div' | 'sum';
  /** くわしく見せるか（1つの積だけを、図つきで展開する問題） */
  private readonly big: boolean;
  private pic: MulPic | null = null;
  private first: Scene | undefined;
  private table: SumTable | null = null;
  private box: BoxFig | null = null;
  private st: SumState[] = [];
  /** おきかえをもどしたあとの、かっこをはずす手で出す図 */
  private later: Scene | null = null;

  constructor(b: Builder, src: string | E | readonly MItem[], o: MultiOpt = {}) {
    this.b = b;
    this.src = Array.isArray(src) ? src : multOf(src as string | E);
    this.its = [...this.src];
    this.o = o;
    const seen = this.src.flatMap((it): PT[] => (it.k === 'p' ? [...it.fs.reduce<Term[]>((a, f) => expandProd(a, f), [T(it.c, it.m)]), ...it.fs.reduce<Term[]>((a, f) => expandProd(a, f), [T(1)])] : it.k === 'd' ? [...it.ts, ...valueOf(it)] : [it]));
    this.pens = pensOf(seen.map((t) => t.m));
    const one = this.src.length === 1 ? this.src[0] : null;
    this.mode = !one ? 'sum' : one.k === 'd' ? 'div' : one.k === 'p' && (one.fs.length === 1 || (one.fs.length === 2 && isOne(one))) ? 'solo' : 'one';
    this.big = this.mode === 'solo' && !o.fold && !o.line;
    if (o.fig) this.makeFig(one);
  }
  private makeFig(one: MItem | null): void {
    if (!one) {
      const rows = this.src.map((it): SumRow => (it.k === 't' ? { label: tx(it), k: T(1), ts: [it] } : it.k === 'd' ? { label: multMx([it]), k: T(1), ts: valueOf(it) } : { label: multMx([it]), k: T(it.c, it.m, it.dec), ts: valueOf({ ...it, c: Q1, m: {} }) }));
      this.table = new SumTable(rows, this.pens);
      this.st = this.src.map((it) => (it.k === 't' ? 'out' : 'none'));
      this.first = this.table.view(this.st);
    } else if (one.k === 'd') {
      this.box = new BoxFig(
        [one.by],
        valueOf(one).map((t) => (one.neg ? negT(t) : t)),
        quotNeg(one) ? {} : { mark: 'たて' },
      );
      this.first = this.box.view({ heads: 0, alt: quotNeg(one) ? `左が ${plain(tx(one.by))}、ますが ${one.ts.map((t) => plain(tx(t))).join('、')} の、かけ算の表。上に入る式は、まだ分からない` : `面積が ${plain(sumMx(one.ts))} で、たてが ${plain(tx(one.by))} の長方形。よこの長さは、まだ分からない` });
    } else if (one.k === 'p') {
      if (one.fs.length === 1) this.pic = new MulPic([T(one.c, one.m, one.dec)], one.fs[0], { pens: this.pens });
      else {
        const [p, q] = this.pair(one),
          [F, G] = [one.fs[p], one.fs[q]],
          j = this.judge(F, G);
        /* 3A を 3(x−y) にもどしても、図の中に書けるように、場所をあけておく */
        const kA = j.A && j.inX ? resultOf(j).find((x) => x.t.m.A === 1) : undefined,
          room = kA ? { sumMax: backA(kA.t, sumMx(j.A!)) } : {};
        this.pic = new MulPic(j.A ? j.F : F, j.A ? j.G : G, { form: j.form, roomy: !!j.A && !j.inX, ...room });
        /* おきかえの前は、もとの長さのまま書いておく */
        if (j.A && this.pic.A) this.first = new AreaFig(j.F, j.G, { whole: [sumMx(F), sumMx(G)], roomy: !j.inX, ...room }).view({ cut: 'none' });
      }
      this.first ??= this.pic.start();
    }
  }
  private judge(F: readonly Term[], G: readonly Term[]): Judge {
    return this.o.dist ? { ...judge([], []), F: [...F], G: [...G], X: F[0], a: F[0], b: F[0] } : judge(F, G, this.o.keep);
  }
  /** はじめの行 */
  line(): Line[] {
    return this.lines(
      this.its.map((it, i) => this.item(it, i === 0)),
      true,
    );
  }
  /** はじめの図（fig: true のとき） */
  fig(): Scene | undefined {
    return this.first;
  }
  /** はじめの図の種類（area 面積／pair 弧／box かけ算の表）。和の表・わり算・図なしのときは null。文を図に合わせたいときに見る */
  get picKind(): PicKind | null {
    return this.pic?.kind ?? null;
  }
  /** 答えの項（run のあと） */
  get terms(): Term[] {
    return this.its.every((t) => t.k === 't') ? (this.its as Term[]) : answerOf(this.src);
  }
  /** 答えの式（記法） */
  get result(): string {
    return sumMx(this.terms);
  }
  /** 答えの欄に書く形（$ つき）。長い式は、折り返せるように2つに分かれる */
  get answer(): string {
    return ansMx(this.terms);
  }
  /** 数を入れて、もとの式と答えをくらべる文 */
  check(): string {
    return checkBy(this.src, this.terms);
  }

  /* ---- 書く ---- */
  /** まとまり1つ → 記法。card なら、項を札にする。swap は、積の一部をほかの式にかえて書くとき */
  private item(it: MItem, first: boolean, swap?: { at: number; s: string }): string {
    const sign = (neg: boolean): string => (neg ? '-' : first ? '' : '+');
    if (it.k === 't') return idT(it, first);
    if (it.k === 'd') return `${sign(!!it.neg)}${it.bar ? `[${inPar(it.ts)}/${tx(it.by)}]` : `(${inPar(it.ts)})÷${px(it.by)}`}`;
    if (it.tail && !swap) return `${first ? '' : '+'}(${inPar(it.fs[0])})×${wr(T(it.c, it.m, it.dec), it.id)}`;
    const h = headT(it),
      head = isOne(h) ? '' : `@${it.id}{#k{${tx(h)}}}`;
    if (!swap) return `${sign(it.c.n < 0)}${head}${factorsMx(it, it.fs.length === 1 ? (ts) => cardsOf(ts, this.pens).join('') : inPar)}`;
    /* 積が2つだけで、前に何も無いなら、かっこは要らない */
    if (it.fs.length === 2 && isOne(it)) return `${first || swap.s.startsWith('-') ? '' : '+'}${swap.s}`;
    const par = swap.s.includes('(') ? `\\{${swap.s}\\}` : `(${swap.s})`;
    return `${sign(it.c.n < 0)}${head}${factorsMx(it, inPar, { at: swap.at, s: par })}`;
  }
  /** いまの式。項は札にする */
  private parts(i: number = -1, swap?: { at: number; s: string }): string[] {
    return this.its.map((it, k) => (it.k === 't' ? cardP(it, this.pens, k === 0) : this.item(it, k === 0, k === i ? swap : undefined)));
  }
  /** 長い式は、2行に分ける */
  private lines(parts: readonly string[], first: boolean = false): Line[] {
    const own = this.o.line;
    if (own) return [own(parts.join(''), first)];
    const mk = (m: string, f: boolean): Line => (f ? calc0(m) : calc(m));
    const whole = mk(parts.join(''), first);
    if (lineMinWidth(whole) <= WIDE || parts.length < 2) return [whole];
    const out: string[] = [];
    let cur = '';
    for (const p of parts) {
      if (cur && mWidth(mx(cur + p)) + 1.35 > WIDE) {
        out.push(cur);
        cur = '';
      }
      cur += p;
    }
    out.push(cur);
    return out.map((s, i) => (i ? calc0(s) : mk(s, first)));
  }
  private get ask(): boolean {
    return this.o.quiz !== false;
  }
  private group(o: { label: string; goal: string; desc: string; quiz?: Quiz[] }): void {
    if (this.o.fold) return;
    const { quiz, ...r } = o;
    this.b.group({ ...r, goal: cut40(r.goal), ...(this.ask && quiz?.length ? { quiz } : {}) });
  }
  private step(lines: Line | Line[], o: StepOpt): void {
    this.b.step(lines, o);
  }
  /** 手が1つだけのまとまり */
  private put(lines: Line | Line[], o: { label: string; goal: string; desc: string; quiz?: Quiz[] } & StepOpt): void {
    const { quiz, goal, ...rest } = o;
    this.group({ label: o.label, goal, desc: o.desc, quiz });
    this.step(lines, rest);
  }

  /* ---- 解く ---- */
  /** 手をぜんぶ足して、答えの項を返す */
  run(): Term[] {
    const { o } = this;
    if (o.fold) {
      const ans = answerOf(this.src);
      this.b.group({
        label: typeof o.fold === 'string' ? o.fold : '展開して整理する',
        goal: o.goal ?? 'かっこをはずして、同類項をまとめる',
        desc: `$${multMx(this.src)}=${sumMx(ans)}$`,
        ...(this.ask ? { quiz: this.quizAll('展開すると、どれ？', ans) } : {}),
      });
    }
    const todo = this.its.filter((x): x is Prod => x.k === 'p' && x.fs.length > 1);
    todo.forEach((s, n) => {
      for (;;) {
        const i = this.its.findIndex((x) => x.id === s.id),
          it = this.its[i];
        if (!it || it.k !== 'p' || it.fs.length < 2) break;
        this.product(i, todo.length > 1 ? `${n + 1}つめの積` : '');
      }
    });
    while (this.its.some((it) => it.k === 'd')) this.divide();
    if (this.its.some((it) => it.k === 'p')) this.open();
    this.collect();
    return this.terms;
  }

  /** 3つ以上の積のとき、先にかける2つをえらぶ。公式が使える組があれば、それを先に */
  private pair(it: Prod): [number, number] {
    const n = it.fs.length;
    if (n === 2) return [0, 1];
    let k = 0;
    for (const p of it.pw ?? []) {
      if (p > 1) return [k, k + 1];
      k += p;
    }
    if (!this.o.dist) for (let g = 1; g < n; g++) for (let p = 0; p + g < n; p++) if (judge(it.fs[p], it.fs[p + g]).form !== 'dist') return [p, p + g];
    return [0, 1];
  }
  private product(i: number, name: string): void {
    let it = this.its[i] as Prod;
    const [p, q] = this.pair(it);
    if (q > p + 1) {
      /* はなれた2つが公式の形なら、となりに動かしてからかける */
      const fs = [...it.fs],
        [g] = fs.splice(q, 1);
      fs.splice(p + 1, 0, g);
      it = { ...it, fs };
      this.its[i] = it;
      this.put(this.lines(this.parts()), {
        label: 'かける順番を変える',
        goal: '公式が使える2つを、となりにする',
        desc: `$(${sumMx(fs[p])})$ と $(${sumMx(g)})$ をとなりにすると、公式が使える`,
        why: why('かける順番を、変えてもいいの？', 'かけ算は、**どの順番でかけても**答えが同じ。', [{ lines: ctr('2×7×5=2×5×7=70'), note: '$2×5=10$ を先にすると、計算がらくになるのと同じ' }], 'たし算やひき算がまざった所をこえて動かしては、いけないよ。'),
        quiz: choose('先にかけるとよいのは、どの2つ？', `$(${sumMx(fs[p])})(${sumMx(g)})$`, fs.flatMap((x, a) => fs.slice(a + 1).map((y, b): Ng => (a === p && a + 1 + b === p + 1 ? null : [`$(${sumMx(x)})(${sumMx(y)})$`, '公式が使える組を、さがしてみよう'])))),
      });
    }
    const F = it.fs[p],
      G = it.fs[p + 1],
      j = this.judge(F, G),
      big = this.big && it.id === this.src[0].id;
    if (j.form !== 'dist' && j.A) return this.letA(i, it, p, j, big);
    if (big && j.moved) this.reorder(i, it, j);
    if (j.form === 'dist') return big ? this.distBig(i, it, F, G) : this.distFold(i, it, p, F, G, name);
    return big ? this.formulaBig(i, it, j) : this.formulaFold(i, it, p, j, name);
  }
  /** 項の順番を、公式の形にそろえる */
  private reorder(i: number, it: Prod, j: Judge): void {
    const [F0, G0] = it.fs;
    this.its[i] = { ...it, fs: [j.F, j.G], ...(j.form === 'sq' ? { pw: [2] } : {}) };
    if (this.pic) this.pic = new MulPic(j.F, j.G, { form: j.form });
    const rows = [F0, G0].map((f, k): Line | null => (sumMx(f) === sumMx(k ? j.G : j.F) ? null : ctr(`${sumMx(f)}=${sumMx(k ? j.G : j.F)}`))).filter((l): l is Line => !!l);
    this.put(this.lines(this.parts()), {
      label: '項の順番をそろえる',
      goal: '公式の形に見えるように、項をならべかえる',
      desc: `たし算は、順番を変えても同じ。両方にある $${tx(j.X)}$ を、前にそろえる`,
      fig: this.pic?.start(),
      why: why('順番を変えてもいいの？', '式は、項の**たし算**。たし算は、ならべる順番を変えても答えが同じ。', [{ lines: rows.slice(0, j.form === 'sq' ? 1 : 2), note: '符号は、いつも項といっしょに動かす' }], '順番をそろえると、どの公式の形かが、ひと目で分かるよ。'),
    });
  }

  /* ---- 公式（くわしく） ---- */
  private formulaBig(i: number, it: Prod, j: Judge): void {
    const id = tid('f'),
      f = formulaMx(j),
      pic = this.pic;
    /* どこに何が入るかを、色で見せる */
    const plainX = isX(j),
      nm = namesOf(j);
    const to = (n: string, l: string, c: string, s: string): string => `#${c}{${l}}"→"@${id}${n}{#${c}{${s}}}`;
    const list = [...(plainX ? [] : [to('vx', nm.x, 'a', tx(j.X))]), to('va', nm.a, 'c', tx(j.form === 'ab' ? j.a : absT(j.a))), ...(j.form === 'ab' ? [to('vb', nm.b, 'd', tx(j.b))] : [])];
    const pick = this.o.pick !== false;
    if (pick)
      this.put([ctr(`${f.L}=${f.R}`), ctr(list.join('"、　"'))], {
        label: '使う公式をえらぶ',
        goal: 'どの公式の形か、2つのかっこを見くらべる',
        desc: descForm(j),
        fig: pic?.all(j),
        why: whyPick(j),
        quiz: [...quizForm(j), ...quizWhat(j)],
      });
    const parts = applied(j, id),
      all = parts.join('');
    const from: Rec = { a1: ['va'], a2: ['va'], b1: ['vb'], b2: ['vb'], x1: ['vx'], m0: plainX ? [] : ['vx'] };
    const X = bare(j.X) && !isNumT(j.X);
    const r = resultOf(j),
      ts = r.map((x) => x.t);
    /* (x+y)(x−y) のように、公式に入れただけで x²−y² になるときは、「計算する」で同じ行をもう一度出さない */
    const same = plain(applied(j).join('')) === plain(sumMx(ts));
    if (same) this.its.splice(i, 1, ...ts);
    const end = pic?.like(ts);
    this.put([calc0(prodMx(j)), ...this.lines(same ? this.parts() : parts)], {
      label: '公式にあてはめる',
      goal: '公式の右辺に、数や式を入れる',
      desc: descApply(j),
      merge: same ? {} : Object.fromEntries(Object.entries(from).flatMap(([k, v]) => (pick && v.length && all.includes(`@${id}${k}{`) ? [[id + k, v.map((n) => id + n)]] : []))),
      ...(same && end ? { fig: end.fig } : pic?.used(j)),
      why: j.form === 'ab' ? whyAB(j) : j.form === 'sq' ? whySq(j) : whyPM(j),
      quiz: quizApply(j),
    });
    if (same) return;
    this.its.splice(i, 1, ...ts);
    this.put(this.lines(this.parts()), {
      label: '計算する',
      goal: '1つずつ計算して、項だけの式にする',
      desc: descCalc(j),
      merge: Object.fromEntries(r.map((x) => [x.t.id, [id + x.part]])),
      ...(end ? { fig: end.fig } : {}),
      ...(X ? (j.form !== 'ab' && !isNumT(j.a) && !bare(j.a) ? { why: whyPow(j.a) } : {}) : { why: whyPow(j.X) }),
      quiz: choose('計算すると、どれ？', `$${sumMx(ts)}$`, missNg(it.fs[0], it.fs[1], T(1), this.o.keep), undefined, sameMul),
    });
  }

  /* ---- 全部の組をかける（くわしく） ---- */
  private distBig(i: number, it: Prod, F: Term[], G: Term[]): void {
    const n = F.length * G.length,
      pic = this.pic,
      all = expandProd(F, G);
    if (it.pw) {
      this.its[i] = { ...it, pw: undefined };
      this.put(this.lines(this.parts()), {
        label: '2乗を、かけ算で書く',
        goal: '同じかっこを、2つならべて書く',
        desc: `$(${sumMx(F)})^2$ は、$(${sumMx(F)})$ を**2回かける**こと`,
        why: why('2乗は、どういう意味？', '2乗は「同じものを**2回かける**」こと。かっこの2乗も同じ。', [{ lines: [ctr('5^2=5×5'), ctr(`(${sumMx(F)})^2=(${sumMx(F)})×(${sumMx(F)})`)] }], `$${sumMx(F.map((t) => mul(t, t)))}$ のように、1つずつ2乗するのとは、ちがうよ。`),
        quiz: choose(`$(${sumMx(F)})^2$ と同じなのは、どれ？`, `$(${sumMx(F)})(${sumMx(F)})$`, [
          [`$2(${sumMx(F)})$`, '2乗は、2倍ではないよ。同じものを2回かけるよ'],
          [`$${sumMx(F.map((t) => mul(t, t)))}$`, 'かっこぜんぶを、2回かけるよ。1つずつ2乗するのとは、ちがう'],
        ]),
      });
    }
    this.group({
      label: '全部の組をかける',
      goal: '前のかっこの項を1つずつ、うしろの全部にかける',
      desc: `かける組は、ぜんぶで $${F.length}×${G.length}=${n}$ つ`,
      quiz: [...quizCount(F, G), ...quizDist(F, G)],
    });
    /* 前のかっこを分けて、うしろのかっこを1つずつにくばる */
    const copy = F.map((_, k) => (k ? G.map(fresh) : G));
    const strips = F.map((f, k) => `${k ? '+' : ''}${wr(f, f.id)}(${inPar(copy[k])})`);
    this.step(this.lines(strips), {
      label: '前のかっこを分ける',
      desc: `$(${sumMx(G)})$ に、${F.map((f) => `$${tx(f)}$`).join('、')} を1つずつかける`,
      fig: pic?.strips(),
      merge: Object.fromEntries(copy.slice(1).flatMap((c) => c.map((g, q) => [g.id, [G[q].id]]))),
      why: whyEach(F[0], G),
    });
    const done: string[] = [];
    F.forEach((f, k) => {
      const row = all.slice(k * G.length, (k + 1) * G.length);
      done.push(...row.map((t, q) => cardP(t, this.pens, k + q === 0)));
      this.step(this.lines([...done, ...strips.slice(k + 1)]), {
        label: `${k + 1}つめの項をかける`,
        desc: G.map((g, q) => `$${px(f)}×${px(g)}=${tx(row[q])}$`).join('、'),
        merge: Object.fromEntries(row.map((t, q) => [t.id, [f.id, copy[k][q].id]])),
        fig: pic?.upto((k + 1) * G.length, G.length),
        ...(k === F.length - 1 ? { why: whyAll(F, G) } : {}),
      });
    });
    this.its.splice(i, 1, ...all);
  }

  /* ---- 式の一部を展開する（1まとまり） ---- */
  /** 展開した結果 r を、前の数・残りのかっこを考えて、もとの場所に入れる */
  private settle(i: number, it: Prod, at: number, r: Term[]): void {
    if (it.fs.length === 2 && isOne(it)) this.its.splice(i, 1, ...r);
    else this.its[i] = replace2(it, at, r);
  }
  /** 展開したあとも、かっこに入れておくか */
  private keeps(it: Prod): boolean {
    return it.fs.length === 2 && !isOne(it);
  }
  /** 図：表なら、その行を書く。1つの積なら、面積の図など */
  private figAfter(it: Prod, move: Move): Move {
    if (this.later) {
      const fig = this.later;
      this.later = null;
      return { fig };
    }
    const k = this.src.findIndex((x) => x.id === it.id);
    if (this.table) {
      if (k < 0 || it.fs.length > 2) return {};
      this.st[k] = this.keeps(it) ? 'in' : 'out';
      return { fig: this.table.view(this.st, { hot: k, ...(this.lastOne(it) ? { sum: true } : {}) }) };
    }
    return this.mode === 'one' ? move : {};
  }
  /** この手で、もう計算が終わるか（表の合計も、いっしょに書く） */
  private lastOne(it: Prod): boolean {
    return !this.keeps(it) && this.its.every((x) => x.k === 't') && !likeGroups(this.its as Term[]).length;
  }
  private formulaFold(i: number, it: Prod, at: number, j: Judge, name: string): void {
    const id = tid('f'),
      r = resultOf(j),
      ts = r.map((x) => x.t),
      keep = this.keeps(it),
      pic = this.mode === 'one' && this.o.fig && !this.later ? new MulPic(j.F, j.G, { form: j.form }) : null;
    const s = applied(j, id, it.fs.length > 2 || !isOne(it)).join('');
    this.group({
      label: name ? `${name}を展開する` : '公式で展開する',
      goal: `${plain(prodMx(j))} を、公式で展開する`,
      desc: descForm(j),
      quiz: [...quizForm(j), ...choose('この積を展開すると、どれ？', `$${sumMx(ts)}$`, missNg(j.F, j.G), undefined, sameMul)],
    });
    const l1 = this.lines(this.parts(i, { at, s })),
      whyF = j.form === 'ab' ? whyAB(j) : j.form === 'sq' ? whySq(j) : whyPM(j);
    const used = pic?.used(j);
    this.settle(i, it, at, ts);
    const l2 = this.lines(this.parts());
    /* 公式に入れただけで計算が終わるとき（(x+y)(x−y) など）は、同じ行を2回出さない */
    if (l1.map(lineText).join() === l2.map(lineText).join()) {
      this.step(l2, {
        label: '公式にあてはめる',
        desc: `${descApply(j)}${keep ? `。前に $${isMinus(it) ? '-' : tx(T(it.c, it.m, it.dec))}$ があるので、**かっこに入れたまま**書く` : ''}`,
        merge: {},
        ...this.figAfter(it, pic ? { fig: pic.like(ts).fig } : {}),
        why: whyF,
      });
      return;
    }
    if (l1.every((l) => lineMinWidth(l) <= WIDE + 0.6)) this.step(l1, { label: '公式にあてはめる', desc: descApply(j), why: whyF, merge: {}, ...used });
    this.step(l2, {
      label: '計算する',
      desc: `$${prodMx(j)}=${sumMx(ts)}$${keep ? `。前に $${isMinus(it) ? '-' : tx(T(it.c, it.m, it.dec))}$ があるので、**かっこに入れたまま**書く` : ''}`,
      merge: Object.fromEntries(r.map((x) => [x.t.id, [id + x.part]])),
      ...this.figAfter(it, pic ? { fig: pic.like(ts).fig } : {}),
      ...(keep ? { why: whyKeepPar(T(it.c, it.m, it.dec), ts) } : !bare(j.X) ? { why: whyPow(j.X) } : {}),
    });
  }
  private distFold(i: number, it: Prod, at: number, F: Term[], G: Term[], name: string): void {
    const all = expandProd(F, G),
      sum = tidy(all),
      like = sum.length < all.length,
      keep = this.keeps(it),
      pic = this.mode === 'one' && this.o.fig ? new MulPic(F, G) : null;
    const note = keep ? `。前に $${isMinus(it) ? '-' : tx(T(it.c, it.m, it.dec))}$ があるので、**かっこに入れたまま**書く` : '';
    this.group({
      label: name ? `${name}を展開する` : '全部の組をかける',
      goal: `${plain(`(${sumMx(F)})(${sumMx(G)})`)} を展開する`,
      desc: `$${F.length}×${G.length}=${all.length}$ つの組を、ぜんぶかける`,
      quiz: choose('この積を展開すると、どれ？', `$${sumMx(sum)}$`, missNg(F, G), undefined, sameMul),
    });
    this.settle(i, it, at, all);
    this.step(this.lines(this.parts()), {
      label: '全部の組をかける',
      desc: `組は $${all.length}$ つ。符号をつけたままかける${like ? '' : note}`,
      merge: Object.fromEntries(all.map((t, k) => [t.id, [F[Math.floor(k / G.length)].id, G[k % G.length].id]])),
      why: whyAll(F, G),
      ...(like ? (pic ? { fig: pic.all() } : {}) : this.figAfter(it, pic ? { fig: pic.all() } : {})),
    });
    if (!like) return;
    const m: Rec = Object.fromEntries(sum.map((s) => [s.id, all.filter((t) => key(t) === key(s)).map((t) => t.id)]));
    this.its = replaceTerms(this.its, all, sum);
    this.step(this.lines(this.parts()), {
      label: '同類項をまとめる',
      desc: likeDesc(all, sum) + note,
      merge: m,
      ...this.figAfter(it, pic ? pic.like(sum) : {}),
      ...(keep ? { why: whyKeepPar(T(it.c, it.m, it.dec), sum) } : {}),
    });
  }

  /* ---- おきかえ ---- */
  private letA(i: number, it: Prod, at: number, j: Judge, big: boolean): void {
    const A = j.A!,
      s = sumMx(A),
      F = it.fs[at],
      G = it.fs[at + 1],
      pic = big ? this.pic : null,
      alone = it.fs.length === 2 && isOne(it);
    /* A の色：公式の x にあたるなら青、a にあたるなら緑（公式の行と同じ） */
    const pen = j.inX ? ('a' as const) : ('c' as const);
    const ids = { f: tid('l'), g: tid('l') };
    const AB = (ts: readonly Term[], id: string): string => ts.map((t, k) => (isA(t) ? `${t.c.n < 0 ? '-' : k ? '+' : ''}@${id}{#${pen}{\\A}}` : idT(t, k === 0))).join('');
    this.group({
      label: '同じ部分を A とおく',
      goal: '同じ部分を1つの文字にして、公式の形にする',
      desc: j.inX ? `どちらのかっこにもある $${s}$ を、$\\A$ とおく` : `$${tx(j.X)}$ が同じで、残りは符号がぜんぶ反対。$${s}$ を $\\A$ とおく`,
      quiz: quizLet(j, F),
    });
    if (!j.inX) {
      /* (x+y−3)(x−y+3) は、先に {x+(y−3)}{x−(y−3)} と書く */
      const sg = (ts: readonly Term[]): string => (ts[1].c.n < 0 ? '-' : '+'),
        rest = (H: readonly Term[]): string => sumMx(H.filter((t) => !sameT(t, j.X))),
        same = (H: readonly Term[]): Term => H.find((t) => sameT(t, j.X)) ?? j.X;
      this.step(this.lines(this.swapped(i, at, `\\{${idT(same(F), true)}${sg(j.F)}#${pen}{(${s})}\\}\\{${idT(same(G), true)}${sg(j.G)}#${pen}{(${s})}\\}`, true)), {
        label: '符号が反対の部分をくくる',
        desc: `$${rest(F)}$ と $${rest(G)}$ は、符号がぜんぶ反対`,
        why: why('どうして、かっこでくくれるの？', '符号がぜんぶ反対の部分は、$-(…)$ の形に書ける。', [{ lines: [ctr(`-(${s})=${sumMx(A.map(negT))}`)], note: 'かっこをはずすと、もとの形にもどる' }, { lines: [ctr(`${sumMx(F)}=${tx(j.X)}${sg(j.F)}(${s})`), ctr(`${sumMx(G)}=${tx(j.X)}${sg(j.G)}(${s})`)] }], '− でくくるときは、中の**すべての項**の符号を反対にする。'),
      });
    }
    const lhs = j.form === 'sq' ? `(${AB(j.F, ids.f)})^2` : `(${AB(j.F, ids.f)})(${AB(j.G, ids.g)})`;
    const grp = (ts: readonly Term[]): string[] => ts.filter((t) => A.some((a) => key(a) === key(t))).map((t) => t.id);
    this.step([ctr(`#${pen}{${s}}=#${pen}{\\A}`), ...this.lines(this.swapped(i, at, lhs, true))], {
      label: '同じ部分を A とおく',
      desc: `$${s}$ を1つの文字 $\\A$ にすると、公式の形が見える`,
      fig: pic?.start(),
      why: whyLet(A, F, G, pen),
      merge: j.inX ? { [ids.f]: grp(F), ...(j.form === 'sq' ? {} : { [ids.g]: grp(G) }) } : {},
    });
    /* 公式で展開 */
    const id = tid('f'),
      r = resultOf(j),
      ts = r.map((x) => x.t),
      res = cardsOf(ts, pensOf(ts.map((t) => t.m))).join('');
    /* x²−A² のように、入れただけで計算が終わるときは、1手にする */
    const same = plain(applied(j).join('')) === plain(sumMx(ts));
    this.group({ label: '公式で展開する', goal: 'A を1つの文字とみて、公式を使う', desc: descForm(j), quiz: [...quizForm(j), ...choose('展開すると、どれ？', `$${sumMx(ts)}$`, missNg(j.F, j.G), undefined, sameMul)] });
    const end = pic?.like(ts);
    if (!same) {
      this.step(this.lines(this.swapped(i, at, applied(j, id, !alone).join(''))), { label: '公式にあてはめる', desc: descApply(j), merge: {}, ...(pic ? { fig: pic.all(j) } : {}) });
      this.step(this.lines(this.swapped(i, at, res)), { label: '計算する', desc: descCalc(j), merge: Object.fromEntries(r.map((x) => [x.t.id, [id + x.part]])), ...(end ?? {}), why: j.form === 'ab' ? whyAB(j) : j.form === 'sq' ? whySq(j) : whyPM(j) });
    } else this.step(this.lines(this.swapped(i, at, res)), { label: '公式にあてはめる', desc: descApply(j), merge: {}, ...(end ?? {}), why: j.form === 'sq' ? whySq(j) : whyPM(j) });
    /* A をもどす：A² は (x+y)²、kA は k(x+y) */
    const back = ts.map((t): MItem => {
      const n = t.m.A ?? 0;
      if (!n) return t;
      return { k: 'p', id: tid(), c: t.c, m: Object.fromEntries(Object.entries(t.m).filter(([k]) => k !== 'A')), fs: Array.from({ length: n }, () => A.map(fresh)), ...(n === 2 ? { pw: [2] } : {}) };
    });
    const o = {
      label: 'A をもとにもどす',
      goal: `A を ${plain(s)} にもどす`,
      desc: `$\\A$ のところを、ぜんぶ $(${s})$ にもどす。**かっこをつけて**もどそう`,
      why: why('なぜ、かっこをつけてもどすの？', `$\\A^2$ は「$${s}$ の**ぜんぶ**を2乗」すること。かっこが、その目印。`, [{ lines: ctr(`\\A^2=(${s})^2`), note: 'かっこをつけると、次も公式で展開できる' }, { lines: [ctr('(3+2)^2=25'), ctr('3+2^2=7')], note: 'かっこが無いと、うしろだけの2乗になってしまう' }], '答えに $\\A$ が残っていたら、もどしわすれだよ。'),
      quiz: quizBack(j, ts, back),
    };
    if (!alone) {
      /* 前に数がある・まだかけるかっこがあるときは、もどして展開したものを、かっこに入れたまま進める */
      const sum = tidy(back.flatMap(valueOf));
      this.group(o);
      this.step(this.lines(this.swapped(i, at, multMx(back))), { label: o.label, desc: o.desc, why: o.why, merge: {} });
      this.settle(i, it, at, sum);
      this.step(this.lines(this.parts()), { label: '中を展開する', desc: `$${multMx(back)}=${sumMx(sum)}$`, merge: {}, ...this.figAfter(it, {}), ...(this.keeps(it) ? { why: whyKeepPar(T(it.c, it.m, it.dec), sum) } : {}) });
      return;
    }
    const fa = pic?.A ?? null;
    const kA = ts.find((t) => t.m.A === 1);
    const cell = (p: number, q: number): string | null => (j.inX ? (p + q === 0 ? `(${s})^2` : null) : p && q ? `-(${s})^2` : null);
    const kS = kA ? backA(kA, s) : '';
    /* 図の辺も、A から、もとの式にもどす */
    const edge = j.inX ? [s] : [null, s],
      named = { rowT: edge, colT: edge, cellT: cell };
    const figB = !fa ? null : fa.isPM ? fa.view({ swing: 1, ...named }) : fa.canJoin ? fa.view({ ...pic!.joined(ts), sum: kS, ...named }) : null;
    this.its.splice(i, 1, ...back);
    this.put(this.lines(this.parts()), { ...o, merge: Object.fromEntries(back.flatMap((x, k) => (x.k === 'p' ? x.fs[0].map((t) => [t.id, [ts[k].id]]) : []))), ...(figB ? { fig: figB } : {}) });
    /* もどしたあとの (x+y)² を展開する。面積の図では、A の中を x と y に分ける */
    if (fa?.canJoin && !fa.isPM && A.length === 2 && A.every((t) => t.c.n > 0)) this.later = fa.view({ ...pic!.joined(ts), open: A, openPen: this.pens, rowT: edge, colT: edge });
    for (;;) {
      const k = this.its.findIndex((x) => x.k === 'p' && x.fs.length > 1);
      if (k < 0) break;
      this.product(k, '');
    }
  }
  /** i 番目の積の2つのかっこを、式 s にかえて書いた部品。bare なら、s は積の形（かっこを足さない） */
  private swapped(i: number, at: number, s: string, isProd: boolean = false): string[] {
    const it = this.its[i] as Prod;
    if (!isProd) return this.parts(i, { at, s });
    const h = headT(it),
      first = i === 0;
    const sign = it.c.n < 0 ? '-' : first ? '' : '+';
    return this.its.map((x, k) => (k !== i ? (x.k === 't' ? cardP(x, this.pens, k === 0) : this.item(x, k === 0)) : `${sign}${isOne(h) ? '' : `@${it.id}{#k{${tx(h)}}}`}${factorsMx(it, inPar, { at, s })}`));
  }

  /* ---- わり算 ---- */
  private divide(): void {
    const i = this.its.findIndex((x) => x.k === 'd'),
      it = this.its[i] as Quot,
      { by } = it;
    const neg = by.c.n < 0,
      n = Math.abs(by.c.n),
      d = by.c.d,
      l = monoMx(by.m),
      nl = `${n === 1 && l ? '' : n}${l}`;
    const inv = `${neg ? '(-' : ''}[${d}/${nl}]${neg ? ')' : ''}`,
      one = `${neg ? '-' : ''}[${nl}/${d}]`;
    const q = valueOf(it),
      box = this.box;
    const wrap = (s: string): Line[] =>
      this.lines([...this.its.slice(0, i).map((x, k) => (x.k === 't' ? cardP(x, this.pens, k === 0) : this.item(x, k === 0))), `${it.neg ? '-' : i ? '+' : ''}${s}`, ...this.its.slice(i + 1).map((x) => (x.k === 't' ? cardP(x, this.pens, false) : this.item(x, false)))]);
    const src = `(${inPar(it.ts)})`,
      par = (s: string): string => (it.neg ? `\\{${s}\\}` : s);
    const sgn = (t: Term, k: number): string => (t.c.n < 0 !== neg ? '-' : k ? '+' : '');
    /* 分子・分母が整数で書けて、分母に1でないものが残るなら、約分の線を見せる */
    const whole = it.ts.every((t) => t.c.d === 1 && !t.dec) && !by.dec;
    if (it.bar) {
      this.group({ label: '項ごとに分ける', goal: '分子のどの項も、分母でわる', desc: `分子のどの項も、$${tx(by)}$ でわる`, quiz: quizDiv(it, q) });
    } else {
      this.group({ label: '逆数のかけ算になおす', goal: 'わる式の逆数を、かける形にする', desc: `$÷${px(by)}$ は、逆数の $${inv}$ をかけるのと同じ`, quiz: quizInv(by) });
      if (d !== 1 && l)
        this.step(wrap(`${src}÷${neg ? `(${one})` : one}`), {
          label: 'わる式を1つの分数にする',
          desc: `$${tx(by)}$ は $${one}$ のこと。$${l}$ は**分子**にある`,
          why: whyInv(by),
          ...(box ? { fig: box.view({ heads: 0, hotHead: { row: 0 } }) } : {}),
        });
      this.step(wrap(`${src}×${inv}`), { label: '逆数のかけ算になおす', desc: `分母と分子を入れかえて、$${inv}$ をかける`, ...(d !== 1 && l ? {} : { why: whyInv(by) }), ...(box ? { fig: box.view({ heads: 0, hotHead: { row: 0 } }) } : {}) });
      this.group({ label: '項ごとに計算する', goal: 'かっこの中のどの項にも、逆数をかける', desc: `どの項も、$${tx(by)}$ でわる`, quiz: quizDiv(it, q) });
    }
    if (whole) {
      const num = (t: Term): string => {
        const c = Math.abs(t.c.n);
        return `${c === 1 && monoDeg(t.m) ? '' : c}${monoMx(t.m)}${d === 1 ? '' : `×${d}`}`;
      };
      this.step(wrap(par(it.ts.map((t, k) => `${sgn(t, k)}[${num(t)}/${nl}]`).join(''))), {
        label: '項ごとに分ける',
        desc: `どの項にもかける。分数は、項の数と同じ $${it.ts.length}$ つ${neg ? '。負の数でわるので、符号が反対になる' : ''}`,
        why: whyDiv(it, q, box),
        ...(box ? { fig: box.view({ heads: 0, hot: () => true }) } : {}),
      });
      /* 約分は、かけ算の形に開いて、同じものを1つずつ消す。長すぎるときは、つめて書く */
      const cut = (open: boolean): Line[] => wrap(par(it.ts.map((t, k) => `${sgn(t, k)}${cutFrac(t, n, d, by.m, open)}`).join(''))),
        wide = cut(true),
        fits1 = wide.length === 1 && lineMinWidth(wide[0]) <= WIDE;
      const two = it.ts.flatMap((t) => Object.keys(t.m).filter((v) => t.m[v] === 2 && by.m[v]))[0];
      this.step(fits1 ? wide : cut(false), {
        label: '約分する',
        desc: `${fits1 && two ? `$${two}^2$ は $${two}×${two}$。` : ''}数は数どうし、文字は文字どうしで約分する`,
        ...(box ? { fig: box.view({ heads: 0, hot: () => true }) } : {}),
      });
    }
    this.its.splice(i, 1, ...q);
    if (this.table) {
      const k = this.src.findIndex((x) => x.id === it.id);
      this.st[k] = 'out';
    }
    this.step(this.lines(this.parts()), {
      label: '計算する',
      desc: short(it.ts.map((t, k) => `$${px(t)}÷${px(by)}=${tx(it.neg ? negT(q[k]) : q[k])}$`)),
      ...(box ? { fig: box.view() } : this.table ? { fig: this.table.view(this.st, { hot: this.src.findIndex((x) => x.id === it.id) }) } : {}),
      ...(whole ? {} : { why: whyDiv(it, q, box) }),
    });
  }

  /* ---- かっこをはずす ---- */
  private open(): void {
    const ps = this.its.filter((x): x is Prod => x.k === 'p');
    if (this.big && this.its.length === 1 && this.src[0].k === 'p' && this.src[0].fs.length === 1) return this.openBig(ps[0]);
    const main = ps.find((p) => p.c.n < 0) ?? ps.find((p) => !isOne(p)) ?? ps[0];
    const minus = ps.some((p) => p.c.n < 0),
      heads = ps.filter((p) => !isOne(headT(p)));
    this.group({
      label: 'かっこをはずす',
      goal: minus ? '− に気をつけて、かっこをはずす' : heads.length ? '分配法則で、かっこをはずす' : 'かっこをはずして、項だけの式にする',
      desc: [heads.length ? `${heads.map((p) => `$${tx(T(p.c, p.m, p.dec))}$`).join(' と ')} は、かっこの中のどの項にもかける` : '', ps.some(isMinus) ? '前が $-$ のかっこは、中の符号がぜんぶ変わる' : ''].filter(Boolean).join('。') || '前が $+$ のかっこは、そのままはずせる',
      quiz: quizOpen(this.its, main),
    });
    /* 前が ＋ だけのかっこは、いっしょにはずす。ほかは、1つずつはずす */
    const easy = ps.filter(isOne),
      hard = ps.filter((p) => !isOne(p));
    const turns = [...(easy.length ? [easy] : []), ...hard.map((p) => [p])].sort((a, b) => this.its.indexOf(a[0]) - this.its.indexOf(b[0]));
    turns.forEach((g, k) => {
      const p = g[0],
        plusOnly = isOne(p),
        kT = T(p.c, p.m, p.dec);
      this.its = this.its.flatMap((x) => (g.includes(x as Prod) ? (x as Prod).fs[0].map((t) => ({ ...mul(t, x as Prod), id: t.id })) : [x]));
      const row = this.src.findIndex((s) => s.id === p.id);
      if (this.table && row >= 0) this.st[row] = 'out';
      const end = k === turns.length - 1 && !likeGroups(this.its as Term[]).length;
      const flip = isMinus(p) ? p.fs[0].map((t) => t.id) : [];
      const out = p.fs[0].map((t) => mul(t, p));
      this.step(this.lines(this.parts()), {
        label: 'かっこをはずす',
        desc: plusOnly ? '前が $+$ のかっこは、そのままはずせる' : isMinus(p) ? `$-(${sumMx(p.fs[0])})$ は、中の符号がぜんぶ変わって $${sumMx(out)}$` : short(p.fs[0].map((t, q) => `$${px(kT)}×${px(t)}=${tx(out[q])}$`)),
        merge: {},
        ...(flip.length ? { flip } : {}),
        ...(p === main ? { why: whyOpen(kT, p.fs[0]) } : {}),
        ...(this.table && row >= 0 ? { fig: this.table.view(this.st, { hot: row, ...(end ? { sum: true } : {}) }) } : this.mode === 'one' && this.o.fig && !plusOnly ? { fig: new MulPic([kT], p.fs[0], { pens: this.pens }).all() } : {}),
      });
    });
  }
  /** 2a(3a−5b)：全部の項にかけて、計算する（くわしく） */
  private openBig(p: Prod): void {
    const k = T(p.c, p.m, p.dec),
      ts = p.fs[0],
      pic = this.pic,
      kid = tid('k');
    if (isMinus(k) || isOne(k)) {
      /* −(2x−3) は、符号を変えるだけ */
      const out = ts.map((t) => ({ ...mul(t, k), id: t.id }));
      const q = quizOpen(this.its, p);
      this.its = out;
      this.put(this.lines(this.parts()), {
        label: 'かっこをはずす',
        goal: isOne(k) ? 'そのまま、かっこをはずす' : '中の符号を、ぜんぶ変える',
        desc: isOne(k) ? '前に何も無いかっこは、そのままはずせる' : `$-1$ をかけるのと同じ。中の符号が、ぜんぶ変わる`,
        fig: pic?.all(),
        merge: {},
        ...(isMinus(k) ? { flip: ts.map((t) => t.id) } : {}),
        why: whyOpen(k, ts),
        quiz: q,
      });
      return;
    }
    const one = (t: Term, i: number): string => (p.tail ? `${wr(t, `${kid}t${i}`)}×${wr(k, `${kid}k${i}`)}` : `${wr(k, `${kid}k${i}`)}×${wr(t, `${kid}t${i}`)}`);
    const say = (t: Term): string => (p.tail ? `${px(t)}×${px(k)}` : `${px(k)}×${px(t)}`);
    this.put(this.lines(ts.map((t, i) => `@${kid}m${i}{#k{${i ? '+' : ''}${one(t, i)}}}`)), {
      label: '全部の項にかける',
      goal: `${plain(tx(k))} を、かっこの中のどの項にもかける`,
      desc: `$${tx(k)}$ を、${ts.map((t) => `$${tx(t)}$ に`).join('も、')}もかける。符号は、つけたままかけよう`,
      fig: pic?.strips(),
      merge: Object.fromEntries(ts.flatMap((t, i) => [[`${kid}k${i}`, [p.id]] as const, [`${kid}t${i}`, [t.id]] as const])),
      why: whyEach(k, ts),
      quiz: quizEach(k, ts, say),
    });
    const out = ts.map((t) => mul(k, t)),
      i = Math.max(0, out.findIndex((t) => Object.values(t.m).some((n) => n > 1)));
    this.its = out;
    this.put(this.lines(this.parts()), {
      label: 'かけ算を計算する',
      goal: '係数どうし、文字どうしをかける',
      desc: short(ts.map((t, q) => `$${say(t)}=${tx(out[q])}$`)),
      fig: pic?.all(),
      merge: Object.fromEntries(out.map((t, q) => [t.id, [`${kid}m${q}`]])),
      why: whyMono(k, ts[i]),
      quiz: quizMono(k, ts, say),
    });
  }

  /* ---- 同類項をまとめる ---- */
  private collect(): void {
    const ts = this.its as Term[],
      big = likeGroups(ts);
    if (!big.length) {
      /* まとめる項が無くても、2x³−18x+x²−9 のように次数がばらばらなら、高い順にならべて終わる。
         25−10x+x² のような、低い順にそろった式は、そのままでよい */
      const d = ts.map((t) => monoDeg(t.m)),
        up1 = d.every((x, i) => !i || d[i - 1] <= x),
        down = d.every((x, i) => !i || d[i - 1] >= x);
      if (up1 || down) return;
      this.its = tidy(ts).map((a) => ts.find((t) => key(t) === key(a))!);
      this.put(this.lines(this.parts()), {
        label: '次数の高い順にならべる',
        goal: '見やすいように、項をならべかえる',
        desc: 'まとめられる項は無い。項を、前の符号といっしょに動かす',
        merge: {},
        why: why(
          'なぜ、ならべかえるの？',
          'たし算は、順番を変えても答えが同じ。次数の高い順にすると、**まとめ忘れが見つけやすい**。',
          [{ lines: [calc0(sumMx(ts)), calc(sumMx(this.its as Term[]))], note: '同じ次数の項があれば、となりにならぶ' }],
          '項だけでなく、前の符号もいっしょに動かそう。',
        ),
      });
      return;
    }
    const ans = tidy(ts),
      keys = [...new Set(norm(ts.map((t) => ({ c: Q1, m: t.m }))).map(key))],
      g = keys.flatMap((k) => ts.filter((t) => key(t) === k)),
      moved = g.some((t, i) => t.id !== ts[i].id);
    const merge: Rec = {};
    const r = ans.map((a) => {
      const from = ts.filter((t) => key(t) === key(a));
      if (from.length === 1) return from[0];
      merge[a.id] = from.map((t) => t.id);
      return a;
    });
    const main = big.find((x) => monoDeg(x[0].m)) ?? big[0];
    const like = this.big && this.pic && this.src[0].k === 'p' && this.src[0].fs.length === 2 && !judge(this.src[0].fs[0], this.src[0].fs[1]).A ? this.pic.like(r) : null;
    /* 1つの積だけの式では、「かけたら終わり」にしてしまう人が多いので、次にすることも、たずねる */
    const one = this.src.length === 1 && this.src[0].k === 'p' && this.src[0].fs.length === 2;
    this.group({ label: '同類項をまとめる', goal: '文字の部分が同じ項を、1つにまとめる', desc: likeDesc(ts, r), quiz: [...(one ? quizNext(ts, main) : []), ...quizLike(g, r)] });
    if (moved && !this.o.fold) {
      this.its = g;
      this.step(this.lines(this.parts()), { label: '同類項を集める', desc: `同じ色が同類項。${big.map(listT).slice(0, 3).join('、')} をならべる` });
    }
    this.its = r;
    const join = like && this.pic?.A && (this.pic.A.canJoin || this.pic.A.isPM);
    this.step(r.length ? this.lines(this.parts()) : [(this.o.line ?? ((m: string) => calc(m)))('&c{0}', false)], {
      label: '同類項をまとめる',
      desc: likeDesc(ts, r),
      merge,
      why: join ? whyJoin(this.pic!, main, r) : whySame(main, ts),
      ...(like ?? (this.table ? { fig: this.table.view(this.st.map(() => 'out'), { sum: true }) } : {})),
    });
  }

  /** 式ぜんぶの答えをたずねる問い（1まとまりにしたとき） */
  private quizAll(q: string, ans: readonly Term[]): Quiz[] {
    const one = this.src.length === 1 && this.src[0].k === 'p' && this.src[0].fs.length === 2 ? this.src[0] : null;
    return choose(
      q,
      `$${sumMx(ans)}$`,
      [...(one ? missNg(one.fs[0], one.fs[1], T(one.c, one.m)) : []), ...ans.map((_, i): Ng => [`$${sumMx(ans.map((t, n) => (n === i ? negT(t) : t)))}$`, '符号を、1つずつたしかめよう']).reverse()],
      undefined,
      sameMul,
    );
  }
}

/* ---- 部品 ---- */

/** 項に id をつけて書く。負なら、かっこに入れる */
const wr = (t: Term, id: string): string => (t.c.n < 0 ? `(@${id}{#k{${tx(t)}}})` : `@${id}{#k{${tx(t)}}}`);
function replaceTerms(its: readonly MItem[], from: readonly Term[], to: readonly Term[]): MItem[] {
  const ids = new Set(from.map((t) => t.id));
  let put = false;
  const swap = <U extends { id: string }>(a: readonly U[], x: readonly U[]): U[] =>
    a.flatMap((t) => {
      if (!ids.has(t.id)) return [t];
      if (put) return [];
      put = true;
      return [...x];
    });
  return swap(its, to as readonly MItem[]).map((it) => (it.k === 'p' ? { ...it, fs: it.fs.map((f) => (f.some((t) => ids.has(t.id)) ? swap(f, to) : f)) } : it));
}
/** 「5x+3x=8x」のように、まとめた計算をならべた文 */
function likeDesc(ts: readonly Term[], r: readonly Term[]): string {
  return short(
    likeGroups(ts).map((g) => {
      const a = r.find((t) => key(t) === key(g[0]));
      return `$${sumMx(g)}=${a ? tx(a) : '0'}$`;
    }),
  );
}
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a) || 1);
/** 分数の中に、約分の線をつけて書く。t×d ÷ (n·文字)。open なら、6×a×a×b のように、かけ算の形に開く（どれとどれを消したかが、見やすい） */
function cutFrac(t: Term, n: number, d: number, by: Mono, open: boolean = false): string {
  const c = Math.abs(t.c.n),
    g = gcd(c, n),
    g2 = gcd(d, n / g);
  const num = (v: number, w: number): string => (v === w ? String(v) : `~{${v}}{${w}}`);
  const pow = (v: string, e: number): string => (e === 1 ? v : `${v}^${e}`);
  const top: string[] = [],
    bot: string[] = [];
  if (!(c === 1 && monoDeg(t.m))) top.push(num(c, c / g));
  for (const v of Object.keys(t.m).sort()) {
    const e = t.m[v],
      k = by[v] ?? 0;
    if (open && k) {
      top.push(...Array.from({ length: k }, () => `~{${v}}`));
      if (e > k) top.push(...Array.from({ length: e - k }, () => v));
    } else top.push(!k ? pow(v, e) : e === k ? `~{${pow(v, e)}}` : `~{${pow(v, e)}}{${pow(v, e - k)}}`);
  }
  if (d !== 1) top.push(`${open ? '' : '×'}${num(d, d / g2)}`);
  if (!(n === 1 && monoDeg(by))) bot.push(num(n, n / g / g2));
  for (const v of Object.keys(by).sort()) bot.push(...(open ? Array.from({ length: by[v] }, () => `~{${v}}`) : [`~{${pow(v, by[v])}}`]));
  const x = open ? '×' : '';
  return `[${top.join(x)}/${bot.join(x)}]`;
}

/* ---- 説明の文 ---- */

function descForm(j: Judge): string {
  const a = tx(absT(j.a)),
    n = namesOf(j).a;
  if (j.form === 'sq') return j.a.c.n < 0 ? `同じかっこの2乗で、間が $-$。$${n}$ にあたるのは $${a}$` : `同じかっこの2乗。$${n}$ にあたるのは $${a}$`;
  if (j.form === 'pm') return `$${tx(j.X)}$ は同じで、$${a}$ は**符号だけがちがう**。和と差の積`;
  return `$${tx(j.X)}$ は同じで、うしろが $${tx(j.a)}$ と $${tx(j.b)}$。ちがう${isNumT(j.a) ? '数' : '項'}どうし`;
}
function descApply(j: Judge): string {
  const X = tx(j.X),
    a = tx(absT(j.a));
  if (j.form === 'sq') return `$${X}$ の2乗、$${a}×${px(j.X)}$ の2倍、$${a}$ の2乗`;
  if (j.form === 'pm') return `$${X}$ の2乗から、$${a}$ の2乗をひく`;
  return `まん中は $${tx(j.a)}$ と $${tx(j.b)}$ の**和**、おわりは**積**`;
}
function descCalc(j: Judge): string {
  const a = absT(j.a);
  const eqs = (l: [string, string][]): string => l.filter(([p, q]) => plain(p) !== plain(q)).map(([p, q]) => `$${p}=${q}$`).join('、') || '項だけの式になった';
  const X2: [string, string] = [pw(j.X), tx(mul(j.X, j.X))],
    a2: [string, string] = [pw(a), tx(mul(a, a))];
  if (j.form === 'sq') return eqs([X2, [`2×${tx(a)}×${px(j.X)}`, tx(mul(mul(T(2), a), j.X))], a2]);
  if (j.form === 'pm') return eqs([X2, a2]);
  const s = qadd(j.a.c, j.b.c);
  return eqs([X2, [`${px(j.a)}+${px(j.b)}`, s.n ? tx(T(s, j.a.m, j.a.dec || j.b.dec)) : '0'], [`${px(j.a)}×${px(j.b)}`, tx(mul(j.a, j.b))]]);
}
/** 公式の見分け方の表。いまの問題の形の行を、わくでかこむ */
const PICK: readonly (readonly [Form, string, string, string])[] = [
  ['sq', '(x+#c{3})(x+#c{3})', 'ぜんぶ同じ', '平方の公式'],
  ['pm', '(x+#c{3})(x-#c{3})', '符号だけちがう', '和と差の積'],
  ['ab', '(x+#c{3})(x+#d{5})', '数がちがう', '(x+#c{a})(x+#d{b})'],
];
function pickFig(on: Form): Scene {
  const g = (v: string): Cell => ({ v, pen: 'g' });
  const t = table('pk', [[g('たとえば'), g('くらべると'), g('使う公式')], ...PICK.map((r) => r.slice(1))], { head: 'row', rowH: 34, cols: [112, 106, 109], size: 14 }),
    k = PICK.findIndex((r) => r[0] === on),
    [, y, , h] = t.cell(k + 1, 0);
  t.els.push(boxAt('pk-on', 1.5, y + 1.5, PW - 3, h - 3, { pen: 'b', w: 2.6, fill: 0.1 }));
  return paper(t.els, t.h, `公式の見分け方の表。ぜんぶ同じなら平方の公式、符号だけちがうなら和と差の積、数がちがうなら (x + a)(x + b)。いまの問題は、${PICK[k][2]}`);
}
/** どの公式かを見分ける「なぜ？」 */
function whyPick(j: Judge): Why {
  return why(
    'どこを見れば、公式が分かるの？',
    '2つのかっこの、**同じ所**と**ちがう所**をさがす。',
    [
      { fig: pickFig(j.form), note: 'わくでかこんだ行が、この問題の形' },
      { text: j.form === 'ab' ? `この問題は $${tx(j.X)}$ が同じで、うしろが $${tx(j.a)}$ と $${tx(j.b)}$。符号だけでなく、数もちがう。` : j.form === 'sq' ? `この問題は、同じ $(${sumMx(j.F)})$ を2回かけている。` : `この問題は $${tx(j.X)}$ が同じで、$${tx(j.a)}$ は符号だけがちがう。` },
      ...(namesOf(j) === SHAPE ? [{ text: `公式の $x$ を ○、$a$ を △${j.form === 'ab' ? '、$b$ を □' : ''} と書いた。問題の中の文字と、まぎれないようにするため。` }] : []),
    ],
    'どの公式にもあてはまらないときは、全部の組をかければ、かならず展開できるよ。',
  );
}
/** 同類項を、たてにそろえたり、係数をたしたりしてよいわけ。x² の項のときは、よくあるまちがい（x²+x²=x⁴）も書く */
function whySame(g: readonly Term[], all: readonly Term[]): Why {
  const w = whyLike(g, sumLike(g).ts[0] ?? T(0)),
    l = monoMx(g[0].m);
  if (!l) return w;
  const other = all.find((t) => key(t) !== key(g[0]) && monoDeg(t.m));
  const lines = w.blocks.filter((b) => 'lines' in b);
  return {
    ...w,
    /* 文字の部分に a や b があると、分配法則の a・b とまぎれる（aab+bab になってしまう）ので、m・n で書く */
    ...(/[ab]/.test(l) ? { rule: `分配法則：$m×${l}+n×${l}=(m+n)×${l}$。**係数どうし**を計算して、文字はそのまま。` } : {}),
    title: `なぜ、${plain(l)} の項はまとめられるの？`,
    blocks: [...lines, { text: other ? `$${l}$ の項と $${monoMx(other.m)}$ の項は、**種類がちがう**ので、1つにはまとめられない。` : `$${l}$ の項と数の項は、**種類がちがう**ので、1つにはまとめられない。` }],
    warn: monoDeg(g[0].m) > 1 ? `たし算では、文字の部分は変わらない。$${l}+${l}$ は $2${l}$ で、$${monoMx(mulM(g[0].m, g[0].m))}$ ではないよ。` : `変わるのは係数だけ。$${l}+${l}$ は $2${l}$ で、$${monoMx(mulM(g[0].m, g[0].m))}$ ではないよ。`,
  };
}
function whyJoin(p: MulPic, g: readonly Term[], r: readonly Term[]): Why {
  const A = p.A!,
    l = monoMx(g[0].m),
    s = r.find((t) => key(t) === key(g[0]));
  return why(
    'なぜ、同類項はまとめられるの？',
    `$${sumMx(g)}$ は、$${l}$ が**合わせて何こ分か**、ということ。だから、係数を計算すればよい。`,
    [
      { play: A.isPM ? [0, 0.3, 0.5, 0.7, 1].map((t) => A.view({ swing: t })) : [A.view(), A.view({ join: 0.5 }), A.view(p.joined(r))], ...(A.isPM ? { ms: 600 } : {}), note: 'たての長さが同じ長方形は、ならべて1つにできる' },
      { lines: [calc0(sumMx(g)), calc(coefSum(g)), calc(s ? tx(s) : '0')] },
    ],
    `$${tx(r[0])}$ と $${l}$ の項は、形のちがう長方形。1つにはまとめられないよ。`,
  );
}
/** ある式でわるのは、逆数をかけるのと同じ */
export function whyInv(by: Term): Why {
  const n = Math.abs(by.c.n),
    d = by.c.d,
    l = monoMx(by.m),
    nl = `${n === 1 && l ? '' : n}${l}`,
    neg = by.c.n < 0,
    f = (s: string): string => (neg ? `(-${s})` : s);
  return why(
    `${plain(tx(by))} の逆数は、どう作るの？`,
    '**1つの分数の形**にしてから、分母と分子を入れかえる。もとの数とかけると、$1$ になる。',
    [
      { lines: ctr(`${tx(by)}=${neg ? '-' : ''}[${nl}/${d}]`), note: l ? `$${l}$ は、分子にある` : '整数は、分母が $1$ の分数' },
      { lines: ctr(`${f(`[${nl}/${d}]`)}×${f(`[${d}/${nl}]`)}=1`), note: '入れかえた分数をかけると、ちょうど $1$' },
    ],
    d !== 1 && l ? `$${neg ? '-' : ''}[${d}/${n}]${l}$ とするまちがいが多い。$${l}$ も、分母にうつるよ。` : neg ? '符号は変えない。負の数の逆数は、負の数。' : l ? `$${l}$ も、いっしょに分母にうつす。` : 'わり算は、逆数のかけ算になおせる。',
  );
}
/** 負の項があるわり算か。長さや面積は負にならないので、「長方形」ではなく「かけ算の表」として見せる */
export const quotNeg = (it: Quot): boolean => !!it.neg || it.by.c.n < 0 || it.ts.some((t) => t.c.n < 0);
/** どの項もわるわけ */
export function whyDiv(it: Quot, q: readonly Term[], B: BoxFig | null = null): Why {
  const by = it.by;
  return why(
    'なぜ、どの項もわるの？',
    `$${sumMx(it.ts)}$ の**ぜんぶ**を、$${tx(by)}$ でわる。だから、どの項も1つずつわる。`,
    [
      ...(B ? [{ play: [...Array(q.length + 1).keys()].map((n) => B.view({ heads: n, ...(n ? { hotHead: { col: n - 1 } } : {}) })), note: quotNeg(it) ? `左の $${tx(by)}$ と上の式をかけると、ますになる。ますを1つずつわると、上の式が出る` : `面積とたて $${tx(by)}$ から、よこの長さを求めるのと同じ。部分ごとに、わる` }] : []),
      { lines: [calc0('(6+4)÷2'), calc('6÷2+4÷2'), calc('5')], note: '$6÷2+4=7$ では、$4$ をわっていない' },
    ],
    q.some((t) => isNumT(t) && qeq(qabs(t.c), Q1)) ? 'わって $1$ になる項も、消さずに $1$ と書く。' : 'はじめの項だけをわって、うしろをそのままにしないように。',
  );
}

/* ---- 問い ---- */

const FORM_ORDER: Record<FormulaKey, FormulaKey[]> = { ab: ['pm', 'sq', 'sqm'], pm: ['sq', 'ab', 'sqm'], sq: ['pm', 'sqm', 'ab'], sqm: ['pm', 'sq', 'ab'] };
function quizForm(j: Judge): Quiz[] {
  const f = formulaOf(j),
    L = (k: FormulaKey): string => `$${formulaMx(k, namesOf(j)).L.replace(/#[acd]\{([^{}]*)\}/g, '$1')}$`;
  const say = (k: FormulaKey): string => {
    if (k === 'ab') return f === 'pm' ? 'うしろの項は、符号だけがちがうよ。もっと短い公式がある' : '2つのかっこは、まったく同じだよ。もっと短い公式がある';
    if (k === 'pm') return f === 'ab' ? '符号だけがちがうときの公式だよ。数はどうかな？' : '2つのかっこの、符号もくらべてみよう';
    if (f === 'sq' || f === 'sqm') return 'かっこの中の符号を見よう';
    return '2つのかっこは、まったく同じかな？';
  };
  return choose(
    'どの公式の形？',
    L(f),
    FORM_ORDER[f].map((k): Ng => [L(k), say(k)]),
  );
}
/** 公式の a・b に何が入るか（負の数・文字つきのときだけ、たずねる） */
function quizWhat(j: Judge): Quiz[] {
  const a = j.a,
    b = j.b,
    nm = namesOf(j);
  if (j.form === 'ab') {
    if (a.c.n > 0 && b.c.n > 0) return [];
    const w = (p: Term, q: Term): string => `$${nm.a}=${tx(p)}$、$${nm.b}=${tx(q)}$`;
    return choose(`$${nm.a}$ と $${nm.b}$ にあたるのは、どれ？`, w(a, b), [
      [w(absT(a), absT(b)), '前の $-$ も、数の一部だよ。符号ごと入れよう'],
      [w(negT(a), negT(b)), 'かっこの中の符号を、そのまま見よう'],
      /* a も b も負の数のときは、上の2つが同じ内容になる。和と積を入れてしまうまちがいも、出しておく */
      monoKey(a.m) === monoKey(b.m) && [w(T(qadd(a.c, b.c), a.m, a.dec || b.dec), mul(a, b)), `それは、公式で計算したあとの${isNumT(a) ? '数' : '式'}だよ。かっこの中を見よう`],
    ]);
  }
  const A = absT(a);
  if (isNumT(A) && qeq(j.X.c, Q1)) return [];
  const w = (p: Term, q: Term): string => `$${nm.x}$ が $${tx(p)}$、$${nm.a}$ が $${tx(q)}$`,
    /* 係数だけを取り出したまちがいは、文字のある項でしか起こらない（数だけの項では、「1」という変な選択肢になる） */
    lx = monoDeg(j.X.m) > 0,
    la = monoDeg(A.m) > 0;
  return choose(`公式の $${nm.x}$ と $${nm.a}$ にあたるのは、どれ？`, w(j.X, A), [
    lx && la && !(qeq(j.X.c, Q1) && qeq(A.c, Q1)) && [w(T(1, j.X.m), T(1, A.m)), '前の数（係数）も、いっしょに入れよう'],
    lx && !qeq(j.X.c, Q1) && [w(T(1, j.X.m), A), `$${nm.x}$ のところには、$${tx(j.X)}$ のぜんぶが入るよ`],
    lx && !qeq(j.X.c, Q1) && formulaOf(j) === 'sq' && [w({ ...T(1, {}), c: j.X.c }, A), `数だけでなく、文字もいっしょに入れよう`],
    !lx && !qeq(j.X.c, Q1) && [w(mul(j.X, j.X), A), '2乗する前の数を入れよう。2乗は、公式の中でするよ'],
    /* (○+△)² は、○ と △ を入れかえても正しいので、まちがいに出さない */
    formulaOf(j) !== 'sq' && [w(A, j.X), j.form === 'pm' ? `符号が同じほうが $${nm.x}$、ちがうほうが $${nm.a}$ だよ` : `前の項が $${nm.x}$、うしろの項が $${nm.a}$ だよ`],
    /* (○−△)(○+△) の順で書いてあるときは、△ に負の数を入れても合ってしまうので、出さない */
    (j.form === 'pm' ? j.F[1].c.n > 0 : j.a.c.n < 0) && [w(j.X, negT(A)), `公式に、もう $-$ が書いてある。$${nm.a}$ には、符号をとって入れよう`],
  ]);
}
function quizApply(j: Judge): Quiz[] {
  const ok = `$${applied(j).join('')}$`,
    X = pw(j.X),
    A = absT(j.a),
    a = tx(A),
    a2 = pw(A),
    x = px(j.X),
    noSq = monoDeg(j.X.m) ? tx(T(qabs(j.X.c), mulM(j.X.m, j.X.m), j.X.dec)) : '';
  let ng: Ng[];
  if (j.form === 'sq') {
    const s = j.a.c.n < 0 ? '-' : '+';
    ng = [
      [`$${X}+${a2}$`, 'まん中の項をわすれているよ。長方形は、あと2つある'],
      j.a.c.n < 0 && [`$${X}-2×${a}×${x}-${a2}$`, 'おわりは、負の数の2乗。符号はどうなる？'],
      !bare(j.X) && !!noSq && [`$${noSq}${s}2×${a}×${x}+${a2}$`, `はじめは、$${tx(j.X)}$ のぜんぶを2乗するよ`],
      [`$${X}${s}${a}×${x}+${a2}$`, 'まん中の長方形は、いくつあった？'],
    ];
  } else if (j.form === 'pm') {
    ng = [
      [`$${X}+${a2}$`, '2乗の**差**になる公式だよ'],
      [`$${a2}-${X}$`, 'ひく順番が逆だよ。符号が同じ項の2乗が先'],
      !bare(j.X) && !!noSq && [`$${noSq}-${a2}$`, `はじめは、$${tx(j.X)}$ のぜんぶを2乗するよ`],
      [`$${X}-2×${a}×${x}+${a2}$`, '2つのかっこは、まったく同じではないよ'],
    ];
  } else {
    const p = px(j.a),
      q = px(j.b),
      neg = j.a.c.n < 0 || j.b.c.n < 0,
      [o, c] = neg ? ['\\{', '\\}'] : ['(', ')'],
      t = bare(j.X) ? '' : '×';
    /* {(-3)+(-2)}×4x のように長くなるときは、文字が小さくなりすぎる。大事な、まん中だけをたずねる */
    if (emWide(ok.slice(1, -1)) > 18)
      return choose(
        '公式の、まん中の項は、どれ？',
        `$${o}${p}+${q}${c}${t}${x}$`,
        [
          [`$${o}${p}×${q}${c}${t}${x}$`, 'まん中が和、おわりが積だよ'],
          !bare(j.X) && [`$${o}${p}+${q}${c}${monoMx(j.X.m)}$`, `まん中は、$${tx(j.X)}$ のぜんぶをかけるよ`],
          neg && [`$(${a}+${tx(absT(j.b))})${t}${x}$`, '$-$ の符号も、いっしょに入れよう'],
        ],
        undefined,
        sameMul,
      );
    ng = [
      [`$${X}+${o}${p}×${q}${c}${t}${x}+${p}+${q}$`, 'まん中が和、おわりが積だよ'],
      neg && [`$${X}+(${a}+${tx(absT(j.b))})${t}${x}+${a}×${tx(absT(j.b))}$`, '$-$ の符号も、いっしょに入れよう'],
      !bare(j.X) && [`$${X}+${o}${p}+${q}${c}${monoMx(j.X.m)}+${p}×${q}$`, `まん中は、$${tx(j.X)}$ のぜんぶをかけるよ`],
      [`$${X}+${p}×${q}$`, 'まん中の項をわすれているよ'],
    ];
  }
  return choose('公式にあてはめると、どれ？', ok, ng, undefined, sameMul);
}
function quizCount(F: readonly Term[], G: readonly Term[]): Quiz[] {
  const n = F.length * G.length;
  return choose('かける組は、ぜんぶでいくつ？', `$${n}$ つ`, [
    [`$${Math.max(F.length, G.length)}$ つ`, `$${tx(F[0])}$ だけでも、かける相手は $${G.length}$ つあるよ`],
    F.length + G.length !== n && [`$${F.length + G.length}$ つ`, `項の数をたすのではなく、組を数えよう`],
    [`$${n - 1}$ つ`, '1つずつ線で結んで、数えてみよう'],
  ]);
}
function quizDist(F: readonly Term[], G: readonly Term[]): Quiz[] {
  const all = expandProd(F, G),
    n = G.length;
  const pair = (k: number): string => `$${px(F[Math.floor(k / n)])}×${px(G[k % n])}$`;
  const flip = (k: number): string => `$${sumMx(all.map((t, i) => (i === k ? negT(t) : t)))}$`;
  const two = all.findIndex((_, k) => F[Math.floor(k / n)].c.n < 0 && G[k % n].c.n < 0),
    one = all.findIndex((t, k) => t.c.n < 0 && k > 0),
    /* x×x を 2x とするまちがい。x²×(−2) のように、同じ文字どうしのかけ算でない所では、起こらない */
    sq = all.findIndex((_, k) => monoDeg(F[Math.floor(k / n)].m) === 1 && key(F[Math.floor(k / n)]) === key(G[k % n]));
  return choose(
    'かっこをはずすと、どれ？',
    `$${sumMx(all)}$`,
    [
      F.length === 2 && n === 2 && [`$${sumMx([all[0], all[3]])}$`, `${pair(1)} と ${pair(2)} も、かけよう`],
      two >= 0 && [flip(two), `${pair(two)} の符号を、たしかめよう`],
      one > 0 && [flip(one), `${pair(one)} の符号を、たしかめよう`],
      sq >= 0 && [`$${sumMx(all.map((t, k) => (k === sq ? T(qmul(t.c, Q(2)), Object.fromEntries(Object.keys(t.m).map((v) => [v, 1]))) : t)))}$`, `${pair(sq)} は、同じ文字を2回かけるよ`],
      [`$${sumMx(all.slice(0, -1))}$`, `${pair(all.length - 1)} も、かけよう`],
      n > 2 && [`$${sumMx(all.filter((_, k) => k !== n - 1))}$`, `${pair(n - 1)} も、かけよう`],
    ],
    undefined,
    sameMul,
  );
}
function quizEach(k: Term, ts: readonly Term[], say: (t: Term) => string): Quiz[] {
  return choose(
    `$${tx(k)}$ は、どの項にかける？`,
    ts.length === 2 ? `$${tx(ts[0])}$ と $${tx(ts[1])}$ の両方` : `$${ts.length}$ つの項ぜんぶ`,
    [
      [`はじめの $${tx(ts[0])}$ だけ`, `うしろの項も、かっこの中だよ。$${tx(ts[ts.length - 1])}$ にもかけよう`],
      [`さいごの $${tx(ts[ts.length - 1])}$ だけ`, `はじめの項の $${tx(ts[0])}$ にも、かけるよ`],
    ],
    `そのとおり。$${ts.map(say).join('+')}$ になるよ`,
  );
}
function quizMono(k: Term, ts: readonly Term[], say: (t: Term) => string): Quiz[] {
  const out = ts.map((t) => mul(k, t)),
    last = ts.length - 1;
  /* 同じ文字どうしをかけた所（3×x² のような、数だけをかけた所は入れない） */
  const i = out.findIndex((t, q) => Object.keys(k.m).some((v) => t.m[v] === 2 && ts[q].m[v] === 1)),
    n = ts.findIndex((t) => t.c.n < 0);
  return choose(
    '計算すると、どれ？',
    `$${sumMx(out)}$`,
    [
      k.c.n < 0 && n >= 0 && [`$${sumMx(out.map((t, q) => (q === n ? negT(t) : t)))}$`, `$${say(ts[n])}$ の符号を、たしかめよう。負の数が2つあるよ`],
      [`$${sumMx(out.map((t, q) => (q === last ? ts[last] : t)))}$`, `$${tx(k)}$ は、$${tx(ts[last])}$ にもかけるよ`],
      i >= 0 && [`$${sumMx(out.map((t, q) => (q === i ? { ...t, m: Object.fromEntries(Object.keys(t.m).map((v) => [v, 1])) } : t)))}$`, `$${say(ts[i])}$ は、同じ文字を2回かけているよ`],
      n >= 0 && [`$${sumMx(out.map((t, q) => (q === n ? negT(t) : t)))}$`, `$${say(ts[n])}$ の符号を、たしかめよう`],
      k.c.n < 0 && [`$${sumMx(out.map((t, q) => (q ? negT(t) : t)))}$`, `$${tx(k)}$ は負の数。うしろの項の符号も変わるよ`],
      !qeq(qabs(k.c), Q1) && [`$${sumMx(out.map((t, q) => ({ ...t, c: qadd(k.c, ts[q].c) })).filter((t) => t.c.n))}$`, '係数は、たすのではなく、かけるよ'],
    ],
    undefined,
    sameMul,
  );
}
/** かっこをはずした式をえらぶ。g は、まちがえやすいかっこ */
function quizOpen(its: readonly MItem[], g: Prod): Quiz[] {
  const f = (h: (t: Term, i: number) => Term): string => `$${sumMx(its.flatMap((x) => (x.k === 'p' ? x.fs[0].map((t, i) => (x === g ? h(mul(t, x), i) : mul(t, x))) : [x as Term])))}$`;
  const neg = g.c.n < 0,
    k = T(g.c, g.m, g.dec),
    ts = g.fs[0],
    last = ts.length - 1;
  return choose(
    'かっこをはずすと、どれ？',
    f((t) => t),
    [
      neg && [f((t, i) => (i ? negT(t) : t)), 'うしろの項の符号も、変わるよ。$-$ は、かっこの中ぜんぶにかかっている'],
      !isOne(absT(k)) && [f((t, i) => (i ? (neg ? negT(ts[i]) : ts[i]) : t)), `$${tx(k)}$ は、うしろの項にもかけるよ`],
      neg && last > 1 && [f((t, i) => (i === last ? negT(t) : t)), 'さいごの項の符号も、変わるよ'],
      neg && [f((t) => negT(t)), 'かっこの前は $-$ だよ。符号をたしかめよう'],
      !neg && [f((t, i) => (i ? negT(t) : t)), 'かっこの前は $-$ ではないよ。中の符号は、変わるかな？'],
      !neg && [f((t) => negT(t)), 'かっこの前は $+$ だよ。中の符号は、変わるかな？'],
    ],
    undefined,
    sameMul,
  );
}
/** かけ終わったあと、次にすることをたずねる。main は、いちばん目立つ同類項のまとまり */
function quizNext(ts: readonly Term[], main: readonly Term[]): Quiz[] {
  const rest = ts.filter((t) => key(t) !== key(main[0])),
    other = rest.find((t) => monoDeg(t.m)) ?? rest[0],
    kind = (t: Term): string => (monoDeg(t.m) ? `$${monoMx(t.m)}$ の項` : '数の項');
  return choose('次は、何をする？', `${listT(main)} をまとめる`, [
    ['これで終わりにする', '文字の部分が同じ項が、まだ残っているよ'],
    other && [`${listT(ts.indexOf(other) < ts.indexOf(main[0]) ? [other, main[0]] : [main[0], other])} をまとめる`, `${kind(other)}と ${kind(main[0])}は、種類がちがうよ`],
  ]);
}
function quizLike(g: readonly Term[], r: readonly Term[]): Quiz[] {
  const base = quizSum(g, r)[0];
  /* 打ち消し合って消える同類項があるときは、消さずに2倍にしてしまうまちがいが多い。だから、いちばん先に出す */
  const gone = likeGroups(g)
    .filter((x) => !r.some((t) => key(t) === key(x[0])))
    .map((x): Ng => [`$${sumMx(tidy([...r, T(qmul(Q(2), qabs(x[0].c)), x[0].m, x[0].dec)]))}$`, `${listT(x)} は、${x.length === 2 ? '符号が反対。' : ''}たすと $0$ になるよ`]);
  const sign = base ? base.ng.map((n): Ng => [up(n.a), n.why]) : r.map((_, i): Ng => [`$${sumMx(r.map((t, k) => (k === i ? negT(t) : t)))}$`, '符号を、1つずつたしかめよう']).reverse();
  return choose('まとめると、どれ？', base ? up(base.ok) : `$${sumMx(r)}$`, [...gone, ...sign], undefined, sameMul);
}
function quizLet(j: Judge, F: readonly Term[]): Quiz[] {
  const A = j.A!,
    rest = F.filter((f) => !A.some((a) => key(a) === key(f)));
  return choose(
    '$\\A$ とおくとよいのは、どれ？',
    `$${sumMx(A)}$`,
    j.inX
      ? [
          [`$${sumMx([A[1], ...rest])}$`, 'もう1つのかっこにも、同じ形があるかな？'],
          [`$${sumMx([A[0], ...rest])}$`, '2つのかっこの、**両方に**ある部分をさがそう'],
          [`$${tx(A[0])}$`, '1つの項だけでは、項の数がへらないよ'],
        ]
      : [
          [`$${sumMx([j.X, F.find((f) => !sameT(f, j.X))!])}$`, 'もう1つのかっこと、符号をくらべてみよう'],
          [`$${sumMx([j.X, F[F.length - 1]])}$`, '符号がぜんぶ反対になっている部分をさがそう'],
          [`$${tx(j.X)}$`, '1つの項だけでは、項の数がへらないよ'],
        ],
  );
}
function quizBack(j: Judge, ts: readonly Term[], back: readonly MItem[]): Quiz[] {
  const s = sumMx(j.A!);
  const sub = (f: (t: Term, k: string) => string): string =>
    `$${ts.map((t, i) => (t.m.A ? `${t.c.n < 0 ? '-' : i ? '+' : ''}${f(t, `${qeq(qabs(t.c), Q1) ? '' : nMx(qabs(t.c))}`)}` : tx(t, i === 0))).join('')}$`;
  return choose('$\\A$ をもどすと、どれ？', `$${multMx(back)}$`, [
    [sub((t, k) => `${k}${s}${t.m.A === 2 ? '^2' : ''}`), '$\\A$ には、かっこをつけてもどそう'],
    [sub((_t, k) => `${k}(${s})`), '$\\A^2$ の2乗を、わすれているよ'],
    ts.filter((t) => t.m.A).length > 1 && [sub((t, k) => (t.m.A === 2 ? `(${s})^2` : `${k}\\A`)), 'もう1つの $\\A$ が、まだ残っているよ'],
  ]);
}
function quizInv(by: Term): Quiz[] {
  const n = Math.abs(by.c.n),
    d = by.c.d,
    l = monoMx(by.m),
    neg = by.c.n < 0,
    nl = `${n === 1 && l ? '' : n}${l}`,
    w = (s: string): string => `$×${neg ? `(-${s})` : s}$`;
  return choose(`$÷${px(by)}$ は、何をかけるのと同じ？`, w(`[${d}/${nl}]`), [
    d !== 1 && !!l && [w(`[${d}/${n}]${l}`), `$${tx(absT(by))}$ は $[${nl}/${d}]$ のこと。$${l}$ は、どこにある？`],
    neg && [`$×[${d}/${nl}]$`, '逆数にしても、符号は変わらないよ'],
    d === 1 && !!l && n !== 1 && [w(`[${l}/${n}]`), `$${l}$ も、わる式の一部だよ`],
    [w(d === 1 ? nl : `[${nl}/${d}]`), '分母と分子を、入れかえよう'],
    !!l && [w(`[${d}/${n}]`), `$${l}$ も、わすれないように`],
  ]);
}
function quizDiv(it: Quot, q: readonly Term[]): Quiz[] {
  const ts = it.neg ? it.ts.map(negT) : it.ts,
    last = q.length - 1,
    say = (i: number): string => `$${px(ts[i])}÷${px(it.by)}$`;
  const one = q.findIndex((t) => isNumT(t) && qeq(qabs(t.c), Q1)),
    n = q.findIndex((_, i) => i > 0 && (ts[i].c.n < 0 || it.by.c.n < 0));
  return choose(
    '計算すると、どれ？',
    `$${sumMx(q)}$`,
    [
      one >= 0 && q.length > 1 && [`$${sumMx(q.filter((_, i) => i !== one))}$`, `${say(one)} は、$0$ ではないよ`],
      q.length > 1 && [`$${sumMx(q.map((t, i) => (i === last ? ts[last] : t)))}$`, `$${tx(ts[last])}$ も、$${tx(it.by)}$ でわるよ`],
      n > 0 && [`$${sumMx(q.map((t, i) => (i === n ? negT(t) : t)))}$`, `${say(n)} の符号を、たしかめよう`],
      monoDeg(it.by.m) > 0 && [`$${sumMx(q.map((t) => mul(t, T(1, it.by.m))))}$`, `文字の $${monoMx(it.by.m)}$ も、わるよ`],
      [`$${sumMx(q.map((t, i) => (i === 0 ? ts[0] : t)))}$`, `$${tx(ts[0])}$ も、$${tx(it.by)}$ でわるよ`],
    ],
    undefined,
    sameMul,
  );
}

/* ==== たしかめ ==== */

/** もとの式と答えに、計算しやすい数を入れてくらべる文 */
export function checkBy(its: readonly MItem[], ans: readonly Term[]): string {
  const monos = [...its.flatMap((it) => (it.k === 'p' ? [it.m, ...it.fs.flat().map((t) => t.m)] : it.k === 'd' ? [...it.ts, it.by].map((t) => t.m) : [it.m])), ...ans.map((t) => t.m)];
  const vs = [...new Set(monos.flatMap((m) => Object.keys(m)))].sort();
  type Env = Record<string, number>;
  const dec = ans.some((t) => t.dec);
  const N = (v: Rat): string => nMx(v, dec);
  const ev = (t: PT, env: Env): Rat => qmul(t.c, Q(Object.keys(t.m).reduce((p, k) => p * env[k] ** t.m[k], 1)));
  const sum = (ts: readonly PT[], env: Env): Rat => ts.reduce((s, t) => qadd(s, ev(t, env)), Q0);
  /* 答えも、かっこの中も 0 にならない数をえらぶ（0 どうしでは、たしかめにならない） */
  const tries = [1, 2, 3, 4].flatMap((w) => [2, 1, 3, 4, 5, 10].filter((v) => v !== w || vs.length < 2).map((v): Env => Object.fromEntries(vs.map((k, i) => [k, i === 0 ? v : i === 1 ? w : i + 1]))));
  const env = tries.find((e) => sum(ans, e).n !== 0 && its.every((it) => it.k !== 'p' || it.fs.every((f) => sum(f, e).n !== 0))) ?? tries[0];
  const val = (ts: readonly PT[]): string => ts.map((t, i) => (ev(t, env).n < 0 ? N(ev(t, env)) : `${i ? '+' : ''}${N(ev(t, env))}`)).join('');
  const part = its.map((it, i) => {
    if (it.k === 't') return ev(it, env).n < 0 ? N(ev(it, env)) : `${i ? '+' : ''}${N(ev(it, env))}`;
    if (it.k === 'd') return `${it.neg ? '-' : i ? '+' : ''}(${val(it.ts)})÷${pMx(ev(it.by, env))}`;
    const k = ev(T(qabs(it.c), it.m), env);
    let j = 0;
    const fs = (it.pw ?? it.fs.map(() => 1)).map((n) => {
      const s = `(${val(it.fs[j])})${n > 1 ? `^${n}` : ''}`;
      j += n;
      return s;
    });
    if (it.tail) return `${i ? '+' : ''}${fs[0]}×${pMx(ev(T(it.c, it.m), env))}`;
    return `${it.c.n < 0 ? '-' : i ? '+' : ''}${qeq(k, Q1) ? '' : `${N(k)}×`}${fs.join('×')}`;
  });
  const v = N(sum(ans, env)),
    at = vs.map((k) => `$${k}=${env[k]}$`).join('、'),
    ends = part.map((s, i) => (i === part.length - 1 ? `${s}=${v}` : s)),
    all = emWide(ends.join(''));
  /* 長い式は、項ごとに分けて書く（1つの $…$ は、とちゅうで行をかえられない。せまい画面で、右に切れてしまう） */
  const left = ends.join(all > 15 ? '$ $' : '');
  return all < 30 && ends.every((s) => emWide(s) < 16) ? `${at} を入れてみる。\nもとの式は $${left}$\n答えの式は $${ans.length > 1 ? `${val(ans)}=` : ''}${v}$\n同じになった！` : `${at} を入れてみると、\nもとの式も、答えの式も $${v}$ になる。`;
}
