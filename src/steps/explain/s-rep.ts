/* 数を文字の式で表す（rep・rdr）、式からどんな数かを読み取る（look・pick）。
 *
 * 見せ方：具体的な数で「組」「けた」「となりとの差」を図にして、変わる所だけを文字にする。 */
import { UserError } from '../../core/step.ts';
import { choose, steps, why, type Ng } from '../../kit/build.ts';
import { expand, itemsOf, type Group, type Term } from '../../kit/algebra.ts';
import { calc, calc0, ctr, say, type Line } from '../../kit/line.ts';
import type { Quiz, Why } from '../../kit/theme.ts';
import { nodesStr, rInt, rOpt, rPoly, vals, type Vals } from '../../kit/vals.ts';
import { chooseVal } from '../../kit/value.ts';
import { sMx } from '../../math/num.ts';
import { plain } from '../../math/m.ts';
import { pvars, type Poly } from '../../math/poly.ts';
import type { Pen, Scene } from '../../figure/scene.ts';
import { constOf, divBy, letGcd, mod, multi, mxOf, noConst, par, pol, Shiki, type Job, type Part } from './core.ts';
import { bars, blocks, sticks } from './figs.ts';
import { kindOf, listMx, seqNg } from './s-sum.ts';
import { tab, whyEven, whyInt, whyPlace, whyTry, whyTwo } from './whys.ts';

/* ---- 数を文字で表す ---- */

interface Rep {
  /** えらぶときの名前 */
  t: string;
  title: string;
  /** 文字の決めかた（「$n$ を整数とする。」） */
  let: string;
  /** はじめの図・例・答えの図 */
  figs: [Scene, Scene, Scene];
  /** 具体的な数で考えた行 */
  ex: { lines: Line[]; desc: string; quiz: Quiz[] };
  /** 途中の1手（文字を入れる前の言葉の式） */
  midl: { label: string; goal: string; desc: string; lines: Line[]; quiz: Quiz[]; why: Why };
  ans: string;
  ng: Ng[];
  desc: string;
  why: Why;
  check: string;
}

const twoB = (a: [number, number], b: [number, number], q = 2): Scene => blocks(q, [{ id: 'a', cols: a[0], r: a[1], t: `${q * a[0] + a[1]}` }, { id: 'b', cols: b[0], r: b[1], t: `${q * b[0] + b[1]}` }], 'two', `${q * a[0] + a[1]} と ${q * b[0] + b[1]} を、${q} 個ずつの組に分けた図`);
const seqBars = (k: number, step: number, off: number, base: string, tops: string[], alt: string): Scene => bars({ k, step, off, base, tops, stage: 'up', alt });

/** 連続する数 */
function repSeq(c: 'int' | 'even' | 'odd' | 'm3', k: number, name: string): Rep {
  const q = c === 'int' ? 1 : c === 'm3' ? 3 : 2,
    r = c === 'odd' ? 1 : 0;
  const n0 = c === 'int' ? 4 : 2;
  const v = (i: number, n = n0): number => q * n + r + q * i;
  const e = (i: number): string => mxOf(pol({ n: q, '': r + q * i }));
  const all = Array.from({ length: k }, (_, i) => i);
  const nums = seqBars(k, q, 0, `${v(0)}`, all.map((i) => `${v(i)}`), `${all.map((i) => v(i)).join('、')} を表す棒`);
  const half = seqBars(k, q, r, q === 1 ? 'n' : `${q}n`, all.map((i) => (i ? '"？"' : e(0))), 'いちばん小さい数だけを文字にした棒');
  const done = seqBars(k, q, r, q === 1 ? 'n' : `${q}n`, all.map(e), `${name}を文字で表した棒`);
  return {
    t: name,
    title: name,
    let: '$n$ を整数とする。',
    figs: [nums, half, done],
    ex: {
      lines: all.slice(1).map((i) => calc0(`${v(i)}=${v(0)}+${q * i}`)),
      desc: `$${all.map((i) => v(i)).join(', ')}$ は、$${q}$ ずつ大きくなっている`,
      quiz: choose(`$${all.map((i) => v(i)).join(', ')}$ は、いくつずつ大きくなっている？`, `$${q}$ ずつ`, [[`$${q === 1 ? 2 : 1}$ ずつ`, 'となりどうしの差を、計算してみよう'], [`$${v(0)}$ ずつ`, `$${v(1)}-${v(0)}$ は、いくつかな？`]]),
    },
    midl: {
      label: 'はじめの数を表す',
      goal: 'いちばん小さい数を、文字で表す',
      desc: q === 1 ? 'いちばん小さい整数を $n$ とする' : c === 'odd' ? '奇数は、2の倍数より 1 大きい数。だから $2n+1$' : `${q}の倍数は、$${q}×$（整数）。だから $${q}n$`,
      lines: [say(q === 1 ? 'いちばん小さい数を $n$ とする。' : `いちばん小さい${c === 'even' ? '偶数' : c === 'odd' ? '奇数' : '3の倍数'}は、$${e(0)}$ と表せる。`)],
      quiz: q === 1 ? [] : choose(`いちばん小さい${c === 'even' ? '偶数' : c === 'odd' ? '奇数' : '3の倍数'}を、整数 $n$ で表すと？`, `$${e(0)}$`, [
        [`$n$`, `$n$ だけだと、どんな整数にもなってしまうよ`],
        c === 'odd' ? ['$2n$', '$n=1, 2, 3$ を入れると、どんな数になる？'] : [`$n+${q}$`, `$n=1$ を入れて、たしかめよう`],
        [`$${q}n+${r ? 2 : 1}$`, '$n=1, 2, 3$ を入れると、どんな数になる？'],
      ]),
      why: c === 'int' ? why('なぜ、文字で表すの？', '$n$ は「どんな整数でも入る箱」。1つの式で、すべての場合をいっぺんに表せる。', [{ fig: tab([['n', 'n', 'n+1'], ['4', '4', '5'], ['10', '10', '11'], ['99', '99', '100']], 'n にいろいろな数を入れた表'), note: '$n$ を1つ決めるたびに、連続する整数の組が1つできる' }]) : c === 'm3' ? why('なぜ、3n と表せるの？', '3の倍数は、3 に整数をかけた数。その整数を $n$ とする。', [{ fig: tab([['n', '3n'], ['0', '0'], ['1', '3'], ['2', '6'], ['7', '21']], 'n と 3n の表'), note: '$n$ に整数を入れると、いつも3の倍数になる' }]) : whyEven(),
    },
    ans: listMx(all.map(e)),
    ng: seqNg(c, k),
    desc: `$${q}$ ずつたしていく`,
    why: why('なぜ、同じ文字 n を使うの？', '「連続する」という関係があるから。はじめの数が決まれば、残りの数も決まる。', [
      { fig: tab([all.map(e), ...[1, 3, 10].map((n) => all.map((i) => `${v(i, n)}`))], `n に 1、3、10 を入れた表`), note: '$n=1, 3, 10$ を入れた表。どれも、連続する数になっている' },
      { text: '関係のない2つの数のときは、$m$ と $n$ のように、文字を分けるよ。' },
    ], q > 1 ? `$${q}n$ の次は $${2 * q}n$ ではない。$${2 * q}n$ は、$${q}n$ の2倍だよ。` : '$n$ の次は $2n$ ではない。$2n$ は、$n$ の2倍だよ。'),
    check: `$n=7$ を入れると、$${all.map((i) => v(i, 7)).join(', ')}$。たしかに、${name}になっている。`,
  };
}
/** 関係のない2つの数 */
function repTwo(r1: number, r2: number, name: string): Rep {
  const e = (r: number, v: string): string => mxOf(pol({ [v]: 2, '': r }));
  const na = r1 ? '奇数' : '偶数',
    nb = r2 ? '奇数' : '偶数';
  const [a, b] = [4 + r1, 6 + r2];
  const eq = (v: number, r: number): string => `${v}=2×${(v - r) / 2}${r ? '+1' : ''}`;
  return {
    t: name,
    title: name,
    let: '$m$、$n$ を整数とする。',
    figs: [twoB([2, r1], [3, r2]), blocks(2, [{ id: 'a', cols: 'm', r: r1, t: e(r1, 'm') }, { id: 'b', cols: 3, r: r2, t: '"？"' }], 'two', '1つめだけを文字で表した図'), blocks(2, [{ id: 'a', cols: 'm', r: r1, t: e(r1, 'm') }, { id: 'b', cols: 'n', r: r2, t: e(r2, 'n') }], 'two', '2つの数を、2個ずつの組で表した図')],
    ex: {
      lines: [calc0(eq(a, r1)), calc0(eq(b, r2))],
      desc: r1 || r2 ? '偶数は2個ずつの組にぴったり分かれる。奇数は、組にすると 1 余る' : 'どちらも、2個ずつの組に、ぴったり分かれる',
      quiz: choose(`$${b}$ を、2個ずつの組に分けると？`, r2 ? '3組と、1個余る' : '3組で、ぴったり', [[r2 ? '3組で、ぴったり' : '2組と、2個余る', `2個ずつ、線でかこんで数えてみよう`], [r2 ? '2組と、1個余る' : '3組と、1個余る', `$2×3$ は、いくつかな？`]]),
    },
    midl: {
      label: '1つめを文字で表す',
      goal: '組の数を、文字にする',
      desc: `組の数を $m$ とすると、${na}は $${e(r1, 'm')}$`,
      lines: [say(`1つめの${na}は、$${e(r1, 'm')}$ と表せる。`)],
      quiz: choose(`2個ずつの組が $m$ 組${r1 ? 'と、1個' : ''}。何個？`, `$${e(r1, 'm')}$`, [[`$m+${2 + r1}$`, '1組に2個ある。2 が $m$ 個分だよ'], [r1 ? '$2m$' : '$2m+1$', '余りがあるか、図で見なおそう'], ['$m$', '$m$ は組の数。1組に、何個入っている？']]),
      why: whyEven(),
    },
    ans: `$${e(r1, 'm')}$、$${e(r2, 'n')}$`,
    ng: [
      [`$${e(r1, 'm')}$、$${e(r2, 'm')}$`, r1 === r2 ? 'これだと、2つがいつも同じ数になってしまうよ' : 'これだと、いつもとなりどうしの数になってしまうよ'],
      [`$${e(r1, 'm')}$、$${e(r1 + 2, 'm')}$`, '「連続する」とは書いていないよ。2つの数に、関係はあるかな？'],
      [`$${e(r1, 'm')}$、$${e(1 - r2, 'n')}$`, `2つめは${nb}だよ。余りはあるかな？`],
    ],
    desc: '2つめは、1つめと関係がない。だから、別の文字 $n$ を使う',
    why: whyTwo((n) => 2 * n + r1, (n) => 2 * n + r2, e(r1, 'm'), e(r2, 'n'), r1 === r2 ? '同じ数どうし' : 'となりどうし', 2, 5),
    check: `$m=5$、$n=1$ なら、$${10 + r1}$ と $${2 + r2}$。$m$ と $n$ を変えれば、どんな組でも表せる。`,
  };
}
/** けたの数 */
function repDig(n: 2 | 3): Rep {
  const three = n === 3;
  const s = (k: 0 | 1 | 2): Scene => {
    if (!three) return k === 0 ? sticks(3, 5, 'one', { ta: '"3 本"', tb: '"5 個"' }) : k === 1 ? sticks(3, 5, 'one', { ta: '10×3', tb: '5' }) : sticks(3, 5, 'one', { ta: '10×a', tb: 'b' });
    const row = k === 0 ? ['2', '4', '7'] : k === 1 ? ['100×2', '10×4', '7'] : ['100a', '10b', 'c'];
    return tab([['百の位', '十の位', '一の位'], row.map((v, i) => ({ v, pen: (['a', 'c', 'b'] as Pen[])[i], bold: true }))], '百の位、十の位、一の位に分けた表', { rowH: 40, size: 18 });
  };
  const name = three ? '3けたの自然数' : '2けたの自然数';
  return {
    t: name,
    title: name,
    let: three ? '百の位を $a$、十の位を $b$、一の位を $c$ とする。' : '十の位を $a$、一の位を $b$ とする。',
    figs: [s(0), s(1), s(2)],
    ex: {
      lines: [calc0(three ? '247=200+40+7' : '35=30+5')],
      desc: three ? '$247$ は、$200$ と $40$ と $7$ を合わせた数' : '$35$ は、$30$ と $5$ を合わせた数',
      quiz: choose(three ? '$247$ の、百の位の 2 が表す大きさは？' : '$35$ の、十の位の 3 が表す大きさは？', three ? '$200$' : '$30$', [[three ? '$2$' : '$3$', three ? '百の位の 2 は、100 が2つという意味だよ' : '十の位の 3 は、10 が3つという意味だよ'], [three ? '$20$' : '$300$', 'どの位の数字か、もう一度見よう']]),
    },
    midl: {
      label: 'かけ算で書く',
      goal: '位の数字と、その大きさを分けて書く',
      desc: three ? '百の位の数字には 100、十の位の数字には 10 がかかっている' : '十の位の数字には、10 がかかっている',
      lines: [calc0(three ? '247=100×#a{2}+10×#c{4}+#b{7}' : '35=10×#a{3}+#c{5}')],
      quiz: chooseVal(three ? '$247$ を、位の数字 2、4、7 で表すと？' : '$35$ を、位の数字 3 と 5 で表すと？', three ? '$100×2+10×4+7$' : '$10×3+5$', three ? [['$2×4×7$', '計算すると、247 になるかな？'], ['$2+4+7$', 'それは、位の数字をたした数だね'], ['$100×2+4+7$', '十の位の 4 は、10 が4つという意味だよ']] : [['$3×5$', '計算すると、35 になるかな？'], ['$3+5$', 'それは、位の数字をたした数だね'], ['$10×5+3$', 'それだと 53 になってしまうよ']]),
      why: whyPlace(3, 5),
    },
    ans: three ? '$100a+10b+c$' : '$10a+b$',
    ng: three ? [['$abc$', '文字をならべると、$a×b×c$ という意味になるよ'], ['$a+b+c$', 'それは、位の数字をたした数だね'], ['$100a+b+c$', '十の位の数字には、何がかかっている？']] : [['$ab$', '文字をならべると、$a×b$ という意味になるよ'], ['$a+b$', 'それは、位の数字をたした数だね'], ['$10b+a$', '十の位は、どちらの文字かな？']],
    desc: '数字の所を文字に変えて、× を省く',
    why: why('なぜ、a や b に使える数が決まっているの？', '位の数字は、0 から 9 までの整数。いちばん上の位は、0 にならない。', [{ text: three ? '$a$ は 1 から 9、$b$ と $c$ は 0 から 9 の整数。' : '$a$ は 1 から 9、$b$ は 0 から 9 の整数。' }, { lines: three ? [calc0('a=5, b=0, c=8'), calc0('100×5+10×0+8=508')] : [calc0('a=6, b=0'), calc0('10×6+0=60')], note: '0 が入っても、式はそのまま使える' }]),
    check: three ? '$a=5$、$b=0$、$c=8$ なら、$100×5+10×0+8=508$。位の数字の順にならぶ。' : '$a=7$、$b=2$ なら、$10×7+2=72$。位の数字の順にならぶ。',
  };
}
const REP = {
  int2: () => repSeq('int', 2, '連続する2つの整数'),
  int3: () => repSeq('int', 3, '連続する3つの整数'),
  even2: () => repSeq('even', 2, '連続する2つの偶数'),
  odd2: () => repSeq('odd', 2, '連続する2つの奇数'),
  odd3: () => repSeq('odd', 3, '連続する3つの奇数'),
  m32: () => repSeq('m3', 2, '連続する2つの3の倍数'),
  ee: () => repTwo(0, 0, '2つの偶数'),
  oo: () => repTwo(1, 1, '2つの奇数'),
  eo: () => repTwo(0, 1, '偶数と奇数'),
  d2: () => repDig(2),
  d3: () => repDig(3),
} as const;
export type RepId = keyof typeof REP;
export const REP_IDS = Object.keys(REP) as RepId[];
const REP_T: Record<RepId, string> = { int2: '連続する2つの整数', int3: '連続する3つの整数', even2: '連続する2つの偶数', odd2: '連続する2つの奇数', odd3: '連続する3つの奇数', m32: '連続する2つの3の倍数', ee: '2つの偶数（関係なし）', oo: '2つの奇数（関係なし）', eo: '偶数と奇数（関係なし）', d2: '2けたの自然数', d3: '3けたの自然数' };

function repJob(id: RepId): Job {
  const R = REP[id]();
  const free = id === 'ee' || id === 'oo' || id === 'eo';
  return {
    text: `${R.title}を文字で表す`,
    ask: { text: `${R.let}\n${free ? '関係のない' : ''}${R.title}を、文字の式で表そう。` },
    start: '文字の式で表す',
    solve() {
      const b = steps();
      b.start(say(`${R.title}`), { label: '問題を読む', goal: '具体的な数で、どんな数か考える', desc: 'まず、小さい数の例を図で見る', fig: R.figs[0] });
      b.add(R.ex.lines, { label: '例の数で考える', goal: '数のしくみを、例で見つける', desc: R.ex.desc, quiz: R.ex.quiz, fresh: true });
      b.add(R.midl.lines, { label: R.midl.label, goal: R.midl.goal, desc: R.midl.desc, quiz: R.midl.quiz, why: R.midl.why, fig: R.figs[1], fresh: true });
      b.add(say(`${R.title}は、${R.ans} と表せる。`), { label: '文字の式で表す', goal: id === 'd2' || id === 'd3' ? '位の数字を、文字に変える' : '残りも、同じように文字で表す', desc: R.desc, quiz: chooseVal(`${R.title}を表すのは、どれ？`, R.ans, R.ng), why: R.why, fig: R.figs[2], fresh: true });
      return b.done({ answer: R.ans, check: R.check, doneGoal: '文字の式で表せた！' });
    },
  };
}

/** {0} でわると {1} 余る数 */
function rdrJob(q: number, r: number): Job {
  const name = r ? `${q} でわると ${r} 余る数` : multi(q);
  const e = mxOf(pol({ n: q, '': r }));
  const f = (cols: number | string, t: string): Scene => blocks(q, [{ id: 'a', cols, r, t }], 'two', `${name}を、${q} 個ずつの組で表した図`);
  const v = (n: number): number => q * n + r;
  return {
    text: `${r ? `${q}でわると${r}余る数` : multi(q)}を文字で表す`,
    ask: { text: `$n$ を整数とする。\n${name}を、$n$ の式で表そう。` },
    start: '文字の式で表す',
    solve() {
      const b = steps();
      b.start(say(`${name}：たとえば $${v(2)}$`), { label: '問題を読む', goal: '具体的な数で、どんな数か考える', desc: `$${v(2)}$ 個の点を、たてに ${q} 個ずつならべた図`, fig: f(2, `${v(2)}`) });
      const tail = r ? `+${r}` : '';
      b.add([2, 3, 4].map((n) => calc0(`${v(n)}=${q}×${n}${tail}`)), {
        label: 'かけ算の形で書く',
        goal: `「${q} が何個分${r ? 'と、余り' : ''}」の形で書く`,
        desc: r ? `わり算の「余り $${r}$」は、${q} の組を作ったあとの残り` : `${q}の倍数は、${q} の組にぴったり分かれる`,
        quiz: chooseVal(`$${v(3)}$ を、$${q}×$□${r ? '＋余り' : ''} の形で書くと？`, `$${q}×3${tail}$`, [[`$${q}×${r ? 2 : 4}${r ? `+${r + q + 1}` : ''}$`, `計算して、$${v(3)}$ になるか、たしかめよう`], r ? [`$${q}×3$`, `余りの $${r}$ は、どこへいったかな？`] : null, q === 2 && r ? [`$2×4+1$`, '2 個の組は、いくつできているかな？'] : [`$${q}+3${tail}$`, `$${q}$ が3つ分だから、かけ算だよ`]]),
        fig: f(3, `${v(3)}`),
        why: why(r ? `なぜ、余りの ${r} をたすの？` : `なぜ、${q}×(整数) なの？`, r ? '（わられる数）＝（わる数）×（商）＋（余り）。わり算のたしかめと、同じ式だよ。' : `${q}の倍数は、${q} を何倍かした数。小学校で、${q} の段として習った数だよ。`, [{ lines: [ctr(`${v(4)}÷${q}=4${r ? `"  余り "${r}` : ''}`), ctr(`${v(4)}=${q}×4${tail}`)], note: 'わり算と、かけ算の式は、同じことを表している' }]),
        fresh: true,
      });
      b.add(say(`$n$ を整数とすると、${name}は $${e}$ と表せる。`), {
        label: '組の数を文字にする',
        goal: '変わる数だけを、文字にする',
        desc: `変わるのは「組の数」だけ。そこを $n$ にする${r ? `。余りの $${r}$ は、いつも同じ` : ''}`,
        quiz: chooseVal(`${name}を、$n$ で表すと？`, `$${e}$`, [
          r ? [`$${r === 1 ? '' : r}n+${q}$`, `組にするのは、いくつずつかな？ $n=2$ で、たしかめよう`] : [`$n+${q}$`, `$n=1$ を入れて、${q}の倍数になるか見てみよう`],
          [`$n+${r || 1}$`, `$n=${q === 2 ? 1 + r : 1}$ を入れて、たしかめよう`],
          r ? [`$${q}n$`, `これは、${q} でわりきれる数だね`] : [`$${q}n+1$`, `これは、${q} でわると 1 余る数だね`],
        ]),
        fig: f('n', e),
        why: q === 2 ? whyEven() : why('なぜ、n は 0 でもいいの？', `$n=0$ は「${q} 個の組が 0 組」という意味。${r ? `$${r}$ を ${q} でわると、商が 0 で、余りが ${r} だね。` : '0 も、倍数のなかま。'}`, [{ fig: tab([['n', '0', '1', '2', '3'], [e, `${v(0)}`, `${v(1)}`, `${v(2)}`, `${v(3)}`]], `n と ${e} の表`, { head: 'col' }), note: `$${q}$ ずつふえて、どれも${name}` }]),
        fresh: true,
      });
      return b.done({ answer: `$${e}$`, check: `$n=10$ を入れると $${v(10)}$。$${v(10)}÷${q}=10$${r ? ` 余り $${r}$` : ''} で、${name}になっている。`, doneGoal: '文字の式で表せた！' });
    },
  };
}

/* ---- 式を読み取る ---- */

/** この単元で扱う、文字の式（係数は整数、2次まで） */
export function readForm(v: Vals, i: number, name: string, vars: number): { s: string; p: Poly } {
  const p = rPoly(v.f[i], name, { maxDeg: 2, vars: 'abcdefghklmnpqrstuvwxyz' });
  if (p.some((t) => t.c.d !== 1)) throw new UserError(`${name}の係数は、整数にしてください`);
  if (!noConst(p).length) throw new UserError(`${name}に、文字を入れてください（例：2n+1）`);
  if (pvars(p).length > vars) throw new UserError(vars === 1 ? `${name}の文字は、1種類だけにしてください` : `${name}の文字は、2種類までにしてください`);
  if (p.some((t) => Object.values(t.m).some((x) => x > 1))) throw new UserError(`${name}は、n² のような2乗の項がない式にしてください`);
  if (p.some((t) => Math.abs(t.c.n) > 999)) throw new UserError(`${name}の数は、999 までにしてください`);
  return { s: nodesStr(v.f[i]), p };
}
const valAt = (p: Poly, env: Record<string, number>): number => p.reduce((s, t) => s + t.c.n * Object.keys(t.m).reduce((a, k) => a * env[k], 1), 0);

function lookJob(s: string, p: Poly): Job {
  const vs = pvars(p);
  const { k, rest, is } = kindOf(p);
  const vt = vs.map((x) => `$${x}$`).join('、');
  const envs = vs.length === 1 ? [1, 2, 3, 4].map((n) => ({ [vs[0]]: n })) : [[1, 1], [1, 2], [2, 1], [3, 2]].map(([a, b]) => ({ [vs[0]]: a, [vs[1]]: b }));
  const rows = (show: boolean, pen?: Pen): Scene => tab([...vs.map((x) => [x, ...envs.map((e) => `${(e as Record<string, number>)[x]}`)]), [{ v: mxOf(p) }, ...envs.map((e) => (show ? { v: `${valAt(p, e as Record<string, number>)}`, bold: true, ...(pen ? { fill: pen } : {}) } : null))]], '文字に数を入れて、式の値を調べる表', { head: 'col', rowH: 34 });
  const vsn = envs.map((e) => valAt(p, e as Record<string, number>));
  /* 負の数もならぶので、1つずつ別の式にする（「, −4」の − がひき算の間かくにならないように） */
  const vals4 = vsn.map((x) => `$${x}$`).join('、');
  const its = itemsOf(s);
  const gs = its.filter((t): t is Group => t.k === 'g');
  if (!gs.length && s.includes('(')) throw new UserError('かっこの中のかっこは、先にはずしてから入れてください（例：2(m+n)+1）');
  if (its.length + gs.reduce((a, g) => a + g.ts.length - 1, 0) > 8) throw new UserError('項が多すぎます。かっこの中も合わせて、8つまでにしてください');
  /* 3(n+1) や 2(m+n)+1 は、もう「k×（整数）＋あまり」の形。はずさずに、そのまま読み取る */
  const [g0, t1] = its;
  const direct = gs.length === 1 && its.length <= 2 && g0.k === 'g' && !g0.over && !Object.keys(g0.m).length && g0.c.d === 1 && g0.c.n === k && k > 1 && (t1 ? t1.k === 't' && !Object.keys(t1.m).length && t1.c.n === rest : !rest);
  const none = k === 1;
  const answer = none ? '決まった倍数にはならない' : is;
  return {
    text: `${plain(s)} はどんな数？`,
    ask: { text: `${vt} が整数のとき、次の式は、いつでもどんな数になるか。`, lines: [ctr(s)] },
    start: '式の形から、どんな数かを読み取る',
    solve() {
      const b = steps(),
        S = new Shiki(b);
      b.start(calc0(s), { label: '問題の式', goal: '式がどんな数を表すか、調べる', desc: `${vt} には、どんな整数も入る`, fig: rows(false) });
      let q = p;
      if (!direct) {
        const ts = gs.length ? expand(b, its, { line: calc }) : (its as Term[]);
        if (ts.length > p.length) q = S.simplify([{ s: 1, ts }]);
      }
      b.add(vsn.slice(0, 3).map((x, i) => calc0(`${vs.map((n) => `${n}=${(envs[i] as Record<string, number>)[n]}`).join(', ')}" のとき "${x}`)), {
        label: '数を入れてみる',
        goal: '値を調べて、きまりを予想する',
        desc: `値は ${vals4}`,
        quiz: chooseVal(`$${vs.map((n) => `${n}=${(envs[1] as Record<string, number>)[n]}`).join(', ')}$ のとき、式の値は？`, `$${vsn[1]}$`, subNg(p, vs, envs[1] as Record<string, number>, direct && g0.k === 'g' ? g0 : null)),
        fig: rows(true),
        why: whyTry(q),
        fresh: true,
      });
      if (none) {
        const [x, y] = [vsn[0], vsn.find((z) => z % 2 !== vsn[0] % 2) ?? vsn[1]];
        b.add(say(`$${x}$ や $${y}$ のように、いろいろな数になる。`), {
          label: '共通な数をさがす',
          goal: 'どの項もわりきれる数があるか、見る',
          desc: `$${mxOf(q)}$ の、どの項もわりきれる 2 以上の数はない`,
          quiz: choose('この式について、いつでもいえるのは？', '決まった倍数にはならない', [['いつでも偶数になる', `値に $${vsn.find((z) => z % 2) ?? 1}$ があるよ`], ['いつでも3の倍数になる', `値の中に、3 でわりきれない数はないかな？`]].filter((_, i) => (i ? vsn.some((z) => z % 3) : vsn.some((z) => z % 2))) as Ng[]),
          why: why('なぜ、くくれないとだめなの？', '「□の倍数」といえるのは、全体を □×（整数）の形に書けるときだけ。', [{ lines: [calc0(mxOf(q))], note: 'どの項もわりきれる数が 1 しかないので、くくれない' }, { text: '文字に入れる数を変えると、値がいろいろな数になる。だから、いつでもいえることは見つからない。' }]),
          fresh: true,
        });
        /* 倍数にはならなくても、式の意味は読める */
        const [t0, u0] = noConst(q);
        const c0 = constOf(q);
        const mean = noConst(q).length === 1 && t0.c.n === 1 && c0 ? `\n「$${vs[0]}$ より $${Math.abs(c0)}$ ${c0 > 0 ? '大きい' : '小さい'}数」とは、いえる。` : !c0 && noConst(q).length === 2 && t0.c.n === 10 && u0.c.n === 1 ? `\n$${vs[0]}$、$${vs[1]}$ がけたの数字のときは、「十の位が $${vs[0]}$、一の位が $${vs[1]}$ の2けたの数」を表す。` : '';
        return b.done({ answer, check: `値は ${vals4}。どれもわりきれる 2 以上の数は、決まっていない。${mean}`, doneGoal: '読み取れた！' });
      }
      let ins = mxOf(divBy(rest ? noConst(q) : q, k));
      const plainF = mxOf(q) === `${k}${vs[0]}+${rest}`;
      if (!plainF && !direct) ins = S.factor(q, k, { rest });
      const full = plainF ? mxOf(q) : `${k}${/^[a-z]+$/.test(ins) ? ins : !/[+-]/.test(ins.slice(1)) ? `×${par(ins)}` : `(${ins})`}${rest ? `+${rest}` : ''}`;
      /* 6n+3 は「3の倍数」でもあり「6でわると3余る数」でもある。どちらの言い方もできるときは、たしかめで知らせる */
      const G = letGcd(q),
        r2 = mod(constOf(q), G);
      const also = !rest && r2 && G > k ? `\n見方を変えると、「${G} でわると ${r2} 余る数」ともいえる。${G % 2 === 0 && r2 % 2 ? 'だから、奇数でもある。' : ''}` : '';
      const wrongs: Ng[] = [
        rest ? [multi(k), `うしろに $+${rest}$ があるよ。${k} でわりきれるかな？`] : [k === 2 ? '奇数' : `${k} でわると 1 余る数`, `$${full}$ の、うしろにたす数はあるかな？`],
        [multi(k * 2), `$${ins}$ が奇数のときは、どうなる？`],
        [multi(k + 1), `値の $${vsn.find((x) => x % (k + 1)) ?? vsn[0]}$ は、${k + 1} でわりきれるかな？`],
      ];
      b.add([say(`$${ins}$ は整数だから、`), say(`$${full}$ は、いつでも${is}である。`)], {
        label: '言葉で読み取る',
        goal: '式の形を、言葉になおす',
        desc: rest ? `$${k}×$（整数）より $${rest}$ 大きい数` : `$${k}×$（整数）の形`,
        quiz: choose(`$${full}$ は、いつでもどんな数？`, is, wrongs.filter((_, i) => !(i === 2 && vsn.every((x) => x % (k + 1) === 0)))),
        why: whyInt(k, ins, rest, is),
        fig: rows(true, 'c'),
        fresh: true,
      });
      return b.done({ answer: `いつでも${rest && k > 2 ? '、' : ''}${is}`, check: `表の値 ${vals4} は、${rest ? `どれも、${k} でわると $${rest}$ 余る` : `どれも、${k} でわりきれる`}。${also}`, doneGoal: '読み取れた！' });
    },
  };
}

/** 数を入れるときの、よくあるまちがい（5n を 52 と読む・たしてしまう・順番・入れる数ちがい）。値が同じになるものは除く */
function subNg(p: Poly, vs: string[], at: Record<string, number>, g: Group | null): Ng[] {
  const ok = valAt(p, at);
  const L: [number, string][] = [];
  /* 3(n+1) の形では、かっこの、はじめの項だけにかけるまちがいが、いちばん多い */
  if (g && g.ts.length > 1) {
    const inn = g.ts.map((t) => valAt([t], at));
    const all = inn.reduce((a, x) => a + x, 0),
      out = ok - g.c.n * all;
    L.push([g.c.n * inn[0] + all - inn[0] + out, `$${g.c.n}$ は、かっこの中の**全体**にかかっているよ。先に、かっこの中を計算しよう`]);
    if (out) L.push([g.c.n * (all + out), `うしろの $${sMx(out)}$ は、かっこの外にあるよ`], [g.c.n * all, `うしろの $${sMx(out)}$ を、わすれていないかな？`]);
    L.push([g.c.n + all + out, `$${g.c.n}$ とかっこの間に省かれているのは、どの記号だったかな？`]);
  }
  if (g && g.ts.length > 1 && vs.length === 1) {
    const n = at[vs[0]];
    for (const m of [n + 1, n - 1]) L.push([valAt(p, { [vs[0]]: m }), `$${vs[0]}$ に入れる数は、$${n}$ だよ`]);
  } else if (vs.length === 1) {
    const a = noConst(p)[0].c.n,
      c = constOf(p),
      v = vs[0],
      n = at[v];
    const t = mxOf([noConst(p)[0]]);
    if (a > 1) L.push([Number(`${a}${n}`) + c, `$${t}$ は、$${a}×${v}$ のこと。$${a}$ と $${n}$ をならべた数ではないよ`], [a + n + c, `$${t}$ は、$${a}×${v}$ のこと。たし算ではないよ`]);
    if (a < 0) L.push([-a * n + c, '係数の $-$ を、わすれていないかな？']);
    /* n−1 のように係数が 1 の式には、かけ算が見えないので、このまちがいは出さない */
    if (c && Math.abs(a) > 1) L.push([(a + c) * n, 'かけ算を先にしてから、数の項をたそう']);
    L.push([a * (n + 1) + c, `$${v}$ に入れる数は、$${n}$ だよ`], [a * (n - 1) + c, `$${v}$ に入れる数は、$${n}$ だよ`]);
  } else {
    const [x, y] = vs;
    L.push([valAt(p, { [x]: at[y], [y]: at[x] }), `$${x}$ と $${y}$ に入れる数が、逆になっていないかな？`], [valAt(p, { [x]: 1, [y]: 1 }), `$${y}$ に入れる数は、$${at[y]}$ だよ`], [valAt(p, { [x]: 2, [y]: 2 }), `$${x}$ に入れる数は、$${at[x]}$ だよ`], [valAt(p, { [x]: 1, [y]: 3 }), `$${y}$ に入れる数は、$${at[y]}$ だよ`]);
  }
  return L.filter(([z], i) => z !== ok && L.findIndex(([w]) => w === z) === i)
    .slice(0, 3)
    .map(([z, h]) => [`$${z}$`, h]);
}

/** いつでも□になる式は、どれ？ */
type Prop = 'even' | 'odd' | 'm3' | 'm4' | 'm5' | 'm6';
const PROP: Record<Prop, { q: number; r: number; t: string }> = { even: { q: 2, r: 0, t: '偶数' }, odd: { q: 2, r: 1, t: '奇数' }, m3: { q: 3, r: 0, t: '3の倍数' }, m4: { q: 4, r: 0, t: '4の倍数' }, m5: { q: 5, r: 0, t: '5の倍数' }, m6: { q: 6, r: 0, t: '6の倍数' } };
function pickJob(fs: { s: string; p: Poly }[], id: Prop): Job {
  const { q, r, t } = PROP[id];
  const L = ['ア', 'イ', 'ウ'];
  const v = pvars(fs[0].p)[0];
  if (fs.some((f) => pvars(f.p)[0] !== v)) throw new UserError('3つの式の文字を、同じ文字にそろえてください');
  const an = fs.map(({ p }) => {
    const a = noConst(p)[0].c.n,
      c = constOf(p);
    const f = (n: number): number => a * n + c;
    const bad = [1, 2, 3, 4, 5, 6].find((n) => mod(f(n), q) !== r);
    return { a, c, f, ok: mod(a, q) === 0 && mod(c, q) === r, bad };
  });
  const good = L.filter((_, i) => an[i].ok);
  const fig = (upto: number): Scene => tab([[v, '1', '2', '3', '4'], ...fs.map((f, i) => [{ v: `"${L[i]} "${mxOf(f.p)}` }, ...[1, 2, 3, 4].map((n) => (i < upto ? { v: `${an[i].f(n)}`, fill: (mod(an[i].f(n), q) === r ? 'c' : 'e') as Pen } : null))])], `${v} に 1、2、3、4 を入れたときの、式の値の表`, { head: 'both', cols: [2, 1, 1, 1, 1], rowH: 32 });
  return {
    text: `いつでも${t}になる式は？`,
    ask: { text: `$${v}$ が整数のとき、いつでも${t}になる式を、すべてえらぼう。`, lines: fs.map((f, i) => ctr(`"${L[i]}　"${f.s}`)) },
    start: `いつでも${t}になる式を見つける`,
    solve() {
      const b = steps();
      b.start(fs.map((f, i) => ctr(`"${L[i]}　"${f.s}`)), { label: '問題の式', goal: `${t}とは、どんな形の式か考える`, desc: r ? '奇数は、$2×$（整数）$+1$ の形に書ける数' : `${t}は、$${q}×$（整数）の形に書ける数`, fig: fig(0) });
      fs.forEach((f, i) => {
        const { a, c, ok, bad } = an[i];
        const m = mxOf(f.p);
        const row: Line[] = [calc0(`"${L[i]}　"${m}`)];
        if (ok) {
          const inn = mxOf(pol({ [v]: a / q, '': (c - r) / q }));
          const one = !/[+-]/.test(inn.slice(1));
          row.push(calc(`#c{${q}}${one ? `×${par(inn)}` : `(${inn})`}${r ? '+#b{1}' : ''}`));
          row.push(say(`$${inn}$ は整数だから、いつでも${t}。`));
        } else row.push(say(`$${v}=${bad}$ のとき $${an[i].f(bad!)}$。これは${t}ではない。`));
        const never = mod(a, q) === 0 && !ok;
        /* あてはまる数が本当にあるか。2n+1 は、何を入れても4の倍数にならない */
        const hit = Array.from({ length: q }, (_, j) => j + 1).find((n) => mod(an[i].f(n), q) === r);
        b.add(row, {
          label: `${L[i]}を調べる`,
          goal: `${L[i]}が、いつでも${t}になるか調べる`,
          desc: ok ? `$${q}$ でくくれて、${r ? '$1$ が残る' : 'ぴったり'}。どんな整数を入れても${t}` : never ? (mod(c, q) ? `$${m}$ は、いつでも、${q} でわると $${mod(c, q)}$ 余る` : `$${m}$ は、いつでも ${q} でわりきれる。だから、奇数にはならない`) : hit ? `$${v}=${hit}$ のとき $${an[i].f(hit)}$ で、${t}になる。でも、そうでない数が1つでもあれば「いつでも」とはいえない` : `$${v}$ に何を入れても、${t}にはならない`,
          quiz: choose(`$${m}$ は、いつでも${t}？`, ok ? `いつでも${t}` : `いつでも${t}とはいえない`, [
            ok ? [`いつでも${t}とはいえない`, r ? `$${m}$ を、$2×$（整数）$+1$ の形になおしてみよう` : `$${m}$ を、$${q}$ でくくってみよう`] : [`いつでも${t}`, `$${v}=${bad}$ を入れて、たしかめよう`],
          ]),
          why: ok
            ? whyInt(q, mxOf(pol({ [v]: a / q, '': (c - r) / q })), r, t)
            : why('なぜ、1つの例で「ちがう」といえるの？', '「いつでも」は、1つの例外もない、という意味。あてはまらない例が1つあれば、くずれてしまう。', [{ fig: tab([[v, ...[bad!, bad! + 1, bad! + 2].map(String)], [m, ...[0, 1, 2].map((d) => ({ v: `${an[i].f(bad! + d)}`, fill: (mod(an[i].f(bad! + d), q) === r ? 'c' : 'e') as Pen }))]], `${m} の値の表`, { head: 'col' }), note: `赤いますは、${t}ではない` }, { text: 'こういう例を**反例**という。「正しい」と示すには文字の式がいるけれど、「正しくない」と示すには、反例が1つあればよい。' }]),
          fig: fig(i + 1),
          fresh: true,
        });
      });
      const ans = good.length ? good.join('、') : 'なし';
      b.add(say(good.length ? `いつでも${t}になるのは、${ans}。` : `いつでも${t}になる式は、ない。`), { label: '答えをまとめる', goal: 'いつでも成り立つ式だけを答える', desc: '表の色が、全部緑の式が答え。式の形でも、理由が言えた', fresh: true });
      return b.done({ answer: ans, check: `$${v}=10$ でも試すと、${an.map((x, i) => `${L[i]}は $${x.f(10)}$`).join('、')}。1回だけなら、たまたま${t}になる式もある。だから、式の形で判断する。`, doneGoal: '式の形で、見分けられた！' });
    },
  };
}

export const REPS: Part[] = [
  {
    kind: {
      k: 'rep',
      name: '数を文字で表す',
      group: '数を文字で表す',
      sub: '連続する数・偶数・けたの数',
      form: '{a}を、\n文字の式で表すと？',
      f: [],
      o: [{ name: '表す数', items: REP_IDS.map((v) => ({ v, t: REP_T[v] })) }],
      ex: [vals('rep', [], ['even2']), vals('rep', [], ['ee']), vals('rep', [], ['d2']), vals('rep', [], ['int3'])],
    },
    read: (v) => repJob(rOpt(v, 0, REP_IDS)),
  },
  {
    kind: {
      k: 'rdr',
      name: '倍数・余りのある数',
      group: '数を文字で表す',
      sub: '3でわると1余る数 など',
      form: '{0} でわると {1} 余る数を、\n文字の式で表すと？',
      f: [{ name: 'わる数', ops: '', size: 's' }, { name: '余り', ops: '', size: 's' }],
      ex: [vals('rdr', [3, 1]), vals('rdr', [5, 0]), vals('rdr', [2, 1]), vals('rdr', [4, 3])],
      note: '倍数のときは、余りを 0 にする',
    },
    read(v) {
      const q = rInt(v.f[0], 'わる数', { min: 2, max: 12 });
      return rdrJob(q, rInt(v.f[1], '余り', { min: 0, max: q - 1 }));
    },
  },
  {
    kind: {
      k: 'look',
      name: '式を読み取る',
      group: '数を文字で表す',
      sub: '6n＋3 は、どんな数？',
      form: '文字が整数のとき、\n{0}\nは、いつでもどんな数？',
      f: [{ name: '式', keys: ['m', 'n', 'a', 'b', 'paren'], ops: '+-', size: 'full' }],
      ex: [vals('look', ['6n+3']), vals('look', ['3(n+1)']), vals('look', ['2(m+n)+1']), vals('look', ['n+n+1+n+2'])],
      note: '文字は2種類まで。係数は整数',
    },
    read(v) {
      const { s, p } = readForm(v, 0, '式', 2);
      return lookJob(s, p);
    },
  },
  {
    kind: {
      k: 'pick',
      name: '式をえらぶ',
      group: '数を文字で表す',
      sub: 'いつでも奇数になる式は？',
      form: 'いつでも{a}になる式は？\nア {0}\nイ {1}\nウ {2}',
      f: ['ア', 'イ', 'ウ'].map((name) => ({ name, keys: ['n'], ops: '+-', size: 'l' as const })),
      o: [{ name: '数の種類', items: (Object.keys(PROP) as Prop[]).map((v) => ({ v, t: PROP[v].t })) }],
      ex: [vals('pick', ['n+1', '2n+1', '2n+2'], ['odd']), vals('pick', ['3n', 'n+3', '6n+9'], ['m3']), vals('pick', ['4n+2', '4n+4', '2n+4'], ['m4'])],
    },
    read: (v) => pickJob([0, 1, 2].map((i) => readForm(v, i, ['アの式', 'イの式', 'ウの式'][i], 1)), rOpt(v, 0, Object.keys(PROP) as Prop[])),
  },
];
