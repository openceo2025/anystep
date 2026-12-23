/* 出題：解説まで作れる問題を、1つ作る */
import { encodeVals } from './codec.ts';
import { makeTools } from './rng.ts';
import type { Theme } from './theme.ts';
import type { Vals } from './vals.ts';

/** 問題を1つ作る。万一、その問題で解説が作れなかったら、別の問題にする。
 *  まれな組み合わせのまちがいが残っていても、止まった画面を見せないため
 *  （テストでは、1問ずつ全部、解説まで作って調べている。だから、ここで取りかえることは、ふつうは起きない） */
export function solvable<P>(t: Pick<Theme<P>, 'id' | 'make' | 'read' | 'solve'>, lv: number, tries = 8): Vals {
  for (let i = 1; ; i++) {
    const v = t.make(lv, makeTools());
    try {
      t.solve(t.read(v));
      return v;
    } catch (e) {
      if (i >= tries) throw e;
      console.error('解説を作れない問題を、別の問題にかえました', t.id, encodeVals(v), e);
    }
  }
}
