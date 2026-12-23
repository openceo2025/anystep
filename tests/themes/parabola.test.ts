/* 関数 y＝ax²：答えを、エンジンとは別の計算（JavaScript の数・総当たり・細かく動かすシミュレーション）で確かめる。
 *   1 共通の約束（lint）
 *   2 どの型の答えも、別の計算と合う（出題された問題と、入力の画面の例）
 *   3 選択肢に、正解と同じ値のものが無い
 *   4 特別な場合　5 解けない入力　6 まとめの動かす図 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nodesStr, type Vals } from '../../src/kit/vals.ts';
import type { KitSolution } from '../../src/kit/theme.ts';
import { mx, type M } from '../../src/math/m.ts';
import { theme } from '../../src/steps/parabola/theme.ts';
import { checkTheme, mathIn, problems, solveOf, throwsUser } from '../theme-kit.ts';

checkTheme(theme);

/* ---- 記法 → 数（エンジンの計算は使わない） ---- */

function js(m: M): string | null {
  const all = (a: readonly M[]): string | null => {
    let s = '';
    for (const x of a) {
      const t = js(x);
      if (t === null) return null;
      s += t;
    }
    return s;
  };
  switch (m.k) {
    case 's': {
      const v = m.v.trim();
      if (/^[0-9.a-zπ()+]*$/.test(v)) return v.replaceAll('π', '(3.141592653589793)');
      return ({ '−': '-', '-': '-', '×': '*', '÷': '/' } as Record<string, string>)[v] ?? null;
    }
    case 'r':
      return all(m.a);
    case 'f': {
      const [n, d] = [js(m.n), js(m.d)];
      return n === null || d === null ? null : `((${n})/(${d}))`;
    }
    case '^': {
      const [b, e] = [js(m.b), js(m.e)];
      return b === null || e === null ? null : `((${b})**(${e}))`;
    }
    case 'q': {
      const a = js(m.a);
      return a === null ? null : `(Q(${a}))`;
    }
    case '(': {
      const a = js(m.a);
      return a === null ? null : `(${a})`;
    }
    case 't': {
      const a = js(m.a);
      return a === null ? null : `${m.s < 0 ? '-' : '+'}${a}`;
    }
    case 'x':
      return js(m.a);
    default:
      return null;
  }
}
type Fn = (x: number, k?: number) => number;
function tryFn(s: string): Fn | null {
  const t = js(mx(s));
  if (t === null) return null;
  const e = t.replace(/(\d|\)|[a-z])(?=[a-zQ(])/g, '$1*');
  try {
    /* √ は、Q という名前の関数にしてある */
    const f = new Function('Q', 'x', 'k', `return ${e}`);
    return (x, k) => f(Math.sqrt, x, k) as number;
  } catch {
    return null;
  }
}
function fn(s: string): Fn {
  const f = tryFn(s);
  assert.ok(f, `式として読めない：${s}`);
  return f;
}
const num = (s: string): number => {
  const v = fn(s.replace(/'[^']*'|"[^"]*"/g, '').replaceAll(',', ''))(NaN);
  assert.ok(Number.isFinite(v), `数として読めない：${s}`);
  return v;
};
const near = (a: number, b: number): boolean => Math.abs(a - b) < 1e-7 * Math.max(1, Math.abs(a), Math.abs(b));
const listOf = (s: string): number[] => s.split(',').map((x) => num(x));
/** 答えの文の中の n 番目の $…$ */
const M1 = (a: string, i: number = 0): string => mathIn(a)[i];
/** x= や a= のうしろの数 */
const after = (s: string): number => num(s.replace(/^[a-z]=/, ''));
const right = (s: string): Fn => {
  assert.ok(s.startsWith('y='), s);
  return fn(s.slice(2));
};
function eqNum(got: number, want: number, a: string): void {
  assert.ok(near(got, want), `${a} … 正しくは ${want}`);
}
function rangeOf(s: string): { lo: number; loIn: boolean; hi: number; hiIn: boolean } {
  const m = /^(.+?)(≦|<)y(≦|<)(.+)$/.exec(s);
  assert.ok(m, `変域の形でない：${s}`);
  return { lo: num(m[1]), loIn: m[2] === '≦', hiIn: m[3] === '≦', hi: num(m[4]) };
}
/** p から q までを細かくとって、いちばん小さい値と大きい値（0 も必ず通る） */
function sweep(f: (x: number) => number, p: number, q: number): [number, number] {
  let [lo, hi] = [Infinity, -Infinity];
  const n = 400;
  for (let i = 0; i <= n; i++) {
    const x = p + ((q - p) * i) / n,
      y = f(x);
    lo = Math.min(lo, y);
    hi = Math.max(hi, y);
  }
  if (p <= 0 && q >= 0) [lo, hi] = [Math.min(lo, f(0)), Math.max(hi, f(0))];
  return [lo, hi];
}
/** 三角形の面積（座標から） */
const area = (p: number[], q: number[], r: number[]): number => Math.abs((q[0] - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (q[1] - p[1])) / 2;

/* ---- どの型の答えも、別の計算と合う ---- */

type Check = (f: string[], o: string[], a: string, sol: KitSolution) => void;
/** 場面の量を、式を使わずに数で */
const PLACE: Record<string, (x: number, h: number) => number> = {
  sqr: (x) => x * x,
  cir: (x) => Math.PI * x * x,
  cub: (x) => x * x + x * x + x * x + x * x + x * x + x * x,
  tri: (x) => area([0, 0], [x, 0], [0, x]),
  per: (x) => x + x + x + x,
  vol: (x) => x * x * x,
  pri: (x, h) => x * x * h,
  tpr: (x, h) => area([0, 0], [x, 0], [0, x]) * h,
  cyl: (x, h) => Math.PI * x * x * h,
  pyr: (x, h) => (x * x * h) / 3,
  con: (x, h) => (Math.PI * x * x * h) / 3,
  rec: (x, h) => x * h,
};
const place: Check = (f, [k], a) => {
  const [h, x] = f.length > 1 ? [num(f[0]), num(f[1])] : [1, num(f[0])];
  const isSq = !['per', 'vol', 'rec'].includes(k),
    F = right(M1(a));
  for (const z of [1, 2, 5, x]) eqNum(F(z), PLACE[k](z, h), a);
  assert.equal(/2乗に比例し(ない|ていない)|いえない/.test(a.replaceAll('*', '')), !isSq, a);
};
/** 動く点：1/1000 秒ずつ進めて、座標から面積を出す */
function moving(ab: number, v: number, w: number, x: number): number {
  const m = v * x,
    P = m <= ab ? [m, 0] : [ab, m - ab];
  return area([0, 0], P, [0, w * x]);
}
/** 「$0≦x≦3$ のとき $y=x^2$、…」の区間と式 */
function pieces(a: string): { lo: number; hi: number; f: Fn }[] {
  const m = mathIn(a.split('\n')[0]),
    out: { lo: number; hi: number; f: Fn }[] = [];
  for (let i = 0; i + 1 < m.length; i += 2) {
    const [lo, hi] = m[i].split('≦x≦');
    out.push({ lo: num(lo), hi: num(hi), f: right(m[i + 1]) });
  }
  return out;
}
function checkPieces(a: string, F: (x: number) => number, end: number, y: number): void {
  const ps = pieces(a);
  assert.ok(ps.length && near(ps[0].lo, 0) && near(ps[ps.length - 1].hi, end), a);
  ps.forEach((p, i) => {
    if (i) eqNum(p.lo, ps[i - 1].hi, a);
    for (let j = 0; j <= 10; j++) {
      const x = p.lo + ((p.hi - p.lo) * j) / 10;
      eqNum(p.f(x), F(x), a);
    }
  });
  const t = num(M1(a.split('\n')[1], 1));
  assert.ok(t > 0 && t <= end + 1e-9, a);
  eqNum(F(t), y, a);
}
/** 追いつく時刻を、細かく時間を進めてさがす */
function meet(fa: (t: number) => number, fb: (t: number) => number): number | null {
  const d = (t: number): number => fa(t) - fb(t),
    h = 0.01;
  let s = Math.sign(d(h));
  for (let i = 2; i * h < 90; i++) {
    const t = i * h;
    const u = Math.sign(d(t));
    /* 接するとき（0 にとても近い）も、ならんだとみる */
    if (u !== s || Math.abs(d(t)) < 1e-9) return t;
    s = u;
  }
  return null;
}
const near2 = (a: number, b: number | null): boolean => b !== null && Math.abs(a - b) < 0.011;

const CHECK: Record<string, Check> = {
  eq: ([x, y], _, a) => {
    const f = right(mathIn(a).find((m) => m.startsWith('y='))!);
    eqNum(f(num(x)), num(y), a);
    eqNum(f(-2 * num(x)), 4 * num(y), a);
  },
  pair: ([x, y, z], [w], a) => {
    const c = num(y) / num(x) ** 2,
      m = mathIn(a),
      last = m[m.length - 1];
    if (w === 'y') eqNum(after(last), c * num(z) ** 2, a);
    else {
      assert.ok(last.includes('±'), a);
      eqNum(c * after(last.replace('±', '')) ** 2, num(z), a);
    }
  },
  val: ([s, z], [w], a) => {
    const f = fn(s),
      m = M1(a);
    if (w === 'y') eqNum(after(m), f(num(z)), a);
    else if (num(z) === 0) eqNum(after(m), 0, a);
    else {
      assert.ok(m.includes('±'), a);
      eqNum(f(after(m.replace('±', ''))), num(z), a);
    }
  },
  tab: ([xs, x, y], _, a) => {
    const c = num(y) / num(x) ** 2,
      f = right(mathIn(a).find((m) => m.startsWith('y='))!);
    for (const z of listOf(xs)) eqNum(f(z), c * z * z, a);
    /* 表の空らんの答えが、順に書いてある */
    const want = listOf(xs).filter((z) => !near(z, num(x))).map((z) => c * z * z);
    const got = mathIn(a).flatMap((m) => (m.startsWith('y=') ? [] : m.split(/,|、/))).map((s) => tryFn(s)?.(NaN) ?? NaN).filter(Number.isFinite);
    if (got.length >= want.length) want.forEach((w) => assert.ok(got.some((g) => near(g, w)), `${a} に ${w} が無い`));
  },
  isq: ([xs, ys], _, a) => {
    const x = listOf(xs),
      y = listOf(ys);
    let c: number | null = null;
    const yes = x.every((v, i) => (v === 0 ? y[i] === 0 : ((c ??= y[i] / v ** 2), near(y[i], c * v * v))));
    assert.equal(/2乗に比例しない/.test(a.replaceAll('*', '')), !yes, a);
    if (yes) for (const [i, v] of x.entries()) eqNum(right(mathIn(a).find((m) => m.startsWith('y='))!)(v), y[i], a);
  },
  ctx: place,
  ctxh: place,
  law: ([s, z], [, w], a) => {
    const f = fn(s),
      n = num(M1(a).replace(/^[xy]=/, ''));
    if (w === 'y') eqNum(n, f(num(z)), a);
    else {
      assert.ok(n > 0, a);
      eqNum(f(n), num(z), a);
    }
  },
  para: ([w, d, x], _, a) => {
    /* 端の高さが d になるように、まん中からの割合で */
    const r = num(x) / (num(w) / 2),
      y = num(d) * r * r;
    const got = mathIn(a).map((m) => tryFn(m.replace(/'[^']*'/g, '').replace(/^[a-z]=/, ''))?.(NaN) ?? NaN);
    assert.ok(got.some((g) => near(g, y) || near(g, -y) || near(g, num(d) - y)), `${a} … ${y} か ${num(d) - y}`);
  },
  graph: ([s], _, a) => assert.ok(a.includes(fn(s)(3) > 0 ? '上' : '下'), a),
  which: ([as], _, a) => {
    for (const m of mathIn(a).filter((x) => x.startsWith('y='))) assert.ok(listOf(as).some((c) => near(right(m)(2), 4 * c)), a);
  },
  cmp: ([s, u], _, a) => {
    const [p, q] = [fn(s)(1), fn(u)(1)];
    if (near(p, -q)) assert.match(a, /対称/);
    else assert.ok(/開き方|大きい|小さい/.test(a), a);
  },
  mono: ([s], [side], a) => {
    const f = fn(s),
      [p, q] = side === 'n' ? [-3, -2] : [2, 3];
    assert.equal(/増加/.test(a.replace('$x$ が増加', '').replace('$x$ の値が増加', '')), f(q) > f(p), a);
  },
  sel: (f, [c], a) => {
    const F = f.map(fn),
      X = [0.5, 1, 1.5, 2, 3, 4];
    const T: Record<string, (g: Fn) => boolean> = {
      org: (g) => near(g(0), 0),
      sym: (g) => X.every((x) => near(g(x), g(-x))),
      con: (g) => X.every((x) => near(g(x + 1) - g(x), g(2) - g(1))),
      dec: (g) => X.slice(1).every((x, i) => g(x) < g(X[i])),
      inc: (g) => X.slice(1).every((x, i) => g(x) > g(X[i])),
    };
    const want = ['ア', 'イ', 'ウ', 'エ'].filter((_, i) => T[c](F[i])),
      got = [...a].filter((ch) => 'アイウエ'.includes(ch));
    assert.deepEqual([...new Set(got)], want, a);
  },
  rng: ([s, p, q], [l, r], a) => {
    const f = fn(s),
      [x1, x2] = [num(p), num(q)],
      R = rangeOf(M1(a)),
      [lo, hi] = sweep(f, x1, x2);
    eqNum(R.lo, lo, a);
    eqNum(R.hi, hi, a);
    /* その値になる x が、変域の中にほんとうにあるか */
    const has = (y: number): boolean => [x1, x2, 0].some((x) => near(f(x), y) && (x > x1 || (l === 'e' && x === x1)) && (x < x2 || (r === 'e' && x === x2)));
    assert.equal(R.loIn, has(lo), a);
    assert.equal(R.hiIn, has(hi), a);
  },
  rrng: ([p, q, u, v], _, a) => {
    const c = after(M1(a)),
      [lo, hi] = sweep((x) => c * x * x, num(p), num(q));
    eqNum(lo, num(u), a);
    eqNum(hi, num(v), a);
  },
  rlin: ([s, p, q], [o], a) => {
    const x = [num(p), num(q)] as const,
      c = o === 'a' ? after(M1(a)) : 0,
      f = o === 'a' ? (z: number): number => c * z * z : right(M1(a));
    const [u, v] = [sweep(f, ...x), sweep(fn(s), ...x)];
    eqNum(u[0], v[0], a);
    eqNum(u[1], v[1], a);
    if (o !== 'a') assert.ok(near(f(1) - f(0), f(3) - f(2)) && (o === 'p' ? f(1) > f(0) : f(1) < f(0)), a);
  },
  rend: ([s, e, u, v], [side], a) => {
    const k = after(M1(a)),
      [p, q] = side === 'r' ? [num(e), k] : [k, num(e)];
    assert.ok(p < q, a);
    const [lo, hi] = sweep(fn(s), p, q);
    eqNum(lo, num(u), a);
    eqNum(hi, num(v), a);
  },
  rate: ([s, p, q], _, a) => {
    const f = fn(s);
    eqNum(num(M1(a)), (f(num(q)) - f(num(p))) / (num(q) - num(p)), a);
  },
  rrate: ([p, q, r], _, a) => {
    const c = after(M1(a));
    eqNum((c * num(q) ** 2 - c * num(p) ** 2) / (num(q) - num(p)), num(r), a);
  },
  rsame: ([l, p, q], _, a) => {
    const c = after(M1(a)),
      g = fn(l);
    eqNum((c * num(q) ** 2 - c * num(p) ** 2) / (num(q) - num(p)), g(7) - g(6), a);
  },
  rk: ([s, d, r], _, a) => {
    const k = after(M1(a)),
      f = fn(s);
    eqNum((f(k + num(d)) - f(k)) / num(d), num(r), a);
  },
  avg: ([s, p, q], _, a) => {
    const f = fn(s);
    eqNum(num(M1(a)), (f(num(q)) - f(num(p))) / (num(q) - num(p)), a);
  },
  avg2: ([s, ...t], _, a) => {
    const f = fn(s),
      [p, q, u, v] = t.map((z) => num(z));
    const [A, B] = [(f(q) - f(p)) / (q - p), (f(v) - f(u)) / (v - u)];
    eqNum(num(M1(a, 0)), A, a);
    eqNum(num(M1(a, 1)), B, a);
    assert.equal(a.includes('同じ速さ'), near(A, B), a);
    if (!near(A, B)) eqNum(num(M1(a, 2)), A > B ? p : u, a);
  },
  brk: ([v0, d0, z], [w], a) => {
    const c = num(d0) / num(v0) ** 2,
      n = num(M1(a));
    if (w === 'd') eqNum(n, c * num(z) ** 2, a);
    else eqNum(c * n * n, num(z), a);
  },
  stop: ([v0, f0, d0, v], _, a) => eqNum(num(M1(a)), (num(f0) / num(v0)) * num(v) + (num(d0) / num(v0) ** 2) * num(v) ** 2, a),
  race: ([s, v, z], [how], a) => {
    const h = how === 's' ? num(v) * num(z) : num(z),
      t = num(M1(a));
    eqNum(fn(s)(t), num(v) * t + h, a);
    assert.ok(near2(t, meet((x) => fn(s)(x), (x) => num(v) * x + h)), a);
  },
  baton: ([s, v, d], _, a) => {
    const f = fn(s),
      t = meet((x) => f(x), (x) => num(v) * x - num(d));
    if (a.includes('追いつけない')) {
      /* いちばん近づいても、とどかない */
      let best = Infinity;
      for (let x = 0; x < 50; x += 0.01) best = Math.min(best, f(x) - (num(v) * x - num(d)));
      assert.ok(best > 0, a);
    } else {
      const x = num(M1(a));
      eqNum(f(x), num(v) * x - num(d), a);
      /* ちょうど1回ふれる場合は、シミュレーションでは通りすぎることがある */
      const v2 = num(v) / (2 * f(1));
      assert.ok(near(x, v2) || near2(x, t), `${a} … ${t}`);
    }
  },
  gap: ([s, v, x], _, a) => {
    const [ya, yb] = [fn(s)(num(x)), num(v) * num(x)];
    if (near(ya, yb)) assert.match(a, /同じ場所/);
    else {
      eqNum(num(M1(a)), Math.abs(ya - yb), a);
      assert.ok(a.startsWith(ya > yb ? '電車' : 'バス'), a);
    }
  },
  coast: ([s, t, v, x], _, a) => {
    /* 2つの区間に分けて足す */
    const early = Math.min(num(x), num(t)),
      late = Math.max(0, num(x) - num(t));
    eqNum(num(M1(a)), fn(s)(early) + num(v) * late, a);
  },
  ovl: ([s, w, v, y], _, a) => {
    const [S, W, V] = [s, w, v].map((z) => num(z));
    /* 重なりを、たてに細く切って足す（切り口の高さは、先からの距離と同じ） */
    const F = (x: number): number => {
      const n = 200,
        tip = V * x,
        from = Math.max(0, tip - S),
        d = (tip - from) / n;
      let sum = 0;
      for (let i = 0; i < n; i++) sum += (tip - (from + d * (i + 0.5))) * d;
      return sum;
    };
    checkPieces(a, F, W / V, num(y));
  },
  dot: ([ab, ad, v, w, y], _, a) => {
    const [AB, AD, V, W] = [ab, ad, v, w].map((z) => num(z));
    checkPieces(a, (x) => moving(AB, V, W, x), Math.min(AD / W, (AB + AD) / V), num(y));
  },
  vol: ([ab, ad, v, w, h, y], _, a) => {
    const [AB, AD, V, W, H] = [ab, ad, v, w, h].map((z) => num(z));
    checkPieces(a, (x) => (moving(AB, V, W, x) * H) / 3, Math.min(AD / W, (AB + AD) / V), num(y));
  },
  step: ([t0, y0, dt, dy, x], _, a) => {
    let [t, y] = [num(t0), num(y0)];
    while (t < num(x)) {
      t += num(dt);
      y += num(dy);
    }
    eqNum(num(M1(a)), y, a);
  },
  post: ([ws, ys, x], _, a) => eqNum(num(M1(a)), listOf(ys)[listOf(ws).findIndex((w) => num(x) <= w)], a),
  dbl: ([n0, n], _, a) => {
    let y = num(n0);
    for (let i = 0; i < num(n); i++) y += y;
    eqNum(num(M1(a)), y, a);
  },
};
function check(v: Vals, sol: KitSolution): void {
  try {
    CHECK[v.k](v.f.map((f) => nodesStr(f)), [...v.o], sol.answer, sol);
  } catch (e) {
    throw new Error(`${v.k} ${JSON.stringify(v.f.map((f) => nodesStr(f)))} ${v.o.join(',')}：${(e as Error).message}`);
  }
}

test('どの型にも、答えの確かめ方がある', () => {
  assert.deepEqual(theme.kinds.map((k) => k.k).filter((k) => !CHECK[k]), []);
});
for (const lv of [1, 2, 3, 4])
  test(`レベル${lv}：答えが、別の計算と合う`, () => {
    for (const { v, sol } of problems(theme, lv, 200)) check(v, sol);
  });
test('入力の画面の例：答えが、別の計算と合う', () => {
  for (const k of theme.kinds) for (const v of k.ex) check(v, theme.solve(theme.read(v)));
});
test('出題には、ぜんぶの型が出てくる', () => {
  const seen = new Set<string>();
  for (const lv of [1, 2, 3, 4]) for (const { v } of problems(theme, lv, 150)) seen.add(v.k);
  assert.deepEqual(theme.kinds.map((k) => k.k).filter((k) => !seen.has(k)), []);
});

/* ---- 特別な場合 ---- */

const ans = (k: string, f: (string | number)[], o: string[] = []): string => solveOf(theme, k, f, o).answer;
test('変域：0 が端のとき・＜ のとき・両はしが同じ高さのとき', () => {
  assert.equal(ans('rng', ['x^2', -1, 2], ['e', 'e']), '$0≦y≦4$');
  assert.equal(ans('rng', ['x^2', -1, 2], ['l', 'l']), '$0≦y<4$');
  assert.equal(ans('rng', ['x^2', 0, 2], ['l', 'e']), '$0<y≦4$');
  assert.equal(ans('rng', ['-x^2', -2, 2], ['l', 'e']), '$-4≦y≦0$');
  assert.equal(ans('rng', ['-x^2', -2, 2], ['l', 'l']), '$-4<y≦0$');
  assert.equal(ans('rng', ['2x^2', 1, 3], ['e', 'l']), '$2≦y<18$');
});
test('√ が残る答えも、正しい形で出る', () => {
  assert.match(ans('val', ['x^2', 8], ['x']), /±2√/);
  assert.match(ans('race', ['x^2', 6, 5], ['m']), /3\s?\+\s?√/);
});
test('解けない入力は、やさしい言葉で断る', () => {
  throwsUser(theme, 'eq', ['0', '5'], ['v']);
  throwsUser(theme, 'val', ['2x^2', '-8'], ['x']);
  throwsUser(theme, 'val', ['2x', '3'], ['y']);
  throwsUser(theme, 'rng', ['x^2', '3', '1'], ['e', 'e'], '左に小さい数');
  throwsUser(theme, 'rrng', ['-2', '4', '1', '8'], [], '0');
  throwsUser(theme, 'rlin', ['2x+4', '-3', '1'], ['a'], '両方');
  throwsUser(theme, 'rlin', ['2x+5', '-2', '1'], ['a'], '一方のはしが 0');
  throwsUser(theme, 'rlin', ['2x+4', '-2', '1'], ['p'], 'y＝ax²');
  throwsUser(theme, 'rlin', ['2x^2', '-2', '1'], ['a'], '一次関数');
  throwsUser(theme, 'rrng', ['-2', '4', '-3', '8'], [], '両方');
  throwsUser(theme, 'rend', ['x^2', '-3', '0', '9'], ['r'], '1つに決まりません');
  throwsUser(theme, 'rend', ['x^2', '-2', '1', '9'], ['r'], 'ありません');
  throwsUser(theme, 'rate', ['x^2', '2', '2'], [], '同じ');
  throwsUser(theme, 'rrate', ['-2', '2', '4'], [], 'いつも 0');
  throwsUser(theme, 'rsame', ['5', '1', '3'], [], 'x がありません');
  throwsUser(theme, 'race', ['-x^2', '5', '3'], ['m'], '正の数');
  throwsUser(theme, 'baton', ['x^2', '5', '0'], [], '0 より大きい');
  throwsUser(theme, 'ovl', ['6', '4', '1', '2'], [], '長方形の横');
  throwsUser(theme, 'ovl', ['6', '10', '1', '18'], [], 'いちばん大きくて');
  throwsUser(theme, 'dot', ['6', '6', '1', '3', '4'], [], '点 Q');
  throwsUser(theme, 'post', ['2,5,4', '600,800,900', '3'], [], '小さい順');
  throwsUser(theme, 'post', ['2,5', '600,800,900', '3'], [], '同じ数だけ');
  throwsUser(theme, 'step', ['60', '300', '5', '100', '600'], [], '段の数');
});

/* ---- まとめの動かす図 ---- */

test('まとめ：つまみをどこへ動かしても、図と文が合っている', () => {
  const rg = theme.points.find((p) => p.title.includes('変域'))!.lab!;
  for (let p = -3; p <= 2; p++)
    for (let w = 1; w <= 4; w++) {
      const m = mathIn(rg.say({ p, w })).map((s) => s.replace(/#[a-e]\{([^}]*)\}/g, '$1')),
        [x1, x2] = m[0].split('≦x≦').map((s) => num(s)),
        [lo, hi] = sweep((x) => x * x, x1, x2);
      const R = rangeOf(m[1]);
      eqNum(R.lo, lo, m[1]);
      eqNum(R.hi, hi, m[1]);
      assert.ok(rg.scene({ p, w }).els.length > 5);
    }
  const rate = theme.points.find((p) => p.title === '変化の割合')!.lab!;
  for (let p = -3; p <= 2; p++) for (const d of [1, 2]) {
    const s = rate.say({ p, d });
    assert.ok(near(num(mathIn(s)[3].split('=')[1].replace(/#d\{(.*)\}/, '$1')), ((p + d) ** 2 - p * p) / d), s);
  }
});

/* ---- 見直しで見つかったまちがい ---- */

type Shape = { id: string; k: string; p?: unknown; v?: string };
const figOf = (sol: KitSolution, i: number): Shape[] => {
  for (let j = i; j >= 0; j--) if (sol.S[j].fig) return sol.S[j].fig!.els as unknown as Shape[];
  return [];
};
const say1 = (s: string | undefined): string => (s ?? '').replace(/\s/g, '');
test('変域：両はしの y が同じとき、≦ と < のちがいは「ふくむか」で気づかせる', () => {
  for (const [f, x] of [['3x^2', 2], ['-x^2', 3]] as const) {
    const sol = solveOf(theme, 'rng', [f, -x, x], ['l', 'l']);
    const qz = sol.G.flatMap((g) => g.quiz ?? []).find((z) => z.q?.includes('$y$ の変域は'))!;
    const same = qz.ng.filter((n) => n.a.replaceAll('≦', '<') === qz.ok.replaceAll('≦', '<'));
    assert.ok(same.length > 0);
    for (const n of same) assert.match(n.why ?? '', /ふくむ/);
  }
});
test('変域：いちばん大きい（小さい）y を聞く前の図に、折り返しの 0 を書かない', () => {
  const sol = solveOf(theme, 'rng', ['x^2', -1, 2], ['e', 'e']);
  const g = sol.G.findIndex((z) => (z.quiz ?? []).some((c) => /いちばん(大き|小さ)/.test(c.q ?? '')));
  assert.ok(g > 0);
  const first = sol.S.findIndex((s) => s.g === g);
  assert.ok(!figOf(sol, first - 1).some((e) => e.id === 'rg-yt2'));
});
test('表：「2乗に比例しない」のたしかめに書いた2つの数は、ほんとうにちがう', () => {
  for (const [xs, ys] of [['1,2,3,4', '1,4,9,20'], ['1,2,3,4', '3,5,7,9'], ['0,1,2,3', '1,2,5,10'], ['1,2,3', '2,4,8']]) {
    const c = solveOf(theme, 'isq', [xs, ys], ['n']).check ?? '';
    const m = mathIn(c);
    if (!c.includes('同じ数にならない')) continue;
    const [X, Y] = [listOf(xs), listOf(ys)];
    const at = (s: string): number => X.indexOf(after(s));
    const [i, j] = [at(m[0]), at(m[2])];
    eqNum(num(m[1].split('=')[1]), Y[i] / X[i] ** 2, c);
    eqNum(num(m[3]), Y[j] / X[j] ** 2, c);
    assert.ok(!near(Y[i] / X[i] ** 2, Y[j] / X[j] ** 2), c);
  }
});
test('料金のグラフ：線の形を聞く前に、目的の文で答えを言わない', () => {
  for (const [k, f] of [['step', ['60', '300', '30', '100', '100']], ['post', ['5,10,20,30', '500,700,900,1100', '25']]] as const)
    for (const g of solveOf(theme, k, [...f], []).G) if ((g.quiz ?? []).some((z) => /どんな形/.test(z.q ?? ''))) assert.ok(!say1(g.goal).includes('横にまっすぐ'), g.goal);
});
test('落下・坂・ふりこ：もう一方の値を求める前の図に、答えの点を出さない', () => {
  for (const [f, o] of [[['5x^2', '3'], ['fall', 'y']], [['2x^2', '18'], ['slope', 'x']], [['[1/4]x^2', '4'], ['pend', 'x']]] as const) {
    const sol = solveOf(theme, 'law', [...f], [...o]);
    assert.ok(!figOf(sol, 1).some((e) => e.id === 'nowp' || e.id.endsWith('-nowp')), f[0]);
    assert.ok(figOf(sol, sol.S.length - 1).some((e) => e.id.includes('nowp')), f[0]);
  }
});
test('場面：求める x の列が、はじめの表に入っていない（出題と例）', () => {
  for (const k of ['ctx', 'ctxh']) for (const e of theme.kinds.find((z) => z.k === k)!.ex) assert.ok(num(nodesStr(e.f[e.f.length - 1])) >= 4);
});
test('x が k から k＋d まで：図が手ごとに変わり、直線の向きが傾きの符号と合う', () => {
  for (const [s, d, r] of [['x^2', 2, 8], ['x^2', 1, -5], ['-x^2', 3, 5], ['3x^2', 2, 0], ['-2x^2', 2, -12]] as const) {
    const sol = solveOf(theme, 'rk', [s, d, r], []);
    const figs = new Set(sol.S.filter((z) => z.fig).map((z) => JSON.stringify(z.fig!.els)));
    assert.ok(figs.size >= 6, `${s} … 図は ${figs.size} 種類`);
    const pt = (id: string): number[] => (figOf(sol, 0).find((e) => e.id === id) as unknown as { p: number[] }).p;
    const [P, R] = [pt('p0'), pt('p1')];
    assert.equal(Math.sign(Math.round((R[1] - P[1]) * 1e6)), Math.sign(r), s);
  }
});
