/* 樹形図で数える問題：硬貨の表と裏・硬貨の合計金額・じゃんけん・点字の表し方。 */
import { choose, steps, why, type Builder } from '../../kit/build.ts';
import { ctr } from '../../kit/line.ts';
import type { Quiz, Why } from '../../kit/theme.ts';
import { rInt, rList, rOpt, vals } from '../../kit/vals.ts';
import { circ, seg, txt, type El, type Scene } from '../../figure/scene.ts';
import { at, boxAt, leafList, paper, PW, showFig, treeFig, type Look, type TN } from './figs.ts';
import { cntLine, askN, chk, finish, kd, no, pEq, range, S, viaNot } from './base.ts';

/* ---- 樹形図の、共通の手 ---- */

/** 同じ枝分かれを n 段くり返した樹形図 */
export function fullTree(levels: readonly (readonly Look[])[], leaf: (path: Look[]) => { hit: boolean; note?: string }): TN[] {
  const go = (d: number, path: Look[]): TN[] => levels[d].map((L) => (d + 1 === levels.length ? { L, ...leaf([...path, L]) } : { L, to: go(d + 1, [...path, L]) }));
  return go(0, []);
}
export const whyTree = (figs: Scene[], note: string): Why =>
  why('なぜ、樹形図をかくの？', '思いつくままに書くと、**もれや重なり** が出る。1つ決めてから次を決める、と順に枝をのばせば、全部を1回ずつ数えられる。', [{ play: figs, ms: 800, note }], '枝をかき落とさないように、いつも同じ順番で枝をのばそう。');
/** 樹形図を1段ずつのばす。forms は、段ごとの式 */
export function growTree(b: Builder, o: { roots: TN[]; heads: string[]; alt: string; forms: string[]; descs: string[]; labels: string[]; tot: number; quiz: Quiz[]; why: Why; goal: string }): void {
  const D = o.forms.length;
  b.group({ label: '樹形図をかく', goal: o.goal, desc: `枝の先は #a{$${o.tot}$ 本}。全部で #a{$${o.tot}$ 通り}`, quiz: o.quiz });
  o.forms.forEach((f, d) =>
    b.step([ctr(`${f}"（通り）"`), ...(d === D - 1 ? [pEq(null, S(o.tot))] : [])], {
      label: o.labels[d],
      desc: o.descs[d],
      fig: treeFig(o.roots, { d: d + 1 }, { heads: o.heads, alt: `${o.alt}（${d + 1}段めまで）` }),
      ...(d === 0 ? { fresh: true } : {}),
      ...(d === D - 1 ? { why: o.why } : {}),
    }),
  );
}
/** 枝の先にメモを書いて、当てはまるものに色をつける */
export function markTree(b: Builder, o: { roots: TN[]; heads: string[]; alt: string; tot: number; hit: number; noteLabel: string; noteDesc: string; ev: string; quiz: Quiz[]; why?: Why; desc?: string }): void {
  b.group({ label: '当てはまる枝を数える', goal: `${o.ev}のは、何通りか数える`, desc: o.desc ?? `${o.ev}のは #b{$${o.hit}$ 通り}`, quiz: o.quiz });
  if (leafList(o.roots).some((l) => l.leaf.note)) b.step([pEq(null, S(o.tot))], { label: o.noteLabel, desc: o.noteDesc, fig: treeFig(o.roots, { notes: true }, { heads: o.heads, alt: `${o.alt}。枝の先に結果を書いた` }) });
  b.step([cntLine(o.hit)], { label: '当てはまる枝に色をつける', desc: o.hit ? `${o.ev}のは #b{$${o.hit}$ 通り}` : `${o.ev}枝は、1本もない`, fig: treeFig(o.roots, { notes: true, hits: true }, { heads: o.heads, alt: `${o.alt}。${o.ev}枝に色がついている` }), ...(o.why ? { why: o.why } : {}) });
}

/* ================ 硬貨 ================ */

type How = 'eq' | 'ge' | 'le';
const HOW_T: Record<How, string> = { eq: 'ちょうど', ge: '以上', le: '以下' };
interface Coin {
  n: number;
  side: '表' | '裏';
  k: number;
  how: How;
}
const HT: Look[] = [
  { t: 'coin', v: '表' },
  { t: 'coin', v: '裏' },
];
const vOf = (l: Look): string => (l.t === 'die' ? S(l.n) : (l.v ?? ''));
const coinHeads = (n: number): string[] => range(n, 1).map((i) => `"${i}枚目"`);
/** 硬貨2枚で「表と裏が1枚ずつ」が2通りあること */
export function whyTwo(): Why {
  const roots = fullTree([HT, HT], (p) => ({ hit: vOf(p[0]) !== vOf(p[1]), note: vOf(p[0]) !== vOf(p[1]) ? '"1枚ずつ"' : `"${vOf(p[0])}が2枚"` }));
  const o = { heads: ['"A"', '"B"'], alt: '硬貨 A・B の樹形図' };
  return why(
    'なぜ、3通りではなく4通りなの？',
    '「表と裏が1枚ずつ」は、**A が表で B が裏** と、**A が裏で B が表** の2通りあるから。',
    [{ play: [treeFig(roots, { d: 1 }, o), treeFig(roots, { notes: true }, o), treeFig(roots, { notes: true, hits: true }, o)], ms: 900, note: '2枚の硬貨に A、B と名前をつけると、ちがいが見える。1枚ずつの確率は $[2/4]=[1/2]$' }],
    '「2枚とも表・1枚ずつ・2枚とも裏」の3つは、起こりやすさが同じではない。だから $[1/3]$ ではない。',
  );
}
const coinEv = (p: Coin): string => (p.k === 0 && p.how !== 'ge' ? `1枚も${p.side}が出ない` : p.how === 'ge' && p.k === 1 ? `少なくとも1枚は${p.side}が出る` : p.how === 'eq' && p.k === p.n ? `$${p.n}$ 枚とも${p.side}が出る` : p.how === 'eq' ? `${p.side}がちょうど $${p.k}$ 枚出る` : `${p.side}が $${p.k}$ 枚${HOW_T[p.how]}${p.how === 'le' ? 'になる' : '出る'}`);
const coin = kd<Coin>({
  kind: {
    k: 'coin',
    name: '硬貨の表と裏',
    group: '硬貨・じゃんけん',
    sub: '3枚投げて、表が2枚',
    form: '{0} 枚の硬貨を同時に投げる。\n{a} が {1} 枚 {b} 出る確率',
    f: [
      { name: '硬貨の枚数', ops: '', size: 's' },
      { name: '出る枚数', ops: '', size: 's' },
    ],
    o: [
      { name: '表か裏か', items: [{ v: 'h', t: '表' }, { v: 't', t: '裏' }] },
      { name: '数え方', items: [{ v: 'eq', t: 'ちょうど' }, { v: 'ge', t: '以上（少なくとも）' }, { v: 'le', t: '以下' }] },
    ],
    ex: [vals('coin', [2, 1], ['h', 'eq']), vals('coin', [3, 2], ['h', 'eq']), vals('coin', [3, 1], ['h', 'ge']), vals('coin', [4, 2], ['t', 'le'])],
    note: '「少なくとも1枚は表」は、表が1枚以上と同じ',
  },
  read(v) {
    const n = rInt(v.f[0], '硬貨の枚数', { min: 1 });
    if (n < 2 || n > 4) throw no('硬貨の枚数は、2枚から4枚までにしてください（5枚からは、樹形図が画面に入りません）');
    const k = rInt(v.f[1], '出る枚数', { min: 0 });
    if (k > n) throw no(`硬貨は${n}枚なので、出る枚数は ${n} までにしてください`);
    return { n, k, side: rOpt(v, 0, ['h', 't']) === 'h' ? '表' : '裏', how: rOpt(v, 1, ['eq', 'ge', 'le']) };
  },
  text: (p) => `硬貨${p.n}枚で、${coinEv(p).replace(/\$| /g, '')}確率`,
  ask: (p) => ({ text: `$${p.n}$ 枚の硬貨を同時に投げる。\n**${coinEv(p)}** 確率を求めよう。` }),
  start: () => '表と裏の出方が、全部で何通りか数える',
  solve(p) {
    const b = steps(),
      tot = 2 ** p.n,
      ev = coinEv(p);
    const cnt = (path: Look[]): number => path.filter((l) => vOf(l) === p.side).length;
    const good = (c: number): boolean => (p.how === 'eq' ? c === p.k : p.how === 'ge' ? c >= p.k : c <= p.k);
    const heads = coinHeads(p.n),
      alt = `硬貨${p.n}枚の樹形図`;
    const mk = (h: (c: number) => boolean): TN[] => fullTree(Array.from({ length: p.n }, () => HT), (path) => ({ hit: h(cnt(path)), note: `"${p.side}"${cnt(path)}"枚"` }));
    const roots = mk(good),
      hit = leafList(roots).filter((l) => l.leaf.hit).length;
    b.start([pEq(null, null)], { label: `${p.n}枚の硬貨`, desc: '硬貨に「1枚目」「2枚目」と名前をつけて、区別して数えよう', goal: '表と裏の出方が、全部で何通りか数える', fig: showFig(range(p.n).map((i) => ({ L: HT[i % 2], cap: heads[i] })), `${p.n}枚の硬貨`) });
    growTree(b, {
      roots,
      heads,
      alt,
      tot,
      goal: '表と裏の出方が、全部で何通りか数える',
      forms: range(p.n).map((d) => (d === 0 ? '2' : `${Array.from({ length: d + 1 }, () => '2').join('×')}=${d === p.n - 1 ? `#a{${tot}}` : 2 ** (d + 1)}`)),
      labels: range(p.n).map((d) => `${d + 1}枚目の枝をかく`),
      descs: range(p.n).map((d) => (d === 0 ? '1枚目は、表か裏の $2$ 通り' : `${d}枚目のそれぞれから、表と裏の $2$ 本ずつ。先は $${2 ** (d + 1)}$ 本`)),
      quiz: askN('表と裏の出方は、全部で何通り？', tot, [[p.n + 1, `${p.side}の枚数だけで分けると、起こりやすさがそろわないよ`], p.n > 2 ? [2 * p.n, `$2×${p.n}$ ではなく、1枚ふえるたびに2倍になるよ`] : [2, 'それは、1枚だけのときの数だよ']]),
      why: p.n === 2 ? whyTwo() : whyTree(range(p.n, 1).map((d) => treeFig(roots, { d }, { heads, alt })), `1枚ふえるたびに、枝の先が2倍になる`),
    });
    /* 「少なくとも1枚」は、反対の「1枚も出ない」から求める */
    if (p.how === 'ge' && p.k === 1) {
      const none = `1枚も${p.side}が出ない`,
        o = p.side === '表' ? '裏' : '表';
      const a = viaNot(b, {
        tot,
        non: 1,
        ev,
        not: none,
        notNg: [[`${p.n}枚とも${p.side}が出る`, '「少なくとも1枚」は「1枚以上」。1枚以上ではないのは、何枚のとき？'], [`${p.side}が1枚だけ出る`, `${p.side}が1枚のときは「少なくとも1枚」に入るよ`]],
        figNon: treeFig(mk((c) => c === 0), { notes: true, hits: true }, { heads, alt: `${alt}。全部${o}の枝に色がついている` }),
        cases: `${p.side}が ${range(p.n, 1).map((i) => `$${i}$ 枚`).join('、')} の場合が、全部入る。`,
        descNon: `全部が${o}になるのは、#b{$1$ 通り} だけ`,
        quizNon: askN(`「${none}」のは、何通り？`, 1, [[p.n, `${p.n}枚とも${o}になる枝を、さがしてみよう`]]),
      });
      return b.done({ answer: `$${a}$`, check: `樹形図で、${p.side}が1枚以上ある枝を直接数えると $${tot - 1}$ 本。\n$[${tot - 1}/${tot}]$ となって、同じ答え。`, doneGoal: '反対から考えて、求められた！' });
    }
    markTree(b, {
      roots,
      heads,
      alt,
      tot,
      hit,
      ev,
      noteLabel: `${p.side}の枚数を書く`,
      noteDesc: `枝を左からたどって、${p.side}が何枚あるかを書く`,
      why: p.n > 2 && p.how === 'eq' && p.k > 0 && p.k < p.n ? why(`なぜ、1通りではないの？`, `「${p.side}が $${p.k}$ 枚」でも、**どの硬貨が${p.side}か** がちがえば、別の出方だから。`, [{ fig: treeFig(roots, { notes: true, hits: true }, { heads, alt }), note: `色のついた $${hit}$ 本は、${p.side}になる硬貨がちがう` }]) : p.n === 2 ? undefined : why('数えもれを、ふせぐには？', '枝の先を **上から順に** たどって、1本ずつ印をつける。', [{ fig: treeFig(roots, { notes: true }, { heads, alt }), note: `${p.side}の枚数を、はじめに全部書いてしまうと、見落とさない` }]),
      quiz: askN(`${ev}のは、何通り？`, hit, [p.how !== 'eq' ? [leafList(mk((c) => c === p.k)).filter((l) => l.leaf.hit).length, `「${HOW_T[p.how]}」だから、$${p.k}$ 枚のほかもあるよ`] : hit > 1 ? [1, `どの硬貨が${p.side}かで、いくつもあるよ`] : null], '通り', '枝を、上から順にたどってみよう'),
    });
    const a = finish(b, hit, tot);
    return b.done({ answer: `$${a}$`, check: chk(hit, tot), doneGoal: '樹形図から、確率が出た！' });
  },
});

/* ================ 硬貨の合計金額 ================ */

interface Money {
  c: number[];
  s: number;
  how: How;
}
const moneyT = (p: Money): string => (p.how === 'eq' ? `ちょうど $${p.s}$ 円になる` : `$${p.s}$ 円${HOW_T[p.how]}になる`);
const money = kd<Money>({
  kind: {
    k: 'money',
    name: '硬貨の合計金額',
    group: '硬貨・じゃんけん',
    sub: '表が出た硬貨の合計',
    form: '{0} 円の硬貨を同時に投げる。\n表が出た硬貨の合計が {1} 円 {a} 確率',
    f: [
      { name: '硬貨の金額', keys: [','], ops: '', size: 'm' },
      { name: '合計金額', ops: '', size: 's' },
    ],
    o: [{ name: '条件', items: [{ v: 'ge', t: '以上になる' }, { v: 'eq', t: 'ちょうどになる' }, { v: 'le', t: '以下になる' }] }],
    ex: [vals('money', ['10,50,100', 100], ['ge']), vals('money', ['10,50,500', 60], ['eq']), vals('money', ['50,100', 50], ['le'])],
    note: '硬貨は「,」で区切って、1枚ずつ入れる（2〜4枚）',
  },
  read(v) {
    const c = rList(v.f[0], '硬貨の金額', { int: true, pos: true, minLen: 2, maxLen: 4, max: 500 }).map((q) => q.n);
    if (c.some((x) => ![1, 5, 10, 50, 100, 500].includes(x))) throw no('硬貨の金額は、1・5・10・50・100・500 からえらんでください');
    return { c, s: rInt(v.f[1], '合計金額', { min: 0, max: 2000 }), how: rOpt(v, 0, ['ge', 'eq', 'le']) };
  },
  text: (p) => `${p.c.join('・')}円玉を投げ、表の合計が${moneyT(p).replace(/\$| /g, '')}確率`,
  ask: (p) => ({ text: `${p.c.map((x) => `$${x}$ 円`).join('、')}の硬貨を1枚ずつ、同時に投げる。\n表が出た硬貨の合計金額が **${moneyT(p)}** 確率を求めよう。` }),
  start: () => '表と裏の出方が、全部で何通りか数える',
  solve(p) {
    const b = steps(),
      n = p.c.length,
      tot = 2 ** n,
      heads = p.c.map((x) => `"${x}円"`),
      alt = `${p.c.join('円・')}円の硬貨の樹形図`;
    const sum = (path: Look[]): number => path.reduce((s, l, i) => s + (vOf(l) === '表' ? p.c[i] : 0), 0);
    const good = (x: number): boolean => (p.how === 'eq' ? x === p.s : p.how === 'ge' ? x >= p.s : x <= p.s);
    const roots = fullTree(p.c.map(() => HT), (path) => ({ hit: good(sum(path)), note: `${sum(path)}"円"` })),
      ls = leafList(roots),
      hit = ls.filter((l) => l.leaf.hit).length,
      exact = ls.filter((l) => sum(l.path) === p.s).length,
      ev = `合計が${moneyT(p)}`,
      one = ls.find((l) => l.path.filter((x) => vOf(x) === '表').length === 2) ?? ls[0];
    b.start([pEq(null, null)], { label: '硬貨と金額', desc: '裏が出た硬貨は、数えない。表の硬貨の金額だけをたす', goal: '表と裏の出方が、全部で何通りか数える', fig: showFig(p.c.map((x, i) => ({ L: { t: 'coin', v: '表' }, cap: heads[i] || S(x) })), alt) });
    growTree(b, {
      roots, heads, alt, tot,
      goal: '表と裏の出方が、全部で何通りか数える',
      forms: range(n).map((d) => (d === 0 ? '2' : `${Array.from({ length: d + 1 }, () => '2').join('×')}=${d === n - 1 ? `#a{${tot}}` : 2 ** (d + 1)}`)),
      labels: p.c.map((x) => `${x}円の枝をかく`),
      descs: range(n).map((d) => (d === 0 ? `$${p.c[0]}$ 円は、表か裏の $2$ 通り` : `それぞれから、$${p.c[d]}$ 円の表と裏。先は $${2 ** (d + 1)}$ 本`)),
      quiz: askN('表と裏の出方は、全部で何通り？', tot, [[2 * n, '1枚ふえるたびに、2倍になるよ'], [n, 'それは、硬貨の枚数だよ']]),
      why: whyTree(range(n, 1).map((d) => treeFig(roots, { d }, { heads, alt })), '硬貨を左から1枚ずつ決めていく'),
    });
    markTree(b, {
      roots, heads, alt, tot, hit, ev,
      noteLabel: '合計金額を書く',
      noteDesc: '枝をたどって、表の硬貨の金額だけをたす',
      why: why('合計は、どうやって出すの？', '枝を左からたどって、**表の硬貨だけ** をたす。裏は $0$ 円と考える。', [{ lines: ctr(`${one.path.map((l, i) => (vOf(l) === '表' ? S(p.c[i]) : '0')).join('+')}=${sum(one.path)}"（円）"`), note: `${one.path.map((l, i) => `$${p.c[i]}$ 円が${vOf(l)}`).join('、')}のとき` }], p.how === 'eq' ? '全部が裏のときの $0$ 円も、1通りに数える。' : `「$${p.s}$ 円${HOW_T[p.how]}」は、ちょうど $${p.s}$ 円も入る。`),
      quiz: askN(`${ev}のは、何通り？`, hit, [p.how !== 'eq' && exact ? [hit - exact, `ちょうど $${p.s}$ 円も入るよ`] : null, [tot - hit, 'それは、当てはまらないほうの数だよ']]),
    });
    const a = finish(b, hit, tot);
    return b.done({ answer: `$${a}$`, check: chk(hit, tot), doneGoal: '合計金額の確率が出た！' });
  },
});

/* ================ じゃんけん ================ */

type RK = 'a' | 'solo' | 'draw' | 'dec';
interface Rps {
  n: 2 | 3;
  to: RK;
}
const HAND = ['グ', 'チ', 'パ'];
const HANDS: Look[] = HAND.map((v) => ({ t: 'word', v }));
/** 勝つ人の番号。あいこなら空 */
export function winners(h: readonly number[]): number[] {
  const set = [...new Set(h)];
  if (set.length !== 2) return [];
  const [x, y] = set,
    w = (x + 1) % 3 === y ? x : y;
  return h.flatMap((v, i) => (v === w ? [i] : []));
}
const rpsT = (p: Rps): string => ({ a: p.n === 2 ? 'A が勝つ' : 'A だけが勝つ', solo: p.n === 2 ? '勝つ人が決まる' : '1人だけが勝つ', draw: 'あいこになる', dec: '勝つ人が決まる' })[p.to];
const rps = kd<Rps>({
  kind: {
    k: 'rps',
    name: 'じゃんけん',
    group: '硬貨・じゃんけん',
    sub: '2人・3人で1回',
    form: '{a} で1回じゃんけんをする。\n{b} 確率',
    f: [],
    o: [
      { name: '人数', items: [{ v: 'n2', t: '2人' }, { v: 'n3', t: '3人' }] },
      { name: '求めるもの', items: [{ v: 'a', t: 'A だけが勝つ' }, { v: 'draw', t: 'あいこになる' }, { v: 'solo', t: '1人だけが勝つ' }, { v: 'dec', t: '勝つ人が決まる' }] },
    ],
    ex: [vals('rps', [], ['n2', 'a']), vals('rps', [], ['n3', 'draw']), vals('rps', [], ['n3', 'solo'])],
    note: 'グー・チョキ・パーは、どれも同じくらい出しやすいとする',
  },
  read: (v) => ({ n: rOpt(v, 0, ['n2', 'n3']) === 'n2' ? 2 : 3, to: rOpt(v, 1, ['a', 'draw', 'solo', 'dec']) }),
  text: (p) => `${p.n}人のじゃんけんで、${rpsT(p).replace(/ /g, '')}確率`,
  ask: (p) => ({ text: `${p.n === 2 ? 'A と B の2人' : 'A、B、C の3人'}で、じゃんけんを1回する。\n**${rpsT(p)}** 確率を求めよう。\n（グー・チョキ・パーは、どれも同じくらい出しやすいとする）` }),
  start: () => '手の出し方が、全部で何通りか数える',
  solve(p) {
    const b = steps(),
      tot = 3 ** p.n,
      names = ['"A"', '"B"', '"C"'].slice(0, p.n),
      alt = `${p.n}人のじゃんけんの樹形図`,
      ev = rpsT(p);
    const good = (w: number[]): boolean => (p.to === 'draw' ? !w.length : p.to === 'dec' ? !!w.length : p.to === 'solo' ? w.length === 1 : w.length === 1 && w[0] === 0);
    const idx = (path: Look[]): number[] => path.map((l) => HAND.indexOf(vOf(l)));
    const roots = fullTree(names.map(() => HANDS), (path) => {
      const w = winners(idx(path));
      return { hit: good(w), note: w.length ? `"${w.map((i) => 'ABC'[i]).join('・')}"` : 'あいこ' };
    });
    const ls = leafList(roots),
      hit = ls.filter((l) => l.leaf.hit).length,
      same = 3;
    b.start([pEq(null, null)], { label: 'じゃんけん', desc: '「グ」はグー、「チ」はチョキ、「パ」はパー', goal: '手の出し方が、全部で何通りか数える', fig: showFig(names.map((c, i) => ({ L: HANDS[i], cap: c })), `${p.n}人がじゃんけんをする絵`) });
    growTree(b, {
      roots, heads: names, alt, tot,
      goal: '手の出し方が、全部で何通りか数える',
      forms: range(p.n).map((d) => (d === 0 ? '3' : `${Array.from({ length: d + 1 }, () => '3').join('×')}=${d === p.n - 1 ? `#a{${tot}}` : 3 ** (d + 1)}`)),
      labels: range(p.n).map((d) => `${'ABC'[d]} の手をかく`),
      descs: range(p.n).map((d) => (d === 0 ? 'A の手は、グー・チョキ・パーの $3$ 通り' : `それぞれから、${'ABC'[d]} の手の $3$ 本ずつ。先は $${3 ** (d + 1)}$ 本`)),
      quiz: askN('手の出し方は、全部で何通り？', tot, [[3, '「勝ち・負け・あいこ」ではなく、手の組み合わせで数えよう'], [3 * p.n, `1人ふえるたびに、3倍になるよ`]]),
      why: why(
        '「勝ち・負け・あいこ」で数えたら？',
        'それぞれの **起こりやすさが同じかどうか**、数えてみないと分からない。だから、手の出し方で数える。',
        [{ play: range(p.n, 1).map((d) => treeFig(roots, { d }, { heads: names, alt })), ms: 800, note: `枝の先の $${tot}$ 通りは、どれも同じくらい起こりやすい` }],
        p.n === 3 ? '3人のときは「3通りだから $[1/3]$」のように考えると、まちがえることが多い。' : undefined,
      ),
    });
    markTree(b, {
      roots, heads: names, alt, tot, hit, ev,
      noteLabel: '勝つ人を書く',
      noteDesc: 'グーはチョキに、チョキはパーに、パーはグーに勝つ',
      why:
        p.to === 'draw' && p.n === 3
          ? why('3人のあいこは、どんなとき？', '「**3人とも同じ手**」と「**3人とも、ちがう手**」の、2つの場合がある。', [{ lines: [ctr('"同じ手："3"通り"'), ctr('"ちがう手："3×2×1=6"（通り）"'), ctr('3+6=9"（通り）"')] }, { text: 'グー・チョキ・パーが全部そろうと、だれの勝ちとも決められない。' }], '「3人とも同じ手」だけを、あいことしないように。')
          : why('枝の先で、何を見ればいい？', `${p.n}人の手をならべて、**勝つ人がだれか** を書いておくと、見落とさない。`, [{ fig: treeFig(roots, { notes: true }, { heads: names, alt }), note: p.n === 3 ? '3人とも同じ手のときと、3人ともちがう手のときは、あいこ' : '同じ手のときは、あいこ' }]),
      quiz: askN(`${ev}のは、何通り？`, hit, [p.n === 3 && p.to === 'draw' ? [same, '3人とも、ちがう手のときも、あいこだよ'] : [1, 'グーで勝つときのほかにも、あるよ'], p.to === 'solo' && p.n === 3 ? [3, 'B だけ、C だけが勝つ場合も数えよう'] : null]),
    });
    const a = finish(b, hit, tot);
    return b.done({ answer: `$${a}$`, check: chk(hit, tot, p.to === 'a' ? `A が${p.n === 2 ? '' : 'ひとりで'}勝つのは、グー・チョキ・パーのそれぞれで1通りずつ。\n` : p.to === 'draw' && p.n === 3 ? '同じ手の $3$ 通りと、ちがう手の $6$ 通りで、$9$ 通り。\n' : ''), doneGoal: 'じゃんけんの確率が出た！' });
  },
});

/* ================ 点字などの、表し方の数 ================ */

interface Dots {
  n: number;
  lamp: boolean;
}
/** 点（電球）の絵。on の番号がうき出している */
function dotsPic(n: number, on: number[], els: El[], x0: number, y0: number, g: number, id: string): void {
  const rows = n <= 6 ? 3 : 2,
    cols = Math.ceil(n / rows);
  range(n).forEach((i) => {
    const x = x0 + Math.floor(i / rows) * g - ((cols - 1) * g) / 2,
      y = y0 + (i % rows) * g;
    els.push(circ(`${id}${i}`, at(x, y), on.includes(i) ? g * 0.34 : g * 0.2, { pen: on.includes(i) ? 'b' : 'g', fill: on.includes(i) ? 0.7 : 0.05, w: 1.6 }));
  });
}
/** 1つふえるたびに2倍、の図 */
function doubleFig(n: number, upto: number): Scene {
  const els: El[] = [];
  const cols = n <= 5 ? n : Math.ceil(n / 2),
    cw = PW / cols;
  range(upto).forEach((i) => {
    const x = (i % cols) * cw + cw / 2,
      y = Math.floor(i / cols) * 84 + 30;
    els.push(boxAt(`b${i}`, x - cw / 2 + 3, y - 8, cw - 27, 44, { pen: i === n - 1 ? 'b' : 'a', fill: i === n - 1 ? 0.36 : 0.12, w: 1.4 }), txt(`v${i}`, at(x - 10.5, y + 14), S(2 ** (i + 1)), { size: 17, bold: true }), txt(`c${i}`, at(x - 10.5, y - 19), `"${i + 1}個"`, { size: 12.5 }));
    /* 2段めのはじめの「×2」は、1段めの右はしに書く */
    if (i > 0) els.push(txt(`x${i}`, i % cols ? at(x - cw / 2 - 10.5, y + 14) : at(PW - 10.5, y - 70), '×2', { size: 11.5, pen: 'c', bold: true }));
  });
  return paper(els, Math.ceil(n / cols) * 84 - 8, `1個ふえるたびに2倍になる図。${upto}個で${2 ** upto}通り`);
}
const dots = kd<Dots>({
  kind: {
    k: 'dots',
    name: '点字などの表し方',
    group: '硬貨・じゃんけん',
    sub: '6つの点で、何通り表せる',
    form: '{0} 個の {a}\n全部で何通りの表し方がある？',
    f: [{ name: '点の個数', ops: '', size: 's' }],
    o: [{ name: '使うもの', items: [{ v: 'dot', t: '点（うき出す・うき出さない）' }, { v: 'lamp', t: '電球（つく・消える）' }] }],
    ex: [vals('dots', [6], ['dot']), vals('dots', [4], ['lamp']), vals('dots', [3], ['dot'])],
    note: '1つもうき出さない場合も、1通りと数える',
  },
  read: (v) => ({ n: rInt(v.f[0], '個数', { min: 2, max: 10 }), lamp: rOpt(v, 0, ['dot', 'lamp']) === 'lamp' }),
  text: (p) => (p.lamp ? `${p.n}個の電球の、つき方は何通り` : `${p.n}個の点の、表し方は何通り`),
  ask: (p) => ({
    text: p.lamp
      ? `$${p.n}$ 個の電球が、1列にならんでいる。それぞれ「つく」か「消える」かのどちらかである。\nつき方は、全部で **何通り** ある？\n（全部消えている場合も、1通りと数える）`
      : `点字では、指でさわって分かるように、点を **うき出させて** 文字を表す。\n$${p.n}$ 個の点が、それぞれ「うき出す」か「うき出さない」かのどちらかのとき、\n表し方は、全部で **何通り** ある？\n（1つもうき出さない場合も、1通りと数える）`,
  }),
  start: () => '点を1個ずつふやして、何通りか調べる',
  solve(p) {
    const b = steps(),
      { n } = p,
      it = p.lamp ? '電球' : '点',
      [on, off] = p.lamp ? ['つく', '消える'] : ['うき出す', 'うき出さない'],
      tot = 2 ** n;
    const YN: Look[] = [
      { t: 'word', v: '○', pen: 'b' },
      { t: 'word', v: '×' },
    ];
    const m = Math.min(3, n);
    const roots = fullTree(range(m).map(() => YN), () => ({ hit: false })),
      heads = range(m, 1).map((i) => `"${i}個目"`),
      tf = (d: number): Scene => treeFig(roots, { d, foot: `"○ は${on}、× は${off}"` }, { heads, alt: `${it}${d}個の樹形図` });
    const pic: El[] = [];
    dotsPic(n, [0, 2, 3], pic, PW / 2, 22, n <= 6 ? 34 : 38, 'd');
    pic.push(seg('base', at(PW / 2 - 90, n <= 6 ? 114 : 86), at(PW / 2 + 90, n <= 6 ? 114 : 86), { pen: 'g', w: 0.8, o: 0.5 }));
    b.start([ctr(`${n}"個の${it}"`)], { label: `${n}個の${it}`, desc: `大きい丸が「${on}」、小さい丸が「${off}」の例`, goal: `${it}を1個ずつふやして、何通りか調べる`, fig: paper(pic, n <= 6 ? 122 : 94, `${n}個の${it}の例`) });
    b.add([ctr('2"（通り）"')], { label: '1個で考える', goal: `まず、${it}が1個だけのときを数える`, desc: `「${on}」か「${off}」の、$2$ 通り`, fig: tf(1), fresh: true, quiz: askN(`${it}が1個なら、何通り？`, 2, [[1, `「${off}」場合も、1通りに数えるよ`]]) });
    b.add([ctr('2×2=4"（通り）"')], { label: '2個で考える', goal: '1個ふえると、何倍になるかを見る', desc: '1個目のそれぞれに、2個目が $2$ 通りずつ', fig: tf(2), quiz: askN(`${it}が2個なら、何通り？`, 4, [[3, `1個目が「${on}」でも「${off}」でも、枝が2本ずつ出るよ`], [2, 'それは、1個だけのときの数だよ']], '通り', '樹形図の枝を、思いうかべてみよう'), why: why('なぜ、2をかけるの？', 'どの枝の先からも、新しく **2本ずつ** 枝が出るから。', [{ play: range(m, 1).map(tf), ms: 900, note: '枝の先が、1段ごとに2倍になる' }], `「$2×${n}$」や「$2+2+…$」ではない。`) });
    if (n >= 3) b.add([ctr('2×2×2=8"（通り）"')], { label: '3個で考える', goal: '同じように、もう1個ふやす', desc: '$4$ 通りのそれぞれから、また $2$ 本ずつ', fig: tf(3), quiz: askN(`${it}が3個なら、何通り？`, 8, [[6, '$4$ 通りのそれぞれから、2本ずつ枝が出るよ']]) });
    b.add([ctr(n <= 7 ? `${range(n).map(() => '2').join('×')}=#b{${tot}}"（通り）"` : `2^{${n}}=#b{${tot}}"（通り）"`)], {
      label: `${n}個のときの数`,
      goal: `${n}個のときの、全部の数を求める`,
      desc: `$2$ を $${n}$ 回かける。全部で #b{$${tot}$ 通り}`,
      fig: doubleFig(n, n),
      quiz: choose('全部の数を求める式は、どれ？', `$2^{${n}}$`, [n !== 2 ? [`$2×${n}$`, '1個ふえるたびに、2倍になっていたよ'] : ['$2+1$', '1個ふえるたびに、2倍になっていたよ'], n === 4 ? ['$2^3$', '3個のときから、もう1個ふえているよ'] : n !== 2 ? [`$${n}^2$`, `かけるのは $2$。$${n}$ 回かけるよ`] : null, [`$2^{${n}}-1$`, `全部「${off}」の場合も、1通りに数えるよ`]]),
      why: why('同じ考え方が、使えるのは？', '**1つ1つに、同じ数の選び方がある** とき。', [{ fig: doubleFig(n, n) }, { text: `硬貨 $${n}$ 枚の表と裏も、同じ $${tot}$ 通りになる。` }]),
    });
    return b.done({ answer: `$${tot}$ 通り`, check: `1個ふえるたびに2倍。$${range(n, 1).map((i) => 2 ** i).join('$、$')}$ と順にたどると、$${n}$ 個めで $${tot}$ になる。`, doneGoal: '全部で何通りか、分かった！' });
  },
});
export const TREE = [coin, money, rps, dots];
