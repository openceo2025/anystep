/* まとめ（要点）。習う順にならべる。画面には依存しない。
 *
 * 核は2つ：「同じ文字の項だけが、1つになる」「かっこの前の数は、中の全部の項に配られる」。
 * どちらも、つまみや指で動かして確かめられる図にしてある。 */
import { keepDenFigs } from '../../kit/fracexp.ts';
import { calc, calc0, ctr } from '../../kit/line.ts';
import type { Point } from '../../kit/theme.ts';
import { vals } from '../../kit/vals.ts';
import { AREA, areaLab, lengthArea, minusBars, sameScene, shareScenes, unlikeScene } from './figs.ts';

const times = (k: number): string => `${k === 1 ? '' : k}x`;

export const points: Point[] = [
  {
    title: '項と係数',
    text: '式を ＋ の所で切った、1つ1つを **項**という。文字にかけてある数を **係数**という。\n符号も、項や係数にふくめる。',
    lines: [calc0('3x-5"　→　"#a{3x}"、"#b{-5}'), calc0('3x=#e{3}×x'), calc0('-x=#e{(-1)}×x'), calc0('[x/3]=#e{[1/3]}×x')],
    warn: '$-x$ の係数は $-1$、$[x/3]$ の係数は $[1/3]$。$1$ は、書くのをはぶいてあるだけだよ。',
    ex: vals('terms', ['3x-5']),
  },
  {
    title: '一次式',
    text: '文字が **1つだけ**かけてある項を **一次の項**という。\n一次の項だけの式や、一次の項と数でできた式が **一次式**。',
    lines: [calc0('5x-2=5×#a{x}-2"　… 一次式"'), calc0('x^2+1=#e{x×x}+1"　… ちがう"'), calc0('[6/x]=6÷#e{x}"　… ちがう"')],
    play: lengthArea('x', 'x'),
    warn: '$2x$ と $x^2$ はちがう。$2x$ は $x$ が2個分、$x^2$ は $x×x$。',
    ex: vals('pick', ['3x-5', 'x^2+1', '[x/2]+3', '[6/x]']),
  },
  {
    title: '同じ文字の項は、1つにできる',
    text: '**文字の部分が同じ項**は、係数を計算して1つにまとめる。文字は、そのまま残す。',
    lines: [calc0('#a{2x}#a{+3x}'), calc('(2+3)x'), calc('5x')],
    lab: {
      params: [{ id: 'x', name: 'x の長さ', min: 0.5, max: 3, step: 0.5, init: 2, fmt: (v) => String(v) }],
      scene: ({ x }) => sameScene(2, 3, 'x', x, 3),
      say: ({ x }) => `$x=${x}$ のとき、\n$2x+3x=${2 * x}+${3 * x}=${5 * x}$\n$5x=${5 * x}$。**いつも同じ**`,
      hint: '$x$ の長さを変えてみよう。上と下の長さは、ずれるかな？',
    },
    warn: '$2x+3x$ は $5x$。$5x^2$ や $6x$ にはならないよ。',
    ex: vals('calc', ['3x-5+2x+4']),
  },
  {
    title: '3x と 5 は、まとめられない',
    text: '$3x$ は「$x$ が3個」、$5$ は「$1$ が5個」。**種類がちがう**ので、$3x+5$ のままで答えになる。',
    lab: {
      params: [{ id: 'x', name: 'x の長さ', min: 0.5, max: 3, step: 0.5, init: 2, fmt: (v) => String(v) }],
      scene: ({ x }) => unlikeScene(3, 5, 'x', x, 3),
      say: ({ x }) => (x === 1 ? '$x=1$ のとき**だけ**、たまたま同じ。ほかの長さにすると、すぐにずれる' : `$x=${x}$ のとき、\n$3x+5=${3 * x + 5}$、$8x=${8 * x}$。**同じではない**`),
      hint: '$x$ の長さを変えると、$3x+5$ と $8x$ は、どうなる？',
    },
    warn: '記号が残っていても、まちがいではない。$3x+5$ を $8x$ としないこと。',
    ex: vals('calc', ['4x+3-x+2']),
  },
  {
    title: 'かっこのはずし方',
    text: '前が ＋ なら、**そのまま**はずす。\n前が − なら、中の **符号を全部変えて**はずす。',
    lines: [calc0('5x+(2x-3)=5x+2x-3'), calc0('5x-(2x-3)=5x#e{-2x+3}')],
    play: minusBars('2x', '3', false),
    warn: '$-(2x-3)$ を $-2x-3$ としない。うしろの項の符号も変える。A−B に式を入れるときも、（ ）をつけておくと安心。',
    ex: vals('calc', ['(3x+4)-(x-5)']),
  },
  {
    title: '数をかける（分配法則）',
    text: '文字の項に数をかけるときは、**数どうし**をかける。\nかっこの前の数は、中の **全部の項**にかける。',
    lines: [calc0('3x×(-4)=-12x'), calc0('#e{3}(2x-5)'), calc('#e{3}×2x+#e{3}×(-5)'), calc('6x-15')],
    lab: {
      params: [
        { id: 'k', name: 'たて', min: 1, max: 5, step: 1, init: 3 },
        { id: 'b', name: 'よこの数', min: 1, max: 6, step: 1, init: 4 },
      ],
      scene: ({ k, b }) => areaLab(k, b, 'x'),
      say: ({ k, b }) => `$${k === 1 ? '1×' : k}(x+${b})=${times(k)}+${k * b}$。たて $${k}$ は、**青にもオレンジにも**かかる`,
      drag: [
        {
          id: 'hd',
          move: (p) => ({
            k: Math.min(5, Math.max(1, Math.round((-p[1] - AREA.T) / AREA.uk))),
            b: Math.min(6, Math.max(1, Math.round((p[0] - AREA.L - AREA.wa) / AREA.ub))),
          }),
        },
      ],
      hint: '緑の点を、上下や左右に動かしてみよう。上下に動かすと、2つの面積はどうなる？',
    },
    warn: '$3(2x-5)$ を $6x-5$ としない。うしろの項にもかける。',
    ex: vals('calc', ['2(3x-1)-3(x-4)']),
  },
  {
    title: '数でわる',
    text: 'わり算も同じ。かっこの中の **全部の項**をわる。\n分数でわるときは、**逆数をかける**形になおす。',
    lines: [calc0('12x÷(-4)=-3x'), calc0('(6x-9)÷3=2x-3'), calc0('8x÷[2/3]=8x×#e{[3/2]}=12x')],
    play: shareScenes(3, 6, -9, 'x')!,
    warn: '$(6x-9)÷3$ を $2x-9$ としない。どちらの項も、3人で分けるよ。',
    ex: vals('calc', ['(6x-9)÷3']),
  },
  {
    title: '分数の式',
    text: '**通分 → 1つの分数 → かっこをはずす → まとめる**の順に進める。\n分数の線は、かっこのはたらきもしている。分子には（ ）をつける。',
    lines: [calc0('[2x-1/3]-[x+2/4]'), calc('[4#e{(#k{2x-1})}-3#e{(#k{x+2})}/12]'), calc('[8x-4-3x-6/12]'), calc('[5x-10/12]')],
    warn: '前が $-$ の分数は、分子の**うしろの項**の符号も変わる。',
    ex: vals('calc', ['[2x-1/3]-[x+2/4]']),
  },
  {
    title: '分母は、なくさない',
    text: '式の計算は、**同じ大きさのまま**、形だけを変えること。何倍かして分母をなくすと、大きさが変わってしまう。',
    play: keepDenFigs(6),
    lines: [ctr('[x/2]+[x/3]=[5x/6]')],
    warn: '分母をはらえるのは、**方程式だけ**。\n＝ の両がわに、同じ数をかけられるから。',
    ex: vals('calc', ['x-[x-3/2]']),
  },
];
