/* 全体の数が分からないときの推定。
 *   tot   数の分かっているもの（赤玉など）が、標本にどれだけ入っていたか → 全体
 *   mark  つかまえて印をつけ、もどして、もう一度つかまえる → 全体
 *   add   色のちがう玉を加えて、よくまぜて取り出す → はじめの数 */
import { Q, qdiv, qmul, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import type { El, Scene } from '../../figure/scene.ts';
import { choose, steps, why, type Builder } from '../../kit/build.ts';
import { ctr, eq } from '../../kit/line.ts';
import { until, type Tools } from '../../kit/rng.ts';
import type { Why } from '../../kit/theme.ts';
import { rOpt, vals } from '../../kit/vals.ts';
import { fixed } from '../../math/num.ts';
import { askNum, askProp, nd, near, num, q1, rCount, rHit, roundTo, short, wd, type Nodes, type Word } from './base.ts';
import { pot, share, sheet, strips, type Bar, type PotO, type Shape } from './figs.ts';
import { PLACE, ROUND, roundAsk, roundStep, solveProp, unitOf, type Round } from './prop.ts';
import { altBars, finish } from './s-rate.ts';
import { whyAbout, whyRandom, whyRatio } from './whys.ts';

/* ---- 図：全体の数が分からないので、いつも 40 個でかく ---- */

interface Lay {
  shape: Shape;
  D: number;
  m: number;
  kk: number;
  /** 目あてのもの（赤玉・印つき）の番号 */
  hits: number[];
  f: number;
}
function layOf(n: number, k: number, shape: Shape): Lay {
  const D = 40,
    m = Math.min(n, 20),
    f = k / n,
    kk = m === n ? k : share(m, f);
  const big = share(D - m, f);
  return { shape, D, m, kk, f, hits: Array.from({ length: D }, (_, i) => i).filter((i) => (i < m ? i < kk : i - m < big)) };
}
const draw = (l: Lay, color: boolean, o: Pick<PotO, 'bag' | 'tray'> & Partial<PotO>): El[] => pot({ shape: l.shape, D: l.D, m: l.m, pen: (i) => (color && l.hits.includes(i) ? 'e' : null), ...o });
const SMALL = '（図では、数をへらしてかいてある）';
/** 赤くない物も、図では赤でかく。目あてのものだと分かるように、ことわっておく */
const small = (hit: string): string => (hit.includes('黒') ? `（図では、数をへらし、${hit}を赤でかいてある）` : SMALL);

/** 個数を読む。標本・目あての数・もとの数の、大小も確かめる */
function three(v: readonly Nodes[], iM: number, iN: number, iK: number, nm: { M: string; n: string; k: string }): { M: number; n: number; k: number } {
  const M = rCount(v[iM], nm.M),
    n = rCount(v[iN], nm.n, 1e6),
    k = rHit(v[iK], nm.k, n, nm.n);
  if (k === 0) throw new UserError(`${nm.k}が 0 だと、比例式が作れず、推定できません。標本をもっと大きくして、1 以上の数にしてください`);
  if (k > M) throw new UserError(`${nm.k}（${k}）が、${nm.M}（${M}）より多くなっています。数を見直してください`);
  return { M, n, k };
}
/** がい数にしたら 0 になる・全体が標本より小さくなるものを断る */
function rough(x: Rat, r: Round): void {
  if (roundTo(x, unitOf(r)) === 0) throw new UserError(`答えはおよそ ${short(x, 2) ? near(x) : fixed(x, 2)} で、${PLACE[r]}のがい数にすると 0 になってしまいます。${r === 'r1' ? '数を見直してください' : 'もっと細かい位までのがい数にしてください'}`);
}
/** 割合。小数第三位までで書ければ「=」、書けなければ「≒」 */
const ratio = (q: Rat): string => (short(q, 3) ? `=${nd(q)}` : `≒${fixed(q, 3)}`);
/** 目あての数が何倍か、で確かめる */
const checkBy = (M: number, k: number, part: number, x: Rat, v: number, hit: string, what: string, res: string, u: string): string => {
  const t = Q(M, k);
  return short(t, 2) ? `${hit}は、標本の $${k}$ ${u}の $${M}÷${k}=${nd(t)}$ 倍。${what}も $${nd(t)}$ 倍すると、$${part}×${nd(t)}=${nd(x)}$ ${u}。${x.d === 1 && x.n === v ? `${res}と合う` : '四捨五入した答えと合う'}！` : `${what}をもとにした${hit}の割合は、標本では $${k}÷${part}${ratio(Q(k, part))}$、全体でも $${M}÷${roundTo(x, 1)}${ratio(Q(M, Math.max(1, roundTo(x, 1))))}$。だいたい同じ！`;
};

/* ---- tot ---- */

interface Obj {
  t: string;
  place: string;
  all: string;
  hit: string;
  rest: string;
  u: string;
  shape: Shape;
  /** 「袋の中の全部の玉」「袋の中の白玉」 */
  whole: string;
  other: string;
  q: (M: number, n: number, k: number) => string;
}
const TOT = {
  ball: { t: '袋の赤玉と白玉', place: '袋の中', all: '玉', hit: '赤玉', rest: '白玉', u: '個', shape: 'ball', whole: '袋の中の全部の玉', other: '袋の中の白玉', q: (M, n, k) => `赤玉と白玉がたくさん入った袋がある。赤玉は全部で $${M}$ 個と分かっている。よくかきまぜて $${n}$ 個を取り出すと、赤玉が $${k}$ 個あった。` },
  lot: { t: '箱のくじ', place: '箱の中', all: 'くじ', hit: '当たり', rest: 'はずれ', u: '本', shape: 'box', whole: '箱の中の全部のくじ', other: '箱の中のはずれくじ', q: (M, n, k) => `箱の中に、当たりくじが $${M}$ 本と、はずれくじがたくさん入っている。よくかきまぜて $${n}$ 本を取り出すと、当たりくじが $${k}$ 本あった。` },
  clip: { t: '赤と銀のクリップ', place: '箱の中', all: 'クリップ', hit: '赤', rest: '銀', u: '個', shape: 'egg', whole: '箱の中の全部のクリップ', other: '箱の中の銀のクリップ', q: (M, n, k) => `箱の中に、赤いクリップが $${M}$ 個と、銀のクリップがたくさん入っている。よくかきまぜて $${n}$ 個を取り出すと、赤いクリップが $${k}$ 個あった。` },
  bean: { t: '黒豆と大豆', place: 'ふくろの中', all: '豆', hit: '黒豆', rest: '大豆', u: '粒', shape: 'seed', whole: 'ふくろの中の全部の豆', other: 'ふくろの中の大豆', q: (M, n, k) => `大豆がたくさん入ったふくろに、黒豆が $${M}$ 粒まざっている。よくかきまぜて $${n}$ 粒を取り出すと、黒豆が $${k}$ 粒あった。` },
} satisfies Record<string, Obj>;
type TOK = keyof typeof TOT;
const TOKS = Object.keys(TOT) as TOK[];
interface Tot {
  s: TOK;
  M: number;
  n: number;
  k: number;
  ask: 'all' | 'rest';
  r: Round;
}
const totX = (p: Pick<Tot, 'M' | 'n' | 'k' | 'ask'>): Rat => qdiv(qmul(q1(p.M), q1(p.ask === 'all' ? p.n : p.n - p.k)), q1(p.k));

/** 標本 n の中に、目あてのものが k になる、もとの数 M を作る */
function nice(t: Tools, ns: readonly number[], kmax: number, Ms: readonly number[], part: (n: number, k: number) => number, lo: number, hi: number): { M: number; n: number; k: number; r: Round } {
  return until(() => {
    const n = t.pick(ns),
      k = t.ri(2, Math.min(kmax, Math.floor(n * 0.45))),
      M = t.pick(Ms);
    if (k >= M) return null;
    const x = qdiv(qmul(q1(M), q1(part(n, k))), q1(k));
    if (num(x) < lo || num(x) > hi) return null;
    if (x.d === 1) return { M, n, k, r: 'r1' as Round };
    return t.chance(0.25) ? { M, n, k, r: (num(x) > 800 ? 'r100' : 'r10') as Round } : null;
  });
}
export const totW: Word<Tot> = {
  kind: {
    k: 'tot',
    name: '全体の数を求める',
    group: '全体の数を推定する',
    sub: '赤玉の数から、全部の数へ',
    form: '{a}\n数の分かっているものが、\n全部で {0} ある。\n{1} を取り出すと、その中に\n{2} あった。\n{b} は、およそいくつ？\n{c} のがい数で答える',
    f: [
      { name: '分かっている数', ops: '', size: 'm' },
      { name: '取り出した数', ops: '', size: 's' },
      { name: 'その中の数', ops: '', size: 's' },
    ],
    o: [
      { name: '場面', items: TOKS.map((v) => ({ v, t: TOT[v].t })) },
      {
        name: '求めるもの',
        items: [
          { v: 'all', t: '全部の数' },
          { v: 'rest', t: '残りのほうの数' },
        ],
      },
      ROUND,
    ],
    ex: [vals('tot', [60, 40, 5], ['ball', 'all', 'r1']), vals('tot', [80, 30, 6], ['bean', 'rest', 'r1']), vals('tot', [50, 45, 7], ['lot', 'all', 'r10'])],
    note: '数の分かっているものは、赤玉・当たりくじ・赤いクリップ・黒豆',
  },
  make(t) {
    const ask = t.pick(['all', 'all', 'rest'] as const);
    const p = nice(t, [20, 25, 30, 40, 50, 60], 12, [20, 30, 40, 50, 60, 80, 90, 100, 120, 150], (n, k) => (ask === 'all' ? n : n - k), 100, 1500);
    return vals('tot', [p.M, p.n, p.k], [t.pick(TOKS), ask, p.r]);
  },
  read(v) {
    const s = rOpt(v, 0, TOKS),
      ask = rOpt(v, 1, ['all', 'rest'] as const),
      r = rOpt(v, 2, ['r1', 'r10', 'r100'] as const);
    const p = { s, ask, r, ...three(v.f, 0, 1, 2, { M: '分かっている数', n: '取り出した数', k: 'その中の数' }) };
    if (p.k === p.n) throw new UserError('取り出したものが、全部同じ種類になっています。残りのほうの数が推定できないので、「その中の数」を「取り出した数」より小さくしてください');
    rough(totX(p), r);
    return p;
  },
  text: (p) => `${TOT[p.s].t}：${TOT[p.s].hit}${p.M}${TOT[p.s].u}、標本${p.n}${TOT[p.s].u}の中に${p.k}${TOT[p.s].u}`,
  ask: (p) => ({ text: `${TOT[p.s].q(p.M, p.n, p.k)}${p.ask === 'all' ? TOT[p.s].whole : TOT[p.s].other}は、およそ${p.s === 'lot' ? '何本' : p.s === 'bean' ? '何粒' : '何個'}と考えられるだろう？${roundAsk(p.r, totX(p))}` }),
  start: (p) => `${p.ask === 'all' ? TOT[p.s].whole : TOT[p.s].other}の数を推定する`,
  solve(p) {
    const T = TOT[p.s],
      { M, n, k } = p,
      u = T.u,
      rest = p.ask === 'rest',
      l = layOf(n, k, T.shape),
      b = steps(),
      name = rest ? T.other : T.whole;
    const f1 = { bag: `${T.place}の${T.all}（母集団）`, tray: `標本 ${n}${u}`, out: true, mix: 'b' };
    b.start([], { label: '図に整理する', desc: `${T.hit}が全部で $${M}$ ${u}あることは分かっている。全部の数は分からない${small(T.hit)}`, goal: `${name}の数を推定する`, fig: sheet(draw(l, true, { bag: `${T.place}：${T.hit}は ${M}${u}`, tray: '取り出す' }), `${T.hit}が ${M}${u}まざった箱の図`) });
    const sBar: Bar = rest ? { l: wd(`${T.hit} ${k}${u}`), in: wd(`${T.rest} ${n - k}${u}`) } : { l: wd(`${T.hit} ${k}${u}`), all: wd(`全部で ${n}${u}`) };
    const wBar = (x: string): Bar => (rest ? { l: wd(`${T.hit} ${M}${u}`), in: `"${T.rest} "${x}"${u}"` } : { l: wd(`${T.hit} ${M}${u}`), all: `"全部で "${x}"${u}"` });
    b.add(ctr(rest ? `"標本："#e{${wd(T.hit)}${k}}","${wd(T.rest)}${n - k}` : `"標本："#e{${wd(T.hit)}${k}}","#c{"全部"${n}}`), {
      label: '標本を取り出す',
      goal: '標本の中の数を整理する',
      desc: rest ? `標本 $${n}$ ${u}のうち${T.hit}が $${k}$ ${u}。残りの${T.rest}は $${n}-${k}=${n - k}$ ${u}` : `標本の大きさは $${n}$ ${u}。そのうち${T.hit}が $${k}$ ${u}`,
      why: whyRandom(T.shape, l.f, T.hit),
      fig: sheet([...draw(l, true, f1), ...strips(l.f, { ...sBar, hot: true }, null)], `標本 ${n}${u}のうち、${T.hit}が ${k}${u}の図`),
      quiz: rest
        ? askNum(`標本の中の${T.rest}は？`, n - k, u, [
            [n, `$${n}$ ${u}は、${T.hit}もふくめた標本の全部だよ`],
            [k, `それは、標本の中の${T.hit}の数だよ`],
            [M, `それは、${T.place}の${T.hit}の全部の数だよ`],
          ])
        : askNum('標本の大きさは？', n, u, [
            [M, `それは、${T.place}の${T.hit}の全部の数だよ`],
            [k, `それは、標本の中の${T.hit}だけの数だよ`],
            [n - k, `それは、標本の中の${T.rest}だけの数だよ`],
          ]),
    });
    const done = (x: string): Scene => sheet([...draw(l, true, f1), ...strips(l.f, sBar, { ...wBar(x), hot: true })], altBars(`${T.hit} ${k}${u}`, `${T.hit} ${M}${u}、${rest ? T.rest : '全部で'} ${x}${u}`));
    const c = rest ? n - k : n,
      left = rest ? T.rest : '全部';
    const x = solveProp(b, {
      p: ['x', q1(M), q1(c), q1(k)],
      pens: [rest ? 'k' : 'a', 'e', rest ? 'k' : 'c', 'e'],
      sayX: `${name}の数を $x$ ${u}とする`,
      descX: '求めるものを x とおく。下の帯が、母集団を表す',
      desc: `どちらも「${left}：${T.hit}」の順。左が母集団、右が標本`,
      goal: `「${left}：${T.hit}」の比を、母集団と標本で作る`,
      quiz: askProp(`「${left}：${T.hit}」の順の、正しい比例式は？`, ['x', q1(M), q1(c), q1(k)], [
        [['x', q1(M), q1(rest ? n : n - k), q1(k)], rest ? `$${n}$ は、${T.hit}もふくめた標本の全部。「${T.rest}：${T.hit}」の比だよ` : `$${n - k}$ は、${T.hit}をのぞいた数。「全部」の数とくらべよう`],
        [['x', q1(M), q1(k), q1(c)], '右の比の順が逆になっているよ。左と同じ順にそろえよう'],
        [['x', q1(n), q1(k), q1(M)], `$${M}$ は母集団、$${k}$ は標本の数。同じ比の中では、どちらかにそろえよう`],
      ]),
      why: whyRatio(T.shape, l.f, T.hit),
      figX: sheet([...draw(l, true, f1), ...strips(l.f, sBar, wBar('x'))], altBars(`${T.hit} ${k}${u}`, `${T.hit} ${M}${u}、${rest ? T.rest : '全部で'} x ${u}`)),
      bars: strips(l.f, sBar, wBar('x')),
      done,
    });
    const v = roundStep(b, x, p.r, u, done(String(roundTo(x, unitOf(p.r)))));
    finish(b, { v, u, inAll: name, fig: done(String(v)), why: whyAbout({ n, k, hit: T.hit, u, est: (j) => (M * (rest ? n - j : n)) / j, what: name }) });
    return b.done({ answer: `およそ $${v}$ ${u}`, check: checkBy(M, k, c, x, v, T.hit, left, name, u), doneGoal: '分からなかった数を、推定できた！' });
  },
};

/* ---- mark ---- */

interface Mk {
  t: string;
  place: string;
  name: string;
  u: string;
  shape: Shape;
  whole: string;
  verb: string;
  q: (M: number, n: number, k: number) => string;
  wait: string;
}
const MARK = {
  fish: { t: '池の魚', place: '池の中', name: '魚', u: '匹', shape: 'fish', whole: '池全体の魚', verb: 'つかまえる', wait: 'しばらくしてから', q: (M, n, k) => `池にいる魚の数を調べるため、$${M}$ 匹をつかまえて、全部に印をつけて池にもどした。しばらくしてから $${n}$ 匹をつかまえると、印のついた魚が $${k}$ 匹いた。` },
  turtle: { t: '湖のカメ', place: '湖の中', name: 'カメ', u: '匹', shape: 'egg', whole: '湖全体のカメ', verb: 'つかまえる', wait: '数日後に', q: (M, n, k) => `湖にいるカメの数を調べるため、$${M}$ 匹をつかまえて、こうらに印をつけて湖にもどした。数日後に $${n}$ 匹をつかまえると、印のついたカメが $${k}$ 匹いた。` },
  bug: { t: '林のカブトムシ', place: '林の中', name: 'カブトムシ', u: '匹', shape: 'egg', whole: '林全体のカブトムシ', verb: 'つかまえる', wait: '次の日に', q: (M, n, k) => `林にいるカブトムシの数を調べるため、$${M}$ 匹をつかまえて、背中に印をつけて林にもどした。次の日に $${n}$ 匹をつかまえると、印のついたものが $${k}$ 匹いた。` },
  ball: { t: '袋の白玉に印', place: '袋の中', name: '白玉', u: '個', shape: 'ball', whole: '袋の中の白玉', verb: '取り出す', wait: 'よくかきまぜてから', q: (M, n, k) => `袋の中に、白玉がたくさん入っている。$${M}$ 個を取り出して、全部に印をつけて袋にもどした。よくかきまぜてから $${n}$ 個を取り出すと、印のついた玉が $${k}$ 個あった。` },
} satisfies Record<string, Mk>;
type MKK = keyof typeof MARK;
const MKKS = Object.keys(MARK) as MKK[];
interface Mark {
  s: MKK;
  M: number;
  n: number;
  k: number;
  r: Round;
}
const WHY_WAIT = (T: Mk, l: Lay): Why =>
  why(
    'なぜ、もどしてから、時間をおくの？',
    `印をつけた${T.name}が、**全体にまんべんなく まざる**のを待つため。まざらないうちに取ると、標本がかたよる。`,
    [
      {
        play: [
          sheet(draw(l, true, { bag: '全体', tray: '標本', order: gather(l) }), `印つきの${T.name}が、1か所にかたまっている図`, 108),
          sheet(draw(l, true, { bag: '全体', tray: '標本', mix: 'c' }), `印つきの${T.name}が、全体に散らばった図`, 108),
        ],
        note: '全体に散らばれば、どこで取っても、印つきの割合が同じくらいになる',
      },
    ],
    'もどしてすぐに、同じ場所で取ると、印つきばかりになってしまう。',
  );
/** 目あてのものを、上のほうにかためるならび */
const gather = (l: Lay): number[] => {
  const o: number[] = [];
  let a = 0,
    z = l.hits.length;
  for (let i = 0; i < l.D; i++) o.push(l.hits.includes(i) ? a++ : z++);
  return o;
};
export const markW: Word<Mark> = {
  kind: {
    k: 'mark',
    name: '印をつけてもどす',
    group: '全体の数を推定する',
    sub: '池の魚など、数えきれない数',
    form: '{a}\n1回目に {0} をつかまえ、\n印をつけてもどした。\n2回目に {1} をつかまえると、\n印つきが {2} いた。\n全体は、およそいくつ？\n{b} のがい数で答える',
    f: [
      { name: '1回目の数', ops: '', size: 's' },
      { name: '2回目の数', ops: '', size: 's' },
      { name: '印つきの数', ops: '', size: 's' },
    ],
    o: [{ name: '場面', items: MKKS.map((v) => ({ v, t: MARK[v].t })) }, ROUND],
    ex: [vals('mark', [60, 40, 5], ['fish', 'r1']), vals('mark', [150, 80, 7], ['fish', 'r100']), vals('mark', [30, 24, 4], ['bug', 'r1']), vals('mark', [50, 45, 8], ['ball', 'r10'])],
  },
  make(t) {
    const p = nice(t, [20, 24, 25, 30, 36, 40, 45, 50, 60, 80], 12, [24, 30, 36, 40, 45, 50, 60, 72, 80, 100, 120, 150], (n) => n, 120, 3000);
    return vals('mark', [p.M, p.n, p.k], [t.pick(['fish', 'fish', ...MKKS]), p.r]);
  },
  read(v) {
    const s = rOpt(v, 0, MKKS),
      r = rOpt(v, 1, ['r1', 'r10', 'r100'] as const);
    const p = { s, r, ...three(v.f, 0, 1, 2, { M: '1回目の数', n: '2回目の数', k: '印つきの数' }) };
    if (p.k === p.n) throw new UserError('2回目につかまえたものが、全部 印つきになっています。まだよくまざっていないかもしれません。印つきの数を、2回目の数より小さくしてください');
    rough(Q(p.M * p.n, p.k), r);
    return p;
  },
  text: (p) => `${MARK[p.s].t}：印${p.M}${MARK[p.s].u}、2回目${p.n}${MARK[p.s].u}中${p.k}${MARK[p.s].u}`,
  ask: (p) => ({ text: `${MARK[p.s].q(p.M, p.n, p.k)}${MARK[p.s].whole}は、およそ何${MARK[p.s].u}と考えられるだろう？${roundAsk(p.r, Q(p.M * p.n, p.k))}` }),
  start: (p) => `${MARK[p.s].whole}の数を推定する`,
  solve(p) {
    const T = MARK[p.s],
      { M, n, k } = p,
      u = T.u,
      l = layOf(n, k, T.shape),
      b = steps();
    const bag = `${T.place}（全部で ？${u}）`;
    const catchW = p.s === 'ball' ? '取り出す' : 'つかまえる',
      caught = p.s === 'ball' ? '取り出した' : 'つかまえた';
    b.start([], { label: '図に整理する', desc: `全部の数は、分からない。1つずつ数えるのも、むずかしい${SMALL}`, goal: `${T.whole}の数を推定する`, fig: sheet(draw(l, false, { bag, tray: `${catchW}` }), `${T.place}に、数の分からない${T.name}がいる図`) });
    b.group({
      label: '1回目：印をつける',
      goal: '1回目に何をしたかを、図で整理する',
      desc: `$${M}$ ${u}に印をつけて、もとにもどした`,
      quiz: choose(`${T.wait}、2回目を${catchW === '取り出す' ? '取り出す' : 'つかまえる'}のは、なぜ？`, '印つきが、全体にまざるのを待つため', [
        ['印が、よく見えるようにするため', '印の見やすさではなく、標本の「かたより」に関係があるよ'],
        [`${T.name}の数を、ふやすため`, '数が変わってしまうと、正しく推定できないよ'],
        ['印つきだけを、選びやすくするため', '印つきだけを選んだら、標本がかたよってしまうよ'],
      ]),
    });
    b.step(ctr(`"印つき："#e{${M}}"${u}"`), { label: `${M} ${u}に印をつける`, desc: `${caught} $${M}$ ${u}の全部に、印をつける（赤が印つき）`, fig: sheet(draw(l, true, { bag, tray: `1回目 ${M}${u}`, outIdx: l.hits }), `1回目に ${M}${u}を${caught.replace('た', 'て')}、印をつけた図`.replace('取り出して', '取り出して')) });
    b.step([], { label: 'もどして、まぜる', desc: `印つきの $${M}$ ${u}が、全体に散らばる`, why: WHY_WAIT(T, l), fig: sheet(draw(l, true, { bag, tray: `${catchW}`, mix: 'b' }), `印つきの${T.name}が、全体に散らばった図`) });
    const f1 = { bag, tray: `2回目 ${n}${u}`, out: true, mix: 'b' };
    const sBar: Bar = { l: wd(`印つき ${k}${u}`), all: wd(`標本は全部で ${n}${u}`) };
    const wBar = (x: string): Bar => ({ l: wd(`印つき ${M}${u}`), all: `"全体は "${x}"${u}"` });
    b.add(ctr(`"標本："#c{"全部"${n}}","#e{"印つき"${k}}`), {
      label: '2回目：標本を調べる',
      goal: '標本の中に、印つきがどれだけいるかを見る',
      desc: `2回目の $${n}$ ${u}が標本。そのうち、印つきは $${k}$ ${u}`,
      why: whyRandom(T.shape, l.f, '印つき'),
      fig: sheet([...draw(l, true, f1), ...strips(l.f, { ...sBar, hot: true }, null)], `2回目の ${n}${u}のうち、印つきが ${k}${u}の図`),
      quiz: askNum('標本の大きさは？', n, u, [
        [M, 'それは、1回目に印をつけた数。標本は、2回目に取ったほうだよ'],
        [k, 'それは、標本の中の、印つきだけの数だよ'],
        [M + n, '1回目と2回目を、たす必要はないよ。割合を調べたのは、どちらかな'],
      ]),
    });
    const done = (x: string): Scene => sheet([...draw(l, true, { ...f1, bag: `${T.place}（およそ ${x}${u}）` }), ...strips(l.f, sBar, { ...wBar(x), hot: true })], altBars(`${n}${u}のうち印つき ${k}${u}`, `${x}${u}のうち印つき ${M}${u}`));
    const x = solveProp(b, {
      p: ['x', q1(M), q1(n), q1(k)],
      pens: ['a', 'e', 'c', 'e'],
      sayX: `${T.whole}の数を $x$ ${u}とする`,
      descX: `求めるものを x とおく。全体の中に、印つきは $${M}$ ${u}いる`,
      desc: 'どちらも「全部：印つき」の順。左が全体、右が標本',
      goal: '「全部：印つき」の比を、全体と標本で作る',
      quiz: askProp('「全部：印つき」の順の、正しい比例式は？', ['x', q1(M), q1(n), q1(k)], [
        [['x', q1(M), q1(n - k), q1(k)], `$${n - k}$ は、標本の中の印のない数。「全部」の数とくらべよう`],
        [['x', q1(n), q1(k), q1(M)], `1回目の $${M}$ と、2回目の印つき $${k}$ が、1つの比にまざっているよ。全体どうし・標本どうしで比を作ろう`],
        [['x', q1(M), q1(k), q1(n)], '右の比の順が逆になっているよ。左と同じ順にそろえよう'],
      ]),
      why: whyRatio(T.shape, l.f, '印つき'),
      figX: sheet([...draw(l, true, f1), ...strips(l.f, sBar, wBar('x'))], altBars(`${n}${u}のうち印つき ${k}${u}`, `x ${u}のうち印つき ${M}${u}`)),
      bars: strips(l.f, sBar, wBar('x')),
      done,
    });
    const v = roundStep(b, x, p.r, u, done(String(roundTo(x, unitOf(p.r)))));
    finish(b, { v, u, inAll: T.whole, fig: done(String(v)), why: whyAbout({ n, k, hit: '印つき', u, est: (j) => (M * n) / j, what: '全体' }), quiz: x.d === 1 });
    return b.done({ answer: `およそ $${v}$ ${u}`, check: checkBy(M, k, n, x, v, '印つき', '標本の全部', T.whole, u), doneGoal: '数えきれない数を、推定できた！' });
  },
};

/* ---- add ---- */

interface Ad {
  t: string;
  base: string;
  extra: string;
  u: string;
  shape: Shape;
  place: string;
  q: (R: number, n: number, k: number) => string;
}
const ADD = {
  ball: { t: '白玉に赤玉', base: '白玉', extra: '赤玉', u: '個', shape: 'ball', place: '袋', q: (R, n, k) => `袋の中に、白玉だけがたくさん入っている。この袋に、同じ大きさの赤玉を $${R}$ 個加えて、よくかきまぜた。そこから $${n}$ 個を無作為に取り出すと、赤玉が $${k}$ 個あった。` },
  stone: { t: '白い石に黒い石', base: '白い石', extra: '黒い石', u: '個', shape: 'egg', place: '箱', q: (R, n, k) => `箱の中に、白い石だけがたくさん入っている。この箱に、同じ大きさの黒い石を $${R}$ 個加えて、よくかきまぜた。そこから $${n}$ 個を無作為に取り出すと、黒い石が $${k}$ 個あった。` },
  rice: { t: '米に色つきの米', base: '白い米', extra: '赤い米', u: '粒', shape: 'seed', place: '入れ物', q: (R, n, k) => `入れ物の中に、白い米がたくさん入っている。この中に、赤く色をつけた米を $${R}$ 粒加えて、よくかきまぜた。そこから $${n}$ 粒を無作為に取り出すと、赤い米が $${k}$ 粒あった。` },
  bean: { t: '大豆にあずき', base: '大豆', extra: 'あずき', u: '粒', shape: 'seed', place: 'びん', q: (R, n, k) => `びんの中に、大豆がたくさん入っている。このびんに、あずきを $${R}$ 粒加えて、よくかきまぜた。そこから $${n}$ 粒を無作為に取り出すと、あずきが $${k}$ 粒あった。` },
} satisfies Record<string, Ad>;
type ADK = keyof typeof ADD;
const ADKS = Object.keys(ADD) as ADK[];
interface Add {
  s: ADK;
  R: number;
  n: number;
  k: number;
  how: 'part' | 'whole';
  r: Round;
}
const addX = (p: Pick<Add, 'R' | 'n' | 'k'>): Rat => Q(p.R * (p.n - p.k), p.k);
const whySame = (T: Ad): Why =>
  why('加えたものも、同じ大きさにするのは、なぜ？', `大きさや重さがちがうと、${T.extra}だけ下にしずんだり、つかみやすかったりする。すると、**同じように選ばれなくなる**。`, [
    { text: `「${T.extra}も${T.base}も、同じように選ばれる」ようにして、はじめて、標本の割合が全体の割合と同じとみてよい。` },
    { lines: ctr('"よくまぜる"→"無作為に取る"→"割合は、だいたい同じ"') },
  ]);
export const addW: Word<Add> = {
  kind: {
    k: 'add',
    name: 'ちがう色を加える',
    group: '全体の数を推定する',
    sub: '白玉の袋に、赤玉を加える',
    form: '{a} を {0} 加えて、\nよくかきまぜた。\nそこから {1} を取り出すと、\n加えたものが {2} あった。\nはじめに入っていた数は？\n{b} の比で解き、\n{c} のがい数で答える',
    f: [
      { name: '加えた数', ops: '', size: 's' },
      { name: '取り出した数', ops: '', size: 's' },
      { name: 'その中の、加えたものの数', ops: '', size: 's' },
    ],
    o: [
      { name: '場面', items: ADKS.map((v) => ({ v, t: ADD[v].t })) },
      {
        name: '解き方',
        items: [
          { v: 'part', t: 'はじめのもの：加えたもの' },
          { v: 'whole', t: '全部：加えたもの' },
        ],
      },
      ROUND,
    ],
    ex: [vals('add', [100, 30, 4], ['ball', 'part', 'r1']), vals('add', [60, 40, 5], ['stone', 'whole', 'r1']), vals('add', [200, 70, 9], ['bean', 'part', 'r100'])],
  },
  make(t) {
    const p = nice(t, [20, 24, 25, 30, 36, 40, 45, 50, 60], 10, [20, 30, 40, 50, 60, 80, 100, 120, 150, 200], (n, k) => n - k, 100, 2500);
    return vals('add', [p.M, p.n, p.k], [t.pick(ADKS), t.pick(['part', 'whole']), p.r]);
  },
  read(v) {
    const s = rOpt(v, 0, ADKS),
      how = rOpt(v, 1, ['part', 'whole'] as const),
      r = rOpt(v, 2, ['r1', 'r10', 'r100'] as const);
    const { M, n, k } = three(v.f, 0, 1, 2, { M: '加えた数', n: '取り出した数', k: 'その中の、加えたものの数' });
    if (k === n) throw new UserError('取り出したものが、全部 加えたものになっています。はじめのものの数が推定できないので、もっと小さい数にしてください');
    const p = { s, how, r, R: M, n, k };
    rough(addX(p), r);
    return p;
  },
  text: (p) => `${ADD[p.s].t}を${p.R}${ADD[p.s].u}加え、${p.n}${ADD[p.s].u}中${p.k}${ADD[p.s].u}`,
  ask: (p) => ({ text: `${ADD[p.s].q(p.R, p.n, p.k)}はじめに入っていた${ADD[p.s].base}は、およそ何${ADD[p.s].u}と考えられるだろう？${roundAsk(p.r, addX(p))}` }),
  start: (p) => `はじめに入っていた${ADD[p.s].base}の数を推定する`,
  solve(p) {
    const T = ADD[p.s],
      { R, n, k } = p,
      u = T.u,
      w = n - k,
      whole = p.how === 'whole',
      l = layOf(n, k, T.shape),
      b = steps();
    const bag0 = `${T.place}：${T.base}だけ（？${u}）`,
      bag = `${T.place}：${T.base}と${T.extra}`;
    b.start([], { label: '図に整理する', desc: `${T.base}の数は分からない。そこで、数の分かっている${T.extra}を加える${small(T.extra)}`, goal: `はじめに入っていた${T.base}の数を推定する`, fig: sheet(draw(l, true, { bag: bag0, tray: `加える ${T.extra} ${R}${u}`, outIdx: l.hits }), `${T.base}だけの${T.place}と、これから加える${T.extra} ${R}${u}の図`) });
    b.group({
      label: `${T.extra}を加えてまぜる`,
      goal: '加えたあと、何がいくつあるかを整理する',
      desc: `${T.place}の中は、はじめの${T.base}と、加えた${T.extra} $${R}$ ${u}`,
      quiz: choose(`加えたあとの${T.place}の中の、全部の数は？`, `はじめの${T.base} ＋ $${R}$ ${u}`, [
        [`はじめの${T.base}と同じ`, `${T.extra}も、中に入ったよ。加えた分だけ、ふえているね`],
        [`はじめの${T.base} − $${R}$ ${u}`, '取り出したのではなく、加えたよ'],
        [`$${R}$ ${u}`, `それは、加えた${T.extra}だけの数だよ`],
      ]),
    });
    b.step(ctr(`"全部"="はじめの${T.base}"+#e{${R}}`), { label: 'よくかきまぜる', desc: `${T.extra}が、全体に散らばるようにする`, why: whySame(T), fig: sheet(draw(l, true, { bag, tray: '取り出す', mix: 'b' }), `${T.extra}が全体に散らばった図`) });
    const f1 = { bag, tray: `標本 ${n}${u}`, out: true, mix: 'b' };
    const sBar: Bar = whole ? { l: wd(`${T.extra} ${k}${u}`), all: wd(`全部で ${n}${u}`) } : { l: wd(`${T.extra} ${k}${u}`), in: wd(`${T.base} ${w}${u}`) };
    const wBar = (x: string, y: string = ''): Bar => (whole ? { l: wd(`${T.extra} ${R}${u}`), all: `"全部で "${x}"${u}"`, ...(y ? { in: `"${T.base} "${y}"${u}"` } : {}) } : { l: wd(`${T.extra} ${R}${u}`), in: `"${T.base} "${x}"${u}"` });
    b.add(ctr(whole ? `"標本："#c{"全部"${n}}","#e{${wd(T.extra)}${k}}` : `"標本：${T.base}"${n}-${k}=${w}","#e{${wd(T.extra)}${k}}`), {
      label: '標本を調べる',
      goal: whole ? `標本の中の、全部の数と${T.extra}の数を見る` : `標本の中の、${T.base}と${T.extra}の数を出す`,
      desc: whole ? `標本の $${n}$ ${u}のうち、${T.extra}は $${k}$ ${u}` : `標本の $${n}$ ${u}から、${T.extra}の $${k}$ ${u}をひくと、${T.base}は $${w}$ ${u}`,
      why: whyRandom(T.shape, l.f, T.extra),
      fig: sheet([...draw(l, true, f1), ...strips(l.f, { ...sBar, hot: true }, null)], `標本 ${n}${u}のうち、${T.extra}が ${k}${u}の図`),
      quiz: whole
        ? askNum('標本の大きさは？', n, u, [
            [R, `それは、加えた${T.extra}の数だよ`],
            [k, `それは、標本の中の${T.extra}だけの数だよ`],
            [w, `それは、標本の中の${T.base}だけの数だよ`],
          ])
        : askNum(`標本の中の${T.base}は？`, w, u, [
            [n, `$${n}$ ${u}の中には、${T.extra}もまじっているよ`],
            [k, `それは、標本の中の${T.extra}の数だよ`],
            [n + k, `$${n}$ ${u}の中に${T.extra}が入っているから、たすのではないよ`],
          ]),
    });
    const x0 = addX(p),
      v = roundTo(x0, unitOf(p.r));
    const alt = (x: string): string => altBars(`${T.extra} ${k}${u}、${T.base} ${w}${u}`, whole ? `全部で ${x}${u}、${T.extra} ${R}${u}` : `${T.extra} ${R}${u}、${T.base} ${x}${u}`);
    const done = (x: string, y?: string): Scene => sheet([...draw(l, true, f1), ...strips(l.f, sBar, { ...wBar(x, y), hot: true })], alt(x));
    const c = whole ? n : w,
      left = whole ? '全部' : T.base;
    const x = solveProp(b, {
      p: ['x', q1(R), q1(c), q1(k)],
      pens: whole ? ['a', 'e', 'c', 'e'] : ['k', 'e', 'k', 'e'],
      sayX: whole ? `**加えたあと**の全部の数を $x$ ${u}とする` : `はじめに入っていた${T.base}を $x$ ${u}とする`,
      descX: whole ? `x は、${T.base}と${T.extra}を合わせた数。${T.base}だけの数ではないことに注意` : '求めるものを x とおく。下の帯が、全体を表す',
      desc: `どちらも「${left}：${T.extra}」の順。左が${T.place}の中、右が標本`,
      goal: `「${left}：${T.extra}」の比を、${T.place}の中と標本で作る`,
      quiz: askProp(`「${left}：${T.extra}」の順の、正しい比例式は？`, ['x', q1(R), q1(c), q1(k)], [
        [['x', q1(R), q1(whole ? w : n), q1(k)], whole ? `$${w}$ は${T.base}だけの数。「全部」の数とくらべよう` : `$${n}$ は、${T.extra}もふくめた標本の全部。「${T.base}：${T.extra}」の比だよ`],
        [['x', q1(R), q1(k), q1(c)], '右の比の順が逆になっているよ。左と同じ順にそろえよう'],
        [['x', q1(n), q1(k), q1(R)], `加えた $${R}$ と、標本の $${k}$ が、1つの比にまざっているよ`],
      ]),
      why: whyRatio(T.shape, l.f, T.extra),
      figX: sheet([...draw(l, true, f1), ...strips(l.f, sBar, wBar('x'))], alt('x ')),
      bars: strips(l.f, sBar, wBar('x')),
      done,
    });
    if (whole) subtract(b, { x, R, T, fig: done(near(x), near(qsub(x, q1(R)))) });
    const v2 = roundStep(b, x0, p.r, u, whole ? done(near(x), String(v)) : done(String(v)));
    finish(b, { v: v2, u, inAll: `はじめに入っていた${T.base}`, fig: whole ? done(near(x), String(v2)) : done(String(v2)), why: whyAbout({ n, k, hit: T.extra, u, est: (j) => (R * (n - j)) / j, what: T.base }), quiz: !whole && x0.d === 1 });
    const tot = Q(R * n, k);
    return b.done({
      answer: `およそ $${v2}$ ${u}`,
      check: whole
        ? checkBy(R, k, w, x0, v2, T.extra, T.base, `はじめの${T.base}`, u)
        : tot.d === 1
          ? `全部の数で考えても、加えたあとは $${R}×[${n}/${k}]=${nd(tot)}$ ${u}。加えた $${R}$ ${u}をひくと、$${nd(tot)}-${R}=${nd(x0)}$ ${u}で、同じ数になる！`
          : checkBy(R, k, w, x0, v2, T.extra, T.base, `はじめの${T.base}`, u),
      doneGoal: 'はじめの数を、推定できた！',
    });
  },
};
/** 全部の数から、加えた分をひく */
function subtract(b: Builder, o: { x: Rat; R: number; T: Ad; fig: Scene }): void {
  const { x, R, T } = o,
    r = qsub(x, q1(R));
  b.add(eq(`"はじめの${T.base}"`, `${nd(x)}-#e{${R}}=${nd(r)}`), {
    label: '加えた分をひく',
    goal: `全部の数から、はじめの${T.base}だけの数を出す`,
    desc: `$x$ には、加えた${T.extra} $${R}$ ${T.u}がふくまれている`,
    fig: o.fig,
    why: why(`なぜ、${R} をひくの？`, `$x$ は、**加えたあと**の全部の数。知りたいのは、加える**前**の${T.base}の数。`, [{ lines: [ctr(`"全部"="${T.base}"+"加えた${T.extra}"`), ctr(`"${T.base}"="全部"-"加えた${T.extra}"`)] }, { fig: o.fig, note: `帯の赤い部分（加えた${T.extra}）をのぞいた残りが、${T.base}` }], '方程式の答えを、そのまま問題の答えにしないようにしよう。x が何の数だったか、たしかめよう。'),
    quiz: choose(`はじめの${T.base}の数を出すには？`, `$x$ から、加えた $${R}$ ${T.u}をひく`, [
      ['$x$ が、そのまま答え', `$x$ は何の数だったかな。${T.extra}も入っているよ`],
      [`$x$ に、加えた $${R}$ ${T.u}をたす`, `$x$ は、もう加えたあとの数だよ`],
    ]),
  });
}
