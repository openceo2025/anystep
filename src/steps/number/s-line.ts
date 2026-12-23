/* 符号と数直線：0 より大きい・小さい数、反対の性質の量、言いかえ、数直線にとる・読む、ある数より大きい・小さい数。 */
import { Q, qadd, qneg, qsub } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { dotp, txt, type El } from '../../figure/scene.ts';
import { steps, why, tsu } from '../../kit/build.ts';
import { ctr } from '../../kit/line.ts';
import { until } from '../../kit/rng.ts';
import type { Why } from '../../kit/theme.ts';
import { rOpt, vals } from '../../kit/vals.ts';
import { nMx } from '../../math/num.ts';
import { abS, choose, cN, csv, dMx, fine, listT, M, numOf, penOf, rN, rNs, sg, T, UNIT, UT, clip, weigh, type Num, type Sub } from './base.ts';
import { NLine, Vert } from './figs.ts';

const G = '符号と数直線';

/* ---- なぜ？（数直線の基本） ---- */

/** 点が右から左へ歩いていく図 */
function walk(from: number, to: number): { play: ReturnType<NLine['scene']>[]; ms: number } {
  const L = new NLine([from, to], { flags: Array.from({ length: Math.abs(to - from) + 1 }, (_, i) => ({ id: `w${i}`, v: from + Math.sign(to - from) * i, s: dMx(from + Math.sign(to - from) * i) })) });
  const n = Math.abs(to - from);
  return {
    play: Array.from({ length: n + 1 }, (_, i) => {
      const v = from + Math.sign(to - from) * i;
      return L.scene([dotp('w', [v, 0], { pen: penOf(v), r: 7 }), txt('wt', [v, 0.78], dMx(v), { pen: penOf(v), size: 16, bold: true })], `数直線の上の ${T(dMx(v))}`);
    }),
    ms: 520,
  };
}
export const WHY_SIDE: Why = why(
  'なぜ、小さい数は左にあるの？',
  '数直線は、**右へ行くほど大きく、左へ行くほど小さく**なるように、数をならべたもの。',
  [
    { ...walk(3, -3), note: '3、2、1、0 と 1 ずつ小さくなると、左へ進む。0 のつぎは $-1$、$-2$ と、そのまま左へ続く' },
    { text: 'だから、0 より小さい数は、0 の**左がわ**にある。0 にあたる点を**原点**、右の向きを**正の方向**、左の向きを**負の方向**という。' },
  ],
  '0 は、正の数でも負の数でもない。ちょうど境目の数だよ。',
);
const whySign = (n: string, down: boolean): Why => {
  const v = 3;
  const L = new NLine([-v, v], { flags: [{ id: 'a', v: -v, s: '-3' }, { id: 'b', v, s: '+3' }] });
  return why(
    'なぜ、符号をつけるの？',
    '0 から同じだけはなれた数は、**右と左に1つずつ**ある。どちらかを見分けるために、＋ と − をつける。',
    [
      { fig: L.scene([...L.arrow('p', 0, v, 0, '', 'a').slice(0, 1), ...L.arrow('m', 0, -v, 0, '', 'e').slice(0, 1), ...L.flag('a'), ...L.flag('b')].filter((e) => !e.id.endsWith('-l')), '0 から 3 だけはなれた、+3 と −3'), note: '「3 はなれている」だけでは、どちらの点か分からない' },
      { text: `0 より大きい数には **正の符号 ＋（プラス）**、0 より小さい数には **負の符号 −（マイナス）** をつける。${down ? `$${n}$ 小さい数は $-${n}$ だね。` : `$${n}$ 大きい数は $+${n}$。正の数の ＋ は、省いてもよい。`}` },
    ],
  );
};

/* ---- sign：0 より □ 大きい・小さい数 ---- */

interface Sign {
  n: Num;
  up: boolean;
  temp: boolean;
}
export const sign: Sub<Sign> = {
  kind: {
    k: 'sign',
    name: '0 より大きい・小さい数',
    group: G,
    sub: '符号 ＋・− をつけて表す',
    form: '{a}で、0 より {0} {b}',
    f: [{ name: 'ちがい', keys: ['frac'], ops: '.', size: 's' }],
    o: [
      { name: '何の数か', items: [{ v: 'num', t: '数' }, { v: 'deg', t: '気温（℃）' }] },
      { name: '大きいか小さいか', items: [{ v: 'dn', t: '小さい（低い）' }, { v: 'up', t: '大きい（高い）' }] },
    ],
    ex: [vals('sign', [7], ['num', 'dn']), vals('sign', [4], ['deg', 'dn']), vals('sign', ['2.5'], ['num', 'up']), vals('sign', ['[2/3]'], ['num', 'dn'])],
  },
  read(v) {
    const n = rN(v.f[0], 'ちがい', { pos: true, max: 1000 });
    fine([n], 'ちがい');
    return { n, temp: rOpt(v, 0, ['num', 'deg']) === 'deg', up: rOpt(v, 1, ['dn', 'up']) === 'up' };
  },
  text: ({ n, up, temp }) => (temp ? `0℃より ${T(n.s)}℃${up ? '高い' : '低い'}気温` : `0 より ${T(n.s)} ${up ? '大きい' : '小さい'}数`),
  ask: ({ n, up, temp }) => ({ text: temp ? `$0"℃"$ より $${n.s}"℃"$ ${up ? '高い' : '低い'}気温を、符号を使って表そう。` : `$0$ より $${n.s}$ ${up ? '大きい' : '小さい'}数を、符号をつけて表そう。` }),
  start: ({ temp }) => (temp ? '0℃ をもとにして、気温を符号で表す' : '0 をもとにして、数を符号で表す'),
  make: (t, lv) => vals('sign', [weigh<string | number>(t, [[6, t.ri(1, 15)], [2, dMx(t.ri(1, 9) / 2 + 0.5)], [1, dMx(t.ri(1, 49) / 10)], [lv > 1 ? 1 : 0.7, until(() => { const d = t.pick([2, 3, 4, 5]), k = t.ri(1, d * 2); return k % d && !(k % 2 === 0 && d % 2 === 0) && `[${k}/${d}]`; })]])], [t.chance(0.35) ? 'deg' : 'num', t.chance(0.72) ? 'dn' : 'up']),
  solve({ n, up, temp }) {
    const b = steps();
    const pen = up ? 'a' : 'e',
      sgn = up ? '+' : '-',
      s = sgn + n.s,
      v = up ? n.v : -n.v,
      u = temp ? '"℃"' : '';
    const big = temp ? (up ? '高い' : '低い') : up ? '大きい' : '小さい';
    const side = temp ? (up ? '上' : '下') : up ? '右' : '左',
      other = temp ? (up ? '下' : '上') : up ? '左' : '右';
    const frac = s.includes('[');
    const L = new NLine([v, -v * 0.35], { flags: [{ id: 'p', v, s }], below: frac ? 84 : 64 });
    const V = new Vert('temp', [v], 1);
    const nl = (k: number): ReturnType<NLine['scene']> => {
      if (temp) {
        const cur = k < 3 ? 0 : v;
        return V.scene(
          [{ id: 'q', name: '気温', v: cur, s: k === 3 ? s + u : null, hot: k === 0 || k === 3 }],
          k < 3 ? '0℃ をさしている温度計' : `${T(s + u)} をさしている温度計`,
          k ? V.gap('g', V.x(0) + 26, 0, k === 3 ? v : up ? n.v * 0.7 : -n.v * 0.7, k === 3 ? n.s + u : big, pen) : [],
        );
      }
      const els: (El | null)[] = [k ? L.band('bd', 0, up ? L.max : L.min, pen, k === 1 ? 0.45 : 0.25) : null, ...L.ends('小さい', '大きい', { dy: frac ? 74 : 56, ...(k ? { neg: !up, pos: up } : {}) })];
      if (k < 3) els.push(dotp('p', [0, 0], { pen: 'k', r: 6, hot: k === 0 }));
      else els.push(...L.arrow('ar', 0, v, 0, n.s, pen).slice(0, 1), ...L.flag('p', { pen: 'c', hot: true }).filter((e) => e.id !== 'p-n'), L.under('ans', v, s, 'c'));
      return L.scene(els, k < 3 ? '数直線の 0 の点' : `0 から${side}へ ${T(n.s)} 進んだ、${T(s)} の点`);
    };
    b.start(ctr(`0${u}より#${pen}{${n.s}${u}${big}}${temp ? '気温' : '数'}`), { label: '問題', desc: temp ? '気温は、$0"℃"$ をもとにして表す' : 'もとになるのは $0$。数直線の、$0$ の点から考えよう', goal: temp ? '0℃ より高いか低いかを見る' : '0 のどちらがわの数かを見る', fig: nl(0) });
    b.add(ctr(`${big}→"0${temp ? '℃' : ''}の${side}がわ"`), {
      label: '0 のどちらがわかを見る',
      goal: temp ? '0℃ より上か下かを決める' : '0 の右がわか左がわかを決める',
      desc: temp ? `「${big}」のだから、$0"℃"$ より${side}にある` : `「${big}」のだから、$0$ の${side}がわにある`,
      why: temp ? why('気温にも、なぜ符号がいるの？', '$0"℃"$ より上の気温と下の気温を、**見分ける**ため。', [{ text: `$0"℃"$ は「温度が無い」ではなく、水がこおる温度。それより低い気温もある。同じ「${T(n.s)}℃ ちがう」でも、上と下では、まったくちがう気温だよ。` }, { fig: new Vert('temp', [-5, 5], 2).scene([{ id: 'a', name: '0℃ より高い', v: 5, s: '+5"℃"' }, { id: 'b', name: '0℃ より低い', v: -5, s: '-5"℃"' }].map((x) => ({ ...x, name: `"${x.name}"` })), '+5℃ と −5℃ の温度計') }]) : WHY_SIDE,
      quiz: choose(temp ? '温度計の、どこにある？' : '数直線の、どこにある？', temp ? `$0"℃"$ より${side}` : `$0$ の${side}がわ`, [[temp ? `$0"℃"$ より${other}` : `$0$ の${other}がわ`, `「${big}」ほうは、どちらの向きかな`], [temp ? '$0"℃"$ と同じ所' : '$0$ と同じ所', `$0$ から $${n.s}$ だけはなれているよ`]]),
      fig: nl(1),
    });
    b.add(ctr(`"0${temp ? '℃' : ''}の${side}がわ"→"${up ? '正' : '負'}の数"→#${pen}{"${up ? '＋' : '−'}"}`), {
      label: '符号を決める',
      goal: '＋ か − かを決める',
      desc: up ? '$0$ より大きい数は **正の数**。符号は ＋（プラス）' : '$0$ より小さい数は **負の数**。符号は −（マイナス）',
      why: whySign(n.s, !up),
      quiz: choose('つける符号は、どっち？', up ? '#a{＋}（プラス）' : '#e{−}（マイナス）', [[up ? '#e{−}（マイナス）' : '#a{＋}（プラス）', up ? '− は、$0$ より小さい数につける符号だよ' : '＋ は、$0$ より大きい数につける符号だよ']]),
      fig: nl(2),
    });
    b.add(ctr(`#c{${s}${u}}`), {
      label: `0 から ${T(n.s)} 進む`,
      goal: '符号と数を合わせて書く',
      desc: `$0$ から${side}へ $${n.s}$ 進んだ所。符号をつけて $${s}${u}$`,
      why: why('数の部分は、どう決まるの？', '符号のうしろの数は、**0 からどれだけはなれているか**を表す。', [{ text: `$${s}$ の「${up ? '＋' : '−'}」は 0 の${side}がわ、「$${n.s}$」は 0 から $${n.s}$ はなれていることを表している。` }], up ? '正の数の ＋ は、省いて書いてもよい。負の数の − は、省けない。' : `$${n.s}$ と書くと、0 より大きい数になってしまう。− をわすれずに。`),
      quiz: choose('符号をつけて表すと、どれ？', M(s + u), [[M((up ? '-' : '+') + n.s + u), '符号を、もう一度たしかめよう'], temp ? [M(s), '気温には、単位の ℃ もつけよう'] : ['$0$', '$0$ から、どれだけはなれているかな'], temp ? null : [M(sg(numOf(v + (up ? 1 : -1)).q)), '$0$ のとなりを 1 と数えはじめよう']]),
      fig: nl(3),
    });
    return b.done({ answer: M(s + u), check: temp ? `温度計で見ると、$${s}${u}$ は $0"℃"$ の${side}に $${n.s}$ 目もり分。たしかに $0"℃"$ より $${n.s}"℃"$ ${big}` : `$${s}$ から $0$ までもどると、ちょうど $${n.s}$。$0$ の${side}がわにあるので、$0$ より${big}`, doneGoal: '符号をつけて表せた！' });
  },
};

/* ---- opp：反対の性質の量 ---- */

interface Pair {
  k: string;
  /** 2つのことば。pre は数の前、post は数のあとにつく */
  w: [string, string];
  pre?: [string, string];
  post?: [string, string];
  u: string;
  zero: string;
}
const PAIRS: Pair[] = [
  { k: 'money', w: ['収入', '支出'], post: ['の収入', 'の支出'], u: 'yen', zero: '収入も支出もないとき' },
  { k: 'gain', w: ['利益', '損失'], post: ['の利益', 'の損失'], u: 'yen', zero: 'もうけも損もないとき' },
  { k: 'ew', w: ['東', '西'], pre: ['東へ', '西へ'], u: 'm', zero: 'もとの地点' },
  { k: 'ns', w: ['北', '南'], pre: ['北へ', '南へ'], u: 'm', zero: 'もとの地点' },
  { k: 'high', w: ['高い', '低い'], post: ['高い', '低い'], u: 'm', zero: '基準の高さ' },
  { k: 'heavy', w: ['重い', '軽い'], post: ['重い', '軽い'], u: 'kg', zero: '基準の重さ' },
  { k: 'inc', w: ['増える', '減る'], post: ['増える', '減る'], u: 'nin', zero: '増えも減りもしないとき' },
  { k: 'time', w: ['後', '前'], post: ['後', '前'], u: 'min', zero: 'いま' },
];
const pairOf = (k: string): Pair => PAIRS.find((p) => p.k === k)!;
/** 「東へ5m」「500円の支出」（記法） */
const phrase = (p: Pair, side: 0 | 1, s: string): string => `${p.pre ? `"${p.pre[side]}"` : ''}${s}${UNIT[p.u]}${p.post ? `"${p.post[side]}"` : ''}`;

const WHY_OPP = (p: Pair): Why =>
  why(
    '反対の量を、なぜ − で表せるの？',
    `「${p.w[0]}」と「${p.w[1]}」は、**0 をはさんで反対の向き**。片方を ＋ とすると、もう片方は − になる。`,
    [
      { text: `ここでの $0$ は「${p.zero}」。これが**基準**になる。` },
      { lines: [ctr(`${phrase(p, 0, '3')}→#a{+3}${UNIT[p.u]}`), ctr(`${phrase(p, 1, '3')}→#e{-3}${UNIT[p.u]}`)], note: `「${p.w[0]}」を ＋ としたとき。もし「${p.w[1]}」を ＋ とすれば、符号は入れかわる` },
    ],
    'どちらを ＋ にするかは、問題ごとにちがう。はじめに、かならず確かめよう。',
  );

interface Opp {
  p: Pair;
  /** ＋ とするほう */
  plus: 0 | 1;
  /** 表したいほう */
  want: 0 | 1;
  n: Num;
}
export const opp: Sub<Opp> = {
  kind: {
    k: 'opp',
    name: '反対の性質の量',
    group: G,
    sub: '収入と支出、東と西など',
    form: '{a}で、{b}のことばを ＋ とする。\n{c}のことばの {0} を表す',
    f: [{ name: '量', ops: '.', size: 'm' }],
    o: [
      { name: '反対の2つの量', items: PAIRS.map((p) => ({ v: p.k, t: `${p.w[0]}と${p.w[1]}（${UT[p.u].trim()}）` })) },
      { name: '＋ とするほう', items: [{ v: 'x', t: '前' }, { v: 'y', t: 'うしろ' }] },
      { name: '表したいほう', items: [{ v: 'y', t: 'うしろ' }, { v: 'x', t: '前' }] },
    ],
    ex: [vals('opp', [500], ['money', 'x', 'y']), vals('opp', [3], ['ew', 'x', 'y']), vals('opp', [8], ['time', 'y', 'x']), vals('opp', [12], ['inc', 'x', 'x'])],
    note: '「収入と支出」なら、前のことばが収入、うしろのことばが支出',
  },
  read(v) {
    const p = pairOf(rOpt(v, 0, PAIRS.map((x) => x.k)));
    const n = rN(v.f[0], '量', { pos: true, max: 100000, noFrac: true });
    fine([n], '量');
    return { p, n, plus: rOpt(v, 1, ['x', 'y']) === 'x' ? 0 : 1, want: rOpt(v, 2, ['x', 'y']) === 'x' ? 0 : 1 };
  },
  text: ({ p, plus, want, n }) => `${p.w[plus]}を ＋ とするとき、${T(phrase(p, want, n.s))}`,
  ask: ({ p, plus, want, n }) => ({ text: `「${p.w[plus]}」を ＋ の符号で表すとき、「$${phrase(p, want, n.s)}$」は、どう表せるかな。` }),
  start: () => '反対の向きの量を、符号で表す',
  make: (t) => {
    const p = t.pick(PAIRS);
    const n = p.u === 'yen' ? t.ri(1, 20) * 100 : p.u === 'm' ? t.ri(2, 30) : p.u === 'kg' ? t.pick([t.ri(1, 9), dMx(t.ri(1, 19) / 2)]) : t.ri(2, 20);
    const plus = t.chance(0.72) ? 'x' : 'y';
    return vals('opp', [n], [p.k, plus, t.chance(0.78) ? (plus === 'x' ? 'y' : 'x') : plus]);
  },
  solve({ p, plus, want, n }) {
    const b = steps();
    const other = (1 - plus) as 0 | 1,
      same = plus === want,
      v = same ? n.v : -n.v,
      s = (same ? '+' : '-') + n.s,
      u = UNIT[p.u],
      pen = same ? 'a' : 'e';
    const L = new NLine([-n.v, n.v], { rows: 1.5, below: 48 });
    const fig = (k: number): ReturnType<NLine['scene']> =>
      L.scene(
        [
          L.band('bp', 0, L.max, 'a', k >= 0 ? 0.32 : 0),
          k >= 1 ? L.band('bm', 0, L.min, 'e', 0.32) : null,
          ...L.ends(`"${p.w[other]}${k >= 1 ? '（−）' : ''}"`, `"${p.w[plus]}（＋）"`, { pos: true, neg: k >= 1 }),
          ...(k >= 2 ? L.arrow('ar', 0, v, 0, n.s + u, pen) : []),
          dotp('p', [k >= 3 ? v : 0, 0], { pen: k >= 3 ? 'c' : 'k', r: 6, hot: k >= 3 }),
        ],
        `右が${p.w[plus]}（＋）${k >= 1 ? `、左が${p.w[other]}（−）` : ''}の数直線${k >= 2 ? `。0 から${same ? '右' : '左'}へ ${T(n.s + u)} の矢印` : ''}`,
      );
    b.start(ctr(`"${p.w[plus]}"→#a{+}`), { label: 'はじめの約束', desc: `「${p.w[plus]}」を ＋ と決めた。$0$ は「${p.zero}」`, goal: 'もう一方の量の符号を考える', fig: fig(0) });
    b.add([ctr(`"${p.w[plus]}"→#a{+}`), ctr(`"${p.w[other]}"→#e{-}`)], {
      label: '反対の量は −',
      goal: '反対の向きの量の、符号を決める',
      desc: `「${p.w[other]}」は「${p.w[plus]}」の反対なので、− で表す`,
      why: WHY_OPP(p),
      quiz: choose(`「${p.w[other]}」は、どんな符号で表す？`, '#e{−}', [['#a{＋}', `＋ は「${p.w[plus]}」に使うと決めたよ`], ['符号はつけない', '符号がないと、＋ と同じ意味になってしまうよ']]),
      fig: fig(1),
    });
    b.add(ctr(`${phrase(p, want, n.s)}→"${same ? '＋' : '−'}の向き"`), {
      label: 'どちらの向きかを見る',
      goal: '表したい量が、＋ か − かを見る',
      desc: `表したいのは「${p.w[want]}」。$0$ から${same ? '＋（右）' : '−（左）'}の向きへ $${n.s}${u}$`,
      why: why('矢印の向きは、どう決めたの？', `「${p.w[plus]}」を右の向きと決めたので、「${p.w[want]}」は**${same ? '右' : '左'}の向き**になる。`, [{ text: `矢印の長さは、量の大きさ $${n.s}${u}$。向きは、${same ? '＋ と決めた量と同じ' : '＋ と決めた量の反対'}だね。` }]),
      fig: fig(2),
    });
    b.add(ctr(`${phrase(p, want, n.s)}→#c{${s}${u}}`), {
      label: '符号と単位をつける',
      goal: '符号・数・単位をつけて書く',
      desc: `符号 ${same ? '＋' : '−'} と、単位の「${UT[p.u].trim()}」をつけて $${s}${u}$`,
      quiz: choose(`「$${phrase(p, want, n.s)}$」を表すと、どれ？`, M(s + u), [[M((same ? '-' : '+') + n.s + u), `「${p.w[plus]}」が ＋ だよ。「${p.w[want]}」は、どちらの向きかな`], [M(s), '量を表すときは、単位もつけよう'], [M(phrase(p, want, s)), 'ことばのかわりに符号を使うよ。両方つけると、意味が変わってしまう']]),
      fig: fig(3),
    });
    return b.done({ answer: M(s + u), check: `$${s}${u}$ を、ことばにもどすと「$${phrase(p, want, n.s)}$」。もとの量と同じ`, doneGoal: '符号を使って表せた！' });
  },
};

/* ---- flip：負の数を使った言いかえ ---- */

interface FlipW {
  k: string;
  w: string;
  /** 反対のことば */
  r: string;
  u: string;
}
const FL: [string, string, string, string, string][] = [
  ['heavy', '重い', 'light', '軽い', 'kg'],
  ['tall', '高い', 'short', '低い', 'cm'],
  ['gain', 'の利益', 'loss', 'の損失', 'yen'],
  ['inc', '増える', 'dec', '減る', 'nin'],
  ['after', '後', 'before', '前', 'min'],
  ['east', '東へ進む', 'west', '西へ進む', 'm'],
  ['long', '長い', 'brief', '短い', 'cm'],
  ['income', 'の収入', 'spend', 'の支出', 'yen'],
];
const FLIPS: FlipW[] = FL.flatMap(([a, wa, c, wc, u]) => [
  { k: a, w: wa, r: wc, u },
  { k: c, w: wc, r: wa, u },
]);
interface Flip {
  n: Num;
  f: FlipW;
}
export const flip: Sub<Flip> = {
  kind: {
    k: 'flip',
    name: '反対のことばで言いかえ',
    group: G,
    sub: '「−3 kg 重い」は 3 kg 軽い',
    form: '「{0} {a}」を、\n反対のことばを使って言いかえる',
    f: [{ name: '数', ops: '-.', size: 'm' }],
    o: [{ name: 'ことば', items: FLIPS.map((f) => ({ v: f.k, t: `${UT[f.u].trim()} ${f.w}` })) }],
    ex: [vals('flip', [-3], ['heavy']), vals('flip', [-200], ['gain']), vals('flip', [5], ['short']), vals('flip', [-5], ['after'])],
    note: '負の数なら、負の数を使わない言い方になる',
  },
  read(v) {
    const n = rN(v.f[0], '数', { nz: true, min: -100000, max: 100000, noFrac: true });
    fine([n], '数');
    return { n, f: FLIPS.find((x) => x.k === rOpt(v, 0, FLIPS.map((y) => y.k)))! };
  },
  text: ({ n, f }) => `「${T(n.s + UNIT[f.u])}${f.w}」を反対のことばで`,
  ask: ({ n, f }) => ({ text: n.v < 0 ? `「$${n.s}${UNIT[f.u]}"${f.w}"$」を、負の数を使わないで言いかえよう。` : `「$${n.s}${UNIT[f.u]}"${f.w}"$」を、「${f.r.replace(/^の/, '')}」ということばを使って言いかえよう。` }),
  start: () => '同じことを、反対のことばで言いかえる',
  make: (t) => {
    const f = t.pick(FLIPS);
    const n = f.u === 'yen' ? t.ri(1, 15) * 100 : f.u === 'cm' ? t.ri(2, 15) : t.ri(2, 12);
    return vals('flip', [t.chance(0.72) ? -n : n], [f.k]);
  },
  solve({ n, f }) {
    const b = steps();
    const neg = n.v < 0,
      a = abS(n.s),
      u = UNIT[f.u],
      W = f.w.replace(/^の/, ''),
      R = f.r.replace(/^の/, '');
    /* 右（＋の向き）に置くことば。負の数がついているほうを ＋ の向きにすると、矢印はいつも左へ向く */
    const plus = neg ? W : R,
      minus = neg ? R : W;
    const from = `${n.s}${u}"${f.w}"`,
      res = `${neg ? a : `-${a}`}${u}"${f.r}"`;
    const L = new NLine([-Math.abs(n.v), Math.abs(n.v) * 0.6], { rows: 1.5, below: 48 });
    const v = -Math.abs(n.v);
    const fig = (k: number): ReturnType<NLine['scene']> =>
      L.scene(
        [...L.ends(`"${minus}"`, `"${plus}"`, { neg: k >= 2 || (k === 1 && !neg), pos: k === 1 && neg ? false : !neg && k >= 2 }), ...(k ? L.arrow('ar', 0, v, 0, a + u, 'e') : []), dotp('p', [k ? v : 0, 0], { r: 6, pen: k ? 'e' : 'k', hot: k === 1 })],
        k ? `右が「${plus}」、左が「${minus}」の数直線。0 から「${minus}」の向きへ ${T(a + u)} の矢印` : `右が「${plus}」、左が「${minus}」の数直線`,
      );
    b.start(ctr(from), { label: '問題', desc: `「${W}」の反対のことばは「${R}」。数直線の右と左に置いて考えよう`, goal: 'どちらの向きの量かを考える', fig: fig(0) });
    b.add(ctr(neg ? `${from}→"「${R}」の向き"` : `${from}→"「${R}」の反対の向き"`), {
      label: '向きを考える',
      goal: '本当は、どちらの向きの量かを見る',
      desc: neg ? `− は反対の向きという意味。「${W}」の反対だから「${R}」の向きに $${a}${u}$` : `「${R}」を ＋ の向きとすると、「${W}」は − の向き`,
      why: why(
        neg ? `「$${n.s}${u}$ ${W}」って、どういうこと？` : '「反対の向き」と、なぜ言えるの？',
        `「${plus}」を ＋ の向きと決めると、**− は「${minus}」の向き**を表す。`,
        [
          { lines: [ctr(`+${a}${u}→"${plus}"${a}${u}`), ctr(`-${a}${u}→"${minus}"${a}${u}`)], note: `$0$ から反対の向きに、同じ大きさだけ進む` },
          { text: neg ? `「$${n.s}${u}$ ${W}」は、ことばは「${W}」でも、数が負なので、じっさいは「${R}」ということ。` : `だから、「${W}」を「${R}」ということばで言うときは、− をつける。` },
        ],
      ),
      quiz: neg ? choose('じっさいには、どちらの向き？', `「${R}」の向き`, [[`「${W}」の向き`, '数に − がついているよ。− は、どんな意味だったかな'], ['どちらでもない', '$0$ なら、どちらでもないね。いまは $0$ ではないよ']]) : choose(`「${R}」を ＋ とすると、「${W}」は？`, '− の向き', [['＋ の向き', `「${R}」と「${W}」は、反対のことばだよ`]]),
      fig: fig(1),
    });
    b.add(ctr(`${from}→#c{${res}}`), {
      label: 'ことばと符号を変える',
      goal: 'ことばと符号の、両方を反対にする',
      desc: `ことばを「${R}」に変えて、符号も反対にする`,
      why: why(
        'なぜ、両方とも変えるの？',
        '**反対の反対は、もとにもどる**。ことばと符号を両方変えれば、意味は同じまま。',
        [{ lines: [ctr(`${from}`), ctr(`${res}`)], note: 'ことばを反対にして、符号も反対にした。さしている向きは同じ' }, { text: `ことばだけ変えて「$${n.s}${u}"${f.r}"$」にすると、向きが反対になって、ちがう意味になってしまう。` }],
        '符号だけ、ことばだけ、のどちらか片方だけを変えないように。',
      ),
      quiz: choose('同じ意味になるのは、どれ？', M(res), [[M(`${n.s}${u}"${f.r}"`), 'ことばを反対にしたら、符号はどうなるかな'], [M(`${neg ? a : `-${a}`}${u}"${f.w}"`), '符号だけを変えると、向きが反対になるよ。ことばも変えよう']]),
      fig: fig(2),
    });
    return b.done({ answer: `「${M(res)}」`, check: `どちらも、数直線で「${minus}」の向きに $${a}${u}$。同じ所をさしている`, doneGoal: '反対のことばで言いかえられた！' });
  },
};

/* ---- line：数直線にとる ---- */

/** 数の両どなりの整数 */
const near = (v: number): [number, number] => [Math.floor(v), Math.ceil(v)];
export const line: Sub<{ ns: Num[] }> = {
  kind: {
    k: 'line',
    name: '数直線に点をとる',
    group: G,
    sub: '負の数・小数・分数の点',
    form: '次の数を、数直線にとる\n{0}',
    f: [{ name: '数', keys: ['frac', ','], ops: '+-.', size: 'full' }],
    ex: [vals('line', ['-4,3,-2.5']), vals('line', ['-[7/2],1,0.5']), vals('line', ['-1.5,-4,2,[5/3]'])],
    note: '数は「,」で区切って、6個まで',
  },
  read(v) {
    const ns = rNs(v.f[0], '数', { most: 6, min: -1000, max: 1000 });
    fine(ns, '数');
    if (new Set(ns.map((n) => n.v)).size < ns.length) throw new UserError('同じ大きさの数が2つあります。ちがう数にしてください');
    return { ns };
  },
  text: ({ ns }) => clip(`数直線にとる：${ns.map((n) => T(n.s)).join('、')}`),
  ask: ({ ns }) => ({ text: '次の数を表す点を、数直線にとろう。', lines: [ctr(ns.map((n) => n.s).join('、'))] }),
  start: () => 'それぞれの数の点を、数直線にとる',
  make: (t) =>
    until(() => {
      const n = t.pick([2, 3, 3, 4]);
      const xs = [t.ri(-6, -1), ...Array.from({ length: n - 1 }, (_, i) => (i === 0 ? t.pick(['-1.5', '-2.5', '-3.5', '-0.5', '-4.5', '-[7/2]', '-[5/2]', '-[1/2]', '-[3/2]', '-[4/3]', '-[5/3]']) : t.pick<string | number>([t.ri(1, 5), t.ri(1, 5), '0.5', '1.5', '2.5', '[1/2]', '[5/2]', '[2/3]', '[7/4]', 0])))];
      const v = vals('line', [csv(t.shuffle(xs))]);
      try {
        line.read(v);
        return v;
      } catch {
        return null;
      }
    }),
  solve({ ns }) {
    const b = steps();
    const L = new NLine(ns.map((n) => n.v), { tall: true, flags: ns.map((n, i) => ({ id: `p${i}`, v: n.v, s: n.s })) });
    const done = new Set<number>();
    const neg = ns.filter((n) => n.v < 0),
      pos = ns.filter((n) => n.v > 0);
    const list = ctr(ns.map((n) => cN(n.v, n.s)).join('、'));
    const fig = (hot: number | null, extra: (El | null)[] = [], half = false): ReturnType<NLine['scene']> =>
      L.scene([...(half || !done.size ? [L.band('bm', 0, L.min, 'e', half ? 0.4 : 0), L.band('bp', 0, L.max, 'a', half ? 0.4 : 0)] : []).filter((e) => (e.o ?? 1) > 0), ...ns.flatMap((_, i) => (done.has(i) ? L.flag(`p${i}`, { hot: hot === i }) : [])), ...(done.size ? [] : [dotp('org', [0, 0], { r: 5 })]), ...extra], done.size ? `数直線に ${[...done].map((i) => T(ns[i].s)).join('、')} の点をとった図` : '目もりのついた数直線');
    b.start(ctr(ns.map((n) => n.s).join('、')), { label: '問題', desc: '数直線の $0$（原点）を見つけて、そこから考えよう', goal: '0 の右か左かを見分ける', fig: fig(null) });
    b.add(list, {
      label: '右か左かに分ける',
      goal: '符号を見て、右か左かを決める',
      desc: `${neg.length ? '#e{負の数}は $0$ の左がわ' : ''}${neg.length && pos.length ? '、' : ''}${pos.length ? '#a{正の数}は $0$ の右がわ' : ''}${ns.some((n) => n.v === 0) ? `${neg.length || pos.length ? '。' : ''}$0$ は原点` : ''}`,
      why: WHY_SIDE,
      quiz: neg.length ? choose('$0$ の左がわにとる数は、どれ？', listT(neg.map((n) => n.s)), [pos.length ? [listT(pos.map((n) => n.s)), '左がわは、$0$ より小さい数だよ'] : null, ns.length > neg.length ? [listT(ns.map((n) => n.s)), '符号を、1つずつ見てみよう'] : null, ['左がわにとる数はない', '− の符号がついた数はないかな']]) : choose('点は、$0$ のどちらがわ？', '右がわ', [['左がわ', '左がわは、$0$ より小さい数だよ']]),
      fig: fig(null, [], true),
    });
    const ints = ns.map((n, i) => [n, i] as const).filter(([n]) => n.q.d === 1);
    if (ints.length) {
      const first = ints.find(([n]) => n.v < 0) ?? ints[0];
      b.group({
        label: '整数の点をとる',
        goal: '整数は、目もりの上にそのままとる',
        desc: `${listT(ints.map(([n]) => n.s))} は、ちょうど目もりの所にある`,
        quiz: first[0].v ? choose(`$${first[0].s}$ の点は、どこ？`, `$0$ から${first[0].v < 0 ? '左' : '右'}へ $${abS(first[0].s)}$`, [[`$0$ から${first[0].v < 0 ? '右' : '左'}へ $${abS(first[0].s)}$`, first[0].v < 0 ? '負の数は、$0$ のどちらがわだったかな' : '正の数は、$0$ のどちらがわだったかな'], [`$0$ から${first[0].v < 0 ? '左' : '右'}へ $${Math.abs(first[0].v) + 1}$`, '$0$ の点は数えない。となりの目もりから、1 と数えよう']]) : [],
      });
      ints.forEach(([n, i], k) => {
        done.add(i);
        b.step(ctr(n.v ? `"0から${n.v < 0 ? '左' : '右'}へ"${abS(n.s)}→${cN(n.v, n.s)}` : `"原点"→0`), {
          label: `${T(n.s)} をとる`,
          desc: n.v ? `$${n.s}$ は、$0$ から${n.v < 0 ? '左' : '右'}へ $${abS(n.s)}$ 進んだ所` : '$0$ は、原点の所',
          fig: fig(i, n.v ? L.arrow('mv', 0, n.v, -0.55, '', penOf(n.v)).slice(0, 1) : []),
          ...(k === 0 ? { why: why('整数って、どんな数？', '…、$-3$、$-2$、$-1$、$0$、$1$、$2$、$3$、… を**整数**という。**負の整数も、0 も整数**。', [{ ...walk(-3, 3), note: '整数は、数直線の上に、同じ間かくでならんでいる' }, { text: '$1$、$2$、$3$、… を**正の整数（自然数）**、$-1$、$-2$、$-3$、… を**負の整数**という。' }], '0 は整数だけれど、自然数には入れない。') } : {}),
        });
      });
    }
    ns.forEach((n, i) => {
      if (n.q.d === 1) return;
      const [lo, hi] = near(n.v),
        d = n.q.d,
        k = n.v < 0 ? Math.round((hi - n.v) * d) : Math.round((n.v - lo) * d),
        from = n.v < 0 ? hi : lo,
        frac = n.s.includes('['),
        half = d === 2;
      const show = d <= 10 && L.unit > 14;
      const ds = dMx(n.q);
      b.group({
        label: `${T(n.s)} をとる`,
        goal: 'どの整数とどの整数の間かを見る',
        desc: `$${n.s}$ は、$${lo}$ と $${hi}$ の${half ? '、ちょうどまん中' : '間'}`,
        quiz: choose(`$${n.s}$ は、どことどこの間？`, `$${lo}$ と $${hi}$ の間`, [
          n.v < 0 ? [`$${lo + 1}$ と $${hi + 1}$ の間`, `$${n.s}$ は $${hi}$ より、さらに左にあるよ`] : [`$${lo + 1}$ と $${hi + 1}$ の間`, `$${n.s}$ は $${hi}$ より小さいよ`],
          [`$${-hi}$ と $${-lo}$ の間`, '符号を、もう一度見てみよう'],
          [`$${lo - 1}$ と $${hi - 1}$ の間`, `$${lo}$ と $${n.s}$ では、どちらが右かな`],
        ]),
      });
      if (frac && Math.abs(n.v) > 1) {
        const w = Math.floor(Math.abs(n.v)),
          r = nMx(qsub(n.v < 0 ? qneg(n.q) : n.q, { n: w, d: 1 }));
        b.step(ctr(!ds.includes('[') ? `${n.s}=${cN(n.v, ds)}` : `${n.s}=${n.v < 0 ? '-' : ''}(${w}+${r})`), { label: '見やすい形に直す', desc: !ds.includes('[') ? `分数を小数に直すと、$${ds}$。大きさが分かりやすい` : `$${abS(n.s)}$ は、$${w}$ と $${r}$` });
      }
      done.add(i);
      b.step(ctr(`${lo}<${cN(n.v, n.s)}<${hi}`), {
        label: `${T(n.s)} の点をとる`,
        desc: show ? `$${from}$ から $${from === lo ? hi : lo}$ までを ${d} 等分して、$${from}$ から${n.v < 0 ? '左' : '右'}へ ${k} つめ` : `$${lo}$ と $${hi}$ の間に点をとる`,
        fig: fig(i, show ? L.sub(lo, d) : []),
        why:
          n.v < 0
            ? why('負の小数や分数は、なぜ左に進むの？', `負の数は、**0 から左へ**数える。$${n.s}$ は、$0$ から左へ $${abS(n.s)}$ の所。`, [{ text: `$${hi}$ を通りすぎて、$${lo}$ へ向かうとちゅうにある。だから $${lo}$ と $${hi}$ の間になる。` }, { ...walk(0, -3), note: '$0$ から左へ、$-1$、$-2$、$-3$ の順にならんでいる' }], `$${n.s}$ を $${hi}$ の右がわにとってしまうまちがいが多い。$${hi}$ より小さいから、**左がわ**だよ。`)
            : why('目もりの間の数は、どう見つけるの？', '両どなりの整数を見つけて、その間を**同じ長さに分けて**考える。', [{ text: `$${n.s}$ は $${lo}$ より大きく、$${hi}$ より小さい。だから、$${lo}$ と $${hi}$ の間にある。` }, { text: show ? `間を ${d} 等分した、${k} つめの所だよ。` : '間を細かく分けて考えよう。' }]),
      });
    });
    const sorted = [...ns].sort((x, y) => x.v - y.v);
    return b.done({ answer: `左から順に ${listT(sorted.map((n) => n.s))}`, check: '左から順に数を読むと、だんだん大きくなっている。右へ行くほど大きい、に合っている', doneGoal: '数直線に点がとれた！' });
  },
};

/* ---- read：目もりを読む ---- */

interface Read {
  u: Num;
  s: Num;
  n: number;
  right: boolean;
}
export const read: Sub<Read> = {
  kind: {
    k: 'read',
    name: '目もりを読む',
    group: G,
    sub: '点が表す数を答える',
    form: '1目もりが {0} の数直線で、\n{1} の点から {a}へ {2} 目もりの点が表す数',
    f: [{ name: '1目もりの大きさ', keys: ['frac'], ops: '.', size: 's' }, { name: 'もとの点', keys: ['frac'], ops: '-.', size: 's' }, { name: '目もりの数', ops: '', size: 's' }],
    o: [{ name: '向き', items: [{ v: 'l', t: '左' }, { v: 'r', t: '右' }] }],
    ex: [vals('read', ['0.5', 0, 5], ['l']), vals('read', [2, -20, 1], ['r']), vals('read', [5, 0, 3], ['l']), vals('read', ['0.1', -2, 4], ['l'])],
  },
  read(v) {
    const u = rN(v.f[0], '1目もりの大きさ', { pos: true, max: 1000 }),
      s = rN(v.f[1], 'もとの点', { min: -10000, max: 10000 }),
      n = rN(v.f[2], '目もりの数', { int: true, min: 1, max: 20 }).v;
    fine([u, s], '数');
    const right = rOpt(v, 0, ['l', 'r']) === 'r';
    const e = s.v + (right ? 1 : -1) * n * u.v;
    if (Math.max(Math.abs(s.v), Math.abs(e)) / u.v > 50) throw new UserError('点が 0 から遠すぎて、目もりが図に入りません。1目もりを大きくするか、もとの点を 0 に近い数にしてください');
    if (Math.abs(s.v / u.v - Math.round(s.v / u.v)) > 1e-9) throw new UserError('もとの点が、目もりの上に乗りません。もとの点を、1目もりの何倍かの数にしてください');
    return { u, s, n, right };
  },
  text: ({ u, s, n, right }) => `1目もり ${T(u.s)}、${T(s.s)} から${right ? '右' : '左'}へ ${n} 目もりの点`,
  ask: ({ u, s, n, right }) => ({ text: `1目もりが $${u.s}$ の数直線がある。点 $A$ は、$${s.s}$ の点から${right ? '右' : '左'}へ ${n} 目もりの所にある。点 $A$ が表す数を答えよう。` }),
  start: () => '点 A が表す数を読む',
  make: (t) => {
    const u = t.pick(['0.5', '0.5', '0.1', 1, 2, 2, 5, 10, '0.2', '[1/4]']);
    const uv = typeof u === 'number' ? u : u === '[1/4]' ? 0.25 : Number(u);
    if (t.chance(0.45)) return vals('read', [u, 0, t.ri(2, 9)], [t.chance(0.75) ? 'l' : 'r']);
    /* 負の側の大きな目もりから、右や左へ数える（読む向きをまちがえやすい） */
    const k = uv >= 5 ? t.pick([2, 4]) : uv < 1 ? Math.round(1 / uv) * t.ri(1, 2) : t.pick([5, 10]);
    return vals('read', [u, dMx(-k * uv), t.ri(1, 4)], [t.pick(['l', 'r', 'r'])]);
  },
  solve({ u, s, n, right }) {
    const b = steps();
    const d = right ? 1 : -1;
    const mul = Q(u.q.n * n, u.q.d);
    const e = numOf(qadd(s.q, right ? { n: mul.n, d: mul.d } : { n: -mul.n, d: mul.d }));
    const w = numOf(mul);
    const frac = u.s.includes('[') || s.s.includes('[');
    const S = (x: Num): string => (frac ? nMx(x.q) : x.s);
    const tick = (v: number): string => (frac ? '' : dMx(v));
    const L = new NLine([s.v, e.v], { flags: [{ id: 'A', v: e.v, s: 'A' }], rows: 2.4, below: frac ? 62 : 46, least: u.v * 6, major: u.v, minor: u.v, label: (v) => (v === 0 ? '0' : Math.abs(v - s.v) < 1e-9 ? S(s) : null) });
    const fig = (k: number): ReturnType<NLine['scene']> =>
      L.scene(
        [
          ...(k >= 1 ? L.arrow('ar', s.v, e.v, 0, k >= 2 ? S(w) : right ? '"大きくなる"' : '"小さくなる"', right ? 'a' : 'e') : []),
          dotp('A', [e.v, 0], { pen: 'c', r: 6.5, hot: k === 0 || k === 3 }),
          txt('An', [e.v, L.rows - 0.28], 'A', { pen: 'c', size: 16, bold: true }),
          dotp('s', [s.v, 0], { pen: 'k', r: 4.5 }),
          k === 3 ? L.under('ans', e.v, S(e), 'c') : null,
          ...(k >= 2 && !frac ? Array.from({ length: n - 1 }, (_, i) => (L.unit * u.v > 26 && k < 3 ? txt(`c${i}`, [s.v + d * u.v * (i + 1), 0], tick(s.v + d * u.v * (i + 1)), { pen: 'd', dy: 32, size: 12.5 }) : null)) : []),
        ],
        `1目もり ${T(u.s)} の数直線。${T(s.s)} から${right ? '右' : '左'}へ ${n} 目もりの所に点 A${k === 3 ? `（${T(S(e))}）` : ''}`,
      );
    b.start(ctr(`1"目もり"=${u.s}`), { label: '1目もりを確かめる', desc: `1目もりは $${u.s}$。もとになる点は $${s.s}$`, goal: '進む向きを見る', fig: fig(0) });
    b.add(ctr(`"${right ? '右' : '左'}へ進む"→"${right ? '大きく' : '小さく'}なる"`), {
      label: '向きを見る',
      goal: '大きくなるか、小さくなるかを決める',
      desc: `点 $A$ は $${s.s}$ の${right ? '右' : '左'}にある。だから、$${s.s}$ より${right ? '大きい' : '小さい'}数`,
      why: why('負の側でも、右へ行くほど大きいの？', '**数直線のどこでも、右へ行くほど大きく**、左へ行くほど小さい。', [{ ...walk(-4, 0), note: '$-4$、$-3$、$-2$、$-1$、$0$。右へ進むと、大きくなって $0$ に近づく' }], '負の数では、右へ行くほど「符号のうしろの数」は小さくなる。目もりを逆に読まないように。'),
      quiz: choose(`点 $A$ の数は、$${s.s}$ とくらべて？`, `$${s.s}$ より${right ? '大きい' : '小さい'}`, [[`$${s.s}$ より${right ? '小さい' : '大きい'}`, '数直線は、右へ行くほど大きいよ']]),
      fig: fig(1),
    });
    b.add(ctr(`${u.s}×${n}=#d{${S(w)}}`), {
      label: '進んだ長さを求める',
      goal: '目もりの数から、進んだ大きさを出す',
      desc: `1目もり $${u.s}$ が ${tsu(n)}分で $${S(w)}$`,
      why: why('目もりの数を、そのまま読んではだめ？', `1目もりは $1$ とはかぎらない。**1目もりの大きさ × 目もりの数** が、進んだ大きさ。`, [{ text: `この数直線の1目もりは $${u.s}$。${n} 目もり進むと、$${u.s}×${n}=${S(w)}$ だけ変わる。` }], '目もりを読む前に、1目もりがいくつかを、かならず確かめよう。'),
      quiz: choose(`${n} 目もりで、どれだけ進む？`, M(S(w)), [[M(String(n)), `1目もりは $${u.s}$ だよ`], [M(dMx(u.v * (n + 1))), 'もとの点は数えない。となりの目もりから数えよう'], [M(dMx(u.v * Math.max(1, n - 1))), '目もりの数を、もう一度数えてみよう']]),
      fig: fig(2),
    });
    const wrong = s.v - d * w.v;
    b.add(ctr(`A=#c{${S(e)}}`), {
      label: '点 A の数を読む',
      goal: `${T(s.s)} から数えて、点 A の数を決める`,
      desc: `$${s.s}$ から${right ? '右' : '左'}へ $${S(w)}$ 進むと、$${S(e)}$`,
      quiz: choose('点 $A$ が表す数は、どれ？', M(S(e)), [[M(dMx(wrong)), `それは、$${s.s}$ から${right ? '左' : '右'}へ進んだ数だよ`], e.v ? [M(nMx(qneg(e.q), !frac)), '$0$ の右がわか左がわかを、確かめよう'] : null, [M(dMx(s.v + d * n)), `1目もりは $${u.s}$ だよ`]]),
      fig: fig(3),
    });
    return b.done({ answer: M(S(e)), check: `$${S(e)}$ から${right ? '左' : '右'}へ ${n} 目もりもどると、$${s.s}$。もとの点にもどる`, doneGoal: '点 A の数が読めた！' });
  },
};

/* ---- move：ある数より □ 大きい・小さい数 ---- */

interface Move {
  a: Num;
  n: Num;
  up: boolean;
}
export const move: Sub<Move> = {
  kind: {
    k: 'move',
    name: 'ある数より大きい数',
    group: G,
    sub: '「−3 より 5 大きい数」など',
    form: '{0} より {1} {a}数',
    f: [{ name: 'もとの数', keys: ['frac'], ops: '-.', size: 's' }, { name: 'ちがい', keys: ['frac'], ops: '.', size: 's' }],
    o: [{ name: '大きいか小さいか', items: [{ v: 'up', t: '大きい' }, { v: 'dn', t: '小さい' }] }],
    ex: [vals('move', [-3, 5], ['up']), vals('move', [2, 6], ['dn']), vals('move', [-4, 3], ['dn']), vals('move', ['-1.5', 4], ['up'])],
  },
  read(v) {
    const a = rN(v.f[0], 'もとの数', { min: -1000, max: 1000 }),
      n = rN(v.f[1], 'ちがい', { pos: true, max: 1000 });
    fine([a, n], '数');
    return { a, n, up: rOpt(v, 0, ['up', 'dn']) === 'up' };
  },
  text: ({ a, n, up }) => `${T(a.s)} より ${T(n.s)} ${up ? '大きい' : '小さい'}数`,
  ask: ({ a, n, up }) => ({ text: `$${a.s}$ より $${n.s}$ ${up ? '大きい' : '小さい'}数を答えよう。` }),
  start: () => '数直線の上を進んで、数を見つける',
  make: (t) => {
    if (t.chance(0.14)) {
      const a = t.pick(['-1.5', '-2.5', '-0.5', '1.5', '-3.5']);
      return vals('move', [a, t.ri(2, 5)], [t.pick(['up', 'dn'])]);
    }
    return until(() => {
      const a = t.nz(-9, 7),
        n = t.ri(2, 9),
        up = t.chance(0.55);
      if ((a > 0 && up) || (a < 0 && !up && t.chance(0.5)) || (a > 0 && n < a)) return null;
      return vals('move', [a, n], [up ? 'up' : 'dn']);
    });
  },
  solve({ a, n, up }) {
    const b = steps();
    const e = numOf(up ? qadd(a.q, n.q) : qsub(a.q, n.q));
    const frac = a.s.includes('[') || n.s.includes('[');
    const S = (x: Num): string => (frac ? nMx(x.q) : x.s);
    const side = up ? '右' : '左',
      pen = up ? 'a' : 'e';
    const cross = a.v * e.v < 0,
      a0 = abS(a.s),
      rest = S(numOf({ n: Math.abs(e.q.n), d: e.q.d }));
    const L = new NLine([a.v, e.v], { flags: [{ id: 'a', v: a.v, s: a.s }], rows: cross ? 2.5 : 1.6, below: frac ? 62 : 46, tall: frac });
    const top = L.rows - 0.4;
    const fig = (k: number): ReturnType<NLine['scene']> => {
      const cur = k < 2 ? a.v : k === 2 && cross ? 0 : e.v;
      const els: (El | null)[] = [];
      if (k === 1) els.push(...L.arrow('m1', a.v, a.v + (up ? 1 : -1) * Math.min(n.v, (L.max - L.min) * 0.16), 0, '', pen).slice(0, 1));
      if (cross) {
        if (k >= 2) els.push(...L.arrow('m1', a.v, 0, 0, a0, pen));
        if (k >= 3) els.push(L.drop('dr', 0, 1, 0), ...L.arrow('m2', 0, e.v, 1, rest, pen), L.drop('d2', e.v, 1));
      } else if (k >= 3) els.push(...L.arrow('m1', a.v, e.v, 0, n.s, pen));
      els.push(dotp('st', [a.v, 0], { r: 4.5, pen: 'k' }));
      els.push(dotp('p', [cur, 0], { r: 6.5, pen: k >= 3 ? 'c' : 'd', hot: true }));
      if (k < 2) els.push(txt('pt', [a.v, Math.min(0.8, top) + (k ? 0.75 : 0)], a.s, { pen: 'd', size: 15, bold: true }));
      if (k >= 3) els.push(L.under('ans', e.v, S(e), 'c'));
      return L.scene(els, k < 2 ? `数直線の ${T(a.s)} の点` : `${T(a.s)} から${side}へ進んで、${T(dMx(cur))} に着いた図`);
    };
    b.start(ctr(`${a.s}より#${pen}{${n.s}"${up ? '大きい' : '小さい'}"}数`), { label: '問題', desc: `もとになる数は $${a.s}$。ここから出発する`, goal: '右と左の、どちらへ進むかを決める', fig: fig(0) });
    b.add(ctr(`"${up ? '大きい' : '小さい'}"→#${pen}{"${side}へ"${n.s}}`), {
      label: '進む向きを決める',
      goal: '右と左の、どちらへ進むかを決める',
      desc: `${up ? '大きい' : '小さい'}数は${side}にある。$${a.s}$ から${side}へ $${n.s}$ 進めばよい`,
      why: why(`なぜ、${side}へ進むの？`, `数直線は、右へ行くほど大きい。**${up ? '大きくなるなら右' : '小さくなるなら左'}**へ進む。`, [walk(up ? -2 : 2, up ? 2 : -2), { text: up ? '1 進むごとに、1 ずつ大きくなる。' : '1 進むごとに、1 ずつ小さくなる。' }], 'もとの数が負の数でも、向きの決め方は同じ。'),
      quiz: choose(`$${a.s}$ から、どちらへ進む？`, `${side}へ $${n.s}$`, [[`${up ? '左' : '右'}へ $${n.s}$`, `「${up ? '大きい' : '小さい'}」のは、数直線のどちらがわかな`]]),
      fig: fig(1),
    });
    const ng: Parameters<typeof choose>[2] = [[M(S(numOf(up ? qsub(a.q, n.q) : qadd(a.q, n.q)))), `進む向きを、確かめよう`], e.v ? [M(nMx(qneg(e.q), !frac)), '$0$ のどちらがわに着いたかな'] : ['$-1$', '目もりを1つずつ数えてみよう'], [M(dMx(Math.abs(a.v) + n.v)), `出発するのは $${a.s}$ の点だよ`], [M(dMx(e.v + (up ? 1 : -1))), '出発した点は数えない。となりから 1 と数えよう']];
    if (cross) {
      b.group({ label: '0 をこえて進む', goal: '0 で区切って、着く所を見つける', desc: `$${n.s}$ を、$0$ までの $${a0}$ と、残りの $${rest}$ に分けて進む`, quiz: choose(`$${a.s}$ から${side}へ $${n.s}$ 進むと、どこに着く？`, M(S(e)), ng) });
      b.step(ctr(`${n.s}=#d{${a0}}+#c{${rest}}`), { label: 'まず 0 まで進む', desc: `$${a.s}$ から $0$ までは $${a0}$。$${n.s}$ のうち、残りは $${rest}$`, why: why('なぜ、0 で区切るの？', '$0$ をこえると、**符号が変わる**から。$0$ までと、$0$ から先に分けると、まちがえにくい。', [{ lines: ctr(`${n.s}=${a0}+${rest}`), note: `$0$ まで $${a0}$、$0$ から $${rest}$` }, { text: `着くのは、$0$ から${side}へ $${rest}$ の所。だから $${sg(e.q)}$ だね。` }]), fig: fig(2) });
      b.step(ctr(`"0から${side}へ"${rest}→#c{${S(e)}}`), { label: '残りを進む', desc: `$0$ からさらに${side}へ $${rest}$ 進んで、$${S(e)}$`, fig: fig(3) });
    } else
      b.add(ctr(`#c{${S(e)}}`), {
        label: `${side}へ ${T(n.s)} 進む`,
        goal: '進んで、着いた所の数を読む',
        desc: `$${a.s}$ から${side}へ $${n.s}$ 進むと、$${S(e)}$ に着く`,
        why: why('目もりは、どう数えるの？', '出発した点は数えずに、**となりの目もりを 1** と数える。', [{ text: `$${a.s}$ の${side}どなりが「1つめ」。${e.v < 0 && a.v <= 0 ? `$0$ から${up ? '近づく' : '遠ざかる'}ので、符号のうしろの数は${up ? '小さく' : '大きく'}なる。` : `$${n.s}$ 進んだ所を読もう。`}` }]),
        quiz: choose(`$${a.s}$ から${side}へ $${n.s}$ 進むと、どこに着く？`, M(S(e)), ng),
        fig: fig(3),
      });
    return b.done({ answer: M(S(e)), check: `$${S(e)}$ から${up ? '左' : '右'}へ $${n.s}$ もどると、$${a.s}$。もとの数にもどる`, doneGoal: '数直線で見つけられた！' });
  },
};
