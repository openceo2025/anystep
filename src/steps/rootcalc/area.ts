/* 面積と長さの型：side 正方形の1辺、sum 面積の和と等しい図形、times 面積を何倍かにした図形、rect 長方形の面積・まわりの長さ。
 * どれも「面積の式 → 2乗をはずして √ → √の中を簡単に」という、同じ流れで解く。 */
import { Q, qmul, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import type { Scene } from '../../figure/scene.ts';
import { choose, steps, why, type Builder } from '../../kit/build.ts';
import { ctr, eq } from '../../kit/line.ts';
import { RootCalc, finalMx, sameRoot, surdMx, whyOut } from '../../kit/roots.ts';
import { until } from '../../kit/rng.ts';
import type { Why } from '../../kit/theme.ts';
import { nodesStr, rInt, rNum, rOpt, vals } from '../../kit/vals.ts';
import { mWidth, mx, plain } from '../../math/m.ts';
import { nMx } from '../../math/num.ts';
import { rMx, rmul, rnum, simpRoot, type Rad } from '../../math/radical.ts';
import { pourFig, rectFig, sideFig, timesFig, type Blob } from './figs.ts';
import { NICE, isSum, near, readLen, sqMx, sure, wrapMx, type Len, type Part } from './part.ts';
import { chooseVal } from '../../kit/value.ts';

/** √の中が k²×m の形かを見る。いまの式 now が「2乗の数を見つけた」後なら、分け方を返す */
const cutOf = (now: string): { k: number; m: number } | null => {
  const a = /^√\{(\d+)\^2(?:×([\d×]+))?\}$/.exec(now);
  if (a) return { k: Number(a[1]), m: (a[2] ?? '1').split('×').reduce((s, x) => s * Number(x), 1) };
  const b = /^(\d+)(?:√\{(\d+)\})?$/.exec(now);
  return b ? { k: Number(b[1]), m: Number(b[2] ?? 1) } : null;
};
/** √n の「√で表す」行につける、なぜ？ */
const whyRoot = (n: number, s: string): Why => {
  const k = Math.floor(Math.sqrt(n) + 1e-9),
    just = k * k === n;
  return why(
    `$√{${s}}$ って、どんな数？`,
    `**2乗すると ${plain(s)} になる、正の数**。面積が ${plain(s)} の正方形の、1辺の長さと同じ。`,
    /* 小数・分数でも、となりの2乗の数ではさんで見せる（答えを先に言わない） */
    [
      just
        ? { lines: ctr(`${k}^2=${n}`), note: `だから、$√{${s}}$ は、ちょうど $${k}$` }
        : { lines: [ctr(`${k}^2=${k * k}`), ctr(`${k + 1}^2=${(k + 1) ** 2}`)], note: `$${s}$ は $${k * k}$ と $${(k + 1) ** 2}$ の間。だから $√{${s}}$ は、$${k}$ と $${k + 1}$ の間の数` },
    ],
    `$${s}$ を 2 でわった数では、ないよ。`,
  );
};

/** x²＝N から x＝√N、√の中を簡単にするまで。どの型の終わりも、同じ手 */
export function rootOut(b: Builder, N: string, v: Rat, o: { fig: (now: string, last: boolean) => Scene; what: string; x?: string; tween?: (t: number) => Scene }): { r: RootCalc; v: Rad } {
  const n = v.n / v.d,
    x = o.x ?? 'x';
  const root = `√{${N}}`,
    ans = finalMx(root);
  const r = new RootCalc(b, root, { line: (m) => eq(x, m), quiz: true, fig: (now) => o.fig(now, now === ans) });
  b.add(r.line(true), {
    label: '√で表す',
    goal: `2乗して ${plain(N)} になる正の数を、√で書く`,
    desc: `${o.what}は正の数だから、$${x}$ は $${root}$ のほうだけ`,
    fig: o.fig(root, false),
    ...(o.tween ? { tween: o.tween } : {}),
    why: whyRoot(n, N),
    quiz: choose(
      `$${x}^2=${N}$ になる、正の数 $${x}$ は？`,
      `$${root}$`,
      [
        [`$${nMx(Q(v.n, v.d * 2), N.includes('.'))}$`, `半分にした数を2乗しても、$${N}$ にはならないよ。2乗して $${N}$ になる数をさがそう`],
        [`$±${root}$`, `${o.what}は、負の数にならないよ`],
        [`$${N}^2$`, '2乗するのではなく、2乗をはずす方向に考えよう'],
      ],
      undefined,
      sameRoot,
    ),
  });
  return { r, v: r.run() };
}

/* ==== side：正方形の1辺 ==== */

interface Side {
  s: string;
  q: Rat;
}
export const side: Part<Side> = {
  kind: {
    k: 'side',
    name: '正方形の1辺',
    group: '図形・身のまわり',
    sub: '面積から、1辺の長さを求める',
    form: '面積 {0} $\'cm\'^2$ の正方形の\n1辺の長さを求める',
    f: [{ name: '面積', keys: ['frac'], ops: '.', size: 'm' }],
    ex: [vals('side', [50]), vals('side', [72]), vals('side', [49]), vals('side', [30]), vals('side', ['12.25'])],
    preview: (v) => {
      const q = rNum(v.f[0], '面積', { pos: true });
      return sideFig({ area: `${nMx(q, true)}'cm'^2`, side: 'x' });
    },
  },
  make: (t) => vals('side', [t.pick([8, 12, 18, 20, 24, 27, 28, 32, 40, 45, 48, 50, 54, 63, 72, 75, 80, 98, 108, 128, 150, 162, 200])]),
  read(v) {
    const q = rNum(v.f[0], '面積', { pos: true, max: 100000 });
    if (q.d > 1000) throw new UserError('面積の数がこまかすぎます。小数第3位までにしてください');
    return { s: nodesStr(v.f[0]), q };
  },
  text: (p) => `面積 ${plain(p.s)} cm² の正方形の、1辺の長さ`,
  ask: (p) => ({ text: `面積が $${p.s}$ cm² の正方形がある。1辺の長さは何 cm？` }),
  start: () => '1辺の長さを、√を使って表す',
  solve(p) {
    const b = steps();
    const area = `${p.s}'cm'^2`;
    const fig = (sd: string, cut?: { k: number; m: number } | null, hot = false): Scene => sideFig({ area, side: sd, ...(cut && cut.k > 1 && cut.k <= 30 ? { cut } : {}), hot });
    b.start(eq('x^2', p.s), {
      label: '面積の式を作る',
      desc: '1辺を $x$ cm とすると、面積は $x×x=x^2$',
      goal: '1辺の長さを、√を使って表す',
      fig: fig('x'),
    });
    const { r, v } = rootOut(b, p.s, p.q, { what: '長さ', fig: (now, last) => fig(now, p.q.d === 1 ? cutOf(now) : null, last) });
    const dec = p.s.includes('.') && v[0].n === 1;
    const x = rnum(v);
    return b.done({
      answer: `$${r.answer}$ cm${dec ? `（$${nMx(v[0].c, true)}$ cm）` : ''}`,
      check: `1辺が $${r.answer}$ cm なら、面積は $${sqMx(r.answer)}=${dec ? nMx(p.q, true) : nMx(p.q)}$。もとの面積にもどる！${v[0].n > 1 ? ` 長さは、約 ${near(x)} cm。` : ''}`,
      doneGoal: '面積から、1辺の長さが分かった！',
    });
  },
};

/* ==== sum：面積の和と等しい図形 ==== */

interface Sum {
  c: boolean;
  a: Len;
  b: Len;
}
/** 円の面積の記法：1 なら π だけ、分数なら [9/4]π */
const piMx = (q: Rat): string => (nMx(q) === '1' ? 'π' : `${nMx(q)}π`);
const PAIRS: [number, number][] = [[2, 4], [1, 3], [3, 3], [2, 2], [4, 4], [3, 6], [2, 6], [4, 8], [1, 7], [5, 5], [6, 6], [3, 9], [3, 4], [6, 8], [2, 3], [4, 6], [5, 10], [6, 9]];
/** 両辺を π でわって、消すわけ */
const whyPi = (ls: [string, string], ls2: [string, string]): Why =>
  why('π を、消してもいいの？', '等式は、**両辺を同じ数でわっても**成り立つ。$π$ も約 3.14 という1つの数だから、わってよい。', [{ lines: [eq(...ls), eq(...ls2)], note: '3 で考えても、同じこと。どの項からも、かけている 3 が消える' }]);
/** 2²+4² を (2+4)² としてしまう、まちがい */
function whySquares(p: Sum): Why {
  const [a, b] = p.a.s.includes('√') || p.b.s.includes('√') ? [2, 3] : [p.a.x, p.b.x];
  const s = a + b;
  return why(
    `$${a}^2+${b}^2$ は、$${s}^2$ と同じ？`,
    'ちがう。**2乗してからたす**のと、**たしてから2乗する**のでは、答えが変わる。',
    [
      { lines: [ctr(`${a}^2+${b}^2=${a * a}+${b * b}=${a * a + b * b}`), ctr(`(${a}+${b})^2=${s}^2=${s * s}`)], note: `累乗は、たし算より先に計算する` },
      ...(p.a.s.includes('√') || p.b.s.includes('√') ? [{ text: `$(√a)^2=a$ だから、√の数も、2乗すると√がはずれる。` }] : []),
    ],
  );
}
export const sum: Part<Sum> = {
  kind: {
    k: 'sum',
    name: '面積の和',
    group: '図形・身のまわり',
    sub: '2つの円の面積をたした円の半径',
    form: '{a} {0} cm と {1} cm\n面積の和と、等しい面積の図形を作る',
    f: [
      { name: '1つめ', keys: ['root'], ops: '', size: 's' },
      { name: '2つめ', keys: ['root'], ops: '', size: 's' },
    ],
    o: [{ name: '図形', items: [{ v: 'c', t: '円の半径' }, { v: 's', t: '正方形の1辺' }] }],
    ex: [vals('sum', [2, 4], ['c']), vals('sum', [3, 3], ['s']), vals('sum', [6, 8], ['c']), vals('sum', ['√5', 3], ['s'])],
    preview: (v) => {
      const [a, b] = [readLen(v.f[0], '1つめ'), readLen(v.f[1], '2つめ')];
      return pourFig(v.o[0] === 's' ? 's' : 'c', [{ side: a.s, a: a.x ** 2, pen: 'a' }, { side: b.s, a: b.x ** 2, pen: 'b' }], { side: 'x' }, false);
    },
  },
  /* レベル1は正方形、レベル2からは円（π を消す手がふえる） */
  make: (t, lv) => {
    const [a, b] = t.pick(PAIRS);
    return vals('sum', t.chance(0.5) ? [a, b] : [b, a], [lv < 2 ? 's' : 'c']);
  },
  read(v) {
    const c = rOpt(v, 0, ['c', 's']) === 'c';
    return { c, a: readLen(v.f[0], '1つめの長さ', { max: 100 }), b: readLen(v.f[1], '2つめの長さ', { max: 100 }) };
  },
  text: (p) => `${p.c ? '半径' : '1辺'} ${plain(p.a.s)} cm と ${plain(p.b.s)} cm の${p.c ? '円' : '正方形'}の面積の和`,
  ask: (p) =>
    p.c
      ? { text: `${p.a.s === p.b.s ? `半径 $${p.a.s}$ cm の円が2つある。` : `半径 $${p.a.s}$ cm の円と、半径 $${p.b.s}$ cm の円がある。2つの円の`}面積の和と、等しい面積の円を作る。その円の半径は何 cm？` }
      : { text: `${p.a.s === p.b.s ? `1辺が $${p.a.s}$ cm の正方形が2つある。` : `1辺が $${p.a.s}$ cm の正方形と、1辺が $${p.b.s}$ cm の正方形がある。2つの`}面積の和と、等しい面積の正方形を作る。その1辺は何 cm？` },
  start: (p) => `2つの面積をたして、新しい${p.c ? '円の半径' : '正方形の1辺'}を求める`,
  solve(p) {
    const b = steps();
    const [name, shape, pi] = p.c ? ['半径', '円', 'π'] : ['1辺', '正方形', ''];
    const A = rmul(p.a.v, p.a.v)[0].c,
      B = rmul(p.b.v, p.b.v)[0].c;
    const N: Rat = { n: A.n * B.d + B.n * A.d, d: A.d * B.d };
    const g = Q(N.n, N.d);
    const sq = (l: Len): string => sqMx(l.s);
    const fig = (st: 0 | 1 | 2, x: string): Scene => {
      const P: Blob[] = [
        { side: p.a.s, a: p.a.x ** 2, pen: 'a', ...(st ? { area: pi ? piMx(A) : nMx(A) } : {}) },
        { side: p.b.s, a: p.b.x ** 2, pen: 'b', ...(st ? { area: pi ? piMx(B) : nMx(B) } : {}) },
      ];
      return pourFig(p.c ? 'c' : 's', P, { side: x, ...(st === 2 ? { area: `${nMx(g)}${pi}` } : {}) }, st === 2);
    };
    b.start(ctr(`"新しい${shape}の面積"=#a{"1つめ"}+#b{"2つめ"}`), {
      label: '問題の関係',
      desc: `面積をたす。たすのは、${name}ではない`,
      goal: `2つの面積をたして、新しい${shape}の${name}を求める`,
      fig: fig(0, 'x'),
      why: why(
        `${name}をたしたら、だめなの？`,
        `${name}を2倍にすると、面積は $2×2=4$ 倍。**面積は、${name}と同じようにはふえない**。`,
        [
          { fig: pourFig(p.c ? 'c' : 's', [{ side: '1', area: p.c ? 'π' : '1', a: 1, pen: 'a' }, { side: '1', area: p.c ? 'π' : '1', a: 1, pen: 'b' }], { side: '√2', area: p.c ? '2π' : '2' }, true), note: `${name} 1 の${shape}2つぶんの面積は $${p.c ? '2π' : '2'}$。${name}が 2 の${shape}（面積 $${p.c ? '4π' : '4'}$）より、ずっと小さい` },
        ],
        `$${p.a.s}+${p.b.s}$ を、答えにしないようにしよう。`,
      ),
    });
    const eqn = p.c ? `πx^2=π×${sq(p.a)}+π×${sq(p.b)}` : `x^2=${sq(p.a)}+${sq(p.b)}`;
    const [L, R] = eqn.split('=');
    b.add(eq(L, R), {
      label: '面積の式を作る',
      goal: `新しい${shape}の${name}を x として、式に表す`,
      desc: `求める${name}を $x$ cm とする${p.c ? '。円の面積は、π×（半径の2乗）' : ''}`,
      fig: fig(0, 'x'),
      fresh: true,
      quiz: chooseVal('面積の関係を表す式は、どれ？', `$${eqn}$`, [
        [`$x=${p.a.s}+${p.b.s}$`, `それは、${name}をたした式。たすのは面積だよ`],
        [`$x^2=(${p.a.s}+${p.b.s})^2$`, `たしてから2乗すると、${name}をたした大きな${shape}になってしまうよ`],
        [`$x^2=${p.a.s}+${p.b.s}$`, `右がわは、${name}のままだよ。面積になおそう`],
      ]),
    });
    if (p.c)
      b.add(eq('x^2', `${sq(p.a)}+${sq(p.b)}`), {
        label: '両辺を π でわる',
        goal: 'どの項にもある π を、消す',
        desc: 'どの面積にも $π$ がかかっているので、$π$ でわると消える',
        why: whyPi(['3x', '3×4+3×5'], ['x', '4+5']),
      });
    b.group({ label: '面積をたす', goal: '右がわを計算して、x² の値を出す', desc: `$${nMx(A)}+${nMx(B)}=${nMx(g)}$` });
    b.step(eq('x^2', `#a{${nMx(A)}}+#b{${nMx(B)}}`), { label: '2乗を計算する', desc: `$${sq(p.a)}=${nMx(A)}$${p.a.s === p.b.s ? '' : `、$${sq(p.b)}=${nMx(B)}$`}`, fig: fig(1, 'x'), why: whySquares(p) });
    b.step(eq('x^2', nMx(g)), { label: '面積をたす', desc: `合わせた面積が、1つの${shape}になる`, fig: fig(2, 'x') });
    const { r, v } = rootOut(b, nMx(g), g, { what: '長さ', fig: (now) => fig(2, mWidth(mx(now)) < 5 ? now : 'x') });
    const x = rnum(v);
    return b.done({
      answer: `$${r.answer}$ cm`,
      check: `面積で確かめると、$${sqMx(r.answer)}=${nMx(g)}$ で、$${nMx(A)}+${nMx(B)}$ と同じ！ 長さは${v[0].n > 1 ? `約 ${near(x)}` : ` ${plain(r.answer)}`} cm で、$${p.a.s}+${p.b.s}$ より短い。`,
      doneGoal: `新しい${shape}の${name}が分かった！`,
    });
  },
};

/* ==== times：面積を何倍かにする ==== */

interface Times {
  k: 's' | 'r' | 'd' | 'p';
  a: Len;
  n: number;
}
export const times: Part<Times> = {
  kind: {
    k: 'times',
    name: '面積を何倍かにする',
    group: '図形・身のまわり',
    sub: '面積が2倍の円や正方形の長さ',
    form: '{a} {0} cm\n面積（人数）を {1} 倍にする',
    f: [
      { name: 'もとの長さ', keys: ['root'], ops: '', size: 's' },
      { name: '倍の数', ops: '', size: 's' },
    ],
    o: [{ name: '長さ', items: [{ v: 's', t: '正方形の1辺' }, { v: 'r', t: '円の半径' }, { v: 'd', t: '円の直径' }, { v: 'p', t: 'パスタの束の直径' }] }],
    ex: [vals('times', [3, 2], ['s']), vals('times', [5, 3], ['r']), vals('times', [2, 8], ['p']), vals('times', [4, 2], ['d'])],
    preview: (v) => {
      const a = readLen(v.f[0], 'もとの長さ'),
        n = rInt(v.f[1], '倍の数', { min: 2, max: 100 });
      const k = v.o[0];
      const name = k === 's' ? '1辺' : k === 'r' ? '半径' : '直径';
      return timesFig(k === 's' ? 's' : 'c', n, [name, a.s], [name, '"？"'], 1);
    },
  },
  /* レベル1は正方形の1辺と円の半径、レベル2からは直径（半径になおす手がふえる） */
  make: (t, lv) => {
    const k = lv < 2 ? t.pick(['s', 's', 'r'] as const) : t.pick(['d', 'p', 'p'] as const);
    if (k === 'p') return vals('times', [t.pick([2, 2, 2, 4]), t.pick([2, 3, 4, 5, 6, 8, 12])], [k]);
    /* 「1辺 3 cm を 3 倍」のように、同じ数が2つ出ると、式の 3 が、どちらの 3 か分からなくなるので、ちがう数にする */
    return until(() => {
      const a = k === 'd' ? 2 * t.ri(1, 5) : t.ri(2, 8),
        n = t.pick([2, 2, 3, 3, 4, 5, 6, 7, 8]);
      return a !== n && (k !== 'd' || a / 2 !== n) && vals('times', [a, n], [k]);
    });
  },
  read(v) {
    const k = rOpt(v, 0, ['s', 'r', 'd', 'p']) as Times['k'];
    return { k, a: readLen(v.f[0], 'もとの長さ', { max: 100 }), n: rInt(v.f[1], '倍の数', { min: 2, max: 100 }) };
  },
  text: (p) => (p.k === 'p' ? `直径 ${plain(p.a.s)} cm のパスタの束を、${p.n}人分にする` : `${p.k === 's' ? '1辺' : p.k === 'r' ? '半径' : '直径'} ${plain(p.a.s)} cm の${p.k === 's' ? '正方形' : '円'}の面積を、${p.n}倍にする`),
  ask: (p) =>
    p.k === 'p'
      ? { text: `1人分のパスタを束ねると、切り口は直径 $${p.a.s}$ cm の円になる。$${p.n}$ 人分を1つに束ねると、切り口の円の直径は何 cm？` }
      : { text: `${p.k === 's' ? '1辺' : p.k === 'r' ? '半径' : '直径'}が $${p.a.s}$ cm の${p.k === 's' ? '正方形' : '円'}がある。面積を $${p.n}$ 倍にした${p.k === 's' ? '正方形の1辺' : p.k === 'r' ? '円の半径' : '円の直径'}は何 cm？` },
  start: (p) => (p.k === 'p' ? `${p.n}人分を束ねたときの、直径を求める` : `面積を${p.n}倍にしたときの、${p.k === 's' ? '1辺' : p.k === 'r' ? '半径' : '直径'}を求める`),
  solve(p) {
    const b = steps();
    const isD = p.k === 'd' || p.k === 'p',
      kind = p.k === 's' ? 's' : 'c';
    const name = p.k === 's' ? '1辺' : isD ? '直径' : '半径',
      shape = p.k === 's' ? '正方形' : '円';
    /* 直径のときは、まず半径になおす（円の面積の公式は、半径で書くから） */
    const half: Rad = isD ? rmul(p.a.v, [{ c: Q(1, 2), n: 1 }]) : p.a.v;
    const h = isD ? rMx(half) : p.a.s;
    /* 直径の問題でも、式の x は半径。図の名前も、式に合わせて「半径」にする */
    const draw = (st: 0 | 1 | 2, x: string): Scene => timesFig(kind, p.n, isD && st ? ['半径', h] : [name, p.a.s], isD && st ? ['半径', x] : [name, isD ? '"？"' : x], st);
    const short = (now: string): string => (mWidth(mx(now)) < 5 ? now : 'x');
    b.start(ctr(`"新しい面積"=#b{"もとの面積"}×${p.n}`), {
      label: '問題の関係',
      desc: p.k === 'p' ? `人数が ${p.n} 倍なら、切り口の**面積**が ${p.n} 倍になる` : `${p.n} 倍になるのは**面積**。${name}ではない`,
      goal: this.start(p),
      fig: draw(0, 'x'),
      why: why(
        `${name}も、${p.n}倍になるの？`,
        `ならない。${name}を $${p.n}$ 倍にすると、面積は $${p.n}×${p.n}=${p.n * p.n}$ 倍になってしまう。`,
        [{ fig: timesFig(kind, 4, [name, '1'], [name, '2'], 2), note: `${name}が 2倍の${shape}は、面積が $2×2=4$ 倍` }],
        `「面積が${p.n}倍」と「長さが${p.n}倍」を、いっしょにしないように。`,
      ),
    });
    if (isD)
      b.add(ctr(`"もとの半径"=${wrapMx(p.a.s)}÷2=${h}`), {
        label: '半径になおす',
        goal: '円の面積の公式で使う、半径を出す',
        desc: '半径は、直径の半分',
        fig: draw(1, 'x'),
        fresh: true,
        why: why('直径のまま、式に入れたら？', `円の面積は、**半径**×半径×π。直径を入れると、本当の面積の $4$ 倍になってしまう。`, [{ lines: [ctr(`"半径 "${h}" なら "π×${sqMx(h)}=${piMx(rmul(half, half)[0].c)}`), ctr(`"直径 "${p.a.s}" では "π×${sqMx(p.a.s)}=${piMx(rmul(p.a.v, p.a.v)[0].c)}`)], note: '下は、直径を半径とまちがえた式' }]),
        quiz: choose('面積の式で使うのは、どの長さ？', `半径の $${h}$ cm`, [[`直径の $${p.a.s}$ cm`, '円の面積は（半径）×（半径）×π だよ'], [`円周の $${rMx(p.a.v)}π$ cm`, '円周は、まわりの長さ。面積の式では使わないよ']]),
      });
    const hs = sqMx(h);
    const eqn = kind === 's' ? `x^2=${hs}×${p.n}` : `πx^2=π×${hs}×${p.n}`;
    const [L, R] = eqn.split('=');
    b.add(eq(L, R), {
      label: '面積の式を作る',
      goal: `新しい${shape}の${isD ? '半径' : name}を x として、式に表す`,
      desc: `新しい${isD ? '半径' : name}を $x$ cm とする。もとの面積の $${p.n}$ 倍`,
      fig: draw(1, 'x'),
      fresh: true,
      why: why(
        `どうして、$x^2$ が出てくるの？`,
        kind === 's' ? '1辺が $x$ の正方形の面積は、$x×x=x^2$。**同じ面積を2とおりに表して**、＝ で結ぶ。' : '半径が $x$ の円の面積は、$π×x×x=πx^2$。**同じ面積を2とおりに表して**、＝ で結ぶ。',
        [{ lines: [ctr(`"新しい面積"=${kind === 's' ? 'x^2' : 'πx^2'}`), ctr(`"もとの面積"×${p.n}=${kind === 's' ? '' : 'π×'}${hs}×${p.n}`)], note: 'この2つが、同じ面積' }],
      ),
      quiz: chooseVal('面積の関係を表す式は、どれ？', `$${eqn}$`, [
        [`$x=${h}×${p.n}$`, `それは、長さを ${p.n}倍にした式。面積が何倍になるか、図で見てみよう`],
        [kind === 's' ? `$x^2=(${h}×${p.n})^2$` : `$πx^2=π×(${h}×${p.n})^2$`, `長さを ${p.n}倍にすると、面積は ${p.n * p.n}倍になってしまうよ`],
        [kind === 's' ? `$x^2=${h}×${p.n}$` : `$πx^2=π×${h}×${p.n}$`, 'もとの面積は、長さを2回かけたものだよ'],
      ]),
    });
    if (kind === 'c')
      b.add(eq('x^2', `${hs}×${p.n}`), {
        label: '両辺を π でわる',
        goal: '両辺にある π を、消す',
        desc: '左にも右にも $π$ がかかっているので、$π$ でわる',
        why: whyPi(['3x', '3×4×2'], ['x', '4×2']),
      });
    /* 3²×2 は、かけてしまわずに √ の中へ入れると、3 がそのまま外へ出る */
    const whole = half[0].n === 1 && half[0].c.d === 1 && half[0].c.n > 1;
    const k0 = half[0].c.n;
    let v: Rad, ans: string;
    if (whole) {
      const m = simpRoot(p.n);
      b.add(eq('x', `√{@k{#a{${k0}}}^2×#b{${p.n}}}`), {
        label: '√で表す',
        goal: '2乗をはずして、x を √ で表す',
        desc: `$${k0}^2×${p.n}$ は、かけずにこのまま √の中へ`,
        why: why('かけ算を、先にしないの？', `$${k0}^2×${p.n}=${k0 * k0 * p.n}$ としてもよい。でも、√の中を簡単にするとき、また $${k0}^2$ を見つけることになる。**そのままのほうが近道**。`, [{ lines: ctr(`√{${k0 * k0 * p.n}}=√{${k0}^2×${p.n}}`), note: 'かけてから分けても、けっきょく同じ形にもどる' }]),
        fig: draw(2, 'x'),
        quiz: choose(`$x^2=${k0}^2×${p.n}$ のとき、正の数 $x$ は？`, `$√{${k0}^2×${p.n}}$`, [[`$${k0}×${p.n}$`, `$${k0}×${p.n}$ を2乗すると、$${p.n}$ も2乗されてしまうよ`], [`$√{${k0}×${p.n}}$`, `$${k0}^2$ の2乗が、消えてしまっているよ`]], undefined, sameRoot),
      });
      const first = m.k === 1 && m.m > 1;
      b.add(eq('x', `@k{#a{${k0}}}√{#b{${p.n}}}`), {
        label: '√の外へ出す',
        goal: '2つ組の数を、√の外へ出す',
        desc: `$${k0}^2$ は $${k0}$ の2つ組。$${k0}$ が1つ外へ出る`,
        why: whyOut(k0 * k0 * (m.m > 1 ? m.m : 2)),
        fig: draw(2, `${k0}√{${p.n}}`),
        ...(isD || !first ? {} : { quiz: choose(`$√{${k0}^2×${p.n}}$ は、どれと等しい？`, `$${k0}√{${p.n}}$`, [[`$${k0 * k0}√{${p.n}}$`, '外へ出るのは、2つ組につき1つだけだよ'], [`$${p.n}√{${k0}}$`, '外へ出るのは、2つ組になっている数だよ'], [`$${k0 * p.n}$`, `√の中に、$${p.n}$ が残るよ`]], undefined, sameRoot) }),
      });
      if (first) [v, ans] = [[{ c: Q(k0, 1), n: p.n }], `${k0}√{${p.n}}`];
      else {
        const r = new RootCalc(b, `${k0}√{${p.n}}`, { line: (s) => eq('x', s), quiz: true, fig: (now) => draw(2, short(now)) });
        v = r.run();
        ans = r.bare();
      }
    } else {
      const g = qmul(rmul(half, half)[0].c, Q(p.n, 1));
      b.add(eq('x^2', nMx(g)), { label: '右がわを計算する', goal: '右がわを、1つの数にする', desc: `$${hs}×${p.n}=${nMx(g)}$`, fig: draw(2, 'x') });
      const o = rootOut(b, nMx(g), g, { what: '長さ', fig: (now) => draw(2, short(now)) });
      v = o.v;
      ans = o.r.bare();
    }
    let len = v,
      answer = ans;
    if (isD) {
      len = rmul(v, [{ c: Q(2, 1), n: 1 }]);
      answer = rMx(len);
      b.add(ctr(`"直径"=2×${ans}=${answer}`), {
        label: '直径になおす',
        goal: '聞かれているのは直径なので、半径を2倍する',
        desc: `いま出した $x$ は半径。直径は、その2倍`,
        fig: timesFig(kind, p.n, [name, p.a.s], [name, answer], 2),
        fresh: true,
        quiz: choose('答えの直径は、どれ？', `$${answer}$ cm`, [[`$${ans}$ cm`, 'それは、半径だよ'], [`$${rMx(rmul(v, [{ c: Q(1, 2), n: 1 }]))}$ cm`, '直径は、半径の2倍だよ']], undefined, sameRoot),
      });
    }
    const x = rnum(len);
    sure(x * x, p.n * p.a.x ** 2, this.text(p));
    return b.done({
      answer: `$${answer}$ cm`,
      check: `${name}どうしをくらべると、$${answer}÷${p.a.s}${sameRoot(`[${answer}/${p.a.s}]`, `√{${p.n}}`) ? '=' : '≒'}√{${p.n}}$ 倍。面積は $(√{${p.n}})^2=${p.n}$ 倍で、合っている！${len[0].n > 1 ? ` 長さは、約 ${near(x)} cm。` : ''}`,
      doneGoal: p.k === 'p' ? `${p.n}人分の束の、直径が分かった！` : `面積が${p.n}倍になる${name}が分かった！`,
    });
  },
};

/* ==== rect：長方形 ==== */

interface Rect {
  h: Len;
  w: Len;
  area: boolean;
}
export const rect: Part<Rect> = {
  kind: {
    k: 'rect',
    name: '長方形',
    group: '図形・身のまわり',
    sub: '√の辺の、面積・まわりの長さ',
    form: 'たて {0} cm、よこ {1} cm の\n長方形の{a}を求める',
    f: [
      { name: 'たて', keys: ['root'], ops: '+-', size: 'm' },
      { name: 'よこ', keys: ['root'], ops: '+-', size: 'm' },
    ],
    o: [{ name: '求めるもの', items: [{ v: 'l', t: 'まわりの長さ' }, { v: 'a', t: '面積' }] }],
    ex: [vals('rect', ['√{12}', '√{27}'], ['l']), vals('rect', ['√6', '√{18}'], ['a']), vals('rect', ['√3+1', '√3-1'], ['a']), vals('rect', ['√2', '√5'], ['l'])],
    preview: (v) => {
      const [h, w] = [readLen(v.f[0], 'たて', { two: true }), readLen(v.f[1], 'よこ', { two: true })];
      return rectFig({ h: h.x, w: w.x, H: h.s, W: w.s, mode: v.o[0] === 'a' ? 'area' : 'round', st: 0 });
    },
  },
  make: (t, lv) =>
    until(() => {
      if (lv < 4) {
        /* まわりの長さ：√の中を簡単にすると、同じ√になる */
        const n = t.pick([2, 3, 5]);
        const [a, b] = t.sample([1, 2, 3, 4, 5], 2);
        if (a * b === 1 || Math.max(a, b) / Math.min(a, b) > 3) return null;
        const p = [surdMx(1, n * a * a), surdMx(1, n * b * b)];
        return vals('rect', [p[a < b ? 0 : 1], p[a < b ? 1 : 0]], ['l']);
      }
      if (t.chance(0.5)) {
        const n = t.pick([2, 3, 5, 6, 7]),
          k = t.ri(1, 2);
        /* √2−2 のように、負になる組は出さない */
        if (n <= k * k) return null;
        return vals('rect', [`√{${n}}-${k}`, `√{${n}}+${k}`], [t.chance(0.6) ? 'a' : 'l']);
      }
      const [a, b] = t.sample([...NICE].filter((x) => x < 60), 2);
      if (Math.max(a, b) / Math.min(a, b) > 6) return null;
      return vals('rect', [`√{${Math.min(a, b)}}`, `√{${Math.max(a, b)}}`], ['a']);
    }),
  read(v) {
    const area = rOpt(v, 0, ['l', 'a']) === 'a';
    const h = readLen(v.f[0], 'たて', { two: true }),
      w = readLen(v.f[1], 'よこ', { two: true });
    if (Math.max(h.x, w.x) / Math.min(h.x, w.x) > 30) throw new UserError('たてと、よこの長さがちがいすぎます。もう少し近い長さにしてください');
    return { h, w, area };
  },
  text: (p) => `たて ${plain(p.h.s)} cm、よこ ${plain(p.w.s)} cm の長方形の${p.area ? '面積' : 'まわり'}`,
  ask: (p) => ({ text: `たて $${p.h.s}$ cm、よこ $${p.w.s}$ cm の長方形がある。${p.area ? '面積は何 cm²？' : 'まわりの長さは何 cm？'}` }),
  start: (p) => (p.area ? '長方形の面積を求める' : '長方形の、まわりの長さを求める'),
  solve(p) {
    const b = steps();
    const mul = (l: Len): string => wrapMx(l.s);
    const src = p.area ? (isSum(p.h.s) && isSum(p.w.s) ? `${mul(p.h)}${mul(p.w)}` : `${mul(p.h)}×${mul(p.w)}`) : `2(${p.h.s}+${p.w.s})`;
    /* 図の辺には、いまの長さを書く。√の中を簡単にしたら、辺の文字も変わる */
    let H = p.h.s,
      W = p.w.s;
    const ans = finalMx(src);
    const fig = (now: string): Scene => {
      const m = p.area ? /^(\d*√\{\d+\}|\d+)×(\d*√\{\d+\}|\d+)$/.exec(now) : /^2\((\d*√\{\d+\}|\d+)\+(\d*√\{\d+\}|\d+)\)$/.exec(now);
      if (m && sameRoot(m[1], p.h.s) && sameRoot(m[2], p.w.s)) [H, W] = [m[1], m[2]];
      const last = now === ans;
      /* かっこの中が1つの項になったら、まわりを1本の線にのばす（はじめの図は、now が空） */
      const one = !p.area && now !== '' && !now.includes('(');
      return rectFig({ h: p.h.x, w: p.w.x, H, W, mode: p.area ? 'area' : 'round', st: last ? (p.area ? 1 : 2) : one ? 2 : 0, ...(last || one ? { mid: now } : {}) });
    };
    const r = new RootCalc(b, src, { quiz: true, fig: (now) => fig(now) });
    b.start(r.line(true), {
      label: '式を作る',
      desc: p.area ? '長方形の面積は、たて×よこ' : 'まわりには、たてとよこが2本ずつある',
      goal: this.start(p),
      fig: fig(''),
      why: p.area
        ? why('√の長さでも、たて×よこ でいいの？', '√の数も、ふつうの数と同じ「長さ」。**面積の公式は、そのまま使える**。', [{ text: `たて $${p.h.s}$ cm は約 ${near(p.h.x)} cm、よこ $${p.w.s}$ cm は約 ${near(p.w.x)} cm。かけると約 ${near(p.h.x * p.w.x, 1)} cm²。答えと、あとでくらべてみよう。` }])
        : why('どうして、2倍するの？', '向かい合う辺の長さは同じ。だから、まわりには **たて＋よこ** が2組ある。', [{ fig: rectFig({ h: p.h.x, w: p.w.x, H: p.h.s, W: p.w.s, mode: 'round', st: 2, mid: src }), note: 'まわりを、1本の線にのばした図。同じ組が2回ならぶ' }]),
    });
    const v = r.run();
    if (!b.asked) b.ask(choose(p.area ? '面積は、どれ？' : 'まわりの長さは、どれ？', `$${r.answer}$`, [[`$${rMx(rmul(v, [{ c: Q(2, 1), n: 1 }]))}$`, '2倍を、2回していないかな'], ['$1$', 'もう一度、計算してみよう']], undefined, sameRoot));
    const x = rnum(v);
    sure(x, p.area ? p.h.x * p.w.x : 2 * (p.h.x + p.w.x), this.text(p));
    return b.done({
      answer: `$${r.answer}$ cm${p.area ? '²' : ''}`,
      check: `小数で見ると、たては約 ${near(p.h.x)}、よこは約 ${near(p.w.x)}。${p.area ? `かけると約 ${near(p.h.x * p.w.x, 1)}` : `たして2倍すると約 ${near(2 * (p.h.x + p.w.x), 1)}`}。答えの $${r.answer}$ ${v.every((t) => t.n === 1) ? 'と、だいたい同じ' : `も約 ${near(x, 1)}`}！`,
      doneGoal: p.area ? '長方形の面積が分かった！' : 'まわりの長さが分かった！',
    });
  },
};
