/* 角柱（直方体・三角柱・台形の柱・階段の形…）の図。底面の形（Shape）を1つ書けば、
 * 見取図・底面を正面から見た図・積み上がる動き・ひらく動きが、どの柱でも同じように作れる。 */
import { add, mul, sub } from '../../figure/geom.ts';
import { ang } from '../../figure/scene.ts';
import { qnum, type Rat } from './base.ts';
import {
  CAM3,
  CAML,
  Prism,
  RAD,
  beside,
  clamp,
  cross,
  curve,
  dim,
  dotp,
  ease,
  ensure,
  fit,
  flat,
  frameIn,
  frameOf,
  lerp,
  levels,
  mixFrame,
  movie,
  netTone,
  netTube,
  poly,
  put,
  ramp,
  seg,
  tone,
  turning,
  txt,
  view3,
  wide,
  type Cam,
  type El,
  type P2,
  type Pen,
  type Scene,
} from './figs.ts';

/** 底面の寸法の1つ。a→b の線の外がわ（d が正なら左がわ）に文字を置く。line なら点線もひく */
export interface Mark {
  id: string;
  a: P2;
  b: P2;
  v: string;
  /** 文字を線からはなす長さ（px）。a から b を見て左がわが正 */
  d: number;
  /** 底面の辺ではなく、中にひく線（三角形の高さなど） */
  inner?: boolean;
  /** 直角の印をつける所（b の点で、a と c のあいだ）。corner があれば、その点につける */
  c?: P2;
  corner?: P2;
  /** 文字の後ろを白くする（ほかの線と重なる所） */
  box?: boolean;
  at?: number;
  pen?: Pen;
}
/** 底面の形。座標は、0→1 の辺が手前で、0 番が原点 */
export interface Shape {
  b: P2[];
  /** 底面積を求めるのに使う長さ */
  need: Mark[];
  /** ほかの辺の長さ（表面積のとき・使わない数として見せるとき） */
  more?: Mark[];
  /** 弧の所。何番の点から何番の点までが、弧を細かい線でかいた所か（この中の、たての辺はかかない） */
  soft?: readonly [number, number];
  /** 中心角の印（c は中心、r は半径、deg は角度、v は文字）。v が空なら、中心の点と半径の線だけ */
  corner?: { c: P2; r: number; deg: number; v: string };
}
export interface Shot {
  fig: Scene;
  tween: (t: number) => Scene;
  ms: number;
}

/** 図のなかの高さ（底面の大きさにくらべて、長すぎ・短すぎにならないように） */
const heightFor = (b: readonly P2[], face: number, H: number, lie: boolean): number => {
  const xs = b.map((p) => p[0]),
    ys = b.map((p) => p[1]);
  const m = Math.max(Math.max(...xs) - Math.min(...xs), (Math.max(...ys) - Math.min(...ys)) * (lie ? 1 : 0.8));
  return m * clamp(H / face, lie ? 0.7 : 0.5, lie ? 1.35 : 1.15);
};

export class PrismFig {
  readonly g: Prism;
  readonly s: Shape;
  readonly hv: string;
  readonly name: string;
  readonly real: number;
  /** 積み上げの段 */
  private readonly zs: number[];
  /** 底面の幅の、本当の長さ（図の大きさとの比を決める） */
  constructor(name: string, s: Shape, H: Rat, hv: string, o: { lie?: boolean; width: number; cam?: Cam }) {
    this.name = name;
    this.s = s;
    this.hv = hv;
    this.real = qnum(H);
    this.g = new Prism(s.b, heightFor(s.b, o.width, this.real, !!o.lie), !!o.lie, o.cam, s.soft);
    this.zs = levels(this.real, this.g.h);
  }
  /** ひらくときの、見る向き（たおれた柱も、立ててからひらく） */
  private get cam(): Cam {
    return this.g.lie ? CAM3 : this.g.cam;
  }
  get lie(): boolean {
    return this.g.lie;
  }

  /** 底面の寸法。at は、底面の点 → 図の点 */
  marks(at: (p: P2) => P2, o: { need?: boolean; more?: boolean; o?: number; size?: number; pre?: string; skew?: boolean } = {}): El[] {
    const out: El[] = [];
    const list = [...(o.need === false ? [] : this.s.need), ...(o.more === false ? [] : (this.s.more ?? []))];
    for (const m of list) {
      const id = `${o.pre ?? 'm'}${m.id}`;
      const a = at(m.a),
        b = at(m.b);
      const pen = m.pen ?? 'b';
      if (m.inner) {
        out.push(seg(`${id}l`, a, b, { dash: true, w: 1.7, pen, o: o.o, enter: 'fade' }));
        if (m.c && !o.skew) out.push(ang(`${id}a`, a, m.corner ? at(m.corner) : b, at(m.c), { right: true, r: 8, w: 1.3, pen, o: o.o, enter: 'fade' }));
      }
      out.push(beside(`${id}t`, a, b, m.v, m.d, { pen, size: o.size ?? 15, at: m.at, o: o.o, ...(m.box && !o.skew ? { box: true } : {}) }));
    }
    const q = this.s.corner;
    if (q && o.need !== false) {
      const on = (t: number, k: number): P2 => at([q.c[0] + q.r * k * Math.cos(t * RAD), q.c[1] + q.r * k * Math.sin(t * RAD)]);
      const pre = o.pre ?? 'm';
      if (!q.v) out.push(seg(`${pre}cl`, on(0, 0), on(0, 1), { pen: 'b', w: 2.6, o: o.o, enter: 'fade' }), dotp(`${pre}co`, on(0, 0), { r: 3, pen: 'b', o: o.o }));
      else out.push(
        curve(`${pre}ca`, Array.from({ length: 21 }, (_, i) => on((q.deg * i) / 20, q.deg < 50 ? 0.28 : 0.17)), { pen: 'e', w: 1.9, o: o.o, enter: 'fade' }),
        txt(`${pre}cv`, on(q.deg / 2, this.cornerAt), q.v, { pen: 'e', size: (o.size ?? 15) - 1, o: o.o }),
      );
    }
    return out;
  }
  /** 中心角の数字を書く、中心からのきょり（半径の何倍か）。細いおうぎ形では、広い所まで外に出す */
  private get cornerAt(): number {
    const d = this.s.corner?.deg ?? 90;
    return d < 40 ? 0.62 : d < 70 ? 0.44 : 0.34;
  }
  /** 見取図の中での、底面の寸法を置く場所：立てた柱では、手前の下の辺と、上の面。たおした柱では、手前の面 */
  marks3(o: { need?: boolean; more?: boolean; o?: number; top?: boolean } = {}): El[] {
    const g = this.g,
      cam = g.cam;
    if (g.lie) return this.marks((p) => g.at(p, g.h, cam), o);
    /* 立てた柱：手前の辺（y = 0）だけは下に、ほかは上の面に書く */
    const split = (f: (m: Mark) => boolean, z: number): El[] => {
      const s: Shape = { ...this.s, need: this.s.need.filter(f), more: this.s.more?.filter(f) };
      const me = Object.assign(Object.create(PrismFig.prototype) as PrismFig, this, { s });
      return me.marks((p) => g.at(p, z, cam), { ...o, skew: true });
    };
    const low = (m: Mark): boolean => !m.inner && Math.abs(m.a[1]) < 1e-9 && Math.abs(m.b[1]) < 1e-9;
    const right = Math.max(...g.b.map((p) => p[0]));
    /* 直方体の右の辺も、下のほうが見やすい */
    const low2 = (m: Mark): boolean => low(m) || (!m.inner && g.b.length === 4 && Math.abs(m.a[0] - right) < 1e-9 && Math.abs(m.b[0] - right) < 1e-9);
    return [...split(low2, 0), ...split((m) => !low2(m), g.h)];
  }
  /** 柱の高さの寸法 */
  tall(o: { pen?: Pen; v?: string; o?: number } = {}): El[] {
    const g = this.g,
      v = o.v ?? this.hv,
      pen = o.pen ?? 'c';
    if (g.lie) {
      /* 右下の、おくへのびる辺 */
      const i = this.lowRight();
      return [dim('H', g.at(g.b[i], 0), g.at(g.b[i], g.h), v, { pen, off: 15, size: 15, o: o.o })];
    }
    const a = g.at(g.b[0], g.h),
      b = g.at(g.b[0], 0);
    return [dim('H', b, a, v, { pen, off: 18, size: 15, o: o.o })];
  }
  /** たおした柱の、いちばん右下に出ている頂点。ここからおくへの辺に高さを書けば、寸法の線が立体の外に出る（平たいひし形では、右の頂点になる） */
  private lowRight(): number {
    const g = this.g;
    const p0 = g.at(g.b[0], g.h),
      q0 = g.at(g.b[0], 0);
    const n: P2 = [q0[1] - p0[1], p0[0] - q0[0]];
    const out = g.b.map((p) => {
      const q = g.at(p, g.h);
      return q[0] * n[0] + q[1] * n[1];
    });
    return out.indexOf(Math.max(...out));
  }
  /** 底面の色 */
  static readonly BASE = { pen: 'b' as Pen, fill: 0.34 };

  private frame?: ReturnType<typeof frameOf>;
  /** 見取図のわく（どの図でも同じ縮尺になるように、いちばん文字の多い図で決める） */
  get f3(): ReturnType<typeof frameOf> {
    this.frame ??= frameOf([[...this.g.els('p'), ...this.marks3(), ...this.tall()]]);
    return this.frame;
  }

  /** 問題の図 */
  start(): Scene {
    return put(this.f3, [this.g.els('p'), this.marks3(), this.tall()], `${this.name}の見取図。${this.said()}`);
  }
  /** 底面積だけが分かっている柱の図 */
  given(S: string): Scene {
    const g = this.g;
    return put(this.f3, [g.els('p', { faces: { 1: PrismFig.BASE } }), txt('S', g.at(inside(g.b, []), g.h), S, { pen: 'b', bold: true, size: 14 }), this.tall()], `${this.name}の見取図。底面積と高さが書いてある`);
  }
  said(): string {
    return `高さ ${this.hv.replace(/'/g, '')}`;
  }
  /** 底面（平行で合同な2つの面）を色づける */
  bases(o: { tall?: boolean } = {}): Scene {
    return put(this.f3, [this.g.els('p', { faces: { 0: { pen: 'b', fill: 0.22 }, 1: PrismFig.BASE } }), this.marks3(), o.tall === false ? null : tone(this.tall(), () => ({ hot: true }))], `${this.name}の、向かい合った2つの底面に色をつけた図`);
  }
  /** 底面を、真正面から見た図 */
  face(o: { area?: string } = {}): Scene {
    const g = this.g,
      cam = g.face;
    const at = (p: P2): P2 => g.at(p, g.h, cam);
    const els = [...g.els('p', { cam, faces: { 1: PrismFig.BASE } }), ...this.marks(at, { more: false })];
    const c = this.mid(at),
      /* 1 cm より小さい底面も、見える大きさまで広げる */
      big = Math.max(...g.b.flatMap((p) => [Math.abs(p[0] - g.b[0][0]), Math.abs(p[1] - g.b[0][1])]));
    return fit([els, o.area ? txt('S', c.p, o.area, { pen: 'b', bold: true, size: 17, box: false, dy: c.dy }) : null], `${this.name}の底面を、正面から見た図${o.area ? '。面積を書いてある' : ''}`, { maxS: 200 / Math.min(1, big) });
  }
  /** 見取図から、底面が正面に見える向きへ、立体を回す */
  toFace(from: Scene, o: { area?: string } = {}): Shot {
    const g = this.g,
      to = this.face(o);
    return { fig: to, tween: turning(from, to, g.cam, g.face, (cam) => g.els('p', { cam, faces: { 1: PrismFig.BASE } })), ms: 1100 };
  }
  /** 面積の数字を置く場所：寸法の線と重ならない所 */
  private mid(at: (p: P2) => P2): { p: P2; dy: number } {
    const q = this.s.corner;
    /* 中心角の数字とも、はなす */
    const e: Mark[] = q?.v ? [-1, 1].map((k): Mark => ({ id: 'c', a: q.c, b: [q.c[0] + q.r * (this.cornerAt * Math.cos((q.deg / 2) * RAD) + 0.1 * k), q.c[1] + q.r * this.cornerAt * Math.sin((q.deg / 2) * RAD)], v: '', d: 0, inner: true })) : [];
    return { p: at(inside(this.g.b, [...this.s.need, ...e])), dy: 0 };
  }
  /** 底面を積み上げていく途中の図。u = 0 で底面だけ、1 で柱の全部 */
  private grow(u: number, S: string | null, v?: string, cam: Cam = this.g.cam): El[] {
    const g = this.g,
      h = g.h;
    const z = Math.max(1e-4, h * u);
    const ghost = tone(g.els('p', { fill: 0, cam }), () => ({ o: 0.28, pen: 'g' }));
    const box = g.lie ? { z0: h - z, z1: h } : { z0: 0, z1: z };
    const lay = this.zs.filter((x) => x < z - 1e-6);
    const zs = g.lie ? lay.map((x) => h - x) : lay;
    const body = g.els('q', { ...box, cam, fill: 0.15, faces: { 0: { pen: 'b', fill: u < 1 && g.lie ? 0.3 : 0 }, 1: PrismFig.BASE, ...Object.fromEntries(g.b.map((_, i) => [i + 2, { pen: 'b' as Pen, fill: 0.13 }])) } });
    const S0 = g.at(inside(g.b, []), g.lie ? h : z, cam);
    return flat([ghost, body, g.layers('q', zs, { pen: 'b' }), S ? txt('S', S0, S, { pen: 'b', bold: true, size: 14 }) : null, cam === g.cam ? this.tall() : null, v ? this.volume(v) : null]);
  }
  private volume(v: string): El {
    const g = this.g;
    const c = inside(g.b, []);
    /* 側面のまんなかあたり（手前に見えている所） */
    const p = g.lie ? view3(g.p3([c[0] + (Math.max(...g.b.map((q) => q[0])) - c[0]) * 0.55, c[1]], g.h * 0.42), g.cam) : g.at([c[0], 0], g.h * 0.42);
    return txt('V', p, v, { pen: 'e', bold: true, size: 17, box: true });
  }
  /** 底面が、高さのぶんだけ積み重なる動き。from は直前の図 */
  stack(from: Scene, S: string): Shot {
    const alt = `${this.name}の底面が、高さのぶんだけ積み重なって、柱になった図`;
    const at = (u: number): Scene => put(this.f3, this.grow(u, S), alt);
    const g = this.g,
      face = from.els.some((e) => e.id === 'p-f1') && !from.els.some((e) => e.id === 'H');
    /* 正面から見た底面を、ねかせて見取図の向きにもどしてから、積み上げる */
    const first = face ? turning(from, at(0), g.face, g.cam, (cam) => this.grow(0, S, undefined, cam)) : cross(from, at(0));
    return { fig: at(1), tween: movie([[0.36, first], [0.64, (u) => at(ease(u))]]), ms: 2600 };
  }
  /** 積み重なっていく順の図（なぜ？の中で動かす） */
  grows(us: readonly number[], S: string): Scene[] {
    return us.map((u) => put(this.f3, this.grow(u, S), `${this.name}の底面が、高さのぶんだけ積み重なっていく図`));
  }
  /** ひらいていく順の図 */
  opens(ts: readonly number[]): Scene[] {
    return ts.map((t) => fit([netTube('n', this.g.b, this.g.h, t, this.cam, this.g.soft).els], `${this.name}の側面が、1つの長方形にひらいていく図`, { maxH: 190 }));
  }
  /** 積み重なった図に、体積の数字を書く */
  total(S: string, v: string): Scene {
    return put(this.f3, this.grow(1, S, v), `${this.name}の体積を書いた図`);
  }

  /* ---- 展開図 ---- */

  /** 展開図での寸法。底面は上の面、側面の長方形は、下の辺に底面の辺の長さ */
  netMarks(o: { base?: boolean; edges?: readonly (string | null)[]; h?: boolean; sum?: string; o?: number } = {}): El[] {
    const g = this.g,
      h = g.h;
    const L = this.lens();
    const out: El[] = [];
    if (o.base !== false) out.push(...this.marks((p) => [p[0], h + p[1]], { more: false, o: o.o, pre: 'n', size: 14 }).filter((e) => !e.id.startsWith('nfront')));
    const X = [0];
    L.forEach((v) => X.push(X[X.length - 1] + v));
    const W = X[X.length - 1];
    /* となりの数字と重なるときは、小さくする。それでも入らなければ、単位をはぶく（同じ図のほかの長さに cm と書いてある） */
    const at = (i: number): number => (X[i] + X[i + 1]) / 2,
      bare = (v: string): string => v.replace("'cm'", '');
    const ei = (o.edges ?? []).flatMap((v, i) => (v ? [i] : [])),
      px = 300 / W;
    const [size, cut] = ([[13, false], [12, false], [11, false], [13, true], [12, true], [11, true]] as const).find(([z, c]) => {
      const w = (i: number): number => wide(c ? bare(o.edges![i]!) : o.edges![i]!, z);
      return ei.every((i, k) => !k || (at(i) - at(ei[k - 1])) * px >= (w(i) + w(ei[k - 1])) / 2 + 3);
    }) ?? [10.5, true];
    if (o.edges)
      o.edges.forEach((v, i) => {
        if (v) out.push(txt(`ne${i}`, [at(i), 0], cut ? bare(v) : v, { dy: -11, pen: 'b', size, o: o.o }));
      });
    if (o.h !== false) out.push(dim('nh', [W, h], [W, 0], this.hv, { pen: 'c', off: 15, size: 14, o: o.o }));
    if (o.sum) out.push(dim('ns', [0, 0], [W, 0], o.sum, { pen: 'b', off: 15, size: 14, o: o.o }));
    return out;
  }
  lens(): number[] {
    const b = this.g.b,
      n = b.length;
    return b.map((p, i) => Math.hypot(b[(i + 1) % n][0] - p[0], b[(i + 1) % n][1] - p[1]));
  }
  /** ひらいた図。hi は注目する所：base 底面、side 側面、edge 側面の横の長さ、all ぜんぶ */
  net(o: { hi?: 'base' | 'side' | 'edge' | 'all'; edges?: readonly (string | null)[]; sum?: string; S?: string; A?: string } = {}): Scene {
    const g = this.g,
      n = netTube('n', g.b, g.h, 1, this.cam, g.soft);
    const hi = o.hi ?? 'all';
    const els = netTone(n.els, 'n', {
      base: { fill: hi === 'base' || hi === 'all' ? 0.36 : 0.08, o: hi === 'base' || hi === 'all' || hi === 'edge' ? 1 : 0.55 },
      side: { fill: hi === 'side' || hi === 'all' ? 0.26 : 0.07, o: hi === 'side' || hi === 'all' || hi === 'edge' ? 1 : 0.55 },
    });
    const L = this.lens(),
      W = L.reduce((s, v) => s + v, 0);
    /* おうぎ形では、中心角のまん中の、弧によった所（ななめの辺と重ならない） */
    const q = this.s.corner,
      k = !q ? 0 : q.deg < 50 ? 0.68 : 0.58;
    const c: P2 = q?.v ? [q.c[0] + q.r * k * Math.cos((q.deg / 2) * RAD), q.c[1] + q.r * k * Math.sin((q.deg / 2) * RAD)] : inside(g.b, [], 0.36);
    const edge =
      hi === 'edge'
        ? [seg('nE', [0, 0], [W, 0], { pen: 'b', w: 4 }), poly('nP', g.b.map((p): P2 => [p[0], -p[1]]), { pen: 'b', w: 4 })]
        : [];
    const alt = `${this.name}の展開図。上と下に底面が1つずつ、側面は1つの長い長方形`;
    /* 底面の面積を考えるときは、上の底面に近よる（ほかの所は、うすく残す） */
    if (hi === 'base' && !o.S) {
      const at = (p: P2): P2 => [p[0], g.h + p[1]];
      const mk = this.marks(at, { more: false, pre: 'n' });
      const all = frameOf([els]),
        near = frameOf([[...mk, poly('_', g.b.map(at))]], { minH: all.h, maxH: 200 });
      const s0 = 329 / (all.view.x1 - all.view.x0),
        s1 = 329 / (near.view.x1 - near.view.x0);
      return put(s1 > s0 * 2.6 ? frameOf([[...mk, poly('_', g.b.map(at))]], { minH: 150, maxS: s0 * 2.6 }) : near, [els, mk], alt);
    }
    const mk = this.netMarks({ base: false, edges: o.edges, sum: o.sum });
    return fit(
      [
        els,
        edge,
        mk,
        o.S ? [txt('nS', [c[0], g.h + c[1]], o.S, { pen: 'b', bold: true, size: 14 }), txt('nT', [c[0], -c[1]], o.S, { pen: 'b', bold: true, size: 14 })] : null,
        /* 側面が横に細長いときは、横の長さの数字と重ならないように、右へよせる */
        o.A ? txt('nA', [W * (o.sum && (g.h / W) * 300 < 58 ? 0.8 : 0.5), g.h * (o.sum && (g.h / W) * 300 < 58 ? 0.54 : 0.66)], o.A, { pen: 'a', bold: true, size: 16, box: true }) : null,
      ],
      alt,
    );
  }
  /** 立体がひらいて展開図になる動き */
  open(from: Scene, to: Scene): Shot {
    const g = this.g;
    const alt = `${this.name}がひらいて、展開図になっていくところ`;
    let f0 = frameIn(from);
    const at = (t: number): Scene => {
      const els = netTube('n', g.b, g.h, t, this.cam, g.soft).els;
      const fr = t >= 1 ? frameIn(to) : mixFrame(mixFrame(f0, frameOf([els]), ramp(t, 0, 0.3)), frameIn(to), ramp(t, 0.6, 1));
      /* 寸法は、ひらきおわるころに出てくる */
      const lab = ramp(t, 0.86, 1);
      const nid = new Set(els.map((e) => e.id));
      const last = lab > 0 ? to.els.filter((e) => !nid.has(e.id)).map((e) => ({ ...e, o: (e.o ?? 1) * lab })) : [];
      const tuned = els.map((e) => {
        const z = to.els.find((x) => x.id === e.id);
        return z && z.k === 'poly' && e.k === 'poly' ? { ...e, fill: lerp(e.fill ?? 0.16, z.fill ?? 0.16, t), o: lerp(1, z.o ?? 1, t) } : e;
      });
      return put(t >= 1 ? fr : ensure(fr, tuned), [tuned, last as El[]], alt);
    };
    if (!g.lie) return { fig: to, tween: movie([[0.16, cross(from, at(0))], [0.84, (u) => (u >= 1 ? to : at(ease(u)))]]), ms: 2600 };
    /* 横にたおれた柱は、まず立ててから、ひらく */
    const f00 = f0;
    const roll = (u: number): Scene => {
      const phi = lerp(90, 0, u);
      const cam: Cam = { yaw: lerp(CAML.yaw, this.cam.yaw, u), pitch: lerp(CAML.pitch, this.cam.pitch, u) };
      const els = g.els('r', { phi, cam, pen: 'a', fill: 0.14, faces: { 0: { pen: 'b', fill: 0.2 }, 1: { pen: 'b', fill: 0.24 } } });
      return put(ensure(mixFrame(f00, frameOf([els]), ramp(u, 0, 0.4)), els), els, `${this.name}を立てているところ`);
    };
    f0 = frameIn(roll(1));
    return { fig: to, tween: movie([[0.12, cross(from, roll(0))], [0.26, (u) => roll(ease(u))], [0.08, cross(roll(1), at(0))], [0.54, (u) => (u >= 1 ? to : at(ease(u)))]]), ms: 3400 };
  }
}

/** 多角形の中で、辺や寸法の線からいちばんはなれた点（文字を置くのによい場所） */
export function inside(b: readonly P2[], marks: readonly Mark[], wide: number = 0.62): P2 {
  const xs = b.map((p) => p[0]),
    ys = b.map((p) => p[1]);
  const x0 = Math.min(...xs),
    x1 = Math.max(...xs),
    y0 = Math.min(...ys),
    y1 = Math.max(...ys);
  const segs: [P2, P2][] = [...b.map((p, i): [P2, P2] => [p, b[(i + 1) % b.length]]), ...marks.filter((m) => m.inner).map((m): [P2, P2] => [m.a, m.b])];
  const isIn = (p: P2): boolean => {
    let c = false;
    b.forEach((u, i) => {
      const v = b[(i + 1) % b.length];
      if (u[1] > p[1] !== v[1] > p[1] && p[0] < ((v[0] - u[0]) * (p[1] - u[1])) / (v[1] - u[1]) + u[0]) c = !c;
    });
    return c;
  };
  let best: P2 = [(x0 + x1) / 2, (y0 + y1) / 2],
    bs = -1;
  for (let i = 1; i < 24; i++)
    for (let j = 1; j < 24; j++) {
      const p: P2 = [lerp(x0, x1, i / 24), lerp(y0, y1, j / 24)];
      if (!isIn(p)) continue;
      let m = 1e9;
      for (const [u, v] of segs) {
        const d = sub(v, u),
          L2 = d[0] * d[0] + d[1] * d[1] || 1;
        const t = clamp(((p[0] - u[0]) * d[0] + (p[1] - u[1]) * d[1]) / L2, 0, 1);
        const q = add(u, mul(d, t));
        /* 文字は横に長いので、横のはなれ方は少しわりびく（小さい図ほど、大きくわりびく） */
        m = Math.min(m, Math.hypot((p[0] - q[0]) * wide, p[1] - q[1]));
      }
      if (m > bs + 1e-9) {
        bs = m;
        best = p;
      }
    }
  return best;
}
