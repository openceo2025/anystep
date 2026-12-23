/* まとめ。書き方のきまり（早見表）・代入・数量の表し方・等式と不等式。つまみで動かす図が4つ。 */
import { table } from '../../figure/chart.ts';
import { eq } from './lines.ts';
import type { Point } from '../../kit/theme.ts';
import { vals } from '../../kit/vals.ts';
import { bars, boxAt, seg, txt, type El, type Scene } from './el.ts';
import { at, hue, PW, rangeRow, REL, sheet, type Rel } from './figs.ts';
import { stickFig } from './qty2.ts';

const neg = (n: number): string => String(n).replace('-', '−');

/* ---- 1 書き方の早見表 ---- */

const rules: Scene = sheet('文字式の書き方の早見表', [
  (y) => {
    const t = table(
      'r',
      [
        ['もとの式', '書き方', 'きまり'],
        [hue('x×3'), hue('3x'), '数が前'],
        [hue('b×a'), hue('ab'), 'ABC の順'],
        [hue('1×a'), hue('a'), '1 をはぶく'],
        [hue('(-1)×a'), hue('-a'), '1 をはぶく'],
        [hue('0.1×a'), hue('0.1a'), '1 を残す'],
        [hue('a×a×a'), hue('a^3'), '累乗で書く'],
        [hue('a÷5'), hue('[a/5]'), '分数で書く'],
        [hue('(a+b)×2'), hue('2(a+b)'), 'かっこの前'],
      ],
      { y, head: 'row', rowH: 36, size: 15 },
    );
    return { els: t.els, h: y + 36 * 9 + 2 };
  },
]);

/* ---- 3 x を動かす：2x＋3 と x² ---- */

/** 0 をまん中にして、値を棒の長さで見せる */
function lengthFig(rows: { name: string; parts: { v: number; pen: 'a' | 'b' | 'd'; t: string }[]; total: number }[], max: number): Scene {
  const z = PW / 2,
    k = (PW / 2 - 16) / max;
  return sheet('式の値を、0 からの棒の長さで表した図', [
    (y0) => {
      const els: El[] = [];
      let y = y0;
      rows.forEach((r, i) => {
        els.push(txt(`n${i}`, at(0, y + 10), r.name, { size: 16, bold: true, anchor: 'l' }), txt(`v${i}`, at(PW, y + 10), `= ${neg(r.total)}`, { size: 17, bold: true, anchor: 'r', pen: r.total < 0 ? 'e' : 'a' }));
        const w = Math.abs(r.total) * k;
        els.push(boxAt(`b${i}`, r.total < 0 ? z - w : z, y + 24, Math.max(w, 0.5), 20, { pen: r.total < 0 ? 'e' : 'a', fill: 0.25 }));
        y += 56;
      });
      els.push(seg('zero', at(z, y0 + 20), at(z, y - 4), { w: 1.8 }), txt('zt', at(z, y + 6), '0', { size: 13 }));
      els.push(txt('ng', at(40, y + 6), '負の数', { size: 12, pen: 'g' }), txt('ps', at(PW - 40, y + 6), '正の数', { size: 12, pen: 'g' }));
      return { els, h: y + 18 };
    },
  ]);
}

/* ---- 割合 ---- */

const pctFig = (p: number): Scene =>
  sheet(`a円の${p}%を表す帯`, [
    (y) =>
      bars(
        'p',
        [
          {
            parts: [
              { n: Math.max(p, 0.5), v: p >= 12 ? `${p}%` : '', pen: 'b' },
              { n: Math.max(100 - p, 0.5), v: 100 - p >= 12 ? `${100 - p}%` : '', pen: 'g', fill: 0.06 },
            ],
            up: [{ of: [0, 1], v: `もとの値段 ${hue('a')}円（100%）` }],
          },
        ],
        { y, h: 38, size: 16 },
      ),
  ]);

/* ---- 不等号 ---- */

const RS: Rel[] = ['le', 'lt', 'eq', 'gt', 'ge'];
const word = (r: Rel): string => (r === 'eq' ? '1000 円と等しい（ちょうど 1000 円）' : r === 'gt' ? '1000 円より高い' : `1000 円${REL[r].name}`);

export const points: Point[] = [
  {
    title: '文字は、数を入れる箱',
    text: 'まだ決まっていない数や、いろいろに変わる数を、$x$ や $a$ のような文字で表す。文字を使った式を **文字式** という。\n1個 80 円のみかんを $x$ 個買う代金は、$80×x=80x$（円）。$x$ が 1 でも 100 でも、この1つの式で表せる。',
    lab: {
      params: [{ id: 'n', name: '正方形の数', min: 1, max: 4, step: 1, init: 2, fmt: (v) => `${v}個` }],
      scene: ({ n }) => stickFig('sq', String(n), 2, n),
      say: ({ n }) => `正方形が ${n} 個なら、棒は $1+3×${n}=${1 + 3 * n}$ 本。$n$ 個なら $3n+1$ 本`,
      hint: '正方形を1個ふやすと、棒は何本ふえるかを見てみよう',
    },
    ex: vals('stick', ['n'], ['sq']),
  },
  {
    title: '書き方のきまり（早見表）',
    text: '**×** ははぶいて、くっつけて書く。**数は文字の前**。同じ文字のかけ算は **指数** を使って書く。**÷** は分数の形にする。',
    fig: rules,
    warn: '$a×a$ は $a^2$ で、$2a$ ではない。$3a+2$ を $5a$ としない。文字のある項と無い項は、1つにまとめられない。',
    ex: vals('write', ['a×a×5-b÷2']),
  },
  {
    title: 'わり算の順番に気をつける',
    text: '分母になるのは、**÷ のすぐうしろの数（文字）**だけ。うしろに（ ）があるときは、（ ）ぜんぶが分母になる。',
    lines: [eq('a÷b×c', '[a/b]×c=[ac/b]'), eq('a÷(b×c)', '[a/bc]')],
    warn: '$a÷b×c$ の $c$ は、分子に残る。分母へ入れないようにしよう。',
    ex: vals('write', ['(x+y)÷4×3']),
  },
  {
    title: '代入と、式の値',
    text: '文字のかわりに数を入れることを **代入する**、計算して出た数を **式の値** という。負の数は、**（ ）をつけて**入れる。',
    lab: {
      params: [{ id: 'x', name: 'x', min: -4, max: 4, step: 1, init: -3, fmt: neg }],
      scene: ({ x }) => lengthFig([{ name: '#b{2}#a{x}+#b{3}', parts: [], total: 2 * x + 3 }, { name: '#a{x}^2', parts: [], total: x * x }, { name: '-#a{x}^2', parts: [], total: -x * x }], 16.5),
      say: ({ x }) => {
        const s = x < 0 ? `(${x})` : String(x);
        return `$x=${x}$ のとき、$2×${s}+3=${2 * x + 3}$、$${s}^2=${x * x}$、$-${s}^2=${x === 0 ? 0 : -x * x}$`;
      },
      hint: '$x$ を 1 ずつ動かして、棒ののび方をくらべよう。$x^2$ は、いつも 0 以上になる',
    },
    warn: '$2x$ に 3 を入れたら $2×3=6$。23 ではない。',
    ex: vals('val1', [-3, '-x^2']),
  },
  {
    title: '割合は、分数か小数になおす',
    text: '$1%=[1/100]$、1割 $=[1/10]$。だから $x%$ は $[x/100]$、$x$ 割は $[x/10]$。\n「30% 引き」は、**残りの 70%** を考えて $×0.7$。',
    lab: {
      params: [{ id: 'p', name: '割合', min: 0, max: 100, step: 10, init: 30, fmt: (v) => `${v}%` }],
      scene: ({ p }) => pctFig(p),
      say: ({ p }) => `$a$ 円の $${p}%$ は $${p === 100 ? '' : p / 100}${p === 0 ? '' : 'a'}$ 円。$${p}%$ 引きの値段は $${100 - p === 100 ? '' : (100 - p) / 100}${p === 100 ? '' : 'a'}$ 円`,
      hint: '「何%分」と「何% 引き」では、帯のどちらがわを見るかがちがう',
    },
    ex: vals('pct', ['a', '2'], ['yen', 'wari', 'down']),
  },
  {
    title: '速さ・単位・いろいろな整数',
    text: '**道のり ＝ 速さ × 時間**。ちがう単位は、**そろえてから**式にする。\n十の位が $x$、一の位が $y$ の整数は $10x+y$。$n$ を整数とすると、偶数は $2n$、奇数は $2n+1$、3 の倍数は $3n$。',
    lines: [eq("a'm'+b'cm'", "(100a+b)'cm'"), eq('b分', '[b/60]時間')],
    warn: '$xy$ は $x×y$ のこと。2けたの整数を $xy$ とは書けない。',
    ex: vals('digit', ['', 'x', 'y']),
  },
  {
    title: '円の長さと面積は、π を使う',
    text: '円周率 3.14159… を、文字 $π$（パイ）で表す。半径を $r$ とすると、**円周**は $2πr$、**面積**は $πr^2$。$π$ は、数のあと、ほかの文字の前に書く。',
    lines: [eq('円周', 'r×2×π=2πr'), eq('面積', 'r×r×π=πr^2')],
    warn: '直径が分かっているときは、面積では、半径になおしてから使う。',
    ex: vals('circle', ['r'], ['r', 'full', 'area']),
  },
  {
    title: '等式：左と右が等しい',
    text: '＝ で2つの量が等しいことを表した式が **等式**。＝ の左がわを **左辺**、右がわを **右辺**、合わせて **両辺** という。\n＝ は「答えを書くしるし」ではなく、**両がわが同じ大きさ**というしるし。',
    lines: [eq('1000-3a', 'b'), eq('1000', '3a+b')],
    warn: '同じ場面でも、見方をかえると、ちがう形の等式になる。上の2つは、どちらも「1000 円出して $a$ 円の品物を 3 個買うと、おつりは $b$ 円」。',
    ex: vals('rchange', ['1000', 'a', '3', 'b']),
  },
  {
    title: '不等式：大小の関係',
    text: '不等号を使って、大小の関係を表した式が **不等式**。口の開いたほうが大きい。\n**以上（≧）・以下（≦）は、その数をふくむ。より大きい（＞）・未満（＜）は、ふくまない。**',
    lab: {
      params: [{ id: 'k', name: '関係', min: 0, max: 4, step: 1, init: 0, fmt: (v) => ['以下', '未満', '等しい', 'より高い', '以上'][v] }],
      scene: ({ k }) => sheet('代金と1000円の大小を表す数直線', [(y) => rangeRow(RS[k], '1000円', '代金', y)]),
      say: ({ k }) => `代金が${word(RS[k])}：$"代金"${REL[RS[k]].s}1000$。${RS[k] === 'le' || RS[k] === 'ge' ? '● は、1000 円をふくむしるし' : RS[k] === 'eq' ? '1000 円の1点だけ' : '○ は、1000 円をふくまないしるし'}`,
      hint: '「以下」と「未満」で、1000 円の所の丸がどう変わるかを見よう',
    },
    warn: '中1では、不等式は「関係を表す」所まで。$x$ の範囲を求める計算は、しなくてよい。',
    ex: vals('rcost', ['120', 'x', '80', '1000'], ['le']),
  },
];
