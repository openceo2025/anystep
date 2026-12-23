/* 比例（中1）。
 *
 * 核は1つ：**x が 2倍、3倍になると、y も 2倍、3倍になる**。表の y÷x、式の a、グラフの「右へ1 でたてに a」は、同じことの3つの顔。
 *
 * 型が多いので、1つの型を1つの Mod（読み方・問題文・解き方）にして、ファイルを分けてある。
 *   core.ts   式の書き方・比例定数の求め方・ブロックをつんだ図・よく使う「なぜ？」（色の約束もここ）
 *   fit.ts    座標平面の範囲と、文字の置き場所の決め方
 *   mean.ts   fun 関数かどうか　isp 式を見て比例か　ieq 等式を見て比例か
 *   places.ts ctx 場面を式に　ctxr 場面の変域
 *   value.ts  val 値を入れて計算（x から y、y から x）
 *   table.ts  tj 表を見て比例か　chg y の変わり方　tbl 表をうめる
 *   coord.ts  pt 点と座標・対称な点　mv 点を動かす　tri 三角形の面積
 *   graph.ts  graph グラフをかく　onp 点を通るか　match グラフと式を組に
 *   find.ts   pair 1組の値から式　read グラフから式
 *   range.ts  ineq 不等号で表す　rng y の変域　rback x の変域　rr 変域から比例定数
 *   make.ts   4つのレベルの出題　points.ts まとめ */
import type { Theme } from '../../kit/theme.ts';
import { mvMod, ptMod, triMod } from './coord.ts';
import type { Mod } from './core.ts';
import { pairMod, readMod } from './find.ts';
import { graphMod, matchMod, onpMod } from './graph.ts';
import { make } from './make.ts';
import { funMod, ieqMod, ispMod } from './mean.ts';
import { ctxMod, ctxrMod } from './places.ts';
import { points } from './points.ts';
import { ineqMod, rbackMod, rngMod, rrMod } from './range.ts';
import { chgMod, tblMod, tjMod } from './table.ts';
import { valMod } from './value.ts';

/** 入力の画面にならぶ順。同じ見出し（group）のものは、つづけて書く */
const MODS: Mod[] = [funMod, ctxMod, ispMod, ieqMod, tjMod, valMod, ptMod, mvMod, triMod, graphMod, matchMod, onpMod, chgMod, pairMod, readMod, tblMod, ineqMod, rngMod, rbackMod, ctxrMod, rrMod];

/** 読みとった問題。どの型も、k に型の名前が入っている */
export interface P {
  k: string;
}
const of = (k: string): Mod => MODS.find((m) => m.kind.k === k)!;

export const theme: Theme<P> = {
  id: 'proportion',
  kinds: MODS.map((m) => m.kind),
  make,
  read: (v) => of(v.k).read(v),
  text: (p) => of(p.k).text(p),
  ask: (p) => of(p.k).ask(p),
  start: (p) => of(p.k).start(p),
  solve: (p) => of(p.k).solve(p),
  points,
};
