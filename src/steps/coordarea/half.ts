/* 面積を2等分する直線。
 *   half  三角形の頂点を通る（向かい合う辺の中点を通す）
 *   halfp 辺の上の点を通る（半分の面積から逆算する・平行に動かす）
 *   pgh   平行四辺形（対角線の交点を通す） */
import { Q, Q0, qabs, qadd, qdiv, qeq, qmul, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import type { Scene } from '../../figure/scene.ts';
import { steps, why, type Builder } from '../../kit/build.ts';
import { ctr, eq } from '../../kit/line.ts';
import type { KitSolution, Why } from '../../kit/theme.ts';
import { rOpt, vals, type Vals } from '../../kit/vals.ts';
import { nMx } from '../../math/num.ts';
import { alt, areaQ, ask, askW, between, cross, isOn, ln, lnMx, lt, midQ, minus, nP, needTri, pMxy, parallel, ptF, rQ, rPts, same, side, tPt, through, twice, type Ln, type Mod, type Pt } from './base.ts';
import { Board, Cx, type Part } from './board.ts';
import { halfMx, lineHand, meetHand, midHand, parHand, sHalf, slopeLine, stairOf } from './hands.ts';
import { flat, whyBack, whyMedian, whySlide, whySlope } from './whys.ts';

const N3 = 'ABC';
const line3 = (ps: readonly Pt[]): string => ps.map((p, i) => nP(N3[i], p)).join('"、"');
const triCx = (ps: readonly Pt[], more: readonly Pt[] = [], later?: (b: Board) => Part[]): Cx => {
  const bd = new Board([...ps, ...more], later ? { later } : {});
  return new Cx(bd).put('tri', bd.fill('tri', ps, { line: true, w: 2 })).put('pts', ps.flatMap((p, i) => bd.dot(N3[i], p)));
};

/* ---- half ---- */

interface HalfP {
  k: 'half';
  ps: Pt[];
  v: 0 | 1 | 2;
}
/** 頂点 A・向かいの辺 BC から、2等分の直線を求める（half と、中点だった halfp で使う） */
function median(b: Builder, cx: Cx, V: Pt, U: Pt, W: Pt, n: readonly [string, string, string]): { l: Ln; M: Pt } {
  const { bd } = cx,
    s = side(n[1], n[2]),
    M = midQ(U, W);
  /* 二等辺三角形では、角の2等分線も、垂直な線も、中点を通る。まちがいの選択肢にできない */
  const d2 = (q: Pt): Rat => qadd(qmul(qsub(q[0], V[0]), qsub(q[0], V[0])), qmul(qsub(q[1], V[1]), qsub(q[1], V[1]))),
    iso = qeq(d2(U), d2(W));
  b.add(ctr(`${side(n[1], 'M')}=${side(n[2], 'M')}`), {
    label: '通る点を考える',
    goal: '面積を2等分するには、どこを通ればいいかを考える',
    desc: `向かい合う辺 $${s}$ の**中点** $M$ を通ればよい。底辺が等しく、高さが共通の、2つの三角形に分かれる`,
    fig: cx.fig(`${n[0]} と、辺 ${s} の中点を結ぶ`, [bd.fill('ta', [V, U, M], { fill: 0.26, line: true, w: 1.6 }), bd.fill('tb', [V, M, W], { pen: 'd', fill: 0.26, line: true, w: 1.6 }), bd.seg('mh1', U, M, { pen: 'b', w: 3.4, tick: 1 }), bd.seg('mh2', M, W, { pen: 'b', w: 3.4, tick: 1 })], bd.dot('M', M, { v: 'M', pen: 'a', hot: true })),
    why: whyMedian(V, U, W, n),
    fresh: true,
    quiz: askW(`${n[0]} を通って面積を2等分する直線は？`, `辺 $${s}$ の中点を通る直線`, [
      !iso && [`角 $${n[0]}$ を2等分する直線`, '角が同じでも、面積が同じとはかぎらないよ。底辺と高さで考えよう'],
      !iso && [`辺 $${s}$ に垂直な直線`, '垂直にひいても、底辺の長さが同じとはかぎらないよ'],
      [`辺 $${s}$ に平行な直線`, `それだと、辺 $${s}$ と交わらず、三角形が分かれないよ`],
      [`辺 $${s}$ の、どこを通ってもよい`, '通る所が動くと、2つの三角形の底辺の長さはどうなるかな'],
    ]),
  });
  cx.put('ta', bd.fill('ta', [V, U, M], { fill: 0.1 })).put('tb', bd.fill('tb', [V, M, W], { pen: 'd', fill: 0.16 }));
  midHand(b, cx, { P: U, Q: W, nP: n[1], nQ: n[2] });
  const l = lineHand(b, cx, { P: V, Q: M, nP: n[0], nQ: 'M', name: `直線 ${side(n[0], 'M')}`, id: 'ans', pen: 'a', w: 3.2, more: [[through(V, U), `それは、辺 $${side(n[0], n[1])}$ の直線だよ`]] });
  return { l, M };
}
export const halfMod: Mod<HalfP> = {
  kind: {
    k: 'half',
    name: '頂点を通る2等分',
    group: '2等分・等積変形',
    sub: '三角形の頂点を通る直線',
    form: 'A（{0}，{1}）\nB（{2}，{3}）\nC（{4}，{5}）の △ABC を、\n頂点 {a} を通って2等分する直線',
    f: [...ptF('A'), ...ptF('B'), ...ptF('C')],
    o: [{ name: '通る頂点', items: [...N3].map((n) => ({ v: n.toLowerCase(), t: n })) }],
    ex: [vals('half', [1, 6, -2, 0, 6, 2], ['a']), vals('half', [4, 6, 0, 0, 8, 0], ['b']), vals('half', [3, 5, 1, -1, 5, 1], ['a'])],
  },
  read(v: Vals): HalfP {
    const ps = rPts(v, N3);
    needTri(ps[0], ps[1], ps[2]);
    return { k: 'half', ps, v: 'abc'.indexOf(rOpt(v, 0, ['a', 'b', 'c'])) as 0 | 1 | 2 };
  },
  text: (t) => `${N3[t.v]}を通り、${t.ps.map(tPt).join('')}の三角形を2等分する直線`,
  ask: (t) => ({ text: `3点 $${line3(t.ps)}$ を頂点とする $△ABC$ がある。頂点 $${N3[t.v]}$ を通り、$△ABC$ の面積を2等分する直線の式を求めよう。` }),
  start: () => '面積を2等分する直線の式を求める',
  fig0: (t) => triCx(t.ps).fig(`三角形 ABC。頂点 ${N3[t.v]} を通る直線で2等分したい`),
  solve(t): KitSolution {
    const b = steps(),
      [i, j] = [0, 1, 2].filter((k) => k !== t.v),
      V = t.ps[t.v],
      cx = triCx(t.ps, [], (bd) => bd.line('_', through(V, midQ(t.ps[i], t.ps[j]))));
    b.start(ctr(line3(t.ps)), { label: '点を図にする', goal: '面積を2等分する直線の式を求める', desc: `$${N3[t.v]}$ を通る直線で、$△ABC$ を同じ面積の2つに分けたい`, fig: this.fig0(t) });
    const { l, M } = median(b, cx, V, t.ps[i], t.ps[j], [N3[t.v], N3[i], N3[j]]);
    const S = areaQ(t.ps[0], t.ps[1], t.ps[2]),
      h = areaQ(V, t.ps[i], M);
    return b.done({ answer: `$${lnMx(l)}$${l.h && !l.h.n ? '（$y$ 軸）' : ''}`, check: `長方形で囲む方法で面積を調べると、$△ABC$ は $${nMx(S)}$、$△${[N3[t.v], N3[i], 'M'].sort().join('')}$ は $${nMx(h)}$。ちょうど半分になっている！`, doneGoal: '面積を2等分する直線が求められた！' });
  },
};

/* ---- halfp ---- */

interface HalfpP {
  k: 'halfp';
  ps: Pt[];
  P: Pt;
  want: 'line' | 'pt';
}
/** P のある辺 UV（U は P から遠いほうのはし）と、向かいの頂点 W。答えの Q は、辺 UW の上 */
function sideOf(t: HalfpP): { iu: number; iv: number; iw: number; Q: Pt; mid: boolean } {
  const [i, j] = ([[0, 1], [1, 2], [0, 2]] as const).find(([a, c]) => between(t.P, t.ps[a], t.ps[c]))!;
  const iw = 3 - i - j;
  const d = (k: number): Rat => qadd(qabs(qsub(t.ps[k][0], t.P[0])), qabs(qsub(t.ps[k][1], t.P[1])));
  const [iu, iv] = lt(d(i), d(j)) ? [j, i] : [i, j];
  const U = t.ps[iu],
    W = t.ps[iw],
    M = midQ(U, t.ps[iv]);
  if (qeq(d(i), d(j))) return { iu: i, iv: j, iw, Q: W, mid: true };
  return { iu, iv, iw, Q: cross(parallel(through(t.P, W), M), through(U, W))!, mid: false };
}
/** 底辺が軸に平行：半分の面積から、Q の高さを逆算する */
function byArea(b: Builder, cx: Cx, t: HalfpP): void {
  const { iu, iv, iw, Q: X } = sideOf(t),
    [U, V, W] = [t.ps[iu], t.ps[iv], t.ps[iw]],
    [nU, nV, nW] = [N3[iu], N3[iv], N3[iw]],
    { bd } = cx,
    f = flat(U, V),
    i = f ? 0 : 1,
    ax = f ? 1 : 0,
    w = f ? 'y' : 'x',
    pen = f ? 'b' : 'c',
    pen2 = f ? 'c' : 'b';
  const s = side(nU, nV),
    sP = side(nU, 'P'),
    base = qabs(qsub(U[i], V[i])),
    H = qabs(qsub(W[ax], U[ax])),
    S = sHalf(base, H),
    hf = qmul(Q(1, 2), S),
    p = qabs(qsub(U[i], t.P[i])),
    h = qdiv(qmul(Q(2), hf), p);
  const F: Pt = f ? [W[0], U[1]] : [U[0], W[1]];
  const mm = (a: Rat, c: Rat): string => (lt(a, c) ? minus(c, a) : minus(a, c));
  b.group({
    label: '半分の面積を求める',
    goal: '△ABC の面積から、半分の面積を計算する',
    desc: `$△ABC$ の面積は $${nMx(S)}$。その半分は $${nMx(hf)}$`,
    quiz: ask('半分の面積は、いくつ？', `$${nMx(hf)}$`, [
      [`$${nMx(S)}$`, 'それは、$△ABC$ 全体の面積。半分にしよう'],
      [`$${nMx(qmul(Q(2), S))}$`, '三角形の面積の $[1/2]$ をわすれていないかな'],
      [`$${nMx(qadd(hf, Q(1)))}$`, '底辺と高さを、もう一度たしかめよう'],
    ]),
  });
  b.step([eq(s, `${mm(U[i], V[i])}=#${pen}{${nMx(base)}}`), eq('"高さ"', `${mm(W[ax], U[ax])}=#${pen2}{${nMx(H)}}`)], { label: '底辺と高さを求める', desc: `$${s}$ は $${f ? 'x' : 'y'}$ 軸に平行なので、底辺にする。高さは、$${nW}$ から $${s}$ まで`, fig: cx.fig('三角形 ABC の底辺と高さ', bd.bar('base', U, V, nMx(base), { pen }), bd.bar('hh', W, F, nMx(H), { pen: pen2, dash: true })), fresh: true });
  b.step(eq('△ABC', `${halfMx(base, H, f)}=${nMx(S)}`), { label: '全体の面積', desc: '底辺×高さ×$[1/2]$', fresh: true });
  b.step(eq('"半分"', `${nMx(S)}÷2=${nMx(hf)}`), { label: '半分にする', desc: `直線で分けた片方の面積が、$${nMx(hf)}$ になればよい`, fresh: true, why: whyArea(t, cx) });
  /* 高さが求まるまでは、Q を仮の場所に置く（本当の場所にかくと、答えが図から読めてしまう） */
  const q0: Pt = [qadd(X[0], qmul(Q(1, 3), qsub(W[0], X[0]))), qadd(X[1], qmul(Q(1, 3), qsub(W[1], X[1])))];
  const tri = bd.fill('ta', [U, t.P, q0], { fill: 0.32, line: true, w: 1.8 });
  cx.put('ta', tri).put('dQ', bd.dot('Q', q0, { v: 'Q', pen: 'a' }));
  const far = lenOfSide(U, W, X);
  b.add(ctr(`△${[nU, 'P', 'Q'].sort().join('')}=${nMx(hf)}`), {
    label: 'Q がある辺を決める',
    goal: `P を通る直線が、どの辺と交わるかを考える`,
    desc: `$P$ は $${nV}$ に近いので、$${sP}$ のほうが長い。$${nU}$ をふくむほうの三角形を半分にすると、もう1つの交点 $Q$ は辺 $${side(nU, nW)}$ の上にくる`,
    fig: cx.fig(`辺 ${side(nU, nW)} の上に Q をとる`, [{ ...tri, hot: true }]),
    why: whySide(t, cx, [nU, nV, nW], far),
    fresh: true,
    quiz: askW('もう1つの交点 Q は、どの辺の上にくる？', `辺 $${side(nU, nW)}$`, [
      [`辺 $${side(nV, nW)}$`, `$P$ と $${nW}$ を結ぶと、どちらの三角形が大きいかな`],
      [`頂点 $${nW}$（いつも頂点を通る）`, '頂点を通るのは、$P$ が辺の中点のときだけだよ'],
    ]),
  });
  b.group({
    label: `Q の高さを求める`,
    goal: `底辺を ${sP} として、半分の面積になる高さを求める`,
    desc: `底辺 $${sP}=${nMx(p)}$ で面積が $${nMx(hf)}$ になるには、高さが $${nMx(h)}$`,
    quiz: ask('Q の高さは、いくつになればいい？', `$${nMx(h)}$`, [
      [`$${nMx(qdiv(hf, p))}$`, '三角形の面積には、$[1/2]$ がついているよ'],
      [`$${nMx(qmul(Q(1, 2), H))}$`, '底辺の長さも変わっているよ。半分の面積から計算しよう'],
      [`$${nMx(qadd(h, Q(1)))}$`, '底辺と高さで、面積をたしかめてみよう'],
    ]),
  });
  const foot = (q: Pt): Pt => (f ? [q[0], U[1]] : [U[0], q[1]]);
  const bs = bd.bar('base', U, t.P, nMx(p), { pen });
  b.step(ctr(`[1/2]×#${pen}{${nMx(p)}}×h=${nMx(hf)}`), { label: '面積の式をつくる', desc: `底辺は $${sP}=${mm(U[i], t.P[i])}=${nMx(p)}$。高さを $h$ とおく。図の $Q$ は、まだ仮の場所`, fig: cx.fig(`底辺 ${sP} の三角形`, bs, bd.bar('hh', q0, foot(q0), 'h', { pen: pen2, dash: true })), fresh: true, why: whyBack(p, hf, h) });
  cx.put('ta', bd.fill('ta', [U, t.P, X], { fill: 0.32, line: true, w: 1.8 })).put('dQ', bd.dot('Q', X, { v: 'Q', pen: 'a' }));
  b.step(ctr(`h=${nMx(hf)}×2÷${nMx(p)}=#${pen2}{${nMx(h)}}`), { label: '高さを求める', desc: `両辺を 2倍して、$${nMx(p)}$ でわる`, fig: cx.fig(`高さは ${alt(nMx(h))}`, bs, bd.bar('hh', X, foot(X), nMx(h), { pen: pen2, dash: true })), fresh: true });
  const up = lt(U[ax], W[ax]),
    g: Ln = f ? ln(0, X[1]) : { a: Q0, b: Q0, h: X[0] };
  b.add(ctr(`${w}=${nMx(U[ax])}${up ? '+' : '-'}${nMx(h)}=${nMx(X[ax])}`), {
    label: `Q の ${w} 座標を求める`,
    goal: '底辺の場所と高さから、Q の座標を1つ決める',
    desc: `底辺 $${s}$ は $${w}=${nMx(U[ax])}$ の所。そこから $${nW}$ のほうへ $${nMx(h)}$ 進む`,
    fig: cx.fig(`Q は ${w}＝${alt(nMx(X[ax]))} の所にある`, bd.line('gq', g, { pen: 'a', dash: true, w: 2 })),
    fresh: true,
  });
  const u = lineHand(b, cx, { P: U, Q: W, nP: nU, nQ: nW, name: `直線 ${side(nU, nW)}`, id: 'uw', pen: 'g', w: 2, quiz: false });
  meetHand(b, cx, { l: u, m: g, tl: `直線 ${side(nU, nW)} `.trim(), tm: `${w}＝${alt(nMx(X[ax]))}`, n: 'Q', pen: 'a', goal: 'Q の、もう1つの座標を求める', short: true });
}
/** 中点を通る方法が使えないので、面積から考えるわけ */
function whyArea(t: HalfpP, cx: Cx): Why {
  const { iu, iw, Q: X } = sideOf(t),
    [U, W] = [t.ps[iu], t.ps[iw]],
    all = areaQ(t.ps[0], t.ps[1], t.ps[2]);
  const at = (k: Rat): Pt => [qadd(X[0], qmul(k, qsub(W[0], X[0]))), qadd(X[1], qmul(k, qsub(W[1], X[1])))],
    low = midQ(U, X);
  const f = (q: Pt): Scene => cx.fig('P を通る直線で分けた三角形', [cx.bd.fill('ta', [U, t.P, q], { fill: 0.32, line: true, w: 1.8 })], cx.bd.dot('mv', q, { v: '', pen: 'a' }));
  return why('なぜ、面積を先に求めるの？', `$P$ が辺の中点ではないので、頂点を通る線では半分にならない。**片方の面積が、全体の半分**になる所をさがす。`, [
    { play: [f(low), f(at(Q(3, 4))), f(X)], ms: 1200, note: `もう1つの交点が動くと、青い面積が変わる。全体が $${nMx(all)}$ なので、$${nMx(qmul(Q(1, 2), all))}$ になる所で止める` },
  ]);
}
const lenOfSide = (U: Pt, W: Pt, X: Pt): Rat => (qeq(U[0], W[0]) ? qdiv(qsub(X[1], U[1]), qsub(W[1], U[1])) : qdiv(qsub(X[0], U[0]), qsub(W[0], U[0])));
function whySide(t: HalfpP, cx: Cx, [nU, nV, nW]: readonly [string, string, string], _r: Rat): Why {
  const { iu, iv, iw } = sideOf(t),
    [U, V, W] = [t.ps[iu], t.ps[iv], t.ps[iw]],
    { bd } = cx;
  const a1 = areaQ(U, t.P, W),
    a2 = areaQ(V, t.P, W);
  return why(
    'なぜ、その辺と交わるの？',
    `まず $P$ と $${nW}$ を結んでみる。$${nU}$ のほうが**半分より大きい**。だから、直線を $${nU}$ のがわへ動かして、ちょうど半分にする。`,
    [{ fig: bd.scene([bd.fill('q1', [U, t.P, W], { fill: 0.28, line: true }), bd.fill('q2', [V, t.P, W], { pen: 'd', fill: 0.28, line: true }), ...bd.dot(nU, U, { v: nU }), ...bd.dot(nV, V, { v: nV }), ...bd.dot(nW, W, { v: nW }), ...bd.dot('P', t.P, { v: 'P', pen: 'e' })], 'P と向かいの頂点を結んだ図'), note: `$P$ と $${nW}$ で分けると、面積は $${nMx(a1)}$ と $${nMx(a2)}$。まだ、同じ大きさではない` }],
    'いつも頂点と中点を通るわけではないよ。通る点が決まっているときは、その点から考えよう。',
  );
}
/** どの辺もななめ：中点と平行線で求める */
function byPar(b: Builder, cx: Cx, t: HalfpP): void {
  const { iu, iv, iw, Q: X } = sideOf(t),
    [U, V, W] = [t.ps[iu], t.ps[iv], t.ps[iw]],
    [nU, nV, nW] = [N3[iu], N3[iv], N3[iw]],
    { bd } = cx,
    M = midQ(U, V),
    pw = through(t.P, W),
    s = side(nU, nV);
  const tri3 = (a: string): string => `△${[...a].sort().join('')}`;
  b.add(eq(tri3(`${nU}M${nW}`), `[1/2]△ABC`), {
    label: 'まず中点で半分にする',
    goal: '分かりやすい2等分から始める',
    desc: `$${s}$ の中点を $M$ とすると、$${nW}M$ で面積が半分に分かれる。でも、この線は $P$ を通らない`,
    fig: cx.fig(`中点 M と ${nW} を結ぶと、半分になる`, [bd.fill('ta', [U, M, W], { fill: 0.28, line: true, w: 1.6 })], bd.dot('M', M, { v: 'M', pen: 'd' })),
    why: whyMedian(W, U, V, [nW, nU, nV]),
    fresh: true,
    quiz: askW('まず、どこを通る線なら半分になる？', `$${nW}$ と、辺 $${s}$ の中点`, [[`$${nW}$ と $P$`, `$P$ は $${s}$ のまん中ではないので、半分にならないよ`], [`$P$ と、辺 $${side(nU, nW)}$ の中点`, 'どちらの辺も分けると、小さくなりすぎるよ']]),
  });
  midHand(b, cx, { P: U, Q: V, nP: nU, nQ: nV });
  b.add(ctr(`△PMQ=△${[...`M${nW}Q`].sort((p, q) => 'PABCMQ'.indexOf(p) - 'PABCMQ'.indexOf(q)).join('')}`), {
    label: `${nW} を平行に動かす`,
    goal: '面積を変えずに、P を通る線にする',
    desc: `$M$ を通り、$P${nW}$ に平行な直線と、辺 $${side(nU, nW)}$ の交点を $Q$ とする。$${nW}$ を $P$ に動かしても、面積は変わらない`,
    fig: cx.fig('MQ と平行に、頂点を P へ動かす', [bd.fill('ta', [U, t.P, X], { fill: 0.28, line: true, w: 1.6 }), bd.seg('mq', M, X, { pen: 'd', dash: true, w: 2.4 }), bd.seg('pw', W, t.P, { pen: 'd', w: 2.4, ends: '>' })], bd.dot('Q', X, { v: 'Q', pen: 'a', hot: true })),
    why: whySlide(M, X, W, ['M', 'Q', nW], t.P),
    fresh: true,
    quiz: askW('面積を変えずに、線を P までずらすには？', `$P${nW}$ に平行な線を使う`, [[`$${s}$ に平行な線を使う`, `動かしたいのは、頂点 $${nW}$ から $P$ まで。その向きに平行な底辺が必要だよ`], [`$${side(nU, nW)}$ に垂直な線を使う`, '面積が変わらないのは、底辺に平行に動かしたときだよ']]),
  });
  cx.put('ta', bd.fill('ta', [U, t.P, X], { fill: 0.16, line: true, w: 1.4 })).put('dQ', bd.dot('Q', X, { v: 'Q', pen: 'a' })).put('pw', bd.seg('pw', W, t.P, { pen: 'd', w: 2 }));
  if (!pw.h && pw.a.n) b.add(slopeLine(t.P, W, `"P${nW} の傾き"`), { label: `P${nW} の傾きを求める`, goal: '平行な直線をひくために、傾きを求める', desc: `$P${nW}$ の傾きは $${nMx(pw.a)}$`, fig: cx.fig(`P${nW} の傾き`, stairOf(cx, t.P, W)), fresh: true, why: whySlope(t.P, W) });
  const m = parHand(b, cx, { l: pw, nl: `P${nW}`, P: M, nP: 'M', id: 'mq', pen: 'd' });
  const u = lineHand(b, cx, { P: U, Q: W, nP: nU, nQ: nW, name: `直線 ${side(nU, nW)}`, id: 'uw', pen: 'g', w: 2, why: false, quiz: false });
  meetHand(b, cx, { l: m, m: u, tl: '平行線', tm: `直線 ${side(nU, nW)} `.trim(), n: 'Q', pen: 'a' });
}
export const halfpMod: Mod<HalfpP> = {
  kind: {
    k: 'halfp',
    name: '辺の上の点で2等分',
    group: '2等分・等積変形',
    sub: '頂点を通らない2等分の直線',
    form: 'A（{0}，{1}）\nB（{2}，{3}）\nC（{4}，{5}）の △ABC を、辺の上の\n点P（{6}，{7}）を通って2等分する\n{a}',
    f: [...ptF('A'), ...ptF('B'), ...ptF('C'), ...ptF('P')],
    o: [
      {
        name: '求めるもの',
        items: [
          { v: 'line', t: '直線の式' },
          { v: 'pt', t: 'もう1つの交点 Q' },
        ],
      },
    ],
    ex: [vals('halfp', [2, 6, 0, 0, 8, 0, 6, 0], ['line']), vals('halfp', [0, 6, 0, 0, 5, 0, 0, 5], ['pt']), vals('halfp', [1, 7, -1, 1, 7, 1, -0.5, 2.5].map((x) => (x === -0.5 ? '-[1/2]' : x === 2.5 ? '[5/2]' : x)), ['pt'])],
    note: '点 $P$ は、三角形の辺の上（頂点ではない所）にとる',
  },
  read(v: Vals): HalfpP {
    const ps = rPts(v, N3);
    needTri(ps[0], ps[1], ps[2]);
    const P: Pt = [rQ(v.f[6], 'P の x 座標'), rQ(v.f[7], 'P の y 座標')];
    if (ps.some((p) => same(p, P))) throw new UserError('点 P が頂点と同じ場所です。「頂点を通る2等分」で解いてください');
    if (![[0, 1], [1, 2], [0, 2]].some(([i, j]) => between(P, ps[i], ps[j]))) throw new UserError('点 P が、三角形の辺の上にありません。辺の上の点にしてください');
    return { k: 'halfp', ps, P, want: rOpt(v, 0, ['line', 'pt']) };
  },
  text: (t) => `P${tPt(t.P)}を通り、${t.ps.map(tPt).join('')}の三角形を2等分`,
  ask: (t) => {
    const { iu, iv } = sideOf(t);
    return { text: `3点 $${line3(t.ps)}$ を頂点とする $△ABC$ の辺 $${side(N3[iu], N3[iv])}$ の上に、点 $${nP('P', t.P)}$ がある。$P$ を通り、$△ABC$ の面積を2等分する直線${t.want === 'line' ? 'の式を求めよう。' : 'と、もう1つの辺との交点 $Q$ の座標を求めよう。'}` };
  },
  start: (t) => (t.want === 'line' ? 'P を通り、面積を2等分する直線の式を求める' : '面積を2等分するときの、点 Q の座標を求める'),
  fig0: (t) => {
    const cx = triCx(t.ps, [t.P]);
    return cx.fig('三角形 ABC と、辺の上の点 P', cx.bd.dot('P', t.P, { pen: 'e' }));
  },
  solve(t): KitSolution {
    const b = steps(),
      { iu, iv, iw, Q: X, mid } = sideOf(t),
      cx = triCx(t.ps, [t.P], (bd) => bd.line('_', through(t.P, X)));
    cx.put('dP', cx.bd.dot('P', t.P, { pen: 'e' }));
    b.start(ctr(`${line3(t.ps)}`), { label: '点を図にする', goal: this.start(t), desc: `点 $${nP('P', t.P)}$ は、辺 $${side(N3[iu], N3[iv])}$ の上にある。頂点を通るとはかぎらない`, fig: this.fig0(t) });
    if (mid) {
      const s = side(N3[iu], N3[iv]),
        W = t.ps[iw],
        nW = N3[iw];
      b.add(eq(`${s}"の中点"`, pMxy(t.P)), {
        label: 'P の場所を見る',
        goal: 'P が、辺のどのあたりにあるかを調べる',
        desc: `$P$ は、ちょうど $${s}$ の中点。だから、向かい合う頂点 $${nW}$ を通れば、2等分になる。$Q$ は $${nW}$ と同じ点`,
        fig: cx.fig(`P は ${s} の中点`, [cx.bd.seg('mh1', t.ps[iu], t.P, { pen: 'b', w: 3.4, tick: 1 }), cx.bd.seg('mh2', t.P, t.ps[iv], { pen: 'b', w: 3.4, tick: 1 }), cx.bd.seg('pw', t.P, W, { pen: 'a', w: 3, hot: true })]),
        why: whyMedian(W, t.ps[iu], t.ps[iv], [nW, N3[iu], N3[iv]]),
        fresh: true,
        quiz: askW('この直線は、もう1つ、どこを通る？', `頂点 $${nW}$`, [[`辺 $${side(N3[iu], nW)}$ の中点`, 'それだと、4分の1の三角形ができてしまうよ'], [`辺 $${side(N3[iv], nW)}$ の中点`, 'それだと、4分の1の三角形ができてしまうよ']]),
      });
    } else if ([0, 1].some((k) => qeq(t.ps[iu][k], t.ps[iv][k]))) byArea(b, cx, t);
    else byPar(b, cx, t);
    let ans = `$${nP('Q', X)}$`;
    if (t.want === 'line') {
      cx.del('ext');
      const l = lineHand(b, cx, { P: t.P, Q: X, nP: 'P', nQ: mid ? N3[iw] : 'Q', name: mid ? `直線 P${N3[iw]}` : '直線 PQ', id: 'ans', pen: 'a', w: 3.2, why: mid, goal: 'P を通る、2等分の直線の式を求める' });
      ans = `$${lnMx(l)}$${l.h && !l.h.n ? '（$y$ 軸）' : ''}`;
    }
    const S = areaQ(t.ps[0], t.ps[1], t.ps[2]),
      h = areaQ(t.ps[iu], t.P, X);
    return b.done({ answer: ans, check: `長方形で囲む方法で面積を調べると、$△ABC$ は $${nMx(S)}$、分けた片方は $${nMx(h)}$。ちょうど半分になっている！`, doneGoal: '面積を2等分する直線が決まった！' });
  },
};

/* ---- pgh ---- */

interface PghP {
  k: 'pgh';
  ps: Pt[];
  P: Pt;
}
const N4 = 'ABCD';
const line4 = (ps: readonly Pt[]): string[] => [ps.slice(0, 2).map((p, i) => nP(N4[i], p)).join('"、"'), ps.slice(2).map((p, i) => nP(N4[i + 2], p)).join('"、"')];
const pghCx = (t: PghP): Cx => {
  const M = midQ(t.ps[0], t.ps[2]),
    bd = new Board([...t.ps, t.P], { later: (q) => q.line('_', through(t.P, M)) });
  return new Cx(bd).put('tri', bd.fill('tri', t.ps, { line: true, w: 2 })).put('pts', [...t.ps.flatMap((p, i) => bd.dot(N4[i], p)), ...bd.dot('P', t.P, { pen: 'e' })]);
};
function whyCenter(t: PghP): Why {
  const [A, B, C, D] = t.ps,
    M = midQ(A, C),
    bd = new Board(t.ps, { h: 210 });
  /* 中心を通る直線は、180°まわすと自分に重なる。A のある側と、C のある側が入れかわる */
  const cut = (k: number): Scene => {
    const p: Pt = [qadd(A[0], qmul(Q(k, 6), qsub(B[0], A[0]))), qadd(A[1], qmul(Q(k, 6), qsub(B[1], A[1])))],
      q: Pt = [qsub(qmul(Q(2), M[0]), p[0]), qsub(qmul(Q(2), M[1]), p[1])];
    return bd.scene([bd.fill('q1', [p, B, C, q], { fill: 0.28, line: true, w: 1.6 }), bd.fill('q2', [q, D, A, p], { pen: 'd', fill: 0.28, line: true, w: 1.6 }), bd.seg('cut', p, q, { pen: 'k', w: 3 }), ...t.ps.flatMap((v, i) => bd.dot(N4[i], v, { v: N4[i] })), ...bd.dot('M', M, { v: 'M', pen: 'e' })], '対角線の交点 M を通る直線で分けた平行四辺形');
  };
  return why('なぜ、対角線の交点を通ればいいの？', '平行四辺形は、対角線の交点 $M$ を中心に**180°まわすと、ぴったり重なる**。$M$ を通る直線で分けた2つの部分も、たがいに重なる。', [{ play: [cut(1), cut(3), cut(5), cut(2)], ms: 1200, note: '$M$ を通っていれば、どんな向きの直線でも、青と紫の形は合同。だから、面積も同じ' }]);
}
export const pghMod: Mod<PghP> = {
  kind: {
    k: 'pgh',
    name: '平行四辺形の2等分',
    group: '2等分・等積変形',
    sub: '対角線の交点を通る直線',
    form: 'A（{0}，{1}）\nB（{2}，{3}）\nC（{4}，{5}）\nD（{6}，{7}）の\n平行四辺形 ABCD を、\n点P（{8}，{9}）を通って2等分する\n直線の式',
    f: [...ptF('A'), ...ptF('B'), ...ptF('C'), ...ptF('D'), ...ptF('P')],
    ex: [vals('pgh', [1, 5, 0, 1, 6, 1, 7, 5, -1, 0]), vals('pgh', [0, 4, 0, 0, 6, 0, 6, 4, 0, 1]), vals('pgh', [2, 6, 0, 2, 4, 0, 6, 4, 0, 0])],
    note: '長方形・ひし形・正方形でもよい',
  },
  read(v: Vals): PghP {
    const all = rPts(v, 'ABCD'),
      P: Pt = [rQ(v.f[8], 'P の x 座標'), rQ(v.f[9], 'P の y 座標')];
    if (!twice(all[0], all[1], all[2]).n) throw new UserError('3つの点が一直線にならんでいます。平行四辺形になる4点を入れてください');
    if (!same(midQ(all[0], all[2]), midQ(all[1], all[3]))) throw new UserError('4つの点が、平行四辺形になっていません。A、B、C、D がまわりを順にまわる、平行四辺形の頂点にしてください');
    if (same(P, midQ(all[0], all[2]))) throw new UserError('点 P が、ちょうど対角線の交点です。P を通る直線は、どれも面積を2等分するので、1本に決まりません。P を動かしてください');
    return { k: 'pgh', ps: all, P };
  },
  text: (t) => `P${tPt(t.P)}を通り、平行四辺形ABCDを2等分する直線`,
  ask: (t) => ({ text: `4点 $${line4(t.ps).join('$、$')}$ を頂点とする平行四辺形 $ABCD$ がある。点 $${nP('P', t.P)}$ を通り、この平行四辺形の面積を2等分する直線の式を求めよう。` }),
  start: () => '平行四辺形を2等分する直線の式を求める',
  fig0: (t) => pghCx(t).fig('平行四辺形 ABCD と、点 P'),
  solve(t): KitSolution {
    const b = steps(),
      cx = pghCx(t),
      { bd } = cx,
      [A, B, C, D] = t.ps,
      M = midQ(A, C);
    b.start(line4(t.ps).map((s) => ctr(s)), { label: '点を図にする', goal: '平行四辺形を2等分する直線の式を求める', desc: `平行四辺形 $ABCD$ と、点 $${nP('P', t.P)}$。$P$ を通る直線で、半分に分けたい`, fig: this.fig0(t) });
    const dg = [bd.seg('dg', A, C, { pen: 'd', w: 2.2 }), bd.seg('dh', B, D, { pen: 'd', w: 2.2 })];
    b.add(ctr('"対角線 "AC"、"BD'), {
      label: '通る点を考える',
      goal: '面積を2等分するには、どこを通ればいいかを考える',
      desc: '平行四辺形の面積を2等分する直線は、**対角線の交点**を通る。その点を $M$ とする',
      fig: cx.fig('対角線の交点 M', dg, bd.dot('M', M, { v: 'M', pen: 'a', hot: true })),
      why: whyCenter(t),
      fresh: true,
      quiz: askW('平行四辺形を2等分する直線は、どこを通る？', '対角線の交点', [
        ['かならず、頂点の1つ', '対角線も2等分するけれど、頂点を通らない直線でも2等分できるよ'],
        ['かならず、辺の中点', '中点どうしを結ぶ線も2等分するけれど、それだけではないよ'],
        ['面積を2等分できるのは、対角線だけ', '長方形を、よこに半分に切ることもできるね'],
      ]),
    });
    cx.put('dg', dg.map((e) => ({ ...e, o: 0.5 })));
    midHand(b, cx, { P: A, Q: C, nP: 'A', nQ: 'C', goal: '対角線の交点 M は AC の中点。その座標を求める' });
    const l = lineHand(b, cx, { P: t.P, Q: M, nP: 'P', nQ: 'M', name: '直線 PM', id: 'ans', pen: 'a', w: 3.2 });
    return b.done({ answer: `$${lnMx(l)}$${l.h && !l.h.n ? '（$y$ 軸）' : ''}`, check: `もう1つの対角線 $BD$ の中点も、$${pMxy(midQ(B, D))}$ で $M$ と同じ。$M$ はたしかに対角線の交点で、${isOn(l, M) ? '直線はそこを通っている！' : ''}`, doneGoal: '面積を2等分する直線が求められた！' });
  },
};
