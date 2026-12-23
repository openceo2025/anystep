/* 画面 ⇄ URL（src/shell/route.ts）を確かめる。方程式STEP（レベルは4つ）で見る。 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseRoute as parse, routeQuery, sameRoute, type Route } from '../src/shell/route.ts';

const parseRoute = (s: string): Route => parse(s, 4);

test('URL：画面 → URL → 画面 で元にもどる', () => {
  const routes: Route[] = [
    { name: 'home' },
    { name: 'input' },
    { name: 'input', k: 'water' },
    { name: 'level', lv: 1 },
    { name: 'level', lv: 4 },
    { name: 'solve', code: '4x-9E11', lv: 0 },
    { name: 'solve', code: 'F2xP3V4ZEx-F1V2Z', lv: 3 },
    { name: 'solve', code: '-0.5x.5E1', lv: 2 },
    { name: 'points' },
    { name: 'level', lv: 2, how: 'try' },
    { name: 'level', lv: 2, how: 'paper' },
    { name: 'solve', code: '4x-9E11', lv: 1, how: 'try' },
    { name: 'solve', code: '4x-9E11', lv: 0, how: 'paper' },
  ];
  for (const r of routes) {
    const back = parseRoute(routeQuery(r));
    assert.deepStrictEqual(back, r, routeQuery(r));
    assert.ok(sameRoute(r, back));
  }
  assert.equal(routeQuery({ name: 'home' }), '');
  assert.equal(routeQuery({ name: 'solve', code: '4x-9E11', lv: 0 }), '?q=4x-9E11');
});

test('URL：おかしな値はホームか「入力した問題」になる', () => {
  assert.deepStrictEqual(parseRoute(''), { name: 'home' });
  assert.deepStrictEqual(parseRoute('?lv=9'), { name: 'home' });
  assert.deepStrictEqual(parseRoute('?lv=0'), { name: 'home' });
  assert.deepStrictEqual(parseRoute('?lv=2x'), { name: 'home' });
  assert.deepStrictEqual(parseRoute('?q='), { name: 'home' });
  assert.deepStrictEqual(parseRoute('?q=&lv=2'), { name: 'level', lv: 2 });
  assert.deepStrictEqual(parseRoute('?q=4x-9E11&lv=9'), { name: 'solve', code: '4x-9E11', lv: 0 });
  assert.deepStrictEqual(parseRoute('?s=other'), { name: 'home' });
  assert.deepStrictEqual(parseRoute('?s=input'), { name: 'input' });
  assert.deepStrictEqual(parseRoute('?s=input&k=%3Cb%3E'), { name: 'input' });
  assert.deepStrictEqual(parseRoute('?k=water'), { name: 'home' });
  assert.deepStrictEqual(parseRoute('?lv=2&m=x'), { name: 'level', lv: 2 });
  assert.ok(!sameRoute(null, { name: 'home' }));
  assert.ok(!sameRoute({ name: 'solve', code: 'a', lv: 1 }, { name: 'solve', code: 'a', lv: 1, how: 'paper' }));
  assert.ok(!sameRoute({ name: 'solve', code: 'a', lv: 1 }, { name: 'solve', code: 'a', lv: 2 }));
});
