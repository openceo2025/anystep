/* 立体の図（src/figure/solid.ts）：かくれる辺が点線になるか、ひらく途中の輪郭があるか */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openCone, openCyl, prism, pyramid, regular, solidEls, type Cam, type Solid } from '../src/figure/solid.ts';
import type { El, SegEl } from '../src/figure/scene.ts';

const segs = (els: readonly El[]): SegEl[] => els.filter((e): e is SegEl => e.k === 'seg');
const len = (e: SegEl): number => Math.hypot(e.a[0] - e.b[0], e.a[1] - e.b[1]);
const cams: Cam[] = [24, -40, 75, 120, 200, 290].flatMap((yaw) => [15, 30].map((pitch) => ({ yaw, pitch })));

test('へこみの無い立体は、辺が切れない（1つの辺に1本）', () => {
  const list: Solid[] = [prism(regular(6, 3), 4), prism([[0, 0], [5, 0], [5, 3], [0, 3]], 4), pyramid(regular(5, 3), [0, 0, 5])];
  for (const s of list)
    for (const cam of cams) {
      const e = segs(solidEls('s', s, { cam }));
      const edges = new Set(s.f.flatMap((f) => f.map((a, i) => [a, f[(i + 1) % f.length]].sort((x, y) => x - y).join('-'))));
      assert.equal(e.length, edges.size);
      assert.ok(e.every((x) => /^s-e\d+-\d+$/.test(x.id)));
    }
});

test('L字形の柱は、手前の面にかくれる所だけが点線になる', () => {
  const L = prism([[0, 0], [6, 0], [6, 2], [2, 2], [2, 5], [0, 5]], 4);
  let split = 0;
  for (const cam of cams) {
    const all = segs(solidEls('s', L, { cam })),
      flat = segs(solidEls('s', prism([[0, 0], [6, 0], [6, 2], [2, 2], [2, 5], [0, 5]], 4), { cam, noHidden: true }));
    /* 分けても、長さの合計は変わらない */
    const by = new Map<string, number>();
    for (const e of all) {
      const k = /^s-[eh](\d+-\d+)/.exec(e.id)![1];
      by.set(k, (by.get(k) ?? 0) + len(e));
    }
    assert.equal(by.size, 18);
    if (all.some((e) => e.id.startsWith('s-h'))) split++;
    /* 「かくれる辺を描かない」にすると、点線が1本も無い */
    assert.ok(flat.every((e) => !e.dash));
    assert.equal(flat.length, all.filter((e) => !e.dash).length);
  }
  assert.ok(split >= 3, `かくれ方がとちゅうで変わる向きが ${split} しかない`);
});

test('円柱・円錐：とじている間は左右の輪郭の線があり、ひらくと消える', () => {
  for (const f of [(t: number) => openCyl('n', 2, 5, t).els, (t: number) => openCone('n', 2, 5, t).els]) {
    assert.equal(f(0).filter((e) => e.id === 'n-ol' || e.id === 'n-or').length, 2);
    assert.equal(f(1).filter((e) => e.id === 'n-ol' || e.id === 'n-or').length, 0);
  }
});
