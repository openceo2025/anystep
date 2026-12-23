/* 一次関数（中2）。
 *
 * 核は1つ：**x が 1 増えると、y はいつも a だけ増える**。その階段が、直線の傾きになる。b は、出発点の高さ。
 *
 * 型が多いので、1つの型を1つの Mod（読み方・問題文・解き方）にして、ファイルを分けてある。
 *   core.ts   式の読み方・代入の書き方・座標平面・名札の置き場所・よく使う「なぜ？」（色の約束もここ）
 *   mean.ts   isl 一次関数かどうか　shape 図形を式に
 *   places.ts ctx 場面を式に　ctxr 場面の変域
 *   rate.ts   rate 変化の割合（反比例も）　inc y の増加量　rt 表から変化の割合　pick.ts pick 変化の割合で表をえらぶ
 *   graph.ts  trio 表からグラフ　graph グラフをかく　look 傾きと切片を読む　cmp 式を変えると　onpt 点を通るか
 *   sign.ts   sign グラフから a・b の符号
 *   range.ts  rng y の変域　rback x の変域　rrng 変域から式　half.ts hrng 片側だけの変域
 *   table.ts  tbl 表から式　ax 軸の上で交わる直線
 *   make.ts   4つのレベルの出題　points.ts まとめ　glue.ts 句読点が行の先頭に落ちないようにする
 *
 * 2つの点や、傾きと1点から直線の式を求める問題は、別の単元（lineq）の受けもち。ここでは、表や変域から読む所まで。 */
import type { Theme } from '../../kit/theme.ts';
import type { Mod } from './core.ts';
import { cmpMod, graphMod, lookMod, onptMod, trioMod } from './graph.ts';
import { glueAsk, gluePoint, glueSolution } from './glue.ts';
import { hrngMod } from './half.ts';
import { make } from './make.ts';
import { islMod, shapeMod } from './mean.ts';
import { pickMod } from './pick.ts';
import { ctxMod, ctxrMod } from './places.ts';
import { points } from './points.ts';
import { rbackMod, rngMod, rrngMod } from './range.ts';
import { incMod, rateMod, rtMod } from './rate.ts';
import { signMod } from './sign.ts';
import { axMod, tblMod } from './table.ts';

/** 入力の画面にならぶ順。同じ見出し（group）のものは、つづけて書く */
const MODS: Mod[] = [islMod, ctxMod, shapeMod, rateMod, incMod, rtMod, pickMod, graphMod, trioMod, lookMod, cmpMod, onptMod, signMod, rngMod, hrngMod, rbackMod, ctxrMod, rrngMod, tblMod, axMod];

/** 読みとった問題。どの型も、k に型の名前が入っている */
export interface P {
  k: string;
}
const of = (k: string): Mod => MODS.find((m) => m.kind.k === k)!;

export const theme: Theme<P> = {
  id: 'linear',
  kinds: MODS.map((m) => m.kind),
  make,
  read: (v) => of(v.k).read(v),
  text: (p) => of(p.k).text(p),
  ask: (p) => glueAsk(of(p.k).ask(p)),
  start: (p) => of(p.k).start(p),
  solve: (p) => glueSolution(of(p.k).solve(p)),
  points: points.map(gluePoint),
};
