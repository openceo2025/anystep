/* 二次方程式を、1手ずつ解く共通の手。画面には依存しない。
 * 二次方程式の単元のほか、文章題・放物線と直線・三平方の定理など、とちゅうで二次方程式が出てくる所で使う。
 *
 * ■ ほかの計算のとちゅうで使う（1まとまりにする）
 *     const q = new Quad('x(x+3)', '10');                 // 左辺, 右辺。記法の文字列か、読んだ式（E）
 *     b.add(q.line(), { … });                             // はじめの式は、使う単元が出す
 *     const r = q.solve(b, { fold: true });               // 整理 → 解き方をえらぶ → 解く、を1まとまりで
 *     r.kind   'two' 2つ／'one' 1つ（重なる）／'none' 無い（2乗して負）／'line' x² が消えて一次方程式／'all' いつでも成り立つ／'never' 成り立たない
 *     r.xs     解の記法。小さい順（['-5', '2']、['-2-√{7}', '-2+√{7}']）      r.nums  解の値（ふつうの数。小さい順）
 *     r.p, r.c, r.n    x = p ± c√n（p・c は有理数、n は √の中。√が無いときは n = 1）
 *     「x > 0 だから x = 2」のような、解をえらぶ手は、使う単元で足す。
 *   文字を x いがいにする：new Quad('t^2-5t', '0', { v: 't' })。
 *   fold に文字を書くと、まとまりの名前になる（18字まで）。goal：そのまとまりの目的。quiz: false で、問いを出さない。
 *   fold のときは、図も「なぜ？」の流れ図も付けない（図は、使う単元のものが、そのまま残る）。
 *
 * ■ 二次方程式を解くこと自体が目当てのとき
 *     const q = new Quad('x^2-7x', '-12', { fig: true });
 *     b.start(q.line(), { label: '問題の式', goal: '…', desc: '…', fig: q.fig() });
 *     q.solve(b, { method: 'auto' });
 *     return b.done({ answer: q.answer, check: q.check() });
 *   method：'auto' 式の形から決める／'root' 平方根の考え／'factor' 因数分解／'formula' 解の公式／'square' 平方の形にする。
 *   使えない解き方のとき（因数分解できない、x の項があるのに平方根の考え、など）は、わけを言って、使える解き方で続ける。
 *   auto の決めかた：(　)²＝数 → 平方根の考え／積＝0・因数分解できる → 因数分解／できない → 解の公式。
 *   （x² の係数が 1 でない 2x²+3x−5=0 などは、中学では解の公式で解くので、auto では因数分解をえらばない。）
 *
 * ■ 答えだけがほしいとき
 *     quadOf(1, 3, -10)          ax²+bx+c=0 の解（QuadRoots）。途中式は作らない
 *     new Quad('x(x+3)', '10').roots    おなじもの。q.abc は、整理した a, b, c（有理数）
 *
 * ■ できること
 *   かっこ・分数・小数・両辺に項・右辺だけに項・x² の係数が負・(x−2)²=5・2(x−1)²=18・(x−2)(x+5)=0・x²=5x・
 *   おきかえ（(x−2)²−3(x−2)−4=0）・平方の形・√の中の簡単化と約分・解が1つ／無い／x² が消える式。
 * ■ できないこと（画面に出せる文の UserError）
 *   3次より上、文字が2つある式、分母に文字、√ のついた係数。
 *
 * ■ 部品だけを使う
 *   図    mapFig（解き方をえらぶ流れ図）・solFig（解の数直線。まん中から左右に同じだけ）・squaresFig（2乗した数の数直線）・
 *         zeroFig（どちらかが 0 になる図）・abcFig（a・b・c と、公式の部品。hot で、いま見る箱を光らせる）・squareUpFig（面積で平方の形を作る）
 *   なぜ  whyAB0・whyNoDivide・whyPM・whyNone・whyOne・whyFormula・whySquareUp・whyZeroForm
 *   記法  pmMx(p, c, n)（p ± c√n を1つの分数で）・oneMx(p, c, n, ±1)（片方の解）・FORMULA（解の公式）
 * ■ 色：札は x² 赤・x 青・数 黄。公式の a は青、b は緑、c はだいだい（図・文・式で同じ）。 */
import { UserError } from '../core/step.ts';
import { Q, Q0, Q1, gcd, lcm, qadd, qdiv, qeq, qint, qmul, qneg, type Rat } from '../core/rational.ts';
import { at, boxAt, paper, PW } from '../figure/chart.ts';
import { axis, drop, jump, lineFrame, niceStep } from '../figure/numline.ts';
import { dotp, poly, seg, txt, type El, type Pen, type Scene } from '../figure/scene.ts';
import { eMx, evalQ, type E } from '../math/ast.ts';
import { mWidth, mx, plain } from '../math/m.ts';
import { coefMx, nMx, pMx, qnum } from '../math/num.ts';
import { coefOf, monoDeg, pdeg, psub, pvars, toPoly, type Poly } from '../math/poly.ts';
import { simpRoot } from '../math/radical.ts';
import { cards, LinEq, lookOf, plainMx, sumLike, term1, termMx, type Term } from './algebra.ts';
import { Builder, choose, why, type AddOpt, type GroupOpt, type StepOpt } from './build.ts';
import { chooseSet } from './value.ts';
import { abFig, Factor, pairsOf, pairSteps } from './factors.ts';
import { ctr, eq, lineMinWidth, type Line } from './line.ts';
import { Multi, multOf, type MItem, type Prod } from './multi.ts';
import { foldRoot, pmRoot, surdMx } from './roots.ts';
import type { Quiz, Why } from './theme.ts';
import { nodesOf, rExpr } from './vals.ts';

export type Method = 'auto' | 'root' | 'factor' | 'formula' | 'square';
export type QuadKind = 'two' | 'one' | 'none' | 'line' | 'all' | 'never';
export interface QuadRoots {
  kind: QuadKind;
  /** 解の記法（小さい順） */
  xs: string[];
  nums: number[];
  /** x = p ± c√n */
  p: Rat;
  c: Rat;
  n: number;
}
export interface QuadOpt {
  /** 求める文字（省くと x） */
  v?: string;
  /** 図をつける（fold のときは付かない） */
  fig?: boolean;
}
export interface QuadSolve {
  method?: Method;
  /** ぜんぶの手を1まとまりにする。文字を書くと、まとまりの名前になる */
  fold?: boolean | string;
  goal?: string;
  quiz?: boolean;
}

/* ================ 数 ================ */

/** 2乗する数。負の数と分数には、かっこをつける（かっこが無いと、分子だけを2乗したように見える） */
export const bMx = (v: Rat | number): string => {
  const q = typeof v === 'number' ? Q(v) : v;
  return q.n < 0 || q.d !== 1 ? `(${nMx(q)})` : nMx(q);
};
/** √r を c√n の形にする（r は 0 以上の有理数） */
function rootOf(r: Rat): { c: Rat; n: number } {
  if (r.n === 0) return { c: Q0, n: 1 };
  const { k, m } = simpRoot(r.n * r.d);
  return { c: Q(k, r.d), n: m };
}
const isSq = (r: Rat): boolean => r.n >= 0 && rootOf(r).n === 1;
/** p ± c√n を、分母をそろえた整数にする */
function parts(p: Rat, c: Rat): { P: number; K: number; D: number } {
  const D = lcm(p.d, c.d);
  return { P: p.n * (D / p.d), K: c.n * (D / c.d), D };
}
const over = (top: string, d: number): string => (d === 1 ? top : `[${top}/${d}]`);
/** p ± c√n の記法（1つの分数にまとめた形） */
export function pmMx(p: Rat, c: Rat, n: number): string {
  const { P, K, D } = parts(p, c);
  /* まん中が 0 のときは、± を分数の前に出す（±√6/2） */
  if (!P) return `±${over(surdMx(K, n), D)}`;
  return over(`${nMx(P)}±${surdMx(K, n)}`, D);
}
/** 片方の解。s が 1 なら ＋、−1 なら − のほう */
export function oneMx(p: Rat, c: Rat, n: number, s: 1 | -1): string {
  if (n === 1 || c.n === 0) return nMx(qadd(p, s > 0 ? c : qneg(c)));
  const { P, K, D } = parts(p, c);
  if (!P) return `${s < 0 ? '-' : ''}${over(surdMx(K, n), D)}`;
  return over(`${nMx(P)}${s < 0 ? '-' : '+'}${surdMx(K, n)}`, D);
}
/** ax²+bx+c=0 の解 */
export function quadOf(a: Rat | number, b: Rat | number, c: Rat | number): QuadRoots {
  const [A, B, C] = [a, b, c].map((v) => (typeof v === 'number' ? Q(v) : v));
  const none = (kind: QuadKind): QuadRoots => ({ kind, xs: [], nums: [], p: Q0, c: Q0, n: 1 });
  if (A.n === 0) {
    if (B.n === 0) return none(C.n === 0 ? 'all' : 'never');
    const x = qdiv(qneg(C), B);
    return { kind: 'line', xs: [nMx(x)], nums: [qnum(x)], p: x, c: Q0, n: 1 };
  }
  const p = qdiv(qneg(B), qmul(Q(2), A));
  const K = qadd(qmul(p, p), qneg(qdiv(C, A)));
  if (K.n < 0) return { ...none('none'), p };
  const { c: k, n } = rootOf(K);
  if (K.n === 0) return { kind: 'one', xs: [nMx(p)], nums: [qnum(p)], p, c: Q0, n: 1 };
  const w = qnum(k) * Math.sqrt(n);
  return { kind: 'two', xs: [oneMx(p, k, n, -1), oneMx(p, k, n, 1)], nums: [qnum(p) - w, qnum(p) + w], p, c: k, n };
}
/** 答えの文。$x=-2$、$x=5$ */
export function answerMx(r: QuadRoots, v: string = 'x'): string {
  switch (r.kind) {
    case 'two':
      return r.n === 1 && r.p.n !== 0 ? r.xs.map((x) => `$${v}=${x}$`).join('、') : `$${v}=${r.n === 1 ? `±${nMx(r.c)}` : pmMx(r.p, r.c, r.n)}$`;
    case 'one':
    case 'line':
      return `$${v}=${r.xs[0]}$`;
    case 'all':
      return `どんな $${v}$ でも成り立つ`;
    default:
      return '解はない';
  }
}
const approx = (v: number): string => {
  const r = Math.round(v * 100) / 100;
  return (r === 0 ? '0' : r.toFixed(2)).replace(/\.?0+$/, '');
};
/** 解の公式（a 青・b 緑・c だいだい） */
export const FORMULA = '[-#c{b}±√{#c{b^2}-4#a{a}#b{c}}/2#a{a}]';

/* ================ 図 ================ */

const NAME: Record<Exclude<Method, 'auto'>, string> = { root: '平方根の考え', factor: '因数分解', formula: '解の公式', square: '平方の形にする' };
export type Mark = 'o' | 'x' | '';
/** 解き方をえらぶ流れ図。stage：0 はじめ、1 整理している、2 えらんだ、3 解けた。marks は、平方根の考え・因数分解・解の公式の順 */
export function mapFig(stage: 0 | 1 | 2 | 3, marks: readonly Mark[] = ['', '', ''], pick: Exclude<Method, 'auto'> | null = null): Scene {
  const els: El[] = [];
  const chip = (i: number, x: number, w: number, t: string): void => {
    const on = stage === i + 1,
      done = stage > i + 1;
    els.push(boxAt(`mp-c${i}`, x, 4, w, 26, { pen: on ? 'a' : 'g', fill: on ? 0.22 : done ? 0.14 : 0.05, w: on ? 2.2 : 1.2, enter: 'none' }));
    els.push(txt(`mp-t${i}`, at(x + w / 2, 17), t, { size: 12.5, pen: on ? 'a' : 'k', bold: on, o: on || done || stage === 0 ? 1 : 0.6, enter: 'none' }));
  };
  chip(0, 2, 92, '式を整理する');
  chip(1, 112, 108, '解き方をえらぶ');
  chip(2, 238, 86, '解を求める');
  els.push(seg('mp-a0', at(96, 17), at(110, 17), { ends: '>', w: 1.6, pen: 'g', enter: 'none' }), seg('mp-a1', at(222, 17), at(236, 17), { ends: '>', w: 1.6, pen: 'g', enter: 'none' }));
  const rows: [Exclude<Method, 'auto'>, string][] = [
    ['root', '（　）^2 = 数'],
    ['factor', '積 ＝ 0'],
    ['formula', 'いつでも使える'],
  ];
  if (pick === 'square') rows.push(['square', 'いつでも使える']);
  const H = 30;
  rows.forEach(([m, t], i) => {
    const y = 40 + i * (H + 4),
      on = pick === m,
      mk = marks[i] ?? '';
    const dim = stage < 2 ? 0.75 : on ? 1 : 0.55;
    els.push(boxAt(`mp-r${m}`, 14, y, PW - 28, H, { pen: on ? 'b' : 'g', fill: on ? 0.2 : 0.04, w: on ? 2.4 : 1, enter: 'none', hot: on && stage === 2 }));
    els.push(txt(`mp-n${m}`, at(26, y + H / 2), NAME[m], { anchor: 'l', size: 14, bold: on, pen: on ? 'b' : 'k', o: dim, enter: 'none' }));
    els.push(txt(`mp-w${m}`, at(150, y + H / 2), t, { anchor: 'l', size: 12.5, o: dim, enter: 'none' }));
    if (mk) els.push(txt(`mp-m${m}`, at(PW - 34, y + H / 2), mk === 'o' ? '○' : '×', { size: 17, bold: true, pen: mk === 'o' ? 'b' : 'g' }));
  });
  const h = 40 + rows.length * (H + 4);
  return paper(els, h, `解き方の流れ図。式を整理する、解き方をえらぶ、解を求める。${pick ? `えらんだのは、${NAME[pick]}` : '解き方は、平方根の考え・因数分解・解の公式の3つ'}`);
}

/** 解を、数直線に点で書く。arrows なら、まん中 p から左右に c√n ずつの矢印もつける */
export function solFig(r: QuadRoots, o: { v?: string; arrows?: boolean } = {}): Scene {
  const v = o.v ?? 'x',
    ar = !!o.arrows && r.kind === 'two';
  const p = r.kind === 'two' ? (r.nums[0] + r.nums[1]) / 2 : (r.nums[0] ?? 0),
    s = r.kind === 'two' ? (r.nums[1] - r.nums[0]) / 2 : 0;
  /* 2つの解が近いときも、まわりの整数の目もりが見えるように、少し広くとる（とても近いときは、点と文字が重ならないように、せまくする） */
  const half = Math.max(s * 1.55, r.kind !== 'two' ? 3 : ar || s < 0.4 ? Math.min(1, s * 5) : 2.2);
  const min = p - half * 1.12,
    max0 = p + half * 1.2,
    st = niceStep(max0 - min, 8);
  /* 目もりの数が、右はしの矢印に重ならないようにする */
  const over1 = max0 - Math.floor(max0 / st) * st,
    room = (max0 - min) * 0.06;
  const max = over1 < room ? max0 + room - over1 : max0;
  const tall = r.xs.some((x) => x.includes('['));
  const els: El[] = [...axis({ min, max, major: st })];
  const near = s / (max - min) < 0.2;
  r.nums.forEach((x, i) => {
    const pen: Pen = r.kind === 'two' && i === 0 ? 'c' : 'a';
    els.push(dotp(`sl-p${i}`, [x, 0], { pen, r: 7 }));
    els.push(txt(`sl-t${i}`, [x, 0], `${v}=${r.xs[i]}`, { pen, dy: tall ? 42 : 36, size: 15, bold: true, ...(near && r.kind === 'two' ? { anchor: i ? 'l' : 'r', dx: i ? -8 : 8 } : {}) }));
  });
  if (ar) {
    const m = over(surdMx(parts(Q0, r.c).K, r.n), r.c.d);
    els.push(drop('sl-d', p, 0, 1.25), dotp('sl-m', [p, 0], { pen: 'g', r: 4.5 }), txt('sl-c', [p, 1.25], r.p.n ? nMx(r.p) : '0', { dy: r.p.d > 1 ? -18 : -11, size: 14, bold: true, pen: 'd' }));
    /* 矢印が短いと、左右の数どうしや、まん中の数とかさなる。足りない分だけ、外がわへずらす */
    const out = Math.max(0, (mWidth(mx(`-${m}`)) * 13.5) / 2 + 5 - ((s / 2) * 307) / (max - min));
    const aside = (a: El[], k: number): El[] => (out ? a.map((e) => (e.k === 'txt' ? { ...e, dx: (e.dx ?? 0) + k * out } : e)) : a);
    els.push(...aside(jump('sl-j0', p, r.nums[0], 0.62, `-${m}`, 'c'), -1), ...aside(jump('sl-j1', p, r.nums[1], 0.62, `+${m}`, 'a'), 1));
  }
  const f = lineFrame(min, max, ar ? 1.25 : 0.5, tall ? 66 : 54);
  const alt = r.kind === 'two' ? `数直線の上に、2つの解 ${v}=${plain(r.xs[0])} と ${v}=${plain(r.xs[1])}${ar ? `。まん中の ${plain(nMx(r.p))} から、左右に同じだけはなれている` : ''}` : r.nums.length ? `数直線の上に、解 ${v}=${plain(r.xs[0])} が1つ` : '数直線。解の点は無い';
  if (!ar) return { ...f, els, alt };
  const pad = [r.p.d > 1 ? 40 : 26, 18, tall ? 66 : 54, 18] as const;
  return { ...f, pad, h: Math.round(1.25 * 42 + pad[0] + pad[2]), els, alt };
}

/** 「2乗した数」を上に書いた数直線。k は、2乗して何になる数をさがすか。show で、見つかった所（2つ）を光らせる */
export function squaresFig(k: Rat, U: string = 'x', show: boolean = false): Scene {
  const K = qnum(k),
    r = K > 0 ? Math.sqrt(K) : 0;
  /* とても小さい数のときは、左右の点が離れて見えるように、せまい範囲を見せる */
  const M = r > 0 ? Math.max(Math.min(2, r * 4), r * 1.28) : 2;
  const step = niceStep(2 * M, 8);
  const onTick = Math.abs(r / step - Math.round(r / step)) < 1e-9;
  /* 分数は背が高いので、矢印や、上の説明と重ならないように、図を高くする */
  const frac = show && k.d !== 1 && !onTick,
    top = frac ? 3 : 2.35;
  const els: El[] = [...axis({ min: -M * 1.1, max: M * 1.16, major: step, minor: step })];
  for (let i = -Math.floor(M / step); i <= Math.floor(M / step + 1e-9); i++) {
    const x = Math.round(i * step * 1e6) / 1e6;
    const hit = show && K >= 0 && Math.abs(Math.abs(x) - r) < 1e-9;
    /* 答えの矢印のすぐとなりの目もりは、数が矢印にかくれるので、書かない */
    if (show && K > 0 && !onTick && Math.abs(Math.abs(x) - r) < 2 * M * 0.045) continue;
    els.push(seg(`sq-l${i}`, [x, 0.22], [x, 0.78], { ends: '>', w: hit ? 2.6 : 1.1, pen: hit ? 'b' : 'g', o: hit ? 1 : 0.6, enter: 'none' }));
    els.push(txt(`sq-n${i}`, [x, 1.06], nMx(Q(Math.round(x * x * 10000), 10000), true), { size: hit ? 17 : 13, bold: hit, pen: hit ? 'b' : 'g', enter: 'none' }));
  }
  if (show && K >= 0) {
    for (const s of K === 0 ? [1] : [-1, 1]) {
      const id = s < 0 ? 0 : 1;
      els.push(dotp(`sq-p${id}`, [s * r, 0], { pen: s < 0 ? 'c' : 'a', r: 7 }));
      if (!onTick) els.push(seg(`sq-h${id}`, [s * r, 0.2], [s * r, 1.45], { ends: '>', w: 2.6, pen: 'b' }), txt(`sq-k${id}`, [s * r, frac ? 2.02 : 1.8], nMx(k), { size: 17, bold: true, pen: 'b' }));
    }
  }
  els.push(txt('sq-a', [-M * 1.1, top], '"上の段は、下の数を2乗した数"', { anchor: 'l', size: 12, pen: 'g', enter: 'none', dx: -8 }));
  els.push(txt('sq-u', [M * 1.16, 0], U, { size: /\[/.test(U) ? 12 : 14, dy: /\[/.test(U) ? -19 : -13, anchor: 'r', dx: 10, enter: 'none' }));
  const pad = [12, 18, 32, 18] as const;
  const f = { view: { x0: -M * 1.1, x1: M * 1.16, y0: 0, y1: top }, stretch: true, h: Math.round(top * 38 + pad[0] + pad[2]), pad };
  const what = plain(nMx(k));
  return { ...f, els, alt: `数直線の目もりの上に、2乗した数を書いた図。${!show ? '' : K < 0 ? `${what} は、どこにも出てこない` : K === 0 ? '0 になるのは、0 の1か所だけ' : `${what} になる所は、左と右の2か所`}` };
}

export interface ZeroPart {
  /** かけ合わせている式（記法。かっこは付けない） */
  f: string;
  /** その式が 0 になる x */
  x: Rat;
}
/** (x−3)(x−4)=0：どちらかが 0 なら、積は 0。st：0 式だけ、1 それぞれが 0 のとき、2 解を入れて、積が 0 になることまで */
export function zeroFig(fs: readonly ZeroPart[], st: 0 | 1 | 2, v: string = 'x', values?: readonly (readonly string[])[]): Scene {
  const els: El[] = [];
  const pens: Pen[] = ['c', 'a'];
  const two = fs.length > 1;
  const w = 112,
    X = two ? [14, 156] : [92];
  const zx = two ? 280 : 216;
  fs.forEach((p, i) => {
    const cx = X[i] + w / 2,
      pen = pens[two ? i : 1];
    els.push(boxAt(`zf-b${i}`, X[i], 6, w, 38, { pen, fill: 0.14, w: 2, enter: 'none' }));
    els.push(txt(`zf-f${i}`, at(cx, 25), p.f, { size: 17, pen: 'k', bold: true, enter: 'none' }));
    if (st >= 1) {
      els.push(seg(`zf-a${i}`, at(cx, 46), at(cx, 66), { ends: '>', w: 2, pen }));
      els.push(txt(`zf-z${i}`, at(cx, 80), st === 1 ? `${p.f}=0` : `${v}=${nMx(p.x)}`, { size: 16, pen, bold: true }));
    }
  });
  if (two) els.push(txt('zf-x', at(141, 25), '×', { size: 18, enter: 'none' }));
  els.push(txt('zf-0', at(zx, 25), '=0', { size: 19, bold: true, anchor: 'l', enter: 'none' }));
  const H = st === 2 && values ? 100 + values.length * 25 : 100;
  if (st === 2 && values)
    values.forEach((r, i) => {
      const y = 113 + i * 25;
      els.push(txt(`zf-v${i}`, at(20, y), `${v}=${nMx(fs[i].x)}`, { size: 13.5, anchor: 'l', pen: pens[two ? i : 1] }));
      els.push(txt(`zf-w${i}`, at(118, y), `${r.join('×')}=0`, { size: 14.5, anchor: 'l' }));
    });
  return paper(els, H, `${fs.map((p) => plain(p.f)).join(' と ')} をかけて 0。${st ? `0 になるのは、${fs.map((p) => `${v}=${plain(nMx(p.x))}`).join(' か ')}` : ''}`);
}

/** a・b・c の数と、公式の部品（−b、b²−4ac、2a）。st：0 まだ数が無い、1 数を入れた、2 部品も計算した。
 *  hot：いま見ている箱（a b c と、p＝−b、d＝√の中、q＝2a）。root：√の中の箱に書く式（省くと、計算した数） */
export function abcFig(a: number, b: number, c: number, st: 0 | 1 | 2, v: string = 'x', o: { hot?: string; root?: string } = {}): Scene {
  const hot = (k: string): { hot?: true } => (o.hot?.includes(k) ? { hot: true } : {});
  const els: El[] = [];
  const cols: [string, string, Pen, string][] = [
    ['a', nMx(a), 'a', `${v}^2の係数`],
    ['b', nMx(b), 'c', `${v}の係数`],
    ['c', nMx(c), 'b', '数の項'],
  ];
  cols.forEach(([n, x, pen, t], i) => {
    const X = 8 + i * 106;
    els.push(boxAt(`ab-b${n}`, X, 20, 98, 42, { pen, fill: st ? 0.18 : 0.06, w: 2, enter: 'none', ...hot(n) }));
    els.push(txt(`ab-h${n}`, at(X + 49, 9), t, { size: 11.5, pen: 'g', enter: 'none' }));
    els.push(txt(`ab-n${n}`, at(X + 14, 41), st ? `${n}=` : n, { size: 17, pen, bold: true, anchor: 'l', enter: 'none' }));
    if (st) els.push(txt(`ab-v${n}`, at(X + (x.length > 4 ? 66 : 62), 41), x, { size: x.length > 5 ? 13 : x.length > 4 ? 15 : 19, pen, bold: true }));
  });
  let H = 68;
  if (st === 2) {
    const D = b * b - 4 * a * c;
    const ps: [string, string, string, Pen][] = [
      ['p', '-b', nMx(-b), 'c'],
      ['d', 'b^2-4ac', o.root ?? nMx(D), D < 0 ? 'e' : 'd'],
      ['q', '2a', nMx(2 * a), 'a'],
    ];
    ps.forEach(([k, l, x, pen], i) => {
      const X = 8 + i * 106;
      els.push(boxAt(`ab-c${k}`, X, 74, 98, 50, { pen, fill: 0.08, w: 1.4, dash: true, ...hot(k) }));
      els.push(txt(`ab-l${k}`, at(X + 49, 86), l, { size: 13, pen }));
      els.push(txt(`ab-x${k}`, at(X + 49, 108), x, { size: k === 'd' && o.root ? 15 : 18, pen, bold: true }));
    });
    H = 130;
  }
  return paper(els, H, st ? `a=${plain(nMx(a))}、b=${plain(nMx(b))}、c=${plain(nMx(c))}${st === 2 ? `。√の中は ${plain(nMx(b * b - 4 * a * c))}` : ''}` : 'a は 2乗の項の係数、b は1次の項の係数、c は数の項');
}

/** 面積で平方の形を作る図。x²+bx の長方形を半分に分けて、正方形の2つの辺につけ、角をうめる。
 *  st：0 x² と bx の長方形、1 半分ずつを2つの辺につけた（角が足りない）、2 角をうめた */
export function squareUpFig(b: Rat, st: 0 | 1 | 2, v: string = 'x'): { fig: Scene; tween?: (t: number) => Scene; ms?: number } {
  const h = qdiv(b, Q(2)),
    neg = h.n < 0,
    ha = absQ(h),
    k = nMx(qmul(h, h));
  const X = 112,
    H = Math.min(50, 32 + 4 * qnum(ha)),
    gap = neg ? 30 : 0;
  /* 分数の文字は、たてに長いので、上をあける。左のはしは、長方形が動くのに合わせて、まん中へよせる */
  const xA = (PW - X - gap - 2 * H) / 2 + 6,
    xB = neg ? (PW - X) / 2 + 12 : (PW - X - H) / 2 + 8,
    y0 = b.d > 1 || h.d > 1 ? 34 : 24,
    ty = y0 - (y0 > 30 ? 17 : 12),
    hgt = y0 + X + (neg ? 26 : H) + 8;
  const sq2 = `${v}^2`,
    part = coefMx(h, v),
    whole = coefMx(b, v);
  const alt = [
    `${v}² の正方形と、${plain(whole)} の長方形`,
    neg ? `正方形の右のはしと下のはしから、${plain(coefMx(ha, v))} の長方形を1つずつひいた図。角は2回ひかれている` : `正方形の2つの辺に、${plain(part)} の長方形を1つずつつけた図。角が足りない`,
    neg ? `2回ひいた角に ${plain(k)} をたして、1辺 ${plain(sideMx(h, v))} の正方形が残った図` : `角に ${plain(k)} をたして、1辺 ${plain(sideMx(h, v))} の大きい正方形になった図`,
  ][st];
  /* 細長い長方形。まん中 (cx, cy)、たて X・はば H を、turn（0〜1）だけたおす */
  const strip = (id: string, cx: number, cy: number, turn: number): El[] => {
    const q = (turn * Math.PI) / 2,
      c = Math.cos(q),
      n = Math.sin(q);
    const P = ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([i, j]) => {
      const px = (i * H) / 2,
        py = (j * X) / 2;
      return at(cx + px * c - py * n, cy + px * n + py * c);
    });
    return [poly(id, P, { pen: 'a', fill: neg ? 0.24 : 0.2, w: 2, dash: neg, enter: 'none' })];
  };
  const small = (id: string, x: number, y: number, t: string, pen: Pen = 'k'): El => txt(id, at(x, y), t, { size: 14, pen });
  const view = (g: number, stage: 0 | 1 | 2): Scene => {
    const x0 = stage ? xA + (xB - xA) * g : xA;
    const els: El[] = [boxAt('su-x', x0, y0, X, X, { pen: 'e', fill: 0.16, w: 2, enter: 'none' })];
    const m = (p: number, q: number): number => p + (q - p) * g,
      done = g === 1;
    /* 長方形の置き場所：はじめは右にならべておき、半分ずつ動かす */
    const sx = x0 + X + gap,
      in1 = neg ? x0 + X - H / 2 : sx + H / 2,
      in2y = neg ? y0 + X - H / 2 : y0 + X + H / 2;
    if (!stage) {
      els.push(boxAt('su-w', sx, y0, 2 * H, X, { pen: 'a', fill: neg ? 0.24 : 0.2, w: 2, dash: neg, enter: 'none' }), txt('su-wt', at(sx + H, y0 + X / 2), coefMx(absQ(b), v), { size: 17, pen: 'a', bold: true }));
      if (neg) els.push(txt('su-m', at(x0 + X + gap / 2, y0 + X / 2), '-', { size: 24, bold: true }));
      els.push(txt('su-xt', at(x0 + X / 2, y0 + X / 2), sq2, { size: 17, pen: 'e', bold: true }), small('su-tx', x0 + X / 2, ty, v), small('su-lx', x0 - 13, y0 + X / 2, v), small('su-tw', sx + H, ty, nMx(absQ(b)), 'c'));
      return paper(els, hgt, alt);
    }
    /* 角をたしてもどしたあとは、ひいた長方形が角で重ならない形にする */
    if (neg && stage === 2) els.push(...strip('su-1', in1, y0 + X / 2, 0), boxAt('su-2', x0, y0 + X - H, X - H, H, { pen: 'a', fill: 0.24, w: 2, dash: true, enter: 'none' }));
    else els.push(...strip('su-1', m(sx + H / 2, in1), y0 + X / 2, 0), ...strip('su-2', m(sx + 1.5 * H, x0 + X / 2), m(y0 + X / 2, in2y), g));
    if (!done) return paper(els, hgt, alt);
    const cx = neg ? x0 + X - H : x0 + X,
      cy = neg ? y0 + X - H : y0 + X,
      rest = neg ? X - H : X;
    /* 角の正方形。負のときは2回ひいた所、正のときは足りない所 */
    els.push(boxAt('su-c', cx, cy, H, H, { pen: 'b', fill: stage === 2 ? 0.34 : neg ? 0.12 : 0, w: 2.2, dash: stage === 1, hot: stage === 2, enter: 'none' }));
    els.push(txt('su-ct', at(cx + H / 2, cy + H / 2), stage === 2 ? `${neg ? '+' : ''}${k}` : neg ? '2回' : '？', { size: stage === 2 ? 14 : 13, pen: neg ? 'k' : 'b', bold: true }));
    els.push(txt('su-1t', at(cx + H / 2, y0 + rest / 2), part, { size: 14, pen: 'a', bold: true }), txt('su-2t', at(x0 + rest / 2, cy + H / 2), part, { size: 14, pen: 'a', bold: true }));
    if (!neg) els.push(txt('su-xt', at(x0 + X / 2, y0 + X / 2), sq2, { size: 17, pen: 'e', bold: true }));
    else if (stage === 2) els.push(boxAt('su-r', x0, y0, rest, rest, { pen: 'e', fill: 0.2, w: 2.6, enter: 'none' }), txt('su-rt', at(x0 + rest / 2, y0 + rest / 2), `(${sideMx(h, v)})^2`, { size: ha.d > 1 ? 11 : 12.5, pen: 'e', bold: true }));
    const r0 = neg ? sideMx(h, v) : v,
      lx = neg ? x0 - 25 : x0 - 13;
    els.push(small('su-tx', x0 + rest / 2, ty, r0), small('su-tw', cx + H / 2, ty, nMx(ha), 'c'), small('su-lx', lx, y0 + rest / 2, r0), small('su-lw', lx, cy + H / 2, nMx(ha), 'c'));
    /* もとの1辺 x は、下の両矢印でのこしておく */
    if (neg) els.push(seg('su-d1', at(x0, y0 + X + 14), at(x0 + X / 2 - 9, y0 + X + 14), { ends: '<', w: 1.4, pen: 'g', enter: 'none' }), seg('su-d2', at(x0 + X / 2 + 9, y0 + X + 14), at(x0 + X, y0 + X + 14), { ends: '>', w: 1.4, pen: 'g', enter: 'none' }), small('su-dx', x0 + X / 2, y0 + X + 14, v));
    return paper(els, hgt, alt);
  };
  if (st === 1) return { fig: view(1, 1), tween: (t) => view(t, 1), ms: 1700 };
  return { fig: view(1, st) };
}
const sideMx = (h: Rat, v: string): string => `${v}${h.n < 0 ? '-' : '+'}${nMx(h.n < 0 ? qneg(h) : h)}`;

/* ================ なぜ？ ================ */

/** AB=0 ならば A=0 または B=0 */
export function whyAB0(fs: readonly ZeroPart[], v: string = 'x'): Why {
  const two = fs.length > 1;
  return why(
    'かけて 0 だと、なぜどちらかが 0 なの？',
    '0 でない数どうしをかけても、0 にはならない。だから、$AB=0$ ならば $A=0$ または $B=0$。',
    [
      { lines: [ctr('2×3=6'), ctr('(-1)×5=-5'), ctr('#e{0}×5=0')], note: '積が 0 になるのは、0 がまじっているときだけ' },
      { play: [zeroFig(fs, 0, v), zeroFig(fs, 1, v), zeroFig(fs, 2, v)], note: two ? `どちらか片方が 0 なら、もう片方が何でも、積は 0 になる` : 'かっこの中が 0 のときだけ、2乗しても 0' },
    ],
    `右辺が 0 のときだけ使える。$${/^[a-zA-Z]$/.test(fs[0].f) ? fs[0].f : `(${fs[0].f})`}(…)=2$ から $${fs[0].f}=2$ とはできないよ。`,
  );
}
/** 両辺を x でわってはいけないわけ。x²=kx の k */
export function whyNoDivide(k: Rat, v: string = 'x'): Why {
  const K = nMx(k);
  return why(
    `両辺を ${v} でわっては、だめなの？`,
    `$${v}$ は 0 かもしれない。**0 でわることはできない**ので、$${v}$ でわると、解の $${v}=0$ が消えてしまう。`,
    [
      { lines: eq(`${v}^2`, coefMx(k, v)), note: `$${v}=0$ を入れると、左辺は $0$、右辺も $0$。だから $${v}=0$ も解` },
      { lines: eq(v, K), note: `両辺を $${v}$ でわると、これだけになる。$${v}=0$ がどこかへ消えた！` },
      { fig: solFig(quadOf(1, qneg(k), 0), { v }), note: '解は、ほんとうは2つある' },
    ],
    `$${v}$ でわらずに、右辺を 0 にして、因数分解しよう。`,
  );
}
/** 2乗して k になる数が、2つあるわけ */
export function whyPM(k: Rat, U: string = 'x'): Why {
  const r = rootOf(k),
    m = r.n === 1 ? nMx(r.c) : `√{${nMx(k)}}`;
  return why(
    'なぜ、± がつくの？',
    '**負の数も、2乗すると正の数**になる。だから、2乗して同じになる数は、正と負の2つある。',
    [{ lines: [ctr(`(#a{+${m}})^2=${nMx(k)}`), ctr(`(#c{-${m}})^2=${nMx(k)}`)] }, { play: [squaresFig(k, U), squaresFig(k, U, true)], note: `0 から左と右へ、同じだけはなれた2か所で $${nMx(k)}$ になる` }],
    `$${U}=${m}$ だけ書いて、$-${m}$ をわすれるまちがいが、とても多い。`,
  );
}
/** 2乗して負になる数は無い */
export function whyNone(k: Rat, U: string = 'x'): Why {
  return why(
    '解がないって、どういうこと？',
    '正の数も負の数も、2乗すると正の数。0 は2乗しても 0。だから、**2乗して負になる数はない**。',
    [{ lines: [ctr('3^2=9'), ctr('(-3)^2=9'), ctr('0^2=0')] }, { fig: squaresFig(k, U, true), note: `上の段に、負の数は1つも出てこない。$${nMx(k)}$ になる所はない` }],
    `$${U}=±${surd(qneg(k))}$ としないように。2乗して、たしかめてみよう。`,
  );
}
/** 解が1つになるわけ */
export function whyOne(r: QuadRoots, v: string = 'x'): Why {
  const f = sideMx(qneg(r.p), v),
    U = r.p.n === 0 ? v : `(${f})`;
  return why(
    'なぜ、解が1つだけなの？',
    '2つの解が、**ぴったり重なった**と考えられる。同じかっこを2回かけているので、0 になる所も1か所。',
    [{ lines: [ctr(`${U}^2=0`), ctr(`${U}×${U}=0`)], note: `どちらのかっこも、0 になるのは $${v}=${nMx(r.p)}$ のとき` }, { fig: solFig(r, { v }) }],
    '1つしか見つからなくても、書きわすれではないよ。',
  );
}
/** 解の公式が、どこから来たか */
export function whyFormula(): Why {
  return why(
    '解の公式は、どこから来たの？',
    '$ax^2+bx+c=0$ を、**平方の形**$"（　）"^2$＝数 に直して解いた結果。1回だけ文字で解いておけば、あとは数を入れるだけですむ。',
    [
      { lines: eq('x^2+[b/a]x', '-[c/a]'), note: '両辺を $a$ でわって、数の項を右辺へ' },
      { lines: eq('(x+[b/2a])^2', '[b^2-4ac/4a^2]'), note: '$x$ の係数の半分の2乗を、両辺にたす' },
      { lines: eq('x+[b/2a]', '±[√{b^2-4ac}/2a]'), note: '平方根の考えを使う' },
      { lines: eq('x', FORMULA), note: '$[b/2a]$ を右辺へ移すと、公式になる' },
    ],
    '分数の線は、いちばん左の $-b$ の下までのびているよ。',
  );
}
/** 平方の形にするとき、半分の2乗をたすわけ */
export function whySquareUp(b: Rat, v: string = 'x'): Why {
  const h = qdiv(b, Q(2)),
    k = nMx(qmul(h, h));
  const play = [0, 1, 2].map((s) => squareUpFig(b, s as 0 | 1 | 2, v).fig);
  return why(
    'なぜ、半分の2乗をたすの？',
    h.n < 0
      ? `$${v}$ の係数を半分に分けて、右と下からひく。すると、角を**2回**ひいてしまう。1回分の**半分の2乗**をたして、もどす。`
      : `$${v}$ の係数を半分に分けて、正方形の2つの辺につける。足りない角が、ちょうど**半分の2乗**。`,
    [
      { play, note: `${h.n < 0 ? '2回ひいた' : '足りない'}角は、1辺が $${nMx(absQ(h))}$ の正方形。面積は $${k}$` },
      { lines: eq(`${v}^2${coefMx(b, v, false)}+${k}`, `(${sideMx(h, v)})^2`), note: `$${bMx(h)}^2=${k}$ をたすと、（　）の2乗になる` },
    ],
    '**両辺に**同じ数をたすよ。左辺だけにたすと、等しくなくなってしまう。',
  );
}
/** 右辺を 0 にするわけ */
export function whyZeroForm(): Why {
  return why(
    'なぜ、右辺を 0 にするの？',
    'かけて 0 のときだけ、「どちらかが 0」と言い切れる。解の公式も、**右辺が 0 の形**で $a$、$b$、$c$ を読む。',
    [
      { lines: [ctr('A×B=0'), ctr('A=0 または B=0')], note: '0 のときは、かならずどちらかが 0' },
      { lines: [ctr('A×B=6'), ctr('1×6、　2×3、　(-1)×(-6)、…')], note: '6 のときは、組がたくさんあって、決められない' },
    ],
    '$(x-3)(x-4)=2$ を $x-3=2$ や $x-4=2$ とはできないよ。',
  );
}
/** how：'zero' はじめから 積＝0 の形、'asked' 問題で解き方が決められている */
function whyMethod(m: Exclude<Method, 'auto'>, how: '' | 'zero' | 'asked' = ''): Why {
  const L: Record<typeof m, string> = {
    root: '$"（　）"^2$＝数 の形なので、2乗をはずすだけですむ',
    factor: how === 'zero' ? 'もう、かけて 0 の形になっている。「どちらかが 0」と考えるだけですむ' : '（　）（　）$=0$ の形にすれば、「どちらかが 0」で終わる',
    formula: how === 'asked' ? '公式は、上の2つの形でなくても使える。因数分解できる式に使っても、同じ解になる' : '因数分解の数が、すぐには見つからない。公式なら、どんな式でも解ける',
    square: '$"（　）"^2$＝数 の形に直せば、平方根の考えが使える',
  };
  return why(
    '解き方は、どうやってえらぶの？',
    '式の形を、上から順に見る。① $"（　）"^2$＝数 の形か　② 因数分解できるか　③ だめなら解の公式。',
    [{ fig: mapFig(2, m === 'root' ? ['o', '', ''] : m === 'factor' ? ['x', 'o', ''] : how === 'asked' ? ['', '', ''] : ['x', 'x', 'o'], m), note: L[m] }],
    'どの解き方でも、**同じ解**になる。まよったら、解の公式を使えばよい。',
  );
}

/* ================ 読みとり ================ */

/** 数でわる所・分数の線を、「分数をかける」形にそろえる（multOf で読めるように） */
function noDiv(e: E): E {
  const num = (d: E): Rat => {
    let r: Rat;
    try {
      r = evalQ(d);
    } catch {
      throw new UserError('分母やわる数に、文字や √ のある式は使えません。数だけにしてください');
    }
    if (r.n === 0) throw new UserError('0 でわることはできません');
    return qdiv(Q1, r);
  };
  const lit = (r: Rat): E => {
    const a = Q(Math.abs(r.n), r.d);
    const n: E = { k: 'n', v: a, f: a.d === 1 ? 'i' : 'f', s: nMx(a) };
    return r.n < 0 ? { k: '(', e: { k: '+', a: [{ s: -1, e: n }] } } : n;
  };
  switch (e.k) {
    case '+':
      return { ...e, a: e.a.map((t) => ({ ...t, e: noDiv(t.e) })) };
    case '*':
      return { ...e, a: e.a.map((t) => (t.o === '/' ? { o: '*' as const, e: lit(num(t.e)) } : { ...t, e: noDiv(t.e) })) };
    case '^':
      return { ...e, b: noDiv(e.b) };
    case '(':
      return { ...e, e: noDiv(e.e) };
    case '/': {
      const n = noDiv(e.n),
        r = lit(num(e.d));
      return { k: '*', a: [{ o: '', e: r }, ...(n.k === '*' ? n.a.map((t, i) => (i ? t : { ...t, o: '*' as const })) : [{ o: '*' as const, e: n.k === '+' ? ({ k: '(', e: n } as E) : n }])] };
    }
    case 'q':
      throw new UserError('係数に √ のある方程式は、ここでは解けません。√ のない数にしてください');
    default:
      return e;
  }
}
const isP = (t: MItem): t is Prod => t.k === 'p';
const isT = (t: MItem): t is Term => t.k === 't';
/** 積のかっこを、同じものをまとめて（かっこ, 回数）にする */
function facts(p: Prod): { ts: Term[]; n: number }[] {
  if (p.pw) {
    const out: { ts: Term[]; n: number }[] = [];
    let i = 0;
    for (const n of p.pw) {
      out.push({ ts: p.fs[i], n });
      i += n;
    }
    return out;
  }
  return p.fs.map((ts) => ({ ts, n: 1 }));
}
/** 項と積のならび → 札つきの記法。項は色の札、積は、かっこの中の項に id だけをつける */
function sideMxs(its: readonly MItem[], v: string, bare: boolean = false): string {
  const ts = its.filter((t) => !(isT(t) && t.c.n === 0));
  if (!ts.length) return its[0] && isT(its[0]) && !bare ? `&c@${its[0].id}{0}` : '0';
  const look = lookOf([v]);
  return ts
    .map((t, i) => {
      if (isT(t)) return bare ? termMx(t, !i) : cards([t], look);
      if (!isP(t)) throw new UserError('この形の式は、読めません');
      const c = t.c,
        mono = monoDeg(t.m) ? termMx({ ...term1(1, t.m) }) : '';
      const neg = c.n < 0,
        ab = neg ? qneg(c) : c;
      const k = `${qeq(ab, Q1) ? '' : nMx(ab)}${mono}`;
      return `${neg ? '-' : i ? '+' : ''}${k ? (bare ? k : `@${t.id}{${k}}`) : ''}${facts(t)
        .map((f) => `(${bare ? plainMx(f.ts) : f.ts.map((u, j) => `${j && u.c.n > 0 ? '+' : ''}@${u.id}{${termMx(u)}}`).join('')})${f.n > 1 ? `^${f.n}` : ''}`)
        .join('')}`;
    })
    .join('');
}
const strip = (s: string): string => plain(s).replace(/\s/g, '');
/** 2つの方程式（L=R の記法）が、同じ解をもつか。選択肢に、正しいものをまぜないために使う */
export function sameQuad(a: string, b: string): boolean {
  const f = (s: string): Poly | null => {
    const t = s.replace(/^\$|\$$/g, '').split('=');
    if (t.length !== 2) return null;
    try {
      const [l, r] = t.map((x) => toPoly(rExpr(nodesOf(x.replace(/\^\{(\d)\}/g, '^$1')), '式', { vars: 'abcdefhkmnpqrstuvwxyz' })));
      return psub(l, r);
    } catch {
      return null;
    }
  };
  const p = f(a),
    q = f(b);
  if (!p || !q || !p.length || !q.length || p.length !== q.length) return false;
  const k = qdiv(p[0].c, q[0].c);
  return psub(p, q.map((t) => ({ c: qmul(t.c, k), m: t.m }))).length === 0;
}

/* ================ 本体 ================ */

/** ほかのまとまりの中に、手だけを足す Builder（fold のとき、部品が作るまとまりを開かせない） */
class Inner extends Builder {
  private readonly out: Builder;
  private cur = '計算する';
  constructor(out: Builder) {
    super();
    this.out = out;
  }
  override group(o: GroupOpt): this {
    this.cur = o.label;
    return this;
  }
  override step(l: Line | Line[], o: StepOpt = {}): this {
    const n = Array.isArray(l) ? l.length : 1;
    if (n) this.out.step(l, { ...o, label: o.label ?? this.cur, fig: undefined });
    return this;
  }
  override add(l: Line | Line[], o: AddOpt): this {
    this.cur = o.label;
    const { goal: _g, quiz: _q, ...r } = o;
    return this.step(l, r);
  }
  override ask(): this {
    return this;
  }
  override get asked(): boolean {
    return true;
  }
  override get figure(): Scene | undefined {
    return this.out.figure;
  }
}
const INNER = new WeakMap<Builder, Inner>();
/** ほかの部品（√の計算など）が作る手に、図をつけたり、説明を書きかえたりして、もとの Builder へ通す */
class Tap extends Builder {
  private readonly out: Builder;
  map: (o: StepOpt) => StepOpt = (o) => o;
  constructor(out: Builder) {
    super();
    this.out = out;
  }
  override group(o: GroupOpt): this {
    this.out.group(o);
    return this;
  }
  override step(l: Line | Line[], o: StepOpt = {}): this {
    this.out.step(l, this.map(o));
    return this;
  }
  override add(l: Line | Line[], o: AddOpt): this {
    this.out.add(l, o);
    return this;
  }
  override ask(q: Quiz | Quiz[] | null | undefined): this {
    this.out.ask(q);
    return this;
  }
  override get asked(): boolean {
    return this.out.asked;
  }
  override get figure(): Scene | undefined {
    return this.out.figure;
  }
}
/* 部品は「もう説明したか」を Builder ごとに覚えているので、同じ相手には同じものを使う */
const TAP = new WeakMap<Builder, Tap>();
let serial = 0;

interface Form {
  /** 解ける形：sq (U)²＝数、zero 積＝0、sub おきかえ、gen 整理がいる・ふつうの形 */
  k: 'sq' | 'zero' | 'sub' | 'gen';
  U?: Term[];
}

export class Quad {
  readonly v: string;
  /** 整理した a, b, c（ax²+bx+c=0。右辺を左辺へ移しただけで、約分はしていない） */
  readonly abc: readonly [Rat, Rat, Rat];
  readonly roots: QuadRoots;
  private readonly src: readonly [E, E];
  private readonly typed: readonly [string, string];
  private readonly withFig: boolean;
  private L: MItem[];
  private R: MItem[];
  private b!: Builder;
  private ask = true;
  private f = false;
  private folded = false;
  /** はじめの式に、2乗（または文字のある式どうしの積）があったか */
  private readonly had: boolean;
  private readonly pre = `qd${++serial}`;
  /** 使った解き方（solve のあと） */
  used: Exclude<Method, 'auto'> | 'sub' | null = null;

  constructor(L: string | E, R: string | E, o: QuadOpt = {}) {
    this.v = o.v ?? 'x';
    this.withFig = !!o.fig;
    const rd = (s: string | E, name: string): E => (typeof s === 'string' ? rExpr(nodesOf(s), name, { vars: this.v }) : s);
    const l = rd(L, '左辺'),
      r = rd(R, '右辺');
    this.src = [l, r];
    this.typed = [L, R].map((s, i) => (typeof s === 'string' ? s : eMx(i ? r : l))) as [string, string];
    const nl = noDiv(l),
      nr = noDiv(r);
    const P = psub(toPoly(nl), toPoly(nr));
    const vs = pvars(P);
    if (vs.some((k) => k !== this.v)) throw new UserError(`文字は ${this.v} だけにしてください`);
    if (pdeg(toPoly(nl)) > 2 || pdeg(toPoly(nr)) > 2) throw new UserError(`${this.v} の3乗や、それより大きい項のある方程式は、ここでは解けません。2乗までの式にしてください`);
    this.abc = [2, 1, 0].map((n) => coefOf(P, this.v, n)) as [Rat, Rat, Rat];
    this.roots = quadOf(...this.abc);
    this.L = multOf(nl);
    this.R = multOf(nr);
    this.had = [...this.L, ...this.R].some((t) => isP(t) || (isT(t) && monoDeg(t.m) === 2));
    if ([...this.L, ...this.R].some((t) => !isT(t) && !isP(t))) throw new UserError('この形の式は、読めません。わり算は、分数の形で入れてください');
  }

  /** はじめの行。打ったとおりの形 */
  line(): Line {
    const s = [this.L, this.R].map((t, i) => {
      const m = sideMxs(t, this.v);
      return strip(m) === strip(this.typed[i]) ? m : this.typed[i];
    });
    return eq(s[0], s[1]);
  }
  /** はじめの図 */
  fig(): Scene {
    return mapFig(0);
  }
  /** 記法（L=R） */
  text(): string {
    return `${this.typed[0]}=${this.typed[1]}`;
  }
  /** 答えの欄に書く形 */
  get answer(): string {
    return answerMx(this.roots, this.v);
  }
  /** たしかめの文：もとの式に入れてみる */
  check(): string {
    const r = this.roots,
      v = this.v;
    const val = (e: E, x: Rat): Rat => evalQ(noDiv(e), { [v]: x });
    if (r.kind === 'none') return `左辺から右辺をひくと、いつも${this.abc[0].n > 0 ? '正' : '負'}の数になる。たとえば $${v}=0$ で $${nMx(this.abc[2])}$、$${v}=1$ で $${nMx(this.abc.reduce(qadd))}$。0 になる所はない。`;
    if (r.kind === 'all' || r.kind === 'never') {
      const a = val(this.src[0], Q1),
        c = val(this.src[1], Q1);
      return `たとえば $${v}=1$ を入れると、左辺は $${nMx(a)}$、右辺は $${nMx(c)}$。${r.kind === 'all' ? 'ほかの数を入れても、いつも等しくなる。' : 'ほかの数を入れても、等しくならない。'}`;
    }
    if (r.n === 1) {
      const xs = [...new Set(r.kind === 'two' ? [qadd(r.p, qneg(r.c)), qadd(r.p, r.c)] : [r.p])];
      const say = xs.map((x) => `$${v}=${nMx(x)}$ を入れると、左辺 $${nMx(val(this.src[0], x))}$、右辺 $${nMx(val(this.src[1], x))}$`).join('。');
      return `もとの式に ${say}。${xs.length > 1 ? 'どちらも、' : ''}左辺と右辺が等しくなる！`;
    }
    const sq = Math.sqrt(r.n);
    return `$√{${r.n}}≒${approx(sq)}$ として計算すると、$${v}≒${approx(r.nums[0])}$ と $${v}≒${approx(r.nums[1])}$。どちらも、もとの式に入れると、左辺と右辺がほぼ等しくなる。`;
  }

  /* ---- 手を足す道具 ---- */

  private put(l: Line | Line[], o: AddOpt & { quiz?: Quiz[] }): void {
    const { quiz, ...r } = o;
    this.b.add(l, { ...r, ...(this.f ? {} : { fig: undefined }), ...(this.ask && quiz?.length ? { quiz } : {}) });
  }
  private get q(): boolean {
    return this.ask && !this.folded;
  }
  /** 図をつけるときだけ、図を足す */
  private pic(s: () => Scene): { fig?: Scene } {
    return this.f ? { fig: s() } : {};
  }
  private now(): Line {
    return eq(sideMxs(this.L, this.v), sideMxs(this.R, this.v));
  }
  private txt(l: readonly MItem[] = this.L, r: readonly MItem[] = this.R): string {
    return `${sideMxs(l, this.v, true)}=${sideMxs(r, this.v, true)}`;
  }

  /** 解く手を足す */
  solve(b: Builder, o: QuadSolve = {}): QuadRoots {
    const m = o.method ?? 'auto',
      r = this.roots,
      v = this.v;
    this.ask = o.quiz !== false;
    this.folded = !!o.fold;
    this.f = this.withFig && !this.folded;
    if (this.folded) {
      const [A, B] = this.abc;
      const wrong: ([string, string] | false)[] = [];
      if (r.kind === 'two') {
        if (r.n === 1) {
          /* x=±6 のときは、符号をかえても同じ解。かわりに、2乗したままの数を出す */
          if (!r.p.n) wrong.push([`$${v}=±${nMx(qmul(r.c, r.c))}$`, '2乗すると、もとの数になるかな？ 入れてたしかめよう']);
          else wrong.push([[...r.nums.keys()].reverse().map((i) => `$${v}=${nMx(qneg(i ? qadd(r.p, r.c) : qadd(r.p, qneg(r.c))))}$`).join('、'), '符号を、たしかめよう。もとの式に入れてみるといいよ']);
          wrong.push([`$${v}=${r.xs[1]}$`, '二次方程式の解は、ふつう2つあるよ。もう1つは？']);
        } else {
          if (r.p.n) wrong.push([`$${v}=${pmMx(qneg(r.p), r.c, r.n)}$`, '符号を、たしかめよう']);
          wrong.push([`$${v}=${r.xs[1]}$`, '2乗すると同じになる数は、正と負の2つあるよ']);
          if (B.n && A.n) wrong.push([`$${v}=${pmMx(r.p, qmul(r.c, Q(2)), r.n)}$`, '分母と、√の中を、もう一度計算してみよう']);
          else wrong.push([`$${v}=±${r.n}$`, '2乗して、たしかめてみよう']);
        }
      } else if (r.kind === 'one') wrong.push([`$${v}=${nMx(qneg(r.p))}$`, '符号を、たしかめよう'], ['解はない', '0 は、2乗して 0 になる数だよ']);
      else if (r.kind === 'line') wrong.push([`$${v}=${nMx(qneg(r.p))}$`, '移項したら、符号が変わるよ']);
      else if (r.kind === 'none') {
        /* 解が無いとき：負の数の − を見のがして、√ をつけてしまった答えを、いちばんに出す（x＝0 や x＝1 だけだと、解かなくても消せる） */
        const K = qadd(qmul(r.p, r.p), qneg(qdiv(this.abc[2], A))),
          w = rootOf(qneg(K));
        wrong.push([w.n === 1 && r.p.n ? [-1, 1].map((s) => `$${v}=${oneMx(r.p, w.c, 1, s as 1 | -1)}$`).join('、') : `$${v}=${w.n === 1 ? `±${nMx(w.c)}` : pmMx(r.p, w.c, w.n)}$`, 'もとの式に入れて、たしかめよう。2乗した数は、負の数にはならないよ']);
        wrong.push(r.p.n ? [`$${v}=${nMx(r.p)}$`, '入れて、左辺と右辺をくらべてみよう'] : [`$${v}=${nMx(K)}$`, `それは、$${v}^2$ の値だよ`]);
      } else wrong.push([`$${v}=0$`, '0 を入れて、左辺と右辺をくらべてみよう'], [`$${v}=1$`, '1 を入れて、左辺と右辺をくらべてみよう']);
      b.group({
        label: typeof o.fold === 'string' ? o.fold : '二次方程式を解く',
        goal: o.goal ?? `二次方程式を解いて、${v} の値を求める`,
        desc: answerMx(r, v),
        ...(this.ask ? { quiz: choose('この方程式の解は、どれ？', answerMx(r, v), wrong) } : {}),
      });
      const inner = INNER.get(b) ?? new Inner(b);
      INNER.set(b, inner);
      this.b = inner;
    } else this.b = b;
    this.run(m);
    return r;
  }

  /* ---- 流れ ---- */

  private run(m: Method): void {
    this.scale(m);
    this.swap();
    const f = this.form(m);
    if (f.k === 'sq') {
      this.choose('root', m, ['o', '', '']);
      return this.bySquare(f.U!);
    }
    if (f.k === 'zero') {
      this.choose('factor', m, ['x', 'o', ''], true);
      return this.byZeroProduct();
    }
    if (f.k === 'sub') return this.bySub(f.U!);
    /* 整理する。x の項が無い式は、解き方が決められていなければ、そのまま平方根の考えで解く */
    const byRoot = m !== 'formula' && m !== 'factor';
    if (this.needsTidy()) {
      this.look();
      this.open();
      if (byRoot && this.plainSquare()) {
        this.choose('root', m, ['o', '', '']);
        return this.bySquare(null);
      }
      this.scale('formula');
      this.moveAll();
      this.gather();
    }
    /* x²−1/4=0 のように、分数が残っていても、右辺へ移せば平方根にできる */
    if (byRoot && this.plainSquare() && (this.L as Term[]).some((t) => !qint(t.c))) {
      this.choose('root', m, ['o', '', '']);
      return this.bySquare(null);
    }
    if (this.special()) return;
    this.shrink();
    const [a, b2, c] = this.ints();
    const D = b2 * b2 - 4 * a * c,
      ds = D >= 0 && isSq(Q(D));
    const easy = c === 0 || (a === 1 && ds) || (D === 0 && isSq(Q(a)));
    if (b2 === 0 && m !== 'formula' && !(m === 'factor' && ds)) {
      if (m === 'factor') this.cannot('整数の範囲では、因数分解できない。x の項が無いので、平方根の考えを使う', 'root');
      else this.choose('root', m, ['o', '', '']);
      return this.bySquare(null);
    }
    if (m === 'root' || m === 'square') {
      if (m === 'root') this.cannot('x の項があるので、このままでは使えない。先に、平方の形に直す'.replace(/x/g, this.v), 'square');
      else this.choose('square', m, ['', '', '']);
      return this.bySquareUp(a, b2, c);
    }
    if (m === 'factor' ? ds : m === 'auto' && easy) {
      this.choose('factor', m, ['x', 'o', '']);
      return this.byFactor(a, b2, c);
    }
    if (m === 'factor') this.cannot('整数の範囲では、2つの数が見つからない。解の公式を使う', 'formula');
    else this.choose('formula', m, ['x', 'x', 'o']);
    return this.byFormula(a, b2, c);
  }

  /** (U)²＝数・積＝0・おきかえ の形に、そのままなっているか */
  private form(m: Method): Form {
    const all = [...this.L, ...this.R],
      ps = all.filter(isP);
    if (!ps.length) return { k: 'gen' };
    const key = (ts: readonly Term[]): string => plainMx(ts);
    const zero = (s: readonly MItem[]): boolean => s.every((t) => isT(t) && t.c.n === 0);
    const lin = (ts: readonly Term[]): boolean => ts.length <= 2 && ts.some((t) => monoDeg(t.m) === 1) && ts.every((t) => monoDeg(t.m) <= 1) && ts.filter((t) => monoDeg(t.m) === 1).length === 1;
    const rest = all.filter(isT).every((t) => monoDeg(t.m) === 0);
    if (!rest || !ps.every((p) => facts(p).every((f) => lin(f.ts)))) return { k: 'gen' };
    const u0 = facts(ps[0])[0].ts,
      same = ps.every((p) => monoDeg(p.m) === 0 && facts(p).length === 1 && key(facts(p)[0].ts) === key(u0));
    if (same && ps.length === 1 && facts(ps[0])[0].n === 2 && m !== 'formula' && m !== 'factor') return { k: 'sq', U: u0 };
    if (ps.length === 1 && zero(this.R) && this.L.length === 1 && (m === 'auto' || m === 'factor') && pdeg(this.poly()) === 2) return { k: 'zero' };
    if (same && m === 'auto') {
      const c2 = ps.filter((p) => facts(p)[0].n === 2),
        c1 = ps.filter((p) => facts(p)[0].n === 1);
      if (c2.length === 1 && c1.length === 1) {
        const [a, b, c] = this.subCoef();
        const D = qadd(qmul(b, b), qneg(qmul(Q(4), qmul(a, c))));
        if (qeq(a, Q1) && qint(b) && qint(c) && D.n > 0 && isSq(D)) return { k: 'sub', U: u0 };
      }
    }
    return { k: 'gen' };
  }
  private poly(): Poly {
    const [a, b, c] = this.abc;
    return [
      { c: a, m: { [this.v]: 2 } },
      { c: b, m: { [this.v]: 1 } },
      { c: c, m: {} },
    ].filter((t) => t.c.n !== 0);
  }

  /** 解き方をえらぶ手（図のあるときだけ、行として出す） */
  private choose(k: Exclude<Method, 'auto'>, asked: Method, marks: Mark[], zero: boolean = false): void {
    this.used = k;
    if (!this.f) return;
    const v = this.v;
    const say: Record<typeof k, string> = {
      root: `$"（　）"^2$＝数 の形にできるので、平方根の考えを使う`,
      factor: zero ? 'もう、かけて 0 の形に因数分解してある。このまま「どちらかが 0」を使う' : '（　）（　）$=0$ の形にできるので、因数分解を使う',
      formula: asked === 'auto' ? '$"（　）"^2$＝数 でもなく、因数分解もしにくい。解の公式を使う' : '解の公式は、どんな二次方程式にも使える',
      square: '左辺を$"（　）"^2$ の形に直して、平方根の考えで解く',
    };
    const p1 = `$"（　）"^2$＝数 の形かな？ $${v}$ の項を見てみよう`;
    const ng: Record<typeof k, [string, string][]> = {
      root: [
        ['解の公式', '解けるけれど、計算が長くなるよ。もっと短い道がある。式の形をよく見よう'],
        ['両辺を2でわる', '2乗は「2回かける」こと。2でわっても、2乗はなくならないよ'],
      ],
      factor: [
        ['平方根の考え', zero ? '$"（　）"^2$＝数 の形かな？ 同じかっこの2乗ではないよ' : p1],
        ['解の公式', zero ? '解けるけれど、かっこをはずすところから始まるよ。右辺の 0 に注目しよう' : '解けるけれど、もっと短い道があるよ。かけ算の形にできないかな？'],
      ],
      formula: [
        ['因数分解', 'かけて・たして、ちょうど合う2つの数が、すぐ見つかるかな？'],
        ['平方根の考え', p1],
      ],
      square: [],
    };
    this.put([], {
      label: '解き方をえらぶ',
      goal: '式の形を見て、合う解き方をえらぶ',
      desc: say[k],
      ...this.pic(() => mapFig(2, asked === 'auto' ? marks : ['', '', ''], k)),
      why: whyMethod(k, zero ? 'zero' : asked === 'auto' ? '' : 'asked'),
      quiz: asked === 'auto' ? choose('いちばん短く解けそうなのは、どれ？', NAME[k], ng[k]) : [],
    });
  }
  /** えらばれた解き方が使えないとき */
  private cannot(desc: string, k: Exclude<Method, 'auto'>): void {
    this.used = k;
    if (!this.f) return;
    this.put([], { label: '使えるかを、たしかめる', goal: 'えらんだ解き方が、この式に使えるかを見る', desc: desc.replace(/x の/g, `$${this.v}$ の`), ...this.pic(() => mapFig(2, ['', '', ''], k)), why: whyMethod(k) });
  }

  /* ---- 整理する ---- */

  private needsTidy(): boolean {
    if (this.L.some(isP) || this.R.some(isP)) return true;
    if (this.R.some((t) => isT(t) && t.c.n !== 0)) return true;
    const ds = (this.L as Term[]).filter((t) => t.c.n !== 0).map((t) => monoDeg(t.m));
    return ds.some((d, i) => i > 0 && d >= ds[i - 1]);
  }
  /** はじめに、何をするかを決める（整理がいる式） */
  private look(): void {
    if (this.folded || !this.f) return;
    const v = this.v,
      [a, b2, c] = this.abc;
    if (this.plainSquare()) return;
    const L = this.L,
      R = this.R;
    const p = L.length === 1 && isP(L[0]) ? L[0] : null;
    const fs = p ? facts(p) : [];
    const rv = R.length === 1 && isT(R[0]) && monoDeg(R[0].m) === 0 ? R[0].c : null;
    const div = a.n !== 0 && c.n === 0 && b2.n !== 0 && L.length === 1 && isT(L[0]) && R.length === 1;
    const par = [...L, ...R].some(isP);
    const ok = par ? 'かっこをはずして、右辺を 0 にする' : '右辺を 0 にして、整理する';
    const ng: ([string, string] | false)[] = [
      div && [`両辺を $${v}$ でわる`, `$${v}=0$ のときは、わり算ができないよ。0 も解かもしれない`],
      !!p && fs.length === 2 && !!rv && [`$${plainMx(fs[0].ts)}=${nMx(rv)}$ とする`, `かけて $${nMx(rv)}$ になる組は、たくさんあるよ。0 のときだけ使える考え方だね`],
      !!p && fs.length === 1 && monoDeg(p.m) === 1 && !!rv && [`$${v}=${nMx(rv)}$ とする`, `かけて $${nMx(rv)}$ になる組は、たくさんあるよ`],
      ['このまま、√をつける', '√をつけられるのは、（　）²＝数 の形のときだけだよ'],
      !div && [`両辺を $${v}$ でわる`, `$${v}$ は 0 かもしれないので、わることはできないよ`],
    ];
    this.put([], {
      label: '式の形を見る',
      goal: '解ける形にするために、何をするかを決める',
      desc: `まだ、どの解き方の形でもない。${ok}`,
      ...this.pic(() => mapFig(1)),
      why: div ? whyNoDivide(qdiv(qneg(b2), a), v) : whyZeroForm(),
      quiz: choose('はじめに、どうする？', ok, ng),
    });
  }
  /** 分母・小数をはらう。かっこの中に分数があるときは、先に展開する */
  private scale(m: Method): void {
    const inner = [...this.L, ...this.R].filter(isP).some((p) => p.fs.some((ts) => ts.some((t) => !qint(t.c))));
    if (inner) return;
    const all = [...this.L, ...this.R] as (Term | Prod)[];
    /* x²＝9/4 のように、2乗のほうの係数が整数なら、そのまま平方根にできる */
    const sq = m !== 'formula' && m !== 'factor' && this.squareLike();
    const M = all.filter((t) => !(sq && isT(t) && monoDeg(t.m) === 0)).reduce((k, t) => lcm(k, t.c.d), 1);
    if (M === 1) {
      for (const t of all) if (!qint(t.c)) t.dec = false;
      return;
    }
    const dec = all.some((t) => !!t.dec),
      p = this.now();
    const k = dec && 10 % M === 0 ? 10 : dec && 100 % M === 0 ? 100 : M;
    const up = (t: MItem): MItem => ({ ...t, c: qmul((t as Term).c, Q(k)), dec: false, over: false }) as MItem;
    const bad = this.txt(this.L.map(up), this.R);
    this.L = this.L.map(up);
    this.R = this.R.map(up);
    const whole = this.R.some((t) => isT(t) && t.c.n !== 0);
    this.put(this.now(), {
      label: `両辺を${k}倍する`,
      goal: dec ? '小数をなくして、整数だけの式にする' : '分母をはらって、分数をなくす',
      desc: `両辺のすべての項に $${k}$ をかける`,
      badge: `×${k}`,
      ...this.pic(() => mapFig(1)),
      why: why(
        `なぜ、${k} をかけていいの？`,
        '両辺に同じ数をかけても、等式は成り立つ。整数だけの式のほうが、ずっと計算しやすい。',
        [
          { lines: p, note: dec ? '小数があると、計算しにくい' : `分母がぜんぶ消える、いちばん小さい数が $${k}$` },
          { lines: this.now(), note: `どの項にも $${k}$ をかけた` },
        ],
        '右辺や、数だけの項にも、わすれずにかけよう。',
      ),
      quiz: whole
        ? choose(`両辺を $${k}$ 倍すると、どれ？`, `$${this.txt()}$`, [[`$${bad}$`, '右辺にも、同じ数をかけるよ']], undefined, sameQuad)
        : [],
    });
  }
  /** x² の項と数だけ、または （　）² と数だけか */
  private squareLike(): boolean {
    const all = [...this.L, ...this.R];
    return all.every((t) => (isT(t) ? monoDeg(t.m) !== 1 : isP(t) && monoDeg(t.m) === 0 && facts(t).length === 1 && facts(t)[0].n === 2));
  }
  private plainSquare(): boolean {
    return [...this.L, ...this.R].every((t) => isT(t) && monoDeg(t.m) !== 1) && this.abc[0].n !== 0;
  }
  /** 左辺に x が無くて、右辺にあるときは、左右を入れかえる */
  private swap(): void {
    const has = (s: readonly MItem[]): boolean => s.some((t) => isP(t) || (isT(t) && monoDeg(t.m) > 0));
    if (has(this.L) || !has(this.R)) return;
    const p = this.now();
    [this.L, this.R] = [this.R, this.L];
    this.put(this.now(), {
      label: '左右を入れかえる',
      goal: `${this.v} のある辺を、左にする`,
      desc: '等式は、左右を入れかえても成り立つ',
      ...this.pic(() => mapFig(1)),
      why: why('左右を入れかえてもいいの？', '$A=B$ ならば $B=A$。等しいものは、どちらから見ても等しい。', [{ lines: [p, this.now()] }], '入れかえるだけなら、符号は変わらない。'),
    });
  }
  /** かっこをはずす */
  private open(): void {
    const go = (left: boolean): void => {
      const its = left ? this.L : this.R;
      if (!its.some(isP)) return;
      const other = sideMxs(left ? this.R : this.L, this.v);
      const M = new Multi(this.b, its, { fold: left ? '左辺を展開する' : '右辺を展開する', goal: 'かっこをはずして、項だけの式にする', quiz: this.q, line: (m) => (left ? eq(m, other) : eq(other, m)) });
      const ts = M.run();
      if (left) this.L = ts;
      else this.R = ts;
    };
    go(true);
    go(false);
  }
  /** 右辺の項を、ぜんぶ左辺へ移す */
  private moveAll(): void {
    const R = (this.R as Term[]).filter((t) => t.c.n !== 0),
      L = (this.L as Term[]).filter((t) => t.c.n !== 0);
    if (!R.length) return;
    const p = this.now();
    const fl = (t: Term): Term => ({ ...t, c: qneg(t.c) });
    const bad = this.txt([...L, ...R], [term1(0)]),
      half = R.length > 1 ? this.txt([...L, fl(R[0]), ...R.slice(1)], [term1(0)]) : null;
    const noL = !L.length;
    this.L = [...L, ...R.map(fl)];
    this.R = [term1(0)];
    const t0 = R[0],
      f0 = termMx(fl(t0));
    this.put(this.now(), {
      label: '移項する',
      goal: '右辺を 0 にする',
      desc: `${R.map((t) => `$${termMx(t)}$`).join('、')} を左辺へ。＝ をこえると、符号が変わる`,
      over: R.map((t) => t.id),
      merge: {},
      ...this.pic(() => mapFig(1)),
      why: why(
        '右辺を 0 にするのは、なぜ？',
        '（　）（　）$=0$ の形なら「どちらかが 0」と言える。そのために、**両辺から同じものをひいて**、右辺を 0 にする。',
        [
          { lines: p, note: `右辺の $${termMx(t0)}$ を消したい` },
          { text: `両辺に $${f0}$ をたすと、右辺の $${termMx(t0)}$ が消えて、左辺に $${f0}$ が出てくる。これが**移項**。` },
          { lines: this.now() },
        ],
        '移した項の符号を、わすれずに変えよう。',
      ),
      quiz: noL
        ? []
        : choose('右辺を 0 にすると、どれ？', `$${this.txt()}$`, [[`$${bad}$`, '＝ をこえた項は、符号が変わるよ'], !!half && [`$${half}$`, 'うしろの項の符号も、変えよう']], undefined, sameQuad),
    });
  }
  /** 同類項をまとめて、次数の高い順にならべる */
  private gather(): void {
    const ts = (this.L as Term[]).filter((t) => t.c.n !== 0);
    const g = [2, 1, 0].flatMap((d) => ts.filter((t) => monoDeg(t.m) === d));
    const moved = g.some((t, i) => t !== ts[i]),
      dup = new Set(g.map((t) => monoDeg(t.m))).size < g.length;
    if (!moved && !dup) return;
    const s = sumLike(g);
    const rest = s.ts.filter((t) => t.c.n !== 0);
    const end = rest.length ? rest : [term1(0)];
    const R = this.R;
    const last = g[g.length - 1];
    const w1 = dup ? sumLike(g.map((t) => (t === last ? { ...t, c: qneg(t.c) } : t))).ts.filter((t) => t.c.n !== 0) : null;
    const xt = g.filter((t) => monoDeg(t.m) === 1);
    const w2 = xt.length > 1 ? sumLike(g.map((t) => (t === xt[1] ? { ...t, c: qneg(t.c) } : t))).ts.filter((t) => t.c.n !== 0) : null;
    this.b.group({
      label: dup ? '同類項をまとめる' : '次数の順にならべる',
      goal: `${this.v} の2乗の項・${this.v} の項・数の順に、すっきりさせる`,
      desc: `$${this.txt(end, R)}$ の形になった`,
      ...(this.q && dup ? { quiz: choose('まとめると、どれ？', `$${this.txt(end, R)}$`, [!!w1?.length && [`$${this.txt(w1, R)}$`, '数の項の計算を、たしかめよう'], !!w2?.length && [`$${this.txt(w2, R)}$`, `$${this.v}$ の項どうしの計算を、たしかめよう`]], undefined, sameQuad) } : {}),
    });
    const W = why(
      'どうして、この順にならべるの？',
      `$${this.v}^2$ の項、$${this.v}$ の項、数の順にすると、因数分解や解の公式で使う数が、すぐ読みとれる。`,
      [{ lines: [ctr(`${plainMx(ts)}=0`), ctr(`${plainMx(end)}=0`)], note: dup ? '同類項どうしは、係数をたして1つにできる' : 'たし算なので、順番をかえても同じ' }],
      '項を動かすときは、前の符号もいっしょに動かそう。',
    );
    if (moved) {
      this.L = g;
      this.b.step(this.now(), { label: 'ならべかえる', desc: '同じ種類の項を、となりにならべる', merge: {}, ...(dup ? {} : { why: W }), ...this.pic(() => mapFig(1)) });
    }
    if (dup) {
      this.L = end;
      this.b.step(this.now(), { label: '1つにまとめる', desc: `$${plainMx(g)}=${plainMx(end)}$`, merge: s.merge, why: W, ...this.pic(() => mapFig(1)) });
    }
  }
  /** 係数の公約数でわる・x² の係数を正にする */
  private shrink(): void {
    const ts = this.L as Term[];
    const M = ts.reduce((k, t) => lcm(k, t.c.d), 1);
    if (M > 1) throw new Error('分数が残っている');
    const g = ts.reduce((k, t) => gcd(k, Math.abs(t.c.n)), 0) * (ts[0].c.n < 0 ? -1 : 1);
    if (g === 1) return;
    const p = this.now(),
      bad = this.txt([{ ...ts[0], c: qdiv(ts[0].c, Q(g)) }, ...ts.slice(1)]);
    this.L = ts.map((t) => ({ ...t, c: qdiv(t.c, Q(g)) }));
    const neg = g === -1;
    this.put(this.now(), {
      label: neg ? '両辺に −1 をかける' : `両辺を ${nMx(g).replace('-', '−')} でわる`,
      goal: neg ? '2乗の項を正にする' : '係数を小さくして、計算しやすくする',
      desc: neg ? '全部の項の符号が変わる。右辺は $0×(-1)=0$ のまま' : `どの項も $${nMx(g)}$ でわりきれる。右辺は $0÷${pMx(g)}=0$ のまま`,
      badge: neg ? '×(−1)' : `÷${g < 0 ? `(−${-g})` : g}`,
      merge: {},
      ...this.pic(() => mapFig(1)),
      why: why(
        neg ? '符号を全部変えても、いいの？' : 'わっても、解は変わらないの？',
        neg ? '両辺に同じ数 $-1$ をかけている。右辺は 0 なので、0 のまま。' : `両辺を同じ数でわっても、等式は成り立つ。右辺は 0 なので、何でわっても 0 のまま。`,
        [{ lines: [p, this.now()], note: '数が小さく、2乗の項が正だと、次の計算がらくになる' }],
        neg ? '一部の項だけでなく、**全部の項**の符号を変えよう。' : `**文字**の $${this.v}$ でわるのは、だめ。$${this.v}$ は 0 かもしれないから。`,
      ),
      quiz: ts.length > 1 ? choose(neg ? '両辺に −1 をかけると？' : `両辺を $${nMx(g)}$ でわると、どれ？`, `$${this.txt()}$`, [[`$${bad}$`, neg ? 'うしろの項の符号も、変わるよ' : 'うしろの項も、同じ数でわろう']], undefined, sameQuad) : [],
    });
  }
  private ints(): [number, number, number] {
    const c = (d: number): number => (this.L as Term[]).filter((t) => monoDeg(t.m) === d).reduce((s, t) => s + t.c.n, 0);
    return [c(2), c(1), c(0)];
  }
  /** x² が消えた式。片づけたら true */
  private special(): boolean {
    const r = this.roots,
      v = this.v;
    if (r.kind === 'line') {
      this.put([], {
        label: '式の形を見る',
        goal: '何の方程式になったかを、たしかめる',
        desc: this.had ? `$${v}^2$ の項が消えて、**一次方程式**になった` : `$${v}^2$ の項が無い。これは**一次方程式**`,
        why: why(this.had ? `${v} の2乗が消えたら、どうするの？` : `${v} の2乗が無いときは、どうするの？`, `$${v}^2$ の項が無ければ、二次方程式ではない。中1で習った**一次方程式**として解けばよい。解は1つ。`, [{ lines: this.now() }], '見た目に2乗があっても、整理するまでは、二次方程式かどうか分からない。'),
      });
      const E = new LinEq(this.L as Term[], this.R as Term[], { v });
      E.solve(this.b, { fold: '一次方程式を解く', quiz: this.q });
      this.end();
      return true;
    }
    if (r.kind === 'all' || r.kind === 'never') {
      const all = r.kind === 'all';
      this.put([], {
        label: all ? 'いつでも成り立つ' : '成り立つことがない',
        goal: '残った式が、何を表しているかを考える',
        desc: all ? `$${v}$ が消えて $0=0$。$${v}$ がどんな数でも成り立つ` : `$${v}$ が消えて、正しくない式が残った。解はない`,
        ...this.pic(() => mapFig(3)),
        why: why('文字が、ぜんぶ消えてしまった？', all ? '左辺と右辺が、もともと同じ式だった。だから、どんな数を入れても等しい。' : '左辺と右辺の差が、いつも同じ数。だから、どんな数を入れても等しくならない。', [{ lines: this.now() }]),
        quiz: choose('この式から、何が分かる？', all ? `どんな $${v}$ でも成り立つ` : '解はない', [[`$${v}=0$ が解`, `$${v}$ に 1 や 2 を入れても、たしかめてみよう`], [all ? '解はない' : `どんな $${v}$ でも成り立つ`, '左辺と右辺が、等しいかどうかを見よう']]),
      });
      return true;
    }
    return false;
  }

  /* ---- 平方根の考え ---- */

  /** A·U²＝K の形から、最後まで。U が null なら x² */
  private bySquare(U0: Term[] | null): void {
    this.used = 'root';
    const v = this.v;
    let U = U0;
    let alpha = Q1,
      m = Q0;
    if (U) {
      alpha = U.find((t) => monoDeg(t.m) === 1)!.c;
      m = U.filter((t) => monoDeg(t.m) === 0).reduce((s, t) => qadd(s, t.c), Q0);
    }
    /* 2乗の項（s: true）と、数の項に分ける */
    type S = { id: string; c: Rat; s: boolean };
    const rd = (t: MItem): S => ({ id: t.id, c: (t as Term).c, s: isP(t) || monoDeg((t as Term).m) === 2 });
    let L = this.L.map(rd).filter((t) => t.c.n !== 0),
      R = this.R.map(rd).filter((t) => t.c.n !== 0);
    const u = (): string => (U ? plainMx(U) : v);
    const u2 = (): string => (U ? `(${u()})^2` : `${v}^2`);
    const show = (ts: readonly S[]): string => (ts.length ? ts.map((t) => (t.s ? `&z@${t.id}{${coefMx(t.c, u2())}}` : `&c@${t.id}{${nMx(t.c)}}`)).join('') : '0');
    const bare = (ts: readonly S[]): string => ts.map((t, i) => (t.s ? coefMx(t.c, u2(), !i) : i && t.c.n > 0 ? `+${nMx(t.c)}` : nMx(t.c))).join('') || '0';
    const tx = (l: readonly S[], r: readonly S[]): string => `${bare(l)}=${bare(r)}`;
    const row = (): Line => eq(show(L), show(R));
    const plan = this.pic(() => mapFig(2, ['o', '', ''], 'root'));

    /* (2−x)² は (x−2)² と同じ */
    if (U && alpha.n < 0) {
      const old = u2();
      U = [...U].reverse().map((t) => ({ ...t, c: qneg(t.c) }));
      if (monoDeg(U[0].m) === 0) U.reverse();
      alpha = qneg(alpha);
      m = qneg(m);
      this.put(row(), {
        label: 'かっこの中をそろえる',
        goal: `${v} が前に来る形にする`,
        desc: `$${old}=${u2()}$。ひく順番が逆でも、2乗すれば同じ`,
        ...plan,
        why: why('順番を逆にしても、いいの？', '符号だけがちがう数は、2乗すると同じになる。', [{ lines: [ctr('(2-5)^2=(-3)^2=9'), ctr('(5-2)^2=3^2=9')] }]),
      });
    }
    /* 数を右辺へ、2乗の項を左辺へ */
    const cl = L.filter((t) => !t.s),
      sr = R.filter((t) => t.s);
    if (cl.length || sr.length) {
      const p = row(),
        fl = (t: S): S => ({ ...t, c: qneg(t.c) });
      const nl = [...L.filter((t) => t.s), ...sr.map(fl)],
        nr = [...R.filter((t) => !t.s), ...cl.map(fl)];
      const bad = tx([...L.filter((t) => t.s), ...sr], [...R.filter((t) => !t.s), ...cl]);
      L = nl;
      R = nr;
      this.put(row(), {
        label: '移項する',
        goal: '左辺を2乗の項だけ、右辺を数だけにする',
        desc: `${[...cl.map((t) => `$${nMx(t.c)}$ を右辺へ`), ...sr.map((t) => `$${coefMx(t.c, u2())}$ を左辺へ`)].join('、')}。符号が変わる`,
        over: [...cl, ...sr].map((t) => t.id),
        merge: {},
        ...plan,
        why: why('なぜ、数を右辺に移すの？', '$"（　）"^2$＝数 の形にすれば、「2乗して、その数になる数」をさがすだけになる。', [{ lines: [p, row()], note: '両辺に同じ数をたしたり、ひいたりしたのと同じ' }], '移した項の符号は、かならず変わるよ。'),
        quiz: choose('移項すると、どれ？', `$${tx(L, R)}$`, [[`$${bad}$`, '＝ をこえた項は、符号が変わるよ']], undefined, sameQuad),
      });
    }
    if (L.length > 1 || R.length > 1) {
      const sum = (ts: S[]): S[] => (ts.length > 1 ? [{ id: `${this.pre}${ts[0].s ? 's' : 'k'}`, c: ts.reduce((a, t) => qadd(a, t.c), Q0), s: ts[0].s }] : ts);
      const l = sum(L),
        r = sum(R);
      const old = row(),
        did = [[L, l] as const, [R, r] as const].flatMap(([a, z]) => (a.length > 1 ? [`$${bare(a)}=${bare(z.filter((t) => t.c.n !== 0))}$`] : []));
      const merge = { ...(l[0] !== L[0] ? { [l[0].id]: L.map((t) => t.id) } : {}), ...(R.length > 1 ? { [r[0].id]: R.map((t) => t.id) } : {}) };
      L = l;
      R = r.filter((t) => t.c.n !== 0);
      if (!R.length) for (const k of Object.keys(merge)) if (!L.some((t) => t.id === k)) delete merge[k];
      this.put(row(), { label: '計算してまとめる', goal: '両辺を、それぞれ計算する', desc: did.join('、'), merge, ...plan, why: why('ここは、何をしているの？', '左辺の中、右辺の中だけの、**ふつうの計算**。', [{ lines: [old, row()], note: '移項した数を、1つの数にまとめる' }]) });
    }
    /* 係数でわる */
    const A = L[0].c;
    let K = R[0]?.c ?? Q0;
    if (!qeq(A, Q1)) {
      const p = row(),
        at = nMx(A),
        k0 = K;
      K = qdiv(K, A);
      L = [{ ...L[0], c: Q1 }];
      R = K.n ? [{ ...R[0], c: K }] : [];
      const inv = Math.abs(A.n) === 1 && A.d !== 1;
      this.put(row(), {
        label: inv ? '逆数をかける' : `両辺を ${at.includes('[') ? '係数' : at.replace('-', '−')} でわる`,
        goal: '2乗の前の係数を 1 にする',
        desc: K.n ? `$${nMx(k0)}÷${pMx(A)}=${nMx(K)}$` : `$0$ を何でわっても $0$`,
        ...(at.includes('[') ? {} : { badge: `÷${A.n < 0 ? `(−${-A.n})` : A.n}` }),
        merge: {},
        ...plan,
        why: why('なぜ、先に係数でわるの？', `$${coefMx(A, u2())}$ は、$${u2()}$ に $${at}$ をかけたもの。$${at}$ まで2乗されているわけではない。`, [{ lines: [p, row()] }], `$${at}$ をのこしたまま √ をつけると、まちがえやすい。`),
        quiz: choose(`$${u2()}$ は、いくつ？`, `$${nMx(K)}$`, [
          !!k0.n && [`$${nMx(qadd(k0, qneg(A)))}$`, `$${at}$ は、かけてあるよ。ひくのではなく、わろう`],
          !!k0.n && [`$${nMx(qmul(k0, A))}$`, 'かけるのではなく、わるよ'],
          !!k0.n && [`$${nMx(qdiv(A, k0))}$`, `わられる数は、右辺の $${nMx(k0)}$ だよ`],
        ]),
      });
    }
    const sq = (s: boolean): { fig?: Scene } => this.pic(() => squaresFig(K, u(), s));
    /* 解なし */
    if (K.n < 0) {
      const bad = rootOf(qneg(K));
      this.put([], {
        label: '解はない',
        goal: `2乗して ${plain(nMx(K))} になる数があるかを考える`,
        desc: `2乗して $${nMx(K)}$ になる数はない。だから、**解はない**`,
        ...sq(true),
        why: whyNone(K, u()),
        quiz: choose(`2乗して $${nMx(K)}$ になる数は？`, 'ない', [
          [`$±${oneMx(Q0, bad.c, bad.n, 1)}$`, `2乗すると、$${nMx(qneg(K))}$ になるよ。負にはならない`],
          [`$-${oneMx(Q0, bad.c, bad.n, 1)}$`, '負の数も、2乗すると正の数になるよ'],
        ]),
      });
      return;
    }
    if (K.n === 0) {
      this.put(eq(u(), '0'), { label: '2乗して 0 になる数', goal: '2乗をはずす', desc: '2乗して 0 になるのは、0 だけ', ...sq(true), why: whyOne(this.roots, v), quiz: choose(`$${u2()}=0$ だから？`, `$${u()}=0$`, [[`$${u()}=±1$`, '1 を2乗すると、1 だよ'], ['解はない', '0 を2乗すると、0 になるよ']]) });
      this.last(u(), alpha, m, [Q0]);
      return;
    }
    /* 2乗をはずす */
    const r = rootOf(K),
      kx = nMx(K);
    const root1 = r.n === 1 ? nMx(r.c) : `√{${kx}}`;
    this.b.group({
      label: '2乗をはずす',
      goal: `2乗して ${plain(kx)} になる数を、2つとも見つける`,
      desc: `2乗して $${kx}$ になる数は、$${root1}$ と $-${root1}$ の2つ`,
      ...(this.q
        ? {
            quiz: choose('2乗をはずすと、どれ？', `$${u()}=±${root1}$`, [
              [`$${u()}=${root1}$`, `$-${root1}$ も、2乗すると $${kx}$ になるよ`],
              r.n === 1 ? [`$${u()}=±${nMx(qdiv(K, Q(2)))}$`, '2乗は、2倍ではなく「2回かける」ことだよ'] : [`$${u()}=±${kx}$`, `$${kx}$ を2乗すると、もっと大きくなるよ`],
              r.n === 1 && [`$${u()}=±√{${nMx(r.c)}}$`, `$√{${kx}}$ は、√をはずせるよ`],
            ]),
          }
        : {}),
    });
    this.b.step(eq(u(), `±√{${kx}}`), { label: '± をつける', desc: `$${u()}$ は、$${kx}$ の平方根。正と負の2つある`, why: whyPM(K, u()), ...sq(true) });
    if (r.n === 1) this.b.step(eq(u(), `±${nMx(r.c)}`), { label: '√をはずす', desc: `$${bMx(r.c)}^2=${kx}$ だから、$√{${kx}}=${nMx(r.c)}$` });
    else if (surd(K) !== `√{${kx}}`) foldRoot(this.b, `√{${kx}}`, { line: (x) => eq(u(), `±${x}`), quiz: this.q });

    if (!U) return this.end(true);
    if (r.n === 1) return this.last(u(), alpha, m, [r.c, qneg(r.c)]);
    /* 移項して、x= の形に */
    const mid = `${this.pre}m`,
      ca = coefMx(alpha, v),
      rt = surd(K);
    if (m.n) {
      const M = nMx(qneg(m));
      this.put(eq(ca, `@${mid}{${M}}±${rt}`), {
        label: '移項する',
        goal: `左辺を ${plain(ca)} だけにする`,
        desc: `$${nMx(m)}$ を右辺へ。符号が変わる。± はそのまま`,
        why: why('移すのは、± の前？ うしろ？', `$${M}$ を**前に**書くと、「$${M}$ から左右に $${rt}$ ずつ」と読める。`, [{ lines: [ctr(`${ca}=${M}+${rt}`), ctr(`${ca}=${M}-${rt}`)], note: '± は、この2つをまとめて書いたもの' }], '√の中の数と、外の数は、たしたりひいたりできない。'),
        quiz: choose('移項すると、どれ？', `$${ca}=${M}±${rt}$`, [
          [`$${ca}=${nMx(m)}±${rt}$`, '＝ をこえた数は、符号が変わるよ'],
          [`$${ca}=±${rt.startsWith('[') ? rt : `${nMx(absQ(m)) === '1' ? '' : nMx(absQ(m))}${rt}`}$`, 'たし算・ひき算の数を、√の前にくっつけることはできないよ'],
        ]),
      });
    }
    const P = qdiv(qneg(m), alpha),
      C = qdiv(r.c, alpha);
    const plainForm = `${m.n ? nMx(qneg(m)) : ''}±${rt}`;
    if (!qeq(alpha, Q1) || strip(plainForm) !== strip(pmMx(P, C, r.n))) {
      this.put(eq(v, pmMx(P, C, r.n)), {
        label: qeq(alpha, Q1) ? '1つの分数にまとめる' : `両辺を ${plain(nMx(alpha))} でわる`,
        goal: `${v}＝ の形にする`,
        desc: qeq(alpha, Q1) ? '分母が同じなので、1つの分数に書ける' : `分子の**どの項も** $${nMx(alpha)}$ でわる`,
        why: why('分数の線は、どこまで？', '前の数にも、√のついた数にも、同じようにわり算をする。', [{ lines: eq(v, pmMx(P, C, r.n)) }], '√の項だけをわらないように。'),
      });
    }
    this.end(true);
  }
  /** U＝s1, s2（有理数）から、x の値へ */
  private last(u: string, alpha: Rat, m: Rat, ss: Rat[]): void {
    const v = this.v;
    if (u === v) return this.end();
    const f = (s: Rat): Rat => qdiv(qadd(s, qneg(m)), alpha);
    const xs = ss.map(f);
    const two = ss.length > 1;
    const say = ss.map((s, i) => `$${v}=${qeq(alpha, Q1) ? `${nMx(s)}${m.n > 0 ? '-' : '+'}${nMx(absQ(m))}` : `(${nMx(s)}${m.n > 0 ? '-' : '+'}${nMx(absQ(m))})÷${pMx(alpha)}`}=${nMx(xs[i])}$`).join('、');
    this.b.group({
      label: two ? '2つの式に分けて解く' : `${v} を求める`,
      goal: two ? '＋ のときと − のときを、べつべつに計算する' : 'かっこの中が 0 になる数を求める',
      desc: say,
      ...(this.q
        ? {
            quiz: chooseSet(two ? '2つの解は、どれ？' : '解は、どれ？', `$${v}=${xs.map((x) => nMx(x)).join('$、$' + v + '=')}$`, [
              two && [`$${v}=${ss.map((s) => nMx(qdiv(qadd(s, m), alpha))).join('$、$' + v + '=')}$`, `$${nMx(m)}$ を移項したら、符号が変わるよ`],
              two && [`$${v}=${nMx(xs[0])}$ だけ`, '− のほうの式も、解いてみよう'],
              !two && [`$${v}=${nMx(qneg(xs[0]))}$`, 'かっこの中に入れて、0 になるかをたしかめよう'],
            ]),
          }
        : {}),
    });
    if (two) this.b.step(ss.map((s) => eq(u, nMx(s))), { label: '2つに分ける', desc: `± は、「＋ のとき」と「− のとき」を1つに書いたもの`, why: why('± は、いつ分けるの？', '√が無いときは、＋ と − をそれぞれ計算すると、2つのはっきりした数になる。', [{ lines: ss.map((s) => eq(u, nMx(s))), note: 'どちらも、ふつうの一次方程式' }], `$${v}=${nMx(qneg(m))}±${nMx(ss[0])}$ のまま、答えにしないようにしよう。`) });
    this.b.step(xs.map((x) => eq(v, nMx(x))), { label: `${v} を求める`, desc: say, ...this.pic(() => solFig(this.roots, { v, arrows: two })), ...(two ? {} : { why: whyOne(this.roots, v) }) });
  }
  /** 答えの形が出たあとの、しめくくりの図。split なら、± を2つに分けて見せる */
  private end(split: boolean = false): void {
    if (!this.f) return;
    const r = this.roots,
      v = this.v;
    if (r.kind === 'two' && split) {
      const ir = r.n !== 1;
      this.put([eq(v, r.xs[1]), eq(v, r.xs[0])], {
        label: '2つの解をたしかめる',
        goal: '± が表す2つの数を、数直線で見る',
        desc: ir ? `およその値は、$${approx(r.nums[1])}$ と $${approx(r.nums[0])}$` : `± は、この2つの解をまとめた書き方`,
        ...this.pic(() => solFig(r, { v, arrows: true })),
        why: why('2つの解は、どんな場所にあるの？', `まん中の $${r.p.n ? nMx(r.p) : '0'}$ から、左右に**同じだけ**はなれている。`, [{ fig: solFig(r, { v, arrows: true }), note: '＋ のほうが右の点、− のほうが左の点' }], ir ? '答えは、± を使って1つにまとめて書いてよい。' : undefined),
      });
      return;
    }
    if (!r.nums.length) return;
    this.put([], { label: '解を数直線で見る', goal: '求めた解の場所を、数直線でたしかめる', desc: `解は ${answerMx(r, v)}`, ...this.pic(() => solFig(r, { v })) });
  }

  /* ---- 因数分解 ---- */

  private byFactor(a: number, b2: number, c: number): void {
    this.used = 'factor';
    const v = this.v,
      ts = this.L as Term[];
    const D = b2 * b2 - 4 * a * c;
    if (a === 1 && b2 !== 0 && c !== 0 && D > 0) {
      /* 和と積。2つの数をさがす → かけ算の形 */
      const pr = pairsOf(b2, c).rows[pairsOf(b2, c).pick];
      const X = term1(1, { [v]: 1 });
      if (!this.folded) pairSteps(this.b, b2, c, { quiz: this.q, ...(this.f ? { fig: (st) => abFig({ b: b2, c, X }, { ...st, noFoot: true }) } : {}) });
      const f = (p: number): string => sideMx(Q(p), v);
      const ok = `(${f(pr[0])})(${f(pr[1])})=0`;
      this.put(eq(`(${f(pr[0])})(${f(pr[1])})`, '0'), {
        label: '左辺を因数分解する',
        goal: '左辺を、かけ算の形にする',
        desc: this.folded ? `かけて $${nMx(c)}$、たして $${nMx(b2)}$ になる2つの数は、$${nMx(pr[0])}$ と $${nMx(pr[1])}$` : `見つけた $${nMx(pr[0])}$ と $${nMx(pr[1])}$ を、$(${v}+□)(${v}+○)$ に入れる`,
        ...(this.folded ? {} : { fresh: true }),
        ...this.pic(() => zeroFig([pr[0], pr[1]].map((p) => ({ f: f(p), x: Q(-p) })), 0, v)),
        why: why('合っているかを、たしかめるには？', '展開して、もとの左辺にもどるかを見る。', [{ lines: [ctr(`(${f(pr[0])})(${f(pr[1])})`), ctr(`=${plainMx(ts)}`)], note: `まん中は $${nMx(pr[0])}+${pMx(pr[1])}=${nMx(b2)}$、おわりは $${pMx(pr[0])}×${pMx(pr[1])}=${nMx(c)}$` }], '「たして」と「かけて」を、逆にしないように。'),
        quiz: choose('因数分解すると、どれ？', `$${ok}$`, [
          [`$(${f(-pr[0])})(${f(-pr[1])})=0$`, '見つけた数の符号を、そのまま入れるよ'],
          [`$(${f(pr[0])})(${f(-pr[1])})=0$`, '展開して、もとの式にもどるかな？'],
        ], undefined, sameQuad),
      });
      return this.zero(pr.map((p) => ({ f: f(p), al: Q1, m: Q(p) })));
    }
    const F = new Factor(this.b, ts, { fold: '左辺を因数分解する', goal: '左辺を、かけ算の形にする', quiz: this.q, line: (x) => eq(x, '0') });
    const fac = F.run();
    const list: { f: string; al: Rat; m: Rat }[] = [];
    if (monoDeg(fac.m)) list.push({ f: v, al: Q1, m: Q0 });
    for (const x of fac.fs) list.push(this.lin(x.ts));
    this.zero(list);
  }
  private lin(ts: readonly Term[]): { f: string; al: Rat; m: Rat } {
    return { f: plainMx(ts), al: ts.find((t) => monoDeg(t.m) === 1)!.c, m: ts.filter((t) => monoDeg(t.m) === 0).reduce((s, t) => qadd(s, t.c), Q0) };
  }
  /** はじめから 積＝0 の形 */
  private byZeroProduct(): void {
    const p = this.L[0] as Prod;
    const list = facts(p).map((f) => this.lin(f.ts));
    if (monoDeg(p.m)) list.unshift({ f: this.v, al: Q1, m: Q0 });
    if (!qeq(p.c, Q1)) {
      const old = this.now();
      this.L = [{ ...p, c: Q1 }];
      this.put(this.now(), {
        label: '前の数を、とる',
        goal: 'かけ算の、文字のある部分だけにする',
        desc: `両辺を $${nMx(p.c)}$ でわる。右辺は 0 のまま`,
        ...this.pic(() => zeroFig(list.map((l) => ({ f: l.f, x: qdiv(qneg(l.m), l.al) })), 0, this.v)),
        why: why('前の数は、とってもいいの？', `$${nMx(p.c)}$ は 0 ではないので、両辺をわることができる。0 を何でわっても 0。`, [{ lines: [old, this.now()] }], `文字の $${this.v}$ は 0 かもしれないので、とってはいけないよ。`),
      });
    }
    this.zero(list);
  }
  /** （A）（B）＝0 → A＝0 または B＝0 → 解 */
  private zero(list: readonly { f: string; al: Rat; m: Rat }[]): void {
    const v = this.v,
      xs = list.map((l) => qdiv(qneg(l.m), l.al)),
      two = list.length > 1;
    const fs: ZeroPart[] = list.map((l, i) => ({ f: l.f, x: xs[i] }));
    const or = (a: string[]): string => a.join('"　または　"');
    const vals = two ? xs.map((x) => list.map((l) => pMx(qadd(qmul(l.al, x), l.m)))) : [['0', '0']];
    const okA = `$${or(list.map((l) => `${l.f}=0`))}$`,
      okX = xs.map((x) => `$${v}=${nMx(x)}$`).join('、');
    const w0 = list.map((l) => (l.f === v ? null : l)).filter(Boolean);
    this.b.group({
      label: two ? 'どちらかが 0' : 'かっこの中が 0',
      goal: two ? 'かけて 0 になるのは、どんなときかを考える' : '2乗して 0 になるのは、どんなときかを考える',
      desc: `${okA} だから、${okX}`,
      ...(this.q
        ? {
            quiz: [
              ...(two ? choose('かけて 0 になっている。どんなとき？', okA, [[`$${list[0].f}=0$ のときだけ`, 'もう1つのほうが 0 のときも、積は 0 になるよ'], [`$${list[0].f}=1$ または $${list[1].f}=1$`, '1 をかけても、0 にはならないよ']]) : []),
              ...chooseSet(two ? '解は、どれ？' : 'この方程式の解は？', okX, [
                xs.some((x) => x.n !== 0) && [xs.map((x) => `$${v}=${nMx(qneg(x))}$`).join('、'), `かっこの中に入れて、0 になるかをたしかめよう`],
                two && w0.length < list.length && [`$${v}=${nMx(xs[1])}$ だけ`, `$${v}=0$ のときも、積は 0 になるよ`],
                two && [`$${v}=${nMx(xs[0])}$ だけ`, '0 になるところは、もう1つあるよ'],
                !two && [`$${v}=${nMx(xs[0])}$ と $${v}=${nMx(qneg(xs[0]))}$`, '同じかっこを2回かけているよ。0 になるのは1か所だけ'],
              ]),
            ],
          }
        : {}),
    });
    const flat = (a: string[]): Line[] => (a.length > 1 && lineMinWidth(ctr(or(a))) > 21 ? a.map((s) => ctr(s)) : [ctr(or(a))]);
    this.b.step(flat(list.map((l) => `${l.f}=0`)), { label: two ? 'どちらかが 0' : 'かっこの中が 0', desc: two ? 'かけて 0 なら、少なくとも片方は 0' : '2乗して 0 になるのは、0 だけ', why: whyAB0(fs, v), ...this.pic(() => zeroFig(fs, 1, v)) });
    if (list.some((l) => !qeq(l.al, Q1))) this.b.step(flat(list.map((l) => (l.m.n === 0 ? `${coefMx(l.al, v)}=0` : `${coefMx(l.al, v)}=${nMx(qneg(l.m))}`))), { label: '移項する', desc: '数の項を右辺へ。符号が変わる' });
    this.b.step(flat(xs.map((x) => `${v}=${nMx(x)}`)), { label: `${v} を求める`, desc: two ? `解は2つ。${okX}` : `解は1つ。${okX}`, ...this.pic(() => zeroFig(fs, 2, v, two ? vals : undefined)), ...(two ? {} : { why: whyOne(this.roots, v) }) });
    this.end();
  }

  /* ---- 平方の形にする ---- */

  private bySquareUp(a: number, b2: number, c: number): void {
    const v = this.v;
    let ts = this.L as Term[];
    if (a !== 1) {
      const p = this.now();
      ts = ts.map((t) => ({ ...t, c: qdiv(t.c, Q(a)) }));
      this.L = ts;
      this.put(this.now(), { label: `両辺を ${a} でわる`, goal: '2乗の項の係数を 1 にする', desc: `どの項も $${a}$ でわる`, badge: `÷${a}`, merge: {}, why: why('なぜ、係数を 1 にするの？', `$(${v}+m)^2$ を展開すると、はじめの項は $${v}^2$。だから、係数を 1 にそろえておく。`, [{ lines: [p, this.now()] }], '右辺の 0 は、何でわっても 0 のまま。') });
    }
    const B = Q(b2, a),
      C = Q(c, a),
      h = qdiv(B, Q(2)),
      h2 = qmul(h, h);
    const T = ts.filter((t) => monoDeg(t.m) > 0),
      n = ts.find((t) => monoDeg(t.m) === 0);
    const up = (st: 0 | 1 | 2): { fig?: Scene; tween?: (t: number) => Scene; ms?: number } => (this.f ? squareUpFig(B, st, v) : {});
    if (n) {
      const nn = { ...n, c: qneg(n.c) };
      this.L = T;
      this.R = [nn];
      this.put(this.now(), {
        label: '数の項を右辺へ移す',
        goal: '左辺を、文字のある項だけにする',
        desc: `$${nMx(n.c)}$ を右辺へ。符号が変わる`,
        over: [n.id],
        merge: {},
        fig: up(0).fig,
        why: why('なぜ、数の項をどかすの？', `左辺を、ちょうど$"（　）"^2$ になる形に**作りなおす**ため。いまの数では、ぴったりの正方形にならない。`, [{ lines: this.now(), note: 'ここに、ぴったりの数をたしていく' }]),
        quiz: choose('移項すると、どれ？', `$${this.txt()}$`, [[`$${this.txt(T, [n])}$`, '＝ をこえた項は、符号が変わるよ']], undefined, sameQuad),
      });
    }
    const id = `${this.pre}h`,
      r0 = this.R.filter((t) => (t as Term).c.n !== 0);
    const K = qadd(h2, qneg(C)),
      hs = nMx(h2);
    this.b.group({
      label: '半分の2乗をたす',
      goal: '左辺が、ちょうど正方形になるようにする',
      desc: `$${v}$ の係数 $${nMx(B)}$ の半分は $${nMx(h)}$。その2乗の $${hs}$ を、両辺にたす`,
      ...(this.q
        ? {
            quiz: choose(`$${plainMx(T)}+□$ を$"（　）"^2$ にする □ は？`, `$${hs}$`, [
              [`$${nMx(qmul(B, B))}$`, `$${nMx(B)}$ を、先に半分にするよ`],
              [`$${nMx(absQ(h))}$`, '半分にしたあと、2乗するよ'],
              [`$${nMx(absQ(B))}$`, `$(${sideMx(h, v)})^2$ を展開すると、おわりの数は何になる？`],
            ]),
          }
        : {}),
    });
    if (this.f && h.n) this.b.step([], { label: '半分ずつに分ける', desc: h.n > 0 ? `$${coefMx(B, v)}$ の長方形を半分ずつ、2つの辺につける。角が足りない` : `$${coefMx(absQ(B), v)}$ の長方形を半分ずつ、右と下からひく。角は**2回**ひくことになる`, ...up(1) });
    this.b.step(eq(`${sideMxs(T, v)}&b@${id}l{${hs}}`, `${r0.length ? sideMxs(r0, v) : '0'}&b@${id}r{${hs}}`), { label: '両辺にたす', desc: `${h.n < 0 ? '2回ひいた' : '足りない'}角の面積 $${bMx(absQ(h))}^2=${hs}$ を、**両辺に**たす`, merge: {}, ...up(2), why: whySquareUp(B, v) });
    this.b.step(eq(`(${sideMx(h, v)})^2`, nMx(K)), { label: '平方の形にする', desc: `左辺は $(${sideMx(h, v)})^2$、右辺は $${nMx(qneg(C))}+${hs}=${nMx(K)}$` });
    this.L = [{ k: 'p', id: `${id}p`, c: Q1, m: {}, fs: [sideTs(h, v), sideTs(h, v)], pw: [2] }];
    this.R = [term1(K)];
    this.bySquare((this.L[0] as Prod).fs[0]);
    this.used = 'square';
  }

  /* ---- 解の公式 ---- */

  private byFormula(a: number, b2: number, c: number): void {
    this.used = 'formula';
    const v = this.v,
      D = b2 * b2 - 4 * a * c,
      i = this.pre;
    const A = nMx(a),
      B = nMx(b2),
      C = nMx(c);
    this.put(ctr(`#a{a}=@${i}a{#a{${A}}}、　#c{b}=@${i}b{#c{${B}}}、　#b{c}=@${i}c{#b{${C}}}`), {
      label: 'a・b・c を読みとる',
      goal: '公式に入れる3つの数を、符号ごと読みとる',
      desc: `$${v}^2$ の係数が $#a{a}$、$${v}$ の係数が $#c{b}$、数の項が $#b{c}$`,
      ...this.pic(() => abcFig(a, b2, c, 1, v)),
      why: why('a・b・c は、どこの数？', `$ax^2+bx+c=0$ の形とならべて、**同じ場所の数**を読む。`.replace(/x/g, v), [{ lines: [eq(`#a{a}${v}^2+#c{b}${v}+#b{c}`, '0'), eq(`${plainMx(this.L as Term[])}`, '0')], note: '− がついていたら、負の数として読む。項が無いときは 0' }], `$${v}^2$ の前に数が無いときは、$a=1$。0 ではないよ。`),
      quiz: choose('$a$、$b$、$c$ は、どれ？', `$a=${A}$、$b=${B}$、$c=${C}$`, [
        b2 !== 0 && [`$a=${A}$、$b=${nMx(-b2)}$、$c=${C}$`, `$${v}$ の項の符号も、いっしょに読もう`],
        c !== 0 && [`$a=${A}$、$b=${B}$、$c=${nMx(-c)}$`, '数の項の符号も、いっしょに読もう'],
        b2 !== c && [`$a=${A}$、$b=${C}$、$c=${B}$`, `$b$ は、$${v}$ の係数だよ`],
        a === 1 && [`$a=0$、$b=${B}$、$c=${C}$`, `$${v}^2$ は $1${v}^2$ のことだよ`],
      ]),
    });
    const fill = (p: string, bb: string, cc: string, aa: string): string => `[-${p}±√{${bb}^2-4×${aa}×${cc}}/2×${aa}]`;
    const pb = b2 < 0 ? `(${B})` : B,
      pc = c < 0 ? `(${C})` : C;
    const ok = `$${v}=${fill(pb, pb, pc, A)}$`;
    this.b.group({
      label: '公式に数を入れる',
      goal: '公式の文字を、読みとった数にかえる',
      desc: `$a=${A}$、$b=${B}$、$c=${C}$ を入れる。負の数は、かっこをつける`,
      ...(this.q
        ? {
            quiz: choose('公式に入れると、どれ？', ok, [
              b2 < 0 ? [`$${v}=${fill(nMx(-b2), pb, pc, A)}$`, 'はじめは $-b$。$b$ が負の数のときは、かっこをつけて入れよう'] : b2 > 0 && [`$${v}=[${B}±√{${B}^2-4×${A}×${pc}}/2×${A}]$`, 'はじめは $b$ ではなく、$-b$ だよ'],
              c < 0 ? [`$${v}=${fill(pb, pb, nMx(-c), A)}$`, `$c$ は $${C}$。符号もいっしょに入れよう`] : [`$${v}=[-${pb}±√{${pb}^2+4×${A}×${pc}}/2×${A}]$`, '√の中は、$b^2-4ac$ だよ'],
              a !== 1 ? [`$${v}=[-${pb}±√{${pb}^2-4×${A}×${pc}}/2]$`, `分母は $2a$。$a=${A}$ をかけるのを、わすれずに`] : [`$${v}=-${pb}±[√{${pb}^2-4×${A}×${pc}}/2×${A}]$`, '分数の線は、$-b$ の下までのびているよ'],
            ]),
          }
        : {}),
    });
    this.b.step(eq(v, `[-@${i}1{#c{b}}±√{#c{@${i}2{b}^2}-4@${i}3{#a{a}}@${i}4{#b{c}}}/2@${i}5{#a{a}}]`), { label: '解の公式', desc: '$a$、$b$、$c$ が決まれば、解が決まる', fresh: true, why: whyFormula() });
    this.b.step(eq(v, `[-@${i}1{#c{${pb}}}±√{#c{@${i}2{${pb}}^2}-4×@${i}3{#a{${A}}}×@${i}4{#b{${pc}}}}/2×@${i}5{#a{${A}}}]`), { label: '数を入れる', desc: '文字のあった場所に、数がそのまま入る', merge: {}, ...this.pic(() => abcFig(a, b2, c, 1, v, { hot: 'abc' })) });
    const p = -b2,
      d = 2 * a,
      ac = 4 * a * c;
    const top = (r: string): string => `[${p ? nMx(p) : ''}±${r}/${d}]`;
    this.b.group({
      label: '√の中を計算する',
      goal: '−b、√の中、2a を、それぞれ計算する',
      desc: `√の中は、$${nMx(b2 * b2)}${ac < 0 ? '+' : '-'}${Math.abs(ac)}=${nMx(D)}$`,
      ...(this.q
        ? {
            quiz: choose('√の中は、いくつ？', `$${nMx(D)}$`, [
              c !== 0 && [`$${nMx(b2 * b2 + ac)}$`, c < 0 ? '$-4ac$ の $c$ が負。ひくのではなく、たすことになるよ' : `$${nMx(b2 * b2)}$ から、$${ac}$ をひくよ`],
              b2 < 0 && [`$${nMx(-b2 * b2 - ac)}$`, `$${pb}^2$ は、正の数になるよ`],
              b2 !== 0 && Math.abs(b2) !== 2 && [`$${nMx(2 * Math.abs(b2) - ac)}$`, `$${pb}^2$ は、2倍ではなく2乗だよ`],
              [`$${nMx(b2 * b2 - a * c)}$`, '$4ac$ の 4 を、わすれていないかな？'],
            ]),
          }
        : {}),
    });
    /* √の中の箱は、式の √の中と同じ所まで計算して見せる */
    const inR = `${nMx(b2 * b2)}${ac === 0 ? '-0' : ac < 0 ? `+${-ac}` : `-${ac}`}`;
    const pic = (hot: string, root?: string): { fig?: Scene } => this.pic(() => abcFig(a, b2, c, 2, v, { hot, ...(root ? { root } : {}) }));
    this.b.step(eq(v, top(`√{${inR}}`)), {
      label: '部品ごとに計算する',
      desc: `$-b=${nMx(p)}$、$b^2=${b2 * b2}$、$4ac=${nMx(ac)}$、$2a=${d}$`,
      ...pic('pq', inR),
      why: why('符号で、気をつける所は？', c < 0 ? '$c$ が負だと、$-4ac$ は **＋** に変わる。' : `$-4ac$ は、$${ac}$ を**ひく**。$b^2$ は、$b$ が負でも正になる。`, [{ lines: [ctr(`${pb}^2-4×${A}×${pc}`), ctr(`=${b2 * b2}${ac < 0 ? '+' : '-'}${Math.abs(ac)}`)] }, ...(b2 && b2 % 2 === 0 ? [{ text: `$b=${B}$ は偶数。このあと √の中に $2^2$ が出てきて、**約分できる**形になる。` }] : [])], '√の中を先に1つの数にしてから、√を考えよう。'),
    });
    this.b.step(eq(v, top(`√{${nMx(D)}}`)), { label: '√の中を1つの数に', desc: `√の中は $${nMx(D)}$`, ...pic('d') });
    if (D < 0) {
      this.put([], {
        label: '解はない',
        goal: '√の中が負の数になった意味を考える',
        desc: `2乗して $${nMx(D)}$ になる数はない。だから、**解はない**`,
        ...this.pic(() => squaresFig(Q(D), '□', true)),
        why: whyNone(Q(D), '□'),
        quiz: choose('√の中が、負の数になった。解は？', '解はない', [[`$${v}=${top(`√{${-D}}`)}$`, '√の中の − を、かってにとることはできないよ'], [`$${v}=${nMx(Q(p, d))}$`, '√の部分を 0 にすることはできないよ']]),
      });
      return;
    }
    if (D === 0) {
      this.put(eq(v, nMx(Q(p, d))), { label: '解は1つ', goal: '± の部分が、どうなるかを考える', desc: `$√{0}=0$。0 をたしてもひいても同じなので、解は1つ`, ...this.pic(() => solFig(this.roots, { v })), why: whyOne(this.roots, v), quiz: choose('√の中が 0。解は？', `$${v}=${nMx(Q(p, d))}$`, [['解はない', '√0 は 0。負の数ではないので、解はあるよ'], p !== 0 && [`$${v}=±${nMx(absQ(Q(p, d)))}$`, `± のあとが 0 だよ。前の $${nMx(p)}$ の符号は変わらない`]]) });
      return;
    }
    const { k, m } = simpRoot(D);
    if (m === 1) {
      this.b.group({
        label: '√をはずす',
        goal: '√の中が2乗の数なので、√をなくす',
        desc: `$${k}^2=${D}$ だから、$√{${D}}=${k}$`,
        ...(this.q ? { quiz: choose(`$√{${D}}$ は、いくつ？`, `$${k}$`, [[`$±${k}$`, '± は、もう前についているよ。√ は正のほうだけ'], D % 2 === 0 ? [`$${D / 2}$`, '半分にするのではないよ。2乗してその数になる数をさがそう'] : [`$${k + 1}$`, `$${k + 1}×${k + 1}$ を計算してみよう`]]) } : {}),
      });
      this.b.step(eq(v, top(String(k))), { label: '√をはずす', desc: `$√{${D}}=${k}$`, ...pic('d', `√{${D}}=${k}`), why: why('√が消えたら、どうするの？', '± の計算が、**ふつうの数の計算**になる。＋ のときと − のときに分けて、最後まで計算する。', [{ lines: [ctr(`[${p ? nMx(p) : ''}+${k}/${d}]`), ctr(`[${p ? nMx(p) : ''}-${k}/${d}]`)] }], '± のまま、答えにしないようにしよう。') });
      const xs = [Q(p + k, d), Q(p - k, d)];
      const lead = p ? nMx(p) : '';
      this.b.group({
        label: '2つの解に分ける',
        goal: '＋ のときと − のときを、べつべつに計算する',
        desc: xs.map((x) => `$${v}=${nMx(x)}$`).join('、'),
        ...(this.q ? { quiz: chooseSet('2つの解は、どれ？', xs.map((x) => `$${v}=${nMx(x)}$`).join('、'), [p !== 0 && [xs.map((x) => `$${v}=${nMx(qneg(x))}$`).join('、'), `分子は $${nMx(p)}+${k}$ と $${nMx(p)}-${k}$。符号に気をつけよう`], [`$${v}=${nMx(xs[0])}$ だけ`, '− のほうも、計算しよう'], d !== 1 && [[p + k, p - k].map((x) => `$${v}=${nMx(x)}$`).join('、'), `分母の $${d}$ で、わるのをわすれているよ`]]) } : {}),
      });
      this.b.step([eq(v, `[${lead}${p ? '+' : ''}${k}/${d}]`), eq(v, `[${lead}-${k}/${d}]`)], { label: '＋ と − に分ける', desc: '± は、2つの式を1つに書いたもの', ...pic('pq', `√{${D}}=${k}`) });
      this.b.step(xs.map((x) => eq(v, nMx(x))), { label: '計算して約分する', desc: `$[${nMx(p + k)}/${d}]=${nMx(xs[0])}$、$[${nMx(p - k)}/${d}]=${nMx(xs[1])}$`, ...this.pic(() => solFig(this.roots, { v, arrows: true })), why: why('どうして、まん中から同じだけ？', `$${nMx(Q(p, d))}$ を中心に、$${nMx(Q(k, d))}$ だけたした数と、ひいた数だから。`, [{ fig: solFig(this.roots, { v, arrows: true }) }]) });
      return;
    }
    this.pm(p, D, d, pic);
    this.end(true);
  }
  /** (p±√n)/d を整える */
  private pm(p: number, n: number, d: number, pic: (hot: string, root?: string) => { fig?: Scene }): void {
    const tap = TAP.get(this.b) ?? new Tap(this.b);
    TAP.set(this.b, tap);
    const { k, m } = simpRoot(n);
    const g = [p, k, d].reduce((a, x) => (x ? gcd(a, x) : a), d);
    const out = `√{${n}}=${surdMx(k, m)}`;
    tap.map = (o) => {
      if (o.label === '2乗の数を見つける') return { ...o, ...pic('d', `${k}^2×${m}`) };
      if (o.label === '√の外へ出す') return { ...o, ...pic('d', out) };
      if (o.label === '約分する') return { ...o, ...pic('pdq', out) };
      /* 約分は、項ごとのわり算を書く（どの項もわったことが分かるように） */
      if (o.label === '約分した形') return { ...o, desc: `${p ? `$${nMx(p)}÷${g}=${nMx(p / g)}$、` : ''}$${surdMx(k, m)}÷${g}=${surdMx(k / g, m)}$、$${d}÷${g}=${d / g}$` };
      return o;
    };
    pmRoot(tap, { p, n, d }, { line: (s) => eq(this.v, s), quiz: this.q });
  }

  /* ---- おきかえ ---- */

  /** U を A とみたときの、A²・A・数の係数（右辺は左辺へ移した形） */
  private subCoef(): [Rat, Rat, Rat] {
    const s = (its: readonly MItem[], n: number): Rat => its.filter((t) => (isP(t) ? facts(t)[0].n : 0) === n).reduce((k, t) => qadd(k, (t as Term).c), Q0);
    return [2, 1, 0].map((n) => qadd(s(this.L, n), qneg(s(this.R, n)))) as [Rat, Rat, Rat];
  }
  private bySub(U: Term[]): void {
    this.used = 'sub';
    const v = this.v,
      u = plainMx(U),
      X = '\\A';
    const [, bq, cq] = this.subCoef();
    const b2 = bq.n,
      c = cq.n;
    const num = (t: MItem, i: number): string => {
      const s = nMx((t as Term).c);
      return i && !s.startsWith('-') ? `+${s}` : s;
    };
    const sideA = (its: readonly MItem[]): string => {
      const ts = its.filter((t) => (t as Term).c.n !== 0);
      return ts.length ? ts.map((t, i) => (isP(t) ? coefMx(t.c, facts(t)[0].n === 2 ? `${X}^2` : X, i === 0) : num(t, i))).join('') : '0';
    };
    const st = `${X}^2${b2 ? coefMx(b2, X, false) : ''}${c ? (c > 0 ? `+${c}` : nMx(c)) : ''}`;
    const old = this.now();
    this.put([ctr(`#d{${u}=${X}} とおく`), eq(sideA(this.L), sideA(this.R))], {
      label: '同じ部分を A とおく',
      goal: '同じかっこを1つの文字にして、見やすくする',
      desc: `$${u}$ が2回出てくる。まとめて $${X}$ とおく`,
      ...this.pic(() => mapFig(1)),
      why: why('A とおくと、何がいいの？', 'かっこを展開しなくてすむ。いつもの、文字が1つの二次方程式に見えてくる。', [{ lines: [old, eq(sideA(this.L), sideA(this.R))], note: `$${u}$ を、1つの文字のかたまりと見る` }], `$${X}$ の値を求めて、終わりにしないこと。さいごに $${v}$ にもどすよ。`),
      quiz: choose(`$${X}$ とおくとよいのは、どれ？`, `$${u}$`, [[`$${v}$`, 'くり返し出てくる「かたまり」を見つけよう'], [`$(${u})^2$`, 'もう1つの項にも、同じ形が入っているかな？']]),
    });
    if (this.R.some((t) => (t as Term).c.n !== 0)) this.put(eq(st, '0'), { label: '移項する', goal: '右辺を 0 にする', desc: '右辺の項を左辺へ。符号が変わる', ...this.pic(() => mapFig(1)), why: whyZeroForm() });
    const lo = c === 0 ? null : pairsOf(b2, c).rows[pairsOf(b2, c).pick];
    const w = (p: number): string => (p === 0 ? X : `(${X}${p > 0 ? '+' : '-'}${Math.abs(p)})`);
    const ps = c === 0 ? [0, b2] : [lo![0], lo![1]];
    this.put(eq(ps.map(w).join(''), '0'), {
      label: '左辺を因数分解する',
      goal: 'A の式を、かけ算の形にする',
      desc: c === 0 ? `どちらの項にも $${X}$ があるので、くくり出す` : `かけて $${nMx(c)}$、たして $${nMx(b2)}$ になるのは、$${nMx(ps[0])}$ と $${nMx(ps[1])}$`,
      ...this.pic(() => mapFig(2, ['x', 'o', ''], 'factor')),
      why: whyMethod('factor'),
      quiz: choose('因数分解すると、どれ？', `$${ps.map(w).join('')}=0$`, [[`$${ps.map((p) => w(-p)).join('')}=0$`, '符号を、たしかめよう。展開してもどるかな？'], c !== 0 && [`$${w(ps[0])}${w(-ps[1])}=0$`, '展開して、もとの式にもどるかな？']]),
    });
    const or = (a: string[]): string => a.join('"　または　"');
    const as = ps.map((p) => Q(-p)),
      al = this.lin(U),
      xs = as.map((x) => qdiv(qadd(x, qneg(al.m)), al.al));
    this.b.group({
      label: 'A をもとにもどす',
      goal: `A の値から、${v} の値を求める`,
      desc: `$${X}$ を $${u}$ にもどして、${xs.map((x) => `$${v}=${nMx(x)}$`).join('、')}`,
      ...(this.q ? { quiz: chooseSet(`$${v}$ の値は、どれ？`, xs.map((x) => `$${v}=${nMx(x)}$`).join('、'), [[as.map((x) => `$${v}=${nMx(x)}$`).join('、'), `それは $${X}$ の値だよ。$${X}=${u}$ にもどそう`], [xs.map((x) => `$${v}=${nMx(qneg(x))}$`).join('、'), 'もとの式に入れて、たしかめよう']]) } : {}),
    });
    this.b.step(ctr(or(as.map((x) => `${X}=${nMx(x)}`))), { label: 'どちらかが 0', desc: 'かけて 0 なら、少なくとも片方は 0', ...this.pic(() => zeroFig(ps.map((p) => ({ f: w(p).replace(/[()]/g, ''), x: Q(-p) })), 2, 'A')) });
    this.b.step(as.map((x) => eq(u, nMx(x))), { label: 'A をもどす', desc: `$${X}$ のところを、$${u}$ にもどす`, why: why('A のままでは、だめなの？', `聞かれているのは $${v}$ の値。$${X}$ は、とちゅうで使った仮の名前。`, [{ lines: as.map((x) => eq(u, nMx(x))) }]) });
    this.b.step(xs.map((x) => eq(v, nMx(x))), { label: `${v} を求める`, desc: `解は、${xs.map((x) => `$${v}=${nMx(x)}$`).join('、')}`, ...this.pic(() => solFig(this.roots, { v })) });
  }
}
const absQ = (q: Rat): Rat => (q.n < 0 ? qneg(q) : q);
/** √r の、いちばん簡単な形 */
const surd = (r: Rat): string => {
  const x = rootOf(r);
  return over(surdMx(x.c.n, x.n), x.c.d);
};
const sideTs = (h: Rat, v: string): Term[] => [term1(1, { [v]: 1 }), term1(h)];
