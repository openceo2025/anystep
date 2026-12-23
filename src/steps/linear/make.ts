/* 出題。レベルごとに「どの型を、どのくらい出すか」と「数のえらび方」を決める。
 *   1 式と変化の割合 … 教科書の例題。一次関数かどうか・場面や図形を式に・変化の割合・y の増加量・表から読む・表をえらぶ
 *   2 グラフをかく  … 教科書の練習。表からグラフ・傾きと切片でかく・式から読む・式を変える・点を通るか・グラフから a、b の符号
 *   3 変域          … ワークや定期テスト。x の変域 → y の変域（右上がり・右下がり・＜ 入り・分数・片側だけ）・逆向き・場面の変域
 *   4 表・式・グラフ … 分数の傾きと切片・表の完成・x の増え方がちがう表・反比例とくらべる・変域から式・軸の上で交わる直線・式の符号
 * どの数も、手で計算できて、図の目もりにきれいにのるものだけにする。 */
import { Q, qadd, qmul, type Rat } from '../../core/rational.ts';
import { until, type Tools } from '../../kit/rng.ts';
import { vals, type Vals } from '../../kit/vals.ts';
import { nMx, qnum } from '../../math/num.ts';
import { lin, linMx, yAt, type Lin } from './core.ts';

type Gen = (t: Tools) => Vals | null;
/** 重みにしたがって、型を1つえらぶ */
const mix =
  (list: readonly (readonly [weight: number, gen: Gen])[]): Gen =>
  (t) => {
    let r = t.rng() * list.reduce((s, [w]) => s + w, 0);
    const g = (list.find(([w]) => (r -= w) < 0) ?? list[list.length - 1])[1];
    /* 条件に合わなかったときは、同じ型で作りなおす（型の割合が、くずれないように） */
    return until(() => g(t));
  };
const N = (q: Rat | number): string => nMx(q);
const list = (qs: readonly (Rat | number)[]): string => qs.map(N).join(',');
/** 符号をつける：負の数を、だいたい p の割合で */
const sg = (t: Tools, p: number = 0.45): 1 | -1 => (t.chance(p) ? -1 : 1);
/** 傾き。1 と −1 は、出すぎないようにする */
const slope = (t: Tools, max: number, neg: number = 0.45): number => sg(t, neg) * (t.chance(0.14) ? 1 : t.ri(2, max));
/** 分数の傾き（分母は 2〜max。約分ずみ） */
const fracs = (max: number): [number, number][] => [[1, 2], [3, 2], [1, 3], [2, 3], [4, 3], [1, 4], [3, 4], [2, 5], [3, 5]].filter(([, d]) => d <= max) as [number, number][];
const slopeF = (t: Tools, max: number, neg: number = 0.45): Rat => {
  const [n, d] = t.pick(fracs(max));
  return Q(sg(t, neg) * n, d);
};
const swap = (l: Lin): string => (l.a.n < 0 ? `${N(l.b)}${linMx({ ...l, b: Q(0) })}` : `${N(l.b)}+${linMx({ ...l, b: Q(0) })}`);

/* ---- レベル1 ---- */

/** 式を見て、一次関数かどうか */
const isl: Gen = mix([
  [30, (t) => vals('isl', [linMx(lin(slope(t, 6), t.nz(-9, 9)))])],
  /* 4−3x のように、順番がちがう形 */
  [14, (t) => vals('isl', [swap(lin(slope(t, 5, 0.75), t.ri(1, 9)))])],
  /* かっこのある形 */
  [8, (t) => vals('isl', [`${t.ri(2, 4)}(x${t.chance(0.5) ? '+' : '-'}${t.ri(1, 4)})${t.chance(0.5) ? '+' : '-'}${t.ri(1, 7)}`])],
  /* 比例も、一次関数の仲間 */
  [14, (t) => vals('isl', [t.chance(0.3) ? `[x/${t.ri(2, 4)}]` : linMx(lin(sg(t) * t.ri(2, 8)))])],
  /* 反比例 */
  [18, (t) => vals('isl', [`${t.chance(0.25) ? '-' : ''}[${t.pick([6, 12, 24, 36])}/x]`])],
  /* 2乗がある */
  [18, (t) => vals('isl', [t.pick([() => 'x^{2}', () => `${t.ri(2, 4)}x^{2}`, () => `x^{2}+${t.ri(1, 6)}`, () => '-x^{2}', () => `x^{2}-${t.ri(1, 4)}x`])()])],
  /* 数だけ */
  [5, (t) => vals('isl', [String(t.pick([3, 5, 7, 8, -2, -4]))])],
]);

/** 場面の数。本当にありそうな組にする */
const PLACE: Record<string, (t: Tools) => [b: string, r: string]> = {
  inc: (t) => [String(t.pick([12, 14, 15, 16, 18, 20])), t.pick(['0.5', '0.5', '1', '0.4'])],
  tin: (t) => [String(t.ri(2, 12)), String(t.ri(2, 6))],
  tout: (t) => [String(t.pick([20, 24, 30, 36, 40, 45, 50, 60])), String(t.ri(2, 6))],
  spr: (t) => [String(t.pick([8, 10, 12, 15, 20])), t.pick(['0.2', '0.5', '0.5', '0.4'])],
  tmp: (t) => [String(t.ri(12, 32)), '6'],
  dst: (t) => t.pick([['60', '12'], ['60', '15'], ['80', '20'], ['120', '40'], ['150', '50'], ['180', '60'], ['200', '40'], ['12', '4'], ['20', '5'], ['16', '4'], ['240', '60'], ['100', '25']] as [string, string][]),
  wlk: (t) => t.pick([['600', '60'], ['800', '80'], ['900', '60'], ['1200', '60'], ['1200', '80'], ['1500', '75'], ['1800', '60'], ['2400', '200']] as [string, string][]),
  gas: (t) => [String(t.pick([30, 35, 40, 45, 50, 60])), String(t.pick([4, 5, 6, 8]))],
  fee: (t) => [String(t.pick([100, 200, 300, 400, 500])), String(t.pick([50, 80, 100, 120, 150, 200]))],
};
const ctx: Gen = (t) => {
  const v = t.pick(['inc', 'inc', 'tin', 'tout', 'spr', 'tmp', 'dst', 'wlk', 'gas', 'fee', 'fee']);
  return vals('ctx', PLACE[v](t), [v]);
};
const shape: Gen = (t) => {
  const v = t.pick(['rcp', 'rcp', 'sqp', 'sqa', 'rca', 'rci', 'tri', 'tri']);
  const c = v === 'sqp' || v === 'sqa' ? '' : v === 'rci' ? t.pick([12, 18, 24, 36]) : v === 'tri' ? t.pick([4, 6, 8, 10]) : t.ri(2, 9);
  return vals('shape', [c], [v]);
};
const rate: Gen = (t) => {
  const l = t.chance(0.14) ? { a: slopeF(t, 3), b: Q(t.nz(-5, 5)), dec: false } : lin(slope(t, 5), t.nz(-8, 8));
  const x1 = l.a.d > 1 ? l.a.d * t.ri(-1, 1) : t.ri(-3, 3),
    x2 = x1 + (l.a.d > 1 ? l.a.d * t.ri(1, 2) : t.ri(2, 4));
  return vals('rate', [linMx(l), x1, x2], [t.chance(0.72) ? 'r' : 'd']);
};
const inc: Gen = (t) => {
  const f = t.chance(0.25),
    l = f ? { a: slopeF(t, 5), b: Q(t.nz(-6, 6)), dec: false } : lin(slope(t, 6), t.nz(-9, 9));
  const dx = f ? l.a.d * t.ri(1, 3) : t.chance(0.12) ? -t.ri(2, 4) : t.ri(2, 6);
  /* 「1 増えたときの y」や「x の値」と、同じ数にならないようにする */
  return dx === 1 || Math.abs(qnum(qmul(l.a, Q(dx)))) > 40 ? null : vals('inc', [linMx(l), dx]);
};
/** 値を求める。x からと y からを、半分ずつ */
const val: Gen = (t) => {
  const f = t.chance(0.2),
    l = f ? { a: slopeF(t, 4), b: Q(t.nz(-5, 5)), dec: false } : lin(slope(t, 5), t.nz(-8, 8)),
    x = f ? l.a.d * t.nz(-2, 2) : t.nz(-5, 6),
    y = yAt(l, x);
  if (Math.abs(qnum(y)) > 20) return null;
  return t.chance(0.5) ? vals('val', [linMx(l), x], ['x']) : vals('val', [linMx(l), y], ['y']);
};
const xinc: Gen = (t) => {
  const f = t.chance(0.25),
    l = f ? { a: slopeF(t, 4), b: Q(t.nz(-5, 5)), dec: false } : lin(slope(t, 5), t.nz(-8, 8)),
    dx = f ? l.a.d * t.ri(1, 3) : t.ri(2, 6),
    dy = qmul(l.a, Q(dx));
  return Math.abs(l.a.n) === l.a.d || Math.abs(qnum(dy)) > 30 ? null : vals('xinc', [linMx(l), dy]);
};
/** 表（x が 1 ずつ）。5回に1回は、一次関数でない表 */
const rtEven: Gen = (t) => {
  if (t.chance(0.2)) {
    const [xs, ys] = t.pick([
      [[1, 2, 3, 4], [12, 6, 4, 3]],
      [[1, 2, 3, 4], [24, 12, 8, 6]],
      [[0, 1, 2, 3, 4], [0, 1, 4, 9, 16]],
      [[0, 1, 2, 3, 4], [1, 2, 5, 10, 17]],
      [[1, 2, 3, 4], [2, 8, 18, 32]],
      [[0, 1, 2, 3, 4], [1, 2, 4, 8, 16]],
    ]);
    return vals('rt', [list(xs), list(ys)]);
  }
  const l = lin(slope(t, 5), t.nz(-6, 9)),
    x0 = t.pick([0, 0, 1, -1, -2]),
    xs = Array.from({ length: t.ri(4, 5) }, (_, i) => x0 + i);
  return vals('rt', [list(xs), list(xs.map((x) => yAt(l, x)))]);
};

/** 変化の割合が a の表をえらぶ。ほかの2つは、まちがえやすい表にする */
const pick =
  (even: boolean): Gen =>
  (t) => {
    const a = even ? slope(t, 4) : slope(t, 3) || 2;
    /** x を s ずつ、y を d ずつ増やした表 */
    const row = (x0: number, y0: number, s: number, d: number, n: number = 4): [string, string] => [list(Array.from({ length: n }, (_, i) => x0 + s * i)), list(Array.from({ length: n }, (_, i) => y0 + d * i))];
    const x0 = (): number => t.pick([0, 0, 0, 1, -1, -2]),
      y0 = (): number => t.pick([-7, -5, -4, -3, -1, 1, 3, 4, 5, 6, 8, 9]);
    /* さがしている表。レベル4では、x が 2 か 3 ずつ、または、列によってちがう */
    const s = even ? 1 : t.ri(2, 3),
      c = y0();
    const right: () => [string, string] = () => {
      if (even || t.chance(0.6)) return row(even ? x0() : t.pick([0, 0, 1, -s]), c, s, a * s);
      const xs = t.pick([[0, 1, 3, 4], [1, 2, 4, 7], [-1, 1, 2, 5], [0, 2, 3, 6]]);
      return [list(xs), list(xs.map((x) => c + a * x))];
    };
    /* まちがえやすい表 */
    const zero = (): [string, string] => row(0, a, even ? 1 : t.ri(1, 2), (even ? 1 : 2) * t.pick([1, 2, 3, -1, -2].filter((q) => q !== a)));
    const minus = (): [string, string] => row(x0(), y0(), s, -a * s);
    const bend = (): [string, string] => {
      const d = t.pick([1, -1]) * s,
        x = x0(),
        y = y0();
      return [list([0, 1, 2, 3].map((i) => x + s * i)), list([0, 1, 2, 3].map((i) => y + a * s * i + (d * i * (i - 1)) / 2))];
    };
    /* y の差だけを見ると、a に見える表（x は 2 か 3 ずつ） */
    const slip = (): [string, string] => row(t.pick([0, 0, 1, -2]), y0(), t.pick(a % 3 === 0 ? [2, 3, 3] : [2, 2, 3]), a);
    /* 上と下を逆にすると a になる表 */
    const upside = (): [string, string] => row(0, y0(), Math.abs(a), Math.sign(a));
    const wrong = even ? t.sample([zero, minus, bend, () => row(x0(), y0(), 1, a + t.pick([-1, 1, 2]))], 2) : [slip, t.pick([zero, minus, bend, ...(Math.abs(a) > 1 ? [upside] : [])])];
    const rows = t.shuffle([right(), ...wrong.map((f) => f())]);
    if (rows.some(([, y]) => y.split(',').some((v) => Math.abs(Number(v)) > 30)) || new Set(rows.map((r) => r.join())).size < 3) return null;
    return vals('pick', [a, ...rows.flat()]);
  };

/* ---- レベル2 ---- */

/** グラフにしやすい、整数の式。切片が 0 のものも、少しまぜる */
const plain = (t: Tools, a: number = 4, b: number = 5, neg: number = 0.45): Lin => lin(slope(t, a, neg), t.chance(0.1) ? 0 : t.nz(-b, b));
const trio: Gen = (t) => vals('trio', [linMx(plain(t, 3, 4))]);
const graph: Gen = (t) => vals('graph', [linMx(plain(t))]);
const look: Gen = (t) => {
  if (t.chance(0.22)) return vals('look', [swap(lin(slope(t, 5, 0.8), t.ri(1, 7)))]);
  return vals('look', [linMx(t.chance(0.3) ? { a: slopeF(t, 5), b: Q(t.ri(-5, 5)), dec: false } : plain(t, 5, 7))]);
};
const cmp: Gen = (t) => {
  const p = plain(t, 3, 4),
    q: Lin = { ...p };
  switch (t.pick(['b', 'b', 'b', 'a', 'a', 'sign', 'both'])) {
    /* 切片だけを変える（平行移動） */
    case 'b':
      if (t.chance(0.4)) p.b = Q(0);
      q.b = qadd(p.b, Q(sg(t) * t.ri(2, 5)));
      break;
    /* 傾きの大きさだけを変える */
    case 'a':
      q.a = t.chance(0.35) ? Q(p.a.n > 0 ? 1 : -1, 2) : Q((p.a.n > 0 ? 1 : -1) * t.ri(1, 4));
      break;
    /* 傾きの符号を変える */
    case 'sign':
      q.a = Q(-p.a.n);
      break;
    default:
      q.a = Q(slope(t, 3));
      q.b = Q(t.ri(-4, 4));
  }
  if (Math.abs(qnum(q.b)) > 6 || linMx(p) === linMx(q)) return null;
  return vals('cmp', [linMx(p), linMx(q)]);
};
const onpt: Gen = (t) => {
  const f = t.chance(0.2),
    l = f ? { a: slopeF(t, 3), b: Q(t.nz(-4, 4)), dec: false } : plain(t, 4, 6);
  const x = f ? l.a.d * t.nz(-2, 2) : t.nz(-3, 4),
    y = yAt(l, x);
  if (Math.abs(qnum(y)) > 10) return null;
  /* 半分は、通らない点。たし忘れ・符号のまちがいで出てくる y にする */
  const off = t.pick([qmul(l.a, Q(x)), qadd(qmul(l.a, Q(-x)), l.b), qadd(y, Q(t.pick([-2, -1, 1, 2])))]);
  const yy = t.chance(0.5) ? y : off;
  return Math.abs(qnum(yy)) > 10 ? null : vals('onpt', [linMx(l), x, yy]);
};

/** 目もりの無いグラフから、a と b の符号 */
const sign: Gen = (t) => vals('sign', [''], [t.pick(['u', 'd']), t.pick(['p', 'p', 'n', 'n', 'z']), 's']);

/* ---- レベル3 ---- */

/** 直線の一部を切り取る。y がたてに広がりすぎないようにする */
function part(t: Tools, l: Lin): [number, number] | null {
  const d = l.a.d;
  const x1 = d > 1 ? d * t.ri(-3, 0) : t.ri(-4, 2),
    x2 = x1 + (d > 1 ? d * t.ri(2, 4) : t.ri(3, 6));
  const ys = [yAt(l, x1), yAt(l, x2)].map(qnum);
  return Math.max(...ys.map(Math.abs)) > 13 || Math.max(...ys) - Math.min(...ys) > 16 ? null : [x1, x2];
}
const rng =
  (neg: boolean, inc: 'e' | 'l', frac: boolean = false): Gen =>
  (t) => {
    const l: Lin = frac ? { a: slopeF(t, 3, neg ? 1 : 0), b: Q(t.ri(-4, 4)), dec: false } : lin((neg ? -1 : 1) * (t.chance(0.2) ? 1 : t.ri(2, 3)), t.nz(-5, 6));
    const x = part(t, l);
    if (!x) return null;
    const o = inc === 'e' ? ['e', 'e'] : t.pick([['e', 'l'], ['l', 'e'], ['l', 'l']]);
    return vals('rng', [linMx(l), ...x], o);
  };
/** 片側だけ決まった変域 */
const half: Gen = (t) => {
  const f = t.chance(0.15),
    l: Lin = f ? { a: slopeF(t, 3, 0.6), b: Q(t.ri(-4, 4)), dec: false } : lin(slope(t, 3, 0.6), t.nz(-5, 6));
  const x = f ? l.a.d * t.nz(-2, 2) : t.nz(-4, 4);
  return Math.abs(qnum(yAt(l, x))) > 11 ? null : vals('hrng', [linMx(l), x], [t.pick(['ge', 'ge', 'le', 'le', 'gt', 'lt'])]);
};
const rback: Gen = (t) => {
  const l = t.chance(0.2) ? { a: slopeF(t, 2), b: Q(t.ri(-3, 3)), dec: false } : lin(slope(t, 3, 0.5), t.nz(-5, 6));
  const x = part(t, l);
  if (!x) return null;
  const y = x.map((v) => yAt(l, v)).sort((a, b) => qnum(a) - qnum(b));
  return vals('rback', [linMx(l), ...y], t.chance(0.75) ? ['e', 'e'] : t.pick([['e', 'l'], ['l', 'e']]));
};
/** 場面の変域。終わりの x が、整数になるようにする */
const ctxr: Gen = (t) => {
  const v = t.pick(['inc', 'inc', 'tin', 'tout', 'dst', 'wlk', 'gas', 'fee']),
    [b, r] = PLACE[v](t);
  const B = Number(b),
    R = Number(r);
  if (v === 'tin' || v === 'fee') {
    const n = v === 'tin' ? t.ri(5, 12) : t.ri(3, 10);
    return vals('ctxr', [b, r, B + R * n], [v]);
  }
  const n = B / R;
  if (Math.abs(n - Math.round(n)) > 1e-9 || n < 3) return null;
  /* 無くなるまでが多い。ときどき、とちゅうまで（すぐに終わってしまう問題には、しない） */
  const stop = n >= 5 && t.chance(0.3) ? Math.round(n) - t.ri(1, 2) : Math.round(n);
  const e = Math.round((B - R * stop) * 100) / 100;
  return Number.isInteger(e) ? vals('ctxr', [b, r, e], [v]) : null;
};

/* ---- レベル4 ---- */

const graphF: Gen = (t) => {
  const a = slopeF(t, 5);
  /* 小数で書かれた式も、ときどき出す（分数になおしてからかく） */
  if (t.chance(0.14)) return vals('graph', [t.pick(['0.5x+2', '-0.5x+1', '1.5x-2', '-1.5x+3', '0.5x-3', '0.4x+1', '-0.2x+3', '0.6x-2'])]);
  return vals('graph', [linMx({ a, b: Q(t.chance(0.1) ? 0 : t.nz(-4, 4)), dec: false })]);
};
/** 切片も分数。x と y が整数になる点を、先に決めてから式を作る */
const graphB: Gen = (t) => {
  const a = slopeF(t, 3),
    x = t.ri(1, a.d - 1),
    b = qadd(Q(t.ri(-3, 4)), qmul(a, Q(-x)));
  return b.d === 1 || Math.abs(qnum(b)) > 4 ? null : vals('graph', [linMx({ a, b, dec: false })]);
};
const trioF: Gen = (t) => vals('trio', [linMx({ a: slopeF(t, 3), b: Q(t.nz(-3, 3)), dec: false })]);
const tbl: Gen = (t) => {
  const f = t.chance(0.22),
    l: Lin = f ? { a: slopeF(t, 3), b: Q(t.nz(-5, 6)), dec: false } : lin(slope(t, 5, 0.5), t.nz(-7, 9));
  let xs: number[];
  switch (t.pick(f ? ['step'] : ['one', 'one', 'one', 'step', 'free'])) {
    case 'one': {
      const x0 = t.ri(-3, 0);
      xs = Array.from({ length: t.ri(5, 6) }, (_, i) => x0 + i);
      break;
    }
    case 'step': {
      const s = f ? l.a.d : 2,
        x0 = -s * t.ri(0, 2);
      xs = Array.from({ length: 5 }, (_, i) => x0 + s * i);
      break;
    }
    default:
      xs = t.pick([[1, 2, 4, 7], [-2, 1, 3, 4], [-3, -1, 2, 6], [1, 3, 4, 8], [2, 3, 5, 9], [-4, -1, 1, 3]]);
  }
  const ys = xs.map((x) => yAt(l, x));
  if (ys.some((y) => Math.abs(qnum(y)) > 30)) return null;
  /* となりどうしではない2つの列を見せる。はじめから切片が分かる列は、あまり出さない */
  const [i, j] = t.sample(xs.map((_, k) => k), 2).sort((a, b) => a - b);
  if (j - i < 2 || ((xs[i] === 0 || xs[j] === 0) && t.chance(0.75))) return null;
  return vals('tbl', [list(xs), xs[i], ys[i], xs[j], ys[j]]);
};
/** x の増え方が、列によってちがう表 */
const rtUneven: Gen = (t) => {
  const xs = [t.ri(-3, 2)];
  while (xs.length < 4) xs.push(xs[xs.length - 1] + t.ri(1, 4));
  const steps = new Set(xs.slice(1).map((x, i) => x - xs[i]));
  if (steps.size < 2) return null;
  const l = lin(slope(t, 4), t.nz(-6, 8)),
    ys = xs.map((x) => qnum(yAt(l, x)));
  /* ときどき、1か所だけちがう（一次関数でない）表にする */
  if (t.chance(0.25)) ys[t.ri(2, 3)] += t.pick([-2, 2, 3]);
  return vals('rt', [list(xs), list(ys)]);
};
/** 反比例の変化の割合 */
const rateInv: Gen = (t) => {
  const k = t.pick([6, 12, 12, 18, 24, -6, -12]);
  const ds = [1, 2, 3, 4, 6].filter((x) => k % x === 0),
    [a, b] = t.sample(ds, 2).sort((p, q) => p - q);
  const [x1, x2] = t.chance(0.25) ? [-b, -a] : [a, b];
  return vals('rate', [`${k < 0 ? '-' : ''}[${Math.abs(k)}/x]`, x1, x2], ['r']);
};
const rrng: Gen = (t) => {
  const s = t.pick(['p', 'n', 'n', 'b', 'b'] as const);
  const w = t.ri(2, 5),
    x0 = t.ri(-3, 1),
    a = t.ri(1, 4),
    y0 = t.ri(-7, 5);
  if (w * a > 15 || Math.abs(y0 + w * a) > 12) return null;
  /* どちらの符号でも、切片が整数になる（a も端も整数なので） */
  return vals('rrng', [x0, x0 + w, y0, y0 + w * a], [s]);
};
const ax: Gen = (t) => {
  const on = t.chance(0.6) ? 'x' : 'y';
  const a1 = slope(t, 3),
    c = t.nz(-4, 4);
  /* x 軸の上なら (c, 0)、y 軸の上なら (0, c) で交わる直線 */
  const l = on === 'x' ? lin(a1, -a1 * c) : lin(a1, c);
  const a2 = t.chance(0.2) ? slopeF(t, 2) : Q(slope(t, 3)),
    dx = a2.d * t.pick(a2.d > 1 ? [-2, -1, 1, 2] : [-4, -3, -2, 2, 3, 4]);
  const p: [Rat, Rat] = on === 'x' ? [Q(c + dx), qmul(a2, Q(dx))] : [Q(dx), qadd(Q(c), qmul(a2, Q(dx)))];
  const b2 = on === 'x' ? qmul(a2, Q(-c)) : Q(c);
  if (qnum(a2) === a1 || p.some((q) => Math.abs(qnum(q)) > 8) || Math.abs(qnum(b2)) > 9 || b2.d > 1 || Math.abs(qnum(l.b)) > 9) return null;
  return vals('ax', [linMx(l), ...p], [on]);
};

/** グラフの符号の、つづき：式の符号・a と b を入れかえたグラフ */
const signHard: Gen = (t) => {
  const d = t.pick(['u', 'd']),
    c = t.pick(['p', 'n']);
  return t.chance(0.35) ? vals('sign', [''], [d, c, 'g']) : vals('sign', [t.pick(['ab', 'ab', 'a+b', 'a+b', 'a-b', 'b-a', '-ab', '-a+b', 'a^{2}b'])], [d, c, 'e']);
};

/* ---- レベルの組み合わせ ---- */

const LEVELS: Gen[] = [
  mix([[19, isl], [12, val], [20, ctx], [11, shape], [18, rate], [11, inc], [7, xinc], [9, rtEven], [8, pick(true)]]),
  mix([[17, trio], [28, graph], [16, look], [18, cmp], [13, onpt], [9, sign]]),
  mix([[18, rng(false, 'e')], [25, rng(true, 'e')], [9, rng(false, 'l')], [9, rng(true, 'l')], [4, rng(false, 'e', true)], [6, rng(true, 'e', true)], [11, rback], [16, ctxr], [11, half]]),
  mix([[15, graphF], [8, graphB], [7, trioF], [17, tbl], [8, rtUneven], [11, pick(false)], [13, rateInv], [16, rrng], [14, ax], [10, signHard]]),
];
export const make = (lv: number, t: Tools): Vals => until(() => LEVELS[lv - 1](t));
