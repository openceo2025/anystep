/* 二等辺三角形STEP（中2）。型ごとの中身は、同じフォルダのファイルに分けてある。ここでは、それを1つの単元にまとめる。 */
import { UserError } from '../../core/step.ts';
import type { Scene } from '../../figure/scene.ts';
import type { Kind, Theme } from '../../kit/theme.ts';
import type { Vals } from '../../kit/vals.ts';
import type { Sub } from './base.ts';
import { area, peri } from './apply.ts';
import { angQ, cut, kase, part, ratio } from './basic.ts';
import { chain, gold } from './chain.ts';
import { equi, lenQ, para, sq, tape, zig } from './mix.ts';
import { PF } from './pf.ts';
import { points } from './points.ts';
import { rfind, rt } from './right.ts';
import { chg } from './chg.ts';
import { ori } from './fold.ts';
import { conv, defQ, eq3 } from './word.ts';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = Sub<any>;
const SUBS: Any[] = [part, angQ, cut, kase, ratio, chain, gold, equi, sq, para, zig, lenQ, peri, tape, rt, rfind, area, ...PF, eq3, chg, conv, defQ, ori];
const BY = new Map(SUBS.map((s) => [s.kind.k, s]));
const sub = (k: string): Any => {
  const s = BY.get(k);
  if (!s) throw new UserError('この単元に無い問題です');
  return s;
};

/** 同じ型を n 回ならべる（n が大きいほど、よく出る） */
const x = (n: number, s: Any): Any[] => Array<Any>(n).fill(s);
const pf = (...ks: string[]): Any[] => ks.map(sub);
const LEVELS: Any[][] = [
  /* 1 二等辺三角形の角：部分の名前、角を求める、頂角の二等分線、円の半径、定義と定理 */
  [...x(2, part), ...x(6, angQ), ...x(3, cut), ...x(2, chain), ...x(2, defQ)],
  /* 2 正三角形・角の応用 */
  [...x(2, kase), ...x(2, ratio), ...x(4, equi), ...x(3, chain), ...x(1, sq), ...x(2, para), ...x(1, zig), ...x(1, gold)],
  /* 3 直角三角形の合同：条件をえらぶ → さがす → 証明に使う */
  [...x(4, rt), ...x(3, rfind), ...pf('pdist', 'pdist', 'pperp', 'pperp', 'phyp', 'pcut', 'prt2'), ...x(2, area)],
  /* 4 証明と逆 */
  [...x(4, conv), ...pf('pbase', 'pside', 'pmid', 'peq', 'psq', 'pein', 'pfold', 'pbil', 'pin'), ...x(1, eq3), ...x(2, chg), ...x(2, ori), ...x(1, lenQ), ...x(2, peri), ...x(1, tape), ...x(1, para), ...x(1, equi)],
];

export interface P {
  k: string;
  p: unknown;
}

/** 入力中の図。数がまだ入っていない間も、どの角が ①② なのかが分かるように、例の数で形だけを出す */
function preview(s: Any, v: Vals): Scene | null {
  try {
    return s.fig(s.read(v));
  } catch (e) {
    if (!(e instanceof UserError)) throw e;
    /* 欄がぜんぶうまっているのに読めないときは、前の図のまま */
    if (v.f.some((q) => q.length) && v.f.every((q) => q.length)) return null;
    const same = (q: Vals): number => Number(q.o.join() === v.o.join());
    for (const q of [...s.kind.ex].sort((a, b) => same(b) - same(a))) {
      try {
        return s.fig(s.read({ ...q, o: v.o }), true);
      } catch {
        /* この例では、えらんだ図にならない。次の例へ */
      }
    }
    return null;
  }
}

export const theme: Theme<P> = {
  id: 'isosceles',
  kinds: SUBS.map((s): Kind => ({ ...s.kind, preview: (v) => preview(s, v) })),
  make: (lv, t) => t.pick(LEVELS[lv - 1]).make(t, lv),
  read(v) {
    const s = sub(v.k);
    /* 数の欄が無い型でも、入力の画面は、空の欄を1つ渡してくる。共有リンクがこわれないように、欄の数を型に合わせておく */
    if (!s.kind.f.length) v.f = [];
    return { k: v.k, p: s.read(v) };
  },
  text: (q) => sub(q.k).text(q.p),
  ask: (q) => sub(q.k).ask(q.p),
  start: (q) => sub(q.k).start(q.p),
  solve: (q) => sub(q.k).solve(q.p),
  points,
};
