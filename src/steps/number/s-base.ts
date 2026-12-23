/* 基準とのちがい：仮平均、ちがいの表を読む、前の日とのちがい、となりの地点とのちがい、気温差・標高差。 */
import { Q, qadd, qdiv, qmul, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import type { Scene } from '../../figure/scene.ts';
import { steps, why, tsu } from '../../kit/build.ts';
import { ctr, type Line } from '../../kit/line.ts';
import { until, type Tools } from '../../kit/rng.ts';
import type { Why } from '../../kit/theme.ts';
import { rOpt, vals } from '../../kit/vals.ts';
import { pMx } from '../../math/num.ts';
import { choose, clip, cN, csv, dMx, fine, listT, M, numOf, rN, rNs, sg, T, UNIT, UT, type Num, type Sub } from './base.ts';
import { Vert } from './figs.ts';
import { BaseFig, ChainFig } from './figs2.ts';

const G = '基準とのちがい';
const sum = (qs: readonly Rat[]): Rat => qs.reduce((s, q) => qadd(s, q), Q(0));
const AB = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
/** 数の列を、1行に入る分ずつに分ける */
export function rowsOf(ss: readonly string[], per: number): Line[] {
  const n = Math.ceil(ss.length / Math.ceil(ss.length / per));
  const out: Line[] = [];
  for (let i = 0; i < ss.length; i += n) out.push(ctr(ss.slice(i, i + n).join('、')));
  return out;
}
const perOf = (ss: readonly string[]): number => (Math.max(...ss.map((s) => s.replace(/#\w\{|\}/g, '').length)) > 4 ? 5 : 6);

/** ちがいの合計を出す手（正の数どうし・負の数どうし → 合わせる）。仮平均でも、ちがいの表でも使う */
function addDiffs(b: ReturnType<typeof steps>, ds: readonly Num[], o: { fig?: Scene; goal: string }): Rat {
  const pos = ds.filter((d) => d.v > 0),
    neg = ds.filter((d) => d.v < 0);
  const P = sum(pos.map((d) => d.q)),
    Ng = sum(neg.map((d) => d.q)),
    S = qadd(P, Ng);
  const ab = (d: Num): string => dMx(Math.abs(d.v));
  const absSum = dMx(Math.abs(numOf(P).v) + Math.abs(numOf(Ng).v));
  b.group({
    label: 'ちがいを合計する',
    goal: o.goal,
    desc: 'ちがいを、符号ごとにまとめてからたす',
    quiz: choose('ちがいの合計は、いくつ？', M(S.n ? sg(S) : '0'), [
      pos.length && neg.length ? [M(`+${absSum}`), '#e{負の数}は、合計を小さくするよ。符号も見よう'] : null,
      S.n ? [M(sg(Q(-S.n, S.d))), '#a{正の数}の合計と #e{負の数}の合計の、どちらが大きいかな'] : ['$+1$', '#a{正の数}と #e{負の数}で、ちょうど打ち消し合わないかな'],
      [M(numOf(S).v === -1 ? '0' : sg(numOf(numOf(S).v + 1).q)), 'もう一度、1つずつたしてみよう'],
      [M(numOf(S).v === 1 ? '0' : sg(numOf(numOf(S).v - 1).q)), 'もう一度、1つずつたしてみよう'],
    ]),
  });
  const lines: Line[] = [];
  if (pos.length) lines.push(ctr(`#a{${pos.map(ab).join('+')}}${pos.length > 1 ? `=#a{${dMx(P)}}` : ''}`));
  if (neg.length) lines.push(ctr(`#e{-${neg.map(ab).join('-')}}${neg.length > 1 ? `=#e{${dMx(Ng)}}` : ''}`));
  if (!lines.length) lines.push(ctr('0'));
  const both = pos.length > 0 && neg.length > 0;
  const w: Why = why(
    'なぜ、符号ごとにまとめるの？',
    '基準より**多い分（青）と、足りない分（赤）**は、打ち消し合う。先にまとめると、計算がらくになる。',
    [{ text: `多い分は合わせて $${dMx(P)}$、足りない分は合わせて $${dMx(Math.abs(numOf(Ng).v))}$。${S.n ? `くらべると、${S.n > 0 ? '多い分が' : '足りない分が'} $${dMx(Math.abs(numOf(S).v))}$ だけ大きい。` : 'ちょうど同じで、0 になる。'}` }],
  );
  b.step(lines, { label: '符号ごとにまとめる', desc: both ? '#a{正の数}どうし、#e{負の数}どうしを先にたす' : 'ちがいを、ぜんぶたす', why: w, ...(o.fig ? { fig: o.fig } : {}) });
  if (both) b.step(ctr(`#a{${dMx(P)}}#e{${dMx(Ng)}}=${cN(S.n, S.n ? sg(S) : '0')}`), { label: '合わせる', desc: S.n ? `合計は $${sg(S)}$` : '多い分と足りない分が、ちょうど同じ' });
  return S;
}

/* ---- 仮平均が、なぜ正しいのか ---- */
const whyMean = (B: string, n: number, S: Rat, u: string): Why =>
  why(
    '仮平均を使っても、なぜ同じ平均になるの？',
    '基準の分は、**どの数にも同じだけ入っている**。だから、ちがいだけをならして、あとで基準をたせばよい。',
    [
      { lines: [ctr(`"合計"=${B}×${n}${S.n < 0 ? '' : '+'}${dMx(S)}`), ctr(`"平均"=${B}${S.n < 0 ? '' : '+'}${S.n < 0 ? `(${dMx(S)})` : dMx(S)}÷${n}`.replace(`${B}(`, `${B}+(`))], note: `合計は「$${B}$ が ${tsu(n)}分」と「ちがいの合計」。${n} でわると、$${B}$ と「ちがいの平均」になる` },
      {
        play: ((F) => [F.scene({ phase: 'line' }, '基準の線をひいた棒'), F.scene({ phase: 'diff' }, '基準からはみ出た分と、足りない分'), F.scene({ phase: 'level', mean: 1, meanS: '+1' }, 'ならした棒')])(new BaseFig('150', [4, -2, 3, -1], ['154', '148', '153', '149'], AB.slice(0, 4))),
        note: '線より上に出た分を、足りない所へうつす。高さがそろった所が平均。基準の下は、動かさなくてよい',
      },
    ],
    `ちがいの平均は「基準から、どれだけはなれているか」。さいごに基準の $${B}${u}$ をたすのを、わすれずに。`,
  );

/* ---- base：仮平均を使って平均を求める ---- */

const CTX: Record<string, { what: string; each: string }> = {
  ten: { what: 'テストの得点', each: '人' },
  cm: { what: '身長', each: '人' },
  g: { what: 'みかんの重さ', each: '個' },
  kai: { what: 'なわとびの回数', each: '人' },
  kg: { what: '荷物の重さ', each: '個' },
  no: { what: 'データ', each: '個' },
};
const CTXK = ['ten', 'cm', 'g', 'kai', 'kg', 'no'];
const ctxItems = CTXK.map((k) => ({ v: k, t: k === 'no' ? '数だけ' : `${CTX[k].what}（${UT[k].trim()}）` }));

interface Base {
  B: Num;
  vs: Num[];
  u: string;
}
export const base: Sub<Base> = {
  kind: {
    k: 'base',
    name: '仮平均で平均を出す',
    group: G,
    sub: '基準とのちがいを使う平均',
    form: '{a}：{1}\n仮平均（基準）を {0} として平均を求める',
    f: [{ name: '仮平均', ops: '.', size: 's' }, { name: 'データ', keys: [','], ops: '.', size: 'full' }],
    o: [{ name: '何のデータか', items: ctxItems }],
    ex: [vals('base', [150, '153,148,155,146,158'], ['cm']), vals('base', [70, '68,75,72,81,64,72'], ['ten']), vals('base', [100, '97,104,99,108'], ['g'])],
    note: 'データは「,」で区切って、8個まで。仮平均は、データに近い、きりのよい数にする',
  },
  read(v) {
    const B = rN(v.f[0], '仮平均', { noFrac: true, min: 0, max: 100000 }),
      vs = rNs(v.f[1], 'データ', { noFrac: true, least: 2, most: 8, min: 0, max: 100000 });
    fine([B, ...vs], 'データ');
    /* 整数のデータに 0.01 のような細かい仮平均だと、ちがいが 94.99 のような数ばかりになり、仮平均を使う意味がなくなる */
    if (B.q.d > 10 && vs.every((x) => x.q.d === 1)) throw new UserError('仮平均が細かすぎます。データに近い、きりのよい数（100 など）にしてください');
    return { B, vs, u: rOpt(v, 0, CTXK) };
  },
  text: ({ B, vs, u }) => clip(`仮平均 ${T(B.s)}：${vs.map((x) => T(x.s)).join('、')}${u === 'no' ? '' : ` の平均`}`),
  ask: ({ B, vs, u }) => ({ text: `次のデータは、${vs.length}${CTX[u].each}の${u === 'no' ? '数' : CTX[u].what}${u === 'no' ? '' : `（${UT[u].trim()}）`}だよ。$${B.s}${UNIT[u]}$ を基準（仮平均）にして、平均を求めよう。`, lines: rowsOf(vs.map((x) => x.s), 5) }),
  start: () => '基準とのちがいを使って、平均を求める',
  make: (t) => {
    const u = t.pick(['ten', 'cm', 'g', 'kai']);
    const B = u === 'ten' ? t.pick([60, 65, 70, 75, 80]) : u === 'cm' ? t.pick([145, 150, 155, 160]) : u === 'g' ? t.pick([80, 90, 100]) : t.pick([40, 50, 60]);
    const ds = makeDiffs(t, t.pick([4, 5, 5, 6]), u === 'ten' ? 14 : 9);
    return vals('base', [B, csv(ds.map((d) => B + d))], [u]);
  },
  solve({ B, vs, u }) {
    const b = steps();
    const n = vs.length,
      U = UNIT[u];
    const ds = vs.map((x) => {
      const q = qsub(x.q, B.q);
      return { ...numOf(q), s: q.n ? sg(q) : '0' };
    });
    const names = AB.slice(0, n);
    const F = new BaseFig(B.s, ds.map((d) => d.v), vs.map((x) => x.s), names);
    b.start(rowsOf(vs.map((x) => x.s), 5), { label: '問題', desc: `${tsu(n)}の数を、そのままたすと大きな数になる。${CTX[u].each === '人' ? 'A さんから順に、' : 'A から順に、'}棒の高さで見てみよう`, goal: '基準を決めて、計算をらくにする', fig: F.scene({ phase: 'raw' }, `棒グラフ。${vs.map((x, i) => `${names[i]} ${T(x.s)}`).join('、')}`) });
    b.add(ctr(`"基準"→#b{${B.s}${U}}`), {
      label: '基準の線をひく',
      goal: '基準（仮平均）の高さを決める',
      desc: `$${B.s}${U}$ の高さに、#b{基準の線}をひく。これを**仮平均**という`,
      why: why('仮平均は、どう決めるの？', '**どの数でもよい**。データに近くて、ひき算しやすい、きりのよい数がおすすめ。', [{ text: `データはどれも $${B.s}$ くらいなので、$${B.s}$ を基準にすると、ちがいが小さな数になる。` }, { text: '基準をほかの数に変えても、さいごに出る平均は変わらない。' }]),
      fig: F.scene({ phase: 'line' }, `棒グラフに、基準 ${T(B.s)} の線をひいた図`),
    });
    /* ちがいの出し方を1つ見せる。まちがえやすい、基準より小さいものを選ぶ */
    let ei = ds.findIndex((d) => d.v < 0);
    if (ei < 0) ei = 0;
    const e = vs[ei],
      ed = ds[ei];
    b.group({
      label: '基準とのちがいを出す',
      goal: 'それぞれの数から、基準をひく',
      desc: `線より上に出た分は #a{＋}、足りない分は #e{−} で表す`,
      quiz: choose(`$${e.s}$ を、基準とのちがいで表すと？`, M(ed.s), [ed.v ? [M(sg(-ed.v)), `$${e.s}$ は、基準の $${B.s}$ より大きいかな、小さいかな`] : ['$+1$', '基準とぴったり同じなら、ちがいはいくつかな'], [M(e.s), 'もとの数ではなくて、基準との「ちがい」だよ'], [M(sg(ed.v - 1)), 'ひき算を、もう一度たしかめよう']]),
    });
    b.step(ctr(`${e.s}-${B.s}=${cN(ed.v, ed.s)}`), { label: `${names[ei]} のちがい`, desc: ed.v < 0 ? `$${B.s}$ に $${dMx(-ed.v)}$ 足りない` : ed.v > 0 ? `$${B.s}$ より $${dMx(ed.v)}$ 多い` : 'ちょうど基準と同じ', why: why('どちらから、どちらをひくの？', '**それぞれの数 − 基準**。基準より大きければ ＋、小さければ − になる。', [{ lines: [ctr(`${dMx(B.v + 3)}-${B.s}=#a{+3}`), ctr(`${dMx(B.v - 3)}-${B.s}=#e{-3}`)], note: '基準より 3 大きいと $+3$、3 小さいと $-3$' }], 'ひく順を逆にすると、符号がぜんぶ反対になってしまう。'), fig: F.scene({ phase: 'diff', pick: (i) => i === ei }, `${names[ei]} は、基準より ${T(ed.s)}`) });
    const dl = ds.map((d) => cN(d.v, d.s));
    b.step(rowsOf(dl, perOf(dl)), { label: 'ぜんぶのちがい', desc: '同じように、ほかの数のちがいも出す', fig: F.scene({ phase: 'diff' }, `基準とのちがい。${ds.map((d, i) => `${names[i]} ${T(d.s)}`).join('、')}`) });
    const S = addDiffs(b, ds, { goal: '小さな数のたし算で、合計を出す' });
    const m = qdiv(S, Q(n)),
      mean = qadd(B.q, m);
    const mS = m.n ? sg(m) : '0';
    b.add(ctr(`${pMx(S, true)}÷${n}=#c{${mS}}`), {
      label: 'ちがいの平均を出す',
      goal: '出入りをならして、同じ高さにする',
      desc: `${tsu(n)}にならすと、基準より $${mS}$ の高さでそろう`,
      why: why('「ならす」って、どういうこと？', '**多い所から足りない所へ分けて、ぜんぶを同じ高さにする**こと。それが平均。', [{ play: [F.scene({ phase: 'diff' }, '基準とのちがい'), F.scene({ phase: 'level', mean: numOf(m).v, meanS: mS }, 'ならした図')], note: '青の出っぱりが、赤のへこみをうめて、高さがそろう' }]),
      quiz: choose('ちがいの平均は、どう出す？', M(`${pMx(S, true)}÷${n}`), [[M(`${pMx(S, true)}÷${ds.filter((d) => d.v).length === n ? n - 1 : ds.filter((d) => d.v).length}`), ds.some((d) => !d.v) ? 'ちがいが 0 のものも、1つと数えよう。ぜんぶでいくつかな' : 'データはいくつあるか、もう一度数えてみよう'], [M(`${pMx(S, true)}÷${B.s}`), 'いくつ分にならすのかな。データの個数を見よう'], [M(`${pMx(S, true)}×${n}`), '同じ高さに分けるのは、どんな計算かな']]),
      fig: F.scene({ phase: 'level', mean: numOf(m).v, meanS: mS }, `ならすと、どれも基準より ${T(mS)} の高さ`),
    });
    b.add(ctr(`${B.s}${m.n < 0 ? '-' : '+'}${dMx(Math.abs(numOf(m).v) === numOf(m).v ? m : Q(-m.n, m.d))}=#c{${dMx(mean)}}`), {
      label: '基準にもどす',
      goal: '基準をたして、本当の平均にする',
      desc: `基準の $${B.s}$ に、ちがいの平均 $${mS}$ をたす`,
      why: whyMean(B.s, n, S, U),
      quiz: choose('データの平均は、どれ？', M(`${dMx(mean)}${U}`), [[M(`${mS}${U}`), 'それは「ちがい」の平均。基準の分をたし忘れていないかな'], m.n ? [M(`${dMx(qsub(B.q, m))}${U}`), `ちがいの平均の符号は ${m.n > 0 ? '＋' : '−'} だよ`] : null, S.n ? [M(`${dMx(qadd(B.q, S))}${U}`), 'たすのは、ちがいの合計ではなくて、ちがいの平均だよ'] : [M(`${dMx(numOf(mean).v + 1)}${U}`), 'ちがいの平均は $0$ だったね']]),
      fig: F.scene({ phase: 'level', mean: numOf(m).v, meanS: dMx(mean) }, `平均は ${T(dMx(mean))}`),
    });
    const tot = sum(vs.map((x) => x.q));
    return b.done({ answer: M(`${dMx(mean)}${U}`), check: `ふつうにたして確かめると、合計は $${dMx(tot)}$。$${dMx(tot)}÷${n}=${dMx(mean)}$ で、同じ平均になる`, doneGoal: '平均が求められた！' });
  },
};
/** 合計が個数でわりきれる（または小数第1位で止まる）、出入りの列 */
function makeDiffs(t: Tools, n: number, m: number): number[] {
  return until(() => {
    const ds = Array.from({ length: n }, () => (t.chance(0.1) ? 0 : t.nz(-m, m)));
    const s = ds.reduce((a, x) => a + x, 0);
    if (!ds.some((d) => d > 0) || !ds.some((d) => d < 0) || s === 0) return null;
    if (s % n && !(t.chance(0.25) && (s * 10) % n === 0)) return null;
    return new Set(ds).size >= n - 1 && ds;
  });
}

/* ---- basd：基準とのちがいの表から ---- */

type Want = 'mean' | 'range' | 'goal';
interface Basd {
  B: Num;
  ds: Num[];
  u: string;
  w: Want;
}
const U2 = ['cm', 'ten', 'g', 'page', 'kai', 'no'];
const WHAT2: Record<string, string> = { cm: '身長', ten: '得点', g: '重さ', page: '読んだページ数', kai: '練習した回数', no: '数' };
export const basd: Sub<Basd> = {
  kind: {
    k: 'basd',
    name: 'ちがいの表を読む',
    group: G,
    sub: '平均・最大と最小の差・目標',
    form: '基準 {0} {a} とのちがい：\n{1}\n{b}を求める',
    f: [{ name: '基準', ops: '.', size: 's' }, { name: 'ちがい', keys: [','], ops: '+-.', size: 'full' }],
    o: [
      { name: '単位', items: U2.map((u) => ({ v: u, t: u === 'no' ? '（単位なし）' : UT[u].trim() })) },
      { name: '求めるもの', items: [{ v: 'mean', t: '平均' }, { v: 'range', t: '最大と最小の差' }, { v: 'goal', t: '目標に届いたか' }] },
    ],
    ex: [vals('basd', [160, '+5,-3,0,+8,-5'], ['cm', 'mean']), vals('basd', [70, '+12,-6,+3,-9'], ['ten', 'range']), vals('basd', [20, '+4,-3,+6,-5,+1'], ['page', 'goal'])],
    note: 'ちがいは「,」で区切って、8個まで。「目標に届いたか」では、1日の目標を基準にする',
  },
  read(v) {
    const B = rN(v.f[0], '基準', { noFrac: true, min: 0, max: 100000 }),
      ds = rNs(v.f[1], 'ちがい', { noFrac: true, least: 2, most: 8, min: -100000, max: 100000 });
    fine([B, ...ds], 'ちがい');
    const u = rOpt(v, 0, U2);
    if (u !== 'no' && ds.some((d) => d.v + B.v < 0)) throw new UserError(`基準より小さくなりすぎて、${WHAT2[u]}が 0 より小さくなります。ちがいの数を見直してください`);
    return { B, ds: ds.map((d) => ({ ...d, s: d.v ? sg(d.q) : '0' })), u, w: rOpt(v, 1, ['mean', 'range', 'goal']) };
  },
  text: ({ B, ds, u, w }) => clip(`${w === 'goal' ? '目標' : '基準'} ${T(B.s)}${UT[u]}：${ds.map((d) => T(d.s)).join('、')} の${w === 'mean' ? '平均' : w === 'range' ? '最大と最小の差' : '合計'}`),
  ask: ({ B, ds, u, w }) => ({
    text: w === 'goal' ? `1日の目標を $${B.s}${UNIT[u]}$ として、${ds.length}日間の${WHAT2[u]}を、目標とのちがいで表した。${ds.length}日間の合計では、目標に届いたかな。` : `${AB[0]} から ${AB[ds.length - 1]} の${tsu(ds.length)}の${WHAT2[u]}を、$${B.s}${UNIT[u]}$ を基準にして、基準とのちがいで表した。${w === 'mean' ? '平均を求めよう。' : 'いちばん大きいものと小さいものの差を求めよう。'}`,
    lines: rowsOf(ds.map((d) => d.s), 6),
  }),
  start: ({ w }) => (w === 'mean' ? '基準とのちがいから、平均を求める' : w === 'range' ? '最大と最小の差を求める' : '合計で、目標に届いたかを調べる'),
  make: (t) => {
    const w = t.pick<Want>(['mean', 'range', 'range', 'goal', 'goal']);
    const u = w === 'goal' ? t.pick(['page', 'kai']) : t.pick(['cm', 'ten', 'g']);
    const B = u === 'page' ? t.pick([15, 20, 25, 30]) : u === 'kai' ? t.pick([30, 40, 50]) : u === 'cm' ? t.pick([150, 155, 160]) : u === 'ten' ? t.pick([60, 65, 70]) : t.pick([90, 100, 120]);
    return vals('basd', [B, csv(makeDiffs(t, t.pick([5, 5, 6]), 9).map((d) => (d ? sg(d) : '0')))], [u, w]);
  },
  solve({ B, ds, u, w }) {
    const b = steps();
    const n = ds.length,
      U = UNIT[u];
    const names = w === 'goal' ? ds.map((_, i) => `${i + 1}日目`) : AB.slice(0, n);
    const real = ds.map((d) => dMx(qadd(B.q, d.q)));
    const F = new BaseFig(B.s, ds.map((d) => d.v), real, names);
    const word = w === 'goal' ? '目標' : '基準';
    const dl = ds.map((d) => cN(d.v, d.s));
    const alt = `${word} ${T(B.s)} とのちがい。${ds.map((d, i) => `${names[i]} ${T(d.s)}`).join('、')}`;
    b.start(rowsOf(dl, perOf(dl)), { label: '問題', desc: `#a{＋}は${word}より多い分、#e{−}は${word}に足りない分`, goal: 'ちがいの意味を、図で確かめる', fig: F.scene({ phase: 'diff', vals: false }, alt) });
    if (w === 'range') {
      const idx = [...ds.keys()].sort((x, y) => ds[x].v - ds[y].v);
      const lo = idx[0],
        hi = idx[n - 1];
      const D = qsub(ds[hi].q, ds[lo].q);
      const absMin = [...idx].sort((x, y) => Math.abs(ds[x].v) - Math.abs(ds[y].v))[0];
      b.add([ctr(`"最大"→${names[hi]}"："${dl[hi]}`), ctr(`"最小"→${names[lo]}"："${dl[lo]}`)], {
        label: '最大と最小を見つける',
        goal: 'いちばん大きいものと、小さいものをさがす',
        desc: `ちがいがいちばん大きい ${names[hi]} が最大、いちばん小さい ${names[lo]} が最小`,
        why: why('ちがいだけで、大小が分かるの？', '**同じ基準**からのちがいなので、ちがいの大小が、そのままもとの数の大小になる。', [{ fig: F.scene({ phase: 'diff', vals: false }, alt), note: '基準の線は、どの棒でも同じ高さ。線からの出入りで、棒の高さをくらべられる' }], '負の数では、符号のうしろの数が大きいほど小さい。'),
        quiz: choose('いちばん小さいのは、どれ？', `${names[lo]}（$${ds[lo].s}$）`, [absMin !== lo ? [`${names[absMin]}（$${ds[absMin].s}$）`, 'それは、基準にいちばん近いもの。基準よりいちばん低いのは、どれかな'] : null, [`${names[hi]}（$${ds[hi].s}$）`, '符号も見て、大小をくらべよう'], ...idx.slice(1, 3).map((i): [string, string] => [`${names[i]}（$${ds[i].s}$）`, 'もっと低い棒がないか、見てみよう'])]),
        fig: F.scene({ phase: 'diff', vals: false, pick: (i) => i === lo || i === hi }, `最大は ${names[hi]}、最小は ${names[lo]}`),
      });
      b.add(ctr(`${pMx(ds[hi].q, true)}-${pMx(ds[lo].q, true)}=#c{${dMx(D)}}`), {
        label: '差を求める',
        goal: '大きいほうから、小さいほうをひく',
        desc: ds[lo].v < 0 && ds[hi].v > 0 ? `基準の上に $${dMx(ds[hi].q)}$、下に $${dMx(-ds[lo].v)}$。合わせて $${dMx(D)}$` : `ちがいどうしをひくと $${dMx(D)}$`,
        why: why('なぜ、もとの数にもどさなくていいの？', 'どちらにも**同じ基準が入っている**ので、ひくと打ち消し合って、消えてしまう。', [{ lines: [ctr(`${real[hi]}-${real[lo]}=${dMx(D)}`), ctr(`(${B.s}${sg(ds[hi].q)})-(${B.s}${ds[lo].v ? sg(ds[lo].q) : '+0'})=${dMx(D)}`)], note: `もとの数でひいても、同じ $${dMx(D)}$` }], '$-(-3)$ は $+3$。負の数をひくときは、たし算になる。'),
        quiz: choose('最大と最小の差は？', M(`${dMx(D)}${U}`), [ds[lo].v < 0 ? [M(`${dMx(Math.abs(ds[hi].v + ds[lo].v))}${U}`), '図で、上のはしから下のはしまでの長さを見よう'] : null, [M(`-${dMx(D)}${U}`), '大きいほうから小さいほうをひこう'], [M(`${dMx(ds[hi].q)}${U}`), 'それは、最大と基準の差だよ。最小のほうも見よう']]),
        fig: F.scene({ phase: 'diff', vals: false, pick: (i) => i === lo || i === hi, range: [hi, lo, dMx(D) + U] }, `${names[hi]} と ${names[lo]} の差は ${T(dMx(D))}`),
      });
      return b.done({ answer: M(`${dMx(D)}${U}`), check: `もとの数にもどすと、最大は $${real[hi]}${U}$、最小は $${real[lo]}${U}$。$${real[hi]}-${real[lo]}=${dMx(D)}$ で、同じ`, doneGoal: '最大と最小の差が求められた！' });
    }
    if (w === 'goal') {
      b.add(ctr(`"目標"→#b{0}`), {
        label: '合計で考える',
        goal: '出入りを合わせて、目標とくらべる',
        desc: '目標とのちがいの**合計**が $0$ より大きければ、合計で目標に届いている',
        why: why('なぜ、ちがいの合計を見るの？', '目標より多くできた日の分で、**足りなかった日の分をうめられる**から。', [{ fig: F.scene({ phase: 'diff', vals: false }, alt), note: '青（多い分）と赤（足りない分）の、どちらが大きいかで決まる' }]),
        quiz: choose('目標に届いたかを知るには、何を見る？', 'ちがいの合計', [['＋ の日の数', '日数が多くても、足りない分が大きいことがあるよ'], ['さいごの日のちがい', '1日だけでは、全体のことは分からないよ']]),
        fig: F.scene({ phase: 'diff', vals: false }, alt),
      });
      const S = addDiffs(b, ds, { goal: '多い分と足りない分を合わせる' });
      const ok = S.n >= 0,
        tot = qadd(qmul(B.q, Q(n)), S),
        gl = qmul(B.q, Q(n));
      const m = numOf(qdiv(S, Q(n))).v;
      b.add(ctr(S.n ? `"合計は、目標より"${cN(S.n, sg(S))}${U}` : '"合計は、目標とちょうど同じ"'), {
        label: '合計で判断する',
        goal: '合計の符号を見て、判断する',
        desc: ok ? '合計が $0$ 以上なので、目標に届いた' : '合計が負の数なので、目標に届いていない',
        why: why('合計の符号は、何を表しているの？', '合計が ＋ なら**目標より多い**、− なら**目標に足りない**、$0$ なら**ちょうど**。', [{ lines: [ctr(`"目標の合計"=${B.s}×${n}=${dMx(gl)}${U}`), ctr(`"じっさいの合計"=${dMx(tot)}${U}`)], note: `くらべると、ちがいは $${S.n ? sg(S) : '0'}${U}$` }]),
        quiz: choose('合計で、目標に届いた？', ok ? '届いた' : '届いていない', [[ok ? '届いていない' : '届いた', '合計の符号を見よう'], ['これだけでは分からない', 'ちがいの合計が、何を表すかを考えよう']]),
        fig: F.scene({ phase: 'level', mean: m, meanS: S.n ? sg(numOf(m).q) : '0', vals: false }, `ならすと、目標より ${T(S.n ? dMx(m) : '0')}`),
      });
      return b.done({ answer: ok ? (S.n ? `届いた（目標より $${dMx(S)}${U}$ 多い）` : '届いた（ちょうど目標と同じ）') : `届いていない（目標に $${dMx(Q(-S.n, S.d))}${U}$ 足りない）`, check: `目標の合計は $${B.s}×${n}=${dMx(gl)}${U}$、じっさいの合計は $${dMx(tot)}${U}$`, doneGoal: '目標とくらべられた！' });
    }
    const S = addDiffs(b, ds, { goal: 'ちがいを、ぜんぶ合わせる' });
    const m = qdiv(S, Q(n)),
      mean = qadd(B.q, m),
      mS = m.n ? sg(m) : '0';
    b.add(ctr(`${pMx(S, true)}÷${n}=#c{${mS}}`), {
      label: 'ちがいの平均を出す',
      goal: '出入りをならして、同じ高さにする',
      desc: `${tsu(n)}にならすと、基準より $${mS}$ の高さでそろう`,
      why: why('「ならす」って、どういうこと？', '**多い所から足りない所へ分けて、ぜんぶを同じ高さにする**こと。それが平均。', [{ play: [F.scene({ phase: 'diff', vals: false }, alt), F.scene({ phase: 'level', mean: numOf(m).v, meanS: mS, vals: false }, 'ならした図')], note: '青の出っぱりが、赤のへこみをうめて、高さがそろう' }], ds.some((d) => !d.v) ? 'ちがいが $0$ のものも、1つと数える。わる数を減らさないように。' : undefined),
      quiz: choose('ちがいの平均は、どう出す？', M(`${pMx(S, true)}÷${n}`), [[M(`${pMx(S, true)}÷${ds.some((d) => !d.v) ? ds.filter((d) => d.v).length : n - 1}`), ds.some((d) => !d.v) ? 'ぜんぶでいくつあるか、数えてみよう。$0$ も1つだよ' : 'ぜんぶでいくつあるか、もう一度数えてみよう'], [M(`${pMx(S, true)}÷2`), 'いくつ分にならすのかな']]),
      fig: F.scene({ phase: 'level', mean: numOf(m).v, meanS: mS, vals: false }, `ならすと、どれも基準より ${T(mS)}`),
    });
    b.add(ctr(`${B.s}${m.n < 0 ? '-' : '+'}${dMx(m.n < 0 ? Q(-m.n, m.d) : m)}=#c{${dMx(mean)}}`), {
      label: '基準にもどす',
      goal: '基準をたして、本当の平均にする',
      desc: `基準の $${B.s}$ に、ちがいの平均 $${mS}$ をたす`,
      why: whyMean(B.s, n, S, U),
      quiz: choose('平均は、どれ？', M(`${dMx(mean)}${U}`), [[M(`${mS}${U}`), 'それは「ちがい」の平均。基準の分をたし忘れていないかな'], m.n ? [M(`${dMx(qsub(B.q, m))}${U}`), `ちがいの平均の符号は ${m.n > 0 ? '＋' : '−'} だよ`] : null, S.n ? [M(`${dMx(qadd(B.q, S))}${U}`), 'たすのは、ちがいの合計ではなくて、ちがいの平均だよ'] : null, [M(`${dMx(numOf(mean).v + 2)}${U}`), 'もう一度たしてみよう']]),
      fig: F.scene({ phase: 'level', mean: numOf(m).v, meanS: dMx(mean) }, `平均は ${T(dMx(mean))}`),
    });
    return b.done({ answer: M(`${dMx(mean)}${U}`), check: `もとの数にもどすと ${listT(real)}。合計 $${dMx(qadd(qmul(B.q, Q(n)), S))}$ を ${n} でわっても、$${dMx(mean)}$`, doneGoal: '平均が求められた！' });
  },
};

/* ---- day：前の日とのちがい ---- */

interface Day {
  v0: Num;
  ds: Num[];
  first: boolean;
  u: string;
  w: 'end' | 'max' | 'min';
}
const DU = ['nin', 'satsu', 'deg', 'yen', 'no'];
const DW: Record<string, string> = { nin: '図書館に来た人数', satsu: '貸し出した本の数', deg: '正午の気温', yen: 'ある野菜の値段', no: 'ある数' };
const WHY_PREV: Why = why(
  '「基準とのちがい」と、どこがちがうの？',
  '基準とのちがいは、いつも**同じ数**とくらべる。前の日とのちがいは、くらべる相手が**毎日変わる**。',
  [
    { play: ((F) => [0, 1, 2, 3].map((k) => F.scene({ from: 0, to: k, label: (i) => String([20, 25, 22, 26][i]) }, `${k + 1}日目までの棒`)))(new ChainFig([20, 25, 22, 26], [5, -3, 4], ['1日目', '2日目', '3日目', '4日目'], 'bar')), note: '前の日の高さから、上がったり下がったりする。階だんのように、順につながっている' },
  ],
  '前の日とのちがいを、そのまま平均しても、数量の平均にはならない。',
);
export const day: Sub<Day> = {
  kind: {
    k: 'day',
    name: '前の日とのちがい',
    group: G,
    sub: '順にたして、ある日の数を出す',
    form: '{a}の数は {0} {b}。\n前の日とのちがい（2日目から順に）\n{1}\n{c}を求める',
    f: [{ name: 'わかっている日の数', ops: '-.', size: 's' }, { name: '前の日とのちがい', keys: [','], ops: '+-.', size: 'full' }],
    o: [
      { name: 'わかっている日', items: [{ v: 'first', t: '1日目' }, { v: 'last', t: '最後の日' }] },
      { name: '単位', items: DU.map((u) => ({ v: u, t: u === 'no' ? '（単位なし）' : UT[u].trim() })) },
      { name: '求めるもの', items: [{ v: 'end', t: 'もう一方のはしの日の数' }, { v: 'max', t: 'いちばん多い日' }, { v: 'min', t: 'いちばん少ない日' }] },
    ],
    ex: [vals('day', [120, '+15,-8,+6,-20'], ['first', 'nin', 'end']), vals('day', [35, '+4,+7,-9,+3'], ['first', 'satsu', 'max']), vals('day', [18, '+3,-5,+2'], ['last', 'deg', 'end'])],
    note: 'ちがいは「,」で区切って、6個まで',
  },
  read(v) {
    const v0 = rN(v.f[0], 'わかっている日の数', { noFrac: true, min: -10000, max: 100000 }),
      ds = rNs(v.f[1], '前の日とのちがい', { noFrac: true, least: 2, most: 6, min: -100000, max: 100000 });
    fine([v0, ...ds], '数');
    const u = rOpt(v, 1, DU),
      first = rOpt(v, 0, ['first', 'last']) === 'first';
    const p: Day = { v0, ds: ds.map((d) => ({ ...d, s: d.v ? sg(d.q) : '0' })), first, u, w: rOpt(v, 2, ['end', 'max', 'min']) };
    if (['nin', 'satsu', 'yen'].includes(u) && dayVals(p).some((x) => x.n < 0)) throw new UserError('とちゅうの日の数が、0 より小さくなります。はじめの数か、ちがいの数を見直してください');
    if (['nin', 'satsu', 'yen'].includes(u) && dayVals(p).some((x) => x.d !== 1)) throw new UserError(`${UT[u]}の数は、整数で入れてください`);
    return p;
  },
  text: ({ v0, ds, first, u }) => clip(`${first ? '1日目' : '最後の日'} ${T(v0.s)}${UT[u]}、前の日と ${ds.map((d) => T(d.s)).join('、')}`),
  ask: ({ v0, ds, first, u, w }) => {
    const n = ds.length + 1;
    return { text: `${n}日間の${DW[u]}を調べて、2日目から順に、**前の日とのちがい**を書いた。${first ? '1日目' : `${n}日目`}は $${v0.s}${UNIT[u]}$ だった。${w === 'end' ? `${first ? `${n}日目` : '1日目'}は、いくつだったかな。` : `いちばん${w === 'max' ? '多い' : '少ない'}のは何日目で、いくつかな。`}`.replace(/多い|少ない/, (s) => (u === 'deg' ? (s === '多い' ? '高い' : '低い') : u === 'yen' ? (s === '多い' ? '高い' : '安い') : u === 'no' ? (s === '多い' ? '大きい' : '小さい') : s)), lines: rowsOf(ds.map((d) => d.s), 6) };
  },
  start: () => '前の日とのちがいを、順につないで考える',
  make: (t) => {
    const u = t.pick(['nin', 'satsu', 'deg', 'yen']);
    const [m, v0] = u === 'nin' ? [20, t.ri(6, 15) * 10] : u === 'satsu' ? [12, t.ri(35, 60)] : u === 'deg' ? [6, t.ri(4, 22)] : [30, t.ri(12, 20) * 10];
    const w = t.pick(['end', 'end', 'max', 'max', 'min']);
    return until(() => {
      const ds = Array.from({ length: t.pick([3, 4, 4, 5]) }, () => (u === 'yen' ? t.nz(-3, 3) * 10 : t.nz(-m, m)));
      if (!ds.some((d) => d > 0) || !ds.some((d) => d < 0)) return null;
      const first = w !== 'end' || t.chance(0.6);
      const x = vals('day', [v0, csv(ds.map((d) => sg(d)))], [first ? 'first' : 'last', u, w]);
      let p: Day;
      try {
        p = day.read(x);
      } catch {
        return null;
      }
      const hs = dayVals(p).map((q) => q.n / q.d),
        k = Math.max(...hs),
        l = Math.min(...hs);
      /* いちばん多い日・少ない日は、1日だけに決まるように */
      if (w !== 'end' && hs.filter((h) => h === (w === 'max' ? k : l)).length > 1) return null;
      return x;
    });
  },
  solve(p) {
    const { v0, ds, first, u, w } = p;
    const b = steps();
    const qs = dayVals(p),
      hs = qs.map((q) => numOf(q)),
      n = hs.length,
      U = UNIT[u];
    const names = hs.map((_, i) => `${i + 1}日目`);
    const F = new ChainFig(hs.map((h) => h.v), ds.map((d) => d.v), names, 'bar');
    const lab = (i: number): string => hs[i].s;
    const from0 = first ? 0 : n - 1;
    const alt = (a: number, c: number): string => `棒グラフ。${names.slice(a, c + 1).map((s, i) => `${s} ${T(hs[a + i].s)}`).join('、')}`;
    b.start(ctr(`"${names[from0]}"→${v0.s}${U}`), { label: '問題', desc: `わかっているのは、${names[from0]}の $${v0.s}${U}$ と、前の日とのちがい`, goal: '「前の日とのちがい」の意味を確かめる', fig: F.scene({ from: from0, to: from0, label: lab }, alt(from0, from0)) });
    const k = first ? 0 : n - 2;
    const d1 = ds[k];
    b.add(ctr(first ? `"${names[1]}"="${names[0]}"+(${d1.s})` : `"${names[n - 2]}"="${names[n - 1]}"-(${d1.s})`), {
      label: 'ちがいの意味を見る',
      goal: 'どの日とくらべたちがいかを確かめる',
      desc: first ? `$${d1.s}$ は「1日目とくらべて $${dMx(Math.abs(d1.v))}$ ${d1.v < 0 ? '少ない' : '多い'}」。1日目の数にたす` : `$${d1.s}$ は「${names[n - 2]}とくらべて $${dMx(Math.abs(d1.v))}$ ${d1.v < 0 ? '少ない' : '多い'}」。もどるときは、反対にひく`,
      why: WHY_PREV,
      quiz: choose(`${names[n > 2 ? 2 : 1]}の $${ds[n > 2 ? 1 : 0].s}$ は、どの日とくらべた数？`, names[n > 2 ? 1 : 0], [n > 2 ? ['1日目', '「前の日とのちがい」だよ。3日目の前の日は、何日目かな'] : null, ['ぜんぶの日の平均', 'くらべる相手は、すぐ前の日だけだよ']]),
      fig: F.scene({ from: from0, to: from0, label: lab, hot: k }, alt(from0, from0)),
    });
    const wrongEnd = dMx(qadd(v0.q, ds[first ? n - 2 : 0].q));
    b.group({
      label: first ? '順にたしていく' : '順にもどっていく',
      goal: first ? '1日目から順に、その日の数を出す' : '最後の日から順に、前の日の数を出す',
      desc: first ? '前の日の数に、ちがいをたしていく' : 'ちがいをひいて、前の日へもどっていく',
      quiz: choose(`${names[first ? n - 1 : 0]}の数は、いくつ？`, M(`${hs[first ? n - 1 : 0].s}${U}`), [
        [M(`${wrongEnd}${U}`), 'くらべる相手は、いつも「前の日」だよ。順につないでいこう'],
        first ? [M(`${dMx(ds.reduce((s, d) => qadd(s, Q(Math.abs(d.q.n), d.q.d)), v0.q))}${U}`), '− は、減ったという意味だよ'] : [M(`${dMx(ds.reduce((s, d) => qadd(s, d.q), v0.q))}${U}`), '前の日へもどるときは、たすのかな、ひくのかな'],
        [M(`${dMx(hs[first ? n - 1 : 0].v + 1)}${U}`), '1日ずつ、ていねいに計算してみよう'],
      ]),
    });
    for (let i = 0; i < n - 1; i++) {
      const j = first ? i + 1 : n - 2 - i,
        prev = first ? hs[j - 1] : hs[j + 1],
        d = ds[first ? j - 1 : j];
      const back = !first;
      const s = back ? -d.v : d.v;
      b.step(ctr(`${prev.s}${s < 0 ? '-' : '+'}${dMx(Math.abs(d.v))}=${w === 'end' && i === n - 2 ? `#c{${hs[j].s}}` : hs[j].s}`), {
        label: `${names[j]}の数`,
        desc: back ? `${names[j + 1]}は、${names[j]}より $${dMx(Math.abs(d.v))}$ ${d.v < 0 ? '少ない' : '多い'}。だから、${names[j]}は $${hs[j].s}${U}$` : `前の日より $${dMx(Math.abs(d.v))}$ ${d.v < 0 ? '減って' : '増えて'}、$${hs[j].s}${U}$`,
        fig: first ? F.scene({ from: 0, to: j, label: lab, hot: j - 1, ...(w === 'end' && j === n - 1 ? { pick: j } : {}) }, alt(0, j)) : F.scene({ from: j, to: n - 1, label: lab, hot: j, ...(w === 'end' && j === 0 ? { pick: 0 } : {}) }, alt(j, n - 1)),
        ...(i === 0 && back ? { why: why('もどるときは、なぜひくの？', '「前の日 ＋ ちがい ＝ その日」。だから、**その日 − ちがい ＝ 前の日**。', [{ text: `${names[j + 1]}は、${names[j]}から $${d.s}$ 変わった日。もどるには、その変化を取り消せばよい。増えていたならひき、減っていたならたす。` }]) } : i === 0 ? { why: why('まとめて一度にたしても、いいの？', `**ちがいをぜんぶたしてから**、1日目の数にたしても、同じになる。`, [{ lines: ctr(ds.map((x) => (x.v < 0 ? `(${x.s})` : x.s.replace('+', ''))).join('+').replace(/^\((-[\d.]+)\)/, '$1')), note: `ちがいの合計は $${dMx(qsub(qs[n - 1], qs[0]))}$。さいごの日だけを知りたいときは、このほうが早い` }]) } : {}),
      });
    }
    if (w === 'end') {
      const tot = qsub(qs[n - 1], qs[0]);
      return b.done({ answer: `${names[first ? n - 1 : 0]}は $${hs[first ? n - 1 : 0].s}${U}$`, check: `ちがいの合計は $${tot.n ? sg(tot) : '0'}$。1日目の $${hs[0].s}$ に合わせると、ちょうど${names[n - 1]}の $${hs[n - 1].s}$ になる`, doneGoal: `${names[first ? n - 1 : 0]}の数が分かった！` });
    }
    const best = w === 'max' ? Math.max(...hs.map((h) => h.v)) : Math.min(...hs.map((h) => h.v));
    const at = [...hs.keys()].filter((i) => hs[i].v === best);
    const dIdx = [...ds.keys()].sort((x, y) => (w === 'max' ? ds[y].v - ds[x].v : ds[x].v - ds[y].v))[0] + 1;
    const word = u === 'deg' ? (w === 'max' ? '高い' : '低い') : u === 'yen' ? (w === 'max' ? '高い' : '安い') : u === 'no' ? (w === 'max' ? '大きい' : '小さい') : w === 'max' ? '多い' : '少ない';
    b.add(ctr(hs.map((h, i) => (at.includes(i) ? `!{#c{${h.s}}}` : h.s)).join('、')), {
      label: `いちばん${word}日をえらぶ`,
      goal: 'その日の数どうしを、くらべる',
      desc: `いちばん${word}のは、${at.map((i) => names[i]).join('と')}の $${hs[at[0]].s}${U}$`,
      why: why(`ちがいがいちばん${w === 'max' ? '大きい' : '小さい'}日ではないの？`, `ちがいは「前の日からの変化」。変化が大きくても、**その日の数が${w === 'max' ? '大きい' : '小さい'}とはかぎらない**。`, [{ fig: F.scene({ from: 0, to: n - 1, label: lab, pick: at[0] }, alt(0, n - 1)), note: '矢印の長さ（変化）ではなく、棒の高さ（その日の数）をくらべる' }]),
      quiz: choose(`いちばん${word}のは、何日目？`, at.map((i) => names[i]).join('と'), [!at.includes(dIdx) ? [names[dIdx], `それは、前の日からの変化がいちばん${w === 'max' ? '大きい' : '小さい'}日だよ。棒の高さをくらべよう`] : null, !at.includes(n - 1) ? [names[n - 1], '順につないで出した数を、くらべてみよう'] : null, !at.includes(0) ? [names[0], '1日目より後の日も、くらべてみよう'] : null, ...names.filter((_, i) => !at.includes(i)).map((s): [string, string] => [s, 'その日の数どうしを、くらべてみよう'])]),
      fig: F.scene({ from: 0, to: n - 1, label: lab, pick: at[0] }, alt(0, n - 1)),
    });
    return b.done({ answer: `${at.map((i) => names[i]).join('と')}で $${hs[at[0]].s}${U}$`, check: `その日の数を順に書くと ${listT(hs.map((h) => h.s))}。いちばん${word}のは $${hs[at[0]].s}$`, doneGoal: `いちばん${word}日が分かった！` });
  },
};
function dayVals({ v0, ds, first }: Pick<Day, 'v0' | 'ds' | 'first'>): Rat[] {
  if (first) return ds.reduce<Rat[]>((a, d) => [...a, qadd(a[a.length - 1], d.q)], [v0.q]);
  return [...ds].reverse().reduce<Rat[]>((a, d) => [qsub(a[0], d.q), ...a], [v0.q]);
}

/* ---- hike：となりの地点との高さのちがい ---- */

interface Hike {
  ds: Num[];
  top: boolean;
}
export const hike: Sub<Hike> = {
  kind: {
    k: 'hike',
    name: 'となりとの高さのちがい',
    group: G,
    sub: 'はなれた2地点の高さの差',
    form: '地点 A, B, C… を順に進む。\n前の地点とくらべた高さ（m）\n{0}\n{a}を求める',
    f: [{ name: '高さのちがい', keys: [','], ops: '+-.', size: 'full' }],
    o: [{ name: '求めるもの', items: [{ v: 'last', t: 'A と最後の地点の差' }, { v: 'top', t: 'いちばん高い地点' }] }],
    ex: [vals('hike', ['+30,-50,+45'], ['last']), vals('hike', ['+80,-30,+60,-120'], ['top']), vals('hike', ['-15,-20,+50'], ['last'])],
    note: 'B は A より、C は B より、… と順に入れる。「,」で区切って、6個まで',
  },
  read(v) {
    const ds = rNs(v.f[0], '高さのちがい', { noFrac: true, least: 2, most: 6, min: -10000, max: 10000 });
    fine(ds, '高さのちがい');
    return { ds: ds.map((d) => ({ ...d, s: d.v ? sg(d.q) : '0' })), top: rOpt(v, 0, ['last', 'top']) === 'top' };
  },
  text: ({ ds, top }) => clip(`高さのちがい ${ds.map((d) => T(d.s)).join('、')}：${top ? 'いちばん高い地点' : `A と ${AB[ds.length]} の差`}`),
  ask: ({ ds, top }) => ({ text: `山道を、地点 $A$ から順に $${AB[ds.length]}$ まで進んだ。前の地点とくらべた高さのちがい（m）は、$B$ から順に、次のとおりだった。${top ? 'いちばん高い地点はどこで、$A$ とくらべて何 m 高いかな。' : `地点 $${AB[ds.length]}$ は、$A$ より何 m 高い、または低いかな。`}`, lines: rowsOf(ds.map((d) => d.s), 6) }),
  start: () => 'A をもとにして、高さを順に調べる',
  make: (t) =>
    until(() => {
      const ds = Array.from({ length: t.pick([3, 4, 4, 5]) }, () => t.nz(-12, 14) * 5);
      if (!ds.some((d) => d > 0) || !ds.some((d) => d < 0)) return null;
      const hs = ds.reduce((a, d) => [...a, a[a.length - 1] + d], [0]);
      const top = t.chance(0.4),
        m = Math.max(...hs);
      if (top && (hs.filter((h) => h === m).length > 1 || m === 0)) return null;
      return hs[hs.length - 1] !== 0 && vals('hike', [csv(ds.map((d) => sg(d)))], [top ? 'top' : 'last']);
    }),
  solve({ ds, top }) {
    const b = steps();
    const qs = ds.reduce<Rat[]>((a, d) => [...a, qadd(a[a.length - 1], d.q)], [Q(0)]);
    const hs = qs.map((q) => ({ ...numOf(q), s: q.n ? sg(q) : '0' })),
      n = hs.length;
    const names = AB.slice(0, n);
    const F = new ChainFig(hs.map((h) => h.v), ds.map((d) => d.v), names, 'path');
    const lab = (i: number): string => hs[i].s;
    const alt = (c: number): string => `山道の図。A を 0 とした高さは、${names.slice(0, c + 1).map((s, i) => `${s} ${T(hs[i].s)}`).join('、')}`;
    b.start(ctr('A→#b{0}'), { label: '問題', desc: '$A$ の高さが分からなくても大丈夫。$A$ を $0$ として、くらべていこう', goal: 'A を基準にして考える', fig: F.scene({ from: 0, to: 0, label: lab, level: 0 }, alt(0)) });
    const last = n - 1;
    b.add(ctr(`"A との差"=${ds.map((d) => (d.v < 0 ? `(${d.s})` : d.s === '0' ? '0' : `(${d.s})`)).slice(0, 3).join('+')}${ds.length > 3 ? '+…' : ''}`), {
      label: 'ちがいをつなげる',
      goal: 'どことどこをくらべたちがいかを見る',
      desc: `$${ds[0].s}$ は「$A$ とくらべた $B$」、$${ds[1].s}$ は「$B$ とくらべた $C$」。順につなげる`,
      why: why('なぜ、たすだけで差が出るの？', '**とちゅうの地点を通って、上り下りを合わせる**と、はじめと終わりの差になる。', [{ play: hs.map((_, k) => F.scene({ from: 0, to: k, label: () => null, level: 0 }, alt(k))), note: '点線が $A$ の高さ。上がった分と下がった分を合わせた所に着く' }], '「前の地点との差」であって、「$A$ との差」ではない。取りちがえないように。'),
      quiz: choose(`$${ds[1].s}$ は、どことどこをくらべた数？`, '$B$ とくらべた $C$ の高さ', [['$A$ とくらべた $C$ の高さ', '「前の地点」とくらべた数だよ。$C$ の前の地点はどこかな'], ['$C$ とくらべた $B$ の高さ', 'どちらをもとにしているかを、問題文で確かめよう']]),
      fig: F.scene({ from: 0, to: 0, label: lab, hot: 0, level: 0 }, alt(0)),
    });
    b.group({ label: '順にたしていく', goal: 'A とくらべた高さを、順に出す', desc: '前の地点の高さに、ちがいをたしていく', quiz: choose(`$${names[last]}$ は、$A$ とくらべてどれだけ？`, M(`${hs[last].s}'m'`), [[M(`${ds[ds.length - 1].s}'m'`), `それは、1つ前の $${names[last - 1]}$ とくらべた数だよ`], [M(`${dMx(ds.reduce((s, d) => s + Math.abs(d.v), 0))}'m'`), '下がった分は、ひかないといけないよ'], hs[last].v ? [M(`${sg(-hs[last].v)}'m'`), '上がった分と下がった分の、どちらが大きいかな'] : null]) });
    for (let i = 1; i < n; i++) b.step(ctr(`${hs[i - 1].s === '0' ? '0' : dMx(hs[i - 1].q)}${ds[i - 1].v < 0 ? '-' : '+'}${dMx(Math.abs(ds[i - 1].v))}=${cN(hs[i].v, hs[i].s)}`), { label: `${names[i]} の高さ`, desc: `$${names[i - 1]}$ から $${dMx(Math.abs(ds[i - 1].v))}'m'$ ${ds[i - 1].v < 0 ? '下がる' : '上がる'}。$A$ とくらべると $${hs[i].s}'m'$`, fig: F.scene({ from: 0, to: i, label: lab, hot: i - 1, level: 0 }, alt(i)) });
    if (top) {
      const m = Math.max(...hs.map((h) => h.v)),
        at = [...hs.keys()].filter((i) => hs[i].v === m);
      const big = [...ds.keys()].sort((x, y) => ds[y].v - ds[x].v)[0] + 1;
      /* 同じ高さの地点が2つ以上あるときは、ぜんぶ答える */
      const whichT = at.map((i) => `$${names[i]}$`).join('と');
      b.add(ctr(hs.map((h, i) => (at.includes(i) ? `!{#c{${h.s}}}` : h.s)).join('、')), { label: 'いちばん高い地点', goal: 'A とくらべた高さどうしをくらべる', desc: at.length > 1 ? `いちばん大きいのは $${hs[at[0]].s}$。${whichT}が、同じ高さでならんでいる` : at[0] === 0 ? '$A$ より高い地点はない。$A$ がいちばん高い' : `いちばん大きいのは $${hs[at[0]].s}$。地点 ${whichT}`, why: why('ちがいがいちばん大きい地点ではないの？', 'ちがいは「前の地点からの上り」。くらべるのは、**A を 0 とした高さ**。', [{ fig: F.scene({ from: 0, to: last, label: lab, pick: at, level: 0 }, alt(last)), note: '点の高さをくらべる' }]), quiz: choose('いちばん高い地点は、どこ？', whichT, [...(at.includes(big) ? [] : [[`$${names[big]}$`, 'それは、いちばん大きく上った地点。高さどうしをくらべよう'] as [string, string]]), ...names.map((s, i) => [i, s] as const).filter(([i]) => !at.includes(i)).reverse().map(([, s]): [string, string] => [`$${s}$`, '$A$ とくらべた高さを見よう'])]), fig: F.scene({ from: 0, to: last, label: lab, pick: at, level: 0 }, alt(last)) });
      return b.done({ answer: `地点 ${whichT}${m ? `（$A$ より $${dMx(m)}'m'$ 高い）` : ''}`, check: `$A$ を $0$ とした高さは、順に ${listT(hs.map((h) => h.s))}。いちばん大きいのは $${hs[at[0]].s}$`, doneGoal: 'いちばん高い地点が分かった！' });
    }
    const v = hs[last].v;
    b.add(ctr(v ? `${names[last]}"は、A より"#c{${dMx(Math.abs(v))}'m'"${v > 0 ? '高い' : '低い'}"}` : `${names[last]}"は、A と"#c{"同じ高さ"}`), { label: '符号を読みとる', goal: '符号を見て、高いか低いかを答える', desc: v ? `$${hs[last].s}$ の符号は ${v > 0 ? '＋。$A$ より高い' : '−。$A$ より低い'}` : '合計が $0$ なので、同じ高さにもどった', why: why('符号は、何を表しているの？', '$A$ を基準 $0$ としたので、**＋ は A より高い、− は A より低い**。', [{ fig: F.scene({ from: 0, to: last, label: lab, pick: last, level: 0 }, alt(last)), note: '点線より上なら ＋、下なら −' }]), fig: F.scene({ from: 0, to: last, label: lab, pick: last, level: 0 }, alt(last)) });
    const up = ds.filter((d) => d.v > 0).reduce((s, d) => s + d.v, 0),
      dn = ds.filter((d) => d.v < 0).reduce((s, d) => s - d.v, 0);
    return b.done({ answer: v ? `$${dMx(Math.abs(v))}'m'$ ${v > 0 ? '高い' : '低い'}` : '同じ高さ', check: `上がった分は合わせて $${dMx(up)}'m'$、下がった分は合わせて $${dMx(dn)}'m'$。差は $${dMx(Math.abs(up - dn))}'m'$`, doneGoal: 'はなれた地点の差が分かった！' });
  },
};

/* ---- gap：気温差・標高差 ---- */

interface Gap {
  a: Num;
  b: Num;
  temp: boolean;
}
export const gap: Sub<Gap> = {
  kind: {
    k: 'gap',
    name: '気温の差・高さの差',
    group: G,
    sub: '負の数をふくむ2つの差',
    form: '{a}\nA は {0}、B は {1}。\nA は B より、どれだけ高いか',
    f: [{ name: 'A の値', ops: '-.', size: 's' }, { name: 'B の値', ops: '-.', size: 's' }],
    o: [{ name: '何の値か', items: [{ v: 'temp', t: '気温（℃）' }, { v: 'alt', t: '海面からの高さ（m）' }] }],
    ex: [vals('gap', [8, -5], ['temp']), vals('gap', [-3, -12], ['temp']), vals('gap', [320, -80], ['alt']), vals('gap', ['-4.5', 6], ['temp'])],
    note: '海面より低い所は、負の数で入れる',
  },
  read(v) {
    const temp = rOpt(v, 0, ['temp', 'alt']) === 'temp';
    const o = temp ? { min: -273, max: 1000 } : { min: -11000, max: 9000 };
    const a = rN(v.f[0], 'A の値', { noFrac: true, ...o }),
      b = rN(v.f[1], 'B の値', { noFrac: true, ...o });
    fine([a, b], '値');
    if (a.v === b.v) throw new UserError('A と B が同じ値です。ちがう数にしてください');
    return { a, b, temp };
  },
  text: ({ a, b, temp }) => `${temp ? '気温' : '高さ'} A ${T(a.s)}${temp ? '℃' : ' m'}、B ${T(b.s)}${temp ? '℃' : ' m'} の差`,
  ask: ({ a, b, temp }) => ({ text: temp ? `ある日の気温は、A市が $${a.s}"℃"$、B市が $${b.s}"℃"$ だった。A市は、B市より何 ℃ 高い、または低いかな。` : `海面を $0'm'$ として、A 地点の高さは $${a.s}'m'$、B 地点の高さは $${b.s}'m'$。A 地点は、B 地点より何 m 高い、または低いかな。` }),
  start: () => '2つの値の差を求める',
  make: (t) => {
    if (t.chance(0.35)) return vals('gap', t.chance(0.75) ? [t.ri(2, 45) * 10, -t.ri(1, 30) * 10] : [-t.ri(1, 9) * 10, t.ri(10, 30) * -10], ['alt']);
    return until(() => {
      const f = (): number | string => (t.chance(0.15) ? dMx(t.nz(-99, 120) / 10) : t.ri(-14, 14));
      const a = f(),
        b = f();
      const x = Number(a),
        y = Number(b);
      return Math.min(x, y) < 0 && x !== y && Math.abs(x - y) > 2 && x * y !== 0 && (x > y || t.chance(0.3)) && vals('gap', [a, b], ['temp']);
    });
  },
  solve({ a, b: c, temp }) {
    const b = steps();
    const u = temp ? '"℃"' : "'m'";
    const nm = temp ? ['A市', 'B市'] : ['A地点', 'B地点'];
    const D = qsub(a.q, c.q),
      dv = numOf(D),
      ds = dMx(Math.abs(dv.v));
    const V = new Vert(temp ? 'temp' : 'alt', [a.v, c.v], 2);
    const cross = a.v * c.v < 0;
    const hiA = a.v > c.v;
    const [hi, lo] = hiA ? [a, c] : [c, a];
    const items = (hot: number): Parameters<Vert['scene']>[0] => [
      { id: 'a', name: nm[0], v: a.v, s: a.s + u, hot: hot === 0 },
      { id: 'b', name: nm[1], v: c.v, s: c.s + u, hot: hot === 1 },
    ];
    const mx = (V.x(0) + V.x(1)) / 2 + 4;
    const fig = (k: number): Scene =>
      V.scene(
        items(k === 1 ? (hiA ? 0 : 1) : -1),
        `${nm[0]} ${T(a.s)}、${nm[1]} ${T(c.s)} の${temp ? '温度計' : '高さの図'}`,
        k < 2 ? [] : k === 2 && cross ? [...V.gap('g1', mx, 0, hi.v, dMx(Math.abs(hi.v)), 'a', true), ...V.gap('g2', mx, 0, lo.v, dMx(Math.abs(lo.v)), 'e', true)] : V.gap('g', mx, lo.v, hi.v, ds + u, 'c', true),
      );
    const wd = hiA ? '高い' : '低い';
    b.start(ctr(`"${nm[0]}"${a.s}${u}、"${nm[1]}"${c.s}${u}`), { label: '問題', desc: `$0${u}$ をもとにして、上と下の位置を見る`, goal: 'どちらが高いかを見る', fig: fig(0) });
    b.add(ctr(`${lo.s}<${hi.s}`), {
      label: 'どちらが高いか',
      goal: '2つの値の、大小をくらべる',
      desc: `上にあるのは、${hiA ? nm[0] : nm[1]}の $${hi.s}${u}$。だから ${hiA ? nm[0] : nm[1]}のほうが高い`,
      why: why(temp ? '負の気温は、どうくらべるの？' : '海面より低い所は、どうくらべるの？', `$0$ より下は、**数の部分が大きいほど低い**。$-10$ は $-5$ より低い。`, [{ fig: new Vert(temp ? 'temp' : 'alt', [-10, 5], 3).scene([{ id: 'x', name: '"①"', v: 5, s: '5' }, { id: 'y', name: '"②"', v: -5, s: '-5' }, { id: 'z', name: '"③"', v: -10, s: '-10' }], '5、−5、−10 をくらべる図'), note: '上から順に $5$、$-5$、$-10$' }]),
      quiz: choose('高いのは、どっち？', hiA ? nm[0] : nm[1], [[hiA ? nm[1] : nm[0], '$0$ より上か下か、下ならどれだけ下かを見よう']]),
      fig: fig(1),
    });
    if (a.v && c.v)
      b.add(ctr(cross ? `#a{${dMx(Math.abs(hi.v))}}+#e{${dMx(Math.abs(lo.v))}}=#c{${ds}}` : `${dMx(Math.max(Math.abs(hi.v), Math.abs(lo.v)))}-${dMx(Math.min(Math.abs(hi.v), Math.abs(lo.v)))}=#c{${ds}}`), {
        label: '差の大きさを出す',
        goal: '図で、間の長さを求める',
        desc: cross ? `$0$ から上に $${dMx(Math.abs(hi.v))}$、下に $${dMx(Math.abs(lo.v))}$。$0$ をはさむので、合わせる` : `どちらも $0$ より${hi.v < 0 ? '下' : '上'}。$0$ からのきょりの差が、2つの間`,
        why: why(cross ? 'なぜ、たし算になるの？' : 'なぜ、ひき算になるの？', cross ? `$${lo.s}$ から $0$ まで上がって、さらに $${hi.s}$ まで上がる。**2つ分の長さ**を合わせる。` : '$0$ からの2つの長さは、**重なっている所**がある。重なっていない分が、2つの差。', [{ fig: fig(cross ? 2 : 3) }]),
        quiz: choose('2つの間は、どれだけ？', M(ds + u), [[M(dMx(cross ? Math.abs(Math.abs(a.v) - Math.abs(c.v)) : Math.abs(a.v) + Math.abs(c.v)) + u), cross ? '$0$ をはさんでいるよ。図で、上から下までの長さを見よう' : '2つとも、$0$ の同じがわにあるよ'], [M(`-${ds}${u}`), '「どれだけはなれているか」は、マイナスにならないよ'], [M(dMx(Math.max(Math.abs(a.v), Math.abs(c.v))) + u), '$0$ からではなく、2つの間の長さだよ']]),
        fig: fig(2),
      });
    b.add(ctr(`${a.s}-${pMx(c.q, true)}=#c{${dMx(D)}}`), {
      label: 'ひき算の式で表す',
      goal: 'A の値から、B の値をひく',
      desc: `「A は B より」と聞かれたら、**A − B**。${hiA ? `$${dMx(D)}${u}$ だけ高い` : `答えが負の数なので、$${ds}${u}$ だけ低い`}`,
      why: why('どちらから、どちらをひくの？', '「A は B より、どれだけ高い」は、**A − B**。もとになる B のほうをひく。', [{ lines: [ctr(`${a.s}-${pMx(c.q, true)}=${dMx(D)}`), ctr(`${c.s}-${pMx(a.q, true)}=${dMx(-dv.v)}`)], note: '順番を逆にすると、符号が反対になる。＋ は高い、− は低い' }], c.v < 0 ? '負の数をひくときは、かならずかっこをつける。' : undefined),
      quiz: choose(`${nm[0]}は、${nm[1]}より？`, `$${ds}${u}$ ${wd}`, [[`$${ds}${u}$ ${hiA ? '低い' : '高い'}`, `もとになるのは${nm[1]}だよ`], [`$${dMx(Math.abs(a.v + c.v)) === ds ? dMx(Math.abs(dv.v) + 1) : dMx(Math.abs(a.v + c.v))}${u}$ ${wd}`, '図で、間の長さを確かめよう']]),
      fig: fig(3),
    });
    return b.done({ answer: `$${ds}${u}$ ${wd}`, check: `${nm[1]}の $${c.s}$ から $${ds}$ ${hiA ? '上がる' : '下がる'}と、$${a.s}$。${nm[0]}の値になる`, doneGoal: '差が求められた！' });
  },
};
