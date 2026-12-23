/* 「この式は、図をどう数えたもの？」 式の1つ1つの部分と、図の部分を、色で結びつける。
 * さいごに計算すると、どの数え方も同じ式になる。 */
import { choose, why, type Ng } from '../../kit/build.ts';
import { ctr, eq } from '../../kit/line.ts';
import type { KitSolution } from '../../kit/theme.ts';
import { chooseVal, steps } from './base.ts';
import { paper, PW } from '../../figure/chart.ts';
import type { El, Scene } from '../../figure/scene.ts';
import type { Pen } from '../../math/m.ts';
import { drawItem, itemsOf, type Item, type Look } from './figs.ts';
import { ringFig, type RingMode } from './ringfig.ts';

interface Part {
  /** 式のその部分（色なし） */
  mx: string;
  pen: Pen;
  /** 図のどこか（選択肢にもなる） */
  t: string;
  desc: string;
  fig: (n: number) => Scene;
  /** 2つの部分を、いっしょに見せるための情報（棒のえらび方、または碁石のわくの種類） */
  pick?: (it: Item, n: number) => boolean;
  mode?: RingMode;
  /** n に数を入れた形と、値 */
  at: (n: number) => string;
  val: (n: number) => number;
}
export interface How {
  f: string;
  /** 「マッチ棒の正方形」か「碁石の正方形」か */
  fam: 'm' | 'q' | 't';
  parts: [Part, Part];
  /** 計算していく行と説明 */
  calc: [string, string][];
  /** 「計算すると？」の、まちがい */
  calcNg?: Ng[];
  /** まちがいの説明（どちらの部分にも使う） */
  ng: Ng[];
}

/* ---- マッチ棒の正方形（n 個） ---- */
const sticks = (n: number, look: (it: Item) => Look, alt: string): Scene => {
  const f = itemsOf('sq', n);
  const U = Math.min(54, 290 / n),
    x0 = (PW - n * U) / 2;
  const els: El[] = f.it.map((it) => drawItem(`m-${it.id}`, it, (p) => [x0 + p[0] * U, 16 + p[1] * U], U, look(it)));
  return paper(els, 32 + U, `マッチ棒で正方形を${n}個、横にならべた図。${alt}`);
};
const dimmed: Look = { o: 0.22 };
const isR = (it: Item): boolean => it.id.endsWith('r');
const M = (mx: string, pen: Pen, t: string, desc: string, pick: (it: Item, n: number) => boolean, at: (n: number) => string, val: (n: number) => number, other?: Look): Part => ({
  mx, pen, t, desc, at, val, pick,
  fig: (n) => sticks(n, (it) => (pick(it, n) ? { pen, hot: true } : (other ?? dimmed)), `${t}に色がついている`.replace(/\$/g, '')),
});
/* ---- 碁石（1辺 n 個） ---- */
const G = (k: number, mode: RingMode, mx: string, pen: Pen, t: string, desc: string, at: (n: number) => string, val: (n: number) => number, foc?: 0 | 1): Part => ({ mx, pen, t, desc, at, val, mode, fig: (n) => ringFig(k, n, mode, foc === undefined ? {} : { foc }) });

const M1 = M('1', 'a', '左はしの $1$ 本', '左はしの棒 $1$ 本', (it) => it.u === 0, () => '1', () => 1);
const M3n = M('3n', 'b', '「コ」の形の $3$ 本が、$n$ 回分', '「コ」の形の $3$ 本が、正方形の数と同じ $n$ 回分', (it) => it.u > 0, (n) => `3×${n}`, (n) => 3 * n);
const M4 = M('4', 'c', 'はじめの正方形の $4$ 本', 'はじめの正方形は、まるごと $4$ 本', (it) => it.u <= 1, () => '4', () => 4);
const M3n1 = M('3(n-1)', 'b', '「コ」の形の $3$ 本が、$(n-1)$ 回分', '2つめの正方形からは、$3$ 本ずつ。はじめの1つをのぞいた $(n-1)$ 回分', (it) => it.u > 1, (n) => `3×(${n}-1)`, (n) => 3 * (n - 1));
const M4n = M('4n', 'c', '正方形を1つずつ $4$ 本と数えた分', '$n$ 個の正方形を、どれも $4$ 本と数える。となりと重なる棒は、2回数えている', () => true, (n) => `4×${n}`, (n) => 4 * n);
const Mdup = M('(n-1)', 'e', '2回数えた、間のたての棒', '2回数えた棒は、正方形と正方形の間にある。間の数は $(n-1)$', (it, n) => isR(it) && it.u < n, (n) => `(${n}-1)`, (n) => n - 1, { pen: 'c' });
const M2n = M('2n', 'b', '上と下の、横向きの棒', '横向きの棒は、上に $n$ 本、下に $n$ 本', (it) => it.u > 0 && !isR(it), (n) => `2×${n}`, (n) => 2 * n);
const Mv = M('(n+1)', 'a', 'たて向きの棒', 'たて向きの棒は、正方形の数より $1$ 本多い $(n+1)$ 本', (it) => it.u === 0 || isR(it), (n) => `(${n}+1)`, (n) => n + 1);

const ngM: Ng[] = [
  ['上と下の、横向きの棒', '横向きの棒は、何本あるかな。式の数とくらべよう'],
  ['左はしの $1$ 本', 'その棒は、何本あるかな。式の数とくらべよう'],
  ['たて向きの棒ぜんぶ', 'たて向きの棒は、何本あるかな。式の数とくらべよう'],
];
const ngM4: Ng[] = [
  ['左はしの $1$ 本', 'その棒は、何本あるかな。式の数とくらべよう'],
  ['「コ」の形の $3$ 本が、$n$ 回分', 'それは $3n$ 本だね。式の数とくらべよう'],
];
const corner = (k: number, sign: '+' | '-'): Part =>
  sign === '-'
    ? G(k, 'corner', `${k}`, 'e', `かどの $${k}$ 個（2回数えた分）`, `かどの石は、2つの辺に入っている。2回数えた $${k}$ 個をひく`, () => `${k}`, () => k, 1)
    : { ...G(k, 'inner', `${k}`, 'a', `かどの $${k}$ 個`, `のこしておいた、かどの $${k}$ 個をたす`, () => `${k}`, () => k, 1) };
const full = (k: number): Part => G(k, 'both', `${k}n`, 'c', `1辺ぜんぶの $n$ 個が、$${k}$ 辺分`, `1辺ぜんぶの $n$ 個を、$${k}$ 辺分たす`, (n) => `${k}×${n}`, (n) => k * n, 0);
const inner = (k: number): Part => G(k, 'inner', `${k}(n-2)`, 'b', `両はしのかどをのぞいた $(n-2)$ 個が、$${k}$ 辺分`, `1辺から、両はしのかど $2$ 個をのぞくと $(n-2)$ 個。それが $${k}$ 辺分`, (n) => `${k}×(${n}-2)`, (n) => k * (n - 2), 0);
const ngG = (k: number): Ng[] => [
  [`1辺ぜんぶの $n$ 個が、$${k}$ 辺分`, 'かどの石は、いくつの辺に入るかな。式の数とくらべよう'],
  [`かどの $${k}$ 個`, 'かどの石の数と、式の数をくらべよう'],
  ['まん中のあいている所の石', '周りだけにならべているので、中には石が無いよ'],
];
const ngC = (k: number): Ng[] => [
  ['辺のまん中の石', 'その石は、いくつの辺に入っているかな'],
  [`かどをのぞいた石が、$${k}$ 辺分`, '1辺から、両はしのかどをのぞくと、何個かな。式の数とくらべよう'],
  ['まん中のあいている所の石', '周りだけにならべているので、中には石が無いよ'],
];
/** かどを1つだけ入れて分ける式は、「(n−1)」と「k つ分」に分けて見る */
const pin = (k: number): [Part, Part] => [
  { ...G(k, 'pin', '(n-1)', 'b', 'かどを1つだけ入れた、1つのまとまり', '1辺の $n$ 個から、かどを1つのぞくと $(n-1)$ 個', (n) => `(${n}-1)`, (n) => n - 1, 0) },
  { ...G(k, 'pin', `${k}`, 'b', `同じまとまりが、$${k}$ つあること`, `重ならないまとまりが、ちょうど $${k}$ つ`, () => `${k}`, () => k, 1) },
];

export const HOWS: Record<string, How> = {
  m1: { f: '1+3n', fam: 'm', parts: [M1, M3n], calc: [['3n+1', '文字の項を先に書く']], calcNg: [['$4n$', '$3n$ は $n$ が3つ。$1$ は、ただの数。1つにまとめられるかな'], ['$3n-1$', '$1$ は、たす数かな、ひく数かな'], ['$n+3$', '$3n$ は $3×n$。たし算ではないよ']], ng: ngM },
  m2: { f: '4+3(n-1)', fam: 'm', parts: [M4, M3n1], calcNg: [['$3n+3$', 'かっこの中の $-1$ にも、$3$ をかけよう'], ['$7n-7$', 'たし算より、かけ算が先だよ'], ['$3n+7$', '$3×(-1)$ の符号を見直そう']], calc: [['4+3n-3', 'かっこをはずす。$3×n$ と $3×(-1)$ になる'], ['3n+1', '数をまとめると、$4-3=1$']], ng: ngM },
  m3: { f: '4n-(n-1)', fam: 'm', parts: [M4n, Mdup], calcNg: [['$3n-1$', 'かっこの前が − のとき、中の符号はどうなるかな'], ['$5n-1$', 'ひくのは $n$ と $-1$。$4n$ から $n$ をひこう'], ['$4n+1$', '$n$ をひくのを、わすれていないかな']], calc: [['4n-n+1', 'かっこの前が − なので、中の符号が変わる'], ['3n+1', '$4n-n=3n$']], ng: ngM },
  m4: { f: '2n+(n+1)', fam: 'm', parts: [M2n, Mv], calcNg: [['$4n$', '$n$ のある項と、ただの数は、まとめられないよ'], ['$2n+1$', 'かっこの中の $n$ も、たそう'], ['$3n-1$', 'かっこの前が ＋ なら、中の符号はどうなるかな']], calc: [['2n+n+1', 'かっこの前が ＋ なので、そのままはずす'], ['3n+1', '$2n+n=3n$']], ng: ngM4 },
  q1: { f: '4(n-1)', fam: 'q', parts: pin(4), calc: [['4n-4', 'かっこをはずす。$4×n$ と $4×(-1)$ になる']], ng: ngG(4) },
  q2: { f: '4n-4', fam: 'q', parts: [full(4), corner(4, '-')], calc: [], ng: ngC(4) },
  q3: { f: '4(n-2)+4', fam: 'q', parts: [inner(4), corner(4, '+')], calcNg: [['$4n+2$', 'かっこの中の $-2$ にも、$4$ をかけよう'], ['$4n-12$', '$-8+4$ を、もう一度計算しよう'], ['$4n-8$', 'さいごの $4$ を、わすれていないかな']], calc: [['4n-8+4', 'かっこをはずす。$4×n$ と $4×(-2)$ になる'], ['4n-4', '数をまとめると、$-8+4=-4$']], ng: ngG(4) },
  q4: {
    f: '2n+2(n-2)',
    fam: 'q',
    parts: [
      G(4, 'pair', '2n', 'c', '上と下の辺の、$n$ 個ずつ', '上の辺と下の辺は、かども入れて $n$ 個ずつ', (n) => `2×${n}`, (n) => 2 * n, 0),
      G(4, 'pair', '2(n-2)', 'b', '左右の辺の、かどをのぞいた $(n-2)$ 個ずつ', '左右の辺は、かどをもう数えたので、のこりは $(n-2)$ 個ずつ', (n) => `2×(${n}-2)`, (n) => 2 * (n - 2), 1),
    ],
    calcNg: [['$4n-2$', 'かっこの中の $-2$ にも、$2$ をかけよう'], ['$2n-4$', '$n$ のある項は、2つあるよ'], ['$4n+4$', '$2×(-2)$ の符号を見直そう']], calc: [['2n+2n-4', 'かっこをはずす。$2×n$ と $2×(-2)$ になる'], ['4n-4', '$2n+2n=4n$']],
    ng: ngG(4),
  },
  t1: { f: '3(n-1)', fam: 't', parts: pin(3), calc: [['3n-3', 'かっこをはずす。$3×n$ と $3×(-1)$ になる']], ng: ngG(3) },
  t2: { f: '3n-3', fam: 't', parts: [full(3), corner(3, '-')], calc: [], ng: ngC(3) },
  t3: { f: '3(n-2)+3', fam: 't', parts: [inner(3), corner(3, '+')], calcNg: [['$3n+1$', 'かっこの中の $-2$ にも、$3$ をかけよう'], ['$3n-9$', '$-6+3$ を、もう一度計算しよう'], ['$3n-6$', 'さいごの $3$ を、わすれていないかな']], calc: [['3n-6+3', 'かっこをはずす。$3×n$ と $3×(-2)$ になる'], ['3n-3', '数をまとめると、$-6+3=-3$']], ng: ngG(3) },
};
export const FAM = {
  m: { ask: 'マッチ棒で、正方形を $n$ 個、横にならべた。', what: 'マッチ棒', unit: '本', simple: '3n+1', a: 3, b: 1, name: 'マッチ棒の正方形', nn: '正方形が $n$ 個' },
  q: { ask: '碁石を、1辺 $n$ 個の正方形の周りにならべた。', what: '碁石', unit: '個', simple: '4n-4', a: 4, b: -4, name: '碁石の正方形', nn: '1辺が $n$ 個' },
  t: { ask: '碁石を、1辺 $n$ 個の正三角形の周りにならべた。', what: '碁石', unit: '個', simple: '3n-3', a: 3, b: -3, name: '碁石の正三角形', nn: '1辺が $n$ 個' },
} as const;

/** 式の、いま見ている部分に色をつける */
function colored(h: How, on: number): string {
  const [p, q] = h.parts;
  const c = (x: Part, i: number): string => (i <= on ? `#${x.pen}{${x.mx}}` : x.mx);
  if (h.f === '4(n-1)' || h.f === '3(n-1)') return `${c(q, 1)}${c(p, 0)}`;
  const mid = h.f.slice(p.mx.length, h.f.length - q.mx.length);
  return `${c(p, 0)}${mid}${c(q, 1)}`;
}
export function howFig(id: string, n: number): Scene {
  const h = HOWS[id];
  return h.fam === 'm' ? sticks(n, () => ({}), '') : ringFig(h.fam === 'q' ? 4 : 3, n, 'plain');
}

/** 2つの部分を、色を分けて、いっしょに見せる図 */
function wholeFig(h: How, n: number): Scene {
  const [p, q] = h.parts;
  if (h.fam === 'm') return sticks(n, (it) => (q.pick!(it, n) ? { pen: q.pen, hot: true } : p.pick!(it, n) ? { pen: p.pen, hot: true } : dimmed), '式の部分ごとに、色が分けてある');
  return ringFig(h.fam === 'q' ? 4 : 3, n, q.mode!);
}

export function solveHow(id: string, n: number): KitSolution {
  const h = HOWS[id],
    F = FAM[h.fam];
  const isPin = id === 'q1' || id === 't1';
  const b = steps();
  b.start([ctr(h.f)], { label: '問題の式', desc: `式を2つの部分に分けて、図のどこを数えたのかを見つける（図は $n=${n}$）`, goal: `${h.f.replace(/-/g, '−')} が、図のどこを数えたものか説明する`, fig: howFig(id, n) });
  h.parts.forEach((p, i) => {
    const o = h.parts[1 - i];
    const sub = !isPin && i === 1 && /^-/.test(h.f.slice(h.parts[0].mx.length));
    b.add([ctr(colored(h, i))], {
      label: `${p.mx.replace(/-/g, '−')} の意味を考える`,
      goal: `式の ${p.mx.replace(/-/g, '−')} が、図のどこかを見つける`,
      desc: `$#${p.pen}{${p.mx}}$：${p.desc}`,
      fig: p.fig(n),
      quiz: choose(isPin && i === 1 ? `前にかけてある $${p.mx}$ は、何を表している？` : `式の $${sub ? '-' : ''}${p.mx}$ は、図のどこを数えたもの？`, p.t, [
        !(isPin && i === 0) && i === 0 && [o.t, `それは、$${o.mx}$ のほうだよ`],
        ...(isPin && i === 1
          ? ([
              [`かどの $${p.mx}$ 個`, 'かどの石は、もうどれかのまとまりに入っているよ'],
              [`1辺に $${p.mx}$ 個あること`, '1辺の個数は $n$ 個。かけ算は「いくつ分」だったね'],
            ] as Ng[])
          : h.ng),
      ].filter((x): x is Ng => !!x && !(i === 1 && x[0] === h.parts[0].t))),
      why:
        i === 0
          ? why('式から、数え方が分かるのは、なぜ？', '式は「数え方のメモ」。**たし算は、部分に分けて数えた**こと、**かけ算は、同じ数のまとまり**を表している。', [
              { lines: [ctr('3×5')], note: 'たとえば $3×5$ は「3 個のまとまりが 5 つ分」' },
              { lines: [ctr(colored(h, 0))], note: `だから、$${p.mx}$ が何個のまとまりなのかを、図の中でさがせばよい` },
              { fig: p.fig(n) },
            ])
          : whyPart(id, n),
    });
  });
  /* 数で確かめる */
  const [p, q] = h.parts;
  const total = F.a * n + F.b;
  const sum = isPin ? `#b{${q.at(n)}}×#b{${p.at(n)}}` : `#${p.pen}{${p.at(n)}}${h.f.slice(p.mx.length, h.f.length - q.mx.length)}#${q.pen}{${q.at(n)}}`;
  b.add([eq('"全部"', sum), eq('', `${total}`)], {
    label: '図と合うか確かめる',
    goal: `n に ${n} を入れた数と、図を数えた数をくらべる`,
    fig: wholeFig(h, n),
    desc: `式の答えは $${total}$ ${F.unit}。図の${F.what}を1${F.unit}ずつ数えても、$${total}$ ${F.unit}`,
    fresh: true,
    quiz: chooseVal(`$n=${n}$ のとき、${F.what}は何${F.unit}？`, `$${total}$ ${F.unit}`, [
      isPin ? [`$${q.val(n) * n}$ ${F.unit}`, 'かどの石を、2回数えていないかな'] : p.val(n) >= q.val(n) ? [`$${p.val(n)}$ ${F.unit}`, `$${q.mx}$ の分も、計算しよう`] : [`$${q.val(n)}$ ${F.unit}`, `$${p.mx}$ の分も、計算しよう`],
      [`$${total + 1}$ ${F.unit}`, 'もう一度、図を1つずつ数えてみよう'],
      [`$${total - 2}$ ${F.unit}`, 'もう一度、図を1つずつ数えてみよう'],
    ]),
  });
  /* 計算して、いちばん短い式に */
  const others = Object.values(HOWS).filter((x) => x.fam === h.fam && x !== h);
  const same = why('数え方がちがうのに、同じ式になるの？', '**数えているものは、同じ図**だから。どう分けて数えても、全部の個数は変わらない。', [
    { lines: others.map((x) => eq(x.f, F.simple)), note: `ほかの数え方の式。計算すると、ぜんぶ $${F.simple}$ になる` },
    { fig: wholeFig(others[0], 4), note: `たとえば $${others[0].f}$ は、図をこう分けて数えた式` },
  ]);
  if (h.calc.length) {
    b.group({
      label: '式を計算する',
      goal: 'かっこや項をまとめて、いちばん短い式にする',
      desc: `計算すると、$${F.simple}$ になる`,
      quiz: chooseVal(`$${h.f}$ を計算すると？`, `$${F.simple}$`, h.calcNg ?? [
        [`$${F.a}n${F.b > 0 ? `-${F.b}` : `+${-F.b}`}$`, 'かっこをはずすときの、符号を見直そう'],
        [`$${F.a}n$`, `$n=1$ や $n=2$ を入れて、もとの式とくらべてみよう`],
        [`$${F.a}n-1$`, 'かっこの中の数にも、かけるのをわすれていないかな'],
      ]),
    });
    b.step([ctr(h.f)], { label: 'もとの式', desc: 'この式を計算して、短くしてみよう', fresh: true });
    h.calc.forEach(([l, d], i) => b.step([ctr(h.f), ctr(`"= "${l}`)], { label: i === h.calc.length - 1 ? '1つの式にまとめる' : 'かっこをはずす', desc: d, ...(i === h.calc.length - 1 ? { why: same } : {}) }));
  } else {
    const alt = others[0];
    b.group({
      label: '別の数え方とくらべる',
      goal: 'ちがう数え方の式と、同じになるか確かめる',
      desc: `$${alt.f}$ を計算しても、$${F.simple}$ になる`,
      quiz: chooseVal(`別の数え方の $${alt.f}$ を計算すると？`, `$${F.simple}$`, [
        [`$${F.a}n-1$`, 'かっこの中の両方に、かけよう'],
        [`$${F.a}n+${-F.b}$`, 'かっこをはずすときの、符号を見直そう'],
        [`$${F.a - 1}n$`, '$n$ のある項と、数は、まとめられないよ'],
      ]),
    });
    b.step([ctr(alt.f)], { label: '別の数え方', desc: 'かどを1つずつ入れて、重ならないように分けた数え方', fig: alt.parts[1].fig(n), fresh: true });
    b.step([ctr(alt.f), ctr(`"= "${F.simple}`)], { label: '計算する', desc: 'かっこをはずすと、同じ式になる', why: same });
  }
  return b.done({
    answer: isPin
      ? `$${h.f}$ は、かどを1つだけ入れた $(n-1)$ 個のまとまりが、${q.mx} つ分`
      : `$${p.mx}$ は、${p.t}\n$${q.mx}$ は、${q.t}`,
    check: `$n=${n + 1}$ でも、$${atOf(h, n + 1)}=${F.a * (n + 1) + F.b}$。別の数え方の $${others[0].f}$ に入れても、$${atOf(others[0], n + 1)}=${F.a * (n + 1) + F.b}$ で同じ`,
    doneGoal: '式の意味を説明できた！',
  });
}
/** 式の n に数を入れた形 */
function atOf(h: How, n: number): string {
  const [p, q] = h.parts;
  return h.parts[0].mode === 'pin' ? `${q.at(n)}×${p.at(n)}` : `${p.at(n)}${h.f.slice(p.mx.length, h.f.length - q.mx.length)}${q.at(n)}`;
}
function whyPart(id: string, n: number) {
  const m = Math.min(n, 4);
  const sq = (pen: Pen, pick: (it: Item) => boolean): Scene => sticks(m, (it) => (pick(it) ? { pen, hot: true } : dimmed), '');
  switch (id) {
    case 'm1':
      return why('左はしの 1 本を、分けておくのは？', '1本よけておくと、**どの正方形も、同じ「コ」の形の 3 本**になるから。同じ形なら、かけ算で数えられる。', [{ play: [sq('a', (it) => it.u === 0), ...Array.from({ length: m }, (_, i) => sq('b', (it) => it.u > 0 && it.u <= i + 1))], note: '「コ」の形が、1つずつ増えていく', ms: 700 }]);
    case 'm2':
      return why('n 回ではなく (n−1) 回なのは、なぜ？', 'はじめの正方形は、もう $4$ 本と数えたから。3本ずつたすのは、**のこりの $(n-1)$ 個**の正方形だけ。', [{ play: [sq('c', (it) => it.u <= 1), ...Array.from({ length: m - 1 }, (_, i) => sq('b', (it) => it.u > 1 && it.u <= i + 2))], note: `正方形が ${m} 個なら、たすのは ${m - 1} 回`, ms: 700 }]);
    case 'm3':
      return why('重なる棒が (n−1) 本なのは、なぜ？', '重なるのは、正方形と正方形の**間**。間の数は、正方形の数より $1$ 少ない。', [{ fig: sq('e', (it) => isR(it) && it.u < m), note: `正方形が ${m} 個なら、間は ${m - 1} か所` }]);
    case 'm4':
      return why('たての棒が (n＋1) 本なのは、なぜ？', '正方形1つに、右のたて棒が1本ずつで $n$ 本。それに、**左はしの 1 本**が加わるから。', [{ fig: sq('a', (it) => it.u === 0 || isR(it)), note: `正方形が ${m} 個なら、たての棒は ${m + 1} 本` }]);
    case 'q1':
    case 't1': {
      const k = id === 'q1' ? 4 : 3;
      return why('重なりが出ないのは、なぜ？', 'どのまとまりにも、**かどが1つだけ**入っているから。かどを2回数えることも、数えわすれることもない。', [{ play: [ringFig(k, 4, 'both'), ringFig(k, 4, 'pin')], note: 'わくを1個分ずつちぢめると、重なりが消える', ms: 1200 }]);
    }
    case 'q2':
    case 't2': {
      const k = id === 'q2' ? 4 : 3;
      return why('かどを、ひくのは、なぜ？', 'かどの石は、となりあう**2つの辺の、どちらにも入っている**。1回分をひくと、ちょうどになる。', [{ play: [ringFig(k, 3, 'both'), ringFig(k, 3, 'corner')], note: `1辺 3 個なら、$${k}×3-${k}=${2 * k}$ 個`, ms: 1100 }]);
    }
    case 'q3':
    case 't3': {
      const k = id === 'q3' ? 4 : 3;
      return why('(n−2) の 2 は、どこから来たの？', '1辺には、**両はしにかどが2つ**ある。その2個をのぞいた、中の石の数が $(n-2)$ 個。', [{ fig: ringFig(k, 5, 'inner'), note: '1辺 5 個なら、中の石は $5-2=3$ 個' }]);
    }
    default:
      return why('左右の辺が (n−2) 個なのは、なぜ？', 'かどの石は、上と下の辺で**もう数えた**から。左右の辺は、両はしのかど $2$ 個をのぞいて数える。', [{ fig: ringFig(4, 5, 'pair'), note: '1辺 5 個なら、上下は 5 個ずつ、左右は 3 個ずつ' }]);
  }
}
