/* 比例式のまとめ。動かす図：同じ割合の帯／上下の数直線／全体を分ける帯 */
import { Q, qdiv, qmul } from '../../core/rational.ts';
import { bars, sheet } from '../../figure/story.ts';
import type { Scene } from '../../figure/scene.ts';
import { ctr, eq } from '../../kit/line.ts';
import type { Point } from '../../kit/theme.ts';
import { vals } from '../../kit/vals.ts';
import { nMx } from '../../math/num.ts';
import { tsu, nd, simplest } from './base.ts';
import { chainFig } from './change.ts';
import { fracCards } from './eq.ts';
import { chips, dual, mapFig, meetMove, products, sameTape, twoSides } from './figs.ts';
import { splitFig } from './split.ts';

/** 酢と油の帯。上が決まった割合（2:3）、下が作った量。下も同じ割合なら、分かれる所がそろう */
function tasteFig(s: number, o: number): Scene {
  const f = s / (s + o),
    same = s * 3 === o * 2;
  const B = bars('p', [{ name: '割合', parts: [{ n: 0.4, v: '2', pen: 'a' }, { n: 0.6, v: '3', pen: 'b' }], up: [{ of: [0, 0], v: '酢', pen: 'a' }, { of: [1, 1], v: '油', pen: 'b' }] }, { name: '作った', parts: [{ n: f, v: `${s}'mL'`, pen: 'a', ...(same ? { hot: true } : {}) }, { n: 1 - f, v: `${o}'mL'`, pen: 'b', ...(same ? { hot: true } : {}) }] }], { max: 1, h: 32, gap: 18 });
  return sheet(`割合 2 対 3 の帯と、酢 ${s} mL、油 ${o} mL の帯。分かれる所が${same ? 'そろっている' : 'ちがう'}`, [() => B], { min: 124 });
}

/** A:B=2:3、B:C=4:5 */
const LINK = { a: 2, b: 3, c: 4, d: 5, T: null };

export const points: Point[] = [
  {
    title: '比と、比の値',
    text: '$a:b$ の**比の値**は、$a÷b=[a/b]$。前の数が、後ろの数の何倍かを表す。\n比の両方に同じ数をかけても、同じ数でわっても、比は変わらない（**等しい比**）。',
    lab: {
      params: [
        { id: 's', name: '酢', min: 20, max: 200, step: 20, init: 80, fmt: (v) => `${v} mL` },
        { id: 'o', name: '油', min: 30, max: 300, step: 30, init: 180, fmt: (v) => `${v} mL` },
      ],
      scene: ({ s, o }) => tasteFig(s, o),
      say: ({ s, o }) => `$${s}:${o}=${simplest([Q(s), Q(o)]).join(':')}$、比の値は $${nMx(Q(s, o))}$。${s * 3 === o * 2 ? '**$2:3$ と同じ割合。味も同じ！**' : s * 3 > o * 2 ? '酢の割合が多くて、すっぱい' : '油の割合が多くて、こってりする'}`,
      hint: '下の帯が、上の帯と同じ所で分かれるように、酢と油の量を動かしてみよう。いくつも見つかるよ',
    },
    warn: '両方に同じ数を**たす**と、比は変わってしまう。$2:3$ と $3:4$ は、等しくない。',
    ex: vals('simp', [12, 18], ['r']),
  },
  {
    title: '比例式の性質',
    text: '等しい比を ＝ でむすんだ式を**比例式**という。比例式では、**外側の積と内側の積が等しい**。',
    lines: [ctr('#d{a}:#c{b}=#c{c}:#d{d}'), ctr('"ならば　"#d{ad}=#c{bc}')],
    play: [chips(['a', 'b', 'c', 'd']), chips(['a', 'b', 'c', 'd'], { pair: true }), products(['a', 'b', 'c', 'd'], [0, 3, 1, 2])],
    warn: 'かける相手をまちがえて、$ac=bd$ や $ab=cd$ としないように。',
    ex: vals('why', ['a', 'b', 'c', 'd']),
  },
  {
    title: 'なぜ、積が等しいの？',
    text: '等しい比は、比の値も等しい。両辺に **2つの分母**をかけると、分母が消えて、積の形になる。',
    lines: [ctr('2:3=8:12'), eq('[2/3]', '[8/12]'), eq('[2/3]×3×12', '[8/12]×3×12'), eq('#d{2}×#d{12}', '#c{8}×#c{3}')],
    play: [chips(['2', '3', '8', '12']), fracCards(['2', '3', '8', '12'], false, true), fracCards(['2', '3', '8', '12'], true), products(['2', '3', '8', '12'], [0, 3, 1, 2])],
    warn: '両辺に、同じ数をかけるのが大切。左辺だけにかけると、等しくなくなる。',
    ex: vals('why', [2, 3, 8, 12]),
  },
  {
    title: '比例式の解き方',
    text: '① 外側どうし・内側どうしをかけて、＝ でむすぶ\n② かけ算を計算する\n③ $x$ の係数で両辺をわる\n**比例式を解く**とは、比例式にあてはまる文字の値を求めること。',
    play: [chips(['x', '6', '2', '3']), chips(['x', '6', '2', '3'], { pair: true }), meetMove(['x', '6', '2', '3'], [0, 3, 1, 2]).fig, twoSides('3x', '12', true), sameTape([[4, 6, '4', '6'], [2, 3, '2', '3']], { hot: [[0, 0]] })],
    lines: [ctr('x:6=2:3'), eq('x×3', '6×2'), eq('3x', '12'), eq('x', '4')],
    warn: '「$6$ は $3$ の $2$ 倍だから $x=2$」ではないよ。$2$ 倍するのは、もう1つの数 $2$ のほう。$x=2×2=4$。',
    ex: vals('eq', ['x', '6', '2', '3']),
  },
  {
    title: '式が入る比例式・小数や分数の比',
    text: '$x+2$ のような式は**かっこ**に入れて、ひとまとまりのままかける。\n小数や分数の比は、先に**整数の比**になおすと、計算がらくになる。',
    lines: [ctr('(x+2):3=x:2'), eq('3×x', '(x+2)×2'), eq('3x', '2x+4'), eq('x', '4')],
    warn: 'かっこを忘れて $x+2×2$ とすると、$2$ が $x$ にかからなくなってしまう。',
    ex: vals('eq', ['x+2', '3', 'x', '2']),
  },
  {
    title: '文章題は「同じ順」でならべる',
    text: '同じものを、比の**同じ場所**に置く。左が「数：重さ」なら、右も「数：重さ」。単位もそろえる。',
    lab: {
      params: [{ id: 'n', name: 'くぎの数', min: 40, max: 400, step: 20, init: 160, fmt: (v) => `${v} 本` }],
      scene: ({ n }) => {
        const k = qdiv(Q(n), Q(20));
        return dual(['数(本)', "重さ('g')"], [{ p: 20, top: '20', bot: '50' }, { p: n, top: `${n}`, bot: nd(qmul(Q(50), k)), tPen: 'a', bPen: 'b', hot: true }], { k: `×${nd(k)}` });
      },
      say: ({ n }) => `$20:50=${n}:${nd(Q(n * 50, 20))}$。くぎの数が $${nd(Q(n, 20))}$ 倍なら、重さも $${nd(Q(n, 20))}$ 倍`,
      hint: 'くぎの数を動かそう。上と下の矢印は、いつも同じ倍になる',
    },
    warn: '左は「数：重さ」なのに、右を「重さ：数」にしてしまうまちがいが多い。',
    ex: vals('guess', [20, 50, 1200], ['kugi']),
  },
  {
    title: '全体を、決まった比に分ける',
    text: '$a:b$ に分けるとき、全体は $a+b$ にあたる。だから、前の人の分は、全体の $[a/a+b]$。\n比例式では「**1人分：全体**」の比を使う。',
    lab: {
      params: [
        { id: 'a', name: '兄の比', min: 1, max: 7, step: 1, init: 3 },
        { id: 'b', name: '弟の比', min: 1, max: 7, step: 1, init: 2 },
      ],
      scene: ({ a, b }) => {
        const y = Math.round((2000 * a) / (a + b));
        const f = 2000 % (a + b) ? '"約"' : '';
        return splitFig([Q(a), Q(b)], ['兄', '弟'], { total: '2000円', stage: 1, down: [`${f}${y}円`, `${f}${2000 - y}円`] });
      },
      say: ({ a, b }) => `全体は $${a}+${b}$ で、${tsu(a + b)}分。兄は、全体の $[${a}/${a + b}]$${a === b ? '。2人とも同じ' : ''}`,
      hint: '比の数を動かすと、区切りの数と、2人の分が変わる。合計は、いつも 2000円',
    },
    warn: '$x:2000=3:2$ ではないよ。$2000$ は全体、$2$ は弟だけの比。$x:2000=3:5$ が正しい。',
    ex: vals('share', [2000, 3, 2], ['yen', 'bro']),
  },
  {
    title: '地図の縮尺',
    text: '縮尺は「**地図の上の長さ：実際の長さ**」の比。$1:25000$ なら、地図の 1 cm が、実際の 25000 cm（250 m）。',
    fig: mapFig("4'cm'", "1'km'", '1:25000', { mPen: 'a', rPen: 'b' }),
    lines: [ctr('1:25000=4:x'), eq('x', '100000'), ctr("100000'cm'=1000'm'=1'km'")],
    warn: 'cm と km のまま比を作らない。**同じ単位にそろえてから**比例式にする。',
    ex: vals('map', [25000, 4], ['m', 'cm']),
  },
  {
    title: '比が変わる・比をつなぐ',
    text: '比が $3:2$ の2つの量は、1つ分を $x$ として、$3x$ と $2x$ と表せる。加えたり移したりしたあとの量を式にして、比例式を作る。\n$A:B$ と $B:C$ は、**B の数をそろえる**と、$A:B:C$ につながる。',
    lines: [ctr('(3x+10):2x=2:1'), ctr('A:B=2:3=8:12'), ctr('B:C=4:5=12:15'), ctr('A:B:C=8:12:15')],
    play: [chainFig(LINK, 0, ['2', '3', '4', '5']), chainFig(LINK, 1, ['8', '12', '12', '15']), chainFig(LINK, 2, ['8', '12', '12', '15'])],
    warn: '求めた $x$ は「1つ分」。$3x$ や $2x$ に入れて、もとの量にもどそう。',
    ex: vals('chg', [3, 2, 10, 2, 1], ['water', 'adda']),
  },
];
