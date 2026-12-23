/* いくつもの型で使う手。言葉・色・動きを、どの型でもそろえる。
 *   lenHand 軸に平行な線分の長さ　baseArea 底辺と高さから三角形の面積　lineHand 2点を通る直線の式
 *   parHand 平行な直線の式　axisHand 軸との交点　meetHand 2直線の交点（短く）　simulHand 2直線の交点（連立方程式）
 *   midHand 中点　toY y について解く */
import { Q, qabs, qadd, qdiv, qeq, qmul, qneg, qsub, type Rat } from '../../core/rational.ts';
import type { Pen, Scene } from '../../figure/scene.ts';
import { plainMx } from '../../kit/algebra.ts';
import type { Builder } from '../../kit/build.ts';
import { ctr, eq, type Line } from '../../kit/line.ts';
import { Simul } from '../../kit/simul.ts';
import type { Quiz, Why } from '../../kit/theme.ts';
import { coefMx, nMx, pMx, qnum, sMx } from '../../math/num.ts';
import { abMx, divBy, alt, ask, askL, askN, askP, pad, padB, axAt, cross, eqMx, lnMx, lt, midQ, minus, nP, pMxy, parallel, rightUp, side, through, xy, yAt, type Eqn, type Ln, type Pt } from './base.ts';
import type { Cx, Part } from './board.ts';
import { flat, footOf, heightParts, whyAxis, whyBase, whyHalf, whyHeight, whyLen, whyMeet, whyMid, whyPar, whySlope, whyThrough, whyToY, type Tri } from './whys.ts';

export const HALF = Q(1, 2);

/* ---- 長さ・面積 ---- */

/** 「ひき算の式」をえらぶ問い */
export function quizMinus(nm: string, hi: Rat, lo: Rat, w: 'x' | 'y', other?: Rat): Quiz[] {
  return ask(`${pad(nm)}を求める式は、どれ？`, `$${minus(hi, lo)}$`, [
    [`$${minus(lo, hi)}$`, '長さは、いつも正の数。大きいほうから小さいほうをひこう'],
    lo.n < 0 && [`$${nMx(hi)}-${nMx(qneg(lo))}$`, `小さいほうの $${w}$ 座標は、負の数だよ。符号も見よう`],
    lo.n > 0 && [`$${nMx(hi)}+${nMx(lo)}$`, 'はなれている分だけを求めたい。たすと、長くなりすぎるよ'],
    !!other && other.n !== 0 && [`$${minus(hi, other)}$`, `$${w}$ 座標どうしをくらべているかな`],
    [`$${minus(hi, lo)}+1$`, '目もりの線の数ではなく、間のマス目の数を数えよう'],
  ]);
}
/** ひき算の結果の説明（負の数をひくときは、たし算に直す所を書く） */
const calcOf = (hi: Rat, lo: Rat, L: Rat): string => (lo.n < 0 ? `負の数をひくと、たし算になる。$${nMx(hi)}+${nMx(qneg(lo))}=${nMx(L)}$` : `$${nMx(hi)}$ と $${nMx(lo)}$ のちがいは、$${nMx(L)}$`);
export interface LenO {
  id: string;
  nm: string;
  P: Pt;
  Q: Pt;
  nP: string;
  nQ: string;
  goal: string;
  why?: Why | false;
  quiz?: boolean;
  /** 1行で書く */
  one?: boolean;
  keep?: boolean;
}
/** 軸に平行な線分の長さ */
export function lenHand(b: Builder, cx: Cx, o: LenO): Rat {
  const h = flat(o.P, o.Q),
    i = h ? 0 : 1,
    [lo, hi] = lt(o.P[i], o.Q[i]) ? [o.P[i], o.Q[i]] : [o.Q[i], o.P[i]],
    L = qsub(hi, lo),
    pen = h ? 'b' : 'c',
    w = h ? 'x' : 'y';
  b.group({
    label: `${o.nm} の長さを求める`,
    goal: o.goal,
    desc: `$${o.nm}$ は${h ? 'よこ' : 'たて'}の線。$${w}$ 座標のひき算で、長さは $#${pen}{${nMx(L)}}$`,
    ...(o.quiz === false ? {} : { quiz: quizMinus(`${o.nm} の長さ`, hi, lo, w, h ? o.P[1] : o.P[0]) }),
  });
  const wh = o.why === false ? {} : { why: o.why ?? whyLen(o.P, o.Q, o.nm) };
  const f1 = cx.fig(`線分 ${o.nm}`, cx.bd.bar(o.id, o.P, o.Q, null, { pen, hot: true }));
  cx.put(o.id, cx.bd.bar(o.id, o.P, o.Q, nMx(L), { pen }));
  const f2 = cx.fig(`${o.nm} の長さは ${alt(nMx(L))}`);
  if (o.one) b.step(eq(o.nm, `${minus(hi, lo, pen)}=${nMx(L)}`), { label: `${o.nm} の長さ`, desc: `大きいほうの $${w}$ 座標から、小さいほうをひく`, fig: f2, fresh: true, ...wh });
  else {
    b.step(eq(o.nm, minus(hi, lo, pen)), { label: 'ひき算の式にする', desc: `$${w}$ 座標は、$${nMx(hi)}$ のほうが大きい。大きいほうから、小さいほうの $${nMx(lo)}$ をひく`, fig: f1, fresh: true, ...wh });
    b.step(eq(o.nm, `#${pen}{${nMx(L)}}`), { label: '計算する', desc: calcOf(hi, lo, L), fig: f2 });
  }
  if (o.keep === false) cx.del(o.id);
  return L;
}
export const sHalf = (base: Rat, h: Rat): Rat => qmul(HALF, qmul(base, h));
/** ½×底辺×高さ の式（よこの長さがだいだい、たての長さが緑） */
export const halfMx = (base: Rat, h: Rat, flatBase: boolean): string => `[1/2]×#${flatBase ? 'b' : 'c'}{${nMx(base)}}×#${flatBase ? 'c' : 'b'}{${nMx(h)}}`;
export function quizArea(q: string, base: Rat, h: Rat): Quiz[] {
  const S = sHalf(base, h);
  return ask(q, `$[1/2]×${nMx(base)}×${nMx(h)}$`, [
    [`$${nMx(base)}×${nMx(h)}$`, 'それは、長方形や平行四辺形の面積。三角形は、その半分だよ'],
    [`$[1/2]×(${nMx(base)}+${nMx(h)})$`, '底辺と高さは、たすのではなく、かけよう'],
    [`$${nMx(base)}+${nMx(h)}$`, '長さをたしても、面積にはならないよ'],
  ], `計算すると、$${nMx(S)}$`);
}
export interface AreaO extends Tri {
  /** 式の左に書くもの（"面積" や △ABC） */
  left?: string;
  pick?: boolean;
  /** なぜ？をつけるか（同じ説明を、1つの問題で2回出さない） */
  why?: boolean;
  short?: boolean;
  /** 高さの線の名前（説明用） */
  goal?: string;
}
/** 底辺（軸に平行な辺 BC）→ 高さ → 面積 */
export function baseArea(b: Builder, cx: Cx, o: AreaO): Rat {
  const { A, B, C, n } = o,
    h = flat(B, C),
    s = side(n[1], n[2]),
    left = o.left ?? '"面積"',
    w = o.why !== false,
    i = h ? 1 : 0;
  if (o.pick) {
    const par = h ? 'x' : 'y';
    const onAx = B[i].n === 0;
    b.add(ctr(`"底辺は " ${s}`), {
      label: '底辺を決める',
      goal: '長さがすぐに分かる辺を、底辺にえらぶ',
      desc: onAx ? `$${s}$ は、$${par}$ 軸の上にある。だから、長さがひき算で分かる` : `$${n[1]}$ と $${n[2]}$ は、$${h ? 'y' : 'x'}$ 座標がどちらも $${nMx(B[i])}$。だから、$${s}$ は $${par}$ 軸に平行`,
      fig: cx.fig(`辺 ${s} は ${par} 軸に平行`, [cx.bd.seg('base', B, C, { pen: h ? 'b' : 'c', w: 4.5, hot: true })]),
      why: whyBase(o),
      fresh: true,
      quiz: ask('どの辺を、底辺にするとよい？', `辺 $${s}$`, [
        ![0, 1].some((k) => qeq(A[k], B[k])) && [`辺 $${side(n[0], n[1])}$`, 'ななめの辺は、長さがすぐには分からないよ。軸に平行な辺をさがそう'],
        ![0, 1].some((k) => qeq(A[k], C[k])) && [`辺 $${side(n[0], n[2])}$`, 'ななめの辺は、長さがすぐには分からないよ。軸に平行な辺をさがそう'],
      ]),
    });
  }
  const base = lenHand(b, cx, { id: 'base', nm: s, P: B, Q: C, nP: n[1], nQ: n[2], goal: '底辺の長さを、座標から求める', why: w ? undefined : false });
  const F = footOf(o),
    [lo, hi] = lt(A[i], F[i]) ? [A[i], F[i]] : [F[i], A[i]],
    H = qsub(hi, lo),
    pen = h ? 'c' : 'b',
    v = h ? 'y' : 'x';
  b.group({
    label: '高さを求める',
    goal: `頂点 ${n[0]} から底辺までの、垂直な長さを求める`,
    desc: `底辺が${h ? 'よこ' : 'たて'}なので、高さは${h ? 'たて' : 'よこ'}。$${v}$ 座標のひき算で $#${pen}{${nMx(H)}}$`,
    quiz: quizMinus('高さ', hi, lo, v, A[1 - i]),
  });
  b.step(eq('"高さ"', minus(hi, lo, pen)), {
    label: 'ひき算の式にする',
    desc: `$${n[0]}$ の $${v}$ 座標は $${nMx(A[i])}$、底辺の $${v}$ 座標は $${nMx(F[i])}$。大きいほうから小さいほうをひく`,
    fig: cx.fig(`頂点 ${n[0]} から底辺に下ろした高さ`, heightParts(cx.bd, o, null, true)),
    fresh: true,
    ...(w ? { why: whyHeight(o) } : {}),
  });
  cx.put('hh', heightParts(cx.bd, o, nMx(H)));
  b.step(eq('"高さ"', `#${pen}{${nMx(H)}}`), { label: '計算する', desc: calcOf(hi, lo, H), fig: cx.fig(`高さは ${alt(nMx(H))}`) });
  const S = sHalf(base, H);
  b.group({
    label: '面積を求める',
    goal: o.goal ?? '底辺と高さから、面積を計算する',
    desc: `底辺 $${nMx(base)}$、高さ $${nMx(H)}$ の三角形なので、面積は $${nMx(S)}$`,
    quiz: quizArea('面積を求める式は、どれ？', base, H),
  });
  const tri = cx.bd.fill('tri', [A, B, C], { fill: 0.3, line: true, hot: true });
  b.step(eq(left, halfMx(base, H, h)), { label: '公式に入れる', desc: '三角形の面積は、底辺×高さ×$[1/2]$', fig: cx.fig('底辺と高さが分かった三角形', [tri]), fresh: true, ...(w ? { why: whyHalf(o, base, H) } : {}) });
  b.step(eq(left, nMx(S)), { label: '計算する', desc: `$${nMx(base)}×${nMx(H)}=${nMx(qmul(base, H))}$ の半分で、$${nMx(S)}$`, fig: cx.fig(`面積は ${alt(nMx(S))}`) });
  return S;
}

/* ---- 直線の式 ---- */

export interface LineO {
  P: Pt;
  Q: Pt;
  nP: string;
  nQ: string;
  /** 直線の名前（直線 AM など） */
  name: string;
  goal?: string;
  id: string;
  pen?: Pen;
  why?: boolean;
  quiz?: boolean;
  /** 式が分かったあと、図に残すか */
  more?: readonly (readonly [Ln, string])[];
  w?: number;
}
const frac2 = (n: string, d: string, tall: boolean): string => (tall ? `(${n})÷(${d})` : `[${n}/${d}]`);
/** 傾きを求める式：(7−1)/(4−2)＝3 */
export function slopeLine(P: Pt, C: Pt, left: string = '"傾き"'): Line {
  const [L, R] = lt(C[0], P[0]) ? [C, P] : [P, C],
    dx = qsub(R[0], L[0]),
    dy = qsub(R[1], L[1]),
    a = qdiv(dy, dx);
  const whole = [L, R].every((p) => p[0].d === 1 && p[1].d === 1);
  if (!whole) return eq(left, `#c{${pMx(dy)}}÷#b{${nMx(dx)}}=${nMx(a)}`);
  const f = frac2(`#c{${nMx(R[1])}}-#c{${pMx(L[1])}}`, `#b{${nMx(R[0])}}-#b{${pMx(L[0])}}`, false);
  const mid = `[${nMx(dy)}/${nMx(dx)}]`,
    end = nMx(a);
  return eq(left, `${f}=${mid === `[${end.replace(/^-?\[|\]$/g, '')}]` ? end : `${mid}=${end}`}`);
}
export function stairOf(cx: Cx, P: Pt, C: Pt): Part[] {
  const [L, R] = lt(C[0], P[0]) ? [C, P] : [P, C],
    k: Pt = [R[0], L[1]],
    dx = qsub(R[0], L[0]),
    dy = qsub(R[1], L[1]);
  return [...cx.bd.bar('stx', L, k, sMx(dx), { pen: 'b', w: 2.8 }), ...(dy.n ? cx.bd.bar('sty', k, R, sMx(dy), { pen: 'c', w: 2.8 }) : [])];
}
/** 代入しやすい点（0・整数・小さい数・正の数）を先に */
const easy = (p: Pt): number => (p[0].n === 0 ? -100 : 0) + (p[0].d + p[1].d - 2) * 20 + Math.abs(qnum(p[0])) + Math.abs(qnum(p[1])) * 0.5 + (p[0].n < 0 ? 3 : 0) + (p[1].n < 0 ? 1 : 0);
/** y＝ax＋b に点 U を入れて b を求める2行と、式の1行 */
function findB(b: Builder, l: Ln, U: Pt, nU: string, figs: { on: Scene; b?: Scene; done: Scene }, w: boolean): void {
  const ax = qmul(l.a, U[0]);
  b.step(ctr(`#c{${nMx(U[1])}}=${axAt(l.a, U[0])}+b`), { label: '点の座標を入れる', desc: `$y=${coefMx(l.a, 'x')}+b$ に、点 $${nP(nU, U)}$ の $x$、$y$ を入れる`, fig: figs.on, fresh: true, ...(w ? { why: whyThrough(l, U, nU) } : {}) });
  b.step(ctr(`b=${nMx(U[1])}${sMx(qneg(ax))}=${nMx(l.b)}`), { label: 'b を求める', desc: `${axAt(l.a, U[0]).replace(/#b\{([^{}]*)\}/, '$1') === nMx(ax) ? `$${nMx(ax)}$ を` : `$${axAt(l.a, U[0]).replace(/#b\{([^{}]*)\}/, '$1')}=${nMx(ax)}$。これを`}左辺へ移項すると、符号が変わって $${sMx(qneg(ax))}$`, fig: figs.b ?? figs.on, fresh: true });
  b.step(ctr(lnMx(l)), { label: '直線の式を書く', desc: `傾き $${nMx(l.a)}$、切片 $${nMx(l.b)}$`, fig: figs.done, fresh: true });
}
/** 切片が分かったときの図：y 軸の上の点を光らせる（図の外なら、点は出さない） */
function cutFig(cx: Cx, l: Ln): Scene {
  const v = qnum(l.b),
    { y0, y1 } = cx.bd.g;
  return cx.fig(`y 軸と交わる所の y 座標が ${alt(nMx(l.b))}`, v >= y0 && v <= y1 ? cx.bd.dot('cut', [Q(0), l.b], { v: '', pen: 'a', hot: true }) : []);
}
/** 2点を通る直線の式 */
export function lineHand(b: Builder, cx: Cx, o: LineO): Ln {
  const { P, Q: C } = o,
    l = through(P, C),
    pen = o.pen ?? 'g',
    s = `${o.name.trim()} の式`;
  const done = cx.bd.line(o.id, l, { pen, w: o.w ?? 2.6 });
  const goal = o.goal ?? `2点 ${o.nP}、${o.nQ} を通る直線の式を求める`;
  const quiz = o.quiz === false ? {} : { quiz: askL(`${s}は、どれ？`, l, o.more?.map((x) => [x[0], x[1]] as const)) };
  if (l.h || !l.a.n) {
    const k = l.h ? 'x' : 'y',
      v = l.h ?? l.b;
    cx.put(o.id, done);
    b.add(ctr(lnMx(l)), { label: `${s}を求める`, goal, desc: `$${o.nP}$ と $${o.nQ}$ の $${k}$ 座標は、どちらも $${nMx(v)}$。${v.n ? `$${l.h ? 'y' : 'x'}$ 軸に平行な直線` : `$${l.h ? 'y' : 'x'}$ 軸そのもの`}になる`, fig: cx.fig(`直線 ${alt(lnMx(l))}`), why: whyPar(l, P, o.nP), fresh: true, ...quiz });
    return l;
  }
  const U = easy(P) <= easy(C) ? P : C,
    nU = U === P ? o.nP : o.nQ;
  const [L, R] = lt(C[0], P[0]) ? [C, P] : [P, C];
  b.group({ label: `${s}を求める`, goal, desc: `傾きは $${nMx(l.a)}$、切片は $${nMx(l.b)}$`, ...quiz });
  b.step(slopeLine(P, C), { label: '傾きを求める', desc: `$${L === P ? o.nP : o.nQ}$ から $${R === P ? o.nP : o.nQ}$ まで、${rightUp(qsub(R[0], L[0]), qsub(R[1], L[1]))}`, fig: cx.fig(`2点の間の、よことたての増え方`, stairOf(cx, P, C)), fresh: true, ...(o.why !== false && U[0].n === 0 ? { why: whySlope(P, C) } : {}) });
  if (U[0].n === 0) {
    cx.put(o.id, done);
    b.step(ctr(lnMx(l)), { label: '直線の式を書く', desc: `$${nU}$ は $y$ 軸の上の点なので、切片は $${nMx(l.b)}$`, fig: cx.fig(`直線 ${alt(lnMx(l))}`), fresh: true });
    return l;
  }
  const on = cx.fig(`点 ${nU} の座標を使う`, cx.bd.dot(nU, U, { hot: true, pen: cx.penOf(nU) }));
  cx.put(o.id, done);
  findB(b, l, U, nU, { on, b: cutFig(cx, l), done: cx.fig(`直線 ${alt(lnMx(l))}`) }, o.why !== false);
  return l;
}
/** 直線 l に平行で、点 P を通る直線 */
export function parHand(b: Builder, cx: Cx, o: { l: Ln; nl: string; P: Pt; nP: string; id: string; pen?: Pen; label?: string; goal?: string; quiz?: boolean; dash?: boolean; why?: boolean }): Ln {
  const { l, P } = o,
    m = parallel(l, P),
    done = cx.bd.line(o.id, m, { pen: o.pen ?? 'd', dash: o.dash ?? true, w: 2.4 });
  const quiz = o.quiz === false ? {} : { quiz: askL('平行線の式は、どれ？', m, [!l.h && [{ a: qneg(l.a), b: m.b }, '平行な直線は、傾きが同じだよ'], [l, `それは直線 $${o.nl}$ の式。点 $${o.nP}$ を通るかな`]]) };
  const label = o.label ?? '平行線の式を求める',
    goal = o.goal ?? `${o.nP} を通り、${o.nl} に平行な直線の式を求める`;
  const w = o.why === false ? {} : { why: whyPar(l, P, o.nP) };
  if (l.h || !l.a.n || P[0].n === 0) {
    cx.put(o.id, done);
    b.add(ctr(lnMx(m)), { label, goal, desc: l.h || !l.a.n ? `$${o.nl}$ と同じ向きの直線。$${o.nP}$ の $${l.h ? 'x' : 'y'}$ 座標は $${nMx(l.h ? P[0] : P[1])}$` : `傾きは $${o.nl}$ と同じ $${nMx(l.a)}$。$${o.nP}$ は $y$ 軸の上なので、切片は $${nMx(m.b)}$`, fig: cx.fig(`平行線 ${alt(lnMx(m))}`), fresh: true, ...w, ...quiz });
    return m;
  }
  b.group({ label, goal, desc: `傾きは $${o.nl}$ と同じ $${nMx(l.a)}$。点 $${o.nP}$ を通るので、切片は $${nMx(m.b)}$`, ...quiz });
  b.step(ctr(`y=${coefMx(l.a, 'x')}+b`), { label: '傾きを同じにする', desc: `平行な直線は、傾きが等しい。だから、傾きは $${nMx(l.a)}$`, fig: cx.fig(`点 ${o.nP} を通る平行線をひく`, cx.bd.line(o.id, m, { pen: o.pen ?? 'd', dash: true, w: 2.4, hot: true })), fresh: true, ...w });
  cx.put(o.id, done);
  const f = cx.fig(`平行線 ${alt(lnMx(m))}`);
  findB(b, m, P, o.nP, { on: f, b: cutFig(cx, m), done: f }, false);
  return m;
}

/* ---- 交点 ---- */

/** 直線と軸の交点 */
export function axisHand(b: Builder, cx: Cx, o: { l: Ln; tag: string; ax: 'x' | 'y'; n: string; why?: boolean; quiz?: boolean; pen?: Pen; goal?: string; short?: boolean }): Pt {
  const { l, ax, n } = o,
    tag = pad(o.tag),
    onX = ax === 'x',
    P = cross(l, onX ? { a: Q(0), b: Q(0) } : { a: Q(0), b: Q(0), h: Q(0) })!;
  const seen = cx.bd.dot(n, P, { ...(o.pen ? { pen: o.pen } : {}) });
  const ask0 = cx.fig(`${tag}と ${ax} 軸の交点 ${n}`, cx.bd.dot(n, P, { v: n, hot: true, ...(o.pen ? { pen: o.pen } : {}) }));
  cx.put(`d${n}`, seen);
  const fig = cx.fig(`点 ${alt(nP(n, P))}`),
    w = o.why === false ? {} : { why: whyAxis(ax, l, P) },
    goal = o.goal ?? `${tag}が ${ax} 軸と交わる点 ${n} を求める`,
    label = `点 ${n} の座標を求める`;
  const quiz =
    o.quiz === false
      ? {}
      : onX
        ? { quiz: askP(`${tag}と $x$ 軸の交点 ${n} は、どれ？`, P, [!l.h && [[Q(0), l.b], 'それは切片。$y$ 軸と交わる点だよ'], !l.h && [[l.b, Q(0)], '切片は $y$ 軸の上の数。$y=0$ を入れて、$x$ を求めよう']]) }
        : { quiz: askP(`${tag}と $y$ 軸の交点 ${n} は、どれ？`, P, [[[l.b, Q(0)], '$y$ 軸の上の点は、$x$ 座標が $0$ だよ'], [[Q(0), l.a], 'それは傾き。$y$ 軸と交わるのは、切片の所だよ']]) };
  if (l.h || !onX || l.b.n === 0) {
    b.add(ctr(nP(n, P)), { label, goal, desc: l.h ? `${tag}の上の点は、$x$ 座標がいつも $${nMx(l.h)}$。$x$ 軸の上では $y=0$` : onX ? `$0=${coefMx(l.a, 'x')}$ なので $x=0$。原点を通る直線` : l.a.n ? `$x=0$ を入れると $y=${nMx(l.b)}$。切片がそのまま $y$ 座標になる` : `${tag}の上の点は、$y$ 座標がいつも $${nMx(l.b)}$`, fig, fresh: true, ...w, ...quiz });
    return P;
  }
  b.group({ label, goal, desc: `$y=0$ を入れると、$x=${nMx(P[0])}$`, ...quiz });
  const e1 = o.short || qabs(l.a).n === qabs(l.a).d;
  b.step(ctr(`#c{0}=${abMx(l.a, l.b)}`), { label: 'y に 0 を入れる', desc: `$x$ 軸の上の点は、$y$ 座標が $0$`, fig: ask0, fresh: true, ...w });
  /* x の係数が正の数になるほうへ移項する */
  const neg = l.a.n < 0;
  if (!e1) b.step(ctr(neg ? `${coefMx(qneg(l.a), 'x')}=${nMx(l.b)}` : `${coefMx(l.a, 'x')}=${nMx(qneg(l.b))}`), { label: '移項する', desc: neg ? `$${coefMx(l.a, 'x')}$ を左辺へ移項する` : `$${nMx(l.b)}$ を左辺へ移項して、左右を入れかえる`, fresh: true });
  b.step(ctr(`x=${nMx(P[0])}"、"${nP(n, P)}`), { label: 'x を求める', desc: e1 ? `方程式を解くと $x=${nMx(P[0])}$` : divBy(qabs(l.a)), fig, fresh: true });
  return P;
}
/** 片方の式に x を入れて、y を求める式 */
const plugY = (l: Ln, m: Ln, x: Rat): Ln => {
  if (l.h) return m;
  if (m.h) return l;
  const hard = (k: Ln): number => (k.a.d + k.b.d) * 5 + Math.abs(k.a.n) + Math.abs(k.b.n) + (qmul(k.a, x).d - 1) * 9 + (k.a.n < 0 ? 1 : 0);
  return hard(l) <= hard(m) ? l : m;
};
const quizMeet = (n: string, l: Ln, m: Ln, X: Pt): Quiz[] => askP(`交点 ${n} の座標は、どれ？`, X, [!l.h && !!l.b.n && [[Q(0), l.b], 'それは、$y$ 軸と交わる点。もう1つの直線の上にもあるかな'], !m.h && !!m.b.n && [[Q(0), m.b], 'それは、$y$ 軸と交わる点。もう1つの直線の上にもあるかな']]);
/** 2直線の交点を、短い手で求める（y＝… どうしなら、右辺を ＝ でつなぐ） */
export function meetHand(b: Builder, cx: Cx, o: { l: Ln; m: Ln; tl: string; tm: string; n: string; goal?: string; quiz?: boolean; pen?: Pen; why?: boolean; short?: boolean }): Pt {
  const { l, m, n } = o,
    tl = pad(o.tl),
    tm = padB(o.tm),
    X = cross(l, m)!,
    pen = o.pen ? { pen: o.pen } : {};
  b.group({ label: `点 ${n} の座標を求める`, goal: o.goal ?? `${tl}と${tm}の交点 ${n} を求める`, desc: `${tl}と${tm}の、両方の式に合う $x$、$y$ を求める`, ...(o.quiz === false ? {} : { quiz: quizMeet(n, l, m, X) }) });
  const f1 = cx.fig(`${tl}と${tm}の交点 ${n}`, cx.bd.dot(n, X, { v: n, hot: true, ...pen }));
  cx.put(`d${n}`, cx.bd.dot(n, X, pen));
  const f2 = cx.fig(`点 ${alt(nP(n, X))}`);
  const w = o.why ? { why: whyMeet(l, m, X, [tl, pad(tm)], n) } : {};
  const k = plugY(l, m, X[0]),
    v = l.h ? l : m.h ? m : null,
    c = !l.a.n && !l.h ? l : !m.a.n && !m.h ? m : null;
  if (v && c) {
    b.step(ctr(nP(n, X)), { desc: `$${lnMx(v)}$ と $${lnMx(c)}$ が交わる点`, label: '交点を読む', fig: f2, fresh: true, ...w });
    return X;
  }
  if (v) {
    b.step(ctr(`x=${nMx(X[0])}`), { label: 'x 座標が分かる', desc: `$${lnMx(v)}$ の上の点は、$x$ 座標がいつも $${nMx(X[0])}$`, fig: f1, fresh: true, ...w });
  } else {
    const f = l.a.d * l.b.d * m.a.d * m.b.d === 1;
    const da = qsub(l.a, m.a),
      db = qsub(m.b, l.b);
    b.step(ctr(`${abMx(l.a, l.b)}=${abMx(m.a, m.b)}`), { label: 'y を等しいとおく', desc: '交点では、2つの式の $y$ が等しい。だから、右辺どうしを ＝ でつなぐ', fig: f1, fresh: true, ...w });
    if (!(o.short ? qeq(qabs(da), Q(1)) : qeq(da, Q(1)))) b.step(ctr(`${coefMx(da, 'x')}=${nMx(db)}`), { label: '移項してまとめる', desc: f ? '$x$ の項を左辺へ、数の項を右辺へ移項して、計算する' : '$x$ の項を左辺へ、数の項を右辺へ移項する。分数は通分して計算する', fresh: true });
    /* x が分かったら、その場所を、たての点線で見せる */
    b.step(ctr(`x=${nMx(X[0])}`), { label: 'x を求める', desc: qeq(da, Q(1)) || (o.short && qeq(qabs(da), Q(1))) ? '移項してまとめると、$x$ の値が分かる' : divBy(da), fig: cx.fig(`点 ${n} は x＝${alt(nMx(X[0]))} の所にある`, cx.bd.line('kx', { a: Q(0), b: Q(0), h: X[0] }, { pen: 'b', dash: true, w: 1.8 }), cx.bd.dot(n, X, { v: n, hot: true, ...pen })), fresh: true });
  }
  b.step(ctr(c ? nP(n, X) : `y=${axAt(k.a, X[0])}${k.b.n ? sMx(k.b) : ''}${`${axAt(k.a, X[0])}${k.b.n ? sMx(k.b) : ''}`.replace(/#b\{([^{}]*)\}/, '$1') === nMx(X[1]) ? '' : `=${nMx(X[1])}`}"、"${nP(n, X)}`), {
    label: c ? '座標で書く' : 'y を求める',
    desc: c ? `$y$ 座標は、いつも $${nMx(X[1])}$` : `$x=${nMx(X[0])}$ を $${lnMx(k)}$ に入れる`,
    fig: f2,
    fresh: true,
  });
  return X;
}
/** 2直線の交点を、連立方程式としてていねいに解く */
export function simulHand(b: Builder, cx: Cx, o: { l: Ln; m: Ln; n: string }): Pt {
  const { l, m, n } = o,
    X = cross(l, m)!,
    S = new Simul(lnMx(l), lnMx(m));
  const q = cx.bd.dot(n, X, { v: n, hot: true, pen: 'a' });
  b.add(S.lines(), {
    label: '連立方程式とみる',
    goal: `①と②の交点 ${n} の座標を求める`,
    desc: `$${n}$ は、①と②の**両方の直線の上**にある。だから、両方の式に合う $x$、$y$ を求める`,
    fig: cx.fig(`①と②の交点 ${n}`, q),
    why: whyMeet(l, m, X, ['①', '②'], n),
    fresh: true,
  });
  S.solve(b, {
    fold: '連立方程式を解く',
    goal: '両方の式に合う、x、y の組を求める',
    fig: (v) => {
      if (v.at === 'done') return { fig: cx.fig(`交点は ${alt(pMxy(X))}`, cx.bd.dot(n, X, { hot: true, pen: 'a' })) };
      if (v.known.x && !v.known.y) return { fig: cx.fig(`${n} の x 座標は ${alt(nMx(X[0]))}`, [...cx.bd.line('kx', { a: Q(0), b: Q(0), h: X[0] }, { pen: 'b', dash: true, w: 1.8 }), ...q]) };
      return null;
    },
  });
  cx.put(`d${n}`, cx.bd.dot(n, X, { pen: 'a' }));
  return X;
}
/** 中点 */
export function midHand(b: Builder, cx: Cx, o: { P: Pt; Q: Pt; nP: string; nQ: string; n?: string; goal?: string; why?: boolean | Why; quiz?: boolean }): Pt {
  const { P, Q: C } = o,
    n = o.n ?? 'M',
    M = midQ(P, C),
    s = side(o.nP, o.nQ);
  b.group({
    label: `${s} の中点 ${n} を求める`,
    goal: o.goal ?? `${s} のまん中の点 ${n} の座標を求める`,
    desc: `$x$ 座標も $y$ 座標も、たして 2 でわる。$${nP(n, M)}$`,
    ...(o.quiz === false
      ? {}
      : {
          quiz: askP(`${s} の中点 ${n} の座標は、どれ？`, M, [
            [[qmul(HALF, qabs(qsub(P[0], C[0]))), qmul(HALF, qabs(qsub(P[1], C[1])))], 'ひいて半分にすると、長さの半分になるよ。まん中の場所は、たして 2 でわろう'],
            [[qadd(P[0], C[0]), qadd(P[1], C[1])], 'たしたあと、2 でわるのをわすれていないかな'],
          ]),
        }),
  });
  const tall = [P, C].some((p) => p[0].d + p[1].d > 2);
  const av = (i: 0 | 1, pen: string): string => (tall ? `(#${pen}{${nMx(P[i])}}+#${pen}{${pMx(C[i])}})÷2=${nMx(M[i])}` : `[#${pen}{${nMx(P[i])}}+#${pen}{${pMx(C[i])}}/2]=${nMx(M[i])}`);
  const seg2 = [cx.bd.seg('mh1', P, M, { pen: 'b', w: 3.2, tick: 1 }), cx.bd.seg('mh2', M, C, { pen: 'b', w: 3.2, tick: 1 })];
  b.step(eq('x', av(0, 'b')), { label: 'x 座標のまん中', desc: `$${o.nP}$ と $${o.nQ}$ の $x$ 座標を、たして 2 でわる`, fig: cx.fig(`線分 ${s} のまん中`, seg2, cx.bd.dot(n, M, { v: n, pen: 'a', hot: true })), fresh: true, ...(o.why === false ? {} : { why: typeof o.why === 'object' ? o.why : whyMid(P, C, o.nP, o.nQ) }) });
  cx.put('mid', seg2).put(`d${n}`, cx.bd.dot(n, M, { pen: 'a' }));
  b.step(eq('y', av(1, 'c')), { label: 'y 座標のまん中', desc: `$y$ 座標も同じように、たして 2 でわる`, fig: cx.fig(`中点 ${alt(nP(n, M))}`), fresh: true });
  return M;
}
/** ①の式を、y＝ax＋b の形に直す（はじめからその形なら、何もしない） */
export function toY(b: Builder, e: Eqn, tag: string, id: string, pen: Pen, cx: Cx): void {
  if (e.ready) return;
  const { ln: l, B } = e;
  const fig = cx.fig(`直線${tag}`, cx.bd.line(id, l, { pen, hot: true, w: 3, name: tag }));
  if (l.h) {
    b.add(ctr(lnMx(l), { tag }), { label: `${tag}を x＝○ にする`, goal: `${tag}の式を、使いやすい形に直す`, desc: `$${eqMx(e)}$ を $x$ について解く。$y$ 軸に平行な直線`, fig, fresh: true });
    return;
  }
  b.group({ label: `${tag}を y について解く`, goal: `${tag}を y＝ax＋b の形にして、傾きと切片を見る`, desc: `$${eqMx(e)}$ を、$y$ について解く` });
  /* 同じ説明を、1つの問題で2回出さない */
  const w = cx.has('whyY') ? {} : { why: whyToY(l, tag) };
  cx.put('whyY', []);
  if (!qeq(B, Q(1))) {
    b.step(ctr(`${coefMx(B, 'y')}=${abMx(qmul(B, l.a), qmul(B, l.b))}`, { tag }), { label: '移項する', desc: `$y$ の項だけを左辺に残して、ほかを右辺に集める。動いた項は符号が変わる`, fig, fresh: true, ...w });
    b.step(ctr(lnMx(l), { tag }), { label: 'y の係数でわる', desc: `両辺を $${nMx(B)}$ でわる。右辺は、どの項もわる`, fresh: true });
  } else b.step(ctr(lnMx(l), { tag }), { label: '移項する', desc: '$x$ の項を右辺へ移項する。動いた項は、符号が変わる', fig, fresh: true, ...w });
}
export { plainMx, xy, yAt, ask, askN };
