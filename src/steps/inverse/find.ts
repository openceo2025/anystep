/* 反比例の式を求める。
 *   pair … 1組の x、y の値から（求めた式で、ほかの値も計算する）
 *   read … グラフから（方眼の交点を1つ読む）
 *   tbl  … 反比例の表をうめる（負の x・x＝0 もふくむ）
 *   area … グラフの上の点と軸でつくる長方形（三角形）の面積から、比例定数を求める
 * どの図でも、点と原点でつくる紫の長方形の広さが、比例定数の大きさ。点を動かしても、広さは変わらない。 */
import { Q, Q1, qdecPlaces, qdiv, qeq, qmul, qneg, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { FuncFig } from '../../figure/funcfig.ts';
import { Plane } from '../../figure/graph.ts';
import { nameCurve } from '../../figure/planefit.ts';
import { dotp, seg, txt, type El, type P2, type Scene } from '../../figure/scene.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { ctr, eq, say } from '../../kit/line.ts';
import type { Why } from '../../kit/theme.ts';
import { rList, rNum, rOpt, vals } from '../../kit/vals.ts';
import { chooseVal } from '../../kit/value.ts';
import { nMx, qnum } from '../../math/num.ts';
import {
  alt, altInv, checkSize, findA, flat, fOf, inv, invMx, invPen, invPlane, isDec, listJa, named, nOf, pOf, ptMx, readOne, rectOn, subLine, whyConst, whyHalf, whyMul, whySign, whySmooth, whyTimes, whyTwo, whyZero, writeForm, yAt, type Inv, type Mod, withSign
} from './core.ts';
import { placeWord } from './graph.ts';

/* ================ pair ================ */

interface Pair {
  k: 'pair';
  l: Inv;
  x0: Rat;
  /** さらに求めるもの：e 無し、x「x＝□ のときの y」、y「y＝□ のときの x」 */
  want: 'e' | 'x' | 'y';
  q: Rat;
}
function solvePair(p: Pair): ReturnType<Mod<Pair>['solve']> {
  const { l, x0, want, q } = p,
    b = steps(),
    N = (v: Rat | number): string => nOf(l, v),
    P = (v: Rat | number): string => pOf(l, v),
    y0 = yAt(l, x0);
  const x1 = want === 'x' ? q : want === 'y' ? qdiv(l.a, q) : null,
    y1 = x1 && yAt(l, x1);
  const p0: P2 = [qnum(x0), qnum(y0)],
    p1: P2 | null = x1 && [qnum(x1), qnum(y1!)];
  const g = invPlane(p1 ? [p0, p1] : [p0], { least: 10, leastY: 10 });
  const curve = g.hyper('f', qnum(l.a)),
    faint = curve.map((e) => ({ ...e, o: 0.45 }));
  const A = N(l.a);
  const first = named(g, 'P', x0, y0, { dec: l.dec }),
    onCurve = named(g, 'P', x0, y0, { avoid: curve, dec: l.dec });
  /* 2つめの点の座標は、あとから出る。式の名前は、その場所もよけておく */
  const second = x1 ? named(g, 'S', x1, y1!, { avoid: [...curve, ...onCurve], pen: 'c', dec: l.dec }) : [];
  const name = nameCurve(g, 'nm', curve, `y=${invPen(l)}`, { avoid: [...onCurve, ...second] });
  b.start(eq('y', '[#d{a}/x]'), {
    label: '反比例の式の形',
    goal: want === 'e' ? '$y$ を $x$ の式で表す' : want === 'x' ? '式を求めて、$y$ の値を計算する' : '式を求めて、$x$ の値を計算する',
    desc: '「$y$ は $x$ に反比例する」とあるので、式は $y=[a/x]$ とおける。分からないのは $a$ だけ',
    fig: g.scene(first, `点 (${alt(N(x0))}, ${alt(N(y0))}) だけをかいた座標平面`),
    why: why('なぜ、y＝a/xとおけるの？', '反比例は「$x$ と $y$ の積」が、いつも同じ関係。その積を、まだ分からない数 $a$ とおく。', [{ lines: [eq('#b{x}×#c{y}', '#d{a}'), eq('#c{y}', '[#d{a}/#b{x}]')], note: '両辺を $x$ でわると、$y=[a/x]$ の形になる' }], '問題の文が「**比例**する」なら $y=ax$、「**反比例**する」なら $y=[a/x]$。はじめに、よく見よう。'),
  });
  const rect0 = rectOn(g, 'r', p0);
  findA(b, l, x0, {
    figMul: g.scene([...rect0, ...first], `原点と点を、向かいあうかどにする長方形`),
    figOut: g.scene([...rect0, ...first], `長方形の広さは ${alt(N(qmul(x0, y0)))}`),
  });
  writeForm(b, l, { fig: g.scene([...rect0, ...curve, ...onCurve, ...name], `${altInv(l)} の曲線が、点 (${alt(N(x0))}, ${alt(N(y0))}) を通る`), why: l.a.n < 0 ? whyTwo(l) : whyConst(l) });
  if (!x1 || !y1 || !p1) return b.done({ answer: `$y=${invMx(l)}$`, check: `$x=${N(x0)}$ を式に入れると、$y=${subLine(l, x0)}$。問題の $y$ と同じ！`, doneGoal: '反比例の式が分かった！' });

  /* 点を、曲線にそってすべらせる。広さは変わらない。符号がちがう側へは、すべれない（x＝0 の所で切れている）ので、そのまま移す */
  const quietP = [dotp('P', p0, { pen: 'g', r: 5 })];
  const end = g.scene([...rectOn(g, 'r', p1), ...faint, ...quietP, ...second, ...name], `曲線の上の点 (${alt(N(x1))}, ${alt(N(y1))})。長方形の広さは同じ`);
  const slide =
    p0[0] * p1[0] > 0
      ? {
          tween: (t: number): Scene => {
            const x = p0[0] * (p1[0] / p0[0]) ** t,
              z: P2 = [x, fOf(l)(x)];
            return g.scene([...rectOn(g, 'r', z), ...faint, ...quietP, dotp('S', z, { pen: 'c', r: 6.2 }), ...name], '点が、曲線の上をすべる');
          },
          ms: 1800,
        }
      : {};
  if (want === 'x') {
    const frac = q.d !== 1 && !l.dec;
    const sub = `#d{${A}}÷#b{${P(q)}}`;
    b.group({
      label: 'xの値を式に入れる',
      goal: `$x=${N(q)}$ のときの $y$ を求める`,
      desc: `求めた式の $x$ に $#b{${N(q)}}$ を入れる。$y=#c{${N(y1)}}$`,
      quiz: chooseVal(`$x=${N(q)}$ のとき、$y$ の値は？`, `$y=${N(y1)}$`, withSign(l.a.n < 0 || q.n < 0, `$y=${N(y1)}$`, [`$y=${N(qneg(y1))}$`, '符号のきまりを、たしかめよう'], [
        [`$y=${N(qmul(l.a, q))}$`, 'かけるのではなく、わるよ。$x$ は分母にあるね'],
        qdiv(q, l.a).d <= 60 && [`$y=${N(qdiv(q, l.a))}$`, 'わる向きが逆だよ。分子の数を、分母の数でわろう'],
        [`$y=${N(y0)}$`, `それは $x=${N(x0)}$ のときだよ`],
      ])),
    });
    b.step(eq('y', sub), { label: 'xを置きかえる', desc: `$y=${invMx(l)}$ は「$${A}÷x$」のこと。$x$ の所に $${N(q)}$ を入れる`, why: why('式があると、何がうれしいの？', '1組の値しか分からなくても、式ができれば、**$0$ でないどんな** $x$ **でも** $y$ が計算できる。', [{ lines: [ctr(`x=${N(x0)}" のとき "y=${N(y0)}`), ctr(`x=${N(q)}" のとき "y=${N(y1)}`)], note: `どちらも、$x×y$ は $${A}$` }]) });
    if (frac) b.step(eq('y', `#d{${A}}×#b{${pOf(l, qdiv(Q1, q))}}`), { label: '逆数をかける', desc: `$${N(q)}$ でわることは、$${N(qdiv(Q1, q))}$ をかけることと同じ` });
    b.step(eq('y', `#c{${N(y1)}}`), { label: 'y の値', desc: `グラフでも、$x=${N(q)}$ の点は $y=${N(y1)}$。長方形の形は変わっても、**広さは同じ**`, fig: end, ...slide });
    return b.done({
      answer: `$y=${invMx(l)}$、$x=${N(q)}$ のとき $y=${N(y1)}$`,
      check: `$x×y$ が同じかを見ると、$${P(x0)}×${P(y0)}=${A}$、$${P(q)}×${P(y1)}=${A}$。合っている！`,
      doneGoal: '$y$ の値が分かった！',
    });
  }
  const inv1 = q.d !== 1 && !l.dec;
  b.group({
    label: 'yの値を式に入れる',
    goal: `$y=${N(q)}$ となる $x$ を求める`,
    desc: `$x×y=${A}$ に $y=#c{${N(q)}}$ を入れて、$x=#b{${N(x1)}}$`,
    quiz: chooseVal(`$y=${N(q)}$ となる $x$ の値は？`, `$x=${N(x1)}$`, withSign(l.a.n < 0 || q.n < 0, `$x=${N(x1)}$`, [`$x=${N(qneg(x1))}$`, '符号を、たしかめよう'], [
      [`$x=${N(qmul(l.a, q))}$`, `$x$ と $${N(q)}$ をかけると、$${A}$ になるはずだよ`],
      qdiv(q, l.a).d <= 60 && [`$x=${N(qdiv(q, l.a))}$`, `わる向きが逆だよ。$${A}$ を $${N(q)}$ でわろう`],
      [`$x=${N(x0)}$`, `それは $y=${N(y0)}$ のときだよ`],
    ])),
  });
  b.step(eq(`#b{x}×#c{${P(q)}}`, `#d{${A}}`), { label: 'かけ算の形に入れる', desc: `$y=${invMx(l)}$ は $xy=${A}$ と同じこと。$y$ の所に $${N(q)}$ を入れる`, why: whyTimes(l, q), fig: g.scene([...curve, ...quietP, seg('hy', [0, p1[1]], [p1[0], p1[1]], { pen: 'c', dash: true, w: 2 }), dotp('hp', [0, p1[1]], { pen: 'c', r: 5 }), ...name], `y 軸の ${alt(N(q))} から、横に進んで曲線にぶつかる`) });
  b.step(eq('#b{x}', `#d{${A}}÷#c{${P(q)}}`), { label: '両辺を、同じ数でわる', desc: `両辺を $${N(q)}$ でわる`, badge: `÷${P(q)}` });
  if (inv1) b.step(eq('#b{x}', `#d{${A}}×#c{${pOf(l, qdiv(Q1, q))}}`), { label: '逆数をかける', desc: `$${N(q)}$ でわることは、$${N(qdiv(Q1, q))}$ をかけることと同じ` });
  b.step(eq('#b{x}', `#b{${N(x1)}}`), { label: 'x の値', desc: `グラフでも、$y=${N(q)}$ の点の $x$ 座標は $${N(x1)}$`, fig: end });
  return b.done({
    answer: `$y=${invMx(l)}$、$y=${N(q)}$ のとき $x=${N(x1)}$`,
    check: `$x=${N(x1)}$ を式にもどすと、$y=${subLine(l, x1)}$。問題の $y$ と同じ！`,
    doneGoal: '$x$ の値が分かった！',
  });
}
export const pairMod: Mod<Pair> = {
  kind: {
    k: 'pair',
    name: '1組の値から式',
    group: '式を求める',
    sub: '式と、ほかの値も求める',
    form: 'y は x に反比例し、\n$x=$ {0} のとき $y=$ {1}\nほかに求めるもの\n{a} {2}',
    f: [
      { name: 'x の値', keys: ['frac'], ops: '-.', size: 's' },
      { name: 'y の値', keys: ['frac'], ops: '-.', size: 's' },
      { name: 'ほかの値', keys: ['frac'], ops: '-.', size: 's' },
    ],
    o: [{ name: 'ほかに求めるもの', items: [{ v: 'x', t: 'yの値 … x＝' }, { v: 'y', t: 'xの値 … y＝' }, { v: 'e', t: '無し（式だけ）' }] }],
    ex: [vals('pair', [-3, 8, 4], ['x']), vals('pair', [2, 6, ''], ['e']), vals('pair', [4, 9, -6], ['y']), vals('pair', ['[2/3]', 9, 2], ['x'])],
    note: '「無し（式だけ）」のときは、さいごの欄は空でよい',
  },
  read(v) {
    const want = rOpt(v, 0, ['x', 'y', 'e']),
      x0 = rNum(v.f[0], 'x の値'),
      y0 = rNum(v.f[1], 'y の値');
    const l = readOne(x0, y0, isDec(...v.f));
    if (want === 'e') return { k: 'pair', l, x0, want, q: Q(0) };
    if (!v.f[2].length) throw new UserError(`${want === 'x' ? '「x＝」' : '「y＝」'}のあとの数を入れてください。式だけでよいときは「無し（式だけ）」をえらんでください`);
    const q = rNum(v.f[2], 'ほかの値');
    if (!q.n) throw new UserError(want === 'x' ? 'x＝0 のときは、0 でわることになるので、反比例では y の値がありません。0 でない数を入れてください' : '反比例では、y が 0 になることはありません。0 でない数を入れてください');
    checkSize('ほかの値', q, 500, 6);
    const r = qdiv(l.a, q);
    if (r.d > 30 || Math.abs(qnum(r)) > 1000) throw new UserError('答えが、大きすぎるか、こまかい分数になります。もう少しきりのよい数にしてください');
    return { k: 'pair', l, x0, want, q };
  },
  text: (p) => `反比例で、x＝${flat(nOf(p.l, p.x0))} のとき y＝${flat(nOf(p.l, yAt(p.l, p.x0)))}${p.want === 'e' ? '' : `。${p.want}＝${flat(nOf(p.l, p.q))} なら？`}`,
  ask: (p) => ({ text: `$y$ は $x$ に反比例し、$x=${nOf(p.l, p.x0)}$ のとき $y=${nOf(p.l, yAt(p.l, p.x0))}$ である。$y$ を $x$ の式で表そう。${p.want === 'x' ? `また、$x=${nOf(p.l, p.q)}$ のときの $y$ の値を求めよう。` : p.want === 'y' ? `また、$y=${nOf(p.l, p.q)}$ となる $x$ の値を求めよう。` : ''}` }),
  start: (p) => (p.want === 'e' ? '$y$ を $x$ の式で表す' : p.want === 'x' ? '式を求めて、$y$ の値を計算する' : '式を求めて、$x$ の値を計算する'),
  solve: solvePair,
};

/* ================ read ================ */

interface Rd {
  k: 'read';
  l: Inv;
  /** 読む点（方眼の交点） */
  p: [number, number];
}
function solveRead({ l, p }: Rd): ReturnType<Mod<Rd>['solve']> {
  const b = steps(),
    [x, y] = p,
    a = l.a.n;
  const g = invPlane([[x, y], [y, x]], { least: 12, leastY: 12, h: 256 });
  const curve = g.hyper('f', a),
    P = named(g, 'P', Q(x), Q(y), { avoid: curve }),
    gd = g.guide('gd', p, { x: '', y: '', px: 'b', py: 'c' });
  /* グラフが通る、ほかの交点 */
  const other: El[] = [];
  for (let i = Math.ceil(g.x0); i <= g.x1; i++) {
    if (!i || a % i !== 0) continue;
    const j = a / i;
    if (j >= g.y0 && j <= g.y1 && !(i === x && j === y)) other.push(dotp(`c${i}`, [i, j], { pen: 'a', r: 4, o: 0.75 }));
  }
  const cs = other.flatMap((e) => (e.k === 'dot' ? [e.p] : []));
  b.start(say('2つに分かれた、**なめらかな曲線**だから、反比例のグラフ'), {
    label: '問題のグラフ',
    goal: 'グラフから、反比例の式を求める',
    desc: `曲線が${placeWord(l)}にある。直線ではないので、比例ではない`,
    fig: g.scene(curve, `${placeWord(l)}に、曲線が2つある双曲線`),
  });
  b.add(say(`グラフは、点 $${ptMx(x, y, false, true)}$ を通る`), {
    label: '読みやすい点をさがす',
    goal: '方眼の交点を、ちょうど通る所をさがす',
    desc: `$x=#b{${nMx(x)}}$ のとき $y=#c{${nMx(y)}}$ だと、はっきり読める`,
    fig: g.scene([...curve, ...other, ...gd, ...P], `グラフは、点 (${alt(nMx(x))}, ${alt(nMx(y))}) を通っている`),
    fresh: true,
    why: why('なぜ、方眼の交点を読むの？', '目もりの間の点は、$1.4$ か $1.5$ か、はっきりしない。**たての線とよこの線が交わる所**なら、整数で正しく読める。', [{ fig: g.scene([...curve, ...other, P[0]], 'グラフが通る、方眼の交点'), note: '印をつけた点は、どれも方眼の交点。どれを使っても、同じ式になる' }], '曲線は、交点の**すぐそば**を通るだけのこともある。ちょうど通っているかを、よく見よう。'),
    quiz: chooseVal('グラフが通っている点は、どれ？', `$${ptMx(x, y)}$`, [
      [`$${ptMx(x, -y)}$`, `グラフは${placeWord(l)}にあるよ。$x=${nMx(x)}$ のとき、$y$ の符号は？`],
      !cs.some(([u, v]) => u === x + Math.sign(x) && v === y) && [`$${ptMx(x + Math.sign(x), y)}$`, '横の目もりを、もう一度数えよう'],
      [`$${ptMx(x, y + Math.sign(y))}$`, 'たての目もりを、もう一度数えよう'],
    ]),
  });
  b.add(eq('y', '[#d{a}/x]'), {
    label: '式の形を決める',
    goal: '求める式を、文字を使っておく',
    desc: '双曲線は、反比例のグラフ。だから $y=[a/x]$ とおける',
    fresh: true,
    quiz: choose('このグラフの式は、どんな形？', '$y=[a/x]$', [['$y=ax$', 'それは、原点を通る**直線**の式だよ'], ['$y=x+a$', 'まっすぐな線ではないよ'], ['$y=a-x$', '減っていくように見えても、まっすぐではないよ']]),
  });
  const rect = rectOn(g, 'r', p);
  findA(b, l, Q(x), { desc: `読んだ点の $x$ 座標 $#b{${nMx(x)}}$ と、$y$ 座標 $#c{${nMx(y)}}$ を入れる`, figMul: g.scene([...rect, ...curve, ...P], '点と原点でつくる長方形') });
  writeForm(b, l, { fig: g.scene([...rect, ...curve, ...P, ...nameCurve(g, 'nm', curve, `y=${invPen(l)}`, { avoid: [...P, ...rect] })], `グラフの式は ${altInv(l)}`), why: whyTwo(l) });
  const [u, v] = cs.find(([i, j]) => i * x > 0 && j !== y) ?? [-x, -y];
  return b.done({
    answer: `$y=${invMx(l)}$`,
    check: `グラフは点 $${ptMx(u, v)}$ も通っている。式に $x=${nMx(u)}$ を入れると $y=${subLine(l, u)}$ で、合っている！`,
    doneGoal: 'グラフの式が分かった！',
  });
}
const readRd = (v: Parameters<Mod<Rd>['read']>[0]): Rd => {
  const x = rNum(v.f[0], 'x 座標'),
    y = rNum(v.f[1], 'y 座標');
  if (!x.n || !y.n) throw new UserError('反比例のグラフは、軸の上の点（0 のある座標）を通りません。0 でない座標にしてください');
  if (x.d !== 1 || y.d !== 1) throw new UserError('方眼の交点を読むので、座標は整数にしてください');
  if (Math.abs(x.n) > 12 || Math.abs(y.n) > 12) throw new UserError('方眼の中で読めるように、座標は −12 から 12 までにしてください');
  const l = inv(x.n * y.n);
  return { k: 'read', l, p: [x.n, y.n] };
};
export const readMod: Mod<Rd> = {
  kind: {
    k: 'read',
    name: 'グラフから式',
    group: '式を求める',
    sub: '方眼の交点を1つ読む',
    form: '点（ {0} , {1} ）を通る\n反比例のグラフの式',
    f: [
      { name: 'x 座標', ops: '-', size: 's' },
      { name: 'y 座標', ops: '-', size: 's' },
    ],
    ex: [vals('read', [2, 3]), vals('read', [4, -2]), vals('read', [-3, -4]), vals('read', [-2, 5])],
    note: 'グラフが通っている点を、1つ入れる',
    preview: (v) => {
      const { l, p } = readRd(v),
        g = invPlane([p, [p[1], p[0]]], { h: 230 });
      return g.scene([...g.hyper('f', l.a.n), dotp('P', p, { pen: 'e', r: 6 })], '打った点を通る双曲線');
    },
  },
  read: readRd,
  text: (p) => `${placeWord(p.l)}の双曲線から、式を求める`,
  ask: () => ({ text: '下の図の双曲線は、反比例のグラフ。$y$ を $x$ の式で表そう。' }),
  start: () => 'グラフから、反比例の式を求める',
  solve: solveRead,
};

/* ================ tbl ================ */

interface Tbl {
  k: 'tbl';
  l: Inv;
  x0: Rat;
  xs: Rat[];
}
function solveTbl(p: Tbl): ReturnType<Mod<Tbl>['solve']> {
  const { l, x0, xs } = p,
    b = steps(),
    N = (q: Rat | number): string => nOf(l, q);
  const i0 = xs.findIndex((x) => qeq(x, x0)),
    rest = xs.map((_, i) => i).filter((i) => i !== i0),
    y0 = yAt(l, x0);
  const F = new FuncFig({ xs, ys: (x) => (x.n ? yAt(l, x) : null), dec: l.dec, h: 268 });
  const marks = Object.fromEntries(rest.map((i) => [i, '？']));
  /* 座標平面の中に入る点だけで、長方形をかく */
  const R0 = rectOn(F.g, 'r', [qnum(x0), qnum(y0)]);
  b.start(eq('y', '[#d{a}/x]'), {
    label: '反比例の式の形',
    goal: '表の空らんをうめる',
    desc: '$y$ は $x$ に反比例するから、式は $y=[a/x]$ の形。まず $a$ を求める',
    fig: F.scene({ y: [i0], pick: { [i0]: 'e' }, mark: marks, alt: `x＝${alt(N(x0))} のとき y＝${alt(N(y0))} だけが分かっている表とグラフ` }),
  });
  findA(b, l, x0, {
    desc: `表で両方が分かっているのは、$x=#b{${N(x0)}}$、$y=#c{${N(y0)}}$ の列`,
    figOut: F.scene({ y: [i0], pick: { [i0]: 'd' }, mark: marks, on: R0, alt: `上の段×下の段 が ${alt(N(l.a))}` }),
  });
  writeForm(b, l, { why: whyConst(l) });
  const zero = rest.find((i) => !xs[i].n);
  const real = rest.filter((i) => xs[i].n),
    ask = real.find((i) => qnum(xs[i]) < 0 !== qnum(x0) < 0) ?? real[real.length - 1];
  const ya = ask === undefined ? null : yAt(l, xs[ask]);
  b.group({
    label: '空らんを計算する',
    goal: '求めた式に、残りの $x$ を入れる',
    desc: `$#d{${N(l.a)}}$ を、上の段の数でわる${zero === undefined ? '' : '。$x=0$ の列だけは、値がない'}`,
    quiz: [
      ...(ya && ask !== undefined
        ? chooseVal(`$x=${N(xs[ask])}$ のとき、$y$ の値は？`, `$y=${N(ya)}$`, withSign(l.a.n < 0 || xs[ask].n < 0, `$y=${N(ya)}$`, [`$y=${N(qneg(ya))}$`, '符号のきまりを思い出そう。同じ符号なら ＋、ちがう符号なら −'], [
            [`$y=${N(qmul(l.a, xs[ask]))}$`, 'かけるのではなく、わるよ'],
            !qeq(y0, ya) && [`$y=${N(y0)}$`, `それは $x=${N(x0)}$ のときだよ`],
            [`$y=${N(qmul(qdiv(y0, x0), xs[ask]))}$`, 'それは比例のときの計算だよ。反比例では $x×y$ が同じになるね'],
          ]))
        : []),
      ...(zero === undefined ? [] : choose('$x=0$ の列は、どうなる？', '値がない（× と書く）', [['$0$', '$0$ に何をかけても $0$。比例定数にはならないよ'], [`$${N(l.a)}$`, `$${N(l.a)}÷0$ は、計算できるかな`]])),
    ],
  });
  const done = [i0];
  rest.forEach((i, j) => {
    done.push(i);
    const z = !xs[i].n;
    b.step(ctr(z ? `#d{${N(l.a)}}÷#b{0}" … 計算できない"` : `y=${subLine(l, xs[i])}`), {
      label: `x＝${flat(N(xs[i]))} の列`,
      desc: z ? '$0$ でわることはできないので、$y$ の値はない' : `$x=#b{${N(xs[i])}}$ を式に入れる`,
      fig: F.scene({ y: [...done], pick: { [i]: z ? 'e' : 'c' }, mark: marks, ...(z ? {} : { drops: [i] }), alt: z ? 'x＝0 の列は ×。グラフの点も無い' : `x＝${alt(N(xs[i]))} のとき y＝${alt(N(yAt(l, xs[i])))}。点がグラフに落ちる` }),
      fresh: true,
      ...(z ? { why: whyZero(l) } : j === rest.length - 1 && zero === undefined ? { why: whyHalf(l) } : {}),
    });
  });
  b.add(say('点は、**双曲線**の上にならぶ'), {
    label: 'グラフで、たしかめる',
    goal: 'うめた数が正しいかを、点のならびで見る',
    desc: '1つでも計算をまちがえると、その点だけ曲線からはずれる',
    fig: F.scene({ on: F.g.hyper('f', qnum(l.a)), eq: `y=${invPen(l)}`, alt: `表の点が、${altInv(l)} の曲線の上にならんでいる` }),
    fresh: true,
    why: whySmooth(l),
  });
  const two = xs.filter((x) => x.n).slice(-2);
  return b.done({
    answer: `式は $y=${invMx(l)}$。表の $y$ は、左から ${xs.map((x) => (x.n ? `$${N(yAt(l, x))}$` : '×')).join('、')}`,
    check: `$x×y$ が同じかを見ると、${two.map((x) => `$${pOf(l, x)}×${pOf(l, yAt(l, x))}=${N(l.a)}$`).join('、')}。${two.length > 1 ? 'どちらも同じ数' : '比例定数と同じ'}！`,
    doneGoal: '表がぜんぶうまった！',
  });
}
export const tblMod: Mod<Tbl> = {
  kind: {
    k: 'tbl',
    name: '反比例の表をうめる',
    group: '式を求める',
    sub: '負の数や 0 の列もある表',
    form: 'y は x に反比例し、\n$x=$ {0} のとき $y=$ {1}\nうめたい x {2}',
    f: [
      { name: 'x の値', keys: ['frac'], ops: '-.', size: 's' },
      { name: 'y の値', keys: ['frac'], ops: '-.', size: 's' },
      { name: 'うめたい x の値', keys: [',', 'frac'], ops: '-.', size: 'l' },
    ],
    ex: [vals('tbl', [2, 6, '-3,-2,0,3,4']), vals('tbl', [-2, 9, '-3,-1,1,3']), vals('tbl', [1, 4, '-4,-2,-1,2,4'])],
    note: '表の $x$ の段の数を「,」でくぎって入れる',
  },
  read(v) {
    const x0 = rNum(v.f[0], 'x の値'),
      y0 = rNum(v.f[1], 'y の値'),
      l = readOne(x0, y0, isDec(...v.f));
    const list = rList(v.f[2], 'うめたい x の値', { minLen: 1, maxLen: 6 });
    list.forEach((q) => checkSize('表の x', q, 200, 6));
    const xs = [x0];
    for (const q of list) if (!xs.some((x) => qeq(x, q))) xs.push(q);
    if (xs.length < 2) throw new UserError('うめたい x に、分かっている x とちがう数を入れてください');
    if (xs.some((x) => x.n && (Math.abs(qnum(yAt(l, x))) > 1000 || (yAt(l, x).d > 24 && !(l.dec && qdecPlaces(yAt(l, x)) >= 0))))) throw new UserError('y の値が、大きすぎるか、こまかい分数になります。もう少しきりのよい数にしてください');
    xs.sort((p, q) => qnum(p) - qnum(q));
    return { k: 'tbl', l, x0, xs };
  },
  text: (p) => `x＝${flat(nOf(p.l, p.x0))} のとき y＝${flat(nOf(p.l, yAt(p.l, p.x0)))} の反比例の表`,
  ask: (p) => ({ text: `$y$ は $x$ に反比例し、$x=${nOf(p.l, p.x0)}$ のとき $y=${nOf(p.l, yAt(p.l, p.x0))}$。$x$ が ${listJa(p.xs.filter((x) => !qeq(x, p.x0)).map((x) => nOf(p.l, x)))} のときの $y$ を求めて、表をうめよう。` }),
  start: () => '表の空らんをうめる',
  solve: solveTbl,
};

/* ================ area ================ */

interface Area {
  k: 'area';
  S: Rat;
  dec: boolean;
  /** r 長方形、t 三角形 */
  shape: 'r' | 't';
  l: Inv;
}
function solveArea(p: Area): ReturnType<Mod<Area>['solve']> {
  const { S, shape, l, dec } = p,
    b = steps(),
    tri = shape === 't',
    neg = l.a.n < 0,
    A = nMx(Q(Math.abs(l.a.n), l.a.d), dec),
    s = nMx(S, dec),
    a = nOf(l, l.a);
  const big = Math.abs(qnum(l.a)),
    r = Math.sqrt(big);
  /* 点 P は、曲線のまん中より少し右。図に座標の数は書かない（求まっていないので） */
  const px0 = r * 1.15,
    f = fOf(l);
  /* P のあるほうを広く見せる。図形が小さいと、面積の数が読めない */
  const g = new Plane({ x: [-1.5 * r, 2.6 * r], y: neg ? [-2.3 * r, 1.5 * r] : [-1.5 * r, 2.3 * r], h: 252 });
  const curve = g.hyper('f', qnum(l.a));
  const at = (x: number, o: { v?: string; full?: boolean; name?: boolean } = {}): El[] => {
    const y = f(x),
      ps: P2[] = tri ? [[0, 0], [x, y], [x, 0]] : [[0, 0], [x, 0], [x, y], [0, y]];
    const up = y > 0 ? 1 : -1;
    return [
      ...(tri && o.full ? [g.region('w', [[0, 0], [x, 0], [x, y], [0, y]], { pen: 'd', fill: 0.08 })] : []),
      g.region('r', ps, { pen: 'd', fill: 0.24 }),
      dotp('P', [x, y], { pen: 'e', r: 6.4, hot: true }),
      ...(o.name === false ? [] : [txt('Pn', [x, y], 'P', { dx: 13, dy: -12 * up, bold: true, size: 16, pen: 'e' }), txt('Hn', [x, 0], 'H', { dy: 13 * up, bold: true, size: 15 }), ...(tri ? [] : [txt('Kn', [0, y], 'K', { dx: -12, bold: true, size: 15 })])]),
      ...(o.v ? [txt('S', tri ? [x * 0.68, y * 0.3] : [x / 2, y / 2], o.v, { bold: true, size: 16, pen: 'd', box: true })] : []),
    ];
  };
  const fig = (els: El[], t: string): Scene => {
    const sc = g.scene([...curve, ...els], t);
    /* 目もりの数があると、P の座標が読めてしまい、考える所が変わる。この問題では、目もりを出さない */
    return { ...sc, els: sc.els.filter((e) => !(e.k === 'txt' && /^ax/.test(e.id) && /^[-−\d.]+$/.test(e.v)) && e.k !== 'grid') };
  };
  const what = tri ? '三角形 OPH' : '長方形 OHPK';
  b.start(say(`${what} の面積が $#d{${s}}$`), {
    label: '図を見る',
    goal: '比例定数 $a$ を求める',
    desc: tri ? '点 P から $x$ 軸に垂直にひいた線と、$x$ 軸との交点が H' : '点 P から、$x$ 軸と $y$ 軸に垂直な線をひいてできた長方形',
    fig: fig(at(px0, { v: s }), `双曲線の上の点 P と軸でつくる ${what}。面積は ${alt(s)}`),
  });
  b.add(ctr(tri ? '"面積"="OH"×"PH"÷2' : '"面積"="OH"×"PH"'), {
    label: '面積を式にする',
    goal: '面積を、P の座標とつなげて考える',
    desc: 'OH の長さは P の $x$ 座標の**絶対値**、PH の長さは $y$ 座標の絶対値',
    fresh: true,
    why: why('長さと座標は、どうつながるの？', '原点から P までの**よこ**の進みが $x$ 座標、**たて**の進みが $y$ 座標。長さは、その**絶対値**（符号をとった数）。', [{ fig: fig([...at(px0), seg('ox', [0, 0], [px0, 0], { pen: 'b', w: 4 }), seg('oy', [px0, 0], [px0, f(px0)], { pen: 'c', w: 4 })], 'よこの長さが x 座標、たての長さが y 座標'), note: '#b{よこの線 OH} の長さが $x$ 座標、#c{たての線 PH} の長さが $y$ 座標を表す。長さには − をつけない' }]),
    quiz: choose(`${what} の面積を表す式は、どれ？`, tri ? 'OH×PH÷2' : 'OH×PH', [[tri ? 'OH×PH' : 'OH×PH÷2', tri ? '三角形の面積の公式を思い出そう' : '三角形ではなく、長方形だよ'], ['OH＋PH', 'それは、2つの辺の長さの和だよ'], ['PH÷OH', '面積は、よこ×たてだよ']]),
  });
  b.group({
    label: '積の絶対値を求める',
    goal: '$x$ 座標と $y$ 座標の積の、絶対値を求める',
    desc: tri ? `長方形は、三角形の2つ分。$#d{${s}}×2=#d{${A}}$` : `よこ×たてが面積だから、積の絶対値は $#d{${A}}$`,
    quiz: chooseVal('$x$ 座標と $y$ 座標の積の、絶対値は？', `$${A}$`, tri ? [[`$${s}$`, 'それは三角形の面積。よこ×たては、その何倍かな'], [`$${nMx(qdiv(S, Q(2)), dec)}$`, '三角形は、長方形の半分。もどすには、2倍するよ']] : [[`$${nMx(qmul(S, Q(2)), dec)}$`, '長方形は、よこ×たてで面積だよ。2倍はいらないね'], [`$${nMx(qdiv(S, Q(2)), dec)}$`, '半分にするのは、三角形のときだよ']]),
  });
  if (tri) b.step(ctr(`"OH"×"PH"=#d{${s}}×2`), { label: '2倍して長方形にする', desc: '「÷2」をもどすために、面積を2倍する', fig: fig(at(px0, { v: s, full: true }), '三角形は、長方形の半分'), fresh: true });
  b.step(ctr(`"OH"×"PH"=#d{${A}}`), { label: '積の絶対値', desc: `$x×y$ の絶対値が $${A}$。符号は、まだ分からない`, ...(tri ? {} : { fresh: true }), why: whySlide() });
  function whySlide(): Why {
    return why('点 P の場所が変わっても、いいの？', `P が曲線の上のどこにあっても、面積は**同じ**。だから、P の座標が分からなくても、比例定数が求まる。`, [{ play: [0.7, 1, 1.6].map((k) => fig(at(r * k, { v: s, name: false }), '点 P を動かしても、面積は同じ')), note: `細長くなっても、平たくなっても、面積は $${s}$ のまま`, ms: 1000 }]);
  }
  b.add(say(`グラフは **${neg ? '左上と右下' : '右上と左下'}** → $a$ は **${neg ? '負' : '正'}の数**`), {
    label: '符号を決める',
    goal: 'グラフの場所から、$a$ の符号を決める',
    desc: neg ? '右下の点は、$x$ が正の数、$y$ が負の数。積は**負の数**になる' : '右上の点は、$x$ も $y$ も正の数。積は**正の数**になる',
    fig: fig(at(px0, { v: s, name: true }), `点 P は、${neg ? '右下' : '右上'}にある`),
    fresh: true,
    why: whySign(),
    quiz: choose('比例定数 $a$ の符号は？', neg ? '負の数（−）' : '正の数（＋）', [[neg ? '正の数（＋）' : '負の数（−）', 'P の $x$ 座標と $y$ 座標の符号を、それぞれ見よう'], ['グラフからは決められない', '曲線のある場所で、$x$ と $y$ の符号が分かるよ']]),
  });
  b.add(eq('#d{a}', `#d{${a}}`), {
    label: '比例定数を答える',
    goal: '絶対値と符号を合わせて、$a$ を答える',
    desc: `絶対値が $${A}$ で、${neg ? '負' : '正'}の数だから、$a=#d{${a}}$。式は $y=${invPen(l)}$`,
    fig: fig([...at(px0, { v: s }), ...nameCurve(g, 'nm', curve, `y=${invPen(l)}`, { avoid: at(px0, { v: s }) })], `グラフの式は ${altInv(l)}`),
    fresh: true,
    why: whyMul(l, niceX(l)),
    quiz: chooseVal('比例定数 $a$ は、どれ？', `$a=${a}$`, [[`$a=${nOf(l, qneg(l.a))}$`, 'グラフの場所を見て、符号をたしかめよう'], tri ? [`$a=${neg ? '-' : ''}${s}$`, '三角形の面積は、$x×y$ の絶対値の半分だよ'] : [`$a=${nOf(l, qdiv(l.a, Q(2)))}$`, '長方形の面積は、そのまま $x×y$ の絶対値だよ'], [`$a=${nOf(l, qmul(l.a, Q(2)))}$`, '2倍しすぎていないかな']]),
  });
  const cx = niceX(l),
    cy = yAt(l, cx),
    ay = nOf(l, Q(Math.abs(cy.n), cy.d));
  return b.done({
    answer: `$a=${a}$（$y=${invMx(l)}$）`,
    check: `P の $x$ 座標が $${nOf(l, cx)}$ だとすると、$y$ 座標は $${nOf(l, cy)}$。面積は $${nOf(l, cx)}×${ay}${tri ? '÷2' : ''}=${s}$ で、合っている！`,
    doneGoal: '比例定数が分かった！',
  });
}
/** たしかめに使う、きりのよい x */
function niceX(l: Inv): Rat {
  const n = Math.abs(l.a.n);
  return Q([2, 3, 4, 5, 6].find((d) => n % d === 0 && l.a.d === 1) ?? 1);
}
export const areaMod: Mod<Area> = {
  kind: {
    k: 'area',
    name: '面積から比例定数',
    group: '式を求める',
    sub: 'グラフの点と軸でつくる図形',
    form: 'グラフ上の点 P と軸でつくる\n{a} の面積が {0}\nグラフは {b} にある',
    f: [{ name: '面積', keys: ['frac'], ops: '.', size: 's' }],
    o: [
      { name: '図形', items: [{ v: 'r', t: '長方形' }, { v: 't', t: '三角形OPH' }] },
      { name: 'グラフの場所', items: [{ v: 'p', t: '右上と左下' }, { v: 'n', t: '左上と右下' }] },
    ],
    ex: [vals('area', [12], ['r', 'p']), vals('area', [5], ['t', 'p']), vals('area', [8], ['r', 'n']), vals('area', [9], ['t', 'n'])],
    note: '長方形は、P から2つの軸に垂直な線をひいてできる。三角形は、P から $x$ 軸にひいた線でできる',
  },
  read(v) {
    const S = rNum(v.f[0], '面積', { pos: true });
    checkSize('面積', S, 500, 6);
    const shape = rOpt(v, 0, ['r', 't']),
      neg = rOpt(v, 1, ['p', 'n']) === 'n',
      A = shape === 't' ? qmul(S, Q(2)) : S,
      dec = isDec(...v.f);
    return { k: 'area', S, dec, shape, l: inv(neg ? qneg(A) : A, dec) };
  },
  text: (p) => `${p.shape === 't' ? '三角形' : '長方形'}の面積 ${flat(nMx(p.S, p.dec))} から、比例定数を求める`,
  ask: (p) => ({
    text:
      p.shape === 't'
        ? `下の図のように、反比例 $y=[a/x]$ のグラフの上に点 P がある。P から $x$ 軸に垂直な線をひき、$x$ 軸との交点を H とすると、三角形 OPH の面積は $${nMx(p.S, p.dec)}$ になった。比例定数 $a$ を求めよう。`
        : `下の図のように、反比例 $y=[a/x]$ のグラフの上の点 P から、$x$ 軸と $y$ 軸に垂直な線をひいて、長方形 OHPK をつくる。面積が $${nMx(p.S, p.dec)}$ のとき、比例定数 $a$ を求めよう。`,
  }),
  start: () => '比例定数 $a$ を求める',
  solve: solveArea,
};
