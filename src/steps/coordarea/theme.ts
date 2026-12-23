/* 座標と図形（中2・一次関数の応用）。
 *
 * 核は1つ：**軸に平行な線なら、長さは座標のひき算で出る**。面積は、軸に平行な辺を底辺にする。
 * 面積を保つには、底辺に平行に動かす。分からない点は、文字でおく。
 *
 *   base.ts  点と直線・読み方・問いの作り方　board.ts 座標平面の図（文字の場所を自動で決める）
 *   hands.ts いくつもの型で使う手　whys.ts「なぜ？」の説明
 *   area.ts  tri・quad　lines.ts ln・ln3・ln4・arp　half.ts half・halfp・pgh　eqa.ts eqa・eql
 *   spot.ts  sq・vs・par・min　range.ts rnga・rngb　make.ts 出題　points.ts まとめ */
import type { Scene } from '../../figure/scene.ts';
import type { Kind, Theme } from '../../kit/theme.ts';
import type { Vals } from '../../kit/vals.ts';
import { quadMod, triMod } from './area.ts';
import type { Mod } from './base.ts';
import { eqaMod, eqlMod } from './eqa.ts';
import { halfMod, halfpMod, pghMod } from './half.ts';
import { arpMod, ln3Mod, ln4Mod, lnMod } from './lines.ts';
import { make } from './make.ts';
import { points } from './points.ts';
import { rngaMod, rngbMod } from './range.ts';
import { minMod, parMod, sqMod, vsMod } from './spot.ts';

/** 入力の画面にならぶ順。同じ見出し（group）のものは、つづけて書く */
const MODS: Mod[] = [triMod, lnMod, ln3Mod, ln4Mod, quadMod, halfMod, halfpMod, pghMod, eqaMod, eqlMod, arpMod, sqMod, vsMod, parMod, minMod, rngaMod, rngbMod];

/** 読みとった問題。どの型も、k に型の名前が入っている */
export interface P {
  k: string;
}
const of = (k: string): Mod => MODS.find((m) => m.kind.k === k)!;
/** 入力しているあいだの図。はじめの図と同じ（まだ読めないときは、出さない） */
const withPreview = (m: Mod): Kind => ({
  ...m.kind,
  preview: (v: Vals): Scene | null => {
    try {
      return m.fig0(m.read(v));
    } catch {
      return null;
    }
  },
});

export const theme: Theme<P> = {
  id: 'coordarea',
  kinds: MODS.map(withPreview),
  make,
  read: (v) => of(v.k).read(v),
  text: (p) => of(p.k).text(p),
  ask: (p) => of(p.k).ask(p),
  start: (p) => of(p.k).start(p),
  solve: (p) => of(p.k).solve(p),
  points,
};
