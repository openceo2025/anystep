/* 解き方その4：起こりやすさ（確率の見当・多数回の実験・どちらが起こりやすいか・仕入れ数の予想・降水確率）。 */
import { Q, qeq, qmul, type Rat } from '../../core/rational.ts';
import { steps, why } from '../../kit/build.ts';
import { calc, calc0, ctr, eq } from '../../kit/line.ts';
import { makeTools, seeded } from '../../kit/rng.ts';
import type { KitSolution, Why } from '../../kit/theme.ts';
import { seg, txt, type Scene } from '../../figure/scene.ts';
import { fixed, nMx, qnum, qround } from '../../math/num.ts';
import { at, dots, oneByOne, paper } from './figs.ts';
import { trialFig, wholeFig } from './figs2.ts';
import { bandsFig, daysFig, sizeBars, stockFig, trialTable } from './figs3.ts';
import { allN, CTX, dataOf, doT, evT, fm, hitN, type Prob, type Rain, type Sel, type Stock, type Toss, type Trial } from './model.ts';
import { choose, cutWhy, near, sumLines, sumT, type Near } from './talk.ts';

const S = String;
/** 起こった回数の割合。小数第3位までで書ければそのまま、だめなら小数第 dp 位までに四捨五入（回数が多いときは第3位まで） */
export function relOf(h: number, n: number, dp: number = n >= 1000 ? 3 : 2): Near & { q: Rat; why: string } {
  const q = Q(h, n),
    a = near(q, 3);
  if (a.exact) return { ...a, q, why: '' };
  return { s: fixed(q, dp), eq: '≒', exact: false, q: qround(q, dp), why: cutWhy(q, dp) };
}
const nameT = (s: string): string => s.replace(/^([A-Z])(?=[^A-Z])/, '$1 ').replace(/([^A-Z ])([A-Z])$/, '$1 $2');

/* ---- 決まった種の乱数で、ためした結果をつくる（図で見せるためのもの） ---- */

/** p の割合で起こることを、m 回ずつ sets 組ためした結果（起こった回数） */
export function simSets(p: number, m: number, sets: number, key: string): number[] {
  const t = makeTools(seeded(key));
  return Array.from({ length: sets }, () => Array.from({ length: m }, () => (t.rng() < p ? 1 : 0)).reduce((a: number, b) => a + b, 0));
}
/** 何組もためしたときの、起こった回数のちらばり。上に「何をした図か」、下に「何の数か」を書く */
function setsFig(p: number, m: number, w: Toss): Scene {
  const u = w.n;
  const D = dataOf(simSets(p, m, 24, `sets${p}${m}`).map((x) => Q(x)), CTX[0]),
    y = 134,
    lo = Math.max(0, Math.min(...D.v.map(qnum)) - 1),
    hi = Math.min(m, Math.max(...D.v.map(qnum)) + 1),
    d = dots(D, { y, min: lo, max: hi, r: 5.2, step: 1, name: `1組の中で、${w.ev[1].replace(/\$/g, '')}${u}数` }),
    x = d.s.x(p * m);
  return paper([...d.els, txt('cap', at(2, 9), `"${m}${u}ずつ、"24"組ためした例"`, { size: 13, bold: true, anchor: 'l' }), seg('ex', at(x, 40), at(x, y + 4), { pen: 'e', w: 2.2, dash: true }), txt('ext', at(Math.min(270, Math.max(60, x)), 29), `"見当" ${nMx(Math.round(p * m * 10) / 10, true)}"${u}"`, { pen: 'e', bold: true, size: 13.5 })], y + 38, `${m}${u}ずつ 24組ためしたときの、起こった回数のちらばり。${Math.round(p * m * 10) / 10} のまわりに集まっている`);
}
const whyNotSure = (p: number, w: Toss, r: string): Why => {
  const m = 10;
  return why(
    `${m}${w.n}で、いつも同じ結果になる？`,
    `ならない。確率 $${r}$ は「**たくさんくり返すと、その割合に近づく**」という意味。少ない${w.n}数では、ばらつく。`,
    [{ fig: setsFig(p, m, w), note: `点1つが、1組（$${m}$ ${w.n}）の結果。見当のまわりに集まるけれど、いつも同じではない` }],
    `「かならず○${w.n}」とは言い切らずに、「**およそ** ○${w.n}」と答えよう。`,
  );
};
/** 回数（人数）がふえるほど、1回の重みが小さくなる */
const whySettle = (w: Toss): Why =>
  why('なぜ、一定の値に近づくの？', `${w.n}数がふえるほど、**1${w.n}の結果の重みが小さくなる** から。`, [
    { lines: [eq(`"10${w.n}なら"`, '[1/10]=0.1', ':'), eq(`"100${w.n}なら"`, '[1/100]=0.01', ':'), eq(`"1000${w.n}なら"`, '[1/1000]=0.001', ':')], note: `あと1${w.n}ふえたとき、相対度数が動く大きさ。${w.n}数が多いと、たまたまの1${w.n}では、ほとんど動かない` },
  ]);

/* ================ 相対度数から、起こる回数を予想する ================ */

export function solveProb(p: Prob): KitSolution {
  const { w, n, h, m } = p,
    b = steps(),
    R = relOf(h, n),
    few = n < 100,
    r = Math.min(1, Math.max(0, h / n));
  const W = (rel: string, hot?: 'part'): Scene => wholeFig({ r, all: `${n}"${w.n}"`, part: `${h}"${w.n}"`, rel, rest: `${n - h}"${w.n}"`, hot });
  b.start([], { label: `${w.do[1]}結果`, goal: '起こりやすさを、1つの数で表す', desc: `${doT(w, S(n), 1)}ら、${evT(w, S(h))}`, fig: W('"?"') });
  b.group({
    label: '相対度数を求める',
    goal: `${allN(w)}のうち、どれだけ起こったかを求める`,
    desc: `相対度数 ＝ ${hitN(w)} ÷ ${allN(w)}。$${h}÷${n}${R.eq}${R.s}$`,
    quiz: choose('起こりやすさを表す式は、どれ？', `$${h}÷${n}$`, [
      h ? [`$${n}÷${h}$`, 'わる数と、わられる数が逆。全体の数でわるよ'] : null,
      n - h && h ? [`$${h}÷${n - h}$`, `$${n - h}$ は、そうでなかった${w.n}数だよ`] : null,
      [`$${n}-${h}$`, '差ではなく、全体をもとにした割合を求めよう'],
    ]),
  });
  b.step(calc0(`[#a{${h}}/${n}]`), { label: '全体の数でわる', desc: `$${n}$ ${w.n}のうちの $${h}$ ${w.n}`, fig: W('"?"', 'part'), why: why('なぜ、割合で表すの？', `${hitN(w)}だけでは、多いのか少ないのか分からない。**全体の数** とくらべて、はじめて起こりやすさが分かる。`, [{ lines: [eq(`"${n}${w.n}のうち${h}${w.n}"`, R.s, R.exact ? '=' : '≒'), eq(`"${n * 2}${w.n}のうち${h}${w.n}"`, relOf(h, n * 2).s, relOf(h, n * 2).exact ? '=' : '≒')], note: `同じ $${h}$ ${w.n}でも、全体が $2$ 倍なら、起こりやすさは半分になる` }]) });
  b.step(R.exact ? calc(`#a{${R.s}}`) : calc0(`≒#a{${R.s}}`), { label: 'わり算を計算する', desc: R.exact ? `相対度数は $${R.s}$` : `${R.why}。相対度数は、およそ $${R.s}$`, fig: W(R.s) });
  const wrongHalf = Math.abs(qnum(R.q) - 0.5) > 0.02;
  b.add(ctr(`"確率"≒#e{${R.s}}`), {
    label: '確率の見当をつける',
    goal: '相対度数を、起こりやすさの目安とみる',
    desc: few ? `起こりやすさの程度を表す数を **確率** という。$${n}$ ${w.n}では少なめなので、もっとくり返すと変わるかもしれない` : `たくさんくり返すと、相対度数は一定の値に近づく。その値が **確率**。ここでは、およそ $${R.s}$ とみる`,
    why: whySettle(w),
    quiz: choose(`「${w.ev[0]}」確率は、どう考えるとよい？`, `たくさん${w.do[1]}結果の、相対度数を使う`, [
      wrongHalf && [`「${w.ev[0]}」か「そうでない」かの $2$ 通りだから、$[1/2]$`, '2通りでも、同じくらい起こるとはかぎらないよ。結果の数を見よう'],
      [`1${w.n}だけ${w.do[2]}、起これば $1$`, `1${w.n}では、たまたまかもしれないよ`],
      [`${hitN(w)}の $${h}$ が、そのまま確率`, '確率は、全体を $1$ とみた割合だよ'],
    ]),
  });
  const est = qmul(R.q, Q(m)),
    E = nMx(est, true),
    g = nMx(qround(est, 0)),
    back = near(Q(qround(est, 0).n, m), 3);
  b.group({
    label: `${m}${w.n}のときを予想する`,
    goal: '全体の数に、確率をかける',
    desc: `$${m}×${R.s}=${E}$。およそ $${g}$ ${w.n}`,
    quiz: choose(`$${m}$ ${w.n}${w.do[0]}と、およそ何${w.n}？ 式は？`, `$${m}×${R.s}$`, [
      qnum(R.q) > 0 ? [`$${m}÷${R.s}$`, `計算すると、$${m}$ より大きくなってしまうよ`] : null,
      n !== m ? [`いつも $${h}$ ${w.n}`, `$${h}$ ${w.n}は、$${n}$ ${w.n}${w.do[1]}ときの結果だよ`] : null,
      m > h && [`$${m}-${h}$`, '差ではなく、割合を使って考えよう'],
    ]),
  });
  b.step(calc0(`${m}×#e{${R.s}}`), { label: '確率をかける', desc: `$${m}$ ${w.n}の、$${R.s}$ 倍が起こると予想する`, fig: wholeFig({ r, all: `${m}"${w.n}"`, part: '"?"', rel: R.s, pen: 'e' }), fresh: true, why: why('なぜ、かけ算で予想できるの？', '**全体の数 × 割合 ＝ その部分の数** だから。これからも、同じ割合で起こると考えて計算する。', [{ fig: wholeFig({ r, all: `${m}"${w.n}"`, part: `"約"${g}"${w.n}"`, rel: R.s, pen: 'e' }) }]) });
  b.step(calc(`#e{${E}}`), { label: '計算する', desc: est.d === 1 ? `およそ $${g}$ ${w.n}と予想できる` : `${w.n}数は整数なので、およそ $${g}$ ${w.n}と予想できる`, fig: wholeFig({ r, all: `${m}"${w.n}"`, part: `"約"${g}"${w.n}"`, rel: R.s, pen: 'e' }) });
  b.add([], {
    label: '予想の意味を考える',
    goal: '「かならず」なのか「およそ」なのか',
    desc: r > 0 && r < 1 ? `$${Math.min(m, 20)}$ ${w.n}ずつ何組もためすと、図のようにばらつく。予想なので、答えには「およそ」をつける` : `これまでの結果から考えた予想なので、答えには「およそ」をつける`,
    fig: setsFig(r, Math.min(m, 20), w),
    ms: 1300,
    why: whyNotSure(r, w, R.s),
    quiz: choose(`$${m}$ ${w.n}${w.do[0]}と、どうなる？`, `$${g}$ ${w.n}くらいになりやすい`, [
      [`かならず、ちょうど $${g}$ ${w.n}になる`, '確率は目安。じっさいには、少し多いことも少ないこともあるよ'],
      [`何${w.n}になるか、まったく見当がつかない`, '相対度数から、だいたいの見当はつけられるよ'],
    ]),
  });
  return b.done({
    answer: `相対度数は${R.exact ? ' ' : '約 '}$${R.s}$。$${m}$ ${w.n}では、およそ $${g}$ ${w.n}`,
    check: `$${g}÷${m}${back.eq}${back.s}$ で、もとの相対度数と${back.exact && qeq(Q(qround(est, 0).n, m), Q(h, n)) ? '同じ' : 'ほぼ同じ'}。${h === 0 ? '1度も起こらなかったけれど、これからも絶対に起こらないとは言い切れない。' : few ? `ただし、${w.do[1]}のは $${n}$ ${w.n}だけなので、見当は大まか。` : ''}`,
    doneGoal: `これからの${w.n}数を予想できた！`,
  });
}

/* ================ 回数をふやしていく ================ */

export function solveTrial(p: Trial): KitSolution {
  const { w, n, h } = p,
    b = steps(),
    k = n.length,
    R = n.map((x, i) => relOf(h[i], x, 3)),
    rs = R.map((r) => r.s),
    v = R.map((r) => qnum(r.q));
  const T = (m: number, hot?: number): Scene => trialTable(n, h, rs.map((r, i) => (i < m ? r : null)), { u: allN(w), hd: hitN(w), hot });
  const G = (o: Parameters<typeof trialFig>[2]): Scene => trialFig(n, v, { u: w.n, ...o });
  const last = R[k - 1],
    end = near(last.q, 2),
    prev = v[k - 2],
    small = Math.abs(v[k - 1] - prev) < 0.03,
    calm = small && n[k - 1] >= 200,
    /* はじめから、ほとんど動いていないとき */
    flat = Math.max(...v) - Math.min(...v) < 0.02;
  b.start([], { label: `${w.do[1]}結果の表`, goal: `${w.n}数をふやすと、割合がどうなるかを調べる`, desc: `${w.o}くり返し${w.do[1]}結果。$${n[k - 1]}$ ${w.n}までの、とちゅうの合計が書いてある`, fig: T(0) });
  const j = Math.min(1, k - 1);
  b.group({
    label: '相対度数を求める',
    goal: `それぞれの所で、起こった割合を求める`,
    desc: `${hitN(w)}を、そのときまでの${w.do[1]}${w.n}数でわる`,
    quiz: choose(`$${n[j]}$ ${w.n}のときの相対度数は、どの式？`, `$${h[j]}÷${n[j]}$`, [
      h[j] ? [`$${n[j]}÷${h[j]}$`, 'わる数と、わられる数が逆だよ'] : null,
      [`$${h[j]}÷${n[k - 1]}$`, `そのときまでの${w.n}数でわろう。$${n[k - 1]}$ は、最後の${w.n}数だよ`],
      j > 0 && h[j] !== h[j] - h[0] ? [`$${h[j] - h[0]}÷${n[j]}$`, 'はじめからの合計どうしで、わり算をするよ'] : null,
    ]),
  });
  n.forEach((x, i) =>
    b.step(calc0(`[#a{${h[i]}}/${x}]${R[i].eq}#c{${rs[i]}}`), {
      label: `${x}${w.n}のとき`,
      desc: `$${x}$ ${w.n}のうち $${h[i]}$ ${w.n}で、相対度数は $${rs[i]}$`,
      fig: T(i + 1, i),
      fresh: true,
      ...(i === 0 ? { why: why(`なぜ、${w.do[1]}${w.n}数でわるの？`, `${w.n}数がふえれば、${hitN(w)}もふえていく。**割合** にしないと、くらべられない。`, [{ lines: [eq(`"${n[0]}${w.n}のとき"`, `[${h[0]}/${n[0]}]${R[0].eq}${rs[0]}`, ':'), eq(`"${n[k - 1]}${w.n}のとき"`, `[${h[k - 1]}/${n[k - 1]}]${last.eq}${last.s}`, ':')], note: `${w.n}数は大きくちがうけれど、割合ならくらべられる` }]) } : {}),
    }),
  );
  const g0 = G({ upto: 0 }),
    g1 = G({ labels: rs });
  b.add([], {
    label: 'グラフに表す',
    goal: '相対度数の変わり方を、目で見る',
    desc: flat ? `この結果では、はじめから、ほとんど動いていない。いつも、こうなるとはかぎらない` : `${w.n}数が少ないうちは、大きく上下する。${calm ? 'ふえるほど、動きが小さくなる' : 'ふえるほど、動きは小さくなるかな？'}`,
    fig: g1,
    tween: oneByOne(g0, g1, n.map((_, i) => [`tl${i}`, `td${i}`, `tt${i}`]), 0.25),
    ms: Math.min(5000, 1200 + k * 520),
    quiz: flat
      ? undefined
      : choose(`${w.n}数が少ないとき、相対度数はどうなる？`, '大きく上がったり下がったりする', [
          ['いつも同じ値になる', `少ないと、たまたまの1${w.n}で大きく変わるよ`],
          ['だんだん $1$ に近づく', '表の相対度数を、左から順に見てみよう。$1$ に向かっているかな？'],
        ]),
    why: why(`少ない${w.n}数の結果を、そのまま信じていい？`, `$${n[0]}$ ${w.n}だけで決めるのは、早すぎる。少ないと、**たまたま** の結果が大きくひびく。`, [{ fig: G({ labels: rs, hot: 0, h: 180 }), note: `$${n[0]}$ ${w.n}の $${rs[0]}$ と、$${n[k - 1]}$ ${w.n}の $${last.s}$ をくらべてみよう` }]),
  });
  b.add([], {
    label: '近づいていく値を読む',
    goal: 'グラフが、どこに落ちつくかを見る',
    desc: calm ? `$${end.s}$ のあたりに落ちついてきた。${w.n}数をふやすほど、**一定の値** に近づく` : small ? `最後は $${end.s}$ のあたり。でも、$${n[k - 1]}$ ${w.n}では、まだ少ない。もっとふやすと、はっきりする` : `まだ動いているけれど、最後は $${end.s}$ のあたり。もっとふやすと、はっきりする`,
    fig: G({ labels: rs, goal: { v: v[k - 1], label: end.s } }),
    why: whySettle(w),
    quiz: choose(`${w.n}数を、もっとふやしていくと？`, `$${end.s}$ くらいの、一定の値に近づく`, [
      /* 落ちつく値が $1$ や $0$ のすぐ近くなら、「まちがい」とは言えないので出さない */
      v[k - 1] < 0.9 && ['$1$ に近づく', 'グラフは、上へ向かいつづけているかな？'],
      v[k - 1] > 0.1 && [`$0$ に近づく`, 'グラフは、下へ向かいつづけているかな？'],
      ['ずっと、大きく上下しつづける', `右へ行くほど、上下の動きはどうなっているかな？`],
    ]),
  });
  b.add(ctr(`"確率"≒#e{${end.s}}`), {
    label: '確率を見つもる',
    goal: `${w.n}数がいちばん多いときの値を使う`,
    desc: `起こりやすさの程度を表す数が **確率**。$${n[k - 1]}$ ${w.n}のときの $${last.s}$ から、およそ $${end.s}$ とみる`,
    why: Math.abs(v[k - 1] - 0.5) > 0.03 ? why('2通りなら、いつも 1/2 じゃないの？', `「${w.ev[0]}」か「そうでない」か。**2通りでも、同じくらい起こるとはかぎらない**。`, [{ fig: wholeFig({ r: v[k - 1], all: `${n[k - 1]}"${w.n}"`, part: `${h[k - 1]}"${w.n}"`, rel: last.s, rest: `${n[k - 1] - h[k - 1]}"${w.n}"`, restRel: near(Q(n[k - 1] - h[k - 1], n[k - 1]), 3).s, pen: 'c' }), note: `$${n[k - 1]}$ ${w.n}${w.do[1]}結果。半分ずつには、なっていない` }]) : why('確率は、どのくらい信じていいの？', '**たくさんくり返した結果** なら、よい目安になる。それでも「かならず」ではない。', [{ fig: G({ labels: rs, goal: { v: v[k - 1], label: end.s }, h: 180 }) }]),
    quiz: choose('確率の見当に使うのは、どの値？', `いちばん多い、$${n[k - 1]}$ ${w.n}のときの値`, [
      [`はじめの、$${n[0]}$ ${w.n}のときの値`, `${w.n}数が少ないと、たまたまの結果が大きくひびくよ`],
      Math.abs(v[k - 1] - 0.5) > 0.03 ? ['$2$ 通りだから $[1/2]$', '2通りでも、同じくらい起こるとはかぎらないよ。結果を見よう'] : null,
      ['相対度数が、いちばん大きいときの値', '大きいかどうかではなく、どの値に落ちつくかを見よう'],
    ]),
  });
  return b.done({
    answer: `${w.ev[0]}確率は、**およそ** $${end.s}$`,
    check: `$${n[k - 2]}$ ${w.n}のときは $${rs[k - 2]}$、$${n[k - 1]}$ ${w.n}のときは $${last.s}$。差は $${nMx(Math.round(Math.abs(v[k - 1] - prev) * 1000) / 1000, true)}$ ${calm ? 'で、ほとんど動かなくなっている。' : small ? `だけれど、$${n[k - 1]}$ ${w.n}では、まだ少ない。もっとふやして確かめよう。` : 'で、まだ動いている。もっとふやして確かめよう。'}`,
    doneGoal: '確率の見当がついた！',
  });
}

/* ================ どちらが起こりやすい？ ================ */

export function solveSel(p: Sel): KitSolution {
  const { w, a, b: bb } = p,
    b = steps(),
    nm = w.ab,
    [na, nb] = [nameT(nm[0]), nameT(nm[1])],
    X = [a, bb] as const,
    R = X.map(([n, h]) => relOf(h, n));
  const F = (same: boolean, rel: number, hot?: number): Scene => bandsFig(X.map(([n, h], i) => ({ name: nm[i], n, h, ...(i < rel ? { rel: R[i].s } : {}) })), { same, u: w.n, hot });
  const cr = a[1] * bb[0] - bb[1] * a[0],
    win = cr === 0 ? null : cr > 0 ? 0 : 1,
    moreH = a[1] === bb[1] ? null : a[1] > bb[1] ? 0 : 1,
    sameN = a[0] === bb[0];
  const W = win === null ? '' : win ? nb : na;
  /* 差がとても小さいとき（0.01 より小さい）は、「どちらが起こりやすい」と言い切らない */
  const gap = Math.abs(a[1] / a[0] - bb[1] / bb[0]),
    close = win !== null && gap < 0.01,
    gs = nMx(Math.max(0.001, Math.round(gap * 1000) / 1000), true);
  /* 同じ数にそろえて見せる。100 にそろえても差が見えないときは、1000 にそろえる */
  const per = Math.round((a[1] * 100) / a[0]) === Math.round((bb[1] * 100) / bb[0]) && win !== null ? 1000 : 100,
    [ea, eb] = X.map(([n, h]) => Math.round((h * per) / n));
  /* 「生まれた子が女の子」は、起こりやすさではなく、割合の大きさをくらべる問題 */
  const girl = w.v === 'girl',
    ez = girl ? '割合が大きい' : w.yo,
    es = girl ? '割合' : '起こりやすさ',
    /* 「キャップAを100回」「Aさんが100回」「A市で100人」 */
    by = girl ? 'で' : /さん$/.test(nm[0]) ? 'が' : 'を';
  b.start([], { label: `${w.do[1]}結果`, goal: `${w.yo}のは、どちらかを決める`, desc: `${na} は $${a[0]}$ ${w.n}のうち $${a[1]}$ ${w.n}、${nb} は $${bb[0]}$ ${w.n}のうち $${bb[1]}$ ${w.n}`, fig: F(false, 0) });
  b.add([], {
    label: `${hitN(w)}を見る`,
    goal: `${w.n}数だけで決めてよいかを考える`,
    desc: sameN ? `${allN(w)}が同じなので、${hitN(w)}でも、そのままくらべられる` : moreH === null ? `${hitN(w)}は同じ。でも、${allN(w)}がちがう` : `${hitN(w)}は ${moreH ? nb : na} のほうが多い。でも、${allN(w)}がちがう`,
    fig: F(false, 0, moreH ?? 0),
    why: why(`なぜ、${hitN(w)}だけではだめなの？`, `たくさん${w.do[1]}ほうが、${hitN(w)}も **多くなるのが自然** だから。`, [{ play: [F(false, 0), F(true, 2)], ms: 1700, note: `帯の長さは、${allN(w)}。同じ長さにそろえると、割合をくらべられる` }]),
    quiz: choose(`${hitN(w)}が多いほうが、${ez}？`, sameN ? `${allN(w)}が同じなら、そう言える` : `${allN(w)}がちがうので、それだけでは決められない`, [
      sameN ? [`いつも、割合にしないとくらべられない`, `${allN(w)}が同じときは、どうかな？`] : [`はい。${w.n}数が多いほうが${ez}`, `${allN(w)}を、見くらべてみよう`],
      [`${allN(w)}が少ないほうが、${ez}`, `${w.n}数の多い少ないだけでは、${es}は決まらないよ`],
    ]),
  });
  b.group({
    label: '相対度数を求める',
    goal: `それぞれ、${allN(w)}をもとにした割合を求める`,
    desc: `${na} は $${R[0].s}$、${nb} は $${R[1].s}$`,
    quiz: choose(`${nb} の相対度数は、どの式？`, `$${bb[1]}÷${bb[0]}$`, [
      !sameN && [`$${bb[1]}÷${a[0]}$`, `わるのは、${nb} の${allN(w)}だよ`],
      bb[1] ? [`$${bb[0]}÷${bb[1]}$`, 'わる数と、わられる数が逆だよ'] : null,
      [`$${bb[1]}÷${a[0] + bb[0]}$`, `2つを合わせずに、${nb} だけの割合を求めよう`],
    ]),
  });
  X.forEach(([n, h], i) => b.step(calc0(`[#${i ? 'b' : 'a'}{${h}}/${n}]${R[i].eq}#${i ? 'b' : 'a'}{${R[i].s}}`), { label: `${nm[i]}の相対度数`, desc: `$${n}$ ${w.n}のうち $${h}$ ${w.n}で、$${R[i].s}$`, fig: F(false, i + 1, i), fresh: true }));
  b.add(ctr(`#a{${R[0].s}}${win === null ? '=' : win ? '<' : '>'}#b{${R[1].s}}`), {
    label: '割合でくらべる',
    goal: '全体を同じ長さにそろえて、くらべる',
    desc: win === null ? `相対度数が同じ。${es}は、同じくらいとみてよい` : close ? `相対度数は ${W} のほうが少し大きい。でも、差は $${gs}$ だけ。${es}は、ほとんど同じとみてよい` : `${W} のほうが相対度数が大きい。だから、${W} のほうが${girl ? '、' : ''}${w.yo}と考えられる`,
    fig: F(true, 2, win ?? undefined),
    ms: 1700,
    fresh: true,
    why: why('相対度数が大きいと、何が言えるの？', girl ? '**同じ人数だけ調べたら、どちらに女の子が多いか** が分かる。' : `相対度数は、起こりやすさの目安。**同じ${w.n}数だけ${w.do[1]}ら、どちらが多く起こるか** が分かる。`, [{ lines: [eq(`"${nm[0]}${by}${per}${w.n}"`, `"約"${ea}"${w.n}"`, '→'), eq(`"${nm[1]}${by}${per}${w.n}"`, `"約"${eb}"${w.n}"`, '→')], note: `同じ $${per}$ ${w.n}にそろえてみた` }], girl ? '調べる人が変わると、割合も少し変わる。「**大きいと考えられる**」と書こう。' : '「かならずそうなる」とは言い切れない。「**起こりやすいと考えられる**」と書こう。'),
    quiz: close
      ? choose(`${ez}のは、どちら？`, 'ほとんど同じ', [
          [W, `差は $${gs}$ だけ。はっきりちがうと言えるくらいかな？`],
          [win ? na : nb, `${hitN(w)}ではなく、割合を見くらべよう`],
        ])
      : choose(`${ez}のは、どちら？`, win === null ? '同じくらい' : W, [
          win === null ? [na, '相対度数を、見くらべてみよう'] : [win ? na : nb, `${hitN(w)}ではなく、割合を見くらべよう`],
          win === null ? [nb, '相対度数を、見くらべてみよう'] : ['同じくらい', '2つの相対度数を、見くらべてみよう'],
        ]),
  });
  const few = Math.min(a[0], bb[0]) < 50;
  return b.done({
    answer: win === null ? `相対度数が同じ（$${R[0].s}$）なので、${es}は同じくらい` : close ? `**ほとんど同じ** とみてよい。相対度数の差は $${gs}$ だけ` : `**${W}** のほうが、${w.ev[0]}${girl ? '割合' : '確率'}が大きいと考えられる（$${R[win].s}>${R[win ? 0 : 1].s}$）`,
    check: `どちらも $${per}$ ${w.n}${w.do[1]}とすると、${na} は約 $${ea}$ ${w.n}、${nb} は約 $${eb}$ ${w.n}。${ea === eb ? '同じになる。' : close ? `差は $${per}$ ${w.n}のうち、約 $${Math.abs(ea - eb)}$ ${w.n}しかない。` : `${ea > eb ? na : nb} のほうが多い。`}${few ? `ただし、${allN(w)}が少ないので、もっとふやして確かめたい。` : ''}`,
    doneGoal: '割合で、くらべられた！',
  });
}

/* ================ 仕入れる数を予想する ================ */

/** 計算した数を、小数第1位までで書く。ただし、12.46 を「12.5」と書くと、四捨五入した「12」と合わないように見える。
 *  そういうときだけ、もう1けた書く */
function clear(q: Rat): Near {
  let d = 1,
    a = near(q, d);
  while (!a.exact && /\.50*$/.test(a.s) && d < 5) a = near(q, ++d);
  return a;
}

/** 割合どおりに分けて整数にし、合計が m になるように、はんぱの大きい順に1つずつ配る */
export function shareOut(f: readonly number[], N: number, m: number): number[] {
  const x = f.map((v) => (v * m) / N),
    lo = x.map((v) => Math.floor(v + 1e-9));
  let left = m - lo.reduce((a, b) => a + b, 0);
  const ord = x.map((v, i) => ({ i, d: v - lo[i] })).sort((a, b) => b.d - a.d || b.i - a.i);
  for (let j = 0; left > 0; j++, left--) lo[ord[j % ord.length].i]++;
  return lo;
}
export function solveStock(p: Stock): KitSolution {
  const { g, sz, dp, f, N, m } = p,
    b = steps(),
    k = sz.length,
    s = sz.map((q) => fm(q, dp)),
    top = f.indexOf(Math.max(...f)),
    /* 「ほかのサイズ」の例。いちばん多いサイズが、はじめに計算したサイズと同じなら、次のサイズにする */
    ot = top || 1;
  const R = f.map((x) => relOf(x, N)),
    est = f.map((x) => Q(x * m, N)),
    es = est.map(clear),
    rd = est.map((q) => qround(q, 0).n),
    sum = rd.reduce((a, x) => a + x, 0),
    out = shareOut(f, N, m),
    fix = sum !== m;
  const F = (o: Parameters<typeof stockFig>[4] = {}): Scene => stockFig(s, f, N, g.n, o);
  const rs = R.map((r) => r.s),
    cs = es.map((e) => e.s);
  b.start([], { label: 'これまでに売れた数', goal: 'サイズごとの仕入れる数を決める', desc: `いちばん売れたのは $${s[top]}$ cm で $${f[top]}$ ${g.n}。同じように売れると考えて、$${m}$ ${g.n}を分ける`, fig: sizeBars(s, f, g.n, { hot: [top] }) });
  b.add(sumLines(f.map((x, i) => (i === k - 1 ? `${x}=#a{${N}}` : S(x)))), {
    label: '売れた数の合計を求める',
    goal: '割合を出すために、全体の数を知る',
    desc: `ぜんぶで $${N}$ ${g.n}売れた`,
    fig: F(),
    quiz: choose(`$${m}$ ${g.n}を、どう分けるとよい？`, '売れた数の割合に合わせて分ける', [
      [`どのサイズも、同じ${g.n}数ずつにする`, 'よく売れるサイズは足りなくなり、あまり売れないサイズは残ってしまうよ'],
      ['売れたサイズの平均を求めて、そのサイズだけにする', 'ほかのサイズの人が、買えなくなってしまうよ'],
      [`いちばん売れた $${s[top]}$ cm だけにする`, 'ほかのサイズの人が、買えなくなってしまうよ'],
    ]),
    why: why('平均のサイズを仕入れれば、いいんじゃない？', `${g.v === 'hat' ? '頭' : g.v === 'glove' ? '手' : '足'}の大きさは、人によってちがう。平均のサイズだけでは、**ほとんどの人に合わない**。`, [{ fig: sizeBars(s, f, g.n, { hot: [top] }), note: '売れ方の **分布** を見て、多いサイズは多く、少ないサイズは少なく用意する' }]),
  });
  b.group({
    label: '相対度数を求める',
    goal: 'サイズごとに、全体のどれだけかを求める',
    desc: `売れた数を、合計の $${N}$ でわる`,
    quiz: choose(`$${s[top]}$ cm の相対度数は？`, `$${rs[top]}$`, [
      [`$${f[top]}$`, 'それは売れた数。割合にするには、全体の数でわろう'],
      [`$${near(Q(1, k), 2).s}$`, 'それは、どのサイズも同じ割合だと考えた数だよ'],
      k > 1 && [`$${rs[top ? top - 1 : 1]}$`, 'となりのサイズの割合だよ。表の行を、確かめよう'],
    ]),
  });
  b.step(calc0(`[#a{${f[0]}}/${N}]${R[0].eq}#c{${rs[0]}}`), { label: `${s[0]} cm の割合`, desc: `$${N}$ ${g.n}のうち $${f[0]}$ ${g.n}`, fig: F({ rel: rs.slice(0, 1), hot: [0] }), fresh: true });
  b.step(calc0(`[#a{${f[ot]}}/${N}]${R[ot].eq}#c{${rs[ot]}}`), { label: 'ほかのサイズの割合', desc: `同じように、どのサイズも $${N}$ でわる。${ot === top ? 'いちばん多い ' : ''}$${s[ot]}$ cm は $${rs[ot]}$`, fig: F({ rel: rs, hot: [ot] }), fresh: true, ms: 1400 });
  b.group({
    label: '仕入れる数を計算する',
    goal: `これからの ${m}${g.n}を、同じ割合で分ける`,
    desc: `仕入れる全体の数 × 相対度数`,
    quiz: choose(`$${s[top]}$ cm は、どの式で求める？`, `$${m}×${rs[top]}$`, [
      [`$${f[top]}×${rs[top]}$`, `分けたいのは、これから仕入れる $${m}$ ${g.n}だよ`],
      [`$${m}÷${rs[top]}$`, `計算すると、$${m}$ より多くなってしまうよ`],
      m !== N && [`$${f[top]}$ ${g.n}のまま`, `$${f[top]}$ ${g.n}は、$${N}$ ${g.n}売れたときの数だよ`],
    ]),
  });
  b.step(calc0(`${m}×[#a{${f[0]}}/${N}]${es[0].eq}#b{${cs[0]}}`), { label: `${s[0]} cm の数`, desc: `$${m}$ ${g.n}の $${rs[0]}$ にあたる数`, fig: F({ rel: rs, calc: cs.slice(0, 1), hot: [0] }), fresh: true, why: why('これまでの割合を、これからに使っていいの？', '売れ方が大きく変わらなければ、**これまでの相対度数が、これからの確率の目安** になる。', [{ fig: wholeFig({ r: f[top] / N, all: `${m}"${g.n}"`, part: `"約"${out[top]}"${g.n}"`, rel: rs[top], pen: 'b' }), note: `$${s[top]}$ cm は、全体の $${rs[top]}$ にあたる` }], 'あくまで予想。**かならずこのとおりに売れる、とは言い切れない**。') });
  b.step(calc0(`${m}×[#a{${f[ot]}}/${N}]${es[ot].eq}#b{${cs[ot]}}`), { label: 'ほかのサイズの数', desc: `どのサイズも、同じように計算する。$${s[ot]}$ cm は $${cs[ot]}$`, fig: F({ rel: rs, calc: cs, hot: [ot] }), fresh: true, ms: 1400 });
  b.add(sumLines(rd.map((x, i) => (i === k - 1 ? `${x}=#e{${sum}}` : S(x)))), {
    label: '整数にして合計を見る',
    goal: `${g.n}数は整数なので、四捨五入して確かめる`,
    desc: fix ? `四捨五入してたすと $${sum}$ ${g.n}。$${m}$ ${g.n}と、$${Math.abs(sum - m)}$ ${g.n}ずれている` : `四捨五入してたすと、ちょうど $${m}$ ${g.n}になった`,
    fig: F({ rel: rs, calc: cs, buy: rd.map(S), tot: { buy: S(sum) } }),
    fresh: true,
    quiz: fix
      ? choose('合計がずれたら、どうする？', `合計が $${m}$ ${g.n}になるように、少し直す`, [
          [`$${sum}$ ${g.n}のまま仕入れる`, `仕入れるのは、ぜんぶで $${m}$ ${g.n}だよ`],
          ['はじめから、計算をやりなおす', 'まちがいではないよ。四捨五入で、少しずれただけ'],
        ])
      : [],
    why: why('なぜ、合計を確かめるの？', '四捨五入すると、少しずつふえたり減ったりして、**合計がずれることがある** から。', [{ lines: sumLines(cs), note: `四捨五入する前の数をたすと、$${m}$ になる` }]),
  });
  const chg = out.map((x, i) => ({ i, d: x - rd[i] })).filter((x) => x.d !== 0);
  if (fix)
    b.add(sumLines(out.map((x, i) => (i === k - 1 ? `${x}=#e{${m}}` : S(x)))), {
      label: '合計が合うように直す',
      goal: `全部で ${m}${g.n}になるようにする`,
      desc:
        chg.length === 1
          ? `$${s[chg[0].i]}$ cm は、$${cs[chg[0].i]}$ を $${rd[chg[0].i]}$ にしていた。${Math.abs(chg[0].d)}${g.n}${chg[0].d > 0 ? 'ふやして' : '減らして'}、$${out[chg[0].i]}$ ${g.n}にする`
          : `${chg.map(({ i, d }) => `$${s[i]}$ cm を $${Math.abs(d)}$ ${g.n}${d > 0 ? 'ふやす' : '減らす'}`).join('、')}。四捨五入で大きく動いたサイズから直す`,
      fig: F({ rel: rs, calc: cs, buy: out.map(S), hot: chg.map((x) => x.i), tot: { buy: S(m) } }),
      fresh: true,
    });
  return b.done({
    answer: `$${s[0]}$ cm から順に、${out.map((x) => `$${x}$`).join('、')}（${g.n}）`,
    check: `合計は $${sumT(out.map(S), 10)}=${m}$ ${g.n}。あくまで予想なので、売れ方を見ながら、あとで見なおす。`,
    doneGoal: '仕入れる数が決まった！',
  });
}

/* ================ 降水確率 ================ */

export function solveRain(p: Rain): KitSolution {
  const { n, h, to } = p,
    b = steps(),
    pc = qmul(Q(h, n), Q(100)),
    ten = qround(Q(h * 10, n), 0).n * 10,
    just = qeq(pc, Q(ten)),
    r = h / n,
    t = S(ten);
  /* 0.6496 を「0.65」と書くと、65％ → 60％ になって、四捨五入が合わないように見える。そういうときだけ、もっと下の位まで書く */
  let dp = n >= 1000 ? 3 : 2,
    R = relOf(h, n, dp);
  while (!R.exact && /^\d\.\d50*$/.test(R.s) && dp < 6) R = relOf(h, n, ++dp);
  /** ％で書いた割合 */
  const ps = nMx(qmul(R.exact ? Q(h, n) : R.q, Q(100)), true);
  /* ％で書くときは、いちばん下の「全体」も 100％ と書く */
  const W = (rel: string, hot?: 'part'): Scene => wholeFig({ r, all: `${n}"日"`, part: `${h}"日"`, rel, rest: `${n - h}"日"`, hot, ...(/％$/.test(rel) ? { one: '"全体"=100"％"' } : {}) });
  b.start([], { label: 'これまでの記録', goal: '過去の記録から、雨のふりやすさを数で表す', desc: `今日と似た天気の日は、これまでに $${n}$ 日あった。そのうち、雨がふったのは $${h}$ 日`, fig: W('"?"') });
  b.group({
    label: '雨の日の割合を求める',
    goal: '雨の日が、全体のどれだけかを求める',
    desc: `$${h}÷${n}${R.eq}${R.s}$。％で表すと $${ps}$ ％`,
    quiz: choose('雨のふりやすさを表す式は？', `$${h}÷${n}$`, [
      h ? [`$${n}÷${h}$`, 'わる数と、わられる数が逆だよ'] : null,
      h && n - h ? [`$${h}÷${n - h}$`, `$${n - h}$ 日は、雨がふらなかった日。わるのは、全体の日数だよ`] : null,
      [`$${n}-${h}$`, '差ではなく、割合を求めよう'],
    ]),
  });
  b.step(calc0(`[#a{${h}}/${n}]${R.eq}#a{${R.s}}`), { label: '全体の日数でわる', desc: `似た天気の日 $${n}$ 日を $1$ とみると、雨の日は $${R.s}$`, fig: W(R.s, 'part'), why: why('昔の記録で、なぜ今日のことが分かるの？', 'これまで **似た天気のときに、どれくらい雨がふったか** が、今日の雨のふりやすさの目安になる。', [{ fig: W(R.s), note: '相対度数を、確率の目安として使っている' }]) });
  b.step(calc0(`#a{${R.s}}×100=#a{${ps}}'％'`), { label: '％になおす', desc: `$1$ を $100$ ％とみるので、$100$ をかける`, fig: W(`${ps}％`), fresh: true });
  if (!just)
    b.add(calc0(`${ps}→#e{${t}}'％'`), {
      label: '10％きざみにする',
      goal: '天気予報で使う形になおす',
      desc: `天気予報の降水確率は、$10$ ％きざみで発表される。一の位を四捨五入して、$${t}$ ％にする`,
      fig: W(`${t}％`),
      fresh: true,
    });
  b.add(ctr(`"降水確率"=#e{${t}}'％'`), {
    label: '意味を考える',
    goal: `「降水確率 ${t}％」が表すことを、言葉にする`,
    desc: `似た天気の日が $100$ 日あったら、そのうち **およそ** $${t}$ 日は雨がふる、という意味`,
    fig: daysFig(ten / 100, { mixed: true }),
    ms: 1500,
    fresh: true,
    why: why(`「${t}％」は、何の割合？`, '**日数** の割合。時間の長さや、雨の強さ、ふる場所の広さではない。', [{ play: [daysFig(ten / 100, { mixed: true }), daysFig(ten / 100, { mixed: false, label: true })], ms: 1700, note: `ます1つが1日。色のついた $${t}$ 日が、雨の日。どの日が雨になるかまでは、分からない` }], ten === 0 ? '$0$ ％は「$5$ ％より小さい」という意味。絶対にふらない、ではない。' : ten === 100 ? '$100$ ％でも、「一日じゅう強くふる」という意味ではない。' : `$${t}$ ％だから「強い雨」、という意味でもない。`),
    quiz: choose(`「降水確率 $${t}$ ％」の意味は？`, `似た天気の日が $100$ 日あると、約 $${t}$ 日で雨がふる`, [
      [`1日のうち、$${t}$ ％の時間、雨がふる`, '時間の長さの割合ではないよ。何を数えて求めたか、思い出そう'],
      [`ふだんの $${t}$ ％の強さで、雨がふる`, '強さは、数えていないよ。何を数えて求めたか、思い出そう'],
      [`その町の $${t}$ ％の場所で、雨がふる`, '場所の広さは、数えていないよ。何を数えて求めたか、思い出そう'],
    ]),
  });
  const meaning = `似た天気の日が $100$ 日あったら、およそ $${t}$ 日は雨がふる、という意味`;
  if (to === 'mean')
    return b.done({
      answer: `降水確率は $${t}$ ％。${meaning}`,
      check: `$${n}$ 日の $${t}$ ％は、$${n}×${nMx(Q(ten, 100), true)}=${nMx(Q(n * ten, 100), true)}$。じっさいに雨がふった $${h}$ 日${just ? 'と同じになる' : 'と、だいたい同じ'}。`,
      doneGoal: '降水確率の意味が分かった！',
    });
  const dry = 100 - ten,
    more = ten > 50 ? 'wet' : ten < 50 ? 'dry' : 'half';
  b.add([eq('"雨がふる"', `#a{${t}}'％'`, ':'), eq('"雨がふらない"', `${dry}'％'`, ':')], {
    label: 'ふらないほうも考える',
    goal: '両方の割合を、見くらべる',
    desc: more === 'wet' ? 'ふる日のほうが多い。かさがあると安心' : more === 'dry' ? (ten ? 'ふらない日のほうが多い。でも、ふる日も無いわけではない' : 'ほとんどの日は、ふらない') : 'ふる日と、ふらない日が、半分ずつ',
    fig: daysFig(ten / 100, { mixed: false, label: true }),
    ms: 1700,
    fresh: true,
    quiz: choose(`雨が **ふらない** 確率は、およそ何％？`, `$${dry}$ ％`, [
      [`$${t}$ ％`, 'それは、ふるほうの割合だよ'],
      dry !== 50 && ten !== 50 ? ['いつも $50$ ％', 'ふるか、ふらないかの $2$ 通りでも、半分ずつとはかぎらないよ'] : null,
      ['$0$ ％', '全体の $100$ ％から、ふるほうをひいてみよう'],
    ]),
  });
  b.add([], {
    label: 'かさを持つか決める',
    goal: '確率と、こまることの大きさで決める',
    desc: more === 'wet' ? `$${t}$ ％なら、かさを持っていくのがよさそう。ただし、かならずふるとは言い切れない` : more === 'dry' ? (ten <= 20 ? `$${t}$ ％なら、雨はふりにくい。かさは、持っていかなくてもよさそう` : `$${t}$ ％なら、ふらないことのほうが多い。ぬれるとこまる日なら、小さなかさを持つと安心`) : '半々なので、ぬれるとこまるかどうかで決める',
    fig: daysFig(ten / 100, { mixed: true }),
    ms: 1300,
    why: why('決まった正解は、あるの？', '無い。確率は **目安**。「もしふったら、どれくらいこまるか」も合わせて、自分で決める。', [{ text: `例：「降水確率が $${t}$ ％で、${ten > 50 ? 'ふる日のほうが多い' : ten < 50 ? 'ふらない日のほうが多い' : 'ふる日と、ふらない日が同じくらいだ'}から、${ten >= 50 ? 'かさを持っていく' : ten > 20 ? '長いかさは持たず、折りたたみのかさにする' : 'かさは持っていかない'}」` }, { text: '「何となく」ではなく、**数を根拠に** して説明するのが大事。' }]),
    quiz: choose('正しい言い方は、どれ？', ten === 0 || ten === 100 ? '確率は目安なので、ちがう結果になることもある' : `${ten >= 50 ? 'ふりやすい' : 'ふりにくい'}けれど、${ten >= 50 ? 'ふらない' : 'ふる'}こともある`, [
      [`$${t}$ ％だから、${ten >= 50 ? 'かならず雨がふる' : '雨は絶対にふらない'}`, '確率は目安。「かならず」「絶対に」とは言い切れないよ'],
      ['確率を見ても、何も分からない', 'どちらが起こりやすいかの、目安にはなるよ'],
    ]),
  });
  return b.done({
    answer: `降水確率は $${t}$ ％。${more === 'wet' ? 'ふる日のほうが多いので、かさを持っていくのがよさそう' : more === 'dry' ? (ten <= 20 ? '雨はふりにくいので、かさは持っていかなくてもよさそう' : 'ふらない日のほうが多い。ぬれるとこまるなら、小さなかさを持っていく') : 'ふる・ふらないが半々。ぬれるとこまるなら、かさを持っていく'}`,
    check:
      h === n
        ? `似た天気の $${n}$ 日は、ぜんぶ雨がふった。それでも確率は目安なので、かならずふるとは言い切れない。`
        : h === 0
          ? `似た天気の $${n}$ 日は、1日も雨がふらなかった。それでも、絶対にふらないとは言い切れない。`
          : more === 'wet'
            ? `似た天気の $${n}$ 日のうち、雨がふらなかった日も $${n - h}$ 日ある。かならずふる、とは言い切れない。`
            : more === 'dry'
              ? `似た天気の $${n}$ 日のうち、雨がふった日も $${h}$ 日ある。ふるかもしれないことも、わすれずに。`
              : `似た天気の $${n}$ 日のうち、ふった日は $${h}$ 日、ふらなかった日は $${n - h}$ 日。どちらになっても、おかしくない。`,
    doneGoal: '確率を使って、決められた！',
  });
}
