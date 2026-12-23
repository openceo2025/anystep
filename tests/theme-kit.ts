/* 単元のテストで共通に使う道具。tests/themes/<id>.test.ts から呼ぶ。
 *
 *   checkTheme(theme)                 共通の約束（lint）を、入力の型・まとめ・各レベルの問題で調べる。
 *                                     「＝」でつながる行の値が変わっていないか、前に配った共有リンクが同じ問題に開くかも調べる
 *   problems(theme, lv, n)            そのレベルの問題を n 問（いつも同じ問題）
 *   answersOf(sol)                    答えの文から、式（$…$）を取り出す
 * 答えが正しいかは、単元ごとのテストで「解き方とは別の方法」で確かめること（ここでは見ない）。 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { UserError } from '../src/core/step.ts';
import { decodeVals, encodeVals } from '../src/kit/codec.ts';
import { lintTheme, lintVals } from '../src/kit/lint.ts';
import { makeTools, seeded } from '../src/kit/rng.ts';
import type { KitSolution, Theme } from '../src/kit/theme.ts';
import { vals, type Vals } from '../src/kit/vals.ts';
import { brokenEqs, brokenRows } from '../scripts/rows.ts';
import { FROZEN, gist } from './frozen-gist.ts';

/** 1レベルで調べる問題の数。FULL=1 をつけると、ぐっとふやす */
export const N = process.env.FULL ? 600 : 60;

export interface Made<P> {
  v: Vals;
  p: P;
  sol: KitSolution;
  code: string;
}
export function* problems<P>(theme: Theme<P>, lv: number, n: number = N, seed: string = 'test'): Generator<Made<P>> {
  for (let i = 0; i < n; i++) {
    const v = theme.make(lv, makeTools(seeded(`${seed}/${theme.id}/${lv}/${i}`)));
    const p = theme.read(v);
    yield { v, p, sol: theme.solve(p), code: encodeVals(v) };
  }
}
/** 答えや文から $…$ の中身（記法）を取り出す */
export const mathIn = (s: string): string[] => [...s.matchAll(/\$([^$]*)\$/g)].map((m) => m[1]);

export function checkTheme<P>(theme: Theme<P>): void {
  test(`${theme.id}：入力の型・例・まとめが、共通の約束を守っている`, () => {
    assert.deepEqual(lintTheme(theme), []);
  });
  /* 不合格になったら、表（tests/data/frozen-kinds.json）ではなく、単元のほうを直す（欄は、うしろに足す。前の形も読めるようにする） */
  test(`${theme.id}：前に配った共有リンクは、いまも同じ問題に開く`, () => {
    for (const [code, was] of Object.entries(FROZEN[theme.id] ?? {})) {
      const v = decodeVals(code);
      assert.ok(v, `読めなくなった ${code}`);
      assert.equal(gist(theme, v), was, `${code} が、別の問題に開く`);
    }
  });
  for (const lv of [1, 2, 3, 4]) {
    test(`${theme.id}：レベル${lv} の問題が、共通の約束を守っている`, () => {
      const bad = new Map<string, string>(),
        codes = new Set<string>();
      for (let i = 0; i < N; i++) {
        const v = theme.make(lv, makeTools(seeded(`test/${theme.id}/${lv}/${i}`)));
        const r = lintVals(theme, v);
        codes.add(r.code);
        /* 「＝」でつながる行は、どれも同じ値のはず。方程式の行は、答えを入れると成り立つはず。書いてある式を、そのまま読んで確かめる */
        const name = `${theme.id}.${v.k}`,
          rows = brokenRows(r.sol, name).bad.map((b) => `${b.where}：＝でつながっていない →「${b.say}」`),
          eqs = brokenEqs(r.sol, name).bad.map((b) => `${b.where}：${b.say}`);
        for (const x of [...r.problems, ...rows, ...eqs]) {
          const k = x.replace(/[0-9.]+/g, '#');
          if (!bad.has(k)) bad.set(k, `${x}  ?q=${r.code}`);
        }
      }
      assert.deepEqual([...bad.values()], []);
      /* 同じ問題ばかり出ないこと。「次の問題」を何度おしても、新しい問題になるように */
      assert.ok(codes.size >= Math.min(N * 0.5, 30), `ちがう問題が少ない（${N}問のうち ${codes.size}）`);
    });
  }
}
/** その入力が、画面に出してよい文のエラー（UserError）になること。文の一部を確かめられる */
export function throwsUser<P>(theme: Theme<P>, k: string, f: string[], o: string[] = [], part?: string | RegExp): void {
  assert.throws(
    () => theme.solve(theme.read(vals(k, f, o))),
    (e: unknown) => e instanceof UserError && (!part || (typeof part === 'string' ? e.message.includes(part) : part.test(e.message))),
    `${theme.id} ${k} ${JSON.stringify(f)} ${o.join()} が UserError にならない`,
  );
}
/** 打ったものを解く */
export const solveOf = <P>(theme: Theme<P>, k: string, f: (string | number)[], o: string[] = []): KitSolution => theme.solve(theme.read(vals(k, f, o)));
