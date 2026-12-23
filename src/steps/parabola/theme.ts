/* 関数 y＝ax²（中3）。
 *
 * 核は1つ：**x が2倍、3倍になると、y は4倍、9倍になる**。変わる速さが、だんだん速くなる曲線（放物線）。
 *
 * 型が多いので、1つの型を1つの Mod（読み方・問題文・解き方）にして、ファイルを分けてある。
 *   core.ts   式の読み方・a の求め方・代入・グラフの図（GFig）・よく使う「なぜ？」（色の約束もここ）
 *   form.ts   eq 式を求める　pair 式を求めて使う　val 値を求める　tab 表の空らん　isq 2乗に比例するか
 *   places.ts ctx 図形の場面　ctxh 高さのある立体　law 落下・坂・振り子　para 身のまわりの放物線
 *   graph.ts  graph グラフをかく　which 式と組にする　cmp 2つをくらべる　mono 増減と最大・最小　sel 関数の見くらべ
 *   range.ts  rng y の変域　rrng 変域から a　rend 変域の分からない端
 *   rangeline.ts rlin 一次関数と y の変域が等しい
 *   rate.ts   rate 変化の割合　rrate a を求める　rsame 一次関数と等しい　rk 分からない x
 *   move.ts   avg 平均の速さ　avg2 区間をくらべる　brk 制動距離　stop 停止距離
 *   race.ts   race 追いつく　gap 何 m はなれるか　baton バトンパス　coast 速さが変わらなくなる区間
 *   area.ts   ovl 重なる面積　dot 動く点と三角形　vol 動く点と立体
 *   steps.ts  step 料金　post 送料の表　dbl 倍々に増える
 *   make.ts   4つのレベルの出題　points.ts まとめ */
import type { Theme } from '../../kit/theme.ts';
import type { Mod } from './core.ts';
import { eqMod, isqMod, pairMod, tabMod, valMod } from './form.ts';
import { cmpMod, graphMod, monoMod, selMod, whichMod } from './graph.ts';
import { ctxMod, ctxhMod, lawMod, paraMod } from './places.ts';
import { rendMod, rngMod, rrngMod } from './range.ts';
import { rlinMod } from './rangeline.ts';
import { rateMod, rkMod, rrateMod, rsameMod } from './rate.ts';
import { avg2Mod, avgMod, brkMod, stopMod } from './move.ts';
import { batonMod, coastMod, gapMod, raceMod } from './race.ts';
import { dotMod, ovlMod, volMod } from './area.ts';
import { dblMod, postMod, stepMod } from './steps.ts';
import { make } from './make.ts';
import { points } from './points.ts';

/** 入力の画面にならぶ順。同じ見出し（group）のものは、つづけて書く */
const MODS: Mod[] = [eqMod, pairMod, valMod, tabMod, isqMod, ctxMod, ctxhMod, lawMod, paraMod, graphMod, whichMod, cmpMod, monoMod, selMod, rngMod, rrngMod, rendMod, rlinMod, rateMod, rrateMod, rsameMod, rkMod, avgMod, avg2Mod, brkMod, stopMod, raceMod, gapMod, batonMod, coastMod, ovlMod, dotMod, volMod, stepMod, postMod, dblMod];

/** 読みとった問題。どの型も、k に型の名前が入っている */
export interface P {
  k: string;
}
const of = (k: string): Mod => MODS.find((m) => m.kind.k === k)!;

export const theme: Theme<P> = {
  id: 'parabola',
  kinds: MODS.map((m) => m.kind),
  make,
  read: (v) => of(v.k).read(v),
  text: (p) => of(p.k).text(p),
  ask: (p) => of(p.k).ask(p),
  start: (p) => of(p.k).start(p),
  solve: (p) => of(p.k).solve(p),
  points,
};
