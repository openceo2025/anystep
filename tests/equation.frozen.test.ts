/* 共有コードの互換：前に配ったリンクが、いまも同じ式に開くかを確かめる（表は tests/data/frozen-codes.ts）。 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decodeNodes } from '../src/steps/equation/codec.ts';
import { parseEquation } from '../src/steps/equation/parse.ts';
import { eqText } from '../src/steps/equation/render.ts';
import { solveSteps } from '../src/steps/equation/steps.ts';
import { FROZEN } from './data/frozen-codes.ts';

test('固定コード：前に配ったリンクは、いまも同じ式に開き、最後まで解ける', () => {
  assert.ok(FROZEN.length >= 29);
  for (const [code, text, note] of FROZEN) {
    const nodes = decodeNodes(code);
    assert.ok(nodes, `${note}：読めなくなった ${code}`);
    const eq = parseEquation(nodes.L, nodes.R);
    assert.equal(eqText(eq), text, `${note}：${code} が別の式に開く`);
    assert.ok(!solveSteps(eq).res.none, `${note}：${code} が解けなくなった`);
  }
});
