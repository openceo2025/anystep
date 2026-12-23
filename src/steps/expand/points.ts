/* 展開STEP：まとめ（要点）。動かせる図は、展開の意味・(x+a)(x+b)・平方・和と差の4つ。 */
import { Q } from '../../core/rational.ts';
import { AreaFig, BoxFig } from '../../figure/areafig.ts';
import { paper, table, type Cell } from '../../figure/chart.ts';
import type { Scene } from '../../figure/scene.ts';
import { termsOf } from '../../kit/algebra.ts';
import { calc, calc0, ctr, say } from '../../kit/line.ts';
import type { Point } from '../../kit/theme.ts';
import { vals } from '../../kit/vals.ts';
import { coefMx, sMx } from '../../math/num.ts';
import { Tate } from './hissan.ts';

const signed = (v: number): string => (v > 0 ? '+' : '') + v;
/** x+3。0 なら x だけ */
const xa = (a: number): string => (a ? `x${sMx(Q(a))}` : 'x');
const T = termsOf;

/** (x+a)(x+b) の面積の図。t は、x の長方形を合わせる動き（0〜1） */
function abFig(a: number, b: number, t: number): Scene {
  const A = new AreaFig(T(xa(a)), T(xa(b)));
  if (!A.canJoin || t <= 0) return A.view(A.isPM ? { cut: 'all' } : {});
  if (t < 1) return A.view({ join: t });
  const s = a + b;
  return A.view({ join: 1, sum: s ? coefMx(Q(s), 'x', true) : '', ...(s ? { sumLen: String(Math.abs(s)) } : {}) });
}
function abSay(a: number, b: number): string {
  const s = a + b,
    m = a * b,
    r = `x^2${s ? coefMx(Q(s), 'x', false) : ''}${m ? sMx(Q(m)) : ''}`,
    p = (v: number): string => (v < 0 ? `(${v})` : String(v));
  return `$(${xa(a)})(${xa(b)})=${r}$\n和は $${p(a)}+${p(b)}=${s}$、積は $${p(a)}×${p(b)}=${m}$`;
}

/** 公式の早見表 */
function lookTable(): Scene {
  const h = (v: string): Cell => ({ v, pen: 'g' });
  const rows: (string | Cell)[][] = [
    [h('かっこの形'), h('見分け方'), h('展開すると')],
    [{ v: '(x+#c{a})(x+#d{b})' }, { v: '数がちがう' }, { v: 'x^2+(#c{a}+#d{b})x+#c{a}#d{b}' }],
    [{ v: '(x+#c{a})^2' }, { v: 'ぜんぶ同じ' }, { v: 'x^2+2#c{a}x+#c{a^2}' }],
    [{ v: '(x-#c{a})^2' }, { v: 'ぜんぶ同じ' }, { v: 'x^2-2#c{a}x+#c{a^2}' }],
    [{ v: '(x+#c{a})(x-#c{a})' }, { v: '符号だけちがう' }, { v: 'x^2-#c{a^2}' }],
  ];
  const t = table('t', rows, { head: 'row', rowH: 34, cols: [110, 98, 119], size: 13.5 });
  return paper(t.els, t.h, '公式の早見表。(x+a)(x+b) は x²+(a+b)x+ab、(x+a)² は x²+2ax+a²、(x−a)² は x²−2ax+a²、(x+a)(x−a) は x²−a²');
}

const mix = new AreaFig(T('a+b'), T('c+d'), { rowPen: ['k', 'k'], colPen: ['k', 'k'] });
const div = new BoxFig(T('2x'), T('2x+3'), { mark: 'たて' });
const tate = new Tate(T('2x+3'), T('x-4'), 'x');

export const points: Point[] = [
  {
    title: '「展開する」とは',
    text: '**積の形**の式を、かっこをはずして、**項のたし算の形**に書きかえること。\n前のかっこの**どの項も**、うしろのかっこの**どの項にも**、1回ずつかける。項が2つどうしなら、組は $4$ つ。',
    lines: [ctr('(a+b)(c+d)=#d{ac}+#c{ad}+#e{bc}+#a{bd}')],
    play: [mix.view({ cut: 'none' }), mix.view({ show: 1 }), mix.view({ show: 2 }), mix.view({ show: 3 }), mix.view()],
    warn: '$(x+2)(y+5)$ を $xy+10$ としない。$5x$ と $2y$ の組が、ぬけているよ。',
    ex: vals('ex', ['(x+2)(y+5)'], ['auto']),
  },
  {
    title: '単項式をかける・単項式でわる',
    text: '**かける**：かっこの中の**どの項にも**かける。$x×x=x^2$。\n**わる**：かっこの中の**どの項も**わる。分数のかけ算（逆数）になおすと、まちがえにくい。',
    lines: [say('**かける**'), calc0('-3x(2x-4y+1)'), calc('-6x^2+12xy-3x'), say('**わる**'), calc0('(4x^2+6x)÷2x'), calc('[4x^2/2x]+[6x/2x]'), calc('2x+3')],
    fig: div.view(),
    warn: '$[2/3]x$ の逆数は $[3/2]x$ ではなく、$[3/2x]$。$[2/3]x=[2x/3]$ と、1つの分数にしてから、ひっくり返そう。',
    ex: vals('div', ['4x^2-6xy', '[2/3]x']),
  },
  {
    title: '公式1　(x+a)(x+b)',
    text: '$x$ の係数は、$a$ と $b$ の**和**。数の項は、$a$ と $b$ の**積**。\n負の数は、**符号ごと**入れる。',
    lines: [ctr('(x+#c{a})(x+#d{b})=x^2+(#c{a}+#d{b})x+#c{a}#d{b}')],
    lab: {
      params: [
        { id: 'a', name: 'a', min: -6, max: 6, step: 1, init: 3, fmt: signed },
        { id: 'b', name: 'b', min: -6, max: 6, step: 1, init: 5, fmt: signed },
        { id: 't', name: '合わせる', min: 0, max: 1, step: 0.1, init: 0, fmt: (v) => `${Math.round(v * 100)}%` },
      ],
      scene: ({ a, b, t }) => abFig(a, b, t),
      say: ({ a, b }) => abSay(a, b),
      hint: 'a と b を変えて、「合わせる」を右へ動かそう。$x$ の長方形が2つ、ならんで1つになる',
    },
    warn: '和と積を、取りちがえないように。$(x+3)(x+5)$ は $x^2+15x+8$ ではないよ。',
    ex: vals('ex', ['(x-3)(x+7)'], ['auto']),
  },
  {
    title: '公式2　平方の公式',
    text: '同じかっこの**2乗**。まん中は $a$ の**2倍**、おわりは $a$ の**2乗**。\n$(x+a)^2$ は**和の平方**、$(x-a)^2$ は**差の平方**という。',
    lines: [ctr('(x+#c{a})^2=x^2+2#c{a}x+#c{a^2}'), ctr('(x-#c{a})^2=x^2-2#c{a}x+#c{a^2}')],
    lab: {
      params: [{ id: 'a', name: '変える長さ', min: -6, max: 6, step: 1, init: 3, fmt: signed }],
      scene: ({ a }) => new AreaFig(T(xa(a)), T(xa(a)), { colPen: ['k', 'c'] }).view(),
      say: ({ a }) =>
        a === 0
          ? '$a=0$ のときは、もとの正方形 $x^2$ のまま'
          : a > 0
            ? `$(x+${a})^2=x^2+${2 * a}x+${a * a}$\n$x^2+${a * a}$ だけでは、$${coefMx(Q(a), 'x', true)}$ の長方形が**2つ**足りない`
            : `$(x${a})^2=x^2${2 * a}x+${a * a}$\n$${coefMx(Q(-a), 'x', true)}$ の帯を2本ひくと、角の $${a * a}$ を2回ひいてしまう。だから、$${a * a}$ をたしてもどす`,
      hint: '正の数と負の数の、両方をためしてみよう。負の数にすると、帯が欠けた形になる',
    },
    warn: '$(x+3)^2=x^2+9$ としない。$(x-3)^2$ の、おわりの符号は $+$。',
    ex: vals('ex', ['(x-3)^2'], ['auto']),
  },
  {
    title: '公式3　和と差の積',
    text: '同じ項と、**符号だけがちがう**項。まん中が消えて、**2乗の差**になる。\n符号が同じ項の2乗から、符号がちがう項の2乗をひく。',
    lines: [ctr('(x+#c{a})(x-#c{a})=x^2-#c{a^2}')],
    lab: {
      params: [
        { id: 'a', name: 'a', min: 1, max: 6, step: 1, init: 3 },
        { id: 't', name: '切って動かす', min: 0, max: 1, step: 0.05, init: 0, fmt: (v) => `${Math.round(v * 100)}%` },
      ],
      scene: ({ a, t }) => new AreaFig(T(`x+${a}`), T(`x-${a}`), { colPen: ['k', 'c'] }).view({ swing: t }),
      say: ({ a, t }) => (t < 1 ? `たて $x+${a}$、よこ $x-${a}$ の長方形。はみ出した所を切って、横へ動かすと…` : `1辺 $x$ の正方形から、角の $${a}^2=${a * a}$ が欠けた形。だから $(x+${a})(x-${a})=x^2-${a * a}$`),
      hint: '「切って動かす」を、右のはしまで動かしてみよう',
    },
    warn: '$(5+x)(5-x)$ は $25-x^2$。ひく順番を、逆にしないように。',
    ex: vals('ex', ['(5+x)(5-x)'], ['auto']),
  },
  {
    title: 'どの公式を使う？',
    text: '2つのかっこの、**同じ所とちがう所**を見る。\nどの公式にもあてはまらないときは、全部の組をかければよい。',
    fig: lookTable(),
    warn: '項の順番がちがうときは、ならべかえてから見くらべよう。$(3+x)(x+5)=(x+3)(x+5)$。',
    ex: vals('fx', ['2x', '3y'], ['sq']),
  },
  {
    title: '係数つき・3つの項（おきかえ）',
    text: '公式の $x$ と $a$ には、どんな式を入れてもよい。$x$ を ○、$a$ を △ と書くと、入れる場所がはっきりする。\n項が3つのときは、同じ部分を $\\A$ とおく。さいごに、$\\A$ を**もとにもどす**。',
    lines: [ctr('(#a{○}+#c{△})^2=#a{○^2}+2#c{△}#a{○}+#c{△^2}'), say('**係数や文字がつくとき**'), calc0('(#a{2x}+#c{3y})^2'), calc('(#a{2x})^2+2×#c{3y}×#a{2x}+(#c{3y})^2'), calc('4x^2+12xy+9y^2'), say('**項が3つのとき**'), calc0('(#a{x+y}+3)(#a{x+y}-2)'), calc('(#a{\\A}+3)(#a{\\A}-2)'), calc('#a{\\A^2}+#a{\\A}-6'), calc('(#a{x+y})^2+(#a{x+y})-6'), calc('x^2+2xy+y^2+x+y-6')],
    warn: '$(3x)^2$ は $3x^2$ ではなく、$9x^2$。前の数も2乗する。',
    ex: vals('ex', ['(x+y+3)(x+y-2)'], ['auto']),
  },
  {
    title: '展開して、まとめる',
    text: '**展開が先**、たし算・ひき算はあと。\nひく式や、前に数のある式を展開したら、**かっこに入れたまま**書く。それから、かっこをはずして、同類項をまとめる。',
    lines: [calc0('(x-3)^2-(x+4)(x-4)'), calc('x^2-6x+9-#e{(x^2-16)}'), calc('x^2-6x+9-x^2#e{+}16'), calc('-6x+25')],
    warn: 'かっこを書かずに $-x^2-16$ とするまちがいが、とても多い。',
    ex: vals('ex', ['(x-3)^2-(x+4)(x-4)'], ['auto']),
  },
  {
    title: '筆算・係数だけを求める',
    text: '数の筆算のように、**同じ次数の項をたてにそろえて**書くこともできる。\n1つの項の係数だけを求めるときは、かけて**その項になる組だけ**を計算すればよい。',
    fig: tate.view({ low: true, rows: 2, sum: true, cols: true }),
    warn: '項がぬけている次数は、場所をあけておく。つめて書くと、ちがう種類の項をたしてしまう。',
    ex: vals('coef', ['x^2+2x-3', '3x^2-x+4', 'x^2']),
  },
];

