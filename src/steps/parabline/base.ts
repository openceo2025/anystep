/* 放物線と直線STEP の、どの型でも使う道具：点・直線・放物線の計算、書き方、読み方。図は board.ts。
 *
 * 色の約束（この単元の、式・文・図のどこでも同じ）
 *   #a 青 ……… 放物線、三角形のぬり　#d 紫 …… 直線 AB
 *   #b だいだい … よこの長さ・x 座標　#c 緑 …… たての長さ・y 座標
 *   #e 赤 ……… 求める点・直線　　　　#g 灰 …… 補助の線
 * 点と直線の計算は、中2の「座標と図形」と同じ言葉・同じ色にそろえてある（つづけて習うので）。 */
import { Q, Q0, Q1, qabs, qadd, qdiv, qeq, qmul, qneg, qsub, type Rat } from '../../core/rational.ts';
import { UserError, type EdNode } from '../../core/step.ts';
import type { P2, Scene } from '../../figure/scene.ts';
import { itemsE, plainMx, type Item } from '../../kit/algebra.ts';
import { choose, type Ng } from '../../kit/build.ts';
import type { Ask, FieldDef, Kind, KitSolution, Quiz } from '../../kit/theme.ts';
import { chooseVal, sameValue } from '../../kit/value.ts';
import { nodesStr, rExpr, rNum, rSides, type Vals } from '../../kit/vals.ts';
import { mWidth, mx } from '../../math/m.ts';
import { bMx, oneMx, quadOf, type QuadRoots } from '../../kit/quad.ts';
import { coefMx, nMx, pMx, qnum, sMx, toQ } from '../../math/num.ts';
import { coefOf, pdeg, psub, toPoly } from '../../math/poly.ts';

/** 1つの型。theme.ts が、これをならべて単元にする */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface Mod<P = any> {
  kind: Kind;
  read(v: Vals): P;
  text(p: P): string;
  ask(p: P): Ask;
  start(p: P): string;
  /** はじめの図。入力しているあいだの図にも使う（だから、答えは出さない） */
  fig0(p: P): Scene;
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
export type R = Rat | number;
export const pt = (x: R, y: R): Pt => [toQ(x), toQ(y)];
export const O: Pt = [Q0, Q0];
export const ln = (a: R, b: R): Ln => ({ a: toQ(a), b: toQ(b) });
export const vert = (h: R): Ln => ({ a: Q0, b: Q0, h: toQ(h) });
export const XAX: Ln = ln(0, 0);
export const YAX: Ln = vert(0);
export const xy = (p: Pt): P2 => [qnum(p[0]), qnum(p[1])];
export const yAt = (l: Ln, x: R): Rat => qadd(qmul(l.a, toQ(x)), l.b);
export const same = (p: Pt, q: Pt): boolean => qeq(p[0], q[0]) && qeq(p[1], q[1]);
export const isOn = (l: Ln, p: Pt): boolean => (l.h ? qeq(l.h, p[0]) : qeq(yAt(l, p[0]), p[1]));
export function through(p: Pt, q: Pt): Ln {
  if (qeq(p[0], q[0])) return vert(p[0]);
  const a = qdiv(qsub(q[1], p[1]), qsub(q[0], p[0]));
  return { a, b: qsub(p[1], qmul(a, p[0])) };
}
/** 直線 l に平行で、点 p を通る直線 */
export const parallel = (l: Ln, p: Pt): Ln => (l.h ? vert(p[0]) : { a: l.a, b: qsub(p[1], qmul(l.a, p[0])) });
export const isPar = (l: Ln, m: Ln): boolean => (l.h || m.h ? !!l.h && !!m.h : qeq(l.a, m.a));
export function cross(l: Ln, m: Ln): Pt | null {
  if (isPar(l, m)) return null;
  if (l.h) return [l.h, yAt(m, l.h)];
  if (m.h) return [m.h, yAt(l, m.h)];
  const x = qdiv(qsub(m.b, l.b), qsub(l.a, m.a));
  return [x, yAt(l, x)];
}
const half = Q(1, 2);
export const midQ = (p: Pt, q: Pt): Pt => [qmul(half, qadd(p[0], q[0])), qmul(half, qadd(p[1], q[1]))];
export const padd = (p: Pt, q: Pt): Pt => [qadd(p[0], q[0]), qadd(p[1], q[1])];
export const psb = (p: Pt, q: Pt): Pt => [qsub(p[0], q[0]), qsub(p[1], q[1])];
export const lt = (a: Rat, b: Rat): boolean => qnum(a) < qnum(b);
export const qmin = (a: Rat, b: Rat): Rat => (lt(b, a) ? b : a);
export const qmax = (a: Rat, b: Rat): Rat => (lt(a, b) ? b : a);
/** 三角形の面積の2倍（向きつき）。たしかめと、できない形を見分けるのに使う */
export const twice = (a: Pt, b: Pt, c: Pt): Rat => qsub(qmul(qsub(b[0], a[0]), qsub(c[1], a[1])), qmul(qsub(c[0], a[0]), qsub(b[1], a[1])));
export const areaQ = (a: Pt, b: Pt, c: Pt): Rat => qmul(half, qabs(twice(a, b, c)));
/** p が、線分 ab の上（両はしはふくまない）にあるか */
export const between = (p: Pt, a: Pt, b: Pt): boolean => {
  if (twice(a, b, p).n) return false;
  const i = qeq(a[0], b[0]) ? 1 : 0;
  return lt(qmin(a[i], b[i]), p[i]) && lt(p[i], qmax(a[i], b[i]));
};

/* ---- 書き方 ---- */

/** 座標の記法。「,」のすぐあとの − が、ひき算に見えないように、空のことばをはさむ */
export const pair = (x: string, y: string): string => `(${x}," "${y})`;
export const pMxy = (p: Pt): string => pair(nMx(p[0]), nMx(p[1]));
/** x をだいだい、y を緑で書いた座標 */
export const pPen = (p: Pt): string => pair(`#b{${nMx(p[0])}}`, `#c{${nMx(p[1])}}`);
export const nP = (n: string, p: Pt): string => `${n}${pMxy(p)}`;
/** ax＋b（文字は v） */
export const abMx = (a: Rat, b: Rat, v: string = 'x'): string => (a.n ? coefMx(a, v) + (b.n ? sMx(b) : '') : nMx(b));
export const lnMx = (l: Ln): string => (l.h ? `x=${nMx(l.h)}` : `y=${abMx(l.a, l.b)}`);
/** 値を入れた ax：3×2、1 のときは 2、−1 のときは −(−2) */
export function axAt(a: Rat, x: Rat): string {
  if (qeq(a, Q1)) return `#b{${nMx(x)}}`;
  if (qeq(a, Q(-1))) return x.n ? `-#b{${pMx(x)}}` : '#b{0}';
  return `${nMx(a)}×#b{${pMx(x)}}`;
}
const bare = (s: string): string => s.replace(/#[a-g]\{([^{}]*)\}/g, '$1');
/** 直線の式に x を入れた計算（2×3+1=7） */
export function subLine(l: Ln, x: Rat): string {
  const y = nMx(yAt(l, x));
  if (l.h || !l.a.n) return y;
  const s = bare(`${axAt(l.a, x)}${l.b.n ? sMx(l.b) : ''}`);
  return s === y ? y : `${s}=${y}`;
}
/** 大きいほう−小さいほう */
export const minus = (hi: Rat, lo: Rat, pen?: 'b' | 'c'): string => (pen ? `#${pen}{${nMx(hi)}}-#${pen}{${pMx(lo)}}` : `${nMx(hi)}-${pMx(lo)}`);
/** 記法を、読み上げの文に使えるただの文字に */
export const alt = (s: string): string =>
  s
    .replace(/\[([^\][]+)\/([^\][]+)\]/g, '$2分の$1')
    .replace(/#[a-gk]\{([^{}]*)\}/g, '$1')
    .replace(/\^2/g, 'の2乗')
    .replace(/[{}'"$]/g, '')
    .replace(/-/g, '−')
    .replace(/\+/g, '＋')
    .replace(/=/g, '＝');
const txtN = (q: Rat): string => `${q.n < 0 ? '−' : ''}${Math.abs(q.n)}${q.d === 1 ? '' : `/${q.d}`}`;
/** タイトルに書く座標。(2,−3) */
export const tPt = (p: Pt): string => `(${txtN(p[0])},${txtN(p[1])})`;
export const tLn = (l: Ln): string => alt(lnMx(l)).replace(/(\d+)分の(\d+)/g, '$2/$1').replace(/＋/g, '+').replace(/＝/g, '=');
/** 辺の名前。O がある辺は O を先に、ほかはアルファベット順（BO や CB と書かない） */
export const side = (p: string, q: string): string => ((q === 'O' || (p !== 'O' && q < p)) ? q + p : p + q);
export const rightUp = (dx: Rat, dy: Rat): string => `右へ $#b{${nMx(dx)}}$、${dy.n ? `${dy.n < 0 ? '下' : '上'}へ $#c{${nMx(qabs(dy))}}$` : '上下には動かない'}`;

/* ---- 読む ---- */

export const NUM: Omit<FieldDef, 'name'> = { keys: ['frac'], ops: '-.', size: 's' };
export const EQF: Omit<FieldDef, 'name'> = { keys: ['x', 'y', '=', 'frac'], ops: '+-.', size: 'l' };
/** 数を1つ読む。図にできる大きさにかぎる */
export function rQ(a: readonly EdNode[], name: string, max: number = 40): Rat {
  const q = rNum(a, name, { min: -max, max });
  if (q.d > 12) throw new UserError(`${name}の分母が大きすぎます。12 までの分母にしてください`);
  return q;
}
/** 打った直線の式。Ax＋By＝C になおした係数と、直線 */
export interface Eqn {
  L: Item[];
  R: Item[];
  A: Rat;
  B: Rat;
  C: Rat;
  ln: Ln;
  /** はじめから y＝ax＋b か x＝h の形か */
  ready: boolean;
}
export function rEqn(a: readonly EdNode[], name: string): Eqn {
  const [l, r] = rSides(a, name),
    el = rExpr(l, `${name}の左辺`, { vars: 'xy' }),
    er = rExpr(r, `${name}の右辺`, { vars: 'xy' }),
    p = psub(toPoly(el), toPoly(er));
  if (pdeg(p) > 1) throw new UserError(`${name}に x や y の2乗、xy などがあります。y＝2x＋1 のような、直線になる式を入れてください`);
  const A = coefOf(p, 'x', 1),
    B = coefOf(p, 'y', 1),
    C = qneg(coefOf(p, 'x', 0));
  if (!A.n && !B.n) throw new UserError(`${name}を整理すると、x も y も消えてしまいます。直線になる式を入れてください`);
  if ([A, B, C].some((q) => Math.abs(qnum(q)) > 200)) throw new UserError(`${name}の数が大きすぎます。200 までの数にしてください`);
  if ([A, B, C].some((q) => q.d > 20)) throw new UserError(`${name}の小数や分数が、細かすぎます。小数第1位までの数か、分母が 12 までの分数にしてください`);
  if (mWidth(mx(nodesStr(a))) > 13) throw new UserError(`${name}が長すぎます。整理してから入れてください`);
  const L = itemsE(el),
    R = itemsE(er);
  if ([...L, ...R].some((t) => t.k !== 't')) throw new UserError(`${name}は、かっこをはずしてから入れてください`);
  const lin = B.n ? { a: qneg(qdiv(A, B)), b: qdiv(C, B) } : vert(qdiv(C, A));
  if (lin.a.d > 12 || lin.b.d > 12) throw new UserError(`${name}の傾きや切片が、こみいった分数になります。もう少し小さい数にしてください`);
  const s = `${plainMx(L)}=${plainMx(R)}`;
  return { L, R, A, B, C, ln: lin, ready: s === lnMx(lin) };
}
export const eqMx = (e: Eqn): string => (e.ready ? lnMx(e.ln) : `${plainMx(e.L)}=${plainMx(e.R)}`);

/* ---- やってみるの問い ---- */

type Cand = Ng | null | undefined | false;
/** 選択肢を作る。値が正解と等しいもの、まちがいどうしで等しいものを除く */
export function ask(q: string, ok: string, ng: readonly Cand[], good?: string): Quiz[] {
  const out: Ng[] = [];
  for (const n of ng) if (n && n[0] !== ok && !out.some((m) => m[0] === n[0] || sameValue(m[0], n[0]))) out.push(n);
  return chooseVal(q, ok, out, good);
}
/** ことばの選択肢 */
export const askW = (q: string, ok: string, ng: readonly Cand[], good?: string): Quiz[] => choose(q, ok, ng, good);
/** 数を1つ答える問い。list の数は、正解と同じになったら出さない */
export const askN = (q: string, ok: Rat, list: readonly (false | null | undefined | readonly [Rat, string])[]): Quiz[] =>
  ask(
    q,
    `$${nMx(ok)}$`,
    list.map((x) => x && ([`$${nMx(x[0])}$`, x[1]] as Ng)),
  );
/** 点の座標を答える問い。more は、その場面ならではのまちがい（先に出す） */
export const askP = (q: string, p: Pt, more: readonly (false | null | readonly [Pt, string])[] = []): Quiz[] =>
  ask(q, `$${pMxy(p)}$`, [
    ...more.map((x) => x && !same(x[0], p) && ([`$${pMxy(x[0])}$`, x[1]] as Ng)),
    !qeq(p[0], p[1]) && [`$${pMxy([p[1], p[0]])}$`, '先に書くのが、$x$ 座標だよ'],
    p[1].n !== 0 && [`$${pMxy([p[0], qneg(p[1])])}$`, '$y$ 座標の符号を、たしかめよう'],
    p[0].n !== 0 && [`$${pMxy([qneg(p[0]), p[1]])}$`, '$x$ 座標の符号を、たしかめよう'],
    [`$${pMxy([qadd(p[0], Q1), p[1]])}$`, '$x$ 座標を、もう一度計算してみよう'],
    [`$${pMxy([p[0], qadd(p[1], Q1)])}$`, '$y$ 座標を、もう一度計算してみよう'],
  ]);
/** 直線の式を答える問い */
export function askL(q: string, l: Ln, more: readonly (false | null | readonly [Ln, string])[] = []): Quiz[] {
  const m = more.map((x) => x && ([`$${lnMx(x[0])}$`, x[1]] as Ng));
  if (l.h)
    return ask(q, `$${lnMx(l)}$`, [...m, [`$y=${nMx(l.h)}$`, 'いつも同じなのは、$x$ 座標と $y$ 座標のどちらかな'], l.h.n !== 0 && [`$x=${nMx(qneg(l.h))}$`, '符号を、たしかめよう'], [`$x=${nMx(qadd(l.h, Q1))}$`, '点の $x$ 座標を、もう一度見よう']]);
  return ask(q, `$${lnMx(l)}$`, [
    ...m,
    l.b.n !== 0 && [`$${lnMx({ a: l.a, b: qneg(l.b) })}$`, '切片の符号を、たしかめよう'],
    l.a.n !== 0 && [`$${lnMx({ a: qneg(l.a), b: l.b })}$`, '右へ進むと、上がるかな、下がるかな'],
    l.a.n !== 0 && !qeq(l.a, l.b) && l.b.n !== 0 && [`$${lnMx({ a: l.b, b: l.a })}$`, '$x$ の前に書くのは、傾きだよ'],
    l.a.n === 0 && [`$x=${nMx(l.b)}$`, 'いつも同じなのは、$x$ 座標と $y$ 座標のどちらかな'],
    [`$${lnMx({ a: l.a, b: qadd(l.b, Q1) })}$`, '通る点の座標を入れて、たしかめよう'],
    [`$${lnMx({ a: qadd(l.a, Q1), b: l.b })}$`, '傾きを、もう一度計算してみよう'],
  ]);
}
/** 係数をなくす手の説明。分数でわるより、逆数をかけるほうが分かりやすい */
export const divBy = (q: Rat): string => {
  if (q.d === 1) return `両辺を $${nMx(q)}$ でわる`;
  return `両辺に $${nMx(qdiv(Q1, q))}$ をかける`;
};
/** 名前のあとに日本語が続くときの、すきま（直線 AB と・①と） */
export const pad = (s: string): string => s.trim() + (/[A-Za-z0-9′]$/.test(s.trim()) ? ' ' : '');
/** 前にも日本語がくるとき */
export const padB = (s: string): string => (/^[A-Za-z]/.test(s.trim()) ? ' ' : '') + pad(s);

/* ---- 放物線 ---- */

export const yOn = (a: Rat, x: Rat): Rat => qmul(a, qmul(x, x));
/** 放物線 y＝ax² の上の、x 座標が x の点 */
export const onP = (a: Rat, x: Rat): Pt => [x, yOn(a, x)];
/** 放物線の式 */
export const paMx = (a: Rat): string => `y=${coefMx(a, 'x^2')}`;
export const tPa = (a: Rat): string => `y=${a.n === a.d ? '' : a.n === -a.d ? '−' : a.d === 1 ? txtN(a) : `(${txtN(a)})`}x²`;
/** ax² に x を入れた式：[1/2]×(-2)^2 */
export const sqAt = (a: Rat, x: Rat): string => {
  const s = `#b{${bMx(x)}}^2`;
  return qeq(a, Q1) ? s : qeq(a, Q(-1)) ? `-${s}` : `${nMx(a)}×${s}`;
};
/** 入れて計算するところまで：[1/2]×(-2)^2=[1/2]×4=2 */
export function sqCalc(a: Rat, x: Rat): string {
  const y = `#c{${nMx(yOn(a, x))}}`;
  if (Math.abs(a.n) === a.d || !x.n) return `${sqAt(a, x)}=${y}`;
  const s = `${sqAt(a, x)}=${nMx(a)}×${nMx(qmul(x, x))}=${y}`;
  /* けたの多い数では、とちゅうの式をはぶく（1行に入らない） */
  return s.replace(/#[a-g]|[{}[\]]/g, '').length > 24 ? `${sqAt(a, x)}=${y}` : s;
}
/** 比例定数の欄 */
export const AF: FieldDef = { name: '放物線の a の値', keys: ['frac'], ops: '-.', size: 's' };
export const xF = (n: string): FieldDef => ({ name: `${n} の x 座標`, ...NUM });
export function rA(v: Vals, i: number, name: string = AF.name): Rat {
  const a = rQ(v.f[i], name, 20);
  if (!a.n) throw new UserError(`${name}が 0 だと、放物線になりません。0 でない数にしてください`);
  return a;
}
/** 放物線の上の点の x 座標。大きすぎると、グラフに点がかけない */
export function rX(v: Vals, i: number, n: string, a: Rat): Rat {
  const x = rQ(v.f[i], `${n} の x 座標`, 30);
  tooBig([onP(a, x)], `点 ${n}`);
  return x;
}
/** 図にかける大きさか */
export function tooBig(ps: readonly Pt[], what: string): void {
  /* 「点 A」のように英字で終わるときは、つぎの「が」との間をあける */
  what = pad(what);
  for (const p of ps)
    for (const q of p) {
      if (Math.abs(qnum(q)) > 200) throw new UserError(`${what}が、原点からとても遠くなって、グラフにかけません。もう少し小さい数にしてください`);
      if (q.d > 300) throw new UserError(`${what}の座標が、分母の大きい分数になります。もう少し分母の小さい数にしてください`);
    }
}
/** 2点の x 座標がちがうか */
export function differ(p: Rat, q: Rat, n: string, m: string): void {
  if (qeq(p, q)) throw new UserError(`${n} と ${m} の x 座標が同じです。ちがう数にしてください`);
}
/** 原点とちがう点か */
export function notO(p: Rat, n: string, why: string): void {
  if (!p.n) throw new UserError(`${n} の x 座標が 0 だと、${n} が原点 O と重なって、${why}。0 でない数にしてください`);
}
/** 直線の欄。y＝ax＋b の形になるもの */
export function rLn(v: Vals, i: number): Eqn {
  const e = rEqn(v.f[i], '直線');
  if (e.ln.h) throw new UserError('y 軸に平行な直線は、この型では使えません。y＝x＋6 のような式を入れてください');
  return e;
}
/** 放物線 y＝ax² と直線の交点の x 座標（有理数のとき）。無い・1つ・√ のときは、そのことを返す */
export function meetP(a: Rat, l: Ln): { k: 'two' | 'one' | 'none' | 'root'; xs: Rat[] } {
  const r = quadOf(a, qneg(l.a), qneg(l.b));
  if (r.kind === 'none') return { k: 'none', xs: [] };
  if (r.kind === 'one') return { k: 'one', xs: [r.p] };
  if (r.n !== 1) return { k: 'root', xs: [] };
  return { k: 'two', xs: [qsub(r.p, r.c), qadd(r.p, r.c)] };
}
/** A と B になる交点が、整数か分数で2つあること */
export function two2(a: Rat, l: Ln): [Rat, Rat] {
  const r = meetP(a, l);
  if (r.k === 'none') throw new UserError('この放物線と直線は、交わりません。直線の切片を変えてください');
  if (r.k === 'one') throw new UserError('この放物線と直線は、1点でふれるだけです。2点で交わるように、直線の式を変えてください');
  if (r.k === 'root') throw new UserError('交点の座標に √ が出て、面積の計算がこみいってしまいます。交点が整数になる直線にするか、「放物線と直線の交点」の型で交点だけを求めてください');
  const xs = [...r.xs].sort((x, y) => qnum(x) - qnum(y));
  tooBig(xs.map((x) => onP(a, x)), '交点');
  return [xs[0], xs[1]];
}
/** p ± c√n の形の数（√ が出る交点に使う） */
export interface Su {
  p: Rat;
  c: Rat;
  n: number;
}
export const su = (p: Rat, c: Rat = Q0, n: number = 1): Su => (n === 1 ? { p: qadd(p, c), c: Q0, n: 1 } : { p, c, n: c.n ? n : 1 });
export const suN = (s: Su): number => qnum(s.p) + qnum(s.c) * Math.sqrt(s.n);
export const suMx = (s: Su): string => (s.c.n ? oneMx(s.p, qabs(s.c), s.n, s.c.n > 0 ? 1 : -1) : nMx(s.p));
/** m×s＋b */
export const suLin = (m: Rat, s: Su, b: Rat = Q0): Su => su(qadd(qmul(m, s.p), b), qmul(m, s.c), s.n);
export const suSq = (a: Rat, s: Su): Su => su(qmul(a, qadd(qmul(s.p, s.p), qmul(qmul(s.c, s.c), Q(s.n)))), qmul(a, qmul(Q(2), qmul(s.p, s.c))), s.n);
export const rootsOf = (r: QuadRoots): Su[] => (r.kind === 'one' ? [su(r.p)] : r.kind === 'two' ? [su(r.p, qneg(r.c), r.n), su(r.p, r.c, r.n)] : r.kind === 'line' ? [su(r.p)] : []);
/** 三角形の名前：頂点 V が先 */
export const triN = (v: string, p: string, q: string): string => `△${v}${p}${q}`;
