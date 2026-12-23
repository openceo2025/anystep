/* 二次方程式を解く共通の手（src/kit/quad.ts）のテスト。
 * 答えは、解き方とは別に「もとの式に、ふつうの数を入れて、左辺と右辺が同じになるか」で確かめる。 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { UserError } from '../src/core/step.ts';
import { steps } from '../src/kit/build.ts';
import { lintSolution } from '../src/kit/lint.ts';
import { answerMx, pmMx, Quad, quadOf, sameQuad, type Method } from '../src/kit/quad.ts';
import { makeTools, seeded } from '../src/kit/rng.ts';
import { Q } from '../src/core/rational.ts';

/** 記法を、ふつうの数で計算する小さな計算機（部品の計算は使わない）。at は文字に入れる数 */
function num(s: string, at: Record<string, number> = {}): number {
  let i = 0;
  const sum = (): number => {
    let v = 0,
      sg = 1;
    if (s[i] === '-') (sg = -1), i++;
    else if (s[i] === '+') i++;
    v = sg * prod();
    while (s[i] === '+' || s[i] === '-') {
      const k = s[i++] === '-' ? -1 : 1;
      v += k * prod();
    }
    return v;
  };
  const prod = (): number => {
    let v = pow();
    while (i < s.length && !'+-)]}/'.includes(s[i])) {
      if (s[i] === '×') i++;
      v *= pow();
    }
    return v;
  };
  const pow = (): number => {
    const b = atom();
    return s[i] === '^' ? (i++, b ** atom()) : b;
  };
  const atom = (): number => {
    const c = s[i++];
    if (c === '(' || c === '{') {
      const v = sum();
      i++;
      return v;
    }
    if (c === '[') {
      const n = sum();
      i++;
      const d = sum();
      i++;
      return n / d;
    }
    if (c === '√') return Math.sqrt(atom());
    if (/\d/.test(c)) {
      let t = c;
      while (/[\d.]/.test(s[i] ?? '')) t += s[i++];
      return Number(t);
    }
    assert.ok(c in at, `読めない文字 ${c}（${s}）`);
    return at[c];
  };
  const v = sum();
  assert.equal(i, s.length, `読みのこし：${s}`);
  return v;
}
const near = (a: number, b: number): boolean => Math.abs(a - b) < 1e-6 * (1 + Math.abs(a));

function run(L: string, R: string, method: Method = 'auto', fold: boolean = false, v: string = 'x'): { q: Quad; n: number; used: Quad['used'] } {
  const q = new Quad(L, R, { v, fig: !fold });
  const b = steps();
  b.start(q.line(), { label: '問題の式', goal: '解を求める', desc: '式の形を見る', ...(fold ? {} : { fig: q.fig() }) });
  q.solve(b, { method, fold });
  const sol = b.done({ answer: q.answer, check: q.check(), doneGoal: 'できた！' });
  /* 「なぜ？」と問いの数は、使う単元の全体で見る約束なので、ここでは見ない */
  const bad = lintSolution(sol).filter((x) => !/少ない/.test(x));
  assert.deepEqual(bad, [], `${L}=${R} ${method}${fold ? ' fold' : ''}`);
  assert.equal(q.roots.xs.length, q.roots.nums.length);
  for (const x of q.roots.nums) assert.ok(near(num(L, { [v]: x }), num(R, { [v]: x })), `${L}=${R} に ${x} を入れると、成り立たない`);
  return { q, n: sol.S.length, used: q.used };
}

const LIST: [string, string, string][] = [
  ['x^2-7x+12', '0', '$x=3$、$x=4$'],
  ['x^2', '49', '$x=±7$'],
  ['x^2', '5x', '$x=0$、$x=5$'],
  ['4x^2-9', '0', '$x=±[3/2]$'],
  ['2(x-1)^2', '18', '$x=-2$、$x=4$'],
  ['(x+2)^2', '7', '$x=-2±√{7}$'],
  ['x^2+6x+9', '0', '$x=-3$'],
  ['2x^2-7x+4', '0', '$x=[7±√{17}/4]$'],
  ['x^2+2x-4', '0', '$x=-1±√{5}$'],
  ['2x^2+3x-5', '0', '$x=-[5/2]$、$x=1$'],
  ['x(x+3)', '10', '$x=-5$、$x=2$'],
  ['(x+1)(x-4)', '2x+2', '$x=-1$、$x=6$'],
  ['2x^2-12x+10', '0', '$x=1$、$x=5$'],
  ['(x-2)^2-3(x-2)-4', '0', '$x=1$、$x=6$'],
  ['[1/6]x^2-[1/2]x', '[2/3]', '$x=-1$、$x=4$'],
  ['0.1x^2+0.3x', '1', '$x=-5$、$x=2$'],
  ['-x^2+4x+5', '0', '$x=-1$、$x=5$'],
  ['10', 'x^2-3x', '$x=-2$、$x=5$'],
];
test('いろいろな形の式が解ける（答えの文も、教科書の書き方になる）', () => {
  for (const [L, R, a] of LIST) assert.equal(run(L, R).q.answer, a, `${L}=${R}`);
});

test('ほかの計算のとちゅうで使う（1まとまり）ときも、同じ解になる', () => {
  for (const [L, R, a] of LIST) assert.equal(run(L, R, 'auto', true).q.answer, a, `${L}=${R}`);
  assert.equal(run('t^2-5t', '6', 'auto', true, 't').q.answer, '$t=-1$、$t=6$');
});

test('解き方を指定できる。使えない解き方のときは、使える解き方で最後まで解く', () => {
  for (const m of ['root', 'factor', 'formula', 'square'] as const)
    for (const [L, R, a] of [...LIST.slice(0, 13), ['x^2+5x+3', '0', '$x=[-5±√{13}/2]$'] as const]) assert.equal(run(L, R, m).q.answer, a, `${L}=${R} ${m}`);
  assert.equal(run('x^2+5x+3', '0', 'factor').used, 'formula');
  assert.equal(run('x^2-7x+12', '0', 'formula').used, 'formula');
  assert.equal(run('x^2+4x-7', '0', 'square').used, 'square');
});

test('解がない・重なる・x² が消える式', () => {
  const kind = (L: string, R: string, m: Method = 'auto'): string => run(L, R, m).q.roots.kind;
  assert.equal(kind('x^2', '-4'), 'none');
  assert.equal(kind('x^2+x+1', '0'), 'none');
  assert.equal(kind('x^2+x+1', '0', 'square'), 'none');
  assert.equal(kind('x^2', '0'), 'one');
  assert.equal(kind('(x+3)^2', '0'), 'one');
  assert.equal(kind('x(x+2)', 'x^2+6'), 'line');
  assert.equal(kind('(x+1)^2', 'x^2+2x+1'), 'all');
  assert.equal(kind('x^2+1', 'x^2'), 'never');
});

test('分数の数の項が左辺にあっても、止まらない。えらんだ解き方を守る', () => {
  for (const m of ['auto', 'root', 'factor', 'formula', 'square'] as const) {
    assert.equal(run('x^2-[1/4]', '0', m).q.answer, '$x=±[1/2]$');
    assert.equal(run('x^2-[1/4]', '0', m, true).q.answer, '$x=±[1/2]$');
  }
  assert.equal(run('x^2', '9', 'formula').used, 'formula');
  assert.equal(run('x^2', '9', 'factor').used, 'factor');
});

test('解けない式は、画面に出してよい文で断る', () => {
  const no = (L: string, R: string): void =>
    assert.throws(
      () => new Quad(L, R),
      (e) => e instanceof UserError,
      `${L}=${R}`,
    );
  no('x^3', '2');
  no('[1/x]', '2');
  no('x^2+y', '2');
  no('√{2}x^2', '3');
});

test('でたらめな係数でも、4つの解き方が同じ解になり、代入すると成り立つ', () => {
  const t = makeTools(seeded('kit.quad'));
  for (let i = 0; i < 60; i++) {
    const a = t.pick([1, 1, 2, 3, -1, -2]),
      b = t.ri(-9, 9),
      c = t.ri(-9, 9);
    const L = `${a}x^2${b < 0 ? '' : '+'}${b}x${c < 0 ? '' : '+'}${c}`.replace(/(^|[+-])1x/g, '$1x').replace('+0x', '').replace(/\+0$/, '');
    const ans = answerMx(quadOf(a, b, c));
    const D = b * b - 4 * a * c;
    const kind = D < 0 ? 'none' : D === 0 ? 'one' : 'two';
    const m = t.pick(['auto', 'formula', 'factor', 'square'] as const);
    const { q } = run(L, '0', m, t.chance(0.4));
    assert.equal(q.roots.kind, kind, L);
    assert.equal(q.answer, D < 0 ? q.answer : ans, `${L} ${m}`);
    if (kind === 'two') {
      const [x, y] = q.roots.nums;
      assert.ok(x < y && near(x, Math.min((-b - Math.sqrt(D)) / (2 * a), (-b + Math.sqrt(D)) / (2 * a))), L);
    }
  }
});

test('答えの記法と、同じ方程式かどうかの判定', () => {
  assert.equal(pmMx(Q(0), Q(1, 3), 21), '±[√{21}/3]');
  assert.equal(pmMx(Q(-1, 2), Q(1, 2), 5), '[-1±√{5}/2]');
  assert.equal(sameQuad('$x^2-3x=0$', '$x(x-3)=0$'), true);
  assert.equal(sameQuad('$x^2-3x=0$', '$x^2+3x=0$'), false);
});
