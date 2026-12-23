/* この単元の土台：1問の形・数の読み書き・どの型でも使う手（比を簡単にする、2乗・3乗の比にする、比の1つ分から求める）。 */
import { Q, gcd, lcm, qadd, qdiv, qeq, qint, qmul, qsub, type Rat } from '../../core/rational.ts';
import { UserError, type EdNode } from '../../core/step.ts';
import { choose, steps, why, type Builder, type Ng } from '../../kit/build.ts';
import { calc, ctr, say, type Line } from '../../kit/line.ts';
import type { Ask, KitSolution, Kind, Quiz, Why } from '../../kit/theme.ts';
import { rNum, rOpt, vals, type Vals } from '../../kit/vals.ts';
import { chooseVal } from '../../kit/value.ts';
import { coefMx, nMx, qnum } from '../../math/num.ts';
import type { Scene } from './figs.ts';
import { whyLow, whyUnit } from './whys.ts';

export { Q, UserError, calc, choose, chooseVal, ctr, gcd, qadd, qdiv, qeq, qint, qmul, qnum, qsub, rOpt, say, steps, vals, why };
export type { Ask, Builder, KitSolution, Kind, Line, Ng, Quiz, Rat, Scene, Vals, Why };

export interface Job {
  /** 題・共有の文（ただの文字） */
  text: string;
  ask: Ask;
  start: string;
  solve(): KitSolution;
}
export interface Part {
  kind: Kind;
  read(v: Vals): Job;
}

/* ---- 数 ---- */

/** 面積・体積などの量。pi は「何π」の形 */
export interface Val {
  q: Rat;
  pi: boolean;
}
/** 数（記法）。きれいな小数になるものは小数、ほかは分数 */
export const nv = (r: Rat): string => nMx(r, 10000 % r.d === 0);
export const nt = (r: Rat): string => (10000 % r.d === 0 ? nMx(r, true) : `${r.n}/${r.d}`);
export const vv = (v: Val): string => (v.pi ? (10000 % v.q.d === 0 ? coefMx(v.q, 'π', true, true) : coefMx(v.q, 'π')) : nv(v.q));
export const vt = (v: Val): string => (v.pi ? (qeq(v.q, Q(1)) ? 'π' : `${nt(v.q)}π`) : nt(v.q));
export const times = (v: Val, k: Rat): Val => ({ q: qmul(v.q, k), pi: v.pi });
export type Unit = 'cm' | 'cm2' | 'cm3' | 'mL' | 'g' | 'cup' | 'min' | 'yen';
export const UNIT: Record<Unit, string> = { cm: "'cm'", cm2: "'cm'^2", cm3: "'cm'^3", mL: "'mL'", g: "'g'", cup: '杯', min: '分', yen: '円' };
const UT: Record<Unit, string> = { cm: 'cm', cm2: 'cm²', cm3: 'cm³', mL: 'mL', g: 'g', cup: '杯', min: '分', yen: '円' };
export const vu = (v: Val, u: Unit): string => vv(v) + UNIT[u];
export const vut = (v: Val, u: Unit): string => vt(v) + UT[u];

/** 量を読む。うしろに π をつけてもよい */
export function rVal(a: readonly EdNode[], name: string): Val {
  const last = a[a.length - 1] as { t: string; v?: string } | undefined;
  const pi = !!last && last.t === 'c' && last.v === 'π';
  if (pi && a.length === 1) return { q: Q(1), pi };
  const q = rNum(pi ? a.slice(0, -1) : a, name, { pos: true, max: 1000000 });
  if (q.d > 10000) throw new UserError(`${name}の小数が細かすぎます。小数第4位までにしてください`);
  return { q, pi };
}
export const LEN = { pos: true, max: 100000 } as const;
/** いちばん簡単な整数の比 */
export function low(xs: readonly Rat[]): number[] {
  const m = xs.reduce((s, r) => lcm(s, r.d), 1),
    y = xs.map((r) => (r.n * m) / r.d),
    g = y.reduce((s, r) => gcd(s, r), 0);
  return y.map((r) => r / g);
}
export interface Ratio {
  raw: Rat[];
  n: number[];
  /** はじめから、いちばん簡単な整数の比だったか */
  easy: boolean;
}
/** 比を作る。どの数も 60 までの整数の比になるものだけ（それより大きいと、2乗・3乗の数が読めなくなる） */
export function ratioOf(raw: Rat[], what: string, max: number = 60): Ratio {
  const n = low(raw);
  if (Math.max(...n) > max) throw new UserError(`${what}を簡単にすると ${n.join('：')} で、数が大きすぎます。簡単にしたとき ${max} までの整数の比になる数にしてください`);
  return { raw, n, easy: raw.every((r, i) => r.d === 1 && r.n === n[i]) };
}
export const rRatios = (v: Vals, idx: readonly number[], what: string, max?: number): Ratio =>
  ratioOf(
    idx.map((i) => rNum(v.f[i], what, LEN)),
    what,
    max,
  );
export const R = (ns: readonly (number | string | Rat)[]): string => ns.map((x) => (typeof x === 'object' ? nv(x) : String(x))).join(':');
export const Rt = (ns: readonly (number | Rat)[]): string => ns.map((x) => (typeof x === 'object' ? nt(x) : String(x))).join('：');
export const sum = (ns: readonly number[]): number => ns.reduce((a, b) => a + b, 0);

/* ---- 選択肢 ---- */

/** 比をえらぶ問い。約分すると同じになる比は、まちがいに入れない */
export function chooseR(q: string, ok: readonly number[], ng: readonly (readonly [readonly number[], string] | null | undefined | false)[], good?: string): Quiz[] {
  const read = (s: string): number[] => s.replace(/\$/g, '').split(':').map(Number);
  const same = (a: string, b: string): boolean => {
    const x = read(a),
      y = read(b);
    return x.length === y.length && x.every((v, i) => v * y[0] === y[i] * x[0]);
  };
  return choose(
    q,
    `$${R(ok)}$`,
    ng.map((x) => (x ? [`$${R(x[0])}$`, x[1]] : null)),
    good,
    same,
    same,
  );
}
/** 「片方だけ、同じ数でわった」まちがいの比（はじめから簡単な比のときは、無い） */
export const halfLow = (r: Ratio): readonly [number[], string] | null => (!r.easy && r.raw[1].d === 1 && r.raw[1].n !== r.n[1] ? [[r.n[0], r.raw[1].n], '片方だけでなく、両方を同じ数でわろう'] : null);
/** 量をえらぶ問いの、まちがい。答えよりきたない数（だれもえらばない数）は出さない */
export function wrongVals(ok: Val, u: Unit, list: readonly (readonly [Rat | null | false, string] | null | false)[]): Ng[] {
  return list.flatMap((x): Ng[] => {
    if (!x || !x[0]) return [];
    const q = x[0];
    if (q.n <= 0 || (q.d > ok.q.d && 100 % q.d !== 0) || qeq(q, ok.q)) return [];
    if (q.d > 1 && ok.q.d === 1 && q.d !== 2) return [];
    return [[`$${vu({ q, pi: ok.pi }, u)}$`, x[1]]];
  });
}

/* ---- どの型でも使う手 ---- */

/** 「3 でわって」「10 をかけて」 */
const easyBy = (r: Ratio): string => {
  const k = qdiv(Q(r.n[0]), r.raw[0]);
  return qint(k) ? `$${k.n}$ をかけて` : k.n === 1 ? `$${k.d}$ でわって` : '同じ数をかけて整数にすると';
};
/** 比を、いちばん簡単な整数の比になおす */
export function easyStep(b: Builder, r: Ratio, o: { L: string; name: string; goal?: string; fig?: Scene; ng?: [number[], string][]; pi?: boolean }): void {
  if (r.easy) return;
  /* 面積や体積に π がつくときは、π もいっしょにわる */
  const raw = o.pi ? r.raw.map((v) => vv({ q: v, pi: true })).join(':') : R(r.raw),
    same = r.raw.every((v, i) => v.d === 1 && v.n === r.n[i]);
  const [x, y] = r.raw;
  b.add([ctr(`${o.L}=${raw}=${R(r.n)}`)], {
    label: '比を簡単にする',
    goal: o.goal ?? `${o.name}を、いちばん簡単な整数の比にする`,
    desc: `$${raw}$ の${r.n.length > 2 ? 'どの数も' : '両方を'}、${o.pi && same ? '$π$ でわって' : `${o.pi ? '$π$ をのぞいて、' : ''}${easyBy(r)}`} $${R(r.n)}$`,
    why: o.pi && same ? why('π は、消してもいいの？', '比は、両方を同じ数でわっても等しい。$π$ も数なので、両方を $π$ でわることができる。', [{ lines: [ctr(raw), ctr(R(r.n))], note: 'どちらも $π$ でわる' }]) : whyLow(r.raw, r.n),
    fig: o.fig,
    quiz: chooseR(`${o.name}を簡単にすると、どれ？`, r.n, [...(o.ng ?? []), [[...r.n].reverse(), '順番が逆になっているよ'], r.n.length === 2 && x.d === 1 && y.d === 1 && [[r.n[0], y.n], '片方だけでなく、両方を同じ数でわろう'], r.n.length === 3 && r.raw[2].d === 1 && [[r.n[0], r.n[1], r.raw[2].n], '3つの数を、どれも同じ数でわろう'], r.n.length === 3 && r.raw[0].d === 1 && [[r.raw[0].n, r.n[1], r.n[2]], '3つの数を、どれも同じ数でわろう']]),
  });
}

export interface PowO {
  /** 左に書くもの（'"Pの面積":"Qの面積"' など、記法） */
  L: string;
  a: number;
  b: number;
  k: 2 | 3;
  /** 面積・表面積・体積 */
  what: string;
  figs: [Scene | undefined, Scene | undefined];
  why: Why;
  goal?: string;
  /** 問いの文 */
  q?: string;
  /** きまりのほうを問う（数を問うかわりに） */
  rule?: boolean;
}
export const pw = (n: number, k: number): number => n ** k;
/** 相似比 → 2乗の比・3乗の比 */
export function powStep(b: Builder, o: PowO): void {
  const { a, b: c, k, what } = o,
    A = pw(a, k),
    C = pw(c, k);
  const ruleQ = (): Quiz[] => [
    {
      q: `${what}の比は、相似比をどうすれば出る？`,
      ok: k === 2 ? '2乗する' : '3乗する',
      ng: [
        { a: 'そのまま使う', why: `そのままは、長さの比だよ。${what}は、何方向にのびるかな？` },
        k === 2 ? { a: '3乗する', why: '3つの方向（たて・よこ・高さ）にのびるのは、体積だよ' } : { a: '2乗する', why: '2つの方向にのびるのは、面積だよ。立体には、高さもあるね' },
        { a: `${k}倍する`, why: `両方を ${k}倍しても、比は変わらないよ。同じ数を何回かけるかを考えよう` },
      ],
    },
  ];
  b.group({
    label: `${what}の比を求める`,
    goal: o.goal ?? `相似比から、${what}の比を求める`,
    desc: `相似比が $${a}:${c}$ だから、${what}の比は $${a}^${k}:${c}^${k}=${A}:${C}$`,
    quiz: o.rule
      ? ruleQ()
      : chooseR(o.q ?? `${what}の比は、どれ？`, [A, C], [
          [[a, c], `それは長さの比。${what}は、${k === 2 ? 'たてとよこの2つの方向' : 'たて・よこ・高さの3つの方向'}にのびるよ`],
          k === 3 ? [[a * a, c * c], 'それは面積の比。体積は、もう1つの方向にものびるよ'] : a > 1 && c > 1 ? [[a * 2 === A ? A : a, C], '2乗するのは、両方の数だよ'] : null,
          /* 両方を k 倍すると、はじめの比と同じになる。1 をふくむ比のときだけ、よくあるまちがいになる */
          (a === 1 || c === 1) && [[a === 1 ? 1 : a * k, c === 1 ? 1 : c * k], `${k}倍ではなく、同じ数を ${k}回かけよう`],
          k === 2 && [[a ** 3, c ** 3], '3乗は体積の比だよ。面積は、いくつの方向にのびるかな？'],
          [[C, A], '順番が逆になっているよ'],
        ]),
  });
  b.step([ctr(`${o.L}=${a}^${k}:${c}^${k}`)], { label: `相似比を${k}乗する`, desc: `${what}の比は、相似比の **${k}乗の比**`, why: o.why, fig: o.figs[0] });
  b.step([ctr(`${o.L}=${A}:${C}`)], { label: `${k}乗を計算する`, desc: `$${a}^${k}=${Array(k).fill(a).join('×')}=${A}$、$${c}^${k}=${Array(k).fill(c).join('×')}=${C}$`, fig: o.figs[1] });
}

export interface UnitO {
  /** わかっているもの・求めるもの（name は rich の文。'$△ADE$ の面積' など） */
  from: { name: string; n: number; v: Val };
  to: { name: string; n: number };
  unit: Unit;
  /** 「面積」「体積」など */
  what: string;
  /** 図：one は、比の1にあたる大きさがわかったとき。got は、答えが出たとき */
  figs: (stage: 'one' | 'got', one: Val, got: Val) => Scene | undefined;
  /** ほかのまちがい（値、一言） */
  ng?: readonly (readonly [Rat | null | false, string] | null | false)[];
  label?: string;
  goal?: string;
}
/** 比の1つ分から、求めるものを出す（1つ分を求める → 何個分にする） */
export function unitStep(b: Builder, o: UnitO): Val {
  const one = times(o.from.v, Q(1, o.from.n)),
    got = times(one, Q(o.to.n)),
    u = UNIT[o.unit];
  b.group({
    label: o.label ?? `${o.what}を求める`,
    goal: o.goal ?? `比の $1$ にあたる${o.what}から、答えを求める`,
    desc: `比の $${o.from.n}$ が $${vu(o.from.v, o.unit)}$ だから、比の $${o.to.n}$ は $${vu(got, o.unit)}$`,
    quiz: chooseVal(`${o.to.name}は、どれ？`, `$${vu(got, o.unit)}$`, wrongVals(got, o.unit, [
      ...(o.ng ?? []),
      [qmul(o.from.v.q, Q(o.from.n, o.to.n)), '比が逆になっているよ。大きいのは、どちらかな？'],
      [qadd(o.from.v.q, Q(o.to.n - o.from.n)), '比の数の差をたすのではなく、何倍かで考えよう'],
      [qmul(got.q, Q(2)), `比の $1$ にあたる${o.what}は、いくつかな？`],
      [qadd(got.q, one.q), '比の数を、もう一度見てみよう'],
      [qadd(got.q, Q(1)), 'わり算と、かけ算を、もう一度たしかめよう'],
    ])),
  });
  if (o.from.n > 1)
    b.step([ctr(`${vv(o.from.v)}÷${o.from.n}=${vu(one, o.unit)}`)], {
      label: '比の1つ分を求める',
      desc: `${o.from.name}は、比の $${o.from.n}$。だから、比の $1$ にあたる${o.what}は $${vu(one, o.unit)}$${o.to.n > 1 ? '' : `。これが、${o.to.name}`}`,
      why: whyUnit(o.from.n, o.to.n, vv(o.from.v), vu(got, o.unit), vv(times(o.from.v, Q(o.to.n))), o.what),
      fig: o.figs(o.to.n > 1 ? 'one' : 'got', one, got),
      fresh: true,
    });
  if (o.from.n > 1 && o.to.n === 1) return got;
  b.step([ctr(o.to.n > 1 ? `${vv(one)}×${o.to.n}=${vu(got, o.unit)}` : `${vv(one)}×1=${u ? vu(got, o.unit) : ''}`)], {
    label: `比の${o.to.n}個分にする`,
    desc: `${o.to.name}は、比の $${o.to.n}$。比の1つ分を $${o.to.n}$ 個集めて $${vu(got, o.unit)}$`,
    ...(o.from.n > 1 ? {} : { why: whyUnit(o.from.n, o.to.n, vv(o.from.v), vu(got, o.unit), vv(times(o.from.v, Q(o.to.n))), o.what) }),
    fig: o.figs('got', one, got),
    fresh: true,
  });
  return got;
}
/** 「12:27 を簡単にすると 4:9」のたしかめ */
export const backCheck = (x: Val, y: Val, n: readonly number[]): string => {
  const raw = `$${vv(x)}:${vv(y)}$`;
  return qeq(x.q, Q(n[0])) && !x.pi ? `できた2つの大きさの比は ${raw}。はじめの比と、ちゃんと同じ！` : `できた2つの大きさの比 ${raw} を簡単にすると $${R(n)}$。はじめの比と、ちゃんと同じ！`;
};
/** 「何倍」の数は、小数にしないで、分数のまま書く */
export const nv2 = (r: Rat): string => (r.d === 1 ? `${r.n}` : `[${r.n}/${r.d}]`);
/** 約分しないまま書く分数。分母が 1 のときは、整数で書く */
export const fr = (n: number, d: number): string => (d === 1 ? String(n) : `[${n}/${d}]`);
