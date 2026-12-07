/* 旧版（legacy/equation-step.html）と新しいエンジンが、同じ入力から同じ結果を出すことを確かめる。
 * エンジンを書きかえたときに「途中式や文言がこっそり変わっていないか」を見張るための試験。 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { makeGenerator, type Level } from '../src/steps/equation/generate.ts';
import { resetIds, type Equation } from '../src/steps/equation/model.ts';
import { parseEquation, UserError } from '../src/steps/equation/parse.ts';
import { renderEq, renderExpr } from '../src/steps/equation/render.ts';
import { solveSteps, type Solution } from '../src/steps/equation/steps.ts';
import { buildWhy, numlineSVG } from '../src/steps/equation/why.ts';
import { J, loadLegacy, makeInputFuzzer, makeRng, type Legacy } from './helpers.ts';

/** 途中式のすべての行について、描画（HTML）と「なぜ？」が旧版と同じか */
function compareViews(legacy: Legacy, a: any, b: Solution, tag: string): void {
  for (let si = 0; si < b.S.length; si++) {
    assert.equal(renderEq(b.S[si].eq), legacy.renderEq(a.S[si].eq), `${tag} 行${si} の描画`);
    const wa = legacy.buildWhy(a, si),
      wb = buildWhy(b, si);
    assert.deepStrictEqual(J(wb), J(wa), `${tag} 行${si} の「なぜ？」`);
    wb.blocks.forEach((blk, i) => {
      if ('html' in blk) return;
      if ('expr' in blk) assert.equal(renderExpr(blk.expr), legacy.renderExpr(wa.blocks[i].expr), `${tag} 行${si} なぜ${i}`);
      else assert.equal(renderEq(blk.eq), legacy.renderEq(wa.blocks[i].eq), `${tag} 行${si} なぜ${i}`);
    });
    if (wb.numline) assert.equal(numlineSVG(wb.numline), legacy.numlineSVG(wa.numline), `${tag} 行${si} 数直線`);
  }
}

test('ランダム出題：同じ種から、旧版と同じ問題・途中式・描画・「なぜ？」が出る', () => {
  const rngA = makeRng(),
    rngB = makeRng();
  const legacy = loadLegacy(rngA);
  resetIds();
  const gen = makeGenerator(rngB);
  for (let seed = 1; seed <= 1500; seed++) {
    for (const lv of [1, 2, 3, 4] as Level[]) {
      rngA.seed(seed * 8 + lv);
      rngB.seed(seed * 8 + lv);
      const a = legacy.generate(lv),
        b = gen.generate(lv);
      const tag = `seed=${seed} lv=${lv}`;
      assert.deepStrictEqual(J(b), J(a), tag);
      compareViews(legacy, a.sol, b.sol, tag);
    }
  }
});

test('問題を入力：ランダムな式で、旧版と同じ読みとり結果・同じエラー文言・同じ途中式になる', () => {
  const legacy = loadLegacy(Math.random);
  resetIds();
  const fz = makeInputFuzzer(makeRng(20261207));
  const mut = makeRng(99);
  let solved = 0,
    userErrors = 0;
  const messages = new Set<string>();
  for (let n = 0; n < 12000; n++) {
    let L = fz.side(),
      R = fz.side();
    if (mut() < 0.35) L = fz.mutate(L);
    if (mut() < 0.2) R = fz.mutate(R);
    const tag = `#${n} ${JSON.stringify({ L, R })}`;

    let ea: any = null,
      eb: unknown = null,
      qa: any = null,
      qb: Equation | null = null;
    try {
      legacy.edFill(J(L), J(R));
      qa = legacy.edParse();
    } catch (e) {
      ea = e;
    }
    try {
      qb = parseEquation(J(L), J(R));
    } catch (e) {
      eb = e;
    }
    if (ea || eb) {
      assert.ok(ea && eb, `片方だけがエラー ${tag}: 旧=${ea && ea.message} 新=${eb instanceof Error ? eb.message : eb}`);
      assert.equal(eb instanceof UserError, !!ea.user, `エラーの種類 ${tag}`);
      if (ea.user) {
        assert.equal((eb as Error).message, ea.message, `エラー文言 ${tag}`);
        messages.add(ea.message);
        userErrors++;
      }
      /* 例外で止まった場所によって、項の番号の進み方がずれることがあるので合わせ直す */
      resyncIds(legacy);
      continue;
    }
    assert.deepStrictEqual(J(qb), J(qa), `読みとり ${tag}`);
    const sa = legacy.solveSteps(qa),
      sb = solveSteps(qb!);
    assert.deepStrictEqual(J(sb), J(sa), `途中式 ${tag}`);
    compareViews(legacy, sa, sb, tag);
    solved++;
  }
  assert.ok(solved > 5000, `解けた式が少なすぎる: ${solved}`);
  assert.ok(userErrors > 1000, `エラーになる式が少なすぎる: ${userErrors}`);
  /* 入力エラーの文言を、ひととおり通っていること */
  assert.ok(messages.size >= 12, `通ったエラー文言が少ない: ${[...messages].join(' / ')}`);
});

/** 旧版と新版の「項の番号」をそろえ直す（1つ式を読ませて、番号の差を埋める） */
function resyncIds(legacy: Legacy): void {
  legacy.edFill('x', '1');
  const a = legacy.edParse();
  const next = parseInt(String(a.L[0].id).slice(1), 10);
  /* 旧版は x に next、1 に next+1 を振った。新版も次の番号が next+2 になるようにする */
  resetIds(next + 1);
}
