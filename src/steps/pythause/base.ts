/* この単元の、どの型でも使うもの：1問の形（Job）・長さの読みとり・直角三角形を取り出して解く手（take）・計算の手（calcG）。 */
import { Q, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { signedArea } from '../../figure/geom.ts';
import { sceneProblems, type Scene } from '../../figure/scene.ts';
import type { Builder, Ng } from '../../kit/build.ts';
import { calc, calc0, ctr, eq, say, type Line } from '../../kit/line.ts';
import { lintSolution } from '../../kit/lint.ts';
import { hypOf, legOf, lenOf, powMx, pythag, special, sqOf, whyPyth, type Len, type Part } from '../../kit/pythag.ts';
import { finalMx, RootCalc } from '../../kit/roots.ts';
import type { Ask, KitSolution, Kind, Quiz, Why } from '../../kit/theme.ts';
import { chooseVal } from '../../kit/value.ts';
import { nodesOf, nodesStr, rRad, vals as kitVals, type Vals } from '../../kit/vals.ts';
import { mWidth, mx, plain } from '../../math/m.ts';
import { coefMx, nMx } from '../../math/num.ts';
import { rnum, type Rad } from '../../math/radical.ts';
import { clamp, key, mixLook, planePane, pts, type Fig, type LabS, type Look, type P2, type Pane } from './fig.ts';

export interface Job {
  /** 題・共有の文（ただの文字） */
  text: string;
  ask: Ask;
  /** 「いまの目的」のはじめの文 */
  start: string;
  solve(): KitSolution;
  /** 入力の画面に出す図 */
  pic: () => Scene;
}
export interface Part1 {
  kind: Kind;
  read(v: Vals): Job;
}
export type { Builder, KitSolution, Len, Line, Ng, Quiz, Rat, Scene, Vals, Why };
export { calc, calc0, chooseVal, ctr, eq, hypOf, legOf, lenOf, nMx, plain, powMx, Q, say, sqOf, UserError };

/** 問題の値。小数は、人が打つのと同じ「2.5」の形にする */
export const vals = (k: string, f: readonly (string | number)[], o: readonly string[] = []): Vals => kitVals(k, f.map(String), o);
export const M = (s: string): string => `$${s}$`;
export const cm = (s: string): string => `$${s}'cm'$`;
export const cm2 = (s: string): string => `$${s}'cm'^2$`;
export const cm3 = (s: string): string => `$${s}'cm'^3$`;
/** 答え・途中の数に、単位をつける（1つの式の中に書く） */
export const T = (l: Len | string): string => plain(typeof l === 'string' ? l : l.s);
export const N = (l: Len): number => rnum(l.v);
export const near = (a: number, b: number): boolean => Math.abs(a - b) < 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
export const isRat = (l: Len): boolean => l.v.length === 1 && l.v[0].n === 1;
export const num = (n: number | Rat): Len => lenOf(typeof n === 'number' ? Q(n) : n);
export const radOfSrc = (s: string): Rad => rRad(nodesOf(s), '数');
/** 記法の式を、計算しおわった形にする */
export const fin = (src: string): Len => ({ v: radOfSrc(src), s: finalMx(src) });

/** 長さの欄を読む。√ をふくむ数（項は1つ）・小数・分数もよい */
export function rLen(v: Vals, i: number, name: string, o: { max?: number; zero?: boolean } = {}): Len {
  const r = rRad(v.f[i], name);
  if (o.zero && !r.length) return { v: r, s: '0' };
  if (!r.length || rnum(r) <= 0) throw new UserError(`${name}は、0 より大きい数にしてください`);
  if (r.length > 1) throw new UserError(`${name}は、3 や 2√5 のような、1つの数で入れてください`);
  const max = o.max ?? 999;
  if (rnum(r) > max) throw new UserError(`${name}は、${max} までの数にしてください`);
  if (r[0].c.d > 100 || r[0].n > 2000) throw new UserError(`${name}の数が、こまかすぎます。もう少し簡単な数にしてください`);
  const src = nodesStr(v.f[i]);
  const ok = src !== '' && /^(\d+(\.\d+)?)?(√(\d+|\{\d+\}))?$/.test(src);
  return lenOf(r, ok ? src.replace(/√(\d+)/, '√{$1}') : undefined);
}
/** √ の無い数だけ */
export function ratOf(l: Len, name: string): Rat {
  if (!l.v.length) return Q(0);
  if (l.v.length !== 1 || l.v[0].n !== 1) throw new UserError(`${name}は、√ の無い数で入れてください`);
  return l.v[0].c;
}
/** 断る文に書く長さ。√ のある数は、およその値もそえる（自分の数とくらべられるように） */
export const roughCm = (l: Len): string => (isRat(l) ? `${T(l)} cm` : `${T(l)} cm（およそ ${Math.round(N(l) * 100) / 100} cm）`);
/** 小数で打った数があるか（あれば、途中の数も小数で書く） */
export const decOf = (...ls: Len[]): boolean => ls.some((l) => /\d\.\d/.test(l.s));

/* ---- 図の中の直角三角形を、取り出して解く ---- */

/** 取り出した三角形の、辺の色（直角をはさむ2辺・斜辺） */
const PENS = ['a', 'c', 'b'] as const;
export interface TakeOpt {
  /** 直角をはさむ2辺：[よこにおく辺, たてにおく辺] */
  legs: readonly [string, string];
  hyp: string;
  /** 分かっている辺（AB と BA は同じ） */
  v: Record<string, Len>;
  /** 「見つける」まとまり */
  goal?: string;
  desc?: string;
  /** 見つけた三角形を言う文（省くと「△EFG は、∠F＝90° の直角三角形」） */
  say?: string;
  why?: Why;
  quiz?: Quiz | Quiz[];
  /** 三平方の定理の「なぜ？」（同じ説明をくり返さないように、2回目からは null） */
  pwhy?: Why | null;
  /** 三角形を見つける行の図に、足すもの */
  look?: Look;
  /** 特別な直角三角形の比を使うとき。part は [legs0, legs1, hyp] の順 */
  want?: string;
  ratio?: { t: '45' | '30'; part: readonly [Part, Part, Part]; why?: Why | null };
}
const get = (v: Record<string, Len>, s: string): Len | undefined => Object.entries(v).find(([k]) => key(k) === key(s))?.[1];
/** 直角三角形を、平面にまっすぐ置いた図。つぶれすぎないように、比は 0.36 までにとどめる */
function flatTri(f: Fig, o: { legs: readonly [string, string]; hyp: string }, la: number, lb: number): Pane {
  const [p, q] = o.legs.map(pts);
  const c = p.find((x) => q.includes(x))!,
    a = p.find((x) => x !== c)!,
    b = q.find((x) => x !== c)!;
  /* 立体の中で見えていた向きと、同じ向きに置く（うら返る動きにしない） */
  const s = signedArea([f.pane.p[c], f.pane.p[a], f.pane.p[b]]) >= 0 ? 1 : -1;
  const m = Math.max(la, lb);
  const x = Math.max(la / m, 0.36),
    y = Math.max(lb / m, 0.36);
  return planePane(`x${f.n}`, { [a]: [s * x, 0] as P2, [c]: [0, 0], [b]: [0, y] }, `取り出した直角三角形 ${a}${c}${b}（角 ${c} が直角）`);
}
export type Labs = Record<string, LabS | string | null>;
/** 取り出した三角形を見せる道具。la・lb は、直角をはさむ2辺の本当の長さ（図の形に使う） */
export function puller(f: Fig, o: { legs: readonly [string, string]; hyp: string }, la: number, lb: number): { id: string; tri: { legs: readonly [string, string]; hyp: string }; find: (p?: Look) => Scene; show: (labs: Labs, p?: Look) => Scene } {
  const id = `x${f.n}`,
    n = f.n;
  const flat = flatTri(f, o, la, lb);
  const tri = { legs: o.legs, hyp: o.hyp };
  return {
    id,
    tri,
    find: (p = {}) => f.solo({ ...p, tri: { id, ...tri, hot: true } }),
    show: (labs, p = {}) => {
      const own = Object.fromEntries(Object.entries(labs).map(([s, l]) => [s, !l ? null : { ...(typeof l === 'string' ? { v: l } : l), id: `${id}-l${key(s)}` }]));
      /* 左の立体には、いま使う三角形の辺の長さだけを残す（ほかの数があると、どの辺の数か迷う） */
      const sides = [...o.legs, o.hyp];
      const left = Object.fromEntries(
        Object.entries(mixLook(f.look, p).labs ?? {}).map(([s, l]) => {
          const i = sides.findIndex((x) => key(x) === key(s));
          return [s, i < 0 || !l ? null : { ...(typeof l === 'string' ? { v: l } : l), pen: PENS[i] }];
        }),
      );
      return f.duo({ dim: true, tri: { id: `h${n}`, ...tri, faint: true }, ...p, labs: left }, flat, { tri: { id, ...tri }, labs: own });
    },
  };
}
/** 直角三角形を見つける → 取り出す → 残りの辺を求める。求めた長さは、もとの図の辺にもどる */
export function take(b: Builder, f: Fig, o: TakeOpt): Len {
  /* √ の中が 100万をこえると、√ を簡単にする部品が受けとれない（地図の、1000 m をこえる距離など）。短い書き方のほうで解く */
  const [k1, k2, k3] = [...o.legs, o.hyp].map((s) => get(o.v, s));
  const goal = o.ratio ? null : k1 && k2 ? hypOf(k1, k2) : k3 && (k1 ?? k2) ? legOf(k3, (k1 ?? k2)!) : null;
  if (goal && !isRat(goal) && N(goal) ** 2 > 1e6) {
    const un = [...o.legs, o.hyp].find((s) => !get(o.v, s))!;
    return quick(b, f, { legs: o.legs, hyp: o.hyp, v: o.v, label: '三平方の定理を使う', goal: `直角三角形で、$${un}$ の長さを求める`, desc: o.desc ?? '', why: o.why ?? whyPyth(), ...(o.look ? { look: o.look } : {}) });
  }
  f.n++;
  const id = `x${f.n}`;
  const sides = [o.legs[0], o.legs[1], o.hyp];
  const L = sides.map((s) => get(o.v, s));
  const wi = o.want ? sides.findIndex((s) => key(s) === key(o.want!)) : -1;
  const iu = wi >= 0 ? wi : L.findIndex((l) => !l);
  const un = sides[iu];
  const [p, q] = o.legs.map(pts);
  const c = p.find((x) => q.includes(x))!,
    a = p.find((x) => x !== c)!,
    e = q.find((x) => x !== c)!;
  /* 図の形を決めるために、3辺の長さをふつうの数で出しておく */
  const n = L.map((l) => (l ? N(l) : NaN));
  if (o.ratio) {
    const r = o.ratio.part.map((x) => (x === '√2' ? Math.SQRT2 : x === '√3' ? Math.sqrt(3) : Number(x)));
    const j = L.findIndex((l) => l);
    r.forEach((x, i) => (n[i] = (n[j] * x) / r[j]));
  } else if (iu === 0) n[0] = Math.sqrt(n[2] ** 2 - n[1] ** 2);
  else if (iu === 1) n[1] = Math.sqrt(n[2] ** 2 - n[0] ** 2);
  const { show, tri } = puller(f, o, n[0], n[1]);
  /* 取り出した三角形で、たての辺が左に来る向きか。そこに長い文字を書くと、となりの立体にかぶるので、短い形にする */
  const lefty = signedArea([f.pane.p[c], f.pane.p[a], f.pane.p[e]]) >= 0;
  const known = (sq: boolean): Record<string, LabS> =>
    Object.fromEntries(
      sides.flatMap((s, i) => {
        const l = L[i];
        if (!l) return [];
        const w = sq ? `${powMx(l.s)}=${nMx(sqOf(l), /\./.test(l.s))}` : l.s;
        const wide = mWidth(mx(w));
        return [[s, { v: !sq ? w : w.includes('[') || wide > 5.6 ? l.s : i === 1 && lefty && wide > 2.4 ? powMx(l.s) : w }]];
      }),
    );
  /* √ の中を分けている途中（√(4²×3) など）の式が、たての辺にかぶるときは、分ける前の √48 のままにしておく */
  let before = '?';
  const rootLab = (now: string): string => {
    const w = mWidth(mx(now));
    if (w < (iu === 1 ? 3 : 5.4) && !/\/.*√/.test(now)) before = now;
    return before;
  };
  b.group({
    label: '直角三角形を見つける',
    goal: o.goal ?? `$${un}$ を辺にもつ、直角三角形を見つける`,
    desc: o.desc ?? `$△${a}${c}${e}$ は、$∠${c}=90°$ の直角三角形`,
    ...(o.quiz ? { quiz: o.quiz } : {}),
  });
  b.step(say(o.say ?? `$△${a}${c}${e}$ は、$∠${c}=90°$ の直角三角形`), {
    label: '直角三角形を見つける',
    desc: o.desc ?? `求めたい $${un}$ は、$△${a}${c}${e}$ の辺になっている`,
    fig: f.solo({ ...(o.look ?? {}), tri: { id, ...tri, hot: true } }),
    fresh: true,
    ...(o.why ? { why: o.why } : {}),
  });
  const kn = sides.map((s, i) => (L[i] ? `#${'acb'[i]}{${s}=${L[i]!.s}}` : '')).filter(Boolean);
  b.step(ctr(kn.join('," "')), {
    label: '三角形を取り出す',
    desc: `平面の図にして、分かっている長さを書く。求めるのは $${un}$`,
    fig: show({ ...known(false), [un]: { v: '?', hot: true } }),
    ms: 1100,
    fresh: true,
  });
  let x: Len;
  if (o.ratio) {
    const j = L.findIndex((l) => l),
      pr = o.ratio.part;
    const pm = (s: Part): string => (s === '√2' ? '√{2}' : s === '√3' ? '√{3}' : s);
    const withR = (now: string): Record<string, LabS> => Object.fromEntries(sides.map((s, i) => [s, { v: `${i === j ? L[j]!.s : i === iu ? now : ''}${i === j || i === iu ? '" "' : ''}#g{(${pm(pr[i])})}` }]));
    x = special(b, {
      t: o.ratio.t,
      known: { n: sides[j], part: pr[j], v: L[j]! },
      want: { n: un, part: pr[iu] },
      why: o.ratio.why,
      fig: (st, now) => (st === 'done' ? show({ ...known(false), [un]: { v: now, hot: true } }) : show(withR('?'))),
    });
  } else
    x = pythag(b, {
      legs: [
        { n: o.legs[0], ...(L[0] ? { v: L[0] } : {}) },
        { n: o.legs[1], ...(L[1] ? { v: L[1] } : {}) },
      ],
      hyp: { n: o.hyp, ...(L[2] ? { v: L[2] } : {}) },
      fold: true,
      ...(o.pwhy !== undefined ? { why: o.pwhy } : {}),
      fig: (st, now) => {
        if (st === 'set') return show({ ...known(false), [un]: '?' });
        if (st === 'move') return show({ ...known(false), [un]: { v: '?', hot: true } });
        if (st === 'square') return show({ ...known(true), [un]: '?' });
        if (st === 'sum') return show({ ...known(false), [un]: powMx(un) });
        if (st === 'root') return show({ ...known(false), [un]: rootLab(now) });
        return show({ ...known(false), [un]: { v: now, hot: true } });
      },
    });
  f.set({ labs: { [un]: { v: x.s, id: `${id}-l${key(un)}`, pen: PENS[iu] } }, lines: { [un]: f.look.lines?.[un] ?? { pen: PENS[iu], w: 2.6 } } });
  return x;
}
export interface QuickOpt {
  legs: readonly [string, string];
  hyp: string;
  v: Record<string, Len>;
  label: string;
  goal: string;
  desc: string;
  why?: Why;
  /** 答えの式の、うしろにつける単位 */
  noQuiz?: boolean;
  look?: Look;
}
/** 前と同じように三平方の定理を使う所を、2行で短く書く（長い問題で、同じ計算を何度もくり返さないように） */
export function quick(b: Builder, f: Fig, o: QuickOpt): Len {
  f.n++;
  const sides = [o.legs[0], o.legs[1], o.hyp];
  const L = sides.map((s) => get(o.v, s));
  const iu = L.findIndex((l) => !l),
    un = sides[iu];
  const x = iu === 2 ? hypOf(L[0]!, L[1]!) : legOf(L[2]!, L[1 - iu]!);
  const all = L.map((l) => l ?? x);
  const p = puller(f, o, N(all[0]), N(all[1]));
  const lab = (u: LabS | string): Labs => Object.fromEntries(sides.map((s, i) => [s, i === iu ? u : L[i]!.s]));
  const pen = 'acb'[iu];
  const [u, w] = iu === 2 ? [0, 1] : [2, 1 - iu];
  const c = (i: number): string => `#${'acb'[i]}{${powMx(L[i]!.s)}}`;
  const x2 = nMx(sqOf(x), /\d\.\d/.test(x.s));
  const wrong = iu === 2 ? (N(all[0]) !== N(all[1]) ? legOf(N(all[0]) > N(all[1]) ? all[0] : all[1], N(all[0]) > N(all[1]) ? all[1] : all[0]) : null) : hypOf(L[2]!, L[1 - iu]!);
  b.group({
    label: o.label,
    goal: o.goal,
    desc: o.desc,
    ...(o.noQuiz
      ? {}
      : {
          quiz: chooseVal(`$${un}$ の長さは、どれ？`, M(`${un}=${x.s}`), [
            wrong && [M(`${un}=${wrong.s}`), iu === 2 ? `$${un}$ は斜辺。2乗の和になるよ` : `$${un}$ は斜辺ではないよ。2乗の差になる`],
            [M(`${un}=${x2}`), `$${x2}$ は、2乗したほうの数。長さに直そう`],
            [M(`${un}=${nMx(Q(sqOf(x).n, sqOf(x).d * 2))}`), '√ は、半分にすることではないよ'],
          ]),
        }),
  });
  /* 2乗した数を途中に書く（36−9＝27）。長くて1行に入らないときだけ、はぶく */
  const [su, sw] = [u, w].map((i) => nMx(sqOf(L[i]!), /\d\.\d/.test(L[i]!.s)));
  const short = `${c(u)}${iu === 2 ? '+' : '-'}${c(w)}=${x2}`,
    long = `${c(u)}${iu === 2 ? '+' : '-'}${c(w)}=${su}${iu === 2 ? '+' : '-'}${sw}=${x2}`;
  const full = !/\[/.test(su + sw + x2) && mWidth(mx(long)) < 17;
  b.step(eq(`#${pen}{${powMx(un)}}`, full ? long : short), { label: '三平方の定理を使う', desc: o.desc, fig: p.show(lab({ v: '?', hot: true }), o.look), fresh: true, ms: 1000, ...(o.why ? { why: o.why } : {}) });
  const r = `√{${x2}}`;
  b.step(eq(`#${pen}{${un}}`, x.s === r || x2.includes('.') ? x.s : `${r}=${x.s}`), { label: '長さを求める', desc: rootDesc(un, x2, x), fig: p.show(lab({ v: x.s, hot: true }), o.look) });
  f.set({ labs: { [un]: { v: x.s, id: `${p.id}-l${key(un)}`, pen: PENS[iu] } }, lines: { [un]: f.look.lines?.[un] ?? { pen: PENS[iu], w: 2.6 } } });
  return x;
}

/** 平方根にもどす行の説明。√ の外へ数を出すときは、出し方も書く */
export function rootDesc(un: string, x2: string, x: Len): string {
  const c = x.v.length === 1 && x.v[0].n > 1 ? x.v[0].c : null;
  if (c && c.d === 1 && c.n > 1 && /^\d+$/.test(x2)) return `$${un}>0$。$${x2}=${c.n}^2×${x.v[0].n}$ なので、$${c.n}$ を √ の外に出す`;
  return `$${un}$ は長さなので、2乗して $${x2}$ になる正の数`;
}

/** 「どの三角形を使う？」の問い。まちがいは [三角形, 一言] */
export const askTri = (un: string, ok: string, ng: readonly (readonly [string, string] | null | false)[]): Quiz[] =>
  chooseVal(`$${un}$ を求めるのに使う直角三角形は？`, M(`△${ok}`), ng.flatMap((x): Ng[] => (x ? [[M(`△${x[0]}`), x[1]]] : [])));

/* ---- 式を立てて計算する手 ---- */

export interface CalcOpt {
  label: string;
  goal: string;
  desc?: string;
  /** はじめの行の説明 */
  first: string;
  q?: string;
  /** まちがいの式（記法。値に直して出す）と、一言 */
  ng?: readonly (readonly [string, string] | null | false)[];
  /** 式そのものを、えらばせる */
  asForm?: boolean;
  fig?: Scene;
  done?: Scene;
  why?: Why;
  /** 左辺（'\\S' など） */
  left?: string;
  /** π のつく量。式の数の部分だけを計算して、うしろに π をつける */
  pi?: boolean;
  /** はじめの行を、自分で書く（公式に入れた形）。計算する式は src */
  shown?: string;
  /** はじめの行の名前 */
  firstLabel?: string;
  unit?: string;
  /** shown の次の行の、名前と説明 */
  next?: readonly [string, string];
}
/** 数に π をつける。分数なら分子に（9π/2）。項が2つ以上ある数（9+9√2）は、かっこに入れてから（最後の項だけに π がつくと、ちがう数になる） */
export const piS = (s: string): string => {
  if (s === '1') return 'π';
  const sum = /[\d}\]][+-]/,
    m = /^\[([^[\]]+)\/(\d+)\]$/.exec(s);
  if (m) return `[${m[1] === '1' ? '' : sum.test(m[1]) ? `(${m[1]})` : m[1]}π/${m[2]}]`;
  return sum.test(s) ? `(${s})π` : `${s}π`;
};
/** 数だけのかけ算の、計算のしかたを1文で。分数があれば、わり切れる組を先に約分する */
function howTo(src: string, ans: string): string {
  const fs = src.split('×');
  if (fs.length === 1) return `2乗を計算して、$${ans}$`;
  const m = /^\[1\/(\d+)\]$/.exec(fs[0]);
  if (m && fs.length > 2) {
    const k = Number(m[1]);
    const j = fs.findIndex((s, i) => i > 0 && /^\d+$/.test(s) && Number(s) % k === 0);
    if (j > 0) {
      const q = Number(fs[j]) / k;
      const rest = fs.filter((_, i) => i && i !== j);
      return `先に $[1/${k}]×${fs[j]}=${q}$。残りをかけて $${[String(q), ...rest].join('×')}=${ans}$`;
    }
  }
  return `かけ算をして、$${ans}$`;
}
export function calcG(b: Builder, src: string, o: CalcOpt): Len {
  const ans = fin(src);
  const end = (s: string): string => (o.pi ? piS(s) : s);
  /* たし算のときは、かっこでくくってから π をかける（60+36×π と書くと、ちがう式になる） */
  const form = (s: string): string => (o.pi ? (/[+−-]/.test(plain(s).replace(/\([^()]*\)/g, '')) ? `(${s})×π` : `${s}×π`) : s);
  const ng = (o.ng ?? []).flatMap((x): Ng[] => (x ? [[M(o.asForm ? x[0] : end(fin(x[0]).s) + (o.unit ?? '')), x[1]]] : []));
  b.group({
    label: o.label,
    goal: o.goal,
    desc: o.desc ?? `計算すると、${M(end(ans.s) + (o.unit ?? ''))}`,
    ...(ng.length ? { quiz: chooseVal(o.q ?? 'どの式で求められる？', M(o.asForm ? (o.shown ?? form(src)) : end(ans.s) + (o.unit ?? '')), ng) } : {}),
  });
  const line = (m: string, first: boolean): Line => {
    const s = plain(m) === plain(ans.s) ? end(ans.s) : form(m);
    return o.left ? eq(o.left, s) : first ? calc0(s) : calc(s);
  };
  const r = new RootCalc(b, src, { fold: true, line, ...(o.done ? { fig: (now: string): Scene => (now === ans.s ? o.done! : (o.fig ?? b.figure!)) } : {}) });
  if (o.shown) b.step(o.left ? eq(o.left, o.shown) : calc0(o.shown), { label: o.firstLabel ?? '式を立てる', desc: o.first, fresh: true, ...(o.fig ? { fig: o.fig } : {}), ...(o.why ? { why: o.why } : {}) });
  /* √ の無い、数だけのかけ算は、1手で計算する（約分のしかたまで分けると、長くなりすぎる） */
  if (!src.includes('√') && !/[+-]/.test(src)) {
    if (!o.shown) b.step(line(src, true), { label: o.firstLabel ?? '式を立てる', desc: o.first, fresh: true, ...(o.fig ? { fig: o.fig } : {}), ...(o.why ? { why: o.why } : {}) });
    /* 公式に入れた形（2乗・3乗つき）から、いちどに答えへ行かない。先に2乗の所だけを数にする */
    const mid = o.shown !== undefined && src.includes('×');
    if (mid) b.step(line(src, false), { label: o.next?.[0] ?? '2乗を計算する', desc: o.next?.[1] ?? '計算できる所から、数にする' });
    if (plain(src) !== plain(ans.s) || o.shown) b.step(o.left ? eq(o.left, end(ans.s)) : calc(end(ans.s)), { label: '計算する', desc: howTo(src, ans.s), ...(o.done ? { fig: o.done } : {}) });
    return ans;
  }
  if (!o.shown || form(src) !== o.shown) {
    const one = ans.s === src;
    b.step(r.line(!o.shown), {
      label: o.shown ? (o.next?.[0] ?? '2乗を計算する') : (o.firstLabel ?? '式を立てる'),
      desc: o.shown ? (o.next?.[1] ?? '計算できる所から、数にする') : o.first,
      ...(o.shown ? {} : { fresh: true, ...(o.why ? { why: o.why } : {}) }),
      ...(one && o.done ? { fig: o.done } : o.fig ? { fig: o.fig } : {}),
    });
  }
  r.run();
  return ans;
}

/* ---- 数の書き方 ---- */

/** 文の中に書く、およその値 */
export const ap = (x: number, d: number = 1): string => {
  const r = Math.round(x * 10 ** d) / 10 ** d;
  return near(x, r) ? M(String(r)) : `およそ $${r}$`;
};
/** π のついた数 */
export const piMx = (c: Rat): string => (c.d === 1 ? coefMx(c, 'π') : `[${coefMx(Q(Math.abs(c.n)), 'π')}/${c.d}]`);
/** 見た目の大きさ。いちばん長いものを 1 として、細すぎる・うすすぎる立体を、見やすい形にとどめる */
export function shape(...v: number[]): number[] {
  const m = Math.max(...v);
  return v.map((x) => clamp(x / m, 0.42, 1));
}
/** けた数の多い数で、途中の式や図の文字が画面に入らないときは、解かずに知らせる */
export const strict = { on: true };
export function fits(sol: KitSolution): KitSolution {
  if (!strict.on) return sol;
  const bad = lintSolution(sol).some((x) => /長すぎる|行が多すぎる|わくの外|重なる/.test(x));
  const fig = sol.S.some((s) => s.fig && sceneProblems(s.fig).length);
  if (bad || fig) throw new UserError('けた数が多くて、途中の式や図が、画面に入りきりません。もう少し小さい数や、きりのよい数にしてください');
  return sol;
}
export type { Fig, LabS, Look, P2, Pane, Part };
