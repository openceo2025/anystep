/* 三平方の定理の共通の手：答えを JavaScript の Math.sqrt と、途中の等式を数にして確かめる。 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Q } from '../src/core/rational.ts';
import { sceneProblems } from '../src/figure/scene.ts';
import { steps } from '../src/kit/build.ts';
import { ctr, lineText, type Line } from '../src/kit/line.ts';
import { lintSolution } from '../src/kit/lint.ts';
import { fourFig, hypOf, legOf, lenNum, lenOf, powMx, pythag, rootLen, special, squaresOn, type Part, type Side } from '../src/kit/pythag.ts';
import { sameValue } from '../src/kit/value.ts';
import { rroot } from '../src/math/radical.ts';
import { mText } from '../src/math/m.ts';

/** 途中の行の = の両辺を、数にする（分からない辺 x に、答えを入れる） */
function val(s: string, x: number): number {
  const t = s
    .replace(/\s/g, '')
    .replace(/√\(/g, 'Math.sqrt(')
    .replace(/√([\d.]+)/g, 'Math.sqrt($1)')
    .replace(/²/g, '**2')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/x/g, `(${x})`)
    .replace(/(\d|\))(?=Math|\()/g, '$1*');
  return Number(new Function(`return ${t}`)());
}
const check = (l: Line, x: number): void => {
  if (l.kind !== 'eq' || lineText(l).includes(':')) return;
  const a = val(mText(l.L), x),
    b = val(mText(l.R), x);
  assert.ok(Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(a)), `${lineText(l)}（x=${x}）：${a} と ${b}`);
};

test('pythag：どの辺が分からなくても、答えと途中の等式が正しい', () => {
  const vs: { v: Side['v']; s?: string }[] = [{ v: 3 }, { v: 4 }, { v: 1 }, { v: 5 }, { v: 12 }, { v: 7 }, { v: Q(5, 2) }, { v: Q(3, 2), s: '1.5' }, { v: rroot(3) }, { v: rroot(5, 2) }, { v: rroot(3), s: '√{3}' }];
  let n = 0;
  for (const p of vs)
    for (const q of vs)
      for (const u of [0, 1, 2]) {
        const [m, k] = [lenNum(p.v!), lenNum(q.v!)];
        if (u !== 2 && k <= m + 1e-9) continue;
        const legs: [Side, Side] = u === 2 ? [{ n: 'a', ...p }, { n: 'b', ...q }] : u === 0 ? [{ n: 'x' }, { n: 'a', ...p }] : [{ n: 'a', ...p }, { n: 'x' }];
        const b = steps();
        b.start(ctr('1'), { label: 'a', goal: 'a', desc: 'a' });
        const x = pythag(b, { legs, hyp: u === 2 ? { n: 'x' } : { n: 'c', ...q }, fold: (n & 1) === 1 });
        const want = u === 2 ? Math.hypot(m, k) : Math.sqrt(k * k - m * m);
        assert.ok(Math.abs(lenNum(x) - want) < 1e-9, `${m} ${k} ${u}：${x.s}`);
        const sol = b.done({ answer: '$1$', check: 'a' });
        assert.deepEqual(lintSolution(sol).filter((y) => !y.includes('図')), []);
        for (const s of sol.S.slice(1)) s.lines.forEach((l) => check(l, want));
        for (const g of sol.G) for (const z of g.quiz ?? []) for (const y of z.ng) assert.equal(sameValue(z.ok, y.a), '', `${z.ok} / ${y.a}`);
        n++;
      }
  assert.ok(n > 150);
});

test('special：比の計算が正しい', () => {
  const R: Record<Part, number> = { '1': 1, '√2': Math.SQRT2, '√3': Math.sqrt(3), '2': 2 };
  for (const [t, ps] of [['45', ['1', '√2']], ['30', ['1', '√3', '2']]] as [('45' | '30'), Part[]][])
    for (const k of ps)
      for (const w of ps)
        for (const v of [lenOf(6), lenOf(5), lenOf(rroot(3, 2)), lenOf(rroot(2)), lenOf(Q(3, 2))]) {
          if (k === w && t === '30') continue;
          const b = steps();
          b.start(ctr('1'), { label: 'a', goal: 'a', desc: 'a' });
          const x = special(b, { t, known: { n: 'AB', part: k, v }, want: { n: 'x', part: w } });
          assert.ok(Math.abs(lenNum(x) - (lenNum(v) * R[w]) / R[k]) < 1e-9, `${t} ${k}→${w} ${v.s}：${x.s}`);
          const sol = b.done({ answer: '$1$', check: 'a' });
          if (k !== w) assert.deepEqual(lintSolution(sol), []);
          for (const s of sol.S.slice(1)) s.lines.forEach((l) => check(l, lenNum(x)));
          for (const g of sol.G) for (const z of g.quiz ?? []) for (const y of z.ng) assert.equal(sameValue(z.ok, y.a), '', `${z.ok} / ${y.a}`);
        }
});

test('値だけの関数・書き方', () => {
  assert.equal(hypOf(3, 4).s, '5');
  assert.equal(hypOf(3, 6).s, '3√{5}');
  assert.equal(legOf(4, 2).s, '2√{3}');
  assert.equal(rootLen(Q(25, 4)).s, '[5/2]');
  assert.equal(rootLen(Q(25, 4), true).s, '2.5');
  assert.equal(powMx('5'), '5^2');
  assert.equal(powMx('2√{3}'), '(2√{3})^2');
  assert.throws(() => pythag(steps(), { legs: [{ n: 'x' }, { n: 'a', v: 5 }], hyp: { n: 'c', v: 3 } }));
});

test('図：文字が重ならない。小さい正方形2つの面積の合計は、大きい正方形と同じ', () => {
  const area = (p: readonly (readonly [number, number])[]): number => Math.abs(p.reduce((s, q, i) => s + q[0] * p[(i + 1) % p.length][1] - q[1] * p[(i + 1) % p.length][0], 0)) / 2;
  for (const [a, b] of [[3, 4], [4, 3], [5, 12], [1, 1], [1, 9], [20, 2]])
    for (const st of [0, 1, 2, 3] as const) {
      const s = squaresOn({ a, b, st, sides: ['3', '4', 'x'], areas: ['9', '16', 'x^2'], alt: 'a' });
      assert.deepEqual(sceneProblems(s), [], `${a} ${b} ${st}`);
      if (st === 3) {
        const ps = new Map(s.els.flatMap((e) => (e.k === 'poly' ? [[e.id, area(e.p)] as const] : [])));
        const sum = ['sqs', 'p1', 'p2', 'p3', 'p4'].reduce((x, i) => x + ps.get(i)!, 0);
        assert.ok(Math.abs(sum - ps.get('sqh')!) < 1e-6, `${a} ${b}：${sum} ${ps.get('sqh')}`);
      }
    }
  /* plain：斜辺がどれかを聞く前の図は、どの辺にも色がつかない */
  const pens = (plain: boolean): string[] => squaresOn({ a: 3, b: 4, st: 0, sides: ['3', '4', 'x'], plain, alt: 'a' }).els.flatMap((e) => ('pen' in e && e.pen && e.pen !== 'k' ? [e.pen] : []));
  assert.deepEqual(pens(true), []);
  assert.ok(pens(false).includes('b'));
  for (const st of [0, 1, 2] as const) assert.deepEqual(sceneProblems(fourFig(st)), []);
});
