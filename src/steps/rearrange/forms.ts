/* 公式の一覧。式・文字の意味・単位・図を、1か所にまとめる。
 * 入力の型・出題・解き方・まとめは、ぜんぶここから作る（公式をふやすときは、ここに1つ足す）。 */
import { UserError } from '../../core/step.ts';
import type { Ng } from '../../kit/build.ts';
import { nodesOf } from '../../kit/vals.ts';
import { parseE, varsOf } from '../../math/ast.ts';
import { dispOf, sideOf, type Side } from './core.ts';
import { boxFig, circFig, coneFig, cylFig, meanFig, pctFig, periFig, rectFig, roadFig, speedFig, tapeFig, tempFig, trackFig, trapFig, triFig, type Draw } from './shapes.ts';

/** 公式に出てくる文字 */
export interface Sym {
  /** 打つ文字（選択の値） */
  k: string;
  /** 画面の文字 */
  v: string;
  name: string;
  /** 単位（式の中の書き方。無ければ ''） */
  u: string;
  /** 文の中の単位 */
  ut: string;
  /** π のついた値を打てる */
  pi?: boolean;
  /** 0 や負の数もよい */
  any?: boolean;
}
export interface Form {
  k: string;
  name: string;
  group: string;
  sub: string;
  /** もとの式（左辺・右辺）。文字は打つときの小文字 */
  L: string;
  R: (n: number) => string;
  ls: (n: number) => Sym[];
  /** 解ける文字 */
  to: string[];
  /** 公式の言葉（例：三角形の面積の公式） */
  title: string;
  /** はじめの説明 */
  told: string;
  draw?: Draw;
  moveFirst?: boolean;
  /** 「たとえば」の例に使う、ありそうな数（画面の文字 → 数）。左辺の文字は、書かなければ計算で出す */
  eg?: Record<string, number>;
  /** 枚数・個数の欄（あれば、はじめの欄） */
  count?: { name: string; min: number; max: number; def: number };
  /** 文章から式をつくる手（図から式をつくる型） */
  model?: (n: number, m: number) => { ask: string; q: string; ng: Ng[]; desc: string; rule: string; note: string };
}
const cm = (k: string, v: string, name: string, o: Partial<Sym> = {}): Sym => ({ k, v, name, u: "'cm'", ut: 'cm', ...o });
const cm2 = (k: string, v: string, name: string): Sym => ({ k, v, name, u: "'cm'^2", ut: 'cm²' });
const cm3 = (k: string, v: string, name: string, o: Partial<Sym> = {}): Sym => ({ k, v, name, u: "'cm'^3", ut: 'cm³', ...o });
const G1 = '図形の公式',
  G2 = '量の公式',
  G3 = '図や文から式をつくる';
const always =
  <T>(x: T) =>
  (): T =>
    x;

export const FORMS: Form[] = [
  {
    k: 'rect',
    name: '長方形の面積',
    group: G1,
    sub: 'S＝ab',
    L: 's',
    R: always('ab'),
    ls: always([cm2('s', '\\S', '面積'), cm('a', 'a', 'たての長さ'), cm('b', 'b', 'よこの長さ')]),
    to: ['a', 'b'],
    title: '長方形の面積',
    told: '長方形の面積は、たて × よこ',
    draw: rectFig,
  },
  {
    k: 'peri',
    name: '長方形の周',
    group: G1,
    sub: 'ℓ＝2(a＋b)',
    L: 'l',
    R: always('2(a+b)'),
    ls: always([cm('l', 'ℓ', 'まわりの長さ'), cm('a', 'a', 'たての長さ'), cm('b', 'b', 'よこの長さ')]),
    to: ['a', 'b'],
    title: '長方形のまわりの長さ',
    told: 'まわりの長さは、（たて ＋ よこ）の $2$ 倍',
    draw: periFig,
  },
  {
    k: 'tri',
    name: '三角形の面積',
    group: G1,
    sub: 'S＝(1/2)ah',
    L: 's',
    R: always('[1/2]ah'),
    ls: always([cm2('s', '\\S', '面積'), cm('a', 'a', '底辺'), cm('h', 'h', '高さ')]),
    to: ['h', 'a'],
    title: '三角形の面積',
    told: '三角形の面積は、底辺 × 高さ の半分',
    draw: triFig,
  },
  {
    k: 'trap',
    name: '台形の面積',
    group: G1,
    sub: 'S＝(1/2)(a＋b)h',
    L: 's',
    R: always('[1/2](a+b)h'),
    ls: always([cm2('s', '\\S', '面積'), cm('a', 'a', '上底'), cm('b', 'b', '下底'), cm('h', 'h', '高さ')]),
    to: ['h', 'a', 'b'],
    title: '台形の面積',
    told: '台形の面積は、（上底 ＋ 下底）× 高さ の半分',
    draw: trapFig,
  },
  {
    k: 'circ',
    name: '円周の長さ',
    group: G1,
    sub: 'ℓ＝2πr',
    L: 'l',
    R: always('2πr'),
    ls: always([cm('l', 'ℓ', '円周', { pi: true }), cm('r', 'r', '半径')]),
    to: ['r'],
    title: '円周の長さ',
    told: '円周は、直径 $2r$ と円周率 $π$ の積',
    draw: circFig,
  },
  {
    k: 'box',
    name: '直方体の体積',
    group: G1,
    sub: 'V＝abc',
    L: 'v',
    R: always('abc'),
    ls: always([cm3('v', '\\V', '体積'), cm('a', 'a', 'たての長さ'), cm('b', 'b', 'よこの長さ'), cm('c', 'c', '高さ')]),
    to: ['c', 'a', 'b'],
    title: '直方体の体積',
    told: '直方体の体積は、たて × よこ × 高さ',
    draw: boxFig,
  },
  {
    k: 'cyl',
    name: '円柱の体積',
    group: G1,
    sub: 'V＝πr²h',
    L: 'v',
    R: always('πr^2h'),
    ls: always([cm3('v', '\\V', '体積', { pi: true }), cm('r', 'r', '底面の半径'), cm('h', 'h', '高さ')]),
    to: ['h'],
    title: '円柱の体積',
    told: '円柱の体積は、底面の円の面積 $πr^2$ × 高さ $h$',
    draw: cylFig,
  },
  {
    k: 'cone',
    name: '円錐の体積',
    group: G1,
    sub: 'V＝(1/3)πr²h',
    L: 'v',
    R: always('[1/3]πr^2h'),
    ls: always([cm3('v', '\\V', '体積', { pi: true }), cm('r', 'r', '底面の半径'), cm('h', 'h', '高さ')]),
    to: ['h'],
    title: '円錐の体積',
    told: '円錐の体積は、底面と高さが同じ円柱の $[1/3]$',
    draw: coneFig,
  },
  {
    k: 'mean',
    name: '平均',
    group: G2,
    sub: '2つの数・3つの数の平均',
    L: 'm',
    R: (n) => (n === 3 ? '[a+b+c/3]' : '[a+b/2]'),
    ls: (n) => ['m', 'a', 'b', 'c'].slice(0, n + 1).map((k, i) => ({ k, v: k, name: i ? `${i}つめの点数` : '平均', u: '"点"', ut: '点', any: true })),
    to: ['a', 'b', 'c'],
    title: '平均',
    told: '平均は、合計 ÷ 個数',
    draw: meanFig,
    eg: { a: 60, b: 90, c: 78 },
  },
  {
    k: 'speed',
    name: '速さ',
    group: G2,
    sub: 'v＝x/t（道のり・時間）',
    L: 'v',
    R: always('[x/t]'),
    ls: always([
      { k: 'v', v: 'v', name: '時速', u: "'km'", ut: 'km' },
      { k: 'x', v: 'x', name: '道のり', u: "'km'", ut: 'km' },
      { k: 't', v: 't', name: '時間', u: '"時間"', ut: '時間' },
    ]),
    to: ['t', 'x'],
    title: '速さ',
    told: '速さは、道のり ÷ 時間。$1$ 時間に進む道のりのこと',
    draw: speedFig,
    eg: { x: 12, t: 3 },
  },
  {
    k: 'pct',
    name: '割合（%）',
    group: G2,
    sub: 'x の a% が y',
    L: 'y',
    R: always('[a/100]x'),
    ls: always([
      { k: 'y', v: 'y', name: 'くらべる量', u: '"人"', ut: '人' },
      { k: 'a', v: 'a', name: '割合', u: "'%'", ut: '%' },
      { k: 'x', v: 'x', name: 'もとの量', u: '"人"', ut: '人' },
    ]),
    to: ['x', 'a'],
    title: '割合',
    told: "$a'%'$ は $[a/100]$ のこと。$x$ の $a'%'$ が $y$",
    draw: pctFig,
    eg: { a: 20, x: 50 },
  },
  {
    k: 'temp',
    name: '温度 ℃ と °F',
    group: G2,
    sub: 'F＝(9/5)C＋32',
    L: 'f',
    R: always('[9/5]c+32'),
    ls: always([
      { k: 'f', v: '\\F', name: 'カ氏の温度', u: "'°F'", ut: '°F', any: true },
      { k: 'c', v: '\\C', name: 'セ氏の温度', u: '"℃"', ut: '℃', any: true },
    ]),
    to: ['c'],
    title: 'カ氏とセ氏の温度',
    told: '日本で使う ℃ と、アメリカなどで使う °F を結ぶ式',
    draw: tempFig,
    eg: { '\\C': 10 },
    moveFirst: true,
  },
  {
    k: 'road',
    name: '道のある土地',
    group: G3,
    sub: '道をのぞいた面積の式',
    L: 's',
    R: always('a(b-x)'),
    ls: always([
      { k: 's', v: '\\S', name: 'のこりの面積', u: "'m'^2", ut: 'm²' },
      { k: 'a', v: 'a', name: 'たての長さ', u: "'m'", ut: 'm' },
      { k: 'b', v: 'b', name: 'よこの長さ', u: "'m'", ut: 'm' },
      { k: 'x', v: 'x', name: '道の幅', u: "'m'", ut: 'm' },
    ]),
    to: ['x', 'b', 'a'],
    title: '道をのぞいた土地の面積',
    told: 'たて $a$、よこ $b$ の長方形の土地に、幅 $x$ のまっすぐな道がある',
    draw: roadFig,
    eg: { a: 5, b: 12, x: 2 },
    model: () => ({
      ask: "たて $a'm'$、よこ $b'm'$ の長方形の土地に、幅 $x'm'$ のまっすぐな道をたてに1本つくる。道をのぞいた、のこりの面積は $\\S'm'^2$。",
      q: 'のこりの面積 $\\S$ を表す式は、どれ？',
      ng: [
        ['$\\S=ab-x$', '$x$ は道の**幅**。面積から長さはひけないよ'],
        ['$\\S=(a-x)b$', '道の分だけ短くなるのは、たてとよこの、どちらかな'],
        ['$\\S=a(b+x)$', '道の分は、ふえるかな、へるかな'],
      ],
      desc: '道をはしによせると、のこりは1つの長方形。よこの長さは $b-x$ になる',
      rule: '分かれている部分をよせると、形は変わっても、**面積の合計は同じ**。',
      note: '道をはしによせても、のこりの面積は変わらない。たて $a$、よこ $b-x$ の長方形になる',
    }),
  },
  {
    k: 'tape',
    name: 'つないだテープ',
    group: G3,
    sub: 'のりしろで重ねた長さ',
    L: 'l',
    R: (n) => (n === 2 ? '2a-b' : `${n}a-${n - 1}b`),
    ls: always([cm('l', 'ℓ', '全体の長さ'), cm('a', 'a', 'テープの長さ'), cm('b', 'b', 'のりしろ')]),
    to: ['a', 'b'],
    title: 'つないだテープの長さ',
    told: 'テープを、のりしろを重ねてつなぐ',
    draw: tapeFig,
    eg: { a: 10, b: 2 },
    count: { name: 'テープの枚数', min: 2, max: 10, def: 3 },
    model: (n) => ({
      ask: `長さ $a'cm'$ のテープ $${n}$ 枚を、のりしろ $b'cm'$ でまっすぐにつなぐ。全体の長さは $ℓ'cm'$。`,
      q: '全体の長さ $ℓ$ を表す式は、どれ？',
      ng: [
        [`$ℓ=${n}a-${n}b$`, '重なる所は何か所か、図で数えてみよう'],
        [`$ℓ=${n}a+${n === 2 ? '' : n - 1}b$`, '重なると、全体は長くなるかな、短くなるかな'],
        [`$ℓ=${n === 2 ? '' : n - 1}a-${n}b$`, `テープは $${n}$ 枚。枚数と、重なりの数を、たしかめよう`],
      ],
      desc: `$a$ が $${n}$ 枚分。重なりが $${n - 1}$ か所あるので、その分だけ短くなる`,
      rule: '重ねてつなぐと、**重なった長さの分だけ**、全体が短くなる。重なりの数は、枚数より 1 少ない。',
      note: `$${n}$ 枚なら、間は $${n - 1}$ か所。$${n}a$ から $${n === 2 ? 'b' : `${n - 1}b`}$ をひく`,
    }),
  },
  {
    k: 'track',
    name: 'トラック',
    group: G3,
    sub: '直線2本と半円2つ',
    L: 'l',
    R: always('2a+2πr'),
    ls: always([
      { k: 'l', v: 'ℓ', name: '1周の長さ', u: "'m'", ut: 'm', pi: true },
      { k: 'a', v: 'a', name: '直線の長さ', u: "'m'", ut: 'm' },
      { k: 'r', v: 'r', name: '半円の半径', u: "'m'", ut: 'm' },
    ]),
    to: ['a', 'r'],
    title: 'トラック1周の長さ',
    told: '長方形の両がわに、半円をつけた形のトラック',
    draw: trackFig,
    eg: { a: 100, r: 20, ℓ: 300 },
    model: () => ({
      ask: "長さ $a'm'$ の直線2本と、半径 $r'm'$ の半円2つでできたトラックがある。1周の長さは $ℓ'm'$。",
      q: '1周の長さ $ℓ$ を表す式は、どれ？',
      ng: [
        ['$ℓ=2a+πr$', '半円は2つあるよ。合わせると、円いくつ分かな'],
        ['$ℓ=2a+πr^2$', '$πr^2$ は円の**面積**。いまは、まわりの長さだよ'],
        ['$ℓ=2a+4r+2πr$', '図の点線の所は、走るコースにふくまれるかな'],
      ],
      desc: '直線が2本で $2a$。半円2つを合わせると、円1つ分で $2πr$',
      rule: '曲がった部分は、**半円2つで円1つ分**。円周は $2πr$。',
      note: '直線の部分と、曲がった部分に分けて考えると、式がつくりやすい',
    }),
  },
  {
    k: 'buy',
    name: '代金',
    group: G3,
    sub: '2種類の品物を買う',
    L: 'c',
    R: () => '',
    ls: always([
      { k: 'c', v: 'c', name: '代金の合計', u: '"円"', ut: '円' },
      { k: 'a', v: 'a', name: '鉛筆1本のねだん', u: '"円"', ut: '円' },
      { k: 'b', v: 'b', name: 'ノート1冊のねだん', u: '"円"', ut: '円' },
    ]),
    to: ['a', 'b'],
    title: '代金の合計',
    eg: { a: 80, b: 120 },
    told: '1本 $a$ 円の鉛筆と、1冊 $b$ 円のノートを買う',
    model: (n, m) => ({
      ask: `1本 $a$ 円の鉛筆を $${n}$ 本と、1冊 $b$ 円のノートを $${m}$ 冊買う。代金の合計は $c$ 円。`,
      q: '代金の合計 $c$ を表す式は、どれ？',
      ng: [
        n !== m ? [`$c=${co(m, 'a')}+${co(n, 'b')}$`, '鉛筆の本数と、ノートの冊数を、たしかめよう'] : [`$c=${co(n, 'a')}+b$`, 'ノートの冊数を、たしかめよう'],
        [`$c=${n + m}(a+b)$`, '鉛筆もノートも、合わせた数だけ買うことになってしまうよ'],
        [`$c=${n * m}ab$`, '代金の合計は、たし算だよ'],
      ],
      desc: `鉛筆の代金 $${co(n, 'a')}$ 円と、ノートの代金 $${co(m, 'b')}$ 円をたす`,
      rule: '代金は、**1つのねだん × 個数**。それぞれの代金をたすと、合計になる。',
      note: `鉛筆は $a×${n}=${co(n, 'a')}$、ノートは $b×${m}=${co(m, 'b')}$`,
    }),
  },
];
const co = (n: number, v: string): string => (n === 1 ? v : `${n}${v}`);
export const formOf = (k: string): Form | undefined => FORMS.find((f) => f.k === k);

/** 「左辺」「右辺」の記法 → 画面の文字の辺 */
export function sidesOf(L: string, R: string, disp?: (v: string) => string): [Side, Side] {
  const V = 'abcdefhklmnpqrstuvwxyzπ';
  const l = parseE(nodesOf(L), { what: '左辺', vars: V }),
    r = parseE(nodesOf(R), { what: '右辺', vars: V });
  const d = disp ?? dispOf([...new Set([...varsOf(l), ...varsOf(r)])]);
  return [sideOf(l, d), sideOf(r, d)];
}
/** 公式の両辺。n は枚数・個数、m は代金の型の、もう1つの個数 */
export function formSides(f: Form, n: number, m: number = 0): [Side, Side] {
  const ls = f.ls(n);
  const d = (v: string): string => ls.find((x) => x.k === v)?.v ?? v;
  return sidesOf(f.L, f.k === 'buy' ? `${n}a+${m}b` : f.R(n), d);
}
export const symOf = (f: Form, n: number, k: string): Sym => {
  const s = f.ls(n).find((x) => x.k === k);
  if (!s) throw new UserError('この公式には、その文字がありません。求める文字をえらびなおしてください');
  return s;
};
