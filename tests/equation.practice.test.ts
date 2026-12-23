/* 方程式STEP の「やってみる」と「まとめ」を、画面なしで確かめる。
 *
 * いちばん大事なのは「まちがいの選択肢が、本当にまちがいか」。正しい式を×にしてしまうと、子どもが正しい考えを
 * 自分から捨ててしまう。そこで、ランダムな問題をたくさん作り、もとの式の解と必ずくらべる。 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { qeq } from '../src/core/rational.ts';
import type { Scene } from '../src/figure/scene.ts';
import { richText } from '../src/math/m.ts';
import { decodeNodes, encodeNodes } from '../src/steps/equation/codec.ts';
import { makeGenerator, type Level } from '../src/steps/equation/generate.ts';
import { solveLin, type Equation } from '../src/steps/equation/model.ts';
import { parseEquation } from '../src/steps/equation/parse.ts';
import { points } from '../src/steps/equation/points.ts';
import { BUGS, practice, practiceView, type Bug } from '../src/steps/equation/practice.ts';
import { eqText } from '../src/steps/equation/render.ts';
import { solveSteps } from '../src/steps/equation/steps.ts';
import { FULL, makeInputFuzzer, makeRng } from './helpers.ts';

const N = FULL ? 3000 : 500;
const parse = (code: string): Equation => {
  const n = decodeNodes(code)!;
  return parseEquation(n.L, n.R);
};
/** そのレベルの問題を、種つきで作る（いつも同じ問題で確かめる） */
const made = (lv: Level, seed: number): Equation => makeGenerator(makeRng(seed)).generate(lv).eq;
/** めったに出題されない形（答えが 0 など） */
const RARE = ['3xE0', '-2xE0', '4xP5E5', '6x-2E3x-2'];
const found = new Set<Bug>();
function check(eq: Equation): void {
  const sol = solveSteps(eq),
    root = solveLin(eq),
    name = eqText(eq);
  sol.G.forEach((g, gi) => {
    for (const q of practice(eq, sol, gi)) {
      const at = `${name} の「${g.label}」`;
      const show = (c: { say?: string; eq?: Equation }): string => c.say ?? eqText(c.eq!);
      const all = [q.ok, ...q.ng].map(show);
      assert.equal(new Set(all).size, all.length, `${at}：同じ選択肢がある ${all.join(' / ')}`);
      assert.ok(q.ng.length >= 1 && q.ng.length <= 3, `${at}：まちがいの数`);
      if (q.ok.eq) {
        const r = solveLin(q.ok.eq);
        assert.ok(!r.none && !root.none ? qeq(r.x, root.x) : r.none === root.none, `${at}：正解の式の解が、もとの式とちがう`);
      }
      for (const c of q.ng) {
        found.add(c.bug!);
        assert.ok(c.why.length > 5, `${at}：一言が無い`);
        assert.ok(!/undefined|NaN|\[object/.test(c.why + show(c)), `${at}：文がこわれている ${c.why}`);
        richText(c.why);
        if (!c.eq) continue;
        const r = solveLin(c.eq);
        if (!r.none && !root.none) assert.ok(!qeq(r.x, root.x), `${at}：まちがいのはずの ${eqText(c.eq)} が、正しい解になる`);
      }
    }
  });
}

test('やってみる：どのレベルの、どの手でも、まちがいの選択肢は本当にまちがい', () => {
  for (const lv of [1, 2, 3, 4] as Level[]) for (let i = 0; i < N; i++) check(made(lv, lv * 1e6 + i));
  for (const c of RARE) check(parse(c));
  const never = BUGS.filter((b) => !found.has(b));
  assert.deepEqual(never, [], '作ったのに、一度も出てこないまちがい');
});

test('やってみる：人が入力した式でも、こわれない', () => {
  const rng = makeRng(77),
    f = makeInputFuzzer(rng);
  let n = 0;
  for (let i = 0; i < N * 6; i++) {
    let eq: Equation;
    try {
      eq = parseEquation(f.side(), f.side());
      solveSteps(eq);
    } catch {
      /* 解けない式（x が無い、解なし など）は、入力の画面で止まる */
      continue;
    }
    n++;
    check(eq);
  }
  assert.ok(n > N, `調べた式が少ない（${n}）`);
});

test('やってみる：分母をはらう数は、まちがいのほうでは本当に分数が残る', () => {
  const eq = parse('F1V4ZxP1EF1V6Z');
  const sol = solveSteps(eq);
  const q = practice(eq, sol, 1)[0];
  assert.equal(richText(q.ok.say!), '両辺に 12 をかける');
  assert.deepEqual(q.ng.map((c) => richText(c.say!)), ['両辺に 6 をかける', '両辺に 4 をかける', '両辺に 10 をかける']);
});

test('やってみる：選択肢のならびは、開き直しても同じ。正解は1つだけ', () => {
  const eq = parse('5x-8E2xP4');
  const sol = solveSteps(eq);
  let asked = 0;
  sol.G.forEach((_, gi) => {
    const a = practiceView(eq, sol, gi),
      b = practiceView(eq, sol, gi);
    assert.deepEqual(a, b);
    for (const q of a) {
      asked++;
      assert.equal(q.choices.filter((c) => c.ok).length, 1);
      /* 動きに使う id が残っていると、途中式の行とまざって動いてしまう */
      for (const c of q.choices) assert.ok(!/data-id|<div/.test(c.html));
    }
  });
  assert.equal(asked, 3, '移項・まとめる・わる の3つ');
});

test('まとめ：例題は、どれも共有コードにできて、解ける', () => {
  const list = points.filter((p) => p.ex);
  assert.ok(list.length >= 5);
  for (const p of list) {
    const code = encodeNodes(p.ex!.f[0], p.ex!.f[1]);
    const r = solveLin(parse(code));
    assert.ok(!r.none, p.title);
    for (const s of [p.title, p.text, p.warn ?? '']) richText(s);
  }
  /* 動かせる図は、つまみをどこにしても描ける */
  for (const p of points) {
    if (!p.lab) continue;
    const v = Object.fromEntries(p.lab.params.map((q) => [q.id, q.init]));
    for (const q of p.lab.params)
      for (let x = q.min; x <= q.max; x += q.step) {
        const s: Scene = p.lab.scene({ ...v, [q.id]: x });
        assert.equal(new Set(s.els.map((e) => e.id)).size, s.els.length, `${p.title}：図の部品の id が重なっている`);
        richText(p.lab.say({ ...v, [q.id]: x }));
      }
  }
});
