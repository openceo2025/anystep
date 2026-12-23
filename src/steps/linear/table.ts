/* 表・式・グラフをつなぐ。
 *   tbl … 2つの列だけ分かっている表から、式を見つけて、表とグラフを完成させる
 *   ax  … ほかの直線と x 軸（y 軸）の上で交わる直線の式
 * tbl は「表の矢印 → グラフの階段 → 式 → 表のますがうまる → 点がならぶ → 直線」と、3つの間を行き来する。 */
import { Q, Q0, Q1, qadd, qdecPlaces, qdiv, qeq, qmul, qneg, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { FuncFig, HOP, HOP_TALL, evenStep, hop, hopsAll, stairsOn } from '../../figure/funcfig.ts';
import { dotp, type El, type P2, type Pen, type Scene } from '../../figure/scene.ts';
import { LinEq } from '../../kit/algebra.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { calc, calc0, ctr, eq, say } from '../../kit/line.ts';
import { nodesStr, rList, rNum, rOpt, vals, type Vals } from '../../kit/vals.ts';
import { nMx, pMx, qnum, sMx } from '../../math/num.ts';
import { Given, RATE_WORDS, alt, altLin, around, checkSize, fOf, fitPlane, linMx, linPen, nOf, nameLine, neat, offAxis, ptMx, rLin, sOf, scaleOf, spotsAt, stairsFig, subLine, subRows, whyStraight, yAt, type Lin, type Mod, type Src } from './core.ts';
import { easier, findB, throughTwo } from './range.ts';
import { over, whyDivide } from './rate.ts';

/* ---- 表を完成させる（tbl） ---- */

export interface Tbl {
  k: 'tbl';
  xs: Rat[];
  /** 分かっている列（左から何番目か） */
  i: number;
  j: number;
  l: Lin;
}
function readTbl(v: Vals): Tbl {
  const xs = rList(v.f[0], 'x の列', { minLen: 3, maxLen: 6 });
  if (xs.some((x, i) => i > 0 && qnum(x) <= qnum(xs[i - 1]))) throw new UserError('x の列は、小さいほうから順に入れてください');
  if (xs.some((q) => Math.abs(qnum(q)) > 200)) throw new UserError('x の数が大きすぎます。200 までの数にしてください');
  const col = (i: number, name: string): [number, Rat] => {
    const x = rNum(v.f[i], `${name}の x`),
      y = rNum(v.f[i + 1], `${name}の y`, { min: -1000, max: 1000 });
    const k = xs.findIndex((q) => qeq(q, x));
    if (k < 0) throw new UserError(`x＝${alt(nMx(x))} が、x の列にありません。x の列にある数を入れてください`);
    return [k, y];
  };
  let [p, q] = [col(1, '1つめ'), col(3, '2つめ')];
  if (p[0] === q[0]) throw new UserError('同じ x が2つ入っています。ちがう列を2つ選んでください');
  if (p[0] > q[0]) [p, q] = [q, p];
  if (qeq(p[1], q[1])) throw new UserError('y が変わらないので、一次関数になりません。ちがう y の数を入れてください');
  const a = qdiv(qsub(q[1], p[1]), qsub(xs[q[0]], xs[p[0]])),
    c = qsub(p[1], qmul(a, xs[p[0]]));
  checkSize('傾き', a, 200);
  const l: Lin = { a, b: c, dec: v.f.map(nodesStr).join('').includes('.') && qdecPlaces(a) >= 0 && qdecPlaces(c) >= 0 };
  if ([c, ...xs.map((x) => yAt(l, x))].some((y) => Math.abs(qnum(y)) > 5000 || (y.d > 12 && 1000 % y.d !== 0))) throw new UserError('表の数が、大きすぎるか、こまかい分数になります。もう少し、きりのよい数にしてください');
  return { k: 'tbl', xs, i: p[0], j: q[0], l };
}
/** 打っている間の表。まだ分からないますは「？」 */
function previewTbl(v: Vals): Scene | null {
  const num = (i: number): Rat | null => {
    try {
      return rNum(v.f[i], '');
    } catch {
      return null;
    }
  };
  let xs: Rat[];
  try {
    xs = rList(v.f[0], '', { minLen: 1, maxLen: 6 });
  } catch {
    return null;
  }
  if (xs.some((q) => Math.abs(qnum(q)) > 1000 || q.d > 100)) return null;
  const ys = xs.map((x) => {
    for (const i of [1, 3]) {
      const a = num(i),
        y = num(i + 1);
      if (a && y && qeq(a, x) && Math.abs(qnum(y)) <= 9999 && y.d <= 100) return y;
    }
    return null;
  });
  const F = new FuncFig({ xs, ys, plane: false, dec: v.f.map(nodesStr).join('').includes('.') });
  const on = ys.flatMap((y, i) => (y ? [i] : []));
  return F.scene({ y: on, mark: Object.fromEntries(xs.map((_, i) => [i, '？'])), pick: Object.fromEntries(on.map((i) => [i, 'a' as Pen])), alt: '入力した表' });
}
function solveTbl(p: Tbl): ReturnType<Mod<Tbl>['solve']> {
  const { xs, i, j, l } = p,
    { dec } = l,
    b = steps();
  const N = (q: Rat): string => nMx(q, dec),
    S = (q: Rat): string => sMx(q, dec),
    P = (q: Rat): string => pMx(q, dec);
  const ys = xs.map((x) => yAt(l, x)),
    dx = qsub(xs[j], xs[i]),
    dy = qsub(ys[j], ys[i]),
    A = N(l.a),
    f = fOf(l);
  const tall = (q: Rat): boolean => q.d !== 1 && !(dec && 1000 % q.d === 0);
  const st = evenStep(xs),
    one = !!st && qeq(st, Q1);
  /** x＝0 の列（無ければ −1） */
  const z = xs.findIndex((x) => x.n === 0);
  const frac = [...ys, ...xs].some(tall) || (one && tall(l.a));
  const room = { xs, ys, top: tall(dx) ? HOP_TALL : HOP, bottom: tall(dy) || ys.some((y, k) => k > 0 && tall(qsub(y, ys[k - 1]))) ? HOP_TALL : HOP, dec };
  const F = new FuncFig({ ...room, extra: [[0, qnum(l.b)]], h: frac ? 292 : 268 }),
    /* 表だけの図（なぜ？で使う） */
    T = new FuncFig({ ...room, plane: false });
  const rest = xs.map((_, k) => k).filter((k) => k !== i && k !== j);
  const mark = Object.fromEntries(rest.map((k) => [k, '？']));
  const two: Record<number, Pen> = { [i]: 'a', [j]: 'a' };
  const base = { y: [i, j], mark, pick: two };
  const HX = hop('x', i, j, S(dx)),
    HY = hop('y', i, j, S(dy));
  const stair = neat(offAxis(F.g.stair('s', [qnum(xs[i]), qnum(ys[i])], qnum(dx), qnum(dy), { tx: S(dx), ty: S(dy) }), F.board!), (q) => F.scene({ ...base, on: q, alt: '' }));
  const col = (k: number): string => `x＝${alt(N(xs[k]))} の列`;

  b.start([ctr(`x=#b{${N(xs[i])}}→y=#c{${N(ys[i])}}`), ctr(`x=#b{${N(xs[j])}}→y=#c{${N(ys[j])}}`)], {
    label: '分かっている列を見る',
    goal: '式を見つけて、表を完成させる',
    desc: '分かっているのは、2つの列だけ。一次関数なら、これだけで式が決まる',
    fig: F.scene({ ...base, alt: `表。${col(i)}と${col(j)}だけに y の数がある。グラフには、その2つの点` }),
  });
  b.group({
    label: '2つの列をくらべる',
    goal: '分かっている2つの列で、増加量を調べる',
    desc: `$x$ は $${S(dx)}$、$y$ は $${S(dy)}$`,
    quiz: choose('この2つの列で、$y$ の増加量は？', `$${N(dy)}$`, [
      [`$${N(qneg(dy))}$`, 'あとの $y$ から、前の $y$ をひくよ'],
      [`$${N(dx)}$`, 'それは、$x$ の増加量だよ'],
      [`$${N(qadd(ys[i], ys[j]))}$`, 'たすのではなく、どれだけ増えたかを考えよう'],
      [`$${N(ys[j])}$`, 'それは、$y$ の値そのものだよ'],
    ]),
  });
  b.step(calc0(`(xの増加量)=#b{${N(xs[j])}}-${P(xs[i])}=#b{${N(dx)}}`), { label: 'x の増加量を求める', desc: `$x$ は $${N(xs[i])}$ から $${N(xs[j])}$ へ`, fig: F.scene({ ...base, hops: [HX], alt: `x の段。${col(i)}から${col(j)}へ ${alt(S(dx))}` }), fresh: true });
  b.step(calc0(`(yの増加量)=#c{${N(ys[j])}}-${P(ys[i])}=#c{${N(dy)}}`), {
    label: 'y の増加量を求める',
    desc: `$y$ は $${N(ys[i])}$ から $${N(ys[j])}$ へ`,
    fig: F.scene({ ...base, hops: [HX, HY], on: stair, alt: `y の段。${alt(S(dy))}。グラフでは、右へ ${alt(S(dx))}、たてへ ${alt(S(dy))} の階段` }),
    fresh: true,
    why: why(
      'となりどうしの列でなくていいの？',
      '一次関数は、**どこで調べても**変化の割合が同じ。だから、はなれた2つの列をくらべてもよい。',
      [{ play: [1, 2, 3].map((k) => stairsFig(l, { n: 1, dx: k, h: 214, tx: `+${k}`, ty: sOf(l, qmul(l.a, Q(k))) })), note: `階段の大きさが変わっても、「たて ÷ よこ」は、いつも $${A}$`, ms: 1100 }],
      '反比例のように、変化の割合が場所によってちがう関数では、この方法は使えない。',
    ),
  });
  const n = qnum(dx);
  const small = Number.isInteger(n) && n > 1 && n <= 6;
  b.add([calc0(`a=${RATE_WORDS}`), calc(over(dy, dx, dec) === `[#c{${N(dy)}}/#b{${N(dx)}}]` && A === `[${N(dy)}/${N(dx)}]` ? `#c{${A}}` : `${over(dy, dx, dec)}=#c{${A}}`)], {
    label: '傾きを求める',
    goal: '$x$ が 1 増えたときの、$y$ の増え方を求める',
    desc: `$y$ の増加量を、$x$ の増加量でわる。これが傾き $a$`,
    fig: one
      ? F.scene({ ...base, hops: [...hopsAll('x', xs.length, '+1'), ...hopsAll('y', xs.length, S(l.a))], on: small ? stairsOn(F.g, 'u', f, Array.from({ length: n + 1 }, (_, k) => qnum(xs[i]) + k)) : stair, alt: `となりの列へ進むごとに、x は ＋1、y は ${alt(S(l.a))}` })
      : F.scene({ ...base, hops: [HX, HY], on: small ? neat(stairsOn(F.g, 'u', f, Array.from({ length: n + 1 }, (_, k) => qnum(xs[i]) + k), { tx: (k) => (k === 0 ? '+1' : undefined), ty: (k) => (k === 0 ? S(l.a) : undefined), ky: F.board!.ky }), (q) => F.scene({ ...base, on: q, alt: '' })) : stair, alt: small ? `大きな階段を、右へ 1 ずつの ${n} 段に分けた` : `右へ ${alt(S(dx))}、たてへ ${alt(S(dy))} の階段` }),
    fresh: true,
    why: whyDivide(dx, dy, l.a, dec),
    quiz: choose('傾き $a$ は、いくつ？', `$${A}$`, [
      !qeq(dx, Q1) && [`$${N(dy)}$`, `$x$ は $${N(dx)}$ 増えているよ。1 あたりにしよう`],
      [`$${N(qdiv(dx, dy))}$`, '上と下が逆だよ。わる数は $x$ の増加量'],
      [`$${N(qneg(l.a))}$`, '増えたか減ったかを、もう一度見よう'],
      xs[i].n !== 0 && [`$${N(qdiv(ys[i], xs[i]))}$`, '値そのものではなく、**増加量**どうしをわるよ'],
      [`$${N(qadd(l.a, Q1))}$`, 'わり算を、もう一度たしかめよう'],
    ]),
  });

  const found: Pen = 'd';
  if (z >= 0) {
    const near = z === i || z === j ? z : Math.abs(z - i) <= Math.abs(z - j) ? i : j;
    const back = qneg(xs[near]);
    const move = qmul(l.a, back);
    const quizB = choose('$x=0$ のときの $y$（切片）は、いくつ？', `$${N(l.b)}$`, [
      near !== z && [`$${N(qsub(ys[near], move))}$`, `$x$ は $${S(back)}$。$y$ が動く向きを、たしかめよう`],
      [`$${A}$`, 'それは傾き。$x=0$ の列の数をさがそう'],
      near !== z && [`$${N(ys[near])}$`, `それは $x=${N(xs[near])}$ のときの $y$ だよ`],
      [`$${N(qneg(l.b))}$`, '符号を、もう一度たしかめよう'],
      ['$0$', '$x$ が $0$ のとき。$y$ も $0$ になるとは、かぎらないよ'],
    ]);
    const opt = {
      label: near === z ? 'x＝0 の列を読む' : 'x＝0 の列まで進む',
      goal: '$x=0$ のときの $y$（切片 $b$）を求める',
      fresh: true,
      fig: F.scene({ ...base, y: [...new Set([i, j, z])], pick: { ...two, [z]: found }, ...(near === z ? {} : { hops: [hop('x', near, z, S(back)), hop('y', near, z, S(move))] }), alt: `x＝0 の列の y は ${alt(N(l.b))}。グラフでは、y 軸の上の点` }),
      why: why(
        'なぜ、$x=0$ の列が切片なの？',
        `$x=0$ のとき、$ax$ の部分は $0$。だから $y=b$ になる。`,
        [
          { lines: [eq('y', `${A}×0+b`), eq('y', 'b')], note: '残るのは $b$ だけ' },
          { text: '表では **x＝0 の列**、グラフでは **y 軸の上の点**、式では**うしろの数**。3つとも、同じものを表している。' },
        ],
        '表のいちばん左の列が、いつも切片とはかぎらない。$x=0$ の列をさがそう。',
      ),
      quiz: quizB,
    };
    if (near === z) b.add(eq('b', `#d{${N(l.b)}}`), { ...opt, desc: `$x=0$ のときの $y$ は、もう分かっている。これが切片` });
    else b.add([calc0(`(yの増加量)=#c{${A}}×#b{${P(back)}}=#c{${N(move)}}`), ctr(`b=${N(ys[near])}${S(move)}=#d{${N(l.b)}}`)], { ...opt, desc: `$x=${N(xs[near])}$ の列から $x=0$ の列まで、$x$ は $${S(back)}$。$y$ は $${S(move)}$` });
  } else
    findB(b, l, ...easier([xs[i], ys[i]], [xs[j], ys[j]]), { label: '表の数を式に入れる', what: '表の1つの列を式に入れて、$b$ の方程式を作る' });

  const eqAt = `y=${linPen(l)}`;
  const known = z >= 0 ? [...new Set([i, j, z])] : [i, j];
  b.add(eq('y', linPen(l)), {
    label: '式を書く',
    goal: '傾きと切片を、$y=ax+b$ に入れる',
    desc: `$a=#c{${A}}$、$b=#d{${N(l.b)}}$`,
    fig: F.scene({ ...base, y: known, pick: { ...two, ...(z >= 0 ? { [z]: found } : {}) }, eq: eqAt, alt: `式 ${altLin(l)} が分かった` }),
    fresh: true,
    quiz: choose('この表の式は、どれ？', `$y=${linMx(l)}$`, [
      l.b.n !== 0 && [`$y=${linMx({ ...l, a: l.b, b: l.a })}$`, '$x$ につくのは、1 増えたときの増え方だよ'],
      l.b.n !== 0 && [`$y=${linMx({ ...l, b: Q0 })}$`, '$x=0$ のときの $y$ を、わすれているよ'],
      [`$y=${linMx({ ...l, a: qneg(l.a) })}$`, '$y$ は増えていく？ それとも減っていく？'],
      l.b.n !== 0 && [`$y=${linMx({ ...l, b: qneg(l.b) })}$`, '切片の符号を、たしかめよう'],
      [`$y=${linMx({ ...l, a: qadd(l.a, Q1) })}$`, '表の数を入れて、たしかめてみよう'],
    ]),
  });
  /* 残りのます */
  const todo = rest.filter((k) => !known.includes(k));
  if (todo.length) {
    const last = todo[todo.length - 1];
    b.group({
      label: '残りのますをうめる',
      goal: '式に $x$ の値を入れて、$y$ を求める',
      desc: `$x$ に、表の上の数を入れて計算する`,
      quiz: choose(`$x=${N(xs[last])}$ のますに入る数は？`, `$${N(ys[last])}$`, [
        l.b.n !== 0 && xs[last].n !== 0 && [`$${N(qmul(l.a, xs[last]))}$`, `$${sOf(l, l.b)}$ を、わすれずに計算しよう`],
        last > 0 && st === null && [`$${N(qadd(ys[last - 1], l.a))}$`, '$x$ は、となりの列から 1 だけ増えたのかな'],
        [`$${N(qadd(ys[last], l.a))}$`, '式に入れて、もう一度計算してみよう'],
        [`$${N(qneg(ys[last]))}$`, '符号を、もう一度たしかめよう'],
        [`$${N(qsub(ys[last], Q1))}$`, 'もう一度、計算してみよう'],
      ]),
    });
    todo.forEach((k, m) => {
      const y = [...known, ...todo.slice(0, m + 1)];
      b.step(subRows(l, [xs[k]]), {
        label: `x＝${alt(N(xs[k]))} の y を求める`,
        desc: `$x=${N(xs[k])}$ を式に入れる`,
        fig: F.scene({ y, mark, pick: { [k]: 'b' }, eq: eqAt, alt: `${col(k)}に ${alt(N(ys[k]))} が入り、グラフに点が増えた` }),
        fresh: true,
        ...(m === todo.length - 1
          ? {
              why: why(
                'となりに $a$ をたして、うめてもいいの？',
                one ? `$x$ が 1 ずつ増える表なら、となりの $y$ に $${A}$ をたしていっても、同じ答えになる。` : `この表は、$x$ が 1 ずつ増えていない。となりへ進むときの $y$ の増加量は、$${A}×(xの増加量)$。`,
                [{ fig: T.scene({ hops: xs.slice(1).flatMap((x, q) => [hop('x', q, q + 1, S(qsub(x, xs[q]))), hop('y', q, q + 1, S(qsub(ys[q + 1], ys[q])))]), alt: 'となりの列との差を書いた表' }), note: one ? `どこも $${S(l.a)}$ ずつ` : `$y$ の差は、$x$ の差の $${A}$ 倍` }],
                one ? '$x$ が 1 ずつ増えていない表では、$a$ をそのままたすと、まちがいになるよ。' : '$y$ の差がどこも $a$ になるのは、$x$ が 1 ずつ増える表だけ。',
              ),
            }
          : {}),
      });
    });
  }
  b.add(say('すべての点が、**一直線**にならぶ'), {
    label: '点を直線で結ぶ',
    goal: '表・式・グラフが、同じ関数だとたしかめる',
    desc: '表のどの列も、同じ1本の直線の上にある',
    fig: F.scene({ on: F.g.line('f', qnum(l.a), qnum(l.b)), eq: eqAt, alt: `${altLin(l)} の直線。表の点が、ぜんぶその上にある` }),
    fresh: true,
    why: whyStraight(l),
  });
  return b.done({
    answer: `$y=${linMx(l)}$\n表の $y$ は、左から ${ys.map((y) => `$${N(y)}$`).join('、')}`,
    check: `$x=${N(xs[j])}$ を式に入れると、$${subLine(l, xs[j], 'k', 'k')}$。はじめの表の数と合っている！`,
    doneGoal: '表と式とグラフがそろった！',
  });
}
export const tblMod: Mod<Tbl> = {
  kind: {
    k: 'tbl',
    name: '表から式を求める',
    group: '表・式・グラフ',
    sub: '残りのますもうめる',
    form: '$x"\u00a0の列"$ {0}\n$x=$ {1} のとき $y=$ {2}\n$x=$ {3} のとき $y=$ {4}',
    f: [
      { name: 'x の列', keys: [',', 'frac'], ops: '-.', size: 'full' },
      { name: '1つめの x', keys: ['frac'], ops: '-.', size: 's' },
      { name: '1つめの y', keys: ['frac'], ops: '-.', size: 's' },
      { name: '2つめの x', keys: ['frac'], ops: '-.', size: 's' },
      { name: '2つめの y', keys: ['frac'], ops: '-.', size: 's' },
    ],
    ex: [vals('tbl', ['-1,0,1,2,3', '1', '5', '3', '11']), vals('tbl', ['-2,-1,0,1,2', '-1', '5', '2', '-4']), vals('tbl', ['1,2,4,7', '2', '1', '4', '7']), vals('tbl', ['-4,-2,0,2,4,6', '-2', '0', '4', '3'])],
    note: 'x の列は、小さいほうから順に、コンマで区切って入れる（3〜6個）',
    preview: previewTbl,
  },
  read: readTbl,
  text: (p) => `x＝${alt(nOf(p.l, p.xs[p.i]))} で y＝${alt(nOf(p.l, yAt(p.l, p.xs[p.i])))}、x＝${alt(nOf(p.l, p.xs[p.j]))} で y＝${alt(nOf(p.l, yAt(p.l, p.xs[p.j])))} の表`,
  ask: () => ({ text: '次の表は、$y$ が $x$ の**一次関数**である関係を表している。$y$ を $x$ の式で表し、「？」に入る数を求めよう。' }),
  start: () => '式を見つけて、表を完成させる',
  solve: solveTbl,
};

/* ---- 軸の上で交わる直線（ax） ---- */

export interface Ax {
  k: 'ax';
  src: Src;
  on: 'x' | 'y';
  p: [Rat, Rat];
}
/** もとの直線が、軸と交わる点 */
const crossOf = (l: Lin, on: 'x' | 'y'): [Rat, Rat] => (on === 'x' ? [qdiv(qneg(l.b), l.a), Q0] : [Q0, l.b]);
function solveAx(p: Ax): ReturnType<Mod<Ax>['solve']> {
  const { l } = p.src,
    { on } = p,
    b = steps(),
    G = new Given(p.src);
  const N = (q: Rat): string => nMx(q);
  const c = crossOf(l, on),
    a2 = qdiv(qsub(p.p[1], c[1]), qsub(p.p[0], c[0]));
  const m: Lin = { a: a2, b: qsub(c[1], qmul(a2, c[0])), dec: false };
  /* 左の点から右の点へ進む */
  const swap = qnum(p.p[0]) < qnum(c[0]);
  const [u, v] = swap ? [p.p, c] : [c, p.p];
  const V = (q: readonly [Rat, Rat]): P2 => [qnum(q[0]), qnum(q[1])];
  /* 右下がりのときは、階段の「＋○」を線の上に書くので、上を少しあける */
  const g = fitPlane([V(c), V(p.p), [0, qnum(l.b)], [0, qnum(m.b)], ...(a2.n < 0 ? [[V(u)[0], V(u)[1] + 1] as P2] : [])], { h: 252, least: 9, leastY: 8 });
  const old = (o: number = 1): El[] => g.line('g', qnum(l.a), qnum(l.b), { pen: 'g', ...(o < 1 ? { o } : {}) });
  /** 点の名札は、もとの直線にも、求める直線にもかさならないがわに置く（通る直線の傾きで決める） */
  const both = [...g.line('_', qnum(m.a), qnum(m.b)), ...old()];
  const [sP, sC] = spotsAt(g, [
    { p: V(p.p), v: ptMx(...p.p), cands: around(m), avoid: [...both, dotp('_', V(c))] },
    { p: V(c), v: ptMx(...c), cands: around(m), avoid: [...both, dotp('_', V(p.p))] },
  ]);
  const given = (t: boolean = true): El[] => g.pt('P', V(p.p), t ? ptMx(...p.p) : '', { pen: 'e', r: 5.4, ...sP });
  const cross = (hot: boolean = false, t: boolean = true): El[] => g.pt('C', V(c), t ? ptMx(...c) : '', { pen: 'd', r: 5.4, ...(hot ? { hot: true } : {}), ...sC });
  const oldName = (av: readonly El[], v: string = linMx({ ...l, dec: false })): El[] => nameLine(g, 'gn', l, `y=${v}`, { pen: 'g', size: 14, avoid: av });
  const axis = on === 'x' ? '$x$ 軸' : '$y$ 軸';
  const sc = (els: readonly El[], a: string): Scene => g.scene([...old(), ...els, ...given()], a);

  b.start([G.line(), ctr(`"通る点"#e{${ptMx(...p.p)}}`)], {
    label: '問題の直線と点',
    goal: '求める直線が通る、2つの点を見つける',
    desc: `求める直線は、この直線と ${axis}の上で交わり、赤い点も通る`,
    fig: sc(oldName(given(), p.src.s), `${altLin(l)} の直線と、点 ${alt(ptMx(...p.p))}`),
  });
  G.tidy(b);
  const zero = on === 'x' ? 'y=0' : 'x=0';
  const ptQuiz = choose(`${axis}の上の点で、いつも成り立つのは？`, `$${zero}$`, [
    [`$${on === 'x' ? 'x=0' : 'y=0'}$`, `それは、$${on === 'x' ? 'y' : 'x'}$ 軸の上の点だよ`],
    ['$x=y$', '原点のほかの点でも、そうなっているかな'],
    [`$${on}=1$`, `${axis}の上には、いろいろな $${on}$ の点があるよ`],
  ]);
  const whyAxis = why(
    `${axis}の上の点は、なぜ $${zero}$ なの？`,
    on === 'x' ? '$x$ 軸は、**高さが 0** の線。右や左へ動いても、$y$ はずっと $0$ のまま。' : '$y$ 軸は、**左右に進んでいない**線。上や下へ動いても、$x$ はずっと $0$ のまま。',
    [{ play: [-1, 0, 1].map((k) => g.scene([...old(0.4), dotp('q', on === 'x' ? [Math.round((g.x0 + g.x1) / 2) + k * 2, 0] : [0, Math.round((g.y0 + g.y1) / 2) + k * 2], { pen: 'd', r: 6, hot: true })], `${on} 軸の上の点`)), note: on === 'x' ? '$x$ 軸の上を動いても、$y$ は $0$' : '$y$ 軸の上を動いても、$x$ は $0$' }],
    on === 'x' ? '$y$ 軸との交点（切片）とまちがえないようにしよう。' : '$x$ 軸との交点とまちがえないようにしよう。',
  );
  if (on === 'x') {
    const E = new LinEq(linMx({ ...l, dec: false }), '0', { v: 'x' });
    b.add([eq('0', linMx({ ...l, dec: false })), E.line()], {
      label: 'y に 0 を入れる',
      goal: '2つの直線が交わる点（$x$ 軸の上）を求める',
      desc: '$x$ 軸の上の点は、$y$ が $0$。だから、もとの直線の式の $y$ に $0$ を入れる',
      fresh: true,
      why: whyAxis,
      quiz: ptQuiz,
    });
    E.solve(b, { fold: 'x を求める', goal: '$x$ 軸と交わる点の $x$ 座標を求める' });
    b.step(ctr(`"交わる点"#d{${ptMx(...c)}}`), { label: '交わる点を書く', desc: `$x=${N(c[0])}$、$y=0$ の点`, fig: sc([...oldName([...given(), ...cross()]), ...cross(true)], `直線と x 軸が交わる点 ${alt(ptMx(...c))}`), fresh: true });
  } else
    b.add(ctr(`"交わる点"#d{${ptMx(...c)}}`), {
      label: '切片を読む',
      goal: '2つの直線が交わる点（$y$ 軸の上）を求める',
      desc: `もとの直線の切片は $${N(l.b)}$。求める直線も、同じ点で $y$ 軸と交わる`,
      fig: sc([...oldName([...given(), ...cross()]), ...cross(true)], `直線と y 軸が交わる点 ${alt(ptMx(...c))}`),
      fresh: true,
      why: whyAxis,
      quiz: choose('2つの直線が交わる点は、どこ？', `$${ptMx(...c)}$`, [
        [`$${ptMx(l.b, Q0)}$`, 'それは $x$ 軸の上の点。$y$ 軸の上の点は、$x$ がいくつ？'],
        [`$${ptMx(Q0, l.a)}$`, `$${N(l.a)}$ は傾き。$y$ 軸の上の数は、どちらかな`],
        [`$${ptMx(...p.p)}$`, 'それは、求める直線が通るもう1つの点だよ'],
      ]),
    });
  throughTwo(b, u, v, {
    fig: (k) =>
      k === 'stair'
        ? g.scene([...old(0.45), ...neat(offAxis(g.stair('s', V(u), V(v)[0] - V(u)[0], V(v)[1] - V(u)[1], { tx: sMx(qsub(v[0], u[0])), ty: sMx(qsub(v[1], u[1])) }), scaleOf(g)), (q) => g.scene(q, '')), ...cross(false, false), ...given(false)], `左の点から、右へ ${alt(sMx(qsub(v[0], u[0])))}、たてへ ${alt(sMx(qsub(v[1], u[1])))}`)
        : g.scene([...old(0.45), ...g.line('f', qnum(m.a), qnum(m.b)), ...nameLine(g, 'fn', m, `y=${linPen(m)}`, { avoid: [...old(), ...given(), ...cross()] }), ...cross(), ...given()], `${altLin(m)} の直線が、2つの点を通る`),
  });
  return b.done({
    answer: `$y=${linMx(m)}$`,
    check: `2つの点を、式に入れてみよう。$x=${N(c[0])}$ で $y=${N(yAt(m, c[0]))}$、$x=${N(p.p[0])}$ で $y=${N(yAt(m, p.p[0]))}$。どちらの点も、ちゃんと通る！`,
    doneGoal: '直線の式が分かった！',
  });
}
export const axMod: Mod<Ax> = {
  kind: {
    k: 'ax',
    name: '軸の上で交わる直線',
    group: '表・式・グラフ',
    sub: '式を求める',
    form: '直線 $y=$ {0} と\n{a} の上で交わり\n点（{1}，{2}）を通る',
    f: [
      { name: '式', keys: ['x', 'frac', 'paren'], size: 'l' },
      { name: '点の x 座標', keys: ['frac'], ops: '-', size: 's' },
      { name: '点の y 座標', keys: ['frac'], ops: '-', size: 's' },
    ],
    o: [{ name: '軸', items: [{ v: 'x', t: 'x 軸' }, { v: 'y', t: 'y 軸' }] }],
    ex: [vals('ax', ['2x-4', '-1', '6'], ['x']), vals('ax', ['-3x+2', '4', '4'], ['y']), vals('ax', ['[1/2]x+3', '-3', '3'], ['x'])],
  },
  read: (v) => {
    const src = rLin(v.f[0]),
      on = rOpt(v, 0, ['x', 'y']);
    const p: [Rat, Rat] = [rNum(v.f[1], '点の x 座標', { max: 100, min: -100 }), rNum(v.f[2], '点の y 座標', { max: 100, min: -100 })];
    const c = crossOf(src.l, on);
    if (c[0].d > 12 || c[1].d > 12) throw new UserError('交わる点が、こまかい分数になります。もう少し、きりのよい数にしてください');
    if (qeq(c[0], p[0]) && qeq(c[1], p[1])) throw new UserError('その点は、直線が軸と交わる点と同じです。ちがう点を入れてください');
    if (qeq(c[0], p[0])) throw new UserError('2つの点の x が同じになり、一次関数になりません。点を変えてください');
    if (qeq(c[1], p[1])) throw new UserError('2つの点の y が同じになり、一次関数になりません。点を変えてください');
    if (qeq(yAt(src.l, p[0]), p[1])) throw new UserError('その点は、はじめの直線の上にあります。ちがう点を入れてください');
    const a = qdiv(qsub(p[1], c[1]), qsub(p[0], c[0])),
      b = qsub(c[1], qmul(a, c[0]));
    checkSize('傾き', a, 200);
    checkSize('切片', b, 1000);
    return { k: 'ax', src, on, p };
  },
  text: (p) => `y＝${alt(p.src.s)} と ${p.on} 軸上で交わり、${alt(ptMx(...p.p))} を通る直線`,
  ask: (p) => ({ text: `直線 $y=${p.src.s}$ と $${p.on}$ 軸の上で交わり、点 $${ptMx(...p.p)}$ を通る直線の式を求めよう。` }),
  start: () => '直線の式を求める',
  solve: solveAx,
};
