/* 多角形の角（中2）。型ごとの中身は、同じフォルダのファイルに分けてある。ここでは、それを1つの単元にまとめる。
 *   sums.ts 内角・外角の和　　mis.ts 分からない角　　regs.ts 正多角形・何角形・しきつめ　　diag.ts 対角線の本数
 *   star.ts 星形　　combo.ts 組み合わせの図　　figs.ts 図　　whys.ts なぜ？　　points.ts まとめ */
import { UserError } from '../../core/step.ts';
import type { Scene } from '../../figure/scene.ts';
import type { Kind, Theme } from '../../kit/theme.ts';
import type { Vals } from '../../kit/vals.ts';
import type { Sub } from './base.ts';
import { bisq, comb, hole, pdiag, tri3 } from './combo.ts';
import { diag, diagr } from './diag.ts';
import { diagt } from './diagt.ts';
import { mis, mix } from './mis.ts';
import { points } from './points.ts';
import { diff, find, ratio, reg1, tile } from './regs.ts';
import { star, starx } from './star.ts';
import { out, sum, times, way } from './sums.ts';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = Sub<any>;
const SUBS: Any[] = [sum, way, out, mis, mix, reg1, tile, find, ratio, diff, times, diag, diagr, diagt, star, starx, comb, pdiag, bisq, tri3, hole];
const BY = new Map(SUBS.map((s) => [s.kind.k, s]));

/** 同じ型を n 回ならべる（n が大きいほど、よく出る） */
const x = (n: number, s: Any): Any[] => Array<Any>(n).fill(s);
/** レベルごとの型。教科書とワークで、よく出る型を多めにする */
const LEVELS: Any[][] = [
  /* 1：三角形に分けて、内角の和 */
  [...x(4, sum), ...x(4, mis), ...x(2, way), ...x(1, diag), ...x(1, diagr)],
  /* 2：外角の和 */
  [...x(2, out), ...x(4, mis), ...x(4, mix), ...x(2, reg1), ...x(2, times)],
  /* 3：正多角形・何角形？ */
  [...x(4, reg1), ...x(4, find), ...x(2, ratio), ...x(1, diff), ...x(2, tile), ...x(2, diag), ...x(2, diagt), ...x(1, mis)],
  /* 4：星形・組み合わせ */
  [...x(1, star), ...x(3, starx), ...x(4, comb), ...x(3, pdiag), ...x(2, bisq), ...x(2, tri3), ...x(1, hole), ...x(1, mis)],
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
    return s.fig(s.read(v));
  } catch (e) {
    if (!(e instanceof UserError)) throw e;
    /* 欄がぜんぶうまっているのに読めないときは、前の図のまま */
    if (v.f.length && v.f.every((f) => f.length)) return null;
    for (const ex of s.kind.ex) {
      try {
        return s.fig(s.read({ ...ex, o: v.o }));
      } catch {
        /* この例では、えらんだ図にならない。次の例へ */
      }
    }
    return null;
  }
}

export const theme: Theme<P> = {
  id: 'polygon',
  kinds: SUBS.map((s): Kind => ({ ...s.kind, preview: (v) => preview(s, v) })),
  make: (lv, t) => t.pick(LEVELS[lv - 1]).make(t, lv),
  read(v) {
    const s = sub(v.k);
    /* 数の欄が無い型（星形の角の和）でも、入力の画面は、空の欄を1つ渡してくる。欄の数を型に合わせておく（共有リンクがこわれないように） */
    if (!s.kind.f.length) v.f = [];
    return { k: v.k, p: s.read(v) };
  },
  text: (q) => sub(q.k).text(q.p),
  ask: (q) => sub(q.k).ask(q.p),
  start: (q) => sub(q.k).start(q.p),
  solve: (q) => sub(q.k).solve(q.p),
  points,
};
