/* 変域。
 *   rng  … x の変域から y の変域を求める（**0 をふくむと、いちばん下（上）が原点になる**）
 *   rrng … x の変域と y の変域から、a を求める
 *   rend … y の変域から、x の変域の分からない端を求める
 * 図は「x の帯をグラフにぶつけて、y 軸へはね返す」。点がグラフの上を歩くと、y 軸がぬられていく。 */
import { Q, Q0, qdiv, qeq, qmul, qneg, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { RangeFig } from '../../figure/funcfig.ts';
import type { Plane } from '../../figure/graph.ts';
import { fitPlane, tallOn } from '../../figure/planefit.ts';
import { dotp, seg, type El, type P2, type Pen, type Scene } from '../../figure/scene.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { say } from '../../kit/line.ts';
import type { Why } from '../../kit/theme.ts';
import { chooseVal } from '../../kit/value.ts';
import { rNum, rOpt, vals, type Vals } from '../../kit/vals.ts';
import { nMx, qnum } from '../../math/num.ts';
import { alt, altSq, ctr, decOf, eq, fOf, findA, num, okNum, putY, rSq, rootMx, sq, sqMx, sqPen, subLine, writeEq, yAt, yNg, type Mod, type Sq } from './core.ts';
import { NUM } from './form.ts';

type Inc = readonly [boolean, boolean];
const rel = (inc: boolean): string => (inc ? '≦' : '<');
/** 変域の記法 */
export const dom = (lo: string, hi: string, inc: Inc, v: string, pen?: Pen): string => {
  const p = (s: string): string => (pen ? `#${pen}{${s}}` : s);
  return `${p(lo)}${rel(inc[0])}${v}${rel(inc[1])}${p(hi)}`;
};
const altDom = (lo: string, hi: string, inc: Inc, v: string): string => `${alt(lo)}${inc[0] ? '≦' : '＜'}${v}${inc[1] ? '≦' : '＜'}${alt(hi)}`;
const SIGNS = [
  { v: 'e', t: '≦' },
  { v: 'l', t: '＜' },
];
/** 変域の両はしを読む */
function readEnds(v: Vals, i: number, name: string, max: number): [Rat, Rat] {
  const a = rNum(v.f[i], `${name} の変域の左の数`, { max }),
    b = rNum(v.f[i + 1], `${name} の変域の右の数`, { max });
  if (qeq(a, b)) throw new UserError(`${name} の変域の両はしが同じ数です。ちがう数を入れてください`);
  if (qnum(a) > qnum(b)) throw new UserError(`${name} の変域は、左に小さい数、右に大きい数を入れてください`);
  if ([a, b].some((q) => q.d > 12 && 100 % q.d !== 0)) throw new UserError('分母が大きすぎます。もう少し、きりのよい数にしてください');
  return [a, b];
}
export interface YR {
  lo: Rat;
  hi: Rat;
  inc: Inc;
  /** 変域の中（端をのぞく）に 0 がある */
  zero: boolean;
}
/** x の変域 → y の変域 */
export function yRange(q: Sq, x: readonly [Rat, Rat], inc: Inc): YR {
  const zero = x[0].n < 0 && x[1].n > 0;
  const c: { y: Rat; inc: boolean }[] = [{ y: yAt(q, x[0]), inc: inc[0] }, { y: yAt(q, x[1]), inc: inc[1] }, ...(zero ? [{ y: Q0, inc: true }] : [])];
  const pick = (s: 1 | -1): { y: Rat; inc: boolean } => {
    const y = c.reduce((a, b) => (qnum(b.y) * s > qnum(a.y) * s ? b : a)).y;
    return { y, inc: c.some((t) => qeq(t.y, y) && t.inc) };
  };
  const [lo, hi] = [pick(-1), pick(1)];
  return { lo: lo.y, hi: hi.y, inc: [lo.inc, hi.inc], zero };
}
function rangeFig(q: Sq, x: readonly [Rat, Rat], inc: Inc, N: (r: Rat) => string): { g: Plane; R: RangeFig; f: (x: number) => number; line: (o?: number) => El } {
  const y = x.map((v) => yAt(q, v)) as [Rat, Rat],
    f = fOf(q);
  const far = Math.max(Math.abs(qnum(x[0])), Math.abs(qnum(x[1])));
  const g = fitPlane([[qnum(x[0]), qnum(y[0])], [qnum(x[1]), qnum(y[1])], [far, 0], [-far, 0], [0, 0]], { h: 250, least: 9, leastY: 7, tall: tallOn(N, x, y) });
  const zero = x[0].n < 0 && x[1].n > 0;
  const R = new RangeFig(g, { f, x: [qnum(x[0]), qnum(x[1])], inc, xt: [N(x[0]), N(x[1])], yt: [N(y[0]), N(y[1])], ...(zero ? { turn: { x: 0, t: '0' } } : {}) });
  return { g, R, f, line: (o = 0.35) => g.parab('f', qnum(q.a), { pen: 'a', o }) };
}
/** y の変域の帯だけ（軸の上の太い線と、両はしの点と数）。グラフからうつした面や、とちゅうの数を先に出すと、a や k の答えが見えてしまうため。
 *  ys は、左のはし・右のはし・折り返す所の y。ends は、問題に書いてある y の変域のはし */
function bandOf(els: readonly El[], ys: readonly number[], ends: readonly number[]): El[] {
  const show = new Set(['rg-y', 'rg-y0', 'rg-y1', ...ys.flatMap((v, i) => (ends.some((z) => Math.abs(z - v) < 1e-9) ? [`rg-yt${i}`] : []))]);
  return els.filter((e) => show.has(e.id));
}
/** 0 をふくむと、最小（最大）が 0 になるわけ */
function whyZero(q: Sq, x: readonly [Rat, Rat], N: (r: Rat) => string): Why {
  const { g, f, line } = rangeFig(q, x, [true, true], N),
    up = q.a.n > 0,
    [p, r] = [qnum(x[0]), qnum(x[1])];
  const sc = (v: number): Scene => {
    const P: P2 = [v, f(v)];
    return g.scene([line(0.5), g.parab('t', qnum(q.a), { pen: 'a', from: p, to: Math.max(v, p + 1e-6), w: 4 }), seg('h', P, [0, P[1]], { pen: 'c', dash: true, w: 1.8 }), dotp('b', P, { pen: 'e', r: 7, hot: true })], `点が、x＝${alt(N(Q(Math.round(v * 100), 100)))} の所にある`);
  };
  const [y1, y2] = [N(yAt(q, x[0])), N(yAt(q, x[1]))];
  return why('なぜ、はしだけではいけないの？', `点は、左のはしから右のはしまで動く**とちゅうで、原点を通る**。そこで $y$ はいちばん${up ? '小さい' : '大きい'} $0$ になる。`, [{ play: [sc(p), sc(0), sc(r)], note: `$y$ は $${y1}$ から $0$ になり、そこで折り返して $${y2}$ へ動く` }], `はしの $${y1}$ と $${y2}$ だけを見て答えるまちがいが、とても多い。$x$ の変域に $0$ があるかを、先に見よう。`);
}

/* ---- x の変域 → y の変域（rng） ---- */

interface RngP {
  k: 'rng';
  q: Sq;
  x: [Rat, Rat];
  inc: Inc;
}
function solveRng(p: RngP): ReturnType<Mod<RngP>['solve']> {
  const { q, x, inc } = p,
    N = num(q.dec),
    b = steps(),
    up = q.a.n > 0;
  const y = x.map((v) => yAt(q, v)) as [Rat, Rat],
    Y = yRange(q, x, inc),
    { g, R, line } = rangeFig(q, x, inc, N);
  /* 帯をかいたあとは、両はしの数を大きく書くので、軸の同じ数の目もりは消す（点や曲線に重なるため） */
  const twice = new Set(x.map((v) => `axx${qnum(v)}`));
  const sc = (els: readonly El[], a: string, o?: number): Scene => {
    const S = g.scene([line(o), ...els], a);
    const ys = els.some((e) => e.id === 'rg-yt0' || e.id === 'rg-yt1') ? x.map((v) => `axy${qnum(yAt(q, v))}`) : [];
    return els.length ? { ...S, els: S.els.filter((e) => !twice.has(e.id) && !ys.includes(e.id)) } : S;
  };
  /* 折り返す所の y（0）は、「点を動かして見る」まで書かない（先に書くと、答えが見えてしまう） */
  const noTurn = (els: readonly El[]): El[] => els.filter((e) => e.id !== 'rg-yt2');
  const yd = dom(N(Y.lo), N(Y.hi), Y.inc, 'y'),
    ax = altDom(N(x[0]), N(x[1]), inc, 'x');
  /* 0 が端にあるときも「頂点が変域の中（端）」 */
  const edge0 = !x[0].n || !x[1].n;
  b.start([eq('y', sqPen(q)), ctr(dom(N(x[0]), N(x[1]), inc, 'x', 'b'))], { label: '問題の式と、x の変域', goal: '$y$ の変域を求める', desc: `$x$ が $${N(x[0])}$ から $${N(x[1])}$ まで動くとき、$y$ はどこからどこまで動くか`, fig: sc([], `${altSq(q)} のグラフ`, 0.9) });
  b.group({ label: '使う所だけを見る', goal: 'グラフのうち、$x$ の変域に入る所を見つける', desc: '$x$ 軸の帯を、グラフにぶつける。太い所だけを使う' });
  b.step(ctr(dom(N(x[0]), N(x[1]), inc, 'x', 'b')), { label: 'x 軸に帯をかく', desc: `$x$ が動けるのは、$${N(x[0])}$ から $${N(x[1])}$ まで`, fig: sc(R.at(1), `x 軸の上に、${ax} の帯`), fresh: true, why: why('変域って、何のこと？', '**変数がとることのできる値の範囲**を、変域という。不等号を使って書く。', [{ play: [sc(R.at(1), 'x 軸の上の帯'), sc(R.at(2), 'グラフの使う所'), sc(R.at(4), 'y 軸にうつした帯')], note: 'だいだいの帯が $x$ の変域。グラフではね返して、緑の帯（$y$ の変域）が決まる' }]) });
  b.step(say('グラフの**太い所**だけを使う'), { label: 'グラフにぶつける', desc: '帯の真上・真下にある所だけが、$x$ の変域に入っている', fig: sc(R.at(2), `グラフのうち、${ax} の部分だけが太い`), fresh: true });
  b.add(say(Y.zero ? '$x$ の変域に $0$ が**ある** → 原点を通る' : edge0 ? '$x$ の変域の**はし**が、ちょうど $0$' : '$x$ の変域に $0$ は**ない** → 原点は通らない'), {
    label: '0 をふくむかを見る',
    goal: '$x$ の変域の中に、$0$ があるかを確かめる',
    desc: Y.zero ? `$${N(x[0])}$ と $${N(x[1])}$ の間に $0$ がある。頂点も、使う所に入っている` : edge0 ? 'はしの点が、放物線の頂点（原点）' : `$${N(x[0])}$ から $${N(x[1])}$ までの間に $0$ はない。グラフの片がわだけを使う`,
    fig: sc([...R.at(2), dotp('zz', [0, 0], { pen: Y.zero || edge0 ? 'e' : 'g', r: 6.5, hot: Y.zero || edge0 })], Y.zero ? '使う所に、原点が入っている' : '原点の場所を見た図'),
    fresh: true,
    why: Y.zero ? whyZero(q, x, N) : why('なぜ、0 があるかを見るの？', `放物線は、**原点で向きが変わる**。$0$ が中にあれば折り返すので、$y$ のはしが変わる。`, [{ fig: sc([...R.at(2)], '使う所だけが太いグラフ'), note: edge0 ? 'この問題では、はしがちょうど原点。とちゅうで折り返さない' : 'この問題では、使う所に原点が入っていない。片がわを進むだけで、折り返さない' }], '$0$ が中にあるときは、はしの2つだけでは決まらないよ。'),
    quiz: choose('使う部分に、頂点（原点）は入っている？', Y.zero ? '入っている' : edge0 ? '左か右のはしが、頂点になっている' : '入っていない', [[Y.zero ? '入っていない' : '入っている（とちゅうで折り返す）', '$x$ の変域の両はしの、符号を見よう'], !Y.zero && !edge0 && ['左か右のはしが、頂点になっている', 'はしの数は、$0$ かな'], edge0 && ['入っていない', 'はしの数を、もう一度見よう']]),
  });
  b.group({ label: 'はしの y を求める', goal: '左のはしと右のはしで、$y$ を計算する', desc: `$y$ は $${N(y[0])}$ と $${N(y[1])}$`, quiz: chooseVal(`$x=${N(x[x[0].n ? 0 : 1])}$ のとき、$y$ の値は？`, `$${N(y[x[0].n ? 0 : 1])}$`, yNg(q, x[x[0].n ? 0 : 1])) });
  const row = (i: 0 | 1): string => (x[i].n ? subLine(q, x[i]) : '#c{0}');
  b.step(eq('y', row(0)), { label: '左のはしの y', desc: `$x=#b{${N(x[0])}}$ を式に入れる`, fig: sc(noTurn(R.at(2, { yt: [true, false], rays: [true, false] })), `左のはしの点の高さは ${alt(N(y[0]))}`), fresh: true });
  b.step(eq('y', row(1)), { label: '右のはしの y', desc: `$x=#b{${N(x[1])}}$ を式に入れる`, fig: sc(noTurn(R.at(2, { yt: [true, true], rays: [true, true] })), `右のはしの点の高さは ${alt(N(y[1]))}`), fresh: true });
  const lowAt = Y.zero && up ? '原点（$x=0$）' : qeq(Y.lo, y[0]) && qeq(y[0], y[1]) ? '両方のはし' : qeq(Y.lo, y[0]) ? `左のはし（$x=${N(x[0])}$）` : `右のはし（$x=${N(x[1])}$）`,
    highAt = Y.zero && !up ? '原点（$x=0$）' : qeq(Y.hi, y[0]) && qeq(y[0], y[1]) ? '両方のはし' : qeq(Y.hi, y[0]) ? `左のはし（$x=${N(x[0])}$）` : `右のはし（$x=${N(x[1])}$）`;
  const Lx = `左のはし（$x=${N(x[0])}$）`,
    Rx = `右のはし（$x=${N(x[1])}$）`,
    Ox = '原点（$x=0$）';
  const target = up ? lowAt : highAt;
  b.add(say(`いちばん小さいのは $#c{${N(Y.lo)}}$、いちばん大きいのは $#c{${N(Y.hi)}}$`), {
    label: '点を動かして見る',
    goal: '$y$ がいちばん小さい所と、大きい所を見つける',
    desc: `いちばん小さいのは${lowAt}、いちばん大きいのは${highAt}`,
    fig: sc(R.walk(1, { yt: [true, true] }), `点がグラフの上を動いた。y 軸の ${alt(N(Y.lo))} から ${alt(N(Y.hi))} までがぬられた`),
    tween: (t) => sc(R.walk(t, { yt: [true, true] }), '点がグラフの上を動く'),
    ms: 2400,
    fresh: true,
    why: Y.zero ? why('遠いはしは、どうやって分かるの？', `$x$ が $0$ から**遠いはし**ほど、$y$ は $0$ からはなれる。${qeq(y[0], y[1]) ? 'この問題では、両はしが同じ遠さ' : `この問題では $${N(Math.abs(qnum(x[0])) > Math.abs(qnum(x[1])) ? x[0] : x[1])}$ のほうが遠い`}。`, [{ fig: sc(R.at(4), 'x の帯と y の帯'), note: `$y$ の変域は、原点の $0$ と、遠いはしの $${N(up ? Y.hi : Y.lo)}$ で決まる` }], '「右のはしが、いつも最大」ではないよ。') : why('この問題は、はしだけでいいの？', '使う所に頂点が**とちゅうで入らない**ので、上がりつづけるか、下がりつづけるか。だから、はしで決まる。', [{ play: [sc(R.at(2), 'グラフの使う所'), sc(R.at(4), 'y 軸にうつした帯')], note: '片がわだけなら、とちゅうで折り返さない' }]),
    quiz: choose(`$y$ がいちばん${up ? '小さい' : '大きい'}のは、どこ？`, target, [[Y.zero ? Lx : target === Lx ? Rx : Lx, Y.zero ? '点が動くとちゅうに、もっといい所がないかな' : 'グラフの太い所を、左から右へなぞってみよう'], [Y.zero ? Rx : Ox, Y.zero ? '点が動くとちゅうも、見てみよう' : '原点は、使う所のとちゅうにあるかな']]),
  });
  const ends = [y[0], y[1]].sort((u, w) => qnum(u) - qnum(w));
  b.add(ctr(dom(N(Y.lo), N(Y.hi), Y.inc, 'y', 'c')), {
    label: '小さいほうから書く',
    goal: '$y$ の変域を、不等号で書く',
    desc: '小さい数を左、大きい数を右に書く' + (Y.inc[0] && Y.inc[1] ? '' : '。ふくまない端は $<$ を使う'),
    fig: sc(R.at(4), `y の変域は ${altDom(N(Y.lo), N(Y.hi), Y.inc, 'y')}`),
    fresh: true,
    ...(Y.inc[0] && Y.inc[1] ? {} : { why: why('≦ と ＜ は、どう決めるの？', '端の $x$ が**ふくまれない**なら、そのときの $y$ もふくまれない。ただし、頂点は $x=0$ が中にあれば、いつもふくむ。', [{ fig: sc(R.at(4), '黒丸はふくむ、白丸はふくまない'), note: '● は、その数をふくむ（≦）。○ は、ふくまない（＜）' }]) }),
    quiz: choose('$y$ の変域は、どれ？', `$${yd}$`, [
      !(Y.inc[0] && Y.inc[1]) && [`$${dom(N(Y.lo), N(Y.hi), [true, true], 'y')}$`, '端の $x$ をふくむかどうかを、もう一度見よう'],
      Y.zero && !qeq(ends[0], ends[1]) && [`$${dom(N(ends[0]), N(ends[1]), [true, true], 'y')}$`, '$x=0$ のときの $y$ も、忘れずに見よう'],
      Y.zero && qeq(ends[0], ends[1]) && [`$y=${N(ends[0])}$`, 'とちゅうの点の高さも、見てみよう'],
      !(up && !Y.lo.n && !Y.hi.n) && [`$${dom(N(Y.hi), N(Y.lo), [Y.inc[1], Y.inc[0]], 'y')}$`, '小さい数を左に書くよ。負の数の大小に気をつけよう'],
      Y.zero && !qeq(ends[0], ends[1]) && [`$${up ? dom('0', N(ends[0]), [true, true], 'y') : dom(N(ends[1]), '0', [true, true], 'y')}$`, '$0$ から遠いほうのはしは、どちらかな'],
      [`$${dom(N(x[0]), N(x[1]), inc, 'y')}$`, 'それは $x$ の変域だよ。$y$ の値で書こう'],
      !Y.zero && [`$${up ? dom('0', N(ends[1]), [true, true], 'y') : dom(N(ends[0]), '0', [true, true], 'y')}$`, '$x=0$ は、変域に入っているかな'],
    ]),
  });
  const m = Y.zero ? Q(1) : qdiv(Q(x[0].n * x[1].d + x[1].n * x[0].d, x[0].d * x[1].d), Q(2)),
    inX = qnum(m) < qnum(x[1]) ? m : Q(-1);
  const use = qnum(inX) > qnum(x[0]) && qnum(inX) < qnum(x[1]) ? inX : qdiv(x[1], Q(2));
  return b.done({ answer: `$${yd}$`, check: `間の数 $x=${N(use)}$ を入れると $y=${N(yAt(q, use))}$。ちゃんと $${N(Y.lo)}$ と $${N(Y.hi)}$ の間に入っている。`, doneGoal: '$y$ の変域が分かった！' });
}
export const rngMod: Mod<RngP> = {
  kind: {
    k: 'rng',
    name: 'yの変域',
    group: '変域',
    sub: 'xの変域から求める',
    form: '$y=$ {0}\n$x$ の変域\n{1} {a} $x$ {b} {2}',
    f: [{ name: '式', keys: ['x', 'sq', 'frac'], ops: '-.', size: 'l' }, { name: 'x の変域の左の数', ...NUM }, { name: 'x の変域の右の数', ...NUM }],
    o: [{ name: '左の不等号', items: SIGNS }, { name: '右の不等号', items: SIGNS }],
    ex: [vals('rng', ['x^2', -1, 2], ['e', 'e']), vals('rng', ['-2x^2', -3, 1], ['e', 'e']), vals('rng', ['[1/2]x^2', 2, 4], ['e', 'e']), vals('rng', ['-x^2', -4, -2], ['e', 'l']), vals('rng', ['3x^2', -2, 2], ['l', 'e'])],
    note: '≦ は、その数をふくむ。＜ は、ふくまない',
  },
  read: (v) => {
    const q = rSq(v.f[0]),
      x = readEnds(v, 1, 'x', 100),
      ys = x.map((t) => yAt(q, t));
    okNum(...ys);
    q.dec = decOf(v, q.a, ...x, ...ys);
    return { k: 'rng', q, x, inc: [rOpt(v, 0, ['e', 'l']) === 'e', rOpt(v, 1, ['e', 'l']) === 'e'] };
  },
  text: (p) => `${altSq(p.q)}（${altDom(nMx(p.x[0], p.q.dec), nMx(p.x[1], p.q.dec), p.inc, 'x')}）の y の変域`,
  ask: (p) => ({ text: `次の関数で、$x$ の変域が $${dom(nMx(p.x[0], p.q.dec), nMx(p.x[1], p.q.dec), p.inc, 'x')}$ のとき、$y$ の**変域**を求めよう。`, lines: [eq('y', sqMx(p.q))] }),
  start: () => '$y$ の変域を求める',
  solve: solveRng,
};

/* ---- 変域から a（rrng） ---- */

interface RrP {
  k: 'rrng';
  x: [Rat, Rat];
  y: [Rat, Rat];
  q: Sq;
}
function solveRr(p: RrP): ReturnType<Mod<RrP>['solve']> {
  const { x, y, q } = p,
    N = num(q.dec),
    b = steps(),
    up = q.a.n > 0,
    zero = x[0].n <= 0 && x[1].n >= 0;
  const [A0, A1] = x.map((v) => Math.abs(qnum(v)));
  const far = A0 > A1 ? x[0] : x[1],
    near = A0 > A1 ? x[1] : x[0],
    tie = A0 === A1;
  const yf = up ? y[1] : y[0],
    I: Inc = [true, true];
  const { g, R, line } = rangeFig(q, x, I, N);
  const bandX = R.at(1),
    bandY = bandOf(R.at(4), [qnum(yAt(q, x[0])), qnum(yAt(q, x[1])), 0], y.map(qnum));
  const S = (els: readonly El[], a: string): Scene => g.scene(els, a);
  const base = S([...bandX, ...bandY], `x 軸の ${alt(N(x[0]))} から ${alt(N(x[1]))} の帯と、y 軸の ${alt(N(y[0]))} から ${alt(N(y[1]))} の帯`);
  const F: P2 = [qnum(far), qnum(yf)];
  b.start([ctr(dom(N(x[0]), N(x[1]), I, 'x', 'b')), ctr(dom(N(y[0]), N(y[1]), I, 'y', 'c'))], { label: '2つの変域', goal: '$y=ax^2$ の $a$ を求める', desc: '$x$ の変域と、$y$ の変域が分かっている', fig: base });
  b.add(say(up ? '$y$ は $0$ 以上 → $a$ は**正**の数（上に開く）' : '$y$ は $0$ 以下 → $a$ は**負**の数（下に開く）'), {
    label: 'a の符号を決める',
    goal: '$y$ の変域から、グラフの開く向きを読む',
    desc: up ? 'グラフが $x$ 軸の上がわにあるので、上に開く' : 'グラフが $x$ 軸の下がわにあるので、下に開く',
    fig: S([...bandX, ...bandY, line(0.3)], `${up ? '上' : '下'}に開く放物線の、だいたいの形`),
    fresh: true,
    why: why('y の変域で、なぜ符号が分かるの？', '$x^2$ は $0$ 以上なので、$y$ の符号は $a$ の符号と**同じ**。', [{ lines: [ctr(`a>0" → "y≧0`), ctr(`a<0" → "y≦0`)], note: `この問題の $y$ は $${N(y[0])}$ から $${N(y[1])}$ まで` }]),
    quiz: choose('$a$ は、正の数？ 負の数？', up ? '正の数' : '負の数', [[up ? '負の数' : '正の数', '$y$ が $0$ 以上か、$0$ 以下かを見よう']]),
  });
  b.add(ctr(`x=#b{${N(far)}}" のとき  "y=#c{${N(yf)}}`), {
    label: '対応するはしを見つける',
    goal: `$y=${N(yf)}$ になるのは、$x$ がいくつのときかを考える`,
    desc: tie ? `両はしは、$0$ から同じ遠さ。どちらでも $y=${N(yf)}$ になる` : `$0$ から**遠いはし**の $x=${N(far)}$ で、$y$ が $0$ からいちばんはなれる`,
    fig: S([...bandX, ...bandY, line(0.3), seg('v', [F[0], 0], F, { pen: 'b', dash: true, w: 1.8 }), seg('h', F, [0, F[1]], { pen: 'c', dash: true, w: 1.8 }), dotp('p', F, { pen: 'e', r: 6.5, hot: true })], `x が ${alt(N(far))}、y が ${alt(N(yf))} の点`),
    fresh: true,
    why: why('どちらのはしを使えばいいの？', '放物線は、$x$ が $0$ から**遠いほど**、$y$ も $0$ から遠くなる。だから、遠いほうのはしを見る。', [{ lines: [ctr(tie ? `"0 から "${N(far)}" まで と、0 から "${N(near)}" までは、同じ距離"` : `"0 からの距離：  "${N(Q(Math.abs(far.n), far.d))}" と "${N(Q(Math.abs(near.n), near.d))}`)] }, { fig: S([...bandX, line(0.6), dotp('p', F, { pen: 'e', r: 6.5 })], '遠いはしの点') }], '「右のはしが、いつも最大」と決めつけないこと。'),
    quiz: tie ? choose(`$y=${N(yf)}$ になるのは？`, '$x$ が、どちらのはしのときも', [['左のはしのときだけ', '左右は、同じ形だよ'], ['$x=0$ のとき', '$x=0$ のとき、$y$ はいくつ？']]) : choose(`$y=${N(yf)}$ になるのは、$x$ がいくつのとき？`, `$x=${N(far)}$`, [[`$x=${N(near)}$`, '$0$ から遠いのは、どちらのはしかな'], near.n !== 0 && zero && ['$x=0$', '$x=0$ のとき、$y$ はいつも $0$ だよ'], [`$x=${N(yf)}$`, 'それは $y$ の値だよ']]),
  });
  const pts = [dotp('p', F, { pen: 'e', r: 6 })];
  findA(b, { q, x: far, y: yf, end: S([line(1), ...bandX, ...bandY, ...pts], `${altSq(q)} のグラフ`) });
  writeEq(b, q, S([line(), ...R.at(4)], `${altSq(q)} で、変域が合っている図`));
  const other = zero ? `$x$ の変域に $0$ があるので、もう一方のはしは $y=0$。` : `もう一方のはしは $x=${N(near)}$ で、$y=${subLine(q, near, 'k', 'k')}$。`;
  return b.done({ answer: `$a=${N(q.a)}$`, check: `${other}$y$ の変域 $${dom(N(y[0]), N(y[1]), I, 'y')}$ と合っている。`, doneGoal: '変域から $a$ が決まった！' });
}
export const rrngMod: Mod<RrP> = {
  kind: {
    k: 'rrng',
    name: '変域からa',
    group: '変域',
    sub: '2つの変域から式を求める',
    form: '$y=ax^2$ で、\n$x$ の変域 {0} ≦ $x$ ≦ {1}\n$y$ の変域 {2} ≦ $y$ ≦ {3}',
    f: [{ name: 'x の変域の左の数', ...NUM }, { name: 'x の変域の右の数', ...NUM }, { name: 'y の変域の左の数', ...NUM }, { name: 'y の変域の右の数', ...NUM }],
    ex: [vals('rrng', [-2, 4, 0, 8]), vals('rrng', [-3, 1, -18, 0]), vals('rrng', [1, 3, 2, 18]), vals('rrng', [-4, 4, 0, 4])],
  },
  read: (v) => {
    const x = readEnds(v, 0, 'x', 100),
      y = readEnds(v, 2, 'y', 10000);
    if (y[0].n < 0 && y[1].n > 0) throw new UserError('y＝ax² の y は、いつも 0 以上か、いつも 0 以下です。y の変域に、正の数と負の数の両方は入りません');
    const up = y[1].n > 0,
      far = Math.abs(qnum(x[0])) > Math.abs(qnum(x[1])) ? x[0] : x[1];
    const a = qdiv(up ? y[1] : y[0], qmul(far, far));
    if (a.d > 400 || Math.abs(qnum(a)) > 200) throw new UserError('a が、大きすぎるか、こまかい分数になります。もう少し、きりのよい数にしてください');
    const q = sq(a),
      Y = yRange(q, x, [true, true]);
    if (!qeq(Y.lo, y[0]) || !qeq(Y.hi, y[1])) {
      const has0 = x[0].n <= 0 && x[1].n >= 0;
      throw new UserError(has0 ? 'x の変域に 0 があるので、y の変域のどちらかのはしは 0 になります。y の変域を見なおしてください' : 'この2つの変域に合う y＝ax² はありません。y の変域を見なおしてください');
    }
    q.dec = decOf(v, a, ...x, ...y);
    return { k: 'rrng', x, y, q };
  },
  text: (p) => `変域が ${altDom(nMx(p.x[0], p.q.dec), nMx(p.x[1], p.q.dec), [true, true], 'x')}、${altDom(nMx(p.y[0], p.q.dec), nMx(p.y[1], p.q.dec), [true, true], 'y')} の a`,
  ask: (p) => {
    const N = num(p.q.dec);
    return { text: `関数 $y=ax^2$ について、$x$ の変域が $${dom(N(p.x[0]), N(p.x[1]), [true, true], 'x')}$ のとき、$y$ の変域は $${dom(N(p.y[0]), N(p.y[1]), [true, true], 'y')}$ である。$a$ の値を求めよう。` };
  },
  start: () => '変域から、$a$ の値を求める',
  solve: solveRr,
};

/* ---- 分からない端（rend） ---- */

interface EndP {
  k: 'rend';
  q: Sq;
  /** 分かっている端・分からない端は右か */
  e: Rat;
  right: boolean;
  y: [Rat, Rat];
  /** 答え（正の数で k² を持つ）と、使う y */
  c: Rat;
  sign: 1 | -1;
}
function solveEnd(p: EndP): ReturnType<Mod<EndP>['solve']> {
  const { q, e, right, y, c, sign } = p,
    N = num(q.dec),
    b = steps();
  const k2 = qdiv(c, q.a),
    r = rootMx(k2, q.dec),
    ans = sign > 0 ? r : `-${r}`,
    K = sign * Math.sqrt(qnum(k2)),
    ye = yAt(q, e),
    has0 = !y[0].n || !y[1].n;
  const f = fOf(q),
    E = qnum(e);
  const I: Inc = [true, true];
  const g = fitPlane([[E, f(E)], [K, f(K)], [-K, f(K)], [0, 0]], { h: 250, least: 9, leastY: 7 });
  const xt: [string, string] = right ? [N(e), ans] : [ans, N(e)],
    xs: [number, number] = right ? [E, K] : [K, E];
  const R = new RangeFig(g, { f, x: xs, xt, yt: right ? [N(ye), N(c)] : [N(c), N(ye)], ...(xs[0] < 0 && xs[1] > 0 ? { turn: { x: 0, t: '0' } } : {}) });
  const line = (o: number = 0.35): El => g.parab('f', qnum(q.a), { pen: 'a', o });
  const bandY = bandOf(R.at(4), right ? [f(E), f(K), 0] : [f(K), f(E), 0], y.map(qnum));
  const xdK = right ? dom(N(e), 'k', I, 'x') : dom('k', N(e), I, 'x');
  const yd = dom(N(y[0]), N(y[1]), I, 'y', 'c');
  const S = (els: readonly El[], a: string): Scene => g.scene(els, a);
  const eP: P2 = [E, f(E)],
    known = [dotp('ep', eP, { pen: 'b', r: 6 }), seg('eh', eP, [0, eP[1]], { pen: 'c', dash: true, w: 1.6 }), ...R.at(4).filter((z) => z.id === `rg-yt${right ? 0 : 1}` && !bandY.some((w) => w.id === z.id))];
  b.start([eq('y', sqPen(q)), ctr(right ? dom(`#b{${N(e)}}`, '#e{k}', I, 'x') : dom('#e{k}', `#b{${N(e)}}`, I, 'x')), ctr(yd)], { label: '式と、2つの変域', goal: '分からないはしの $k$ を求める', desc: '$y$ の変域から、もとの $x$ のはしを考える', fig: S([line(0.9), ...bandY], `${altSq(q)} のグラフと、y 軸の帯`) });
  b.add(eq('y', e.n ? subLine(q, e) : '#c{0}'), {
    label: '分かっているはしの y',
    goal: `$x=${N(e)}$ のときの $y$ を求める`,
    desc: `$x=#b{${N(e)}}$ のとき $y=#c{${N(ye)}}$。これは${qeq(ye, c) ? '' : `、$y$ の変域のはしの $${N(c)}$ では**ない**`}`.replace('。これは$', '。'),
    fig: S([line(), ...bandY, ...known], `x が ${alt(N(e))} の点の高さは ${alt(N(ye))}`),
    fresh: true,
    ...(e.n ? { quiz: chooseVal(`$x=${N(e)}$ のとき、$y$ の値は？`, `$${N(ye)}$`, yNg(q, e)) } : {}),
  });
  b.add(ctr(`x=#e{k}" のとき  "y=#c{${N(c)}}`), {
    label: 'k に合う y を決める',
    goal: '$y$ の変域のはしが、それぞれどこから来たかを考える',
    desc: `${has0 ? `$0$ は原点から。` : ''}残った $#c{${N(c)}}$ が、$x=k$ のときの $y$`,
    fig: S([line(), ...bandY, ...known, seg('ch', [g.x0, f(K)], [g.x1, f(K)], { pen: 'c', dash: true, w: 1.6 })], `高さ ${alt(N(c))} の所に、横の点線`),
    fresh: true,
    why: why('なぜ、もう一方のはしだと分かるの？', '$y$ の変域のはしになるのは、**$x$ の両はし**か**原点**だけ。順に当てはめると、残りが決まる。', [{ lines: [ctr(`x=${N(e)}" → "y=${N(ye)}`), ...(has0 ? [ctr('x=0" → "y=0')] : []), ctr(`x=k" → "y=#c{${N(c)}}`)], note: `$y$ の変域のはしは、$${N(y[0])}$ と $${N(y[1])}$` }], '$y$ の変域に $0$ があるなら、$x$ の変域にも $0$ が入っているよ。'),
    quiz: choose('$x=k$ のとき、$y$ はいくつ？', `$${N(c)}$`, [has0 && ['$0$', `$k=0$ だと、$y$ の変域に $${N(c)}$ が入らないよ`], !qeq(ye, c) && [`$${N(ye)}$`, `それは $x=${N(e)}$ のときの $y$ だよ`], [`$${N(qneg(c))}$`, '$y$ の変域に入っている数かな']]),
  });
  b.group({ label: 'k の候補を求める', goal: `$y=${N(c)}$ になる $k$ を、式から求める`, desc: `2乗して $${N(k2)}$ になる数は $±${r}$`, quiz: [] });
  putY(b, q, c, { v: 'k', end: S([line(), ...bandY, ...known, seg('ch', [g.x0, f(K)], [g.x1, f(K)], { pen: 'c', dash: true, w: 1.6 }), dotp('k1', [K, f(K)], { pen: 'e', r: 6 }), dotp('k2', [-K, f(K)], { pen: 'e', r: 6 })], `高さ ${alt(N(c))} の点は、左右に2つある`) });
  const neg = sign > 0 ? `-${r}` : r;
  const order = right ? (sign > 0 ? `$k$ は $${N(e)}$ より大きい` : `$k$ は $${N(e)}$ より大きく、$0$ をこえない`) : sign < 0 ? `$k$ は $${N(e)}$ より小さい` : `$k$ は $${N(e)}$ より小さく、$0$ をこえない`;
  const badOut = right ? sign * -1 * Math.abs(K) < E : -K > E;
  b.add(ctr(`k=${ans}`), {
    label: 'あてはまる k をえらぶ',
    goal: `$${xdK}$ と $y$ の変域に合うほうを、えらぶ`,
    desc: badOut ? `$${xdK}$ だから、${order.split('、')[0]}。$k=${neg}$ は合わない` : `$k=${neg}$ だと $x$ の変域に $0$ が入り、$y$ の変域に $0$ が入ってしまう`,
    fig: S([line(), ...R.at(4)], `x の変域は ${alt(xt[0])} から ${alt(xt[1])} まで`),
    fresh: true,
    why: why('どうして、片方だけが合うの？', badOut ? '変域は、**左に小さい数、右に大きい数**を書く。その順に合うのは、1つだけ。' : '$y$ の変域に $0$ が**ない**ので、$x$ の変域にも $0$ は入らない。だから、同じ符号のほうをえらぶ。', [{ lines: [ctr(right ? dom(N(e), ans, I, 'x') : dom(ans, N(e), I, 'x'))], note: `こちらなら、$y$ の変域が $${dom(N(y[0]), N(y[1]), I, 'y')}$ になる` }, { fig: S([line(), ...R.at(4)], '答えの変域を、グラフで確かめた図') }]),
    quiz: choose('$k$ の値は、どちら？', `$k=${ans}$`, [[`$k=${neg}$`, badOut ? '$x$ の変域の、左と右の大小を見よう' : 'その変域だと、$y$ が $0$ になる所が入ってしまうよ'], ['どちらでもよい', `$${xdK}$ に入れて、確かめてみよう`]]),
  });
  return b.done({ answer: `$k=${ans}$`, check: `$x$ の変域が $${dom(xt[0], xt[1], I, 'x')}$ なら、${has0 ? '原点を通るので $y=0$ が入り、' : ''}$y$ の変域は $${dom(N(y[0]), N(y[1]), I, 'y')}$。問題と合っている。`, doneGoal: '分からないはしが決まった！' });
}
export const rendMod: Mod<EndP> = {
  kind: {
    k: 'rend',
    name: '変域の分からない端',
    group: '変域',
    sub: 'yの変域からkを求める',
    form: '$y=$ {0}\n$x$ の変域は {a} {1}\n$y$ の変域は {2} ≦ $y$ ≦ {3}',
    f: [{ name: '式', keys: ['x', 'sq', 'frac'], ops: '-.', size: 'l' }, { name: '分かっているはし', ...NUM }, { name: 'y の変域の左の数', ...NUM }, { name: 'y の変域の右の数', ...NUM }],
    o: [{ name: '分からないはし', items: [{ v: 'r', t: 'x≦k で、左のはしが' }, { v: 'l', t: 'k≦x で、右のはしが' }] }],
    ex: [vals('rend', ['x^2', -2, 0, 9], ['r']), vals('rend', ['-[1/2]x^2', 2, -8, 0], ['l']), vals('rend', ['2x^2', 1, 2, 18], ['r'])],
    note: '分からないはしを $k$ とする',
  },
  read: (v) => {
    const q = rSq(v.f[0]),
      e = rNum(v.f[1], '分かっているはし', { max: 100 }),
      y = readEnds(v, 2, 'y', 10000),
      right = rOpt(v, 0, ['r', 'l']) === 'r';
    if (y[0].n < 0 && y[1].n > 0) throw new UserError('y＝ax² の y は、いつも 0 以上か、いつも 0 以下です。y の変域に、正の数と負の数の両方は入りません');
    if (q.a.n > 0 ? y[1].n <= 0 : y[0].n >= 0) throw new UserError(`a が${q.a.n > 0 ? '正' : '負'}の数なので、y は 0 ${q.a.n > 0 ? '以上' : '以下'}です。y の変域を見なおしてください`);
    okNum(yAt(q, e));
    const E = qnum(e);
    const hit: { c: Rat; sign: 1 | -1 }[] = [];
    for (const c of y) {
      if (!c.n) continue;
      const K = Math.sqrt(qnum(qdiv(c, q.a)));
      for (const sign of [1, -1] as const) {
        const k = sign * K;
        if (right ? k <= E + 1e-9 : k >= E - 1e-9) continue;
        const all = [fOf(q)(E), fOf(q)(k), ...((E <= 0 && k >= 0) || (E >= 0 && k <= 0) ? [0] : [])];
        if (Math.abs(Math.min(...all) - qnum(y[0])) < 1e-9 && Math.abs(Math.max(...all) - qnum(y[1])) < 1e-9) hit.push({ c, sign });
      }
    }
    const ye = yAt(q, e);
    if (y.some((c) => c.n && qeq(c, ye)) && y.some((c) => !c.n)) throw new UserError(`x＝${alt(nMx(e, true))} のときの y が、もう y の変域のはしになっています。このときは k が1つに決まりません。分かっているはしか、y の変域を見なおしてください`);
    if (!hit.length) throw new UserError('この y の変域になる k はありません。分かっているはしと、y の変域を見なおしてください');
    q.dec = decOf(v, q.a, e, ...y, ye);
    return { k: 'rend', q, e, right, y, ...hit[0] };
  },
  text: (p) => `${altSq(p.q)}、${p.right ? `${alt(nMx(p.e, p.q.dec))}≦x≦k` : `k≦x≦${alt(nMx(p.e, p.q.dec))}`} の k`,
  ask: (p) => {
    const N = num(p.q.dec);
    return { text: `次の関数で、$x$ の変域が $${p.right ? dom(N(p.e), 'k', [true, true], 'x') : dom('k', N(p.e), [true, true], 'x')}$ のとき、$y$ の変域は $${dom(N(p.y[0]), N(p.y[1]), [true, true], 'y')}$ である。$k$ の値を求めよう。`, lines: [eq('y', sqMx(p.q))] };
  },
  start: () => '$x$ の変域の、分からないはしを求める',
  solve: solveEnd,
};
