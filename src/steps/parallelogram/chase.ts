/* 角を順に求めていく道具（Chase）。図（点の場所）と、使うきまりの順を書けば、式・図の動き・問い・「なぜ？」がそろって出る。
 * 角は 'ABC'（まん中が頂点）で書く。∠ABC と ∠ABD で C と D が同じ向きなら、同じ角とみなす。 */
import { Q, qadd, qsub, type Rat } from '../../core/rational.ts';
import { angleScene, carry, foldP, wedge, type AngSpec, type FigSpec, type LineSpec, type Move, type NameSpec, type Wedge } from '../../figure/anglefig.ts';
import { mid, type P2 } from '../../figure/geom.ts';
import { poly, type El, type Scene } from '../../figure/scene.ts';
import { choose, why, type Builder, type Ng } from '../../kit/build.ts';
import { eq, say, type Line } from '../../kit/line.ts';
import type { Quiz, Why } from '../../kit/theme.ts';
import type { Pen } from '../../math/m.ts';
import { M, dg, half, ngd, ngv, num, rest, sumQ, twice } from './base.ts';

export interface Geo {
  h: number;
  P: Record<string, P2>;
  lines: LineSpec[];
  names: NameSpec[];
  alt: string;
  back?: El[];
}
export interface StepText {
  label?: string;
  goal?: string;
  desc?: string;
  quiz?: Quiz[];
  why?: Why | null;
  pen?: Pen;
  /** いっしょに強調する辺（id）や、足す線 */
  lines?: LineSpec[];
  tri?: string;
  /** 問いのまちがい（値つきの式） */
  ng?: readonly (false | readonly [string, Rat, string])[];
}
interface Known {
  key: string;
  q?: Rat;
  pen: Pen;
  v?: string;
}
type ShowOpt = { tri?: string; more?: AngSpec[]; lines?: LineSpec[]; alt?: string };

export class Chase {
  readonly b: Builder;
  readonly g: Geo;
  readonly xKey: string;
  readonly xId: string;
  last: Scene | null = null;
  private readonly nm = new Map<string, string>();
  private readonly known = new Map<string, Known>();
  private readonly seen = new Set<string>();

  constructor(b: Builder, g: Geo, x: string, names: Record<string, string> = {}) {
    this.b = b;
    this.g = g;
    this.xKey = x;
    this.xId = this.id(x);
    for (const [k, v] of Object.entries(names)) this.nm.set(this.id(k), v);
  }
  w(k: string): Wedge {
    const [a, o, c] = [...k].map((n) => this.g.P[n]);
    return wedge(a, o, c);
  }
  id(k: string): string {
    const w = this.w(k),
      r = (x: number): number => ((Math.round(x) % 360) + 360) % 360;
    return `${k[1]}${r(w.a0)}_${r(w.a1)}`;
  }
  /** 角の名前（色なし） */
  t(k: string): string {
    const i = this.id(k);
    return i === this.xId ? '∠x' : (this.nm.get(i) ?? `∠${k}`);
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
    for (const [i, a] of this.known) angs.push({ id: i, w: this.w(a.key), v: a.v ?? (a.q ? dg(a.q) : 'x'), pen: a.pen, ...(i === this.xId && a.q ? { bold: true } : {}), ...(ids ? (ids.includes(i) ? { hot: true } : { o: 0.35 }) : {}) });
    if (!this.known.has(this.xId)) angs.push({ id: this.xId, w: this.w(this.xKey), v: 'x', pen: 'e', ...(ids && !ids.includes(this.xId) ? { o: 0.45 } : {}) });
    const T = o.tri ? [...o.tri].map((n) => this.g.P[n]) : null;
    const over = new Set((o.lines ?? []).map((l) => l.id));
    const al = [...this.known.values()].filter((k) => k.q).map((k) => `${this.t(k.key).replace('∠', '角 ')} が ${num(k.q!)} 度`);
    return {
      h: this.g.h,
      lines: [...this.g.lines.filter((l) => !over.has(l.id)), ...(o.lines ?? [])],
      names: this.g.names,
      angs: [...angs, ...(o.more ?? [])],
      back: [...(this.g.back ?? []), ...(T ? [poly('tri', T, { pen: 'b', fill: 0.14, line: false, enter: 'fade' })] : [])],
      alt: o.alt ?? this.g.alt + (al.length ? `。${al.join('、')}` : ''),
    };
  }
  show(on?: readonly string[], o: ShowOpt = {}, moves: readonly Move[] = [], ms: number = 1900): { fig: Scene; tween?: (t: number) => Scene; ms?: number } {
    const s0 = this.last,
      s1 = angleScene(this.spec(on, o), s0);
    this.last = s1;
    return moves.length && s0 ? { fig: s1, tween: carry(s0, s1, moves), ms } : { fig: s1 };
  }
  /** 図の線を、目立たせたもの（g.lines の id で） */
  hl(ids: readonly string[], pen: Pen = 'b', more: Partial<LineSpec> = {}): LineSpec[] {
    return ids.map((i) => ({ ...this.g.lines.find((l) => l.id === i)!, pen, w: 4, ...more }));
  }
  /** 同じ「なぜ？」は、2回出さない */
  once(k: string, w: () => Why, again?: () => Why): { why?: Why } {
    const r = this.seen.has(k) ? (again && !this.seen.has(`${k}2`) ? (this.seen.add(`${k}2`), again()) : null) : w();
    this.seen.add(k);
    return r ? { why: r } : {};
  }

  /* ---- 手 ---- */

  start(given: Record<string, Rat>, desc: string, o: { line?: Line | Line[]; lines?: LineSpec[]; label?: string; goal?: string } = {}): void {
    const ps: Pen[] = ['a', 'd'];
    Object.entries(given).forEach(([k, q], i) => this.set(k, q, ps[i]));
    this.b.start(o.line ?? eq('#e{∠x}', '"？"'), { label: o.label ?? '問題の図', goal: o.goal ?? '∠x の大きさを求める', desc, ...this.show(undefined, { lines: o.lines }) });
  }
  /** 図のどこを見るかだけを決める手 */
  look(line: Line | Line[], o: StepText & { label: string; goal: string; desc: string }, on: readonly string[] = [], moves: readonly Move[] = []): void {
    this.b.add(line, { label: o.label, goal: o.goal, desc: o.desc, quiz: o.quiz, ...(o.why ? { why: o.why } : {}), ...this.show(on, { tri: o.tri, lines: o.lines }, moves) });
  }
  /** K は F と等しい。写しが、about のまわりに半回転する・すべる・折り返る */
  copy(K: string, F: string, o: StepText & { label: string; goal: string; desc: string }, move: Partial<Move>): void {
    const q = this.q(F);
    this.set(K, q, this.pen(F));
    this.b.add(eq(this.n(K), `${this.n(F)}=${this.v(F)}`), {
      label: o.label,
      goal: o.goal,
      desc: o.desc,
      quiz: o.quiz,
      ...this.show([F, K], { tri: o.tri, lines: o.lines }, [{ id: this.id(K), from: this.id(F), ...move }]),
      ...(o.why ? { why: o.why } : {}),
    });
  }
  /** K ＝ 全体 − ps。from が無ければ 180° */
  minus(K: string, ps: readonly string[], o: StepText & { label: string; goal: string; desc: string; from?: { ex: string; v: Rat; key?: string } }): void {
    const f = o.from ?? { ex: '180°', v: Q(180) },
      s = sumQ(...ps.map((k) => this.q(k))),
      r = qsub(f.v, s),
      isX = this.id(K) === this.xId,
      p: Pen = isX ? 'e' : (o.pen ?? 'c');
    const ex = `${f.ex}-${ps.length > 1 ? `(${ps.map((k) => this.v(k)).join('+')})` : this.v(ps[0])}`,
      ok = `${dg(f.v)}-${ps.length > 1 ? `(${ps.map((k) => dg(this.q(k))).join('+')})` : dg(s)}`;
    const nK = `#${p}{${this.t(K)}}`;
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
            [dg(s), s, `それは、分かっている角の大きさ。${M(this.t(K))} は、${M(dg(f.v))} からの残りだよ`],
            ps.length > 1 && [`${dg(f.v)}-${dg(this.q(ps[0]))}`, qsub(f.v, this.q(ps[0])), `${M(dg(this.q(ps[1])))} も、ひくのをわすれずに`],
            [`(${dg(f.v)}-${dg(s)})÷2`, half(r), '残りの角は1つだけ。2でわる必要はあるかな？'],
            num(f.v) === 180 && num(s) < 90 && [`90°-${dg(s)}`, qsub(Q(90), s), '合わせて何度になる角どうしかな？ 直角とはかぎらないよ'],
          ]),
        ),
    });
    this.b.step(eq(nK, ex), { label: '式にする', desc: o.desc, ...this.show([...ps, ...(f.key ? [f.key] : []), K], { tri: o.tri, lines: o.lines }), ...(o.why ? { why: o.why } : {}) });
    if (ps.length > 1) this.b.step(eq(nK, `${f.ex}-${dg(s)}`), { label: 'かっこの中をたす', desc: M(`${ps.map((k) => dg(this.q(k))).join('+')}=${dg(s)}`) });
    this.set(K, r, p);
    if (f.key) this.drop(f.key);
    this.b.step(eq(this.n(K), this.v(K)), { label: '計算する', desc: M(`${dg(f.v)}-${dg(s)}=${dg(r)}`), ...this.show([K], { tri: o.tri }) });
  }
  /** K ＝ p ＋ q（外角・となりの角の和） */
  plus(K: string, p: string, q: string, o: StepText & { label: string; goal: string; desc: string }, moves?: { more: AngSpec[]; moves: Move[] }): void {
    const r = qadd(this.q(p), this.q(q)),
      pn: Pen = this.id(K) === this.xId ? 'e' : (o.pen ?? 'c'),
      nK = `#${pn}{${this.t(K)}}`;
    this.b.group({ label: o.label, goal: o.goal, desc: o.desc, quiz: o.quiz });
    const same = this.id(p) === this.id(q);
    this.b.step(eq(nK, `${this.v(p)}+${this.v(q)}`), { label: '式にする', desc: o.desc, ...this.show(same ? [p, K] : [p, q, K], { tri: o.tri, lines: o.lines, more: moves?.more }, moves?.moves), ...(o.why ? { why: o.why } : {}) });
    this.set(K, r, pn);
    this.b.step(eq(this.n(K), this.v(K)), { label: '計算する', desc: M(`${dg(this.q(p))}+${dg(this.q(q))}=${dg(r)}`), ...this.show([K]) });
  }
  /** 底角は等しい。T は頂角の頂点が先頭 */
  base(T: string, K: string, F: string, o: StepText & { eqs: string; lines: LineSpec[] }): void {
    const [a, x, y] = [...T],
      ax: [P2, P2] = [this.g.P[a], mid(this.g.P[x], this.g.P[y])];
    this.copy(
      K,
      F,
      {
        label: o.label ?? '底角は等しい',
        goal: o.goal ?? '二等辺三角形の、もう1つの底角を出す',
        desc: o.desc ?? `${M(o.eqs)} だから、$△${T}$ は二等辺三角形。2つの底角は等しい`,
        quiz:
          o.quiz ??
          choose(`${M(o.eqs)} から、${M(this.t(F))} と等しいと言える角は？`, M(this.t(K)), [
            [M(this.t(x + a + y)), 'それは、等しい2つの辺にはさまれた角（頂角）。等しいのは、底角どうしだよ'],
            ['どの角とも等しくない', '等しい辺が2つある三角形をさがそう。その三角形の底角は？'],
          ]),
        why: this.once('base', () => whyBase(num(rest(twice(this.q(F)))), [a, x, y], dg(this.q(F)))).why,
        lines: o.lines,
        tri: T,
      },
      { fold: ax },
    );
  }
  /** 頂角 → 底角（180° − 頂角）÷ 2 */
  bases(T: string, K: string, o: StepText & { eqs: string; lines: LineSpec[] }): void {
    const [a, x, y] = [...T],
      A = x + a + y,
      q = this.q(A),
      two = rest(q),
      r = half(two),
      p: Pen = this.id(K) === this.xId ? 'e' : (o.pen ?? 'c'),
      nK = `#${p}{${this.t(K)}}`;
    const other = K[1] === x ? a + y + x : a + x + y;
    this.b.group({
      label: '底角を求める',
      goal: '180° から頂角をひいて、2等分する',
      desc: o.desc ?? `${M(o.eqs)} だから、$△${T}$ は二等辺三角形。残りの ${M(dg(two))} を、2つの底角で同じ大きさに分ける`,
      quiz:
        o.quiz ??
        choose(
          `${M(this.t(K))} を求める式は？`,
          M(`(180°-${dg(q)})÷2`),
          ngv(r, [
            [`180°-${dg(q)}`, two, 'それは、底角 **2つ分** の大きさだよ'],
            [`180°-${dg(q)}×2`, rest(q, q), `${M(dg(q))} は頂角だから、1つだけ。2つあるのは底角のほうだよ`],
            [`${dg(q)}÷2`, half(q), '頂角を半分にしても、底角にはならないよ。三角形の内角の和から考えよう'],
          ]),
        ),
    });
    this.set(K, undefined, p, this.id(K) === this.xId ? 'x' : '●');
    if (this.id(other) !== this.xId) this.known.set(this.id(other), { key: other, pen: p, v: this.id(K) === this.xId ? 'x' : '●' });
    this.b.step(eq(nK, `(180°-${this.v(A)})÷2`), { label: '式にする', desc: `内角の和 $180°$ から頂角 ${M(this.v(A))} をひくと、底角2つ分。その半分が ${M(nK)}`, ...this.show([A, K, other], { tri: T, lines: o.lines }), ...this.once('base', () => whyBase(num(q), [a, x, y], '●')) });
    this.b.step(eq(nK, `${dg(two)}÷2`), { label: 'かっこの中を計算', desc: M(`180°-${dg(q)}=${dg(two)}`) });
    this.set(K, r, p);
    this.drop(other);
    this.b.step(eq(this.n(K), this.v(K)), { label: '2等分する', desc: `${M(`${dg(two)}÷2=${dg(r)}`)}。3つたすと、${M(`${dg(q)}+${dg(r)}+${dg(r)}=180°`)}`, ...this.show([K], { tri: T }) });
  }
  /** 底角 → 頂角 */
  apex(T: string, F: string, o: StepText = {}): void {
    const [a, x, y] = [...T],
      K = x + a + y,
      q = this.q(F),
      s = twice(q),
      r = rest(s),
      p: Pen = this.id(K) === this.xId ? 'e' : (o.pen ?? 'd'),
      nK = `#${p}{${this.t(K)}}`,
      v = this.v(F);
    this.b.group({
      label: o.label ?? '頂角を求める',
      goal: '180° から、底角2つ分をひく',
      desc: `$△${T}$ の底角は、どちらも ${M(v)}。$180°$ から2つともひくと、頂角が残る`,
      quiz: choose(
        `${M(this.t(K))} を求める式は？`,
        M(`180°-${dg(q)}×2`),
        ngv(r, [
          [`(180°-${dg(q)})÷2`, half(rest(q)), `${M(dg(q))} は底角。底角は2つあるから、2つともひこう`],
          [`180°-${dg(q)}`, rest(q), '底角は、もう1つあるよ。それもひこう'],
          [dg(q), q, '等しいのは、底角どうし。頂角は、底角と等しいとはかぎらないよ'],
        ]),
      ),
    });
    this.b.step(eq(nK, `180°-${v}×2`), { label: '式にする', desc: `内角の和 $180°$ から、底角 ${M(v)} を2つ分ひく`, ...this.show([a + x + y, a + y + x, K], { tri: T }), ...this.once('apex', () => why('なぜ、2つ分をひくの？', `二等辺三角形の底角は **2つとも** ${M(v)}。頂角は1つだけ。`, [{ lines: [eq(`"頂角"+${v}+${v}`, '180°'), eq('"頂角"', `180°-${dg(s)}`)], note: '3つの内角をたすと $180°$' }], '2でわるのは、底角を求めるとき。いま求めるのは頂角。')) });
    this.b.step(eq(nK, `180°-${dg(s)}`), { label: 'かけ算をする', desc: `${M(`${dg(q)}×2=${dg(s)}`)}。底角2つ分` });
    this.set(K, r, p);
    this.b.step(eq(this.n(K), this.v(K)), { label: '頂角が分かった', desc: M(`180°-${dg(s)}=${dg(r)}`), ...this.show([K], { tri: T }) });
  }
  /** 角の二等分線：全体 W の半分が K */
  halfOf(K: string, W: string, o: StepText & { label: string; goal: string; desc: string }): void {
    const q = this.q(W),
      r = half(q),
      p: Pen = this.id(K) === this.xId ? 'e' : (o.pen ?? 'd'),
      nK = `#${p}{${this.t(K)}}`;
    const mv = this.v(W);
    this.b.group({
      label: o.label,
      goal: o.goal,
      desc: o.desc,
      quiz: o.quiz ?? choose(`${M(this.t(K))} の大きさは？`, M(dg(r)), ngd(r, [[q, '二等分線で、2つに分かれているよ'], [half(rest(q)), 'どの角を2等分したのかを、図でたしかめよう'], [rest(q), 'となり合う角ではなく、二等分した角を求めよう']])),
    });
    const s1 = this.show([W, K]);
    this.b.step(eq(nK, `${mv}÷2`), { label: '式にする', desc: o.desc, ...s1, ...(o.why ? { why: o.why } : {}) });
    this.drop(W);
    this.set(K, r, p);
    this.b.step(eq(this.n(K), this.v(K)), { label: '計算する', desc: M(`${dg(q)}÷2=${dg(r)}`), ...this.show([K]) });
  }
  has(k: string): boolean {
    return !!this.known.get(this.id(k))?.q;
  }
}

/** 二等辺三角形を、まん中の線で折る図 */
function foldFrames(apex: number, nm: readonly [string, string, string], v: string): Scene[] {
  /* 書いてある角と同じ形にする。とても細いときと、平たいときだけ、見やすい形にとどめる */
  const t = Math.min(126, Math.max(26, apex)),
    k0 = Math.tan((t * Math.PI) / 360),
    H = Math.min(112, 134 / k0),
    w = H * k0;
  const D: P2 = [171, 30],
    A: P2 = [171, 30 + H],
    B: P2 = [171 - w, 30],
    C: P2 = [171 + w, 30];
  return [0, 0.5, 1].map((k): Scene => {
    const B2 = foldP(B, A, D, k);
    return angleScene({
      h: 172,
      back: [poly('l', [A, B2, D], { pen: 'b', fill: 0.22, line: false }), poly('r', [A, D, C], { pen: 'g', fill: 0.08, line: false })],
      lines: [{ id: 'ac', a: A, b: C, tick: 1 }, { id: 'dc', a: D, b: C }, { id: 'ab', a: A, b: B2, ...(k ? {} : { tick: 1 }) }, { id: 'db', a: D, b: B2 }, { id: 'ad', a: A, b: D, help: true }],
      angs: [...(k === 0.5 ? [] : [{ id: 'b', w: wedge(A, B2, D), ...(k ? {} : { v }), pen: 'a' } as AngSpec]), { id: 'c', w: wedge(A, C, D), v, pen: 'a' }],
      names: [{ p: A, v: nm[0], from: D }, ...(k ? [] : [{ p: B, v: nm[1], from: C }]), { p: C, v: k === 1 ? `${nm[2]}"（"${nm[1]}"）"` : nm[2], from: B }],
      alt: ['二等辺三角形と、頂角を2等分する線', '左の半分を、折り返しているところ', '左の半分が、右の半分にぴったり重なった'][k * 2],
    });
  });
}
const whyBase = (apex: number, nm: readonly [string, string, string], v: string): Why =>
  why('なぜ、2つの底角は等しいの？', '頂角を2等分する線で折ると、**左右がぴったり重なる** から。', [{ play: foldFrames(apex, nm, v), note: `$${nm[0]}${nm[1]}=${nm[0]}${nm[2]}$ だから、点 $${nm[1]}$ は点 $${nm[2]}$ に重なる` }], '底角は、**等しい2つの辺の向かいにある角**。平行四辺形の辺ではなく、三角形の辺を見よう。');

export { eq, say };
export type { Ng };
