/* 身のまわりの場面を、式にする。
 *   ctx … 場面を式に表して、反比例かどうかと比例定数を答える
 *         （減っていくけれど反比例ではない場面＝和が一定・残り、と、比例の場面もまざる）
 * 図は「表の列の真下に、よこ x・たて y の長方形」。反比例のときだけ、どの長方形も同じ広さになる。
 * 変域のある場面（ctxr）も、ここの場面を使う（range.ts）。 */
import { Q, qdiv, qmul, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import type { Scene } from '../../figure/scene.ts';
import { steps, why } from '../../kit/build.ts';
import { ctr, eq, say } from '../../kit/line.ts';
import type { Why } from '../../kit/theme.ts';
import { rNum, rOpt, vals } from '../../kit/vals.ts';
import { chooseVal } from '../../kit/value.ts';
import { nMx, qnum } from '../../math/num.ts';
import { alt, Boxes, flat, formQuiz, hop, inv, invMx, invPen, listJa, morphPlay, nOf, whyConst, whyForm, whyHalf, whyNotSum, type Hop, type Inv, type Mod } from './core.ts';

export interface Place {
  v: string;
  t: string;
  kind: 'inv' | 'sum' | 'prop';
  /** 場面の文（n は □ に入る数） */
  say: (n: string) => string;
  X: string;
  Y: string;
  ux: string;
  uy: string;
  /** ことばの式（右辺）と、数を入れた式（右辺） */
  words: string;
  put: (n: string) => string;
  /** x のときの計算 */
  one: (n: string, x: string) => string;
  /** 比例定数（inv）・和（sum）・1あたり（prop） */
  a: (n: Rat) => Rat;
  /** 比例定数が何を表すか */
  mean: string;
  /** 表に入れる x の候補。どの y もきりのよい数になるものを、前からえらぶ */
  xs: number[][];
  lim: { min: number; max: number; int?: boolean };
  /** その場面に合わない x、合わない y（人数や個数は整数） */
  whole?: boolean;
}
const self = (n: Rat): Rat => n;
const SMALL = [[1, 2, 3, 6], [1, 2, 3, 4], [1, 2, 4, 8], [2, 4, 6, 8], [1, 2, 5, 10], [2, 4, 5, 10], [1, 2, 4, 5], [1, 2, 3, 5]];
export const PLACES: Place[] = [
  { v: 'rect', t: '面積 □ cm² の長方形の、たてとよこ', kind: 'inv', say: (n) => `面積が $${n}'cm'^2$ の長方形の、よこの長さを $x$ cm、たての長さを $y$ cm とする。`, X: 'よこ', Y: 'たて', ux: 'cm', uy: 'cm', words: '"面積"÷"よこ"', put: (n) => `#d{${n}}÷#b{x}`, one: (n, x) => `${n}÷${x}`, a: self, mean: '面積', xs: SMALL, lim: { min: 1, max: 500 } },
  { v: 'dist', t: '□ km を、時速 x km で進む', kind: 'inv', say: (n) => `$${n}$ km の道のりを、時速 $x$ km で進むときにかかる時間を $y$ 時間とする。`, X: '速さ', Y: 'かかる時間', ux: '時速 km', uy: '時間', words: '"道のり"÷"速さ"', put: (n) => `#d{${n}}÷#b{x}`, one: (n, x) => `${n}÷${x}`, a: self, mean: '道のり', xs: [[10, 20, 30, 40], [20, 40, 60, 80], [10, 20, 40, 80], [3, 6, 9, 12], [2, 4, 6, 12], [4, 8, 12, 16], [2, 4, 6, 8], [5, 10, 15, 20], [10, 20, 50, 100], [1, 2, 3, 4]], lim: { min: 1, max: 1000 } },
  /* 教科書では、分速と m の問題のほうが多い。km とは数の大きさがちがうので、別の場面にする */
  { v: 'walk', t: '□ m を、分速 x m で進む', kind: 'inv', say: (n) => `$${n}$ m の道のりを、分速 $x$ m で進むときにかかる時間を $y$ 分とする。`, X: '速さ', Y: 'かかる時間', ux: '分速 m', uy: '分', words: '"道のり"÷"速さ"', put: (n) => `#d{${n}}÷#b{x}`, one: (n, x) => `${n}÷${x}`, a: self, mean: '道のり', xs: [[50, 100, 150, 200], [40, 80, 120, 160], [60, 120, 180, 240], [30, 60, 90, 120], [20, 40, 60, 80], [50, 100, 200, 250], [40, 80, 160, 200], [25, 50, 75, 100], [20, 40, 80, 100], [10, 20, 30, 40], [10, 20, 40, 50]], lim: { min: 100, max: 5000 } },
  { v: 'tank', t: '□ L の水そうに、毎分 x L 入れる', kind: 'inv', say: (n) => `$${n}$ L 入る空の水そうに、毎分 $x$ L ずつ水を入れるとき、いっぱいになるまでの時間を $y$ 分とする。`, X: '1分間に入れる量', Y: 'かかる時間', ux: 'L', uy: '分', words: '"全部の量"÷"1分間の量"', put: (n) => `#d{${n}}÷#b{x}`, one: (n, x) => `${n}÷${x}`, a: self, mean: '水そうに入る全部の量', xs: [[2, 4, 6, 12], [2, 4, 6, 8], [2, 4, 8, 16], [5, 10, 15, 20], [1, 2, 3, 6], ...SMALL], lim: { min: 1, max: 1000 } },
  { v: 'share', t: '□ 個のあめを、x 人で等しく分ける', kind: 'inv', say: (n) => `$${n}$ 個のあめを $x$ 人で等しく分けるときの、1人分を $y$ 個とする。`, X: '人数', Y: '1人分', ux: '人', uy: '個', words: '"全部の個数"÷"人数"', put: (n) => `#d{${n}}÷#b{x}`, one: (n, x) => `${n}÷${x}`, a: self, mean: '全部の個数', xs: [[2, 4, 6, 12], [2, 3, 4, 6], ...SMALL, [2, 4, 8, 16]], lim: { min: 6, max: 360, int: true }, whole: true },
  { v: 'tape', t: '□ cm のリボンを、x 等分する', kind: 'inv', say: (n) => `$${n}$ cm のリボンを $x$ 等分したときの、1本の長さを $y$ cm とする。`, X: '分ける数', Y: '1本の長さ', ux: '本', uy: 'cm', words: '"全体の長さ"÷"分ける数"', put: (n) => `#d{${n}}÷#b{x}`, one: (n, x) => `${n}÷${x}`, a: self, mean: 'リボン全体の長さ', xs: [[2, 4, 6, 8], [2, 3, 4, 6], [2, 4, 5, 10], ...SMALL], lim: { min: 1, max: 1000 } },
  { v: 'tri', t: '面積 □ cm² の三角形の、底辺と高さ', kind: 'inv', say: (n) => `面積が $${n}'cm'^2$ の三角形の、底辺を $x$ cm、高さを $y$ cm とする。`, X: '底辺', Y: '高さ', ux: 'cm', uy: 'cm', words: '"面積"×2÷"底辺"', put: (n) => `#d{${n}×2}÷#b{x}`, one: (n, x) => `${n}×2÷${x}`, a: (n) => qmul(n, Q(2)), mean: '面積の2倍', xs: [[2, 4, 6, 12], ...SMALL], lim: { min: 1, max: 300 } },
  { v: 'peri', t: 'まわりが □ cm の長方形の、たてとよこ', kind: 'sum', say: (n) => `まわりの長さが $${n}$ cm の長方形の、よこの長さを $x$ cm、たての長さを $y$ cm とする。`, X: 'よこ', Y: 'たて', ux: 'cm', uy: 'cm', words: '"まわりの半分"-"よこ"', put: (n) => `${n}÷2-#b{x}`, one: (n, x) => `${n}÷2-${x}`, a: (n) => qmul(n, Q(1, 2)), mean: '', xs: [[1, 2, 3, 6], [1, 2, 3, 4]], lim: { min: 14, max: 400 } },
  { v: 'book', t: '□ ページの本を、x ページ読んだ残り', kind: 'sum', say: (n) => `$${n}$ ページの本を $x$ ページ読んだときの、残りを $y$ ページとする。`, X: '読んだページ数', Y: '残りのページ数', ux: 'ページ', uy: 'ページ', words: '"全体"-"読んだページ数"', put: (n) => `${n}-#b{x}`, one: (n, x) => `${n}-${x}`, a: self, mean: '', xs: [[20, 40, 60, 80], [10, 20, 30, 40]], lim: { min: 50, max: 600, int: true }, whole: true },
  { v: 'pen', t: '1本 □ 円のペンを、x 本買う', kind: 'prop', say: (n) => `1本 $${n}$ 円のペンを $x$ 本買うときの代金を $y$ 円とする。`, X: '本数', Y: '代金', ux: '本', uy: '円', words: '"1本のねだん"×"本数"', put: (n) => `${n}×#b{x}`, one: (n, x) => `${n}×${x}`, a: self, mean: '', xs: [[1, 2, 3, 4]], lim: { min: 1, max: 2000, int: true }, whole: true },
];
export const placeOf = (v: string): Place => PLACES.find((p) => p.v === v)!;

export interface Ctx {
  k: 'ctx';
  pl: Place;
  n: Rat;
  dec: boolean;
}
const valOf = (p: Ctx, x: Rat): Rat => (p.pl.kind === 'inv' ? qdiv(p.pl.a(p.n), x) : p.pl.kind === 'sum' ? qsub(p.pl.a(p.n), x) : qmul(p.n, x));
/** 表に入れる x：y がぜんぶ整数になる組 → 分母が小さい組 → はじめの組 */
function xsOf(p: Ctx): Rat[] {
  const all = p.pl.xs.map((c) => c.map((x) => Q(x))),
    good = (d: number) => (c: Rat[]): boolean => c.every((x) => valOf(p, x).n > 0 && valOf(p, x).d <= d);
  return all.find(good(1)) ?? all.find(good(2)) ?? all.find(good(5)) ?? all.find((c) => c.every((x) => valOf(p, x).n > 0)) ?? all[0];
}
const formOf = (p: Ctx): string => {
  const a = nMx(p.pl.a(p.n), p.dec);
  return p.pl.kind === 'inv' ? invMx(lOf(p)) : p.pl.kind === 'sum' ? `${a}-x` : `${a}x`;
};
export const lOf = (p: { pl: Place; n: Rat; dec: boolean }): Inv => inv(p.pl.a(p.n), p.dec);

/** 表の矢印：x が 2倍・3倍（3倍の列が無ければ 2倍だけ）のとき、y が何倍か */
export function hopsOf(xs: readonly Rat[], ys: readonly Rat[], good: boolean): Hop[] {
  const at = (k: number): number => xs.findIndex((x) => qnum(x) === qnum(xs[0]) * k);
  const i2 = at(2),
    i3 = at(3) > 0 ? at(3) : at(4),
    k3 = at(3) > 0 ? 3 : 4;
  const ratio = (i: number): string => `×${nMx(qdiv(ys[i], ys[0]))}`;
  const out: Hop[] = [];
  if (i2 > 0) out.push(hop('x', 0, i2, '×2'), hop('y', 0, i2, good ? ratio(i2) : '"半分でない"', good ? {} : { pen: 'e' }));
  if (i3 > 0 && good) out.push(hop('x', 0, i3, `×${k3}`, { lift: 2 }), hop('y', 0, i3, ratio(i3), { lift: 2 }));
  return out;
}
/** x が何倍・y が何倍かの言葉（2倍、3倍／2倍、4倍） */
export function timesOf(xs: readonly Rat[]): number[] {
  return [2, 3, 4].filter((k) => xs.some((x) => qnum(x) === qnum(xs[0]) * k)).slice(0, 2);
}

function solveCtx(p: Ctx): ReturnType<Mod<Ctx>['solve']> {
  const { pl, n, dec } = p,
    b = steps(),
    yes = pl.kind === 'inv',
    l = yes ? lOf(p) : null;
  const N = (q: Rat): string => nOf({ dec }, q),
    ns = N(n);
  const xs = xsOf(p),
    ys = xs.map((x) => valOf(p, x)),
    prods = xs.map((x, i) => qmul(x, ys[i]));
  const all = [0, 1, 2, 3],
    bad = yes ? [] : all;
  const T = new Boxes({ xs, ys, dec, hops: 2, tall: yes, prod: true });
  const [k1, k2] = timesOf(xs);
  b.start([say(`$#b{x}$ … #b{${pl.X}（${pl.ux}）}`), say(`$#c{y}$ … #c{${pl.Y}（${pl.uy}）}`)], {
    label: '2つの量を見つける',
    goal: '$y$ を $x$ の式で表し、反比例かどうかを決める',
    desc: '何が $x$ で、何が $y$ かを、はじめにはっきりさせる',
    fig: T.scene({ y: 'none', alt: `x が ${xs.map((x) => alt(N(x))).join('、')} の表。y は空らん` }),
  });
  b.group({
    label: '表をつくる',
    goal: '$x$ に数を入れて、$y$ を求めてみる',
    desc: `$x=${N(xs[0])}$ のとき $y=${N(ys[0])}$、$x=${N(xs[1])}$ のとき $y=${N(ys[1])}$`,
    quiz: chooseVal(`$x=${N(xs[1])}$ のとき、$y$ の値は？`, `$y=${N(ys[1])}$`, [
      [`$y=${N(ys[0])}$`, `それは $x=${N(xs[0])}$ のとき。$x$ は $${N(xs[1])}$ だよ`],
      yes && [`$y=${N(qmul(ys[0], Q(2)))}$`, `$x$ が増えると、「${pl.Y}」は大きくなるかな。小さくなるかな`],
      pl.v === 'tri' && [`$y=${N(qdiv(n, xs[1]))}$`, '三角形の面積は「底辺×高さ÷2」。面積を2倍してから、わろう'],
      pl.v === 'peri' && [`$y=${N(qsub(n, xs[1]))}$`, 'まわりの長さには、たてもよこも2つずつあるよ。まず半分にしよう'],
      pl.kind === 'sum' && [`$y=${N(qdiv(ys[0], Q(2)))}$`, `$x=${N(xs[0])}$ のときの半分にしていないかな。場面のとおりに計算しよう`],
      [`$y=${N(ys[2])}$`, `それは $x=${N(xs[2])}$ のときだよ`],
    ]),
  });
  b.step(ctr(`${pl.one(ns, `#b{${N(xs[0])}}`)}=#c{${N(ys[0])}}`), {
    label: 'はじめの列',
    desc: `$x=${N(xs[0])}$ のときの${pl.Y}を求める。下に、よこ $${N(xs[0])}$、たて $${N(ys[0])}$ の長方形をかく`,
    fig: T.scene({ y: [0], pick: { 0: 'c' }, alt: `x＝${alt(N(xs[0]))} のとき y＝${alt(N(ys[0]))}` }),
    fresh: true,
  });
  b.step([1, 2, 3].map((i) => ctr(`${pl.one(ns, `#b{${N(xs[i])}}`)}=#c{${N(ys[i])}}`)), { label: '残りの列', desc: `$x$ が ${listJa([1, 2, 3].map((i) => N(xs[i])))} のときも、同じように求める`, fig: T.scene({ y: 'all', alt: `y は ${ys.map((y) => alt(N(y))).join('、')}` }), fresh: true });
  const half = `$[1/${k1}]$ 倍${k2 ? `、$[1/${k2}]$ 倍` : ''}`,
    twice = `${k1}倍${k2 ? `、${k2}倍` : ''}`;
  b.add(say(yes ? `$x$ が${twice} → $y$ は **${half}**` : pl.kind === 'sum' ? '$x$ が2倍でも、$y$ は**半分にならない**' : '$x$ が2倍、3倍 → $y$ も **2倍、3倍**'), {
    label: '何倍になったかを見る',
    goal: `$x$ が${twice}のとき、$y$ がどうなるかを見る`,
    desc: yes ? `$x$ が ${k1}倍のとき、$y$ は $[1/${k1}]$ 倍${k2 ? `。${k2}倍のときは、$[1/${k2}]$ 倍` : ''}。**逆数**の倍になっている` : pl.kind === 'sum' ? '$y$ は減っているけれど、$x$ が2倍のとき、ちょうど半分にはなっていない' : '$y$ は、$x$ と同じ「何倍」で増えている',
    fig: T.scene({ y: 'all', hops: pl.kind === 'prop' ? [hop('x', 0, 1, '×2'), hop('x', 0, 2, '×3', { lift: 2 }), hop('y', 0, 1, '×2', { pen: 'e' }), hop('y', 0, 2, '×3', { lift: 2, pen: 'e' })] : hopsOf(xs, ys, yes), alt: yes ? `x が${twice}になると、y はその逆数倍になる` : pl.kind === 'sum' ? 'x が2倍になっても、y は半分にならない' : 'x が2倍、3倍になると、y も2倍、3倍' }),
    fresh: true,
    why: yes ? whyHalf(l!, { shy: true }) : pl.kind === 'sum' ? whyNotSum() : whyProp(),
    quiz: chooseVal('$x$ が2倍になると、$y$ は？', yes ? '$[1/2]$ 倍（半分）になる' : pl.kind === 'sum' ? '減るけれど、半分にはならない' : '2倍になる', [
      yes && ['2倍になる', `$${N(ys[0])}$ と $${N(ys[1])}$ をくらべよう。増えたかな、減ったかな`],
      pl.kind === 'prop' && ['半分になる', `$${N(ys[0])}$ と $${N(ys[1])}$ をくらべよう。増えたかな、減ったかな`],
      pl.kind === 'sum' && ['半分になる', `$${N(ys[0])}$ の半分は、いくつ？ 表の $${N(ys[1])}$ とくらべよう`],
      yes && ['いつも同じ数ずつ減る', `$${N(ys[0])}→${N(ys[1])}→${N(ys[2])}$ の減り方は、同じかな`],
      ['変わらない', '表の下の段は、変わっているよ'],
    ]),
  });
  b.add(ctr(yes ? `#b{x}×#c{y}=#d{${N(prods[0])}}` : `#b{x}×#c{y}" は "#e{${prods.slice(0, 3).map(N).join('," "')}}`), {
    label: 'xとyをかけてみる',
    goal: '$x×y$ が、いつも同じかどうかを調べる',
    desc: yes ? `どの列も、$x×y=#d{${N(prods[0])}}$。長方形の形は変わっても、**広さは同じ**` : '列によって、積がちがう。長方形の**広さがばらばら**',
    fig: T.scene({ y: 'all', prod: all, bad, alt: yes ? `x×y は、どの列も ${alt(N(prods[0]))}` : `x×y は ${prods.map((q) => alt(N(q))).join('、')}` }),
    fresh: true,
    why: yes ? whyAlways(l!, pl) : whyDecide(),
    quiz: chooseVal('4つの列で、いつも同じになるのは？', yes ? '$x×y$' : pl.kind === 'sum' ? '$x+y$' : '$y÷x$', [
      yes ? ['$y÷x$', 'それが同じになるのは、比例のとき。2つの列で計算してみよう'] : ['$x×y$', '2つの列で、かけ算をしてみよう。同じになるかな'],
      pl.kind !== 'sum' && ['$x+y$', '2つの列で、たし算をしてみよう。同じになるかな'],
      pl.kind === 'sum' && ['$y÷x$', '2つの列で、わり算をしてみよう。同じになるかな'],
      ['$y-x$', '2つの列で、ひき算をしてみよう。同じになるかな'],
    ]),
  });
  const a = N(pl.a(n)),
    form = formOf(p);
  b.group({
    label: 'ことばの式から、式にする',
    goal: '計算のしかたを、$x$ と $y$ の式で表す',
    desc: `「${pl.Y}」を求める計算の、${pl.X}の所を $x$ にする。$y=${form}$`,
    quiz: yes
      ? formQuiz(l!, '$y$ を $x$ の式で表すと、どれ？').map((q) => (pl.v === 'tri' ? { ...q, ng: [{ a: `$y=[${ns}/x]$`, why: '三角形の面積は「底辺×高さ÷2」。面積の2倍が必要だよ' }, ...q.ng.slice(0, 2)] } : q))
      : chooseVal('$y$ を $x$ の式で表すと、どれ？', `$y=${form}$`, [
          [`$y=[${a}/x]$`, pl.kind === 'sum' ? '残りの分を求めるので、わり算ではないよ' : 'わるのではなく、本数の分だけかけるよ'],
          pl.v === 'peri' && [`$y=${ns}-x$`, 'まわりの長さには、たてもよこも2つずつあるよ'],
          pl.kind === 'sum' ? [`$y=x-${a}$`, 'ひく順番が逆だよ'] : [`$y=${a}+x$`, 'たし算ではなく、かけ算の場面だよ'],
          pl.kind === 'sum' && [`$y=${a}x$`, '表の計算を、もう一度見よう。かけ算だったかな'],
        ]),
  });
  b.step(eq(`#c{"${pl.Y}"}`, pl.words), { label: 'ことばの式', desc: `表をつくったときの計算を、ことばで書く`, fresh: true });
  b.step(eq('#c{y}', pl.put(ns)), { label: '文字に置きかえる', desc: `${pl.X}を $x$、${pl.Y}を $y$ にする` });
  if (pl.v === 'tri') b.step(eq('#c{y}', `#d{${a}}÷#b{x}`), { label: '数を計算する', desc: `$${ns}×2=${a}$` });
  if (pl.v === 'peri') b.step(eq('#c{y}', `${a}-#b{x}`), { label: '数を計算する', desc: `$${ns}÷2=${a}$` });
  if (yes) b.step(eq('#c{y}', invPen(l!)), { label: '分数の形で書く', desc: `わり算は、分数の形で書く。$÷x$ の $x$ は**分母**になる` });
  else if (pl.kind === 'prop') b.step(eq('#c{y}', `${a}#b{x}`), { label: '× をはぶく', desc: '文字の式では、かけ算の記号 × を書かない' });
  b.add(say(yes ? `$y=[#d{a}/x]$ の形 → **反比例する**　比例定数は $#d{${a}}$` : `$y=[a/x]$ の形ではない → **反比例しない**`), {
    label: '反比例かどうかを決める',
    goal: '式の形で、反比例かどうかを決める',
    desc: yes ? `比例定数 $#d{${a}}$ は、この場面では「${pl.mean}」を表している` : pl.kind === 'sum' ? '$x$ が増えると $y$ は減るけれど、$x×y$ が同じにならないので、反比例ではない' : `$y=ax$ の形なので、これは**比例**`,
    fresh: true,
    why: yes ? whyConst(l!) : whyForm(),
    quiz: yes
      ? chooseVal('この場面の、比例定数は？', `$${a}$`, [
          pl.v === 'tri' && [`$${ns}$`, '$y=[a/x]$ の $a$ の所を見よう。面積そのものではないよ'],
          [`$[1/${a}]$`, '$y=[a/x]$ の $a$ は、分子の数だよ'],
          [`$${N(ys[0])}$`, `それは $x=${N(xs[0])}$ のときの $y$ の値だよ`],
          ['$x$', '比例定数は、変わらない決まった数だよ'],
        ])
      : chooseVal('$y$ は $x$ に反比例する？', '反比例しない', [
          ['反比例する', '$x×y$ は、いつも同じだったかな'],
          pl.kind === 'sum' ? ['$y$ が減っていくので、反比例する', '減るだけでは、反比例とはいえないよ'] : ['$x$ の値で変わる', '表のぜんぶの列で考えよう'],
        ]),
  });
  /* たしかめ：表に無い x を、場面と式の両方で */
  const x9 = [xs[3], xs[2]].find((x) => valOf(p, x).d === 1) ?? xs[3],
    y9 = valOf(p, x9);
  return b.done({
    answer: yes ? `$y=${form}$。$y$ は $x$ に**反比例する**。比例定数は $${a}$` : `$y=${form}$。$y$ は $x$ に**反比例しない**`,
    check: yes
      ? `$x=${N(x9)}$、$y=${N(y9)}$ の列で見ると、$${N(x9)}×${N(y9)}=${a}$${pl.v === 'rect' ? '。面積と同じ！' : pl.v === 'tri' ? `。三角形の面積は、その半分の $${ns}'cm'^2$。合っている！` : `。${pl.mean}と同じ！`}`
      : pl.kind === 'sum'
        ? `もし反比例なら、$x$ が $${N(xs[0])}$ から $${N(xs[1])}$ へ2倍になると、$y$ は $${N(ys[0])}$ の半分のはず。表は $${N(ys[1])}$ だから、ちがう！`
        : `$y÷x$ を計算すると、$${N(ys[0])}÷${N(xs[0])}=${N(ys[0])}$、$${N(ys[1])}÷${N(xs[1])}=${N(ys[0])}$。いつも同じなので、比例のほう！`,
    doneGoal: '場面を式に表せた！',
  });
}
/** なぜ、この場面では積がいつも同じか */
function whyAlways(l: Inv, pl: Place): Why {
  return why('なぜ、積がいつも同じなの？', pl.v === 'rect' ? 'よこ×たては、長方形の**面積**。面積が決まっているので、かけた答えは変わらない。' : pl.v === 'tri' ? '底辺×高さは、三角形の**面積の2倍**。面積が決まっているので、変わらない。' : `${pl.X}×${pl.Y}は、**${pl.mean}**。はじめに決まっているので、変わらない。`, [{ play: morphPlay(l), note: `$x$ と $y$ をかけた $#d{${nOf(l, l.a)}}$ が、長方形の広さ。よこがのびた分だけ、たてが低くなる`, ms: 1000 }], '和 $x+y$ や、差ではなく、**積**が同じになるのが反比例。');
}
export const whyDecide = (): Why => {
  const w = whyNotSum();
  return { ...w, title: 'なぜ、かけ算で調べるの？', rule: '反比例の式 $y=[a/x]$ は、$xy=a$ とも書ける。だから、反比例なら、**$x×y$ がいつも同じ数**になるはず。' };
};
/** 比例のときの見くらべ */
export function whyProp(): Why {
  const xs = [1, 2, 3, 4].map((x) => Q(x)),
    A = new Boxes({ xs, ys: xs.map((x) => qmul(x, Q(3))), prod: true }),
    B = new Boxes({ xs, ys: xs.map((x) => qdiv(Q(12), x)), prod: true });
  const f = (T: Boxes, bad: number[], a: string): Scene => T.scene({ y: 'all', prod: [0, 1, 2, 3], bad, alt: a });
  return why('比例と反比例は、どうちがうの？', '$x$ が2倍のとき、$y$ **も2倍**なら比例、$y$ が**半分**なら反比例。', [
    { fig: f(A, [0, 1, 2, 3], 'y＝3x の表。x×y は同じにならない'), note: '$y=3x$（比例）… よこものびるし、たてものびる。広さは変わっていく' },
    { fig: f(B, [], 'y＝12÷x の表。x×y はいつも 12'), note: '$y=[12/x]$（反比例）… よこがのびると、たては低くなる。広さは同じ' },
  ]);
}

export const ctxMod: Mod<Ctx> = {
  kind: {
    k: 'ctx',
    name: '場面を式に',
    group: '反比例の式',
    sub: '面積・速さ・水そう・分ける',
    form: '□ $=$ {0} として、\n{a}',
    f: [{ name: '□ の数', ops: '.', size: 'm' }],
    o: [{ name: '場面', items: PLACES.map((p) => ({ v: p.v, t: p.t })) }],
    ex: [vals('ctx', [12], ['rect']), vals('ctx', [120], ['dist']), vals('ctx', [1200], ['walk']), vals('ctx', [20], ['peri']), vals('ctx', [12], ['tri']), vals('ctx', [48], ['tank']), vals('ctx', [36], ['share']), vals('ctx', [60], ['tape']), vals('ctx', [120], ['book']), vals('ctx', [80], ['pen'])],
    note: '場面をえらんで、□ に入る数を打つ',
  },
  read(v) {
    const pl = placeOf(rOpt(v, 0, PLACES.map((p) => p.v))),
      n = rNum(v.f[0], '□ の数', { pos: true });
    return { k: 'ctx', pl, n: checkPlace(pl, n), dec: n.d !== 1 };
  },
  text: (p) => flat(p.pl.t.replace('□', nMx(p.n, p.dec))),
  ask: (p) => ({ text: `${p.pl.say(nMx(p.n, p.dec))}\n$y$ を $x$ の式で表そう。$y$ は $x$ に反比例するかな。反比例するなら、比例定数も答えよう。` }),
  start: () => '$y$ を $x$ の式で表し、反比例かどうかを決める',
  solve: solveCtx,
};
/** 場面に合う数か */
export function checkPlace(pl: Place, n: Rat): Rat {
  if (pl.lim.int && n.d !== 1) throw new UserError('この場面では、□ の数は整数にしてください');
  if (qnum(n) < pl.lim.min || qnum(n) > pl.lim.max) throw new UserError(`この場面では、□ の数は ${pl.lim.min} から ${pl.lim.max} までにしてください`);
  if (100 % n.d !== 0) throw new UserError('□ の数は、小数第2位までの数にしてください');
  if (pl.whole && pl.kind === 'inv' && !pl.xs.some((c) => c.every((x) => qdiv(n, Q(x)).d === 1))) throw new UserError('この数だと、1人分がちょうど整数になる分け方が少なく、表がつくれません。12、24、36、60 のように、いろいろな人数で分けられる数にしてください');
  return n;
}
