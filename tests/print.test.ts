/* プリント：QRコードと、レベルのふり分け。 */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { qr } from '../src/core/qr.ts';
import { spread } from '../src/shell/print.ts';

const pack = (m: readonly boolean[][]): string => m.map((r) => r.map(Number).join('')).join('\n');

test('QRコード：大きさ・目印。前に、OpenCV で読めることを確かめた形から変わっていない', () => {
  const golden: [string, number, string][] = [
    ['HELLO', 21, 'c346c75add569873'],
    ['https://step.mind-atlas.org/equation/?q=5x-8E2xP4&lv=1', 33, '9582244022f3f3a3'],
    ['https://step.mind-atlas.org/signed/?q=aC1-2.aC1-2.aC1-2.aC1-2.aC1-2.aC1-2.aC1-2.aC1-2.aC1-2.aC1-2.aC1-2.aC1-2.&lv=4', 45, '195cb5ebbf721137'],
    ['https://step.mind-atlas.org/pythagoras/?q=k3.4-5Zzk3.4-5Zzk3.4-5Zzk3.4-5Zzk3.4-5Zzk3.4-5Zzk3.4-5Zzk3.4-5Zzk3.4-5Zzk3.4-5Zzk3.4-5Zzk3.4-5Zzk3.4-5Zzk3.4-5Zzk3.4-5Zzk3.4-5Zzk3.4-5Zzk3.4-5Zzk3.4-5Zzk3.4-5Zzk3.4-5Zzk3.4-5Zzk3.4-5Zzk3.4-5Zz&lv=3', 61, '8d7d0bc712b47970'],
  ];
  for (const [t, n, h] of golden) {
    const m = qr(t);
    assert.equal(m.length, n, t);
    /* 3つのすみの目印（7×7）。まん中の 3×3 が黒 */
    for (const [x, y] of [[0, 0], [n - 7, 0], [0, n - 7]]) {
      assert.equal(m[y].slice(x, x + 7).every(Boolean), true);
      assert.equal(m[y + 3][x + 3], true);
      assert.equal(m[y + 1][x + 1], false);
    }
    assert.equal(createHash('sha256').update(pack(m)).digest('hex').slice(0, 16), h, `${t.slice(0, 40)}… の形が変わった。読めるかを、もう一度確かめてから、ここを直す`);
  }
  assert.throws(() => qr('x'.repeat(700)));
});

test('プリントの問題は、えらんだレベルから同じ数ずつ、やさしい順にならぶ', () => {
  assert.deepEqual(spread([1], 4), [1, 1, 1, 1]);
  assert.deepEqual(spread([3, 1], 8), [1, 1, 1, 1, 3, 3, 3, 3]);
  assert.deepEqual(spread([4, 2, 1], 8), [1, 1, 1, 2, 2, 2, 4, 4]);
  assert.deepEqual(spread([1, 2, 3, 4], 6), [1, 1, 2, 2, 3, 4]);
});
