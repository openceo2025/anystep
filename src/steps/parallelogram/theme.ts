/* 平行四辺形STEP（中2）。型ごとの中身は、同じフォルダのファイルに分けてある。ここでは、それを1つの単元にまとめる。 */
import { UserError } from '../../core/step.ts';
import type { Scene } from '../../figure/scene.ts';
import type { Kind, Theme } from '../../kit/theme.ts';
import type { Vals } from '../../kit/vals.ts';
import { abi, adg, aec, ang, aox } from './ang.ts';
import { eqa, rat } from './area.ts';
import type { Sub } from './base.ts';
import { cnum, cond } from './cond.ts';
import { tape, tool } from './job.ts';
import { dia, len } from './len.ts';
import { draw } from './draw.ts';
import { angr, angx, ins } from './more.ts';
import { PF } from './pf.ts';
import { points } from './points.ts';
import { midq, rha, spa, spl } from './spa.ts';
import { kin, prop, spec } from './spec.ts';
import { trans } from './trans.ts';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = Sub<any>;
const SUBS: Any[] = [ang, adg, aox, abi, aec, len, dia, prop, cond, cnum, draw, tool, spec, kin, spa, spl, rha, tape, midq, eqa, rat, trans, angr, angx, ins, ...PF];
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
  /* 1 性質と角・長さ */
  [...x(4, ang), ...x(1, angr), ...x(1, angx), ...x(3, adg), ...x(2, abi), ...x(4, len), ...x(2, dia), ...x(2, prop), ...pf('pfp', 'pfg')],
  /* 2 平行四辺形の条件：見分ける → 証明に使う */
  [...x(6, cond), ...x(3, cnum), ...x(2, draw), ...x(1, tool), ...x(1, aox), ...pf('pfc', 'pfm', 'pfo', 'pfo', 'pfe', 'pfe', 'pfd', 'pfd', 'pfx', 'pfb', 'pfh')],
  /* 3 特別な平行四辺形 */
  [...x(4, spec), ...x(3, kin), ...x(4, spa), ...x(1, spl), ...x(1, rha), ...x(1, tape), ...x(3, midq), ...pf('pfl', 'pfv', 'pfs', 'pfs', 'pfw', 'pfq')],
  /* 4 平行線と面積、2つのことを組み合わせる問題 */
  [...x(5, eqa), ...x(4, rat), ...x(2, ins), ...x(5, trans), ...x(2, aec), ...x(2, len), ...pf('pfr', 'pfr', 'pfn', 'pft', 'pfb')],
];

export interface P {
  k: string;
  p: unknown;
}

/** 入力中の図。数がまだ入っていない間も、どの角が①②なのかが分かるように、例の数で形だけを出す */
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
  id: 'parallelogram',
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
