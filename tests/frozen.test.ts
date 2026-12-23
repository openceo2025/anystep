/* 共有リンクを固定した表に、もれが無いか。
 * LINE などで人に送ったリンクは、いつまでも同じ問題に開かなければいけない。そのための表が tests/data/frozen-kinds.json。
 * 中身（同じ問題に開くか）は、単元ごとのテスト（tests/theme-kit.ts の checkTheme）が、分かれて並行に確かめる。 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { READY } from '../src/catalog.ts';
import { FROZEN } from './frozen-gist.ts';

test('固定コード：どの単元のコードも、表にのっている', () => {
  for (const { id } of READY) if (id !== 'equation') assert.ok(Object.keys(FROZEN[id] ?? {}).length > 10, `${id}：固定した表に無い（node scripts/freeze.ts で足す）`);
  const n = Object.values(FROZEN).reduce((s, r) => s + Object.keys(r).length, 0);
  assert.ok(n >= 4333, `固定したコードがへっている（${n}）。この表の行は、消さない`);
});
