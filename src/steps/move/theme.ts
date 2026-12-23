/* 図形の移動（中1）。型ごとの中身は、同じフォルダのファイルに分けてある。ここでは、それを1つの単元にまとめる。 */
import { UserError } from '../../core/step.ts';
import type { Scene } from '../../figure/scene.ts';
import type { Kind, Theme } from '../../kit/theme.ts';
import type { Vals } from '../../kit/vals.ts';
import { ANGS } from './ang.ts';
import type { Sub } from './base.ts';
import { combo } from './combo.ts';
import { axis, flip } from './flip.ts';
import { free } from './free.ts';
import { points } from './points.ts';
import { RELS } from './rel.ts';
import { slide, slidev } from './slide.ts';
import { TILES } from './tile.ts';
import { turn, turnv } from './turn.ts';
import { TWOS } from './two.ts';
import { WORDS } from './words.ts';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = Sub<any>;
const { line, count, angname, ps, dist } = WORDS;
const { rel, symfig } = RELS;
const { twopar, twocross, twomix } = TWOS;
const { tile, tileset } = TILES;
const { ang, angb, roll } = ANGS;
const SUBS: Any[] = [line, count, angname, ps, dist, slide, slidev, flip, axis, turn, turnv, free, rel, symfig, twopar, twocross, twomix, combo, tile, tileset, ang, angb, roll];
const BY = new Map(SUBS.map((s) => [s.kind.k, s]));

/** 同じ型を n 回ならべる（n が大きいほど、よく出る） */
const x = (n: number, s: Any): Any[] => Array<Any>(n).fill(s);
const LEVELS: Any[][] = [
  /* 1：線・角と記号 */
  [...x(3, line), ...x(1, count), ...x(3, angname), ...x(3, ps), ...x(3, dist)],
  /* 2：平行移動・対称移動 */
  [...x(4, slide), ...x(2, slidev), ...x(5, flip), ...x(2, axis), ...x(2, free), ...x(2, rel), ...x(1, symfig)],
  /* 3：回転移動 */
  [...x(5, turn), ...x(3, turnv), ...x(2, free), ...x(3, rel), ...x(2, symfig), ...x(2, ang)],
  /* 4：移動の組み合わせ・しきつめ・角度 */
  [...x(3, twopar), ...x(3, twocross), ...x(2, twomix), ...x(3, combo), ...x(4, tile), ...x(3, tileset), ...x(2, angb), ...x(2, roll)],
];

export interface P {
  k: string;
  p: unknown;
}
const sub = (k: string): Any => {
  const s = BY.get(k);
  if (!s) throw new UserError('問題の型を確認してください');
  return s;
};

/** 入力中の図。数がまだ入っていない間は、例の数で形だけを出す */
function preview(s: Any, v: Vals): Scene | null {
  try {
    return s.fig(s.read(v));
  } catch (e) {
    if (!(e instanceof UserError)) throw e;
    if (v.f.some((q) => q.length)) return null;
    const near = (q: Vals): number => q.o.filter((y, i) => y === v.o[i]).length;
    for (const q of [...s.kind.ex].sort((a, b) => near(b) - near(a))) {
      try {
        return s.fig(s.read({ ...q, o: v.o }));
      } catch {
        /* この例の数では、えらんだ図にならない。次の例へ */
      }
    }
    return null;
  }
}

export const theme: Theme<P> = {
  id: 'move',
  kinds: SUBS.map((s): Kind => ({ ...s.kind, preview: (v) => preview(s, v) })),
  make: (lv, t) => t.pick(LEVELS[lv - 1]).make(t, lv),
  read(v) {
    const s = sub(v.k);
    /* 数の欄が無い型でも、入力の画面は、空の欄を1つ渡してくる。欄の数を型に合わせておく */
    if (!s.kind.f.length) v.f = [];
    return { k: v.k, p: s.read(v) };
  },
  text: (q) => sub(q.k).text(q.p),
  ask: (q) => sub(q.k).ask(q.p),
  start: (q) => sub(q.k).start(q.p),
  solve: (q) => sub(q.k).solve(q.p),
  points,
};
