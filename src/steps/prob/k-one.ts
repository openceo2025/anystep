/* 1回だけの問題：さいころ1つ・カード1枚・玉1個・トランプ・「または」「かつ」・確率から個数・同様に確からしい・何回出るか。 */
import { gcd, Q, qmul, type Rat } from '../../core/rational.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { ctr } from '../../kit/line.ts';
import type { Why } from '../../kit/theme.ts';
import { rInt, rNum, rOpt, vals } from '../../kit/vals.ts';
import { nMx, qnum } from '../../math/num.ts';
import { boxAt, itemsFig, gridFig, massFig, paper, PW, at, type GridDef, type Look } from './figs.ts';
import { trialFig } from './figs2.ts';
import { txt, type El, type Scene } from '../../figure/scene.ts';
import { cntLine, askN, askP, chk, COND_ITEMS, COND_KS, COND_NOTE, condHint, condP, condT, D6, finish, kd, listT, no, ok, pEq, qMx, range, readCond, S, type Cond } from './base.ts';

/* ================ さいころ1つ・カード1枚 ================ */

interface One {
  die: boolean;
  N: number;
  c: Cond;
}
const lookOne = (p: One): Look[] => range(p.N, 1).map((n) => (p.die ? { t: 'die', n } : { t: 'card', v: S(n) }));
const whySame = (p: One): Why =>
  why(
    `なぜ、${p.N}通りと数えていいの？`,
    p.die ? 'さいころの6つの面は、同じ形で同じ大きさ。だから、どの目も **同じくらい起こりやすい**。' : 'どのカードも、形も大きさも同じ。だから、どのカードも **同じくらいひきやすい**。',
    [
      { fig: itemsFig(lookOne(p), () => false, { all: true, foot: `"1つ1つの確率は、どれも "[1/${p.N}]` }, `${p.N}通りの場合`) },
      { text: 'どの場合も同じくらい起こりやすいことを、「**同様に確からしい**」という。' },
    ],
    p.die ? '確率 $[1/6]$ は、「6回投げると、かならず1回出る」という意味ではない。たくさん投げると、全体の $[1/6]$ くらいになる、という意味。' : undefined,
  );
/** 条件の言葉の、見分け方 */
export function whyCond(c: Cond, vs: readonly number[], what: string): Why {
  const t = condT(c);
  const row = (f: (v: number) => boolean): Scene => itemsFig(vs.slice(0, 20).map((v) => ({ t: 'card', v: S(v) })), (i) => f(vs[i]), { all: true, hits: true }, `${what}のうち、当てはまるものに色をつけた図`);
  switch (c.c) {
    case 'ge':
    case 'le':
      return why(`$${c.n}$ は、入るの？`, `入る。「**${c.c === 'ge' ? '以上' : '以下'}**」は、その数を **ふくむ** 言い方。`, [{ fig: row((v) => ok(c, v)), note: `${t}` }], `「$${c.n}$ ${c.c === 'ge' ? 'より大きい' : 'より小さい（未満）'}」なら、$${c.n}$ は入らない。`);
    case 'mul':
      return why(`$${c.n}$ の倍数は、どうさがすの？`, `$${c.n}$ でわって、**あまりが出ない数** をさがす。$${c.n}×1$、$${c.n}×2$、… と順にかけてもよい。`, [{ fig: row((v) => ok(c, v)), note: `$${c.n}$ とびに、ならんでいる` }]);
    case 'div':
      return why(`$${c.n}$ の約数は、どうさがすの？`, `$${c.n}$ を **わり切れる数** をさがす。かけて $${c.n}$ になる2つの数の組で考えると、もれない。`, [{ lines: range(Math.min(c.n, 40), 1).filter((d) => c.n % d === 0 && d * d <= c.n).slice(0, 4).map((d) => ctr(`${d}×${c.n / d}=${c.n}`)), note: `$1$ と $${c.n}$ も、忘れずに` }]);
    case 'prime':
      return why('素数って、どんな数？', '$1$ とその数のほかに、**約数がない** 数。', [{ fig: row((v) => ok(c, v)), note: '$2$、$3$、$5$、$7$、$11$、… が素数' }], '$1$ は素数ではない。$2$ は、ただ1つの偶数の素数。');
    case 'even':
    case 'odd':
      return why('偶数と奇数の見分け方は？', '$2$ でわり切れれば **偶数**、$1$ あまれば **奇数**。一の位だけを見れば分かる。', [{ fig: row((v) => ok(c, v)), note: `${t}に色をつけた` }]);
    default:
      return why('1通りしか、ないの？', `$${c.n}$ は1つだけ。ほかの数は、$${c.n}$ ではない。`, [{ fig: row((v) => ok(c, v)) }]);
  }
}
const slips = (p: { N: number; c: Cond }, hit: number): ([number, string] | null)[] => [
  p.c.c === 'ge' || p.c.c === 'le' ? [hit - 1, `$${p.c.n}$ も数えたかな？「${p.c.c === 'ge' ? '以上' : '以下'}」は、その数もふくむよ`] : null,
  p.c.c === 'prime' ? [hit + 1, '1 は素数ではないよ'] : null,
  p.c.c === 'div' ? [hit - 1, `1 と ${p.c.n} も約数だよ`] : null,
  p.c.c === 'mul' ? [hit + 1, `${p.c.n} でわり切れるか、1つずつ確かめよう`] : null,
];
function solveOne(p: One) {
  const b = steps(),
    ls = lookOne(p),
    vs = range(p.N, 1),
    hs = vs.filter((v) => ok(p.c, v)),
    nm = p.die ? '目' : 'カード',
    ev = `${condT(p.c)}の${nm}`;
  const f = (st: { all?: boolean; hits?: boolean; foot?: string }): Scene => itemsFig(ls, (i) => ok(p.c, vs[i]), st, `${p.die ? 'さいころの目' : 'カード'} 1 から ${p.N} まで${st.hits ? `。${condP(p.c)}に色がついている` : ''}`);
  b.start([pEq(null, null)], { label: p.die ? 'さいころの目' : 'カード', desc: `確率は「当てはまる数」を「全部の数」でわった分数`, goal: `${p.die ? '目' : 'カード'}の出方が、全部で何通りか数える`, fig: f({}) });
  b.add([pEq(null, S(p.N))], {
    label: '全部の場合を数える',
    goal: `${p.die ? '目' : 'カード'}の出方が、全部で何通りか数える`,
    desc: p.die ? '目の出方は、全部で #a{$6$ 通り}。どの目も、同じくらい出やすい' : `カードは #a{$${p.N}$ 枚}。どのカードも、同じくらいひきやすい`,
    fig: f({ all: true }),
    why: whySame(p),
    quiz: askN(`${p.die ? '目の出方' : 'カードのひき方'}は、全部で何通り？`, p.N, [[hs.length, 'まだ条件は考えずに、「全部」を数えよう'], [2 * p.N, `${p.die ? '面' : 'カード'}の数を、もう一度見てみよう`]]),
  });
  b.add([cntLine(hs.length, p.die ? '通り' : '枚')], {
    label: `当てはまる${nm}をさがす`,
    goal: `${p.die ? '目' : 'カード'}の中から、条件に合うものを数える`,
    desc: hs.length ? `${condT(p.c)}は ${listT(hs.map(S), 12)} の #b{$${hs.length}$ 通り}` : `${condT(p.c)}は、1つもない。#b{$0$ 通り}`,
    fig: f({ all: true, hits: true }),
    why: whyCond(p.c, vs, p.die ? 'さいころの目' : 'カード'),
    quiz: askN(`${condT(p.c)}は、いくつある？`, hs.length, slips(p, hs.length), '個', condHint(p.c)),
  });
  const a = finish(b, hs.length, p.N, { desc: `全部で #a{$${p.N}$ 通り}、当てはまるのは #b{$${hs.length}$ 通り}` });
  return b.done({ answer: `$${a}$`, check: chk(hs.length, p.N, p.c.c === 'prime' && p.N >= 1 ? '$1$ を素数に数えていないかも、見直そう。' : ''), doneGoal: `${ev.replace(/\$| /g, '')}の確率が出た！` });
}
const condF = { name: '条件の数', ops: '', size: 's' as const };
const die1 = kd<One>({
  kind: {
    k: 'die1',
    name: 'さいころ1つ',
    group: '1回だけ',
    sub: '3以上の目・偶数の目 など',
    form: 'さいころを1回投げる。\n出た目が {0} {a} 確率',
    f: [condF],
    o: [{ name: '条件', items: COND_ITEMS }],
    ex: [vals('die1', [5], ['ge']), vals('die1', [3], ['mul']), vals('die1', [''], ['prime']), vals('die1', [6], ['div'])],
    note: COND_NOTE,
  },
  read: (v) => ({ die: true, N: 6, c: readCond(v, 0, rOpt(v, 0, COND_KS)) }),
  text: (p) => `さいころの目が${condP(p.c)}になる確率`,
  ask: (p) => ({ text: `1つのさいころを1回投げる。\n出た目が **${condT(p.c)}** になる確率を求めよう。` }),
  start: () => '目の出方が、全部で何通りか数える',
  solve: solveOne,
});
const card1 = kd<One>({
  kind: {
    k: 'card1',
    name: 'カード1枚',
    group: '1回だけ',
    sub: '1から20までのカード など',
    form: '1 から {0} までの数を書いたカードから、\n1枚ひく。数が {1} {a} 確率',
    f: [{ name: 'カードの枚数', ops: '', size: 's' }, condF],
    o: [{ name: '条件', items: COND_ITEMS }],
    ex: [vals('card1', [10, 3], ['mul']), vals('card1', [20, 12], ['div']), vals('card1', [15, ''], ['prime']), vals('card1', [30, 25], ['ge'])],
    note: COND_NOTE,
  },
  read: (v) => ({ die: false, N: rInt(v.f[0], 'カードの枚数', { min: 2, max: 60 }), c: readCond(v, 1, rOpt(v, 0, COND_KS)) }),
  text: (p) => `1から${p.N}のカードで、${condP(p.c)}が出る確率`,
  ask: (p) => ({ text: `$1$ から $${p.N}$ までの数を、1つずつ書いた $${p.N}$ 枚のカードがある。\n1枚ひくとき、数が **${condT(p.c)}** である確率を求めよう。` }),
  start: () => 'カードが、全部で何枚か数える',
  solve: solveOne,
});

/* ================ 「または」「かつ」 ================ */

interface Or {
  N: number;
  a: number;
  b: number;
  how: 'or' | 'and' | 'nor';
}
const orand = kd<Or>({
  kind: {
    k: 'orand',
    name: '「または」「かつ」',
    group: '1回だけ',
    sub: '2の倍数または3の倍数',
    form: '1 から {0} までのカードから1枚ひく。\n{1} の倍数 {a} {2} の倍数である確率',
    f: [
      { name: 'カードの枚数', ops: '', size: 's' },
      { name: '1つめの数', ops: '', size: 's' },
      { name: '2つめの数', ops: '', size: 's' },
    ],
    o: [{ name: 'つなぎ方', items: [{ v: 'or', t: 'または' }, { v: 'and', t: 'であり、' }, { v: 'nor', t: 'でもなく、' }] }],
    ex: [vals('orand', [10, 2, 3], ['or']), vals('orand', [20, 2, 3], ['and']), vals('orand', [20, 3, 5], ['nor'])],
    note: '「でもなく」は、どちらの倍数でもない確率を求める',
  },
  read(v) {
    const N = rInt(v.f[0], 'カードの枚数', { min: 2, max: 60 }),
      a = rInt(v.f[1], '1つめの数', { min: 2, max: 60 }),
      b = rInt(v.f[2], '2つめの数', { min: 2, max: 60 });
    if (a === b) throw no('2つの数が同じです。ちがう数にしてください');
    return { N, a, b, how: rOpt(v, 0, ['or', 'and', 'nor']) };
  },
  text: (p) => `1から${p.N}で、${p.a}の倍数${{ or: 'または', and: 'であり', nor: 'でも' }[p.how]}${p.b}の倍数${p.how === 'nor' ? 'でもない' : 'の'}確率`,
  ask: (p) => ({ text: `$1$ から $${p.N}$ までの数を書いた $${p.N}$ 枚のカードから、1枚ひく。\n数が ${p.how === 'or' ? `**$${p.a}$ の倍数、または $${p.b}$ の倍数** である` : p.how === 'and' ? `**$${p.a}$ の倍数でもあり、$${p.b}$ の倍数でもある**` : `**$${p.a}$ の倍数でも、$${p.b}$ の倍数でもない**`} 確率を求めよう。` }),
  start: () => 'カードが、全部で何枚か数える',
  solve(p) {
    const b = steps(),
      vs = range(p.N, 1),
      A = vs.filter((v) => v % p.a === 0),
      B = vs.filter((v) => v % p.b === 0),
      AB = A.filter((v) => v % p.b === 0),
      un = A.length + B.length - AB.length;
    const hitF = (v: number): boolean => (p.how === 'or' ? v % p.a === 0 || v % p.b === 0 : p.how === 'and' ? v % p.a === 0 && v % p.b === 0 : v % p.a !== 0 && v % p.b !== 0);
    const hs = vs.filter(hitF);
    const f = (m: 0 | 1 | 2 | 3, foot?: string): Scene => itemsFig(vs.map((n) => ({ t: 'card', v: S(n) })), (i) => m === 3 && hitF(vs[i]), { all: true, hits: m === 3, ...(foot ? { foot } : {}) }, `1から${p.N}までのカード${m ? '。倍数に色がついている' : ''}`, { mark: (i) => (m === 3 || !m ? [] : [...(vs[i] % p.a === 0 ? ['c' as const] : []), ...(m === 2 && vs[i] % p.b === 0 ? ['d' as const] : [])]) });
    b.start([pEq(null, null)], { label: 'カード', desc: '2つの条件がある。1つずつ、順に見ていこう', goal: 'カードが、全部で何枚か数える', fig: itemsFig(vs.map((n) => ({ t: 'card', v: S(n) })), () => false, {}, `1から${p.N}までのカード`) });
    b.add([pEq(null, S(p.N))], { label: '全部の場合を数える', goal: 'カードが、全部で何枚か数える', desc: `カードは #a{$${p.N}$ 枚}。どれも、同じくらいひきやすい`, fig: f(0), why: whySame({ die: false, N: p.N, c: { c: 'eq', n: 1 } }) });
    b.group({ label: '2つの倍数をさがす', goal: 'それぞれの倍数に、ちがう色をつける', desc: '両方の色がついたカードは、どちらの倍数でもある', quiz: choose(`$${p.a}$ の倍数でも $${p.b}$ の倍数でもある数は？`, AB.length ? `$${AB.slice(0, 5).join('$、$')}$${AB.length > 5 ? ' など' : ''}` : '1つもない', [[AB.length ? '1つもない' : `$${p.a}$ と $${p.b}$`, '両方でわり切れる数を、さがしてみよう'], [`$${p.a + p.b}$`, `$${p.a + p.b}$ は、$${p.a}$ でも $${p.b}$ でもわり切れるかな？`], [`$${p.a}$`, `$${p.a}$ は、$${p.b}$ でわり切れるかな？`]], undefined, (x) => x === `$${AB.join('$、$')}$` || (x === `$${p.a + p.b}$` && AB.includes(p.a + p.b) && AB.length === 1)) });
    b.step([ctr(`#c{${p.a}"の倍数"}：${A.length}"枚"`)], { label: `${p.a} の倍数に色をつける`, desc: A.length ? listT(A.map(S), 10) : '1枚もない', fig: f(1), fresh: true });
    b.step([ctr(`#c{${p.a}"の倍数"}：${A.length}"枚"`), ctr(`#d{${p.b}"の倍数"}：${B.length}"枚"`)], { label: `${p.b} の倍数に色をつける`, desc: B.length ? listT(B.map(S), 10) : '1枚もない', fig: f(2, AB.length ? `"2色のカードが、"${AB.length}"枚ある"` : '"2色のカードは、1枚もない"') });
    const whyTwice = why(
      'なぜ、そのままたしてはいけないの？',
      AB.length ? `${listT(AB.map(S), 5)} は **両方の倍数** なので、そのままたすと2回数えることになる。` : '今回は、両方に入る数が無いので、そのままたしてよい。',
      [{ fig: f(2), note: '左半分の色と右半分の色の、両方がついたカードに注目' }, { lines: [ctr(`${A.length}+${B.length}=${A.length + B.length}`), ctr(`${A.length}+${B.length}-${AB.length}=${un}`)], note: AB.length ? `1回分の $${AB.length}$ をひくと、正しい枚数になる` : '重なりは $0$' }],
      '「または」は、どちらか一方だけでも、両方でもよい。',
    );
    if (p.how === 'and')
      b.add([cntLine(hs.length, '枚')], { label: '2色のカードを数える', goal: '両方に当てはまるカードを数える', desc: hs.length ? `両方の倍数は ${listT(hs.map(S), 10)} の #b{$${hs.length}$ 枚}` : '両方の倍数は、1枚もない', fig: f(3), fresh: true, why: why('「かつ」は、どこを数えるの？', '2つの条件の **両方** に合うものだけ。2色ともついたカードを数える。', [{ fig: f(2) }, { text: `$${p.a}$ と $${p.b}$ の両方でわり切れるのは、$${(p.a * p.b) / gcd(p.a, p.b)}$ の倍数。` }]), quiz: askN('当てはまるカードは、何枚？', hs.length, [[un, '「どちらか」ではなく「両方」に合うものを数えよう'], [A.length, 'もう1つの条件も、たしかめよう']], '枚') });
    else {
      b.add([ctr(`#c{${A.length}}+#d{${B.length}}-${AB.length}=${p.how === 'or' ? `#b{${un}}` : un}`)], { label: '重なりを1回ひく', goal: '色のついたカードの枚数を求める', desc: AB.length ? `2色のカード $${AB.length}$ 枚を、2回数えている。1回分をひく` : '重なりが無いので、ひくのは $0$', fig: p.how === 'or' ? f(3) : f(2), fresh: true, why: whyTwice, quiz: askN('色のついたカードは、全部で何枚？', un, [[A.length + B.length, '両方の倍数を、2回数えていないかな？'], [AB.length, '「または」は、どちらか一方だけでもよいよ']], '枚') });
      if (p.how === 'nor') b.add([ctr(`${p.N}-${un}=#b{${hs.length}}`)], { label: '色のないカードを数える', goal: 'どちらの倍数でもないカードを数える', desc: `全部の $${p.N}$ 枚から、色のついた $${un}$ 枚をのぞく`, fig: f(3), quiz: askN('どちらの倍数でもないカードは？', hs.length, [[un, 'それは、色のついたほうの枚数だよ'], [p.N - A.length - B.length, '2色のカードを、2回ひいていないかな？']], '枚'), why: why('色のないカードを、直接数えてもいい？', 'もちろん、よい。同じ数になる。多いときは、**全部からひく** ほうが速い。', [{ fig: f(3), note: `色のついた $${hs.length}$ 枚が、どちらの倍数でもない数` }]) });
    }
    const a = finish(b, hs.length, p.N, { fig: f(3), quiz: askP(hs.length, p.N, p.how === 'or' && AB.length ? [[`$[${A.length + B.length}/${p.N}]$`, '両方の倍数を、2回数えているよ']] : []) });
    return b.done({ answer: `$${a}$`, check: chk(hs.length, p.N, hs.length && hs.length <= 14 ? `当てはまる数を書き出すと ${listT(hs.map(S), 14)}。` : ''), doneGoal: '重なりに気をつけて、数えられた！' });
  },
});

/* ================ 玉1個 ================ */

type BC = 'r' | 'w' | 'b';
export const BN: Record<BC, string> = { r: '赤', w: '白', b: '青' };
interface Ball1 {
  n: Record<BC, number>;
  to: 'r' | 'w' | 'b' | 'rw' | 'nr';
}
export const ballsOf = (n: Record<BC, number>, num: boolean = false): Look[] => (['r', 'w', 'b'] as const).flatMap((c) => range(n[c], 1).map((i): Look => ({ t: 'ball', c, ...(num ? { v: S(i) } : {}) })));
export const bagT = (n: Record<BC, number>): string => (['r', 'w', 'b'] as const).filter((c) => n[c] > 0).map((c) => `${BN[c]}玉 $${n[c]}$ 個`).join('、');
const toOk = (to: Ball1['to'], c: BC): boolean => (to === 'rw' ? c !== 'b' : to === 'nr' ? c !== 'r' : c === to);
const TO_T: Record<Ball1['to'], string> = { r: '赤玉', w: '白玉', b: '青玉', rw: '赤玉または白玉', nr: '赤玉ではない玉' };
const ball1 = kd<Ball1>({
  kind: {
    k: 'ball1',
    name: '玉を1個',
    group: '1回だけ',
    sub: '赤玉・白玉・青玉のふくろ',
    form: 'ふくろに、赤玉 {0} 個、白玉 {1} 個、\n青玉 {2} 個が入っている。\n1個とりだすとき、{a} が出る確率',
    f: [
      { name: '赤玉の個数', ops: '', size: 's' },
      { name: '白玉の個数', ops: '', size: 's' },
      { name: '青玉の個数', ops: '', size: 's' },
    ],
    o: [{ name: '出る玉', items: (['r', 'w', 'b', 'rw', 'nr'] as const).map((v) => ({ v, t: TO_T[v] })) }],
    ex: [vals('ball1', [3, 2, 0], ['r']), vals('ball1', [4, 3, 5], ['rw']), vals('ball1', [2, 6, 1], ['nr'])],
    note: '無い色は、0 と入れる',
  },
  read(v) {
    const g = (i: number, nm: string): number => (v.f[i].length ? rInt(v.f[i], nm, { min: 0, max: 30 }) : 0);
    const n = { r: g(0, '赤玉の個数'), w: g(1, '白玉の個数'), b: g(2, '青玉の個数') };
    const N = n.r + n.w + n.b;
    if (N < 2) throw no('玉は、合わせて2個以上にしてください');
    if (N > 40) throw no('玉は、合わせて40個までにしてください');
    return { n, to: rOpt(v, 0, ['r', 'w', 'b', 'rw', 'nr']) };
  },
  text: (p) => `赤${p.n.r}・白${p.n.w}・青${p.n.b}から1個、${TO_T[p.to]}が出る確率`,
  ask: (p) => ({ text: `ふくろの中に、${bagT(p.n)}が入っている。\n玉を1個とりだすとき、**${TO_T[p.to]}** が出る確率を求めよう。` }),
  start: () => '玉が、全部で何個か数える',
  solve(p) {
    const b = steps(),
      ls = ballsOf(p.n),
      N = ls.length,
      hit = ls.filter((l) => l.t === 'ball' && toOk(p.to, l.c)).length;
    const cs = (['r', 'w', 'b'] as const).filter((c) => p.n[c] > 0);
    const f = (all: boolean, hits: boolean): Scene => itemsFig(ls, (i) => toOk(p.to, (ls[i] as { c: BC }).c), { all, hits }, `ふくろの中の玉。${cs.map((c) => `${BN[c]}${p.n[c]}個`).join('、')}${hits ? `。${TO_T[p.to]}に色のわくがついている` : ''}`);
    b.start([pEq(null, null)], { label: 'ふくろの中の玉', desc: '色ではなく、玉を1個ずつ見て数えよう', goal: '玉が、全部で何個か数える', fig: f(false, false) });
    const kinds = cs.length;
    b.add([ctr(`${cs.map((c) => p.n[c]).join('+')}=#a{${N}}"（個）"`), pEq(null, S(N))], {
      label: '全部の場合を数える',
      goal: '玉が、全部で何個か数える',
      desc: `玉は #a{$${N}$ 個}。どの玉も、同じくらいとりだしやすい`,
      fig: f(true, false),
      why: why(
        'なぜ、同じ色の玉も1個ずつ数えるの？',
        `同じくらい起こりやすいのは、「色」ではなく **玉1個1個** だから。`,
        [
          { fig: f(true, false), note: `$${N}$ 個の玉は、どれも同じ出やすさ` },
          ...(kinds > 1 ? [{ text: `「${cs.map((c) => BN[c]).join('・')}の $${kinds}$ 通りだから、確率は $[1/${kinds}]$」とすると、玉の数が多い色も少ない色も、同じ確率になってしまう。` }] : []),
        ],
        '同じ色の玉でも、ちがう玉として数えよう。',
      ),
      quiz: askN('玉の出方は、全部で何通り？', N, [kinds > 1 ? [kinds, '色の数ではなく、玉の数を数えよう'] : null, [hit, 'まだ色は考えずに、「全部の玉」を数えよう']]),
    });
    b.add([cntLine(hit, '個')], {
      label: '当てはまる玉を数える',
      goal: `${TO_T[p.to]}が何個あるか数える`,
      desc: hit ? `${TO_T[p.to]}は #b{$${hit}$ 個}${p.to === 'rw' ? `（$${p.n.r}+${p.n.w}$）` : p.to === 'nr' ? `（$${p.n.w}+${p.n.b}$）` : ''}` : `${TO_T[p.to]}は、1個も入っていない`,
      fig: f(true, true),
      quiz: askN(`${TO_T[p.to]}は、何個ある？`, hit, [p.to === 'nr' ? [p.n.r, '「赤ではない」玉を数えよう'] : p.to === 'rw' ? [p.n.r, '「または」だから、白玉も入れよう'] : null, [N - hit, 'それは、当てはまらない玉の数だよ']], '個'),
    });
    const a = finish(b, hit, N);
    return b.done({ answer: `$${a}$`, check: chk(hit, N).replace(/通り/g, '個'), doneGoal: `${TO_T[p.to]}が出る確率が出た！` });
  },
});

/* ================ くじ1本 ================ */

interface Lot1 {
  n: number;
  w: number;
  win: boolean;
}
/* 「10本のうち3本が当たり。1本ひく」は、教科書のいちばんはじめに出る。2人でひく型（lot）からは見つけにくいので、1回だけの組にも置く */
const lot1 = kd<Lot1>({
  kind: {
    k: 'lot1',
    name: 'くじを1本',
    group: '1回だけ',
    sub: '20本のうち、当たりが4本',
    form: '{0} 本のうち、当たりが {1} 本のくじ。\n1本ひくとき、{a} 確率',
    f: [
      { name: 'くじの本数', ops: '', size: 's' },
      { name: '当たりの本数', ops: '', size: 's' },
    ],
    o: [{ name: '求めるもの', items: [{ v: 'win', t: '当たる' }, { v: 'lose', t: 'はずれる' }] }],
    ex: [vals('lot1', [10, 3], ['win']), vals('lot1', [20, 4], ['win']), vals('lot1', [15, 6], ['lose'])],
    note: 'くじは60本まで。1等・2等があるときは、当たりをぜんぶ合わせた本数を入れる',
  },
  read(v) {
    const n = rInt(v.f[0], 'くじの本数', { min: 2, max: 60 }),
      w = rInt(v.f[1], '当たりの本数', { min: 0 });
    if (w > n) throw no(`当たりの本数は、くじの本数（${n}本）までにしてください`);
    return { n, w, win: rOpt(v, 0, ['win', 'lose']) === 'win' };
  },
  text: (p) => `${p.n}本中${p.w}本が当たりのくじを1本、${p.win ? '当たる' : 'はずれる'}確率`,
  ask: (p) => ({ text: `$${p.n}$ 本のうち、当たりが $${p.w}$ 本入ったくじがある。\nこのくじを1本ひくとき、**${p.win ? '当たる' : 'はずれる'}** 確率を求めよう。` }),
  start: () => 'くじが、全部で何本か数える',
  solve(p) {
    const b = steps(),
      L = p.n - p.w,
      hit = p.win ? p.w : L,
      W = p.win ? '当たり' : 'はずれ';
    const ls = range(p.n).map((i): Look => ({ t: 'lot', win: i < p.w }));
    const f = (all: boolean, hits: boolean): Scene => itemsFig(ls, (i) => i < p.w === p.win, { all, hits }, `くじ${p.n}本。${hits ? `${W}に色のわくがついている` : `当たりは${p.w}本`}`);
    b.start([pEq(null, null)], { label: 'くじ', desc: '「当」が当たり、「は」がはずれ。くじを1本ずつ見て数えよう', goal: 'くじが、全部で何本か数える', fig: f(false, false) });
    b.add([pEq(null, S(p.n))], {
      label: '全部の場合を数える',
      goal: 'くじが、全部で何本か数える',
      desc: `くじは #a{$${p.n}$ 本}。どのくじも、同じくらいひきやすい`,
      fig: f(true, false),
      why: why('当たりかはずれかだから、1/2 じゃないの？', '同じくらい起こりやすいのは、「当たり・はずれ」ではなく **くじ1本1本** だから。', [{ fig: f(true, false), note: `$${p.n}$ 本のくじは、どれも同じひきやすさ` }, { text: p.w * 2 === p.n ? '今回は、当たりとはずれの本数が同じなので、たまたま $[1/2]$ になる。' : `当たりは $${p.w}$ 本、はずれは $${L}$ 本。本数がちがうので、起こりやすさもちがう。` }], '結果の種類ではなく、くじの本数を数えよう。'),
      quiz: askN('くじのひき方は、全部で何通り？', p.n, [[2, '「当たり・はずれ」の種類ではなく、くじの本数を数えよう'], [L, 'それは、はずれの本数。当たりも合わせよう'], [p.n + p.w, '当たりは、全部の本数の中に入っているよ']]),
    });
    b.add([...(p.win ? [] : [ctr(`${p.n}-${p.w}=${L}`)]), cntLine(hit, '本')], {
      label: `${W}を数える`,
      goal: `${W}が何本あるか数える`,
      desc: p.win ? (hit ? `当たりは #b{$${hit}$ 本}` : '当たりは、1本も入っていない') : hit ? `全部の $${p.n}$ 本から当たりの $${p.w}$ 本をひいて、はずれは #b{$${hit}$ 本}` : 'はずれは、1本も入っていない',
      fig: f(true, true),
      /* 当たりの本数は問題文に書いてあるので、聞くのは、ひき算のいる「はずれ」のときだけ */
      quiz: p.win ? undefined : askN(`${W}は、何本ある？`, hit, [[p.n - hit, `それは、${p.win ? 'はずれ' : '当たり'}の本数だよ`], [p.n, 'それは、全部の本数だよ']], '本'),
    });
    const a = finish(b, hit, p.n);
    return b.done({ answer: `$${a}$`, check: chk(hit, p.n).replace(/通り/g, '本'), doneGoal: `${p.win ? '当たる' : 'はずれる'}確率が出た！` });
  },
});

/* ================ トランプ ================ */

type TK = 'heart' | 'red' | 'face' | 'ace' | 'num' | 'hface' | 'joker';
interface Trump {
  to: TK;
  n: number;
}
const SUIT = ['ハート', 'ダイヤ', 'クラブ', 'スペード'];
const TRUMP_T: Record<TK, string> = { heart: 'ハートの札', red: 'ハートかダイヤの札', face: '絵札（J・Q・K）', ace: 'A（エース）', num: 'の札', hface: 'ハートの絵札', joker: 'ジョーカー' };
const trumpT = (p: Trump): string => (p.to === 'num' ? `$${p.n}$ の札` : TRUMP_T[p.to]);
const trumpOk = (p: Trump, i: number, j: number): boolean => ({ heart: i === 0, red: i < 2, face: j >= 10, ace: j === 0, num: j === p.n - 1, hface: i === 0 && j >= 10, joker: false })[p.to];
const trump = kd<Trump>({
  kind: {
    k: 'trump',
    name: 'トランプ1枚',
    group: '1回だけ',
    sub: 'ハート・絵札・エース など',
    form: 'ジョーカーをのぞく52枚のトランプから\n1枚ひく。{0} {a} が出る確率',
    f: [{ name: '札の数', ops: '', size: 's' }],
    o: [{ name: '出る札', items: (['heart', 'red', 'face', 'ace', 'num', 'hface', 'joker'] as const).map((v) => ({ v, t: v === 'num' ? 'の札（数をえらぶ）' : TRUMP_T[v] })) }],
    ex: [vals('trump', [''], ['heart']), vals('trump', [''], ['face']), vals('trump', [7], ['num']), vals('trump', [''], ['joker'])],
    note: '数の欄は「の札（数をえらぶ）」のときだけ使う（1〜13）',
  },
  read(v) {
    const to = rOpt(v, 0, ['heart', 'red', 'face', 'ace', 'num', 'hface', 'joker']);
    if (to === 'num' && !v.f[0].length) throw no('札の数が空です。1 から 13 までの数を入れてください');
    return { to, n: to === 'num' ? rInt(v.f[0], '札の数', { min: 1, max: 13 }) : 0 };
  },
  text: (p) => `トランプ52枚から、${trumpT(p).replace(/\$| /g, '')}が出る確率`,
  ask: (p) => ({ text: `ジョーカーをのぞく $52$ 枚のトランプから、1枚ひく。\n**${trumpT(p)}** が出る確率を求めよう。` }),
  start: () => '札が、全部で何枚か数える',
  solve(p) {
    const b = steps();
    const names = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
    const g: GridDef = { rows: SUIT.map((s, i) => ({ t: 'word', v: `"${s}"`, pen: i < 2 ? 'e' : 'k' })), cols: names.map((v) => ({ t: 'word', v })), rn: '"種類"', cn: '"数"', val: () => '', hit: (i, j) => trumpOk(p, i, j), alt: 'トランプ52枚を、4つの種類と13の数でならべた表' };
    const hit = range(4).reduce((s, i) => s + range(13).filter((j) => trumpOk(p, i, j)).length, 0);
    const form: Record<TK, string> = { heart: '1×13', red: '2×13', face: '4×3', ace: '4×1', num: '4×1', hface: '1×3', joker: '0' };
    b.start([pEq(null, null)], { label: 'トランプの札', desc: 'たてに4つの種類、よこに13の数をならべる', goal: '札が、全部で何枚か数える', fig: gridFig(g, { rows: 0 }) });
    b.add([ctr('4×13=#a{52}"（枚）"'), pEq(null, '52')], {
      label: '全部の場合を数える',
      goal: '札が、全部で何枚か数える',
      desc: '4種類の札が、13枚ずつ。全部で #a{$52$ 枚}',
      fig: gridFig(g, {}),
      why: why('なぜ、かけ算で枚数が出るの？', '1つの種類に $13$ 枚ずつあり、それが $4$ 種類あるから。', [{ play: [1, 2, 3, 4].map((r) => gridFig(g, { rows: r, foot: `13×${r}=${13 * r}"（枚）"` })), ms: 700 }]),
      quiz: askN('札は、全部で何枚？', 52, [[13, 'それは、1つの種類の枚数だよ'], [17, 'たし算ではなく、13枚ずつが4種類だよ']], '枚'),
    });
    b.add([hit ? ctr(`${form[p.to]}=#b{${hit}}"（枚）"`) : cntLine(0, '枚')], {
      label: '当てはまる札をさがす',
      goal: '表の中で、条件に合う札に色をつける',
      desc: hit ? `${trumpT(p)}は #b{$${hit}$ 枚}` : 'ジョーカーは、のぞいてある。1枚も無い',
      fig: gridFig(g, { hits: true }),
      quiz: askN(`${trumpT(p)}は、何枚ある？`, hit, [p.to === 'face' ? [3, '4つの種類の、それぞれにあるよ'] : p.to === 'joker' ? [1, '問題文に「ジョーカーをのぞく」とあるよ'] : null, p.to === 'red' ? [13, 'ハートとダイヤの、両方を数えよう'] : p.to === 'hface' ? [12, 'ハートの絵札だけを数えよう'] : [hit === 4 ? 1 : 4, '表の色がつくますを、思いうかべてみよう'], p.to === 'face' ? [16, 'A は絵札に入らないよ'] : null], '枚'),
    });
    const a = finish(b, hit, 52);
    return b.done({ answer: `$${a}$`, check: chk(hit, 52).replace(/通り/g, '枚'), doneGoal: '札の確率が出た！' });
  },
});

/* ================ 確率から、玉の個数を求める ================ */

interface Inv {
  give: 'all' | 'r' | 'w';
  want: 'all' | 'r' | 'w';
  n: number;
  q: Rat;
  /** 1こ分 */
  u: number;
}
const INV_T = { all: '全部の玉', r: '赤玉', w: '白玉' } as const;
/** 帯を d こに分けて、n こを赤にした図 */
function unitFig(p: Inv, st: { u?: boolean; ans?: boolean }): Scene {
  const { n, d } = p.q,
    w = PW / d;
  const cap = (id: string, x: number, ww: number, s: string, y: number): El => txt(id, at(x + ww / 2, y), s, { size: 14, bold: true });
  const v = { all: d * p.u, r: n * p.u, w: (d - n) * p.u };
  const lab = (k: 'all' | 'r' | 'w'): string => (k === p.give || (st.ans && k === p.want) ? `"${INV_T[k]} "${v[k]}"個"` : `"${INV_T[k]}"`);
  return paper(
    [
      cap('tall', 0, PW, lab('all'), 10),
      boxAt('all', 0, 22, PW, 6, { pen: 'g', fill: 0.4, line: false }),
      ...range(d).map((i) => boxAt(`u${i}`, i * w, 34, w, 40, { pen: i < n ? 'e' : 'g', fill: i < n ? 0.3 : 0.04, w: 1.2 })),
      ...(st.u && w > 17 ? range(d).map((i) => txt(`n${i}`, at((i + 0.5) * w, 54), S(p.u), { size: Math.min(15, w * 0.55) })) : []),
      n < d || p.give === 'r' || p.want === 'r' ? cap('tr', 0, Math.max(96, n * w), lab('r'), 90) : null,
      n < d ? cap('tw', Math.min(PW - 96, n * w), PW - Math.min(PW - 96, n * w), lab('w'), n * w < 96 || (d - n) * w < 96 ? 110 : 90) : null,
    ],
    120,
    `玉を${d}この部分に分けると、赤玉は${n}こ分`,
  );
}
const inv = kd<Inv>({
  kind: {
    k: 'inv',
    name: '確率から個数を求める',
    group: '1回だけ',
    sub: '赤玉の確率が 2/5 のとき',
    form: '赤玉と白玉のふくろ。{a} は {0} 個。\n1個とりだすとき、\n赤玉が出る確率は {1} 。\n{b} は何個？',
    f: [
      { name: '分かっている個数', ops: '', size: 's' },
      { name: '赤玉の確率', keys: ['frac'], ops: '.', size: 's' },
    ],
    o: [
      { name: '分かっているもの', items: (['all', 'r', 'w'] as const).map((v) => ({ v, t: INV_T[v] })) },
      { name: '求めるもの', items: (['r', 'w', 'all'] as const).map((v) => ({ v, t: INV_T[v] })) },
    ],
    ex: [vals('inv', [20, '[2/5]'], ['all', 'r']), vals('inv', [6, '[3/8]'], ['r', 'w']), vals('inv', [9, '[1/4]'], ['w', 'all'])],
  },
  read(v) {
    const give = rOpt(v, 0, ['all', 'r', 'w']),
      want = rOpt(v, 1, ['r', 'w', 'all']);
    if (give === want) throw no('分かっているものと、求めるものが同じです。ちがうものをえらんでください');
    const n = rInt(v.f[0], '分かっている個数', { min: 1, max: 999 }),
      q = rNum(v.f[1], '赤玉の確率');
    if (qnum(q) <= 0 || qnum(q) >= 1) throw no('赤玉の確率は、0 より大きく 1 より小さい数にしてください（赤玉も白玉も入っているため）');
    if (q.d > 30) throw no('確率の分母は、30 までにしてください');
    const k = { all: q.d, r: q.n, w: q.d - q.n }[give];
    if (n % k) throw no(`この数では、玉の個数が整数になりません。${INV_T[give]}の個数を、${k} でわり切れる数（${k}、${2 * k}、${3 * k} など）にしてください`);
    return { give, want, n, q, u: n / k };
  },
  text: (p) => `赤玉の確率が${p.q.n}/${p.q.d}、${INV_T[p.give]}${p.n}個のとき、${INV_T[p.want]}は何個`,
  ask: (p) => ({ text: `ふくろの中に、赤玉と白玉が入っている。${INV_T[p.give]}は $${p.n}$ 個。\n1個とりだすとき、赤玉が出る確率は $${qMx(p.q)}$ である。\n**${INV_T[p.want]}** は何個？` }),
  start: () => '確率の分数を、図に表す',
  solve(p) {
    const b = steps(),
      { n, d } = p.q,
      part = { all: d, r: n, w: d - n },
      ans = part[p.want] * p.u;
    b.start([pEq(null, null)], { label: '問題', desc: '確率は「赤玉の数」を「全部の玉の数」でわった分数', goal: '確率の分数を、図に表す', fig: bagOnly(p) });
    b.add([pEq(S(n), S(d))], {
      label: '確率を、帯に表す',
      goal: '確率の分数を、図に表す',
      desc: `全部の玉を同じ大きさの $${d}$ こに分けると、赤玉は $${n}$ こ分`,
      fig: unitFig(p, {}),
      why: why('分数は、何を表しているの？', `分母の $${d}$ は、全部を $${d}$ こに分けたこと。分子の $${n}$ は、そのうち赤玉が $${n}$ こ分あること。`, [{ fig: unitFig(p, {}) }], `玉が $${d}$ 個、赤玉が $${n}$ 個とはかぎらない。約分したあとの分数かもしれないから。`),
      quiz: choose('白玉は、全部のうちの何こ分？', `$${d}$ こ分のうちの $${d - n}$ こ分`, [[`$${d}$ こ分のうちの $${n}$ こ分`, 'それは赤玉のほうだよ'], [`$${d + n}$ こ分のうちの $${d}$ こ分`, '分母の数が「全部」だよ']]),
    });
    b.add([ctr(`${p.n}÷${part[p.give]}=#c{${p.u}}"（個）"`)], {
      label: '1こ分を求める',
      goal: '1こ分が、玉何個にあたるかを求める',
      desc: `${INV_T[p.give]} $${p.n}$ 個が、$${part[p.give]}$ こ分にあたる`,
      fig: unitFig(p, { u: true }),
      why: why('なぜ、1こ分を求めるの？', '1こ分が分かれば、赤玉も白玉も全部も、**その何こ分か** で求められるから。', [{ fig: unitFig(p, { u: true }), note: `1つのますに、玉が $${p.u}$ 個ずつ` }]),
      quiz: choose('1こ分の玉の数は、どの式で求める？', `$${p.n}÷${part[p.give]}$`, [[`$${p.n}÷${p.give === 'all' ? n : d}$`, `${INV_T[p.give]}は、何こ分かな？`], part[p.give] > 1 ? [`$${p.n}×${part[p.give]}$`, '1こ分だから、わり算だよ'] : [`$${p.n}×${d}$`, 'それは、全部の玉の数だよ']]),
    });
    b.add([ctr(`#c{${p.u}}×${part[p.want]}=#b{${ans}}"（個）"`)], {
      label: `${INV_T[p.want]}の数を求める`,
      goal: `${INV_T[p.want]}が何個かを求める`,
      desc: `${INV_T[p.want]}は $${part[p.want]}$ こ分`,
      fig: unitFig(p, { u: true, ans: true }),
      quiz: askN(`${INV_T[p.want]}は、何個？`, ans, [[part[p.want], `1こ分は $${p.u}$ 個だよ`], [p.want === 'w' ? n * p.u : (d - n) * p.u, '図の、どの部分を求めるのかな？']], '個', '1こ分の数に、何こ分かをかけよう'),
    });
    return b.done({ answer: `${INV_T[p.want]}は $${ans}$ 個`, check: `赤玉 $${n * p.u}$ 個、白玉 $${(d - n) * p.u}$ 個、全部で $${d * p.u}$ 個。\n赤玉の確率は $[${n * p.u}/${d * p.u}]${p.u > 1 ? `=${qMx(p.q)}` : ''}$ となって、合っている。`, doneGoal: '玉の個数が分かった！' });
  },
});
/** はじめの図：まだ分けていない帯 */
function bagOnly(p: Inv): Scene {
  return paper([txt('tall', at(PW / 2, 10), p.give === 'all' ? `"全部の玉 "${p.n}"個"` : '"全部の玉"', { size: 14, bold: true }), boxAt('all', 0, 22, PW, 6, { pen: 'g', fill: 0.4, line: false }), boxAt('u0', 0, 34, PW, 40, { pen: 'g', fill: 0.04, w: 1.2 }), txt('q', at(PW / 2, 54), p.give === 'all' ? '"赤玉と白玉が、何個ずつ？"' : `"${INV_T[p.give]}が "${p.n}" 個。ほかは？"`, { size: 14 })], 120, `ふくろの中の玉を表す帯。${INV_T[p.give]}は${p.n}個`);
}

/* ================ 同様に確からしい？ ================ */

interface Even {
  r: number;
  w: number;
}
const even = kd<Even>({
  kind: {
    k: 'even',
    name: 'その考えは正しい？',
    group: '1回だけ',
    sub: '「2通りだから 1/2」',
    form: '赤玉 {0} 個、白玉 {1} 個のふくろ。\n「赤か白の2通りだから、\n赤玉の確率は 1/2」は正しい？',
    f: [
      { name: '赤玉の個数', ops: '', size: 's' },
      { name: '白玉の個数', ops: '', size: 's' },
    ],
    ex: [vals('even', [3, 1]), vals('even', [2, 5]), vals('even', [4, 4])],
  },
  read: (v) => ({ r: rInt(v.f[0], '赤玉の個数', { min: 1, max: 15 }), w: rInt(v.f[1], '白玉の個数', { min: 1, max: 15 }) }),
  text: (p) => `赤${p.r}・白${p.w}で「赤の確率は1/2」は正しい？`,
  ask: (p) => ({ text: `赤玉 $${p.r}$ 個と白玉 $${p.w}$ 個が入ったふくろから、1個とりだす。\nA さんは「出る色は、赤か白の2通り。だから、赤玉が出る確率は $[1/2]$」と言った。\n**この考えは、正しい？**` }),
  start: () => 'どの場合も、同じ起こりやすさかを調べる',
  solve(p) {
    const b = steps(),
      ls = ballsOf({ r: p.r, w: p.w, b: 0 }),
      N = ls.length,
      eqv = p.r === p.w;
    const f = (all: boolean, hits: boolean, foot?: string): Scene => itemsFig(ls, (i) => i < p.r, { all, hits, ...(foot ? { foot } : {}) }, `赤玉${p.r}個と白玉${p.w}個`);
    b.start([ctr('"A さんの考え："[1/2]')], { label: 'A さんの考え', desc: '「2通り」と数えてよいのは、2つの起こりやすさが同じとき', goal: 'どの場合も、同じ起こりやすさかを調べる', fig: f(false, false) });
    b.add([ctr(`"赤 "${p.r}" 個、白 "${p.w}" 個"`)], {
      label: '出やすさをくらべる',
      goal: '赤と白の、出やすさは同じかを見る',
      desc: eqv ? '赤玉と白玉の数が同じ。赤と白の出やすさは同じ' : `${p.r > p.w ? '赤' : '白'}玉のほうが多い。**赤と白は、出やすさがちがう**`,
      fig: f(true, true),
      fresh: true,
      why: why(
        '「同様に確からしい」って、何？',
        'どの場合も **同じくらい起こりやすい** こと。確率の分数は、このときだけ使える。',
        [{ fig: f(true, false), note: '同じくらい起こりやすいのは「色」ではなく、玉1個1個' }, { text: 'たとえば「宝くじは、当たるか、はずれるかの2通り。だから $[1/2]$」とは言えない。当たりとはずれでは、起こりやすさがちがうから。' }],
      ),
      quiz: choose('赤と白の出やすさは、どうなっている？', eqv ? '同じ' : p.r > p.w ? '赤のほうが出やすい' : '白のほうが出やすい', [[eqv ? '赤のほうが出やすい' : '同じ', '玉の数を、くらべてみよう'], [p.r > p.w || eqv ? '白のほうが出やすい' : '赤のほうが出やすい', '玉の数を、くらべてみよう']]),
    });
    b.add([ctr(`${p.r}+${p.w}=#a{${N}}"（通り）"`)], { label: '玉1個ずつで数える', goal: '同じ起こりやすさの場合で、数えなおす', desc: `玉を1個ずつ区別すると、#a{$${N}$ 通り}。どれも同じ出やすさ`, fig: f(true, false), fresh: true, why: why('なぜ、玉1個ずつで数えるの？', 'ふくろの中で、どの玉も同じように手にふれる。だから、玉1個1個が **同じ起こりやすさ**。', [{ fig: massFig(p.r, N, { foot: `"どのますも、同じ出やすさ"` }) }]), quiz: askN('同じ起こりやすさで数えると、全部で？', N, [[2, '色ではなく、玉の数で数えよう'], [p.r, 'それは赤玉だけの数だよ']]) });
    const a = finish(b, p.r, N, { fig: f(true, true), name: '赤の確率' });
    b.add([ctr(eqv ? `${a}"、A さんの答えと同じ"` : `${a}≠[1/2]`)], { label: 'A さんの考えとくらべる', goal: 'A さんの考えが正しいかを決める', desc: eqv ? '赤と白が同じ数なので、2通りと数えても、同じ確率になる' : '「2通り」の起こりやすさが同じではないので、A さんの考えは正しくない', fresh: true, quiz: choose('A さんの考えは、どう？', eqv ? '正しい' : '正しくない', [[eqv ? '正しくない' : '正しい', `赤の確率は $${a}$ だったよ`]]) });
    return b.done({ answer: eqv ? '正しい（赤と白の起こりやすさが、同じだから）' : `正しくない。赤玉が出る確率は $${a}$`, check: eqv ? `赤 $${p.r}$ 個、白 $${p.w}$ 個で同じ数。どちらの確率も $[1/2]$ で、たすと $1$ になる。` : `赤玉は $${N}$ 個のうちの $${p.r}$ 個。白玉の確率は $${qMx(Q(p.w, N))}$ で、2つをたすと $1$ になる。`, doneGoal: '起こりやすさから、判断できた！' });
  },
});

/* ================ 何回くらい出る？ ================ */

interface Times {
  N: number;
  c: Cond;
}
const times = kd<Times>({
  kind: {
    k: 'times',
    name: '何回くらい出る？',
    group: '1回だけ',
    sub: '確率と、実験の結果',
    form: 'さいころを {0} 回投げる。\n目が {1} {a} のは、およそ何回？',
    f: [{ name: '投げる回数', ops: '', size: 'm' }, condF],
    o: [{ name: '条件', items: COND_ITEMS }],
    ex: [vals('times', [600, 1], ['eq']), vals('times', [300, 5], ['ge']), vals('times', [1000, 3], ['mul'])],
    note: COND_NOTE,
  },
  read(v) {
    const N = rInt(v.f[0], '投げる回数', { min: 6, max: 100000 }),
      c = readCond(v, 1, rOpt(v, 0, COND_KS));
    if (!D6.some((x) => ok(c, x))) throw no('さいころの目には、その条件に合うものがありません。条件の数を見直してください');
    return { N, c };
  },
  text: (p) => `さいころを${p.N}回投げて、${condP(p.c)}が出るおよその回数`,
  ask: (p) => ({ text: `1つのさいころを $${p.N}$ 回投げる。\n**${condT(p.c)}** の目は、**およそ何回** 出ると考えられる？` }),
  start: () => 'まず、1回投げるときの確率を求める',
  solve(p) {
    const b = steps(),
      hs = D6.filter((v) => ok(p.c, v)),
      ls = D6.map((n): Look => ({ t: 'die', n })),
      f = (all: boolean, h: boolean): Scene => itemsFig(ls, (i) => ok(p.c, i + 1), { all, hits: h }, `さいころの6つの目${h ? `。${condP(p.c)}に色がついている` : ''}`),
      q = Q(hs.length, 6),
      x = qmul(q, Q(p.N)),
      near = Math.round(qnum(x)),
      exact = x.d === 1;
    b.start([pEq(null, null)], { label: 'さいころの目', desc: 'たくさん投げると、出る割合は確率に近づいていく', goal: 'まず、1回投げるときの確率を求める', fig: f(false, false) });
    b.add([pEq(S(hs.length), '6')], { label: '1回のときの確率', goal: '1回投げるときの確率を求める', desc: `全部で #a{$6$ 通り}、${condT(p.c)}の目は #b{$${hs.length}$ 通り}`, fig: f(true, true), why: whySame({ die: true, N: 6, c: p.c }), quiz: askP(hs.length, 6) });
    b.add([ctr(`"出る割合"≒${qMx(q)}`)], {
      label: 'たくさん投げたときの割合',
      goal: '確率と、実際に出る割合の関係を見る',
      desc: `${q.d !== 6 ? `$[${hs.length}/6]$ を約分すると $${qMx(q)}$。` : ''}投げる回数がふえると、出る割合は $${qMx(q)}$ に近づく`,
      fig: trialFig(qnum(q), 8, { v: qMx(q) }),
      fresh: true,
      why: why('確率どおりの回数に、ならないの？', '少ない回数では、**ばらつく**。回数をふやすほど、割合は確率に近づく。', [{ play: [2, 4, 6, 8].map((k) => trialFig(qnum(q), k, { v: qMx(q) })), ms: 800, note: '点は、それまでに出た割合（コンピューターでためした例）' }], '「6回投げれば、かならず1回は $1$ が出る」は、まちがい。1回も出ないことも、2回出ることもある。'),
      quiz: choose('回数をふやすと、出る割合はどうなる？', `$${qMx(q)}$ に近づく`, [['ずっと同じ割合になる', '少ない回数のうちは、ばらつくよ'], q.n !== q.d ? ['だんだん $1$ に近づく', '確率の値に注目しよう'] : null, [`かならず、ちょうど $${qMx(q)}$ になる`, '近づくけれど、ぴったりとはかぎらないよ']]),
    });
    b.add([ctr(`${p.N}×${qMx(q)}${exact ? `=#b{${x.n}}` : `=${qMx(x)}≒#b{${near}}`}`)], {
      label: '回数に、確率をかける',
      goal: `$${p.N}$ 回のうち、およそ何回かを求める`,
      desc: `$${p.N}$ 回の $${qMx(q)}$ にあたる回数を求める${exact ? '' : '。回数なので、整数にする'}`,
      why: why('なぜ、かけ算をするの？', `確率 $${qMx(q)}$ は「全体の $${qMx(q)}$ くらい出る」という意味。全体の回数の $${qMx(q)}$ だから、かけ算。`, [{ lines: [ctr(`"全体の回数"×"確率"≒"出る回数"`)] }]),
      quiz: choose('どの式で求められる？', `$${p.N}×${qMx(q)}$`, [[`$${p.N}÷${qMx(q)}$`, '全体の一部だから、もとの回数より少なくなるよ'], q.n !== q.d ? [`$${p.N}-${qMx(q)}$`, '「$' + p.N + '$ 回のうちの、どれだけ」はかけ算だよ'] : null], undefined, () => q.n === q.d),
    });
    return b.done({ answer: `およそ $${near}$ 回`, check: `$${near}$ 回を $${p.N}$ 回でわると、約 $${nMx(Q(Math.round((near / p.N) * 1000), 1000), true)}$。確率 $${qMx(q)}$ と、ほぼ同じになる。\nただし、かならず $${near}$ 回になるわけではない。`, doneGoal: 'およその回数が分かった！' });
  },
});
export const ONE = [die1, card1, ball1, lot1, trump, orand, even, times, inv];
