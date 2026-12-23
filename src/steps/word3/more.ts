/* あとから足した、よくある2つの型。
 *   sqk … ある数の2乗は、もとの数の3倍より10大きい（教科書やワークの、いちばんはじめに出る形）
 *   two … 線分を点 P で分けて、それぞれを1辺とする正方形をつくる。面積の和から AP を求める */
import { Q, type Rat, qdiv, qmul, qneg, qsub } from '../../core/rational.ts';
import { at } from '../../figure/chart.ts';
import { dotp, type El, type Pen, type Scene } from '../../figure/scene.ts';
import { bars, boxAt, chain, sheet } from '../../figure/story.ts';
import { why } from '../../kit/build.ts';
import { ctr, eq } from '../../kit/line.ts';
import { Quad } from '../../kit/quad.ts';
import { Story, name } from '../../kit/story.ts';
import { rInt, rNum, rOpt, vals } from '../../kit/vals.ts';
import { len, sq } from './land.ts';
import { approx, askAns, askE, askQ, isInt, lab, nd, num, nx, r1, rootsOf, side, solvePick, stamp, td, whyPick, type Rt, type Word } from './word.ts';

/** 負の数や √ の式を、かけ算・累乗の中に置くとき */
const P = (mx: string): string => (/^-|[+-]/.test(mx) ? `(${mx})` : mx);

/* ---- sqk：ある数の2乗は、もとの数の m 倍より k 大きい ---- */

type Sort = 'pos' | 'nat' | 'int' | 'any';
const NS: Record<Sort, string> = { pos: '正の数', nat: '自然数', int: '整数', any: '数' };
interface Sqk {
  sort: Sort;
  m: number;
  k: Rat;
  more: boolean;
}
/** 「3倍」。1倍のときは、教科書でも「もとの数」とだけ書く */
const times = (m: number): string => (m === 1 ? 'もとの数' : `もとの数の${m}倍`);
/** st：0 はじめ、1 x、2 2乗、3 m 倍 */
const sqkFig = ({ m, k, more }: Sqk, st: number, r?: Rt, ok?: boolean): Scene => {
  const x = r ? r.mx : st >= 1 ? 'x' : null,
    s = r ? nd(Q(Math.round(r.v * r.v * 100), 100)) : st >= 2 ? 'x^2' : null,
    mu = r ? r.lin(m, 0) : st >= 3 ? nx(m) : null,
    pen: Pen = ok === false ? 'e' : 'a',
    D = { n: 34, v: nd(k), pen: 'b' as Pen, dash: true },
    z = k.n === 0;
  return sheet(
    `もとの数を2乗した数と、${m === 1 ? 'もとの数' : `${m}倍した数`}。${z ? '2つは等しい' : `2乗のほうが${td(k)}${more ? '大きい' : '小さい'}`}${ok === undefined ? '' : ok ? '。解を入れると合う' : '。解を入れると合わない'}`,
    [
      () => chain('c1', [{ v: x, pen }, { v: s, pen: 'd' }], ['"2乗"'], { name: '2乗', y: 0, w: 76, h: 32, gap: 46 }),
      /* 「1倍」とは言わないので、「もとの数より大きい」の問題では、2つめの矢印をかかない */
      (y) => (m === 1 ? { els: [], h: y } : chain('c2', [{ v: x, pen }, { v: mu, pen: 'c' }], [`×${m}`], { name: `${m}倍`, y: y + 4, w: 76, h: 32, gap: 46 })),
      (y) => {
        const b = bars(
          'b',
          [
            { name: '2乗', parts: z || more ? [{ n: 100, v: s ?? '？', pen: 'd' }] : [{ n: 66, v: s ?? '？', pen: 'd' }, D] },
            { name: m === 1 ? 'もとの数' : `${m}倍`, parts: z || !more ? [{ n: 100, v: mu ?? '？', pen: 'c' }] : [{ n: 66, v: mu ?? '？', pen: 'c' }, D] },
          ],
          { y: y + 8, h: 26, gap: 8, nameW: 58 },
        );
        return ok === undefined ? b : { els: [...b.els, stamp(293, 34, ok)], h: b.h };
      },
    ],
    { min: m === 1 ? 130 : 186 },
  );
};
export const sqk: Word<Sqk> = {
  kind: {
    k: 'sqk',
    name: '2乗と何倍',
    group: '数の問題',
    sub: '2乗が、もとの数の3倍より10大きい',
    form: 'ある{a}を2乗した数は、\nもとの数の {0} 倍より\n {1} だけ{b}。\nもとの数は？',
    f: [
      { name: '何倍か', ops: '', size: 's' },
      { name: 'ちがい', ops: '.', size: 'm' },
    ],
    o: [
      { name: '数の種類', items: (['any', 'pos', 'nat', 'int'] as const).map((v) => ({ v, t: NS[v] })) },
      {
        name: '大きいか小さいか',
        items: [
          { v: 'more', t: '大きい' },
          { v: 'less', t: '小さい' },
        ],
      },
    ],
    ex: [vals('sqk', [3, 10], ['any', 'more']), vals('sqk', [1, 12], ['pos', 'more']), vals('sqk', [8, 15], ['nat', 'less'])],
  },
  make: (t) => {
    if (t.chance(0.25)) {
      /* もとの数の何倍かのほうが大きい：合う数が2つある */
      const a = t.ri(2, 5),
        b = t.ri(a + 1, 8);
      return vals('sqk', [a + b, a * b], [t.pick(['any', 'nat', 'int'] as const), 'less']);
    }
    const m = t.pick([1, 2, 3, 4, 5]),
      x = t.ri(m + 1, 11);
    return vals('sqk', [m, x * (x - m)], [t.pick(['any', 'any', 'pos', 'nat', 'int'] as const), 'more']);
  },
  read: (v) => ({ sort: rOpt(v, 0, ['any', 'pos', 'nat', 'int'] as const), more: rOpt(v, 1, ['more', 'less'] as const) === 'more', m: rInt(v.f[0], '何倍か', { min: 1, max: 1000 }), k: rNum(v.f[1], 'ちがい', { min: 0, max: 1000000 }) }),
  text: ({ sort, m, k, more }) => `ある${NS[sort]}の2乗が、${times(m)}${k.n ? `より${td(k)}${more ? '大きい' : '小さい'}` : 'に等しい'}`,
  ask: ({ sort, m, k, more }) =>
    `ある${NS[sort]}を2乗した数は、もとの数${m === 1 ? '' : `の $${m}$ 倍`}${k.n ? `より $${nd(k)}$ だけ${more ? '大きい' : '小さい'}` : 'に等しい'}。もとの数を${sort === 'any' || sort === 'int' ? 'すべて' : ''}求めよう。`,
  start: (p) => `もとの${NS[p.sort]}を求める`,
  solve(p) {
    const { sort, m, k, more } = p,
      s = new Story(),
      K = nd(k),
      z = k.n === 0,
      mx = nx(m),
      F = (n: number, r?: Rt, ok?: boolean): Scene => sqkFig(p, n, r, ok),
      big = more ? '大きい' : '小さい';
    s.draw(F(0), { desc: z ? `2乗した数と、${times(m)}をくらべる。2つは等しい` : `2乗した数と、${times(m)}をくらべる。2乗した数のほうが、$${K}$ ${big}` });
    s.let(`もとの${NS[sort]}`, '', {
      fig: F(1),
      ng: [
        ['2乗した数', 'もとの数を x にすれば、2乗した数も x の式で書けるよ'],
        ...(z ? [] : [['2つの数のちがい', `$${K}$ と、もう分かっているよ`] as [string, string]]),
        ...(m > 1 ? [['何倍するか', `$${m}$ 倍と、もう分かっているよ`] as [string, string]] : []),
      ],
    });
    s.put(name('2乗した数', 'x^2'), {
      label: '2乗した数を x で表す',
      goal: '2乗した数を、x の式で書く',
      desc: '$x$ の2乗だから、$x^2$',
      fig: F(2),
      quiz: askE('$x$ を2乗した数は？', 'x^2', [['2x', 'それは2倍だよ。2乗は、同じ数を2回かけること'], ['x+2', '2乗は、$x×x$ のことだよ'], ['4x', '$x×x$ を、累乗で書いてみよう']]),
      why: why('2乗と2倍は、どうちがうの？', '2乗は **x × x**、2倍は **x × 2**。', [{ lines: ctr('5^2=5×5=25'), note: '$5$ の2乗' }, { lines: ctr('5×2=10'), note: '$5$ の2倍。ぜんぜんちがう数になる' }]),
    });
    if (m > 1)
      s.put(name(`${m}倍した数`, mx), {
        label: `${m}倍した数を表す`,
        goal: `もとの数の${m}倍も、x の式で書く`,
        desc: `$x$ の $${m}$ 倍だから、$${mx}$`,
        fig: F(3),
        quiz: askE(`もとの数の $${m}$ 倍は？`, mx, [[`x+${m}`, `$${m}$ 倍は、かけ算だよ`], [`x^{${m}}`, `$x$ を $${m}$ 回かけるのではなく、$${m}$ 倍するよ`], [`${m}x^2`, '2乗した数ではなく、もとの数を何倍かするよ']]),
      });
    const R = z ? mx : `${mx}${more ? '+' : '-'}${K}`;
    s.equate(eq('x^2', R), {
      same: '2乗した数',
      desc: z ? `2乗した数と、${times(m)}が等しい` : `2乗した数は、$${mx}$ より $${K}$ ${big}`,
      fig: F(3),
      quiz: askQ(`x^2=${R}`, [
        !z && [`x^2=${mx}${more ? '-' : '+'}${K}`, `2乗した数のほうが${big}よ。図の帯を見てみよう`],
        !z && [`x^2=${mx}`, `2つの数は、$${K}$ ちがうよ`],
        [`2x=${R}`, '左辺は「2乗した数」。2倍ではないよ'],
        z ? [`x^2=${m}`, `$${m}$ 倍するのは、もとの数の $x$ だよ`] : [`x^2=${K}`, `$${K}$ は、2つの数の「ちがい」だよ`],
      ]),
      why: z
        ? why('なぜ、＝ でむすべるの？', '問題に「**等しい**」と書いてあるから。', [{ fig: F(3), note: '2つの帯は、同じ長さ' }])
        : why(`$${K}$ は、たすの？ ひくの？`, more ? '大きいほう ＝ 小さいほう ＋ ちがい。' : '小さいほう ＝ 大きいほう − ちがい。', [{ fig: F(3), note: more ? `短い帯に $${K}$ をつぎたすと、長い帯と同じ長さ` : `長い帯から $${K}$ を取ると、短い帯と同じ長さ` }], 'まよったら、「どちらが大きいか」を先に決めよう。'),
    });
    const q = new Quad('x^2', R);
    const good = solvePick(s, q, {
      what: `ある${NS[sort]}`,
      judge: (r) => {
        const ok = sort === 'any' || (sort === 'pos' ? r.v > 1e-9 : isInt(r) && (sort === 'int' || r.v >= 1));
        const V = P(r.mx);
        return {
          ok,
          say: ok
            ? sort === 'any'
              ? `「ある数」なので、${r.v < 0 ? '負の数' : `$${r.mx}$`}でもよい。問題の文に合う`
              : `$${r.mx}$ は${NS[sort]}で、問題の文に合う`
            : `$${r.mx}$${approx(r.mx, r.v)}は、${NS[sort]}ではない`,
          hint: `問題には「ある${NS[sort]}」と書いてあるよ`,
          fig: F(4, r, ok),
          ...(r.rat ? { lines: [ctr(`${V}^2=${nd(qmul(r.rat, r.rat))}`), ctr(m === 1 ? `${nd(qmul(r.rat, r.rat))}${r.rat.n < 0 ? `-(${r.mx})` : `-${r.mx}`}=${nd(qsub(qmul(r.rat, r.rat), r.rat))}` : `${V}×${m}=${nd(qmul(r.rat, Q(m)))}`)] } : {}),
        };
      },
      why:
        sort === 'int' || sort === 'any'
          ? why('負の数でも、答えにしていいの？', `問題には「ある**${NS[sort]}**」とだけ書いてある。負の${NS[sort]}でもよい。`, [{ text: '負の数も、2乗したり、何倍かしたりできる。もとの文に入れて合えば、りっぱな答え。' }, { lines: ctr('(-4)^2=16'), note: '負の数の2乗は、正の数になる' }], '「負の数は、いつも捨てる」と決めつけない。')
          : whyPick(`問題に「ある**${NS[sort]}**」と書いてあるから、${sort === 'nat' ? '$1$ 以上の整数' : '$0$ より大きい数'}だけが答えになる。`, [{ text: '計算の上では、合わないほうの解も、方程式を成り立たせる。でも、問題の文には合わない。' }]),
      both: `もう1つの解も、2乗した数と、${times(m)}をくらべてみよう`,
    });
    if (!good.length) {
      const no = q.roots.nums.length === 0;
      return s.none(`そのような${NS[sort]}は無い`, {
        desc: no ? '方程式に、解が無い' : `どの解も、${NS[sort]}ではない`,
        check: no ? `2乗した数と $${mx}$ のちがいを、いろいろな数で調べても、$${K}$ ${big}ことは無い。` : `方程式には解があっても、「${NS[sort]}」という決まりに合わないことがある。`,
      });
    }
    const ans = good.map((r) => `$${r.mx}$${approx(r.mx, r.v)}`).join('、'),
      g = good[good.length - 1],
      all = rootsOf(q);
    s.answer(ans, {
      desc: good.length === 2 ? 'どちらの数も、問題の文に合う' : '$x$ は、もとの数だった',
      quiz: askAns(ans, [
        good.length === 2 ? [`$${g.mx}$`, '合う解は、2つあったよ'] : [`$${r1(g.v * g.v)}$`, 'それは、2乗した数。きかれているのは、もとの数だよ'],
        good.length === 2 ? [`$${good[0].mx}$`, '合う解は、2つあったよ'] : m > 1 && !!g.rat && [`$${nd(qmul(g.rat, Q(m)))}$`, `それは、$${m}$ 倍した数だよ`],
        all.length > good.length && [all.map((r) => `$${r.mx}$`).join('、'), '方程式の解の1つは、問題に合わなかったね'],
        good.length === 1 && !!g.rat && [`$${nd(qneg(g.rat))}$`, '符号が反対だよ。もとの文に入れて、たしかめよう'],
      ]),
    });
    return s.done({
      check: g.rat
        ? z
          ? `もとの数が $${g.mx}$ のとき、2乗した数も、${times(m)}も $${nd(qmul(g.rat, g.rat))}$。問題の文と合う。`
          : `もとの数が $${g.mx}$ のとき、2乗した数は $${nd(qmul(g.rat, g.rat))}$、${times(m)}は $${nd(qmul(g.rat, Q(m)))}$。ちがいは、ちょうど $${K}$。`
        : `およその数でも見てみる。$${r1(g.v)}$ の2乗は約 $${r1(g.v * g.v)}$、${times(m)}は約 $${r1(g.v * m)}$。ちがいは、およそ $${K}$。`,
    });
  },
};

/* ---- two：線分を分けて、2つの正方形 ---- */

interface Two {
  L: Rat;
  S: Rat;
  short: boolean;
}
const show = (mx: string, v: number): string => (/√/.test(mx) ? `"約"${r1(v)}` : mx);
/** st：0 はじめ、1 AP が x、2 PB も x の式、3 2つの面積 */
function twoFig({ L, S, short }: Two, st: number, r?: Rt, ok: boolean = true): Scene {
  const W = 176,
    X = 74,
    /* 解が線分の外に出るときも、図がこわれないように、はしから少し内がわで止める */
    u = Math.min(0.88, Math.max(0.12, r ? r.v / num(L) : 0.36)) * W,
    w = W - u,
    Y = 14 + Math.max(u, w),
    a = r ? show(r.mx, r.v) : st >= 1 ? 'x' : '',
    b = r ? show(r.lin(-1, L), num(L) - r.v) : st >= 2 ? `${nd(L)}-x` : '';
  const els: El[] = [
    boxAt('sa', X, Y - u, u, u, { pen: r && !ok ? 'e' : 'a', fill: 0.18, enter: 'none' }),
    boxAt('sb', X + u, Y - w, w, w, { pen: r && !ok ? 'e' : 'c', fill: 0.18, enter: 'none' }),
    dotp('A', at(X, Y), { enter: 'none' }),
    dotp('P', at(X + u, Y), { pen: 'e', enter: 'none' }),
    dotp('B', at(X + W, Y), { enter: 'none' }),
    lab('nA', X - 11, Y + 6, 'A', { enter: 'none' }),
    lab('nP', X + u, Y + 15, 'P', { pen: 'e', enter: 'none' }),
    lab('nB', X + W + 11, Y + 6, 'B', { enter: 'none' }),
    side('dL', 'b', [X, Y, W, 24], len(L, 'cm'), { off: 14 }),
  ];
  if (a) els.push(side('da', 'l', [X, Y - u, u, u], a, { pen: 'a' }));
  if (b) els.push(side('db', 'r', [X + u, Y - w, w, w], b, { pen: 'c' }));
  if (st >= 3 && !r) els.push(lab('va', X + u / 2, Y - u / 2, 'x^2', { pen: 'a' }), lab('vb', X + u + w / 2, Y - w / 2, `(${nd(L)}-x)^2`, { pen: 'c' }));
  if (r) els.push(stamp(292, 12, ok));
  return sheet(`長さ${td(L)}cmの線分ABを点Pで分け、AP、PBを1辺とする正方形をかいた図。面積の和は${td(S)}cm²${short ? '。APのほうが短い' : ''}${r ? (ok ? '。解を入れると合う' : '。解を入れると合わない') : ''}`, [() => ({ els, h: Y + 50 })]);
}
export const two: Word<Two> = {
  kind: {
    k: 'two',
    name: '2つの正方形',
    group: '面積と長さ',
    sub: '線分を分けて、面積の和が分かる',
    form: '長さ {0} cm の線分 AB の上に点 P をとり、\nAP、PB を1辺とする正方形をつくると、\n面積の和（$"cm"^2$）が {1} になった。\n{a}。\nAP の長さは？',
    f: [
      { name: 'AB の長さ', ops: '.', size: 'm' },
      { name: '面積の和', ops: '.', size: 'm' },
    ],
    o: [
      {
        name: 'どちらが長いか',
        items: [
          { v: 'short', t: 'AP のほうが短い' },
          { v: 'any', t: 'どちらが長いかは分からない' },
        ],
      },
    ],
    ex: [vals('two', [10, 52], ['short']), vals('two', [12, 80], ['any'])],
  },
  make: (t) => {
    const a = t.ri(2, 8),
      b = a + t.ri(1, 6);
    return vals('two', [a + b, a * a + b * b], [t.pick(['short', 'short', 'any'] as const)]);
  },
  read: (v) => ({ L: rNum(v.f[0], 'AB の長さ', { pos: true, max: 10000 }), S: rNum(v.f[1], '面積の和', { pos: true, max: 100000000 }), short: rOpt(v, 0, ['short', 'any'] as const) === 'short' }),
  text: (p) => `${td(p.L)}cmを2つに分けた正方形の、面積の和が${td(p.S)}cm²`,
  ask: ({ L, S, short }) => `長さ $${nd(L)}$ cm の線分 AB の上に点 P をとり、AP、PB をそれぞれ1辺とする正方形をつくると、2つの正方形の面積の和が $${sq(S, 'cm')}$ になった。${short ? 'AP は PB より短い。AP の長さを求めよう。' : 'AP の長さをすべて求めよう。'}`,
  start: () => 'AP の長さを求める',
  solve(p) {
    const { L, S, short } = p,
      s = new Story(),
      l = nd(L),
      N = nd(S),
      e = `${l}-x`,
      F = (n: number, r?: Rt, ok?: boolean): Scene => twoFig(p, n, r, ok);
    s.draw(F(0), { desc: `線分 AB を、点 P で2つに分ける。それぞれの上に、正方形をかく` });
    s.let('AP の長さ', 'cm', {
      fig: F(1),
      ng: [
        ['AB の長さ', `$${l}$ cm と、もう分かっているよ`],
        ['面積の和', `$${sq(S, 'cm')}$ と、もう分かっているよ`],
      ],
    });
    s.put(name('PB の長さ', e), {
      label: 'PB の長さを表す',
      goal: 'PB の長さも、x の式で書く',
      desc: `AB の $${l}$ cm から、AP の $x$ cm をひく`,
      fig: F(2),
      quiz: askE('PB の長さは、何 cm？', e, [
        [`x-${l}`, '長いほうの AB から、AP をひくよ'],
        [`${l}+x`, 'PB は、AB の一部。AB より短いよ'],
        [`[${l}/2]`, 'P が、AB のまん中とはかぎらないよ'],
      ]),
      why: why('なぜ、ひき算なの？', '**AP ＋ PB ＝ AB** だから。全体から AP を取ると、のこりが PB。', [{ fig: F(2), note: '下の線分で、P から B までがのこり' }]),
    });
    const LL = `x^2+(${e})^2`;
    s.equate(eq(LL, N), {
      same: '面積の和',
      desc: `1辺が $x$ cm の正方形と、1辺が $(${e})$ cm の正方形の面積をたす`,
      fig: F(3),
      quiz: askQ(`${LL}=${N}`, [
        [`x(${e})=${N}`, 'それは、AP と PB を2辺とする長方形の面積だよ'],
        [`(x+${e})^2=${N}`, '「2乗の和」は、それぞれを2乗してからたすよ'],
        [`x^2+${l}-x^2=${N}`, '1辺の長さ全体に、かっこをつけて2乗しよう'],
        [`4x+4(${e})=${N}`, 'それは、まわりの長さの和だよ'],
      ]),
      why: why('なぜ、2乗をたすの？', '正方形の面積は **1辺 × 1辺**。それが2つ分だから。', [{ fig: F(3), note: '青い正方形と、緑の正方形の面積をたす' }], `$(${e})^2$ は、かっこをつけたまま2乗しよう。`),
    });
    const q = new Quad(LL, N),
      good = solvePick(s, q, {
        what: 'AP の長さ',
        judge: (r) => {
          const w = r.lin(-1, L),
            wv = num(L) - r.v,
            on = r.v > 1e-9 && wv > 1e-9,
            ok = on && (!short || wv > r.v + 1e-9);
          return {
            ok,
            say: !on ? `P は線分 AB の上の点。AP は、$0$ cm より長く、$${l}$ cm より短い` : ok ? `AP は $${r.mx}$ cm、PB は $${w}$ cm。${short ? 'AP のほうが短い' : 'どちらも正の数'}` : Math.abs(wv - r.v) < 1e-9 ? `AP も PB も $${w}$ cm。同じ長さになってしまう` : `AP は $${r.mx}$ cm、PB は $${w}$ cm。AP のほうが長くなってしまう`,
            hint: on ? 'そのとき、PB は何 cm になる？ 問題には「AP は PB より短い」と書いてあるよ' : 'P は、線分 AB の上にあるよ',
            fig: F(3, r, ok),
            ...(r.rat && ok ? { lines: [ctr(`${P(r.mx)}^2+${P(w)}^2=${N}`)] } : {}),
          };
        },
        why: why('解が2つ出たら、どちらを答えるの？', short ? '問題に「**AP は PB より短い**」と書いてあるから、そちらに合うほうをえらぶ。' : 'P は、A に近いほうにも、B に近いほうにもとれる。AP が線分の長さより短ければ、**どちらも答え**。', [{ text: `AP がわかれば、PB は $${l}$ からひいた長さ。1つずつ出して、問題の文とくらべよう。` }]),
        both: 'もう1つの解でも、AP と PB を出してみよう',
      });
    if (!good.length) {
      const half = qdiv(qmul(L, L), Q(2));
      return s.none('そのような点 P は無い', {
        desc: `この面積の和になる点が、線分の上に無い`,
        check:
          num(S) < num(half) - 1e-9
            ? `面積の和がいちばん小さくなるのは、P がまん中のとき。その和は $${nd(half)}$ cm² で、$${N}$ cm² より大きい。`
            : num(S) < num(half) + 1e-9
              ? `面積の和が $${N}$ cm² になるのは、P が AB のまん中のときだけ。AP と PB は同じ長さになる。`
              : `AB を1辺とする正方形でも、面積は $${nd(qmul(L, L))}$ cm²。2つに分けた正方形の和は、それより小さい。`,
      });
    }
    const g = good[0],
      w = g.lin(-1, L),
      ans = good.map((r) => `$${r.mx}'cm'$${approx(r.mx, r.v, 'cm')}`).join('、');
    s.answer(ans, {
      desc: good.length === 2 ? 'P は、2か所にとれる' : '$x$ は、AP の長さだった',
      quiz: askAns(ans, [
        good.length === 2 ? [`$${g.mx}'cm'$`, '合う解は、2つあったよ'] : [`$${w}'cm'$`, 'それは PB の長さだよ'],
        good.length === 2 ? [`$${w}'cm'$`, '合う解は、2つあったよ'] : g.mx !== w && [`$${g.mx}'cm'$、$${w}'cm'$`, 'きかれているのは、AP の長さだけだよ'],
        [`$${l}'cm'$`, 'それは、AB の長さだよ'],
        !!g.rat && good.length === 1 && [`$${nd(qmul(g.rat, g.rat))}'cm'$`, 'それは、AP を1辺とする正方形の面積の数だよ'],
      ]),
    });
    return s.done({ check: g.rat ? `2つの面積は、$${nd(qmul(g.rat, g.rat))}$ cm² と $${nd(qmul(qsub(L, g.rat), qsub(L, g.rat)))}$ cm²。合わせると、ちょうど $${N}$ cm²。` : `およその数で確かめる。$${r1(g.v)}^2+${r1(num(L) - g.v)}^2$ は、およそ $${N}$。` });
  },
};
