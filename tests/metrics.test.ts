/* 匿名の計測（metrics.ts）の日付の計算を、日付を差しかえて確かめる。 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { advanceDay, daysBucket, maskMsg, weekOf, type DeviceDays } from '../src/core/metrics.ts';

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

/** 端末に覚えた値を、localStorage と同じ文字の形にもどす */
const saved = (d: DeviceDays): { first: string; days: string; last: string; week: string } => ({ ...d, days: String(d.days) });

test('計測：day は1日に1回。翌日は newWeek: false、翌週は newWeek: true で week が進む', () => {
  /* はじめて使った日（月曜日） */
  let r = advanceDay({}, '2026-12-07');
  assert.deepStrictEqual(r.day, { newWeek: true, week: '2026-12-07' });
  assert.deepStrictEqual(r.next, { first: '2026-12-07', days: 1, last: '2026-12-07', week: '2026-12-07' });

  /* 同じ日にもう一度開いても、day は送らない */
  r = advanceDay(saved(r.next), '2026-12-07');
  assert.equal(r.day, null);
  assert.equal(r.next.days, 1);

  /* 翌日：同じ週 */
  r = advanceDay(saved(r.next), '2026-12-08');
  assert.deepStrictEqual(r.day, { newWeek: false, week: '2026-12-07' });
  assert.equal(r.next.days, 2);

  /* 同じ週の日曜日 */
  r = advanceDay(saved(r.next), '2026-12-13');
  assert.deepStrictEqual(r.day, { newWeek: false, week: '2026-12-07' });

  /* 翌週の月曜日 */
  r = advanceDay(saved(r.next), '2026-12-14');
  assert.deepStrictEqual(r.day, { newWeek: true, week: '2026-12-14' });
  assert.equal(r.next.days, 4);
  assert.equal(r.next.first, '2026-12-07');

  /* その週の2日目 */
  r = advanceDay(saved(r.next), '2026-12-16');
  assert.deepStrictEqual(r.day, { newWeek: false, week: '2026-12-14' });

  /* 1週あいて、年をまたぐ */
  r = advanceDay(saved(r.next), '2027-01-01');
  assert.deepStrictEqual(r.day, { newWeek: true, week: '2026-12-28' });
  assert.equal(r.next.days, 6);
});

test('計測：こわれた値やおかしな値があっても、使える形にもどす', () => {
  const r = advanceDay({ first: 'abc', days: 'x', last: null, week: '<b>' }, '2026-12-09');
  assert.deepStrictEqual(r.next, { first: '2026-12-09', days: 1, last: '2026-12-09', week: '2026-12-07' });
  assert.deepStrictEqual(r.day, { newWeek: true, week: '2026-12-07' });
  /* 同じ日なのに日数が 0 になっていたら、1 にする */
  const s = advanceDay({ first: '2026-12-01', days: '0', last: '2026-12-09', week: 'bad' }, '2026-12-09');
  assert.equal(s.day, null);
  assert.deepStrictEqual(s.next, { first: '2026-12-01', days: 1, last: '2026-12-09', week: '2026-12-07' });
});

test('計測：エラーの文は、打った数や式を取りのぞいてから送る', () => {
  const cases: [string, string][] = [
    ['「個数」に、数を入れてください', '「個数」に、数を入れてください'],
    ['「個数」は、1〜500 にしてください（いま 1200）', '「個数」は、#〜# にしてください（いま #）'],
    ['$2x+3y=12$ は、一次関数の式ではないよ', '# は、一次関数の式ではないよ'],
    ['a＝−3 のとき、分母が 0 になってしまうよ', '# のとき、分母が # になってしまうよ'],
    ['x の係数が 0 です', '# の係数が # です'],
  ];
  for (const [a, b] of cases) assert.equal(maskMsg(a), b, a);
  /* どんな式を入れても、数字と文字は残らない */
  for (const s of ['$[3/4]x^2-√{12}$ は…', '−12.5×(3−7)÷2 は…', '３x＋５ が…', 'y=2x+1とy=-x', 'AB=5cm、∠B=60°']) assert.doesNotMatch(maskMsg(s), /[0-9０-９a-zA-Z]/, s);
});
