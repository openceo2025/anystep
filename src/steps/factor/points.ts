/* 因数分解STEP：まとめ（要点）。動かせる図は、タイル・かけて/たしての表・2乗の差の3つ。 */
import { AreaFig } from '../../figure/areafig.ts';
import { abFig, abRows, pairsOf, signTable, sqFig, stripFig } from '../../kit/factors.ts';
import { termsOf } from '../../kit/algebra.ts';
import { calc, calc0, ctr, say } from '../../kit/line.ts';
import type { Point } from '../../kit/theme.ts';
import { vals } from '../../kit/vals.ts';
import { nMx, pMx, sMx } from '../../math/num.ts';
import { quad } from './core.ts';
import { flowFig, tileMove } from './figs.ts';

const T = termsOf;
const S = { g: '3xy', t: ['6x^2y', '-9xy^2'], cof: ['2x', '-3y'] };
const signed = (v: number): string => `${v > 0 ? '+' : ''}${v}`;

export const points: Point[] = [
  {
    title: '「因数分解」とは',
    text: '式を、いくつかの式の**かけ算の形**に書きかえること。**展開の逆**。\nかけ合わせている1つ1つの式を、もとの式の **因数** という。$x^2+7x+10=(x+2)(x+5)$ なら、$x+2$ と $x+5$ が因数。',
    lab: {
      params: [
        { id: 'p', name: 'たての数', min: 1, max: 5, step: 1, init: 2 },
        { id: 'q', name: 'よこの数', min: 1, max: 6, step: 1, init: 3 },
        { id: 't', name: 'ならべる', min: 0, max: 1, step: 0.1, init: 0, fmt: (v) => `${Math.round(v * 100)}%` },
      ],
      scene: ({ p, q, t }) => tileMove(Math.min(p, q), Math.max(p, q), t),
      say: ({ p, q, t }) => (t < 1 ? `$x^2$ が1まい、$x$ が $${p + q}$ まい、$1$ が $${p * q}$ まい。面積の合計は $${quad(p + q, p * q)}$` : `すきまのない長方形になった。$${quad(p + q, p * q)}=(x+${Math.min(p, q)})(x+${Math.max(p, q)})$`),
      hint: '「ならべる」を右のはしまで動かすと、ばらばらのタイルが長方形になる',
    },
    warn: '答えを出したあとで、また展開しないように。**かけ算の形**が答えだよ。',
    ex: vals('tile', [5, 6]),
  },
  {
    title: '共通因数をくくり出す',
    text: 'どの項にも入っている因数を **共通因数** という。**いちばんはじめ**にさがして、前に出す。\n数も文字も、できるだけ大きくくくり出そう。',
    lines: [ctr('#d{m}a+#d{m}b=#d{m}(a+b)')],
    play: [stripFig(S, 0), stripFig(S, 1), stripFig(S, 2)],
    warn: '$4a^2-2a$ は $2a(2a-1)$。$2a÷2a=1$ だから、**1 が残る**。$2a(2a)$ としない。',
    ex: vals('fac', ['6x^2y-9xy^2']),
  },
  {
    title: 'かけて・たして（和と積）',
    text: '$x^2+○x+△$ は、**かけて △、たして ○** になる2つの数をさがす。\n先に「かけて」の組をぜんぶ書き出して、その中から「たして」が合うものをえらぶ。',
    lines: [ctr('x^2+(#c{a}+#d{b})x+#c{a}#d{b}=(x+#c{a})(x+#d{b})')],
    lab: {
      params: [
        { id: 'c', name: 'かけて', min: -24, max: 24, step: 1, init: 12, fmt: signed },
        { id: 'b', name: 'たして', min: -12, max: 12, step: 1, init: 7, fmt: signed },
      ],
      scene: ({ b, c }) => {
        const hit = c !== 0 && pairsOf(b, c).pick >= 0,
          r = c ? abRows(b, c) : 0;
        return abFig({ b, c }, { rows: r, sums: r, hit, fill: hit, rect: hit, noFoot: !hit });
      },
      say: ({ b, c }) => {
        if (!c) return 'かけて $0$ なら、数の項が無い。共通因数 $x$ でくくればよい';
        const P = pairsOf(b, c);
        if (P.pick < 0) return `$${quad(b, c)}$ は、合う組が無い。整数の範囲では、因数分解できない`;
        const [p, q] = P.rows[P.pick];
        return `$${pMx(p)}×${pMx(q)}=${nMx(c)}$、$${nMx(p)}+${pMx(q)}=${nMx(b)}$\n$${quad(b, c)}=(x${sMx(p)})(x${sMx(q)})$`;
      },
      hint: '「たして」を動かすと、合う組が見つかるときと、見つからないときがある',
    },
    warn: '$x^2+8x+12$ を $(x+3)(x+4)$ としない。かけると合うけれど、たすと $7$ になるよ。',
    ex: vals('fac', ['x^2+2x-15']),
  },
  {
    title: '2つの数の符号の決め方',
    text: '**おわりの数（積）**が正なら、2つの数は**同じ符号**。負なら、**ちがう符号**。\nちがう符号のときは、絶対値の大きいほうが、まん中の数（和）と同じ符号になる。',
    fig: signTable(2, -15, true),
    lines: [ctr('x^2-5x+6=(x-2)(x-3)'), ctr('x^2+2x-15=(x-3)(x+5)'), ctr('x^2-x-12=(x+3)(x-4)')],
    warn: '2つの数の符号を、逆に書くまちがいが多い。書いたあと、展開してたしかめよう。',
    ex: vals('fac', ['x^2-x-12']),
  },
  {
    title: '2乗の形（平方の公式）',
    text: 'はじめとおわりが**何かの2乗**で、まん中が**その2つの積の2倍**のとき、2乗の形になる。\nまん中の符号が、かっこの中の符号になる。',
    lines: [ctr('x^2+2#c{a}x+#c{a^2}=(x+#c{a})^2'), ctr('x^2-2#c{a}x+#c{a^2}=(x-#c{a})^2')],
    fig: sqFig({ X: T('2x')[0], Y: T('3')[0], s: -1, ts: T('4x^2-12x+9') }, 3),
    warn: '$x^2+10x+9$ は、はじめとおわりが2乗だけれど、まん中が $6x$ ではない。答えは $(x+1)(x+9)$。',
    ex: vals('fac', ['4x^2-12x+9']),
  },
  {
    title: '2乗の差',
    text: '項が**2つ**で、**2乗 − 2乗** の形なら、和と差の積になる。',
    lines: [ctr('x^2-#c{a^2}=(x+#c{a})(x-#c{a})')],
    lab: {
      params: [
        { id: 'a', name: 'a', min: 1, max: 6, step: 1, init: 3 },
        { id: 't', name: '切って動かす', min: 0, max: 1, step: 0.05, init: 0, fmt: (v) => `${Math.round(v * 100)}%` },
      ],
      scene: ({ a, t }) => new AreaFig(T(`x+${a}`), T(`x-${a}`), { rowPen: ['a', 'c'], colPen: ['a', 'c'] }).view({ swing: 1 - t }),
      say: ({ a, t }) => (t < 1 ? `1辺 $x$ の正方形から、角の $${a}^2=${a * a}$ が欠けた形。面積は $x^2-${a * a}$` : `切って動かすと、長方形になった。$x^2-${a * a}=(x+${a})(x-${a})$`),
      hint: '「切って動かす」を、右のはしまで動かしてみよう',
    },
    warn: '$x^2-9$ は $(x-3)^2$ ではない。$x^2+9$ のような2乗の**和**は、分けられない。',
    ex: vals('fac', ['9x^2-25y^2']),
  },
  {
    title: '見分け方の順番',
    text: 'どんな式でも、**いつも同じ順番**で見ていく。',
    fig: flowFig(),
    lines: [calc0('2x^2-8'), calc('2(x^2-4)'), calc('2(x+2)(x-2)')],
    warn: '$2(x^2-4)$ で止めない。前の $2$ を、わって消すのもまちがい。',
    ex: vals('fac', ['2x^2-8x-10']),
  },
  {
    title: '同じ部分を A とおく',
    text: '同じかっこがあれば、$\\A$ とおくと、いつもの公式が見えてくる。\nさいごに、$\\A$ を**もとにもどす**。',
    lines: [calc0('(#a{x+y})^2-3(#a{x+y})-10'), calc('#a{\\A}^2-3#a{\\A}-10'), calc('(#a{\\A}+2)(#a{\\A}-5)'), calc('(#a{x+y}+2)(#a{x+y}-5)')],
    warn: '$(\\A+2)(\\A-5)$ のまま答えない。$\\A$ は、自分で決めた文字だよ。',
    ex: vals('fac', ['(x+y)^2-3(x+y)-10']),
  },
  {
    title: '組にする・展開してから',
    text: '項が4つなら、**同じかっこ**か**2乗の差**ができるように、組に分ける。\n公式が使えない形なら、**展開して整理**してから考える。',
    lines: [say('**組にする**'), calc0('xy-x-y+1'), calc('x(#d{y-1})-(#d{y-1})'), calc('(#d{y-1})(x-1)'), say('**展開してから**'), calc0('(x-3)(x+4)-8'), calc('x^2+x-20'), calc('(x-4)(x+5)')],
    warn: '− でくくると、かっこの中の符号が**ぜんぶ**変わる。$-y+1=-(y-1)$。',
    ex: vals('fac', ['x^2-y^2+2y-1']),
  },
];
