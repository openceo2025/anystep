/* 2つのちがうものから、1つずつとる問題：2つのふくろのカード・2つのふくろの玉・硬貨とさいころ。くじを同時に2本ひく問題も、ここに置く。
 * 2つのさいころと同じで、「たての数 × よこの数」のマスの表に、全部の場合をならべる。 */
import { steps, why, type Builder } from '../../kit/build.ts';
import { ctr } from '../../kit/line.ts';
import type { Quiz, Why } from '../../kit/theme.ts';
import { rInt, rList, rOpt, vals } from '../../kit/vals.ts';
import type { El, Scene } from '../../figure/scene.ts';
import { txt } from '../../figure/scene.ts';
import { at, draw, gridFig, itemsFig, paper, PW, rowCounts, showFig, type GridDef, type Look } from './figs.ts';
import { bagT } from './k-one.ts';
import { askN, chk, cntLine, COND_ITEMS, COND_KS, COND_NOTE, condHint, condP, condT, D6, finish, kd, listT, no, ok, pEq, range, readCond, S, sumLine, viaNot, type Cond } from './base.ts';
import { growPairs, hitPairs, hitsOf, pairFig, totOf, type PairU } from './pairs.ts';

/* ================ 共通の図と手 ================ */

/** A の中身と B の中身を、上下2段にならべる */
function twoRows(a: readonly Look[], b: readonly Look[], names: [string, string], alt: string): Scene {
  const s = 32,
    els: El[] = [];
  ([a, b] as const).forEach((ls, r) => {
    const gap = Math.min(42, (PW - 86) / ls.length),
      y = 22 + r * 46;
    els.push(txt(`n${r}`, at(4, y), `"${names[r]}"`, { size: 14, anchor: 'l', bold: true }));
    ls.forEach((L, i) => els.push(...draw(`t${r}-${i}`, L, 92 + i * gap, y, Math.min(s, gap - 6))));
  });
  return paper(els, 90, alt);
}
interface Two {
  g: GridDef;
  /** 1つめ・2つめの、文の中での名前（「A のカード」など） */
  first: string;
  second: string;
  goal: string;
  /** 数えるものの単位（枚・個・通り） */
  why: Why;
}
/** 「表をつくる」：1行 → 全部のマス */
function growTwo(b: Builder, o: Two): void {
  const nr = o.g.rows.length,
    nc = o.g.cols.length,
    tot = nr * nc,
    blank = { ...o.g, hit: () => false };
  b.group({
    label: '表をつくる',
    goal: o.goal,
    desc: `表のマス1つが1通り。全部で #a{$${tot}$ 通り}`,
    quiz: askN('全部で、何通り？', tot, [
      [nr + nc, 'たすのではなく、「1つめのそれぞれに、2つめが何通りずつ」と考えよう'],
      [nc, `それは、${o.second}だけの数だよ`],
      [nr, `それは、${o.first}だけの数だよ`],
    ]),
  });
  b.step([ctr(`${nc}"（通り）"`)], { label: '1行だけ考える', desc: `${o.first}を1つ決めると、${o.second}は $${nc}$ 通り`, fig: gridFig(blank, { rows: 1 }), fresh: true });
  b.step([ctr(`${nr}×${nc}=#a{${tot}}"（通り）"`), pEq(null, S(tot))], { label: '全部の行を考える', desc: `${o.first}は $${nr}$ 通り。どの行にも $${nc}$ 通りずつ`, fig: gridFig(blank, {}), why: o.why });
}
const whyTimes = (g: GridDef, first: string, second: string): Why =>
  why(
    'なぜ、かけ算で数えられるの？',
    `${first}の **どれをとっても**、${second}は同じ数だけあるから。`,
    [{ ...(g.rows.length > 1 ? { play: range(g.rows.length, 1).map((r) => gridFig({ ...g, hit: () => false }, { rows: r })), ms: 700 } : { fig: gridFig({ ...g, hit: () => false }, {}) }), note: `$${g.cols.length}$ 通りの行が、$${g.rows.length}$ 行ならぶ` }],
    `$${g.rows.length}+${g.cols.length}$ とたすと、組の数にならない。`,
  );
/** 色をつけて数えた行 */
const hitLine = (g: GridDef, hit: number) => [sumLine(rowCounts(g)) ?? cntLine(hit)];
const pairsOf = (g: GridDef): [number, number][] => g.rows.flatMap((_, i) => g.cols.flatMap((_c, j): [number, number][] => (g.hit(i, j) ? [[i, j]] : [])));

/* ================ 2つのふくろのカード ================ */

type BO = 'sum' | 'mul' | 'two';
interface Bags {
  a: number[];
  b: number[];
  op: BO;
  /** 「A のほうが大きい」のときは null */
  c: Cond | null;
}
const BO_T: Record<BO, string> = { sum: '2つの数の和', mul: '2つの数の積', two: 'できる2けたの整数' };
const BO_F: Record<BO, (x: number, y: number) => number> = { sum: (x, y) => x + y, mul: (x, y) => x * y, two: (x, y) => 10 * x + y };
const bagsEv = (p: Bags): string => (p.c ? `${BO_T[p.op]}が${condT(p.c)}になる` : 'A の数が、B の数より大きい');
const bag2 = kd<Bags>({
  kind: {
    k: 'bag2',
    name: '2つのふくろのカード',
    group: '玉・くじ・カード',
    sub: 'A と B から1枚ずつ',
    form: 'ふくろ A に {0}、\nふくろ B に {1} のカード。\n1枚ずつとり出すとき、\n{a} が {2} {b} 確率',
    f: [
      { name: 'A のカード', keys: [','], ops: '', size: 'l' },
      { name: 'B のカード', keys: [','], ops: '', size: 'l' },
      { name: '条件の数', ops: '', size: 's' },
    ],
    o: [
      { name: '計算', items: [{ v: 'sum', t: '和' }, { v: 'mul', t: '積' }, { v: 'two', t: 'A を十の位、B を一の位にした数' }] },
      { name: '条件', items: [...COND_ITEMS, { v: 'gt', t: '（A の数のほうが大きい）' }] },
    ],
    ex: [vals('bag2', ['1,2,3', '2,3,4,5', 5], ['sum', 'eq']), vals('bag2', ['1,2,3', '4,5,6', ''], ['mul', 'even']), vals('bag2', ['1,2,3', '1,2,3,4', 3], ['two', 'mul']), vals('bag2', ['2,4,6', '1,3,5', ''], ['sum', 'gt'])],
    note: `カードは「,」で区切って入れる（2〜6枚ずつ）。${COND_NOTE}`,
  },
  read(v) {
    const g = (i: number, nm: string): number[] => {
      const c = rList(v.f[i], `${nm} のカード`, { int: true, min: 0, max: 20, minLen: 2, maxLen: 6 }).map((q) => q.n);
      if (new Set(c).size !== c.length) throw no(`${nm} のふくろに、同じ数のカードがあります。ちがう数にしてください`);
      return c;
    };
    const a = g(0, 'A'),
      b = g(1, 'B'),
      op = rOpt(v, 0, ['sum', 'mul', 'two']),
      w = rOpt(v, 1, [...COND_KS, 'gt'] as const);
    if (op === 'two' && w !== 'gt' && (a.some((x) => x < 1 || x > 9) || b.some((x) => x > 9))) throw no('2けたの整数をつくるときは、A のカードは 1 から 9 まで、B のカードは 0 から 9 までにしてください');
    return { a, b, op, c: w === 'gt' ? null : readCond(v, 2, w) };
  },
  text: (p) => `ふくろA・Bから1枚ずつ、${p.c ? `${{ sum: '和', mul: '積', two: '2けたの数' }[p.op]}が${condP(p.c)}になる` : 'Aのほうが大きい'}確率`,
  ask: (p) => ({
    text: `ふくろ A には $${p.a.join('$、$')}$、ふくろ B には $${p.b.join('$、$')}$ の数を1つずつ書いたカードが入っている。\nA、B から **1枚ずつ** とり出す。\n${p.op === 'two' && p.c ? 'A のカードを十の位、B のカードを一の位として、2けたの整数をつくる。\n' : ''}**${bagsEv(p)}** 確率を求めよう。`,
  }),
  start: () => 'とり出し方が、全部で何通りか数える',
  solve(p) {
    const b = steps(),
      card = (v: number): Look => ({ t: 'card', v: S(v) }),
      f = BO_F[p.op],
      good = (x: number, y: number): boolean => (p.c ? ok(p.c, f(x, y)) : x > y),
      g: GridDef = { rows: p.a.map(card), cols: p.b.map(card), rn: '"A"', cn: '"B"', val: (i, j) => (p.c ? S(f(p.a[i], p.b[j])) : `(${p.a[i]}, ${p.b[j]})`), hit: (i, j) => good(p.a[i], p.b[j]), alt: `ふくろ A のカードと、ふくろ B のカードの表` },
      hs = pairsOf(g),
      hit = hs.length,
      tot = p.a.length * p.b.length,
      ev = bagsEv(p),
      nm = { sum: '和', mul: '積', two: '2けたの整数' }[p.op],
      [x0, y0] = [p.a[0], p.b[p.b.length - 1]],
      one = p.op === 'sum' ? `${x0}+${y0}=${x0 + y0}` : `${x0}×${y0}=${x0 * y0}`;
    b.start([pEq(null, null)], { label: '2つのふくろ', desc: 'A から1枚、B から1枚。A をたて、B をよこにした表に整理しよう', goal: 'とり出し方が、全部で何通りか数える', fig: twoRows(g.rows, g.cols, ['ふくろ A', 'ふくろ B'], 'ふくろ A と、ふくろ B のカード') });
    growTwo(b, { g, first: 'A のカード', second: 'B のカード', goal: 'とり出し方が、全部で何通りか数える', why: whyTimes(g, 'A のカード', 'B のカード') });
    const miss: [number, string][] = [[tot - hit, 'それは、当てはまらないほうの数だよ']];
    if (p.c && (p.c.c === 'ge' || p.c.c === 'le')) miss.unshift([pairsOf({ ...g, hit: (i, j) => g.hit(i, j) && f(p.a[i], p.b[j]) !== p.c!.n }).length, `ちょうど $${p.c.n}$ のマスも、入るよ`]);
    if (!p.c) miss.unshift([pairsOf({ ...g, hit: (i, j) => p.a[i] >= p.b[j] }).length, '同じ数のときは、「大きい」に入らないよ']);
    b.group({ label: '当てはまるマスを数える', goal: `「${ev}」のは、何通りか数える`, desc: `${ev}のは #b{$${hit}$ 通り}`, quiz: askN(`${ev}のは、何通り？`, hit, miss, '通り', '表を、上の行から順に見ていこう') });
    b.step([pEq(null, S(tot))], { label: 'マスに書く', desc: p.c ? (p.op === 'two' ? `できる整数を、マスに書く。A が $${x0}$、B が $${y0}$ なら $${f(x0, y0)}$` : `2つの数の${nm}を、マスに書く。たとえば $${one}$`) : '(A の数, B の数) の順に、マスに書く', fig: gridFig(g, { vals: true }) });
    b.step(hitLine(g, hit), {
      label: '色をつけて数える',
      desc: hit ? `${ev}のは #b{$${hit}$ 通り}` : `${ev}マスは、1つもない`,
      fig: gridFig(g, { vals: true, hits: true }),
      why: p.c
        ? why('同じ数が何回出てもいいの？', `よい。${nm}が同じでも、**A と B のカードの組がちがえば、別の1通り**。`, [{ fig: gridFig(g, { vals: true, hits: true }), note: `${condHint(p.c, g.rows.some((_, i) => g.cols.some((_c, j) => f(p.a[i], p.b[j]) === 0)))}` }], `${nm}の種類の数だけを数えると、起こりやすさがそろわなくなる。`)
        : why('どの順に調べると、もれない？', '**A の数を1つ決めて**、それより小さい B の数をさがす。', [{ fig: gridFig(g, { vals: true, hits: true }), note: '表の1行ぶんずつ、確かめていく' }], '同じ数のときは、「A のほうが大きい」とはいえない。'),
    });
    const a = finish(b, hit, tot);
    return b.done({ answer: `$${a}$`, check: chk(hit, tot, hit && hit <= 6 ? `当てはまる (A, B) の組は ${listT(hs.map(([i, j]) => `(${p.a[i]}, ${p.b[j]})`), 6)}。\n` : ''), doneGoal: '2つのふくろの確率が出た！' });
  },
});

/* ================ 2つのふくろの玉 ================ */

type QK = 'same' | 'diff' | 'rr' | 'one';
interface Balls {
  a: [number, number];
  b: [number, number];
  to: QK;
}
const QEV: Record<QK, string> = { same: '2個とも同じ色になる', diff: '2個の色がちがう', rr: '2個とも赤玉が出る', one: '少なくとも1個は赤玉が出る' };
const bball = kd<Balls>({
  kind: {
    k: 'bball',
    name: '2つのふくろの玉',
    group: '玉・くじ・カード',
    sub: 'A と B から1個ずつ',
    form: '2つのふくろ A、B がある。\nA は、赤玉 {0} 個、白玉 {1} 個。\nB は、赤玉 {2} 個、白玉 {3} 個。\n1個ずつとり出すとき、\n{a} 確率',
    f: ['A の赤玉', 'A の白玉', 'B の赤玉', 'B の白玉'].map((name) => ({ name, ops: '', size: 's' as const })),
    o: [{ name: '出る玉', items: (['same', 'diff', 'rr', 'one'] as const).map((v) => ({ v, t: QEV[v] })) }],
    ex: [vals('bball', [2, 1, 1, 2], ['same']), vals('bball', [3, 1, 2, 3], ['rr']), vals('bball', [1, 2, 2, 2], ['one'])],
    note: '玉は、1つのふくろに6個まで。無い色は 0 と入れる',
  },
  read(v) {
    const n = ['A の赤玉', 'A の白玉', 'B の赤玉', 'B の白玉'].map((nm, i) => (v.f[i].length ? rInt(v.f[i], `${nm}の個数`, { min: 0, max: 6 }) : 0));
    for (const [i, nm] of [[0, 'A'], [2, 'B']] as const) {
      const s = n[i] + n[i + 1];
      if (s < 1) throw no(`ふくろ ${nm} に玉がありません。1個以上入れてください`);
      if (s > 6) throw no(`ふくろ ${nm} の玉は、合わせて6個までにしてください（それより多いと、表が画面に入りません）`);
    }
    if (n[0] + n[1] + n[2] + n[3] < 3) throw no('玉は、2つのふくろで合わせて3個以上にしてください');
    return { a: [n[0], n[1]], b: [n[2], n[3]], to: rOpt(v, 0, ['same', 'diff', 'rr', 'one']) };
  },
  text: (p) => `A(赤${p.a[0]}白${p.a[1]})とB(赤${p.b[0]}白${p.b[1]})から1個ずつ、${QEV[p.to]}確率`,
  ask: (p) => ({ text: `ふくろ A には${bagT({ r: p.a[0], w: p.a[1], b: 0 })}、ふくろ B には${bagT({ r: p.b[0], w: p.b[1], b: 0 })}が入っている。\nA、B から **1個ずつ** とり出す。\n**${QEV[p.to]}** 確率を求めよう。` }),
  start: () => 'とり出し方が、全部で何通りか数える',
  solve(p) {
    const b = steps(),
      ls = ([r, w]: [number, number]): Look[] => [...range(r, 1).map((i): Look => ({ t: 'ball', c: 'r', v: S(i) })), ...range(w, 1).map((i): Look => ({ t: 'ball', c: 'w', v: S(i) }))],
      F: Record<QK, (x: boolean, y: boolean) => boolean> = { same: (x, y) => x === y, diff: (x, y) => x !== y, rr: (x, y) => x && y, one: (x, y) => x || y },
      G = (f: (x: boolean, y: boolean) => boolean): GridDef => ({ rows: ls(p.a), cols: ls(p.b), rn: '"A"', cn: '"B"', val: () => '', hit: (i, j) => f(i < p.a[0], j < p.b[0]), alt: 'ふくろ A の玉と、ふくろ B の玉の表' }),
      g = G(F[p.to]),
      na = p.a[0] + p.a[1],
      nb = p.b[0] + p.b[1],
      tot = na * nb,
      hit = pairsOf(g).length,
      ev = QEV[p.to];
    const rr = p.a[0] * p.b[0],
      ww = p.a[1] * p.b[1],
      rw = p.a[0] * p.b[1],
      wr = p.a[1] * p.b[0];
    b.start([pEq(null, null)], {
      label: '2つのふくろ',
      desc: '同じ色の玉にも番号をつけて、1個ずつ区別しよう',
      goal: 'とり出し方が、全部で何通りか数える',
      fig: twoRows(g.rows, g.cols, ['ふくろ A', 'ふくろ B'], 'ふくろ A の玉と、ふくろ B の玉'),
      why: why('なぜ、玉に番号をつけるの？', '同じ色でも、**1個1個は別の玉**。番号をつけて区別すると、どの組も同じ起こりやすさになる。', [{ fig: twoRows(g.rows, g.cols, ['ふくろ A', 'ふくろ B'], '番号をつけた玉') }, { text: '「赤か白か」だけで分けると、玉の数のちがいが消えてしまう。' }], '同じ色の玉を、1つにまとめて数えないように。'),
    });
    growTwo(b, { g, first: 'A の玉', second: 'B の玉', goal: 'とり出し方が、全部で何通りか数える', why: whyTimes(g, 'A の玉', 'B の玉') });
    if (p.to === 'one') {
      const gn = G((x, y) => !x && !y);
      const a = viaNot(b, {
        tot,
        non: ww,
        ev,
        not: '2個とも白玉が出る',
        notNg: [['2個とも赤玉が出る', '「少なくとも1個」は「1個か2個」。そうでないのは、何個のとき？'], ['赤玉が1個だけ出る', 'それは「少なくとも1個」に入るよ']],
        figNon: gridFig(gn, { hits: true }),
        cases: '「A だけ赤」「B だけ赤」「2個とも赤」の、3つの場合が入る。',
        descNon: ww ? `A の白玉 $${p.a[1]}$ 個のそれぞれに、B の白玉が $${p.b[1]}$ 個ずつ` : '片方のふくろに白玉が無いので、2個とも白にはならない',
        linesNon: [ctr(`${p.a[1]}×${p.b[1]}=#b{${ww}}"（通り）"`)],
        quizNon: askN('2個とも白玉が出るのは、何通り？', ww, [[p.a[1] + p.b[1], 'たすのではなく、組の数を数えよう'], [hit, 'それは、赤玉が出るほうの数だよ']], '通り', '表の、白の行と白の列が重なる所を見よう'),
      });
      return b.done({ answer: `$${a}$`, check: `赤玉が出るほうを直接数えると、$${hit}$ 通り。$[${hit}/${tot}]$ で、同じ答えになる。`, doneGoal: '反対から考えて、求められた！' });
    }
    const [l1, n1, l2, n2] = p.to === 'diff' ? (['A が赤、B が白', rw, 'A が白、B が赤', wr] as const) : (['2個とも赤', rr, '2個とも白', ww] as const);
    const parts = p.to === 'rr' ? [ctr(`${p.a[0]}×${p.b[0]}=#b{${rr}}"（通り）"`)] : [ctr(`${n1}+${n2}=#b{${hit}}"（通り）"`)];
    const [q1, q2] = p.to === 'diff' ? [`${p.a[0]}×${p.b[1]}=${rw}`, `${p.a[1]}×${p.b[0]}=${wr}`] : [`${p.a[0]}×${p.b[0]}=${rr}`, `${p.a[1]}×${p.b[1]}=${ww}`];
    b.add(parts, {
      label: '当てはまるマスを数える',
      goal: `「${ev}」のは、何通りか数える`,
      desc: p.to === 'rr' ? `赤の行と、赤の列が重なる所。#b{$${hit}$ 通り}` : `「${l1}」が $${n1}$ 通り、「${l2}」が $${n2}$ 通り`,
      fig: gridFig(g, { hits: true }),
      fresh: true,
      why: why('どうして、たて × よこ で数えられるの？', '色のついた所は、**長方形にならぶ** から。', [{ fig: gridFig(g, { hits: true }) }, { lines: p.to === 'rr' ? [ctr(`"${l1}："${q1}"（通り）"`)] : [ctr(`"${l1}："${q1}"（通り）"`), ctr(`"${l2}："${q2}"（通り）"`)] }]),
      quiz: askN(`${ev}のは、何通り？`, hit, [p.to === 'rr' ? [p.a[0] + p.b[0], 'たすのではなく、組の数を数えよう'] : [n1, `「${l2}」のほうも、数えたかな？`], [tot - hit, 'それは、当てはまらないほうの数だよ']], '通り', '表の、行の色と列の色を見くらべよう'),
    });
    const a = finish(b, hit, tot);
    return b.done({ answer: `$${a}$`, check: chk(hit, tot), doneGoal: '2つのふくろの確率が出た！' });
  },
});

/* ================ 硬貨とさいころ ================ */

interface CD {
  side: '表' | '裏';
  c: Cond;
}
const cdie = kd<CD>({
  kind: {
    k: 'cdie',
    name: '硬貨とさいころ',
    group: '硬貨・じゃんけん',
    sub: '表が出て、目が偶数',
    form: '1枚の硬貨と1つのさいころを投げる。\n硬貨は {a}、\nさいころの目は {0} {b} 確率',
    f: [{ name: '条件の数', ops: '', size: 's' }],
    o: [
      { name: '硬貨', items: [{ v: 'h', t: '表' }, { v: 't', t: '裏' }] },
      { name: '条件', items: COND_ITEMS },
    ],
    ex: [vals('cdie', [''], ['h', 'even']), vals('cdie', [3], ['t', 'mul']), vals('cdie', [5], ['h', 'ge'])],
    note: COND_NOTE,
  },
  read: (v) => ({ side: rOpt(v, 0, ['h', 't']) === 'h' ? '表' : '裏', c: readCond(v, 0, rOpt(v, 1, COND_KS)) }),
  text: (p) => `硬貨とさいころで、${p.side}と${condP(p.c)}の目が出る確率`,
  ask: (p) => ({ text: `1枚の硬貨と、1つのさいころを同時に投げる。\n**硬貨は${p.side}が出て、さいころは${condT(p.c)}の目が出る** 確率を求めよう。` }),
  start: () => '出方が、全部で何通りか数える',
  solve(p) {
    const b = steps(),
      f = (i: number, j: number): boolean => (i === 0) === (p.side === '表') && ok(p.c, j + 1),
      g: GridDef = { rows: [{ t: 'coin', v: '表' }, { t: 'coin', v: '裏' }], cols: D6.map((n): Look => ({ t: 'die', n })), rn: '"硬貨"', cn: '"目"', val: (i, j) => `"${i ? '裏' : '表'}"${j + 1}`, hit: f, alt: '硬貨の表・裏と、さいころの目の表' },
      hit = pairsOf(g).length,
      ds = D6.filter((x) => ok(p.c, x)),
      ev = `${p.side}と、${condT(p.c)}の目が出る`;
    b.start([pEq(null, null)], { label: '硬貨とさいころ', desc: '硬貨をたて、さいころの目をよこにした表に整理しよう', goal: '出方が、全部で何通りか数える', fig: showFig([{ L: { t: 'coin', v: p.side }, cap: '"硬貨"' }, { L: { t: 'die', n: ds[0] ?? 1 }, cap: '"さいころ"' }], '硬貨1枚と、さいころ1つ', { s: 52 }) });
    growTwo(b, { g, first: '硬貨の面', second: 'さいころの目', goal: '出方が、全部で何通りか数える', why: whyTimes(g, '硬貨の面', 'さいころの目') });
    b.add([cntLine(hit)], {
      label: '当てはまるマスを数える',
      goal: `「${ev}」マスを数える`,
      desc: hit ? `${p.side}の行だけを見る。目は ${listT(ds.map(S))} の #b{$${hit}$ 通り}` : 'その条件に合う目は、1つもない',
      fig: gridFig(g, { vals: true, hits: true }),
      fresh: true,
      why: why('なぜ、1行だけを見ればいいの？', `「${p.side}が出て、**しかも** ${condT(p.c)}の目」だから。両方に当てはまるマスだけに、色がつく。`, [{ play: [gridFig({ ...g, hit: (_i, j) => ok(p.c, j + 1) }, { vals: true, hits: true, foot: '"目の条件だけに合うマス"' }), gridFig(g, { vals: true, hits: true, foot: '"両方の条件に合うマス"' })], ms: 1100, note: `${condHint(p.c)}` }], '片方の条件だけに合うマスは、数えない。'),
      quiz: askN(`${ev}のは、何通り？`, hit, [[2 * hit, `硬貨が${p.side}のマスだけを数えよう`], [6, `さいころの目の条件も、確かめよう`]], '通り', `${p.side}の行を、左から順に見ていこう`),
    });
    const a = finish(b, hit, 12);
    return b.done({ answer: `$${a}$`, check: chk(hit, 12), doneGoal: '硬貨とさいころの確率が出た！' });
  },
});

/* ================ くじを同時に2本 ================ */

type L2 = 'both' | 'just' | 'none' | 'one';
interface Lot2 {
  n: number;
  w: number;
  to: L2;
}
const L2V: Record<L2, string> = { both: '2本とも当たる', just: '1本だけ当たる', none: '2本ともはずれる', one: '少なくとも1本は当たる' };
const lot2 = kd<Lot2>({
  kind: {
    k: 'lot2',
    name: 'くじを同時に2本',
    group: '玉・くじ・カード',
    sub: '少なくとも1本は当たる',
    form: '{0} 本のうち、当たりが {1} 本のくじ。\n同時に2本ひくとき、\n{a} 確率',
    f: [
      { name: 'くじの本数', ops: '', size: 's' },
      { name: '当たりの本数', ops: '', size: 's' },
    ],
    o: [{ name: '求めるもの', items: (['one', 'both', 'just', 'none'] as const).map((v) => ({ v, t: L2V[v] })) }],
    ex: [vals('lot2', [5, 2], ['one']), vals('lot2', [5, 2], ['just']), vals('lot2', [6, 3], ['both'])],
    note: 'くじは3本から10本まで。順番にひくときは「くじ引き」をえらぶ',
  },
  read(v) {
    const n = rInt(v.f[0], 'くじの本数', { min: 3, max: 10 }),
      w = rInt(v.f[1], '当たりの本数', { min: 1 });
    if (w >= n) throw no(`当たりの本数は、くじの本数（${n}本）より少なくしてください`);
    return { n, w, to: rOpt(v, 0, ['one', 'both', 'just', 'none']) };
  },
  text: (p) => `${p.n}本中${p.w}本が当たりのくじを同時に2本、${L2V[p.to]}確率`,
  ask: (p) => ({ text: `$${p.n}$ 本のうち、当たりが $${p.w}$ 本入ったくじがある。\nこのくじを **同時に2本** ひく。\n**${L2V[p.to]}** 確率を求めよう。` }),
  start: () => 'ひき方が、全部で何通りか数える',
  solve(p) {
    const b = steps(),
      win = (i: number): boolean => i < p.w,
      items: Look[] = range(p.n).map((i) => ({ t: 'lot', win: win(i), v: S(win(i) ? i + 1 : i + 1 - p.w) })),
      F: Record<L2, (i: number, j: number) => boolean> = { both: (i, j) => win(i) && win(j), just: (i, j) => win(i) !== win(j), none: (i, j) => !win(i) && !win(j), one: (i, j) => win(i) || win(j) },
      U = (k: L2): PairU => ({ items, mode: 'same', hit: F[k], rn: '', cn: '', it: 'くじ', alt: `${p.n}本のくじから2本` }),
      u = U(p.to),
      tot = totOf(u),
      hit = hitsOf(u).length,
      lose = p.n - p.w,
      ev = L2V[p.to],
      q = (k: L2): Quiz[] => {
        const h = hitsOf(U(k)).length;
        return askN(`${L2V[k]}のは、何通り？`, h, [k === 'just' ? [p.w, 'はずれくじのほうも、区別して数えよう'] : k === 'both' ? [p.w, '当たりくじの「組」を数えよう'] : [lose, 'はずれくじの「組」を数えよう'], [tot - h, 'それは、当てはまらないほうの数だよ']], '通り', '図を、上から順に見ていこう');
      };
    b.start([pEq(null, null)], { label: 'くじ', desc: '「当」が当たり、「は」がはずれ。番号をつけて、1本ずつ区別しよう', goal: 'ひき方が、全部で何通りか数える', fig: itemsFig(items, () => false, {}, `当たり${p.w}本、はずれ${lose}本のくじ`) });
    growPairs(b, u, { goal: 'ひき方が、全部で何通りか数える', first: '1本が当1のとき', other: 'もう1本' });
    if (p.to === 'one') {
      const non = hitsOf(U('none')).length;
      const a = viaNot(b, {
        tot,
        non,
        ev,
        not: L2V.none,
        notNg: [['2本とも当たる', '「少なくとも1本」は「1本か2本」。そうでないのは、何本のとき？'], ['1本だけはずれる', 'そのとき、もう1本は当たっているよ']],
        figNon: pairFig(U('none'), { hits: true, dup: true }),
        cases: '「1本だけ当たる」と「2本とも当たる」の、両方が入る。',
        descNon: non ? `はずれ $${lose}$ 本の中の組は、#b{$${non}$ 通り}` : 'はずれは1本だけなので、2本ともはずれることはない',
        quizNon: q('none'),
      });
      return b.done({ answer: `$${a}$`, check: `当たるほうを直接数えると、$${hit}$ 通り。$[${hit}/${tot}]$ で、同じ答えになる。`, doneGoal: '反対から考えて、求められた！' });
    }
    hitPairs(b, u, {
      ev,
      quiz: q(p.to),
      why:
        p.to === 'just'
          ? why('当たりとはずれの組は、いくつ？', '1本1本の当たりくじに、**どのはずれくじも組になる**。', [{ fig: pairFig(u, { hits: true, dup: true }) }, { lines: [ctr(`${p.w}×${lose}=${hit}"（通り）"`)] }], '「当たり1本・はずれ1本」を、1通りとしないように。')
          : why('なぜ、くじに番号をつけるの？', '同じ「当たり」でも、**1本1本は別のくじ**。区別すると、どの組も同じ起こりやすさになる。', [{ fig: pairFig(u, { hits: true, dup: true }), note: `色のついた $${hit}$ 通り` }], '「2本とも当たり・1本だけ・2本ともはずれ」の3通りだから $[1/3]$、とはいえない。'),
    });
    const a = finish(b, hit, tot);
    return b.done({ answer: `$${a}$`, check: chk(hit, tot), doneGoal: 'くじの確率が出た！' });
  },
});

export const TWO = { bag2, bball, cdie, lot2 };
