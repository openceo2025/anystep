/* 文字がいくつもある等式を、「項のならび」として持つ。等式の変形の、いちばん下の部品。
 *
 * どの文字について解くときも、ほかの文字は「ただの数」と同じにあつかう。
 * だから、項は「数 × 文字やかっこ ÷ 文字やかっこ」の形（Tm）で持ち、分母に文字が来ても、同じ道具で計算できるようにする。
 * 画面に出す大文字（面積 S・体積 V）と ℓ は、読みこむときに、その書き方（\S など）に直しておく。 */
import { Q, Q1, gcd, lcm, qadd, qdiv, qeq, qmul, qneg, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { tid } from '../../kit/algebra.ts';
import { choose, type Ng } from '../../kit/build.ts';
import type { Quiz } from '../../kit/theme.ts';
import { sameValue } from '../../kit/value.ts';
import { evalQ, expOf, varsOf, type E } from '../../math/ast.ts';
import { plain } from '../../math/m.ts';
import { nMx } from '../../math/num.ts';
import { pMxs as polyMx, padd, pc, pdivMono, peq, pmul, ppow, pscale, pv, type Poly } from '../../math/poly.ts';

/** 文字の累乗 */
export interface Let {
  k: 'v';
  v: string;
  n: number;
}
/** かっこのまとまり */
export interface Grp {
  k: 'g';
  ts: Tm[];
}
export type Fac = Let | Grp;
/** 1つの項：c × up ÷ dn。over は [ah/2] のように、文字を分子にのせて書く項 */
export interface Tm {
  id: string;
  c: Rat;
  up: Fac[];
  dn: Fac[];
  over?: boolean;
  dec?: boolean;
}
/** 両辺にかける・両辺をわるもの（正の整数 × 文字やかっこ） */
export interface Mul {
  n: number;
  up: Fac[];
}
/** 等式の片方の辺。dn があれば、全部の項を1つの分母にのせた形 */
export interface Side {
  ts: Tm[];
  dn?: Mul | null;
}

/* ---- 文字の名前 ---- */

/** 名前をならべる順（π がはじめ、あとは abc 順） */
const rank = (v: string): string => (v === 'π' ? ' ' : v.replace('\\', '').replace('ℓ', 'l').toLowerCase());
/** 打った文字 → 画面の文字。面積の S・体積の V は大文字、長さの l は ℓ。v は、長さの文字といっしょのときだけ体積（t や m があれば速さなので、小文字のまま） */
export function dispOf(vars: readonly string[]): (v: string) => string {
  const speed = vars.some((x) => !'abchlrsvπ'.includes(x));
  return (v) => (v === 's' ? '\\S' : v === 'v' && !speed ? '\\V' : v === 'l' ? 'ℓ' : v);
}
/** 名札や読み上げに書く、ただの文字 */
export const nm = (v: string): string => plain(v);

/* ---- 作る ---- */

export const tm = (c: Rat | number, up: Fac[] = [], dn: Fac[] = [], o: Partial<Tm> = {}): Tm => ({ id: tid(), c: typeof c === 'number' ? Q(c) : c, up, dn, ...o });
export const let1 = (v: string, n: number = 1): Let => ({ k: 'v', v, n });
export const copyS = (s: Side): Side => ({ ts: s.ts.map((t) => ({ ...t })), ...(s.dn ? { dn: s.dn } : {}) });

const facKey = (f: Fac): string => (f.k === 'v' ? f.v : `(${plainTs(f.ts)})`);
const sortFs = (fs: readonly Fac[]): Fac[] => [...fs].sort((a, b) => (a.k !== b.k ? (a.k === 'v' ? -1 : 1) : a.k === 'v' && b.k === 'v' ? (rank(a.v) < rank(b.v) ? -1 : 1) : 0));
/** 上と下で同じものを消す。順は、もとのまま */
function cancel(up: readonly Fac[], dn: readonly Fac[]): [Fac[], Fac[]] {
  const cnt = new Map<string, number>();
  const add = (fs: readonly Fac[], s: number): void => fs.forEach((f) => cnt.set(facKey(f), (cnt.get(facKey(f)) ?? 0) + s * (f.k === 'v' ? f.n : 1)));
  add(up, 1);
  add(dn, -1);
  const pick = (fs: readonly Fac[], s: number): Fac[] => {
    const seen = new Set<string>(),
      out: Fac[] = [];
    for (const f of fs) {
      const k = facKey(f),
        n = (cnt.get(k) ?? 0) * s;
      if (seen.has(k) || n <= 0) continue;
      seen.add(k);
      if (f.k === 'v') out.push({ ...f, n });
      else for (let i = 0; i < n; i++) out.push(f);
    }
    return out;
  };
  return [pick(up, 1), pick(dn, -1)];
}
/** 項に、数や文字をかける（分母と約分する） */
export function mulTm(t: Tm, c: Rat, up: readonly Fac[] = [], dn: readonly Fac[] = []): Tm {
  const [u, d] = cancel(up.length ? sortFs([...t.up, ...up]) : t.up, [...t.dn, ...dn]);
  return { ...t, c: qmul(t.c, c), up: u, dn: d };
}
export const negTm = (t: Tm): Tm => ({ ...t, c: qneg(t.c) });

/* ---- 式を読む ---- */

export function tmsOf(e: E, disp: (v: string) => string): Tm[] {
  switch (e.k) {
    case 'n':
      return [tm(e.v, [], [], e.f === 'd' ? { dec: true } : {})];
    case 'v':
      return [tm(1, [let1(disp(e.v))])];
    case '+':
      return e.a.flatMap(({ s, e: x }) => tmsOf(x, disp).map((t) => (s < 0 ? negTm(t) : t)));
    case '(': {
      const ts = tmsOf(e.e, disp);
      return ts.length === 1 ? ts : [tm(1, [{ k: 'g', ts }])];
    }
    case '^': {
      const b = tmsOf(e.b, disp),
        n = expOf(e.n, 4);
      if (b.length !== 1 || b[0].up.some((f) => f.k === 'g') || b[0].dn.some((f) => f.k === 'g')) throw new UserError('かっこの2乗がある式は、ここでは解けません。かっこの中を、数か1つの文字にしてください');
      const p = (fs: Fac[]): Fac[] => fs.map((f) => (f.k === 'v' ? { ...f, n: f.n * n } : f));
      let c = Q1;
      for (let i = 0; i < n; i++) c = qmul(c, b[0].c);
      return [{ ...b[0], c, up: p(b[0].up), dn: p(b[0].dn) }];
    }
    case '*': {
      let r = tm(1);
      let over = false;
      for (const { o, e: x } of e.a) {
        const ts = tmsOf(x, disp);
        const f = ts.length === 1 ? ts[0] : tm(1, [{ k: 'g', ts }]);
        if (o === '/') {
          if (f.c.n === 0) throw new UserError('0 でわる式になっています。式を見直してください');
          r = { ...r, c: qdiv(r.c, f.c), up: [...r.up, ...f.dn], dn: [...r.dn, ...f.up] };
          over = true;
        } else r = { ...r, c: qmul(r.c, f.c), up: [...r.up, ...f.up], dn: [...r.dn, ...f.dn], dec: r.dec || f.dec };
        over = over || !!f.over;
      }
      return [tidy({ ...r, over })];
    }
    case '/': {
      const n = tmsOf(e.n, disp),
        d = tmsOf(e.d, disp);
      const N = n.length === 1 ? n[0] : tm(1, [{ k: 'g', ts: n }]),
        D = d.length === 1 ? d[0] : tm(1, [{ k: 'g', ts: d }]);
      if (D.c.n === 0) throw new UserError('分母が 0 になっています。式を見直してください');
      return [tidy({ ...N, id: tid(), c: qdiv(N.c, D.c), up: [...N.up, ...D.dn], dn: [...N.dn, ...D.up], over: true })];
    }
    default:
      throw new UserError('√ のある式は、ここでは解けません。√ を使わない式を入れてください');
  }
}
/** 同じ文字をまとめ（aa → a²）、上と下を約分する */
function tidy(t: Tm): Tm {
  const [up, dn] = cancel(t.up, t.dn);
  return { ...t, up, dn };
}
export function sideOf(e: E, disp: (v: string) => string): Side {
  const ts = tmsOf(e, disp).filter((t) => t.c.n !== 0);
  return { ts };
}
/** 記法の短い書き方から（部品や、公式の定義で使う）。読む側は core を使う単元の中だけ */
export { evalQ, varsOf };

/* ---- 書く ---- */

type Inner = (g: Grp) => string;
const facMx = (f: Fac, inner: Inner): string => (f.k === 'v' ? (f.n === 1 ? f.v : `${f.v}^${f.n}`) : `(${inner(f)})`);
/** 数と文字をならべる。bare なら、かっこ1つだけのときに、かっこを書かない（分子・分母に置くとき） */
function lineUp(n: string, fs: readonly Fac[], inner: Inner, bare: boolean): string {
  if (!fs.length) return n;
  if (bare && n === '1' && fs.length === 1 && fs[0].k === 'g') return inner(fs[0]);
  return (n === '1' ? '' : n) + fs.map((f) => facMx(f, inner)).join('');
}
const innerPlain: Inner = (g) => plainTs(g.ts);
/** 項の、符号をのぞいた部分 */
function bodyMx(t: Tm, inner: Inner = innerPlain): string {
  const n = Math.abs(t.c.n),
    d = t.c.d;
  if (t.dec) return t.dn.length ? `[${lineUp(nMx({ n, d }, true), t.up, inner, true)}/${lineUp('1', t.dn, inner, true)}]` : lineUp(nMx({ n, d }, true), t.up, inner, false);
  if (!t.dn.length && d === 1) return lineUp(`${n}`, t.up, inner, false);
  if (!t.dn.length && (!t.over || !t.up.length)) return `[${n}/${d}]${t.up.length ? lineUp('1', t.up, inner, false) : ''}`;
  return `[${lineUp(`${n}`, t.up, inner, true)}/${lineUp(`${d}`, t.dn, inner, true)}]`;
}
export const tmMx = (t: Tm, lead: boolean = true): string => (t.c.n < 0 ? '-' : lead ? '' : '+') + bodyMx(t);
export const plainTs = (ts: readonly Tm[]): string => (ts.length ? ts.map((t, i) => tmMx(t, i === 0)).join('') : '0');
export const mulMx = (m: Mul, bare: boolean = false): string => lineUp(`${m.n}`, m.up, innerPlain, bare);
/** 札を使わない、ふつうの式 */
/** 分子が −2x のような1つの項だけなら、− は分数の前に出す */
const lead = (s: Side): [string, readonly Tm[]] => (s.ts.length === 1 && s.ts[0].c.n < 0 ? ['-', [{ ...s.ts[0], c: { n: -s.ts[0].c.n, d: s.ts[0].c.d } }]] : ['', s.ts]);
export const sideMx = (s: Side): string => {
  if (!s.dn) return plainTs(s.ts);
  const [m, ts] = lead(s);
  return `${m}[${plainTs(ts)}/${mulMx(s.dn, true)}]`;
};
export const eqMx = (l: Side, r: Side): string => `${sideMx(l)}=${sideMx(r)}`;

/** その文字があるか */
export const hasIn = (fs: readonly Fac[], v: string): boolean => fs.some((f) => (f.k === 'v' ? f.v === v : f.ts.some((t) => hasT(t, v))));
export const hasT = (t: Tm, v: string): boolean => hasIn(t.up, v) || hasIn(t.dn, v);
export const hasS = (s: Side, v: string): boolean => s.ts.some((t) => hasT(t, v));
/** その文字が、かっこの中にあるか */
export const inGroup = (t: Tm, v: string): boolean => t.up.some((f) => f.k === 'g' && f.ts.some((x) => hasT(x, v)));
export const lettersOf = (ss: readonly Side[]): string[] => {
  const out: string[] = [];
  const walk = (t: Tm): void =>
    [...t.up, ...t.dn].forEach((f) => {
      if (f.k === 'g') f.ts.forEach(walk);
      else if (!out.includes(f.v)) out.push(f.v);
    });
  ss.forEach((s) => s.ts.forEach(walk));
  return out;
};

/** 札をならべた式。求める文字の項は青、ほかは「ただの数」と同じ黄色 */
export function cardsTs(ts: readonly Tm[], v: string): string {
  if (!ts.length) return '&c{0}';
  return ts
    .map((t, i) => {
      if (inGroup(t, v)) return (t.c.n < 0 ? '-' : i ? '+' : '') + bodyMx(t, (g) => (g.ts.some((x) => hasT(x, v)) ? cardsTs(g.ts, v) : plainTs(g.ts)));
      return `&${hasT(t, v) ? 'x' : 'c'}@${t.id}{${t.c.n < 0 ? '-' : ''}${bodyMx(t)}}`;
    })
    .join('');
}
export const cardsS = (s: Side, v: string): string => {
  if (!s.dn) return cardsTs(s.ts, v);
  const [m, ts] = lead(s);
  return `${m}[${cardsTs(ts, v)}/${mulMx(s.dn, true)}]`;
};
/** 求める文字いがいに、約分の線を引いた形：[~{2π}r/~{2π}] */
export function struck(t: Tm, v: string, K: Mul): string {
  const inner: Inner = (g) => cardsTs(g.ts, v);
  const ps: string[] = [];
  if (K.n !== 1) ps.push(`~{${K.n}}`);
  for (const f of t.up) ps.push(hasIn([f], v) ? facMx(f, inner) : `~{${facMx(f, innerPlain)}}`);
  const top = ps.join(''),
    bot = [...(K.n !== 1 ? [`~{${K.n}}`] : []), ...K.up.map((f) => `~{${K.up.length === 1 && K.n === 1 && f.k === 'g' ? innerPlain(f) : facMx(f, innerPlain)}}`)].join('');
  return inGroup(t, v) ? `[${top}/${bot}]` : `&x@${t.id}{[${top}/${bot}]}`;
}

/* ---- 計算する ---- */

/** 文字の部分が同じかを見る鍵 */
export const likeKey = (t: Tm): string => sortFs(t.up).map((f) => facKey(f) + (f.k === 'v' ? f.n : '')).join('·') + '/' + sortFs(t.dn).map((f) => facKey(f) + (f.k === 'v' ? f.n : '')).join('·');
/** 文字の部分が同じ項をまとめる。merge は、まとまる動き */
export function sumTs(ts: readonly Tm[]): { ts: Tm[]; merge: Record<string, string[]> } {
  const by = new Map<string, Tm[]>();
  for (const t of ts) by.set(likeKey(t), [...(by.get(likeKey(t)) ?? []), t]);
  const out: Tm[] = [],
    merge: Record<string, string[]> = {};
  for (const g of by.values()) {
    if (g.length === 1) {
      out.push(g[0]);
      continue;
    }
    const c = g.reduce((s, t) => qadd(s, t.c), Q(0));
    if (c.n === 0) continue;
    const n = { ...g[0], id: tid(), c };
    merge[n.id] = g.map((t) => t.id);
    out.push(n);
  }
  return { ts: out, merge };
}
/** かっこをはずす：k(a+b) → ka+kb。かっこどうしのかけ算は、まだ習っていない */
export function openTm(t: Tm): Tm[] {
  const gs = t.up.filter((f): f is Grp => f.k === 'g');
  if (!gs.length) return [t];
  if (gs.length > 1) throw new UserError('かっこどうしのかけ算がある式は、ここでは解けません。どちらかのかっこを、1つの文字にしてください');
  const rest = t.up.filter((f) => f.k === 'v');
  return gs[0].ts.flatMap((x) => {
    if (x.up.some((f) => f.k === 'g')) throw new UserError('かっこの中に、かっこがある式です。先に中のかっこをはずして入れてください');
    return [mulTm(mulTm({ ...x, over: x.over || t.over }, t.c), Q1, rest, t.dn)];
  });
}
/** 分母をはらうために、両辺にかけるもの（要らなければ n=1、up なし） */
export function lcdOf(ts: readonly Tm[]): Mul {
  let n = 1;
  const up = new Map<string, Fac>();
  for (const t of ts) {
    n = lcm(n, t.dec ? decPow(t.c) : t.c.d);
    for (const f of t.dn) {
      const k = facKey(f),
        p = up.get(k);
      if (!p || (f.k === 'v' && p.k === 'v' && f.n > p.n)) up.set(k, f);
    }
  }
  return { n, up: sortFs([...up.values()]) };
}
const decPow = (c: Rat): number => [1, 10, 100, 1000].find((k) => k % c.d === 0) ?? c.d;
export const isOne = (m: Mul): boolean => m.n === 1 && !m.up.length;
/** [ts/dn] を約分する。cut は、わった数や文字（無ければ null） */
export function reduce(s: Side): { s: Side; cut: Mul | null } {
  if (!s.dn || !s.ts.length || s.ts.some((t) => t.c.d !== 1 || t.dn.length)) return { s, cut: null };
  const g = s.ts.reduce((a, t) => gcd(a, Math.abs(t.c.n)), s.dn.n);
  const cut: Fac[] = [];
  for (const f of s.dn.up) {
    const p = (fs: readonly Fac[]): number => {
      const x = fs.find((y) => facKey(y) === facKey(f));
      return !x ? 0 : x.k === 'v' ? x.n : 1;
    };
    const n = Math.min(f.k === 'v' ? f.n : 1, ...s.ts.map((t) => p(t.up)));
    if (n > 0) cut.push(f.k === 'v' ? { ...f, n } : f);
  }
  if (g === 1 && !cut.length) return { s, cut: null };
  const ts = s.ts.map((t) => mulTm(t, Q(1, g), [], cut));
  const d = mulTm(tm(s.dn.n, s.dn.up), Q(1, g), [], cut);
  const dn: Mul = { n: d.c.n, up: d.up };
  return { s: isOne(dn) ? { ts } : { ts, dn }, cut: { n: g, up: cut } };
}
/** 1つの分母にのせた形 → 項ごとの分数 */
export const splitS = (s: Side): Tm[] => (s.dn ? s.ts.map((t) => ({ ...mulTm({ ...t, over: s.dn!.up.length > 0 }, Q(1, s.dn!.n), [], s.dn!.up) })) : s.ts);

export type Env = Record<string, number>;
const facVal = (f: Fac, env: Env): number => (f.k === 'v' ? Math.pow(env[f.v] ?? NaN, f.n) : f.ts.reduce((s, t) => s + tmVal(t, env), 0));
export const tmVal = (t: Tm, env: Env): number => (t.c.n / t.c.d) * t.up.reduce((p, f) => p * facVal(f, env), 1) / t.dn.reduce((p, f) => p * facVal(f, env), 1);
export const mulVal = (m: Mul, env: Env): number => m.n * m.up.reduce((p, f) => p * facVal(f, env), 1);
export const sideVal = (s: Side, env: Env): number => s.ts.reduce((a, t) => a + tmVal(t, env), 0) / (s.dn ? mulVal(s.dn, env) : 1);

/** いくつかの文字を、数に置きかえた辺（「たとえば a=3 なら」の式）。ほかの文字は残す */
export function putS(s: Side, env: Env): Side {
  const one = (t: Tm): Tm => {
    let c = t.c;
    const go = (fs: readonly Fac[], down: boolean): Fac[] =>
      fs.flatMap((f): Fac[] => {
        let v: Rat | null = null;
        if (f.k === 'v') {
          if (!(f.v in env)) return [f];
          v = Q(env[f.v] ** f.n);
        } else {
          const ts = sumTs(f.ts.map(one)).ts;
          if (ts.length !== 1 || ts[0].up.length || ts[0].dn.length) return [{ k: 'g', ts }];
          v = ts[0].c;
        }
        c = down ? qdiv(c, v) : qmul(c, v);
        return [];
      });
    const up = go(t.up, false),
      dn = go(t.dn, true);
    return { ...t, c, up, dn, dec: false };
  };
  const ts = s.ts.map(one);
  if (!s.dn) return { ts };
  const d = one(tm(s.dn.n, s.dn.up));
  return { ts, dn: { n: d.c.n, up: d.up } };
}

/* ---- 数を入れる（π は文字のまま残す） ---- */

/** 値の書き方。200＋60π のように、数を先に、π の項をあとに書く（教科書の書き方） */
export const pMxs = (p: Poly): string => {
  const i = p.findIndex((t) => !Object.keys(t.m).length);
  return polyMx(i > 0 && p[i].c.n > 0 ? [p[i], ...p.filter((_, j) => j !== i)] : p);
};

export type PEnv = Record<string, Poly>;
export const PI1: Poly = pv('π');
const facPoly = (f: Fac, env: PEnv): Poly => (f.k === 'v' ? ppow(f.v === 'π' ? PI1 : (env[f.v] ?? pc(0)), f.n) : f.ts.reduce<Poly>((s, t) => padd(s, tmPoly(t, env) ?? pc(0)), []));
/** 項の値。わり切れない（π をふくむ和でわる、など）ときは null */
export function tmPoly(t: Tm, env: PEnv): Poly | null {
  const n = t.up.reduce<Poly>((p, f) => pmul(p, facPoly(f, env)), pc(t.c));
  return divPoly(n, t.dn.reduce<Poly>((p, f) => pmul(p, facPoly(f, env)), pc(1)));
}
export function divPoly(n: Poly, d: Poly): Poly | null {
  if (d.length !== 1) return null;
  return n.length ? pdivMono(n, d[0]) : n;
}
export const mulPoly = (m: Mul, env: PEnv): Poly => m.up.reduce<Poly>((p, f) => pmul(p, facPoly(f, env)), pc(m.n));
export function sidePoly(s: Side, env: PEnv): Poly | null {
  let v: Poly = [];
  for (const t of s.ts) {
    const x = tmPoly(t, env);
    if (!x) return null;
    v = padd(v, x);
  }
  return s.dn ? divPoly(v, mulPoly(s.dn, env)) : v;
}
/** 単位をつけた値。200＋60π のような和は、かっこに入れてから単位をつける */
export const withU = (p: Poly, u: string): string => (u && p.length > 1 ? `(${pMxs(p)})${u}` : pMxs(p) + u);
/** 数を入れた式の、1つの値の書き方。かけ算の中に置くので、負の数・和は、かっこに入れる */
const inn = (p: Poly): string => {
  const s = pMxs(p);
  return /^-|.[+-]/.test(s) ? `(${s})` : s;
};
function plugFs(n: string, fs: readonly Fac[], env: PEnv, bare: boolean): string {
  const ps: string[] = n === '1' && fs.length ? [] : [n];
  for (const f of fs) {
    if (f.k === 'v') {
      if (f.v === 'π') ps.push(f.n > 1 ? `π^${f.n}` : 'π');
      else ps.push(inn(env[f.v]) + (f.n > 1 ? `^${f.n}` : ''));
    } else {
      const x = plugTs(f.ts, env);
      ps.push(bare && fs.length === 1 && n === '1' ? x : `(${x})`);
    }
  }
  /* 2×π は 2π と書く */
  return ps.reduce((s, p) => (s === '' ? p : /[0-9]$/.test(s) && p === 'π' ? s + p : `${s}×${p}`), '');
}
export function plugTm(t: Tm, env: PEnv, lead: boolean): string {
  const s = t.c.n < 0 ? '-' : lead ? '' : '+',
    n = Math.abs(t.c.n),
    d = t.c.d;
  if (t.dec) return s + (t.dn.length ? `[${plugFs(nMx({ n, d }, true), t.up, env, true)}/${plugFs('1', t.dn, env, true)}]` : plugFs(nMx({ n, d }, true), t.up, env, false));
  if (!t.dn.length && d === 1) {
    /* 負の数を1つだけ入れるときは、+(-3) や −(−3) と書く */
    return s + (lead && n === 1 && t.up.length === 1 && t.up[0].k === 'v' && t.up[0].v !== 'π' && t.up[0].n === 1 && s === '' ? pMxs(env[t.up[0].v]) : plugFs(`${n}`, t.up, env, false));
  }
  if (!t.dn.length && (!t.over || !t.up.length)) return `${s}[${n}/${d}]${t.up.length ? `×${plugFs('1', t.up, env, false)}` : ''}`;
  return `${s}[${plugFs(`${n}`, t.up, env, true)}/${plugFs(`${d}`, t.dn, env, true)}]`;
}
export const plugTs = (ts: readonly Tm[], env: PEnv): string => (ts.length ? ts.map((t, i) => plugTm(t, env, i === 0)).join('') : '0');
export const plugS = (s: Side, env: PEnv): string => (s.dn ? `[${plugTs(s.ts, env)}/${plugFs(`${s.dn.n}`, s.dn.up, env, true)}]` : plugTs(s.ts, env));

/* ---- 選択肢 ---- */

const plainL = (s: string): string => s.replace(/ℓ/g, 'l');
/** 選択肢を作る。値が正解と等しい・同じ意味の等式になる「まちがい」を除き、まちがいどうしの重なりも除く。
 *  （kit の chooseVal と同じ考え。ℓ が読めないので、くらべるときだけ l に直す） */
export function pick(q: string, ok: string, ng: readonly (Ng | null | undefined | false)[], good?: string): Quiz[] {
  const same = (a: string, b: string): boolean => sameValue(plainL(a), plainL(b)) !== '';
  const keep: Ng[] = [];
  for (const c of ng) if (c && !same(c[0], ok) && !keep.some((k) => same(k[0], c[0]))) keep.push(c);
  return choose(q, ok, keep, good);
}
export { peq, pscale, qeq };
export type { Poly, Rat };
