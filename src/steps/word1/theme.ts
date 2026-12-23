/* 方程式の文章題（中1）。型ごとの中身は money.ts などに分けてある。ここでは、それを1つの単元にまとめる。 */
import { UserError } from '../../core/step.ts';
import type { Scene } from '../../figure/scene.ts';
import type { Theme } from '../../kit/theme.ts';
import type { Tools } from '../../kit/rng.ts';
import type { Vals } from '../../kit/vals.ts';
import { clock, tank } from './misc.ts';
import { buy1, buy2, give, left, same, save } from './money.ts';
import { each, short, split } from './more.ts';
import { age, cons, digit, num } from './nums.ts';
import { seat, share } from './people.ts';
import { points } from './points.ts';
import { avg, avgv } from './mean.ts';
import { chase, meet, pond } from './speed.ts';
import { mixr, pct, price } from './rate.ts';
import { area, dot, pat, rect } from './shape.ts';
import { salt2, salt3, water } from './salt.ts';
import { late, trip, way } from './speed2.ts';
import { work } from './work.ts';
import { glue, glueAll, gluePoint, type AnyWord } from './word.ts';

/** 入力の画面にならぶ順番 */
const WORDS: AnyWord[] = [buy1, buy2, each, same, left, save, give, split, share, short, seat, num, cons, digit, age, chase, meet, pond, trip, avgv, way, late, tank, clock, price, pct, mixr, water, salt2, salt3, avg, work, rect, area, dot, pat];
const BY = new Map(WORDS.map((w) => [w.kind.k, w]));

/** 読みとった問題。k は型の名前、p の形は型ごとにちがう */
export interface P {
  k: string;
  p: unknown;
}
const of = (k: string): AnyWord => {
  const w = BY.get(k);
  if (!w) throw new UserError('問題の種類を、えらびなおしてください');
  return w;
};

/** 図が無いと、どんな形かが分からない型。入力の画面でも、打っている間に図を見せる（解き方の1枚目と同じ図） */
const WITH_FIG: AnyWord[] = [rect, area, dot, pat, clock];
const firstFig = (w: AnyWord, v: Vals): Scene | null => w.solve(w.read(v)).S[0].fig ?? null;
function preview(w: AnyWord, v: Vals): Scene | null {
  if (v.f.some((x) => x.length)) return firstFig(w, v);
  /* まだ何も打っていない間。棒の図形は、数を出さない図なので、例の数で形だけを先に見せておける */
  return w === pat ? firstFig(w, { ...w.kind.ex[0], o: v.o }) : null;
}

/** レベルごとに出す型。1つの [ ] が1つの場所で、どの場所も同じだけ出る。
 *  よく出る型は2回書く。めずらしい型は2つで1つの場所にして、出すぎないようにする */
const LEVEL: Record<number, AnyWord[][]> = {
  1: [[each], [buy1], [buy2], [buy2], [same], [left], [save], [give], [split]],
  2: [[share], [share], [short], [seat], [num], [cons], [digit], [age], [rect], [pat]],
  3: [[chase], [chase], [meet], [pond], [trip], [trip], [avgv], [way], [late], [tank, clock]],
  4: [[price], [price], [pct], [mixr], [water], [salt2, salt3], [salt2], [avg], [work], [area, dot]],
};

export const theme: Theme<P> = {
  id: 'word1',
  kinds: WORDS.map((w) => (WITH_FIG.includes(w) ? { ...w.kind, preview: (v: Vals) => preview(w, v) } : w.kind)),
  make: (lv, t: Tools) => t.pick(t.pick(LEVEL[lv] ?? LEVEL[1])).make(t),
  read: (v) => ({ k: v.k, p: of(v.k).read(v) }),
  text: ({ k, p }) => of(k).text(p),
  ask: ({ k, p }) => ({ text: glue(of(k).ask(p)) }),
  start: ({ k, p }) => of(k).start(p),
  solve: ({ k, p }) => glueAll(of(k).solve(p)),
  points: points.map(gluePoint),
};
