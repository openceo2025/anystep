/* 平方根のおよその値：はさみうち（apx）・小数点の移動（tbl・tbl2）。 */
import { Q, qdiv, qeq, qmul, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { choose, steps, why, type Builder } from '../../kit/build.ts';
import { ctr, eq } from '../../kit/line.ts';
import { until } from '../../kit/rng.ts';
import type { KitSolution, Why } from '../../kit/theme.ts';
import { rOpt, vals } from '../../kit/vals.ts';
import { plain } from '../../math/m.ts';
import { nMx, qnum } from '../../math/num.ts';
import { rootsFig, zoomFig, type Pinch } from './figs.ts';
import { hundredFig, shiftFig, type Tape } from './figs2.ts';
import { flo, nMxS, qsqrt, readN, sqOf, type N, type Part } from './part.ts';

/* ---- apx：はさみうち ---- */

interface ApxP {
  a: N;
  k: 1 | 2 | 3;
}
/** 覚え方（語呂合わせ） */
export const GORO: Record<number, [string, string]> = {
  2: ['1.41421356…', 'ひとよひとよに ひとみごろ'],
  3: ['1.7320508…', 'ひとなみに おごれや'],
  5: ['2.2360679…', 'ふじさんろく オウムなく'],
};
/** √v を小数第 k 位で切った数（10^k 倍した整数） */
export function cutRoot(q: Rat, k: number): number {
  let r = Math.floor(Math.sqrt(qnum(q)) * 10 ** k);
  const big = (x: number): boolean => x * x * q.d > q.n * 10 ** (2 * k);
  while (big(r)) r--;
  while (!big(r + 1)) r++;
  return r;
}
const at10 = (r: number, k: number): string => (r / 10 ** k).toFixed(k);
const sq10 = (r: number, k: number): string => flo((r * r) / 10 ** (2 * k), 2 * k);

export const apx: Part<ApxP> = {
  kind: {
    k: 'apx',
    name: 'およその値',
    group: 'およその値',
    sub: '√2 を小数で求める',
    form: '√ の中が {0} のとき、√ の値を\n小数第 {a} 位まで求める',
    f: [{ name: '√の中の数', ops: '.', size: 's' }],
    o: [{ name: 'けた', items: [{ v: 'd1', t: '1' }, { v: 'd2', t: '2' }, { v: 'd3', t: '3' }] }],
    ex: [vals('apx', [2], ['d2']), vals('apx', [7], ['d2']), vals('apx', [10], ['d3']), vals('apx', [50], ['d1']), vals('apx', ['0.5'], ['d2'])],
  },
  make: (t) => vals('apx', [until(() => { const n = t.chance(0.7) ? t.ri(2, 30) : t.ri(31, 99); return Number.isInteger(Math.sqrt(n)) ? null : n; })], [t.pick(['d1', 'd1', 'd2', 'd2', 'd2'])]),
  read(v) {
    const a = readN(v.f[0], '√の中の数', { min: 0, max: 9999, noFrac: true });
    if (a.q.n === 0) throw new UserError('√0 は 0 です。0 より大きい数を入れてください');
    if (a.q.d > 100) throw new UserError('√の中の数は、小数第2位までにしてください');
    return { a, k: Number(rOpt(v, 0, ['d1', 'd2', 'd3'])[1]) as 1 | 2 | 3 };
  },
  text: (p) => `√${plain(p.a.s)} の値を小数第${p.k}位まで`,
  ask: (p) => ({ text: `$√{${p.a.s}}$ のおよその値を、小数第 $${p.k}$ 位まで求める。` }),
  start: (p) => `$√{${p.a.s}}$ が、どの数の間にあるかを調べる`,
  solve({ a, k }) {
    const b = steps();
    const T = `√{${a.s}}`,
      x = Math.sqrt(qnum(a.q)),
      n = { v: x, t: T, q: a.s },
      ex = qsqrt(a.q);
    if (ex) {
      const s = nMx(ex, true);
      const f = (st: 0 | 1): ReturnType<typeof rootsFig> => rootsFig({ s: x, r: { side: st ? s : '？', area: a.s, hot: !!st }, alt: `面積 ${plain(a.s)} の正方形` });
      b.start(eq('x', T), { label: '求める数', desc: `$${T}$ は、2乗すると $${a.s}$ になる正の数`, goal: `2乗すると $${a.s}$ になる数をさがす`, fig: f(0) });
      b.add(eq('x', s), { label: 'ちょうどの数になる', goal: '√をはずす', desc: `$${sqOf(s)}=${a.s}$ だから、ちょうど $${s}$`, fig: f(1), why: why('なぜ、「およそ」ではないの？', '√の中が2乗の数なら、√ はちょうどはずれる。', [{ lines: ctr(`${s}×${s}=${a.s}`) }]), quiz: choose(`$${T}$ の値は？`, `$${s}$`, [[`$${nMx(qdiv(a.q, Q(2)), true)}$`, '半分ではないよ。2乗してたしかめよう'], [`$±${s}$`, '√ が表すのは、正のほうだけだよ'], [`$${nMx(qmul(ex, Q(2)), true)}$`, '2乗してたしかめよう']]) });
      return b.done({ answer: `$${s}$（ちょうどの値）`, check: `$${sqOf(s)}=${a.s}$。ぴったり合う！`, doneGoal: 'ちょうどの数だった！' });
    }
    const lo0 = cutRoot(a.q, 0);
    const from0 = Math.max(0, lo0 - 2),
      to0 = from0 + 5;
    const pin = (j: number): Pinch => {
      const r = cutRoot(a.q, j);
      return { lo: at10(r, j), hi: at10(r + 1, j), loSq: sq10(r, j), hiSq: sq10(r + 1, j) };
    };
    const view = (j: number, p: boolean, pt = true): ReturnType<typeof zoomFig> => {
      if (j === 0) return zoomFig(n, from0, to0, 1, { pin: p ? pin(0) : null, pt, alt: `${from0} から ${to0} までの数直線` });
      const r = cutRoot(a.q, j - 1),
        u = 10 ** (j - 1);
      return zoomFig(n, r / u, (r + 1) / u, 1 / (u * 10), { pin: p ? pin(j) : null, pt, alt: `${at10(r, j - 1)} から ${at10(r + 1, j - 1)} までを拡大した数直線` });
    };
    b.start(ctr(`(${T})^2=${a.s}`), { label: '求める数', desc: `$${T}$ は、2乗すると $${a.s}$ になる正の数。2乗してくらべながら、場所をしぼっていく`, goal: `$${T}$ が、どの数の間にあるかを調べる`, fig: view(0, false, false) });
    for (let j = 0; j <= k; j++) {
      const p = pin(j),
        r = cutRoot(a.q, j);
      const name = j === 0 ? '整数ではさむ' : `小数第${j}位を決める`;
      const half = nMx(qdiv(a.q, Q(2)), true);
      b.group({
        label: name,
        goal: j === 0 ? `$${T}$ が、どの整数の間にあるかを調べる` : `$${pin(j - 1).lo}$ と $${pin(j - 1).hi}$ の間を、10等分して調べる`,
        desc: `$${p.lo}^2=${p.loSq}$、$${p.hi}^2=${p.hiSq}$。$${a.s}$ は、この間にある`,
        quiz: choose(`$${T}$ は、どの間にある？`, `$${p.lo}$ と $${p.hi}$ の間`, [
          j === 0 && a.q.d === 1 && lo0 + 1 < a.q.n / 2 ? [`$${half}$ のあたり`, `$${half}$ は半分の数。2乗すると $${a.s}$ よりずっと大きいよ`] : null,
          r > 0 && !(j > 0 && r % 10 === 0) ? [`$${at10(r - 1, j)}$ と $${at10(r, j)}$ の間`, `$${at10(r, j)}^2=${sq10(r, j)}$。$${a.s}$ より小さいから、もっと右だよ`] : null,
          !(j > 0 && r % 10 === 9) ? [`$${at10(r + 1, j)}$ と $${at10(r + 2, j)}$ の間`, `$${at10(r + 1, j)}^2=${sq10(r + 1, j)}$。$${a.s}$ をこえてしまうよ`] : null,
          r > 1 && j > 0 && r % 10 >= 2 ? [`$${at10(r - 2, j)}$ と $${at10(r - 1, j)}$ の間`, '2乗して、もとの数に近いほうをさがそう'] : null,
        ]),
      });
      b.step([ctr(`#a{${p.lo}}^2=${p.loSq}`), ctr(`#b{${p.hi}}^2=${p.hiSq}`)], {
        label: j === 0 ? '整数を2乗する' : '間の数を2乗する',
        desc: j === 0 ? `$${a.s}$ をはさむ、となりどうしの2乗の数をさがす` : `$${pin(j - 1).lo}$ と $${pin(j - 1).hi}$ の間を大きくして見る。順に2乗して、$${a.s}$ をこえる所をさがす`,
        fresh: true,
        fig: view(j, false),
      });
      b.step(ctr(`#a{${p.lo}}<#c{${T}}<#b{${p.hi}}`), {
        label: 'はさむ',
        desc: `$${p.loSq}<${a.s}<${p.hiSq}$ だから、$${T}$ はこの間`,
        fig: view(j, true),
        fresh: true,
        why:
          j === 0
            ? why('なぜ、2乗してくらべるの？', '正の数は、2乗しても大小の順が変わらない。√ が消えて、くらべやすくなる。', [{ fig: rootsFig({ s: x, nb: true, r: { side: T, area: a.s }, alt: `面積 ${plain(a.s)} の正方形` }), note: `面積が $${p.loSq}$ と $${p.hiSq}$ の間だから、1辺は $${p.lo}$ と $${p.hi}$ の間` }], `$${T}$ を $${half}$ としないように。$${half}^2$ は $${nMx(Q(a.q.n * a.q.n, a.q.d * a.q.d * 4), true)}$ だよ。`)
            : why(`$${p.lo}$ は、どうやって見つけるの？`, `まん中あたりの数から2乗して、$${a.s}$ **より小さいか、大きいか**で、しぼっていく。`, [{ lines: near(a.q, r, j).map((q) => ctr(`${at10(q, j)}^2=${sq10(q, j)}`)), note: `$${a.s}$ をこえる手前が $${p.lo}$` }, { play: [view(j - 1, true), view(j, false), view(j, true)], note: 'みどりの所を、10倍に拡大していく' }]),
      });
    }
    const R = at10(cutRoot(a.q, k), k),
      more = at10(cutRoot(a.q, k + 1), k + 1),
      up = Number(more[more.length - 1]) >= 5;
    const g = GORO[a.q.d === 1 ? a.q.n : 0];
    b.add(ctr(`${T}=${R}…`), {
      label: `小数第${k}位まで書く`,
      goal: 'はさんだ結果から、およその値を書く',
      desc: `$${R}$ と $${at10(cutRoot(a.q, k) + 1, k)}$ の間だから、$${R}$ のあとに、まだ数字が続く`,
      fresh: true,
      why: why('この小数は、どこまで続くの？', `$${T}$ は、**終わりがなく、同じならびのくり返しにもならない小数**。だから、$${R}$ は「およその値（近似値）」。`, [
        { lines: [ctr(`${R}^2=${sq10(cutRoot(a.q, k), k)}`)], note: `$${a.s}$ ちょうどには、ならない` },
        g ? { text: `電卓だと $${T}=${g[0]}$。「${g[1]}」と覚える人もいるよ。` } : { text: `電卓の √ のキーを使うと、$${flo(Math.floor(x * 1e7) / 1e7, 7)}…$ と出る。電卓の数も、とちゅうで切れたものだよ。` },
      ], `$${T}=${R}$ と、ちょうど等しいように書かないこと。$≒$ か、$${R}…$ と書こう。`),
      quiz: choose('正しい書き方は、どれ？', `$${T}=${R}…$`, [
        [`$${T}=${R}$`, `$${R}$ を2乗しても、ちょうど $${a.s}$ にはならないよ`],
        [`$${T}=${at10(cutRoot(a.q, k) + 3, k)}…$`, 'はさんだ2つの数を、もう一度見よう'],
      ]),
    });
    return b.done({
      answer: `$${T}=${R}…$${up ? `\n（四捨五入すると、約 $${at10(cutRoot(a.q, k) + 1, k)}$）` : `\n（約 $${R}$）`}`,
      check: `$${R}^2=${sq10(cutRoot(a.q, k), k)}$、$${at10(cutRoot(a.q, k) + 1, k)}^2=${sq10(cutRoot(a.q, k) + 1, k)}$。$${a.s}$ は、ちゃんとこの間にある！${up ? `\n次のけたまで見ると $${more}…$。だから、四捨五入すると $${at10(cutRoot(a.q, k) + 1, k)}$。` : ''}`,
      doneGoal: 'およその値が、分かった！',
    });
  },
};
/** r を見つけるまでに、ためす数（3つ） */
const near = (_q: Rat, r: number, j: number): number[] => {
  const mid10 = Math.floor(r / 10) * 10 + 5;
  const a = j > 0 ? [mid10, r, r + 1] : [r, r + 1];
  return [...new Set(a)].sort((x, y) => x - y);
};

/* ---- tbl：小数点の移動 ---- */

interface TblP {
  /** 使う値 */
  a: N;
  /** √a の値（打ったまま） */
  v: string;
  /** もう1つの値（tbl2） */
  o?: { a: N; v: string };
  /** 求める √ の中 */
  c: N;
  /** c = a × 100^k。使えないときは null */
  k: number | null;
}
const TEN = [2, 3, 5, 6, 7, 10, 20, 30, 50];
/** 文字の小数 → 数字のならびと、小数点の場所 */
const digits = (s: string): { d: string; at: number } => {
  const i = s.indexOf('.');
  return i < 0 ? { d: s, at: s.length } : { d: s.slice(0, i) + s.slice(i + 1), at: i };
};
/** 小数点を k けた動かす（右が正）。いらない 0 はとる */
export function shift(s: string, k: number): string {
  let { d, at } = digits(s);
  at += k;
  while (at < 1) {
    d = '0' + d;
    at++;
  }
  while (d.length < at) d += '0';
  let int = d.slice(0, at).replace(/^0+(?=\d)/, '');
  const fr = d.slice(at);
  if (!int) int = '0';
  return fr ? `${int}.${fr}` : int;
}
/** 1.414^2=1.999396 の形。小数の2乗を、切らずにちょうど書く */
export function sqEx(s: string): string {
  const { d, at } = digits(s),
    k = 2 * (d.length - at);
  const p = String(BigInt(d) * BigInt(d)).padStart(k + 1, '0');
  const r = k ? `${p.slice(0, -k)}.${p.slice(-k)}`.replace(/\.?0+$/, '') : p;
  return `${s}^2=${r}`;
}
/** 100 の何乗倍か。100 の何乗でもなければ null */
function pow100(q: Rat): number | null {
  for (let k = -3; k <= 3; k++) if (qeq(q, k >= 0 ? Q(100 ** k) : Q(1, 100 ** -k))) return k;
  return null;
}
const pow10odd = (q: Rat): boolean => [-5, -3, -1, 1, 3, 5].some((e) => qeq(q, e > 0 ? Q(10 ** e) : Q(1, 10 ** -e)));
const rootVal = (n: number, k: number = 3): string => (Math.round(Math.sqrt(n) * 10 ** k) / 10 ** k).toFixed(k);

function readPair(v: ReturnType<typeof vals>, i: number, name: string): { a: N; v: string } {
  const a = readN(v.f[i], `${name}√の中の数`, { pos: true, max: 10000, noFrac: true });
  const x = readN(v.f[i + 1], `${name}√の値`, { pos: true, noFrac: true });
  const want = Math.sqrt(qnum(a.q));
  if (Math.abs(qnum(x.q) - want) > want * 0.02) throw new UserError(`√${plain(a.s)} の値は、約 ${flo(want, 3)} です。${name}√の値を見直してください`);
  return { a, v: nMxS(v.f[i + 1]) };
}
const pick100 = (t: Parameters<typeof apx.make>[0]): number => t.pick([1, 1, 1, -1, -1, -1, 2, -2]);
const target = (n: number, k: number): string => shift(String(n), 2 * k);

export const tbl: Part<TblP> = {
  kind: {
    k: 'tbl',
    name: '小数点の移動',
    group: 'およその値',
    sub: '√2＝1.414 から √200 を求める',
    form: '√ の中が {0} のとき、\n√ の値は {1}\n√ の中が {2} のときの値は？',
    f: [
      { name: '√の中の数', ops: '.', size: 's' },
      { name: '√の値', ops: '.', size: 'm' },
      { name: '求める√の中の数', ops: '.', size: 'm' },
    ],
    ex: [vals('tbl', [2, '1.414', 200]), vals('tbl', [2, '1.414', '0.02']), vals('tbl', [5, '2.236', 50000]), vals('tbl', [2, '1.414', 20])],
    note: '最後の例は、この値だけでは求められない問題',
  },
  make(t) {
    const n = t.pick(TEN);
    return vals('tbl', [n, rootVal(n), target(n, pick100(t))]);
  },
  read(v) {
    const p = readPair(v, 0, '');
    const c = readN(v.f[2], '求める√の中の数', { pos: true, noFrac: true });
    const r = qdiv(c.q, p.a.q),
      k = pow100(r);
    if (k === 0) throw new UserError('求める√が、もとの√と同じ数です。ちがう数にしてください');
    if (k === null && !pow10odd(r)) throw new UserError(`√${plain(c.s)} は、小数点を動かすだけでは求められません。${plain(p.a.s)} を 100倍・10000倍・100分の1 にした数を入れてください（√12＝2√3 のように形を変える問題は、「√の計算STEP」の「√の値を使う」で解けます）`);
    return { ...p, c, k };
  },
  text: (p) => `√${plain(p.a.s)}＝${p.v} のときの √${plain(p.c.s)} の値`,
  ask: (p) => ({ text: `$√{${p.a.s}}=${p.v}$ として、$√{${p.c.s}}$ の値を求める。` }),
  start: (p) => `$${p.c.s}$ が、$${p.a.s}$ の何倍かを調べる`,
  solve: solveTbl,
};
export const tbl2: Part<TblP> = {
  kind: {
    k: 'tbl2',
    name: 'どちらの値を使うか',
    group: 'およその値',
    sub: '√2 と √20 のどちらを使う？',
    form: '√ {0} の値は {1}\n√ {2} の値は {3}\n√ {4} の値は？',
    f: [
      { name: '1つめの√の中の数', ops: '.', size: 's' },
      { name: '1つめの√の値', ops: '.', size: 's' },
      { name: '2つめの√の中の数', ops: '.', size: 's' },
      { name: '2つめの√の値', ops: '.', size: 's' },
      { name: '求める√の中の数', ops: '.', size: 'm' },
    ],
    ex: [vals('tbl2', [2, '1.414', 20, '4.472', 2000]), vals('tbl2', [3, '1.732', 30, '5.477', '0.3']), vals('tbl2', [5, '2.236', 50, '7.071', 500])],
  },
  make(t) {
    const n = t.pick([2, 3, 5, 6, 7]),
      big = t.chance(0.6),
      m = big ? n * 10 : n;
    return vals('tbl2', [n, rootVal(n), n * 10, rootVal(n * 10), target(m, big ? t.pick([1, -1, 1, -1, 2]) : pick100(t))]);
  },
  read(v) {
    const p = readPair(v, 0, '1つめの'),
      q = readPair(v, 2, '2つめの');
    const c = readN(v.f[4], '求める√の中の数', { pos: true, noFrac: true });
    if (qeq(p.a.q, q.a.q)) throw new UserError('2つの√の中の数を、ちがう数にしてください');
    const k1 = pow100(qdiv(c.q, p.a.q)),
      k2 = pow100(qdiv(c.q, q.a.q));
    if (k1 === 0 || k2 === 0) throw new UserError('求める√が、もとの√と同じ数です。ちがう数にしてください');
    if (k1 !== null) return { ...p, o: q, c, k: k1 };
    if (k2 !== null) return { ...q, o: p, c, k: k2 };
    throw new UserError(`√${plain(c.s)} は、この2つの値から、小数点を動かすだけでは求められません。数を見直してください`);
  },
  text: (p) => {
    const [x, y] = qnum(p.a.q) < qnum(p.o!.a.q) ? [p, p.o!] : [p.o!, p];
    return `√${plain(x.a.s)} と √${plain(y.a.s)} から √${plain(p.c.s)} の値`;
  },
  ask: (p) => {
    const [x, y] = qnum(p.a.q) < qnum(p.o!.a.q) ? [p, p.o!] : [p.o!, p];
    return { text: `$√{${x.a.s}}=${x.v}$、$√{${y.a.s}}=${y.v}$ として、$√{${p.c.s}}$ の値を求める。` };
  },
  start: () => 'どちらの値が使えるかを調べる',
  solve: solveTbl,
};

/** 0.02 の 02 のように、2けたずつ区切った見せ方 */
const whyHundred = (a: string, v: string, k: number): Why => {
  const n = 10 ** Math.abs(k);
  return why(
    k > 0 ? `なぜ、${100 ** k}倍が ${n}倍になるの？` : `なぜ、${100 ** -k}分の1が ${n}分の1になるの？`,
    `**1辺を10倍**すると、面積は 10 × 10 で**100倍**になる。だから、面積が${k > 0 ? '100倍なら、1辺は10倍' : '100分の1なら、1辺は10分の1'}。`,
    [{ fig: hundredFig(a), note: `面積 $${a}$ の正方形を、たてに10個、よこに10個ならべると、面積は $${shift(a, 2)}$。1辺は $√{${a}}$ の10倍` }, { lines: [ctr(`(${v}×10)^2`), ctr(`=${v}^2×10^2`), ctr(`≒${a}×100`)], note: '2乗すると、10 も2回かかる' }],
    '√の中が 100倍でも、√の値は 100倍にはならないよ。',
  );
};
function solveTbl(p: TblP): KitSolution {
  const b = steps();
  const { a, c, k } = p;
  const A = digits(a.s),
    V = digits(p.v);
  const T = `√{${c.s}}`;
  if (k === null) return cannot(p, b);
  const up = k > 0,
    ak = Math.abs(k),
    n100 = 100 ** ak,
    n10 = 10 ** ak,
    R = shift(p.v, k);
  const rows: Tape[] = [
    { id: 'n', name: '√の中', digits: A.d, at: A.at, to: A.at + 2 * k, pen: 'a', note: `${2 * ak}けた` },
    { id: 'v', name: '√の値', digits: V.d, at: V.at, to: V.at + k, pen: 'b', note: `${ak}けた` },
  ];
  const fig = (m: [boolean, boolean]): ReturnType<typeof shiftFig> => shiftFig(rows, m, `√の中 ${m[0] ? c.s : a.s}、√の値 ${m[1] ? R : p.v}`);
  const x = `${up ? '×' : '÷'}${n100}`,
    y = `${up ? '×' : '÷'}${n10}`;
  if (p.o) {
    const [s1, s2] = qnum(a.q) < qnum(p.o.a.q) ? [p, p.o] : [p.o, p];
    b.start([ctr(`√{${s1.a.s}}=${s1.v}`), ctr(`√{${s2.a.s}}=${s2.v}`)], { label: '分かっている値', desc: `$${T}$ を求めるのに、どちらの値が使えるかを考える`, goal: 'どちらの値が使えるかを調べる', fig: shiftFig([s1, s2].map((s, i) => ({ id: s === p ? 'v' : 'w', name: `√{${s.a.s}}`, ...((d) => ({ digits: d.d, at: d.at }))(digits(s.v)), pen: i ? 'c' : 'b' })), [false, false], `√${plain(s1.a.s)} の値と √${plain(s2.a.s)} の値`) });
    b.add([ctr(`#a{${c.s}}=#a{${a.s}}${x}`), ctr(`${c.s}=${p.o.a.s}${qnum(c.q) > qnum(p.o.a.q) ? '×' : '÷'}${nMx(qnum(c.q) > qnum(p.o.a.q) ? qdiv(c.q, p.o.a.q) : qdiv(p.o.a.q, c.q))}`)], {
      label: '使う値をえらぶ',
      goal: '100倍・100分の1 でつながるほうを、えらぶ',
      desc: `$${a.s}$ なら、ちょうど ${up ? `${n100}倍` : `${n100}分の1`}。だから、$√{${a.s}}$ を使う`,
      fresh: true,
      fig: fig([true, false]),
      why: why('どうやって、見分けるの？', '小数点から**2けたずつ**区切る。はじめの区切りの数が、使う √ の中の数。', [{ lines: ctr(groupTwo(c.s)), note: `小数点から2けたずつ区切ると、はじめのまとまりは $${lead(c.s)}$${qnum(a.q) === Number(lead(c.s)) ? '' : `。$${a.s}$ と、同じ数字のならび`}` }, { text: `10倍や1000倍だと、√ の値は 10倍にならないから、小数点を動かすだけでは求められない。` }], '1けたずつではなく、2けたずつ。'),
      quiz: choose(`$${T}$ には、どちらの値を使う？`, `$√{${a.s}}=${p.v}$`, [[`$√{${p.o.a.s}}=${p.o.v}$`, `$${c.s}$ は、$${p.o.a.s}$ の何倍になるかな。100倍か、100分の1 でつながるほうを使うよ`], ['どちらを使ってもよい', '小数点から2けたずつ区切って、見分けよう']]),
    });
  } else {
    b.start(eq(`√{${a.s}}`, p.v), { label: '分かっている値', desc: `これを使って、$${T}$ の値を求める`, goal: `$${c.s}$ が、$${a.s}$ の何倍かを調べる`, fig: fig([false, false]) });
    b.add(eq(`#a{${c.s}}`, `#a{${a.s}}#e{${x}}`), {
      label: '√の中が何倍か見る',
      goal: `$${c.s}$ が、$${a.s}$ の何倍かを調べる`,
      desc: `√の中は、${up ? `${n100}倍` : `${n100}分の1`}。小数点が ${2 * ak}けた、${up ? '右' : '左'}へ動いた`,
      fresh: true,
      fig: fig([true, false]),
      why: why('なぜ、100倍かどうかを見るの？', '100 は $10^2$。√ をとると、ちょうど 10 になる数だから。', [{ lines: [ctr('√{100}=10'), ctr('√{10000}=100'), ctr('√{10}≒3.162')], note: '10倍や1000倍では、きれいな数にならない' }]),
      quiz: choose(`$${c.s}$ は、$${a.s}$ の何倍？`, up ? `$${n100}$ 倍` : `$[1/${n100}]$ 倍`, [
        [up ? `$${n10}$ 倍` : `$[1/${n10}]$ 倍`, 'けたの数を、もう一度数えよう'],
        [up ? `$${n100 * 10}$ 倍` : `$[1/${n100 * 10}]$ 倍`, '小数点が何けた動いたか、数えよう'],
      ]),
    });
  }
  b.add(eq(T, `√{${a.s}}#e{${y}}`), {
    label: '√の値が何倍か決める',
    goal: '√の値は、何倍になるかを考える',
    desc: `面積が ${up ? `${n100}倍` : `${n100}分の1`}だと、1辺は ${up ? `${n10}倍` : `${n10}分の1`}`,
    fresh: true,
    why: whyHundred(a.s, p.v, k),
    quiz: choose(`√の中が ${up ? `${n100}倍` : `${n100}分の1`}だと、√の値は？`, up ? `$${n10}$ 倍` : `$[1/${n10}]$ 倍`, [
      [up ? `$${n100}$ 倍` : `$[1/${n100}]$ 倍`, '√の中と値は、同じ倍にはならないよ。正方形の1辺を考えよう'],
      [up ? `$${n100 / 2}$ 倍` : `$[1/${n100 / 2}]$ 倍`, '半分ではなく、2乗する前の数だよ'],
    ]),
  });
  b.add(eq(T, `${p.v}#e{${y}}`), { label: '値を入れる', goal: `$√{${a.s}}$ を、$${p.v}$ におきかえる`, desc: `$√{${a.s}}=${p.v}$ を使う` });
  b.add(eq(T, R), {
    label: '小数点を動かす',
    goal: `$${p.v}$ の小数点を、${ak}けた動かす`,
    desc: `小数点を${up ? '右' : '左'}へ${ak}けた動かすと $${R}$`,
    fig: fig([true, true]),
    quiz: choose(`$${p.v}${y}$ は、いくつ？`, `$${R}$`, [
      [`$${shift(p.v, 2 * k)}$`, `動かすのは、√の中のけた数の半分だよ`],
      [`$${shift(p.v, -k)}$`, '小数点を動かす向きを、見直そう'],
      [`$${shift(p.v, k > 0 ? k + 2 : k - 2)}$`, '何けた動かすか、もう一度たしかめよう'],
    ]),
    why: why('√の中が2けた、値は1けた？', '√の中の小数点が**2けた**動くと、√の値の小数点は、同じ向きに**1けた**動く。', [{ play: [fig([false, false]), fig([true, false]), fig([true, true])], note: `上が2けた動くたびに、下は1けた動く` }]),
  });
  const v2 = Number(R);
  return b.done({ answer: `$${T}=${R}$`, check: `$${sqEx(R)}$${Math.abs(v2 * v2 - qnum(c.q)) < 1e-12 ? '。ぴったり合う！' : ` で、ほぼ $${c.s}$。合っている！`}`, doneGoal: '小数点を動かすだけで、求められた！' });
}
/** 小数点から2けたずつ区切った形（20|00、0.02） */
function groupTwo(s: string): string {
  const { d, at } = digits(s);
  let int = d.slice(0, at);
  let fr = d.slice(at);
  if (fr.length % 2) fr += '0';
  const gi: string[] = [];
  while (int.length > 2) {
    gi.unshift(int.slice(-2));
    int = int.slice(0, -2);
  }
  gi.unshift(int);
  const gf = fr.match(/../g) ?? [];
  return `${gi.map((x) => `'${x}'`).join('"｜"')}${gf.length ? `"."${gf.map((x) => `'${x}'`).join('"｜"')}` : ''}`;
}
/** 0 でない、はじめのまとまり */
function lead(s: string): string {
  const { d, at } = digits(s);
  let int = d.slice(0, at);
  let fr = d.slice(at);
  if (fr.length % 2) fr += '0';
  if (int.length % 2) int = '0' + int;
  const g = (int + fr).match(/../g) ?? [];
  return String(Number(g.find((x) => Number(x) > 0) ?? '0'));
}
/** √20 を √2 から求めようとしたとき：10倍では、小数点を動かすだけでは求められない */
function cannot(p: TblP, b: Builder): KitSolution {
  const { a, c } = p;
  const r = qdiv(c.q, a.q),
    up = r.n > r.d,
    m = up ? r.n : r.d,
    real = Math.sqrt(qnum(c.q)),
    A = digits(a.s);
  const e = String(m).length - 1;
  const rows: Tape[] = [{ id: 'n', name: '√の中', digits: A.d, at: A.at, to: A.at + (up ? e : -e), pen: 'a', note: `${e}けた` }];
  const V = digits(p.v);
  rows.push({ id: 'v', name: '√の値', digits: V.d, at: V.at, pen: 'b' });
  const word = up ? `${m}倍` : `${m}分の1`;
  b.start(eq(`√{${a.s}}`, p.v), { label: '分かっている値', desc: `これを使って、$√{${c.s}}$ の値を求められるかを考える`, goal: `$${c.s}$ が、$${a.s}$ の何倍かを調べる`, fig: shiftFig(rows, [false, false], `√の中 ${a.s}`) });
  b.add(eq(`#a{${c.s}}`, `#a{${a.s}}#e{${up ? '×' : '÷'}${m}}`), { label: '√の中が何倍か見る', goal: `$${c.s}$ が、$${a.s}$ の何倍かを調べる`, desc: `√の中は、${word}。小数点が ${e}けた動いた`, fresh: true, fig: shiftFig(rows, [true, false], `√の中 ${c.s}`) });
  b.add(eq(`√{${m}}`, `${flo(Math.sqrt(m), 3)}…`), {
    label: '√の値が何倍か調べる',
    goal: `${word}のとき、√の値がどうなるかを調べる`,
    desc: `$√{${m}}$ は、10 や 100 のような、きりのよい数にならない`,
    fresh: true,
    why: why('なぜ、小数点を動かすだけではだめなの？', `√の値が 10倍になるのは、√の中が **100倍**のとき。${word}では、きれいに動かない。`, [{ lines: [ctr(`(${p.v}×10)^2≒${a.s}×100`), ctr(`√{${a.s}}×10≒√{${shift(a.s, 2)}}`)], note: `$${shift(p.v, 1)}$ は、$√{${shift(a.s, 2)}}$ の値` }], '小数点が動くのは、√の中が**2けたずつ**動くときだけ。'),
    quiz: choose(`$√{${c.s}}$ は、$√{${a.s}}$ の ${word}になる？`, 'ならない', [['なる', '正方形の1辺が10倍だと、面積は何倍かな']]),
  });
  b.add(ctr(`√{${c.s}}≠${shift(p.v, up ? e : -e)}`), {
    label: '求められないと分かる',
    goal: 'この値だけで求められるかを、決める',
    desc: `小数点を動かすだけでは求められない。$√{${lead(c.s)}}$ の値が、別にひつよう`,
    fresh: true,
    why: why('では、どうすればいいの？', '小数点から2けたずつ区切って、はじめのまとまりの √ の値を使う。', [{ lines: [ctr(groupTwo(c.s)), ctr(`√{${c.s}}≒${flo(real, 3)}`)], note: `$√{${lead(c.s)}}≒${flo(Math.sqrt(Number(lead(c.s))), 3)}$ を使えば、小数点を動かして求められる` }]),
  });
  return b.done({ answer: `$√{${a.s}}$ の値だけでは、小数点を動かして求めることはできない（$√{${c.s}}≒${flo(real, 3)}$）`, check: `$${sqEx(shift(p.v, up ? e : -e))}$。$${c.s}$ とは、ちがう数になる。`, doneGoal: '10倍ではだめ。100倍なら、よい！' });
}
