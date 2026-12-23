/* 式：2乗に比例する関数の式を求めて、使う。
 *   eq   … 1組の値・グラフの通る点・グラフの目もり から、式を求める
 *   pair … 1組の値から式を求めて、べつの x や y の値を求める
 *   val  … 式に数を入れて、y の値・x の値を求める
 *   tab  … 表の空らんをうめる
 *   isq  … 表を見て、2乗に比例するかどうかを調べる */
import { Q, Q0, qadd, qdiv, qeq, qmul, qneg, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { paper, table, type Cell } from '../../figure/chart.ts';
import { FuncFig, HOP, hop } from '../../figure/funcfig.ts';
import type { Scene } from '../../figure/scene.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { say } from '../../kit/line.ts';
import { chooseVal } from '../../kit/value.ts';
import { rList, rNum, rOpt, vals } from '../../kit/vals.ts';
import { coefMx, nMx, qnum } from '../../math/num.ts';
import { GFig, alt, altSq, calc0, checkSize, ctr, decOf, eq, findA, noPen, num, okNum, pair, powMx, ptMx, putX, putY, rSq, rootMx, sq, sqMx, sqPen, subLine, subMx, tilesFig, whyForm, whySym, whyTimes, writeEq, xQuiz, yAt, yNg, type Mod, type Sq } from './core.ts';

const NUM = { keys: ['frac' as const], ops: '-.', size: 's' as const };

/** 1組の値から a を出す。だめな値は、わけを言って断る */
export function aOf(x: Rat, y: Rat, dec: boolean): Sq {
  if (!x.n) throw new UserError('x＝0 のときは、a がどんな数でも y＝0 になり、式が決まりません。x は 0 ではない数にしてください');
  if (!y.n) throw new UserError('y が 0 だと a も 0 になり、y＝ax² の関数になりません。y は 0 ではない数にしてください');
  const a = qdiv(y, qmul(x, x));
  if (a.d > 400 || Math.abs(qnum(a)) > 200) throw new UserError('a が、大きすぎるか、こまかい分数になります。もう少し、きりのよい数にしてください');
  return sq(a, dec);
}

/* ---- 式を求める（eq） ---- */

interface EqP {
  k: 'eq';
  how: 'v' | 'p' | 'g';
  x: Rat;
  y: Rat;
  q: Sq;
}
function solveEq(p: EqP): ReturnType<Mod<EqP>['solve']> {
  const { q, x, y, how } = p,
    N = num(q.dec),
    b = steps(),
    F = new GFig(q, [x]);
  const P = ptMx(x, y, q.dec),
    aP = alt(P);
  const dot = (label: string | false = P): ReturnType<GFig['dot']> => F.dot('p', x, { label });
  const pre = F.scene([how === 'g' ? F.curve() : false, ...(how === 'g' ? [] : dot())], how === 'g' ? '原点を頂点とする放物線' : `座標平面の上の点 ${aP}`);
  const curveO = how === 'v' ? {} : { o: how === 'g' ? 1 : 0.35, dash: how === 'p' };
  const mid = F.scene([how !== 'v' && F.curve(curveO), ...dot(), ...F.rays('r', x)], `点 ${aP} から、x 軸と y 軸へ点線を引いた図`);
  const end = F.scene([F.curve(), ...dot()], `${altSq(q)} のグラフ。点 ${aP} を通る`);
  if (how === 'v') {
    b.start(say(`$#b{x=${N(x)}}$ のとき $#c{y=${N(y)}}$`), { label: '分かっていること', goal: '$y$ を $x$ の式で表す', desc: '$y$ は $x$ の2乗に比例する。1組の値が分かっている', fig: pre });
    b.add(eq('y', '#a{a}x^2'), {
      label: '式の形を決める',
      goal: '「2乗に比例する」を、式の形にする',
      desc: '$y$ は $x$ の2乗に比例するから、比例定数を $a$ とすると $y=ax^2$',
      fresh: true,
      why: whyForm(),
      quiz: choose('どの式の形で表せる？', '$y=ax^2$', [
        ['$y=ax$', 'それは「$x$ に比例する」とき。「2乗」に気をつけよう'],
        ['$y=ax+b$', 'それは一次関数。比例定数は1つだけだよ'],
        ['$y=[a/x]$', 'それは反比例の式だよ'],
      ]),
    });
  } else {
    b.start(eq('y', '#a{a}x^2'), { label: '式の形', goal: '$a$ の値を求める', desc: how === 'g' ? 'グラフは、原点を通るなめらかな曲線。通る点が1つ分かれば、$a$ が求まる' : `グラフが点 $${P}$ を通る。この点の $x$ と $y$ が、式に合うはず`, fig: how === 'p' ? F.scene([F.curve(curveO), ...dot()], `点 ${aP} を通る放物線`) : pre });
    if (how === 'g')
      b.add(ctr(`"通る点は "${P}`), {
        label: '通る点を読み取る',
        goal: '方眼の交点を通る所を、グラフから見つける',
        desc: `$x$ 座標も $y$ 座標も整数の点は、読みまちがえにくい`,
        fig: F.scene([F.curve(), ...dot()], `放物線が、点 ${aP} を通っている`),
        fresh: true,
        why: why('どの点を読めばいいの？', '**たて線と横線が交わる所**を、グラフがちょうど通っている点を使う。', [{ fig: F.scene([F.curve(), ...dot(), ...F.rays('r', x)], `点 ${aP} から両方の軸へ点線を引いた図`), note: `点から真${y.n > 0 ? '下' : '上'}と真横に進んで、軸の目もりを読む` }], '原点 $(0," "0)$ は、どの放物線も通るので、$a$ を決めるのには使えないよ。'),
        quiz: choose('グラフは、どの点を通っている？', `$${P}$`, [
          !qeq(x, y) && [`$${ptMx(y, x)}$`, '（ ）の中は、$x$ 座標、$y$ 座標の順に書くよ'],
          [`$${ptMx(x, qneg(y))}$`, `グラフは、$x$ 軸の${y.n > 0 ? '上' : '下'}にあるね`],
          [`$${ptMx(qadd(x, Q(x.n > 0 ? 1 : -1)), y)}$`, '点から軸まで、まっすぐたどって目もりを読もう'],
        ]),
      });
  }
  findA(b, { q, x, y, put: mid, end: F.scene([F.curve(how === 'v' ? { o: 0.4 } : curveO), ...dot()], `点 ${aP} と放物線`), point: how !== 'v' });
  writeEq(b, q, end, whySym(q, Math.max(1, Math.round(Math.abs(qnum(x)) / 2))));
  const at1 = `$x=1$ のとき $y=${N(q.a)}$`,
    k = N(x),
    k2 = N(qmul(x, x));
  const check = qeq(qmul(x, x), Q(1)) ? `$x=2$ なら $y=${subLine(q, 2, 'k', 'k')}$。$x$ が $2$ 倍で、$y$ は $${N(y)}$ の $4$ 倍になっている。` : `${at1}。$x$ が $${k}$ 倍になると、$y$ は $${k2}$ 倍になるはず。$${N(q.a)}×${k2}=${N(y)}$ で、問題の値と合う。`;
  return b.done({ answer: how === 'v' ? `$y=${sqMx(q)}$` : `$a=${N(q.a)}$（$y=${sqMx(q)}$）`, check, doneGoal: '1組の値から、式が決まった！' });
}
export const eqMod: Mod<EqP> = {
  kind: {
    k: 'eq',
    name: '式を求める',
    group: '式',
    sub: '1組の値・グラフが通る点から',
    form: '{a}\n$x=$ {0}、$y=$ {1}',
    f: [{ name: 'x の値', ...NUM }, { name: 'y の値', ...NUM }],
    o: [{ name: '問題の形', items: [{ v: 'v', t: '2乗に比例し、次の値のとき' }, { v: 'p', t: 'グラフが次の点を通るとき' }, { v: 'g', t: 'グラフから点を読み取るとき' }] }],
    ex: [vals('eq', [2, 12], ['v']), vals('eq', [-3, -6], ['p']), vals('eq', [2, 2], ['g']), vals('eq', [-2, 3], ['v']), vals('eq', [4, -8], ['g'])],
    note: 'グラフの問題は、グラフが通る点の $x$ 座標と $y$ 座標を入れる',
  },
  read: (v) => {
    const how = rOpt(v, 0, ['v', 'p', 'g']),
      x = rNum(v.f[0], 'x の値', { max: 100 }),
      y = rNum(v.f[1], 'y の値', { max: 10000 });
    checkSize('x の値', x, 100);
    if (how === 'g' && (x.d > 1 || y.d > 1)) throw new UserError('グラフから読み取る点は、x も y も整数の点を入れてください');
    if (how === 'g' && (Math.abs(x.n) > 10 || Math.abs(y.n) > 14)) throw new UserError('グラフから読み取る点は、x は −10 から 10 まで、y は −14 から 14 までにしてください');
    return { k: 'eq', how, x, y, q: aOf(x, y, decOf(v, x, y, x.n && y.n ? qdiv(y, qmul(x, x)) : Q0)) };
  },
  text: (p) => (p.how === 'v' ? `x＝${alt(nMx(p.x, p.q.dec))} のとき y＝${alt(nMx(p.y, p.q.dec))} の y＝ax² の式` : `点 ${alt(ptMx(p.x, p.y, p.q.dec))} を通る放物線の式`),
  ask: (p) =>
    p.how === 'v'
      ? { text: `$y$ は $x$ の**2乗に比例**し、$x=${nMx(p.x, p.q.dec)}$ のとき $y=${nMx(p.y, p.q.dec)}$ である。$y$ を $x$ の式で表そう。` }
      : { text: p.how === 'p' ? `関数 $y=ax^2$ のグラフが、点 $${ptMx(p.x, p.y, p.q.dec)}$ を通る。$a$ の値を求めよう。` : '下の図の放物線は、関数 $y=ax^2$ のグラフである。通る点を読み取って、$a$ の値を求めよう。' },
  start: (p) => (p.how === 'v' ? '$y$ を $x$ の式で表す' : '$a$ の値を求める'),
  solve: solveEq,
};

/* ---- 式を求めて使う（pair） ---- */

interface PairP {
  k: 'pair';
  x: Rat;
  y: Rat;
  want: 'y' | 'x';
  /** 3つめの数（x の値か、y の値） */
  v: Rat;
  q: Sq;
}
function solvePair(p: PairP): ReturnType<Mod<PairP>['solve']> {
  const { q, x, y, v } = p,
    N = num(q.dec),
    b = steps(),
    toY = p.want === 'y';
  const x2 = toY ? v : qdiv(v, q.a),
    X = toY ? qnum(v) : Math.sqrt(qnum(x2));
  const F = new GFig(q, [x, ...(toY ? [v] : [])], toY ? {} : { extra: [[X, qnum(v)], [-X, qnum(v)]] });
  const P = ptMx(x, y, q.dec),
    aP = alt(P);
  const first = F.dot('p', x, { label: P });
  b.start(say(`$#b{x=${N(x)}}$ のとき $#c{y=${N(y)}}$`), { label: '分かっていること', goal: 'まず、$y$ を $x$ の式で表す', desc: '$y$ は $x$ の2乗に比例する。はじめに式を求めて、そのあと、もう1つの値を入れる', fig: F.scene(first, `点 ${aP}`) });
  b.add(eq('y', '#a{a}x^2'), {
    label: '式の形を決める',
    goal: '「2乗に比例する」を、式の形にする',
    desc: '比例定数を $a$ とすると $y=ax^2$',
    fresh: true,
    why: whyForm(),
    quiz: choose('どの式の形で表せる？', '$y=ax^2$', [
      ['$y=ax$', 'それは「$x$ に比例する」とき。「2乗」に気をつけよう'],
      ['$y=2ax$', '2乗は、2をかけることではないよ'],
      ['$y=[a/x]$', 'それは反比例の式だよ'],
    ]),
  });
  findA(b, { q, x, y, put: F.scene([...first, ...F.rays('r', x)], `点 ${aP} から両方の軸へ点線を引いた図`), end: F.scene([F.curve({ o: 0.4 }), ...first], `点 ${aP} と放物線`) });
  writeEq(b, q, F.scene([F.curve(), ...first], `${altSq(q)} のグラフ`));
  const thin = F.dot('p', x, { label: false });
  if (toY) {
    const yy = N(yAt(q, v));
    b.group({ label: 'y の値を求める', goal: `求めた式に $x=${N(v)}$ を入れる`, desc: `$x=#b{${N(v)}}$ のとき $y=#c{${yy}}$`, quiz: chooseVal(`$x=${N(v)}$ のとき、$y$ の値は？`, `$${yy}$`, yNg(q, v)) });
    putX(b, q, v, {
      put: F.scene([F.curve(), ...thin, ...F.rays('s', v, { h: false })], `x 軸の ${alt(N(v))} から、曲線まで点線を引いた図`),
      end: F.scene([F.curve(), ...thin, ...F.rays('s', v), ...F.dot('t', v, { label: false, pen: 'c', hot: true })], `x が ${alt(N(v))} のとき、y は ${alt(yy)}`),
    });
    const ratio = qdiv(v, x);
    return b.done({ answer: `$y=${sqMx(q)}$、$x=${N(v)}$ のとき $y=${yy}$`, check: `$x$ は $${N(x)}$ から $${N(v)}$ へ $${N(ratio)}$ 倍。だから $y$ は $${noPen(powMx(ratio, q.dec))}=${N(qmul(ratio, ratio))}$ 倍で、$${N(y)}×${N(qmul(ratio, ratio))}=${yy}$。`, doneGoal: '式を使って、$y$ の値も出せた！' });
  }
  const r = rootMx(x2, q.dec),
    xt = (s: string): Scene => F.scene([F.curve(), ...thin, ...acrossEls(F, X, v, s, r)], `y が ${alt(N(v))} になる点は、左右に1つずつある`);
  b.group({ label: 'x の値を求める', goal: `求めた式に $y=${N(v)}$ を入れる`, desc: `$y=#c{${N(v)}}$ になる $x$ は、正と負の2つある`, quiz: xQuiz(q, v) });
  putY(b, q, v, { put: xt('h'), end: xt('v') });
  return b.done({ answer: `$y=${sqMx(q)}$、$y=${N(v)}$ のとき $x=±${r}$`, check: `$x=${r}$ でも $x=-${r}$ でも、$x^2=${N(x2)}$。$y=${noPen(qeq(q.a, Q(1)) ? N(x2) : `${N(q.a)}×${N(x2)}`)}=${N(v)}$ になる。`.replace(`$y=${N(x2)}=${N(v)}$`, `$y=${N(v)}$`), doneGoal: '$x$ の値が、2つとも出せた！' });
}
/** y＝c の横線が、曲線にぶつかる2点。s が 'h' なら横線だけ、'v' なら x 軸まで下ろす */
export function acrossEls(F: GFig, X: number, y: Rat, s: string, r: string): ReturnType<GFig['rays']> {
  const L = F.rays('l', Q(-Math.round(X * 1e6), 1e6), { v: s === 'v', xt: `-${r}`, yt: false }),
    R = F.rays('s', Q(Math.round(X * 1e6), 1e6), { v: s === 'v', xt: r, yt: F.N(y) });
  const dots = s === 'v' ? [...F.dot('t', Q(Math.round(X * 1e6), 1e6), { label: false, pen: 'b', hot: true }), ...F.dot('u', Q(-Math.round(X * 1e6), 1e6), { label: false, pen: 'b', hot: true })] : [];
  return [...L, ...R, ...dots];
}
/** y の値が、そのグラフで出てくる数か */
export function okY(q: Sq, y: Rat): void {
  if (!y.n) return;
  if (y.n > 0 !== q.a.n > 0) throw new UserError(`a が${q.a.n > 0 ? '正' : '負'}の数なので、y は 0 ${q.a.n > 0 ? '以上' : '以下'}にしかなりません。y は${q.a.n > 0 ? '正' : '負'}の数にしてください`);
  const k = qdiv(y, q.a);
  if (Math.abs(k.n * k.d) > 1e6) throw new UserError('x² の値が、大きすぎるか、こまかい分数になります。もう少し、きりのよい数にしてください');
}
export const pairMod: Mod<PairP> = {
  kind: {
    k: 'pair',
    name: '式を求めて使う',
    group: '式',
    sub: '式を求めて、べつの値も',
    form: '2乗に比例し、$x=$ {0} のとき $y=$ {1}\n{a} {2} のときの、もう一方の値',
    f: [{ name: 'x の値', ...NUM }, { name: 'y の値', ...NUM }, { name: 'もう1つの値', ...NUM }],
    o: [{ name: '入れる文字', items: [{ v: 'y', t: 'x＝' }, { v: 'x', t: 'y＝' }] }],
    ex: [vals('pair', [2, 12, -3], ['y']), vals('pair', [3, 18, 32], ['x']), vals('pair', [-2, -2, 6], ['y']), vals('pair', [6, -12, -3], ['x'])],
  },
  read: (v) => {
    const want = rOpt(v, 0, ['y', 'x']),
      x = rNum(v.f[0], 'x の値', { max: 100 }),
      y = rNum(v.f[1], 'y の値', { max: 10000 }),
      w = rNum(v.f[2], 'もう1つの値', { max: want === 'y' ? 100 : 10000 });
    if (!w.n) throw new UserError('0 のときは、もう一方も 0 になります。もう1つの値は、0 ではない数にしてください');
    if (qeq(w, want === 'y' ? x : y)) throw new UserError('もう1つの値は、はじめの値とちがう数にしてください');
    const raw = aOf(x, y, false);
    const q = { ...raw, dec: decOf(v, x, y, w, raw.a) };
    if (want === 'x') okY(q, w);
    else okNum(yAt(q, w));
    return { k: 'pair', x, y, want, v: w, q };
  },
  text: (p) => `2乗に比例（x＝${alt(nMx(p.x, p.q.dec))} で y＝${alt(nMx(p.y, p.q.dec))}）、${p.want === 'y' ? 'x' : 'y'}＝${alt(nMx(p.v, p.q.dec))} のとき`,
  ask: (p) => {
    const N = num(p.q.dec);
    return { text: `$y$ は $x$ の**2乗に比例**し、$x=${N(p.x)}$ のとき $y=${N(p.y)}$ である。$y$ を $x$ の式で表そう。また、$${p.want === 'y' ? 'x' : 'y'}=${N(p.v)}$ のときの $${p.want}$ の値を求めよう。` };
  },
  start: (p) => `式を求めて、$${p.want}$ の値を出す`,
  solve: solvePair,
};

/* ---- 式に数を入れる（val） ---- */

interface ValP {
  k: 'val';
  q: Sq;
  want: 'y' | 'x';
  v: Rat;
}
function solveVal(p: ValP): ReturnType<Mod<ValP>['solve']> {
  const { q, v } = p,
    N = num(q.dec),
    b = steps();
  if (p.want === 'y') {
    const F = new GFig(q, [v, ...(v.n ? [] : [2])]),
      y = N(yAt(q, v));
    b.start(eq('y', sqPen(q)), { label: '問題の式', goal: `$x=${N(v)}$ のときの $y$ を求める`, desc: '式の $x$ の所に、数を入れて計算する', fig: F.scene([F.curve()], `${altSq(q)} のグラフ`) });
    b.add(eq('y', subMx(q, v)), {
      label: 'x に数を入れる',
      goal: '$x$ の所を、数にかえる',
      desc: `$x$ の所に $#b{${N(v)}}$ を入れる${v.n < 0 ? '。負の数は、かっこに入れる' : ''}`,
      fig: F.scene([F.curve(), ...F.rays('s', v, { h: false })], `x 軸の ${alt(N(v))} から、曲線まで点線を引いた図`),
      ...(v.n < 0 ? { why: why('なぜ、かっこがいるの？', `$x^2$ は「$x$ を2回かける」こと。$${N(v)}$ を**まるごと**2回かけるので、かっこに入れる。`, [{ lines: [eq(`(${N(v)})^2`, `(${N(v)})×(${N(v)})`), eq(`${N(v)}^2`, `-(${N(qneg(v))}×${N(qneg(v))})`)], note: '下は、2乗したあとに − をつけた数。意味がちがう' }], 'かっこを書かないと、符号をまちがえやすいよ。') } : {}),
      quiz: choose('$x$ に数を入れた式は、どれ？', `$y=${noPen(subMx(q, v))}$`, [
        v.n < 0 && [`$y=${qeq(q.a, Q(1)) ? '' : qeq(q.a, Q(-1)) ? '-' : `${N(q.a)}×`}(-${N(qneg(v))}^2)$`, '2乗は、かっこの外につけよう。負の数をまるごと2乗するよ'],
        !qeq(v, Q(2)) && !qeq(v, Q(-2)) && [`$y=${qeq(q.a, Q(1)) ? '' : `${N(q.a)}×`}${v.n < 0 ? `(${N(v)})` : N(v)}×2$`, '$x^2$ は、$x×2$ ではなく $x×x$ だよ'],
        !qeq(q.a, Q(1)) && !qeq(q.a, Q(-1)) && !qeq(qmul(q.a, v), Q(2)) && [`$y=(${N(q.a)}×${v.n < 0 ? `(${N(v)})` : N(v)})^2$`, '2乗するのは $x$ だけだよ'],
        [`$y=${N(q.a)}×${v.n < 0 ? `(${N(v)})` : N(v)}$`, '2乗を、わすれているよ'],
      ]),
    });
    b.group({ label: '計算する', goal: '2乗を先に計算して、$y$ を求める', desc: `$y=#c{${y}}$ になる`, quiz: chooseVal('$y$ の値は？', `$${y}$`, yNg(q, v)) });
    /* 代入の行は、もう出してあるので、あとの計算だけ */
    const x2 = N(qmul(v, v)),
      m = qeq(q.a, Q(1)) || qeq(q.a, Q(-1)) ? null : `${N(q.a)}×${x2}`;
    if (m) b.step(eq('y', m), { label: '2乗を先に計算する', desc: `先に $${noPen(powMx(v, q.dec))}=${x2}$ を計算する`, why: whyTimes2(q, v) });
    b.step(eq('y', `#c{${y}}`), { label: 'y の値を出す', desc: m ? `$${m}=${y}$` : `$${noPen(subMx(q, v))}=${y}$`, fig: F.scene([F.curve(), ...F.rays('s', v), ...F.dot('t', v, { pen: 'e', hot: true })], `点 ${alt(ptMx(v, yAt(q, v), q.dec))} が、曲線の上にある`), ...(m ? {} : { why: whyTimes2(q, v) }) });
    return b.done({ answer: `$y=${y}$`, check: v.n ? `$x=1$ のとき $y=${N(q.a)}$。$x$ が $${N(v)}$ 倍だから、$y$ は $${x2}$ 倍。$${N(q.a)}×${x2}=${y}$ で合っている。` : `グラフは、かならず原点を通る。$x=0$ なら $y=0$ で合っている。`, doneGoal: '$y$ の値が出た！' });
  }
  const k = qdiv(v, q.a),
    X = Math.sqrt(qnum(k)),
    F = new GFig(q, v.n ? [] : [2], { extra: [[X, qnum(v)], [-X, qnum(v)]] }),
    r = rootMx(k, q.dec);
  const fig = (s: string): Scene => F.scene([F.curve(), ...(v.n ? acrossEls(F, X, v, s, r) : F.dot('t', 0, { label: false, hot: true }))], v.n ? `高さが ${alt(N(v))} の横の線は、曲線と左右の2か所で交わる` : '高さが 0 の点は、原点だけ');
  b.start(eq('y', sqPen(q)), { label: '問題の式', goal: `$y=${N(v)}$ になる $x$ を求める`, desc: '式の $y$ の所に数を入れて、$x$ を求める', fig: F.scene([F.curve()], `${altSq(q)} のグラフ`) });
  b.add(say(v.n ? `高さが $#c{${N(v)}}$ の点は、$y$ 軸の左と右に**1つずつ**ある` : '高さが $0$ の点は、原点だけ'), {
    label: 'グラフで見当をつける',
    goal: `$y=${N(v)}$ になる所を、グラフでさがす`,
    desc: v.n ? '横の線が、曲線と2か所でぶつかる。だから、答えは2つありそう' : '放物線の頂点は、原点',
    fig: fig('h'),
    fresh: true,
    why: whySym(q, Math.max(1, Math.round(X / 2))),
    quiz: v.n ? choose(`$y=${N(v)}$ になる $x$ は、いくつある？`, '2つ', [['1つ', '放物線は、$y$ 軸の左にも右にもあるよ'], ['0こ', 'グラフの高さを、軸の目もりで見てみよう']]) : choose('$y=0$ になる $x$ は、いくつある？', '1つ', [['2つ', '頂点の所では、左と右の点が1つに重なるよ'], ['0こ', 'グラフは、原点を通るかな']]),
  });
  b.group({ label: 'x の値を求める', goal: `$y=${N(v)}$ を式に入れて解く`, desc: v.n ? `$x=±${r}$ の2つ` : '$x=0$ だけ', quiz: xQuiz(q, v) });
  putY(b, q, v, { end: fig('v') });
  return b.done({ answer: v.n ? `$x=±${r}$` : '$x=0$', check: v.n ? `$x=${r}$ も $x=-${r}$ も、2乗すると $${N(k)}$。$y$ は、どちらも $${N(v)}$ になる。` : '$0$ を2乗しても $0$。$y$ も $0$ になる。', doneGoal: '$x$ の値が出た！' });
}
const whyTimes2 = (q: Sq, v: Rat): ReturnType<typeof why> => {
  const x2 = num(q.dec)(qmul(v, v));
  return why('$x$ が2倍になると、$y$ はどうなる？'.replace(/\$/g, ''), '$x^2$ は、$x$ を2回かけたもの。$x$ が2倍なら $y$ は**4倍**、3倍なら**9倍**になる。', [{ play: [tilesFig(1), tilesFig(2), tilesFig(3)], note: `この問題の $${x2}$ も、1辺が $${num(q.dec)(v.n < 0 ? qneg(v) : v)}$ の正方形の面積と同じ数` }], '$y$ も2倍になる、と考えないこと。それは $y=ax$（比例）のときだよ。');
};
export const valMod: Mod<ValP> = {
  kind: {
    k: 'val',
    name: '値を求める',
    group: '式',
    sub: '式に数を入れて計算',
    form: '$y=$ {0} で、\n{a} {1} のときの、もう一方の値',
    f: [{ name: '式', keys: ['x', 'sq', 'frac'], ops: '-.', size: 'l' }, { name: '入れる値', ...NUM }],
    o: [{ name: '入れる文字', items: [{ v: 'y', t: 'x＝' }, { v: 'x', t: 'y＝' }] }],
    ex: [vals('val', ['3x^2', -2], ['y']), vals('val', ['2x^2', 18], ['x']), vals('val', ['-x^2', 5], ['y']), vals('val', ['-[1/4]x^2', -4], ['x'])],
    note: '式は $2x^2$ のように入れる。$x^2$ の「2乗」は、上の行のキーで',
  },
  read: (v) => {
    const q = rSq(v.f[0]),
      want = rOpt(v, 0, ['y', 'x']),
      w = rNum(v.f[1], '入れる値', { max: want === 'y' ? 100 : 10000 });
    checkSize('入れる値', w, 10000);
    q.dec = decOf(v, q.a, w);
    if (want === 'x') okY(q, w);
    else okNum(yAt(q, w));
    return { k: 'val', q, want, v: w };
  },
  text: (p) => `${altSq(p.q)}、${p.want === 'y' ? 'x' : 'y'}＝${alt(nMx(p.v, p.q.dec))} のときの ${p.want}`,
  ask: (p) => ({ text: `次の関数で、$${p.want === 'y' ? 'x' : 'y'}=${nMx(p.v, p.q.dec)}$ のときの $${p.want}$ の値を求めよう。`, lines: [eq('y', sqMx(p.q))] }),
  start: (p) => `$${p.want}$ の値を求める`,
  solve: solveVal,
};

/* ---- 表の空らん（tab） ---- */

interface TabP {
  k: 'tab';
  xs: Rat[];
  /** 分かっている列 */
  i: number;
  q: Sq;
}
function solveTab(p: TabP): ReturnType<Mod<TabP>['solve']> {
  const { q, xs, i } = p,
    N = num(q.dec),
    b = steps(),
    n = xs.length,
    y = xs.map((x) => yAt(q, x));
  const F = new FuncFig({ xs, ys: y, top: HOP, bottom: HOP, dec: q.dec, h: 262 });
  const all = xs.map((_, j) => j),
    mark = Object.fromEntries(all.filter((j) => j !== i).map((j) => [j, '？']));
  const sc = (open: readonly number[], a: string, o: Partial<Parameters<FuncFig['scene']>[0]> = {}): Scene => F.scene({ y: open, mark, pick: { [i]: 'e' }, alt: a, ...o });
  const curve = F.g.parab('f', qnum(q.a), { pen: 'a' });
  b.start(ctr('y=#a{a}x^2'), { label: '式の形', goal: '表の空らんを、ぜんぶうめる', desc: `$y$ は $x$ の2乗に比例する。$x=${N(xs[i])}$ の列だけ、$y$ が分かっている`, fig: sc([i], `x と y の表。x が ${alt(N(xs[i]))} のとき y は ${alt(N(y[i]))}。ほかは空らん`) });
  findA(b, { q, x: xs[i], y: y[i], end: sc([i], '表の x と y から a が求まった') });
  writeEq(b, q);
  const rest = all.filter((j) => j !== i),
    ask = rest.find((j) => xs[j].n < 0) ?? rest.find((j) => xs[j].n) ?? rest[0];
  b.group({ label: '空らんをうめる', goal: `$y=${sqMx(q)}$ に、$x$ の値を順に入れる`, desc: '列ごとに、2乗を先に計算して $a$ をかける', quiz: chooseVal(`$x=${N(xs[ask])}$ の列の $y$ は？`, `$${N(y[ask])}$`, yNg(q, xs[ask])) });
  const open = [i];
  rest.forEach((j, m) => {
    open.push(j);
    b.step(eq('y', subLine(q, xs[j])), { label: `x＝${alt(N(xs[j]))} の列`, desc: `$x=#b{${N(xs[j])}}$ のとき $y=#c{${N(y[j])}}$`, fig: sc([...open], `x が ${alt(N(xs[j]))} の列に、y の値 ${alt(N(y[j]))} が入り、点がグラフにのった`, { on: m === rest.length - 1 ? [curve] : [], pick: { [j]: 'b' } }), fresh: true, ...(m === 0 ? { why: whySym(q, Math.max(1, Math.min(3, Math.round(Math.abs(qnum(xs[i])))))) } : {}) });
  });
  /* 2倍・3倍になっている列の組をさがす */
  let found: [number, number, Rat] | null = null;
  for (let u = 0; u < n && !found; u++) for (let w = 0; w < n; w++) if (w !== u && xs[u].n > 0 && xs[w].n > 0) { const r = qdiv(xs[w], xs[u]); if (r.d === 1 && r.n > 1) { found = [u, w, r]; break; } }
  if (found) {
    const [u, w, r] = found;
    b.add(say(`$x$ が $#b{${N(r)}}$ 倍になると、$y$ は $#c{${N(qmul(r, r))}}$ 倍になっている`), {
      label: '表のきまりを見る',
      goal: '「2乗に比例」の変わり方を、表で確かめる',
      desc: `$x$ は $${N(xs[u])}→${N(xs[w])}$、$y$ は $${N(y[u])}→${N(y[w])}$`.replace(/→/g, '"→"'),
      fig: sc(all, `x が ${alt(N(r))} 倍のとき、y は ${alt(N(qmul(r, r)))} 倍`, { on: [curve], pick: { [u]: 'b', [w]: 'b' }, hops: [hop('x', u, w, `×${N(r)}`), hop('y', u, w, `×${N(qmul(r, r))}`)] }),
      fresh: true,
      why: whyTimes(),
      quiz: chooseVal(`$x$ が $${N(r)}$ 倍になると、$y$ は何倍？`, `$${N(qmul(r, r))}$ 倍`, [[`$${N(r)}$ 倍`, '表の $y$ の数を、見くらべてみよう'], [`$${N(qmul(r, Q(2)))}$ 倍`, '2をかけるのではなく、2乗するよ'], [`$${N(qmul(r, qmul(r, r)))}$ 倍`, 'かける回数は、2回だよ']]),
    });
  }
  return b.done({ answer: `$y=${sqMx(q)}$。空らんは左から ${rest.map((j) => `$${N(y[j])}$`).join('、')}`, check: `${xs.every((x) => !x.n || xs.some((z) => qeq(z, qneg(x)))) ? '左右で $x$ の符号だけがちがう列は、$y$ が同じ数。グラフも $y$ 軸で対称になっている。' : `どの列でも、$y$ を $x^2$ でわると $${N(q.a)}$ になる（$x=0$ の列はのぞく）。`}`, doneGoal: '表がぜんぶうまった！' });
}
export const tabMod: Mod<TabP> = {
  kind: {
    k: 'tab',
    name: '表の空らん',
    group: '式',
    sub: '1つの列から、ぜんぶうめる',
    form: '2乗に比例する表\n$x$ の値 {0}\n分かっている列は $x=$ {1} で $y=$ {2}',
    f: [{ name: 'x の値のならび', keys: [',', 'frac'], ops: '-.', size: 'full' }, { name: '分かっている列の x', ...NUM }, { name: '分かっている列の y', ...NUM }],
    ex: [vals('tab', ['-2,-1,0,1,2,3', 2, 12]), vals('tab', ['1,2,3,4,5', 4, 8]), vals('tab', ['-6,-3,0,3,6', -3, -3])],
    note: '$x$ の値は「,」で区切って、小さい順に3〜7こ',
  },
  read: (v) => {
    const xs = rList(v.f[0], 'x の値のならび', { minLen: 3, maxLen: 7, max: 100 }),
      x = rNum(v.f[1], '分かっている列の x', { max: 100 }),
      y = rNum(v.f[2], '分かっている列の y', { max: 10000 });
    if (xs.some((q, j) => j > 0 && qnum(qsub(q, xs[j - 1])) <= 0)) throw new UserError('x の値は、小さい順に、ちがう数をならべてください');
    const i = xs.findIndex((q) => qeq(q, x));
    if (i < 0) throw new UserError('分かっている列の x は、上にならべた x の値の中からえらんでください');
    const raw = aOf(x, y, false),
      ys = xs.map((q) => yAt(raw, q));
    okNum(...ys);
    if ([...xs, ...ys].some((q) => nMx(q, true).length > 6 && !nMx(q).includes('['))) throw new UserError('表に入りきらない大きい数になります。もう少し小さい数にしてください');
    return { k: 'tab', xs, i, q: { ...raw, dec: decOf(v, ...xs, y, raw.a) } };
  },
  text: (p) => `2乗に比例する表（x＝${alt(nMx(p.xs[p.i], p.q.dec))} で y＝${alt(nMx(yAt(p.q, p.xs[p.i]), p.q.dec))}）の空らん`,
  ask: () => ({ text: `下の表で、$y$ は $x$ の**2乗に比例**している。$y$ を $x$ の式で表して、表の空らんをうめよう。` }),
  start: () => '式を求めて、表の空らんをうめる',
  solve: solveTab,
};

/* ---- 2乗に比例するか（isq） ---- */

interface IsqP {
  k: 'isq';
  ball: boolean;
  xs: Rat[];
  ys: Rat[];
  dec: boolean;
}
type Judge = 'sq' | 'lin' | 'no';
/** 何が一定か。sq は y÷x²、lin は y÷x */
function judge(p: IsqP): { r: Judge; k?: Rat } {
  const use = p.xs.map((_, i) => i).filter((i) => p.xs[i].n);
  if (p.xs.some((x, i) => !x.n && p.ys[i].n)) return { r: 'no' };
  const same = (f: (i: number) => Rat): Rat | null => (use.every((i) => qeq(f(i), f(use[0]))) ? f(use[0]) : null);
  const s = same((i) => qdiv(p.ys[i], qmul(p.xs[i], p.xs[i])));
  if (s?.n) return { r: 'sq', k: s };
  const l = same((i) => qdiv(p.ys[i], p.xs[i]));
  if (l?.n) return { r: 'lin', k: l };
  return { r: 'no' };
}
function solveIsq(p: IsqP): ReturnType<Mod<IsqP>['solve']> {
  const { xs, ys } = p,
    N = num(p.dec),
    b = steps(),
    J = judge(p);
  const x2 = xs.map((x) => qmul(x, x)),
    d2 = xs.map((x, i) => (x.n ? qdiv(ys[i], x2[i]) : null)),
    d1 = xs.map((x, i) => (x.n ? qdiv(ys[i], x) : null));
  const c = (q: Rat | null, o: Partial<Cell> = {}): Cell => ({ v: q ? N(q) : '×', ...o });
  const tall = [...xs, ...ys, ...d2, ...d1].some((q) => q && N(q).includes('['));
  const fig = (o: { x2?: boolean; d?: 'a' | 'q'; lin?: boolean; hot?: boolean }, a: string): Scene => {
    const rows: (string | Cell)[][] = [['x', ...xs.map((q) => c(q))]];
    if (o.x2 && !o.lin) rows.push([{ v: '#b{x^2}' }, ...x2.map((q) => c(q, { pen: 'b' }))]);
    rows.push(['y', ...ys.map((q) => c(q))]);
    if (o.d) rows.push([{ v: o.lin ? 'y÷x' : 'y÷#b{x^2}' }, ...(o.lin ? d1 : d2).map((q) => (o.d === 'q' ? { v: '？' } : c(q, { pen: q ? 'a' : 'g', bold: true, ...(o.hot && q ? { fill: 'a' as const } : {}) })))]);
    const t = table('t', rows, { head: 'col', rowH: tall ? 40 : 34, y: 4 });
    return paper(t.els, Math.max(t.h, (tall ? 40 : 34) * 4) + 12, a);
  };
  b.start(ctr(p.ball ? '"転がった時間 "x"秒、距離 "y\'m\'' : '"表の "x" と "y'), { label: '問題の表', goal: '$y$ が $x$ の2乗に比例するかを調べる', desc: p.ball ? '坂を転がる球の、時間と進んだ距離の表' : '$x$ と $y$ の表を見て、きまりをさがす', fig: fig({}, 'x と y の表') });
  b.add(ctr('y=#a{a}x^2" なら "y÷#b{x^2}=#a{a}'), {
    label: '何を調べるか決める',
    goal: '2乗に比例するなら、何がいつも同じかを考える',
    desc: '2乗に比例するなら、$y$ を $x^2$ でわった数が、いつも同じ数 $a$ になるはず',
    fig: fig({ x2: true }, 'x を2乗した段を足した表'),
    fresh: true,
    why: why('なぜ、y÷x² を調べるの？', '$y=ax^2$ の両辺を $x^2$ でわると、$y÷x^2=a$。**比例定数 $a$ は、いつも同じ数**だから、見分けに使える。', [{ lines: [eq('y', 'ax^2'), eq('y÷x^2', '#a{a}')], note: '比例 $y=ax$ のときは、$y÷x$ が一定だった。それと同じ考え方' }], '$x=0$ の列は、0でわれないので調べない。$y$ も $0$ になっているかだけを見るよ。'),
    quiz: choose('$y$ が $x$ の2乗に比例するとき、いつも同じになるのは？', '$y÷x^2$', [['$y÷x$', 'それは「比例」のとき。今度は、2乗だよ'], ['$x×y$', 'それは「反比例」のとき、いつも同じになるよ'], ['$y-x^2$', '$y=ax^2$ は、かけ算の形。ひくのではなく、わってみよう']]),
  });
  const first = xs.findIndex((x) => x.n && !qeq(qmul(x, x), Q(1)));
  const f = first < 0 ? xs.findIndex((x) => x.n) : first;
  b.add(xs.map((x, i) => ({ x, i })).filter(({ x }) => x.n).slice(0, 3).map(({ i }) => calc0(`#c{${N(ys[i])}}÷#b{${N(x2[i])}}=#a{${N(d2[i]!)}}`)), {
    label: 'y÷x² を計算する',
    goal: '列ごとに、$y÷x^2$ を計算して、くらべる',
    desc: '表の下の段に、答えを書き入れていく',
    fig: fig({ x2: true, d: 'a' }, 'y÷x² の段を足した表'),
    fresh: true,
    quiz: chooseVal(`$x=${N(xs[f])}$ の列の $y÷x^2$ は？`, `$${N(d2[f]!)}$`, [[`$${N(d1[f]!)}$`, 'それは $y÷x$。$x$ を2乗してからわろう'], [`$${N(qdiv(ys[f], qmul(xs[f], Q(2))))}$`, '2乗は、2をかけることではないよ'], [`$${N(qmul(ys[f], x2[f]))}$`, 'かけるのではなく、わってみよう'], [`$${N(qadd(d2[f]!, Q(1)))}$`, 'もう一度、ゆっくりわってみよう']]),
  });
  if (J.r === 'sq') {
    const q = sq(J.k!, p.dec);
    b.add(ctr(`y=${sqPen(q)}`), {
      label: '一定かどうかを見る',
      goal: '$y÷x^2$ が、いつも同じ数かを見る',
      desc: `どの列でも $#a{${N(q.a)}}$。だから、$y$ は $x$ の2乗に**比例する**`,
      fig: fig({ x2: true, d: 'a', hot: true }, `y÷x² が、どの列でも ${alt(N(q.a))}`),
      fresh: true,
      why: whyTimes(),
      quiz: choose('この表から言えることは？', '$y$ は $x$ の2乗に比例する', [['$y$ は $x$ に比例する', '$y÷x$ は、一定になっているかな'], ['$y$ は $x$ に反比例する', '$x$ が大きくなると、$y$ はどうなっている？']]),
    });
    return b.done({ answer: `2乗に**比例する**（$y=${sqMx(q)}$）`, check: `式に入れてみると、$x=${N(xs[xs.length - 1])}$ のとき $y=${subLine(q, xs[xs.length - 1], 'k', 'k')}$。表と合っている。`, doneGoal: '表のかくれたきまりが見えた！' });
  }
  const lin = J.r === 'lin';
  /* f の列と、y÷x² がちがう列（たしかめで、2つの列をくらべる） */
  const other = d2.findIndex((d) => !!d && !qeq(d, d2[f]!));
  const zero = xs.some((x, i) => !x.n && ys[i].n);
  b.add(say(zero && d2.every((d) => !d || qeq(d, d2.find((z) => z)!)) ? '$x=0$ のとき $y=0$ になっていない。2乗に比例**しない**' : '$y÷x^2$ が、列によって**ちがう**。2乗に比例**しない**'), {
    label: '一定かどうかを見る',
    goal: '$y÷x^2$ が、いつも同じ数かを見る',
    desc: 'いつも同じ数にならないので、$y=ax^2$ の形では表せない',
    fig: fig({ x2: true, d: 'a', hot: true }, 'y÷x² が、列によってちがう'),
    fresh: true,
    why: whyTimes(),
    quiz: choose('$y$ は $x$ の2乗に比例する？', '比例しない', [['比例する', '下の段の数が、ぜんぶ同じかどうかを見よう']]),
  });
  if (!zero) b.add(say(lin ? `$y÷x$ は、どの列でも $#a{${N(J.k!)}}$。$y$ は $x$ に**比例する**` : '$y÷x$ も一定ではない。比例でもない'), {
    label: '比例かどうかも見る',
    goal: '$y÷x$ が一定なら、ふつうの比例',
    desc: lin ? `$y=${coefMx(J.k!, 'x', true, p.dec)}$ と表せる` : '比例のきまりにも、あてはまらない',
    fig: fig({ d: 'a', lin: true, hot: true }, lin ? `y÷x が、どの列でも ${alt(N(J.k!))}` : 'y÷x も、列によってちがう'),
    fresh: true,
  });
  return b.done({ answer: lin ? `2乗に比例**しない**（$x$ に比例する。$y=${coefMx(J.k!, 'x', true, p.dec)}$）` : '2乗に比例**しない**', check: lin ? '$x$ が2倍のとき $y$ も2倍。4倍にはなっていないので、2乗に比例ではない。' : other >= 0 ? `$x=${N(xs[f])}$ では $y÷x^2=${N(d2[f]!)}$、$x=${N(xs[other])}$ では $${N(d2[other]!)}$。同じ数にならないので、2乗に比例ではない。` : `$y=${N(d2[f]!)}x^2$ なら、$x=0$ のとき $y=0$ のはず。表では $${N(ys[xs.findIndex((x) => !x.n)])}$ なので、合わない。`, doneGoal: 'わり算で、見分けられた！' });
}
export const isqMod: Mod<IsqP> = {
  kind: {
    k: 'isq',
    name: '2乗に比例するか',
    group: '式',
    sub: '表を見て調べる',
    form: '{a}の表\n$x$ の値 {0}\n$y$ の値 {1}',
    f: [{ name: 'x の値のならび', keys: [',', 'frac'], ops: '-.', size: 'full' }, { name: 'y の値のならび', keys: [',', 'frac'], ops: '-.', size: 'full' }],
    o: [{ name: '表の中身', items: [{ v: 'n', t: 'xとy' }, { v: 'ball', t: '坂を転がる球の時間と距離' }] }],
    ex: [vals('isq', ['1,2,3,4', '2,8,18,32'], ['ball']), vals('isq', ['0,1,2,3,4', '0,3,6,9,12'], ['n']), vals('isq', ['1,2,3,4', '3,5,7,9'], ['n']), vals('isq', ['-2,-1,1,2,3', '-12,-3,-3,-12,-27'], ['n'])],
    note: '「,」で区切って、$x$ と $y$ を同じ数だけならべる（3〜6こ）',
  },
  read: (v) => {
    const xs = rList(v.f[0], 'x の値のならび', { minLen: 3, maxLen: 6, max: 1000 }),
      ys = rList(v.f[1], 'y の値のならび', { minLen: 3, maxLen: 6, max: 9999 }),
      ball = rOpt(v, 0, ['n', 'ball']) === 'ball';
    if (xs.length !== ys.length) throw new UserError(`x の値が ${xs.length}こ、y の値が ${ys.length}こです。同じ数だけならべてください`);
    if (xs.some((x, i) => xs.findIndex((z) => qeq(z, x)) !== i)) throw new UserError('x の値に、同じ数が2つあります。ちがう数をならべてください');
    if (xs.filter((x) => x.n).length < 2) throw new UserError('x の値は、0 のほかに2つより多く入れてください');
    if (ys.every((y) => !y.n)) throw new UserError('y の値がぜんぶ 0 です。0 でない数を入れてください');
    if (ball && [...xs, ...ys].some((q) => q.n < 0)) throw new UserError('時間と距離は、0 以上の数にしてください');
    const der = xs.filter((x) => x.n).flatMap((x) => { const i = xs.indexOf(x); return [qdiv(ys[i], qmul(x, x)), qdiv(ys[i], x)]; });
    okNum(...der);
    return { k: 'isq', ball, xs, ys, dec: decOf(v, ...xs, ...ys, ...der) };
  },
  text: (p) => `表（y＝${p.ys.slice(0, 4).map((q) => alt(nMx(q, p.dec))).join('、')}…）は2乗に比例するか`,
  ask: (p) => ({ text: p.ball ? '下の表は、球が坂を転がりはじめてから $x$ 秒間に転がった距離を $y$ m として、調べたものである。$y$ は $x$ の**2乗に比例**するといえるか。' : '下の表で、$y$ は $x$ の**2乗に比例**するといえるか。いえるなら、式も求めよう。' }),
  start: () => '$y$ が $x$ の2乗に比例するかを調べる',
  solve: solveIsq,
};
export { NUM, pair };
