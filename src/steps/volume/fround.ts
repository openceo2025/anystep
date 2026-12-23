/* まるい立体（円柱・円錐・球）の図。見取図・底面を真上から見た図・積み上がる動き・とかす動き・ひらく動き。 */
import { RAD } from '../../figure/geom.ts';
import { ang } from '../../figure/scene.ts';
import { qnum, type Rat } from './base.ts';
import type { Shot } from './fprism.ts';
import {
  CAMR,
  TOP,
  arc,
  ball,
  beside,
  clamp,
  cross,
  curve,
  dim,
  dotp,
  ease,
  edgeR,
  ensure,
  fit,
  frameIn,
  frameOf,
  lerp,
  levels,
  mixFrame,
  movie,
  netCone,
  netCyl,
  netTone,
  put,
  ramp,
  rings,
  round,
  seg,
  tone,
  turning,
  txt,
  type Cam,
  type El,
  type Frame,
  type P2,
  type Scene,
} from './figs.ts';

const SP = Math.sin(CAMR.pitch * RAD),
  CP = Math.cos(CAMR.pitch * RAD);
/** 図の中での半径（どの問題でも同じ大きさ） */
export const RR = 3;
export const BASE = { pen: 'b' as const, fill: 0.34 };

/** まがった線を、だんだん別のまがり方にする。はじめの曲がり k0 から k1 へ（曲がり ＝ 1 ÷ 半径。上に曲がるのが正）。長さは変わらない */
export function bendLine(id: string, at: P2, len: number, k: number, o: Parameters<typeof curve>[2] = {}): El {
  const n = 60;
  return curve(
    id,
    Array.from({ length: n + 1 }, (_, i): P2 => {
      const s = -len / 2 + (len * i) / n;
      return Math.abs(k) < 1e-6 ? [at[0] + s, at[1]] : [at[0] + Math.sin(k * s) / k, at[1] + (1 - Math.cos(k * s)) / k];
    }),
    { w: 4, pen: 'b', enter: 'none', ...o },
  );
}

/** 真上から見た底面の図か（高さや母線の寸法が無い） */
const isFace = (s: Scene): boolean => !s.els.some((e) => /^(hh|hl|ll)$/.test(e.id));

/* ---- 円柱 ---- */

export interface CylLab {
  r?: string;
  /** 直径が分かっているとき */
  d?: string;
  h?: string;
}
export class CylFig {
  readonly R = RR;
  readonly H: number;
  readonly lab: CylLab;
  private readonly zs: number[];
  constructor(r: Rat, h: Rat, lab: CylLab) {
    this.H = 2 * RR * clamp(qnum(h) / (2 * qnum(r)), 0.36, 1.45);
    this.lab = lab;
    this.zs = levels(qnum(h), this.H);
  }
  get top(): P2 {
    return [0, this.H * CP];
  }
  /** 半径（直径）の線と、高さの寸法 */
  labels(o: { r?: boolean; h?: boolean; half?: boolean } = {}): El[] {
    const { R, top: t, lab } = this;
    const out: El[] = [];
    if (o.r !== false) {
      if (lab.d && !o.half) out.push(seg('rl', [t[0] - R, t[1]], [t[0] + R, t[1]], { pen: 'b', w: 2.4 }), dotp('o', t, { r: 3, pen: 'b' }), txt('rt', t, lab.d, { pen: 'b', dy: -11 }));
      else out.push(seg('rl', t, [t[0] + R, t[1]], { pen: 'b', w: 2.4 }), dotp('o', t, { r: 3, pen: 'b' }), txt('rt', [t[0] + R / 2, t[1]], lab.r ?? 'r', { pen: 'b', dy: -11 }));
    }
    if (o.h !== false) out.push(dim('hh', [R, t[1]], [R, 0], lab.h ?? 'h', { pen: 'c', off: 18 }));
    return out;
  }
  private fr?: Frame;
  get f3(): Frame {
    this.fr ??= frameOf([[...round('c', this.R, this.R, this.H), ...this.labels()]]);
    return this.fr;
  }
  start(o: { half?: boolean } = {}): Scene {
    return put(this.f3, [round('c', this.R, this.R, this.H), this.labels(o)], '円柱の見取図。底面の半径と高さが書いてある');
  }
  /** 底面積だけが分かっている図 */
  given(S: string): Scene {
    return put(this.f3, [round('c', this.R, this.R, this.H, { top: BASE }), this.labels({ r: false }), txt('S', this.top, S, { pen: 'b', bold: true, size: 15 })], '円柱の見取図。底面積と高さが書いてある');
  }
  bases(): Scene {
    return put(this.f3, [round('c', this.R, this.R, this.H, { base: { pen: 'b', fill: 0.24 }, top: BASE }), this.labels({ half: true })], '円柱の、上と下の円に色をつけた図');
  }
  face(o: { area?: string } = {}): Scene {
    const { R, lab } = this;
    const els = [...round('c', R, R, this.H, { cam: TOP, top: BASE }), seg('rl', [0, 0], [R, 0], { pen: 'b', w: 2.6 }), dotp('o', [0, 0], { r: 3.5, pen: 'b' }), txt('rt', [R / 2, 0], lab.r ?? 'r', { pen: 'b', dy: -12, size: 16 })];
    return fit([els, o.area ? txt('S', [0, -R * 0.45], o.area, { pen: 'b', bold: true, size: 17 }) : null], `底面の円を、真上から見た図${o.area ? '。面積を書いてある' : ''}`, { maxH: 196 });
  }
  /** 見取図から、真上から見た向きへ */
  toFace(from: Scene, o: { area?: string } = {}): Shot {
    const { R, H } = this,
      to = this.face(o);
    return { fig: to, tween: turning(from, to, CAMR, TOP, (cam) => round('c', R, R, H, { cam, top: BASE })), ms: 1100 };
  }
  grow(u: number, S: string | null, v?: string, cam: Cam = CAMR): El[] {
    const { R, H } = this,
      z = Math.max(1e-3, H * u);
    const now = cam === CAMR;
    return [
      ...tone(round('g', R, R, H, { cam, side: { fill: 0 }, top: { fill: 0 } }), () => ({ o: 0.28, pen: 'g' })),
      ...round('c', R, R, z, { cam, side: { pen: 'b', fill: 0.14 }, top: BASE }),
      ...rings('c', R, this.zs.filter((x) => x < z - 1e-6)),
      ...(S ? [txt('S', [0, z * CP - (now ? 0 : R * 0.45 * ramp(cam.pitch, 20, 90))], S, { pen: 'b', bold: true, size: 15 })] : []),
      ...(now ? this.labels({ r: false }) : []),
      ...(v ? [txt('V', [0, H * CP * 0.36], v, { pen: 'e', bold: true, size: 18, box: true })] : []),
    ];
  }
  stack(from: Scene, S: string): Shot {
    const alt = '底面の円が、高さのぶんだけ積み重なって、円柱になった図';
    const at = (u: number): Scene => put(this.f3, this.grow(u, S), alt);
    const first = isFace(from) ? turning(from, at(0), TOP, CAMR, (cam) => this.grow(0, S, undefined, cam)) : cross(from, at(0));
    return { fig: at(1), tween: movie([[0.36, first], [0.64, (u) => at(ease(u))]]), ms: 2600 };
  }
  grows(us: readonly number[], S: string): Scene[] {
    return us.map((u) => put(this.f3, this.grow(u, S), '底面の円が、高さのぶんだけ積み重なっていく図'));
  }
  total(S: string, v: string): Scene {
    return put(this.f3, this.grow(1, S, v), '円柱の体積を書いた図');
  }
  /** 円柱がひらいていく順の図 */
  opens(ts: readonly number[]): Scene[] {
    return ts.map((t) => fit([netCyl('n', this.R, this.H, t).els], '円柱の側面が、長方形にひらいていく図', { maxH: 190 }));
  }
  /** 底面の円周がまっすぐになって、長方形の横に重なっていく順の図 */
  rolls(us: readonly number[], c: string): Scene[] {
    const to = this.net({ hi: 'edge', c });
    return us.map((u) => {
      const els = to.els.map((e) => (e.id === 'nE' ? bendLine('nE', [0, this.H], 2 * Math.PI * this.R, (1 - u) / this.R) : e)).filter((e) => u > 0.99 || e.id !== 'nc');
      return put(frameOf([els], { maxH: 200 }), els, '底面の円周をまっすぐにのばすと、側面の長方形の横の長さにぴったり重なる図');
    });
  }

  /* 展開図 */
  net(o: { hi?: 'base' | 'side' | 'edge' | 'all'; S?: string; A?: string; c?: string } = {}): Scene {
    const { R, H, lab } = this,
      hi = o.hi ?? 'all';
    const n = netCyl('n', R, H, 1);
    const b = hi === 'base' || hi === 'all',
      s = hi === 'side' || hi === 'all';
    const els = netTone(n.els, 'n', { base: { fill: b ? 0.36 : 0.08, o: b || hi === 'edge' ? 1 : 0.55 }, side: { fill: s ? 0.26 : 0.06, o: s || hi === 'edge' ? 1 : 0.55 } });
    const c1 = n.at.a,
      c2 = n.at.b,
      W = Math.PI * R;
    const out: El[] = [...els];
    if (o.S) out.push(txt('nS', c1, o.S, { pen: 'b', bold: true, size: 15 }), txt('nT', c2, o.S, { pen: 'b', bold: true, size: 15 }));
    else if (hi !== 'side') out.push(seg('rl', c1, [c1[0] + R, c1[1]], { pen: 'b', w: 2.2 }), dotp('o', c1, { r: 3, pen: 'b' }), txt('rt', [c1[0] + R / 2, c1[1]], lab.r ?? 'r', { pen: 'b', dy: -10, size: 14 }));
    if (hi !== 'base' || o.S) out.push(dim('hh', [W, H], [W, 0], lab.h ?? 'h', { pen: 'c', off: 15, size: 14 }));
    if (hi === 'edge') out.push(bendLine('nE', [0, H], 2 * W, 0));
    if (o.c) out.push(txt('nc', [(R + W) / 2, H], o.c, { pen: 'b', dy: -14, size: 15, bold: hi === 'edge' }));
    if (o.A) out.push(txt('nA', [0, H * 0.5], o.A, { pen: 'a', bold: true, size: 17 }));
    return fit(out, '円柱の展開図。側面は長方形で、上と下に円が1つずつ');
  }
  open(from: Scene, to: Scene): Shot {
    const f0 = frameIn(from);
    const at = (t: number): Scene => openAt((q) => netCyl('n', this.R, this.H, q).els, t, f0, to, '円柱の側面がひらいて、展開図になっていくところ');
    return { fig: to, tween: movie([[0.16, cross(from, at(0))], [0.84, (u) => (u >= 1 ? to : at(ease(u)))]]), ms: 2600 };
  }
  /** 底面の円周が、まっすぐのびて、長方形の横にぴったり重なる動き */
  roll(from: Scene, c: string): Shot {
    const to = this.net({ hi: 'edge', c });
    const { R, H } = this;
    const at = (u: number): Scene => {
      const els = to.els.map((e) => (e.id === 'nE' ? bendLine('nE', [0, H], 2 * Math.PI * R, (1 - u) / R) : e.id === 'nc' ? { ...e, o: ramp(u, 0.8, 1) } : e));
      return put(frameOf([els]), els, to.alt);
    };
    return { fig: to, tween: movie([[0.2, cross(from, at(0))], [0.8, (u) => at(ease(u))]]), ms: 2200 };
  }
}
/** ひらく途中の1コマ。寸法は、ひらきおわるころに出てくる */
export function openAt(net: (t: number) => El[], t: number, f0: Frame, to: Scene, alt: string): Scene {
  const els = net(t);
  const fr = t >= 1 ? frameIn(to) : mixFrame(mixFrame(f0, frameOf([els]), ramp(t, 0, 0.3)), frameIn(to), ramp(t, 0.6, 1));
  const lab = ramp(t, 0.86, 1);
  const nid = new Set(els.map((e) => e.id)),
    Z = new Map(to.els.map((e) => [e.id, e]));
  const last = lab > 0 ? to.els.filter((e) => !nid.has(e.id)).map((e) => ({ ...e, o: (e.o ?? 1) * lab })) : [];
  const tuned = els.map((e) => {
    const z = Z.get(e.id);
    return z && z.k === 'poly' && e.k === 'poly' ? { ...e, ...(e.open ? {} : { fill: lerp(e.fill ?? 0.16, z.fill ?? 0.16, t) }), o: lerp(1, z.o ?? 1, t) } : e;
  });
  return put(t >= 1 ? fr : ensure(fr, tuned), [tuned, last as El[]], alt);
}

/* ---- 円錐 ---- */

export interface ConeLab {
  r?: string;
  d?: string;
  h?: string;
  l?: string;
}
export class ConeFig {
  readonly R = RR;
  readonly H: number;
  readonly L: number;
  /** 展開図の母線。見取図は細長くなりすぎないように止めるが、展開図は、おうぎ形の中心角が書いてある数と合うようにする */
  readonly N: number;
  readonly lab: ConeLab;
  private readonly zs: number[];
  constructor(r: Rat, h: Rat | null, l: Rat | null, lab: ConeLab) {
    const R = RR,
      k = l ? qnum(l) / qnum(r) : null;
    const H = h ? (R * qnum(h)) / qnum(r) : R * Math.sqrt(Math.max(0.05, k! * k! - 1));
    this.H = clamp(H, R * 0.7, R * 2.5);
    this.L = Math.hypot(R, this.H);
    this.N = clamp(Math.hypot(R, H), R * 1.09, R * 6);
    this.lab = lab;
    this.zs = h ? levels(qnum(h), this.H, 8) : levels(6, this.H);
  }
  labels(o: { r?: boolean; h?: boolean; l?: boolean; half?: boolean } = {}): El[] {
    const { R, H, lab } = this,
      a: P2 = [0, H * CP];
    const out: El[] = [];
    if (o.h !== false && lab.h) out.push(seg('hl', a, [0, 0], { pen: 'c', dash: true, w: 1.8 }), ang('ha', a, [0, 0], [R, 0], { right: true, r: 8, w: 1.3, pen: 'c' }), txt('ht', [0, H * CP * (H > R * 1.7 ? 0.3 : 0.4)], lab.h, { pen: 'c', dx: -23 }));
    if (o.r !== false) {
      if (lab.d && !o.half) out.push(seg('rl', [-R, 0], [R, 0], { pen: 'b', w: 2.4 }), dotp('o', [0, 0], { r: 3, pen: 'b' }), txt('rt', [0, 0], lab.d, { pen: 'b', dy: 12 }));
      else out.push(seg('rl', [0, 0], [R, 0], { pen: 'b', w: 2.4 }), dotp('o', [0, 0], { r: 3, pen: 'b' }), txt('rt', [R / 2, 0], lab.r ?? 'r', { pen: 'b', dy: 11 }));
    }
    if (o.l !== false && lab.l) {
      const [t, b] = edgeR(R, 0, H);
      out.push(seg('ll', t, b, { pen: 'd', w: 2.6 }), beside('lt', t, b, lab.l, 22, { pen: 'd', at: 0.46 }));
    }
    return out;
  }
  private fr?: Frame;
  get f3(): Frame {
    this.fr ??= frameOf([[...round('c', this.R, 0, this.H), ...this.labels()], ...(this.lab.h ? [round('g', this.R, this.R, this.H)] : [])]);
    return this.fr;
  }
  private fr0?: Frame;
  get f0(): Frame {
    this.fr0 ??= frameOf([[...round('c', this.R, 0, this.H), ...this.labels()]]);
    return this.fr0;
  }
  start(o: { half?: boolean } = {}): Scene {
    return put(this.f0, [round('c', this.R, 0, this.H), this.labels(o)], '円錐の見取図。底面の半径・高さ・母線が書いてある');
  }
  /** 底面積だけが分かっている図 */
  given(S: string): Scene {
    return put(this.f0, [round('c', this.R, 0, this.H, { base: BASE }), this.labels({ r: false, l: false }), txt('S', [0, -this.R * SP * 0.48], S, { pen: 'b', bold: true, size: 15 })], '円錐の見取図。底面積と高さが書いてある');
  }
  /** 同じ底面・同じ高さの円柱を重ねる */
  ghost(o: { hi?: boolean } = {}): Scene {
    const { R, H } = this;
    return put(this.f3, [tone(round('g', R, R, H, { side: { fill: 0.04, pen: 'g' }, top: { fill: 0.06, pen: 'g' } }), (id) => ({ pen: 'g', o: id === 'g-bt' || id === 'g-bb' ? 0 : 0.8 })), round('c', R, 0, H, { side: { pen: 'a', fill: 0.22 }, base: { pen: 'b', fill: 0.3 } }), this.labels({ l: false, r: o.hi !== true, half: true })], '円錐と、同じ底面・同じ高さの円柱を重ねた図');
  }
  face(o: { area?: string } = {}): Scene {
    const { R, lab } = this;
    const els = [...round('c', R, 0, this.H, { cam: TOP, base: BASE, side: { fill: 0 } }).filter((e) => e.id !== 'c-l' && e.id !== 'c-r'), seg('rl', [0, 0], [R, 0], { pen: 'b', w: 2.6 }), dotp('o', [0, 0], { r: 3.5, pen: 'b' }), txt('rt', [R / 2, 0], lab.r ?? 'r', { pen: 'b', dy: -12, size: 16 })];
    return fit([els, o.area ? txt('S', [0, -R * 0.45], o.area, { pen: 'b', bold: true, size: 17 }) : null], `底面の円を、真上から見た図${o.area ? '。面積を書いてある' : ''}`, { maxH: 196 });
  }
  /** 見取図から、真上から見た向きへ */
  toFace(from: Scene, o: { area?: string } = {}): Shot {
    const { R, H } = this,
      to = this.face(o);
    return { fig: to, tween: turning(from, to, CAMR, TOP, (cam) => tone(round('c', R, 0, H, { cam, base: BASE, side: { fill: 0 } }), (id) => (id === 'c-l' || id === 'c-r') && { o: 1 - ramp(cam.pitch, 45, 80) })), ms: 1100 };
  }
  /** 円柱の体積（底面積×高さ）を積み上げた図の上に、円錐を重ねる */
  private column(u: number, S: string, cam: Cam = CAMR): El[] {
    const { R, H } = this,
      z = Math.max(1e-3, H * u),
      now = cam === CAMR,
      q = ramp(cam.pitch, 20, 90);
    return [
      ...tone(round('g', R, R, H, { cam, side: { fill: 0 }, top: { fill: 0 } }), () => ({ o: 0.3, pen: 'g' })),
      ...round('q', R, R, z, { cam, side: { pen: 'b', fill: 0.12 }, top: { pen: 'b', fill: 0.3 }, pen: 'b', w: 1.4 }),
      ...rings('q', R, this.zs.filter((x) => x < z - 1e-6), { o: 0.4 }),
      ...tone(round('c', R, 0, H, { cam, side: { pen: 'a', fill: 0.1 } }), (id) => !now && (id === 'c-l' || id === 'c-r') && { o: 1 - ramp(cam.pitch, 45, 80) }),
      txt('S', [-R * 0.46 * (1 - q), z * CP - R * 0.45 * q], S, { pen: 'b', bold: true, size: 15 }),
      ...(this.lab.h && now ? [dim('hh', [R, H * CP], [R, 0], this.lab.h, { pen: 'c', off: 17 })] : []),
    ];
  }
  /** 底面を、高さのぶんだけ積み重ねて、まず円柱の体積を考える */
  stack(from: Scene, S: string): Shot {
    const alt = '円錐と同じ底面の円を、同じ高さまで積み重ねた円柱の中に、円錐が入っている図';
    const f = frameOf([this.column(1, S)]);
    const at = (u: number): Scene => put(f, this.column(u, S), alt);
    const first = isFace(from) ? turning(from, at(0), TOP, CAMR, (cam) => this.column(0, S, cam)) : cross(from, at(0));
    return { fig: at(1), tween: movie([[0.36, first], [0.64, (u) => at(ease(u))]]), ms: 2600 };
  }
  /** 円錐をとかして円柱に入れると、高さが3分の1の所まで来る（体積はずっと同じまま、上の半径だけが広がる） */
  melt(from: Scene, v?: string): Shot {
    const { R, H } = this;
    const f = frameOf([[...round('g', R, R, H), dim('hh', [R, H * CP], [R, 0], this.lab.h ?? 'h', { pen: 'c', off: 17 }), txt('_', [-R, H / 6], '[1/3]', { dx: -20 })]]);
    const base = (k: number, last: number): El[] => {
      const h = H / (1 + k + k * k);
      return [
        ...tone(round('g', R, R, H, { side: { fill: 0.03, pen: 'g' }, top: { fill: 0.05, pen: 'g' } }), () => ({ pen: 'g', o: 0.75 })),
        ...round('c', R, R * k, h, { side: { pen: 'a', fill: 0.34 }, ...(k > 0 ? { top: { pen: 'a', fill: 0.3 } } : {}) }),
        ...(last > 0 ? [arc('t1', [0, (H * CP) / 3], R, 180, 360, { ry: R * SP, pen: 'g', w: 1.2, o: last }), arc('t2', [0, (H * CP * 2) / 3], R, 180, 360, { ry: R * SP, pen: 'g', w: 1.2, o: last }), txt('t3', [-R, (H * CP) / 6], '[1/3]', { dx: -17, pen: 'a', bold: true, size: 16, o: last })] : []),
        ...(this.lab.h ? [dim('hh', [R, H * CP], [R, 0], this.lab.h, { pen: 'c', off: 17 })] : []),
        ...(v && last > 0 ? [txt('V', [0, (H * CP) / 6 - R * SP], v, { pen: 'e', bold: true, size: 17, box: true, o: last })] : []),
      ];
    };
    const alt = '円錐を同じ体積のまま、円柱の形にすると、円柱の下の3分の1になる図';
    const at = (u: number): Scene => put(f, base(ease(ramp(u, 0, 0.8)), ramp(u, 0.8, 1)), alt);
    return { fig: at(1), tween: movie([[0.18, cross(from, at(0))], [0.82, at]]), ms: 2600 };
  }

  /* 展開図 */
  net(o: { hi?: 'base' | 'side' | 'edge' | 'all'; S?: string; A?: string; c?: string; ang?: string; cir?: string } = {}): Scene {
    const { R, N: L, lab } = this,
      hi = o.hi ?? 'all';
    const n = netCone('n', R, L, 1);
    const b = hi === 'base' || hi === 'all',
      s = hi === 'side' || hi === 'all';
    const els = netTone(n.els, 'n', { base: { fill: b ? 0.36 : 0.08, o: b || hi === 'edge' ? 1 : 0.55 }, side: { fill: s ? 0.26 : 0.06, o: s || hi === 'edge' ? 1 : 0.55 } });
    const { a, p0, p1, m, b: c } = n.at;
    const out: El[] = [...els];
    if (o.S) out.push(txt('nS', c, o.S, { pen: 'b', bold: true, size: 15 }));
    else if (hi !== 'side' || !o.A) out.push(seg('rl', c, [c[0] + R, c[1]], { pen: 'b', w: 2.2 }), dotp('o', c, { r: 3, pen: 'b' }), txt('rt', [c[0] + R / 2, c[1]], lab.r ?? 'r', { pen: 'b', dy: -10, size: 14 }));
    if (lab.l) out.push(seg('ll', a, p1, { pen: 'd', w: 2.6 }), beside('lt', a, p1, lab.l, p1[1] > a[1] ? -13 : 14, { pen: 'd', size: 14, at: 0.55 }));
    if (hi === 'edge') out.push(bendLine('nE', m, 2 * Math.PI * R, 1 / L));
    if (o.c) out.push(txt('nc', [m[0] - L * Math.sin(0.62), a[1] - L * Math.cos(0.62)], o.c, { pen: 'b', dx: -18, dy: 13, size: 15, bold: hi === 'edge' }));
    if (o.cir) out.push(txt('nr', [c[0] - R * 0.72, c[1] - R * 0.72], o.cir, { pen: 'b', dx: -20, dy: 8, size: 14 }));
    if (o.ang) {
      const g0 = Math.atan2(p0[1] - a[1], p0[0] - a[0]) / RAD;
      const sw = (360 * R) / L;
      out.push({ k: 'ang', id: 'ng', c: a, a0: g0 < 0 ? g0 + 360 : g0, a1: (g0 < 0 ? g0 + 360 : g0) + sw, r: 15, pen: 'e', w: 2, enter: 'fade' }, txt('ngt', a, o.ang, { pen: 'e', ...(sw > 225 ? { dx: -34, dy: 8 } : { dy: 29 }), size: 14, bold: true }));
    }
    if (o.A) out.push(txt('nA', [a[0], a[1] - L * 0.6], o.A, { pen: 'a', bold: true, size: 16 }));
    return fit(out, '円錐の展開図。側面はおうぎ形で、半径は母線。下に底面の円が1つ');
  }
  open(from: Scene, to: Scene): Shot {
    const f0 = frameIn(from);
    const at = (t: number): Scene => openAt((q) => netCone('n', this.R, lerp(this.L, this.N, q), q).els, t, f0, to, '円錐の側面がひらいて、おうぎ形になっていくところ');
    return { fig: to, tween: movie([[0.16, cross(from, at(0))], [0.84, (u) => (u >= 1 ? to : at(ease(u)))]]), ms: 2600 };
  }
  opens(ts: readonly number[]): Scene[] {
    return ts.map((t) => fit([netCone('n', this.R, lerp(this.L, this.N, t), t).els], '円錐の側面が、おうぎ形にひらいていく図', { maxH: 190 }));
  }
  rolls(us: readonly number[], c: string): Scene[] {
    const to = this.net({ hi: 'edge', c }),
      m = netCone('n', this.R, this.N, 1).at.m;
    return us.map((u) => {
      const els = to.els.map((e) => (e.id === 'nE' ? bendLine('nE', m, 2 * Math.PI * this.R, lerp(-1 / this.R, 1 / this.N, u)) : e)).filter((e) => u > 0.99 || e.id !== 'nc');
      return put(frameOf([els], { maxH: 200 }), els, '底面の円周が、おうぎ形の弧にぴったり重なる図');
    });
  }
  /** 底面の円周が、おうぎ形の弧にぴったり重なる動き */
  roll(from: Scene, c: string, o: { ang?: string } = {}): Shot {
    const to = this.net({ hi: 'edge', c, ...o });
    const m = netCone('n', this.R, this.N, 1).at.m;
    const at = (u: number): Scene => {
      const els = to.els.map((e) => (e.id === 'nE' ? bendLine('nE', m, 2 * Math.PI * this.R, lerp(-1 / this.R, 1 / this.N, u)) : e.id === 'nc' ? { ...e, o: ramp(u, 0.8, 1) } : e));
      return put(frameOf([els]), els, to.alt);
    };
    return { fig: to, tween: movie([[0.2, cross(from, at(0))], [0.8, (u) => at(ease(u))]]), ms: 2200 };
  }
}

/* ---- 球 ---- */

export interface BallLab {
  r?: string;
  d?: string;
}
export class BallFig {
  readonly R = RR;
  readonly half: boolean;
  readonly lab: BallLab;
  constructor(half: boolean, lab: BallLab) {
    this.half = half;
    this.lab = lab;
  }
  labels(o: { half?: boolean } = {}): El[] {
    const { R, lab } = this;
    if (lab.d && !o.half) return [seg('rl', [-R, 0], [R, 0], { pen: 'b', w: 2.4 }), dotp('o', [0, 0], { r: 3, pen: 'b' }), txt('rt', [0, 0], lab.d, { pen: 'b', dy: this.half ? 12 : -12, size: 16 })];
    return [seg('rl', [0, 0], [R, 0], { pen: 'b', w: 2.4 }), dotp('o', [0, 0], { r: 3, pen: 'b' }), txt('rt', [R / 2, 0], lab.r ?? 'r', { pen: 'b', dy: this.half ? 11 : -12, size: 16 })];
  }
  body(o: { flat?: boolean; side?: boolean; full?: boolean } = {}): El[] {
    return ball('b', this.R, { ...(this.half && !o.full ? { half: 'up' as const } : {}), ...(o.side ? { side: { pen: 'a', fill: 0.3 } } : {}), ...(o.flat ? { flat: BASE } : {}) });
  }
  private get f0(): Frame {
    return frameOf([[...this.body(), ...this.labels()]], { maxH: 212 });
  }
  start(o: { half?: boolean } = {}): Scene {
    return put(this.f0, [this.body(), this.labels(o)], `${this.half ? '半球' : '球'}の見取図。半径が書いてある`);
  }
  /** もとの球を、うすく重ねる（半球のとき） */
  whole(): Scene {
    const f = frameOf([ball('b', this.R)], { maxH: 212 });
    return put(f, [this.half ? tone(ball('w', this.R, { half: 'down', back: 'none' }), () => ({ o: 0.35, pen: 'g' })) : null, this.half ? this.body({ side: true }) : this.body({ side: true }), this.labels({ half: true })], '球の見取図');
  }
  /** ぴったり入る円柱。lv は、水の深さ（円柱の高さの何倍か）。side で、側面に色をつける */
  can(o: { lv?: number; side?: boolean; ball?: boolean; lab?: string; hLab?: string; v?: string } = {}): Scene {
    const { R } = this,
      z: readonly [number, number, number] = [0, 0, -R];
    const f = frameOf([[...round('g', R, R, 2 * R, { at: z }), dim('ch', [R, R * CP], [R, -R * CP], o.hLab ?? "2'r'", { off: 18 }), txt('_', [-R, 0], '[2/3]', { dx: -22 })]]);
    const lv = o.lv ?? 0;
    return put(
      f,
      [
        lv > 0 ? round('w', R, R, 2 * R * lv, { at: z, side: { pen: 'a', fill: 0.3 }, top: { pen: 'a', fill: 0.24 }, w: 1.2, pen: 'a' }).map((e): El => ({ ...e, enter: 'fade' })) : null,
        round('g', R, R, 2 * R, { at: z, side: o.side ? { pen: 'c', fill: 0.22 } : { fill: 0.03, pen: 'g' }, top: { fill: o.side ? 0 : 0.05, pen: 'g' }, pen: o.side ? 'c' : 'g' }),
        o.ball === false ? null : ball('b', R, { side: { pen: 'a', fill: o.side ? 0.28 : 0.2 } }),
        o.hLab ? dim('ch', [R, R * CP], [R, -R * CP], o.hLab, { pen: 'c', off: 18 }) : null,
        o.lab ? txt('cl', [-R, (2 * R * lv * CP) / 2 - R * CP], o.lab, { pen: 'a', bold: true, dx: -20, size: 16 }) : null,
        o.v ? txt('V', [0, 0], o.v, { pen: 'e', bold: true, size: 18, box: true }) : null,
        o.ball === false || o.v ? null : this.labels({ half: true }),
      ],
      '球が、ちょうど入る円柱の中に入っている図',
    );
  }
  /** 答えを書いた図 */
  total(v: string, o: { flat?: boolean; side?: boolean } = {}): Scene {
    return put(this.f0, [this.body({ side: o.side ?? true, flat: o.flat }), txt('V', [0, this.half ? this.R * 0.55 : 0], v, { pen: 'e', bold: true, size: 19, box: true })], `${this.half ? '半球' : '球'}に、求めた大きさを書いた図`);
  }
}
