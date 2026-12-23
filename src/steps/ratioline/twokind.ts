/* 「2本の線分の比が等しい」型（ピラミッド形・砂時計形・平行線・二等分線）の、入力から1問を作るまで。
 * 図の形と言葉だけを型ごとに書けば、読みとり・断り・途中式は、ここでまとめて作る。 */
import { UserError } from '../../core/step.ts';
import type { Scene } from '../../figure/scene.ts';
import { steps, type Builder } from '../../kit/build.ts';
import { say } from '../../kit/line.ts';
import type { Kind } from '../../kit/theme.ts';
import { vals, type Vals } from '../../kit/vals.ts';
import { fX, nt, nv, qadd, qeq, qmul, rLenX, type Rat } from './base.ts';
import { Desk, key, roomy, type Pic } from './fig.ts';
import type { Job, Part } from './base.ts';
import { canTwo, checkTwo, closure, solveTwo, type Two, type TwoLook } from './two.ts';

export interface Ctx {
  /** 打った長さ */
  given: Map<string, Rat>;
  /** 言えることをぜんぶ足した長さ */
  all: Map<string, Rat>;
  /** [線分, 書き方] */
  xs: [string, string][];
  /** 小さいほう ÷ 全体（図の形に使う） */
  r: number;
  opts: readonly string[];
}
export interface TwoKind {
  k: string;
  name: string;
  group: string;
  sub: string;
  form: string;
  f: string[];
  o?: Kind['o'];
  ex: [Record<string, string | number>, string[]?][];
  note?: string;
  two: (opts: readonly string[]) => Two;
  /** この型の数の合わないわけ（「DE//BC になりません」） */
  bad: string;
  /** 問題文のはじめ */
  intro: (c: Ctx) => string;
  title: (c: Ctx) => string;
  check?: (c: Ctx) => void;
  pic: (c: Ctx) => Pic;
  /** はじめの図につける印 */
  setup?: (d: Desk, c: Ctx) => void;
  start: (c: Ctx) => string;
  /** 比の式の前に入れる手（図の中の形を見つける） */
  open?: (b: Builder, d: Desk, c: Ctx, seen: Set<string>) => void;
  look: (d: Desk, c: Ctx) => TwoLook;
  /** たしかめの文に足す言葉 */
  done: string;
}
/** 名前つきの値 → 欄の順 */
export const fill = (f: readonly string[], m: Record<string, string | number>): (string | number)[] => f.map((n) => m[n] ?? '');

export function twoPart(o: TwoKind): Part {
  const ctx = (v: Vals): Ctx => {
    const two = o.two(v.o);
    const given = new Map<string, Rat>(),
      xs: [string, string][] = [];
    o.f.forEach((n, i) => {
      const r = rLenX(v, i, n);
      if (r === 'x' || r === 'y') xs.push([n, r]);
      else if (r) given.set(n, r);
    });
    if (!xs.length) throw new UserError('求めたい長さの欄に x を入れてください。もう1つ求めるときは y も使えます');
    if (new Set(xs.map((x) => x[1])).size < xs.length) throw new UserError('同じ文字が2つの欄に入っています。1つは x、もう1つは y にしてください');
    if (xs[0][1] === 'y' && xs.length === 2) xs.reverse();
    if (given.size < 2) throw new UserError('分かっている長さが足りません。3つくらい入れてください');
    checkTwo(two, given, o.bad);
    const can = canTwo(
      two,
      given,
      xs.map((x) => x[0]),
    );
    if (!can.ok) throw new UserError('この長さだけでは求められません。同じ線の上の長さを2つと、x と同じ線の上の長さを1つ入れてください');
    if (can.onlySum) throw new UserError('この問題は、たし算・ひき算だけで求められます。比を使う問題になるように、もう1本の線の長さも入れてください');
    const { all, r } = closure(two, given);
    for (const [, x] of all) if (x.n <= 0) throw new UserError('長さが 0 以下になってしまいます。長さを見なおしてください');
    for (const [n, x] of all) if (x.n / x.d > 999) throw new UserError(`${n} がとても長くなってしまいます。もっと近い長さにしてください`);
    const c: Ctx = { given, all, xs, r: r!.n / r!.d, opts: v.o };
    o.check?.(c);
    roomy(o.pic(c));
    return c;
  };
  const desk = (c: Ctx): Desk => {
    const d = new Desk(o.pic(c));
    for (const n of o.f) {
      const x = c.xs.find((y) => y[0] === n);
      if (x) d.put(n, x[1], 'e');
      else if (c.given.has(n)) d.put(n, nv(c.given.get(n)!));
    }
    o.setup?.(d, c);
    return d;
  };
  const list = (c: Ctx): string => o.f.filter((n) => c.given.has(n)).map((n) => `$${n}=${nv(c.given.get(n)!)}'cm'$`).join('、');
  return {
    kind: {
      k: o.k,
      name: o.name,
      group: o.group,
      sub: o.sub,
      form: o.form,
      f: o.f.map(fX),
      ...(o.o ? { o: o.o } : {}),
      ex: o.ex.map(([m, os]) => vals(o.k, fill(o.f, m), os ?? [])),
      note: o.note ?? '求める長さに x（もう1つあれば y）を入れる。使わない欄は、空のままでよい',
      preview: (v): Scene => desk(ctx(v)).look(),
    },
    read(v): Job {
      const c = ctx(v);
      const asks = c.xs.map(([, x]) => `$${x}$`).join('、');
      return {
        text: `${o.title(c)} ${o.f.filter((n) => c.given.has(n)).map((n) => `${n}=${nt(c.given.get(n)!)}`).join(' ')} → ${c.xs.map((x) => x[0]).join('、')}`,
        ask: { text: `${o.intro(c)}\n${list(c)}、\n${c.xs.map(([n, x]) => `$${n}=${x}'cm'$`).join('、')} のとき、${asks} の値を求めよう。` },
        start: '等しい比を見つけて、長さを求める',
        solve() {
          const b = steps(),
            d = desk(c),
            seen = new Set<string>();
          b.start(say(`${list(c)}\n求めるのは ${c.xs.map(([n, x]) => `$#e{${x}}=${n}$`).join('、')}`), { label: '図に書きこむ', goal: '分かっている長さを、図に書く', desc: o.start(c), fig: d.look() });
          o.open?.(b, d, c, seen);
          const v2 = solveTwo(b, d, o.two(c.opts), c.given, c.xs, o.look(d, c), seen);
          return b.done({ answer: c.xs.map(([n, x]) => `$${x}=${nv(v2.get(n)!)}$`).join('、'), check: checkText(o.two(c.opts), closure(o.two(c.opts), v2).all, v2, c) + o.done, doneGoal: '等しい比から、長さが求められた！' });
        },
      };
    },
  };
}
/** たしかめ：解くときに使わなかった見方（何倍になっているか・外側と内側の積）で、もう一度見る */
function checkText(two: Two, all: Map<string, Rat>, v: Map<string, Rat>, c: Ctx): string {
  const x = c.xs[c.xs.length - 1][0];
  const lines = [...two.rows, ...(two.base ? [two.base] : [])].map((r) => ({ u: r.u ?? '', l: r.l ?? '', w: r.w ?? '' }));
  const dst = lines.find((r) => [r.u, r.l, r.w].includes(x))!;
  for (const src of lines) {
    if (src === dst) continue;
    for (const [p, q] of [
      ['u', 'l'],
      ['u', 'w'],
      ['l', 'w'],
    ] as const) {
      const n = [src[p], dst[p], src[q], dst[q]];
      if (n.some((s) => !s || !all.has(s)) || ![dst[p], dst[q]].includes(x)) continue;
      if (!n.every((s) => v.has(s))) continue;
      const [a, e, g, h] = n.map((s) => all.get(s)!);
      const P1 = qmul(a, h),
        P2 = qmul(g, e);
      if (!qeq(P1, P2)) continue;
      return `はじめの長さで積をくらべると、$${n[0]}×${n[3]}=${nv(a)}×${nv(h)}=${nv(P1)}$、$${n[2]}×${n[1]}=${nv(g)}×${nv(e)}=${nv(P2)}$。同じになった！`;
    }
  }
  const w = lines.find((r) => r === dst && r.w && all.has(r.u) && all.has(r.l) && all.has(r.w));
  if (w) return `$${w.u}+${w.l}=${nv(all.get(w.u)!)}+${nv(all.get(w.l)!)}=${nv(qadd(all.get(w.u)!, all.get(w.l)!))}$ で、$${w.w}$ の長さと合っている！`;
  return '図の長さの大小と、答えの大小が合っている！';
}
export { key };
