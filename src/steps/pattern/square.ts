/* 増え方が増える図（しきつめた正方形・長方形・階段）。
 * 増える数ではなく「たて×横」の形を見る。√ や二次方程式は使わず、「12×12＝144 だから」とさがす。 */
import { choose, why, type Builder } from '../../kit/build.ts';
import { ctr, eq, type Line } from '../../kit/line.ts';
import type { KitSolution, Why } from '../../kit/theme.ts';
import { at, boxAt as box, paper, PW } from '../../figure/chart.ts';
import { dim, dotp, type El, type Scene } from '../../figure/scene.ts';
import { chooseVal, askNum, listOf, steps, th, thT } from './base.ts';
import { capsule, three } from './figs.ts';
import { countOf, SQ, type SqGeo } from './shapes.ts';
import { findPair } from './solve.ts';
import { whyPut, whySquare } from './whys.ts';

/** n 番目の式 */
export const sqMx = (g: SqGeo, n = 'n'): string => (g === 'full' ? `${n}^2` : g === 'rect' ? `${n}(${n}+1)` : `[${n}(${n}+1)/2]`);
/** 数を入れた形（× を書く） */
const mul = (g: SqGeo, i: number): string => (g === 'full' ? `${i}×${i}` : g === 'rect' ? `${i}×${i + 1}` : `${i}×${i + 1}÷2`);

/** しきつめた形を、たての段ごとにかこんだ図。v を書くと、たて・横の個数 */
export function rows(g: 'full' | 'rect', k: number, v: [string, string] | null): Scene {
  const w = g === 'full' ? k : k + 1;
  const U = Math.min(30, 130 / k),
    x0 = (PW - w * U) / 2,
    y0 = 34;
  const els: El[] = [];
  for (let r = 1; r <= k; r++) {
    const y = y0 + (k - r + 0.5) * U;
    els.push(capsule(`cap${r}`, [x0 + U / 2, y], [x0 + (w - 0.5) * U, y], U * 0.44, 'b'));
    for (let c = 0; c < w; c++) els.push(dotp(`f3-r${r}c${g === 'full' ? c + 1 : c}`, at(x0 + (c + 0.5) * U, y), { r: U * 0.3, pen: 'b' }));
  }
  if (v) {
    els.push(dim('dw', at(x0, y0 - 4), at(x0 + w * U, y0 - 4), v[1], { off: 14, pen: 'b', size: 16 }));
    els.push(dim('dh', at(x0 - 4, y0 + k * U), at(x0 - 4, y0), v[0], { off: 24, pen: 'a', size: 16 }));
  }
  return paper(els, y0 + k * U + 8, `碁石を横に ${w} 個ずつ、${k} 段ならべた図。1段ずつ、わくでかこんである`);
}
/** 階段と、それを逆さにしたもの。stage 0 はなれている、1 くっついて長方形になる */
export function pair(k: number, stage: 0 | 1, v?: [string, string]): Scene {
  const U = Math.min(30, 130 / k),
    gap = stage ? 0 : 44,
    y0 = 30;
  const x0 = (PW - (k + 1) * U - gap) / 2;
  const els: El[] = [];
  const cell = (id: string, x: number, y: number, pen: 'a' | 'b'): El => box(id, x + 1, y + 1, U - 2, U - 2, { pen, fill: 0.55, w: 1.2 });
  for (let c = 1; c <= k; c++) for (let r = 1; r <= c; r++) els.push(cell(`f3-c${c}r${r}`, x0 + c * U + gap, y0 + (k - r) * U, 'a'));
  /* 逆さの階段：左が高く、右が低い */
  for (let c = 0; c < k; c++) for (let r = 1; r <= k - c; r++) els.push(cell(`z-c${c}r${r}`, x0 + c * U, y0 + (r - 1) * U, 'b'));
  if (v) {
    els.push(dim('dw', at(x0, y0 - 3), at(x0 + (k + 1) * U + gap, y0 - 3), v[1], { off: 14, size: 16 }));
    els.push(dim('dh', at(x0 - 4, y0 + k * U), at(x0 - 4, y0), v[0], { off: 24, size: 16 }));
  }
  return paper(els, y0 + k * U + 8, stage ? `階段の形を2つ組み合わせて、たて ${k}、横 ${k + 1} の長方形にした図` : '階段の形と、それを逆さにした形');
}

export const whyPair = (): Why =>
  why(
    '同じ階段を、もう1つ用意するのは、なぜ？',
    '階段のままだと、1段ずつ数がちがって、かけ算が使えない。**2つ合わせると長方形**になり、たて×横で数えられるから。',
    [
      { play: [pair(4, 0), pair(4, 1, ['4', '5'])], note: '4段なら、たて 4、横 5 の長方形。$4×5=20$ 枚', ms: 1300 },
      { lines: [eq('1+2+3+4', '20÷2'), eq('', '10')], note: '2つ分なので、さいごに 2 でわる' },
    ],
    '横は、たてより 1 多い。$4×4÷2=8$ では、合わないよ。',
  );

export function solveSq(g: SqGeo, o: { n?: number; T?: number }): KitSolution {
  const s = SQ[g];
  const b = steps();
  const u = s.unit;
  const c = [1, 2, 3, 4].map((n) => countOf(g, n));
  const rev = o.T !== undefined;
  b.start([], {
    label: '問題の図',
    desc: '1番目、2番目、3番目と、形がどう大きくなるかを見よう',
    goal: rev ? `${o.T}${u}になる番号を求める` : `${o.n}番目の数と、n 番目の式を求める`,
    fig: three(g, s.name),
  });
  /* 数えて、増え方を見る */
  b.group({
    label: '増え方を見る',
    goal: 'はじめの3つを数えて、増え方を見る',
    desc: `$${c[1] - c[0]}$ ${u}、$${c[2] - c[1]}$ ${u}と、増える数が毎回ちがう`,
    quiz: askNum(`3番目の図の${s.what}は、${s.how}？`, c[2], u, [
      [c[2] - 2 + (g === 'full' ? 1 : 0), 'もう一度、図を1つずつ数えてみよう'],
      [c[1], '3番目の図を見ているかな'],
      [c[2] + 3, 'もう一度、図を1つずつ数えてみよう'],
    ]),
  });
  b.step([ctr(`${c[0]}, ${c[1]}, ${c[2]}`)], { label: '3番目まで数える', desc: `図を数えると、$${c[0]}$ ${u}、$${c[1]}$ ${u}、$${c[2]}$ ${u}`, fig: three(g, s.name, { count: 3, unit: u }) });
  b.step([ctr(`${c[0]}"  →  "${c[1]}"  →  "${c[2]}`), ctr(listOf([`#b{+${c[1] - c[0]}}`, `#b{+${c[2] - c[1]}}`]))], {
    label: '増えた所を見る',
    desc: `増える数は $${c[1] - c[0]}$、$${c[2] - c[1]}$。毎回ちがうので、「$n$ 回分」のかけ算にはできない`,
    fig: three(g, s.name, { mode: 'grow', count: 3, unit: u, plus: [c[1] - c[0], c[2] - c[1]] }),
    why: g === 'stairs' ? undefined : whySquare(s),
  });
  /* 形を見る */
  if (g === 'stairs') {
    b.group({
      label: '長方形にして数える',
      goal: '数えやすい形に変える',
      desc: '同じ階段を逆さにして合わせると、長方形になる',
      quiz: choose('階段の数を、かけ算で数えるには、どうする？', '同じ階段を逆さにして合わせ、長方形にする', [
        ['たて×横で、そのまま計算する', '階段は長方形ではないよ。右下だけがうまっているね'],
        ['1段ずつ、ぜんぶたしていく', '番号が大きいと、たし算が長くなるよ。かけ算が使える形にできないかな'],
      ]),
    });
    b.step([eq('"3番目"', '1+2+3')], { label: '階段を2つ用意する', desc: '3番目の階段と、同じ階段を逆さにしたもの', fig: pair(3, 0), fresh: true });
    b.step([eq('"2つ分"', '3×4')], { label: '合わせて長方形にする', desc: '合わせると、たて $3$、横 $4$ の長方形になる', fig: pair(3, 1, ['3', '4']), fresh: true, ms: 1200, why: whyPair() });
    b.step([eq('"3番目"', '3×4÷2')], { label: '2でわる', desc: '階段は1つ分だから、$2$ でわる。$12÷2=6$ で、数えた数と合う', fresh: true });
  } else {
    const L = (i: number): Line => eq(th(i), mul(g, i));
    b.group({
      label: 'たて×横で表す',
      goal: '番号と、たて・横の個数をくらべる',
      desc: g === 'full' ? 'たても横も、番号と同じ個数' : 'たては番号と同じ、横は番号より 1 多い',
      quiz: chooseVal(`3番目の $${c[2]}$ ${u}は、たて×横でどう書ける？`, `$${mul(g, 3)}$`, [
        [g === 'full' ? '$3×2$' : '$3×3$', '図の、たてと横の個数を数えてみよう'],
        [g === 'full' ? '$3+3$' : '$3+4$', 'たてと横は、かけ算かな、たし算かな'],
        [g === 'full' ? '$3×4$' : '$4×4$', '図の、たてと横の個数を数えてみよう'],
      ]),
    });
    b.step([L(1), L(2)], { label: '1番目・2番目', desc: g === 'full' ? '1番目は $1×1$、2番目は $2×2$' : '1番目は $1×2$、2番目は $2×3$', fig: rows(g, 2, ['2', g === 'full' ? '2' : '3']), fresh: true });
    b.step([L(1), L(2), L(3)], { label: '3番目', desc: g === 'full' ? '3番目は $3×3$。たても横も、番号と同じ' : '3番目は $3×4$。たては番号と同じで、横は 1 多い', fig: rows(g, 3, ['3', g === 'full' ? '3' : '4']) });
  }
  /* n 番目 */
  const f = sqMx(g);
  const first = g === 'full' ? 'n×n' : g === 'rect' ? 'n×(n+1)' : 'n×(n+1)÷2';
  b.group({
    label: 'n番目の式にする',
    goal: '番号を n にして、1つの式で表す',
    desc: `番号の所を $n$ にすると、$${f}$`,
    quiz: chooseVal(`$n$ 番目の${s.what}の数を表す式は？`, `$${f}$`, [
      g === 'full' ? ['$2n$', '$n×n$ と $n×2$ は、同じかな。$n=3$ を入れて確かめよう'] : ['$n^2$', '横は、たてより 1 多いよ。$n=1$ を入れて確かめよう'],
      g === 'stairs' ? ['$n(n+1)$', 'それは、階段2つ分だよ'] : ['$n(n-1)$', '$n=1$ を入れて、1番目と合うか確かめよう'],
      g === 'full' ? ['$4n$', '周りだけでなく、中の石も数えよう'] : ['$2n+1$', 'たてと横は、かけ算だったね'],
    ]),
  });
  b.step([eq('n番目', first)], {
    label: '番号を n にする',
    desc: g === 'full' ? 'たて $n$ 個、横 $n$ 個' : g === 'rect' ? 'たて $n$ 個、横 $(n+1)$ 個' : 'たて $n$ 枚、横 $(n+1)$ 枚の長方形の、半分',
    fig: g === 'stairs' ? pair(5, 1, ['n', 'n+1']) : rows(g, 5, ['n', g === 'full' ? 'n' : 'n+1']),
    fresh: true,
    why:
      g === 'full'
        ? why('n×n を n² と書くのは、なぜ？', '**同じ数を2回かけた**しるしが、右上の小さい $2$ だから。$n×2$ とは、ちがう。', [
            { lines: [eq('3^2', '3×3=9'), eq('3×2', '3+3=6')], note: '$n=3$ で、くらべてみよう' },
            { fig: rows('full', 3, ['3', '3']) },
          ])
        : why('横を n＋1 と書けるのは、なぜ？', '番号とくらべると、横は**いつも 1 多い**から。番号が $n$ なら、横は $n+1$。', [
            { lines: [ctr('1"番目 → 横 "2'), ctr('2"番目 → 横 "3'), ctr('3"番目 → 横 "4')] },
            { fig: g === 'stairs' ? pair(4, 1, ['4', '5']) : rows('rect', 4, ['4', '5']), note: '4番目でも、横は 5' },
          ]),
  });
  b.step([eq('n番目', f)], { label: '式をととのえる', desc: g === 'full' ? '$n×n$ は、$n^2$（$n$ の2乗）と書く' : g === 'rect' ? 'かけ算の記号 $×$ は省く' : '$×$ は省き、$÷2$ は分数の形で書く' });

  if (!rev) {
    const n = o.n!,
      v = countOf(g, n);
    b.group({
      label: `${n}番目を求める`,
      goal: `できた式の n に、${n} を入れる`,
      desc: `$n$ に $${n}$ を入れると、$${v}$ ${u}`,
      quiz: askNum(`${thT(n)}の${s.what}は、${s.how}？`, v, u, [
        g === 'full' ? [n * 2, '$n^2$ は $n×n$。$n×2$ ではないよ'] : [n * n, '横の数は、たてと同じかな'],
        g === 'stairs' ? [n * (n + 1), 'それは、階段2つ分だよ'] : [n * (n - 1), 'たてと横の数を、もう一度見よう'],
        g === 'full' ? [n * 4, '中の石も、ぜんぶ数えよう'] : [2 * n + 1, 'たてと横は、かけ算だったね'],
      ]),
    });
    b.step([eq(th(n), g === 'full' ? `#b{${n}}×#b{${n}}` : g === 'rect' ? `#b{${n}}×(#b{${n}}+1)` : `#b{${n}}×(#b{${n}}+1)÷2`)], { label: `n に ${n} を入れる`, desc: `$n$ が2つあるので、両方に $${n}$ を入れる`, fresh: true, why: whyPut(f, n, s.what) });
    if (g !== 'full') b.step([eq(th(n), g === 'rect' ? `${n}×${n + 1}` : `${n * (n + 1)}÷2`)], { label: g === 'rect' ? 'かっこの中を計算する' : 'かけ算をする', desc: g === 'rect' ? `$${n}+1=${n + 1}$` : `$${n}×${n + 1}=${n * (n + 1)}$` });
    b.step([eq(th(n), `${v}`)], { label: '答えを出す', desc: `${thT(n)}は $${v}$ ${u}` });
    return b.done({
      answer: `$n$ 番目 $${f}$ ${u}\n${thT(n)} $${v}$ ${u}`,
      check: `$n=1$ なら $${c[0]}$、$n=2$ なら $${c[1]}$、$n=3$ なら $${c[2]}$。図を数えた数と、ぜんぶ合う！`,
      doneGoal: 'n番目の式ができた！',
    });
  }
  return finishRev(b, g, o.T!);
}

/** 逆：同じ数（1つちがいの数）を2回かけて T になるものをさがす */
function finishRev(b: Builder, g: SqGeo, T: number): KitSolution {
  const s = SQ[g],
    u = s.unit,
    next = g !== 'full',
    f = sqMx(g);
  const T2 = g === 'stairs' ? T * 2 : T;
  const left = next ? 'n(n+1)' : 'n^2';
  b.add([eq(f, `${T}`)], {
    label: '式を立てる',
    goal: `n番目が ${T}${u} になる、という式を作る`,
    desc: `$n$ 番目は $${f}$ ${u}。それが $${T}$ ${u}になる`,
    fresh: true,
    quiz: chooseVal(`$${T}$ ${u}になる番号を求める式は？`, `$${f}=${T}$`, [
      [g === 'full' ? `$2n=${T}$` : g === 'rect' ? `$n^2=${T}$` : `$n(n+1)=${T}$`, `$n$ 番目の式は $${f}$ だったね`],
      [`$n=${g === 'full' ? `${T}^2` : g === 'rect' ? `${T}(${T}+1)` : `[${T}(${T}+1)/2]`}$`, `それは「$${T}$ 番目」を求める式だよ。$${T}$ は、番号かな`],
      [`$${g === 'full' ? '4n' : '2n+1'}=${T}$`, g === 'full' ? '周りだけでなく、中の石も数えるよ' : 'たてと横は、かけ算だったね'],
    ]),
  });
  if (g === 'stairs')
    b.add([eq(left, `${T2}`)], {
      label: '両辺に 2 をかける',
      goal: '長方形（階段2つ分）の数にもどす',
      desc: `階段2つ分の長方形なら、$${T}×2=${T2}$ 枚`,
      why: whyPair(),
      fig: pair(5, 1, ['n', 'n+1']),
    });
  const r = findPair(T2, next);
  const g2 = (x: number): number => x * (next ? x + 1 : x);
  const tr = (x: number, hit = false): Line => ctr(`${hit ? `#b{${x}}` : x}×${next ? x + 1 : x}=${g2(x)}`);
  const say = next ? '1つちがいの2つの数' : '同じ数';
  const list = r.n !== null ? [r.lo - 2, r.lo - 1, r.lo].filter((x) => x > 0) : [r.lo - 1, r.lo, r.lo + 1].filter((x) => x > 0);
  b.group({
    label: next ? 'かけて合う2つをさがす' : '2回かけて合う数をさがす',
    goal: next ? `となりどうしの2つの数をかけて、${T2} になるものをさがす` : `同じ数を2回かけて、${T2} になる数をさがす`,
    desc: r.n !== null ? `$${r.n}×${next ? r.n + 1 : r.n}=${T2}$ だから、$n=${r.n}$` : `$${r.lo}$ だと $${g2(r.lo)}$、$${r.lo + 1}$ だと $${g2(r.lo + 1)}$。ちょうど $${T2}$ になる数は無い`,
    quiz:
      r.n !== null
        ? askNum(`$${left}=${T2}$ のとき、$n$ は？`, r.n, '', [
            [T2 % 2 === 0 ? T2 / 2 : r.n + 2, next ? '1つちがいの2つの数をかけて、確かめよう' : '$n^2$ は $n×n$。$2$ でわるのではないよ'],
            [r.n + 1, `$${r.n + 1}×${next ? r.n + 2 : r.n + 1}$ を計算して、くらべてみよう`],
            [r.n - 1, `$${r.n - 1}×${next ? r.n : r.n - 1}$ を計算して、くらべてみよう`],
          ])
        : [{ q: `${say}をかけて、ちょうど $${T2}$ になる？`, ok: 'ならない', ng: [{ a: 'なる', why: `$${r.lo}×${next ? r.lo + 1 : r.lo}$ と、$${r.lo + 1}×${next ? r.lo + 2 : r.lo + 1}$ を計算してみよう` }] }],
  });
  list.forEach((x, i) =>
    b.step(
      list.slice(0, i + 1).map((y) => tr(y, y === r.n)),
      {
        label: `n に ${x} を入れてみる`,
        desc: g2(x) === T2 ? `ちょうど $${T2}$ になった！ $n=${x}$` : g2(x) < T2 ? `$${g2(x)}$ は、$${T2}$ より小さい` : `$${g2(x)}$ は、$${T2}$ をこえた`,
        ...(i === 0
          ? {
              fresh: true,
              why: why(
                'どのあたりから、さがせばいいの？',
                '**きりのよい数**で見当をつける。$10×10=100$、$20×20=400$ とくらべると、どのあたりか分かる。',
                [
                  { lines: [10, 20, 30, 40, 50].filter((k) => k * k <= T2 * 2 || k === 10).slice(-3).map((k) => ctr(`${k}×${k}=${k * k}`)), note: `$${T2}$ が、どこに入るかを見よう` },
                  { text: `一の位も、手がかりになる。$${T2}$ の一の位は $${T2 % 10}$。${next ? '1つちがいの数をかけて' : '2回かけて'}、一の位が $${T2 % 10}$ になる数だけを、試せばよい。` },
                ],
              ),
            }
          : {}),
      },
    ),
  );
  if (r.n !== null)
    return b.done({
      answer: `${thT(r.n)}`,
      check: g === 'full' ? `$${r.n}^2=${r.n}×${r.n}=${T}$。${s.what} $${T}$ ${u}で、1辺 $${r.n}$ ${u}の正方形ができる` : g === 'rect' ? `たて $${r.n}$ 個、横 $${r.n + 1}$ 個で、$${r.n}×${r.n + 1}=${T}$ 個` : `$${r.n}×${r.n + 1}÷2=${T}$。階段が $${r.n}$ 段のとき、ちょうど $${T}$ 枚`,
      doneGoal: '番号が求められた！',
    });
  return b.done({
    answer: `ちょうど $${T}$ ${u}になる番号は、ない`,
    check: `${thT(r.lo)}は $${countOf(g, r.lo)}$ ${u}、${thT(r.lo + 1)}は $${countOf(g, r.lo + 1)}$ ${u}。$${T}$ ${u}は、そのあいだ`,
    doneGoal: '作れないことがわかった！',
  });
}
