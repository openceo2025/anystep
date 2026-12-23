/* 展開STEP：穴うめ。(x+a)(x+□)=x²+△x+○（hole）と、(x±□)²=x²±△x+○（hsq）の解き方。
 * 公式の、どこが和（2倍）で、どこが積（2乗）かを見つけて、逆の計算で □ を求める。因数分解の入口になる問題。 */
import { Q, qadd, qeq, qmul, qneg, type Rat } from '../../core/rational.ts';
import { AreaFig, BoxFig } from '../../figure/areafig.ts';
import type { Scene } from '../../figure/scene.ts';
import { termsOf } from '../../kit/algebra.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { calc, calc0, ctr, eq } from '../../kit/line.ts';
import type { KitSolution, Quiz, WhyBlock } from '../../kit/theme.ts';
import { coefMx, nMx, nTxt, pMx, sMx } from '../../math/num.ts';
import { holeMx, hsqMx, type PHole, type PHsq } from './core.ts';

const $ = (q: Rat): string => `$${nMx(q)}$`;
type Move = { fig: Scene; tween?: (t: number) => Scene; ms?: number };

/* ==== (x+a)(x+□)=x²+△x+○ ==== */

/** 図：どちらも正なら面積の図、負の数があれば、かけ算の表 */
function holeFigs(p: PHole): { start: Scene; look: Move; box: Move; other: Move; end: Move; whyPlay: Scene[] | null; whyFig: Scene } {
  const { a, b } = p,
    F = termsOf(`x${sMx(a)}`),
    G = termsOf(`x${sMx(b)}`),
    s = qadd(a, b),
    prod = p.given === 'prod';
  const at = (i: number, j: number) => (x: number, y: number): boolean => x === i && y === j;
  const mids = (x: number, y: number): boolean => x + y === 1;
  if (a.n > 0 && b.n > 0) {
    /* □ が分かるまでは、うすい区切り線をかかない（線の数で、答えが分かってしまうため） */
    const U = new AreaFig(F, G, { colT: [null, '□'], noTiles: true }),
      K = new AreaFig(F, G);
    const cell = (known: boolean) => (i: number, j: number): string | null => (!i && j && !known ? '□x' : i && j ? (prod || known ? null : '○') : null);
    const sum = { join: 1, sum: coefMx(s, 'x', true), sumLen: nMx(s) },
      un = { join: 1, sum: '△x', sumLen: '△' };
    const start = U.view({ cellT: cell(false) });
    if (prod) {
      const j = K.view(sum);
      return {
        start,
        look: { fig: U.view({ cellT: cell(false), hot: at(1, 1) }) },
        box: { fig: K.view({ hot: at(1, 1) }) },
        other: { fig: j, tween: K.joining(j), ms: 1700 },
        end: { fig: j },
        whyPlay: [start, U.view({ join: 0.5, cellT: cell(false) }), U.view({ ...un, cellT: cell(false) })],
        whyFig: start,
      };
    }
    const j = U.view({ ...sum, cellT: (i, q) => (i && q ? '○' : null) });
    return {
      start,
      look: { fig: j, tween: (t) => (t >= 1 ? j : U.view({ join: t, cellT: cell(false) })), ms: 1700 },
      box: { fig: K.view({ ...sum, cellT: (i, q) => (i && q ? '○' : null) }) },
      other: { fig: K.view({ hot: at(1, 1) }), tween: (t) => (t >= 1 ? K.view({ hot: at(1, 1) }) : K.view({ join: 1 - t, cellT: (i, q) => (i && q ? '○' : null) })), ms: 1500 },
      end: { fig: K.view() },
      whyPlay: [start, U.view({ join: 0.5, cellT: cell(false) }), U.view({ ...un, cellT: cell(false) })],
      whyFig: start,
    };
  }
  const U = new BoxFig(F, G, { colT: [null, '+□'] }),
    K = new BoxFig(F, G);
  const c = (known: boolean) => (i: number, j: number): string | null => (!i && j && !known ? '□x' : i && j && !prod && !known ? '○' : null);
  return {
    start: U.view({ cellT: c(false) }),
    look: { fig: U.view({ cellT: c(false), hot: prod ? at(1, 1) : mids }) },
    box: { fig: K.view({ cellT: (i, j) => (i && j && !prod ? '○' : null), hotHead: { col: 1 } }) },
    other: { fig: K.view({ hot: prod ? mids : at(1, 1) }) },
    end: { fig: K.view() },
    whyPlay: null,
    whyFig: U.view({ cellT: c(false), hot: mids }),
  };
}

export function solveHole(p: PHole): KitSolution {
  const { a, b } = p,
    s = qadd(a, b),
    m = qmul(a, b),
    prod = p.given === 'prod',
    v = prod ? m : s,
    { L, R } = holeMx(p),
    other = prod ? '△' : '○',
    o = prod ? s : m,
    pa = pMx(a);
  const G = holeFigs(p),
    b1 = steps();
  b1.start(ctr(`${L}=${R}`), {
    label: '問題の式',
    goal: '左と右をくらべて、□ から順に求める',
    desc: `左の式を展開すると、右の式になる。まず □、つぎに ${other} を求める`,
    fig: G.start,
    why: why(
      '穴うめは、何から考えるの？',
      '左の式を展開したら、**どこがどうなるか**を思い出す。数の分かっている所から、順にうめていく。',
      [
        { lines: [calc0('(x+2)(x+5)'), calc('x^2+(2+5)x+2×5'), calc('x^2+7x+10')], note: 'たとえば、この展開では、$7$ が和、$10$ が積' },
        { text: `この問題で分かっているのは、${prod ? `**数の項**の ${$(v)}` : `$x$ の**係数**の ${$(v)}`}。ここから □ が決まる。` },
      ],
      'なんとなく数を入れてためすより、公式とくらべるほうが、早くて確実だよ。',
    ),
  });
  b1.add([ctr('(x+#c{a})(x+#d{b})=x^2+(#c{a}+#d{b})x+#c{a}#d{b}'), ctr(`#c{a}"→"#c{${nMx(a)}}"、　"#d{b}"→"#d{□}`)], {
    label: '公式とくらべる',
    goal: '和の所と、積の所を見つける',
    desc: `$x$ の係数は $${nMx(a)}$ と □ の**和**、数の項は**積**`,
    ...G.look,
    why: why(
      '和と積は、どこから出てくるの？',
      '$x$ のつく部分は2つあるので、**たす**。角の部分は、たてとよこの数を**かける**。',
      [
        G.whyPlay ? { play: G.whyPlay, note: `$x$ の長方形2つを合わせた長さが △、角の面積が ○` } : { fig: G.whyFig, note: `$x$ のつくますは2つ。$${nMx(a)}x$ と □$x$ をたしたものが、$x$ の項になる` },
        { lines: [calc0(L), calc(`x^2+□x${coefMx(a, 'x', false)}+${pa}×□`), calc(`x^2+(${nMx(a)}+□)x+${pa}×□`)] },
      ],
      '「まん中が和、おわりが積」。反対にしないように。',
    ),
    quiz: prod
      ? choose(`数の項の ${$(v)} は、どうやってできた数？`, `${$(a)} と □ の**積**`, [
          [`${$(a)} と □ の**和**`, '和になるのは、$x$ の係数のほうだよ'],
          [`${$(a)} と □ の**差**`, '公式の右側を見てみよう。おわりは $ab$ だよ'],
        ])
      : choose(`$x$ の係数の ${$(v)} は、どうやってできた数？`, `${$(a)} と □ の**和**`, [
          [`${$(a)} と □ の**積**`, '積になるのは、数の項のほうだよ'],
          [`${$(a)} と □ の**差**`, '公式の右側を見てみよう。$x$ の係数は $a+b$ だよ'],
        ]),
  });
  b1.group({
    label: '□ を求める',
    goal: prod ? `かけて ${nTxt(v)} になる数をさがす` : `たして ${nTxt(v)} になる数をさがす`,
    desc: prod ? `$${pa}×□=${nMx(v)}$ だから、わり算で求める` : `$${nMx(a)}+□=${nMx(v)}$ だから、ひき算で求める`,
    quiz: quizB(a, b, v, prod),
  });
  b1.step(prod ? eq(`${pa}×□`, nMx(v)) : eq(`${nMx(a)}+□`, nMx(v)), {
    label: prod ? '積の式を立てる' : '和の式を立てる',
    desc: prod ? `数の項は積だから、$${pa}$ と □ をかけると ${$(v)}` : `$x$ の係数は和だから、$${nMx(a)}$ と □ をたすと ${$(v)}`,
    fresh: true,
    why: prod
      ? why(
          'なぜ、わり算で求められるの？',
          'かけ算の**逆の計算**は、わり算。',
          [{ lines: [ctr('3×□=12'), ctr('□=12÷3=4')], note: '面積 $12$ を、たて $3$ でわると、よこの長さが出るのと同じ' }, ...(v.n < 0 || a.n < 0 ? [{ lines: ctr(`${nMx(v)}÷${pa}=${nMx(b)}`), note: '符号も、わり算のきまりどおり。同じ符号なら $+$、ちがう符号なら $-$' } as WhyBlock] : [])],
          `求めたら、かけてたしかめよう。$${pa}×${pMx(b)}=${nMx(v)}$`,
        )
      : why(
          'なぜ、ひき算で求められるの？',
          'たし算の**逆の計算**は、ひき算。',
          [{ lines: [ctr('3+□=8'), ctr('□=8-3=5')], note: '合わせた長さ $8$ から $3$ をとると、残りが出るのと同じ' }, ...(v.n < 0 || a.n < 0 ? [{ lines: ctr(`${nMx(v)}-${pa}=${nMx(b)}`), note: a.n < 0 ? '負の数をひくときは、符号を変えてたす' : '答えが負の数になることもある' } as WhyBlock] : [])],
          `求めたら、たしてたしかめよう。$${nMx(a)}+${pMx(b)}=${nMx(v)}$`,
        ),
  });
  b1.step(prod ? eq('□', `${nMx(v)}÷${pa}`) : eq('□', `${nMx(v)}-${pa}`), { label: prod ? 'わり算になおす' : 'ひき算になおす', desc: prod ? 'かけ算の逆は、わり算' : 'たし算の逆は、ひき算' });
  b1.step(eq('□', `#d{${nMx(b)}}`), { label: '□ を求める', desc: `□ は ${$(b)}${b.n < 0 ? `。$x+(${nMx(b)})$ は、$x${sMx(b)}$ のこと` : ''}`, ...G.box });
  b1.group({
    label: `${other} を求める`,
    goal: prod ? '2つの数の和を計算する' : '2つの数の積を計算する',
    desc: prod ? `$x$ の係数は、${$(a)} と ${$(b)} の和` : `数の項は、${$(a)} と ${$(b)} の積`,
    quiz: choose(`${other} にあてはまる数は、どれ？`, $(o), [
      [$(prod ? m : s), prod ? '$x$ の係数は、積ではなく和だよ' : '数の項は、和ではなく積だよ'],
      [$(prod ? qadd(a, qneg(b)) : qneg(o)), prod ? '□ の符号も、いっしょに見よう' : '符号を、もう一度たしかめよう'],
      [$(qneg(o)), '符号を、もう一度たしかめよう'],
      [$(qadd(o, Q(1))), 'もう一度、計算してみよう'],
    ]),
  });
  b1.step(eq(other, prod ? `${nMx(a)}+${pMx(b)}` : `${pa}×${pMx(b)}`), { label: prod ? '和の式を立てる' : '積の式を立てる', desc: prod ? `${other} は、${$(a)} と、求めた □ の和` : `${other} は、${$(a)} と、求めた □ の積`, fresh: true });
  b1.step(eq(other, nMx(o)), {
    label: `${other} を求める`,
    desc: `$${prod ? `${nMx(a)}+${pMx(b)}` : `${pa}×${pMx(b)}`}=${nMx(o)}$`,
    ...G.other,
    why: why('合っているかを、たしかめるには？', '$x$ に数を入れて、左と右が**同じ値**になるかを見る。', [{ lines: [ctr(`"左："　(1${sMx(a)})(1${sMx(b)})=${nMx(qmul(qadd(Q(1), a), qadd(Q(1), b)))}`), ctr(`"右："　1${sMx2(s)}${sMx(m)}=${nMx(qadd(qadd(Q(1), s), m))}`)], note: '$x=1$ を入れてみた。同じ値になったので、合っている' }], '展開した式は、もとの式と**いつも等しい**。だから、どんな数を入れても同じ値になるよ。'),
  });
  const mid = coefMx(s, 'x', false);
  b1.add(ctr(`(x${sMx(a)})(x#d{${sMx(b)}})=x^2${mid}${sMx(m)}`), {
    label: '式を完成させる',
    goal: '求めた数を入れて、式をたしかめる',
    desc: `□ に ${$(b)}、${other} に ${$(o)} を入れると、左と右がぴったり合う`,
    fresh: true,
    ...G.end,
  });
  return b1.done({
    answer: `□ は ${$(b)}、${other} は ${$(o)}`,
    check: `展開してみると、\n$(x${sMx(a)})(x${sMx(b)})=x^2${mid}${sMx(m)}$\nもとの式の右側と、同じになった！`,
    doneGoal: `□ と ${other} が分かった！`,
  });
}
/** 0 のときは書かない符号つきの数 */
const sMx2 = (q: Rat): string => (q.n === 0 ? '' : sMx(q));
function quizB(a: Rat, b: Rat, v: Rat, prod: boolean): Quiz[] {
  return choose('□ にあてはまる数は、どれ？', $(b), [
    [$(qneg(b)), '符号も合うかな？ 式に入れて、たしかめてみよう'],
    [$(prod ? qadd(v, qneg(a)) : qmul(v, a)), prod ? `数の項は積だよ。${$(a)} に何をかけると ${$(v)} になる？` : `$x$ の係数は和だよ。${$(a)} に何をたすと ${$(v)} になる？`],
    [$(prod ? qmul(v, a) : qadd(v, a)), prod ? '逆の計算は、わり算だよ' : '逆の計算は、ひき算だよ'],
    [$(v), `${$(v)} は、${$(a)} と □ から**できた**数だよ`],
  ]);
}

/* ==== (x±□)²=x²±△x+○ ==== */

export function solveHsq(p: PHsq): KitSolution {
  const { r, neg } = p,
    two = qmul(Q(2), r),
    sq = qmul(r, r),
    g = p.given === 'mid',
    v = g ? two : sq,
    o = g ? sq : two,
    other = g ? '○' : '△',
    { L, R } = hsqMx(p),
    sg = neg ? '-' : '+';
  const F = termsOf(`x${sg}${nMx(r)}`),
    pens = { colPen: ['k', 'c'] as const },
    U = new AreaFig(F, F, { rowT: [null, '□'], colT: [null, '□'], noTiles: true, ...pens }),
    K = new AreaFig(F, F, pens);
  /* ますの文字：分かっていない所は □x・○ */
  const un = (i: number, j: number): string | null => (i + j === 1 ? `${neg ? '-' : ''}□x` : i && j ? (g ? '○' : null) : null);
  const mids = (i: number, j: number): boolean => i + j === 1,
    last = (i: number, j: number): boolean => i + j === 2;
  const start = U.view({ cellT: un }),
    unJoin = { join: 1, sum: `${neg ? '-' : ''}${g ? coefMx(two, 'x', true) : '△x'}`, sumLen: g ? nMx(two) : '△' },
    look = g ? U.view({ ...unJoin, cellT: (i, j) => (i && j ? '○' : null) }) : U.view({ cellT: un, hot: last });
  const joined = K.view({ join: 1, sum: `${neg ? '-' : ''}${coefMx(two, 'x', true)}`, sumLen: nMx(two) });
  const b = steps();
  b.start(ctr(`${L}=${R}`), {
    label: '問題の式',
    goal: '左と右をくらべて、□ から順に求める',
    desc: `左の式を展開すると、右の式になる。まず □、つぎに ${other} を求める`,
    fig: start,
    why: why(
      '2乗の展開は、どんな形になる？',
      'まん中は **2倍**、おわりは **2乗**。',
      [
        { lines: [calc0(`(x${sg}3)^2`), calc(`x^2${sg}2×3×x+3^2`), calc(`x^2${sg}6x+9`)], note: 'たとえば、この展開では、$6$ が $3$ の2倍、$9$ が $3$ の2乗' },
        { text: `この問題で分かっているのは、${g ? `$x$ の**係数**の ${$(v)}` : `**数の項**の ${$(v)}`}。ここから □ が決まる。` },
      ],
      '□ には、2か所とも**同じ数**が入るよ。',
    ),
  });
  b.add([ctr(`(x${sg}#c{a})^2=x^2${sg}2#c{a}x+#c{a^2}`), ctr('#c{a}"→"#c{□}')], {
    label: '公式とくらべる',
    goal: '2倍の所と、2乗の所を見つける',
    desc: '$x$ の係数は □ の**2倍**、数の項は □ の**2乗**',
    fig: look,
    ...(g ? { tween: (t: number) => (t >= 1 ? look : U.view({ join: t, cellT: un })), ms: 1700 } : {}),
    why: why(
      '2倍と2乗は、どこから出てくるの？',
      `たて □、よこ $x$ の長方形が**2つ**${neg ? '（ひく帯が2本）' : ''}。角は、1辺が □ の正方形。`,
      [{ play: neg ? [start, U.view({ cellT: un, hot: mids }), U.view({ cellT: un, hot: last })] : [start, U.view({ join: 0.5, cellT: un }), U.view({ ...unJoin, sum: '△x', sumLen: '△', cellT: un })], note: neg ? '同じ帯が2本と、角の正方形' : '同じ長方形が2つだから、まん中は2倍' }],
      `おわりの数は、いつも ＋。$-$ の公式でも、2乗した数は**正の数**だよ。`,
    ),
    quiz: g
      ? choose(`$x$ の係数の ${$(v)} は、どうやってできた数？`, '□ の**2倍**', [
          ['□ の**2乗**', '2乗になるのは、数の項のほうだよ'],
          ['□ と**同じ数**', '同じ大きさの長方形は、いくつあった？'],
        ])
      : choose(`数の項の ${$(v)} は、どうやってできた数？`, '□ の**2乗**', [
          ['□ の**2倍**', '2倍になるのは、$x$ の係数のほうだよ'],
          ['□ と**同じ数**', '角の正方形の面積は、1辺×1辺だよ'],
        ]),
  });
  b.group({
    label: '□ を求める',
    goal: g ? `2倍して ${nTxt(v)} になる数をさがす` : `2回かけて ${nTxt(v)} になる正の数をさがす`,
    desc: g ? `$2×□=${nMx(v)}$ だから、$2$ でわる` : `$□×□=${nMx(v)}$ になる正の数は ${$(r)}`,
    quiz: choose('□ にあてはまる正の数は、どれ？', $(r), [
      g ? [$(v), '同じ長方形が2つで、この数だよ。1つぶんは？'] : [$(Q(v.n, v.d * 2)), '$2$ でわるのではなく、2回かけて、この数になる数をさがそう'],
      g ? [$(qmul(v, Q(2))), '2倍した数が、もう出ているよ。逆の計算をしよう'] : [$(v), '□ を2回かけた数が、これだよ'],
      [$(qadd(r, Q(1))), g ? '2倍して、たしかめてみよう' : '2回かけて、たしかめてみよう'],
    ]),
  });
  if (g) {
    b.step(eq('2×□', nMx(v)), {
      label: '2倍の式を立てる',
      desc: `$x$ の係数は、□ の2倍`,
      fresh: true,
      why: why('なぜ、2でわるの？', '同じ長方形が**2つ**あるから。1つぶんは、半分になる。', [{ fig: joined, note: `合わせて $${coefMx(two, 'x', true)}$ だから、1つは $${coefMx(two, 'x', true)}÷2=${coefMx(r, 'x', true)}$` }], '2乗の形を作るときは、「$x$ の係数の**半分**」。二次方程式でも使うよ。'),
    });
    b.step(eq('□', `${nMx(v)}÷2`), { label: '2でわる', desc: '2倍の逆は、$2$ でわる' });
  } else {
    b.step(eq('□×□', nMx(v)), {
      label: '2乗の式を立てる',
      desc: '数の項は、□ を2回かけた数',
      fresh: true,
      why: why(
        '何の2乗かは、どうさがすの？',
        '同じ数を2回かけた数を、小さいほうから思い出してみよう。',
        [{ lines: [ctr('2^2=4　3^2=9　4^2=16　5^2=25'), ctr('6^2=36　7^2=49　8^2=64　9^2=81'), ctr('10^2=100　11^2=121　12^2=144')] }, ...(r.d > 1 ? [{ text: '分数のときは、分母と分子を、べつべつに考える。' } as WhyBlock] : [])],
        'この「2乗の数」をおぼえておくと、因数分解や平方根でも役に立つよ。',
      ),
    });
    b.step(eq('□×□', `${nMx(r)}×${nMx(r)}`), { label: '同じ数の積にする', desc: `${$(v)} は、${$(r)} を2回かけた数` });
  }
  b.step(eq('□', `#c{${nMx(r)}}`), { label: '□ を求める', desc: `□ は ${$(r)}`, fig: g ? K.view({ join: 1, sum: `${neg ? '-' : ''}${coefMx(two, 'x', true)}`, sumLen: nMx(two), cellT: (i, j) => (i && j ? '○' : null) }) : K.view({ hot: last }) });
  b.group({
    label: `${other} を求める`,
    goal: g ? '□ の2乗を計算する' : '□ の2倍を計算する',
    desc: g ? `数の項は、${$(r)} の2乗` : `$x$ の係数は、${$(r)} の2倍`,
    quiz: choose(`${other} にあてはまる数は、どれ？`, $(o), [
      [$(g ? two : sq), g ? '数の項は、2倍ではなく2乗だよ' : '$x$ の係数は、2乗ではなく2倍だよ'],
      [$(r), g ? '角の正方形の面積は、1辺×1辺だよ' : '同じ長方形は、いくつあった？'],
      [$(qadd(o, Q(1))), 'もう一度、計算してみよう'],
    ]),
  });
  b.step(eq(other, g ? pw(r) : `2×${nMx(r)}`), { label: g ? '2乗の式を立てる' : '2倍の式を立てる', desc: g ? `○ は、${$(r)} を2回かけた数` : `△ は、${$(r)} の2倍`, fresh: true });
  const back = K.view({ hot: last });
  b.step(eq(other, nMx(o)), {
    label: `${other} を求める`,
    desc: g ? `$${nMx(r)}×${nMx(r)}=${nMx(o)}$` : `$2×${nMx(r)}=${nMx(o)}$`,
    ...(g ? { fig: back, tween: (t: number) => (t >= 1 ? back : K.view({ join: 1 - t, cellT: (i, j) => (i && j ? '○' : null) })), ms: 1500 } : { fig: joined, tween: K.joining(joined), ms: 1700 }),
    why: why('合っているかを、たしかめるには？', '$x$ に数を入れて、左と右が**同じ値**になるかを見る。', [checkLines(p, two, sq)], 'どんな数を入れても、左と右は同じ値になるよ。'),
  });
  b.add(ctr(`(x${sg}#c{${nMx(r)}})^2=x^2${sg}${coefMx(two, 'x', true)}+${nMx(sq)}`), {
    label: '式を完成させる',
    goal: '求めた数を入れて、式をたしかめる',
    desc: `□ に ${$(r)}、${other} に ${$(o)} を入れると、左と右がぴったり合う`,
    fresh: true,
    fig: g ? K.view() : joined,
  });
  return b.done({
    answer: `□ は ${$(r)}、${other} は ${$(o)}`,
    check: `展開してみると、\n$(x${sg}${nMx(r)})^2=x^2${sg}${coefMx(two, 'x', true)}+${nMx(sq)}$\nもとの式の右側と、同じになった！`,
    doneGoal: `□ と ${other} が分かった！`,
  });
}
const pw = (r: Rat): string => (r.d === 1 ? `${nMx(r)}^2` : `(${nMx(r)})^2`);
function checkLines(p: PHsq, two: Rat, sq: Rat): WhyBlock {
  /* 0 にならない数をえらぶ */
  const x = qeq(p.r, Q(1)) && p.neg ? Q(2) : Q(1),
    side = qadd(x, p.neg ? qneg(p.r) : p.r),
    mid = qmul(two, x);
  return {
    lines: [ctr(`"左："　(${nMx(x)}${p.neg ? '-' : '+'}${nMx(p.r)})^2=${nMx(qmul(side, side))}`), ctr(`"右："　${nMx(qmul(x, x))}${p.neg ? '-' : '+'}${nMx(mid)}+${nMx(sq)}=${nMx(qmul(side, side))}`)],
    note: `$x=${nMx(x)}$ を入れてみた。同じ値になったので、合っている`,
  };
}
