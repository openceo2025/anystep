/* ホーム（テーマを選ぶページ）の、画面なしで確かめられる部分のテスト */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { READY, THEMES } from '../src/catalog.ts';
import { mixEnd, mixHref, mixOk, parseMix, pickMix, type Mix } from '../src/core/mix.ts';
import { phrases } from '../src/core/phrase.ts';
import { seeded } from '../src/kit/rng.ts';
import { KEEP_MISS, addMiss, dropMiss, parseMiss, type MissRec, type Rec } from '../src/core/rec.ts';
import { sceneProblems } from '../src/figure/scene.ts';
import { ART } from '../src/home/art.ts';
import { DEMO_H, DEMOS } from '../src/home/demo.ts';
import { kana, makeKindFind } from '../src/home/kinds.ts';
import { homeHTML } from '../src/home/markup.ts';
import { due, missed, recent } from '../src/home/review.ts';
import { makeFind, norm } from '../src/home/search.ts';
import { monthsOf } from '../src/home/when.ts';
import { YOMI } from '../src/home/yomi.ts';
import { kindIndex } from '../scripts/kinds.ts';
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

test('問題の型をさがす：問題に出てくる言葉から、数を入れる画面へ行ける', async () => {
  const index = await kindIndex();
  /* 公開できる単元は、どれも型が1つ以上ある。型の名前は URL に入る形（src/shell/route.ts） */
  assert.deepEqual(Object.keys(index).sort(), READY.map((t) => t.id).sort());
  for (const [id, ks] of Object.entries(index)) for (const [k, name] of ks) assert.ok(/^([a-z][a-z0-9]{0,19})?$/i.test(k) && name, `${id} の ${k}`);
  /* 軽いこと（さがしはじめたときに読む。1単元あたり 5KB まで） */
  assert.ok(JSON.stringify(index).length < READY.length * 5000);

  const find = makeKindFind(index);
  const top = (q: string): string => ((h) => (h ? `${h.t.id}/${h.k}` : ''))(find(q)[0]);
  assert.equal(top('有理化'), 'rootcalc/rat');
  assert.equal(top('ゆうりか'), 'rootcalc/rat');
  assert.match(top('丸太'), /^root(calc)?\//);
  assert.equal(top('正方形 1辺'), 'rootcalc/side');
  assert.deepEqual(find(''), []);
  assert.deepEqual(find('ぞうさん'), []);
  for (const q of ['(', '[', '\\', '*', '.', '<b>', '√', '^']) find(q);
  assert.equal(kana('二等辺三角形の角'), 'にとうへんさんかくけいのかく');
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

test('まちがえた問題：古い順にならび、もう一度まちがえると後ろへ、できたら消える。数の上限と、こわれた記録', () => {
  let m: MissRec = {};
  m = addMiss(m, 'signed', 'aC1', 1, 100);
  m = addMiss(m, 'signed', 'aC2', 2, 101);
  m = addMiss(m, 'signed', 'aC1', 1, 102);
  assert.deepEqual(m, { signed: [['aC2', 2, 101], ['aC1', 1, 102]] });
  assert.deepEqual(parseMiss(JSON.stringify(m)), m);
  assert.deepEqual(dropMiss(m, 'signed', 'aC2'), { signed: [['aC1', 1, 102]] });
  assert.deepEqual(dropMiss(dropMiss(m, 'signed', 'aC2'), 'signed', 'aC1'), {});
  assert.deepEqual(dropMiss(m, 'simul', 'aC2'), m);
  for (let i = 0; i < 30; i++) m = addMiss(m, 'signed', `x${i}`, 3, 110);
  assert.equal(m.signed.length, KEEP_MISS);
  assert.equal(m.signed.at(-1)![0], 'x29');
  /* いちばん前にまちがえたものがある単元。いまは無い単元の記録は使わない */
  const r: MissRec = { gone: [['a', 1, 1]], simul: [['b', 1, 50], ['c', 1, 60]], signed: [['d', 1, 40]] };
  assert.deepEqual(missed(r, (id) => id !== 'gone'), { id: 'signed', n: 1 });
  assert.equal(missed({}, () => true), null);
  assert.deepEqual(parseMiss('{"signed":[["<b>",1,1],["ok",2,3],[1,2,3],["z",12,1]],"BAD!":[["a",1,1]],"x":5}'), { signed: [['ok', 2, 3]] });
  assert.deepEqual(parseMiss('こわれた'), {});
  assert.deepEqual(parseMiss(null), {});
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

test('まぜて練習：えらんだ単元を、かたよらずに、続かないようにまぜる。レベルは、やさしい方から', () => {
  for (let i = 0; i < 200; i++) {
    const ids = ['a', 'b', 'c', 'd', 'e', 'f', 'g'].slice(0, 1 + (i % 7)),
      n = i % 2 ? 5 : 10;
    const l = pickMix(ids, [2, 3], n, seeded(`mix/${i}`));
    assert.equal(l.length, n);
    const times = ids.map((id) => l.filter((x) => x.id === id).length);
    assert.ok(Math.max(...times) - Math.min(...times) <= 1, `かたよっている：${times.join(',')}`);
    if (ids.length > 1) l.forEach((x, j) => assert.ok(!j || x.id !== l[j - 1].id, `同じ単元が続いている：${l.map((y) => y.id).join('')}`));
    assert.deepEqual([...l].sort((a, b) => a.lv - b.lv), l);
    assert.deepEqual([...new Set(l.map((x) => x.lv))], [2, 3]);
  }
  assert.deepEqual(pickMix([], [1], 5), []);
});
test('まぜて練習：置いてあったものが、こわれていたら使わない', () => {
  const m: Mix = { g: 2, ids: ['simul', 'linear'], lvs: [1, 2], list: [{ id: 'simul', lv: 1, code: 'eq.autoE1', r: 'o' }, { id: 'linear', lv: 2 }], i: 1 };
  assert.deepEqual(parseMix(JSON.stringify(m)), m);
  assert.equal(mixHref(m.list[1]), 'linear/?lv=2&m=t#mix');
  assert.equal(mixEnd(m), '?g=2#mix');
  assert.equal(mixEnd({ ...m, g: 1 }), '#mix');
  assert.equal(mixOk(m), 1);
  for (const bad of [null, '', '{', '[]', '{"list":[]}', JSON.stringify({ ...m, i: 9 }), JSON.stringify({ ...m, list: [{ id: '../x', lv: 1 }] }), JSON.stringify({ ...m, list: [{ id: 'simul', lv: 'a' }] })]) assert.equal(parseMix(bad), null, String(bad));
  /* リンクに使う文字だけを通す */
  assert.equal(parseMix(JSON.stringify({ ...m, list: [{ id: 'simul', lv: 1, code: '"><script>' }], i: 0 }))!.list[0].code, undefined);
});
