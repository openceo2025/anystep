/* 標本調査のまとめ */
import { ctr, eq, left } from '../../kit/line.ts';
import type { Point } from '../../kit/theme.ts';
import { vals } from '../../kit/vals.ts';
import { wd } from './base.ts';
import { bell, cards, meanFig, pot, sheet, spread, strips } from './figs.ts';
import { makeTools, seeded } from '../../kit/rng.ts';

/** 袋の赤玉の割合 p（%）から、m 個を無作為に取り出す（回数 k で、ちがう標本になる） */
function draw(p: number, m: number, k: number): { hits: number[]; inS: number; order: number[] } {
  const D = 40,
    H = Math.round((D * p) / 100);
  /* 標本に入る赤玉の数を、本当にくじ引きして決める */
  const t = makeTools(seeded(`lab${p}/${m}/${k}`));
  const all = t.shuffle(Array.from({ length: D }, (_, i) => i < H));
  const inS = all.slice(0, m).filter(Boolean).length;
  const hits = Array.from({ length: D }, (_, i) => i).filter((i) => (i < m ? i < inS : i - m < H - inS));
  return { hits, inS, order: t.shuffle(Array.from({ length: D }, (_, i) => i)) };
}
const pct = (v: number): string => String(Math.round(v * 10) / 10);

export const points: Point[] = [
  {
    title: '全数調査と標本調査',
    text: '**全数調査**：全部を調べる。\n**標本調査**：一部を調べて、全体のようすを推定する。\n全部を調べると **こわれる・なくなる**とき、**数が多くて時間や費用がかかりすぎる**ときは、標本調査。**1つ1つの結果が必要**なときは、全数調査。',
    lines: [ctr('#a{"全数調査"}"：国勢調査・健康診断・入学試験"'), ctr('#c{"標本調査"}"：電池の寿命・視聴率・世論調査"')],
    warn: 'わけを「大変だから」だけで終わらせないようにしよう。「全部を使い切ると、売る電池がなくなるから」のように、何がどうなるかを書く。',
    ex: vals('kind', [], ['battery']),
  },
  {
    title: '母集団・標本・標本の大きさ',
    text: '**母集団**：ようすを知りたい、もとの全体。\n**標本**：母集団から取り出して、実際に調べる一部。\n**標本の大きさ**：標本の中の個数や人数。',
    fig: sheet(pot({ shape: 'man', D: 40, m: 12, bag: '母集団 450人', tray: '標本の大きさ 40', out: true, pen: (i) => (i < 12 ? 'c' : 'a') }), '母集団 450人の箱と、標本 40人の箱', 112),
    warn: '「標本の大きさ」は、母集団の数ではなく、取り出したほうの数。',
    ex: vals('term', [450, 40], ['school']),
  },
  {
    title: '無作為に選ぶ',
    text: '母集団の**どれも、同じ確率で選ばれる**ように取り出すことを、**無作為に抽出する**という。乱数さい・乱数表・コンピュータの乱数・くじ引きなどを使う。',
    play: [
      sheet([...pot({ shape: 'man', D: 40, m: 12, bag: '全校生徒', tray: '標本', order: Array.from({ length: 40 }, (_, i) => i), pen: (i) => (i < 12 ? 'e' : null) }), ...strips(0.3, null, { l: wd('母集団：本をよく読む人') })], '図書館のまわりに、本をよく読む人が集まっている図'),
      sheet([...pot({ shape: 'man', D: 40, m: 12, bag: '全校生徒', tray: '図書館で選ぶ', out: true, order: Array.from({ length: 40 }, (_, i) => i), pen: (i) => (i < 12 ? 'e' : null) }), ...strips(1, { l: wd('標本：本をよく読む人ばかり') }, { l: wd('母集団：本をよく読む人') }, { wf: 0.3 })], '図書館だけで選ぶと、標本が本をよく読む人ばかりになる図'),
    ],
    warn: '「てきとうに選ぶ」ことではない。かたよった選び方だと、人数が多くても、全体のようすは分からない。',
    ex: vals('pick', [], ['lib']),
  },
  {
    title: '標本の割合と、全体の割合',
    text: 'よくかきまぜて一部を取れば、**標本の割合は、全体の割合とだいたい同じ**になる。でも、取るたびに少しずれる。',
    lab: {
      params: [
        { id: 'p', name: '袋の中の赤玉', min: 10, max: 90, step: 10, init: 30, fmt: (v) => `${v}%` },
        { id: 'k', name: '取り出す回', min: 1, max: 12, step: 1, init: 1, fmt: (v) => `${v}回目` },
      ],
      scene: ({ p, k }) => {
        const d = draw(p, 20, k);
        return sheet([...pot({ shape: 'ball', D: 40, m: 20, bag: '袋の中 40個', tray: '標本 20個', out: true, order: d.order, pen: (i) => (d.hits.includes(i) ? 'e' : null) }), ...strips(d.inS / 20, { l: wd(`標本：赤玉 ${pct((d.inS / 20) * 100)}%`) }, { l: wd(`はじめの袋：赤玉 ${p}%`) }, { wf: p / 100 })], `袋の赤玉は ${p}%。標本 20個の中の赤玉は ${d.inS}個`);
      },
      say: ({ p, k }) => {
        const d = draw(p, 20, k),
          q = (d.inS / 20) * 100;
        return `袋の中の赤玉は $${p}$ %。$${k}$ 回目の標本では $20$ 個のうち $${d.inS}$ 個で、$${pct(q)}$ %。${Math.abs(q - p) < 0.5 ? 'ぴったり同じになった！' : `$${pct(Math.abs(q - p))}$ % のずれ`}`;
      },
      hint: '「取り出す回」を動かすと、同じ袋から取りなおす。標本の割合は、いつも同じかな？',
    },
    ex: vals('rat', [300, 20, 6], ['ball', 'prop', 'r1']),
  },
  {
    title: '割合から、全体の数を推定する',
    text: '標本と全体の割合が等しいとみて、**比例式**をつくる。左と右の比は、**同じ順**にそろえる。標本での割合を、全体の数にかけてもよい。',
    lines: [ctr('#e{x}:#a{300}=#e{6}:#c{20}'), eq('20x', '1800'), eq('x', '90'), ctr('"答え：およそ 90 個"')],
    fig: sheet([...cards(['x', '300', '6', '20'], { pens: ['e', 'a', 'e', 'c'] }), ...strips(0.3, { l: wd('赤玉 6個'), all: wd('標本は全部で 20個') }, { l: '"赤玉 "x"個"', all: wd('袋は全部で 300個') })], '比例式のカードと、標本の帯・全体の帯'),
    warn: '「赤玉：白玉」と「赤玉：全部」をまぜないこと。答えには「およそ」をつける。',
    ex: vals('rat', [8000, 200, 3], ['bad', 'mul', 'r1']),
  },
  {
    title: '標本平均と、標本の大きさ',
    text: '標本の値の平均を **標本平均** という（母集団のほうの平均は、母平均ともいう）。母集団の平均と、ぴったり同じになるとはかぎらない。**標本が大きいほど**、標本平均は母集団の平均の近くに集まる。',
    lab: {
      params: [{ id: 'n', name: '標本の大きさ', min: 5, max: 100, step: 5, init: 5 }],
      scene: ({ n }) => spread({ min: 40, max: 80, step: 10, axis: wd('標本平均（g）'), mu: { v: 60, t: wd('母集団の平均 60 g') }, rowH: 120, rows: [{ id: 'd', name: `${n}個ずつの標本平均`, v: bell(60, 14 / Math.sqrt(n), 40), pen: 'c', range: true }], alt: `大きさ ${n} の標本を何回も取ったときの、標本平均の散らばり` }),
      say: ({ n }) => {
        const w = (14 / Math.sqrt(n)) * 2;
        return `$${n}$ 個ずつ取ると、標本平均は、ほとんどが $60$ g から $${pct(w)}$ g 以内。${n <= 10 ? '小さい標本では、大きく外れることもある' : n >= 60 ? '大きい標本では、いつも近い値になる' : ''}`;
      },
      hint: 'つまみを右へ動かして、標本を大きくしてみよう。点の散らばりは、どう変わる？（計算で作った例）',
    },
    warn: '箱ひげ図では、箱が**短い**ほうが、散らばりが小さい。',
    ex: vals('size', [10, 90], ['sleep', 'rnd', 'rnd']),
  },
  {
    title: '標本平均から、全体の量を推定する',
    text: '標本平均を、母集団の平均とみる。**標本平均 × 全体の数** で、全体の量（辞書の見出し語の数など）を推定できる。',
    lines: [left('"標本平均"=(28+31+25+34+27)÷5=29'), left('"全体"=#e{29}×#a{1200}=34800'), left('"答え：およそ 34800 語"')],
    fig: meanFig({ v: [28, 31, 25, 34, 27], flat: true, mean: { v: 29, t: '"平均 "29' }, whole: { w: wd('全体 1200ページ'), area: '34800"語"' }, names: { s: '標本 5ページ', all: '' }, txt: String, alt: '標本平均 29 の高さで、よこ 1200ページの長方形。面積が全体の見出し語の数' }),
    ex: vals('mean', [1200, '28,31,25,34,27'], ['dict', 'sum', 'r1']),
  },
  {
    title: '印をつけて、もどす',
    text: '数えきれない魚の数は、**印をつけてもどし**、もう一度つかまえて、印つきの割合を調べる。「全部：印つき」が、全体と標本で等しいとみる。',
    lines: [ctr('#a{x}:#e{60}=#c{40}:#e{5}'), eq('5x', '2400'), eq('x', '480')],
    warn: '1回目につかまえた数は、全体の中の「印つき」の数。標本は、2回目につかまえたほう。',
    ex: vals('mark', [60, 40, 5], ['fish', 'r1']),
  },
  {
    title: 'ちがう色の玉を加える',
    text: '白玉だけの袋に、赤玉を加えてよくまぜる。「**白玉：赤玉**」の比でくらべると、はじめの白玉の数がすぐに出る。',
    lines: [ctr('x:#e{100}=26:#e{4}'), eq('4x', '2600'), eq('x', '650')],
    fig: sheet(strips(0.18, { l: wd('赤玉 4個'), in: wd('白玉 26個') }, { l: wd('赤玉 100個'), in: '"白玉 "x"個"' }, { y: 0 }), '標本の帯は赤玉4個と白玉26個、袋の帯は赤玉100個と白玉x個', 98),
    warn: '「全部：赤玉」の比で解いたときは、x に加えた赤玉がふくまれている。**加えた分をひく**のを、わすれないように。',
    ex: vals('add', [100, 30, 4], ['ball', 'part', 'r1']),
  },
];
