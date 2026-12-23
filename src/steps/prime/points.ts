/* まとめ。画面には依存しない。 */
import { calc0, ctr, eq } from '../../kit/line.ts';
import type { Point } from '../../kit/theme.ts';
import { vals } from '../../kit/vals.ts';
import type { Scene } from '../../figure/scene.ts';
import { ladder1, pairFig, treeFig, vennFig } from './figs.ts';
import { choiceFig, dotsFig, rectFig, sieveFig, timeFig } from './figs2.ts';
import { divisors, facMx, factor, flat, gcdAll, isPrime, lcmAll, listMx, pensFor, primesTo, product, type Fac } from './num.ts';

const pens = pensFor([2, 3, 5, 7]);
/** ふるいを、p の素数まで進めた所。step 0 は何もしていない、1 は 1 を消した所、2 から 2, 3, 5, 7 */
function sieveAt(step: number): Scene {
  const cut = new Map<number, number>(),
    ps = [2, 3, 5, 7].slice(0, Math.max(0, step - 1));
  if (step > 0) cut.set(1, 1);
  for (const p of ps) for (let v = 2 * p; v <= 100; v += p) if (!cut.has(v)) cut.set(v, p);
  return sieveFig(1, 100, cut, { pens, keep: ps, end: step === 6, ...(step > 0 && step < 6 ? { now: step === 1 ? 1 : ps[ps.length - 1] } : {}) });
}
const penOf = (n: number) => pensFor(factor(n).map((x) => x[0]));
const venn = (a: number, b: number): Scene => {
  const g = gcdAll([a, b]);
  const Z = { L: flat(factor(a / g)), M: flat(factor(g)), R: flat(factor(b / g)) };
  return vennFig({ ...Z, names: [`${a}`, `${b}`], hot: 'mid' }, pensFor([...new Set([...Z.L, ...Z.M, ...Z.R])].sort((p, q) => p - q)));
};
const F72: Fac = factor(72),
  F60: Fac = factor(60);

export const points: Point[] = [
  {
    title: '素数',
    text: '$1$、$2$、$3$、… を**自然数**という。**約数が、1 とその数自身の2つだけ**の自然数を**素数**という。\n$1$ は、約数が1つしかないので素数ではない。$2$ は、ただ1つの偶数の素数。',
    lab: {
      params: [
        { id: 'n', name: '点の数', min: 2, max: 40, step: 1, init: 12 },
        { id: 'r', name: '行の数', min: 1, max: 10, step: 1, init: 3 },
      ],
      scene: ({ n, r }) => dotsFig(n, Math.min(r, n)),
      say: ({ n, r }) => (isPrime(n) ? `$${n}$ は、1行か $${n}$ 行でしか、きれいな長方形にならない。**素数**` : r > 1 && r < n && n % r === 0 ? `$${n}=${r}×${n / r}$。長方形になるから、$${n}$ は**素数ではない**` : `$${n}$ は、${listMx(divisors(n).slice(1, -1))} 行のとき、長方形になる`),
      hint: '行の数を変えて、赤い「あまり」が出ない形をさがそう',
    },
    warn: '奇数がぜんぶ素数なのではない。$51=3×17$、$57=3×19$、$91=7×13$ は、まちがえやすい。',
    ex: vals('isp', [91]),
  },
  {
    title: '素数の見つけ方（ふるい）',
    text: '$1$ を消す。次に $2$、$3$、$5$、$7$ と、小さい素数から順に**その倍数を消す**。残った数が素数。\nこの方法を**エラトステネスのふるい**という。',
    lab: {
      params: [{ id: 's', name: '進める', min: 0, max: 6, step: 1, init: 2, fmt: (v) => ['はじめ', '1 を消す', '2 の倍数', '3 の倍数', '5 の倍数', '7 の倍数', '素数'][v] }],
      scene: ({ s }) => sieveAt(s),
      say: ({ s }) => ['$1$ から $100$ までの数の表', '$1$ は素数ではないので、消す', '$2$ は残して、$2$ より大きい $2$ の倍数を消す', '$3$ は残して、$3$ の倍数を消す。$6$ や $12$ は、もう消えている', '$5$ の倍数を消す。新しく消えるのは $25$ から', '$7$ の倍数を消す。新しく消えるのは $49$、$77$、$91$ だけ', `残った $${primesTo(100).length}$ こが、$100$ までの素数`][s],
      hint: 'つまみを右へ進めて、消えていくようすを見よう',
    },
    ex: vals('sieve', [1, 50]),
  },
  {
    title: '素因数分解と指数',
    text: '自然数を**素数だけのかけ算**で表すことを**素因数分解**という。かけ算のもとになる数を**因数**、素数の因数を**素因数**という。\n同じ数は**指数**でまとめて、**累乗**の形で書く。',
    lab: {
      params: [{ id: 'i', name: '数', min: 0, max: 11, step: 1, init: 5, fmt: (v) => `${NS[v]}` }],
      scene: ({ i }) => {
        const n = NS[i],
          ps = flat(factor(n));
        return treeFig(n, ps, ps.length - 1, penOf(n));
      },
      say: ({ i }) => `$${NS[i]}=${facMx(factor(NS[i]), penOf(NS[i]))}$`,
      hint: '数を変えて、枝の先の素数を集めてみよう',
    },
    warn: '$4$ や $6$ や $9$ を残したまま、終わりにしないこと。枝の先が、ぜんぶ素数になるまで分ける。',
    ex: vals('pf', [360]),
  },
  {
    title: 'はしご算の書き方',
    text: '小さい素数で順にわり、答えを下に書く。答えが素数になったら終わり。\n**左の数と、いちばん下の数**を、ぜんぶかける。',
    play: [treeFig(60, [2, 2, 3, 5], 3, pens), ladder1(60, [2, 2, 3, 5], pens)],
    lines: [calc0(`60=${facMx(F60, pens)}`)],
    warn: '「$2$、$2$、$3$、$5$」とならべるだけではなく、かけ算の形で書く。どんな順にわっても、答えは同じ。',
    ex: vals('pf', [84]),
  },
  {
    title: '約数と、約数の個数',
    text: '約数は、素因数の**一部をえらんでかけた数**。素数ごとに「$0$ 枚から何枚か」をえらぶ。\n**約数の個数＝（指数＋1）を、ぜんぶかけた数**。',
    fig: choiceFig(F72, 2, pens, '4×3=12"（こ）"'),
    lines: [calc0(`72=${facMx(F72, pens)}`), calc0('(#a{3}+1)×(#b{2}+1)=12"（こ）"')],
    warn: '$1$ とその数自身も約数。書きわすれが多い。',
    ex: vals('divs', [72], ['all']),
  },
  {
    title: '最大公約数と最小公倍数',
    text: '2つの数の素因数を、2つの輪に入れる。**重なりをかけると最大公約数**、**ぜんぶをかけると最小公倍数**。',
    lab: {
      params: [
        { id: 'a', name: '左の数', min: 6, max: 60, step: 6, init: 12 },
        { id: 'b', name: '右の数', min: 4, max: 60, step: 4, init: 20 },
      ],
      scene: ({ a, b }) => venn(a, b),
      say: ({ a, b }) => {
        const g = gcdAll([a, b]);
        return `重なりは $${g}$（最大公約数）。ぜんぶで $${a / g}×${g}×${b / g}=${lcmAll([a, b])}$（最小公倍数）`;
      },
      hint: '左と右の数を変えて、重なりのカードを見よう。カードが無い所は $1$',
    },
    ex: vals('gcm', ['24,36'], ['g', 'lad']),
  },
  {
    title: '指数をくらべる方法',
    text: '素数ごとに、指数をくらべる。\n**最大公約数は小さいほう**、**最小公倍数は大きいほう**をとって、かける。',
    lines: [eq('24', '#a{2^3}×#b{3}'), eq('60', '#a{2^2}×#b{3}×#c{5}'), eq('"最大公約数"', '#a{2^2}×#b{3}=12'), eq('"最小公倍数"', '#a{2^3}×#b{3}×#c{5}=120')],
    warn: '小さいほう・大きいほうを、反対にしないこと。最大公約数は、もとの数より大きくならない。',
    ex: vals('gcm', ['24,60'], ['l', 'exp']),
  },
  {
    title: 'ある自然数の2乗にする',
    text: '**指数がぜんぶ偶数**なら、同じ組が2つできて、ある自然数の2乗になる。\nたりない素数をかけるか、はんぱな素数でわる。',
    play: [pairFig(F60, 2, 'x', 'slots', pens), pairFig(F60, 2, 'x', 'fix', pens), pairFig(F60, 2, 'x', 'root', pens)],
    lines: [ctr('60×15=2^2×3^2×5^2=(2×3×5)^2=30^2')],
    warn: 'かける数（$15$）と、2乗されたもとの数（$30$）を、とりちがえないこと。',
    ex: vals('sq', [360], ['x', 'p2']),
  },
  {
    title: '文章題の見分け方',
    text: '**同じ大きさに分ける・配る** → わりきる数 → **最大公約数**。\n**ならべてそろえる・次に同時になる** → 倍数 → **最小公倍数**。',
    play: [rectFig(12, 18), rectFig(12, 18, 6, { side: true, hot: true }), timeFig(12, 18, 36, { upA: 35, upB: 35, names: ['12分おき', '18分おき'], unit: '分' }), timeFig(12, 18, 36, { upA: 36, upB: 36, meet: true, names: ['12分おき', '18分おき'], unit: '分' })],
    warn: '「できるだけ大きい」ときいて、最小公倍数にしないこと。答えが、もとの数より大きくなるか、小さくなるかを、先に考えよう。',
    ex: vals('tile', [24, 36], ['cut']),
  },
];
/** まとめの図でえらべる数。枝の形が、いろいろになるように */
const NS = [6, 12, 18, 30, 36, 60, 64, 84, 90, 100, 126, 180];
export { product };
