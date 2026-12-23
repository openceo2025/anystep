/* 反比例を使う問題の、解き方の本体（どの場面でも同じ流れ）。
 *   2つの量を見つける → いつも同じになる「積」を見つける → 比例定数 → 式 → 知りたい数を代入 → 答えの形
 * グラフの上では、原点と点でできる長方形の面積が、いつも同じ（＝比例定数）。 */
import { Q, qdiv, qmul, type Rat } from '../../core/rational.ts';
import { choose, steps, why, type Builder } from '../../kit/build.ts';
import { ctr, eq, say } from '../../kit/line.ts';
import type { KitSolution, Quiz, WhyBlock } from '../../kit/theme.ts';
import { chooseVal } from '../../kit/value.ts';
import { about, Duo, N, T, num, times, type Pic } from './base.ts';
import { V, type Qty } from './prop.ts';

export interface Inv {
  k: string;
  X: Qty;
  Y: Qty;
  x0: Rat;
  y0: Rat;
  ask: 'y' | 'x';
  v: Rat;
  story: string;
  q: string;
  title: string;
  goal: string;
  pic: Pic;
  /** 積（比例定数）が表すもの */
  total: string;
  /** なぜ、積が同じになるか */
  why: { title: string; rule: string; blocks?: WhyBlock[]; note?: string; warn?: string };
  form: 'twice' | 'same';
  /** 積を聞く問いの、正解と、まちがいの一言に使う名前 */
  prod: string;
  pre?: (b: Builder, D: Duo) => void;
  /** 答えの形を整える（何人・何分何秒） */
  fin?: (b: Builder, r: Rat) => string;
  /** 答えを整数になおしたときの、たしかめ */
  chk?: (r: Rat) => string | null;
  /** 答えの前につける言葉（時速・毎分など） */
  head?: string;
  /** 絵の中のものが、はじめの組ではまだ無い（歯車 B・右のおもり） */
  lone?: boolean;
  /** 場面の動き（s = 0〜1 → 絵の turn）。idle は片方だけのとき、act は両方そろったとき（歯車が回る・てんびんがつりあう） */
  idle?: (s: number) => number;
  act?: (s: number) => number;
}

export function solveInv(p: Inv): KitSolution {
  const { X, Y, x0, y0, v } = p,
    a = qmul(x0, y0),
    b = steps(),
    findY = p.ask === 'y',
    r = qdiv(a, v),
    x1 = findY ? v : r,
    y1 = findY ? r : v;
  const X0 = num(x0),
    X1 = num(x1),
    Y0 = num(y0),
    Y1 = num(y1);
  const D = new Duo({ kind: 'inv', a: num(a), mx: Math.max(X0, X1), my: Math.max(Y0, Y1), pic: p.pic });
  const eqs = `y=[${N(a)}/x]`,
    ref = { x: X0, gx: N(x0), gy: N(y0) },
    idle = p.idle ?? ((): number => 0),
    act = p.act ?? ((): number => 0);
  const l0 = p.lone ? { xt: '', yt: '' } : { xt: V(x0, X), yt: V(y0, Y) };

  b.start([say(`$#b{x}$ … #b{${X.n}（${X.t}）}`), say(`$#c{y}$ … #c{${Y.n}（${Y.t}）}`)], {
    label: '2つの量を見つける',
    goal: p.goal,
    desc: p.pre ? '何が $x$ で、何が $y$ かを決める' : `分かっている1組は、$x=${N(x0)}$ のとき $y=${N(y0)}$`,
    fig: D.scene({ x: X0, ...l0, ...(p.pre ? { yt: '' } : {}), curve: 'no', gx: N(x0), gy: p.pre ? '' : N(y0), first: true, noDot: !!p.pre, turn: idle(0) }, `${X.n}${T(V(x0, X))}の絵と、まだ点だけのグラフ`),
  });
  p.pre?.(b, D);

  /* 積が同じ */
  const W = new Duo({ kind: 'inv', a: num(a), mx: 2 * X0, my: Y0, pic: p.pic });
  const [ps, qs] = p.prod.split('×');
  b.add([ctr(`"${ps}"×"${qs}"="いつも同じ"`), say(`$#c{y}$ は $#b{x}$ に**反比例する**`)], {
    label: 'いつも同じ量を見つける',
    goal: `${X.n}と${Y.n}の関係を見つける`,
    desc: `${X.n}が2倍、3倍になると、${Y.n}は $[1/2]$ 倍、$[1/3]$ 倍になる。かけた答えは変わらない`,
    fresh: true,
    fig: D.scene({ x: X0, ...l0, curve: 'no', gx: N(x0), gy: N(y0), first: true, rect: true, turn: idle(1) }, '原点と点でできる長方形'),
    ...(p.idle ? { tween: (t: number) => D.scene({ x: X0, ...l0, curve: 'no', gx: N(x0), gy: N(y0), first: true, rect: true, turn: idle(t) }, '場面が動く'), ms: 2600 } : {}),
    why: why(p.why.title, p.why.rule, p.why.blocks ?? [{ play: [1, 2].map((k) => W.scene({ x: k * X0, xt: V(qmul(x0, Q(k)), X), yt: V(qdiv(y0, Q(k)), Y), curve: 'all', rect: true, gx: N(qmul(x0, Q(k))), gy: N(qdiv(y0, Q(k))) }, `${X.n}を${k}倍にしたとき`)), note: p.why.note ?? '', ms: 1500 }], p.why.warn),
    quiz:
      p.form === 'same'
        ? choose('いつも同じになるのは、どれ？', `${ps} × ${qs}`, [
            [`${qs} ÷ ${ps}`, `わった答えが同じになるのは、比例のとき。${ps}がふえると、${qs}はふえるかな`],
            [`${ps} ＋ ${qs}`, `${ps}を2倍にしたとき、${qs}は2だけへるかな。何倍になるかで考えよう`],
            [`${ps} − ${qs}`, 'ひき算では、全体の量は出せないよ'],
          ])
        : choose(`${X.n}が2倍になると、${Y.n}は？`, '半分になる', [
            ['2倍になる', `${X.n}がふえたのに、${Y.n}もふえるかな。場面を思いうかべてみよう`],
            ['変わらない', `${X.n}が変われば、${Y.n}も変わるよ`],
            ['2だけへる', '「何倍になるか」で考えてみよう'],
          ]),
  });

  b.group({
    label: '比例定数を求める',
    goal: '$y=[a/x]$ の $a$ を、分かっている1組から求める',
    desc: `$a=${N(x0)}×${N(y0)}=${N(a)}$。${p.total}を表す`,
    quiz: chooseVal('比例定数 $a$ を求める計算は？', `$${N(x0)}×${N(y0)}$`, [
      [`$${N(y0)}÷${N(x0)}$`, 'それは比例のときの計算。反比例では、いつも同じなのは積だよ'],
      [`$${N(x0)}÷${N(y0)}$`, 'わるのではなく、いつも同じになる計算を思い出そう'],
      [`$${N(x0)}+${N(y0)}$`, 'たした答えは、いつも同じにはならないよ'],
    ]),
  });
  b.step(eq('#d{a}', '#b{x}#c{y}'), { label: '反比例の式', desc: '$y=[a/x]$ の両辺に $x$ をかけると、$a=xy$', fresh: true });
  b.step(eq('#d{a}', `#b{${N(x0)}}×#c{${N(y0)}}`), { label: '1組の数を入れる', desc: `$x$ に $${N(x0)}$、$y$ に $${N(y0)}$ を入れる` });
  b.step(eq('#d{a}', `#d{${N(a)}}`), {
    label: '計算する',
    desc: `$${N(a)}$ は、${p.total}`,
    fig: D.scene({ x: X0, ...l0, curve: 'no', gx: N(x0), gy: N(y0), first: true, rect: N(a), turn: idle(1) }, `長方形の面積が、比例定数 ${T(N(a))}`),
    why: why('比例定数は、何を表しているの？', `$x$ と $y$ をかけた数。ここでは、**${p.total}**。`, [
      { fig: W.scene({ x: X0, curve: 'all', rect: N(a), gx: N(x0), gy: N(y0), first: true, turn: idle(1) }, `よこ ${T(N(x0))}、たて ${T(N(y0))} の長方形`), note: `グラフの長方形は、よこ $${N(x0)}$、たて $${N(y0)}$。面積が $${N(a)}$ になる` },
    ]),
  });

  b.add(eq('#c{y}', `[#d{${N(a)}}/#b{x}]`), {
    label: '式にする',
    goal: '$y$ を $x$ の式で表す',
    desc: `$a$ の所に $${N(a)}$ を入れる。どの点でも、長方形の面積は $${N(a)}$ のまま`,
    fresh: true,
    fig: D.scene({ x: X0, ...l0, curve: 'all', gx: N(x0), gy: N(y0), first: true, rect: N(a), eq: eqs, turn: idle(1) }, `${T(eqs)} のグラフ。なめらかな曲線`),
    quiz: chooseVal('$y$ を $x$ の式で表すと？', `$${eqs}$`, [
      [`$y=${N(a)}x$`, 'それは比例の式。$x$ がふえると、$y$ もふえてしまうよ'],
      [`$y=[x/${N(a)}]$`, '$xy$ がいつも同じになる式は、分母と分子のどちらに $x$ が来るかな'],
      [`$y=${N(a)}-x$`, 'ひき算ではなく、わり算の関係だよ'],
    ]),
    why: why('なぜ、分数の形になるの？', `$xy=${N(a)}$ の両辺を $x$ でわると、$${eqs}$ になるから。`, [
      { lines: [ctr(`#b{x}×#c{y}=#d{${N(a)}}`), ctr(`#c{y}=#d{${N(a)}}÷#b{x}`), ctr(`#c{y}=[#d{${N(a)}}/#b{x}]`)], note: `$${N(a)}$ は${p.total}。これを $x$ でわると、$y$ が出る` },
    ]),
  });

  const vs = N(v),
    k = qdiv(findY ? y0 : x0, findY ? x0 : y0),
    bad = qmul(k, v);
  b.group({
    label: '式に代入する',
    goal: findY ? `$x=${vs}$ のときの $y$ を求める` : `$y=${vs}$ のときの $x$ を求める`,
    desc: findY ? `$y=${N(a)}÷${vs}=${N(r)}$` : `$xy=${N(a)}$ だから、$x=${N(a)}÷${vs}=${N(r)}$`,
    quiz: chooseVal(findY ? `$x=${vs}$ のとき、$y$ の値は？` : `$y=${vs}$ のとき、$x$ の値は？`, `$${N(r)}$`, [
      num(bad) !== num(findY ? y0 : x0) && [`$${N(bad)}$`, '比例だと思って計算していないかな。いつも同じなのは、かけた答えだよ'],
      [`$${N(qmul(a, v))}$`, 'かけるのではなく、わるよ'],
      [`$${N(qdiv(v, a))}$`, 'わる数と、わられる数が逆だよ'],
      num(y0) + num(x0) - num(v) > 0 && [`$${N(Q(Math.round((num(y0) + num(x0) - num(v)) * 1000), 1000))}$`, 'ふえた分だけへる、とはならないよ'],
    ]),
  });
  const base = { curve: 'all' as const, eq: eqs, ref };
  const ask = findY ? { gx: vs, gy: '', xt: V(v, X), yt: '"？"' } : { gx: '', gy: vs, xt: '"？"', yt: V(v, Y) };
  const go = {
    fig: D.scene({ ...base, ...ask, x: X1, rect: true, turn: act(0) }, `${findY ? X.n + T(V(v, X)) : Y.n + T(V(v, Y))}のときの点`),
    tween: (t: number) => D.scene({ ...base, ...(t === 1 ? ask : {}), x: X0 + (X1 - X0) * t, rect: true, turn: act(0) }, '点が曲線の上を動く'),
    ms: 2000,
  };
  const full = { ...base, x: X1, gx: N(x1), gy: N(y1), xt: V(x1, X), yt: V(y1, Y), rect: N(a), hot: true };
  const end = { fig: D.scene({ ...full, turn: act(1) }, `${X.n}${T(V(x1, X))}、${Y.n}${T(V(y1, Y))}`), ...(p.act ? { tween: (t: number) => D.scene({ ...full, turn: act(t) }, '場面が動く'), ms: 3000 } : {}) };
  if (findY) {
    b.step(eq('#c{y}', `[#d{${N(a)}}/#b{${vs}}]`), { label: 'xに代入する', desc: `$x$ の所に $${vs}$ を入れる。長方形の面積は $${N(a)}$ のまま、形だけが変わる`, ...go, fresh: true });
    b.step(eq('#c{y}', `#c{${N(r)}}`), { label: '計算する', desc: `$${N(a)}÷${vs}=${N(r)}$。${Y.n}は $${V(r, Y)}$`, ...end });
  } else {
    b.step(eq('#b{x}#c{y}', `#d{${N(a)}}`), { label: '積の形で書く', desc: `$x$ を求めるときは、$xy=${N(a)}$ の形が使いやすい`, ...go, fresh: true });
    b.step(eq(`#b{x}×#c{${vs}}`, `#d{${N(a)}}`), { label: 'yに代入する', desc: `${Y.n}が $${V(v, Y)}$ だから、$y$ の所に $${vs}$ を入れる` });
    b.step(eq('#b{x}', `#d{${N(a)}}÷#c{${vs}}`), { label: '両辺をわる', desc: `両辺を $${vs}$ でわる` });
    b.step(eq('#b{x}', `#b{${N(r)}}`), { label: '計算する', desc: `${X.n}は $${V(r, X)}$`, ...end });
  }
  const R = findY ? Y : X;
  const ans = p.fin?.(b, r) ?? `${p.head ? `${p.head} ` : ''}$${V(r, R)}$${about(r, R.u)}`;
  const m = times(findY ? x1 : y1, findY ? x0 : y0);
  const check =
    p.chk?.(r) ??
    (m && m.d === 1 && m.n > 1
      ? `$${vs}$ は $${N(findY ? x0 : y0)}$ の $${m.n}$ 倍だから、もう一方は $[1/${m.n}]$ 倍。$${N(findY ? y0 : x0)}×[1/${m.n}]=${N(r)}$ で、同じ答え！`
      : `かけてみると、$${N(x1)}×${N(y1)}=${N(a)}$。はじめの $${N(x0)}×${N(y0)}$ と同じになる！`);
  return b.done({ answer: ans, check, doneGoal: '反比例を使って、求められた！' });
}
export type { Quiz };
