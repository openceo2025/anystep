/* 「なぜ？」の説明（その2）：手ごとの小さな疑問。同じ問題の中で、同じ説明がくりかえし出ないように分けてある。 */
import { why } from '../../kit/build.ts';
import { calc, calc0, ctr } from '../../kit/line.ts';
import type { Why } from '../../kit/theme.ts';
import { vennFig } from './figs.ts';
import { sieveFig, stackFig, tilesFig, timeFig } from './figs2.ts';
import { type Fac, facMx, factor, flat, gcdAll, lcmAll, pensFor, powMx } from './num.ts';

/* ---- ふるい ---- */

export const whyKeep = (p: number): Why => {
  const cut = new Map<number, number>([[1, 1]]);
  const pens = pensFor([2, 3, 5, 7]);
  const before = sieveFig(1, 30, new Map(cut), { pens });
  for (let v = 2 * p; v <= 30; v += p) cut.set(v, p);
  return why(`なぜ、${p} は消さないの？`, `$${p}$ の約数は $1$ と $${p}$ の2つだけ。だから素数。消すのは、$${p}$ **より大きい**倍数。`, [
    { play: [before, sieveFig(1, 30, cut, { pens, now: p, keep: [p] })], note: `$${2 * p}=${p}×2$、$${3 * p}=${p}×3$ は、$${p}$ という約数をもつ` },
  ]);
};
export const whyFrom = (p: number): Why =>
  why(`${p} の倍数で、新しく消えるのは？`, `$${p}×${p}=${p * p}$ から。それより小さい $${p}$ の倍数は、**もう消えている**。`, [
    { lines: [2, 3, 5, 7, 11, 13].filter((k) => k < p).slice(0, 3).map((k) => calc0(`${p}×${k}=${p * k}"  … "${k}" の倍数で消えた"`)).concat(calc0(`${p}×${p}=#c{${p * p}}"  … はじめて消える"`)) },
    { text: `$${p}×□$ の □ が $${p}$ より小さいと、もっと小さい素数の倍数にもなっている。` },
  ]);

/** 表のとちゅうから始めるとき、3 や 5 の倍数を見分けるコツ */
export const whyMark = (p: 3 | 5): Why =>
  p === 3
    ? why('3 の倍数は、どう見つける？', '**位の数をぜんぶたした和**が $3$ の倍数なら、その数も $3$ の倍数。1つ見つけたら、$3$ ずつ進む。', [{ lines: [calc0('51"："5+1=6"  … "3" の倍数"'), calc0('57"："5+7=12"  … "3" の倍数"'), calc0('53"："5+3=8"  … ちがう"')] }], '$51$ と $57$ は、素数とまちがえやすい。かならず確かめよう。')
    : why('5 の倍数は、どう見つける？', '**一の位が 0 か 5** の数。一の位が $0$ の数は、$2$ の倍数としてもう消えている。', [{ lines: [calc0('45=5×9'), calc0('55=5×11'), calc0('65=5×13')], note: 'だから、残っているのは一の位が $5$ の数だけ' }]);

/* ---- 最大公約数・最小公倍数 ---- */

export const whyRung = (): Why =>
  why('4 や 6 で、わってもいいの？', '**両方われる数なら、何でわってもよい**。小さい素数から順にわるのは、見落とさないため。', [
    { lines: [ctr('"24 と 36 を、"2"、"2"、"3" の順にわる"'), ctr('"24 と 36 を、"12" で1回わる"')], note: 'どちらも、左の数をかけると $12$' },
    { text: '大きい数を見つけられたら、早く終わる。見つからなければ、$2$、$3$、$5$ の順にためせばよい。' },
  ], '3つの数の最小公倍数だけは、素数でわろう。大きい数でまとめてわると、数えまちがえることがある。');
/** 答えの大きさ・われるかを、もとの数で見直す */
export const whyCheck = (a: readonly number[], what: 'g' | 'l'): Why => {
  const v = what === 'g' ? gcdAll(a) : lcmAll(a);
  return why('合っているかは、どう見直す？', what === 'g' ? '**もとの数が、どれも答えでわりきれる**ことを見る。のこりに、共通の約数がなければ正しい。' : '**答えが、どの数でもわりきれる**ことを見る。', [
    { lines: a.map((x) => calc0(what === 'g' ? `${x}=#c{${v}}×${x / v}` : `#c{${v}}=${x}×${v / x}`)) },
    { text: `${a.map((x) => `$${what === 'g' ? x / v : v / x}$`).join(' と ')} に共通の約数は $1$ だけ。だから、${what === 'g' ? 'もっと大きくはできない' : 'もっと小さくはできない'}。` },
  ]);
};

/* ---- ベン図 ---- */

const zone = (a: number, b: number) => {
  const g = gcdAll([a, b]);
  const z = { L: flat(factor(a / g)), M: flat(factor(g)), R: flat(factor(b / g)) };
  return { z, pens: pensFor([...new Set([...z.L, ...z.M, ...z.R])].sort((p, q) => p - q)) };
};
/** 輪の重なり＝最大公約数、ぜんぶ＝最小公倍数。答えが見えないように、12 と 18 の例で見せる */
export const whyOverlap = (what: 'g' | 'l'): Why => {
  const { z, pens } = zone(12, 18),
    names = ['12', '18'] as const;
  return why(what === 'g' ? 'なぜ、重なりが最大公約数なの？' : 'なぜ、ぜんぶで最小公倍数なの？', what === 'g' ? '重なりには、**両方がもっている素数**だけが入る。ぜんぶかけると、いちばん大きい公約数。' : '左の輪も右の輪も、まるごとふくむ。**両方の倍数**で、むだなカードが1枚もない。', [
    { play: [vennFig({ ...z, names, joined: false }, pens), vennFig({ ...z, names }, pens), vennFig({ ...z, names, hot: what === 'g' ? 'mid' : 'all', foot: what === 'g' ? '最大公約数：2×3=6' : '最小公倍数：2×2×3×3=36' }, pens)], note: '$12$ と $18$ の例。同じカードを、重なりに入れる', ms: 1200 },
  ]);
};
/** 輪の一部は、わり算で求められる */
export const whyPart = (G: number, A: number): Why =>
  why('なぜ、わり算で求められるの？', '1つの輪の中の数は、**かけ算でつながっている**。だから、わかっている部分でわれば、のこりが出る。', [
    { lines: [calc0(`"左の輪 ＝ 重なり × 左だけ"`), calc0(`${A}=${G}×□`), calc0(`□=${A}÷${G}=#c{${A / G}}`)] },
  ], 'ひき算ではないよ。輪の中の数は、たしたのではなく、かけたものだから。');

/* ---- 2乗にする ---- */

/** いちばん小さい数にするには、たりない分だけ */
export function whyLeast(p: number, e: number, k: 2 | 3, op: 'x' | 'd'): Why {
  const r = e % k;
  if (!r)
    return why('かける数・わる数が 1 でいいの？', '$1$ も自然数。はじめからそろっているなら、**何もたさなくてよい**。', [{ lines: ctr(`${powMx(p, e)}=(${powMx(p, e / k)})^${k}`), note: `指数の $${e}$ は、$${k}$ でわりきれる` }]);
  const d = op === 'x' ? k - r : r;
  const row = (t: number) => calc0(op === 'x' ? `${powMx(p, e)}×${powMx(p, t)}=${powMx(p, e + t)}` : `${powMx(p, e)}÷${powMx(p, t)}=${e - t ? powMx(p, e - t) : 1}`);
  return why('なぜ、それがいちばん小さいの？', `**${op === 'x' ? 'たりない分' : 'はんぱな分'}だけ**を${op === 'x' ? 'たす' : '取る'}から。ほかの素数や、よけいな枚数は使わない。`, [
    { lines: [row(d), ...(op === 'x' || e - d - k >= 0 ? [row(d + k)] : [])], note: `$${p}$ の指数は、$${d}$ 枚だけで${k === 2 ? '偶数' : ' $3$ の倍数'}になる${op === 'x' || e - d - k >= 0 ? `。$${d + k}$ 枚でもそろうけれど、むだに大きい` : ''}` },
  ], `すでに${k === 2 ? '偶数' : ' $3$ の倍数'}の指数には、さわらないこと。`);
}
export function whyHalf(k: 2 | 3): Why {
  return why(k === 2 ? 'なぜ、指数を半分にするの？' : 'なぜ、指数を 3 でわるの？', `カードを $${k}$ つの組に、同じ枚数ずつ分けるから。1組の枚数は、指数を $${k}$ でわった数。`, [
    { lines: k === 2 ? [calc0('2^4'), calc('(2×2)×(2×2)'), calc('(2^2)^2')] : [calc0('2^6'), calc('(2×2)×(2×2)×(2×2)'), calc('(2^2)^3')] },
  ], k === 2 ? '数そのものを $2$ でわるのではないよ。$2^4=16$ は、$8$ の2乗ではなく $4$ の2乗。' : '数そのものを $3$ でわるのではないよ。$2^6=64$ は、$4$ の3乗。');
}

/* ---- 1 から n までの積 ---- */

export const whyStack = (p: number, k: number): Why => {
  const q = p ** k,
    pen = pensFor([p])(p);
  const N = Math.min(100, p <= 3 ? 20 : p * p + p);
  return k === 2
    ? why(`${q} の倍数を、もう1回数えるのは？`, `$${q}=${p}×${p}$ には、$${p}$ が**2枚**入っている。1枚めは、もう数えた。だから、もう1枚だけたす。`, [{ play: [stackFig(N, p, 1, pen), stackFig(N, p, 2, pen)], note: `$${q}$ の倍数の上に、2枚めが積まれる` }], `$${q}$ の倍数で $2$ 枚ずつたすと、数えすぎ。1枚めは、$${p}$ の倍数として数えてあるよ。`)
    : why(`${q} の倍数も、数えるの？`, `$${q}=${Array(Math.min(k, 5)).fill(p).join('×')}${k > 5 ? '×…' : ''}$ には、$${p}$ が $${k}$ 枚。下の $${k - 1}$ 枚はもう数えたから、**いちばん上の1枚**をたす。`, [{ lines: Array.from({ length: Math.min(k, 4) }, (_, i) => calc0(`${p ** (i + 1)}"："${p}" が "${i + 1}"枚"`)) }]);
};
export const whySum = (n: number, p: number): Why =>
  why('ぜんぶたすと、なぜ指数になるの？', '段ごとに数えた枚数をたすと、**カードの総数**になる。同じ素数をかけた個数が、指数。', [
    { lines: calc0(`${p}×${p}×${p}×…=${p}^□`), note: `□ が、$${p}$ のカードの総数` },
    { text: `図の点を、たてに数えても、よこに数えても、ぜんぶの数は同じ。よこ（段ごと）に数えると、$${n}$ を何回かわるだけですむ。` },
  ]);

/* ---- 文章題 ---- */

export const whyTimes = (a: number, unit: string): Why =>
  why('なぜ、倍数になるの？', `$${a}$ ${unit}たつごとに、1回ずつ。だから、時間は $${a}×$（回数）になる。`, [{ lines: [1, 2, 3].map((k) => calc0(`${k}"回め："${a}×${k}=${a * k}`)) }], `$${a}$ の約数ではないよ。時間は、どんどんふえていく。`);
export const whyAgain = (a: number, b: number, unit: string): Why => {
  const L = lcmAll([a, b]);
  return why('そのあとは、いつ同時になる？', `$${L}$ ${unit}ごとに、くりかえす。公倍数は、**最小公倍数の倍数**だから。`, [
    { fig: timeFig(a, b, L, { upA: L, upB: L, meet: true, names: [`${a}${unit}ごと`, `${b}${unit}ごと`], unit }), note: `$${L}$ ${unit}後は、「はじめ」とまったく同じ。ここから、また同じことが始まる` },
    { lines: ctr(`${L}"、"${L * 2}"、"${L * 3}"、"…`) },
  ]);
};
export const whyRows = (NY: number, NX: number, ny: number = Math.min(NY, 9), nx: number = Math.min(NX, 9)): Why =>
  why('なぜ、枚数はかけ算なの？', 'たてとよこに、きちんとならんでいるから。**1列の枚数×列の数**で、ぜんぶの枚数になる。', [
    { play: [tilesFig(nx, ny, nx * ny, 1, 1, { label: false }), tilesFig(nx, ny, nx * ny, 1, nx * ny / nx, { label: false }), tilesFig(nx, ny, nx * ny, (nx * ny) / ny, (nx * ny) / nx, { label: false, done: true })], note: '1列できたら、同じ列を、よこへくりかえす' },
    { lines: ctr(`${NY}×${NX}=${NY * NX}`) },
  ], 'たての枚数とよこの枚数を、たさないように。');
/** 倍数の判定の、しめくくり */
export const whyRest = (a: number, d: number, fa: Fac, fd: Fac): Why => {
  if (a % d === 0)
    return why('のこりの素数は、何を表すの？', '倍数だと分かれば、**のこりの素数の積**が、わり算の答えになる。', [
      { lines: [calc0(`${a}=${facMx(fa)}`), calc0(`${a}=(${facMx(fd)})×${a / d}`), calc0(`${a}÷${d}=#c{${a / d}}`)], note: a === d ? 'ちょうど同じカードだから、のこりは $1$' : `$${facMx(fd)}$ をのぞいた、のこりのカードをかける` },
    ]);
  const [p, e] = fd.find(([q, k]) => (fa.find((x) => x[0] === q)?.[1] ?? 0) < k)!,
    has = fa.find((x) => x[0] === p)?.[1] ?? 0;
  return why('1枚たりないだけで、だめなの？', `$${d}×□$ には、$${p}$ が**かならず $${e}$ 枚**入る。1枚でもたりなければ、$${d}×□$ の形にはならない。`.replace(/\*\*/g, ''), [
    { lines: [calc0(`${d}×□=${facMx(fd)}×□`), calc0(`${a}=${facMx(fa)}`)], note: `$${a}$ には、$${p}$ のカードが ${has ? `$${has}$ 枚しかない` : '1枚もない'}` },
  ]);
};
export const whyBigger = (M: number, r: number, d: number): Why =>
  why('なぜ、あまりより大きい数だけ？', 'あまりは、**わる数より小さい**。あまりが、わる数と同じか大きければ、まだわれる。', [
    { lines: calc0(`${M}÷${d}=${Math.floor(M / d)}${M % d ? `" あまり "${M % d}` : ''}`), note: `たとえば $${d}$ でわると、あまりは $${r}$ にならない。だから、$${d}$ は答えではない` },
  ], '公約数をぜんぶ書いて、そのまま答えにしないこと。');
export const whyShareOut = (g: number, a: number, c: number): Why =>
  why('なぜ、人数でわるの？', '同じ数ずつ配るから。**ぜんぶの数÷人数＝1人分**。', [
    { lines: [calc0(`${a}=${g}×${a / g}`), calc0(`${c}=${g}×${c / g}`)], note: `はしご算の**いちばん下の数** $${a / g}$ と $${c / g}$ が、そのまま1人分になっている` },
  ]);
