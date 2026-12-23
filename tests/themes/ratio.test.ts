/* 比例式：答えを、解き方とは別の方法で確かめる。
 * 比例式は、答えの数を入れて2つの比の値をくらべる。文章題は、答えの量から問題文の数にもどるかを見る。 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nodesStr, type Vals } from '../../src/kit/vals.ts';
import { theme } from '../../src/steps/ratio/theme.ts';
import { checkTheme, problems, solveOf, throwsUser } from '../theme-kit.ts';

checkTheme(theme);

/** 記法の式を、JavaScript で計算する。x には答えを入れる（エンジンの計算は使わない） */
function js(s: string, x: number = NaN): number {
  const t = s
    .replace(/\[([^[\]/]+)\/([^[\]/]+)\]/g, '(($1)/($2))')
    .replace(/(\d|\))(?=[x(])/g, '$1*')
    .replace(/x/g, `(${x})`)
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-');
  return Number(new Function(`return ${t}`)());
}
const near = (a: number, b: number): boolean => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
/** 2つの比が等しいか */
const same = (a: number, b: number, c: number, d: number): boolean => near(a / b, c / d);
/** 答えの文に出てくる数を、順に。「（およそ …）」と「1組」「1人」「1つ」の数は、のぞく */
const nums = (s: string): number[] =>
  (
    s
      .replace(/（[^）]*）/g, '')
      .replace(/[1-3]組|1人|1つ/g, '')
      .match(/-?\[\d+\/\d+\]|-?\d+(\.\d+)?/g) ?? []
  ).map((t) => js(t));

const CM: Record<string, number> = { cm: 1, m: 100, km: 100000 };
/** 前の量・後ろの量に、動かした量の何倍をたすか */
const MOVE: Record<string, readonly [number, number]> = { adda: [1, 0], suba: [-1, 0], move: [-1, 1], both: [1, 1], use: [-1, -1] };

/** 答えが問題と合うか */
function fits(v: Vals, answer: string): boolean {
  const f = v.f.map(nodesStr),
    o = v.o;
  const n = f.map((s) => (/[a-z]/.test(s) ? NaN : js(s)));
  const a = nums(answer);
  switch (v.k) {
    case 'eq': {
      const q = f.map((s) => js(s, a[0]));
      return same(q[0], q[1], q[2], q[3]) && q.every((x) => x > 0);
    }
    case 'simp': {
      if (o[0] === 'v') return near(a[0], n[0] / n[1]);
      const g = (p: number, q: number): number => (q ? g(q, p % q) : p);
      return a.every(Number.isInteger) && same(a[0], a[1], n[0], n[1]) && g(a[0], a[1]) === 1;
    }
    case 'same':
      return answer.includes('等しい比') === near(n[0] * n[3], n[1] * n[2]);
    case 'why':
      return f[0] === 'a' ? answer === '$ad=bc$' : near(a[0] * a[1], a[2] * a[3]) && a[0] === n[0] && a[1] === n[3];
    case 'mix':
      return o[1] === 'a' ? same(n[0], n[1], n[2], a[0]) : same(n[0], n[1], a[0], n[2]);
    case 'pro':
      return o[1] === 'a' ? same(n[0], n[1], n[2], a[0]) : same(n[0], n[1], a[0], n[2]);
    case 'guess':
      return same(n[0], n[1], a[0], n[2]);
    case 'shade':
      return same(n[0], n[1], a[0], n[2]);
    case 'map': {
      const u = /(km|cm|m)/.exec(answer)![1];
      return o[0] === 'm' ? near(n[1] * n[0], a[0] * CM[u]) : near(a[0] * n[0], n[1] * CM[o[1]]);
    }
    case 'scale':
      return a[0] === 1 && near(a[1] * n[1], n[0] * CM[o[0]]);
    case 'share':
      return near(a[0] + a[1], n[0]) && same(a[0], a[1], n[1], n[2]);
    case 'share3':
      return near(a[0] + a[1] + a[2], n[0]) && same(a[0], a[1], n[1], n[2]) && same(a[1], a[2], n[2], n[3]);
    case 'tot':
      return o[1] === 'a' ? same(n[2], a[0] - n[2], n[0], n[1]) : same(a[0] - n[2], n[2], n[0], n[1]);
    case 'diff':
      return same(a[0], a[1], n[0], n[1]) && near(Math.abs(a[0] - a[1]), n[2]);
    case 'rect':
      return near(2 * (a[0] + a[1]), n[0]) && same(a[0], a[1], n[1], n[2]);
    case 'chg': {
      const [g, h] = MOVE[o[1]];
      return same(a[0], a[1], n[0], n[1]) && same(a[0] + g * n[2], a[1] + h * n[2], n[3], n[4]) && a.every((x) => x > 0);
    }
    case 'amt': {
      const [g, h] = MOVE[o[1]];
      return a[0] > 0 && same(n[0] + g * a[0], n[1] + h * a[0], n[2], n[3]);
    }
    case 'age': {
      const t = answer.includes('年前') ? -a[0] : a[0];
      return same(n[0] + t, n[1] + t, n[2], n[3]);
    }
    case 'inv':
      return near(n[0] * a[0], n[1] * a[1]);
    case 'chain':
      return same(a[0], a[1], n[0], n[1]) && same(a[1], a[2], n[2], n[3]);
    case 'chsh':
      return near(a[0] + a[1] + a[2], n[4]) && same(a[0], a[1], n[0], n[1]) && same(a[1], a[2], n[2], n[3]);
    default:
      return false;
  }
}

test('ratio：どのレベルの答えも、問題の数にもどして合う', () => {
  const seen = new Set<string>();
  for (const lv of [1, 2, 3, 4])
    for (const { v, sol, code } of problems(theme, lv, 200)) {
      seen.add(v.k);
      assert.ok(fits(v, sol.answer), `?q=${code}：${sol.answer}`);
    }
  /* どの型も、どこかのレベルで出る */
  assert.deepEqual([...seen].sort(), theme.kinds.map((k) => k.k).sort());
});

test('ratio：例の答えも、問題の数にもどして合う', () => {
  for (const k of theme.kinds) for (const v of k.ex) assert.ok(fits(v, theme.solve(theme.read(v)).answer), `${k.k} ${v.f.map(nodesStr).join(' ')}`);
});

test('ratio：いろいろな形の比例式が解ける', () => {
  for (const [f, a] of [
    [['x', 6, 2, 3], '$x=4$'],
    [[3, 'x', 12, 28], '$x=7$'],
    [['x+2', 3, 'x', 2], '$x=4$'],
    [[2, 'x+5', 1, 4], '$x=3$'],
    [['x', '20-x', 2, 3], '$x=8$'],
    [['2(x+1)', 3, 4, 5], '$x=[1/5]$'],
    [['3(x-1)', 5, 'x+2', 5], '$x=[5/2]$'],
    [['x', '0.4', 3, 1], '$x=1.2$'],
    [['-2', 'x', 3, 6], '$x=-4$'],
    [['a', 4, 6, 8], '$a=3$'],
    [['0.3x', '0.7', '1.2', '0.4'], '$x=7$'],
    [['x', '[2/3]', '[3/4]', '[1/6]'], '$x=3$'],
    [['[x/2]', 3, 4, 5], '$x=[24/5]$'],
    [['5-2x', 3, 'x-1', 2], '$x=[13/7]$'],
  ] as const)
    assert.equal(solveOf(theme, 'eq', [...f]).answer, a, f.join());
});

test('ratio：答えが1つに決まらない比例式・比の数が 0 になる比例式', () => {
  assert.match(solveOf(theme, 'eq', ['x+1', 2, 'x+3', 2]).answer, /あてはまる数はない/);
  assert.match(solveOf(theme, 'eq', ['x', 2, '2x', 4]).answer, /どんな数でもよい/);
  assert.match(solveOf(theme, 'eq', [3, 'x-1', 5, '2x-2']).answer, /あてはまる数はない/);
  assert.match(solveOf(theme, 'eq', ['x', 'x', 2, 3]).answer, /あてはまる数はない/);
});

test('ratio：x が両方の積にあるとき、x の係数が負にならない', () => {
  for (const lv of [2, 4])
    for (const { v, sol, code } of problems(theme, lv, 100, 'sign')) {
      /* 前だけがへる問題は、x が片方の積にしか無いので、のぞく */
      if (!['eq', 'chg', 'amt', 'age'].includes(v.k) || (v.k === 'amt' && v.o[1] === 'suba') || /-\d*x/.test(v.f.map(nodesStr).join())) continue;
      const last = sol.S.map((s) => s.label ?? '');
      assert.ok(!last.some((l) => /両辺を[−-]/.test(l)), `?q=${code}：${last.join('／')}`);
    }
});

test('ratio：数えられるものが分けられないとき・問題に合わないとき', () => {
  for (const [k, f, o] of [
    ['share', [100, 3, 4], ['ko', 'ab']],
    ['share3', [100, 1, 2, 3], ['ko', 'abc']],
    ['tot', [5, 3, 41], ['ball', 'b']],
    ['diff', [7, 4, 10], ['ppl']],
    ['amt', [30, 20, 2, 5], ['ball', 'move']],
    ['amt', [30, 20, 1, 1], ['water', 'both']],
    ['chg', [3, 2, 10, 1, 1], ['water', 'adda']],
    ['age', [40, 13, 1, 1], []],
    ['age', [40, 13, 7, 3], []],
    ['chsh', [2, 3, 4, 5, 1000], []],
  ] as const) {
    const s = solveOf(theme, k, [...f], [...o]);
    assert.match(s.answer, /この数だと|この金額だと|ない/, `${k} ${f.join()}：${s.answer}`);
  }
  /* 分けられる量なら、分数でも答える */
  assert.match(solveOf(theme, 'share', [100, 3, 4], ['ml', 'cls']).answer, /\[300\/7\].*およそ 42\.9/);
  assert.equal(solveOf(theme, 'age', [40, 13, 4, 1]).answer, '**4 年前**');
  assert.match(solveOf(theme, 'guess', [20, 50, 1203], ['kugi']).answer, /およそ 481 本/);
});

test('ratio：解けない入力は、画面に出せる文で断る', () => {
  throwsUser(theme, 'eq', ['3', '5', '4', '7'], [], '求める文字がありません');
  throwsUser(theme, 'eq', ['x', 'y', '4', '7'], [], '文字が2種類');
  throwsUser(theme, 'eq', ['x', '2', '3', 'x'], [], 'x×x');
  throwsUser(theme, 'eq', ['0', 'x', '2', '3'], [], '0 になっています');
  throwsUser(theme, 'eq', ['x^2', '2', '3', '4']);
  throwsUser(theme, 'eq', ['', '2', '3', '4'], [], '空');
  throwsUser(theme, 'eq', ['123456', 'x', '654321', '7'], [], '長くなります');
  throwsUser(theme, 'simp', ['0', '5'], ['r'], '0 より大きい');
  throwsUser(theme, 'simp', ['-2', '5'], ['v'], '0 より大きい');
  throwsUser(theme, 'why', ['2', '3', '5', '7'], [], '等しい比ではありません');
  throwsUser(theme, 'why', ['a', 'a', 'c', 'd'], [], '同じ文字');
  throwsUser(theme, 'why', ['a', '3', 'c', '4']);
  throwsUser(theme, 'share', ['180', '5', '4'], ['yen', 'mf'], '「人」');
  throwsUser(theme, 'share', ['180', '5', '4'], ['nin', 'bro'], '男子と女子');
  throwsUser(theme, 'share', ['180', '5', '4'], ['yen', 'milk'], 'mL');
  throwsUser(theme, 'pro', ['0', '120', '20'], ['car', 'a'], '0 より大きい');
  throwsUser(theme, 'guess', ['20', '50', '10'], ['clip'], '大きくしてください');
  throwsUser(theme, 'map', ['25000', '4'], ['m', 'km'], 'cm');
  throwsUser(theme, 'map', ['0.5', '4'], ['m', 'cm'], '2 以上の整数');
  throwsUser(theme, 'scale', ['0.01', '5'], ['m']);
  throwsUser(theme, 'diff', ['3', '3', '10'], ['ball'], '差は 0');
  throwsUser(theme, 'chg', ['3', '2', '10', '3', '2'], ['water', 'adda'], '同じ');
  throwsUser(theme, 'chain', ['0.5', '3', '6', '5'], [], '整数');
});

/** 画面に出る文を、ぜんぶつなげたもの（なぜ？・問いもふくむ。図の座標の数はのぞく） */
const allText = (sol: unknown): string => JSON.stringify(sol, (_, x: unknown) => (typeof x === 'number' ? undefined : x));

test('ratio：答えが整数にならないときの、数のよび方', () => {
  for (const [k, f, o, w] of [
    ['share', [1000, 3, 4], ['yen', 'bro'], '整数の金額にならない'],
    ['share3', [1000, 2, 4, 6], ['yen', 'abc'], '整数の金額にならない'],
    ['tot', [5, 3, 41], ['ball', 'b'], '整数の個数にならない'],
    ['diff', [7, 4, 10], ['ppl'], '整数の人数にならない'],
    ['amt', [1000, 800, 3, 4], ['money', 'move'], '整数の金額にならない'],
  ] as const)
    assert.ok(solveOf(theme, k, [...f], [...o]).answer.includes(w), `${k} ${f.join()}`);
});

test('ratio：同じ数がある比例式でも、「なぜ？」の注意が、同じ組を2回言わない', () => {
  for (const f of [['x', '2', '2', '3'], ['15', '15', 'x', '280'], ['1', '2', 'x', '8'], ['x', '4', '4', '1']]) {
    const m = /前の数どうし（\$([^$]*)\$）や、となりどうし（\$([^$]*)\$）/.exec(allText(solveOf(theme, 'eq', f)))!;
    assert.notEqual(m[1], m[2], f.join());
  }
});

test('ratio：文章題の答えが小数のとき、式の値も小数になおしてから答える', () => {
  const s = solveOf(theme, 'shade', ['1.5', '1.8', 33], ['bldg']);
  assert.match(s.answer, /27\.5 m/);
  assert.ok(s.S.some((x) => x.label === '小数になおす'));
  assert.ok(s.G.some((g) => g.desc === '$x=[55/2]=27.5$'));
  assert.ok(!solveOf(theme, 'shade', ['1.5', '1.2', 8], ['tree']).S.some((x) => x.label === '小数になおす'));
});

test('ratio：文章題は、カードの図のあと、その問題の図にもどって終わる', () => {
  for (const lv of [3, 4])
    for (const { v, sol, code } of problems(theme, lv, 100, 'back')) {
      const alt = sol.S.map((x) => x.fig?.alt ?? '');
      if (v.k !== 'inv' && alt.some((a) => a.includes('数のカード'))) assert.ok(!/数のカード|の積/.test(alt[alt.length - 1]), `?q=${code}`);
    }
  for (const [k, f, o] of [
    ['chg', [5, 3, 4, 7, 3], ['water', 'both']],
    ['chg', [3, 2, 10, 1, 1], ['water', 'adda']],
    ['amt', [30, 20, 1, 1], ['water', 'both']],
    ['tot', [5, 3, 41], ['ball', 'b']],
    ['age', [40, 13, 1, 1], []],
  ] as const) {
    const S = solveOf(theme, k, [...f], [...o]).S;
    assert.ok(!/数のカード|の積/.test(S[S.length - 1].fig?.alt ?? ''), k);
  }
});

test('ratio：分数で打った比は、分数のまま書く', () => {
  for (const [k, f, o] of [
    ['same', ['[1/2]', '[1/3]', 3, 2], []],
    ['share', [1000, '[1/2]', '[1/3]'], ['yen', 'bro']],
    ['mix', ['[1/2]', '[1/3]', 60], ['dress', 'a']],
    ['eq', [9, 'x', '[1/2]', '[1/3]'], []],
  ] as const)
    assert.ok(!allText(solveOf(theme, k, [...f], [...o])).includes('0.5'), k);
  assert.match(solveOf(theme, 'share', [1000, '[1/2]', '[1/3]'], ['yen', 'bro']).answer, /600 円.*400 円/);
});

test('ratio：積の等式から比へ・大きい縮尺', () => {
  assert.equal(solveOf(theme, 'inv', [3, 4]).answer, '$A:B=4:3$');
  assert.equal(solveOf(theme, 'inv', [6, 4]).answer, '$A:B=2:3$');
  assert.equal(solveOf(theme, 'inv', ['[1/3]', '[1/4]']).answer, '$A:B=3:4$');
  assert.equal(solveOf(theme, 'inv', [5, 5]).answer, '$A:B=1:1$');
  assert.equal(solveOf(theme, 'inv', [1, 4]).answer, '$A:B=4:1$');
  assert.match(solveOf(theme, 'map', [1000000, 12], ['m', 'cm']).answer, /120 km/);
  throwsUser(theme, 'inv', ['0', '4'], [], '0 より大きい');
});
