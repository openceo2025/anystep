/* まとめ。この単元の要点を9つ。うち4つは、つまみや指で動かして確かめる図。画面には依存しない。
 * 動く図は、例題と同じ手（simul.ts）と同じ図（tiles.ts）から取り出している。だから、例題と同じ見た目・同じ動きになる。 */
import { Q } from '../../core/rational.ts';
import { PW, at, boxAt, paper } from '../../figure/chart.ts';
import { Plane } from '../../figure/graph.ts';
import { dotp, seg, txt, type El, type Pen, type Scene } from '../../figure/scene.ts';
import { itemsOf, type Item } from '../../kit/algebra.ts';
import { steps } from '../../kit/build.ts';
import { ctr, type Line } from '../../kit/line.ts';
import { EQ_PEN, Simul, ptMx, type SimulAt, type SimulMethod } from '../../kit/simul.ts';
import type { Lab, Point } from '../../kit/theme.ts';
import { vals } from '../../kit/vals.ts';
import { mWidth, mx, plain } from '../../math/m.ts';
import { nMx } from '../../math/num.ts';
import { flowDemo } from './coefs.ts';
import { expr } from './make.ts';
import { threeBars, twoTables, type Col } from './maps.ts';
import { TileFig, tilesFor, type TileView } from './tiles.ts';

const alt = (s: string): string => plain(mx(s)).replace(/\s+/g, '');

/* ---- 例題の手から、図のコマと行を取り出す ---- */

function framesOf(e1: string, e2: string, method: SimulMethod, want: readonly SimulAt[]): { play: Scene[]; lines: (at: SimulAt) => Line[] } {
  const S = new Simul(e1, e2),
    T = tilesFor(S, { method }),
    b = steps(),
    ats: SimulAt[] = [];
  b.start(S.lines(), { label: '問題', fig: T.start });
  S.solve(b, {
    method,
    fig: (v) => {
      ats.push(v.at);
      return T.fig(v);
    },
  });
  const st = b.done({ answer: S.answer() }).S.slice(1);
  const k = (a: SimulAt): number => ats.indexOf(a);
  return { play: [T.start, ...want.map((a) => st[k(a)].fig!)], lines: (a) => st[k(a)].lines };
}

/* ---- 1. 2つの表から、共通の組をさがす ---- */

const XS = [0, 1, 2, 3, 4, 5, 6];
const f1 = (x: number): number => 7 - x,
  f2 = (x: number): number => 2 * x - 2;
const commonLab: Lab = {
  params: [{ id: 'x', name: '$x$ の値', min: 0, max: 6, step: 1, init: 1 }],
  scene: ({ x }) => {
    const hit = f1(x) === f2(x);
    const cols = (f: (x: number) => number): Col[] => XS.map((v) => ({ x: nMx(v), y: nMx(f(v)), ...(v === x ? { fill: hit ? ('c' as const) : ('b' as const) } : {}) }));
    return twoTables({ name: '"①　"x+y=7', cols: cols(f1) }, { name: '"②　"2x-y=2', cols: cols(f2) }, { pick: x, alt: `x＋y＝7 と 2x−y＝2 の解の表。x＝${x} のとき、①は y＝${f1(x)}、②は y＝${alt(nMx(f2(x)))}` });
  },
  say: ({ x }) => (f1(x) === f2(x) ? `$x=${x}$ のとき、①も②も $y=${f1(x)}$。\n$(${x}, ${f1(x)})$ が**共通の組**。これが、連立方程式の解` : `$x=${x}$ のとき、①は $y=${f1(x)}$、②は $y=${nMx(f2(x))}$。\n$y$ がちがうので、**共通の組ではない**`),
  hint: 'つまみを動かして、①と②で $y$ が同じになる所をさがそう',
};

/* ---- 3. 何倍にすると、係数がそろうか ---- */

const E1 = [3, 2, 12] as const,
  E2 = [2, 3, 13] as const;
const LOOK = new Simul('x+y=0', 'x-y=0').look;
const scaleView = (m: number, n: number): TileView => {
  const row = (i: 0 | 1, k: number): TileView['rows'][number] => {
    const [a, b, c] = (i ? E2 : E1).map((v) => v * k);
    const L = itemsOf(expr(a, b)).map((t, j): Item => ({ ...t, id: `s${i}${j}` })),
      R = itemsOf(nMx(c)).map((t): Item => ({ ...t, id: `s${i}n` }));
    return { id: `r${i}`, tag: `${i ? '②' : '①'}${k > 1 ? `×${k}` : ''}`, L, R };
  };
  const ring = [...(E1[0] * m === E2[0] * n ? ['s00', 's10'] : []), ...(E1[1] * m === E2[1] * n ? ['s01', 's11'] : [])];
  return { rows: [row(0, m), row(1, n)], cols: true, ring, alt: `タイルの図。①を${m}倍、②を${n}倍した2つの式` };
};
const KS = [1, 2, 3, 4];
let scaleFig: TileFig | null = null;
const scaleLab: Lab = {
  params: [
    { id: 'm', name: '①を', min: 1, max: 4, step: 1, init: 1, fmt: (v) => `${v}倍` },
    { id: 'n', name: '②を', min: 1, max: 4, step: 1, init: 1, fmt: (v) => `${v}倍` },
  ],
  scene: ({ m, n }) => {
    scaleFig ??= new TileFig(['x', 'y'], LOOK, KS.flatMap((p) => KS.map((q) => scaleView(p, q))));
    return scaleFig.first(scaleView(m, n));
  },
  say: ({ m, n }) => {
    const x = [E1[0] * m, E2[0] * n],
      y = [E1[1] * m, E2[1] * n];
    if (x[0] === x[1]) return `$x$ の係数が、どちらも $${x[0]}$ に**そろった**。\n同じ符号だから、ひけば $x$ が消える`;
    if (y[0] === y[1]) return `$y$ の係数が、どちらも $${y[0]}$ に**そろった**。\n同じ符号だから、ひけば $y$ が消える`;
    return `$x$ の係数は $${x[0]}$ と $${x[1]}$、$y$ の係数は $${y[0]}$ と $${y[1]}$。\nまだ、どちらもそろっていない`;
  },
  hint: '①を何倍、②を何倍にすると、係数がそろうかな。答えは2通りあるよ',
};

/* ---- 5. 見分け方 ---- */

interface Pick2 {
  e: readonly [string, string];
  /** 目をつける式（0 が①。2 は両方） */
  cue: 0 | 1 | 2;
  how: 'sub' | 'add' | 'both';
  say: string;
}
const WAYS: readonly Pick2[] = [
  { e: ['y=2x-3', '3x+2y=8'], cue: 0, how: 'sub', say: '①が $y=$… の形。②の $y$ に、**そのまま入れられる**' },
  { e: ['2x+3y=12', '5x-3y=9'], cue: 2, how: 'add', say: '$y$ の係数が $3$ と $-3$。**たすだけ**で、$y$ が消える' },
  { e: ['3x-y=4', 'x=2y-7'], cue: 1, how: 'sub', say: '②が $x=$… の形。①の $x$ に、**そのまま入れられる**' },
  { e: ['3x+4y=10', '2x-3y=1'], cue: 2, how: 'add', say: 'どちらも $ax+by=c$ の形。代入法だと分数が出るので、**係数をそろえて**消す' },
  { e: ['2y=4x-6', '3x+2y=8'], cue: 0, how: 'sub', say: '$2y$ が、②にもある。$2y$ を**まとめて置きかえられる**' },
  { e: ['x+2y=8', '3x+5y=21'], cue: 0, how: 'both', say: '①の $x$ の係数が $1$。$x=8-2y$ に変えて代入しても、①を $3$ 倍してひいてもよい。**どちらでも同じくらい**の手間' },
];
const wayLab: Lab = {
  params: [{ id: 'n', name: '例', min: 1, max: WAYS.length, step: 1, init: 1, fmt: (v) => `${v}` }],
  scene: ({ n }) => {
    const w = WAYS[Math.min(WAYS.length, Math.max(1, n)) - 1];
    const EW = 158,
      EH = 36,
      BW = 104,
      BX = PW - BW - 2,
      BH = 40;
    const els: El[] = [];
    w.e.forEach((e, i) => {
      const lit = w.cue === 2 || w.cue === i,
        y = 6 + i * (EH + 14),
        pen: Pen = lit ? EQ_PEN[i] : 'g';
      els.push(
        txt(`g${i}`, at(11, y + EH / 2), `"${'①②'[i]}"`, { size: 14, pen: 'g', enter: 'none' }),
        boxAt(`e${i}`, 26, y, EW, EH, { pen, fill: lit ? 0.12 : 0.03, w: lit ? 2.4 : 1.4, enter: 'none', ...(lit ? { hot: true } : {}) }),
        txt(`v${i}`, at(26 + EW / 2, y + EH / 2), e, { size: Math.min(17, (EW - 14) / mWidth(mx(e))), enter: 'none' }),
      );
    });
    const ways: [string, string, Pen, boolean][] = [
      ['sub', '"代入法"', 'c', w.how !== 'add'],
      ['add', '"加減法"', 'a', w.how !== 'sub'],
    ];
    ways.forEach(([id, name, pen, on], i) => {
      const y = 4 + i * (BH + 10);
      els.push(
        boxAt(`w${id}`, BX, y, BW, BH, { pen: on ? pen : 'g', fill: on ? 0.24 : 0, w: on ? 2.6 : 1.2, enter: 'none', ...(on ? { hot: true } : { o: 0.45 }) }),
        txt(`t${id}`, at(BX + BW / 2, y + BH / 2), name, { size: 16, bold: on, pen: on ? pen : 'g', enter: 'none', ...(on ? {} : { o: 0.55 }) }),
      );
      /* 目をつける式から、合う方法へ矢印をのばす。2つの式から出るときは、着く所を少しずらす */
      const from = w.cue === 2 ? [0, 1] : [w.cue];
      if (on) from.forEach((k) => els.push(seg(`a${id}${k}`, at(26 + EW + 5, 6 + k * (EH + 14) + EH / 2), at(BX - 5, y + BH / 2 + (from.length > 1 ? (k === i ? 3 : -9) : 0)), { ends: '>', pen, w: 2.8, enter: 'fade' })));
    });
    return paper(els, 98, `連立方程式 ${w.e.map(alt).join('、')} には、${w.how === 'both' ? 'どちらの方法も' : w.how === 'sub' ? '代入法が' : '加減法が'}合うことを示す図`);
  },
  say: ({ n }) => WAYS[Math.min(WAYS.length, Math.max(1, n)) - 1].say,
  hint: 'つまみで例を切りかえて、先に「どちらかな」と予想してみよう',
};

/* ---- 9. 2つの直線を動かす ---- */

/** ①は x+y=6 で動かない。②は ax+y=b */
const cross = (a: number, b: number): { x: { n: number; d: number }; y: { n: number; d: number } } | null => {
  if (a === 1) return null;
  const x = Q(b - 6, a - 1);
  return { x, y: Q(6 * (a - 1) - (b - 6), a - 1) };
};
const lineLab: Lab = {
  params: [
    { id: 'a', name: '②の $x$ の係数', min: -1, max: 3, step: 1, init: 2 },
    { id: 'b', name: '②の右辺', min: 2, max: 10, step: 1, init: 8 },
  ],
  scene: ({ a, b }) => {
    const g = new Plane({ x: [-6, 9], y: [-3, 12], sx: 1, sy: 1, nx: 2, ny: 2, h: 250 });
    const c = cross(a, b),
      same = a === 1 && b === 6;
    const p = c ? ([c.x.n / c.x.d, c.y.n / c.y.d] as const) : null;
    return g.scene(
      [
        ...g.line('l1', -1, 6, { pen: EQ_PEN[0], w: same ? 7 : 2.6 }),
        ...g.line('l2', -a, b, { pen: EQ_PEN[1], w: 2.6 }),
        g.tag('n1', [-5.5, 11.5], '"①"', { pen: EQ_PEN[0], dx: 15, dy: 0 }),
        g.tag('n2', [0, b], '"②"', { pen: EQ_PEN[1], dx: -20, dy: 0 }),
        dotp('q', [0, b], { pen: EQ_PEN[1], r: 7, hot: true }),
        ...(p ? g.pt('X', [p[0], p[1]], ptMx(c!.x, c!.y), { pen: 'k', r: 5.5, dx: 12, dy: a > 1 ? -2 : -13, anchor: 'l' }) : []),
      ],
      `①の x＋y＝6 と、②の ${alt(eq2(a, b))} の直線のグラフ。${p ? `点（${alt(nMx(c!.x))}, ${alt(nMx(c!.y))}）で交わる` : same ? 'ぴったり重なる' : '平行で交わらない'}`,
    );
  },
  say: ({ a, b }) => {
    const c = cross(a, b),
      head = `①は $x+y=6$、②は $${eq2(a, b)}$\n`;
    if (c) return `${head}交わる点は $${ptMx(c.x, c.y)}$。どちらの式にも合う、**ただ1つの組**`;
    return b === 6 ? `${head}ぴったり**重なる**。同じ式なので、**解は無数にある**` : `${head}どこまでいっても**平行**で、交わらない。だから、**解はない**`;
  },
  drag: [{ id: 'q', move: (p) => ({ b: p[1] }) }],
  hint: '赤い点を上下に動かすと、②の直線が動く。$x$ の係数を $1$ にすると、どうなるかな',
};
const eq2 = (a: number, b: number): string => `${expr(a, 1)}=${b}`;

/* ---- まとめ ---- */

const ADD = framesOf('3x+2y=16', 'x+2y=8', 'add', ['stack', 'flip', 'zero', 'sum']);
const SUB = framesOf('y=2x-3', '3x+2y=8', 'sub', ['pick', 'plug', 'open']);

export const points: Point[] = [
  {
    title: '二元一次方程式と連立方程式の解',
    text: '**二元一次方程式** …… $x+y=7$ のように、文字が2つある等式。成り立たせる $x$ と $y$ の**組**が解で、いくらでもある。\n**連立方程式** …… 2つの式を組にしたもの。**どちらの式も**成り立たせる組が、その解。',
    lab: commonLab,
    warn: '①だけで確かめて、終わりにしないように。答えは、$x$ だけでなく、$x$ と $y$ の**組**で書く。',
    ex: vals('tbl', ['x+y=7', '2x-y=2']),
  },
  {
    title: '加減法：たすか、ひくか',
    text: '左辺どうし・右辺どうしを、たしたりひいたりして、文字を1つ消す（**消去する**）のが **加減法**。\n消したい文字の係数の符号が、**ちがえばたす**、**同じならひく**。',
    play: ADD.play,
    lines: ADD.lines('sum'),
    warn: 'ひくときは、下の式の**ぜんぶの項**の符号が変わる。後ろの項と右辺を、わすれないように。',
    ex: vals('sys', ['3x+2y=16', 'x+2y=8'], ['add']),
  },
  {
    title: '係数をそろえてから、消す',
    text: 'そのままでは消えないときは、式の**両辺を何倍か**して、消したい文字の係数をそろえる。\n両方の式に数をかけるときは、係数の **最小公倍数** にそろえるとよい。',
    lab: scaleLab,
    warn: '右辺にも、同じ数をかけるのをわすれないように。',
    ex: vals('sys', ['3x+2y=12', '2x+3y=13'], ['add']),
  },
  {
    title: '代入法：（ ）をつけて入れる',
    text: '$y=2x-3$ は、「$y$ と $2x-3$ は**同じ数**」ということ。\nもう一方の式の $y$ を $2x-3$ に**置きかえる**と、$y$ が消える。これが **代入法**。',
    play: SUB.play,
    lines: [ctr('3x+2#c{y}=8'), ctr('3x+2(#d{2x-3})=8'), ctr('3x+4x-6=8')],
    warn: '（ ）をつけないと、後ろの $-3$ に、前の $2$ をかけわすれてしまう。',
    ex: vals('sys', ['y=2x-3', '3x+2y=8'], ['sub']),
  },
  {
    title: '加減法と代入法の見分け方',
    text: '**どちらで解いても、答えは同じ**。式の形を見て、手が少ないほうをえらぼう。\n$y=$… や $x=$… の形があれば代入法、$ax+by=c$ の形がならんでいれば加減法。',
    lab: wayLab,
    ex: vals('sys', ['3x-y=4', 'x=2y-7'], ['auto']),
  },
  {
    title: 'かっこ・小数・分数は、先に整える',
    text: '**かっこ** …… 分配法則ではずす。\n**小数** …… 両辺を $10$ 倍、$100$ 倍する。\n**分数** …… 両辺に分母の**最小公倍数**をかける（分母をはらう）。',
    lines: [ctr('#e{10×}0.3x+#e{10×}0.2y=#e{10×}1.3'), ctr('3x+2y=13'), ctr('#e{6×}[x/2]-#e{6×}[y-1/3]=#e{6×}2'), ctr('3x-2(y-1)=12')],
    warn: '右辺や、整数の項にも同じ数をかける。分子が $y-1$ のように2つの項なら、**かっこをつける**。',
    ex: vals('sys', ['[x/2]-[y-1/3]=2', 'x+y=10'], ['add']),
  },
  {
    title: 'いろいろな形は、いつもの形に直す',
    text: '**A＝B＝C** …… 2つの式の**組を2つ**つくる。数だけの式があれば、それを2回使うと計算がらく。\n**比例式** …… $x:y=3:2$ なら、外どうし・内どうしをかけて $2x=3y$。\n**分母に文字** …… $[1/x]=\\X$、$[1/y]=\\Y$ とおいて、先に $\\X$ と $\\Y$ を求める。',
    fig: threeBars(['3x+2y', '5x-y', '13'], { pairs: [[0, 2], [1, 2]], alt: '長さが同じ3本の帯。3x+2y＝13 を①、5x−y＝13 を②とする図' }),
    warn: '$\\X$ の値は、まだ答えではない。$[1/x]=\\X$ にもどして、$x$ を求めよう。',
    ex: vals('abc', ['3x+2y', '5x-y', '13']),
  },
  {
    title: '解から、式の係数を求める',
    text: '解は、式を成り立たせる値の組。解が分かっているときは、先に $x$ と $y$ に**入れて**、$a$ と $b$ だけの式に直す。\n2組の連立方程式の**解が同じ**ときは、$a$ も $b$ も無い2つの式から解く。',
    play: flowDemo(),
    lines: [ctr('ax+by=7"　（"x=2"、"y=3"）"'), ctr('2a+3b=7')],
    warn: '$x$ と $y$ の値を、逆に入れないように。求めた $a$ と $b$ は、**もとの式**で確かめよう。',
    ex: vals('coef', ['ax+by=7', 'bx+ay=8', 2, 3]),
  },
  {
    title: '解が1組に決まらないとき',
    text: '解の組を点でとると、**直線**になる。\n連立方程式の解は、①と②の直線が**交わる点**。\n**平行**なら、解はない。**重なる**なら、解は無数にある。',
    lab: lineLab,
    warn: '計算して $0=0$ になったら「$x=0$、$y=0$」ではなく、「解は**無数にある**」。$0=5$ のようになったら「解は**ない**」。',
    ex: vals('sys', ['2x-y=3', '4x-2y=1'], ['add']),
  },
];
