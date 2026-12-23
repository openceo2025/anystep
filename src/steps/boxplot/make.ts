/* 箱ひげ図STEP の出題。どの問題も「人が打つ形」（Vals）で返す。
 * 条件に合うかは、入力と同じ read で確かめるので、解けない問題は出ない。 */
import { qeq, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { until, type Tools } from '../../kit/rng.ts';
import { vals, type Vals } from '../../kit/vals.ts';
import { claimOf, conclOf, existOf, meanLim } from './s-judge.ts';
import { tend } from './s-read.ts';
import { keyOf } from './s-which.ts';
import { judgeOf, read, type P, type PartKey, type SharePart } from './model.ts';
import { CTX, cut, dataOf, one, iqrOf, rangeOf, T, V, type Ctx, type Five } from './stat.ts';

/** 出題に使う場面（「数のデータ」は、入力だけ） */
const scenes = CTX.filter((c) => c.v !== 'none');
const people = scenes.filter((c) => c.c === '人');
const ctx = (t: Tools): Ctx => t.pick(scenes);

/** その範囲の、ばらつきのある数を n 個 */
function list(t: Tools, c: Ctx, n: number, wide: number = 1): number[] {
  const [lo, hi, st] = c.gen,
    w = Math.round(((hi - lo) / st) * (0.45 + 0.35 * t.rng()) * wide),
    a = t.ri(0, Math.max(0, Math.round((hi - lo) / st) - w));
  return Array.from({ length: n }, () => lo + st * (a + Math.round((w * (t.rng() + t.rng())) / 2)));
}
const five = (v: readonly number[]): Five => dataOf(v.map((x) => ({ n: x, d: 1 }) as Rat)).five;
/** 5つの値（間かくは、ばらばら） */
function box(t: Tools, c: Ctx, o: { min?: number; k?: number } = {}): number[] {
  const [lo, hi, st] = c.gen,
    g = o.min ?? 2,
    k = Math.min(o.k ?? 11, Math.max(g + 1, Math.floor(((hi - lo) / st) * 0.4)));
  return until(() => {
    const d = [0, 1, 2, 3].map(() => t.ri(g, k)),
      w = d.reduce((a, b) => a + b, 0),
      room = Math.round((hi - lo) / st) - w;
    if (room < 0) return null;
    let x = lo + st * t.ri(0, room);
    return [x, ...d.map((y) => (x += y * st))];
  });
}
const j = (a: readonly number[]): string => a.join(',');
const ok = (v: Vals): P | null => {
  try {
    return read(v);
  } catch (e) {
    if (e instanceof UserError) return null;
    throw e;
  }
};

/* ---- 1つのデータ ---- */

function raw(t: Tools, n: number, to: 'q' | 'iqr' | 'box', o: { sorted?: boolean; wide?: number } = {}): Vals {
  return until(() => {
    const c = ctx(t),
      v = list(t, c, n, o.wide),
      f = five(v);
    /* 同じ値ばかりだと、どこで分けたか見えない */
    if (new Set(v).size < Math.min(n * 0.7, 12) || new Set(f.map(V)).size < 5) return null;
    if (o.sorted) v.sort((a, b) => a - b);
    else if (v.every((x, i) => !i || v[i - 1] <= x)) return null;
    return vals('raw', [j(v)], [c.v, to]);
  });
}
const pos = (t: Tools): Vals => vals('pos', [t.pick([t.ri(7, 12), t.ri(13, 24), t.ri(25, 42)])]);
const fiveQ = (t: Tools, to: 'box' | 'iqr'): Vals => {
  const c = ctx(t);
  return vals('five', box(t, c), [c.v, to]);
};
function readQ(t: Tools): Vals {
  return until(() => {
    const c = ctx(t),
      f = box(t, c, { min: 2 }),
      v = vals('read', f, [c.v, t.pick(['yoko', 'yoko', 'tate']), t.pick(['five', 'iqr'])]),
      p = ok(v);
    /* 小さい目もりを数えるのが大変になりすぎないように */
    if (!p || p.k !== 'read' || p.major / p.minor > 5 || (f[4] - f[0]) / p.minor > 32) return null;
    /* たて向きは、5つの値が目もりの上で近すぎると読みにくい */
    return v;
  });
}
const N20 = [20, 24, 28, 32, 36, 40];
function rate(t: Tools): Vals {
  const c = t.pick(scenes),
    n = c.c === '日' ? t.pick([28, 60]) : t.chance(0.75) ? t.pick(N20) : t.pick([30, 35, 38]);
  return vals('rate', [n, ...box(t, c)], [c.v, t.pick<PartKey>(['le1', 'ge1', 'le2', 'ge2', 'le3', 'ge3', 'box'])]);
}
function word(t: Tools, sts: readonly string[]): Vals {
  return until(() => {
    const c = t.pick(scenes),
      f = box(t, c, { min: 2 }),
      st = t.pick(sts),
      gap = st === 'whisk' ? Math.abs(f[1] - f[0] - (f[4] - f[3])) : st === 'dense' ? Math.abs(f[2] - f[1] - (f[3] - f[2])) : 9;
    if (gap < 3 * c.gen[2]) return null;
    return vals('word', [c.c === '日' ? 30 : t.pick(N20), ...f], [c.v, st]);
  });
}

/* ---- ヒストグラム ---- */

/** 山が1つの度数。peak は山の場所（0〜1） */
function hill(t: Tools, m: number, n: number, peak: number, w: number): number[] {
  const g = Array.from({ length: m }, (_, i) => Math.exp(-(((i + 0.5) / m - peak) ** 2) / (2 * w * w)) * (0.8 + 0.4 * t.rng())),
    s = g.reduce((a, b) => a + b, 0);
  const f = g.map((x) => Math.max(1, Math.round((x / s) * n)));
  f[f.indexOf(Math.max(...f))] += n - f.reduce((a, b) => a + b, 0);
  return f;
}
const CLS: readonly [number, number][] = [
  [0, 5],
  [0, 10],
  [10, 5],
  [20, 10],
  [0, 20],
  [100, 10],
  [6, 2],
];
function his(t: Tools, as: 'graph' | 'table', to: 'cls' | 'box'): Vals {
  return until(() => {
    const m = t.ri(5, 7),
      n = t.ri(20, 40),
      f = hill(t, m, n, t.pick([0.22, 0.35, 0.5, 0.65, 0.78]), 0.16 + 0.1 * t.rng());
    if (f.some((x) => x < 1)) return null;
    const v = vals('his', [j(f), ...t.pick(CLS)], [as, to]),
      p = ok(v);
    if (!p || p.k !== 'his') return null;
    /* となりの階級にまたがるものは、入力だけにする */
    if ([1, 2, 3].some((k) => p.cut.cls[k].a !== p.cut.cls[k].b)) return null;
    if (p.cut.cls[1].a === p.cut.cls[3].a) return null;
    return v;
  });
}
function match(t: Tools): Vals {
  return until(() => {
    const m = t.ri(5, 6),
      n = t.pick([20, 24, 30, 32]);
    const fs = t.shuffle([0.2, 0.5, 0.8]).map((p) => hill(t, m, n, p + (t.rng() - 0.5) * 0.06, 0.15 + 0.08 * t.rng()));
    if (fs.flat().some((x) => x < 1)) return null;
    const v = vals('match', [...fs.map(j), ...t.pick(CLS)], []),
      p = ok(v);
    if (!p || p.k !== 'match' || p.cuts.some((c) => [1, 2, 3].some((k) => c.cls[k].a !== c.cls[k].b))) return null;
    return v;
  });
}

/* ---- くらべる ---- */

function pair(t: Tools, c: Ctx): [number[], number[]] {
  return until(() => {
    const a = box(t, c),
      b = box(t, c);
    if (Math.abs(a[2] - b[2]) < c.gen[2] || a.every((x, i) => x === b[i])) return null;
    /* 図が、重なりもせず遠くはなれているのは、不自然 */
    if (a[4] < b[0] - 4 * c.gen[2] || b[4] < a[0] - 4 * c.gen[2]) return null;
    return [a, b];
  });
}
function cmp(t: Tools, to: 'high' | 'spread'): Vals {
  return until(() => {
    const c = ctx(t),
      [a, b] = pair(t, c);
    /* 「どちらが大きい傾向？」と聞くので、大小がそろわないものは、入力だけにする */
    return to === 'high' && !tend(five(a), five(b)).d ? null : vals('cmp', [j(a), j(b)], [c.v, to]);
  });
}
function two(t: Tools): Vals {
  return until(() => {
    const c = ctx(t),
      a = list(t, c, t.ri(7, 11)),
      b = list(t, c, t.ri(7, 11)),
      fa = five(a),
      fb = five(b);
    if (new Set(fa.map(V)).size < 5 || new Set(fb.map(V)).size < 5 || qeq(fa[2], fb[2]) || qeq(iqrOf(fa), iqrOf(fb))) return null;
    const to = t.pick(['high', 'spread']);
    return to === 'high' && !tend(fa, fb).d ? null : vals('two', [j(a), j(b)], [c.v, to]);
  });
}
function months(t: Tools): Vals {
  const c = t.pick(scenes.filter((x) => x.v !== 'mikan')),
    fs = until(() => {
      const f = [0, 1, 2].map(() => box(t, c)),
        k = (g: (x: number[]) => number): number => new Set(f.map(g)).size;
      return k((x) => x[2]) === 3 && k((x) => x[3] - x[1]) === 3 && k((x) => x[4] - x[0]) >= 2 ? f : null;
    });
  return vals('months', fs.map(j), [c.v, t.pick(['med', 'iqr', 'range', 'chg'])]);
}

/** 「○以上が半分以上」と言えるのは、どれ？ */
function which(t: Tools, parts: readonly SharePart[]): Vals {
  return until(() => {
    const c = t.pick(scenes),
      fs = [0, 1, 2].map(() => box(t, c)),
      part = t.pick(parts),
      dir = t.pick(['ge', 'ge', 'le'] as const),
      k = keyOf(part, dir),
      v = t.pick(fs)[k] + t.pick([0, 0, -1, 1]) * c.gen[2],
      hit = (f: number[], i: number): boolean => (dir === 'ge' ? f[i] >= v : f[i] <= v),
      n = fs.filter((f) => hit(f, k)).length,
      far = fs.filter((f) => hit(f, dir === 'ge' ? 4 : 0)).length;
    /* はしの値で決めると、ちがう答えになるものだけ（どこを見るかを考える問題だから） */
    if (n < 1 || n > 2 || far === n || new Set(fs.map((f) => f[k])).size < 3) return null;
    return vals('which', [...fs.map(j), v], [c.v, dir, part]);
  });
}

/* ---- 判断する ---- */

function judge(t: Tools): Vals {
  const want = t.pick(['y', 'n', 'u']);
  return until(() => {
    const c = t.pick(people),
      n = t.ri(20, 40),
      f = box(t, c),
      dir = t.pick(['ge', 'le'] as const),
      v = t.chance(0.8) ? f[t.ri(1, 3)] : f[t.ri(1, 3)] + t.pick([-1, 1]),
      base = Math.round((n * t.pick([1, 2, 3])) / 4),
      m = base + t.pick([0, 0, 1, -1, 2]);
    if (m < 2 || m >= n || v <= f[0] || v >= f[4]) return null;
    const x = vals('judge', [n, ...f, v, m], [c.v, dir]),
      p = ok(x);
    return p && p.k === 'judge' && judgeOf(p).v === want ? x : null;
  }, 4000);
}
function least(t: Tools): Vals {
  return until(() => {
    const c = t.pick(people),
      f = box(t, c),
      v = t.chance(0.75) ? f[t.ri(1, 3)] : f[t.ri(1, 3)] + t.pick([-1, 1]);
    if (v <= f[0] || v >= f[4]) return null;
    const x = vals('least', [t.ri(18, 41), ...f, v], [c.v, t.pick(['ge', 'le'])]);
    return ok(x) ? x : null;
  });
}
function claim(t: Tools): Vals {
  return until(() => {
    const c = t.pick(scenes),
      n = c.c === '日' ? t.pick([28, 30, 31]) : t.ri(20, 41),
      f = box(t, c),
      Fq = f.map((x) => ({ n: x, d: 1 }) as Rat) as unknown as Five,
      what = t.pick(['mean', 'mean', 'exist', 'exist', 'range', 'iqr']);
    let v = 0;
    if (what === 'mean') {
      const [a, z] = meanLim(n, Fq);
      v = t.chance(0.7) ? f[2] : t.ri(Math.ceil(V(a)), Math.floor(V(z)));
    } else if (what === 'exist') {
      v = t.chance(0.75) ? f[t.pick([1, 2, 2, 3, 0, 4])] : f[t.ri(0, 3)] + c.gen[2];
      if (!existOf(n, Fq, { n: v, d: 1 } as Rat)) return null;
    } else {
      const r = V(rangeOf(Fq)),
        q = V(iqrOf(Fq));
      v = what === 'range' ? (t.chance(0.5) ? r : q) : t.chance(0.5) ? q : r;
    }
    const x = vals('claim', [n, ...f, v], [c.v, what]),
      p = ok(x);
    if (!p || p.k !== 'claim') return null;
    claimOf(p);
    return x;
  });
}
function concl(t: Tools): Vals {
  const st = t.pick(['tend', 'all', 'mean', 'max', 'spread', 'cause'] as const),
    want = t.chance(0.5);
  return until(() => {
    const c = ctx(t),
      [a, b] = pair(t, c),
      Q5 = (f: number[]): Five => f.map((x) => ({ n: x, d: 1 }) as Rat) as unknown as Five;
    const r = conclOf(st, Q5(a), Q5(b));
    if ((st === 'tend' || st === 'max' || st === 'spread') && r !== want) return null;
    if ((st === 'all' || st === 'mean') && (r || a[2] >= b[2])) return null;
    if (st === 'cause' && a[2] >= b[2]) return null;
    return vals('concl', [j(a), j(b)], [c.v, st]);
  });
}

/* ---- もとのデータを考える ---- */

function back(t: Tools): Vals {
  return until(() => {
    const c = ctx(t),
      n = t.ri(7, 11),
      v = list(t, c, n, 0.8),
      f = five(v),
      k = t.ri(1, 3),
      i = t.ri(0, n - 1);
    if (new Set(v).size < n) return null;
    /* 1か所で決まるものは x がそのまま四分位数になるので、少なめに */
    if (one(cut(n).pos[k]) && !t.chance(0.25)) return null;
    const x = vals('back', [v.map((q, h) => (h === i ? 'x' : q)).join(','), f[k]], [c.v, `q${k}`]),
      p = ok(x);
    if (!p || p.k !== 'back' || p.sol.kind !== 'one' || V(p.sol.v) !== v[i]) return null;
    return x;
  }, 4000);
}
function gap(t: Tools): Vals {
  return until(() => {
    const c = ctx(t),
      n = t.ri(8, 14),
      v = list(t, c, n).sort((a, b) => a - b),
      f = five(v),
      u = t.sample([...Array(n).keys()], 2).sort((a, b) => a - b);
    if (new Set(v).size < n - 1 || new Set(f.map(V)).size < 5) return null;
    const x = vals('gap', [v.map((q, i) => (i === u[0] ? 'x' : i === u[1] ? 'y' : q)).join(','), f.map(T).join(',')], [c.v]),
      p = ok(x);
    if (!p || p.k !== 'gap') return null;
    /* どちらかは、計算で求める。はしの値だけ・範囲だけの問題にしない */
    if (!p.un.some((q) => q.kind === 'pair') || p.un.filter((q) => q.kind === 'free').length > 1) return null;
    return p.un.every((q) => q.kind !== 'free' || (q.lo && q.hi && !qeq(q.lo, q.hi))) ? x : null;
  }, 4000);
}
function add(t: Tools): Vals {
  return until(() => {
    const c = t.pick(scenes.filter((x) => x.v !== 'temp')),
      v = list(t, c, t.ri(7, 11), 0.6),
      f = five(v),
      mx = Math.max(...v);
    if (new Set(f.map(V)).size < 5) return null;
    const far = mx + Math.round(((mx - Math.min(...v)) * (0.9 + t.rng())) / c.gen[2]) * c.gen[2];
    return vals('add', [j(v), t.chance(0.7) ? far : t.pick(v) + c.gen[2]], [c.v]);
  });
}
function fix(t: Tools): Vals {
  return until(() => {
    const c = ctx(t),
      v = list(t, c, t.ri(8, 12), 0.8),
      i = t.ri(0, v.length - 1),
      w = [...v],
      f = five(v);
    if (new Set(v).size < v.length || new Set(f.map(V)).size < 5) return null;
    const [lo, hi, st] = c.gen,
      x = lo + st * t.ri(0, Math.round((hi - lo) / st));
    w[i] = x;
    const g = five(w),
      ch = f.filter((q, k) => !qeq(q, g[k])).length;
    if (v.includes(x) || Math.abs(x - v[i]) < 3 * st || ch < 1 || ch > 3 || new Set(g.map(V)).size < 5) return null;
    return vals('fix', [j(v), v[i], x], [c.v]);
  });
}

/* ---- レベル ---- */

const from = (t: Tools, a: readonly [number, () => Vals][]): Vals => {
  let r = t.rng() * a.reduce((s, x) => s + x[0], 0);
  for (const [w, f] of a) if ((r -= w) < 0) return f();
  return a[0][1]();
};
export function make(lv: number, t: Tools): Vals {
  if (lv === 1)
    return from(t, [
      [2, () => raw(t, t.pick([8, 10, 12]), 'q')],
      [2, () => raw(t, t.pick([7, 9, 11]), 'q')],
      [1, () => raw(t, t.ri(7, 12), 'q', { sorted: true })],
      [2, () => raw(t, t.ri(7, 11), 'iqr')],
      [1.2, () => pos(t)],
      [1.4, () => fiveQ(t, 'iqr')],
    ]);
  if (lv === 2)
    return from(t, [
      [2, () => raw(t, t.ri(8, 14), 'box')],
      [1, () => fiveQ(t, 'box')],
      [2.2, () => readQ(t)],
      [2, () => rate(t)],
      [1.6, () => word(t, ['boxhalf', 'up75', 'line', 'whisk'])],
    ]);
  if (lv === 3)
    return from(t, [
      [1.2, () => his(t, 'graph', 'cls')],
      [1.2, () => his(t, 'table', 'cls')],
      [1.6, () => his(t, 'graph', 'box')],
      [0.8, () => his(t, 'table', 'box')],
      [1.6, () => match(t)],
      [1.4, () => two(t)],
      [1, () => cmp(t, 'high')],
      [1, () => cmp(t, 'spread')],
      [1.8, () => months(t)],
      [1.2, () => which(t, ['half'])],
    ]);
  return from(t, [
    [1.8, () => judge(t)],
    [1.2, () => least(t)],
    [1.8, () => claim(t)],
    [0.8, () => word(t, ['dense', 'whisk'])],
    [2, () => concl(t)],
    [1, () => which(t, ['most', 'some'])],
    [1.6, () => back(t)],
    [1.6, () => gap(t)],
    [1, () => add(t)],
    [1, () => fix(t)],
    [0.6, () => raw(t, t.ri(16, 26), 'box')],
  ]);
}
