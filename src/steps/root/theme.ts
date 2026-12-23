/* 平方根（中3）。型ごとの中身は s-*.ts に分けてある。ここでは、それを1つの単元にまとめる。 */
import { UserError } from '../../core/step.ts';
import type { Tools } from '../../kit/rng.ts';
import type { Theme } from '../../kit/theme.ts';
import type { AnyPart } from './part.ts';
import { points } from './points.ts';
import { apx, tbl, tbl2 } from './s-apx.ts';
import { btw, low, mid } from './s-btw.ts';
import { cls } from './s-cls.ts';
import { cmp } from './s-cmp.ts';
import { err, gap, pla, sig } from './s-err.ts';
import { nat } from './s-nat.ts';
import { natk } from './s-natk.ts';
import { part } from './s-part.ts';
import { dec, rep } from './s-rep.ts';
import { jud, sim, sq } from './s-sq.ts';
import { log, tile } from './s-tile.ts';

/** 入力の画面にならぶ順番 */
const PARTS: AnyPart[] = [sq, sim, jud, tile, cmp, btw, mid, low, apx, tbl, tbl2, log, cls, dec, rep, err, gap, sig, pla, nat, natk, part];
const BY = new Map(PARTS.map((x) => [x.kind.k, x]));

/** 読みとった問題。k は型の名前、p の形は型ごとにちがう */
export interface P {
  k: string;
  p: unknown;
}
const of = (k: string): AnyPart => {
  const x = BY.get(k);
  if (!x) throw new UserError('問題の種類を、えらびなおしてください');
  return x;
};

/** レベルごとに出す型と、出やすさ */
const LEVEL: Record<number, [AnyPart, number][]> = {
  /* 平方根と√／2乗すると□になる数 */
  1: [
    [sq, 40],
    [sim, 34],
    [jud, 14],
    [tile, 12],
  ],
  /* 大小とおよその値／2乗してくらべる */
  2: [
    [cmp, 28],
    [btw, 12],
    [mid, 9],
    [low, 9],
    [apx, 16],
    [tbl, 13],
    [tbl2, 6],
    [log, 7],
  ],
  /* 数の分類と近似値／無理数・有効数字 */
  3: [
    [cls, 27],
    [dec, 13],
    [rep, 13],
    [err, 15],
    [gap, 8],
    [sig, 15],
    [pla, 9],
  ],
  /* √が整数になる数／範囲・整数部分 */
  4: [
    [nat, 43],
    [natk, 8],
    [part, 27],
    [btw, 11],
    [cmp, 11],
  ],
};

export const theme: Theme<P> = {
  id: 'root',
  kinds: PARTS.map((x) => x.kind),
  make(lv, t: Tools) {
    const a = LEVEL[lv] ?? LEVEL[1];
    let x = t.rng() * a.reduce((s, [, w]) => s + w, 0);
    for (const [p, w] of a) if ((x -= w) < 0) return p.make(t, lv);
    return a[0][0].make(t, lv);
  },
  read: (v) => ({ k: v.k, p: of(v.k).read(v) }),
  text: ({ k, p }) => of(k).text(p),
  ask: ({ k, p }) => of(k).ask(p),
  start: ({ k, p }) => of(k).start(p),
  solve: ({ k, p }) => of(k).solve(p),
  points,
};
