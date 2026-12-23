/* 2直線の交点。
 *   cross … 2つの式から交点を求める（計算で・グラフで）
 *   figx  … 図の2直線の交点（それぞれが通る2点から、式を求めて計算する） */
import { Q, Q0, Q1, qadd, qeq, qneg } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import type { El, P2 } from '../../figure/scene.ts';
import { plainMx } from '../../kit/algebra.ts';
import { choose, steps, why, type Builder } from '../../kit/build.ts';
import { ctr, say } from '../../kit/line.ts';
import { EQ_PEN, Simul, type SimulFig } from '../../kit/simul.ts';
import type { KitSolution } from '../../kit/theme.ts';
import { rInt, rOpt, vals } from '../../kit/vals.ts';
import { nMx, qnum } from '../../math/num.ts';
import { Cvs, EQ, abPen, alt, cross, eqMx, lnMx, pMxy, pPen, pt, rEqn, same, tPt, through, updn, xy, type CvsOpt, type Eqn, type Ln, type Mod, type Pt } from './base.ts';
import { firstPt, nextPt, quickLn, toY } from './hands.ts';
import { fits, straight, straightPts } from './eqg.ts';
import { okLn, tryPt } from './one.ts';
import { seeOf, whyCross } from './whys.ts';

const [P1, P2pen] = EQ_PEN;
type Pen2 = 'd' | 'e';
export const PEN1 = P1 as Pen2,
  PEN2 = P2pen as Pen2;
/** 2直線の図。交点は X */
export function cvs2(l: Ln, m: Ln, more: CvsOpt = {}): Cvs {
  const X = cross(l, m);
  return new Cvs({ ...more, pts: { ...(X ? { X: { p: X, pen: 'k' as const, by: 'l' } } : {}), ...(more.pts ?? {}) }, lines: { l, m, ...(more.lines ?? {}) }, see: [...seeOf(l, X), ...seeOf(m, X), ...(more.see ?? [])], ...(X ? { guides: ['X'] } : {}) });
}
export const both = (C: Cvs, o: { o?: number; names?: readonly [string, string] } = {}): El[] => {
  const st = o.o === undefined ? {} : { o: o.o };
  const [n1, n2] = o.names ?? ['①', '②'];
  return [...C.line('l', { pen: PEN1, name: n1, ...st }), ...C.line('m', { pen: PEN2, name: n2, ...st })];
};
/** 連立方程式を解いている間の図：x が分かったら たての線、y も分かったら点 */
export const crossFig =
  (C: Cvs, base: () => El[]): SimulFig =>
  (v) => {
    const X = C.o.pts!.X.p;
    if (v.at === 'done') return { fig: C.scene([...base(), ...C.guide('X'), ...C.dot('X', { hot: true })], `2つの直線は、点 ${alt(pMxy(X))} で交わる`) };
    if (v.known.x && !v.known.y) return { fig: C.scene([...base(), ...C.g.vert('kx', qnum(X[0]), { pen: 'b', dash: true, w: 1.8 }), ...C.dot('X', { v: '"？"' })], `交点の x 座標は ${alt(nMx(X[0]))}`) };
    if (v.known.y && !v.known.x) return { fig: C.scene([...base(), ...C.g.horiz('ky', qnum(X[1]), { pen: 'c', dash: true, w: 1.8 }), ...C.dot('X', { v: '"？"' })], `交点の y 座標は ${alt(nMx(X[1]))}`) };
    return null;
  };
/** 「交点＝連立方程式の解」の手から、答えの座標まで */
export function solveCross(b: Builder, S: Simul, C: Cvs, l: Ln, m: Ln, names: readonly [string, string] = ['①', '②'], base: () => El[] = () => both(C, { names })): void {
  const X = cross(l, m)!;
  b.add(S.lines(), {
    label: '連立方程式とみる',
    goal: '交点の座標を、計算で求める方法を考える',
    desc: `交点は、${names[0]}と${names[1]}の**両方の直線の上**にある。だから、両方の式に合う $x$、$y$ の組を求める`,
    fig: C.scene([...base(), ...C.dot('X', { v: '"？"', hot: true })], '2つの直線と、その交点'),
    why: whyCross(l, m, names),
    quiz: choose('交点の座標を、正しく求めるには？', '2つの式を、連立方程式として解く', [
      ['図の目もりを、目分量で読む', '目もりの間で交わっているときは、正しく読めないよ'],
      ['2つの式の $x$ に、$0$ を入れる', 'それは、$y$ 軸と交わる点。2本が交わる点とはかぎらないよ'],
      ['2つの直線の傾きをくらべる', '平行かどうかは分かるけれど、交わる場所は分からないよ'],
    ]),
  });
  S.solve(b, { fold: '連立方程式を解く', goal: '両方の式に合う、x、y の組を求める', fig: crossFig(C, base) });
  b.add(ctr(`"交点"${pPen(X)}`), {
    label: '座標で答える',
    goal: '解の組を、点の座標にする',
    desc: `$x=#b{${nMx(X[0])}}$、$y=#c{${nMx(X[1])}}$ なので、交点は $${pMxy(X)}$`,
    fig: C.scene([...base(), ...C.dot('X', { hot: true })], `交点 ${alt(pMxy(X))}`),
    fresh: true,
    quiz: choose('交点の座標は、どれ？', `$${pMxy(X)}$`, [
      !qeq(X[0], X[1]) && [`$${pMxy([X[1], X[0]])}$`, '先に書くのが、$x$ 座標だよ'],
      X[1].n !== 0 && [`$${pMxy([X[0], qneg(X[1])])}$`, '$y$ の値の符号を、たしかめよう'],
      X[0].n !== 0 && [`$${pMxy([X[0], Q0])}$`, '$y$ の値も求めたよ。組にして書こう'],
      [`$${pMxy([qadd(X[0], Q1), X[1]])}$`, '$x$ の値を、たしかめよう'],
    ]),
  });
}

/* ---- 交点（cross） ---- */

interface Cross {
  k: 'cross';
  e: Eqn;
  g: Eqn;
  how: 'calc' | 'graph';
}
/** 交わらない・重なるとき */
function noCross(b: Builder, t: Cross, C: Cvs): KitSolution {
  const { e, g } = t,
    l = e.ln,
    m = g.ln;
  const dup = l.h ? qeq(l.h, m.h!) : qeq(l.b, m.b);
  toY2(b, e, '①');
  toY2(b, g, '②');
  const same2 = l.h ? 'どちらも、$y$ 軸に平行な直線' : `どちらも、傾きが $${nMx(l.a)}$`;
  b.add([ctr(lnMx(l), { tag: '①' }), ctr(lnMx(m), { tag: '②' })], {
    label: '2つの式をくらべる',
    goal: '2直線が、交わるかどうかを調べる',
    desc: dup ? 'まったく同じ式になった' : `${same2}で、${l.h ? '$x$ の値' : '切片'}がちがう`,
    fig: C.scene(dup ? [...C.line('l', { pen: PEN1, w: 6 }), ...C.line('m', { pen: PEN2, w: 2.2 })] : both(C), dup ? '重なった2つの直線' : '平行な2つの直線'),
    why: why(
      dup ? '答えは、いくつあるの？' : 'なぜ、交点がないの？',
      dup ? '2つの直線が重なっているので、**直線の上のすべての点**が、両方の式に合う。' : `${l.h ? '同じ向きの直線' : '傾きが同じ直線'}は**平行**。どこまでのばしても、ぶつからない。だから、両方の式に合う点もない。`,
      [
        { fig: C.scene(dup ? [...C.line('l', { pen: PEN1, w: 6 }), ...C.line('m', { pen: PEN2, w: 2.2 })] : both(C), dup ? '重なった2つの直線' : '平行な2つの直線'), note: dup ? '2本が、ぴったり重なっている' : '間の幅が、どこでも同じ' },
        { text: dup ? '連立方程式で「解が無数にある」のは、グラフが重なるとき。' : '連立方程式で「解がない」のは、グラフが平行なとき。' },
      ],
    ),
    fresh: true,
    quiz: choose('この2つの直線は、どんなふうになっている？', dup ? '重なっている' : '平行で、交わらない', [
      ['1つの点で交わる', '傾きと切片を、見くらべよう'],
      [dup ? '平行で、交わらない' : '重なっている', '傾きだけでなく、切片もくらべよう'],
    ]),
  });
  return b.done({
    answer: dup ? '2直線は重なっていて、交点は無数にある' : '2直線は平行で、交点はない',
    check: dup ? '①に合う点は、②にも合う。だから、連立方程式の解も無数にある。' : `連立方程式を解こうとしても、$x$ と $y$ が消えて、成り立たない式になる。解がない、ということ。`,
    doneGoal: '2直線のようすが分かった！',
  });
}
function toY2(b: Builder, e: Eqn, tag: string): void {
  if (!e.ln.h) toY(b, e, { tag, label: `${tag}を y について解く`, goal: `${tag}を y＝ax＋b の形にする` });
}
/** グラフをかいて、交点を読む */
function byGraph(b: Builder, t: Cross, C: Cvs): void {
  const { e, g } = t;
  const draw = (q: Eqn, id: 'l' | 'm', tag: string, base: () => El[]): void => {
    const l = q.ln,
      pen = id === 'l' ? PEN1 : PEN2;
    if (l.h || !l.a.n) {
      straight(b, q, C, [0, 1, 2].map((i) => `${id}q${i}`), base, { f: id, pen, tag });
      return;
    }
    toY2(b, q, tag);
    const p = firstPt(l);
    b.group({ label: `${tag}のグラフをかく`, goal: `${tag}の直線を、座標平面にかく`, desc: `点 $${pMxy(p)}$ から、右へ $#b{${l.a.d}}$、${updn(Q(l.a.n))}` });
    b.step(ctr(`y=${abPen(l)}`, { tag }), { label: '点を2つ打つ', desc: `${p[0].n ? `$${pMxy(p)}$` : `切片 $#d{${nMx(l.b)}}$`} から、傾き $#c{${nMx(l.a)}}$ の分だけ進む`, fig: C.scene([...base(), ...C.stair(`s${id}`), ...C.dot(`${id}0`, { t: false }), ...C.dot(`${id}1`, { t: false, hot: true })], `${tag}の直線の上の2点`), fresh: true });
    b.step(ctr(`y=${abPen(l)}`, { tag }), { label: '直線をひく', desc: `2つの点を通る直線が、${tag}のグラフ`, fig: C.scene([...base(), ...C.line(id, { pen, name: tag })], `${tag}のグラフ`), ...(id === 'l' ? { why: why('グラフをかくと、何が分かるの？', `直線の上の点は、その式に合う点。2本の直線をかけば、**両方に合う点**が、目で見て分かる。`, [{ text: `①に合う点を集めたのが①の直線。②に合う点を集めたのが②の直線。交わった所が、連立方程式の解になる。` }]) } : {}) });
  };
  draw(e, 'l', '①', () => []);
  draw(g, 'm', '②', () => C.line('l', { pen: PEN1, name: '①' }));
  const X = cross(e.ln, g.ln)!;
  const base = (): El[] => both(C);
  const whole = X[0].d === 1 && X[1].d === 1;
  if (whole) {
    b.add(ctr(`"交点"${pPen(X)}`), {
      label: '交点を読む',
      goal: '2つの直線が交わった所の座標を読む',
      desc: `方眼のかどで交わっている。座標は $${pMxy(X)}$`,
      fig: C.scene([...base(), ...C.guide('X'), ...C.dot('X', { hot: true })], `交点 ${alt(pMxy(X))}`),
      why: whyCross(e.ln, g.ln),
      fresh: true,
      quiz: choose('図を見て、交点の座標を読もう', `$${pMxy(X)}$`, [
        !qeq(X[0], X[1]) && [`$${pMxy([X[1], X[0]])}$`, '先に書くのが、$x$ 座標だよ'],
        [`$${pMxy([X[0], qadd(X[1], Q1)])}$`, 'たての目もりを、もう一度数えよう'],
        [`$${pMxy([qadd(X[0], qneg(Q1)), X[1]])}$`, 'よこの目もりを、もう一度数えよう'],
      ]),
    });
    b.add([ctr(`x=#b{${nMx(X[0])}}"、"y=#c{${nMx(X[1])}}`)], {
      label: '連立方程式の解にする',
      goal: '交点の座標を、連立方程式の解として書く',
      desc: '交点の $x$ 座標と $y$ 座標が、そのまま連立方程式の解',
      fig: C.scene([...base(), ...C.dot('X')], `交点 ${alt(pMxy(X))}`),
      fresh: true,
    });
    return;
  }
  b.add(say('交点が、**目もりの間**にある'), {
    label: '交点の場所を見る',
    goal: '交点の座標が、正しく読めるかを見る',
    desc: 'かどで交わっていないので、目分量では正しく読めない。計算で求めよう',
    fig: C.scene([...base(), ...C.dot('X', { v: '"？"', hot: true })], '交点は、方眼の目もりの間にある'),
    why: why('目分量で答えては、いけないの？', '図の線には太さがあって、少しずれるだけで、読む数が変わる。**計算なら、分数でもぴったり**求められる。', [{ lines: ctr(`(${nMx(X[0])}," "${nMx(X[1])})`), note: '計算で求めた交点。目もりを見ただけでは、読み取れない' }]),
    fresh: true,
    quiz: choose('この交点の座標は、どうやって求める？', '①と②を、連立方程式として解く', [
      ['いちばん近い目もりの数にする', '近くても、その点は直線の上にないよ'],
      ['だいたいの小数で答える', '計算なら、正しい値が求められるよ'],
    ]),
  });
  const S = new Simul([plainMx(e.L), plainMx(e.R)], [plainMx(g.L), plainMx(g.R)]);
  b.add(S.lines(), { label: '連立方程式とみる', goal: '両方の式に合う組を、計算で求める', desc: '①と②の両方に合う $x$、$y$ の組が、交点の座標', why: whyCross(e.ln, g.ln), fresh: true });
  S.solve(b, { fold: '連立方程式を解く', goal: '両方の式に合う、x、y の組を求める', fig: crossFig(C, base) });
}
export const crossMod: Mod<Cross> = {
  kind: {
    k: 'cross',
    name: '2直線の交点',
    group: '方程式のグラフと交点',
    sub: '連立方程式の解とグラフ',
    form: '2直線 {0} と\n{1} の\n交点を、\n{a}求める',
    f: [
      { name: '1つめの式', ...EQ },
      { name: '2つめの式', ...EQ },
    ],
    o: [
      {
        name: '求め方',
        items: [
          { v: 'calc', t: '計算で' },
          { v: 'graph', t: 'グラフをかいて' },
        ],
      },
    ],
    ex: [vals('cross', ['y=2x+1', 'y=-x+7'], ['calc']), vals('cross', ['x+y=5', 'x-2y=2'], ['graph']), vals('cross', ['2x-y=3', 'x+3y=6'], ['calc']), vals('cross', ['y=2x+1', 'y=2x-3'], ['calc'])],
    note: '式は $y=2x+1$ や $2x+3y=6$、$x=3$ のように入れる',
  },
  read(v) {
    const e = rEqn(v.f[0], '1つめの式'),
      g = rEqn(v.f[1], '2つめの式'),
      X = cross(e.ln, g.ln);
    if (X && (X[0].d > 99 || X[1].d > 99 || Math.abs(qnum(X[0])) > 1000 || Math.abs(qnum(X[1])) > 1000)) throw new UserError('交点の座標が、こみいった数になります。もう少し小さい数の式にしてください');
    return { k: 'cross', e, g, how: rOpt(v, 0, ['calc', 'graph'] as const) };
  },
  text: (t) => `${alt(eqMx(t.e))} と ${alt(eqMx(t.g))} の交点`.replace(/(\d+)分の(\d*[xy]?)/g, '$2/$1'),
  ask: (t) => ({ text: t.how === 'calc' ? '2つの直線 ①、② の交点の座標を求めよう。' : '①、② のグラフをかいて、連立方程式の解を求めよう。', lines: [ctr(eqMx(t.e), { tag: '①' }), ctr(eqMx(t.g), { tag: '②' })] }),
  start: (t) => (t.how === 'calc' ? '2直線の交点の座標を求める' : 'グラフをかいて、連立方程式を解く'),
  solve(t) {
    const { e, g, how } = t,
      l = e.ln,
      m = g.ln,
      X = cross(l, m),
      b = steps();
    const goal = crossMod.start(t),
      rows = [ctr(eqMx(e), { tag: '①' }), ctr(eqMx(g), { tag: '②' })];
    if (!X) {
      const C = cvs2(l, m);
      b.start(rows, { label: '2つの直線の式', goal, desc: '2つの直線が、どこで交わるかを調べる', fig: C.scene([], 'まだ何もかいていない座標平面') });
      return noCross(b, t, C);
    }
    const ends = (z: Ln, id: string): NonNullable<CvsOpt['pts']> => {
      if (z.h || !z.a.n) return straightPts(z, `${id}q`);
      return { [`${id}0`]: { p: firstPt(z), soft: true }, [`${id}1`]: { p: nextPt(z, firstPt(z)), soft: true } };
    };
    const st = (z: Ln, id: string): NonNullable<CvsOpt['stairs']> => (z.h || !z.a.n ? {} : { [`s${id}`]: { from: firstPt(z), to: nextPt(z, firstPt(z)) } });
    const C = how === 'graph' ? cvs2(l, m, { pts: { ...ends(l, 'l'), ...ends(m, 'm') }, stairs: { ...st(l, 'l'), ...st(m, 'm') } }) : cvs2(l, m);
    const answer = how === 'calc' ? `$${pMxy(X)}$` : `$x=${nMx(X[0])}$、$y=${nMx(X[1])}$`,
      check = `①では、${fits(e, X)}。②では、${fits(g, X)}。どちらの式にも合う！`;
    if (how === 'graph') {
      b.start(rows, { label: '問題の連立方程式', goal, desc: '①と②を、それぞれ直線のグラフにする。交わった所が答え', fig: C.scene([], 'まだ何もかいていない座標平面') });
      byGraph(b, t, C);
      return b.done({ answer, check, doneGoal: 'グラフと計算が、つながった！' });
    }
    b.start(rows, { label: '2つの直線の式', goal, desc: '2つの直線が、どこで交わるかを求める', fig: C.scene(both(C), '①と②の直線') });
    solveCross(b, new Simul([plainMx(e.L), plainMx(e.R)], [plainMx(g.L), plainMx(g.R)]), C, l, m);
    return b.done({ answer, check, doneGoal: '交点の座標が求められた！' });
  },
};

/* ---- 図の2直線の交点（figx） ---- */

interface Figx {
  k: 'figx';
  p: readonly [Pt, Pt, Pt, Pt];
}
const asc = (p: Pt, q: Pt): [Pt, Pt] => (qnum(p[0]) < qnum(q[0]) || (qeq(p[0], q[0]) && qnum(p[1]) <= qnum(q[1])) ? [p, q] : [q, p]);
export const LL = '"ℓ"';
export const figxMod: Mod<Figx> = {
  kind: {
    k: 'figx',
    name: '図の2直線の交点',
    group: '方程式のグラフと交点',
    sub: '式を求めてから計算する',
    form: '直線ℓは（{0}，{1}）と\n（{2}，{3}）を通り、\n直線mは（{4}，{5}）と\n（{6}，{7}）を通る。\nℓとmの交点の座標',
    f: ['ℓの1つめの x の値', 'ℓの1つめの y の値', 'ℓの2つめの x の値', 'ℓの2つめの y の値', 'mの1つめの x の値', 'mの1つめの y の値', 'mの2つめの x の値', 'mの2つめの y の値'].map((name) => ({ name, ops: '-', size: 's' as const })),
    ex: [vals('figx', [0, 1, 1, 3, 0, 5, 2, 4]), vals('figx', ['-3', 0, 0, 3, 0, '-2', 1, 1]), vals('figx', [0, '-1', 2, 2, 0, 4, 4, 0])],
    note: 'グラフを見て、方眼の「かど」を通っている点を2つずつ入れる',
    preview: (v) => {
      const z = [0, 2, 4, 6].map((i) => tryPt(v.f[i], v.f[i + 1]));
      const ok = (i: number): boolean => !!z[i] && !!z[i + 1] && !same(z[i]!, z[i + 1]!);
      if (!ok(0) && !ok(2)) return null;
      const C = new Cvs({ see: z.filter((p): p is Pt => !!p).map(xy), lines: { ...(ok(0) ? { l: through(z[0]!, z[1]!) } : {}), ...(ok(2) ? { m: through(z[2]!, z[3]!) } : {}) } });
      return C.scene([...(ok(0) ? C.line('l', { pen: PEN1, name: LL }) : []), ...(ok(2) ? C.line('m', { pen: PEN2, name: 'm' }) : [])], '打った点を通る直線');
    },
  },
  read(v) {
    const n = figxMod.kind.f.map((d, i) => rInt(v.f[i], d.name, { min: -20, max: 20 }));
    const p = [0, 2, 4, 6].map((i) => pt(n[i], n[i + 1])) as unknown as Figx['p'];
    if (same(p[0], p[1])) throw new UserError('直線ℓの2つの点が同じです。ちがう2点にしてください');
    if (same(p[2], p[3])) throw new UserError('直線mの2つの点が同じです。ちがう2点にしてください');
    const l = through(p[0], p[1]),
      m = through(p[2], p[3]);
    okLn(l);
    okLn(m);
    if (!cross(l, m)) throw new UserError('直線ℓと直線mが平行か、同じ直線になっています。交点が1つに決まらないので、点を見直してください');
    const X = cross(l, m)!;
    if (Math.abs(qnum(X[0])) > 60 || Math.abs(qnum(X[1])) > 60) throw new UserError('交点がとても遠くになって、図にかけません。点を見直してください');
    return { k: 'figx', p };
  },
  text: ({ p }) => `${tPt(p[0])}${tPt(p[1])} の直線と ${tPt(p[2])}${tPt(p[3])} の直線の交点`,
  ask: () => ({ text: '図の直線 $"ℓ"$ と直線 $m$ の交点の座標を求めよう。' }),
  start: () => '図の2直線の、交点の座標を求める',
  solve({ p }) {
    const l = through(p[0], p[1]),
      m = through(p[2], p[3]),
      [A, B] = asc(p[0], p[1]),
      [D, E] = asc(p[2], p[3]);
    const X = cross(l, m)!;
    /* 読む点と交点が同じ場所にあるときは、名札が2つ重ならないように、交点だけを残す */
    const see: P2[] = p.map(xy);
    const flat = (z: Ln): boolean => !!z.h || !z.a.n;
    const C = cvs2(l, m, {
      pts: { A: { p: A, pen: PEN1, by: 'l' }, B: { p: B, pen: PEN1, by: 'l' }, D: { p: D, pen: PEN2, by: 'm' }, E: { p: E, pen: PEN2, by: 'm' } },
      stairs: { ...(flat(l) ? {} : { s: { from: A, to: B } }), ...(flat(m) ? {} : { t: { from: D, to: E } }) },
      see,
    });
    const lines2 = (o1?: number, o2?: number): El[] => [...C.line('l', { pen: PEN1, name: LL, ...(o1 ? { o: o1 } : {}) }), ...C.line('m', { pen: PEN2, name: 'm', ...(o2 ? { o: o2 } : {}) })];
    const b = steps();
    b.start([], { label: '問題の図', goal: '図の2直線の、交点の座標を求める', desc: 'かどで交わっていないときは、目分量では読めない。まず、2つの直線の式を求めよう', fig: C.scene(lines2(), '直線ℓと直線mが交わっている図') });
    quickLn(b, l, C, { who: '直線ℓ', A: 'A', B: 'B', f: 'l', st: 's', tag: '①', pen: PEN1, base: () => lines2(undefined, 0.3), goal: 'かどを通る2点を読んで、ℓの式を求める' });
    quickLn(b, m, C, { who: '直線m', A: 'D', B: 'E', f: 'm', st: 't', tag: '②', pen: PEN2, base: () => lines2(0.3), goal: 'かどを通る2点を読んで、mの式を求める' });
    const S = new Simul(lnMx(l), lnMx(m));
    solveCross(b, S, C, l, m, ['①', '②'], () => lines2());
    return b.done({ answer: `$${pMxy(X)}$`, check: l.h || m.h ? `点 $${pMxy(X)}$ は、①の式にも②の式にも合う。図の場所とも合っている！` : `①に $x=${nMx(X[0])}$ を入れても、②に入れても、$y=${nMx(X[1])}$ になる。図の場所とも合っている！`, doneGoal: '交点の座標が求められた！' });
  },
};
