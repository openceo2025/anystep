/* 式を打つ型に、でたらめに組み立てた式を入れて、答えを別の計算で確かめる（作り方と確かめ方は scripts/gram.ts）。
 *
 * レベルの問題は、きれいな数になるように作ってある。子どもが打つのは、かっこが2重だったり、分数と小数がまじったりした式なので、
 * 「落ちない・答えが合う・画面からはみ出さない」を、ここで毎回ためす。FULL=1 を付けると、数をふやす。 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GRAM_IDS, calc, sweep } from '../scripts/gram.ts';

const N = process.env.FULL ? 3000 : 120;

test('別の計算機が、正しく計算できる（これがまちがっていると、下のテストの意味が無い）', () => {
  for (const [s, want] of [
    ['3-2×(4-(-1))', -7],
    ['-3^{2}', -9],
    ['(-3)^{2}', 9],
    ['6÷2x', 1], // × を書かないかけ算は、÷ より先：6÷(2x)。x = 3
    ['[x+1/2]-[1/2]x', 0.5],
    ['2√{3}×√{3}', 6],
    ['4×\\{3-(5-7)\\}', 20],
    ['-(1-(2-3))', -2],
  ] as const)
    assert.ok(Math.abs(calc(s, { x: 3 }) - want) < 1e-9, `${s} = ${want} のはずが ${calc(s, { x: 3 })}`);
});

for (const id of GRAM_IDS)
  test(`${id}：でたらめに組み立てた式が、正しく解ける`, async () => {
    const r = await sweep(id, N, process.env.SEED ?? 'test');
    assert.deepEqual(r.found, []);
    /* 断ってばかりだと、ためしたことにならない */
    assert.ok(r.ok > N * 0.5, `解けたのが ${r.ok}/${N} しかない`);
  });
