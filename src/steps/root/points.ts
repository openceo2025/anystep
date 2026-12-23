/* 平方根STEP：まとめ（要点）。動かせる図は、正方形の面積と1辺・2つの正方形・数直線の拡大・丸太の4つ。 */
import { ctr } from '../../kit/line.ts';
import type { Point } from '../../kit/theme.ts';
import { vals } from '../../kit/vals.ts';
import { nestFig, rootsFig, twoLineFig, zoomFig } from './figs.ts';
import { bandFig, hundredFig, logFig, pairsFig, partFig, repFig, setsFig, shiftFig, sigFig, type Chip } from './figs2.ts';
import { flo, isqrt } from './part.ts';
import { cutRoot, GORO } from './s-apx.ts';
import { cycDot, type Cyc } from './s-rep.ts';

const Zn = (n: number) => ({ n, d: 1 });
const cut = (n: number, k: number): string => (cutRoot(Zn(n), k) / 10 ** k).toFixed(k);

const CHIPS: [string, string, 'i' | 'f' | 'x'][] = [
  ['a', '√9', 'i'],
  ['b', '-2', 'i'],
  ['c', '0.3', 'f'],
  ['d', '0.333…', 'f'],
  ['e', '√2', 'x'],
  ['f', 'π', 'x'],
];
/** はじめの k 個だけ、集まりの中に入れた図 */
const chips = (k: number): Chip[] => CHIPS.map(([id, t, to], i) => ({ id, t: i < k && t === '√9' ? '√9=3' : t, to: i < k ? to : 'w', hot: i === k - 1 || i === k - 2 }));
const C12: Cyc = { int: '0', pre: '', cyc: '12', neg: false, q: { n: 4, d: 33 } };

/** 3＜√n＜4 の数直線。0 √n だけ、1 2乗して n の線へ、2 あてはまる自然数 */
const RANGE = (st: 0 | 1 | 2): ReturnType<typeof twoLineFig> =>
  twoLineFig({ v: 3, t: '3', eq: false, ...(st ? { sq: '9' } : {}) }, { v: 4, t: '4', eq: false, ...(st ? { sq: '16' } : {}) }, { ints: st === 2 ? [10, 11, 12, 13, 14, 15] : [], alt: ['√n が 3 と 4 の間にある数直線', '両はしを2乗して、n の数直線へうつした図', 'n は 10 から 15 まで'][st] });

export const points: Point[] = [
  {
    title: '平方根は、正と負の2つ',
    text: '2乗すると $a$ になる数を、$a$ の**平方根**という。正の数と負の数の、**2つ**ある。$√{a}$ は、そのうちの**正のほう**。\n0 の平方根は 0 だけ。負の数には、平方根が無い。',
    lines: [ctr('"9 の平方根は "±3'), ctr('"7 の平方根は "±√7'), ctr('√9=3')],
    lab: {
      params: [{ id: 'a', name: '正方形の面積', min: 1, max: 25, step: 1, init: 2 }],
      scene: (v) => {
        const r = isqrt(v.a);
        return rootsFig({ s: Math.sqrt(v.a), r: { side: r ? String(r) : `√{${v.a}}`, area: String(v.a) }, l: { side: r ? `-${r}` : `-√{${v.a}}`, area: String(v.a), dim: true }, nb: !r, alt: `面積 ${v.a} の正方形と、その1辺の長さ` });
      },
      say: (v) => {
        const r = isqrt(v.a);
        return r ? `面積 $${v.a}$ の正方形の1辺は $√{${v.a}}=${r}$。√がはずれた！ $${v.a}$ の平方根は $±${r}$。` : `面積 $${v.a}$ の正方形の1辺は $√{${v.a}}$（約 $${flo(Math.sqrt(v.a), 2)}$）。整数では書けないから、√を使う。`;
      },
      hint: '√がはずれて整数になるのは、面積がいくつのとき？',
    },
    warn: '「9 の平方根」は $±3$。「$√9$」は $3$ だけ。$√9=±3$ ではないよ。',
    ex: vals('sq', [49]),
  },
  {
    title: '√ と 2乗は、もとにもどす関係',
    text: '$√{a}$ を2乗すると、かならず $a$ にもどる。$-√{a}$ を2乗しても、$a$ になる。\n√の中に2乗があるときは、**先に2乗を計算**してから、√をはずす。',
    lines: [ctr('(√7)^2=7'), ctr('(-√7)^2=7'), ctr('√{(-3)^2}=√9=3'), ctr('-√{81}=-9')],
    warn: '$√{(-3)^2}$ は $-3$ ではない。√のついた数は、負の数にならないよ。',
    ex: vals('sim', ['√{(-3)^2}']),
  },
  {
    title: '大小は、2乗してくらべる',
    text: '正の数どうしなら、**2乗して大きいほうが、もとの数も大きい**。√のつかない数も、2乗すればくらべられる。\n負の数は、反対に、2乗して大きいほうが小さい。',
    lines: [ctr('4^2=16"、"(√{15})^2=15'), ctr('√{15}<4')],
    lab: {
      params: [
        { id: 'a', name: '1つめの面積', min: 1, max: 30, step: 1, init: 5 },
        { id: 'b', name: '2つめの面積', min: 1, max: 30, step: 1, init: 9 },
      ],
      scene: (v) => nestFig({ v: v.a, t: String(v.a), s: `√{${v.a}}` }, { v: v.b, t: String(v.b), s: `√{${v.b}}` }),
      say: (v) => (v.a === v.b ? `面積が同じだから、1辺も同じ。$√{${v.a}}=√{${v.b}}$` : `$${Math.min(v.a, v.b)}<${Math.max(v.a, v.b)}$ だから、$√{${Math.min(v.a, v.b)}}<√{${Math.max(v.a, v.b)}}$。面積が大きいほうが、1辺も長い。`),
      hint: '面積の大小と、1辺の大小が、逆になることはあるかな？',
    },
    warn: '$4$ と $√{15}$ を、$4<15$ とくらべない。√のつかない数も、2乗してからくらべよう。',
    ex: vals('cmp', ['4,√{15}']),
  },
  {
    title: '√ の範囲は、ぜんぶ2乗する',
    text: '$3<√{n}<4$ のような式は、**3つとも2乗**すると、√が消える。$9<n<16$ だから、$n$ は $10$ から $15$ までの6個。',
    lines: [ctr('3<√{n}<4'), ctr('3^2<n<4^2'), ctr('9<n<16')],
    play: [RANGE(0), RANGE(1), RANGE(2)],
    warn: '$n=9$ や $n=16$ は入れない。$√9=3$、$√{16}=4$ で、ちょうどはしの数になるよ。',
    ex: vals('btw', [3, 4], ['lt', 'lt']),
  },
  {
    title: '2つの数ではさんで近づける',
    text: `$√2$ は、1.4 と 1.5 の間。もっとこまかく見ると、1.41 と 1.42 の間。2乗した数とくらべて、すきまをせまくしていく。\nよく使う値：\n$√2≒1.414$（${GORO[2][1]}）\n$√3≒1.732$（${GORO[3][1]}）\n$√5≒2.236$（${GORO[5][1]}）`,
    lab: {
      params: [
        { id: 'k', name: '拡大', min: 0, max: 3, step: 1, init: 1, fmt: (k) => (k === 0 ? '1倍' : `${10 ** k}倍`) },
        { id: 'n', name: '√の中の数', min: 2, max: 20, step: 1, init: 2 },
      ],
      scene: ({ k, n }) => {
        const t = `√{${n}}`,
          q = String(n),
          v = Math.sqrt(n);
        if (k === 0) return zoomFig({ v, t, q }, 0, 5, 1, { pt: true, alt: `0 から 5 までの数直線の上の √${n}` });
        const u = 10 ** (k - 1),
          r = cutRoot(Zn(n), k - 1);
        return zoomFig({ v, t, q }, r / u, (r + 1) / u, 1 / (u * 10), { pt: true, alt: `数直線を拡大して、√${n} の場所を見た図` });
      },
      say: ({ k, n }) => {
        const r = isqrt(n);
        if (r) return `$√{${n}}=${r}$。ちょうど、整数の目もりの上にある。`;
        const j = Math.max(0, k),
          a = cut(n, j),
          b = ((cutRoot(Zn(n), j) + 1) / 10 ** j).toFixed(j);
        return `$√{${n}}$ は、$${a}$ と $${b}$ の間。${k === 3 ? '目もりをどれだけ細かくしても、目もりの間にある。' : 'もっと拡大してみよう。'}`;
      },
      hint: '「拡大」を1つずつ大きくしてみよう。√2 は、いつか目もりの上にのるかな？',
    },
    warn: '$√2$ は $1.41$ と、ぴったり等しくはない。$1.41^2=1.9881$ で、$2$ に少したりないよ。',
    ex: vals('apx', [2], ['d2']),
  },
  {
    title: '中で2けた、外で1けた動く',
    text: '√の中の数が **100倍**になると、√の値は **10倍**。小数点は、中の数で2けた動くと、√の値で1けた動く。\n中の数が $[1/100]$ なら、√の値は $[1/10]$。',
    lines: [ctr('√2=1.414'), ctr('√{200}=14.14'), ctr('√{0.02}=0.1414')],
    play: [
      shiftFig([{ id: 'a', name: '√の中', digits: '200', at: 1, to: 3, pen: 'a', note: '2けた' }, { id: 'b', name: '√の値', digits: '1414', at: 1, to: 2, pen: 'b', note: '1けた' }], [false, false], '√の中と√の値の、小数点の場所'),
      shiftFig([{ id: 'a', name: '√の中', digits: '200', at: 1, to: 3, pen: 'a', note: '2けた' }, { id: 'b', name: '√の値', digits: '1414', at: 1, to: 2, pen: 'b', note: '1けた' }], [true, false], '√の中の小数点が2けた動いた図'),
      shiftFig([{ id: 'a', name: '√の中', digits: '200', at: 1, to: 3, pen: 'a', note: '2けた' }, { id: 'b', name: '√の値', digits: '1414', at: 1, to: 2, pen: 'b', note: '1けた' }], [true, true], '√の値の小数点が1けた動いた図'),
      hundredFig('2'),
    ],
    warn: '$√{20}$ は、$√2$ の10倍ではない。中の数が10倍のときは、小数点を動かすだけでは求められないよ。',
    ex: vals('tbl', [2, '1.414', 200]),
  },
  {
    title: '有理数は分数にできる',
    text: '**有理数**は、分数で表せる数。整数・終わる小数（有限小数）・くり返す小数（循環小数）は、どれも分数にできる。\n**無理数**は、分数で表せない数。小数にすると、くり返さず、どこまでも続く。$√2$ や $π$ がそう。',
    play: [setsFig(chips(0), '分ける前の数'), setsFig(chips(2), '整数を入れた図'), setsFig(chips(4), '小数を入れた図'), setsFig(chips(6), '無理数まで入れた図')],
    warn: '√がついていても、$√9=3$ は有理数。見た目ではなく、√をはずしてから考えよう。',
    ex: vals('cls', ['√5,√9,0.3,π']),
  },
  {
    title: '循環小数は、ひいて分数にする',
    text: `くり返す部分の、はじめと終わりの数字の上に点をつけて、$0.1212…=${cycDot(C12)}$ と書く。\n分数にするときは、くり返しが重なるように 10倍・100倍して、**ひき算で消す**。`,
    lines: [ctr('100x=12.1212…'), ctr('x=0.1212…'), ctr('99x=12'), ctr('x=[12/99]=[4/33]')],
    fig: repFig([{ id: 'b', name: '100x', int: '12', frac: '121212', pen: 'b' }, { id: 'a', name: 'x', int: '0', frac: '121212', pen: 'a' }], { tail: 'cut', ans: { name: '99x', v: '12' }, alt: '100x から x をひくと、小数点より右が消える図' }),
    warn: '3けた以上くり返すとき、点をつけるのは、はじめと終わりの2つだけ。',
    ex: vals('rep', ['0.1212...']),
  },
  {
    title: '真の値は、上のはしに届かない',
    text: '測った値は、ほんとうの値（**真の値**）に近い数（**近似値**）。\n**誤差 ＝ 近似値 − 真の値**。四捨五入した数なら、誤差の絶対値は、最後の位の半分まで。',
    lines: [ctr('157.35≦a<157.45'), ctr('"（誤差の絶対値）"≦0.05')],
    fig: bandFig({ v: 157.4, u: 0.1, f: (v) => (Math.abs(v * 10 - Math.round(v * 10)) < 1e-6 ? v.toFixed(1) : v.toFixed(2)), st: 2, alt: '157.35 から 157.45 までに色をぬった数直線' }),
    warn: '$157.45$ は、四捨五入すると $157.5$。右のはしは $≦$ ではなく $<$ だよ。',
    ex: vals('err', ['157.4'], ['d1', 'cm']),
  },
  {
    title: '有効数字は、測った数字',
    text: '測って得た、意味のある数字を**有効数字**という。（整数の部分が1けたの数）×（10 の累乗）で書くと、どこまで測ったかがはっきりする。\n1より小さい数は、$5.2×[1/10^3]$ のように書く。',
    lines: [ctr('300=#a{3}×10^2'), ctr('300=#a{3.0}×10^2'), ctr('300=#a{3.00}×10^2')],
    play: [
      sigFig({ digits: '300', at: 3, first: 0, keep: 1, st: 1, hops: 0, alt: '百の位まで測った 300' }),
      sigFig({ digits: '300', at: 3, first: 0, keep: 2, st: 1, hops: 0, alt: '十の位まで測った 300' }),
      sigFig({ digits: '300', at: 3, first: 0, keep: 3, st: 1, hops: 0, alt: '一の位まで測った 300' }),
    ],
    warn: '$3.0×10^2$ の 0 は、十の位まで測った印。書き落とすと、百の位までしか測っていないことになるよ。',
    ex: vals('sig', [2300], ['n3']),
  },
  {
    title: '組をそろえると√がはずれる',
    text: '√の中が**2乗の数**になれば、√がはずれる。$√{54n}$ なら、54 を素因数分解して、2つ組にならない数を $n$ でおぎなう。\n$√{20-n}$ なら、20 より小さい2乗の数をさがす。√0 = 0 も整数。',
    lines: [ctr('54=2×3^3=3^2×2×3'), ctr('n=2×3=6'), ctr('√{54×6}=√{324}=18')],
    play: [pairsFig([2, 3, 3, 3], 0, { alt: '54 の素因数をならべた図' }), pairsFig([2, 3, 3, 3], 1, { hot: true, alt: '2つ組にした図。2 と 3 が1つずつあまる' }), pairsFig([2, 3, 3, 3], 1, { fill: true, row: '18', alt: 'たりない 2 と 3 をおぎなった図' })],
    warn: '素因数分解の指数が**奇数**の数が、あまる数。$3^3$ の 3 も、1つあまるよ。',
    ex: vals('nat', [54], ['mul', 'n']),
  },
  {
    title: '小数部分は、ひき算で表す',
    text: '$√7$ は、2 と 3 の間。だから、整数部分は $2$。\n**小数部分 ＝ もとの数 − 整数部分**で、$√7-2$。',
    fig: partFig({ v: Math.sqrt(7), t: '√7', int: 2, st: 2, fracT: '√7-2', alt: '√7 を、整数部分 2 と小数部分 √7−2 に分けた図' }),
    warn: '小数部分を $0.6$ と書かない。$0.64575…$ と、終わりなく続くから、$√7-2$ と書くよ。',
    ex: vals('part', ['√7'], ['ab']),
  },
  {
    title: '丸太から、角材を切り出す',
    text: '直径 $d$ の丸太から、いちばん大きい角材を切り出すと、切り口は、対角線が $d$ の正方形。面積は、1辺 $d$ の正方形の**半分**。\n大工さんの「さしがね」の裏には、$√2$ 倍の目もりがあって、対角線に当てると、1辺の長さがそのまま読める。',
    lab: {
      params: [{ id: 'd', name: '直径（cm）', min: 10, max: 40, step: 2, init: 20 }],
      scene: ({ d }) => logFig({ d: `${d}'cm'`, st: 3, area: `${(d * d) / 2}'cm'^2`, side: `${isqrt((d * d) / 2) ?? `√{${(d * d) / 2}}`}'cm'`, alt: `直径 ${d}cm の丸太の切り口と、角材の正方形` }),
      say: ({ d }) => `切り口の面積は $${d}×${d}÷2=${(d * d) / 2}$。1辺は $√{${(d * d) / 2}}$ cm（約 ${flo(d / Math.SQRT2, 1)} cm）。`,
      hint: '直径が2倍になると、1辺は何倍になるかな？',
    },
    ex: vals('log', [20]),
  },
];

