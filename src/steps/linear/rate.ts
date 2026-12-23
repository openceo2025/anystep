/* 変化の割合。
 *   rate … x が □ から □ まで増加するときの、変化の割合（または y の増加量）。反比例も、同じやり方でくらべる
 *   inc  … x の増加量から、y の増加量を求める
 *   rt   … 表から、変化の割合を読み取る
 * 図は、いつも「表の矢印」と「グラフの階段」を同時に見せる。よこ（だいだい）が x、たて（緑）が y。 */
import { Q, Q0, Q1, qabs, qadd, qdiv, qeq, qmul, qneg, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { FuncFig, HOP, HOP_TALL, evenStep, hop, hopsAll, stairsOn, type Hop } from '../../figure/funcfig.ts';
import { planeFor } from '../../figure/graph.ts';
import { curve, dotp, seg, type El, type P2, type Scene } from '../../figure/scene.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { calc, calc0, ctr, eq, say } from '../../kit/line.ts';
import type { Why } from '../../kit/theme.ts';
import { nodesStr, rExpr, rList, rNum, rOpt, vals } from '../../kit/vals.ts';
import { evalQ, type E } from '../../math/ast.ts';
import { nMx, pMx, qnum, sMx } from '../../math/num.ts';
import { Given, RATE_WORDS, alt, altLin, byValue, fOf, fitPlane, gainMx, linMx, linPen, midMx, nOf, neat, noPen, offAxis, pOf, rLin, sOf, subMx, subRows, whyRate, xBelow, yAt, type Lin, type Mod, type Src } from './core.ts';

/** わり算の書き方：整数どうしなら分数、そうでなければ ÷ */
export const over = (dy: Rat, dx: Rat, dec: boolean): string => {
  const int = (q: Rat): boolean => q.d === 1 || dec;
  return int(dy) && int(dx) ? `[#c{${nMx(dy, dec)}}/#b{${nMx(dx, dec)}}]` : `#c{${pMx(dy, dec)}}÷#b{${pMx(dx, dec)}}`;
};
/** わり算と、その答え。2/3 のように、はじめから約分できているときは、「2/3 = 2/3」と2回書かない */
export const overIs = (dy: Rat, dx: Rat, r: Rat, dec: boolean): string => (noPen(over(dy, dx, dec)) === nMx(r, dec) ? over(dy, dx, dec) : `${over(dy, dx, dec)}=#c{${nMx(r, dec)}}`);
/** 「変化の割合を求める式は、どれ？」の、まちがいの選択肢 */
const rateNg = (dy: Rat, dx: Rat, x2: Rat, y2: Rat, r: Rat, dec: boolean): [string, string][] => {
  const [v, h] = [`#c{${nMx(dy, dec)}}`, `#b{${pMx(dx, dec)}}`];
  return byValue(r, [
    dy.n !== 0 && [qdiv(dx, dy), `$${over(dx, dy, dec).replace('#c', '#x').replace('#b', '#c').replace('#x', '#b')}$`, '上と下が逆だよ。$x$ が 1 増えるときの量だから、わる数は $x$ の増加量'],
    x2.n !== 0 && [qdiv(y2, x2), `$${over(y2, x2, dec)}$`, '値そのものではなく、**増加量**どうしをわるよ'],
    [qmul(dy, dx), `$${v}×${h}$`, '1 あたりの量を出すには、どんな計算をしたかな'],
    [qsub(dy, dx), `$${v}-${h}$`, 'ひき算では「1 あたり」にならないよ'],
    [qadd(dy, dx), `$${v}+${h}$`, 'たし算では「1 あたり」にならないよ'],
  ]);
};
/** 「○ 増える」「○ 減る」 */
const by = (v: Rat, dec: boolean): string => (v.n < 0 ? `$${nMx(qneg(v), dec)}$ 減る` : v.n ? `$${nMx(v, dec)}$ 増える` : '変わらない');
/** 使える数か（図にできて、読める大きさ） */
function okY(...ys: Rat[]): void {
  for (const y of ys) if (Math.abs(qnum(y)) > 9999 || y.d > 100) throw new UserError('y の値が、大きすぎるか、こまかい分数になります。もう少し小さい数にしてください');
}
/** 図に出す階段を、うすくする（主役でないとき） */
const thin = (els: readonly El[], o: number = 0.35): El[] => els.map((e) => ({ ...e, o }));

/* ---- 変化の割合・y の増加量（rate） ---- */

export interface Rate {
  k: 'rate';
  s: string;
  /** 一次関数のとき */
  src?: Src;
  /** 反比例 y＝k/x のとき、k */
  inv?: Rat;
  x1: Rat;
  x2: Rat;
  want: 'r' | 'd';
}
/** y＝k/x の形なら k。ちがえば null */
function invOf(e: E): Rat | null {
  const f = (x: number): Rat | null => {
    try {
      return evalQ(e, { x: Q(x) });
    } catch {
      return null;
    }
  };
  const k = f(1);
  if (!k?.n) return null;
  for (const x of [2, 3, -1, 7]) {
    const y = f(x);
    if (!y || !qeq(qmul(y, Q(x)), k)) return null;
  }
  return k;
}
function readRate(v: Parameters<Mod<Rate>['read']>[0]): Rate {
  const e = rExpr(v.f[0], '式', { vars: 'x' });
  const s = nodesStr(v.f[0]);
  const x1 = rNum(v.f[1], 'はじめの x', { max: 100 }),
    x2 = rNum(v.f[2], 'おわりの x', { max: 100 });
  const want = rOpt(v, 0, ['r', 'd']);
  if (qeq(x1, x2)) throw new UserError('x が同じ数のままだと、増加量が 0 になってしまいます。ちがう数を入れてください');
  if (qnum(x1) > qnum(x2)) throw new UserError('「から」の数より、「まで」の数を大きくしてください');
  if ([x1, x2].some((x) => x.d > 12 && 100 % x.d !== 0)) throw new UserError('x の分母が大きすぎます。もう少し、きりのよい数にしてください');
  if (xBelow(e)) {
    const k = invOf(e);
    if (!k) throw new UserError('分母に x がある式は、y＝12/x のような反比例の式だけ調べられます');
    if (Math.abs(qnum(k)) > 200 || k.d > 1) throw new UserError('反比例の式の分子は、200 までの整数にしてください');
    if (qnum(x1) <= 0 && qnum(x2) >= 0) throw new UserError('反比例では、x が 0 のときの y がありません。0 をまたがない数にしてください');
    okY(qdiv(k, x1), qdiv(k, x2));
    return { k: 'rate', s, inv: k, x1, x2, want };
  }
  const src = rLin(v.f[0]);
  okY(yAt(src.l, x1), yAt(src.l, x2));
  return { k: 'rate', s, src, x1, x2, want };
}

/** 「変化の割合の意味」の題（同じ話をくり返さないための目印にも使う） */
export const ABOUT = '変化の割合って、何のこと？';
/** 変化の割合の意味：わり算すると「1 あたり」になる */
export function whyDivide(dx: Rat, dy: Rat, r: Rat, dec: boolean): Why {
  const n = qnum(dx);
  const f = (x: number): number => qnum(r) * x;
  const ok = Number.isInteger(n) && n >= 2 && n <= 6;
  const g = fitPlane([[0, 0], [ok ? n : 3, f(ok ? n : 3)], ...(r.n < 0 ? [[0, Math.abs(f(n)) * 0.16] as P2] : [])], { h: 214, least: 8, leastY: 6 });
  const line = g.line('f', qnum(r), 0, { o: 0.45 });
  const N = (q: Rat): string => nMx(q, dec);
  const play: Scene[] = ok
    ? [
        g.scene([...line, ...g.stair('s', [0, 0], n, f(n), { tx: sMx(dx, dec), ty: sMx(dy, dec) })], `右へ ${alt(N(dx))}、たてへ ${alt(sMx(dy, dec))} の大きな階段`),
        g.scene([...line, ...stairsOn(g, 'u', f, Array.from({ length: n + 1 }, (_, i) => i), { tx: (i) => (i === 0 ? '+1' : undefined), ty: (i) => (i === 0 || i === n - 1 ? sMx(r, dec) : undefined) })], `右へ 1、たてへ ${alt(sMx(r, dec))} の小さな階段が ${n} 段`),
      ]
    : [];
  return why(
    ABOUT,
    '$x$ が **1 増えたとき**に、$y$ がどれだけ増えるか。$y$ の増加量を $x$ の増加量でわると、1 あたりの量が出る。',
    [
      ...(ok ? [{ play, note: `よこ $${N(dx)}$、たて $${N(dy)}$ の階段を、よこ $1$ ずつに分けると、1段は $${N(r)}$`, ms: 1200 }] : []),
      { lines: [ctr(`"変化の割合"=${RATE_WORDS}`)], note: '「1分あたり」「1個あたり」を求めるときと、同じ考え方' },
    ],
    '分母は **x の増加量**。上と下を逆にすると、「$y$ が 1 増えるときの $x$」になってしまう。',
  );
}

function solveRateL(p: Rate, src: Src): ReturnType<Mod<Rate>['solve']> {
  const { l } = src,
    { x1, x2 } = p,
    b = steps(),
    G = new Given(src);
  const dec = l.dec;
  const dx = qsub(x2, x1),
    y1 = yAt(l, x1),
    y2 = yAt(l, x2),
    dy = qsub(y2, y1);
  const N = (q: Rat): string => nMx(q, dec),
    S = (q: Rat): string => sMx(q, dec),
    P = (q: Rat): string => pMx(q, dec);
  const rate = p.want === 'r';
  const isTall = (q: Rat): boolean => q.d !== 1 && !(dec && 1000 % q.d === 0);
  const F = new FuncFig({ xs: [x1, x2], ys: [y1, y2], top: isTall(dx) ? HOP_TALL : HOP, bottom: isTall(dy) ? HOP_TALL : HOP, dec, extra: [[0, 0]], align: false });
  const f = fOf(l),
    X1 = qnum(x1),
    X2 = qnum(x2),
    n = qnum(dx);
  const line = F.g.line('f', qnum(l.a), qnum(l.b), { o: 0.4 });
  const band = seg('dx', [X1, 0], [X2, 0], { pen: 'b', w: 7, o: 0.55 });
  const big = (o: { t?: boolean; faint?: boolean } = {}): El[] => {
    const s = neat(offAxis(F.g.stair('s', [X1, f(X1)], n, f(X2) - f(X1), o.t === false ? {} : { tx: S(dx), ty: S(dy) }), F.board!), (q) => F.scene({ on: q, alt: '' }));
    return o.faint ? thin(s) : s;
  };
  const hx = hop('x', 0, 1, S(dx)),
    hy = hop('y', 0, 1, S(dy));
  const units = Number.isInteger(n) && n >= 2 && n <= 8;
  const small = (): El[] => (units ? neat(stairsOn(F.g, 'u', f, Array.from({ length: n + 1 }, (_, i) => X1 + i), { tx: (i) => (i === 0 ? '+1' : undefined), ty: (i) => (i === (l.a.n < 0 ? 0 : n - 1) ? S(l.a) : undefined), ky: F.board!.ky }), (q) => F.scene({ on: q, alt: '' })) : big());
  const ys = `x が ${alt(N(x1))} のとき ${alt(N(y1))}、${alt(N(x2))} のとき ${alt(N(y2))}`;

  b.start(G.line(), {
    label: '問題の式',
    goal: rate ? '変化の割合を求める' : '$y$ の増加量を求める',
    desc: `$x$ が $${N(x1)}$ から $${N(x2)}$ まで増えるとき、$y$ がどう変わるかを調べる`,
    fig: F.scene({ y: 'none', on: line, alt: `${altLin(l)} のグラフ。上の表は、x が ${alt(N(x1))} と ${alt(N(x2))} で、y はまだ空いている` }),
  });
  G.tidy(b);
  b.add(calc0(`(xの増加量)=#b{${N(x2)}}-${P(x1)}=#b{${N(dx)}}`), {
    label: 'x の増加量を求める',
    goal: '$x$ がどれだけ増えたかを求める',
    desc: '増加量は「**あとの値 − 前の値**」',
    fig: F.scene({ y: 'none', hops: [hx], on: [...line, band], alt: `x が ${alt(N(x1))} から ${alt(N(x2))} まで、${alt(N(dx))} 増えた` }),
    quiz: choose('$x$ の増加量は、いくつ？', `$${N(dx)}$`, [
      [`$${N(qadd(x1, x2))}$`, 'たすのではなく、どれだけ増えたかを考えよう'],
      [`$${N(x2)}$`, 'それは、あとの $x$ の値そのものだよ'],
      [`$${N(qneg(dx))}$`, 'あとの値から、前の値をひくよ'],
      [`$${N(qadd(dx, Q1))}$`, `$${N(x1)}$ に、いくつたすと $${N(x2)}$ になるかな`],
    ]),
    fresh: true,
  });
  b.group({
    label: 'y の値を求める',
    goal: `$x=${N(x1)}$、$x=${N(x2)}$ のときの $y$ を求める`,
    desc: `$x=${N(x1)}$ のとき $y=${N(y1)}$、$x=${N(x2)}$ のとき $y=${N(y2)}$`,
    quiz: choose(`$x=${N(x2)}$ のとき、$y$ の値は？`, `$y=${N(y2)}$`, [
      l.b.n !== 0 && [`$y=${N(qmul(l.a, x2))}$`, `$${S(l.b)}$ を、わすれずに計算しよう`],
      [`$y=${N(qadd(qadd(l.a, x2), l.b))}$`, `$${linMx({ ...l, b: Q0 })}$ は、$${N(l.a)}×x$ のことだよ`],
      [`$y=${N(qneg(y2))}$`, '符号を、もう一度たしかめよう'],
      [`$y=${N(y1)}$`, `$x=${N(x2)}$ のほうを計算しよう`],
      [`$y=${N(qadd(y2, l.a))}$`, 'かけ算を、もう一度たしかめよう'],
    ]),
  });
  b.step(subRows(l, [x1]), { label: 'はじめの y を求める', desc: `式の $x$ に $${N(x1)}$ を入れる`, fig: F.scene({ y: [0], pick: { 0: 'b' }, hops: [hx], on: [...line, band], alt: `x が ${alt(N(x1))} のとき、y は ${alt(N(y1))}` }), fresh: true });
  b.step(subRows(l, [x2]), { label: 'おわりの y を求める', desc: `式の $x$ に $${N(x2)}$ を入れる`, fig: F.scene({ pick: { 1: 'b' }, hops: [hx], on: [...line, band], alt: ys }), fresh: true });
  b.add(calc0(`(yの増加量)=#c{${N(y2)}}-${P(y1)}=#c{${N(dy)}}`), {
    label: 'y の増加量を求める',
    goal: '$y$ がどれだけ増えたかを求める',
    desc: dy.n < 0 ? `$${N(y1)}$ から $${N(y2)}$ へ減った。減ったときの増加量は、**負の数**` : `あとの $y$ から、前の $y$ をひく。グラフでは、たての矢印の長さ`,
    fig: F.scene({ hops: [hx, hy], on: [...line, ...big()], alt: `グラフの上の階段。右へ ${alt(S(dx))}、たてへ ${alt(S(dy))}` }),
    quiz: choose('$y$ の増加量は、いくつ？', `$${N(dy)}$`, [
      [`$${N(qneg(dy))}$`, 'あとの $y$ から、前の $y$ をひくよ'],
      [`$${N(qadd(y1, y2))}$`, 'たすのではなく、どれだけ増えたかを考えよう'],
      [`$${N(y2)}$`, 'それは、あとの $y$ の値そのものだよ'],
      [`$${N(dx)}$`, 'それは、$x$ の増加量だよ'],
    ]),
    fresh: true,
    why: whyNeg(y1, y2, dy, dec),
  });
  if (!rate) {
    b.add([calc0('(yの増加量)=#c{a}×#b{(xの増加量)}'), calc(`#c{${N(l.a)}}×#b{${P(dx)}}=#c{${N(dy)}}`)], {
      label: 'a を使って確かめる',
      goal: '$a$ を使って、同じ答えになるかを見る',
      desc: `$x$ が 1 増えると $y$ は ${by(l.a, dec)}。それが $${N(dx)}$ 回分`,
      fig: F.scene({ hops: [hx, hy], on: [...line, ...(units ? [...big({ t: false, faint: true }), ...small()] : big())], alt: units ? `右へ 1、たてへ ${alt(S(l.a))} の階段が ${alt(N(dx))} 段` : `右へ ${alt(S(dx))}、たてへ ${alt(S(dy))}` }),
      why: whyRate(l, x1, x2),
      fresh: true,
    });
    return b.done({
      answer: `$y$ の増加量は $${N(dy)}$`,
      check: `はじめの $y=${N(y1)}$ に $${N(dy)}$ をたすと $${N(y1)}${S(dy)}=${N(y2)}$。おわりの $y$ と同じになった！`,
      doneGoal: '$y$ の増加量が分かった！',
    });
  }
  b.group({
    label: 'わり算をする',
    goal: '$y$ の増加量を、$x$ の増加量でわる',
    desc: `$x$ が 1 増えるごとに、$y$ は ${by(l.a, dec)}`,
    quiz: choose('変化の割合を求める式は、どれ？', `$${over(dy, dx, dec)}$`, rateNg(dy, dx, x2, y2, l.a, dec)),
  });
  b.step(calc0(`(変化の割合)=${RATE_WORDS}`), { label: '式を思い出す', desc: `下に $x$ の増加量、上に $y$ の増加量`, fresh: true });
  b.step(calc(overIs(dy, dx, l.a, dec)), {
    label: 'あてはめて計算する',
    desc: units ? `大きな階段を、よこ $1$ ずつに分けると、1段の高さは $${N(l.a)}$` : `$${N(dy)}$ を $${N(dx)}$ でわると $${N(l.a)}$`,
    fig: F.scene({ hops: [hx, hy], on: [...line, ...(units ? [...big({ t: false, faint: true }), ...small()] : big())], alt: units ? `右へ 1、たてへ ${alt(S(l.a))} の階段が ${alt(N(dx))} 段` : `右へ ${alt(S(dx))}、たてへ ${alt(S(dy))}` }),
    why: whyDivide(dx, dy, l.a, dec),
  });
  b.add([eq('y', linPen(l)), calc0(`(変化の割合)=#c{a}=#c{${N(l.a)}}`)], {
    label: '式の a とくらべる',
    goal: '式を見て、答えを確かめる',
    desc: `式 $y=${linMx(l)}$ の $x$ についている数も $${N(l.a)}$。一次関数の変化の割合は、いつも $a$ と同じ`,
    fig: F.scene({ hops: [hx, hy], on: [...F.g.line('f', qnum(l.a), qnum(l.b)), ...small()], eq: `y=${linPen(l)}`, alt: `${altLin(l)} の直線。どこでも、右へ 1 進むと ${alt(S(l.a))}` }),
    why: whyRate(l, x1, x2),
    quiz: choose(`$x$ が $${N(x2)}$ から $${N(qadd(x2, Q1))}$ まで増加するときの変化の割合は？`, `$${N(l.a)}$ のまま`, [
      [`$${N(l.a)}$ より大きくなる`, 'グラフの、かたむきのようすを見よう'],
      [`$${N(l.a)}$ より小さくなる`, 'グラフの、かたむきのようすを見よう'],
      ['計算しないと分からない', '一次関数では、場所が変わるとどうなるかな'],
    ]),
    fresh: true,
  });
  const c0 = qeq(x1, Q0) ? Q1 : Q0,
    c1 = qadd(c0, Q1);
  return b.done({
    answer: `変化の割合は $${N(l.a)}$`,
    check: `ほかの所でも調べてみよう。$x$ が $${N(c0)}$ から $${N(c1)}$ まで増えると、$y$ は $${N(yAt(l, c0))}$ から $${N(yAt(l, c1))}$。増加量は $${N(yAt(l, c1))}-${P(yAt(l, c0))}=${N(l.a)}$ で、やっぱり $${N(l.a)}$！`,
    doneGoal: '変化の割合が分かった！',
  });
}
/** 増加量の符号の意味 */
const whyNeg = (y1: Rat, y2: Rat, dy: Rat, dec: boolean): Why =>
  why(
    dy.n < 0 ? '減ったのに、増加量というの？' : '増加量は、どちらからひくの？',
    dy.n < 0 ? '増加量が**負の数**なら「減った」という意味。増えたときも減ったときも、同じ「増加量」で表せる。' : '「**あとの値 − 前の値**」と決めておく。こうすると、増えたら正の数、減ったら負の数になる。',
    [{ lines: [calc0(`#c{${nMx(y2, dec)}}-${pMx(y1, dec)}`), calc(`#c{${nMx(dy, dec)}}`)], note: `$${nMx(y1, dec)}$ から $${nMx(y2, dec)}$ へ。$${nMx(y1, dec)}${sMx(dy, dec)}=${nMx(y2, dec)}$` }],
    'ひく順番を、$x$ と $y$ で変えないこと。どちらも「あと − 前」。',
  );

function solveRateI(p: Rate, k: Rat): ReturnType<Mod<Rate>['solve']> {
  const { x1, x2 } = p,
    b = steps();
  const f = (x: Rat): Rat => qdiv(k, x),
    fn = (x: number): number => qnum(k) / x;
  const pos = qnum(x1) > 0;
  /* くらべるための、もう1つの区間（表のとなりの列） */
  const [u1, u2] = pos ? [x2, qmul(x2, Q(2))] : [qmul(x1, Q(2)), x1];
  const xs = pos ? [x1, x2, u2] : [u1, x1, x2],
    i0 = pos ? 0 : 1,
    j0 = pos ? 1 : 0;
  const y1 = f(x1),
    y2 = f(x2),
    dx = qsub(x2, x1),
    dy = qsub(y2, y1),
    r = qdiv(dy, dx);
  const v1 = f(u1),
    v2 = f(u2),
    ex = qsub(u2, u1),
    ey = qsub(v2, v1),
    r2 = qdiv(ey, ex);
  const N = (q: Rat): string => nMx(q),
    tall = [dy, ey].some((q) => q.d !== 1);
  const F = new FuncFig({ xs, ys: (x) => f(x), top: [dx, ex].some((q) => q.d !== 1) ? HOP_TALL : HOP, bottom: tall ? HOP_TALL : HOP, extra: [[0, 0], ...(pos && dy.n < 0 ? [[0, qnum(y1) * 1.14] as P2] : [])], align: false });
  const g = F.g;
  const cur = (o: number = 0.45): El[] => g.hyper('f', qnum(k), { o });
  const st = (id: string, a: Rat, d: Rat, e: Rat, t: boolean = true): El[] => neat(offAxis(g.stair(id, [qnum(a), fn(qnum(a))], qnum(d), qnum(e), t ? { tx: sMx(d), ty: sMx(e) } : {}), F.board!), (q) => F.scene({ on: q, alt: '' }));
  const h1: Hop[] = [hop('x', i0, i0 + 1, sMx(dx)), hop('y', i0, i0 + 1, sMx(dy))],
    h2: Hop[] = [hop('x', j0, j0 + 1, sMx(ex)), hop('y', j0, j0 + 1, sMx(ey))];
  const own = [i0, i0 + 1],
    rate = p.want === 'r';
  const band = seg('dx', [qnum(x1), 0], [qnum(x2), 0], { pen: 'b', w: 7, o: 0.55 });
  const form = (x: Rat, y: Rat): string => (x.d === 1 ? `[${nMx(k)}/#b{${N(x)}}]=#c{${N(y)}}` : `${nMx(k)}÷#b{${pMx(x)}}=#c{${N(y)}}`);

  b.start(eq('y', p.s), {
    label: '問題の式',
    goal: rate ? '変化の割合を求める' : '$y$ の増加量を求める',
    desc: '$x$ が分母にあるので、これは**反比例**。一次関数と同じやり方で、変わり方を調べる',
    fig: F.scene({ y: 'none', on: cur(), alt: `反比例のグラフ（双曲線）。表の y はまだ空いている` }),
  });
  b.add(calc0(`(xの増加量)=#b{${N(x2)}}-${pMx(x1)}=#b{${N(dx)}}`), {
    label: 'x の増加量を求める',
    goal: '$x$ がどれだけ増えたかを求める',
    desc: '増加量は「**あとの値 − 前の値**」',
    fig: F.scene({ y: 'none', hops: [h1[0]], on: [...cur(), band], alt: `x が ${alt(N(x1))} から ${alt(N(x2))} まで、${alt(N(dx))} 増えた` }),
    fresh: true,
  });
  b.group({
    label: 'y の値を求める',
    goal: `$x=${N(x1)}$、$x=${N(x2)}$ のときの $y$ を求める`,
    desc: `$x=${N(x1)}$ のとき $y=${N(y1)}$、$x=${N(x2)}$ のとき $y=${N(y2)}$`,
    quiz: choose(`$x=${N(x2)}$ のとき、$y$ の値は？`, `$y=${N(y2)}$`, [
      [`$y=${N(qmul(k, x2))}$`, '分数の線は、わり算の意味だよ'],
      [`$y=${N(qneg(y2))}$`, '符号を、もう一度たしかめよう'],
      [`$y=${N(y1)}$`, `$x=${N(x2)}$ のほうを計算しよう`],
      [`$y=${N(qsub(k, x2))}$`, 'ひくのではなく、わるよ'],
    ]),
  });
  b.step(eq('y', form(x1, y1)), { label: 'はじめの y を求める', desc: `式の $x$ に $${N(x1)}$ を入れる`, fig: F.scene({ y: [own[0]], pick: { [own[0]]: 'b' }, hops: [h1[0]], on: [...cur(), band], alt: `x が ${alt(N(x1))} のとき、y は ${alt(N(y1))}` }), fresh: true });
  b.step(eq('y', form(x2, y2)), {
    label: 'おわりの y を求める',
    desc: `式の $x$ に $${N(x2)}$ を入れる`,
    fig: F.scene({ y: own, pick: { [own[1]]: 'b' }, hops: [h1[0]], on: [...cur(), band], alt: `x が ${alt(N(x2))} のとき、y は ${alt(N(y2))}` }),
    fresh: true,
    ...(rate ? {} : { why: { ...whyInv(k, pos), title: '一次関数のように、かけ算では出せないの？', rule: '「$a×(xの増加量)$」が使えるのは、グラフが**直線**になる一次関数だけ。反比例では、$y$ の値を2つ求めて、ひく。' } }),
  });
  b.add(calc0(`(yの増加量)=#c{${N(y2)}}-${pMx(y1)}=#c{${N(dy)}}`), {
    label: 'y の増加量を求める',
    goal: '$y$ がどれだけ増えたかを求める',
    desc: dy.n < 0 ? `$${N(y1)}$ から $${N(y2)}$ へ減った。減ったときの増加量は、**負の数**` : `$${N(y1)}$ から $${N(y2)}$ へ増えた`,
    fig: F.scene({ y: own, hops: h1, on: [...cur(), ...st('s', x1, dx, dy)], alt: `右へ ${alt(sMx(dx))}、たてへ ${alt(sMx(dy))} の階段` }),
    why: whyNeg(y1, y2, dy, false),
    quiz: choose('$y$ の増加量は、いくつ？', `$${N(dy)}$`, [
      [`$${N(qneg(dy))}$`, 'あとの $y$ から、前の $y$ をひくよ'],
      [`$${N(qadd(y1, y2))}$`, 'たすのではなく、どれだけ増えたかを考えよう'],
      [`$${N(y2)}$`, 'それは、あとの $y$ の値そのものだよ'],
      [`$${N(dx)}$`, 'それは、$x$ の増加量だよ'],
    ]),
    fresh: true,
  });
  if (!rate)
    return b.done({
      answer: `$y$ の増加量は $${N(dy)}$`,
      check: `はじめの $y=${N(y1)}$ に $${N(dy)}$ をたすと $${N(y1)}${sMx(dy)}=${N(y2)}$。おわりの $y$ と同じになった！`,
      doneGoal: '$y$ の増加量が分かった！',
    });
  b.add([calc0(`(変化の割合)=${RATE_WORDS}`), calc(overIs(dy, dx, r, false))], {
    label: 'わり算をする',
    goal: '$y$ の増加量を、$x$ の増加量でわる',
    desc: `この間では、$x$ が 1 増えるごとに、**ならすと** ${by(r, false)}`,
    fig: F.scene({ y: own, hops: h1, on: [...cur(), ...st('s', x1, dx, dy), seg('ch', [qnum(x1), fn(qnum(x1))], [qnum(x2), fn(qnum(x2))], { pen: 'e', w: 2.2, dash: true })], alt: `2つの点を結んだ線の、かたむきが変化の割合` }),
    why: whyDivide(dx, dy, r, false),
    quiz: choose('変化の割合を求める式は、どれ？', `$${over(dy, dx, false)}$`, rateNg(dy, dx, x2, y2, r, false)),
    fresh: true,
  });
  /* もう約分できているときは、同じ分数を2行つづけて書かない */
  b.add([calc0(`"${pos ? 'つぎ' : '前'}の区間"=${over(ey, ex, false)}`), ...(noPen(over(ey, ex, false)) === N(r2) ? [] : [calc(`#c{${N(r2)}}`)])], {
    label: 'ほかの区間とくらべる',
    goal: 'ほかの所でも、同じ割合になるかを見る',
    desc: `$x$ が $${N(u1)}$ から $${N(u2)}$ まで増えるときは $${N(r2)}$。$${N(r)}$ とは**ちがう**`,
    fig: F.scene({ hops: [...h1, ...h2], on: [...cur(0.8), ...st('s', x1, dx, dy, false), ...st('q', u1, ex, ey, false), seg('ch', [qnum(x1), fn(qnum(x1))], [qnum(x2), fn(qnum(x2))], { pen: 'e', w: 2.2, dash: true }), seg('ch2', [qnum(u1), fn(qnum(u1))], [qnum(u2), fn(qnum(u2))], { pen: 'e', w: 2.2, dash: true })], alt: `2つの区間の階段。高さも、かたむきも、ちがっている` }),
    why: whyInv(k, pos),
    quiz: choose('ほかの区間でも、変化の割合は同じになる？', '区間によって変わる', [
      [`いつも $${N(r)}$ になる`, '曲線のかたむきが、場所によってどうなっているか見よう'],
      [`いつも $${nMx(k)}$ になる`, '反比例で、いつも同じになるのは $x×y$ だよ'],
      ['いつも $0$ になる', '$y$ は、ちゃんと変わっているよ'],
    ]),
    fresh: true,
  });
  return b.done({
    answer: `変化の割合は $${N(r)}$（区間によって変わる）`,
    check: `$${N(x1)}$ から $${N(x2)}$ まで、$${N(r)}$ が $${N(dx)}$ 回分で $${N(r)}×${pMx(dx)}=${N(dy)}$。$y$ の増加量と合っている！\nいつも同じになるのは、一次関数だけ。`,
    doneGoal: '反比例の変化の割合が分かった！',
  });
}
function whyInv(k: Rat, pos: boolean): Why {
  const K = qnum(k),
    m = Math.abs(K);
  const n = m >= 6 ? 4 : 3,
    xs = Array.from({ length: n }, (_, i) => (pos ? i + 1 : i - n));
  const g = planeFor([[0, 0], ...xs.map((x): P2 => [x, K / x])], { h: 214, least: 5, cx: 9, cy: 9 });
  const fn = (x: number): number => K / x;
  const at = (i: number): Scene => {
    const d = qsub(qdiv(k, Q(xs[i + 1])), qdiv(k, Q(xs[i])));
    return g.scene([...g.hyper('f', K, { o: 0.6 }), ...g.stair('s', [xs[i], fn(xs[i])], 1, fn(xs[i + 1]) - fn(xs[i]), { tx: '+1', ty: sMx(d) })], `x が ${xs[i]} から ${xs[i + 1]} までのとき、y は ${alt(sMx(d))}`);
  };
  return why(
    'なぜ、場所によってちがうの？',
    '反比例のグラフは**曲線**。急な所とゆるやかな所があるので、$x$ が同じだけ増えても、$y$ の変わり方がちがう。',
    [{ play: xs.slice(1).map((_, i) => at(i)), note: '$x$ を 1 ずつ増やしていくと、たての長さがどんどん変わる' }, { text: '一次関数のグラフは**直線**。急さがどこでも同じなので、変化の割合もいつも同じ。' }],
    '「変化の割合は、いつも $a$」と言えるのは、一次関数だけ。',
  );
}

export const rateMod: Mod<Rate> = {
  kind: {
    k: 'rate',
    name: '変化の割合',
    group: '変化の割合',
    sub: 'x が □ から □ まで増加',
    form: '$y=$ {0}\n$x$ が {1} から {2} まで\n増加するときの\n{a}',
    f: [
      { name: '式', keys: ['x', 'frac', 'paren'], size: 'l' },
      { name: 'はじめの x', keys: ['frac'], ops: '-.', size: 's' },
      { name: 'おわりの x', keys: ['frac'], ops: '-.', size: 's' },
    ],
    o: [{ name: '求めるもの', items: [{ v: 'r', t: '変化の割合' }, { v: 'd', t: 'yの増加量' }] }],
    ex: [vals('rate', ['2x+3', '1', '4'], ['r']), vals('rate', ['-3x+5', '-1', '3'], ['r']), vals('rate', ['[2/3]x-1', '3', '9'], ['r']), vals('rate', ['4x-1', '2', '5'], ['d']), vals('rate', ['[12/x]', '1', '3'], ['r']), vals('rate', ['-[6/x]', '-3', '-1'], ['r'])],
    note: '$[12/x]$ のような反比例の式も調べられる',
  },
  read: readRate,
  text: (p) => `y＝${alt(p.s)}、x が ${alt(nMx(p.x1, !!p.src?.l.dec))}→${alt(nMx(p.x2, !!p.src?.l.dec))} の${p.want === 'r' ? '変化の割合' : ' y の増加量'}`,
  ask: (p) => ({
    text: `${p.inv ? '反比例' : '一次関数'}の式について、$x$ が $${nMx(p.x1, !!p.src?.l.dec)}$ から $${nMx(p.x2, !!p.src?.l.dec)}$ まで増加するときの、${p.want === 'r' ? '**変化の割合**' : '**$y$ の増加量**'.replace('**$y$ の増加量**', '$y$ の**増加量**')}を求めよう。`,
    lines: [eq('y', p.s)],
  }),
  start: (p) => (p.want === 'r' ? '変化の割合を求める' : '$y$ の増加量を求める'),
  solve: (p) => (p.src ? solveRateL(p, p.src) : solveRateI(p, p.inv!)),
};

/* ---- x の増加量から、y の増加量（inc） ---- */

export interface Inc {
  k: 'inc';
  src: Src;
  d: Rat;
}
function readInc(v: Parameters<Mod<Inc>['read']>[0]): Inc {
  const src = rLin(v.f[0]),
    d = rNum(v.f[1], 'x の増加量', { max: 100 });
  if (!d.n) throw new UserError('x の増加量が 0 だと、y も変わりません。0 でない数を入れてください');
  if (d.d > 12 && 100 % d.d !== 0) throw new UserError('x の増加量の分母が大きすぎます。もう少し、きりのよい数にしてください');
  okY(qmul(src.l.a, d));
  return { k: 'inc', src, d };
}
function solveInc(p: Inc): ReturnType<Mod<Inc>['solve']> {
  const { l } = p.src,
    { d } = p,
    b = steps(),
    G = new Given(p.src);
  const dec = l.dec,
    N = (q: Rat): string => nMx(q, dec),
    S = (q: Rat): string => sMx(q, dec),
    P = (q: Rat): string => pMx(q, dec);
  const dy = qmul(l.a, d),
    D = qnum(d),
    f = fOf(l);
  /* 階段は、はじめ x＝0 から。最後に、直線にそって少しすべらせる（どこから始めても同じ、を見せる） */
  const slide = Math.max(1, Math.round(Math.abs(D) / 3)) * (D < 0 ? -1 : 1);
  const lift = Math.max(1, Math.abs(f(D) - f(0)) * 0.14);
  const g = fitPlane([[0, f(0)], [D, f(D)], [slide + D, f(slide + D)], [0, f(0) + (l.a.n * D < 0 ? lift : 0)]], { h: 236, least: 9, leastY: 7 });
  const line = (o: number = 0.45): El[] => g.line('f', qnum(l.a), qnum(l.b), { o });
  const units = Number.isInteger(D) && D >= 2 && D <= 8;
  const one = (n: number): El[] => neat(stairsOn(g, 'u', f, Array.from({ length: n + 1 }, (_, i) => i), { tx: (i) => (i === 0 ? '+1' : undefined), ty: (i) => (i === n - 1 ? S(l.a) : undefined) }), (q) => g.scene(q, ''));
  const raw = (x0: number): El[] => g.stair('s', [x0, f(x0)], D, f(x0 + D) - f(x0), { tx: S(d), ty: S(dy) });
  /* 「＋○」の場所は、すべり終わった所で決めて、とちゅうも同じ場所（矢印から見て）にする */
  const end = raw(slide),
    good = neat(end, (q) => g.scene(q, ''));
  const stair = (x0: number): El[] =>
    raw(x0).map((e, i) => {
      const [a, z] = [end[i], good[i]];
      return e.k === 'txt' && a.k === 'txt' && z.k === 'txt' ? { ...z, p: [e.p[0] + z.p[0] - a.p[0], e.p[1] + z.p[1] - a.p[1]] } : e;
    });
  const big = (x0: number): El[] => [...stair(x0), dotp('p0', [x0, f(x0)], { r: 4.8 }), dotp('p1', [x0 + D, f(x0 + D)], { r: 4.8 })];
  const inRange = 1 <= g.x1 && f(1) <= g.y1 && f(1) >= g.y0;

  b.start(G.line(), {
    label: '問題の式',
    goal: '$y$ の増加量を求める',
    desc: `$x$ が $${N(d)}$ ${d.n < 0 ? `増える（$${N(qneg(d))}$ 減る）` : '増える'}とき、$y$ がいくつ増えるかを考える`,
    fig: g.scene(line(0.9), `${altLin(l)} のグラフ`),
  });
  G.tidy(b);
  b.add([eq('y', linPen(l)), calc0(`(変化の割合)=#c{${N(l.a)}}`)], {
    label: '変化の割合を読み取る',
    goal: '$x$ が 1 増えたとき、$y$ がいくつ増えるかを読み取る',
    desc: `一次関数の変化の割合は、$x$ についている数。$x$ が $1$ 増えると、$y$ は ${by(l.a, dec)}`,
    fig: g.scene([...line(), ...(inRange ? one(1) : [])], `右へ 1 進むと、たてへ ${alt(S(l.a))}`),
    why: whyRate(l, Q0, D > 0 ? d : Q(3)),
    quiz: choose('$x$ が $1$ 増えると、$y$ はどう変わる？', by(l.a, dec), [
      l.b.n !== 0 && [by(l.b, dec), `$${S(l.b)}$ は切片。増え方には関係しないよ`],
      [by(qneg(l.a), dec), '$a$ の符号を見よう'],
      l.b.n !== 0 && [by(qadd(l.a, l.b), dec), '$x$ についている数だけを見よう'],
      !qeq(l.a, Q1) && ['$1$ 増える', '$x$ の増加量ではなく、$y$ の増加量だよ'],
    ]),
    fresh: true,
  });
  b.add([calc0('(yの増加量)=#c{a}×#b{(xの増加量)}'), calc(`#c{${N(l.a)}}×#b{${P(d)}}`)], {
    label: '何回分かを考える',
    goal: '変化の割合に、$x$ の増加量をかける',
    desc: units ? `$x$ が 1 増えるごとに $${N(l.a)}$。それが $${N(d)}$ 回分` : `変化の割合 $${N(l.a)}$ に、$x$ の増加量 $${N(d)}$ をかける`,
    fig: g.scene([...line(), ...(units ? one(D) : inRange ? one(1) : [])], units ? `右へ 1、たてへ ${alt(S(l.a))} の階段が ${D} 段` : `右へ 1 進むと、たてへ ${alt(S(l.a))}`),
    why: whyNoB(l, d),
    quiz: choose('$y$ の増加量を求める式は、どれ？', `$${N(l.a)}×${P(d)}$`, byValue(dy, [
      [qadd(dy, l.b), `$${N(l.a)}×${P(d)}${S(l.b)}$`, `それは $x=${N(d)}$ のときの $y$ の**値**。増加量とは、ちがうよ`],
      [qadd(l.a, d), `$${N(l.a)}+${P(d)}$`, `$1$ 増えるごとの量が、$${N(d)}$ 回分だよ`],
      [qdiv(l.a, d), `$${N(l.a)}÷${P(d)}$`, '回数の分だけ増えるから、わり算ではないよ'],
      l.b.n !== 0 && [qmul(l.b, d), `$${N(l.b)}×${P(d)}$`, `$${N(l.b)}$ は切片。増え方を決めるのは、どの数かな`],
      [qsub(l.a, d), `$${N(l.a)}-${P(d)}$`, `$1$ 増えるごとの量が、$${N(d)}$ 回分だよ`],
    ])),
    fresh: true,
  });
  b.add(calc(`#c{${N(dy)}}`), {
    label: '計算する',
    goal: '$y$ の増加量を求める',
    desc: `グラフのどこから始めても、${D > 0 ? '右' : '左'}へ $${N(qabs(d))}$ 進むと、${dy.n < 0 ? '下' : '上'}へ $${N(qabs(dy))}$ 動く`,
    fig: g.scene([...line(0.9), ...big(slide)], `右へ ${alt(S(d))}、たてへ ${alt(S(dy))} の階段を、直線にそって動かした`),
    tween: (t) => g.scene([...line(0.9), ...big(slide * t)], '階段が、直線にそって動く'),
    ms: 1500,
  });
  return b.done({
    answer: `$y$ の増加量は $${N(dy)}$`,
    check: `$x$ が $0$ から $${N(d)}$ まで${D > 0 ? '増える' : '変わる'}ときで調べると、$y$ は $${N(l.b)}$ から $${N(yAt(l, d))}$。$${N(yAt(l, d))}-${P(l.b)}=${N(dy)}$ で、合っている！`,
    doneGoal: '$y$ の増加量が分かった！',
  });
}
/** なぜ、切片を使わないのか */
const whyNoB = (l: Lin, d: Rat): Why => {
  const D = l.b.n ? sOf(l, l.b) : '';
  return why(
    l.b.n ? `$${D}$ は、使わなくていいの？` : 'なぜ、かけ算になるの？',
    l.b.n ? `増加量は、2つの $y$ の**差**。どちらの $y$ にも $${D}$ が入っているので、ひくと**消えてしまう**。` : `$x$ が 1 増えるごとに、$y$ は $${nOf(l, l.a)}$ ずつ変わる。同じ数を何回もたすので、かけ算。`,
    [
      { lines: [d, Q0].map((x) => eq('y', noPen(subMx(l, x)) === midMx(l, x) ? subMx(l, x) : `${subMx(l, x)}=${midMx(l, x)}`)), note: `$x=${nOf(l, d)}$ のときと、$x=0$ のとき` },
      { lines: [calc0(`(${midMx(l, d)})-(${midMx(l, 0)})`), calc(`#c{${nOf(l, qmul(l.a, d))}}`)], note: l.b.n ? `$${D}$ は、どちらにもあるので、差には残らない` : `差は $${nOf(l, l.a)}×${pOf(l, d)}$` },
    ],
    `$x$ の増加量を、$x$ の**値**として式に代入しないこと。増加量は「いくつ増えたか」で、「いくつになったか」ではないよ。`,
  );
};
export const incMod: Mod<Inc> = {
  kind: {
    k: 'inc',
    name: 'yの増加量',
    group: '変化の割合',
    sub: 'xの増加量から求める',
    form: '$y=$ {0}\n$x$ の増加量が {1} のときの、\n$y$ の増加量',
    f: [
      { name: '式', keys: ['x', 'frac', 'paren'], size: 'l' },
      { name: 'x の増加量', keys: ['frac'], ops: '-.', size: 's' },
    ],
    ex: [vals('inc', ['2x+3', '4']), vals('inc', ['-3x+1', '2']), vals('inc', ['[3/4]x-2', '8']), vals('inc', ['5x-4', '-2'])],
  },
  read: readInc,
  text: (p) => `y＝${alt(p.src.s)}、x の増加量 ${alt(nMx(p.d, p.src.l.dec))} のときの y の増加量`,
  ask: (p) => ({ text: `一次関数で、$x$ の増加量が $${nMx(p.d, p.src.l.dec)}$ のとき、$y$ の**増加量**を求めよう。`, lines: [eq('y', p.src.s)] }),
  start: () => '$y$ の増加量を求める',
  solve: solveInc,
};

/* ---- 表から、変化の割合（rt） ---- */

export interface Rt {
  k: 'rt';
  xs: Rat[];
  ys: Rat[];
  dec: boolean;
}
/** 表の2つの段を読む（tbl でも使う形の検査） */
function readRt(v: Parameters<Mod<Rt>['read']>[0]): Rt {
  const xs = rList(v.f[0], 'x の列', { minLen: 3, maxLen: 6 }),
    ys = rList(v.f[1], 'y の列', { minLen: 3, maxLen: 6 });
  if (xs.length !== ys.length) throw new UserError(`x の列は ${xs.length}個、y の列は ${ys.length}個です。同じ数だけ入れてください`);
  if (xs.some((x, i) => i > 0 && qnum(x) <= qnum(xs[i - 1]))) throw new UserError('x の列は、小さいほうから順に入れてください');
  if ([...xs, ...ys].some((q) => Math.abs(qnum(q)) > 1000)) throw new UserError('数が大きすぎます。1000 までの数にしてください');
  if ([...xs, ...ys].some((q) => q.d > 12 && 1000 % q.d !== 0)) throw new UserError('分母が大きすぎます。12 までの分母にしてください');
  return { k: 'rt', xs, ys, dec: (nodesStr(v.f[0]) + nodesStr(v.f[1])).includes('.') };
}
/** 打っている間の表 */
function previewRt(v: Parameters<Mod<Rt>['read']>[0]): Scene | null {
  const get = (i: number, name: string): Rat[] => {
    try {
      return rList(v.f[i], name, { minLen: 1, maxLen: 6 });
    } catch {
      return [];
    }
  };
  const xs = get(0, 'x'),
    ys = get(1, 'y'),
    n = Math.max(xs.length, ys.length);
  if (!n || [...xs, ...ys].some((q) => Math.abs(qnum(q)) > 1000 || q.d > 100)) return null;
  const F = new FuncFig({ xs: Array.from({ length: n }, (_, i) => xs[i] ?? Q0), ys: Array.from({ length: n }, (_, i) => ys[i] ?? null), plane: false, dec: (nodesStr(v.f[0]) + nodesStr(v.f[1])).includes('.') });
  const s = F.scene({ y: ys.map((_, i) => i), alt: '入力した表' });
  /* まだ打っていない x のますは、空にする */
  return { ...s, els: s.els.filter((e) => !(e.k === 'txt' && /^ft-0-/.test(e.id) && Number(e.id.slice(5)) > xs.length)) };
}
function solveRt(p: Rt): ReturnType<Mod<Rt>['solve']> {
  const { xs, ys, dec } = p,
    n = xs.length,
    b = steps();
  const N = (q: Rat): string => nMx(q, dec),
    S = (q: Rat): string => sMx(q, dec),
    P = (q: Rat): string => pMx(q, dec);
  const dx = xs.slice(1).map((x, i) => qsub(x, xs[i])),
    dy = ys.slice(1).map((y, i) => qsub(y, ys[i])),
    r = dx.map((d, i) => qdiv(dy[i], d));
  const same = r.every((q) => qeq(q, r[0]));
  const isTall = (q: Rat): boolean => q.d !== 1 && !(dec && 1000 % q.d === 0);
  const F = new FuncFig({ xs, ys, top: dx.some(isTall) ? HOP_TALL : HOP, bottom: dy.some(isTall) ? HOP_TALL : HOP, dec });
  const HX = hopsAll('x', n, (i) => S(dx[i])),
    HY = hopsAll('y', n, (i) => gainMx(dy[i], dec));
  const tab = `x が ${xs.map((x) => alt(N(x))).join('、')} のとき、y は ${ys.map((y) => alt(N(y))).join('、')}`;
  const even = evenStep(xs) !== null && qeq(dx[0], Q1);
  const i0 = xs.findIndex((x) => x.n === 0);

  b.start(say('となりあう 2つの列で、$x$ と $y$ の増加量をくらべる'), {
    label: '表を見る',
    goal: '変化の割合を求める',
    desc: '変化の割合は、$y$ の増加量を $x$ の増加量でわったもの',
    fig: F.scene({ dots: 'none', alt: `表。${tab}` }),
  });
  b.group({
    label: 'はじめの2列をくらべる',
    goal: 'いちばん左の 2列で、増加量を調べる',
    desc: `$x$ は $${S(dx[0])}$、$y$ は $${gainMx(dy[0], dec)}$`,
    quiz: choose(`左の 2列で、$y$ の増加量は？`, `$${N(dy[0])}$`, [
      [`$${N(qneg(dy[0]))}$`, 'あとの $y$ から、前の $y$ をひくよ'],
      [`$${N(qadd(ys[0], ys[1]))}$`, 'たすのではなく、どれだけ増えたかを考えよう'],
      [`$${N(ys[1])}$`, 'それは、$y$ の値そのものだよ'],
      [`$${N(dx[0])}$`, 'それは、$x$ の増加量だよ'],
    ]),
  });
  b.step(calc0(`(xの増加量)=#b{${N(xs[1])}}-${P(xs[0])}=#b{${N(dx[0])}}`), { label: 'x の増加量を求める', desc: `$x$ は $${N(xs[0])}$ から $${N(xs[1])}$ へ`, fig: F.scene({ dots: 'none', hops: [HX[0]], alt: `x の段。はじめの2列で ${alt(S(dx[0]))}` }), fresh: true });
  b.step(calc0(`(yの増加量)=#c{${N(ys[1])}}-${P(ys[0])}=#c{${N(dy[0])}}`), { label: 'y の増加量を求める', desc: `$y$ は $${N(ys[0])}$ から $${N(ys[1])}$ へ`, fig: F.scene({ dots: [0, 1], hops: [HX[0], HY[0]], alt: `y の段。はじめの2列で ${alt(S(dy[0]))}` }), fresh: true });
  b.add([calc0(`(変化の割合)=${RATE_WORDS}`), calc(overIs(dy[0], dx[0], r[0], dec))], {
    label: 'わり算をする',
    goal: '$y$ の増加量を、$x$ の増加量でわる',
    desc: `$x$ が 1 増えるごとに、$y$ は ${by(r[0], dec)}`,
    fig: F.scene({ dots: [0, 1], hops: [HX[0], HY[0]], on: neat(offAxis(F.g.stair('s', [qnum(xs[0]), qnum(ys[0])], qnum(dx[0]), qnum(dy[0]), { tx: S(dx[0]), ty: S(dy[0]) }), F.board!), (q) => F.scene({ dots: [0, 1], on: q, alt: '' })), alt: `グラフの階段。右へ ${alt(S(dx[0]))}、たてへ ${alt(S(dy[0]))}` }),
    why: whyDivide(dx[0], dy[0], r[0], dec),
    quiz: choose('変化の割合は、いくつ？', `$${N(r[0])}$`, [
      !even && [`$${N(dy[0])}$`, `$x$ は、$1$ ではなく $${N(dx[0])}$ 増えているよ。1 あたりにしよう`],
      dy[0].n !== 0 && [`$${N(qdiv(dx[0], dy[0]))}$`, '上と下が逆だよ。わる数は $x$ の増加量'],
      i0 >= 0 && [`$${N(ys[i0])}$`, 'それは $x=0$ のときの $y$ の値。増え方ではないよ'],
      xs[1].n !== 0 && [`$${N(qdiv(ys[1], xs[1]))}$`, '値そのものではなく、**増加量**どうしをわるよ'],
      [`$${N(qneg(r[0]))}$`, '増えたか減ったかを、もう一度見よう'],
      [`$${N(qadd(r[0], Q1))}$`, 'わり算を、もう一度たしかめよう'],
    ]),
    fresh: true,
  });
  const rest = r.slice(1);
  b.add(rest.map((q, i) => ctr(`x:${N(xs[i + 1])}→${N(xs[i + 2])}"　"${overIs(dy[i + 1], dx[i + 1], q, dec)}`)), {
    label: 'ほかの列も調べる',
    goal: 'ほかの所でも、同じ割合になるかを見る',
    desc: same ? `どこで調べても $${N(r[0])}$` : 'わり算の答えが、場所によってちがう',
    fig: F.scene({ hops: [...HX, ...HY], alt: `すべての列の矢印。x は ${dx.map((q) => alt(S(q))).join('、')}、y は ${dy.map((q) => alt(S(q))).join('、')}` }),
    why: even
      ? undefined
      : why('$y$ の差だけを見てはいけないの？', '$x$ の増え方が列によってちがうと、$y$ の差だけでは**くらべられない**。$x$ の増加量でわって、1 あたりにそろえる。', [{ lines: r.slice(0, 3).map((q, i) => ctr(overIs(dy[i], dx[i], q, dec))), note: same ? `$y$ の差はちがっても、わると同じ $${N(r[0])}$` : 'わってから、くらべる' }], '「となりの $y$ との差が $a$」と言えるのは、$x$ が 1 ずつ増えている表だけ。'),
    fresh: true,
  });
  const linear = same && r[0].n !== 0;
  const a = r[0],
    c = qsub(ys[0], qmul(a, xs[0]));
  b.add(say(same ? `変化の割合は**いつも** $#c{${N(a)}}$` : '変化の割合は**一定ではない**'), {
    label: '一定かどうかを見る',
    goal: '$y$ が $x$ の一次関数かどうかを決める',
    desc: linear ? '変化の割合がいつも同じなので、$y$ は $x$ の一次関数。点は一直線にならぶ' : same ? '$y$ が変わらない。変化の割合は $0$ で、よこの直線になる' : '変化の割合が変わるので、一次関数ではない。点は一直線にならばない',
    fig: F.scene({
      hops: [...HX, ...HY],
      on: same ? F.g.line('f', qnum(a), qnum(c)) : [curve('f', smooth(xs.map((x, i): P2 => [qnum(x), qnum(ys[i])])), { pen: 'a', w: 2.4 })],
      alt: same ? '点が一直線にならんでいる' : '点を結ぶと、まがった線になる',
    }),
    why: linear
      ? why('変化の割合が同じだと、なぜ一次関数なの？', `$x$ が 1 増えるごとに、いつも $${N(a)}$ ずつ変わるなら、$y$ は $${linMx({ a, b: Q0, dec })}$ と、決まった数との和になる。`, [{ lines: [eq('y', linPen({ a, b: c, dec }))], note: `$x=${N(xs[0])}$ を入れると $${subMx({ a, b: c, dec }, xs[0])}=${N(ys[0])}$。表と合っている` }, { text: '変化の割合が一定 ⇔ グラフが直線 ⇔ 一次関数。どれか1つを見れば分かる。' }])
      : why('なぜ、一次関数でないと言えるの？', '一次関数なら、変化の割合は**いつも同じ**（$a$）。1か所でもちがっていたら、一次関数ではない。', [{ lines: r.slice(0, 3).map((q, i) => ctr(`x:${N(xs[i])}→${N(xs[i + 1])}"　"#c{${N(q)}}`)), note: '同じ数にならない' }], '左の 2列だけを見て決めないこと。かならず、ほかの列でも調べよう。'),
    quiz: choose('$y$ は $x$ の一次関数といえる？', linear ? 'いえる。変化の割合が、いつも同じ' : same ? 'いえない。$y$ が変わらない' : 'いえない。変化の割合が、場所で変わる', [
      linear && ['いえない。$y$ の値が 1つずつちがう', '$y$ の値ではなく、**増え方**が同じかを見るよ'],
      linear && ['いえない。変化の割合が、場所で変わる', 'わり算の答えを、もう一度くらべてみよう'],
      !linear && ['いえる。変化の割合が、いつも同じ', same ? '$a=0$ のときは、一次関数といわないよ' : 'わり算の答えを、もう一度くらべてみよう'],
      !linear && ['いえる。$x$ と $y$ の表があるから', '表があれば何でも一次関数、ではないよ'],
    ]),
    fresh: true,
  });
  const X = qsub(xs[n - 1], xs[0]),
    Y = qsub(ys[n - 1], ys[0]);
  /* 一定でないとき：「ずっと同じなら、こうなるはず」という数と、表の数をくらべる。はじめてちがう割合が出た所の、右の列を使う */
  const odd = r.findIndex((q) => !qeq(q, r[0])) + 1,
    grow = same ? Q0 : qmul(r[0], qsub(xs[odd], xs[0]));
  return b.done({
    answer: linear ? `変化の割合は $${N(a)}$（いつも同じ → **一次関数**）` : same ? '変化の割合は $0$（$y$ は変わらない）' : '変化の割合は一定でない（一次関数では**ない**）',
    check: same ? `いちばん左と、いちばん右でも調べてみよう。$${overIs(Y, X, a, dec)}$。合っている！` : `もし、変化の割合がずっと $${N(r[0])}$ なら、$x=${N(xs[odd])}$ のとき $y$ は $${N(ys[0])}${S(grow)}=${N(qadd(ys[0], grow))}$ のはず。でも、表では $${N(ys[odd])}$。やはり、一定ではない！`,
    doneGoal: same ? '変化の割合が分かった！' : '一次関数でないと分かった！',
  });
}
/** 点をなめらかに結ぶ（一次関数でない表の、グラフのようす） */
export function smooth(p: readonly P2[]): P2[] {
  const out: P2[] = [];
  const g = (i: number): P2 => p[Math.min(p.length - 1, Math.max(0, i))];
  for (let i = 0; i < p.length - 1; i++) {
    const [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
    for (let k = 0; k < 10; k++) {
      const t = k / 10;
      out.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)) as unknown as P2);
    }
  }
  return [...out, p[p.length - 1]];
}
export const rtMod: Mod<Rt> = {
  kind: {
    k: 'rt',
    name: '表から変化の割合',
    group: '変化の割合',
    sub: '一定かどうかも調べる',
    form: '$x"\u00a0の列"$ {0}\n$y"\u00a0の列"$ {1}',
    f: [
      { name: 'x の列', keys: [',', 'frac'], ops: '-.', size: 'full' },
      { name: 'y の列', keys: [',', 'frac'], ops: '-.', size: 'full' },
    ],
    ex: [vals('rt', ['0,1,2,3,4', '3,5,7,9,11']), vals('rt', ['1,3,4,8', '2,8,11,23']), vals('rt', ['1,2,3,4', '12,6,4,3']), vals('rt', ['-2,0,2,4', '7,4,1,-2'])],
    note: '左から順に、コンマで区切って入れる（3〜6個）',
    preview: previewRt,
  },
  read: readRt,
  text: (p) => `表（x：${p.xs.map((x) => alt(nMx(x, p.dec))).join('、')}）の変化の割合`,
  ask: (p) => ({
    text: `$x$ が ${p.xs.map((x) => `$${nMx(x, p.dec)}$`).join('、')} のとき、$y$ は ${p.ys.map((y) => `$${nMx(y, p.dec)}$`).join('、')} になった。**変化の割合**を調べよう。$y$ は $x$ の一次関数といえる？`,
  }),
  start: () => '変化の割合が一定かどうかを調べる',
  solve: solveRt,
};
