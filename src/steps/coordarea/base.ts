/* 座標と図形STEP の、どの型でも使う道具：点と直線の計算、書き方、読み方。図は board.ts。
 *
 * 色の約束（この単元の、式・文・図のどこでも同じ）
 *   #b だいだい … よこの長さ（x 座標のひき算）
 *   #c 緑 ……… たての長さ（y 座標のひき算）
 *   #d 紫 ……… 直線①　#e 赤 …… 直線②　#g 灰 …… 直線③・補助の線
 *   #a 青 ……… 求める点・直線、三角形のぬり
 * 「底辺・高さ」ではなく「よこ・たて」で色を決めるのは、よこは x のひき算、たては y のひき算、と目で覚えられるように。 */
import { Q, Q0, Q1, gcd, qabs, qadd, qdiv, qeq, qmul, qneg, qsub, type Rat } from '../../core/rational.ts';
import { UserError, type EdNode } from '../../core/step.ts';
import type { P2, Scene } from '../../figure/scene.ts';
import { itemsE, plainMx, type Item } from '../../kit/algebra.ts';
import { choose, type Ng } from '../../kit/build.ts';
import type { Ask, FieldDef, Kind, KitSolution, Quiz } from '../../kit/theme.ts';
import { chooseVal, sameValue } from '../../kit/value.ts';
import { nodesStr, rExpr, rNum, rSides, type Vals } from '../../kit/vals.ts';
import { mWidth, mx } from '../../math/m.ts';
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
export const ptF = (n: string): FieldDef[] => [
  { name: `${n} の x 座標`, ...NUM },
  { name: `${n} の y 座標`, ...NUM },
];
/** 数を1つ読む。図にできる大きさにかぎる */
export function rQ(a: readonly EdNode[], name: string, max: number = 40): Rat {
  const q = rNum(a, name, { min: -max, max });
  if (q.d > 12) throw new UserError(`${name}の分母が大きすぎます。12 までの分母にしてください`);
  return q;
}
/** i 番目の欄から、点を n 個読む。同じ点が2つあれば断る */
export function rPts(v: Vals, names: string, i: number = 0): Pt[] {
  const ps = [...names].map((n, k): Pt => [rQ(v.f[i + 2 * k], `${n} の x 座標`), rQ(v.f[i + 2 * k + 1], `${n} の y 座標`)]);
  ps.forEach((p, j) =>
    ps.forEach((q, k) => {
      if (j < k && same(p, q)) throw new UserError(`点 ${names[j]} と点 ${names[k]} が同じ場所です。ちがう点にしてください`);
    }),
  );
  return ps;
}
export function needTri(a: Pt, b: Pt, c: Pt, names: string = 'ABC'): void {
  if (!twice(a, b, c).n) throw new UserError(`3点 ${[...names].join('、')} が一直線にならんでいるので、三角形ができません。1つの点を動かしてください`);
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
/** 同じ直線か（「平行」とは、わけて断る） */
export const sameLn = (l: Ln, m: Ln): boolean => (l.h || m.h ? !!l.h && !!m.h && qeq(l.h, m.h) : qeq(l.a, m.a) && qeq(l.b, m.b));
export function noTwin(l: Ln, m: Ln, names: string = '2つの直線'): void {
  if (sameLn(l, m)) throw new UserError(`${names}が、同じ直線になっています。どちらかを、ちがう直線にしてください`);
}
/** 図に入る大きさか（交点などが、とても遠くにならないように） */
export function near(ps: readonly Pt[], what: string): void {
  for (const p of ps)
    for (const q of p) {
      if (Math.abs(qnum(q)) > 60) throw new UserError(`${what}が、原点からとても遠くなります。もう少し小さい数にしてください`);
      if (q.d > 200) throw new UserError(`${what}が、こみいった分数になります。数を見直してください`);
    }
}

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
/** 直線を ax＋by＝c の形で書く（分母をはらい、x の係数を正にする）。出題で、形をまぜるのに使う */
export function coefFree(l: Ln): string {
  if (l.h || !l.a.n) return lnMx(l);
  const k = (l.a.d * l.b.d) / gcd(l.a.d, l.b.d),
    s = l.a.n > 0 ? 1 : -1;
  /* y＝ax＋b → s(ax−y)＝−sb の両辺を k 倍 */
  return `${coefMx(qmul(Q(s * k), l.a), 'x')}${coefMx(Q(-s * k), 'y', false)}=${nMx(qmul(Q(-s * k), l.b))}`;
}
