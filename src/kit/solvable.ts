/* 出題：まだ出していなくて、解説まで作れる問題を、1つ作る */
import { encodeVals } from './codec.ts';
import { makeTools } from './rng.ts';
import type { Theme } from './theme.ts';
import type { Vals } from './vals.ts';

/** さっき出した問題（used。古い順）に無いものを作る。作れる問題が少ないレベルで、どうしても無いときは、いちばん前に出したものにする */
export function fresh(make: () => Vals, used: readonly string[], tries = 16): Vals {
  let best = make(),
    far = used.lastIndexOf(encodeVals(best));
  for (let i = 1; i < tries && far >= 0; i++) {
    const v = make(),
      at = used.lastIndexOf(encodeVals(v));
    if (at < far) [best, far] = [v, at];
  }
  return best;
}

/** 問題を1つ作る。万一、その問題で解説が作れなかったら、別の問題にする。
 *  まれな組み合わせのまちがいが残っていても、止まった画面を見せないため
 *  （テストでは、1問ずつ全部、解説まで作って調べている。だから、ここで取りかえることは、ふつうは起きない） */
export function solvable<P>(t: Pick<Theme<P>, 'id' | 'make' | 'read' | 'solve'>, lv: number, used: readonly string[] = [], tries = 8): Vals {
  for (let i = 1; ; i++) {
    const v = fresh(() => t.make(lv, makeTools()), used);
    try {
      t.solve(t.read(v));
      return v;
    } catch (e) {
      if (i >= tries) throw e;
      console.error('解説を作れない問題を、別の問題にかえました', t.id, encodeVals(v), e);
    }
  }
}
