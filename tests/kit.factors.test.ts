/* 因数分解の共通の手（src/kit/factors.ts）。答えは、エンジンの計算を使わず、数を入れた値が同じになるかで確かめる。 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { UserError } from '../src/core/step.ts';
import { steps } from '../src/kit/build.ts';
import { abFig, Factor, factorOf, facMx, pairsOf, pairSteps, tileOk, tileScene } from '../src/kit/factors.ts';
import { sceneProblems } from '../src/figure/scene.ts';
import { lintSolution } from '../src/kit/lint.ts';
import { eq, lineText } from '../src/kit/line.ts';
import type { KitSolution } from '../src/kit/theme.ts';

/** 記法の式の値（JavaScript の式に書きかえて計算する） */
export function valueAt(s: string, env: Record<string, number>): number {
  const t = s
    .replace(/#[a-z]\{([^{}]*)\}/g, '$1')
    .replace(/[−]/g, '-')
    .replace(/×/g, '*')
    .replace(/\\\{/g, '(')
    .replace(/\\\}/g, ')')
    .replace(/\[([^[\]/]+)\/([^[\]/]+)\]/g, '(($1)/($2))')
    .replace(/\^\{?(\d+)\}?/g, '**$1')
    .replace(/([0-9a-z)])(?=[a-z(])/g, '$1*')
    .replace(/(\))(?=\d)/g, '$1*')
    .replace(/[a-z]/g, (v) => `(${env[v]})`)
    /* −3**2 を JavaScript が読めるように */
    .replace(/(^|[(+*-])-/g, '$1(-1)*');
  return Number(new Function(`return ${t}`)());
}
const ENVS = [
  { x: 3, y: 5, z: 2, a: 7, b: 4, c: 11, m: 6 },
  { x: -2, y: 1.5, z: -3, a: 0.5, b: -6, c: 2, m: 9 },
  { x: 1.25, y: -4, z: 8, a: -3, b: 2.5, c: -1, m: 0.2 },
];
const sameValue = (a: string, b: string): void => {
  for (const e of ENVS) assert.ok(Math.abs(valueAt(a, e) - valueAt(b, e)) < 1e-6, `${a} と ${b} の値がちがう（${valueAt(a, e)}、${valueAt(b, e)}）`);
};
function full(s: string, o: { fold?: string } = {}): { F: Factor; sol: KitSolution } {
  const b = steps(),
    F = new Factor(b, s, { fig: !o.fold, ...o });
  b.start(F.line(), { label: '問題の式', desc: '式', goal: '目的', fig: F.fig() });
  F.run();
  return { F, sol: b.done({ answer: F.answer, check: F.check() }) };
}

const CASES: [string, string][] = [
  ['ax+ay', 'a(x+y)'],
  ['6x^2y-9xy^2', '3xy(2x-3y)'],
  ['4a^2-2a', '2a(2a-1)'],
  ['x^2+7x+10', '(x+2)(x+5)'],
  ['x^2-5x+6', '(x-2)(x-3)'],
  ['x^2+2x-15', '(x-3)(x+5)'],
  ['x^2-x-12', '(x+3)(x-4)'],
  ['x^2+10x+25', '(x+5)^2'],
  ['4x^2-12x+9', '(2x-3)^2'],
  ['9a^2-6ab+b^2', '(3a-b)^2'],
  ['x^2-49', '(x+7)(x-7)'],
  ['9x^2-25y^2', '(3x+5y)(3x-5y)'],
  ['25-y^2', '(5+y)(5-y)'],
  ['x^2+5xy+6y^2', '(x+2y)(x+3y)'],
  ['2x^2-8x-10', '2(x+1)(x-5)'],
  ['ax^2-ax-6a', 'a(x+2)(x-3)'],
  ['ax^2-9a', 'a(x+3)(x-3)'],
  ['-x^2+5x-6', '-(x-2)(x-3)'],
  ['x^4-16', '(x^2+4)(x+2)(x-2)'],
  ['x^4-2x^2+1', '(x+1)^2(x-1)^2'],
  ['(x+y)^2-3(x+y)-10', '(x+y+2)(x+y-5)'],
  ['(x-3)(x+4)-8', '(x-4)(x+5)'],
  ['xy-x-y+1', '(y-1)(x-1)'],
  ['x^2-y^2+2y-1', '(x+y-1)(x-y+1)'],
  ['x^2+2x+1-y^2', '(x+y+1)(x-y+1)'],
  ['(x+1)^2-(y-2)^2', '(x+y-1)(x-y+3)'],
  ['a(x-y)-b(y-x)', '(x-y)(a+b)'],
  ['2x^2+7x+3', '(2x+1)(x+3)'],
  ['[1/4]x^2-[1/9]', '([1/2]x+[1/3])([1/2]x-[1/3])'],
  ['x^2+x+[1/4]', '(x+[1/2])^2'],
  ['(2x+4)^2', '4(x+2)^2'],
  ['x^2+9', 'x^2+9'],
  ['2x^2+6x+8', '2(x^2+3x+4)'],
  ['(x+y)(x+y-3)-10', '(x+y+2)(x+y-5)'],
  ['(x-1)^2+4(x-1)+3', 'x(x+2)'],
  ['4x^2+9', '4x^2+9'],
];

test('因数分解の手：いろいろな形が、決まった答えになり、値も変わらない', () => {
  for (const [s, a] of CASES) {
    const { F, sol } = full(s);
    assert.equal(F.result, a, s);
    sameValue(s, a);
    assert.deepEqual(lintSolution(sol), [], s);
  }
});
test('因数分解の手：1まとまり（fold）でも、同じ答えになる', () => {
  for (const [s, a] of CASES) {
    const { F, sol } = full(s, { fold: '左辺を因数分解する' });
    assert.equal(F.result, a, s);
    assert.equal(sol.G.length, 2, s);
    assert.deepEqual(
      lintSolution(sol).filter((x) => !x.includes('なぜ')),
      [],
      s,
    );
    assert.ok(sol.S.every((x) => !x.fig));
  }
});
test('因数分解の手：line を渡すと、どの行もその形になる（二次方程式の左辺）', () => {
  const b = steps(),
    F = new Factor(b, 'x^2-5x+6', { fold: '左辺を因数分解する', line: (m) => eq(m, '0') });
  b.start(eq('x^2-5x+6', '0'), { label: '問題の式', desc: '式' });
  const f = F.run();
  const sol = b.done({ answer: '' });
  assert.ok(sol.S.every((s) => s.lines.every((l) => l.kind === 'eq' && /= 0$/.test(lineText(l)))));
  assert.deepEqual(
    f.fs.map((x) => x.ts.map((t) => t.c.n)),
    [
      [1, -2],
      [1, -3],
    ],
  );
});
test('因数分解の手：でたらめに作った積を展開した式が、もとの値にもどる', () => {
  for (let p = -9; p <= 9; p++)
    for (let q = -9; q <= 9; q++) {
      if (!p || !q || p === -q) continue;
      const n = (v: number): string => (v < 0 ? `${v}` : `+${v}`),
        s = `x^2${p + q === 1 ? '+x' : p + q === -1 ? '-x' : `${n(p + q)}x`}${n(p * q)}`;
      const r = facMx(factorOf(s));
      assert.match(r, /^\(.*\)/, s);
      sameValue(s, r);
      sameValue(`(x${n(p)})(x${n(q)})`, r);
    }
});
test('2つの数をさがす：組の表と、見つからないとき', () => {
  for (let b = -14; b <= 14; b++)
    for (let c = -36; c <= 36; c++) {
      if (!c) continue;
      const P = pairsOf(b, c);
      for (const [p, q] of P.rows) assert.equal(p * q, c);
      /* すべての整数の組を、しらみつぶしに調べて、あるかないかをくらべる */
      let any = false;
      for (let p = -40; p <= 40; p++) if (p * (b - p) === c) any = true;
      assert.equal(P.pick >= 0, any, `${b}, ${c}`);
      if (any) assert.equal(P.rows[P.pick][0] + P.rows[P.pick][1], b);
      assert.deepEqual(sceneProblems(abFig({ b, c }, { rows: 7, sums: 7, hit: true, fill: true, rect: true, noFoot: !any })), []);
      if (any && tileOk(b, c)) for (const st of ['loose', 'rect'] as const) assert.deepEqual(sceneProblems(tileScene(b, c, ...P.rows[P.pick], st)), []);
    }
  const b = steps();
  b.start([], { label: 'はじめ', desc: '文', goal: '目的', fig: abFig({ b: 5, c: 8 }, { noFoot: true }) });
  assert.equal(pairSteps(b, 5, 8, { fig: (st) => abFig({ b: 5, c: 8 }, { ...st, noFoot: true }) }), null);
});
test('因数分解の手：できない形は、画面に出せる文で断る', () => {
  for (const s of ['x', '2(x+3)', '3x+5y', 'x^3+8', 'x^4+4', 'x-x', 'x^6-1', '(x^2+4x)÷x', 'x^2+3xy+2y^2+4x+7y+3']) assert.throws(() => full(s), UserError, s);
});

test('因数分解の手：同じ種類の項が残っている式は、先にまとめてから進む', () => {
  for (const [q, a] of [
    ['2x+3x+x^2+6', '(x+2)(x+3)'],
    ['3x+2y-x', '2(x+y)'],
    ['x^2+x+x^2', 'x(2x+1)'],
  ] as const)
    assert.equal(facMx(factorOf(q)), a, q);
  assert.throws(() => factorOf('2x+3x'), UserError);
});
