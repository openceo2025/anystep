/* まとめ。型ごとの「等しい関係」の早見表と、速さ・割合・食塩水の基本の式。
 * つまみを動かす図は、どれも「式が2つ要るわけ」や「何をたすか・ひくか」が目で見えるようにしてある。 */
import { PW, Pond, StepTable, at, bars, sheet } from '../../figure/story.ts';
import { txt, type Scene } from '../../figure/scene.ts';
import { ctr } from '../../kit/line.ts';
import type { Point } from '../../kit/theme.ts';
import { vals, type Vals } from '../../kit/vals.ts';
import { buy } from './count.ts';
import { dig } from './nums.ts';
import { pop } from './rate.ts';
import { mixing } from './salt.ts';
import { walk } from './speed.ts';
import { passing } from './speed2.ts';
import { name, type AnyWord } from './word.ts';

/** 例題の図を、はじめから順に（同じ図がつづく所は1枚にする） */
const figs = (w: AnyWord, v: Vals): Scene[] => {
  const out: Scene[] = [];
  let last = '';
  for (const s of w.solve(w.read(v)).S) {
    const j = s.fig ? JSON.stringify(s.fig.els) : last;
    if (s.fig && j !== last) out.push(s.fig);
    last = j;
  }
  return out;
};

/* ---- 早見表 ---- */
const T = new StepTable(
  'k',
  [
    ['問題', '①の等しい関係', '②の等しい関係'],
    ['個数と代金', '個数の合計', '代金の合計'],
    ['値段のちがい', '1つ分のちがい', '代金の合計'],
    ['2けたの数', '位の数の和', '入れかえた数'],
    ['配る・すわる', '1つめの配り方', '2つめの配り方'],
    ['速さを変える', '道のりの合計', '時間の合計'],
    ['増える・減る', 'もとの数の合計', '増減の合計'],
    ['割引', '定価の合計', '代金の合計'],
    ['食塩水', '食塩水の重さ', '食塩の量'],
  ],
  { head: 'both', size: 13, rowH: 27 },
);
const quick = sheet('問題の種類ごとに、等しい関係を2つならべた表', [(y) => T.at(9, { y, ask: false })]);

/* ---- 個数と代金：りんご 120円、みかん 80円、合わせて 10個で 960円 ---- */
const buyFig = (x: number): Scene => {
  const s = 120 * x + 80 * (10 - x),
    ok = s === 960;
  return sheet(`りんご${x}個、みかん${10 - x}個のときの、個数と代金の帯`, [
    (y) => bars('n', [{ name: '個数', parts: [{ n: x, v: `${x}"個"`, pen: 'a', cut: x }, { n: 10 - x, v: `${10 - x}"個"`, pen: 'c', cut: 10 - x }], up: [{ of: [0, 1], v: '① 合わせて 10個', pen: 'b' }] }], { y, nameW: 40 }),
    (y) => bars('m', [{ name: '代金', parts: [{ n: 120 * x, v: `${120 * x}"円"`, pen: 'a' }, { n: 80 * (10 - x), v: `${80 * (10 - x)}"円"`, pen: 'c' }], down: [{ of: [0, 1], v: `合わせて ${s}円`, ...(ok ? { pen: 'b' as const, hot: true } : {}) }] }, { name: '②', parts: [{ n: 960, v: '960円にしたい', pen: ok ? 'b' : 'g' }] }], { y, max: 1200, nameW: 40 }),
  ]);
};

/* ---- 出会う・追いつく：1周 1200m、A は分速 160m、B は分速 80m ---- */
const lapFig = (t: number): Scene => {
  const P = new Pond('p', { cx: 80, cy: 74, r: 40 }),
    R = new Pond('q', { cx: 247, cy: 74, r: 40 });
  const a = (160 * t) / 1200,
    b = (80 * t) / 1200;
  const one = (Z: Pond, id: string, s: 1 | -1) => [...Z.base({ name: "1周\n1200 'm'" }), ...Z.path(`${id}a`, 0, a, { pen: 'a', r: 44 }), ...Z.path(`${id}b`, 0, s * b, { pen: 'c', r: 36 }), ...Z.token(`${id}A`, a, 'A', { pen: 'a', r: 52 }), ...Z.token(`${id}B`, s * b, 'B', { pen: 'c', r: 28 })];
  return sheet(`1周1200mの池。${t}分後の、反対の向きと同じ向きの図`, [
    () => ({
      els: [
        txt('n1', at(80, 8), '反対の向き', { size: 13.5, bold: true, enter: 'none' }), txt('n2', at(247, 8), '同じ向き', { size: 13.5, bold: true, enter: 'none' }), ...one(P, 'p', -1), ...one(R, 'q', 1),
        txt('s1', at(80, 146), `"和 "${240 * t} 'm'`, { size: 14, bold: true, pen: t === 5 ? 'b' : 'g', ...(t === 5 ? { hot: true } : {}) }), txt('s2', at(247, 146), `"差 "${80 * t} 'm'`, { size: 14, bold: true, pen: t === 15 ? 'b' : 'g', ...(t === 15 ? { hot: true } : {}) }),
      ],
      h: 156,
    }),
  ]);
};

/* ---- 列車：長さ 100m の列車が、300m の鉄橋をわたる ---- */
const trainFig = (d: number): Scene =>
  sheet(`長さ100mの列車が、300mの鉄橋をわたる図。先頭は${d}m進んだ`, [
    (y) => passing('t', y, { title: '先頭が鉄橋にかかったところから', len: "鉄橋 300 'm'", tl: "100 'm'", tunnel: false, hide: false, u: d / 400, dist: d >= 400 ? "300+100 'm'" : null, hot: d >= 400, on: true, trainPx: 62 }),
    (y) => ({ els: [txt('d', at(PW / 2, y + 8), `"先頭が進んだ道のり "${d} 'm'`, { size: 14, bold: true, ...(d >= 400 ? { pen: 'b' as const, hot: true } : {}) })], h: y + 18 }),
  ]);

const walkEx = vals('walk', [1800, 60, 150, 21, 0], ['dist']),
  digEx = vals('dig', [9, 27], ['sum', 'up']),
  popEx = vals('pop', [300, 5, 4, 6], ['inc', 'dec', 'more', 'this']),
  buyEx = buy.kind.ex[0];

export const points: Point[] = [
  {
    title: '解き方の順番',
    text: '**図に整理する → x、y をきめる → 式を2つつくる → 連立方程式を解く → 問題に合うか確かめる → 答える**。どんな文章題でも、この順番は同じ。分からない数が2つなら、文字も2つ、式も2つ。',
    play: figs(buy, buyEx),
    warn: '何を $x$、$y$ としたかを、かならず書く。書いておかないと、最後に何を答えるのか分からなくなる。',
    ex: buyEx,
  },
  {
    title: '等しい関係の早見表',
    text: '文の中から、**等しい関係を2つ**さがす。「合わせて」「等しい」「どちらも同じ」が目じるし。',
    fig: quick,
    warn: '1つの式の中に、個数と代金のような、ちがう種類の量をまぜない。「余る」はたし算、「足りない」はひき算。',
    ex: vals('share', [4, 6, 5, 3], ['candy', 'plus', 'minus']),
  },
  {
    title: '式が2つ要るわけ',
    text: '1つの条件だけだと、合う組がいくつもある。**2つの条件の両方に合う組**は、1つにきまる。',
    lines: [ctr('x+y=10'), ctr('120x+80y=960')],
    lab: {
      params: [{ id: 'x', name: 'りんごの数', min: 0, max: 10, step: 1, init: 7, fmt: (v) => `${v}個` }],
      scene: ({ x }) => buyFig(x),
      say: ({ x }) => (x === 4 ? 'りんご 4 個、みかん 6 個。個数も代金も、**両方とも合った**。' : `個数は 10 個で合っている。でも、代金は ${800 + 40 * x} 円で、960 円に${800 + 40 * x > 960 ? 'するには多すぎる' : 'は足りない'}。`),
      hint: '個数の合計を 10 個のままにして、代金がちょうど 960 円になる所をさがそう。',
    },
  },
  {
    title: '2けたの自然数の表し方',
    text: '十の位が $x$、一の位が $y$ の数は **$10x+y$**。位を入れかえると **$10y+x$**。',
    lines: [name('もとの数', '10x+y'), name('入れかえた数', '10y+x')],
    play: figs(dig, digEx),
    warn: '$xy$ は $x×y$、$x+y$ は位の数の和。どちらも、2けたの数にはならない。',
    ex: digEx,
  },
  {
    title: '速さの問題の基本の式',
    text: '**道のり ＝ 速さ × 時間**、**時間 ＝ 道のり ÷ 速さ**。道のり・速さ・時間の表をつくって、横に見ると式ができる。',
    lines: [name('時間', '[道のり/速さ]')],
    play: figs(walk, walkEx),
    warn: '分と時間、m と km をそろえる。30 分は $[30/60]=[1/2]$ 時間。休んだ時間は、時間の式に入れる。',
    ex: walkEx,
  },
  {
    title: '出会うのは和、追いつくのは差',
    text: '反対の向きなら、2人の道のりの**和**が1周分になると出会う。同じ向きなら、**差**が1周分になると追いつく。',
    lines: [name('出会う', 'A+B=1"周"'.replace('A+B', '"A"+"B"')), name('追いつく', '"A"-"B"=1"周"')],
    lab: {
      params: [{ id: 't', name: '時間', min: 0, max: 15, step: 1, init: 2, fmt: (v) => `${v}分` }],
      scene: ({ t }) => lapFig(t),
      say: ({ t }) => (t === 5 ? '反対の向きの2人が、**出会った**。道のりの和が、ちょうど1周の 1200 m。' : t === 15 ? '同じ向きの A が、B に**追いついた**。道のりの差が、ちょうど1周の 1200 m。' : `${t} 分後。A は ${160 * t} m、B は ${80 * t} m 進んだ。`),
      hint: '左の池で2人が出会う時間と、右の池で A が追いつく時間を、さがしてみよう。',
    },
    warn: '川の上りは「船 − 流れ」、下りは「船 ＋ 流れ」。向きの矢印をかいて、たすかひくかをきめる。',
    ex: vals('pond', [1800, 9, 45]),
  },
  {
    title: '列車は、長さの分も進む',
    text: '鉄橋をわたり終わるのは、**いちばん後ろ**が出たとき。先頭が進んだ道のりは **鉄橋の長さ ＋ 列車の長さ**。',
    lab: {
      params: [{ id: 'd', name: '進んだ道のり', min: 0, max: 400, step: 20, init: 0, fmt: (v) => `${v} m` }],
      scene: ({ d }) => trainFig(d),
      say: ({ d }) => (d === 0 ? '先頭が、鉄橋にかかったところ。ここからはかり始める。' : d < 300 ? `わたっているとちゅう。先頭は ${d} m 進んだ。` : d < 400 ? `先頭は鉄橋の${d === 300 ? 'はしに着いた' : '外に出た'}。でも、列車の後ろは、**まだ鉄橋の上**。` : 'いちばん後ろが出て、わたり終わった。進んだのは $300+100=400$（m）。'),
      hint: '「先頭が出たとき」と「わたり終わったとき」の、道のりのちがいを見よう。',
    },
    warn: 'トンネルに「すっかりかくれている」間は、トンネルの長さ − 列車の長さ。',
    ex: vals('train', [400, 30, 760, 50], ['out']),
  },
  {
    title: '割合は、もとになる量を x、y に',
    text: '「去年より 5% 増えた」なら、もとは**去年の人数**。「定価の 20%引き」なら、もとは**定価**。もとになる量を文字にする。',
    lines: [name('5% 増えた分', '[5/100]x'), name('20%引きの代金', '[80/100]x')],
    play: figs(pop, popEx),
    warn: '20%引きの代金は $[20/100]x$ ではない。また、去年の人数を求めたところで、終わりにしない。',
    ex: popEx,
  },
  {
    title: '食塩水は、食塩の量で式をつくる',
    text: '**食塩の量 ＝ 食塩水の重さ × 濃度**。濃度はたせないが、食塩の量はたせる。',
    lines: [name('食塩の量', '"食塩水の重さ"×["濃度（%）"/100]')],
    lab: {
      params: [{ id: 'x', name: '5%のほうの重さ', min: 20, max: 280, step: 20, init: 220, fmt: (v) => `${v} g` }],
      scene: ({ x }) => mixing(x, 5, 300 - x, 10, 1, true),
      say: ({ x }) => {
        const m = Math.round((5 * x + 10 * (300 - x)) * 10) / 1000;
        const c = Math.round((m / 3) * 100) / 100;
        return `5% を ${x} g、10% を ${300 - x} g。食塩は合わせて ${m} g なので、300 g の食塩水の濃度は${x === 120 ? '、ちょうど **8%**' : `、およそ ${c}%`}。`;
      },
      hint: '全部で 300 g のまま、できる食塩水を 8% にしてみよう。',
    },
    warn: '5% と 10% をまぜても、15% にも、いつも 7.5% にもならない。まぜる量で変わる。',
    ex: vals('salt', [5, 10, 8, 300]),
  },
];
