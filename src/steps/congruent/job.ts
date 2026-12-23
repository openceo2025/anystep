/* 1問の形（Job）と、型の形（Part）。
 *
 * この単元は、型（図）がたくさんある。型ごとに「打ったもの → 1問」を作る関数を1つ書き、theme.ts でまとめる。
 * 1問は、題・問題文・解き方をいっしょに持っているので、theme.ts は中身を知らなくてよい。 */
import type { Ask, KitSolution, Kind } from '../../kit/theme.ts';
import type { Vals } from '../../kit/vals.ts';

export interface Job {
  /** 題・共有の文（ただの文字） */
  text: string;
  ask: Ask;
  /** 「いまの目的」のはじめの文 */
  start: string;
  solve(): KitSolution;
}
/** 題。けた数の多い小数だと長くなりすぎるので、入りきる中で、いちばんくわしいものにする（46字まで） */
export const titled = (...c: string[]): string => c.find((x) => [...x].length <= 46) ?? c[c.length - 1];

export interface Part {
  kind: Kind;
  read(v: Vals): Job;
}
