/* 数の表：1段に k 個ずつならべた表（tbl・tblr）と、段が進むと2個ずつふえる三角の表（pyr）。 */
import { choose, why } from '../../kit/build.ts';
import { ctr, eq } from '../../kit/line.ts';
import type { KitSolution, Why } from '../../kit/theme.ts';
import { at, boxAt as box, paper, PW } from '../../figure/chart.ts';
import { txt, type El, type Scene } from '../../figure/scene.ts';
import type { Pen } from '../../math/m.ts';
import { chooseVal, lin, steps } from './base.ts';

const dan = (n: number | string): string => `${n}段目`;
const danT = (n: number | string): string => `$${n}$ 段目`;

/** 1段に k 個ずつの表。色をつけるますを pick で決める */
export function tblFig(k: number, o: { pick?: (r: number, c: number) => Pen | null; hot?: (r: number, c: number) => boolean; rows?: number; tail?: string; from?: number } = {}): Scene {
  /** いちばん上にかく段（大きい番号の所だけを、ぬき出して見せるとき） */
  const st = (o.from ?? 1) - 1;
  const R = o.rows ?? 4;
  const x0 = 56,
    cw = Math.min(42, (PW - x0 - 4) / k),
    rh = 30;
  const els: El[] = [];
  for (let i = 1; i <= R; i++) {
    const y = 4 + (i - 1) * rh,
      r = st + i;
    els.push(txt(`r${r}`, at(25, y + rh / 2), dan(r), { size: 13, pen: 'g' }));
    for (let c = 1; c <= k; c++) {
      const p = o.pick?.(r, c) ?? null;
      els.push(box(`b${r}-${c}`, x0 + (c - 1) * cw + 1, y + 1, cw - 2, rh - 2, { fill: p ? 0.25 : 0.04, w: 1.2, ...(p ? { pen: p } : { pen: 'g' }), ...(o.hot?.(r, c) ? { hot: true } : {}) }));
      els.push(txt(`t${r}-${c}`, at(x0 + (c - 0.5) * cw, y + rh / 2), `${(r - 1) * k + c}`, { size: cw < 30 ? 13 : 15, ...(p ? { pen: p, bold: true } : {}) }));
    }
  }
  els.push(txt('dots', at(x0 + (cw * k) / 2, 4 + R * rh + 10), o.tail ?? '"…"', { size: 14, pen: 'g' }));
  return paper(els, 4 + R * rh + 22, `1段に ${k} 個ずつ、1から順に数をならべた表`);
}
/** r 段目のあたりだけをぬき出した表。数の字がますに入らないほど大きいときは、かかない */
function near(k: number, r: number, pick: (q: number, c: number) => Pen | null, hot?: (q: number, c: number) => boolean): { fig?: Scene } {
  const from = Math.max(1, r - 2);
  const cw = Math.min(42, (PW - 60) / k);
  return `${k * (from + 3)}`.length * 8.4 + 3 > cw || r > 900 ? {} : { fig: tblFig(k, { from, pick, ...(hot ? { hot } : {}) }) };
}

const ordC = (k: number, c: number): string => (c === k ? '右はし' : c === 1 ? '左はし' : `左から $${c}$ 番目`);

export function solveTbl(k: number, r: number, c: number): KitSolution {
  const b = steps();
  const f = lin(k, c - k);
  const v = k * (r - 1) + c;
  const oc = ordC(k, c);
  const isC = (x: number) => (_: number, q: number): Pen | null => (q === x ? 'b' : null);
  const ex = (n: number): number => k * (n - 1) + c;
  b.start([], { label: '問題の表', desc: `1段に $${k}$ 個ずつ。段が1つ進むと、同じ列の数は $${k}$ 大きくなる`, goal: `n段目の数を式にして、${r}段目の数を求める`, fig: tblFig(k) });
  b.add([eq('"1つ前の段まで"', `#c{${k}(n-1)}"個"`)], {
    label: '前の段までを数える',
    goal: 'n段目の前に、いくつの数がならんでいるかを見る',
    desc: `$n$ 段目の前には、段が $(n-1)$ ある。だから #c{$${k}(n-1)$ 個}の数がならんでいる`,
    fresh: true,
    fig: tblFig(k, { pick: (q) => (q < 3 ? 'c' : null) }),
    quiz: chooseVal('$n$ 段目の前までに、数は何個ならんでいる？', `$${k}(n-1)$ 個`, [
      [`$${k}n$ 個`, '$n$ 段目も入れてしまっているよ。その前までだね'],
      [`$${k}+(n-1)$ 個`, `1段に $${k}$ 個ずつ。段の数だけ、かけ算しよう`],
      [`$${k}(n+1)$ 個`, '$n$ 段目の前には、段がいくつあるかな'],
    ]),
    why: why('なぜ、n ではなく (n−1) なの？', '$n$ 段目の**前**にある段だけを数えたいから。3段目の前には2段、4段目の前には3段ある。', [
      { play: [tblFig(k, { pick: (q) => (q < 2 ? 'c' : null) }), tblFig(k, { pick: (q) => (q < 3 ? 'c' : null) }), tblFig(k, { pick: (q) => (q < 4 ? 'c' : null) })], note: '2段目の前は1段、3段目の前は2段、4段目の前は3段', ms: 1000 },
      { lines: [eq('"3段目の前まで"', `${k}×(3-1)=${2 * k}`)], note: `表の2段目の右はしは、たしかに $${2 * k}$` },
    ]),
  });
  b.group({
    label: 'n段目の数を式にする',
    goal: `そこから、${c === 1 ? '1つ' : `${c}つ`}進んだ数を求める`,
    desc: `$${k}(n-1)$ から、#b{$${c}$ つ進んだ数}。計算すると $${f}$`,
    quiz: chooseVal(`$n$ 段目の、${oc}の数は？`, `$${f}$`, [
      [`$${lin(k, c)}$`, '$n=1$ を入れて、1段目の数と合うか確かめよう'],
      c !== k && [`$${lin(k, 0)}$`, 'それは、右はしの数だよ'],
      [`$n+${k}$`, `$${k}$ ずつ増えるのは、$n$ の何倍かな`],
      c === k && [`$${lin(k, -1)}$`, '$n=1$ を入れて、1段目の数と合うか確かめよう'],
    ]),
  });
  b.step([eq('n段目', `#c{${k}(n-1)}+#b{${c}}`)], { label: `${c} つ進む`, desc: `前の段までの $${k}(n-1)$ 個の次から数えて、$${c}$ つめ`, fresh: true, fig: tblFig(k, { pick: (q, z) => (q < 3 ? 'c' : q === 3 && z <= c ? 'b' : null), hot: (q, z) => q === 3 && z === c }) });
  b.step([eq('n段目', `${k}n-${k}+${c}`)], { label: 'かっこをはずす', desc: `$${k}×n$ と、$${k}×(-1)$` });
  b.step([eq('n段目', f)], {
    label: '式をまとめる',
    desc: c === k ? `$-${k}+${c}=0$。右はしは、いつも $${k}$ の倍数` : `$-${k}+${c}=${c - k}$`,
    fig: tblFig(k, { pick: isC(c) }),
    why: why('この式で、合っているのかな？', `$n=1$、$2$、$3$ を入れて、表の#b{色のついた列}と同じになるか見れば、確かめられる。`, [
      { fig: tblFig(k, { pick: isC(c) }) },
      { lines: [1, 2, 3].map((n) => eq(dan(n), `${k}×${n}${c - k ? `-${k - c}` : ''}=${ex(n)}`)) },
    ]),
  });
  b.group({
    label: `${r}段目の数を求める`,
    goal: `できた式の n に、${r} を入れる`,
    desc: `$n$ に $${r}$ を入れると、$${v}$`,
    quiz: chooseVal(`${danT(r)}の、${oc}の数は？`, `$${v}$`, [
      [`$${k * r + c}$`, `${danT(r)}の前には、段がいくつあるかな`],
      c !== k && [`$${k * r}$`, 'それは、右はしの数だよ'],
      [`$${v - k}$`, 'それは、1つ上の段の数だよ'],
      [`$${v - 1}$`, 'もう一度、ていねいに計算しよう'],
    ]),
  });
  b.step([eq(dan(r), `${k}×#b{${r}}${c - k ? `-${k - c}` : ''}`)], { label: `n に ${r} を入れる`, desc: `$${lin(k, 0)}$ は $${k}×n$ のこと。$×$ をもどして書く`, fresh: true, why: why(`n に ${r} を入れるのは、なぜ？`, '$n$ は「何段目か」を入れる場所。式ができれば、**どの段でも、入れて計算するだけ**で答えが出る。', [{ lines: [eq('n段目', f), eq(dan(r), `${k}×#b{${r}}${c - k ? `-${k - c}` : ''}`)], note: '$n$ の所だけが変わる' }, { text: `表を $${r}$ 段目までかかなくても、1回の計算でわかる。` }]) });
  if (c !== k) b.step([eq(dan(r), `${k * r}-${k - c}`)], { label: 'かけ算をする', desc: `$${k}×${r}=${k * r}$` });
  b.step([eq(dan(r), `${v}`)], { label: '答えを出す', desc: `${danT(r)}の${oc}は $${v}$`, ...near(k, r, (q, x) => (q === r && x === c ? 'b' : null), (q, x) => q === r && x === c) });
  return b.done({
    answer: `$n$ 段目 $${f}$\n${danT(r)} $${v}$`,
    check: c === k ? `$${v}÷${k}=${r}$ でわり切れる。ちょうど $${r}$ 段分の、さいごの数` : `$${v}÷${k}=${r - 1}$ あまり $${c}$。$${r - 1}$ 段分のあと、$${c}$ つめなので、${danT(r)}の${oc}で合っている！`,
    doneGoal: 'n段目の式ができた！',
  });
}

export function solveTblr(k: number, X: number): KitSolution {
  const b = steps();
  const q = Math.floor(X / k),
    r = X % k;
  const row = r ? q + 1 : q,
    col = r || k;
  b.start([], { label: '問題の表', desc: `1段に $${k}$ 個ずつ。右はしの数に注目しよう`, goal: `${X} が、何段目の左から何番目かを求める`, fig: tblFig(k) });
  b.add([ctr(`${k}, ${2 * k}, ${3 * k}, ${4 * k}, "…"`)], {
    label: '右はしの数を見る',
    goal: '目じるしになる数を見つける',
    desc: `右はしの数は、いつも #b{$${k}$ の倍数}。$n$ 段目の右はしは $${k}n$`,
    fresh: true,
    fig: tblFig(k, { pick: (_, c) => (c === k ? 'b' : null) }),
    quiz: chooseVal('$n$ 段目の、右はしの数は？', `$${k}n$`, [
      [`$${k}(n-1)$`, 'それは、1つ上の段の右はしだよ'],
      [`$n+${k}$`, `1段目は $${k}$、2段目は $${2 * k}$。何倍かな`],
      [`$${k}n+1$`, 'それは、次の段のはじめの数だよ'],
    ]),
    why: why('右はしが、いつも倍数になるのは？', `1段ごとに、ちょうど $${k}$ 個ずつならべているから。右はしまで来ると、**$${k}$ 個のまとまりが、段の数だけ**そろう。`, [{ fig: tblFig(k, { pick: (_, c) => (c === k ? 'b' : null) }) }, { lines: [1, 2, 3].map((n) => eq(dan(n), `${k}×${n}=${k * n}`)) }]),
  });
  b.add([ctr(`${X}÷${k}=${q}${r ? `"あまり"${r}` : ''}`)], {
    label: `${k} でわる`,
    goal: `${X} の中に、${k} 個のまとまりが何段分あるかを調べる`,
    desc: r ? `$${q}$ 段分をならべおわって、あと $${r}$ 個` : `わり切れるので、ちょうど $${q}$ 段分`,
    fresh: true,
    ...near(k, row, (y, c) => (y <= q ? 'c' : y === row && c <= r ? 'b' : null)),
    quiz: choose(`$${X}$ は、何段目にある？`, danT(row), [
      r ? [danT(q), `${danT(q)}の右はしは $${k * q}$。$${X}$ は、それより大きいかな、小さいかな`] : [danT(q + 1), `${danT(q)}の右はしは、いくつかな`],
      [danT(row + 1), `${danT(row)}の右はしは $${k * row}$。$${X}$ は、もう出てきているかな`],
      row > 2 ? [danT(row - 2), `${danT(row - 2)}の右はしは $${k * (row - 2)}$。もっと下の段だよ`] : null,
    ]),
    why: why('わり算で、段が分かるのは、なぜ？', `$${k}$ 個ならべるごとに、次の段に進むから。**商は「うまった段の数」、あまりは「次の段で進んだ数」**になる。`, [
      { fig: tblFig(k, { pick: (y) => (y < 3 ? 'c' : y === 3 ? 'b' : null) }), note: `たとえば $${2 * k + 1}÷${k}=2$ あまり $1$。#c{2段}がうまって、#b{3段目}の1つめ` },
    ], 'あまりが 0 のときは、次の段ではなく、その段の右はし。'),
  });
  b.add([eq('"場所"', `"${row}段目の、${r ? `左から${col}番目` : '右はし'}"`)], {
    label: '場所を決める',
    goal: '商とあまりから、段と順番を読む',
    desc: r ? `うまった $${q}$ 段の次の、${danT(row)}。その、左から $${r}$ 番目` : `${danT(q)}の、さいごの数。左から $${k}$ 番目（右はし）`,
    fresh: true,
    ...near(k, row, (y, c) => (y === row && c === col ? 'b' : null), (y, c) => y === row && c === col),
    quiz: choose(`$${X}$ は、その段の、左から何番目？`, `$${col}$ 番目`, [
      r ? [`$${r + 1 <= k ? r + 1 : r - 1}$ 番目`, `$${k * q}$ の次の数が、左から1番目だよ`] : ['$1$ 番目', 'わり切れるのは、段がちょうど終わった所だよ'],
      r && r !== k - r ? [`$${k - r}$ 番目`, 'それは、のこりの数だね。左から数えよう'] : null,
      [`$${col > 2 ? col - 2 : col + 2}$ 番目`, '段のはじめの数から、順に数えてみよう'],
    ]),
  });
  const first = k * (row - 1) + 1;
  return b.done({
    answer: `${danT(row)}の、左から $${col}$ 番目${r ? '' : '（右はし）'}`,
    check: `${danT(row)}は $${first}$ から $${k * row}$ まで。$${first}$ から数えて $${col}$ 番目は、$${k}×${row - 1}+${col}=${X}$。合っている！`,
    doneGoal: '場所がわかった！',
  });
}

/* ---- 三角の表 ---- */

export type PyrAsk = 'r' | 'l' | 'cnt' | 'mid';
export function pyrFig(o: { pick?: (r: number, i: number) => Pen | null; tag?: (r: number) => string; rows?: number } = {}): Scene {
  const R = o.rows ?? 4;
  const cw = 32,
    rh = 32,
    cx = 164;
  const els: El[] = [];
  for (let r = 1; r <= R; r++) {
    const m = 2 * r - 1,
      y = 4 + (r - 1) * rh;
    els.push(txt(`r${r}`, at(22, y + rh / 2), dan(r), { size: 13, pen: 'g' }));
    for (let i = 1; i <= m; i++) {
      const p = o.pick?.(r, i) ?? null;
      const x = cx + (i - r - 0.5) * cw;
      els.push(box(`b${r}-${i}`, x + 1, y + 1, cw - 2, rh - 2, { fill: p ? 0.25 : 0.04, w: 1.2, pen: p ?? 'g' }));
      els.push(txt(`t${r}-${i}`, at(x + cw / 2, y + rh / 2), `${(r - 1) ** 2 + i}`, { size: 15, ...(p ? { pen: p, bold: true } : {}) }));
    }
    if (o.tag) els.push(txt(`g${r}`, at(303, y + rh / 2), o.tag(r), { size: 14, bold: true, pen: 'b' }));
  }
  els.push(txt('dots', at(cx, 4 + R * rh + 9), '"…"', { size: 14, pen: 'g' }));
  return paper(els, 4 + R * rh + 20, '1段目に1、2段目に2から4、3段目に5から9と、三角の形に数をならべた表');
}
/** 大きい段だけをぬき出した図。st 0：まだ「？」、1：手がかりの数が分かった、2：答えも分かった */
function pyrRow(a: PyrAsk, n: number, st: 0 | 1 | 2): Scene {
  const els: El[] = [];
  const rh = 34,
    L = 78,
    W = 214,
    cw = 54;
  const row = (r: number, y: number, inset: number, cells: { l?: string; m?: string; r?: string; pl?: Pen; pm?: Pen; pr?: Pen }): void => {
    const x0 = L + inset,
      w = W - 2 * inset;
    els.push(txt(`n${r}`, at(32, y + rh / 2), dan(r), { size: 14, pen: 'g' }), box(`o${r}`, x0, y, w, rh, { fill: 0.03, w: 1.2, pen: 'g' }));
    const put = (id: string, x: number, t?: string, p?: Pen): void => {
      if (t) els.push(box(`${id}${r}`, x, y, cw, rh, { fill: 0.25, w: 1.3, ...(p ? { pen: p } : {}) }), txt(`${id}t${r}`, at(x + cw / 2, y + rh / 2), t, { size: 15, bold: true, ...(p ? { pen: p } : {}) }));
      else els.push(txt(`${id}e${r}`, at(x + cw / 2, y + rh / 2), '"…"', { size: 14, pen: 'g' }));
    };
    put('l', x0, cells.l, cells.pl);
    if (a === 'mid') put('m', x0 + (w - cw) / 2, cells.m, cells.pm);
    put('r', x0 + w - cw, cells.r, cells.pr);
  };
  const q = '"?"';
  const ans = st === 2 ? `${pyrVal(a, n)}` : q;
  if (a === 'l') row(n - 1, 10, 22, { r: st ? `${(n - 1) ** 2}` : q, pr: 'c' });
  const y = a === 'l' ? 46 : 28;
  if (a === 'cnt') {
    els.push(txt('c', at(L + W / 2, 14), st === 2 ? `${pyrVal(a, n)}"個"` : '"?個"', { size: 16, bold: true, pen: 'b' }));
    row(n, y, 0, {});
  } else row(n, y, 0, a === 'l' ? { l: ans, pl: 'b' } : a === 'mid' ? { m: ans, pm: 'b', r: st ? `${n * n}` : q, pr: 'c' } : { r: ans, pr: 'b' });
  return paper(els, 90, `${a === 'l' ? `${n - 1}段目と` : ''}${n}段目だけをぬき出した図`);
}
const PN: Record<PyrAsk, string> = { r: '右はしの数', l: '左はしの数', cnt: '数の個数', mid: 'まん中の数' };
export const pyrMx = (a: PyrAsk): string => ({ r: 'n^2', l: '(n-1)^2+1', cnt: '2n-1', mid: 'n^2-n+1' })[a];
export const pyrVal = (a: PyrAsk, n: number): number => ({ r: n * n, l: (n - 1) ** 2 + 1, cnt: 2 * n - 1, mid: n * n - n + 1 })[a];
const whySq = (): Why => {
  const sq = (k: number): Scene => {
    const U = 26,
      x0 = (PW - 4 * U) / 2;
    const els: El[] = [];
    for (let r = 1; r <= k; r++)
      for (let c = 1; c <= k; c++) {
        const L = Math.max(r, c);
        els.push(box(`d${r}-${c}`, x0 + (c - 1) * U, 8 + (r - 1) * U, U - 2, U - 2, { pen: (['a', 'b', 'c', 'd'] as const)[L - 1], fill: 0.45, w: 1.2 }));
      }
    return paper(els, 4 * U + 16, `1段目から${k}段目までの数の個数を、正方形にならべた図`);
  };
  return why('右はしが、同じ数を2回かけた数になるのは？', '1段の個数は $1$、$3$、$5$、$7$、…。これを順に、L字の形にならべていくと、**ちょうど正方形**になるから。', [
    { play: [sq(1), sq(2), sq(3), sq(4)], note: '#a{1段目 1個}、#b{2段目 3個}、#c{3段目 5個}、#d{4段目 7個}', ms: 900 },
    { lines: [eq('1+3+5', '3×3=9'), eq('1+3+5+7', '4×4=16')], note: '右はしの数は、そこまでの個数と同じ' },
  ]);
};
export function solvePyr(n: number, a: PyrAsk): KitSolution {
  const b = steps();
  const f = pyrMx(a),
    v = pyrVal(a, n);
  b.start([], { label: '問題の表', desc: '段が1つ進むと、数の個数が 2 個ずつ増えていく', goal: `n段目の${PN[a]}を式にして、${n}段目を求める`, fig: pyrFig() });
  const R = (r: number, i: number): Pen | null => (i === 2 * r - 1 ? 'b' : null);
  if (a === 'cnt') {
    b.add([ctr('1, 3, 5, 7, "…"')], {
      label: '1段ずつ数える',
      goal: 'はじめの4段で、個数の増え方を見る',
      desc: '$1$ 個、$3$ 個、$5$ 個、$7$ 個。$2$ 個ずつ増えている',
      fresh: true,
      fig: pyrFig({ pick: (r, i) => (r > 1 && (i === 1 || i === 2 * r - 1) ? 'b' : null), tag: (r) => `${2 * r - 1}"個"` }),
      why: why('いつも 2 個ずつ増えるのは？', '下の段は、上の段の**左右に 1 個ずつ**つけ足した形だから。', [{ fig: pyrFig({ pick: (r, i) => (r > 1 && (i === 1 || i === 2 * r - 1) ? 'b' : null) }), note: '#b{橙}が、つけ足した 2 個' }]),
      quiz: chooseVal('4段目に、数は何個ある？', '$7$ 個', [['$8$ 個', '図の4段目を、1個ずつ数えてみよう'], ['$16$ 個', 'それは、4段目の右はしの数だよ。個数を数えよう'], ['$6$ 個', '図の4段目を、1個ずつ数えてみよう']]),
    });
    b.group({
      label: 'n段目の個数を式にする',
      goal: '1段目の 1 個に、増える分をたす',
      desc: '1段目の $1$ 個に、$2$ 個を $(n-1)$ 回たす',
      quiz: chooseVal('$n$ 段目の個数を表す式は？', '$2n-1$', [['$2n$', '$n=1$ を入れて、1段目と合うか確かめよう'], ['$2n+1$', '$n=1$ を入れて、1段目と合うか確かめよう'], ['$n+2$', '$2$ 個ずつ増えるのは、$n$ の何倍かな']]),
    });
    b.step([eq('n段目', '1+#b{2}(n-1)')], { label: 'n を使って表す', desc: '2段目で1回、3段目で2回。$n$ 段目なら $(n-1)$ 回増えている', fresh: true, why: why('なぜ、n ではなく (n−1) 回なの？', '**1段目には、増える分がまだ無い**から。', [{ lines: [eq(dan(1), '1'), eq(dan(2), '1+#b{2}'), eq(dan(3), '1+#b{2}+#b{2}'), eq(dan(4), '1+#b{2}+#b{2}+#b{2}')], note: '4段目では、2 を 3 回たしている' }]) });
    b.step([eq('n段目', '1+2n-2')], { label: 'かっこをはずす', desc: '$2×n$ と、$2×(-1)$' });
    b.step([eq('n段目', '2n-1')], { label: '式をまとめる', desc: '$1-2=-1$' });
  } else {
    b.add([ctr('1, 4, 9, 16, "…"')], {
      label: '右はしの数を見る',
      goal: '目じるしになる数を見つける',
      desc: '右はしは $1$、$4$、$9$、$16$。$1×1$、$2×2$、$3×3$、$4×4$ になっている',
      fresh: true,
      fig: pyrFig({ pick: R, tag: (r) => `${r}×${r}` }),
      quiz: chooseVal('$n$ 段目の、右はしの数は？', '$n^2$', [['$2n$', '3段目の右はしは $9$。$n=3$ を入れて確かめよう'], ['$3n$', '3段目では合うけれど、4段目はどうかな'], ['$4n$', '$n=1$ を入れて、1段目と合うか確かめよう']]),
      why: whySq(),
    });
    b.add([eq('"右はし"', 'n×n=n^2')], { label: 'n段目の右はしの式', goal: '段の番号と、右はしの数をつなげる', desc: '$n$ 段目の右はしは、$n$ を2回かけた数。$n^2$ と書く', fresh: true, why: why('n² と書くのは、なぜ？', '**同じ数を2回かけた**しるしが、右上の小さい $2$。$n×2$ とは、ちがう。', [{ lines: [eq('4^2', '4×4=16'), eq('4×2', '4+4=8')], note: '4段目の右はしは $16$。$4^2$ のほうが合う' }]) });
    if (a === 'l') {
      b.group({
        label: '左はしの数を式にする',
        goal: '1つ上の段の、右はしとつなげる',
        desc: '左はしは、1つ上の段の右はしの、次の数',
        quiz: chooseVal('$n$ 段目の左はしの数は？', '$(n-1)^2+1$', [['$n^2+1$', 'それは、1つ下の段の左はしだよ'], ['$(n-1)^2$', 'それは、1つ上の段の右はしの数だよ'], ['$n^2-1$', '3段目の左はしは $5$。$n=3$ を入れて確かめよう']]),
      });
      b.step([eq('"1つ上の右はし"', '(n-1)^2')], { label: '1つ上の右はし', desc: '1つ上は $(n-1)$ 段目。その右はしは、$(n-1)$ を2回かけた数', fresh: true, fig: pyrFig({ pick: (r, i) => (r === 3 && i === 5 ? 'c' : r === 4 && i === 1 ? 'b' : null) }) });
      b.step([eq('"左はし"', '(n-1)^2+#b{1}')], { label: '次の数にする', desc: '数は順にならんでいるので、右はしの次が、下の段の左はし。$1$ をたす', fresh: true, why: why('上の段の右はしを使うのは、なぜ？', '左はしの $1$、$2$、$5$、$10$ だけ見ても、きまりが見えにくい。**右はしは $n^2$** と分かっているので、それを手がかりにする。', [{ fig: pyrFig({ pick: (r, i) => (i === 2 * r - 1 ? 'c' : i === 1 ? 'b' : null) }), note: '#c{緑}の次の数が、1つ下の #b{橙}' }, { lines: [eq(dan(3), '2^2+1=5'), eq(dan(4), '3^2+1=10')] }]) });
    }
    if (a === 'mid') {
      b.group({
        label: 'まん中の数を式にする',
        goal: '右はしから、いくつもどるかを見る',
        desc: '右はしから $(n-1)$ もどると、まん中の数',
        quiz: chooseVal('$n$ 段目のまん中は、右はしからいくつもどった数？', '$n-1$', [['$n$', '4段目では、$16$ から $13$ まで、いくつもどるかな'], ['$2$', '3段目は $9$ から $7$、4段目は $16$ から $13$。いつも同じかな'], ['$n+1$', '4段目では、$16$ から $13$ まで、いくつもどるかな']]),
      });
      b.step([eq('"まん中"', '#c{n^2}-#b{(n-1)}')], { label: '右はしからもどる', desc: '$n$ 段目のまん中の右には、数が $(n-1)$ 個ある', fresh: true, fig: pyrFig({ pick: (r, i) => (i === r ? 'a' : i === 2 * r - 1 ? 'c' : i > r ? 'b' : null), tag: (r) => `-${r - 1}`.replace('-0', '0') }), why: why('まん中の右に (n−1) 個あるのは、なぜ？', '段が1つ進むと、右がわは**1個ずつ**増える。1段目は $0$ 個なので、いつも段の番号より $1$ 少ない。', [{ fig: pyrFig({ pick: (r, i) => (i === r ? 'a' : i > r ? 'b' : null) }), note: '#a{青}のまん中の右に、#b{橙}が $0$ 個、$1$ 個、$2$ 個、$3$ 個' }]) });
      b.step([eq('"まん中"', 'n^2-n+1')], { label: 'かっこをはずす', desc: '$-(n-1)$ は $-n+1$。かっこの中の符号が変わる' });
    }
  }
  const put = a === 'r' ? `#b{${n}}×#b{${n}}` : a === 'l' ? `(#b{${n}}-1)^2+1` : a === 'cnt' ? `2×#b{${n}}-1` : `#b{${n}^2}-#b{${n}}+1`;
  const midL = a === 'l' ? [`${n - 1}^2+1`, `${(n - 1) ** 2}+1`] : a === 'cnt' ? [`${2 * n}-1`] : a === 'mid' ? [`${n * n}-${n}+1`] : [];
  b.group({
    label: `${n}段目を求める`,
    goal: `できた式の n に、${n} を入れる`,
    desc: `$n$ に $${n}$ を入れると、$${v}$`,
    quiz: chooseVal(`${danT(n)}の${PN[a]}は？`, `$${v}$${a === 'cnt' ? ' 個' : ''}`, [
      a === 'r' && [`$${2 * n}$`, '$n^2$ は $n×n$。$n×2$ ではないよ'],
      a === 'l' && [`$${n * n + 1}$`, 'それは、1つ下の段の左はしだよ'],
      a === 'l' && [`$${(n - 1) ** 2}$`, 'それは、1つ上の段の右はしだよ'],
      a === 'mid' && [`$${n * n - n - 1}$`, 'かっこをはずすときの、符号を見直そう'],
      a === 'mid' && [`$${n * n}$`, 'それは、右はしの数だよ'],
      a === 'cnt' && [`$${2 * n}$ 個`, 'さいごの $1$ をひくのを、わすれていないかな'],
      a === 'cnt' && [`$${n * n}$ 個`, 'それは、右はしの数だよ'],
      a !== 'cnt' && [`$${pyrVal(a, n - 1)}$`, 'それは、1つ上の段の数だよ'],
      [`$${v + 2}$${a === 'cnt' ? ' 個' : ''}`, 'もう一度、ていねいに計算しよう'],
    ]),
  });
  b.step([eq(dan(n), put)], { label: `n に ${n} を入れる`, desc: `$n$ の所に $${n}$ を入れる`, fresh: true, ...(n >= 2 ? { fig: pyrRow(a, n, 0) } : {}) });
  midL.forEach((l) => b.step([eq(dan(n), l)], { label: '計算する', desc: a === 'cnt' ? `$2×${n}=${2 * n}$` : a === 'mid' ? `$${n}^2=${n}×${n}=${n * n}$` : l.includes('^') ? `$${n}-1=${n - 1}$` : `$${n - 1}×${n - 1}=${(n - 1) ** 2}$`, ...(n >= 2 ? { fig: pyrRow(a, n, a === 'cnt' || l.includes('^') ? 0 : 1) } : {}) }));
  b.step([eq(dan(n), `${v}`)], { label: '答えを出す', desc: `${danT(n)}の${PN[a]}は $${v}$${a === 'cnt' ? ' 個' : ''}`, ...(n >= 2 ? { fig: pyrRow(a, n, 2) } : {}) });
  return b.done({
    answer: `$n$ 段目 ${a === 'cnt' ? `$(${f})$ 個` : `$${f}$`}\n${danT(n)} $${v}$${a === 'cnt' ? ' 個' : ''}`,
    check: `表の3段目と4段目で確かめると、$n=3$ で $${pyrVal(a, 3)}$、$n=4$ で $${pyrVal(a, 4)}$。表の${PN[a]}と合う！`,
    doneGoal: 'n段目の式ができた！',
  });
}
