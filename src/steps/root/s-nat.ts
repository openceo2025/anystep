/* √が整数（自然数）になる n：√(kn)・√(k/n) は素因数の組、√(k−n)・√(k＋n) は2乗の数の数直線で考える。 */
import { UserError } from '../../core/step.ts';
import { choose, steps, why, type Builder } from '../../kit/build.ts';
import { ctr } from '../../kit/line.ts';
import { until } from '../../kit/rng.ts';
import type { KitSolution } from '../../kit/theme.ts';
import { rInt, rOpt, vals } from '../../kit/vals.ts';
import { pairsFig, squaresFig } from './figs2.ts';
import { factor, factorMx, isqrt, listMx, listTx, wrapMx, type Part } from './part.ts';

const OPS = ['mul', 'div', 'sub', 'add'] as const;
type Op = (typeof OPS)[number];
export interface NatP {
  k: number;
  op: Op;
  /** 整数（0 もよい）か、自然数か */
  zero: boolean;
}
/** √ の中の式 */
const inn = ({ k, op }: NatP): string => (op === 'mul' ? `${k}n` : op === 'div' ? `[${k}/n]` : op === 'sub' ? `${k}-n` : `${k}+n`);
const ps = (k: number): number[] => factor(k).flatMap(([p, e]) => Array.from({ length: e }, () => p));
/** k = m×s²（m は、組にならなかった素数の積） */
function split(k: number): { m: number; s: number; odd: number[] } {
  let m = 1,
    s = 1;
  const odd: number[] = [];
  for (const [p, e] of factor(k)) {
    s *= p ** Math.floor(e / 2);
    if (e % 2) {
      m *= p;
      odd.push(p);
    }
  }
  return { m, s, odd };
}
/** あてはまる n をぜんぶ（× と ＋ は、小さいほうから3つ） */
export function natAll({ k, op, zero }: NatP): number[] {
  const { m, s } = split(k);
  if (op === 'mul') return [1, 2, 3].map((d) => m * d * d);
  if (op === 'div') return Array.from({ length: s }, (_, i) => i + 1).filter((d) => s % d === 0).map((d) => m * d * d);
  const r = Math.floor(Math.sqrt(k));
  if (op === 'sub') return Array.from({ length: r + 1 }, (_, i) => r - i).filter((x) => k - x * x >= 1 && (zero || x > 0)).map((x) => k - x * x);
  return [1, 2, 3].map((i) => (r + i) ** 2 - k);
}
const word = (p: NatP): string => (p.zero ? '整数' : '自然数');

export const nat: Part<NatP> = {
  kind: {
    k: 'nat',
    name: '√が整数になる n',
    group: '√の応用',
    sub: '√(54n)・√(20−n) など',
    form: '√（ {0} {a} n ）の値が\n{b} になる自然数 n は？',
    f: [{ name: '数', ops: '', size: 's' }],
    o: [
      { name: '計算', items: [{ v: 'mul', t: '×' }, { v: 'div', t: '÷' }, { v: 'sub', t: '−' }, { v: 'add', t: '＋' }] },
      { name: '数の種類', items: [{ v: 'n', t: '自然数' }, { v: 'z', t: '整数' }] },
    ],
    ex: [vals('nat', [54], ['mul', 'n']), vals('nat', [20], ['sub', 'z']), vals('nat', [72], ['div', 'n']), vals('nat', [20], ['add', 'n']), vals('nat', [13], ['sub', 'n'])],
    note: '「整数」は、0 もふくめて考える',
  },
  make(t) {
    const r = t.rng();
    if (r < 0.4)
      return vals('nat', [until(() => { const k = t.ri(12, 360), { m, s } = split(k); return s > 1 && m > 1 && m <= 42 && ps(k).every((x) => x <= 13) ? k : null; })], ['mul', 'n']);
    if (r < 0.62)
      return vals('nat', [until(() => { const k = t.ri(18, 500), { m, s } = split(k); return s > 1 && s <= 12 && m > 1 && m <= 42 && ps(k).every((x) => x <= 13) ? k : null; })], ['div', 'n']);
    if (r < 0.88) return vals('nat', [t.ri(8, 60)], ['sub', t.pick(['n', 'z'])]);
    return vals('nat', [t.ri(6, 90)], ['add', 'n']);
  },
  read(v) {
    const op = rOpt(v, 0, OPS),
      z = rOpt(v, 1, ['n', 'z']) === 'z';
    const k = rInt(v.f[0], '数', { min: 1, max: op === 'sub' ? 200 : op === 'add' ? 2000 : 10000 });
    if (op === 'mul' || op === 'div') {
      if (ps(k).length > 10) throw new UserError('素因数の個数が多すぎます。もう少し小さい数にしてください');
      if (ps(k).some((x) => x > 997)) throw new UserError('大きい素数がふくまれています。もう少し小さい数にしてください');
    }
    return { k, op, zero: z };
  },
  text: (p) => `√(${p.op === 'mul' ? `${p.k}n` : `${p.k}${{ div: '÷', sub: '−', add: '＋' }[p.op]}n`}) が${word(p)}になる n`,
  ask: (p) => ({ text: `次の数が${word(p)}になるような${p.op === 'mul' || p.op === 'add' ? '自然数 $n$ のうち、いちばん小さいものを求める。' : '自然数 $n$ を、ぜんぶ求める。'}`, lines: [ctr(`√{${inn(p)}}`)] }),
  start: () => '√の中が、2乗の数になればよい',
  solve(p) {
    const b = steps();
    return p.op === 'mul' || p.op === 'div' ? solvePair(p, b) : solveLine(p, b);
  },
};

/* ---- かけ算・わり算 ---- */

function solvePair(p: NatP, b: Builder): KitSolution {
  const { k, op } = p;
  const { m, s, odd } = split(k),
    P = ps(k),
    all = natAll(p),
    n = all[0],
    mul = op === 'mul';
  const F0 = pairsFig(k === 1 ? [] : [k], 0, { alt: `数 ${k}` }),
    F1 = pairsFig(P, 0, { alt: `素因数 ${P.join('、')}` }),
    F2 = pairsFig(P, 1, { hot: true, alt: `同じ素因数を2つ組にした図。${odd.length ? `1つだけの数は ${odd.join('、')}` : 'ぜんぶ組になっている'}` }),
    F3 = pairsFig(P, 1, mul ? { fill: true, row: String(m * s), alt: `たりない ${odd.join('、')} をおぎなった図` } : { drop: true, row: String(s), alt: `1つだけの ${odd.join('、')} を消した図` });
  const show = mul ? `${k}n` : `[${k}/n]`;
  b.start(ctr(`√{${inn(p)}}`), { label: '問題の式', desc: `√がはずれるのは、√の中が**2乗の数**（1、4、9、16…）のとき`, goal: '√の中が、2乗の数になればよい', fig: F0 });
  if (k > 1)
    b.add(ctr(`${k}=${factorMx(k)}`), {
      label: '素因数分解する',
      goal: `$${k}$ が、どんな素数のかけ算かを調べる`,
      desc: P.length === 1 ? `$${k}$ は素数。これ以上分けられない` : `小さい素数から、順にわっていく`,
      fig: F1,
      fresh: true,
      quiz: choose(`$${k}$ を素因数分解すると？`, `$${factorMx(k)}$`, wrongFactor(k)),
      why: why('なぜ、素因数分解するの？', '2乗の数は、**同じ素数が2つずつ**の組になっている。素数に分けると、組になるかが見える。', [{ lines: [ctr('36=2×2×3×3=(2×3)^2'), ctr('12=2×2×3')], note: '36 はぜんぶ組になっている。12 は、3 が1つだけ' }], `そのままの $${k}$ を見ていても、組は見えないよ。`),
    });
  b.add(ctr(odd.length ? `${show}=${mul ? `${s > 1 ? `#a{${s}^2}×` : ''}#e{${odd.join('×')}}×n` : `[${s > 1 ? `#a{${s}^2}×` : ''}#e{${odd.join('×')}}/n]`}` : k === 1 ? `${show}=${mul ? '1×n' : '[1/n]'}` : `${k}=#a{${s}^2}`), {
    label: '2つ組に分ける',
    goal: '同じ素数を、2つずつの組にする',
    desc: odd.length ? `組にならずに残ったのは、$${odd.join('$ と $')}$` : 'ぜんぶ組になった。もう2乗の数',
    fig: F2,
    fresh: true,
    quiz: k === 1 ? undefined : choose('2つ組にならない素数は、どれ？', odd.length ? `$${odd.join('$ と $')}$` : '1つも無い', [
      ...factor(k).filter(([q]) => !odd.includes(q)).map(([q]): [string, string] => [`$${q}$`, `$${q}$ は偶数個あるから、ぜんぶ組になるよ`]),
      odd.length > 1 ? [`$${odd[0]}$ だけ`, 'ほかにも、1つだけの数がないかな'] : odd.length ? ['1つも無い', '指数を見よう。奇数のものは、1つあまるよ'] : [`$${factor(k)[0][0]}$`, '指数が偶数なら、ぜんぶ組になるよ'],
      odd.length ? [`$${factor(k).map(([q]) => q).join('$ と $')}$`, '指数が奇数のものだけを、えらぼう'] : null,
    ]),
    why: why('組になっているかは、どこで分かるの？', '素因数分解の**指数**を見る。**偶数なら、ぜんぶ組**。奇数なら、1つあまる。', [{ fig: F2, note: '上と下に同じ数がならべば、2乗の数' }], '指数が1のときは「1」が書かれていない。見おとさないように。'),
  });
  if (mul) {
    const wrong: ([string, string] | null)[] = [
      [`$n=${k}$`, `$${k}×${k}$ も2乗の数だけれど、もっと小さい n があるよ`],
      odd.length > 1 ? [`$n=${odd[0]}$`, 'もう1つ、あいている所があるよ'] : null,
      m * 4 !== n ? [`$n=${m * 4}$`, 'これもあてはまるけれど、いちばん小さいのは？'] : null,
      [`$n=${s === n ? s + 1 : s}$`, '組になった数ではなく、たりない数をおぎなうよ'],
    ];
    b.add(ctr(odd.length > 1 ? `n=#b{${odd.join('×')}}=${n}` : `n=#b{${n}}`), {
      label: 'たりない数をおぎなう',
      goal: '1つだけの数に、もう1つずつ相手を作る',
      desc: odd.length ? `$n$ が $${odd.join('$ と $')}$ をもっていれば、ぜんぶ組になる` : 'もう組になっているから、$n=1$ がいちばん小さい',
      fig: F3,
      fresh: true,
      quiz: choose('いちばん小さい自然数 n は？', `$n=${n}$`, wrong),
      why: why('なぜ、それがいちばん小さいの？', 'たりない数だけをかければ、むだが無いから。', [{ play: [F2, F3], note: '上の段の積と下の段の積が同じになれば、√がはずれる' }], `ほかにも $n=${all[1]}$、$${all[2]}$ …（$${n}$ に 4、9… をかけた数）があてはまる。いちばん小さいのが $${n}$。`),
    });
    b.add(ctr(`√{${k}×${n}}=√{${k * n}}=${m * s}`), {
      label: '√がはずれるか見る',
      goal: `$n=${n}$ を入れて、たしかめる`,
      desc: `$${m * s}^2=${k * n}$。√がはずれて、$${m * s}$ になった`,
      fresh: true,
    });
    return b.done({ answer: `$n=${n}$（√の値は $${m * s}$）`, check: `$${k}×${n}=${k * n}=${m * s}^2$。たしかに、2乗の数になっている！`, doneGoal: 'いちばん小さい n が、見つかった！' });
  }
  b.add(ctr(odd.length > 1 ? `n=#e{${odd.join('×')}}=${n}` : `n=#e{${n}}`), {
    label: 'あまった数でわる',
    goal: '1つだけの数を、わり算で消す',
    desc: odd.length ? `$${odd.join('$ と $')}$ をわって消すと、残りはぜんぶ組になる` : 'もう組になっているから、$n=1$ でよい',
    fig: F3,
    fresh: true,
    quiz: choose('いちばん小さい自然数 n は？', `$n=${n}$`, [
      odd.length > 1 ? [`$n=${odd[0]}$`, 'もう1つ、あまっている数があるよ'] : null,
      [`$n=${k}$`, 'これも √1 になってあてはまるけれど、もっと小さい n があるよ'],
      [`$n=${s === n ? s + 1 : s}$`, '組になった数ではなく、あまった数を消すよ'],
      [`$n=${n + 1}$`, `$${k}$ がわりきれるか、たしかめよう`],
    ]),
    why: why('かけるときと、同じ数でいいの？', `**かける**ときは相手をおぎなう。**わる**ときは、あまりを消す。どちらも、あまった数 $${m}$ がかぎ。`, [{ play: [F2, F3], note: '1つだけの数が消えて、組だけが残る' }]),
  });
  if (all.length > 1)
    b.add(all.slice(0, 6).map((x) => ctr(`n=${x}"　→　"√{${k / x}}=${isqrt(k / x)}`)), {
      label: 'ほかの n もさがす',
      goal: '組ごと、わって消してもよい',
      desc: `組になった数を、**2つまとめて**消しても、残りは組のまま。$n$ は ${listTx(all)}`,
      fresh: true,
      quiz: choose('n は、これだけ？', 'まだある', [['これだけ', '2つ組を1組、まるごと消したらどうなるかな']]),
      why: why('なぜ、組ごと消してもいいの？', `$${m}$ に、2乗の数をかけた $n$ なら、残りも2乗の数になる。`, [{ lines: all.slice(0, 4).map((x) => ctr(`${x}=${m}×${isqrt(x / m)}^2`)) }], `$n=${k}$ のとき $√1=1$。1 も自然数だから、わすれないように。`.replace(/^\$n=\d+\$/, `$n=${all[all.length - 1]}$`).replace('√1=1', `√{${k / all[all.length - 1]}}=${isqrt(k / all[all.length - 1])}`).replace('1 も自然数だから、', k / all[all.length - 1] === 1 ? '1 も自然数だから、' : '')),
    });
  else b.add(ctr(`√{[${k}/${n}]}=√{${k / n}}=${s}`), { label: '√がはずれるか見る', goal: `$n=${n}$ を入れて、たしかめる`, desc: `√がはずれて、$${s}$ になった`, fresh: true });
  return b.done({ answer: all.length > 1 ? `${wrapMx(`n=${listMx(all.map(String))}`)}（いちばん小さいのは $${n}$）` : `$n=${n}$`, check: `$n=${n}$ のとき、$√{[${k}/${n}]}=√{${k / n}}=${s}$。√がはずれた！`, doneGoal: 'n が、ぜんぶ見つかった！' });
}
function wrongFactor(k: number): ([string, string] | null)[] {
  const f = factor(k);
  const w = (g: [number, number][]): string => g.map(([p, e]) => (e === 1 ? `${p}` : `${p}^{${e}}`)).join('×');
  const [p, e] = f[0];
  const half = k % 2 === 0 && k > 8 ? [`$2×${k / 2}$`, `$${k / 2}$ は、まだ素数の積に分けられるよ`] : null;
  return [
    k / 2 > 3 && factor(k / 2).reduce((s, [, x]) => s + x, 0) > 1 ? (half as [string, string] | null) : null,
    [`$${w([[p, e + 1], ...f.slice(1)])}$`, 'かけ算をして、もとの数にもどるか、たしかめよう'],
    e > 1 ? [`$${w([[p, e - 1], ...f.slice(1)])}$`, `$${p}$ は、何回われるかな`] : [`$${w([...f.slice(0, -1), [f[f.length - 1][0], f[f.length - 1][1] + 1]])}$`, 'かけ算をして、もとの数にもどるか、たしかめよう'],
  ];
}

/* ---- ひき算・たし算 ---- */

function solveLine(p: NatP, b: Builder): KitSolution {
  const { k, op, zero } = p;
  const sub = op === 'sub',
    all = natAll(p),
    r = Math.floor(Math.sqrt(k)),
    ex = r * r === k;
  const vs = all.map((n) => (sub ? k - n : k + n));
  const to = sub ? Math.max(k, 2) * 1.03 : (r + 3) ** 2,
    from = sub ? 0 : Math.max(0, r * r - 1);
  /* 矢印を見せる2乗の数。k に近すぎると、矢印と字が重なるので、少しはなれたものを2つえらぶ */
  const far = vs.filter((v) => Math.abs(k - v) > (to - from) * 0.17).slice(0, 2),
    pk = sub && far.length ? far : vs.slice(0, 1);
  const F = (o: { mark?: boolean; pick?: number[]; done?: number[] }): ReturnType<typeof squaresFig> => squaresFig(k, { to, from, sign: sub ? -1 : 1, ...o, alt: `数直線の上の ${k} と、2乗の数` });
  b.start(ctr(`√{${inn(p)}}`), { label: '問題の式', desc: `√がはずれるのは、√の中が**2乗の数**のとき。$${inn(p)}$ が、どの2乗の数になるかを考える`, goal: '√の中が、2乗の数になればよい', fig: F({}) });
  if (!all.length) {
    b.add(ctr(`${inn(p)}<1`), { label: '2乗の数をさがす', goal: `$${k}$ より小さい2乗の数をさがす`, desc: `$n$ は 1 以上だから、$${k}-n$ は $0$ 以下。自然数の2乗にはならない`, fig: F({ mark: true }), fresh: true, why: why('0 は、だめなの？', '√0 = 0。0 は整数だけれど、自然数ではない。', [{ lines: ctr('√0=0') }]), quiz: choose('あてはまる n は？', '1つも無い', [['$n=1$', '√ の値は、0 になるよ。0 は自然数かな']]) });
    return b.done({ answer: 'あてはまる自然数 n は無い', check: '√0 = 0 は、自然数ではない。', doneGoal: 'たしかめられた！' });
  }
  if (sub) {
    b.add(ctr(`0≦${inn(p)}<${k}`), {
      label: '√の中の範囲を調べる',
      goal: '√の中が、どんな大きさになるかを調べる',
      desc: `自然数 $n$ をひくから、√の中は $${k}$ より小さい。でも、負の数にはできないから、$0$ 以上`,
      fresh: true,
      quiz: choose(`$${inn(p)}$ は、どんな大きさ？`, `$0$ 以上で、$${k}$ より小さい`, [[`$${k}$ より大きい`, `$n$ をひくから、$${k}$ より小さくなるよ`], ['負の数でもよい', '√の中は、負の数にできないよ']]),
      why: why('なぜ、0 以上なの？', '2乗して負になる数は無い。だから、√の中は 0 以上。', [{ lines: [ctr('√0=0'), ctr('√4=2')] }], zero ? '「整数」になればよいから、√0 = 0 も入る。わすれないように。' : '「自然数」になればよいから、√0 = 0 は入らない。'),
    });
    b.add(ctr(`${inn(p)}=${vs.length <= 9 ? listMx(vs.map(String)) : `${vs[0]}"、"${vs[1]}"、…、"${vs[vs.length - 1]}`}`), {
      label: '2乗の数をならべる',
      goal: `その範囲にある2乗の数を、ぜんぶ書く`,
      desc: `$${k}$ より小さい2乗の数は、${listTx(vs)}${ex ? `。$${k}$ は、$n=0$ になるから入らない` : ''}${zero ? '。$0$ も、$0^2$ だから入る' : '。$0$ は、√0 = 0 で自然数にならないから入れない'}`,
      fresh: true,
      fig: F({ mark: true }),
      quiz: choose(`√の中になれる2乗の数は？`, listTx(vs), [
        zero ? [listTx(vs.slice(0, -1)), '$√0=0$。0 も整数だよ'] : [listTx([...vs, 0]), '$√0=0$。0 は自然数かな'],
        [listTx([(r + 1) ** 2, ...vs]), `$${(r + 1) ** 2}$ は、$${k}$ より小さいかな`],
        vs.length > 2 ? [listTx(vs.slice(1)), `$${k}$ より小さい2乗の数が、もう1つあるよ`] : null,
      ].filter((x) => x && x[0] !== '') as [string, string][]),
      why: why('なぜ、2乗の数だけなの？', '√がはずれて整数になるのは、√の中が 0、1、4、9、16… のときだけ。', [{ fig: F({ mark: true }), note: '青い点が、2乗の数' }]),
    });
    const lines = (all.length <= 5 ? all : [...all.slice(0, 3)]).map((n) => ctr(`${k}-n=${k - n}"　→　"n=${n}`));
    b.add(lines, {
      label: 'n を求める',
      goal: 'それぞれの2乗の数から、n を求める',
      desc: `$n=${k}-$（2乗の数）。${all.length > 5 ? `のこりも同じようにして、${listTx(all.slice(3), 12)}` : `ぜんぶで $${all.length}$ 個`}`,
      fresh: true,
      fig: F({ mark: true, pick: pk, done: vs }),
      quiz: choose(`$${k}-n=${vs[0]}$ のとき、n は？`, `$n=${all[0]}$`, [
        [`$n=${k + vs[0]}$`, `$${k}$ から何をひくと、$${vs[0]}$ になるかな`],
        [`$n=${vs[0]}$`, `$${vs[0]}$ は、√の中の数だよ。n は、$${k}$ からひく数`],
        [`$n=${all[0] + 1}$`, 'ひき算を、たしかめよう'],
      ]),
      why: why('矢印は、何を表しているの？', `数直線で、$${k}$ から2乗の数まで左へもどる長さが $n$。`, [{ fig: F({ mark: true, pick: pk, done: vs }), note: `$${k}$ から $${pk[0]}$ までは $${k - pk[0]}$` }]),
    });
    return b.done({ answer: wrapMx(`n=${listMx(all.map(String))}`), check: vs.length === 1 ? `√の値は $${isqrt(vs[0])!}$。${word(p)}になっている！` : `√の値は、順に ${listTx(vs.map((v) => isqrt(v)!), 15)}。どれも${word(p)}！`, doneGoal: 'n が、ぜんぶ見つかった！' });
  }
  b.add(ctr(`${inn(p)}>${k}`), {
    label: '√の中の範囲を調べる',
    goal: '√の中が、どんな大きさになるかを調べる',
    desc: `$n$ は自然数だから、$${k}$ より大きくなる`,
    fresh: true,
    why: why('なぜ、大きいほうを見るの？', `$${k}$ に、1 以上の数をたすから。数直線では、右へ進む。`, [{ fig: F({ mark: true }), note: `$${k}$ より右にある2乗の数をさがす` }]),
  });
  b.add(ctr(`${k}<${vs[0]}=${r + 1}^2`), {
    label: '次の2乗の数を見つける',
    goal: `$${k}$ より大きい、いちばん近い2乗の数をさがす`,
    desc: `$${r}^2=${r * r}$ は${ex ? `ちょうど $${k}$ で、$n=0$ になってしまう` : `小さすぎる`}。次の $${r + 1}^2=${vs[0]}$ が、いちばん近い`,
    fresh: true,
    fig: F({ mark: true }),
    quiz: choose(`$${k}$ より大きい、いちばん近い2乗の数は？`, `$${vs[0]}$`, [[`$${r * r}$`, `$${k}$ より大きい数をさがそう`], [`$${vs[1]}$`, 'もっと近い2乗の数があるよ'], [`$${k + 1 === vs[0] ? k + 2 : k + 1}$`, 'それは、何かの2乗になっているかな']]),
    why: why('2乗の数は、どうやってさがすの？', '$1$、$4$、$9$、$16$、$25$…と、順に2乗していけば見つかる。', [{ lines: [ctr(`${r}^2=${r * r}`), ctr(`${r + 1}^2=${(r + 1) ** 2}`)] }]),
  });
  b.add(ctr(`n=${vs[0]}-${k}=${all[0]}`), {
    label: 'n を求める',
    goal: `$${k}$ に何をたすと、$${vs[0]}$ になるかを求める`,
    desc: `$${k}+n=${vs[0]}$ だから、$n=${all[0]}$`,
    fresh: true,
    fig: F({ mark: true, pick: vs.slice(0, 1), done: vs }),
    quiz: choose('いちばん小さい自然数 n は？', `$n=${all[0]}$`, [[`$n=${vs[0]}$`, `それは、√の中の数。$${k}$ に何をたしたかな`], [`$n=${all[1]}$`, 'もっと小さい n があるよ'], [`$n=${r + 1}$`, 'それは、√の値だよ']]),
    why: why('n は、ほかにもあるの？', 'その次の2乗の数を使えば、いくらでも見つかる。', [{ fig: F({ mark: true, pick: vs.slice(0, 2), done: vs }), note: `$n=${all[1]}$ のとき、$√{${vs[1]}}=${r + 2}$` }]),
  });
  return b.done({ answer: `$n=${all[0]}$（√の値は $${r + 1}$）`, check: `$√{${k}+${all[0]}}=√{${vs[0]}}=${r + 1}$。√がはずれた！`, doneGoal: 'いちばん小さい n が、見つかった！' });
}
