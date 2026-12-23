/* 「なぜ？」のうち、いくつもの型で使うもの。どれも、その問題の比で図をかく（こまかく分けられない比のときだけ、小さい数の例にする）。 */
import type { Rat } from '../../core/rational.ts';
import { why } from '../../kit/build.ts';
import { ctr } from '../../kit/line.ts';
import type { Why } from '../../kit/theme.ts';
import { nMx } from '../../math/num.ts';
import { canTile, fanPts, mesh, nestFig, pairFig, type Flat, type Scene } from './figs.ts';
import { canTile3, cutFig, pair3, type Tip } from './figs3.ts';

const n2 = (r: Rat): string => nMx(r, 10000 % r.d === 0);

export function whyLow(raw: readonly Rat[], n: readonly number[]): Why {
  const int = raw.every((r) => r.d === 1),
    g = int ? raw[0].n / n[0] : 0,
    many = raw.length > 2;
  return why('なぜ、比を簡単にしていいの？', `比は、${many ? 'どの数にも' : '両方に'}**同じ数をかけても、同じ数でわっても**等しい。小さい数にしておくと、あとの計算がらくになる。`, [
    { lines: int ? [ctr(`${raw.map((r) => r.n).join(':')}`), ctr(`${raw.map((r) => `(${r.n}÷${g})`).join(':')}`), ctr(n.join(':'))] : [ctr(raw.map(n2).join(':')), ctr(n.join(':'))], ...(int ? { note: `${many ? 'どれも' : 'どちらも'} $${g}$ でわる` } : { note: '小数や分数は、同じ数をかけて整数にする' }) },
  ]);
}

export function whyUnit(n1: number, n: number, v: string, got: string, prod: string, what: string): Why {
  return why(`比例式で解いても、いいの？`, `いいよ。比の1つ分を求めるやり方も、比例式も、**同じ計算**をしている。求める${what}を $x$ とおくと、次のようになる。`, [
    { lines: [ctr(`${v}:x=${n1}:${n}`), ctr(n1 === 1 ? `x=${v}×${n}` : `${n1}x=${v}×${n}`), ...(n1 === 1 ? [] : [ctr(`${n1}x=${prod}`)]), ctr(`x=${got}`)], note: '（外側の積）＝（内側の積）を使う' },
  ]);
}

/** 面積の比は、なぜ2乗か */
export function whySq(a: number, b: number, shape: Flat = 'tri'): Why {
  const own = canTile(a, b) && a !== b,
    [x, y] = own ? [a, b] : [2, 3],
    s: Flat = shape === 'circ' || shape === 'pent' ? shape : shape;
  const side = [String(x), String(y)] as const;
  const round = s === 'circ' || s === 'pent';
  return why(
    'なぜ、面積の比は2乗になるの？',
    '大きさを変えると、**たて**も**よこ**も、同じ倍率でのびる。だから面積は、倍率を**2回**かけた大きさになる。',
    [
      {
        play: [pairFig({ a: x, b: y, shape: s, side }), pairFig({ a: x, b: y, shape: s, side, glow: 'both' }), pairFig({ a: x, b: y, shape: s, side, tile: true }), pairFig({ a: x, b: y, shape: s, side, tile: true, tags: [x * x, y * y] })],
        note: `${own ? '' : 'たとえば、相似比が $2:3$ のとき。'}${round ? `まわりの正方形のますは、$${x}×${x}=${x * x}$ と $${y}×${y}=${y * y}$。中の形の面積も、同じ割合で大きくなる` : `同じ大きさの小さい形に分けると、P は $${x}×${x}=${x * x}$（個）、Q は $${y}×${y}=${y * y}$（個）`}`,
      },
    ],
    'よくあるまちがいは、面積の比も相似比のまま $' + `${x}:${y}` + '$ にしてしまうこと。相似比のままなのは、**長さ**だけ（辺・高さ・周の長さ）。',
  );
}
/** 体積の比は、なぜ3乗か */
export function whyCu(a: number, b: number): Why {
  const own = canTile3(a, b) && a !== b,
    [x, y] = own ? [a, b] : [1, 3];
  const side = [String(x), String(y)] as const,
    f = (lit: 'one' | 'row' | 'layer' | undefined, top?: string, tags?: [number, number]): ReturnType<typeof pair3> => pair3({ a: x, b: y, shape: 'cube', tile: true, side, lit, top, tags });
  return why(
    'なぜ、体積の比は3乗になるの？',
    '立体は、**たて・よこ・高さ**の3つが、同じ倍率でのびる。だから体積は、倍率を**3回**かけた大きさになる。',
    [
      {
        play: [f(undefined), f('row', `よこの1列に ${x}こ と ${y}個`), f('layer', `1だんに ${x * x}こ と ${y * y}個`), f(undefined, `ぜんぶで ${x ** 3}こ と ${y ** 3}個`, [x ** 3, y ** 3])],
        note: `${own ? '' : `たとえば、相似比が $${x}:${y}$ のとき。`}小さい立方体の数は、P が $${x}×${x}×${x}=${x ** 3}$、Q が $${y}×${y}×${y}=${y ** 3}$。`,
      },
      { text: 'どんな立体も、とても小さい立方体の集まりと考えられる。だから、球でも円錐でも、同じきまりになる。' },
    ],
    '面積は2乗、体積は3乗。何の比を求めているのかを、はじめにたしかめよう。',
  );
}
/** 表面積は、立体でも2乗 */
export function whySkin(a: number, b: number): Why {
  const own = canTile3(a, b) && a !== b,
    [x, y] = own ? [a, b] : [1, 2];
  const side = [String(x), String(y)] as const;
  return why(
    '立体なのに、なぜ表面積は2乗なの？',
    '表面積は、立体の**まわりの面の「面積」**。1つ1つの面が、たてとよこの2つの方向にのびるので、2乗の比になる。',
    [
      { play: [pair3({ a: x, b: y, shape: 'cube', side }), pair3({ a: x, b: y, shape: 'cube', side, tile: true, skin: true })], note: `${own ? '' : `たとえば、相似比が $${x}:${y}$ の立方体。`}1つの面のますは $${x * x}$ と $${y * y}$。6つの面をぜんぶ合わせると $${6 * x * x}:${6 * y * y}=${x * x}:${y * y}$` },
    ],
    '立体だからといって、いつも3乗ではないよ。**表面積は2乗、体積は3乗**。',
  );
}
/** 切った下の部分は、全体からひく */
export function whyRest(a: number, n: number): Why {
  const own = canTile(a, n) && n <= 6,
    [x, m] = own ? [a, n] : [1, 2];
  return why(
    'なぜ、全体からひくの？',
    '台形の部分は、上の三角形と**相似ではない**。だから、2乗の比をそのまま使えない。**全体の三角形から、上の三角形をひく**。',
    [
      {
        play: [nestFig({ cuts: [x, m - x], tile: true, hot: 'all' }), nestFig({ cuts: [x, m - x], tile: true, hot: 0, tags: [x * x, undefined] }), nestFig({ cuts: [x, m - x], tile: true, hot: 1, tags: [x * x, m * m - x * x] })],
        note: `${own ? '' : 'たとえば $1:1$ に分けたとき。'}小さい三角形は、全体で $${m * m}$ 個。上の $${x * x}$ 個をのぞいた残りが、台形の部分`,
      },
    ],
    `ひくのをわすれて、台形の部分も $${m * m}$ と答えるまちがいが多い。$${m * m}$ は、**全体**の数だよ。`,
  );
}
/** 側面積も「面積」だから、2乗 */
export function whySide(kind: Tip, a: number, n: number): Why {
  const own = canTile(a, n) && n <= 6,
    [x, y] = own ? [a, n] : [1, 2];
  return why(
    'なぜ、側面積の比は2乗になるの？',
    '側面も「面積」。相似な立体では、側面が**たてとよこ**の2つの方向に、同じ倍率でのびる。だから、倍率を**2回**かける。',
    [
      { play: [cutFig({ kind, cuts: [a, n - a], hot: 'all' }), cutFig({ kind, cuts: [a, n - a], gap: 1, hot: 0 })], note: '大きい側面と、それをそのまま縮めた小さい側面' },
      { fig: pairFig({ a: x, b: y, shape: 'tri', tile: true, side: [String(x), String(y)], tags: [x * x, y * y], alt: '側面の三角形を、小さい同じ三角形に分けた図' }), note: `${own ? '' : 'たとえば、相似比が $1:2$ のとき。'}角錐の側面の三角形でくらべると、$${x * x}$個 と $${y * y}$個` },
    ],
    '立体でも、3乗になるのは**体積**だけ。側面積・底面積・表面積は、どれも2乗。',
  );
}
/** 切った下の側面も、全体からひく */
export function whyRestSide(kind: Tip, a: number, n: number, name: string): Why {
  return why(
    'なぜ、全体からひくの？',
    `下の部分は、上の${name}と**相似ではない**。だから2乗の比は使えない。もとの${name}の側面から、**上の側面をひく**。`,
    [{ play: [cutFig({ kind, cuts: [a, n - a], hot: 'all' }), cutFig({ kind, cuts: [a, n - a], gap: 1 }), cutFig({ kind, cuts: [a, n - a], gap: 1, hot: 1, tags: [a * a, n * n - a * a] })], note: `全体の側面を $${n * n}$ とすると、上は $${a * a}$。残りは $${n * n}-${a * a}=${n * n - a * a}$` }],
    `$${a * a}:${n * n}$ は、「上」と「もとの${name}**全体**」の比。下の部分との比ではないよ。`,
  );
}
export function whyRest3(kind: Tip, a: number, n: number, name: string): Why {
  return why(
    'なぜ、全体からひくの？',
    '下の立体は、上の立体と**相似ではない**（上に平らな面がある）。だから3乗の比は使えない。**全体から、上の部分をひく**。',
    [
      { play: [cutFig({ kind, cuts: [a, n - a], hot: 'all' }), cutFig({ kind, cuts: [a, n - a], gap: 1 }), cutFig({ kind, cuts: [a, n - a], gap: 1, hot: 1, tags: [a ** 3, n ** 3 - a ** 3] })], note: `全体を $${n ** 3}$ とすると、上は $${a ** 3}$。残りは $${n ** 3}-${a ** 3}=${n ** 3 - a ** 3}$` },
    ],
    `$${a ** 3}:${n ** 3}$ は、「上の立体」と「もとの${name}**全体**」の比。下の立体との比ではないよ。`,
  );
}

/** 高さが等しい三角形 */
export function whyHeight(p: number, q: number, play?: Scene[], note: string = '赤い点線が、2つの三角形に共通の高さ'): Why {
  const pts = fanPts(p, q);
  const base = (hot: number): ReturnType<typeof mesh> =>
    mesh({
      pts,
      segs: ['AB', 'BC', 'AC', 'AD'],
      fills: [
        { p: 'ABD', pen: 'a', fill: hot === 1 ? 0.3 : 0.12 },
        { p: 'ADC', pen: 'b', fill: hot === 2 ? 0.3 : 0.12 },
      ],
      glow: [hot === 1 && { s: 'BD', pen: 'a' }, hot === 2 && { s: 'DC', pen: 'b' }],
      high: [{ from: 'A', to: 'BC' }],
      marks: [
        { s: 'BD', v: String(p), from: 'A', pen: 'c' },
        { s: 'DC', v: String(q), from: 'A', pen: 'c' },
      ],
      h: 190,
      alt: '2つの三角形 ABD と ADC は、頂点 A からの高さが同じ',
    });
  return why(
    'なぜ、底辺の比が、面積の比になるの？',
    '三角形の面積は「底辺 × 高さ ÷ 2」。**高さが同じ**なら、ちがうのは底辺だけ。だから、面積の比は**底辺の比と同じ**になる。',
    [
      { play: play ?? [base(0), base(1), base(2)], note },
      { lines: [ctr(`[1/2]×#c{${p}}×#e{h}:[1/2]×#c{${q}}×#e{h}`), ctr(`#c{${p}}:#c{${q}}`)], note: `高さ $h$ と $[1/2]$ は、両方に同じようにかかっているので、消える` },
    ],
    '2乗するのは、**相似な図形**のとき。高さが等しいだけの三角形では、2乗しない。',
  );
}
