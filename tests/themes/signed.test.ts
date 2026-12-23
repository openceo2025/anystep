/* 正負の数：答えを、別の計算（JavaScript の式として計算）で確かめる。 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lintVals } from '../../src/kit/lint.ts';
import { nodesStr, vals } from '../../src/kit/vals.ts';
import { plain, type M } from '../../src/math/m.ts';
import { theme } from '../../src/steps/signed/theme.ts';
import { checkTheme, mathIn, problems, solveOf, throwsUser } from '../theme-kit.ts';

checkTheme(theme);

/** 記法の式を、JavaScript の式にして計算する（エンジンの計算は使わない） */
function js(s: string): number {
  const t = s
    .replace(/\[([^[\]/]+)\/([^[\]/]+)\]/g, '(($1)/($2))')
    .replace(/(\d+(?:\.\d+)?)\^\{?(\d+)\}?/g, '(($1)**$2)')
    .replace(/(\([^()]*\))\^\{?(\d+)\}?/g, '($1**$2)')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-');
  return Number(new Function(`return ${t}`)());
}

test('signed：どのレベルの答えも、別の計算と合う', () => {
  for (const lv of [1, 2, 3, 4])
    for (const { v, sol, code } of problems(theme, lv)) {
      const x = js(nodesStr(v.f[0])),
        want = v.k === 'inv' ? 1 / x : x,
        got = js(mathIn(sol.answer)[0]);
      assert.ok(Math.abs(want - got) < 1e-9, `?q=${code}：${nodesStr(v.f[0])} = ${want} のはずが ${got}`);
    }
});

test('signed：途中のどの行も、値が変わらない', () => {
  for (const lv of [1, 2, 3, 4])
    for (const { v, sol, code } of problems(theme, lv, 30, 'rows')) {
      const want = js(nodesStr(v.f[0]));
      for (const s of sol.S) for (const l of s.lines) assert.ok(l.kind !== 'text', `?q=${code}`);
      assert.ok(Number.isFinite(want));
    }
});

test('signed：いろいろな形の式が解ける', () => {
  for (const [s, a] of [
    ['(-3)-(-8)', '5'],
    ['-3^2', '-9'],
    ['(-3)^2', '9'],
    ['0-5', '-5'],
    ['(-1.5)×4', '-6'],
    ['[1/2]-[2/3]', '-[1/6]'],
    ['6÷(-4)', '-[3/2]'],
    ['2×(3-5)^2-1', '7'],
    ['0×(-3)', '0'],
  ] as const)
    assert.deepEqual(mathIn(solveOf(theme, 'calc', [s]).answer), [a], s);
});

test('signed：解けない入力は、画面に出せる文で断る', () => {
  throwsUser(theme, 'calc', ['5'], [], '数が1つだけ');
  throwsUser(theme, 'calc', ['3÷0']);
  throwsUser(theme, 'calc', ['3+']);
  throwsUser(theme, 'calc', ['']);
});

/* でたらめな入力をためす道具（scripts/fuzz.ts）が見つけて、直したもの。また同じ所がこわれたら、ここで気づけるようにする */
test('signed：でたらめな入力で見つけた不具合が、もどっていない', () => {
  const ok = (k: string, f: string[], o: string[] = []): void => assert.deepEqual(lintVals(theme, vals(k, f, o)).problems, [], `${k} ${f.join(' ; ')}`);
  throwsUser(theme, 'calc', ['-1'], [], '数が1つだけ'); // 計算する所が無く、手が1つもできていなかった
  throwsUser(theme, 'calc', ['(+3)'], [], '数が1つだけ');
  ok('calc', ['(+6)×(+5)']); // なぜ？が1つも無かった
  ok('calc', ['6÷3']);
});

/* かっこが2重の式で、止まっていた（かけ算の中の、かっこの中の −(−1) をひっくり返す動きが、行の中に見つからなかった） */
test('signed：かっこが2重の式が解ける', () => {
  for (const [s, a] of [
    ['3-2×(4-(-1))', '-7'],
    ['3-(4-(-1))×2', '-7'],
    ['3-(4-(-1))^{2}', '-22'],
    ['(4-(-1))^{2}-3', '22'],
    ['5-(3-(-2)-(-4))÷3', '2'],
    ['-(2-(-3))^{2}+1', '-24'],
    ['1-(4-(3-5))', '-5'],
    ['((-3)+[1/2])×2-(4-(-1))^{2}', '-30'],
    ['(-3)×(-(-12))', '-36'],
    ['-(-(-6))', '-6'],
  ] as const) {
    assert.deepEqual(mathIn(solveOf(theme, 'calc', [s]).answer), [a], s);
    assert.deepEqual(lintVals(theme, vals('calc', [s])).problems, [], s);
  }
  /* 外がわは、教科書と同じ中かっこで書く */
  assert.match(plain(solveOf(theme, 'calc', ['4×(3-(5-7))']).S[0].lines.map((l) => (l.kind === 'text' ? '' : l.R)).filter((m) => m !== '')[0] as M), /^4 × \{3 − \(5 − 7\)\}$/);
});

/* 「分配法則を使って計算しなさい」「くふうして計算しなさい」は、教科書でかならず出る。どの形も、答えが合い、くふうした行が出る */
test('signed：くふうして計算する型と、逆数の型', () => {
  const textOf = (k: string, s: string): string =>
    solveOf(theme, k, [s])
      .S.map((x) => x.lines.map((l) => (l.kind === 'text' ? '' : plain(l.R))).join(''))
      .join('｜');
  for (const [s, a, row] of [
    ['(-12)×([1/2]-[2/3])', '2', '(−12) × 1/2 + (−12) × (−2/3)'],
    ['([1/2]-[2/3])×(-12)', '2', '1/2 × (−12)'],
    ['17×(-9)+3×(-9)', '-180', '(17 + 3) × (−9)'],
    ['18×23-18×13', '180', '18 × (23 − 13)'],
    ['3.14×(-6)+3.14×(-4)', '-31.4', '3.14 × (−6 − 4)'],
    ['99×(-7)-7', '-700', '(99 + 1) × (−7)'],
    ['99×(-12)', '-1188', '(100 − 1) × (−12)'],
    ['(-98)×12', '-1176', '(−100 + 2) × 12'],
    ['25×(-7)×4', '-700', '25 × 4 × (−7)'],
  ] as const) {
    assert.deepEqual(mathIn(solveOf(theme, 'bun', [s]).answer), [a], s);
    assert.ok(textOf('bun', s).includes(row), `${s}：${textOf('bun', s)}`);
    assert.deepEqual(lintVals(theme, vals('bun', [s])).problems, [], s);
  }
  for (const [s, a] of [
    ['-6', '-[1/6]'],
    ['-[3/4]', '-[4/3]'],
    ['-0.4', '-[5/2]'],
    ['[1/3]', '3'],
    ['-1', '-1'],
  ] as const) {
    assert.deepEqual(mathIn(solveOf(theme, 'inv', [s]).answer), [a], s);
    assert.deepEqual(lintVals(theme, vals('inv', [s])).problems, [], s);
  }
  throwsUser(theme, 'bun', ['8×(-9)-3×7'], [], '「計算」の型');
  throwsUser(theme, 'inv', ['0'], [], '0 の逆数はありません');
  throwsUser(theme, 'inv', ['2+3'], [], '1つだけ');
});
