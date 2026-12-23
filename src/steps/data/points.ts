/* データSTEP のまとめ。教科書の「大切なこと」を9項目に。動かせる図（lab）は4つ。
 *
 * 1. 表とグラフ  2. 階級の幅（動かせる）  3. 範囲と代表値（動かせる）  4. 分布の形  5. 表からの代表値
 * 6. 相対度数  7. 累積度数（動かせる）  8. 確率（動かせる）  9. グラフのえらび方と、考える順番 */
import { Q } from '../../core/rational.ts';
import { poly, seg, txt, dotp, type El, type Pen, type Scene } from '../../figure/scene.ts';
import { ctr, eq } from '../../kit/line.ts';
import { makeTools, seeded } from '../../kit/rng.ts';
import type { Point } from '../../kit/theme.ts';
import { vals } from '../../kit/vals.ts';
import { nMx, qnum } from '../../math/num.ts';
import { at, axes, balanceFig, boxAt, boxesFig, cardsFig, histFig, paper, PW, wd } from './figs.ts';
import { cumFig, pairFig, tableFig } from './figs2.ts';
import { CTX, dataOf, edge, mkTab, peaks, tabMean, tabOf, topCls, uq, type Ctx, type Tab } from './model.ts';
import { pivotFig } from './s-table.ts';
import { airyPoint, near } from './talk.ts';

const S = String;
const ctx = (v: string): Ctx => CTX.find((c) => c.v === v)!;
const nums = (s: string): ReturnType<typeof Q>[] => s.split(',').map((x) => Q(Number(x)));

/* ---- 1. ばらばらの数 → 表 → 柱 → 折れ線 ---- */

const BALL = '18,25,12,21,30,16,23,20,14,27,22,19';
const flow = (): Scene[] => {
  const D = dataOf(nums(BALL), ctx('ball')),
    T = tabOf(D, Q(10), Q(5));
  return [cardsFig(D, 'ばらばらのデータのカード'), boxesFig(D, T, { placed: true, count: true, total: true }), histFig(T, { D, num: true }), histFig(T, { D, solid: true, nums: true }), histFig(T, { line: 'full' })];
};

/* ---- 2. 階級の幅 ---- */

const WAY = '5,7,8,9,10,11,11,12,12,13,14,16,18,21,24,26,27,28,28,29,31,32,34,37';
/** 0 から 40 までを、すき間なく区切れる幅だけ */
const WS = [4, 5, 8, 10, 20];
const widTab = (i: number): Tab => tabOf(dataOf(nums(WAY), ctx('min')), Q(0), Q(WS[i]));
const widSay = (i: number): string => {
  const T = widTab(i),
    n = peaks(T.f).length;
  return `階級の幅が ${uq(T.c, S(WS[i]))}だと、${n === 1 ? '山が $1$ つ' : `山が $${n}$ つ`}に見える。${i === 0 ? '細かく分けると、でこぼこがふえる' : i === WS.length - 1 ? 'まとめすぎると、分布の形が分からなくなる' : n === 1 ? '2つの集まりが、くっついてしまった' : 'どのカードも、同じデータのまま'}`;
};

/* ---- 3. 平均値と中央値：1つの点だけを動かす ---- */

/** 動かさない6つの点。どこへ動かしても、4番目（中央値）は 6 のまま */
const BASE = [4, 5, 6, 6, 7, 8];
const balance = (v: number): Scene => {
  const vs = [...BASE, v];
  return balanceFig(vs, vs.reduce((a, b) => a + b, 0) / 7, { min: 0, max: 20, median: 6, hot: 6, label: `平均値${near(Q(36 + v, 7), 1).s}` });
};

/* ---- 4. 分布の形と、3つの代表値の位置 ---- */

/** 中央値の見当：真ん中の番号がある階級の中を、度数で等分したとみた位置 */
const midGuess = (T: Tab): number => {
  const h = T.N / 2,
    i = T.cum.findIndex((c) => c >= h),
    before = i ? T.cum[i - 1] : 0;
  return qnum(T.lo) + qnum(T.w) * (i + (h - before) / T.f[i]);
};
const shape = (f: number[], name: string): Scene => {
  const T = mkTab(CTX[0], Q(0), Q(5), f),
    top = topCls(T)[0];
  const marks: [string, number, string, Pen][] = [
    ['mo', 5 * top + 2.5, '最頻値', 'b'],
    ['md', midGuess(T), '中央値', 'c'],
    ['mn', qnum(tabMean(T)), '平均値', 'e'],
  ];
  return histFig(T, {
    h: 226,
    max: 14,
    pick: (i) => (i === top ? 'b' : null),
    more: (g) => [
      ...marks.flatMap(([id, v, s, pen], i): El[] => [seg(id, at(g.x(v), 40 + i * 17), at(g.x(v), g.base), { pen, w: 2.2, dash: true }), txt(`${id}t`, at(g.x(v), 31 + i * 17), s, { pen, bold: true, size: 13, box: true })]),
      txt('nm', at(PW / 2 + 10, 9), wd(name), { size: 14, bold: true }),
    ],
    alt: `${name}のヒストグラムと、平均値・中央値・最頻値の位置`,
  });
};

/* ---- 8. くり返しためす：相対度数が落ちつくようす ---- */

const P0 = 0.4;
/** 組ごとの乱数の種。はじめのうちの動きが、それぞれちがって見えるものを選んである */
const SEEDS = ['cap1', 'cap2', 'cap3', 'cap4', 'cap5'];
const memo = new Map<number, number[]>();
/** k 組目が、10回・20回・…・1000回投げたときまでの、表の回数 */
export function runs(k: number): number[] {
  const got = memo.get(k);
  if (got) return got;
  const t = makeTools(seeded(SEEDS[k - 1])),
    out: number[] = [];
  let h = 0;
  for (let i = 1; i <= 1000; i++) {
    if (t.rng() < P0) h++;
    if (i % 10 === 0) out.push(h);
  }
  memo.set(k, out);
  return out;
}
const runFig = (k: number, n: number): Scene => {
  const hs = runs(k),
    m = n / 10;
  const { els, g } = axes({ lo: 0, hi: 1020, max: 1, h: 206, ticks: [0, 200, 400, 600, 800, 1000].map((v) => ({ v, s: S(v) })), xName: '（回）', yName: '相対度数' });
  const pt = (i: number): [number, number] => [g.x(i * 10), g.y(hs[i - 1] / (i * 10))];
  /* 点の数はいつも同じにして、まだ投げていない分は、いまの所に重ねておく（線がのびるように動く） */
  const ps = hs.map((_, i) => at(...pt(Math.min(i + 1, m))));
  const [x, y] = pt(m);
  return paper(
    [
      ...els,
      seg('goal', at(g.L, g.y(P0)), at(g.R, g.y(P0)), { pen: 'e', w: 2, dash: true }),
      /* 1000回目の点と重ならないように、その組の最後の値の、反対がわに書く */
      txt('goalt', at(g.R - 2, g.y(P0) + (hs[99] < 1000 * P0 ? -13 : 13)), '0.4', { pen: 'e', bold: true, size: 13, anchor: 'r' }),
      poly('run', ps, { open: true, pen: 'c', w: 2.4, enter: 'none' }),
      dotp('now', at(x, y), { pen: 'c', r: 5, hot: true }),
    ],
    206,
    `${n}回までの、相対度数の折れ線。いまは ${near(Q(hs[m - 1], n), 3).s}`,
  );
};

/* ---- 9. データで考える順番 ---- */

const STEPS: readonly (readonly [string, string])[] = [
  ['知りたいことを決める', '図書室を使う人は、ふえた？'],
  ['調べる計画を立てる', 'だれに、何を、どうやって聞くか'],
  ['データを集めて整理する', '多いときは、表計算ソフトが速い'],
  ['分布や代表値から考える', '表・グラフ・平均値・割合など'],
  ['分かったことを伝える', '根拠と、まだ分からないことも'],
];
const orderFig = (on: number): Scene => {
  const h = 38,
    gap = 8,
    els: El[] = [];
  STEPS.forEach(([a, b], i) => {
    const y = 2 + i * (h + gap),
      hit = i === on;
    els.push(boxAt(`b${i}`, 20, y, PW - 44, h, { pen: hit ? 'b' : 'a', fill: hit ? 0.3 : 0.1, w: hit ? 2.4 : 1.4, enter: 'none' }));
    els.push(txt(`n${i}`, at(37, y + h / 2), S(i + 1), { size: 17, bold: true, pen: hit ? 'b' : 'a', enter: 'none' }));
    els.push(txt(`t${i}`, at(54, y + 12), wd(a), { size: 13.5, bold: true, anchor: 'l', enter: 'none' }), txt(`s${i}`, at(54, y + 28), wd(b), { size: 12, pen: 'g', anchor: 'l', enter: 'none' }));
    if (i) els.push(seg(`a${i}`, at(PW / 2, y - gap + 0.5), at(PW / 2, y - 0.5), { pen: 'g', w: 2, ends: '>', enter: 'none' }));
  });
  /* 最後から、はじめへもどる矢印（分からないことが、次の問いになる） */
  const y1 = 2 + 4 * (h + gap) + h / 2,
    y0 = 2 + h / 2;
  els.push(poly('back', [at(PW - 24, y1), at(PW - 8, y1), at(PW - 8, y0)], { open: true, pen: 'g', w: 2, enter: 'none' }), seg('backa', at(PW - 8, y0), at(PW - 23, y0), { pen: 'g', w: 2, ends: '>', enter: 'none' }));
  return paper(els, 5 * (h + gap), `データで考える順番。${STEPS.map(([a], i) => `${i + 1} ${a}`).join('、')}。最後から、はじめにもどる`);
};

/* ---- まとめ ---- */

const MEAN = mkTab(ctx('ball'), Q(10), Q(5), [2, 5, 8, 4, 1]),
  TA = mkTab(ctx('ball'), Q(10), Q(5), [3, 8, 6, 2, 1]),
  TB = mkTab(ctx('ball'), Q(10), Q(5), [4, 8, 15, 14, 9]),
  CUM = MEAN;
const mfFoot = nMx(CUM.f.reduce((s, f, i) => s + f * (12.5 + 5 * i), 0), true);

const POINTS: Point[] = [
  {
    title: '度数分布表とヒストグラム',
    text: 'データを、同じ幅の区間（**階級**）に分けて、入った個数（**度数**）を数えた表が **度数分布表**。\n柱のように積み上げた図が **ヒストグラム**、上の辺の真ん中を結んだ線が **度数折れ線**（度数分布多角形）。\nこうすると、どこに集まり、どう広がっているか（**分布**）が見える。',
    play: flow(),
    warn: '$15$ は「$10$ 以上 $15$ 未満」ではなく、「$15$ 以上 $20$ 未満」に入る。ヒストグラムの間はあけない。折れ線は、両はしを $0$ につなぐ。',
    ex: vals('tbl', [BALL, 10, 5], ['ball', 'p']),
  },
  {
    title: '階級の幅で、見える形が変わる',
    text: '同じデータでも、区切る幅を変えると、山の数が変わって見えることがある。**1つの図だけで決めつけず**、幅を変えた図も見よう。',
    lab: {
      params: [{ id: 'i', name: '階級の幅', min: 0, max: WS.length - 1, step: 1, init: 1, fmt: (i) => `${WS[i]} 分` }],
      scene: ({ i }) => histFig(widTab(i), { D: dataOf(nums(WAY), ctx('min')), solid: true, nums: true, range: [-3, 43], max: 15 }),
      say: ({ i }) => widSay(i),
      hint: '$24$ 人の通学時間。幅を広くすると、2つの山がどうなるかを見よう',
    },
    ex: vals('wid', ['6,8,12,11,13,10,14,12,18,22,26,28,25,27,31,33,7,16', 0, 10, 5], ['min']),
  },
  {
    title: '範囲と、3つの代表値',
    text: '**範囲**（レンジ）：最大値 − 最小値。散らばりの広さ。\n**平均値**：全部をならした値（合計 ÷ 個数）。\n**中央値**（メジアン）：大きさの順にならべた、真ん中の値。個数が偶数なら、真ん中の2つの平均。\n**最頻値**（モード）：いちばん多く出てくる値。',
    lab: {
      params: [{ id: 'v', name: '動かす点', min: 0, max: 20, step: 1, init: 9 }],
      scene: ({ v }) => balance(v),
      say: ({ v }) => {
        const m = near(Q(36 + v, 7), 1),
          far = v >= 13 ? 'はなれた値のほうへ、平均値だけが引っぱられる' : v === 6 ? '2つが、ぴったりそろった' : '';
        return `点が $#b{${v}}$ のとき、#e{平均値}は${m.exact ? ' ' : '約 '}$#e{${m.s}}$。#c{中央値}は $#c{6}$ のまま。${far}`;
      },
      drag: [{ id: 'q6', move: (p) => ({ v: Math.round(((p[0] - 22) / (PW - 44)) * 20) }) }],
      hint: 'オレンジの点を、指で左右に動かしてみよう。三角の支えが平均値（つりあう所）、緑の線が中央値',
    },
    warn: '中央値は、かならず **小さい順にならべてから** さがす。最頻値で答えるのは、出てきた回数ではなく、その **値**。',
    ex: vals('raw', ['3,5,2,3,4,3,24,4,2,5'], ['book', 'all']),
  },
  {
    title: '分布の形と、代表値のえらび方',
    text: 'かたよりの無い分布では、3つの代表値が近くなる。長くのびたすそや、はなれた値（**外れ値**）があると、平均値がそちらへ引っぱられる。\n何を知りたいかで、合う代表値をえらぼう。',
    lines: [eq('"真ん中を知りたい"', '"中央値"', '→'), eq('"多いのはどれか"', '"最頻値"', '→'), eq('"ならすといくつか"', '"平均値"', '→')],
    play: [shape([1, 3, 6, 8, 6, 3, 1], 'かたよりの無い形'), shape([5, 8, 6, 4, 2, 2, 1], '右に長くのびた形'), shape([1, 2, 2, 4, 6, 8, 5], '左に長くのびた形')],
    warn: '「平均値より上だから、上位半分に入る」とは言えない。半分に分けるのは **中央値**。',
    ex: vals('say', ['9,8,4,3,2,2', 0, 5, '11.3'], ['min', 'half']),
  },
  {
    title: '表から代表値を求める',
    text: '表では、1つ1つの値が分からない。そこで、階級の真ん中の値（**階級値**）で代表させる。\n**最頻値**：度数がいちばん大きい階級の、階級値。\n**中央値**：真ん中の番号の人が入る階級をさがす。\n**平均値**：全員が階級値にいるとみて、下の式で求める。',
    lines: [ctr('"平均値"=["（階級値×度数）の合計"/"度数の合計"]')],
    play: [tableFig(MEAN, { cols: ['mid', 'f'], bars: 'f', foot: { f: S(MEAN.N) } }), tableFig(MEAN, { cols: ['mid', 'f', 'mf'], bars: 'f', foot: { f: S(MEAN.N), mf: mfFoot } }), pivotFig(MEAN, qnum(tabMean(MEAN)), `平均値${near(tabMean(MEAN), 2).s}`)],
    warn: '合計をわるのは **度数の合計**。階級の数でわらないように。階級の **幅** と **階級値** も、まちがえやすい。',
    ex: vals('freq', ['2,5,8,4,1', 10, 5], ['ball', 'mean']),
  },
  {
    title: '相対度数で、公平にくらべる',
    text: '度数の合計（総度数）がちがう2つは、**相対度数**（全体を $1$ とみた割合）でくらべる。\n折れ線が **右にあるほど**、値が大きい人の割合が多い。',
    lines: [eq('"相対度数"', '["その階級の度数"/"度数の合計"]')],
    play: [pairFig(TA, TB, ['1組', '2組'], { rel: false }), pairFig(TA, TB, ['1組', '2組'], { rel: true })],
    warn: '相対度数を使うわけは「**度数の合計がちがうから**」。四捨五入した相対度数をたすと、ちょうど $1$ にならないこともある。',
    ex: vals('two', ['3,8,6,2,1', '4,8,15,14,9', 10, 5], ['ball', 'kumi']),
  },
  {
    title: '累積度数と、累積相対度数',
    text: '**累積度数**：いちばん小さい階級から、その階級までの度数の合計。\n**累積相対度数**：累積度数を、度数の合計でわった割合。\n「○○ 未満は何人？ 何%？」に、すぐ答えられる。',
    lab: {
      params: [{ id: 'i', name: '境目', min: 0, max: 4, step: 1, init: 2, fmt: (i) => `${edge(CUM, i + 1)} m` }],
      scene: ({ i }) => cumFig(CUM, { line: 'full', read: i }),
      say: ({ i }) => {
        const r = near(Q(CUM.cum[i], CUM.N), 2);
        return `$${edge(CUM, i + 1)}$ m 未満は、$${CUM.cum[i]}$ 人。累積相対度数は $[${CUM.cum[i]}/${CUM.N}]${r.eq}#c{${r.s}}$ で、全体の $${nMx(Math.round((CUM.cum[i] * 100) / CUM.N), true)}$ %`;
      },
      hint: '境目を動かして、「そこまでに何人いるか」を読んでみよう',
    },
    warn: 'その階級 **だけ** の度数や相対度数と、まちがえないようにしよう。グラフの点は、階級の **右はし** に打つ。',
    ex: vals('freq', ['2,5,8,4,1', 10, 5], ['ball', 'cum']),
  },
  {
    title: '起こりやすさと確率',
    text: '起こりやすさの程度を表す数が **確率**。くり返す回数をふやすと、相対度数は **一定の値に近づく**。その値を、確率の見当にする。\n**降水確率** も同じ考え方。似た天気の日が $100$ 日あったら、およそ何日で雨がふるかを表す。',
    lab: {
      params: [
        { id: 'n', name: '投げた回数', min: 10, max: 1000, step: 10, init: 100, fmt: (v) => `${v}回` },
        { id: 'k', name: '何人目', min: 1, max: SEEDS.length, step: 1, init: 1, fmt: (v) => `${v}人目` },
      ],
      scene: ({ n, k }) => runFig(k, n),
      say: ({ n, k }) => {
        const h = runs(k)[n / 10 - 1],
          r = near(Q(h, n), n < 1000 ? 2 : 3);
        return `$${n}$ 回投げて、表は $${h}$ 回。相対度数は $[${h}/${n}]${r.eq}#c{${r.s}}$。${n < 100 ? 'まだ、大きく動いている' : n < 400 ? '動きが、小さくなってきた' : 'もう、ほとんど動かない'}`;
      },
      hint: '表の出る確率が $0.4$ のキャップを、コンピュータで投げてみた。回数をふやしたり、投げる人を変えたりしてみよう',
    },
    warn: '確率が $0.4$ でも、「$10$ 回のうち、かならず $4$ 回」ではない。起こるか起こらないかの2通りだから $[1/2]$、とも言えない。',
    ex: vals('trial', ['50,100,200,500,1000', '27,45,86,208,411'], ['cap']),
  },
  {
    title: 'グラフのえらび方と、考える順番',
    text: '**質的データ**：種類や名前を表す（好きな給食・背番号など）。\n**量的データ**：大きさを表す数（時間・長さ・得点など）。\nデータの種類と、伝えたいことに合わせてグラフをえらび、**数を根拠にして** 考えを伝えよう。',
    lines: [eq('"多さ"', '"棒グラフ"', '→'), eq('"割合"', '"帯グラフ・円グラフ"', '→'), eq('"変化"', '"折れ線グラフ"', '→'), eq('"散らばり"', '"ヒストグラムなど"', '→')],
    play: [0, 1, 2, 3, 4].map(orderFig),
    warn: '1つの代表値、1つのグラフだけで決めつけないように。たての目もりが $0$ から始まらない棒グラフは、差が大きく見えるので注意。',
    ex: vals('axis', ['412,418,425,430', 400]),
  },
];
/** 文の「、」や単位の空きは、解き方の文と同じ道具で直す */
export const points: Point[] = POINTS.map(airyPoint);
