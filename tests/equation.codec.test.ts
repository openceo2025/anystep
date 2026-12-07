/* 共有URLのコード：どんな式も「コードにして、戻すと、同じ式」になることを確かめる。 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decodeNodes, encodeEquation, encodeNodes, unparse } from '../src/steps/equation/codec.ts';
import { makeGenerator, type Level } from '../src/steps/equation/generate.ts';
import type { Equation } from '../src/steps/equation/model.ts';
import { parseEquation, UserError } from '../src/steps/equation/parse.ts';
import { eqText } from '../src/steps/equation/render.ts';
import { J, chars, frac, makeInputFuzzer, makeRng } from './helpers.ts';

/** 項の番号（id）をのぞいた形。番号は作るたびに変わるので、式の同じさは形で比べる。 */
const shape = (eq: Equation): unknown => JSON.parse(JSON.stringify(eq, (k, v) => (k === 'id' ? undefined : v)));
const SAFE = /^[0-9A-Za-z.-]+$/;

test('コードの例', () => {
  assert.equal(encodeNodes(chars('4x-9'), chars('11')), '4x-9E11');
  assert.equal(encodeNodes(chars('2(x+3)'), chars('10')), '2OxP3CE10');
  assert.equal(encodeNodes([frac('2x+3', '4')], [...chars('x-'), frac('1', '2')]), 'F2xP3V4ZEx-F1V2Z');
  assert.deepEqual(decodeNodes('4x-9E11'), { L: chars('4x-9'), R: chars('11') });
});

test('ランダム出題の問題：コードにして読み直すと、同じ形の同じ式になる', () => {
  const gen = makeGenerator(makeRng(3));
  for (const lv of [1, 2, 3, 4] as Level[]) {
    for (let i = 0; i < 8000; i++) {
      const { eq } = gen.generate(lv);
      const code = encodeEquation(eq);
      assert.match(code, SAFE, `URLに安全でない文字 ${code}`);
      assert.ok(code.length <= 80, `コードが長い ${code}`);
      const nodes = decodeNodes(code);
      assert.ok(nodes, `読めないコード ${code}`);
      const back = parseEquation(nodes.L, nodes.R);
      assert.deepEqual(shape(back), shape(eq), `Lv${lv} ${eqText(eq)} → ${code}`);
    }
  }
});

test('入力した式：ノード列は、こわれた式もふくめて、そのまま往復する', () => {
  const fz = makeInputFuzzer(makeRng(11));
  const mut = makeRng(12);
  for (let i = 0; i < 20000; i++) {
    let L = fz.side(),
      R = fz.side();
    if (mut() < 0.4) L = fz.mutate(L);
    if (mut() < 0.4) R = fz.mutate(R);
    /* こわし方によっては、コードにできない文字のならび（"1.5.2" など）もふくむ。それも往復できること */
    const code = encodeNodes(L, R);
    assert.match(code, SAFE);
    assert.deepEqual(decodeNodes(code), J({ L, R }), code);
  }
});

test('入力した式：読みとった式を書き直して読み直しても、同じ形になる', () => {
  const fz = makeInputFuzzer(makeRng(21));
  let n = 0;
  for (let i = 0; i < 20000; i++) {
    let eq: Equation;
    try {
      eq = parseEquation(fz.side(), fz.side());
    } catch (e) {
      assert.ok(e instanceof UserError);
      continue;
    }
    const u = unparse(eq);
    const back = parseEquation(u.L, u.R);
    assert.deepEqual(shape(back), shape(eq), eqText(eq));
    n++;
  }
  assert.ok(n > 15000);
});

test('おかしなコードは null になる（例外で止まらない）', () => {
  for (const bad of ['', 'E', 'abc', '4x-9', '4x=9', 'F1V2', 'F1Z2ZE1', '1E2E3', 'xE1Z', 'xE1V', '4x-9E11 ', '４x-9E11', 'x'.repeat(300) + 'E1']) {
    const r = decodeNodes(bad);
    if (bad === 'E') assert.deepEqual(r, { L: [], R: [] });
    else assert.equal(r, null, JSON.stringify(bad));
  }
  /* 分数の入れ子が深すぎるもの */
  assert.equal(decodeNodes('FFFF1V2ZV3ZV4ZV5ZE1'), null);
  assert.ok(decodeNodes('FFF1V2ZV3ZV4ZE1'));
  /* でたらめな文字列を大量に */
  const rng = makeRng(5);
  const alphabet = '0123456789xPTDOCFVZE-.Q= ';
  for (let i = 0; i < 20000; i++) {
    let s = '';
    const len = Math.floor(rng() * 14);
    for (let j = 0; j < len; j++) s += alphabet[Math.floor(rng() * alphabet.length)];
    const r = decodeNodes(s);
    if (r) assert.equal(encodeNodes(r.L, r.R), s);
  }
});
