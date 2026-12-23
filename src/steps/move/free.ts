/* 頂点の場所を自分で決めて動かす（free）。解き方は、平行移動・対称移動・回転移動のものを、そのまま使う。 */
import { UserError } from '../../core/step.ts';
import { cross, sub, type P2 } from '../../figure/geom.ts';
import { until } from '../../kit/rng.ts';
import type { KitSolution } from '../../kit/theme.ts';
import { rInt, rOpt, vals, type Vals } from '../../kit/vals.ts';
import type { Scene } from '../../figure/scene.ts';
import { type Sub } from './base.ts';
import { axisOf, figFlip, flip, solveFlip, type FlipP } from './flip.ts';
import { apart, figSlide, slide, solveSlide, type SlideP } from './slide.ts';
import { figTurn, solveTurn, turn, type TurnP } from './turn.ts';

const MV = ['sr', 'su', 'fr', 'fb', 'fd', 'cw', 'ccw', 'half'] as const;
type Mv = (typeof MV)[number];
type FreeP = { m: Mv } & ({ q: 's'; p: SlideP } | { q: 'f'; p: FlipP } | { q: 't'; p: TurnP });

function read(v: Vals): FreeP {
  const [a, b, c, d] = ['A の左右のマス', 'A の上下のマス', 'C の左右のマス', 'C の上下のマス'].map((n, i) => rInt(v.f[i] ?? [], n, { min: -6, max: 6 }));
  const A: P2 = [a, b],
    B: P2 = [0, 0],
    C: P2 = [c, d];
  if ((!a && !b) || (!c && !d)) throw new UserError('A や C が、B と同じ場所になっています。ちがう場所にしてください');
  if (a === c && b === d) throw new UserError('A と C が、同じ場所になっています。ちがう場所にしてください');
  const x = cross(sub(A, B), sub(C, B));
  if (x === 0) throw new UserError('3つの点が一直線にならんで、三角形になりません。どれかの数を変えてください');
  if (Math.abs(x) < 3) throw new UserError('三角形が小さすぎて、図が見えにくくなります。頂点どうしを、もう少しはなしてください');
  const ps = [A, B, C],
    m = rOpt(v, 0, MV);
  if (m === 'sr') return { m, q: 's', p: { ps, v: [Math.max(a, 0, c) - Math.min(a, 0, c) + 1, 1], arrow: false } };
  if (m === 'su') return { m, q: 's', p: { ps, v: [-(Math.max(a, 0, c) - Math.min(a, 0, c) + 1), -2], arrow: false } };
  if (m === 'fr' || m === 'fb' || m === 'fd') {
    const ax = m === 'fr' ? 'r' : m === 'fb' ? 'b' : 'd';
    return { m, q: 'f', p: { ps, ax, ...axisOf(ps, ax, 1) } };
  }
  return { m, q: 't', p: { ps, o: B, on: 'B', deg: m === 'half' ? 180 : 90, cw: m !== 'ccw' } };
}
const by = <T>(p: FreeP, s: (p: SlideP) => T, f: (p: FlipP) => T, t: (p: TurnP) => T): T => (p.q === 's' ? s(p.p) : p.q === 'f' ? f(p.p) : t(p.p));

export const free: Sub<FreeP> = {
  kind: {
    k: 'free',
    name: '頂点を自分で決める',
    group: '1回の移動',
    sub: 'すきな三角形を動かす',
    form: '△ABC：B から見て、\nA は 右へ {0} マス、上へ {1} マス\nC は 右へ {2} マス、上へ {3} マス\nこれを {a}',
    f: ['A の左右のマス', 'A の上下のマス', 'C の左右のマス', 'C の上下のマス'].map((name) => ({ name, ops: '-', size: 's' as const })),
    o: [
      {
        name: '動かし方',
        items: [
          { v: 'sr', t: '右へ平行移動' },
          { v: 'su', t: '左下へ平行移動' },
          { v: 'fr', t: '右の、たての軸で対称移動' },
          { v: 'fb', t: '下の、よこの軸で対称移動' },
          { v: 'fd', t: 'ななめの軸で対称移動' },
          { v: 'cw', t: 'B を中心に時計回りに 90°' },
          { v: 'ccw', t: 'B を中心に反時計回りに 90°' },
          { v: 'half', t: 'B を中心に 180°' },
        ],
      },
    ],
    ex: [vals('free', [1, 3, 4, 1], ['cw']), vals('free', [-1, 3, 2, 0], ['fr']), vals('free', [2, 3, 4, 0], ['half']), vals('free', [0, 3, 3, 1], ['sr'])],
    note: '左へなら $-2$、下へなら $-1$ のように、マイナスをつける',
  },
  read,
  fig: (p): Scene => by(p, figSlide, figFlip, figTurn),
  text: (p) => by(p, slide.text, flip.text, turn.text),
  ask: (p) => by(p, slide.ask, flip.ask, turn.ask),
  start: (p) => by(p, slide.start, flip.start, turn.start),
  solve: (p): KitSolution => by(p, solveSlide, solveFlip, solveTurn),
  make: (t, lv) =>
    until(() => {
      const v = vals('free', [t.ri(-1, 3), t.ri(2, 3), t.ri(2, 4), t.ri(-1, 1)], [t.pick(lv === 2 ? ['sr', 'su', 'fr', 'fb', 'fd'] : ['cw', 'ccw', 'half'])]);
      try {
        const p = read(v);
        const f = by(p, figSlide, figFlip, figTurn);
        if ((343 - 18) / (f.view.x1 - f.view.x0) < 19) return null;
        return p.q !== 's' || apart(p.p.ps, p.p.v) ? v : null;
      } catch (e) {
        if (e instanceof UserError) return null;
        throw e;
      }
    }, 300),
};
