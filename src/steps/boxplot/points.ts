/* 箱ひげ図STEP の「まとめ」。 */
import { Q } from '../../core/rational.ts';
import { at, boxAt, paper, PW } from '../../figure/chart.ts';
import { dotp, seg, txt, type El, type PolyEl, type Scene } from '../../figure/scene.ts';
import { calc0, eq } from '../../kit/line.ts';
import type { Point } from '../../kit/theme.ts';
import { vals } from '../../kit/vals.ts';
import { bars, bx, linkFig, nameFig, plot, posFig, rows, ruler, wd } from './figs.ts';
import { fiveIn, hisCut } from './hist.ts';
import { rawFig } from './quart.ts';
import { cut, dataOf, iqrOf, lean, meanOf, posT2, rangeOf, T, V, type Five } from './stat.ts';

const F = (...a: number[]): Five => a.map((x) => Q(Math.round(x * 100), 100)) as unknown as Five;
const D11 = dataOf([7, 15, 3, 12, 9, 20, 5, 14, 8, 11, 17].map((x) => Q(x)));

/* ---- 点を動かす図 ---- */

const BASE = [4, 6, 7, 9, 10, 11, 13, 14, 16];
const dragD = (a: number, b: number): ReturnType<typeof dataOf> => dataOf([...BASE, a, b].map((x) => Q(x)));
const OVER = [0, 30];
function dragFig(a: number, b: number): Scene {
  const D = dragD(a, b),
    s = plot(D.five, { D, over: OVER, show: [0, 1, 2, 3, 4], alt: `11個の点と箱ひげ図。動かせる点は ${a} と ${b}` });
  /* 動かせる2つの点（赤）は、まわりの点と同じ場所に、大きめに重ねる */
  const big = [BASE.length, BASE.length + 1].map((i, k): El => {
    const e = s.els.find((x) => x.id === `d${i}`) as PolyEl,
      x = e.p.reduce((t, p) => t + p[0], 0) / e.p.length,
      y = e.p.reduce((t, p) => t + p[1], 0) / e.p.length;
    return dotp(k ? 'B' : 'A', [x, y], { pen: 'e', r: 7.5 });
  });
  return { ...s, els: [...s.els, ...big] };
}
const xOf = ruler(OVER, 0).x;
const valOf = (px: number): number => Math.min(30, Math.max(0, Math.round(((px - xOf(0)) / (xOf(30) - xOf(0))) * 30)));

/* ---- 山の形 ---- */

const hillF = (m: number): number[] => {
  const g = Array.from({ length: 8 }, (_, i) => Math.exp(-((i - 3.5 - m) ** 2) / 5));
  const s = g.reduce((x, y) => x + y, 0);
  return g.map((x) => Math.max(1, Math.round((x / s) * 40)));
};
function hillFig(m: number): Scene {
  const f = hillF(m),
    B = bars(f, 0, 5, { x0: 16, x1: PW - 16, top: 12, base: 120, nums: false, pick: Object.fromEntries([1, 3, 2].flatMap((k) => { const c = hisCut(f).cls[k]; return [[c.a, (['', 'b', 'e', 'd'] as const)[k]]]; })) as Record<number, 'b' | 'e' | 'd'> }),
    q = fiveIn(f, Q(0), Q(5));
  return paper([...B.els, ...bx('q', q, B.x, 162, 15)], 184, 'ヒストグラムと、その下にならべた箱ひげ図。四分位数が入る階級に色がついている');
}

/* ---- 調べ方の順番 ---- */

function cycleFig(): Scene {
  const N = ['問題', '計画', 'データ', '分析', '結論'],
    sub = ['知りたいことを決める', '集め方を決める', '条件をそろえて集める', '図や値でくらべる', '言えることを書く'];
  const els: El[] = [];
  N.forEach((n, i) => {
    const y = 6 + i * 37;
    els.push(boxAt(`c${i}`, 4, y, 76, 26, { pen: 'a', fill: 0.16, w: 1.6 }), txt(`n${i}`, at(42, y + 13), wd(n), { size: 14.5, bold: true, pen: 'a' }), txt(`s${i}`, at(92, y + 13), wd(sub[i]), { size: 13.5, anchor: 'l' }));
    if (i < 4) els.push(seg(`a${i}`, at(42, y + 27), at(42, y + 36), { ends: '>', w: 2, pen: 'g' }));
  });
  els.push(seg('b0', at(262, 167), at(306, 167), { pen: 'c', w: 2 }), seg('b1', at(306, 167), at(306, 19), { pen: 'c', w: 2 }), seg('b2', at(306, 19), at(250, 19), { pen: 'c', w: 2, ends: '>' }));
  els.push(txt('bt', at(300, 93), wd('次の問題へ'), { size: 12.5, pen: 'c', anchor: 'r', box: true }));
  return paper(els, 190, '問題、計画、データ、分析、結論の順に進み、結論から次の問題へもどる図');
}

const A2 = F(8, 14, 20, 26, 38),
  B2 = F(12, 21, 27, 30, 36);
const M1 = F(5, 12, 18, 26, 40);
const leanFig = (up: boolean): Scene => {
  const D = dataOf(lean(21, M1, up));
  return plot(M1, { D, show: [0, 1, 2, 3, 4], alt: `箱ひげ図と、${up ? '大きい' : '小さい'}ほうによせた21個の点。平均値は約${Math.round(V(meanOf(D.s)) * 10) / 10}` });
};

export const points: Point[] = [
  {
    title: '四分位数の求め方',
    text: '**1.** 小さい順にならべる。\n**2.** #e{中央値}で、前半と後半に分ける。\n**3.** 前半の中央値が #b{第1四分位数}、後半の中央値が #d{第3四分位数}。\n第2四分位数は、中央値のこと。3つ合わせて **四分位数** という。',
    play: [rawFig(D11, { stage: 0 }), rawFig(D11, { stage: 1, got: [0, 4] }), rawFig(D11, { stage: 2, mark: [2], got: [0, 2, 4] }), rawFig(D11, { stage: 3, mark: [2, 1, 3], got: [0, 1, 2, 3, 4] })],
    warn: 'ならべかえる前に、真ん中の値を見ないこと。「何番目か」を、そのまま答えにしないこと。',
    ex: vals('raw', ['7,15,3,12,9,20,5,14,8,11,17'], ['pt', 'q']),
  },
  {
    title: '個数が奇数のとき・偶数のとき',
    text: '個数が **奇数** なら、中央値の1個をのぞいて、前半と後半に分ける。**偶数** なら、ちょうど半分ずつ。\n半分の中の真ん中が2つあるときは、2つの **平均** を四分位数にする。',
    lab: {
      params: [{ id: 'n', name: '個数', min: 6, max: 30, step: 1, init: 11, fmt: (v) => `${v}個` }],
      scene: ({ n }) => posFig(n, 3, [1, 2, 3], `${n}個を小さい順にならべて、4つに分けた図`),
      say: ({ n }) => {
        const P = cut(n).pos;
        return `#b{第1}は ${posT2(P[1])}\n#e{中央値}は ${posT2(P[2])}\n#d{第3}は ${posT2(P[3])}`;
      },
      hint: '個数を1つずつふやして、切れ目の場所が「1つの点」になるときと「点と点の間」になるときを見つけよう',
    },
    warn: '表計算ソフトの四分位数は、教科書の方法と少しちがう値になることがある。求め方がいくつかあるためで、計算まちがいではない。',
    ex: vals('pos', [35]),
  },
  {
    title: '箱ひげ図のしくみ',
    text: '5つの値を1つの図に表したものが **箱ひげ図**。\n**箱** は #b{第1四分位数}から #d{第3四分位数}まで。中の線は #e{中央値}。**ひげ** は、#c{最小値}と #c{最大値}までのばす。\nたて向きにかくこともある。',
    fig: nameFig(F(4, 9, 13, 20, 30)),
    warn: '箱の中の線は、平均値ではない。平均値は、「＋」の印で書きそえることがある。',
    ex: vals('five', [4, 9, 13, 20, 30], ['pt', 'box']),
  },
  {
    title: '範囲と四分位範囲',
    text: 'どちらも、**散らばり** の大きさを表す。四分位範囲は、箱の長さ。\nかけはなれた値があると、範囲は大きく変わる。四分位範囲は、あまり変わらない。',
    lines: [eq('"範囲"', '#c{"最大値"}-#c{"最小値"}'), eq('"四分位範囲"', '#d{"第3"}-#b{"第1"}')],
    lab: {
      params: [
        { id: 'a', name: '点1', min: 0, max: 30, step: 1, init: 2 },
        { id: 'b', name: '点2', min: 0, max: 30, step: 1, init: 18 },
      ],
      scene: ({ a, b }) => dragFig(a, b),
      say: ({ a, b }) => {
        const f = dragD(a, b).five;
        return `範囲 $${T(f[4])}-${T(f[0])}=${T(rangeOf(f))}$\n四分位範囲 $${T(f[3])}-${T(f[1])}=${T(iqrOf(f))}$`;
      },
      drag: [
        { id: 'A', move: (p, v) => ({ ...v, a: valOf(p[0]) }) },
        { id: 'B', move: (p, v) => ({ ...v, b: valOf(p[0]) }) },
      ],
      hint: '赤い点を、右はしまで動かしてみよう。ひげはのびるけれど、箱はどうなるかな',
    },
    warn: '四分位範囲を聞かれているのに、「最大値 − 最小値」を計算しないように。',
    ex: vals('raw', ['7,15,3,12,9,20,5,14,8,11,17'], ['pt', 'iqr']),
  },
  {
    title: '長さは散らばり、個数は同じ',
    text: '左のひげ・箱の左・箱の右・右のひげには、どれも **約 $25$%** のデータがある。\n長い所は「多い」のではなく、「広く散らばっている」。箱の中には、真ん中の **約 $50$%** がある。',
    lab: {
      params: [
        { id: 'a', name: '第1四分位数', min: 4, max: 14, step: 1, init: 8 },
        { id: 'm', name: '中央値', min: 16, max: 24, step: 1, init: 18 },
        { id: 'z', name: '第3四分位数', min: 26, max: 36, step: 1, init: 34 },
      ],
      scene: ({ a, m, z }) => linkFig(F(0, a, m, z, 40), { n: 24, c: '人', below: 'count', alt: `箱ひげ図と、24人を小さい順にならべた列。第1四分位数 ${a}、中央値 ${m}、第3四分位数 ${z}` }),
      say: ({ a, m, z }) => `長さは $${a}$、$${m - a}$、$${z - m}$、$${40 - z}$ とばらばら。でも人数は、どこも $6$人`,
      hint: '箱の形を変えても、下の人数が変わらないことを確かめよう',
    },
    warn: '「箱が短いから、人数が少ない」は、まちがい。短い所は、せまい所に集まっている。',
    ex: vals('rate', [40, 8, 15, 21, 30, 38], ['ball', 'ge1']),
  },
  {
    title: 'ヒストグラムとの対応',
    text: '山の **高い所** は、データが集まっている所。箱やひげは **短く** なる。\n山が左によれば、箱も左による。度数を左からたして、四分位数がどの階級に入るかを調べると、合う図が決まる。',
    lab: {
      params: [{ id: 'm', name: '山の場所', min: -2.5, max: 2.5, step: 0.5, init: -2, fmt: (v) => (v < 0 ? '左より' : v > 0 ? '右より' : '真ん中') }],
      scene: ({ m }) => hillFig(m),
      say: ({ m }) => (m < 0 ? '山が左によると、箱も左による。右のひげが長くなる' : m > 0 ? '山が右によると、箱も右による。左のひげが長くなる' : '山が真ん中なら、箱も真ん中。左右がほぼ同じ形になる'),
      hint: '山を左右に動かして、箱とひげの長さを見くらべよう',
    },
    warn: '山の高さと、箱の長さを、取りちがえないこと。高い所ほど、箱は短い。',
    ex: vals('his', ['3,9,8,5,3,2', 0, 5], ['graph', 'box']),
  },
  {
    title: '分布をくらべて説明する',
    text: '**1.** 全体の傾向は、**中央値と箱の場所** でくらべる。\n**2.** 散らばりは、**四分位範囲** や範囲でくらべる。\n**3.** 使った値を、**根拠** として書く。\n例：「中央値も、箱のはしの値も B組のほうが大きいので、B組のほうが点数が高い傾向がある」',
    fig: rows(
      [
        { id: 'A', name: 'A組', f: A2, pen: 'a', show: [1, 2, 3] },
        { id: 'B', name: 'B組', f: B2, pen: 'c', show: [1, 2, 3] },
      ],
      'A組とB組の箱ひげ図。3つの四分位数は、どれもB組のほうが大きい',
    ),
    warn: '最大値や最小値だけで決めない。上の図では、最大値は A組のほうが大きい。',
    ex: vals('cmp', ['8,14,20,26,38', '12,21,27,30,36'], ['pt', 'high']),
  },
  {
    title: '図から言えること・言えないこと',
    text: '**言えること**：中央値・範囲・四分位範囲、「第3四分位数以上が約 $25$%」「中央値が $20$ 以上なら、$20$ 以上が半分以上」など。\n**言えないこと**：平均値、1つずつの値、そうなった理由。\n同じ箱ひげ図でも、データはいろいろある。だから「この図からはわからない」という答えもある。',
    play: [leanFig(false), leanFig(true)],
    lines: [calc0('"図は同じでも、平均値は変わる"')],
    warn: '個数が偶数のとき、中央値と同じ値のデータがあるとはかぎらない。中央値は、真ん中の2つの平均だから。',
    ex: vals('claim', [32, 5, 12, 18, 26, 40, 18], ['min', 'mean']),
  },
  {
    title: 'データで問題を解く順番',
    text: '身近な問題も、この順に調べると、すじの通った結論になる。\n結論には、データから **言えること** だけを書く。くらべるときは、集める **条件をそろえる**。',
    fig: cycleFig(),
    warn: '「B組のほうが高い」はデータから言えても、「練習したからだ」までは言えない。理由は、次の問題として調べる。',
    ex: vals('concl', ['8,14,20,26,38', '12,21,27,30,36'], ['pt', 'cause']),
  },
];
