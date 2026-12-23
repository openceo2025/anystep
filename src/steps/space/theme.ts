/* 空間図形（中1）。型ごとの中身は、同じフォルダのファイルに分けてある。ここでは、それを1つの単元にまとめる。
 *   lv1.ts いろいろな立体　　lv2.ts 直線と平面の位置関係　　lv3.ts 回転体・投影図　　lv4.ts 展開図・最短の道
 *   bodies.ts 立体の計算　　figs.ts 図の土台　　nets.ts 展開図を折る計算　　points.ts まとめ */
import { UserError } from '../../core/step.ts';
import type { Scene } from '../../figure/scene.ts';
import type { Kind, Theme } from '../../kit/theme.ts';
import type { Vals } from '../../kit/vals.ts';
import type { Sub } from './base.ts';
import { LV1 } from './lv1.ts';
import { LV2 } from './lv2.ts';
import { LV3 } from './lv3.ts';
import { LV4 } from './lv4.ts';
import { points } from './points.ts';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = Sub<any>;
const SUBS: Any[] = [LV1, LV2, LV3, LV4].flatMap((o) => Object.values(o) as Any[]);
const BY = new Map(SUBS.map((s) => [s.kind.k, s]));

/** 同じ型を n 回ならべる（n が大きいほど、よく出る） */
const x = (n: number, s: Any): Any[] => Array<Any>(n).fill(s);
const LEVELS: Any[][] = [
  [...x(3, LV1.sort), ...x(5, LV1.cnt), ...x(4, LV1.back), ...x(3, LV1.poly), ...x(2, LV1.isreg), ...x(2, LV1.corner), ...x(1, LV1.dual)],
  [...x(2, LV2.plane), ...x(4, LV2.pair), ...x(6, LV2.edge), ...x(2, LV2.diag), ...x(3, LV2.lface), ...x(3, LV2.face), ...x(2, LV2.dist), ...x(4, LV2.truth)],
  [...x(3, LV3.move), ...x(4, LV3.rev), ...x(1, LV3.ball), ...x(3, LV3.revx), ...x(2, LV3.revr), ...x(4, LV3.proj), ...x(3, LV3.projr), ...x(2, LV3.high)],
  [...x(2, LV4.isnet), ...x(3, LV4.netf), ...x(4, LV4.netp), ...x(2, LV4.nete), ...x(1, LV4.cyl), ...x(1, LV4.cylr), ...x(4, LV4.cone), ...x(2, LV4.coner), ...x(1, LV4.conel), ...x(2, LV4.short), ...x(2, LV4.shortt), ...x(2, LV4.shortc)],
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
    if (!s.kind.f.length) return s.fig(s.read({ ...v, f: [] }));
    return s.fig(s.read(v));
  } catch (e) {
    if (!(e instanceof UserError)) throw e;
    if (s.blank) return s.blank(v);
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
  id: 'space',
  kinds: SUBS.map((s): Kind => ({ ...s.kind, preview: (v) => preview(s, v) })),
  make: (lv, t) => t.pick(LEVELS[lv - 1]).make(t),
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
