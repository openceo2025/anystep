/* 2つえらぶ問題：玉を2個・くじ引き・カードを2枚・係えらび・学年から2人・総当たりの試合。数え方は pairs.ts。 */
import { choose, steps, why } from '../../kit/build.ts';
import { ctr } from '../../kit/line.ts';
import { rInt, rList, rOpt, vals } from '../../kit/vals.ts';
import type { Quiz, Why } from '../../kit/theme.ts';
import type { Scene } from '../../figure/scene.ts';
import { gridFig, itemsFig, showFig, treeFig, wallFig, type Look, type TN } from './figs.ts';
import { cmpFig } from './k-dice.ts';
import { bagT, BN } from './k-one.ts';
import { cntLine, askN, askP, chk, COND_ITEMS, COND_KS, COND_NOTE, condHint, condP, condT, finish, fr, kd, listT, no, ok, pEq, range, readCond, S, viaNot, type Cond } from './base.ts';
import { growPairs, hitPairs, hitsOf, pairFig, totOf, useTree, type Mode, type PairU } from './pairs.ts';

type BC = 'r' | 'w' | 'b';
const CS: BC[] = ['r', 'w', 'b'];

/* ================ 玉を2個 ================ */

type BK = 'same' | 'diff' | 'one' | 'rw' | 'rr' | 'seq';
interface Ball {
  n: Record<BC, number>;
  mode: Mode;
  to: BK;
}
const MODE_T: Record<Mode, string> = { same: '同時に2個とり出す', keep: '1個ずつ、もどさずに2回とり出す', back: '1個とり出してもどし、もう1個とり出す' };
const BEV: Record<BK, string> = { same: '2個とも同じ色になる', diff: '2個の色がちがう', one: '少なくとも1個は赤玉が出る', rw: '赤玉と白玉が1個ずつ出る', rr: '2個とも赤玉が出る', seq: '1個目が赤玉、2個目が白玉になる' };
const ballOk = (to: BK, a: BC, b: BC): boolean => ({ same: a === b, diff: a !== b, one: a === 'r' || b === 'r', rw: (a === 'r' && b === 'w') || (a === 'w' && b === 'r'), rr: a === 'r' && b === 'r', seq: a === 'r' && b === 'w' })[to];
const whyNum = (u: PairU, N: number): Why =>
  why(
    'なぜ、玉に番号をつけるの？',
    '同じ色でも、**1個1個は別の玉**。番号をつけて区別すると、どの組も同じ起こりやすさになる。',
    [{ fig: itemsFig(u.items, () => false, { all: true, foot: `"玉は、全部で"${N}"個"` }, '番号をつけた玉') }, { text: '「赤と赤・赤と白・白と白の3通りだから $[1/3]$」とはいえない。起こりやすさが、ちがうから。' }],
    '同じ色の玉を、1つにまとめて数えないように。',
  );
const ball = kd<Ball>({
  kind: {
    k: 'ball',
    name: '玉を2個とり出す',
    group: '玉・くじ・カード',
    sub: '同時に・1個ずつ順に',
    form: 'ふくろに、赤玉 {0} 個、白玉 {1} 個、\n青玉 {2} 個が入っている。\n{a}\n{b} 確率',
    f: [
      { name: '赤玉の個数', ops: '', size: 's' },
      { name: '白玉の個数', ops: '', size: 's' },
      { name: '青玉の個数', ops: '', size: 's' },
    ],
    o: [
      { name: 'とり出し方', items: (['same', 'keep', 'back'] as const).map((v) => ({ v, t: MODE_T[v] })) },
      { name: '出る玉', items: (['same', 'diff', 'one', 'rw', 'rr', 'seq'] as const).map((v) => ({ v, t: BEV[v] })) },
    ],
    ex: [vals('ball', [3, 2, 0], ['same', 'same']), vals('ball', [2, 2, 1], ['same', 'one']), vals('ball', [2, 3, 0], ['back', 'rr']), vals('ball', [3, 2, 0], ['keep', 'seq']), vals('ball', [4, 2, 0], ['same', 'rw'])],
    note: '無い色は 0 と入れる。玉は合わせて8個まで',
  },
  read(v) {
    const g = (i: number, nm: string): number => (v.f[i].length ? rInt(v.f[i], nm, { min: 0, max: 8 }) : 0);
    const n = { r: g(0, '赤玉の個数'), w: g(1, '白玉の個数'), b: g(2, '青玉の個数') },
      N = n.r + n.w + n.b,
      mode = rOpt(v, 0, ['same', 'keep', 'back']),
      to = rOpt(v, 1, ['same', 'diff', 'one', 'rw', 'rr', 'seq']);
    if (N < 3) throw no('玉は、合わせて3個以上にしてください');
    if (N > 8) throw no('玉は、合わせて8個までにしてください（それより多いと、表が画面に入りません）');
    if (mode === 'same' && to === 'seq') throw no('同時にとり出すときは、1個目・2個目の区別がありません。「赤玉と白玉が1個ずつ出る」をえらんでください');
    return { n, mode, to };
  },
  text: (p) => `赤${p.n.r}白${p.n.w}青${p.n.b}から2個${{ same: '同時', keep: 'もどさず', back: 'もどす' }[p.mode]}：${BEV[p.to].replace(/[、]/g, '')}確率`,
  ask: (p) => ({ text: `ふくろの中に、${bagT(p.n)}が入っている。\n${{ same: '**同時に** 2個の玉をとり出す', keep: '1個目をとり出し、**もどさずに** 2個目をとり出す', back: '1個目をとり出して色を見て、**ふくろにもどし**、もう一度1個とり出す' }[p.mode]}。\n**${BEV[p.to]}** 確率を求めよう。` }),
  start: () => 'とり出し方が、全部で何通りか数える',
  solve(p) {
    const b = steps();
    const list = CS.flatMap((c) => range(p.n[c], 1).map((i) => ({ c, i }))),
      N = list.length;
    const items: Look[] = list.map((x) => ({ t: 'ball', c: x.c, v: S(x.i) })),
      nm = (k: number): string => `${BN[list[k].c]}${list[k].i}`,
      ev = BEV[p.to];
    const u: PairU = { items, mode: p.mode, hit: (i, j) => ballOk(p.to, list[i].c, list[j].c), rn: p.mode === 'same' ? '1つめ' : '1個目', cn: p.mode === 'same' ? '2つめ' : '2個目', it: '玉', alt: `${CS.filter((c) => p.n[c]).map((c) => `${BN[c]}玉${p.n[c]}個`).join('と')}から2個` };
    b.start([pEq(null, null)], { label: 'ふくろの中の玉', desc: '同じ色の玉にも番号をつけて、1個ずつ区別しよう', goal: 'とり出し方が、全部で何通りか数える', fig: itemsFig(items, () => false, {}, u.alt), why: whyNum(u, N) });
    growPairs(b, u, { goal: 'とり出し方が、全部で何通りか数える', first: p.mode === 'same' ? `1個が ${nm(0)} のとき` : `1個目が ${nm(0)} のとき`, other: p.mode === 'same' ? 'もう1個' : '2個目' });
    const tot = totOf(u),
      hs = hitsOf(u),
      hit = hs.length;
    const r = p.n.r,
      nr = N - r;
    if (p.to === 'one') {
      const un: PairU = { ...u, hit: (i, j) => !u.hit(i, j) },
        non = hitsOf(un).length;
      const a = viaNot(b, {
        tot,
        non,
        ev: '少なくとも1個は赤玉が出る',
        not: '赤玉が1個も出ない',
        notNg: [['2個とも赤玉が出る', '「少なくとも1個」は「1個か2個」。そうでないのは、何個のとき？'], ['赤玉が1個だけ出る', 'それは「少なくとも1個」に入るよ']],
        figNon: pairFig(un, { hits: true, dup: true }),
        cases: '「赤が1個だけ」と「2個とも赤」の、両方が入る。',
        descNon: non ? `赤ではない $${nr}$ 個から、2個とり出す #b{$${non}$ 通り}` : '赤ではない玉からは、2個とり出せない',
        quizNon: askN('赤玉が1個も出ないのは、何通り？', non, [[hit, 'それは、赤玉が出るほうの数だよ'], [nr, `赤ではない玉の「組」を数えよう`]], '通り', useTree(u) ? '枝を、上から順にたどってみよう' : '表を、上の行から見ていこう'),
      });
      return b.done({ answer: `$${a}$`, check: `赤玉が出るほうを直接数えると、$${hit}$ 通り。$[${hit}/${tot}]$ で、同じ答えになる。`, doneGoal: '反対から考えて、求められた！' });
    }
    const each = CS.filter((c) => p.n[c] > 1);
    hitPairs(b, u, {
      ev,
      why:
        p.to === 'rw' || p.to === 'diff'
          ? why('色がちがう組は、どう数えるの？', '1つ1つの赤玉に、どの白玉も組になる。だから、**番号のちがいも別の組** に数える。', [{ fig: pairFig(u, { hits: true, dup: true }), note: `色のついた $${hit}$ 通り` }], p.mode === 'same' ? undefined : '順番があるので、「赤 → 白」と「白 → 赤」の両方を数える。')
          : p.to === 'same'
            ? why('同じ色の組は、どう数えるの？', '色ごとに分けて数えて、あとでたす。', [{ lines: CS.filter((c) => p.n[c] > 0).map((c) => ctr(`"${BN[c]}と${BN[c]}："${hs.filter((h) => list[h[0]].c === c).length}"通り"`)) }], each.length < 2 ? '1個しか無い色は、2個そろわない（もどすときだけ、同じ玉がもう一度出る）。' : undefined)
            : whyNum(u, N),
      quiz: askN(`${ev}のは、何通り？`, hit, [p.to === 'same' ? [CS.filter((c) => p.n[c] > 1).length, '色ごとではなく、玉の組で数えよう'] : p.to === 'rw' ? [1, '番号がちがえば、ちがう組だよ'] : null, p.to === 'rw' && p.mode !== 'same' ? [hit / 2, '「赤 → 白」と「白 → 赤」の、両方を数えよう'] : [tot - hit, 'それは、当てはまらないほうの数だよ']], '通り', useTree(u) ? '枝を、上から順にたどってみよう' : '表を、上の行から見ていこう'),
    });
    const a = finish(b, hit, tot);
    let extra = '';
    if (p.mode === 'same' && hit) extra = `順番を区別して数えても、$[${2 * hit}/${2 * tot}]=${a}$ で、同じ答えになる。\n`;
    return b.done({ answer: `$${a}$`, check: chk(hit, tot, extra), doneGoal: '玉を区別して、数えられた！' });
  },
});

/* ================ くじ引き ================ */

type LK = 'first' | 'second' | 'both' | 'one' | 'none' | 'fair';
interface Lot {
  n: number;
  w: number;
  mode: 'keep' | 'back';
  to: LK;
}
const LEV: Record<LK, string> = { first: '先にひく A が当たる', second: 'あとにひく B が当たる', both: '2人とも当たる', one: '少なくとも1人が当たる', none: '2人ともはずれる', fair: '先にひくほうが得か、くらべる' };
const lot = kd<Lot>({
  kind: {
    k: 'lot',
    name: 'くじ引き',
    group: '玉・くじ・カード',
    sub: '先とあと、どちらが得？',
    form: '{0} 本のうち、当たりが {1} 本のくじ。\nA、B の順に1本ずつひく。\n（ひいたくじは {a} ）\n{b}',
    f: [
      { name: 'くじの本数', ops: '', size: 's' },
      { name: '当たりの本数', ops: '', size: 's' },
    ],
    o: [
      { name: 'もどすか', items: [{ v: 'keep', t: 'もどさない' }, { v: 'back', t: 'もどす' }] },
      { name: '求めるもの', items: (['first', 'second', 'both', 'one', 'none', 'fair'] as const).map((v) => ({ v, t: v === 'fair' ? LEV[v] : `${LEV[v]}確率` })) },
    ],
    ex: [vals('lot', [5, 2], ['keep', 'second']), vals('lot', [5, 2], ['keep', 'fair']), vals('lot', [4, 1], ['back', 'one']), vals('lot', [6, 3], ['keep', 'both'])],
    note: 'くじは10本まで。1本だけひくときは「くじを1本」をえらぶ',
  },
  read(v) {
    const n = rInt(v.f[0], 'くじの本数', { min: 2, max: 10 }),
      w = rInt(v.f[1], '当たりの本数', { min: 1 });
    if (w >= n) throw no(`当たりの本数は、くじの本数（${n}本）より少なくしてください`);
    return { n, w, mode: rOpt(v, 0, ['keep', 'back']), to: rOpt(v, 1, ['first', 'second', 'both', 'one', 'none', 'fair']) };
  },
  text: (p) => `${p.n}本中${p.w}本が当たりのくじ、${p.to === 'fair' ? '先とあとはどちらが得' : `${LEV[p.to].replace(/ /g, '')}確率`}`,
  ask: (p) => ({ text: `$${p.n}$ 本のうち、当たりが $${p.w}$ 本入ったくじがある。\nA、B の順に、1本ずつひく。ひいたくじは **${p.mode === 'keep' ? 'もとにもどさない' : 'もとにもどす'}**。\n${p.to === 'fair' ? '先にひく A と、あとにひく B では、**どちらが当たりやすい？**' : `**${LEV[p.to]}** 確率を求めよう。`}` }),
  start: () => '2人のひき方が、全部で何通りか数える',
  solve(p) {
    const b = steps(),
      win = (i: number): boolean => i < p.w,
      items: Look[] = range(p.n).map((i) => ({ t: 'lot', win: win(i), v: S(win(i) ? i + 1 : i + 1 - p.w) }));
    const F: Record<Exclude<LK, 'fair'>, (i: number, j: number) => boolean> = { first: (i) => win(i), second: (_i, j) => win(j), both: (i, j) => win(i) && win(j), one: (i, j) => win(i) || win(j), none: (i, j) => !win(i) && !win(j) };
    const U = (k: Exclude<LK, 'fair'>): PairU => ({ items, mode: p.mode, hit: F[k], rn: 'A', cn: 'B', it: 'くじ', alt: `A と B のくじのひき方の表` });
    const u0 = U(p.to === 'fair' ? 'first' : p.to),
      tot = totOf(u0);
    b.start([pEq(null, null)], { label: 'くじ', desc: `「当」が当たり、「は」がはずれ。番号をつけて、1本ずつ区別しよう`, goal: '2人のひき方が、全部で何通りか数える', fig: itemsFig(items, () => false, {}, `当たり${p.w}本、はずれ${p.n - p.w}本のくじ`) });
    growPairs(b, u0, { goal: '2人のひき方が、全部で何通りか数える', first: 'A が当1をひいたとき', other: 'B のくじ' });
    const L = p.n - p.w,
      m = p.mode === 'keep' ? p.n - 1 : p.n;
    const fairWhy = why(
      'あとの人は、不利じゃないの？',
      `不利ではない。A と B を入れかえた表を考えると、**当たりのますの数は同じ** になる。`,
      [{ play: [pairFig(U('first'), { hits: true, foot: `"A が当たる："${hitsOf(U('first')).length}"通り"` }), pairFig(U('second'), { hits: true, foot: `"B が当たる："${hitsOf(U('second')).length}"通り"` })], ms: 1200, note: 'A の当たりは「行」、B の当たりは「列」。ますの数は同じ' }],
      'A が当たると B は当たりにくく、A がはずれると B は当たりやすい。合わせると、同じになる。',
    );
    const hq = (k: Exclude<LK, 'fair'>): Quiz[] => {
      const h = hitsOf(U(k)).length;
      return askN(`${LEV[k]}のは、何通り？`, h, [k === 'second' && p.mode === 'keep' ? [p.w * p.w, 'A がはずれをひいたあとに、B が当たる場合もあるよ'] : k === 'first' ? [p.w, 'B が何をひいたかも、区別して数えよう'] : k === 'both' ? [p.w * p.w, p.mode === 'keep' ? '同じくじは、2回ひけないよ' : '表のますを、数えてみよう'] : null, [p.w * m, '表の行と列を、もう一度見よう'], [tot - h, 'それは、当てはまらないほうの数だよ']]);
    };
    const lines = (k: Exclude<LK, 'fair'>): string => ({ first: `${p.w}×${m}`, second: `${p.w}×${m}`, both: `${p.w}×${p.mode === 'keep' ? p.w - 1 : p.w}`, none: `${L}×${p.mode === 'keep' ? L - 1 : L}`, one: '' })[k];
    const dsc: Record<Exclude<LK, 'fair'>, string> = { first: `A が当たりをひく $${p.w}$ 行に、色がつく。B は何をひいてもよい`, second: `B が当たりをひく $${p.w}$ 列に、色がつく。A は何をひいてもよい`, both: '行も列も、当たりのところ', none: '行も列も、はずれのところ', one: '' };
    const whyK = (k: Exclude<LK, 'fair'>): Why =>
      k === 'second' ? fairWhy : why(`どのますを、見ればいいの？`, k === 'first' ? 'A だけを見る。**当たりの行** は、B が何であっても当てはまる。' : k === 'both' ? '**当たりの行と、当たりの列が重なる所**。' : '**はずれの行と、はずれの列が重なる所**。', [{ fig: pairFig(U(k), { hits: true }), note: dsc[k] }], p.mode === 'keep' ? 'もどさないので、2人が同じくじをひくことはない。' : 'もどすので、2人が同じくじをひくこともある。');
    if (p.to === 'fair') {
      const X = hitsOf(U('first')).length,
        Y = hitsOf(U('second')).length;
      for (const [k, who, nth, h] of [['first', 'A', '先にひく', X], ['second', 'B', 'あとにひく', Y]] as const)
        b.add([ctr(`${lines(k)}=#b{${h}}"（通り）"`), pEq(S(h), S(tot), `${who} が当たる確率`)], { label: `${who}が当たる確率`, goal: `${nth} ${who} が当たる確率を求める`, desc: dsc[k], fig: pairFig(U(k), { hits: true }), fresh: true, quiz: hq(k), why: whyK(k) });
      const g = finishFr(X, tot);
      b.add([ctr(`[${X}/${tot}]=[${Y}/${tot}]`)], {
        label: '2つの確率をくらべる',
        goal: 'どちらが当たりやすいかを決める',
        desc: 'A が当たる確率と、B が当たる確率は等しい。どちらが得とも、いえない',
        fig: cmpFig({ t: '"先にひく A"', n: X }, { t: '"あとにひく B"', n: Y }, tot, 'A と B の当たる確率の棒。同じ長さ', '"同じ長さ"'),
        fresh: true,
        why: why('いつでも、公平なの？', 'くじの本数や当たりの数を変えても、**先とあとの確率は同じ** になる。', [{ lines: [[4, 1], [6, 2], [7, 3]].map(([n, w]) => ctr(`${n}"本中"${w}"本：A も B も "[${w}/${n}]`)) }], '「先にひくと、当たりが残っているから得」と思いがち。確率を求めて、くらべよう。'),
        quiz: choose('当たりやすいのは、どちら？', 'どちらも同じ', [['先にひく A', '2つの確率の値を、くらべてみよう'], ['あとにひく B', '2つの確率の値を、くらべてみよう']]),
      });
      return b.done({ answer: `どちらも同じ（A も B も、当たる確率は $${g}$）`, check: `くじ全体で、当たりは $${p.n}$ 本のうち $${p.w}$ 本。A の確率も B の確率も $[${p.w}/${p.n}]$ で、公平である。`, doneGoal: '確率を根拠に、説明できた！' });
    }
    if (p.to === 'one') {
      const non = hitsOf(U('none')).length;
      const a = viaNot(b, {
        tot,
        non,
        ev: '少なくとも1人が当たる',
        not: '2人ともはずれる',
        notNg: [['2人とも当たる', '「少なくとも1人」は「1人か2人」。そうでないのは、何人のとき？'], ['1人だけがはずれる', 'そのとき、もう1人は当たっているよ']],
        figNon: pairFig(U('none'), { hits: true }),
        cases: '「A だけ」「B だけ」「2人とも」の、3つの場合が入る。',
        descNon: non ? `はずれは $${L}$ 本。$${lines('none')}=${non}$（通り）` : '当たりが多いので、2人ともはずれることはない',
        quizNon: hq('none'),
      });
      return b.done({ answer: `$${a}$`, check: `当たるほうを直接数えると $${tot - non}$ 通り。$[${tot - non}/${tot}]$ で、同じ答えになる。`, doneGoal: '反対から考えて、求められた！' });
    }
    const k = p.to,
      hit = hitsOf(U(k)).length;
    hitPairs(b, u0, { ev: LEV[k], desc: dsc[k], lines: [ctr(`${lines(k)}=#b{${hit}}"（通り）"`)], quiz: hq(k), why: whyK(k) });
    const a = finish(b, hit, tot);
    return b.done({ answer: `$${a}$`, check: k === 'second' || k === 'first' ? `${k === 'first' ? 'あとにひく B' : '先にひく A'} が当たる場合も $${hit}$ 通り。先でもあとでも、当たる確率は $[${p.w}/${p.n}]$ で同じ。` : chk(hit, tot), doneGoal: 'くじの確率が出た！' });
  },
});
/** 約分した分数だけがほしいとき */
function finishFr(n: number, d: number): string {
  const g = (a: number, b: number): number => (b ? g(b, a % b) : a),
    k = g(n, d);
  return fr(n / k, d / k);
}

/* ================ カードを2枚・3枚（和や積） ================ */

interface Cards {
  c: number[];
  mode: Mode | 'same3';
  op: 'sum' | 'mul';
  cond: Cond;
}
const CM_T: Record<Cards['mode'], string> = { same: '同時に2枚ひく', keep: '1枚ずつ、もどさずに2回ひく', back: '1枚ひいてもどし、もう1枚ひく', same3: '同時に3枚ひく' };
const pair = kd<Cards>({
  kind: {
    k: 'pair',
    name: 'カードの和・積',
    group: '玉・くじ・カード',
    sub: '2枚ひいて、和が偶数',
    form: '数 {0} のカードから、\n{a}\nひいた数の {b} が {1} {c} 確率',
    f: [
      { name: 'カードの数', keys: [','], ops: '', size: 'l' },
      { name: '条件の数', ops: '', size: 's' },
    ],
    o: [
      { name: 'ひき方', items: (['same', 'keep', 'back', 'same3'] as const).map((v) => ({ v, t: CM_T[v] })) },
      { name: '計算', items: [{ v: 'sum', t: '和' }, { v: 'mul', t: '積' }] },
      { name: '条件', items: COND_ITEMS },
    ],
    ex: [vals('pair', ['1,2,3,4,5', ''], ['same', 'sum', 'even']), vals('pair', ['1,2,3,4,5,6', 3], ['same', 'mul', 'mul']), vals('pair', ['1,2,3,4', 5], ['back', 'sum', 'eq']), vals('pair', ['1,2,3,4,5', 10], ['same3', 'sum', 'ge'])],
    note: `カードは「,」で区切って入れる（3〜7枚）。${COND_NOTE}`,
  },
  read(v) {
    const c = rList(v.f[0], 'カードの数', { int: true, min: 0, max: 20, minLen: 3, maxLen: 7 }).map((q) => q.n);
    if (new Set(c).size !== c.length) throw no('同じ数のカードがあります。ちがう数にしてください');
    return { c, mode: rOpt(v, 0, ['same', 'keep', 'back', 'same3']), op: rOpt(v, 1, ['sum', 'mul']), cond: readCond(v, 1, rOpt(v, 2, COND_KS)) };
  },
  text: (p) => `${p.c.join('・')}のカード${p.mode === 'same3' ? 3 : 2}枚の${p.op === 'sum' ? '和' : '積'}が${condP(p.cond)}になる確率`,
  ask: (p) => ({ text: `$${p.c.join('$、$')}$ の数を1つずつ書いた $${p.c.length}$ 枚のカードがある。\n${{ same: '**同時に2枚** ひく', keep: '1枚目をひき、**もどさずに** 2枚目をひく', back: '1枚目をひいて数を見て、**もどしてから** 2枚目をひく', same3: '**同時に3枚** ひく' }[p.mode]}とき、ひいた数の${p.op === 'sum' ? '和' : '積'}が **${condT(p.cond)}** になる確率を求めよう。` }),
  start: () => 'カードのひき方が、全部で何通りか数える',
  solve(p) {
    const b = steps(),
      n = p.c.length,
      items: Look[] = p.c.map((v) => ({ t: 'card', v: S(v) })),
      f = (xs: number[]): number => xs.reduce((s, x) => (p.op === 'sum' ? s + x : s * x), p.op === 'sum' ? 0 : 1),
      nm = p.op === 'sum' ? '和' : '積',
      o = p.op === 'sum' ? '+' : '×',
      ev = `${nm}が${condT(p.cond)}になる`,
      zero = p.c.includes(0);
    b.start([pEq(null, null)], { label: 'カード', desc: p.mode === 'back' ? 'もどしてからひくので、同じカードが2回出ることもある' : p.mode === 'keep' ? '1枚目と2枚目を、区別して数えよう' : '同時にひくので、順番は区別しない', goal: 'カードのひき方が、全部で何通りか数える', fig: itemsFig(items, () => false, {}, `${p.c.join('、')}のカード`) });
    if (p.mode !== 'same3') {
      const u: PairU = { items, mode: p.mode, hit: (i, j) => ok(p.cond, f([p.c[i], p.c[j]])), val: (i, j) => S(f([p.c[i], p.c[j]])), rn: p.mode === 'same' ? '1つめ' : '1枚目', cn: p.mode === 'same' ? '2つめ' : '2枚目', it: 'カード', alt: `${p.c.join('、')}のカードから2枚` };
      growPairs(b, u, { goal: 'カードのひき方が、全部で何通りか数える', first: p.mode === 'same' ? `1枚が $${p.c[0]}$ のとき` : `1枚目が $${p.c[0]}$ のとき`, other: p.mode === 'same' ? 'もう1枚' : '2枚目' });
      const tot = totOf(u),
        hs = hitsOf(u),
        hit = hs.length;
      hitPairs(b, u, {
        ev,
        noteDesc: `2つの数の${nm}を、${useTree(u) ? '枝の先' : 'ます'}に書く。たとえば $${p.c[0]}${o}${p.c[1]}=${f([p.c[0], p.c[1]])}$`,
        why: why(`${nm}は、全部書くの？`, `全部書いてしまえば、あとは条件に合うものを見つけるだけ。${condHint(p.cond, zero)}。`, [{ fig: pairFig(u, { vals: true, dup: true }) }], p.cond.c === 'even' || p.cond.c === 'odd' ? (p.op === 'sum' ? '偶数＋偶数、奇数＋奇数は偶数。偶数＋奇数は奇数になる。' : '積は、1つでも偶数があれば偶数になる。') : undefined),
        quiz: askN(`${ev}のは、何通り？`, hit, [[tot - hit, 'それは、当てはまらないほうの数だよ'], p.mode === 'same' ? [2 * hit, '順番だけがちがう組を、2回数えていないかな？'] : [Math.ceil(hit / 2), '順番がちがうものも、別に数えよう']]),
      });
      const a = finish(b, hit, tot);
      return b.done({ answer: `$${a}$`, check: chk(hit, tot, hit && hit <= 6 ? `当てはまるのは ${listT(hs.map(([i, j]) => `${p.c[i]}${o}${p.c[j]}=${f([p.c[i], p.c[j]])}`), 6)}。\n` : ''), doneGoal: 'カードの確率が出た！' });
    }
    /* 3枚を同時に：組を小さい順に書き出す */
    const tri = range(n).flatMap((i) => range(n).flatMap((j) => range(n).flatMap((k) => (i < j && j < k ? [[p.c[i], p.c[j], p.c[k]]] : []))));
    const good = (x: number[]): boolean => ok(p.cond, f(x)),
      tot = tri.length,
      hit = tri.filter(good).length,
      small = n <= 5,
      alt = `${p.c.join('、')}のカードから3枚えらぶ`;
    const roots: TN[] = range(n - 2).map((i) => ({ L: items[i], to: range(n - 2 - i, i + 1).map((j) => ({ L: items[j], to: range(n - 1 - j, j + 1).map((k) => ({ L: items[k], hit: good([p.c[i], p.c[j], p.c[k]]), note: `"→ "${f([p.c[i], p.c[j], p.c[k]])}` })) })) }));
    const fig = (st: { vals?: boolean; hits?: boolean }): Scene => (small ? treeFig(roots, { notes: !!st.vals, hits: !!st.hits }, { heads: ['"1つめ"', '"2つめ"', '"3つめ"'], alt }) : wallFig(tri.map((x) => ({ v: st.vals ? `"${x.join('・')}："${f(x)}` : `"${x.join('・')}"`, hit: good(x) })), 4 + (tot > 24 ? 1 : 0), { hits: !!st.hits }, alt));
    const firsts = range(n - 2).map((i) => tri.filter((x) => x[0] === p.c[i]).length);
    b.add([...(firsts.length > 1 ? [ctr(`${firsts.join('+')}=#a{${tot}}"（通り）"`)] : []), pEq(null, S(tot))], {
      label: '全部の組を書き出す',
      goal: '3枚の組が、全部で何通りか数える',
      desc: `前の数から順にえらんで、同じ組を2回書かない。全部で #a{$${tot}$ 通り}`,
      fig: fig({}),
      fresh: true,
      why: why('同じ組を2回書かないコツは？', '**左のカードから順に** えらぶ。右のカードから左へは、もどらない。', [{ text: `$${p.c.slice(0, 3).join('$、$')}$ をえらんだら、$${[p.c[1], p.c[0], p.c[2]].join('$、$')}$ は同じ組なので書かない。` }, { fig: fig({}) }], '同時にひくときは、順番を区別しない。'),
      quiz: askN('3枚の組は、全部で何通り？', tot, [[n * (n - 1) * (n - 2), '順番だけがちがう組を、何回も数えていないかな？'], [3 * n, 'かけ算ではなく、順に書き出してみよう']]),
    });
    b.group({ label: '当てはまる組を数える', goal: `「${ev}」のは、何通りか数える`, desc: `${ev}のは #b{$${hit}$ 通り}`, quiz: askN(`${ev}のは、何通り？`, hit, [[tot - hit, 'それは、当てはまらないほうの数だよ']]) });
    b.step([pEq(null, S(tot))], { label: `${nm}を書く`, desc: `3つの数の${nm}を、それぞれの組に書く`, fig: fig({ vals: true }) });
    b.step([cntLine(hit)], { label: '色をつけて数える', desc: hit ? `${ev}のは #b{$${hit}$ 通り}` : `${ev}組は、1つもない`, fig: fig({ vals: true, hits: true }), why: why('数えもれは、どう防ぐの？', `先に${nm}を全部書く。そのあと、上から順に条件を確かめる。`, [{ text: `${condHint(p.cond, zero)}。` }, { fig: fig({ vals: true }) }]) });
    const a = finish(b, hit, tot);
    return b.done({ answer: `$${a}$`, check: chk(hit, tot), doneGoal: 'カードの確率が出た！' });
  },
});

/* ================ 係をえらぶ ================ */

type PK = 'a' | 'ab' | 'ac' | 'acb';
interface Pick {
  n: number;
  yaku: boolean;
  to: PK;
}
const AZ = 'ABCDEFGH';
const people = (n: number, cap?: (i: number) => 'a' | 'c' | undefined): Look[] => range(n).map((i) => ({ t: 'word', v: AZ[i], ...(cap?.(i) ? { pen: cap(i)! } : {}) }));
const PEV: Record<PK, string> = { a: 'A がえらばれる', ab: 'A と B の2人がえらばれる', ac: 'A が委員長になる', acb: 'A が委員長、B が副委員長になる' };
const pick = kd<Pick>({
  kind: {
    k: 'pick',
    name: '係・委員をえらぶ',
    group: 'えらぶ・ならぶ',
    sub: '2人の係・委員長と副委員長',
    form: '{0} 人から、くじで {a} をえらぶ。\n{b} 確率',
    f: [{ name: '人数', ops: '', size: 's' }],
    o: [
      { name: 'えらび方', items: [{ v: 'kakari', t: '2人の係' }, { v: 'yaku', t: '委員長と副委員長' }] },
      { name: '求めるもの', items: (['a', 'ab', 'ac', 'acb'] as const).map((v) => ({ v, t: PEV[v] })) },
    ],
    ex: [vals('pick', [5], ['kakari', 'a']), vals('pick', [4], ['yaku', 'ac']), vals('pick', [5], ['yaku', 'acb']), vals('pick', [6], ['kakari', 'ab'])],
    note: '人は A、B、C、… と名前をつける（8人まで）',
  },
  read(v) {
    const n = rInt(v.f[0], '人数', { min: 3, max: 8 }),
      yaku = rOpt(v, 0, ['kakari', 'yaku']) === 'yaku',
      to = rOpt(v, 1, ['a', 'ab', 'ac', 'acb']);
    if (!yaku && (to === 'ac' || to === 'acb')) throw no('「2人の係」には、委員長と副委員長の区別がありません。「A がえらばれる」か「A と B の2人がえらばれる」をえらんでください');
    return { n, yaku, to };
  },
  text: (p) => `${p.n}人から${p.yaku ? '委員長と副委員長' : '2人の係'}、${PEV[p.to].replace(/ |、/g, '')}確率`,
  ask: (p) => ({ text: `${range(p.n).map((i) => `$${AZ[i]}$`).join('、')} の $${p.n}$ 人から、くじびきで **${p.yaku ? '委員長と副委員長を1人ずつ' : '2人の係を'}** えらぶ。\n**${PEV[p.to]}** 確率を求めよう。` }),
  start: () => 'えらび方が、全部で何通りか数える',
  solve(p) {
    const b = steps(),
      F: Record<PK, (i: number, j: number) => boolean> = { a: (i, j) => i === 0 || j === 0, ab: (i, j) => i + j === 1, ac: (i) => i === 0, acb: (i, j) => i === 0 && j === 1 };
    const u: PairU = { items: people(p.n), mode: p.yaku ? 'keep' : 'same', hit: F[p.to], rn: p.yaku ? '委員長' : '1人目', cn: p.yaku ? '副委員長' : '2人目', it: '人', alt: `${p.n}人から${p.yaku ? '委員長と副委員長' : '2人'}をえらぶ` };
    const ev = PEV[p.to];
    b.start([pEq(null, null)], { label: `${p.n}人からえらぶ`, desc: p.yaku ? '委員長と副委員長は、ちがう役わり。**順番を区別する**' : '2人の役わりは同じ。**順番は区別しない**', goal: 'えらび方が、全部で何通りか数える', fig: showFig(range(p.n).map((i) => ({ L: { t: 'word', v: AZ[i] } })), `${p.n}人の名前`, { s: 40 }), why: why('順番を区別するかは、どう見分ける？', '2人を **入れかえたとき、結果が変わるか** を考える。', [{ text: '委員長と副委員長：「A が委員長、B が副委員長」と「B が委員長、A が副委員長」は、ちがう結果。→ 区別する。' }, { text: '2人の係：「A と B」と「B と A」は、同じ結果。→ 区別しない。' }], '全部の場合と、当てはまる場合で、区別のしかたをそろえよう。') });
    growPairs(b, u, { goal: 'えらび方が、全部で何通りか数える', first: p.yaku ? '$A$ が委員長のとき' : '1人が $A$ のとき', other: p.yaku ? '副委員長' : 'もう1人' });
    const tot = totOf(u),
      hit = hitsOf(u).length;
    hitPairs(b, u, {
      ev,
      quiz: askN(`${ev}のは、何通り？`, hit, [p.to === 'a' && p.yaku ? [p.n - 1, '副委員長になる場合も「えらばれる」に入るよ'] : p.to === 'a' ? [1, 'もう1人が、だれでもよいよ'] : p.to === 'ab' && p.yaku ? [1, '委員長と副委員長が、入れかわる場合もあるよ'] : p.to === 'ab' ? [2, '係は、順番を区別しないよ'] : null, [tot - hit, 'それは、当てはまらないほうの数だよ']]),
      why: why('どこを見れば、数えられる？', p.to === 'a' ? `A の相手は、A 以外の $${p.n - 1}$ 人。${p.yaku ? 'A が委員長のときと、副委員長のときの、両方がある。' : 'だれと組んでも、A はえらばれている。'}` : p.to === 'ac' ? `A が委員長なら、副委員長はのこりの $${p.n - 1}$ 人の、だれでもよい。` : p.yaku && p.to === 'ab' ? '「A が委員長で B が副」と「B が委員長で A が副」の $2$ 通り。' : '2人が決まっているので、当てはまるのは1つだけ。', [{ fig: pairFig(u, { hits: true, dup: true }) }]),
    });
    const a = finish(b, hit, tot);
    return b.done({ answer: `$${a}$`, check: chk(hit, tot, p.to === 'a' ? `$${p.n}$ 人から $2$ 人だから、えらばれる確率はだれでも $[2/${p.n}]$ と考えても、合っている。\n` : p.to === 'ac' ? `委員長になる確率は、$${p.n}$ 人の、だれでも同じ $[1/${p.n}]$ と考えても、合っている。\n` : ''), doneGoal: '区別のしかたをそろえて、数えられた！' });
  },
});

/* ================ 1年生と2年生から2人 ================ */

type TK = 'each' | 'both' | 'one';
interface Team {
  x: number;
  y: number;
  to: TK;
}
const TEV: Record<TK, string> = { each: '1年生と2年生が1人ずつになる', both: '2人とも1年生になる', one: '少なくとも1人は1年生がえらばれる' };
const team = kd<Team>({
  kind: {
    k: 'team',
    name: '2つの学年から2人',
    group: 'えらぶ・ならぶ',
    sub: '1年生と2年生が1人ずつ',
    form: '1年生 {0} 人と、2年生 {1} 人から、\nくじで2人をえらぶ。\n{a} 確率',
    f: [
      { name: '1年生の人数', ops: '', size: 's' },
      { name: '2年生の人数', ops: '', size: 's' },
    ],
    o: [{ name: '求めるもの', items: (['each', 'both', 'one'] as const).map((v) => ({ v, t: TEV[v] })) }],
    ex: [vals('team', [3, 2], ['each']), vals('team', [2, 3], ['one']), vals('team', [4, 3], ['both'])],
    note: '合わせて3人から8人まで',
  },
  read(v) {
    const x = rInt(v.f[0], '1年生の人数', { min: 1, max: 7 }),
      y = rInt(v.f[1], '2年生の人数', { min: 1, max: 7 });
    if (x + y < 3 || x + y > 8) throw no('人数は、合わせて3人から8人までにしてください');
    return { x, y, to: rOpt(v, 0, ['each', 'both', 'one']) };
  },
  text: (p) => `1年${p.x}人・2年${p.y}人から2人、${TEV[p.to]}確率`,
  ask: (p) => ({ text: `1年生 $${p.x}$ 人と、2年生 $${p.y}$ 人の中から、くじびきで2人の代表をえらぶ。\n**${TEV[p.to]}** 確率を求めよう。` }),
  start: () => '2人のえらび方が、全部で何通りか数える',
  solve(p) {
    const b = steps(),
      N = p.x + p.y,
      one = (i: number): boolean => i < p.x,
      F: Record<TK, (i: number, j: number) => boolean> = { each: (i, j) => one(i) !== one(j), both: (i, j) => one(i) && one(j), one: (i, j) => one(i) || one(j) };
    const items = people(N, (i) => (one(i) ? 'a' : 'c')),
      u: PairU = { items, mode: 'same', hit: F[p.to], rn: '1人目', cn: '2人目', it: '人', alt: `1年生${p.x}人と2年生${p.y}人から2人` },
      ev = TEV[p.to],
      names1 = range(p.x).map((i) => AZ[i]).join('、'),
      names2 = range(p.y, p.x).map((i) => AZ[i]).join('、');
    b.start([pEq(null, null)], { label: '1年生と2年生', desc: `#a{青} の ${names1} が1年生、#c{緑} の ${names2} が2年生`, goal: '2人のえらび方が、全部で何通りか数える', fig: showFig(items.map((L, i) => ({ L, cap: one(i) ? '"1年"' : '"2年"' })), u.alt, { s: 38 }), why: why('なぜ、1人ずつ名前をつけるの？', '「学年」の組で数えると、**起こりやすさがそろわない** から。1人ずつなら、どの組も同じ起こりやすさ。', [{ text: `「1年と1年」「1年と2年」「2年と2年」の3通りだから $[1/3]$、とはいえない。` }, { fig: showFig(items.map((L, i) => ({ L, cap: one(i) ? '"1年"' : '"2年"' })), u.alt, { s: 38 }) }]) });
    growPairs(b, u, { goal: '2人のえらび方が、全部で何通りか数える', first: '1人が $A$ のとき', other: 'もう1人' });
    const tot = totOf(u),
      hit = hitsOf(u).length;
    if (p.to === 'one') {
      const un: PairU = { ...u, hit: (i, j) => !one(i) && !one(j) },
        non = hitsOf(un).length;
      const a = viaNot(b, {
        tot,
        non,
        ev,
        not: '2人とも2年生になる',
        notNg: [['2人とも1年生になる', '「少なくとも1人」は「1人か2人」。1年生が0人なのは、どんなとき？'], ['1年生が1人だけになる', 'それは「少なくとも1人」に入るよ']],
        figNon: pairFig(un, { hits: true, dup: true }),
        cases: '「1年生が1人」と「2人とも1年生」の、両方が入る。',
        descNon: non ? `2年生 $${p.y}$ 人の中の組は、#b{$${non}$ 通り}` : '2年生が1人なので、2人とも2年生になることはない',
        quizNon: askN('2人とも2年生なのは、何通り？', non, [[hit, 'それは、1年生が入るほうの数だよ'], [p.y, '人数ではなく、2人の組の数を数えよう']]),
      });
      return b.done({ answer: `$${a}$`, check: `1年生が入る組を直接数えると、$${hit}$ 通り。$[${hit}/${tot}]$ で、同じ答えになる。`, doneGoal: '反対から考えて、求められた！' });
    }
    hitPairs(b, u, {
      ev,
      ...(p.to === 'each' ? { lines: [ctr(`${p.x}×${p.y}=#b{${hit}}"（通り）"`)] } : {}),
      desc: p.to === 'each' ? `1年生 $${p.x}$ 人のそれぞれに、2年生が $${p.y}$ 人ずつ。#b{$${hit}$ 通り}` : hit ? `1年生 $${p.x}$ 人の中の組は #b{$${hit}$ 通り}` : '1年生が1人なので、2人とも1年生になることはない',
      quiz: askN(`${p.to === 'each' ? '1人ずつになる' : '2人とも1年生な'}のは、何通り？`, hit, [p.to === 'each' ? [N, 'たすのではなく、かけよう'] : [p.x, '人数ではなく、2人の組の数を数えよう'], [tot - hit, 'それは、当てはまらないほうの数だよ']]),
      why: why('どんな組に、色がつくの？', p.to === 'each' ? '#a{青} と #c{緑} が、1つずつの組。' : '#a{青} が、2つの組。', [{ fig: pairFig(u, { hits: true, dup: true }) }]),
    });
    const a = finish(b, hit, tot, { quiz: askP(hit, tot, [[`$[1/${3}]$`, '3つの場合は、起こりやすさがちがうよ']].filter((x) => hit * 3 !== tot || x[0] === '') as [string, string][]) });
    return b.done({ answer: `$${a}$`, check: chk(hit, tot), doneGoal: '1人ずつ区別して、数えられた！' });
  },
});

/* ================ 総当たりの試合 ================ */

interface Match {
  n: number;
  hand: boolean;
}
const match = kd<Match>({
  kind: {
    k: 'match',
    name: '総当たりの試合の数',
    group: 'えらぶ・ならぶ',
    sub: '全部で何試合になる？',
    form: '{0} {a}\n全部で何回になる？',
    f: [{ name: '数', ops: '', size: 's' }],
    o: [{ name: '場面', items: [{ v: 'game', t: 'チームで、どことも1回ずつ試合をする' }, { v: 'hand', t: '人で、だれとも1回ずつ握手をする' }] }],
    ex: [vals('match', [4], ['game']), vals('match', [6], ['game']), vals('match', [5], ['hand'])],
    note: '8つまで',
  },
  read: (v) => ({ n: rInt(v.f[0], '数', { min: 3, max: 8 }), hand: rOpt(v, 0, ['game', 'hand']) === 'hand' }),
  text: (p) => (p.hand ? `${p.n}人が1回ずつ握手すると全部で何回` : `${p.n}チームの総当たり戦は全部で何試合`),
  ask: (p) => ({ text: p.hand ? `$${p.n}$ 人が、おたがいに1回ずつ握手をする。\n握手は、全部で **何回** になる？` : `$${p.n}$ チームが、どのチームとも1回ずつ試合をする（総当たり戦）。\n試合は、全部で **何試合** になる？` }),
  start: (p) => (p.hand ? '握手の組を、もれなく書き出す' : '試合の組を、もれなく書き出す'),
  solve(p) {
    const b = steps(),
      un = p.hand ? '回' : '試合',
      u: PairU = { items: people(p.n), mode: 'same', hit: () => true, rn: '', cn: '', it: p.hand ? '人' : 'チーム', alt: `${p.n}${p.hand ? '人の握手' : 'チームの試合'}の組` },
      tot = totOf(u),
      all = p.n * (p.n - 1),
      grid = (dup: boolean, foot?: string): Scene => gridAll(p.n, dup, foot);
    b.start([ctr(`${p.n}${p.hand ? '"人"' : '"チーム"'}`)], { label: p.hand ? '握手をする人' : '試合をするチーム', desc: `「A と B」と「B と A」は、同じ1${un}`, goal: p.hand ? '握手の組を、もれなく書き出す' : '試合の組を、もれなく書き出す', fig: showFig(range(p.n).map((i) => ({ L: { t: 'word', v: AZ[i] } })), u.alt, { s: 40 }) });
    b.add([ctr(`${p.n}×${p.n - 1}=${all}`)], { label: '表にして、ますを数える', goal: '相手の組み合わせを、表に整理する', desc: `どの行にも、自分以外の $${p.n - 1}$ ますずつ`, fig: grid(false), fresh: true, why: why('なぜ、ななめのますは無いの？', `自分と自分では、${p.hand ? '握手' : '試合'}をしないから。`, [{ fig: grid(false), note: `$${p.n}$ 行のどれも、ますが $${p.n - 1}$ 個` }]), quiz: choose('1つの行に、ますはいくつある？', `$${p.n - 1}$ 個`, [[`$${p.n}$ 個`, `自分とは、${p.hand ? '握手' : '試合'}をしないよ`], [`$${p.n - 2}$ 個`, 'のぞくのは、自分の1つだけだよ']]) });
    b.add([ctr(`${all}÷2=#b{${tot}}`)], {
      label: '同じ組を1回だけ数える',
      goal: '2回ずつ数えている分を、半分にする',
      desc: `「A と B」と「B と A」は同じ。半分の #b{$${tot}$ ${un}}`,
      fig: grid(true),
      why: why('なぜ、2でわるの？', `どの組も、表に **2回ずつ** 出てくるから。`, [{ play: [grid(false, `${p.n}×${p.n - 1}=${all}`), grid(true, `${all}÷2=${tot}`)], ms: 1000 }, { text: '入れかえても同じになるときは、順番を区別しない。' }]),
      quiz: askN(`全部で、何${un}？`, tot, [[all, '「A と B」と「B と A」を、両方数えていないかな？'], [p.n * p.n, `自分とは、${p.hand ? '握手' : '試合'}をしないよ`]], un),
    });
    const ks = range(p.n - 1).map((i) => p.n - 1 - i);
    b.add([ctr(`${ks.join('+')}=#b{${tot}}`)], { label: '行ごとにたしかめる', goal: '別の数え方で、同じになるかを見る', desc: `A の相手は $${p.n - 1}$、B の新しい相手は $${p.n - 2}$、… と1つずつへる`, fig: pairFig(u, { hits: true, dup: true }), fresh: true });
    return b.done({ answer: `$${tot}$ ${un}`, check: `$${ks.join('+')}=${tot}$ と、$${all}÷2=${tot}$。2つの数え方で、同じ数になった。`, doneGoal: '組の数が分かった！' });
  },
});
function gridAll(n: number, dup: boolean, foot?: string): Scene {
  /* 5つまででも、ここでは表で見せる */
  const items = people(n);
  return pairGrid({ items, mode: 'same', hit: () => false, rn: '', cn: '', it: '', alt: `${n}つの総当たりの表` }, dup, foot);
}
function pairGrid(u: PairU, dup: boolean, foot?: string): Scene {
  return gridFig({ rows: u.items, cols: u.items, rn: '', cn: '', val: () => '', hit: () => false, off: (i, j) => (i === j ? 'x' : dup && i > j ? 'd' : null), alt: u.alt }, { dup, ...(foot ? { foot } : {}) });
}
export const DRAW = [ball, lot, pair, pick, team, match];
