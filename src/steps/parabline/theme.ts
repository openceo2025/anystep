/* 放物線と直線（中3・関数 y＝ax²）。
 *
 * 核は1つ：**放物線の上の点は、x が決まれば y も決まる**。2点が決まれば直線、直線が決まれば面積が分かる。
 * 面積は、たての線（y 軸）を底辺にすると、高さが x 座標だけで分かる。分からない点は、x 座標を t とおく。
 *
 *   base.ts  点・直線・放物線の計算と、読み方・問いの作り方　board.ts 座標平面の図（文字の場所を自動で決める）
 *   hands.ts 直線と三角形の手　para.ts 放物線の手（y 座標・交点・たての線で分ける）　whys.ts「なぜ？」の説明
 *   lines.ts two・cross・a・ax・sl・rate　area.ts oab・oabl・oac・pab・ars・two2　area3.ts arp　shift.ts half・eqa・twice
 *   rects.ts sq・sq2・peri・sql・vs・vs2・pgq　figs.ts par・rat・ratb・min・rev・rng
 *   make.ts 出題　points.ts まとめ */
import type { Scene } from '../../figure/scene.ts';
import type { Kind, Theme } from '../../kit/theme.ts';
import type { Vals } from '../../kit/vals.ts';
import { arsMod, oabMod, oablMod, oacMod, pabMod, two2Mod } from './area.ts';
import { arpMod } from './area3.ts';
import type { Mod } from './base.ts';
import { minMod, parMod, ratMod, ratbMod, revMod, rngMod } from './figs.ts';
import { aMod, axMod, crossMod, rateMod, slMod, twoMod } from './lines.ts';
import { make } from './make.ts';
import { points } from './points.ts';
import { periMod, pgqMod, sq2Mod, sqMod, sqlMod, vs2Mod, vsMod } from './rects.ts';
import { eqaMod, halfMod, twiceMod } from './shift.ts';

/** 入力の画面にならぶ順。同じ見出し（group）のものは、つづけて書く */
const MODS: Mod[] = [twoMod, crossMod, aMod, axMod, slMod, rateMod, rngMod, oabMod, oablMod, oacMod, pabMod, arsMod, arpMod, two2Mod, halfMod, eqaMod, twiceMod, sqMod, sq2Mod, periMod, sqlMod, vsMod, vs2Mod, pgqMod, parMod, ratMod, ratbMod, minMod, revMod];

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
  id: 'parabline',
  kinds: MODS.map(withPreview),
  make,
  read: (v) => of(v.k).read(v),
  text: (p) => of(p.k).text(p),
  ask: (p) => of(p.k).ask(p),
  start: (p) => of(p.k).start(p),
  solve: (p) => of(p.k).solve(p),
  points,
};
