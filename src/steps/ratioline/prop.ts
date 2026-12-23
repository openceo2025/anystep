/* 比の式（a:b=c:x）を立てて、解くまでの手。どの型でも同じ言葉・同じ動きで出す。
 *
 *   比の式をつくる：名前で書く → 長さを入れる → 比を簡単にする
 *   x を求める：　　かけ算の式にする → 計算する → 両辺をわる
 * 手のたびに、図の中の「いま見ている線分」を光らせる。比を簡単にしたら、図の線分に ②、③ のような印をつける。 */
import { why, type Builder } from '../../kit/build.ts';
import { ctr, eq } from '../../kit/line.ts';
import type { Quiz, Why } from '../../kit/theme.ts';
import { chooseVal } from '../../kit/value.ts';
import type { Pen } from '../../math/m.ts';
import { Q, isLow, lenNg, low, nt, nv, qadd, qdiv, qmul, qsub, type Rat } from './base.ts';
import { key, type Desk, type Hi, type Lab, type Look } from './fig.ts';

/** 比の式の1つぶん。n 名前（空なら、比の数だけ）、v 値（分からないものは null）、s 図の線分（いくつかでもよい） */
export interface T4 {
  n: string;
  v: Rat | null;
  p: Pen;
  s?: string[];
}
export const t4 = (n: string, v: Rat | null, p: Pen, s: string[] = /^[A-Z]{2}$/.test(n) ? [n] : []): T4 => ({ n, v, p, s });

export interface PropOpt {
  /** 求める長さの書き方（'x' か 'AC' など） */
  x: string;
  goal?: string;
  desc: string;
  label?: string;
  why?: Why | null;
  quiz?: Quiz[] | null;
  /** 値の問いの、まちがいの候補（先に使う） */
  bad?: readonly (readonly [Rat | null, string] | null | false)[];
  look?: Look;
  /** 同じ「なぜ？」を2回出さないための、おぼえ書き */
  seen: Set<string>;
  /** 求めたあとの長さの色（省くと赤） */
  pen?: Pen;
}
export const once = (seen: Set<string>, k: string, w: Why): { why?: Why } => {
  if (seen.has(k)) return {};
  seen.add(k);
  return { why: w };
};
const ratioMx = (q: readonly T4[], f: (t: T4) => string): string => `${f(q[0])}:${f(q[1])}=${f(q[2])}:${f(q[3])}`;
const col = (t: T4, s: string): string => `#${t.p}{${s}}`;

function whyCross(q: readonly T4[], i: number, x: string): Why {
  const v = (t: T4): string => (t.v ? nv(t.v) : x);
  return why(
    'なぜ、外側と内側をかけるの？',
    '比が等しいとき、**外側どうしの積と、内側どうしの積は等しい**。中1の比例式と同じだよ。',
    [
      { lines: [ctr('#a{2}:#b{3}=#b{4}:#a{6}'), ctr('#a{2×6=12}'), ctr('#b{3×4=12}')], note: '小さい数でためすと、どちらの積も $12$ になる' },
      { lines: [ctr(ratioMx(q, v)), ctr(`#a{${v(q[0])}×${v(q[3])}}=#b{${v(q[1])}×${v(q[2])}}`)], note: `この問題では、${i === 0 || i === 3 ? '外側' : '内側'}に $${x}$ がある` },
    ],
    'となりどうし（左の2つ、右の2つ）をかけないように。',
  );
}
const whyLow = (a: Rat, c: Rat, m: number, n: number): Why =>
  why(
    '比は、どうやって簡単にするの？',
    '比の両方の数を、**同じ数でわっても、かけても**、比は変わらない。',
    [{ lines: [ctr(`${nv(a)}:${nv(c)}=${m}:${n}`)], note: a.d === 1 && c.d === 1 ? `どちらも $${a.n / m}$ でわった` : '小数のときは、まず 10倍や 100倍をして、整数になおす' }],
    '同じ数をたしたり、ひいたりすると、比が変わってしまうよ。',
  );

/** 比の式を立てて解く。求めた値を返し、図にも書きこむ */
export function prop(b: Builder, d: Desk, q: readonly [T4, T4, T4, T4], o: PropOpt): Rat {
  const i = q.findIndex((t) => t.v === null),
    j = i ^ 1, // となり（同じ比の相手）
    side = i < 2 ? [2, 3] : [0, 1]; // 数がそろっているほうの比
  const xs = q[i].s?.[0];
  const letter = /^[a-z]$/.test(o.x);
  const mark: Lab[] = xs ? [{ s: xs, v: letter ? o.x : '？', pen: 'e' }] : [];
  const all = [0, 1, 2, 3];
  const size = (s: string): number => {
    const [A, B] = d.pic.pts(s);
    return Math.hypot(A[0] - B[0], A[1] - B[1]);
  };
  /* 求める線分が、ほかの線分の一部のとき（BD と BC）でも色が見えるように、短いほうをあとからかく */
  const hi = (f: (t: T4) => Partial<Hi> = () => ({})): Hi[] => all.flatMap((k) => (q[k].s ?? []).map((s): Hi => ({ s, pen: q[k].p, ...f(q[k]) }))).sort((x, y) => size(y.s) - size(x.s));
  const fig = (h: Hi[], labs: Lab[] = []): Look => ({ ...(o.look ?? {}), hi: h, labs: merge([...(o.look?.labs ?? []), ...mark, ...labs]) });

  b.group({ label: o.label ?? '比の式をつくる', goal: o.goal ?? '対応する線分で、等しい比の式をつくる', desc: o.desc, ...(o.quiz?.length ? { quiz: o.quiz } : {}) });
  b.step(ctr(ratioMx(q, (t) => col(t, t.n || nv(t.v!)))), { label: '比の式を書く', desc: o.desc, fig: d.look(fig(hi())), ...(o.why ? { why: o.why } : {}) });
  const nums = q.flatMap((t) => (t.v && t.n ? (t.s ?? []).filter((s) => d.labs.has(key(s))).map((s): Lab => ({ s, hot: true, pen: t.p })) : []));
  b.step(ctr(ratioMx(q, (t) => (t.v ? col(t, nv(t.v)) : `#e{${o.x}}`))), {
    label: '長さを入れる',
    desc: letter ? `分かっている長さと、求める $#e{${o.x}}$ を入れる` : `分かっている長さを入れる。求めるのは $#e{${o.x}}$`,
    fig: d.look(fig(hi((t) => (t.v ? { o: 0.5 } : { hot: true })), nums)),
  });
  const [m, n] = low(q[side[0]].v!, q[side[1]].v!);
  const w = [...q];
  const at = (k: number): number => (k % 2 ? n : m);
  const rings = all.flatMap((k) => (q[k].s ?? []).map((s): Lab => ({ s, r: `${at(k)}`, rpen: q[k].p })));
  const joined = merge([...rings, ...mark]);
  const a0 = q[side[0]].v!,
    c0 = q[side[1]].v!;
  if (!isLow(a0, c0)) {
    w[side[0]] = { ...w[side[0]], v: Q(m) };
    w[side[1]] = { ...w[side[1]], v: Q(n) };
    b.step(ctr(ratioMx(w, (t) => (t.v ? col(t, nv(t.v)) : `#e{${o.x}}`))), {
      label: '比を簡単にする',
      desc: `$${nv(a0)}:${nv(c0)}$ は $${m}:${n}$ と同じ。数が小さいと、あとの計算がらくになる`,
      fig: d.look(fig(hi(), joined)),
      ...once(o.seen, 'low', whyLow(a0, c0, m, n)),
    });
  }
  /* かけ算の式 */
  const outer = i === 0 || i === 3;
  const pt = w[3 - i].v!, // x とかける相手
    [e, f] = outer ? [w[1].v!, w[2].v!] : [w[0].v!, w[3].v!];
  const prod = qmul(e, f),
    ans = qdiv(prod, pt);
  const one = pt.n === 1 && pt.d === 1;
  const X = `#e{${o.x}}`;
  const c = w[j].v!,
    a = w[side[i % 2]].v!,
    z = w[side[j % 2]].v!;
  const unitX = (r: Rat): string => `$${o.x}=${nv(r)}$`;
  b.group({
    label: `${o.x} を求める`,
    goal: letter ? `比の式から、${o.x} の値を求める` : `比の式から、${o.x} の長さを求める`,
    desc: '外側どうしの積と、内側どうしの積は等しい',
    quiz: chooseVal(
      `$${o.x}$ の${letter ? '値' : '長さ'}は？`,
      unitX(ans),
      lenNg(
        ans,
        [
          ...(o.bad ?? []),
          [qdiv(qmul(c, z), a), '比の順が、左と右で逆になっていないかな？ 図の長さともくらべよう'],
          [one ? null : prod, `さいごに、$${nv(pt)}$ でわるのを、わすれていないかな？`],
          [qadd(c, qsub(a, z)), 'たし算・ひき算では、比は同じにならないよ。かけ算で考えよう'],
          [qdiv(qmul(c, a), qadd(a, z)), 'その比は、全体に対する比になっているよ。線分をもう一度見よう'],
        ],
        unitX,
        [qadd(ans, Q(1)), '積の計算を、もう一度たしかめよう'],
      ),
    ),
  });
  const pair = (t: T4): boolean => t === q[i] || t === q[3 - i];
  b.step(eq(one ? X : `${nv(pt)}×${X}`, `${nv(e)}×${nv(f)}`), {
    label: 'かけ算の式にする',
    desc: outer ? `外側は $${nv(pt)}$ と $#e{${o.x}}$、内側は $${nv(e)}$ と $${nv(f)}$` : `内側は $${nv(pt)}$ と $#e{${o.x}}$、外側は $${nv(e)}$ と $${nv(f)}$`,
    fig: d.look(fig(hi((t) => (pair(t) ? { hot: true } : { o: 0.35 })), joined)),
    ...once(o.seen, 'cross', whyCross(w, i, o.x)),
  });
  if (!one) b.step(eq(letter ? `${nv(pt)}${X}` : `${nv(pt)}×${X}`, nv(prod)), { label: '右の積を計算する', desc: `$${nv(e)}×${nv(f)}=${nv(prod)}$`, fig: d.look(fig(hi((t) => (pair(t) ? { o: 0.35 } : { hot: true })), joined)) });
  if (xs) d.put(xs, nv(ans), o.pen ?? (letter ? 'e' : q[i].p));
  b.step(eq(X, nv(ans)), {
    label: one ? '積を計算する' : `両辺を ${nt(pt)} でわる`,
    desc: letter ? `$${o.x}=${nv(ans)}$ と分かったので、図に書きこむ` : `$${o.x}$ の長さは $${nv(ans)}'cm'$。図に書きこむ`,
    fig: d.look({ ...(o.look ?? {}), hi: xs ? [...hi((t) => ({ o: t === q[i] ? 0 : 0.35 })).filter((h) => h.o !== 0), { s: xs, pen: 'e', hot: true }] : hi(), labs: merge([...(o.look?.labs ?? []), ...rings]) }),
  });
  return ans;
}
/** 同じ線分の札は、あとのもので上書きしながら1つにする */
function merge(ls: readonly Lab[]): Lab[] {
  const m = new Map<string, Lab>();
  for (const l of ls) m.set(key(l.s), { ...(m.get(key(l.s)) ?? {}), ...l });
  return [...m.values()];
}
