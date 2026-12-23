/* ならべる問題：カードで整数をつくる・1列にならぶ。順番を区別する（樹形図。多いときは全部を書き出す）。 */
import { steps, why, type Builder } from '../../kit/build.ts';
import { ctr } from '../../kit/line.ts';
import type { Quiz, Why } from '../../kit/theme.ts';
import { rInt, rList, rOpt, vals } from '../../kit/vals.ts';
import type { Scene } from '../../figure/scene.ts';
import { itemsFig, showFig, treeFig, wallFig, type Look, type TN } from './figs.ts';
import { cntLine, askN, chk, COND_ITEMS, COND_KS, COND_NOTE, condHint, condP, condT, finish, kd, listT, no, ok, pEq, range, readCond, S, sumLine, type Cond } from './base.ts';

/** ちがうものを k 個ならべる、全部のならべ方（番号） */
export function perms(n: number, k: number, first: (i: number) => boolean = () => true): number[][] {
  const go = (p: number[]): number[][] => (p.length === k ? [p] : range(n).filter((i) => !p.includes(i) && (p.length > 0 || first(i))).flatMap((i) => go([...p, i])));
  return go([]);
}
interface Arr {
  items: Look[];
  ps: number[][];
  k: number;
  /** 1つの場合を書いた文字（mx） */
  name: (p: number[]) => string;
  hit: (p: number[]) => boolean;
  heads: string[];
  alt: string;
}
const small = (a: Arr): boolean => a.ps.length <= 24;
function rootsOf(a: Arr): TN[] {
  const go = (pre: number[]): TN[] => {
    const nx = [...new Set(a.ps.filter((p) => pre.every((x, i) => p[i] === x)).map((p) => p[pre.length]))];
    return nx.map((i) => {
      const q = [...pre, i];
      return q.length === a.k ? { L: a.items[i], hit: a.hit(q), note: `"→ "${a.name(q)}` } : { L: a.items[i], to: go(q) };
    });
  };
  return go([]);
}
/** 図。小さければ樹形図、大きければ、先頭ごとに行をそろえて全部を書く */
function arrFig(a: Arr, st: { d?: number; vals?: boolean; hits?: boolean; r?: number }): Scene {
  if (small(a)) return treeFig(rootsOf(a), { ...(st.d ? { d: st.d } : {}), ...(st.r ? { r: st.r } : {}), notes: !!st.vals, hits: !!st.hits }, { heads: a.heads, alt: `${a.alt}の樹形図` });
  const per = a.ps.filter((p) => p[0] === a.ps[0][0]).length,
    cols = per === 5 ? 10 : per === 20 ? 10 : per === 24 ? 8 : per;
  return wallFig(a.ps.map((p) => ({ v: a.name(p), hit: a.hit(p) })), cols, { hits: !!st.hits, ...(st.r ? { upto: per * st.r } : {}) }, `${a.alt}を、全部書き出した図`);
}
/** 全部の場合を数える。cs は、1番目・2番目…のえらび方の数 */
function growArr(b: Builder, a: Arr, o: { goal: string; cs: number[]; labels: string[]; descs: string[]; quiz: Quiz[]; why: Why }): void {
  const tot = a.ps.length,
    K = o.cs.length;
  b.group({ label: small(a) ? '樹形図をかく' : '全部の場合を数える', goal: o.goal, desc: `全部で #a{$${tot}$ 通り}`, quiz: o.quiz });
  o.cs.forEach((_, d) => {
    const v = o.cs.slice(0, d + 1).reduce((x, y) => x * y, 1),
      last = d === K - 1;
    b.step([ctr(`${o.cs.slice(0, d + 1).join('×')}${d ? `=${last ? `#a{${v}}` : v}` : ''}"（通り）"`), ...(last ? [pEq(null, S(tot))] : [])], {
      label: o.labels[d],
      desc: o.descs[d],
      fig: small(a) ? arrFig(a, { d: d + 1 }) : last ? arrFig(a, {}) : d === 0 ? showFig(a.items.map((L) => ({ L })), a.alt, { s: 40, head: `"${o.labels[0]}"` }) : arrFig(a, { r: 1 }),
      ...(d === 0 ? { fresh: true } : {}),
      ...(last ? { why: o.why } : {}),
    });
  });
}
function hitArr(b: Builder, a: Arr, o: { ev: string; quiz: Quiz[]; why: Why; noteLabel: string; noteDesc: string }): number {
  const tot = a.ps.length,
    hit = a.ps.filter(a.hit).length,
    fs = [...new Set(a.ps.map((p) => p[0]))],
    sl = sumLine(fs.map((f) => a.ps.filter((p) => p[0] === f && a.hit(p)).length));
  b.group({ label: small(a) ? '当てはまる枝を数える' : '当てはまるものを数える', goal: `「${o.ev}」のは、何通りか数える`, desc: `${o.ev}のは #b{$${hit}$ 通り}`, quiz: o.quiz });
  if (small(a)) b.step([pEq(null, S(tot))], { label: o.noteLabel, desc: o.noteDesc, fig: arrFig(a, { vals: true }) });
  b.step([sl ?? cntLine(hit)], { label: '色をつけて数える', desc: hit ? `先頭ごとに数えて、あとでたす。#b{$${hit}$ 通り}` : `${o.ev}場合は、1つもない`, fig: arrFig(a, { vals: true, hits: true }), why: o.why });
  return hit;
}

/* ================ カードで整数をつくる ================ */

interface Numc {
  c: number[];
  k: 2 | 3;
  cond: Cond;
}
const POS = { 2: ['十の位', '一の位'], 3: ['百の位', '十の位', '一の位'] } as const;
const numc = kd<Numc>({
  kind: {
    k: 'numc',
    name: 'カードで整数をつくる',
    group: '玉・くじ・カード',
    sub: '2けたの偶数ができる',
    form: '数字 {0} のカードから\n続けてひき、ひいた順に左からならべて\n{a} の整数をつくる。\n{1} {b} 確率',
    f: [
      { name: 'カードの数字', keys: [','], ops: '', size: 'l' },
      { name: '条件の数', ops: '', size: 's' },
    ],
    o: [
      { name: 'けた数', items: [{ v: 'k2', t: '2けた（2枚）' }, { v: 'k3', t: '3けた（3枚）' }] },
      { name: '条件', items: COND_ITEMS },
    ],
    ex: [vals('numc', ['1,2,3,4', ''], ['k2', 'even']), vals('numc', ['1,2,3,4', 3], ['k3', 'mul']), vals('numc', ['0,1,2,3', ''], ['k2', 'even']), vals('numc', ['1,2,3,4,5', 300], ['k3', 'ge'])],
    note: `数字は「,」で区切って入れる（3〜6枚、0〜9）。${COND_NOTE}`,
  },
  read(v) {
    const c = rList(v.f[0], 'カードの数字', { int: true, min: 0, max: 9, minLen: 3, maxLen: 6 }).map((q) => q.n);
    if (new Set(c).size !== c.length) throw no('同じ数字のカードがあります。ちがう数字にしてください');
    return { c, k: rOpt(v, 0, ['k2', 'k3']) === 'k2' ? 2 : 3, cond: readCond(v, 1, rOpt(v, 1, COND_KS)) };
  },
  text: (p) => `${p.c.join('・')}のカードでつくる${p.k}けたの数が${condP(p.cond)}の確率`,
  ask: (p) => ({ text: `$${p.c.join('$、$')}$ の数字を1つずつ書いた $${p.c.length}$ 枚のカードから、\n続けて $${p.k}$ 枚ひき、ひいた順に左からならべて、$${p.k}$ けたの整数をつくる。\nできた整数が **${condT(p.cond)}** である確率を求めよう。${p.c.includes(0) ? `\n（いちばん上の位が $0$ になるときは、整数ができないので、ひきなおす）` : ''}` }),
  start: () => 'できる整数が、全部で何個か数える',
  solve(p) {
    const b = steps(),
      n = p.c.length,
      zero = p.c.includes(0),
      items: Look[] = p.c.map((v) => ({ t: 'card', v: S(v) })),
      num = (x: number[]): number => x.reduce((s, i) => 10 * s + p.c[i], 0),
      pos = POS[p.k];
    const a: Arr = { items, k: p.k, ps: perms(n, p.k, (i) => p.c[i] !== 0), name: (x) => S(num(x)), hit: (x) => ok(p.cond, num(x)), heads: pos.map((x) => `"${x}"`), alt: `${p.c.join('、')}のカードでつくる${p.k}けたの整数` };
    const tot = a.ps.length,
      cs = range(p.k).map((d) => (d === 0 ? (zero ? n - 1 : n) : n - d)),
      ev = `${condT(p.cond)}になる`,
      full = perms(n, p.k).length;
    b.start([pEq(null, null)], { label: 'カード', desc: 'ひいたカードはもどさない。同じ数字は、2回使えない', goal: 'できる整数が、全部で何個か数える', fig: itemsFig(items, () => false, {}, `${p.c.join('、')}のカード`) });
    const why0 = why('いちばん上の位に、0 を置ける？', `置けない。$0${p.c.filter((x) => x)[0]}${p.k === 3 ? (p.c.filter((x) => x)[1] ?? '') : ''}$ のような数は、$${p.k}$ けたの整数ではないから。`, [{ lines: [ctr(`"${pos[0]}："${n}-1=${n - 1}"（通り）"`), ctr(`"${pos[1]}："${n}-1=${n - 1}"（通り）"`)], note: `${pos[1]}には、$0$ も置ける。使った1枚をのぞいて、$${n - 1}$ 通り` }], `$0$ をふくめて $${full}$ 通りとしないように。`);
    const whyK = why('なぜ、1つずつへるの？', '前の位で使ったカードは、**もう使えない** から。', [small(a) ? { play: range(p.k, 1).map((d) => arrFig(a, { d })), ms: 900, note: '枝の先のカードは、左にあるカードをのぞいたもの' } : { lines: ctr(`${cs.join('×')}=${tot}`) }, ...(small(a) ? [] : [{ fig: arrFig(a, { r: 1 }), note: `はじめが $${p.c.filter((x) => x)[0]}$ のものだけで、$${tot / cs[0]}$ 通り` }])], '同じ数字を2回使った $11$ や $22$ は、できない。');
    growArr(b, a, {
      goal: 'できる整数が、全部で何個か数える',
      cs,
      labels: pos.map((x) => `${x}を決める`),
      descs: range(p.k).map((d) => (d === 0 ? (zero ? `${pos[0]}は、$0$ をのぞいた $${n - 1}$ 通り` : `${pos[0]}は、$${n}$ 枚のどれでもよい`) : `${pos[d]}は、使ったカードをのぞいた $${n - d}$ 通りずつ`)),
      quiz: askN('できる整数は、全部で何個？', tot, [zero ? [full, 'いちばん上の位に、0 は置けないよ'] : [n ** p.k, '同じカードは、2回使えないよ'], [cs.reduce((x, y) => x + y, 0), 'たすのではなく、枝の数をかけよう'], zero ? [n ** p.k, '同じカードは、2回使えないよ'] : null], '個'),
      why: zero ? why0 : whyK,
    });
    const ones = p.cond.c === 'even' || p.cond.c === 'odd' || (p.cond.c === 'mul' && (p.cond.n === 5 || p.cond.n === 2));
    const hits = a.ps.filter(a.hit);
    const hit = hitArr(b, a, {
      ev,
      noteLabel: 'できる整数を書く',
      noteDesc: '枝を左からたどって、できる整数を書く',
      quiz: askN(`${ev}ものは、何個？`, hits.length, [p.cond.c === 'ge' || p.cond.c === 'le' ? [a.ps.filter((x) => a.hit(x) && num(x) !== p.cond.n).length, `ちょうど $${p.cond.n}$ も入るよ`] : null, [tot - hits.length, 'それは、当てはまらないほうの数だよ'], [Math.ceil(hits.length / 2), '先頭の数字ごとに、分けて数えてみよう']], '個', '先頭の数字ごとに、分けて数えてみよう'),
      why: ones
        ? why('どこを見れば、見分けられる？', `**一の位** だけを見ればよい。${condHint(p.cond)}。`, [{ fig: arrFig(a, { vals: true, hits: true }), note: `一の位が ${p.c.filter((x) => ok(p.cond, x)).map((x) => `$${x}$`).join('、') || 'どのカードでも、条件に合わない'}${p.c.some((x) => ok(p.cond, x)) ? ' のもの' : ''}` }])
        : why('どうやって、見分けるの？', `${condHint(p.cond)}。1つずつ確かめる。`, [{ fig: arrFig(a, { vals: true, hits: true }) }, ...(p.cond.c === 'mul' && p.cond.n === 3 ? [{ text: '$3$ の倍数は、**各位の数の和も $3$ の倍数** になる。たとえば $24$ は $2+4=6$。' }] : p.cond.c === 'ge' || p.cond.c === 'le' ? [{ text: `大きさは、上の位から順にくらべる。` }] : [])]),
    });
    const r = finish(b, hit, tot);
    return b.done({ answer: `$${r}$`, check: chk(hit, tot, hit && hit <= 8 ? `当てはまるのは ${listT(hits.map((x) => S(num(x))), 8)}。\n` : '').replace(/通り/g, '個'), doneGoal: 'できる整数の確率が出た！' });
  },
});

/* ================ 1列にならぶ ================ */

type LK = 'adj' | 'first' | 'end' | 'before';
interface Ln {
  n: number;
  to: LK;
}
const LEV: Record<LK, string> = { adj: 'A と B がとなりどうしになる', first: 'A がいちばん前になる', end: 'A が、いちばん前かいちばん後ろになる', before: 'A が B より前になる' };
const AZ = 'ABCDE';
const line = kd<Ln>({
  kind: {
    k: 'line',
    name: '1列にならぶ',
    group: 'えらぶ・ならぶ',
    sub: 'A と B がとなりになる',
    form: '{0} 人がくじで順番を決めて、\n1列にならぶ。\n{a} 確率',
    f: [{ name: '人数', ops: '', size: 's' }],
    o: [{ name: '求めるもの', items: (['adj', 'first', 'end', 'before'] as const).map((v) => ({ v, t: LEV[v] })) }],
    ex: [vals('line', [3], ['adj']), vals('line', [4], ['first']), vals('line', [4], ['adj']), vals('line', [5], ['end'])],
    note: '3人から5人まで。発表やリレーの順番も、同じ考え方',
  },
  read(v) {
    const n = rInt(v.f[0], '人数', { min: 1 });
    if (n < 3 || n > 5) throw no('人数は、3人から5人までにしてください（6人では 720通りになり、画面に書き出せません）');
    return { n, to: rOpt(v, 0, ['adj', 'first', 'end', 'before']) };
  },
  text: (p) => `${p.n}人が1列にならび、${LEV[p.to].replace(/ |、/g, '')}確率`,
  ask: (p) => ({ text: `${range(p.n).map((i) => `$${AZ[i]}$`).join('、')} の $${p.n}$ 人が、くじびきで順番を決めて、1列にならぶ。\n**${LEV[p.to]}** 確率を求めよう。` }),
  start: () => 'ならび方が、全部で何通りか数える',
  solve(p) {
    const b = steps(),
      { n } = p,
      items: Look[] = range(n).map((i) => ({ t: 'word', v: AZ[i], ...(i < (p.to === 'adj' || p.to === 'before' ? 2 : 1) ? { pen: 'a' as const } : {}) }));
    const F: Record<LK, (x: number[]) => boolean> = { adj: (x) => Math.abs(x.indexOf(0) - x.indexOf(1)) === 1, first: (x) => x[0] === 0, end: (x) => x[0] === 0 || x[n - 1] === 0, before: (x) => x.indexOf(0) < x.indexOf(1) };
    const a: Arr = { items, k: n, ps: perms(n, n), name: (x) => `"${x.map((i) => AZ[i]).join('')}"`, hit: F[p.to], heads: range(n, 1).map((i) => `"${i}番"`), alt: `${n}人のならび方` };
    const tot = a.ps.length,
      ev = LEV[p.to],
      cs = range(n).map((d) => n - d);
    b.start([pEq(null, null)], { label: `${n}人がならぶ`, desc: '前から順に、1番目・2番目…を決めていく', goal: 'ならび方が、全部で何通りか数える', fig: showFig(items.map((L) => ({ L })), `${n}人の名前`, { s: 42 }) });
    growArr(b, a, {
      goal: 'ならび方が、全部で何通りか数える',
      cs,
      labels: range(n, 1).map((i) => `${i}番目を決める`),
      descs: range(n).map((d) => (d === 0 ? `1番目は、$${n}$ 人のだれでもよい` : d === n - 1 ? '最後は、のこった $1$ 人に決まる' : `${d + 1}番目は、のこりの $${n - d}$ 人`)),
      quiz: askN('ならび方は、全部で何通り？', tot, [[n * n, '1人ならぶたびに、のこりの人数が1人へるよ'], [cs.reduce((x, y) => x + y, 0), 'たすのではなく、枝の数をかけよう'], [n, 'それは、1番目の決め方だよ']]),
      why: why('なぜ、1人ずつへるの？', 'もうならんだ人は、**次の番にはえらべない** から。', [small(a) ? { play: range(n, 1).map((d) => arrFig(a, { d })), ms: 800, note: `$${cs.join('×')}=${tot}$` } : { fig: arrFig(a, { r: 1 }), note: `A が1番目のならび方だけで、$${tot / n}$ 通り。B、C、… が1番目のときも、同じ数ずつある` }]),
    });
    const hits = a.ps.filter(a.hit).length;
    const half: Record<LK, [string, string]> = {
      adj: ['A と B は、どちらが前でもいいの？', '「となりどうし」なので、**AB の順も、BA の順も** 当てはまる。'],
      first: ['A が1番目だと、何通りになる？', `のこりの $${n - 1}$ 人のならび方の数だけある。$${cs.slice(1).join('×')}=${tot / n}$ 通り。`],
      end: ['両はしのどちらも、数えるの？', '「いちばん前」と「いちばん後ろ」の、**両方** を数えてたす。'],
      before: ['A と B は、はなれていてもいいの？', '「より前」なので、**間にだれがいてもよい**。A が B より左にあるものを数える。'],
    };
    const hit = hitArr(b, a, {
      ev,
      noteLabel: 'ならび方を書く',
      noteDesc: '枝を左からたどって、ならび方を書く',
      quiz: askN(`${ev}のは、何通り？`, hits, [p.to === 'adj' ? [hits / 2, 'B が前で A が後ろの場合も、数えたかな？'] : p.to === 'end' ? [hits / 2, '前と後ろの、両方を数えよう'] : p.to === 'before' ? [a.ps.filter((x) => x.indexOf(0) + 1 === x.indexOf(1)).length, 'となりでなくてもよいよ'] : [1, 'のこりの人のならび方も、いろいろあるよ'], [tot - hits, 'それは、当てはまらないほうの数だよ']]),
      why: why(half[p.to][0], half[p.to][1], [{ fig: arrFig(a, { vals: true, hits: true }) }]),
    });
    const r = finish(b, hit, tot);
    const ex: Record<LK, string> = { adj: `AB を1人と考えると、$${n - 1}$ 人のならび方が $${tot / n}$ 通り。BA の順もあるので、$${tot / n}×2=${hit}$ 通り。`, first: `いちばん前になる確率は、$${n}$ 人のだれでも同じ。だから $[1/${n}]$ と考えても、合っている。`, end: `前になる確率も、後ろになる確率も $[1/${n}]$。たすと $[2/${n}]$ で、合っている。`, before: 'A が前の場合と B が前の場合は、入れかえると同じ数になる。だから、ちょうど半分。' };
    return b.done({ answer: `$${r}$`, check: ex[p.to], doneGoal: 'ならび方の確率が出た！' });
  },
});
export const LINE = [numc, line];
