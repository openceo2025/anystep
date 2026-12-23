/* 「なぜ？」の説明。どれも、その問題の数で説明する。画面には依存しない。 */
import { paper, PW, at, boxAt } from '../../figure/chart.ts';
import { txt, type El, type Scene } from '../../figure/scene.ts';
import { why } from '../../kit/build.ts';
import { calc, calc0, ctr } from '../../kit/line.ts';
import type { Why } from '../../kit/theme.ts';
import { card, evenFork, forkDepth, forkFig, ladder1, pairFig, treeFig, vennFig } from './figs.ts';
import { choiceFig, dotsFig, gridFig, rectFig, timeFig } from './figs2.ts';
import { digits, digitSum, expOf, facMx, factor, flat, flatMx, gcdAll, lcmAll, nextPrime, pensFor, product, type Fac, type Pens } from './num.ts';

/* ---- 素数 ---- */

const twoPens = pensFor([2, 3, 5, 7]);
/** 1 をまぜると、分け方がいくつもできてしまう */
const onesFig = (k: number): Scene => {
  const els: El[] = [];
  for (let i = 0; i < k; i++) els.push(boxAt(`o${i}`, PW / 2 - 92 + i * 32, 6, 26, 26, { pen: 'g', dash: true, w: 1.5 }), txt(`ot${i}`, at(PW / 2 - 79 + i * 32, 19), '1', { size: 15, pen: 'g' }));
  els.push(...card('a', 2, PW / 2 + 40, 19, 'a'), ...card('b', 3, PW / 2 + 74, 19, 'b'));
  return paper(els, 40, `6 = ${'1×'.repeat(k)}2×3`);
};
export const whyOne = (): Why =>
  why(
    'なぜ、1 は素数に入れないの？',
    '素数は、**約数が 1 とその数自身の、ちょうど2つ**の数。$1$ の約数は $1$ だけで、1つしかない。',
    [
      { lines: [calc0('6=2×3'), calc0('6=#g{1×}2×3'), calc0('6=#g{1×1×1×}2×3')] },
      { play: [onesFig(0), onesFig(1), onesFig(2), onesFig(3)], note: '$1$ は、いくつかけても数が変わらない。$1$ も素数にすると、$6$ の分け方がいくつもできてしまう' },
      { text: '$1$ を入れなければ、どの数も、素数のかけ算への分け方は**ただ1通り**になる。' },
    ],
    '$2$ は偶数だけれど、約数が $1$ と $2$ の2つだから素数。偶数の素数は $2$ だけだよ。',
  );
export const whyPrime = (n: number): Why => {
  const small = n <= 60 ? n : 12;
  const d = factor(small)[0][0];
  return why(
    '素数って、どんな数？',
    '**約数が、1 とその数自身の2つだけ**の自然数。それより小さい数のかけ算には、分けられない。',
    [
      { play: [dotsFig(7, 1), dotsFig(7, 2), dotsFig(7, 3)], note: '点 $7$ 個は、1行にならべるしかない。2行や3行では、あまりが出る。だから $7$ は素数' },
      ...(d < small ? [{ play: [dotsFig(small, 1), dotsFig(small, d)], note: `点 $${small}$ 個は、$${d}$ 行にきれいにならぶ。$${small}=${d}×${small / d}$ と分けられるから、素数ではない` }] : []),
      { lines: ctr('2"、"3"、"5"、"7"、"11"、"13"、"17"、"19"、"…'), note: '小さいほうからならべた素数' },
    ],
    '奇数がぜんぶ素数なのではない。$9=3×3$、$15=3×5$ は素数ではないよ。',
  );
};
/** なぜ、その素数でわれると分かるのか */
export function whyDivide(m: number, p: number): Why {
  const tens = Math.floor(m / 10),
    one = m % 10;
  if (p === 2 || p === 5) {
    return why(
      `${p} でわれるかは、どこを見る？`,
      p === 2 ? '**一の位が 0、2、4、6、8** なら、$2$ でわりきれる。' : '**一の位が 0 か 5** なら、$5$ でわりきれる。',
      m >= 10
        ? [
            { lines: [calc0(`${m}`), calc(`#g{10×${tens}}+#e{${one}}`)] },
            { text: `$10$ は $${p}$ でわりきれるから、$10×${tens}$ の部分は、いつも $${p}$ でわりきれる。あとは、のこった**一の位**の $${one}$ だけを見ればいい。` },
          ]
        : [{ lines: ctr(`${m}=${p}×${m / p}`) }, { text: '小さい数は、九九で考えれば分かる。' }],
    );
  }
  if (p === 3) {
    const ds = digits(m),
      s = digitSum(m);
    if (m < 10) return why('3 でわれるかは、どこを見る？', '**位の数をぜんぶたした和**が $3$ の倍数なら、$3$ でわりきれる。', [{ lines: ctr(`${m}=3×${m / 3}`), note: '1けたの数は、九九で考えれば分かる' }]);
    const two = ds.length === 2;
    return why('3 でわれるかは、どこを見る？', '**位の数をぜんぶたした和**が $3$ の倍数なら、$3$ でわりきれる。', [
      two
        ? { lines: [calc0(`${m}`), calc(`10×${ds[0]}+${ds[1]}`), calc(`#g{9×${ds[0]}}+#e{${ds[0]}+${ds[1]}}`)] }
        : { lines: [calc0('10=9+1'), calc0('100=99+1'), calc0('1000=999+1')], note: '$9$、$99$、$999$ は、どれも $3$ でわりきれる' },
      { text: two ? `$9×${ds[0]}$ は $3$ でわりきれる。のこった $${ds.join('+')}=${s}$ を見ればいい。` : `だから、$3$ でわりきれない分は、位の数の分だけ。$${ds.join('+')}=${s}$ を見ればいい。` },
    ]);
  }
  return why(
    `4 や 6 では、ためさなくていいの？`,
    '**素数だけ**をためせばいい。$4$ や $6$ でわれる数は、先に $2$ でわれているはずだから。',
    [
      { lines: [calc0('4=2×2'), calc0('6=2×3'), calc0('9=3×3')], note: '素数でない数は、もっと小さい素数のかけ算でできている' },
      { text: `$${m}$ は、${[2, 3, 5, 7, 11, 13].filter((q) => q < p).slice(-3).map((q) => `$${q}$`).join('、')} では、もうわりきれない。だから、次の素数の $${p}$ をためす。` },
    ],
  );
}
/** 素数に見えて、素数ではない数 */
export const whyTrap = (n: number, p: number): Why =>
  why(
    'なぜ、素数に見えてしまうの？',
    p <= 5 ? `$${n}$ は、$${p}$ でわれる。$2$、$3$、$5$ でわれるかは、わり算をしなくても見分けられる。` : '**九九に出てこない数**は、分けられないように見える。でも、$7$ や $11$ や $13$ でわれることがある。',
    [
      { lines: [calc0('51=3×17'), calc0('57=3×19'), calc0('87=3×29'), calc0('91=7×13'), calc0('119=7×17')], note: 'テストで、素数とまちがえやすい数' },
      { text: `$${n}$ も、$${p}×${n / p}$ と分けられる。小さい素数で順にためせば、見落とさない。` },
    ],
    '奇数だから素数、とはかぎらないよ。',
  );
/** ノートに書くときの、はしご算 */
export const whyLadder = (n: number, ps: readonly number[], pens: Pens, open: boolean = false): Why =>
  why(
    'ノートには、どう書くの？',
    '枝分かれの図を、**たてにまっすぐ**書いたものが「はしご算（すだれ算）」。やっていることは同じ。',
    [
      { play: [treeFig(n, ps, ps.length - 1, pens), ladder1(n, ps, pens)], note: '左に出した素数と、いちばん下の素数を、ぜんぶかける', ms: 1500 },
      { lines: ctr(`${n}=${open && ps.length <= 8 ? flatMx(ps, pens) : facMx(factor(n), pens)}`) },
    ],
    'いちばん下の素数を、かけわすれないように。',
  );
/** どんな順に分けても、最後は同じ素数になる */
export function whySame(n: number, pens: Pens): Why {
  const t = evenFork(n),
    D = forkDepth(t);
  return why('ちがう順に分けたら、答えは変わる？', '**変わらない**。どんな順に分けても、最後に残る素数は、いつも同じ。', [
    { play: [...Array.from({ length: D + 1 }, (_, i) => forkFig(t, i, pens)), forkFig(t, D, pens, true)], note: `はじめに $${n}=${t.k![0].v}×${t.k![1].v}$ と分けても、集まる素数は同じ`, ms: 900 },
    { lines: ctr(`${n}=${facMx(factor(n), pens)}`) },
    { text: 'だから、見つけやすい数から分けてもだいじょうぶ。小さい素数から順にためすと、見落としにくい。' },
  ]);
}
/** 指数の意味：2^3 は 2×3 ではない */
export function whyPow(p: number, e: number): Why {
  const q = e < 2 ? 3 : Math.min(e, 4),
    b = e < 2 ? 2 : p;
  const row = (id: string, k: number, y: number): El[] => Array.from({ length: k }, (_, i) => card(`${id}${i}`, b, PW / 2 + (i - (k - 1) / 2) * (b >= 100 ? 48 : 34), y, twoPens(b))).flat();
  return why(
    `${b}×${b}${q > 2 ? `×${b}` : ''}${q > 3 ? '×…' : ''} を、短く書くには？`,
    `同じ数をかけた**個数**を、右上に小さく書く。この小さい数を**指数**、$${b}^${q}$ のような形を**累乗**という。`,
    [
      { fig: paper([...row('p', q, 15), txt('t', at(PW / 2, 46), `${Array(q).fill(b).join('×')}=${b}^${q}`, { size: 16, bold: true })], 58, `${b} のカードが ${q} まい`) },
      { lines: [calc0(`${b}^${q}=${Array(q).fill(b).join('×')}=${b ** q}`), ...(b * q !== b ** q ? [calc0(`${b}×${q}=${b * q}`)] : [])], note: b * q !== b ** q ? `$${b}^${q}$ と $${b}×${q}$ は、ちがう数だよ` : '' },
      { text: '指数が $2$ のときを**2乗（平方）**、$3$ のときを**3乗（立方）**という。指数 $1$ は書かない。' },
    ].map((x) => ('note' in x && !x.note ? { lines: (x as { lines: ReturnType<typeof ctr>[] }).lines } : x)) as Why['blocks'],
    '指数は「かけた個数」。もとの数と指数をかけるのではないよ。',
  );
}
/** なぜ、2乗が n をこえる所まででよいのか */
export function whyStop(n: number, big: number): Why {
  /* 小さい数の例：36 は 6×6 をさかいに、たてと横が入れかわる */
  return why(
    `なぜ、${big} からは ためさなくていいの？`,
    `$${big}×${big}=${big * big}$ が $${n}$ をこえるから。$${big}$ より大きい数でわれるなら、**相手の数はもっと小さい**はず。`,
    [
      { play: [dotsFig(36, 2), dotsFig(36, 3), dotsFig(36, 4), dotsFig(36, 6), dotsFig(36, 9), dotsFig(36, 12)], note: '点 $36$ 個でためすと、$6×6$ をさかいに、同じ形がたおれて出てくるだけ', ms: 1100 },
      { lines: [calc0('2×18'), calc0('3×12'), calc0('4×9'), calc0('6×6'), calc0('9×4#g{"  （4×9 と同じ）"}'), calc0('12×3#g{"  （3×12 と同じ）"}')] },
      { text: `$${n}$ も同じ。$${big}$ より小さい素数でわれなければ、大きい数でもわれない。` },
    ],
  );
}
export const whySieve = (): Why =>
  why(
    'なぜ、倍数を消していくと素数が残る？',
    '$2$ の倍数（$2$ より大きいもの）は、$2$ でわれるから素数ではない。**素数でない数だけが消えていく**。',
    [
      { lines: [calc0('4=#a{2}×2'), calc0('6=#a{2}×3'), calc0('9=#b{3}×3'), calc0('35=#c{5}×7')], note: '素数でない数は、かならず、もっと小さい素数の倍数になっている' },
      { text: '小さい素数から順に、倍数を消していく。最後まで消えなかった数は、どの素数でもわれない。だから素数。この方法を**エラトステネスのふるい**という。' },
    ],
    '$4$ の倍数や $6$ の倍数は、$2$ の倍数を消したときに、もう消えているよ。',
  );
export function whySieveStop(b: number, p: number): Why {
  const q = nextPrime(p);
  return why(`なぜ、${p} の倍数まででいいの？`, `次の素数 $${q}$ は、$${q}×${q}=${q * q}$。$${b}$ をこえるから、$${q}$ で新しく消える数はない。`, [
    { lines: [2, 3, p].filter((k, i, a) => k <= p && a.indexOf(k) === i).map((k) => calc0(`${q}×${k}=${q * k}`)), note: `$${q}$ の倍数の小さいものは、相手が $${q}$ より小さい。だから、もう消えている` },
    { text: `はじめて新しく消えるのは $${q}×${q}=${q * q}$。この表の中には無い。` },
  ]);
}

/* ---- 倍数・約数 ---- */

export const whyMultiple = (a: number, b: number, fa: Fac, fb: Fac): Why => {
  const ok = a % b === 0;
  return why(
    'なぜ、素因数で倍数が分かるの？',
    `$${b}$ の倍数は、$${b}×□$ の形。だから、$${b}$ の素因数を**ぜんぶ**ふくんでいる。`,
    [
      { lines: [calc0(`${b}=${facMx(fb)}`), calc0(`${b}×□=${facMx(fb)}×□`), calc0(`${a}=${facMx(fa)}`)] },
      { text: ok ? `$${a}$ の中に $${facMx(fb)}$ がそろっているから、$${a}=${b}×□$ と書ける。のこりの素数が □ になる。` : `$${a}$ の中に $${facMx(fb)}$ がそろっていない。だから、$${b}×□$ とは書けない。` },
    ],
    '同じ素数が何枚いるかも、数えよう。$12=2^2×3$ には、$2$ が2枚いる。',
  );
};
export const whyChoose = (n: number, f: Fac, pens: Pens): Why =>
  why(
    'なぜ、素数をえらぶと約数になるの？',
    `約数は、$${n}$ の素因数の**一部だけ**をかけた数。のこりの素因数が、わり算の答えになる。`,
    [
      { play: Array.from({ length: f.length + 1 }, (_, i) => choiceFig(f, i, pens)), note: '素数ごとに「何枚使うか」をえらぶ' },
      { lines: ctr(`${n}=#a{${f[0][0]}}×#b{${n / f[0][0]}}`), note: `$${f[0][0]}$ を1枚だけ使うと約数 $${f[0][0]}$。のこりをかけると $${n / f[0][0]}$` },
    ],
    '「1枚も使わない」もえらべる。このときは $1$。だから、えらび方は**指数より1つ多い**。',
  );
export function whyCount(f: Fac, pens: Pens): Why {
  /* 表にしやすい、2種類の素数の例で見せる */
  const g: Fac =
    f.length >= 2 && f[0][1] <= 4 && f[1][1] <= 3
      ? f.slice(0, 2)
      : [
          [2, 2],
          [3, 1],
        ];
  const side = Array.from({ length: g[0][1] + 1 }, (_, k) => g[0][0] ** k),
    top = Array.from({ length: g[1][1] + 1 }, (_, k) => g[1][0] ** k);
  const pp = { side: pens(g[0][0]), top: pens(g[1][0]) };
  const m = product(g.map(([p, e]) => p ** e));
  return why('なぜ、（指数＋1）をかけるの？', '素数ごとに、$0$ 枚から指数の枚数までえらべる。**どれとどれを組み合わせてもよい**から、かけ算になる。', [
    { play: Array.from({ length: side.length + 1 }, (_, i) => gridFig(side, top, i, pp)), note: `$${facMx(g)}=${m}$ なら、たて $${side.length}$ とおり、よこ $${top.length}$ とおりの表になる` },
    { lines: ctr(`(#${pp.side}{${g[0][1]}+1})×(#${pp.top}{${g[1][1]}+1})=${side.length * top.length}"（個）"`) },
    { text: '表のますの数が、約数の個数。素数が3種類あれば、もう1回かける。' },
  ]);
}
export const whyPairs = (n: number): Why =>
  why('約数を見落とさないコツは？', '約数は、**かけて もとの数になる2つの組**で見つかる。', [{ lines: factorPairs(n).map(([a, b]) => calc0(`${a}×${b}=${n}`)) }, { text: '$1$ と、その数自身も約数。両はしから、まん中に向かって組にしていくと、もれが分かる。' }], '$1$ とその数自身を落としやすいので、さいしょに書こう。');
const factorPairs = (n: number): [number, number][] => {
  const out: [number, number][] = [];
  for (let i = 1; i * i <= n && out.length < 6; i++) if (n % i === 0) out.push([i, n / i]);
  return out;
};

/* ---- 最大公約数・最小公倍数 ---- */

const lmr = (a: number, b: number): { L: number[]; M: number[]; R: number[] } => {
  const g = gcdAll([a, b]);
  return { L: flat(factor(a / g)), M: flat(factor(g)), R: flat(factor(b / g)) };
};
export function vennPlay(a: number, b: number, what: 'g' | 'l'): Scene[] {
  const z = lmr(a, b),
    names = [`${a}`, `${b}`] as const,
    pens = pensFor([...new Set([...z.L, ...z.M, ...z.R])].sort((p, q) => p - q));
  return [vennFig({ ...z, names, joined: false }, pens), vennFig({ ...z, names }, pens), vennFig({ ...z, names, hot: what === 'g' ? 'mid' : 'all', foot: what === 'g' ? `最大公約数：${gcdAll([a, b])}` : `最小公倍数：${lcmAll([a, b])}` }, pens)];
}
/** 図で見せる2つの数。3つの数や大きすぎる数の問題では、はじめの2つか、見やすい例を使う */
const nicePair = (a: readonly number[]): [number, number] => {
  const [x, y] = a;
  const z = lmr(x, y);
  return x !== y && [z.L, z.M, z.R].every((q) => q.length <= 6) && z.M.length ? [x, y] : [12, 18];
};
export function whyGcd(a: readonly number[], how: 'lad' | 'exp'): Why {
  const [x, y] = nicePair(a);
  return why(
    how === 'lad' ? 'なぜ、左の数だけをかけるの？' : 'なぜ、指数の小さいほうなの？',
    how === 'lad' ? '左にならぶのは、**どの数にも共通な素数**。ぜんぶかけると、いちばん大きい公約数になる。' : 'どの数もわりきるには、**どの数にも入っている枚数まで**しか使えない。だから、小さいほう。',
    [
      { play: vennPlay(x, y, 'g'), note: `$${x}$ と $${y}$ で、同じカードを重ねる。重なった所が最大公約数`, ms: 1200 },
      { lines: [calc0(`${x}=${facMx(factor(x))}`), calc0(`${y}=${facMx(factor(y))}`), ...(how === 'lad' ? [calc0(`#c{${gcdAll([x, y])}=${facMx(factor(gcdAll([x, y])))}}`)] : [])] },
    ],
    '最大公約数は、もとの数より大きくならない。',
  );
}
export function whyLcm(a: readonly number[], how: 'lad' | 'exp'): Why {
  const [x, y] = nicePair(a);
  return why(
    how === 'lad' ? 'なぜ、左と下をぜんぶかけるの？' : 'なぜ、指数の大きいほうなの？',
    how === 'lad' ? '左は共通な素数、下は**それぞれに残った分**。両方そろって、はじめてどの数の倍数にもなる。' : 'どの数の倍数でもあるには、**いちばん多い枚数**が必要。だから、大きいほう。',
    [
      { play: vennPlay(x, y, 'l'), note: `$${x}$ と $${y}$ の素数を、むだなく、ぜんぶそろえる`, ms: 1200 },
      { text: `重なりのカードを2回かけると、$${x}×${y}=${x * y}$。これも公倍数だけれど、最小ではない。重なりは**1回だけ**かける。` },
    ],
    '最小公倍数は、もとの数より小さくならない。',
  );
}
export const whyLoose = (): Why =>
  why('3つのうち2つだけ、われるときは？', '最小公倍数では、**2つがわれるなら、まだわる**。われない数は、そのまま下に書く。', [
    { lines: [calc0('4"、"6"、"9"  を "2" でわる"'), calc0('#a{2}"、"#a{3}"、"#g{9}')], note: '$9$ は $2$ でわれないので、そのままおろす' },
    { text: '$4$ と $6$ が、どちらも $2$ をもっている。わらずにかけると、$2$ を1回よけいにかけてしまう。' },
  ], '最大公約数のときは、**ぜんぶの数**がわれなければ、そこで終わり。');

/* ---- 2乗にする ---- */

/** ans：この問題の答え（○ の数）。例が同じ数になると答えが先に見えるので、そのときは 2 と 5 の例にかえる */
export function whyEven(k: 2 | 3, ans: number): Why {
  const alt = ans === (k === 2 ? 12 : 6);
  const f: Fac = alt ? [[2, k], [5, k]] : k === 2 ? [[2, 4], [3, 2]] : [[2, 3], [3, 3]];
  const one = alt ? '2×5' : k === 2 ? '2×2×3' : '2×3',
    root = alt ? 10 : k === 2 ? 12 : 6;
  return why(
    k === 2 ? 'なぜ、指数が偶数だと2乗になる？' : 'なぜ、指数が3の倍数だと3乗に？',
    k === 2 ? '指数が偶数なら、素数のカードを**同じ組2つ**に分けられる。同じ数どうしのかけ算＝2乗。' : '指数が $3$ の倍数なら、素数のカードを**同じ組3つ**に分けられる。',
    [
      { play: [pairFig(f, k, 'x', 'cards', twoPens), pairFig(f, k, 'x', 'root', twoPens)], note: `どの段も、かけると $${root}$。だから $${product(f.map(([p, e]) => p ** e))}=${root}^${k}$`, ms: 1200 },
      { lines: [calc0(f.map(([p, e]) => `${p}^${e}`).join('×')), calc(Array(k).fill(`(${one})`).join('×')), calc(`${root}^${k}`)] },
    ],
    k === 2 ? '「偶数の数」ではなくて「**指数**が偶数」。$9=3^2$ は奇数だけれど、$3$ の2乗だよ。' : '**指数**を見よう。素数そのものの大きさは、関係ない。',
  );
}

/* ---- 文章題 ---- */

/** 正方形の1辺を、いくつかためして見せる */
/** 答えを先に見せないように、ちがう大きさの長方形の例で見せる */
export function whyTile(H: number, W: number): Why {
  const [h, w, small, bad, g] = H === 12 && W === 18 ? [8, 12, 2, 3, 4] : [12, 18, 3, 5, 6];
  return why('なぜ、公約数をさがすの？', 'すき間なくしくには、正方形の1辺で、**たてもよこも、わりきれる**ことが必要。両方をわりきる数＝公約数。', [
    { play: [rectFig(h, w, small, { side: true }), rectFig(h, w, bad, { side: true, bad: true }), rectFig(h, w, g, { side: true, hot: true })], note: `たて $${h}$ cm、よこ $${w}$ cm の例。1辺が公約数のときだけ、ぴったりしける`, ms: 1400 },
    { lines: [calc0(`${h}÷${g}=${h / g}`), calc0(`${w}÷${g}=${w / g}`)], note: `どちらもわりきれる、いちばん大きい数が $${g}$` },
  ], '「できるだけ大きい」ときいても、最小公倍数ではないよ。タイルは、もとの長方形より大きくできない。');
}
export const whyJoin = (H: number, W: number): Why =>
  why(
    'なぜ、公倍数をさがすの？',
    `たてにならべた長さは $${H}$ の倍数、よこにならべた長さは $${W}$ の倍数。正方形なら、**2つが等しい**＝公倍数。`,
    [
      { lines: [calc0(`"たて："#b{${[1, 2, 3, 4].map((k) => H * k).join('"、"')}"、"…}`), calc0(`"よこ："#a{${[1, 2, 3, 4].map((k) => W * k).join('"、"')}"、"…}`)] },
      { text: `両方に出てくる、いちばん小さい数が、最小公倍数。` },
    ],
    'ならべると、かならず もとの長方形より大きくなる。だから、公約数ではないよ。',
  );
/** 答えの時間を先に見せないように、4 と 6 の例で見せる */
export function whyMeet(a: number, b: number, unit: string): Why {
  const [x, y] = a === 4 && b === 6 ? [2, 3] : [4, 6],
    L = lcmAll([x, y]);
  const o = { names: [`${x}${unit}ごと`, `${y}${unit}ごと`] as [string, string], unit };
  return why('なぜ、公倍数で そろうの？', `一方は $${a}$ の倍数、もう一方は $${b}$ の倍数のときに起こる。**同時＝両方の倍数**＝公倍数。`, [
    { play: [timeFig(x, y, L, { ...o, upA: 0, upB: 0 }), timeFig(x, y, L, { ...o, upA: L, upB: 0 }), timeFig(x, y, L, { ...o, upA: L, upB: L, meet: true })], note: `$${x}$ ${unit}ごとと $${y}$ ${unit}ごとの例。はじめて点がそろうのが、最小公倍数の $${L}$ ${unit}後`, ms: 1200 },
  ], '間の時間は、だんだん大きくなる。もとの $2$ つの数より小さくはならないから、公約数ではないよ。');
}
export const whyShare = (A: number, B: number): Why => {
  const g = gcdAll([A, B]),
    ok = [2, 3, 5, 7].find((d) => g % d === 0 && d < g) ?? 1,
    ng = [2, 3, 5, 7, 11].find((d) => (A % d === 0) !== (B % d === 0)) ?? 13;
  const row = (X: number, d: number) => calc0(`${X}÷${d}=${Math.floor(X / d)}${X % d ? `" あまり "${X % d}` : ''}`);
  return why('なぜ、公約数をさがすの？', `$${A}$ 個も $${B}$ 個も、あまりなく分けるには、人数で**両方わりきれる**ことが必要。`, [
    { lines: [row(A, ok), row(B, ok)], note: `$${ok}$ 人なら、どちらもぴったり分けられる` },
    { lines: [row(A, ng), row(B, ng)], note: `$${ng}$ 人だと、うまく分けられない` },
    { text: `だから、人数は $${A}$ と $${B}$ の公約数。「できるだけ多く」だから、その中でいちばん大きいものにする。` },
  ], '「できるだけ多く」ときいても、最小公倍数ではないよ。人数は、ものの数より多くできない。');
};
export const whyRemain = (M: number, r: number): Why =>
  why('なぜ、あまりを先にひくの？', 'あまりをのぞいた分は、**ぴったりわりきれる**から。わりきれる形にすると、約数の問題になる。', [
    { play: [dotsFig(17, 5), dotsFig(15, 5)], note: '$17$ 個を $5$ でわると $2$ あまる。$2$ をひいた $15$ なら、ぴったり' },
    { lines: ctr(`${M}-${r}=${M - r}`), note: `$${M}$ をわると $${r}$ あまる数は、$${M - r}$ をわりきる` },
  ], 'わる数は、かならず**あまりより大きい**。あまりのほうが大きければ、まだわれるはずだから。');
export const whyShort = (M: number, r: number): Why =>
  why('なぜ、たりない分をたすの？', 'あと何個かあれば、**ぴったり分けられる**。たりない分をたすと、わりきれる数になる。', [{ lines: ctr(`${M}+${r}=${M + r}`), note: `$${M}$ 個では $${r}$ 個たりない。$${M + r}$ 個なら、ぴったり` }], 'たりないときはたす、あまるときはひく。反対にしないように。');

/** 最大公約数・最小公倍数と、もとの2つの数 */
export const whyGL = (G: number, L: number, A: number): Why => {
  const B = (G * L) / A,
    z = lmr(A, B),
    pens = pensFor([...new Set([...z.L, ...z.M, ...z.R])].sort((p, q) => p - q));
  const names = [`${A}`, `${B}`] as const;
  return why('2つの数の積は、どうなっている？', '**2つの数の積＝最大公約数×最小公倍数**。重なりの部分が、どちらも2回ずつ出てくる。', [
    { play: [vennFig({ ...z, names, hot: 'left' }, pens), vennFig({ ...z, names, hot: 'right' }, pens), vennFig({ ...z, names, hot: 'mid' }, pens), vennFig({ ...z, names, hot: 'all' }, pens)], note: '左の輪＋右の輪＝重なり＋ぜんぶ。どちらも、重なりを2回数える' },
    { lines: [calc0(`${A}×${B}=${A * B}`), calc0(`${G}×${L}=${G * L}`)], note: '同じ数になる' },
  ], '最小公倍数を、わかっている数でわっただけでは、重なりの分がたりないよ。');
};
export const whyCoprime = (G: number, x: number, y: number): Why =>
  why('なぜ、共通の約数があるとだめ？', '重なり（最大公約数）には、**共通な素数がぜんぶ**入っている。重なりの外には、もう共通な素数はない。', [
    { lines: [calc0(`${G}×2"  と  "${G}×4`), calc0(`"最大公約数は "${G}×2=${G * 2}`)], note: `$2$ と $4$ には共通の約数 $2$ がある。だから、最大公約数が $${G}$ でなくなる` },
    { text: `$${x}$ と $${y}$ なら、共通の約数は $1$ だけ。最大公約数は、ちゃんと $${G}$ のまま。` },
  ]);
export { expOf };
