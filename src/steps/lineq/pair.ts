/* 2つの点から直線の式を求める。
 *   two  … 2点を通る直線（傾きから・連立方程式）
 *   vt   … x と y の値の組が2つ（一次関数の言い方）
 *   read … グラフを見て、式を求める */
import { Q, Q1, qdiv, qeq, qneg, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { choose, steps, why, type Builder } from '../../kit/build.ts';
import { ctr, eq, say } from '../../kit/line.ts';
import { Simul } from '../../kit/simul.ts';
import type { KitSolution } from '../../kit/theme.ts';
import { rInt, rOpt, vals } from '../../kit/vals.ts';
import { coefMx, nMx, pMx, qnum, sMx } from '../../math/num.ts';
import { Cvs, NUM, abPen, along, alt, axPen, lnMx, pMxy, pPen, pt, rPt, same, tPt, through, updn, xy, type Ln, type Mod, type Pt } from './base.ts';
import { easier, findB, findSlope, writeLn } from './hands.ts';
import { checkP, okLn, tryPt } from './one.ts';
import { whyAB, whyBothAB, whyCorner, whyHoriz, whySlope, whyVert } from './whys.ts';

type How = 's' | 'e';
interface Two {
  k: 'two' | 'vt';
  p: Pt;
  q: Pt;
  how: How;
}
/** x の小さいほうを先に */
const order = (p: Pt, q: Pt): [Pt, Pt] => (qnum(p[0]) <= qnum(q[0]) ? [p, q] : [q, p]);

function solveTwo(t: Two): KitSolution {
  const { p, q, how } = t,
    vt = t.k === 'vt',
    l = through(p, q),
    b = steps();
  const [L, R] = order(p, q),
    /* 点の名前は、問題に書いた順（A が先） */
    nm = (z: Pt): string => (vt ? '' : z === p ? 'A' : 'B');
  const onAxis = !L[0].n || !R[0].n;
  const C = new Cvs({
    pts: { L: { p: L, name: nm(L) }, R: { p: R, name: nm(R) }, ...(!onAxis && !l.h && l.a.n ? { b0: { p: pt(0, l.b), pen: 'd' as const, v: nMx(l.b), soft: true } } : {}) },
    lines: { f: l },
    ...(l.h || !l.a.n ? {} : { stairs: { s: { from: L, to: R } }, guides: [easier([['L', L], ['R', R]], l.a)] }),
  });
  const both = [...C.dot('L'), ...C.dot('R')];
  const value = (z: Pt): string => `x=#b{${nMx(z[0])}}" のとき "y=#c{${nMx(z[1])}}`;
  b.start(vt ? [ctr(value(p)), ctr(value(q))] : [ctr(`A${pPen(p)}`), ctr(`B${pPen(q)}`)], {
    label: '分かっていること',
    goal: '2点を通る直線の式を求める',
    desc: vt ? `$x$、$y$ の組が2つ分かっている。グラフでは、2つの点を通ることになる` : `2つの点を通る直線は、1本だけ。その式${l.h ? '' : ' $y=ax+b$ '}を求めよう`,
    fig: C.scene([...C.dot('L', { hot: true }), ...C.dot('R', { hot: true })], `2つの点 ${alt(pMxy(p))} と ${alt(pMxy(q))}`),
  });
  /* 軸に平行な直線 */
  if (l.h || !l.a.n) {
    const k = l.h ?? l.b,
      v = l.h ? 'x' : 'y';
    b.add(say(l.h ? `どちらの点も、$x$ 座標が $#b{${nMx(k)}}$` : `どちらの点も、$y$ 座標が $#c{${nMx(k)}}$`), {
      label: '2点の座標をくらべる',
      goal: '2つの点の、同じ所をさがす',
      desc: l.h ? '$x$ の増加量が $0$。$0$ でわることはできないので、傾きは求められない。たてにならんだ点' : '$y$ の増加量が $0$ なので、傾きは $0$。よこにならんだ点',
      /* 同じ数の所を、軸まで点線で見せる */
      fig: C.scene([...both, ...(l.h ? C.g.vert('kx', qnum(k), { pen: 'b', dash: true, w: 1.8 }) : C.g.horiz('kx', qnum(k), { pen: 'c', dash: true, w: 1.8 }))], `2つの点が、${l.h ? 'たて' : 'よこ'}にならんでいる`),
      why: l.h ? whyVert(k) : whyHoriz(k),
      fresh: true,
      quiz: choose('2つの点は、どんなふうにならんでいる？', l.h ? 'たてにならんでいる' : 'よこにならんでいる', [
        [l.h ? 'よこにならんでいる' : 'たてにならんでいる', '同じなのは、$x$ 座標と $y$ 座標の、どちらかな'],
        ['ななめにならんでいる', '座標に、同じ数があるよ'],
      ]),
    });
    b.add(eq(v, nMx(k)), {
      label: '直線の式を書く',
      goal: 'その直線の上の点に、いつも言えることを式にする',
      desc: `この直線の上では、どこでも $${v}=${nMx(k)}$。${along(l.h ? 'y' : 'x', k)}`,
      fig: C.scene([...C.line('f', { name: lnMx(l) }), ...both], `${alt(lnMx(l))} の直線`),
      fresh: true,
      quiz: choose('この直線の式は、どれ？', `$${lnMx(l)}$`, [
        [`$${l.h ? 'y' : 'x'}=${nMx(k)}$`, `いつも $${nMx(k)}$ なのは、$x$ と $y$ のどちらかな`],
        k.n !== 0 && [`$y=${coefMx(k, 'x')}$`, 'それは、原点を通るななめの直線だよ'],
        k.n === 0 && ['$y=x$', 'それは、原点を通るななめの直線だよ'],
        k.n !== 0 && [`$${v}=0$`, 'それは、軸と同じ直線だよ'],
      ]),
    });
    return b.done({ answer: `$${lnMx(l)}$`, check: `点 $${pMxy(p)}$ も点 $${pMxy(q)}$ も、$${v}$ 座標は $${nMx(k)}$。どちらも、式に合っている！`, doneGoal: '直線の式が求められた！' });
  }
  if (how === 'e') {
    /* 2点を代入して、a と b の連立方程式にする */
    const row = (z: Pt): string => `${z[0].n ? (qeq(z[0], Q1) ? 'a+' : qeq(z[0], Q(-1)) ? '-a+' : `${nMx(z[0])}a+`) : ''}b=${nMx(z[1])}`;
    const S = new Simul(row(p), row(q), { vars: ['a', 'b'] });
    const raw = (z: Pt, tag: string): ReturnType<typeof eq> => eq(`#c{${nMx(z[1])}}`, `a×#b{${pMx(z[0])}}+b`, '=', { tag });
    const ok = `$${nMx(p[1])}=a×${pMx(p[0])}+b$`;
    b.group({
      label: '2点を、式に代入する',
      goal: 'y＝ax＋b に2つの点を入れて、式を2つつくる',
      desc: `$y=ax+b$ の $x$ と $y$ に、点の座標を入れる`,
      quiz: choose(`$y=ax+b$ に、点 $${pMxy(p)}$ を代入すると？`, ok, [
        !qeq(p[0], p[1]) && [`$${nMx(p[0])}=a×${pMx(p[1])}+b$`, '$x$ と $y$ が逆になっていないかな'],
        p[0].n !== 0 && [`$${nMx(p[1])}=${coefMx(p[0], 'x')}+b$`, `$${nMx(p[0])}$ は $x$ の値。傾きではないよ`],
        [`$${nMx(p[1])}=a${sMx(p[0])}+b$`, '$ax$ は、$a×x$ のことだよ'],
      ]),
    });
    b.step([raw(p, '①'), raw(q, '②')], {
      label: '点の座標を代入する',
      desc: `①は点 $${pMxy(p)}$、②は点 $${pMxy(q)}$ を入れた式`,
      why: whyAB(p, q, l),
      fresh: true,
    });
    b.step(S.lines(), { label: '式を見やすく整える', desc: '左辺と右辺を入れかえて、$a$ と $b$ の連立方程式の形にする', fresh: true });
    /* さいごの「答えを組で書く」の「なぜ？」は、交点の話ではなく、傾きと切片の話にする */
    const ab: Builder = Object.create(b) as Builder;
    ab.step = (lines, s = {}) => {
      b.step(lines, s.label === '答えを組で書く' ? { ...s, why: whyBothAB(p, q, l) } : s);
      return ab;
    };
    S.solve(ab, {
      fold: 'a と b を求める',
      goal: '連立方程式を解いて、a と b の値を求める',
      fig: (v) => {
        if (v.at === 'done') return { fig: C.scene([...C.line('f'), ...both, ...(C.o.pts!.b0 ? C.dot('b0', { hot: true }) : [])], '2つの点を通る直線') };
        /* 傾きだけが分かったところ：かたむきは決まったが、高さがまだ */
        if (v.known.a && !v.known.b) return { fig: C.scene([...C.parallels(l.a, l.b), ...both], `傾きが ${alt(nMx(l.a))} の平行な直線。高さ（切片）は、まだ分からない`) };
        return null;
      },
    });
  } else {
    const a = findSlope(b, C, { A: 'L', B: 'R' });
    findB(b, l, easier([['L', L], ['R', R]], a), C, { base: () => both, askForm: false, after: () => both, whyForm: onlyB(l) });
    const used = easier([['L', L], ['R', R]], a) === 'L' ? L : R,
      other = used === L ? R : L;
    return b.done({ answer: `$${lnMx(l)}$`, check: `使わなかったほうの点で確かめる。${checkP(l, other)}`, doneGoal: '2点を通る直線の式が求められた！' });
  }
  writeLn(b, l, C.scene([...C.line('f', { name: `y=${abPen(l)}` }), ...both], `${alt(lnMx(l))} の直線`), p);
  return b.done({ answer: `$${lnMx(l)}$`, check: `先に傾きを求める方法でも、$a=[${nMx(sub(q[1], p[1]))}/${nMx(sub(q[0], p[0]))}]=${nMx(l.a)}$ で、同じ。${checkP(l, q)}`, doneGoal: '2点を通る直線の式が求められた！' });
}
const sub = (u: Rat, v: Rat): Rat => ({ ...Q(u.n * v.d - v.n * u.d, u.d * v.d) });
/** 2点の問題での「どちらの点を使ってもよい」 */
const onlyB = (l: Ln): ReturnType<typeof why> =>
  why('つぎに、何を求めればいいの？', '直線の式 $y=ax+b$ で、分からない数は $a$ と $b$ の2つ。$a$ が決まったので、**残りは $b$ だけ**。', [
    { lines: [eq('y', `${axPen(l.a)}+#d{b}`)], note: 'どちらの点も、この直線の上にある。だから、**どちらを代入しても**、同じ $b$ になる' },
    { text: '負の数や大きい数の少ないほうの点をえらぶと、計算がらくになる。' },
  ]);
const NUM4 = (a: string, b: string): Mod['kind']['f'] => [
  { name: `${a}の x 座標`, ...NUM },
  { name: `${a}の y 座標`, ...NUM },
  { name: `${b}の x 座標`, ...NUM },
  { name: `${b}の y 座標`, ...NUM },
];
const seeTwo: NonNullable<Mod['kind']['preview']> = (v) => {
  const p = tryPt(v.f[0], v.f[1]),
    q = tryPt(v.f[2], v.f[3]);
  if (!p) return null;
  const C = new Cvs({ pts: { P: { p }, ...(q && !same(p, q) ? { Q: { p: q } } : {}) } });
  return C.scene([...C.dot('P'), ...(q && !same(p, q) ? C.dot('Q') : [])], '打った点を、座標平面にとった図');
};
function check2(p: Pt, q: Pt): void {
  if (same(p, q)) throw new UserError('2つの点が同じです。直線が1本に決まらないので、ちがう2点にしてください');
  okLn(through(p, q));
}
export const twoMod: Mod<Two> = {
  kind: {
    k: 'two',
    name: '2点を通る直線',
    group: '直線の式を求める',
    sub: '傾きから・連立方程式で',
    form: '2点（{0}，{1}）、\n（{2}，{3}）を通る直線の式\n解き方：{a}',
    f: NUM4('1つめの点', '2つめの点'),
    o: [
      {
        name: '解き方',
        items: [
          { v: 's', t: '先に傾きを求める' },
          { v: 'e', t: '連立方程式をつくる' },
        ],
      },
    ],
    ex: [vals('two', [1, 2, 4, 11], ['s']), vals('two', ['-2', 7, 3, '-3'], ['s']), vals('two', [1, 5, 3, 9], ['e']), vals('two', [3, 0, 0, '-2'], ['s']), vals('two', [2, 1, 2, 5], ['s'])],
    preview: seeTwo,
  },
  read(v) {
    const p = rPt(v, 0, '1つめの点'),
      q = rPt(v, 2, '2つめの点');
    check2(p, q);
    return { k: 'two', p, q, how: rOpt(v, 0, ['s', 'e'] as const) };
  },
  text: (t) => `2点 ${tPt(t.p)}、${tPt(t.q)} を通る直線`,
  ask: (t) => ({ text: `2点 $A${pMxy(t.p)}$、$B${pMxy(t.q)}$ を通る直線の式を${t.how === 'e' ? '、連立方程式をつくって' : ''}求めよう。` }),
  start: () => '2点を通る直線の式を求める',
  solve: solveTwo,
};
export const vtMod: Mod<Two> = {
  kind: {
    k: 'vt',
    name: 'x と y の組が2つ',
    group: '直線の式を求める',
    sub: '一次関数の式を求める',
    form: 'x＝{0} のとき y＝{1}、\nx＝{2} のとき y＝{3} の一次関数',
    f: [
      { name: '1つめの x の値', ...NUM },
      { name: '1つめの y の値', ...NUM },
      { name: '2つめの x の値', ...NUM },
      { name: '2つめの y の値', ...NUM },
    ],
    ex: [vals('vt', [1, 1, 3, 7]), vals('vt', ['-1', 5, 2, '-4']), vals('vt', [2, 4, 6, 6])],
    preview: seeTwo,
  },
  read(v) {
    const p = rPt(v, 0, '1つめ'),
      q = rPt(v, 2, '2つめ');
    if (qeq(p[0], q[0])) throw new UserError('x の値が2つとも同じです。1つの x に y が1つ決まらないと、関数になりません。ちがう x にしてください');
    check2(p, q);
    if (qeq(p[1], q[1])) throw new UserError('y の値が2つとも同じです。y が変わらないので、一次関数になりません。ちがう y にしてください');
    return { k: 'vt', p, q, how: 's' };
  },
  text: (t) => `x＝${tPt(t.p).slice(1, -1).replace(', ', ' で y＝')}、x＝${tPt(t.q).slice(1, -1).replace(', ', ' で y＝')} の一次関数`,
  ask: (t) => ({ text: `$y$ は $x$ の一次関数で、$x=${nMx(t.p[0])}$ のとき $y=${nMx(t.p[1])}$、$x=${nMx(t.q[0])}$ のとき $y=${nMx(t.q[1])}$ である。この一次関数の式を求めよう。` }),
  start: () => '一次関数の式 y＝ax＋b を求める',
  solve: solveTwo,
};

/* ---- グラフから読む（read） ---- */

interface Read {
  k: 'read';
  p: Pt;
  q: Pt;
}
/** 読みとりに使う2点：左の点と右の点。start は切片（あれば） */
function readPts(l: Ln, p: Pt, q: Pt): { L: Pt; R: Pt; cut: boolean } {
  const [u, v] = order(p, q);
  if (l.h || l.b.d !== 1) return { L: u, R: next(l, u), cut: false };
  const O = pt(0, l.b),
    N = next(l, O),
    M = pt(-l.a.d, l.b.n - l.a.n);
  /* 図の中に入る点をつかう：もとの2点から遠くはなれないほう */
  const far = (z: Pt): number => Math.max(0, qnum(z[0]) - qnum(v[0]), qnum(u[0]) - qnum(z[0])) + Math.max(0, Math.abs(qnum(z[1])) - 8);
  return far(N) <= far(M) ? { L: O, R: N, cut: true } : { L: M, R: O, cut: true };
}
const next = (l: Ln, p: Pt): Pt => (l.h ? pt(l.h, qnum(p[1]) + 1) : pt(Q(p[0].n + l.a.d), Q(p[1].n + l.a.n)));

export const readMod: Mod<Read> = {
  kind: {
    k: 'read',
    name: 'グラフから読む',
    group: '直線の式を求める',
    sub: '図の直線の式を求める',
    form: 'グラフの直線が通る点を2つ：\n（{0}，{1}）と\n（{2}，{3}）',
    f: [
      { name: '1つめの x の値', ops: '-', size: 's' },
      { name: '1つめの y の値', ops: '-', size: 's' },
      { name: '2つめの x の値', ops: '-', size: 's' },
      { name: '2つめの y の値', ops: '-', size: 's' },
    ],
    ex: [vals('read', [0, 1, 2, 5]), vals('read', [0, 3, 3, 1]), vals('read', ['-2', '-1', 1, 4]), vals('read', ['-3', 2, 4, 2])],
    note: 'グラフを見て、方眼の「かど」を通っている点を2つ入れる',
    preview: (v) => {
      const p = tryPt(v.f[0], v.f[1]),
        q = tryPt(v.f[2], v.f[3]);
      if (!p || !q || same(p, q)) return seeTwo(v);
      const C = new Cvs({ see: [xy(p), xy(q)], lines: { f: through(p, q) } });
      return C.scene(C.line('f'), '打った2点を通る直線');
    },
  },
  read(v) {
    const n = ['1つめの x の値', '1つめの y の値', '2つめの x の値', '2つめの y の値'].map((s, i) => rInt(v.f[i], s, { min: -30, max: 30 })),
      p = pt(n[0], n[1]),
      q = pt(n[2], n[3]);
    check2(p, q);
    return { k: 'read', p, q };
  },
  text: (t) => `グラフから直線の式を読む（${tPt(t.p)}、${tPt(t.q)} を通る）`,
  ask: () => ({ text: '図の直線の式を求めよう。' }),
  start: () => 'グラフから、直線の式を読み取る',
  solve({ p, q }) {
    const l = through(p, q),
      b = steps(),
      { L, R, cut } = readPts(l, p, q);
    const flat = !!l.h || !l.a.n;
    const O = cut && !L[0].n ? 'L' : 'R';
    const C = new Cvs({
      pts: flat ? { L: { p, pen: 'e' }, R: { p: q, pen: 'e' } } : { L: { p: L, pen: cut && O === 'L' ? 'd' : 'e', ...(cut && O === 'L' ? { v: nMx(l.b) } : {}) }, R: { p: R, pen: cut && O === 'R' ? 'd' : 'e', ...(cut && O === 'R' ? { v: nMx(l.b) } : {}) }, ...(cut ? {} : { b0: { p: pt(0, l.b), pen: 'd' as const, v: nMx(l.b), soft: true } }) },
      lines: { f: l },
      ...(flat ? {} : { stairs: { s: { from: L, to: R } }, ...(cut ? {} : { guides: [easier([['L', L], ['R', R]], l.a)] }) }),
      see: [xy(p), xy(q), xy(pt(0, l.h ? 0 : l.b))].filter((z) => Math.abs(z[1]) < 40),
    });
    b.start([], {
      label: '問題のグラフ',
      goal: 'グラフから、直線の式を読み取る',
      desc: `1目もりは、$x$ 軸も $y$ 軸も ${C.g.sx === C.g.sy ? `$${C.g.sx}$` : `ちがう（$x$ 軸は $${C.g.sx}$、$y$ 軸は $${C.g.sy}$）`}。直線が、どこを通っているかを見よう`,
      fig: C.scene(C.line('f'), '方眼の上にかかれた、1本の直線'),
    });
    if (flat) {
      const k = l.h ?? l.b,
        v = l.h ? 'x' : 'y';
      b.add([ctr(pPen(p)), ctr(pPen(q))], {
        label: '通っている点を読む',
        goal: '直線の上の点を2つ読んで、くらべる',
        desc: `どちらの点も、$${v}$ 座標が $${nMx(k)}$`,
        fig: C.scene([...C.line('f'), ...C.dot('L', { hot: true }), ...C.dot('R', { hot: true })], `直線の上の2点 ${alt(pMxy(p))} と ${alt(pMxy(q))}`),
        why: l.h ? whyVert(k) : whyHoriz(k),
        fresh: true,
      });
      b.add(eq(v, nMx(k)), {
        label: '直線の式を書く',
        goal: 'どの点にも言えることを、式にする',
        desc: `${along(l.h ? 'y' : 'x', k)}。どこでも $${v}=${nMx(k)}$`,
        fig: C.scene([...C.line('f', { name: lnMx(l) }), ...C.dot('L', { t: false }), ...C.dot('R', { t: false })], `${alt(lnMx(l))} の直線`),
        fresh: true,
        quiz: choose('この直線の式は、どれ？', `$${lnMx(l)}$`, [
          [`$${l.h ? 'y' : 'x'}=${nMx(k)}$`, '点を2つ読んで、同じ数なのはどちらかを見よう'],
          k.n !== 0 && [`$y=${coefMx(k, 'x')}$`, 'それは、ななめの直線だよ'],
          [`$y=x${k.n ? sMx(k) : '+1'}$`, '右へ進んでも、上がっていないよ'],
        ]),
      });
      return b.done({ answer: `$${lnMx(l)}$`, check: `直線の上のほかの点を見ても、$${v}$ 座標は、ぜんぶ $${nMx(k)}$ になっている！`, doneGoal: 'グラフの式が読めた！' });
    }
    const slope = (): void => {
      const dx = l.a.d,
        dy = Q(l.a.n);
      b.add(ctr(`"傾き"=[#c{${nMx(dy)}}/#b{${dx}}]${dx === 1 || dy.n < 0 ? `=#c{${nMx(l.a)}}` : ''}`), {
        label: '傾きを読む',
        goal: cut ? '切片の点から、次のかどの点までの進み方を見る' : '左の点から、右の点までの進み方を見る',
        desc: `右へ $#b{${dx}}$ 進むと、${updn(dy)}。${l.a.n < 0 ? '右下がりなので、傾きは**負の数**' : '右上がりなので、傾きは**正の数**'}`,
        fig: C.scene([...C.line('f'), ...C.stair('s'), ...C.dot('L', { t: cut ? O === 'L' : true }), ...C.dot('R', { t: cut ? O === 'R' : true, hot: true })], `右へ ${dx}、たてへ ${alt(sMx(dy))} の階段`),
        why: whySlope(L, R),
        fresh: true,
        quiz: choose('この直線の傾きは、いくつ？', `$${nMx(l.a)}$`, [
          [`$${nMx(qneg(l.a))}$`, l.a.n < 0 ? '右下がりの直線だよ。右へ進むと、$y$ は減っている' : '右上がりの直線だよ。右へ進むと、$y$ は増えている'],
          Math.abs(l.a.n) !== l.a.d && [`$${nMx(qdiv(Q1, l.a))}$`, '傾きは「上下に進む数 ÷ 右へ進む数」だよ'],
          cut && l.b.n !== 0 && [`$${nMx(l.b)}$`, 'それは切片。傾きは、進み方だよ'],
          l.a.d > 1 && [`$${nMx(Q(l.a.n))}$`, `右へ $${dx}$ 進んだときの分だよ。右へ $1$ のときを考えよう`],
        ]),
      });
    };
    if (cut) {
      const xCut = qneg(qdiv(l.b, l.a));
      b.add(ctr(`"切片"=#d{${nMx(l.b)}}`), {
        label: '切片を読む',
        goal: 'y 軸と交わる所を読む',
        desc: `$y$ 軸と、${l.b.n ? `$#d{${nMx(l.b)}}$ の所` : '原点'}で交わっている。だから $b=${nMx(l.b)}$`,
        fig: C.scene([...C.line('f'), ...C.dot(O, { hot: true })], `直線は、y 軸の ${alt(nMx(l.b))} を通っている`),
        why: why('切片は、どこを見れば分かるの？', '切片は、直線が **$y$ 軸と交わる所**の $y$ 座標。$x=0$ のとき、$y=a×0+b=b$ になるから。', [{ lines: [eq('y', 'a×#b{0}+#d{b}'), eq('y', '#d{b}')], note: '$x$ に $0$ を入れると、$b$ だけが残る' }], '$x$ 軸と交わる所の数は、切片ではないよ。'),
        fresh: true,
        quiz: choose('この直線の切片は、いくつ？', `$${nMx(l.b)}$`, [
          l.b.n !== 0 && xCut.d === 1 && [`$${nMx(xCut)}$`, 'それは、$x$ 軸と交わる所だよ。切片は、$y$ 軸を見よう'],
          l.b.n !== 0 && [`$${nMx(qneg(l.b))}$`, '原点より上か下かを、たしかめよう'],
          [`$${nMx(Q(l.b.n + 1))}$`, '$y$ 軸と交わる所の目もりを、もう一度数えよう'],
          [`$${nMx(Q(l.b.n - 1))}$`, '$y$ 軸と交わる所の目もりを、もう一度数えよう'],
        ]),
      });
      slope();
      writeLn(b, l, C.scene([...C.line('f', { name: `y=${abPen(l)}` }), ...C.stair('s', { faint: true }), ...C.dot(O, { t: false })], `${alt(lnMx(l))} の直線`));
    } else {
      const bad = pt(0, Q(Math.round(qnum(l.b))));
      b.add([ctr(`"点"${pPen(L)}`), ctr(`"点"${pPen(R)}`)], {
        label: 'かどを通る点をさがす',
        goal: '座標が正しく読める点を、2つ見つける',
        desc: '$y$ 軸と交わる所は、目もりの間。だから、方眼のかどを通る点を2つ使う',
        fig: C.scene([...C.line('f'), ...C.dot('L', { hot: true }), ...C.dot('R', { hot: true })], `直線の上の、かどの点 ${alt(pMxy(L))} と ${alt(pMxy(R))}`),
        why: whyCorner(l, L),
        fresh: true,
        quiz: choose('この直線が、ぴったり通っている点は、どれ？', `$${pMxy(L)}$`, [
          [`$${pMxy(bad)}$`, '$y$ 軸と交わる所は、目もりの間にあるよ'],
          !qeq(L[0], L[1]) && [`$${pMxy(pt(L[1], L[0]))}$`, '先に書くのが $x$ 座標だよ'],
          [`$${pMxy(pt(L[0], Q(L[1].n + 1)))}$`, 'たての目もりを、もう一度数えよう'],
        ]),
      });
      slope();
      findB(b, l, easier([['L', L], ['R', R]], l.a), C, { base: () => C.line('f', { o: 0.4 }), seen: true, askForm: false, whyForm: onlyB(l) });
    }
    /* 計算に使わなかった点で確かめる（切片の点や、代入した点では、たしかめにならない） */
    const used = cut ? pt(0, l.b) : easier([['L', L], ['R', R]], l.a) === 'L' ? L : R,
      o = [p, q, L, R].find((z) => !same(z, used) && z[0].n) ?? q;
    return b.done({ answer: `$${lnMx(l)}$`, check: `グラフは、点 $${pMxy(o)}$ も通っている。${checkP(l, o)}`, doneGoal: 'グラフの式が読めた！' });
  },
};
