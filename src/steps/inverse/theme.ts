/* 反比例（中1）。
 *
 * 核は1つ：**x が 2倍になると y は半分。x×y が、いつも同じ**。
 * 表の x×y、式の分子の a、グラフの点と原点でつくる長方形の広さは、同じことの3つの顔。どれも紫で書く。
 *
 * 型が多いので、1つの型を1つの Mod（読み方・問題文・解き方）にして、ファイルを分けてある。
 *   core.ts   式の書き方・比例定数の求め方・長方形の図・よく使う「なぜ？」（色の約束もここ）
 *   places.ts ctx 場面を式に
 *   mean.ts   isi 式を見て反比例か　tc 表から比例定数　val 値を入れて計算　chg y が何倍になるか
 *   graph.ts  graph グラフをかく　match グラフと式を組に　onp 点を通るか　dir 増えるか減るか
 *   find.ts   pair 1組の値から式　read グラフから式　tbl 表をうめる　area 面積から比例定数
 *   judge.ts  judge 比例・反比例・どちらでもない の見分け
 *   range.ts  rng y の変域　rback x の変域　ctxr 場面の変域　rr 変域から比例定数
 *   make.ts   4つのレベルの出題　points.ts まとめ */
import type { Theme } from '../../kit/theme.ts';
import type { Mod } from './core.ts';
import { areaMod, pairMod, readMod, tblMod } from './find.ts';
import { dirMod, graphMod, matchMod, onpMod } from './graph.ts';
import { judgeMod } from './judge.ts';
import { make } from './make.ts';
import { chgMod, isiMod, tcMod, valMod } from './mean.ts';
import { ctxMod } from './places.ts';
import { points } from './points.ts';
import { ctxrMod, rbackMod, rngMod, rrMod } from './range.ts';

/** 入力の画面にならぶ順。同じ見出し（group）のものは、つづけて書く */
const MODS: Mod[] = [ctxMod, isiMod, tcMod, valMod, chgMod, graphMod, matchMod, onpMod, dirMod, pairMod, readMod, tblMod, areaMod, judgeMod, rngMod, rbackMod, ctxrMod, rrMod];

/** 読みとった問題。どの型も、k に型の名前が入っている */
export interface P {
  k: string;
}
const of = (k: string): Mod => MODS.find((m) => m.kind.k === k)!;

export const theme: Theme<P> = {
  id: 'inverse',
  kinds: MODS.map((m) => m.kind),
  make,
  read: (v) => of(v.k).read(v),
  text: (p) => of(p.k).text(p),
  ask: (p) => of(p.k).ask(p),
  start: (p) => of(p.k).start(p),
  solve: (p) => of(p.k).solve(p),
  points,
};
