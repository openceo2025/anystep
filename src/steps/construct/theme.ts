/* 作図（中1）。型ごとの中身は、同じフォルダのファイルに分けてある。ここでは、それを1つの単元にまとめる。
 *   pad.ts 紙・コンパス・定規の動き　　hands.ts 基本の作図の手　　whys.ts なぜ？　　points.ts まとめ
 *   basic.ts 3つの基本の作図　　copy.ts 長さ・角・三角形をうつす　　angs.ts いろいろな角・正多角形　　shape.ts 高さ・平行線・交わる円
 *   place.ts 条件に合う点・円の中心　　touch.ts 接線・接する円　　uses.ts 折り目・最短の道・回転の中心 */
import { UserError } from '../../core/step.ts';
import type { Scene } from '../../figure/scene.ts';
import type { Kind, Theme } from '../../kit/theme.ts';
import type { Vals } from '../../kit/vals.ts';
import { angk, reg } from './angs.ts';
import { ab, pb, pl } from './basic.ts';
import { ca, ct, len } from './copy.ts';
import { figOf, type Sub } from './hands.ts';
import { axis, c3, cen, onl, ptk, rotc } from './place.ts';
import { points } from './points.ts';
import { far } from './far.ts';
import { para, tri, two } from './shape.ts';
import { ta, tan, tc, tp, tq } from './touch.ts';
import { fold, sh2, short } from './uses.ts';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = Sub<any>;
const SUBS: Any[] = [pb, ab, pl, len, ca, ct, angk, reg, tri, para, two, onl, ptk, cen, c3, rotc, axis, tan, tq, tc, tp, ta, far, fold, short, sh2];
const BY = new Map(SUBS.map((s) => [s.kind.k, s]));

/** 同じ型を n 回ならべる（n が大きいほど、よく出る） */
const x = (n: number, s: Any): Any[] => Array<Any>(n).fill(s);
const LEVELS: Any[][] = [
  /* 1：3つの基本の作図 */
  [...x(4, pb), ...x(4, ab), ...x(5, pl), ...x(2, len)],
  /* 2：いろいろな角・三角形 */
  [...x(5, angk), ...x(3, reg), ...x(3, tri), ...x(2, ca), ...x(2, ct), ...x(2, para), ...x(2, two), ...x(2, pb)],
  /* 3：条件に合う点・円の中心・接線 */
  [...x(3, onl), ...x(4, ptk), ...x(3, cen), ...x(2, c3), ...x(4, tan), ...x(3, tq), ...x(1, tc), ...x(1, pl), ...x(2, axis)],
  /* 4：最短の道・折り目・組み合わせ */
  [...x(4, short), ...x(2, sh2), ...x(4, fold), ...x(3, angk), ...x(2, c3), ...x(2, rotc), ...x(2, tp), ...x(2, ta), ...x(2, far), ...x(2, tri), ...x(1, reg), ...x(2, ptk)],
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

/** 入力中の図。まだ読めない間は、例の数で形だけを出す */
function preview(s: Any, v: Vals): Scene | null {
  try {
    return figOf(s.pad(s.read(v)));
  } catch (e) {
    if (!(e instanceof UserError)) throw e;
    /* 欄がぜんぶうまっているのに読めないときは、前の図のまま */
    if (v.f.length && v.f.every((f) => f.length)) return null;
    for (const ex of s.kind.ex) {
      try {
        return figOf(s.pad(s.read({ ...ex, o: v.o })));
      } catch {
        /* この例では、えらんだ図にならない。次の例へ */
      }
    }
    return null;
  }
}

export const theme: Theme<P> = {
  id: 'construct',
  kinds: SUBS.map((s): Kind => ({ ...s.kind, preview: (v) => preview(s, v) })),
  make: (lv, t) => t.pick(LEVELS[lv - 1]).make(t, lv),
  read(v) {
    const s = sub(v.k);
    /* 数の欄が無い型でも、入力の画面は、空の欄を1つ渡してくる。欄の数を型に合わせておく（共有リンクがこわれないように） */
    if (!s.kind.f.length) v.f = [];
    return { k: v.k, p: s.read(v) };
  },
  text: (q) => sub(q.k).text(q.p),
  ask: (q) => sub(q.k).ask(q.p),
  start: (q) => sub(q.k).start(q.p),
  solve: (q) => sub(q.k).solve(q.p),
  points,
};
