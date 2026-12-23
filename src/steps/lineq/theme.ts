/* 直線の式と交点（中2）。
 *
 * 核は1つ：**傾きと1点、または2点で、直線は1本に決まる**。直線の上の点は、式を成り立たせる組。交点は、両方の式を成り立たせる組。
 *
 * 型が多いので、1つの型を1つの Mod（読み方・問題文・解き方）にして、ファイルを分けてある。
 *   base.ts   点・直線・方程式の読み方と書き方、座標平面の図（色の約束もここ）　place.ts 文字の置き場所
 *   whys.ts   「なぜ？」の説明　hands.ts いくつもの型で使う手（代入して b を求める・傾きを求める・y について解く）
 *   one.ts    sp 傾きと1点　ip 切片と1点　par 平行　inc 増え方と1組の値
 *   pair.ts   two 2点　vt x と y の組が2つ　read グラフから読む
 *   eqg.ts    eqg 方程式のグラフ　axis 軸との交点　axp 軸の上で交わる直線　pass 点を通るときの a
 *   onp.ts    onp 点（a，7）が直線の上にあるときの a
 *   meet.ts   cross 2直線の交点　figx 図の2直線の交点
 *   apply.ts  three 1点で交わる　col 一直線上の3点　notri 三角形ができない　lat.ts lat 整数の組
 *   make.ts   4つのレベルの出題　points.ts まとめ　glue.ts 句読点が行の先頭に落ちないようにする */
import type { Theme } from '../../kit/theme.ts';
import { colMod, notriMod, threeMod } from './apply.ts';
import type { Mod } from './base.ts';
import { axisMod, axpMod, eqgMod, passMod } from './eqg.ts';
import { glueAsk, gluePoint, glueSolution } from './glue.ts';
import { latMod } from './lat.ts';
import { make } from './make.ts';
import { crossMod, figxMod } from './meet.ts';
import { onpMod } from './onp.ts';
import { incMod, ipMod, parMod, spMod } from './one.ts';
import { readMod, twoMod, vtMod } from './pair.ts';
import { points } from './points.ts';

/** 入力の画面にならぶ順。同じ見出し（group）のものは、つづけて書く */
const MODS: Mod[] = [spMod, ipMod, parMod, twoMod, vtMod, readMod, incMod, eqgMod, axisMod, crossMod, figxMod, onpMod, passMod, axpMod, threeMod, notriMod, colMod, latMod];

/** 読みとった問題。どの型も、k に型の名前が入っている */
export interface P {
  k: string;
}
const of = (k: string): Mod => MODS.find((m) => m.kind.k === k)!;

export const theme: Theme<P> = {
  id: 'lineq',
  kinds: MODS.map((m) => m.kind),
  make,
  read: (v) => of(v.k).read(v),
  text: (p) => of(p.k).text(p),
  ask: (p) => glueAsk(of(p.k).ask(p)),
  start: (p) => of(p.k).start(p),
  solve: (p) => glueSolution(of(p.k).solve(p)),
  points: points.map(gluePoint),
};
