/* 画面 ⇄ URL（route.ts）と、計測の日付の計算（metrics.ts）を確かめる。 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { daysBucket, weekOf } from '../src/core/metrics.ts';
import { parseRoute, routeQuery, sameRoute, type Route } from '../src/steps/equation/route.ts';

test('URL：画面 → URL → 画面 で元にもどる', () => {
  const routes: Route[] = [
    { name: 'home' },
    { name: 'input' },
    { name: 'level', lv: 1 },
    { name: 'level', lv: 4 },
    { name: 'solve', code: '4x-9E11', lv: 0 },
    { name: 'solve', code: 'F2xP3V4ZEx-F1V2Z', lv: 3 },
    { name: 'solve', code: '-0.5x.5E1', lv: 2 },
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
  assert.ok(!sameRoute(null, { name: 'home' }));
  assert.ok(!sameRoute({ name: 'solve', code: 'a', lv: 1 }, { name: 'solve', code: 'a', lv: 2 }));
});

test('計測：その日をふくむ週の月曜日と、使った日数の区分', () => {
  assert.equal(weekOf('2026-12-07'), '2026-12-07'); // 月曜日はその日
  assert.equal(weekOf('2026-12-13'), '2026-12-07'); // 日曜日は前の月曜日
  assert.equal(weekOf('2026-12-14'), '2026-12-14');
  assert.equal(weekOf('2027-01-01'), '2026-12-28'); // 年をまたぐ
  assert.equal(weekOf('2028-03-01'), '2028-02-28'); // うるう年
  const cases: [number, string][] = [
    [0, '1'],
    [1, '1'],
    [2, '2'],
    [3, '3-6'],
    [6, '3-6'],
    [7, '7-13'],
    [13, '7-13'],
    [14, '14+'],
    [400, '14+'],
  ];
  for (const [n, b] of cases) assert.equal(daysBucket(n), b, String(n));
});
