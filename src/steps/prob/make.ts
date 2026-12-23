/* 出題。どのレベルも、いくつかの型をまぜる。形は「人が打ったもの」（Vals）なので、どの問題も入力で解ける。
 * 確率が 0 や 1 になる問題は、レベル1でときどきだけ出す（意味を説明するため）。ほかのレベルでは出さない。 */
import { until, type Tools } from '../../kit/rng.ts';
import { vals, type Vals } from '../../kit/vals.ts';
import { D6, ok, range, S, type CondK } from './base.ts';

type G = (t: Tools) => Vals | null;
/** 重みつきで、どれか1つをえらぶ */
const mix =
  (gs: [number, G][]): ((t: Tools) => Vals) =>
  (t) => {
    const sum = gs.reduce((s, g) => s + g[0], 0);
    let r = t.rng() * sum;
    const g = gs.find((x) => (r -= x[0]) < 0) ?? gs[0];
    return until(() => g[1](t));
  };
/** 出てくる値 vs に合う条件を1つ作る。当てはまる数が min 以上、全部よりは少なくなるようにする */
function cond(t: Tools, vs: readonly number[], ks: readonly CondK[], o: { min?: number; max?: number } = {}): [CondK, string] | null {
  const c = t.pick(ks),
    lo = Math.min(...vs),
    hi = Math.max(...vs);
  const n = c === 'mul' ? t.pick([2, 3, 3, 4, 5, 6]) : c === 'div' ? t.pick([4, 6, 6, 8, 10, 12, 12, 18, 20]) : ['even', 'odd', 'prime'].includes(c) ? 0 : t.ri(lo, hi);
  if (c === 'mul' && n === 2) return null;
  const hit = vs.filter((v) => ok({ c, n }, v)).length;
  if (hit < (o.min ?? 1) || hit >= vs.length || hit > (o.max ?? vs.length)) return null;
  if ((c === 'ge' || c === 'le') && hit < 2) return null;
  return [c, ['even', 'odd', 'prime'].includes(c) ? '' : S(n)];
}
const D2 = (f: (a: number, b: number) => number): number[] => D6.flatMap((a) => D6.map((b) => f(a, b)));

/* ---- レベル1：1回だけ ---- */
const die1: G = (t) => {
  if (t.chance(0.05)) return t.chance(0.5) ? vals('die1', [7], ['ge']) : vals('die1', [6], ['le']);
  const c = cond(t, D6, ['ge', 'le', 'mul', 'div', 'even', 'odd', 'prime', 'eq']);
  return c && vals('die1', [c[1]], [c[0]]);
};
const card1: G = (t) => {
  const N = t.pick([8, 9, 10, 10, 12, 15, 16, 18, 20, 20, 24, 25, 30]);
  const c = cond(t, range(N, 1), ['mul', 'mul', 'div', 'prime', 'ge', 'le', 'odd', 'even']);
  if (!c || (c[0] === 'div' && Number(c[1]) > N)) return null;
  return vals('card1', [N, c[1]], [c[0]]);
};
/* 当たりの数は、約分できるときも、できないときもあるように */
const lot1: G = (t) => {
  const n = t.pick([5, 8, 10, 12, 15, 20, 25, 30]);
  return vals('lot1', [n, t.ri(1, Math.max(2, Math.floor(n * 0.45)))], [t.chance(0.7) ? 'win' : 'lose']);
};
const ball1: G = (t) => {
  const r = t.ri(1, 7),
    w = t.ri(1, 7),
    b = t.chance(0.35) ? 0 : t.ri(1, 6);
  if (r + w + b > 14 || r + w + b < 4) return null;
  const to = t.pick(b ? ['r', 'w', 'b', 'rw', 'nr'] : t.chance(0.12) ? ['b', 'rw'] : ['r', 'w']);
  return vals('ball1', [r, w, b], [to]);
};
const trump: G = (t) => {
  const to = t.pick(['heart', 'red', 'face', 'face', 'ace', 'num', 'num', 'hface', 'joker']);
  return vals('trump', [to === 'num' ? t.ri(2, 10) : ''], [to]);
};
const orand: G = (t) => {
  const N = t.pick([10, 12, 15, 20, 20, 24, 30]),
    [a, b] = t.pick([[2, 3], [3, 4], [2, 5], [3, 5], [4, 6], [4, 5]]);
  return vals('orand', [N, a, b], [t.pick(a * b <= N || (a === 4 && b === 6 && N >= 12) ? ['or', 'or', 'and', 'nor'] : ['or'])]);
};
const even: G = (t) => {
  const r = t.ri(1, 6),
    w = t.chance(0.2) ? r : t.ri(1, 6);
  return r + w < 3 ? null : vals('even', [r, w]);
};
const times: G = (t) => {
  const c = cond(t, D6, ['eq', 'eq', 'ge', 'mul', 'even', 'le']);
  return c && vals('times', [t.pick([60, 120, 300, 600, 900, 1200, 1800, 3000]), c[1]], [c[0]]);
};
const inv: G = (t) => {
  const d = t.pick([3, 4, 5, 6, 7, 8]),
    n = t.ri(1, d - 1),
    u = t.ri(2, 6),
    g = (a: number, b: number): number => (b ? g(b, a % b) : a);
  if (g(n, d) > 1 || d * u > 40) return null;
  const [give, want] = t.pick([['all', 'r'], ['all', 'r'], ['r', 'w'], ['r', 'all'], ['w', 'r']]);
  return vals('inv', [{ all: d, r: n, w: d - n }[give as 'all' | 'r' | 'w'] * u, `[${n}/${d}]`], [give, want]);
};

/* ---- レベル2：樹形図と表 ---- */
const coin: G = (t) => {
  const n = t.pick([2, 3, 3, 3, 4]),
    how = t.pick(['eq', 'eq', 'eq', 'ge', 'le']),
    k = how === 'eq' ? t.ri(0, n) : how === 'ge' ? t.ri(2, n) : t.ri(1, n - 1);
  if (how === 'ge' && k >= n) return null;
  return vals('coin', [n, k], [t.pick(['h', 'h', 't']), how]);
};
const money: G = (t) => {
  const c = t.pick([[10, 50, 100], [10, 50, 100], [5, 10, 50], [10, 100, 500], [50, 100, 500], [50, 100], [10, 50], [10, 10, 50], [50, 50, 100]]),
    how = t.pick(['ge', 'ge', 'eq', 'le']);
  const sums = range(2 ** c.length).map((m) => c.reduce((s, x, i) => s + ((m >> i) & 1 ? x : 0), 0)),
    s = how === 'eq' ? t.pick(sums) : t.pick([...sums, Math.round((c.reduce((x, y) => x + y, 0) * 0.6) / 10) * 10]);
  const hit = sums.filter((x) => (how === 'eq' ? x === s : how === 'ge' ? x >= s : x <= s)).length;
  return s <= 0 || hit < 1 || hit >= sums.length ? null : vals('money', [c.join(','), s], [how]);
};
const rps: G = (t) => vals('rps', [], t.pick([['n2', 'a'], ['n2', 'draw'], ['n2', 'dec'], ['n3', 'draw'], ['n3', 'solo'], ['n3', 'a'], ['n3', 'dec']]));
const cdie: G = (t) => {
  const c = cond(t, D6, ['even', 'odd', 'mul', 'ge', 'le', 'prime', 'eq']);
  return c && vals('cdie', [c[1]], [t.pick(['h', 't']), c[0]]);
};
const dots: G = (t) => vals('dots', [t.ri(2, 6)], [t.pick(['dot', 'lamp'])]);
const dice: G = (t) => {
  const op = t.pick(['sum', 'sum', 'sum', 'dif', 'mul', 'mul', 'max', 'two']);
  const vs = D2({ sum: (a: number, b: number) => a + b, dif: (a: number, b: number) => Math.abs(a - b), mul: (a: number, b: number) => a * b, max: (a: number, b: number) => Math.max(a, b), two: (a: number, b: number) => 10 * a + b }[op]!);
  const ks: Record<string, CondK[]> = { sum: ['eq', 'eq', 'eq', 'ge', 'le', 'mul', 'prime', 'div'], dif: ['eq', 'eq', 'ge', 'le'], mul: ['eq', 'ge', 'mul', 'odd', 'le', 'div'], max: ['eq', 'eq', 'le', 'ge'], two: ['mul', 'ge', 'prime', 'div'] };
  const c = cond(t, vs, ks[op], { min: 1, max: 30 });
  if (!c || (op === 'two' && c[0] === 'div')) return null;
  return vals('dice', [c[1]], [op, c[0]]);
};
const dpair: G = (t) => {
  const to = t.pick(['same', 'same', 'gt', 'ge', 'even', 'odd', 'divi']);
  return vals('dpair', [to === 'ge' ? t.ri(2, 5) : ''], [to]);
};

/* ---- レベル3：順番のある・なし ---- */
const numc: G = (t) => {
  const k = t.pick(['k2', 'k2', 'k3']),
    c = k === 'k2' ? t.pick(['1,2,3,4', '1,2,3,4,5', '0,1,2,3', '1,3,4,6', '2,3,5,7', '2,4,5,7', '0,2,3,5', '1,2,3,4,5,6', '0,1,2,3,4']) : t.pick(['1,2,3', '1,2,3,4', '0,1,2,3', '2,3,4,5', '1,2,3,4,5', '0,1,3,5']);
  const xs = c.split(',').map(Number);
  const vs = xs.flatMap((a) => xs.flatMap((b) => (k === 'k2' ? (a && a !== b ? [10 * a + b] : []) : xs.flatMap((d) => (a && a !== b && b !== d && a !== d ? [100 * a + 10 * b + d] : [])))));
  const w = t.pick(['even', 'odd', 'mul', 'mul', 'ge', 'le']) as CondK;
  let n = '';
  if (w === 'mul') n = S(t.pick([3, 3, 4, 5]));
  if (w === 'ge' || w === 'le') n = S(k === 'k2' ? t.ri(2, 5) * 10 + t.pick([0, 0, 3, 5]) : t.pick([200, 230, 300, 320, 400]));
  const hit = vs.filter((v) => ok({ c: w, n: Number(n) }, v)).length;
  return hit < 2 || hit >= vs.length ? null : vals('numc', [c, n], [k, w]);
};
const pair: G = (t) => {
  const mode = t.pick(['same', 'same', 'same', 'keep', 'back', 'same3']),
    N = mode === 'same' ? t.pick([4, 5, 5, 6, 7]) : mode === 'same3' ? t.pick([4, 5, 5]) : t.pick([4, 5]),
    from = t.pick([1, 1, 1, 2]);
  const xs = range(N, from),
    op = t.pick(['sum', 'sum', 'mul']),
    f = (a: number, b: number): number => (op === 'sum' ? a + b : a * b);
  const vs = mode === 'same3' ? xs.flatMap((a) => xs.flatMap((b) => xs.flatMap((c) => (a < b && b < c ? [f(f(a, b), c)] : [])))) : xs.flatMap((a) => xs.flatMap((b) => ((mode === 'same' ? a < b : mode === 'keep' ? a !== b : true) ? [f(a, b)] : [])));
  const c = cond(t, vs, op === 'sum' ? ['even', 'odd', 'mul', 'eq', 'ge', 'prime'] : ['even', 'odd', 'mul', 'ge'], { min: 2 });
  return c && vals('pair', [xs.join(','), c[1]], [mode, op, c[0]]);
};
const ball: G = (t) => {
  const r = t.ri(1, 4),
    w = t.ri(1, 4),
    b = t.chance(0.65) ? 0 : t.ri(1, 2),
    N = r + w + b,
    mode = t.pick(['same', 'same', 'same', 'keep', 'back']);
  if (N < 4 || N > 7 || (mode !== 'same' && N > 5)) return null;
  const to = t.pick(mode === 'same' ? ['same', 'diff', 'rw', 'rr'] : ['same', 'rw', 'rr', 'seq']);
  if (to === 'rr' && r < 2) return null;
  if (to === 'same' && mode === 'same' && Math.max(r, w, b) < 2) return null;
  return vals('ball', [r, w, b], [mode, to]);
};
const lot: G = (t) => {
  const n = t.pick([3, 4, 5, 5, 6]),
    w = t.ri(1, Math.min(3, n - 1)),
    mode = t.pick(['keep', 'keep', 'back']),
    to = t.pick(['first', 'second', 'second', 'both', 'fair', 'fair']);
  if (to === 'both' && w < 2 && mode === 'keep') return null;
  return vals('lot', [n, w], [mode, to]);
};
const lot2: G = (t) => vals('lot2', [t.pick([4, 5, 5, 6]), t.ri(2, 3)], [t.pick(['both', 'just', 'just'])]);
/** 2つのふくろのカード。A と B は、ちがう中身にする */
const bag2: G = (t) => {
  const [a, b] = t.pick([['1,2,3', '2,3,4,5'], ['1,2,3', '4,5,6'], ['1,2,3,4', '1,2,3'], ['1,3,5', '2,4,6'], ['1,2,3,4', '3,4,5'], ['2,3,4', '1,3,5,7'], ['1,2,3,4', '5,6,7,8']]),
    op = t.pick(['sum', 'sum', 'mul', 'two']);
  const A = a.split(',').map(Number),
    B = b.split(',').map(Number);
  if (t.chance(0.2)) return A.some((x) => B.some((y) => x > y)) ? vals('bag2', [a, b, ''], ['sum', 'gt']) : null;
  const vs = A.flatMap((x) => B.map((y) => (op === 'sum' ? x + y : op === 'mul' ? x * y : 10 * x + y)));
  const c = cond(t, vs, op === 'sum' ? ['eq', 'even', 'odd', 'ge', 'prime', 'mul'] : op === 'mul' ? ['even', 'odd', 'ge', 'mul'] : ['even', 'odd', 'mul', 'ge'], { min: 2 });
  return c && vals('bag2', [a, b, c[1]], [op, c[0]]);
};
const pick: G = (t) => {
  const yaku = t.chance(0.5),
    n = t.pick([4, 5, 5, 6]);
  return vals('pick', [n], yaku ? ['yaku', t.pick(['a', 'ab', 'ac', 'acb'])] : ['kakari', t.pick(['a', 'a', 'ab'])]);
};
const team: G = (t) => {
  const x = t.ri(2, 4),
    y = t.ri(1, 4);
  return x + y > 7 || x + y < 4 ? null : vals('team', [x, y], [t.pick(['each', 'each', 'both'])]);
};
const match: G = (t) => vals('match', [t.ri(4, 8)], [t.pick(['game', 'game', 'hand'])]);
const line: G = (t) => vals('line', [t.pick([3, 3, 4, 4, 4])], [t.pick(['adj', 'adj', 'first', 'end', 'before'])]);

/* ---- レベル4：応用 ---- */
const notp: G = (t) => {
  const d = t.pick([5, 7, 8, 9, 10, 12, 15]),
    w = t.pick(['lot', 'rain', 'red', 'goal']);
  return w === 'rain' ? vals('notp', [`0.${t.ri(1, 9)}`], [w]) : vals('notp', [`[${t.pick(range(d - 1, 1).filter((n) => (n % 2 || d % 2) && (n % 3 || d % 3) && (n % 5 || d % 5)))}/${d}]`], [w]);
};
const least: G = (t) => {
  const k = t.ri(0, 6);
  if (k === 6) return vals('lot2', [t.pick([4, 5, 5, 6]), 2], ['one']);
  if (k === 0) return vals('coin', [t.pick([2, 3, 4]), 1], [t.pick(['h', 't']), 'ge']);
  if (k === 1) return vals('dpair', [t.ri(1, 6)], ['one']);
  if (k === 2) return vals('dpair', [''], ['diff']);
  if (k === 3) return vals('lot', [t.pick([4, 5, 6]), t.pick([1, 2])], [t.pick(['keep', 'back']), 'one']);
  const x = t.ri(1, 4),
    y = t.ri(2, 4);
  if (x + y < 4 || x + y > 7) return null;
  return k === 4 ? vals('ball', [x, y, 0], [t.pick(['same', 'same', 'keep']), 'one']) : vals('team', [x, y], ['one']);
};
/** 2つのふくろの玉。A と B は、ちがう中身にする */
const bball: G = (t) => {
  const n = [t.ri(1, 3), t.ri(1, 3), t.ri(1, 3), t.ri(1, 3)];
  return (n[0] === n[2] && n[1] === n[3]) || n[0] + n[1] + n[2] + n[3] < 5 ? null : vals('bball', n, [t.pick(['same', 'same', 'diff', 'rr', 'one'])]);
};
const dice3: G = (t) => vals('dice3', [t.pick([4, 5, 6, 7, 8, 9, 9, 10, 10, 11, 12, 13, 14, 15, 16])], ['eq']);
const dice3b: G = (t) => (t.chance(0.5) ? vals('dice3', [t.ri(14, 17)], ['ge']) : vals('dice3', [t.ri(4, 7)], ['le']));
const comp: G = (t) => {
  if (t.chance(0.35)) return vals('comp', t.pick([[9, 10], [9, 10], [6, 7], [11, 12], [8, 13], [12, 10]]), ['n3']);
  const [x, y] = t.sample(range(9, 3), 2);
  return vals('comp', [x, y], ['n2']);
};
const game: G = (t) => {
  const r = t.pick<[string, CondK, string]>([['mul', 'even', ''], ['mul', 'odd', ''], ['sum', 'even', ''], ['sum', 'ge', '8'], ['sum', 'ge', '7'], ['sum', 'le', '6'], ['dif', 'le', '2'], ['dif', 'le', '1'], ['dif', 'odd', ''], ['sum', 'prime', ''], ['mul', 'ge', '12'], ['mul', 'mul', '3'], ['sum', 'mul', '3'], ['mul', 'le', '9'], ['dif', 'ge', '3']]);
  return vals('game', [r[2]], [r[0], r[1]]);
};
const xy: G = (t) => {
  const to = t.pick(['on', 'on', 'on', 'up', 'low']),
    a = t.pick([1, 1, -1, -1, 2, -2, 2]),
    c = a === 1 ? t.nz(-4, 4) : a === -1 ? t.ri(4, 9) : a === 2 ? t.ri(-5, 3) : t.ri(8, 13);
  const y = (x: number): number => a * x + c;
  const n = D6.flatMap((x) => D6.filter((b) => (to === 'on' ? b === y(x) : to === 'up' ? b > y(x) : b < y(x)))).length;
  if (n < 2 || n > 30) return null;
  if (t.chance(0.12)) return vals('xy', [t.pick(['[1/2]x+1', '[1/2]x+2', '[1/2]x+3'])], ['on']);
  return vals('xy', [`${a === 1 ? '' : a === -1 ? '-' : a}x${c > 0 ? `+${c}` : c < 0 ? c : ''}`], [to]);
};
const axb: G = (t) => vals('axb', [], [t.pick(['int', 'int', 'big', 'one'])]);
const tri: G = (t) => vals('tri', [t.ri(2, 8)]);
const stick: G = (t) => vals('stick', [t.pick(['2,3,4,5', '1,2,3,4,5', '2,3,4,5,6', '2,3,4,6,8', '3,4,5,7', '2,4,5,7,8', '3,5,6,9', '2,4,6,7'])]);
const area: G = (t) => {
  const how = t.pick(['eq', 'eq', 'eq', 'ge', 'le']);
  return vals('area', [how === 'eq' ? t.pick([2, 3, 4, 5, 6, 9, 10, 12, '7.5']) : how === 'ge' ? t.pick([8, 9, 10, 12]) : t.pick([2, 3, 4])], [how]);
};
const inner: G = (t) => {
  const [p, q] = t.pick([[7, 7], [6, 6], [8, 8], [5, 5], [8, 4], [4, 8], [6, 3], [3, 6], [9, 6], [6, 9], [6, 4], [9, 9]]);
  return vals('inner', [p, q], [t.pick(p === q ? ['in', 'both', 'on'] : ['in', 'both'])]);
};
const walk: G = (t) => {
  const n = t.pick([3, 4, 4, 5, 5, 6]);
  return vals('walk', [], [`n${n}`, t.pick(['d2', 'd2', 'd2', 'd1']), 'abcdef'[t.ri(0, n - 1)]]);
};
const hop: G = (t) => t.pick([vals('hop', [2], ['tetra', 'a']), vals('hop', [2], ['tetra', 'b']), vals('hop', [3], ['tetra', 'a']), vals('hop', [3], ['tetra', 'c']), vals('hop', [2], ['cube', 'a']), vals('hop', [2], ['cube', 'c']), vals('hop', [3], ['cube', 'g']), vals('hop', [3], ['cube', 'b']), vals('hop', [2], ['square', 'c'])]);

const LEVELS = [
  mix([[17, die1], [18, card1], [14, ball1], [9, lot1], [9, trump], [9, even], [10, times], [10, orand], [9, inv]]),
  mix([[20, coin], [16, money], [11, rps], [6, cdie], [6, dots], [32, dice], [14, dpair]]),
  mix([[17, numc], [16, pair], [18, ball], [12, lot], [5, lot2], [9, bag2], [11, pick], [8, team], [5, match], [11, line]]),
  mix([[5, notp], [17, least], [7, bball], [5, dice3], [3, dice3b], [8, comp], [8, game], [12, xy], [4, axb], [7, tri], [5, stick], [7, area], [7, inner], [9, walk], [4, hop]]),
];
export const make = (lv: number, t: Tools): Vals => LEVELS[lv - 1](t);
