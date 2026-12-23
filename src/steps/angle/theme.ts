/* 平行線と角（中2）。型ごとの中身は、同じフォルダのファイルに分けてある。ここでは、それを1つの単元にまとめる。 */
import { UserError } from '../../core/step.ts';
import type { Scene } from '../../figure/scene.ts';
import type { Kind, Theme } from '../../kit/theme.ts';
import type { Vals } from '../../kit/vals.ts';
import type { Sub } from './base.ts';
import { bend1, bend2, bend3, reg } from './bend.ts';
import { boom, boom2 } from './boom.ts';
import { bis } from './bis.ts';
import { tape, fold, fold3 } from './fold.ts';
import { letTri, letPara, letRat } from './letter.ts';
import { prove } from './prove.ts';
import { cond, cross2, cross3, judge, para, pos } from './lines.ts';
import { points } from './points.ts';
import { cut, ext, kind, ruler, tri, two } from './tri.ts';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = Sub<any>;
const SUBS: Any[] = [cross2, cross3, pos, para, judge, cond, tri, ext, kind, two, ruler, cut, bend1, bend2, bend3, reg, boom, boom2, bis, tape, fold, fold3, letTri, letRat, letPara, prove];
const BY = new Map(SUBS.map((s) => [s.kind.k, s]));

/** 同じ型を n 回ならべる（n が大きいほど、よく出る） */
const x = (n: number, s: Any): Any[] => Array<Any>(n).fill(s);
/** レベルごとの型。教科書とワークで、よく出る型を多めにする */
const LEVELS: Any[][] = [
  /* 1：直線が交わるときの角・平行線と角 */
  [...x(3, cross2), ...x(3, cross3), ...x(3, pos), ...x(4, para), ...x(2, judge), ...x(2, cond), ...x(2, prove)],
  /* 2：三角形の内角と外角 */
  [...x(3, tri), ...x(4, ext), ...x(2, kind), ...x(3, two), ...x(1, ruler), ...x(3, cut), ...x(2, prove)],
  /* 3：補助線をひく */
  [...x(4, bend1), ...x(3, bend2), ...x(3, boom), ...x(2, boom2), ...x(2, reg), ...x(1, prove)],
  /* 4：二等分線・折り返し・文字でおく */
  [...x(4, bis), ...x(2, tape), ...x(3, fold), ...x(3, fold3), ...x(2, letTri), ...x(2, letRat), ...x(2, letPara), ...x(1, bend3), ...x(1, reg), ...x(1, prove)],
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

/** 入力中の図。数がまだ入っていない間も、どの角が ①② なのかが分かるように、例の数で形だけを出す */
function preview(s: Any, v: Vals): Scene | null {
  try {
    return s.fig(s.read(v));
  } catch (e) {
    if (!(e instanceof UserError)) throw e;
    if (v.f.some((x) => x.length)) {
      /* 打ちかけの間は、前の図を残す。ただし、欄がぜんぶうまっているのに読めないときは、図を変えない */
      if (v.f.every((x) => x.length)) return null;
    }
    /* 同じ選択の例があれば、それを先に */
    const same = (x: Vals): number => Number(x.o.join() === v.o.join());
    for (const x of [...s.kind.ex].sort((p, q) => same(q) - same(p))) {
      try {
        return s.fig(s.read({ ...x, o: v.o }), true);
      } catch {
        /* この例では、えらんだ図にならない。次の例へ */
      }
    }
    return null;
  }
}

export const theme: Theme<P> = {
  id: 'angle',
  kinds: SUBS.map((s): Kind => ({ ...s.kind, preview: (v) => preview(s, v) })),
  make: (lv, t) => t.pick(LEVELS[lv - 1]).make(t, lv),
  read(v) {
    const s = sub(v.k);
    /* 数の欄が無い型（位置の名前・三角定規・説明）でも、入力の画面は、空の欄を1つ渡してくる。
     * そのままだと、共有コードの終わりに E が付いて、開けないリンクになる。ここで、欄の数を型に合わせておく */
    if (!s.kind.f.length) v.f = [];
    return { k: v.k, p: s.read(v) };
  },
  text: (q) => sub(q.k).text(q.p),
  ask: (q) => sub(q.k).ask(q.p),
  start: (q) => sub(q.k).start(q.p),
  solve: (q) => sub(q.k).solve(q.p),
  points,
};
