/* この単元のどの型も使うもの：型ごとの部品（Sub）の形、数の読み書き、平行四辺形のかたち、図のかき方。
 *
 * 色のきまり（図・式・文で、いつも同じ）
 *   問題で分かっているもの 青 a　／　とちゅうで分かるもの 緑 c・紫 d　／　求めるもの 赤 e　／　いま見ている辺・補助線 だいだい b
 * 等しいものには、同じ色を使う。「同じ色＝同じ大きさ」が、見ただけで分かるように。 */
import { Q, qadd, qdiv, qmul, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { angleScene, fitTo, turnW, wedge, type AngSpec, type LineSpec, type NameSpec } from '../../figure/anglefig.ts';
import { add, centroid, lerpP, mid, mul, polar, rot, sub, type P2 } from '../../figure/geom.ts';
import { poly, type El, type Scene } from '../../figure/scene.ts';
import type { Ng } from '../../kit/build.ts';
import type { Tools } from '../../kit/rng.ts';
import type { Ask, Kind, KitSolution } from '../../kit/theme.ts';
import { rNum, type Vals } from '../../kit/vals.ts';
import { plain, type Pen } from '../../math/m.ts';
import { nMx, qnum } from '../../math/num.ts';

/** 1つの型（入力の型1つに、読む・図・解く、が1組） */
export interface Sub<T> {
  kind: Omit<Kind, 'preview'>;
  read: (v: Vals) => T;
  /** 問題の図。blank なら、数のかわりに ①② を書く（入力の画面で、どの欄がどこかが分かるように） */
  fig: (p: T, blank?: boolean) => Scene;
  text: (p: T) => string;
  ask: (p: T) => Ask;
  start: (p: T) => string;
  solve: (p: T) => KitSolution;
  make: (t: Tools, lv: number) => Vals;
}

export const G_ANG = '角と長さ',
  G_COND = '平行四辺形になる条件',
  G_SPEC = '長方形・ひし形・正方形',
  G_PF = '証明',
  G_AREA = '平行線と面積';

/** 角の大きさ（記法） */
export const dg = (q: Rat | number): string => `${nMx(q, true)}°`;
export const cm = (q: Rat | number): string => `${nMx(q, true)}'cm'`;
export const cm2 = (q: Rat | number): string => `${nMx(q, true)}'cm'^2`;
/** ただの文字 */
export const tx = (q: Rat | number): string => plain(nMx(q, true));
/** 記法。分数は [分子/分母] になる（tx で書くと、ななめの線になって、式がくずれる） */
export const mx = (q: Rat | number): string => nMx(q, true);
export const num = qnum;
export const sumQ = (...a: readonly Rat[]): Rat => a.reduce((s, x) => qadd(s, x), Q(0));
/** 180 − a − b … */
export const rest = (...a: readonly Rat[]): Rat => a.reduce((s, x) => qsub(s, x), Q(180));
export const half = (q: Rat): Rat => qdiv(q, Q(2));
export const twice = (q: Rat): Rat => qmul(q, Q(2));
export const col = (pen: Pen, s: string): string => `#${pen}{${s}}`;
export const M = (s: string): string => `$${s}$`;
export const CIRC = ['"①"', '"②"', '"③"', '"④"'];

/** 「∠A は、」「もとの面積は、」。記号のあとだけ、空きを入れる */
const ha = (name: string): string => `${name}${/[A-Za-z0-9]$/.test(name) ? ' ' : ''}は、`;
/** 角の大きさを1つ読む */
export function rAng(v: Vals, i: number, name: string, min: number, max: number, how: string = '図がつぶれて、見えなくなるため'): Rat {
  const q = rNum(v.f[i] ?? [], name, { noFrac: true });
  const n = qnum(q);
  if (n <= 0) throw new UserError(`${ha(name)}0° より大きい角にしてください`);
  if (n >= 180) throw new UserError(`${ha(name)}180° より小さい角にしてください`);
  if (n < min || n > max) throw new UserError(`${ha(name)}${min}° から ${max}° までにしてください（${how}）`);
  if (10 % q.d) throw new UserError(`${ha(name)}小数第1位までにしてください`);
  return q;
}
/** 長さ・面積を1つ読む */
export function rLen(v: Vals, i: number, name: string, max: number = 100, unit: string = 'cm'): Rat {
  const q = rNum(v.f[i] ?? [], name, { noFrac: true });
  const n = qnum(q);
  if (n <= 0) throw new UserError(`${ha(name)}0 より大きい数にしてください`);
  if (n > max) throw new UserError(`${ha(name)}${max}${unit === 'cm²' ? ' cm²' : unit ? ` ${unit}` : ''} までにしてください`);
  if (10 % q.d) throw new UserError(`${ha(name)}小数第1位までにしてください`);
  return q;
}
export const numField = (name: string): Kind['f'][number] => ({ name, ops: '.', size: 's' });
/** 5° きざみが多め、ときどき1° きざみの角 */
export const niceAng = (t: Tools, a: number, b: number): number => (t.chance(0.5) ? t.ri(Math.ceil(a / 5), Math.floor(b / 5)) * 5 : t.ri(a, b));
export const evenAng = (t: Tools, a: number, b: number): number => t.ri(Math.ceil(a / 2), Math.floor(b / 2)) * 2;

/** 値つきの、まちがいの選択肢。値が正解と同じになるもの・0 以下になるものは出さない */
export const ngv = (ok: Rat, list: readonly (false | null | readonly [expr: string, v: Rat, why: string])[]): Ng[] => {
  const seen = [num(ok)];
  const out: Ng[] = [];
  for (const x of list) {
    if (!x || num(x[1]) <= 0 || seen.some((s) => Math.abs(s - num(x[1])) < 1e-9)) continue;
    seen.push(num(x[1]));
    out.push([M(x[0]), x[2]]);
  }
  return out;
};
export const ngd = (ok: Rat, list: readonly (false | null | readonly [v: Rat, why: string])[]): Ng[] => ngv(ok, list.map((x) => x && ([dg(x[0]), x[0], x[1]] as const)));
export const ngl = (ok: Rat, list: readonly (false | null | readonly [v: Rat, why: string])[]): Ng[] => ngv(ok, list.map((x) => x && ([cm(x[0]), x[0], x[1]] as const)));

/* ---- 平行四辺形のかたち（A 左上・B 左下・C 右下・D 右上） ---- */

export interface Pg {
  A: P2;
  B: P2;
  C: P2;
  D: P2;
  O: P2;
}
export const BOX = { x0: 34, y0: 30, x1: 309, y1: 176 };
/** ∠B が b 度、AB と BC の長さが ab、bc の平行四辺形を、紙に入れる */
export function pgram(b: number, ab: number = 3, bc: number = 4.6, box = BOX): Pg {
  const B: P2 = [0, 0],
    A = polar(B, ab, b),
    C: P2 = [bc, 0],
    D: P2 = [A[0] + bc, A[1]];
  const f = fitTo([A, B, C, D] as const, box);
  return { A: f[0], B: f[1], C: f[2], D: f[3], O: mid(f[0], f[2]) };
}
/** 大きさをそのままに（紙に入れなおさずに）かたむける。動く図で、辺の長さが変わって見えないように */
export function pgAt(b: number, ab: number, bc: number, y: number = 34, cx: number = 171): Pg {
  const A0 = polar([0, 0], ab, b);
  const dx = cx - (A0[0] + bc) / 2;
  const B: P2 = [dx, y],
    A: P2 = [A0[0] + dx, A0[1] + y],
    C: P2 = [bc + dx, y],
    D: P2 = [A0[0] + bc + dx, A0[1] + y];
  return { A, B, C, D, O: mid(A, C) };
}
export const ptsOf = (g: Pg): P2[] => [g.A, g.B, g.C, g.D];

type Deco = Partial<Omit<LineSpec, 'id' | 'a' | 'b'>>;
/** 辺の向き。平行な2つの辺で、印（>）の向きがそろうように決めておく */
export const DIRS: Record<string, [keyof Pg, keyof Pg]> = { AB: ['B', 'A'], DC: ['C', 'D'], AD: ['A', 'D'], BC: ['B', 'C'], AC: ['A', 'C'], BD: ['B', 'D'], AO: ['A', 'O'], CO: ['O', 'C'], BO: ['B', 'O'], DO: ['O', 'D'] };
export const nameAll = (P: Record<string, P2>, from: P2, ks: string = Object.keys(P).join('')): NameSpec[] => [...ks].map((k) => ({ p: P[k], v: k, from }));

export interface PgFig {
  h?: number;
  /** 辺・対角線のかざり。辺の4本は、書かなくても出る。対角線は、書いたときだけ */
  s?: Record<string, Deco>;
  angs?: AngSpec[];
  lines?: LineSpec[];
  els?: El[];
  back?: El[];
  names?: NameSpec[];
  /** O の名前を出すか */
  o?: boolean;
  fill?: Pen;
  alt: string;
}
export function pgFig(g: Pg, f: PgFig, prev?: Scene | null): Scene {
  const s = f.s ?? {};
  const ks = [...new Set(['AB', 'DC', 'AD', 'BC', ...Object.keys(s)])];
  return angleScene(
    {
      h: f.h ?? 206,
      lines: [...ks.map((k): LineSpec => ({ id: k, a: g[DIRS[k][0]], b: g[DIRS[k][1]], ...s[k] })), ...(f.lines ?? [])],
      angs: f.angs,
      names: [...nameAll({ A: g.A, B: g.B, C: g.C, D: g.D }, g.O), ...(f.o ? [{ p: g.O, v: 'O' } as NameSpec] : []), ...(f.names ?? [])],
      back: [...(f.fill ? [poly('face', ptsOf(g), { pen: f.fill, fill: 0.09, line: false })] : []), ...(f.back ?? [])],
      els: f.els,
      alt: f.alt,
    },
    prev,
  );
}

/* ---- 半回転：平行四辺形が、自分にぴったり重なる ---- */

export type TurnOf = 'side' | 'ang' | 'dia';
/** 対角線の交点 O のまわりに deg だけ回した写しを、もとの図に重ねた図 */
export function turnFig(g: Pg, deg: number, of: TurnOf): Scene {
  const r = (p: P2): P2 => rot(p, deg, g.O);
  const [A, B, D] = [g.A, g.B, g.D].map(r);
  const end = deg >= 180;
  return angleScene({
    h: 232,
    back: [poly('copy', ptsOf(g).map(r), { pen: 'b', fill: 0.16, line: false })],
    lines: [
      ...(['AB', 'DC', 'AD', 'BC'] as const).map((k): LineSpec => ({ id: k, a: g[DIRS[k][0]], b: g[DIRS[k][1]], o: of === 'dia' ? 0.5 : 0.75, ...(end && of === 'side' ? { pen: k === 'AB' || k === 'DC' ? 'a' : 'c', w: 4, o: 1 } : {}) })),
      ...(of === 'dia' ? (['AC', 'BD'] as const).map((k): LineSpec => ({ id: k, a: g[DIRS[k][0]], b: g[DIRS[k][1]], o: 0.6 })) : []),
      ...(of === 'side'
        ? [
            { id: 'm1', a: B, b: A, pen: 'a' as Pen, w: 5 },
            { id: 'm2', a: A, b: D, pen: 'c' as Pen, w: 5 },
          ]
        : []),
      ...(of === 'dia'
        ? [
            { id: 'm1', a: g.O, b: A, pen: 'a' as Pen, w: 5 },
            { id: 'm2', a: g.O, b: B, pen: 'c' as Pen, w: 5 },
          ]
        : []),
    ],
    angs:
      of === 'ang'
        ? [
            { id: 'wa', w: turnW(wedge(g.B, g.A, g.D), deg, g.O), pen: 'a', v: '●', at: { d: 22 } },
            { id: 'wb', w: turnW(wedge(g.A, g.B, g.C), deg, g.O), pen: 'c', v: '○', at: { d: 22 } },
          ]
        : [],
    names: [...nameAll({ A: g.A, B: g.B, C: g.C, D: g.D }, g.O), { p: g.O, v: 'O', dot: true }],
    alt: `平行四辺形 ABCD の写しを、対角線の交点 O のまわりに ${Math.round(deg)} 度回した図${end ? '。もとの図に、ぴったり重なった' : ''}`,
  });
}
/** 回しても紙からはみ出さない大きさの平行四辺形 */
export const turnPg = (b: number): Pg => {
  const k = Math.min(140, Math.max(40, b));
  const p = pgram(k, 3, 4.4, { x0: 72, y0: 56, x1: 271, y1: 176 });
  return p;
};
export const turnFrames = (b: number, of: TurnOf): Scene[] => [0, 45, 90, 135, 180].map((d) => turnFig(turnPg(b), d, of));

export { add, centroid, fitTo, lerpP, mid, mul, polar, rot, sub };
export type { P2, Rat };
