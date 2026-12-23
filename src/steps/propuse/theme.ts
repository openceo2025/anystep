/* 比例と反比例の利用（中1）。
 *
 * 核は1つ：**どの量とどの量が、比例（反比例）しているかを見つける**。式にすれば、まだ測っていないことが予想できる。
 *
 * 型が多いので、1つの型を1つの Mod（読み方・問題文・解き方）にして、ファイルを分けてある。
 *   base.ts   みんなで使う形と、「左に絵、右にグラフ」の図（Duo）　pics.ts 左の絵
 *   prop.ts   比例の問題の解き方　places1.ts 比例の場面9つ（重さ・ねだん・影・料理・ばね・線香・行列・地震・厚紙）
 *   inv.ts    反比例の問題の解き方　places2.ts 反比例の場面7つと「比例？反比例？」
 *   walk.ts   進むようすのグラフ（2人の差・着く時間の差・地震の波）
 *   cross.ts  グラフの交点　area.ts グラフと面積・整数の点　dot.ts 動く点　ext.ts かたまりの比例・つながった関係
 *   make.ts   4つのレベルの出題　points.ts まとめ */
import type { Theme } from '../../kit/theme.ts';
import { AREAS } from './area.ts';
import type { Mod } from './base.ts';
import { CROSSES } from './cross.ts';
import { DOTS } from './dot.ts';
import { EXTS } from './ext.ts';
import { make } from './make.ts';
import { PROPS } from './places1.ts';
import { INVS } from './places2.ts';
import { points } from './points.ts';
import { WALKS } from './walk.ts';

/** 入力の画面にならぶ順。同じ見出し（group）のものは、つづけて書く */
const MODS: Mod[] = [...PROPS, ...INVS, ...WALKS, ...CROSSES, ...AREAS, ...DOTS, ...EXTS];

/** 読みとった問題。どの型も、k に型の名前が入っている */
export interface P {
  k: string;
}
const of = (k: string): Mod => MODS.find((m) => m.kind.k === k)!;

export const theme: Theme<P> = {
  id: 'propuse',
  kinds: MODS.map((m) => ({
    ...m.kind,
    /* 打っているあいだは、解き方の1行目の図を見せる。まだ読めないときは、何も出さない */
    preview: (v) => {
      try {
        return m.solve(m.read(v)).S[0].fig ?? null;
      } catch {
        return null;
      }
    },
  })),
  make,
  read: (v) => of(v.k).read(v),
  text: (p) => of(p.k).text(p),
  ask: (p) => of(p.k).ask(p),
  start: (p) => of(p.k).start(p),
  solve: (p) => of(p.k).solve(p),
  points,
};
