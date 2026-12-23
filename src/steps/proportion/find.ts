/* 比例の式を求める。
 *   pair … 1組の x、y の値から（求めた式で、ほかの値も計算する）
 *   read … グラフから（方眼の交点を1つ読む） */
import { Q, Q1, qdecPlaces, qdiv, qeq, qneg, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { FuncFig } from '../../figure/funcfig.ts';
import { dotp, seg, txt, type El, type P2 } from '../../figure/scene.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { ctr, eq, say } from '../../kit/line.ts';
import { rNum, rOpt, vals } from '../../kit/vals.ts';
import { nMx, pMx, qnum } from '../../math/num.ts';
import { alt, altPro, checkSize, findA, fitPlane, flat, isDec, labelAt, nameLine, nOf, proMx, proPen, ptMx, sideOf, subLine, whyConst, whyDown, writeForm, yAt, type Mod, type Pro } from './core.ts';
import { readOne } from './table.ts';

/* ================ pair ================ */

interface Pair {
  k: 'pair';
  l: Pro;
  x0: Rat;
  /** さらに求めるもの：e 無し、x「x＝□ のときの y」、y「y＝□ のときの x」 */
  want: 'e' | 'x' | 'y';
  q: Rat;
}
function solvePair(p: Pair): ReturnType<Mod<Pair>['solve']> {
  const { l, x0, want, q } = p,
    b = steps(),
    N = (v: Rat | number): string => nOf(l, v),
    y0 = yAt(l, x0);
  const x1 = want === 'x' ? q : want === 'y' ? qdiv(q, l.a) : null;
  /* 表には 0 の列も入れる（比例なら、x＝0 のとき、かならず y＝0）。求める x は、表に書くと答えが見えるので、書かない */
  const xs = [Q(0), x0];
  if (want === 'x' && !xs.some((x) => qeq(x, q))) xs.push(q);
  xs.sort((a, c) => qnum(a) - qnum(c));
  const F = new FuncFig({ xs, ys: (x) => yAt(l, x), dec: l.dec, side: true, h: 262, align: false, extra: x1 ? [[qnum(x1), qnum(yAt(l, x1))]] : [] }),
    g = F.g;
  const iz = xs.findIndex((x) => !x.n),
    i0 = xs.findIndex((x) => qeq(x, x0)),
    i1 = want === 'x' ? xs.findIndex((x) => qeq(x, q)) : -1;
  const mark: Record<number, string> = i1 >= 0 && i1 !== i0 && i1 !== iz ? { [i1]: '？' } : {};
  const known = [iz, i0];
  const line = g.line('f', qnum(l.a), 0);
  const side = sideOf(l);
  b.start(eq('y', '#d{a}x'), {
    label: '比例の式の形',
    goal: want === 'e' ? '$y$ を $x$ の式で表す' : want === 'x' ? '式を求めて、$y$ の値を計算する' : '式を求めて、$x$ の値を計算する',
    desc: '「$y$ は $x$ に比例する」とあるので、式は $y=ax$ とおける。分からないのは $a$ だけ',
    fig: F.scene({ y: known, pick: { [i0]: 'e' }, mark, alt: `原点と、点 (${alt(N(x0))}, ${alt(N(y0))})` }),
    why: why('なぜ、y＝axとおけるの？', '比例は「$y$ が $x$ の何倍か」が、いつも同じ関係。その「何倍」を、まだ分からない数 $a$ とおく。', [{ lines: eq('#c{y}', '#d{a}×#b{x}'), note: '$a$ が分かれば、式が完成する' }]),
  });
  findA(b, l, x0, { figOut: F.scene({ y: known, pick: { [i0]: 'd' }, mark, side: { ...side, hot: true }, alt: `x の段から y の段へ、${alt(side.v)}` }) });
  writeForm(b, l, { fig: F.scene({ y: known, pick: { [i0]: 'e' }, mark, side, on: line, eq: `y=${proPen(l)}`, alt: `${altPro(l)} の直線が、点 (${alt(N(x0))}, ${alt(N(y0))}) を通る` }), why: l.a.n < 0 ? whyDown(l) : whyConst(l) });
  if (want === 'x') {
    const y1 = yAt(l, q);
    b.add(eq('y', subLine(l, q)), {
      label: 'xの値を式に入れる',
      goal: `$x=${N(q)}$ のときの $y$ を求める`,
      desc: `求めた式の $x$ に $#b{${N(q)}}$ を入れる`,
      fig: F.scene({ y: 'all', pick: { [i1]: 'c' }, side, on: line, eq: `y=${proPen(l)}`, alt: `x＝${alt(N(q))} のとき y＝${alt(N(y1))}。点は直線の上に落ちる` }),
      why: why('式があると、何がうれしいの？', '1組の値しか分からなくても、式ができれば、**どんな** $x$ **でも** $y$ が計算できる。', [{ lines: [ctr(`x=${N(x0)}" のとき "y=${N(y0)}`), ctr(`x=${N(q)}" のとき "y=${N(y1)}`)], note: `どちらの点も、同じ直線の上にある` }]),
      quiz: choose(`$x=${N(q)}$ のとき、$y$ の値は？`, `$y=${N(y1)}$`, [
        y1.n !== 0 && [`$y=${N(qneg(y1))}$`, '符号のきまりを、たしかめよう'],
        [`$y=${N(qdiv(q, l.a))}$`, 'わるのではなく、かけるよ。$x$ に入れる数を見直そう'],
        [`$y=${nMx(Q(l.a.n * q.d + q.n * l.a.d, l.a.d * q.d), l.dec)}$`, '$ax$ は「$a$ かける $x$」だよ'],
        [`$y=${N(y0)}$`, `それは $x=${N(x0)}$ のときだよ`],
      ]),
    });
    return b.done({
      answer: `$y=${proMx(l)}$、$x=${N(q)}$ のとき $y=${N(y1)}$`,
      check: q.n ? `$y÷x$ が同じかを見ると、$${N(y0)}÷${pMx(x0, l.dec)}=${N(l.a)}$、$${N(y1)}÷${pMx(q, l.dec)}=${N(l.a)}$。合っている！` : `$x=${N(x0)}$ を入れると $y=${N(y0)}$ になる。合っている！`,
      doneGoal: '$y$ の値が分かった！',
    });
  }
  if (want === 'y') {
    const X = x1!,
      one = qeq(l.a, Q1),
      minus = qeq(l.a, Q(-1));
    b.group({
      label: 'yの値を式に入れる',
      goal: `$y=${N(q)}$ となる $x$ を求める`,
      desc: `$y$ に $#c{${N(q)}}$ を入れて、$x$ を求める。$x=#b{${N(X)}}$`,
      quiz: choose(`$y=${N(q)}$ となる $x$ の値は？`, `$x=${N(X)}$`, [
        [`$x=${N(yAt(l, q))}$`, `$${N(q)}$ は $y$ の値だよ。$x$ に入れていないかな`],
        [`$x=${N(qneg(X))}$`, '符号を、たしかめよう'],
        [`$x=${nMx(qdiv(l.a, q))}$`, 'わる向きが逆だよ。$x$ にかかっている数でわろう'],
        [`$x=${nMx(Q(q.n * l.a.d - l.a.n * q.d, q.d * l.a.d), l.dec)}$`, 'ひくのではなく、わるよ'],
      ]),
    });
    b.step(eq(`#c{${N(q)}}`, proPen(l)), { label: 'yに値を入れる', desc: `$y$ の所に $${N(q)}$ を入れる`, fig: F.scene({ y: known, side, on: [...line, seg('hy', [0, qnum(q)], [qnum(X), qnum(q)], { pen: 'c', dash: true, w: 2 }), dotp('hp', [0, qnum(q)], { pen: 'c', r: 5 })], eq: `y=${proPen(l)}`, alt: `y 軸の ${alt(N(q))} から、横に進んで直線にぶつかる` }) });
    if (!one) {
      b.step(eq(minus ? '-x' : `#d{${N(l.a)}}x`, `#c{${N(q)}}`), { label: '左右を入れかえる', desc: '求める $x$ を左に書く' });
      if (!minus) b.step(eq('x', `#c{${N(q)}}÷#d{${pMx(l.a, l.dec)}}`), { label: '両辺を、同じ数でわる', desc: `両辺を $${N(l.a)}$ でわる` });
      if (l.a.d !== 1 && !l.dec) b.step(eq('x', `#c{${N(q)}}×#d{${pMx(qdiv(Q1, l.a))}}`), { label: '逆数をかける', desc: `$${N(l.a)}$ でわることは、$${N(qdiv(Q1, l.a))}$ をかけることと同じ` });
    }
    b.step(eq('x', `#b{${N(X)}}`), {
      label: 'x の値',
      desc: `グラフでも、$y=${N(q)}$ の点から、${q.n > 0 ? '下' : '上'}の $x$ 軸を見ると $x=${N(X)}$`,
      fig: F.scene({ y: known, side, on: [...line, ...g.guide('hg', [qnum(X), qnum(q)], { x: '', y: '', px: 'b', py: 'c' }), dotp('hp', [qnum(X), qnum(q)], { pen: 'e', r: 6.4 })], eq: `y=${proPen(l)}`, alt: `直線の上の、点 (${alt(N(X))}, ${alt(N(q))})` }),
      why: why('$x$ と $y$、どちらに入れるの？', `「$y=${N(q)}$ となる $x$」だから、分かっているのは $y$ **のほう**。$y$ に入れて、残った $x$ を求める。`, [{ lines: [eq('#c{y}', proPen(l)), eq(`#c{${N(q)}}`, proPen(l))], note: '問題の文の「$x=$」「$y=$」を、よく見て入れよう' }]),
    });
    return b.done({
      answer: `$y=${proMx(l)}$、$y=${N(q)}$ のとき $x=${N(X)}$`,
      check: `$x=${N(X)}$ を式にもどすと、$y=${subLine(l, X)}$。問題の $y$ と同じ！`,
      doneGoal: '$x$ の値が分かった！',
    });
  }
  return b.done({ answer: `$y=${proMx(l)}$`, check: `$x=${N(x0)}$ を式に入れると、$y=${subLine(l, x0)}$。問題の $y$ と同じ！`, doneGoal: '比例の式が分かった！' });
}
export const pairMod: Mod<Pair> = {
  kind: {
    k: 'pair',
    name: '1組の値から式',
    group: '式を求める',
    sub: '式と、ほかの値も求める',
    form: 'y は x に比例し、\n$x=$ {0} のとき $y=$ {1}\nほかに求めるもの\n{a} {2}',
    f: [
      { name: 'x の値', keys: ['frac'], ops: '-.', size: 's' },
      { name: 'y の値', keys: ['frac'], ops: '-.', size: 's' },
      { name: 'ほかの値', keys: ['frac'], ops: '-.', size: 's' },
    ],
    o: [{ name: 'ほかに求めるもの', items: [{ v: 'x', t: 'yの値 … x＝' }, { v: 'y', t: 'xの値 … y＝' }, { v: 'e', t: '無し（式だけ）' }] }],
    ex: [vals('pair', [-4, 12, 6], ['x']), vals('pair', [2, 10, ''], ['e']), vals('pair', [3, -6, 8], ['y']), vals('pair', [6, 4, -9], ['x'])],
    note: '「無し（式だけ）」のときは、さいごの欄は空でよい',
  },
  read(v) {
    const want = rOpt(v, 0, ['x', 'y', 'e']),
      x0 = rNum(v.f[0], 'x の値'),
      y0 = rNum(v.f[1], 'y の値');
    let l = readOne(x0, y0, isDec(...v.f));
    if (want === 'e') return { k: 'pair', l, x0, want, q: Q(0) };
    if (!v.f[2].length) throw new UserError(`${want === 'x' ? '「x＝」' : '「y＝」'}のあとの数を入れてください。式だけでよいときは「無し（式だけ）」をえらんでください`);
    const q = rNum(v.f[2], 'ほかの値');
    checkSize('ほかの値', q, 2000, 6);
    if (want === 'y' && !q.n) throw new UserError('y＝0 になるのは、いつも x＝0 のときです。0 でない数を入れてください');
    const r = want === 'x' ? yAt(l, q) : qdiv(q, l.a);
    if (r.d > 30 || Math.abs(qnum(r)) > 20000) throw new UserError('答えが、大きすぎるか、こまかい分数になります。もう少しきりのよい数にしてください');
    if (l.dec && qdecPlaces(r) < 0) l = { ...l, dec: false };
    return { k: 'pair', l, x0, want, q };
  },
  text: (p) => `比例で、x＝${flat(nOf(p.l, p.x0))} のとき y＝${flat(nOf(p.l, yAt(p.l, p.x0)))}${p.want === 'e' ? '' : `。${p.want}＝${flat(nOf(p.l, p.q))} なら？`}`,
  ask: (p) => ({ text: `$y$ は $x$ に比例し、$x=${nOf(p.l, p.x0)}$ のとき $y=${nOf(p.l, yAt(p.l, p.x0))}$ である。$y$ を $x$ の式で表そう。${p.want === 'x' ? `また、$x=${nOf(p.l, p.q)}$ のときの $y$ の値を求めよう。` : p.want === 'y' ? `また、$y=${nOf(p.l, p.q)}$ となる $x$ の値を求めよう。` : ''}` }),
  start: (p) => (p.want === 'e' ? '$y$ を $x$ の式で表す' : p.want === 'x' ? '式を求めて、$y$ の値を計算する' : '式を求めて、$x$ の値を計算する'),
  solve: solvePair,
};

/* ================ read ================ */

interface Rd {
  k: 'read';
  l: Pro;
  /** 読む点（方眼の交点） */
  p: [number, number];
}
function solveRead({ l, p }: Rd): ReturnType<Mod<Rd>['solve']> {
  const b = steps(),
    [x, y] = p,
    neg = l.a.n < 0;
  const n = Math.max(1, Math.min(2, Math.floor(8 / Math.max(x, Math.abs(y)))));
  const g = fitPlane([[n * x, n * y], [-n * x, -n * y]], { h: 252, least: 9, leastY: 8 });
  const line = g.line('f', qnum(l.a), 0),
    P = dotp('P', p, { pen: 'e', r: 6.4 }),
    v = ptMx(x, y);
  const gd = g.guide('gd', p, { x: '', y: '', px: 'b', py: 'c' });
  const nP = txt('P-n', p, v, { ...labelAt(g, l, p, v, gd), size: 14, bold: true, pen: 'e', box: true });
  const lattice: El[] = [];
  for (let k = -Math.floor(g.x1 / l.a.d) - 3; k <= Math.floor(g.x1 / l.a.d) + 3; k++) {
    const q: P2 = [k * l.a.d, k * l.a.n];
    if (q[0] >= g.x0 && q[0] <= g.x1 && q[1] >= g.y0 && q[1] <= g.y1 && !(q[0] === x && q[1] === y)) lattice.push(dotp(`c${k}`, q, { pen: 'a', r: 4, o: 0.75 }));
  }
  b.start(say('**原点を通る直線**だから、比例のグラフ'), {
    label: '問題のグラフ',
    goal: 'グラフから、比例の式を求める',
    desc: `原点を通る、${neg ? '右下がり' : '右上がり'}の直線。式は $y=ax$ とおける`,
    fig: g.scene(line, `原点を通る、${neg ? '右下がり' : '右上がり'}の直線`),
  });
  b.add(say(`グラフは、点 $${ptMx(x, y, false, true)}$ を通る`), {
    label: '読みやすい点をさがす',
    goal: '方眼の交点を、ちょうど通る所をさがす',
    desc: `$x=#b{${x}}$ のとき $y=#c{${nMx(y)}}$ だと、はっきり読める`,
    fig: g.scene([...line, ...lattice, ...gd, P, nP], `グラフは、点 (${x}, ${alt(nMx(y))}) を通っている`),
    fresh: true,
    why: why('なぜ、方眼の交点を読むの？', '目もりの間の点は、$1.4$ か $1.5$ か、はっきりしない。**たての線とよこの線が交わる所**なら、整数で正しく読める。', [{ fig: g.scene([...line, ...lattice, P], 'グラフが通る、方眼の交点'), note: '印をつけた点は、どれも方眼の交点。どれを使っても、同じ式になる' }], '原点も交点だけれど、原点だけでは式が決まらない。原点とはちがう点を選ぼう。'),
    quiz: choose('グラフが通っている点は、どれ？', `$${v}$`, [
      Math.abs(x) !== Math.abs(y) && [`$${ptMx(y, x)}$`, '左が $x$ 座標（横）、右が $y$ 座標（たて）だよ'],
      [`$${ptMx(x, -y)}$`, `グラフは${neg ? '右下がり' : '右上がり'}。原点の右では、$y$ は${neg ? '負' : '正'}の数だよ`],
      [`$${ptMx(x + 1, y)}$`, '横の目もりを、もう一度数えよう'],
      [`$${ptMx(x, y + Math.sign(y))}$`, 'たての目もりを、もう一度数えよう'],
    ]),
  });
  b.add(eq('y', '#d{a}x'), {
    label: '式の形を決める',
    goal: '求める式を、文字を使っておく',
    desc: '原点を通る直線は、比例のグラフ。だから $y=ax$ とおける',
    fresh: true,
    quiz: choose('この直線の式は、どんな形？', '$y=ax$', [['$y=[a/x]$', neg ? '右下がりでも、原点を通る直線は比例だよ' : 'グラフは、曲線ではなく直線だよ'], ['$y=x+a$', '原点を通るので、$x=0$ のとき $y=0$ だよ'], ['$y=a$', '$x$ が変わると、$y$ も変わっているよ']]),
  });
  const nm = nameLine(g, 'nm', l, `y=${proPen(l)}`, { avoid: [P, nP, ...gd] });
  findA(b, l, Q(x), { desc: `読んだ点の $x$ 座標 $#b{${x}}$ と、$y$ 座標 $#c{${nMx(y)}}$ を入れる` });
  writeForm(b, l, { fig: g.scene([...line, P, nP, ...nm], `直線の式は ${altPro(l)}`), why: whyDown(l) });
  return b.done({
    answer: `$y=${proMx(l)}$`,
    check: `グラフは点 $${ptMx(-x, -y)}$ も通っている。式に $x=${-x}$ を入れると $y=${subLine(l, -x)}$ で、合っている！`,
    doneGoal: 'グラフの式が分かった！',
  });
}
const readRd = (v: Parameters<Mod<Rd>['read']>[0]): Rd => {
  const x0 = rNum(v.f[0], 'x 座標'),
    y0 = rNum(v.f[1], 'y 座標');
  if (!x0.n && !y0.n) throw new UserError('どの比例のグラフも原点 (0, 0) を通るので、式が決まりません。原点とはちがう点を入れてください');
  if (!x0.n) throw new UserError('y 軸の上の点（原点のほか）を通る直線は、比例のグラフではありません。x 座標を 0 でない数にしてください');
  if (!y0.n) throw new UserError('x 軸の上の点（原点のほか）を通ると、グラフは x 軸と重なり、比例になりません。y 座標を 0 でない数にしてください');
  const a = qdiv(y0, x0);
  if (Math.abs(a.n) > 12 || a.d > 12) throw new UserError('方眼の中で、交点がはっきり読めないグラフになります。12 までの整数の座標にしてください');
  /* 打った点が方眼の交点なら、右がわで読む点として使う。そうでなければ、原点にいちばん近い交点を使う */
  const ok = x0.d === 1 && y0.d === 1 && Math.abs(x0.n) <= 12 && Math.abs(y0.n) <= 12;
  const s = x0.n < 0 ? -1 : 1;
  return { k: 'read', l: { a, dec: false }, p: ok ? [s * x0.n, s * y0.n] : [a.d, a.n] };
};
export const readMod: Mod<Rd> = {
  kind: {
    k: 'read',
    name: 'グラフから式',
    group: '式を求める',
    sub: '方眼の交点を1つ読む',
    form: '原点と、点（ {0} , {1} ）\nを通るグラフの式',
    f: [
      { name: 'x 座標', ops: '-.', size: 's' },
      { name: 'y 座標', ops: '-.', size: 's' },
    ],
    ex: [vals('read', [1, 3]), vals('read', [3, 2]), vals('read', [2, -5]), vals('read', [-4, 3])],
    note: 'グラフが通っている点を、1つ入れる',
    preview: (v) => {
      const { l, p } = readRd(v),
        g = fitPlane([p, [-p[0], -p[1]]], { h: 230, least: 9, leastY: 8 });
      return g.scene([...g.line('f', qnum(l.a), 0), dotp('P', p, { pen: 'e', r: 6 })], '原点と、打った点を通る直線');
    },
  },
  read: readRd,
  text: (p) => `${p.l.a.n < 0 ? '右下がり' : '右上がり'}の比例のグラフから、式を求める`,
  ask: () => ({ text: '下の図は、比例のグラフ。$y$ を $x$ の式で表そう。' }),
  start: () => 'グラフから、比例の式を求める',
  solve: solveRead,
};
