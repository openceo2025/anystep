/* 座標平面の文字の置き方（src/figure/planefit.ts）：どんなグラフでも、文字がかさならず、わくの中に入っていること */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fitPlane, nameCurve, nameLine, ptTag } from '../src/figure/planefit.ts';
import { dotp, sceneProblems, type El, type P2 } from '../src/figure/scene.ts';

const label = (p: P2, n = ''): string => `${n}(${p[0]}," "${p[1]})`;

test('放物線・双曲線と、その上の点：名前と座標がかさならない', () => {
  for (const a of [1, 2, 3, 0.5, 0.25, -1, -2, -0.5, -0.25])
    for (const [p, q] of [[1, -2], [2, -3], [-1, 3], [4, -2]]) {
      const pts: P2[] = [p, q].map((x): P2 => [x, a * x * x]);
      const g = fitPlane([...pts, [0, 0]]);
      const c = g.parab('f', a);
      const dots = pts.map((v, i) => dotp(`d${i}`, v));
      const tags: El[] = pts.map((v, i) => ptTag(g, `p${i}`, v, label(v, 'AB'[i]), { avoid: [c, ...dots] }));
      const s = g.scene([c, ...dots, ...tags, ...nameCurve(g, 'n', c, 'y=ax^2', { avoid: [...dots, ...tags] })], '放物線');
      assert.deepEqual(sceneProblems(s), [], `a=${a} x=${p},${q}`);
    }
  for (const k of [4, 6, 12, 18, -4, -6, -12])
    for (const x of [1, 2, 3]) {
      const pts: P2[] = [[x, k / x], [-x, -k / x]];
      const g = fitPlane([...pts, [k / x, x], [-k / x, -x]]);
      const c = g.hyper('f', k);
      const dots = pts.map((v, i) => dotp(`d${i}`, v));
      const tags: El[] = pts.map((v, i) => ptTag(g, `p${i}`, v, label(v), { avoid: [...c, ...dots] }));
      const s = g.scene([...c, ...dots, ...tags, ...nameCurve(g, 'n', c, `y=[${k}/x]`, { avoid: [...dots, ...tags] })], '双曲線');
      assert.deepEqual(sceneProblems(s), [], `k=${k} x=${x}`);
    }
});

test('放物線と直線の交点：2つの式の名前と、2つの点の名前がかさならない', () => {
  for (const a of [1, 0.5, 0.25, -1, -0.5])
    for (const [p, q] of [[-1, 2], [-2, 3], [-2, 4], [-4, 2], [1, 3]]) {
      const pts: P2[] = [p, q].map((x): P2 => [x, a * x * x]);
      const l = { a: a * (p + q), b: -a * p * q };
      const g = fitPlane([...pts, [0, 0], [0, l.b]]);
      const c = g.parab('f', a),
        s = g.line('l', l.a, l.b, { pen: 'e' });
      const dots = pts.map((v, i) => dotp(`d${i}`, v));
      const tags: El[] = pts.map((v, i) => ptTag(g, `p${i}`, v, label(v, 'AB'[i]), { avoid: [c, ...s, ...dots] }));
      const n = nameCurve(g, 'n', c, 'y=ax^2', { avoid: [...dots, ...tags, ...s] });
      const sc = g.scene([c, ...s, ...dots, ...tags, ...n, ...nameLine(g, 'm', l, 'y=mx+n', { pen: 'e', avoid: [...tags, ...n, ...dots, c] })], '交点');
      assert.deepEqual(sceneProblems(sc), [], `a=${a} x=${p},${q}`);
    }
});
