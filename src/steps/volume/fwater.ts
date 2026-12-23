/* 水の図（深さ・かたむけた容器・うつす・しずめる）と、円錐を転がす図。
 *
 * かたむけた容器の水は、「容器（直方体）を、水平な水面で切った下の部分」として計算で求めている。
 * だから、かたむけている途中の水の形も、本物と同じになる。 */
import type { Shot } from './fprism.ts';
import { outward } from './fcut.ts';
import {
  CAM3,
  CAMR,
  RAD,
  arc,
  ball,
  beside,
  circ,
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
  mixCam,
  mixFrame,
  movie,
  poly,
  prism,
  put,
  lidText,
  ramp,
  rimText,
  round,
  seg,
  solidEls,
  spin3,
  tone,
  txt,
  view3,
  wide,
  type Cam,
  type El,
  type Frame,
  type P2,
  type P3,
  type Scene,
  type Solid,
} from './figs.ts';

const SP = Math.sin(CAMR.pitch * RAD),
  CP = Math.cos(CAMR.pitch * RAD);
const WATER = { pen: 'a' as const, fill: 0.34 };

/* ---- 立体を平面で切る ---- */

/** 凸な立体の、p·n ≦ c の側だけを残す */
function clip(s: Solid, n: P3, c: number): Solid {
  const v: P3[] = [],
    f: number[][] = [];
  const key = new Map<string, number>();
  const add = (p: P3): number => {
    const k = p.map((x) => x.toFixed(6)).join();
    const i = key.get(k);
    if (i !== undefined) return i;
    v.push(p);
    key.set(k, v.length - 1);
    return v.length - 1;
  };
  const h = (p: P3): number => p[0] * n[0] + p[1] * n[1] + p[2] * n[2] - c;
  const cap: P3[] = [];
  for (const g of s.f) {
    const q: P3[] = [];
    g.forEach((i, k) => {
      const a = s.v[i],
        b = s.v[g[(k + 1) % g.length]],
        ha = h(a),
        hb = h(b);
      if (ha <= 1e-9) q.push(a);
      if (Math.abs(ha) <= 1e-9) cap.push(a);
      if ((ha < -1e-9 && hb > 1e-9) || (ha > 1e-9 && hb < -1e-9)) {
        const t = ha / (ha - hb);
        const m: P3 = [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
        q.push(m);
        cap.push(m);
      }
    });
    const ids = q.map(add).filter((x, i, w) => w.indexOf(x) === i);
    if (ids.length > 2) f.push(ids);
  }
  /* 切り口の面：点を、切り口の中心のまわりに順にならべる */
  const ids = cap.map(add).filter((x, i, w) => w.indexOf(x) === i);
  if (ids.length > 2 && !f.some((g) => g.length === ids.length && ids.every((i) => g.includes(i)))) {
    const o: P3 = [0, 1, 2].map((k) => ids.reduce((q, i) => q + v[i][k], 0) / ids.length) as unknown as P3;
    const e: P3 = Math.abs(n[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
    const u: P3 = [e[1] * n[2] - e[2] * n[1], e[2] * n[0] - e[0] * n[2], e[0] * n[1] - e[1] * n[0]],
      w: P3 = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
    const an = (i: number): number => {
      const d = [v[i][0] - o[0], v[i][1] - o[1], v[i][2] - o[2]];
      return Math.atan2(d[0] * w[0] + d[1] * w[1] + d[2] * w[2], d[0] * u[0] + d[1] * u[1] + d[2] * u[2]);
    };
    f.push([...ids].sort((a, b) => an(a) - an(b)));
  }
  return outward({ v, f });
}
function volume(s: Solid): number {
  let q = 0;
  for (const g of s.f)
    for (let i = 1; i + 1 < g.length; i++) {
      const [a, b, c] = [s.v[g[0]], s.v[g[i]], s.v[g[i + 1]]];
      q += (a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6;
    }
  return Math.abs(q);
}

/* ---- 容器をかたむける ---- */

export type TiltKind = 'wedge' | 'trap' | 'tetra';
export class TiltFig {
  readonly kind: TiltKind;
  readonly a: number;
  readonly b: number;
  readonly h: number;
  readonly x: number;
  readonly lab: { a: string; b: string; h: string; x?: string; d?: string };
  /** かたむける軸と角 */
  private readonly u: P3;
  private readonly q: number;
  /** かたむけたあとの、見る向き */
  private readonly cam1: Cam = { yaw: -24, pitch: 20 };
  constructor(kind: TiltKind, d: { a: number; b: number; h: number; x: number | null }, lab: TiltFig['lab']) {
    const m = Math.max(d.a, d.b, d.h);
    const s = (v: number): number => clamp(v / m, 0.5, 1) * 4;
    this.kind = kind;
    this.a = s(d.a);
    this.b = s(d.b);
    this.h = s(d.h);
    this.x = kind === 'trap' ? this.h * clamp((d.x ?? 0) / d.h, 0.2, 0.75) : 0;
    this.lab = lab;
    if (kind === 'tetra') {
      /* 手前の右の下の角を下に。3つの角を通る面が、水平になるまで */
      const n: P3 = [-1 / this.a, 1 / this.b, 1 / this.h],
        l = Math.hypot(...n);
      const e: P3 = [n[0] / l, n[1] / l, n[2] / l];
      const c: P3 = [e[1], -e[0], 0],
        k = Math.hypot(...c);
      this.u = [c[0] / k, c[1] / k, 0];
      this.q = Math.acos(e[2]);
      /* いちばん下の角から出る3本の辺が、図の中でいちばんはなれて見える向きをさがす */
      const ends: P3[] = [[0, 0, 0], [this.a, 0, this.h], [this.a, this.b, 0]];
      let best = -1;
      for (let yaw = -30; yaw >= -54; yaw -= 3) {
        const cam: Cam = { yaw, pitch: 9 };
        const [o, ...ps] = this.turn({ v: [[this.a, 0, 0], ...ends], f: [] }, 1).v.map((p) => view3(p, cam));
        const an = ps.map((p) => Math.atan2(p[1] - o[1], p[0] - o[0]));
        const w = Math.min(Math.abs(an[0] - an[1]), Math.abs(an[1] - an[2]));
        if (w > best) {
          best = w;
          this.cam1 = cam;
        }
      }
    } else {
      this.u = [0, 1, 0];
      this.q = Math.atan2(this.h - this.x, this.a);
    }
  }
  /** 見る向き。三角錐の形に残るときは、かたむけながら、いちばん下の角から出る3本の辺がよく見える向きへ回りこむ */
  private cam(t: number): Cam {
    return this.kind === 'tetra' ? mixCam({ yaw: -28, pitch: 20 }, this.cam1, t) : this.cam1;
  }
  private get box(): Solid {
    const { a, b, h } = this;
    return prism([[0, 0], [a, 0], [a, b], [0, b]], h);
  }
  private turn(s: Solid, t: number): Solid {
    const o: P3 = [this.a, 0, 0];
    return { v: s.v.map((p) => {
      const r = spin3([p[0] - o[0], p[1] - o[1], p[2] - o[2]], this.u, this.q * t);
      return [r[0] + o[0], r[1] + o[1], r[2] + o[2]];
    }), f: s.f };
  }
  /** かたむきが t のときの水（こぼれた残り）。V を書くと、その体積の水 */
  private water(t: number, V?: number): Solid {
    const B = this.turn(this.box, t);
    const up: P3 = [0, 0, 1];
    if (V === undefined) return clip(B, up, Math.min(...B.v.slice(4).map((p) => p[2])));
    let lo = Math.min(...B.v.map((p) => p[2])),
      hi = Math.max(...B.v.map((p) => p[2]));
    for (let i = 0; i < 40; i++) {
      const m = (lo + hi) / 2;
      if (volume(clip(B, up, m)) < V) lo = m;
      else hi = m;
    }
    return clip(B, up, hi);
  }
  private els(t: number, V?: number, o: { box?: number } = {}): El[] {
    const w = this.water(t, V);
    const wet = solidEls('w', w, { cam: this.cam(t), fill: 0.26, pen: 'a', w: 1.6 });
    return [...wet, ...tone(solidEls('b', this.turn(this.box, t), { cam: this.cam(t), fill: 0.03 }), () => ({ o: o.box }))];
  }
  private at(p: P3, t: number = 0): P2 {
    return view3(this.turn({ v: [p], f: [] }, t).v[0], this.cam(t));
  }
  /** 容器の内のりの長さ */
  private labs(t: number, o: { x?: boolean } = {}): El[] {
    const { a, b, h, x, lab } = this;
    const O: P3 = [0, 0, 0];
    const tet = this.kind === 'tetra' && t > 0.5;
    return flat([
      beside('la', this.at(O, t), this.at([a, 0, 0], t), lab.a, -14, {}),
      beside('lb', this.at([a, 0, 0], t), this.at([a, b, 0], t), lab.b, -19, tet ? { size: 14 } : {}),
      this.kind === 'trap' && o.x !== false ? [beside('lx', this.at(O, t), this.at([0, 0, x], t), lab.x ?? '', 19, { pen: 'e' }), beside('lh', this.at([a, 0, 0], t), this.at([a, 0, h], t), lab.h, -21, { at: 0.55, box: true })] : tet ? beside('lh', this.at([a, 0, 0], t), this.at([a, 0, h], t), lab.h, 0, { box: true, size: 14, at: 0.62 }) : beside('lh', this.at(O, t), this.at([0, 0, h], t), lab.h, 20, {}),
    ]);
  }
  /** 水を入れて、まっすぐ立てた図 */
  upright(): Scene {
    return fit([this.els(0), this.labs(0, { x: false })], '水をいっぱいに入れた、直方体の容器', { maxH: 214 });
  }
  private get f1(): Frame {
    return frameOf([[...this.els(1), ...this.labs(1)]], { maxH: 224 });
  }
  start(): Scene {
    return put(this.f1, [this.els(1), this.labs(1)], `直方体の容器をかたむけた図。残った水は、${this.kind === 'wedge' ? '三角柱' : this.kind === 'trap' ? '底面が台形の四角柱' : '三角錐'}の形`);
  }
  /** いっぱいの水の容器をかたむけて、水がこぼれていく動き */
  tip(from: Scene): Shot {
    const to = this.start(),
      f0 = frameIn(from);
    const at = (u: number): Scene => {
      const e = ease(u),
        els = this.els(e);
      return put(ensure(mixFrame(f0, frameIn(to), e), els), els, to.alt);
    };
    return { fig: to, tween: movie([[0.12, cross(from, at(0))], [0.68, at], [0.2, cross(at(1), to)]]), ms: 2600 };
  }
  /** 水の形に注目する。底面（手前の面）と高さ（おく行き）に色をつける */
  body(o: { S?: string; V?: string; hi?: boolean } = {}): Scene {
    const { a, b, h, x, kind, lab } = this;
    if (kind === 'tetra') {
      /* 底面の三角形の中で、辺からはなれた所 */
      const g = this.at([a * 0.62, b * 0.3, 0]);
      return put(
        this.f2,
        [
          this.ice(0),
          this.legs(),
          o.S ? txt('S', g, o.S, { pen: 'b', bold: true, size: 14, box: true }) : null,
          o.V ? txt('V', this.at([a * 0.66, 0, h * 0.26]), o.V, { pen: 'e', bold: true, size: 17, box: true }) : null,
        ],
        '残った水の三角錐を、その形のまま、まっすぐに置いた図。底の直角三角形が底面で、立っている辺が高さ',
      );
    }
    const at = (p: P3): P2 => this.at(p, 1);
    const face: P3[] = [[0, 0, 0], [a, 0, 0], [a, 0, h]];
    if (x > 0) face.push([0, 0, x]);
    const c = face.map(at);
    const g: P2 = kind === 'wedge' ? at([a * 0.68, 0, h * 0.33]) : at([a * 0.54, 0, (h + x) * 0.27]);
    return put(
      this.f1,
      [
        this.els(1, undefined, { box: 0.5 }),
        poly('wf', c, { pen: 'b', fill: 0.4, w: 2.2 }),
        beside('la', at([0, 0, 0]), at([a, 0, 0]), lab.a, -14, { pen: 'b' }),
        seg('lbl', at([a, 0, 0]), at([a, b, 0]), { pen: 'c', w: 2.8 }),
        beside('lb', at([a, 0, 0]), at([a, b, 0]), lab.b, -19, { pen: 'c' }),
        kind === 'trap' ? [beside('lx', at([0, 0, 0]), at([0, 0, x]), lab.x ?? '', 19, { pen: 'b' }), beside('lh', at([a, 0, 0]), at([a, 0, h]), lab.h, -21, { pen: 'b', at: 0.55, box: true })] : beside('lh', at([a, 0, 0]), at([a, 0, h]), lab.h, -21, { pen: 'b', at: 0.6, box: true }),
        o.S ? txt('S', g, o.S, { pen: 'b', bold: true, size: 14 }) : null,
        o.V ? txt('V', g, o.V, { pen: 'e', bold: true, size: 17, box: true }) : null,
      ],
      '残った水の形。手前の面を底面、おく行きを高さとみる',
    );
  }
  /** 三角錐の形の水を、形を変えずに（こおらせたつもりで）置いた図 */
  private ice(t: number): El[] {
    const { a, b, h } = this,
      cam = this.cam(t);
    const T = outward({ v: [[0, 0, 0], [a, 0, 0], [a, b, 0], [a, 0, h]], f: [[0, 1, 2], [0, 1, 3], [1, 2, 3], [0, 2, 3]] });
    return [...tone(solidEls('b', this.turn(this.box, t), { cam, fill: 0.02 }), () => ({ o: 0.45 })), ...solidEls('w', this.turn(T, t), { cam, fill: 0.22, pen: 'a', w: 2, faces: { 0: { pen: 'b', fill: 0.42 } } })];
  }
  /** 三角錐の、底面の2つの辺と高さ */
  private legs(): El[] {
    const { a, b, h, lab } = this;
    const A = this.at([a, 0, 0]);
    return [
      beside('la', this.at([0, 0, 0]), A, lab.a, -14, { pen: 'b' }),
      beside('lb', A, this.at([a, b, 0]), lab.b, -19, { pen: 'b' }),
      seg('lhl', A, this.at([a, 0, h]), { pen: 'c', w: 2.8 }),
      dim('lh', this.at([a, b, h]), this.at([a, b, 0]), lab.h, { pen: 'c', off: 17 }),
    ];
  }
  private get f2(): Frame {
    return frameOf([[...this.ice(0), ...this.legs()]], { maxH: 214 });
  }
  /** 残った水の形のまま、容器をまっすぐにして、底面と高さを見る動き */
  settle(from: Scene): Shot {
    const to = this.body(),
      f0 = frameIn(from);
    const at = (u: number): Scene => {
      const e = ease(u),
        els = this.ice(1 - e);
      return put(ensure(mixFrame(f0, frameIn(to), e), els), els, to.alt);
    };
    return { fig: to, tween: movie([[0.14, cross(from, at(0))], [0.64, at], [0.22, cross(at(1), to)]]), ms: 2200 };
  }
  /** まっすぐにもどす動き（水の体積は変わらない）。おわりは、深さを書いた図 */
  back(from: Scene, d: string, V: string): Shot {
    const vol = volume(this.water(1));
    const { a, b } = this,
      dep = vol / (a * b);
    const f0 = frameIn(from);
    const els = (t: number): El[] => this.els(t, vol);
    const labs = flat([beside('la', this.at([0, 0, 0]), this.at([a, 0, 0]), this.lab.a, -14, { pen: 'b' }), beside('lb', this.at([a, 0, 0]), this.at([a, b, 0]), this.lab.b, -19, { pen: 'b' }), dim('ld', this.at([0, 0, 0]), this.at([0, 0, dep]), d, { pen: 'e', off: 17 }), txt('V', this.at([a / 2, 0, dep / 2]), V, { pen: 'a', bold: true, size: 15, box: true })]);
    const f1 = frameOf([[...els(0), ...labs]], { maxH: 214 });
    const to = put(f1, [els(0), labs], '容器をまっすぐにもどして、水の深さを見る図');
    const at = (u: number): Scene => {
      const e = ease(u),
        x = els(1 - e);
      return put(ensure(mixFrame(f0, f1, e), x), x, to.alt);
    };
    return { fig: to, tween: movie([[0.12, cross(from, at(0))], [0.66, at], [0.22, cross(at(1), to)]]), ms: 2400 };
  }
}

/* ---- 容器の水の深さ ---- */

export class TankFig {
  readonly kind: 'box' | 'cyl';
  readonly a: number;
  readonly b: number;
  readonly H = 3.7;
  readonly d: number;
  readonly lab: { a: string; b?: string; V: string };
  /** d は、水の深さ（図の大きさ） */
  constructor(kind: 'box' | 'cyl', q: { a: number; b: number; d: number }, lab: TankFig['lab']) {
    this.kind = kind;
    if (kind === 'cyl') {
      this.a = this.b = 2.5;
      this.d = clamp((q.d / q.a) * 2.5, 0.75, 2.9);
    } else {
      const m = Math.max(q.a, q.b);
      this.a = clamp(q.a / m, 0.5, 1) * 4;
      this.b = clamp(q.b / m, 0.5, 1) * 4;
      this.d = clamp((q.d / m) * 4, 0.75, 2.9);
    }
    this.lab = lab;
  }
  private at(p: P3): P2 {
    return view3(p, CAM3);
  }
  private els(d: number, o: { base?: boolean } = {}): El[] {
    const { a, b, H, kind } = this;
    if (kind === 'cyl')
      return [
        ...(d > 0 ? round('w', a, a, d, { side: WATER, top: { pen: 'a', fill: 0.22 }, pen: 'a', w: 1.5, ...(o.base ? { base: { pen: 'b', fill: 0.45 } } : {}) }) : []),
        ...round('g', a, a, H, { side: { fill: 0.02 }, top: { fill: 0 } }),
      ];
    const r: P2[] = [[0, 0], [a, 0], [a, b], [0, b]];
    return [...(d > 0 ? solidEls('w', prism(r, d), { cam: CAM3, fill: 0.26, pen: 'a', w: 1.5, ...(o.base ? { faces: { 0: { pen: 'b', fill: 0.42 } } } : {}) }) : []), ...solidEls('g', prism(r, H), { cam: CAM3, fill: 0.02 })];
  }
  labs(o: { d?: string; V?: boolean; pen?: 'b' } = {}): El[] {
    const { a, b, d, kind, lab } = this;
    const p = o.pen ? { pen: o.pen } : {};
    const V = o.V === false ? null : txt('V', kind === 'cyl' ? [0, d * CP * 0.5 - 0.5] : this.at([a / 2, 0, d / 2]), lab.V, { pen: 'a', bold: true, size: 16, box: true });
    if (kind === 'cyl') return flat([seg('rl', [0, 0], [a, 0], { pen: 'b', w: 2.4 }), dotp('o', [0, 0], { r: 3, pen: 'b' }), txt('rt', [a / 2, 0], lab.a, { pen: 'b', dy: 11 }), V, o.d ? dim('d', [-a, 0], [-a, d * CP], o.d, { pen: 'e', off: 17 }) : null]);
    return flat([beside('la', this.at([0, 0, 0]), this.at([a, 0, 0]), lab.a, -14, p), beside('lb', this.at([a, 0, 0]), this.at([a, b, 0]), lab.b ?? '', -19, p), V, o.d ? dim('d', this.at([0, 0, 0]), this.at([0, 0, d]), o.d, { pen: 'e', off: 17 }) : null]);
  }
  private get f(): Frame {
    return frameOf([[...this.els(this.d), ...this.labs({ d: "12'cm'" })]], { maxH: 214 });
  }
  start(d: string = 'x'): Scene {
    return put(this.f, [this.els(this.d), this.labs({ d })], `${this.kind === 'cyl' ? '円柱' : '直方体'}の容器に、水が入っている図。深さを求める`);
  }
  /** 水が入って、水面が上がってくる動き。底に色をつけて、水も「底面×深さ」の柱だと見せる */
  pour(from: Scene, d: string = 'x'): Shot {
    const f = this.f,
      alt = '水の形は、容器の底を底面、水の深さを高さとする柱';
    const at = (u: number): Scene => put(f, [this.els(this.d * Math.max(0.02, ease(u)), { base: true }), this.labs({ V: false, pen: 'b' })], alt);
    const fig = put(f, [this.els(this.d, { base: true }), this.labs({ d, V: true, pen: 'b' })], alt);
    return { fig, tween: movie([[0.2, cross(from, at(0))], [0.6, at], [0.2, cross(at(1), fig)]]), ms: 2000 };
  }
  done(d: string): Scene {
    return put(this.f, [this.els(this.d, { base: true }), this.labs({ d, pen: 'b' }).map((e): El => (e.id === 'd' ? { ...e, hot: true } : e))], '水の深さを書いた図');
  }
}

/* ---- 別の容器にうつす ---- */

export class PourFig {
  readonly from: 'cone' | 'cyl' | 'half';
  readonly to: 'cyl' | 'cube';
  readonly r: number;
  readonly h: number;
  readonly R: number;
  readonly H: number;
  readonly d: number;
  /** end は、求めた深さ（文字がわくに入るように、はじめから場所をとっておく） */
  readonly lab: { r: string; h?: string; R: string; end?: string };
  constructor(from: PourFig['from'], to: PourFig['to'], q: { r: number; h: number; R: number; d: number }, lab: PourFig['lab']) {
    this.from = from;
    this.to = to;
    this.lab = lab;
    const m = Math.max(q.r, to === 'cube' ? q.R / 2 : q.R);
    const s = 2.2 / m;
    this.r = Math.max(q.r * s, 1.1);
    this.h = from === 'half' ? this.r : clamp(q.h * s, 1.8, 4.2);
    this.R = Math.max(q.R * s, to === 'cube' ? 2.6 : 1.3);
    /* 体積の比は正しく：うつした水の深さを、図の大きさで計算する */
    const v = from === 'cone' ? (Math.PI * this.r ** 2 * this.h) / 3 : from === 'cyl' ? Math.PI * this.r ** 2 * this.h : (2 / 3) * Math.PI * this.r ** 3;
    this.d = clamp(v / (to === 'cube' ? this.R ** 2 : Math.PI * this.R ** 2), 0.5, 4);
    this.H = Math.max(this.d + 0.8, to === 'cube' ? this.R : 3);
  }
  private get xL(): number {
    return -this.r - 0.7;
  }
  private get xR(): number {
    return this.to === 'cube' ? 0.8 : this.R + 0.7;
  }
  /** 左の容器。q は、残っている水の割合（体積） */
  private left(q: number): El[] {
    const { r, h, from, xL } = this;
    const at: P3 = [xL, 0, 0];
    const out: El[] = [];
    if (from === 'cone') {
      const k = Math.cbrt(q);
      if (q > 0.001) out.push(...round('lw', 0, r * k, h * k, { at, side: WATER, top: { pen: 'a', fill: 0.22 }, pen: 'a', w: 1.4 }));
      out.push(...round('lg', 0, r, h, { at, side: { fill: 0.02 }, top: { fill: 0 } }));
    } else if (from === 'cyl') {
      if (q > 0.001) out.push(...round('lw', r, r, h * q, { at, side: WATER, top: { pen: 'a', fill: 0.22 }, pen: 'a', w: 1.4 }));
      out.push(...round('lg', r, r, h, { at, side: { fill: 0.02 }, top: { fill: 0 } }));
    } else {
      /* 半球のおわん：水の量にあわせて、水面の高さを決める */
      let lo = 0,
        hi = 1;
      for (let i = 0; i < 30; i++) {
        const m = (lo + hi) / 2;
        if ((3 * m * m - m ** 3) / 2 < q) lo = m;
        else hi = m;
      }
      const c: P3 = [xL, 0, r];
      if (q > 0.001) {
        const y = r * hi,
          rr = Math.sqrt(Math.max(0, r * r - (r - y) ** 2));
        const o = view3([xL, 0, 0], CAMR),
          cc = view3(c, CAMR);
        const n = 24;
        const a0 = Math.asin(clamp((r - y) / r, -1, 1)) / RAD;
        const bow = Array.from({ length: n + 1 }, (_, i): P2 => [cc[0] + r * Math.cos((180 + a0 + ((180 - 2 * a0) * i) / n) * RAD), cc[1] + r * Math.sin((180 + a0 + ((180 - 2 * a0) * i) / n) * RAD)]);
        out.push(poly('lwf', bow, { ...WATER, line: false }), circ('lwt', [xL, o[1] + y * CP], rr, { ry: rr * SP, pen: 'a', fill: 0.22, w: 1.4 }));
      }
      out.push(...ball('lg', r, { at: c, half: 'down', side: { fill: 0.02 } }));
    }
    return out;
  }
  private right(q: number): El[] {
    const { R, H, d, to, xR } = this;
    const z = d * q;
    if (to === 'cyl') {
      const at: P3 = [xR, 0, 0];
      return [...(q > 0.001 ? round('rw', R, R, z, { at, side: WATER, top: { pen: 'a', fill: 0.22 }, pen: 'a', w: 1.4 }) : []), ...round('rg', R, R, H, { at, side: { fill: 0.02 }, top: { fill: 0 } })];
    }
    const sh = (els: El[]): El[] => els;
    const b: P2[] = [[0, 0], [R, 0], [R, R], [0, R]];
    const mv = (s: Solid): Solid => ({ v: s.v.map((p): P3 => [p[0], p[1], p[2]]), f: s.f });
    const shift = (els: El[]): El[] =>
      els.map((e): El => {
        const m = (p: P2): P2 => [p[0] + xR, p[1] + 0.9];
        return e.k === 'seg' ? { ...e, a: m(e.a), b: m(e.b) } : e.k === 'poly' ? { ...e, p: e.p.map(m) } : e;
      });
    return sh([...(q > 0.001 ? shift(solidEls('rw', mv(prism(b, z)), { cam: CAM3, fill: 0.26, pen: 'a', w: 1.4 })) : []), ...shift(solidEls('rg', mv(prism(b, H)), { cam: CAM3, fill: 0.02 }))]);
  }
  private labs(o: { d?: string } = {}): El[] {
    const { r, h, R, d, from, to, xL, xR, lab } = this;
    const yt = (from === 'half' ? r : h) * CP;
    const m = (p: P3): P2 => {
      const q = view3(p, CAM3);
      return [q[0] + xR, q[1] + 0.9];
    };
    return flat([
      seg('lrl', [xL, yt], [xL + r, yt], { pen: 'b', w: 2.2 }),
      dotp('lro', [xL, yt], { r: 2.8, pen: 'b' }),
      lidText('lrt', [xL, yt], r, lab.r),
      lab.h && from !== 'half' ? dim('lh', [xL - r, 0], [xL - r, yt], lab.h, { pen: 'c', off: 15, size: 14 }) : null,
      to === 'cyl' ? [seg('rrl', [xR, 0], [xR + R, 0], { pen: 'b', w: 2.2 }), dotp('rro', [xR, 0], { r: 2.8, pen: 'b' }), rimText('rrt', [xR, 0], R, lab.R)] : beside('rrt', m([0, 0, 0]), m([R, 0, 0]), lab.R, -13, { pen: 'b', size: 14 }),
      o.d ? (to === 'cyl' ? dim('rd', [xR + R, d * CP], [xR + R, 0], o.d, { pen: 'e', off: 15, size: 14 }) : dim('rd', m([0, 0, 0]), m([0, 0, d]), o.d, { pen: 'e', off: 13, size: 14 })) : null,
    ]);
  }
  private get f(): Frame {
    return frameOf([[...this.left(1), ...this.right(1), ...this.labs({ d: wide(this.lab.end ?? '', 14) > wide("10'cm'", 14) ? this.lab.end! : "10'cm'" })]], { maxH: 210 });
  }
  start(): Scene {
    return put(this.f, [this.left(1), this.right(0), this.labs()], '左の容器に水がいっぱい入っている。右のからの容器にうつす');
  }
  /** 左の水が、右の容器にうつっていく動き */
  move(from: Scene, d: string = 'x'): Shot {
    const f = this.f,
      alt = '左の水を、ぜんぶ右の容器にうつした図';
    const fig = put(f, [this.left(0), this.right(1), this.labs({ d })], alt);
    const y0 = (this.from === 'half' ? this.r : this.h) * CP;
    const at = (u: number): Scene => {
      const e = ease(u);
      /* 水の流れ */
      const sx = this.xL + this.r,
        ex = this.to === 'cyl' ? this.xR : this.xR + this.R * 0.9;
      const jet = u > 0.03 && u < 0.97 ? [curve('jet', Array.from({ length: 13 }, (_, i): P2 => [lerp(sx, ex, i / 12), y0 + 0.9 * Math.sin((i / 12) * Math.PI) + (i / 12) ** 2 * (0.6 - y0)]), { pen: 'a', w: 3.4, o: 0.5 })] : [];
      return put(f, [this.left(1 - e), this.right(e), jet, this.labs()], alt);
    };
    return { fig, tween: movie([[0.08, cross(from, at(0))], [0.76, at], [0.16, cross(at(1), fig)]]), ms: 2600 };
  }
  done(d: string): Scene {
    return put(this.f, [this.left(0), this.right(1), this.labs({ d }).map((e): El => (e.id === 'rd' ? { ...e, hot: true } : e))], 'うつした水の深さを書いた図');
  }
}

/* ---- 鉄の球をしずめる ---- */

export class SinkFig {
  readonly R = 2.7;
  readonly H = 5;
  readonly r: number;
  readonly n: number;
  readonly w0: number;
  readonly up: number;
  readonly lab: { R: string; r: string };
  /** full は、球を先に入れておいて、あとから水を入れる問題 */
  constructor(q: { R: number; r: number; n: number; h?: number }, lab: SinkFig['lab']) {
    this.r = this.R * clamp(q.r / q.R, 0.2, 0.86);
    this.n = q.n;
    this.lab = lab;
    this.up = clamp(((4 / 3) * this.r ** 3 * Math.min(q.n, 6)) / this.R ** 2, 0.32, 1.7);
    this.w0 = q.h !== undefined ? clamp((q.h / q.R) * this.R, 2 * this.r, 4.4) : Math.max(1.7, 2 * this.r - this.up + 0.25);
  }
  /** 図にかく球の場所（多いときは 6 個まで）。t は、しずみ具合 */
  private balls(t: number): El[] {
    const m = Math.min(this.n, 6),
      { r, R } = this;
    const per = Math.max(1, Math.min(m, Math.floor(R / r)));
    const out: El[] = [];
    for (let i = 0; i < m; i++) {
      const row = Math.floor(i / per),
        k = i % per,
        cnt = Math.min(per, m - row * per);
      const x = (k - (cnt - 1) / 2) * 2 * r;
      const z = r + row * 2 * r * 0.9;
      const z0 = this.H + r + 0.5 + row * 2 * r;
      out.push(...ball(`q${i}`, r, { at: [x, 0, lerp(z0, z, t)], side: { pen: 'd', fill: 0.4 } }));
    }
    return out;
  }
  private tank(w: number): El[] {
    const { R, H } = this;
    return [...(w > 0 ? round('w', R, R, w, { side: { pen: 'a', fill: 0.26 }, top: { pen: 'a', fill: 0.2 }, pen: 'a', w: 1.5 }) : []), ...round('g', R, R, H, { side: { fill: 0.02 }, top: { fill: 0 } })];
  }
  private labs(o: { ball?: boolean } = {}): El[] {
    const { R, r, lab, H } = this;
    /* いちばん下の段の、右はしの球のまん中 */
    const m = Math.min(this.n, 6),
      qx = (Math.max(1, Math.min(m, Math.floor(R / r))) - 1) * r;
    return flat([
      seg('rl', [0, 0], [R, 0], { pen: 'b', w: 2.4 }),
      dotp('o', [0, 0], { r: 3, pen: 'b' }),
      rimText('rt', [0, 0], R, lab.R, { size: 15 }),
      o.ball ? [seg('ql', [qx, (H + r + 0.5) * CP], [qx + r, (H + r + 0.5) * CP], { pen: 'd', w: 2.4 }), dotp('qo', [qx, (H + r + 0.5) * CP], { r: 2.8, pen: 'd' }), txt('qt', [qx + r, (H + r + 0.5) * CP], lab.r, { pen: 'd', dx: 24 })] : null,
    ]);
  }
  /** 容器の中の球の半径。小さい球では、数字を球の外に書く */
  private inBall(): El[] {
    const { R, r, lab } = this;
    const m = Math.min(this.n, 6),
      x = (Math.max(1, Math.min(m, Math.floor(R / r))) - 1) * r,
      y = r * CP,
      big = r > 1.15;
    return [seg('ql', [x, y], [x + r, y], { pen: 'd', w: 2.4 }), dotp('qo', [x, y], { r: 2.8, pen: 'd' }), txt('qt', [big ? x + r / 2 : x + r, y], lab.r, { pen: 'd', size: 14, ...(big ? { dy: -11 } : { dx: 22 }) })];
  }
  private get f(): Frame {
    return frameOf([[...this.tank(this.w0), ...this.labs(), dim('u', [-this.R, 0], [-this.R, 1], "10'cm'", { off: 17 }), dim('u2', [this.R, 1], [this.R, 0], "10'cm'", { off: 17 })]], { maxH: 210 });
  }
  private get f0(): Frame {
    const top = this.balls(0);
    return frameOf([[...this.tank(this.w0), ...top, ...this.labs({ ball: true })]], { maxH: 226 });
  }
  start(): Scene {
    return put(this.f0, [this.tank(this.w0), this.balls(0), this.labs({ ball: true })], '円柱の容器に水が入っている。上から、鉄の球をしずめる');
  }
  /** 球がしずんで、水面が上がる動き */
  sink(from: Scene, d: string = 'x'): Shot {
    const f = this.f,
      f0 = this.f0,
      { R, w0, up } = this;
    const alt = '球をしずめたら、球の体積のぶんだけ水面が上がった図';
    const fig = this.after(d);
    const at = (u: number): Scene => {
      const t = ease(ramp(u, 0, 0.75));
      /* 水面は、球が水に入ったあとで上がる */
      const w = w0 + up * ramp(t, 0.5, 1);
      const els = [...this.tank(w), ...this.balls(t)];
      return put(ensure(mixFrame(f0, f, ease(ramp(u, 0.35, 1))), els), [els, this.labs(), u > 0.3 ? arc('w0', [0, w0 * CP], R, 180, 360, { ry: R * SP, pen: 'e', dash: true, w: 1.6 }) : null], alt);
    };
    return { fig, tween: movie([[0.08, cross(from, at(0))], [0.76, at], [0.16, cross(at(1), fig)]]), ms: 2800 };
  }
  after(d: string, o: { hot?: boolean; V?: string } = {}): Scene {
    const { R, w0, up } = this;
    /* 上がったぶんの水を、こい色の円柱で見せる */
    return put(
      this.f,
      [
        this.tank(w0 + up),
        round('k', R, R, up, { at: [0, 0, w0], side: { pen: 'e', fill: 0.26 }, top: { pen: 'e', fill: 0.18 }, pen: 'e', w: 1.5, noBack: true }),
        this.balls(1),
        this.inBall(),
        this.labs(),
        dim('u', [-R, w0 * CP], [-R, (w0 + up) * CP], d, { pen: 'e', off: 15, ...(o.hot ? { hot: true } : {}) }),
        o.V ? txt('V', [0, (w0 + up / 2) * CP - R * SP], o.V, { pen: 'e', bold: true, size: 15, box: true }) : null,
      ],
      '上がったぶんの水は、うすい円柱の形。その体積は、球の体積と同じ',
    );
  }
  /* 球を先に入れておく問題 */
  before(): Scene {
    return put(this.f, [this.tank(0), this.balls(1), this.inBall(), this.labs()], '円柱の容器の底に、鉄の球が置いてある');
  }
  fill(from: Scene, d: string = 'x'): Shot {
    const f = this.f,
      { R, w0 } = this;
    const alt = '球の上まで水を入れた図。水と球を合わせて、1つの円柱になる';
    const fig = put(f, [this.tank(w0), this.balls(1), this.inBall(), this.labs(), dim('u', [-R, 0], [-R, w0 * CP], d, { pen: 'e', off: 16 })], alt);
    const at = (u: number): Scene => put(f, [this.tank(Math.max(0.02, w0 * ease(u))), this.balls(1), this.inBall(), this.labs()], alt);
    return { fig, tween: movie([[0.1, cross(from, at(0))], [0.72, at], [0.18, cross(at(1), fig)]]), ms: 2400 };
  }
  filled(d: string): Scene {
    const { R, w0 } = this;
    return put(this.f, [this.tank(w0), this.balls(1), this.inBall(), this.labs(), dim('u', [-R, 0], [-R, w0 * CP], d, { pen: 'e', off: 16, hot: true })], '水面の高さを書いた図');
  }
}

/* ---- 円錐・紙コップを転がす ---- */

export class RollFig {
  readonly L = 3;
  readonly r: number;
  /** 切り取ってある所までの長さ（円錐なら 0） */
  readonly c: number;
  readonly lab: { l: string; r: string; big?: string; r2?: string };
  /** q：母線・底面の半径・切り取った部分の母線（円錐なら 0） */
  constructor(q: { l: number; r: number; c: number }, lab: RollFig['lab']) {
    this.r = 3 * clamp(q.r / q.l, 0.14, 0.6);
    this.c = 3 * clamp(q.c / q.l, 0, 0.8);
    this.lab = lab;
  }
  /** 真上から見た、転がる円錐。phi は、まわった角（度）。turn は、底面のまわった角 */
  private cone(phi: number, turn: number, id: string = 'k', o: number = 1): El[] {
    const { L, r, c } = this;
    const H2 = L * L - r * r;
    const d = H2 / L,
      e = (r * r) / L;
    const p = phi * RAD;
    const er: P2 = [Math.cos(p), Math.sin(p)],
      et: P2 = [-Math.sin(p), Math.cos(p)];
    const at = (x: number, y: number): P2 => [er[0] * x + et[0] * y, er[1] * x + et[1] * y];
    /* 底面のだ円。頂点からの接線がふれる所までが、側面の輪郭 */
    const ov = (k: number, a: number): P2 => at(k * (d + e * Math.cos(a)), k * r * Math.sin(a));
    const ta = Math.acos(clamp(-e / d, -1, 1));
    const N = 24;
    const side: P2[] = [];
    if (c > 0) for (let i = 0; i <= N; i++) side.push(ov(c / L, lerp(ta, 2 * Math.PI - ta, i / N)));
    else side.push([0, 0]);
    for (let i = 0; i <= N; i++) side.push(ov(1, lerp(-ta, ta, i / N)));
    const psi = turn * RAD - Math.PI / 2;
    const rim: P2 = at(d - e * Math.sin(psi), r * Math.cos(psi));
    const ce = at(d, 0);
    const w = o < 1 ? { o } : {};
    return [
      poly(`${id}s`, side, { pen: 'a', fill: 0.3, w: 2, ...w, enter: 'none' }),
      poly(`${id}b`, Array.from({ length: 40 }, (_, i) => ov(1, (i / 40) * 2 * Math.PI)), { pen: 'b', fill: 0.42, w: 2, ...w, enter: 'none' }),
      seg(`${id}m`, ce, rim, { pen: 'e', w: 2.6, ...w, enter: 'none' }),
      dotp(`${id}d`, rim, { pen: 'e', r: 4, ...w, enter: 'none' }),
    ];
  }
  private ring(o: { on?: number; lab?: boolean } = {}): El[] {
    const { L, c, lab } = this;
    return flat([
      circ('rg', [0, 0], L, { pen: 'g', dash: true, w: 1.6 }),
      c > 0 ? circ('ri', [0, 0], c, { pen: 'g', dash: true, w: 1.6 }) : null,
      (o.on ?? 0) > 0 ? arc('ro', [0, 0], L, -30, -30 + 359.9 * (o.on ?? 0), { pen: 'b', w: 4, enter: 'none' }) : null,
      dotp('ap', [0, 0], { r: 3.4 }),
      o.lab === false ? null : [seg('ll', [0, 0], [-L * Math.cos(0.5), L * Math.sin(0.5)], { pen: 'd', w: 2.4 }), beside('lt', [0, 0], [-L * Math.cos(0.5), L * Math.sin(0.5)], lab.big ?? lab.l, -13, { pen: 'd' })],
    ]);
  }
  /** 底面の半径。線を円錐の底面にひいて、数字は大きい円の外に書く */
  private rad(): El[] {
    const { L, r, lab } = this;
    const d = (L * L - r * r) / L,
      p = -30 * RAD;
    const c: P2 = [d * Math.cos(p), d * Math.sin(p)],
      e: P2 = [c[0] - r * Math.sin(p), c[1] + r * Math.cos(p)];
    const th = Math.atan2(e[1], e[0]);
    const k = this.c / L;
    /* 紙コップは、底の円の半径も書く */
    const low = k > 0 && lab.r2 ? [seg('r2l', [c[0] * k, c[1] * k], [e[0] * k, e[1] * k], { pen: 'b', w: 2.4 }), txt('r2t', [e[0] * k, e[1] * k], lab.r2, { pen: 'b', size: 14, dx: k > 0.5 ? -2 : 1, dy: -11, anchor: k > 0.5 ? 'c' : 'l' })] : [];
    return [seg('rl', c, e, { pen: 'b', w: 2.6 }), txt('rt', [3.08 * Math.cos(th), 3.08 * Math.sin(th)], lab.r, { pen: 'b', dx: 6, anchor: 'l' }), ...low];
  }
  /** 紙コップの側面の長さ。コップの下がわのふちにそえる */
  private side(): El[] {
    const { L, r, c, lab } = this;
    if (c <= 0) return [];
    const p = -30 * RAD,
      d = (L * L - r * r) / L,
      e = (r * r) / L,
      a = -Math.acos(clamp(-e / d, -1, 1));
    const x = d + e * Math.cos(a),
      y = r * Math.sin(a);
    const q: P2 = [Math.cos(p) * x - Math.sin(p) * y, Math.sin(p) * x + Math.cos(p) * y];
    return [beside('cs', [(q[0] * c) / L, (q[1] * c) / L], q, lab.l, -12, { pen: 'd', size: 14 })];
  }
  private readonly f: Frame = frameOf([[circ('_', [0, 0], 3.35, {}), txt('_t', [3.2, 2.6], "3'cm'", { dx: 20 })]], { maxH: 222 });
  private get turns(): number {
    return this.L / this.r;
  }
  start(): Scene {
    return put(this.f, [this.ring(), this.cone(-30, 0), this.rad(), this.side()], this.c > 0 ? '真上から見た図。横にたおした紙コップを、台の上で転がす' : '真上から見た図。横にたおした円錐を、頂点を中心にして転がす');
  }
  /** 1周する動き */
  go(from: Scene, n: string): Shot {
    const alt = `転がした${this.c > 0 ? '紙コップ' : '円錐'}が、大きい円を1周して、もとの場所にもどった図`;
    const fig = put(this.f, [this.ring({ on: 1 }), this.cone(-30, -360 * this.turns), this.rad(), this.side(), txt('nt', [this.L * 0.3, this.L * 0.52], n, { pen: 'e', bold: true, size: 17, box: true })], alt);
    const at = (u: number): Scene => {
      const e = ease(u);
      const els: El[] = [];
      return put(this.f, [this.ring({ on: Math.max(0.001, e) }), els, this.cone(-30 + 360 * e, -360 * e * this.turns)], alt);
    };
    return { fig, tween: movie([[0.05, cross(from, at(0))], [0.85, at], [0.1, cross(at(1), fig)]]), ms: 4200 };
  }
  done(n: string): Scene {
    return put(this.f, [this.ring({ on: 1 }), this.cone(-30, 0), this.rad(), this.side(), txt('nt', [this.L * 0.3, this.L * 0.52], n, { pen: 'e', bold: true, size: 17, box: true })], '大きい円を1周したときの回転数を書いた図');
  }
}

/* ---- 2つの円錐の側面を合わせて、1つの円にする ---- */

export class JoinFig {
  readonly p: number;
  readonly lab: { r1: string; r2: string; l: string };
  constructor(q: { r1: number; r2: number }, lab: JoinFig['lab']) {
    this.p = clamp(q.r1 / (q.r1 + q.r2), 0.18, 0.82);
    this.lab = lab;
  }
  private readonly L = 2.6;
  /** 2つのおうぎ形。gap は、はなれ具合 */
  private secs(gap: number, o: { arc?: string[]; ang?: string[]; l?: string } = {}): El[] {
    const { L, p } = this,
      a = 360 * p;
    const m1 = 90 + a / 2,
      m2 = m1 + 180;
    const s0 = 90;
    const c1: P2 = [Math.cos((s0 + a / 2) * RAD) * gap, Math.sin((s0 + a / 2) * RAD) * gap],
      c2: P2 = [Math.cos((s0 + a / 2 + 180) * RAD) * gap, Math.sin((s0 + a / 2 + 180) * RAD) * gap];
    const lab = (id: string, c: P2, d: number, v: string | undefined, k: number, pen: 'a' | 'd' | 'b' | 'e'): El | null => {
      if (!v) return null;
      const x = Math.cos(d * RAD),
        /* 弧の外に書くときは、文字のはしを弧に向ける（文字が弧に重ならないように） */
        out = k > 1,
        an = !out || Math.abs(x) < 0.25 ? 'c' : x > 0 ? 'l' : 'r';
      return txt(id, [c[0] + k * L * x, c[1] + k * L * Math.sin(d * RAD)], v, { pen, size: 14, bold: pen === 'b', anchor: an, dy: out && an === 'c' ? -9 * Math.sign(Math.sin(d * RAD)) : 0 });
    };
    return flat([
      arc('s1', c1, L, s0, s0 + a, { pie: true, pen: 'a', fill: 0.26, w: 2 }),
      arc('s2', c2, L, s0 + a, s0 + 360, { pie: true, pen: 'd', fill: 0.22, w: 2 }),
      lab('a1', c1, m1, o.arc?.[0], 1.05, 'b'),
      lab('a2', c2, m2, o.arc?.[1], 1.05, 'b'),
      lab('g1', c1, m1, o.ang?.[0], 0.52, 'a'),
      lab('g2', c2, m2, o.ang?.[1], 0.52, 'd'),
      o.l ? txt('jl', [c2[0], c2[1] + L * 0.55], o.l, { pen: 'e', dx: 16, box: true }) : null,
    ]);
  }
  /** はじめ：2つの円錐をならべた図 */
  start(): Scene {
    const { p, lab } = this;
    const R1 = clamp(p * 2.6, 0.8, 1.9),
      R2 = clamp((1 - p) * 2.6, 0.8, 1.9),
      l = 3.3;
    const h1 = Math.sqrt(l * l - R1 * R1),
      h2 = Math.sqrt(l * l - R2 * R2),
      x1 = -R1 - 0.6,
      x2 = R2 + 0.6;
    const cone = (id: string, x: number, R: number, h: number, r: string, pen: 'a' | 'd'): El[] => {
      const k = (R * SP) / (h * CP),
        th = Math.asin(k);
      return flat([round(id, R, 0, h, { at: [x, 0, 0], side: { pen, fill: 0.22 } }), seg(`${id}rl`, [x, 0], [x + R, 0], { pen: 'b', w: 2.3 }), dotp(`${id}o`, [x, 0], { r: 2.8, pen: 'b' }), rimText(`${id}rt`, [x, 0], R, r), beside(`${id}lt`, [x, h * CP], [x + (id === 'k1' ? -1 : 1) * R * Math.cos(th), R * SP * Math.sin(th)], 'x', id === 'k1' ? -13 : 13, { pen: 'e' })]);
    };
    return fit([cone('k1', x1, R1, h1, lab.r1, 'a'), cone('k2', x2, R2, h2, lab.r2, 'd')], '母線の長さが等しい、2つの円錐', { maxH: 196 });
  }
  net(gap: number, o: { arc?: string[]; ang?: string[]; l?: string } = {}): Scene {
    return fit([this.secs(gap, o)], gap > 0.1 ? '2つの円錐の側面を、おうぎ形にひらいた図' : '2つのおうぎ形を合わせると、1つの円になる図', { maxH: 214 });
  }
  /** 2つのおうぎ形が近づいて、1つの円になる動き */
  join(from: Scene, to: Scene): Shot {
    const f0 = frameIn(from);
    const at = (u: number): Scene => {
      const els = this.secs(0.7 * (1 - ease(u)));
      return put(ensure(mixFrame(f0, frameIn(to), ease(u)), els), els, to.alt);
    };
    return { fig: to, tween: movie([[0.2, cross(from, at(0))], [0.5, at], [0.3, cross(at(1), to)]]), ms: 2000 };
  }
}
