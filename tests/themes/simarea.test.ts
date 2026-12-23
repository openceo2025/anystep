/* 面積比・体積比：答えを、別の方法で確かめる。
 *   平面 …… 点の座標を決めて、多角形の面積の公式（座標から計算）で面積を出し、くらべる
 *   立体 …… 円錐・円柱などの体積の公式で、じっさいの大きさを計算して、くらべる
 * どちらも、教材が使う「2乗の比・3乗の比」は使わない。 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lintVals } from '../../src/kit/lint.ts';
import { nodesStr, vals, type Vals } from '../../src/kit/vals.ts';
import { theme } from '../../src/steps/simarea/theme.ts';
import { checkTheme, mathIn, problems, solveOf, throwsUser } from '../theme-kit.ts';

checkTheme(theme);

type P = [number, number];
const area = (...p: P[]): number => Math.abs(p.reduce((s, [x, y], i) => s + x * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * y, 0)) / 2;
const on = (a: P, b: P, m: number, n: number): P => [a[0] + ((b[0] - a[0]) * m) / (m + n), a[1] + ((b[1] - a[1]) * m) / (m + n)];
/** 2直線の交点 */
function cross(a: P, b: P, c: P, d: P): P {
  const D = (b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0]),
    t = ((c[0] - a[0]) * (d[1] - c[1]) - (c[1] - a[1]) * (d[0] - c[0])) / D;
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}
const A: P = [1.7, 7],
  B: P = [0, 0],
  C: P = [9, 0.8];

/** 記法の数を、ふつうの数にする（単位・ことばは、とる。π は、かけ算にする） */
function num(s: string): number {
  const t = s
    .replace(/'[^']*'(\^\d)?/g, '')
    .replace(/"[^"]*"/g, '')
    .replace(/△[A-Z]+/g, '')
    .replace(/杯|円|分/g, '')
    .replace(/(\d)π/g, '$1*Math.PI')
    .replace(/π/g, 'Math.PI')
    .replace(/(\d)√\{?(\d+)\}?/g, '$1*Math.sqrt($2)')
    .replace(/√\{?(\d+)\}?/g, 'Math.sqrt($1)')
    .replace(/\[([^\]/]+)\/([^\]]+)\]/g, '(($1)/($2))')
    .replace(/−/g, '-');
  return Number(new Function(`return ${t}`)());
}
const f = (v: Vals, i: number): number => num(nodesStr(v.f[i]));
/** 答えの中の、i 番目の式を、数の列（比なら2つ以上）にする */
const nums = (s: string, i = 0): number[] => mathIn(s)[i].split(':').map(num);
function sameRatio(got: number[], want: number[], m: string): void {
  assert.equal(got.length, want.length, m);
  got.forEach((x, i) => assert.ok(Math.abs(x / got[0] - want[i] / want[0]) < 1e-9 * Math.max(1, want[i] / want[0]), `${m}：${got.join(':')} と ${want.join(':')}`));
}
function near(got: number, want: number, m: string): void {
  assert.ok(Math.abs(got - want) < 1e-7 * Math.max(1, Math.abs(want)), `${m}：${got}（別の計算では ${want}）`);
}

/** 円錐・円柱・球・立方体・四角錐の、長さ k 倍のときの体積と表面積（公式から） */
const solid = (s: string, k: number): { V: number; S: number } => {
  const r = 3 * k,
    h = 4 * k;
  if (s === 'cube') return { V: r ** 3, S: 6 * r * r };
  if (s === 'ball') return { V: (4 / 3) * Math.PI * r ** 3, S: 4 * Math.PI * r * r };
  if (s === 'cyl') return { V: Math.PI * r * r * h, S: 2 * Math.PI * r * (r + h) };
  if (s === 'cone') return { V: (Math.PI * r * r * h) / 3, S: Math.PI * r * (r + Math.hypot(r, h)) };
  return { V: ((2 * r) ** 2 * h) / 3, S: (2 * r) ** 2 + 4 * r * Math.hypot(r, h) };
};
/** 正多角形・円などの、長さ k 倍のときの面積 */
const flat = (s: string, k: number): number => {
  if (s === 'circ') return Math.PI * (2 * k) ** 2;
  if (s === 'rect') return 5 * k * 3 * k;
  if (s === 'tri') return area([0, 0], [4 * k, 0], [k, 3 * k]);
  return area(...Array.from({ length: 5 }, (_, i): P => [k * Math.cos((2 * Math.PI * i) / 5), k * Math.sin((2 * Math.PI * i) / 5)]));
};
/** 円錐の体積（頂点からの深さ d のところまで。もとの深さ D、半径 5） */
const coneTo = (d: number, D: number): number => (Math.PI * ((5 * d) / D) ** 2 * d) / 3;

/** DE // BC で切る点 D、E。長さの比のあたえ方（AD:DB、AD:AB、DE:BC）ごとに、座標で置く */
function cutDE(v: Vals, m: string, note: string): { D: P; E: P } {
  const [x, y] = [f(v, 0), f(v, 1)],
    k = m === 'db' ? x / (x + y) : x / y,
    D = on(A, B, k, 1 - k),
    E = on(A, C, k, 1 - k),
    len = (p: P, q: P): number => Math.hypot(p[0] - q[0], p[1] - q[1]);
  /* 問題の文にある比が、置いた点でも本当に成り立っているか */
  const [p, q] = m === 'db' ? [len(A, D), len(D, B)] : m === 'ab' ? [len(A, D), len(A, B)] : [len(D, E), len(B, C)];
  near(p / q, x / y, note);
  return { D, E };
}

const CHECK: Record<string, (v: Vals, ans: string, m: string) => void> = {
  area(v, s, m) {
    const [p, q] = [flat(v.o[0], f(v, 0)), flat(v.o[0], f(v, 1))];
    near(nums(s)[0], v.o[1] === 'p' ? (f(v, 2) * q) / p : (f(v, 2) * p) / q, m);
  },
  side(v, s, m) {
    sameRatio(nums(s, 0), [f(v, 0), f(v, 1)], m);
    sameRatio(nums(s, 1), [flat(v.o[0], f(v, 0)), flat(v.o[0], f(v, 1))], m);
  },
  rev(v, s, m) {
    const [x, y] = nums(s);
    sameRatio([flat(v.o[0], x), flat(v.o[0], y)], [f(v, 0), f(v, 1)], m);
  },
  revlen(v, s, m) {
    const l = nums(s)[0];
    sameRatio([flat('tri', f(v, 2)), flat('tri', l)], [f(v, 0), f(v, 1)], m);
  },
  cut(v, s, m) {
    const { D, E } = cutDE(v, v.o[0], m);
    sameRatio(nums(`$${mathIn(s)[0].replace(/^.*=/, '')}$`), [area(A, D, E), area(D, B, C, E)], m);
  },
  cutv(v, s, m) {
    const { D, E } = cutDE(v, v.o[2], m),
      S: Record<string, number> = { ade: area(A, D, E), dbce: area(D, B, C, E), abc: area(A, B, C) };
    near(nums(s)[0], (f(v, 2) * S[v.o[1]]) / S[v.o[0]], m);
  },
  strip(v, s, m) {
    const [a, b, c] = [f(v, 0), f(v, 1), f(v, 2)],
      D = on(A, B, a, b + c),
      E = on(A, C, a, b + c),
      F = on(A, B, a + b, c),
      G = on(A, C, a + b, c);
    sameRatio(nums(s), [area(A, D, E), area(D, F, G, E), area(F, B, C, G)], m);
  },
  perp(v, s, m) {
    const p: P = [f(v, 0), 0],
      q: P = [0, f(v, 1)],
      t = p[0] ** 2 / (p[0] ** 2 + q[1] ** 2),
      H: P = [p[0] * (1 - t), q[1] * t];
    sameRatio(nums(`$${mathIn(s)[0].replace(/^.*=/, '')}$`), [area([0, 0], p, H), area([0, 0], q, H)], m);
  },
  frac(v, s, m) {
    const n = f(v, 0);
    let ts: P[][] = [[A, B, C]];
    for (let i = 0; i < n; i++)
      ts = ts.flatMap(([a, b, c]) => {
        const [x, y, z] = [on(a, b, 1, 1), on(b, c, 1, 1), on(c, a, 1, 1)];
        return [[a, x, z], [x, b, y], [z, y, c]];
      });
    near(nums(s, 0)[0], ts.reduce((x, t) => x + area(...t), 0) / area(A, B, C), m);
    near(nums(s, 1)[0], ts.length, m);
  },
  bd(v, s, m) {
    const D = on(B, C, f(v, 0), f(v, 1)),
      S: Record<string, number> = { abd: area(A, B, D), adc: area(A, D, C), abc: area(A, B, C) };
    near(nums(s)[0], (f(v, 2) * S[v.o[1]]) / S[v.o[0]], m);
  },
  bc3(v, s, m) {
    const [a, b, c] = [f(v, 0), f(v, 1), f(v, 2)],
      D = on(B, C, a, b + c),
      E = on(B, C, a + b, c),
      S: Record<string, number> = { ade: area(A, D, E), abd: area(A, B, D), aec: area(A, E, C), abe: area(A, B, E), adc: area(A, D, C) };
    near(nums(s)[0], (f(v, 3) * S[v.o[0]]) / area(A, B, C), m);
  },
  bdinv(v, s, m) {
    const all = mathIn(s),
      l = num(all[all.length - 1].replace(/^.*=/, ''));
    const D = on(B, C, l, f(v, 2) - l);
    sameRatio([area(A, B, D), area(A, D, C)], [f(v, 0), f(v, 1)], m);
  },
  base(v, s, m) {
    const D = on(B, C, f(v, 0), f(v, 1)),
      E = on(A, D, f(v, 2), f(v, 3)),
      S: Record<string, number> = { abe: area(A, B, E), bde: area(B, D, E), ace: area(A, C, E), dce: area(D, C, E), bce: area(B, C, E) };
    near(nums(s)[0], (S[v.o[0]] / area(A, B, C)) * (v.f[4].length ? f(v, 4) : 1), m);
  },
  two(v, s, m) {
    const D = on(A, B, f(v, 0), f(v, 1)),
      E = on(A, C, f(v, 2), f(v, 3)),
      k = (v.o[0] === 'ade' ? area(A, D, E) : area(D, B, C, E)) / area(A, B, C);
    near(nums(s)[0], k * (v.f[4].length ? f(v, 4) : 1), m);
  },
  trap(v, s, m) {
    const t = trapS(f(v, 0), f(v, 1));
    sameRatio(nums(s), [t.oad, t.oab, t.obc, t.ocd], m);
  },
  trapv(v, s, m) {
    const t = trapS(f(v, 0), f(v, 1));
    near(nums(s)[0], (f(v, 2) * t[v.o[1]]) / t[v.o[0]], m);
  },
  para(v, s, m) {
    const [a, b, c, d] = PARA,
      E = on(b, c, f(v, 0), f(v, 1)),
      F = cross(a, E, b, d),
      S: Record<string, number> = { bef: area(b, E, F), abf: area(a, b, F), afd: area(a, F, d), fecd: area(F, E, c, d), abe: area(a, b, E) };
    near(nums(s)[0], (S[v.o[0]] / area(a, b, c, d)) * (v.f[2].length ? f(v, 2) : 1), m);
  },
  paraf(v, s, m) {
    const [a, b, c, d] = PARA,
      E = on(b, c, f(v, 0), f(v, 1)),
      F = on(c, d, f(v, 2), f(v, 3));
    near(nums(s)[0], (area(a, E, F) / area(a, b, c, d)) * (v.f[4].length ? f(v, 4) : 1), m);
  },
  sol(v, s, m) {
    const [p, q] = [solid(v.o[0], f(v, 0)), solid(v.o[0], f(v, 1))];
    sameRatio(nums(s, 0), [p.S, q.S], m);
    sameRatio(nums(s, 1), [p.V, q.V], m);
  },
  vol(v, s, m) {
    const k = v.o[2] === 'vol' ? 'V' : 'S',
      [p, q] = [solid(v.o[0], f(v, 0))[k], solid(v.o[0], f(v, 1))[k]];
    near(nums(s)[0], v.o[1] === 'p' ? (f(v, 2) * q) / p : (f(v, 2) * p) / q, m);
  },
  vrev(v, s, m) {
    const [x, y] = nums(s, 0),
      [p, q] = [solid(v.o[0], x), solid(v.o[0], y)],
      vo = v.o[1] === 'vol';
    sameRatio(vo ? [p.V, q.V] : [p.S, q.S], [f(v, 0), f(v, 1)], m);
    sameRatio(nums(s, 1), vo ? [p.S, q.S] : [p.V, q.V], m);
  },
  vlen(v, s, m) {
    /* P の高さが l、Q の高さが x の相似な立体を作って、体積（表面積）の比が問題の比になるか */
    const l = f(v, 2),
      x = nums(s)[0],
      k = v.o[1] === 'vol' ? 'V' : 'S';
    sameRatio([solid(v.o[0], l / 4)[k], solid(v.o[0], x / 4)[k]], [f(v, 0), f(v, 1)], m);
  },
  simq(v, s, m) {
    const same = Math.abs(f(v, 1) / f(v, 0) - f(v, 3) / f(v, 2)) < 1e-9;
    assert.equal(/相似といえる/.test(s), same, m);
    if (same) sameRatio(nums(s), [f(v, 0), f(v, 2)], m);
  },
  cone(v, s, m) {
    const [a, b] = [f(v, 0), f(v, 1)],
      up = coneTo(a, a + b),
      all = coneTo(a + b, a + b);
    /* 側面積は、半径と母線から π×半径×母線 で計算する */
    const R = (t: number): number => (5 * t) / (a + b),
      side = (t: number): number => Math.PI * R(t) * Math.hypot(R(t), t);
    sameRatio(nums(s), v.o[1] === 'vol' ? [up, all - up] : [side(a), side(a + b) - side(a)], m);
  },
  conev(v, s, m) {
    const [a, b] = [f(v, 0), f(v, 1)],
      top = coneTo(a, a + b),
      all = coneTo(a + b, a + b),
      S: Record<string, number> = { top, all, bot: all - top };
    near(nums(s)[0], (f(v, 2) * S[v.o[2]]) / S[v.o[1]], m);
  },
  cone3(v, s, m) {
    const [a, b, c] = [f(v, 0), f(v, 1), f(v, 2)],
      T = a + b + c,
      [x, y, z] = [coneTo(a, T), coneTo(a + b, T), coneTo(T, T)];
    sameRatio(nums(s), [x, y - x, z - y], m);
  },
  wat(v, s, m) {
    const full = (f(v, 1) * coneTo(f(v, 0), f(v, 0))) / coneTo(f(v, 2), f(v, 0));
    near(nums(s)[0], v.o[1] === 'rest' ? full - f(v, 1) : full, m);
  },
  watr(v, s, m) {
    near(nums(s)[0], (f(v, 1) * coneTo(f(v, 2), f(v, 0))) / coneTo(f(v, 0), f(v, 0)), m);
  },
  shop(v, s, m) {
    const g = (d: number): number => (v.o[0] === 'pizza' ? flat('circ', d) : solid(v.o[0] === 'melon' ? 'ball' : 'cyl', d).V),
      [x, y] = [f(v, 1) / g(f(v, 0)), f(v, 3) / g(f(v, 2))];
    assert.equal(s.slice(0, 1), Math.abs(x - y) < 1e-9 * x ? 'ど' : x < y ? '小' : '大', m);
  },
  use(v, s, m) {
    const k = v.o[0] === 'water' || v.o[0] === 'mass' ? 'V' : 'S';
    near(nums(s)[0], (f(v, 2) * solid('cone', f(v, 1))[k]) / solid('cone', f(v, 0))[k], m);
  },
  cup(v, s, m) {
    const n = solid('ball', f(v, 1)).V / solid('ball', f(v, 0)).V,
      whole = Math.abs(n - Math.round(n)) < 1e-9;
    near(nums(s)[0], whole ? n : v.o[0] === 'cup' ? Math.ceil(n) : v.o[0] === 'melt' ? Math.floor(n) : n, m);
  },
  box(v, s, m) {
    const g = (d: number): number => (f(v, 0) / d) ** 3 * solid('ball', d).V;
    near(g(f(v, 1)), g(f(v, 2)), m);
    assert.match(s, /同じ/, m);
  },
  map(v, s, m) {
    /* 1cm × 面積cm の長方形の土地とみて、実際の辺を m で出す */
    const n = f(v, 0) / 100;
    near(nums(s)[0], n * (f(v, 1) * n), m);
  },
};
/** 上底 a、下底 b の台形の、対角線でできる4つの三角形 */
function trapS(a: number, b: number): Record<string, number> {
  const [p, q, r, s]: P[] = [[1, 4], [0, 0], [b, 0], [1 + a, 4]],
    O = cross(p, r, q, s);
  return { oad: area(O, p, s), oab: area(O, p, q), obc: area(O, q, r), ocd: area(O, r, s), all: area(p, q, r, s) };
}
const PARA: P[] = [[1, 5], [0, 0], [7, 0], [8, 5]];

test('simarea：どのレベルの答えも、座標や体積の公式で計算した大きさと合う', () => {
  const seen = new Set<string>();
  for (const lv of [1, 2, 3, 4])
    for (const { v, sol, code } of problems(theme, lv, 200)) {
      seen.add(v.k);
      CHECK[v.k](v, sol.answer, `?q=${code}「${sol.answer}」`);
    }
  /* どの型も、出題のどこかに出てくる */
  assert.deepEqual(theme.kinds.map((k) => k.k).filter((k) => !seen.has(k)), []);
});

test('simarea：入力の例の答えも、別の計算と合う', () => {
  for (const k of theme.kinds) for (const v of k.ex) CHECK[k.k](v, theme.solve(theme.read(v)).answer, JSON.stringify(v));
});

test('simarea：小数・分数・π の入力も、別の計算と合う', () => {
  for (const v of [
    vals('area', ['1.5', '[5/2]', '9π'], ['circ', 'p']),
    vals('rev', ['8', '3'], ['tri']),
    vals('rev', ['3π', '12π'], ['circ']),
    vals('revlen', ['2', '3', '6']),
    vals('cutv', ['1.2', '0.8', 10], ['dbce', 'ade', 'db']),
    vals('cutv', [6, 9, 40], ['dbce', 'ade', 'bc']),
    vals('cutv', ['2.5', 4, '12.5'], ['ade', 'abc', 'ab']),
    vals('cut', [10, 15], ['bc']),
    vals('cone', [2, 3], ['quad', 'side']),
    vals('vlen', [5, 10, 6], ['cyl', 'surf']),
    vals('vlen', ['[1/8]', 1, '2.5'], ['pyr', 'vol']),
    vals('bd', ['[1/2]', '[1/3]', 10], ['adc', 'abd']),
    vals('two', [2, 1, 2, 1, ''], ['ade']),
    vals('para', [3, 2, 50], ['afd']),
    vals('paraf', [2, 3, 4, 1, ''], []),
    vals('vol', [5, 2, '250π'], ['cyl', 'p', 'vol']),
    vals('vrev', [2, 3], ['cone', 'surf']),
    vals('conev', [3, 1, '37'], ['tri', 'bot', 'top']),
    vals('wat', [10, 5, 4], ['ml', 'all']),
    vals('cup', [6, 9], ['melt']),
    vals('cup', [6, 9], ['dice']),
  ])
    CHECK[v.k](v, theme.solve(theme.read(v)).answer, JSON.stringify(v));
});

test('simarea：教科書によく出る答え', () => {
  const ans = (k: string, x: (string | number)[], o: string[] = []): string => solveOf(theme, k, x, o).answer;
  assert.match(ans('cut', [1, 1], ['db']), /1:3/);
  assert.match(ans('strip', [1, 1, 1]), /1:3:5/);
  assert.match(ans('cone', [1, 1], ['cone', 'vol']), /1:7/);
  assert.match(ans('cone', [1, 1], ['cone', 'side']), /1:3/);
  assert.match(ans('cut', [2, 3], ['bc']), /4:5/);
  assert.match(ans('cut', [2, 3], ['ab']), /4:5/);
  assert.match(ans('vlen', [16, 54, 6], ['cyl', 'vol']), /^\$9'cm'\$/);
  assert.match(ans('cone3', [1, 1, 1], ['cone']), /1:7:19/);
  assert.match(ans('trap', [1, 2]), /1:2:4:2/);
  assert.match(ans('para', [1, 1, ''], ['bef']), /\[1\/12\]/);
  assert.match(ans('paraf', [1, 1, 1, 1, '']), /\[3\/8\]/);
  assert.match(ans('wat', [12, 20, 6], ['cm3', 'rest']), /140/);
});

test('simarea：問いは、答えとまちがいが別のもので、大事な手には必ずある', () => {
  for (const lv of [1, 2, 3, 4])
    for (const { sol, code } of problems(theme, lv, 40, 'quiz')) {
      let n = 0;
      for (const s of sol.G)
        for (const q of s.quiz ?? []) {
          n++;
          const all = [q.ok, ...q.ng.map((x) => x.a)];
          assert.equal(new Set(all).size, all.length, `?q=${code}：${q.q}`);
          for (const x of q.ng) assert.ok(x.why.length > 5, `?q=${code}：${q.q}`);
        }
      assert.ok(n >= 1, `?q=${code}`);
    }
});

test('simarea：比の問いの選択肢は、答えと同じ数だけならぶ。面積の問いに、だれもえらばない数が出ない', () => {
  for (const lv of [1, 2, 3, 4])
    for (const { sol, code } of problems(theme, lv, 120, 'ng'))
      for (const g of sol.G)
        for (const q of g.quiz ?? []) {
          const n = (t: string): number => t.split(':').length;
          if (/^\$[\d.:]+\$$/.test(q.ok) && n(q.ok) > 1) for (const x of q.ng) assert.equal(n(x.a), n(q.ok), `?q=${code}：${q.q} ${x.a}`);
          /* 「△ABC の何倍？」の選択肢に、約分すると 1 になる分数（2/2 など）が出ない */
          for (const x of q.ng) assert.ok(!/\[(\d+)\/\1\]/.test(x.a), `?q=${code}：${q.q} ${x.a}`);
        }
});

test('simarea：解けない入力は、画面に出せる文で断る', () => {
  throwsUser(theme, 'area', ['0', '3', '12'], ['tri', 'p']);
  throwsUser(theme, 'area', ['4', '4', '12'], ['tri', 'p'], '合同');
  throwsUser(theme, 'area', ['2', '', '12'], ['tri', 'p']);
  throwsUser(theme, 'rev', ['4π', '9'], ['circ'], 'π');
  throwsUser(theme, 'vrev', ['2', '3'], ['ball', 'vol'], '3乗する前の数');
  throwsUser(theme, 'cutv', ['1', '2', '5'], ['ade', 'ade', 'db']);
  throwsUser(theme, 'cut', ['3', '2'], ['bc'], 'BC より短く');
  throwsUser(theme, 'cut', ['3', '3'], ['ab'], 'AB より短く');
  throwsUser(theme, 'vlen', ['2', '3', '5'], ['cyl', 'vol'], '3乗する前の数');
  throwsUser(theme, 'vlen', ['8', '8', '5'], ['cyl', 'vol'], '合同');
  throwsUser(theme, 'bd', ['1', '2', '5'], ['abc', 'abc']);
  throwsUser(theme, 'wat', ['12', '20', '12'], ['cm3', 'rest']);
  throwsUser(theme, 'shop', ['30', '1200', '20', '2400'], ['pizza'], '大きい数');
  throwsUser(theme, 'use', ['10', '10', '5'], ['mass'], '同じ');
  throwsUser(theme, 'box', ['12', '5', '4'], [], 'ぴったり');
  throwsUser(theme, 'frac', ['0']);
  throwsUser(theme, 'frac', ['6']);
});

test('simarea：大きい数・小数の入力でも、画面がくずれない', () => {
  for (const v of [vals('area', [7, 8, '[35/2]'], ['pent', 'q']), vals('strip', [2, 3, 4]), vals('map', [50000, '2.5']), vals('shop', [18, 980, 24, 1550], ['pizza']), vals('paraf', [3, 4, 2, 5, 90])]) assert.deepEqual(lintVals(theme, v).problems, [], JSON.stringify(v));
});

test('simarea：まとめの1項目に、つまみの図と動く図の両方を入れない（動く図のボタンが、押しても動かなくなる）', () => {
  for (const p of theme.points) assert.ok(!(p.lab && p.play), p.title);
});
