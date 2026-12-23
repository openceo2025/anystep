/* 確率（中2）。
 *
 * この単元の考え方は1つ：**全部の場合を、もれなく、重なりなく数える**。
 * だから、どの問題も「全部の場合を図に出す → 当てはまるものに色をつける → 分数にする」の順に進む。
 *
 *   base.ts    条件・確率の式・約分・1からひく手        figs.ts・figs2.ts  図（表・樹形図・点・動く点）
 *   pairs.ts   「2つえらぶ」の共通の数え方              make.ts  出題      points.ts  まとめ
 *   k-one.ts   1回だけ          k-tree.ts 樹形図        k-dice.ts さいころ2つ・3つ
 *   k-draw.ts  玉・くじ・係      k-line.ts ならべる      k-xy.ts   座標・図形の応用
 *   k-two.ts   2つのふくろ・硬貨とさいころ・くじを同時に2本 */
import type { Kind, Theme } from '../../kit/theme.ts';
import { bold, boldSol, type KD } from './base.ts';
import { DICE } from './k-dice.ts';
import { DRAW } from './k-draw.ts';
import { LINE } from './k-line.ts';
import { ONE } from './k-one.ts';
import { TREE } from './k-tree.ts';
import { TWO } from './k-two.ts';
import { NOT, XY } from './k-xy.ts';
import { make } from './make.ts';
import { points } from './points.ts';

export interface P {
  k: string;
  p: unknown;
}
const [numc, line] = LINE;
const [ball, lot, pair, pick, team, match] = DRAW;
/** 一覧に出す順（同じ見出しのものを、つづけてならべる） */
const ALL: KD[] = [...ONE, ...NOT, ...TREE, TWO.cdie, ...DICE, ball, TWO.bball, lot, TWO.lot2, pair, TWO.bag2, numc, pick, team, match, line, ...XY];
const BY: Record<string, KD> = Object.fromEntries(ALL.map((d) => [d.kind.k, d]));

export const theme: Theme<P> = {
  id: 'prob',
  kinds: ALL.map((d): Kind => d.kind),
  make,
  read: (v) => ({ k: v.k, p: BY[v.k].read(v) }),
  text: (x) => BY[x.k].text(x.p),
  ask(x) {
    const a = BY[x.k].ask(x.p);
    return { ...a, ...(a.text ? { text: bold(a.text) } : {}) };
  },
  start: (x) => BY[x.k].start(x.p),
  solve: (x) => boldSol(BY[x.k].solve(x.p)),
  points: points.map((q) => ({ ...q, text: bold(q.text), ...(q.warn ? { warn: bold(q.warn) } : {}) })),
};
