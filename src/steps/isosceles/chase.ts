/* 角を順に求めていく道具（Chase）。
 *
 * 二等辺三角形の角の問題は、どれも「底角は等しい」「180° からひく」「外角は2つの内角の和」のくり返し。
 * 図（点の場所）と、使うきまりの順だけを書けば、式・図の動き・問い・「なぜ？」がそろって出る。
 *   const c = new Chase(b, 図, { x: 'BAC', names: { ABC: '∠B' } });
 *   c.start({ ABC: 角の大きさ }, …);  c.base('ABC', 'B', 'C');  c.apex('ABC', 'C');
 * 角は 'ABC'（まん中が頂点）で書く。三角形は「頂角の頂点」を先頭に 'ABC' と書く。 */
import { Q, qsub, type Rat } from '../../core/rational.ts';
import { FIG_W, angleScene, carry, foldP, slideW, turnW, wedge, type AngSpec, type FigSpec, type LineSpec, type Move, type NameSpec, type Wedge } from '../../figure/anglefig.ts';
import { dist, mid, type P2 } from '../../figure/geom.ts';
import { poly, seg, sideTxt, type El, type Scene } from '../../figure/scene.ts';
import { choose, why, type Builder } from '../../kit/build.ts';
import { eq, say, type Line } from '../../kit/line.ts';
import { names } from '../../kit/proof.ts';
import type { Quiz, Why } from '../../kit/theme.ts';
import type { Pen } from '../../math/m.ts';
import { M, dg, half, ngd, ngv, num, rest, sumQ, twice, type Ng } from './base.ts';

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
  /** 式の行を差しかえる */
  line?: Line;
  /** いっしょに、はっきり見せておく角 */
  also?: string[];
}
interface Known {
  key: string;
  q?: Rat;
  pen: Pen;
  /** 図に出す文字（省くと、大きさ） */
  v?: string;
}

/** 三角形 T（頂角の頂点が先頭）の、折り目：頂角の頂点と、底辺のまん中 */
const axisOf = (g: Geo, T: string): [P2, P2] => {
  const [a, x, y] = names(T).map((n) => g.P[n]);
  return [a, mid(x, y)];
};

/** 二等辺三角形を、まん中の線で折る図（3枚）。左の半分が、右の半分にぴったり重なる */
export function foldFrames(apex: number, nm: readonly [string, string, string], base: string, pen: Pen = 'a'): Scene[] {
  /* 頂角が大きすぎる・小さすぎると見にくいので、見やすい形にとどめる */
  const t = Math.min(126, Math.max(26, apex)),
    k0 = Math.tan((t * Math.PI) / 360),
    H = Math.min(118, 134 / k0),
    w = H * k0,
    c = FIG_W / 2,
    y0 = 28;
  const A: P2 = [c, y0 + H],
    B: P2 = [c - w, y0],
    C: P2 = [c + w, y0],
    D: P2 = [c, y0];
  return [0, 0.5, 1].map((k): Scene => {
    const B2 = foldP(B, A, D, k);
    const wB = k === 0.5 ? null : wedge(A, B2, D),
      wC = wedge(A, C, D);
    return angleScene({
      h: 172,
      back: [poly('l', [A, B2, D], { pen: 'b', fill: 0.22, line: false }), poly('r', [A, D, C], { pen: 'g', fill: 0.08, line: false })],
      lines: [
        { id: 'ac', a: A, b: C, tick: 1 },
        { id: 'dc', a: D, b: C },
        { id: 'ab', a: A, b: B2, ...(k === 0 ? { tick: 1 } : {}) },
        { id: 'db', a: D, b: B2 },
        { id: 'ad', a: A, b: D, help: true },
      ],
      angs: [...(wB ? [{ id: 'b', w: wB, ...(k === 0 ? { v: base } : {}), pen } as AngSpec] : []), { id: 'c', w: wC, v: base, pen }],
      names: [
        { p: A, v: nm[0], from: D },
        ...(k === 0 ? [{ p: B, v: nm[1], from: C }] : []),
        { p: C, v: k === 1 ? `${nm[2]}"（"${nm[1]}"）"` : nm[2], from: B },
      ],
      alt: ['二等辺三角形の、頂角を2等分する線', '左の半分を、折り返しているところ', '左の半分が、右の半分にぴったり重なった'][k * 2],
    });
  });
}

/** 「なぜ、底角は等しいの？」 */
export const whyBase = (apex: number, nm: readonly [string, string, string], b: string): Why =>
  why(
    'なぜ、2つの底角は等しいの？',
    '頂角を2等分する線で折ると、**左右がぴったり重なる** から。',
    [
      { play: foldFrames(apex, nm, b), note: `$${nm[0]}${nm[1]}=${nm[0]}${nm[2]}$ だから、点 $${nm[1]}$ は点 $${nm[2]}$ に重なる。底角も重なる` },
      { text: '左右の三角形は、**2組の辺とその間の角**がそれぞれ等しいので合同。だから、いつでも底角は等しい。' },
    ],
    '底角は、**等しい2つの辺の向かいにある角**。「図の下にある角」ではない。',
  );

/** 外角のわけ：2つの内角が、外角の中に入る */
const whyExt = (p: string, q: string, s0: Scene, s1: Scene): Why =>
  why('なぜ、外角は2つの内角の和なの？', `三角形の内角の和も、一直線の角も $180°$。どちらも「となりの内角」をひいた残りだから、等しい。`, [{ play: [s0, s1], note: `${M(p)} と ${M(q)} が、すきまなく外角に入る` }], '外角の**すぐとなり**の内角は、使わない。はなれている2つをたす。');

export class Chase {
  readonly b: Builder;
  g: Geo;
  readonly xId: string;
  private readonly nm: Record<string, string>;
  private known = new Map<string, Known>();
  private last: Scene | null = null;
  private seen = new Set<string>();

  constructor(b: Builder, g: Geo, o: { x: string; names?: Record<string, string> }) {
    this.b = b;
    this.g = g;
    this.xId = this.id(o.x);
    this.nm = {};
    for (const [k, v] of Object.entries(o.names ?? {})) this.nm[this.id(k)] = v;
  }
  /* ---- 角の名前と図 ---- */
  w(k: string): Wedge {
    const [a, o, c] = names(k).map((n) => this.g.P[n]);
    return wedge(a, o, c);
  }
  /** 同じ角（∠ABC と ∠ABD で、C と D が同じ向き）には、同じ id をつける */
  id(k: string): string {
    const w = this.w(k);
    const r = (x: number): number => ((Math.round(x) % 360) + 360) % 360;
    return `${names(k)[1]}${r(w.a0)}_${r(w.a1)}`;
  }
  /** 角の名前（色なし） */
  t(k: string): string {
    const i = this.id(k);
    return i === this.xId ? '∠x' : (this.nm[i] ?? `∠${k}`);
  }
  pen(k: string): Pen {
    const i = this.id(k);
    return i === this.xId ? 'e' : (this.known.get(i)?.pen ?? 'k');
  }
  /** 角の名前（色つき） */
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
    this.known.set(this.id(k), { key: k, q, pen, v });
  }
  /** いまの図。on は、いま見ている角（ほかは、うすくする） */
  spec(on?: readonly string[], o: { tri?: string; more?: AngSpec[]; alt?: string; plain?: boolean; lines?: LineSpec[] } = {}): FigSpec {
    const ids = on?.map((k) => this.id(k));
    const angs: AngSpec[] = [];
    for (const [i, a] of this.known) {
      const x = i === this.xId;
      angs.push({ id: i, w: this.w(a.key), v: a.v ?? (a.q ? dg(a.q) : 'x'), pen: x ? 'e' : a.pen, ...(x && a.q ? { bold: true } : {}), ...(ids ? (ids.includes(i) ? { hot: true } : { o: 0.35 }) : {}) });
    }
    if (!this.known.has(this.xId)) angs.push({ id: this.xId, w: this.w(this.xKey), v: 'x', pen: 'e', ...(ids && !ids.includes(this.xId) ? { o: 0.45 } : {}) });
    const T = o.tri ? names(o.tri).map((n) => this.g.P[n]) : null;
    return {
      h: this.g.h,
      lines: [
        ...this.g.lines,
        ...(o.lines ?? []),
        /* いま見ている二等辺三角形の、等しい2つの辺を太くする */
        ...(T && !o.plain
          ? [
              { id: 'eq1', a: T[0], b: T[1], pen: 'b' as Pen, w: 4 },
              { id: 'eq2', a: T[0], b: T[2], pen: 'b' as Pen, w: 4 },
            ]
          : []),
      ],
      names: this.g.names,
      angs: [...angs, ...(o.more ?? [])],
      back: [...(this.g.back ?? []), ...(T ? [poly('tri', T, { pen: 'b', fill: 0.13, line: false, enter: 'fade' })] : [])],
      alt: o.alt ?? this.alt(),
    };
  }
  xKey = '';
  private alt(): string {
    const a = [...this.known.values()].filter((k) => k.q).map((k) => `${this.t(k.key).replace('∠', '角 ')} が ${num(k.q!)} 度`);
    return this.g.alt + (a.length ? `。${a.join('、')}` : '');
  }
  scene(...a: Parameters<Chase['spec']>): Scene {
    return angleScene(this.spec(...a), this.last);
  }
  show(on?: readonly string[], o: Parameters<Chase['spec']>[1] = {}, moves: readonly Move[] = [], ms: number = 1800): { fig: Scene; tween?: (t: number) => Scene; ms?: number } {
    const s0 = this.last,
      s1 = this.scene(on, o);
    this.last = s1;
    return moves.length && s0 ? { fig: s1, tween: carry(s0, s1, moves), ms } : { fig: s1 };
  }
  /** 「なぜ？」は、同じものを2回出さない。2回めからは、かわりのもの（か、なし） */
  once(k: string, w: () => Why, again?: () => Why | null): { why?: Why } {
    const r = this.seen.has(k) ? again?.() : w();
    this.seen.add(k);
    return r ? { why: r } : {};
  }
  private whyOf(o: StepText, k: string, w: () => Why, again?: () => Why | null): { why?: Why } {
    if (o.why === null) return {};
    return o.why ? { why: o.why } : this.once(k, w, again);
  }

  /* ---- 手 ---- */

  /** はじめ：問題の図 */
  start(given: Record<string, Rat>, xKey: string, desc: string, o: { goal?: string; label?: string; line?: Line | Line[] } = {}): void {
    this.xKey = xKey;
    const ps: Pen[] = ['a', 'd'];
    Object.entries(given).forEach(([k, q], i) => this.set(k, q, ps[i]));
    this.b.start(o.line ?? eq('#e{∠x}', '"？"'), { label: o.label ?? '問題の図', goal: o.goal ?? '∠x の大きさを求める', desc, ...this.show() });
  }

  /** 二等辺三角形を見つける（辺に色をつけるだけ） */
  find(T: string, o: StepText = {}): void {
    const [a, x, y] = names(T);
    this.b.add(o.line ?? say(`$${a}${x}=${a}${y}$ だから、$△${T}$ は **二等辺三角形**`), {
      label: o.label ?? '二等辺三角形を見つける',
      goal: o.goal ?? '等しい2つの辺をさがす',
      desc: o.desc ?? `太い線が、等しい2つの辺。その間の角 ${M(this.t(x + a + y))} が **頂角**、のこりの2つが **底角**`,
      ...this.show([], { tri: T }),
      quiz: o.quiz ?? this.askBase(T, `$△${T}$ の **底角** は、どれ？`),
      ...(o.why ? { why: o.why } : {}),
    });
  }
  private askBase(T: string, q: string): Quiz[] {
    const [a, x, y] = names(T),
      A = this.t(x + a + y),
      B = this.t(a + x + y),
      C = this.t(a + y + x);
    return choose(q, `$${B}$ と $${C}$`, [
      [`$${A}$ と $${B}$`, `$${A}$ は、等しい2つの辺にはさまれた角。それは頂角だよ`],
      [`$${A}$ と $${C}$`, `等しい2つの辺の、**向かい** にある角をさがそう`],
    ]);
  }

  /** 底角は等しい：from の底角の大きさを、to の底角へ写す。from・to は、頂点の名前 */
  base(T: string, from: string, to: string, o: StepText = {}): void {
    const [a, x, y] = names(T);
    const kOf = (p: string): string => (p === x ? a + x + y : a + y + x);
    const F = kOf(from),
      K = kOf(to),
      q = this.q(F),
      A = x + a + y;
    const isX = this.id(K) === this.xId;
    const before = this.last;
    this.set(K, q, isX ? 'e' : this.pen(F));
    const ap = rest(q, q);
    this.b.add(eq(this.n(K), `${this.n(F)}=${this.v(F)}`), {
      label: o.label ?? '底角は等しい',
      goal: o.goal ?? `二等辺三角形 ${T} の、もう1つの底角を出す`,
      desc: o.desc ?? `$${a}${x}=${a}${y}$ だから、${M(this.t(K))} と ${M(this.t(F))} は**底角どうし**。同じ大きさになる`,
      ...this.show([F, K], { tri: T }, before ? [{ id: this.id(K), from: this.id(F), fold: axisOf(this.g, T) }] : [], 2000),
      quiz:
        o.quiz ??
        choose(`$${a}${x}=${a}${y}$ のとき、${M(this.t(F))} と等しい角は？`, M(this.t(K)), [
          [M(this.t(A)), `${M(this.t(A))} は、等しい2つの辺にはさまれた角（頂角）だよ。底角は、辺の向かいにある角`],
          ['どの角とも等しくない', `二等辺三角形 $${T}$ には、等しい角が2つあるよ。太い辺の、向かいの角を見よう`],
        ]),
      ...this.whyOf(
        o,
        'base',
        () => whyBase(num(ap), [a, from, to], dg(q)),
        () =>
          why('どの2つの角が、底角になるの？', `等しい2つの辺 $${a}${x}$ と $${a}${y}$ の、**向かいにある角**。`, [
            { lines: [eq(`"辺 "${a}${x}" の向かい"`, this.t(a + y + x), '→'), eq(`"辺 "${a}${y}" の向かい"`, this.t(a + x + y), '→')], note: `${a}${x} と ${a}${y} が出会う点 $${a}$ の角は、頂角` },
          ], '図の向きがかわっても、「等しい辺」から考えれば、まちがえない。'),
      ),
    });
  }

  /** 頂角から、底角：(180° − 頂角) ÷ 2。keep は、もう1つの底角も図に残すか */
  bases(T: string, o: StepText & { pen?: Pen; only?: string } = {}): void {
    const [a, x, y] = names(T),
      A = x + a + y,
      B = a + x + y,
      C = a + y + x,
      q = this.q(A),
      two = rest(q),
      r = half(two);
    const isX = [B, C].some((k) => this.id(k) === this.xId);
    const p: Pen = isX ? 'e' : (o.pen ?? 'c');
    const nB = `#${p}{${isX ? '∠x' : this.t(B)}}`,
      nC = `#${p}{${isX ? '∠x' : this.t(C)}}`;
    const kx = [B, C].find((k) => this.id(k) === this.xId) ?? C;
    const va = this.v(A);
    this.b.group({
      label: o.label ?? '底角を求める',
      goal: o.goal ?? '180° から頂角をひいて、2等分する',
      desc: o.desc ?? `頂角が ${M(va)}。残りの ${M(dg(two))} を、同じ大きさの底角2つで分ける`,
      quiz:
        o.quiz ??
        choose(
          '1つの底角の大きさを求める式は？',
          M(`(180°-${dg(q)})÷2`),
          ngv(r, [
            [`180°-${dg(q)}`, two, 'それは、底角 **2つ分** の大きさだよ。底角は2つあるね'],
            [`180°-${dg(q)}×2`, rest(q, q), `$${dg(q)}$ は頂角だから、1つだけ。2つあるのは底角のほうだよ`],
            [`${dg(q)}÷2`, half(q), '頂角を半分にしても、底角にはならないよ。まず、三角形の角の和を考えよう'],
          ]),
        ),
    });
    /* 底角2つに、同じ色の印をつける */
    this.set(B, undefined, p, isX ? 'x' : '●');
    this.set(C, undefined, p, isX ? 'x' : '●');
    this.b.step(eq(`${nB}+${nC}`, `180°-${va}`), {
      label: '底角2つ分を式にする',
      desc: `三角形の内角の和は $180°$。頂角 ${M(va)} をひくと、底角2つ分が残る`,
      ...this.show([A, B, C], { tri: T }),
      ...this.whyOf(
        o,
        'base',
        () => whyBase(num(q), [a, x, y], '●'),
        () =>
          why('なぜ、2でわるの？', `$180°$ から頂角をひいた残りは、**底角2つ分**。2つは同じ大きさだから、半分ずつになる。`, [
            { lines: [eq(`${va}+●+●`, '180°'), eq('●+●', dg(two)), eq('●', dg(r))], note: '● が、1つの底角' },
          ], `先に $${dg(q)}$ を2でわらない。$${dg(q)}$ は1つしかない頂角。`),
      ),
    });
    this.b.step(eq(`${nB}+${nC}`, dg(two)), { label: 'ひき算をする', desc: `${M(`180°-${dg(q)}=${dg(two)}`)}。これが底角2つ分` });
    this.b.step(eq(isX ? nC : this.id(kx) === this.id(C) ? nC : nB, `${dg(two)}÷2`), { label: '2等分する', desc: '底角は等しいから、2でわると1つ分になる' });
    if (isX) {
      /* x でないほうの底角は、図では x と同じ色のまま */
      this.set(kx === B ? C : B, r, 'e');
      this.set(kx, r, 'e');
    } else {
      this.set(B, r, p);
      this.set(C, r, p);
    }
    const res = isX ? eq('#e{∠x}', `#e{${dg(r)}}`) : eq(`${nB}`, `${nC}=#${p}{${dg(r)}}`);
    this.b.step(res, { label: '底角が分かった', desc: `${M(`${dg(two)}÷2=${dg(r)}`)}。3つたすと ${M(`${dg(q)}+${dg(r)}+${dg(r)}=180°`)}`, ...this.show([B, C], { tri: T }) });
  }

  /** 底角から、頂角：180° − 底角 × 2 */
  apex(T: string, o: StepText & { pen?: Pen } = {}): void {
    const [a, x, y] = names(T),
      A = x + a + y,
      kB = this.known.get(this.id(a + x + y))?.q ? a + x + y : a + y + x,
      q = this.q(kB),
      s = twice(q),
      r = rest(s);
    const isX = this.id(A) === this.xId,
      p: Pen = isX ? 'e' : (o.pen ?? 'd');
    const v = this.v(kB);
    this.b.group({
      label: o.label ?? '頂角を求める',
      goal: o.goal ?? '180° から、底角2つ分をひく',
      desc: o.desc ?? `底角は、どちらも ${M(v)}。$180°$ から2つともひくと、頂角が残る`,
      quiz:
        o.quiz ??
        choose(
          `頂角 ${M(this.t(A))} を求める式は？`,
          M(`180°-${dg(q)}×2`),
          ngv(r, [
            [`(180°-${dg(q)})÷2`, half(rest(q)), `$${dg(q)}$ は底角。底角は2つあるから、2つともひこう`],
            [`180°-${dg(q)}`, rest(q), '底角はもう1つあるよ。それもひこう'],
            [dg(q), q, '等しいのは、底角どうし。頂角は、底角と等しいとはかぎらないよ'],
          ]),
        ),
    });
    this.b.step(eq(`#${p}{${this.t(A)}}`, `180°-${v}×2`), {
      label: '式にする',
      desc: `内角の和 $180°$ から、底角 ${M(v)} を2つ分ひく`,
      ...this.show([a + x + y, a + y + x, A], { tri: T }),
      ...this.whyOf(
        o,
        'apex',
        () =>
          why('なぜ、2つ分をひくの？', `二等辺三角形の底角は **2つとも** ${M(v)}。頂角は1つだけ。`, [{ lines: [eq(`"頂角"+${v}+${v}`, '180°'), eq('"頂角"', `180°-${dg(s)}`)], note: '3つの内角をたすと $180°$' }], `「2でわる」のは、底角を求めるとき。いま求めるのは頂角。`),
      ),
    });
    this.b.step(eq(`#${p}{${this.t(A)}}`, `180°-${dg(s)}`), { label: 'かけ算をする', desc: `${M(`${dg(q)}×2=${dg(s)}`)}。底角2つ分` });
    this.set(A, r, p);
    this.b.step(eq(this.n(A), this.v(A)), { label: '頂角が分かった', desc: `${M(`180°-${dg(s)}=${dg(r)}`)}`, ...this.show([A], { tri: T }) });
  }

  /** 三角形の、残りの1つの角 */
  third(T: string, K: string, o: StepText & { pen?: Pen } = {}): void {
    const n = names(T);
    const ks = n.map((_, i) => n[(i + 1) % 3] + n[i] + n[(i + 2) % 3]);
    const [p, q] = ks.filter((k) => this.id(k) !== this.id(K));
    const r = rest(this.q(p), this.q(q));
    this.minus(K, null, [p, q], { goal: '三角形の内角の和から、残りの角を出す', desc: `$△${T}$ の内角の和は $180°$。分かっている2つをひく`, ...o }, r, T);
  }
  /** 一直線の 180° からひく */
  line(K: string, p: string, o: StepText & { pen?: Pen } = {}): void {
    const w = this.once('line', () =>
      why('なぜ、180° からひくの？', `${M(this.t(K))} と ${M(this.t(p))} を合わせると、**まっすぐな線** になる。一直線の角は、半回転ぶんの $180°$。`, [
        { fig: this.scene([K, p]), note: '2つの角が、まっすぐな線の上にすきまなくならんでいる' },
        { lines: [eq(`${this.t(p)}+${this.t(K)}`, '180°'), eq(this.t(K), `180°-${dg(this.q(p))}`)] },
      ], '外角は、三角形の外がわぜんぶの角ではない。となりの内角とたして $180°$ になる角。'));
    this.minus(K, null, [p], { ...w, label: '一直線からひく', goal: '一直線の 180° から、となりの角をひく', desc: `${M(this.t(K))} と ${M(this.t(p))} は、一直線の上でとなり合う。たすと $180°$`, ...o }, rest(this.q(p)));
  }
  /** 全体の角 − 一部の角 */
  diff(K: string, whole: string, p: string, o: StepText & { pen?: Pen } = {}): void {
    this.minus(K, whole, [p], { label: '全体から、一部をひく', goal: '大きい角から、分かっている部分をひく', desc: `${M(this.t(whole))} の中から ${M(this.t(p))} をとりのぞくと、${M(this.t(K))} が残る`, ...o }, qsub(this.q(whole), this.q(p)));
  }
  private minus(K: string, whole: string | null, ps: string[], o: StepText & { pen?: Pen }, r: Rat, T?: string): void {
    const isX = this.id(K) === this.xId,
      p: Pen = isX ? 'e' : (o.pen ?? 'd');
    const from = whole ? this.v(whole) : '180°',
      fq = whole ? this.q(whole) : Q(180),
      sum = sumQ(...ps.map((k) => this.q(k)));
    const ex = `${from}-${ps.length > 1 ? `(${ps.map((k) => this.v(k)).join('+')})` : this.v(ps[0])}`;
    this.b.group({
      label: o.label ?? '残りの角を求める',
      goal: o.goal!,
      desc: o.desc!,
      quiz:
        o.quiz ??
        choose(`${M(this.t(K))} の大きさは？`, M(dg(r)), [
          ...ngd(r, [
            [sum, `それは、分かっている角の大きさ。$${dg(fq)}$ からの残りを考えよう`],
            ...(ps.length > 1 ? ([[qsub(fq, this.q(ps[0])), `$${dg(this.q(ps[1]))}$ も、ひくのをわすれずに`]] as [Rat, string][]) : []),
            [half(r), '2でわるのは、底角2つ分から1つ分を出すとき。いまは、残りがそのまま答えだよ'],
            [Q(r.n + 10 * r.d, r.d), 'くり下がりに気をつけて、もう一度ひき算をしよう'],
          ]),
        ]),
    });
    this.b.step(eq(`#${p}{${this.t(K)}}`, ex), { label: '式にする', desc: o.desc!, ...this.show([...ps, ...(whole ? [whole] : []), K], T ? { tri: T, plain: true } : {}), ...(o.why ? { why: o.why } : {}) });
    if (ps.length > 1) this.b.step(eq(`#${p}{${this.t(K)}}`, `${from}-${dg(sum)}`), { label: 'かっこの中をたす', desc: M(`${ps.map((k) => dg(this.q(k))).join('+')}=${dg(sum)}`) });
    this.set(K, r, p);
    /* 分ける前の大きい角は、もう使わない。文字がこみ合わないように、図には出さない */
    if (whole) this.drop(whole);
    this.b.step(eq(this.n(K), this.v(K)), { label: '計算する', desc: M(`${dg(fq)}-${dg(sum)}=${dg(r)}`), ...this.show([K], T ? { tri: T, plain: true } : {}) });
  }

  /** turn を半回転、slide をそのまま、外角 E の頂点へ写したとき、2つとも E の中に入るか */
  private inExt(E: string, turn: string, slide: string): boolean {
    const e = this.w(E),
      C = this.g.P[names(E)[1]];
    return [turnW(slideW(this.w(turn), C), 180), slideW(this.w(slide), C)].every((w) => {
      const d = ((((w.a0 - e.a0) % 360) + 360 + 0.5) % 360) - 0.5;
      return d + (w.a1 - w.a0) <= e.a1 - e.a0 + 0.5;
    });
  }
  /** 外角 E ＝ はなれた2つの内角 p・q の和。2つの角が、外角の中に入っていく */
  ext(E: string, p: string, q: string, near: string, o: StepText & { pen?: Pen } = {}): void {
    const isX = this.id(E) === this.xId,
      pn: Pen = isX ? 'e' : (o.pen ?? 'd'),
      c = names(E)[1],
      C = this.g.P[c],
      r = sumQ(this.q(p), this.q(q));
    const s0 = this.last;
    const T = [names(p)[1], names(q)[1], c].sort().join('');
    /* のばした辺のもとにある角は、すべらせるだけ。もう1つは、すべらせてから半回転。
     * どちらがどちらかは、図から決める（書く順をまちがえると、外角ではない所に入ってしまうため） */
    const [turn, slide] = this.inExt(E, p, q) ? [p, q] : [q, p];
    if (!this.inExt(E, turn, slide)) throw new Error(`外角 ${E} の中に、${p} と ${q} が入らない`);
    const more: AngSpec[] = [
      { id: 'mp', w: turnW(slideW(this.w(turn), C), 180), v: dg(this.q(turn)), pen: this.pen(turn), r: 26 },
      { id: 'mq', w: slideW(this.w(slide), C), v: dg(this.q(slide)), pen: this.pen(slide), r: 26 },
    ];
    /* 動きの見せ場：外角を消して、その場所に2つの角を入れる */
    const was = this.known.get(this.id(E));
    const nE = `#${pn}{${this.t(E)}}`;
    const spec = this.spec([p, q], { tri: T, plain: true, more, alt: `${this.g.alt}。外角の中に、2つの内角が入った図` });
    const s1 = angleScene({ ...spec, angs: spec.angs!.filter((a) => a.id !== this.id(E)) }, s0);
    this.last = s1;
    void was;
    this.b.group({
      label: o.label ?? '外角を使う',
      goal: o.goal ?? '外角は、はなれた2つの内角の和',
      desc: o.desc ?? `${M(this.t(E))} は、$△${T}$ の**外角**。はなれている2つの内角の和になる`,
      quiz:
        o.quiz ??
        choose(`${M(this.t(E))} と等しいのは？`, `${M(this.t(p))} と ${M(this.t(q))} の和`, [
          [`${M(this.t(p))} と ${M(this.t(near))} の和`, `${M(this.t(near))} は、外角のすぐ **となり** の角。はなれている2つを見よう`],
          Math.abs(2 * num(r) - 180) > 0.01 && [`${M(this.t(near))} と同じ`, 'となりの内角とは、たすと $180°$（一直線）の関係だよ'],
          [`${M(this.t(p))} だけと同じ`, '外角は、**2つ** の内角をたしたものだよ'],
        ]),
    });
    this.b.step(eq(nE, `${this.v(p)}+${this.v(q)}`), {
      label: '2つの内角をたす',
      desc: `${M(this.v(p))} と ${M(this.v(q))} が、外角の中にぴったり入る`,
      fig: s1,
      ...(s0
        ? {
            tween: carry(s0, s1, [
              { id: 'mq', from: this.id(slide), via: 'slide', at: [0, 0.5] },
              { id: 'mp', from: this.id(turn), via: 'slide-turn', spin: 180, at: [0.4, 1] },
            ]),
            ms: 2400,
          }
        : {}),
      ...this.whyOf(o, 'ext', () => whyExt(this.t(p), this.t(q), s0!, s1)),
    });
    this.set(E, r, pn);
    this.b.step(eq(this.n(E), this.v(E)), { label: '計算する', desc: M(`${dg(this.q(p))}+${dg(this.q(q))}=${dg(r)}`), ...this.show([E]) });
  }
  /** 外角 E から、はなれた内角の1つ p をひくと、もう1つの内角 K */
  extRest(K: string, E: string, p: string, o: StepText & { pen?: Pen } = {}): void {
    const T = [names(K)[1], names(p)[1], names(E)[1]].sort().join('');
    const e = this.v(E),
      r = qsub(this.q(E), this.q(p)),
      pn: Pen = this.id(K) === this.xId ? 'e' : (o.pen ?? 'd');
    const nK = `#${pn}{${this.t(K)}}`;
    this.b.group({
      label: o.label ?? '外角を使う',
      goal: o.goal ?? '外角から、分かっている内角をひく',
      desc: o.desc ?? `${M(this.t(E))} は $△${T}$ の外角。${M(this.t(p))} と ${M(this.t(K))} の和になる`,
      quiz:
        o.quiz ??
        choose(`$△${T}$ の外角 ${M(this.t(E))} に注目した式は？`, M(`${this.t(p)}+${this.t(K)}=${this.t(E)}`), [
          [M(`${this.t(p)}+${this.t(K)}+${this.t(E)}=180°`), `${M(this.t(E))} は、$△${T}$ の**外**にある角。内角の和には入らないよ`],
          [M(`${this.t(E)}+${this.t(p)}=${this.t(K)}`), '外角は、2つの内角より大きいよ。どれとどれをたすと、外角になるかな'],
        ]),
    });
    this.b.step(eq(`${this.v(p)}+${nK}`, e), {
      label: '外角の式をつくる',
      desc: '外角は、はなれている2つの内角の和',
      ...this.show([E, p, K], { tri: T, plain: true }),
      ...this.whyOf(o, 'ext', () => why('なぜ、外角は2つの内角の和なの？', '内角の和も、一直線の角も $180°$。どちらも「となりの内角」をひいた残りだから、等しい。', [{ lines: [eq(`${this.v(p)}+${nK}+"となり"`, '180°'), eq(`${e}+"となり"`, '180°')], note: '2つの式をくらべると、「となり」のほかの部分が等しい' }], '外角の**すぐとなり**の内角は、使わない。')),
    });
    this.set(K, r, pn);
    this.b.step(eq(this.n(K), `${e}-${this.v(p)}=${this.v(K)}`), { label: 'ひき算をする', desc: M(`${dg(this.q(E))}-${dg(this.q(p))}=${dg(r)}`), ...this.show([K]) });
  }
  /** 錯角：平行線の間で、角がすべって半回転する */
  alt2(K: string, F: string, par: string, o: StepText = {}): void {
    const q = this.q(F);
    const isX = this.id(K) === this.xId;
    const s0 = this.last!;
    this.set(K, q, isX ? 'e' : this.pen(F));
    const sh = this.show([F, K, ...(o.also ?? [])], {}, [{ id: this.id(K), from: this.id(F), via: 'slide-turn', spin: 180 }], 2200);
    this.b.add(eq(this.n(K), `${this.n(F)}=${this.v(F)}`), {
      label: o.label ?? '錯角は等しい',
      goal: o.goal ?? '平行線の錯角で、角を写す',
      desc: o.desc ?? `$${par}$ だから、錯角は等しい。${M(this.t(F))} と ${M(this.t(K))} は、Z の形の位置にある`,
      ...sh,
      quiz: o.quiz ?? choose(`$${par}$ から、${M(this.t(F))} と等しいと言えるのは？`, M(this.t(K)), []),
      ...this.whyOf(o, 'alt', () => why('なぜ、錯角は等しいの？', '平行な2直線に、1本の直線が交わると、**同じ向きの角** ができる。半回転させると、ぴったり重なる。', [{ play: [s0, sh.fig], note: `${M(this.t(F))} をすべらせて、くるっと半回転させると ${M(this.t(K))} に重なる` }], '錯角が等しいのは、2直線が **平行なときだけ**。')),
    });
  }
  /** 決まった大きさの角（正三角形の 60°・正方形の 90° など） */
  fixed(ks: readonly string[], v: number, pen: Pen, line: Line, o: StepText & { tri?: string }): void {
    for (const k of ks) this.set(k, Q(v), this.id(k) === this.xId ? 'e' : pen);
    this.b.add(line, { label: o.label!, goal: o.goal!, desc: o.desc!, ...this.show([...ks], o.tri ? { tri: o.tri, plain: true } : {}), ...(o.quiz ? { quiz: o.quiz } : {}), ...(o.why ? { why: o.why } : {}) });
  }
  /** 図の角を、いったん消す（もう使わないもの） */
  drop(...ks: string[]): void {
    for (const k of ks) this.known.delete(this.id(k));
  }
  has(k: string): boolean {
    return !!this.known.get(this.id(k))?.q;
  }
}

/** 辺の長さの文字（図の外がわに置く） */
export const lenTxt = (id: string, a: P2, b: P2, v: string, from: P2, pen?: Pen, d: number = 14): El => sideTxt(id, a, b, v, from, { d, size: 15, ...(pen ? { pen } : {}) });
export { dist, seg };
export type { Ng };
