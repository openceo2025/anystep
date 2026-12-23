/* 反比例の意味。
 *   isi … 式を見て、反比例かどうかと、比例定数を答える（y＝12/x、xy＝12、y＝x/12、y＝12−x …）
 *   tc  … 反比例の表から、比例定数と式を答える
 *   val … y＝a/x に値を入れて計算（x から y、y から x）
 *   chg … x が 2倍、3倍（1/2倍）になると、y はどうなるか */
import { Q, Q0, qabs, qdiv, qeq, qmul, qneg, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { at, boxAt, paper } from '../../figure/chart.ts';
import { txt, type El, type Pen, type Scene } from '../../figure/scene.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { ctr, eq, say } from '../../kit/line.ts';
import { nodesStr, rExpr, rList, rNum, rOpt, vals } from '../../kit/vals.ts';
import { chooseVal } from '../../kit/value.ts';
import { evalQ, varsOf, type E } from '../../math/ast.ts';
import { mWidth, mx } from '../../math/m.ts';
import { nMx, qnum } from '../../math/num.ts';
import {
  alt, Boxes, checkSize, flat, flatInv, formQuiz, hop, inv, invMx, invPen, isDec, nOf, pOf, rCoef, slash, subMx, tiles, whyConst, whyForm, whyHalf, whyNotSum, whyOver, whyTimes, yAt, type Inv, type Mod,
} from './core.ts';
import { whyDecide, whyProp } from './places.ts';

/** 表に入れる正の x：a がわり切れるものを、まん中あたりから n こまで。足りなければ、小さい数でおぎなう */
export function niceXs(a: Rat, n: number = 4): Rat[] {
  const k = Math.abs(a.n);
  const ds = Array.from({ length: Math.min(k, 30) }, (_, i) => i + 1).filter((d) => k % d === 0 && k / d <= 60);
  if (ds.length >= n) {
    const s = Math.max(0, Math.floor((ds.length - n) / 2));
    return ds.slice(s, s + n).map((d) => Q(d));
  }
  const more = [1, 2, 4, 3, 6, 8].filter((d) => !ds.includes(d));
  return [...ds, ...more.slice(0, n - ds.length)].sort((p, q) => p - q).map((d) => Q(d));
}

/* ================ isi：式を見て、反比例か ================ */

type Shape = 'inv' | 'prop' | 'num' | 'other';
interface Isi {
  k: 'isi';
  /** 打ったとおりの右辺 */
  s: string;
  form: 'y' | 'xy';
  shape: Shape;
  l: Inv | null;
  f: (x: Rat) => Rat;
}
function solveIsi(p: Isi): ReturnType<Mod<Isi>['solve']> {
  const { s, form, shape, l, f } = p,
    b = steps(),
    yes = shape === 'inv';
  const N = (q: Rat): string => nMx(q);
  const xs = yes ? niceXs(l!.a) : [1, 2, 3, 4].map((x) => Q(x)),
    ys = xs.map(f),
    ps = xs.map((x, i) => qmul(x, ys[i]));
  const all = [0, 1, 2, 3],
    T = new Boxes({ xs, ys, prod: true });
  const q0 = form === 'xy' ? eq('#b{x}#c{y}', s) : eq('#c{y}', s);
  b.start(q0, {
    label: '問題の式',
    goal: '反比例の式かどうかを決める',
    desc: '表をつくって、$x$ と $y$ の関係を調べてみる',
    fig: T.scene({ y: 'none', alt: `x が ${xs.map((x) => alt(N(x))).join('、')} の表。y は空らん` }),
  });
  if (form === 'xy')
    b.add(eq('#c{y}', invMx(l!)), {
      label: '「y＝」の形にする',
      goal: '$y$ を $x$ の式で表す',
      desc: `両辺を $x$ でわると、$y=${invMx(l!)}$`,
      why: whyOver(l!),
      quiz: chooseVal(`$xy=${s}$ を「$y=$」の形にすると？`, `$y=${invMx(l!)}$`, [
        [`$y=${nMx(l!.a)}x$`, '左辺は $x$ **かける** $y$。両辺を $x$ でわろう'],
        [`$y=${nMx(l!.a)}-x$`, '$xy$ は、たし算ではなく、かけ算だよ'],
        Math.abs(qnum(l!.a)) !== 1 && l!.a.d === 1 && [`$y=${l!.a.n < 0 ? '-' : ''}[x/${Math.abs(l!.a.n)}]$`, '$x$ でわるので、$x$ が分母にくるよ'],
      ]),
    });
  const y1 = ys[1];
  b.add([0, 1, 2].map((i) => ctr(`x=#b{${N(xs[i])}}" のとき "y=#c{${N(ys[i])}}`)), {
    label: '値を入れて、表をつくる',
    goal: '$x$ に数を入れて、$y$ を求めてみる',
    desc: `$x=${N(xs[3])}$ のときは、$y=${N(ys[3])}$`,
    fig: T.scene({ y: 'all', alt: `y は ${ys.map((y) => alt(N(y))).join('、')}` }),
    fresh: true,
    quiz: chooseVal(`$x=${N(xs[1])}$ のとき、$y$ の値は？`, `$y=${N(y1)}$`, [
      yes && [`$y=${N(qmul(l!.a, xs[1]))}$`, 'かけるのではなく、$x$ でわるよ'],
      yes && l!.a.n < 0 && [`$y=${N(qneg(y1))}$`, '前についている − を、わすれていないかな'],
      [`$y=${N(ys[0])}$`, `それは $x=${N(xs[0])}$ のときだよ`],
      [`$y=${N(ys[2])}$`, `それは $x=${N(xs[2])}$ のときだよ`],
    ]),
  });
  const q = N(ps[0]);
  b.add(ctr(yes ? `#b{x}×#c{y}=#d{${q}}` : `#b{x}×#c{y}" は "#e{${ps.slice(0, 3).map(N).join('," "')}}`), {
    label: 'xとyをかけてみる',
    goal: '$x×y$ が、いつも同じかどうかを調べる',
    desc: yes ? `どの列も、積が $#d{${q}}$ になっている` : '列によって、積がちがう',
    fig: T.scene({ y: 'all', prod: all, bad: yes ? [] : all, alt: yes ? `x×y は、どの列も ${alt(q)}` : `x×y は ${ps.map((v) => alt(N(v))).join('、')}` }),
    fresh: true,
    why: yes ? whyDecide() : shape === 'prop' ? whyProp() : whyNotSum(),
  });
  const face = shape === 'prop' ? '$y=ax$ の形なので、これは**比例**の式' : shape === 'num' ? '式の中に $x$ が無い。$x$ が変わっても、$y$ は同じまま' : '$y=[a/x]$ の形に、書きかえることができない';
  b.add(say(yes ? `$y=[#d{a}/x]$ の形で、$#d{a=${nMx(l!.a)}}$ → **反比例する**` : '$y=[a/x]$ の形ではない → **反比例しない**'), {
    label: '反比例かどうかを決める',
    goal: '式の形と、表の積をくらべて決める',
    desc: yes ? '分子が決まった数で、分母が $x$。表の積とも合っている' : face,
    fresh: true,
    why: whyForm(),
    quiz: choose('この式で、$y$ は $x$ に反比例する？', yes ? '反比例する' : '反比例しない', [
      [yes ? '反比例しない' : '反比例する', '$x×y$ は、いつも同じだったかな'],
      yes && l!.a.n < 0 ? ['$y$ が増えていくので、反比例しない', '増えていても、積が同じなら反比例だよ'] : null,
      !yes && shape === 'prop' && s.includes('[') ? ['分数の式なので、反比例する', '$x$ があるのは、分母かな。分子かな'] : null,
      !yes && qnum(ys[1]) < qnum(ys[0]) ? ['$y$ が減っていくので、反比例する', '減るだけでは、反比例とはいえないよ'] : null,
    ]),
  });
  if (yes) {
    const a = nMx(l!.a);
    b.add(ctr(`"比例定数 … "#d{${a}}`), {
      label: '比例定数を答える',
      goal: '式から、比例定数を読みとる',
      desc: l!.a.n < 0 ? `分数の前の − もふくめて、$${a}$ が比例定数` : '分子にある、変わらない数が比例定数',
      fresh: true,
      why: whyConst(l!),
      quiz: chooseVal('比例定数は、どれ？', `$${a}$`, [l!.a.n < 0 && [`$${nMx(qneg(l!.a))}$`, '分数の前についている − も、いっしょに見よう'], Math.abs(qnum(l!.a)) !== 1 && [`$${nMx(qdiv(Q(1), l!.a))}$`, '$y=[a/x]$ の $a$ は、分子の数だよ'], [`$${N(xs[1])}$`, `それは、表に入れた $x$ の値だよ`]]),
    });
  }
  const x5 = xs[3];
  return b.done({
    answer: yes ? `**反比例する**。比例定数は $${nMx(l!.a)}$` : '**反比例しない**',
    check: yes
      ? `$x=${N(x5)}$ のとき $y=${N(ys[3])}$。$x×y=${N(x5)}×${pOf({ dec: false }, ys[3])}=${nMx(l!.a)}$ で、比例定数と同じ！`
      : `もし反比例なら、$x$ が $1$ から $2$ へ2倍になると、$y$ は半分になるはず。$${N(ys[0])}$ から $${N(ys[1])}$ なので、ちがう！`,
    doneGoal: '反比例かどうかが分かった！',
  });
}
function shapeOf(e: E): { shape: Shape; a: Rat; f: (x: Rat) => Rat } {
  const f = (x: Rat): Rat => evalQ(e, { x });
  if (!varsOf(e).length) return { shape: 'num', a: Q0, f };
  const t = [1, 2, 3, 5, 7].map((x) => Q(x));
  let ys: Rat[];
  try {
    ys = [...t, Q(4), Q(6)].map(f);
  } catch {
    throw new UserError('x に 1、2、3 などを入れたときに、計算できない式です。y＝12/x のような形で入れてください');
  }
  const same = (g: (x: Rat, y: Rat) => Rat): boolean => t.every((x, i) => qeq(g(x, ys[i]), g(t[0], ys[0])));
  if (ys[0].n && same((x, y) => qmul(x, y))) return { shape: 'inv', a: ys[0], f };
  if (ys[0].n && same((x, y) => qdiv(y, x))) return { shape: 'prop', a: ys[0], f };
  return { shape: same((_, y) => y) ? 'num' : 'other', a: Q0, f };
}
export const isiMod: Mod<Isi> = {
  kind: {
    k: 'isi',
    name: '式を見て反比例か',
    group: '反比例の式',
    sub: 'y＝12/x・xy＝12 など',
    form: '{a} {0}',
    f: [{ name: '右の式', keys: ['frac', 'x', 'sq'], size: 'l' }],
    o: [{ name: '左辺', items: [{ v: 'y', t: 'y＝' }, { v: 'xy', t: 'xy＝' }] }],
    ex: [vals('isi', ['[12/x]'], ['y']), vals('isi', ['[x/6]'], ['y']), vals('isi', ['18'], ['xy']), vals('isi', ['10-x'], ['y']), vals('isi', ['-[8/x]'], ['y'])],
    note: '分数は「分数」のキーで。$xy=$ のときは、右に数だけを入れる',
  },
  read(v) {
    const form = rOpt(v, 0, ['y', 'xy']);
    if (form === 'xy') {
      const l = rCoef(v.f[0], '右の数', 500, 6);
      return { k: 'isi', s: nMx(l.a, l.dec), form, shape: 'inv', l: inv(l.a), f: (x) => yAt(l, x) };
    }
    const e = rExpr(v.f[0], '右の式', { vars: 'x' }),
      s = nodesStr(v.f[0]);
    if (mWidth(mx(s)) > 9) throw new UserError('式が長すぎます。y＝12/x のような、短い式にしてください');
    const { shape, a, f } = shapeOf(e);
    [1, 2, 3, 4].forEach((x) => checkSize('y の値', f(Q(x)), 2000, 60));
    if (shape === 'inv') checkSize('比例定数', a, 500, 6);
    return { k: 'isi', s, form, shape, l: shape === 'inv' ? inv(a) : null, f };
  },
  text: (p) => `${p.form}＝${flat(p.s)} は、反比例の式？`,
  ask: (p) => ({ text: `次の式で、$y$ は $x$ に反比例するといえるかな。いえるなら、比例定数も答えよう。`, lines: [p.form === 'xy' ? ctr(`x y=${p.s}`) : ctr(`y=${p.s}`)] }),
  start: () => '反比例の式かどうかを決める',
  solve: solveIsi,
};

/* ================ tc：表から比例定数 ================ */

interface Tc {
  k: 'tc';
  l: Inv;
  xs: Rat[];
}
function solveTc(p: Tc): ReturnType<Mod<Tc>['solve']> {
  const { l, xs } = p,
    b = steps(),
    ys = xs.map((x) => yAt(l, x)),
    n = xs.length;
  const N = (q: Rat): string => nOf(l, q),
    P = (q: Rat): string => pOf(l, q);
  /* はじめに計算する列：かけ算がらくな列 */
  const i0 = xs.findIndex((x, i) => x.d === 1 && ys[i].d === 1),
    k = i0 < 0 ? 0 : i0,
    rest = xs.map((_, i) => i).filter((i) => i !== k);
  const T = new Boxes({ xs, ys, dec: l.dec, prod: true });
  const A = N(l.a);
  b.start(ctr('y=[#d{a}/x]'), {
    label: '反比例の表',
    goal: '表から、比例定数を求める',
    desc: '$y$ は $x$ に反比例している。式は $y=[a/x]$ の形になる',
    fig: T.scene({ y: 'all', alt: `x は ${xs.map((x) => alt(N(x))).join('、')}、y は ${ys.map((y) => alt(N(y))).join('、')} の表` }),
  });
  b.add(ctr(`#d{a}=#b{x}×#c{y}`), {
    label: '調べる計算を決める',
    goal: '反比例の表で、いつも同じ数になるものを思い出す',
    desc: '$y=[a/x]$ は $xy=a$ と同じこと。だから、上の段と下の段を**かける**',
    fresh: true,
    why: whyTimes(l),
    quiz: choose('反比例の比例定数は、どう計算する？', '$x×y$', [
      ['$y÷x$', 'それは比例のとき。反比例では、何がいつも同じだったかな'],
      ['となりあう $y$ の差', '反比例では、$y$ の変わり方は、だんだん小さくなるよ'],
      ['$x+y$', '長方形の広さを思い出そう。よことたてを、どうする？'],
    ]),
  });
  b.add(ctr(`#b{${P(xs[k])}}×#c{${P(ys[k])}}=#d{${A}}`), {
    label: '1つの列で計算する',
    goal: '1つの列で $x×y$ を計算して、$a$ を求める',
    desc: `$x=${N(xs[k])}$ の列では、$y=${N(ys[k])}$。積は $#d{${A}}$`,
    fig: T.scene({ y: 'all', prod: [k], pick: { [k]: 'd' as Pen }, alt: `x＝${alt(N(xs[k]))} の列の積は ${alt(A)}` }),
    fresh: true,
    quiz: chooseVal('比例定数は、どれ？', `$${A}$`, [
      [`$${N(qdiv(ys[k], xs[k]))}$`, '$y÷x$ を計算していないかな。反比例では、かけ算だよ'],
      l.a.n < 0 && [`$${N(qneg(l.a))}$`, 'ちがう符号の数をかけると、答えの符号は？'],
      n > 1 && [`$${N(Q(ys[1].n * ys[0].d - ys[0].n * ys[1].d, ys[0].d * ys[1].d))}$`, 'となりの $y$ との差ではないよ。1つの列の、$x$ と $y$ を見よう'],
      [`$${N(Q(xs[k].n * ys[k].d + ys[k].n * xs[k].d, xs[k].d * ys[k].d))}$`, 'たすのではなく、かけるよ'],
    ]),
  });
  b.add(rest.slice(0, 2).map((i) => ctr(`#b{${P(xs[i])}}×#c{${P(ys[i])}}=#d{${A}}`)), {
    label: 'ほかの列でも、たしかめる',
    goal: 'どの列でも同じ数になることを、たしかめる',
    desc: `どの列も $#d{${A}}$ になった。1つの列だけで求めてよいことが分かる`,
    fig: T.scene({ y: 'all', prod: xs.map((_, i) => i), alt: `どの列の積も ${alt(A)}` }),
    fresh: true,
    why: whyConst(l),
  });
  b.add(eq('y', invPen(l)), {
    label: '式に書く',
    goal: '求めた $a$ を、$y=[a/x]$ に入れる',
    desc: `$a=#d{${A}}$ だから、$y=${invPen(l)}$`,
    fresh: true,
    why: whyHalf(l),
    quiz: formQuiz(l),
  });
  const last = rest[rest.length - 1] ?? k;
  return b.done({
    answer: `比例定数は $${A}$。式は $y=${invMx(l)}$`,
    check: `式に $x=${N(xs[last])}$ を入れると、$y=${nMx(l.a, l.dec)}÷${P(xs[last])}=${N(ys[last])}$。表と同じ！`,
    doneGoal: '表から、比例定数と式が分かった！',
  });
}
export const tcMod: Mod<Tc> = {
  kind: {
    k: 'tc',
    name: '表から比例定数',
    group: '反比例の式',
    sub: '上の段×下の段',
    form: '反比例の表\n$x$ の段 {0}\n$y$ の段 {1}',
    f: [
      { name: 'x の段', keys: [',', 'frac'], ops: '-.', size: 'full' },
      { name: 'y の段', keys: [',', 'frac'], ops: '-.', size: 'full' },
    ],
    ex: [vals('tc', ['1,2,3,4', '12,6,4,3']), vals('tc', ['2,4,6,8', '12,6,4,3']), vals('tc', ['1,2,3,6', '-6,-3,-2,-1']), vals('tc', ['-4,-2,2,4', '-5,-10,10,5'])],
    note: '数は「,」でくぎる。反比例かどうか分からない表は「表を見て見分ける」へ',
  },
  read(v) {
    const { xs, ys } = readRows(v.f[0], v.f[1], 2);
    if (xs.some((x) => !x.n)) throw new UserError('反比例では、x＝0 のときの y の値はありません。x の 0 を消してください');
    if (ys.some((y) => !y.n)) throw new UserError('反比例では、y が 0 になることはありません。y の値を見直してください');
    const a = qmul(xs[0], ys[0]);
    const i = xs.findIndex((x, j) => !qeq(qmul(x, ys[j]), a));
    if (i > 0) throw new UserError(`x×y が、1つめの列は ${flat(nMx(a))}、${i + 1}つめの列は ${flat(nMx(qmul(xs[i], ys[i])))} で、同じになりません。反比例の表ではないようです。「表を見て見分ける」の型で調べてください`);
    checkSize('比例定数', a, 3000, 12);
    return { k: 'tc', l: inv(a, isDec(v.f[0], v.f[1])), xs };
  },
  text: (p) => `x が ${p.xs.slice(0, 4).map((x) => flat(nOf(p.l, x))).join('、')} の反比例の表`,
  ask: (p) => ({
    text: '下の表で、$y$ は $x$ に反比例している。比例定数を答えて、$y$ を $x$ の式で表そう。',
    lines: [ctr(`x" … "${p.xs.map((x) => nOf(p.l, x)).join('", "')}`), ctr(`y" … "${p.xs.map((x) => nOf(p.l, yAt(p.l, x))).join('", "')}`)],
  }),
  start: () => '表から、比例定数を求める',
  solve: solveTc,
};
/** 表の2段を読む（judge でも使う） */
export function readRows(a: Parameters<typeof rList>[0], b: Parameters<typeof rList>[0], min: number): { xs: Rat[]; ys: Rat[] } {
  const o = { minLen: min, maxLen: 6 },
    xs = rList(a, 'x の段', o),
    ys = rList(b, 'y の段', o);
  if (xs.length !== ys.length) throw new UserError(`x は ${xs.length} 個、y は ${ys.length} 個あります。同じ個数にしてください`);
  [...xs, ...ys].forEach((q) => checkSize('表の数', q, 1000, 10));
  if (new Set(xs.map((q) => `${q.n}/${q.d}`)).size !== xs.length) throw new UserError('x に同じ数が2回あります。ちがう数をならべてください');
  return { xs, ys };
}

/* ================ val：値を入れて計算 ================ */

interface Val {
  k: 'val';
  l: Inv;
  want: 'x' | 'y';
  /** 分かっている値 */
  q: Rat;
}
/** 「x の箱 × y の箱 ＝ a の箱」と、その下の長方形。a の箱だけは、いつも決まっている */
function prodFig(l: Inv, x: Rat | null, y: Rat | null, o: { hot?: 'x' | 'y'; alt: string }): Scene {
  const N = (q: Rat): string => slash(nOf(l, q));
  const els: El[] = [];
  const box = (id: string, X: number, v: string | null, name: string, pen: Pen, on: boolean): void => {
    els.push(boxAt(`p${id}`, X, 24, 74, 42, { pen: v ? pen : 'g', fill: v ? (on ? 0.26 : 0.16) : 0.05, w: v ? 2 : 1.4 }), txt(`p${id}-v`, at(X + 37, 45), v ?? '？', { pen: v ? pen : 'g', bold: true, size: 19 }), txt(`p${id}-n`, at(X + 37, 11), name, { pen, bold: true, size: 16 }));
  };
  box('x', 16, x && N(x), 'x', 'b', o.hot === 'x');
  box('y', 126, y && N(y), 'y', 'c', o.hot === 'y');
  box('a', 238, N(l.a), '"比例定数"', 'd', true);
  els.push(txt('p-m', at(108, 45), '×', { size: 19, bold: true }), txt('p-e', at(219, 45), '=', { size: 19, bold: true }));
  /* 長方形：分かっている辺から、もう1つの辺が決まる */
  const kx = x ?? (y && qdiv(l.a, y)),
    ky = y ?? (x && qdiv(l.a, x));
  const H = 196;
  if (kx && ky && kx.n > 0 && ky.n > 0) {
    const s = Math.min(190 / qnum(kx), 84 / qnum(ky)),
      w = Math.min(230, Math.max(30, qnum(kx) * s)),
      h = Math.min(88, Math.max(26, qnum(ky) * s)),
      X = 60,
      B = 172;
    const done = !!(x && y);
    els.push(boxAt('pr', X, B - h, w, h, { pen: 'd', fill: done ? 0.24 : 0.14, w: 2, dash: !done, enter: 'fade' }));
    if (done && kx.d === 1 && ky.d === 1 && kx.n * ky.n <= 72 && w / kx.n > 4 && h / ky.n > 4 && kx.n * ky.n > 1) els.push(tiles('pt', X, B - h, w, h, kx.n, ky.n));
    els.push(txt('pr-x', at(X + w / 2, B + 13), x ? N(x) : '？', { pen: x ? 'b' : 'g', bold: true, size: 16 }), txt('pr-y', at(X - 8, B - h / 2), y ? N(y) : '？', { pen: y ? 'c' : 'g', bold: true, size: 16, anchor: 'r' }));
    els.push(w > 60 ? txt('pr-a', at(X + w / 2, B - h / 2), `"広さ "${N(l.a)}`, { pen: 'd', bold: true, size: 14, box: true }) : txt('pr-a', at(X + w + 8, B - h / 2), `"広さ "${N(l.a)}`, { pen: 'd', bold: true, size: 14, anchor: 'l' }));
  } else if (l.a.n < 0 || (x && x.n < 0) || (y && y.n < 0)) {
    els.push(txt('ps', at(163, 112), l.a.n < 0 ? '"積が負の数 → "x"と"y"は、ちがう符号"' : '"積が正の数 → "x"と"y"は、同じ符号"', { size: 14, bold: true, pen: 'd' }), txt('ps2', at(163, 144), l.a.n < 0 ? '"（＋）×（−）＝（−）　（−）×（＋）＝（−）"' : '"（＋）×（＋）＝（＋）　（−）×（−）＝（＋）"', { size: 12.5, pen: 'g' }));
  }
  return paper(els, H, o.alt);
}
function solveVal(p: Val): ReturnType<Mod<Val>['solve']> {
  const { l, want, q } = p,
    b = steps(),
    r = qdiv(l.a, q);
  const N = (v: Rat): string => nOf(l, v),
    P = (v: Rat): string => pOf(l, v);
  const A = N(l.a),
    qs = N(q),
    rs = N(r);
  b.start(eq('y', invPen(l)), {
    label: '問題の式',
    goal: want === 'y' ? `$x=${qs}$ のときの $y$ の値を求める` : `$y=${qs}$ となる $x$ の値を求める`,
    desc: `$x×y$ は、いつも $#d{${A}}$。分かっている数を入れて、もう1つを求める`,
    fig: prodFig(l, null, null, { alt: `x の箱かける y の箱は、いつも ${alt(A)}` }),
  });
  const bad: [Rat, string][] = [
    [qmul(l.a, q), 'かけるのではなく、わるよ。長方形の広さを、1つの辺でわろう'],
    /* どちらも正の数のときに − をつけるまちがいは、起こりにくいので出さない */
    [l.a.n < 0 || q.n < 0 ? qneg(r) : Q0, '符号をたしかめよう。同じ符号なら ＋、ちがう符号なら −'],
    [qdiv(q, l.a), `わる向きが逆だよ。$${A}$ を $${qs}$ でわろう`],
    [Q(l.a.n * q.d - q.n * l.a.d, l.a.d * q.d), 'ひくのではなく、わるよ'],
  ];
  const wrong = bad.filter(([w]) => w.d <= 60 && w.n !== 0).map(([w, t]) => [`$${want}=${N(w)}$`, t] as [string, string]);
  const inv1 = !l.dec && q.d !== 1;
  if (want === 'y') {
    const fig1 = prodFig(l, q, null, { hot: 'x', alt: `x は ${alt(qs)}。y はまだ分からない` }),
      fig2 = prodFig(l, q, r, { hot: 'y', alt: `x は ${alt(qs)}、y は ${alt(rs)}` });
    b.add(eq('y', `#d{${A}}÷#b{${P(q)}}`), {
      label: 'xに値を入れる',
      goal: '式の $x$ を、分かっている数に置きかえる',
      desc: `$${invMx(l)}$ は「$${A}÷x$」のこと。$x$ の所に $#b{${qs}}$ を入れる`,
      fig: fig1,
      why: whyFill(l, q),
      quiz: chooseVal(`$x=${qs}$ を入れると、どの計算になる？`, `$${A}÷${P(q)}$`, [
        [`$${A}×${P(q)}$`, '$x$ は分母にあるよ。分数の線は「わる」のしるし'],
        [`$${P(q)}÷${P(l.a)}$`, '分子が、わられる数だよ'],
        [`$${A}-${P(q)}$`, '分数の線は、ひき算ではないよ'],
      ]),
    });
    b.group({ label: '計算する', goal: 'わり算をして、$y$ の値を出す', desc: `$${A}÷${P(q)}=#c{${rs}}$`, quiz: chooseVal('計算すると、$y$ の値は？', `$y=${rs}$`, wrong) });
    if (inv1) b.step(eq('y', `#d{${A}}×#b{${pOf(l, qdiv(Q(1), q))}}`), { label: '逆数をかける', desc: `$${qs}$ でわることは、$${N(qdiv(Q(1), q))}$ をかけることと同じ` });
    b.step(eq('y', `#c{${rs}}`), { label: 'y の値', desc: `${signWord(l.a, q)}$y=#c{${rs}}$`, fig: fig2 });
  } else {
    b.group({
      label: 'yに値を入れる',
      goal: '分かっている $y$ の値を、式に入れる',
      desc: `$y=#c{${qs}}$ を入れると、$x×${P(q)}=${A}$`,
      quiz: chooseVal(`$y=${qs}$ を入れると、正しいのは？`, `$x×${P(q)}=${A}$`, [
        [`$x÷${P(q)}=${A}$`, '$x×y$ が比例定数になるよ'],
        [`$${P(q)}×${P(l.a)}=x$`, `$${A}$ は、積のほう。$x$ と $y$ をかけると、$${A}$ になるよ`],
        [`$x+${P(q)}=${A}$`, 'たし算ではなく、かけ算だよ'],
      ]),
    });
    if (q.d === 1 || l.dec) b.step(eq(`#c{${qs}}`, invPen(l)), { label: 'yを置きかえる', desc: `式の $y$ の所に $#c{${qs}}$ を入れる`, fig: prodFig(l, null, q, { hot: 'y', alt: `y は ${alt(qs)}。x はまだ分からない` }) });
    b.step(eq(`#b{x}×#c{${P(q)}}`, `#d{${A}}`), { label: 'かけ算の形にする', desc: '$xy=a$ の形で考えると、分母の $x$ がなくなって、分かりやすい', why: whyTimes(l, q), ...(q.d === 1 || l.dec ? {} : { fig: prodFig(l, null, q, { hot: 'y', alt: `y は ${alt(qs)}。x はまだ分からない` }) }) });
    b.group({ label: 'xを求める', goal: `$x$ だけを左に残す`, desc: `両辺を $${qs}$ でわる。$x=${A}÷${P(q)}=#b{${rs}}$`, quiz: chooseVal('$x$ の値は、どれ？', `$x=${rs}$`, wrong) });
    b.step(eq('#b{x}', `#d{${A}}÷#c{${P(q)}}`), { label: '両辺を、同じ数でわる', desc: `$x$ にかかっている $${qs}$ で、両辺をわる`, badge: `÷${P(q)}`, why: whyFill(l, q, 'x') });
    if (inv1) b.step(eq('#b{x}', `#d{${A}}×#c{${pOf(l, qdiv(Q(1), q))}}`), { label: '逆数をかける', desc: `$${qs}$ でわることは、$${N(qdiv(Q(1), q))}$ をかけることと同じ` });
    b.step(eq('#b{x}', `#b{${rs}}`), { label: 'x の値', desc: `${signWord(l.a, q)}$x=#b{${rs}}$`, fig: prodFig(l, r, q, { hot: 'x', alt: `x は ${alt(rs)}、y は ${alt(qs)}` }) });
  }
  const [x, y] = want === 'y' ? [q, r] : [r, q];
  return b.done({ answer: `$${want}=${rs}$`, check: `$x×y$ を計算すると、$${P(x)}×${P(y)}=${A}$。比例定数と同じ！`, doneGoal: `$${want}$ の値が分かった！` });
}
const signWord = (a: Rat, q: Rat): string => (a.n > 0 && q.n > 0 ? '' : a.n < 0 === q.n < 0 ? '同じ符号の数でわると、答えは正の数。' : 'ちがう符号の数でわると、答えは負の数。');
function whyFill(l: Inv, q: Rat, want: 'x' | 'y' = 'y'): ReturnType<typeof why> {
  const p = inv(qabs(l.a), l.dec),
    x = qabs(q),
    y = qdiv(p.a, x);
  const [X, Y] = want === 'y' ? [x, y] : [y, x];
  return why('なぜ、わり算で求まるの？', `$x×y$ が $#d{${nOf(l, l.a)}}$ と決まっている。だから、一方が分かれば、わり算でもう一方が出る。`, [
    { fig: prodFig(p, want === 'y' ? X : null, want === 'y' ? null : Y, { alt: `広さ ${alt(nOf(p, p.a))} の長方形。1つの辺が ${alt(nOf(p, x))}` }), note: `広さ $${nOf(p, p.a)}$ の長方形で、1つの辺が $${nOf(p, x)}$。もう1つの辺は $${nOf(p, p.a)}÷${nOf(p, x)}$` },
    ...(l.a.n < 0 || q.n < 0 ? [{ text: '負の数があるときは、数の部分をこの図のように求めて、あとから符号を決めればよい。' }] : []),
  ], `わる順番に気をつけよう。比例定数 $${nOf(l, l.a)}$ のほうを、分かっている数で**わる**。`);
}
export const valMod: Mod<Val> = {
  kind: {
    k: 'val',
    name: '値を入れて計算',
    group: '反比例の式',
    sub: 'xからy、yからx',
    form: '比例定数が {0} の反比例\n{a} {1} のときは？',
    f: [
      { name: '比例定数', keys: ['frac'], ops: '-.', size: 'm' },
      { name: '分かっている値', keys: ['frac'], ops: '-.', size: 's' },
    ],
    o: [{ name: '分かっているほう', items: [{ v: 'x', t: 'x＝' }, { v: 'y', t: 'y＝' }] }],
    ex: [vals('val', [12, 3], ['x']), vals('val', [-18, -6], ['x']), vals('val', [20, 5], ['y']), vals('val', [6, '[3/2]'], ['x'])],
    note: '$y=[12/x]$ なら、比例定数は $12$',
  },
  read(v) {
    const l = rCoef(v.f[0]),
      g = rOpt(v, 0, ['x', 'y']),
      q = rNum(v.f[1], '分かっている値');
    if (!q.n) throw new UserError(g === 'x' ? 'x＝0 のときは、0 でわることになるので、反比例では y の値がありません。0 でない数にしてください' : '反比例では、y が 0 になることはありません。0 でない数にしてください');
    checkSize('分かっている値', q, 1000, 10);
    if (qdiv(l.a, q).d > 60) throw new UserError('答えが、こまかい分数になります。もう少しきりのよい数にしてください');
    return { k: 'val', l: { a: l.a, dec: l.dec || isDec(v.f[1]) }, want: g === 'x' ? 'y' : 'x', q };
  },
  text: (p) => `${flatInv(p.l)} で、${p.want === 'y' ? 'x' : 'y'}＝${flat(nOf(p.l, p.q))} のときの ${p.want}`,
  ask: (p) => ({ text: p.want === 'y' ? `$y=${invMx(p.l)}$ で、$x=${nOf(p.l, p.q)}$ のときの $y$ の値を求めよう。` : `$y=${invMx(p.l)}$ で、$y=${nOf(p.l, p.q)}$ となる $x$ の値を求めよう。` }),
  start: (p) => (p.want === 'y' ? `$x=${nOf(p.l, p.q)}$ のときの $y$ の値を求める` : `$y=${nOf(p.l, p.q)}$ となる $x$ の値を求める`),
  solve: solveVal,
};

/* ================ chg：何倍になるか ================ */

interface Chg {
  k: 'chg';
  l: Inv;
  m: number;
  /** t：m 倍、d：1/m 倍 */
  how: 't' | 'd';
}
function solveChg(p: Chg): ReturnType<Mod<Chg>['solve']> {
  const { l, m, how } = p,
    b = steps(),
    t = how === 't';
  const N = (q: Rat | number): string => nOf(l, q);
  /* 2つの出発点 d と e。どちらも、m 倍した先まで、できるだけ整数になるように */
  const okAt = (d: number): boolean => qdiv(l.a, Q(d * m)).d === 1;
  const ds = [1, 2, 3, 4, 5, 6].filter(okAt),
    d = ds[0] ?? 1,
    e = ds.find((x) => x !== d && x !== d * m) ?? (m === 2 ? d * 3 : d * 2);
  const xs = [...new Set([d, d * m, e, e * m])].sort((p, q) => p - q).map((x) => Q(x)),
    ys = xs.map((x) => yAt(l, x));
  const ix = (x: number): number => xs.findIndex((q) => q.n === x);
  const go = (s: number): [number, number] => (t ? [ix(s), ix(s * m)] : [ix(s * m), ix(s)]);
  const [i0, i1] = go(d),
    [j0, j1] = go(e);
  const kx = t ? `×${m}` : `×[1/${m}]`,
    ky = t ? `×[1/${m}]` : `×${m}`,
    wx = t ? `$${m}$ 倍` : `$[1/${m}]$ 倍`,
    wy = t ? `$[1/${m}]$ 倍` : `$${m}$ 倍`;
  const T = new Boxes({ xs, ys, dec: l.dec, hops: 1, tall: true, prod: true });
  const X0 = N(xs[i0]),
    X1 = N(xs[i1]),
    Y0 = N(ys[i0]),
    Y1 = N(ys[i1]);
  const arrows = (a: number, c: number): ReturnType<typeof hop>[] => [hop('x', a, c, slash(kx)), hop('y', a, c, ky)];
  b.start(eq('y', invPen(l)), {
    label: '問題の式',
    goal: `$x$ が ${wx}のとき、$y$ が何倍になるかを調べる`,
    desc: `$y$ は、$#d{${N(l.a)}}$ を $x$ でわった数`,
    fig: T.scene({ y: 'none', alt: 'x だけが入った表' }),
  });
  b.group({
    label: '2つのxで計算する',
    goal: `もとの $x$ と、${wx}した $x$ で、$y$ を求める`,
    desc: `$x=${X0}$ のとき $y=${Y0}$、$x=${X1}$ のとき $y=${Y1}$`,
    quiz: chooseVal(`$x=${X1}$ のとき、$y$ の値は？`, `$y=${Y1}$`, [
      [`$y=${N(qmul(ys[i0], t ? Q(m) : Q(1, m)))}$`, `$${N(l.a)}÷${X1}$ を計算してみよう`],
      [`$y=${N(qmul(l.a, xs[i1]))}$`, 'かけるのではなく、わるよ'],
      l.a.n < 0 && [`$y=${N(qneg(ys[i1]))}$`, '比例定数の − を、わすれていないかな'],
    ]),
  });
  b.step(eq('y', `${subMx(l, xs[i0])}=#c{${Y0}}`), { label: 'もとの x', desc: `まず、$x=${X0}$ を入れる`, fig: T.scene({ y: [i0], pick: { [i0]: 'b' }, alt: `x＝${X0} のとき y＝${alt(Y0)}` }) });
  b.step(eq('y', `${subMx(l, xs[i1])}=#c{${Y1}}`), { label: t ? `${m}倍した x` : `${m}分の1にした x`, desc: `$${X0}$ の ${wx}は $${X1}$。$x=${X1}$ を入れる`, fig: T.scene({ y: [i0, i1], hops: arrows(i0, i1).slice(0, 1), pick: { [i1]: 'b' }, alt: `x＝${X1} のとき y＝${alt(Y1)}` }), fresh: true });
  b.add(ctr(`#c{${Y1}}÷#c{${pOf(l, ys[i0])}}=${t ? `[1/${m}]` : m}`), {
    label: 'yが何倍かを求める',
    goal: '$y$ どうしをくらべる',
    desc: `$y$ は $${Y0}$ から $${Y1}$ になった。これは ${wy}`,
    fig: T.scene({ y: [i0, i1], hops: arrows(i0, i1), alt: `x が ${alt(slash(kx.slice(1)))}倍になると、y は ${alt(slash(ky.slice(1)))}倍` }),
    fresh: true,
    why: whyHalf(l, { m, back: !t }),
    quiz: chooseVal(`$x$ が ${wx}になると、$y$ は？`, `${wy}になる`, [
      [`${wx}になる`, `$${Y0}$ と $${Y1}$ をくらべよう。それは比例のときだよ`],
      [t ? `$${m}$ 減る` : `$${m}$ 増える`, '「いくつ変わったか」ではなく「何倍か」を見よう'],
      [`$-${m}$ 倍になる`, `$${Y0}$ に何をかけると、$${Y1}$ になるかな`],
    ]),
  });
  const both = [i0, i1, j0, j1].map((i) => i);
  b.add(ctr(`#c{${N(ys[j1])}}÷#c{${pOf(l, ys[j0])}}=${t ? `[1/${m}]` : m}`), {
    label: 'ほかのxでも、同じか見る',
    goal: 'どこから始めても同じかを、たしかめる',
    desc: `$x=${N(xs[j0])}$ から始めて、${wx}の $x=${N(xs[j1])}$ とくらべても、$y$ は ${wy}`,
    fig: T.scene({ y: both, hops: arrows(j0, j1), pick: { [j1]: 'b' }, alt: `x が ${N(xs[j0])} から ${N(xs[j1])} になったときも、y は同じ倍になる` }),
    fresh: true,
  });
  b.add(ctr(`#b{x}×#c{y}=#d{${N(l.a)}}`), {
    label: 'わけを、積で見る',
    goal: `なぜ ${wy}になるのかを、$x×y$ で考える`,
    desc: `$x$ が ${wx}になっても積が変わらないように、$y$ は ${wy}になる`,
    fig: T.scene({ y: 'all', prod: xs.map((_, i) => i), alt: `x×y は、どの列も ${alt(N(l.a))}` }),
    fresh: true,
    why: whyConst(l),
  });
  return b.done({
    answer: `$y$ は ${wy}になる`,
    check: `${t ? `$${m}$ 倍と $[1/${m}]$ 倍` : `$[1/${m}]$ 倍と $${m}$ 倍`}をかけると $${m}×[1/${m}]=1$。積 $x×y$ が変わらないので、合っている！`,
    doneGoal: '何倍になるかが分かった！',
  });
}
export const chgMod: Mod<Chg> = {
  kind: {
    k: 'chg',
    name: 'yが何倍になるか',
    group: '反比例の式',
    sub: 'xが2倍・1/3倍のとき',
    form: '比例定数が {0} の反比例で、\n$x$ が {1} {a} と、$y$ は？',
    f: [
      { name: '比例定数', keys: ['frac'], ops: '-.', size: 'm' },
      { name: '何倍', ops: '', size: 's' },
    ],
    o: [{ name: '変わり方', items: [{ v: 't', t: '倍になる' }, { v: 'd', t: '分の1になる' }] }],
    ex: [vals('chg', [12, 2], ['t']), vals('chg', [18, 3], ['t']), vals('chg', [24, 2], ['d']), vals('chg', [-12, 3], ['t'])],
  },
  read(v) {
    const l = rCoef(v.f[0], '比例定数', 500, 4),
      m = rNum(v.f[1], '何倍', { pos: true });
    if (m.d !== 1 || m.n < 2 || m.n > 6) throw new UserError('何倍（何分の1）かは、2 から 6 までの整数にしてください');
    return { k: 'chg', l, m: m.n, how: rOpt(v, 0, ['t', 'd']) };
  },
  text: (p) => `${flatInv(p.l)} で、xが${p.how === 't' ? `${p.m}倍` : `${p.m}分の1`}になると？`,
  ask: (p) => ({ text: `$y=${invMx(p.l)}$ で、$x$ の値が $${p.how === 't' ? p.m : `[1/${p.m}]`}$ 倍になると、$y$ の値は何倍になるかな。` }),
  start: () => '$y$ が何倍になるかを求める',
  solve: solveChg,
};
