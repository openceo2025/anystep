/* 立体の体積と表面積（中1）。
 *
 *   base.ts    問題の型と、数・π の書き方          kinds.ts   入力の型（打ったもの → 問題）と、入力中の図
 *   ask.ts     問題文とタイトル                  make.ts    4つのレベルの問題をつくる
 *   s〜.ts     途中式（柱・錐・球・組み合わせ・切る・水・逆に求める）
 *   f〜.ts     図（柱・丸い立体・錐・組み合わせ・切る・水・投影図）
 *   whys.ts    「なぜ？」の説明                   points.ts  まとめ */
import type { Theme } from '../../kit/theme.ts';
import { askOf, titleOf } from './ask.ts';
import { fits, Fm, type P } from './base.ts';
import { headOf, KINDS, readP } from './kinds.ts';
import { make } from './make.ts';
import { points } from './points.ts';
import { solveP } from './solve.ts';

export type { P };
export const theme: Theme<P> = {
  id: 'volume',
  kinds: KINDS,
  make,
  read: (v) => {
    const p = readP(v);
    /* 途中の式や図が、画面に入らないときは断る */
    fits(solveP(p));
    return p;
  },
  text: titleOf,
  ask: askOf,
  start: (p) => headOf(p, new Fm(p.dec)).goal,
  solve: solveP,
  points,
};
