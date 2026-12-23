/* 直線の式STEP の、どの型でも使う道具：直線と点の書き方、式の読み方、座標平面の図（Cvs）。
 *
 * 色の約束（この単元の、式・文・図のどこでも同じ）
 *   #b だいだい … x のもの（x 座標・x の増加量）
 *   #c 緑 ……… y のもの（y 座標・y の増加量）。傾きも緑（「右へ1 進んだときに上がる高さ」だから）
 *   #d 紫 ……… 切片（y 軸と交わる高さ）
 *   #a 青 ……… 求める直線
 *   #e 赤 ……… 問題で決まっている点
 * 2直線の交点の図だけは、①が紫、②が赤（連立方程式の単元の色と同じ）。 */
import { Q, Q0, Q1, qadd, qdiv, qeq, qmul, qneg, qsub, type Rat } from '../../core/rational.ts';
import { UserError, type EdNode } from '../../core/step.ts';
import type { LineOpt, Plane } from '../../figure/graph.ts';
import { dotp, sceneProblems, seg, txt, type El, type P2, type Pen, type Scene, type SegEl } from '../../figure/scene.ts';
import { itemsE, plainMx, type Item } from '../../kit/algebra.ts';
import type { Ask, FieldDef, Kind, KitSolution } from '../../kit/theme.ts';
import { nodesStr, rExpr, rNum, rSides, type Vals } from '../../kit/vals.ts';
import { mWidth, mx } from '../../math/m.ts';
import { coefMx, nMx, pMx, qnum, sMx, toQ } from '../../math/num.ts';
import { coefOf, pdeg, psub, toPoly } from '../../math/poly.ts';
import { apart, around, boxesOf, fitPlane, nameSeg, neat, offAxis, scaleOf, spotsAt, type Spot, type Tag } from './place.ts';

/** 1つの型。theme.ts が、これをならべて単元にする */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface Mod<P = any> {
  kind: Kind;
  read(v: Vals): P;
  text(p: P): string;
  ask(p: P): Ask;
  start(p: P): string;
  solve(p: P): KitSolution;
}

/* ---- 点と直線 ---- */

export type Pt = readonly [Rat, Rat];
/** 直線 y＝ax＋b。h があれば、たての直線 x＝h（a と b は使わない） */
export interface Ln {
  a: Rat;
  b: Rat;
  h?: Rat;
}
export const pt = (x: Rat | number, y: Rat | number): Pt => [toQ(x), toQ(y)];
export const ln = (a: Rat | number, b: Rat | number): Ln => ({ a: toQ(a), b: toQ(b) });
export const vert = (h: Rat | number): Ln => ({ a: Q0, b: Q0, h: toQ(h) });
export const xy = (p: Pt): P2 => [qnum(p[0]), qnum(p[1])];
export const yAt = (l: Ln, x: Rat | number): Rat => qadd(qmul(l.a, toQ(x)), l.b);
export const same = (p: Pt, q: Pt): boolean => qeq(p[0], q[0]) && qeq(p[1], q[1]);
/** 点が、直線の上にあるか */
export const isOn = (l: Ln, p: Pt): boolean => (l.h ? qeq(l.h, p[0]) : qeq(yAt(l, p[0]), p[1]));
/** 2点を通る直線 */
export function through(p: Pt, q: Pt): Ln {
  if (qeq(p[0], q[0])) return vert(p[0]);
  const a = qdiv(qsub(q[1], p[1]), qsub(q[0], p[0]));
  return { a, b: qsub(p[1], qmul(a, p[0])) };
}
/** 傾きと1点 */
export const slopeAt = (a: Rat, p: Pt): Ln => ({ a, b: qsub(p[1], qmul(a, p[0])) });
/** 2直線の交点（平行なら null） */
export function cross(l: Ln, m: Ln): Pt | null {
  if (l.h && m.h) return null;
  if (l.h) return [l.h, yAt(m, l.h)];
  if (m.h) return [m.h, yAt(l, m.h)];
  if (qeq(l.a, m.a)) return null;
  const x = qdiv(qsub(m.b, l.b), qsub(l.a, m.a));
  return [x, yAt(l, x)];
}

/* ---- 書き方 ---- */

/** 座標の記法。「,」のすぐあとの − は、ひき算の記号とみなされて間があくので、空白（" "）をはさむ */
export const pair = (x: string, y: string): string => `(${x}," "${y})`;
export const pMxy = (p: Pt): string => pair(nMx(p[0]), nMx(p[1]));
/** x をだいだい、y を緑で書いた座標 */
export const pPen = (p: Pt): string => pair(`#b{${nMx(p[0])}}`, `#c{${nMx(p[1])}}`);
/** ax＋b */
export const abMx = (l: Ln): string => (l.a.n ? coefMx(l.a, 'x') + (l.b.n ? sMx(l.b) : '') : nMx(l.b));
/** 直線の式 y＝ax＋b・x＝h */
export const lnMx = (l: Ln): string => (l.h ? `x=${nMx(l.h)}` : `y=${abMx(l)}`);
/** 係数だけに色をつけた ax。1 と −1 は、数を書かない */
export const axPen = (a: Rat): string => (qeq(a, Q1) ? 'x' : qeq(a, Q(-1)) ? '#c{-}x' : `#c{${nMx(a)}}x`);
/** 傾きを緑、切片を紫で書いた ax＋b */
export const abPen = (l: Ln): string => (l.a.n ? axPen(l.a) + (l.b.n ? `#d{${sMx(l.b)}}` : '') : `#d{${nMx(l.b)}}`);
/** 値を入れた ax：3×2、1 のときは 2、−1 のときは −(−2) */
export function axAt(a: Rat, x: Rat, pen: string = '#b'): string {
  if (qeq(a, Q1)) return `${pen}{${nMx(x)}}`;
  if (qeq(a, Q(-1))) return x.n ? `-${pen}{${pMx(x)}}` : `${pen}{0}`;
  return `${nMx(a)}×${pen}{${pMx(x)}}`;
}
/** 直線の式に x を入れた計算（2×3+1=7） */
export function subLine(l: Ln, x: Rat): string {
  const y = nMx(yAt(l, x));
  if (l.h || !l.a.n) return y;
  const s = `${axAt(l.a, x, '#k')}${l.b.n ? sMx(l.b) : ''}`,
    bare = s.replace(/#k\{([^{}]*)\}/g, '$1');
  return bare === y ? y : `${bare}=${y}`;
}
/** 記法を、読み上げの文に使えるただの文字に */
export const alt = (s: string): string =>
  s
    .replace(/\[([^\][]+)\/([^\][]+)\]/g, '$2分の$1')
    .replace(/#[a-gk]\{([^{}]*)\}/g, '$1')
    .replace(/[{}'"$]/g, '')
    .replace(/-/g, '−')
    .replace(/\+/g, '＋')
    .replace(/=/g, '＝');
/** タイトルに書く座標。(2, −3) */
export const tPt = (p: Pt): string => `(${txtN(p[0])}, ${txtN(p[1])})`;
/** タイトルに書く数。分数は 3/4 */
export const txtN = (q: Rat): string => `${q.n < 0 ? '−' : ''}${Math.abs(q.n)}${q.d === 1 ? '' : `/${q.d}`}`;
/** 軸に平行な直線の言い方。y＝0 と x＝0 は、軸そのもの */
export const along = (w: 'x' | 'y', k: Rat): string => (k.n ? `$${w}$ 軸に平行な直線` : `$${w}$ 軸と重なる直線`);
/** 「上へ 2」「下へ 3」 */
export const updn = (q: Rat): string => (q.n < 0 ? `下へ $${nMx(qneg(q))}$` : `上へ $${nMx(q)}$`);

/* ---- 読む ---- */

export const NUM: Omit<FieldDef, 'name'> = { keys: ['frac'], ops: '-.', size: 's' };
export const EQ: Omit<FieldDef, 'name'> = { keys: ['x', 'y', '=', 'frac'], ops: '+-.', size: 'l' };

/** 数を1つ読む。図にできる大きさにかぎる */
export function rQ(a: readonly EdNode[], name: string, max: number = 100): Rat {
  const q = rNum(a, name, { min: -max, max });
  if (q.d > 12 && 100 % q.d !== 0) throw new UserError(`${name}の分母が大きすぎます。12 までの分母にしてください`);
  return q;
}
export const rPt = (v: Vals, i: number, name: string = '点'): Pt => [rQ(v.f[i], `${name}の x 座標`), rQ(v.f[i + 1], `${name}の y 座標`)];

/** 打った方程式。Ax＋By＝C になおした係数と、直線 */
export interface Eqn {
  s: string;
  L: Item[];
  R: Item[];
  A: Rat;
  B: Rat;
  C: Rat;
  ln: Ln;
  /** はじめから y＝ax＋b（y＝k）の形か、x＝h の形か */
  form: 'y' | 'x' | null;
}
const isOne = (its: readonly Item[], v: string): boolean => its.length === 1 && its[0].k === 't' && qeq(its[0].c, Q1) && JSON.stringify(its[0].m) === `{"${v}":1}`;
export function rEqn(a: readonly EdNode[], name: string = '式'): Eqn {
  const [l, r] = rSides(a, name),
    el = rExpr(l, `${name}の左辺`, { vars: 'xy' }),
    er = rExpr(r, `${name}の右辺`, { vars: 'xy' }),
    p = psub(toPoly(el), toPoly(er));
  if (pdeg(p) > 1) throw new UserError(`${name}に x や y の2乗、xy などがあります。2x＋3y＝6 や y＝2x＋1 のような、直線になる式を入れてください`);
  const A = coefOf(p, 'x', 1),
    B = coefOf(p, 'y', 1),
    C = qneg(coefOf(p, 'x', 0));
  if (!A.n && !B.n) throw new UserError(`${name}を整理すると、x も y も消えてしまいます。直線になる式を入れてください`);
  for (const q of [A, B, C]) if (Math.abs(qnum(q)) > 1000 || q.d > 100) throw new UserError(`${name}の数が大きすぎます。もう少し小さい数にしてください`);
  const s = nodesStr(a);
  if (mWidth(mx(s)) > 15) throw new UserError(`${name}が長すぎます。整理してから入れてください`);
  const L = itemsE(el),
    R = itemsE(er);
  /* かっこのある式や、整理すると文字が消える式は、途中の「0 を入れる」などの手が正しく書けない。整理した形をすすめる */
  const tidy = `${B.n ? '' : 'x'}${B.n && !A.n ? 'y' : ''}`;
  if ([...L, ...R].some((t) => t.k !== 't')) throw new UserError(`${name}は、かっこをはずしてから入れてください`);
  if (tidy && [...L, ...R].some((t) => Object.keys(t.m).some((k) => k !== tidy))) throw new UserError(`${name}を整理すると、${tidy === 'x' ? 'y' : 'x'} の項が消えてしまいます。整理した形で入れてください`);
  const lin = B.n ? { a: qneg(qdiv(A, B)), b: qdiv(C, B) } : vert(qdiv(C, A));
  if (lin.a.d > 60 || lin.b.d > 60) throw new UserError(`${name}の傾きや切片が、こみいった分数になります。もう少し小さい数にしてください`);
  const deg = (t: Item): boolean => Object.keys(t.m).length > 0;
  const num = (its: readonly Item[]): boolean => its.length === 1 && its[0].k === 't' && !deg(its[0]);
  let form: Eqn['form'] = null;
  if (isOne(L, 'y') && R.every((t) => t.k === 't' && !('y' in t.m)) && (num(R) || (R.length <= 2 && deg(R[0]) && (R.length < 2 || !deg(R[1]))))) form = 'y';
  if (isOne(L, 'x') && num(R)) form = 'x';
  return { s, L, R, A, B, C, ln: lin, form };
}
/** 式の記法。y＝… の形なら、見やすい形にそろえる */
export const eqMx = (e: Eqn): string => (e.form ? lnMx(e.ln) : `${plainMx(e.L)}=${plainMx(e.R)}`);
/** 方程式の左辺に値を入れた計算（たしかめ用）：2×3+3×0=6 */
export function plug(e: Eqn, p: Pt): string {
  const side = (its: readonly Item[]): string =>
    its
      .map((t, i) => {
        if (t.k !== 't') return '';
        const v = 'x' in t.m ? p[0] : 'y' in t.m ? p[1] : null;
        if (!v) return i ? sMx(t.c) : nMx(t.c);
        const one = qeq(t.c, Q1) || qeq(t.c, Q(-1)),
          sg = t.c.n < 0 ? '-' : i ? '+' : '';
        return one ? `${sg}${sg ? pMx(v) : nMx(v)}` : `${sg}${nMx(t.c.n < 0 ? qneg(t.c) : t.c)}×${pMx(v)}`;
      })
      .join('');
  return `${side(e.L)}=${side(e.R)}`;
}
/** 式の片方に値を入れた数 */
export const sideAt = (its: readonly Item[], p: Pt): Rat => its.reduce((s, t) => qadd(s, 'x' in t.m ? qmul(t.c, p[0]) : 'y' in t.m ? qmul(t.c, p[1]) : t.c), Q0);

/* ---- 座標平面の図 ---- */

/** 図の点。v は名札（省くと座標）、name は点の名前（A など）、soft は「遠ければ、図に入れなくてよい」点 */
export interface PtS {
  p: Pt;
  v?: string;
  name?: string;
  pen?: Pen;
  soft?: boolean;
  /** 名札をよせる向きの、もとになる直線（図の中の直線の名前） */
  by?: string;
}
export interface StS {
  from: Pt;
  to: Pt;
  tx?: string;
  ty?: string;
}
export interface CvsOpt {
  pts?: Record<string, PtS>;
  lines?: Record<string, Ln>;
  stairs?: Record<string, StS>;
  /** ほかに、図に入れたい点 */
  see?: readonly P2[];
  /** 座標を軸の上にも書く点（名札が、その数とぶつからないようにする） */
  guides?: readonly string[];
  h?: number;
  least?: number;
  leastY?: number;
}
type Dot = { t?: boolean; hot?: boolean; pen?: Pen; hollow?: boolean; o?: number; r?: number; v?: string };
/** 1つの問題の図。はじめに点・直線・階段をぜんぶ登録しておくと、名札の置き場所が1回で決まり、手が進んでも動かない */
export class Cvs {
  readonly g: Plane;
  readonly o: CvsOpt;
  private readonly spots: Record<string, Spot> = {};
  private readonly st: Record<string, El[]> = {};
  /** 直線の名札。ほかの文字とぶつかったら、場面を作るときに置きなおす（moved は置きなおした場所。次の場面でも同じ所に出す） */
  private readonly tags = new Map<string, { key: string; seg: SegEl; v: string; o: { pen: NonNullable<LineOpt['pen']>; low?: boolean } }>();
  private readonly moved = new Map<string, El[]>();

  constructor(o: CvsOpt) {
    this.o = o;
    const ps = Object.values(o.pts ?? {}),
      hard: P2[] = [...ps.filter((q) => !q.soft).map((q) => xy(q.p)), ...Object.values(o.stairs ?? {}).flatMap((s) => [xy(s.from), xy(s.to)]), ...(o.see ?? [])];
    /* 遠い切片まで入れると、大事な所が小さくなってしまう。ほどほどの所にあるときだけ入れる */
    const far = (i: 0 | 1): number => Math.max(9, 2.2 * Math.max(...hard.map((q) => Math.abs(q[i])), 0));
    const soft = ps
      .filter((q) => q.soft)
      .map((q) => xy(q.p))
      .filter((q) => Math.abs(q[0]) <= far(0) && Math.abs(q[1]) <= far(1));
    this.g = fitPlane([...hard, ...soft], { h: o.h ?? 250, least: o.least ?? 9, leastY: o.leastY ?? 8 });
    for (const [k, s] of Object.entries(o.stairs ?? {})) this.st[k] = this.mkStair(k, s);
    this.place();
    /* 名札が決まったら、階段の数も、名札とぶつからないようにする */
    const all = Object.keys(o.pts ?? {}).flatMap((k) => this.dot(k));
    for (const k of Object.keys(this.st)) this.st[k] = neat(this.st[k], (q) => this.g.scene([...q, ...all], ''));
  }
  private mkStair(k: string, s: StS): El[] {
    const [x, y] = xy(s.from);
    const dx = qsub(s.to[0], s.from[0]),
      dy = qsub(s.to[1], s.from[1]);
    const els = this.g.stair(k, [x, y], qnum(dx), qnum(dy), { tx: s.tx ?? sMx(dx), ty: s.ty ?? sMx(dy) });
    return offAxis(els, scaleOf(this.g));
  }
  private label(k: string): string {
    const q = this.o.pts![k];
    return q.v ?? `${q.name ?? ''}${pMxy(q.p)}`;
  }
  private place(): void {
    const { pts = {}, lines = {}, guides = [] } = this.o,
      seen = Object.keys(pts).filter((k) => this.has(pts[k].p)),
      /* 点が多くて、数を書かないと決めた点（名札が空）は、置き場所をさがさない */
      ks = seen.filter((k) => this.label(k));
    const first = Object.values(lines)[0];
    const base: El[] = [...Object.entries(lines).flatMap(([k, l]) => this.raw(`_${k}`, l)), ...Object.values(this.st).flat(), ...seen.map((k) => dotp(`_${k}`, xy(pts[k].p)))];
    const tags: Tag[] = ks.map((k) => {
      const l = pts[k].by ? lines[pts[k].by!] : first;
      /* 2本の直線が交わる所では、直線と直線の間の、少しはなれた所も使えるようにする */
      const onTwo = Object.values(lines).filter((m) => isOn(m, pts[k].p)).length > 1,
        near = around(!l || !!l.h || l.a.n > 0);
      return {
        p: xy(pts[k].p),
        v: this.label(k),
        cands: onTwo ? [...near.slice(0, 4), ...apart, ...near.slice(4)] : near,
        avoid: [...base.filter((e) => e.id !== `_${k}`), ...guides.filter((q) => pts[q]).flatMap((q) => this.guide(q))],
      };
    });
    /* 点が多いときは、1つずつ順に決める（ぜんぶの組をためすと時間がかかる） */
    const set = (list: readonly Tag[]): void => {
      if (list.length <= 4) spotsAt(this.g, list).forEach((p, i) => (this.spots[ks[i]] = p));
      else {
        const put: El[] = [];
        list.forEach((t, i) => {
          const [s] = spotsAt(this.g, [{ ...t, avoid: [...(t.avoid ?? []), ...put] }]);
          this.spots[ks[i]] = s;
          put.push(txt('_', t.p, t.v, { size: 14, ...s }));
        });
      }
    };
    const bad = (): number => sceneProblems(this.g.scene(ks.flatMap((k) => this.dot(k)), '')).length;
    set(tags);
    /* となりあう2点で、座標の文字がかさなったままのときは、少しはなれた所も使って決めなおす */
    const n = bad();
    if (n) {
      const old = { ...this.spots };
      set(tags.map((t) => ({ ...t, cands: [...(t.cands ?? []), ...apart] })));
      if (bad() >= n) Object.assign(this.spots, old);
    }
  }
  /** 図の中に見える点か */
  has(p: Pt): boolean {
    const [x, y] = xy(p),
      { g } = this;
    return x >= g.x0 - 1e-9 && x <= g.x1 + 1e-9 && y >= g.y0 - 1e-9 && y <= g.y1 + 1e-9;
  }
  /** 点。t: false で名札なし */
  dot(k: string, o: Dot = {}): El[] {
    const q = this.o.pts![k];
    if (!this.has(q.p)) return [];
    const pen = o.pen ?? q.pen ?? 'e';
    return this.g
      .pt(k, xy(q.p), o.t === false ? '' : (o.v ?? this.label(k)), { pen, r: o.r ?? 5, ...(o.hot ? { hot: true } : {}), ...(o.hollow ? { hollow: true } : {}), ...(this.spots[k] ?? {}) })
      .map((e) => (o.o === undefined ? e : { ...e, o: o.o }));
  }
  private raw(id: string, l: Ln, o: LineOpt = {}): El[] {
    if (l.h) {
      const h = qnum(l.h);
      return h < this.g.x0 || h > this.g.x1 ? [] : this.g.vert(id, h, o);
    }
    return this.g.line(id, qnum(l.a), qnum(l.b), o);
  }
  /** 直線。k は登録した名前でも、その場で作った直線（id と直線）でもよい。name は、そばに書く式 */
  line(k: string, o: LineOpt & { ln?: Ln; name?: string; low?: boolean } = {}): El[] {
    const { ln: other, name, low, ...st } = o,
      l = other ?? this.o.lines![k],
      s = this.raw(k, l, st);
    if (!s.length || !name) return s;
    const avoid = [...Object.keys(this.o.pts ?? {}).flatMap((q) => this.dot(q)), ...Object.entries(this.o.lines ?? {}).flatMap(([q, m]) => (q === k ? [] : this.raw(`_${q}`, m))), ...Object.values(this.st).flat(), ...(this.o.guides ?? []).filter((q) => this.o.pts?.[q]).flatMap((q) => this.guide(q))];
    const o2 = { pen: st.pen ?? ('a' as const), ...(low ? { low } : {}) },
      key = `${k}n|${name}|${JSON.stringify(s[0])}`,
      put = this.moved.get(key) ?? nameSeg(this.g, `${k}n`, s[0] as SegEl, name, { ...o2, avoid });
    this.tags.set(`${k}n`, { key, seg: s[0] as SegEl, v: name, o: o2 });
    return [...s, ...put.map((e) => (st.o === undefined ? e : { ...e, o: st.o }))];
  }
  /** 点から軸へ下ろした点線と、軸の上の数（x はだいだい、y は緑） */
  guide(k: string, o: { x?: boolean; y?: boolean } = {}): El[] {
    const q = this.o.pts![k].p,
      X = o.x ?? true,
      Y = o.y ?? true;
    /* 軸の上の点では、もう一方の数（0）は書かない */
    return this.g.guide(`${k}g`, xy(q), { ...(X && q[1].n && q[0].n ? { x: nMx(q[0]), px: 'b' as const } : {}), ...(Y && q[0].n && q[1].n ? { y: nMx(q[1]), py: 'c' as const } : {}) });
  }
  /** 登録した階段。k = 1 なら、よこだけ。faint なら、うすく（数は書かない） */
  stair(id: string, o: { only?: 'x'; faint?: boolean } = {}): El[] {
    const s = this.st[id].filter((e) => o.only !== 'x' || !/-yt?$/.test(e.id));
    return o.faint ? s.filter((e) => e.k !== 'txt').map((e) => ({ ...e, o: 0.35 })) : s;
  }
  /** 傾きが a の平行な直線を、何本か（うすい灰色）。「傾きだけでは決まらない」を見せる */
  parallels(a: Rat, b: Rat): El[] {
    const { g } = this,
      s = qnum(a),
      step = Math.max(1, Math.round(((g.y1 - g.y0) / 5) * Math.max(1, Math.min(2.2, Math.abs(s) / 1.6))));
    return [-2, -1, 1, 2].flatMap((k, i) => g.line(`pl${i}`, s, qnum(b) + k * step, { pen: 'g', w: 1.6, o: 0.55, dash: true }));
  }
  /** 点 p を通る、傾きのちがう直線を何本か（うすい灰色）。「1点だけでは決まらない」を見せる */
  fan(p: Pt, not?: Rat): El[] {
    const { kx, ky } = scaleOf(this.g),
      [x, y] = xy(p);
    /* 見た目の角度が、同じくらいずつちがうように、画面の傾きから決める。答えの直線に近いものは、かかない */
    const me = not ? (Math.atan((qnum(not) * ky) / kx) * 180) / Math.PI : 999;
    return [-62, -28, 14, 48, 76].flatMap((d, i) => {
      if (Math.abs(d - me) < 13) return [];
      const a = (Math.tan((d * Math.PI) / 180) * kx) / ky;
      return this.g.line(`fn${i}`, a, y - a * x, { pen: 'g', w: 1.6, o: 0.55, dash: true });
    });
  }
  /** 式の名札（図のすみ） */
  scene(els: readonly (El | null | undefined | false)[], a: string): Scene {
    /* 同じ id が2回入ったときは、あとのものだけを残す */
    const m = new Map<string, El>();
    for (const e of els) if (e) {
      m.delete(e.id);
      m.set(e.id, e);
    }
    const hit = (e: El, f: El): boolean => boxesOf(this.g, e).some((b) => boxesOf(this.g, f).some((a) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]));
    /* 点の名札とぶつかる「軸の上の数」は、書かない（名札に同じ数が書いてある）。階段の数は、置きなおす */
    const labs = [...m.values()].filter((e) => e.k === 'txt' && /-t$/.test(e.id) && !/g-/.test(e.id));
    for (const e of [...m.values()]) if (e.k === 'txt' && /g-g[xy]t$/.test(e.id) && labs.some((q) => hit(e, q))) m.delete(e.id);
    for (const k of Object.keys(this.st)) {
      const mine = [...m.values()].filter((e) => [`${k}-x`, `${k}-y`, `${k}-xt`, `${k}-yt`].includes(e.id));
      if (!mine.some((e) => e.k === 'txt' && labs.some((q) => hit(e, q)))) continue;
      const rest = [...m.values()].filter((e) => !mine.includes(e));
      for (const e of neat(mine, (q) => this.g.scene([...rest, ...q], ''))) m.set(e.id, e);
      /* それでもぶつかるときは、点の名札のほうを、あいている所へ動かす */
      for (const q of labs)
        if (q.k === 'txt' && mine.some((e) => e.k === 'txt' && hit(m.get(e.id)!, q))) {
          const ways = [[13, -12], [-13, -12], [13, 13], [-13, 13], [0, -17], [0, 18]] as const;
          const make = ([dx, dy]: readonly [number, number]): El => ({ ...q, dx, dy, anchor: dx > 0 ? 'l' : dx < 0 ? 'r' : 'c' });
          const w = ways.find((z) => !sceneProblems(this.g.scene([...[...m.values()].filter((e) => e.id !== q.id), make(z)], '')).some((s) => s.includes(`${q.id}「`)));
          if (w) m.set(q.id, make(w));
        }
    }
    for (const [id, t] of this.tags) {
      const me = m.get(id);
      if (!me) continue;
      const rest = [...m.values()].filter((e) => e.id !== id && e.id !== id.slice(0, -1)),
        box = boxesOf(this.g, me);
      /* ほかの文字や点だけでなく、ほかの直線にのっているときも、置きなおす（どの直線の名札か分からなくなる） */
      const bodies = new Set([...this.tags.keys()].map((k) => k.slice(0, -1)));
      if (!rest.some((e) => (e.k === 'seg' ? bodies.has(e.id) : e.k !== 'poly') && boxesOf(this.g, e).some((b) => box.some((a) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1])))) continue;
      const put = nameSeg(this.g, id, t.seg, t.v, { ...t.o, avoid: rest.filter((e) => e.k !== 'poly') });
      this.moved.set(t.key, put);
      m.set(id, me.o === undefined ? put[0] : ({ ...put[0], o: me.o } as El));
    }
    return this.g.scene([...m.values()], a);
  }
}
/** 軸を太く光らせる（x 軸の上・y 軸の上、と言うとき） */
export const axisHot = (g: Plane, which: 'x' | 'y'): El => (which === 'x' ? seg('hx', [g.x0, 0], [g.x1, 0], { pen: 'b', w: 5, o: 0.45, enter: 'fade' }) : seg('hy', [0, g.y0], [0, g.y1], { pen: 'c', w: 5, o: 0.45, enter: 'fade' }));
