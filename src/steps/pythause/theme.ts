/* 三平方の利用STEP（中3・三平方の定理と立体）。型ごとの中身は、同じフォルダの中のファイルに分けてある。ここでは、まとめるだけ。 */
import { UserError } from '../../core/step.ts';
import type { Theme } from '../../kit/theme.ts';
import type { Job, Part1 } from './base.ts';
import { tight } from './fig.ts';
import { points } from './points.ts';
import { make } from './make.ts';
import { DIAGS } from './diag.ts';
import { PYRS } from './pyr.ts';
import { CONES } from './cone.ts';
import { ROPES } from './rope.ts';
import { SECS } from './sec.ts';
import { BALLS } from './ball.ts';
import { LIFES } from './life.ts';

const PARTS: Part1[] = [...DIAGS, ...PYRS, ...CONES, ...ROPES, ...SECS, ...BALLS, ...LIFES];
const partOf = (k: string): Part1 => {
  const p = PARTS.find((x) => x.kind.k === k);
  if (!p) throw new UserError('この単元に無い問題です');
  return p;
};

export const theme: Theme<Job> = {
  id: 'pythause',
  kinds: PARTS.map((p) => ({
    ...p.kind,
    preview: (v) => {
      try {
        return p.read(v).pic();
      } catch {
        return null;
      }
    },
  })),
  make,
  read: (v) => partOf(v.k).read(v),
  text: (p) => p.text,
  ask: (p) => p.ask,
  start: (p) => p.start,
  solve(p) {
    try {
      return p.solve();
    } catch (e) {
      /* 打った数には √ が無いのに「√ の中の数が…」と言われても、何を直すのか分からない。言いかえる */
      if (e instanceof UserError && e.message.startsWith('√ の中の数が大きすぎ')) throw new UserError('計算のとちゅうの数が、こまかく（大きく）なりすぎます。もう少し、きりのよい数にしてください');
      if (!(e instanceof UserError) || !e.message.startsWith('けた数')) throw e;
      /* 図の文字がぶつかったときは、文字を小さくして、もう1回だけためす */
      tight.on = true;
      try {
        return p.solve();
      } finally {
        tight.on = false;
      }
    }
  },
  points,
};
