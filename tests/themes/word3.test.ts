/* 二次方程式の文章題：答えを、二次方程式を使わずに確かめる。
 *   ・答えの数を、問題の文のとおりに JavaScript で計算しなおして、合うかを見る（エンジンの方程式や計算は使わない）
 *   ・答えの数が足りない（2つとも合うのに1つしか答えない）・多すぎることも、数をこまかくためして見つける */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { KitSolution } from '../../src/kit/theme.ts';
import { nodesStr, vals, type Vals } from '../../src/kit/vals.ts';
import { theme } from '../../src/steps/word3/theme.ts';
import { checkTheme, problems, solveOf, throwsUser } from '../theme-kit.ts';

checkTheme(theme);

/* ---- 記法 → ただの数 ---- */

/** 「12」「−3」「7/2」「[5/2]」「2√3」「5+√7」「[3+√5/2]」などを、JavaScript の数にする */
function toNum(mx: string): number {
  let s = mx.replace(/−/g, '-').replace(/'[^']*'(\^\d)?|"[^"]*"/g, '').replace(/\s/g, '');
  for (let k = 0; k < 5; k++) s = s.replace(/√\{([^{}]*)\}/g, 'R($1)').replace(/√(\d+)/g, 'R($1)').replace(/\[([^[\]/]*)\/([^[\]/]*)\]/g, '(($1)/($2))');
  s = s.replace(/(\d|\))(?=R|\()/g, '$1*').replace(/R\*?\(/g, 'Math.sqrt(');
  assert.match(s, /^[-+*/().\dMathsqr]+$/, `数として読めない：${mx}`);
  return Number(new Function(`return (${s})`)());
}
/** 答えの文の中の、式（$…$）の数。「（およそ …）」と「（n=8）」はのぞく。座標は x と y の2つにする */
function numsOf(ans: string): number[] {
  const t = ans.replace(/（[^）]*）/g, '');
  return [...t.matchAll(/\$([^$]*)\$/g)].flatMap((m) => {
    const e = m[1].replace(/^[a-zA-Z]=/, '');
    const p = /^P\((.*),\s*(.*)\)$/.exec(e);
    return p ? [toNum(p[1]), toNum(p[2])] : [toNum(e)];
  });
}
const inputs = (v: Vals): number[] => v.f.map((f) => (f.length ? toNum(nodesStr(f)) : NaN));
const same = (a: number, b: number): boolean => Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(a), Math.abs(b));
const int = (v: number): boolean => same(v, Math.round(v));
const isNone = (s: KitSolution): boolean => /合うかまで/.test(s.doneGoal ?? '');
/** f(x) が 0 になる x を、a〜b の間でぜんぶさがす（細かく区切って、符号の変わる所を二分法で。ちょうど 0 にふれるだけの所も見る） */
function zeros(f: (x: number) => number, a: number, b: number): number[] {
  const n = 4000,
    out: number[] = [];
  const add = (x: number): void => {
    if (!out.some((y) => Math.abs(y - x) < 1e-5 * Math.max(1, Math.abs(x)))) out.push(x);
  };
  const h = (b - a) / n,
    scale = Math.max(...Array.from({ length: 41 }, (_, i) => Math.abs(f(a + ((b - a) * i) / 40))), 1);
  let p = f(a);
  for (let i = 0; i < n; i++) {
    let l = a + h * i,
      r = l + h;
    const q = f(r);
    if (p * q < 0) {
      for (let k = 0; k < 60; k++) {
        const m = (l + r) / 2;
        if (f(m) * f(l) <= 0) r = m;
        else l = m;
      }
      add((l + r) / 2);
    } else {
      if (Math.abs(p) < 1e-10 * scale) add(l);
      if (Math.abs(q) < 1e-10 * scale) add(r);
      /* 山や谷のてっぺんが、ちょうど 0 になる所 */
      const mid = f(l - h);
      if (i > 0 && Math.abs(p) <= Math.abs(mid) && Math.abs(p) <= Math.abs(q)) {
        let lo = l - h,
          hi = r;
        for (let k = 0; k < 80; k++) {
          const m1 = lo + (hi - lo) / 3,
            m2 = hi - (hi - lo) / 3;
          if (Math.abs(f(m1)) < Math.abs(f(m2))) hi = m2;
          else lo = m1;
        }
        if (Math.abs(f((lo + hi) / 2)) < 1e-9 * scale) add((lo + hi) / 2);
      }
    }
    p = q;
  }
  return out.sort((x, y) => x - y);
}
const range = (a: number, b: number): number[] => Array.from({ length: b - a + 1 }, (_, i) => a + i);

/* ---- 型ごとに「問題の文に合う数」を、全部さがす ---- */

const E = 1e-9;
/** 答えの文に出てくるはずの数。答えが無い問題なら [] */
type Want = (f: number[], o: string[]) => number[];
const sumSq = (a: number[]): number => a.reduce((s, x) => s + x * x, 0);
const sum = (a: number[]): number => a.reduce((s, x) => s + x, 0);
const WANT: Record<string, Want> = {
  cons: ([N], [sort, cond]) => {
    const d = sort === 'even' || sort === 'odd' ? 2 : 1,
      lo = sort === 'int' ? -1100 : 1;
    return range(lo, 1100)
      .filter((x) => (sort === 'even' ? x % 2 === 0 : sort === 'odd' ? x % 2 === 1 : true))
      .filter((x) => (cond === 'sq' ? x * x + (x + d) ** 2 === N : cond === 'mul' ? x * (x + d) === N : x * (x + d) - (2 * x + d) === N))
      .flatMap((x) => [x, x + d]);
  },
  cons3: ([N], [sort, cond]) =>
    range(sort === 'int' ? -1100 : 1, 1100)
      .map((x) => [x, x + 1, x + 2])
      .filter((a) => (cond === 'sq' ? sumSq(a) === N : cond === 'ends' ? a[0] * a[2] === N : cond === 'low' ? a[0] * a[1] - sum(a) === N : a[0] ** 2 + a[1] ** 2 === a[2] ** 2))
      .flat(),
  sqk: ([m, k], [sort, dir]) => zeros((x) => x * x - m * x - (dir === 'more' ? k : -k), sort === 'pos' || sort === 'nat' ? 0.0001 : -200, 200).filter((x) => sort === 'any' || sort === 'pos' || int(x)),
  two: ([L, S], [w]) => zeros((x) => x * x + (L - x) ** 2 - S, 1e-6, L - 1e-6).filter((x) => w !== 'short' || x < L / 2 - 1e-6),
  miss: ([m, k], [sort, dir]) => zeros((x) => x * x - m * x - (dir === 'small' ? k : -k), sort === 'int' ? -2000 : 0.0001, 2000).filter((x) => sort === 'pos' || int(x)),
  num: ([a, N], [sort, op]) => zeros((x) => (x + (op === 'add' ? a : -a)) ** 2 - N, sort === 'pos' ? 1e-6 : -500, sort === 'neg' ? -1e-6 : 500),
  sp: ([a, N], [sort, how]) => {
    const f = (x: number): number => (how === 'sum' ? x * (a - x) : x * (x + a)) - N;
    return zeros(f, sort === 'nat' ? 0.5 : -500, 500).filter((x) => sort === 'any' || int(x));
  },
  cal: ([N], [w]) => {
    const d = { under: 7, right: 1, rdown: 8, ldown: 6 }[w]!;
    return range(1, 31 - d).filter((x) => x * (x + d) === N);
  },
  /* 道の面積は、よこの道＋たての道−交わり で数える */
  road: ([a, b, S], [p, q, know]) => {
    const [m, n] = [Number(p), Number(q)];
    return zeros((x) => m * x * b + n * x * a - m * n * x * x - (know === 'way' ? S : a * b - S), 1e-6, Math.min(a / m, b / n) - 1e-6);
  },
  frame: ([a, b, S]) => zeros((x) => 2 * x * (a + b) + 4 * x * x - (S - a * b), 1e-6, 500),
  rect: ([L, S], [w]) => zeros((x) => x * (L / 2 - x) - S, 1e-6, L / 2 - 1e-6).filter((x) => w !== 'long' || x < L / 4 - E),
  diff: ([d, S], [w]) => zeros((x) => x * (w === 'more' ? x + d : x - d) - S, w === 'more' ? 1e-6 : d + 1e-6, 1500),
  str: ([a, b, S], [s, t, u]) => {
    const [p, q] = [s === 'less' ? -a : a, t === 'less' ? -b : b];
    return zeros((x) => (x + p) * (x + q) - (u === 'times' ? S * x * x : S), Math.max(0, -p, -q) + 1e-6, 800);
  },
  box: ([d, h, V]) => zeros((x) => h * (x - 2 * h) * (x + d - 2 * h) - V, 2 * h + 1e-6, 1500),
  cut: ([a, b, S]) => zeros((x) => (a - 2 * x) * (b - 2 * x) - S, 1e-6, Math.min(a, b) / 2 - 1e-6),
  /* 座標で、三角形 PBQ の面積を出す。B(0, 0)、P(0, a − v1x)、Q(v2x, 0) */
  dot: ([a, b, v1, v2, S]) => zeros((x) => Math.abs((a - v1 * x) * (v2 * x)) / 2 - S, 1e-9, Math.min(a / v1, b / v2)),
  tri: ([a, v, S], [w]) => zeros((x) => (w === 'tri' ? (v * x) ** 2 / 2 : ((v * x + a) * (a - v * x)) / 2) - S, 1e-9, a / v),
  line: ([m, n, S], [w]) => zeros((x) => (x * (m * x + n)) / (w === 'tri' ? 2 : 1) - S, 1e-9, m < 0 ? -n / m - 1e-9 : 2000),
  ud: ([p, w], [way, say]) => zeros((x) => p * (1 + x / (way === 'pct' ? 100 : 10)) * (1 - x / (way === 'pct' ? 100 : 10)) - (say === 'to' ? w : p - w), 1e-6, way === 'pct' ? 100 : 10),
  rep: ([p, q], [way]) => zeros((x) => p * (1 + ((way === 'down' ? -1 : 1) * x) / 100) ** 2 - q, 1e-6, way === 'down' ? 100 : 2000),
  /* 答えは、値段（回数ではない） */
  up: ([p, n, a, b, S], [dir]) => {
    const s = dir === 'up' ? 1 : -1;
    return range(1, 3000)
      .filter((x) => p + s * a * x > 0 && n - s * b * x > 0 && (p + s * a * x) * (n - s * b * x) === S)
      .map((x) => p + s * a * x);
  },
  thr: ([v, h], [w]) => zeros((t) => v * t - 5 * t * t - (w === 'ground' ? 0 : h), 1e-6, v / 5 + 1),
  /* 1つずつ数える：となりどうしでない2点の組・ちがう2点の組 */
  dia: ([N]) => range(3, 60).filter((n) => range(0, n - 1).reduce((s, i) => s + range(i + 1, n - 1).filter((j) => j - i !== 1 && j - i !== n - 1).length, 0) === N),
  mat: ([N], [w]) =>
    range(2, 1100).filter((n) => {
      let c = 0;
      for (let i = 1; i < n; i++) c += i;
      return (w === 'one' || w === 'hand' ? c : 2 * c) === N;
    }),
  pat: ([N], [sh]) =>
    range(1, 1500).filter((n) => {
      if (sh === 'sum' || sh === 'tri') {
        let c = 0;
        for (let i = 1; i <= n; i++) c += i;
        return c === N;
      }
      return sh === 'rect' ? n * (n + 1) === N : (n + 2) ** 2 - 4 === N;
    }),
};
/** 答えの文から取り出した数を、WANT とくらべる形にする */
const KAN = '〇一二三四五六七八九';
function kanNum(s: string): number {
  const m = /^(?:([二三四五六七八九]?)(十))?([一二三四五六七八九]?)角形/.exec(s);
  assert.ok(m, `何角形かを読めない：${s}`);
  return (m[2] ? (m[1] ? KAN.indexOf(m[1]) : 1) * 10 : 0) + (m[3] ? KAN.indexOf(m[3]) : 0);
}

function check(v: Vals, s: KitSolution): void {
  const at = `${v.k} ${v.f.map((f) => nodesStr(f)).join(' / ')} ${v.o.join(',')}：${s.answer}`;
  const f = inputs(v),
    want = WANT[v.k]?.(f, v.o);
  assert.ok(want, `確かめ方が無い：${v.k}`);
  if (isNone(s)) return assert.deepEqual(want, [], `答えがあるのに「無い」と言っている：${at}`);
  let got = v.k === 'dia' ? [kanNum(s.answer)] : numsOf(s.answer);
  if (s.answer.startsWith('どちらも')) got = [got[0], got[0]]; // 正方形：たてもよこも同じ
  /* たてとよこを答える型・座標を答える型は、もう一方の数が正しいことを見て、たて（x 座標）だけにする */
  if (v.k === 'rect' || v.k === 'diff') {
    assert.ok(got.length % 2 === 0, at);
    got.forEach((x, i) => i % 2 === 0 && assert.ok(same(x * got[i + 1], f[1]), at));
    got = got.filter((_, i) => i % 2 === 0);
    if (v.k === 'rect' && v.o[0] === 'any' && want.length === 2 && got.length === 1) got = [got[0], f[0] / 2 - got[0]];
  }
  if (v.k === 'line') {
    got.forEach((x, i) => i % 2 === 0 && assert.ok(same(f[0] * x + f[1], got[i + 1]), at));
    got = got.filter((_, i) => i % 2 === 0);
  }
  if (v.k === 'sp' && v.o[1] === 'dif') {
    /* 小さいほう x と、大きいほう x＋差。組にして見る */
    assert.ok(got.length % 2 === 0, at);
    got.forEach((x, i) => i % 2 === 0 && assert.ok(same(Math.abs(got[i + 1] - x), f[0]), at));
    got = got.filter((_, i) => i % 2 === 0).map((x, i) => Math.min(x, got[2 * i + 1]));
  }
  const u = (a: number[]): number[] => a.filter((x, i) => a.findIndex((y) => same(x, y)) === i).sort((a, b) => a - b);
  const [g, w] = [u(got), u(want)];
  assert.ok(g.length === w.length && g.every((x, i) => Math.abs(x - w[i]) < 1e-4 * Math.max(1, Math.abs(x))), `答えが合わない：${at}\n  出した答え ${g}\n  正しい答え ${w}`);
}

test('どの型にも、確かめ方がある', () => {
  assert.deepEqual(theme.kinds.map((k) => k.k).filter((k) => !WANT[k]), []);
});
test('例の答えが、問題の文に合う', () => {
  for (const k of theme.kinds) for (const v of k.ex) check(v, theme.solve(theme.read(v)));
});
for (const lv of [1, 2, 3, 4])
  test(`レベル${lv}：答えが、問題の文に合う`, () => {
    for (const { v, sol } of problems(theme, lv, 200) as Iterable<{ v: Vals; sol: KitSolution }>) check(v, sol);
  });

/* ---- 問題集にある、はんぱな数・√ の答え・答えの無い問題 ---- */

const TRY: [string, (string | number)[], string[]][] = [
  ['num', [3, 5], ['pos', 'add']],
  ['sqk', [1, 1], ['any', 'more']],
  ['sqk', [5, 0], ['pos', 'more']],
  ['sqk', [5, 0], ['any', 'less']],
  ['sqk', [2, 5], ['any', 'less']],
  ['sqk', [2, 1], ['any', 'less']],
  ['sqk', [2, 1], ['nat', 'more']],
  ['sqk', [1, 0.75], ['pos', 'more']],
  ['two', [10, 52], ['any']],
  ['two', [10, 50], ['any']],
  ['two', [10, 50], ['short']],
  ['two', [10, 60], ['short']],
  ['two', [10, 40], ['any']],
  ['two', [10, 100], ['any']],
  ['two', [10, 120], ['short']],
  ['two', [7.5, 31.25], ['short']],
  ['num', [4, 7], ['any', 'sub']],
  ['sp', [10, 20], ['any', 'sum']],
  ['sp', [6, 7], ['nat', 'sum']],
  ['sp', [3, 28], ['int', 'dif']],
  ['cons', [90], ['nat', 'sq']],
  ['cons', [0], ['int', 'mul']],
  ['cons3', [''], ['nat', 'py']],
  ['cons3', [''], ['int', 'py']],
  ['cal', [7], ['under']],
  ['cal', [100], ['right']],
  ['road', [10, 14, 100], ['1', '1', 'rest']],
  ['road', [12, 20, 135], ['2', '1', 'rest']],
  ['frame', [10, 16, 200], []],
  ['rect', [20, 25], ['any']],
  ['rect', [20, 22], ['any']],
  ['rect', [20, 30], ['any']],
  ['diff', [2, 10], ['more']],
  ['str', [2, 2, 5], ['less', 'more', 'cm']],
  ['str', [3, 4, 2], ['more', 'more', 'times']],
  ['box', [0, 5, 500], []],
  ['cut', [10, 12, 60], []],
  ['cut', [20, 20, 196], []],
  ['dot', [10, 10, 1, 1, 8], []],
  ['dot', [10, 10, 1, 1, 12.5], []],
  ['dot', [10, 10, 1, 1, 13], []],
  ['dot', [8, 6, 1, 1, 7], []],
  ['tri', [8, 1, 10], ['tri']],
  ['tri', [10, 1, 32], ['trap']],
  ['line', [-1, 8, 15], ['rect']],
  ['line', [-1, 8, 16], ['rect']],
  ['line', [-1, 8, 20], ['rect']],
  ['line', [0.5, 3, 20], ['rect']],
  ['line', [2, 4, 15], ['tri']],
  ['ud', [1000, 960], ['pct', 'to']],
  ['ud', [500, 455], ['pct', 'to']],
  ['ud', [2000, 80], ['wari', 'loss']],
  ['rep', [2000, 1280], ['down']],
  ['rep', [10000, 10404], ['bank']],
  ['rep', [1000, 1200], ['up']],
  ['up', [100, 200, 10, 10, 22500], ['up']],
  ['up', [100, 200, 10, 10, 30000], ['up']],
  ['up', [100, 200, 10, 10, 19000], ['up']],
  ['thr', [30, 40], ['high']],
  ['thr', [30, 45], ['high']],
  ['thr', [30, 50], ['high']],
  ['thr', [30, 20], ['high']],
  ['thr', [35, ''], ['ground']],
  ['dia', [10], []],
  ['dia', [2], []],
  ['dia', [170], []],
  ['mat', [28], ['hand']],
  ['mat', [30], ['one']],
  ['mat', [30], ['card']],
  ['mat', [1], ['one']],
  ['pat', [55], ['sum']],
  ['pat', [56], ['sum']],
  ['pat', [1], ['tri']],
  ['pat', [2], ['rect']],
  ['pat', [5], ['wrap']],
  ['pat', [100], ['wrap']],
];
test('問題集の型：答えが合う。答えの無い問題は「無い」と言える', () => {
  for (const [k, f, o] of TRY) check(vals(k, f, o), solveOf(theme, k, f, o));
});
test('教科書の有名な問題の答え', () => {
  const ans = (k: string, f: (string | number)[], o: string[] = []): number[] => numsOf(solveOf(theme, k, f, o).answer).sort((a, b) => a - b);
  assert.deepEqual(ans('ud', [1000, 960], ['pct', 'to']), [20]);
  assert.deepEqual(ans('pat', [55], ['sum']), [10]);
  assert.deepEqual(ans('thr', [40, 60], ['high']), [2, 6]);
  assert.deepEqual(ans('road', [20, 30, 504], ['1', '1', 'rest']), [2]);
  assert.deepEqual(ans('line', [-1, 8, 15], ['rect']), [3, 3, 5, 5]);
});

/* ---- 見直しで見つけたまちがいが、もどらないように ---- */

/** 「140 円 と 160 円」のような答えを、ならべる順番に関係なくくらべる */
const bag = (s: string): string =>
  s
    .replace(/[\s$\u00a0\u2060]/g, '')
    .split(/、または|と|、/)
    .sort()
    .join('|');
const lastQuiz = (s: KitSolution) => s.G.flatMap((g) => g.quiz ?? []).filter((q) => (q.q ?? '').includes('どう答える'));

test('「どう答える？」のまちがいに、順番をかえただけの正しい答えが無い', () => {
  let seen = 0;
  const look = (s: KitSolution, at: string): void => {
    for (const q of lastQuiz(s)) {
      seen++;
      assert.ok(q.ng.length >= 2, `${at}：えらぶものが少ない`);
      for (const c of q.ng) assert.notEqual(bag(c.a), bag(q.ok), `${at}：${c.a}`);
    }
  };
  for (const [k, f, o] of [...TRY, ['up', [100, 200, 10, 10, 22400], ['up']] as (typeof TRY)[number]]) look(solveOf(theme, k, f, o), `${k} ${f}`);
  for (const lv of [1, 2, 3, 4]) for (const { p } of problems(theme, lv, 150)) look(theme.solve(p), `Lv${lv} ${theme.text(p)}`);
  assert.ok(seen > 300, `問いが少ない：${seen}`);
});
test('和と積：「積 ÷ x」は正しい式なので、まちがいの選択肢に入れない', () => {
  assert.ok(!JSON.stringify(solveOf(theme, 'sp', [8, 15], ['nat', 'sum']).G).includes('[15/x]'));
});
test('なぜ？ の例の割合は、答えと同じにならない', () => {
  /* 図の中の座標の数は見ない */
  const why = (k: string, f: number[], o: string[]): string => JSON.stringify(solveOf(theme, k, f, o).S.slice(0, 4).map((r) => r.why ?? null), (key, v: unknown) => (key === 'fig' || key === 'play' ? null : v));
  assert.doesNotMatch(why('ud', [1000, 960], ['pct', 'to']), /1\.2|0\.8/);
  assert.doesNotMatch(why('ud', [1000, 750], ['pct', 'to']), /1\.5/);
  assert.doesNotMatch(why('ud', [100, 75], ['wari', 'to']), /1\.5/);
  assert.doesNotMatch(why('rep', [1000, 640], ['down']), /0\.8/);
  assert.doesNotMatch(why('rep', [1000, 1440], ['up']), /1\.2/);
});
test('たしかめの文：組は整数、およその数は 0 にならない、間の数で「無い」と言う', () => {
  assert.match(solveOf(theme, 'pat', [120], ['sum']).check ?? '', /まん中/);
  assert.doesNotMatch(solveOf(theme, 'road', [10, 10, 1], ['3', '1', 'way']).answer, /およそ \$0\$/);
  assert.match(solveOf(theme, 'cons', [100], ['nat', 'sq']).check ?? '', /85.*113/);
  assert.doesNotMatch(solveOf(theme, 'pat', [1], ['rect']).check ?? '', /n=0/);
  assert.doesNotMatch(solveOf(theme, 'sp', [5, 0], ['nat', 'sum']).check ?? '', /いちばん大きく/);
});

/* ---- やさしく断る ---- */

test('ありえない数は、わけを言って断る', () => {
  throwsUser(theme, 'ud', ['1000', '1000'], ['pct', 'to']);
  throwsUser(theme, 'rep', ['1000', '1200'], ['down']);
  throwsUser(theme, 'rep', ['1000', '800'], ['up']);
  throwsUser(theme, 'tri', ['10', '1', '51'], ['tri'], '50');
  throwsUser(theme, 'tri', ['10', '1', '50'], ['trap']);
  throwsUser(theme, 'up', ['100', '200', '10', '10', '20000'], ['up']);
  throwsUser(theme, 'thr', ['40', ''], ['high'], '高さ');
  throwsUser(theme, 'dia', ['0']);
  throwsUser(theme, 'dot', ['10', '10', '1', '1', ''], []);
  throwsUser(theme, 'line', ['0', '8', '15'], ['rect']);
});
