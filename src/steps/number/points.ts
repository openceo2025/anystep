/* まとめ。動かして確かめる図（lab）は、点を動かす数直線・2つの数の大小・範囲の整数・基準の線（仮平均）の4つ。 */
import { at, boxAt, paper, PW } from '../../figure/chart.ts';
import { dotp, seg, txt, type El, type Scene } from '../../figure/scene.ts';
import { ctr } from '../../kit/line.ts';
import type { Point } from '../../kit/theme.ts';
import { vals } from '../../kit/vals.ts';
import { cN, dMx, M, penOf, sg, T } from './base.ts';
import { NLine } from './figs.ts';
import { ChainFig, setTable, timeFig } from './figs2.ts';

/* ---- 1つの数：符号・絶対値・反対の数 ---- */
const L1 = new NLine([-8, 8], { rows: 2.1, below: 46, flags: [] });
function oneFig(v: number): Scene {
  return L1.scene(
    [
      ...(v ? L1.arrow('a', 0, v, 0, String(Math.abs(v)), 'c') : []),
      dotp('m', [-v, 0], { pen: 'g', r: 5, hollow: true }),
      ...(v ? [L1.under('mt', -v, sg(-v), 'g'), L1.under('vt', v, sg(v), penOf(v))] : []),
      dotp('p', [v, 0], { pen: penOf(v), r: 9 }),
    ],
    `数直線の上の ${T(dMx(v))}。0 からのきょりは ${Math.abs(v)}`,
  );
}

/* ---- 2つの数の大小 ---- */
const L2 = new NLine([-8, 8], { rows: 2, below: 46 });
function twoFig(a: number, b: number): Scene {
  const far = Math.abs(a - b) >= 2;
  return L2.scene([txt('ta', [a, 0.8], 'A', { size: 16, bold: true, pen: 'a' }), txt('tb', [b, far ? 0.8 : 1.6], 'B', { size: 16, bold: true, pen: 'b' }), dotp('A', [a, 0], { pen: 'a', r: 9 }), dotp('B', [b, 0], { pen: 'b', r: far || a !== b ? 9 : 6 }), L2.under('ua', a, dMx(a), 'a'), ...(far ? [L2.under('ub', b, dMx(b), 'b')] : [])], `数直線の上の A ${T(dMx(a))} と B ${T(dMx(b))}`);
}

/* ---- 範囲に入る整数 ---- */
function rangeFig(n: number, inc: number): Scene {
  const L = new NLine([-5.5, 5.5], { rows: 1.5 });
  const ok = [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5].filter((v) => (inc ? Math.abs(v) <= n : Math.abs(v) < n));
  const end = (id: string, v: number): El => dotp(id, [v, 0], { pen: 'b', r: 7, hollow: !inc });
  return L.scene([L.band('bd', -n, n, 'c'), ...ok.filter((v) => Math.abs(v) !== n).map((v) => dotp(`i${v}`, [v, 0], { pen: penOf(v), r: 4.6 })), end('l', -n), end('r', n), txt('lt', [-n, 0.78], dMx(-n), { pen: 'b', size: 15, bold: true }), txt('rt', [n, 0.78], dMx(n), { pen: 'b', size: 15, bold: true })], `絶対値が ${n} ${inc ? '以下' : 'より小さい'}範囲の数直線。整数は ${ok.length} 個`);
}

/* ---- 基準の線を動かす ---- */
const DATA = [153, 148, 155, 146, 158];
const MEAN = 152;
/** 棒の高さは動かさず、基準の線だけを動かす。青と赤の分は変わるのに、平均の線は動かない */
function baseLab(B: number): Scene {
  const y = (v: number): number => 150 - (v - 138) * 6.2;
  const X0 = 50,
    sl = (PW - X0) / DATA.length,
    bw = 30;
  const els: El[] = [];
  DATA.forEach((v, i) => {
    const x = X0 + (i + 0.5) * sl - bw / 2;
    els.push(boxAt(`b${i}`, x, y(Math.min(v, B)), bw, 150 - y(Math.min(v, B)), { pen: 'g', fill: 0.22, w: 1.4, enter: 'none' }));
    els.push(boxAt(`u${i}`, x, y(Math.max(v, B)), bw, y(Math.min(v, B)) - y(Math.max(v, B)), { pen: v >= B ? 'a' : 'e', fill: v >= B ? 0.34 : 0.1, w: 1.5, dash: v < B, enter: 'none' }));
    els.push(txt(`d${i}`, at(x + bw / 2, v < B ? y(v) + 11 : y(v) - 10), v === B ? '0' : sg(v - B), { size: 14, bold: true, pen: penOf(v - B), enter: 'none' }));
    els.push(txt(`v${i}`, at(x + bw / 2, 164), String(v), { size: 13.5, enter: 'none' }));
  });
  els.push(seg('bx', at(X0, 150), at(PW, 150), { w: 1.6, enter: 'none' }), seg('m', at(X0, y(MEAN)), at(PW, y(MEAN)), { pen: 'c', w: 2.4, enter: 'none' }), seg('bl', at(X0, y(B)), at(PW, y(B)), { pen: 'b', w: 2.6, enter: 'none' }));
  /* 2つの線が近いときも、数字が重ならないように、基準の数を少しずらす */
  const near = Math.abs(y(B) - y(MEAN)) < 17;
  els.push(txt('bt', at(32, near ? y(MEAN) + (B > MEAN ? -17 : 17) : y(B)), String(B), { pen: 'b', size: 14.5, bold: true, anchor: 'r', enter: 'none' }), txt('mt', at(32, y(MEAN)), String(MEAN), { pen: 'c', size: 14.5, bold: true, anchor: 'r', enter: 'none' }), dotp('h', at(50, y(B)), { pen: 'b', r: 8 }));
  return paper(els, 174, `5つの棒と、基準 ${B} の線。平均の線はいつも ${MEAN}`);
}
const dayFig = new ChainFig([20, 25, 22, 26], [5, -3, 4], ['1日目', '2日目', '3日目', '4日目'], 'bar');

const list = (xs: readonly number[]): string => xs.map((x) => M(String(x))).join('、');

export const points: Point[] = [
  {
    title: '符号と数直線',
    text: '$0$ より大きい数が **正の数**（符号 ＋）、$0$ より小さい数が **負の数**（符号 −）。$0$** は、どちらでもない**。\n数直線では、$0$ の点を **原点**、右の向きを **正の方向**、左の向きを **負の方向** という。\n整数は、**負の整数・0・正の整数（自然数）** を合わせたもの。',
    lab: {
      params: [{ id: 'v', name: '数', min: -8, max: 8, step: 1, init: -5, fmt: (v) => T(v > 0 ? `+${v}` : String(v)) }],
      scene: ({ v }) => oneFig(v),
      say: ({ v }) => (v === 0 ? '$0$ は、正の数でも負の数でもない。絶対値は $0$' : `$${sg(v)}$ は${v > 0 ? '正' : '負'}の数。絶対値（$0$ からのきょり）は $${Math.abs(v)}$。反対がわの $${sg(-v)}$ も、絶対値は同じ`),
      drag: [{ id: 'p', move: (p) => ({ v: p[0] }) }],
      hint: '点を指で動かして、符号と絶対値がどう変わるかを見よう',
    },
    warn: '$0$ は自然数に入れない。負の整数も、自然数ではないけれど、整数ではある。',
    ex: vals('sign', [7], ['num', 'dn']),
  },
  {
    title: '反対の性質をもつ量',
    text: '「収入と支出」「東と西」のような反対の量は、**片方を ＋ と決めると、もう片方を − で表せる**。\n負の数を使うと、反対のことばで言いかえられる。',
    lines: [ctr('300円の収入→#a{+300円}'), ctr('300円の支出→#e{-300円}'), ctr("-3'kg'重い=3'kg'軽い")],
    warn: '言いかえるときは、**ことばと符号の両方**を反対にする。単位も忘れずに。',
    ex: vals('flip', [-3], ['heavy']),
  },
  {
    title: '絶対値',
    text: '数直線で、$0$** からのきょり**を **絶対値** という。きょりなので、マイナスはつかない。\n絶対値が $4$ になる数は、右と左に1つずつ、**2つ**ある。',
    fig: ((L) => L.scene([...L.arrow('l', 0, -4, 0, '4', 'c'), ...L.arrow('r', 0, 4, 0, '4', 'c'), dotp('a', [-4, 0], { pen: 'e', r: 6 }), dotp('b', [4, 0], { pen: 'a', r: 6 }), L.under('ta', -4, '-4', 'e'), L.under('tb', 4, '+4', 'a'), dotp('o', [0, 0], { r: 4.5 })], '0 から左右に 4 ずつはなれた、−4 と +4'))(new NLine([-4, 4], { rows: 1.6, below: 46 })),
    lines: [ctr('#e{-4}"の絶対値は"#c{4}'), ctr('#a{+4}"の絶対値は"#c{4}'), ctr('0"の絶対値は"#c{0}')],
    warn: '「絶対値が $4$ になる数」を $+4$ だけにしない。$-4$ もあるよ。',
    ex: vals('absn', [4]),
  },
  {
    title: '数の大小と不等号',
    text: '数直線で、**右にある数ほど大きい**。\n**負の数 ＜ 0 ＜ 正の数**。負の数どうしでは、**絶対値が大きいほど小さい**。',
    lab: {
      params: [
        { id: 'a', name: 'A', min: -8, max: 8, step: 1, init: -6, fmt: (v) => T(String(v)) },
        { id: 'b', name: 'B', min: -8, max: 8, step: 1, init: -2, fmt: (v) => T(String(v)) },
      ],
      scene: ({ a, b }) => twoFig(a, b),
      say: ({ a, b }) => (a === b ? `$${a}=${b}$。同じ数` : `$${a}${a < b ? '<' : '>'}${b}$。${a < 0 && b < 0 ? `負の数どうしは、絶対値の大きい $${Math.min(a, b)}$ のほうが小さい` : `右にある $${Math.max(a, b)}$ のほうが大きい`}`),
      drag: [
        { id: 'A', move: (p) => ({ a: p[0] }) },
        { id: 'B', move: (p) => ({ b: p[0] }) },
      ],
      hint: 'A と B を、両方とも $0$ の左に動かして、大小をくらべてみよう',
    },
    warn: '3つの数をならべるときは、$-5<-2<3$ のように、不等号の向きをそろえる。$-2<3>-5$ とは書かない。',
    ex: vals('comp', ['3,-4,0,-1.5'], ['sm']),
  },
  {
    title: '以下・未満と、整数の個数',
    text: '**以下・以上**は、その数を**ふくむ**。**より小さい・より大きい・未満**は、**ふくまない**。\n整数を書き出すときは、数直線の左はしから順に。$0$ と負の整数を忘れないように。',
    lab: {
      params: [
        { id: 'n', name: '絶対値のさかいめ', min: 1, max: 5, step: 0.5, init: 3, fmt: (v) => String(v) },
        { id: 'i', name: 'さかいめをふくむ', min: 0, max: 1, step: 1, init: 0, fmt: (v) => (v ? 'はい' : 'いいえ') },
      ],
      scene: ({ n, i }) => rangeFig(n, i),
      say: ({ n, i }) => {
        const ok = [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5].filter((v) => (i ? Math.abs(v) <= n : Math.abs(v) < n));
        return `絶対値が $${dMx(n)}$ ${i ? '以下' : 'より小さい'}整数：${list(ok)} の **${ok.length} 個**`;
      },
      hint: 'さかいめが整数のとき、「ふくむ」と「ふくまない」で、何個ちがうかな',
    },
    ex: vals('absr', [3], ['lt']),
  },
  {
    title: '基準とのちがいと、仮平均',
    text: '大きな数の平均は、**基準（仮平均）とのちがい**だけを使うと、小さな数の計算になる。\n**平均 ＝ 仮平均 ＋ ちがいの平均**',
    lab: {
      params: [{ id: 'b', name: '基準（仮平均）', min: 142, max: 160, step: 1, init: 150 }],
      scene: ({ b }) => baseLab(b),
      say: ({ b }) => {
        const s = DATA.reduce((x, v) => x + v - b, 0);
        return `ちがいの合計は $${s ? sg(s) : '0'}$、平均は $${s ? sg(s / 5) : '0'}$。$${b}${s < 0 ? '-' : '+'}${dMx(Math.abs(s / 5))}=${MEAN}$ で、**いつも同じ平均**`;
      },
      drag: [{ id: 'h', move: (p) => ({ b: 138 + (150 + p[1]) / 6.2 }) }],
      hint: '#b{基準の線}を上下に動かしてみよう。#c{緑の平均の線}は動くかな',
    },
    warn: 'ちがいの平均を、そのまま答えにしない。さいごに基準をたす。ちがいは「それぞれの数 − 基準」。',
    ex: vals('base', [150, '153,148,155,146,158'], ['cm']),
  },
  {
    title: '前の日とのちがい',
    text: '**前の日とのちがい**は、くらべる相手が毎日変わる。1日ずつ、**順にたして**いく。',
    play: [0, 1, 2, 3].map((k) => dayFig.scene({ from: 0, to: k, label: (i) => String([20, 25, 22, 26][i]) }, `${k + 1}日目までの棒グラフ`)),
    warn: '「前の日とのちがい」を、「基準とのちがい」だと思って、そのまま平均しないように。',
    ex: vals('day', [120, '+15,-8,+6,-20'], ['first', 'nin', 'end']),
  },
  {
    title: '時差',
    text: '時差が − の都市は、東京より時計が**おくれている**。東京の時刻に時差をたすと、その都市の時刻になる。\n計算して $0$ より小さくなったら **前の日**、24 をこえたら **次の日**。',
    fig: timeFig([-5, 9], [{ id: 't', h: 9, s: '"東京"9時', pen: 'a' }, { id: 'c', h: -5, s: '"前の日の"19時', pen: 'c' }], { a: 9, b: -5, s: '-14"時間"', pen: 'e' }, '東京が9時のとき、時差が −14 時間の都市は、前の日の19時'),
    warn: '−14 時間は「14時間おくれている」。同じ瞬間でも、日づけがちがうことがあるよ。',
    ex: vals('tz', [-14, 9, ''], ['tokyo']),
  },
  {
    title: '数の集合と四則',
    text: '○ は、その集まりの中で**いつも計算できる**。× は、できないことがある（除法で、$0$ でわる場合は考えない）。\n数の範囲を広げると、できる計算がふえていく。',
    fig: setTable([['○', '×', '○', '×'], ['○', '○', '○', '×'], ['○', '○', '○', '○']], null, '四則がいつもできるかの表。自然数は加法と乗法、整数は加法・減法・乗法、数全体はすべてできる'),
    lines: [ctr('3-5=#e{-2}"（自然数ではない）"'), ctr('5÷2=#e{[5/2]}"（整数ではない）"')],
    warn: 'できない例が **1つでも** あれば、「いつもできる」とは言えない。',
    ex: vals('set', [], ['nat', 'sub']),
  },
  {
    title: '文字の符号',
    text: '積・商・累乗の符号は、**負の数の個数**で決まる。偶数個なら ＋、奇数個なら −。\n和・差は、$a-b=a+(-b)$ に直して、**数直線で同じ向きか、反対の向きか**を見る。反対の向きなら、絶対値の大小で変わる。',
    lines: [ctr(`${cN(-1, 'a')}<0→-a>0`), ctr('a>0、b<0→ab<0、a-b>0')],
    warn: '$-a$ は、いつも負の数とはかぎらない。$a=-3$ なら、$-a=3$ で正の数。',
    ex: vals('lsign', [], ['p', 'm', 'n', 'amb']),
  },
];
