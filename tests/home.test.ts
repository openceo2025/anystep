/* ホーム（テーマを選ぶページ）の、画面なしで確かめられる部分のテスト */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { READY, THEMES } from '../src/catalog.ts';
import { phrases } from '../src/core/phrase.ts';
import type { Rec } from '../src/core/rec.ts';
import { sceneProblems } from '../src/figure/scene.ts';
import { ART } from '../src/home/art.ts';
import { DEMO_H, DEMOS } from '../src/home/demo.ts';
import { homeHTML } from '../src/home/markup.ts';
import { due, recent } from '../src/home/review.ts';
import { makeFind, norm } from '../src/home/search.ts';
import { monthsOf } from '../src/home/when.ts';
import { YOMI } from '../src/home/yomi.ts';
import { mx, rich } from '../src/math/m.ts';

const KANJI = /[一-龥]/;

test('どの単元にも、カードの小さな図がある', () => {
  assert.deepEqual(
    THEMES.filter((t) => !ART[t.id]).map((t) => t.id),
    [],
  );
  /* 使っていない図（id の打ちまちがい）も見つける */
  assert.deepEqual(
    Object.keys(ART).filter((id) => !THEMES.some((t) => t.id === id)),
    [],
  );
  for (const [id, s] of Object.entries(ART)) assert.ok(!/NaN|undefined|Infinity/.test(s), id);
});

test('漢字の用語には、読みがながある', () => {
  const need = new Set(THEMES.flatMap((t) => [t.name, t.unit, ...t.words]).filter((w) => KANJI.test(w)));
  assert.deepEqual(
    [...need].filter((w) => !YOMI[w]),
    [],
  );
});

test('単元をさがす：名前・用語・読みがな・書き方のちがい・学年', () => {
  const find = makeFind(THEMES);
  const top = (q: string): string | undefined => find(q)[0]?.t.id;
  const ids = (q: string): string[] => find(q).map((h) => h.t.id);
  assert.equal(top('いこう'), 'equation');
  assert.equal(top('移項'), 'equation');
  assert.equal(find('移項')[0].word, '移項');
  assert.equal(top('えんしゅうかく'), 'circle');
  assert.equal(top('二次関数'), 'parabola');
  assert.equal(top('ルート'), 'root');
  assert.equal(top('ピタゴラス'), 'pythagoras');
  assert.equal(top('ｙ＝ａｘ＋ｂ'), 'linear');
  assert.equal(top('れんりつ'), 'simul');
  assert.deepEqual(ids('食塩水').sort(), ['word1', 'word2']);
  assert.ok(ids('中2 図形').every((id) => THEMES.find((t) => t.id === id)!.grade === 2));
  assert.deepEqual(ids(''), []);
  assert.deepEqual(ids('　 '), []);
  assert.deepEqual(ids('ぞうさん'), []);
  /* どの単元も、自分の名前でいちばん上に来る */
  for (const t of THEMES) assert.equal(top(t.name), t.id, t.name);
  /* 記号を打っても止まらない */
  for (const q of ['(', '[', '\\', '*', '.', '<b>', '√', '^']) find(q);
  assert.equal(norm('サンカクケイ'), norm('さんかくけい'));
});

test('習う時期の文字から、月を読む', () => {
  assert.deepEqual(monthsOf('4月'), [4]);
  assert.deepEqual(monthsOf('9〜10月'), [9, 10]);
  assert.deepEqual(monthsOf('12〜1月'), [12, 1]);
  assert.deepEqual(monthsOf('7〜9月'), [7, 8, 9]);
  assert.deepEqual(monthsOf('？'), []);
  for (const t of THEMES) assert.ok(monthsOf(t.when).length > 0, `${t.id} の when：${t.when}`);
});

test('そろそろ復習：クリアして7日たったレベルだけを、古い順にすすめる', () => {
  const r: Rec = {
    t: {
      a: { 1: [1, 3, 3, 100], 2: [1, 1, 1, 90] },
      b: { 1: [1, 1, 1, 80] },
      c: { 1: [5, 0, 0, 10] },
      d: { 1: [1, 2, 2, 70], 2: [1, 0, 0, 105] },
      gone: { 1: [1, 1, 1, 1] },
    },
    d: { 110: 2, 105: 3, 100: 7 },
  };
  const has = (id: string): boolean => id !== 'gone';
  assert.deepEqual(due(r, 110, has, 9), [
    { id: 'b', lv: 1, days: 30 },
    { id: 'a', lv: 2, days: 20 },
  ]);
  assert.equal(due(r, 110, has, 1).length, 1);
  assert.deepEqual(due({ t: {}, d: {} }, 110, has), []);
  assert.deepEqual(recent(r, 110), { today: 2, week: 5 });
});

test('文節で折り返す：文は変えず、「分の1」のような言葉を切らない', () => {
  for (const t of THEMES)
    for (const s of [t.name, t.desc]) {
      const p = phrases(s);
      assert.equal(p.join(''), s);
      for (const x of p) {
        /* カード（スマホでよこ163px）の1行に入る長さ。長いときは、catalog.ts の文を見直す */
        assert.ok([...x].length <= 11, `${t.id}：「${x}」が長すぎて、1行に入らない`);
        assert.ok(!/^[、。」）・]/.test(x), `${t.id}：行の頭が ${x[0]} になる`);
      }
    }
  assert.deepEqual(phrases('図にかいて、方程式をつくる'), ['図にかいて、', '方程式を', 'つくる']);
  assert.ok(phrases('錐はその3分の1').includes('3分の1'));
});

test('いちばん上の実演：図に問題がなく、言葉が1行に入る', () => {
  for (const d of DEMOS) {
    assert.ok(THEMES.some((t) => t.id === d.id), d.id);
    d.steps.forEach((s, i) => {
      const at = `${d.id} ${i + 1}つめ`;
      assert.deepEqual(sceneProblems(s.scene), [], at);
      assert.equal(s.scene.h, DEMO_H, at);
      if (s.tween) for (const t of [0, 0.3, 0.6, 1]) assert.deepEqual(sceneProblems(s.tween(t)), [], `${at} t=${t}`);
      rich(s.say);
      assert.ok([...s.say.replace(/[$^#{}]/g, '')].length <= 25, `${at}：「${s.say}」が長い`);
    });
  }
  mx('3x+5=20');
});

test('ホームの HTML：公開できる単元のカードが、学年・章ごとにぜんぶ出る', () => {
  const h = homeHTML();
  const ids = [...h.matchAll(/data-id="([a-z0-9]+)" href="\.\/([a-z0-9]+)\/"/g)].map((m) => {
    assert.equal(m[1], m[2]);
    return m[1];
  });
  assert.deepEqual([...ids].sort(), READY.map((t) => t.id).sort());
  /* 同じ id が2回出ない */
  const all = [...h.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(new Set(all).size, all.length);
  /* 書いてはいけない言葉（docs/PLAN.md の決定） */
  assert.ok(!/塾|教科書準拠|必ず(成績|点)/.test(h));
});
