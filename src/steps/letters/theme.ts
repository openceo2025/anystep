/* 文字を使った式（中1）。型ごとの中身は、forms.ts（書き方・式の値）、qty1.ts・qty2.ts（数量）、rel.ts（等式・不等式）、mean.ts（意味を読む）。
 * ここでは、それを1つの単元にまとめる。 */
import type { Tools } from '../../kit/rng.ts';
import type { Theme } from '../../kit/theme.ts';
import { UserError } from '../../core/step.ts';
import type { AnyMod } from './flow.ts';
import { niceAll, nicePoint, niceR } from './nice.ts';
import { back, FORMS, val1, val2, write } from './forms.ts';
import { mean, mrect, mrel } from './mean.ts';
import { points } from './points.ts';
import { avg, change, cost, cost2, dist, pct, per, salt, share, speed, time, unit } from './qty1.ts';
import { circle, digit, rect, remain, sort, stick, tri } from './qty2.ts';
import { left, solid, trap } from './qty3.ts';
import { ravg, rbuy, rchange, rcost, rdeal, rnum, roff, rtime, rtwo, rway, rweight } from './rel.ts';

/** 入力の画面にならぶ順番 */
export const MODS: AnyMod[] = [...FORMS, cost, cost2, change, avg, dist, speed, time, pct, salt, unit, per, share, left, digit, sort, remain, rect, tri, trap, solid, circle, stick, mean, mrect, mrel, rcost, rbuy, rchange, rdeal, rnum, rway, rtime, ravg, rweight, roff, rtwo];
const BY = new Map(MODS.map((m) => [m.kind.k, m]));

/** 読みとった問題。k は型の名前、p の形は型ごとにちがう */
export interface P {
  k: string;
  p: unknown;
}
const of = (k: string): AnyMod => {
  const m = BY.get(k);
  if (!m) throw new UserError('問題の種類を、えらびなおしてください');
  return m;
};

/** レベルごとに出す型。1つの [ ] が1つの場所で、どの場所も同じだけ出る。めずらしい型は、いくつかで1つの場所にする */
const LEVEL: Record<number, AnyMod[][]> = {
  1: [[write], [write], [write], [back]],
  2: [[val1], [val1], [val1], [val2], [val2]],
  3: [[cost, cost2, change], [cost2, avg], [dist, speed, time], [pct], [pct, salt], [unit], [per, share], [digit, sort, remain], [digit, sort], [rect, tri], [trap, solid, left], [circle], [stick, mean], [mean, mrect]],
  4: [[rcost], [rcost, rtwo], [rbuy], [rchange, rdeal], [rdeal], [rnum], [rway, rtime], [rtime, ravg], [rweight, roff], [mrel], [mrel]],
};

/** 地の文の「120 個」「1個 80 円」の空きを、行の変わらない空きにする（数と単位が、別の行に分かれないように） */
const tie = (s: string): string =>
  niceR(s.replace(/は ちょうど/g, 'はちょうど').replace(/\$(\d+(?:\.\d+)?)\$ (?=[円個人つ冊本])/g, '$1\u00a0'))
    .split('$')
    .map((p, i) => (i % 2 ? p : p.replace(/(\d) (?=[^\s\d])/g, '$1\u00a0').replace(/(\d[個人]) (?=\d)/g, '$1\u00a0')))
    .join('$');

/** ただの文字の題名で、「akm」を「a km」にする（文字と単位の間をあける） */
const UNIT = /\d+(?:km|cm|mm|kg|mL|dL|m|g|L)(?![a-zA-Z])|(\d*[a-z])(km|cm|mm|kg|mL|dL|m|g|L)(?![a-zA-Z])/g;
const unitGap = (s: string): string => s.replace(UNIT, (m, a: string | undefined, u: string) => (a && !/^(km|cm|mm|kg)$/.test(m) ? `${a} ${u}` : m));

export const theme: Theme<P> = {
  id: 'letters',
  kinds: MODS.map((m) => m.kind),
  make: (lv, t: Tools) => t.pick(t.pick(LEVEL[lv] ?? LEVEL[1])).make(t, lv),
  read: (v) => ({ k: v.k, p: of(v.k).read(v) }),
  text: ({ k, p }) => unitGap(of(k).text(p)),
  ask: ({ k, p }) => ({ text: tie(of(k).ask(p)) }),
  start: ({ k, p }) => of(k).start(p),
  solve: ({ k, p }) => niceAll(of(k).solve(p)),
  points: points.map(nicePoint),
};
export { back, val1, val2, write };
