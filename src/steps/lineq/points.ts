/* まとめ。この単元の要点を9つ。うち5つは、つまみや指で動かして確かめる図。
 *   図の色は、本文と同じ：x のもの＝だいだい、y のもの・傾き＝緑、切片＝紫、求める直線＝青、決まっている点＝赤。 */
import { Q } from '../../core/rational.ts';
import { Plane } from '../../figure/graph.ts';
import { dotp, seg, txt, type El, type P2 } from '../../figure/scene.ts';
import { calc0, eq } from '../../kit/line.ts';
import type { Lab, Point } from '../../kit/theme.ts';
import { vals } from '../../kit/vals.ts';
import { nMx, qnum } from '../../math/num.ts';
import { Cvs, abPen, alt, cross, ln, lnMx, pMxy, pt, through, xy } from './base.ts';
import { whyDots } from './whys.ts';

/** 図のすみに出す、いまの式。どの図でも、直線にかくれないように下地をつける */
const corner = (g: Plane, v: string, at: 'tl' | 'tr' | 'bl' | 'br' = 'br'): El =>
  txt('cn', [at[1] === 'l' ? g.x0 : g.x1, at[0] === 't' ? g.y1 : g.y0], v, { anchor: at[1] === 'l' ? 'l' : 'r', dx: at[1] === 'l' ? 6 : -4, dy: at[0] === 't' ? 14 : v.includes('[') ? -20 : -14, size: 17, bold: true, box: true, pen: 'a' });

/* ---- 傾きを決めて、点を動かす ---- */

const slopeLab: Lab = {
  params: [
    { id: 'a', name: '傾き $a$', min: -3, max: 3, step: 1, init: 2 },
    { id: 'x', name: '点の $x$ 座標', min: -3, max: 3, step: 1, init: 2 },
    { id: 'y', name: '点の $y$ 座標', min: -4, max: 4, step: 1, init: 3 },
  ],
  scene: ({ a, x, y }) => {
    const g = new Plane({ x: [-7, 7], y: [-6, 6], sx: 1, sy: 1, nx: 2, ny: 2 }),
      b = y - a * x,
      inn = Math.abs(b) <= 6;
    return g.scene(
      [
        ...[-6, -3, 3, 6].flatMap((k, i) => g.line(`p${i}`, a, b + k, { pen: 'g', w: 1.5, dash: true, o: 0.5 })),
        ...g.line('f', a, b),
        ...(inn ? [dotp('b0', [0, b], { pen: 'd', r: 5 })] : []),
        dotp('P', [x, y], { pen: 'e', r: 8, hot: true }),
        corner(g, `y=${abPen(ln(a, b))}`, a >= 0 ? 'br' : 'bl'),
      ],
      `傾き ${alt(nMx(Q(a)))} で、点 ${alt(pMxy(pt(x, y)))} を通る直線 ${alt(lnMx(ln(a, b)))}`,
    );
  },
  say: ({ a, x, y }) => `点 $${pMxy(pt(x, y))}$ を代入：$${nMx(Q(y))}=${nMx(Q(a))}×${x < 0 ? `(${nMx(Q(x))})` : x}+b$ → $b=#d{${nMx(Q(y - a * x))}}$\n直線の式は $${lnMx(ln(a, y - a * x))}$`,
  drag: [{ id: 'P', move: (p) => ({ x: p[0], y: p[1] }) }],
  hint: '赤い点を、指で動かしてみよう。傾きが同じ直線（点線）のうち、**点を通るのは1本だけ**',
};

/* ---- 2点をドラッグする ---- */

const twoLab: Lab = {
  params: [
    { id: 'a', name: '点Aの $x$', min: -5, max: 5, step: 1, init: -3 },
    { id: 'b', name: '点Aの $y$', min: -5, max: 5, step: 1, init: -2 },
    { id: 'c', name: '点Bの $x$', min: -5, max: 5, step: 1, init: 1 },
    { id: 'd', name: '点Bの $y$', min: -5, max: 5, step: 1, init: 4 },
  ],
  scene: ({ a, b, c, d }) => {
    const g = new Plane({ x: [-7, 7], y: [-6, 6], sx: 1, sy: 1, nx: 2, ny: 2 });
    const same = a === c && b === d,
      l = same ? null : through(pt(a, b), pt(c, d));
    const [p, q] = a <= c ? ([[a, b], [c, d]] as const) : ([[c, d], [a, b]] as const);
    const stair = l && !l.h && l.a.n ? g.stair('s', p, q[0] - p[0], q[1] - p[1], {}) : [];
    return g.scene(
      [
        ...(l ? (l.h ? g.vert('f', qnum(l.h)) : g.line('f', qnum(l.a), qnum(l.b))) : []),
        ...stair,
        dotp('A', [a, b], { pen: 'e', r: 8, hot: true }),
        ...(same ? [] : [dotp('B', [c, d], { pen: 'e', r: 8, hot: true })]),
        txt('At', [a, b], 'A', { dx: a <= c ? -14 : 14, dy: -12, size: 15, bold: true, box: true, pen: 'e' }),
        ...(same ? [] : [txt('Bt', [c, d], 'B', { dx: a <= c ? 14 : -14, dy: 12, size: 15, bold: true, box: true, pen: 'e' })]),
      ],
      l ? `2点 ${alt(pMxy(pt(a, b)))} と ${alt(pMxy(pt(c, d)))} を通る直線 ${alt(lnMx(l))}` : '2つの点が重なっている',
    );
  },
  say: ({ a, b, c, d }) => {
    if (a === c && b === d) return '2つの点が重なっていると、直線は1本に決まらない';
    const l = through(pt(a, b), pt(c, d));
    if (l.h) return `$x$ 座標が同じ。たての直線 $x=${nMx(l.h)}$ になる（傾きは、数で表せない）`;
    const [x, y] = a < c ? [c - a, d - b] : [a - c, b - d];
    return `傾き $=[#c{${nMx(Q(y))}}/#b{${x}}]=${nMx(l.a)}$、切片は $#d{${nMx(l.b)}}$\n直線の式は $${lnMx(l)}$`;
  },
  drag: [
    { id: 'A', move: (p) => ({ a: p[0], b: p[1] }) },
    { id: 'B', move: (p) => ({ c: p[0], d: p[1] }) },
  ],
  hint: '2つの点を、指で動かしてみよう。同じ高さにすると？ たてにならべると？',
};

/* ---- x＝h と y＝k ---- */

const axisLab: Lab = {
  params: [
    { id: 'h', name: '$x=h$ の $h$', min: -5, max: 5, step: 1, init: 3 },
    { id: 'k', name: '$y=k$ の $k$', min: -4, max: 4, step: 1, init: 2 },
  ],
  scene: ({ h, k }) => {
    const g = new Plane({ x: [-7, 7], y: [-6, 6], sx: 1, sy: 1, nx: 2, ny: 2 });
    return g.scene(
      [
        ...g.vert('v', h, { pen: 'b', w: 3 }),
        ...g.horiz('w', k, { pen: 'c', w: 3 }),
        dotp('H', [h, k > 0 ? -3 : 3], { pen: 'b', r: 8, hot: true }),
        dotp('K', [h > 0 ? -4 : 4, k], { pen: 'c', r: 8, hot: true }),
        dotp('X', [h, k], { pen: 'k', r: 5 }),
        txt('vt', [h, k > 0 ? -5 : 5], `x=${nMx(Q(h))}`, { pen: 'b', bold: true, size: 16, box: true, dx: h > 0 ? -9 : 9, anchor: h > 0 ? 'r' : 'l' }),
        txt('wt', [h > 0 ? -6 : 6, k], `y=${nMx(Q(k))}`, { pen: 'c', bold: true, size: 16, box: true, dy: k > 0 ? 15 : -15, anchor: h > 0 ? 'l' : 'r', dx: h > 0 ? -10 : 10 }),
      ],
      `たての直線 x＝${alt(nMx(Q(h)))} と、よこの直線 y＝${alt(nMx(Q(k)))}`,
    );
  },
  say: ({ h, k }) => `$#b{x=${nMx(Q(h))}}$：$x$ 座標がいつも $${nMx(Q(h))}$。**$y$ 軸に平行**\n$#c{y=${nMx(Q(k))}}$：$y$ 座標がいつも $${nMx(Q(k))}$。**$x$ 軸に平行**`,
  drag: [
    { id: 'H', move: (p) => ({ h: p[0] }) },
    { id: 'K', move: (p) => ({ k: p[1] }) },
  ],
  hint: 'だいだいの点を左右に、緑の点を上下に動かしてみよう',
};

/* ---- 2直線の交点 ---- */

const crossLab: Lab = {
  params: [
    { id: 'a', name: '①の傾き', min: -3, max: 3, step: 1, init: 1 },
    { id: 'b', name: '①の切片', min: -4, max: 4, step: 1, init: 1 },
    { id: 'c', name: '②の傾き', min: -3, max: 3, step: 1, init: -1 },
    { id: 'd', name: '②の切片', min: -4, max: 4, step: 1, init: 3 },
  ],
  scene: ({ a, b, c, d }) => {
    const g = new Plane({ x: [-7, 7], y: [-6, 6], sx: 1, sy: 1, nx: 2, ny: 2 });
    const X = cross(ln(a, b), ln(c, d)),
      p: P2 | null = X && xy(X),
      inn = p && Math.abs(p[0]) <= 7 && Math.abs(p[1]) <= 6;
    const dup = a === c && b === d;
    return g.scene(
      [
        ...g.line('l', a, b, { pen: 'd', w: dup ? 6 : 2.6 }),
        ...g.line('m', c, d, { pen: 'e', w: 2.4 }),
        ...(inn ? [seg('gx', p, [p[0], 0], { dash: true, w: 1.5, pen: 'b', enter: 'fade' }), seg('gy', p, [0, p[1]], { dash: true, w: 1.5, pen: 'c', enter: 'fade' }), dotp('X', p, { r: 6.5, hot: true })] : []),
        dotp('B', [0, b], { pen: 'd', r: 7 }),
        ...(b === d ? [] : [dotp('D', [0, d], { pen: 'e', r: 7 })]),
      ],
      X ? `①と②は、点 ${alt(pMxy(X))} で交わる` : dup ? '①と②は、重なっている' : '①と②は、平行',
    );
  },
  say: ({ a, b, c, d }) => {
    const l = ln(a, b),
      m = ln(c, d),
      X = cross(l, m),
      head = `#d{①} $${lnMx(l)}$、#e{②} $${lnMx(m)}$\n`;
    if (!X) return head + (b === d ? '傾きも切片も同じ。2本が重なるので、解は**無数にある**' : '傾きが同じ。平行で交わらないので、**解はない**');
    return `${head}交点は $${pMxy(X)}$。連立方程式の解は $x=#b{${nMx(X[0])}}$、$y=#c{${nMx(X[1])}}$`;
  },
  drag: [
    { id: 'B', move: (p) => ({ b: p[1] }) },
    { id: 'D', move: (p) => ({ d: p[1] }) },
  ],
  hint: '2つの傾きを同じにすると、交点はどうなる？ 目もりの間で交わるときの、分数の答えも見てみよう',
};

/* ---- 3本目の直線をまわす ---- */

const L1 = ln(1, 2),
  L2 = ln(-1, 4),
  X12 = cross(L1, L2)!;
const triLab: Lab = {
  params: [{ id: 'a', name: '③の傾き $a$', min: -3, max: 5, step: 1, init: 0 }],
  scene: ({ a }) => {
    const g = new Plane({ x: [-6, 8], y: [-5, 7], sx: 1, sy: 1, nx: 2, ny: 2 }),
      l3 = ln(a, -1);
    const u = cross(L1, l3),
      w = cross(L2, l3);
    const three = u && w && !(u[0].n === X12[0].n && u[0].d === X12[0].d);
    /* 頂点が図の外にあるときも、見える所だけをぬる（図のふちで切る） */
    const ps = three ? clip([xy(X12), xy(u), xy(w)], g) : null;
    return g.scene(
      [
        ...(ps && ps.length > 2 ? [g.region('tri', ps, { pen: 'a', fill: 0.18 })] : []),
        ...g.line('l', 1, 2, { pen: 'd' }),
        ...g.line('m', -1, 4, { pen: 'e' }),
        ...g.line('k', a, -1, { pen: 'a', w: 3 }),
        dotp('X', xy(X12), { r: a === 4 ? 7 : 4.5, ...(a === 4 ? { hot: true } : {}) }),
        dotp('O', [0, -1], { pen: 'a', r: 4.5 }),
        dotp('A', a > 3 || a < -3 ? [Math.sign(a) || 1, a - 1 > 6 ? 6 : -1 + Math.abs(a)] : [1, a - 1], { pen: 'a', r: 8, hot: true }),
      ],
      three ? '3本の直線で、三角形ができている' : '3本の直線で、三角形ができていない',
    );
  },
  say: ({ a }) =>
    `#d{①} $y=x+2$、#e{②} $y=-x+4$、#a{③} $y=${a === 0 ? '-1' : `${a === 1 ? '' : a === -1 ? '-' : nMx(Q(a))}x-1`}$\n${a === 1 ? '③が①と**平行**。三角形ができない' : a === -1 ? '③が②と**平行**。三角形ができない' : a === 4 ? '3本が**1点で交わる**。三角形ができない' : 'ちがう3つの頂点があるので、三角形ができる'}`,
  drag: [{ id: 'A', move: (p) => ({ a: p[1] + 1 }) }],
  hint: '傾きを変えて、三角形がなくなるときを**3つ**見つけよう',
};
/** 多角形を、図のふちで切る */
function clip(ps: readonly P2[], g: Plane): P2[] {
  let out: P2[] = [...ps];
  const cut = (i: 0 | 1, lim: number, sg: 1 | -1): void => {
    const src = out;
    out = [];
    src.forEach((p, k) => {
      const q = src[(k + 1) % src.length],
        a = (p[i] - lim) * sg,
        b = (q[i] - lim) * sg;
      if (a <= 0) out.push(p);
      if (a * b < 0) {
        const t = a / (a - b);
        out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
      }
    });
  };
  cut(0, g.x1, 1);
  cut(0, g.x0, -1);
  cut(1, g.y1, 1);
  cut(1, g.y0, -1);
  return out;
}

/* ---- 動かない図・順に動く図 ---- */

/** グラフを読む：切片 → 階段 → 式 */
const readPlay = ((): Point['play'] => {
  const l = ln(Q(-2, 3), 2),
    C = new Cvs({ pts: { B: { p: pt(0, 2), pen: 'd', v: '2' }, P: { p: pt(3, 0), pen: 'e' } }, lines: { f: l }, stairs: { s: { from: pt(0, 2), to: pt(3, 0) } } });
  return [
    C.scene(C.line('f'), '右下がりの直線'),
    C.scene([...C.line('f'), ...C.dot('B', { hot: true })], 'y 軸の 2 を通っている'),
    C.scene([...C.line('f'), ...C.dot('B'), ...C.stair('s'), ...C.dot('P', { t: false })], '右へ 3、下へ 2 の階段'),
    C.scene([...C.line('f', { name: `y=${abPen(l)}` }), ...C.dot('B'), ...C.stair('s', { faint: true }), ...C.dot('P', { t: false })], 'y＝−3分の2x＋2 の直線'),
  ];
})();
/** 平行な直線 */
const parPlay = ((): Point['play'] => {
  const m = ln(2, 3),
    l = ln(2, -2),
    C = new Cvs({ pts: { P: { p: pt(2, 2) } }, lines: { f: l, m } });
  const base = C.line('m', { pen: 'g', name: 'y=2x+3' });
  return [C.scene([...base, ...C.dot('P', { hot: true })], 'もとの直線と、点(2, 2)'), C.scene([...base, ...C.dot('P'), ...C.line('f', { ln: m })], '同じ直線を重ねる'), C.scene([...base, ...C.dot('P', { hot: true }), ...C.line('f', { name: 'y=2x-2' })], 'そのままずらして、点を通る所で止める')];
})();
/** 整数の組：とびとびに進む */
const latPlay = ((): Point['play'] => {
  const l = ln(Q(-2, 3), 6),
    ps = [pt(3, 4), pt(6, 2), pt(9, 0)],
    C = new Cvs({ pts: { a: { p: ps[0] }, b: { p: ps[1] }, c: { p: ps[2], pen: 'g' } }, lines: { f: l }, stairs: { s: { from: ps[0], to: ps[1] }, t: { from: ps[1], to: ps[2] } }, see: [[0, 6]] });
  const st = (k: 's' | 't'): El[] => C.stair(k);
  return [
    C.scene([...C.line('f'), ...C.dot('a', { hot: true })], '1組目の点(3, 4)'),
    C.scene([...C.line('f'), ...C.dot('a'), ...st('s'), ...C.dot('b', { hot: true })], '右へ 3、下へ 2 で、2組目の点(6, 2)'),
    C.scene([...C.line('f'), ...C.dot('a'), ...C.dot('b'), ...st('t'), ...C.dot('c', { hollow: true })], '次は(9, 0)。0 は自然数ではない'),
  ];
})();

export const points: Point[] = [
  {
    title: '傾きと1点で、直線が決まる',
    text: '直線の式は $y=ax+b$。**傾き**が分かれば $a$ が決まる。\nあとは、通る点の座標を代入して、**切片** $b$ を求める。\n傾きが $3$ で、点 $(#b{2}," "#c{5})$ を通る直線なら、',
    lines: [eq('y', '#c{3}x+#d{b}'), eq('#c{5}', '3×#b{2}+#d{b}'), eq('#d{b}', '-1'), eq('y', '#c{3}x#d{-1}')],
    lab: slopeLab,
    warn: '点 $(2," "5)$ の $5$ を、そのまま $b$ にしないこと。$b$ は、$x=0$ のときの $y$。座標は、**先が $x$、あとが $y$**。',
    ex: vals('sp', [3, 2, 5], ['s']),
  },
  {
    title: '切片と1点、平行な直線',
    text: '**切片が分かっているとき**は、$b$ に入れて、点を代入して $a$ を求める。\n**平行な直線**は、傾きが等しい。もとの直線の $a$ を、そのまま使う。',
    play: parPlay,
    warn: '平行のとき同じなのは、傾きだけ。切片はちがう。',
    ex: vals('par', ['y=2x+3', 2, 2]),
  },
  {
    title: 'グラフから、式を読む',
    text: '① $y$ 軸と交わる所で**切片**を読む。\n② そこから、次に「かど」を通る点まで、右へ・上下へいくつ進むかを見て**傾き**を読む。\n切片が目もりの間にあるときは、かどを通る点を**2つ**さがす。',
    play: readPlay,
    warn: '右下がりの直線の傾きは、**負の数**。1目もりがいくつかも、はじめに見ておこう。',
    ex: vals('read', [0, 2, 3, 0]),
  },
  {
    title: '2点を通る直線、一直線上の3点',
    text: '① $[#c{yの増加量}/#b{xの増加量}]$ で**傾き**を求める。\n② どちらかの点を代入して、**切片**を求める。\n2点を $y=ax+b$ に代入して、$a$ と $b$ の**連立方程式**にしてもよい。\n**3点が一直線上**にあるときは、2点で直線の式を求めて、残りの点を代入する。\n2点 $(#b{1}," "#c{2})$、$(#b{4}," "#c{11})$ なら、',
    lines: [eq('#c{a}', '[#c{11-2}/#b{4-1}]=#c{3}'), eq('#c{2}', '3×#b{1}+#d{b}'), eq('#d{b}', '-1'), eq('y', '#c{3}x#d{-1}')],
    lab: twoLab,
    warn: '傾きは「$x$ の増加量」のほうでわる。ひく順番は、上と下でそろえる。',
    ex: vals('two', [1, 2, 4, 11], ['s']),
  },
  {
    title: '方程式 ax＋by＝c のグラフ',
    text: '方程式に合う点をぜんぶ集めると、**直線**になる。かき方は2つ。\n・$y$ について解いて、傾きと切片を使う\n・$x=0$、$y=0$ を入れて、軸との交点を2つ求める\n点が直線の上にあるなら、座標を式に入れると成り立つ。点 $(a," "7)$ が $y=2x+1$ の上にあれば、$7=2a+1$。',
    lines: [calc0('2x+3y=6'), calc0('3y=-2x+6'), calc0('y=#c{-[2/3]}x+#d{2}')],
    play: playOf(whyDots('2x+3y=6', ln(Q(-2, 3), 2))),
    warn: '$y$ の前の数でわるときは、**すべての項**をわる。',
    ex: vals('eqg', ['2x+3y=6'], ['form']),
  },
  {
    title: 'y＝k と x＝h のグラフ',
    text: '$y=k$ は、$x$ 軸に平行な**よこ**の直線。\n$x=h$ は、$y$ 軸に平行な**たて**の直線。\n$2y-8=0$ のような式は、$y=4$ になおしてからかく。',
    lab: axisLab,
    warn: '$x=3$ を、$x$ 軸に平行な線にしてしまうまちがいが多い。点を2つとって確かめよう。',
    ex: vals('eqg', ['2y-8=0'], ['form']),
  },
  {
    title: '交点と、連立方程式の解',
    text: '2直線の**交点の座標**は、2つの式を組にした**連立方程式の解**と同じ。\n$x$ 軸との交点は $y=0$、$y$ 軸との交点は $x=0$ を入れて求める。',
    lines: [calc0('y=x+1" … ①　"y=-x+3" … ②"'), calc0('x+1=-x+3'), calc0('2x=2"　だから　"#b{x=1}'), calc0('"①に入れて　"#c{y}=#b{1}+1=#c{2}')],
    lab: crossLab,
    warn: '目もりの間で交わっているときは、目分量で答えずに、計算で求める。',
    ex: vals('cross', ['y=x+1', 'y=-x+4'], ['calc']),
  },
  {
    title: '3直線と三角形',
    text: '3直線が**1点で交わる** → 2本の交点を求めて、残りの式に代入する。\n**三角形ができない** → 次のどちらか。\n・2本が**平行**　・3本が**1点で交わる**',
    lab: triLab,
    warn: '「1点で交わる」だけを考えて、**平行の場合**をわすれないこと。',
    ex: vals('notri', ['y=x+2', 'y=-x+4', 'y=ax-1']),
  },
  {
    title: '整数になる組をさがす',
    text: '$2x+3y=18$ に合う自然数の組は、$x$ に $1$ から順に入れて、**1組目**を見つける。\nあとは傾き $-[2/3]$ を使って、$x$ を $3$ 増やし、$y$ を $2$ 減らす。',
    play: latPlay,
    warn: '「自然数」に $0$ は入らない。「$0$ 以上の整数」なら入る。',
    ex: vals('lat', ['2x+3y=18'], ['nat']),
  },
];
/** 「なぜ？」の動く図を、まとめでも使う */
function playOf(w: ReturnType<typeof whyDots>): Point['play'] {
  const b = w.blocks.find((x) => 'play' in x);
  return b && 'play' in b ? b.play : undefined;
}
