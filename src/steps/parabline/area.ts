/* 放物線と三角形の面積。
 *   oab △OAB（x 座標から）　oabl △OAB（直線の式から）　oac 直線 AB と軸の交点 C を使う三角形
 *   pab 放物線の上の3点の三角形　ars 面積から a を求める　two2 2つの放物線の上の点
 * 考え方は1つ：**たての線を底辺にすると、高さは x 座標だけで分かる**。 */
import { Q, Q0, Q1, qabs, qadd, qdiv, qeq, qmul, qneg, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { steps, why, type Builder } from '../../kit/build.ts';
import { ctr, eq } from '../../kit/line.ts';
import type { KitSolution } from '../../kit/theme.ts';
import { rOpt, vals, type Vals } from '../../kit/vals.ts';
import { coefMx, nMx, pMx } from '../../math/num.ts';
import { AF, EQF, NUM, O, alt, areaQ, ask, askN, differ, eqMx, lnMx, lt, nP, notO, onP, paMx, pair, rA, rLn, rQ, rX, subLine, tLn, tPa, tooBig, through, two2, yAt, type Eqn, type Ln, type Mod, type Pt } from './base.ts';
import type { Cx, Part } from './board.ts';
import { HALF, axisHand, baseArea, lineHand, sHalf, toY } from './hands.ts';
import { lineLook } from './lines.ts';
import { boxCheck, crossHand, cxOf, finish, known, solveLin, splitHand, whyShort, xMarks, yHand } from './para.ts';

export const tx = (q: Rat): string => alt(nMx(q)).replace(/(\d+)分の(\d+)/g, '$2/$1');
export const LINE_O = '直線 AB が原点を通る';
/** 直線 AB の式 → 切片 C */
export function abLine(b: Builder, cx: Cx, a: Rat, A: Pt, B: Pt, o: { why?: boolean; quiz?: boolean; goal?: string } = {}): Ln {
  return lineHand(b, cx, { P: A, Q: B, nP: 'A', nQ: 'B', name: '直線 AB', id: 'ab', pen: 'd', why: o.why, quiz: o.quiz, goal: o.goal, last: o.why === false ? undefined : whyShort(a, A[0], B[0], through(A, B)) });
}
export const cutC = (b: Builder, cx: Cx, l: Ln, o: { why?: boolean; quiz?: boolean; goal?: string } = {}): Pt => axisHand(b, cx, { l, tag: '直線 AB', ax: 'y', n: 'C', pen: 'c', goal: o.goal ?? '直線 AB が y 軸と交わる点 C を求める', why: o.why, quiz: o.quiz });
export const triLook = (cx: Cx, ps: readonly Pt[]): Part => cx.bd.fill('tri', ps, { fill: 0.16, line: true, w: 2 });

/* ---- △OAB ---- */

interface OabP {
  k: 'oab';
  a: Rat;
  p: Rat;
  q: Rat;
}
const oabCx = (t: { a: Rat; p: Rat; q: Rat }): Cx => {
  const [A, B] = [onP(t.a, t.p), onP(t.a, t.q)];
  const cx = cxOf(t.a, [['A', t.p], ['B', t.q]], { see: [[Q0, through(A, B).b]], later: (g) => g.line('_', through(A, B)) });
  return cx.put('tri', triLook(cx, [O, A, B]));
};
/** A・B の座標が分かってから、面積まで。C は、直線 AB と y 軸の交点 */
export function oabArea(b: Builder, cx: Cx, A: Pt, B: Pt, l: Ln, o: { short?: boolean; goal?: string; why?: boolean; quiz?: boolean } = {}): Rat {
  const C = cutC(b, cx, l, { why: o.why, quiz: o.quiz });
  return splitHand(b, cx, { A, B, nA: 'A', nB: 'B', V: O, nV: 'O', D: C, nD: 'C', goal: o.goal, short: o.short, why: o.why, quiz: o.quiz }).S;
}
export const oabMod: Mod<OabP> = {
  kind: {
    k: 'oab',
    name: '△OAB の面積',
    group: '三角形の面積',
    sub: '放物線の上の2点と原点',
    form: '放物線 $y=$ {0} $x^2$ の上の2点\nA（x 座標 {1}）\nB（x 座標 {2}）\nと原点 O の △OAB の面積',
    f: [AF, { name: 'A の x 座標', ...NUM }, { name: 'B の x 座標', ...NUM }],
    ex: [vals('oab', [1, -1, 2]), vals('oab', ['[1/2]', -2, 4]), vals('oab', [1, -2, 2]), vals('oab', [-1, 1, 3])],
    note: '$y$ 軸の同じがわに2点があるときも解ける',
  },
  read(v: Vals) {
    const a = rA(v, 0),
      [p, q] = [rX(v, 1, 'A', a), rX(v, 2, 'B', a)];
    notO(p, 'A', '三角形ができません');
    notO(q, 'B', '三角形ができません');
    differ(p, q, 'A', 'B');
    return { k: 'oab', a, p, q };
  },
  text: (t) => `${tPa(t.a)} の上の2点（x＝${tx(t.p)}、${tx(t.q)}）と△OABの面積`,
  ask: (t) => ({ text: `放物線 $${paMx(t.a)}$ の上に、2点 $A$、$B$ がある。$x$ 座標は、$A$ が $${nMx(t.p)}$、$B$ が $${nMx(t.q)}$。原点を $O$ とするとき、$△OAB$ の面積を求めよう。` }),
  start: () => '△OAB の面積を求める',
  fig0: (t) => {
    const cx = oabCx(t);
    return cx.fig('放物線の上の2点 A、B と原点 O を頂点とする三角形', xMarks(cx, [['A', t.p], ['B', t.q]]));
  },
  solve(t): KitSolution {
    const b = steps(),
      { a, p, q } = t,
      cx = oabCx(t);
    b.start(ctr(`${paMx(a)}"、A の "x"座標 "${nMx(p)}"、B の "x"座標 "${nMx(q)}`), { label: '図を見る', goal: this.start(t), desc: '色のついた所が $△OAB$。まず、$A$ と $B$ の座標を求めよう', fig: this.fig0(t) });
    const [A, B] = yHand(b, cx.put('xs', xMarks(cx, [['A', p], ['B', q]])), a, [{ n: 'A', x: p }, { n: 'B', x: q }]);
    let S: Rat;
    if (qeq(A[1], B[1])) {
      /* A と B が左右対称：AB がよこの線なので、そのまま底辺にする */
      S = baseArea(b, cx, { A: O, B: lt(A[0], B[0]) ? A : B, C: lt(A[0], B[0]) ? B : A, n: ['O', lt(A[0], B[0]) ? 'A' : 'B', lt(A[0], B[0]) ? 'B' : 'A'], left: '△OAB', pick: true });
    } else S = oabArea(b, cx, A, B, abLine(b, cx, a, A, B));
    return finish(b, cx, { answer: `$${nMx(S)}$`, check: boxCheck(A, B, 'A', 'B'), doneGoal: '△OAB の面積が求められた！' });
  },
};

/* ---- 直線の式から ---- */

interface OablP {
  k: 'oabl';
  a: Rat;
  e: Eqn;
  p: Rat;
  q: Rat;
}
const oablCx = (t: OablP, all: boolean): Cx => {
  const [A, B] = [onP(t.a, t.p), onP(t.a, t.q)];
  const cx = cxOf(t.a, [['A', t.p], ['B', t.q]], { see: [[Q0, t.e.ln.b]], name: '①', later: (g) => g.line('_', t.e.ln) });
  if (all) cx.put('tri', triLook(cx, [O, A, B]));
  return cx.put('ab', cx.bd.line('ab', t.e.ln, { pen: 'd', name: '②' }));
};
export const oablMod: Mod<OablP> = {
  kind: {
    k: 'oabl',
    name: '△OAB（直線の式から）',
    group: '三角形の面積',
    sub: '交点 A、B を求めてから',
    form: '放物線 $y=$ {0} $x^2$ と\n直線 {1} の交点を A、B とする\n△OAB の面積',
    f: [AF, { name: '直線の式', ...EQF }],
    ex: [vals('oabl', [1, 'y=x+6']), vals('oabl', ['[1/2]', 'y=-x+4']), vals('oabl', [-1, 'y=x-2'])],
    note: '交点が整数か分数になる直線を入れる',
  },
  read(v: Vals) {
    const a = rA(v, 0),
      e = rLn(v, 1),
      [p, q] = two2(a, e.ln);
    if (!e.ln.b.n) throw new UserError('直線が原点 O を通っているので、△OAB ができません。y＝x＋6 のように、原点を通らない直線にしてください');
    return { k: 'oabl', a, e, p, q };
  },
  text: (t) => `${tPa(t.a)} と ${tLn(t.e.ln)} の△OABの面積`,
  ask: (t) => ({ text: '放物線①と直線②が、2点 $A$、$B$ で交わっている。原点を $O$ とするとき、$△OAB$ の面積を求めよう。($A$ は、$x$ 座標が小さいほうの点)'.replace('($A$', '（$A$').replace('点)', '点）'), lines: [ctr(paMx(t.a), { tag: '①' }), ctr(eqMx(t.e), { tag: '②' })] }),
  start: () => '△OAB の面積を求める',
  fig0: (t) => oablCx(t, true).fig('放物線①と直線②の交点 A、B と、原点 O の三角形'),
  solve(t): KitSolution {
    const b = steps(),
      cx = oablCx(t, true),
      { a } = t,
      l = t.e.ln;
    b.start([ctr(paMx(a), { tag: '①' }), ctr(eqMx(t.e), { tag: '②' })], { label: '図を見る', goal: this.start(t), desc: '三角形の頂点 $A$、$B$ は、①と②の交点。まず、座標を求めよう', fig: this.fig0(t) });
    toY(b, t.e, '②', 'ab', 'd', cx);
    crossHand(b, cx, { a, l, names: ['A', 'B'], nl: '直線', goal: '交点 A、B の x 座標を求める式をつくる' });
    const [A, B] = [onP(a, t.p), onP(a, t.q)];
    const S = l.a.n ? oabArea(b, cx, A, B, l) : baseArea(b, cx, { A: O, B: A, C: B, n: ['O', 'A', 'B'], left: '△OAB', pick: true });
    return finish(b, cx, { answer: `$${nMx(S)}$`, check: boxCheck(A, B, 'A', 'B'), doneGoal: '△OAB の面積が求められた！' });
  },
};

/* ---- 直線 AB と軸の交点 C を使う三角形 ---- */

interface OacP {
  k: 'oac';
  a: Rat;
  p: Rat;
  q: Rat;
  tri: 'a' | 'b';
  ax: 'x' | 'y';
  l: Ln;
  C: Pt;
}
const oacCx = (t: OacP): Cx => {
  const [A, B] = [onP(t.a, t.p), onP(t.a, t.q)];
  const cx = cxOf(t.a, [['A', t.p], ['B', t.q]], { see: [t.C], later: (g) => g.line('_', t.l) });
  cx.put('tri', triLook(cx, [O, t.tri === 'a' ? A : B, t.C]));
  return cx.put('ab', lineLook(cx, t.l, 'ab', 0.5)).put('dC', cx.bd.dot('C', t.C, { v: 'C', pen: 'c' }));
};
export const oacMod: Mod<OacP> = {
  kind: {
    k: 'oac',
    name: '軸との交点 C を使う三角形',
    group: '三角形の面積',
    sub: '△OAC、△OBC の面積',
    form: '放物線 $y=$ {0} $x^2$ の上の2点\nA（x 座標 {1}）\nB（x 座標 {2}）\n直線 AB と {b} の交点を C として\n{a} の面積',
    f: [AF, { name: 'A の x 座標', ...NUM }, { name: 'B の x 座標', ...NUM }],
    o: [
      { name: '三角形', items: [{ v: 'a', t: '△OAC' }, { v: 'b', t: '△OBC' }] },
      { name: '軸', items: [{ v: 'x', t: 'x軸' }, { v: 'y', t: 'y軸' }] },
    ],
    ex: [vals('oac', [1, -1, 2], ['b', 'x']), vals('oac', ['[1/2]', -2, 4], ['b', 'y']), vals('oac', [1, -3, 1], ['a', 'x'])],
  },
  read(v: Vals) {
    const a = rA(v, 0),
      [p, q] = [rX(v, 1, 'A', a), rX(v, 2, 'B', a)];
    notO(p, 'A', '三角形ができません');
    notO(q, 'B', '三角形ができません');
    differ(p, q, 'A', 'B');
    const ax = rOpt(v, 1, ['x', 'y']),
      l = through(onP(a, p), onP(a, q));
    if (ax === 'x' && !l.a.n) throw new UserError('A と B の高さが同じなので、直線 AB は x 軸と交わりません。x 座標を変えるか、「y軸」をえらんでください');
    const C: Pt = ax === 'y' ? [Q0, l.b] : [qneg(qdiv(l.b, l.a)), Q0];
    tooBig([C], '点 C');
    return { k: 'oac', a, p, q, tri: rOpt(v, 0, ['a', 'b']), ax, l, C };
  },
  text: (t) => `${tPa(t.a)}、x＝${tx(t.p)}、${tx(t.q)}、${t.ax}軸上のCと△O${t.tri.toUpperCase()}Cの面積`,
  ask: (t) => ({ text: `放物線 $${paMx(t.a)}$ の上に、2点 $A$、$B$ がある。$x$ 座標は、$A$ が $${nMx(t.p)}$、$B$ が $${nMx(t.q)}$。直線 $AB$ と $${t.ax}$ 軸の交点を $C$ とするとき、$△O${t.tri.toUpperCase()}C$ の面積を求めよう。` }),
  start: (t) => `△O${t.tri.toUpperCase()}C の面積を求める`,
  fig0: (t) => {
    const cx = oacCx(t);
    return cx.fig(`直線 AB と ${t.ax} 軸の交点 C と、三角形`, xMarks(cx, [['A', t.p], ['B', t.q]]));
  },
  solve(t): KitSolution {
    const b = steps(),
      cx = oacCx(t),
      { a, p, q, ax } = t,
      n = t.tri.toUpperCase();
    b.start(ctr(`${paMx(a)}"、A の "x"座標 "${nMx(p)}"、B の "x"座標 "${nMx(q)}`), { label: '図を見る', goal: this.start(t), desc: `色のついた所が $△O${n}C$。$C$ は、直線 $AB$ の式から求める`, fig: this.fig0(t) });
    const [A, B] = yHand(b, cx.put('xs', xMarks(cx, [['A', p], ['B', q]])), a, [{ n: 'A', x: p }, { n: 'B', x: q }]);
    const l = abLine(b, cx, a, A, B),
      C = axisHand(b, cx, { l, tag: '直線 AB', ax, n: 'C', pen: 'c' }),
      V = t.tri === 'a' ? A : B;
    const S = baseArea(b, cx, { A: V, B: O, C, n: [n, 'O', 'C'], left: `△O${n}C`, pick: true });
    const other = t.tri === 'a' ? B : A,
      m = t.tri === 'a' ? 'B' : 'A',
      S2 = areaQ(O, other, C),
      S3 = areaQ(O, A, B),
      out = !(lt(p, C[0]) !== lt(q, C[0]));
    return finish(b, cx, {
      answer: `$${nMx(S)}$`,
      check: `もう1つの $△O${m}C$ の面積は $${nMx(S2)}$。${out ? `2つの差 $${nMx(lt(S, S2) ? S2 : S)}-${nMx(lt(S, S2) ? S : S2)}=${nMx(S3)}$` : `2つの和 $${nMx(S)}+${nMx(S2)}=${nMx(S3)}$`} は、${boxCheck(A, B, 'A', 'B').includes('同じ面積') ? 'まわりの図形をひいて求めた' : ''} $△OAB$ の面積と合っている！`,
      doneGoal: `△O${n}C の面積が求められた！`,
    });
  },
};

/* ---- 放物線の上の3点 ---- */

interface PabP {
  k: 'pab';
  a: Rat;
  p: Rat;
  q: Rat;
  r: Rat;
}
const pabCx = (t: PabP): Cx => {
  const [A, B, P] = [onP(t.a, t.p), onP(t.a, t.q), onP(t.a, t.r)],
    l = through(A, B),
    D: Pt = [t.r, yAt(l, t.r)];
  const cx = cxOf(t.a, [['A', t.p], ['B', t.q], ['P', t.r]], { see: [D], later: (g) => [...g.line('_', l), g.seg('_2', P, D)] });
  return cx.put('tri', triLook(cx, [P, A, B]));
};
export const pabMod: Mod<PabP> = {
  kind: {
    k: 'pab',
    name: '△PAB の面積',
    group: '三角形の面積',
    sub: '3点とも放物線の上にある',
    form: '放物線 $y=$ {0} $x^2$ の上の3点\nA（x 座標 {1}）\nB（x 座標 {2}）\nP（x 座標 {3}）\nの △PAB の面積',
    f: [AF, { name: 'A の x 座標', ...NUM }, { name: 'B の x 座標', ...NUM }, { name: 'P の x 座標', ...NUM }],
    ex: [vals('pab', [1, -2, 3, 1]), vals('pab', ['[1/2]', -4, 2, -2]), vals('pab', [1, -1, 2, 3])],
    note: 'P は、A と B の間でも、外がわでもよい',
  },
  read(v: Vals) {
    const a = rA(v, 0),
      [p, q, r] = [rX(v, 1, 'A', a), rX(v, 2, 'B', a), rX(v, 3, 'P', a)];
    differ(p, q, 'A', 'B');
    differ(p, r, 'A', 'P');
    differ(q, r, 'B', 'P');
    const l = through(onP(a, p), onP(a, q));
    tooBig([[r, yAt(l, r)]], '直線 AB の上の点');
    return { k: 'pab', a, p, q, r };
  },
  text: (t) => `${tPa(t.a)} の上の3点（x＝${tx(t.p)}、${tx(t.q)}、${tx(t.r)}）の△PAB`,
  ask: (t) => ({ text: `放物線 $${paMx(t.a)}$ の上に、3点 $A$、$B$、$P$ がある。$x$ 座標は、$A$ が $${nMx(t.p)}$、$B$ が $${nMx(t.q)}$、$P$ が $${nMx(t.r)}$。$△PAB$ の面積を求めよう。` }),
  start: () => '△PAB の面積を求める',
  fig0: (t) => {
    const cx = pabCx(t);
    return cx.fig('放物線の上の3点 A、B、P の三角形', xMarks(cx, [['A', t.p], ['B', t.q], ['P', t.r]]));
  },
  solve(t): KitSolution {
    const b = steps(),
      { a, p, q, r } = t,
      cx = pabCx(t);
    b.start(ctr(`${paMx(a)}"、"x"座標は A "${nMx(p)}"、B "${nMx(q)}"、P "${nMx(r)}`), { label: '図を見る', goal: this.start(t), desc: 'どの辺もななめ。$P$ を通る**たての線**を、底辺に使おう'.replace('どの辺もななめ。', [p, q, r].every((x, i, z) => !z.some((y, j) => j !== i && qeq(qabs(x), qabs(y)))) ? 'どの辺もななめ。' : ''), fig: this.fig0(t) });
    cx.put('xs', xMarks(cx, [['A', p], ['B', q], ['P', r]]));
    const [A, B, P] = yHand(b, cx, a, [{ n: 'A', x: p }, { n: 'B', x: q }, { n: 'P', x: r }], { label: '3点の y 座標を求める' });
    const l = abLine(b, cx, a, A, B),
      D: Pt = [r, yAt(l, r)];
    b.add(ctr(`y=${subLine(l, r)}"、"${nP('D', D)}`), {
      label: 'P の真上・真下の点を求める',
      goal: 'P を通るたての線が、直線 AB と交わる点 D を求める',
      desc: `$D$ は、$P$ と $x$ 座標が同じ $${nMx(r)}$。直線 $AB$ の式に入れる`,
      fig: cx.put('dD', cx.bd.dot('D', D, { pen: 'c' })).fig('P を通るたての線と直線 AB の交点 D', [cx.bd.seg('vd', P, D, { pen: 'c', w: 4, hot: true })]),
      fresh: true,
      quiz: askN('$D$ の $y$ 座標は、どれ？', D[1], [
        [P[1], 'それは、放物線の上の $P$ の $y$ 座標だよ。$D$ は、直線の上にあるよ'],
        [qmul(l.a, r), '直線の式の、数の項もたそう'],
        [l.b, 'それは切片。$x$ 座標が $0$ の所だよ'],
      ]),
      why: why('なぜ、たての線をひくの？', '**たての線**なら、長さが $y$ 座標のひき算で分かる。しかも、その線からの高さは、$x$ 座標のひき算で分かる。', [{ fig: cx.fig('P を通るたての線 PD', [cx.bd.seg('vd', P, D, { pen: 'c', w: 4.5 })]), note: '$P$ と $D$ は、$x$ 座標が同じ。だから、$PD$ は、まっすぐたての線' }], '$O$ のときに $y$ 軸を使ったのと、同じ考え方だよ。'),
    });
    const s = splitHand(b, cx, { A, B, nA: 'A', nB: 'B', V: P, nV: 'P', D, nD: 'D' });
    const d = qabs(qmul(qsub(r, p), qsub(r, q))),
      PD = qabs(qmul(a, d));
    return finish(b, cx, {
      answer: `$${nMx(s.S)}$`,
      check: `まとめて計算してもよい。$[1/2]×DP×("A と B の "x" 座標の差")=[1/2]×${nMx(PD)}×${nMx(qabs(qsub(q, p)))}=${nMx(sHalf(PD, qabs(qsub(q, p))))}$。同じ面積になった！`,
      doneGoal: '△PAB の面積が求められた！',
    });
  },
};

/* ---- 面積から a を求める ---- */

interface ArsP {
  k: 'ars';
  p: Rat;
  q: Rat;
  S: Rat;
  a: Rat;
}
const arsCx = (t: ArsP): Cx => {
  const cx = oabCx(t);
  return cx.put('ab', lineLook(cx, through(onP(t.a, t.p), onP(t.a, t.q)), 'ab', 0.6));
};
const inA = (k: Rat): string => coefMx(k, 'a');
export const arsMod: Mod<ArsP> = {
  kind: {
    k: 'ars',
    name: '面積から a を求める',
    group: '三角形の面積',
    sub: '△OAB の面積が分かっている',
    form: '放物線 $y=ax^2$（$a>0$）の上の2点\nA（x 座標 {0}）\nB（x 座標 {1}）\n△OAB の面積が {2} のとき\n$a$ の値',
    f: [{ name: 'A の x 座標', ...NUM }, { name: 'B の x 座標', ...NUM }, { name: '面積', keys: ['frac'], ops: '.', size: 's' }],
    ex: [vals('ars', [-1, 2, 6]), vals('ars', [-2, 4, 12]), vals('ars', [-3, 2, 5])],
  },
  read(v: Vals) {
    const [p, q] = [rQ(v.f[0], 'A の x 座標', 30), rQ(v.f[1], 'B の x 座標', 30)],
      S = rQ(v.f[2], '面積', 2000);
    notO(p, 'A', '三角形ができません');
    notO(q, 'B', '三角形ができません');
    differ(p, q, 'A', 'B');
    if (S.n <= 0) throw new UserError('面積は、0 より大きい数にしてください');
    const a = qdiv(S, qmul(HALF, qabs(qmul(qmul(p, q), qsub(q, p)))));
    if (a.d > 120) throw new UserError('a の値が、分母の大きい分数になります。面積か、x 座標を見直してください');
    tooBig([onP(a, p), onP(a, q)], '放物線の上の点');
    return { k: 'ars', p, q, S, a };
  },
  text: (t) => `y=ax² の2点（x＝${tx(t.p)}、${tx(t.q)}）、△OABの面積${tx(t.S)}`,
  ask: (t) => ({ text: `放物線 $y=ax^2$（$a>0$）の上に、2点 $A$、$B$ がある。$x$ 座標は、$A$ が $${nMx(t.p)}$、$B$ が $${nMx(t.q)}$。$△OAB$ の面積が $${nMx(t.S)}$ のとき、$a$ の値を求めよう。` }),
  start: () => '面積から、a の値を求める',
  fig0: (t) => {
    const cx = arsCx(t);
    return cx.fig('放物線の上の2点 A、B と原点 O の三角形', xMarks(cx, [['A', t.p], ['B', t.q]]));
  },
  solve(t): KitSolution {
    const b = steps(),
      cx = arsCx(t),
      { p, q, S, a } = t,
      [A, B] = [onP(a, p), onP(a, q)],
      pp = qmul(p, p),
      qq = qmul(q, q),
      sum = qadd(p, q),
      c = qneg(qmul(p, q)),
      C: Pt = [Q0, qmul(a, c)],
      oc = qabs(c),
      w = qabs(qsub(q, p)),
      inn = c.n > 0;
    b.start(ctr(`y=ax^2"、"△OAB=${nMx(S)}`), { label: '図を見る', goal: this.start(t), desc: '$a$ が分からないので、座標も面積も、**$a$ の式**で表す。グラフの目もりは、まだ決まらない', fig: this.fig0(t) });
    b.group({ label: 'A、B の座標を a で表す', goal: 'y 座標を、a の式で表す', desc: `$A${pair(nMx(p), inA(pp))}$、$B${pair(nMx(q), inA(qq))}$`, quiz: ask('$A$ の $y$ 座標を $a$ で表すと、どれ？', `$${inA(pp)}$`, [[`$${inA(qmul(Q(2), p))}$`, '2乗は、2倍とはちがうよ'], p.n < 0 && [`$${inA(qneg(pp))}$`, '負の数の2乗は、正の数だよ'], [`$${inA(p)}$`, '$x$ 座標を2乗するのを、わすれていないかな'], [`$a+${nMx(pp)}$`, '$ax^2$ は、$a$ と $x^2$ を**かけた**ものだよ']]) });
    for (const [n, x, y, P] of [['A', p, pp, A], ['B', q, qq, B]] as const) b.step(ctr(`y=a×#b{${nMx(x).startsWith('-') || x.d > 1 ? `(${nMx(x)})` : nMx(x)}}^2=${inA(y)}"、"${n}${pair(nMx(x), inA(y))}`), { label: `${n} の座標`, desc: `$y=ax^2$ の $x$ に $${nMx(x)}$ を入れる`, fig: cx.put(`d${n}`, cx.bd.dot(n, P, { v: `${n}${pair(nMx(x), inA(y))}` })).fig(`点 ${n} の y 座標を a で表した`, cx.bd.dot(n, P, { v: `${n}${pair(nMx(x), inA(y))}`, hot: true })), fresh: true });
    b.group({ label: '直線 AB の式を a で表す', goal: '底辺になる切片を、a の式で表す', desc: `傾きは $${sum.n ? inA(sum) : '0'}$、切片は $${inA(c)}$`, quiz: ask('直線 $AB$ の切片を $a$ で表すと、どれ？', `$${inA(c)}$`, [[`$${inA(qneg(c))}$`, '切片の符号を、図でたしかめよう'], sum.n !== 0 && [`$${inA(sum)}$`, 'それは傾き。$A$ の座標を入れて、切片を求めよう'], [`$${inA(qadd(c, pp))}$`, '$A$ の座標を入れたあとの計算を、見直そう']]) });
    const [L, R] = lt(p, q) ? [p, q] : [q, p];
    b.step(eq('"傾き"', `[${inA(qmul(R, R))}-${inA(qmul(L, L))}/${nMx(R)}-${pMx(L)}]=${sum.n ? inA(sum) : '0'}`), {
      label: '傾きを a で表す',
      desc: `$y$ の増加量は $${inA(qsub(qmul(R, R), qmul(L, L))) || '0'}$、$x$ の増加量は $${nMx(qsub(R, L))}$`,
      fresh: true,
      why: why('文字があっても、傾きを計算できるの？', '$a$ も数の代わり。**同じ文字の項どうし**なら、ふつうに計算できる。', [{ lines: ctr(`${inA(qmul(R, R))}-${inA(qmul(L, L))}=${inA(qsub(qmul(R, R), qmul(L, L)))}`), note: `$${nMx(qmul(R, R))}-${nMx(qmul(L, L))}=${nMx(qsub(qmul(R, R), qmul(L, L)))}$ と同じように計算する` }]),
    });
    const ax = qmul(sum, p);
    b.step(ctr(`b=${inA(pp)}${ax.n ? (qneg(ax).n > 0 ? '+' : '') + inA(qneg(ax)) : ''}=${inA(c)}`), { label: '切片を a で表す', desc: sum.n ? `$y=${inA(sum)}x+b$ に $A$ の座標を入れると、$b=${inA(c)}$` : `$A$ と $B$ は同じ高さなので、切片も $${inA(c)}$`, fig: cx.put('dC', cx.bd.dot('C', C, { v: `C${pair('0', inA(c))}`, pen: 'c' })).fig('直線 AB と y 軸の交点 C'), fresh: true });
    const [hp, hq] = [qabs(p), qabs(q)];
    cx.del('tri').put('t1', cx.bd.fill('t1', [O, A, C], { pen: 'a', fill: 0.28, line: true, w: 1.8 })).put('t2', cx.bd.fill('t2', [O, B, C], { pen: 'e', fill: 0.2, line: true, w: 1.8 }));
    cx.put('vd', cx.bd.bar('vd', O, C, inA(oc), { pen: 'c', w: 4.5 }));
    b.group({
      label: '面積を a で表す',
      goal: 'y 軸で2つに分けて、面積の式をつくる',
      desc: `底辺 $OC$ は $${inA(oc)}$、高さの${inn ? '和' : '差'}は $${nMx(w)}$`,
      quiz: ask('$△OAB$ の面積を表す式は、どれ？', `$[1/2]×${inA(oc)}×${nMx(w)}$`, [
        [`$${inA(oc)}×${nMx(w)}$`, '三角形の面積は、底辺×高さの半分だよ'],
        [`$[1/2]×${inA(oc)}×${nMx(inn ? qabs(qsub(hp, hq)) : qadd(hp, hq))}$`, inn ? '左右の三角形の、面積を**たす**よ' : '$A$ と $B$ は $y$ 軸の同じがわ。大きい三角形から小さい三角形をひこう'],
        [`$[1/2]×${inA(oc)}×${nMx(lt(hp, hq) ? hq : hp)}$`, 'それは、片方の三角形だけだよ'],
      ]),
    });
    b.step(eq('△OAB', `[1/2]×#c{${inA(oc)}}×(#b{${nMx(inn ? hp : lt(hp, hq) ? hq : hp)}}${inn ? '+' : '-'}#b{${nMx(inn ? hq : lt(hp, hq) ? hp : hq)}})`), {
      label: '面積の式をつくる',
      desc: `$OC$ を底辺とみた、2つの三角形の${inn ? '和' : '差'}。高さは、$A$ と $B$ の $x$ 座標から分かる`,
      fig: cx.fig('y 軸で分けた2つの三角形', cx.bd.bar('h1', [Q0, A[1]], A, nMx(hp), { pen: 'b', dash: true }), cx.bd.bar('h2', [Q0, B[1]], B, nMx(hq), { pen: 'b', dash: true })),
      fresh: true,
      why: why('なぜ、まとめて計算できるの？', `2つの三角形は、底辺 $OC$ が共通。だから、**高さをまとめて**計算できる。`, [{ lines: [ctr(`[1/2]×${inA(oc)}×${nMx(hp)}${inn ? '+' : '" と "'}[1/2]×${inA(oc)}×${nMx(hq)}`), ctr(`[1/2]×${inA(oc)}×${nMx(w)}`)], note: `高さの${inn ? '和' : '差'}は、$A$ と $B$ の $x$ 座標の差 $${nMx(w)}$ と同じ` }]),
    });
    const k = qmul(HALF, qmul(oc, w));
    b.step(eq('△OAB', inA(k)), { label: '計算する', desc: `$[1/2]×${nMx(oc)}×${nMx(w)}=${nMx(k)}$`, fig: cx.fig('面積を a で表せた', [cx.bd.fill('tri', [O, A, B], { fill: 0.14, line: true, hot: true, w: 2.4 })]) });
    b.add(ctr(`${inA(k)}=${nMx(S)}`), { label: '方程式をつくる', goal: '面積が分かっていることを使って、a を求める', desc: `面積は $${nMx(S)}$ と分かっている。だから、$${inA(k)}=${nMx(S)}$`, fresh: true });
    if (!qeq(k, Q1)) {
      known(cx, 'A', A);
      known(cx, 'B', B);
      cx.put('dC', cx.bd.dot('C', C, { pen: 'c' })).put('vd', cx.bd.bar('vd', O, C, nMx(qabs(C[1])), { pen: 'c', w: 4.5 }));
      solveLin(b, inA(k), nMx(S), 'a', { fig: cx.fig('a の値が決まって、座標も分かった') });
    }
    const T = areaQ(O, A, B);
    return finish(b, cx, { answer: `$a=${nMx(a)}$`, check: `$a=${nMx(a)}$ のとき、$${nP('A', A)}$、$${nP('B', B)}$。${boxCheck(A, B, 'A', 'B').replace('別の方法でも求めてみる。', 'この三角形の面積を、別の方法で求めてみる。').replace('同じ面積になった！', `問題の面積 $${nMx(T)}$ と同じ！`)}`, doneGoal: 'a の値が求められた！' });
  },
};

/* ---- 2つの放物線 ---- */

interface Two2P {
  k: 'two2';
  a: Rat;
  p: Rat;
  c: Rat;
  q: Rat;
  want: 'line' | 'area';
}
const two2Cx = (t: Two2P): Cx => {
  const [A, B] = [onP(t.a, t.p), onP(t.c, t.q)],
    l = through(A, B);
  const cx = cxOf(t.a, [['A', t.p], ['B', t.q, t.c]], { see: [[Q0, l.b]], name: '①', later: (g) => g.line('_', l) });
  cx.put('f2', cx.bd.para('f2', t.c, { pen: 'd', name: '②' }));
  return cx.put('ab', cx.bd.line('ab', l, { pen: 'g', w: 2, o: 0.6 }));
};
export const two2Mod: Mod<Two2P> = {
  kind: {
    k: 'two2',
    name: '2つの放物線と直線',
    group: '三角形の面積',
    sub: 'ちがう放物線の上の2点',
    form: '放物線 $y=$ {0} $x^2$ の上の\n点A（x 座標 {1}）と\n放物線 $y=$ {2} $x^2$ の上の\n点B（x 座標 {3}）で\n{a}',
    f: [{ ...AF, name: '1つめの a の値' }, { name: 'A の x 座標', ...NUM }, { ...AF, name: '2つめの a の値' }, { name: 'B の x 座標', ...NUM }],
    o: [{ name: '求めるもの', items: [{ v: 'line', t: '直線 AB の式' }, { v: 'area', t: '△OAB の面積' }] }],
    ex: [vals('two2', [1, -2, '[1/2]', 4], ['area']), vals('two2', [1, 2, '-[1/2]', -2], ['line']), vals('two2', ['[1/2]', -2, '[1/4]', 4], ['area'])],
  },
  read(v: Vals) {
    const a = rA(v, 0, '1つめの a の値'),
      p = rX(v, 1, 'A', a),
      c = rA(v, 2, '2つめの a の値'),
      q = rX(v, 3, 'B', c),
      want = rOpt(v, 0, ['line', 'area']);
    if (qeq(a, c)) throw new UserError('2つの放物線が同じです。a の値をちがう数にするか、「2点を通る直線」の型を使ってください');
    notO(p, 'A', '2点を通る直線の問題にならなくなります');
    notO(q, 'B', '2点を通る直線の問題にならなくなります');
    if (qeq(p, q)) throw new UserError('A と B の x 座標が同じなので、直線 AB が y 軸に平行になります。「2つの放物線とたての線分」の型を使うか、ちがう数にしてください');
    const l = through(onP(a, p), onP(c, q));
    if (want === 'area' && !l.b.n) throw new UserError('直線 AB が原点 O を通るので、△OAB ができません。x 座標か、a の値を変えてください');
    return { k: 'two2', a, p, c, q, want };
  },
  text: (t) => `${tPa(t.a)} の A と ${tPa(t.c)} の B の${t.want === 'line' ? '直線' : '△OAB'}`,
  ask: (t) => ({ text: `放物線①の上に、$x$ 座標が $${nMx(t.p)}$ の点 $A$、放物線②の上に、$x$ 座標が $${nMx(t.q)}$ の点 $B$ がある。${t.want === 'line' ? '直線 $AB$ の式を求めよう。' : '$△OAB$ の面積を求めよう。'}`, lines: [ctr(paMx(t.a), { tag: '①' }), ctr(paMx(t.c), { tag: '②' })] }),
  start: (t) => (t.want === 'line' ? '2点 A、B を通る直線の式を求める' : '△OAB の面積を求める'),
  fig0: (t) => {
    const cx = two2Cx(t);
    return cx.fig('2つの放物線①、②と、その上の点 A、B', xMarks(cx, [['A', t.p], ['B', t.q]]));
  },
  solve(t): KitSolution {
    const b = steps(),
      cx = two2Cx(t),
      { a, p, c, q } = t;
    b.start([ctr(paMx(a), { tag: '①' }), ctr(paMx(c), { tag: '②' })], { label: '図を見る', goal: this.start(t), desc: '$A$ は①、$B$ は②の上の点。**どちらの式を使うか**に気をつけて、座標を求めよう', fig: this.fig0(t) });
    cx.put('xs', xMarks(cx, [['A', p], ['B', q]]));
    const [A, B] = yHand(b, cx, a, [{ n: 'A', x: p }, { n: 'B', x: q, a: c }], { goal: '点がのっている放物線の式に、x 座標を入れる' });
    const l = lineHand(b, cx, { P: A, Q: B, nP: 'A', nQ: 'B', name: '直線 AB', id: 'ab', pen: 'g' });
    if (t.want === 'line') return finish(b, cx, { answer: `$${lnMx(l)}$`, check: `$A$ の $x=${nMx(p)}$ を入れると $y=${nMx(yAt(l, p))}$、$B$ の $x=${nMx(q)}$ を入れると $y=${nMx(yAt(l, q))}$。どちらの点も通っている！`, doneGoal: '直線 AB の式が求められた！' });
    const S = l.a.n ? oabArea(b, cx, A, B, l) : baseArea(b, cx, { A: O, B: lt(p, q) ? A : B, C: lt(p, q) ? B : A, n: ['O', lt(p, q) ? 'A' : 'B', lt(p, q) ? 'B' : 'A'], left: '△OAB', pick: true });
    /* 靴ひもの式は習わないので、まとめて計算する形でたしかめる */
    const w = qabs(qsub(p, q)),
      oc = qabs(l.b);
    return finish(b, cx, { answer: `$${nMx(S)}$`, check: l.a.n ? `まとめて計算してもよい。$OC=${nMx(oc)}$、$A$ と $B$ の $x$ 座標の差は $${nMx(w)}$ なので、$[1/2]×${nMx(oc)}×${nMx(w)}=${nMx(sHalf(oc, w))}$。同じ面積になった！` : boxCheck(A, B, 'A', 'B'), doneGoal: '△OAB の面積が求められた！' });
  },
};
