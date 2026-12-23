/* 数の問題②：2乗するのを2倍とまちがえた・ある数にたして2乗・和と積（差と積）・カレンダー */
import { Q, type Rat, qadd, qmul, qsub } from '../../core/rational.ts';
import type { El, Pen, Scene } from '../../figure/scene.ts';
import { bars, boxAt, chain, sheet, wOf, type Block } from '../../figure/story.ts';
import { why } from '../../kit/build.ts';
import { ctr, eq } from '../../kit/line.ts';
import { Quad } from '../../kit/quad.ts';
import { Story, name } from '../../kit/story.ts';
import { rInt, rNum, rOpt, vals } from '../../kit/vals.ts';
import { approx, askAns, askE, askQ, isInt, lab, nd, num, nx, plus, r1, side, solvePick, stamp, td, whyPick, type Rt, type Word } from './word.ts';

/** 負の数や √ の式を、かけ算・累乗の中に置くとき */
const P = (mx: string): string => (/^-|[+-]/.test(mx) ? `(${mx})` : mx);

/* ---- miss：2乗するところを、まちがえて m 倍した ---- */

type NumSort = 'pos' | 'nat' | 'int';
const NS: Record<NumSort, string> = { pos: '正の数', nat: '自然数', int: '整数' };
interface Miss {
  sort: NumSort;
  m: number;
  k: Rat;
  dir: 'small' | 'big';
}
const missFig = ({ m, k, dir }: Miss, st: number, r?: Rt, ok?: boolean): Scene => {
  const x = r ? r.mx : st >= 1 ? 'x' : null,
    sq = r ? nd(Q(Math.round(r.v * r.v * 100), 100)) : st >= 2 ? 'x^2' : null,
    mu = r ? r.lin(m, 0) : st >= 3 ? nx(m) : null;
  const pen: Pen = ok === false ? 'e' : 'a';
  const small = dir === 'small';
  const D = { n: 34, v: nd(k), pen: 'b' as Pen, dash: true };
  return sheet(
    `ある数を2乗するのが正しい計算、${m}倍するのがまちがえた計算。まちがえた答えのほうが${td(k)}${small ? '小さい' : '大きい'}${ok === undefined ? '' : ok ? '。解を入れると合う' : '。解を入れると合わない'}`,
    [
      () => chain('c1', [{ v: x, pen }, { v: sq, pen: 'd' }], ['"2乗"'], { name: '正しい計算', y: 0, w: 82, h: 32, gap: 70 }),
      (y) => chain('c2', [{ v: x, pen }, { v: mu, pen: 'c' }], [`×${m}`], { name: 'まちがえた計算', y: y + 4, w: 82, h: 32, gap: 70 }),
      (y) => {
        const b = bars(
          'b',
          [
            { name: '正しい', parts: small ? [{ n: 100, v: sq ?? '？', pen: 'd' }] : [{ n: 66, v: sq ?? '？', pen: 'd' }, D] },
            { name: 'まちがい', parts: small ? [{ n: 66, v: mu ?? '？', pen: 'c' }, D] : [{ n: 100, v: mu ?? '？', pen: 'c' }] },
          ],
          { y: y + 8, h: 26, gap: 8, nameW: 58 },
        );
        return ok === undefined ? b : { els: [...b.els, stamp(286, 30, ok)], h: b.h };
      },
    ],
    { min: 186 },
  );
};
export const miss: Word<Miss> = {
  kind: {
    k: 'miss',
    name: '2乗のまちがい',
    group: '数の問題',
    sub: '2乗するのを2倍してしまった',
    form: 'ある{a}を2乗するところを、\nまちがえて {0} 倍したので、\n答えが {1} だけ{b}なった。\nもとの数は？',
    f: [
      { name: 'まちがえてかけた数', ops: '', size: 's' },
      { name: '答えのちがい', ops: '.', size: 'm' },
    ],
    o: [
      { name: '数の種類', items: (['pos', 'nat', 'int'] as const).map((v) => ({ v, t: NS[v] })) },
      {
        name: '大きいか小さいか',
        items: [
          { v: 'small', t: '小さく' },
          { v: 'big', t: '大きく' },
        ],
      },
    ],
    ex: [vals('miss', [2, 35], ['pos', 'small']), vals('miss', [2, 24], ['int', 'small']), vals('miss', [10, 21], ['nat', 'big'])],
  },
  make: (t) => {
    if (t.chance(0.25)) {
      /* まちがえた答えのほうが大きい：合う数が2つある */
      const a = t.ri(2, 4),
        b = t.ri(a + 1, 7);
      return vals('miss', [a + b, a * b], ['nat', 'big']);
    }
    const m = t.pick([2, 2, 2, 3, 4]),
      x = t.ri(m + 2, 12);
    return vals('miss', [m, x * (x - m)], [t.pick(['pos', 'nat', 'int'] as const), 'small']);
  },
  read: (v) => ({ sort: rOpt(v, 0, ['pos', 'nat', 'int'] as const), dir: rOpt(v, 1, ['small', 'big'] as const), m: rInt(v.f[0], 'まちがえてかけた数', { min: 2, max: 1000 }), k: rNum(v.f[1], '答えのちがい', { pos: true, max: 1000000 }) }),
  text: (p) => `${NS[p.sort]}を2乗せず${p.m}倍したら、${td(p.k)}${p.dir === 'small' ? '小さく' : '大きく'}なった`,
  ask: (p) => `ある${NS[p.sort]}を2乗するところを、まちがえて $${p.m}$ 倍してしまったので、答えが正しい答えより $${nd(p.k)}$ だけ${p.dir === 'small' ? '小さく' : '大きく'}なった。もとの数を求めよう。`,
  start: (p) => `もとの${NS[p.sort]}を求める`,
  solve(p) {
    const { sort, m, k, dir } = p,
      s = new Story(),
      K = nd(k),
      mx = nx(m),
      small = dir === 'small',
      F = (n: number, r?: Rt, ok?: boolean): Scene => missFig(p, n, r, ok);
    s.draw(F(0), { desc: `2つの計算の答えをくらべる。まちがえた答えのほうが、$${K}$ ${small ? '小さい' : '大きい'}` });
    s.let(`もとの${NS[sort]}`, '', {
      fig: F(1),
      ng: [
        ['答えのちがい', `$${K}$ と、もう分かっているよ`],
        ['まちがえてかけた数', `$${m}$ と、もう分かっているよ`],
        ['正しい答え', 'もとの数を x にすれば、正しい答えも x の式で書けるよ'],
      ],
    });
    s.put(name('正しい答え', 'x^2'), {
      label: '正しい答えを x で表す',
      goal: '2乗した答えを、x の式で書く',
      desc: '正しい計算は、$x$ の2乗',
      fig: F(2),
      quiz: askE('$x$ を2乗した数は？', 'x^2', [['2x', 'それは2倍だよ。2乗は、同じ数を2回かけること'], ['x+2', '2乗は、$x×x$ のことだよ'], ['4x', '$x×x$ を、累乗で書いてみよう']]),
      why: why('2乗と2倍は、どうちがうの？', '2乗は **x × x**、2倍は **x × 2**。', [{ lines: ctr('5^2=5×5=25'), note: '$5$ の2乗' }, { lines: ctr('5×2=10'), note: '$5$ の2倍。ぜんぜんちがう数になる' }], '$x^2$ と $2x$ が同じになるのは、$x$ が $0$ か $2$ のときだけ。'),
    });
    s.put(name('まちがえた答え', mx), {
      label: 'まちがえた答えを表す',
      goal: 'まちがえた答えも、x の式で書く',
      desc: `まちがえて $${m}$ 倍したので、$${mx}$`,
      fig: F(3),
      quiz: askE(`まちがえた答えは？`, mx, [[`x^{${m}}`, `まちがえて「$${m}$ 倍」したんだったね`], [`x+${m}`, `$${m}$ 倍は、かけ算だよ`], [`${m}x^2`, '$2$乗はしていないよ。もとの数を、そのまま何倍かしたんだね']]),
      why: why('まちがえたほうも、式にするのは、なぜ？', '2つの答えの**ちがい**が分かっているから。両方を式にすれば、くらべられる。', [{ fig: F(3), note: `帯の長さのちがいが、$${K}$` }]),
    });
    const [L, R] = [mx, small ? `x^2-${K}` : `x^2+${K}`];
    s.equate(eq(L, R), {
      same: 'まちがえた答え',
      desc: `まちがえた答えは、正しい答えより $${K}$ ${small ? '小さい' : '大きい'}`,
      quiz: askQ(`${L}=${R}`, [
        [`${mx}=x^2${small ? '+' : '-'}${K}`, `まちがえた答えのほうが${small ? '小さい' : '大きい'}よ。図の帯を見てみよう`],
        [`${mx}=x^2`, `2つの答えは、$${K}$ ちがうよ`],
        [`x^2=${K}`, `$${K}$ は、2つの答えの「ちがい」だよ`],
        [`${mx}=${K}`, `$${K}$ は、2つの答えの「ちがい」だよ`],
      ]),
      why: why(`$${K}$ は、たすの？ ひくの？`, small ? `小さいほう ＝ 大きいほう − ちがい。` : `大きいほう ＝ 小さいほう ＋ ちがい。`, [{ fig: F(3), note: small ? `長い帯から $${K}$ を取ると、短い帯と同じ長さ` : `短い帯に $${K}$ をつぎたすと、長い帯と同じ長さ` }], 'まよったら、「どちらが大きいか」を先に決めよう。'),
    });
    const q = new Quad(L, R);
    const good = solvePick(s, q, {
      what: `ある${NS[sort]}`,
      judge: (r) => {
        const ok = sort === 'pos' ? r.v > 1e-9 : isInt(r) && (sort === 'int' || r.v >= 1);
        const V = P(r.mx);
        return {
          ok,
          say: ok ? `$${r.mx}$ は${NS[sort]}で、答えのちがいも $${K}$ になる` : r.v <= 0 && sort !== 'int' ? `$${r.mx}$ は${r.v < 0 ? '負の数だから、' : ''}${NS[sort]}ではない` : `$${r.mx}$${approx(r.mx, r.v)}は、${NS[sort]}ではない`,
          hint: `問題には「ある${NS[sort]}」と書いてあるよ`,
          fig: F(4, r, ok),
          ...(r.rat ? { lines: [ctr(`${V}^2=${nd(qmul(r.rat, r.rat))}`), ctr(`${V}×${m}=${nd(qmul(r.rat, Q(m)))}`)] } : {}),
        };
      },
      why:
        sort === 'int'
          ? why('負の数でも、答えにしていいの？', '問題に「**整数**」と書いてあるから、負の整数でもよい。', [{ text: '負の数も、2乗したり、何倍かしたりできる。もとの文に入れて合えば、りっぱな答え。' }, { lines: ctr('(-4)^2=16'), note: '負の数の2乗は、正の数になる' }], '「負の数は、いつも捨てる」と決めつけない。')
          : whyPick(`問題に「ある**${NS[sort]}**」と書いてあるから、${sort === 'nat' ? '$1$ 以上の整数' : '$0$ より大きい数'}だけが答えになる。`, [{ text: '計算の上では、合わないほうの解も、方程式を成り立たせる。でも、問題の文には合わない。' }]),
      both: 'もう1つの解も、2つの計算をしてみて、ちがいを見てみよう',
    });
    if (!good.length) return s.none(`そのような${NS[sort]}は無い`, { desc: `どの解も、${NS[sort]}ではない`, check: `方程式には解があっても、「${NS[sort]}」という決まりに合わないことがある。` });
    const ans = good.map((r) => `$${r.mx}$${approx(r.mx, r.v)}`).join('、');
    const g = good[good.length - 1];
    s.answer(ans, {
      desc: good.length === 2 ? 'どちらの数も、問題の文に合う' : '$x$ は、もとの数だった',
      quiz: askAns(ans, [
        good.length === 2 ? [`$${g.mx}$`, '合う解は、2つあったよ'] : [`$${r1(g.v * g.v)}$`, 'それは、2乗した答え。きかれているのは、もとの数だよ'],
        g.rat && good.length < 2 ? [`$${nd(qmul(g.rat, Q(m)))}$`, `それは、まちがえて $${m}$ 倍した答えだよ`] : [`$${good[0].mx}$`, '合う解は、2つあったよ'],
      ]),
    });
    return s.done({ check: g.rat ? `ちがいを出してみる。$${nd(qmul(g.rat, g.rat))}$ と $${nd(qmul(g.rat, Q(m)))}$ のちがいは、ちょうど $${K}$。問題の文と合う。` : `およその数でも見てみる。$${r1(g.v)}$ の2乗は約 $${r1(g.v * g.v)}$、$${m}$ 倍は約 $${r1(g.v * m)}$。ちがいは、およそ $${K}$。` });
  },
};

/* ---- num：ある数にたして2乗 ---- */

type Sign = 'pos' | 'neg' | 'any';
const SG: Record<Sign, string> = { pos: '正の数', neg: '負の数', any: '数' };
interface NumP {
  sort: Sign;
  op: 'add' | 'sub';
  d: Rat;
  N: Rat;
}
const numFig = ({ op, d, N }: NumP, st: number, r?: Rt, ok?: boolean): Scene => {
  const e = plus('x', op === 'add' ? d : qmul(d, Q(-1)));
  const inner = r ? r.lin(1, op === 'add' ? d : qmul(d, Q(-1))) : st >= 2 ? e : null;
  return sheet(
    `ある数に${td(d)}を${op === 'add' ? 'たして' : 'ひいて'}、2乗すると${td(N)}になる。下は、1辺がその数の正方形${ok === undefined ? '' : ok ? '。解を入れると合う' : '。解を入れると合わない'}`,
    [
      () => chain('c', [{ v: r ? r.mx : st >= 1 ? 'x' : null, pen: ok === false ? 'e' : 'a', hot: !!r }, { v: inner, pen: 'c' }, { v: nd(N), pen: 'b' }], [`${op === 'add' ? '+' : '-'}${nd(d)}`, '"2乗"'], { y: 2, w: 72, h: 36, gap: 50 }),
      (y) => {
        const box = [104, y + 14, 92, 92] as const;
        return {
          els: [
            boxAt('q', ...box, { pen: 'b', fill: st >= 3 && !r ? 0.26 : 0.13, enter: 'none', ...(st === 3 ? { hot: true } : {}) }),
            lab('qt', 150, y + 60, nd(N), { size: 18, pen: 'b', bold: true, enter: 'none' }),
            /* 2乗する数が負になる解では、「1辺」にはならないので、長さの線もかかない */
            ...(r && r.v + (op === 'add' ? num(d) : -num(d)) < 0 ? [] : [side('ql', 'l', box, st >= 2 ? (r ? (inner ?? '？') : e) : '？', { pen: 'c', size: r && (inner ?? '').length > 6 ? 11.5 : 13.5 })]),
            lab('qs', 150, y + 118, '2乗 ＝ 正方形の面積', { size: 12, pen: 'g', enter: 'none' }),
            ...(ok === undefined ? [] : [stamp(262, y + 60, ok)]),
          ],
          h: y + 126,
        };
      },
    ],
  );
};
export const numw: Word<NumP> = {
  kind: {
    k: 'num',
    name: 'ある数の2乗',
    group: '数の問題',
    sub: 'たしてから2乗すると49',
    form: 'ある{a}に {0} を{b}、\n2乗すると、{1} になる。\nもとの数は？',
    f: [
      { name: 'たす数（ひく数）', ops: '.', size: 's' },
      { name: '2乗した答え', ops: '.', size: 'm' },
    ],
    o: [
      {
        name: '数の種類',
        items: [
          { v: 'pos', t: '正の数' },
          { v: 'neg', t: '負の数' },
          { v: 'any', t: '数' },
        ],
      },
      {
        name: 'たすか、ひくか',
        items: [
          { v: 'add', t: 'たして' },
          { v: 'sub', t: 'ひいて' },
        ],
      },
    ],
    ex: [vals('num', [3, 49], ['pos', 'add']), vals('num', [5, 36], ['neg', 'add']), vals('num', [4, 81], ['any', 'sub'])],
    note: '「数」をえらぶと、正の数も負の数も答えになる',
  },
  make: (t) => {
    const sort = t.pick(['pos', 'pos', 'neg', 'any'] as const),
      d = t.ri(2, 8),
      k = t.ri(d + 1, 12);
    return vals('num', [d, k * k], [sort, t.pick(['add', 'add', 'sub'] as const)]);
  },
  read: (v) => ({ sort: rOpt(v, 0, ['pos', 'neg', 'any'] as const), op: rOpt(v, 1, ['add', 'sub'] as const), d: rNum(v.f[0], 'たす数（ひく数）', { pos: true, max: 10000 }), N: rNum(v.f[1], '2乗した答え', { min: 0, max: 1000000 }) }),
  text: (p) => `ある${SG[p.sort]}に${td(p.d)}を${p.op === 'add' ? 'たして' : 'ひいて'}2乗すると${td(p.N)}`.replace(/に(.+)をひいて/, 'から$1をひいて'),
  ask: (p) => `ある${SG[p.sort]}${p.op === 'add' ? 'に' : 'から'} $${nd(p.d)}$ を${p.op === 'add' ? 'たして' : 'ひいて'}2乗すると、$${nd(p.N)}$ になる。もとの数を${p.sort === 'any' ? 'すべて' : ''}求めよう。`,
  start: (p) => `もとの${SG[p.sort]}を求める`,
  solve(p) {
    const { sort, op, d, N } = p,
      s = new Story(),
      sd = op === 'add' ? d : qmul(d, Q(-1)),
      e = plus('x', sd),
      tr = op === 'add' ? 'たした' : 'ひいた',
      F = (n: number, r?: Rt, ok?: boolean): Scene => numFig(p, n, r, ok);
    s.draw(F(0), { desc: `左から順に計算すると、さいごに $${nd(N)}$ になる。はじめの数が分からない` });
    s.let('もとの数', '', {
      fig: F(1),
      ng: [
        ['2乗した答え', `$${nd(N)}$ と、もう分かっているよ`],
        [`${tr}数`, `$${nd(d)}$ と、もう分かっているよ`],
        ['正方形の面積', `2乗した答えと同じ $${nd(N)}$ だよ`],
      ],
    });
    s.put(name(`${tr}あとの数`, e), {
      label: `${tr}あとの数を表す`,
      goal: '2乗する前の数を、x の式で書く',
      desc: `$x$ ${op === 'add' ? 'に' : 'から'} $${nd(d)}$ を${op === 'add' ? 'たす' : 'ひく'}。これが、正方形の1辺`,
      fig: F(2),
      quiz: askE(`2乗する前の数は、どれ？`, e, [
        [plus('x', qmul(sd, Q(-1))), `${op === 'add' ? 'たす' : 'ひく'}のだったね`],
        [nx(d), 'かけるのではないよ'],
        [`x^2${op === 'add' ? '+' : '-'}${nd(d)}`, `2乗するのは、${tr}あとだよ`],
      ]),
      why: why('なぜ、先に中の数を書くの？', `2乗するのは、$x$ ではなく「**${tr}あとの数**」だから。`, [{ text: `順番のとおりに書こう。まず $${e}$ を作り、それを**まるごと**2乗する。` }, { lines: ctr(`(${e})^2`), note: 'かっこが「まるごと」のしるし' }]),
    });
    s.equate(eq(`(${e})^2`, nd(N)), {
      same: '2乗した答え',
      desc: `$${e}$ をまるごと2乗すると、$${nd(N)}$`,
      fig: F(3),
      quiz: askQ(`(${e})^2=${nd(N)}`, [
        [`x^2${op === 'add' ? '+' : '-'}${nd(d)}=${nd(N)}`, `それは「2乗してから ${td(d)} を${op === 'add' ? 'たす' : 'ひく'}」式。順番が逆だよ`],
        [`2(${e})=${nd(N)}`, '2乗と2倍はちがうよ'],
        [`x^2${op === 'add' ? '+' : '-'}${nd(qmul(d, d))}=${nd(N)}`, `$(${e})^2$ は、$x^2$ と $${nd(d)}^2$ だけでは書けないよ`],
      ]),
      why: why('かっこが無いと、どうなるの？', '計算の順番が変わって、ちがう数になる。', [{ lines: ctr('(2+3)^2=5^2=25'), note: 'たしてから2乗' }, { lines: ctr('2^2+3=4+3=7'), note: '2乗してからたす' }]),
    });
    const good = solvePick(s, new Quad(`(${e})^2`, nd(N)), {
      what: `ある${SG[sort]}`,
      judge: (r) => {
        const ok = sort === 'any' || (sort === 'pos' ? r.v > 1e-9 : r.v < -1e-9);
        const u = r.lin(1, sd);
        return {
          ok,
          say: ok ? `$${r.mx}$${approx(r.mx, r.v)}は、2乗すると $${nd(N)}$ になる。${sort === 'any' ? '正の数でも負の数でもよい' : `${SG[sort]}という決まりにも合う`}` : `$${r.mx}$${approx(r.mx, r.v)}は${Math.abs(r.v) < 1e-9 ? '、' : r.v < 0 ? '負の数で、' : '正の数で、'}${SG[sort]}ではない`,
          hint: `問題には「ある${SG[sort]}」と書いてあるよ`,
          fig: F(4, r, ok),
          ...(r.rat ? { lines: [ctr(`(${r.mx}${op === 'add' ? '+' : '-'}${nd(d)})^2=${P(u)}^2=${nd(N)}`)] } : {}),
        };
      },
      why:
        sort === 'any'
          ? why('答えが2つあっても、いいの？', `問題には「ある数」としか書いていない。だから、**どちらも**答え。`, [{ lines: ctr('7^2=49、(-7)^2=49'), note: '2乗して正の数になる数は、正と負の2つある' }], '1つ見つけて安心しない。もう1つも、かならず答える。')
          : whyPick(`問題に「ある**${SG[sort]}**」と書いてあるから、${SG[sort]}のほうだけが答えになる。`, [{ text: `こんどは「${SG[sort]}」だから、${sort === 'neg' ? '正の数のほうを捨てる' : '負の数のほうを捨てる'}。いつも同じほうを捨てるのではない。` }]),
      both: '「ある数」とだけ書いてあるよ。もう1つの解も、入れてみよう',
    });
    if (!good.length) return s.none(`そのような${SG[sort]}は無い`, { desc: `どの解も、${SG[sort]}ではない`, check: `2乗して $${nd(N)}$ になる数から考えても、もとの数は${SG[sort]}にならない。` });
    const ans = good.map((r) => `$${r.mx}$`).join('、') + (good.length === 1 ? approx(good[0].mx, good[0].v) : '');
    const g = good[good.length - 1];
    s.answer(ans, {
      desc: good.length === 2 ? '合う数は2つ。両方を答える' : '$x$ は、もとの数だった',
      quiz: askAns(ans, [
        good.length === 2 ? [`$${g.mx}$`, '合う解は、2つあったよ'] : [`$${g.lin(1, sd)}$`, `それは、$${nd(d)}$ を${tr}あとの数。きかれているのは、もとの数だよ`],
        good.length === 2 ? [`$${good[0].mx}$`, '合う解は、2つあったよ'] : [`$${g.lin(-1, 0)}$`, '符号を、もう一度見てみよう'],
      ]),
    });
    return s.done({ check: `さかのぼって確かめる。2乗して $${nd(N)}$ になる数に、$${nd(d)}$ を${op === 'add' ? 'ひく' : 'たす'}と、もとの数 ${good.map((r) => `$${r.mx}$`).join('、')} にもどる。` });
  },
};

/* ---- sp：和と積・差と積 ---- */

interface Sp {
  sort: 'nat' | 'int' | 'any';
  rel: 'sum' | 'dif';
  s: Rat;
  p: Rat;
}
const SPN = { nat: '自然数', int: '整数', any: '数' };
const spFig = ({ rel, s, p }: Sp, a: string | null, b: string | null, o: { hot?: 0 | 1; ok?: boolean } = {}): Scene => {
  /** 2枚のカードと、その計算。row 0 が和（差）、row 1 が積 */
  const line = (i: 0 | 1, y: number): Block => {
    const w = 74,
      h = 40,
      hot = o.hot === i,
      sum = i === 0,
      pen = (k: Pen): Pen => (o.ok === false ? 'e' : k),
      x0 = 46;
    const [l, r] = sum && rel === 'dif' ? [b, a] : [a, b],
      [pl, pr]: Pen[] = sum && rel === 'dif' ? ['c', 'a'] : ['a', 'c'];
    const card = (id: string, x: number, v: string | null, k: Pen): El[] => {
      const t = v ?? '？';
      return [boxAt(`${id}b`, x, y, w, h, { pen: v === null ? 'g' : pen(k), fill: 0.14, enter: 'none', ...(v === null ? { dash: true } : {}), ...(hot ? { hot: true } : {}) }), lab(`${id}t`, x + w / 2, y + h / 2, t, { size: Math.min(17, (16 * (w - 8)) / Math.max(20, wOf(t, 16))), ...(v === null ? { pen: 'g' } : {}) })];
    };
    return {
      els: [
        lab(`n${i}`, 20, y + h / 2, sum ? (rel === 'sum' ? '和' : '差') : '積', { size: 14, bold: true, pen: 'g', enter: 'none' }),
        ...card(`l${i}`, x0, l, pl),
        lab(`o${i}`, x0 + w + 16, y + h / 2, sum ? (rel === 'sum' ? '+' : '-') : '×', { size: 18, bold: true, enter: 'none' }),
        ...card(`r${i}`, x0 + w + 32, r, pr),
        lab(`e${i}`, x0 + 2 * w + 44, y + h / 2, `=${nd(sum ? s : p)}`, { size: 17, bold: true, pen: 'b', anchor: 'l', enter: 'none' }),
      ],
      h: y + h,
    };
  };
  const [t1, t2] = [td(s), td(p)];
  return sheet(
    `2つの数のカード。${rel === 'sum' ? '和' : '差'}は${t1}、積は${t2}${o.ok === undefined ? '' : o.ok ? '。解を入れると合う' : '。解を入れると合わない'}`,
    [
      (y) => line(0, y + 6),
      (y) => line(1, y + 14),
      (y) => (o.ok === undefined ? { els: [], h: y + 18 } : { els: [stamp(163, y + 8, o.ok)], h: y + 18 }),
    ],
  );
};
export const sp: Word<Sp> = {
  kind: {
    k: 'sp',
    name: '和と積・差と積',
    group: '数の問題',
    sub: '和が8、積が15の2つの数',
    form: '2つの{a}がある。\n{b}は {0} 、積は {1} 。\n2つの数は？',
    f: [
      { name: '和（差）', ops: '-.', size: 'm' },
      { name: '積', ops: '-.', size: 'm' },
    ],
    o: [
      {
        name: '数の種類',
        items: [
          { v: 'nat', t: '自然数' },
          { v: 'int', t: '整数' },
          { v: 'any', t: '数' },
        ],
      },
      {
        name: '分かっていること',
        items: [
          { v: 'sum', t: '和' },
          { v: 'dif', t: '差' },
        ],
      },
    ],
    ex: [vals('sp', [8, 15], ['nat', 'sum']), vals('sp', [3, 28], ['int', 'dif']), vals('sp', [2, -35], ['int', 'sum']), vals('sp', [10, 20], ['any', 'sum'])],
    note: '答えに √ がつく数でもよい（「数」をえらぶ）',
  },
  make: (t) => {
    if (t.chance(0.5)) {
      const a = t.ri(2, 9),
        b = t.ri(a + 1, a + 9);
      return vals('sp', [a + b, a * b], [t.pick(['nat', 'int'] as const), 'sum']);
    }
    if (t.chance(0.35)) {
      const a = t.ri(2, 7),
        b = t.ri(a + 1, a + 7);
      return vals('sp', [b - a, -a * b], ['int', 'sum']);
    }
    const a = t.ri(2, 8),
      d = t.ri(2, 7);
    return vals('sp', [d, a * (a + d)], [t.pick(['nat', 'int'] as const), 'dif']);
  },
  read: (v) => {
    const sort = rOpt(v, 0, ['nat', 'int', 'any'] as const),
      rel = rOpt(v, 1, ['sum', 'dif'] as const);
    return { sort, rel, s: rNum(v.f[0], rel === 'sum' ? '和' : '差', rel === 'sum' ? { min: -10000, max: 10000 } : { pos: true, max: 10000 }), p: rNum(v.f[1], '積', { min: -1000000, max: 1000000 }) };
  },
  text: (p) => `${p.rel === 'sum' ? '和' : '差'}が${td(p.s)}、積が${td(p.p)}の2つの${SPN[p.sort]}`,
  ask: (p) => `2つの${SPN[p.sort]}がある。その${p.rel === 'sum' ? '和' : '差'}は $${nd(p.s)}$、積は $${nd(p.p)}$ である。この2つの${SPN[p.sort]}を求めよう。`,
  start: (p) => `2つの${SPN[p.sort]}を求める`,
  solve(q0) {
    const { sort, rel, s: S, p: Pr } = q0,
      s = new Story(),
      sum = rel === 'sum',
      nm = SPN[sort],
      e = sum ? (S.n === 0 ? '-x' : `${nd(S)}-x`) : plus('x', S),
      F = (a: string | null, b: string | null, o: { hot?: 0 | 1; ok?: boolean } = {}): Scene => spFig(q0, a, b, o);
    s.draw(F(null, null), { desc: `2つの数の、${sum ? '和' : '差'}と積が分かっている。まだ分からないのは、それぞれの数` });
    s.let(sum ? '一方の数' : '小さいほうの数', '', {
      fig: F('x', null),
      ng: [
        [sum ? '2つの数の和' : '2つの数の差', `$${nd(S)}$ と、もう分かっているよ`],
        ['2つの数の積', `$${nd(Pr)}$ と、もう分かっているよ`],
        ['数の個数', '2つと、問題に書いてあるよ'],
      ],
      why: why('文字は、2つ使わないの？', sum ? '和が分かっているので、一方が決まれば、もう一方も決まる。**文字は1つでたりる**。' : '差が分かっているので、一方が決まれば、もう一方も決まる。**文字は1つでたりる**。', [{ text: sum ? `たとえば一方が $2$ なら、もう一方は $${nd(S)}-2=${nd(qsub(S, Q(2)))}$。` : `たとえば小さいほうが $2$ なら、大きいほうは $2+${nd(S)}=${nd(qadd(S, Q(2)))}$。` }]),
    });
    s.put(name(sum ? 'もう一方の数' : '大きいほうの数', e), {
      label: 'もう1つの数を x で表す',
      goal: `${sum ? '和' : '差'}を使って、もう1つの数を x で書く`,
      desc: sum ? `合わせて $${nd(S)}$ だから、$${nd(S)}$ から $x$ をひく` : `$x$ より $${nd(S)}$ 大きい`,
      fig: F('x', e, { hot: 0 }),
      quiz: askE('もう1つの数は、どれ？', e, sum ? [[plus('x', S), 'それだと、和ではなく差になってしまうよ'], [plus('x', qmul(S, Q(-1))), `ひく順番に気をつけよう。2つをたすと $${nd(S)}$ になるかな？`], [`[${nd(S)}/2]`, '半分ずつとは、かぎらないよ。1つの数が $x$ なら、のこりは？']] : [[`${nd(S)}-x`, `それだと、2つの和が $${nd(S)}$ になってしまうよ`], [`x-${nd(S)}`, 'それは、$x$ より小さい数だよ。大きいほうは？'], [nx(S), '差は、何倍かではなく、たし算で書くよ']]),
    });
    const L = sum && S.n === 0 ? 'x×(-x)' : `x(${e})`,
      R = nd(Pr);
    s.equate(eq(L, R), {
      same: '2つの数の積',
      desc: `2つの数をかけると、$${R}$ になる`,
      fig: F('x', e, { hot: 1 }),
      quiz: askQ(`${L}=${R}`, [
        [`x+(${e})=${R}`, '「積」は、かけ算の答えだよ'],
        [`x^2=${R}`, `かける相手は、$x$ ではなく $${e}$ だよ`],
        [`x(${sum ? plus('x', S) : `${nd(S)}-x`})=${R}`, 'もう1つの数は、どう書いたかな？'],
      ]),
      why: why(`なぜ、${sum ? '和' : '差'}の式ではなく、積の式を作るの？`, `${sum ? '和' : '差'}は、もう1つの数を表すのに**使いおわった**から。のこっている「積」で式を作る。`, [{ lines: ctr(sum ? `x+(${e})=${nd(S)}` : `(${e})-x=${nd(S)}`), note: `${sum ? '和' : '差'}で式を作ると、$x$ が消えてしまい、何も分からない` }]),
    });
    const both = (r: Rt): [string, number] => (sum ? [r.lin(-1, S), num(S) - r.v] : [r.lin(1, S), r.v + num(S)]);
    const good = solvePick(s, new Quad(L, R), {
      what: sum ? '一方の数' : '小さいほうの数',
      judge: (r) => {
        const [o, ov] = both(r);
        const ok = sort === 'any' || (isInt(r) && Number.isInteger(ov) && (sort === 'int' || (r.v >= 1 && ov >= 1)));
        const what = `もう1つの数は $${o}$`;
        return {
          ok,
          say: ok ? `${what}。どちらも${nm}で、積は $${R}$` : isInt(r) ? `${what}。$${r.v < 1 ? r.mx : o}$ は、${nm}ではない` : `$${r.mx}$${approx(r.mx, r.v)}は、${nm}ではない`,
          hint: `問題には「2つの${nm}」と書いてあるよ。もう1つの数も出して、見てみよう`,
          fig: F(r.mx, o, { ok }),
          ...(r.rat ? { lines: [ctr(sum ? `${r.mx}+${P(o)}=${nd(S)}` : `${o}-${P(r.mx)}=${nd(S)}`), ctr(`${P(r.mx).replace(/^\((-?[\d.]+)\)$/, '$1')}×${P(o)}=${R}`)] } : {}),
        };
      },
      why: sum
        ? why('解が2つ出るのは、なぜ？', '$x$ を「一方の数」としたから。**どちらの数を x としても**、式が成り立つ。', [{ text: '小さいほうを $x$ とみた解と、大きいほうを $x$ とみた解の、2つが出てくる。' }, { lines: ctr('3+5=8、5+3=8'), note: 'たす順番がちがうだけで、同じ組' }], '答えは2組ではなく、**1組**。')
        : sort === 'nat'
          ? whyPick('問題に「**自然数**」と書いてあるから、$1$ 以上の整数だけが答えになる。', [{ text: '「整数」と書いてあれば、負の数の組も答えになる。' }])
          : why('負の数の組も、答えになるの？', '負の数どうしの積は、**正の数**になるから。', [{ lines: ctr('(-7)×(-4)=28'), note: '差も $-4-(-7)=3$ で、$4$ と $7$ の組と同じ' }], '「負の数は、いつも捨てる」と決めつけない。'),
      both: 'もう1つの解も、2つの数の組にして、確かめてみよう',
    });
    if (!good.length) return s.none(`そのような2つの${nm}は無い`, { desc: rootsNone(new Quad(L, R)) ? `$${sum ? '和' : '差'}$ と積が、この組み合わせになる数は無い`.replace(/\$(和|差)\$/, '$1') : `どの解も、${nm}の組にならない`, check: sum && rootsNone(new Quad(L, R)) ? `和が $${nd(S)}$ のとき、積がいちばん大きくなるのは、2つの数が等しいとき。そのときの積は $${nd(qmul(qmul(S, S), Q(1, 4)))}$ で、$${R}$ にはとどかない。` : sum ? `和が $${nd(S)}$ になる${nm}の組を書き出してみても、積がちょうど $${R}$ になる組は見つからない。` : `$x$ に小さい数から順に入れてみても、積がちょうど $${R}$ になる${nm}の組は見つからない。` });
    const pair = (r: Rt): string => {
      const [o, ov] = both(r);
      return r.v <= ov ? `$${r.mx}$ と $${o}$` : `$${o}$ と $${r.mx}$`;
    };
    const sets = [...new Set(good.map(pair))],
      ans = sets.join('、または\n'),
      g = good[good.length - 1],
      [o] = both(g);
    s.answer(ans, {
      desc: sum && good.length === 2 ? '2つの解が、そのまま2つの数になっている' : good.length === 2 ? '1つの解から、2つの数が1組できる' : `もう1つの数は $${o}$`,
      quiz: askAns(ans.replace('\n', ''), [
        sets.length > 1 ? [sets[1], '負の数の組も、問題に合ったよ'] : [`$${g.mx}$`, 'きかれているのは、2つの数だよ'],
        sets.length > 1 ? [`$${good[0].mx}$ と $${g.mx}$`, 'それは $x$ の値。それぞれの $x$ から、もう1つの数を出そう'] : [`$${g.lin(-1, 0)}$ と $${sum ? g.lin(1, qmul(S, Q(-1))) : g.lin(-1, qmul(S, Q(-1)))}$`, sum ? `たすと、いくつになるかな？ 和は $${nd(S)}$ だよ` : `問題には「${nm}」と書いてあるよ`],
        sum && sets.length < 2 ? [`$${nd(S)}$ と $${R}$`, 'それは、和と積の値だよ'] : null,
      ]),
    });
    return s.done({ check: sum ? `べつの見方：和が $${nd(S)}$、積が $${R}$ の2つの数をさがすのは、$x^2${S.n === 0 ? '' : S.n < 0 ? `+${nx(qmul(S, Q(-1)))}` : `-${nx(S)}`}${Pr.n < 0 ? '-' : '+'}${nd(Q(Math.abs(Pr.n), Pr.d))}$ の因数分解で、2つの数をさがすのと同じ。` : `差と積の両方を確かめる。${sets.length > 1 ? 'どちらの組も' : 'この組は'}、差が $${nd(S)}$、積が $${R}$ になっている。` });
  },
};
const rootsNone = (q: Quad): boolean => q.roots.nums.length === 0;

/* ---- cal：カレンダー ---- */

type Rel = 'under' | 'right' | 'rdown' | 'ldown';
const REL: Record<Rel, { t: string; d: number; dx: number; dy: number }> = { under: { t: '真下の数', d: 7, dx: 0, dy: 1 }, right: { t: '右どなりの数', d: 1, dx: 1, dy: 0 }, rdown: { t: '右ななめ下の数', d: 8, dx: 1, dy: 1 }, ldown: { t: '左ななめ下の数', d: 6, dx: -1, dy: 1 } };
interface Cal {
  rel: Rel;
  N: number;
}
/** 1日が何曜日の列から始まるか。えらんだ数が、右はし・左はしに来ない並びをさがす */
function firstCol(rel: Rel, days: readonly number[]): number {
  const bad = rel === 'under' ? -1 : rel === 'ldown' ? 0 : 6;
  for (let c = 4; c >= 0; c--) if (days.every((k) => (c + k - 1) % 7 !== bad)) return c;
  return 3;
}
const calFig = ({ rel, N }: Cal, o: { col: number; at?: number; cards: [string | null, string | null]; ok?: boolean; hot?: boolean }): Scene => {
  const { d, dx, dy } = REL[rel],
    W = 29,
    H = 24,
    X0 = 4,
    Y0 = 24;
  const els: El[] = [];
  '日月火水木金土'.split('').forEach((c, i) => els.push(lab(`w${i}`, X0 + W * (i + 0.5), 10, c, { size: 11.5, pen: 'g', bold: true, enter: 'none' })));
  const pos = (k: number): [number, number] => [(o.col + k - 1) % 7, Math.floor((o.col + k - 1) / 7)];
  els.push(boxAt('cal', X0, Y0 - 2, W * 7, H * 5 + 4, { pen: 'g', fill: 0.04, w: 1.2, enter: 'none' }));
  if (o.at !== undefined)
    [o.at, o.at + d].forEach((k, i) => {
      const [c, r] = pos(k);
      els.push(boxAt(`f${i}`, X0 + W * c + 2, Y0 + H * r + 1, W - 4, H - 2, { pen: i ? 'c' : 'a', fill: 0.24, w: 2.2, enter: 'none' }));
    });
  for (let k = 1; k <= 31; k++) {
    const [c, r] = pos(k);
    els.push(lab(`d${k}`, X0 + W * (c + 0.5), Y0 + H * (r + 0.5), String(k), { size: 12.5, enter: 'none' }));
  }
  /* 右がわに、2つのますを大きくして見せる */
  const w = 48,
    h = 38,
    cx = 270,
    cy = 62,
    ax = dx ? cx - (w / 2) * dx - w / 2 : cx - w / 2,
    ay = dy ? cy - h : cy - h / 2;
  const cell = (id: string, x: number, y: number, v: string | null, pen: Pen): El[] => [boxAt(`${id}b`, x, y, w, h, { pen: o.ok === false ? 'e' : pen, fill: v === null ? 0.05 : 0.18, enter: 'none', ...(o.hot ? { hot: true } : {}) }), lab(`${id}t`, x + w / 2, y + h / 2, v ?? '？', { size: (v ?? '').length > 4 ? 12.5 : 16 })];
  els.push(...cell('ca', ax, ay, o.cards[0], 'a'), ...cell('cb', ax + w * dx, ay + h * dy, o.cards[1], 'c'));
  els.push(lab('sum', cx, 128, `積 #b{${N}}`, { size: 15, bold: true, enter: 'none' }));
  if (o.ok !== undefined) els.push(stamp(cx, 12, o.ok));
  /* 「何大きいか」は問いになるので、式を書くまでは、読み上げの文にも入れない */
  return sheet(`カレンダーと、その中の2つのます。青いますと、その${REL[rel].t}${o.cards[1] === null ? '' : `。${REL[rel].t}は ${d} 大きい`}${o.ok === undefined ? '' : o.ok ? '。解を入れると、カレンダーの中におさまる' : '。解を入れると、カレンダーに無い数になる'}`, [() => ({ els, h: Y0 + H * 5 + 6 })]);
};
export const cal: Word<Cal> = {
  kind: {
    k: 'cal',
    name: 'カレンダーの数',
    group: '数の問題',
    sub: 'ある数と、真下の数の積',
    form: 'カレンダーの、ある数と、\nその{a}との積が {0} になる。\nある数は？',
    f: [{ name: '積', ops: '', size: 'm' }],
    o: [{ name: 'もう1つの数の場所', items: (['under', 'right', 'rdown', 'ldown'] as const).map((v) => ({ v, t: REL[v].t })) }],
    ex: [vals('cal', [120], ['under']), vals('cal', [132], ['right']), vals('cal', [153], ['rdown'])],
  },
  make: (t) => {
    const rel = t.pick(['under', 'under', 'right', 'rdown', 'ldown'] as const),
      { d } = REL[rel],
      x = t.ri(3, Math.min(18, 31 - d));
    return vals('cal', [x * (x + d)], [rel]);
  },
  read: (v) => ({ rel: rOpt(v, 0, ['under', 'right', 'rdown', 'ldown'] as const), N: rInt(v.f[0], '積', { min: 1, max: 100000 }) }),
  text: (p) => `カレンダー：ある数と${REL[p.rel].t}の積が${p.N}`,
  ask: (p) => `カレンダーの中の、ある数と、その${REL[p.rel].t}との積が $${p.N}$ になった。ある数を求めよう。`,
  start: () => 'カレンダーの、ある数を求める',
  solve(p) {
    const { rel, N } = p,
      { t, d } = REL[rel],
      s = new Story();
    const q = new Quad(`x(x+${d})`, String(N));
    const hit = q.roots.nums.find((v) => Number.isInteger(v) && v >= 1 && v + d <= 31);
    /* はじめに見せる場所は、答えとちがう所にする（答えが先に見えないように） */
    const demo = [9, 10, 11, 12, 13].filter((k) => k !== hit).find((k) => firstOk(rel, hit === undefined ? [k, k + 7] : [hit, k, k + 7])) ?? 9;
    const col = firstCol(rel, hit === undefined ? [demo, demo + 7] : [hit, demo, demo + 7]);
    const F = (cards: [string | null, string | null], o: { at?: number; ok?: boolean; hot?: boolean } = {}): Scene => calFig(p, { col, cards, ...o });
    const e = `x+${d}`;
    s.draw(F([null, null], { at: demo }), { desc: `青いますと緑のますの、2つの数の積が $${N}$。どこに置いたときか、まだ分からない` });
    s.let('ある数', '', {
      fig: F(['x', null], { at: demo }),
      ng: [
        ['2つの数の積', `$${N}$ と、もう分かっているよ`],
        ['2つの数の差', 'カレンダーのならび方から分かるよ'],
        ['その月の日数', '日数は、きかれていないよ'],
      ],
    });
    s.put(name(t, e), {
      label: 'もう1つの数を x で表す',
      goal: 'カレンダーのならび方から、x の式で書く',
      desc: `${t}は、どこを見ても $${d}$ 大きい`,
      fig: F(['x', e], { at: demo }),
      quiz: askE(`${t}は、どれ？`, e, [
        [d === 7 ? 'x+1' : 'x+7', d === 7 ? '$1$ 大きいのは、右どなりだよ' : '$7$ 大きいのは、真下の数だよ'],
        [`x-${d}`, 'カレンダーの数は、右へ、下へ行くほど大きくなるよ'],
        [nx(d), '何倍かではなく、いくつ大きいかを見よう'],
      ]),
      why: why(`${t}は、なぜ $${d}$ 大きいの？`, d === 1 ? '右へ1つ進むと、**1日**あとだから。' : `下へ1つ進むと、**1週間（7日）**あとだから${d === 8 ? '。右へもう1つ進むと、さらに $1$ 大きい' : d === 6 ? '。左へ1つもどると、$1$ 小さい' : ''}。`, [{ play: [demo - 7 >= 1 && firstOk(rel, [demo - 7]) ? demo - 7 : demo, demo, demo + 7 + d <= 31 ? demo + 7 : demo].map((k) => F([String(k), String(k + d)], { at: k })), note: `どこへ動かしても、差は $${d}$ のまま` }]),
    });
    s.equate(eq(`x(${e})`, String(N)), {
      same: '2つの数の積',
      desc: `2つの数をかけると、$${N}$`,
      fig: F(['x', e], { hot: true }),
      quiz: askQ(`x(${e})=${N}`, [
        [`x+(${e})=${N}`, '「積」は、かけ算の答えだよ'],
        [`x^2+${d}=${N}`, `$${e}$ の**全体**をかけるから、かっこがいるよ`],
        [`x(x-${d})=${N}`, `${t}のほうが、大きい数だったね`],
      ]),
      why: why('なぜ、かっこがいるの？', `$${e}$ は、**まとめて1つの数**。その全体に $x$ をかけるから。`, [{ lines: ctr(`3×(3+${d})=3×${3 + d}=${3 * (3 + d)}`), note: '正しい計算' }, { lines: ctr(`3×3+${d}=${9 + d}`), note: `かっこが無いと、$${d}$ には $3$ がかからない` }]),
    });
    const good = solvePick(s, q, {
      what: 'カレンダーの数',
      judge: (r) => {
        const o = r.lin(1, d),
          ok = isInt(r) && r.v >= 1 && r.v + d <= 31;
        return {
          ok,
          say: ok ? `$${r.mx}$ 日と $${o}$ 日は、カレンダーにある。積も $${N}$` : !isInt(r) ? `$${r.mx}$${approx(r.mx, r.v)}は整数ではないから、カレンダーに無い` : r.v < 1 ? `カレンダーの数は $1$ から $31$ まで。$${r.mx}$ という日は無い` : `${t}が $${o}$ になる。カレンダーに、$31$ より大きい数は無い`,
          hint: 'カレンダーに出てくる数は、どんな数かな？',
          fig: F([r.mx, o], { ok, ...(ok ? { at: r.v } : {}) }),
          ...(ok ? { lines: [ctr(`${r.mx}×${o}=${N}`)] } : {}),
        };
      },
      why: whyPick('カレンダーの数は、**1 から 31 までの自然数**だから。', [{ text: 'もう1つの数も、カレンダーの中におさまるか、いっしょに見よう。' }]),
    });
    if (!good.length) return s.none('カレンダーに、そのような数は無い', { desc: `積がちょうど $${N}$ になる所は、カレンダーの中に無い`, check: `$x$ を $1$ から順にためしても、$x(${e})$ がちょうど $${N}$ になる所は、$31$ までの中に見つからない。` });
    const g = good[0],
      x = Math.round(g.v);
    s.answer(`$${x}$`, {
      desc: '$x$ は、ある数（青います）だった',
      quiz: askAns(`$${x}$`, [
        [`$${x + d}$`, `それは、${t}だよ`],
        [`$-${x + d}$`, 'カレンダーに、負の数は無いよ'],
      ]),
    });
    return s.done({ check: `およその大きさでも見てみよう。2つの数の間にある $${x + Math.ceil(d / 2)}$ を2乗すると $${(x + Math.ceil(d / 2)) ** 2}$。積の $${N}$ に近い。` });
  },
};
/** その日が、はしの列に来ない並びが作れるか */
function firstOk(rel: Rel, days: readonly number[]): boolean {
  const bad = rel === 'under' ? -1 : rel === 'ldown' ? 0 : 6;
  return [0, 1, 2, 3, 4].some((c) => days.every((k) => (c + k - 1) % 7 !== bad));
}
