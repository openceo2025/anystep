/* 等積変形：△ABC と面積が等しい △ABP になる点 P。
 *   eqa P は x 軸か y 軸の上　eql P は決まった直線の上
 * 底辺 AB はそのまま。C を通って AB に平行な直線をひき、軸（直線）との交点が P。
 * 底辺をはさんだ反対がわにも、同じだけはなれた平行線がある（見落としやすいので、「ぜんぶ」をえらべるようにした）。 */
import { Q, Q0, qadd, qmul, qneg, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import type { Scene } from '../../figure/scene.ts';
import { steps, why, type Builder } from '../../kit/build.ts';
import { ctr } from '../../kit/line.ts';
import type { KitSolution, Why } from '../../kit/theme.ts';
import { rOpt, vals, type Vals } from '../../kit/vals.ts';
import { nMx, sMx } from '../../math/num.ts';
import { EQF, XAX, YAX, areaQ, askL, askW, cross, eqMx, isOn, isPar, lnMx, midQ, nP, near, needTri, parallel, ptF, rEqn, rPts, same, side, tLn, tPt, through, type Eqn, type Ln, type Mod, type Pt } from './base.ts';
import { Board, Cx, type Part } from './board.ts';
import { axisHand, meetHand, parHand, slopeLine, stairOf, toY } from './hands.ts';
import { whySlide, whySlope } from './whys.ts';

const N3 = 'ABC';
const line3 = (ps: readonly Pt[]): string => ps.map((p, i) => nP(N3[i], p)).join('"、"');

interface EqP {
  k: 'eqa' | 'eql';
  ps: Pt[];
  on: 'x' | 'y' | 'l';
  e?: Eqn;
  want: 'one' | 'all';
}
/** P をのせる直線 */
const target = (t: EqP): Ln => (t.on === 'x' ? XAX : t.on === 'y' ? YAX : t.e!.ln);
const onName = (t: EqP): string => (t.on === 'l' ? '直線①' : ` ${t.on} 軸`);
interface Found {
  ab: Ln;
  /** C を通る平行線・反対がわの平行線 */
  m1: Ln;
  m2: Ln;
  P1: Pt;
  P2: Pt;
  /** C が、はじめから軸（直線）の上にある */
  own: boolean;
}
function find(t: EqP): Found {
  const [A, B, C] = t.ps,
    ab = through(A, B),
    m1 = parallel(ab, C),
    m2: Ln = ab.h ? { a: Q0, b: Q0, h: qsub(qmul(Q(2), ab.h), m1.h!) } : { a: ab.a, b: qsub(qmul(Q(2), ab.b), m1.b) },
    g = target(t);
  return { ab, m1, m2, P1: cross(m1, g)!, P2: cross(m2, g)!, own: isOn(g, C) };
}
const cxOf = (t: EqP, all: boolean): Cx => {
  const [A, B, C] = t.ps,
    f = find(t),
    bd = new Board(all ? [...t.ps, f.P1, ...(t.want === 'all' ? [f.P2] : [])] : t.ps, { later: (q) => (all ? q.line('_', f.m1) : []) });
  const cx = new Cx(bd).put('tri', bd.fill('tri', [A, B, C], { line: true, w: 2 }));
  if (t.on === 'l') cx.put('l1', bd.line('l1', t.e!.ln, { pen: 'e', name: '①' }));
  return cx.put('pts', t.ps.flatMap((p, i) => bd.dot(N3[i], p)));
};
function whyOther(t: EqP, cx: Cx, f: Found): Why {
  const [A, B, C] = t.ps,
    { bd } = cx;
  const fr = (P: Pt, k: Ln, pen: 'a' | 'd'): Scene => bd.scene([...bd.line('ab', f.ab, { pen: 'g', w: 1.8 }), ...bd.line(`k${pen}`, k, { pen: 'd', dash: true }), bd.fill('t', [A, B, P], { pen, fill: 0.28, line: true }), bd.seg('bs', A, B, { pen: 'b', w: 4 }), ...bd.dot('A', A, { v: 'A' }), ...bd.dot('B', B, { v: 'B' })], '底辺 AB の、一方のがわと反対がわの三角形');
  return why('なぜ、反対がわにもあるの？', '高さは、底辺 $AB$ から**どれだけはなれているか**。底辺のどちらがわでも、同じだけはなれていれば、面積は同じ。', [{ play: [fr(C, f.m1, 'a'), fr(f.P2, f.m2, 'd')], ms: 1400, note: '$AB$ をはさんで、同じはばの所に、平行線がもう1本ある' }], '「等しい点をぜんぶ」ときかれたら、底辺の反対がわも、かならず見よう。');
}
function solveEq(t: EqP): KitSolution {
  const b = steps(),
    [A, B, C] = t.ps,
    f = find(t),
    { ab, m1, m2, P1, P2, own } = f,
    g = target(t),
    cx = cxOf(t, true),
    { bd } = cx,
    where = onName(t),
    S = areaQ(A, B, C);
  b.start([ctr(line3(t.ps)), ...(t.on === 'l' ? [ctr(eqMx(t.e!), { tag: '①' })] : [])], {
    label: '点を図にする',
    goal: '△ABC と面積が等しい △ABP をつくる点 P を求める',
    desc: `$△ABC$ と $△ABP$ は、底辺 $AB$ が共通。$P$ は${where}の上にとる`,
    fig: cx.fig(`三角形 ABC と、${where.trim()}`, [bd.seg('bs', A, B, { pen: 'b', w: 4 })]),
  });
  if (t.on === 'l') toY(b, t.e!, '①', 'l1', 'e', cx);
  cx.put('bs', bd.seg('bs', A, B, { pen: 'b', w: 4 }));
  const T = own ? midQ(C, [qadd(C[0], qsub(B[0], A[0])), qadd(C[1], qsub(B[1], A[1]))]) : P1;
  b.add(ctr('△ABP=△ABC'), {
    label: '面積を変えずに動かす',
    goal: '底辺 AB を変えずに、同じ高さになる点をさがす',
    desc: '$C$ を通り、$AB$ に平行な直線をひく。頂点がこの線の上にあれば、高さが同じなので、面積も同じ',
    fig: cx.fig('C を通り、AB に平行な直線', bd.line('m1', m1, { pen: 'd', dash: true, w: 2.4, hot: true })),
    why: whySlide(A, B, C, ['A', 'B', 'C'], T),
    fresh: true,
    quiz: askW('面積が同じになる点は、どんな線の上にある？', '$C$ を通り、$AB$ に平行な直線', [
      ab.h || ab.a.n ? ['$C$ を通り、$x$ 軸に平行な直線', '底辺は $AB$。$AB$ からの高さが変わらない線を考えよう'] : ['$C$ を通り、$y$ 軸に平行な直線', '底辺は $AB$。$AB$ からの高さが変わらない線を考えよう'],
      ['$C$ を通り、$AB$ に垂直な直線', '垂直に動かすと、高さが変わってしまうよ'],
      ['$C$ と、$AB$ の中点を通る直線', 'それは、面積を2等分するときの直線だよ'],
    ]),
  });
  if (!ab.h && ab.a.n) b.add(slopeLine(A, B, '"AB の傾き"'), { label: 'AB の傾きを求める', goal: 'AB に平行な直線の式をつくる準備をする', desc: `$AB$ の傾きは $${nMx(ab.a)}$。平行な直線も、同じ傾き`, fig: cx.fig('AB の傾き', stairOf(cx, A, B)), fresh: true, why: whySlope(A, B) });
  parHand(b, cx, { l: ab, nl: 'AB', P: C, nP: 'C', id: 'm1', goal: 'C を通り、AB に平行な直線の式を求める' });
  const tri = (P: Pt, k: 1 | 2): Part => bd.fill(`n${k}`, [A, B, P], { pen: k === 1 ? 'a' : 'd', fill: 0.26, line: true, w: 1.8 });
  const got = (m: Ln, tag: string, n: 'P' | 'Q', first: boolean): void => {
    if (t.on === 'l') meetHand(b, cx, { l: m, m: g, tl: tag, tm: '①', n, pen: 'a', goal: `${tag}と①の交点 ${n} を求める`, quiz: first, why: first });
    else axisHand(b, cx, { l: m, tag, ax: t.on, n, pen: 'a', goal: `${tag}と ${t.on} 軸の交点 ${n} を求める`, quiz: first, why: first });
  };
  const list: Pt[] = [];
  if (own) {
    b.add(ctr(`${nP('C', C)}`), {
      label: 'C の場所を見る',
      goal: `平行線と${where}の交点を調べる`,
      desc: `$C$ は、はじめから${where}の上にある。この平行線と${where}の交点は、$C$ そのもの。ほかの点は、$AB$ の反対がわにある`,
      fig: cx.fig(`C は${where}の上にある`, bd.dot('C', C, { hot: true })),
      fresh: true,
    });
  } else {
    got(m1, '平行線', 'P', true);
    list.push(P1);
    b.add(ctr('△ABP=△ABC'), {
      label: 'P に動かしてたしかめる',
      goal: 'C を P まで動かして、面積が同じかを見る',
      desc: '頂点が平行線の上を動いただけなので、底辺も高さも変わらない。面積は同じ',
      fig: cx.fig('頂点が C から P まで、平行線の上を動いた', [bd.fill('tri', [A, B, P1], { fill: 0.26, line: true, w: 2 })]),
      fresh: true,
    });
    cx.put('n1', tri(P1, 1));
  }
  if (t.want === 'all') {
    opposite(b, cx, t, f);
    got(m2, '反対がわの線', own ? 'P' : 'Q', own);
    list.push(P2);
    cx.put('n2', tri(P2, 2));
    const nm = own ? ['P'] : ['P', 'Q'];
    b.add(ctr(`P${list.map((p) => nP('', p)).join('"、"')}`), {
      label: '答えをまとめる',
      goal: '条件に合う点を、ぜんぶ答える',
      desc: own ? `$C$ のほかに、もう1つ見つかった` : `点 $P$ になるのは、$${nm.join('$ と $')}$ の2つの場所`,
      fig: cx.fig('面積が同じ三角形'),
      fresh: true,
    });
  }
  return b.done({
    answer: `$P${list.map((p) => nP('', p)).join('$、$')}$`,
    check: `長方形で囲む方法で面積を調べると、$△ABC$ は $${nMx(S)}$、$△ABP$ ${list.length > 1 ? 'は、どちらも' : 'も'} $${nMx(areaQ(A, B, list[0]))}$。同じになっている！`,
    doneGoal: '面積が等しくなる点が求められた！',
  });
}
/** 傾きが分かっている直線 AB の、切片の求め方（代入しやすいほうの点を使う） */
function slopeText(ab: Ln, ps: readonly Pt[]): string {
  const i = ps[1][0].n === 0 || (ps[0][0].n !== 0 && ps[1][0].d < ps[0][0].d) ? 1 : 0,
    p = ps[i],
    n = N3[i];
  if (!p[0].n) return `傾きは $${nMx(ab.a)}$。点 $${nP(n, p)}$ は $y$ 軸の上なので、切片は $${nMx(ab.b)}$`;
  return `傾きは $${nMx(ab.a)}$。点 $${nP(n, p)}$ の座標を入れると、$b=${nMx(p[1])}${sMx(qneg(qmul(ab.a, p[0])))}=${nMx(ab.b)}$`;
}
/** 底辺の反対がわの平行線 */
function opposite(b: Builder, cx: Cx, t: EqP, f: Found): void {
  const { ab, m1, m2 } = f,
    { bd } = cx,
    w = whyOther(t, cx, f);
  const goal = '底辺 AB の反対がわで、同じだけはなれた線をさがす',
    label = '反対がわの平行線',
    quiz = askL('AB の反対がわの平行線の式は、どれ？', m2, [
      [ab, 'それは、底辺 $AB$ の直線。高さが 0 になってしまうよ'],
      [m1, 'それは、$C$ を通るほうの平行線だよ'],
      !ab.h && [{ a: qneg(ab.a), b: m2.b }, '平行な直線は、傾きが同じだよ'],
    ]);
  cx.put('m2', bd.line('m2', m2, { pen: 'd', dash: true, w: 2.4 }));
  if (ab.h) {
    const d = qsub(m1.h!, ab.h);
    b.add(ctr(`x=${nMx(ab.h)}${sMx(qneg(d))}=${nMx(m2.h!)}`), { label, goal, desc: `$AB$ は $${lnMx(ab)}$、$C$ のほうの平行線は $${lnMx(m1)}$。$AB$ から同じだけ、反対へ進む`, fig: cx.fig('AB をはさんだ、2本の平行線'), why: w, fresh: true, quiz });
    return;
  }
  const d: Rat = qsub(m1.b, ab.b),
    up = d.n > 0;
  b.group({ label, goal, desc: `$AB$ の切片は $${nMx(ab.b)}$、$C$ のほうの平行線の切片は $${nMx(m1.b)}$。反対がわは、切片が $${nMx(m2.b)}$`, quiz });
  b.step(ctr(`"AB は "${lnMx(ab)}`), { label: '直線 AB の式', desc: ab.a.n ? slopeText(ab, t.ps) : `$A$ も $B$ も、$y$ 座標が $${nMx(ab.b)}$`, fig: cx.fig('直線 AB', bd.line('abl', ab, { pen: 'b', w: 2 })), fresh: true, why: w });
  b.step(ctr(`${nMx(ab.b)}${sMx(qneg(d))}=${nMx(m2.b)}`), { label: '切片を反対へ動かす', desc: `$C$ のほうの平行線は、$AB$ より${up ? '上' : '下'}へ $${nMx(up ? d : qneg(d))}$。反対がわは、${up ? '下' : '上'}へ $${nMx(up ? d : qneg(d))}$`, fresh: true });
  b.step(ctr(lnMx(m2)), { label: '式にする', desc: `傾きは同じで、切片が $${nMx(m2.b)}$`, fig: cx.fig('AB をはさんだ、2本の平行線'), fresh: true });
}

const WANT = {
  name: '答える点',
  items: [
    { v: 'one', t: 'C と同じがわの点だけ' },
    { v: 'all', t: '反対がわもふくめて全部' },
  ],
};
function check(t: EqP): EqP {
  const [A, B, C] = t.ps;
  needTri(A, B, C);
  const f0 = through(A, B),
    g = target(t);
  if (isPar(f0, g)) throw new UserError(`AB が${onName(t)}に平行です。平行線をひいても、${onName(t).trim()}と交わらないので、点 P がありません。${t.on === 'l' ? '直線' : '点か、軸'}を変えてください`);
  const f = find(t);
  if (f.own && t.want === 'one') throw new UserError(`点 C が、はじめから${onName(t)}の上にあります。P は C と同じ点になってしまいます。C を動かすか、「反対がわもふくめて全部」をえらんでください`);
  near([f.P1, ...(t.want === 'all' ? [f.P2] : [])], '点 P');
  if (same(f.P1, f.P2)) throw new UserError('点 P が決まりません。点を変えてください');
  return t;
}
const askText = (t: EqP): string => `3点 $${line3(t.ps)}$ を頂点とする $△ABC$ がある。${t.on === 'l' ? '直線①' : `$${t.on}$ 軸`}の上に点 $P$ をとって、$△ABP$ の面積を $△ABC$ と等しくする。${t.want === 'one' ? `$P$ が直線 $${side('A', 'B')}$ について $C$ と同じがわにあるとき、$P$ の座標を求めよう。` : find(t).own ? '$C$ とはちがう点 $P$ の座標を求めよう。' : '$P$ の座標を、ぜんぶ求めよう。'}`;

export const eqaMod: Mod<EqP> = {
  kind: {
    k: 'eqa',
    name: '等積変形（軸の上）',
    group: '2等分・等積変形',
    sub: '面積が等しくなる軸の上の点',
    form: 'A（{0}，{1}）\nB（{2}，{3}）\nC（{4}，{5}）の △ABC と\n△ABP の面積が等しい、\n{a} の上の点P\n答える点：{b}',
    f: [...ptF('A'), ...ptF('B'), ...ptF('C')],
    o: [
      {
        name: '点 P をとる軸',
        items: [
          { v: 'x', t: 'x軸' },
          { v: 'y', t: 'y軸' },
        ],
      },
      WANT,
    ],
    ex: [vals('eqa', [1, 1, 3, 5, 2, 7], ['y', 'one']), vals('eqa', [0, 2, 4, 4, 2, 6], ['x', 'one']), vals('eqa', [1, 4, 3, 2, 5, 3], ['x', 'all'])],
    note: '底辺は $AB$。$C$ のかわりになる点が $P$',
  },
  read: (v: Vals): EqP => check({ k: 'eqa', ps: rPts(v, N3), on: rOpt(v, 0, ['x', 'y']), want: rOpt(v, 1, ['one', 'all']) }),
  text: (t) => `${t.ps.map(tPt).join('')}の△ABC＝△ABPとなる${t.on}軸上の点P`,
  ask: (t) => ({ text: askText(t) }),
  start: () => '面積が等しくなる点 P を求める',
  fig0: (t) => cxOf(t, false).fig('三角形 ABC'),
  solve: solveEq,
};
export const eqlMod: Mod<EqP> = {
  kind: {
    k: 'eql',
    name: '等積変形（直線の上）',
    group: '2等分・等積変形',
    sub: '面積が等しくなる直線の上の点',
    form: 'A（{0}，{1}）\nB（{2}，{3}）\nC（{4}，{5}）の △ABC と\n△ABP の面積が等しい、\n直線 {6} の上の点P\n答える点：{a}',
    f: [...ptF('A'), ...ptF('B'), ...ptF('C'), { name: '直線', ...EQF }],
    o: [WANT],
    ex: [vals('eql', [0, 0, 4, 2, 1, 4, 'y=-x+8'], ['one']), vals('eql', [-2, 0, 4, 0, 1, 4, 'y=2x-2'], ['all']), vals('eql', [0, 1, 2, 5, 3, 2, 'y=[1/2]x-1'], ['one'])],
    note: '底辺は $AB$。$C$ のかわりになる点が $P$',
  },
  read: (v: Vals): EqP => check({ k: 'eql', ps: rPts(v, N3), on: 'l', e: rEqn(v.f[6], '直線'), want: rOpt(v, 0, ['one', 'all']) }),
  text: (t) => `△ABC＝△ABPとなる直線 ${tLn(t.e!.ln)} の点P`,
  ask: (t) => ({ text: askText(t), lines: [ctr(eqMx(t.e!), { tag: '①' })] }),
  start: () => '面積が等しくなる点 P を求める',
  fig0: (t) => cxOf(t, false).fig('三角形 ABC と直線①'),
  solve: solveEq,
};
