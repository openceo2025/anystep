/* 直線の応用。
 *   three … 3直線が1点で交わるときの a
 *   col   … 3点が一直線上にあるときの a
 *   notri … 3直線で三角形ができないときの a（ぜんぶ） */
import { Q, Q0, Q1, qadd, qdiv, qeq, qmul, qneg, qsub, type Rat } from '../../core/rational.ts';
import { UserError, type EdNode } from '../../core/step.ts';
import { boxesOf } from '../../figure/planefit.ts';
import { dotp, sceneProblems, seg, txt, type El, type P2 } from '../../figure/scene.ts';
import { LinEq, plainMx } from '../../kit/algebra.ts';
import { choose, steps, why, type Builder } from '../../kit/build.ts';
import { ctr, eq, say, type Line } from '../../kit/line.ts';
import { Simul } from '../../kit/simul.ts';
import type { Why } from '../../kit/theme.ts';
import { nodesStr, rExpr, vals } from '../../kit/vals.ts';
import { coefMx, nMx, pMx, qnum, sMx } from '../../math/num.ts';
import { padd, pc, pscale, toPoly, type Poly } from '../../math/poly.ts';
import { Cvs, alt, cross, eqMx, isOn, lnMx, pMxy, pair, pt, rEqn, same, tPt, through, xy, yAt, type Eqn, type Ln, type Mod, type Pt } from './base.ts';
import { atPt, lineAt, rWithA, solveA } from './eqg.ts';
import { quickLn, solveFig } from './hands.ts';
import { PEN1, PEN2, crossFig, cvs2 } from './meet.ts';
import { seeOf, whyCross, whyLine3, whyPar, whyThree } from './whys.ts';

const TAGS = ['①', '②', '③'] as const;
const hasA = (n: readonly EdNode[]): boolean => /a/.test(nodesStr(n));
const EQA = { keys: ['x', 'y', 'a', '=', 'frac'] as const, ops: '+-.', size: 'l' as const };
const threeF = (): Mod['kind']['f'] => ['①の式', '②の式', '③の式'].map((name) => ({ name, ...EQA, keys: [...EQA.keys] }));

/** a のない2本と、a のある1本 */
interface Trio {
  /** a のない式（番号の順） */
  e: Eqn;
  g: Eqn;
  /** a のある式 */
  h: ReturnType<typeof rWithA>;
  /** それぞれが、何番目の式か */
  at: readonly [number, number, number];
  X: Pt;
}
function rTrio(v: Parameters<Mod['read']>[0]): Trio {
  const w = [0, 1, 2].filter((i) => hasA(v.f[i]));
  if (!w.length) throw new UserError('どの式にも a がありません。分からない数の所を a にした式を、1つ入れてください');
  if (w.length > 1) throw new UserError('a のある式が2つ以上あります。a は、1つの式だけに入れてください');
  const [i, j] = [0, 1, 2].filter((x) => x !== w[0]);
  const e = rEqn(v.f[i], `${TAGS[i]}の式`),
    g = rEqn(v.f[j], `${TAGS[j]}の式`),
    h = rWithA(v.f[w[0]], `${TAGS[w[0]]}の式`),
    X = cross(e.ln, g.ln);
  if (!X) throw new UserError(`${TAGS[i]}と${TAGS[j]}が平行か、同じ直線になっています。交点が1つに決まらないので、式を見直してください`);
  if (Math.abs(qnum(X[0])) > 60 || Math.abs(qnum(X[1])) > 60 || X[0].d > 30 || X[1].d > 30) throw new UserError(`${TAGS[i]}と${TAGS[j]}の交点が、図にかけない数になります。式を見直してください`);
  return { e, g, h, at: [i, j, w[0]], X };
}
const trioLines = (t: Trio, s?: string): Line[] => {
  const m: string[] = [];
  m[t.at[0]] = eqMx(t.e);
  m[t.at[1]] = eqMx(t.g);
  m[t.at[2]] = s ?? t.h.s;
  return m.map((x, i) => ctr(x, { tag: TAGS[i] }));
};
const names3 = (t: Trio): [string, string, string] => [TAGS[t.at[0]], TAGS[t.at[1]], TAGS[t.at[2]]];
/** a のない2本 */
const two = (C: Cvs, t: Trio, o?: number): El[] => {
  const [n1, n2] = names3(t),
    st = o === undefined ? {} : { o };
  return [...C.line('l', { pen: PEN1, name: n1, ...st }), ...C.line('m', { pen: PEN2, name: n2, ...st })];
};
/** 答えとはちがう a の直線（はじめの図に出す）。交点を通らず、図の中を通るもの */
function wrong(t: Trio, not: readonly Rat[], C: Cvs): Ln | null {
  const c = [1, -1, 2, -2, 3, -3, 4, 0, -4, 5, 6].map((k) => Q(k)).filter((k) => not.every((n) => !qeq(n, k)));
  for (const k of c) {
    const m = lineAt(t.h.f, k);
    if (!m || isOn(m, t.X)) continue;
    const far = m.h ? Math.abs(qnum(m.h) - qnum(t.X[0])) : Math.abs(qnum(yAt(m, t.X[0])) - qnum(t.X[1]));
    if (far >= 1.5 && far <= (C.g.y1 - C.g.y0) * 0.6) return m;
  }
  return null;
}
/** a のない2本の交点を求める（1まとまり） */
function meetTwo(b: Builder, t: Trio, C: Cvs, w: Why, ok: string, base: () => El[]): void {
  const [n1, n2, n3] = names3(t),
    S = new Simul([plainMx(t.e.L), plainMx(t.e.R)], [plainMx(t.g.L), plainMx(t.g.R)], { tags: [n1, n2] });
  b.add(S.lines(), {
    label: `${n1}と${n2}を組にする`,
    goal: 'どの2本から、交点を求めるかを決める',
    desc: `${n1}と${n2}には、$a$ がない。だから、この2本の交点は、もう計算できる`,
    fig: C.scene([...base(), ...C.dot('X', { v: '"？"', hot: true })], `${n1}と${n2}の交点`),
    why: w,
    fresh: true,
    quiz: choose(ok, `${n1}と${n2}の交点を求める`, [
      [`${n1}と${n3}の交点を求める`, `${n3}には $a$ があるので、まだ点が決まらないよ`],
      [`${n3}の $x$ に $0$ を入れる`, `それは、${n3}が $y$ 軸と交わる点。${n1}や${n2}が通るとはかぎらないよ`],
      [`${n1}と${n2}の傾きをたす`, '傾きをたしても、交わる点は分からないよ'],
    ]),
  });
  S.solve(b, { fold: `${n1}と${n2}の交点を求める`, goal: `${n1}と${n2}を、連立方程式として解く`, fig: crossFig(C, base) });
}

/* ---- 3直線が1点で交わる（three） ---- */

interface Three extends Trio {
  k: 'three';
  a: Rat;
  l3: Ln;
}
export const threeMod: Mod<Three> = {
  kind: {
    k: 'three',
    name: '1点で交わる',
    group: '直線の応用',
    sub: '3直線が1点で交わるときの a',
    form: '3直線\n{0}、\n{1}、\n{2}\nが1点で交わるときの a の値',
    f: threeF(),
    ex: [vals('three', ['y=x+1', 'y=-2x+7', 'y=ax-1']), vals('three', ['x+y=5', '2x-y=1', 'ax+y=7']), vals('three', ['y=2x-3', 'x+y=3', 'y=-2x+a'])],
    note: '1つの式の、分からない数の所を $a$ にする',
  },
  read(v) {
    const t = rTrio(v),
      [k, c] = atPt(t.h.f, t.X),
      n = TAGS[t.at[2]];
    if (!k.n) throw new UserError(`${n}に交点${tPt(t.X)} を入れると、a が消えてしまいます。${c.n ? 'a がどんな数でも、1点では交わりません' : 'a がどんな数でも、1点で交わります'}。式を見直してください`);
    const a = qneg(qdiv(c, k)),
      l3 = lineAt(t.h.f, a);
    if (!l3 || a.d > 60 || l3.a.d > 60 || l3.b.d > 60) throw new UserError('答えが、こみいった数になります。式を見直してください');
    if (!cross(t.e.ln, l3) || !cross(t.g.ln, l3)) throw new UserError(`a を求めると、${n}がほかの直線と重なってしまいます。3本のちがう直線にならないので、式を見直してください`);
    return { k: 'three', ...t, a, l3 };
  },
  text: () => '3直線が1点で交わるときの a の値',
  ask: (t) => ({ text: '次の3つの直線が、1点で交わるとき、$a$ の値を求めよう。', lines: trioLines(t) }),
  start: () => 'a の値を求める',
  solve(t) {
    const { X, a, l3 } = t,
      [n1, n2, n3] = names3(t),
      l = t.e.ln,
      m = t.g.ln;
    const C = cvs2(l, m, { lines: { k: l3 } });
    const off = wrong(t, [a], C),
      third = (): El[] => (off ? C.line('k', { ln: off, dash: true, pen: 'a', name: n3 }) : []);
    const b = steps();
    b.start(trioLines(t), { label: '3つの直線の式', goal: 'a の値を求める', desc: `$a$ があるのは、${n3}だけ。$a$ の値によって、${n3}の直線は動く`, fig: C.scene([...two(C, t), ...third()], `動かない2本の直線と、a で動く${n3}の直線`) });
    meetTwo(b, t, C, whyThree(l, m, l3, [n1, n2, n3]), '3本が1点で交わる。はじめに、何をする？', () => two(C, t));
    solveA(b, t.h.L, t.h.R, X, {
      label: `${n3}に交点を代入する`,
      what: `${n3}も、交点 $${pMxy(X)}$ `,
      fig0: C.scene([...two(C, t, 0.55), ...third(), ...C.guide('X'), ...C.dot('X', { hot: true })], `交点${alt(pMxy(X))}。${n3}も、ここを通ってほしい`),
      fig1: C.scene([...two(C, t), ...C.line('k', { pen: 'a', name: n3 }), ...C.dot('X', { hot: true })], '3本の直線が、1つの点で交わった'),
      why: why(`なぜ、${n3}にも代入していいの？`, `3本が1点で交わるので、${n1}と${n2}の交点 $${pMxy(X)}$ は、**${n3}の上にもある**。直線の上の点は、その式に合う。`, [
        { play: [C.scene([...two(C, t), ...third(), ...C.dot('X')], `${n3}が交点を通っていない`), C.scene([...two(C, t), ...C.line('k', { pen: 'a', name: n3 }), ...C.dot('X', { hot: true })], `${n3}が交点を通る`)], note: `${n3}を動かして、点 $${pMxy(X)}$ を通るようにする`, ms: 1300 },
      ]),
    });
    return b.done({ answer: `$a=${nMx(a)}$`, check: `$a=${nMx(a)}$ のとき、${n3}は $${lnMx(l3)}$。${l3.h ? `点 $${pMxy(X)}$ の $x$ 座標と同じ` : `$x=${nMx(X[0])}$ のとき $y=${nMx(X[1])}$ になる`}ので、3本とも点 $${pMxy(X)}$ を通る！`, doneGoal: '3本が1点で交わった！' });
  },
};

/* ---- 3点が一直線上（col） ---- */

interface Col {
  k: 'col';
  /** 分かっている2点と、a のある点。名前は、問題に書いた順の A・B・C */
  p: Pt;
  q: Pt;
  X: Poly;
  Y: Poly;
  nm: readonly [string, string, string];
  a: Rat;
  r: Pt;
  s: string[];
}
const lin1 = (f: Poly): [Rat, Rat] => f.reduce<[Rat, Rat]>(([k, c], t) => (t.m.a ? [qadd(k, t.c), c] : [k, qadd(c, t.c)]), [Q0, Q0]);
/** a の一次式の記法 */
const aMx = (f: Poly): string => {
  const [k, c] = lin1(f);
  return k.n ? coefMx(k, 'a') + (c.n ? sMx(c) : '') : nMx(c);
};
export const colMod: Mod<Col> = {
  kind: {
    k: 'col',
    name: '一直線上の3点',
    group: '直線の応用',
    sub: '3点がならぶときの a',
    form: '3点 A（{0}，{1}）、\nB（{2}，{3}）、\nC（{4}，{5}）が\n一直線上にあるときの a の値',
    f: ['A の x 座標', 'A の y 座標', 'B の x 座標', 'B の y 座標', 'C の x 座標', 'C の y 座標'].map((name) => ({ name, keys: ['a', 'frac'], ops: '+-.', size: 's' as const })),
    ex: [vals('col', [1, 3, 3, 7, 5, 'a']), vals('col', ['-2', 5, 2, '-3', 'a', '-7']), vals('col', [0, 2, 'a', 4, 6, 6])],
    note: '分からない座標を $a$ にする。$a+1$ のような式でもよい',
  },
  read(v) {
    const names = colMod.kind.f.map((d) => d.name),
      fs = v.f.map((f, i) => toPoly(rExpr(f, names[i], { vars: 'a' })));
    for (const [i, f] of fs.entries()) {
      if (f.some((t) => (t.m.a ?? 0) > 1)) throw new UserError(`${names[i]}に a の2乗などがあります。a や a＋1 のような形にしてください`);
      for (const t of f) if (Math.abs(qnum(t.c)) > 100 || t.c.d > 12) throw new UserError(`${names[i]}の数が大きすぎます。もう少し小さい数にしてください`);
    }
    const w = [0, 1, 2].filter((i) => [fs[2 * i], fs[2 * i + 1]].some((f) => f.some((t) => t.m.a)));
    if (!w.length) throw new UserError('a のある座標がありません。分からない座標を a にしてください');
    if (w.length > 1) throw new UserError('a のある点が2つ以上あります。a は、1つの点の座標だけに入れてください');
    const [i, j] = [0, 1, 2].filter((x) => x !== w[0]),
      P = (n: number): Pt => [lin1(fs[2 * n])[1], lin1(fs[2 * n + 1])[1]],
      p = P(i),
      q = P(j),
      N = 'ABC';
    if (same(p, q)) throw new UserError(`点${N[i]} と点${N[j]} が同じ場所です。ちがう2点にしてください`);
    const l = through(p, q),
      X = fs[2 * w[0]],
      Y = fs[2 * w[0] + 1],
      [xk, xc] = lin1(X),
      [yk, yc] = lin1(Y);
    /* Y − (mX＋n) ＝ 0、たての直線なら X − h ＝ 0 */
    const k = l.h ? xk : qsub(yk, qmul(l.a, xk)),
      c = l.h ? qsub(xc, l.h) : qsub(yc, yAt(l, xc));
    if (!k.n) throw new UserError(c.n ? `a がどんな数でも、点${N[w[0]]} は直線 ${N[i]}${N[j]} の上に来ません。座標を見直してください` : `a がどんな数でも、点${N[w[0]]} は直線 ${N[i]}${N[j]} の上にあります。座標を見直してください`);
    const a = qneg(qdiv(c, k)),
      r: Pt = [qadd(qmul(xk, a), xc), qadd(qmul(yk, a), yc)];
    if (same(r, p) || same(r, q)) throw new UserError(`a を求めると、点${N[w[0]]} がほかの点と重なってしまいます。座標を見直してください`);
    if (a.d > 60 || (!l.h && l.b.d > 60) || Math.abs(qnum(r[0])) > 300 || Math.abs(qnum(r[1])) > 300) throw new UserError('答えが、こみいった数になります。座標を見直してください');
    return { k: 'col', p, q, X, Y, nm: [N[i], N[j], N[w[0]]], a, r, s: fs.map(aMx) };
  },
  text: (t) => `A(${t.s[0]}, ${t.s[1]})、B(${t.s[2]}, ${t.s[3]})、C(${t.s[4]}, ${t.s[5]}) が一直線上`.replace(/-/g, '−').replace(/\[([^\]/]+)\/([^\]]+)\]/g, '$1/$2'),
  ask: (t) => ({ text: `3点 $A${pair(t.s[0], t.s[1])}$、$B${pair(t.s[2], t.s[3])}$、$C${pair(t.s[4], t.s[5])}$ が一直線上にあるとき、$a$ の値を求めよう。` }),
  start: () => 'a の値を求める',
  solve(t) {
    const { p, q, X, Y, a, r } = t,
      [n1, n2, n3] = t.nm,
      l = through(p, q),
      flat = !!l.h || !l.a.n,
      inOrder = qnum(p[0]) < qnum(q[0]) || (!!l.h && qnum(p[1]) < qnum(q[1])),
      [L, R] = inOrder ? [p, q] : [q, p],
      [nL, nR] = inOrder ? [n1, n2] : [n2, n1];
    const xk = lin1(X)[0],
      yk = lin1(Y)[0],
      lab = `${n3}${pair(aMx(X), aMx(Y))}`;
    /* a のある点は、a といっしょに動く。はじめは、直線からはずれた所に「？」で置く */
    const draft = (nudge: number): { C: Cvs; loose: El[]; ok: boolean } => {
      const k0 = qdiv(Q(nudge), xk.n && (!yk.n || l.h) ? xk : yk.n ? yk : Q1),
        off: Pt = [qadd(r[0], qmul(xk, k0)), qadd(r[1], qmul(yk, k0))];
      const C = new Cvs({
        pts: { L: { p: L, name: nL }, R: { p: R, name: nR }, C: { p: r, v: lab, pen: 'a' }, D: { p: r, name: n3, pen: 'a' } },
        lines: { f: l },
        ...(flat ? {} : { stairs: { s: { from: L, to: R } } }),
        see: [xy(off)],
      });
      /* 点の名前は、ほかの名札や階段にかさならない所をさがして置く */
      const dot = dotp('C', xy(off), { pen: 'a', r: 5, hot: true });
      const at = ([dx, dy]: readonly [number, number]): El[] => [dot, txt('C-t', xy(off), n3, { pen: 'a', size: 15, bold: true, box: true, dx, dy })];
      const near = [...C.dot('L'), ...C.dot('R'), ...(flat ? [] : C.stair('s')), ...C.guide('L'), ...C.guide('R')];
      const ways = [[13, -10], [-13, -10], [13, 12], [-13, 12], [0, -17], [0, 17], [22, 0], [-22, 0]] as const;
      const good = ways.find((w) => !sceneProblems(C.scene([...near, ...at(w)], '')).some((s) => s.includes('C-t')));
      /* 点そのものが、ほかの点の名札「A(2, −7)」の下にかくれていないか */
      const [c] = boxesOf(C.g, dot),
        under = near.filter((e) => e.k === 'txt').some((e) => boxesOf(C.g, e).some((q) => q[0] < c[2] && q[2] > c[0] && q[1] < c[3] && q[3] > c[1]));
      return { C, loose: at(good ?? ways[0]), ok: !!good && !under };
    };
    /* ほかの点のすぐそばに来て、名前がかさなるときは、反対がわや、もっと遠くに置いてみる */
    const n0 = xk.n && !yk.n ? (qnum(r[0]) > 0 ? -2 : 2) : l.h ? 2 : l.a.n > 0 ? -3 : 3;
    let plan = draft(n0);
    for (const n of [-n0, 2 * n0, -2 * n0]) {
      if (plan.ok) break;
      const next = draft(n);
      if (next.ok) plan = next;
    }
    const { C, loose } = plan;
    /* 動ける道すじ（a だけが変わったときに通る線） */
    const track = (): El[] => {
      const { g } = C,
        d: P2 = [qnum(xk), qnum(yk)],
        [x, y] = xy(r);
      const ks = [d[0] ? [(g.x0 - x) / d[0], (g.x1 - x) / d[0]] : [-Infinity, Infinity], d[1] ? [(g.y0 - y) / d[1], (g.y1 - y) / d[1]] : [-Infinity, Infinity]].map((z) => [Math.min(...z), Math.max(...z)]);
      const t0 = Math.max(ks[0][0], ks[1][0]),
        t1 = Math.min(ks[0][1], ks[1][1]);
      return [seg('tr', [x + d[0] * t0, y + d[1] * t0], [x + d[0] * t1, y + d[1] * t1], { pen: 'b', w: 1.8, dash: true, o: 0.7, enter: 'fade' })];
    };
    const dots = (): El[] => [...C.dot('L'), ...C.dot('R')];
    const way = xk.n && yk.n ? 'a が変わると、ななめに動く' : xk.n ? 'a が変わると、左右に動く' : 'a が変わると、上下に動く';
    const b = steps();
    b.start([ctr(`A${pair(t.s[0], t.s[1])}`), ctr(`B${pair(t.s[2], t.s[3])}`), ctr(`C${pair(t.s[4], t.s[5])}`)], {
      label: '3つの点',
      goal: 'a の値を求める',
      desc: `点${n3}は、$a$ で場所が決まる。だいだいの点線の上を、${way.replace('a が変わると、', '')}`,
      fig: C.scene([...track(), ...dots(), ...loose], `動かない2点${n1}、${n2}と、a で動く点${n3}`),
    });
    quickLn(b, l, C, { who: `直線${n1}${n2}`, A: 'L', B: 'R', f: 'f', st: 's', base: () => [...track(), ...loose], goal: `座標の分かっている2点で、直線を決める` });
    /* C の座標を代入 */
    const rhs = l.h ? nMx(l.h) : aMx(l.a.n ? addNum(pscale(X, l.a), l.b) : numPoly(l.b)),
      lhs = l.h ? aMx(X) : aMx(Y);
    const subX = xk.n ? (aMx(X) === 'a' ? 'a' : `(${aMx(X)})`) : pMx(lin1(X)[1]);
    const inner = !l.a.n ? nMx(l.b) : `${qeq(l.a, Q1) ? (xk.n ? aMx(X) : nMx(lin1(X)[1])) : qeq(l.a, Q(-1)) ? `-${subX}` : `${nMx(l.a)}×${subX}`}${l.b.n ? sMx(l.b) : ''}`;
    const s1 = l.h ? `${aMx(X)}=${nMx(l.h)}` : `${aMx(Y)}=${inner}`;
    /* x と y を逆にしても a が同じになるとき（傾きが −1 など）は、まちがいとは言えないので出さない */
    const [Xk, Xc] = lin1(X),
      [Yk, Yc] = lin1(Y),
      swapK = qsub(Xk, qmul(l.a, Yk)),
      swapC = qsub(Xc, qadd(qmul(l.a, Yc), l.b)),
      twin = !qadd(qmul(swapK, a), swapC).n;
    const wrongs = l.h || !l.a.n || twin ? [] : [[`$${aMx(X)}=${qeq(l.a, Q1) ? '' : qeq(l.a, Q(-1)) ? '-' : `${nMx(l.a)}×`}${yk.n ? (aMx(Y) === 'a' ? 'a' : `(${aMx(Y)})`) : qeq(l.a, Q1) ? nMx(lin1(Y)[1]) : pMx(lin1(Y)[1])}${l.b.n ? sMx(l.b) : ''}$`, '$x$ 座標と $y$ 座標が、逆になっていないかな'] as [string, string]];
    const end = C.scene([...track(), ...C.line('f'), ...C.dot('L', { t: false }), ...C.dot('R', { t: false }), ...C.dot('C', { hot: true, v: C.o.pts!.C.v })], `点${n3}が、直線${n1}${n2}の上に来た`);
    const known = !l.h && lhs === 'a' && !/a/.test(rhs);
    const mk = (): LinEq => new LinEq(lhs, rhs, { v: 'a' });
    const E = mk();
    b.group({
      label: `点${n3}の座標を代入する`,
      goal: `点${n3}も、直線${n1}${n2}の上にあることを使う`,
      desc: `$${lnMx(l)}$ に、点${n3}の座標を入れる${known ? `。$a=${nMx(a)}$` : ''}`,
      quiz: choose(`点${n3}が直線の上にあることを表す式は？`, `$${s1}$`, [
        ...wrongs,
        !l.h && l.b.n !== 0 && l.a.n !== 0 && [`$${s1.slice(0, s1.length - sMx(l.b).length)}$`, `直線の式は $${lnMx(l)}$。うしろの数も書こう`],
        !!l.h && [`$${aMx(X)}=${nMx(qadd(l.h, Q1))}$`, `直線${n1}${n2}の上では、$x$ はいつも同じ数だよ`],
        !l.h && !l.a.n && [`$${aMx(Y)}=${nMx(qadd(l.b, Q1))}$`, `直線${n1}${n2}の上では、$y$ はいつも同じ数だよ`],
        a.n !== 0 && ['$a=0$', `点${n3}の $x$ 座標と $y$ 座標を、直線の式に入れてみよう`],
      ]),
    });
    b.step(ctr(s1), { label: '代入する', desc: `点 $${lab}$ の座標を、$${lnMx(l)}$ に入れる`, why: whyLine3(p, q, r, [n1, n2, n3]), fresh: true, ...(known && s1 === `a=${rhs}` ? { fig: end } : {}) });
    if (known) {
      if (s1 !== `a=${rhs}`) b.step(ctr(`a=${rhs}`), { label: '計算する', desc: `$a$ の値が決まった`, fig: end });
    } else {
      if (s1 !== `${lhs}=${rhs}`) b.step(E.line(), { label: '計算する', desc: `$a$ の方程式になる` });
      solveFig(b, E, mk, { label: 'a の値を求める', goal: '方程式を解いて、a の値を求める', fig: end });
    }
    b.add(ctr(`${n3}${pMxy(r)}`), {
      label: '図でたしかめる',
      goal: '求めた a で、3点がならぶかを見る',
      desc: `$a=${nMx(a)}$ のとき、点${n3}は $${pMxy(r)}$。3点が一直線にならんだ`,
      fig: C.scene([...C.line('f'), ...dots(), ...C.dot('D', { hot: true })], `3点が一直線上にある図`),
      fresh: true,
    });
    const sl = (u: Pt, v: Pt): string => `$[${nMx(qsub(v[1], u[1]))}/${nMx(qsub(v[0], u[0]))}]$`;
    const zeroX = qeq(p[0], q[0]) || qeq(q[0], r[0]);
    return b.done({
      answer: `$a=${nMx(a)}$`,
      check: zeroX ? `3点とも、$x$ 座標が $${nMx(p[0])}$。たてに一直線にならんでいる！` : `傾きでも確かめる。${n1}から${n2}は ${sl(p, q)}、${n2}から${n3}は ${sl(q, r)}。どちらも $${nMx(l.a)}$ で、等しい！`,
      doneGoal: 'a の値が分かった！',
    });
  },
};
const numPoly = (c: Rat): Poly => pc(c);
const addNum = (f: Poly, c: Rat): Poly => padd(f, pc(c));

/* ---- 三角形ができない（notri） ---- */

interface Notri extends Trio {
  k: 'notri';
  /** ③の傾き ＝ k a ＋ c */
  sl: readonly [Rat, Rat];
  par: (Rat | null)[];
  /** 1点で交わるときの a（どんな a でも通らないなら null） */
  one: Rat | null;
  all: Rat[];
}
export const notriMod: Mod<Notri> = {
  kind: {
    k: 'notri',
    name: '三角形ができない',
    group: '直線の応用',
    sub: '3直線で三角形ができない a',
    form: '3直線\n{0}、\n{1}、\n{2}\nで三角形ができないときの a の値',
    f: threeF(),
    ex: [vals('notri', ['y=x+2', 'y=-x+6', 'y=ax+1']), vals('notri', ['y=2x-1', 'x+y=5', 'y=ax-3']), vals('notri', ['x-y=-1', '2x+y=4', 'ax-y=2'])],
    note: '$a$ は、$x$ の前の数にする（$y=ax+1$ など）',
  },
  read(v) {
    const t = rTrio(v),
      n = TAGS[t.at[2]],
      f = t.h.f;
    if (f.some((x) => x.m.a && !x.m.x) || !f.some((x) => x.m.a && x.m.x)) throw new UserError(`${n}の a は、x の前の数にしてください（y＝ax＋1 など）`);
    const B = f.find((x) => x.m.y)?.c;
    if (!B) throw new UserError(`${n}に y の項がありません。y＝ax＋1 のような式を入れてください`);
    const sum = (g: (x: Poly[number]) => boolean): Rat => f.filter(g).reduce((s, x) => qadd(s, x.c), Q0);
    const sl = [qneg(qdiv(sum((x) => !!x.m.a), B)), qneg(qdiv(sum((x) => !!x.m.x && !x.m.a), B))] as const;
    const par = [t.e, t.g].map((e) => (e.ln.h ? null : qdiv(qsub(e.ln.a, sl[1]), sl[0])));
    const [k, c] = atPt(f, t.X);
    if (!k.n && !c.n) throw new UserError(`${n}は、a がどんな数でも、ほかの2本の交点を通ります。いつも三角形ができないので、式を見直してください`);
    const one = k.n ? qneg(qdiv(c, k)) : null;
    const all: Rat[] = [];
    for (const a of [...par, one]) if (a && !all.some((z) => qeq(z, a))) all.push(a);
    all.sort((u, w) => qnum(u) - qnum(w));
    if (!all.length || all.some((a) => a.d > 30)) throw new UserError('答えが、こみいった数になります。式を見直してください');
    return { k: 'notri', ...t, sl, par, one, all };
  },
  text: () => '3直線で三角形ができないときの a の値',
  ask: (t) => ({ text: '次の3つの直線で、三角形ができないとき、$a$ の値をすべて求めよう。', lines: trioLines(t) }),
  start: () => 'a の値を、すべて求める',
  solve(t) {
    const { X, all, par, sl } = t,
      [n1, n2, n3] = names3(t),
      fix = [t.e, t.g] as const;
    const l = t.e.ln,
      m = t.g.ln;
    /* 傾きをそろえると、平行ではなく、ぴったり重なってしまうとき。そのときは「1点で交わる」場合は起きない */
    const dup = [0, 1].map((i) => {
      const k = par[i] && lineAt(t.h.f, par[i]!);
      return !!k && !k.h && qeq(k.a, fix[i].ln.a) && qeq(k.b, fix[i].ln.b);
    });
    const one = dup.some(Boolean) ? null : t.one;
    const y0 = lineAt(t.h.f, all[0])!.b;
    const C = cvs2(l, m, { see: [xy(pt(0, y0)), ...seeOf(l, X)] });
    const third = (a: Rat, o: { dash?: boolean } = {}): El[] => C.line('k', { ln: lineAt(t.h.f, a)!, pen: 'a', name: n3, ...o });
    /* 三角形ができている例 */
    const good = [0, 1, -1, 2, -2, 3, -3, 4, -4, 5].map((k) => Q(k, 1)).concat([Q(1, 2), Q(-1, 2)]);
    const tri = (a: Rat): P2[] | null => {
      const k = lineAt(t.h.f, a);
      const u = k && cross(l, k),
        w = k && cross(m, k);
      return u && w && C.has(u) && C.has(w) ? [xy(X), xy(u), xy(w)] : null;
    };
    const area = (p: readonly P2[]): number => Math.abs((p[1][0] - p[0][0]) * (p[2][1] - p[0][1]) - (p[2][0] - p[0][0]) * (p[1][1] - p[0][1]));
    const ok = good.filter((a) => all.every((z) => !qeq(z, a)) && tri(a)).sort((u, w) => area(tri(w)!) - area(tri(u)!))[0] as Rat | undefined;
    const sample = ok ? C.scene([C.g.region('tri', tri(ok)!, { pen: 'a', fill: 0.16 }), ...two(C, t), ...third(ok)], '3本の直線で、三角形ができている図') : C.scene([...two(C, t), ...third(qadd(all[all.length - 1], Q1))], '3本の直線の図');
    const parFig = (i: 0 | 1): ReturnType<Cvs['scene']> => C.scene([...two(C, t), ...(dup[i] ? C.line('k', { ln: lineAt(t.h.f, par[i]!)!, pen: 'a', w: 6, o: 0.45 }) : third(par[i]!))], `${n3}が${names3(t)[i]}と${dup[i] ? '重なった' : '平行な'}図`);
    const oneFig = (): ReturnType<Cvs['scene']> => C.scene([...two(C, t), ...third(one!), ...C.dot('X', { hot: true })], '3本が1点で交わっている図');
    const b = steps();
    b.start(trioLines(t), { label: '3つの直線の式', goal: 'a の値を、すべて求める', desc: `${n3}は、$a$ の値で傾きが変わる。ふつうは三角形ができるけれど、できないときがある`, fig: sample });
    const cases = [par[0] ? `${n3}が、${n1}と${dup[0] ? '重なる' : '平行'}` : null, par[1] ? `${n3}が、${n2}と${dup[1] ? '重なる' : '平行'}` : null, one ? '3本が、1点で交わる' : null].filter((x): x is string => !!x);
    b.add(cases.map((c, i) => say(`（${i + 1}）${c}`)), {
      label: 'できない場合を分ける',
      goal: '三角形ができないのは、どんなときかを考える',
      desc: dup.some(Boolean) ? `${n3}は、いつも $(0," "${nMx(y0)})$ を通る。この点は${dup[0] ? n1 : n2}の上にあるので、傾きがそろうと、2本は重なる` : '2本が平行だと、かこめない。3本が1点に集まると、つぶれてしまう',
      why: why(
        '三角形ができないのは、どんなとき？',
        '三角形には、**ちがう3つの頂点**がいる。平行な2本があると頂点が足りない。1点で交わると、頂点が1つに重なってしまう。',
        [{ play: [sample, ...(par[0] ? [parFig(0)] : []), ...(par[1] ? [parFig(1)] : []), ...(one ? [oneFig()] : [])], note: `${n3}をまわしていくと、三角形がなくなるときがある`, ms: 1300 }],
        '「1点で交わる」だけを考えて、平行の場合をわすれるまちがいが、とても多い。',
      ),
      fresh: true,
      quiz: choose('3本の直線で三角形ができないのは、どんなとき？', 'どれか2本が平行か、3本が1点で交わるとき', [
        ['3本が1点で交わるときだけ', 'ほかにもあるよ。2本が平行だと、どうなるかな'],
        ['どれか2本が平行なときだけ', 'ほかにもあるよ。3本が1点に集まったら、どうなるかな'],
        ['3本の傾きが、ぜんぶちがうとき', '傾きがぜんぶちがえば、ふつうは三角形ができるよ'],
      ]),
    });
    const slMx = coefMx(sl[0], 'a') + (sl[1].n ? sMx(sl[1]) : '');
    [0, 1].forEach((i) => {
      const a = par[i];
      if (!a) return;
      const e = fix[i],
        nm = names3(t)[i];
      const plainA = slMx === 'a';
      b.group({
        label: `${nm}と${dup[i] ? '重なる' : '平行な'}とき`,
        goal: `${n3}の傾きが、${nm}の傾きと等しくなる a を求める`,
        desc: `${dup[i] ? '重なる' : '平行'} → 傾きが等しい。${nm}の傾きは $${nMx(e.ln.a)}$${plainA ? '' : `、${n3}の傾きは $${slMx}$`}。だから $a=${nMx(a)}$`,
        quiz: choose(`${n3}が${nm}と${dup[i] ? '重なる' : '平行になる'} $a$ は？`, `$a=${nMx(a)}$`, [
          e.ln.b.n !== 0 && [`$a=${nMx(e.ln.b)}$`, 'それは切片。$a$ は、傾きのほうだよ'],
          [`$a=${nMx(qneg(a))}$`, e.form === 'y' ? '傾きの符号を、たしかめよう' : `${nm}を $y=ax+b$ の形になおして、傾きを見よう`],
          [`$a=${nMx(yAt({ a: Q1, b: Q1 }, a))}$`, `${nm}を $y=ax+b$ の形にすると、傾きはいくつかな`],
        ]),
      });
      const rows: Line[] = [ctr(`${nm}"の傾き"=#c{${nMx(e.ln.a)}}`), ctr(`${n3}"の傾き"=#c{${slMx}}`)];
      b.step(rows, { label: '傾きをくらべる', desc: `${e.form === 'y' ? '' : `${nm}は $${lnMx(e.ln)}$ となおせる。`}${dup[i] ? `傾きが等しいと、${n3}は${nm}と重なる。直線が2本だけになるので、三角形はできない` : '平行なら、この2つが等しい'}`, fig: parFig(i as 0 | 1), why: whyPar(e.ln, pt(0, y0).every((z, j) => qeq(z, pt(0, e.ln.b)[j])) ? pt(0, qadd(y0, Q(3))) : pt(0, y0)), fresh: true });
      b.step(eq('a', nMx(a)), { label: 'a を求める', desc: plainA ? '傾きが、そのまま $a$ の値になる' : `$${slMx}=${nMx(e.ln.a)}$ を解いて、$a=${nMx(a)}$`, fresh: true });
    });
    if (one) {
      meetTwo(b, t, C, whyCross(l, m, [n1, n2]), '1点で交わるときの a を求めたい。はじめに？', () => two(C, t));
      solveA(b, t.h.L, t.h.R, X, {
        label: `${n3}に交点を代入する`,
        what: `${n3}も、交点 $${pMxy(X)}$ `,
        fig0: C.scene([...two(C, t, 0.55), ...C.guide('X'), ...C.dot('X', { hot: true })], `交点${alt(pMxy(X))}`),
        fig1: oneFig(),
        why: whyThree(l, m, lineAt(t.h.f, one)!, [n1, n2, n3]),
      });
    }
    b.add(ctr(`a=${all.map((a) => nMx(a)).join('"、"')}`), {
      label: '答えをまとめる',
      goal: '求めた a の値を、ぜんぶならべる',
      desc: `${cases.length}つの場合の $a$ を、ぜんぶ答える${all.length < cases.length ? '。同じ値になったものは、1回だけ書く' : ''}`,
      fresh: true,
      fig: one ? oneFig() : parFig(par[0] ? 0 : 1),
      quiz: choose('答えは、どれ？', `$a=${all.map((a) => nMx(a)).join('"、"')}$`, [
        !!one && all.length > 1 && [`$a=${nMx(one)}$`, '平行になって、三角形ができないときもあるよ'],
        all.length > 2 && [`$a=${all.filter((a) => !one || !qeq(a, one)).map((a) => nMx(a)).join('"、"')}$`, '3本が1点で交わるときも、三角形はできないよ'],
        !one && all.length > 1 && [`$a=${nMx(all[all.length - 1])}$`, `もう1本の直線との場合も、考えたかな`],
        /* −1 と 1 のように、符号を変えても同じ組になるときは出さない */
        !all.every((a) => all.some((z) => qeq(z, qneg(a)))) && [`$a=${[...all].reverse().map((a) => nMx(qneg(a))).join('"、"')}$`, '符号を、たしかめよう'],
      ]),
    });

    return b.done({
      answer: `$a=${all.map((a) => nMx(a)).join('"、"')}$`,
      check: `${par.some(Boolean) ? `$a=${par.filter((x): x is Rat => !!x).map((x) => nMx(x)).join('"、"')}$ のときは平行${dup.some(Boolean) ? 'か、重なる' : ''}` : ''}${par.some(Boolean) && one ? '、' : ''}${one ? `$a=${nMx(one)}$ のときは、${n3}が点 $${pMxy(X)}$ を通る` : ''}。ほかの $a$ なら、3つの頂点ができる。`,
      doneGoal: 'a の値が、ぜんぶ見つかった！',
    });
  },
};

