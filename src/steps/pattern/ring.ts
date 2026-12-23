/* 碁石を、正多角形の周りに、1辺 n 個ずつならべる。かどを2回数えないように、2通りに数える。 */
import { choose, steps, why } from '../../kit/build.ts';
import { ctr, eq } from '../../kit/line.ts';
import type { KitSolution, Why } from '../../kit/theme.ts';
import { chooseVal } from './base.ts';
import { at, paper, PW } from '../../figure/chart.ts';
import { dotp, txt, type El, type Scene } from '../../figure/scene.ts';
import type { Pen } from '../../math/m.ts';
import { capsule, type XY } from './figs.ts';
import { ringFig } from './ringfig.ts';
import { solveRev, type Word } from './solve.ts';

export const RING: Record<string, { k: number; name: string }> = {
  tri: { k: 3, name: '正三角形' },
  sq: { k: 4, name: '正方形' },
  pen: { k: 5, name: '正五角形' },
  hex: { k: 6, name: '正六角形' },
};
/** 小さい数で、かどが2回数えられることを見る */
function whyCorner(k: number, name: string): Why {
  return why(
    'かどの石を、ひくのは、なぜ？',
    `かどの石は、**となりあう2つの辺の、どちらにも入っている**。だから、$${k}×n$ では、かどを2回数えている。`,
    [
      { play: [ringFig(k, 3, 'plain'), ringFig(k, 3, 'both'), ringFig(k, 3, 'corner')], note: `1辺が 3 個の${name}で見てみよう。#e{赤い $${k}$ 個}が、2つのわくに入っている`, ms: 1100 },
      { lines: [eq(`${k}×3`, `${k * 3}`), eq(`${k * 3}-#e{${k}}`, `${k * 2}`)], note: `図の石を1個ずつ数えても、$${k * 2}$ 個` },
    ],
    `ひくのは、かどの数だけ。${name}のかどは $${k}$ つだね。`,
  );
}
const SIDE: Word = { whole: '全部の個数', idx: '1辺の個数', self: '全部の個数', nm: (n) => `1辺が $${n}$ 個のとき`, lb: (n) => `"1辺 "${n}"個"` };

export function solveRing(id: string, o: { n?: number; T?: number }): KitSolution {
  const { k, name } = RING[id];
  const b = steps();
  const rev = o.T !== undefined;
  b.start([], {
    label: '問題の図',
    desc: rev ? '1辺の個数が分からないので、$n$ 個としておく' : `1辺が $n$ 個のときの式を作ってから、$${o.n}$ を入れる`,
    goal: rev ? `全部で ${o.T}個 になる、1辺の個数を求める` : '全部の個数を、n を使った式で表す',
    fig: ringFig(k, 6, 'plain', { side: 'n"個"', dots: true }),
  });
  b.group({
    label: '辺ごとに数える',
    goal: '1辺の個数を、辺の数だけ集めてみる',
    desc: `#c{$n$ 個}が $${k}$ 辺で $${k}×n$ 個。でも、#e{かど}を2回数えている`,
    quiz: choose(`1辺 $n$ 個が $${k}$ 辺。$${k}×n$ 個で、合っている？`, `$${k}$ 個、多く数えている`, [
      ['合っている', 'かどの石は、いくつの辺に入っているかな'],
      [`$${k}$ 個、少なく数えている`, 'かどの石が、2つの辺に入っていることに注目しよう'],
      ['1 個、多く数えている', 'かどは、いくつあるかな'],
    ]),
  });
  b.step([eq('"辺ごとに"', `#c{${k}×n}`)], { label: '辺の数をかける', desc: `1辺に #c{$n$ 個}。それが $${k}$ 辺ある`, fig: ringFig(k, 6, 'both', { side: 'n', dots: true }), fresh: true });
  b.step([eq('"辺ごとに"', `#c{${k}n}`)], { label: '重なりを見つける', desc: `#e{かどの $${k}$ 個}は、2つのわくに入っている`, fig: ringFig(k, 6, 'corner', { side: 'n', dots: true }), why: whyCorner(k, name) });
  b.add([eq('"全部"', `#c{${k}n}-#e{${k}}`)], {
    label: 'かどの分をひく',
    goal: '2回数えた所を、1回にもどす',
    desc: `2回数えた、かどの $${k}$ 個をひく`,
    fresh: true,
    quiz: chooseVal('全部の個数を表す式は？', `$${k}n-${k}$`, [
      [`$${k}n$`, 'かどの石を、2回数えたままだよ'],
      [`$${k}n+${k}$`, '多く数えた分は、たすのかな、ひくのかな'],
      [`$${k}n-1$`, 'かどは、いくつあるかな'],
    ]),
    why: why('式が合っているか、どう確かめるの？', `いちばん小さい図で、式が合うか確かめると安心。1辺が 2 個なら、かどの石だけで $${k}$ 個。`, [
      { fig: ringFig(k, 2, 'plain') },
      { lines: [eq(`${k}×2-${k}`, `${k}`)], note: '図の個数と、ぴったり合う' },
    ]),
  });
  b.group({
    label: '重ならないように分ける',
    goal: '別の数え方でも、同じ式になるか確かめる',
    desc: `かどを1つずつ入れると、#b{$(n-1)$ 個}のまとまりが $${k}$ つ`,
    quiz: chooseVal('かどが重ならないように分けると、1つのまとまりは何個？', '$(n-1)$ 個', [
      ['$n$ 個', '1辺ぜんぶを入れると、かどが重なるよ'],
      ['$(n-2)$ 個', 'かどを1つも入れていないよ。どのまとまりにも、かどを1つ入れよう'],
      ['$(n+1)$ 個', '1辺の個数より、多くなるかな'],
    ]),
  });
  b.step([eq('"全部"', `#b{${k}(n-1)}`)], {
    label: '1つずつずらして分ける',
    desc: `1辺から、かどを1つのぞいた $(n-1)$ 個。それが $${k}$ つ`,
    fig: ringFig(k, 6, 'pin', { side: 'n', dots: true }),
    fresh: true,
    why: why('かどを1つだけ入れると、重ならないのは？', `どのかども、**ちょうど1つのまとまり**に入るから。${name}のかどは $${k}$ つ、まとまりも $${k}$ つ。`, [
      { play: [ringFig(k, 4, 'both'), ringFig(k, 4, 'pin')], note: '1辺が 4 個のとき。わくを少しずつちぢめると、重なりがなくなる', ms: 1200 },
      { lines: [eq(`${k}×(4-1)`, `${k * 3}`), eq(`${k}×4-${k}`, `${k * 3}`)], note: 'どちらの数え方でも、同じ数' },
    ]),
  });
  b.step([eq('"全部"', `${k}n-${k}`)], { label: '同じ式になる', desc: `かっこをはずすと、さっきと同じ式。数え方がちがっても、個数は同じ` });
  if (!rev) {
    const n = o.n!;
    b.group({
      label: `1辺が ${n} 個のとき`,
      goal: `できた式の n に、${n} を入れる`,
      desc: `$${k}×${n}-${k}=${k * n - k}$`,
      quiz: chooseVal(`1辺が $${n}$ 個のとき、全部で何個？`, `$${k * n - k}$ 個`, [
        [`$${k * n}$ 個`, 'かどの石を、2回数えていないかな'],
        [`$${k * n - 1}$ 個`, '2回数えたかどは、いくつあるかな'],
        [`$${k * (n - 2)}$ 個`, 'かどの石を、2回ともひいてしまっているよ'],
      ]),
    });
    b.step([eq('"全部"', `${k}×#b{${n}}-${k}`)], { label: `n に ${n} を入れる`, desc: `$${k}n$ は $${k}×n$ のこと。$×$ をもどして書く`, fresh: true });
    b.step([eq('"全部"', `${k * n}-${k}`)], { label: 'かけ算をする', desc: `$${k}×${n}=${k * n}$` });
    b.step([eq('"全部"', `${k * n - k}`)], { label: '答えを出す', desc: `全部で $${k * n - k}$ 個` });
    return b.done({
      answer: `1辺が $n$ 個のとき $(${k}n-${k})$ 個\n1辺が $${n}$ 個のとき $${k * n - k}$ 個`,
      check: `もう1つの式でも、$${k}×(${n}-1)=${k}×${n - 1}=${k * n - k}$。同じ！`,
      doneGoal: '全部の個数がわかった！',
    });
  }
  const T = o.T!;
  const r = solveRev(b, { a: k, b: -k, T, unit: '個', baseT: '', word: SIDE });
  if (r.n !== null)
    return b.done({
      answer: `1辺 $${r.n}$ 個`,
      check: `1辺が $${r.n}$ 個なら、$${k}×(${r.n}-1)=${k}×${r.n - 1}=${T}$ 個。問題と合う！`,
      doneGoal: '1辺の個数が求められた！',
    });
  return b.done({
    answer: `ちょうど $${T}$ 個では、${name}の周りを作れない`,
    check: `全部の個数は $${k}(n-1)$ だから、いつも $${k}$ の倍数。$${T}$ は $${k}$ の倍数ではない`,
    doneGoal: '作れないことがわかった！',
  });
}

/* ---- 薬師算 ---- */

/** 周りにならべた石（stage 0）と、上の1辺にそろえてならべなおした形（stage 1） */
export function yakuFig(n: number, stage: 0 | 1, lab: { side?: string; last?: string } = {}): Scene {
  const U = Math.min(21, 150 / n),
    x0 = (PW - n * U) / 2,
    y0 = 34;
  const els: El[] = [];
  const r = U * 0.36;
  const X = (c: number): number => x0 + (c + 0.5) * U,
    Y = (q: number): number => y0 + (q + 0.5) * U;
  if (stage) {
    [1, 2].forEach((q) => els.push(capsule(`cap${q}`, [X(0), Y(q)], [X(n - 1), Y(q)], U * 0.46, 'c')));
    els.push(capsule('cap3', [X(0), Y(3)], [X(n - 5), Y(3)], U * 0.46, 'b'));
  }
  els.push(capsule('cap0', [X(0), Y(0)], [X(n - 1), Y(0)], U * 0.46, 'a'));
  for (let c = 0; c < n; c++) els.push(dotp(`t${c}`, at(X(c), Y(0)), { r, pen: 'a' }));
  /* のこりの石：右 → 下 → 左 の順に、下の列へうつす */
  const rest: XY[] = [];
  for (let q = 1; q < n; q++) rest.push([n - 1, q]);
  for (let c = n - 2; c >= 0; c--) rest.push([c, n - 1]);
  for (let q = n - 2; q >= 1; q--) rest.push([0, q]);
  rest.forEach((p, i) => {
    const to: XY = stage ? [i % n, 1 + Math.floor(i / n)] : p;
    els.push(dotp(`r${i}`, at(X(to[0]), Y(to[1])), { r, ...(stage ? { pen: i >= 2 * n ? 'b' : 'c' } : {}) }));
  });
  if (lab.side) els.push(txt('s', at(PW / 2, y0 - 16), lab.side, { pen: 'a', size: 15, bold: true }));
  if (stage && lab.last) els.push(txt('l', at(X(n - 5) + U * 0.5 + 14 + 4 * lab.last.replace(/"/g, '').length, Y(3) + 1), lab.last, { pen: 'b', size: 15, bold: true }));
  return paper(els, y0 + n * U + 6, stage ? `上の1辺にそろえて、石をならべなおした図。1辺 ${n} 個の列が3つと、はんぱの列が1つ` : `碁石を、1辺 ${n} 個の正方形の周りにならべた図。上の1辺がわくでかこんである`);
}

/** 1辺が n 個（いくつか分からない）の図。まん中を「…」にして、かき方だけを見せる */
export function yakuAny(stage: 0 | 1, lab: { side?: string; last?: string } = {}): Scene {
  const n = 9,
    U = 17,
    G = 2,
    x0 = (PW - n * U) / 2,
    y0 = 34,
    r = U * 0.36;
  const X = (c: number): number => x0 + (c + 0.5) * U,
    Y = (q: number): number => y0 + (q + 0.5) * U;
  const els: El[] = [];
  if (stage) {
    [1, 2].forEach((q) => els.push(capsule(`cap${q}`, [X(0), Y(q)], [X(n - 1), Y(q)], U * 0.46, 'c')));
    els.push(capsule('cap3', [X(0), Y(3)], [X(4), Y(3)], U * 0.46, 'b'));
  }
  els.push(capsule('cap0', [X(0), Y(0)], [X(n - 1), Y(0)], U * 0.46, 'a'));
  const gap = (id: string, x: number, y: number, up: boolean, pen?: Pen): void => {
    for (const z of [-1, 0, 1]) els.push(dotp(`${id}${z + 1}`, at(x + (up ? 0 : z * 5), y + (up ? z * 5 : 0)), { r: 1.7, ...(pen ? { pen } : {}) }));
  };
  for (let c = 0; c < n; c++) if (c !== G) els.push(dotp(`t${c}`, at(X(c), Y(0)), { r, pen: 'a' }));
  gap('g0-', X(G), Y(0), false, 'a');
  /* のこりの石：右 → 下 → 左 の順に、下の列へうつす */
  const from: XY[] = [],
    to: XY[] = [];
  for (let q = 1; q < n; q++) if (q !== 4) from.push([n - 1, q]);
  for (let c = n - 2; c >= 0; c--) if (c !== 4) from.push([c, n - 1]);
  for (let q = n - 2; q >= 1; q--) if (q !== 4) from.push([0, q]);
  for (const [q, w] of [[1, n], [2, n], [3, 5]]) for (let c = 0; c < w; c++) if (c !== G) to.push([c, q]);
  from.forEach((p, i) => {
    const t = stage ? to[i] : p;
    els.push(dotp(`r${i}`, at(X(t[0]), Y(t[1])), { r, ...(stage ? { pen: t[1] === 3 ? 'b' : 'c' } : {}) }));
  });
  const g: XY[] = stage ? [[G, 1], [G, 2], [G, 3]] : [[n - 1, 4], [4, n - 1], [0, 4]];
  g.forEach((p, i) => gap(`g${i + 1}-`, X(p[0]), Y(p[1]), !stage && i !== 1, stage ? (i === 2 ? 'b' : 'c') : undefined));
  if (lab.side) els.push(txt('s', at(PW / 2, y0 - 16), lab.side, { pen: 'a', size: 15, bold: true }));
  if (stage && lab.last) els.push(txt('l', at(X(4) + U * 0.5 + 14 + 4 * lab.last.replace(/"/g, '').length, Y(3) + 1), lab.last, { pen: 'b', size: 15, bold: true }));
  return paper(els, y0 + n * U + 6, stage ? '上の1辺にそろえて、石をならべなおした図。1辺と同じ長さの列が3つと、はんぱの列が1つ' : '碁石を正方形の周りにならべた図。1辺の個数は分からないので、まん中を点で略してある');
}

export function solveYaku(r: number): KitSolution {
  const n = r + 4,
    T = 4 * r + 12;
  /** 1辺の個数が分かったあとの図。多いときは「…」のままにして、数だけ書く */
  const found = (): Scene => (n <= 9 ? yakuFig : (_: number, st: 0 | 1, l: { side?: string; last?: string }): Scene => yakuAny(st, l))(n, 1, { side: `${n}"個"`, last: `${r}"個"` });
  const b = steps();
  b.start([], {
    label: '問題の図',
    desc: `1辺の石をそのままにして、のこりの石をならべなおす`,
    goal: 'さいごの列の個数から、全部の個数を当てる',
    fig: yakuAny(0, { side: 'n"個"' }),
  });
  b.add([eq('"全部"', '4(n-1)'), eq('', '4n-4')], {
    label: '全部の個数を表す',
    goal: '1辺の個数を n 個として、全部の個数を式にする',
    desc: 'かどを2回数えないように、$(n-1)$ 個のまとまり $4$ つと見る',
    fresh: true,
    why: whyCorner(4, '正方形'),
    quiz: chooseVal('1辺を $n$ 個とすると、碁石は全部で何個？', '$(4n-4)$ 個', [
      ['$4n$ 個', 'かどの石を、2回数えていないかな'],
      ['$n^2$ 個', '中はあいているよ。周りの石だけを数えよう'],
      ['$(4n+4)$ 個', 'かどの石は、多く数えている？ 少なく数えている？'],
    ]),
  });
  b.group({
    label: 'ならべなおす',
    goal: 'さいごの列が何個になるかを、式で表す',
    desc: `$n$ 個の列が $3$ つできて、さいごの列は #b{$(n-4)$ 個}`,
    quiz: chooseVal('$n$ 個の列を3つ作ると、さいごの列にのこるのは何個？', '$(n-4)$ 個', [
      ['$(n-1)$ 個', '全部の $4n-4$ 個から、3列分の $3n$ 個をひいてみよう'],
      ['$(n+4)$ 個', '全部は $4n-4$ 個。$4$ は、たすのかな、ひくのかな'],
      ['$(n-3)$ 個', '全部の $4n-4$ 個から、3列分の $3n$ 個をひいてみよう'],
    ]),
  });
  b.step([eq('"3列分"', 'n+n+n=3n')], { label: 'n 個の列を3つ作る', desc: '#a{もとの1辺}に、#c{2列}を加えて、$n$ 個の列が3つ', fig: yakuAny(1, { side: 'n"個"' }), ms: 1500, fresh: true });
  b.step([eq('"さいごの列"', '#b{(4n-4)-3n}'), eq('', '#b{n-4}')], { label: 'のこりを求める', desc: '全部から、3列分をひく。$4n-3n=n$', fresh: true, fig: yakuAny(1, { side: 'n"個"', last: '(n-4)"個"' }), why: whyLast() });
  b.group({
    label: '1辺の個数を求める',
    goal: `さいごの列が ${r} 個であることを使う`,
    desc: `$n-4=${r}$ だから、$n=${n}$`,
    quiz: chooseVal(`さいごの列が $${r}$ 個のとき、1辺の個数は？`, `$${n}$ 個`, [
      r > 4 && [`$${r - 4}$ 個`, 'さいごの列は、1辺より 4 個少ないよ。1辺は、多いかな、少ないかな'],
      [`$${r}$ 個`, 'それは、さいごの列の個数だよ。1辺は、それより多いかな、少ないかな'],
      [`$${r * 4}$ 個`, '$n-4$ は「4 をひく」。「4 でわる」ではないよ'],
      [`$${r + 3}$ 個`, `$4$ をひいて $${r}$ になる数は、いくつかな`],
    ]),
  });
  b.step([eq('n-4', `${r}`)], { label: '式を立てる', desc: `さいごの列は $(n-4)$ 個で、それが $${r}$ 個`, fresh: true });
  b.step([eq('n', `${r}+4`), eq('', `${n}`)], { label: '両辺に 4 をたす', desc: '左の $-4$ をなくすために、両辺に $4$ をたす', fig: found() });
  b.group({
    label: '全部の個数を当てる',
    goal: '3列分と、さいごの列をたす',
    desc: `$${n}$ 個の列が $3$ つと、さいごの $${r}$ 個で、$${T}$ 個`,
    quiz: chooseVal('碁石は、全部で何個？', `$${T}$ 個`, [
      [`$${4 * n}$ 個`, 'かどの石を、2回数えていないかな'],
      [`$${3 * n}$ 個`, 'さいごの列の石も、わすれずに'],
      [`$${T - 8}$ 個`, `$${n}$ 個の列が3つと、さいごの列で計算しよう`],
    ]),
  });
  b.step([eq('"全部"', `3×${n}+#b{${r}}`)], { label: '列ごとにたす', desc: `$n$ 個の列が3つと、さいごの列`, fresh: true });
  b.step([eq('"全部"', `${3 * n}+#b{${r}}=${T}`)], {
    label: '答えを出す',
    desc: `全部で $${T}$ 個`,
    why: why('さいごの列だけで、全部を当てられるのは？', '3つの列は、どれも**さいごの列より 4 個多い**。$4×3=12$ 個が、いつも決まって多い分になる。', [
      { lines: [eq('"全部"', '(#b{r}+4)×3+#b{r}'), eq('', '3r+12+r'), eq('', '4r+12')], note: 'さいごの列を $r$ 個とすると、いつも「$4$ 倍して $12$ をたす」で当たる' },
      { lines: [ctr(`4×${r}+12=${T}`)], note: 'この問題でも、ぴったり合う' },
    ], 'これは江戸時代からある数あてで、「薬師算」とよばれている。'),
  });
  return b.done({
    answer: `碁石は全部で $${T}$ 個（1辺は $${n}$ 個）`,
    check: `1辺が $${n}$ 個の正方形の周りは、$4×(${n}-1)=${T}$ 個。さいごの列を4倍して12をたしても、$4×${r}+12=${T}$ 個。同じ！`,
    doneGoal: '全部の個数を当てられた！',
  });
}
const whyLast = (): Why =>
  why('さいごの列が、いつも 4 個少ないのは？', '1辺 $n$ 個の辺が $4$ つなら $4n$ 個。でも本当は、**かどの 4 個を重ねて使っている**ので、4 個足りない。', [
    { play: [yakuFig(6, 0), yakuFig(6, 1)], note: '1辺が 6 個なら、さいごの列は 2 個', ms: 1600 },
    { play: [yakuFig(8, 0), yakuFig(8, 1)], note: '1辺が 8 個なら、さいごの列は 4 個。どちらも 4 個少ない', ms: 1600 },
  ]);
