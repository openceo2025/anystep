/* 円とおうぎ形（中1）。
 *
 *   base.ts    問題の型と、数・π の書き方          figs.ts    円とおうぎ形の図（開く・のびる・ならべかえる）
 *   circle.ts  円の周・面積、半径、弦と接線          words.ts   ことばと性質、作図
 *   sector.ts  割合・弧の長さ・面積・周の長さ・比例    back.ts    中心角・半径を逆に求める、S = ½ℓr
 *   combo.ts   組み合わせた図形（長さが1つ）         combo2.ts  同じ（長さが2つ以上）       roll.ts  動く図形
 *   whys.ts    「なぜ？」    make.ts  出題    points.ts  まとめ */
import type { Scene } from '../../figure/scene.ts';
import type { Kind, KitSolution, Theme } from '../../kit/theme.ts';
import type { Vals } from '../../kit/vals.ts';
import { lineMinWidth } from '../../kit/line.ts';
import { sceneProblems } from '../../figure/scene.ts';
import { BACK } from './back.ts';
import { no, type Def, type P } from './base.ts';
import { CIRCLE } from './circle.ts';
import { COMBO } from './combo.ts';
import { COMBO2 } from './combo2.ts';
import { HATENA } from './figs.ts';
import { make } from './make.ts';
import { points } from './points.ts';
import { ROLL } from './roll.ts';
import { SECTOR } from './sector.ts';
import { WORDS } from './words.ts';

export type { P };
const DEFS: Def[] = [...CIRCLE, ...WORDS, ...SECTOR, ...BACK, ...COMBO, ...COMBO2, ...ROLL];
const defOf = (k: string): Def => {
  const d = DEFS.find((x) => x.kind.k === k);
  if (!d) throw no('この問題は読めませんでした');
  return d;
};
/** 入力中の図。空の欄は、例の数でかいた図に「？」を書いて見せる（どこの長さを打つのかが、打つ前から分かるように） */
function preview(d: Def, v: Vals): Scene | null {
  const empty = v.f.map((a) => !a.length);
  try {
    if (!empty.some(Boolean)) return d.fig(d.read(v));
    if (!empty.every(Boolean)) return null;
    const ex = d.kind.ex.find((e) => e.o.every((x, i) => x === v.o[i])) ?? d.kind.ex.find((e) => e.o[0] === v.o[0]) ?? d.kind.ex[0];
    const s = d.fig(d.read({ ...ex, o: v.o }));
    return { ...s, els: s.els.map((e) => (e.k === 'txt' && /^i\d$/.test(e.id) ? { ...e, v: HATENA } : e)) };
  } catch {
    return null;
  }
}
/** 途中の式や図が、せまい画面に入らないほど数が長いときは、解かずに知らせる */
function fits(sol: KitSolution): void {
  const bad = sol.S.some((s) => s.lines.some((l) => lineMinWidth(l) > 23.5) || [...s.label].length > 18 || (s.fig && sceneProblems(s.fig).length > 0));
  if (bad) throw no('数が大きすぎるか、細かすぎて、途中の式が画面に入りません。もう少しかんたんな数にしてください');
}
const kinds: Kind[] = DEFS.map((d) => ({ ...d.kind, preview: (v: Vals) => preview(d, v) }));

export const theme: Theme<P> = {
  id: 'sector',
  kinds,
  make,
  read: (v) => {
    const def = defOf(v.k),
      d = def.read(v);
    fits(def.solve(d));
    return { k: v.k, d };
  },
  text: (p) => defOf(p.k).text(p.d),
  ask: (p) => defOf(p.k).ask(p.d),
  start: (p) => defOf(p.k).start(p.d),
  solve: (p) => defOf(p.k).solve(p.d),
  points,
};
