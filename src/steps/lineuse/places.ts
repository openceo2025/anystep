/* 「一次関数とみなす」場面（水温・ばね・ろうそく・ダムの水位・標高と気温）と、その絵。 */
import { at, boxAt } from '../../figure/chart.ts';
import { circ, curve, poly, seg, txt, type El } from '../../figure/scene.ts';
import { beaker } from '../../figure/story.ts';
import { qnum } from '../../math/num.ts';
import { N, type Rat } from './core.ts';

export interface Place {
  v: string;
  t: string;
  /** ふえる場面か（1）、へる場面か（−1） */
  dir: 1 | -1;
  xn: string;
  ux: string;
  yn: string;
  uy: string;
  /** はじめの値の名前 */
  b0: string;
  /** 1あたりの変わる量の言い方。r は、大きさ（正） */
  rate(r: string): string;
  grow(b: string, r: string): string;
  /** 2組の値の文 */
  pair(x0: string, y0: string, x1: string, y1: string): string;
  /** 表の文 */
  tab: string;
  when(n: string): string;
  askY(n: string): string;
  askX(n: string): string;
  /** 式の値が、現実には合わないわけ（合うなら null） */
  bad(x: Rat, y: Rat): string | null;
  /** y のとる範囲（出題と入力） */
  max: [x: number, y: number];
  neg?: boolean;
}
const cm = 'cm';
export const PLACES: Place[] = [
  {
    v: 'heat',
    t: '水を熱する',
    dir: 1,
    xn: '時間',
    ux: '分',
    yn: '水温',
    uy: '℃',
    b0: 'はじめの水温',
    rate: (r) => `1分に ${r} ℃ ずつ上がる`,
    grow: (b, r) => `${b} ℃ の水を熱すると、水温は 1分に ${r} ℃ ずつ上がる。`,
    pair: (x0, y0, x1, y1) => (x0 === '$0$' ? `${y0} ℃ の水を熱すると、${x1} 分後に ${y1} ℃ になった。` : `水を熱すると、${x0} 分後に ${y0} ℃、${x1} 分後に ${y1} ℃ になった。`),
    tab: '水を熱して、時間と水温を調べた。',
    when: (n) => `${n} 分後`,
    askY: (n) => `${n} 分後の水温は何 ℃？`,
    askX: (n) => `水温が ${n} ℃ になるのは、何分後？`,
    bad: (_, y) => (qnum(y) > 100 ? '水は $100$ ℃ でふっとうして、それより熱くならない' : null),
    max: [120, 200],
  },
  {
    v: 'spring',
    t: 'ばねをのばす',
    dir: 1,
    xn: '重さ',
    ux: 'g',
    yn: '長さ',
    uy: cm,
    b0: 'もとの長さ',
    rate: (r) => `1 g につき ${r} cm ずつのびる`,
    grow: (b, r) => `長さ ${b} cm のばねは、おもりを 1 g つるすごとに ${r} cm ずつのびる。`,
    pair: (x0, y0, x1, y1) => (x0 === '$0$' ? `長さ ${y0} cm のばねに ${x1} g のおもりをつるすと、${y1} cm になった。` : `ばねに、${x0} g のおもりをつるすと ${y0} cm、${x1} g のおもりをつるすと ${y1} cm になった。`),
    tab: 'ばねにおもりをつるして、重さと長さを調べた。',
    when: (n) => `${n} g のとき`,
    askY: (n) => `${n} g のおもりをつるすと、ばねは何 cm になる？`,
    askX: (n) => `ばねが ${n} cm になるのは、何 g のおもりをつるしたとき？`,
    bad: () => null,
    max: [1000, 500],
  },
  {
    v: 'candle',
    t: 'ろうそくが燃える',
    dir: -1,
    xn: '時間',
    ux: '分',
    yn: '長さ',
    uy: cm,
    b0: 'はじめの長さ',
    rate: (r) => `1分に ${r} cm ずつ短くなる`,
    grow: (b, r) => `長さ ${b} cm のろうそくに火をつけると、1分に ${r} cm ずつ短くなる。`,
    pair: (x0, y0, x1, y1) => (x0 === '$0$' ? `長さ ${y0} cm のろうそくに火をつけると、${x1} 分後に ${y1} cm になった。` : `ろうそくに火をつけると、${x0} 分後に ${y0} cm、${x1} 分後に ${y1} cm になった。`),
    tab: 'ろうそくに火をつけて、時間と長さを調べた。',
    when: (n) => `${n} 分後`,
    askY: (n) => `${n} 分後のろうそくの長さは何 cm？`,
    askX: (n) => (n === '$0$' ? 'ろうそくが燃えつきるのは、何分後？' : `ろうそくの長さが ${n} cm になるのは、何分後？`),
    bad: (_, y) => (qnum(y) < 0 ? 'ろうそくは、その前に燃えつきてしまう' : null),
    max: [600, 200],
  },
  {
    v: 'dam',
    t: 'ダムの水がへる',
    dir: -1,
    xn: '日数',
    ux: '日',
    yn: '水位',
    uy: 'm',
    b0: 'はじめの水位',
    rate: (r) => `1日に ${r} m ずつ下がる`,
    grow: (b, r) => `雨がふらず、水位 ${b} m のダムの水が、1日に ${r} m ずつ下がっている。`,
    pair: (x0, y0, x1, y1) => (x0 === '$0$' ? `雨がふらず、水位 ${y0} m のダムが、${x1} 日後に ${y1} m になった。` : `雨がふらず、ダムの水位が、${x0} 日後に ${y0} m、${x1} 日後に ${y1} m になった。`),
    tab: '雨がふらない間の、日数とダムの水位を調べた。',
    when: (n) => `${n} 日後`,
    askY: (n) => `このまま雨がふらないと、${n} 日後の水位は何 m？`,
    askX: (n) => `このまま雨がふらないと、水位が ${n} m になるのは何日後？`,
    bad: (_, y) => (qnum(y) < 0 ? 'ダムの水は、その前になくなってしまう' : null),
    max: [365, 300],
  },
  {
    v: 'alt',
    t: '標高と気温',
    dir: -1,
    xn: '標高',
    ux: 'km',
    yn: '気温',
    uy: '℃',
    b0: '標高 0 km の気温',
    rate: (r) => `1 km 高くなるごとに ${r} ℃ ずつ下がる`,
    grow: (b, r) => `標高 0 km の気温が ${b} ℃ のとき、1 km 高くなるごとに、気温は ${r} ℃ ずつ下がる。`,
    pair: (x0, y0, x1, y1) => `ある日の気温は、標高 ${x0} km の所で ${y0} ℃、標高 ${x1} km の所で ${y1} ℃ だった。`,
    tab: 'ある日の、標高と気温を調べた。',
    when: (n) => `標高 ${n} km の所`,
    askY: (n) => `標高 ${n} km の所の気温は何 ℃？`,
    askX: (n) => `気温が ${n} ℃ になるのは、標高何 km の所？`,
    bad: () => null,
    max: [10, 45],
    neg: true,
  },
  {
    v: 'pool',
    t: '水そうに水を入れる',
    dir: 1,
    xn: '時間',
    ux: '分',
    yn: '水の量',
    uy: 'L',
    b0: 'はじめの水の量',
    rate: (r) => `1分に ${r} L ずつふえる`,
    grow: (b, r) => (b === '$0$' ? `空の水そうに、毎分 ${r} L ずつ水を入れる。` : `${b} L の水が入っている水そうに、毎分 ${r} L ずつ水を入れる。`),
    pair: (x0, y0, x1, y1) => (x0 === '$0$' ? `${y0} L の水が入った水そうに、一定の割合で水を入れると、${x1} 分後に ${y1} L になった。` : `水そうに一定の割合で水を入れると、${x0} 分後に ${y0} L、${x1} 分後に ${y1} L になった。`),
    tab: '水そうに水を入れて、時間と水の量を調べた。',
    when: (n) => `${n} 分後`,
    askY: (n) => `${n} 分後の水の量は何 L？`,
    askX: (n) => `水の量が ${n} L になるのは、何分後？`,
    bad: () => null,
    max: [600, 1000],
  },
  {
    v: 'fuel',
    t: '車のガソリンがへる',
    dir: -1,
    xn: '道のり',
    ux: 'km',
    yn: '残り',
    uy: 'L',
    b0: 'はじめのガソリンの量',
    rate: (r) => `1 km 走るごとに ${r} L ずつへる`,
    grow: (b, r) => `ガソリンが ${b} L 入った車が、1 km 走るごとに ${r} L ずつ使う。`,
    pair: (x0, y0, x1, y1) => (x0 === '$0$' ? `ガソリンが ${y0} L 入った車で ${x1} km 走ると、残りは ${y1} L になった。` : `車のガソリンの残りは、${x0} km 走ったときに ${y0} L、${x1} km 走ったときに ${y1} L だった。`),
    tab: '車で走った道のりと、ガソリンの残りを調べた。',
    when: (n) => `${n} km 走ったとき`,
    askY: (n) => `${n} km 走ったとき、ガソリンの残りは何 L？`,
    askX: (n) => (n === '$0$' ? 'ガソリンがなくなるのは、何 km 走ったとき？' : `ガソリンの残りが ${n} L になるのは、何 km 走ったとき？`),
    bad: (_, y) => (qnum(y) < 0 ? 'ガソリンは、その前になくなってしまう' : null),
    max: [2000, 200],
  },
];
export const placeOf = (v: string): Place => PLACES.find((p) => p.v === v)!;
/** 温度計。k は、赤い液の高さ（0〜1） */
function thermo(x: number, y: number, h: number, k: number): El[] {
  const top = y + h - Math.max(0, Math.min(1, k)) * (h - 4);
  return [
    boxAt('th', x - 4, y - 3, 8, h + 6, { pen: 'g', w: 1.6, enter: 'none' }),
    boxAt('thm', x - 2, top, 4, y + h - top + 3, { pen: 'e', fill: 0.85, line: false, enter: 'none' }),
    circ('thb', at(x, y + h + 7), 6.5, { pen: 'e', fill: 0.85, w: 1.4, enter: 'none' }),
  ];
}
export const PIC_H = 86;
/** 場面の絵。x・y は、いまの値。X・Y0・Y1 は、グラフの範囲（大きさの見当） */
export function picOf(p: Place, x: number, y: number, r: { X: number; lo: number; hi: number }): El[] {
  const k = Math.max(0, Math.min(1, (y - r.lo) / (r.hi - r.lo || 1)));
  const kx = Math.max(0, Math.min(1, x / (r.X || 1)));
  switch (p.v) {
    case 'heat': {
      const f = (i: number, dx: number, hh: number): El => poly(`fl${i}`, [at(66 + dx - 5, 82), at(66 + dx - 3, 82 - hh * 0.55), at(66 + dx, 82 - hh), at(66 + dx + 3, 82 - hh * 0.55), at(66 + dx + 5, 82)], { pen: 'b', fill: 0.55, w: 1, enter: 'none' });
      return [...beaker('bk', { x: 32, y: 14, w: 68, h: 52, level: 0.72, dark: 0.2, pen: 'a' }), ...thermo(66, 8, 42, 0.12 + 0.88 * k), ...[-16, 0, 16].map((d, i) => f(i, d, 11 + 3 * Math.abs(Math.sin(x * 1.7 + i))))];
    }
    case 'spring': {
      const L = 14 + 42 * k,
        n = 9;
      const zig = Array.from({ length: 2 * n + 1 }, (_, i) => at(66 + (i === 0 || i === 2 * n ? 0 : i % 2 ? 9 : -9), 8 + (L * i) / (2 * n)));
      const s = 7 + 9 * kx;
      return [
        seg('cl', at(30, 6), at(102, 6), { pen: 'g', w: 4, enter: 'none' }),
        curve('sp', zig, { pen: 'a', w: 2, enter: 'none' }),
        seg('hk', at(66, 8 + L), at(66, 13 + L), { pen: 'g', w: 1.6, enter: 'none' }),
        boxAt('wt', 66 - s, 13 + L, 2 * s, 5 + s * 0.9, { pen: 'b', fill: 0.5, w: 1.6, enter: 'none' }),
        seg('rl', at(112, 8), at(112, 8 + L), { pen: 'c', w: 2, ends: '<>', enter: 'none' }),
      ];
    }
    case 'candle': {
      const L = 54 * k;
      const top = 80 - L;
      return [
        boxAt('ds', 40, 80, 52, 4, { pen: 'g', fill: 0.35, w: 1.4, enter: 'none' }),
        boxAt('cd', 56, top, 20, L, { pen: 'd', fill: 0.22, w: 1.8, enter: 'none' }),
        ...(k > 0.001 ? [seg('wk', at(66, top), at(66, top - 5), { pen: 'k', w: 1.6, enter: 'none' }), poly('fm', [at(66 - 4, top - 8), at(66, top - 18), at(66 + 4, top - 8), at(66, top - 4)], { pen: 'b', fill: 0.7, w: 1, enter: 'none' })] : []),
        seg('rl', at(104, top), at(104, 80), { pen: 'c', w: 2, ...(L > 12 ? { ends: '<>' as const } : {}), enter: 'none' }),
      ];
    }
    case 'dam': {
      const top = 80 - 62 * k;
      return [
        poly('dw', [at(14, 80), at(14, top), at(98, top), at(98, 80)], { pen: 'a', fill: 0.3, line: false, enter: 'none' }),
        seg('ds', at(14, top), at(98, top), { pen: 'a', w: 2.4, enter: 'none' }),
        poly('dd', [at(98, 82), at(98, 10), at(108, 10), at(130, 82)], { pen: 'g', fill: 0.3, w: 1.8, enter: 'none' }),
        seg('dg', at(8, 82), at(136, 82), { pen: 'g', w: 2, enter: 'none' }),
        seg('rl', at(86, top), at(86, 80), { pen: 'c', w: 2, ...(80 - top > 12 ? { ends: '<>' as const } : {}), enter: 'none' }),
      ];
    }
    case 'pool':
      return [
        curve('tp', [at(20, 6), at(48, 6), at(48, 14)], { pen: 'g', w: 5, enter: 'none' }),
        seg('wf', at(48, 16), at(48, 78), { pen: 'a', w: 2.4, enter: 'none' }),
        ...beaker('bk', { x: 28, y: 22, w: 84, h: 60, level: 0.04 + 0.9 * k, dark: 0.3, pen: 'a' }),
      ];
    case 'fuel': {
      /* 車は右へ進み、上の帯（ガソリンの残り）が短くなる */
      const cx = 30 + 80 * kx;
      return [
        boxAt('gt', 20, 12, 112, 16, { pen: 'g', w: 1.8, enter: 'none' }),
        boxAt('gl', 21, 13, 110 * k, 14, { pen: 'b', fill: 0.55, line: false, enter: 'none' }),
        seg('rd', at(8, 80), at(148, 80), { pen: 'g', w: 2, enter: 'none' }),
        poly('cr', [at(cx - 20, 73), at(cx - 20, 62), at(cx - 12, 60), at(cx - 7, 50), at(cx + 8, 50), at(cx + 14, 60), at(cx + 20, 63), at(cx + 20, 73)], { pen: 'd', fill: 0.35, w: 1.8, enter: 'none' }),
        circ('w1', at(cx - 11, 74), 5, { pen: 'k', fill: 0.8, w: 1.4, enter: 'none' }),
        circ('w2', at(cx + 11, 74), 5, { pen: 'k', fill: 0.8, w: 1.4, enter: 'none' }),
      ];
    }
    default: {
      const px = 14 + 78 * kx,
        py = 80 - 66 * kx;
      return [
        poly('mt', [at(8, 82), at(92, 12), at(140, 82)], { pen: 'c', fill: 0.16, w: 1.8, enter: 'none' }),
        circ('hd', at(px, py - 12), 3.4, { pen: 'd', fill: 1, w: 1, enter: 'none' }),
        seg('bd', at(px, py - 9), at(px, py + 1), { pen: 'd', w: 3, enter: 'none' }),
        ...thermo(156, 14, 44, 0.08 + 0.9 * k),
      ];
    }
  }
}
export const unitTxt = (u: string): string => (/^[a-z]/.test(u) ? `'${u}'` : u === '℃' ? "'℃'" : `"${u}"`);
/** 記法の中の、数と単位 */
export const nu = (q: Rat, u: string): string => `${N(q)}${unitTxt(u)}`;
void txt;
