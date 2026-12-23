/* 変域。
 *   ineq  … 「0 以上 8 以下」を不等号と数直線で表す（● ふくむ、○ ふくまない）
 *   rng   … y＝ax で、x の変域から y の変域を求める
 *   rback … y の変域から x の変域を求める
 *   rr    … x の変域と y の変域の両方から、比例定数を求める
 * グラフの図は「x 軸の帯を、グラフにぶつけて、y 軸へはね返す」。 */
import { Q, qadd, qdecPlaces, qdiv, qeq, qmul, qneg, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { RangeFig } from '../../figure/funcfig.ts';
import type { Plane } from '../../figure/graph.ts';
import { axis, lineFrame, niceStep } from '../../figure/numline.ts';
import { dotp, seg, txt, type El, type P2, type Pen, type Scene } from '../../figure/scene.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { ctr, eq, say } from '../../kit/line.ts';
import type { KitSolution, Why } from '../../kit/theme.ts';
import { rNum, rOpt, vals, type Vals } from '../../kit/vals.ts';
import { nMx, pMx, qnum } from '../../math/num.ts';
import { alt, altPro, checkSize, fitPlane, flat, flatPro, fOf, isDec, nOf, pro, proMx, proPen, rCoef, scaleOf, stairsFig, subLine, tallOn, yAt, type Mod, type Pro } from './core.ts';

type Inc = readonly [boolean, boolean];
const rel = (inc: boolean): string => (inc ? '≦' : '<');
/** 変域の記法。小さいほう・大きいほうの順にわたす */
const dom = (lo: string, hi: string, inc: Inc, v: 'x' | 'y', pen?: Pen): string => {
  const c = (s: string): string => (pen ? `#${pen}{${s}}` : s);
  return `${c(lo)}${rel(inc[0])}${v}${rel(inc[1])}${c(hi)}`;
};
const flatDom = (lo: string, hi: string, inc: Inc, v: string): string => `${flat(lo)}${inc[0] ? '≦' : '＜'}${v}${inc[1] ? '≦' : '＜'}${flat(hi)}`;
const SIGNS = [
  { v: 'e', t: '≦' },
  { v: 'l', t: '＜' },
];
const incOf = (v: Vals): Inc => [rOpt(v, 0, ['e', 'l']) === 'e', rOpt(v, 1, ['e', 'l']) === 'e'];
function readEnds(v: Vals, i: number, name: string, max: number): [Rat, Rat] {
  const a = rNum(v.f[i], `${name} の変域の左の数`),
    b = rNum(v.f[i + 1], `${name} の変域の右の数`);
  [a, b].forEach((q) => checkSize(`${name} の変域の数`, q, max, 6));
  if (qeq(a, b)) throw new UserError(`${name} の変域の両はしが同じ数です。ちがう数を入れてください`);
  if (qnum(a) > qnum(b)) throw new UserError(`${name} の変域は、左に小さい数、右に大きい数を入れてください`);
  return [a, b];
}

/* ================ ineq：不等号と数直線 ================ */

type LW = 'e' | 'g' | 'n';
type RW = 'e' | 'l' | 's' | 'n';
const LWORD: Record<LW, string> = { e: '以上', g: 'より大きく', n: '' };
const RWORD: Record<RW, string> = { e: '以下', l: '未満', s: 'より小さい', n: '' };
interface Ineq {
  k: 'ineq';
  lo: Rat | null;
  hi: Rat | null;
  lw: LW;
  rw: RW;
  dec: boolean;
}
/** 問題のことば。gap は「以上」と次の数の間（式の書き方のときは、少しあける） */
const wordOf = (p: Ineq, f: (s: string) => string, gap: string = ''): string => {
  const N = (q: Rat): string => f(nMx(q, p.dec));
  if (p.lo && p.hi) return `${N(p.lo)}${LWORD[p.lw]}${p.lw === 'e' ? gap : '、'}${N(p.hi)}${RWORD[p.rw]}`;
  return p.lo ? `${N(p.lo)}${p.lw === 'e' ? '以上' : 'より大きい'}` : `${N(p.hi!)}${RWORD[p.rw]}`;
};
function solveIneq(p: Ineq): KitSolution {
  const { lo, hi, dec } = p,
    b = steps(),
    N = (q: Rat): string => nMx(q, dec);
  const li = p.lw === 'e',
    ri = p.rw === 'e';
  const a = lo ? qnum(lo) : null,
    c = hi ? qnum(hi) : null,
    gap = a !== null && c !== null ? c - a : 6,
    /* 近い2つの数のときは、数直線を大きく広げて、点と点をはなす */
    span = gap < 1 ? gap * 1.6 : Math.max(4, gap);
  const s = niceStep(span * 1.7, 8);
  const min = Math.floor(((a ?? c! - span) - span * 0.25) / s) * s,
    max = Math.ceil(((c ?? a! + span) + span * 0.25) / s) * s;
  const Y = 0.75;
  const fig = (k: { l: boolean; r: boolean; band: boolean }, t: string): Scene => ({
    ...lineFrame(min, max, 1.6, 40),
    els: [
      ...axis({ min, max, major: s, minor: s }),
      ...(k.band ? [seg('bd', [a ?? min + s * 0.15, Y], [c ?? max - s * 0.15, Y], { pen: 'b', w: 6, o: 0.55, ...(a === null ? { ends: '<' as const } : c === null ? { ends: '>' as const } : {}) })] : []),
      ...(k.l && a !== null ? [seg('dl', [a, Y], [a, 0], { pen: 'b', dash: true, w: 1.6 }), dotp('pl', [a, Y], { pen: 'b', r: 7, hollow: !li }), txt('tl', [a, Y], N(lo!), { pen: 'b', bold: true, size: 15, dy: -20 })] : []),
      ...(k.r && c !== null ? [seg('dr', [c, Y], [c, 0], { pen: 'b', dash: true, w: 1.6 }), dotp('pr', [c, Y], { pen: 'b', r: 7, hollow: !ri }), txt('tr', [c, Y], N(hi!), { pen: 'b', bold: true, size: 15, dy: -20 })] : []),
    ],
    alt: t,
  });
  const ends = Number(!!lo) + Number(!!hi);
  const mx = lo && hi ? dom(N(lo), N(hi), [li, ri], 'x') : lo ? `x${li ? '≧' : '>'}${N(lo)}` : `x${ri ? '≦' : '<'}${N(hi!)}`;
  const color = lo && hi ? dom(N(lo), N(hi), [li, ri], 'x', 'b') : lo ? `x${li ? '≧' : '>'}#b{${N(lo)}}` : `x${ri ? '≦' : '<'}#b{${N(hi!)}}`;
  b.start(say(`$x$ は ${wordOf(p, (t) => `$#b{${t}}$ `, ' ')}${/い$/.test(wordOf(p, (t) => t)) ? '' : 'の数'}`), {
    label: '問題のことば',
    goal: '$x$ の変域を、不等号と数直線で表す',
    desc: `端の数は${lo && hi ? `、$${N(lo)}$ と $${N(hi)}$` : ` $${N((lo ?? hi)!)}$`}。その数を**ふくむか、ふくまないか**を、ことばから読む`,
    fig: fig({ l: false, r: false, band: false }, `${flat(String(min))} から ${flat(String(max))} までの数直線`),
  });
  const whyEnd = (q: Rat, inc: boolean, w: string, left: boolean): Why =>
    why('ふくむ・ふくまないは、どう決める？', '**以上・以下**は、その数を**ふくむ**。**より大きい・より小さい・未満**は、**ふくまない**。', [
      { lines: [ctr(`"${left ? '以上' : '以下'} → ${left ? '≧' : '≦'} → ●"`), ctr(`"${left ? 'より大きい' : '未満・より小さい'} → ${left ? '＞' : '＜'} → ○"`)], note: '≦・≧ は ●（ふくむ）、＜・＞ は ○（ふくまない）' },
      { text: `「$${N(q)}$ ${w}」に $${N(q)}$ は${inc ? '**ふくまれる**' : '**ふくまれない**'}。${!inc && !left ? `たとえば「$5$ 歳未満」に、$5$ 歳は入らない。` : inc && left ? 'たとえば「$100$ 円以上」に、$100$ 円ちょうども入る。' : ''}` },
    ]);
  if (lo)
    b.add(ctr(hi ? `#b{${N(lo)}}${rel(li)}x` : `x${li ? '≧' : '>'}#b{${N(lo)}}`), {
      label: ends > 1 ? '小さいほうの端を決める' : '端を決める',
      goal: `$${N(lo)}$ をふくむかどうかを決める`,
      desc: `「${li ? '以上' : 'より大きい'}」だから、$${N(lo)}$ を${li ? '**ふくむ**' : '**ふくまない**'}（${li ? '●' : '○'}）。${hi ? `$x${li ? '≧' : '>'}${N(lo)}$ は、$${N(lo)}${rel(li)}x$ とも書ける` : `記号は ${li ? '≧' : '＞'}`}`,
      fig: fig({ l: true, r: false, band: !hi }, `${alt(N(lo))} の所に ${li ? '黒丸' : '白丸'}`),
      fresh: true,
      why: whyEnd(lo, li, li ? '以上' : 'より大きい', true),
      quiz: choose(`「$${N(lo)}$ ${li ? '以上' : 'より大きい'}」を表すのは、どれ？`, `$x${li ? '≧' : '>'}${N(lo)}$（${li ? '●' : '○'}）`, [
        [`$x${li ? '>' : '≧'}${N(lo)}$（${li ? '○' : '●'}）`, `$x=${N(lo)}$ ちょうどは、入るかな`],
        [`$x${li ? '≦' : '<'}${N(lo)}$（${li ? '●' : '○'}）`, `$${N(qadd(lo, Q(-1)))}$ のように、$${N(lo)}$ より小さい数が入ってしまうよ`],
      ]),
    });
  if (hi)
    b.add(ctr(`x${rel(ri)}#b{${N(hi)}}`), {
      label: ends > 1 ? '大きいほうの端を決める' : '端を決める',
      goal: `$${N(hi)}$ をふくむかどうかを決める`,
      desc: `「${RWORD[p.rw]}」だから、$${N(hi)}$ を${ri ? '**ふくむ**' : '**ふくまない**'}（${ri ? '●' : '○'}）。記号は ${ri ? '≦' : '＜'}`,
      fig: fig({ l: !!lo, r: true, band: !lo }, `${alt(N(hi))} の所に ${ri ? '黒丸' : '白丸'}`),
      fresh: true,
      why: whyEnd(hi, ri, RWORD[p.rw], false),
      quiz: choose(`「$${N(hi)}$ ${RWORD[p.rw]}」を表すのは、どれ？`, `$x${rel(ri)}${N(hi)}$（${ri ? '●' : '○'}）`, [
        [`$x${rel(!ri)}${N(hi)}$（${ri ? '○' : '●'}）`, `$x=${N(hi)}$ ちょうどは、入るかな`],
        [`$x${ri ? '≧' : '>'}${N(hi)}$（${ri ? '●' : '○'}）`, `$${N(qadd(hi, Q(1)))}$ のように、$${N(hi)}$ より大きい数が入ってしまうよ`],
      ]),
    });
  b.add(ctr(color), {
    label: '変域を書く',
    goal: ends > 1 ? '2つの端を、1つの式にまとめる' : '数直線の、どちらがわかを決める',
    desc: ends > 1 ? '小さい数を左、大きい数を右に書いて、$x$ を間にはさむ' : `端から${lo ? '右' : '左'}へ、どこまでも続く`,
    fig: fig({ l: true, r: true, band: true }, `変域 ${flat(mx)} を表す帯`),
    fresh: true,
    why: why('変域って、何のこと？', '変数がとることのできる値の**範囲**を、**変域**という。不等号を使って表す。', [{ fig: fig({ l: true, r: true, band: true }, '変域の帯'), note: 'だいだいの所にある数が、$x$ の動ける範囲' }], ends > 1 ? '不等号の向きは、左から右へ「小さい → 大きい」でそろえよう。' : '帯の先の矢印は、「どこまでも続く」という印。'),
    quiz:
      ends > 1
        ? choose('$x$ の変域は、どれ？', `$${mx}$`, [
            [`$${dom(N(lo!), N(hi!), [!li, ri], 'x')}$`, `$${N(lo!)}$ ちょうどは、入るかな`],
            [`$${dom(N(lo!), N(hi!), [li, !ri], 'x')}$`, `$${N(hi!)}$ ちょうどは、入るかな`],
            [`$${dom(N(hi!), N(lo!), [ri, li], 'x')}$`, '小さい数を左に書くよ'],
          ])
        : [],
  });
  const t = lo ?? hi!;
  return b.done({
    answer: `$${mx}$`,
    check: ends > 1 ? `$x=${N(lo!)}$ は${li ? '入る' : '入らない'}、$x=${N(hi!)}$ は${ri ? '入る' : '入らない'}。間の $x=${N(midOf(lo!, hi!))}$ は入る。ことばと合っている！` : `$x=${N(t)}$ ちょうどは${(lo ? li : ri) ? '入る' : '入らない'}。$x=${N(qadd(t, Q(lo ? 1 : -1)))}$ は入る。ことばと合っている！`,
    doneGoal: '変域を表せた！',
  });
}
/** 間の、きりのよい数 */
function midOf(a: Rat, b: Rat): Rat {
  const x = qnum(a),
    y = qnum(b);
  if (x < 1 && y > 1) return Q(1);
  const k = Math.floor((x + y) / 2);
  return k > x && k < y ? Q(k) : qmul(qadd(a, b), Q(1, 2));
}
export const ineqMod: Mod<Ineq> = {
  kind: {
    k: 'ineq',
    name: '不等号で表す',
    group: '変域',
    sub: '以上・未満と、●・○',
    form: 'x は {0} {a}\n{1} {b} の数',
    f: [
      { name: '小さいほうの数', keys: ['frac'], ops: '-.', size: 's' },
      { name: '大きいほうの数', keys: ['frac'], ops: '-.', size: 's' },
    ],
    o: [
      { name: '小さいほうのことば', items: [{ v: 'e', t: '以上' }, { v: 'g', t: 'より大きい' }, { v: 'n', t: '（なし）' }] },
      { name: '大きいほうのことば', items: [{ v: 'e', t: '以下' }, { v: 'l', t: '未満' }, { v: 's', t: 'より小さい' }, { v: 'n', t: '（なし）' }] },
    ],
    ex: [vals('ineq', [0, 8], ['e', 'e']), vals('ineq', [-3, 5], ['g', 'l']), vals('ineq', ['', 5], ['n', 'l']), vals('ineq', [-2, ''], ['e', 'n'])],
    note: '「5 未満」のように片方だけのときは、使わないほうを「（なし）」にする',
  },
  read(v) {
    const lw = rOpt(v, 0, ['e', 'g', 'n']),
      rw = rOpt(v, 1, ['e', 'l', 's', 'n']);
    if (lw === 'n' && rw === 'n') throw new UserError('両方とも「（なし）」です。どちらかのことばをえらんでください');
    const one = (i: number, w: string, name: string): Rat | null => {
      if (w === 'n') return null;
      const q = rNum(v.f[i], name);
      checkSize(name, q, 1000, 6);
      return q;
    };
    const lo = one(0, lw, '小さいほうの数'),
      hi = one(1, rw, '大きいほうの数');
    if (lo && hi && qeq(lo, hi)) throw new UserError('2つの数が同じです。ちがう数を入れてください');
    if (lo && hi && qnum(lo) > qnum(hi)) throw new UserError('上の欄に小さい数、下の欄に大きい数を入れてください');
    if (lo && hi && (qnum(hi) - qnum(lo)) * 60 < Math.max(Math.abs(qnum(lo)), Math.abs(qnum(hi)))) throw new UserError('2つの数が近すぎて、数直線にかきにくいです。もう少しはなれた数にしてください');
    return { k: 'ineq', lo, hi, lw, rw, dec: isDec(...v.f) };
  },
  text: (p) => `${wordOf(p, flat)}を、不等号で表す`,
  ask: (p) => ({ text: `$x$ の値が「${wordOf(p, (t) => `$${t}$ `, ' ')}」のとき、$x$ の変域を、不等号を使って表そう。` }),
  start: () => '$x$ の変域を、不等号と数直線で表す',
  solve: solveIneq,
};

/* ================ rng・rback：変域から変域 ================ */

interface Rng {
  k: 'rng' | 'rback';
  l: Pro;
  /** 分かっているほうの変域（rng なら x、rback なら y） */
  v: [Rat, Rat];
  inc: Inc;
}
const whyEnds = (l: Pro): Why =>
  why(
    'なぜ、両はしだけ調べればいいの？',
    '比例のグラフは直線。とちゅうで向きが変わらないので、いちばん大きい所も小さい所も、かならず**はし**に来る。',
    [{ play: [1, 2, 3].map((k) => stairsFig(l, { dx: l.a.d, x0: 0, show: k })), note: l.a.n < 0 ? 'ずっと下がりつづける。とちゅうで上がることはない' : 'ずっと上がりつづける。とちゅうで下がることはない', ms: 800 }],
  );
const whyFlip = (l: Pro, lo: string, hi: string): Why =>
  why(
    l.a.n < 0 ? 'なぜ、大小が入れかわるの？' : 'なぜ、右の端がいちばん大きいの？',
    l.a.n < 0 ? `比例定数 $#d{${nOf(l, l.a)}}$ が負の数なので、右下がり。**左の端がいちばん高く、右の端がいちばん低い**。` : `比例定数 $#d{${nOf(l, l.a)}}$ が正の数なので、右上がり。**左の端がいちばん低く、右の端がいちばん高い**。`,
    [{ fig: stairsFig(l, { dx: l.a.d, x0: 0, n: 3 }), note: l.a.n < 0 ? '右へ行くほど、下がっていく' : '右へ行くほど、上がっていく' }, { lines: ctr(`#c{${lo}}" ＜ "#c{${hi}}`), note: '書くときは、いつも小さい数を左に' }],
    l.a.n < 0 ? `$${hi}≦y≦${lo}$ と書くと、「$${hi}$ 以上で $${lo}$ 以下の数」になる。そんな数は無いよ。` : undefined,
  );
/** y から x を求めたとき：y が小さい端で、x は大きいか小さいか。raw は、y の左の数・右の数に対する x */
const whyBack = (l: Pro, y: readonly string[], raw: readonly string[]): Why =>
  why(
    l.a.n < 0 ? 'なぜ、大小が入れかわるの？' : 'なぜ、大小の順が同じなの？',
    l.a.n < 0 ? `比例定数 $#d{${nOf(l, l.a)}}$ が負の数なので、右下がり。**低い所ほど、右にある**。だから、$y$ が小さいほうの端で、$x$ は大きくなる。` : `比例定数 $#d{${nOf(l, l.a)}}$ が正の数なので、右上がり。**低い所ほど、左にある**。だから、$y$ が小さいほうの端で、$x$ も小さい。`,
    [{ fig: stairsFig(l, { dx: l.a.d, x0: 0, n: 3 }), note: l.a.n < 0 ? '右へ行くほど、下がっていく' : '右へ行くほど、上がっていく' }, { lines: [0, 1].map((i) => ctr(`y=#c{${y[i]}}" のとき "x=#b{${raw[i]}}`)), note: '変域を書くときは、小さい $x$ を左に' }],
    l.a.n < 0 ? `$${raw[0]}≦x≦${raw[1]}$ と書くと、「$${raw[0]}$ 以上で $${raw[1]}$ 以下の数」になる。そんな数は無いよ。` : undefined,
  );
const whyMark = (fig: Scene, x: string, y: string): Why =>
  why('≦ と ＜ は、どうやって決めるの？', `$x=${x}$ がふくまれないなら、そのときの $y=${y}$ も**ふくまれない**。端の点ごとに、セットで考える。`, [{ fig, note: '● は、その数をふくむ（≦）。○ は、ふくまない（＜）' }], '記号の場所ではなく、**どの端の点か**を見て決めよう。');
function solveRng(p: Rng): KitSolution {
  const { l, inc } = p,
    b = steps(),
    back = p.k === 'rback',
    neg = l.a.n < 0,
    N = (q: Rat): string => nMx(q, l.dec);
  /* x の左の端・右の端。y から求めるときは、比例定数が負なら入れかわる */
  const raw = back ? (p.v.map((y) => qdiv(y, l.a)) as [Rat, Rat]) : p.v;
  const x: [Rat, Rat] = back && neg ? [raw[1], raw[0]] : raw,
    xi: Inc = back && neg ? [inc[1], inc[0]] : inc;
  const y = x.map((q) => yAt(l, q)) as [Rat, Rat];
  const lo = neg ? 1 : 0,
    hi = 1 - lo;
  const yi: Inc = [xi[lo], xi[hi]];
  const g = fitPlane([[qnum(x[0]), qnum(y[0])], [qnum(x[1]), qnum(y[1])]], { h: 252, least: 9, leastY: 8, tall: tallOn(N, x, y) });
  const R = new RangeFig(g, { f: fOf(l), x: [qnum(x[0]), qnum(x[1])], inc: xi, xt: [N(x[0]), N(x[1])], yt: [N(y[0]), N(y[1])], ...(back ? { from: 'y' as const } : {}) });
  const line = (o: number = 0.35): El[] => g.line('f', qnum(l.a), 0, { o });
  const sc = (els: readonly El[], a: string, o: number = 0.35): Scene => g.scene([...line(o), ...els], a);
  const xd = dom(N(x[0]), N(x[1]), xi, 'x'),
    yd = dom(N(y[lo]), N(y[hi]), yi, 'y');
  const A = back ? 'y' : 'x',
    B = back ? 'x' : 'y',
    ca: Pen = back ? 'c' : 'b',
    cb: Pen = back ? 'b' : 'c';
  const given = dom(N(p.v[0]), N(p.v[1]), inc, A, ca),
    gAlt = flatDom(N(p.v[0]), N(p.v[1]), inc, A);
  b.start([eq('y', proPen(l)), ctr(given)], {
    label: `問題の式と、${A} の変域`,
    goal: `$${B}$ の変域を求める`,
    desc: `$${A}$ の動ける範囲が決まっている。そのとき、$${B}$ はどこからどこまで動くかを調べる`,
    fig: g.scene(line(0.9), `${altPro(l)} のグラフ`),
  });
  b.group({ label: '使う所だけを見る', goal: `グラフのうち、$${A}$ の変域に入る所を見つける`, desc: `$${A}$ 軸の帯を、グラフにぶつける。太くなった所だけを使う`, quiz: undefined });
  b.step(ctr(given), { label: `${A} 軸に帯をかく`, desc: `$${A}$ が動けるのは、$${N(p.v[0])}$ から $${N(p.v[1])}$ まで。${inc[0] === inc[1] ? `両はしは${inc[0] ? 'ふくむ（●）' : 'ふくまない（○）'}` : `$${N(p.v[inc[0] ? 0 : 1])}$ はふくむ（●）、$${N(p.v[inc[0] ? 1 : 0])}$ はふくまない（○）`}`, fig: sc(R.at(1), `${A} 軸の上に、${gAlt} の帯`), fresh: true });
  b.step(say('グラフの**太い所**だけが、この問題のグラフ'), {
    label: 'グラフにぶつける',
    desc: `帯の${back ? '真横' : '真上・真下'}にある所だけが、変域に入っている。外がわは、かかない`,
    fig: sc(R.at(2), `グラフのうち、${gAlt} の部分だけが太い`),
    fresh: true,
    why: why('なぜ、変域を考えるの？', '身のまわりの量には、**とれる範囲**がある。時間や長さは、マイナスにならない。範囲の外のグラフは、意味が無い。', [{ play: [1, 2, 3, 4].map((k) => sc(R.at(k), `帯がグラフにぶつかって、もう一方の軸へはね返る（${k}つめ）`)), note: `$${A}$ の範囲が決まると、$${B}$ の範囲も決まる`, ms: 1000 }], '変域の外までグラフをのばしてかかないこと。'),
  });
  const xE = back ? p.v : x,
    out = (i: number): string => (back ? N(raw[i]) : N(y[i])),
    ask = back ? `$y=${N(xE[0])}$ のとき、$x$ の値は？` : `$x=${N(x[0])}$ のとき、$y$ の値は？`;
  b.group({
    label: `両はしの ${B} を求める`,
    goal: `2つの端で、$${B}$ の値を計算する`,
    desc: `$${A}=${N(xE[0])}$ のとき $${B}=${out(0)}$、$${A}=${N(xE[1])}$ のとき $${B}=${out(1)}$`,
    quiz: choose(ask, `$${B}=${out(0)}$`, [
      (back ? raw[0] : y[0]).n !== 0 && [`$${B}=${N(qneg(back ? raw[0] : y[0]))}$`, '符号のきまりを、たしかめよう'],
      back ? [`$x=${N(qmul(l.a, xE[0]))}$`, `$${N(xE[0])}$ は $y$ の値。$x$ に入れていないかな`] : [`$y=${nMx(Q(l.a.n * x[0].d + x[0].n * l.a.d, l.a.d * x[0].d), l.dec)}$`, 'たすのではなく、かけるよ'],
      [`$${B}=${out(1)}$`, `それは $${A}=${N(xE[1])}$ のとき。もう一方の端だよ`],
    ]),
  });
  /* 端の点は、グラフの左・右の順。y から求めるときは、下・上の順に見せる */
  const showAt = (i: number): number => (back && neg ? 1 - i : i);
  const seen: [boolean, boolean] = [false, false];
  /* 分数でわる所は、逆数をかける式も書く */
  const frac = l.a.d !== 1 && !l.dec;
  [0, 1].forEach((i) => {
    seen[showAt(i)] = true;
    const rows = back
      ? [eq(`#c{${N(xE[i])}}`, proPen(l)), eq('x', qeq(l.a, Q(1)) ? `#b{${out(i)}}` : `#c{${N(xE[i])}}÷#d{${pMx(l.a, l.dec)}}${frac ? '' : `=#b{${out(i)}}`}`), ...(frac ? [eq('x', `#c{${N(xE[i])}}×#d{${pMx(qdiv(Q(1), l.a))}}=#b{${out(i)}}`)] : [])]
      : eq('y', subLine(l, x[i]));
    b.step(rows, {
      label: back ? (i ? '上の端の x を求める' : '下の端の x を求める') : i ? '右の端の y を求める' : '左の端の y を求める',
      desc: `$${A}=${N(xE[i])}$ を式に入れる`,
      fig: sc(back ? R.at(i ? 3 : 2) : R.at(2, { yt: [...seen], rays: [...seen] }), `${i ? '2つの端' : '1つめの端'}から、${B} 軸へ`),
      fresh: true,
      ...(i ? { why: whyEnds(l) } : {}),
    });
  });
  if (!back)
    b.add(say(`$x$ が大きくなると、$y$ は $#c{${N(y[0])}}$ から $#c{${N(y[1])}}$ へ**${neg ? '下がる' : '上がる'}**`), {
      label: '点を動かして見る',
      goal: 'どちらの端が大きいかを、グラフで見る',
      desc: neg ? '右下がりなので、**左の端が大きく、右の端が小さい**' : '右上がりなので、左の端が小さく、右の端が大きい',
      fig: sc(R.walk(1, { yt: [true, true] }), `点が左の端から右の端まで動いた。y 軸の ${alt(N(y[lo]))} から ${alt(N(y[hi]))} までがぬられた`),
      tween: (t) => sc(R.walk(t, { yt: [true, true] }), '点がグラフの上を動く'),
      ms: 2200,
      fresh: true,
      why: whyFlip(l, N(y[lo]), N(y[hi])),
      quiz: choose('$y$ がいちばん大きいのは、どこ？', neg ? `左の端（$x=${N(x[0])}$）` : `右の端（$x=${N(x[1])}$）`, [
        [neg ? `右の端（$x=${N(x[1])}$）` : `左の端（$x=${N(x[0])}$）`, 'グラフは、右上がりかな。右下がりかな'],
        qnum(x[0]) < 0 && qnum(x[1]) > 0 ? ['原点', '原点より高い所は、無いかな'] : ['まん中', '直線は、とちゅうで向きを変えないよ'],
      ]),
    });
  const ans = back ? xd : yd,
    P = back ? x : ([y[lo], y[hi]] as [Rat, Rat]),
    Pi = back ? xi : yi;
  const mixed = inc[0] !== inc[1];
  b.add(ctr(back ? dom(N(x[0]), N(x[1]), xi, 'x', cb) : dom(N(y[lo]), N(y[hi]), yi, 'y', cb)), {
    label: '小さいほうから書く',
    goal: `$${B}$ の変域を、不等号で書く`,
    desc: neg ? `比例定数が負の数なので、$${A}$ のときと**大小の順が逆**になる。小さい数を左に書く` : '小さい数を左に、大きい数を右に書く',
    fig: sc(R.at(4), `${B} の変域は ${flat(ans).replace(/</g, '＜')}`),
    fresh: true,
    why: inc[0] && inc[1] ? (back ? whyBack(l, p.v.map(N), raw.map(N)) : undefined) : whyMark(sc(R.at(4), '端の点。ふくむほうは黒丸、ふくまないほうは白丸'), N(x[xi[0] ? 1 : 0]), N(y[xi[0] ? 1 : 0])),
    quiz: choose(`$${B}$ の変域は、どれ？`, `$${ans}$`, [
      neg && [`$${dom(N(P[1]), N(P[0]), [Pi[1], Pi[0]], B)}$`, `$${N(P[1])}$ より大きくて、$${N(P[0])}$ より小さい数は、あるかな`],
      mixed && [`$${dom(N(P[0]), N(P[1]), [Pi[1], Pi[0]], B)}$`, `$${N(P[0])}$ になる点は、● かな、○ かな`],
      [`$${dom(N(p.v[0]), N(p.v[1]), inc, B)}$`, `それは $${A}$ の変域の数だよ。$${B}$ の値で書こう`],
      !neg && [`$${dom(N(P[1]), N(P[0]), [Pi[1], Pi[0]], B)}$`, '小さい数を左に、大きい数を右に書くよ'],
      !mixed && [`$${dom(N(P[0]), N(P[1]), [!Pi[0], !Pi[1]], B)}$`, `端の数をふくむかどうかは、$${A}$ の変域と同じだよ`],
    ]),
  });
  const m = midOf(x[0], x[1]);
  return b.done({
    answer: `$${ans}$`,
    check: `間の数 $x=${N(m)}$ を入れると $y=${subLine(l, m)}$。$y$ の変域 $${yd}$ に、ちゃんと入っている！`,
    doneGoal: `$${B}$ の変域が分かった！`,
  });
}
const rngForm = (k: 'rng' | 'rback'): Mod<Rng> => {
  const A = k === 'rng' ? 'x' : 'y',
    B = k === 'rng' ? 'y' : 'x';
  return {
    kind: {
      k,
      name: k === 'rng' ? 'yの変域' : 'xの変域',
      group: '変域',
      sub: `${A}の変域から求める`,
      form: `$y=$ {0} $x$ で、\n$${A}$ の変域が\n{1} {a} $${A}$ {b} {2}`,
      f: [
        { name: '比例定数', keys: ['frac'], ops: '-.', size: 's' },
        { name: '変域の左の数', keys: ['frac'], ops: '-.', size: 's' },
        { name: '変域の右の数', keys: ['frac'], ops: '-.', size: 's' },
      ],
      o: [
        { name: '左の不等号', items: SIGNS },
        { name: '右の不等号', items: SIGNS },
      ],
      ex: k === 'rng' ? [vals(k, [2, -1, 3], ['e', 'e']), vals(k, [-3, -2, 1], ['e', 'l']), vals(k, ['[1/2]', -4, 6], ['e', 'e'])] : [vals(k, [2, -4, 6], ['e', 'e']), vals(k, [-3, -6, 9], ['e', 'l'])],
    },
    read(v) {
      const l = rCoef(v.f[0], 'x の前の数', 60, 6),
        e = readEnds(v, 1, A, k === 'rng' ? 60 : 600);
      const o = e.map((q) => (k === 'rng' ? yAt(l, q) : qdiv(q, l.a)));
      if (o.some((q) => Math.abs(qnum(q)) > 3000 || q.d > 12)) throw new UserError('答えの数が、大きすぎるか、こまかい分数になります。もう少しきりのよい数にしてください');
      return { k, l: { ...l, dec: isDec(...v.f) && [l.a, ...e, ...o].every((q) => qdecPlaces(q) >= 0 && qdecPlaces(q) <= 2) }, v: e, inc: incOf(v) };
    },
    text: (p) => `${flatPro(p.l)}（${flatDom(nOf(p.l, p.v[0]), nOf(p.l, p.v[1]), p.inc, A)}）の ${B} の変域`,
    ask: (p) => ({ text: `$y=${proMx(p.l)}$ で、$${A}$ の変域が $${dom(nOf(p.l, p.v[0]), nOf(p.l, p.v[1]), p.inc, A)}$ のとき、$${B}$ の変域を求めよう。` }),
    start: () => `$${B}$ の変域を求める`,
    solve: solveRng,
  };
};
export const rngMod = rngForm('rng');
export const rbackMod = rngForm('rback');

/* ================ rr：変域から比例定数 ================ */

interface Rr {
  k: 'rr';
  x: [Rat, Rat];
  y: [Rat, Rat];
  dec: boolean;
  /** 合う比例定数（1つか2つ） */
  as: Rat[];
}
/** 比例定数が正（負）のとき、両はしから求めた値。合わないときは null。0 の端は、もう一方だけで決まる */
function tryA(x: readonly [Rat, Rat], y: readonly [Rat, Rat], up: boolean): { a: (Rat | null)[]; ok: Rat | null } {
  const t = up ? y : [y[1], y[0]];
  const a = x.map((q, i) => (q.n ? qdiv(t[i], q) : null));
  const bad = x.some((q, i) => !q.n && t[i].n !== 0),
    got = a.filter((q): q is Rat => !!q);
  const ok = !bad && got.length > 0 && got.every((q) => qeq(q, got[0])) && (up ? got[0].n > 0 : got[0].n < 0) ? got[0] : null;
  return { a, ok };
}
function solveRr(p: Rr): KitSolution {
  const { x, y, dec, as } = p,
    b = steps(),
    N = (q: Rat): string => nMx(q, dec && qdecPlaces(q) >= 0),
    P = (q: Rat): string => pMx(q, dec && qdecPlaces(q) >= 0);
  const [xa, xb] = x.map(qnum),
    [ya, yb] = y.map(qnum);
  const g: Plane = fitPlane([[xa, ya], [xb, yb]], { h: 252, least: 9, leastY: 8, tall: tallOn(N, x, y) });
  const ins: Inc = [true, true];
  const xd = dom(N(x[0]), N(x[1]), ins, 'x', 'b'),
    yd = dom(N(y[0]), N(y[1]), ins, 'y', 'c');
  const box: El = { k: 'poly', id: 'bx', p: [[xa, ya], [xb, ya], [xb, yb], [xa, yb]], pen: 'g', w: 1.6, dash: true, fill: 0.06 };
  /* 端の数は、わくのかどに書く */
  const kx = scaleOf(g);
  const nums: El[] = [
    txt('nx0', [xa, 0], N(x[0]), { pen: 'b', bold: true, size: 14, dy: 14, dx: xa < 0 ? -6 : 0, box: true }),
    txt('nx1', [xb, 0], N(x[1]), { pen: 'b', bold: true, size: 14, dy: 14, dx: xb > 0 ? 6 : 0, box: true }),
    ...[y[0], y[1]].filter((q) => q.n).map((q, i) => txt(`ny${i}`, [0, qnum(q)], N(q), { pen: 'c', bold: true, size: 14, dx: xa * kx.kx < -40 ? -7 : 7, anchor: xa * kx.kx < -40 ? 'r' : 'l', dy: qnum(q) > 0 ? -9 : 10, box: true })),
  ].filter((e) => !(e.k === 'txt' && /^nx/.test(e.id) && qnum(e.id === 'nx0' ? x[0] : x[1]) === 0)) as El[];
  const bands: El[] = [seg('bx0', [xa, 0], [xb, 0], { pen: 'b', w: 5, o: 0.6 }), seg('by0', [0, ya], [0, yb], { pen: 'c', w: 5, o: 0.6 })];
  const lineIf = (up: boolean, ok: boolean): El[] => {
    const q: [P2, P2] = up ? [[xa, ya], [xb, yb]] : [[xa, yb], [xb, ya]];
    return [seg(up ? 'up' : 'dn', q[0], q[1], { pen: ok ? 'a' : 'e', w: 3, ...(ok ? {} : { dash: true }) }), dotp(up ? 'u0' : 'd0', q[0], { pen: ok ? 'a' : 'e', r: 5.6 }), dotp(up ? 'u1' : 'd1', q[1], { pen: ok ? 'a' : 'e', r: 5.6 })];
  };
  const base = (els: readonly El[], t: string): Scene => g.scene([box, ...bands, ...els, ...nums], t);
  b.start([eq('y', '#d{a}x'), ctr(xd), ctr(yd)], {
    label: '問題の式と、2つの変域',
    goal: '比例定数 $a$ を求める',
    desc: 'グラフの両はしは、点線のわくの**かど**に来る。どのかどを通るかを考える',
    fig: base([], `x の変域と y の変域で決まる、点線のわく`),
  });
  const U = tryA(x, y, true),
    D = tryA(x, y, false);
  const part = (up: boolean): void => {
    const t = up ? U : D,
      e = up ? y : [y[1], y[0]];
    const ok = !!t.ok,
      word = up ? '右上がり' : '右下がり';
    const rows = [0, 1].map((i) => (x[i].n ? ctr(`x=#b{${N(x[i])}}" のとき、"a=#c{${N(e[i])}}÷#b{${P(x[i])}}=#${ok ? 'd' : 'e'}{${N(t.a[i]!)}}`) : ctr(e[i].n ? `x=#b{0}" なのに、"y=#e{${N(e[i])}}` : `x=#b{0}" のとき、"y=#c{0}"（原点）"`)));
    b.group({
      label: `${word}（a${up ? '＞' : '＜'}0）のとき`,
      goal: `${word}のとき、2つの端で $a$ を求める`,
      desc: ok ? `両はしで、$a$ が同じ $#d{${N(t.ok!)}}$ になった。これが合う` : '両はしで $a$ がそろわない。この向きの直線は、原点を通らない',
      quiz: choose(`${word}のとき、$x=${N(x[0])}$ のときの $y$ の値は？`, `$y=${N(e[0])}$`, [
        [`$y=${N(e[1])}$`, up ? '右上がりなら、左の端は低いほうだよ' : '右下がりなら、左の端は高いほうだよ'],
        [`$y=${N(x[1])}$`, 'それは $x$ の変域の数だよ'],
        e[0].n !== 0 && e[1].n !== 0 && ['$y=0$', '$y=0$ になるのは、$x=0$ のときだよ'],
      ]),
    });
    b.step(say(up ? '左の端で $y$ はいちばん**小さく**、右の端でいちばん**大きい**' : '左の端で $y$ はいちばん**大きく**、右の端でいちばん**小さい**'), {
      label: '通るかどを決める',
      desc: `$x=${N(x[0])}$ のとき $y=${N(e[0])}$、$x=${N(x[1])}$ のとき $y=${N(e[1])}$`,
      fig: base(lineIf(up, true), `${word}の線を、わくのかどからかどへ引く`),
      fresh: true,
      why: up ? why('なぜ、2つの場合に分けるの？', '変域だけでは、直線が**右上がりか右下がりか**が、まだ分からない。だから、両方をたしかめる。', [{ play: [base([], 'わくだけ'), base(lineIf(true, true), '右上がりの場合'), base(lineIf(false, true), '右下がりの場合')], note: 'かどからかどへの線は、2本考えられる', ms: 1000 }], '$a>0$ と決めつけないこと。') : why('右下がりだと、端はどうなる？', '右下がりの直線では、**左の端がいちばん高く、右の端がいちばん低い**。だから、$x$ の小さいほうと $y$ の大きいほうが組になる。', [{ fig: base(lineIf(false, true), '左上のかどから右下のかどへ'), note: `$x=${N(x[0])}$ と $y=${N(e[0])}$ が組` }]),
    });
    b.step(rows, {
      label: '両はしで a を求める',
      desc: ok ? '$y÷x$ が同じ数になった。原点を通る直線' : '$a$ がそろわないので、原点を通る直線ではない。比例のグラフにはならない',
      fig: base(lineIf(up, ok), ok ? '線は、原点を通る' : '線は、原点を通らない'),
      fresh: true,
      why: why('なぜ、両はしで調べるの？', '比例なら、$y÷x$ は**どの点でも同じ**になるはず。片方の端だけでは、原点を通るかどうかが分からない。', [{ fig: base([...lineIf(up, ok), dotp('o', [0, 0], { pen: 'k', r: 5 })], '線と原点'), note: ok ? '両はしを結ぶ線が、ちゃんと原点を通っている' : '両はしを結ぶ線が、原点からずれている' }]),
    });
  };
  part(true);
  part(false);
  const ls = as.map((a) => pro(a, dec && qdecPlaces(a) >= 0));
  const other = [U, D].flatMap((t) => t.a.filter((q): q is Rat => !!q)).filter((q) => !as.some((a) => qeq(a, q)));
  b.add(ctr(ls.map((l) => `a=#d{${nOf(l, l.a)}}`).join('"、"')), {
    label: '比例定数を決める',
    goal: '両はしで合った $a$ を答える',
    desc: as.length > 1 ? '右上がりと右下がりの、**どちらも**合う' : `合うのは、${as[0].n > 0 ? '右上がり' : '右下がり'}のほうだけ`,
    fig: base(as.flatMap((a) => lineIf(a.n > 0, true)).filter((e, i, all) => all.findIndex((q) => q.id === e.id) === i), `合う直線は ${ls.map(altPro).join(' と ')}`),
    fresh: true,
    quiz: choose('$a$ の値は、どれ？', ls.map((l) => `$a=${nOf(l, l.a)}$`).join('、'), [
      as.length > 1 && [`$a=${N(as[0])}$ だけ`, '右下がりの場合も、合っていたかな'],
      ...other.map((q): [string, string] => [`$a=${N(q)}$`, 'もう一方の端でも、同じ $a$ になったかな']),
      as.length === 1 && [`$a=${N(qneg(as[0]))}$`, '直線の向きを、もう一度見よう'],
      as.length === 1 && [`$a=${N(as[0])}$、$a=${N(qneg(as[0]))}$`, '両方の場合が合ったかを、見直そう'],
    ]),
  });
  return b.done({
    answer: ls.map((l) => `$a=${nOf(l, l.a)}$`).join('、'),
    check: ls.map((l) => `$y=${proMx(l)}$ なら、$x=${N(x[0])}$ のとき $y=${N(yAt(l, x[0]))}$、$x=${N(x[1])}$ のとき $y=${N(yAt(l, x[1]))}$`).join('。') + '。$y$ の変域と合っている！',
    doneGoal: '比例定数が分かった！',
  });
}
export const rrMod: Mod<Rr> = {
  kind: {
    k: 'rr',
    name: '変域から比例定数',
    group: '変域',
    sub: 'xとyの変域が両方ある',
    form: '$y=ax$ で、\nx の変域 {0} $≦x≦$ {1}\ny の変域 {2} $≦y≦$ {3}',
    f: ['x の変域の左の数', 'x の変域の右の数', 'y の変域の左の数', 'y の変域の右の数'].map((name) => ({ name, keys: ['frac' as const], ops: '-.', size: 's' as const })),
    ex: [vals('rr', [-2, 4, -6, 12]), vals('rr', [-3, 1, -2, 6]), vals('rr', [-2, 2, -4, 4])],
  },
  read(v) {
    const x = readEnds(v, 0, 'x', 60),
      y = readEnds(v, 2, 'y', 600);
    const as = [tryA(x, y, true).ok, tryA(x, y, false).ok].filter((q): q is Rat => !!q);
    if (!as.length) {
      const s = qnum(x[0]) >= 0 || qnum(x[1]) <= 0 ? '' : '。x の変域と y の変域の、両はしの比がそろうようにしてください';
      throw new UserError(`この2つの変域に合う、比例のグラフはありません${s || '。変域の数を見直してください'}`);
    }
    if (as.some((a) => a.d > 12)) throw new UserError('比例定数が、こまかい分数になります。もう少しきりのよい数にしてください');
    const w = tryA(x, y, true),
      u = tryA(x, y, false);
    if ([...w.a, ...u.a].some((q) => q && q.d > 60)) throw new UserError('とちゅうの数が、こまかい分数になります。もう少しきりのよい数にしてください');
    return { k: 'rr', x, y, dec: isDec(...v.f), as };
  },
  text: (p) => `y＝ax（${flatDom(nMx(p.x[0], p.dec), nMx(p.x[1], p.dec), [true, true], 'x')}、${flatDom(nMx(p.y[0], p.dec), nMx(p.y[1], p.dec), [true, true], 'y')}）の a`,
  ask: (p) => ({ text: `比例 $y=ax$ で、$x$ の変域が $${dom(nMx(p.x[0], p.dec), nMx(p.x[1], p.dec), [true, true], 'x')}$ のとき、$y$ の変域は $${dom(nMx(p.y[0], p.dec), nMx(p.y[1], p.dec), [true, true], 'y')}$ である。$a$ の値を求めよう。` }),
  start: () => '比例定数 $a$ を求める',
  solve: solveRr,
};
