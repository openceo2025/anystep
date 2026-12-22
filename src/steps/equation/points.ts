/* まとめ：方程式の要点。てんびんの図で「両辺に同じことをする」を見せる。画面には依存しない。 */
import { circ, curve, dim, poly, seg, txt, type El, type P2, type Pen, type Scene } from '../../figure/scene.ts';
import { eq } from '../../kit/line.ts';
import type { Point } from '../../kit/theme.ts';
import { nodesOf, type Vals } from '../../kit/vals.ts';

/* ---- てんびん ---- */

/** 皿にのせるもの：x の箱の数と、重さ1のおもりの数 */
interface Pan {
  x: number;
  n: number;
  /** 皿の下に書く式（mx） */
  t: string;
  /** 目立たせる（いまから取りのぞく）おもりの数・x の箱の数（うしろから数える） */
  hotN?: number;
  hotX?: number;
}
const TOP = 2.5,
  ARM = 3.05,
  DROP = 2.75,
  HALF = 1.95,
  XB = 0.98,
  U = 0.6;

function panEls(id: string, end: P2, p: Pan): El[] {
  const y = end[1] - DROP,
    cx = end[0];
  const cols = Math.ceil(p.n / 2),
    w = p.x * XB + cols * U + (p.x && cols ? 0.12 : 0);
  const out: El[] = [
    seg(`${id}s1`, end, [cx - HALF, y], { pen: 'g', w: 1.3 }),
    seg(`${id}s2`, end, [cx + HALF, y], { pen: 'g', w: 1.3 }),
    curve(
      `${id}p`,
      [
        [cx - HALF, y],
        [cx - HALF + 0.35, y - 0.26],
        [cx + HALF - 0.35, y - 0.26],
        [cx + HALF, y],
      ],
      { w: 2.2 },
    ),
    seg(`${id}p0`, [cx - HALF, y], [cx + HALF, y], { w: 2.2 }),
  ];
  let x = cx - w / 2;
  for (let i = 0; i < p.x; i++) {
    const hot = i >= p.x - (p.hotX ?? 0),
      pen: Pen = hot ? 'e' : 'a';
    out.push(poly(`${id}x${i}`, box(x + 0.04, y + 0.05, XB - 0.08), { pen, fill: 0.16, hot, enter: 'fade' }), txt(`${id}xt${i}`, [x + XB / 2, y + XB / 2], 'x', { pen, size: 17 }));
    x += XB;
  }
  if (p.x && cols) x += 0.12;
  for (let i = 0; i < p.n; i++) {
    const hot = i >= p.n - (p.hotN ?? 0);
    out.push(poly(`${id}u${i}`, box(x + Math.floor(i / 2) * U + 0.04, y + 0.05 + (i % 2) * U, U - 0.08), { pen: hot ? 'e' : 'b', fill: 0.3, hot, w: 1.6, enter: 'fade' }));
  }
  out.push(txt(`${id}t`, [cx, y - 0.26], p.t, { dy: 17, size: 17 }));
  return out;
}
const box = (x: number, y: number, s: number): P2[] => [
  [x, y],
  [x + s, y],
  [x + s, y + s],
  [x, y + s],
];
/** てんびん。d は「左の重さ − 右の重さ」（かたむきは、その符号と大きさで決まる） */
export function scaleFig(L: Pan, R: Pan, d: number, say: string): Scene {
  const a = (Math.max(-11, Math.min(11, d * 2.4)) * Math.PI) / 180;
  const l: P2 = [-ARM * Math.cos(a), TOP - ARM * Math.sin(a)],
    r: P2 = [ARM * Math.cos(a), TOP + ARM * Math.sin(a)];
  return {
    view: { x0: -5.1, x1: 5.1, y0: -2.2, y1: 3.1 },
    h: 214,
    pad: [6, 8, 8, 8],
    alt: say,
    els: [
      seg('post', [0, TOP], [0, -1.75], { w: 3 }),
      seg('base', [-0.85, -1.75], [0.85, -1.75], { w: 3 }),
      seg('beam', l, r, { w: 3 }),
      circ('pin', [0, TOP], 0.14, { fill: 1, pen: d === 0 ? 'c' : 'k' }),
      ...panEls('L', l, L),
      ...panEls('R', r, R),
      txt('rel', [0, -2.02], d === 0 ? '=' : d > 0 ? '>' : '<', { size: 20, bold: true, pen: d === 0 ? 'c' : 'g', dy: 6 }),
    ],
  };
}

/* ---- 分配法則の面積の図 ---- */
function areaFig(): Scene {
  const w = 3.2,
    c = 2.1,
    h = 1.5;
  return {
    view: { x0: -0.6, x1: w + c + 0.3, y0: -0.2, y1: h + 0.5 },
    h: 118,
    alt: 'たて2、よこ x+3 の長方形を、2x と 6 に分けた図',
    els: [
      poly('a', [[0, 0], [w, 0], [w, h], [0, h]], { pen: 'a', fill: 0.14 }),
      poly('b', [[w, 0], [w + c, 0], [w + c, h], [w, h]], { pen: 'b', fill: 0.16 }),
      txt('ta', [w / 2, h / 2], '2x', { pen: 'a', size: 20 }),
      txt('tb', [w + c / 2, h / 2], '6', { pen: 'b', size: 20 }),
      dim('dx', [0, h], [w, h], 'x', { off: 12, pen: 'a' }),
      dim('d3', [w, h], [w + c, h], '3', { off: 12, pen: 'b' }),
      txt('t2', [0, h / 2], '2', { dx: -13, size: 17 }),
    ],
  };
}

/** 例題（方程式）。左辺と右辺を、入力の画面で打つのと同じ形で書く */
const ex = (L: string, R: string): Vals => ({ k: 'eq', f: [nodesOf(L), nodesOf(R)], o: [] });

export const points: Point[] = [
  {
    title: '方程式と、その解',
    text: '$x$ に入れる数によって、成り立ったり、成り立たなかったりする等式を **方程式** という。\n成り立たせる $x$ の値が、方程式の **解**。解を求めることを、方程式を **解く** という。',
    lab: {
      params: [{ id: 'x', name: '$x$', min: 0, max: 6, step: 1, init: 1 }],
      scene: ({ x }) => scaleFig({ x: 2, n: 1, t: `2×#a{${x}}+1=${2 * x + 1}` }, { x: 0, n: 7, t: '7' }, 2 * x + 1 - 7, `てんびん：左に 2x+1、右に 7。x が ${x} のとき、左の重さは ${2 * x + 1}`),
      say: ({ x }) =>
        x === 3
          ? '$x=3$ で、つりあった！ $2x+1=7$ の **解** は $x=3$'
          : `$x=${x}$ のとき、左辺は $${2 * x + 1}$、右辺は $7$。${x < 3 ? 'まだ、右のほうが重い' : '左のほうが、重くなった'}`,
      hint: '$2x+1=7$ のてんびん。$x$ の値を変えて、つりあうところをさがそう',
    },
  },
  {
    title: '等式の性質',
    text: 'つりあっているてんびんは、両方に **同じこと** をしても、つりあったまま。\n**①** 両辺に同じ数をたす\n**②** 両辺から同じ数をひく\n**③** 両辺に同じ数をかける\n**④** 両辺を同じ数でわる（$0$ ではわれない）\nこの4つを使えば、$x=$（数）の形にできる。',
    play: [
      scaleFig({ x: 1, n: 3, t: 'x+3' }, { x: 0, n: 7, t: '7' }, 0, 'てんびん：左に x と 3、右に 7。つりあっている'),
      scaleFig({ x: 1, n: 3, t: 'x+3#e{-3}', hotN: 3 }, { x: 0, n: 7, t: '7#e{-3}', hotN: 3 }, 0, '両方から、3 ずつ取りのぞく'),
      scaleFig({ x: 1, n: 0, t: 'x' }, { x: 0, n: 4, t: '4' }, 0, '左に x、右に 4。つりあったまま'),
    ],
  },
  {
    title: '移項',
    text: '等式の性質を使うと、項は **符号を変えて、＝ の反対がわへ** 動かせる。これが **移項**。\n$x$ の項は左辺に、数の項は右辺に集めよう。',
    lines: [eq('5x#e{-8}', '#a{2x}+4'), eq('5x#a{-2x}', '4#e{+8}'), eq('3x', '12'), eq('x', '4')],
    warn: '符号が変わるのは、＝ をこえた項だけ。動いていない $5x$ と $4$ は、そのまま。',
    ex: ex('5x-8', '2x+4'),
  },
  {
    title: '$x$ の係数でわる',
    text: '最後に、$x$ についている数（**係数**）で、両辺をわる。$2x=6$ なら、両方を同じ2つの組に分けて、1組ぶんを見る。',
    play: [
      scaleFig({ x: 2, n: 0, t: '2x' }, { x: 0, n: 6, t: '6' }, 0, 'てんびん：左に x が 2つ、右に 6。つりあっている'),
      scaleFig({ x: 2, n: 0, t: '2x#e{÷2}', hotX: 1 }, { x: 0, n: 6, t: '6#e{÷2}', hotN: 3 }, 0, '両方を 2つの組に分ける'),
      scaleFig({ x: 1, n: 0, t: 'x' }, { x: 0, n: 3, t: '3' }, 0, '左に x、右に 3。つりあったまま'),
    ],
    warn: '$-3x=12$ なら、$-3$ のまま、両辺をわって $x=-4$。移項のように $+3$ に変えたり、$12$ に $3$ をたしたりしない。',
    ex: ex('-3x', '12'),
  },
  {
    title: 'かっこがあるとき',
    text: '**分配法則** で、かっこをはずしてから解く。かっこの前の数を、中の **すべての項** にかける。',
    fig: areaFig(),
    lines: [eq('#k{2}(x#b{+3})', '10'), eq('2x#b{+6}', '10'), eq('2x', '4'), eq('x', '2')],
    warn: '$-(x-3)$ のように、かっこの前が $-$ のときは、中のすべての項の符号が変わって $-x+3$ になる。',
    ex: ex('2(x+3)', '10'),
  },
  {
    title: '小数や分数があるとき',
    text: '両辺に同じ数をかけて、**整数だけの式** にしてから解く。\n小数なら $10$ 倍や $100$ 倍。分数なら、分母の **最小公倍数** をかける（**分母をはらう** という）。',
    lines: [eq('[x/2]-1', '[x/3]'), eq('([x/2]-1)#e{×6}', '[x/3]#e{×6}'), eq('3x-6', '2x'), eq('x', '6')],
    warn: '整数の項（上の式の $-1$）にも、わすれずにかける。',
    ex: ex('[x/2]-1', '[x/3]'),
  },
  {
    title: '解く順番',
    text: '**①** 小数・分数をなくす\n**②** かっこをはずす\n**③** 移項する\n**④** 計算して $ax=b$ の形にする\n**⑤** $x$ の係数でわる\nいらないところは、とばしてよい。最後に、もとの式の $x$ に答えを入れて、左辺と右辺が等しくなるか **たしかめる** と安心。',
    ex: ex('[2x+3/4]', 'x-[1/2]'),
  },
  {
    title: '解がないとき・いつでも成り立つとき',
    text: '移項すると、$x$ の項が消えてしまう方程式もある。',
    lab: {
      params: [
        { id: 'x', name: '$x$', min: 0, max: 6, step: 1, init: 2 },
        { id: 'c', name: '右の数', min: 1, max: 6, step: 1, init: 1 },
      ],
      scene: ({ x, c }) => scaleFig({ x: 2, n: 3, t: `2×#a{${x}}+3=${2 * x + 3}` }, { x: 2, n: c, t: `2×#a{${x}}+${c}=${2 * x + c}` }, 3 - c, `てんびん：左に 2x+3、右に 2x+${c}。x が ${x} のとき、左は ${2 * x + 3}、右は ${2 * x + c}`),
      say: ({ c }) =>
        c === 3
          ? '$2x+3=2x+3$ は、$x$ が **どんな数でも成り立つ**'
          : `$2x+3=2x+${c}$ は、$x$ を変えても、いつも ${c < 3 ? '左' : '右'}が $${Math.abs(3 - c)}$ 大きい。だから **解はない**`,
      hint: '$x$ を動かしても、かたむきは変わらない。右の数を変えると、どうなる？',
    },
    warn: 'テストで $0=4$ のような式になったら、まず計算まちがいがないか見直そう。まちがいがなければ「解はない」。',
  },
];
