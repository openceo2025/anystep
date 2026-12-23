/* 面積（2）直線で囲まれた図形。
 *   ln  2直線と、x 軸か y 軸　ln3 3直線　ln4 2直線と x 軸・y 軸の四角形（平行なら、三角形のひき算）
 *   arp 直線の上の点 P で、△ABP の面積が決まった数になる点 */
import { Q, Q0, qabs, qadd, qdiv, qeq, qmul, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import type { Pen, Scene } from '../../figure/scene.ts';
import { steps, why, type Builder } from '../../kit/build.ts';
import { ctr, eq } from '../../kit/line.ts';
import type { KitSolution } from '../../kit/theme.ts';
import { rNum, rOpt, vals, type Vals } from '../../kit/vals.ts';
import { nMx, pMx, qnum } from '../../math/num.ts';
import { EQF, NUM, O, XAX, YAX, alt, areaQ, ask, askW, cross, eqMx, isOn, isPar, ln, lnMx, lt, near, noTwin, nP, pMxy, ptF, rEqn, rPts, same, subLine, tLn, tPt, through, twice, type Eqn, type Ln, type Mod, type Pt } from './base.ts';
import { Board, Cx, type Part } from './board.ts';
import { areaAny, areaCheck, boxCheck, howOf } from './area.ts';
import { axisHand, baseArea, halfMx, lenHand, lineHand, meetHand, quizArea, sHalf, simulHand, toY } from './hands.ts';
import { flat, whyBack } from './whys.ts';

const TAGS = ['①', '②', '③'] as const;
const PENS: readonly Pen[] = ['d', 'e', 'g'];
/** 直線①②③の層（名前つき） */
const linesOf = (bd: Board, ls: readonly Ln[], o?: number): Part[] => ls.flatMap((l, i) => bd.line(`l${i + 1}`, l, { pen: PENS[i], name: TAGS[i], ...(o === undefined ? {} : { o }) }));
const eqLines = (es: readonly Eqn[]): ReturnType<typeof ctr>[] => es.map((e, i) => ctr(eqMx(e), { tag: TAGS[i] }));
const badPar = (a: string, b: string): string => `${a}と${b}は平行で、交わりません。傾きがちがう直線にしてください`;

/* ---- ln ---- */

interface LnP {
  k: 'ln';
  e: [Eqn, Eqn];
  ax: 'x' | 'y';
}
const lnPts = (t: LnP): [Pt, Pt, Pt] => {
  const [l, m] = t.e.map((e) => e.ln),
    a = t.ax === 'x' ? XAX : YAX;
  return [cross(l, m)!, cross(l, a)!, cross(m, a)!];
};
const lnCx = (t: LnP): Cx => {
  const ps = lnPts(t),
    bd = new Board([...ps, O]);
  return new Cx(bd)
    .put('tri', bd.fill('tri', ps))
    .put('ls', linesOf(bd, t.e.map((e) => e.ln)))
    .put('pts', ps.flatMap((p, i) => bd.dot('ABC'[i], p, { v: 'ABC'[i], ...(i ? {} : { pen: 'a' as const }) })));
};
export const lnMod: Mod<LnP> = {
  kind: {
    k: 'ln',
    name: '2直線と軸の三角形',
    group: '面積',
    sub: 'x軸か y軸と、2つの直線',
    form: '直線 {0} と\n直線 {1} と {a} で\n囲まれた三角形の面積',
    f: [
      { name: '1つめの直線', ...EQF },
      { name: '2つめの直線', ...EQF },
    ],
    o: [
      {
        name: '軸',
        items: [
          { v: 'x', t: 'x軸' },
          { v: 'y', t: 'y軸' },
        ],
      },
    ],
    ex: [vals('ln', ['y=x+2', 'y=-2x+8'], ['x']), vals('ln', ['y=2x-1', 'y=-x+5'], ['y']), vals('ln', ['y=2x', 'x=3'], ['x']), vals('ln', ['x+y=6', 'x-2y=-6'], ['x'])],
    note: '$x=3$ や $2x+y=6$ の形でもよい',
  },
  read(v: Vals): LnP {
    const e: [Eqn, Eqn] = [rEqn(v.f[0], '1つめの直線'), rEqn(v.f[1], '2つめの直線')],
      ax = rOpt(v, 0, ['x', 'y']),
      a = ax === 'x' ? XAX : YAX,
      t: LnP = { k: 'ln', e, ax };
    noTwin(e[0].ln, e[1].ln);
    if (isPar(e[0].ln, e[1].ln)) throw new UserError(badPar('2つの直線', 'もう1つの直線').replace('2つの直線ともう1つの直線は', '2つの直線は'));
    e.forEach((q, i) => {
      if (isPar(q.ln, a)) throw new UserError(`${i + 1}つめの直線は ${ax} 軸に平行なので、${ax} 軸と交わらず、三角形ができません。${ax === 'x' ? 'y 軸' : 'x 軸'}をえらぶか、式を変えてください`);
    });
    const ps = lnPts(t);
    if (!twice(...ps).n) throw new UserError(`2つの直線の交点が、${ax} 軸の上にあります。三角形ができないので、式を変えてください`);
    near(ps, '三角形の頂点');
    return t;
  },
  text: (t) => `直線 ${t.e.map((e) => alt(eqMx(e)).replace(/＋/g, '+').replace(/＝/g, '=')).join('、')} と${t.ax}軸の三角形の面積`.replace(/(\d+)分の(\d+)/g, '$2/$1'),
  ask: (t) => ({
    text: `直線①と②の交点を $A$、①と $${t.ax}$ 軸の交点を $B$、②と $${t.ax}$ 軸の交点を $C$ とする。$△ABC$ の面積を求めよう。`,
    lines: eqLines(t.e),
  }),
  start: () => '直線で囲まれた三角形の面積を求める',
  fig0: (t) => lnCx(t).fig(`2つの直線と ${t.ax} 軸で囲まれた三角形 ABC`),
  solve(t): KitSolution {
    const b = steps(),
      cx = lnCx(t),
      [A, B, C] = lnPts(t),
      [l, m] = t.e.map((e) => e.ln);
    b.start(eqLines(t.e), { label: '図を見る', goal: '直線で囲まれた三角形の面積を求める', desc: `色のついた所が $△ABC$。3つの頂点の座標が分かれば、面積が求められる`, fig: this.fig0(t) });
    toY(b, t.e[0], '①', 'l1', 'd', cx);
    toY(b, t.e[1], '②', 'l2', 'e', cx);
    cx.del('pts').put('dA', cx.bd.dot('A', A, { v: 'A', pen: 'a' })).put('dC', cx.bd.dot('C', C, { v: 'C' }));
    axisHand(b, cx, { l, tag: '①', ax: t.ax, n: 'B' });
    axisHand(b, cx, { l: m, tag: '②', ax: t.ax, n: 'C', why: false });
    simulHand(b, cx, { l, m, n: 'A' });
    const S = baseArea(b, cx, { A, B, C, n: ['A', 'B', 'C'], pick: true });
    const chk = [l, m].map((k, i) => (k.h ? '' : `${TAGS[i]}に $x=${nMx(A[0])}$ を入れると $y=${subLine(k, A[0])}$`)).filter(Boolean);
    return b.done({ answer: `$${nMx(S)}$`, check: `頂点 $A$ が正しいか、式に入れてみる。${chk.join('、')}。${chk.length > 1 ? 'どちらも' : ''} $A$ の $y$ 座標 $${nMx(A[1])}$ になった！`, doneGoal: '囲まれた三角形の面積が求められた！' });
  },
};

/* ---- ln3 ---- */

interface Ln3P {
  k: 'ln3';
  e: [Eqn, Eqn, Eqn];
}
const PAIRS = [
  [0, 1],
  [1, 2],
  [2, 0],
] as const;
const ln3Pts = (t: Ln3P): Pt[] => PAIRS.map(([i, j]) => cross(t.e[i].ln, t.e[j].ln)!);
const ln3Cx = (t: Ln3P): Cx => {
  const ps = ln3Pts(t),
    bd = new Board([...ps, O]);
  return new Cx(bd)
    .put('tri', bd.fill('tri', ps))
    .put('ls', linesOf(bd, t.e.map((e) => e.ln)))
    .put('pts', ps.flatMap((p, i) => bd.dot('ABC'[i], p, { v: 'ABC'[i] })));
};
export const ln3Mod: Mod<Ln3P> = {
  kind: {
    k: 'ln3',
    name: '3直線の三角形',
    group: '面積',
    sub: '3つの直線で囲まれた三角形',
    form: '3つの直線 {0}、\n{1}、\n{2} で\n囲まれた三角形の面積',
    f: ['1つめの直線', '2つめの直線', '3つめの直線'].map((name) => ({ name, ...EQF })),
    ex: [vals('ln3', ['y=2x', 'y=-x+6', 'y=1']), vals('ln3', ['y=x+1', 'y=-x+5', 'x=-1']), vals('ln3', ['y=2x+1', 'y=-x+7', 'y=[1/2]x+1']), vals('ln3', ['y=3x-2', 'y=[1/2]x+3', 'y=-2x+3'])],
    note: '$y=2$ や $x=-1$ のような、軸に平行な直線でもよい',
  },
  read(v: Vals): Ln3P {
    const e = ['1つめの直線', '2つめの直線', '3つめの直線'].map((n, i) => rEqn(v.f[i], n)) as Ln3P['e'],
      t: Ln3P = { k: 'ln3', e };
    for (const [i, j] of PAIRS) noTwin(e[i].ln, e[j].ln, `${Math.min(i, j) + 1}つめと${Math.max(i, j) + 1}つめの直線`);
    for (const [i, j] of PAIRS) if (isPar(e[i].ln, e[j].ln)) throw new UserError(`${badPar(`${Math.min(i, j) + 1}つめ`, `${Math.max(i, j) + 1}つめの直線`)}`);
    const ps = ln3Pts(t);
    if (!twice(ps[0], ps[1], ps[2]).n) throw new UserError('3つの直線が1つの点で交わるので、三角形ができません。どれか1つの式を変えてください');
    near(ps, '三角形の頂点');
    return t;
  },
  text: (t) => `3直線 ${t.e.map((e) => tLn(e.ln)).join('、')} の三角形`,
  ask: (t) => ({ text: '次の3つの直線で囲まれた三角形の面積を求めよう。①と②の交点を $A$、②と③の交点を $B$、③と①の交点を $C$ とする。', lines: eqLines(t.e) }),
  start: () => '3つの直線で囲まれた三角形の面積を求める',
  fig0: (t) => ln3Cx(t).fig('3つの直線で囲まれた三角形 ABC'),
  solve(t): KitSolution {
    const b = steps(),
      cx = ln3Cx(t),
      ps = ln3Pts(t),
      how = howOf(ps);
    b.start(eqLines(t.e), { label: '図を見る', goal: '3つの直線で囲まれた三角形の面積を求める', desc: '三角形の頂点は、直線どうしの交点。まず、3つの交点を1つずつ求める', fig: this.fig0(t) });
    t.e.forEach((e, i) => toY(b, e, TAGS[i], `l${i + 1}`, PENS[i], cx));
    cx.del('pts');
    ps.forEach((p, i) => cx.put(`d${'ABC'[i]}`, cx.bd.dot('ABC'[i], p, { v: 'ABC'[i] })));
    PAIRS.forEach(([i, j], k) => {
      const [p, q] = [Math.min(i, j), Math.max(i, j)];
      meetHand(b, cx, { l: t.e[p].ln, m: t.e[q].ln, tl: TAGS[p], tm: TAGS[q], n: 'ABC'[k], why: k === 0 });
    });
    cx.put('ls', linesOf(cx.bd, t.e.map((e) => e.ln), 0.45));
    const S = areaAny(b, cx, ps, 'ABC', how);
    return b.done({ answer: `$${nMx(S)}$`, check: areaCheck(ps, S, how), doneGoal: '囲まれた三角形の面積が求められた！' });
  },
};

/* ---- ln4 ---- */

interface Ln4P {
  k: 'ln4';
  e: [Eqn, Eqn];
}
type Shape4 =
  /** となりあう2辺が軸：四角形 OABC（A は直線 i と y 軸、B は交点、C は直線 j と x 軸） */
  | { way: 'sum'; i: 0 | 1; j: 0 | 1; A: Pt; B: Pt; C: Pt }
  /** 大きい三角形から、小さい三角形をひく（i が大きいほう） */
  | { way: 'diff'; i: 0 | 1; j: 0 | 1; P: Pt; Q: Pt; p: Pt; q: Pt };
function shape4(l: readonly [Ln, Ln]): Shape4 | null {
  const xs = l.map((k) => cross(k, XAX)!),
    ys = l.map((k) => cross(k, YAX)!),
    X = cross(l[0], l[1]);
  const inn = (p: Pt, a: Pt, b: Pt): boolean => {
    /* p が、線分 ab の上（はしもふくむ）にあるか。3点は一直線にあるとする */
    const k = qeq(a[0], b[0]) ? 1 : 0,
      [u, w, v] = [qnum(a[k]), qnum(b[k]), qnum(p[k])];
    return v >= Math.min(u, w) - 1e-9 && v <= Math.max(u, w) + 1e-9;
  };
  if (X)
    for (const [i, j] of [
      [0, 1],
      [1, 0],
    ] as const) {
      const q: Pt[] = [O, ys[i], X, xs[j]];
      const z = q.map((p, k) => Math.sign(twice(p, q[(k + 1) % 4], q[(k + 2) % 4]).n));
      if (Math.abs(z.reduce((s, v) => s + v, 0)) !== 4) continue;
      if (inn(ys[j], O, ys[i]) || inn(xs[i], O, xs[j]) || inn(xs[i], ys[i], X) || inn(ys[j], X, xs[j])) continue;
      return { way: 'sum', i, j, A: ys[i], B: X, C: xs[j] };
    }
  const sgn = (p: Pt, k: 0 | 1): number => Math.sign(p[k].n);
  if (sgn(xs[0], 0) !== sgn(xs[1], 0) || sgn(ys[0], 1) !== sgn(ys[1], 1)) return null;
  const dx = Math.abs(qnum(xs[0][0])) - Math.abs(qnum(xs[1][0])),
    dy = Math.abs(qnum(ys[0][1])) - Math.abs(qnum(ys[1][1]));
  if (dx * dy <= 0) return null;
  const i = dx > 0 ? 0 : 1,
    j = (1 - i) as 0 | 1;
  return { way: 'diff', i, j, P: xs[i], Q: ys[i], p: xs[j], q: ys[j] };
}
const poly4 = (s: Shape4): Pt[] => (s.way === 'sum' ? [O, s.A, s.B, s.C] : [s.P, s.Q, s.q, s.p]);
const names4 = (s: Shape4): string => (s.way === 'sum' ? 'OABC' : 'ABDC');
const ln4Cx = (t: Ln4P): Cx => {
  const s = shape4([t.e[0].ln, t.e[1].ln])!,
    ps = poly4(s),
    bd = new Board([...ps, O]);
  return new Cx(bd)
    .put('tri', bd.fill('tri', ps))
    .put('ls', linesOf(bd, t.e.map((e) => e.ln)))
    .put('pts', ps.flatMap((p, i) => (same(p, O) ? [] : bd.dot(names4(s)[i], p, { v: names4(s)[i] }))));
};
function sum4(b: Builder, cx: Cx, t: Ln4P, s: Extract<Shape4, { way: 'sum' }>): Rat {
  const { A, B, C, i, j } = s,
    { bd } = cx,
    [l, m] = [t.e[0].ln, t.e[1].ln];
  axisHand(b, cx, { l: t.e[i].ln, tag: TAGS[i], ax: 'y', n: 'A' });
  axisHand(b, cx, { l: t.e[j].ln, tag: TAGS[j], ax: 'x', n: 'C' });
  meetHand(b, cx, { l, m, tl: '①', tm: '②', n: 'B', why: true });
  cx.put('ls', linesOf(bd, [l, m], 0.45));
  const f1 = (hot: boolean): Part => bd.fill('ta', [O, A, B], { fill: hot ? 0.36 : 0.2, line: true, w: 1.8, hot }),
    f2 = (hot: boolean): Part => bd.fill('tb', [O, C, B], { pen: 'c', fill: hot ? 0.36 : 0.2, line: true, w: 1.8, hot });
  b.add(ctr('"四角形 "OABC=△OAB+△OBC'), {
    label: '対角線 OB で分ける',
    goal: '底辺が軸の上にくるように、2つの三角形に分ける',
    desc: '$O$ と $B$ を結ぶ。$△OAB$ は底辺が $y$ 軸の上、$△OBC$ は底辺が $x$ 軸の上にくる',
    fig: cx.fig('対角線 OB で2つに分ける', [f1(false), f2(false), bd.seg('dg', O, B, { pen: 'a', w: 3, hot: true })]),
    why: why('なぜ、O と B を結ぶの？', '$O$ を通る線で分けると、**どちらの三角形にも、軸の上の辺**ができる。軸の上の辺なら、長さがすぐ分かる。', [{ play: [cx.fig('左の三角形の底辺は y 軸の上', [f1(true), bd.seg('ho', O, A, { pen: 'c', w: 4.5 })]), cx.fig('右の三角形の底辺は x 軸の上', [f2(true), bd.seg('ho', O, C, { pen: 'b', w: 4.5 })])], ms: 1300, note: '$OA$ は $y$ 軸の上、$OC$ は $x$ 軸の上。どちらも底辺に使える' }], '$A$ と $C$ を結ぶと、ななめの辺しかない三角形ができて、計算がたいへん。'),
    fresh: true,
    quiz: askW('四角形を、どこで分けると計算しやすい？', '対角線 $OB$', [['対角線 $AC$', '$△ABC$ の辺が、ぜんぶななめになってしまうよ'], ['$B$ から $x$ 軸に平行な線', 'それでも求められるけれど、台形が残るよ。底辺が軸の上にくる三角形に分けよう']]),
  });
  cx.put('dg', bd.seg('dg', O, B, { pen: 'g', w: 1.8 })).put('ta', f1(false)).put('tb', f2(false));
  const one = (nm: string, base: Rat, h: Rat, P: Pt, onY: boolean, first: boolean): Rat => {
    const S = sHalf(base, h),
      sd = onY ? 'OA' : 'OC';
    b.group({ label: `${nm} の面積`, goal: `${sd} を底辺にして、面積を求める`, desc: `底辺 $${sd}=${nMx(base)}$、高さは $B$ の $${onY ? 'x' : 'y'}$ 座標から $${nMx(h)}$。面積は $${nMx(S)}$`, quiz: quizArea(`${nm} の面積を求める式は？`, base, h) });
    const F: Pt = onY ? [Q0, B[1]] : [B[0], Q0];
    const dims = [...bd.bar('base', O, P, nMx(base), { pen: onY ? 'c' : 'b' }), ...bd.bar('hh', B, F, nMx(h), { pen: onY ? 'b' : 'c', dash: true })];
    b.step([eq('"底辺"', nMx(base)), eq('"高さ"', nMx(h))], { label: '底辺と高さを読む', desc: `$${sd}$ は $${onY ? 'y' : 'x'}$ 軸の上。高さは、$B$ から $${onY ? 'y' : 'x'}$ 軸までの距離`, fig: cx.fig(`${nm} の底辺と高さ`, [first ? f1(true) : f2(true)], dims), fresh: true });
    b.step(eq(nm, `${halfMx(base, h, !onY)}=${nMx(S)}`), { label: '面積を計算する', desc: '底辺×高さ×$[1/2]$', fig: cx.fig(`${nm} の面積は ${alt(nMx(S))}`, dims), fresh: true });
    return S;
  };
  const S1 = one('△OAB', qabs(A[1]), qabs(B[0]), A, true, true),
    S2 = one('△OBC', qabs(C[0]), qabs(B[1]), C, false, false),
    S = qadd(S1, S2);
  b.add(eq('"面積"', `${nMx(S1)}+${nMx(S2)}=${nMx(S)}`), { label: '2つの面積をたす', goal: '2つの三角形を合わせて、四角形にもどす', desc: `合わせて $${nMx(S)}$`, fig: cx.fig(`面積は ${alt(nMx(S))}`), fresh: true });
  return S;
}
function diff4(b: Builder, cx: Cx, t: Ln4P, s: Extract<Shape4, { way: 'diff' }>): Rat {
  const { P, Q: C, p, q, i, j } = s,
    { bd } = cx,
    l = t.e[i].ln,
    m = t.e[j].ln,
    par = qeq(l.a, m.a);
  if (par)
    b.add([ctr(`"①の傾き "${nMx(t.e[0].ln.a)}`), ctr(`"②の傾き "${nMx(t.e[1].ln.a)}`)], {
      label: '傾きをくらべる',
      goal: '四角形が、どんな図形かを調べる',
      desc: `傾きがどちらも $${nMx(l.a)}$ で等しいので、①と②は平行。だから、四角形 $ABDC$ は台形`,
      fig: cx.fig('平行な2つの直線', bd.line('l1', t.e[0].ln, { pen: 'd', w: 3.4, hot: true }), bd.line('l2', t.e[1].ln, { pen: 'e', w: 3.4, hot: true })),
      why: why('なぜ、傾きで平行と分かるの？', '傾きは、直線の向きを表す数。**傾きが等しい2つの直線は平行**。平行な辺が1組ある四角形が、台形。', [{ text: 'ただし、平行な辺 $AB$ と $CD$ はななめなので、長さが読めない。台形の公式は使わずに、三角形のひき算で求めよう。' }]),
      fresh: true,
      quiz: askW('四角形 ABDC は、どんな図形？', '台形', [['平行四辺形', '$x$ 軸と $y$ 軸の上の辺は、平行ではないよ'], ['平行な辺の無い四角形', '①と②の傾きを、くらべてみよう']]),
    });
  axisHand(b, cx, { l, tag: TAGS[i], ax: 'x', n: 'A' });
  axisHand(b, cx, { l, tag: TAGS[i], ax: 'y', n: 'B', quiz: false });
  axisHand(b, cx, { l: m, tag: TAGS[j], ax: 'x', n: 'C', why: false, quiz: false });
  axisHand(b, cx, { l: m, tag: TAGS[j], ax: 'y', n: 'D', why: false, quiz: false });
  const big = bd.fill('ta', [O, P, C], { fill: 0.24, line: true, w: 1.8 }),
    small = bd.fill('tb', [O, p, q], { pen: 'g', fill: 0.42, line: true, w: 1.8 });
  b.add(ctr('"四角形 "ABDC=△OAB-△OCD'), {
    label: '三角形のひき算にする',
    goal: '軸の上の辺を使って、面積を求める方法を考える',
    desc: '大きい $△OAB$ から、小さい $△OCD$ を切り取ると、四角形 $ABDC$ が残る',
    fig: cx.fig('大きい三角形から、小さい三角形をひく', [big, small]),
    why: why('なぜ、ひき算にするの？', '四角形の辺 $AB$ と $CD$ はななめ。でも、**$O$ を頂点とする三角形**なら、底辺も高さも軸の上にある。', [{ play: [cx.fig('大きい三角形 OAB', [big]), cx.fig('小さい三角形 OCD をひく', [big, small])], ms: 1200, note: '$△OAB$ から $△OCD$ を切り取った残りが、四角形 $ABDC$' }]),
    fresh: true,
    quiz: askW('この四角形の面積は、どう求める？', '$△OAB$ から $△OCD$ をひく', [['$△OAB$ と $△OCD$ をたす', '$△OCD$ は、四角形 $ABDC$ の外にあるよ'], ['$AB$ と $CD$ の長さを、方眼で数える', 'ななめの辺の長さは、ます目では数えられないよ']]),
  });
  cx.put('ta', big).put('tb', small);
  const one = (nm: string, u: Pt, w: Pt, big2: boolean): Rat => {
    const a = qabs(u[0]),
      h = qabs(w[1]),
      S = sHalf(a, h);
    b.add(eq(nm, `${halfMx(a, h, true)}=${nMx(S)}`), { label: `${nm} の面積`, goal: `${big2 ? '大きい' : '小さい'}三角形の面積を求める`, desc: `底辺 $${big2 ? 'OA' : 'OC'}=${nMx(a)}$、高さ $${big2 ? 'OB' : 'OD'}=${nMx(h)}$ の直角三角形`, fig: cx.fig(`${nm} の底辺と高さ`, [bd.fill(big2 ? 'ta' : 'tb', [O, u, w], { pen: big2 ? 'a' : 'g', fill: 0.42, line: true, hot: true })], bd.bar('base', O, u, nMx(a), { pen: 'b' }), bd.bar('hh', O, w, nMx(h), { pen: 'c' })), fresh: true, quiz: quizArea(`${nm} の面積を求める式は？`, a, h), ...(big2 ? { why: why('なぜ、軸の上の2辺でいいの？', `$x$ 軸と $y$ 軸は、$O$ で**垂直**に交わる。だから、$OA$ を底辺にすると、$OB$ がそのまま高さになる。`, [{ fig: cx.fig('O の角は直角', [bd.fill('ta', [O, u, w], { fill: 0.36, line: true }), bd.right('rt', u, O, w)], bd.bar('base', O, u, nMx(a), { pen: 'b' }), bd.bar('hh', O, w, nMx(h), { pen: 'c' })), note: `底辺 $${nMx(a)}$、高さ $${nMx(h)}$ の直角三角形` }], '長さは正の数。座標が負の数のときは、符号をとって長さにする。') } : {}) });
    return S;
  };
  const S1 = one('△OAB', P, C, true),
    S2 = one('△OCD', p, q, false),
    S = qsub(S1, S2);
  b.add(eq('"面積"', `${nMx(S1)}-${nMx(S2)}=${nMx(S)}`), { label: '大きいほうからひく', goal: '残った四角形の面積を求める', desc: `$${nMx(S1)}$ から $${nMx(S2)}$ をひいて、$${nMx(S)}$`, fig: cx.fig(`面積は ${alt(nMx(S))}`, [bd.fill('tri', poly4(s), { fill: 0.3, line: true, hot: true })]), fresh: true });
  return S;
}
export const ln4Mod: Mod<Ln4P> = {
  kind: {
    k: 'ln4',
    name: '2直線と両方の軸',
    group: '面積',
    sub: 'x軸・y軸もふくむ四角形',
    form: '直線 {0} と\n直線 {1} と\nx軸、y軸で囲まれた四角形の面積',
    f: [
      { name: '1つめの直線', ...EQF },
      { name: '2つめの直線', ...EQF },
    ],
    ex: [vals('ln4', ['y=x+2', 'y=-2x+8']), vals('ln4', ['y=-x+6', 'y=-x+2']), vals('ln4', ['y=[1/2]x+3', 'y=-3x+17']), vals('ln4', ['y=-2x+8', 'y=-x+3'])],
    note: '2つの直線が平行でもよい（台形になる）',
  },
  read(v: Vals): Ln4P {
    const e: [Eqn, Eqn] = [rEqn(v.f[0], '1つめの直線'), rEqn(v.f[1], '2つめの直線')];
    e.forEach((q, i) => {
      const l = q.ln;
      if (l.h || !l.a.n) throw new UserError(`${i + 1}つめの直線は、軸に平行です。x 軸とも y 軸とも交わる、ななめの直線にしてください`);
      if (!l.b.n) throw new UserError(`${i + 1}つめの直線は原点を通ります。四角形ができるように、原点を通らない直線にしてください`);
    });
    noTwin(e[0].ln, e[1].ln);
    const s = shape4([e[0].ln, e[1].ln]);
    if (!s) throw new UserError('この2つの直線と軸では、四角形ができません。例のように、x 軸・y 軸と、ちがう点で交わる直線にしてください');
    near(poly4(s), '四角形の頂点');
    return { k: 'ln4', e };
  },
  text: (t) => `直線 ${t.e.map((e) => tLn(e.ln)).join('、')} と両軸の四角形の面積`,
  ask: (t) => {
    const s = shape4([t.e[0].ln, t.e[1].ln])!;
    return {
      text: s.way === 'sum' ? `直線${TAGS[s.i]}と $y$ 軸の交点を $A$、①と②の交点を $B$、直線${TAGS[s.j]}と $x$ 軸の交点を $C$ とする。原点を $O$ として、四角形 $OABC$ の面積を求めよう。` : `直線${TAGS[s.i]}と $x$ 軸、$y$ 軸の交点を $A$、$B$、直線${TAGS[s.j]}と $x$ 軸、$y$ 軸の交点を $C$、$D$ とする。四角形 $ABDC$ の面積を求めよう。`,
      lines: eqLines(t.e),
    };
  },
  start: () => '直線と軸で囲まれた四角形の面積を求める',
  fig0: (t) => ln4Cx(t).fig('2つの直線と x 軸、y 軸で囲まれた四角形'),
  solve(t): KitSolution {
    const b = steps(),
      cx = ln4Cx(t),
      s = shape4([t.e[0].ln, t.e[1].ln])!;
    b.start(eqLines(t.e), { label: '図を見る', goal: '直線と軸で囲まれた四角形の面積を求める', desc: '色のついた四角形の、頂点の座標から求めていく', fig: this.fig0(t) });
    toY(b, t.e[0], '①', 'l1', 'd', cx);
    toY(b, t.e[1], '②', 'l2', 'e', cx);
    cx.del('pts');
    poly4(s).forEach((p, i) => !same(p, O) && cx.put(`d${names4(s)[i]}`, cx.bd.dot(names4(s)[i], p, { v: names4(s)[i] })));
    const S = s.way === 'sum' ? sum4(b, cx, t, s) : diff4(b, cx, t, s);
    return b.done({ answer: `$${nMx(S)}$`, check: boxCheck(poly4(s), S), doneGoal: '囲まれた四角形の面積が求められた！' });
  },
};

/* ---- arp ---- */

interface ArpP {
  k: 'arp';
  A: Pt;
  B: Pt;
  e: Eqn;
  S: Rat;
}
/** 底辺の高さ（よこの辺なら y＝k、たての辺なら x＝k）から h はなれた、直線の上の2点 */
function arpPts(t: ArpP): { h: Rat; base: Rat; k: Rat; ps: [Pt, Pt]; at: [Rat, Rat] } {
  const f = flat(t.A, t.B),
    i = f ? 0 : 1,
    base = qabs(qsub(t.A[i], t.B[i])),
    h = qdiv(qmul(Q(2), t.S), base),
    k = t.A[1 - i];
  const at: [Rat, Rat] = [qadd(k, h), qsub(k, h)];
  return { h, base, k, at, ps: at.map((v) => cross(t.e.ln, f ? ln(0, v) : { a: Q0, b: Q0, h: v })!) as [Pt, Pt] };
}
/** AB がななめのとき。P のある直線（たて・よこ）と AB の交点を D とすると、△ABP ＝ 1/2 × PD × はば */
interface Slant {
  /** ①がたての線か（はばは x 座標の差、PD はたての長さ） */
  up: boolean;
  d: Pt;
  /** A と B のはば */
  w: Rat;
  /** PD の長さ */
  pd: Rat;
  ps: [Pt, Pt];
}
function slantOf(t: ArpP): Slant | null {
  if (flat(t.A, t.B) || qeq(t.A[0], t.B[0])) return null;
  const L = t.e.ln,
    up = !!L.h,
    d = cross(through(t.A, t.B), L)!,
    i = up ? 0 : 1,
    w = qabs(qsub(t.A[i], t.B[i])),
    pd = qdiv(qmul(Q(2), t.S), w);
  const at = (k: Rat): Pt => (up ? [d[0], qadd(d[1], k)] : [qadd(d[0], k), d[1]]);
  return { up, d, w, pd, ps: [at(pd), at(qsub(Q0, pd))] };
}
const axOf = (l: Ln): 'x' | 'y' | null => (l.h ? (l.h.n ? null : 'y') : l.a.n || l.b.n ? null : 'x');
const arpCx = (t: ArpP): Cx => {
  const s = slantOf(t),
    ps = s ? [...s.ps, s.d] : arpPts(t).ps,
    bd = new Board([t.A, t.B, ...ps, O]);
  return new Cx(bd).put('ls', bd.line('l1', t.e.ln, { pen: 'd', name: '①' })).put('pts', [...bd.dot('A', t.A), ...bd.dot('B', t.B)]);
};
export const arpMod: Mod<ArpP> = {
  kind: {
    k: 'arp',
    name: '面積が決まった点',
    group: '点の位置を求める',
    sub: '三角形の面積から点を求める',
    form: 'A（{0}，{1}）\nB（{2}，{3}）で、\n△ABP の面積が {5} になる、\n直線 {4} 上の点P',
    f: [...ptF('A'), ...ptF('B'), { name: '直線', ...EQF }, { name: '面積', keys: NUM.keys, ops: '.', size: 's' }],
    ex: [vals('arp', [-1, 0, 4, 0, 'y=2x-2', 10]), vals('arp', [0, 0, 6, 0, 'y=[1/2]x+3', 6]), vals('arp', [0, 1, 0, 5, 'y=x-1', 6]), vals('arp', [-2, 2, 4, 8, 'x=0', 9])],
    note: '$x$ 軸の上の点なら、直線に $y=0$、$y$ 軸の上の点なら $x=0$ と入れる。ななめの直線①を使えるのは、$AB$ が $x$ 軸か $y$ 軸に平行なとき',
  },
  read(v: Vals): ArpP {
    const [A, B] = rPts(v, 'AB'),
      e = rEqn(v.f[4], '直線'),
      S = rNum(v.f[5], '面積', { pos: true, max: 500 });
    const f = flat(A, B);
    const tilt = !f && !qeq(A[0], B[0]);
    if (tilt && same(A, B)) throw new UserError('A と B が同じ点です。ちがう2点にしてください');
    if (tilt && !e.ln.h && e.ln.a.n) throw new UserError('AB も直線もななめだと、ここでは解けません。直線を x 軸（y＝0）や y 軸（x＝0）のように軸に平行なものにするか、A と B の x 座標か y 座標を同じにしてください');
    noTwin(through(A, B), e.ln, '直線と、2点 A、B を通る直線');
    if (tilt) {
      const t: ArpP = { k: 'arp', A, B, e, S };
      if (S.d > 12) throw new UserError('面積の分母が大きすぎます。12 までの分母にしてください');
      const s = slantOf(t)!;
      near([...s.ps, s.d], '点 P');
      return t;
    }
    if (f ? !e.ln.h && !e.ln.a.n : !!e.ln.h) {
      throw new UserError('直線が AB に平行なので、P がどこにあっても △ABP の面積は同じです。平行でない直線にしてください');
    }
    const t: ArpP = { k: 'arp', A, B, e, S };
    if (S.d > 12) throw new UserError('面積の分母が大きすぎます。12 までの分母にしてください');
    near(arpPts(t).ps, '点 P');
    return t;
  },
  text: (t) => `A${tPt(t.A)}B${tPt(t.B)}で△ABPの面積が${alt(nMx(t.S)).replace(/(\d+)分の(\d+)/, '$2/$1')}になる点P`,
  ask: (t) => ({ text: `2点 $${nP('A', t.A)}$、$${nP('B', t.B)}$ と直線①${axOf(t.e.ln) ? `（$${axOf(t.e.ln)}$ 軸）` : ''}がある。①の上の点 $P$ で、$△ABP$ の面積が $${nMx(t.S)}$ になるものを、ぜんぶ求めよう。`, lines: [ctr(eqMx(t.e), { tag: '①' })] }),
  start: () => '面積が決まった数になる点を求める',
  fig0: (t) => arpCx(t).fig('2点 A、B と直線①'),
  solve(t): KitSolution {
    const slant = slantOf(t);
    if (slant) return arpSlant(t, slant, this.fig0(t));
    const b = steps(),
      cx = arpCx(t),
      { bd } = cx,
      { h, base, k, ps, at } = arpPts(t),
      f = flat(t.A, t.B),
      w = f ? 'y' : 'x',
      L = t.e.ln;
    b.start([ctr(eqMx(t.e), { tag: '①' }), ctr(`△ABP=${nMx(t.S)}`)], { label: '図を見る', goal: '面積が決まった数になる点を求める', desc: `$AB$ は${f ? 'よこ' : 'たて'}の線。これを底辺にすると、面積から高さが分かる`, fig: this.fig0(t) });
    toY(b, t.e, '①', 'l1', 'd', cx);
    lenHand(b, cx, { id: 'base', nm: 'AB', P: t.A, Q: t.B, nP: 'A', nQ: 'B', goal: '底辺 AB の長さを求める', one: true });
    b.group({
      label: '高さを求める',
      goal: `面積が ${alt(nMx(t.S))} になる高さを、逆に求める`,
      desc: `$[1/2]×${nMx(base)}×$ 高さ が $${nMx(t.S)}$ になるので、高さは $${nMx(h)}$`,
      quiz: ask('高さは、いくつになればいい？', `$${nMx(h)}$`, [
        [`$${nMx(qdiv(t.S, base))}$`, '三角形の面積には、$[1/2]$ がついていたね'],
        [`$${nMx(qdiv(t.S, qmul(Q(2), base)))}$`, '$[1/2]$ をかけたあとの数が面積。もとにもどすには？'],
        [`$${nMx(qadd(h, Q(1)))}$`, '底辺と高さで、面積をたしかめてみよう'],
      ]),
    });
    b.step(ctr(`[1/2]×${nMx(base)}×h=${nMx(t.S)}`), { label: '面積の式をつくる', desc: '高さを $h$ とおいて、三角形の面積の式にする', fresh: true, why: whyBack(base, t.S, h) });
    b.step(ctr(`h=${nMx(t.S)}×2÷${nMx(base)}=${nMx(h)}`), { label: '高さを求める', desc: `両辺を 2倍して、$${nMx(base)}$ でわる`, fresh: true });
    const band = (i: 0 | 1, hot: boolean): Part[] => bd.line(`g${i}`, f ? ln(0, at[i]) : { a: Q0, b: Q0, h: at[i] }, { pen: 'a', dash: true, w: 2, hot });
    const mid: Pt = f ? [qmul(Q(1, 2), qadd(t.A[0], t.B[0])), k] : [k, qmul(Q(1, 2), qadd(t.A[1], t.B[1]))];
    const gap = (i: 0 | 1): Part[] => bd.bar(`v${i}`, mid, f ? [mid[0], at[i]] : [at[i], mid[1]], nMx(h), { pen: f ? 'c' : 'b', dash: true });
    b.add([eq(w, `${nMx(k)}+${nMx(h)}=${nMx(at[0])}`), eq(w, `${nMx(k)}-${nMx(h)}=${nMx(at[1])}`)], {
      label: `P の ${w} 座標を2つ出す`,
      goal: `AB から高さ ${alt(nMx(h))} だけはなれた所をさがす`,
      desc: `$AB$ から $${nMx(h)}$ はなれた所は、${f ? '上と下' : '右と左'}の**2か所**ある`,
      fig: cx.fig(`AB から ${alt(nMx(h))} はなれた、2本の平行線`, band(0, true), band(1, true), gap(0), gap(1)),
      why: why('なぜ、2つあるの？', `高さは「底辺からどれだけはなれているか」。**底辺のどちらがわ**でも、同じだけはなれていれば、面積は同じ。`, [{ play: [cx.fig('一方のがわの三角形', band(0, false), band(1, false), [bd.fill('t', [t.A, t.B, ps[0]], { fill: 0.28, line: true })]), cx.fig('反対がわの三角形', band(0, false), band(1, false), [bd.fill('t', [t.A, t.B, ps[1]], { fill: 0.28, line: true })])], ms: 1300, note: `どちらの三角形も、底辺 $${nMx(base)}$、高さ $${nMx(h)}$` }], '片方だけ答えて、終わりにしないように。底辺の反対がわも見よう。'),
      fresh: true,
      quiz: askW(`高さが $${nMx(h)}$ になる P は、どこにある？`, `$AB$ の${f ? '上と下' : '右と左'}の、両方`, [[`$AB$ より${f ? '上' : '右'}だけ`, '底辺の反対がわでも、同じ高さの三角形ができるよ'], [`$${w}$ 座標が $${nMx(h)}$ の所だけ`, h.n === at[0].n && h.d === at[0].d ? '底辺の反対がわも見てみよう' : `$${nMx(h)}$ は、$AB$ からのはなれ方だよ`]]),
    });
    cx.put('band', [...band(0, false), ...band(1, false)]);
    const [n1, n2] = ['P', 'Q'];
    ps.forEach((X, i) => {
      const n = i ? n2 : n1,
        g: Ln = f ? ln(0, at[i]) : { a: Q0, b: Q0, h: at[i] };
      meetHand(b, cx, { l: L, m: g, tl: '①', tm: lnMx2(g), n: i ? 'Q' : 'P', pen: 'a', goal: `${w}＝${alt(nMx(at[i]))} になる、①の上の点を求める`, short: true });
      cx.put(`t${i}`, bd.fill(`t${i}`, [t.A, t.B, X], { pen: i ? 'd' : 'a', fill: 0.16, line: true, w: 1.4 }));
      void n;
    });
    const list = same(ps[0], ps[1]) ? [ps[0]] : ps;
    b.add(ctr(`P${list.map((p) => pMxy(p)).join('"、"')}`), { label: '2つとも答える', goal: '見つけた2つの点を、答えにまとめる', desc: '点 $P$ になるのは、この2つ', fig: cx.fig('面積が同じ、2つの三角形'), fresh: true });
    return b.done({
      answer: `$P${list.map((p) => pMxy(p)).join('$、$')}$`,
      check: `$△ABP$ の面積は、どちらも $[1/2]×${nMx(base)}×${nMx(h)}=${nMx(areaQ(t.A, t.B, ps[0]))}$。${ps.every((p) => isOn(L, p)) && !L.h ? `①の式で $y$ 座標を計算すると、$${subLine(L, ps[0][0])}$ と $${subLine(L, ps[1][0])}$。直線の上にもある！` : '①の上にもある！'}`,
      doneGoal: '面積の条件に合う点が求められた！',
    });
  },
};
const lnMx2 = (l: Ln): string => alt(lnMx(l));

/** AB がななめで、P が軸（や、軸に平行な直線）の上にあるとき */
function arpSlant(t: ArpP, s: Slant, fig0: Scene): KitSolution {
  const b = steps(),
    cx = arpCx(t),
    { bd } = cx,
    { A, B, S } = t,
    { up, d, w, pd, ps } = s,
    L = t.e.ln,
    ax = axOf(L),
    where = ax ? `$${ax}$ 軸` : '①',
    [i, k, wp, dp] = up ? ([0, 'y', 'b', 'c'] as const) : ([1, 'x', 'c', 'b'] as const),
    j = (1 - i) as 0 | 1,
    v = up ? 'x' : 'y';
  b.start([ctr(eqMx(t.e), { tag: '①' }), ctr(`△ABP=${nMx(S)}`)], { label: '図を見る', goal: '面積が決まった数になる点を求める', desc: `$AB$ はななめの線。${where}と $AB$ が交わる点を使って、三角形を${up ? 'たて' : 'よこ'}の線で分けて考える`, fig: fig0 });
  toY(b, t.e, '①', 'l1', 'd', cx);
  const onA = same(d, A),
    onB = same(d, B),
    n = onA ? 'A' : onB ? 'B' : 'D';
  if (n === 'D') {
    const l = lineHand(b, cx, { P: A, Q: B, nP: 'A', nQ: 'B', name: '直線 AB', id: 'ab', goal: '2点 A、B を通る直線の式を求める' });
    if (ax) axisHand(b, cx, { l, tag: '直線 AB', ax, n: 'D', pen: 'a' });
    else meetHand(b, cx, { l, m: L, tl: '直線 AB', tm: '①', n: 'D', pen: 'a' });
  }
  /* P の場所はまだ分からない。答えの場所にかくと、ます目から長さが読めてしまうので、仮の場所（目もりの間）に置く */
  const kari = qmul(pd, Q(7, 11)),
    P0: Pt = up ? [d[0], qadd(d[1], kari)] : [qadd(d[0], kari), d[1]],
    tri = (X: Pt, id: string = 't'): Part => bd.fill(id, [A, B, X], { fill: 0.16, line: true, w: 1.6 }),
    pn = bd.dot('P', P0, { v: 'P', pen: 'a' }),
    cut = (hot = true): Part[] => bd.bar('pd', d, P0, null, { pen: dp, hot }),
    far: Pt = up ? [B[0], A[1]] : [A[0], B[1]],
    wide = bd.bar('w', A, far, nMx(w), { pen: wp, dash: true });
  const inside = lt(qmul(qsub(A[i], d[i]), qsub(B[i], d[i])), Q0);
  const part = (X: Pt, id: string, pen: Pen): Part => bd.fill(id, [d, X, P0], { pen, fill: 0.3, line: true, w: 1.6 });
  const [hi, lo] = lt(A[i], B[i]) ? [B[i], A[i]] : [A[i], B[i]];
  const rule =
    n !== 'D'
      ? `$${n}$ は①の上の点。$P${n}$ を底辺にすると、高さは $A$ と $B$ の $${v}$ 座標の差になる。`
      : inside
        ? `$PD$ で2つに分けると、どちらも底辺が $PD$。**高さをたすと、$A$ と $B$ の $${v}$ 座標の差**になる。`
        : `$PD$ を底辺とする2つの三角形の、大きいほうから小さいほうをひく。**高さの差が、$A$ と $B$ の $${v}$ 座標の差**になる。`;
  b.add(ctr(`△ABP=[1/2]×P${n}×(${nMx(hi)}-${pMx(lo)})`), {
    label: '面積の式をつくる',
    goal: `P${n} の長さを使って、△ABP の面積を式にする`,
    desc: `$P${n}$ を底辺とみる。高さにあたるのは、$A$ と $B$ の $${v}$ 座標の差 $${nMx(w)}$（図の $P$ は、仮の場所）`,
    fig: cx.fig(`P${n} を底辺とみた △ABP`, [tri(P0)], cut(), pn, wide),
    fresh: true,
    quiz: askW(`$P${n}$ を底辺とみるとき、高さにあたるのはどれ？`, `$A$ と $B$ の $${v}$ 座標の差`, [
      [`$A$ と $B$ の $${k}$ 座標の差`, `底辺は${up ? 'たて' : 'よこ'}向き。高さは、それに垂直な向きの長さだよ`],
      ['$AB$ の長さ', '$AB$ はななめの線。高さは、底辺に垂直にはかるよ'],
    ]),
    why: why('なぜ、この式で面積が出るの？', rule, [
      n === 'D'
        ? { play: [cx.fig('△APD', pn, cut(false), [tri(P0), part(A, 'q1', 'b')]), cx.fig('△BPD', pn, cut(false), [tri(P0), part(B, 'q2', 'd')])], ms: 1300, note: inside ? `$△APD+△BPD=△ABP$` : `$△APD$ と $△BPD$ の差が、$△ABP$` }
        : { fig: cx.fig(`P${n} が底辺の三角形`, pn, cut(), [tri(P0)], wide) },
    ]),
  });
  b.group({
    label: `P${n} の長さを求める`,
    goal: `面積が ${alt(nMx(S))} になる P${n} の長さを、逆に求める`,
    desc: `$[1/2]×P${n}×${nMx(w)}$ が $${nMx(S)}$ になるので、$P${n}=${nMx(pd)}$`,
    quiz: ask(`$P${n}$ の長さは、いくつになればいい？`, `$${nMx(pd)}$`, [
      [`$${nMx(qdiv(S, w))}$`, '三角形の面積には、$[1/2]$ がついていたね'],
      [`$${nMx(qdiv(S, qmul(Q(2), w)))}$`, '$[1/2]$ をかけたあとの数が面積。もとにもどすには？'],
      [`$${nMx(qadd(pd, Q(1)))}$`, '式に入れて、面積をたしかめてみよう'],
    ]),
  });
  const show = cx.fig(`P${n} を求める`, [tri(P0)], cut(), pn, wide);
  b.step(ctr(`[1/2]×P${n}×${nMx(w)}=${nMx(S)}`), { label: '面積を入れる', desc: `$△ABP$ の面積は $${nMx(S)}$`, fig: show, fresh: true });
  b.step(ctr(`P${n}=${nMx(S)}×2÷${nMx(w)}=${nMx(pd)}`), { label: '長さを求める', desc: `両辺を 2倍して、$${nMx(w)}$ でわる`, fig: show, fresh: true });
  const [u0, u1] = [ps[0][j], ps[1][j]],
    both = [up ? '上と下' : '右と左', up ? '上' : '右'];
  const two: Part[] = [...bd.dot('P', ps[0], { v: 'P', pen: 'a', hot: true }), ...bd.dot('Q', ps[1], { v: 'P', pen: 'a', hot: true }), ...bd.bar('pd', d, ps[0], nMx(pd), { pen: dp }), ...bd.bar('pe', d, ps[1], nMx(pd), { pen: dp })];
  b.add([eq(k, `${nMx(d[j])}+${nMx(pd)}=${nMx(u0)}`), eq(k, `${nMx(d[j])}-${nMx(pd)}=${nMx(u1)}`)], {
    label: `P の ${k} 座標を2つ出す`,
    goal: `点 ${n} から ${alt(nMx(pd))} だけはなれた所をさがす`,
    desc: `${where}の上で、$${n}$ から $${nMx(pd)}$ はなれた所は、${both[0]}の**2か所**ある`,
    fig: cx.fig(`${n} から ${alt(nMx(pd))} はなれた、2つの点`, two),
    fresh: true,
    quiz: askW(`$P${n}=${nMx(pd)}$ になる P は、どこにある？`, `$${n}$ の${both[0]}の、両方`, [
      [`$${n}$ より${both[1]}だけ`, `反対がわにも、$P${n}$ が同じ長さの点があるよ`],
      !qeq(u0, pd) && !qeq(u1, pd) && [`$${k}$ 座標が $${nMx(pd)}$ の所だけ`, `$${nMx(pd)}$ は、$${n}$ からのはなれ方だよ`],
      ['原点の所', `$${n}$ から、$${nMx(pd)}$ だけはなれた所をさがそう`],
    ]),
    why: why('なぜ、2つあるの？', `$P${n}$ の長さが同じなら、面積は同じ。$${n}$ の${both[0]}に、1つずつある。`, [{ play: ps.map((X, q) => cx.fig(q ? '反対がわの三角形' : '一方のがわの三角形', [tri(X), ...bd.dot('P', X, { v: 'P', pen: 'a' }), ...bd.bar('pd', d, X, nMx(pd), { pen: dp })])), ms: 1300, note: `どちらも $[1/2]×${nMx(pd)}×${nMx(w)}=${nMx(S)}$` }], '片方だけ答えて、終わりにしないように。'),
  });
  b.add(ctr(`P${ps.map((p) => pMxy(p)).join('"、"')}`), { label: '2つとも答える', goal: '見つけた2つの点を、答えにまとめる', desc: `${where}の上の点なので、$${v}$ 座標は $${nMx(d[i])}$`, fig: cx.fig('面積が同じ、2つの三角形', [bd.fill('t0', [A, B, ps[0]], { fill: 0.16, line: true, w: 1.4 }), bd.fill('t1', [A, B, ps[1]], { pen: 'd', fill: 0.16, line: true, w: 1.4 })], bd.dot('P', ps[0], { pen: 'a' }), bd.dot('Q', ps[1], { v: `P${pMxy(ps[1])}`, pen: 'a' })), fresh: true });
  return b.done({
    answer: `$P${ps.map((p) => pMxy(p)).join('$、$')}$`,
    check: `長方形で囲む方法で面積を調べても、$P${pMxy(ps[0])}$ のとき $${nMx(areaQ(A, B, ps[0]))}$、$P${pMxy(ps[1])}$ のとき $${nMx(areaQ(A, B, ps[1]))}$。どちらも、もとの面積と同じ！`,
    doneGoal: '面積の条件に合う点が求められた！',
  });
}

