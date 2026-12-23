/* データSTEP の出題。どの問題も「人が打てる形（Vals）」で返す。
 *
 * 数は、ほんとうにありそうな値だけにする（50 m 走なら 7〜9 秒台、握力なら 15〜45 kg）。
 * わり算の答えが長い小数になると、考え方よりも計算でつかれてしまうので、平均値は小数第1位までで終わるものを選ぶ。 */
import { until, type Tools } from '../../kit/rng.ts';
import { vals, type Vals } from '../../kit/vals.ts';
import { TOPIC, TOSS, type FreqQ, type RawQ, type ReadQ } from './model.ts';

/* ---- 数の道具 ---- */

const S = String;
const add = (a: readonly number[]): number => a.reduce((x, y) => x + y, 0);
/** 0.1 のずれを消して書く */
const num = (v: number, dp: number = 2): string => S(Math.round(v * 10 ** dp) / 10 ** dp);
/** 小数第 dp 位までで書ききれるか */
const fits = (v: number, dp: number): boolean => Math.abs(v * 10 ** dp - Math.round(v * 10 ** dp)) < 1e-7;
const list = (a: readonly (number | string)[]): string => a.join(',');

/* ---- ありそうなデータ ---- */

interface Src {
  c: string;
  /** はじめの階級のはじまり・階級の幅・階級の数 */
  lo: number;
  w: number;
  k: number;
  /** 値のきざみ（1 か 0.1 か 0.5） */
  st: number;
  /** 右にのびる形（通学時間など、少しだけ大きい値があるもの） */
  tail?: boolean;
}
const SRC: readonly Src[] = [
  { c: 'ball', lo: 10, w: 5, k: 5, st: 1 },
  { c: 'pt', lo: 40, w: 10, k: 6, st: 1 },
  { c: 'min', lo: 0, w: 5, k: 6, st: 1, tail: true },
  { c: 'min', lo: 0, w: 10, k: 5, st: 1, tail: true },
  { c: 'run', lo: 6.5, w: 0.5, k: 6, st: 0.1 },
  { c: 'grip', lo: 15, w: 5, k: 6, st: 1 },
  { c: 'jump', lo: 140, w: 20, k: 5, st: 1 },
  { c: 'sit', lo: 10, w: 5, k: 5, st: 1 },
  { c: 'book', lo: 0, w: 2, k: 5, st: 1, tail: true },
  { c: 'sleep', lo: 5, w: 1, k: 5, st: 0.5 },
  { c: 'temp', lo: 24, w: 2, k: 6, st: 1 },
  { c: 'egg', lo: 50, w: 4, k: 5, st: 1 },
];
const src = (t: Tools, only?: readonly string[]): Src => t.pick(only ? SRC.filter((s) => only.includes(s.c)) : SRC);

/** 山の形の度数。k 個の階級に、合計 N を分ける。at は山の位置、s は広がり */
function hill(t: Tools, k: number, N: number, at: number, s: number): number[] {
  const g = Array.from({ length: k }, (_, i) => Math.exp(-((i - at) ** 2) / (2 * s * s)) * (0.75 + 0.5 * t.rng()));
  const x = g.map((v) => (v / add(g)) * N),
    f = x.map(Math.floor);
  const ord = x.map((v, i) => ({ i, d: v - f[i] })).sort((a, b) => b.d - a.d);
  for (let j = 0, r = N - add(f); r > 0; r--, j++) f[ord[j % k].i]++;
  return f;
}
/** はしの階級が空でなく、とちゅうにも穴の無い度数 */
interface FreqO {
  /** いちばん多い階級を、1つだけにする */
  one?: boolean;
  at?: number;
  wide?: number;
}
/** 1回ためして、だめなら null（ほかの条件といっしょに作りなおすとき用） */
function freq1(t: Tools, s: Src, N: number, o: FreqO = {}): number[] | null {
  const at = o.at ?? (s.tail ? 0.8 + t.rng() * 0.8 : s.k / 2 - 0.5 + (t.rng() - 0.5) * 1.4);
  const f = hill(t, s.k, N, at, o.wide ?? (s.tail ? 1.5 : 1.15 + t.rng() * 0.4));
  if (f.some((x) => x === 0)) return null;
  const m = Math.max(...f);
  if (o.one !== false && f.filter((x) => x === m).length > 1) return null;
  return f;
}
const freq = (t: Tools, s: Src, N: number, o: FreqO = {}): number[] => until(() => freq1(t, s, N, o));
/** 度数に合う値を、階級の中からえらぶ。境目の値を、かならず1つ入れる（どちらの階級かを考えてほしいから） */
function values(t: Tools, s: Src, f: readonly number[]): string[] {
  const m = Math.round(s.w / s.st),
    base = Math.round(s.lo / s.st),
    out: number[] = [];
  f.forEach((n, i) => {
    for (let j = 0; j < n; j++) out.push(base + i * m + t.ri(0, m - 1));
  });
  const from = f[0];
  if (from < out.length && m > 1) {
    const i = f.findIndex((n, j) => j > 0 && n > 0);
    out[from] = base + i * m;
  }
  return t.shuffle(out).map((v) => (s.st < 1 ? (v * s.st).toFixed(1) : S(v)));
}
const tab = (s: Src): [string, string] => [num(s.lo), num(s.w)];
const mids = (s: Src): number[] => Array.from({ length: s.k }, (_, i) => s.lo + s.w * (i + 0.5));
const meanTab = (s: Src, f: readonly number[]): number => add(mids(s).map((m, i) => m * f[i])) / add(f);

/* ================ レベル1：表とグラフ ================ */

/** データを表・ヒストグラム・度数折れ線にする */
function tbl(t: Tools): Vals {
  const s0 = src(t, ['ball', 'pt', 'min', 'run', 'grip', 'jump', 'sit', 'book', 'sleep', 'egg']);
  /* 書き写す数が多いとつかれるので、10〜15個。階級は4つか5つ */
  const s = { ...s0, k: t.pick([4, 4, 5]), ...(s0.c === 'pt' ? { lo: 50 } : s0.c === 'min' && s0.w === 5 ? { lo: 5 } : s0.c === 'run' ? { lo: 7 } : s0.c === 'grip' ? { lo: 20 } : {}) };
  if (s.c === 'pt') s.k = t.pick([4, 5]);
  const f = freq(t, s, t.ri(10, 15), { one: t.chance(0.85) });
  return vals('tbl', [list(values(t, s, f)), ...tab(s)], [s.c, t.pick(['t', 't', 'h', 'h', 'p'])]);
}
function readCls(t: Tools): Vals {
  const s = src(t),
    f = freq(t, s, t.pick([20, 24, 25, 28, 30, 32, 35, 36, 40]));
  /* 境目の値を多めに（どちらの階級に入るかが、いちばんまちがえやすい） */
  const i = t.ri(1, s.k - 1),
    m = Math.round(s.w / s.st);
  const x = s.lo + s.w * i + (t.chance(0.55) ? 0 : t.ri(1, Math.max(1, m - 1)) * s.st);
  return vals('read', [list(f), ...tab(s), num(x)], [s.c, 'cls']);
}
function readCnt(t: Tools, q: ReadQ): Vals {
  const s = src(t),
    rel = q === 'pge' || q === 'plt',
    f = freq(t, s, rel ? t.pick([20, 25, 40, 50]) : t.pick([20, 24, 25, 28, 30, 32, 35, 36, 40]));
  const i = q === 'ge' || q === 'pge' ? t.ri(Math.max(1, s.k - 3), s.k - 2) : t.ri(2, s.k - 1);
  return vals('read', [list(f), ...tab(s), num(s.lo + s.w * i)], [s.c, q]);
}
function rawRange(t: Tools): Vals {
  const s = src(t, ['ball', 'pt', 'run', 'grip', 'jump', 'sit', 'temp', 'egg', 'sleep', 'min']);
  return until(() => {
    const v = values(t, s, hill(t, s.k, t.ri(7, 10), s.k / 2 - 0.5, 1.4));
    return new Set(v).size >= 5 ? vals('raw', [list(v)], [s.c, 'range']) : null;
  });
}
function graph(t: Tools): Vals {
  const tp = t.pick(TOPIC);
  if (tp.kind === 'q')
    return until(() => {
      const k = t.ri(4, Math.min(5, tp.cats.length)),
        f = Array.from({ length: k }, () => t.ri(2, 11)).sort((a, b) => b - a);
      const n = add(f);
      return n >= 20 && n <= 36 && f[0] > f[1] ? vals('graph', [list(tp.v === 'town' || tp.v === 'way' ? t.shuffle(f) : f)], [tp.v]) : null;
    });
  if (tp.v === 'mtemp') {
    /* 冬に低く、夏に高い（8月がいちばん高い） */
    const a = t.ri(140, 170) / 10,
      b = t.ri(95, 115) / 10;
    return vals('graph', [list(Array.from({ length: 12 }, (_, i) => (a - b * Math.cos(((i - 0.6) / 12) * 2 * Math.PI) + (t.rng() - 0.5) * 0.8).toFixed(1)))], [tp.v]);
  }
  if (tp.v === 'tall') {
    let h = t.ri(1130, 1190) / 10;
    const out = [h];
    for (let i = 1; i < 10; i++) out.push((h += (i > 3 && i < 8 ? t.ri(58, 74) : t.ri(28, 56)) / 10));
    return vals('graph', [list(out.slice(0, t.ri(7, 10)).map((x) => x.toFixed(1)))], [tp.v]);
  }
  const s = { ...src(t, [tp.v]) };
  s.k = 5;
  if (s.c === 'run') s.lo = 7;
  return vals('graph', [list(values(t, s, freq(t, s, t.ri(10, 15), { one: false })))], [tp.v]);
}

/* ================ レベル2：代表値と範囲 ================ */

/** 1つずつのデータ。n 個を、だいたい山の形にちらす */
function few(t: Tools, s: Src, n: number): string[] {
  return values(t, s, hill(t, s.k, n, s.k / 2 - 0.5 + (t.rng() - 0.5), 1.3));
}
const NUMS: readonly string[] = ['ball', 'pt', 'min', 'run', 'grip', 'jump', 'sit', 'book', 'sleep', 'temp', 'egg'];
/** 10点満点の小テスト・本の数など、小さい整数のデータ */
function small(t: Tools, n: number): { c: string; v: string[] } {
  const c = t.pick(['pt', 'book', 'pt']),
    at = c === 'pt' ? t.pick([5, 6, 7]) : t.pick([2, 3, 4]);
  return { c, v: Array.from({ length: n }, () => S(Math.min(10, Math.max(0, at + t.pick([-3, -2, -1, -1, 0, 0, 1, 1, 2, 3]))))) };
}
function raw(t: Tools, q: RawQ): Vals {
  return until(() => {
    const n = q === 'mean' ? t.pick([5, 5, 6, 8, 8, 10]) : q === 'med' ? t.pick([7, 8, 9, 10, 6]) : q === 'mode' ? t.ri(10, 14) : t.pick([8, 9, 10, 10]);
    let c: string, v: string[];
    if (q === 'mode' || (q !== 'mean' && t.chance(0.4)) || (q === 'mean' && t.chance(0.3))) ({ c, v } = small(t, n));
    else {
      const s = src(t, NUMS);
      c = s.c;
      v = few(t, s, n);
      /* 「ぜんぶ求める」では、ときどき1つだけ大きくはなれた値を入れる（平均値と中央値のちがいが見える） */
      if (q === 'all' && t.chance(0.6) && ['min', 'ball', 'sit', 'book', 'jump'].includes(c)) {
        const x = v.map(Number),
          i = t.ri(0, n - 1),
          rest = x.filter((_, j) => j !== i);
        const span = Math.max(...rest) - Math.min(...rest);
        v[i] = S(Math.round((Math.max(...rest) + span * (1 + t.rng() * 0.4)) / 1));
      }
    }
    const x = v.map(Number),
      so = x.slice().sort((a, b) => a - b),
      m = add(x) / n,
      cnt = new Map<number, number>();
    x.forEach((y) => cnt.set(y, (cnt.get(y) ?? 0) + 1));
    const most = Math.max(...cnt.values()),
      modes = [...cnt.values()].filter((y) => y === most).length;
    const dp = v.some((s) => s.includes('.')) ? 1 : 0;
    if (cnt.size < 4) return null;
    if ((q === 'mean' || q === 'all') && !fits(m, dp + (dp ? 1 : 1))) return null;
    if (q === 'mean' && (m < so[0] + 0.5 * 10 ** -dp || so[n - 1] - so[0] > 90)) return null;
    /* 最頻値は、ほとんどの問題で1つに決まるようにする（2つある問題も、少しだけ出す） */
    if (q === 'mode' && (most < 3 || modes > 2 || (modes === 2 && !t.chance(0.2)))) return null;
    if (q === 'all' && (most < 2 || modes > 1)) return null;
    /* ならべかえずに真ん中をとると、まちがいになるようにする */
    if (q === 'med') {
      const h = Math.floor(n / 2);
      const wrong = n % 2 ? x[h] : (x[h - 1] + x[h]) / 2,
        right = n % 2 ? so[h] : (so[h - 1] + so[h]) / 2;
      if (wrong === right) return null;
      if (n % 2 === 0 && so[h - 1] === so[h] && !t.chance(0.25)) return null;
    }
    return vals('raw', [list(v)], [c, q]);
  });
}
function freqQ(t: Tools, q: FreqQ): Vals {
  const s = src(t, q === 'mean' ? ['ball', 'pt', 'min', 'grip', 'jump', 'sit', 'book', 'sleep', 'temp', 'egg', 'run'] : undefined);
  return until(() => {
    if (q === 'mean') {
      /* かけ算の行が多くなりすぎないように、階級は4つか5つ */
      const z = { ...s, k: Math.min(s.k, t.pick([4, 5, 5])) };
      const f = freq(t, z, t.pick([10, 20, 20, 25, 40]), { one: false });
      return fits(meanTab(z, f), s.w < 1 ? 2 : 1) ? vals('freq', [list(f), ...tab(z)], [s.c, q]) : null;
    }
    const N = q === 'rel' || q === 'crel' ? t.pick([20, 20, 25, 25, 40, 50, 30, 35]) : t.pick([20, 24, 25, 29, 30, 31, 32, 35, 36, 40]);
    const f = freq(t, s, N, { one: q !== 'mode' || t.chance(0.9) });
    return vals('freq', [list(f), ...tab(s)], [s.c, q]);
  });
}
function readMid(t: Tools): Vals {
  const v = readCls(t);
  return { ...v, o: [v.o[0], 'mid'] };
}
function lack(t: Tools): Vals {
  const s = src(t, ['pt', 'ball', 'min', 'grip', 'sit', 'jump', 'book', 'temp', 'egg', 'run']);
  return until(() => {
    const n = t.pick([5, 5, 6, 7, 8]),
      v = few(t, s, n),
      m = add(v.map(Number)) / n;
    if (!fits(m, s.st < 1 ? 2 : 1) || new Set(v).size < 4) return null;
    const i = t.ri(0, n - 1);
    return vals('lack', [list(v.map((x, j) => (j === i ? 'x' : x))), num(m)], [s.c]);
  });
}

/* ================ レベル3：相対度数・累積 ================ */

function rel(t: Tools): Vals {
  const c = src(t).c,
    by = t.pick(['all', 'all', 'one']);
  return until(() => {
    const r = t.chance(0.6) ? t.ri(1, 9) / 20 : t.ri(4, 48) / 100,
      N = t.pick([20, 25, 30, 40, 50, 60, 80, 120, 150, 200, 250, 300, 400, 500]),
      f = r * N;
    if (!fits(f, 0) || f < 3) return null;
    return vals('rel', [by === 'all' ? N : Math.round(f), num(r)], [c, by]);
  });
}
function pos(t: Tools): Vals {
  const s = src(t);
  return until(() => {
    const by = t.pick(['n', 'n', 'p']),
      side = t.pick(['s', 's', 'l']),
      N = by === 'p' ? t.pick([20, 25, 40, 50]) : t.pick([20, 25, 30, 32, 35, 36, 40]),
      f = freq(t, s, N);
    const p = t.pick([20, 25, 30, 40, 60, 70, 75, 80]),
      n = by === 'p' ? (N * p) / 100 : t.ri(5, N - 5);
    if (!fits(n, 0)) return null;
    /* はじめの階級だけで見つかる問題にしない */
    const from = side === 's' ? f : f.slice().reverse();
    if (n <= from[0] || n > N - from[from.length - 1]) return null;
    return vals('pos', [list(f), ...tab(s), by === 'p' ? p : n], [s.c, side, by]);
  });
}
function miss(t: Tools, by: 'sum' | 'rel' | 'mean'): Vals {
  const s0 = src(t, by === 'mean' ? ['ball', 'pt', 'min', 'grip', 'jump', 'sit', 'book', 'temp', 'egg'] : undefined);
  return until(() => {
    const s = by === 'mean' ? { ...s0, k: Math.min(s0.k, 5) } : s0;
    const N = by === 'sum' ? t.pick([20, 24, 25, 28, 30, 32, 35, 36, 40]) : by === 'rel' ? t.pick([20, 25, 40, 50]) : t.pick([10, 12, 15, 16, 20, 20, 25]);
    const f = freq(t, s, N, { one: false }),
      i = t.ri(by === 'mean' ? 0 : 1, s.k - (by === 'mean' ? 1 : 2));
    const x = f[i];
    if (x < 2) return null;
    const m = meanTab(s, f);
    if (by === 'mean') {
      /* 平均値が、その階級の階級値と同じだと、x が何でも成り立ってしまう */
      if (!fits(m, 1) || Math.abs(m - mids(s)[i]) < 1e-9) return null;
    }
    if (by === 'rel' && !fits(x / N, 2)) return null;
    const g = by === 'sum' ? S(N) : by === 'rel' ? num(x / N) : num(m);
    return vals('miss', [list(f.map((y, j) => (j === i ? 'x' : y))), ...tab(s), g], [s.c, by]);
  });
}
const PAIR_N: Record<string, readonly (readonly [number, number])[]> = {
  ab: [
    [20, 50],
    [25, 40],
    [50, 20],
    [40, 25],
    [20, 40],
  ],
  kumi: [
    [40, 32],
    [25, 40],
    [20, 25],
    [40, 25],
    [32, 40],
  ],
  nen: [
    [100, 40],
    [80, 50],
    [50, 100],
    [40, 80],
    [50, 200],
  ],
  han: [
    [20, 25],
    [25, 20],
    [20, 40],
    [40, 20],
  ],
};
/** 2つの分布。lv3 は左右にずれたもの、lv4 は広がりがちがうもの・割合が同じものもまぜる */
function two(t: Tools, hard: boolean): Vals {
  return until(() => {
    const s = src(t, ['ball', 'pt', 'min', 'run', 'grip', 'jump', 'sit', 'sleep']),
      pair = t.pick(s.c === 'min' || s.c === 'sleep' ? ['ab', 'kumi', 'nen'] : ['ab', 'kumi', 'nen', 'han']),
      [na, nb] = t.pick(PAIR_N[pair]);
    const mid = s.k / 2 - 0.5,
      r = t.rng(),
      form = !hard || r < 0.55 ? 'shift' : r < 0.9 ? 'cross' : 'same';
    let f: number[], g: number[];
    if (form === 'same') {
      const [p, q] = t.pick([
        [20, 40],
        [40, 20],
        [25, 50],
        [20, 60],
        [30, 60],
      ]);
      const h = freq(t, s, Math.min(p, q), {});
      f = h.map((x) => (x * p) / Math.min(p, q));
      g = h.map((x) => (x * q) / Math.min(p, q));
    } else if (form === 'shift') {
      /* 3年のほうが記録がよい（50 m 走は、速い＝左） */
      let d = t.pick([1, -1]) * (0.5 + t.rng() * 0.5);
      if (pair === 'nen' && s.c !== 'min' && s.c !== 'sleep' && s.c !== 'pt') d = s.c === 'run' ? -Math.abs(d) : Math.abs(d);
      f = hill(t, s.k, na, mid - d, 1.1);
      g = hill(t, s.k, nb, mid + d, 1.1);
    } else {
      const w = t.chance(0.5);
      f = hill(t, s.k, na, mid, w ? 0.8 : 1.7);
      g = hill(t, s.k, nb, mid, w ? 1.7 : 0.8);
    }
    /* 累積の相対度数で、いつも同じほうが先に進むか（＝左右にずれているか） */
    let a = 0,
      b = 0,
      lo = 0,
      hi = 0,
      gap = 0;
    for (let i = 0; i < s.k - 1; i++) {
      a += f[i];
      b += g[i];
      const e = a / add(f) - b / add(g);
      if (e > 1e-9) lo++;
      if (e < -1e-9) hi++;
      gap = Math.max(gap, Math.abs(e));
    }
    if (form === 'shift' && ((lo && hi) || gap < 0.15)) return null;
    if (form === 'cross' && !(lo && hi)) return null;
    if (form !== 'same' && [f, g].some((x) => x.filter((y) => y === Math.max(...x)).length > 1)) return null;
    if ([f, g].some((x) => x.filter((y) => y === 0).length > 2)) return null;
    /* どちらも空の階級が、はしに残らないように */
    if (!(f[0] + g[0]) || !(f[s.k - 1] + g[s.k - 1])) return null;
    return vals('two', [list(f), list(g), ...tab(s)], [s.c, pair]);
  });
}

/* ================ レベル4：くらべる・予想する ================ */

function say(t: Tools): Vals {
  const q = t.pick(['near', 'near', 'half', 'half', 'upper', 'upper']);
  return until(() => {
    const s = src(t, ['min', 'book', 'pt', 'ball', 'grip', 'sit', 'jump', 'temp']),
      N = t.pick([20, 25, 28, 30, 32, 35, 36, 40]);
    const lean = t.rng(),
      wide = s.k * 0.42,
      f = s.tail || lean < 0.4 ? freq1(t, s, N, { at: 0.2 + t.rng() * 0.8, wide }) : lean < 0.75 ? freq1(t, s, N, { at: s.k - 1 - t.rng() * 0.8, wide }) : freq1(t, s, N);
    if (!f) return null;
    const m = meanTab(s, f) + (t.rng() - 0.5) * s.w * 0.3,
      r = Math.round(m * 10) / 10,
      i = Math.floor((r - s.lo) / s.w + 1e-9),
      above = add(f.slice(i + 1));
    /* ちょうど境目の平均値は、「以上」の数え方が別の話になるので、ふだんは出さない */
    if (fits((r - s.lo) / s.w, 0)) return null;
    const top = f.indexOf(Math.max(...f));
    if (q === 'near' && top === i && !t.chance(0.25)) return null;
    if (q === 'half' && !(above > N / 2 || above + f[i] < N / 2) && !t.chance(0.15)) return null;
    let c = 0;
    const med = f.findIndex((x) => (c += x) >= Math.ceil(N / 2));
    if (q === 'upper' && med === i && !t.chance(0.2)) return null;
    return vals('say', [list(f), ...tab(s), num(r, 1)], [s.c, q]);
  });
}
function cmp(t: Tools): Vals {
  return until(() => {
    const s = t.pick<{ c: string; at: number; sp: number; st: number; big: boolean }>([
      { c: 'run', at: 78, sp: 3, st: 0.1, big: false },
      { c: 'ball', at: 24, sp: 4, st: 1, big: true },
      { c: 'jump', at: 195, sp: 9, st: 1, big: true },
      { c: 'sit', at: 26, sp: 4, st: 1, big: true },
      { c: 'pt', at: 72, sp: 8, st: 1, big: true },
    ]);
    const na = t.pick([5, 6, 8]),
      nb = t.pick([5, 5, 6, 8]);
    const one = (n: number, at: number, sp: number): number[] => Array.from({ length: n }, () => Math.round(at + (t.rng() + t.rng() + t.rng() - 1.5) * 1.5 * sp));
    /* 片方は安定、もう片方は波がある、という組にする */
    const st = t.chance(0.5),
      a = one(na, s.at + t.ri(-2, 2), st ? s.sp * 0.6 : s.sp * 1.7),
      b = one(nb, s.at + t.ri(-2, 2), st ? s.sp * 1.7 : s.sp * 0.6);
    const ma = add(a) / na,
      mb = add(b) / nb;
    if (!fits(ma, 1) || !fits(mb, 1)) return null;
    const ra = Math.max(...a) - Math.min(...a),
      rb = Math.max(...b) - Math.min(...b);
    if (!ra || !rb || Math.abs(ra - rb) < s.sp * 0.6 || Math.abs(ma - mb) > s.sp * 1.4) return null;
    if (s.c === 'pt' && Math.max(...a, ...b) > 100) return null;
    const w = (x: readonly number[]): string => list(x.map((v) => (s.st < 1 ? (v / 10).toFixed(1) : S(v))));
    return vals('cmp', [w(a), w(b)], [s.c, s.big ? 'big' : 'small']);
  });
}
function axis(t: Tools): Vals {
  return until(() => {
    const n = t.pick([2, 3, 4, 4, 5]),
      unit = t.pick([1, 1, 10]),
      lo = t.pick([100, 200, 300, 400, 500, 800]) * (unit === 10 ? 1 : 1);
    let v = lo + t.ri(4, 12) * unit;
    const out = [v];
    for (let i = 1; i < n; i++) out.push((v += t.ri(2, 9) * unit));
    const a = out[0] - lo,
      b = out[n - 1] - lo;
    /* 見た目の倍率が、きれいな数になるもの。じっさいの差は小さいもの */
    if (!fits(b / a, 1) || b / a < 1.8 || b / a > 6 || out[n - 1] / out[0] > 1.25) return null;
    return vals('axis', [list(t.chance(0.15) ? out.slice().reverse() : out), lo]);
  });
}
function wid(t: Tools): Vals {
  const s = t.pick<Src>([
    { c: 'min', lo: 0, w: 5, k: 8, st: 1 },
    { c: 'pt', lo: 20, w: 10, k: 8, st: 1 },
    { c: 'jump', lo: 140, w: 10, k: 8, st: 1 },
    { c: 'grip', lo: 10, w: 5, k: 8, st: 1 },
    { c: 'egg', lo: 48, w: 2, k: 8, st: 1 },
  ]);
  return until(() => {
    /* せまい幅では山が2つ、広い幅では山が1つに見えるデータ */
    const f = [t.ri(0, 1), t.ri(2, 3), t.ri(4, 6), t.ri(1, 2), t.ri(1, 2), t.ri(4, 5), t.ri(1, 2), t.ri(0, 1)];
    const g = [0, 2, 4, 6].map((i) => f[i] + f[i + 1]),
      m = Math.max(...g);
    if (add(f) > 20 || !(g[1] === m || g[2] === m) || g[1] === g[2]) return null;
    if (!f[0] && !f[1]) return null;
    const up = g[1] > g[2];
    if (up ? !(g[2] > g[3] && g[0] < g[1]) : !(g[1] > g[0] && g[3] < g[2])) return null;
    return vals('wid', [list(values(t, s, f)), num(s.lo), num(s.w * 2), num(s.w)], [s.c]);
  });
}
/** それぞれの起こりやすさ（じっさいに近い値） */
const RATE: Record<string, readonly number[]> = { cap: [0.3, 0.35, 0.4, 0.42, 0.45], pin: [0.55, 0.6, 0.62, 0.65], cup: [0.6, 0.68, 0.7, 0.75], dice: [1 / 6], shot: [0.35, 0.4, 0.55, 0.6, 0.7], ring: [0.25, 0.3, 0.45, 0.5], lot: [0.05, 0.1, 0.12, 0.2], girl: [0.487] };
function prob(t: Tools): Vals {
  return until(() => {
    const w = t.pick(TOSS),
      p = t.pick(RATE[w.v]) + (t.rng() - 0.5) * 0.04,
      n = t.pick(w.v === 'girl' ? [500, 1000, 2000] : w.v === 'shot' || w.v === 'ring' ? [20, 40, 50, 80, 100] : [100, 200, 250, 300, 400, 500, 1000]),
      h = Math.round(p * n);
    if (h < 2 || (!fits(h / n, 3) && !t.chance(0.15))) return null;
    const m = t.pick(w.v === 'girl' ? [100, 200, 300, 10000] : n <= 100 ? [30, 50, 60, 120, 150, 200] : [50, 80, 150, 300, 600, 800, 1500]);
    if (m === n) return null;
    return vals('prob', [n, h, m], [w.v]);
  });
}
function trial(t: Tools): Vals {
  return until(() => {
    const w = t.pick(TOSS),
      p = t.pick(RATE[w.v]),
      n = t.pick([
        [50, 100, 200, 500, 1000],
        [20, 50, 100, 200, 400, 800],
        [100, 200, 400, 800, 1000],
        [10, 50, 100, 500, 1000],
        [50, 100, 200, 400, 800, 1600],
      ]);
    let h = 0,
      at = 0;
    const hs = n.map((x) => {
      for (; at < x; at++) if (t.rng() < p) h++;
      return h;
    });
    const r = hs.map((x, i) => x / n[i]),
      k = n.length;
    /* はじめはばらついて、あとで落ちつく（じっさいに多い）ものをえらぶ */
    if (!hs[0] || Math.abs(r[0] - r[k - 1]) < 0.035 || Math.abs(r[k - 1] - r[k - 2]) > 0.015 || Math.abs(r[k - 1] - p) > 0.02) return null;
    return vals('trial', [list(n), list(hs)], [w.v]);
  });
}
function sel(t: Tools): Vals {
  return until(() => {
    const w = t.pick(TOSS),
      big = w.v === 'girl',
      ns = big ? [400, 500, 800, 1000, 2000] : [20, 25, 40, 50, 80, 100, 120, 150, 200, 250, 300];
    const [n1, n2] = t.sample(ns, 2),
      p = t.pick(RATE[w.v]);
    const h1 = Math.round(n1 * (p + (t.rng() - 0.5) * 0.12)),
      h2 = Math.round(n2 * (p + (t.rng() - 0.5) * 0.12));
    if (h1 < 1 || h2 < 1 || !fits(h1 / n1, 3) || !fits(h2 / n2, 3)) return null;
    const a = h1 / n1,
      b = h2 / n2,
      same = Math.abs(a - b) < 1e-9;
    if (same ? !t.chance(0.3) : Math.abs(a - b) < 0.015) return null;
    /* 「起こった回数は多いのに、割合は小さい」問題を多くする */
    if (!same && h1 > h2 === a > b && !t.chance(0.25)) return null;
    return vals('sel', [n1, h1, n2, h2], [w.v]);
  });
}
function stock(t: Tools): Vals {
  return until(() => {
    const g = t.pick(['shoe', 'shoe', 'uwa', 'uwa', 'hat', 'glove']),
      k = t.pick([5, 5, 6]),
      [lo, st] = g === 'hat' ? [t.pick([53, 54, 55]), 1] : g === 'glove' ? [t.pick([18, 19, 20]), 1] : [t.pick([22, 22.5, 23, 23.5, 24]), 0.5];
    const N = t.pick([40, 50, 60, 80, 100]),
      f = hill(t, k, N, (k - 1) / 2 + (t.rng() - 0.5), 1.2),
      m = t.pick([100, 120, 150, 200, 250, 300]);
    if (m === N || f.some((x) => x === 0) || f.filter((x) => x === Math.max(...f)).length > 1) return null;
    /* 半分くらいは、わり切れて合計が合う問題。のこりは、四捨五入で1ずれる問題 */
    const e = f.map((x) => (x * m) / N),
      sum = add(e.map((x) => Math.floor(x + 0.5 + 1e-9)));
    const clean = e.every((x) => fits(x, 0));
    if (Math.abs(sum - m) > 1 || (!clean && !t.chance(0.35))) return null;
    return vals('stock', [list(f), num(lo), num(st), m], [g]);
  });
}
function rain(t: Tools): Vals {
  return until(() => {
    const n = t.pick([20, 25, 40, 50, 60, 80, 100, 120, 150, 200]),
      p = t.pick([10, 20, 30, 30, 40, 50, 60, 60, 70, 80, 90]) + (t.chance(0.6) ? 0 : t.ri(-4, 4)),
      h = (n * p) / 100;
    if (!fits(h, 0) || h < 1) return null;
    return vals('rain', [n, Math.round(h)], [t.pick(['mean', 'bag'])]);
  });
}

/* ================ レベルごとの出し方（多く出すものは、2回書く） ================ */

type Maker = (t: Tools) => Vals;
const LEVELS: readonly (readonly Maker[])[] = [
  [tbl, tbl, tbl, readCls, readCls, (t) => readCnt(t, t.pick(['ge', 'lt'])), (t) => readCnt(t, t.pick(['ge', 'lt'])), rawRange, graph, graph],
  [(t) => raw(t, 'mean'), (t) => raw(t, 'med'), (t) => raw(t, 'med'), (t) => raw(t, 'mode'), (t) => raw(t, 'all'), (t) => raw(t, 'all'), (t) => freqQ(t, 'mode'), (t) => freqQ(t, 'mean'), (t) => freqQ(t, 'mean'), (t) => freqQ(t, 'med'), readMid, lack],
  [(t) => freqQ(t, 'rel'), (t) => freqQ(t, 'cum'), (t) => freqQ(t, 'crel'), rel, (t) => readCnt(t, t.pick(['pge', 'plt'])), pos, pos, (t) => miss(t, 'sum'), (t) => miss(t, 'rel'), (t) => two(t, false), (t) => two(t, false)],
  [(t) => two(t, true), (t) => two(t, true), (t) => miss(t, 'mean'), say, say, cmp, prob, trial, sel, stock, rain, axis, wid],
];
export const make = (lv: number, t: Tools): Vals => t.pick(LEVELS[lv - 1])(t);
