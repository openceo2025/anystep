/* 二元一次方程式のグラフ。
 *   eqg  … 方程式のグラフをかく（y について解く・軸との交点から）。y＝k、x＝h も
 *   axis … 直線と、x 軸・y 軸との交点
 *   axp  … ある直線と軸の上で交わり、1つの点を通る直線
 *   pass … 方程式のグラフが点を通るときの a の値 */
import { Q, Q0, Q1, qadd, qdiv, qeq, qmul, qneg, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import type { El } from '../../figure/scene.ts';
import { LinEq, plainMx } from '../../kit/algebra.ts';
import { choose, steps, why, type Builder } from '../../kit/build.ts';
import { ctr, eq, say } from '../../kit/line.ts';
import type { KitSolution, Quiz, Why } from '../../kit/theme.ts';
import { nodesStr, rExpr, rOpt, rSides, vals } from '../../kit/vals.ts';
import { mWidth, mx } from '../../math/m.ts';
import { coefMx, nMx, pMx, qnum, sMx } from '../../math/num.ts';
import { psub, toPoly, type Poly } from '../../math/poly.ts';
import { Cvs, EQ, NUM, abPen, along, alt, axisHot, eqMx, isOn, ln, lnMx, pMxy, pPen, plug, pt, rEqn, rPt, sideAt, subLine, tPt, through, updn, vert, xy, yAt, type Eqn, type Ln, type Mod, type Pt } from './base.ts';
import { easier, findB, findSlope, firstPt, nextPt, quickLn, countSteps, solveFig, toY } from './hands.ts';
import { whyAxis, whyCorner, whyDots, whyHoriz, whySlope, whySub, whyVert } from './whys.ts';

/** 軸に平行な直線：2y−8＝0 → y＝4 → 点をならべて、直線にする */
export function straight(b: Builder, e: Eqn, C: Cvs, keys: readonly string[], base: () => El[] = () => [], o: { f?: string; pen?: 'a' | 'd' | 'e'; tag?: string } = {}): void {
  const l = e.ln,
    v = l.h ? 'x' : 'y',
    w = l.h ? 'y' : 'x',
    k = l.h ?? l.b,
    f = o.f ?? 'f',
    pen = o.pen ?? 'a';
  if (!e.form) {
    const mk = (): LinEq => new LinEq(plainMx(e.L), plainMx(e.R), { v, ...(o.tag ? { tag: o.tag } : {}) });
    solveFig(b, mk(), mk, { label: `${v} の値を求める`, goal: `式を ${v}＝… の形にする` });
  }
  b.add(say(`$${w}$ がどんな数でも、$${v}$ は $#${l.h ? 'b' : 'c'}{${nMx(k)}}$`), {
    label: '通る点をならべる',
    goal: 'この式に合う点を、いくつかとってみる',
    desc: `式に $${w}$ が出てこない。だから、$${keys.map((q) => pMxy(C.o.pts![q].p)).join('$、$')}$ は、どれも式に合う`,
    fig: C.scene([...base(), ...keys.flatMap((q) => C.dot(q, { hot: true }))], `${v} 座標が ${alt(nMx(k))} の点が、${l.h ? 'たて' : 'よこ'}にならぶ`),
    fresh: true,
    quiz: choose(`$${lnMx(l)}$ のグラフの上にある点は、どれ？`, `$${pMxy(C.o.pts![keys[keys.length - 1]].p)}$`, [
      [`$${pMxy([C.o.pts![keys[keys.length - 1]].p[1], C.o.pts![keys[keys.length - 1]].p[0]])}$`, `$${v}$ 座標が $${nMx(k)}$ になっているかな`],
      [`$${pMxy([qadd(C.o.pts![keys[0]].p[0], Q1), qadd(C.o.pts![keys[0]].p[1], Q1)])}$`, `$${v}$ 座標を、たしかめよう`],
    ]),
  });
  b.add(ctr(lnMx(l)), {
    label: '直線をひく',
    goal: '点を通る直線をひく',
    desc: k.n ? `**$${w}$ 軸に平行**な直線になる` : `**$${w}$ 軸と重なる**直線になる`,
    fig: C.scene([...base(), ...C.line(f, { name: o.tag ?? lnMx(l), pen }), ...keys.flatMap((q) => C.dot(q, { t: false }))], `${alt(lnMx(l))} のグラフ。${along(w, k).replace(/\$/g, '')}`),
    why: l.h ? whyVert(l.h) : whyHoriz(l.b),
    fresh: true,
    quiz: choose(`$${lnMx(l)}$ のグラフは、どんな直線？`, along(w, k), [
      [along(v, k), `$${v}$ 座標がいつも $${nMx(k)}$ の点は、${l.h ? 'たてとよこの、どちら' : 'よことたての、どちら'}にならぶかな`],
      ['原点を通る、ななめの直線', '通る点を2つとって、結んでみよう'],
    ]),
  });
}
/** 軸に平行な直線の上の3つの点 */
export const straightPts = (l: Ln, key: string = 'q'): Record<string, { p: Pt }> => Object.fromEntries((l.h ? [-2, 1, 3].map((y) => pt(l.h!, y)) : [-3, 1, 4].map((x) => pt(x, l.b))).map((p, i) => [`${key}${i}`, { p }]));

/* ---- 方程式のグラフ（eqg） ---- */

interface Eqg {
  k: 'eqg';
  e: Eqn;
  how: 'form' | 'cut';
}
/** y＝… の形から、点を打って直線をひく。C には p0・p1・階段 s・直線 f を登録しておく */
function byForm(b: Builder, e: Eqn, C: Cvs): void {
  const l = e.ln,
    p = firstPt(l),
    q = nextPt(l, p),
    onCut = !p[0].n,
    A = nMx(l.a),
    B = nMx(l.b);
  toY(b, e);
  b.add([ctr(`"傾き"=#c{${A}}`), ctr(`"切片"=#d{${B}}`)], {
    label: '傾きと切片を読む',
    goal: 'グラフをかくのに使う数を読み取る',
    desc: `$y=${abPen(l)}$ の、$x$ の前が傾き、うしろの数が切片`,
    fresh: true,
    quiz: choose('傾きと切片の組は、どれ？', `傾き $${A}$、切片 $${B}$`, [
      !qeq(l.a, l.b) && [`傾き $${B}$、切片 $${A}$`, '$x$ の前にある数が、傾きだよ'],
      [`傾き $${nMx(qneg(l.a))}$、切片 $${B}$`, '前についている符号も、いっしょに読もう'],
      l.b.n !== 0 && [`傾き $${A}$、切片 $${nMx(qneg(l.b))}$`, '前についている符号も、いっしょに読もう'],
      l.b.n === 0 && [`傾き $${A}$、切片 $1$`, 'うしろに数がないときは、切片はいくつかな'],
    ]),
  });
  b.add(ctr(`"点"${pPen(p)}`), {
    label: onCut ? '切片に点を打つ' : '打ちやすい点をさがす',
    goal: 'はじめの点を打つ',
    desc: onCut ? `$y$ 軸の $#d{${B}}$ の所` : l.b.d === 1 ? '' : `切片 $${B}$ は目もりの間。$x=${nMx(p[0])}$ なら $y=${subLine(l, p[0])}$ と、整数になる`,
    fig: C.scene(C.dot('p0', { hot: true }), `はじめの点 ${alt(pMxy(p))}`),
    why: onCut
      ? why('なぜ、切片から始めるの？', '$x=0$ のとき、$y$ は切片と同じ数。だから、直線は**かならず**$y$ 軸のそこを通る。', [{ lines: [eq('y', `${nMx(l.a)}×0${l.b.n ? sMx(l.b) : ''}`), eq('y', `#d{${B}}`)], note: '計算しなくても、すぐに点が1つ打てる' }])
      : whyCorner(l, p),
    fresh: true,
    quiz: choose('はじめに点を打つのに、よい所は？', `$${pMxy(p)}$`, [
      l.b.n !== 0 && onCut && [`$${pMxy([l.b, Q0])}$`, 'それは $x$ 軸の上の点。切片は、$y$ 軸の上だよ'],
      !onCut && [`$${pMxy(pt(0, l.b))}$`, 'この点は通るけれど、目もりの間で、正しく打ちにくいよ'],
      [`$${pMxy(pt(p[0], qadd(p[1], Q1)))}$`, `$x=${nMx(p[0])}$ を式に入れて、$y$ をたしかめよう`],
      !qeq(p[0], p[1]) && !(l.b.n !== 0 && onCut) && [`$${pMxy([p[1], p[0]])}$`, '先に書くのが $x$ 座標だよ'],
    ]),
  });
  const d = l.a.d,
    n = Q(l.a.n);
  b.add(ctr(`"点"${pPen(q)}`), {
    label: '傾きの分だけ進む',
    goal: '傾きを使って、2つ目の点を打つ',
    desc: `傾き $#c{${A}}$ なので、右へ $#b{${d}}$、${updn(n)}`,
    fig: C.scene([...C.stair('s'), ...C.dot('p0'), ...C.dot('p1', { hot: true })], `右へ ${d}、たてへ ${alt(sMx(n))} 進んだ点 ${alt(pMxy(q))}`),
    why: whySlope(p, q),
    fresh: true,
    quiz: choose(`傾き $${A}$ のとき、つぎの点へは、どう進む？`, `右へ $${d}$、${updn(n)}`, [
      d !== Math.abs(n.n) && [`右へ $${Math.abs(n.n)}$、${updn(Q(n.n < 0 ? -d : d))}`, d === 1 ? '右へは $1$。上下に進むのが、傾きの数だよ' : '分母が右、分子が上下だよ'],
      [`右へ $${d}$、${updn(qneg(n))}`, '傾きの符号を見よう'],
      d !== 1 && [`右へ $1$、${updn(n)}`, `右へ $1$ なら、上下に進むのは $${A}$ だけだよ`],
    ]),
  });
  b.add(ctr(eqMx(e)), {
    label: '直線をひく',
    goal: '2つの点を通る直線を、はしからはしまでひく',
    desc: `これが、$${eqMx(e)}$ のグラフ`,
    fig: C.scene([...C.line('f', { name: eqMx(e) }), ...C.dot('p0', { t: false }), ...C.dot('p1', { t: false })], `${alt(eqMx(e))} のグラフ`),
    why: whyDots(eqMx(e), l),
    fresh: true,
  });
}
/** 軸との交点の2点から。C には px（x 軸の上）・py（y 軸の上）・p2（原点を通るときの、もう1点）・直線 f を登録しておく */
function byCut(b: Builder, e: Eqn, C: Cvs): void {
  const l = e.ln,
    X: Pt = [qneg(qdiv(l.b, l.a)), Q0],
    Y: Pt = [Q0, l.b],
    zero = !l.b.n;
  const std = eqMx(e);
  const one = (v: 'x' | 'y', p: Pt, key: string, more: El[], q: Quiz[]): void => {
    const o = v === 'x' ? 'y' : 'x',
      left = e.L.filter((t) => !(o in t.m)),
      right = e.R.filter((t) => !(o in t.m));
    const mk = (): LinEq => new LinEq(plainMx(left), plainMx(right), { v });
    const E = mk();
    b.group({ label: `${v} 軸との交点を求める`, goal: `${v} 軸と交わる点を求める`, desc: `$${o}=0$ を入れると $${v}=${nMx(v === 'x' ? p[0] : p[1])}$。点 $${pMxy(p)}$ を通る`, quiz: q });
    b.step(E.line(), { label: `${o} に 0 を入れる`, desc: `$${v}$ 軸の上では $${o}=0$。$${o}$ の項が消える`, fig: C.scene([axisHot(C.g, v), ...more], `${v} 軸の上を見る`), why: whyAxis(v), fresh: true });
    /* 解く手は、同じまとまりの中に足す */
    const inner: Builder = Object.create(b) as Builder;
    inner.group = () => inner;
    E.solve(inner, { fold: 'x', quiz: false });
    b.step(ctr(`"点"${pMxy(p)}`), { label: '点を打つ', desc: `$${v}$ 軸の上の点 $${pMxy(p)}$`, fig: C.scene([...more, ...C.dot(key, { hot: true })], `${v} 軸の上の点 ${alt(pMxy(p))}`), fresh: true });
  };
  one('x', X, 'px', [], choose('$x$ 軸との交点を求めるには、どうする？', '$y$ に $0$ を入れる', [['$x$ に $0$ を入れる', '$x$ 軸の上の点は、上にも下にも動いていない。$0$ なのは、どちらの座標かな'], ['$x$ と $y$ の、どちらにも $0$ を入れる', 'それは原点。直線が原点を通るとはかぎらないよ'], ['$y=1$ を入れる', '$x$ 軸の上の点の、$y$ 座標はいくつかな']]));
  if (zero) {
    const p = C.o.pts!.p2.p;
    b.add([ctr(`x=${nMx(p[0])}" のとき "y=${nMx(p[1])}`), ctr(`"点"${pPen(p)}`)], {
      label: 'もう1つの点をとる',
      goal: '原点のほかに、もう1つの点を見つける',
      desc: `この直線は原点を通るので、$y$ 軸との交点も原点。$x=${nMx(p[0])}$ を入れて、もう1点を求める`,
      fig: C.scene([...C.dot('px'), ...C.dot('p2', { hot: true })], `点 ${alt(pMxy(p))}`),
      why: why('なぜ、もう1つ点がいるの？', '1つの点を通る直線は、何本もある。**2つの点**があれば、1本に決まる。', [{ fig: C.scene([...C.fan(X, l.a), ...C.dot('px')], '原点を通る直線が何本もある'), note: '原点だけでは、どの直線か分からない' }]),
      fresh: true,
    });
  } else one('y', Y, 'py', C.dot('px'), choose('つぎに、$y$ 軸との交点を求めるには？', '$x$ に $0$ を入れる', [['$y$ に $0$ を入れる', 'それは、$x$ 軸との交点だよ'], ['$x$ 軸との交点の、$x$ と $y$ を入れかえる', '式に入れて、計算して求めよう']]));
  b.add(ctr(std), {
    label: '直線をひく',
    goal: '2つの点を通る直線をひく',
    desc: `2点 $${pMxy(X)}$、$${pMxy(zero ? C.o.pts!.p2.p : Y)}$ を通る直線が、$${std}$ のグラフ`,
    fig: C.scene([...C.line('f', { name: std }), ...C.dot('px'), ...(zero ? C.dot('p2') : C.dot('py'))], `${alt(std)} のグラフ`),
    why: whyDots(std, l),
    fresh: true,
  });
}
/** 方程式が成り立つことの、たしかめ文。2×3+3×0=6 */
export function fits(e: Eqn, p: Pt): string {
  const L = sideAt(e.L, p),
    s = plug(e, p);
  if (e.form === 'y') return `$x=${nMx(p[0])}$ のとき、$y=${subLine(e.ln, p[0])}$`;
  if (e.R.every((t) => !Object.keys(t.m).length)) return `$${s}$`;
  return `左辺も右辺も $${nMx(L)}$`;
}
export const eqgMod: Mod<Eqg> = {
  kind: {
    k: 'eqg',
    name: '方程式のグラフ',
    group: '方程式のグラフと交点',
    sub: '2x＋3y＝6、y＝3、4x＝8 など',
    form: '方程式 {0} のグラフをかく\nかき方：{a}',
    f: [{ name: '方程式', ...EQ }],
    o: [
      {
        name: 'かき方',
        items: [
          { v: 'form', t: 'y について解く' },
          { v: 'cut', t: '軸との交点から' },
        ],
      },
    ],
    ex: [vals('eqg', ['2x+3y=6'], ['form']), vals('eqg', ['3x-4y=12'], ['cut']), vals('eqg', ['2y-8=0'], ['form']), vals('eqg', ['4x=8'], ['form']), vals('eqg', ['x-2y=3'], ['form'])],
    note: '「＝」のある形で入れる。$y=3$ や $4x=8$ もよい',
  },
  read: (v) => ({ k: 'eqg', e: rEqn(v.f[0], '方程式'), how: rOpt(v, 0, ['form', 'cut'] as const) }),
  text: (q) => `方程式 ${alt(eqMx(q.e)).replace(/(\d+)分の(\d*[xy]?)/g, '$2/$1')} のグラフ`,
  ask: (q) => ({ text: '次の方程式のグラフをかこう。', lines: [ctr(eqMx(q.e))] }),
  start: () => '方程式のグラフをかく',
  solve({ e, how }) {
    const l = e.ln,
      b = steps();
    const flat = !!l.h || !l.a.n;
    const X: Pt | null = flat ? null : [qneg(qdiv(l.b, l.a)), Q0];
    let C: Cvs;
    if (flat) C = new Cvs({ pts: straightPts(l), lines: { f: l } });
    else if (how === 'form') {
      const p = firstPt(l),
        q = nextPt(l, p);
      C = new Cvs({ pts: { p0: { p, pen: p[0].n ? 'e' : 'd' }, p1: { p: q, pen: 'e' } }, lines: { f: l }, stairs: { s: { from: p, to: q } }, see: [xy(pt(0, l.b))] });
    } else {
      const x = l.a.d === 1 ? Q(l.a.n > 4 || l.a.n < -4 ? 1 : 2) : Q(l.a.d);
      C = new Cvs({ pts: { px: { p: X! }, ...(l.b.n ? { py: { p: pt(0, l.b), pen: 'd' as const } } : { p2: { p: [x, yAt(l, x)] as Pt } }) }, lines: { f: l } });
    }
    b.start(ctr(eqMx(e)), {
      label: '問題の方程式',
      goal: '方程式のグラフをかく',
      desc: flat ? '文字が1つしかない方程式。これも、座標平面では直線になる' : how === 'form' ? '$y=ax+b$ の形になおせば、傾きと切片でかける' : '直線は、2つの点が分かればかける。$x$ 軸、$y$ 軸と交わる点を求めよう',
      fig: C.scene([], 'まだ何もかいていない座標平面'),
      why: why('方程式のグラフって、何？', `$${eqMx(e)}$ に合う $x$ と $y$ の組は、たくさんある。それを点にして、**ぜんぶ集めたもの**が、方程式のグラフ。`, [{ text: `連立方程式で習ったように、文字が2つの方程式の解は、1つには決まらない。その解を、図で見えるようにしたもの。` }]),
    });
    if (flat) straight(b, e, C, ['q0', 'q1', 'q2']);
    else if (how === 'form') byForm(b, e, C);
    else byCut(b, e, C);
    const t = flat ? null : how === 'form' ? nextPt(l, firstPt(l)) : null;
    return b.done(finish(e, t, X));
  },
};
const eqPt = (p: Pt, q: Pt): boolean => qeq(p[0], q[0]) && qeq(p[1], q[1]);
function finish(e: Eqn, t: Pt | null, X: Pt | null): Omit<KitSolution, 'S' | 'G'> {
  const l = e.ln;
  if (l.h) return { answer: `$${lnMx(l)}$（${along('y', l.h)}）`, check: `直線の上の点は、どれも $x$ 座標が $${nMx(l.h)}$。もとの式に合っている！`, doneGoal: 'グラフがかけた！' };
  if (!l.a.n) return { answer: `$${lnMx(l)}$（${along('x', l.b)}）`, check: `直線の上の点は、どれも $y$ 座標が $${nMx(l.b)}$。もとの式に合っている！`, doneGoal: 'グラフがかけた！' };
  if (t) return { answer: `2点 $${pMxy(firstPt(l))}$、$${pMxy(t)}$ を通る直線`, check: `点 $${pMxy(t)}$ を、もとの方程式に入れると、${fits(e, t)}。ちゃんと成り立つ！`, doneGoal: 'グラフがかけた！' };
  const p = firstPt(l),
    q = l.b.n && same(p, l) ? nextPt(l, p) : p;
  return { answer: l.b.n ? `2点 $${pMxy(X!)}$、$${pMxy(pt(0, l.b))}$ を通る直線` : `原点を通る、傾き $${nMx(l.a)}$ の直線`, check: `${X && !eqPt(q, X) && !eqPt(q, pt(0, l.b)) ? 'グラフの上のほかの点でも確かめる。' : 'もとの方程式で確かめる。'}点 $${pMxy(q)}$ を入れると、${fits(e, q)}。ちゃんと成り立つ！`, doneGoal: 'グラフがかけた！' };
}
const same = (p: Pt, l: Ln): boolean => !p[0].n && qeq(p[1], l.b);

/* ---- 軸との交点（axis） ---- */

interface Axis {
  k: 'axis';
  e: Eqn;
  w: 'x' | 'y';
}
/** 交点は、直線の上にも、軸の上にもある */
const whyBoth = (w: 'x' | 'y', o: 'x' | 'y', e: Eqn): Why =>
  why(`なぜ、${o}＝0 を直線の式に入れるの？`, `交点は、直線と $${w}$ 軸の**両方の上**にある。だから、直線の式と $${o}=0$ の、どちらにも合う。`, [{ lines: [ctr(eqMx(e)), ctr(`#${o === 'y' ? 'c' : 'b'}{${o}=0}`)], note: 'この2つを組にした、連立方程式を解くのと同じ' }]);
/** 直線 e と w 軸との交点。C には、交点 X を登録しておく。base は、図にいつも出しておく部品 */
export function axisSteps(b: Builder, e: Eqn, w: 'x' | 'y', C: Cvs, base: () => El[]): void {
  const o = w === 'x' ? 'y' : 'x',
    l = e.ln,
    p = C.o.pts!.X.p,
    val = w === 'x' ? p[0] : p[1];
  b.add(ctr(`#${o === 'y' ? 'c' : 'b'}{${o}=0}`), {
    label: '軸の上の点の特ちょう',
    goal: `${w} 軸の上の点に、いつも言えることを考える`,
    desc: `$${w}$ 軸の上の点は、どこでも $${o}$ 座標が $0$`,
    fig: C.scene([axisHot(C.g, w), ...base(), ...C.dot('X', { v: '"？"', hot: true })], `${w} 軸と直線が交わる所`),
    why: whyAxis(w),
    fresh: true,
    quiz: choose(`$${w}$ 軸との交点を求めるには、式に何を入れる？`, `$${o}=0$`, [
      [`$${w}=0$`, `$${w}$ 軸の上の点を、1つ思いうかべよう。$0$ なのは、どちらの座標かな`],
      ['$x=0$ と $y=0$ の両方', 'それは原点。直線が原点を通るとはかぎらないよ'],
      [`$${o}=1$`, `$${w}$ 軸の上の点の $${o}$ 座標は、いくつかな`],
    ]),
  });
  const fig = C.scene([axisHot(C.g, w), ...base(), ...C.dot('X', { hot: true })], `交点 ${alt(pMxy(p))}`);
  const L = e.L.filter((t) => !(o in t.m)),
    R = e.R.filter((t) => !(o in t.m));
  const ready = L.length === 1 && w in L[0].m && qeq(L[0].c, Q1) && R.length <= 1 && !R.some((t) => w in t.m);
  const zeroed = (): string => {
    const s = (its: Eqn['L']): string =>
      its.map((t, i) => (o in t.m ? `${t.c.n < 0 ? '-' : i ? '+' : ''}${qeq(t.c, Q1) || qeq(t.c, Q(-1)) ? '' : `${nMx(t.c.n < 0 ? qneg(t.c) : t.c)}×`}#${o === 'y' ? 'c' : 'b'}{0}` : i ? sMxT(t) : plainMx([t]))).join('');
    return `${s(e.L)}=${s(e.R)}`;
  };
  const flat = (s: string): string => s.replace(/&[a-z]?@?[\w-]*\{([^{}]*)\}/g, '$1').replace(/#[a-g]\{([^{}]*)\}/g, '$1');
  if (ready) {
    const two = flat(zeroed()) !== `${w}=${nMx(val)}`;
    b.group({ label: `${o} に 0 を入れる`, goal: `${o}＝0 を入れて、${w} の値を求める`, desc: `$${o}$ の項が消えて、$${w}=${nMx(val)}$。${w === 'y' ? '切片と同じ数' : ''}`.replace(/。$/, ''), quiz: choose(`$${o}=0$ を入れると、$${w}$ は？`, `$${w}=${nMx(val)}$`, [[`$${w}=${nMx(qneg(val))}$`, '符号を、たしかめよう'], [`$${w}=0$`, `$0$ なのは $${o}$ のほうだよ`], [`$${w}=${nMx(qadd(val, l.h ? Q1 : l.a))}$`, `$${o}$ に $0$ を入れて、計算しよう`]]) });
    if (two) b.step(ctr(zeroed()), { label: '代入する', desc: `$${o}$ の所に $0$ を入れる`, why: whyBoth(w, o, e), fresh: true });
    b.step(eq(w, nMx(val)), { label: two ? '0 の項をなくす' : `${o} に 0 を入れる`, desc: `$${o}$ の項が消えて、$${w}=${nMx(val)}$。${w === 'y' ? '切片と同じ数' : ''}`.replace(/。$/, ''), fig, fresh: true, ...(two ? {} : { why: whyBoth(w, o, e) }) });
  } else {
    const mk = (): LinEq => new LinEq(plainMx(L), plainMx(R), { v: w });
    const E = mk();
    b.group({ label: `${o} に 0 を入れる`, goal: `${o}＝0 を式に入れて、${w} だけの式にする`, desc: `$${o}$ が消えて、$${w}$ だけの方程式になる` });
    b.step(ctr(zeroed()), { label: '代入する', desc: `$${o}$ の所に $0$ を入れる`, why: whyBoth(w, o, e), fresh: true });
    /* 「0＝−3x−3」のように、もう 0 の項が片づいているときは、同じ式をくり返さない */
    if (flat(zeroed()) !== `${plainMx(L) || '0'}=${plainMx(R) || '0'}`) b.step(E.line(), { label: '0 の項をなくす', desc: '$0$ に何をかけても $0$' });
    solveFig(b, E, mk, { label: `${w} の値を求める`, goal: `方程式を解いて、${w} 座標を求める`, fig });
  }
}
/** 直線と軸との交点。無いとき（平行・重なる）は、わけを言って断る */
function axisPt(e: Eqn, w: 'x' | 'y'): Pt {
  const l = e.ln;
  if (w === 'x' ? !l.h && !l.a.n : !!l.h) {
    const k = l.h ?? l.b;
    throw new UserError(k.n ? `この直線は ${w} 軸に平行なので、${w} 軸とは交わりません。もう一方の軸をえらんでください` : `この直線は ${w} 軸そのものです。交点は1つに決まりません。ちがう式にしてください`);
  }
  return l.h ? [l.h, Q0] : w === 'x' ? [qneg(qdiv(l.b, l.a)), Q0] : [Q0, l.b];
}
export const axisMod: Mod<Axis> = {
  kind: {
    k: 'axis',
    name: '軸との交点',
    group: '方程式のグラフと交点',
    sub: 'x 軸・y 軸と交わる点の座標',
    form: '直線 {0} と\n{a} の\n交点の座標',
    f: [{ name: '直線の式', ...EQ }],
    o: [
      {
        name: 'どちらの軸',
        items: [
          { v: 'x', t: 'x 軸' },
          { v: 'y', t: 'y 軸' },
        ],
      },
    ],
    ex: [vals('axis', ['y=2x-6'], ['x']), vals('axis', ['3x+2y=12'], ['y']), vals('axis', ['y=-3x+4'], ['x'])],
  },
  read(v) {
    const e = rEqn(v.f[0], '直線の式'),
      w = rOpt(v, 0, ['x', 'y'] as const);
    axisPt(e, w);
    return { k: 'axis', e, w };
  },
  text: (q) => `直線 ${alt(eqMx(q.e)).replace(/(\d+)分の(\d*[xy]?)/g, '$2/$1')} と ${q.w} 軸の交点`,
  ask: (q) => ({ text: `直線 $${eqMx(q.e)}$ と $${q.w}$ 軸との交点の座標を求めよう。` }),
  start: (q) => `${q.w} 軸との交点の座標を求める`,
  solve({ e, w }) {
    const l = e.ln,
      o = w === 'x' ? 'y' : 'x';
    const p = axisPt(e, w);
    const C = new Cvs({ pts: { X: { p } }, lines: { f: l } });
    const b = steps();
    b.start(ctr(eqMx(e)), {
      label: '直線の式',
      goal: `${w} 軸との交点の座標を求める`,
      desc: `直線が $${w}$ 軸とぶつかる所を、計算で求める`,
      fig: C.scene(C.line('f'), `${alt(eqMx(e))} の直線`),
    });
    axisSteps(b, e, w, C, () => C.line('f'));
    const val = w === 'x' ? p[0] : p[1];
    b.add(ctr(`"交点"${pPen(p)}`), {
      label: '座標で答える',
      goal: 'x 座標と y 座標を、組にして書く',
      desc: `$${w}=${nMx(val)}$、$${o}=0$ なので、点 $${pMxy(p)}$`,
      fig: C.scene([...C.line('f'), ...C.dot('X')], `交点 ${alt(pMxy(p))}`),
      fresh: true,
      quiz: choose('交点の座標は、どれ？', `$${pMxy(p)}$`, [
        val.n !== 0 && [`$${pMxy([p[1], p[0]])}$`, `それは $${o}$ 軸の上の点だよ`],
        val.n !== 0 && [`$${pMxy([qneg(p[0]), qneg(p[1])])}$`, '符号を、たしかめよう'],
        [`$${pMxy(w === 'x' ? [p[0], Q1] : [Q1, p[1]])}$`, `$${w}$ 軸の上なら、$${o}$ 座標はいくつかな`],
      ]),
    });
    return b.done({ answer: `$${pMxy(p)}$`, check: `点 $${pMxy(p)}$ をもとの式に入れると、${fits(e, p)}${e.form === 'y' ? `。$y$ 座標と同じになる` : '。ちゃんと成り立つ'}！`, doneGoal: '軸との交点が分かった！' });
  },
};
const sMxT = (t: Eqn['L'][number]): string => {
  const s = plainMx([t]);
  return s.startsWith('-') ? s : `+${s}`;
};

/* ---- 軸の上で交わる直線（axp） ---- */

interface Axp {
  k: 'axp';
  e: Eqn;
  w: 'x' | 'y';
  p: Pt;
}
export const axpMod: Mod<Axp> = {
  kind: {
    k: 'axp',
    name: '軸の上で交わる直線',
    group: '直線の応用',
    sub: 'ある直線と x 軸の上で交わる',
    form: '直線 {0} と\n{a} の上で交わり、\n点（{1}，{2}）を通る直線の式',
    f: [
      { name: '直線の式', ...EQ },
      { name: '点の x 座標', ...NUM },
      { name: '点の y 座標', ...NUM },
    ],
    o: [
      {
        name: 'どちらの軸',
        items: [
          { v: 'x', t: 'x 軸' },
          { v: 'y', t: 'y 軸' },
        ],
      },
    ],
    ex: [vals('axp', ['y=-2x+6', 1, '-4'], ['x']), vals('axp', ['y=3x-2', 4, 6], ['y']), vals('axp', ['x+2y=4', '-2', '-3'], ['x'])],
  },
  read(v) {
    const e = rEqn(v.f[0], '直線の式'),
      w = rOpt(v, 0, ['x', 'y'] as const),
      p = rPt(v, 1),
      X = axisPt(e, w);
    if (eqPt(X, p)) throw new UserError(`点 ${tPt(p)} は、${w} 軸との交点そのものです。直線が1本に決まらないので、ちがう点にしてください`);
    if (isOn(e.ln, p)) throw new UserError(`点 ${tPt(p)} は、もとの直線の上にあります。同じ直線になってしまうので、ちがう点にしてください`);
    if (X[0].d > 20 || X[1].d > 20 || Math.abs(qnum(X[0])) > 60 || Math.abs(qnum(X[1])) > 60) throw new UserError('軸との交点が、図にかきにくい数になります。式を見直してください');
    const l = through(X, p);
    if (!l.h && (l.a.d > 60 || l.b.d > 60 || Math.abs(qnum(l.b)) > 1000)) throw new UserError('答えの式が、こみいった数になります。点や式を見直してください');
    return { k: 'axp', e, w, p };
  },
  text: (q) => `${alt(eqMx(q.e))} と ${q.w} 軸の上で交わり、点${tPt(q.p)} を通る直線`.replace(/(\d+)分の(\d*[xy]?)/g, '$2/$1'),
  ask: (q) => ({ text: `直線 $${eqMx(q.e)}$ と $${q.w}$ 軸の上で交わり、点 $${pMxy(q.p)}$ を通る直線の式を求めよう。` }),
  start: () => '条件に合う直線の式を求める',
  solve({ e, w, p }) {
    const X = axisPt(e, w),
      l = through(X, p),
      flat = !!l.h || !l.a.n,
      /* 点の名前は、軸の上の点が X、もう1つが P。x の小さい順 */
      [A, B] = qnum(X[0]) < qnum(p[0]) || (!!l.h && qnum(X[1]) < qnum(p[1])) ? ['X', 'P'] : ['P', 'X'],
      key = flat ? 'P' : easier([['X', X], ['P', p]], l.a);
    const C = new Cvs({
      pts: { X: { p: X, pen: X[0].n ? 'e' : 'd', by: 'f' }, P: { p, by: 'f' }, ...(!flat && X[0].n && p[0].n ? { b0: { p: pt(0, l.b), pen: 'd' as const, v: nMx(l.b), soft: true } } : {}) },
      lines: { f: l, m: e.ln },
      ...(flat ? {} : { stairs: { s: { from: A === 'X' ? X : p, to: B === 'X' ? X : p } }, guides: [key] }),
      see: [e.ln.h ? xy([e.ln.h, Q0]) : xy(pt(0, e.ln.b))].filter((z) => Math.abs(z[1]) <= 14),
    });
    const other = (): El[] => C.line('m', { pen: 'g', w: 2.2, name: '"もとの直線"', low: true }),
      dots = (): El[] => [...C.dot('X'), ...C.dot('P')];
    const b = steps();
    b.start([ctr(`"直線 "${eqMx(e)}`), ctr(`"と、"${w}" 軸の上で交わる"`), ctr(`"点"${pPen(p)}"を通る"`)], {
      label: '分かっていること',
      goal: '条件に合う直線の式を求める',
      desc: `灰色が、もとの直線。これが $${w}$ 軸とぶつかる所を、求める直線も通る`,
      fig: C.scene([...other(), ...C.dot('P', { hot: true })], `${alt(eqMx(e))} の直線と、点 ${alt(pMxy(p))}`),
    });
    b.add(say(`もとの直線も、求める直線も、**$${w}$ 軸の同じ点**を通る`), {
      label: '通る点をもう1つさがす',
      goal: 'あと1つ、どの点を通るかを考える',
      desc: `$${w}$ 軸の上で交わる、ということは、$${w}$ 軸との交点が同じ。その点が分かれば、2点を通る直線になる`,
      fig: C.scene([axisHot(C.g, w), ...other(), ...C.dot('P'), ...C.dot('X', { v: '"？"', hot: true })], `もとの直線と ${w} 軸の交点`),
      why: why('なぜ、軸との交点を求めるの？', `点 $${pMxy(p)}$ だけでは、直線は1本に決まらない。**もう1つの点**が分かれば、1本に決まる。`, [
        {
          play: [
            C.scene([...other(), ...C.fan(p, flat ? undefined : l.a), ...C.dot('P', { hot: true })], '1つの点を通る直線は、何本もある'),
            C.scene([...other(), ...C.line('f'), ...C.dot('P'), ...C.dot('X', { v: '"？"', hot: true })], `${w} 軸との交点も通るのは、1本だけ`),
          ],
          note: `もとの直線と $${w}$ 軸の交点も通るのは、1本だけ`,
          ms: 1300,
        },
      ]),
      fresh: true,
      quiz: choose('直線の式を求めるために、はじめに何を求める？', `もとの直線と、$${w}$ 軸との交点`, [
        [`もとの直線と、$${w === 'x' ? 'y' : 'x'}$ 軸との交点`, '問題文の「○軸の上で交わる」を、もう一度見よう'],
        ['もとの直線に平行な直線', '「平行」とは書いていないよ。同じなのは、軸の上の点'],
        [`もとの直線の傾き`, '2本の直線は交わっている。傾きは、同じではないよ'],
      ]),
    });
    axisSteps(b, e, w, C, () => [...other(), ...C.dot('P')]);
    if (flat) quickLn(b, l, C, { who: '求める直線', A, B, f: 'f', st: 's', base: other, goal: `2点 $${pMxy(X)}$、$${pMxy(p)}$ を通る直線の式を求める` });
    else {
      const a = findSlope(b, C, { A, B, base: other });
      findB(b, l, easier([['X', X], ['P', p]], a), C, {
        base: () => [...other(), ...dots()],
        askForm: false,
        whyForm: why('あと、何を求めればいいの？', '直線の式 $y=ax+b$ で、分からない数は $a$ と $b$ の2つ。$a$ が決まったので、**残りは $b$ だけ**。', [{ text: 'どちらの点も、この直線の上にある。計算しやすいほうの点を、代入すればよい。' }]),
      });
    }
    return b.done({
      answer: `$${lnMx(l)}$`,
      check: `点 $${pMxy(X)}$ は、${fits(e, X)}。もとの直線の上にある。求めた直線も、点 $${pMxy(X)}$ と $${pMxy(p)}$ を通る。$${w}$ 軸の上で交わっている！`,
      doneGoal: '条件に合う直線が見つかった！',
    });
  },
};

/* ---- グラフが点を通るときの a（pass） ---- */

interface Pass {
  k: 'pass';
  s: string;
  /** 左辺 − 右辺 */
  f: Poly;
  L: Poly;
  R: Poly;
  p: Pt;
  a: Rat;
  l: Ln;
}
/** a をふくむ式に、x と y の値を入れる → a の一次式 [a の係数, 数] */
export function atPt(f: Poly, p: Pt): [Rat, Rat] {
  let k = Q0,
    c = Q0;
  for (const t of f) {
    const v = qmul(t.c, qmul(t.m.x ? p[0] : Q1, t.m.y ? p[1] : Q1));
    if (t.m.a) k = qadd(k, v);
    else c = qadd(c, v);
  }
  return [k, c];
}
/** a に数を入れた直線（直線にならなければ null） */
export function lineAt(f: Poly, a: Rat): Ln | null {
  let A = Q0,
    B = Q0,
    C = Q0;
  for (const t of f) {
    const v = t.m.a ? qmul(t.c, a) : t.c;
    if (t.m.x) A = qadd(A, v);
    else if (t.m.y) B = qadd(B, v);
    else C = qadd(C, v);
  }
  if (B.n) return ln(qneg(qdiv(A, B)), qneg(qdiv(C, B)));
  return A.n ? vert(qneg(qdiv(C, A))) : null;
}
/** a をふくむ直線の式を読む */
export function rWithA(a: Parameters<typeof rSides>[0], name: string): { s: string; L: Poly; R: Poly; f: Poly } {
  const [l, r] = rSides(a, name),
    /* 打った式と同じ見た目になるように、x の項・y の項・数の順にならべる */
    rank = (t: Poly[number]): number => (t.m.x ? 0 : t.m.y ? 1 : 2) * 2 + (t.m.a ? 0 : 1),
    sorted = (q: Poly): Poly => [...q].sort((u, v) => rank(u) - rank(v)),
    L = sorted(toPoly(rExpr(l, `${name}の左辺`, { vars: 'xya' }))),
    R = sorted(toPoly(rExpr(r, `${name}の右辺`, { vars: 'xya' }))),
    f = psub(L, R);
  for (const t of f) {
    if ((t.m.x ?? 0) + (t.m.y ?? 0) > 1 || (t.m.a ?? 0) > 1) throw new UserError(`${name}に、x や y や a の2乗、xy などがあります。2x＋ay＝8 のような式を入れてください`);
    if (Math.abs(qnum(t.c)) > 200 || t.c.d > 12) throw new UserError(`${name}の数が大きすぎます。もう少し小さい数にしてください`);
  }
  if (!f.some((t) => t.m.x || t.m.y)) throw new UserError(`${name}に x も y もありません。直線の式を入れてください`);
  const s = nodesStr(a);
  if (mWidth(mx(s)) > 15) throw new UserError(`${name}が長すぎます。整理してから入れてください`);
  return { s, L, R, f };
}

/** a をふくむ辺に、点を代入した記法（2×1+a×3） */
export function plugA(f: Poly, p: Pt, pens: boolean = true): string {
  if (!f.length) return '0';
  const X = (v: Rat): string => (pens ? `#b{${pMx(v)}}` : pMx(v)),
    Y = (v: Rat): string => (pens ? `#c{${pMx(v)}}` : pMx(v));
  /* 打った順ではなく、x の項・y の項・数の順。式の形は同じ */
  return f
    .map((t, i) => {
      const v = t.m.x ? X(p[0]) : t.m.y ? Y(p[1]) : '',
        neg = t.c.n < 0,
        c = neg ? qneg(t.c) : t.c,
        num = `${qeq(c, Q1) && (v || t.m.a) ? '' : nMx(c)}${t.m.a ? 'a' : ''}`;
      const body = v ? (num ? `${num}×${v}` : (neg || i ? v : v.replace(/\((-[^()]*)\)/, '$1'))) : num;
      return `${neg ? '-' : i ? '+' : ''}${body}`;
    })
    .join('');
}
/** 計算したあとの、a の一次式 */
export function evalA(f: Poly, p: Pt): string {
  const parts: string[] = [];
  for (const t of f) {
    const v = qmul(t.c, qmul(t.m.x ? p[0] : Q1, t.m.y ? p[1] : Q1));
    if (!v.n) continue;
    parts.push(t.m.a ? coefMx(v, 'a', !parts.length) : parts.length ? sMx(v) : nMx(v));
  }
  return parts.join('') || '0';
}
/** 点を代入して、a を求める2まとまり。fig0 は代入したとき、fig1 は a が決まったときの図 */
export function solveA(b: Builder, L: Poly, R: Poly, p: Pt, o: { fig0?: ReturnType<Cvs['scene']>; fig1: ReturnType<Cvs['scene']>; what: string; why?: Why; label?: string }): Rat {
  const mk = (): LinEq => new LinEq(evalA(L, p), evalA(R, p), { v: 'a' });
  const E = mk();
  const ok = `$${plugA(L, p, false)}=${plugA(R, p, false)}$`,
    rev: Pt = [p[1], p[0]],
    s1 = `${plugA(L, p)}=${plugA(R, p)}`,
    s2 = `${evalA(L, p)}=${evalA(R, p)}`;
  const minus = (f: Poly): Poly => f.map((t) => (t.m.a ? { ...t, c: qneg(t.c) } : t));
  const root = (q: Pt, l: Poly, r: Poly): Rat | null => {
    const [k, c] = atPt(psub(l, r), q);
    return k.n ? qneg(qdiv(c, k)) : null;
  };
  const a0 = root(p, L, R),
    alike = (q: Pt, l: Poly, r: Poly): boolean => {
      const z = root(q, l, r);
      return !!z && !!a0 && qeq(z, a0);
    };
  b.group({
    label: o.label ?? '点の座標を代入する',
    goal: `${o.what}を通ることを、式にする`,
    desc: `$x$ に $#b{${nMx(p[0])}}$、$y$ に $#c{${nMx(p[1])}}$ を入れる。文字は $a$ だけになる`,
    quiz: choose('点の座標を代入した式は、どれ？', ok, [
      /* 解がたまたま同じになるものは、まちがいとは言えないので出さない */
      !qeq(p[0], p[1]) && !alike(rev, L, R) && [`$${plugA(L, rev, false)}=${plugA(R, rev, false)}$`, '$x$ と $y$ が逆になっていないかな'],
      !alike(p, minus(L), minus(R)) && [`$${plugA(minus(L), p, false)}=${plugA(minus(R), p, false)}$`, '$a$ のつく項の符号を、たしかめよう'],
    ]),
  });
  /* a×1＋0＝1 のように、計算しただけで「a＝1」になるときは、方程式を解く手が無い。その行で終わりの図を見せる */
  const more = s1.replace(/#[bc]\{([^{}]*)\}/g, '$1') !== s2,
    over = !countSteps(mk());
  b.step(ctr(s1), { label: '代入する', desc: `$x$ に $#b{${nMx(p[0])}}$、$y$ に $#c{${nMx(p[1])}}$ を入れる`, ...(over && !more ? { fig: o.fig1 } : o.fig0 ? { fig: o.fig0 } : {}), why: o.why ?? whySub(p), fresh: true });
  if (more) b.step(E.line(), over ? { label: '計算する', desc: `かけ算をすると、$a$ の値が出る`, fig: o.fig1 } : { label: '計算する', desc: 'かけ算をして、$a$ の方程式にする' });
  if (over) return E.root!;
  return solveFig(b, E, mk, { label: 'a の値を求める', goal: '方程式を解いて、a の値を求める', fig: o.fig1 });
}
export const passMod: Mod<Pass> = {
  kind: {
    k: 'pass',
    name: '点を通るときの a',
    group: '方程式のグラフと交点',
    sub: '2x＋ay＝8 が点を通る',
    form: '方程式 {0} のグラフが\n点（{1}，{2}）を通るときの\na の値',
    f: [
      { name: '方程式', keys: ['x', 'y', 'a', '=', 'frac'], ops: '+-.', size: 'l' },
      { name: '点の x 座標', ...NUM },
      { name: '点の y 座標', ...NUM },
    ],
    ex: [vals('pass', ['2x+ay=8', 1, 3]), vals('pass', ['ax-2y=4', 2, '-5']), vals('pass', ['y=ax+3', '-2', 7])],
    note: '分からない数は、$a$ と書く。$y=2x+b$ の $b$ も、$a$ にして入れる',
  },
  read(v) {
    const q = rWithA(v.f[0], '方程式'),
      p = rPt(v, 1);
    if (!q.f.some((t) => t.m.a)) throw new UserError('方程式に a がありません。分からない数の所を a にしてください');
    const [k, c] = atPt(q.f, p);
    if (!k.n) throw new UserError(c.n ? '点の座標を入れると、a の項が消えてしまいます。a がどんな数でも、この点は通りません' : '点の座標を入れると、a の項が消えてしまいます。a がどんな数でも、この点を通ります');
    const a = qneg(qdiv(c, k)),
      l = lineAt(q.f, a);
    if (!l) throw new UserError('この点を通るようにすると、x も y も消えて、直線になりません。数を見直してください');
    if (a.d > 60 || l.a.d > 60 || l.b.d > 60) throw new UserError('答えが、こみいった分数になります。数を見直してください');
    return { k: 'pass', ...q, p, a, l };
  },
  text: (q) => `${alt(q.s).replace(/(\d+)分の(\d*[xya]?)/g, '$2/$1')} が点${tPt(q.p)} を通るときの a`,
  ask: (q) => ({ text: `方程式 $${q.s}$ のグラフが、点 $${pMxy(q.p)}$ を通る。$a$ の値を求めよう。` }),
  start: () => 'a の値を求める',
  solve(q) {
    const { p, a, l, f } = q,
      b = steps(),
      C = new Cvs({ pts: { P: { p } }, lines: { f: l }, guides: ['P'] });
    /* a がほかの数だと、点を通らない。その直線を、うすく見せる */
    const others = (): El[] => [Q(-2), Q(3), Q(1), Q(-4), Q(5)]
      .filter((k) => !qeq(k, a))
      .flatMap((k, i) => {
        const m = lineAt(f, k);
        return m && !isOn(m, p) && i < 4 ? C.line(`o${i}`, { ln: m, pen: 'g', w: 1.6, dash: true, o: 0.55 }) : [];
      });
    b.start([ctr(q.s), ctr(`"点"${pPen(p)}"を通る"`)], {
      label: '分かっていること',
      goal: 'a の値を求める',
      desc: '$a$ の値によって、直線は変わる。赤い点を通るときの $a$ を求めよう',
      fig: C.scene([...others(), ...C.dot('P', { hot: true })], `a の値がちがう、いくつかの直線と、点 ${alt(pMxy(p))}`),
    });
    solveA(b, q.L, q.R, p, { fig0: C.scene([...others(), ...C.guide('P'), ...C.dot('P', { hot: true })], `点 ${alt(pMxy(p))}`), fig1: C.scene([...C.line('f'), ...C.dot('P', { hot: true })], `点 ${alt(pMxy(p))} を通る直線`), what: `点 $${pMxy(p)}$ ` });
    const sub = (g: Poly): Rat => qadd(qmul(atPt(g, p)[0], a), atPt(g, p)[1]);
    return b.done({ answer: `$a=${nMx(a)}$`, check: `$a=${nMx(a)}$ のとき、$x=${nMx(p[0])}$、$y=${nMx(p[1])}$ を入れると、左辺は $${nMx(sub(q.L))}$、右辺は $${nMx(sub(q.R))}$。等しくなった！`, doneGoal: 'a の値が分かった！' });
  },
};
