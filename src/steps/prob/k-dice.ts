/* さいころ2つ・3つの問題：和や積・2つの目の関係・3つのさいころ・どちらが起こりやすい・ゲームの公平さ。
 * 2つのさいころは、6×6 の表のますに、いつも同じ順番で色をつける。 */
import { Q, type Rat } from '../../core/rational.ts';
import { choose, steps, why, type Builder } from '../../kit/build.ts';
import { ctr, eq, type Line } from '../../kit/line.ts';
import type { Quiz, Why } from '../../kit/theme.ts';
import { rInt, rOpt, vals } from '../../kit/vals.ts';
import { gridEl, txt, type El, type Scene } from '../../figure/scene.ts';
import { at, boxAt, gridFig, paper, PW, rowCounts, showFig, type GridDef, type Look } from './figs.ts';
import { cntLine, askN, askP, chk, COND_ITEMS, COND_KS, COND_NOTE, condHint, condP, condT, D6, finish, kd, listT, no, notFig, ok, pEq, qMx, readCond, reduce, S, sumLine, viaNot, type Cond } from './base.ts';

export const DIE: Look[] = D6.map((n) => ({ t: 'die', n }));
/** 6×6 の表。a がたて（大）、b がよこ（小） */
export const dice2 = (val: (a: number, b: number) => string, hit: (a: number, b: number) => boolean, alt: string, rn: string = '大', cn: string = '小'): GridDef => ({ rows: DIE, cols: DIE, rn, cn, val: (i, j) => val(i + 1, j + 1), hit: (i, j) => hit(i + 1, j + 1), alt });
export const pairs36 = (f: (a: number, b: number) => boolean): [number, number][] => D6.flatMap((a) => D6.filter((b) => f(a, b)).map((b): [number, number] => [a, b]));
export const pairT = ([a, b]: readonly [number, number]): string => `(${a}, ${b})`;
export const twoDice = (a: number = 2, b: number = 5): Scene => showFig([{ L: { t: 'die', n: a }, cap: '"大きいさいころ"' }, { L: { t: 'die', n: b }, cap: '"小さいさいころ"' }], '大小2つのさいころ', { s: 52 });

/** (1, 2) と (2, 1) は、ちがう出方 */
/** 文の中で、a や b を数式の文字にする */
const mathName = (s: string): string => (/^[a-z]$/.test(s) ? ` $${s}$ ` : s);
export function whyPair(rn: string = '大', cn: string = '小'): Why {
  const [r, c] = [rn, cn].map(mathName);
  const g = dice2((a, b) => `(${a}, ${b})`, (a, b) => (a === 1 && b === 2) || (a === 2 && b === 1), '(1, 2) と (2, 1) のますに色をつけた表', rn, cn);
  return why('(1, 2) と (2, 1) は、同じじゃないの？', `**ちがう出方**。「${r.trimStart()}が $1$ で${c}が $2$」と「${r.trimStart()}が $2$ で${c}が $1$」は、表の別のます。`, [{ play: [gridFig(g, { vals: true }), gridFig(g, { vals: true, hits: true })], ms: 900, note: '同じに見えるさいころでも、2つは別のもの。だから、2通りに数える' }], '目の組だけで数えて $21$ 通りとすると、起こりやすさがそろわなくなる。');
}
/** 「表をつくる」：1行 → 36のます */
export function growDice(b: Builder, g: GridDef, goal: string, names: [string, string] = ['大', '小']): void {
  const blank = { ...g, hit: () => false },
    [n0, n1] = names.map(mathName);
  b.group({ label: '表をつくる', goal, desc: '6×6 の表のます1つが、1通り。全部で #a{$36$ 通り}', quiz: askN('2つの目の出方は、全部で何通り？', 36, [[12, '6 と 6 をたすのではなく、「6通りずつが6回」だよ'], [6, 'それは、1つのさいころだけの数だよ'], [21, '(1, 2) と (2, 1) は、別の出方だよ']]) });
  b.step([ctr('6"（通り）"')], { label: '1行だけ考える', desc: `${n0.trimStart()}が $1$ のとき、${n1}の目は $6$ 通り`, fig: gridFig(blank, { rows: 1 }), fresh: true });
  b.step([ctr('6×6=#a{36}"（通り）"'), pEq(null, '36')], { label: '6行ぶん考える', desc: `${n0.trimStart()}の目は $6$ 通り。どの行にも $6$ 通りずつ`, fig: gridFig(blank, {}), why: whyPair(...names) });
}
/** 行ごとに数えてたす式。行が1つだけなら、数だけ */
export function hitLines(g: GridDef, hit: number): Line[] {
  return [sumLine(rowCounts(g)) ?? cntLine(hit)];
}

/* ================ 2つの目の 和・差・積 など ================ */

type Op = 'sum' | 'dif' | 'mul' | 'max' | 'two';
const OPV: Record<Op, (a: number, b: number) => number> = { sum: (a, b) => a + b, dif: (a, b) => Math.abs(a - b), mul: (a, b) => a * b, max: Math.max, two: (a, b) => 10 * a + b };
const OP_T: Record<Op, string> = { sum: '目の和', dif: '目の差', mul: '目の積', max: '大きいほうの目', two: '2けたの整数' };
const OP_ITEMS = (['sum', 'dif', 'mul', 'max', 'two'] as const).map((v) => ({ v, t: v === 'two' ? '大を十の位、小を一の位にした数' : OP_T[v] }));
const opEx: Record<Op, [string, string]> = {
  sum: ['1+4=5', '大が $1$、小が $4$ のますには、和の $5$ を書く'],
  dif: ['4-1=3', '大が $1$、小が $4$ なら、大きいほうから小さいほうをひく'],
  mul: ['1×4=4', '大が $1$、小が $4$ のますには、積の $4$ を書く'],
  max: ['(1, 5)" → "5', '2つの目のうち、大きいほうを書く。同じ目なら、その目'],
  two: ['10×1+5=15', '大が $1$、小が $5$ なら、できる数は $15$'],
};
interface Dice {
  op: Op;
  c: Cond;
}
const condWhy = (p: Dice, g: GridDef, hs: [number, number][]): Why => {
  const f = OPV[p.op];
  if (p.op === 'sum' && p.c.c === 'eq' && hs.length > 1) return why('なぜ、ななめにならぶの？', '大の目が $1$ ふえると、小の目が $1$ へれば、和は変わらないから。', [{ fig: gridFig(g, { vals: true, hits: true }), note: `${listT(hs.map(pairT), 6)}` }], '表のはしまで、ななめに見ると、数えもれがない。');
  const zero = D6.some((a) => D6.some((b) => f(a, b) === 0));
  /* 「ちょうど n」のときは、その計算ならではの、さがし方を見せる */
  const n = p.c.n,
    pic = { fig: gridFig(g, { vals: true, hits: true }), note: '色のますの、ならび方を見よう' };
  if (p.c.c === 'eq' && hs.length && p.op === 'dif')
    return n === 0
      ? why('差が 0 って、どんなとき？', '2つの目が **同じ** とき。(1, 1) から (6, 6) まである。', [pic])
      : why(`差が${n}の組は、どうさがすの？`, `大のほうが $${n}$ 大きい組と、小のほうが $${n}$ 大きい組の、**両方** をさがす。`, [{ lines: [ctr(`"大が大きい："${hs.filter(([a, b]) => a > b).length}"通り"`), ctr(`"小が大きい："${hs.filter(([a, b]) => a < b).length}"通り"`)] }, pic], '片方だけを数えて、半分にしてしまわないように。');
  if (p.c.c === 'eq' && hs.length && p.op === 'mul') return why(`積が${n}の組は、どうさがすの？`, `**かけると $${n}$ になる** 2つの目の組を考える。${hs.some(([a, b]) => a !== b) ? '大と小を入れかえた組も、別に数える。' : ''}`, [{ lines: hs.map(([a, b]) => ctr(`${a}×${b}=${n}`)) }, pic], '$6$ より大きい数は、さいころの目に無い。');
  if (p.c.c === 'eq' && hs.length && p.op === 'max') return why(n > 1 ? 'なぜ、かぎの形になるの？' : 'なぜ、1つだけなの？', `片方が $${n}$ で、もう片方が **$${n}$ 以下** の組だから。`, [pic], n > 1 ? `$(${n}, ${n})$ を、2回数えないように。` : undefined);
  return why(`${condT(p.c).replace(/\$| /g, '')}は、どうさがすの？`, condHint(p.c, zero), [{ fig: gridFig(g, { vals: true }), note: '数を全部書いてから、上の行から順に見ていく' }, ...(p.c.c === 'prime' ? [{ text: '$2$、$3$、$5$、$7$、$11$、$13$、… が素数。' }] : [])], p.c.c === 'ge' || p.c.c === 'le' ? `ちょうど $${p.c.n}$ のますも、忘れずに色をつけよう。` : undefined);
};
const dice = kd<Dice>({
  kind: {
    k: 'dice',
    name: '目の和・差・積',
    group: 'さいころ2つ・3つ',
    sub: '目の和が5になる など',
    form: '大小2つのさいころを同時に投げる。\n{a} が {0} {b} 確率',
    f: [{ name: '条件の数', ops: '', size: 's' }],
    o: [{ name: '計算', items: OP_ITEMS }, { name: '条件', items: COND_ITEMS }],
    ex: [vals('dice', [5], ['sum', 'eq']), vals('dice', [12], ['mul', 'ge']), vals('dice', [2], ['dif', 'eq']), vals('dice', [3], ['two', 'mul']), vals('dice', [''], ['sum', 'prime'])],
    note: COND_NOTE,
  },
  read(v) {
    const c = readCond(v, 0, rOpt(v, 1, COND_KS));
    return { op: rOpt(v, 0, ['sum', 'dif', 'mul', 'max', 'two']), c };
  },
  text: (p) => `大小2つのさいころで、${OP_T[p.op]}が${condP(p.c)}になる確率`,
  ask: (p) => ({ text: `大小2つのさいころを同時に投げる。\n${p.op === 'two' ? '大きいさいころの目を十の位、\n小さいさいころの目を一の位として、\n2けたの整数をつくる。\nこの整数' : `**${OP_T[p.op]}**`}が **${condT(p.c)}** になる確率を求めよう。` }),
  start: () => '目の出方が、全部で何通りか数える',
  solve(p) {
    const b = steps(),
      f = OPV[p.op],
      hs = pairs36((x, y) => ok(p.c, f(x, y))),
      hit = hs.length,
      g = dice2((x, y) => S(f(x, y)), (x, y) => ok(p.c, f(x, y)), `大小2つのさいころの、${OP_T[p.op]}の表`),
      nm = OP_T[p.op],
      zero = p.op === 'dif';
    b.start([pEq(null, null)], { label: '2つのさいころ', desc: '2つを「大」「小」と区別して、表に整理しよう', goal: '目の出方が、全部で何通りか数える', fig: twoDice(p.op === 'mul' ? 3 : 2, p.op === 'mul' ? 4 : 5) });
    growDice(b, g, '目の出方が、全部で何通りか数える');
    b.group({ label: '表をうめる', goal: `どのますにも、${nm}を書く`, desc: `36のます全部に、${nm}を書く`, quiz: fillQuiz(p.op) });
    b.step([ctr(opEx[p.op][0])], { label: '1行目をうめる', desc: opEx[p.op][1], fig: gridFig({ ...g, hit: () => false }, { rows: 1, vals: true }), fresh: true });
    b.step([pEq(null, '36')], { label: '全部のますをうめる', desc: 'ならび方のきまりに気づくと、速くうめられる', fig: gridFig(g, { vals: true }), why: fillWhy(p.op, g), fresh: true });
    b.add(hitLines(g, hit), {
      label: '条件に合うますを数える',
      goal: `${condT(p.c)}のますに、色をつけて数える`,
      desc: hit ? `${nm}が${condT(p.c)}のますは #b{$${hit}$ 通り}` : `${nm}が${condT(p.c)}になるますは、1つもない`,
      fig: gridFig(g, { vals: true, hits: true }),
      why: condWhy(p, g, hs),
      quiz: askN(`${nm}が${condT(p.c)}のますは、いくつ？`, hit, [
        p.c.c === 'ge' || p.c.c === 'le' ? [pairs36((x, y) => ok(p.c, f(x, y)) && f(x, y) !== p.c.n).length, `ちょうど $${p.c.n}$ のますも、入るよ`] : null,
        p.c.c === 'prime' ? [pairs36((x, y) => ok(p.c, f(x, y)) || f(x, y) === 1).length, '1 は素数ではないよ'] : null,
        zero && p.c.c === 'mul' ? [pairs36((x, y) => f(x, y) > 0 && ok(p.c, f(x, y))).length, `$0$ も $${p.c.n}$ の倍数だよ`] : null,
        p.op !== 'two' ? [D6.reduce((s, x) => s + D6.filter((y) => y >= x && ok(p.c, f(x, y))).length, 0), '(1, 2) と (2, 1) のような組を、1つにまとめていないかな？'] : null,
      ], '個', '上の行から順に、数えなおしてみよう'),
    });
    const a = finish(b, hit, 36, { quiz: askP(hit, 36, hit && hit !== 36 ? [[`$[${hit}/12]$`, '全部の場合は、12通りではなく36通りだよ']] : []) });
    return b.done({ answer: `$${a}$`, check: chk(hit, 36, hit && hit <= 6 ? `色のついた組は ${listT(hs.map(pairT), 6)}。\n` : ''), doneGoal: '表を使って、確率が出た！' });
  },
});
function fillQuiz(op: Op): Quiz[] {
  const q = (t: string, a: number, ng: [number, string][]): Quiz[] => choose(t, `$${a}$`, ng.map(([n, w]) => [`$${n}$`, w]));
  if (op === 'sum') return q('大が 3、小が 4 のますに入る数は？', 7, [[12, 'かけ算ではなく、和だからたし算だよ'], [34, '数をならべるのではなく、たそう'], [1, 'それは差だよ']]);
  if (op === 'dif') return q('大が 2、小が 6 のますに入る数は？', 4, [[8, 'それは和だよ'], [3, '大きいほうの 6 から、2 をひこう']]);
  if (op === 'mul') return q('大が 3、小が 4 のますに入る数は？', 12, [[7, 'それは和だよ'], [34, '数をならべるのではなく、かけよう']]);
  if (op === 'max') return q('大が 2、小が 6 のますに入る数は？', 6, [[2, '「大きいさいころの目」ではなく「大きいほうの目」だよ'], [8, 'たさずに、大きいほうの目を書こう']]);
  return q('大が 3、小が 1 のとき、できる整数は？', 31, [[13, '十の位が、大きいさいころの目だよ'], [4, 'たすのではなく、十の位と一の位にならべよう']]);
}
function fillWhy(op: Op, g: GridDef): Why {
  const T: Record<Op, [string, string]> = {
    sum: ['右へ1つ、下へ1つ動くと、和が $1$ ずつふえる。', '同じ和は、ななめにならぶ'],
    dif: ['左上から右下へのななめは、2つの目が同じなので差が $0$。', '$0$ の両がわに、同じ数がならぶ'],
    mul: ['かけ算の九九の表と、同じならび方。', '1行目は1のだん、2行目は2のだん'],
    max: ['同じ数のますは、かぎの形にならぶ。', '同じ目のますも、忘れずに'],
    two: ['行の番号が十の位、列の番号が一の位。', '$17$ や $20$ のように、$7$ 以上や $0$ の数字は出てこない'],
  };
  return why('全部うめないと、だめなの？', `慣れるまでは、**全部うめる** のがいちばん確実。${T[op][0]}`, [{ fig: gridFig(g, { vals: true }), note: T[op][1] }]);
}

/* ================ 2つの目の関係 ================ */

type PK = 'same' | 'diff' | 'gt' | 'one' | 'ge' | 'even' | 'odd' | 'divi';
interface Pair {
  to: PK;
  n: number;
}
const pairOk = (p: Pair) => (a: number, b: number): boolean => ({ same: a === b, diff: a !== b, gt: a > b, one: a === p.n || b === p.n, ge: a >= p.n && b >= p.n, even: a % 2 === 0 && b % 2 === 0, odd: a % 2 === 1 && b % 2 === 1, divi: a % b === 0 })[p.to];
const pairEv = (p: Pair): string => ({ same: '2つとも同じ目が出る', diff: '2つの目がちがう', gt: '大の目が、小の目より大きい', one: `少なくとも1つは $${p.n}$ の目が出る`, ge: `2つとも $${p.n}$ 以上の目が出る`, even: '2つとも偶数の目が出る', odd: '2つとも奇数の目が出る', divi: '大の目が、小の目でわり切れる' })[p.to];
const dpair = kd<Pair>({
  kind: {
    k: 'dpair',
    name: '2つの目の関係',
    group: 'さいころ2つ・3つ',
    sub: '同じ目・少なくとも1つ',
    form: '大小2つのさいころを同時に投げる。\n（数 {0} ）{a} 確率',
    f: [{ name: '目の数', ops: '', size: 's' }],
    o: [{ name: '条件', items: [{ v: 'same', t: '2つとも同じ目が出る' }, { v: 'diff', t: '2つの目がちがう' }, { v: 'gt', t: '大の目が小の目より大きい' }, { v: 'one', t: '少なくとも1つは（数）の目' }, { v: 'ge', t: '2つとも（数）以上の目' }, { v: 'even', t: '2つとも偶数の目' }, { v: 'odd', t: '2つとも奇数の目' }, { v: 'divi', t: '大の目が小の目でわり切れる' }] }],
    ex: [vals('dpair', [''], ['same']), vals('dpair', [6], ['one']), vals('dpair', [''], ['gt']), vals('dpair', [''], ['diff']), vals('dpair', [''], ['divi'])],
    note: '数の欄は、「（数）」のある条件のときだけ使う（1〜6）',
  },
  read(v) {
    const to = rOpt(v, 0, ['same', 'diff', 'gt', 'one', 'ge', 'even', 'odd', 'divi']),
      use = to === 'one' || to === 'ge';
    if (use && !v.f[0].length) throw no('目の数が空です。1 から 6 までの数を入れてください');
    return { to, n: use ? rInt(v.f[0], '目の数', { min: 1, max: 6 }) : 0 };
  },
  text: (p) => `大小2つのさいころで、${pairEv(p).replace(/\$| |、/g, '')}確率`,
  ask: (p) => ({ text: `大小2つのさいころを同時に投げる。\n**${pairEv(p)}** 確率を求めよう。` }),
  start: () => '目の出方が、全部で何通りか数える',
  solve(p) {
    const b = steps(),
      f = pairOk(p),
      hs = pairs36(f),
      hit = hs.length,
      ev = pairEv(p),
      g = dice2((x, y) => `(${x}, ${y})`, f, `大小2つのさいころの表。${ev.replace(/\$/g, '')}ますをさがす`);
    b.start([pEq(null, null)], { label: '2つのさいころ', desc: '(大の目, 小の目) の順に書いて、表に整理しよう', goal: '目の出方が、全部で何通りか数える', fig: p.to === 'same' ? twoDice(3, 3) : p.to === 'one' ? twoDice(p.n, p.n === 2 ? 5 : 2) : twoDice(4, 2) });
    growDice(b, g, '目の出方が、全部で何通りか数える');
    if (p.to === 'diff' || p.to === 'one') {
      const not = p.to === 'diff' ? '2つとも同じ目が出る' : `$${p.n}$ の目が1つも出ない`,
        notP = not,
        nf = (x: number, y: number): boolean => !f(x, y),
        gn = { ...g, hit: (i: number, j: number) => nf(i + 1, j + 1) },
        non = 36 - hit;
      const a = viaNot(b, {
        tot: 36,
        non,
        ev: ev.replace(/\$ ?/g, '').replace(/ /g, ''),
        not: notP.replace(/\$ ?/g, '').replace(/ /g, ''),
        notNg: p.to === 'one' ? [[`2つとも${p.n}の目が出る`, '「少なくとも1つ」は「1つか2つ」。そうでないのは、いくつのとき？'], [`${p.n}の目が1つだけ出る`, 'それは「少なくとも1つ」に入るよ']] : [['大の目のほうが大きい', '「ちがう」ではないのは、どんなとき？'], ['2つとも偶数の目が出る', '「ちがう」ではないのは、どんなとき？']],
        figNon: gridFig(gn, { vals: true, hits: true }),
        cases: p.to === 'one' ? `「大だけ $${p.n}$」「小だけ $${p.n}$」「2つとも $${p.n}$」の3つの場合が、まじっている。` : `「ちがう目」は $${hit}$ 通りもあって、数えるのがたいへん。`,
        descNon: p.to === 'one' ? `大も小も、$${p.n}$ 以外の $5$ 通りずつ` : '同じ目は、ななめの $6$ 通り',
        linesNon: [ctr(p.to === 'one' ? '5×5=#b{25}"（通り）"' : '1+1+1+1+1+1=#b{6}"（通り）"')],
        quizNon: askN(`「${notP.replace(/\$ ?/g, '').replace(/ /g, '')}」のは、何通り？`, non, p.to === 'one' ? [[10, '5 と 5 をたすのではなく、かけよう'], [35, `$${p.n}$ の行と列の、両方をのぞこう`]] : [[1, '(1, 1) のほかにも、あるよ']]),
      });
      return b.done({ answer: `$${a}$`, check: p.to === 'one' ? `直接数えると、大が $${p.n}$ の $6$ 通りと、小が $${p.n}$ の $6$ 通りで、重なりは1つ。\n$6+6-1=11$ で、$[11/36]$。同じ答え。` : `直接数えると、どの行にも $5$ 通りずつ。\n$5×6=30$ で、$[30/36]=[5/6]$。同じ答え。`, doneGoal: '反対から考えて、求められた！' });
    }
    const W: Record<'same' | 'gt' | 'ge' | 'even' | 'odd' | 'divi', [string, string, string]> = {
      same: ['同じ目は、なぜ6通りなの？', '(1, 1) から (6, 6) まで、**目の数だけ** ある。', '表のななめに、まっすぐならぶ'],
      gt: ['大のほうが大きいのは、半分じゃないの？', '同じ目の $6$ 通りがあるので、**半分より少ない**。残りの $30$ 通りの半分が、大のほうが大きい場合。', '同じ目のななめを境に、左下が「大のほうが大きい」'],
      ge: ['2つとも条件に合うますは、どこ？', '行も列も、条件に合う目のところ。**たて × よこ** で数えられる。', `大も小も、$${p.n}$ 以上の $${7 - p.n}$ 通りずつ`],
      even: ['2つとも条件に合うますは、どこ？', '行も列も、偶数のところ。**たて × よこ** で数えられる。', '大も小も、$2$、$4$、$6$ の $3$ 通りずつ'],
      odd: ['2つとも条件に合うますは、どこ？', '行も列も、奇数のところ。**たて × よこ** で数えられる。', '大も小も、$1$、$3$、$5$ の $3$ 通りずつ'],
      divi: ['わり切れる組は、どうさがすの？', '小の目が、**大の目の約数** になっている組をさがす。', '行ごとに、大の目の約数を考える'],
    };
    const w = W[p.to as keyof typeof W];
    b.add(p.to === 'ge' || p.to === 'even' || p.to === 'odd' ? [ctr(`${p.to === 'ge' ? `${7 - p.n}×${7 - p.n}` : '3×3'}=#b{${hit}}"（通り）"`)] : hitLines(g, hit), {
      label: '条件に合うますを数える',
      goal: `表の中から、「${ev}」ますをさがす`,
      desc: `${ev}のは #b{$${hit}$ 通り}`,
      fig: gridFig(g, { vals: true, hits: true }),
      why: why(w[0], w[1], [{ fig: gridFig(g, { vals: true, hits: true }), note: w[2] }]),
      quiz: askN(`${ev}ますは、いくつ？`, hit, [p.to === 'same' ? [1, '(1, 1) のほかにも、あるよ'] : p.to === 'gt' ? [18, '同じ目のますは、入らないよ'] : p.to === 'divi' ? [8, 'わる数が $1$ のときも、同じ数どうしのときも、わり切れるよ'] : [2 * Math.round(Math.sqrt(hit)), 'たすのではなく、たて × よこで数えよう'], p.to === 'gt' ? [21, '同じ目のますは、入らないよ'] : null], '個', '上の行から順に、数えなおしてみよう'),
    });
    const a = finish(b, hit, 36, { quiz: askP(hit, 36, hit !== 36 ? [[`$[${hit}/12]$`, '全部の場合は、12通りではなく36通りだよ']] : []) });
    return b.done({ answer: `$${a}$`, check: chk(hit, 36, p.to === 'gt' ? '「小のほうが大きい」も $15$ 通り、「同じ目」が $6$ 通り。\n' : ''), doneGoal: '表を使って、確率が出た！' });
  },
});

/* ================ 3つのさいころ ================ */

/** 6×6 の表を6枚ならべて、216通りを全部見せる */
export function dice3Fig(hit: (a: number, b: number, c: number) => boolean, st: { upto?: number; hits?: boolean; cnt?: boolean }, alt: string): Scene {
  /* 方眼の線は c の倍数の所に引かれるので、表の左上も c の倍数にそろえる */
  const c = 16,
    w = c * 6,
    gx = c,
    els: El[] = [];
  for (let k = 0; k < (st.upto ?? 6); k++) {
    const x = (k % 3) * (w + gx),
      y = c + Math.floor(k / 3) * (w + 2 * c);
    let n = 0;
    els.push(boxAt(`bg${k}`, x, y, w, w, { pen: 'a', fill: 0.12, w: 1.2 }));
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 6; j++)
        if (hit(k + 1, i + 1, j + 1)) {
          n++;
          if (st.hits) els.push(boxAt(`h${k}-${i}-${j}`, x + j * c, y + i * c, c, c, { pen: 'b', fill: 0.6, line: false }));
        }
    els.push(gridEl(`g${k}`, { x0: x, x1: x + w, y0: -(y + w), y1: -y }, c, c, { pen: 'g', o: 0.7, enter: 'none' }), txt(`t${k}`, at(x + w / 2, y - 9), st.cnt ? `"A が${k + 1}："#b{${n}}"通り"` : `"A が${k + 1}"`, { size: 12.5, bold: !!st.cnt }));
  }
  els.push(txt('foot', at(PW / 2, 2 * w + 3 * c + 14), '"どの表も、たてが B、よこが C の目"', { size: 13 }));
  return paper(els, 2 * w + 3 * c + 24, alt);
}
const sum3 = (n: number, c: Cond['c'] = 'eq') => (a: number, b: number, d: number): boolean => ok({ c, n }, a + b + d);
const count3 = (h: (a: number, b: number, c: number) => boolean): number[] => D6.map((a) => pairs36((b, c) => h(a, b, c)).length);
/** 和が n になる、目の組（小さい順）と、ならべ方の数 */
const parts3 = (n: number): [string, number][] => D6.flatMap((a) => D6.filter((b) => b >= a).flatMap((b) => { const c = n - a - b; return c >= b && c <= 6 ? [[`${a}、${b}、${c}`, a === b && b === c ? 1 : a === b || b === c ? 3 : 6] as [string, number]] : []; }));
function whyParts(n: number): Why {
  const ps = parts3(n);
  return why('目の組だけを数えては、だめ？', 'だめ。同じ組でも、**どのさいころがどの目か** で、出方がいくつもあるから。', [{ lines: ps.slice(0, 7).map(([t, k]) => ctr(`(${t.replace(/、/g, ', ')})"："${k}"通り"`)), note: ps.length ? `3つともちがう目なら $6$ 通り、2つ同じなら $3$ 通り、3つ同じなら $1$ 通り。全部で $${ps.reduce((s, x) => s + x[1], 0)}$ 通り` : `和が $${n}$ になる組は無い` }], '3つのさいころを、A・B・C と区別して数えよう。');
}
const why216 = (): Why => why('なぜ、6を3回かけるの？', 'A の目それぞれに、B と C の表（$36$ 通り）が1枚ずつある。それが $6$ 枚ぶん。', [{ play: [1, 2, 4, 6].map((u) => dice3Fig(() => false, { upto: u }, `6×6の表が${u}枚`)), ms: 700, note: '小さなます1つが、1通り' }], '$6+6+6=18$ や、$36+6$ ではない。');
function grow3(b: Builder): void {
  b.add([ctr('6×6×6=#a{216}"（通り）"'), pEq(null, '216')], { label: '全部の場合を数える', goal: '3つの目の出方が、全部で何通りか数える', desc: 'A の目ごとに、B と C の表が1枚ずつ。$36×6$ で #a{$216$ 通り}', fig: dice3Fig(() => false, {}, 'A の目ごとの、B と C の表が6枚。全部で216のます'), why: why216(), quiz: askN('3つの目の出方は、全部で何通り？', 216, [[18, '6通りずつふえるのではなく、6倍になるよ'], [36, 'それは、2つのときの数だよ']]) });
}
const show3 = (): Scene => showFig([{ L: { t: 'die', n: 2 }, cap: '"A"' }, { L: { t: 'die', n: 4 }, cap: '"B"' }, { L: { t: 'die', n: 3 }, cap: '"C"' }], '3つのさいころ A、B、C', { s: 50 });
interface D3 {
  c: Cond;
}
const dice3 = kd<D3>({
  kind: {
    k: 'dice3',
    name: '3つのさいころ',
    group: 'さいころ2つ・3つ',
    sub: '目の和が10になる',
    form: '3つのさいころを同時に投げる。\n目の和が {0} {a} 確率',
    f: [{ name: '目の和', ops: '', size: 's' }],
    o: [{ name: '条件', items: [{ v: 'eq', t: 'になる' }, { v: 'ge', t: '以上になる' }, { v: 'le', t: '以下になる' }] }],
    ex: [vals('dice3', [9], ['eq']), vals('dice3', [10], ['eq']), vals('dice3', [16], ['ge']), vals('dice3', [5], ['le'])],
  },
  read: (v) => ({ c: { c: rOpt(v, 0, ['eq', 'ge', 'le']), n: rInt(v.f[0], '目の和', { min: 1, max: 20 }) } }),
  text: (p) => `3つのさいころの目の和が${condP(p.c)}になる確率`,
  ask: (p) => ({ text: `3つのさいころ A、B、C を同時に投げる。\n目の和が **${condT(p.c)}** になる確率を求めよう。` }),
  start: () => '3つの目の出方が、全部で何通りか数える',
  solve(p) {
    const b = steps(),
      h = sum3(p.c.n, p.c.c),
      cs = count3(h),
      hit = cs.reduce((x, y) => x + y, 0),
      alt = `A の目ごとの、B と C の表。和が${condP(p.c)}のますに色がついている`,
      a0 = cs.findIndex((x) => x > 0) + 1,
      word = p.c.c === 'eq' ? '' : p.c.c === 'ge' ? '以上' : '以下';
    b.start([pEq(null, null)], { label: '3つのさいころ', desc: 'さいころに A、B、C と名前をつけて、区別して数えよう', goal: '3つの目の出方が、全部で何通りか数える', fig: show3() });
    grow3(b);
    b.group({ label: 'A の目ごとに数える', goal: '和が条件に合うますを、表ごとに数える', desc: `A の目で場合を分けて、全部で #b{$${hit}$ 通り}`, quiz: a0 ? choose(`A が $${a0}$ のとき、B と C の和がいくつならよい？`, `$${p.c.n - a0}$${word}`, [[`$${p.c.n}$${word}`, `A の $${a0}$ も、たすことを思い出そう`], [`$${p.c.n + a0}$${word}`, `全体の $${p.c.n}$ から、A の目をひこう`]]) : askN('当てはまるのは、何通り？', 0, [[1, '3つの目の和は、いくつからいくつまでかな？']]) });
    if (a0) b.step([ctr(`${p.c.n}-${a0}=${p.c.n - a0}`)], { label: 'A の目を1つ決める', desc: `A が $${a0}$ なら、B と C の和は $${p.c.n - a0}$${word ? ` ${word}` : ''}`, fig: dice3Fig((x, y, z) => x === a0 && h(x, y, z), { hits: true }, `A が${a0}のときのますに色がついている`), fresh: true });
    b.step([hit ? ctr(`${cs.join('+')}=#b{${hit}}"（通り）"`) : cntLine(0)], { label: '6枚の表を、全部数える', desc: hit ? `A が $1$ から $6$ のときを、順にたす` : '3つの目の和は $3$ から $18$ まで。当てはまるますは無い', fig: dice3Fig(h, { hits: true, cnt: true }, alt), why: p.c.c === 'eq' ? whyParts(p.c.n) : why('A の目で分けると、なぜ楽なの？', 'A を決めてしまえば、残りは **2つのさいころの表** と同じになるから。', [{ fig: dice3Fig(h, { hits: true, cnt: true }, alt), note: '表が1枚変わるたびに、色のますの列がずれていく' }]) });
    const a = finish(b, hit, 216, { quiz: askP(hit, 216, hit ? [[`$[${hit}/36]$`, '3つのさいころだから、全部は216通りだよ']] : []) });
    const lo = p.c.c === 'eq' && p.c.n >= 3 && p.c.n <= 18;
    return b.done({ answer: `$${a}$`, check: chk(hit, 216, lo ? `向かい合う目の和は $7$。だから、和が $${p.c.n}$ と和が $${21 - p.c.n}$ は、同じ $${hit}$ 通りになる。\n` : ''), doneGoal: '216通りから、確率が出た！' });
  },
});

/* ================ どちらが起こりやすい？ ================ */

/** 2つの数を、棒の長さでくらべる */
export function cmpFig(a: { t: string; n: number }, b: { t: string; n: number }, tot: number, alt: string, foot?: string): Scene {
  const m = Math.max(a.n, b.n, 1);
  const bar = (id: string, x: { t: string; n: number }, y: number, pen: 'a' | 'b'): El[] => [txt(`${id}t`, at(2, y), x.t, { size: 14, anchor: 'l' }), boxAt(`${id}b`, 0, y + 12, Math.max(3, (230 * x.n) / m), 26, { pen, fill: 0.4, w: 1.5 }), txt(`${id}v`, at(Math.max(3, (230 * x.n) / m) + 8, y + 25), `[${x.n}/${tot}]`, { size: 14, anchor: 'l' })];
  return paper([...bar('A', a, 10, 'a'), ...bar('B', b, 76, 'b'), ...(foot ? [txt('foot', at(PW / 2, 134), foot, { size: 14, bold: true })] : [])], foot ? 146 : 124, alt);
}
interface Comp {
  k: 2 | 3;
  x: number;
  y: number;
}
const comp = kd<Comp>({
  kind: {
    k: 'comp',
    name: 'どちらが起こりやすい',
    group: 'さいころ2つ・3つ',
    sub: '目の和が9と10、どっち？',
    form: '{a} のさいころを同時に投げる。\n目の和が {0} と {1} では、\nどちらが起こりやすい？',
    f: [
      { name: '1つめの和', ops: '', size: 's' },
      { name: '2つめの和', ops: '', size: 's' },
    ],
    o: [{ name: 'さいころの数', items: [{ v: 'n2', t: '2つ' }, { v: 'n3', t: '3つ' }] }],
    ex: [vals('comp', [6, 9], ['n2']), vals('comp', [9, 10], ['n3']), vals('comp', [5, 9], ['n2'])],
  },
  read(v) {
    const k = rOpt(v, 0, ['n2', 'n3']) === 'n2' ? 2 : 3,
      o = { min: k, max: 6 * k };
    const x = rInt(v.f[0], '1つめの和', o),
      y = rInt(v.f[1], '2つめの和', o);
    if (x === y) throw no('2つの和が同じです。ちがう数にしてください');
    return { k, x, y };
  },
  text: (p) => `さいころ${p.k}つの和、${p.x}と${p.y}はどちらが出やすい`,
  ask: (p) => ({ text: `${p.k === 2 ? '大小2つ' : 'A、B、C の3つ'}のさいころを同時に投げる。\n目の和が **$${p.x}$ になる** ことと、**$${p.y}$ になる** ことでは、どちらが起こりやすい？\n確率を使って説明しよう。` }),
  start: () => '2つの確率を求めて、くらべる',
  solve(p) {
    const b = steps(),
      tot = p.k === 2 ? 36 : 216;
    const cnt = (n: number): number => (p.k === 2 ? pairs36((a, c) => a + c === n).length : count3(sum3(n)).reduce((x, y) => x + y, 0));
    const X = cnt(p.x),
      Y = cnt(p.y);
    const g = (n: number): GridDef => dice2((a, c) => S(a + c), (a, c) => a + c === n, `目の和の表。和が${n}のますに色がついている`);
    const fig = (n: number): Scene => (p.k === 2 ? gridFig(g(n), { vals: true, hits: true }) : dice3Fig(sum3(n), { hits: true, cnt: true }, `和が${n}のますに色がついている`));
    const sumOf = (n: number): Line[] => (p.k === 2 ? [] : [ctr(`${count3(sum3(n)).join('+')}=#b{${cnt(n)}}"（通り）"`)]);
    b.start([ctr(`"和が "${p.x}"　と　和が "${p.y}`)], { label: '2つのことがら', desc: '「なんとなく」ではなく、確率の値を出してくらべよう', goal: '目の出方が、全部で何通りか数える', fig: p.k === 2 ? twoDice() : show3() });
    if (p.k === 2) growDice(b, g(p.x), '目の出方が、全部で何通りか数える');
    else grow3(b);
    const one = (n: number, k: number, nth: string): void => {
      b.add([...sumOf(n), pEq(S(k), S(tot), `和が ${n} の確率`)], {
        label: `和が${n}の確率`,
        goal: `${nth}、和が $${n}$ になる確率を求める`,
        desc: `和が $${n}$ になるのは #b{$${k}$ 通り}`,
        fig: fig(n),
        fresh: true,
        why: p.k === 3 ? whyParts(n) : why(`和が${n}は、なぜ${k}通りなの？`, `大の目を $1$ から順に決めて、小の目が $1$ から $6$ に入るものを数える。`, [{ lines: pairs36((a, c) => a + c === n).slice(0, 6).map(([a, c]) => ctr(`${a}+${c}=${n}`)) }], '(1, 5) と (5, 1) のように、順番がちがうものも別に数える。'),
        quiz: askN(`和が $${n}$ になるのは、何通り？`, k, [p.k === 3 ? [parts3(n).length, '目の組だけでなく、どのさいころの目かも区別しよう'] : [pairs36((a, c) => a + c === n && a <= c).length, '大と小を入れかえた出方も、数えよう'], p.k === 3 ? [Math.max(1, k - 3), '6枚の表を、順にたしてみよう'] : null]),
      });
    };
    one(p.x, X, 'まず');
    one(p.y, Y, '次に');
    const win = X > Y ? p.x : p.y,
      rel = X === Y ? '=' : X > Y ? '>' : '<';
    const F = cmpFig({ t: `"和が "${p.x}`, n: X }, { t: `"和が "${p.y}`, n: Y }, tot, `和が${p.x}は${X}通り、和が${p.y}は${Y}通りの棒`, X === Y ? '"同じ長さ"' : `"和が "${win}" のほうが長い"`);
    b.add([ctr(`[${X}/${tot}]${rel}[${Y}/${tot}]`)], {
      label: '2つの確率をくらべる',
      goal: 'どちらの確率が大きいかを決める',
      desc: X === Y ? '分子が同じ。起こりやすさは同じ' : `分母が同じなので、分子の大きいほうが起こりやすい。和が $${win}$ のほう`,
      fig: F,
      fresh: true,
      why: why('説明には、何を書けばいいの？', '**2つの確率の値** と、**くらべた結果** の両方を書く。', [{ text: `書き方の例：「和が $${p.x}$ になる確率は $[${X}/${tot}]$、和が $${p.y}$ になる確率は $[${Y}/${tot}]$。${X === Y ? '2つの確率は等しいので、起こりやすさは同じ。' : `$[${Math.max(X, Y)}/${tot}]>[${Math.min(X, Y)}/${tot}]$ なので、和が $${win}$ のほうが起こりやすい。`}」` }], '「多いから」だけでは、理由にならない。確率の値を書こう。'),
      quiz: choose('起こりやすいのは、どちら？', X === Y ? '同じ' : `和が $${win}$`, [[`和が $${X === Y ? p.x : win === p.x ? p.y : p.x}$`, '分母は同じ。分子をくらべよう'], [X === Y ? `和が $${p.y}$` : '同じ', '分母は同じ。分子をくらべよう']]),
    });
    return b.done({ answer: X === Y ? `起こりやすさは同じ（どちらも $[${X}/${tot}]$）` : `和が $${win}$ のほうが起こりやすい（$[${Math.max(X, Y)}/${tot}]>[${Math.min(X, Y)}/${tot}]$）`, check: p.k === 2 ? `2つのさいころでは、和が $7$ のときがいちばん多く、$7$ からはなれるほど少なくなる。$7$ からのはなれ方は、$${p.x}$ と $${p.y}$ で、順に $${Math.abs(p.x - 7)}$ と $${Math.abs(p.y - 7)}$。` : `3つのさいころでは、和が $10$ と $11$ のときがいちばん多く、そこからはなれるほど少なくなる。`, doneGoal: '確率を根拠に、説明できた！' });
  },
});

/* ================ ゲームは公平？ ================ */

interface Game {
  op: 'sum' | 'dif' | 'mul';
  c: Cond;
}
const game = kd<Game>({
  kind: {
    k: 'game',
    name: 'ゲームは公平？',
    group: 'さいころ2つ・3つ',
    sub: '勝つ確率をくらべる',
    form: '大小2つのさいころを投げる。\n{a} が {0} {b} ときは A の勝ち、\nそれ以外は B の勝ち。公平？',
    f: [{ name: '条件の数', ops: '', size: 's' }],
    o: [{ name: '計算', items: OP_ITEMS.slice(0, 3) }, { name: '条件', items: COND_ITEMS }],
    ex: [vals('game', [''], ['mul', 'even']), vals('game', [''], ['sum', 'even']), vals('game', [8], ['sum', 'ge']), vals('game', [2], ['dif', 'le'])],
    note: COND_NOTE,
  },
  read: (v) => ({ op: rOpt(v, 0, ['sum', 'dif', 'mul']), c: readCond(v, 0, rOpt(v, 1, COND_KS)) }),
  text: (p) => `${OP_T[p.op]}が${condP(p.c)}ならAの勝ち。公平なゲーム？`,
  ask: (p) => ({ text: `大小2つのさいころを投げて、${OP_T[p.op]}が **${condT(p.c)}** なら A の勝ち、それ以外なら B の勝ちとする。\nこのゲームは **公平** といえる？ 確率を使って説明しよう。` }),
  start: () => 'A が勝つ確率と、B が勝つ確率を求める',
  solve(p) {
    const b = steps(),
      f = OPV[p.op],
      hit = pairs36((x, y) => ok(p.c, f(x, y))).length,
      qa: Rat = Q(hit, 36),
      qb: Rat = Q(36 - hit, 36);
    const g = dice2((x, y) => S(f(x, y)), (x, y) => ok(p.c, f(x, y)), `${OP_T[p.op]}の表。A が勝つますに色がついている`);
    b.start([pEq(null, null, 'A が勝つ確率')], { label: 'ゲームのルール', desc: '「公平」とは、A と B の勝つ確率が等しいこと', goal: '目の出方が、全部で何通りか数える', fig: twoDice(3, 4), why: why('「公平」って、どういうこと？', 'どちらの人も、**勝つ確率が同じ** こと。', [{ fig: notFig(1, 2, 'A が勝つ', 'B が勝つ', 'all'), note: '全体の $1$ を、ちょうど半分ずつ分けている' }], '「どちらも勝てる可能性があるから公平」とは、いえない。') });
    growDice(b, g, '目の出方が、全部で何通りか数える');
    b.add([...hitLines(g, hit), pEq(S(hit), '36', 'A が勝つ確率')], {
      label: 'A が勝つますを数える',
      goal: 'A が勝つますに、色をつけて数える',
      desc: `${OP_T[p.op]}が${condT(p.c)}のますは #b{$${hit}$ 通り}`,
      fig: gridFig(g, { vals: true, hits: true }),
      why: condWhy({ op: p.op, c: p.c }, g, pairs36((x, y) => ok(p.c, f(x, y)))),
      quiz: askN('A が勝つのは、何通り？', hit, [[18, '半分とはかぎらないよ。表で確かめよう'], [36 - hit, 'それは、B が勝つほうの数だよ']]),
    });
    const a = reduce(b, hit, 36, 'A が勝つ確率');
    b.add([eq('"B が勝つ確率"', `1-${a}=#a{${qMx(qb)}}`)], {
      label: 'B が勝つ確率を求める',
      goal: 'B が勝つ確率を、1 からひいて求める',
      desc: 'A が勝たないときは、B の勝ち。2つの確率の和は $1$',
      fig: notFig(36 - hit, 36, 'A が勝つ', 'B が勝つ', 'all'),
      fresh: true,
      why: why('なぜ、1 からひけばいいの？', '引き分けが無いので、かならず **A か B の、どちらかが勝つ** から。', [{ fig: gridFig(g, { vals: true, hits: true }), note: `色のないますが B の勝ち。$36-${hit}=${36 - hit}$ 通り` }]),
      quiz: choose('B が勝つ確率を求める式は？', `$1-${a}$`, [[`$[1/2]$`, '半分とはかぎらないよ'], hit ? [`$1+${a}$`, '確率は、1 より大きくならないよ'] : null], undefined, (x, y) => x === y || (x === '$[1/2]$' && hit === 18)),
    });
    const same = hit === 18,
      who = hit > 18 ? 'A' : 'B';
    b.add([ctr(`${qMx(qa)}${same ? '=' : hit > 18 ? '>' : '<'}${qMx(qb)}`)], {
      label: '2つの確率をくらべる',
      goal: 'ゲームが公平かどうかを決める',
      desc: same ? '勝つ確率が等しいので、公平' : `${who} のほうが勝つ確率が大きいので、公平ではない`,
      fresh: true,
      quiz: choose('このゲームは、公平？', same ? '公平' : '公平ではない', [[same ? '公平ではない' : '公平', '2つの確率は、等しかったかな？']]),
      why: why('説明には、何を書けばいいの？', '**2つの確率の値** と、**等しいかどうか** を書く。', [{ text: `書き方の例：「A が勝つ確率は $${qMx(qa)}$、B が勝つ確率は $${qMx(qb)}$。${same ? '2つの確率が等しいので、公平である。' : `${who} が勝つ確率のほうが大きいので、公平ではない。`}」` }]),
    });
    return b.done({ answer: same ? `公平である（どちらも $[1/2]$）` : `公平ではない（A は $${qMx(qa)}$、B は $${qMx(qb)}$）`, check: `2つの確率をたすと $${qMx(qa)}+${qMx(qb)}=1$。A か B の、かならずどちらかが勝つ。`, doneGoal: '確率を根拠に、判断できた！' });
  },
});
export const DICE = [dice, dpair, dice3, comp, game];
