/* まとめ。動かせる図は5つ（図をのばす・碁石の周り・正方形の数・カレンダー・数の表）。 */
import { ctr, eq } from '../../kit/line.ts';
import type { Point } from '../../kit/theme.ts';
import { vals } from '../../kit/vals.ts';
import { at, paper, PW } from '../../figure/chart.ts';
import { dotp, txt, type El, type Scene } from '../../figure/scene.ts';
import { calFig, fits, FR } from './cal.ts';
import { apart, drawItem, itemsOf, type Geo } from './figs.ts';
import { ringFig } from './ringfig.ts';
import { seqFig } from './seq.ts';
import { LIN } from './shapes.ts';
import { tblFig } from './table.ts';
import { Q } from '../../core/rational.ts';

/** n 番目の図（はじめの分は青、増える分は橙） */
function rowLab(g: Geo, n: number): Scene {
  const f = itemsOf(g, n);
  const U = Math.min(300 / f.w, 60 / f.h, 46);
  const x0 = (PW - f.w * U) / 2;
  const els: El[] = f.it.map((it) => drawItem(`m-${it.id}`, it, (p) => [x0 + p[0] * U, 14 + (60 - f.h * U) / 2 + p[1] * U], U, { pen: it.u === 0 ? 'a' : it.u < 0 ? 'g' : 'b', ...(it.u === n && n > 1 ? { hot: true } : {}) }));
  return paper(els, 90, `${n}番目の図`);
}
const sqLab = (n: number): Scene => {
  const U = Math.min(26, 170 / n),
    x0 = (PW - n * U) / 2;
  const els: El[] = [];
  for (let r = 1; r <= n; r++)
    for (let c = 1; c <= n; c++) {
      const L = Math.max(r, c);
      els.push(dotp(`d${r}-${c}`, at(x0 + (c - 0.5) * U, 8 + 170 - (r - 0.5) * U), { r: U * 0.36, pen: L === n ? 'b' : L % 2 ? 'a' : 'c' }));
    }
  els.push(txt('t', at(24, 20), `${n}×${n}`, { size: 15, bold: true }));
  return paper(els, 186, `1辺が ${n} 個の、しきつめた正方形`);
};
const S = (n: number): string => (n === 1 ? '1' : Array.from({ length: n }, (_, i) => 2 * i + 1).join('+'));

export const points: Point[] = [
  {
    title: '増え方を見て、式にする',
    text: '**はじめの分 ＋ 増える分 × 回数** と見ると、$n$ 番目が式になる。\n#a{青}がはじめの分、#b{橙}が増える分。つまみを動かすと、図がのびる。',
    lab: {
      params: [
        { id: 'n', name: '番号', min: 1, max: 8, step: 1, init: 3, fmt: (v) => `${v}番目` },
        { id: 'g', name: '図', min: 1, max: 3, step: 1, init: 1, fmt: (v) => ['', '正方形', '正三角形', 'テーブル'][v] },
      ],
      scene: ({ n, g }) => rowLab((['sq', 'tri', 'table'] as const)[g - 1], n),
      say: ({ n, g }) => {
        const s = LIN[(['sq', 'tri', 'table'] as const)[g - 1]];
        return `#a{はじめの $${s.b}$ ${s.unit}}と、$${s.a}$ ${s.unit}ずつ $${n}$ 回で、$${s.a}×${n}+${s.b}=${s.a * n + s.b}$ ${s.unit}`;
      },
      hint: '番号を1つ進めると、何本（何人）増えるかを数えてみよう',
    },
    lines: [eq('"正方形の "n番目', '#a{1}+#b{3}×n'), eq('', '3n+1')],
    warn: 'はじめの分をわすれて、$3n$ としないように。$n=1$ を入れて、1番目と合うか確かめよう。',
    ex: vals('fig', [10], ['sq']),
  },
  {
    title: '重なる所は、1回だけ数える',
    text: '正方形を1つずつ 4 本と数えると、**重なる棒**を2回数えてしまう。だから $4n$ 本ではない。',
    play: [apart('sq', LIN.sq.name, 0), apart('sq', LIN.sq.name, 1), apart('sq', LIN.sq.name, 2)],
    lines: [eq('n番目', '4n-#e{(n-1)}'), eq('', '3n+1')],
    warn: '重なりは、正方形と正方形の間にある。間の数は、正方形の数より 1 少ない $(n-1)$。',
    ex: vals('how', [4], ['m3']),
  },
  {
    title: '(n−1) が出てくるわけ',
    text: '1番目から数えると、**1番目には、増える分がまだ無い**。だから、増える回数は $(n-1)$ 回。',
    lines: [eq('n番目', '#c{4}+#b{3}(n-1)'), eq('', '4+3n-3'), eq('', '3n+1')],
    warn: '$4+3n$ とすると、1番目が $7$ になってしまう。「1番目の数」と「はじめの分」は、ちがう数。',
    ex: vals('tape', [20, 3, 10], ['len']),
  },
  {
    title: '周りにならべる：かどに注意',
    text: '1辺に $n$ 個ずつ、正方形の周りにならべる。かどを2回数えないように、2通りに数えられる。答えは同じ。',
    lab: {
      params: [
        { id: 'n', name: '1辺の個数', min: 3, max: 9, step: 1, init: 5, fmt: (v) => `${v}個` },
        { id: 'm', name: '数え方', min: 1, max: 2, step: 1, init: 1, fmt: (v) => (v === 1 ? 'かどをひく' : 'ずらして分ける') },
      ],
      scene: ({ n, m }) => ringFig(4, n, m === 1 ? 'corner' : 'pin', {}),
      say: ({ n, m }) => (m === 1 ? `#c{1辺 $${n}$ 個}が4辺。#e{かどの 4 個}を2回数えたので、$${n}×4-4=${4 * n - 4}$ 個` : `#b{$${n}-1=${n - 1}$ 個}のまとまりが4つで、$${n - 1}×4=${4 * n - 4}$ 個`),
      hint: '数え方を切りかえても、全部の個数は同じになる',
    },
    lines: [eq('"全部"', '4n-4'), eq('', '4(n-1)')],
    warn: '「$n$ 番目」と「1辺が $n$ 個」は、ちがう数のことがある。問題文の $n$ が何かを、たしかめよう。昔からある「薬師算」という数あても、このしくみを使っている。',
    ex: vals('yaku', [3]),
  },
  {
    title: '数の列：差を見て、倍数とくらべる',
    text: '$4$ ずつ増える列は、**$4$ の倍数**とくらべる。ちがいは、ずっと同じ。',
    fig: seqFig([7, 11, 15, 19, 23].map((v) => Q(v)), { d: ['+4', '+4', '+4', '+4'], base: { name: '4×"番号"', v: ['4', '8', '12', '16', '20'] }, gap: ['+3', '+3', '+3', '+3', '+3'] }),
    lines: [eq('n番目', '4n+3')],
    warn: '1番目の数を使って $4n+7$ としないように。$n=1$ を入れると $11$ で、合わない。',
    ex: vals('seq', ['7,11,15,19', 20], ['at']),
  },
  {
    title: '逆に、番号を求める',
    text: '「何番目？」と聞かれたら、$n$ 番目の式を **＝ でつないで**、$n$ を求める。はじめの分をよけて、増える分でわる。',
    lines: [eq('3n+1', '100'), eq('3n', '100-1'), eq('n', '99÷3'), eq('n', '33')],
    warn: 'わり切れないときは、「ちょうどその数になる番号は、ない」。番号は、いつも整数。',
    ex: vals('rev', [100], ['sq']),
  },
  {
    title: '2乗の数：たて×横で見る',
    text: '増える数が、$3$、$5$、$7$ と変わるときは、**たて×横の形**を見る。1辺が $n$ 個の正方形なら $n×n=n^2$。',
    lab: {
      params: [{ id: 'n', name: '1辺の個数', min: 1, max: 8, step: 1, init: 4, fmt: (v) => `${v}個` }],
      scene: ({ n }) => sqLab(n),
      say: ({ n }) => `$${S(n)}=${n}^2=${n * n}$${n > 1 ? `。#b{さいごに増えたのは $${2 * n - 1}$ 個}` : ''}`,
      hint: '#b{橙}は、1つ前の正方形から増えた分。L字の形で増えていく',
    },
    lines: [ctr('144=12×12"  だから  "n^2=144"  なら  "n=12')],
    ex: vals('rev', [144], ['full']),
  },
  {
    title: 'カレンダー：まん中を n にする',
    text: 'カレンダーは、**右へ 1、下へ 7** 大きくなる。まん中を $n$ にすると、上と下、左と右の $-7$ と $+7$、$-1$ と $+1$ が消えて、和は $5n$。',
    lab: {
      params: [{ id: 'n', name: 'まん中', min: 9, max: 24, step: 1, init: 16 }],
      scene: ({ n }) => calFig(3, 'x5', n, { bad: fits('x5', 3, n) !== 'ok' }),
      say: ({ n }) => (fits('x5', 3, n) === 'ok' ? `$${FR.x5.at.map((a) => n + a[0] * 7 + a[1]).join('+')}=${5 * n}$。まん中の $${n}×5$ と同じ` : `$${n}$ は、はしの数。十字の形に、かこめない`),
      hint: 'どこへ動かしても、和はまん中の数の 5 倍になる',
    },
    warn: '計算で $n$ が出ても、カレンダーのはしなら、かこめない。さいごに、図で確かめよう。',
    ex: vals('cal', [80], ['x5', 'wed']),
  },
  {
    title: '数の表：右はしを見る',
    text: '1段に $6$ 個ずつなら、右はしは $6$、$12$、$18$ と **$6$ の倍数**。$n$ 段目の右はしは $6n$ で、ほかの数は、1つ前の段の右はしから数えて求める。',
    lab: {
      params: [
        { id: 'k', name: '1段の個数', min: 4, max: 7, step: 1, init: 6, fmt: (v) => `${v}個` },
        { id: 'n', name: '段', min: 1, max: 4, step: 1, init: 3, fmt: (v) => `${v}段目` },
      ],
      scene: ({ k, n }) => tblFig(k, { pick: (r, c) => (r === n && c === k ? 'b' : r <= n ? 'c' : null), hot: (r, c) => r === n && c === k }),
      say: ({ k, n }) => `$${n}$ 段目までに、数は $${k}×${n}=${k * n}$ 個ならぶ。だから、#b{右はしの数は $#b{${k * n}}$}`,
      hint: '1段の個数を変えると、右はしは、その数の倍数に変わる',
    },
    lines: [eq('n段目"の右はし"', '6n'), eq('n段目"の左から2番目"', '6(n-1)+2')],
    warn: '何段目かを求めるときは、右はしの数ではさむ。$50$ は $48$ と $54$ の間だから、$9$ 段目。',
    ex: vals('tblr', [6, 50]),
  },
];
