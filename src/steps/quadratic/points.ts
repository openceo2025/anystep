/* 二次方程式STEP：まとめ。 */
import { Q, qadd, qmul } from '../../core/rational.ts';
import { dotp, seg, txt, type Scene } from '../../figure/scene.ts';
import { axis, lineFrame } from '../../figure/numline.ts';
import { ctr, eq } from '../../kit/line.ts';
import { abcFig, answerMx, FORMULA, mapFig, quadOf, solFig, squaresFig, squareUpFig, zeroFig, type Mark, type Method } from '../../kit/quad.ts';
import type { Point } from '../../kit/theme.ts';
import { vals } from '../../kit/vals.ts';
import { plain } from '../../math/m.ts';
import { coefMx, nMx, sMx } from '../../math/num.ts';

/* x に数を入れると、x²−x−6 はいくつになるか */
const at0 = (x: number): number => x * x - x - 6;
function tryFig(x: number): Scene {
  const y = at0(x),
    ok = y === 0;
  return {
    ...lineFrame(-5.6, 6, 1.5, 32),
    els: [
      ...axis({ min: -5.6, max: 6, major: 1, minor: 1 }),
      dotp('p', [x, 0], { pen: ok ? 'b' : 'a', r: 8 }),
      seg('l', [x, 0.25], [x, 0.8], { ends: '>', w: 2, pen: ok ? 'b' : 'g' }),
      txt('v', [x, 1.15], nMx(y), { size: ok ? 22 : 17, bold: true, pen: ok ? 'b' : 'k' }),
    ],
    alt: `数直線の上の ${plain(nMx(x))}。そのときの左辺の値は ${plain(nMx(y))}`,
  };
}

/* 解き方のえらび方 */
const PICK: [string, Mark[], Exclude<Method, 'auto'>, string][] = [
  ['x^2=49', ['o', '', ''], 'root', '$x$ の項が無い。そのまま平方根の考え'],
  ['(x-3)^2=25', ['o', '', ''], 'root', 'かっこの2乗が、数と等しい。平方根の考え'],
  ['x^2-7x+12=0', ['x', 'o', ''], 'factor', 'かけて $12$、たして $-7$ の $-3$ と $-4$ がある。因数分解'],
  ['x^2-5x=0', ['x', 'o', ''], 'factor', 'どちらの項にも $x$ がある。くくり出して因数分解'],
  ['x^2+5x+3=0', ['x', 'x', 'o'], 'formula', 'かけて $3$、たして $5$ の整数が無い。解の公式'],
  ['2x^2-7x+4=0', ['x', 'x', 'o'], 'formula', '$x^2$ の係数が $2$ で、因数分解しにくい。解の公式'],
];

const quadS = (a: number, b: number, c: number): string => `${coefMx(a, 'x^2')}${b ? coefMx(b, 'x', false) : ''}${c ? sMx(c) : ''}=0`;

export const points: Point[] = [
  {
    title: '二次方程式と、その解',
    text: '右辺を 0 にして整理すると、$ax^2+bx+c=0$（$a$ は 0 でない）になる方程式を、**二次方程式**という。\n等号が成り立つ $x$ の値が **解**。解を**ぜんぶ**求めることを、二次方程式を**解く**という。',
    lab: {
      params: [{ id: 'x', name: 'x', min: -5, max: 5, step: 1, init: 1, fmt: (v) => nMx(v).replace('-', '−') }],
      scene: ({ x }) => tryFig(x),
      say: ({ x }) => (at0(x) === 0 ? `$x=${nMx(x)}$ を $x^2-x-6=0$ に入れると、左辺が **0 になった！** $${nMx(x)}$ は解` : `$x=${nMx(x)}$ を $x^2-x-6=0$ に入れると、左辺は $${nMx(at0(x))}$。0 ではないので、解ではない`),
      drag: [{ id: 'p', move: (p) => ({ x: p[0] }) }],
      hint: '点を動かして、左辺が 0 になる所を**2つ**さがそう',
    },
    warn: '$x(x+2)=x^2+3$ のように、整理すると $x^2$ が消える式は、二次方程式ではないよ。',
    ex: vals('chk', ['-3,-2,1,3', 'x^2-x-6', '0']),
  },
  {
    title: '解き方のえらび方',
    text: '整理したら、**式の形を上から順に**見る。どの道を通っても、着く解は同じ。',
    lab: {
      params: [{ id: 'i', name: '式', min: 0, max: PICK.length - 1, step: 1, init: 2, fmt: (v) => `${v + 1}つめ` }],
      scene: ({ i }) => mapFig(2, PICK[i][1], PICK[i][2]),
      say: ({ i }) => `$${PICK[i][0]}$ … ${PICK[i][3]}`,
      hint: 'つまみを動かすと、式がかわる。どの解き方になるか、先に予想してみよう',
    },
    warn: 'かっこや分数があるときは、先に整理する。右辺が 0 になっているかも、たしかめよう。',
    ex: vals('eq', ['(x+1)(x-4)', '2x+2'], ['auto']),
  },
  {
    title: '平方根の考え',
    text: '$x^2=k$ なら $x=±√{k}$。2乗して同じ数になるのは、**正と負の2つ**。\n$(x+m)^2=k$ も、かっこの中をひとまとまりと見て、同じように解く。',
    lab: {
      params: [{ id: 'k', name: 'k', min: 0, max: 40, step: 1, init: 9 }],
      scene: ({ k }) => squaresFig(Q(k), 'x', true),
      say: ({ k }) => `$x^2=${k}$ の解は、${k === 0 ? '$x=0$ の1つだけ' : `${answerMx(quadOf(1, 0, -k))}。0 から左右に同じだけ、はなれている`}`,
      hint: '$k$ を大きくすると、2つの点はどう動くかな？',
    },
    lines: [eq('(x+2)^2', '7'), eq('x+2', '±√7'), eq('x', '-2±√7')],
    warn: '$x=√5$ だけを答えて、$-√5$ をわすれるまちがいが、とても多い。',
    ex: vals('eq', ['(x-3)^2', '25'], ['auto']),
  },
  {
    title: '因数分解を使う',
    text: '$A×B=0$ ならば、$A=0$ または $B=0$。左辺をかけ算の形にすれば、「どちらかが 0」で解ける。',
    lines: [eq('x^2-7x+12', '0'), eq('(x-3)(x-4)', '0'), ctr('x=3、　x=4')],
    play: [
      zeroFig(
        [
          { f: 'x-3', x: Q(3) },
          { f: 'x-4', x: Q(4) },
        ],
        0,
      ),
      zeroFig(
        [
          { f: 'x-3', x: Q(3) },
          { f: 'x-4', x: Q(4) },
        ],
        1,
      ),
      zeroFig(
        [
          { f: 'x-3', x: Q(3) },
          { f: 'x-4', x: Q(4) },
        ],
        2,
        'x',
        [
          ['0', '(-1)'],
          ['1', '0'],
        ],
      ),
    ],
    warn: '$x^2=5x$ の両辺を $x$ でわると、解の $x=0$ が消えてしまう。右辺を 0 にして、$x(x-5)=0$ としよう。',
    ex: vals('eq', ['x^2', '5x'], ['auto']),
  },
  {
    title: '平方の形にする',
    text: '$x^2+bx$ に、$b$ の**半分の2乗**をたすと、（　）の2乗になる。両辺に同じ数をたそう。',
    lab: {
      params: [
        { id: 'b', name: 'xの係数', min: 2, max: 10, step: 1, init: 6 },
        { id: 's', name: '作り方', min: 0, max: 2, step: 1, init: 0, fmt: (v) => ['ばらばら', '半分ずつ', '角をうめる'][v] },
      ],
      scene: ({ b, s }) => squareUpFig(Q(b), s as 0 | 1 | 2).fig,
      say: ({ b, s }) => {
        const h = Q(b, 2),
          k = nMx(qmul(h, h));
        return s === 0 ? `$x^2$ の正方形と、$${b}x$ の長方形` : s === 1 ? `$${b}x$ を半分ずつ、$${nMx(h)}x$ と $${nMx(h)}x$ に分けて、2つの辺につけた。角が足りない` : `角の $${k}$ をたすと、大きい正方形。$x^2+${b}x+${k}=(x+${nMx(h)})^2$`;
      },
      hint: '「作り方」を順に動かして、角がいくつ足りないかを見よう',
    },
    lines: [eq('x^2+6x', '2'), eq('x^2+6x#b{+9}', '2#b{+9}'), eq('(x+3)^2', '11')],
    warn: 'たすのは、係数の2乗ではなく、**半分の**2乗。',
    ex: vals('eq', ['x^2+6x-2', '0'], ['square']),
  },
  {
    title: '解の公式',
    text: '$ax^2+bx+c=0$ の解は、この公式に $a$、$b$、$c$ を入れれば求められる。どんな二次方程式にも使える。',
    lines: [eq('x', FORMULA)],
    lab: {
      params: [
        { id: 'a', name: 'a', min: 1, max: 4, step: 1, init: 2 },
        { id: 'b', name: 'b', min: -8, max: 8, step: 1, init: -7, fmt: (v) => nMx(v).replace('-', '−') },
        { id: 'c', name: 'c', min: -6, max: 6, step: 1, init: 4, fmt: (v) => nMx(v).replace('-', '−') },
      ],
      scene: ({ a, b, c }) => abcFig(a, b, c, 2),
      say: ({ a, b, c }) => `$${quadS(a, b, c)}$ … ${answerMx(quadOf(a, b, c))}`,
      hint: '$c$ を負の数にすると、√の中は大きくなるかな？ 小さくなるかな？',
    },
    warn: '√の中を簡単にしたら、**分子の全部の項**と分母を約分する。$[-2±2√5/2]$ は $-1±√5$。$b$ が偶数のときは、かならず 2 で約分できる。',
    ex: vals('eq', ['x^2+2x-4', '0'], ['formula']),
  },
  {
    title: '解の公式の、導き方',
    text: '$ax^2+bx+c=0$ を、**平方の形**に直していくと、公式になる。1行ずつ、何をしたかを見よう。',
    lines: [
      eq('x^2+[b/a]x', '-[c/a]'),
      eq('x^2+[b/a]x#b{+[b^2/4a^2]}', '-[c/a]#b{+[b^2/4a^2]}'),
      eq('(x+[b/2a])^2', '[b^2-4ac/4a^2]'),
      eq('x+[b/2a]', '±[√{b^2-4ac}/2a]'),
      /* ＝ をそろえると、せまい画面で右のふちにさわるので、まん中に置く */
      ctr('x=[-b±√{b^2-4ac}/2a]'),
    ],
    warn: '1行めは「$a$ でわって、数の項を移項」。2行めは「係数の半分 $[b/2a]$ の2乗を、両辺にたす」。',
    ex: vals('der', [2, 5, 1]),
  },
  {
    title: '解の個数',
    text: '解は、まん中から左右に**同じだけ**はなれた2つ。√の中が 0 だと重なって1つ、**負なら解はない**（2乗して負になる数はないから）。',
    lab: {
      params: [{ id: 'c', name: '数の項', min: -5, max: 7, step: 1, init: 0, fmt: (v) => nMx(v).replace('-', '−') }],
      scene: ({ c }) => {
        const r = quadOf(1, -4, c);
        return r.kind === 'none' ? squaresFig(qadd(Q(4), Q(-c)), '□', true) : solFig(r, { arrows: true });
      },
      say: ({ c }) => {
        const r = quadOf(1, -4, c);
        return `$${quadS(1, -4, c)}$ は、$(x-2)^2=${nMx(4 - c)}$ と同じ。${r.kind === 'two' ? `解は2つ。${answerMx(r)}` : r.kind === 'one' ? '2つの解が**重なって**、$x=2$ の1つ' : `2乗して $${nMx(4 - c)}$ になる数はないので、**解はない**`}`;
      },
      hint: '数の項を大きくしていくと、2つの点が近づいて、重なって、なくなる',
    },
    warn: '$x^2=-4$ の解を $x=±2$ としないように。$2^2$ も $(-2)^2$ も $4$ だよ。',
    ex: vals('eq', ['x^2+x+1', '0'], ['formula']),
  },
  {
    title: '解から、係数を求める',
    text: '解は「入れると等号が成り立つ数」。だから、分かっている解を $x$ に**代入**すると、$a$ の方程式になる。「解の1つを $a$ とする」という問題でも、同じように $x$ に $a$ を入れた式が成り立つよ。',
    lines: [eq('x^2+ax-6', '0'), eq('2^2+a×2-6', '0'), eq('a', '1')],
    warn: '$a$ をもとの式にもどして、**もう1つの解**も求めるのを、わすれないように。',
    ex: vals('one', ['x^2+ax-6', '0', 2]),
  },
];
