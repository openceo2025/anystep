/* まとめ。画面には依存しない。 */
import { Q } from '../../core/rational.ts';
import { PW, at, boxAt, paper } from '../../figure/chart.ts';
import { txt, type El, type Scene } from '../../figure/scene.ts';
import { term1, termsOf } from '../../kit/algebra.ts';
import { calc, calc0 } from '../../kit/line.ts';
import { areaFig } from '../../kit/monocalc.ts';
import type { Point } from '../../kit/theme.ts';
import { vals } from '../../kit/vals.ts';
import { nMx, pMx } from '../../math/num.ts';
import { termFig } from './cards.ts';
import { tilesFig } from './tiles.ts';

/** 簡単にする前と後の値をくらべる図。左右の箱に、同じ数が出てくる */
function sameFig(x: number, y: number): Scene {
  const parts = [2 * (x + 3 * y), 3 * (x - y)],
    v = parts[0] - parts[1],
    w = -x + 9 * y;
  const els: El[] = [
    boxAt('x', 60, 6, 90, 34, { pen: 'a', fill: 0.18 }),
    txt('xt', at(105, 23), `x=${nMx(x)}`, { pen: 'a', size: 18, bold: true }),
    boxAt('y', PW - 150, 6, 90, 34, { pen: 'c', fill: 0.18 }),
    txt('yt', at(PW - 105, 23), `y=${nMx(y)}`, { pen: 'c', size: 18, bold: true }),
    boxAt('l', 2, 56, 184, 104, { pen: 'g', fill: 0.04 }),
    txt('l1', at(94, 73), '2(x+3y)-3(x-y)', { size: 17, bold: true }),
    txt('l2', at(94, 101), `2×${pMx(x + 3 * y)}-3×${pMx(x - y)}`, { size: 15 }),
    txt('l3', at(94, 138), `${nMx(v)}`, { size: 24, bold: true, pen: 'e' }),
    boxAt('r', 208, 56, 116, 104, { pen: 'g', fill: 0.04 }),
    txt('r1', at(266, 73), '-x+9y', { size: 17, bold: true }),
    txt('r2', at(266, 101), `-${pMx(x)}+9×${pMx(y)}`, { size: 15 }),
    txt('r3', at(266, 138), `${nMx(w)}`, { size: 24, bold: true, pen: 'e' }),
    txt('eq', at(197, 108), '=', { size: 20, bold: true }),
  ];
  return paper(els, 164, `x=${x}、y=${y} のとき、簡単にする前の式も後の式も ${v}`.replace(/-/g, '−'));
}

export const points: Point[] = [
  {
    title: '単項式・多項式・項',
    text: '数や文字を**かけ合わせただけ**の式が **単項式**。単項式の**たし算の形**の式が **多項式**。\n1つ1つの単項式を **項**、文字の無い項を **定数項** という。\n項は、前の**符号もふくめて**答える。',
    fig: termFig(termsOf('3x^2-5x+2'), ['x'], { open: 1, slim: true })!,
    lines: [calc0('3x^2-5x+2=3x^2+(-5x)+2')],
    warn: '$-x$ や $[x/3]$ も、単項式。$[x/3]$ は $[1/3]×x$ のことだよ。',
    ex: vals('deg', ['3x^2-5x+2'], ['term']),
  },
  {
    title: '次数と、何次式か',
    text: '単項式の **次数** は、かけ合わせている**文字の個数**。\n多項式の次数は、項の次数のうち**いちばん大きいもの**。次数が 1 なら **一次式**、2 なら **二次式**。',
    fig: termFig(termsOf('4x^2y-3xy+5'), ['x', 'y'], { open: 2, hot: 'let', foot: ['"3次"', '"2次"', '"0次"'] })!,
    warn: '数は、次数に入れない（$5^2x$ は一次式）。項の次数を、たし算もしない。3＋2＝5 で五次式、とはしない。いちばん大きい 3 をとって、**三次式**。',
    ex: vals('deg', ['4x^2y-3xy+5'], ['name']),
  },
  {
    title: '同類項をまとめる',
    text: '**文字の部分が同じ項**が、同類項。係数だけを計算して、1つにまとめる。\n$x$ と $x^2$ は指数がちがうので、同類項ではない。',
    lab: {
      params: [
        { id: 'p', name: 'x² の数', min: 0, max: 4, step: 1, init: 2 },
        { id: 'q', name: 'x の数', min: 0, max: 5, step: 1, init: 3 },
        { id: 'r', name: 'たす x の数', min: -5, max: 5, step: 1, init: 2, fmt: (v) => String(v).replace('-', '−') },
      ],
      scene: ({ p, q, r }) => {
        const ts = [term1(p, { x: 2 }, false, 'p'), term1(q, { x: 1 }, false, 'q'), term1(r, { x: 1 }, false, 'r')].filter((t) => t.c.n);
        return ts.length ? tilesFig(ts, ['x'], `x² が ${p} こ、x が ${q} こ、たす x が ${String(r).replace('-', '−')} こ のタイル`, 1) : paper([txt('z', at(PW / 2, 60), '0', { size: 28, bold: true })], 120, '0');
      },
      say: ({ p, q, r }) => {
        const c = (n: number, l: string, lead: boolean): string => (n === 0 ? '' : `${n < 0 ? '-' : lead ? '' : '+'}${Math.abs(n) === 1 ? '' : Math.abs(n)}${l}`);
        const l = c(p, 'x^2', true) + c(q, 'x', !p) + c(r, 'x', !p && !q),
          s = c(p, 'x^2', true) + c(q + r, 'x', !p);
        return `$${l || '0'}=${s || '0'}$。$x^2$ と $x$ は形がちがうので、べつべつに数える`;
      },
      hint: 'つまみで、タイルの数を変えてみよう。色のぬっていないタイルは、負の項',
    },
    warn: '$2x^2+3x$ を $5x^2$ や $5x^3$ としない。$-x$ の係数は $-1$。',
    ex: vals('calc', ['2x^2-3x-x^2+5x']),
  },
  {
    title: '多項式のたし算・ひき算',
    text: 'たし算は、そのままかっこをはずす。\nひき算は、**ひく式の全部の項の符号を変えて**、かっこをはずす。',
    lines: [calc0('(5x-3y)-(2x-4y)'), calc('5x-3y#e{-}2x#e{+}4y'), calc('3x+y')],
    warn: 'うしろの項の符号を変え忘れて、$-2x-4y$ としないように。',
    ex: vals('two', ['5x-3y', '2x-4y'], ['sub', 'col']),
  },
  {
    title: '数との乗法・除法',
    text: 'かっこの外の数は、中の**全部の項**にかける（分配法則）。わり算も、全部の項をわる。\n分数でわるときは、**逆数**をかける。',
    lines: [calc0('2(3x-y)-3(x+2y)'), calc('6x-2y-3x-6y'), calc('3x-8y')],
    warn: '前の数が負のとき、うしろの項の符号に気をつけよう。',
    ex: vals('calc', ['2(3x-y)-3(x+2y)']),
  },
  {
    title: '分数の式のたし算・ひき算',
    text: '**通分**して、1つの分数にまとめる。分子には、**かならずかっこ**をつける。',
    lines: [calc0('[2x-y/3]-[x+3y/2]'), calc('[2(2x-y)-3(x+3y)/6]'), calc('[4x-2y-3x-9y/6]'), calc('[x-11y/6]')],
    warn: '分母をはらって消してよいのは、＝ のある**方程式**だけ。式の計算では、分母を最後まで残す。',
    ex: vals('calc', ['[2x-y/3]-[x+3y/2]']),
  },
  {
    title: '単項式のかけ算',
    text: '**数どうし、文字どうし**をかける。同じ文字は、個数を数えて指数で書く。\n下の図は、たて $3a$・よこ $2b$ のような長方形の面積。',
    lab: {
      params: [
        { id: 'm', name: 'たて（a の数）', min: 1, max: 5, step: 1, init: 3 },
        { id: 'n', name: 'よこ（b の数）', min: 1, max: 5, step: 1, init: 2 },
      ],
      scene: ({ m, n }) => areaFig(m, n, 'a', 'b'),
      say: ({ m, n }) => `$${m === 1 ? '' : m}a×${n === 1 ? '' : n}b=${m * n === 1 ? '' : m * n}ab$。$ab$ の長方形が $${m}×${n}=${m * n}$ こ分`,
      hint: 'たてとよこの数を変えて、長方形の数を数えてみよう',
    },
    warn: '$(-3a)^2=9a^2$。かっこの中の $-3$ も $a$ も、2回かける。$a^2×a^3$ は $a^6$ ではなく $a^5$。',
    ex: vals('mono', ['(-3a)^2×2b']),
  },
  {
    title: '単項式のわり算',
    text: '**わる式を分母**にした分数の形にして、約分する。係数が分数のときは、**文字を分子にのせてから**逆数にする。',
    lines: [calc0('6ab÷[2/3]b'), calc('6ab÷[2b/3]'), calc('6ab×[3/2b]'), calc('[6ab×3/2b]'), calc('9a')],
    warn: '$[2/3]b$ の逆数は $[3/2b]$。文字を外に残した形にはしない。',
    ex: vals('mono', ['6ab÷[2/3]b']),
  },
  {
    title: '式の値',
    text: '**式を簡単にしてから**代入する。負の数にはかっこをつける。\n簡単にしても、値は変わらない。',
    lab: {
      params: [
        { id: 'x', name: 'x', min: -5, max: 5, step: 1, init: 3, fmt: (v) => String(v).replace('-', '−') },
        { id: 'y', name: 'y', min: -5, max: 5, step: 1, init: -2, fmt: (v) => String(v).replace('-', '−') },
      ],
      scene: ({ x, y }) => sameFig(x, y),
      say: ({ x, y }) => `左の式も右の式も、値は $${nMx(Q(-x + 9 * y))}$。右のほうが、計算がずっと少ない`,
      hint: '$x$ と $y$ を変えても、左と右の値は、いつも同じ',
    },
    warn: '比 $a:b=2:3$ だけが分かっているときは、$a=2k$、$b=3k$ とおいて代入する。$a=2$、$b=3$ とは決まらない。',
    ex: vals('val2', [3, -2, '2(x+3y)-3(x-y)']),
  },
];
