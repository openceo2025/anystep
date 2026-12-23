/* 身のまわりの場面を、式にする。
 *   ctx  … 場面を式に表して、比例かどうかと比例定数を答える（比例でない場面もまざる）
 *   ctxr … 終わりのある場面で、x の変域と y の変域を求める（マイナスの時間は無い、いっぱいになったら終わり）
 * ctx の図は「表の列の真上に、ブロックをつむ」。ctxr の図は「左の絵と、右のグラフが、同時に進む」。 */
import { Q, qadd, qdecPlaces, qdiv, qmul, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { at, boxAt, paper } from '../../figure/chart.ts';
import { Board, RangeFig, hop, isScaleNum, type Hop } from '../../figure/funcfig.ts';
import { Plane } from '../../figure/graph.ts';
import { niceStep } from '../../figure/numline.ts';
import { dotp, poly, seg, txt, type El, type Scene } from '../../figure/scene.ts';
import { beaker, icon } from '../../figure/story.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { ctr, eq, say } from '../../kit/line.ts';
import { rNum, rOpt, vals } from '../../kit/vals.ts';
import { nMx, pMx, qnum } from '../../math/num.ts';
import { alt, checkSize, flat, isDec, nOf, proMx, proPen, Towers, whyConst, whyDouble, type Mod, type Pro } from './core.ts';

/* ================ ctx：場面を式に ================ */

interface Place {
  v: string;
  t: string;
  kind: 'prop' | 'add' | 'sub' | 'inv';
  /** 場面の文（n は □ に入る数） */
  say: (n: string) => string;
  X: string;
  Y: string;
  ux: string;
  uy: string;
  /** ことばの式（右辺）と、数を入れた式（右辺） */
  words: string;
  put: (n: string) => string;
  /** 表に入れる x */
  xs: number[];
  /** x のときの計算 */
  one: (n: string, x: string) => string;
  /** 1 あたりの量（比例定数、または、たす前の a） */
  rate: (n: Rat) => Rat;
  /** はじめからある量 */
  base?: (n: Rat) => Rat;
  /** 比例定数が何を表すか */
  mean?: string;
  /** □ に入れてよい範囲 */
  lim: { min: number; max: number; int?: boolean };
}
const self = (n: Rat): Rat => n;
export const PLACES: Place[] = [
  { v: 'pen', t: '1本 □ 円のえんぴつを x 本買う', kind: 'prop', say: (n) => `1本 $${n}$ 円のえんぴつを $x$ 本買うときの代金を $y$ 円とする。`, X: '本数', Y: '代金', ux: '本', uy: '円', words: '"1本のねだん"×"本数"', put: (n) => `#d{${n}}×#b{x}`, xs: [1, 2, 3, 4], one: (n, x) => `${n}×${x}`, rate: self, mean: '1本分のねだん', lim: { min: 1, max: 5000, int: true } },
  { v: 'wire', t: '1 m が □ g の針金 x m の重さ', kind: 'prop', say: (n) => `1 m の重さが $${n}$ g の針金がある。この針金 $x$ m の重さを $y$ g とする。`, X: '長さ', Y: '重さ', ux: 'm', uy: 'g', words: '"1mの重さ"×"長さ"', put: (n) => `#d{${n}}×#b{x}`, xs: [1, 2, 3, 4], one: (n, x) => `${n}×${x}`, rate: self, mean: '1 m 分の重さ', lim: { min: 0.1, max: 1000 } },
  { v: 'walk', t: '分速 □ m で x 分進む', kind: 'prop', say: (n) => `分速 $${n}$ m で $x$ 分間進んだときの道のりを $y$ m とする。`, X: '時間', Y: '道のり', ux: '分', uy: 'm', words: '"速さ"×"時間"', put: (n) => `#d{${n}}×#b{x}`, xs: [1, 2, 3, 4], one: (n, x) => `${n}×${x}`, rate: self, mean: '1分間に進む道のり', lim: { min: 1, max: 2000 } },
  { v: 'tank', t: '毎分 □ L ずつ、x 分間水を入れる', kind: 'prop', say: (n) => `空の水そうに、毎分 $${n}$ L ずつ $x$ 分間水を入れたときの、水の量を $y$ L とする。`, X: '時間', Y: '水の量', ux: '分', uy: 'L', words: '"1分間に入る量"×"時間"', put: (n) => `#d{${n}}×#b{x}`, xs: [1, 2, 3, 4], one: (n, x) => `${n}×${x}`, rate: self, mean: '1分間に入る水の量', lim: { min: 0.1, max: 500 } },
  { v: 'poly', t: '1辺 x cm の正□角形のまわり', kind: 'prop', say: (n) => `1辺の長さが $x$ cm の正$${n}$角形の、まわりの長さを $y$ cm とする。`, X: '1辺の長さ', Y: 'まわりの長さ', ux: 'cm', uy: 'cm', words: '"辺の数"×"1辺の長さ"', put: (n) => `#d{${n}}×#b{x}`, xs: [1, 2, 3, 4], one: (n, x) => `${n}×${x}`, rate: self, mean: '辺の数', lim: { min: 3, max: 20, int: true } },
  { v: 'tria', t: '底辺 □ cm、高さ x cm の三角形', kind: 'prop', say: (n) => `底辺が $${n}$ cm、高さが $x$ cm の三角形の面積を $y$ cm² とする。`, X: '高さ', Y: '面積', ux: 'cm', uy: 'cm²', words: '"底辺"×"高さ"÷2', put: (n) => `#d{${n}}×#b{x}÷2`, xs: [2, 4, 6, 8], one: (n, x) => `${n}×${x}÷2`, rate: (n) => qmul(n, Q(1, 2)), mean: '底辺の半分', lim: { min: 1, max: 100 } },
  { v: 'more', t: '□ L 入った水そうに毎分 2 L', kind: 'add', say: (n) => `はじめに $${n}$ L の水が入っている水そうに、毎分 $2$ L ずつ $x$ 分間水を入れたときの、水の量を $y$ L とする。`, X: '時間', Y: '水の量', ux: '分', uy: 'L', words: '"入れた量"+"はじめの量"', put: (n) => `2×#b{x}+${n}`, xs: [1, 2, 3, 4], one: (n, x) => `2×${x}+${n}`, rate: () => Q(2), base: self, lim: { min: 1, max: 50 } },
  { v: 'bag', t: '1冊 120 円を x 冊と、□ 円の袋', kind: 'add', say: (n) => `1冊 $120$ 円のノートを $x$ 冊と、$${n}$ 円の袋を1枚買うときの代金を $y$ 円とする。`, X: '冊数', Y: '代金', ux: '冊', uy: '円', words: '"ノートの代金"+"袋の代金"', put: (n) => `120×#b{x}+${n}`, xs: [1, 2, 3, 4], one: (n, x) => `120×${x}+${n}`, rate: () => Q(120), base: self, lim: { min: 1, max: 500, int: true } },
  { v: 'read', t: '□ ページの本を x ページ読む', kind: 'sub', say: (n) => `$${n}$ ページの本を $x$ ページ読んだときの、残りを $y$ ページとする。`, X: '読んだページ数', Y: '残りのページ数', ux: 'ページ', uy: 'ページ', words: '"全体"-"読んだページ数"', put: (n) => `${n}-#b{x}`, xs: [10, 20, 30, 40], one: (n, x) => `${n}-${x}`, rate: () => Q(-1), base: self, lim: { min: 60, max: 600, int: true } },
  { v: 'share', t: '□ 個のあめを x 人で等しく分ける', kind: 'inv', say: (n) => `$${n}$ 個のあめを $x$ 人で等しく分けるときの、1人分を $y$ 個とする。`, X: '人数', Y: '1人分', ux: '人', uy: '個', words: '"全部の個数"÷"人数"', put: (n) => `${n}÷#b{x}`, xs: [1, 2, 3, 4], one: (n, x) => `${n}÷${x}`, rate: self, lim: { min: 12, max: 240, int: true } },
  { v: 'dist', t: '□ km を、時速 x km で進む', kind: 'inv', say: (n) => `$${n}$ km の道のりを、時速 $x$ km で進むときにかかる時間を $y$ 時間とする。`, X: '速さ', Y: 'かかる時間', ux: 'km/h', uy: '時間', words: '"道のり"÷"速さ"', put: (n) => `${n}÷#b{x}`, xs: [2, 4, 6, 8], one: (n, x) => `${n}÷${x}`, rate: self, lim: { min: 12, max: 240, int: true } },
];
interface Ctx {
  k: 'ctx';
  pl: Place;
  n: Rat;
  dec: boolean;
}
/** その場面の y */
const valOf = (p: Ctx, x: Rat): Rat => (p.pl.kind === 'inv' ? qdiv(p.n, x) : qadd(qmul(p.pl.rate(p.n), x), p.pl.base?.(p.n) ?? Q(0)));
const formOf = (p: Ctx): string => {
  const n = nMx(p.n, p.dec);
  return p.pl.kind === 'prop' ? proMx(proOf(p)) : p.pl.kind === 'add' ? `${nMx(p.pl.rate(p.n))}x+${n}` : p.pl.kind === 'sub' ? `${n}-x` : `[${n}/x]`;
};
const proOf = (p: Ctx): Pro => ({ a: p.pl.rate(p.n), dec: p.dec && qdecPlaces(p.pl.rate(p.n)) >= 0 });
const towersOf = (p: Ctx): Towers => {
  const xs = p.pl.xs.map((x) => Q(x)),
    ys = xs.map((x) => valOf(p, x)),
    k = p.pl.kind;
  return new Towers({ xs, ys, dec: p.dec, ...(k === 'prop' ? { unit: qnum(ys[0]) } : k === 'add' ? { unit: qnum(ys[1]) - qnum(ys[0]), base: qnum(p.pl.base!(p.n)) } : {}) });
};
function solveCtx(p: Ctx): ReturnType<Mod<Ctx>['solve']> {
  const { pl, n, dec } = p,
    b = steps(),
    T = towersOf(p),
    yes = pl.kind === 'prop',
    l = yes ? proOf(p) : null;
  const N = (q: Rat): string => nMx(q, dec && qdecPlaces(q) >= 0),
    ns = N(n);
  const xs = pl.xs.map((x) => Q(x)),
    ys = xs.map((x) => valOf(p, x));
  /* きりの悪い分数は読みにくいので、「2倍でない」とことばで書く */
  const ratio = (i: number): string => {
    const q = qdiv(ys[i], ys[0]);
    return q.d > 4 || Math.abs(q.n) > 20 ? `"${i + 1}倍でない"` : `×${pMx(q)}`;
  };
  const hops = (good: boolean): Hop[] => [hop('x', 0, 1, '×2'), hop('x', 0, 2, '×3', { lift: 2 }), hop('y', 0, 1, ratio(1), good ? {} : { pen: 'e' }), hop('y', 0, 2, ratio(2), { lift: 2, ...(good ? {} : { pen: 'e' as const }) })];
  b.start([say(`$#b{x}$ … #b{${pl.X}（${pl.ux}）}`), say(`$#c{y}$ … #c{${pl.Y}（${pl.uy}）}`)], {
    label: '2つの量を見つける',
    goal: '$y$ を $x$ の式で表し、比例かどうかを決める',
    desc: '何が $x$ で、何が $y$ かを、はじめにはっきりさせる',
    fig: T.scene({ y: 'none', alt: `x が ${xs.map((x) => alt(N(x))).join('、')} の表。y は空らん` }),
  });
  b.group({
    label: '表をつくる',
    goal: '$x$ に数を入れて、$y$ を求めてみる',
    desc: `$x=${N(xs[0])}$ のとき $y=${N(ys[0])}$、$x=${N(xs[1])}$ のとき $y=${N(ys[1])}$`,
    quiz: choose(`$x=${N(xs[1])}$ のとき、$y$ の値は？`, `$y=${N(ys[1])}$`, [
      [`$y=${N(ys[0])}$`, `それは $x=${N(xs[0])}$ のとき。$x$ は $${N(xs[1])}$ だよ`],
      pl.kind !== 'prop' && [`$y=${N(qmul(ys[0], Q(2)))}$`, `$x=${N(xs[0])}$ のときの $y$ を2倍していないかな。場面のとおりに計算しよう`],
      [`$y=${N(qadd(n, xs[1]))}$`, '場面に合う計算は、たし算だけかな'],
      pl.v === 'tria' && [`$y=${N(qmul(n, xs[1]))}$`, '三角形の面積は、$2$ でわるのをわすれずに'],
      [`$y=${N(qmul(n, xs[1]))}$`, '場面に合う計算を、ことばの式で考えよう'],
      [`$y=${N(ys[2])}$`, `それは $x=${N(xs[2])}$ のときだよ`],
    ]),
  });
  b.step(ctr(`${pl.one(ns, `#b{${N(xs[0])}}`)}=#c{${N(ys[0])}}`), { label: 'はじめの列', desc: `$x=${N(xs[0])}$ のときの${pl.Y}を求める`, fig: T.scene({ y: [0], pick: { 0: 'c' }, alt: `x＝${alt(N(xs[0]))} のとき y＝${alt(N(ys[0]))}` }), fresh: true });
  b.step([1, 2].map((i) => ctr(`${pl.one(ns, `#b{${N(xs[i])}}`)}=#c{${N(ys[i])}}`)), { label: '残りの列', desc: `$x$ が $${N(xs[1])}$、$${N(xs[2])}$、$${N(xs[3])}$ のときも、同じように求める`, fig: T.scene({ y: 'all', alt: `y は ${ys.map((y) => alt(N(y))).join('、')}` }), fresh: true });
  b.add(say(yes ? '$x$ が2倍、3倍 → $y$ も **2倍、3倍**' : '$x$ が2倍、3倍でも、$y$ は**2倍、3倍にならない**'), {
    label: '何倍になったかを見る',
    goal: '$x$ が2倍、3倍のとき、$y$ がどうなるかを見る',
    desc: yes ? 'だいだいの矢印と緑の矢印が、同じ「何倍」になっている' : 'だいだいの矢印と赤い矢印が、同じにならない',
    fig: T.scene({ y: 'all', hops: hops(yes), alt: yes ? 'x が2倍、3倍になると、y も2倍、3倍' : 'x が2倍、3倍になっても、y は2倍、3倍にならない' }),
    fresh: true,
    why: yes
      ? whyDouble(l!)
      : why(pl.kind === 'add' ? 'yは増えているのに、比例ではないの？' : 'yは減っていくけど、比例ではないの？', '比例かどうかは、増えるか減るかではなく、**「何倍」がそろうか**で決める。', [
          { fig: T.scene({ y: 'all', hops: hops(false), alt: '棒の高さが、2倍、3倍になっていない' }), note: pl.kind === 'add' ? `灰色は、はじめからある $${ns}$ ${pl.uy}。$x$ が2倍になっても、ここは増えない` : pl.kind === 'sub' ? '$x$ が2倍になっても、残りは2倍にならない' : '$x$ が2倍になると、$y$ は逆に半分になる' },
        ]),
    quiz: choose('$x$ が2倍、3倍になると、$y$ は？', yes ? '2倍、3倍になる' : '2倍、3倍にはならない', [
      [yes ? '2倍、3倍にはならない' : '2倍、3倍になる', `$${N(ys[0])}$ と $${N(ys[1])}$ をくらべよう。$${N(ys[0])}×2$ はいくつ？`],
      yes ? ['いつも同じ数のまま', '表の下の段は、変わっているよ'] : null,
    ]),
  });
  const wrongs: [string, string][] =
    pl.kind === 'prop'
      ? [[`$y=${ns}+x$`, 'たし算ではなく、かけ算の場面だよ'], [`$y=[${ns}/x]$`, '$x$ でわるのではなく、$x$ をかけるよ'], [`$x=${ns}y$`, '$x$ と $y$ が入れかわっているよ'], ...(pl.v === 'tria' ? [[`$y=${ns}x$`, '三角形の面積は、$2$ でわるよ'] as [string, string]] : [])]
      : pl.kind === 'add'
        ? [[`$y=${nMx(pl.rate(n))}x$`, `はじめからある $${ns}$ をわすれていないかな`], [`$y=${nMx(qadd(pl.rate(n), n))}x$`, `$${ns}$ は、$x$ が増えても1回だけだよ`], [`$y=${ns}x+${nMx(pl.rate(n))}$`, '$x$ をかけるのは、どちらの数かな']]
        : pl.kind === 'sub'
          ? [[`$y=x-${ns}$`, 'ひく順番が逆だよ'], [`$y=${ns}x$`, 'かけ算ではなく、ひき算の場面だよ'], [`$y=${ns}+x$`, '残りを求めるので、ひき算だよ']]
          : [[`$y=${ns}x$`, 'かけるのではなく、分ける（わる）場面だよ'], [`$y=[x/${ns}]$`, 'わる数と、わられる数が逆だよ'], [`$y=${ns}-x$`, 'ひき算ではなく、わり算の場面だよ']];
  if (pl.v === 'tria') wrongs.unshift(wrongs.pop()!);
  /* 「なぜ、文字の式？」で見せる x。わり算の場面では、わりきれるものをえらぶ（あめが 12/5 個、にならないように） */
  const far = pl.kind === 'inv' ? ([10, 12, 8, 6, 5].find((k) => qdiv(n, Q(k)).d === 1) ?? 10) : 10;
  b.group({
    label: 'ことばの式から、式にする',
    goal: '計算のしかたを、$x$ と $y$ の式で表す',
    desc: `「${pl.Y}」を求める計算の、${pl.X}の所を $x$ にする。$y=${formOf(p)}$`,
    quiz: choose('$y$ を $x$ の式で表すと、どれ？', `$y=${formOf(p)}$`, wrongs),
  });
  b.step(ctr(`"${pl.Y}"=${pl.words}`), { label: 'ことばの式', desc: '表をつくったときの計算を、ことばで書く', fresh: true });
  b.step(eq('#c{y}', pl.put(ns)), { label: '数と文字を入れる', desc: `${pl.Y}を $y$、${pl.X}を $x$ にする`, fresh: true });
  if (pl.put(ns).replace(/#[a-z]\{([^{}]*)\}/g, '$1') !== formOf(p)) b.step(eq('#c{y}', l ? proPen(l) : formOf(p)), { label: '× や ÷ を省く', desc: pl.v === 'tria' ? `$${ns}÷2=${N(l!.a)}$ を先に計算して、$x$ の前に書く` : pl.kind === 'inv' ? '÷ は、分数の形で書く' : '× を省いて、数を文字の前に書く', why: why('なぜ、文字の式で書くの？', '$x$ にどんな数を入れても、$y$ が計算できるようになるから。表に無い $x$ でも、すぐに求められる。', [{ lines: [eq('y', l ? proPen(l) : formOf(p)), ctr(`x=${far}" のとき "y=${N(valOf(p, Q(far)))}`)], note: `表を先まで書かなくても、$x=${far}$ のときが分かる` }]) });
  if (l) {
    b.add([eq('y', '#d{a}x'), eq('y', proPen(l))], {
      label: '比例かどうかを決める',
      goal: '$y=ax$ の形かどうかを見る',
      desc: `$y=ax$ の形だから**比例する**。比例定数は $#d{${N(l.a)}}$ で、${pl.mean}を表す`,
      fresh: true,
      why: whyConst(l),
      quiz: choose('比例定数は、どれ？', `$${N(l.a)}$`, [
        pl.v === 'tria' && [`$${ns}$`, '$2$ でわったあとの、$x$ の前の数だよ'],
        [`$${N(l.a)}x$`, '$x$ は変わる数。変わらない数だけを答えよう'],
        [`$${N(ys[1])}$`, `それは $x=${N(xs[1])}$ のときの $y$ の値だよ`],
        [`$x$`, '$x$ は、いろいろな値をとる変数だよ'],
      ]),
    });
  } else {
    b.add([eq('y', 'ax'), eq('y', formOf(p))], {
      label: '比例かどうかを決める',
      goal: '$y=ax$ の形かどうかを見る',
      desc: '$y=ax$ の形ではないので、**比例しない**。でも、$x$ を決めれば $y$ が1つに決まるので、関数ではある',
      fresh: true,
      why: why('関数だけど、比例ではないの？', '$x$ を決めると $y$ がただ1つに決まれば、**関数**。その中で、$y=ax$ の形のものだけが**比例**。', [{ text: `$y=${formOf(p)}$ は、$x$ を1つ決めれば、$y$ が1つ決まる。だから関数。けれど、$x$ が2倍でも $y$ は2倍にならないから、比例ではない。` }]),
      quiz: choose('$y$ は $x$ に比例する？', '比例しない', [
        ['比例する', '$x$ が2倍になったとき、$y$ は2倍だったかな'],
        ['比例定数が $1$ の比例', '$y=ax$ の形になっているか、くらべてみよう'],
      ]),
    });
  }
  return b.done({
    answer: l ? `$y=${proMx(l)}$。$y$ は $x$ に**比例する**（比例定数は $${N(l.a)}$）` : `$y=${formOf(p)}$。$y$ は $x$ に**比例しない**`,
    check: `式に $x=${N(xs[3])}$ を入れると $y=${N(ys[3])}$。表の $x=${N(xs[3])}$ の列と同じ！`,
    doneGoal: '場面を式に表せた！',
  });
}
const readCtx = (v: Parameters<Mod<Ctx>['read']>[0]): Ctx => {
  const pl = PLACES.find((x) => x.v === rOpt(v, 0, PLACES.map((q) => q.v)))!;
  const n = rNum(v.f[0], '□ の数', { pos: true, noFrac: true, ...(pl.lim.int ? { int: true } : {}) });
  if (qnum(n) < pl.lim.min || qnum(n) > pl.lim.max) throw new UserError(`この場面の □ は、${pl.lim.min} から ${pl.lim.max} までの数にしてください`);
  if (n.d > 100) throw new UserError('□ の数は、小数第2位までにしてください');
  return { k: 'ctx', pl, n, dec: isDec(v.f[0]) || pl.v === 'tria' };
};
export const ctxMod: Mod<Ctx> = {
  kind: {
    k: 'ctx',
    name: '場面を式に',
    group: '関数と比例の式',
    sub: '買い物・速さ・水そう・図形',
    form: '{a}\n□ に入る数 {0}',
    f: [{ name: '□ の数', ops: '.', size: 'm' }],
    o: [{ name: '場面', items: PLACES.map((s) => ({ v: s.v, t: s.t })) }],
    ex: [vals('ctx', [120], ['pen']), vals('ctx', [15], ['wire']), vals('ctx', [6], ['tria']), vals('ctx', [10], ['more']), vals('ctx', [36], ['share'])],
    note: '前の量が $x$、求める量が $y$。比例しない場面もあるよ',
    preview: (v) => {
      const p = readCtx(v);
      return towersOf(p).scene({ y: 'all', alt: `${p.pl.t} の表` });
    },
  },
  read: readCtx,
  text: (p) => flat(p.pl.t.replace('□', nMx(p.n, p.dec))),
  ask: (p) => ({ text: `${p.pl.say(nMx(p.n, p.dec))}\n$y$ を $x$ の式で表そう。$y$ は $x$ に比例するかな。比例するなら、比例定数も答えよう。` }),
  start: () => '$y$ を $x$ の式で表し、比例かどうかを決める',
  solve: solveCtx,
};

/* ================ ctxr：場面の変域 ================ */

interface Scn {
  v: string;
  t: string;
  say: (T: string, r: string) => string;
  X: string;
  Y: string;
  ux: string;
  uy: string;
  /** 比例定数 */
  rate: (r: Rat) => Rat;
  words: string;
  put: (r: string) => string;
  /** 終わりの x が、文の中の数そのものか（そうでなければ、y の終わりが文の中の数） */
  direct: boolean;
  /** x の終わりを決めるもの */
  end: (T: string) => string;
  /** x < 0 がおかしいわけ */
  neg: string;
  over: string;
  /** 欄の名前（終わりの量・1あたりの量） */
  names: [string, string];
  /** 左の絵。t は 0〜1 */
  pic: (t: number, T: string, r: string) => El[];
}
/** 問題の名前（画面の上に出る） */
const TITLE: Record<string, (T: string, r: string) => string> = {
  tank: (T, r) => `${T} L の水そうに、毎分 ${r} L ずつ入れる`,
  walk: (T, r) => `${T} m はなれた駅まで、分速 ${r} m で歩く`,
  wire: (T, r) => `${T} m の針金（1 m が ${r} g）を切り取る`,
  dot: (T, r) => `${T} cm の辺の上を点が動く（たて ${r} cm）`,
};
const BX = 8;
const SCNS: Scn[] = [
  {
    v: 'tank',
    t: '水そうに水を入れる',
    say: (T, r) => `$${T}$ L 入る空の水そうに、毎分 $${r}$ L ずつ、いっぱいになるまで水を入れる。水を入れ始めてから $x$ 分後の水の量を $y$ L とする。`,
    X: '時間',
    Y: '水の量',
    ux: '分',
    uy: 'L',
    rate: self,
    words: '"1分間に入る量"×"時間"',
    put: (r) => `#d{${r}}×#b{x}`,
    direct: false,
    end: (T) => `水の量が $${T}$ L になったら、いっぱい`,
    neg: '水を入れ始める前（マイナスの時間）は考えない',
    over: 'いっぱいになったら、水は入れない',
    names: ['水そうに入る量（L）', '1分間に入れる量（L）'],
    pic: (t, T) => [...beaker('bk', { x: BX + 6, y: 70, w: 70, h: 100, level: t, dark: 0.3 }), txt('bt', at(BX + 41, 54), `${T}'L'`, { size: 14, bold: true, pen: 'c' })],
  },
  {
    v: 'walk',
    t: '家から駅まで歩く',
    say: (T, r) => `家から $${T}$ m はなれた駅まで、分速 $${r}$ m で歩く。家を出てから $x$ 分後までに歩いた道のりを $y$ m とする。`,
    X: '時間',
    Y: '道のり',
    ux: '分',
    uy: 'm',
    rate: self,
    words: '"速さ"×"時間"',
    put: (r) => `#d{${r}}×#b{x}`,
    direct: false,
    end: (T) => `道のりが $${T}$ m になったら、駅に着く`,
    neg: '家を出る前（マイナスの時間）は考えない',
    over: '駅に着いたら、もう歩かない',
    names: ['駅までの道のり（m）', '1分間に歩く道のり（m）'],
    pic: (t, T) => [
      ...icon('ie', BX + 26, 78, 'bldg', 0.8),
      ...icon('ih', BX + 26, 206, 'house', 0.8),
      seg('w0', at(BX + 56, 200), at(BX + 56, 66), { pen: 'g', w: 5, o: 0.35 }),
      seg('w1', at(BX + 56, 200), at(BX + 56, 200 - 134 * t), { pen: 'c', w: 5 }),
      dotp('wp', at(BX + 56, 200 - 134 * t), { pen: 'c', r: 7 }),
      txt('wt', at(BX + 42, 48), `${T}'m'`, { size: 14, bold: true, pen: 'c' }),
    ],
  },
  {
    v: 'wire',
    t: '針金を切り取る',
    say: (T, r) => `長さ $${T}$ m の針金がある。1 m の重さは $${r}$ g。この針金から $x$ m 切り取ったときの、切り取った針金の重さを $y$ g とする。`,
    X: '切り取る長さ',
    Y: '重さ',
    ux: 'm',
    uy: 'g',
    rate: self,
    words: '"1mの重さ"×"長さ"',
    put: (r) => `#d{${r}}×#b{x}`,
    direct: true,
    end: (T) => `針金は $${T}$ m しかない`,
    neg: 'マイナスの長さは切り取れない',
    over: '針金の長さより長くは、切り取れない',
    names: ['針金の長さ（m）', '1 m の重さ（g）'],
    pic: (t, T) => [
      boxAt('r0', BX + 30, 66, 22, 134, { pen: 'g', fill: 0.12, w: 1.4 }),
      ...(t > 0.005 ? [boxAt('r1', BX + 30, 200 - 134 * t, 22, 134 * t, { pen: 'b', fill: 0.45, w: 1.8 })] : []),
      txt('rt', at(BX + 41, 50), `${T}'m'`, { size: 14, bold: true, pen: 'b' }),
    ],
  },
  {
    v: 'dot',
    t: '長方形の辺の上を点が動く',
    say: (T, r) => `$'AB'=${r}$ cm、$'BC'=${T}$ cm の長方形 ABCD がある。点 P は、辺 BC の上を B から C まで動く。$'BP'=x$ cm のときの、三角形 ABP の面積を $y$ cm² とする。`,
    X: 'BP の長さ',
    Y: '面積',
    ux: 'cm',
    uy: 'cm²',
    rate: (r) => qmul(r, Q(1, 2)),
    words: '"底辺"×"高さ"÷2',
    put: (r) => `#b{x}×#d{${r}}÷2`,
    direct: true,
    end: (T) => `点 P は、$${T}$ cm 進むと C に着く`,
    neg: 'BP の長さは、マイナスにならない',
    over: '点 P は、辺 BC の上だけを動く',
    names: ['BC の長さ（cm）', 'AB の長さ（cm）'],
    pic: (t, T, r) => {
      const x0 = BX + 16,
        w = 62,
        y0 = 176,
        h = 86;
      return [
        poly('rc', [at(x0, y0 - h), at(x0, y0), at(x0 + w, y0), at(x0 + w, y0 - h)], { pen: 'g', w: 1.8 }),
        poly('tr', [at(x0, y0 - h), at(x0, y0), at(x0 + Math.max(0.5, w * t), y0)], { pen: 'c', fill: 0.3, w: 2 }),
        seg('bp', at(x0, y0), at(x0 + Math.max(0.5, w * t), y0), { pen: 'b', w: 4 }),
        txt('vA', at(x0 - 5, y0 - h - 11), 'A', { size: 13 }),
        txt('vD', at(x0 + w + 5, y0 - h - 11), 'D', { size: 13 }),
        txt('vB', at(x0 - 9, y0 + 8), 'B', { size: 13 }),
        txt('vC', at(x0 + w + 9, y0 + 8), 'C', { size: 13 }),
        ...(t > 0.3 && t < 0.8 ? [txt('vP', at(x0 + w * t, y0 + 14), 'P', { size: 13, bold: true, pen: 'b' })] : []),
        txt('lb', at(x0 + w / 2, y0 + 32), `${T}'cm'`, { size: 12.5, pen: 'b' }),
        txt('la', at(x0 + w / 2 + 2, y0 - h - 11), `"AB="${r}'cm'`, { size: 10.5, pen: 'd' }),
      ];
    },
  },
];
interface Ctxr {
  k: 'ctxr';
  s: Scn;
  /** 文の中の数：終わりの量・1あたりの量 */
  T: Rat;
  r: Rat;
  l: Pro;
  /** x と y の終わり */
  xe: Rat;
  ye: Rat;
}
const tickOf = (m: number): { step: number; top: number } => {
  const step = niceStep(m, 4);
  /* 終わりの数の先を少しあけて、軸の名前（x・y）とぶつからないようにする */
  return { step, top: Math.max(Math.ceil(m / step - 1e-9) * step + step * 0.2, m + step * 0.45) };
};
function rangeKit(p: Ctxr): { scene: (t: number, els: readonly El[], a: string) => Scene; R: RangeFig; g: Plane; B: Board } {
  const X = qnum(p.xe),
    Y = qnum(p.ye),
    tx = tickOf(X),
    ty = tickOf(Y);
  const g = new Plane({ x: [0, tx.top], y: [0, ty.top], sx: tx.step, sy: ty.step, nx: tx.step, ny: ty.step, noO: true });
  const B = new Board(g, { x: 142, y: 22, w: 168, h: 172 });
  const N = (q: Rat): string => nOf(p.l, q);
  const R = new RangeFig(g, { f: (x) => qnum(p.l.a) * x, x: [0, X], xt: ['0', N(p.xe)], yt: ['0', N(p.ye)] }, { kx: B.kx, ky: B.ky });
  const Ts = nMx(p.T, p.l.dec),
    rs = nMx(p.r, p.l.dec);
  return { R, g, B, scene: (t, els, a) => paper([...p.s.pic(t, Ts, rs), ...B.base(), ...B.put(els)], 236, a, isScaleNum) };
}
function solveCtxr(p: Ctxr): ReturnType<Mod<Ctxr>['solve']> {
  const { s, l, xe, ye } = p,
    b = steps(),
    N = (q: Rat): string => nOf(l, q),
    { scene, R, g } = rangeKit(p);
  const xd = `#b{0}≦x≦#b{${N(xe)}}`,
    yd = `#c{0}≦y≦#c{${N(ye)}}`;
  const Ts = N(p.T),
    rs = N(p.r),
    A = qnum(l.a),
    X = qnum(xe);
  const part = (t: number): El[] => [...g.line('f', A, 0, { from: 0, to: Math.max(1e-4, X * t), w: 3.4 }), dotp('p', [X * t, A * X * t], { pen: 'a', r: 6 })];
  b.start([say(`$#b{x}$ … #b{${s.X}（${s.ux}）}`), say(`$#c{y}$ … #c{${s.Y}（${s.uy}）}`)], {
    label: '2つの量を見つける',
    goal: '式と、$x$・$y$ の変域を求める',
    desc: '左の絵が動くと、右のグラフの点も動く',
    fig: scene(0, [], `左に「${s.t}」の絵、右に x と y の軸`),
  });
  const wrong: [string, string][] = [[`$y=${proMx({ ...l, a: p.T })}$`, `$${Ts}$ は、終わりの量だよ。1あたりの量をさがそう`], ...(s.v === 'dot' ? [[`$y=${proMx({ ...l, a: p.r })}$`, '三角形の面積は、$2$ でわるよ'] as [string, string]] : []), [`$y=${Ts}-${proMx(l)}$`, '残りではなく、増えていく量を求めるよ'], [`$y=x+${N(l.a)}$`, 'たすのではなく、かけるよ']];
  b.group({ label: '式をつくる', goal: '$y$ を $x$ の式で表す', desc: `${s.Y}を求める計算から、$y=${proPen(l)}$`, quiz: choose('$y$ を $x$ の式で表すと、どれ？', `$y=${proMx(l)}$`, wrong) });
  b.step(ctr(`"${s.Y}"=${s.words}`), { label: 'ことばの式', desc: 'どんな計算で求まるかを、ことばで書く', fresh: true });
  b.step(eq('y', s.put(rs)), { label: '数と文字を入れる', desc: `${s.X}を $x$ にする`, fresh: true });
  b.step(eq('y', proPen(l)), { label: '× を省く', desc: '$y=ax$ の形になった。$y$ は $x$ に比例する', why: whyConst(l) });
  if (s.direct) {
    b.add(eq('"終わりの "x', `#b{${N(xe)}}`), {
      label: 'xの終わりを見つける',
      goal: '$x$ が、いくつまで動けるかを考える',
      desc: s.end(Ts),
      fig: scene(1, [], `絵が最後まで進んだところ`),
      tween: (t) => scene(t, [], '絵が進む'),
      ms: 1500,
      fresh: true,
      quiz: choose('$x$ は、いくつまで大きくなる？', `$${N(xe)}$`, [[`$${N(ye)}$`, 'それは $y$ の終わりの値だよ'], [`$${rs}$`, '場面の文で、$x$ が何を表すかを見直そう'], ['どこまでも大きくなる', s.over]]),
    });
  } else {
    b.group({
      label: 'xの終わりを求める',
      goal: '$x$ が、いくつまで動けるかを求める',
      desc: `${s.end(Ts)}。そのときの $x$ は $${N(xe)}$`,
      quiz: choose('$x$ は、いくつまで大きくなる？', `$${N(xe)}$`, [[`$${Ts}$`, 'それは $y$ の終わりの値だよ。$x$ の値を求めよう'], [`$${N(qmul(p.T, l.a))}$`, 'かけるのではなく、わるよ'], ['どこまでも大きくなる', s.over]]),
    });
    b.step(eq(`#c{${Ts}}`, proPen(l)), { label: '終わりの y を入れる', desc: s.end(Ts), fig: scene(1, [], '絵が最後まで進んだところ'), tween: (t) => scene(t, [], '絵が進む'), ms: 1500 });
    b.step(eq('x', `#c{${Ts}}÷#d{${N(l.a)}}`), { label: '両辺を、同じ数でわる', desc: `両辺を $${N(l.a)}$ でわる` });
    b.step(eq('x', `#b{${N(xe)}}`), { label: '終わりの x', desc: `$${N(xe)}$ ${s.ux}で終わる` });
  }
  b.add(ctr(xd), {
    label: 'xの変域を書く',
    goal: '$x$ が動ける範囲を、不等号で書く',
    desc: `$x$ は $0$ から $${N(xe)}$ まで。$0$ も $${N(xe)}$ もふくむので、≦ を使う`,
    fig: scene(0, R.at(1), `x 軸の 0 から ${alt(N(xe))} までに、だいだいの帯`),
    fresh: true,
    why: why('なぜ、変域を考えるの？', '式だけを見ると、$x$ にどんな数も入れられる。でも、**場面には、ありえない数**がある。', [{ text: `$x<0$ のとき：${s.neg}。\n$x>${N(xe)}$ のとき：${s.over}。` }, { lines: ctr(xd), note: '変数がとることのできる値の範囲を、**変域**という' }], '式とグラフを書くときは、変域もいっしょに考えよう。'),
    quiz: choose('$x$ の変域は、どれ？', `$0≦x≦${N(xe)}$`, [[`$0≦x≦${N(ye)}$`, 'それは $y$ のほうだよ'], [`$0<x<${N(xe)}$`, 'はじめ（$0$）と終わりも、ふくむかな'], [`$x≦${N(xe)}$`, '$x$ は、マイナスの数になってもよいかな']]),
  });
  b.add(say(`グラフは、$x=0$ から $x=${N(xe)}$ まで`), {
    label: '変域の中だけを、かく',
    goal: '絵とグラフを、いっしょに動かす',
    desc: `原点から始まり、点 $(${N(xe)}," "${N(ye)})$ で終わる。その先はかかない`,
    fig: scene(1, part(1), `原点から (${alt(N(xe))}, ${alt(N(ye))}) までの線分`),
    tween: (t) => scene(t, part(t), '絵とグラフの点が、同時に進む'),
    ms: 2200,
    fresh: true,
    why: why('その先は、なぜかかないの？', `$x>${N(xe)}$ になることは無いから。${s.over}。`, [{ play: [scene(0, part(0), 'はじめ'), scene(0.5, part(0.5), 'とちゅう'), scene(1, part(1), '終わり')], note: '左の絵が終わると、グラフも終わる', ms: 1000 }]),
    quiz: choose('この場面のグラフは、どんな形？', '原点から始まり、とちゅうで終わる線分', [['どこまでもつづく直線', s.over], ['原点を通らない直線', '$x=0$ のとき、$y$ はいくつかな'], ['とちゅうで曲がる線', '比例のグラフは、まっすぐだよ']]),
  });
  b.add(ctr(yd), {
    label: 'yの変域を書く',
    goal: '$y$ が動く範囲を、グラフから読む',
    desc: `$x=0$ のとき $y=0$、$x=${N(xe)}$ のとき $y=${N(ye)}$`,
    fig: scene(1, [...g.line('f', A, 0, { from: 0, to: X, o: 0.35 }), ...R.at(4)], `y 軸の 0 から ${alt(N(ye))} までに、緑の帯`),
    fresh: true,
    quiz: choose('$y$ の変域は、どれ？', `$0≦y≦${N(ye)}$`, [[`$0≦y≦${N(xe)}$`, 'それは $x$ の変域の数だよ'], [`$0≦y≦${N(l.a)}$`, `$x=${N(xe)}$ を式に入れてみよう`], [`$${N(l.a)}≦y≦${N(ye)}$`, '$x=0$ のとき、$y$ はいくつかな']]),
  });
  return b.done({
    answer: `$y=${proMx(l)}$、$x$ の変域は $0≦x≦${N(xe)}$、$y$ の変域は $0≦y≦${N(ye)}$`,
    check: `終わりの $x=${N(xe)}$ を式に入れると、$y=${N(l.a)}×${N(xe)}=${N(ye)}$。場面の終わりと合っている！`,
    doneGoal: '式と変域が分かった！',
  });
}
export const ctxrMod: Mod<Ctxr> = {
  kind: {
    k: 'ctxr',
    name: '場面の変域',
    group: '変域',
    sub: '水そう・駅まで・動く点',
    form: '{a}\n終わりの量 {0}\n1あたりの量 {1}',
    f: [
      { name: '終わりの量', ops: '.', size: 'm' },
      { name: '1あたりの量', ops: '.', size: 'm' },
    ],
    o: [{ name: '場面', items: SCNS.map((s) => ({ v: s.v, t: s.t })) }],
    ex: [vals('ctxr', [60, 4], ['tank']), vals('ctxr', [960, 80], ['walk']), vals('ctxr', [8, 6], ['dot']), vals('ctxr', [12, 25], ['wire'])],
    note: '水そう：入る量と、毎分の量　駅：道のりと、分速\n針金：長さと、1 m の重さ　動く点：BC と AB の長さ',
  },
  read(v) {
    const s = SCNS.find((x) => x.v === rOpt(v, 0, SCNS.map((q) => q.v)))!,
      o = { pos: true, noFrac: true },
      T = rNum(v.f[0], s.names[0], o),
      r = rNum(v.f[1], s.names[1], o);
    checkSize(s.names[0], T, s.direct ? 200 : 5000, 10);
    checkSize(s.names[1], r, 2000, 10);
    const dec = isDec(...v.f) || s.v === 'dot',
      a = s.rate(r),
      xe = s.direct ? T : qdiv(T, a),
      ye = qmul(a, xe);
    if (!s.direct && qnum(r) >= qnum(T)) throw new UserError('1あたりの量が大きすぎて、すぐに終わってしまいます。もう少し小さい数にしてください');
    if (xe.d > 12 || (xe.d > 1 && xe.n > 200)) throw new UserError('終わりの x が、こまかい分数になります。わりきれる数にしてください');
    if (qnum(ye) > 20000) throw new UserError('終わりの y が大きすぎます。もう少し小さい数にしてください');
    return { k: 'ctxr', s, T, r, l: { a, dec: dec && qdecPlaces(a) >= 0 && qdecPlaces(xe) >= 0 }, xe, ye };
  },
  text: (p) => TITLE[p.s.v](flat(nOf(p.l, p.T)), flat(nOf(p.l, p.r))),
  ask: (p) => ({ text: `${p.s.say(nOf(p.l, p.T), nOf(p.l, p.r))}\n$y$ を $x$ の式で表し、$x$ の変域と $y$ の変域を求めよう。` }),
  start: () => '式と、$x$・$y$ の変域を求める',
  solve: solveCtxr,
};
