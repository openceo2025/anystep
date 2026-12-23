/* 比例を使う問題の、解き方の本体（どの場面でも同じ流れ）。
 *   2つの量を見つける → 比例とみなす → 分かっている1組から比例定数 → 式 → 知りたい数を代入 → 変域や、整数かどうかを見る
 * 場面ごとの文と絵は places1.ts。 */
import { Q, qdiv, qeq, qmul, type Rat } from '../../core/rational.ts';
import { chooseVal } from '../../kit/value.ts';
import { choose, steps, why, type Builder } from '../../kit/build.ts';
import { UserError } from '../../core/step.ts';
import { ctr, eq, say, type Line } from '../../kit/line.ts';
import type { KitSolution, Quiz, Why } from '../../kit/theme.ts';
import { nMx, qround } from '../../math/num.ts';
import { about, Duo, N, T, num, times, type Pic } from './base.ts';

/** 1つの量：名前と単位（u は記法、t はただの文字） */
export interface Qty {
  n: string;
  u: string;
  t: string;
  /** 整数でなければおかしい量（個数・代金など） */
  int?: boolean;
}
/** 数と単位（記法） */
export const V = (v: Rat | number, q: Qty): string => N(v) + q.u;

export interface Prop {
  k: string;
  X: Qty;
  Y: Qty;
  x0: Rat;
  y0: Rat;
  /** y：x から y を求める　x：y から x を求める　rule：式と変域 */
  ask: 'y' | 'x' | 'rule';
  /** 代入する数 */
  v: Rat;
  /** x の上限（これより先は、比例とみなせない） */
  lim?: { x: Rat; over: string };
  story: string;
  q: string;
  title: string;
  goal: string;
  pic: Pic;
  /** 比例定数の意味（「クリップ1個の重さ」） */
  per: string;
  /** なぜ比例とみなせるか */
  why: { title: string; rule: string; note: string; warn?: string };
  /** 関係を聞く問いの形 */
  form?: 'twice' | 'same';
  /** 式と変域（ask が rule）のときの、終わりの言葉 */
  end?: { why: string; alt: string; over: string; mix: string; before: string };
  /** はじめに要る計算（厚紙の正方形の面積など） */
  pre?: (b: Builder, D: Duo) => void;
}
export const aOf = (p: Prop): Rat => qdiv(p.y0, p.x0);

/** 式の中の「数×文字」。分数も小数も、そのまま前に書く */
export const ax = (a: Rat, x = 'x', pen = true): string => (a.n === 1 && a.d === 1 ? x : `${pen ? `#d{${N(a)}}` : N(a)}${x}`);

/** 比例定数の意味を、小さい数で見せる */
function whyA(p: Prop, a: Rat): Why {
  const s = num(a),
    D = new Duo({ kind: 'prop', a: s, mx: 4, my: 4 * s, pic: p.pic });
  return why('比例定数は、何を表しているの？', `$x=1$ のときの $y$ の値。つまり、**${p.per}**。`, [
    { play: [1, 2, 3].map((x) => D.scene({ x, xt: `${x}${p.X.u}`, yt: V(qmul(a, Q(x)), p.Y), curve: 'part', gx: `${x}`, gy: N(qmul(a, Q(x))) }, `${p.X.n}が${x}${p.X.t}のとき、${p.Y.n}は${T(V(qmul(a, Q(x)), p.Y))}`)), note: `${p.X.n}が $1$${p.X.t}ふえるたびに、${p.Y.n}は $${N(a)}$${p.Y.t}ずつふえる`, ms: 1100 },
  ]);
}

export function solveProp(p: Prop): KitSolution {
  const { X, Y, x0, y0, v } = p,
    a = aOf(p),
    b = steps(),
    findY = p.ask === 'y';
  const x1 = findY ? v : qdiv(v, a),
    y1 = findY ? qmul(a, v) : v;
  const over = !!p.lim && num(x1) > num(p.lim.x);
  const top = Math.max(num(x0), over && findY ? num(x0) : num(x1), p.lim ? num(p.lim.x) : 0);
  const D = new Duo({ kind: 'prop', a: num(a), mx: top, my: top * num(a), pic: p.pic });
  const X0 = num(x0),
    X1 = num(x1),
    xa = `$#b{x}$`,
    ya = `$#c{y}$`,
    ref = { x: X0, gx: N(x0), gy: N(y0) },
    eqs = `y=${ax(a, 'x', false)}`;

  b.start([say(`${xa} … #b{${X.n}（${X.t}）}`), say(`${ya} … #c{${Y.n}（${Y.t}）}`)], {
    label: '2つの量を見つける',
    goal: p.goal,
    desc: p.pre ? '何が $x$ で、何が $y$ かを決める' : `分かっている1組は、$x=${N(x0)}$ のとき $y=${N(y0)}$`,
    fig: D.scene({ x: X0, xt: V(x0, X), yt: p.pre ? '"？"' : V(y0, Y), curve: 'no', gx: N(x0), gy: p.pre ? '' : N(y0), noDot: !!p.pre, first: true }, `${X.n}${T(V(x0, X))}の絵と、まだ点だけのグラフ`),
  });
  p.pre?.(b, D);

  /* 比例とみなす */
  const W = new Duo({ kind: 'prop', a: num(a), mx: 2 * X0, my: 2 * num(y0), pic: p.pic });
  const same = p.form === 'same';
  b.add([say(`${X.n}が**2倍、3倍** → ${Y.n}も**2倍、3倍**`), say(`${ya} は ${xa} に**比例する**とみなす`)], {
    label: '比例とみなす',
    goal: `${X.n}と${Y.n}の関係を見つける`,
    desc: `$0$ から同じ割合でふえるので、グラフは**原点を通る直線**になる`,
    fresh: true,
    fig: D.scene({ x: X0, xt: V(x0, X), yt: V(y0, Y), curve: 'part', gx: N(x0), gy: N(y0), first: true, hot: true }, '原点から、分かっている点を通る直線'),
    tween: (t) => D.scene({ x: X0 * Math.max(0.04, t), xt: t === 1 ? V(x0, X) : '', yt: t === 1 ? V(y0, Y) : '', curve: 'part', gx: t === 1 ? N(x0) : '', gy: t === 1 ? N(y0) : '', first: true, hot: true }, '原点から直線がのびる'),
    ms: 1900,
    why: why(p.why.title, p.why.rule, [{ play: [1, 2].map((k) => W.scene({ x: k * X0, xt: V(qmul(x0, Q(k)), X), yt: V(qmul(y0, Q(k)), Y), curve: 'part', gx: N(qmul(x0, Q(k))), gy: N(qmul(y0, Q(k))), first: true }, `${k}つ分の${X.n}と${Y.n}`)), note: p.why.note, ms: 1300 }], p.why.warn),
    quiz: same
      ? choose('いつも同じになるのは、どれ？', `${Y.n} ÷ ${X.n}`, [
          [`${Y.n} × ${X.n}`, `${X.n}がふえると、${Y.n}もふえる。かけると、どんどん大きくなるよ`],
          [`${Y.n} − ${X.n}`, `${X.n}を2倍にしたとき、ひいた答えも同じままかな`],
          [`${Y.n} ＋ ${X.n}`, '両方ふえるから、たした答えもふえていくよ'],
        ])
      : choose(`${X.n}が2倍になると、${Y.n}は？`, '2倍になる', [
          ['半分になる', `${X.n}がふえたら、${Y.n}はへるかな。場面を思いうかべてみよう`],
          ['2だけふえる', `同じものが、もう1つ分ふえると考えてみよう`],
          ['変わらない', `${X.n}が変われば、${Y.n}も変わるよ`],
        ]),
  });

  /* 比例定数 */
  b.group({
    label: '比例定数を求める',
    goal: '$y=ax$ の $a$ を、分かっている1組から求める',
    desc: `$a=${N(y0)}÷${N(x0)}=${N(a)}$。${p.per}を表す`,
    quiz: chooseVal('比例定数 $a$ を求める計算は？', `$${N(y0)}÷${N(x0)}$`, [
      [`$${N(x0)}÷${N(y0)}$`, `$${N(y0)}=a×${N(x0)}$ から、$a=$ の形にしてみよう。わる数はどっち？`],
      /* どちらかが 1 だと、上のまちがいと同じ値になってしまう */
      num(y0) !== 1 && num(x0) !== 1 && [`$${N(y0)}×${N(x0)}$`, 'かけた答えが同じになるのは、反比例のときだよ'],
      /* 1.5×0.6 と 1.5−0.6 のように、上のまちがいと同じ値になることがある */
      num(y0) - num(x0) !== num(qmul(y0, x0)) && [`$${N(y0)}-${N(x0)}$`, 'ひき算では、1つ分は出せないよ'],
    ]),
  });
  b.step(eq('#c{y}', '#d{a}#b{x}'), { label: '比例の式', desc: '比例の式は $y=ax$。あとは $a$ が分かればよい', fresh: true });
  b.step(eq(`#c{${N(y0)}}`, `#d{a}×#b{${N(x0)}}`), { label: '1組の数を入れる', desc: `$x$ に $${N(x0)}$、$y$ に $${N(y0)}$ を入れる` });
  if (!(x0.n === 1 && x0.d === 1)) b.step(eq('#d{a}', `#c{${N(y0)}}÷#b{${N(x0)}}`), { label: '両辺を、同じ数でわる', desc: `両辺を $${N(x0)}$ でわる` });
  b.step(eq('#d{a}', `#d{${N(a)}}`), { label: '計算する', desc: `$${N(a)}$ は、${p.per}`, why: whyA(p, a) });

  /* 式 */
  const inv = `[${N(a)}/x]`;
  b.add(eq('#c{y}', ax(a, '#b{x}')), {
    label: '式にする',
    goal: '$y$ を $x$ の式で表す',
    desc: `$a$ の所に $${N(a)}$ を入れる。これで、どんな $x$ でも $y$ が計算できる`,
    fresh: true,
    fig: D.scene({ x: X0, xt: V(x0, X), yt: V(y0, Y), curve: 'all', gx: N(x0), gy: N(y0), first: true, eq: eqs }, `${T(eqs)} のグラフ。直線を先までのばした`),
    quiz: chooseVal('$y$ を $x$ の式で表すと？', `$${eqs}$`, [
      a.d === 1 && [`$y=${inv}$`, 'それは反比例の式だよ'],
      [`$x=${ax(a, 'y', false)}$`, '$x$ と $y$ が入れかわっていないかな'],
      [`$y=x+${N(a)}$`, 'たし算ではなく、かけ算の関係だよ'],
      [`$y=${N(qmul(a, Q(2)))}x$`, `$x=${N(x0)}$ を入れて、$${N(y0)}$ になるか、ためしてみよう`],
    ]),
    why: why('はかっていない所まで、なぜ分かるの？', '比例のグラフは、**原点を通る1本の直線**。1組が分かれば直線が決まるので、先までのばして読める。', [
      { play: [D.scene({ x: X0, xt: V(x0, X), yt: V(y0, Y), curve: 'part', first: true }, '分かっている所までの直線'), D.scene({ x: X0, xt: V(x0, X), yt: V(y0, Y), curve: 'all', first: true, eq: eqs }, '先までのばした直線')], note: `はかったのは $x=${N(x0)}$ の1回だけ。点線の所は、式で**予想**する`, ms: 1200 },
    ]),
  });

  /* 代入する前に、使える範囲を見る（x が分かっているとき） */
  if (p.lim && findY) {
    inLimit(b, p, D, eqs, x1, over);
    if (over) return b.done({ answer: `$x=${N(v)}$ は変域の外。**この式では予想できない**`, check: `$x$ の変域は $0≦x≦${N(p.lim.x)}$。${p.lim.over}`, doneGoal: '使える範囲を、たしかめられた！' });
  }

  /* 代入 */
  const vs = N(v);
  b.group({
    label: '式に代入する',
    goal: findY ? `$x=${vs}$ のときの $y$ を求める` : `$y=${vs}$ のときの $x$ を求める`,
    desc: findY ? `$y=${N(a)}×${vs}=${N(y1)}$` : `$${vs}=${ax(a, 'x', false)}$ を解いて、$x=${N(x1)}$`,
    quiz: findY
      ? chooseVal(`$x=${vs}$ のとき、$y$ を求める計算は？`, `$${N(a)}×${vs}$`, [
          [`$${vs}÷${N(a)}$`, '$y=ax$ の $x$ の所に入れるよ。$ax$ は、かけ算だったね'],
          [`$${N(a)}+${vs}$`, '$ax$ は、$a$ と $x$ のかけ算だよ'],
          [`$${N(y0)}+${vs}$`, 'たすのではなく、式の $x$ の所に入れよう'],
        ])
      : chooseVal(`$${V(v, Y)}$ のときを調べる。どの式になる？`, `$${vs}=${ax(a, 'x', false)}$`, [
          [`$y=${N(a)}×${vs}$`, `$${vs}$ は${Y.n}だから、$x$ ではなく、$y$ の所に入れるよ`],
          [`$${vs}=x+${N(a)}$`, '式は $y=ax$。たし算にはならないよ'],
          [`$x=${N(a)}×${vs}$`, '$x$ と $y$ が入れかわっているよ'],
        ]),
  });
  /* 上限をこえた x は、グラフの外になるので動かさない */
  const sw = over ? null : (o: { gx: string; gy: string; xt: string; yt: string }, hot = false) => D.scene({ x: X1, curve: 'all', eq: eqs, ref, first: qeq(x1, x0), hot, ...o }, `${findY ? X.n + T(V(x1, X)) : Y.n + T(V(y1, Y))}のときの点`);
  const ask = findY ? { gx: vs, gy: '', xt: V(v, X), yt: '"？"' } : { gx: '', gy: vs, xt: '"？"', yt: V(v, Y) };
  const full = { gx: N(x1), gy: N(y1), xt: V(x1, X), yt: V(y1, Y) };
  const go = sw && {
    fig: sw(ask),
    tween: (t: number) => (t === 1 ? sw(ask) : D.scene({ x: X0 + (X1 - X0) * t, curve: 'all', eq: eqs, ref, first: t === 0 }, '点が直線の上を動く')),
    ms: 1800,
  };
  if (findY) {
    b.step(eq('#c{y}', `#d{${N(a)}}×#b{${vs}}`), { label: 'xに代入する', desc: `$x$ の所に $${vs}$ を入れる`, ...go, fresh: true });
    b.step(eq('#c{y}', `#c{${N(y1)}}`), { label: '計算する', desc: `${Y.n}は $${V(y1, Y)}$`, ...(sw ? { fig: sw(full, true) } : {}) });
  } else {
    b.step(eq(`#c{${vs}}`, ax(a, '#b{x}')), { label: 'yに代入する', desc: `${Y.n}が $${V(v, Y)}$ だから、$y$ の所に $${vs}$ を入れる`, ...go, fresh: true });
    solveX(b, v, a);
    b.step(eq('#b{x}', `#b{${N(x1)}}`), { label: '計算する', desc: `${X.n}は $${V(x1, X)}$`, ...(sw ? { fig: sw(full, true) } : {}) });
  }

  /* 終わりに、変域・整数かどうか */
  if (p.lim && !findY) {
    inLimit(b, p, D, eqs, x1, over);
    if (over) return b.done({ answer: `計算では $x=${N(x1)}$。でも変域の外なので、**予想できない**`, check: `$x$ の変域は $0≦x≦${N(p.lim.x)}$。${p.lim.over}`, doneGoal: '使える範囲を、たしかめられた！' });
  }
  if (p.ask === 'rule' && p.end) {
    const end = p.end;
    const r = `0≦x≦${N(x1)}`;
    b.add(ctr(`0≦#b{x}≦#b{${N(x1)}}`), {
      label: '変域を考える',
      goal: 'この式が使える $x$ の範囲を決める',
      desc: `はじめが $x=0$、終わりが $x=${N(x1)}$。その間だけ、式が使える`,
      fresh: true,
      fig: D.scene({ x: X1, xt: V(x1, X), yt: V(y1, Y), curve: 'all', lim: { x: X1, t: N(x1), y: N(y1) }, eq: eqs }, `グラフは、原点から x＝${T(N(x1))} まで`),
      why: why('なぜ、xに範囲があるの？', `${end.why}。だから、$x$ は $${N(x1)}$ まで。`, [{ play: [0.02, 0.5, 1].map((t) => D.scene({ x: X1 * t, curve: 'part', gx: t === 1 ? N(x1) : '' }, `${end.alt} ${t}`)), note: '式だけを見ると、$x$ はどこまでも大きくできる。**場面にもどって**、終わりを考えよう', ms: 1200 }], '式だけを書いて、変域をわすれることが多い。'),
      quiz: choose('$x$ の変域は、どれ？', `$${r}$`, [
        ['$x≧0$', end.over],
        [`$0≦x≦${vs}$`, `$${vs}$ は、${end.mix}。$x$ は時間だよ`],
        [`$x≦${N(x1)}$`, `$x$ が負の数だと、${end.before}になってしまうよ`],
      ]),
    });
    return b.done({ answer: `$${eqs}$、変域は $${r}$`, check: `$x=0$ のとき $y=0$、$x=${N(x1)}$ のとき $y=${N(y1)}$。はじめと終わりに、ぴったり合う！`, doneGoal: '式と変域が書けた！' });
  }
  const res = findY ? y1 : x1,
    R = findY ? Y : X;
  let ans = V(res, R),
    /* 整数になおしたときの、たしかめ */
    chk = '';
  if (R.int && num(res) < 1) throw new UserError(`答えが 1${R.t} より少なくなります。知りたい所の数を、もう少し大きくしてください`);
  if (R.int && res.d !== 1 && R.u === '人分') {
    /* 「何人分作れるか」は、あまりが出ても1人分にはならない。四捨五入ではなく、切り捨てる */
    const r = Q(Math.floor(num(res)), 1);
    b.add(ctr(`${N(res)}'人分' → ${N(r)}'人分'`), {
      label: '答えの形にする',
      goal: '作れる人数として、ふさわしい数にする',
      desc: `$${N(r)}'人分'$ を作ると、少しあまる。$${N(Q(r.n + 1, 1))}'人分'$ には足りない`,
      why: why('四捨五入ではないの？', '「何人分**作れる**か」と聞かれているから。**足りない分は、作れない**ので、小数の部分は切り捨てる。', [{ text: `$${N(Q(r.n + 1, 1))}'人分'$ には、${Y.n}が $${V(qmul(a, Q(r.n + 1, 1)), Y)}$ いる。$${V(y1, Y)}$ では足りない。` }]),
    });
    ans = `${N(r)}${R.u}`;
    chk = `$${N(r)}'人分'$ には $${V(qmul(a, r), Y)}$、$${N(Q(r.n + 1, 1))}'人分'$ には $${V(qmul(a, Q(r.n + 1, 1)), Y)}$ いる。$${V(y1, Y)}$ で作れるのは $${N(r)}'人分'$ まで！`;
  } else if (R.int && res.d !== 1) {
    const r = qround(res, 0);
    b.add(ctr(`${N(res)}≒${nMx(r)}`), {
      label: '答えの形にする',
      goal: `${R.n}として、ふさわしい数にする`,
      desc: `${R.n}は整数なので、四捨五入して、約 $${nMx(r)}${R.u}$ と予想する`,
      why: why('答えが整数にならないときは、どうするの？', '1つ1つの大きさには、少しずつちがいがある。比例を使って求めたのは**およその数**なので、四捨五入してよい。', [{ text: `$${N(res)}$${R.t}という${R.n}は無い。いちばん近い整数は $${nMx(r)}$。` }]),
    });
    ans = `約${nMx(r)}${R.u}`;
    if (!findY) chk = `$${V(r, X)}$ だと、${Y.n}は $${N(a)}×${N(r)}=${V(qmul(a, r), Y)}$。$${V(y1, Y)}$ に、いちばん近い！`;
  }
  const k = findY ? times(x1, x0) : times(y1, y0);
  /* 知りたい所が、はじめの1組と同じ数のとき、「1倍」とは言わない */
  const check = chk
    ? chk
    : qeq(x1, x0)
    ? `はじめに分かっていた1組と、同じ所。$x=${N(x0)}$ のとき $y=${N(y0)}$ で、合っている！`
    : findY
    ? k
      ? `$${N(x1)}$ は $${N(x0)}$ の $${N(k)}$ 倍。${Y.n}も $${N(k)}$ 倍で、$${N(y0)}×${N(k)}=${N(y1)}$。同じ答え！`
      : `$y÷x$ を計算すると、$${N(y1)}÷${N(x1)}=${N(a)}$。比例定数と同じになる！`
    : k
      ? `$${N(y1)}$ は $${N(y0)}$ の $${N(k)}$ 倍。${X.n}も $${N(k)}$ 倍で、$${N(x0)}×${N(k)}=${N(x1)}$。同じ答え！`
      : `$x=${N(x1)}$ を式に入れると、$${N(a)}×${N(x1)}=${N(y1)}$。もとの数と合う！`;
  return b.done({ answer: `$${ans}$${R.int ? '' : about(res, R.u)}`, check, doneGoal: '比例を使って、予想できた！' });
}

/** v＝ax を x について解く手（a が分数なら、逆数をかける） */
export function solveX(b: Builder, v: Rat, a: Rat): void {
  if (a.n === 1 && a.d === 1) return;
  const L = '#b{x}',
    frac = N(a).includes('/');
  b.step(eq(L, `#c{${N(v)}}÷#d{${N(a)}}`), { label: 'xの係数でわる', desc: `両辺を $${N(a)}$ でわる` });
  if (frac) b.step(eq(L, `#c{${N(v)}}×#d{${a.n === 1 ? a.d : `[${a.d}/${a.n}]`}}`), { label: '逆数をかける', desc: `分数でわるときは、逆数をかける` });
}

/** その x が、比例とみなせる範囲に入っているかを見る */
function inLimit(b: Builder, p: Prop, D: Duo, eqs: string, x1: Rat, over: boolean): void {
  const L = p.lim!.x;
  const line: Line = over ? ctr(`#b{${N(x1)}}>${N(L)}`) : ctr(`0≦#b{${N(x1)}}≦${N(L)}`);
  b.add(line, {
    label: '使える範囲か見る',
    goal: 'この式が使える $x$ の範囲（変域）を、たしかめる',
    desc: over ? `$${V(x1, p.X)}$ は、$${V(L, p.X)}$ をこえている。比例の式は、もう使えない` : `$${V(x1, p.X)}$ は、$${V(L, p.X)}$ をこえていない。比例とみなしてよい`,
    fresh: true,
    fig: D.scene({ x: num(p.x0), xt: V(p.x0, p.X), yt: V(p.y0, p.Y), curve: 'all', first: true, eq: eqs, lim: { x: num(L), t: N(L) } }, `グラフは x＝${T(N(L))} まで`),
    why: why('比例の式は、いつでも使えるの？', `${p.lim!.over}だから、$x$ の変域は $0≦x≦${N(L)}$。`, [
      { fig: D.scene({ x: num(p.x0), curve: 'all', first: true, lim: { x: num(L), t: N(L) } }, `x＝${T(N(L))} で終わるグラフ`), note: `グラフは、$x=${N(L)}$ で終わり。その先は、線をのばせない` },
    ], '計算はできても、**場面に合うか**を見ないと、ありえない答えになる。'),
    quiz: [rangeQuiz(p, x1, over)],
  });
}
const rangeQuiz = (p: Prop, x1: Rat, over: boolean): Quiz => {
  const L = p.lim!.x,
    yes = `使える（$${N(x1)}≦${N(L)}$）`,
    no = `使えない（$${N(x1)}>${N(L)}$）`;
  return {
    q: `$x=${N(x1)}$ のとき、この比例の式は使える？`,
    ok: over ? no : yes,
    ng: over
      ? [
          { a: '使える（比例の式は、いつでも使える）', why: `問題文に、$${V(L, p.X)}$ までと書いてあるよ` },
          { a: '使える（計算すれば、答えが出る）', why: `計算はできても、場面に合うかな。$${V(L, p.X)}$ をこえると、どうなる？` },
        ]
      : [
          { a: `使えない（$${V(L, p.X)}$ ちょうどではない）`, why: `$${V(L, p.X)}$ までなら、どの数でもよいよ` },
          { a: `使えない（$${V(p.x0, p.X)}$ しか、はかっていない）`, why: '比例なら、はかっていない所も式で予想できるよ' },
        ],
  };
};
export { choose, type Quiz };
