/* 途中式そのものの正しさを、たくさんの問題で機械的に確かめる（新しいエンジンだけで完結する試験）。
 * 新しいステップを作るときも、同じ考え方の試験を出荷条件にする。 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Q, gcd, qeq } from '../src/core/rational.ts';
import { FALLBACK, makeGenerator, type Level } from '../src/steps/equation/generate.ts';
import { evalSum, solveLin, type Equation } from '../src/steps/equation/model.ts';
import { parseEquation, UserError } from '../src/steps/equation/parse.ts';
import { eqText } from '../src/steps/equation/render.ts';
import { solveSteps, type Solution } from '../src/steps/equation/steps.ts';
import { FULL, J, chars, frac, makeInputFuzzer, makeRng } from './helpers.ts';

/* ふだんは速く（各レベル1万問）、`npm run test:full` では出荷条件の10万問（各レベル2.5万問）を回す */
const PER_LEVEL = FULL ? 25000 : 10000;
const INPUTS = FULL ? 100000 : 30000;

/** 途中式が満たすべき性質。破っていたら理由の一覧を返す。 */
export function violations(eq0: Equation, sol: Solution): string[] {
  const errs: string[] = [];
  const r0 = solveLin(eq0);
  if (r0.none) return ['解が1つに決まらない式'];
  /* 1. どの行でも、解は元の式と同じ（＝等式をこわす変形をしていない） */
  sol.S.forEach((s, i) => {
    const r = solveLin(s.eq);
    if (r.none || !qeq(r.x, r0.x)) errs.push(`行${i}「${s.label}」で解が変わった`);
  });
  /* 2. 最後の答えが正しい */
  if (sol.res.none || !qeq(sol.res.x, r0.x)) errs.push('最後の答えがちがう');
  /* 3. 最後の行は「x = 数」か「x = これ以上約分できない分数」 */
  const last = sol.S[sol.S.length - 1].eq;
  const l0 = last.L[0],
    R0 = last.R[0];
  const lOk = last.L.length === 1 && l0.k === 'x' && l0.s === 1 && qeq(l0.c, Q(1));
  const rOk =
    last.R.length === 1 &&
    (R0.k === 'n' ||
      (R0.k === 'fq' && R0.n.s === 1 && R0.d.s === 1 && !R0.n.u && !R0.n.memo && R0.n.v.d === 1 && R0.d.v.d === 1 && R0.d.v.n > 1 && gcd(R0.n.v.n, R0.d.v.n) === 1));
  if (!lOk || !rOk) errs.push('最後の行が「x = 数」の形になっていない');
  /* 4. たしかめ算：元の式に代入すると左右が等しい */
  if (!qeq(evalSum(eq0.L, r0.x), evalSum(eq0.R, r0.x))) errs.push('代入しても左右が等しくならない');
  /* 5. 行とまとまりの対応がこわれていない */
  sol.S.forEach((s, i) => {
    if (!sol.G[s.g]) errs.push(`行${i} のまとまりがない`);
  });
  if (sol.S[sol.S.length - 1].mid) errs.push('最後の行が「動きの途中」になっている');
  return errs;
}

test(`ランダム出題：各レベル${PER_LEVEL}問、すべての行で等式が保たれ、正しい答えで終わる`, () => {
  const rng = makeRng(1);
  const gen = makeGenerator(rng);
  for (const lv of [1, 2, 3, 4] as Level[]) {
    const fb = eqText(FALLBACK[lv]());
    const seen = new Set<string>();
    let fallback = 0,
      maxLines = 0;
    for (let i = 0; i < PER_LEVEL; i++) {
      const { eq, sol } = gen.generate(lv);
      const key = eqText(eq);
      seen.add(key);
      if (key === fb) fallback++;
      const errs = violations(eq, sol);
      assert.deepEqual(errs, [], `Lv${lv} ${key}`);
      maxLines = Math.max(maxLines, sol.S.filter((s) => !s.mid).length);
    }
    assert.ok(fallback <= Math.ceil((5 * PER_LEVEL) / 10000), `Lv${lv}: 予備の問題に落ちすぎ (${fallback})`);
    assert.ok(seen.size > 3000, `Lv${lv}: 問題の種類が少ない (${seen.size})`);
    assert.ok(maxLines <= 14, `Lv${lv}: 途中式が長すぎる (${maxLines}行)`);
  }
});

test(`問題を入力：ランダムな式${INPUTS}本、読めた式はすべて正しく解ける`, () => {
  const fz = makeInputFuzzer(makeRng(7));
  let solved = 0;
  for (let i = 0; i < INPUTS; i++) {
    const L = fz.side(),
      R = fz.side();
    let eq: Equation;
    try {
      eq = parseEquation(J(L), J(R));
    } catch (e) {
      assert.ok(e instanceof UserError, `読みとりで想定外の例外: ${(e as Error).message} ${JSON.stringify({ L, R })}`);
      continue;
    }
    assert.deepEqual(violations(eq, solveSteps(eq)), [], eqText(eq));
    solved++;
  }
  assert.ok(solved > INPUTS * 0.83, `解けた式が少ない: ${solved}`);
});

test('問題を入力：代表的な式と、ていねいなエラー文言', () => {
  const ok: [string, string, string][] = [
    ['2(x+3)', '10', '2'],
    ['-(x-3)', '5', '−2'],
    ['0.5x+1', '2', '2'],
    ['3', 'x', '3'],
    ['5-2x', '1', '2'],
    ['x-x+x', '2', '2'],
    ['2*3x', '12', '2'],
    ['10x', '0', '0'],
    ['1.5(x-2)', '0.3x', '5/2'],
  ];
  for (const [l, r, x] of ok) {
    const eq = parseEquation(chars(l), chars(r));
    const sol = solveSteps(eq);
    assert.deepEqual(violations(eq, sol), [], `${l}=${r}`);
    assert.ok(!sol.res.none);
    const v = sol.res.x;
    assert.equal(v.d === 1 ? String(v.n).replace('-', '−') : `${v.n < 0 ? '−' : ''}${Math.abs(v.n)}/${v.d}`, x, `${l}=${r}`);
  }
  /* 分数の入力 */
  const f1 = parseEquation([frac('2x+3', '4')], [...chars('x-'), frac('1', '2')]);
  assert.equal(eqText(f1), '(2x + 3)/4 = x − 1/2');
  assert.deepEqual(violations(f1, solveSteps(f1)), []);

  const bad: [string, string, string][] = [
    ['3x', '3x+1', 'この方程式には解がありません'],
    ['2x+1', '2x+1', 'x にどんな数を入れても成り立つ式です（解はすべての数）'],
    ['x*x', '4', 'x×x のような式は、まだあつかえません（一次方程式のみ）'],
    ['3/x', '1', 'x でわる式は、まだあつかえません'],
    ['7', '7', 'x が入っていません'],
    ['x/0', '1', '0 でわることはできません'],
    ['x+', '1', '式が ＋ や − で終わっています'],
    ['(x+1', '3', 'かっこが閉じていません'],
    ['x', '', '右辺が空です'],
    ['1.2.3x', '1', '小数点の位置を確認してください'],
  ];
  for (const [l, r, msg] of bad) {
    assert.throws(
      () => parseEquation(chars(l), chars(r)),
      (e: unknown) => e instanceof UserError && e.message === msg,
      `${l}=${r}`,
    );
  }
});
