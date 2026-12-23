/* 標本平均の型。
 *   mean  標本の平均から、母集団の平均・全体の量（辞書の見出し語など）を推定する
 *   size  標本の大きさ・選び方がちがう2つの調査は、どちらが信用できるか
 *   box   標本平均をたくさん集めた箱ひげ図を、くらべる */
import { Q, Q0, qadd, qdecPlaces, qdiv, qmul, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { boxPlot, scaleX } from '../../figure/chart.ts';
import { seg, txt, type El, type Scene } from '../../figure/scene.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { ctr, eq, say, type Line } from '../../kit/line.ts';
import { until, type Tools } from '../../kit/rng.ts';
import type { Why } from '../../kit/theme.ts';
import { chooseVal } from '../../kit/value.ts';
import { rList, rOpt, vals } from '../../kit/vals.ts';
import { fixed } from '../../math/num.ts';
import { checkPart, nd, near, num, q1, rCount, roundTo, short, td, wd, type Word } from './base.ts';
import { at, bell, boxAt, em, fitSize, meanFig, paper, PW, spread, tok, type Shape } from './figs.ts';
import { ROUND, PLACE, roundAsk, roundStep, unitOf, type Round } from './prop.ts';
import { finish } from './s-rate.ts';

/** 長いたし算を、2〜3行に分ける */
function sumLines(ss: readonly string[], end: string): Line[] {
  const out: string[] = [];
  let cur = '';
  ss.forEach((s, i) => {
    const add = (i ? '+' : '') + s;
    if (cur && em(cur + add) > 17) {
      out.push(cur);
      cur = add;
    } else cur += add;
  });
  if (em(cur + end) > 21) out.push(cur, end);
  else out.push(cur + end);
  return out.map((s) => ctr(s));
}

/* ---- mean ---- */

interface Src {
  t: string;
  /** 1つずつの単位と、量の単位 */
  c: string;
  u: string;
  /** 「1ページの見出し語の数」 */
  one: string;
  whole: string;
  /** 合計をきいてもよいか */
  sum: boolean;
  q: (N: number, n: number) => string;
  askSum: string;
  askMean: string;
  gen: (t: Tools) => { v: string[]; N: number };
}
const ints = (t: Tools, lo: number, hi: number, n: number): string[] => Array.from({ length: n }, () => String(t.ri(lo, hi)));
const decs = (t: Tools, lo: number, hi: number, n: number): string[] => Array.from({ length: n }, () => String(t.ri(lo, hi) / 10));
const SRC = {
  dict: { t: '辞書の見出し語', c: 'ページ', u: '語', one: '1ページの見出し語の数', whole: '辞書全体の見出し語', sum: true, q: (N, n) => `全部で $${N}$ ページの辞書がある。無作為に選んだ $${n}$ ページについて、のっている見出し語の数を調べると、下のようになった。`, askSum: 'この辞書の見出し語は、全部で およそ何語と考えられるだろう？', askMean: 'この辞書の、1ページあたりの見出し語の数は、およそ何語と考えられるだろう？', gen: (t) => ({ v: ints(t, 18, 42, t.pick([5, 6, 8, 10])), N: t.pick([600, 800, 900, 1000, 1200, 1400, 1500]) }) },
  book: { t: '本の文字数', c: 'ページ', u: '字', one: '1ページの文字数', whole: '本全体の文字', sum: true, q: (N, n) => `$${N}$ ページの本がある。無作為に選んだ $${n}$ ページの文字数を数えると、下のようになった。`, askSum: 'この本の文字は、全部で およそ何字と考えられるだろう？', askMean: 'この本の、1ページあたりの文字数は、およそ何字と考えられるだろう？', gen: (t) => ({ v: ints(t, 41, 58, 5).map((s) => `${s}0`), N: t.pick([120, 160, 180, 200, 240, 300]) }) },
  egg: { t: 'たまごの重さ', c: '個', u: 'g', one: '1個の重さ', whole: 'たまご全体の重さ', sum: true, q: (N, n) => `ある農場でとれた $${N}$ 個のたまごから、$${n}$ 個を無作為に選んで重さをはかると、下のようになった（単位は g）。`, askSum: 'とれたたまご全体の重さは、およそ何 g と考えられるだろう？', askMean: 'とれたたまごの、1個の重さの平均は、およそ何 g と考えられるだろう？', gen: (t) => ({ v: ints(t, 54, 68, t.pick([5, 6, 8, 10])), N: t.pick([200, 300, 400, 500, 800]) }) },
  shop: { t: '1日の来客数', c: '日', u: '人', one: '1日の来客数', whole: '来客', sum: true, q: (N, n) => `ある店は、1年間に $${N}$ 日 開いていた。その中から $${n}$ 日を無作為に選んで、来客数を調べると、下のようになった。`, askSum: '1年間の来客数は、全部で およそ何人と考えられるだろう？', askMean: 'この店の、1日あたりの来客数は、およそ何人と考えられるだろう？', gen: (t) => ({ v: ints(t, 82, 165, t.pick([5, 6, 8])), N: t.pick([240, 250, 280, 300, 320]) }) },
  sleep: { t: '生徒の睡眠時間', c: '人', u: '時間', one: '1人の睡眠時間', whole: '睡眠時間', sum: false, q: (N, n) => `全校生徒 $${N}$ 人の中学校で、$${n}$ 人を無作為に選んで、昨日の睡眠時間を調べると、下のようになった（単位は時間）。`, askSum: '', askMean: '全校生徒の睡眠時間の平均は、およそ何時間と考えられるだろう？', gen: (t) => ({ v: decs(t, 55, 90, t.pick([5, 8, 10])), N: t.pick([320, 360, 420, 480, 540]) }) },
} satisfies Record<string, Src>;
type SK = keyof typeof SRC;
const SKS = Object.keys(SRC) as SK[];
interface Mean {
  s: SK;
  N: number;
  v: Rat[];
  ask: 'sum' | 'mean';
  r: Round;
}
const total = (v: readonly Rat[]): Rat => v.reduce((a, b) => qadd(a, b), Q0);
const meanOf = (v: readonly Rat[]): Rat => qdiv(total(v), q1(v.length));
const WHY_MEAN: Why = why('標本平均が、全体の平均に近いのは、なぜ？', '無作為に選んだ標本には、大きい値も小さい値も まざる。平均すると、でこぼこが打ち消し合って、**母集団の平均に近い値**になる。', [
  { fig: spread({ min: 20, max: 40, step: 5, axis: wd('平均（語）'), mu: { v: 30, t: wd('母集団の平均') }, rows: [{ id: 'one', name: '1ページずつの値', v: bell(30, 4.4), pen: 'g' }, { id: 'ten', name: '10ページの標本平均', v: bell(30, 1.4), pen: 'c', range: true }], alt: '1ページずつの値は広く散らばり、10ページの標本平均は 母集団の平均の近くに集まる図' }), note: '平均 30 語の辞書で考えた例。点1つが、調べた1回分' },
], '標本平均が、母集団の平均とかならず同じになるわけではないよ。');

export const meanW: Word<Mean> = {
  kind: {
    k: 'mean',
    name: '標本平均から',
    group: '標本平均',
    sub: '全体の平均・辞書の見出し語',
    form: '{a}\n全体は {0} （ページ・個・人）。\n無作為に選んだ標本の値は\n{1}\n{b} は？ {c} のがい数で答える',
    f: [
      { name: '全体の数', ops: '', size: 'm' },
      { name: '標本の値', keys: [','], ops: '.', size: 'full' },
    ],
    o: [
      { name: '場面', items: SKS.map((v) => ({ v, t: SRC[v].t })) },
      {
        name: '求めるもの',
        items: [
          { v: 'sum', t: '全体の合計' },
          { v: 'mean', t: '全体の平均' },
        ],
      },
      { name: '答えの書き方', items: [{ v: 'r0', t: '小数第一位まで' }, ...ROUND.items] },
    ],
    ex: [vals('mean', [1200, '28,31,25,34,27'], ['dict', 'sum', 'r1']), vals('mean', [480, '7.5,6.5,8,7,6,7.5,8.5,7,6.5,7.5'], ['sleep', 'mean', 'r0']), vals('mean', [300, '61,58,63,60,59,65'], ['egg', 'sum', 'r100']), vals('mean', [280, '95,120,132,104,88'], ['shop', 'sum', 'r10'])],
    note: '標本の値は「,」でくぎって、2〜12個 入れる',
  },
  make(t, lv) {
    return until(() => {
      const s = lv >= 4 ? t.pick(['dict', 'dict', 'book', 'shop'] as const) : t.pick(SKS);
      const { v, N } = SRC[s].gen(t);
      const m = meanOf(v.map((q) => Q(Math.round(Number(q) * 10), 10)));
      const ask = !SRC[s].sum ? 'mean' : lv >= 4 ? 'sum' : t.pick(['sum', 'mean', 'mean'] as const);
      if (new Set(v).size < v.length - 1) return null;
      if (ask === 'mean') return short(m, 1) ? vals('mean', [N, v.join(',')], [s, 'mean', 'r0']) : null;
      const x = qmul(m, q1(N));
      const r: Round = lv >= 4 ? t.pick(['r100', 'r100', 'r1']) : t.pick(['r1', 'r1', 'r100']);
      if (!short(m, lv >= 4 ? 2 : 1)) return null;
      return (r === 'r1') === (x.d === 1 && x.n % 100 === 0) || (r === 'r1' && x.d === 1 && t.chance(0.3)) ? vals('mean', [N, v.join(',')], [s, 'sum', r]) : null;
    });
  },
  read(v) {
    const s = rOpt(v, 0, SKS),
      ask = rOpt(v, 1, ['sum', 'mean'] as const),
      r = rOpt(v, 2, ['r0', 'r1', 'r10', 'r100'] as const);
    const N = rCount(v.f[0], '全体の数');
    const l = rList(v.f[1], '標本の値', { min: 0, max: 1e5, minLen: 2, maxLen: 12, noFrac: true });
    if (l.some((q) => qdecPlaces(q) > 2)) throw new UserError('標本の値は、小数第二位までの数にしてください');
    checkPart(l.length, N, '全体の数', '標本の値の個数');
    if (ask === 'sum' && !SRC[s].sum) throw new UserError('全員の睡眠時間をたした合計には、あまり意味がありません。「全体の平均」をえらんでください');
    if (!total(l).n) throw new UserError('標本の値が、全部 0 になっています。0 でない数を入れてください');
    const p = { s, ask, r, N, v: l };
    const x = ask === 'sum' ? qmul(meanOf(l), q1(N)) : meanOf(l);
    if (r !== 'r0' && roundTo(x, unitOf(r)) === 0) throw new UserError(`答えはおよそ ${near(x)} で、${PLACE[r]}のがい数にすると 0 になってしまいます。もっと細かい位までにしてください`);
    return p;
  },
  text: (p) => `${SRC[p.s].t}：${p.v.length}${SRC[p.s].c}の平均から${p.ask === 'sum' ? '全体' : '平均'}を推定`,
  ask: (p) => {
    const S = SRC[p.s],
      x = p.ask === 'sum' ? qmul(meanOf(p.v), q1(p.N)) : meanOf(p.v);
    const tail = p.r === 'r0' ? (short(x, 1) ? '' : '四捨五入して、小数第一位までの数で答えよう。') : roundAsk(p.r, x);
    const ls: Line[] = [];
    const ss = p.v.map(nd);
    for (let i = 0; i < ss.length; i += ss.length > 6 ? Math.ceil(ss.length / 2) : 6) ls.push(ctr(ss.slice(i, i + (ss.length > 6 ? Math.ceil(ss.length / 2) : 6)).join(', ')));
    return { text: `${S.q(p.N, p.v.length)}${p.ask === 'sum' ? S.askSum : S.askMean}${tail}`, lines: ls };
  },
  start: (p) => (p.ask === 'sum' ? `標本から、${SRC[p.s].whole}の数を推定する`.replace('重さの数', '重さ') : `標本から、${SRC[p.s].one.replace('1人の', '全校の')}の平均を推定する`),
  solve(p) {
    const S = SRC[p.s],
      { N, v } = p,
      n = v.length,
      sum = total(v),
      m = meanOf(v),
      xs = v.map(num),
      b = steps(),
      goal = meanW.start(p);
    const ex = short(m, 2),
      mS = ex ? nd(m) : fixed(m, 2),
      mT = near(m);
    const names = { s: `標本 ${n}${S.c}`, all: '' };
    const tx = (q: number): string => td(numQ1(q));
    const F = (o: Partial<Parameters<typeof meanFig>[0]> & { alt: string }): Scene => meanFig({ v: xs, names, txt: tx, ...o });
    const list = v.map(td).join('、');
    b.start([], { label: '図に整理する', desc: `棒1本が、${S.one}。標本の大きさは $${n}$`, goal, fig: F({ alt: `標本の値 ${list} を表す棒` }) });
    b.group({
      label: '標本平均を求める',
      goal: '標本の値の平均（標本平均）を出す',
      desc: `標本平均は「値の合計 ÷ 標本の大きさ」`,
      quiz: chooseVal('標本平均を求める式は？', `$${nd(sum)}÷${n}$`, [
        [`$${nd(sum)}÷${N}$`, `$${N}$ は全体の数。合計したのは、標本の $${n}$ ${S.c}分だけだよ`],
        n > 2 && [`$(${nd(v[0])}+${nd(v[n - 1])})÷2$`, 'はじめと最後の2つだけでなく、標本の値を全部使おう'],
        [`$${nd(sum)}÷${n - 1 || 3}$`, '標本の値は、いくつあるかな。もう一度数えよう'],
      ]),
    });
    b.step(sumLines(v.map(nd), `=${nd(sum)}`), { label: '値を合計する', desc: `標本の $${n}$ 個の値を、ぜんぶたす`, fig: F({ hot: true, alt: `標本の値 ${list} を合計する図` }) });
    b.step(eq('"標本平均"', `${nd(sum)}÷${n}${ex ? '=' : '≒'}${mS}`), {
      label: '標本の大きさでわる',
      desc: `でこぼこをならすと、1つあたり $${mS}$ ${S.u}${ex ? '' : 'くらい'}`,
      why: why('平均って、何をしているの？', '**合計は変えずに、高さをそろえる**こと。どれも同じ高さなら、1つ分はいくつか、を表す。', [{ play: [F({ alt: 'でこぼこの棒' }), F({ flat: true, mean: { v: num(m), t: `"平均 "${mT}` }, alt: '高さをそろえた棒' })], note: '高い所をけずって、低い所をうめる' }]),
      fig: F({ flat: true, mean: { v: num(m), t: `"標本平均 "${mT}` }, alt: `棒の高さを平均の ${mT} にそろえた図` }),
    });
    const cW = `全体 ${N}${S.c}`;
    b.add(say(`母集団の平均も、およそ $${mS}$ ${S.u}と考える`), {
      label: '母集団の平均とみる',
      goal: '標本平均から、母集団の平均を推定する',
      desc: `無作為に選んだ標本だから、全体 $${N}$ ${S.c}の平均も、標本平均に近いはず`,
      why: WHY_MEAN,
      fig: F({ flat: true, mean: { v: num(m), t: `"平均 "${mT}` }, whole: { w: wd(cW) }, alt: `標本の平均と同じ高さで、全体 ${N}${S.c}の長方形をかいた図` }),
      quiz: choose('母集団の平均について、正しいのは？', '標本平均に近い値になりそう', [
        ['標本平均と、ぴったり同じになる', '別の標本を選ぶと、標本平均は少し変わるよ。いつも同じになるかな？'],
        ['標本平均からは、何も分からない', '無作為に選んだ標本は、全体のようすをだいたい表しているよ'],
        ['標本平均より、ずっと大きくなる', '調べる数がふえても、平均がふえるわけではないよ'],
      ]),
    });
    if (p.ask === 'mean') {
      let out = mS,
        last: Scene = F({ flat: true, mean: { v: num(m), t: `"平均 "${mT}` }, whole: { w: wd(cW), area: `"平均 "${mT}` }, alt: `全体 ${N}${S.c}の平均も、およそ ${mT}${S.u}とみた図` });
      if (p.r === 'r0') {
        if (!short(m, 1)) {
          out = fixed(m, 1);
          b.add(eq('"平均"', out, '≒'), { label: 'がい数にする', goal: '小数第一位までの数にする', desc: '小数第二位を四捨五入する', quiz: chooseVal(`$${mS}${short(m, 2) ? '' : '…'}$ を、小数第一位までの数にすると？`, `$${out}$`, [[`$${roundTo(m, 1)}$`, 'それは、一の位までのがい数だよ'], [`$${nd(Number(out) > num(m) ? Q(Math.round(Number(out) * 10) - 1, 10) : Q(Math.round(Number(out) * 10) + 1, 10))}$`, '小数第二位の数字を見て、切り上げか、切り捨てかを決めよう']]), why: why('なぜ、小数第一位までにするの？', '標本から出した平均は、もともと**およその値**。細かい位まで書いても、当てにならない。', [{ lines: eq(mS, out, '≒') }]) });
        } else out = nd(m);
      } else out = String(roundStep(b, m, p.r, S.u));
      if (Number(out) !== num(m)) last = F({ flat: true, mean: { v: num(m), t: `"平均 "${mT}` }, whole: { w: wd(cW), area: `"およそ "${out}` }, alt: `全体の平均は、およそ ${out}${S.u}とみた図` });
      b.add(say(`${S.one.replace('1人の', '全校生徒の')}の平均は、**およそ $${out}$ ${S.u}**`), { label: '答える', goal: '推定した数だと分かるように、答える', desc: '標本から予想した数だから、「およそ」をつける', why: WHY_AB(mT, S.u), fig: last });
      const d = xs.map((q) => Math.abs(q - num(m)));
      return b.done({ answer: `およそ $${out}$ ${S.u}`, check: `平均との差を見ると、上と下の合計はどちらも $${nd(numQ1(Math.round(xs.filter((q) => q > num(m)).reduce((a, q) => a + q - num(m), 0) * 100) / 100))}$${ex ? '' : ' くらい'}。${d.length ? 'つり合っているから、平均は合っている！' : ''}`, doneGoal: '全体の平均を、推定できた！' });
    }
    const x = qmul(m, q1(N));
    const fx = (s: string): Scene => F({ flat: true, mean: { v: num(m), t: `"平均 "${mT}` }, whole: { w: wd(cW), area: `${s}"${S.u}"` }, alt: `高さ ${mT}、よこ ${N}${S.c}の長方形。面積が全体の ${s}${S.u}を表す` });
    const f = ex ? nd(m) : `[${nd(sum)}/${n}]`;
    b.group({
      label: '全体の合計を求める',
      goal: `1${S.c}あたりの平均から、全体の量を出す`,
      desc: `$${N}$ ${S.c}が、どれも平均の $${mS}$ ${S.u}だとみて、かけ算する`,
      quiz: chooseVal(`${S.whole}${p.s === 'egg' ? '' : 'の数'}を求める式は？`, `$${f}×${N}$`, [
        [`$${nd(sum)}×${N}$`, `$${nd(sum)}$ は、$${n}$ ${S.c}分の合計。1${S.c}あたりの数を使おう`],
        [`$${f}×${n}$`, 'それは、標本の合計にもどってしまうよ。知りたいのは全体の量'],
        [`$${N}÷${f}$`, '「1つあたりの量 × いくつ分」で、全体の量になるよ'],
      ]),
    });
    b.step(eq('x', `#e{${f}}×#a{${N}}`), { label: '式を立てる', desc: `全体の量を $x$ ${S.u}とする。長方形の面積が $x$ を表す`, fig: fx('x'), why: why('なぜ、平均に全体の数をかけるの？', `平均は「どれも同じだったら」の値。同じ $${mS}$ ${S.u}が $${N}$ ${S.c}分あるから、かけ算になる。`, [{ fig: fx('x'), note: '高さが平均、よこが全体の数。面積が、合計になる' }]) });
    b.step(eq('x', short(x, 2) ? nd(x) : fixed(x, 2), short(x, 2) ? '=' : '≒'), { label: '計算する', desc: ex ? `$${mS}×${N}=${nd(x)}$` : `$${nd(sum)}×${N}÷${n}$ を計算する`, fig: fx(near(x)) });
    const r: Round = p.r;
    let out: number | string;
    if (r === 'r0' && x.d !== 1) out = short(x, 1) ? nd(x) : fixed(x, 1);
    else out = r === 'r0' ? x.n : roundStep(b, x, r, S.u, fx(String(roundTo(x, unitOf(r)))));
    finish(b, { v: Number(out), u: S.u, inAll: p.s === 'egg' ? S.whole : `${S.whole}の数`.replace('来客の数', '来客数'), fig: fx(String(out)), why: WHY_AB(mT, S.u), quiz: p.r === 'r1' && x.d === 1 });
    const k = Q(N, n);
    return b.done({ answer: `およそ $${out}$ ${S.u}`, check: short(k, 2) ? `全体は、標本の $${N}÷${n}=${nd(k)}$ 倍。標本の合計も $${nd(k)}$ 倍すると、$${nd(sum)}×${nd(k)}=${short(x, 2) ? nd(x) : fixed(x, 2)}$ ${S.u}で合う！` : `標本の合計 $${nd(sum)}$ ${S.u}は、$${n}$ ${S.c}分。$${nd(sum)}×${N}÷${n}$ と計算しても、およそ $${out}$ ${S.u}になる！`, doneGoal: '全体の量を、推定できた！' });
  },
};
const numQ1 = (v: number): Rat => Q(Math.round(v * 100), 100);
const WHY_AB = (m: string, u: string): Why =>
  why('なぜ、答えに「およそ」をつけるの？', '標本を選びなおすと、標本平均は少し変わる。だから、推定した数も**ぴったりではない**。', [
    { lines: [ctr('"1回目の標本"→"標本平均A"'), ctr('"2回目の標本"→"標本平均B"')], note: `今回は $${m}$ ${u}だったけれど、選びなおすと、少し大きくなったり小さくなったりする` },
    { text: 'それでも、標本を大きくすれば、母集団の平均の近くに集まる。' },
  ]);

/* ---- size ---- */

interface Sc {
  t: string;
  u: string;
  mu: number;
  sd: number;
  step: number;
  who: string;
  bias: string;
  shift: number;
}
const SZ = {
  sleep: { t: '睡眠時間', u: '時間', mu: 7, sd: 1.2, step: 0.5, who: '市の中学生', bias: '夜の9時に、店にいた人', shift: -1 },
  walk: { t: '通学時間', u: '分', mu: 15, sd: 6, step: 2, who: '市の中学生', bias: '学校の近くに住む人だけ', shift: -5 },
  read: { t: '1か月に読む本の数', u: '冊', mu: 4, sd: 2, step: 1, who: '市の中学生', bias: '図書館に来た人だけ', shift: 2 },
  run: { t: '1週間の運動時間', u: '時間', mu: 8, sd: 4, step: 2, who: '市の中学生', bias: '運動部の人だけ', shift: 4 },
} satisfies Record<string, Sc>;
type ZK = keyof typeof SZ;
const ZKS = Object.keys(SZ) as ZK[];
interface Size {
  s: ZK;
  n: [number, number];
  h: ['rnd' | 'bias', 'rnd' | 'bias'];
}
const HOW = [
  { v: 'rnd', t: '無作為に選ぶ' },
  { v: 'bias', t: 'かたよった選び方' },
];
/** 2つの調査の箱。中の人の数で、標本の大きさを表す */
function twoBoxes(p: Size, o: { hot?: 'how' | 'n'; win?: number } = {}): Scene {
  const S = SZ[p.s];
  const top = Math.max(...p.n);
  const els: El[] = [];
  ([0, 1] as const).forEach((i) => {
    const w = 158,
      x = i * (PW - w);
    const pen = i ? 'c' : 'b',
      nm = `調査${i ? 'B' : 'A'}  ${p.n[i]}人`,
      how = p.h[i] === 'rnd' ? '無作為に選んだ' : S.bias;
    els.push(boxAt(`b${i}`, x + 1, 22, w - 2, 100, { pen, fill: o.win === i ? 0.2 : 0.06, w: o.win === i ? 2.6 : 1.6, enter: 'none' }), txt(`n${i}`, at(x + w / 2, 10), wd(nm), { pen, bold: true, size: fitSize(wd(nm), w, 14) }));
    els.push(boxAt(`h${i}`, x + 1, 128, w - 2, 26, { pen: p.h[i] === 'rnd' ? 'g' : 'e', fill: 0.08, w: 1.2, enter: 'none', ...(o.hot === 'how' ? { hot: true } : {}) }), txt(`ht${i}`, at(x + w / 2, 141), wd(how), { size: fitSize(wd(how), w - 10, 13) }));
    const k = Math.max(1, Math.min(60, top <= 60 ? p.n[i] : Math.round((p.n[i] / top) * 60)));
    const c = 10;
    for (let j = 0; j < k; j++) els.push(tok(`k${i}-${j}`, x + 12 + (j % c) * 14.8, 32 + Math.floor(j / c) * 16, 5, 'man' as Shape, pen, o.hot === 'n' ? {} : { o: 0.8 }));
  });
  return paper(els, 158, `調査Aは ${p.n[0]}人（${p.h[0] === 'rnd' ? '無作為' : 'かたよった選び方'}）、調査Bは ${p.n[1]}人（${p.h[1] === 'rnd' ? '無作為' : 'かたよった選び方'}）`);
}
/** 標本平均の散らばり */
function sizeDots(p: Size, on: readonly boolean[], range: boolean): Scene {
  const S = SZ[p.s];
  const row = (i: 0 | 1): { mu: number; se: number } => ({ mu: S.mu + (p.h[i] === 'bias' ? S.shift : 0), se: Math.min(S.sd * 0.9, S.sd / Math.sqrt(p.n[i])) });
  const R = [row(0), row(1)];
  const lo = Math.min(S.mu, ...R.map((r) => r.mu - 2.4 * r.se)),
    hi = Math.max(S.mu, ...R.map((r) => r.mu + 2.4 * r.se));
  let st = S.step;
  while ((hi - lo) / st > 8) st *= 2;
  while ((hi - lo) / st < 2.5) st /= 2;
  return spread({ min: Math.max(0, lo - st * 0.2), max: hi + st * 0.2, step: st, axis: wd(`標本平均（${S.u}）`), mu: { v: S.mu, t: wd('母集団の平均') }, rows: ([0, 1] as const).map((i) => (on[i] ? { id: `d${i}`, name: `${i ? 'B' : 'A'}：${p.n[i]}人ずつ`, v: bell(R[i].mu, R[i].se), pen: i ? ('c' as const) : ('b' as const), range } : null)), alt: `標本平均を点で表した図。${on[0] ? `Aは ${p.n[0]}人ずつ。` : ''}${on[1] ? `Bは ${p.n[1]}人ずつ。` : ''}` });
}
export const sizeW: Word<Size> = {
  kind: {
    k: 'size',
    name: '2つの調査',
    group: '標本平均',
    sub: '標本の大きさ・選び方をくらべる',
    form: '{a} の平均を調べる。\n調査A：{0} 人を {b}\n調査B：{1} 人を {c}\nどちらの結果が信用できる？',
    f: [
      { name: '調査Aの人数', ops: '', size: 's' },
      { name: '調査Bの人数', ops: '', size: 's' },
    ],
    o: [
      { name: '調べること', items: ZKS.map((v) => ({ v, t: SZ[v].t })) },
      { name: '調査Aの選び方', items: HOW },
      { name: '調査Bの選び方', items: HOW },
    ],
    ex: [vals('size', [10, 90], ['sleep', 'rnd', 'rnd']), vals('size', [500, 50], ['read', 'bias', 'rnd']), vals('size', [40, 40], ['walk', 'rnd', 'rnd']), vals('size', [200, 300], ['run', 'bias', 'bias'])],
  },
  make: (t) => {
    const s = t.pick(ZKS);
    const [a, z] = t.shuffle([t.pick([5, 8, 10, 12, 15, 20]), t.pick([50, 60, 80, 100, 120, 150])]);
    if (t.chance(0.6)) return vals('size', [a, z], [s, 'rnd', 'rnd']);
    const rnd = t.pick([50, 60, 80, 100]),
      big = t.pick([200, 300, 500]);
    return t.chance(0.5) ? vals('size', [rnd, big], [s, 'rnd', 'bias']) : vals('size', [big, rnd], [s, 'bias', 'rnd']);
  },
  read(v) {
    const s = rOpt(v, 0, ZKS),
      h = [rOpt(v, 1, ['rnd', 'bias'] as const), rOpt(v, 2, ['rnd', 'bias'] as const)] as Size['h'];
    const n = [rCount(v.f[0], '調査Aの人数', 100000), rCount(v.f[1], '調査Bの人数', 100000)] as [number, number];
    if (Math.min(...n) < 2) throw new UserError('1人だけでは、平均を出せません。人数は 2人以上にしてください');
    return { s, n, h };
  },
  text: (p) => `${SZ[p.s].t}の調査：A ${p.n[0]}人とB ${p.n[1]}人`,
  ask: (p) => {
    const S = SZ[p.s],
      h = (i: 0 | 1): string => (p.h[i] === 'rnd' ? `$${p.n[i]}$ 人を無作為に選んだ` : `「${S.bias}」から $${p.n[i]}$ 人を選んだ`);
    return { text: `${S.who}の「${S.t}」の平均を推定したい。\n調査 A は、${h(0)}。\n調査 B は、${h(1)}。\nどちらの標本平均のほうが、母集団の平均に近いと考えられるだろう？` };
  },
  start: () => '信用できる調査を、わけをつけてえらぶ',
  solve(p) {
    const S = SZ[p.s],
      b = steps(),
      [ra, rb] = [p.h[0] === 'rnd', p.h[1] === 'rnd'];
    const both = ra && rb,
      none = !ra && !rb,
      same = p.n[0] === p.n[1];
    const win: number = none ? -1 : both ? (same ? -2 : p.n[0] > p.n[1] ? 0 : 1) : ra ? 0 : 1;
    const nm = (i: number): string => (i ? '調査 B' : '調査 A');
    b.start([], { label: '図に整理する', desc: `どちらも、母集団は${S.who}全体。調べた人の数と、選び方を見よう`, goal: '信用できる調査を、わけをつけてえらぶ', fig: twoBoxes(p) });
    b.add(say(both ? 'どちらも、**無作為に選んでいる**' : none ? 'どちらも、**選び方がかたよっている**' : `${nm(ra ? 1 : 0)} は、**選び方がかたよっている**`), {
      label: '選び方を見る',
      goal: '人数より先に、選び方がかたよっていないかを見る',
      desc: both ? '選び方は同じ。だから、あとは標本の大きさをくらべればよい' : `「${S.bias}」は、${S.who}全体の代表とは言えない`,
      why: why('なぜ、人数より先に、選び方を見るの？', '選び方がかたよっていると、**人数をふやしても、かたよりは消えない**。', [
        { fig: sizeDots({ s: p.s, n: [20, 200], h: ['bias', 'bias'] }, [true, true], false), note: `「${S.bias}」を調べると、何人調べても、平均がずれたまま（計算で作った例）` },
      ]),
      fig: twoBoxes(p, { hot: 'how' }),
      quiz: choose('はじめに、たしかめることは？', '選び方が、かたよっていないか', [
        ['人数が多いのは、どちらか', '人数も大切。でも、かたよった選び方だと、多くても正しくならないよ'],
        ['結果が、自分の予想と合うか', '予想に合うかどうかで、調査のよしあしは決まらないよ'],
      ]),
    });
    b.group({
      label: 'くり返したと考える',
      goal: '同じ調査を何回もしたら、結果がどうなるかを考える',
      desc: both ? (same ? '同じ大きさなら、散らばりも同じくらい' : `$${Math.max(...p.n)}$ 人ずつのほうが、標本平均の散らばりが小さい`) : none ? 'どちらも、母集団の平均からずれた所に集まる' : `${nm(win)} は母集団の平均のまわりに、${nm(1 - win)} は、ずれた所に集まる`,
      quiz: both
        ? same
          ? choose('標本平均の散らばりは、どうなりそう？', 'どちらも同じくらい', [
              ['A のほうが小さい', '標本の大きさも、選び方も、くらべてみよう'],
              ['B のほうが小さい', '標本の大きさも、選び方も、くらべてみよう'],
            ])
          : choose('標本平均の散らばりが小さいのは？', `${nm(win)}（$${p.n[win]}$ 人ずつ）`, [
              [`${nm(1 - win)}（$${p.n[1 - win]}$ 人ずつ）`, '少ない人数だと、とくべつな人が1人いるだけで、平均が大きく変わるよ'],
              ['どちらも同じ', '人数がちがうと、1人のえいきょうの大きさもちがうよ'],
            ])
        : choose('かたよった選び方だと、標本平均はどうなる？', '母集団の平均から、ずれやすい', [
            ['人数が多ければ、ずれない', '同じような人ばかりを、もっと集めることになるよ'],
            ['散らばりが小さければ、正しい', '小さいはばに集まっていても、場所がずれていることがあるよ'],
          ]),
    });
    b.step([], { label: 'A を何回もしたら', desc: `点1つが、$${p.n[0]}$ 人の標本平均。同じ調査を 30 回した例（計算で作ったもの）`, fig: sizeDots(p, [true, false], false) });
    b.step([], { label: 'B を何回もしたら', desc: `$${p.n[1]}$ 人ずつの標本平均も、同じようにならべる`, fig: sizeDots(p, [true, true], false) });
    b.step([], { label: '散らばりをくらべる', desc: '矢印が、標本平均の散らばりのはば。赤い線に近いほど、よい推定', fig: sizeDots(p, [true, true], true), why: BIG_WHY(S) });
    const ans = none ? 'どちらも信用できない' : win === -2 ? 'どちらも同じくらい信用できる' : `${nm(win)} のほうが信用できる`;
    const reason = none ? '選び方がかたよっていて、母集団の代表とは言えないから' : win === -2 ? '選び方も標本の大きさも、同じだから' : both ? '標本の大きさが大きく、標本平均が母集団の平均の近くに集まるから' : '人数にかかわらず、無作為に選んでいて、かたよりがないから';
    b.add([say(`**${ans}**`), say(`わけ：${reason}`)], {
      label: 'わけをつけて答える',
      goal: 'どちらがよいかを、わけといっしょに書く',
      desc: '「無作為」と「標本の大きさ」の、どちらの言葉が必要かを考える',
      fig: win >= 0 ? twoBoxes(p, { win }) : twoBoxes(p),
      quiz: choose('わけの書き方で、よいものは？', reason, [
        [both && !same ? '人数が多いほうが、正しいに決まっているから' : '調べた人の数が多いから', both && !same ? '「なぜ、多いとよいのか」まで書こう。標本平均は、どうなるかな？' : '人数だけで決めてよいかな？ 選び方を見なおそう'],
        ['人数が少ないほうが、ていねいに聞けるから', 'ていねいさではなく、標本平均の散らばりと、選び方のかたよりで考えよう'],
      ]),
    });
    return b.done({ answer: ans, check: none ? '無作為に選びなおせば、信用できる調査になる' : both ? '標本平均は、母集団の平均とぴったり同じになるとはかぎらない。それでも、大きい標本ほど近くなりやすい' : `${nm(1 - win)} は $${p.n[1 - win]}$ 人。何人でも、選び方のかたよりは、なくならない`, doneGoal: 'わけをつけて、えらべた！' });
  },
};
const BIG_WHY = (S: Sc): Why =>
  why('標本が大きいと、なぜ、散らばりが小さいの？', '人数が多いと、**とくべつな1人のえいきょうが、うすまる**から。大きい値と小さい値が、打ち消し合う。', [
    { lines: [ctr('(5+5+5+5+10)÷5=6'), ctr('(5×19+10)÷20=5.25')], note: 'みんなが 5 の中に、10 の人が1人いる例。5人だと平均が 1 ふえるが、20人だと 0.25 しかふえない' },
    { text: `だから、大きい標本では、${S.t}の標本平均が、いつも似た値になる。` },
  ]);

/* ---- box ---- */

const BX = {
  egg: { t: 'たまごの重さ', u: 'g', c: '個', mu: 60, sd: 6, dp: 1 },
  walk: { t: '通学時間', u: '分', c: '人', mu: 16, sd: 6, dp: 1 },
  hand: { t: '握力', u: 'kg', c: '人', mu: 28, sd: 7, dp: 1 },
  time: { t: 'スマホの使用時間', u: '分', c: '人', mu: 110, sd: 45, dp: 0 },
} as const;
type BK = keyof typeof BX;
const BKS = Object.keys(BX) as BK[];
interface Box {
  s: BK;
  n: [number, number];
  v: [Rat[], Rat[]];
}
const five = (v: readonly Rat[]): { min: number; q1: number; q2: number; q3: number; max: number } => ({ min: num(v[0]), q1: num(v[1]), q2: num(v[2]), q3: num(v[3]), max: num(v[4]) });
function boxesFig(p: Box, o: { mark?: 'range' | 'iqr'; win?: number } = {}): Scene {
  const S = BX[p.s];
  const all = p.v.flat().map(num);
  const lo = Math.min(...all),
    hi = Math.max(...all);
  const sc = scaleX('ax', lo, hi, { y: 172, top: 10, name: wd(`標本平均（${S.u}）`), L: 22, R: 22 });
  const els: El[] = [...sc.els];
  ([0, 1] as const).forEach((i) => {
    const y = 58 + i * 76,
      pen = i ? 'c' : 'b',
      f = five(p.v[i]);
    els.push(txt(`nm${i}`, at(1, y - 29), wd(`${i ? 'B' : 'A'}：${p.n[i]}${S.c}ずつの標本平均`), { anchor: 'l', pen, bold: true, size: 13, box: true, enter: 'none' }));
    els.push(...boxPlot(`p${i}`, f, sc, y, { pen, size: 26, ...(o.mark === 'iqr' ? { hot: 'box' as const } : {}) }));
    if (o.mark) {
      const [a, z] = o.mark === 'range' ? [f.min, f.max] : [f.q1, f.q3];
      if (sc.x(z) - sc.x(a) > 7) els.push(seg(`m${i}`, at(sc.x(a), y + 20), at(sc.x(z), y + 20), { pen: 'e', w: 2.2, ends: '<>' }));
    }
  });
  return paper(els, 206, `標本平均の箱ひげ図が2つ。A（${p.n[0]}${S.c}ずつ）は ${p.v[0].map(td).join('、')}、B（${p.n[1]}${S.c}ずつ）は ${p.v[1].map(td).join('、')}（最小値、第1四分位数、中央値、第3四分位数、最大値）`);
}
export const boxW: Word<Box> = {
  kind: {
    k: 'box',
    name: '箱ひげ図をくらべる',
    group: '標本平均',
    sub: '標本平均の散らばりを読む',
    form: '{a}\n標本平均をたくさん集めた。\nA：{0} ずつの標本平均\n{1}\nB：{2} ずつの標本平均\n{3}\nどちらがよい推定？',
    f: [
      { name: 'Aの標本の大きさ', ops: '', size: 's' },
      { name: 'Aの5つの数', keys: [','], ops: '.', size: 'full' },
      { name: 'Bの標本の大きさ', ops: '', size: 's' },
      { name: 'Bの5つの数', keys: [','], ops: '.', size: 'full' },
    ],
    o: [{ name: '調べること', items: BKS.map((v) => ({ v, t: BX[v].t })) }],
    ex: [vals('box', [10, '56,58.5,60,61.5,64', 40, '58,59.5,60,60.5,62'], ['egg']), vals('box', [50, '104,107,110,113,117', 10, '86,100,109,120,138'], ['time']), vals('box', [5, '11,14,16,18.5,22', 30, '14,15.2,16,16.8,18.1'], ['walk'])],
    note: '5つの数は、最小値・第1四分位数・中央値・第3四分位数・最大値の順',
  },
  make: (t) =>
    until(() => {
      const s = t.pick(BKS),
        S = BX[s],
        [n1, n2] = t.shuffle([t.pick([5, 8, 10]), t.pick([30, 40, 50, 60])]);
      const mk = (n: number): Rat[] => {
        const se = S.sd / Math.sqrt(n),
          j = (): number => 1 + (t.rng() - 0.5) * 0.3;
        return [S.mu - 2.1 * se * j(), S.mu - 0.7 * se * j(), S.mu + (t.rng() - 0.5) * se * 0.5, S.mu + 0.7 * se * j(), S.mu + 2.1 * se * j()].map((q) => Q(Math.round(q * 10 ** S.dp), 10 ** S.dp));
      };
      const [a, z] = [mk(n1), mk(n2)];
      const ok = [a, z].every((v) => v.every((q, i) => !i || num(q) > num(v[i - 1])));
      return ok ? vals('box', [n1, a.map(nd).join(','), n2, z.map(nd).join(',')], [s]) : null;
    }),
  read(v) {
    const s = rOpt(v, 0, BKS);
    const n = [rCount(v.f[0], 'Aの標本の大きさ', 1e6), rCount(v.f[2], 'Bの標本の大きさ', 1e6)] as [number, number];
    const rd = (i: number, nm: string): Rat[] => {
      const l = rList(v.f[i], nm, { min: 0, max: 10000, noFrac: true });
      if (l.length !== 5) throw new UserError(`${nm}が ${l.length} 個になっています。最小値・第1四分位数・中央値・第3四分位数・最大値の、5つを入れてください`);
      if (l.some((q) => qdecPlaces(q) > 2)) throw new UserError(`${nm}は、小数第二位までの数にしてください`);
      if (l.some((q, k) => k > 0 && num(q) < num(l[k - 1]))) throw new UserError(`${nm}は、小さい順にならべてください（最小値から最大値まで）`);
      if (num(l[0]) === num(l[4])) throw new UserError(`${nm}が、全部同じ数になっています。散らばりのある数にしてください`);
      return l;
    };
    return { s, n, v: [rd(1, 'Aの5つの数'), rd(3, 'Bの5つの数')] };
  },
  text: (p) => `${BX[p.s].t}の標本平均：${p.n[0]}${BX[p.s].c}ずつと${p.n[1]}${BX[p.s].c}ずつ`,
  ask: (p) => {
    const S = BX[p.s];
    return { text: `ある母集団の「${S.t}」の平均を調べるため、標本を取って標本平均を出すことを、何十回もくり返した。A は $${p.n[0]}$ ${S.c}ずつ、B は $${p.n[1]}$ ${S.c}ずつの標本。図は、集めた標本平均の箱ひげ図。どちらの取り方のほうが、よい推定になるだろう？` };
  },
  start: () => '箱ひげ図から、標本平均の散らばりをくらべる',
  solve(p) {
    const S = BX[p.s],
      b = steps(),
      [A, B] = p.v;
    const rg = [qsub(A[4], A[0]), qsub(B[4], B[0])],
      iq = [qsub(A[3], A[1]), qsub(B[3], B[1])];
    const cmp = (x: readonly Rat[]): number => Math.sign(num(x[0]) - num(x[1]));
    const [cr, ci] = [cmp(rg), cmp(iq)];
    /* 散らばりが小さいほう。範囲と箱で向きがちがうときは、決めない */
    const less: number = cr === ci || ci === 0 ? (cr > 0 ? 1 : cr < 0 ? 0 : -1) : cr === 0 ? (ci > 0 ? 1 : 0) : -1;
    const bigN: number = p.n[0] === p.n[1] ? -1 : p.n[0] > p.n[1] ? 0 : 1;
    const nm = (i: number): string => (i ? 'B' : 'A');
    b.start([], { label: '箱ひげ図を見る', desc: 'たくさん集めた標本平均の、散らばりを表している。箱の中には、真ん中の半分が入る', goal: '箱ひげ図から、標本平均の散らばりをくらべる', fig: boxesFig(p) });
    b.add([ctr(`"A の範囲 "${nd(A[4])}-${nd(A[0])}=${nd(rg[0])}`), ctr(`"B の範囲 "${nd(B[4])}-${nd(B[0])}=${nd(rg[1])}`)], {
      label: '範囲をくらべる',
      goal: 'いちばん大きい値と小さい値の差を出す',
      desc: '範囲は「最大値 − 最小値」。ひげの はしから はしまでの長さ',
      why: why('範囲が大きいと、何が困るの？', '1回の調査で出る標本平均が、**大きく外れるかもしれない**ということ。', [{ text: `A では、標本平均が $${nd(A[0])}$ ${S.u}の回も、$${nd(A[4])}$ ${S.u}の回もあった。` }, { text: `B では、標本平均が $${nd(B[0])}$ ${S.u}の回も、$${nd(B[4])}$ ${S.u}の回もあった。` }]),
      fig: boxesFig(p, { mark: 'range' }),
      quiz: chooseVal('A の範囲を求める式は？', `$${nd(A[4])}-${nd(A[0])}$`, [
        [`$${nd(A[3])}-${nd(A[1])}$`, 'それは、箱の長さ（四分位範囲）だよ'],
        [`$${nd(A[4])}-${nd(A[2])}$`, '真ん中からではなく、はしから はしまでの長さだよ'],
        [`$${nd(B[4])}-${nd(B[0])}$`, 'それは、B の範囲だよ'],
      ]),
    });
    b.add([ctr(`"A の箱 "${nd(A[3])}-${nd(A[1])}=${nd(iq[0])}`), ctr(`"B の箱 "${nd(B[3])}-${nd(B[1])}=${nd(iq[1])}`)], {
      label: '箱の長さをくらべる',
      goal: '四分位範囲（箱の長さ）を出す',
      desc: '四分位範囲は「第3四分位数 − 第1四分位数」。真ん中の半分の、散らばり',
      why: why('箱が短いと、ばらつきが大きいの？', '**その反対**。箱が短いほど、真ん中の半分のデータが、せまい所に集まっている。', [{ text: '箱の中に入っているデータの数は、長くても短くても、どちらも全体の約半分。' }, { text: 'せまい所に集まっている ＝ 散らばりが小さい、ということ。' }], '「箱が短い ＝ データが少ない」ではないよ。'),
      fig: boxesFig(p, { mark: 'iqr' }),
      quiz: choose('箱が短いのは、どういうこと？', '標本平均が、せまい所に集まっている', [
        ['標本平均が、大きくばらついている', '箱には、真ん中の半分のデータが入るよ。短い箱に入っているのは？'],
        ['集めた標本平均の数が少ない', '箱の長さは、数の多さではなく、散らばりを表しているよ'],
      ]),
    });
    const odd = bigN >= 0 && less >= 0 && bigN !== less;
    const l1 = less < 0 ? '散らばりに、はっきりした差はない' : `散らばりが小さいのは **${nm(less)}**（$${p.n[less]}$ ${S.c}ずつ）`;
    const l2 = odd ? 'ふつうは、標本が大きいほうが小さくなる' : less < 0 ? '' : bigN === less ? '標本が大きいと、標本平均は集まりやすい' : '標本の大きさは同じなので、たまたまの差かもしれない';
    b.add([say(l1), ...(l2 ? [say(l2)] : [])], {
      label: '散らばりを読む',
      goal: '標本の大きさと、散らばりの関係を考える',
      desc: odd ? 'この数は、ふつうと逆になっている。数を見直すか、もっと何回もくり返してみよう' : less < 0 ? '範囲と箱の両方が小さいほうを、散らばりが小さいとみる。今回は、決められない' : `範囲も箱の長さも見て、${nm(less)} のほうが小さい`,
      why: why('標本が大きいと、なぜ集まるの？', '人数や個数が多いと、とくべつな1つのえいきょうが うすまる。だから、標本平均は**母集団の平均の近くに集まる**。', [{ fig: spread({ min: 0, max: 20, step: 5, axis: wd('標本平均'), mu: { v: 10, t: wd('母集団の平均') }, rows: [{ id: 'a', name: '5個ずつ', v: bell(10, 3.6), pen: 'b', range: true }, { id: 'b', name: '50個ずつ', v: bell(10, 1.15), pen: 'c', range: true }], alt: '5個ずつより、50個ずつの標本平均のほうが せまく集まる図' }), note: '平均 10 の母集団で作った例' }]),
    });
    const ans = less < 0 ? 'どちらがよいとは、はっきり言えない' : odd ? `この結果では ${nm(less)}。ただし、ふつうは標本が大きい ${nm(bigN)} のほうがよい` : `${nm(less)}（$${p.n[less]}$ ${S.c}ずつ）のほうが、よい推定になりやすい`;
    const mids = p.v.map((v) => nd(v[2]));
    b.add(say(`**${ans}**`), {
      label: '答える',
      goal: '散らばりをもとに、よい取り方を答える',
      desc: less < 0 ? '標本の大きさをもっとちがえて、くらべてみよう' : `1回だけ調べるときも、${nm(less)} のほうが大きく外れにくい`,
      fig: boxesFig(p),
      ...(less < 0
        ? {}
        : {
            quiz: choose('わけの書き方で、よいものは？', `${nm(less)} のほうが、標本平均の散らばりが小さいから`, [
              [`${nm(less)} のほうが、中央値が大きいから`, '中央値の大きさではなく、散らばりの大きさをくらべよう'],
              [`${nm(1 - less)} のほうが、箱が長くてデータが多いから`, '箱が長くても、データの数が多いわけではないよ'],
            ]),
          }),
    });
    return b.done({ answer: ans, check: `中央値は、A が $${mids[0]}$、B が $${mids[1]}$${Math.abs(num(A[2]) - num(B[2])) <= Math.max(num(iq[0]), num(iq[1])) ? '。どちらも近い値なので、母集団の平均も、このあたりと考えられる' : '。はなれているので、同じ母集団から取ったのか、見直そう'}`, doneGoal: '箱ひげ図から、散らばりを読めた！' });
  },
};
