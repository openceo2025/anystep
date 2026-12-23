/* 連続する数・奇数と偶数・けたの数の、性質の証明。
 *   cons2・cons3・cons4  連続する2つ・3つ・4つの数
 *   odds                 奇数・偶数の積、奇数の2乗
 *   dig                  2けたの数と、十の位・一の位を入れかえた数
 *   fastp                2けたの速算（35²・42×48）のしくみ
 *   chg                  条件を変える（5ずつ大きくなる3つの整数 など）。会話の形で出す */
import { UserError } from '../../core/step.ts';
import { AreaFig } from '../../figure/areafig.ts';
import { at, boxAt, paper } from '../../figure/chart.ts';
import { seg, txt, type El, type Scene } from '../../figure/scene.ts';
import { termsOf } from '../../kit/algebra.ts';
import { choose, steps, why, type Ng } from '../../kit/build.ts';
import { calc, calc0, say } from '../../kit/line.ts';
import type { KitSolution, Quiz, Why } from '../../kit/theme.ts';
import { rInt, rOpt, vals } from '../../kit/vals.ts';
import { chooseVal } from '../../kit/value.ts';
import { Proof, sqMx, par, type FigStep, type Job, type Part, type Piece } from './core.ts';
import { inT, Lfig, pmFig, R, rectEl, ringFig, sqRow, unit } from './figs.ts';
import { prove, seeMul, type Spec } from './prove.ts';
import { tab, whyFactor, whyOddPair, whySheet, whyStep } from './whys.ts';

export type Ty = 'int' | 'even' | 'odd';
const TY: Record<Ty, string> = { int: '整数', even: '偶数', odd: '奇数' };
const T = termsOf;
const TY_ITEMS = (['int', 'even', 'odd'] as const).map((v) => ({ v, t: TY[v] }));

/** 式の形 an+b に、n の値を入れる */
const at1 = (s: string, n: number): number => {
  const m = /^(\d*)n(?:([+-])(\d+))?$/.exec(s)!;
  return (m[1] ? Number(m[1]) : 1) * n + (m[2] ? (m[2] === '-' ? -1 : 1) * Number(m[3]) : 0);
};
const NAMES: Record<number, Record<Ty, string[]>> = {
  2: { int: ['n', 'n+1'], even: ['2n', '2n+2'], odd: ['2n-1', '2n+1'] },
  3: { int: ['n-1', 'n', 'n+1'], even: ['2n-2', '2n', '2n+2'], odd: ['2n-1', '2n+1', '2n+3'] },
  4: { int: ['n', 'n+1', 'n+2', 'n+3'], even: ['2n', '2n+2', '2n+4', '2n+6'], odd: ['2n-1', '2n+1', '2n+3', '2n+5'] },
};
const joinN = (ns: readonly string[]): string => ns.map((s) => `$${s}$`).join('、');

function lettersOf(k: number, ty: Ty): Spec['letters'] {
  const ns = NAMES[k][ty],
    kind = TY[ty],
    step = ty === 'int' ? 1 : 2;
  const bad: Ng[] = [];
  if (ty !== 'int') {
    bad.push([joinN(NAMES[k].int), `$n=5$ を入れて、連続する${kind}になるか、たしかめよう`]);
    bad.push([joinN(ns.map((_, i) => (i ? `2n${ty === 'odd' ? '+' + (i + 1) : '+' + i}` : ty === 'odd' ? '2n+1' : '2n'))), `連続する${kind}は、いくつずつ大きくなるかな？`]);
    bad.push([joinN(['2m', '2n', '2k', '2l'].slice(0, k).map((s) => s + (ty === 'odd' ? '+1' : ''))), '文字がべつべつだと、「連続する」にならないよ。2つの数の関係を式に入れよう']);
  } else {
    bad.push([joinN(['n', '2n', '3n', '4n'].slice(0, k)), '$n=5$ を入れて、連続する整数になるか、たしかめよう']);
    bad.push([joinN(['m', 'n', 'k', 'l'].slice(0, k)), '文字がべつべつだと、「連続する」にならないよ。2つの数の関係を式に入れよう']);
    if (k > 2) bad.push([joinN(['n', 'n+2', 'n+4', 'n+6'].slice(0, k)), '連続する整数は、いくつずつ大きくなるかな？']);
  }
  const mid = k === 3 && ty !== 'odd';
  return {
    lines: [`$n$ を整数とすると、`, `連続する${k}つの${kind}は、`, `${joinN(ns)} と表せる。`],
    desc: ty === 'int' ? (mid ? 'まん中の数を $n$ とおくと、両はしは $n-1$ と $n+1$。計算がすっきりする' : '連続する整数は、1ずつ大きくなる') : ty === 'even' ? (mid ? 'まん中の偶数を $2n$ とおくと、両はしは $2n-2$ と $2n+2$' : '偶数は $2n$。連続する偶数は、2ずつ大きくなる') : '奇数は、2の倍数（偶数）と $1$ だけちがう数。連続する奇数は、2ずつ大きくなる',
    quiz: choose(`連続する${k}つの${kind}を、文字で表すと？`, joinN(ns), bad),
    why: ty === 'odd' && k === 2 ? whyOddPair() : mid ? whyMid(ty) : whyStep(k === 2 ? ['小さい数', '大きい数'] : ns.map((_, i) => `${i + 1}つめ`), step, kind, (n) => ns.map((s) => at1(s, n))),
  };
}
function whyMid(ty: Ty): Why {
  const m = ty === 'int' ? 'n' : '2n',
    d = ty === 'int' ? '1' : '2';
  return why('なぜ、まん中の数を基準にするの？', `両はしの数が、まん中から**同じだけ**はなれている。積をつくると、和と差の積の公式が使える。`, [
    { lines: [calc0(`(${m}-${d})(${m}+${d})=${sqMx(m)}-${d}^2`)], note: 'まん中を基準にしたとき。項が2つですむ' },
    { lines: [calc0(ty === 'int' ? 'n(n+2)=n^2+2n' : '2n(2n+4)=4n^2+8n')], note: '小さい数を基準にしたとき。証明はできるけれど、項がふえやすい' },
  ]);
}

type Rel2 = 'sd' | 'ss' | 'p1';
type Rel3 = 'mid' | 'ends' | 'ss' | 'p1';
const REL2: Record<Rel2, string> = { sd: '大きい数の2乗−小さい数の2乗', ss: '2つの数の2乗の和', p1: '2つの数の積＋1' };
const REL3: Record<Rel3, string> = { mid: 'まん中の数の2乗−両はしの数の積', ends: '最大の数の2乗−最小の数の2乗', ss: '3つの数の2乗の和', p1: '両はしの数の積＋1' };

/** 例につかう n。数が小さすぎず、図のます目が数えられる大きさ */
const exN: Record<string, number[]> = { '2int': [4, 7, 10], '2even': [2, 4, 6], '2odd': [3, 4, 6], '3int': [4, 7, 10], '3even': [3, 4, 6], '3odd': [2, 4, 6], '4int': [2, 4, 7], '4even': [1, 2, 4], '4odd': [1, 2, 4] };

/** 1つの例の計算：途中の値も書く */
function rowOf(ps: readonly Piece[], n: number): { row: string; v: number } {
  let a = '',
    m = '',
    v = 0;
  ps.forEach((p, i) => {
    const sg = p.s === -1 ? '-' : i ? '+' : '';
    let x: number;
    if (p.t !== undefined) {
      x = Number(p.t);
      a += sg + p.t;
    } else if (p.sq !== undefined) {
      const q = at1(p.sq, n);
      x = q * q;
      a += `${sg}${q}^2`;
    } else {
      const [f, g] = [at1(p.f!, n), at1(p.g!, n)];
      x = f * g;
      a += `${sg}${f}×${g}`;
    }
    m += sg + x;
    v += (p.s ?? 1) * x;
  });
  return { row: `${a}=${m}=${v}`, v };
}

/* ---- 図 ---- */

/** 大きい数の2乗 − 小さい数の2乗 */
function diffFigs(B: string, S: string, n0: number, o: { len: string; strip: string; total: string }, what: string): Spec['figs'] {
  const [b, s] = [at1(B, n0), at1(S, n0)];
  const alt = (x: string): string => `${what}。${x}`;
  const u = (x: string): string => x.replace(/-/g, '−').replace(/\+/g, '＋');
  if (b - s === 1) {
    const g = (st: 0 | 1 | 2, L: Parameters<typeof Lfig>[3], a: string): FigStep => Lfig(b, s, st, L, alt(a));
    return {
      start: g(0, { big: `${b}`, small: `${s}` }, `1辺 ${b} の正方形の中に、1辺 ${s} の正方形`),
      ex: g(1, { big: `${b}`, small: `${s}`, strip: [`${b}`, `${s}`] }, `正方形をひいた残りの、${b} ますの帯と ${s} ますの帯`),
      let: g(0, { big: B, small: S }, `1辺 ${u(B)} の正方形の中に、1辺 ${u(S)} の正方形`),
      exp: g(1, { big: B, small: S }, `1辺 ${u(S)} の正方形をとった、L の形`),
      sum: g(2, { big: B, small: S, sum: '2n+1' }, 'L の形を切って、1本の帯にした図'),
      shape: { fig: Lfig(b, s, 2, { big: B, small: S, strip: [B, S], sum: `(${B})+${S}` }, alt('帯の長さは、2つの数の和')).fig },
    };
  }
  const g = (st: 0 | 1 | 2, L: Parameters<typeof ringFig>[3], a: string): FigStep => ringFig(b, s, st, L, alt(a));
  return {
    start: g(0, { big: `${b}`, small: `${s}` }, `1辺 ${b} の正方形の中に、1辺 ${s} の正方形`),
    ex: g(1, { big: `${b}`, small: `${s}`, len: `${(b + s) / 2}` }, '小さい正方形をとった残りを、同じ大きさの4本の帯に分けた図'),
    let: g(0, { big: B, small: S }, `1辺 ${u(B)} の正方形の中に、1辺 ${u(S)} の正方形`),
    exp: g(1, { big: B, small: S }, '小さい正方形をとった残りを、同じ大きさの4本の帯に分けた図'),
    sum: g(2, { big: B, small: S, len: o.len }, `帯を4本ならべた図。1本の長さは ${u(o.len)}`),
    shape: { fig: ringFig(b, s, 2, { big: B, small: S, len: o.len, strip: o.strip, total: o.total }, alt(`帯1本の面積は ${u(o.strip)}`)).fig },
  };
}
/** まん中の数の正方形と、両はしの数の長方形 */
function midFigs(lo: string, mid: string, hi: string, n0: number, d: number, plus: boolean, what: string): Spec['figs'] {
  const m = at1(mid, n0);
  const a = (x: string): string => `${what}。${x}`;
  const L = { mid, lo, hi },
    E = { mid: `${m}`, lo: `${m - d}`, hi: `${m + d}` };
  const full = plus && d === 1;
  return {
    start: { fig: pmFig(m, d, 0, E, a(`たて ${m - d}、よこ ${m + d} の長方形`)).fig },
    ex: pmFig(m, d, full ? 2 : 1, { ...E, hole: full ? '+1' : `${d * d}` }, a(`長方形のはしを動かすと、1辺 ${m} の正方形に近い形になる`)),
    let: { fig: pmFig(m, d, 0, L, a('両はしの数を、たてとよこにした長方形')).fig },
    sum: pmFig(m, d, 1, { ...L, hole: d > 1 ? '"欠け"' : undefined }, a('長方形のはしを切って、下に動かした図')),
    shape: full ? pmFig(m, d, 2, { ...L, hole: '+1', area: sqMx(mid) }, a('欠けた角に 1 をたすと、ちょうど正方形になる')) : undefined,
    end: full ? undefined : pmFig(m, d, 1, { ...L, hole: `${d * d}` }, a(`欠けた角の面積は ${d * d}`)),
  };
}
const noTween = (f: FigStep | undefined): FigStep | undefined => (f ? { fig: f.fig } : undefined);
function ssFigs(ns: readonly string[], n0: number, areas: readonly string[], what: string): Spec['figs'] {
  const it = ns.map((s) => at1(s, n0));
  const f = (side: (i: number) => string, area?: (i: number) => string, hot?: boolean): FigStep => ({ fig: sqRow(it.map((n, i) => ({ n, side: side(i), area: area?.(i) })), `${what}。1辺 ${it.join('、')} の正方形をならべた図`, { hot }) });
  return {
    start: f((i) => `${it[i]}`),
    ex: f((i) => `${it[i]}`, (i) => `${it[i] ** 2}`),
    let: f((i) => ns[i]),
    set: f((i) => ns[i], (i) => sqMx(ns[i])),
    exp: f((i) => ns[i], (i) => areas[i], true),
    sum: f((i) => ns[i], (i) => areas[i]),
  };
}
/** 長方形から長方形をひいた L の形（4つの数の、2つずつの積の差） */
function rectL(w: number, h: number, W: number, H: number, st: 0 | 1 | 2, L: { w: string; h: string; W: string; H: string; strip?: [string, string] }, alt: string): Scene {
  const u = unit(W, 150, 22),
    x = 88,
    y = 26;
  const X = W * u,
    Y = H * u,
    a = w * u,
    c = h * u;
  const top = R(x, y, X, Y - c),
    side = R(x + a, y + Y - c, X - a, c),
    inn = R(x, y + Y - c, a, c);
  const g = (p: number, q: number): { n?: [number, number] } => (u >= 6 ? { n: [p, q] } : {});
  const els: (El | null)[] = [];
  if (!st) els.push(...rectEl('b', R(x, y, X, Y), { pen: 'a', fill: 0.14, ...g(W, H) }), ...rectEl('s', inn, { pen: 'b', fill: 0.3 }));
  else els.push(...rectEl('s', inn, { pen: 'g', fill: 0, dash: true, o: 0.7 }), ...rectEl('p', top, { pen: 'c', fill: 0.26, hot: st === 2, ...g(W, H - h) }), ...rectEl('q', side, { pen: 'd', fill: 0.26, hot: st === 2, ...g(W - w, h) }));
  if (st === 2 && L.strip) els.push(inT('tp', top, L.strip[0], { pen: 'c', max: 14, box: true }), inT('tq', side, L.strip[1], { pen: 'd', max: 14, box: true }));
  els.push(txt('lW', at(x + X / 2, y - 12), L.W, { size: 14.5, pen: 'a' }), txt('lH', at(x - 8, y + (Y - c) / 2 + (Y - c < 24 ? 0 : 0)), L.H, { size: 14.5, pen: 'a', anchor: 'r' }));
  els.push(txt('lw', at(x + a / 2, y + Y + 13), L.w, { size: 14.5, pen: 'b' }), txt('lh', at(x - 8, y + Y - c / 2 + 4), L.h, { size: 14.5, pen: 'b', anchor: 'r' }));
  return paper(els, y + Y + 26, alt);
}

/* ---- 連続する2つ ---- */

const askQ = (head: string, tail = ''): string => `${head}は、どんな数になるだろうか。${tail}\n文字を使って証明しよう。`;
const setQ = (ps: string, ngs: (Ng | null | false)[]): Quiz[] => chooseVal('問題の言葉を、式にすると？', `$${ps}$`, ngs);

function cons2(ty: Ty, rel: Rel2): Spec {
  const ns = NAMES[2][ty],
    [S, B] = ns,
    kind = TY[ty];
  const N2 = `連続する2つの${kind}`;
  const ps: Piece[] = rel === 'sd' ? [{ sq: B }, { s: -1, sq: S }] : rel === 'ss' ? [{ sq: S }, { sq: B }] : [{ f: S, g: B }, { t: '1' }];
  const ex = exN['2' + ty].map((n) => rowOf(ps, n));
  const n0 = exN['2' + ty][0];
  const letters = lettersOf(2, ty);
  const what = rel === 'sd' ? `${N2}の2乗の差` : rel === 'ss' ? `${N2}の2乗の和` : `${N2}の積に 1 をたした数`;
  const base = { what, letters, ex, startDesc: `たとえば、$${at1(S, n0)}$ と $${at1(B, n0)}$ でためす。図の四角のますを数えてみよう`, ask: askQ(rel === 'sd' ? `${N2}で、大きい数の2乗から小さい数の2乗をひいた差` : what) };
  const chk = (f: (v: number) => string): string => {
    const r = rowOf(ps, 20);
    return `例に出ていない $n=20$ でも試すと、$${r.row}$。${f(r.v)}`;
  };
  if (rel === 'sd') {
    const set: Spec['set'] = {
      head: '大きい数の2乗から、小さい数の2乗をひくと、',
      ps,
      desc: '「〜の2乗から〜の2乗をひく」を、順番どおりに式にする',
      quiz: setQ(`${sqMx(B)}-${sqMx(S)}`, [
        [`$${sqMx(S)}-${sqMx(B)}$`, 'どちらから、どちらをひくのかな？'],
        [`$\\{(${B})-${par(S)}\\}^2$`, 'それは「差の2乗」。いまほしいのは「2乗の差」だよ'],
        [`$(${B})^2+${sqMx(S)}$`, '「差」だから、たすのではなくて？'],
      ]),
    };
    if (ty === 'int')
      return {
        ...base,
        set,
        ends: '2つの数の和に等しい',
        is: '2つの数の和',
        see: { q: `例の答え $${ex.map((x) => x.v).join(', ')}$ は、もとの2つの数の何？`, ok: '2つの数の和', ng: [['2つの数の積', `$${n0}×${n0 + 1}$ を計算して、くらべてみよう`], ['大きい数の2倍', `$${n0 + 1}×2$ を計算して、くらべてみよう`], ['いつも同じ数', '3つの答えは、ぜんぶちがうね']], desc: `$${n0}+${n0 + 1}=${ex[0].v}$。どの例も、答えが2つの数の和になっている` },
        goal: {
          t: 'form',
          form: 'n+(n+1)',
          label: '2つの数の和の形にする',
          desc: '$2n+1$ を、$n$ と $n+1$ の和に分けて書く',
          ng: [['$n(n+1)$', 'それは2つの数の積だよ'], ['$2(n+1)$', '展開して、$2n+1$ にもどるかな？'], ['$n+n+2$', 'まとめると、$2n+1$ にもどるかな？']],
          why: why('なぜ、わざわざ分けて書くの？', '「2つの数の和に等しい」と言いたいから。小さい数 $n$ と、大きい数 $n+1$ が見える形にする。', [{ fig: Lfig(5, 4, 2, { big: 'n+1', small: 'n', strip: ['n+1', 'n'], sum: '2n+1' }, '長さ n＋1 の帯と、長さ n の帯をつないだ図').fig!, note: '帯の長さは $n+1$ と $n$。つなぐと、2つの数の和' }]),
          reason: ['$n+(n+1)$ は、小さい数と大きい数の和である。'],
        },
        answer: '2つの数の和に等しい',
        check: chk((v) => `$20+21=${v}$ で、たしかに和と同じ`),
        figs: diffFigs(B, S, n0, { len: 'n', strip: 'n', total: '' }, what),
        wrongEnds: [[`${what}は、2つの数の積に等しい`, '最後の式は、たし算の形だよ'], [`${what}は、奇数の2乗になる`, '最後の式を、言葉で読んでみよう']],
      };
    const odd = ty === 'odd';
    return {
      ...base,
      set,
      ends: odd ? '8の倍数になる' : '4の倍数になる',
      is: odd ? '8の倍数' : '4の倍数',
      see: { ok: odd ? '8の倍数' : '4の倍数', ng: seeMul(ex, odd ? 8 : 4, [16, 3, 5, 12, 10, 8]), desc: odd ? `$8×3$、$8×4$、$8×6$。どれも 8 の倍数` : `$4×5$、$4×9$、$4×13$。どれも 4 の倍数` },
      goal: { t: 'shape', sh: { t: 'mul', k: odd ? 8 : 4, inner: odd ? 'n' : '2n+1' } },
      shapeDesc: odd ? '$8n$ は、$8×n$ の × を省いた形。もう 8×(整数) になっている' : '長さ $2n+1$ の帯が4本。$4$ をかっこの外に出す',
      answer: odd ? '8の倍数になる' : '4の倍数になる',
      check: chk((v) => (odd ? `$8×${v / 8}$ で、たしかに 8 の倍数` : `$4×${v / 4}$ で、たしかに 4 の倍数`)) + `。和と差の積で $${odd ? '4n×2=8n' : '(4n+2)×2=8n+4'}$ としても、同じ式になる`,
      figs: diffFigs(B, S, n0, odd ? { len: '2n', strip: '2n', total: '2n×4' } : { len: '2n+1', strip: '2n+1', total: '4(2n+1)' }, what),
    };
  }
  if (rel === 'ss') {
    const set: Spec['set'] = {
      head: '2つの数の2乗の和は、',
      ps,
      desc: '1つずつ2乗してから、たす',
      quiz: setQ(`${sqMx(S)}+${sqMx(B)}`, [
        [`$\\{${par(S)}+(${B})\\}^2$`, 'それは「和の2乗」。いまほしいのは「2乗の和」だよ'],
        [`$${par(S)}+(${B})$`, '2乗を、わすれていないかな？'],
        [`$${sqMx(B)}-${sqMx(S)}$`, '「和」だから、ひくのではなくて？'],
      ]),
    };
    const areas = ty === 'int' ? ['n^2', 'n^2+2n+1'] : ty === 'even' ? ['4n^2', '4n^2+8n+4'] : ['4n^2-4n+1', '4n^2+4n+1'];
    const G: Spec['goal'] = ty === 'int' ? { t: 'shape', sh: { t: 'rem', k: 2, inner: 'n^2+n', rest: 1 } } : ty === 'even' ? { t: 'shape', sh: { t: 'mul', k: 4, inner: '2n^2+2n+1' } } : { t: 'shape', sh: { t: 'mul', k: 2, inner: '4n^2+1' } };
    const is = ty === 'int' ? '奇数' : ty === 'even' ? '4の倍数' : '偶数';
    return {
      ...base,
      set,
      ends: `${is}になる`,
      is,
      see: {
        ok: ty === 'int' ? '奇数（2でわると1余る数）' : ty === 'even' ? '4の倍数' : '偶数（2の倍数）',
        ng: ty === 'int' ? [['偶数（2の倍数）', `$${ex[0].v}$ は、2 でわりきれるかな？`], ...seeMul(ex, 1, [3, 5])] : seeMul(ex, ty === 'even' ? 4 : 2, [8, 3, 5, 4]),
        desc: ty === 'int' ? `$${ex.map((x) => x.v).join(', ')}$ は、どれも奇数` : ty === 'even' ? `$${ex.map((x) => `4×${x.v / 4}`).join('$、$')}$。どれも 4 の倍数` : `$${ex.map((x) => `2×${x.v / 2}`).join('$、$')}$。どれも偶数`,
      },
      goal: G,
      answer: `${is}になる`,
      check: chk((v) => (ty === 'int' ? `$${v}=2×${(v - 1) / 2}+1$ で、たしかに奇数` : ty === 'even' ? `$4×${v / 4}$ で、たしかに 4 の倍数` : `$2×${v / 2}$ で、たしかに偶数`)),
      figs: ssFigs(ns, n0, areas, what),
    };
  }
  /* 積＋1 */
  const set: Spec['set'] = {
    head: '2つの数の積に 1 をたすと、',
    ps,
    desc: '先にかけて、最後に 1 をたす',
    quiz: setQ(`${ty === 'int' ? 'n(n+1)' : ty === 'even' ? '2n(2n+2)' : '(2n-1)(2n+1)'}+1`, [
      [`$${par(S)}(${B}+1)$`, '1 をたすのは、大きい数ではなくて、かけた答えだよ'],
      [`$${par(S)}+(${B})+1$`, '「積」は、かけ算の答えのことだよ'],
      [`$${par(S)}(${B})-1$`, 'たすのか、ひくのか、問題文を見よう'],
    ]),
  };
  if (ty === 'int')
    return {
      ...base,
      set,
      ends: '奇数になる',
      is: '奇数',
      see: { ok: '奇数（2でわると1余る数）', ng: [['偶数（2の倍数）', `$${ex[0].v}$ は、2 でわりきれるかな？`], ...seeMul(ex, 1, [3, 7])], desc: `$${ex.map((x) => x.v).join(', ')}$ は、どれも奇数` },
      goal: {
        t: 'look',
        line: '$n(n+1)$ は、いつも偶数',
        label: 'n(n+1) を見る',
        goal: '積の部分が、どんな数かを考える',
        desc: '$n$ と $n+1$ は、となりどうしの整数。どちらか1つは、必ず偶数になる。展開しないほうが、わけが見える',
        quiz: choose('$n$ がどんな整数でも、$n(n+1)$ はどんな数？', 'いつも偶数', [['いつも奇数', '$n=2$ や $n=3$ を入れて、たしかめよう'], ['偶数のときも、奇数のときもある', 'となりどうしの2つの整数に、偶数はいくつある？'], ['いつも $n$ の2倍', '$n=3$ を入れると、$3×4$ になるね']]),
        why: why('なぜ、n(n+1) は、いつも偶数なの？', '連続する2つの整数は、**どちらかが必ず偶数**。偶数に何をかけても、偶数になる。', [{ fig: tab([['n', 'n+1', 'n(n+1)'], ...[4, 5, 6, 7].map((n) => [n % 2 ? `${n}` : { v: `${n}`, pen: 'c' as const, bold: true }, n % 2 ? { v: `${n + 1}`, pen: 'c' as const, bold: true } : `${n + 1}`, `${n * (n + 1)}`])], 'n と n＋1 の、どちらかが偶数になっている表'), note: '#c{緑}が偶数。どの行にも、1つずつある' }]),
        reason: ['$n$ と $n+1$ のどちらかは偶数だから、', '$n(n+1)$ は偶数で、$n(n+1)+1$ は奇数である。'],
      },
      reasonQuiz: choose('奇数といえるのは、なぜ？', '$n(n+1)$ が偶数で、それに 1 をたした数だから', [['$n$ が奇数だから', '$n$ は、どんな整数でもよい。偶数のときもあるよ'], ['うしろに $+1$ がついているから', '$+1$ だけではきまらないよ。前の $n(n+1)$ はどんな数？'], ['いくつかの例で、たしかめたから', '例だけでは、「いつでも」とはいえないよ']]),
      answer: '奇数になる',
      check: chk((v) => `$${v}$ は、たしかに奇数`),
      figs: { start: { fig: rectOne(n0, `${n0}`, `${n0 + 1}`, false) }, ex: { fig: rectOne(n0, `${n0}`, `${n0 + 1}`, true) }, let: { fig: rectOne(n0, 'n', 'n+1', false) }, set: { fig: rectOne(n0, 'n', 'n+1', true) }, exp: { fig: rectOne(n0, 'n', 'n+1', true, 'n(n+1)') }, shape: { fig: rectOne(n0, 'n', 'n+1', true, '"偶数"') } },
    };
  const M = ty === 'even' ? '2n+1' : '2n',
    mk = ty === 'even' ? '奇数' : '偶数';
  const mids = exN['2' + ty].map((n) => at1(M, n));
  return {
    ...base,
    set,
    ends: `間の${mk}の2乗になる`,
    is: `間の${mk}の2乗`,
    see: { q: `例の答え $${ex.map((x) => x.v).join(', ')}$ は、どんな数？`, ok: `ある${mk}の2乗`, ng: [[`ある${ty === 'even' ? '偶数' : '奇数'}の2乗`, `$${ex[0].v}$ は、何の2乗かな？`], ['8の倍数', `$${ex.find((x) => x.v % 8)!.v}$ は、8 でわりきれるかな？`], ['2つの数の和', `$${at1(S, n0)}+${at1(B, n0)}$ を計算してみよう`]], desc: `$${mids.map((m) => `${m}^2`).join(', ')}$。2つの数の、間の${mk}の2乗になっている` },
    goal: { t: 'shape', sh: { t: 'sq', inner: M } },
    shapeDesc: `因数分解すると、$${M}$ の2乗になる。$${M}$ は、$${S}$ と $${B}$ の間の${mk}`,
    shapeWhy: why('なぜ、ちょうど2乗になるの？', '長方形のはしを切って下につけると、角が $1$ だけ欠けた正方形になる。そこに $1$ をたすと、ぴったりうまる。', [{ play: [pmFig(at1(M, n0), 1, 0, { mid: M, lo: S, hi: B }, '2つの数をたてとよこにした長方形').fig!, pmFig(at1(M, n0), 1, 1, { mid: M, lo: S, hi: B, hole: '-1' }, '角が1つ欠けた正方形').fig!, pmFig(at1(M, n0), 1, 2, { mid: M, lo: S, hi: B, hole: '+1' }, '角をうめた正方形').fig!] }]),
    reason: [`$${M}$ は、$${S}$ と $${B}$ の間の${mk}である。`],
    reasonWhy: why(`$${M}$ は、どんな数？`.replace(/\$/g, '').replace('2n+1', '2n＋1'), ty === 'even' ? '$2n$ より $1$ 大きく、$2n+2$ より $1$ 小さい。だから、2つの偶数の間の奇数。' : '$2n-1$ より $1$ 大きく、$2n+1$ より $1$ 小さい。だから、2つの奇数の間の偶数。', [{ lines: [calc0(ty === 'even' ? '2n, #a{2n+1}, 2n+2' : '2n-1, #a{2n}, 2n+1')], note: '3つならべると、まん中にある' }], 'できた式の文字が、もとの数の「どれ」にあたるかを、言葉で書こう。'),
    wrongEnds: [[`${what}は、間の${ty === 'even' ? '偶数' : '奇数'}の2乗になる`, `$${M}$ は、偶数？ 奇数？`], [`${what}は、大きい数の2乗になる`, `大きい数は $${B}$ だよ`]],
    answer: `間の${mk}の2乗になる`,
    check: chk((v) => `$${v}=${Math.sqrt(v)}^2$ で、たしかに間の${mk}の2乗`),
    figs: midFigs(S, M, B, n0, 1, true, what),
  };
}
/** たて n、よこ n+1 の長方形と、1 のます */
function rectOne(n: number, l: string, t: string, one: boolean, area?: string): Scene {
  const u = 26,
    x = 92,
    y = 26;
  return paper(
    [
      ...rectEl('p', R(x, y, (n + 1) * u, n * u), { pen: 'a', fill: 0.16, n: [n + 1, n] }),
      one ? rectEl('o', R(x + (n + 1) * u + 34, y + n * u - u, u, u), { pen: 'e', fill: 0.34, hot: true })[0] : null,
      one ? txt('to', at(x + (n + 1) * u + 17, y + n * u - u / 2), '+', { size: 18 }) : null,
      one ? txt('t1', at(x + (n + 1) * u + 34 + u / 2, y + n * u - u / 2), '1', { size: 15, pen: 'e', bold: true }) : null,
      txt('lt', at(x + ((n + 1) * u) / 2, y - 12), t, { size: 15 }),
      txt('ll', at(x - 8, y + (n * u) / 2), l, { size: 15, anchor: 'r' }),
      area ? txt('ta', at(x + ((n + 1) * u) / 2, y + (n * u) / 2), area, { size: 16, bold: true, box: true, pen: 'a' }) : null,
    ],
    y + n * u + 10,
    `たて ${l.replace('+', '＋')}、よこ ${t.replace('+', '＋')} の長方形${one ? 'と、1 のます' : ''}`,
  );
}

/* ---- 連続する3つ ---- */

function cons3(ty: Ty, rel: Rel3): Spec {
  const ns = NAMES[3][ty],
    [S, M, B] = ns,
    kind = TY[ty],
    d = ty === 'int' ? 1 : 2;
  const N3 = `連続する3つの${kind}`;
  const ps: Piece[] = rel === 'mid' ? [{ sq: M }, { s: -1, f: S, g: B }] : rel === 'ends' ? [{ sq: B }, { s: -1, sq: S }] : rel === 'ss' ? ns.map((s) => ({ sq: s })) : [{ f: S, g: B }, { t: '1' }];
  const EN = exN['3' + ty],
    n0 = EN[0];
  const ex = EN.map((n) => rowOf(ps, n));
  const letters = lettersOf(3, ty);
  const what = rel === 'mid' ? `${N3}の、まん中の数の2乗と両はしの数の積の差` : rel === 'ends' ? `${N3}の、最大の数と最小の数の2乗の差` : rel === 'ss' ? `${N3}の2乗の和` : `${N3}の、両はしの数の積に 1 をたした数`;
  const long: Record<Rel3, string> = { mid: `${N3}で、まん中の数の2乗から両はしの数の積をひいた差`, ends: `${N3}で、最大の数の2乗から最小の数の2乗をひいた差`, ss: what, p1: `${N3}で、両はしの数の積に 1 をたした数` };
  const v0 = ns.map((s) => at1(s, n0));
  const base = { what, letters, ex, startDesc: `たとえば、$${v0.join(', ')}$ でためす。図の四角のますを数えてみよう`, ask: askQ(long[rel]) };
  const chk = (f: (v: number) => string): string => {
    const r = rowOf(ps, 20);
    return `例に出ていない $n=20$ でも試すと、$${r.row}$。${f(r.v)}`;
  };
  const prodS = `${par(S)}(${B})`;
  if (rel === 'mid') {
    const c = d * d;
    return {
      ...base,
      set: {
        head: 'まん中の数の2乗から、両はしの数の積をひくと、',
        ps,
        desc: '「まん中の2乗」から「両はしの積」をひく',
        quiz: setQ(`${sqMx(M)}-${prodS}`, [
          [`$${prodS}-${sqMx(M)}$`, 'どちらから、どちらをひくのかな？'],
          [`$${sqMx(M)}-\\{${par(S)}+(${B})\\}$`, '「積」は、かけ算の答えのことだよ'],
          [`$${sqMx(M)}-${par(S)}${ty === 'int' ? 'n' : `(${M})`}$`, '「両はし」は、3つのうちのどれとどれ？'],
        ]),
      },
      ends: `いつも ${c} になる`,
      is: `いつも ${c}`,
      see: { q: `例の答えから、どんなことがいえそう？`, ok: `いつも ${c} になる`, ng: [[`いつも ${c + 1} になる`, 'もう一度、例の答えを見よう'], ['まん中の数が大きいほど、大きくなる', '3つの例の答えを、くらべてみよう'], ['まん中の数の倍数になる', `答えの $${c}$ は、まん中の数でわりきれるかな？`]], desc: `まん中の数がちがっても、答えはどれも $${c}$` },
      goal: { t: 'const', v: `${c}` },
      reason: [`$n$ がどんな整数でも、差は $${c}$ である。`],
      reasonWhy: why('n が消えたのは、どういう意味？', `答えに $n$ が残っていない。つまり、$n$ がいくつでも、答えは同じ $${c}$ になる。`, [{ play: [pmFig(v0[1], d, 0, { mid: M, lo: S, hi: B }, '両はしの数をたてとよこにした長方形').fig!, pmFig(v0[1], d, 1, { mid: M, lo: S, hi: B, hole: `${c}` }, 'まん中の数の正方形から、角が欠けた形').fig!], note: `長方形を切って動かすと、まん中の数の正方形に、いつも角の $${c}$ だけ足りない` }]),
      wrongEnds: [[`${what}は、いつも $n$ になる`, '最後の式に、$n$ は残っているかな？']],
      answer: `いつも $${c}$ になる`,
      check: chk(() => `やっぱり $${c}$`),
      figs: midFigs(S, M, B, n0, d, false, what),
    };
  }
  if (rel === 'ends') {
    const k = ty === 'int' ? 4 : ty === 'even' ? 16 : 8,
      inner = ty === 'odd' ? '2n+1' : 'n',
      times = ty === 'int' ? 4 : 8;
    return {
      ...base,
      set: {
        head: '最大の数の2乗から、最小の数の2乗をひくと、',
        ps,
        desc: '大きい順に、「2乗−2乗」の式にする',
        quiz: setQ(`${sqMx(B)}-${sqMx(S)}`, [
          [`$${sqMx(S)}-${sqMx(B)}$`, 'どちらから、どちらをひくのかな？'],
          [`$\\{(${B})-${par(S)}\\}^2$`, 'それは「差の2乗」。いまほしいのは「2乗の差」だよ'],
          [`$${sqMx(B)}-${sqMx(M)}$`, '最小の数は、3つのうちのどれ？'],
        ]),
      },
      ends: `${k}の倍数になる`,
      is: `${k}の倍数`,
      see: { ok: `${k}の倍数`, ng: seeMul(ex, k, [32, 24, 3, 5, 12]), desc: `$${ex.map((x) => `${k}×${x.v / k}`).join('$、$')}$。どれも ${k} の倍数` },
      goal: { t: 'shape', sh: { t: 'mul', k, inner } },
      shapeDesc: `まん中の数は $${M}$。だから、この差は「まん中の数の${times}倍」ともいえる`,
      answer: `${k}の倍数になる（まん中の数の${times}倍）`,
      check: chk((v) => `$${k}×${v / k}$ で、たしかに ${k} の倍数。まん中の数の $${times}$ 倍にもなっている`),
      figs: diffFigs(B, S, n0, ty === 'int' ? { len: 'n', strip: 'n', total: '4n' } : ty === 'even' ? { len: '2n', strip: '4n', total: '16n' } : { len: '2n+1', strip: '2(2n+1)', total: '8(2n+1)' }, what),
    };
  }
  if (rel === 'ss') {
    const areas = ty === 'int' ? ['n^2-2n+1', 'n^2', 'n^2+2n+1'] : ty === 'even' ? ['4n^2-8n+4', '4n^2', '4n^2+8n+4'] : ['4n^2-4n+1', '4n^2+4n+1', '4n^2+12n+9'];
    const G: Spec['goal'] = ty === 'int' ? { t: 'shape', sh: { t: 'rem', k: 3, inner: 'n^2', rest: 2 } } : ty === 'even' ? { t: 'shape', sh: { t: 'mul', k: 4, inner: '3n^2+2' } } : { t: 'shape', sh: { t: 'rem', k: 2, inner: '6n^2+6n+5', rest: 1 } };
    const is = ty === 'int' ? '3でわると2余る数' : ty === 'even' ? '4の倍数' : '奇数';
    return {
      ...base,
      set: {
        head: '3つの数の2乗の和は、',
        ps,
        desc: '1つずつ2乗してから、たす',
        quiz: setQ(ns.map(sqMx).join('+'), [
          [`$\\{${ns.map(par).join('+')}\\}^2$`, 'それは「和の2乗」。いまほしいのは「2乗の和」だよ'],
          [`$${ns.map(par).join('+')}$`, '2乗を、わすれていないかな？'],
        ]),
      },
      ends: ty === 'int' ? '3でわると2余る数になる' : `${is}になる`,
      is,
      see: {
        ok: ty === 'int' ? '3でわると2余る' : ty === 'even' ? '4の倍数' : '奇数（2でわると1余る数）',
        ng: ty === 'int' ? [['3でわりきれる', `$${ex[0].v}÷3$ を計算してみよう`], ['3でわると1余る', `$${ex[0].v}÷3$ を計算してみよう`], ['いつも偶数', `$${ex.find((x) => x.v % 2)!.v}$ は偶数かな？`]] : ty === 'even' ? seeMul(ex, 4, [8, 3, 5, 16, 12]) : [['偶数（2の倍数）', `$${ex[0].v}$ は、2 でわりきれるかな？`], ...seeMul(ex, 1, [3, 5])],
        desc: ty === 'int' ? `$${ex.map((x) => `3×${(x.v - 2) / 3}+2`).join('$、$')}$。どれも、3でわると2余る` : ty === 'even' ? `$${ex.map((x) => `4×${x.v / 4}`).join('$、$')}$。どれも 4 の倍数` : `$${ex.map((x) => x.v).join(', ')}$ は、どれも奇数`,
      },
      goal: G,
      answer: ty === 'int' ? '3でわると2余る数になる' : `${is}になる`,
      check: chk((v) => (ty === 'int' ? `$${v}=3×${(v - 2) / 3}+2$ で、3でわると2余る` : ty === 'even' ? `$4×${v / 4}$ で、たしかに 4 の倍数` : `$${v}$ は、たしかに奇数`)),
      figs: ssFigs(ns, n0, areas, what),
    };
  }
  /* 両はしの積＋1 */
  const set: Spec['set'] = {
    head: '両はしの数の積に 1 をたすと、',
    ps,
    desc: '先に両はしの数をかけて、最後に 1 をたす',
    quiz: setQ(`${prodS}+1`, [
      [`$${par(S)}(${B}+1)$`, '1 をたすのは、大きい数ではなくて、かけた答えだよ'],
      [`$${par(S)}+(${B})+1$`, '「積」は、かけ算の答えのことだよ'],
      [`$${ty === 'int' ? 'n' : `(${M})`}(${B})+1$`, '「両はし」は、3つのうちのどれとどれ？'],
    ]),
  };
  if (ty === 'int')
    return {
      ...base,
      set,
      ends: 'まん中の数の2乗になる',
      is: 'まん中の数の2乗',
      see: { q: `例の答え $${ex.map((x) => x.v).join(', ')}$ は、どんな数？`, ok: 'まん中の数の2乗', ng: [['大きい数の2乗', `$${v0[2]}^2$ を計算してみよう`], ['まん中の数の倍', `$${v0[1]}×2$ を計算してみよう`], ['8の倍数', `$${ex.find((x) => x.v % 8)!.v}$ は、8 でわりきれるかな？`]], desc: `$${EN.map((n) => `${n}^2`).join(', ')}$。どれも、まん中の数の2乗` },
      goal: { t: 'form', form: 'n×n', label: '2乗の意味を見る', desc: '$n^2$ は、$n$ を2回かけた数。$n$ は、3つの数のまん中', ng: [['$2×n$', '$n^2$ は、$n$ の2倍ではないよ'], ['$n+n$', '$n^2$ は、$n$ を2回**かけた**数だよ'], ['$(n+1)(n+1)$', 'まとめた式は、何の2乗だった？']], why: why('+1 で、ぴったり2乗になるのは、なぜ？', '両はしの積は $n^2-1$。まん中の2乗より $1$ だけ小さい。だから $1$ をたすと、ぴったり。', [{ play: [pmFig(4, 1, 0, { mid: 'n', lo: 'n-1', hi: 'n+1' }, '両はしの数をたてとよこにした長方形').fig!, pmFig(4, 1, 1, { mid: 'n', lo: 'n-1', hi: 'n+1', hole: '-1' }, '角が1つ欠けた正方形').fig!, pmFig(4, 1, 2, { mid: 'n', lo: 'n-1', hi: 'n+1', hole: '+1' }, '角をうめた正方形').fig!] }]), reason: ['$n$ は、連続する3つの整数のまん中の数である。'] },
      answer: 'まん中の数の2乗になる',
      check: chk((v) => `$${v}=20^2$ で、まん中の数の2乗`),
      wrongEnds: [[`${what}は、大きい数の2乗になる`, '$n$ は、3つのうちのどの数だった？']],
      figs: midFigs(S, M, B, n0, 1, true, what),
    };
  const even = ty === 'even';
  return {
    ...base,
    set,
    ends: even ? '奇数になる' : '偶数になる',
    is: even ? '奇数' : '偶数',
    see: { ok: even ? '奇数（2でわると1余る数）' : '偶数（2の倍数）', ng: even ? [['偶数（2の倍数）', `$${ex[0].v}$ は、2 でわりきれるかな？`], ...seeMul(ex, 1, [3, 5])] : seeMul(ex, 2, [4, 3, 5, 8]), desc: `$${ex.map((x) => x.v).join(', ')}$ は、どれも${even ? '奇数' : '偶数'}` },
    goal: { t: 'shape', sh: even ? { t: 'rem', k: 2, inner: '2n^2-2', rest: 1 } : { t: 'mul', k: 2, inner: '2n^2+2n-1' } },
    answer: even ? '奇数になる' : '偶数になる',
    check: chk((v) => `$${v}$ は、たしかに${even ? '奇数' : '偶数'}`),
    figs: { ...midFigs(S, M, B, n0, 2, false, what), ex: { fig: pmFig(v0[1], 2, 0, { mid: `${v0[1]}`, lo: `${v0[0]}`, hi: `${v0[2]}` }, '両はしの数をたてとよこにした長方形').fig }, end: undefined },
  };
}

/* ---- 連続する4つ ---- */

function cons4(ty: Ty): Spec {
  const ns = NAMES[4][ty],
    [a, b, c, d] = ns,
    kind = TY[ty];
  const N4 = `連続する4つの${kind}`;
  const ps: Piece[] = [{ f: c, g: d }, { s: -1, f: a, g: b }];
  const EN = exN['4' + ty],
    n0 = EN[0],
    v0 = ns.map((s) => at1(s, n0));
  const ex = EN.map((n) => rowOf(ps, n));
  const what = `${N4}の、大きいほう2つの積と小さいほう2つの積の差`;
  const k = ty === 'even' ? 8 : 16;
  const fig = (st: 0 | 1 | 2, let1: boolean, strip?: [string, string]): FigStep => ({ fig: rectL(v0[1], v0[0], v0[3], v0[2], st, let1 ? { w: b, h: a, W: d, H: c, strip } : { w: `${v0[1]}`, h: `${v0[0]}`, W: `${v0[3]}`, H: `${v0[2]}`, strip }, `${what}。大きい長方形の中に、小さい長方形がある図`) });
  const r20 = rowOf(ps, 20);
  const common = {
    what,
    ex,
    letters: lettersOf(4, ty),
    startDesc: `たとえば、$${v0.join(', ')}$ でためす。かけ算は、長方形の面積で見る`,
    ask: askQ(`${N4}で、大きいほう2つの積から、小さいほう2つの積をひいた差`),
    set: {
      head: '大きいほう2つの積から、小さいほう2つの積をひくと、',
      ps,
      desc: '「大きいほう2つの積」から「小さいほう2つの積」をひく',
      quiz: setQ(`(${c})(${d})-${par(a)}(${b})`, [
        [`$${par(a)}(${b})-(${c})(${d})$`, 'どちらから、どちらをひくのかな？'],
        [`$(${b})(${d})-${par(a)}(${c})$`, '大きいほうの2つは、どれとどれ？'],
        [`$(${c})+(${d})-${par(a)}-(${b})$`, '「積」は、かけ算の答えのことだよ'],
      ]),
    },
    figs: {
      start: fig(0, false),
      ex: fig(1, false),
      let: fig(0, true),
      exp: fig(1, true),
      sum: fig(2, true, ty === 'int' ? ['2(n+3)', '2n'] : ty === 'even' ? ['4(2n+6)', '8n'] : ['4(2n+5)', '4(2n-1)']),
    },
  };
  if (ty === 'int')
    return {
      ...common,
      ends: '4つの数の和に等しい',
      is: '4つの数の和',
      see: { q: `例の答え $${ex.map((x) => x.v).join(', ')}$ は、もとの4つの数の何？`, ok: '4つの数の和', ng: [['いちばん大きい数の2倍', `$${v0[3]}×2$ を計算してみよう`], ['まん中2つの数の積', `$${v0[1]}×${v0[2]}$ を計算してみよう`], ['いつも同じ数', '3つの答えは、ぜんぶちがうね']], desc: `$${v0.join('+')}=${ex[0].v}$。答えが、4つの数の和になっている` },
      goal: {
        t: 'form',
        form: 'n+(n+1)+(n+2)+(n+3)',
        label: '4つの数の和の形にする',
        desc: '$4n+6$ を、4つの数の和に分けて書く。$1+2+3=6$',
        ng: [['$n+(n+2)+(n+4)+(n+6)$', '数だけをたすと、$6$ になるかな？'], ['$n+(n+1)+(n+2)$', '$n$ は、いくついる？'], ['$4(n+6)$', '展開して、$4n+6$ にもどるかな？']],
        why: why('なぜ、和の形に分けるの？', '「4つの数の和に等しい」と言いたいから。もとの4つの数が、式の中に見える形にする。', [{ lines: [calc0('n+(n+1)+(n+2)+(n+3)'), calc('4n+(1+2+3)'), calc('4n+6')], note: '逆に、和を計算して、同じ式になることを示してもよい' }]),
        reason: ['これは、もとの4つの数の和である。'],
      },
      answer: '4つの数の和に等しい',
      check: `例に出ていない $n=20$ でも試すと、$${r20.row}$。$20+21+22+23=${r20.v}$ で同じ`,
      wrongEnds: [[`${what}は、4の倍数になる`, `$4n+6$ は、4 でくくりきれるかな？`]],
    };
  return {
    ...common,
    ends: `${k}の倍数になる`,
    is: `${k}の倍数`,
    see: { ok: `${k}の倍数`, ng: seeMul(ex, k, [32, 3, 5, 24, 12]), desc: `$${ex.map((x) => `${k}×${x.v / k}`).join('$、$')}$。どれも ${k} の倍数` },
    goal: { t: 'shape', sh: { t: 'mul', k, inner: ty === 'even' ? '2n+3' : 'n+1' } },
    answer: `${k}の倍数になる`,
    check: `例に出ていない $n=20$ でも試すと、$${r20.row}$。$${k}×${r20.v / k}$ で、たしかに ${k} の倍数`,
  };
}

/* ---- 奇数と偶数 ---- */

type Odd = 'oo' | 'eo' | 'o1' | 'od';
const ODD: Record<Odd, string> = { oo: '2つの奇数の積', eo: '偶数と奇数の積', o1: '奇数の2乗から 1 をひいた数', od: '2つの奇数の2乗の差' };

/** 奇数の正方形から、まん中の1ますをとると、n×(n+1) の長方形が4つ */
function oddMill(n: number, st: 0 | 1 | 2, L: { side: string; a?: string; b?: string; area?: string }): Scene {
  const s = 2 * n + 1,
    u = 168 / s,
    x = 82,
    y = 26;
  const a = (n + 1) * u,
    c = n * u,
    D = s * u;
  const four = [R(x, y, a, c), R(x + a, y, c, a), R(x + c, y + a, a, c), R(x, y + c, c, a)];
  const els: (El | null)[] = [];
  if (!st) els.push(...rectEl('o', R(x, y, D, D), { pen: 'a', fill: 0.14, n: [s, s] }));
  else four.forEach((r, i) => els.push(...rectEl(`f${i}`, r, { pen: i % 2 ? 'd' : 'c', fill: 0.24, hot: st === 2, n: i % 2 ? [n, n + 1] : [n + 1, n] }), L.area ? inT(`t${i}`, r, L.area, { pen: i % 2 ? 'd' : 'c', max: 15, box: true }) : null));
  els.push(...rectEl('m', R(x + c, y + c, u, u), { pen: 'e', fill: st ? 0 : 0.4, dash: st > 0 }));
  if (L.a) els.push(txt('la', at(x + a / 2, y - 12), L.a, { size: 15, pen: 'c' }), txt('lb', at(x - 8, y + c / 2), L.b!, { size: 15, pen: 'c', anchor: 'r' }));
  else els.push(txt('ls', at(x + D / 2, y - 12), L.side, { size: 15, pen: 'a' }), txt('ls2', at(x - 8, y + D / 2), L.side, { size: 15, pen: 'a', anchor: 'r' }));
  return paper(els, y + D + 8, `1辺が ${L.side.replace('+', '＋')} の正方形から、まん中の1ますをとる図${st ? '。残りは、同じ大きさの長方形4つ' : ''}`);
}
const lettersMN = (lines: string[], desc: string, ok: string, ng: Ng[]): Spec['letters'] => ({
  lines,
  desc,
  quiz: choose('2つの数を、文字で表すと？', ok, ng),
  why: why('なぜ、文字を2つ使うの？', '2つの数に、とくに関係はない。同じ文字にすると、**いつも決まった組**だけの話になってしまう。', [
    { fig: tab([['m, n', '2m+1, 2n+1'], ['1, 2', '3, 5'], ['4, 2', '9, 5'], ['3, 3', '7, 7']], 'm と n に、べつべつの数を入れた表'), note: '$m$ と $n$ を自由に決めると、どんな2つの奇数でも表せる' },
    { text: '「連続する」のように関係があるときは、文字は1つ。関係がないときは、文字を2つ。' },
  ]),
});
function odds(k: Odd): Spec {
  const area = (r: string, c: string): AreaFig => new AreaFig(T(r), T(c), { noTiles: true, noJoin: true });
  if (k === 'oo' || k === 'eo') {
    const A = k === 'oo' ? '2m+1' : '2m',
      B = '2n+1';
    const pairs = k === 'oo' ? [[3, 5], [7, 9], [11, 5]] : [[4, 5], [6, 7], [10, 3]];
    const ex = pairs.map(([x, y]) => ({ row: `${x}×${y}=${x * y}`, v: x * y }));
    const is = k === 'oo' ? '奇数' : '偶数';
    const cell = (p: number, q: number): FigStep => {
      const u = 22;
      return { fig: paper([...rectEl('p', R((327 - q * u) / 2, 28, q * u, p * u), { pen: 'a', fill: 0.16, n: [q, p] }), txt('lt', at(163, 15), `${q}`, { size: 15 }), txt('ll', at((327 - q * u) / 2 - 9, 28 + (p * u) / 2), `${p}`, { size: 15, anchor: 'r' })], 40 + p * u, `たて ${p}、よこ ${q} の、ます目の長方形`) };
    };
    const G = area(A, B);
    const letters =
      k === 'oo'
        ? lettersMN(['$m$、$n$ を整数とすると、', '2つの奇数は、$2m+1$、$2n+1$ と表せる。'], '関係のない2つの奇数だから、べつの文字を使う', '$2m+1$、$2n+1$', [['$2n+1$、$2n+1$', 'これだと、いつも同じ2つの奇数になってしまうよ'], ['$2n-1$、$2n+1$', 'これだと、連続する奇数だけの話になってしまうよ'], ['$m$、$n$', '$m=4$ を入れると、奇数になるかな？']])
        : lettersMN(['$m$、$n$ を整数とすると、', '偶数は $2m$、奇数は $2n+1$ と表せる。'], '関係のない2つの数だから、べつの文字を使う', '$2m$、$2n+1$', [['$2n$、$2n+1$', 'これだと、連続する2つの数だけの話になってしまうよ'], ['$m$、$n+1$', '$m=5$ を入れると、偶数になるかな？'], ['$2m$、$n+1$', '$n=3$ を入れると、$n+1$ は奇数になるかな？']]);
    return {
      what: ODD[k],
      ends: `${is}になる`,
      is,
      ex,
      letters,
      see: { ok: k === 'oo' ? '奇数' : '偶数（2の倍数）', ng: k === 'oo' ? [['偶数', `$${ex[0].v}$ は、2 でわりきれるかな？`], ...seeMul(ex, 1, [3, 5, 7])] : seeMul(ex, 2, [4, 3, 5, 10]), desc: `$${ex.map((x) => x.v).join(', ')}$ は、どれも${is}` },
      set: { head: '2つの数の積は、', ps: [{ f: A, g: B }], desc: 'かっこをつけて、かけ算の式にする', quiz: setQ(`${par(A)}(${B})`, [[`$${par(A)}+(${B})$`, '「積」は、かけ算の答えのことだよ'], k === 'oo' ? ['$2m+1×2n+1$', 'かっこが無いと、$1×2n$ だけのかけ算になってしまうよ'] : ['$2m×2n+1$', 'かっこが無いと、$1$ に $2m$ がかからないよ']]) },
      ans: k === 'oo' ? '4mn+2m+2n+1' : '4mn+2m',
      goal: { t: 'shape', sh: k === 'oo' ? { t: 'rem', k: 2, inner: '2mn+m+n', rest: 1 } : { t: 'mul', k: 2, inner: '2mn+m' } },
      answer: `${is}になる`,
      startDesc: `たとえば、$${pairs[0].join('$ と $')}$ でためす。かけ算は、ますの数で見る`,
      ask: askQ(ODD[k]),
      check: k === 'oo' ? '例に出ていない数でも試すと、$21×31=651$。たしかに奇数' : '例に出ていない数でも試すと、$20×31=620$。たしかに偶数',
      figs: { start: cell(pairs[0][0], pairs[0][1]), let: { fig: G.view({ cut: 'none' }) }, exp: { fig: G.view() }, shape: { fig: G.view({ hot: (i, j) => (k === 'oo' ? i === 1 && j === 1 : true) }) } },
    };
  }
  if (k === 'o1') {
    const ex = [5, 7, 9].map((x) => ({ row: `${x}^2-1=${x * x}-1=${x * x - 1}`, v: x * x - 1 }));
    return {
      what: ODD.o1,
      ends: '8の倍数になる',
      is: '8の倍数',
      ex,
      see: { ok: '8の倍数', ng: seeMul(ex, 8, [16, 3, 12, 10]), desc: '$8×3$、$8×6$、$8×10$。どれも 8 の倍数' },
      letters: {
        lines: ['$n$ を整数とすると、', '奇数は、$2n+1$ と表せる。'],
        desc: '奇数は、2 でわると 1 余る数。だから、2の倍数に $1$ をたした形',
        quiz: choose('奇数を、文字で表すと？', '$2n+1$', [['$n$', '$n=4$ を入れると、奇数になるかな？'], ['$n+1$', '$n=3$ を入れると、奇数になるかな？'], ['$2n$', '2 の倍数は、偶数だよ']]),
        why: why('なぜ、2n+1 は奇数なの？'.replace('+', '＋'), '$2n$ は、2つずつの組が $n$ 組。そこに1つ余るので、奇数。', [{ fig: tab([['n', '0', '1', '2', '3', '4'], ['2n+1', '1', '3', '5', '7', '9']], 'n に 0 から 4 を入れると、2n＋1 は 1、3、5、7、9 になる表', { head: 'col' }), note: '$n$ を1つずつ大きくすると、奇数が順に全部出てくる' }]),
      },
      set: { head: 'この数の2乗から 1 をひくと、', ps: [{ sq: '2n+1' }, { s: -1, t: '1' }], desc: '先に2乗して、最後に 1 をひく', quiz: setQ('(2n+1)^2-1', [['$(2n+1-1)^2$', '1 をひくのは、2乗した**あと**だよ'], ['$2n+1^2-1$', '2乗するのは、$2n+1$ ぜんたい。かっこがいるね'], ['$2(2n+1)-1$', '2乗と2倍は、ちがうよ']]) },
      goal: {
        t: 'form',
        form: '4n(n+1)',
        label: '4nでくくる',
        desc: '$n×(n+1)$ の長方形が4つ。$n$ と $n+1$ は、連続する2つの整数',
        ng: [['$4(n+1)$', '展開して、$4n^2+4n$ にもどるかな？'], ['$4n(n+4)$', 'うしろの項も、$4n$ でわってから書こう'], ['$8n(n+1)$', '展開して、もとの式にもどるか、たしかめよう']],
        why: why('なぜ、n(n+1) は、いつも偶数なの？'.replace('+', '＋'), '連続する2つの整数は、**どちらかが必ず偶数**。偶数に何をかけても、偶数になる。', [{ fig: tab([['n', 'n+1', 'n(n+1)'], ...[2, 3, 4, 5].map((n) => [n % 2 ? `${n}` : { v: `${n}`, pen: 'c' as const, bold: true }, n % 2 ? { v: `${n + 1}`, pen: 'c' as const, bold: true } : `${n + 1}`, `${n * (n + 1)}`])], 'n と n＋1 の、どちらかが偶数になっている表'), note: '#c{緑}が偶数。どの行にも、1つずつある' }]),
        reason: ['$n$ と $n+1$ のどちらかは偶数だから、', '$n(n+1)$ は偶数で、$4n(n+1)$ は、4 と偶数の積。', 'これは、8の倍数である。'],
      },
      reasonQuiz: choose('4の倍数だけでなく、8の倍数といえるのは？', '$n(n+1)$ が偶数で、$4×$（偶数）になるから', [['前に $4$ がついているから', '$4$ だけだと、4の倍数までしかいえないよ。もう1つの $2$ は、どこにある？'], ['$n$ が偶数だから', '$n$ は、どんな整数でもよい。奇数のときもあるよ'], ['例がぜんぶ8の倍数だから', '例だけでは、「いつでも」とはいえないよ']]),
      reasonWhy: why('4×(偶数) は、なぜ8の倍数？', '偶数は $2×$（整数）。だから、$4×2×$（整数）$=8×$（整数）になる。', [{ lines: [calc0('4×6=4×2×3=8×3'), calc0('4×20=4×2×10=8×10')] }]),
      answer: '8の倍数になる',
      startDesc: 'たとえば、$5$ でためす。$5×5$ のます目から、まん中の1ますをとる',
      ask: askQ(ODD.o1),
      check: '例に出ていない数でも試すと、$21^2-1=440$。$8×55$ で、たしかに 8 の倍数',
      figs: { start: { fig: oddMill(2, 0, { side: '5' }) }, ex: { fig: oddMill(2, 1, { side: '5' }) }, let: { fig: oddMill(2, 0, { side: '2n+1' }) }, exp: { fig: oddMill(2, 1, { side: '2n+1' }) }, shape: { fig: oddMill(2, 2, { side: '2n+1', a: 'n+1', b: 'n', area: 'n(n+1)' }) } },
    };
  }
  const prs = [[5, 3], [7, 3], [9, 5]];
  const ex = prs.map(([x, y]) => ({ row: `${x}^2-${y}^2=${x * x}-${y * y}=${x * x - y * y}`, v: x * x - y * y }));
  const g = (st: 0 | 1 | 2, B: string, S: string, sum?: string, diff?: string): FigStep => Lfig(7, 3, st, { big: B, small: S, sum, diff }, `1辺 ${B.replace('+', '＋')} の正方形と、1辺 ${S.replace('+', '＋')} の正方形の、面積の差の図`);
  return {
    what: ODD.od,
    ends: '4の倍数になる',
    is: '4の倍数',
    ex: [ex[1], ex[0], ex[2]],
    see: { ok: '4の倍数', ng: seeMul(ex, 4, [16, 3, 5, 12, 10]), desc: `$${[ex[1], ex[0], ex[2]].map((x) => `4×${x.v / 4}`).join('$、$')}$。どれも 4 の倍数` },
    letters: lettersMN(['$m$、$n$ を整数とすると、', '2つの奇数は、$2m+1$、$2n+1$ と表せる。'], '関係のない2つの奇数だから、べつの文字を使う', '$2m+1$、$2n+1$', [['$2n+1$、$2n+1$', 'これだと、いつも同じ2つの奇数になってしまうよ'], ['$2n-1$、$2n+1$', 'これだと、連続する奇数だけの話になってしまうよ'], ['$m$、$n$', '$m=4$ を入れると、奇数になるかな？']]),
    set: { head: '2つの奇数の2乗の差は、', ps: [{ sq: '2m+1' }, { s: -1, sq: '2n+1' }], desc: '大きいほうを $2m+1$ として、2乗の差を式にする', quiz: setQ('(2m+1)^2-(2n+1)^2', [['$\\{(2m+1)-(2n+1)\\}^2$', 'それは「差の2乗」。いまほしいのは「2乗の差」だよ'], ['$(2m+1)-(2n+1)$', '2乗を、わすれていないかな？'], ['$(2m+1)^2+(2n+1)^2$', '「差」だから、たすのではなくて？']]) },
    ans: '4m^2+4m-4n^2-4n',
    goal: { t: 'shape', sh: { t: 'mul', k: 4, inner: 'm^2+m-n^2-n' } },
    answer: '4の倍数になる',
    startDesc: 'たとえば、$7$ と $3$ でためす。正方形の面積の差で見る',
    ask: askQ(ODD.od),
    check: '例に出ていない数でも試すと、$21^2-15^2=441-225=216$。$4×54$ で、たしかに 4 の倍数。じつは、かっこの中の $m(m+1)-n(n+1)$ も、いつも偶数なので、8の倍数にもなる',
    figs: { start: g(0, '7', '3'), ex: g(1, '7', '3'), let: g(0, '2m+1', '2n+1'), exp: g(1, '2m+1', '2n+1'), shape: g(2, '2m+1', '2n+1', '2m+2n+2', '2m-2n') },
  };
}

/* ---- 2けたの数 ---- */

/** 位の図：上がもとの数、下が入れかえた数 */
function digFig(st: 0 | 1 | 2, A: [string, string], B: [string, string], v?: [string, string]): Scene {
  const x = 60,
    w = 62,
    h = 44;
  const row = (id: string, y: number, d: [string, string], name: string, p: ['a' | 'b', 'a' | 'b'], s?: string): (El | null)[] => [
    txt(`${id}n`, at(x - 8, y + h / 2), name, { size: 12.5, anchor: 'r' }),
    boxAt(`${id}1`, x, y, w, h, { pen: 'k', fill: 0.03 }),
    boxAt(`${id}2`, x + w, y, w, h, { pen: 'k', fill: 0.03 }),
    txt(p[0] === 'a' ? `${id}da` : `${id}db`, at(x + w / 2, y + h / 2), d[0], { size: 22, bold: true, pen: p[0] }),
    txt(p[1] === 'a' ? `${id}da` : `${id}db`, at(x + w * 1.5, y + h / 2), d[1], { size: 22, bold: true, pen: p[1] }),
    s ? txt(`${id}s`, at(x + 2 * w + 14, y + h / 2), s, { size: 17, anchor: 'l' }) : null,
  ];
  return paper(
    [
      txt('h1', at(x + w / 2, 9), '十の位', { size: 12.5, pen: 'g' }),
      txt('h2', at(x + w * 1.5, 9), '一の位', { size: 12.5, pen: 'g' }),
      ...row('p', 22, A, 'もと', ['a', 'b'], v?.[0]),
      ...(st ? row('q', 104, B, '入れかえ', ['b', 'a'], v?.[1]) : []),
      st ? seg('x1', at(x + w / 2, 68), at(x + w * 1.5, 102), { pen: 'a', w: 1.8, ends: '>' }) : null,
      st ? seg('x2', at(x + w * 1.5, 68), at(x + w / 2, 102), { pen: 'b', w: 1.8, ends: '>' }) : null,
    ],
    154,
    st ? `2けたの数の、十の位 ${A[0]} と一の位 ${A[1]} を入れかえた図` : `十の位が ${A[0]}、一の位が ${A[1]} の、2けたの数`,
  );
}
function dig(k: 99 | 11 | 9): Spec {
  const prs = [[5, 3], [7, 2], [8, 6]];
  const ex = prs.map(([a, b]) => {
    const x = 10 * a + b,
      y = 10 * b + a;
    return { row: `${x}^2-${y}^2=${x * x}-${y * y}=${x * x - y * y}`, v: x * x - y * y };
  });
  const inner = k === 99 ? 'a^2-b^2' : k === 11 ? '9a^2-9b^2' : '11a^2-11b^2';
  return {
    what: '2けたの自然数と、位を入れかえた数の2乗の差',
    ends: `${k}の倍数になる`,
    is: `${k}の倍数`,
    ex,
    see: { ok: `${k}の倍数`, ng: seeMul(ex, k, [k === 99 ? 100 : 99, 7, 5, 4, 10].filter((q) => 99 % q !== 0)), desc: `$${ex.map((x) => `${k}×${x.v / k}`).join('$、$')}$。どれも ${k} の倍数` },
    letters: {
      lines: ['十の位を $a$、一の位を $b$ とすると、', 'もとの数は $10a+b$、', '入れかえた数は $10b+a$ と表せる。'],
      desc: '十の位の $a$ は、10 が $a$ 個という意味。だから $10×a$',
      quiz: choose('十の位が $a$、一の位が $b$ の数を表すと？', '$10a+b$', [['$ab$', '$ab$ は、$a×b$ という意味になるよ。$a=5$、$b=3$ なら $15$ だね'], ['$a+b$', '$a=5$、$b=3$ を入れて、$53$ になるかな？'], ['$10(a+b)$', '$a=5$、$b=3$ を入れて、$53$ になるかな？']]),
      why: why('なぜ、ab と書いてはいけないの？', '文字式では、$ab$ は $a×b$ のこと。数字のならびとは、ちがう。', [{ lines: [calc0('53=10×5+3'), calc0('10a+b=10×a+b')], note: '数のときと同じように、位に分けて書く' }, { fig: digFig(0, ['5', '3'], ['3', '5'], ['10×5+3', '']) }]),
    },
    set: { head: 'もとの数の2乗から、入れかえた数の2乗をひくと、', ps: [{ sq: '10a+b' }, { s: -1, sq: '10b+a' }], desc: 'かっこをつけて、2乗の差を式にする', quiz: setQ('(10a+b)^2-(10b+a)^2', [['$\\{(10a+b)-(10b+a)\\}^2$', 'それは「差の2乗」。いまほしいのは「2乗の差」だよ'], ['$(10a+b)^2-(10a+b)^2$', '入れかえた数は、十の位が $b$ になるよ'], ['$(10a+b)^2+(10b+a)^2$', '「ひいた差」だから、たすのではなくて？']]) },
    ans: '99a^2-99b^2',
    goal: { t: 'shape', sh: { t: 'mul', k, inner } },
    shapeDesc: k === 99 ? 'どちらの項にも $99$ がかかっている。かっこの外に出す' : `$99=${k}×${99 / k}$。目あては ${k} の倍数なので、$${k}$ をかっこの外に出す`,
    answer: `${k}の倍数になる`,
    startDesc: 'たとえば、$53$ と、入れかえた $35$ でためす',
    ask: `2けたの自然数の2乗から、その数の十の位と一の位を入れかえた数の2乗をひく。\nこの差が、${k} の倍数になることを、文字を使って証明しよう。\n（十の位の数は、一の位の数より大きいとする）`,
    check: '和と差の積でも、和は $11(a+b)$、差は $9(a-b)$。かけると $99(a^2-b^2)$ で、同じ式になる',
    figs: { start: { fig: digFig(1, ['5', '3'], ['3', '5'], ['53', '35']) }, let: { fig: digFig(1, ['a', 'b'], ['b', 'a'], ['10a+b', '10b+a']) }, set: { fig: digFig(1, ['a', 'b'], ['b', 'a'], ['(10a+b)^2', '(10b+a)^2']) }, sum: { fig: digFig(1, ['a', 'b'], ['b', 'a'], ['"→ "99a^2', '"→ "-99b^2']) } },
  };
}

/* ---- 速算のしくみ ---- */

function fastp(k: 'five' | 'ten'): KitSolution {
  const b = steps(),
    P = new Proof(b);
  const five = k === 'five';
  const nt = (...a: number[]): ReturnType<typeof T> => a.map((v) => ({ ...T('1')[0], c: { n: v, d: 1 } }));
  const E = five ? new AreaFig(nt(30, 5), nt(30, 5), { noTiles: true, whole: ['35', '35'] }) : new AreaFig(nt(40, 2), nt(40, 8), { noTiles: true, whole: ['42', '48'] });
  b.start(calc0(five ? '35^2' : '42×48'), { label: '問題を読む', goal: '速く計算できるしくみを、文字で説明する', desc: five ? '一の位が 5 の、2けたの数の2乗。たとえば $35^2$' : '十の位が同じで、一の位の和が 10 の積。たとえば $42×48$', fig: E.view({ cut: 'none' }) });
  const rows = five ? ['35^2=1225', '45^2=2025', '65^2=4225'] : ['42×48=2016', '31×39=1209', '65×65=4225'];
  P.example(rows, {
    label: '例できまりを見つける',
    desc: five ? '下の2けたは、いつも $25$。前の数は $3×4=12$、$4×5=20$、$6×7=42$' : 'うしろは一の位の積、前は「十の位×（十の位＋1）」。$4×5=20$ と $2×8=16$ で $2016$',
    quiz: choose(five ? '$35^2=1225$ の、前の $12$ は、どう出てくる？' : '$42×48=2016$ の、前の $20$ は、どう出てくる？', five ? '$3×4$' : '$4×5$', five ? [['$3×3$', '$3×3=9$ だよ。$12$ になるかな？'], ['$3+5$', '$3+5=8$ だよ。$12$ になるかな？'], ['$3×5$', '$3×5=15$ だよ。$12$ になるかな？']] : [['$4×4$', '$4×4=16$ だよ。$20$ になるかな？'], ['$4+8$', '$4+8=12$ だよ。$20$ になるかな？'], ['$2×8$', '$2×8=16$ は、うしろの数だね']]),
    why: why('なぜ、例だけではだめなの？', '例は、その数で成り立つことしか教えてくれない。文字で計算すると、どの数でも成り立つと分かる。', [{ text: five ? '一の位が 5 の2けたの数は、$15$ から $95$ まで、ぜんぶで 9 個。全部たしかめてもよいけれど、**わけ**は、文字にしないと見えてこない。' : 'この形の組は、たくさんある。全部たしかめるのはたいへん。文字なら、1回の計算ですむ。' }]),
    fig: E.view({ cut: 'none' }),
  });
  const A = five ? new AreaFig(T('10a+5'), T('10a+5'), { noTiles: true }) : new AreaFig(T('10a+b'), T('10a+c'), { noTiles: true });
  P.letters(five ? ['十の位を $a$ とすると、', 'この数は $10a+5$ と表せる。'] : ['十の位を $a$、一の位を $b$、$c$ とすると、', '2つの数は $10a+b$、$10a+c$ で、', '$b+c=10$ である。'], {
    desc: five ? '一の位は、いつも $5$ なので、数のまま書く' : '「一の位の和が 10」という条件も、式に書いておく',
    quiz: five
      ? choose('十の位が $a$、一の位が 5 の数を表すと？', '$10a+5$', [['$a5$', '文字と数のならびは、位を表せないよ'], ['$a+5$', '$a=3$ を入れて、$35$ になるかな？'], ['$5a$', '$a=3$ を入れて、$35$ になるかな？']])
      : choose('十の位が同じ $a$ の、2つの数を表すと？', '$10a+b$、$10a+c$', [['$ab$、$ac$', '$ab$ は、$a×b$ という意味になるよ'], ['$a+b$、$a+c$', '$a=4$、$b=2$ を入れて、$42$ になるかな？'], ['$10a+b$、$10b+a$', 'それは、位を入れかえた数だよ']]),
    why: why('2けたの数を、どう式にするの？', '十の位の数は「10 が何個か」を表す。だから $10×a$ と、一の位の数の和になる。', [{ fig: five ? digFig(0, ['a', '5'], ['', ''], ['10a+5', '']) : digFig(0, ['a', 'b'], ['', ''], ['10a+b', '']) }]),
    fig: A.view({ cut: 'none' }),
  });
  const ps: Piece[] = five ? [{ sq: '10a+5' }] : [{ f: '10a+b', g: '10a+c' }];
  P.setup(ps, { head: five ? 'この数の2乗は、' : '2つの数の積は、', goal: '文字の式で、かけ算を書く', desc: 'かっこをつけて、かけ算の式にする' });
  const J = five ? A.view({ join: 1, sum: '100a', sumLen: '10' }) : A.view({ join: 1 });
  if (five) {
    P.expand(ps, { figX: { fig: A.view() }, descX: '$(10a)^2=100a^2$、$2×10a×5=100a$、$5^2=25$' });
    b.add(calc('#b{100a(a+1)}+#c{25}'), {
      label: '100aでくくる',
      goal: '100 がいくつあるか、分かる形にする',
      desc: '長方形を横につけると、たて $10a$、よこ $10a+10$ の長方形と、角の $25$ になる',
      quiz: chooseVal('$100×$（整数）$+25$ の形は、どれ？', '$100a(a+1)+25$', [['$100a(a+100)+25$', 'うしろの項も、$100a$ でわってから書こう'], ['$100(a+1)+25$', '展開して、もとの式にもどるかな？'], ['$100a^2+25$', 'まん中の $100a$ が、きえてしまっているよ']]),
      fig: J,
      tween: A.joining(J),
      ms: 1700,
      why: why('なぜ、a×a ではなくて a×(a+1) なの？'.replace('+', '＋'), 'まん中の2つの長方形（$50a$ が2つ）を合わせると、ちょうど $100a$。100 のかたまりが $a$ 個ふえる。', [{ play: [A.view(), J] }], '$35^2$ を $3×3=9$ と $25$ で $925$ としてしまうまちがいが多い。'),
    });
    P.A.push(calc('100a(a+1)+25'));
    P.conclude({
      reason: ['$a(a+1)$ は整数だから、', '$100a(a+1)$ は、100 が $a(a+1)$ 個ある数である。'],
      end: 'したがって、前に $a×(a+1)$、うしろに $25$ をならべた数になる。',
      quiz: choose('下の2けたが、いつも 25 になるのは？', '$100a(a+1)$ の下の2けたが、いつも $00$ だから', [['$a$ がどんな数でも、$a×a$ の一の位が 5 だから', '$a=4$ で、ためしてみよう'], ['たまたま、例がそうだったから', '文字で計算したので、「いつでも」といえるよ']]),
      why: why('100 の倍数だと、何がいいの？', '100 の倍数は、下の2けたが $00$。そこに $25$ をたすだけなので、くり上がらない。', [{ lines: [calc0('35^2=100×3×4+25'), calc('1200+25'), calc('1225')] }]),
    });
  } else {
    b.add(calc('#a{100a^2}+#b{10a(b+c)}+#c{bc}'), {
      label: '展開する',
      goal: '公式で展開して、b＋c が見える形にする',
      desc: '$(x+a)(x+b)=x^2+(a+b)x+ab$ の形。まん中に、一の位の**和**が出てくる',
      quiz: chooseVal('展開すると、どれ？', '$100a^2+10a(b+c)+bc$', [['$100a^2+bc$', '図を見よう。まん中の長方形が2つ残っているよ'], ['$10a^2+10a(b+c)+bc$', '$(10a)^2$ は、$10a×10a$ だよ'], ['$100a^2+10abc+b+c$', '和と積が、入れかわっていないかな？']]),
      fig: A.view(),
      why: why('まん中が、10a(b+c) になるのは？'.replace('+', '＋'), 'はばが $b$ と $c$ の長方形が、1つずつある。どちらも長さは $10a$ なので、まとめられる。', [{ fig: A.view() }, { lines: [calc0('10a×b+10a×c'), calc('10a(b+c)')] }]),
    });
    P.A.push(calc('100a^2+10a(b+c)+bc'));
    b.add(calc('100a^2+#b{100a}+bc'), {
      label: '和が10を使う',
      goal: '条件 b＋c＝10 を、式に入れる',
      desc: '$b+c=10$ なので、$10a(b+c)=10a×10=100a$',
      quiz: chooseVal('$b+c=10$ を使うと？', '$100a^2+100a+bc$', [['$100a^2+10a+bc$', '$10a×10$ は、いくつになる？'], ['$100a^2+100a+10$', 'おわりは、$b$ と $c$ の**積**のままだよ'], ['$110a^2+bc$', '$a^2$ の項と $a$ の項は、まとめられないよ']]),
      fig: J,
      tween: A.joining(J),
      ms: 1700,
      why: why('条件は、どこで使うの？', '「一の位の和が 10」は、まん中の長方形を合わせたはばが、ちょうど 10 になるということ。', [{ play: [A.view(), J] }], '条件を使わないまま終わったら、どこかに使える所がないか、さがしてみよう。'),
    });
    P.A.push(say('$b+c=10$ だから、'), calc('100a^2+100a+bc'));
    b.add(calc('#b{100a(a+1)}+#c{bc}'), {
      label: '100aでくくる',
      goal: '100 がいくつあるか、分かる形にする',
      desc: 'たて $10a$、よこ $10a+10$ の長方形と、角の $bc$ になる',
      quiz: chooseVal('$100×$（整数）$+bc$ の形は、どれ？', '$100a(a+1)+bc$', [['$100a(a+100)+bc$', 'うしろの項も、$100a$ でわってから書こう'], ['$100(a+1)+bc$', '展開して、もとの式にもどるかな？'], ['$100a^2+bc$', 'まん中の $100a$ が、きえてしまっているよ']]),
      why: whyFactor('100a^2+100a', 100, 'a^2+a'),
    });
    P.A.push(calc('100a(a+1)+bc'));
    P.conclude({
      reason: ['$a(a+1)$ は整数だから、', '$100a(a+1)$ は、100 が $a(a+1)$ 個ある数である。'],
      end: 'したがって、前に $a×(a+1)$、うしろに $bc$ を2けたでならべた数になる。',
      quiz: choose('うしろに一の位の積が、そのまま入るのは？', '$100a(a+1)$ の下の2けたが、いつも $00$ だから', [['$bc$ が、いつも2けたの数だから', '$1×9=9$ のように、1けたのときもあるよ。そのときは $09$ と書くね'], ['たまたま、例がそうだったから', '文字で計算したので、「いつでも」といえるよ']]),
      why: why('一の位の積が1けたのときは？', '$41×49$ は、前が $4×5=20$、うしろが $1×9=9$。うしろは2けたの場所なので、$09$ と書く。', [{ lines: [calc0('41×49=100×20+9'), calc('2009')] }], '$209$ としてしまうまちがいが多い。'),
    });
  }
  P.sheet({ why: whySheet() });
  return b.done({ answer: five ? '前に $a×(a+1)$、うしろに $25$ をならべた数になる' : '前に $a×(a+1)$、うしろに $bc$ をならべた数になる', check: five ? '$85^2$ でためすと、$8×9=72$ とうしろの $25$ で $7225$。筆算でも $85×85=7225$' : '$73×77$ でためすと、$7×8=56$ と $3×7=21$ で $5621$。筆算でも $73×77=5621$', doneGoal: 'しくみが、文字で説明できた！' });
}

/* ---- 条件を変える ---- */

function chg(d: number, rel: 'mid' | 'sd'): { spec: Spec; ask: string } {
  const D = `${d}`;
  if (rel === 'mid') {
    const m0 = d < 5 ? d + 4 : d * 2;
    const S = `n-${d}`,
      B = `n+${d}`;
    const ps: Piece[] = [{ sq: 'n' }, { s: -1, f: S, g: B }];
    const N = [m0, m0 + 3, m0 + 10];
    const ex = N.map((n) => rowOf(ps, n));
    const c = d * d;
    const what = `${d}ずつ大きくなる3つの整数の、まん中の数の2乗と両はしの数の積の差`;
    const big = d > 6;
    const fig = (st: 0 | 1 | 2, l: boolean, hole?: string): FigStep => pmFig(big ? 10 : m0, big ? 3 : d, st, l ? { mid: 'n', lo: S, hi: B, hole } : { mid: `${m0}`, lo: `${m0 - d}`, hi: `${m0 + d}`, hole }, `${what}の図`);
    return {
      ask: `A さん「連続する3つの整数では、まん中の数の2乗から、両はしの数の積をひくと、いつも $1$ になったね。」\nB さん「では、$${D}$ ずつ大きくなる3つの整数だと、どうなるかな。」\n\nどんな数になるか予想して、文字を使って証明しよう。`,
      spec: {
        what,
        ends: `いつも ${c} になる`,
        is: `いつも ${c}`,
        ex,
        see: { q: '例の答えから、どんなことがいえそう？', ok: `いつも $${c}$ になる`, ng: ([[`いつも $${2 * d}$ になる`, 'もう一度、例の答えを見よう'], [`いつも $${d}$ になる`, 'もう一度、例の答えを見よう'], ['まん中の数が大きいほど、大きくなる', '3つの例の答えを、くらべてみよう']] as Ng[]).filter(([a]) => a !== `いつも $${c}$ になる`), desc: `どれも $${c}$。$${D}^2$ になっている` },
        letters: {
          lines: ['まん中の整数を $n$ とすると、', `${d}ずつ大きくなる3つの整数は、`, `$${S}$、$n$、$${B}$ と表せる。`],
          desc: `まん中より $${D}$ 小さい数と、$${D}$ 大きい数`,
          quiz: choose(`${d}ずつ大きくなる3つの整数を表すと？`, `$${S}$、$n$、$${B}$`, ([['$n-1$、$n$、$n+1$', `いくつずつ大きくなる数だった？`], [`$n$、$${d}n$、$${2 * d}n$`, '$n=3$ を入れて、たしかめよう'], [`$n+${d}$、$n+${2 * d}$、$n+${3 * d + 1}$`, 'となりどうしの差を、たしかめよう']] as Ng[]).filter(([a]) => !(d === 1 && a.startsWith('$n-1')))),
          why: why('条件を変えると、式のどこが変わるの？', `連続する整数の $1$ が、$${D}$ に変わるだけ。計算の進め方は、同じまま使える。`, [{ lines: [calc0(`n-1, n, n+1`), calc0(`n-#c{${d}}, n, n+#c{${d}}`)] }]),
        },
        set: { head: 'まん中の数の2乗から、両はしの数の積をひくと、', ps, desc: '「まん中の2乗」から「両はしの積」をひく', quiz: setQ(`n^2-(${S})(${B})`, [[`$(${S})(${B})-n^2$`, 'どちらから、どちらをひくのかな？'], [`$n^2-(${S})+(${B})$`, '「積」は、かけ算の答えのことだよ'], [`$n^2-(${B})^2$`, '両はしの2つの数を、かけよう']]) },
        goal: { t: 'const', v: `${c}` },
        reason: [`$n$ がどんな整数でも、差は $${c}$ である。`],
        reasonWhy: why('n が消えたのは、どういう意味？', `答えに $n$ が残っていない。つまり、どんな整数から始めても、答えは $${D}^2=${c}$ になる。`, [{ play: [fig(0, true).fig!, fig(1, true, `${c}`).fig!], note: `欠けた角が、1辺 $${D}$ の正方形` }, { text: 'はじめの「連続する3つの整数」は、差が $1$ のとき。$1^2=1$ で、ちゃんと合っている。' }]),
        answer: `いつも $${c}$ になる（$${D}^2$）`,
        startDesc: `たとえば、$${m0 - d}, ${m0}, ${m0 + d}$ でためす`,
        ask: '',
        check: `例に出ていない数でも試すと、$100^2-${100 - d}×${100 + d}=10000-${(100 - d) * (100 + d)}=${c}$`,
        figs: { start: { fig: fig(0, false).fig }, ex: fig(1, false, `${c}`), let: { fig: fig(0, true).fig }, sum: fig(1, true, '"欠け"'), end: noTween(fig(1, true, `${c}`)) },
      },
    };
  }
  const S = 'n',
    B = `n+${d}`;
  const ps: Piece[] = [{ sq: B }, { s: -1, sq: S }];
  const N = [3, 5, 10];
  const ex = N.map((n) => rowOf(ps, n));
  const what = `差が ${d} の2つの整数の2乗の差`;
  const f = (st: 0 | 1 | 2, l: boolean, area?: string): FigStep => Lfig(8, 4.6, st, l ? { big: B, small: S, diff: D, sum: `(${B})+n`, area } : { big: `${3 + d}`, small: '3', diff: D, sum: `${3 + d}+3`, area }, `${what}の図`);
  return {
    ask: `A さん「連続する2つの整数では、2乗の差が、2つの数の和に等しくなったね。」\nB さん「では、差が $${D}$ の2つの整数だと、和とどんな関係になるかな。」\n\n2乗の差と和の関係を予想して、文字を使って証明しよう。`,
    spec: {
      what,
      ends: d === 1 ? '2つの数の和に等しい' : `2つの数の和の ${d} 倍になる`,
      is: `2つの数の和の ${d} 倍`,
      ex,
      see: { q: `例の答えは、2つの数の和 $${N.map((n) => 2 * n + d).join(', ')}$ の、何倍？`, ok: `$${d}$ 倍`, ng: ([[`$${d + 1}$ 倍`, `$${ex[0].v}÷${6 + d}$ を計算してみよう`], [`$${2 * d}$ 倍`, `$${ex[0].v}÷${6 + d}$ を計算してみよう`]] as Ng[]), desc: `$${ex[0].v}=${d}×${6 + d}$、$${ex[1].v}=${d}×${10 + d}$。どれも、和の $${d}$ 倍` },
      letters: {
        lines: ['小さいほうの整数を $n$ とすると、', `大きいほうは $${B}$ と表せる。`],
        desc: `大きいほうは、小さいほうより $${D}$ 大きい`,
        quiz: choose(`差が ${d} の2つの整数を表すと？`, `$n$、$${B}$`, [[d === 1 ? '$n$、$2n$' : `$n$、$${d}n$`, '$n=5$ を入れて、差をたしかめよう'], ['$m$、$n$', `2つの数には「差が ${d}」という関係があるよ`], [`$n$、$n+${d + 1}$`, '$n=5$ を入れて、差をたしかめよう']]),
        why: why('条件を変えると、式のどこが変わるの？', `連続する整数の $+1$ が、$+${D}$ に変わるだけ。計算の進め方は、同じまま使える。`, [{ lines: [calc0('n, n+1'), calc0(`n, n+#c{${d}}`)] }]),
      },
      set: { head: '大きい数の2乗から、小さい数の2乗をひくと、', ps, desc: '「2乗−2乗」の順に気をつける', quiz: setQ(`(${B})^2-n^2`, [[`$n^2-(${B})^2$`, 'どちらから、どちらをひくのかな？'], [`$\\{(${B})-n\\}^2$`, 'それは「差の2乗」。いまほしいのは「2乗の差」だよ'], [`$(${B})^2+n^2$`, '「差」だから、たすのではなくて？']]) },
      goal: {
        t: 'form',
        form: d === 1 ? 'n+(n+1)' : `${d}\\{n+(${B})\\}`,
        label: '和が見える形にする',
        desc: d === 1 ? '$2n+1$ を、2つの数の和に分ける' : `$${d}$ でくくると $${d}(2n+${d})$。$2n+${d}$ は、$n$ と $${B}$ の和`,
        ng: [[`$${d + 1}\\{n+(${B})\\}$`, '展開して、もとの式にもどるか、たしかめよう'], [`$${d}n(${B})$`, 'それは2つの数の積の形だよ。和の形をさがそう'], [`$${d === 1 ? '' : d}(${B})$`, '展開して、もとの式にもどるか、たしかめよう']],
        why: why('どうして、和の形が出てくるの？', `L の形を切ってつなぐと、長さが**2つの数の和**、はばが**差の $${D}$** の長方形になる。`, [{ play: [f(0, true).fig!, f(1, true).fig!, f(2, true).fig!] }]),
        reason: [`$n+(${B})$ は、2つの数の和である。`],
      },
      answer: d === 1 ? '2つの数の和に等しい' : `2つの数の和の $${d}$ 倍になる`,
      startDesc: `たとえば、$3$ と $${3 + d}$ でためす`,
      ask: '',
      wrongEnds: [[`${what}は、2つの数の積の ${d} 倍になる`, 'かっこの中は、2つの数の和？ 積？']],
      check: `例に出ていない $n=20$ でも試すと、$${rowOf(ps, 20).row}$。和の $${40 + d}$ の $${d}$ 倍になっている`,
      figs: { start: f(0, false), ex: f(1, false), let: f(0, true), exp: f(1, true), shape: f(2, true) },
    },
  };
}

/* ---- 入力 ---- */

const job = (s: Spec, text: string, data: unknown): Job => ({ text, ask: { text: s.ask }, start: 'どんな数になるか予想して、証明する', solve: () => prove(s), data });
const G = '数の性質の証明';
export const NUMS: Part[] = [
  {
    kind: {
      k: 'cons2',
      name: '連続する2つの数',
      group: G,
      sub: '奇数の2乗の差は8の倍数 など',
      form: '連続する2つの {a} について、\n{b} は、どんな数になる？',
      f: [],
      o: [{ name: '数の種類', items: TY_ITEMS }, { name: '調べる計算', items: (['sd', 'p1', 'ss'] as const).map((v) => ({ v, t: REL2[v] })) }],
      ex: [vals('cons2', [], ['odd', 'sd']), vals('cons2', [], ['even', 'p1']), vals('cons2', [], ['int', 'sd']), vals('cons2', [], ['even', 'ss'])],
    },
    read(v) {
      const ty = rOpt(v, 0, ['int', 'even', 'odd'] as const),
        r = rOpt(v, 1, ['sd', 'p1', 'ss'] as const);
      return job(cons2(ty, r), `連続する2つの${TY[ty]}：${{ sd: '2乗の差', p1: '積＋1', ss: '2乗の和' }[r]}`, { n: 2, ty, r });
    },
  },
  {
    kind: {
      k: 'cons3',
      name: '連続する3つの数',
      group: G,
      sub: 'まん中の2乗と両はしの積 など',
      form: '連続する3つの {a} について、\n{b} は、どんな数になる？',
      f: [],
      o: [{ name: '数の種類', items: TY_ITEMS }, { name: '調べる計算', items: (['mid', 'ends', 'p1', 'ss'] as const).map((v) => ({ v, t: REL3[v] })) }],
      ex: [vals('cons3', [], ['int', 'mid']), vals('cons3', [], ['int', 'ends']), vals('cons3', [], ['odd', 'mid']), vals('cons3', [], ['int', 'p1']), vals('cons3', [], ['even', 'ss'])],
    },
    read(v) {
      const ty = rOpt(v, 0, ['int', 'even', 'odd'] as const),
        r = rOpt(v, 1, ['mid', 'ends', 'p1', 'ss'] as const);
      return job(cons3(ty, r), `連続する3つの${TY[ty]}：${{ mid: 'まん中の2乗−両はしの積', ends: '最大と最小の2乗の差', p1: '両はしの積＋1', ss: '2乗の和' }[r]}`, { n: 3, ty, r });
    },
  },
  {
    kind: {
      k: 'cons4',
      name: '連続する4つの数',
      group: G,
      sub: '大きい2つの積−小さい2つの積',
      form: '連続する4つの {a} について、\n大きいほう2つの積から、\n小さいほう2つの積をひいた差は？',
      f: [],
      o: [{ name: '数の種類', items: TY_ITEMS }],
      ex: [vals('cons4', [], ['int']), vals('cons4', [], ['even']), vals('cons4', [], ['odd'])],
    },
    read(v) {
      const ty = rOpt(v, 0, ['int', 'even', 'odd'] as const);
      return job(cons4(ty), `連続する4つの${TY[ty]}：2つずつの積の差`, { n: 4, ty, r: 'pd' });
    },
  },
  {
    kind: {
      k: 'odds',
      name: '奇数と偶数',
      group: G,
      sub: '奇数×奇数、奇数の2乗−1',
      form: '{a} は、\nどんな数になる？',
      f: [],
      o: [{ name: '調べる数', items: (['oo', 'eo', 'o1', 'od'] as const).map((v) => ({ v, t: ODD[v] })) }],
      ex: [vals('odds', [], ['oo']), vals('odds', [], ['o1']), vals('odds', [], ['od']), vals('odds', [], ['eo'])],
    },
    read(v) {
      const k = rOpt(v, 0, ['oo', 'eo', 'o1', 'od'] as const);
      return job(odds(k), ODD[k], { k });
    },
  },
  {
    kind: {
      k: 'dig',
      name: '位を入れかえた数',
      group: G,
      sub: '2けたの数の2乗の差',
      form: '2けたの数の2乗から、\n位を入れかえた数の2乗をひくと、\n{a} になる',
      f: [],
      o: [{ name: '証明すること', items: [{ v: 'm99', t: '99の倍数' }, { v: 'm11', t: '11の倍数' }, { v: 'm9', t: '9の倍数' }] }],
      ex: [vals('dig', [], ['m99']), vals('dig', [], ['m11']), vals('dig', [], ['m9'])],
    },
    read(v) {
      const k = Number(rOpt(v, 0, ['m99', 'm11', 'm9'] as const).slice(1)) as 99 | 11 | 9;
      return { ...job(dig(k), `位を入れかえた数の2乗の差：${k}の倍数`, { k }), start: '文字を使って証明する' };
    },
  },
  {
    kind: {
      k: 'fastp',
      name: '速算のしくみ',
      group: G,
      sub: '35²＝1225 になるわけ',
      form: '{a} が、\n速く計算できるしくみを説明する',
      f: [],
      o: [{ name: '計算の形', items: [{ v: 'five', t: '一の位が5の数の2乗' }, { v: 'ten', t: '十の位が同じで、一の位の和が10の積' }] }],
      ex: [vals('fastp', [], ['five']), vals('fastp', [], ['ten'])],
    },
    read(v) {
      const k = rOpt(v, 0, ['five', 'ten'] as const);
      return {
        text: k === 'five' ? '速算のしくみ：一の位が5の数の2乗' : '速算のしくみ：一の位の和が10の積',
        ask: { text: k === 'five' ? '一の位が 5 の2けたの数の2乗は、$35^2=1225$ のように、\n前に「十の位×（十の位＋1）」、うしろに $25$ をならべた数になる。\nそのわけを、文字を使って説明しよう。' : '十の位が同じで、一の位の和が 10 の2つの数の積は、$42×48=2016$ のように、\n前に「十の位×（十の位＋1）」、うしろに「一の位の積」をならべた数になる。\nそのわけを、文字を使って説明しよう。' },
        start: '速く計算できるしくみを、文字で説明する',
        solve: () => fastp(k),
        data: { k },
      };
    },
  },
  {
    kind: {
      k: 'chg',
      name: '条件を変える',
      group: G,
      sub: '5ずつ大きくなる3つの整数 など',
      form: '{0} ずつ大きくなる整数で、\n{a} は、どうなる？',
      f: [{ name: 'いくつずつ', ops: '', size: 's' }],
      o: [{ name: '調べる計算', items: [{ v: 'mid', t: '3つの数の、まん中の2乗−両はしの積' }, { v: 'sd', t: '2つの数の、2乗の差' }] }],
      ex: [vals('chg', [5], ['mid']), vals('chg', [3], ['sd']), vals('chg', [10], ['mid'])],
    },
    read(v) {
      const d = rInt(v.f[0], 'いくつずつ', { min: 0, max: 40 }),
        r = rOpt(v, 0, ['mid', 'sd'] as const);
      if (d === 0) throw new UserError('0 ずつだと、ぜんぶ同じ数になってしまいます。1 から 40 までの整数にしてください');
      const c = chg(d, r);
      return { ...job(c.spec, r === 'mid' ? `${d}ずつ大きくなる3つの整数：まん中の2乗−両はしの積` : `差が${d}の2つの整数：2乗の差`, { d, r }), ask: { text: c.ask } };
    },
  },
];
