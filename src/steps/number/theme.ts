/* 正の数・負の数（中1）。型ごとの中身は、同じフォルダの s-line.ts などに分けてある。ここでは、それを1つの単元にまとめる。 */
import { UserError } from '../../core/step.ts';
import type { Scene } from '../../figure/scene.ts';
import type { Kind, Theme } from '../../kit/theme.ts';
import { nodesStr, type Vals } from '../../kit/vals.ts';
import { T, type Sub } from './base.ts';
import { magicFig } from './figs2.ts';
import { points } from './points.ts';
import { abs, absb, absn, absr, betw, comp, dist } from './s-abs.ts';
import { basd, base, day, gap, hike } from './s-base.ts';
import { cyc, lback, lpick, lsign, magic } from './s-letter.ts';
import { away, orig } from './s-plus.ts';
import { flip, line, move, opp, read, sign } from './s-line.ts';
import { cls, dice, janken, set, tz, tz2 } from './s-time.ts';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = Sub<any>;
/** 入力の画面にならぶ順番 */
const SUBS: Any[] = [sign, opp, flip, line, read, move, abs, absn, absr, absb, betw, comp, dist, away, base, basd, orig, day, hike, gap, tz, tz2, dice, janken, cls, set, lsign, lpick, lback, magic, cyc];
const BY = new Map(SUBS.map((s) => [s.kind.k, s]));

/** 同じ型を n 回ならべる（n が大きいほど、よく出る） */
const x = (n: number, s: Any): Any[] => Array<Any>(n).fill(s);
const LEVELS: Any[][] = [
  /* 1：符号と数直線 */
  [...x(3, sign), ...x(2, opp), ...x(2, flip), ...x(3, line), ...x(3, read), ...x(3, move), ...x(2, cls)],
  /* 2：絶対値と大小 */
  [...x(2, abs), ...x(2, absn), ...x(3, absr), ...x(2, betw), ...x(4, comp), ...x(2, dist), ...x(1, absb), ...x(1, away)],
  /* 3：基準とのちがい */
  [...x(4, base), ...x(3, basd), ...x(2, orig), ...x(3, day), ...x(2, hike), ...x(3, gap)],
  /* 4：数の集合と応用 */
  [...x(2, tz), ...x(2, tz2), ...x(2, set), ...x(3, magic), ...x(3, lsign), ...x(1, lpick), ...x(1, lback), ...x(2, cyc), ...x(1, dice), ...x(1, janken)],
];

export interface P {
  k: string;
  p: unknown;
}
const sub = (k: string): Any => {
  const s = BY.get(k);
  if (!s) throw new UserError('問題の種類を、えらびなおしてください');
  return s;
};

/** 打っている間の図。解き方の1枚目と同じ図を見せる（答えは、まだ出ていない） */
function preview(s: Any, v: Vals): Scene | null {
  if (s === (magic as Any)) {
    /* 魔方陣は、とける前でも、打った数がどのますに入るかを見せる */
    const g = v.f.map((f) => (f.length && /^-?\d{1,3}(\.\d)?$/.test(nodesStr(f)) ? nodesStr(f) : null));
    return magicFig(g, { given: g.map(() => true) }, `魔方陣。${g.map((q) => (q ? T(q) : '空')).join('、')}`);
  }
  if (s.kind.f.length && v.f.every((f) => !f.length)) return null;
  try {
    return s.solve(s.read(v)).S[0].fig ?? null;
  } catch (e) {
    if (e instanceof UserError) return null;
    throw e;
  }
}

export const theme: Theme<P> = {
  id: 'number',
  kinds: SUBS.map((s): Kind => ({ ...s.kind, preview: (v) => preview(s, v) })),
  make: (lv, t) => t.pick(LEVELS[lv - 1]).make(t, lv),
  read(v) {
    const s = sub(v.k);
    /* 欄の無い型でも、入力の画面は空の欄を1つ渡してくることがある。欄の数を型に合わせておく */
    if (!s.kind.f.length) v.f = [];
    return { k: v.k, p: s.read(v) };
  },
  text: (q) => sub(q.k).text(q.p),
  ask: (q) => sub(q.k).ask(q.p),
  start: (q) => sub(q.k).start(q.p),
  solve: (q) => sub(q.k).solve(q.p),
  points,
};
