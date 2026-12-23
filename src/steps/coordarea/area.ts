/* 面積（1）点の座標から求める。
 *   tri  3点の三角形。軸に平行な辺があれば底辺に。無ければ、長方形で囲む・たての線で分ける
 *   quad 4点の四角形。面積・頂点を通る2等分
 * areaAny は、どんな三角形でも、いちばんよい求め方をえらぶ（3直線で囲まれた三角形でも使う）。 */
import { Q, Q0, qabs, qadd, qeq, qmul, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import type { Scene } from '../../figure/scene.ts';
import { steps, why, type Builder } from '../../kit/build.ts';
import { calc0, ctr, eq } from '../../kit/line.ts';
import type { KitSolution, Why } from '../../kit/theme.ts';
import { rOpt, vals, type Vals } from '../../kit/vals.ts';
import { nMx, qnum } from '../../math/num.ts';
import { alt, areaQ, pad, ask, askW, cross, lnMx, lt, midQ, minus, nP, needTri, parallel, ptF, qmax, qmin, rPts, same, side, subLine, tPt, through, twice, yAt, type Ln, type Mod, type Pt } from './base.ts';
import { Board, Cx, type Part } from './board.ts';
import { baseArea, halfMx, lenHand, lineHand, meetHand, midHand, parHand, quizArea, quizMinus, sHalf, slopeLine, stairOf } from './hands.ts';
import { flat, whyBox, whyHeight, whyMedian, whySlide, whySlope } from './whys.ts';

/* ---- 長方形で囲む ---- */

interface Piece {
  /** t 直角三角形、r 長方形 */
  t: 't' | 'r';
  p: Pt[];
  w: Rat;
  h: Rat;
  S: Rat;
}
export interface Box {
  x0: Rat;
  x1: Rat;
  y0: Rat;
  y1: Rat;
  W: Rat;
  H: Rat;
  pieces: Piece[];
}
const KANA = ['"ア"', '"イ"', '"ウ"', '"エ"', '"オ"', '"カ"'];
/** へこみの無い多角形を長方形で囲み、まわりを直角三角形（と長方形）に分ける */
export function boxOf(src: readonly Pt[]): Box {
  const area2 = src.reduce((s, p, i) => s + qnum(p[0]) * qnum(src[(i + 1) % src.length][1]) - qnum(src[(i + 1) % src.length][0]) * qnum(p[1]), 0);
  const ps = area2 > 0 ? [...src] : [...src].reverse();
  const x0 = ps.map((p) => p[0]).reduce(qmin),
    x1 = ps.map((p) => p[0]).reduce(qmax),
    y0 = ps.map((p) => p[1]).reduce(qmin),
    y1 = ps.map((p) => p[1]).reduce(qmax);
  const pieces: Piece[] = [];
  const add = (t: 't' | 'r', p: Pt[], w: Rat, h: Rat): void => {
    if (w.n && h.n) pieces.push({ t, p, w: qabs(w), h: qabs(h), S: t === 't' ? sHalf(qabs(w), qabs(h)) : qmul(qabs(w), qabs(h)) });
  };
  ps.forEach((P, i) => {
    const C = ps[(i + 1) % ps.length],
      dx = qsub(C[0], P[0]),
      dy = qsub(C[1], P[1]);
    if (!dx.n || !dy.n) return;
    /* 反時計まわりにたどるとき、辺の右がわが外。右がわの角に、直角三角形ができる */
    const right = dx.n > 0 === dy.n > 0,
      k: Pt = right ? [C[0], P[1]] : [P[0], C[1]];
    add('t', [P, k, C], dx, dy);
    const rect = (a: Rat, b2: Rat, c: Rat, d: Rat): void => add('r', [[a, c], [b2, c], [b2, d], [a, d]], qsub(b2, a), qsub(d, c));
    if (dx.n > 0 && dy.n > 0) rect(P[0], C[0], y0, P[1]);
    else if (dx.n < 0 && dy.n > 0) rect(P[0], x1, P[1], C[1]);
    else if (dx.n < 0) rect(C[0], P[0], P[1], y1);
    else rect(x0, P[0], C[1], P[1]);
  });
  return { x0, x1, y0, y1, W: qsub(x1, x0), H: qsub(y1, y0), pieces };
}
const sum = (a: readonly Rat[]): Rat => a.reduce(qadd, Q0);
const plus = (a: readonly Rat[]): string => a.map((q) => nMx(q)).join('+');
/** 「長方形で囲んでも同じ」というたしかめ */
export function boxCheck(ps: readonly Pt[], S: Rat): string {
  const B = boxOf(ps),
    all = qmul(B.W, B.H);
  if (!B.pieces.length) return `方眼のます目を数えても、$${nMx(S)}$ ますぶん。合っている！`;
  const out = B.pieces.map((p) => p.S);
  return `長方形で囲んで、まわりをひく方法でも、$${nMx(all)}-${out.length > 1 ? `(${plus(out)})` : nMx(out[0])}=${nMx(S)}$。合っている！`;
}
/** 直角三角形は、直角をはさむ2辺が底辺と高さになる */
function whyCorner(p: Piece): Why {
  const [a, k, c] = p.p,
    d: Pt = [qsub(qadd(a[0], c[0]), k[0]), qsub(qadd(a[1], c[1]), k[1])],
    bd = new Board([a, k, c, d], { h: 180, least: 6, leastY: 5 }),
    h1 = flat(a, k),
    w1 = h1 ? ([a, k] as const) : ([k, c] as const),
    w2 = h1 ? ([k, c] as const) : ([a, k] as const);
  const base = [bd.fill('t', p.p, { pen: 'g', fill: 0.4, line: true, w: 1.8 }), ...bd.bar('w', w1[0], w1[1], nMx(p.w), { pen: 'b', w: 3.4 }), ...bd.bar('h', w2[0], w2[1], nMx(p.h), { pen: 'c', w: 3.4 }), bd.right('r', a, k, c)];
  return why('どうして、かけて半分なの？', '**直角をはさむ2つの辺**が、底辺と高さになる。同じ三角形を2つ合わせると、ちょうど長方形。', [
    { play: [bd.scene(base, 'まわりの直角三角形'), bd.scene([bd.fill('u', [a, d, c], { pen: 'g', fill: 0.14, line: true, w: 1.4 }), ...base], '同じ三角形を2つ合わせた長方形')], ms: 1200, note: `長方形は $${nMx(p.w)}×${nMx(p.h)}=${nMx(qmul(p.w, p.h))}$。直角三角形は、その半分で $${nMx(p.S)}$` },
  ]);
}
function boxArea(b: Builder, cx: Cx, ps: readonly Pt[], what: string): Rat {
  const B = boxOf(ps),
    { bd } = cx,
    S0 = qmul(B.W, B.H);
  const corner: Pt[] = [[B.x0, B.y0], [B.x1, B.y0], [B.x1, B.y1], [B.x0, B.y1]];
  const frame = bd.fill('box', corner, { pen: 'g', fill: 0.06, line: true, w: 2 });
  const f0 = cx.fig(`${pad(what)}を長方形で囲む`, [{ ...frame, hot: true }]);
  b.group({
    label: '長方形で囲む',
    goal: `${pad(what)}を囲む長方形の面積を求める`,
    desc: `軸に平行な辺が無いので、はしの点を通る長方形で囲む。面積は $${nMx(S0)}$`,
    quiz: askW('軸に平行な辺が無い。どうやって求める？', '長方形で囲んで、まわりをひく', [
      ['ななめの辺の長さを、目分量ではかる', '目分量では、正しい面積が出ないよ'],
      ['ます目の線の数を数えて、かける', '線の数と、長さはちがうよ。軸に平行な線で囲んでみよう'],
    ]),
  });
  cx.put('box', frame);
  b.step([eq('"よこ"', `${minus(B.x1, B.x0, 'b')}=${nMx(B.W)}`), eq('"たて"', `${minus(B.y1, B.y0, 'c')}=${nMx(B.H)}`)], { label: '長方形で囲む', desc: 'いちばん右と左の $x$ 座標、いちばん上と下の $y$ 座標から、よことたてが分かる', fig: f0, fresh: true, why: whyBox(ps, B.x0, B.x1, B.y0, B.y1, what) });
  const sides = [...bd.bar('bw', [B.x0, B.y0], [B.x1, B.y0], nMx(B.W), { pen: 'b', w: 3 }), ...bd.bar('bh', [B.x1, B.y0], [B.x1, B.y1], nMx(B.H), { pen: 'c', w: 3 })];
  b.step(eq('"長方形"', `#b{${nMx(B.W)}}×#c{${nMx(B.H)}}=${nMx(S0)}`), { label: '長方形の面積', desc: 'よこ×たて', fig: cx.fig(`長方形の面積は ${alt(nMx(S0))}`, sides), fresh: true });
  const P = B.pieces,
    firstT = P.findIndex((p) => p.t === 't');
  b.group({
    label: 'まわりの面積を求める',
    goal: '長方形の中の、いらない部分の面積を求める',
    desc: `まわりの部分は、合わせて $${nMx(sum(P.map((p) => p.S)))}$`,
    quiz: quizArea('直角三角形アの面積を求める式は？', P[0].w, P[0].h),
  });
  const mid = (p: Pt[]): Pt => [qmul(Q(1, p.length), sum(p.map((q) => q[0]))), qmul(Q(1, p.length), sum(p.map((q) => q[1])))];
  P.forEach((p, i) => {
    const now: Part[] = [bd.fill(`q${i}`, p.p, { pen: 'g', fill: 0.42, line: true, w: 1.6, hot: true })],
      nm = bd.note(`q${i}n`, mid(p.p), KANA[i]);
    /* 直角をはさむ2辺の長さ */
    const [a, k, c] = p.p,
      h1 = flat(a, k);
    const w1 = h1 ? ([a, k] as const) : ([k, c] as const),
      w2 = h1 ? ([k, c] as const) : ([a, k] as const);
    const dims = p.t === 't' ? [...bd.bar('pw', w1[0], w1[1], nMx(p.w), { pen: 'b', w: 3 }), ...bd.bar('ph', w2[0], w2[1], nMx(p.h), { pen: 'c', w: 3 })] : [...bd.bar('pw', p.p[0], p.p[1], nMx(p.w), { pen: 'b', w: 3 }), ...bd.bar('ph', p.p[1], p.p[2], nMx(p.h), { pen: 'c', w: 3 })];
    b.step(eq(KANA[i], `${p.t === 't' ? halfMx(p.w, p.h, true) : `#b{${nMx(p.w)}}×#c{${nMx(p.h)}}`}=${nMx(p.S)}`), {
      label: `${KANA[i].replace(/"/g, '')}の面積`,
      desc: p.t === 't' ? `よこ $${nMx(p.w)}$、たて $${nMx(p.h)}$ の直角三角形` : `よこ $${nMx(p.w)}$、たて $${nMx(p.h)}$ の長方形`,
      fig: cx.fig(`まわりの部分 ${KANA[i].replace(/"/g, '')}`, now, dims, [nm]),
      fresh: true,
      ...(i === firstT ? { why: whyCorner(p) } : {}),
    });
    cx.put(`q${i}`, [bd.fill(`q${i}`, p.p, { pen: 'g', fill: 0.26, line: true, w: 1.2 }), nm]);
  });
  const out = P.map((p) => p.S),
    S = qsub(S0, sum(out));
  b.group({
    label: '長方形からひく',
    goal: '長方形から、まわりの面積をぜんぶひく',
    desc: `$${nMx(S0)}$ から $${nMx(sum(out))}$ をひいて、$${nMx(S)}$`,
    quiz: ask('求める面積は、どれ？', `$${nMx(S)}$`, [
      [`$${nMx(sum(out))}$`, 'それは、まわりの部分の面積だよ'],
      out.length > 1 && [`$${nMx(qsub(S0, out[0]))}$`, 'まわりの部分は、ぜんぶひけたかな'],
      [`$${nMx(sHalf(B.W, B.H))}$`, '長方形の半分になるとは、かぎらないよ。まわりをひこう'],
      [`$${nMx(qadd(S, Q(1)))}$`, 'ひき算を、もう一度たしかめよう'],
    ]),
  });
  const shine = bd.fill('tri', ps, { fill: 0.34, line: true, hot: true });
  b.step(eq('"面積"', `${nMx(S0)}-${out.length > 1 ? `(${plus(out)})` : nMx(out[0])}`), { label: '式にする', desc: `長方形の面積 $${nMx(S0)}$ から、${P.map((_, i) => KANA[i].replace(/"/g, '')).join('・')} をひく`, fig: cx.fig('長方形から、まわりをひく', [shine]), fresh: true });
  b.step(eq('"面積"', nMx(S)), { label: '計算する', desc: `残った${what.startsWith('△') ? ` $${what}$ ` : `${what} `}の面積は $${nMx(S)}$`, fig: cx.fig(`面積は ${alt(nMx(S))}`, [shine]) });
  return S;
}

/* ---- たての線で分ける ---- */

function whyCut(L: Pt, V: Pt, Rr: Pt, D: Pt, n: readonly [string, string, string], BD: Rat): Why {
  const bd = new Board([L, V, Rr, D], { h: 200 });
  const f = (hot: 0 | 1 | 2): Scene =>
    bd.scene([bd.fill('a', [L, V, D], { fill: hot === 2 ? 0.06 : 0.26, line: true }), bd.fill('c', [Rr, V, D], { pen: 'd', fill: hot === 1 ? 0.06 : 0.26, line: true }), ...bd.bar('m', V, D, nMx(BD), { pen: 'c' }), ...(hot === 1 ? bd.bar('h1', L, [V[0], L[1]], nMx(qsub(V[0], L[0])), { pen: 'b', dash: true }) : []), ...(hot === 2 ? bd.bar('h2', [V[0], Rr[1]], Rr, nMx(qsub(Rr[0], V[0])), { pen: 'b', dash: true }) : []), ...bd.dot(n[0], L, { v: n[0] }), ...bd.dot(n[1], V, { v: n[1] }), ...bd.dot(n[2], Rr, { v: n[2] }), ...bd.dot('D', D, { v: 'D' })], 'たての線で、2つの三角形に分ける');
  return why('なぜ、たての線で分けるの？', `まん中の線 $${side(n[1], 'D')}$ は**たて**なので、長さがひき算で分かる。左右の三角形は、この線を**共通の底辺**にできる。`, [{ play: [f(0), f(1), f(2)], ms: 1300, note: `どちらの三角形も、底辺は $${side(n[1], 'D')}=${nMx(BD)}$。高さは、左右へのよこの長さ` }]);
}
/** まん中の頂点 V を通るたての線で、三角形を2つに分ける。ps は A・B・C の順 */
function cutArea(b: Builder, cx: Cx, ps: readonly Pt[], names: string): Rat {
  const order = [0, 1, 2].sort((i, j) => qnum(ps[i][0]) - qnum(ps[j][0]));
  const [L, V, R] = order.map((i) => ps[i]),
    [nL, nV, nR] = order.map((i) => names[i]) as [string, string, string],
    lr = through(L, R),
    { bd } = cx;
  const D: Pt = [V[0], yAt(lr, V[0])],
    onY = V[0].n === 0,
    cut: Ln = { a: Q0, b: Q0, h: V[0] };
  const BD = qabs(qsub(V[1], D[1])),
    sLR = side(nL, nR),
    sVD = side(nV, 'D');
  b.add(ctr(`"たての線 " x=${nMx(V[0])}`), {
    label: 'たての線で2つに分ける',
    goal: '底辺が読めるように、三角形を分ける',
    desc: onY ? `$${nV}$ は $y$ 軸の上の点。$y$ 軸で、左と右の三角形に分ける` : `左右のまん中にある頂点 $${nV}$ を通る、たての線で分ける`,
    fig: cx.fig(`${nV} を通るたての線で分ける`, bd.line('cut', cut, { pen: 'c', dash: true, w: 2.4 })),
    why: whyCut(L, V, R, D, [nL, nV, nR], BD),
    fresh: true,
    quiz: askW('底辺の長さが分かるように、どこで分ける？', `頂点 $${nV}$ を通る、たての線`, [
      /* 左右の辺の傾きが、符号だけちがうときは、角の2等分線がちょうどたての線になる */
      through(L, V).a.n * through(V, R).a.d !== -through(V, R).a.n * through(L, V).a.d && [`頂点 $${nV}$ の角を2等分する線`, 'それだと、また、ななめの線になる。長さが読めないよ'],
      [`辺 $${sLR}$ に垂直な線`, 'ななめの線の長さは、座標のひき算では出ないよ'],
      [`頂点 $${nL}$ を通る、たての線`, 'その線は三角形のはし。2つに分かれないよ'],
      [`頂点 $${nR}$ を通る、たての線`, 'その線は三角形のはし。2つに分かれないよ'],
    ]),
  });
  cx.put('cut', bd.line('cut', cut, { pen: 'g', dash: true, w: 1.6 }));
  const l = lineHand(b, cx, { P: L, Q: R, nP: nL, nQ: nR, name: `直線 ${sLR} `.trim(), id: 'lr', pen: 'd', w: 2 });
  cx.put('dD', bd.dot('D', D, { pen: 'e' }));
  b.add(ctr(onY ? nP('D', D) : `y=${subLine(l, V[0])}"、"${nP('D', D)}`), {
    label: '分けた点 D を求める',
    goal: `たての線と辺 ${sLR} の交点 D を求める`,
    desc: onY ? `$D$ は、直線 $${sLR}$ が $y$ 軸と交わる点。切片を見ればいい` : `直線 $${sLR}$ の式に、$${nV}$ と同じ $x=${nMx(V[0])}$ を入れる`,
    fig: cx.fig(`点 ${alt(nP('D', D))}`),
    fresh: true,
    quiz: ask('点 D の座標は、どれ？', `$${nP('', D)}$`, [
      [`$${nP('', midQ(L, R))}$`, `$D$ は $${sLR}$ の中点ではないよ。$x$ 座標は $${nV}$ と同じ`],
      [`$${nP('', [D[1], D[0]])}$`, '先に書くのが、$x$ 座標だよ'],
      [`$${nP('', V)}$`, `それは $${nV}$ の座標。直線 $${sLR}$ の式に入れよう`],
      [`$${nP('', [D[0], qadd(D[1], Q(1))])}$`, '$y$ 座標を、もう一度計算してみよう'],
    ]),
  });
  lenHand(b, cx, { id: 'vd', nm: sVD, P: V, Q: D, nP: nV, nQ: 'D', goal: '2つの三角形に共通の、底辺の長さを求める', one: true });
  const h1 = qsub(V[0], L[0]),
    h2 = qsub(R[0], V[0]),
    S1 = sHalf(BD, h1),
    S2 = sHalf(BD, h2),
    S = qadd(S1, S2);
  const tri = (k: 1 | 2, hot: boolean): Part => bd.fill(k === 1 ? 'ta' : 'tb', [k === 1 ? L : R, V, D], { pen: k === 1 ? 'a' : 'd', fill: hot ? 0.34 : 0.2, line: true, w: 1.6, hot });
  b.group({ label: '左の三角形の面積', goal: `底辺 ${sVD}、高さはよこの長さで計算する`, desc: `底辺 $${nMx(BD)}$、高さ $${nMx(h1)}$ で、面積は $${nMx(S1)}$`, quiz: quizMinus('左の三角形の高さ', V[0], L[0], 'x', V[1]) });
  b.step(eq('"左の高さ"', `${minus(V[0], L[0], 'b')}=${nMx(h1)}`), { label: '左の高さ', desc: `底辺がたてなので、高さはよこ。$${nL}$ から、たての線まで`, fig: cx.fig('左の三角形の高さ', [tri(1, true)], bd.bar('h1', L, [V[0], L[1]], nMx(h1), { pen: 'b', dash: true })), fresh: true });
  cx.put('ta', tri(1, false));
  b.step(eq('"左"', `${halfMx(BD, h1, false)}=${nMx(S1)}`), { label: '左の面積', desc: '底辺×高さ×$[1/2]$', fig: cx.fig('左の三角形の面積', bd.bar('h1', L, [V[0], L[1]], nMx(h1), { pen: 'b', dash: true })), fresh: true });
  b.group({ label: '右の三角形の面積', goal: '右の三角形も、同じ底辺で計算する', desc: `底辺 $${nMx(BD)}$、高さ $${nMx(h2)}$ で、面積は $${nMx(S2)}$`, quiz: quizArea('右の三角形の面積を求める式は？', BD, h2) });
  b.step(eq('"右の高さ"', `${minus(R[0], V[0], 'b')}=${nMx(h2)}`), { label: '右の高さ', desc: `たての線から、$${nR}$ まで`, fig: cx.fig('右の三角形の高さ', [tri(2, true)], bd.bar('h2', [V[0], R[1]], R, nMx(h2), { pen: 'b', dash: true })), fresh: true });
  cx.put('tb', tri(2, false));
  b.step(eq('"右"', `${halfMx(BD, h2, false)}=${nMx(S2)}`), { label: '右の面積', desc: `底辺は、左と同じ $${sVD}$`, fig: cx.fig('右の三角形の面積', bd.bar('h2', [V[0], R[1]], R, nMx(h2), { pen: 'b', dash: true })), fresh: true });
  b.add(eq('"面積"', `${nMx(S1)}+${nMx(S2)}=${nMx(S)}`), {
    label: '2つの面積をたす',
    goal: '左と右を合わせて、三角形全体の面積にする',
    desc: `左 $${nMx(S1)}$ と右 $${nMx(S2)}$ を合わせて、$${nMx(S)}$`,
    fig: cx.fig(`面積は ${alt(nMx(S))}`, [bd.fill('tri', ps, { fill: 0.1, line: true, hot: true })]),
    fresh: true,
    why: why('まとめて計算できないの？', '底辺が同じなので、**高さを先にたして**から計算しても同じ。', [{ lines: calc0(`[1/2]×${nMx(BD)}×(${nMx(h1)}+${nMx(h2)})=[1/2]×${nMx(BD)}×${nMx(qadd(h1, h2))}=${nMx(S)}`), note: `$${nMx(qadd(h1, h2))}$ は、$${nL}$ から $${nR}$ までの、よこの長さ` }]),
  });
  return S;
}

/** 三角形の求め方。軸に平行な辺があれば 'base' */
export type How = 'base' | 'box' | 'cut';
export function howOf(ps: readonly Pt[], want: 'auto' | 'box' | 'cut' = 'auto'): How {
  if ([[0, 1], [1, 2], [0, 2]].some(([i, j]) => qeq(ps[i][0], ps[j][0]) || qeq(ps[i][1], ps[j][1]))) return 'base';
  if (want !== 'auto') return want;
  /* まん中の頂点が y 軸の上なら、y 軸で分けるのがいちばん早い */
  const mid = [...ps].sort((p, q) => qnum(p[0]) - qnum(q[0]))[1];
  return mid[0].n === 0 ? 'cut' : 'box';
}
/** 底辺にする辺（軸に平行な辺のうち、軸の上・よこ・整数を先に）。[頂点, 底辺の左, 底辺の右] の番号 */
export function pickBase(ps: readonly Pt[]): [number, number, number] {
  const c = ([[2, 0, 1], [0, 1, 2], [1, 0, 2]] as [number, number, number][]).filter(([, i, j]) => qeq(ps[i][0], ps[j][0]) || qeq(ps[i][1], ps[j][1]));
  const cost = ([, i, j]: [number, number, number]): number => {
    const h = flat(ps[i], ps[j]);
    return (ps[i][h ? 1 : 0].n === 0 ? 0 : 2) + (h ? 0 : 1);
  };
  return c.sort((a, d) => cost(a) - cost(d))[0];
}
/** 三角形の面積（3つの求め方のどれか） */
export function areaAny(b: Builder, cx: Cx, ps: readonly Pt[], names: string, how: How): Rat {
  if (how === 'cut') return cutArea(b, cx, ps, names);
  if (how === 'box') return boxArea(b, cx, ps, `△${names}`);
  const [a, i, j] = pickBase(ps);
  return baseArea(b, cx, { A: ps[a], B: ps[i], C: ps[j], n: [names[a], names[i], names[j]], pick: true });
}
/** 別の求め方での、たしかめの文 */
export function areaCheck(ps: readonly Pt[], S: Rat, how: How): string {
  if (how !== 'box') return boxCheck(ps, S);
  const [L, V, R] = [...ps].sort((p, q) => qnum(p[0]) - qnum(q[0])),
    d = qabs(qsub(V[1], yAt(through(L, R), V[0]))),
    w = qsub(R[0], L[0]);
  return `まん中の頂点を通るたての線で分けても、たての線の長さが $${nMx(d)}$、左右のはばが $${nMx(w)}$ なので、$[1/2]×${nMx(d)}×${nMx(w)}=${nMx(S)}$。合っている！`;
}

/* ---- tri ---- */

interface TriP {
  k: 'tri';
  ps: Pt[];
  how: 'auto' | 'box' | 'cut';
}
const N3 = 'ABC';
const line3 = (ps: readonly Pt[]): string => ps.map((p, i) => nP(N3[i], p)).join('"、"');
const triCx = (t: TriP): Cx => {
  const bd = new Board(t.ps);
  return new Cx(bd).put('tri', bd.fill('tri', t.ps, { line: true, w: 2 })).put('pts', t.ps.flatMap((p, i) => bd.dot(N3[i], p)));
};
export const triMod: Mod<TriP> = {
  kind: {
    k: 'tri',
    name: '三角形の面積',
    group: '面積',
    sub: '3点の座標が分かっている',
    form: 'A（{0}，{1}）\nB（{2}，{3}）\nC（{4}，{5}）の △ABC の面積\nななめの辺だけのとき：{a}',
    f: [...ptF('A'), ...ptF('B'), ...ptF('C')],
    o: [
      {
        name: '軸に平行な辺が無いときの求め方',
        items: [
          { v: 'auto', t: 'おまかせ' },
          { v: 'box', t: '長方形で囲む' },
          { v: 'cut', t: 'たての線で分ける' },
        ],
      },
    ],
    ex: [vals('tri', [2, 5, -1, 1, 5, 1], ['auto']), vals('tri', [4, 5, 1, -2, 1, 4], ['auto']), vals('tri', [1, 1, 6, 3, 3, 6], ['box']), vals('tri', [-2, 1, 4, 4, 0, 0], ['cut'])],
    note: '原点 O を使うときは、$(0," "0)$ と入れる',
  },
  read(v: Vals): TriP {
    const ps = rPts(v, N3);
    needTri(ps[0], ps[1], ps[2]);
    return { k: 'tri', ps, how: rOpt(v, 0, ['auto', 'box', 'cut']) };
  },
  text: (t) => `3点 ${t.ps.map(tPt).join('、')} の三角形の面積`,
  ask: (t) => ({ text: `3点 $${line3(t.ps)}$ を頂点とする $△ABC$ の面積を求めよう。` }),
  start: () => '三角形の面積を、座標から求める',
  fig0: (t) => triCx(t).fig(`3点 ${t.ps.map((p, i) => alt(nP(N3[i], p))).join('、')} の三角形`),
  solve(t): KitSolution {
    const b = steps(),
      cx = triCx(t),
      how = howOf(t.ps, t.how);
    b.start(ctr(line3(t.ps)), { label: '点を図にする', goal: '三角形の面積を、座標から求める', desc: how === 'base' ? '3つの点を結ぶ。軸に平行な辺があるかを、まず見よう' : '3つの点を結ぶ。どの辺もななめで、軸に平行な辺が無い', fig: this.fig0(t) });
    const S = areaAny(b, cx, t.ps, N3, how);
    return b.done({ answer: `$${nMx(S)}$`, check: areaCheck(t.ps, S, how), doneGoal: '三角形の面積が求められた！' });
  },
};

/* ---- quad ---- */

const N4 = 'ABCD';
interface QuadP {
  k: 'quad';
  ps: Pt[];
  what: 'area' | 'half';
}
const line4 = (ps: readonly Pt[]): string[] => [ps.slice(0, 2).map((p, i) => nP(N4[i], p)).join('"、"'), ps.slice(2).map((p, i) => nP(N4[i + 2], p)).join('"、"')];
const quadCx = (t: QuadP, more: readonly Pt[] = [], later?: (b: Board) => Part[]): Cx => {
  const bd = new Board([...t.ps, ...more], later ? { later } : {});
  return new Cx(bd).put('tri', bd.fill('tri', t.ps, { line: true, w: 2 })).put('pts', t.ps.flatMap((p, i) => bd.dot(N4[i], p)));
};
const quadS = (ps: readonly Pt[]): Rat => qadd(areaQ(ps[0], ps[1], ps[2]), areaQ(ps[0], ps[2], ps[3]));

/** 軸に平行な2辺があれば台形として求める */
function trapezoid(b: Builder, cx: Cx, ps: readonly Pt[]): Rat | null {
  const par = (i: number): 0 | 1 | null => {
    const [p, q, r, s] = [ps[i], ps[(i + 1) % 4], ps[(i + 2) % 4], ps[(i + 3) % 4]];
    return qeq(p[1], q[1]) && qeq(r[1], s[1]) ? 1 : qeq(p[0], q[0]) && qeq(r[0], s[0]) ? 0 : null;
  };
  /* よこの2辺を先にさがす */
  const i = par(0) === 1 ? 0 : par(1) === 1 ? 1 : par(0) === 0 ? 0 : par(1) === 0 ? 1 : -1;
  if (i < 0) return null;
  const at = (k: number): Pt => ps[(i + k) % 4],
    nm = (k: number): string => N4[(i + k) % 4],
    h = par(i) === 1,
    ax = h ? 1 : 0;
  const s1 = side(nm(0), nm(1)),
    s2 = side(nm(2), nm(3)),
    para = (h ? par(i + 1) !== null : false) || same([qsub(at(1)[0], at(0)[0]), qsub(at(1)[1], at(0)[1])], [qsub(at(2)[0], at(3)[0]), qsub(at(2)[1], at(3)[1])]);
  const pen = h ? 'b' : 'c',
    { bd } = cx,
    /* となりの辺も軸に平行なら、長方形 */
    rect = para && qeq(at(0)[1 - ax], at(3)[1 - ax]);
  b.add(ctr(`${s1}"//"${s2}`), {
    label: '平行な辺を見つける',
    goal: '軸に平行な辺をさがして、図形の種類を決める',
    desc: `$${s1}$ と $${s2}$ は、どちらも $${h ? 'x' : 'y'}$ 軸に平行。${rect ? 'ほかの2辺も軸に平行なので、長方形（平行四辺形のなかま）' : para ? '長さも等しいので、平行四辺形' : 'だから、台形'}`,
    fig: cx.fig(`${s1} と ${s2} は平行`, [bd.seg('e1', at(0), at(1), { pen, w: 4, hot: true, par: 1 }), bd.seg('e2', at(2), at(3), { pen, w: 4, hot: true, par: 1 })]),
    why: why('なぜ、平行だと分かるの？', `$${s1}$ の両はしは、$${h ? 'y' : 'x'}$ 座標が同じ。$${s2}$ の両はしも、$${h ? 'y' : 'x'}$ 座標が同じ。だから、どちらも $${h ? 'x' : 'y'}$ 軸に平行。`, [
      { lines: [ctr(`${nP(nm(0), at(0))}"、"${nP(nm(1), at(1))}`), ctr(`${nP(nm(2), at(2))}"、"${nP(nm(3), at(3))}`)], note: `$${h ? 'y' : 'x'}$ 座標が、$${nMx(at(0)[ax])}$ どうし、$${nMx(at(2)[ax])}$ どうし` },
    ]),
    fresh: true,
    quiz: askW('この四角形は、どんな図形？', para ? '平行四辺形（長方形もふくむ）' : '台形', [
      [para ? '台形で、上底と下底の長さがちがう' : '平行四辺形', `$${s1}$ と $${s2}$ の長さを、くらべてみよう`],
      ['軸に平行な辺が無い四角形', `$${h ? 'y' : 'x'}$ 座標が同じ点の組をさがそう`],
    ]),
  });
  const a = lenHand(b, cx, { id: 'e1', nm: s1, P: at(0), Q: at(1), nP: nm(0), nQ: nm(1), goal: para ? '底辺の長さを、座標から求める' : '平行な2辺の長さを、座標から求める', one: true });
  const c = para ? a : lenHand(b, cx, { id: 'e2', nm: s2, P: at(2), Q: at(3), nP: nm(2), nQ: nm(3), goal: 'もう1つの平行な辺の長さを求める', one: true, why: false, quiz: false });
  const [lo, hi] = lt(at(0)[ax], at(2)[ax]) ? [at(0)[ax], at(2)[ax]] : [at(2)[ax], at(0)[ax]],
    H = qsub(hi, lo),
    pen2 = h ? 'c' : 'b';
  const F: Pt = h ? [at(3)[0], at(0)[1]] : [at(0)[0], at(3)[1]];
  b.add(eq('"高さ"', `${minus(hi, lo, pen2)}=${nMx(H)}`), {
    label: '高さを求める',
    goal: '平行な2辺の間の長さを求める',
    desc: `2つの辺の間のはばが、高さ。$${h ? 'y' : 'x'}$ 座標のひき算で $${nMx(H)}$`,
    fig: cx.fig('平行な2辺の間の高さ', bd.bar('hh', at(3), F, nMx(H), { pen: pen2, dash: true, hot: true })),
    why: why('高さは、どこではかるの？', `高さは、平行な2辺の**間のはば**。${h ? 'よこ' : 'たて'}の2辺の間なら、${h ? 'たて' : 'よこ'}にはかる。どこではかっても同じ長さ。`, [{ play: [0, 1].map((j) => { const e = at(3 - j), g: Pt = h ? [e[0], at(0)[1]] : [at(0)[0], e[1]]; return cx.fig('平行な2辺の間を、垂直にはかる', bd.bar('hh', e, g, nMx(H), { pen: pen2, dash: true })); }), ms: 1200, note: `どちらではかっても、$${nMx(H)}$` }], `ななめの辺 $${side(nm(0), nm(3))}$ の長さは、${qeq(at(0)[1 - ax], at(3)[1 - ax]) ? 'この図では高さと同じだけれど、いつもそうとはかぎらない' : '高さではない'}。`),
    fresh: true,
    quiz: quizMinus('高さ', hi, lo, h ? 'y' : 'x'),
  });
  cx.put('hh', bd.bar('hh', at(3), F, nMx(H), { pen: pen2, dash: true }));
  const S = para ? qmul(a, H) : sHalf(qadd(a, c), H);
  const p = h ? ['b', 'c'] : ['c', 'b'];
  const f = para ? `#${p[0]}{${nMx(a)}}×#${p[1]}{${nMx(H)}}` : `[1/2]×(#${p[0]}{${nMx(a)}}+#${p[0]}{${nMx(c)}})×#${p[1]}{${nMx(H)}}`;
  b.group({
    label: '面積を求める',
    goal: para ? '底辺×高さ で計算する' : '台形の公式で計算する',
    desc: para ? `平行四辺形の面積は、底辺×高さで $${nMx(S)}$` : `台形の面積は、(上底＋下底)×高さ×$[1/2]$ で $${nMx(S)}$`,
    quiz: ask('面積を求める式は、どれ？', `$${f.replace(/#[bc]\{([^{}]*)\}/g, '$1')}$`, para ? [[`$[1/2]×${nMx(a)}×${nMx(H)}$`, 'それは三角形の公式だよ'], [`$2×(${nMx(a)}+${nMx(H)})$`, 'それは、長方形のまわりの長さの式だよ'], [`$${nMx(a)}+${nMx(H)}$`, '長さをたしても、面積にはならないよ']] : [[`$(${nMx(a)}+${nMx(c)})×${nMx(H)}$`, '同じ台形を2つ合わせた、平行四辺形の面積になっているよ'], [`$[1/2]×${nMx(a)}×${nMx(c)}×${nMx(H)}$`, '上底と下底は、たしてから使うよ'], [`$[1/2]×${nMx(a)}×${nMx(H)}$`, 'もう1つの平行な辺も使おう']]),
  });
  b.step(eq('"面積"', f), { label: '公式に入れる', desc: para ? '底辺×高さ' : '(上底＋下底)×高さ×$[1/2]$', fig: cx.fig('底辺と高さが分かった四角形', [bd.fill('tri', ps, { fill: 0.3, line: true, hot: true })]), fresh: true, ...(para ? {} : { why: why('台形の公式は、どうしてこうなるの？', '**対角線で2つの三角形**に分けると、高さが同じで、底辺が上底と下底の三角形になる。', [{ lines: calc0(`[1/2]×${nMx(a)}×${nMx(H)}+[1/2]×${nMx(c)}×${nMx(H)}`), note: '2つの三角形の面積をたす' }, { lines: calc0(`[1/2]×(${nMx(a)}+${nMx(c)})×${nMx(H)}`), note: '同じ部分をまとめると、台形の公式になる' }]) }) });
  b.step(eq('"面積"', nMx(S)), { label: '計算する', desc: para ? `1目もりの正方形、$${nMx(S)}$ こ分の広さ` : `$${nMx(qadd(a, c))}×${nMx(H)}=${nMx(qmul(qadd(a, c), H))}$ の半分で、$${nMx(S)}$`, fig: cx.fig(`面積は ${alt(nMx(S))}`) });
  return S;
}
/** 対角線が軸に平行なら、それを共通の底辺にする */
function diagonal(b: Builder, cx: Cx, ps: readonly Pt[]): Rat | null {
  const k = [0, 1].find((i) => qeq(ps[i][0], ps[i + 2][0]) || qeq(ps[i][1], ps[i + 2][1]));
  if (k === undefined) return null;
  const P = ps[k],
    R = ps[k + 2],
    T = [ps[k + 1], ps[(k + 3) % 4]],
    nT = [N4[k + 1], N4[(k + 3) % 4]],
    s = N4[k] + N4[k + 2],
    h = flat(P, R),
    { bd } = cx;
  b.add(ctr(`"対角線 " ${s}`), {
    label: '対角線で分ける',
    goal: '長さが読める線で、2つの三角形に分ける',
    desc: `対角線 $${s}$ は、$${h ? 'x' : 'y'}$ 軸に平行。これを、2つの三角形の共通の底辺にする`,
    fig: cx.fig(`対角線 ${s} で2つに分ける`, [bd.seg('dg', P, R, { pen: h ? 'b' : 'c', w: 4, hot: true })]),
    why: why('なぜ、この対角線で分けるの？', `四角形の面積の公式は、そのままでは使えない。**軸に平行な対角線**で分ければ、底辺も高さも、座標のひき算で分かる。`, [{ fig: cx.fig(`対角線 ${s} で分けた2つの三角形`, [bd.fill('ta', [P, R, T[0]], { fill: 0.28, line: true }), bd.fill('tb', [P, R, T[1]], { pen: 'd', fill: 0.28, line: true }), bd.seg('dg', P, R, { pen: h ? 'b' : 'c', w: 4 })]), note: `$△${[...(N4[k] + N4[k + 2] + nT[0])].sort().join('')}$ と $△${[...(N4[k] + N4[k + 2] + nT[1])].sort().join('')}$。底辺は、どちらも $${s}$` }]),
    fresh: true,
    quiz: askW('どの線で分けると、計算しやすい？', `対角線 $${s}$`, [[`対角線 $${nT.slice().sort().join('')}$`, 'ななめの線は、長さがすぐには分からないよ'], ['向かい合う辺の、中点どうしを結ぶ線', '三角形に分かれないので、公式が使いにくいよ']]),
  });
  const L = lenHand(b, cx, { id: 'dg', nm: s, P, Q: R, nP: N4[k], nQ: N4[k + 2], goal: '共通の底辺の長さを求める', one: true });
  const S = T.map((A, i) => {
    const nm = `△${[...(s + nT[i])].sort().join('')}`,
      ax = h ? 1 : 0,
      [lo, hi] = lt(A[ax], P[ax]) ? [A[ax], P[ax]] : [P[ax], A[ax]],
      H = qsub(hi, lo),
      F: Pt = h ? [A[0], P[1]] : [P[0], A[1]],
      a = sHalf(L, H),
      f = bd.fill(i ? 'tb' : 'ta', [P, R, A], { pen: i ? 'd' : 'a', fill: 0.3, line: true, w: 1.6 });
    b.group({ label: `${nm} の面積`, goal: `底辺 ${s} と高さから、面積を求める`, desc: `底辺 $${nMx(L)}$、高さ $${nMx(H)}$ で、面積は $${nMx(a)}$`, quiz: i ? quizArea(`${nm} の面積を求める式は？`, L, H) : quizMinus('高さ', hi, lo, h ? 'y' : 'x', A[1 - ax]) });
    const hp = bd.bar('hh', A, F, nMx(H), { pen: h ? 'c' : 'b', dash: true });
    b.step(eq('"高さ"', `${minus(hi, lo, h ? 'c' : 'b')}=${nMx(H)}`), { label: '高さを求める', desc: `頂点 $${nT[i]}$ から、$${s}$ まで`, fig: cx.fig(`${nm} の高さ`, [{ ...f, hot: true }], hp), fresh: true, ...(i ? {} : { why: whyHeight({ A, B: P, C: R, n: [nT[0], N4[k], N4[k + 2]] }) }) });
    cx.put(i ? 'tb' : 'ta', f);
    b.step(eq(nm, `${halfMx(L, H, h)}=${nMx(a)}`), { label: '面積を計算する', desc: '底辺×高さ×$[1/2]$', fig: cx.fig(`${nm} の面積は ${alt(nMx(a))}`, hp), fresh: true });
    return a;
  });
  const all = qadd(S[0], S[1]);
  b.add(eq('"面積"', `${nMx(S[0])}+${nMx(S[1])}=${nMx(all)}`), { label: '2つの面積をたす', goal: '2つの三角形を合わせて、四角形にもどす', desc: `合わせて $${nMx(all)}$`, fig: cx.fig(`面積は ${alt(nMx(all))}`), fresh: true });
  return all;
}

/** 頂点 A を通って2等分する直線の、点のならび。U は面積の大きいほう（直線は、辺 UC の上の M を通る） */
function halfPlan(ps: readonly Pt[]): { U: Pt; T: Pt; nU: string; nT: string; E: Pt; M: Pt; eqS: boolean } {
  const [A, Bp, C, D] = ps;
  const s1 = areaQ(A, Bp, C),
    s2 = areaQ(A, C, D),
    big = !lt(s1, s2);
  const [U, T, nU, nT] = big ? [Bp, D, 'B', 'D'] : [D, Bp, 'D', 'B'];
  const E = cross(parallel(through(A, C), T), through(U, C))!;
  return { U, T, nU, nT, E, M: midQ(U, E), eqS: qeq(s1, s2) };
}
function quadHalf(t: QuadP): KitSolution {
  const [A, , C] = t.ps,
    H = halfPlan(t.ps),
    { U, T, nU, nT, E, M } = H,
    b = steps(),
    ac = through(A, C),
    cx = quadCx(t, H.eqS ? [] : [E], (bd) => [...bd.line('_1', ac), ...bd.line('_2', through(A, M)), ...(H.eqS ? [] : bd.line('_3', parallel(ac, T)))]),
    { bd } = cx,
    S = quadS(t.ps);
  b.start(line4(t.ps).map((s) => ctr(s)), { label: '点を図にする', goal: '頂点 A を通って、面積を2等分する直線を求める', desc: '4つの点を順に結ぶ。$A$ を通る直線で、面積を同じ大きさに分けたい', fig: cx.fig('四角形 ABCD') });
  const n2 = `△A${nT < 'C' ? `${nT}C` : `C${nT}`}`;
  if (H.eqS) {
    const s = areaQ(A, U, C);
    b.add([eq('△ABC', nMx(s)), eq('△ACD', nMx(s))], {
      label: '対角線で分けてみる',
      goal: 'まず、A を通る対角線 AC で分けてみる',
      desc: `対角線 $AC$ で分けた2つの三角形の面積が、どちらも $${nMx(s)}$。もう2等分できている`,
      fig: cx.fig('対角線 AC で、ちょうど半分に分かれる', [bd.fill('ta', [A, t.ps[1], C], { fill: 0.3, line: true }), bd.fill('tb', [A, C, t.ps[3]], { pen: 'd', fill: 0.3, line: true })]),
      why: why('なぜ、面積が同じだと分かるの？', `長方形で囲んで、まわりをひくと、どちらの三角形も $${nMx(s)}$ になる。`, [
        { text: `$△ABC$：${boxCheck([A, t.ps[1], C], s).replace('長方形で囲んで、まわりをひく方法でも、', '').replace('。合っている！', '')}` },
        { text: `$△ACD$：${boxCheck([A, C, t.ps[3]], s).replace('長方形で囲んで、まわりをひく方法でも、', '').replace('。合っている！', '')}` },
      ]),
      fresh: true,
      quiz: askW('面積を2等分する直線は、どこを通る？', '$A$ と $C$', [['$A$ と、辺 $BC$ の中点', `$△ABC$ と $△ACD$ の面積を、くらべてみよう`], ['$A$ と、辺 $CD$ の中点', `$△ABC$ と $△ACD$ の面積を、くらべてみよう`]]),
    });
    const l = lineHand(b, cx, { P: A, Q: C, nP: 'A', nQ: 'C', name: '直線 AC', id: 'ans', pen: 'a', w: 3.2 });
    return b.done({ answer: `$${lnMx(l)}$${l.h && !l.h.n ? '（$y$ 軸）' : ''}`, check: `四角形 $ABCD$ の面積は $${nMx(S)}$。対角線 $AC$ で分けると、$${nMx(s)}$ と $${nMx(s)}$ で、同じ大きさになる。`, doneGoal: '面積を2等分する直線が求められた！' });
  }
  const s = side(nU, 'C');
  b.add(ctr(`"四角形 "ABCD=△A${nU}E`), {
    label: '三角形に形を変える',
    goal: '面積を変えずに、四角形を三角形にする',
    desc: `$${nT}$ を、対角線 $AC$ に平行に動かして、直線 $${s}$ の上の点 $E$ にのせる。四角形が、同じ面積の $△A${nU}E$ になる`,
    fig: cx.fig(`${nT} を AC に平行に動かして、E にのせる`, [bd.seg('dg', A, C, { pen: 'd', dash: true, w: 2 }), ...bd.line('uc', through(U, C), { pen: 'g', w: 1.6 }), bd.seg('mv', T, E, { pen: 'd', w: 2.4, ends: '>' }), bd.fill('ta', [A, U, E], { fill: 0.2, line: true, w: 1.6 }), ...bd.dot('E', E, { v: 'E', pen: 'd' })]),
    why: whySlide(A, C, T, ['A', 'C', nT], E),
    fresh: true,
    quiz: askW(`${nT} をどう動かすと、面積が変わらない？`, `対角線 $AC$ に平行に動かす`, [[`辺 $${s}$ に平行に動かす`, `$${n2}$ の底辺を $AC$ と見よう。高さが変わらない動かし方は？`], ['$x$ 軸に平行に動かす', `$${n2}$ の底辺を $AC$ と見よう。高さが変わらない動かし方は？`]]),
  });
  cx.put('dg', bd.seg('dg', A, C, { pen: 'd', dash: true, w: 2 }));
  if (ac.h || !ac.a.n) b.add(ctr(`${ac.h ? 'x' : 'y'}=${nMx(ac.h ?? ac.b)}`), { label: 'AC の向きを見る', goal: 'AC に平行な直線をひく準備をする', desc: `$AC$ は、$${ac.h ? 'y' : 'x'}$ 軸に平行な直線`, fig: cx.fig('対角線 AC', [bd.seg('dg', A, C, { pen: 'd', w: 3, hot: true })]), fresh: true });
  else b.add(slopeLine(A, C, '"AC の傾き"'), { label: 'AC の傾きを求める', goal: 'AC に平行な直線をひくために、傾きを求める', desc: `$AC$ の傾きは $${nMx(ac.a)}$。平行な直線も、同じ傾き`, fig: cx.fig('対角線 AC の傾き', stairOf(cx, A, C)), fresh: true, why: whySlope(A, C) });
  const p = parHand(b, cx, { l: ac, nl: 'AC', P: T, nP: nT, id: 'par', pen: 'd' });
  const u = lineHand(b, cx, { P: U, Q: C, nP: nU, nQ: 'C', name: `直線 ${s}`, id: 'uc', pen: 'g', w: 2, why: false, quiz: false });
  meetHand(b, cx, { l: p, m: u, tl: '平行線', tm: `直線 ${s} `.trim(), n: 'E', pen: 'd', quiz: false, why: !!ac.h || !ac.a.n });
  cx.put('ta', bd.fill('ta', [A, U, E], { fill: 0.12, line: true, w: 1.6 }));
  midHand(b, cx, { P: U, Q: E, nP: nU, nQ: 'E', goal: `△A${nU}E を2等分するために、${side(nU, 'E')} の中点を求める`, why: whyMedian(A, U, E, ['A', nU, 'E']) });
  const l = lineHand(b, cx, { P: A, Q: M, nP: 'A', nQ: 'M', name: '直線 AM', id: 'ans', pen: 'a', w: 3.2, why: false, goal: 'A と M を通る直線の式を求める' });
  const h = areaQ(A, U, M);
  return b.done({ answer: `$${lnMx(l)}$${l.h && !l.h.n ? '（$y$ 軸）' : ''}`, check: `四角形 $ABCD$ の面積は $${nMx(S)}$。分けたあとの $△A${nU}M$ の面積は $${nMx(h)}$ で、ちょうど半分になっている。`, doneGoal: '面積を2等分する直線が求められた！' });
}
export const quadMod: Mod<QuadP> = {
  kind: {
    k: 'quad',
    name: '四角形',
    group: '面積',
    sub: '台形・4点の四角形、2等分も',
    form: 'A（{0}，{1}）\nB（{2}，{3}）\nC（{4}，{5}）\nD（{6}，{7}）の\n四角形 ABCD の {a}',
    f: [...ptF('A'), ...ptF('B'), ...ptF('C'), ...ptF('D')],
    o: [
      {
        name: '求めるもの',
        items: [
          { v: 'area', t: '面積' },
          { v: 'half', t: 'A を通る2等分の直線' },
        ],
      },
    ],
    ex: [vals('quad', [0, 4, 0, 0, 7, 0, 3, 4], ['area']), vals('quad', [1, 5, -2, 2, 3, -1, 6, 2], ['area']), vals('quad', [1, 5, 0, 1, 5, 0, 6, 4], ['area']), vals('quad', [1, 4, -1, 0, 5, 0, 4, 3], ['half'])],
    note: '4つの点は、まわりを順にたどるように入れる',
  },
  read(v: Vals): QuadP {
    const ps = rPts(v, N4),
      z = ps.map((p, i) => Math.sign(twice(p, ps[(i + 1) % 4], ps[(i + 2) % 4]).n));
    if (z.some((s) => !s)) throw new UserError('3つの点が一直線にならんでいます。四角形になる4点を入れてください');
    if (Math.abs(z.reduce((s, x) => s + x, 0)) !== 4) {
      if (z.reduce((s, x) => s + x, 0) === 0) throw new UserError('この順に結ぶと、辺どうしが交わってしまいます。まわりを順にたどるように、A、B、C、D を入れなおしてください');
      throw new UserError('へこんだ四角形になっています。対角線で2つの三角形に分けて、「三角形の面積」で1つずつ求めてください');
    }
    const what = rOpt(v, 0, ['area', 'half']);
    if (what === 'half') {
      const H = halfPlan(ps);
      if (H.E.some((q) => Math.abs(qnum(q)) > 60 || q.d > 100)) throw new UserError('途中の点が、図に入らないほど遠くになります。もう少し小さい数にしてください');
    }
    return { k: 'quad', ps, what };
  },
  text: (t) => (t.what === 'half' ? `A${tPt(t.ps[0])}を通り、四角形ABCDを2等分する直線` : `四角形 ${t.ps.map(tPt).join('')} の面積`),
  ask: (t) => ({ text: `4点 $${line4(t.ps).join('$、$')}$ を頂点とする四角形 $ABCD$ ${t.what === 'half' ? 'がある。頂点 $A$ を通り、この四角形の面積を2等分する直線の式を求めよう。' : 'の面積を求めよう。'}` }),
  start: (t) => (t.what === 'half' ? '面積を2等分する直線の式を求める' : '四角形の面積を、座標から求める'),
  fig0: (t) => quadCx(t).fig('四角形 ABCD'),
  solve(t): KitSolution {
    if (t.what === 'half') return quadHalf(t);
    const b = steps(),
      cx = quadCx(t);
    b.start(line4(t.ps).map((s) => ctr(s)), { label: '点を図にする', goal: '四角形の面積を、座標から求める', desc: '4つの点を順に結ぶ。軸に平行な辺や対角線があるかを、まず見よう', fig: this.fig0(t) });
    let boxed = false;
    const S = trapezoid(b, cx, t.ps) ?? diagonal(b, cx, t.ps) ?? ((boxed = true), boxArea(b, cx, t.ps, '四角形 ABCD'));
    const [p, q, r, s] = t.ps;
    return b.done({ answer: `$${nMx(S)}$`, check: boxed ? `対角線 $AC$ で分けて、2つの三角形を1つずつ求めても、$${nMx(areaQ(p, q, r))}+${nMx(areaQ(p, r, s))}=${nMx(S)}$。合っている！` : boxCheck(t.ps, S), doneGoal: '四角形の面積が求められた！' });
  },
};
