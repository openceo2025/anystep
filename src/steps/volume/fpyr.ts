/* 角錐（正四角錐・三角錐）の図。見取図・底面を真上から見た図・同じ底面と高さの柱・とかす動き・ひらく動き。 */
import { ang } from '../../figure/scene.ts';
import { prism, solidEls } from '../../figure/solid.ts';
import type { Shot } from './fprism.ts';
import { openAt } from './fround.ts';
import {
  CAM3,
  TOP,
  beside,
  centroid,
  clamp,
  cross,
  dim,
  ease,
  fit,
  frameIn,
  frameOf,
  frusEls,
  leftBy,
  lerp,
  meltH,
  movie,
  netPyr,
  netTone,
  put,
  pyrEls,
  ramp,
  scaleOf,
  seg,
  tone,
  turning,
  txt,
  view3,
  wide,
  type Cam,
  type El,
  type Frame,
  type P2,
  type P3,
  type Scene,
} from './figs.ts';

const side = (p: P2, q: P2): number => Math.hypot(p[0] - q[0], p[1] - q[1]);
export interface PyrLab {
  /** 底面の辺（0→1）の長さ */
  a?: string;
  /** 底面のもう1つの辺（1→2）の長さ。省くと a と同じ */
  b?: string;
  /** 底面の三角形の高さ（三角錐のとき） */
  hb?: string;
  /** 錐の高さ */
  h?: string;
  /** 側面の三角形の高さ */
  l?: string;
}
export class PyrFig {
  readonly name: string;
  readonly b: P2[];
  readonly H: number;
  readonly lab: PyrLab;
  readonly apex: P3;
  readonly cam: Cam;
  /** b は底面（図の大きさ。0→1 が手前）、H は図の中の高さ。頂点は底面の重心の真上 */
  constructor(name: string, b: readonly P2[], H: number, lab: PyrLab) {
    this.name = name;
    const g = centroid(b);
    this.b = b.map((p): P2 => [p[0] - g[0], p[1] - g[1]]);
    this.H = H;
    this.lab = lab;
    this.apex = [0, 0, H];
    this.cam = b.length === 3 ? { yaw: -16, pitch: 24 } : CAM3;
  }
  private at(p: P2, z: number = 0, cam: Cam = this.cam): P2 {
    return view3([p[0], p[1], z], cam);
  }
  private get foot(): P2 {
    return [(this.b[0][0] + this.b[1][0]) / 2, (this.b[0][1] + this.b[1][1]) / 2];
  }
  labels(o: { a?: boolean; h?: boolean; l?: boolean } = {}): El[] {
    const { b, lab, H } = this;
    const out: El[] = [];
    const top = this.at([0, 0], H),
      o0 = this.at([0, 0]);
    if (o.h !== false && lab.h) {
      out.push(seg('hl', top, o0, { pen: 'c', dash: true, w: 1.8 }), ang('ha', top, o0, this.at([b[1][0], 0]), { right: true, r: 8, w: 1.3, pen: 'c' }), txt('ht', [o0[0], o0[1] + (top[1] - o0[1]) * 0.36], lab.h, { pen: 'c', dx: 24, box: true }));
    }
    if (o.l !== false && lab.l) {
      const f = this.at(this.foot);
      out.push(seg('ll', top, f, { pen: 'd', w: 2.4 }), beside('lt', top, f, lab.l, -20, { pen: 'd', at: 0.7, box: true }));
    }
    if (o.a !== false && lab.a) {
      out.push(beside('at', this.at(b[0]), this.at(b[1]), lab.a, -14, { pen: 'b' }));
      if (b.length === 4) out.push(beside('at2', this.at(b[1]), this.at(b[2]), lab.b ?? lab.a, -20, { pen: 'b' }));
      if (b.length === 3 && lab.hb) out.push(...this.hbLine((p) => this.at(p), {}));
    }
    return out;
  }
  /** 底面の三角形の高さの線 */
  private hbLine(at: (p: P2) => P2, o: { mark?: boolean; d?: number }): El[] {
    const { b, lab } = this;
    const f: P2 = [b[2][0], b[0][1]];
    return [seg('bl', at(b[2]), at(f), { pen: 'b', dash: true, w: 1.6, enter: 'fade' }), ...(o.mark ? [ang('ba', at(b[2]), at(f), at(b[1]), { right: true, r: 9, w: 1.3, pen: 'b', enter: 'fade' })] : []), beside('bt', at(b[2]), at(f), lab.hb!, o.d ?? 20, { pen: 'b', at: 0.62 })];
  }
  private fr0?: Frame;
  get f0(): Frame {
    this.fr0 ??= frameOf([[...pyrEls('y', this.b, this.apex, { cam: this.cam }), ...this.labels()]]);
    return this.fr0;
  }
  start(): Scene {
    return put(this.f0, [pyrEls('y', this.b, this.apex, { cam: this.cam }), this.labels()], `${this.name}の見取図`);
  }
  /** 底面積だけが分かっている錐の図 */
  given(S: string): Scene {
    const f = frameOf([[...pyrEls('y', this.b, this.apex, { cam: this.cam }), ...this.labels({ a: false })]]);
    return put(f, [pyrEls('y', this.b, this.apex, { cam: this.cam, faces: { 0: { pen: 'b', fill: 0.34 } } }), this.labels({ a: false }), txt('S', this.at([-Math.max(...this.b.map((p) => p[0])) * 0.3, Math.min(...this.b.map((p) => p[1])) * 0.52]), S, { pen: 'b', bold: true, size: 14, box: true })], `${this.name}の見取図。底面積と高さが書いてある`);
  }
  /** 同じ底面・同じ高さの柱を重ねる */
  ghost(): Scene {
    const s = prism(this.b, this.H);
    const f = frameOf([[...solidEls('g', s, { cam: this.cam }), ...this.labels({ l: false })]]);
    return put(f, [tone(solidEls('g', s, { cam: this.cam, fill: 0.03 }), () => ({ pen: 'g', o: 0.75 })), pyrEls('y', this.b, this.apex, { cam: this.cam, fill: 0.2, faces: { 0: { pen: 'b', fill: 0.3 } } }), this.labels({ l: false })], `${this.name}と、同じ底面・同じ高さの柱を重ねた図`);
  }
  face(o: { area?: string } = {}): Scene {
    const { b, lab } = this;
    const at = (p: P2): P2 => p;
    const els = pyrEls('y', b, this.apex, { cam: TOP, fill: 0, faces: { 0: { pen: 'b', fill: 0.34 } } }).map((e): El => (e.id.includes(`-e`) && e.id.endsWith(`-${b.length}`) ? { ...e, o: 0.12 } : e));
    const lb: El[] = [beside('at', at(b[0]), at(b[1]), lab.a ?? 'a', -14, { pen: 'b', size: 16 })];
    if (b.length === 4) lb.push(beside('at2', at(b[1]), at(b[2]), lab.b ?? lab.a ?? 'a', -24, { pen: 'b', size: 16 }));
    else if (lab.hb) lb.push(...this.hbLine(at, { mark: true, d: 24 }));
    const p: P2 = b.length === 4 ? [0, 0] : [b[0][0] * 0.42, b[0][1] + (b[2][1] - b[0][1]) * 0.17];
    return fit([els, lb, o.area ? txt('S', p, o.area, { pen: 'b', bold: true, size: 17 }) : null], `底面を、真上から見た図${o.area ? '。面積を書いてある' : ''}`, { maxH: 196 });
  }
  /** 見取図から、真上から見た向きへ */
  toFace(from: Scene, o: { area?: string } = {}): Shot {
    const { b, apex } = this,
      to = this.face(o),
      n = b.length;
    const dim = (els: El[], q: number): El[] => els.map((e): El => (e.id.includes('-e') && e.id.endsWith(`-${n}`) ? { ...e, o: lerp(1, 0.12, q) } : e));
    return { fig: to, tween: turning(from, to, this.cam, TOP, (cam, e) => dim(pyrEls('y', b, apex, { cam, fill: 0.06 * (1 - e), faces: { 0: { pen: 'b', fill: 0.34 } } }), e)), ms: 1100 };
  }
  private column(u: number, S: string, cam: Cam = this.cam): El[] {
    const { b, H, lab } = this,
      z = Math.max(1e-3, H * u),
      now = cam === this.cam;
    const zs = Array.from({ length: 5 }, (_, i) => ((i + 1) * H) / 6).filter((x) => x < z - 1e-6);
    const n = b.length;
    /* 手前に見えている側面だけに、段の線をひく */
    const seen = b.map((_, i) => i).filter((i) => {
      const q = [this.at(b[i]), this.at(b[(i + 1) % n]), this.at(b[(i + 1) % n], H), this.at(b[i], H)];
      return q.reduce((s, p, k) => s + p[0] * q[(k + 1) % 4][1] - p[1] * q[(k + 1) % 4][0], 0) > 1e-9;
    });
    const c = this.at([b.length === 4 ? -this.b[1][0] * (now ? 0.42 : 0) : -this.b[1][0] * 0.3, b.length === 4 ? 0 : b[0][1] * 0.45], z, cam);
    return [
      ...tone(solidEls('g', prism(b, H), { cam, fill: 0 }), () => ({ pen: 'g', o: 0.3 })),
      ...tone(solidEls('q', prism(b, z), { cam, faces: { 1: { pen: 'b', fill: 0.3 }, ...Object.fromEntries(b.map((_, i) => [i + 2, { pen: 'b' as const, fill: 0.12 }])) }, pen: 'b', w: 1.4 }), () => null),
      ...zs.flatMap((x, k) => seen.map((i) => seg(`q-k${k}x${i}`, this.at(b[i], x), this.at(b[(i + 1) % n], x), { w: 1.1, pen: 'b', o: 0.4, enter: 'fade' }))),
      ...pyrEls('y', b, this.apex, { cam, fill: 0.12 }),
      txt('S', c, S, { pen: 'b', bold: true, size: 14 }),
      ...(lab.h && now ? [this.side(lab.h)] : []),
    ];
  }
  /** 柱の高さの寸法（左の辺） */
  private side(v: string): El {
    const { b, H } = this;
    let k = 0;
    b.forEach((p, i) => {
      if (this.at(p)[0] < this.at(b[k])[0]) k = i;
    });
    return dim('hh', this.at(b[k]), this.at(b[k], H), v, { pen: 'c', off: 17 });
  }
  stack(from: Scene, S: string): Shot {
    const f = frameOf([this.column(1, S)]);
    const alt = `${this.name}と同じ底面を、同じ高さまで積み重ねた柱の中に、${this.name}が入っている図`;
    const at = (u: number): Scene => put(f, this.column(u, S), alt);
    const face = !from.els.some((e) => /^(hl|ll|hh)$/.test(e.id));
    const first = face ? turning(from, at(0), TOP, this.cam, (cam) => this.column(0, S, cam)) : cross(from, at(0));
    return { fig: at(1), tween: movie([[0.36, first], [0.64, (u) => at(ease(u))]]), ms: 2600 };
  }
  /** 錐をとかして柱に入れると、高さが3分の1の所まで来る */
  melt(from: Scene, v?: string): Shot {
    const { b, H, cam, lab } = this,
      n = b.length;
    const g = tone(solidEls('g', prism(b, H), { cam, fill: 0.03 }), () => ({ pen: 'g', o: 0.75 }));
    let k = 0;
    b.forEach((p, i) => {
      if (this.at(p)[0] < this.at(b[k])[0]) k = i;
    });
    const mark = (o: number): El => txt('t3', this.at(b[k], H / 6), '[1/3]', { dx: -15, pen: 'a', bold: true, size: 16, o });
    /* 右のはしの辺に、高さの寸法 */
    let m = 0;
    b.forEach((p, i) => {
      if (this.at(p)[0] > this.at(b[m])[0]) m = i;
    });
    const hh = lab.h ? [dim('hh', this.at(b[m], H), this.at(b[m]), lab.h, { pen: 'c', off: 17 })] : [];
    const f = frameOf([[...g, ...hh, mark(1)]]);
    const els = (q: number, last: number): El[] => [
      ...g,
      ...frusEls('y', b, meltH(H, q), q, { cam, fill: 0.3, faces: Object.fromEntries(Array.from({ length: n + 1 }, (_, i) => [i + 1, { pen: 'a' as const, fill: 0.3 }])) }),
      ...hh,
      ...(last > 0 ? [mark(last)] : []),
      ...(v && last > 0 ? [txt('V', this.at([0, 0], H / 6), v, { pen: 'e', bold: true, size: 17, box: true, o: last })] : []),
    ];
    const alt = `${this.name}を同じ体積のまま柱の形にすると、柱の下の3分の1になる図`;
    const at = (u: number): Scene => put(f, els(ease(ramp(u, 0, 0.8)), ramp(u, 0.8, 1)), alt);
    return { fig: at(1), tween: movie([[0.18, cross(from, at(0))], [0.82, at]]), ms: 2600 };
  }

  /* 展開図 */
  net(o: { hi?: 'base' | 'side' | 'one' | 'all'; S?: string; A?: string } = {}): Scene {
    const { b, lab } = this,
      hi = o.hi ?? 'all',
      N = netPyr('n', b, this.apex, 1, this.cam);
    const on = hi === 'base' || hi === 'all';
    const els = tone(netTone(N.els, 'n', { base: { fill: on ? 0.36 : 0.08, o: on ? 1 : 0.55 }, side: { fill: hi === 'side' || hi === 'all' ? 0.26 : 0.06, o: hi === 'base' ? 0.55 : 1 } }), (id) => hi === 'one' && id === 'n-s0' && { fill: 0.4 });
    const f = this.foot,
      tip = N.at.v0;
    const out: El[] = [...els];
    if (o.S) {
      /* 底面が小さいときは、数字も少し小さくする */
      const room = side(b[0], b[1]) * scaleOf(frameOf([out])) * (b.length === 3 ? 0.74 : 0.94);
      out.push(txt('nS', [0, b.length === 3 ? b[0][1] * 0.42 : 0], o.S, { pen: 'b', bold: true, size: clamp((15 * room) / wide(o.S, 15), 11.5, 15) }));
    } else if (hi !== 'side' && lab.a) {
      out.push(txt('at', [(b[0][0] + b[1][0]) / 2, b[0][1]], lab.a, { pen: 'b', dy: hi === 'base' && b.length === 3 ? 11 : -11, size: 14 }));
      if (hi === 'base' && b.length === 3 && lab.hb) {
        /* 底面の三角形が小さいときは、高さの数字を右の外に書く */
        const y = lerp(b[0][1], b[2][1], 0.46),
          w0 = (side(b[0], b[1]) / 2) * 0.54,
          ok = w0 * scaleOf(frameOf([out])) >= wide(lab.hb, 14) + 8;
        out.push(...this.hbLine((p) => p, { mark: true, d: 20 }).map((e): El => (e.id === 'bt' ? (ok ? txt('bt', [0, y], lab.hb!, { pen: 'b', size: 14, dx: -leftBy(lab.hb!, 14) }) : txt('bt', [w0, y], lab.hb!, { pen: 'b', size: 14, dx: 7, anchor: 'l' })) : e)));
      }
    }
    if (lab.l && hi !== 'base' && !o.A) {
      /* 三角形が細いときは、数字を底辺のほうへよせる。それでも入らなければ、三角形の外に書く */
      const w0 = (b[1][0] - b[0][0]) / 2,
        sc = scaleOf(frameOf([out])),
        hw = w0 * sc,
        need = wide(lab.l, 14) + 11;
      /* 直角の印（8px）の下までは、下げておく */
      const low = 18 / Math.max(1, Math.abs(tip[1] - f[1]) * sc);
      const q = clamp(1 - need / hw, Math.min(low, 0.5), Math.max(0.36, low)),
        ok = (1 - q) * hw >= need - 1;
      const y = f[1] + (tip[1] - f[1]) * q;
      out.push(seg('ll', f, tip, { pen: 'd', dash: true, w: 1.8 }), ang('la', tip, f, b[1], { right: true, r: 8, w: 1.3, pen: 'd' }), ok ? txt('lt', [f[0], y], lab.l, { pen: 'd', dx: -leftBy(lab.l, 14), size: 14 }) : txt('lt', [f[0] + w0 * (1 - q), y], lab.l, { pen: 'd', dx: 6, anchor: 'l', size: 14 }));
    }
    if (o.A) {
      const tips = b.map((_, i) => N.at[`v${i}`]);
      const mids = b.map((p, i): P2 => [(p[0] + b[(i + 1) % b.length][0]) / 2, (p[1] + b[(i + 1) % b.length][1]) / 2]);
      const sc = scaleOf(frameOf([out]));
      const len = side(b[0], b[1]) * sc;
      (hi === 'one' ? [0] : b.map((_, i) => i)).forEach((i) => {
        const m = mids[i],
          t = tips[i];
        /* 横に長い三角形（左右の面）は、細くても数字が入る。たてに長い三角形は、はばを見て、場所をえらぶ */
        const flat1 = Math.abs(t[0] - m[0]) > 2.5 * Math.abs(t[1] - m[1]);
        const w = wide(o.A!, 14);
        const q = flat1 ? 0.38 : clamp(1 - (w + 6) / len, 0.2, 0.34);
        if (flat1 || (1 - q) * len >= w) out.push(txt(`nA${i}`, [lerp(m[0], t[0], q), lerp(m[1], t[1], q)], o.A!, { pen: 'a', bold: true, size: 14 }));
        /* 細くて入らないときは、すぐ右の外に */
        else out.push(txt(`nA${i}`, [lerp(m[0], t[0], 0.36) + (len / sc / 2) * 0.64, lerp(m[1], t[1], 0.36)], o.A!, { pen: 'a', bold: true, size: 14, dx: 5, anchor: 'l' }));
      });
    }
    return fit(out, `${this.name}の展開図。まん中に底面、まわりに側面の三角形`);
  }
  open(from: Scene, to: Scene): Shot {
    const f0 = frameIn(from);
    const at = (t: number): Scene => openAt((q) => netPyr('n', this.b, this.apex, q, this.cam).els, t, f0, to, `${this.name}がひらいて、展開図になっていくところ`);
    return { fig: to, tween: movie([[0.16, cross(from, at(0))], [0.84, (u) => (u >= 1 ? to : at(ease(u)))]]), ms: 2600 };
  }
}
