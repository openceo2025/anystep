/* 確率のまとめ。 */
import { gcd } from '../../core/rational.ts';
import { ctr } from '../../kit/line.ts';
import type { Point } from '../../kit/theme.ts';
import { vals } from '../../kit/vals.ts';
import { gridFig, itemsFig, treeFig, type Look } from './figs.ts';
import { TRIAL_N, trialFig, trials } from './figs2.ts';
import { dice2 } from './k-dice.ts';
import { fullTree } from './k-tree.ts';
import { ballsOf } from './k-one.ts';
import { fr, notFig, range, S } from './base.ts';
import { hitsOf, pairFig, whyOrder, type PairU } from './pairs.ts';

const red = (n: number, d: number): string => {
  const g = gcd(n, d) || 1;
  return fr(n / g, d / g);
};
const eqR = (n: number, d: number): string => (gcd(n, d) > 1 ? `[${n}/${d}]=${red(n, d)}` : `[${n}/${d}]`);
const COIN: Look[] = [
  { t: 'coin', v: '表' },
  { t: 'coin', v: '裏' },
];
const heads = ['"1枚目"', '"2枚目"', '"3枚目"'];
const coins = fullTree([COIN, COIN, COIN], (p) => {
  const n = p.filter((l) => l.t === 'coin' && l.v === '表').length;
  return { hit: n === 2, note: `"表"${n}"枚"` };
});
const people = (n: number): Look[] => range(n).map((i) => ({ t: 'word', v: 'ABCDE'[i] }));
const kakari: PairU = { items: people(5), mode: 'same', hit: (i) => i === 0, rn: '1人目', cn: '2人目', it: '人', alt: '5人から2人の係をえらぶ' };
const lots = (w: number, who: number): PairU => ({ items: range(5).map((i) => ({ t: 'lot', win: i < w, v: S(i < w ? i + 1 : i + 1 - w) })), mode: 'keep', hit: (i, j) => (who === 1 ? i < w : j < w), rn: 'A', cn: 'B', it: 'くじ', alt: '5本のくじを、A、B の順にひく表' });
const bag = ballsOf({ r: 3, w: 2, b: 0 }, true);
const ballU: PairU = { items: bag, mode: 'same', hit: (i, j) => i < 3 !== j < 3, rn: '1つめ', cn: '2つめ', it: '玉', alt: '赤玉3個と白玉2個から2個' };
const cards = (m: 0 | 1 | 2) =>
  itemsFig(
    range(10, 1).map((n) => ({ t: 'card', v: S(n) })),
    () => false,
    { all: true, ...(m === 2 ? { foot: '"6 は、両方の色がついている"' } : {}) },
    '1から10までのカード。2の倍数と3の倍数に色がついている',
    { mark: (i) => [...(m > 0 && (i + 1) % 2 === 0 ? (['c'] as const) : []), ...(m > 1 && (i + 1) % 3 === 0 ? (['d'] as const) : [])] },
  );

export const points: Point[] = [
  {
    title: '確率とは',
    text: 'あることがらの起こりやすさを、数で表したものが **確率**。\nたくさんくり返すと、起こる割合は確率に近づいていく。',
    lab: {
      params: [{ id: 'k', name: '投げた回数', min: 1, max: 8, step: 1, init: 3, fmt: (k) => `${TRIAL_N[k - 1]}回` }],
      scene: ({ k }) => trialFig(1 / 6, k, { v: '[1/6]' }),
      say: ({ k }) => `さいころを $${TRIAL_N[k - 1]}$ 回投げたとき、$1$ の目が出た割合は約 $${trials(1 / 6)[k - 1].toFixed(3)}$。確率は $[1/6]$（約 $0.167$）`,
      hint: 'つまみを右へ動かして、回数をふやしてみよう。割合が、点線に近づいていく',
    },
    warn: '確率 $[1/6]$ は「6回投げると、かならず1回出る」という意味ではない。',
    ex: vals('times', [600, 1], ['eq']),
  },
  {
    title: '確率の求め方と、範囲',
    text: 'どの場合も同じくらい起こりやすいこと（**同様に確からしい**）をたしかめてから、\n**当てはまる数 ÷ 全部の数** を計算する。\n確率は **$0$ 以上 $1$ 以下**。$0$ は決して起こらない、$1$ はかならず起こる。',
    lines: [ctr('"確率"=[#b{"当てはまる場合の数"}/#a{"全部の場合の数"}]')],
    lab: {
      params: [{ id: 'r', name: '赤玉の数', min: 0, max: 10, step: 1, init: 4, fmt: (r) => `${r}個` }],
      scene: ({ r }) => itemsFig(ballsOf({ r, w: 10 - r, b: 0 }), (i) => i < r, { all: true, hits: true }, `10個の玉のうち、赤玉が${r}個`),
      say: ({ r }) => (r === 0 ? '赤玉が $0$ 個。赤玉が出る確率は $[0/10]=0$（決して起こらない）' : r === 10 ? '全部が赤玉。赤玉が出る確率は $[10/10]=1$（かならず起こる）' : `$10$ 個のうち、赤玉が $${r}$ 個。赤玉が出る確率は $${eqR(r, 10)}$`),
      hint: '赤玉を0個にしたとき、10個にしたときの確率を見てみよう',
    },
    warn: '画びょうの「上向き・下向き」は2通りだが、同じくらい起こりやすいとはかぎらない。だから $[1/2]$ とは決められない。',
    ex: vals('ball1', [4, 6, 0], ['r']),
  },
  {
    title: '樹形図で、もれなく数える',
    text: '1つめを決めて、次を決めて…と、**左から順に枝をのばす** 図。\n枝の先の数が、全部の場合の数になる。',
    play: [1, 2, 3].map((d) => treeFig(coins, { d }, { heads, alt: `硬貨3枚の樹形図（${d}枚目まで）` })).concat(treeFig(coins, { notes: true, hits: true }, { heads, alt: '硬貨3枚の樹形図。表が2枚の枝に色がついている' })),
    lines: [ctr('"全部で "#a{8}" 通り、表が2枚は "#b{3}" 通り → "[3/8]')],
    warn: '硬貨2枚の出方は「2枚とも表・1枚ずつ・2枚とも裏」の3通りではなく、**4通り**。「1枚ずつ」は2通りある。',
    ex: vals('coin', [3, 2], ['h', 'eq']),
  },
  {
    title: '2つのさいころは、表で数える',
    text: '6×6 の表に整理すると、全部で **$36$ 通り**。\n2つのさいころは区別するので、$(1, 2)$ と $(2, 1)$ は別の出方。',
    lab: {
      params: [{ id: 'n', name: '目の和', min: 2, max: 12, step: 1, init: 5 }],
      scene: ({ n }) => gridFig(dice2((a, b) => S(a + b), (a, b) => a + b === n, `目の和が${n}のますに色をつけた表`), { vals: true, hits: true }),
      say: ({ n }) => `目の和が $${n}$ になるのは $${6 - Math.abs(n - 7)}$ 通り。確率は $${eqR(6 - Math.abs(n - 7), 36)}$`,
      hint: '和を変えると、色のますが動く。いちばん多いのは、和がいくつのとき？',
    },
    warn: '全部の場合を $12$ 通りや $6$ 通りにしないこと。',
    ex: vals('dice', [5], ['sum', 'eq']),
  },
  {
    title: '起こらない確率',
    text: '起こる確率と、起こらない確率を合わせると $1$。\n「**少なくとも1つは…**」は、反対の「**1つも…ない**」を考えて、$1$ からひくと速い。',
    lines: [ctr('"（起こらない確率）"=1-"（起こる確率）"')],
    fig: notFig(1, 8, '少なくとも1枚は表', '1枚も表が出ない', 'all'),
    warn: '「少なくとも1枚は表」の反対は、「3枚とも表」ではなく「1枚も表が出ない」。',
    ex: vals('coin', [3, 1], ['h', 'ge']),
  },
  {
    title: '順番を区別する？ しない？',
    text: '入れかえたとき **結果が変わる** なら、順番を区別する（委員長と副委員長、2けたの整数、1個ずつ順に）。\n**結果が同じ** なら、区別しない（2人の係、同時に2個、試合の組）。',
    play: (whyOrder(kakari).blocks[0] as { play: import('../../figure/scene.ts').Scene[] }).play,
    lines: [ctr('"5人から委員長と副委員長："5×4=20"（通り）"'), ctr('"5人から2人の係："20÷2=10"（通り）"')],
    warn: '全部の場合と、当てはまる場合で、区別のしかたをそろえよう。',
    ex: vals('pick', [5], ['kakari', 'a']),
  },
  {
    title: '同じ色の玉も、区別する',
    text: '同じくらい起こりやすいのは「色」ではなく、**玉1個1個**。番号をつけて数える。\n問題文の「**もどす**」「**もどさない**」も、かならず確かめよう。',
    fig: pairFig(ballU, { hits: true, foot: '"赤と白が1個ずつ："[6/10]=[3/5]' }),
    warn: '「赤と赤・赤と白・白と白の3通りだから $[1/3]$」とは、いえない。起こりやすさがちがうから。',
    ex: vals('ball', [3, 2, 0], ['same', 'rw']),
  },
  {
    title: 'くじは、先でもあとでも同じ',
    text: 'ひいたくじをもどさなくても、**先にひく人とあとにひく人の、当たる確率は同じ**。\n「公平かどうか」「どちらが起こりやすいか」は、**確率の値を書いて** 説明する。',
    lab: {
      params: [
        { id: 'w', name: '当たりの数', min: 1, max: 4, step: 1, init: 2, fmt: (w) => `5本中${w}本` },
        { id: 'who', name: '見る人', min: 1, max: 2, step: 1, init: 1, fmt: (x) => (x === 1 ? '先にひく A' : 'あとにひく B') },
      ],
      scene: ({ w, who }) => pairFig(lots(w, who), { hits: true }),
      say: ({ w, who }) => `${who === 1 ? '先にひく A' : 'あとにひく B'} が当たるのは $${hitsOf(lots(w, who)).length}$ 通り。確率は $${eqR(hitsOf(lots(w, who)).length, 20)}$`,
      hint: '「見る人」を A と B で切りかえて、色のますの数をくらべてみよう',
    },
    warn: '「先にひくと、当たりが残っているから得」と思いがち。確率を求めて、くらべよう。',
    ex: vals('lot', [5, 2], ['keep', 'fair']),
  },
  {
    title: '「または」と「かつ」',
    text: '「A **または** B」は、どちらか一方でも当てはまるもの。**重なりを2回数えない** ように、1回分をひく。\n「A **かつ** B」は、両方に当てはまるものだけ。',
    play: [cards(0), cards(1), cards(2)],
    lines: [ctr('"2の倍数または3の倍数："#c{5}+#d{3}-1=7"（枚）"'), ctr('"確率は "[7/10]')],
    warn: '$[5/10]+[3/10]=[8/10]$ とすると、$6$ を2回数えてしまう。',
    ex: vals('orand', [10, 2, 3], ['or']),
  },
];
