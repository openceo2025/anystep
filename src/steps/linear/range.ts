/* 変域。
 *   rng   … x の変域から、y の変域を求める
 *   rback … y の変域から、x の変域を求める
 *   rrng  … x の変域と y の変域の対応から、式を求める（a の符号が決まっていないときは、2通り）
 * 図は「帯を、グラフにぶつけて、もう一方の軸へはね返す」。点がグラフの上を歩くと、y 軸がぬられていく。 */
import { Q, Q0, qadd, qdiv, qeq, qmul, qneg, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { RangeFig } from '../../figure/funcfig.ts';
import type { Plane } from '../../figure/graph.ts';
import { dotp, seg, txt, type El, type P2, type Pen, type Scene } from '../../figure/scene.ts';
import { LinEq } from '../../kit/algebra.ts';
import { choose, steps, why, type Builder } from '../../kit/build.ts';
import { calc, calc0, ctr, eq, say } from '../../kit/line.ts';
import type { Why } from '../../kit/theme.ts';
import { rNum, rOpt, vals, type Vals } from '../../kit/vals.ts';
import { nMx, pMx, qnum, sMx } from '../../math/num.ts';
import { Given, RATE_WORDS, alt, altLin, fOf, fitPlane, linMx, linPen, nOf, nameLine, neat, offAxis, ptMx, rLin, sOf, scaleOf, spotsAt, stairsFig, subLine, subRows, tallOn, whyFlip, yAt, type Lin, type Mod, type Spot, type Src, type Tag } from './core.ts';

type Inc = readonly [boolean, boolean];
const rel = (inc: boolean): string => (inc ? '≦' : '<');
/** 変域の記法。小さいほう・大きいほうの順にわたす */
const dom = (lo: string, hi: string, inc: Inc, v: 'x' | 'y', pen?: Pen): string => {
  const p = (s: string): string => (pen ? `#${pen}{${s}}` : s);
  return `${p(lo)}${rel(inc[0])}${v}${rel(inc[1])}${p(hi)}`;
};
const altDom = (lo: string, hi: string, inc: Inc, v: string): string => `${alt(lo)}${inc[0] ? '≦' : '＜'}${v}${inc[1] ? '≦' : '＜'}${alt(hi)}`;
const SIGNS = [
  { v: 'e', t: '≦' },
  { v: 'l', t: '＜' },
];
const incOf = (v: Vals): Inc => [rOpt(v, 0, ['e', 'l']) === 'e', rOpt(v, 1, ['e', 'l']) === 'e'];
/** 変域の両はし（小さい・大きい）を読む */
function readEnds(v: Vals, i: number, name: string, max: number): [Rat, Rat] {
  const a = rNum(v.f[i], `${name} の変域の左の数`, { max }),
    b = rNum(v.f[i + 1], `${name} の変域の右の数`, { max });
  if (qeq(a, b)) throw new UserError(`${name} の変域の両はしが同じ数です。ちがう数を入れてください`);
  if (qnum(a) > qnum(b)) throw new UserError(`${name} の変域は、左に小さい数、右に大きい数を入れてください`);
  if ([a, b].some((q) => q.d > 12 && 100 % q.d !== 0)) throw new UserError('分母が大きすぎます。もう少し、きりのよい数にしてください');
  return [a, b];
}
const tooBig = (...q: Rat[]): void => {
  if (q.some((t) => Math.abs(qnum(t)) > 5000 || t.d > 60)) throw new UserError('答えの数が、大きすぎるか、こまかい分数になります。もう少し小さい数にしてください');
};
/** ふくむ・ふくまないの意味 */
const whyMark = (g: Plane, els: readonly El[], x: string, y: string): Why =>
  why('≦ と ＜ は、どうやって決めるの？', `$x=${x}$ がふくまれないなら、そのときの $y=${y}$ も**ふくまれない**。端の記号は、いつもセットで動く。`, [{ fig: g.scene(els, '端の点。ふくむほうは黒丸、ふくまないほうは白丸'), note: '● は、その数をふくむ（≦）。○ は、ふくまない（＜）' }, { text: '「以上・以下」はふくむので ≦、「より大きい・未満」はふくまないので ＜。' }], '記号の場所ではなく、**どの端の点か**を見て決めよう。大小が入れかわるときは、記号も入れかわるよ。');
const whyEnds = (l: Lin): Why =>
  why(
    'なぜ、両はしだけ調べればいいの？',
    '一次関数のグラフは直線。とちゅうで向きが変わらないので、いちばん大きい所も小さい所も、かならず**はし**に出る。',
    [{ play: [stairsFig(l, { show: 1 }), stairsFig(l, { show: 2 }), stairsFig(l)], note: l.a.n < 0 ? 'ずっと下がりつづける。とちゅうで上がることはない' : 'ずっと上がりつづける。とちゅうで下がることはない' }],
    'グラフがとちゅうで曲がる関数では、端だけでは分からないこともある。直線だから、これでよい。',
  );

/* ---- x の変域 → y の変域（rng） ---- */

export interface Rng {
  k: 'rng';
  src: Src;
  x: [Rat, Rat];
  inc: Inc;
}
function solveRng(p: Rng): ReturnType<Mod<Rng>['solve']> {
  const { l } = p.src,
    { x, inc } = p,
    b = steps(),
    G = new Given(p.src);
  const dec = l.dec,
    N = (q: Rat): string => nMx(q, dec),
    neg = l.a.n < 0,
    f = fOf(l);
  const y = x.map((q) => yAt(l, q)) as [Rat, Rat];
  const g = fitPlane([[qnum(x[0]), qnum(y[0])], [qnum(x[1]), qnum(y[1])], [0, qnum(l.b)]], { h: 252, least: 9, leastY: 8, tall: tallOn(N, x, y) });
  const R = new RangeFig(g, { f, x: [qnum(x[0]), qnum(x[1])], inc, xt: [N(x[0]), N(x[1])], yt: [N(y[0]), N(y[1])] });
  const line = (o: number = 0.35): El[] => g.line('f', qnum(l.a), qnum(l.b), { o });
  const sc = (els: readonly El[], a: string, o: number = 0.35): Scene => g.scene([...line(o), ...els], a);
  const xd = dom(N(x[0]), N(x[1]), inc, 'x');
  /* y の小さいほう・大きいほう（ふくむかどうかも、いっしょに動く） */
  const lo = neg ? 1 : 0,
    hi = 1 - lo;
  const yInc: Inc = [inc[lo], inc[hi]];
  const yd = dom(N(y[lo]), N(y[hi]), yInc, 'y');
  const ax = altDom(N(x[0]), N(x[1]), inc, 'x');

  b.start([G.line(), ctr(dom(N(x[0]), N(x[1]), inc, 'x', 'b'))], {
    label: '問題の式と、x の変域',
    goal: '$y$ の変域を求める',
    desc: '$x$ の動ける範囲が決まっている。そのとき、$y$ はどこからどこまで動くかを調べる',
    fig: g.scene(line(0.9), `${altLin(l)} のグラフ`),
  });
  G.tidy(b);
  b.group({ label: '使う所だけを見る', goal: 'グラフのうち、$x$ の変域に入る所を見つける', desc: '$x$ 軸の帯を、グラフにぶつける。太くなった所だけを使う' });
  b.step(ctr(dom(N(x[0]), N(x[1]), inc, 'x', 'b')), { label: 'x 軸に帯をかく', desc: `$x$ が動けるのは、$${N(x[0])}$ から $${N(x[1])}$ まで`, fig: sc(R.at(1), `x 軸の上に、${ax} の帯`), fresh: true });
  b.step(say('グラフの**太い所**だけを使う'), {
    label: 'グラフにぶつける',
    desc: `帯の真上・真下にある所だけが、$x$ の変域に入っている`,
    fig: sc(R.at(2), `グラフのうち、${ax} の部分だけが太い`),
    fresh: true,
    why: why('変域って、何のこと？', '**変数がとることのできる値の範囲**を、変域という。不等号を使って書く。', [{ lines: [ctr(xd)], note: `$x$ は $${N(x[0])}$ から $${N(x[1])}$ まで動ける。${inc[0] === inc[1] ? `左の端も右の端も、${inc[0] ? 'ふくむ' : 'ふくまない'}` : inc[0] ? '左の端はふくむ。右の端はふくまない' : '左の端はふくまない。右の端はふくむ'}` }, { play: [sc(R.at(1), 'x 軸の上の帯'), sc(R.at(2), '帯をグラフにぶつける'), sc(R.at(3), '帯が y 軸へはね返る'), sc(R.at(4), 'y 軸の上に、y の変域の帯ができる')], note: '帯がグラフにぶつかって、$y$ 軸へはね返る', ms: 1000 }], '帯の外にあるグラフは、使わないよ。'),
  });
  b.group({
    label: '両はしの y を求める',
    goal: '左の端と右の端で、$y$ の値を計算する',
    desc: `$x=${N(x[0])}$ のとき $y=${N(y[0])}$、$x=${N(x[1])}$ のとき $y=${N(y[1])}$`,
    quiz: choose(`$x=${N(x[0])}$ のとき、$y$ の値は？`, `$y=${N(y[0])}$`, [
      x[0].n !== 0 && [`$y=${N(qadd(qneg(qmul(l.a, x[0])), l.b))}$`, '負の数をかけるときの符号を、たしかめよう'],
      l.b.n !== 0 && [`$y=${N(qmul(l.a, x[0]))}$`, `$${sOf(l, l.b)}$ を、わすれずに計算しよう`],
      [`$y=${N(y[1])}$`, `それは $x=${N(x[1])}$ のとき。左の端の数を入れよう`],
      [`$y=${N(qneg(y[0]))}$`, '符号を、もう一度たしかめよう'],
    ]),
  });
  b.step(subRows(l, [x[0]]), { label: '左の端の y を求める', desc: `$x=${N(x[0])}$ を式に入れる`, fig: sc(R.at(2, { yt: [true, false], rays: [true, false] }), `左の端の点から、y 軸の ${alt(N(y[0]))} へ`), fresh: true });
  b.step(subRows(l, [x[1]]), { label: '右の端の y を求める', desc: `$x=${N(x[1])}$ を式に入れる`, fig: sc(R.at(2, { yt: [true, true], rays: [true, true] }), `右の端の点から、y 軸の ${alt(N(y[1]))} へ`), fresh: true, why: whyEnds(l) });
  b.add(say(`$x$ が大きくなると、$y$ は $#c{${N(y[0])}}$ から $#c{${N(y[1])}}$ へ**${neg ? '下がる' : '上がる'}**`), {
    label: '点を動かして見る',
    goal: 'どちらの端が大きいかを、グラフで見る',
    desc: neg ? `$a$ が負の数なので右下がり。**左の端が大きく、右の端が小さい**` : `$a$ が正の数なので右上がり。左の端が小さく、右の端が大きい`,
    fig: sc(R.walk(1, { yt: [true, true] }), `点がグラフの上を、左の端から右の端まで動いた。y 軸の ${alt(N(y[lo]))} から ${alt(N(y[hi]))} までがぬられた`),
    tween: (t) => sc(R.walk(t, { yt: [true, true] }), '点がグラフの上を動く'),
    ms: 2200,
    fresh: true,
    why: whyFlip(g, R, l, [N(x[0]), N(x[1])], [N(y[0]), N(y[1])]),
    quiz: choose('$y$ がいちばん大きいのは、どこ？', neg ? `左の端（$x=${N(x[0])}$）` : `右の端（$x=${N(x[1])}$）`, [
      [neg ? `右の端（$x=${N(x[1])}$）` : `左の端（$x=${N(x[0])}$）`, 'グラフは、右上がりかな。右下がりかな'],
      ['まん中', '直線は、とちゅうで向きを変えないよ'],
      qnum(x[0]) < 0 && qnum(x[1]) > 0 && ['$y$ 軸と交わる所', '切片は、いつもいちばん大きいとは限らないよ'],
    ]),
  });
  const mixed = inc[0] !== inc[1];
  b.add(ctr(dom(N(y[lo]), N(y[hi]), yInc, 'y', 'c')), {
    label: '小さいほうから書く',
    goal: '$y$ の変域を、不等号で書く',
    desc: neg ? `小さい数を左に書くので、$x$ のときと**順番が逆**になる` : '小さい数を左に、大きい数を右に書く',
    fig: sc(R.at(4), `y の変域は ${altDom(N(y[lo]), N(y[hi]), yInc, 'y')}`),
    fresh: true,
    ...(inc[0] && inc[1] ? {} : { why: whyMark(g, [...line(), ...R.at(4)], N(x[inc[0] ? 1 : 0]), N(y[inc[0] ? 1 : 0])) }),
    quiz: choose('$y$ の変域は、どれ？', `$${yd}$`, [
      neg && [`$${dom(N(y[0]), N(y[1]), inc, 'y')}$`, `$${N(y[0])}$ より大きくて、$${N(y[1])}$ より小さい数は、あるかな`],
      mixed && neg && [`$${dom(N(y[lo]), N(y[hi]), inc, 'y')}$`, `$y=${N(y[lo])}$ になるのは、$x$ がいくつのとき？ その $x$ はふくむかな`],
      mixed && !neg && [`$${dom(N(y[lo]), N(y[hi]), [inc[1], inc[0]], 'y')}$`, `$y=${N(y[lo])}$ になるのは、$x$ がいくつのとき？ その $x$ はふくむかな`],
      !neg && [`$${dom(N(y[1]), N(y[0]), inc, 'y')}$`, '小さい数を左に、大きい数を右に書くよ'],
      [`$${dom(N(x[0]), N(x[1]), inc, 'y')}$`, 'それは $x$ の変域だよ。$y$ の値で書こう'],
      l.b.n !== 0 && [`$${dom(N(qsub(y[lo], l.b)), N(qsub(y[hi], l.b)), yInc, 'y')}$`, `$${sOf(l, l.b)}$ を、わすれずに計算しよう`],
      !mixed && [`$${dom(N(y[lo]), N(y[hi]), [!yInc[0], !yInc[1]], 'y')}$`, '端の数をふくむかどうかは、$x$ の変域と同じだよ'],
    ]),
  });
  /* 間の数で確かめる */
  const m = midNum(x);
  return b.done({
    answer: `$${yd}$`,
    check: `間の数 $x=${N(m)}$ を入れると $y=${subLine(l, m, 'k', 'k')}$。ちゃんと $${N(y[lo])}$ と $${N(y[hi])}$ の間に入っている！`,
    doneGoal: '$y$ の変域が分かった！',
  });
}
/** 変域の中の、きりのよい数 */
function midNum(x: readonly [Rat, Rat]): Rat {
  const a = qnum(x[0]),
    c = qnum(x[1]);
  if (a < 0 && c > 0 && c > 1) return Q(1);
  const k = Math.floor((a + c) / 2);
  return k > a && k < c ? Q(k) : qmul(qadd(x[0], x[1]), Q(1, 2));
}
export const rngMod: Mod<Rng> = {
  kind: {
    k: 'rng',
    name: 'yの変域',
    group: '変域',
    sub: 'xの変域から求める',
    form: '$y=$ {0}\n$x$ の変域\n{1} {a} $x$ {b} {2}',
    f: [
      { name: '式', keys: ['x', 'frac', 'paren'], size: 'l' },
      { name: 'x の変域の左の数', keys: ['frac'], ops: '-.', size: 's' },
      { name: 'x の変域の右の数', keys: ['frac'], ops: '-.', size: 's' },
    ],
    o: [
      { name: '左の不等号', items: SIGNS },
      { name: '右の不等号', items: SIGNS },
    ],
    ex: [vals('rng', ['2x+1', '-1', '3'], ['e', 'e']), vals('rng', ['-2x+3', '-1', '3'], ['e', 'e']), vals('rng', ['-x+4', '0', '5'], ['e', 'l']), vals('rng', ['[1/2]x-1', '-4', '6'], ['l', 'e']), vals('rng', ['-[2/3]x+1', '-3', '6'], ['e', 'e'])],
    note: '≦ は、その数をふくむ。＜ は、ふくまない',
  },
  read: (v) => {
    const src = rLin(v.f[0]),
      x = readEnds(v, 1, 'x', 100);
    tooBig(yAt(src.l, x[0]), yAt(src.l, x[1]));
    return { k: 'rng', src, x, inc: incOf(v) };
  },
  text: (p) => `y＝${alt(p.src.s)}（${altDom(nOf(p.src.l, p.x[0]), nOf(p.src.l, p.x[1]), p.inc, 'x')}）の y の変域`,
  ask: (p) => ({ text: `次の一次関数で、$x$ の変域が $${dom(nOf(p.src.l, p.x[0]), nOf(p.src.l, p.x[1]), p.inc, 'x')}$ のとき、**$y$ の変域**を求めよう。`.replace('**$y$ の変域**', '$y$ の**変域**'), lines: [eq('y', p.src.s)] }),
  start: () => '$y$ の変域を求める',
  solve: solveRng,
};

/* ---- y の変域 → x の変域（rback） ---- */

export interface Rback {
  k: 'rback';
  src: Src;
  y: [Rat, Rat];
  inc: Inc;
}
function solveRback(p: Rback): ReturnType<Mod<Rback>['solve']> {
  const { l } = p.src,
    { y, inc } = p,
    b = steps(),
    G = new Given(p.src);
  const dec = l.dec,
    N = (q: Rat): string => nMx(q, dec),
    neg = l.a.n < 0;
  const inv = (v: Rat): Rat => qdiv(qsub(v, l.b), l.a);
  /* それぞれの y に対する x */
  const xs = y.map(inv) as [Rat, Rat];
  const L = neg ? 1 : 0,
    H = 1 - L;
  const xl = xs[L],
    xh = xs[H],
    xInc: Inc = [inc[L], inc[H]];
  const g = fitPlane([[qnum(xl), qnum(y[L])], [qnum(xh), qnum(y[H])], [0, qnum(l.b)]], { h: 252, least: 9, leastY: 8, tall: tallOn(N, xs, y) });
  const R = new RangeFig(g, { f: fOf(l), x: [qnum(xl), qnum(xh)], inc: xInc, xt: [N(xl), N(xh)], yt: [N(y[L]), N(y[H])], from: 'y' });
  const line = g.line('f', qnum(l.a), qnum(l.b), { o: 0.35 });
  const sc = (els: readonly El[], a: string): Scene => g.scene([...line, ...els], a);
  /** 端の点から x 軸へ下ろした線と、その数。さいごの図（帯が x 軸にうつった形）と同じ部品を使うので、数が動かない */
  const last = R.at(4);
  const drop = (i: 0 | 1): El[] => {
    const q: P2 = [qnum(xs[i]), qnum(y[i])],
      j = i === L ? 0 : 1;
    return [...(Math.abs(q[1]) > 1e-9 ? [seg(`dr${i}`, q, [q[0], 0], { pen: 'b', dash: true, w: 1.7 })] : []), ...last.filter((e) => e.id === `rg-x${j}` || e.id === `rg-xt${j}`)];
  };
  /** 点が、帯の下・中・上へ動く。帯の中の高さにある点だけが使える */
  const whyInside = (): Why => {
    const [a, c] = [qnum(l.a), qnum(l.b)],
      [y0, y1] = y.map(qnum);
    const at = (v: number): P2 => [(v - c) / a, v];
    /* 帯の外の点が、図からはみ出さない分だけ動かす */
    const room = Math.min(...[y0, y1].map((v) => Math.min(at(v)[0] - g.x0, g.x1 - at(v)[0]) * Math.abs(a))),
      d = Math.min(g.sy * 0.75, room * 0.8);
    const one = (v: number, ok: boolean): Scene => sc([...R.at(2), seg('wy', at(v), [0, v], { pen: ok ? 'c' : 'g', dash: true, w: 1.6 }), dotp('wp', at(v), { pen: ok ? 'c' : 'g', r: 6.4, hot: ok, hollow: !ok })], ok ? '帯の中の高さにある点。使える' : '帯の外の高さにある点。使えない');
    return why('なぜ、太い所だけを使うの？', 'グラフの点は、$x$ と $y$ の組。$y$ が変域に**入っている点だけ**が、条件に合う。', [{ play: [one(y0 - d, false), one((y0 + y1) / 2, true), one(y1 + d, false)], note: '点の高さが帯からはみ出すと、その点は使えない。緑のときだけ使える', ms: 1200 }], '$x$ 軸に帯をかいてしまわないこと。分かっているのは、$y$ の範囲だよ。');
  };
  const xd = dom(N(xl), N(xh), xInc, 'x');
  const ay = altDom(N(y[0]), N(y[1]), inc, 'y');
  b.start([G.line(), ctr(dom(N(y[0]), N(y[1]), inc, 'y', 'c'))], {
    label: '問題の式と、y の変域',
    goal: '$x$ の変域を求める',
    desc: '今度は、$y$ の範囲が分かっている。そのとき、$x$ はどこからどこまで動くかを調べる',
    fig: g.scene(g.line('f', qnum(l.a), qnum(l.b), { o: 0.9 }), `${altLin(l)} のグラフ`),
  });
  G.tidy(b);
  b.group({ label: '使う所だけを見る', goal: 'グラフのうち、$y$ の変域に入る所を見つける', desc: '$y$ 軸の帯を、グラフにぶつける。太くなった所だけを使う' });
  b.step(ctr(dom(N(y[0]), N(y[1]), inc, 'y', 'c')), { label: 'y 軸に帯をかく', desc: `$y$ が動くのは、$${N(y[0])}$ から $${N(y[1])}$ まで`, fig: sc(R.at(1), `y 軸の上に、${ay} の帯`), fresh: true });
  b.step(say('グラフの**太い所**だけを使う'), { label: 'グラフにぶつける', desc: '帯の右・左にある所だけが、$y$ の変域に入っている', fig: sc(R.at(2), `グラフのうち、${ay} の部分だけが太い`), fresh: true, why: whyInside() });
  ([0, 1] as const).forEach((i) => {
    const E = new LinEq(linMx(l), N(y[i]), { v: 'x' });
    b.add([eq(N(y[i]), linMx(l)), E.line()], {
      label: `y に ${alt(N(y[i]))} を入れる`,
      goal: `$y=${N(y[i])}$ になるときの $x$ を求める`,
      desc: i ? `もう一方の端も、同じように $y$ に数を入れる` : `$y$ の値が分かっているので、$y$ のほうに $${N(y[i])}$ を入れる`,
      fresh: true,
      ...(i
        ? {}
        : {
            why: why('$y$ のほうに入れるの？', '分かっているのは $y$ の範囲。$y$ に数を入れると、$x$ の**方程式**になる。', [{ lines: [eq('y', linMx(l)), eq(N(y[i]), linMx(l))], note: `$y$ のかわりに $${N(y[i])}$ を書いた` }], '$x$ に入れてしまうと、$y$ の変域を求める問題になってしまうよ。'),
          }),
      quiz: i
        ? []
        : choose(`$y=${N(y[0])}$ のときの $x$ を求める方程式は、どれ？`, `$${linMx(l)}=${N(y[0])}$`, [
            /* y＝−x＋4 のような式では、x に入れても、たまたま正しい x が出る。そのときは、まちがいに入れない */
            !qeq(yAt(l, yAt(l, y[0])), y[0]) && [`$x=${subFull(l, y[0])}$`, `$${N(y[0])}$ は $y$ の値。どちらの文字に入れるかな`],
            l.b.n !== 0 && [`$${linMx({ ...l, b: Q0 })}=${N(y[0])}$`, `$${sOf(l, l.b)}$ をわすれているよ`],
            [`$${linMx({ ...l, a: qneg(l.a) })}=${N(y[0])}$`, `式は $y=${linMx(l)}$ だよ`],
            [`$${linMx(l)}=${N(y[1])}$`, `$${N(y[1])}$ は、もう一方の端の $y$ だよ`],
          ]),
    });
    E.solve(b, { fold: i ? 'もう一方の x を求める' : 'x を求める', goal: `$y=${N(y[i])}$ になるときの $x$ を求める`, quiz: !i });
    b.step(ctr(`y=#c{${N(y[i])}}→x=#b{${N(xs[i])}}`), { label: 'グラフで見る', desc: `グラフの端の点から、$x$ 軸へおりると $${N(xs[i])}$`, fig: sc([...R.at(2), ...drop(0), ...(i ? drop(1) : [])], `y が ${alt(N(y[i]))} の点の x は ${alt(N(xs[i]))}`), fresh: true });
  });
  b.add(ctr(dom(N(xl), N(xh), xInc, 'x', 'b')), {
    label: '小さいほうから書く',
    goal: '$x$ の変域を、不等号で書く',
    desc: neg ? `右下がりなので、$y$ が大きいほうの端が、$x$ では**小さいほう**になる` : '右上がりなので、小さいほうどうし、大きいほうどうしが組になる',
    fig: sc(R.at(4), `x の変域は ${altDom(N(xl), N(xh), xInc, 'x')}`),
    fresh: true,
    why: why(
      neg ? 'なぜ、組み合わせが入れかわるの？' : '小さいほうどうしが、組になるの？',
      neg ? `$a=${N(l.a)}$ は負の数で、右下がり。$y$ が**大きい**ほど、$x$ は**小さい**。` : `$a=${N(l.a)}$ は正の数で、右上がり。$y$ が大きいほど、$x$ も大きい。`,
      [{ play: [1, 2, 3, 4].map((k) => sc(R.at(k), `帯をはね返す ${k}`)), note: '$y$ 軸の帯が、グラフにぶつかって $x$ 軸へはね返る', ms: 1000 }, { lines: [ctr(`y=${N(y[0])}→x=${N(xs[0])}`), ctr(`y=${N(y[1])}→x=${N(xs[1])}`)], note: neg ? '小さい $y$ に、大きい $x$ が対応している' : '小さい $y$ に、小さい $x$ が対応している' }],
      '左右の数の大小を、書く前にかならず見くらべよう。',
    ),
    quiz: choose('$x$ の変域は、どれ？', `$${xd}$`, [
      neg && [`$${dom(N(xs[0]), N(xs[1]), inc, 'x')}$`, `$${N(xs[0])}$ と $${N(xs[1])}$ は、どちらが小さいかな`],
      inc[0] !== inc[1] && [`$${dom(N(xl), N(xh), [xInc[1], xInc[0]], 'x')}$`, `$x=${N(xl)}$ のときの $y$ は、ふくまれるかな`],
      [`$${dom(N(y[0]), N(y[1]), inc, 'x')}$`, 'それは $y$ の変域だよ'],
      !neg && [`$${dom(N(xh), N(xl), inc, 'x')}$`, '小さい数を左に、大きい数を右に書くよ'],
      inc[0] === inc[1] && [`$${dom(N(xl), N(xh), [!xInc[0], !xInc[1]], 'x')}$`, '端の数をふくむかどうかは、$y$ の変域と同じだよ'],
    ]),
  });
  return b.done({
    answer: `$${xd}$`,
    check: `$x$ の両はしを式に入れてみよう。$x=${N(xl)}$ で $y=${subLine(l, xl, 'k', 'k')}$、$x=${N(xh)}$ で $y=${subLine(l, xh, 'k', 'k')}$。$y$ の変域と合っている！`,
    doneGoal: '$x$ の変域が分かった！',
  });
}
/** 代入を途中でやめた式（まちがいの選択肢に使う） */
const subFull = (l: Lin, v: Rat): string => `${nOf(l, l.a)}×${pMx(v, l.dec)}${l.b.n ? sOf(l, l.b) : ''}`;
export const rbackMod: Mod<Rback> = {
  kind: {
    k: 'rback',
    name: 'xの変域',
    group: '変域',
    sub: 'yの変域から求める',
    form: '$y=$ {0}\n$y$ の変域\n{1} {a} $y$ {b} {2}',
    f: [
      { name: '式', keys: ['x', 'frac', 'paren'], size: 'l' },
      { name: 'y の変域の左の数', keys: ['frac'], ops: '-.', size: 's' },
      { name: 'y の変域の右の数', keys: ['frac'], ops: '-.', size: 's' },
    ],
    o: [
      { name: '左の不等号', items: SIGNS },
      { name: '右の不等号', items: SIGNS },
    ],
    ex: [vals('rback', ['2x-1', '-3', '7'], ['e', 'e']), vals('rback', ['-3x+6', '0', '12'], ['e', 'e']), vals('rback', ['-x+2', '-3', '4'], ['l', 'e']), vals('rback', ['[1/2]x+3', '1', '5'], ['e', 'e'])],
  },
  read: (v) => {
    const src = rLin(v.f[0]),
      y = readEnds(v, 1, 'y', 1000),
      { l } = src;
    const xs = y.map((q) => qdiv(qsub(q, l.b), l.a));
    if (xs.some((q) => q.d > 12 && 100 % q.d !== 0)) throw new UserError('x がこまかい分数になります。もう少し、きりのよい数にしてください');
    tooBig(...xs);
    return { k: 'rback', src, y, inc: incOf(v) };
  },
  text: (p) => `y＝${alt(p.src.s)}（${altDom(nOf(p.src.l, p.y[0]), nOf(p.src.l, p.y[1]), p.inc, 'y')}）の x の変域`,
  ask: (p) => ({ text: `次の一次関数で、$y$ の変域が $${dom(nOf(p.src.l, p.y[0]), nOf(p.src.l, p.y[1]), p.inc, 'y')}$ のとき、$x$ の**変域**を求めよう。`, lines: [eq('y', p.src.s)] }),
  start: () => '$x$ の変域を求める',
  solve: solveRback,
};

/* ---- 変域の対応から、式（rrng） ---- */

export interface Rrng {
  k: 'rrng';
  x: [Rat, Rat];
  y: [Rat, Rat];
  sg: 'p' | 'n' | 'b';
}
/** 式に入れる点は、計算しやすいほうにする。x＝0 の点なら、切片がそのまま読める。つぎは、正の整数、負の整数、分数の順 */
export function easier(p: readonly [Rat, Rat], q: readonly [Rat, Rat]): [readonly [Rat, Rat], readonly [Rat, Rat]] {
  const hard = ([x, y]: readonly [Rat, Rat]): number => (!x.n ? 0 : x.d !== 1 || y.d !== 1 ? 3 : x.n > 0 ? 1 : 2);
  return hard(q) < hard(p) ? [q, p] : [p, q];
}
/** 傾きが分かったあと、直線が通る点 p を式に入れて、切片を求める手（q は、もう1つの点。なぜ？の中で使う） */
export function findB(b: Builder, l: Lin, p: readonly [Rat, Rat], q: readonly [Rat, Rat], o: { short?: boolean; quiz?: boolean; label?: string; what?: string; fig?: (k: 'stair' | 'line') => Scene } = {}): void {
  const N = (v: Rat): string => nMx(v, l.dec),
    A = N(l.a),
    c = l.b,
    ax = qmul(l.a, p[0]);
  const head = A === '1' ? '' : A === '-1' ? '#c{-}' : `#c{${A}}`;
  if (!ax.n) {
    b.add([eq('y', `${head}x+b`), eq('b', `#d{${N(c)}}`)], {
      label: '切片を求める',
      goal: '切片 $b$ を求める',
      desc: `点 $${ptMx(p[0], p[1], l.dec)}$ は $y$ 軸の上の点。だから、切片は $${N(c)}$`,
      fresh: true,
      ...(o.short ? {} : { why: why('点を式に入れて計算しなくていいの？', '$y$ 軸の上の点は $x=0$。$a$ にかけると $0$ になって消えるので、$b$ が**そのまま** $y$ の値になる。', [{ lines: [eq('y', `#c{${A}}×#b{0}+b`), eq(N(p[1]), 'b')], note: `$x$ に $0$、$y$ に $${N(p[1])}$ を入れても、同じ答えになる` }]) }),
    });
    return;
  }
  b.add([eq('y', `${head}x+b`), eq(N(p[1]), `#c{${A}}×#b{${pMx(p[0], l.dec)}}+b`)], {
    label: o.label ?? '通る点を入れる',
    goal: o.what ?? '1つの点を式に入れて、$b$ の方程式を作る',
    desc: `直線は点 $${ptMx(p[0], p[1], l.dec)}$ を通るので、$x=${N(p[0])}$、$y=${N(p[1])}$ を入れても成り立つ`,
    fresh: true,
    ...(o.short
      ? {}
      : {
          why: why('なぜ、点を入れると $b$ が分かるの？', '直線の上の点は、**式に合う**。点の $x$ と $y$ を入れると、分からない文字は $b$ だけになる。', [{ lines: [eq('y', `${linMx({ ...l, b: Q0 })}+b`), eq(N(p[1]), `${N(ax)}+b`)], note: `$x$ に $${N(p[0])}$、$y$ に $${N(p[1])}$ を入れた` }], `もう1つの点 $${ptMx(q[0], q[1], l.dec)}$ を入れても、同じ $b$ になる。計算しやすいほうを使おう。`),
        }),
  });
  b.group({
    label: '切片を求める',
    goal: '方程式を解いて、切片 $b$ を求める',
    desc: `$b=${N(c)}$`,
    quiz:
      o.quiz === false
        ? []
        : choose('切片 $b$ は、いくつ？', `$b=${N(c)}$`, [
            [`$b=${N(qadd(p[1], ax))}$`, '移項したら、符号が変わるよ'],
            [`$b=${N(p[1])}$`, `それは $x=${N(p[0])}$ のときの $y$。$x=0$ のときではないよ`],
            [`$b=${N(qneg(c))}$`, '符号を、もう一度たしかめよう'],
          ]),
  });
  b.step(eq(`${N(ax)}+b`, N(p[1])), { label: 'かけ算をして、左右を入れかえる', desc: `$${A}×${pMx(p[0], l.dec)}=${N(ax)}$`, fresh: true });
  b.step(eq('b', `${N(p[1])}${sMx(qneg(ax), l.dec)}=#d{${N(c)}}`), { label: '移項する', desc: `$${N(ax)}$ を右辺へ移すと、符号が変わって $${sMx(qneg(ax), l.dec)}$` });
}
/** 2点を通る直線の式を、2点が分かったところから求める手（ax でも使う）。short なら、手を少なくする */
export function throughTwo(b: Builder, p: readonly [Rat, Rat], q: readonly [Rat, Rat], o: { fig?: (k: 'stair' | 'line') => Scene; short?: boolean; quiz?: boolean } = {}): Lin {
  const dx = qsub(q[0], p[0]),
    dy = qsub(q[1], p[1]),
    a = qdiv(dy, dx),
    c = qsub(p[1], qmul(a, p[0]));
  const l: Lin = { a, b: c, dec: false };
  const N = (v: Rat): string => nMx(v),
    A = N(a);
  const int = [...p, ...q].every((v) => v.d === 1);
  const lowest = `[${N(dy)}/${N(dx)}]` === A || `-[${N(qneg(dy))}/${N(dx)}]` === A;
  b.add([calc0(`a=${RATE_WORDS}`), calc(`${int ? `[#c{${N(q[1])}-${pMx(p[1])}}/#b{${N(q[0])}-${pMx(p[0])}}]` : `(#c{${N(q[1])}-${pMx(p[1])}})÷(#b{${N(q[0])}-${pMx(p[0])}})`}${int && !lowest ? `=[${N(dy)}/${N(dx)}]` : ''}=#c{${A}}`)], {
    label: '傾きを求める',
    goal: '2つの点から、傾き $a$ を求める',
    desc: `$x$ は $${sMx(dx)}$、$y$ は $${sMx(dy)}$。傾きは $${A}$`,
    ...(o.fig ? { fig: o.fig('stair') } : {}),
    fresh: true,
    why: why('2つの点から、なぜ傾きが分かるの？', '傾きは変化の割合と同じ。直線の上の**どの2点**で計算しても、同じ数になる。', [{ lines: [calc0(`(xの増加量)=${N(q[0])}-${pMx(p[0])}=#b{${N(dx)}}`), calc0(`(yの増加量)=${N(q[1])}-${pMx(p[1])}=#c{${N(dy)}}`)], note: `点 $${ptMx(...p)}$ から、点 $${ptMx(...q)}$ へ進んだ分` }], '上と下で、ひく順番をそろえること。片方だけ逆にすると、符号が変わってしまう。'),
    quiz:
      o.quiz === false
        ? []
        : choose('傾き $a$ は、いくつ？', `$${A}$`, [
            [`$${N(qneg(a))}$`, 'ひく順番を、上と下でそろえよう'],
            [`$${N(qdiv(dx, dy))}$`, '上に $y$ の増加量、下に $x$ の増加量だよ'],
            [`$${N(dy)}$`, `$x$ も $${N(dx)}$ 増えているよ。1 あたりにしよう`],
            [`$${N(qadd(a, Q(1)))}$`, '増加量を、もう一度計算してみよう'],
          ]),
  });
  findB(b, l, ...easier(p, q), o);
  b.add(eq('y', linPen(l)), {
    label: '式を書く',
    goal: '傾きと切片を、$y=ax+b$ に入れる',
    desc: `$a=#c{${A}}$、$b=#d{${N(c)}}$ なので $y=${linMx(l)}$`,
    ...(o.fig ? { fig: o.fig('line') } : {}),
    fresh: true,
  });
  return l;
}
function solveRrng(p: Rrng): ReturnType<Mod<Rrng>['solve']> {
  const { x, y, sg } = p,
    b = steps();
  const N = (q: Rat): string => nMx(q);
  const X = x.map(qnum) as [number, number],
    Y = y.map(qnum) as [number, number];
  const g = fitPlane([[X[0], Y[0]], [X[1], Y[1]]], { h: 250, least: 9, leastY: 8, tall: tallOn(N, x, y) });
  /* 数の置き場所。x の数は軸の下か上、y の数は軸の左か右。帯・長方形・ほかの数にかからない所をえらぶ */
  const nums: [id: string, q: P2, v: string, pen: Pen][] = [
    ['x0', [X[0], 0], N(x[0]), 'b'],
    ['x1', [X[1], 0], N(x[1]), 'b'],
    ['y0', [0, Y[0]], N(y[0]), 'c'],
    ['y1', [0, Y[1]], N(y[1]), 'c'],
  ];
  /** 傾きの符号ごとの、左の端・右の端の点 */
  const ends = (s: 1 | -1): [[Rat, Rat], [Rat, Rat]] => (s > 0 ? [[x[0], y[0]], [x[1], y[1]]] : [[x[0], y[1]], [x[1], y[0]]]);
  const P = (q: readonly [Rat, Rat]): P2 => [qnum(q[0]), qnum(q[1])];
  const SG: (1 | -1)[] = sg === 'p' ? [1] : sg === 'n' ? [-1] : [1, -1];
  /** 傾きを求める手で使う階段（長方形のふちにそって、右へ・たてへ） */
  const stairOf = (s: 1 | -1): El[] => {
    const [u, v] = ends(s),
      [a, c] = [P(u), P(v)];
    return neat(offAxis(g.stair('s', a, c[0] - a[0], c[1] - a[1], { tx: sMx(qsub(v[0], u[0])), ty: sMx(qsub(v[1], u[1])) }), scaleOf(g)), (q) => g.scene(q, ''));
  };
  /* 階段の「＋○」の場所も、あけておく */
  const keep: El[] = SG.flatMap(stairOf).filter((e) => e.k === 'txt');
  /* 軸が長方形の中を通るときは、数を長方形の外がわに書く（ふちの上に書くと、階段の矢印がかくれてしまう） */
  const inX = X[0] < -1e-9 && X[1] > 1e-9,
    inY = Y[0] < -1e-9 && Y[1] > 1e-9;
  const tags = nums.map(([, q, v], i): Tag => {
    const down = Y[0] + Y[1] >= 0 ? 1 : -1,
      side = X[0] + X[1] >= 0 ? -1 : 1,
      out = i % 2 ? 1 : -1;
    const at = (dx: number, dy: number): Spot => ({ dx, dy, anchor: dx > 0 ? 'l' : dx < 0 ? 'r' : 'c' });
    const cands: Spot[] =
      i < 2
        ? inY
          ? [at(8 * out, 14 * down), at(8 * out, -14 * down), at(0, 15 * down), at(0, -15 * down)]
          : [at(0, 15 * down), at(8 * out, 15 * down), at(0, -15 * down), at(8 * out, -15 * down), at(-8 * out, 15 * down), at(0, 19 * down)]
        : inX
          ? [at(9 * side, -13 * out), at(-9 * side, -13 * out), at(9 * side, 0), at(-9 * side, 0)]
          : [at(9 * side, 0), at(13 * side, 0), at(-9 * side, 0), at(-13 * side, 0), at(9 * side, -13 * out), at(-9 * side, -13 * out), at(9 * side, 13 * out)];
    const lines: El[] = [seg('_', [X[0], 0], [X[1], 0]), seg('_', [0, Y[0]], [0, Y[1]]), seg('_', [X[0], Y[0]], [X[0], Y[1]]), seg('_', [X[1], Y[0]], [X[1], Y[1]])];
    /* 自分がのっている線は、よけなくてよい */
    return { p: q, v, cands, size: 14.5, avoid: [...(i < 2 ? [lines[1]] : [lines[0], ...(Math.abs(X[0]) < 1e-9 ? [] : [lines[2]]), ...(Math.abs(X[1]) < 1e-9 ? [] : [lines[3]])]), ...keep] };
  });
  const spots = spotsAt(g, tags),
    labels: El[] = nums.map(([id, q, v, pen], i) => txt(id, q, v, { bold: true, size: 14.5, box: true, pen, ...spots[i] }));
  /** 2つの帯と、それをのばした長方形。soft は、ほかのものを目立たせたいときの、うすい形 */
  const edges: El[] = [[X[0], Y[0], X[1], Y[0]], [X[1], Y[0], X[1], Y[1]], [X[1], Y[1], X[0], Y[1]], [X[0], Y[1], X[0], Y[0]]].map(([a, c, d, e]) => seg('_', [a, c], [d, e]));
  const frame = (soft: boolean = false): El[] => [
    g.region('box', [[X[0], Y[0]], [X[1], Y[0]], [X[1], Y[1]], [X[0], Y[1]]], { pen: 'g', fill: soft ? 0.05 : 0.12, line: true }),
    seg('bx', [X[0], 0], [X[1], 0], { pen: 'b', w: 7, o: soft ? 0.22 : 0.55 }),
    seg('by', [0, Y[0]], [0, Y[1]], { pen: 'c', w: 7, o: soft ? 0.22 : 0.55 }),
    ...labels,
  ];
  const diag = (s: 1 | -1, o: number = 1): El[] => {
    const [u, v] = ends(s).map(P);
    return [seg('dg', u, v, { pen: 'a', w: 4.4, o }), dotp('d0', u, { r: 5.4, pen: 'a' }), dotp('d1', v, { r: 5.4, pen: 'a' })];
  };
  const yd = dom(N(y[0]), N(y[1]), [true, true], 'y');
  const say1 = `x は ${alt(N(x[0]))} から ${alt(N(x[1]))}、y は ${alt(N(y[0]))} から ${alt(N(y[1]))}`;
  b.start([ctr(dom(N(x[0]), N(x[1]), [true, true], 'x', 'b')), ctr(dom(N(y[0]), N(y[1]), [true, true], 'y', 'c'))], {
    label: '2つの変域を見る',
    goal: '$y=ax+b$ の $a$ と $b$ を求める',
    desc: '2つの帯をのばすと、長方形ができる。グラフは、この長方形の**かどからかどへ**ななめに通る',
    fig: g.scene(frame(), `${say1} の長方形`),
  });
  const got: Lin[] = [];
  if (sg === 'b')
    b.add([ctr('a>0→"右上がり"'), ctr('a<0→"右下がり"')], {
      label: '場合を分ける',
      goal: '$a$ の符号で、2通りに分けて考える',
      desc: '$a$ が正か負かは、問題に書いていない。どちらもありえるので、両方を調べる',
      fig: g.scene([...frame(), seg('dp', [X[0], Y[0]], [X[1], Y[1]], { pen: 'a', w: 3.4 }), seg('dn', [X[0], Y[1]], [X[1], Y[0]], { pen: 'e', w: 3.4, dash: true })], '長方形の対角線が2本。右上がりと右下がり'),
      fresh: true,
      why: why('なぜ、2通りあるの？', '長方形の**対角線は2本**。どちらの直線でも、$x$ の変域と $y$ の変域は、問題と同じになる。', [{ play: SG.map((s) => g.scene([...frame(), ...diag(s)], s > 0 ? '右上がりの対角線' : '右下がりの対角線')), note: '右上がりでも、右下がりでも、同じ長方形にぴったり入る', ms: 1300 }], '問題に「$a>0$」や「$a<0$」と書いてあったら、1通りだけでよい。'),
      quiz: choose('$a$ の符号が書いていないとき、答えは何通りある？', '2通り（$a>0$ と $a<0$）', [
        ['1通り（$a>0$ だけ）', '右下がりの直線でも、同じ変域になることはないかな'],
        ['1通り（$a<0$ だけ）', '右上がりの直線でも、同じ変域になることはないかな'],
        ['数えきれないほどある', '長方形のかどからかどへ通る直線は、何本ひけるかな'],
      ]),
    });
  SG.forEach((s, i) => {
    const [u, v] = ends(s),
      short = i > 0;
    const bad = s > 0 ? y[1] : y[0];
    b.add([ctr(`x=#b{${N(u[0])}}→y=#c{${N(u[1])}}`), ctr(`x=#b{${N(v[0])}}→y=#c{${N(v[1])}}`)], {
      label: sg === 'b' ? `a が${s > 0 ? '正' : '負'}のとき` : '端の組を決める',
      goal: `${s > 0 ? '右上がり' : '右下がり'}のときに、通る2つの点を決める`,
      desc: s > 0 ? '右上がりなので、$x$ が小さい端で $y$ も小さい' : '右下がりなので、$x$ が小さい端で、$y$ は**大きい**',
      fig: g.scene([...frame(), ...diag(s)], `長方形の、${s > 0 ? '左下から右上' : '左上から右下'}への対角線`),
      fresh: true,
      why: why('どの数とどの数が、組になるの？', s > 0 ? '$a>0$ は**右上がり**。左の端がいちばん低く、右の端がいちばん高い。' : '$a<0$ は**右下がり**。左の端がいちばん高く、右の端がいちばん低い。', [{ fig: g.scene([...frame(), ...diag(s)], `${s > 0 ? '右上がり' : '右下がり'}の直線`), note: `$x=${N(u[0])}$ のとき $y=${N(u[1])}$、$x=${N(v[0])}$ のとき $y=${N(v[1])}$` }], s > 0 ? undefined : '左どうし・右どうしを、そのまま組にしないこと。右下がりのときは、逆になるよ。'),
      quiz: choose(`$a${s > 0 ? '>' : '<'}0$ のとき、$x=${N(u[0])}$ に対応する $y$ は？`, `$y=${N(u[1])}$`, [
        [`$y=${N(bad)}$`, s > 0 ? '右上がりの直線。左の端は、高いかな。低いかな' : '右下がりの直線。左の端は、高いかな。低いかな'],
        [`$y=${N(x[1])}$`, 'それは $x$ の変域の数だよ'],
        ['$y=0$', '長方形のかどを見よう'],
      ]),
    });
    const l = throughTwo(b, u, v, {
      short,
      quiz: !short,
      fig: (k) => {
        const m: Lin = { a: qdiv(qsub(v[1], u[1]), qsub(v[0], u[0])), b: Q0, dec: false };
        m.b = qsub(u[1], qmul(m.a, u[0]));
        return k === 'stair' ? g.scene([...frame(true), ...diag(s, 0.6), ...stairOf(s)], `${s > 0 ? '左下' : '左上'}の点から、右へ ${alt(sMx(qsub(v[0], u[0])))}、たてへ ${alt(sMx(qsub(v[1], u[1])))}`) : g.scene([...frame(true), ...g.line('f', qnum(m.a), qnum(m.b)), ...diag(s), ...nameLine(g, 'fn', m, `y=${linPen(m)}`, { avoid: [...edges, ...frame(), ...diag(s)] })], `${altLin(m)} の直線が、長方形のかどからかどへ通る`);
      },
    });
    got.push(l);
  });
  const chk = got.map((l) => `$y=${linMx(l)}$ は、$x=${N(x[0])}$ で $${N(yAt(l, x[0]))}$、$x=${N(x[1])}$ で $${N(yAt(l, x[1]))}$`).join('。');
  return b.done({
    answer: got.map((l) => `$a=${N(l.a)}$、$b=${N(l.b)}$`).join(' または\n'),
    check: `端の数を入れてみよう。${chk}。${got.length > 1 ? 'どちらの式も、' : ''}$${yd}$ の両はしになっている！`,
    doneGoal: got.length > 1 ? '2通りの式が分かった！' : '式が分かった！',
  });
}
export const rrngMod: Mod<Rrng> = {
  kind: {
    k: 'rrng',
    name: '変域から式を求める',
    group: '変域',
    sub: 'a と b を求める',
    form: '$x$ の変域 {0} $≦x≦$ {1}\n$y$ の変域 {2} $≦y≦$ {3}\n$a$ の符号 {a}',
    f: [
      { name: 'x の変域の左の数', keys: ['frac'], ops: '-', size: 's' },
      { name: 'x の変域の右の数', keys: ['frac'], ops: '-', size: 's' },
      { name: 'y の変域の左の数', keys: ['frac'], ops: '-', size: 's' },
      { name: 'y の変域の右の数', keys: ['frac'], ops: '-', size: 's' },
    ],
    o: [{ name: 'a の符号', items: [{ v: 'p', t: '正' }, { v: 'n', t: '負' }, { v: 'b', t: 'どちらもある' }] }],
    ex: [vals('rrng', ['-1', '2', '3', '9'], ['p']), vals('rrng', ['-2', '3', '-7', '8'], ['n']), vals('rrng', ['0', '4', '1', '9'], ['b'])],
  },
  read: (v) => {
    const x = readEnds(v, 0, 'x', 100),
      y = readEnds(v, 2, 'y', 1000);
    const a = qdiv(qsub(y[1], y[0]), qsub(x[1], x[0]));
    if (a.d > 12) throw new UserError('傾きが、こまかい分数になります。もう少し、きりのよい数にしてください');
    tooBig(qsub(y[0], qmul(a, x[0])), qadd(y[1], qmul(a, x[0])));
    return { k: 'rrng', x, y, sg: rOpt(v, 0, ['p', 'n', 'b']) };
  },
  text: (p) => `x：${alt(nMx(p.x[0]))}〜${alt(nMx(p.x[1]))}、y：${alt(nMx(p.y[0]))}〜${alt(nMx(p.y[1]))} となる式`,
  ask: (p) => ({ text: `一次関数 $y=ax+b$ は、$x$ の変域が $${dom(nMx(p.x[0]), nMx(p.x[1]), [true, true], 'x')}$ のとき、$y$ の変域が $${dom(nMx(p.y[0]), nMx(p.y[1]), [true, true], 'y')}$ になる。${p.sg === 'p' ? '$a>0$ のとき、' : p.sg === 'n' ? '$a<0$ のとき、' : ''}$a$ と $b$ の値を求めよう。` }),
  start: () => '$a$ と $b$ を求める',
  solve: solveRrng,
};
