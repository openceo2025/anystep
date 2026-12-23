/* 式の利用STEP の、共通の手。
 *
 * 証明（説明）の型は、中2の「式で説明」と同じ順番で進める：
 *   例で予想する → 文字で表す → 式をつくる → 展開する → まとめる → 目あての形にする → 言葉で結ぶ → 答案にまとめる
 * ちがうのは、2乗や積の「展開」が入ること。Proof は、手を足しながら、答案の文（A）もいっしょにためていく。 */
import { Q, qneg } from '../../core/rational.ts';
import type { Scene } from '../../figure/scene.ts';
import { cards, gather, lookOf, plainMx, sumLike, term1, termMx, type Term } from '../../kit/algebra.ts';
import { plain } from '../../math/m.ts';
import { choose, type Builder, type Ng, type StepOpt } from '../../kit/build.ts';
import { calc, calc0, lineMinWidth, say, type Line } from '../../kit/line.ts';
import { judge, mistakes, whyOpen, whyPow, whySq, whyPM, whyAB, whyAll } from '../../kit/multi.ts';
import type { Ask, Kind, KitSolution, Quiz, Why } from '../../kit/theme.ts';
import { nodesOf, rPoly, type Vals } from '../../kit/vals.ts';
import { chooseVal } from '../../kit/value.ts';
import { norm, peq, pmul, type Poly } from '../../math/poly.ts';
import { whyInt, whySheet } from './whys.ts';

/** 1問。題・問題文・解き方をいっしょに持つ */
export interface Job {
  text: string;
  ask: Ask;
  start: string;
  solve(): KitSolution;
  /** テストで使う、問題の中身 */
  data?: unknown;
}
/** 型（入力の形）と、打ったものから1問を作る関数 */
export interface Part {
  kind: Kind;
  read(v: Vals): Job;
}

/** 図と、その動き */
export type FigStep = Pick<StepOpt, 'fig' | 'tween' | 'ms'>;

/* ---- 式 ---- */

const LET = 'abcdefhklmnpqrstuvwxyzπ';
/** 記法 → 多項式（かっこ・2乗もよい） */
export const poly = (s: string): Poly => rPoly(nodesOf(s), '式', { vars: LET });
/** 記法 → 項のならび（整理ずみ。次数の高い順） */
export const terms = (s: string): Term[] => poly(s).map((t) => term1(t.c, t.m));
export const mxOf = (ts: readonly Term[]): string => (ts.length ? plainMx(ts) : '0');
/** 項が2つ以上なら、かっこに入れる */
export const par = (s: string): string => (/[+\-−]/.test(s.slice(1)) || s.startsWith('-') ? `(${s})` : s);
/** 2乗：n → n²、2n → (2n)²、2n+1 → (2n+1)² */
export const sqMx = (s: string): string => (/^(\d+(\.\d+)?|[a-zπ])$/.test(s) ? `${s}^2` : `(${s})^2`);
/** U+2212 のただの文字にする */
export const uni = (v: number | string): string => String(v).replace(/-/g, '−');
/** 大きい数を、式の中でもそのまま書く（コンマなし） */
export const isInt = (v: number): boolean => Math.abs(v - Math.round(v)) < 1e-9;

/** 長い式を、入る長さの行に分ける */
const LIM = 20;
export function wrap(cells: readonly string[], first: (m: string) => Line): Line[] {
  const one = first(cells.join(''));
  if (lineMinWidth(one) <= LIM) return [one];
  for (const n of [2, 3, 4]) {
    const per = Math.ceil(cells.length / n);
    const out: Line[] = [];
    for (let i = 0; i < cells.length; i += per) out.push(i ? calc0(cells.slice(i, i + per).join('')) : first(cells.slice(i, i + per).join('')));
    if (out.every((l) => lineMinWidth(l) <= LIM)) return out;
  }
  return cells.map((c, i) => (i ? calc0(c) : first(c)));
}

/* ---- 証明の式の部品 ---- */

/** ±(f)² ・ ±(f)(g) ・ ±t（もう計算のすんだ項） */
export interface Piece {
  s?: 1 | -1;
  sq?: string;
  f?: string;
  g?: string;
  t?: string;
  /** 前につく数や文字（π・[1/2]π など） */
  k?: string;
}
const srcOf = (p: Piece): string => {
  if (p.t !== undefined) return p.t;
  const k = p.k ?? '';
  if (p.sq !== undefined) return k + sqMx(p.sq);
  return k + par(p.f!) + (!/[+-]/.test(p.f!) && /^\d/.test(par(p.g!)) ? '×' : '') + par(p.g!);
};
/** 中身を計算した項 */
const valOf = (p: Piece): Term[] => {
  if (p.t !== undefined) return terms(p.t);
  /* 項の順は、書いた順（はじめ×はじめ → … → おわり×おわり）。同じ項は、先に出てきた所にまとめる */
  const F = terms0(p.sq ?? p.f!),
    G = terms0(p.sq ?? p.g!);
  const k: Poly = p.k ? poly(p.k) : [{ c: Q(1), m: {} }];
  const out: Poly[number][] = [];
  for (const f of F)
    for (const g of G) {
      const t = pmul(k, pmul([f], [g]))[0];
      const same = out.findIndex((u) => keyOf(u.m) === keyOf(t.m));
      if (same < 0) out.push(t);
      else out[same] = norm([out[same], t])[0] ?? { c: Q(0), m: t.m };
    }
  return out.filter((t) => t.c.n).map((t) => term1(t.c, t.m));
};
export const piecesMx = (ps: readonly Piece[]): string => ps.map((p, i) => (p.s === -1 ? '-' : i ? '+' : '') + srcOf(p)).join('');
const keyOf = (m: Term['m']): string => Object.entries(m).sort().map(([k, n]) => k + n).join('');
const flip = (t: Term): Term => ({ ...t, c: qneg(t.c) });
const polyOf = (vs: readonly { s: 1 | -1; ts: readonly Term[] }[]): Poly => norm(vs.flatMap((v) => v.ts.map((t) => ({ c: v.s < 0 ? qneg(t.c) : t.c, m: t.m }))));

export interface CalcOpt {
  /** 展開したとき・まとめたときの図 */
  figX?: FigStep;
  figS?: FigStep;
  goalX?: string;
  goalS?: string;
  descX?: string;
  descS?: string;
  /** 答えの書き方（項の順を決めたいとき）。省くと、次数の高い順 */
  ans?: string;
  /** 答案に入れない（数だけの確かめなど） */
  noSheet?: boolean;
  whyX?: Why | null;
}

/** 2つのかっこの積・2乗の「なぜ？」を、1つえらぶ */
function whyOf(ps: readonly Piece[]): Why | undefined {
  /* いちばんまちがえやすい所から：(2n)² → ひく2乗のまん中 → 和と差 → そのほか */
  for (const p of ps) {
    if (p.sq === undefined) continue;
    const ts = terms0(p.sq);
    if (ts.length === 2) return whySq(judge(ts, ts.map((t) => ({ ...t }))));
  }
  for (const p of ps) {
    if (p.f === undefined) continue;
    const f = terms0(p.f),
      g = terms0(p.g!);
    if (f.length < 2 || g.length < 2) continue;
    const j = judge(f, g);
    return j.form === 'pm' ? whyPM(j) : j.form === 'ab' ? whyAB(j) : j.form === 'sq' ? whySq(j) : whyAll(f, g);
  }
  for (const p of ps) if (p.sq !== undefined && /\d[a-z]/.test(p.sq)) return whyPow(terms(p.sq)[0]);
  return undefined;
}

/** 式を展開して、まとめる（2まとまり）。まとめた式（記法）を返す */
export function expandSum(b: Builder, ps: readonly Piece[], o: CalcOpt, sheet: Line[]): string {
  const vs = ps.map((p) => ({ s: (p.s ?? 1) as 1 | -1, ts: valOf(p), p }));
  const look = lookOf([...new Set(vs.flatMap((v) => v.ts.flatMap((t) => Object.keys(t.m))))]);
  const one = (t: Term, lead: boolean): string => (lead ? cards([t], look) : `&${look(t.m)}@${t.id}{${termMx(t, false)}}`);
  const cellX = (v: (typeof vs)[number], i: number, plain: boolean): string => {
    const keep = v.s < 0 && v.ts.length > 1;
    const ts = v.s < 0 && !keep ? v.ts.map(flip) : v.ts;
    const body = plain ? plainMx(ts) : ts.map((t, j) => one(t, keep ? j === 0 : i === 0 && j === 0)).join('');
    if (keep) return `-(${body})`;
    return plain && i && !body.startsWith('-') ? '+' + body : body;
  };
  const p0 = polyOf(vs);
  const ord = o.ans ? terms0(o.ans).map((t) => keyOf(t.m)) : null;
  const p = ord ? [...p0].sort((x, y) => ord.indexOf(keyOf(x.m)) - ord.indexOf(keyOf(y.m))) : p0;
  const ans = o.ans ?? mxOf(p.map((t) => term1(t.c, t.m)));
  if (o.ans && !peq(poly(o.ans), p)) throw new Error(`式がちがう ${o.ans} / ${mxOf(p.map((t) => term1(t.c, t.m)))}`);
  const work = vs.filter((v) => v.p.t === undefined);
  const right = vs.map((v, i) => cellX(v, i, true)).join('');
  /* まちがい：1つの積だけを、よくあるまちがいの展開に取りかえる */
  const ngX: Ng[] = [];
  vs.forEach((v, i) => {
    if (v.p.t !== undefined) return;
    if (v.s < 0 && v.ts.length > 1) ngX.push([`$${vs.map((w, j) => (j === i ? '-' + plainMx(v.ts) : cellX(w, j, true))).join('')}$`, 'ひくのは、展開した式の**ぜんぶ**。かっこに入れておこう']);
    const F = terms0(v.p.sq ?? v.p.f!),
      G = terms0(v.p.sq ?? v.p.g!);
    if (v.p.k) {
      /* π などが前にあるとき：まん中をわすれる・前の数を、はじめの項にしかかけない */
      if (v.ts.length < 3 || v.p.sq === undefined) {
        if (v.ts.length === 2 && v.p.f !== undefined) ngX.push([`$${vs.map((w, j) => cellX(j === i ? { ...w, ts: [v.ts[0]] } : w, j, true)).join('')}$`, 'うしろの項にも、かけわすれていないかな？'], [`$${vs.map((w, j) => cellX(j === i ? { ...w, ts: v.ts.map((t) => ({ ...t, c: Q(t.c.n * 2, t.c.d) })) } : w, j, true)).join('')}$`, `前の $${v.p.k}$ を、かけわすれていないかな？`]);
        return;
      }
      const raw = pmul([F[0]], [F[1]])[0];
      ngX.push([`$${vs.map((w, j) => cellX(j === i ? { ...w, ts: [v.ts[0], v.ts[2]] } : w, j, true)).join('')}$`, '$(a+b)^2$ のまん中の項 $2ab$ を、わすれていないかな？']);
      ngX.push([`$${vs.map((w, j) => cellX(j === i ? { ...w, ts: [v.ts[0], term1(Q(raw.c.n * 2, raw.c.d), raw.m), term1(1, pmul([F[1]], [F[1]])[0].m)] } : w, j, true)).join('')}$`, `$${v.p.k}$ は、かっこの中の**どの項にも**かけるよ`]);
      return;
    }
    if (F.length < 2 && G.length < 2) {
      const s = v.p.sq;
      if (s && /^\d+[a-z]$/.test(s)) ngX.push([`$${vs.map((w, j) => (j === i ? (v.s < 0 ? '-' : j ? '+' : '') + s + '^2' : cellX(w, j, true))).join('')}$`, `$(${s})^2$ は、$${s}×${s}$。前の数も2回かけるよ`]);
      return;
    }
    if (F.length < 2 && Object.keys(F[0].m).length) {
      /* 2n(2n+2) のような、かっこが1つの積 */
      const n1 = F[0].c.n > 1;
      const bad = v.ts.map((t, j) => (j ? t : term1(n1 ? F[0].c : Q(2), n1 ? t.m : F[0].m)));
      ngX.push([`$${vs.map((w, j) => cellX(j === i ? { ...w, ts: bad } : w, j, true)).join('')}$`, n1 ? `$${mxOf(F)}×${mxOf([G[0]])}$ は、前の数どうしもかけよう` : `$${mxOf(F)}×${mxOf([G[0]])}$ は、2乗だよ。2倍とはちがうね`]);
    }
    for (const m of mistakes(F, G).slice(0, 2)) ngX.push([`$${vs.map((w, j) => cellX(j === i ? { ...w, ts: m.ts } : w, j, true)).join('')}$`, m.why]);
  });
  const minus = vs.filter((v) => v.s < 0 && v.ts.length > 1);
  /* 項を開いた形 */
  const open = vs.flatMap((v) => (v.s < 0 ? v.ts.map(flip) : v.ts));
  const same = open.length === p.length && !minus.length;
  b.add(wrap(vs.map((v, i) => cellX(v, i, false)), calc), {
    label: same && work.length === 1 ? '展開する' : work.length > 1 ? 'それぞれ展開する' : '展開する',
    goal: o.goalX ?? '乗法公式で展開して、項だけの式にする',
    desc: o.descX ?? (minus.length ? '前が $-$ の所は、展開した式を**かっこに入れたまま**書く' : work.filter((v) => srcOf(v.p).replace(/[{}]/g, '') !== plainMx(v.ts).replace(/[{}]/g, '')).map((v) => `$${srcOf(v.p)}=${plainMx(v.ts)}$`).slice(0, 2).join('、')),
    quiz: chooseVal('展開した式は、どれ？', `$${right}$`, ngX),
    why: o.whyX === null ? undefined : (o.whyX ?? whyOf(ps)),
    fresh: false,
    ...o.figX,
    ...(same ? o.figS : {}),
  });
  if (!o.noSheet) sheet.push(...wrap(vs.map((v, i) => cellX(v, i, true)), calc));
  if (same) return ans;
  const ga = gather(open),
    sum = sumLike(ga);
  /* 展開のあとの符号まちがい（かっこのうしろの項の符号を変えわすれる） */
  const ngS: Ng[] = [];
  for (const v of minus) {
    const w = polyOf(vs.map((x) => (x === v ? { s: 1 as const, ts: v.ts.map((t, j) => (j ? t : flip(t))) } : x)));
    ngS.push([`$${mxOf(w.map((t) => term1(t.c, t.m)))}$`, 'かっこの前が $-$ のときは、うしろの項の符号も変えよう']);
  }
  const low = p[p.length - 1];
  if (p.length > 1) ngS.push([`$${mxOf(p.map((t, i) => term1(i === p.length - 1 ? qneg(t.c) : t.c, t.m)))}$`, '最後の項の符号を、もう一度たしかめよう']);
  if (low && !Object.keys(low.m).length && p.length > 1) ngS.push([`$${mxOf(p.slice(0, -1).map((t) => term1(t.c, t.m)))}$`, '数の項が、消えずに残っていないかな？']);
  const top = p[0];
  const num = open.some((t) => !Object.keys(t.m).length);
  if (top && top.c.d === 1) ngS.push([`$${mxOf(p.map((t, i) => term1(i ? t.c : Q(t.c.n * 2, t.c.d), t.m)))}$`, Object.keys(top.m).length ? '同じ文字の項を、1つずつ数えなおそう' : '数の項を、1つずつたしかめよう']);
  if (num) ngS.push([`$${mxOf(norm([...p, { c: Q(2), m: {} }]).map((t) => term1(t.c, t.m)))}$`, '数の項どうしを、もう一度たしてみよう']);
  if (p.length === 1 && Object.keys(top.m).length) ngS.push([`$${mxOf([flip(term1(top.c, top.m))])}$`, '符号を、1つずつたしかめよう'], ['$0$', '消えない項が、残っていないかな？']);
  if (!top) ngS.push(['$1$', '同じ項どうしが、ちょうど消えるかな？']);
  b.group({
    label: 'まとめる',
    goal: o.goalS ?? '同類項をまとめて、短い式にする',
    desc: o.descS ?? `同類項をまとめると、$${ans}$`,
    quiz: chooseVal('同類項をまとめると？', `$${ans}$`, ngS),
  });
  const cs = (ts: readonly Term[]): string[] => ts.map((t, i) => one(t, i === 0));
  if (minus.length)
    b.step(wrap(cs(open), calc), {
      label: 'かっこをはずす',
      desc: '前が $-$ のかっこは、中の**どの項の符号も変えて**はずす',
      flip: minus.flatMap((v) => v.ts.map((t) => t.id)),
      why: whyOpen(term1(-1), minus[0].ts),
    });
  const stay = sum.ts.filter((t) => t.c.n !== 0);
  /* 答えの順にならべる */
  const order = p.map((t) => keyOf(t.m));
  const st = [...stay].sort((x, y) => order.indexOf(keyOf(x.m)) - order.indexOf(keyOf(y.m)));
  b.step(st.length ? wrap(cs(st), calc) : [calc('0')], {
    label: '同類項をまとめる',
    desc: o.descS ?? `消える項を消して、残りをまとめると、$${ans}$`,
    merge: sum.merge,
    ...(minus.length ? {} : { why: undefined }),
    ...o.figS,
  });
  if (!o.noSheet) sheet.push(calc(ans));
  return ans;
}
/** 記法のとおりの順で、項を読む（整理しない） */
function terms0(s: string): Term[] {
  return s
    .replace(/(?!^)-/g, '+-')
    .split('+')
    .filter(Boolean)
    .map((x) => terms(x)[0]);
}

/* ---- 証明を組み立てる ---- */

export type Shape =
  /** k×(整数)。inner はかっこの中 */
  | { t: 'mul'; k: number; inner: string }
  /** k×(整数)+rest */
  | { t: 'rem'; k: number; inner: string; rest: number }
  /** (inner)² */
  | { t: 'sq'; inner: string };

/** かっこをつけなくてよい、1つの項か（n、mn、n²） */
export const bareTerm = (s: string): boolean => /^[a-z]+(\^\d)?$/.test(s);

export class Proof {
  /** 答案の行 */
  readonly A: Line[] = [];
  readonly b: Builder;
  constructor(b: Builder) {
    this.b = b;
  }
  example(rows: readonly string[], o: { label?: string; goal?: string; desc: string; quiz: Quiz[]; why?: Why } & FigStep): void {
    this.b.add(rows.map((r) => calc0(r)), { label: '例で予想する', goal: '小さい数で計算して、きまりを見つける', fresh: true, ...o });
  }
  letters(ts: readonly string[], o: { label?: string; goal?: string; desc: string; quiz?: Quiz[]; why?: Why } & FigStep): void {
    const ls = ts.map(say);
    this.A.push(...ls);
    this.b.add(ls, { label: '文字で表す', goal: 'どんな数でもよいように、文字を使う', fresh: true, ...o });
  }
  setup(ps: readonly Piece[], o: { head: string; goal: string; desc: string; quiz?: Quiz[]; why?: Why; label?: string } & FigStep): void {
    const { head, ...r } = o;
    const m = wrap(
      ps.map((p, i) => (p.s === -1 ? '-' : i ? '+' : '') + srcOf(p)),
      calc0,
    );
    this.A.push(say(head), ...m);
    this.b.add([say(head), ...m], { label: '式をつくる', fresh: true, ...r });
  }
  expand(ps: readonly Piece[], o: CalcOpt = {}): string {
    return expandSum(this.b, ps, o, this.A);
  }
  /** 目あての形（k×整数・2乗 など）にする */
  shape(from: string, sh: Shape, o: { goal: string; desc: string; ng?: (Ng | null | false)[]; why?: Why; label?: string; q?: string } & FigStep): string {
    const inner = sh.inner;
    const mul = sh.t === 'sq' ? sqMx(inner) : `${sh.k}${bareTerm(inner) ? inner : par(inner)}${sh.t === 'rem' ? `+${sh.rest}` : ''}`;
    const { ng, q, ...r } = o;
    const pen = sh.t === 'sq' ? sqMx(inner) : `#c{${sh.k}}${bareTerm(inner) ? '×' + inner : par(inner)}${sh.t === 'rem' ? `+#b{${sh.rest}}` : ''}`;
    /* 書き方のちがい（^2 と ^{2}）は見ないで、画面での見た目でくらべる */
    const bare = plain(mul) === plain(from);
    this.b.add(calc(pen), {
      label: sh.t === 'sq' ? '2乗の形にする' : sh.t === 'rem' ? (bare ? `${sh.k}×(整数)＋${sh.rest} と見る` : 'くくって、残りを出す') : bare ? `${sh.k}×(整数)と見る` : `${sh.k}でくくる`,
      quiz: chooseVal(q ?? (sh.t === 'sq' ? '（　）の2乗の形は、どれ？' : `$${sh.k}×$（整数）${sh.t === 'rem' ? `$+${sh.rest}$ ` : ''}の形は、どれ？`), bare && sh.t !== 'sq' ? `$${sh.k}×${inner}${sh.t === 'rem' ? `+${sh.rest}` : ''}$` : `$${mul}$`, [...(ng ?? []), ...this.shapeNg(from, sh)]),
      ...r,
    });
    if (!bare) this.A.push(calc(mul));
    return mul;
  }
  private shapeNg(from: string, sh: Shape): Ng[] {
    if (sh.t === 'sq') {
      const ts = terms(sh.inner);
      const out: Ng[] = [];
      if (ts.length === 2) {
        out.push([`$(${mxOf([ts[0], flip(ts[1])])})^2$`, 'まん中の項の符号を見よう。展開して、もとにもどるかな？']);
        out.push([`$(${mxOf(ts)})(${mxOf([ts[0], flip(ts[1])])})$`, '展開すると、まん中の項が消えてしまうよ']);
        if (ts[0].c.n > 1) out.push([`$(${mxOf([term1(ts[0].c.n * ts[0].c.n, ts[0].m), ts[1]])})^2$`, 'かっこの中は、2乗する**前**の式だよ']);
      } else {
        const t = ts[0];
        if (t.c.n > 1) out.push([`$(${mxOf([term1(t.c.n * t.c.n, t.m)])})^2$`, 'かっこの中は、2乗する**前**の式だよ'], [`$${mxOf([t])}^2$`, '前の数も、2乗のかっこの中に入れよう']);
        else out.push([`$(${mxOf([t])}+1)^2$`, '展開して、もとの式にもどるか、たしかめよう'], [`$(2${mxOf([t])})^2$`, '$(2n)^2=4n^2$ だよ。もとの式と同じかな？']);
      }
      return out;
    }
    const src = sh.t === 'rem' ? norm([...poly(from), { c: Q(-sh.rest), m: {} }]) : poly(from);
    const tail = sh.t === 'rem' ? `+${sh.rest}` : '';
    const inn = src.map((t) => term1(Q(t.c.n, sh.k * t.c.d), t.m));
    const w = (ts: readonly Term[]): string => `$${sh.k}${par(mxOf(ts))}${tail}$`;
    if (inn.length === 1) return [[`$${sh.k + 1}×${mxOf(inn)}${tail}$`, 'かけ算をして、もとの式にもどるか、たしかめよう'], [`$${sh.k}+${mxOf(inn)}$`, '数字と文字の間に省かれている記号は、何だった？'], [`$${sh.k}×${mxOf([term1(inn[0].c.n + 1, inn[0].m)])}$`, 'かけ算をして、もとの式にもどるか、たしかめよう']];
    const last = [...inn.slice(0, -1), term1(src[src.length - 1].c, src[src.length - 1].m)];
    const first = [term1(src[0].c, src[0].m), ...inn.slice(1)];
    return [
      [w(last), `うしろの項も、$${sh.k}$ でわってから書こう`],
      [w(first), `はじめの項も、$${sh.k}$ でわってから書こう`],
      [w([...inn.slice(0, -1), flip(inn[inn.length - 1])]), '分配法則でもどして、符号をたしかめよう'],
    ];
  }
  /** わけと結論を書く */
  conclude(o: { reason: string[]; end: string; quiz: Quiz[]; why?: Why; desc?: string; goal?: string; label?: string } & FigStep): void {
    const { reason, end, ...r } = o;
    const ls = [...reason, end].map(say);
    this.A.push(...ls);
    this.b.add(ls, { label: 'わけと結論を書く', goal: 'はじめの問いに、わけをつけて答える', desc: '式の形を見て、「〜だから、〜になる」と言葉で結ぶ', fresh: true, ...r });
  }
  /** 答案のまとめ */
  sheet(o: FigStep & { why?: Why } = {}): void {
    this.b.add(this.A, {
      label: '答案にまとめる',
      goal: 'テストに書く形に、つなげて書く',
      desc: '「文字で表す → 計算 → わけ → 結論」の順。テストでも、この形で書ける',
      why: whySheet(),
      fresh: true,
      ...o,
    });
  }
}

/** 倍数だといえるわけを聞く問い */
export const quizReason = (k: number, inner: string, is: string, rest = 0): Quiz[] =>
  choose(`${is}といえるのは、なぜ？`, `$${inner}$ が整数だから`, [
    ['いくつかの例で、たしかめたから', '例は、いくつ調べても「たまたま」かもしれないよ。式の形から考えよう'],
    rest ? [`$${k}$ が式に入っているから`, `うしろに $+${rest}$ があるよ。そこも合わせて考えよう`] : [`$${inner}$ が${k}の倍数だから`, `$${inner}$ は、ただの整数。${k}の倍数なのは、${k} をかけた全体だよ`],
    ['式に文字が入っているから', '文字があるだけでは、わけにならないよ。何をかけた形かな？'],
  ]);
export { whyInt };
/** 例に合わない倍数を、まちがいの選択肢にする */
export const mulNg = (ex: readonly number[], list: readonly number[]): Ng[] =>
  list
    .filter((q) => ex.some((v) => v % q))
    .map((q) => [`${q}の倍数`, `$${ex.find((v) => v % q)}$ は、${q} でわりきれるかな？`] as Ng);
export type { Scene };
