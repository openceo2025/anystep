/* 絶対値と大小：絶対値、絶対値から数を見つける、範囲に入る整数、数の大小、2点のきょりとまん中。 */
import { lcm, qadd, qdecPlaces, qdiv, qneg, qsub } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { dotp, seg, txt, type El, type Pen, type Scene } from '../../figure/scene.ts';
import { steps, why } from '../../kit/build.ts';
import { ctr, type Line } from '../../kit/line.ts';
import { until, type Tools } from '../../kit/rng.ts';
import type { KitSolution, Why } from '../../kit/theme.ts';
import { Q, rOpt, vals } from '../../kit/vals.ts';
import { nMx } from '../../math/num.ts';
import { abS, choose, clip, cN, csv, dMx, fine, listT, M, numOf, penOf, rN, rNs, T, weigh, type Num, type Sub } from './base.ts';
import { NLine, Vert, wpx } from './figs.ts';

const G = '絶対値と大小';

/* ---- なぜ？ ---- */

/** 原点からのきょりを、左右で見くらべる図 */
function twin(n: number, s: string): Scene {
  const L = new NLine([-n, n], { rows: 1.7, below: 46 });
  return L.scene([...L.arrow('al', 0, -n, 0, s, 'c'), ...L.arrow('ar', 0, n, 0, s, 'c'), dotp('l', [-n, 0], { pen: 'e', r: 6 }), dotp('r', [n, 0], { pen: 'a', r: 6 }), L.under('tl', -n, `-${s}`, 'e'), L.under('tr', n, `+${s}`, 'a'), dotp('o', [0, 0], { r: 4.5 })], `0 から左右に ${T(s)} ずつはなれた2つの点`);
}
const whyNoMinus = (s: string): Why =>
  why(
    '絶対値に、なぜマイナスがつかないの？',
    '絶対値は、**0 からのきょり（長さ）**。長さに、マイナスはない。',
    [
      { fig: twin(4, '4'), note: '$-4$ も $+4$ も、$0$ からのきょりは $4$' },
      { text: `家から東へ 4 m 歩いても、西へ 4 m 歩いても、歩いた長さは同じ 4 m。「$-4$ m 歩いた長さ」とは言わないね。$${s}$ の絶対値も、きょりだけを答える。` },
    ],
    '絶対値は、その数から **符号をとった数** と同じになる。',
  );
/** なぜ −5 は −3 より小さいのか。温度計で見せる */
export const WHY_NEG: Why = why(
  'なぜ、$-5$ は $-3$ より小さいの？',
  '負の数は、**絶対値が大きいほど、0 から左へ遠くはなれる**。だから小さい。',
  [
    {
      play: [
        [0, -1],
        [-3, -3],
        [-3, -5],
      ].map(([a, b]) => new Vert('temp', [-5, 2], 2).scene([{ id: 'a', name: 'A市', v: a, s: a ? `${a}"℃"` : null }, { id: 'b', name: 'B市', v: b, s: b === -1 ? null : `${b}"℃"`, hot: b === -5 }], `A市 ${T(String(a))}℃、B市 ${T(String(b))}℃ の温度計`)),
      note: '$-3"℃"$ から、さらに寒くなると $-5"℃"$。$-5"℃"$ のほうが、低い気温',
    },
    { fig: ((L) => L.scene([...L.flag('a'), ...L.flag('b')], '数直線の上の −5 と −3'))(new NLine([-5, -3, 2], { flags: [{ id: 'a', v: -5, s: '-5' }, { id: 'b', v: -3, s: '-3' }] })), note: '数直線でも、$-5$ は $-3$ の左がわ。左にあるほうが小さい' },
  ],
  '$5>3$ だからといって、$-5>-3$ としないように。負の数では、大小が**逆**になる。',
);

/* ---- abs：絶対値を答える ---- */

export const abs: Sub<{ ns: Num[] }> = {
  kind: {
    k: 'abs',
    name: '絶対値を求める',
    group: G,
    sub: '0 からのきょりを答える',
    form: '次の数の絶対値を求める\n{0}',
    f: [{ name: '数', keys: ['frac', ','], ops: '+-.', size: 'full' }],
    ex: [vals('abs', ['-5']), vals('abs', ['-7,4,-2.5']), vals('abs', ['-[2/3],0,+6'])],
    note: '数は「,」で区切って、4個まで',
  },
  read(v) {
    const ns = rNs(v.f[0], '数', { most: 4, min: -10000, max: 10000 });
    fine(ns, '数');
    return { ns };
  },
  text: ({ ns }) => clip(`${ns.map((n) => T(n.s)).join('、')} の絶対値`),
  ask: ({ ns }) => ({ text: '次の数の絶対値を答えよう。', lines: [ctr(ns.map((n) => n.s).join('、'))] }),
  start: () => '0 からのきょりを求める',
  make: (t) => {
    const one = (): string | number => weigh<string | number>(t, [[5, t.nz(-15, 12)], [2, `-${dMx(t.ri(1, 79) / 10)}`], [1.5, `-[${t.pick(['1/2', '2/3', '3/4', '5/2', '7/3', '2/5'])}]`], [0.8, 0], [1, `+${t.ri(2, 12)}`]]);
    return until(() => {
      const xs = Array.from({ length: t.pick([2, 3, 3]) }, one);
      return new Set(xs.map(String)).size === xs.length && xs.some((x) => String(x).startsWith('-')) && vals('abs', [csv(xs)]);
    });
  },
  solve({ ns }) {
    const b = steps();
    /* 分数はたてに長いので、段の間を広くとる */
    const tall = ns.some((n) => n.s.includes('[')),
      gapR = tall ? 1.3 : 1;
    const L = new NLine(ns.map((n) => n.v), { rows: (ns.length - 1) * gapR + 1.5, tall, pad: 34 });
    /** 上の段から順に、1つの数に1本の矢印 */
    const row = (i: number): number => (ns.length - 1 - i) * gapR;
    const fig = (k: number): Scene =>
      L.scene(
        [
          dotp('o', [0, 0], { r: 5, hot: k === 0 }),
          ...ns.flatMap((n, i): (El | null)[] => {
            const y = row(i) + 0.9,
              left = n.v < 0,
              on = i < k,
              o = on && i < k - 1 ? 0.5 : 1;
            const name = txt(`n${i}`, [n.v, y], n.s, { pen: penOf(n.v), size: 14.5, bold: true, anchor: left ? 'r' : 'l', dx: left ? -7 : 7, o });
            if (!on) return [dotp(`d${i}`, [n.v, 0], { pen: penOf(n.v), r: 4.5 })];
            const len = L.unit * Math.abs(n.v);
            return [dotp(`d${i}`, [n.v, 0], { pen: penOf(n.v), r: 5 }), n.v ? L.drop(`dr${i}`, n.v, row(i)) : null, ...(n.v ? L.arrow(`a${i}`, 0, n.v, row(i), len > 24 ? abS(n.s) : '', 'c') : [dotp(`a${i}`, [0, y], { pen: 'c', r: 4 })]).map((e) => ({ ...e, o, ...(i === k - 1 && e.k !== 'txt' ? { hot: true } : {}) })), name];
          }),
        ],
        k ? `0 から ${T(ns[k - 1].s)} までの矢印。長さは ${T(abS(ns[k - 1].s))}` : `数直線の上の ${ns.map((n) => T(n.s)).join('、')} の点と、0`,
      );
    b.start(ctr(ns.map((n) => cN(n.v, n.s)).join('、')), {
      label: '問題',
      desc: '**絶対値**は、数直線で $0$ からその数までの**きょり**のこと',
      goal: '0 からどれだけはなれているかを見る',
      why: whyNoMinus(ns.find((n) => n.v < 0)?.s ?? ns[0].s),
      fig: fig(0),
    });
    ns.forEach((n, i) => {
      const a = abS(n.s);
      b.add(ctr(`${cN(n.v, n.s)}"の絶対値は"#c{${a}}`), {
        label: `${T(n.s)} の絶対値`,
        goal: `0 から ${T(n.s)} までのきょりを求める`,
        desc: n.v === 0 ? '$0$ から $0$ までのきょりは $0$' : `$0$ から${n.v < 0 ? '左' : '右'}へ $${a}$ だけはなれている。きょりは $${a}$`,
        why:
          n.v === 0
            ? why('$0$ にも、絶対値はあるの？', '$0$ は、ちょうど $0$ の所にある。だから、きょりは $0$。**0 の絶対値は 0**。', [{ text: '絶対値が $0$ になる数は、$0$ だけだよ。' }])
            : i === 1
              ? why('絶対値が大きいと、数も大きい？', '**正の数なら、そのとおり**。負の数では、反対に、**絶対値が大きいほど小さい**。', [{ lines: ctr('#e{-9}<#e{-2}'), note: '絶対値は $9$ のほうが大きい。でも、$-9$ は $0$ から左へ遠いので、小さい' }], '「絶対値の大小」と「数の大小」を、取りちがえないように。')
              : i === 2
                ? why('絶対値が同じ数は、ほかにもある？', '$0$ でない数には、$0$** の反対がわに、もう1つ**ある。', [{ fig: twin(3, '3'), note: '$-3$ と $+3$ は、$0$ からのきょりが同じ' }])
                : i > 2 && i % 2
                  ? undefined
                  : i === 0
              ? why('符号は、どうして消えるの？', '符号は「どちらがわか」、絶対値は「どれだけはなれているか」。**きょりには、向きがいらない**。', [{ lines: ctr(`${n.v < 0 ? '#e{-}' : '#a{+}'}#c{${a}}`), note: `${n.v < 0 ? '−' : '＋'} は、$0$ の${n.v < 0 ? '左がわ' : '右がわ'}という印。$${a}$ は、$0$ からのきょり` }, { fig: twin(3, '3'), note: '反対がわにある $-3$ と $+3$ は、絶対値が同じ' }])
              : whyNoMinus(n.s),
        quiz:
          n.v === 0
            ? choose('$0$ の絶対値は？', '$0$', [['ない', '$0$ から $0$ までのきょりを考えてみよう'], ['$1$', '$0$ は、$0$ からはなれているかな']])
            : choose(`$${n.s}$ の絶対値は？`, M(a), [
                n.v < 0 ? [M(n.s), 'きょりは、マイナスにならないよ'] : [M(`-${a}`), 'きょりは、マイナスにならないよ'],
                [`$${a}$ と $-${a}$`, `$0$ から $${n.s}$ までの、きょりを1つ答えよう`],
                n.q.d !== 1 && n.s.includes('[') ? [M(`[${n.q.d}/${Math.abs(n.q.n)}]`), '分母と分子は、そのままでいいよ。符号だけを見よう'] : ['$0$', `$0$ と $${n.s}$ は、はなれているよ`],
              ]),
        fig: fig(i + 1),
      });
    });
    return b.done({ answer: ns.length === 1 ? M(abS(ns[0].s)) : ns.map((n) => `$${n.s}$ は $${abS(n.s)}$`).join('、'), check: '絶対値は、もとの数から符号をとった数と同じ。どれも、$0$ 以上の数になっている', doneGoal: '絶対値が求められた！' });
  },
};

/* ---- absn：絶対値が □ になる数 ---- */

export const absn: Sub<{ n: Num }> = {
  kind: {
    k: 'absn',
    name: '絶対値が □ になる数',
    group: G,
    sub: 'あてはまる数をすべて答える',
    form: '絶対値が {0} になる数',
    f: [{ name: '絶対値', keys: ['frac'], ops: '-.', size: 's' }],
    ex: [vals('absn', [4]), vals('absn', ['2.5']), vals('absn', ['[3/5]']), vals('absn', [0])],
  },
  read(v) {
    const n = rN(v.f[0], '絶対値', { min: -10000, max: 10000 });
    if (n.v < 0) throw new UserError('絶対値は 0 からのきょりなので、負の数にはなりません。0 以上の数にしてください');
    fine([n], '絶対値');
    return { n };
  },
  text: ({ n }) => `絶対値が ${T(n.s)} になる数`,
  ask: ({ n }) => ({ text: `絶対値が $${n.s}$ になる数を、すべて答えよう。` }),
  start: ({ n }) => `0 から ${T(n.s)} はなれた数を見つける`,
  make: (t) => vals('absn', [weigh<string | number>(t, [[6, t.ri(1, 20)], [2.5, dMx(t.ri(1, 99) / 10)], [1.5, t.pick(['[1/2]', '[2/3]', '[3/4]', '[5/3]', '[7/2]', '[4/5]'])], [0.4, 0]])]),
  solve({ n }) {
    const b = steps();
    if (n.v === 0) {
      const L = new NLine([0], { below: 46 });
      const f = (k: number): Scene => L.scene([dotp('o', [0, 0], { r: 6, hot: true, pen: k ? 'c' : 'k' }), k ? L.under('a', 0, '0', 'c') : null], '数直線の 0 の点');
      b.start(ctr('"絶対値が"0'), { label: '問題', desc: '$0$ からのきょりが $0$ の数を考える', goal: '0 からのきょりで考える', fig: f(0) });
      b.add(ctr('#c{0}"だけ"'), { label: '0 からのきょりが 0', goal: 'あてはまる数を見つける', desc: '$0$ からのきょりが $0$ なのは、$0$ だけ', why: why('なぜ、1つしかないの？', '$0$ から少しでも動くと、きょりは $0$ より大きくなる。', [{ fig: twin(1, '1'), note: '$-1$ も $+1$ も、もうきょりは $1$。動いていない $0$ だけが、きょり $0$' }]), quiz: choose('絶対値が $0$ の数は、いくつある？', '1つだけ', [['2つ', '$+0$ と $-0$ は、同じ $0$ だよ'], ['ない', '$0$ から $0$ までの、きょりを考えてみよう']]), fig: f(1) });
      return b.done({ answer: '$0$', check: '$0$ の絶対値は $0$。ほかの数は、どれも絶対値が $0$ より大きい', doneGoal: 'あてはまる数が見つかった！' });
    }
    const L = new NLine([-n.v, n.v], { rows: n.s.includes('[') ? 1.4 : 1.7, below: n.s.includes('[') ? 62 : 46, tall: n.s.includes('[') });
    const lab = L.unit * n.v > 20 ? n.s : '';
    const fig = (k: number): Scene =>
      L.scene(
        [
          dotp('o', [0, 0], { r: 5.5, hot: k === 0 }),
          ...(k >= 2 ? [...L.arrow('r', 0, n.v, 0, lab, 'c'), dotp('pr', [n.v, 0], { pen: 'a', r: 6, hot: k === 2 }), L.under('ur', n.v, `+${n.s}`, 'a')] : []),
          ...(k >= 3 ? [...L.arrow('l', 0, -n.v, 0, lab, 'c'), dotp('pl', [-n.v, 0], { pen: 'e', r: 6, hot: true }), L.under('ul', -n.v, `-${n.s}`, 'e')] : []),
          ...(k === 1 ? [seg('r-a', [0, 0.9], [n.v * 0.35, 0.9], { pen: 'c', w: 3, ends: '>' }), seg('l-a', [0, 0.9], [-n.v * 0.35, 0.9], { pen: 'c', w: 3, ends: '>' })] : []),
        ],
        k < 2 ? '0 から左右に進もうとしている数直線' : `0 から${k >= 3 ? '左右' : '右'}に ${T(n.s)} はなれた点`,
      );
    b.start(ctr(`"絶対値が"#c{${n.s}}`), { label: '問題', desc: '絶対値は、$0$ からのきょり', goal: '0 からのきょりとして読みかえる', fig: fig(0) });
    b.add(ctr(`"0からのきょりが"#c{${n.s}}`), {
      label: 'きょりに読みかえる',
      goal: '「絶対値」を「0 からのきょり」と読む',
      desc: `$0$ から $${n.s}$ はなれた所は、右と左の両方にある`,
      why: whyNoMinus(`-${n.s}`),
      quiz: choose(`絶対値が $${n.s}$ とは、どういうこと？`, `$0$ からのきょりが $${n.s}$`, [[`$${n.s}$ より小さい`, 'ちょうど、その大きさになる数だよ'], n.q.d === 1 && n.v > 3 ? [`$${n.s}$ の約数`, '約数は、わりきる数のこと。絶対値とは、ちがうよ'] : null, [`$${n.s}$ の何倍か`, '倍数ではなくて、$0$ からの長さを考えよう']]),
      fig: fig(1),
    });
    b.group({
      label: '右と左の点を見つける',
      goal: '0 の右がわと左がわの、両方をさがす',
      desc: `右に $+${n.s}$、左に $-${n.s}$ がある`,
      quiz: choose(`絶対値が $${n.s}$ になる数は？`, `$+${n.s}$ と $-${n.s}$`, [[`$+${n.s}$ だけ`, '$0$ の左がわにも、同じきょりの点がないかな'], [`$-${n.s}$ だけ`, '$0$ の右がわも見てみよう'], [`$0$ と $${n.s}$`, '$0$ の絶対値は $0$ だよ']]),
    });
    b.step(ctr(`"右へ"${n.s}→#a{+${n.s}}`), { label: `右へ ${T(n.s)} 進む`, desc: `$0$ から右へ $${n.s}$ の所は、$+${n.s}$`, fig: fig(2) });
    b.step([ctr(`"右へ"${n.s}→#a{+${n.s}}`), ctr(`"左へ"${n.s}→#e{-${n.s}}`)], { label: `左へ ${T(n.s)} 進む`, desc: `$0$ から左へ $${n.s}$ の所は、$-${n.s}$。これも、きょりは $${n.s}$`, why: why('なぜ、答えが2つもあるの？', '$0$ から同じきょりの点は、**右と左に1つずつ**ある。', [{ fig: twin(4, '4'), note: 'きょりだけでは、右か左かが決まらない。だから、両方が答えになる' }], '正の数だけを答えて、負の数をわすれることが多い。'), fig: fig(3) });
    return b.done({ answer: `$+${n.s}$ と $-${n.s}$`, check: `$+${n.s}$ の絶対値は $${n.s}$、$-${n.s}$ の絶対値も $${n.s}$。両方ともあてはまる`, doneGoal: 'あてはまる数が、ぜんぶ見つかった！' });
  },
};

/* ---- 範囲に入る整数（absr・absb・betw） ---- */

/** 数直線の、ひとつながりの範囲 */
interface Seg {
  lo: Num;
  loIn: boolean;
  hi: Num;
  hiIn: boolean;
}
const intsIn = (g: Seg): number[] => {
  const out: number[] = [];
  for (let i = Math.ceil(g.lo.v - 1e-9); i <= g.hi.v + 1e-9; i++) {
    if (Math.abs(i - g.lo.v) < 1e-9 && !g.loIn) continue;
    if (Math.abs(i - g.hi.v) < 1e-9 && !g.hiIn) continue;
    out.push(i);
  }
  return out;
};
/** 長い列は「−20、−19、…、19、20」と、とちゅうを省く */
const short = (xs: readonly number[]): string[] => (xs.length > 15 ? [...xs.slice(0, 2).map(String), '…', ...xs.slice(-2).map(String)] : xs.map(String));
const listLines = (xs: readonly number[]): Line[] => {
  const s = short(xs),
    per = s.length > 8 ? Math.ceil(s.length / 2) : 8;
  const out: Line[] = [];
  for (let i = 0; i < s.length; i += per) out.push(ctr(s.slice(i, i + per).map((x) => (x === '…' ? x : cN(Number(x), x))).join('、')));
  return out;
};
const listAns = (xs: readonly number[]): string =>
  short(xs)
    .map((x) => (x === '…' ? '…' : M(x)))
    .join('、');
const inWord = (lo: boolean, inc: boolean): string => (lo ? (inc ? '以上' : 'より大きい') : inc ? '以下' : 'より小さい');

const whyEdge = (s: string): Why =>
  why(
    '「以下」と「より小さい」は、どうちがう？',
    '**以下・以上は、その数もふくむ**。**より小さい・より大きい・未満は、その数をふくまない**。',
    [
      { lines: [ctr(`${s}"以下"→≦${s}`), ctr(`${s}"より小さい"→<${s}`), ctr(`${s}"未満"→<${s}`)], note: '「未満」は「より小さい」と同じ意味' },
      { text: '図では、ふくむときは中をぬった点 ●、ふくまないときは中を白くぬいた点 ○ でかく。' },
    ],
    'さかいめの数を、入れるか入れないか。ここが、いちばんまちがえやすい。',
  );

/** 範囲の図と、整数をひろう手 */
function rangeSolve(o: { q: string; segs: Seg[]; read: { line: string; label: string; desc: string; goal: string; quiz: ReturnType<typeof choose>; why: Why } | null; ineq: string[]; ends: Num[]; /** さかいめのことば（「未満」と聞かれたときに、そのままのことばで説明する） */ w?: string; lacks: (all: number[]) => Parameters<typeof choose>[2]; start: string }): KitSolution {
  const b = steps();
  const { segs } = o;
  const all = segs.flatMap(intsIn);
  const vs = segs.flatMap((g) => [g.lo.v, g.hi.v]);
  const endName = (n: Num, id: string): { id: string; v: number; s: string } => ({ id, v: n.v, s: n.s });
  const L = new NLine(vs, { flags: segs.flatMap((g, i) => [endName(g.lo, `lo${i}`), endName(g.hi, `hi${i}`)]), rows: !o.read ? 1.6 : segs.length > 1 ? 2.7 : 1.7 });
  /* 範囲が2つに分かれるときは、近いほうのさかいめ（灰色）と、遠いほうのさかいめ（緑）を、段を分けて見せる */
  const nearV = segs.length > 1 ? Math.min(...vs.map(Math.abs)) : -1;
  /* 近いほうのさかいめが 0 にとても近いと（1.5 と 45 など）、左右の矢印の数がかさなる。足りない分だけ、左右へずらす */
  const near = (id: string, n: Num): El[] => {
    const lack = wpx(abS(n.s), 13.5) + 5 - nearV * L.unit;
    return L.arrow(id, 0, n.v, 0, abS(n.s), 'g').map((e) => (e.k === 'txt' && lack > 0 ? { ...e, dx: (e.dx ?? 0) + (Math.sign(n.v) * lack) / 2 } : e));
  };
  const dots = all.length <= 31 && L.unit > 8;
  const fig = (k: number): Scene =>
    L.scene(
      [
        ...(k >= 2 ? segs.map((g, i) => L.band(`bd${i}`, g.lo.v, g.hi.v, 'c')) : []),
        dotp('o', [0, 0], { r: k ? 4 : 5.5, hot: k === 0 }),
        ...(k === 1 ? segs.flatMap((g, i) => [g.lo, g.hi].flatMap((n, j) => (n.v ? (Math.abs(n.v) === nearV ? near(`k${i}${j}`, n) : L.arrow(`k${i}${j}`, 0, n.v, segs.length > 1 ? 1 : 0, abS(n.s), 'c')) : []))) : []),
        ...(k >= 2 ? segs.flatMap((g, i) => [...L.flag(`lo${i}`, { hollow: !g.loIn, hot: k === 2, pen: 'b' }), ...L.flag(`hi${i}`, { hollow: !g.hiIn, hot: k === 2, pen: 'b' })]) : []),
        ...(k >= 3 && dots ? all.map((v) => dotp(`i${v}`, [v, 0], { pen: v === 0 ? 'k' : penOf(v), r: 4.6, hot: true })) : []),
      ],
      k < 2 ? '範囲を考える数直線' : `${segs.map((g) => `${T(g.lo.s)} ${inWord(true, g.loIn)}、${T(g.hi.s)} ${inWord(false, g.hiIn)}`).join('と、')}の範囲をぬった数直線${k >= 3 ? `。整数は ${all.length} 個` : ''}`,
    );
  b.start(ctr(o.q), { label: '問題', desc: o.start, goal: '範囲を数直線で見る', fig: fig(0) });
  if (o.read) b.add(ctr(o.read.line), { ...o.read, fig: fig(1) });
  const e = o.ends[0],
    inc = segs[segs.length - 1].hiIn;
  const g0 = segs[segs.length - 1];
  b.add(o.ineq.map((s) => ctr(s)), {
    label: '範囲をぬる',
    goal: 'さかいめの数をふくむかどうかを決める',
    desc: `さかいめの $${g0.hi.s}$ は「${o.w ?? inWord(false, inc)}」なので、${inc ? 'ふくむ（●）' : 'ふくまない（○）'}`,
    why: whyEdge(g0.hi.s),
    quiz: choose(`$${e.s}$ は、範囲に入る？`, inc ? '入る' : '入らない', [[inc ? '入らない' : '入る', `「${o.w ?? inWord(false, inc)}」は、その数をふくむかな`]]),
    fig: fig(2),
  });
  if (!all.length) {
    b.add(ctr('"整数はない"'), { label: '整数をさがす', goal: '範囲の中の整数をさがす', desc: 'ぬった所に、整数の目もりが1つも入っていない', why: why('整数がないことも、あるの？', '整数は、1 おきにならんでいる。**範囲がせまい**と、間に1つも入らないことがある。', [{ fig: fig(2), note: 'ぬった所には、整数の目もりが入っていない' }]), quiz: choose('あてはまる整数は？', '1つもない', [['1つある', 'ぬった所に、整数の目もりはあるかな']]), fig: fig(3) });
    return b.done({ answer: 'あてはまる整数はない', check: '範囲の両どなりの整数は、どちらも範囲の外にある', doneGoal: '調べ終わった！' });
  }
  b.add(listLines(all), {
    label: '整数をひろう',
    goal: '範囲の中の整数を、ぜんぶ書き出す',
    desc: `ぬった所の整数を、左から順に書く${all.includes(0) ? '。$0$ もわすれずに' : ''}`,
    why: all.includes(0)
      ? why('$0$ も、整数に入れるの？', '**0 も整数**。整数は、負の整数・0・正の整数（自然数）を合わせたもの。', [{ fig: fig(3), note: 'ぬった所に、$0$ の目もりも入っている' }, ...(o.read ? [{ text: '$0$ の絶対値は $0$。絶対値で範囲を決めるときも、$0$ があてはまるかを確かめよう。' }] : [])], '書き出すときは、$0$ と負の整数をわすれやすい。左はしから順に書くと、もれがない。')
      : why('もれなく書くには、どうするの？', '数直線の**左はしから順に**、整数の目もりを1つずつひろう。', [{ fig: fig(3), note: '左から右へ、目もりを1つずつ見ていく' }]),
    quiz: choose('あてはまる整数は、どれ？', listAns(all), o.lacks(all)),
    fig: fig(3),
  });
  const neg = all.filter((v) => v < 0).length,
    pos = all.filter((v) => v > 0).length,
    zero = all.includes(0);
  const parts = [neg ? col3('e', neg) : null, zero ? '1' : null, pos ? col3('a', pos) : null].filter((x): x is string => !!x);
  b.add(ctr(parts.length > 1 ? `${parts.join('+')}=#c{${all.length}}"個"` : `#c{${all.length}}"個"`), {
    label: '個数を数える',
    goal: '負・0・正に分けて数える',
    desc: `${[neg ? `負の整数が ${neg} 個` : '', zero ? '$0$ が 1 個' : '', pos ? `正の整数が ${pos} 個` : ''].filter(Boolean).join('、')}`,
    quiz: zero && all.length > 1 ? choose('ぜんぶで何個？', `$${all.length}$ 個`, [[`$${all.length - 1}$ 個`, '$0$ も数えたかな'], [`$${all.length + 2}$ 個`, 'さかいめの数を、ふくむかどうかを見直そう'], [`$${Math.max(neg, pos)}$ 個`, '負の整数も、正の整数も数えよう']]) : [],
    fig: fig(3),
  });
  return b.done({ answer: `${listAns(all)}（$${all.length}$ 個）`, check: all.length > 1 ? `両はしで確かめる。$${all[0]}$ と $${all[all.length - 1]}$ は範囲に入り、その1つ外がわの $${all[0] - 1}$ と $${all[all.length - 1] + 1}$ は入らない` : `$${all[0]}$ は範囲に入り、両どなりの $${all[0] - 1}$ と $${all[0] + 1}$ は入らない`, doneGoal: 'あてはまる整数が、ぜんぶ見つかった！' });
}
const col3 = (p: 'a' | 'e', n: number): string => `#${p}{${n}}`;

interface AbsR {
  n: Num;
  inc: boolean;
  w: string;
}
const LESS: Record<string, string> = { le: '以下', lt: 'より小さい', un: '未満' };
export const absr: Sub<AbsR> = {
  kind: {
    k: 'absr',
    name: '絶対値が □ 以下の整数',
    group: G,
    sub: '以下・未満で変わる個数',
    form: '絶対値が {0} {a}整数をすべて',
    f: [{ name: '数', keys: ['frac'], ops: '.', size: 's' }],
    o: [{ name: '範囲', items: [{ v: 'le', t: '以下の' }, { v: 'lt', t: 'より小さい' }, { v: 'un', t: '未満の' }] }],
    ex: [vals('absr', [3], ['lt']), vals('absr', [4], ['le']), vals('absr', ['2.5'], ['un'])],
  },
  read(v) {
    const w = rOpt(v, 0, ['le', 'lt', 'un']),
      n = rN(v.f[0], '数', { min: 0, max: 100 });
    if (n.v === 0) throw new UserError('0 より大きい数にしてください（絶対値が 0 の整数は、0 だけです）');
    fine([n], '数');
    return { n, inc: w === 'le', w };
  },
  text: ({ n, w }) => `絶対値が ${T(n.s)} ${LESS[w]}${w === 'lt' ? '' : 'の'}整数`,
  ask: ({ n, w }) => ({ text: `絶対値が $${n.s}$ ${LESS[w]}${w === 'lt' ? '' : 'の'}整数を、すべて答えよう。また、その個数も答えよう。` }),
  start: () => 'あてはまる整数を、すべて見つける',
  make: (t) => vals('absr', [weigh<string | number>(t, [[6, t.ri(2, 7)], [3, dMx(t.ri(1, 5) + t.pick([0.5, 0.2, 0.8, 0.3]))], [1, t.pick(['[7/2]', '[5/2]', '[10/3]', '[9/4]'])]])], [t.pick(['le', 'lt', 'lt', 'un'])]),
  solve({ n, inc, w }) {
    const neg: Num = { q: qneg(n.q), v: -n.v, s: `-${n.s}` };
    const g: Seg = { lo: neg, loIn: inc, hi: n, hiIn: inc };
    const lt = inc ? '≦' : '<';
    return rangeSolve({
      q: `"絶対値が"${n.s}"${LESS[w]}"`,
      start: '絶対値は、$0$ からのきょり',
      segs: [g],
      ends: [n],
      read: {
        line: `"0からのきょりが"${n.s}"${LESS[w]}"`,
        label: 'きょりに読みかえる',
        goal: '「絶対値」を「0 からのきょり」と読む',
        desc: `$0$ の左がわにも右がわにも、$${n.s}$ のきょりまで広がる`,
        why: why('なぜ、負の数も入るの？', '絶対値は、$0$ からのきょり。**左がわの数も、近ければ絶対値は小さい**。', [{ fig: twin(2, '2'), note: '$-2$ の絶対値は $2$。$+2$ と同じだけ、$0$ に近い' }], '正の数だけをさがすと、左がわの整数をわすれてしまう。'),
        quiz: choose('どんな数をさがせばいい？', `$0$ から左右に $${n.s}$ までの所にある数`, [[`$${n.s}$ ${w === 'lt' ? 'より小さい' : LESS[w] + 'の'}数ぜんぶ`, `$-100$ は $${n.s}$ より小さいけれど、絶対値は $100$ だよ`], [`$0$ から $${n.s}$ までの、正の数だけ`, '負の数にも、絶対値があるよ']]),
      },
      w: LESS[w],
      ineq: [`-${n.s}${lt}"整数"${lt}${n.s}`],
      lacks: (all) => {
        const mx = Math.floor(n.v);
        const other = intsIn({ ...g, loIn: !inc, hiIn: !inc });
        return [n.q.d === 1 ? [listAns(other), `「${LESS[w]}」は、$${n.s}$ をふくむかな`] : [listAns([-mx - 1, ...all, mx + 1]), `$${mx + 1}$ の絶対値は、$${n.s}$ より大きいよ`], [listAns(all.filter((v) => v > 0)) || '$1$', '$0$ の左がわにも、あてはまる数があるよ'], all.length > 1 ? [listAns(all.filter((v) => v !== 0)), '$0$ の絶対値は、いくつかな'] : null];
      },
    });
  },
};

interface AbsB {
  a: Num;
  b: Num;
  ai: boolean;
  bi: boolean;
}
export const absb: Sub<AbsB> = {
  kind: {
    k: 'absb',
    name: '絶対値が □ から □ まで',
    group: G,
    sub: '上と下のさかいめがある整数',
    form: '絶対値が {0} {a}、\n{1} {b}整数をすべて',
    f: [{ name: '小さいほうの数', keys: ['frac'], ops: '.', size: 's' }, { name: '大きいほうの数', keys: ['frac'], ops: '.', size: 's' }],
    o: [
      { name: '下のさかいめ', items: [{ v: 'gt', t: 'より大きく' }, { v: 'ge', t: '以上' }] },
      { name: '上のさかいめ', items: [{ v: 'lt', t: 'より小さい' }, { v: 'le', t: '以下の' }] },
    ],
    ex: [vals('absb', [2, 5], ['gt', 'lt']), vals('absb', [2, 5], ['ge', 'le']), vals('absb', ['1.5', '4.5'], ['gt', 'lt'])],
  },
  read(v) {
    const a = rN(v.f[0], '小さいほうの数', { min: 0, max: 60 }),
      b = rN(v.f[1], '大きいほうの数', { min: 0, max: 60 });
    fine([a, b], '数');
    if (a.v === 0) throw new UserError('小さいほうの数は、0 より大きい数にしてください（0 からなら「絶対値が □ 以下の整数」の型を使います）');
    if (a.v >= b.v) throw new UserError('あとの数を、はじめの数より大きくしてください');
    return { a, b, ai: rOpt(v, 0, ['gt', 'ge']) === 'ge', bi: rOpt(v, 1, ['lt', 'le']) === 'le' };
  },
  text: ({ a, b, ai, bi }) => `絶対値が ${T(a.s)} ${ai ? '以上' : 'より大きく'}、${T(b.s)} ${bi ? '以下の' : 'より小さい'}整数`,
  ask: ({ a, b, ai, bi }) => ({ text: `絶対値が $${a.s}$ ${ai ? '以上' : 'より大きく'}、$${b.s}$ ${bi ? '以下の' : 'より小さい'}整数を、すべて答えよう。` }),
  start: () => 'あてはまる整数を、すべて見つける',
  make: (t) => {
    const a = t.ri(1, 4),
      half = t.chance(0.25);
    return vals('absb', [half ? dMx(a + 0.5) : a, half ? dMx(a + t.ri(2, 4) + 0.5) : a + t.ri(2, 4)], [t.pick(['gt', 'ge']), t.pick(['lt', 'le'])]);
  },
  solve({ a, b: c, ai, bi }) {
    const neg = (n: Num): Num => ({ q: qneg(n.q), v: -n.v, s: `-${n.s}` });
    const segs: Seg[] = [
      { lo: neg(c), loIn: bi, hi: neg(a), hiIn: ai },
      { lo: a, loIn: ai, hi: c, hiIn: bi },
    ];
    const l1 = ai ? '≦' : '<',
      l2 = bi ? '≦' : '<';
    return rangeSolve({
      q: `"絶対値が"${a.s}"${ai ? '以上' : 'より大きく'}"、${c.s}"${bi ? '以下' : 'より小さい'}"`,
      start: '絶対値は、$0$ からのきょり',
      segs,
      ends: [c],
      read: {
        line: `${a.s}${l1}"0からのきょり"${l2}${c.s}`,
        label: 'きょりに読みかえる',
        goal: '「絶対値」を「0 からのきょり」と読む',
        desc: `$0$ に近すぎる所（きょりが $${a.s}$ ${ai ? 'より小さい所' : '以下の所'}）は、入らない`,
        why: why('なぜ、範囲が2つに分かれるの？', '$0$ からのきょりで決めた範囲は、**右と左に1つずつ**できる。', [{ fig: twin(3, '3'), note: 'きょりが $3$ の数は、$-3$ と $+3$ の2つ。どのきょりでも、左右に1つずつある' }]),
        quiz: choose('数直線のどのあたりを、さがせばいい？', '$0$ の右がわと左がわの、両方', [['$0$ の右がわだけ', '負の数の絶対値も考えよう'], ['$0$ のまわりぜんぶ', `$0$ に近すぎる数は、絶対値が $${a.s}$ に足りないよ`]]),
      },
      ineq: [`-${c.s}${l2}"整数"${l1}-${a.s}`, `${a.s}${l1}"整数"${l2}${c.s}`],
      lacks: (all) => {
        const sw = segs.map((g) => ({ ...g, loIn: !g.loIn, hiIn: !g.hiIn })).flatMap(intsIn);
        return [[listAns(all.filter((v) => v > 0)), '$0$ の左がわにも、あてはまる数があるよ'], sw.length ? [listAns(sw), 'さかいめの数を、ふくむかどうかを見直そう'] : null, [listAns(intsIn({ ...segs[0], hi: segs[1].hi, hiIn: segs[1].hiIn })), `$0$ に近い数の絶対値は、$${a.s}$ とくらべてどうかな`]];
      },
    });
  },
};

export const betw: Sub<AbsB> = {
  kind: {
    k: 'betw',
    name: '2つの数の間の整数',
    group: G,
    sub: '「−3.5 より大きく 2 以下」など',
    form: '{0} {a}、{1} {b}整数をすべて',
    f: [{ name: '小さいほうの数', keys: ['frac'], ops: '-.', size: 's' }, { name: '大きいほうの数', keys: ['frac'], ops: '-.', size: 's' }],
    o: absb.kind.o,
    ex: [vals('betw', ['-3.5', 2], ['gt', 'le']), vals('betw', [-4, 1], ['gt', 'lt']), vals('betw', ['-[7/3]', '[5/2]'], ['ge', 'le'])],
  },
  read(v) {
    const a = rN(v.f[0], '小さいほうの数', { min: -100, max: 100 }),
      b = rN(v.f[1], '大きいほうの数', { min: -100, max: 100 });
    fine([a, b], '数');
    if (a.v >= b.v) throw new UserError('あとの数を、はじめの数より大きくしてください');
    return { a, b, ai: rOpt(v, 0, ['gt', 'ge']) === 'ge', bi: rOpt(v, 1, ['lt', 'le']) === 'le' };
  },
  text: ({ a, b, ai, bi }) => `${T(a.s)} ${ai ? '以上' : 'より大きく'}、${T(b.s)} ${bi ? '以下の' : 'より小さい'}整数`,
  ask: ({ a, b, ai, bi }) => ({ text: `$${a.s}$ ${ai ? '以上' : 'より大きく'}、$${b.s}$ ${bi ? '以下の' : 'より小さい'}整数を、すべて答えよう。` }),
  start: () => 'あてはまる整数を、すべて見つける',
  make: (t) => {
    const lo = t.pick<string | number>([-t.ri(2, 5), '-2.5', '-3.5', '-1.5', '-4.2', '-[7/3]', '-[5/2]', '-[10/3]']),
      hi = t.pick<string | number>([t.ri(0, 4), '1.5', '2.5', '0.8', '3.2', '[5/3]', '[7/2]', -1]);
    return vals('betw', [lo, hi], [t.pick(['gt', 'ge']), t.pick(['lt', 'le'])]);
  },
  solve({ a, b: c, ai, bi }) {
    const g: Seg = { lo: a, loIn: ai, hi: c, hiIn: bi };
    const e = c.q.d === 1 || a.q.d !== 1 ? { n: c, inc: bi } : { n: a, inc: ai };
    const sol = rangeSolve({
      q: `${a.s}"${ai ? '以上' : 'より大きく'}"、${c.s}"${bi ? '以下' : 'より小さい'}"`,
      start: `数直線の、$${a.s}$ から $${c.s}$ までを考える`,
      segs: [g],
      ends: [c],
      read: null,
      ineq: [`${a.s}${ai ? '≦' : '<'}"整数"${bi ? '≦' : '<'}${c.s}`],
      lacks: (all) => {
        const lo = Math.floor(a.v),
          less = a.q.d === 1 ? (ai ? all.filter((v) => v !== a.v) : [a.v, ...all]) : [lo, ...all];
        return [less.length ? [listAns(less), `$${a.q.d === 1 ? a.s : lo}$ は、範囲に入るかな`] : null, all.includes(0) && all.length > 1 ? [listAns(all.filter((v) => v !== 0)), '$0$ も整数だよ'] : null, all.some((v) => v < 0) && all.some((v) => v >= 0) ? [listAns(all.filter((v) => v >= 0)), '負の整数も、整数だよ'] : null, [listAns([...all, (all[all.length - 1] ?? 0) + 1]), '範囲の右はしを、もう一度見てみよう']];
      },
    });
    /* さかいめの数の問いは、整数のほうで聞くと分かりやすい */
    if (e.n !== c) sol.G[1].quiz = choose(`$${a.s}$ は、範囲に入る？`, ai ? '入る' : '入らない', [[ai ? '入らない' : '入る', `「${inWord(true, ai)}」は、その数をふくむかな`]]);
    return sol;
  },
};

/* ---- comp：大小をくらべてならべる ---- */

type Ord = 'sm' | 'bg' | 'ab';
interface Comp {
  ns: Num[];
  ord: Ord;
}
const hasFrac = (ns: readonly Num[]): boolean => ns.some((n) => n.s.includes('['));
function randNums(t: Tools, n: number, lv: number): (string | number)[] {
  return until(() => {
    const xs: (string | number)[] = [-t.ri(1, 9), t.pick([-t.ri(1, 9), 0, t.ri(1, 6)])];
    while (xs.length < n) xs.push(weigh<string | number>(t, [[4, t.ri(-9, 7)], [lv > 1 ? 3 : 1, dMx(t.nz(-59, 39) / 10)], [lv > 1 ? 1.4 : 0, t.pick(['-[1/2]', '-[3/2]', '-[2/3]', '-[5/4]', '[3/4]', '-[7/2]', '[1/3]'])]]));
    const ns = rNs(vals('comp', [csv(xs)], ['sm']).f[0], '数');
    const neg = ns.filter((x) => x.v < 0);
    if (new Set(ns.map((x) => x.v)).size < n || neg.length < 2) return null;
    if (ns.filter((x) => x.s.includes('[')).length > 2) return null;
    return t.shuffle(xs);
  });
}
export const comp: Sub<Comp> = {
  kind: {
    k: 'comp',
    name: '数の大小をくらべる',
    group: G,
    sub: '不等号で表す・順にならべる',
    form: '次の数を、{a}順にならべる\n{0}',
    f: [{ name: '数', keys: ['frac', ','], ops: '+-.', size: 'full' }],
    o: [{ name: 'ならべ方', items: [{ v: 'sm', t: '小さい' }, { v: 'bg', t: '大きい' }, { v: 'ab', t: '絶対値の小さい' }] }],
    ex: [vals('comp', ['-5,-2'], ['sm']), vals('comp', ['3,-4,0,-1.5'], ['sm']), vals('comp', ['-[2/3],-0.5,-[3/4]'], ['bg']), vals('comp', ['-7,3,-1,5'], ['ab'])],
    note: '数は「,」で区切って、2個から6個まで',
  },
  read(v) {
    const ns = rNs(v.f[0], '数', { least: 2, most: 6, min: -10000, max: 10000 });
    fine(ns, '数');
    if (ns.some((n) => qdecPlaces(n.q) < 0) && ns.reduce((s, n) => lcm(s, n.q.d), 1) > 1000) throw new UserError('分母がばらばらで、通分すると大きくなりすぎます。もう少しかんたんな分数にしてください');
    const ord = rOpt(v, 0, ['sm', 'bg', 'ab']);
    if (ord === 'ab' && ns.length > 5) throw new UserError('絶対値でならべるときは、5個までにしてください');
    return { ns, ord };
  },
  text: ({ ns, ord }) => clip(ns.length === 2 && ord !== 'ab' ? `${T(ns[0].s)} と ${T(ns[1].s)} の大小` : `${ord === 'sm' ? '小さい順' : ord === 'bg' ? '大きい順' : '絶対値の小さい順'}：${ns.map((n) => T(n.s)).join('、')}`),
  ask: ({ ns, ord }) => ({ text: ord === 'ab' ? '次の数を、絶対値の小さい順にならべよう。' : ns.length === 2 ? '次の2つの数の大小を、不等号を使って表そう。' : `次の数を${ord === 'sm' ? '小さい' : '大きい'}順にならべて、不等号を使って表そう。`, lines: [ctr(ns.map((n) => n.s).join('、'))] }),
  start: ({ ord }) => (ord === 'ab' ? '0 からのきょりが近い順にならべる' : '数直線で、右にあるほど大きい'),
  make: (t, lv) => vals('comp', [csv(randNums(t, t.pick([2, 3, 3, 4, 4]), lv))], [weigh(t, [[6, 'sm'], [1.6, 'bg'], [2, 'ab']])]),
  solve({ ns, ord }) {
    const b = steps();
    const byV = [...ns.keys()].sort((x, y) => ns[x].v - ns[y].v);
    const neg = byV.filter((i) => ns[i].v < 0),
      pos = byV.filter((i) => ns[i].v > 0),
      zero = ns.some((n) => n.v === 0);
    const C = (n: Num): string => cN(n.v, n.s);
    const small = Math.max(...ns.map((n) => Math.abs(n.v))) <= 2.2;
    const LO = { flags: ns.map((n, i) => ({ id: `p${i}`, v: n.v, s: n.s })), least: small ? 2.4 : 8, ...(small ? { major: 1, minor: 0.5 } : {}) };
    const L = new NLine(ns.map((n) => n.v), { ...LO, ...(neg.length > 1 ? { rows: neg.length + 0.5, pad: 34 } : {}) });
    const fig = (show: readonly number[], hot: readonly number[], bands: boolean): Scene =>
      L.scene([...(bands ? [L.band('bm', 0, L.min, 'e', 0.3), L.band('bp', 0, L.max, 'a', 0.3)] : []), ...(ns.some((n) => n.v === 0) && show.length ? [] : [dotp('o', [0, 0], { r: 4 })]), ...ns.flatMap((_, i) => (show.includes(i) ? L.flag(`p${i}`, { hot: hot.includes(i), ...(hot.length && !hot.includes(i) ? { o: 0.35 } : {}) }) : []))], show.length ? `数直線の上の ${show.map((i) => T(ns[i].s)).join('、')} の点` : '目もりのついた数直線');
    /** 負の数の絶対値（0 からのきょり）を、矢印の長さでくらべる。遠いものほど上の段 */
    const figAbs = (): Scene =>
      L.scene([L.band('bm', 0, L.min, 'e', 0.3), dotp('o', [0, 0], { r: 4 }), ...neg.flatMap((i, k): El[] => {
        const n = ns[i],
          r = neg.length - 1 - k;
        return [dotp(`p${i}`, [n.v, 0], { pen: 'e', r: 6 }), ...absArrow(L, `ar${i}`, n.v, r, abS(hasFrac(ns) ? same(n) : n.s), k ? 'd' : 'c'), txt(`p${i}-n`, [n.v, r + 0.9], n.s, { pen: 'e', size: 15, bold: true, anchor: 'r', dx: -8 })];
      })], `0 からの矢印。長い順に上から ${neg.map((i) => T(ns[i].s)).join('、')}`);
    /* 分数がまじるとき、くらべやすい形に直す */
    const allDec = ns.every((n) => qdecPlaces(n.q) >= 0);
    const den = ns.reduce((s, n) => lcm(s, n.q.d), 1);
    const same = (n: Num): string => (allDec ? dMx(n.q) : `${n.q.n < 0 ? '-' : ''}[${Math.abs(n.q.n) * (den / n.q.d)}/${den}]`);
    const conv = (): void => {
      const ts = ns.filter((n) => (allDec ? n.s.includes('[') : n.v !== 0)).filter((n) => same(n) !== n.s);
      if (!hasFrac(ns) || !ts.length) return;
      const lines: Line[] = [];
      const per = allDec ? 3 : 2;
      for (let i = 0; i < ts.length; i += per) lines.push(ctr(ts.slice(i, i + per).map((n) => `${n.s}=${cN(n.v, same(n))}`).join('、')));
      b.add(lines, {
        label: allDec ? '小数にそろえる' : '通分する',
        goal: 'くらべやすいように、同じ形にそろえる',
        desc: allDec ? '分数を小数に直すと、大きさをくらべやすい' : `分母を ${den} にそろえると、分子でくらべられる`,
        why: why(allDec ? 'なぜ、小数に直すの？' : 'なぜ、分母をそろえるの？', allDec ? '分数と小数がまじっていると、大きさが見くらべにくい。**同じ形にそろえる**と、すぐ分かる。' : '分母が同じなら、**分子の大きさだけ**で、大小が分かる。', [{ lines: ctr(ts.slice(0, 1).map((n) => (allDec ? `${abS(n.s)}=${Math.abs(n.q.n)}÷${n.q.d}=${abS(same(n))}` : `${abS(n.s)}=[${Math.abs(n.q.n)}×${den / n.q.d}/${n.q.d}×${den / n.q.d}]=${abS(same(n))}`))[0]) }], '符号は、そのまま残す。'),
        fig: ord === 'ab' ? undefined : fig([], [], false),
      });
    };
    if (ord === 'ab') return compAbs(b, ns, conv, same);
    const sgn = ord === 'sm' ? '<' : '>';
    const order = ord === 'sm' ? byV : [...byV].reverse();
    const join = (ix: readonly number[], g: string): string => ix.map((i, k) => (k ? (ns[i].v === ns[ix[k - 1]].v ? '=' : g) : '') + ns[i].s).join('');
    const joinC = (ix: readonly number[], g: string): string => ix.map((i, k) => (k ? (ns[i].v === ns[ix[k - 1]].v ? '=' : g) : '') + C(ns[i])).join('');
    b.start(ctr(ns.map((n) => n.s).join('、')), { label: '問題', desc: '数直線では、**右にあるほど大きく、左にあるほど小さい**', goal: '符号を見て、数を分ける', fig: fig([], [], false) });
    if (neg.length && neg.length < ns.length) {
      const rel = [neg.length ? '#e{"負の数"}' : '', zero ? '0' : '', pos.length ? '#a{"正の数"}' : ''].filter(Boolean).join('<');
      b.add([ctr(ns.map(C).join('、')), ctr(rel)], {
        label: '符号で分ける',
        goal: '負の数・0・正の数に分ける',
        desc: '#e{負の数}は $0$ より小さく、#a{正の数}は $0$ より大きい',
        why: why('なぜ、符号だけで大小が分かるの？', '負の数は $0$ の左、正の数は $0$ の右。**負の数は、どんな正の数よりも左**にある。', [{ lines: ctr('-100<0<1'), note: '$100$ は大きいけれど、$-100$ は $0$ よりずっと左。いちばん小さい' }], '「$0$ がいちばん小さい」と思わないように。$0$ より小さい数が、負の数だよ。'),
        fig: fig([], [], true),
      });
    }
    conv();
    if (neg.length > 1) {
      const far = neg[0],
        nr = neg[neg.length - 1];
      const absOrder = [...neg].reverse();
      const aS = (i: number): string => abS(hasFrac(ns) ? same(ns[i]) : ns[i].s);
      b.group({
        label: '負の数どうしをくらべる',
        goal: '負の数は、絶対値で大小をくらべる',
        desc: '負の数は、絶対値が大きいほど小さい（左にある）',
        quiz: choose(`$${ns[far].s}$ と $${ns[nr].s}$ では、どちらが小さい？`, M(ns[far].s), ns[far].v === ns[nr].v ? [[M(ns[nr].s), '同じ大きさだよ']] : [[M(ns[nr].s), '数直線では、どちらが左にあるかな'], ['同じ', '$0$ からのきょりを、くらべてみよう']]),
      });
      b.step(ctr(absOrder.map((i, k) => (k ? (ns[i].v === ns[absOrder[k - 1]].v ? '=' : '<') : '') + aS(i)).join('')), { label: '絶対値をくらべる', desc: `$0$ からの矢印の長さが絶対値。いちばん長いのは $${ns[far].s}$`, fig: figAbs() });
      b.step(ctr(joinC(neg, '<')), { label: '負の数では逆になる', desc: `絶対値が大きい $${ns[far].s}$ ほど、$0$ から左へ遠い。だから小さい`, why: WHY_NEG, fig: fig(neg, neg, false) });
    }
    if (pos.length > 1) {
      b.add(ctr(joinC(pos, '<')), {
        label: '正の数どうしをくらべる',
        goal: '正の数は、絶対値が大きいほど大きい',
        desc: '正の数は、これまでどおりにくらべる',
        why: why('正の数は、なぜそのままでいいの？', '正の数は、絶対値が大きいほど、**0 から右へ遠い**。だから大きい。', [{ text: '負の数は左へ、正の数は右へ遠ざかる。同じ「遠い」でも、向きが反対だから、大小も反対になる。' }]),
        fig: fig([...neg, ...pos], pos, false),
      });
    }
    const bad = [...neg].reverse().concat(byV.filter((i) => ns[i].v >= 0));
    const ng: Parameters<typeof choose>[2] = [
      neg.length > 1 ? [M(join(ord === 'sm' ? bad : [...bad].reverse(), sgn)), '負の数どうしの大小は、絶対値と逆になるよ'] : null,
      ns.length === 2 ? [M(join(order, sgn === '<' ? '>' : '<')), '不等号は、大きいほうに口をひらくよ'] : null,
      ns.length === 3 && new Set(ns.map((n) => n.v)).size === 3 ? [M(`${ns[byV[1]].s}<${ns[byV[2]].s}>${ns[byV[0]].s}`), '不等号の向きがまざると、はしとはしの大小が分からないよ。向きをそろえよう'] : null,
      [M(join([...order].reverse(), sgn)), `${ord === 'sm' ? '小さい' : '大きい'}順かどうかを、数直線で確かめよう`],
      [M(join(ord === 'sm' ? [...byV].sort((x, y) => Math.abs(ns[x].v) - Math.abs(ns[y].v)) : [...byV].sort((x, y) => Math.abs(ns[y].v) - Math.abs(ns[x].v)), sgn)), '符号も見て、くらべよう'],
    ];
    const uniq = new Set(ns.map((n) => n.v)).size === ns.length;
    b.add(ctr(joinC(order, sgn)), {
      label: ns.length === 2 ? '不等号で表す' : '順にならべる',
      goal: '数直線のならび方のとおりに書く',
      desc: ord === 'sm' ? '数直線の左から順に書いて、$<$ でつなぐ' : '数直線の右から順に書いて、$>$ でつなぐ',
      why: why('不等号は、どちらに開くの？', '**大きいほうに口が開く**。$<$ は「左が小さく、右が大きい」。', [{ lines: [ctr(join(byV, '<')), ctr(join([...byV].reverse(), '>'))], note: 'どちらの書き方でも、口は大きいほうに開いている' }], ns.length > 2 ? '3つ以上の数をならべるときは、不等号の向きを**そろえて**書く。' : '読み方は、$<$ が「小なり」、$>$ が「大なり」。'),
      quiz: uniq ? choose('大小を正しく表しているのは、どれ？', M(join(order, sgn)), ng) : choose('大小の表し方で、正しいのは？', M(join(order, sgn)), [[M(join([...order].reverse(), sgn)), '数直線で、右にあるのはどちらかな'], [M(join(order, '=')), 'ぜんぶが同じ大きさかな']]),
      fig: fig([...ns.keys()], [], false),
    });
    if (!b.asked) b.ask(choose('いちばん小さいのは？', M(ns[byV[0]].s), [[M(ns[byV[byV.length - 1]].s), '数直線の左を見よう'], ['決まらない', '数直線にとってみよう']]));
    return b.done({ answer: M(join(order, sgn)), check: `数直線にとると、${ord === 'sm' ? '左から' : '右から'}順に ${listT(order.map((i) => ns[i].s))} とならんでいる`, doneGoal: '大小がくらべられた！' });
  },
};
/** 0 からの矢印と、その長さ（絶対値）。矢印が短くて上に書けないときは、0 をはさんだ反対がわに書く */
function absArrow(L: NLine, id: string, v: number, row: number, s: string, pen: Pen): El[] {
  if (L.unit * Math.abs(v) > Math.max(28, 24 + 7 * (s.includes('[') ? 2 : s.length))) return L.arrow(id, 0, v, row, s, pen);
  return [...L.arrow(id, 0, v, row, '', pen), txt(`${id}-s`, [0, row + 0.9], s, { pen, size: 13.5, bold: true, dx: v < 0 ? 8 : -8, anchor: v < 0 ? 'l' : 'r' })];
}

function compAbs(b: ReturnType<typeof steps>, ns: Num[], conv: () => void, same: (n: Num) => string): KitSolution {
  const L = new NLine(ns.map((n) => n.v), { rows: ns.length + 0.5, tall: hasFrac(ns), pad: 34 });
  const order = [...ns.keys()].sort((x, y) => Math.abs(ns[x].v) - Math.abs(ns[y].v));
  /* 同じ矢印が、段を入れかわって、短い順にならぶ */
  const fig = (rowOf: readonly number[], arrows: boolean, sorted: boolean, names = true): Scene =>
    L.scene(
      [
        dotp('o', [0, 0], { r: 5 }),
        ...ns.flatMap((n, i): (El | null)[] => {
          const r = ns.length - 1 - rowOf.indexOf(i),
            left = n.v < 0;
          if (!arrows) return [dotp(`d${i}`, [n.v, 0], { pen: penOf(n.v), r: 5 })];
          return [dotp(`d${i}`, [n.v, 0], { pen: penOf(n.v), r: 5 }), ...(n.v ? absArrow(L, `a${i}`, n.v, r, abS(n.s), sorted ? 'c' : 'd') : [dotp(`a${i}`, [0, r + 0.9], { pen: 'c', r: 4 })]), ...(names ? [txt(`n${i}`, [n.v, r + 0.9], n.s, { pen: penOf(n.v), size: 14.5, bold: true, anchor: left ? 'r' : 'l', dx: left ? -7 : 7 })] : [])];
        }),
      ],
      arrows ? `0 からの矢印。${sorted ? '短い順に上から' : '上から'} ${rowOf.map((i) => T(names ? ns[i].s : abS(ns[i].s))).join('、')}` : '数直線の上の点',
    );
  const id = [...ns.keys()];
  b.start(ctr(ns.map((n) => cN(n.v, n.s)).join('、')), { label: '問題', desc: '絶対値は、$0$ からのきょり。きょりの短い順にならべる', goal: '符号をとって、きょりだけを見る', fig: fig(id, false, false) });
  b.add(ctr(ns.map((n) => `#c{${abS(n.s)}}`).join('、')), { label: '絶対値を求める', goal: '0 からのきょりを、1つずつ出す', desc: `それぞれの絶対値は、${listT(ns.map((n) => abS(n.s)))}`, why: whyNoMinus(ns.find((n) => n.v < 0)?.s ?? ns[0].s), fig: fig(id, true, false) });
  conv();
  const byV = [...id].sort((x, y) => ns[x].v - ns[y].v);
  const tie = order.some((i, k) => k > 0 && Math.abs(ns[i].v) === Math.abs(ns[order[k - 1]].v));
  b.add(ctr(order.map((i, k) => (k ? (Math.abs(ns[i].v) === Math.abs(ns[order[k - 1]].v) ? '=' : '<') : '') + abS(hasFrac(ns) ? same(ns[i]) : ns[i].s)).join('')), { label: '絶対値をくらべる', goal: '矢印の長さをくらべる', desc: '矢印の短い順にならべかえる', why: why('符号は、見なくていいの？', '「絶対値の小さい順」は、**0 に近い順**。右がわでも左がわでも、近いほうが先になる。', [{ text: 'もとの数の大小（数直線の右・左）とは、ちがうならび方になる。問題文の「絶対値の」を見落とさないようにしよう。' }]), quiz: choose('矢印がいちばん短いのは、どの数？', M(ns[order[0]].s), [byV, [...order].reverse()].map((ix, j): [string, string] | null => (Math.abs(ns[ix[0]].v) === Math.abs(ns[order[0]].v) ? null : [M(ns[ix[0]].s), j ? '$0$ から、いちばん遠い数だよ' : 'いちばん小さい数と、矢印がいちばん短い数は、ちがうよ']))), fig: fig(order, true, true, false) });
  const list = (ix: readonly number[]): string => listT(ix.map((i) => ns[i].s));
  /** 同じきょりの数は、どちらが先でも正しい。まちがいの選択肢に入れないように見分ける */
  const okOrder = (ix: readonly number[]): boolean => ix.every((i, k) => !k || Math.abs(ns[ix[k - 1]].v) <= Math.abs(ns[i].v));
  b.add(ctr(order.map((i) => cN(ns[i].v, ns[i].s)).join('、')), {
    label: 'もとの数にもどす',
    goal: '符号をもどして、答えを書く',
    desc: '絶対値の順のまま、もとの数を書く。符号をわすれずに',
    why: why('なぜ、もとの数にもどすの？', '聞かれているのは「**もとの数**を、絶対値の順に」だから。', [{ lines: ctr([...order].sort((i, j) => ns[i].v - ns[j].v).map((i) => `${abS(ns[i].s)}→${ns[i].s}`).slice(0, 2).join('、')), note: '絶対値のままで答えると、どの数だったのかが分からなくなる' }]),
    quiz: choose('絶対値の小さい順は、どれ？', list(order), [okOrder(byV) ? null : [list(byV), 'それは、数の小さい順だよ。いまは $0$ からのきょりでくらべよう'], [listT(order.map((i) => abS(ns[i].s))), 'もとの数を答えよう。符号はあったかな'], okOrder([...order].reverse()) ? null : [list([...order].reverse()), '$0$ に近い数が、先だよ']]),
    fig: fig(order, true, true),
  });
  if (!b.asked) b.ask(choose('絶対値が $0$ からのきょりなのは、本当？', '本当', [['ちがう', '数直線で、絶対値の意味を思い出そう']]));
  return b.done({ answer: list(order), check: `$0$ からのきょりは、順に ${listT(order.map((i) => abS(ns[i].s)))}。だんだん長くなっている${tie ? '（同じきょりのものは、順番が入れかわってもよい）' : ''}`, doneGoal: '絶対値の順にならべられた！' });
}

/* ---- dist：2点のきょり・まん中の数 ---- */

interface Dist {
  a: Num;
  b: Num;
  mid: boolean;
}
export const dist: Sub<Dist> = {
  kind: {
    k: 'dist',
    name: '2点のきょり・まん中',
    group: G,
    sub: '数直線の2つの点から',
    form: '数直線の上の、\n{0} と {1} の {a}',
    f: [{ name: '1つめの数', keys: ['frac'], ops: '-.', size: 's' }, { name: '2つめの数', keys: ['frac'], ops: '-.', size: 's' }],
    o: [{ name: '求めるもの', items: [{ v: 'dist', t: '間のきょり' }, { v: 'mid', t: 'ちょうどまん中の数' }] }],
    ex: [vals('dist', [-3, 5], ['dist']), vals('dist', [-7, 3], ['mid']), vals('dist', [-8, -3], ['dist']), vals('dist', ['-2.5', 4], ['mid'])],
  },
  read(v) {
    const a = rN(v.f[0], '1つめの数', { min: -1000, max: 1000 }),
      b = rN(v.f[1], '2つめの数', { min: -1000, max: 1000 });
    fine([a, b], '数', 20);
    if (a.v === b.v) throw new UserError('2つの点が重なっています。ちがう数にしてください');
    return { a, b, mid: rOpt(v, 0, ['dist', 'mid']) === 'mid' };
  },
  text: ({ a, b, mid }) => `${T(a.s)} と ${T(b.s)} の${mid ? 'まん中の数' : '間のきょり'}`,
  ask: ({ a, b, mid }) => ({ text: `数直線の上に、$${a.s}$ を表す点と $${b.s}$ を表す点がある。${mid ? 'この2つの点の、ちょうどまん中の点が表す数を求めよう。' : 'この2つの点の間のきょりを求めよう。'}` }),
  start: ({ mid }) => (mid ? '2点のまん中の数を求める' : '2点の間のきょりを求める'),
  make: (t) => {
    const mid = t.chance(0.5);
    return until(() => {
      const a = t.nz(-11, 4),
        b = t.ri(a + 3, 11);
      if (mid && (b - a) % 2 && !t.chance(0.15)) return null;
      return (a < 0 || t.chance(0.1)) && vals('dist', t.chance(0.5) ? [a, b] : [b, a], [mid ? 'mid' : 'dist']);
    });
  },
  solve({ a: x, b: y, mid }) {
    const b = steps();
    const [lo, hi] = x.v < y.v ? [x, y] : [y, x];
    const frac = hasFrac([x, y]);
    const S = (n: Num): string => (frac ? nMx(n.q) : n.s);
    const d = numOf(qsub(hi.q, lo.q)),
      h = numOf(qdiv(d.q, Q(2))),
      m = numOf(qadd(lo.q, h.q));
    const cross = lo.v < 0 && hi.v > 0;
    const L = new NLine([lo.v, hi.v], { flags: [{ id: 'l', v: lo.v, s: lo.s }, { id: 'h', v: hi.v, s: hi.s }], rows: 2.6, below: frac ? 62 : 46, tall: frac });
    const lab = (w: number, s: string): string => (L.unit * w > 22 ? s : '');
    const fig = (k: number): Scene => {
      const els: (El | null)[] = [dotp('o', [0, 0], { r: 4 })];
      if (k === 1) {
        if (cross) els.push(...L.arrow('a1', 0, lo.v, 0, lab(-lo.v, abS(lo.s)), 'e'), ...L.arrow('a2', 0, hi.v, 0, lab(hi.v, abS(hi.s)), 'a'));
        else {
          const [n, f] = Math.abs(lo.v) < Math.abs(hi.v) ? [lo, hi] : [hi, lo];
          els.push(...(f.v ? L.arrow('a1', 0, f.v, 1, abS(f.s), 'd') : []), ...(n.v ? L.arrow('a2', 0, n.v, 0, lab(Math.abs(n.v), abS(n.s)), 'g') : []));
        }
      }
      if (k >= 2) els.push(seg('w', [lo.v, 0.9], [hi.v, 0.9], { pen: 'c', w: 3, ends: '<>', hot: k === 2 }), k === 2 ? txt('wt', [(lo.v + hi.v) / 2, 0.9], S(d), { pen: 'c', dy: frac ? -20 : -11, size: 15, bold: true }) : null);
      if (k >= 3) els.push(seg('h1', [lo.v, 0], [m.v, 0], { pen: 'b', w: 5, tick: 1, o: 0.8 }), seg('h2', [m.v, 0], [hi.v, 0], { pen: 'b', w: 5, tick: 1, o: 0.8 }), k >= 4 ? dotp('m', [m.v, 0], { pen: 'c', r: 7, hot: true }) : null);
      if (k === 3) els.push(txt('ht', [(lo.v + m.v) / 2, 0.9], S(h), { pen: 'b', dy: frac ? -20 : -11, size: 14, bold: true }), txt('ht2', [(hi.v + m.v) / 2, 0.9], S(h), { pen: 'b', dy: frac ? -20 : -11, size: 14, bold: true }));
      if (k === 4) els.push(L.under('ans', m.v, S(m), 'c'));
      els.push(dotp('l', [lo.v, 0], { pen: penOf(lo.v), r: 6 }), dotp('h', [hi.v, 0], { pen: penOf(hi.v), r: 6 }));
      if (k !== 4 || Math.abs(L.px(m.v) - L.px(lo.v)) > 34) els.push(L.under('ln', lo.v, lo.s, penOf(lo.v)), L.under('hn', hi.v, hi.s, penOf(hi.v)));
      return L.scene(els, `数直線の上の ${T(lo.s)} と ${T(hi.s)}${k >= 2 ? `。間は ${T(S(d))}` : ''}${k >= 4 ? `、まん中は ${T(S(m))}` : ''}`);
    };
    b.start(ctr(`${x.s}"と"${y.s}`), { label: '問題', desc: '2つの点を、数直線にとる', goal: '0 をもとにして、きょりを考える', fig: fig(0) });
    const parts = cross ? `#e{${abS(lo.s)}}"と"#a{${abS(hi.s)}}` : `${abS(lo.s)}"と"${abS(hi.s)}`;
    b.add(ctr(`"0からのきょり"→${parts}`), {
      label: '0 からのきょりを見る',
      goal: 'それぞれの点の、0 からのきょりを出す',
      desc: `$${lo.s}$ は $0$ から $${abS(lo.s)}$、$${hi.s}$ は $0$ から $${abS(hi.s)}$ はなれている`,
      why: whyNoMinus(lo.v < 0 ? lo.s : '-3'),
      quiz: choose(cross ? '2つの点は、$0$ のどちらがわ？' : '2つの点は、$0$ のどちらがわ？', cross ? '$0$ をはさんで、反対がわ' : '$0$ から見て、同じがわ', [[cross ? '$0$ から見て、同じがわ' : '$0$ をはさんで、反対がわ', '2つの数の符号を見よう']]),
      fig: fig(1),
    });
    const [far, nr] = Math.abs(lo.v) > Math.abs(hi.v) ? [lo, hi] : [hi, lo];
    const calcS = cross ? `${abS(lo.s)}+${abS(hi.s)}` : `${abS(far.s)}-${abS(nr.s)}`;
    b.add(ctr(`${calcS}=#c{${S(d)}}`), {
      label: '間のきょりを求める',
      goal: cross ? '2つのきょりをたす' : '長いほうから短いほうをひく',
      desc: cross ? '$0$ をはさんでいるので、2つのきょりを**たす**' : '同じがわにあるので、重なっている分を**ひく**',
      why: why(cross ? 'なぜ、たし算になるの？' : 'なぜ、ひき算になるの？', cross ? '$0$ まで行って、そこからまた進む。だから、**2つの長さを合わせる**。' : '$0$ からの長さには、**2つの点の外がわの分**も入っている。それをとりのぞく。', [{ fig: fig(1), note: cross ? '赤の長さと青の長さを合わせると、2つの点の間' : '長い矢印から、短い矢印の分をのぞくと、2つの点の間' }, { lines: ctr(`${hi.s}-${lo.v < 0 ? `(${lo.s})` : lo.s}=${S(d)}`), note: '計算で「大きい数 − 小さい数」としても、同じになる' }]),
      quiz: choose('2つの点の間のきょりは？', M(S(d)), [[M(cross ? dMx(Math.abs(Math.abs(hi.v) - Math.abs(lo.v))) : dMx(Math.abs(hi.v) + Math.abs(lo.v))), cross ? '2つの点は、$0$ をはさんでいるよ。たすのかな、ひくのかな' : '2つの点は、同じがわにあるよ'], [M(`-${S(d)}`), 'きょりは、マイナスにならないよ'], [M(dMx(d.v + 1)), '目もりの間の数を数えよう。点の数ではないよ']]),
      fig: fig(2),
    });
    if (!mid) return b.done({ answer: M(S(d)), check: `$${lo.s}$ から右へ $${S(d)}$ 進むと、ちょうど $${hi.s}$ に着く`, doneGoal: '2点のきょりが求められた！' });
    b.add(ctr(`${S(d)}÷2=#b{${S(h)}}`), {
      label: 'きょりを半分にする',
      goal: 'まん中までのきょりを出す',
      desc: `まん中は、どちらの点からも同じきょり。だから半分の $${S(h)}$`,
      why: why('なぜ、2でわるの？', 'まん中の点は、**両はしから同じだけはなれた点**。全体を半分ずつに分けた所にある。', [{ fig: fig(3), note: '左の点からも、右の点からも、同じきょり' }]),
      fig: fig(3),
    });
    b.add(ctr(`${lo.s}"から右へ"#b{${S(h)}}→#c{${S(m)}}`), {
      label: 'まん中の数を読む',
      goal: '左の点から進んで、まん中の数を読む',
      desc: `$${lo.s}$ から右へ $${S(h)}$ 進んだ所が、まん中`,
      why: why('半分の数が、そのまま答え？', `$${S(h)}$ は「まん中までの**長さ**」。まん中の数は、$${lo.s}$** から**その長さだけ進んだ所の数。`, [{ lines: ctr(`${lo.s}+${S(h)}=${S(m)}`) }, { text: `右の点から左へもどっても、同じ所に着く。` }], '長さと、点が表す数を、取りちがえないように。'),
      quiz: choose('まん中の点が表す数は？', M(S(m)), [[M(S(h)), `それは、まん中までの長さ。$${lo.s}$ から進もう`], [M(nMx(qneg(m.q), !frac)), '$0$ のどちらがわにあるかを確かめよう'], ['$0$', '$0$ は、いつもまん中とはかぎらないよ'], [M(dMx(lo.v - h.v)), '左の点から、右へ進もう']]),
      fig: fig(4),
    });
    return b.done({ answer: M(S(m)), check: `$${S(m)}$ から $${hi.s}$ までのきょりも $${S(h)}$。左右とも同じ`, doneGoal: 'まん中の数が求められた！' });
  },
};
