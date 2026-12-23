/* 円の図と、角を順に求めていく道具（Chase）。
 *
 * 円の上の点は「中心から見た向き（度。0 が右、90 が上）」で決める。だから図の角は、いつも問題の数のとおりになる。
 *   const g = ring({ A: 220, B: 320, P: 95 }, 'OA OB PA PB', { alt: '…', O: true });
 *   const c = new Chase(b, g, 'APB');        // 求める角は ∠APB（まん中が頂点）
 *   c.start([['AOB', Q(100)]], '…');  c.half('APB', 'AOB', 'AB');
 * 角の名前の終わりに ! をつけると、180° より大きいほうの角になる（'AOB!'）。
 * 弧は 'AB' と書いて、A から反時計まわりに B まで。 */
import { angleScene, carry, dirW, fitR, midW, partW, sizeW, wedge, wedgeR, type AngSpec, type FigSpec, type LineSpec, type Move, type NameSpec, type Wedge } from '../../figure/anglefig.ts';
import { dirOf, lerpP, mid, polar, type P2 } from '../../figure/geom.ts';
import { arc, circ, dotp, poly, seg, txt, type El, type Scene, type TxtEl } from '../../figure/scene.ts';
import { CIRC, M, Q, dg, half, ngd, ngv, num, qadd, qsub, rest, sumQ, twice, type Pen, type Rat } from './base.ts';
import { choose, eq, say, type Builder, type Line, type Quiz, type Why } from './kitx.ts';

export interface Geo {
  h: number;
  O: P2;
  R: number;
  P: Record<string, P2>;
  /** 線の両はし。id は点の名前（'PA'） */
  lines: LineSpec[];
  /** 名前を書かない点・置き方を変える点 */
  names: NameSpec[];
  /** 中心をかくか */
  o: boolean;
  alt: string;
  /** 円をかかない（円があるかどうかを調べる問題） */
  bare?: boolean;
  back?: El[];
  els?: El[];
  /** 中にほかの角をふくむ、大きい角。おうぎ形を大きくかいて、中の角と見分けやすくする */
  wide?: string[];
  /** 角の文字を置く場所（頂点からの長さ）。自動だと、となりの角の中に書かれてしまうとき */
  at?: Record<string, number>;
}
export interface RingOpt {
  alt: string;
  /** 中心 O をかく */
  O?: boolean;
  R?: number;
  h?: number;
  c?: P2;
  /** 円の上にない点 */
  more?: Record<string, P2>;
  /** 名前を出さない点 */
  hide?: string;
}
export const H = 232;
export const segOf = (P: Record<string, P2>, s: string, o: Partial<LineSpec> = {}): LineSpec => ({ id: s, a: P[s[0]], b: P[s[1]], ...o });
export function ring(at: Record<string, number>, segs: string, o: RingOpt): Geo {
  const h = o.h ?? H,
    O: P2 = o.c ?? [171, h / 2],
    R = o.R ?? 90;
  const P: Record<string, P2> = { O };
  for (const [k, a] of Object.entries(at)) P[k] = polar(O, R, a);
  Object.assign(P, o.more ?? {});
  return { h, O, R, P, o: !!o.O, lines: segs.split(' ').filter(Boolean).map((s) => segOf(P, s)), names: namesOf(P, O, (o.hide ?? '') + (o.O ? '' : 'O'), Object.keys(at)), alt: o.alt };
}
export const namesOf = (P: Record<string, P2>, O: P2, hide: string, on: readonly string[] = Object.keys(P)): NameSpec[] =>
  Object.keys(P)
    .filter((k) => !hide.includes(k))
    .map((k) => ({ p: P[k], v: k, ...(on.includes(k) && k !== 'O' ? { from: O } : {}) }));

export interface ShowOpt {
  tri?: string;
  more?: AngSpec[];
  /** 線のかざり・足す線（同じ id なら置きかえる） */
  lines?: LineSpec[];
  /** 光らせる弧（'AB' は A から反時計まわりに B まで） */
  arc?: string | readonly [string, Pen][];
  els?: El[];
  alt?: string;
}
/** 弧の名前。文字は、いつもアルファベット順に書く */
export const arcN = (ab: string): string => `⌒{${[...ab].sort().join('')}}`;
/** 弧だけの部品 */
export const arcEl = (g: Geo, ab: string, pen: Pen = 'b', o: object = {}): El => {
  const a0 = dirOf(g.O, g.P[ab[0]]);
  let a1 = dirOf(g.O, g.P[ab[1]]);
  if (a1 <= a0) a1 += 360;
  return arc(`arc${ab}`, g.O, g.R, a0, a1, { pen, w: 5.5, ...o });
};
/** 図（Geo）を、angleScene に渡す形にする */
export function specOf(g: Geo, angs: AngSpec[], o: ShowOpt = {}): FigSpec {
  const over = new Set((o.lines ?? []).map((l) => l.id));
  const T = o.tri ? [...o.tri].map((n) => g.P[n]) : null;
  const arcs: readonly (readonly [string, Pen])[] = typeof o.arc === 'string' ? [[o.arc, 'b']] : (o.arc ?? []);
  return {
    h: g.h,
    lines: [...g.lines.filter((l) => !over.has(l.id)), ...(o.lines ?? [])],
    names: g.names,
    angs,
    back: [...(g.bare ? [] : [circ('ring', g.O, g.R, { w: 2 })]), ...(g.back ?? []), ...arcs.map(([a, p]) => arcEl(g, a, p)), ...(T ? [poly('tri', T, { pen: 'b', fill: 0.15, line: false, enter: 'fade' })] : [])],
    els: [...(g.o ? [dotp('dO', g.O, { r: 3 })] : []), ...(g.els ?? []), ...(o.els ?? [])],
    alt: o.alt ?? g.alt,
  };
}
export const figOf = (g: Geo, angs: AngSpec[], o: ShowOpt = {}, prev?: Scene | null): Scene => angleScene(specOf(g, angs, o), prev);
/** 角の頂点と2つの辺 */
export const wOf = (g: Geo, k: string): Wedge => wedge(g.P[k[0]], g.P[k[1]], g.P[k[2]], k.endsWith('!'));

/** 角のおうぎ形が、道すじ path にそって動く。ghost は、動いている間だけ見せる線 */
export function fly(to: Scene, id: string, path: (t: number) => Wedge, v: string, pen: Pen, ghost?: (t: number) => El[]): (t: number) => Scene {
  const end = to.els.find((e) => e.id === `${id}-t`) as TxtEl | undefined;
  const rest = to.els.filter((e) => ![id, `${id}-t`, `${id}-l`].includes(e.id));
  return (t) => {
    if (t >= 1) return to;
    const w = path(t),
      q0 = polar(w.o, Math.max(20, fitR(w, v) - 13), midW(w)),
      /* 途中の文字が、わくの外に出ないように */
      q: P2 = [Math.min(318, Math.max(24, q0[0])), Math.min((to.h ?? H) - 14, Math.max(14, q0[1]))];
    const k = Math.max(0, (t - 0.75) / 0.25);
    const e: P2 = end ? [end.p[0] + (end.dx ?? 0), end.p[1] - (end.dy ?? 0)] : q;
    return { ...to, els: [...rest, ...(ghost?.(t) ?? []), { k: 'ang', id, c: w.o, a0: w.a0, a1: w.a1, r: wedgeR(sizeW(w)), fill: 0.34, pen }, ...(v ? [txt(`${id}-t`, lerpP(q, e, k), v, { pen, size: 15, bold: true })] : [])] };
  };
}
const near = (a: number, b: number): number => b + 360 * Math.round((a - b) / 360);
/** 角が、まっすぐ動きながら回る道すじ（大きさも、なめらかに変わる） */
export const glide = (a: Wedge, b: Wedge): ((t: number) => Wedge) => {
  const m0 = midW(a),
    m1 = near(m0, midW(b));
  return (t) => {
    const s = (sizeW(a) + (sizeW(b) - sizeW(a)) * t) / 2,
      m = m0 + (m1 - m0) * t;
    return dirW(lerpP(a.o, b.o, t), m - s, m + s);
  };
};

export interface Say {
  label: string;
  goal: string;
  desc: string;
  quiz?: Quiz[];
  why?: Why | null;
  lines?: LineSpec[];
  tri?: string;
  arc?: ShowOpt['arc'];
  /** 新しく分かった角の色 */
  pen?: Pen;
}
interface Known {
  key: string;
  q?: Rat;
  pen: Pen;
  v?: string;
}
type Sh = { fig: Scene; tween?: (t: number) => Scene; ms?: number };

export class Chase {
  readonly b: Builder;
  readonly g: Geo;
  readonly xKey: string;
  readonly xId: string;
  last: Scene | null = null;
  private readonly nm = new Map<string, string>();
  readonly known = new Map<string, Known>();
  private readonly seen = new Set<string>();
  /** ひいた補助線。あとの図にも、ずっと残す */
  aux: LineSpec[] = [];

  constructor(b: Builder, g: Geo, x: string, names: Record<string, string> = {}) {
    this.b = b;
    this.g = g;
    this.xKey = x;
    this.xId = this.id(x);
    for (const [k, v] of Object.entries(names)) this.nm.set(this.id(k), v);
  }
  w(k: string): Wedge {
    return wOf(this.g, k);
  }
  id(k: string): string {
    const w = this.w(k),
      r = (x: number): number => ((Math.round(x) % 360) + 360) % 360;
    return `${k[1]}${r(w.a0)}_${r(w.a1)}`;
  }
  /** 角の名前（色なし） */
  t(k: string): string {
    const i = this.id(k);
    return i === this.xId ? '∠x' : (this.nm.get(i) ?? `∠${k.replace('!', '')}`);
  }
  pen(k: string): Pen {
    const i = this.id(k);
    return i === this.xId ? 'e' : (this.known.get(i)?.pen ?? 'k');
  }
  n(k: string): string {
    const p = this.pen(k);
    return p === 'k' ? this.t(k) : `#${p}{${this.t(k)}}`;
  }
  q(k: string): Rat {
    const r = this.known.get(this.id(k))?.q;
    if (!r) throw new Error(`まだ分かっていない角 ${k}`);
    return r;
  }
  v(k: string): string {
    return `#${this.pen(k)}{${dg(this.q(k))}}`;
  }
  set(k: string, q: Rat | undefined, pen: Pen, v?: string): void {
    this.known.set(this.id(k), { key: k, q, pen: this.id(k) === this.xId ? 'e' : pen, v });
  }
  drop(...ks: string[]): void {
    for (const k of ks) this.known.delete(this.id(k));
  }
  spec(on?: readonly string[], o: ShowOpt = {}): FigSpec {
    const ids = on?.map((k) => this.id(k));
    const angs: AngSpec[] = [];
    const wide = new Set((this.g.wide ?? []).map((k) => this.id(k)));
    const big = (i: string): { r?: number } => (wide.has(i) ? { r: 46 } : {});
    for (const [i, a] of this.known) angs.push({ ...big(i), ...(this.g.at?.[a.key] ? { at: { d: this.g.at[a.key] } } : {}), id: i, w: this.w(a.key), v: a.v ?? (a.q ? dg(a.q) : 'x'), pen: a.pen, ...(a.q && num(a.q) === 90 ? { right: true } : {}), ...(i === this.xId && a.q ? { bold: true } : {}), ...(ids ? (ids.includes(i) ? { hot: true } : { o: 0.35 }) : {}) });
    if (!this.known.has(this.xId)) angs.push({ ...big(this.xId), id: this.xId, w: this.w(this.xKey), v: 'x', pen: 'e', ...(ids && !ids.includes(this.xId) ? { o: 0.5 } : {}) });
    const al = [...this.known.values()].filter((k) => k.q && !k.v).map((k) => `${this.t(k.key).replace('∠', '角 ').replace(/"/g, '')} が ${num(k.q!)} 度`);
    const over = new Set((o.lines ?? []).map((l) => l.id));
    return specOf(this.g, [...angs, ...(o.more ?? [])], { ...o, lines: [...this.aux.filter((l) => !over.has(l.id)), ...(o.lines ?? [])], alt: o.alt ?? this.g.alt + (al.length ? `。${al.join('、')}` : '') });
  }
  show(on?: readonly string[], o: ShowOpt = {}, moves: readonly Move[] = [], ms: number = 1900): Sh {
    const s0 = this.last,
      s1 = angleScene(this.spec(on, o), s0);
    this.last = s1;
    return moves.length && s0 ? { fig: s1, tween: carry(s0, s1, moves), ms } : { fig: s1 };
  }
  /** 図の線を、目立たせたもの */
  hl(ids: string, pen: Pen = 'b', more: Partial<LineSpec> = {}): LineSpec[] {
    return ids.split(' ').map((i) => ({ ...(this.g.lines.find((l) => l.id === i) ?? this.aux.find((l) => l.id === i) ?? segOf(this.g.P, i)), pen, w: 4, ...more }));
  }
  /** 補助線をひく（このあとの図にも残る） */
  draw(ids: string): LineSpec[] {
    this.aux.push(...ids.split(' ').map((i) => segOf(this.g.P, i, { help: true })));
    return this.aux;
  }
  /** 同じ「なぜ？」は、2回出さない */
  once(k: string, w: () => Why): { why?: Why } {
    if (this.seen.has(k)) return {};
    this.seen.add(k);
    return { why: w() };
  }

  /* ---- 手 ---- */

  give(given: readonly (readonly [string, Rat])[], blank?: boolean): void {
    const ps: Pen[] = ['a', 'd', 'c'];
    given.forEach(([k, q], i) => this.set(k, q, ps[i], blank ? CIRC[i] : undefined));
  }
  start(given: readonly (readonly [string, Rat])[], desc: string, o: ShowOpt & { goal?: string; line?: Line | Line[] } = {}): void {
    this.give(given);
    this.b.start(o.line ?? eq('#e{∠x}', '"？"'), { label: '問題の図', goal: o.goal ?? '∠x の大きさを求める', desc, ...this.show(undefined, o) });
  }
  /** 図のどこを見るかだけを決める手 */
  look(line: Line | Line[], o: Say, on: readonly string[] = []): void {
    this.b.add(line, { label: o.label, goal: o.goal, desc: o.desc, quiz: o.quiz, ...(o.why ? { why: o.why } : {}), ...this.show(on, o) });
  }
  /** 新しく分かる角の色 */
  p(k: string, pen: Pen = 'c'): Pen {
    return this.id(k) === this.xId ? 'e' : pen;
  }
  private nk(k: string, pen?: Pen): string {
    return `#${this.p(k, pen)}{${this.t(k)}}`;
  }
  /** 円周角 K ＝ 中心角 C の半分。中心角の半分が、中心から円周の点まで飛んでいく */
  half(K: string, C: string, ab: string, o: Partial<Say> = {}): void {
    const q = this.q(C),
      r = half(q),
      p = this.p(K, o.pen),
      nK = this.nk(K, o.pen);
    this.b.group({
      label: o.label ?? '中心角の半分にする',
      goal: o.goal ?? '円周角の定理を使う',
      desc: o.desc ?? `**円周角は、同じ弧に対する中心角の半分**。中心角は ${M(this.v(C))}`,
      quiz:
        o.quiz ??
        choose(
          `${M(this.t(K))} を求める式は？`,
          M(`[1/2]×${dg(q)}`),
          ngv(r, [
            [`2×${dg(q)}`, twice(q), '2倍になるのは、中心角のほう。円周角は、中心角より小さいよ'],
            num(q) < 180 && [`180°-${dg(q)}`, rest(q), '一直線や、三角形の角の和の話ではないよ。弧でつながる2つの角の関係を思い出そう'],
            [`360°-${dg(q)}`, qsub(Q(360), q), 'それは、中心のまわりの残りの角だよ'],
            [dg(q), q, '中心にある角と、円周の上にある角は、同じ大きさではないよ'],
          ]),
        ),
    });
    const v = dg(r),
      key = this.id(K);
    this.set(K, r, o.pen ?? 'c', this.id(K) === this.xId ? 'x' : '●');
    const s = this.show([C, K], { arc: ab, lines: o.lines });
    const h = partW(this.w(C), 0, 0.5);
    this.b.step(eq(nK, `[1/2]${this.n(C)}`), { label: '定理の式を書く', desc: `$#b{${arcN(ab)}}$ に対する **中心角の半分** が、円周角`, ...s, tween: fly(s.fig, key, glide(h, this.w(K)), '', p), ms: 2100, ...(o.why ? { why: o.why } : {}) });
    this.b.step(eq(nK, `[1/2]×${this.v(C)}`), { label: '数を入れる', desc: `中心角 ${M(this.n(C))} は ${M(this.v(C))}`, ...this.show([C], { arc: ab, lines: o.lines }) });
    this.set(K, r, o.pen ?? 'c');
    this.b.step(eq(this.n(K), this.v(K)), { label: '計算する', desc: M(`[1/2]×${dg(q)}=${v}`), ...this.show([K], { arc: ab, lines: o.lines }) });
  }
  /** 中心角 C ＝ 円周角 K の2倍 */
  dbl(C: string, K: string, ab: string, o: Partial<Say> = {}): void {
    const q = this.q(K),
      r = twice(q),
      p = this.p(C, o.pen),
      nC = this.nk(C, o.pen);
    this.b.group({
      label: o.label ?? '円周角の2倍にする',
      goal: o.goal ?? '円周角の定理を、逆向きに使う',
      desc: o.desc ?? `円周角は、中心角の半分。だから **中心角は、円周角の2倍**`,
      quiz:
        o.quiz ??
        choose(
          `${M(this.t(C))} を求める式は？`,
          M(`2×${dg(q)}`),
          ngv(r, [
            [`[1/2]×${dg(q)}`, half(q), '半分になるのは、円周角のほう。中心角は、円周角より大きいよ'],
            [`180°-${dg(q)}`, rest(q), '同じ弧に対する2つの角の関係を思い出そう'],
            [dg(q), q, '中心にある角と、円周の上にある角は、同じ大きさではないよ'],
          ]),
        ),
    });
    const key = this.id(C),
      W = this.w(C),
      from = this.w(K);
    this.set(C, r, o.pen ?? 'c', this.id(C) === this.xId ? 'x' : '●');
    const s = this.show([C, K], { arc: ab, lines: o.lines });
    const g2 = glide(from, partW(W, 0.5, 1));
    this.b.step(eq(nC, `2${this.n(K)}`), {
      label: '2倍の式を書く',
      desc: `円周角を **2つ分** ならべると、$#b{${arcN(ab)}}$ に対する中心角になる`,
      ...s,
      tween: fly(s.fig, key, glide(from, partW(W, 0, 0.5)), '', p, (t) => {
        const w = g2(t);
        return [{ k: 'ang', id: `${key}~2`, c: w.o, a0: w.a0, a1: w.a1, r: wedgeR(sizeW(w)), fill: 0.34, pen: p }];
      }),
      ms: 2100,
      ...(o.why ? { why: o.why } : {}),
    });
    this.set(C, r, o.pen ?? 'c');
    this.b.step(eq(nC, `2×${this.v(K)}`), { label: '数を入れる', desc: `円周角 ${M(this.n(K))} は ${M(this.v(K))}` });
    this.b.step(eq(this.n(C), this.v(C)), { label: '計算する', desc: M(`2×${dg(q)}=${dg(r)}`), ...this.show([C], { arc: ab, lines: o.lines }) });
  }
  /** 同じ弧に対する円周角 K ＝ F。頂点が円の上をすべっていく間、角の大きさは変わらない */
  same(K: string, F: string, ab: string, o: Partial<Say> = {}): void {
    const q = this.q(F),
      P = this.g.P;
    this.set(K, q, this.pen(F));
    const s = this.show([F, K], { arc: ab, lines: o.lines });
    const [A, B] = [P[K[0]], P[K[2]]];
    const d0 = dirOf(this.g.O, P[F[1]]);
    const dA = ((dirOf(this.g.O, P[ab[0]]) - d0) % 360 + 360) % 360;
    /* 弧の両はしを通らないほうへ回る */
    let d1 = ((dirOf(this.g.O, P[K[1]]) - d0) % 360 + 360) % 360;
    if (d1 > dA) d1 -= 360;
    const at = (t: number): P2 => polar(this.g.O, this.g.R, d0 + d1 * t);
    const pen = this.pen(K);
    this.b.add(eq(this.n(K), `${this.n(F)}=${this.v(F)}`), {
      label: o.label ?? '同じ弧の円周角',
      goal: o.goal ?? '同じ弧に対する円周角をさがす',
      desc: o.desc ?? `どちらも $#b{${arcN(ab)}}$ に対する円周角。頂点が円の上のどこにあっても、**大きさは同じ**`,
      quiz: o.quiz,
      ...s,
      tween: fly(s.fig, this.id(K), (t) => wedge(A, at(t), B), dg(q), pen, (t) => [seg('gh1', at(t), A, { pen, w: 3 }), seg('gh2', at(t), B, { pen, w: 3 }), dotp('gh3', at(t), { pen, r: 4.5 })]),
      ms: 2600,
      ...(o.why ? { why: o.why } : {}),
    });
  }
  /** 直径だから 90° */
  right(K: string, dia: string, o: Partial<Say> = {}): void {
    this.set(K, Q(90), o.pen ?? 'c');
    this.b.add(eq(this.n(K), '90°'), {
      label: o.label ?? '直径から直角を見つける',
      goal: o.goal ?? '直径があるときの、いつもの手がかりを使う',
      desc: o.desc ?? `$${dia}$ は直径。**半円の弧に対する円周角は $90°$**`,
      quiz: o.quiz,
      ...this.show([K], { lines: [...(o.lines ?? []), ...this.hl(dia)], tri: o.tri, arc: o.arc }),
      ...(o.why ? { why: o.why } : {}),
    });
  }
  /** 等しい角（底角・対頂角・平行など）。moves で動き方を決める */
  copy(K: string, F: string, o: Say, move: Partial<Move>): void {
    this.set(K, this.q(F), this.pen(F));
    this.b.add(eq(this.n(K), `${this.n(F)}=${this.v(F)}`), { label: o.label, goal: o.goal, desc: o.desc, quiz: o.quiz, ...this.show([F, K], o, [{ id: this.id(K), from: this.id(F), ...move }]), ...(o.why ? { why: o.why } : {}) });
  }
  /** 二等辺三角形 T（頂角の頂点が先頭）の底角。F → K */
  base(T: string, K: string, F: string, o: Partial<Say> & { eqs: string }): void {
    const [a, x, y] = [...T].map((n) => this.g.P[n]);
    this.copy(
      K,
      F,
      {
        label: o.label ?? '底角は等しい',
        goal: o.goal ?? '半径でできる二等辺三角形を使う',
        desc: o.desc ?? `${M(o.eqs)}（円の半径）だから、$△${T}$ は二等辺三角形。2つの底角は等しい`,
        quiz: o.quiz,
        why: o.why,
        tri: T,
        lines: o.lines,
        arc: o.arc,
      },
      { fold: [a, mid(x, y)] },
    );
  }
  /** K ＝ 全体 − ps。from が無ければ 180° */
  minus(K: string, ps: readonly string[], o: Say & { from?: { ex: string; v: Rat; key?: string }; ng?: Parameters<typeof ngv>[1] }): void {
    const f = o.from ?? { ex: '180°', v: Q(180) },
      s = sumQ(...ps.map((k) => this.q(k))),
      r = qsub(f.v, s),
      nK = this.nk(K, o.pen);
    const two = ps.length > 1;
    const inner = (c: (k: string) => string): string => (two ? `(${ps.map(c).join('+')})` : c(ps[0]));
    const ok = `${dg(f.v)}-${inner((k) => dg(this.q(k)))}`;
    this.b.group({
      label: o.label,
      goal: o.goal,
      desc: o.desc,
      quiz:
        o.quiz ??
        choose(
          `${M(this.t(K))} を求める式は？`,
          M(ok),
          ngv(r, [
            ...(o.ng ?? []),
            two && [`${dg(f.v)}-${dg(this.q(ps[0]))}`, qsub(f.v, this.q(ps[0])), `${M(dg(this.q(ps[1])))} も、わすれずにひこう`],
            [inner((k) => dg(this.q(k))).replace(/[()]/g, ''), s, `それは、分かっている角の${two ? '和' : '大きさ'}。${M(this.t(K))} は、${M(dg(f.v))} からの残りだよ`],
            num(f.v) === 180 && num(s) < 90 && [`90°-${dg(s)}`, qsub(Q(90), s), '合わせて何度になる角どうしかな？ 図で確かめよう'],
            num(f.v) !== 180 && num(s) < 180 && [`180°-${dg(s)}`, rest(s), `${M('180°')} ではなく、合わせて ${M(dg(f.v))} になる角どうしだよ`],
          ]),
        ),
    });
    this.b.step(eq(nK, `${f.ex}-${inner((k) => this.v(k))}`), { label: '式にする', desc: o.desc, ...this.show([...ps, ...(f.key ? [f.key] : []), K], o), ...(o.why ? { why: o.why } : {}) });
    if (two) this.b.step(eq(nK, `${f.ex}-${dg(s)}`), { label: 'かっこの中をたす', desc: M(`${ps.map((k) => dg(this.q(k))).join('+')}=${dg(s)}`), ...this.show([...ps], o) });
    this.set(K, r, o.pen ?? 'c');
    this.b.step(eq(this.n(K), this.v(K)), { label: '計算する', desc: M(`${dg(f.v)}-${dg(s)}=${dg(r)}`), ...this.show([K], { ...o, lines: undefined }) });
  }
  /** K ＝ p ＋ q（外角・となりの角の和） */
  plus(K: string, p: string, q: string, o: Say & { ng?: Parameters<typeof ngv>[1] }): void {
    const [a, c] = [this.q(p), this.q(q)],
      r = qadd(a, c),
      nK = this.nk(K, o.pen);
    this.b.group({
      label: o.label,
      goal: o.goal,
      desc: o.desc,
      quiz:
        o.quiz ??
        choose(
          `${M(this.t(K))} を求める式は？`,
          M(`${dg(a)}+${dg(c)}`),
          ngv(r, [
            ...(o.ng ?? []),
            [`180°-(${dg(a)}+${dg(c)})`, rest(r), 'それは、三角形の残りの内角だよ。求めるのは、どの角かな？'],
            num(a) !== num(c) && [num(a) > num(c) ? `${dg(a)}-${dg(c)}` : `${dg(c)}-${dg(a)}`, Q(Math.abs(num(a) - num(c)) * 10, 10), '2つの角を、合わせた大きさになるよ'],
            [dg(a), a, `${M(dg(c))} のほうも、わすれずに`],
          ]),
        ),
    });
    this.b.step(eq(nK, `${this.v(p)}+${this.v(q)}`), { label: '式にする', desc: o.desc, ...this.show([p, q, K], o), ...(o.why ? { why: o.why } : {}) });
    this.set(K, r, o.pen ?? 'c');
    this.b.step(eq(this.n(K), this.v(K)), { label: '計算する', desc: M(`${dg(a)}+${dg(c)}=${dg(r)}`), ...this.show([K], { arc: o.arc }) });
  }
  /** 頂角 → 底角（180° − 頂角）÷ 2 */
  bases(T: string, K: string, o: Partial<Say> & { eqs: string }): void {
    const [a, x, y] = [...T],
      A = x + a + y,
      q = this.q(A),
      two = rest(q),
      r = half(two),
      nK = this.nk(K, o.pen);
    const other = K[1] === x ? a + y + x : a + x + y;
    this.b.group({
      label: o.label ?? '底角を求める',
      goal: o.goal ?? '180° から頂角をひいて、2等分する',
      desc: o.desc ?? `${M(o.eqs)}（円の半径）だから、$△${T}$ は二等辺三角形。残りの ${M(dg(two))} を、2つの底角で同じ大きさに分ける`,
      quiz:
        o.quiz ??
        choose(
          `${M(this.t(K))} を求める式は？`,
          M(`(180°-${dg(q)})÷2`),
          ngv(r, [
            [`180°-${dg(q)}`, two, 'それは、底角 **2つ分** の大きさだよ'],
            [`${dg(q)}÷2`, half(q), 'いま見ている三角形の、内角の和から考えよう'],
            [`180°-${dg(q)}×2`, rest(q, q), `${M(dg(q))} は頂角だから、1つだけ。2つあるのは底角のほうだよ`],
          ]),
        ),
    });
    const dot = this.id(K) === this.xId ? 'x' : '●';
    this.set(K, undefined, o.pen ?? 'c', dot);
    const had = this.known.get(this.id(other));
    if (this.id(other) !== this.xId) this.known.set(this.id(other), { key: other, pen: this.p(K, o.pen), v: dot });
    this.b.step(eq(nK, `(180°-${this.v(A)})÷2`), { label: '式にする', desc: `内角の和 $180°$ から頂角 ${M(this.v(A))} をひくと、底角2つ分。その半分`, ...this.show([A, K, other], { tri: T, lines: o.lines }), ...(o.why ? { why: o.why } : {}) });
    this.b.step(eq(nK, `${dg(two)}÷2`), { label: 'かっこの中を計算', desc: M(`180°-${dg(q)}=${dg(two)}`), ...this.show([K, other], { tri: T, lines: o.lines }) });
    this.set(K, r, o.pen ?? 'c');
    if (had) this.known.set(this.id(other), had);
    else this.drop(other);
    this.b.step(eq(this.n(K), this.v(K)), { label: '2等分する', desc: M(`${dg(two)}÷2=${dg(r)}`), ...this.show([K], { tri: T }) });
  }
  /** 底角 F → 頂角 */
  apex(T: string, F: string, o: Partial<Say> = {}): void {
    const [a, x, y] = [...T],
      K = x + a + y,
      q = this.q(F),
      s = twice(q),
      r = rest(s),
      nK = this.nk(K, o.pen),
      v = this.v(F),
      other = F[1] === x ? a + y + x : a + x + y;
    this.b.group({
      label: o.label ?? '頂角を求める',
      goal: o.goal ?? '180° から、底角2つ分をひく',
      desc: o.desc ?? `$O${x}=O${y}$（円の半径）だから、$△${T}$ の底角はどちらも ${M(v)}`,
      quiz:
        o.quiz ??
        choose(
          `${M(this.t(K))} を求める式は？`,
          M(`180°-${dg(q)}×2`),
          ngv(r, [
            [`180°-${dg(q)}`, rest(q), '底角は、もう1つあるよ。それもひこう'],
            [`(180°-${dg(q)})÷2`, half(rest(q)), `${M(dg(q))} は底角。2つともひくと、頂角が残るよ`],
            [`${dg(q)}×2`, s, 'それは、底角2つ分。頂角は、$180°$ からの残りだよ'],
          ]),
        ),
    });
    this.set(other, q, this.pen(F));
    this.b.step(eq(nK, `180°-${v}×2`), { label: '式にする', desc: `内角の和 $180°$ から、底角 ${M(v)} を2つ分ひく`, ...this.show([F, other, K], { tri: T, lines: o.lines }, [{ id: this.id(other), from: this.id(F), fold: [this.g.P[a], mid(this.g.P[x], this.g.P[y])] }]), ...(o.why ? { why: o.why } : {}) });
    this.b.step(eq(nK, `180°-${dg(s)}`), { label: 'かけ算をする', desc: `${M(`${dg(q)}×2=${dg(s)}`)}。底角2つ分` });
    this.drop(other);
    this.set(K, r, o.pen ?? 'c');
    this.b.step(eq(this.n(K), this.v(K)), { label: '計算する', desc: M(`180°-${dg(s)}=${dg(r)}`), ...this.show([K], { tri: T }) });
  }
}

/** 角だけの問題を、短く書くための形 */
export interface AngJob {
  g: Geo;
  x: string;
  given: (readonly [string, Rat])[];
  names?: Record<string, string>;
  arc?: ShowOpt['arc'];
}
/** 問題の図 */
export function askFig(j: AngJob, b: Builder, blank?: boolean): Scene {
  const c = new Chase(b, j.g, j.x, j.names);
  c.give(j.given, blank);
  return c.show(undefined, { arc: j.arc }).fig;
}
export { angleScene, carry, dirOf, dirW, fitR, lerpP, mid, midW, ngd, ngv, partW, polar, say, sizeW, wedge, wedgeR };
export { arc, circ, dotp, poly, seg, txt };
export type { AngSpec, El, FigSpec, LineSpec, Move, NameSpec, P2, Scene, Wedge };
