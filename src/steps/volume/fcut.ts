/* 切り取った立体・折ってつくる立体の図：直方体から三角錐、正方形の紙を折る、三角柱を平面で切る、ななめに切った円柱、立方体の中の正八面体。 */
import { ang } from '../../figure/scene.ts';
import type { Shot } from './fprism.ts';
import {
  CAM3,
  CAMR,
  RAD,
  TOP,
  add3,
  arc,
  beside,
  clamp,
  cross,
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
  netPyr,
  poly,
  prism,
  put,
  ramp,
  rimText,
  scaleOf,
  rigid,
  seg,
  solidEls,
  tone,
  txt,
  view3,
  type Cam,
  type El,
  type Frame,
  type Look,
  type P2,
  type P3,
  type Scene,
  type Solid,
} from './figs.ts';

const v3 = (p: P3, cam: Cam = CAM3): P2 => view3(p, cam);
/** 頂点 0 が直角の角で、1・2・3 へ3本の辺がのびる三角錐（面 0-1-2 が底面、3 が頂点） */
const tetF: number[][] = [
  [0, 2, 1],
  [0, 1, 3],
  [1, 2, 3],
  [2, 0, 3],
];
/** 面の向きを、外から見て反時計まわりにそろえる（置き方によって、裏返ることがある） */
export function outward(s: Solid): Solid {
  const n = s.v.length;
  const c: P3 = [s.v.reduce((q, p) => q + p[0], 0) / n, s.v.reduce((q, p) => q + p[1], 0) / n, s.v.reduce((q, p) => q + p[2], 0) / n];
  return {
    v: s.v,
    f: s.f.map((f) => {
      const [a, b, d] = [s.v[f[0]], s.v[f[1]], s.v[f[2]]];
      const x = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
        y = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
      const m = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
      return m[0] * (a[0] - c[0]) + m[1] * (a[1] - c[1]) + m[2] * (a[2] - c[2]) >= 0 ? f : [...f].reverse();
    }),
  };
}
const BASE: Look = { pen: 'b', fill: 0.36 };

/** 直角の角をもつ三角錐を、直角三角形を下にして置いた図。x 右へ、y おくへ、z 上へ */
export class CornerFig {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly lab: { x: string; y: string; z: string };
  readonly name: string;
  constructor(name: string, x: number, y: number, z: number, lab: { x: string; y: string; z: string }) {
    const m = Math.max(x, y, z);
    this.name = name;
    this.x = Math.max(x / m, 0.42) * 4;
    this.y = Math.max(y / m, 0.42) * 4;
    this.z = Math.max(z / m, 0.42) * 4;
    this.lab = lab;
  }
  get v(): P3[] {
    return [[0, 0, 0], [this.x, 0, 0], [0, this.y, 0], [0, 0, this.z]];
  }
  els(v: readonly P3[] = this.v, o: { base?: boolean; cam?: Cam } = {}): El[] {
    return solidEls('t', outward({ v: [...v], f: tetF }), { cam: o.cam ?? CAM3, fill: 0.12, ...(o.base === false ? {} : { faces: { 0: BASE } }) });
  }
  labels(o: { h?: boolean; S?: string; V?: string; wide?: boolean } = {}): El[] {
    const { x, y, z, lab } = this;
    const O = v3([0, 0, 0]),
      X = v3([x, 0, 0]),
      Y = v3([0, y, 0]),
      Z = v3([0, 0, z]);
    return flat([
      beside('lx', O, X, lab.x, -14, { pen: 'b' }),
      o.V || o.S ? null : beside('ly', O, Y, lab.y, -12, { pen: 'b', at: 0.62, box: true, size: 14 }),
      seg('lh', O, Z, { pen: 'c', w: 2.8 }),
      o.h === false ? null : beside('lz', O, Z, lab.z, 22, { pen: 'c' }),
      ang('la', Z, O, X, { right: true, r: 9, w: 1.4, pen: 'c' }),
      /* 底面が小さいときは、面積の数字を右の外に書く */
      o.S ? (o.wide === false ? txt('S', v3([x * 0.6, y * 0.4, 0]), o.S, { pen: 'b', bold: true, size: 15, dx: 9, anchor: 'l' }) : txt('S', v3([x * 0.42, y * 0.3, 0]), o.S, { pen: 'b', bold: true, size: 14, dy: 1 })) : null,
      o.V ? txt('V', v3([x * 0.3, 0, z * 0.3]), o.V, { pen: 'e', bold: true, size: 17, box: true }) : null,
    ]);
  }
  get frame(): Frame {
    return frameOf([[...this.els(), ...this.labels()]], { maxH: 214 });
  }
  stand(o: { S?: string; V?: string } = {}): Scene {
    return put(this.frame, [this.els(), this.labels({ S: o.V ? undefined : o.S, V: o.V, wide: this.x * scaleOf(this.frame) > 118 && !o.S?.includes('/') })], `${this.name}を、直角三角形の面を下にして置いた図`);
  }
  /** 底面の直角三角形を、真上から見た図 */
  face(o: { S?: string } = {}): Scene {
    const { x, y, lab } = this;
    return fit(
      [
        poly('t-f0', [[0, 0], [0, y], [x, 0]], { ...BASE, line: false }),
        poly('fo', [[0, 0], [x, 0], [0, y]], { w: 2.2 }),
        ang('fa', [x, 0], [0, 0], [0, y], { right: true, r: 10, w: 1.4, pen: 'b' }),
        beside('lx', [0, 0], [x, 0], lab.x, -14, { pen: 'b', size: 16 }),
        beside('ly', [0, 0], [0, y], lab.y, 24, { pen: 'b', size: 16 }),
        o.S ? txt('S', [x * 0.3, y * 0.27], o.S, { pen: 'b', bold: true, size: 16 }) : null,
      ],
      '底面の直角三角形を、真上から見た図',
      { maxH: 178 },
    );
  }
}

/* ---- 直方体から三角錐を切り取る ---- */

export class CutFig {
  readonly a: number;
  readonly b: number;
  readonly h: number;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly lab: { a: string; b: string; h: string; x: string; y: string; z: string };
  readonly name: string;
  readonly tet: CornerFig;
  constructor(name: string, d: { a: number; b: number; h: number; x: number; y: number; z: number }, lab: CutFig['lab']) {
    const m = Math.max(d.a, d.b, d.h);
    const s = (v: number): number => clamp(v / m, 0.45, 1) * 4;
    this.name = name;
    this.a = s(d.a);
    this.b = s(d.b);
    this.h = s(d.h);
    this.x = this.a * clamp(d.x / d.a, 0.32, 1);
    this.y = this.b * clamp(d.y / d.b, 0.32, 1);
    this.z = this.h * clamp(d.z / d.h, 0.32, 1);
    this.lab = lab;
    this.tet = new CornerFig('三角錐', d.x, d.y, d.z, { x: lab.x, y: lab.y, z: lab.z });
  }
  /** 切り取る三角錐の頂点（直方体の、手前の右の上の角から） */
  private piece(d: number = 0): P3[] {
    const { a, h, x, y, z } = this;
    const m: P3 = [1.5 * d, -0.5 * d, 0.95 * d];
    return ([[a, 0, h], [a - x, 0, h], [a, y, h], [a, 0, h - z]] as P3[]).map((p) => add3(p, m));
  }
  /** 残りの立体 */
  private rest(): Solid {
    const { a, b, h, x, y, z } = this;
    const v: P3[] = [[0, 0, 0], [a, 0, 0], [a, b, 0], [0, b, 0], [0, 0, h], [a, b, h], [0, b, h], [a - x, 0, h], [a, y, h], [a, 0, h - z]];
    const same = (i: number, j: number): boolean => Math.hypot(v[i][0] - v[j][0], v[i][1] - v[j][1], v[i][2] - v[j][2]) < 1e-6;
    /* 切り口が角を通るときは、同じ点を1つにする */
    const id = (i: number): number => (i === 7 && same(7, 4) ? 4 : i === 8 && same(8, 5) ? 5 : i === 9 && same(9, 1) ? 1 : i);
    const f = [
      [0, 3, 2, 1],
      [4, 7, 8, 5, 6],
      [0, 1, 9, 7, 4],
      [1, 2, 5, 8, 9],
      [2, 3, 6, 5],
      [3, 0, 4, 6],
      [7, 9, 8],
    ].map((q) => q.map(id).filter((k, i, w) => w.indexOf(k) === i));
    return { v, f: f.filter((q) => q.length > 2) };
  }
  private box(): Solid {
    return prism([[0, 0], [this.a, 0], [this.a, this.b], [0, this.b]], this.h);
  }
  private boxLabs(): El[] {
    const { a, b, h, x, y, z, lab } = this;
    const full = Math.abs(x - a) + Math.abs(y - b) + Math.abs(z - h) < 1e-9;
    const p = this.piece().map((q) => v3(q));
    return flat([
      beside('ba', v3([0, 0, 0]), v3([a, 0, 0]), lab.a, -14),
      beside('bb', v3([a, 0, 0]), v3([a, b, 0]), lab.b, -20),
      dim('bh', v3([0, 0, 0]), v3([0, 0, h]), lab.h, { off: 18 }),
      full ? null : [beside('cx', p[1], p[0], lab.x, -13, { pen: 'e', size: 13, box: true, at: 0.55 }), beside('cy', p[0], p[2], lab.y, -17, { pen: 'e', size: 13, at: 0.5, box: true }), beside('cz', p[0], p[3], lab.z, 19, { pen: 'e', size: 13, box: true, at: 0.62 })],
    ]);
  }
  private get f1(): Frame {
    return frameOf([[...solidEls('b', this.box(), { cam: CAM3 }), ...this.boxLabs()]]);
  }
  /** 切る前：切り口の三角形を赤でかく */
  start(): Scene {
    const p = this.piece();
    return put(
      this.f1,
      [solidEls('b', this.box(), { cam: CAM3 }), poly('cq', [p[1], p[3], p[2]].map((q) => v3(q)), { pen: 'e', fill: 0.16, w: 2.4 }), this.boxLabs()],
      `${this.name}と、3つの点を通る切り口の三角形`,
    );
  }
  private els(d: number, o: { rest?: number; hi?: 'cut' | 'rest' } = {}): El[] {
    const t = outward({ v: this.piece(d), f: tetF });
    return flat([
      tone(solidEls('b', this.rest(), { cam: CAM3, fill: o.hi === 'rest' ? 0.2 : 0.06, faces: { 6: { pen: 'e', fill: 0.14 } } }), () => ({ o: o.rest })),
      solidEls('t', t, { cam: CAM3, fill: 0.2, faces: { 0: { pen: 'd', fill: 0.2 }, 1: { pen: 'd', fill: 0.16 }, 2: { pen: 'd', fill: 0.16 }, 3: { pen: 'd', fill: 0.16 } } }),
    ]);
  }
  /** 三角錐が、角からはなれて、直角三角形を下にして置かれる */
  take(from: Scene): Shot {
    const to = this.tet.stand();
    const f0 = frameIn(from),
      f1 = frameOf([this.els(1)]);
    const alt = '切り取った三角錐が、はなれていくところ';
    const slide = (u: number): Scene => {
      const els = this.els(ease(u));
      return put(ensure(mixFrame(f0, f1, ease(ramp(u, 0, 0.6))), els), els, alt);
    };
    const mv = rigid(this.piece(1), this.scaled());
    const f2 = this.tet.frame;
    const turn = (u: number): Scene => {
      const e = ease(u);
      const els = flat([e < 0.5 ? tone(solidEls('b', this.rest(), { cam: CAM3, fill: 0.06 }), () => ({ o: 1 - 2 * e })) : null, this.tet.els(mv(e), { base: false })]);
      const s = this.k;
      /* わくのほうを、三角錐の大きさに合わせて近づける */
      const g: Frame = { view: { x0: f2.view.x0 * s, y0: f2.view.y0 * s, x1: f2.view.x1 * s, y1: f2.view.y1 * s }, h: f2.h };
      return put(ensure(mixFrame(f1, g, e), this.tet.els(mv(e), { base: false })), els, '三角錐を回して、直角三角形を下にしているところ');
    };
    return { fig: to, tween: movie([[0.1, cross(from, slide(0))], [0.34, slide], [0.4, turn], [0.16, (u) => (u >= 1 ? to : { ...cross(this.big(), to)(u), view: to.view })]]), ms: 3400 };
  }
  /** 直方体の図と、三角錐だけの図の、大きさの比 */
  private get k(): number {
    return this.x / this.tet.x;
  }
  private scaled(): P3[] {
    /* 直方体の図での大きさのまま、三角錐を置いた形 */
    return [[0, 0, 0], [this.x, 0, 0], [0, this.y, 0], [0, 0, this.z]];
  }
  private big(): Scene {
    return put(this.tet.frame, [this.tet.els(this.tet.v, { base: false })], '三角錐');
  }
  /** 残りの立体 */
  left(v?: string): Scene {
    const { a, b, h } = this;
    return put(
      this.f1,
      [solidEls('b', this.rest(), { cam: CAM3, fill: 0.2, faces: { 6: { pen: 'e', fill: 0.22 } } }), tone(solidEls('t', outward({ v: this.piece(), f: tetF }), { cam: CAM3, fill: 0 }), () => ({ o: 0.25, pen: 'g' })), this.boxLabs().filter((e) => !e.id.startsWith('c')), v ? txt('V', v3([a * 0.42, b * 0.1, h * 0.34]), v, { pen: 'e', bold: true, size: 18, box: true }) : null],
      `${this.name}から三角錐を切り取った、残りの立体`,
    );
  }
}

/* ---- 正方形の紙を折る ---- */

export class FoldFig {
  readonly n = 4;
  readonly lab: { a: string; m: string };
  readonly tet: CornerFig;
  constructor(lab: { a: string; m: string }) {
    this.lab = lab;
    this.tet = new CornerFig('三角錐', 1, 1, 2, { x: lab.m, y: lab.m, z: lab.a });
  }
  /** 底面 AEF（折らない三角形）と、集まった点 P */
  private get base(): P2[] {
    const n = this.n;
    return [[0, 0], [n, n / 2], [n / 2, n]];
  }
  private get apex(): P3 {
    const n = this.n;
    return [(2 * n) / 3, (2 * n) / 3, n / 3];
  }
  private labs(): El[] {
    const n = this.n,
      { a, m } = this.lab;
    return [
      beside('fa', [0, 0], [0, n], a, 24, {}),
      beside('fb', [n, 0], [n, n / 2], m, -20, {}),
      beside('fc', [n, n / 2], [n, n], m, -20, {}),
      beside('fd', [n, n], [n / 2, n], m, -13, {}),
      beside('fe', [n / 2, n], [0, n], m, -13, {}),
      txt('A', [0, 0], 'A', { dx: -10, dy: 9 }),
      txt('B', [n, 0], 'B', { dx: 11, dy: 9 }),
      txt('C', [n, n], 'C', { dx: 11, dy: -9 }),
      txt('D', [0, n], 'D', { dx: -11, dy: -9 }),
      txt('E', [n, n / 2], 'E', { dx: -12, dy: 1 }),
      txt('F', [n / 2, n], 'F', { dx: 1, dy: 14 }),
    ];
  }
  private net(t: number, cam: Cam = CAM3): El[] {
    return tone(netPyr('n', this.base, this.apex, t, cam).els, (id) => (id === 'n-b' ? { pen: 'c', fill: 0.2 } : { pen: 'a', fill: 0.18 }));
  }
  start(o: { S?: string } = {}): Scene {
    return fit([this.net(1), tone(this.labs(), () => null), o.S ? txt('V', [this.n * 0.58, this.n * 0.55], o.S, { pen: 'e', bold: true, size: 18, box: true }) : null], '正方形の紙 ABCD と、折り目 AE・EF・FA。E は辺 BC の真ん中、F は辺 CD の真ん中', { maxH: 206 });
  }
  /** 紙を折って、三角錐にする */
  fold(from: Scene): Shot {
    const f0 = frameIn(from);
    const cam: Cam = CAM3;
    const f1 = frameOf([this.net(0, cam)], { maxH: 200 });
    const alt = '紙を折ると、B・C・D が1つの点に集まって、三角錐になるところ';
    const at = (u: number): Scene => {
      const t = 1 - ease(u),
        els = this.net(t, cam);
      const o = 1 - ramp(u, 0, 0.18);
      return put(ensure(mixFrame(f0, f1, ease(u)), els), [els, o > 0 ? this.labs().map((e): El => ({ ...e, o })) : null], alt);
    };
    const T = this.tet,
      n = this.n,
      k = n / T.z;
    /* 三角錐の頂点を、P（直角の角）・E・F・A の順にならべて、直角三角形 PEF を下にする */
    const P: P3[] = [this.apex, [n, n / 2, 0], [n / 2, n, 0], [0, 0, 0]];
    const mv = rigid(P, T.v.map((p): P3 => [p[0] * k, p[1] * k, p[2] * k]));
    const to = T.stand();
    const f2: Frame = { view: { x0: T.frame.view.x0 * k, y0: T.frame.view.y0 * k, x1: T.frame.view.x1 * k, y1: T.frame.view.y1 * k }, h: T.frame.h };
    const turn = (u: number): Scene => {
      const e = ease(u),
        els = T.els(mv(e), { base: false });
      return put(ensure(mixFrame(f1, f2, e), els), els, '三角錐を回して、直角三角形を下にしているところ');
    };
    const end = put(T.frame, [T.els(T.v, { base: false })], '三角錐');
    return { fig: to, tween: movie([[0.46, at], [0.06, cross(at(1), turn(0))], [0.32, turn], [0.16, (u) => (u >= 1 ? to : { ...cross(end, to)(u), view: to.view })]]), ms: 4200 };
  }
  /** 折らない三角形 AEF を下にして置いた図。x はその高さ */
  lay(o: { S?: string; x?: string; V?: string } = {}): Scene {
    const n = this.n,
      cam: Cam = { yaw: -56, pitch: 26 };
    const v: P3[] = [[0, 0, 0], [n, n / 2, 0], [n / 2, n, 0], this.apex];
    const ft: P3 = [this.apex[0], this.apex[1], 0];
    const p = v.map((q) => v3(q, cam));
    return fit(
      [
        solidEls('w', outward({ v, f: [[0, 2, 1], [0, 1, 3], [1, 2, 3], [2, 0, 3]] }), { cam, fill: 0.1, faces: { 0: { pen: 'c', fill: 0.3 } } }),
        seg('wh', p[3], v3(ft, cam), { pen: 'e', dash: true, w: 1.9 }),
        txt('wa', p[0], 'A', { dx: -11, dy: 3 }),
        txt('we', p[1], 'E', { dx: 8, dy: 11 }),
        txt('wf', p[2], 'F', { dx: 11, dy: -4 }),
        o.x ? txt('wx', v3([ft[0], ft[1], n / 6], cam), o.x, { pen: 'e', dx: -21, dy: 3, box: true }) : null,
        o.S ? txt('S', v3([n * 0.52, n * 0.4, 0], cam), o.S, { pen: 'c', bold: true, size: 14, dx: 4 }) : null,
      ],
      '折らない三角形 AEF を底面にして置いた三角錐',
      { maxH: 190 },
    );
  }
}

/* ---- 三角柱を、3つの点を通る平面で切る ---- */

export class WedgeFig {
  readonly a: number;
  readonly b: number;
  readonly H: number;
  readonly p: number;
  readonly q: number;
  readonly lab: { a: string; b: string; H: string; p?: string; q?: string };
  /** 切る平面が、柱の上の辺まで通るか */
  readonly full: boolean;
  constructor(d: { a: number; b: number; H: number; p: number; q: number }, lab: WedgeFig['lab']) {
    const m = Math.max(d.a, d.b, d.H);
    const s = (v: number, lo: number): number => clamp(v / m, lo, 1) * 4;
    this.a = s(d.a, 0.55);
    this.b = s(d.b, 0.5);
    this.H = s(d.H, 0.6);
    this.p = this.H * clamp(d.p / d.H, 0.25, 1);
    this.q = this.H * clamp(d.q / d.H, 0.25, 1);
    this.full = d.p === d.H && d.q === d.H;
    this.lab = lab;
  }
  private readonly cam: Cam = { yaw: -38, pitch: 20 };
  private at(p: P3): P2 {
    return view3(p, this.cam);
  }
  private get low(): Solid {
    const { a, b, p, q } = this;
    return outward({ v: [[a, 0, 0], [a, b, 0], [a, b, q], [a, 0, p], [0, 0, 0]], f: [[0, 1, 2, 3], [0, 4, 1], [1, 4, 2], [2, 4, 3], [3, 4, 0]] });
  }
  private up(d: number): Solid {
    const { a, b, H, p, q } = this;
    const z = d * 1.1;
    const v: P3[] = [[a, 0, p + z], [a, b, q + z], [a, b, H + z], [a, 0, H + z], [0, 0, z], [0, 0, H + z]];
    const same = (i: number, j: number): boolean => Math.abs(v[i][2] - v[j][2]) < 1e-9 && v[i][0] === v[j][0] && v[i][1] === v[j][1];
    const id = (i: number): number => (i === 0 && same(0, 3) ? 3 : i === 1 && same(1, 2) ? 2 : i);
    const f = [[0, 1, 2, 3], [3, 2, 5], [1, 4, 5, 2], [0, 3, 5, 4], [0, 4, 1]].map((g) => g.map(id).filter((k, i, w) => w.indexOf(k) === i)).filter((g) => g.length > 2);
    return outward({ v, f });
  }
  private names(d: number): El[] {
    const { a, b, H, p, q, full } = this,
      z = d * 1.1;
    const N: [string, P3, number, number][] = [
      ['B', [a, 0, 0], 2, 13],
      ['C', [a, b, 0], 11, 4],
      ['A', [0, 0, 0], -11, 5],
      ['E', [a, 0, H + z], -6, -11],
      ['F', [a, b, H + z], 11, -3],
      ['D', [0, 0, H + z], -10, -6],
    ];
    if (!full) N.push(['P', [a, 0, p], -11, -3], ['Q', [a, b, q], 11, 0]);
    /* P と E、Q と F が近いときは、名前を上と下にはなす */
    if (!full && H - p < 0.75) {
      N[3] = ['E', N[3][1], 0, -12];
      N[6] = ['P', N[6][1], -11, 6];
    }
    if (!full && H - q < 0.75) {
      N[4] = ['F', N[4][1], 11, -9];
      N[7] = ['Q', N[7][1], 12, 7];
    }
    return N.map(([n, x, dx, dy]) => txt(`v${n}`, this.at(x), n, { dx, dy, size: 14 }));
  }
  private labs(): El[] {
    const { a, b, H, p, q, lab, full } = this;
    return flat([
      seg('lal', this.at([0, 0, 0]), this.at([a, 0, 0]), { pen: 'c', w: 2.8 }),
      beside('la', this.at([0, 0, 0]), this.at([a, 0, 0]), lab.a, -14, { pen: 'c', size: 14 }),
      beside('lb', this.at([a, 0, 0]), this.at([a, b, 0]), lab.b, -16, { pen: 'b', size: 14 }),
      dim('lH', this.at([0, 0, 0]), this.at([0, 0, H]), lab.H, { off: 18, size: 14 }),
      full ? null : [beside('lp', this.at([a, 0, 0]), this.at([a, 0, p]), lab.p ?? '', -19, { pen: 'e', size: 13, box: true }), beside('lq', this.at([a, b, 0]), this.at([a, b, q]), lab.q ?? '', -19, { pen: 'e', size: 13 })],
    ]);
  }
  private get f1(): Frame {
    return frameOf([[...solidEls('b', this.up(0), { cam: this.cam }), ...solidEls('l', this.low, { cam: this.cam }), ...this.labs(), ...this.names(0)]], { maxH: 226 });
  }
  private els(d: number, o: { lo?: number; hi?: number; base?: boolean } = {}): El[] {
    return flat([
      tone(solidEls('b', this.up(d), { cam: this.cam, fill: 0.08 }), () => ({ o: o.hi })),
      tone(solidEls('l', this.low, { cam: this.cam, fill: 0.16, faces: o.base ? { 0: BASE } : {} }), () => ({ o: o.lo })),
    ]);
  }
  start(): Scene {
    const { a, b, p, q } = this;
    const c = [[0, 0, 0], [a, 0, p], [a, b, q]].map((x) => this.at(x as unknown as P3));
    const s = prism([[0, 0], [a, 0], [a, b]], this.H);
    return put(this.f1, [solidEls('s', s, { cam: this.cam }), poly('cq', c, { pen: 'e', fill: 0.18, w: 2.4 }), this.labs(), this.names(0)], '三角柱 ABC-DEF と、切り口の三角形');
  }
  /** 切った上の立体が、持ち上がって消える */
  take(from: Scene): Shot {
    const alt = '切った下の立体。長方形や台形の面を底面とみると、A が頂点の四角錐';
    const f0 = frameIn(from),
      f = frameOf([[...solidEls('l', this.low, { cam: this.cam }), ...this.labs().filter((e) => e.id !== 'lH'), ...this.names(0).filter((e) => !'vDvEvF'.includes(e.id))]], { maxH: 214 });
    const fin = put(f, [this.els(0, { hi: 0.0, base: true }).filter((e) => e.id.startsWith('l-')), this.labs().filter((e) => e.id !== 'lH'), this.names(0).filter((e) => !'vDvEvF'.includes(e.id) || (this.full && e.id !== 'vD'))], alt);
    const f2 = frameOf([this.els(1)], { maxH: 226 });
    const at = (u: number): Scene => {
      const els = this.els(ease(u), { hi: 1 - ramp(u, 0.75, 1) * 0.6 });
      return put(ensure(mixFrame(f0, f2, ease(u)), els), els, alt);
    };
    return { fig: fin, tween: movie([[0.12, cross(from, at(0))], [0.5, at], [0.38, cross(at(1), fin)]]), ms: 2800 };
  }
  /** 四角錐に、底面積や体積を書く */
  low3(o: { S?: string; V?: string } = {}): Scene {
    const { a, b, p, q } = this;
    const f = frameOf([[...solidEls('l', this.low, { cam: this.cam }), ...this.labs().filter((e) => e.id !== 'lH'), ...this.names(0).filter((e) => !'vDvEvF'.includes(e.id))]], { maxH: 214 });
    return put(f, [this.els(0, { base: true }).filter((e) => e.id.startsWith('l-')), this.labs().filter((e) => e.id !== 'lH'), this.names(0).filter((e) => !'vDvEvF'.includes(e.id) || (this.full && e.id !== 'vD')), txt(o.V ? 'V' : 'S', o.V ? this.at([a * 0.66, 0, p * 0.3]) : this.at([a, b * (this.full ? 0.5 : 0.64), Math.min(lerp(p, q, 0.3), lerp(p, q, 0.9)) * 0.52]), o.V ?? o.S ?? '', { pen: o.V ? 'e' : 'b', bold: true, size: o.V ? 16 : 14, box: !!o.V })], '切り取った四角錐。底面は右がわの、たてに立っている面。高さは辺 AB');
  }
  /** 残った上の立体 */
  up3(v?: string): Scene {
    const { a, H } = this;
    return put(this.f1, [this.els(0, { lo: 0.25 }).map((e): El => (e.id.startsWith('b-f') && e.k === 'poly' ? { ...e, fill: 0.2 } : e)), this.labs(), this.names(0), v ? txt('V', this.at([a * 0.4, 0, H * 0.63]), v, { pen: 'e', bold: true, size: 17, box: true }) : null], '三角柱から、四角錐をのぞいた残りの立体');
  }
}

/* ---- ななめに切った円柱 ---- */

export class SlantFig {
  readonly R = 2.4;
  readonly a: number;
  readonly b: number;
  readonly lab: { r: string; a: string; b: string; ab: string };
  constructor(d: { r: number; a: number; b: number }, lab: SlantFig['lab']) {
    const s = this.R / d.r;
    const q = clamp((d.a + d.b) * s, 4.6, 6.4) / ((d.a + d.b) * s);
    let a = d.a * s * q,
      b = d.b * s * q;
    /* ななめの形が分かるように、差をつける */
    const w = b - a,
      need = clamp(w, 1.1, 3);
    a -= (need - w) / 2;
    b += (need - w) / 2;
    this.a = Math.max(a, 0.9);
    this.b = b;
    this.lab = lab;
  }
  private readonly sp = Math.sin(CAMR.pitch * RAD);
  private readonly cp = Math.cos(CAMR.pitch * RAD);
  /** 切り口の点（角 t）。高さは、左で a、右で b。up なら、上にのせるもう1つ（左で b、右で a の厚み）*/
  private rim(t: number, dz: number = 0): P2 {
    const z = this.a + ((this.b - this.a) * (1 + Math.cos(t * RAD))) / 2 + dz;
    return view3([this.R * Math.cos(t * RAD), this.R * Math.sin(t * RAD), z], CAMR);
  }
  private low(o: { fill?: number; pen?: 'a' | 'd' } = {}): El[] {
    const { R, a, b, sp, cp } = this;
    const N = 40;
    const back = Array.from({ length: N + 1 }, (_, i) => this.rim((180 * i) / N)),
      fr = Array.from({ length: N + 1 }, (_, i) => this.rim(180 + (180 * i) / N));
    return [
      poly('Lf', [...Array.from({ length: N + 1 }, (_, i): P2 => [R * Math.cos((180 + (180 * i) / N) * RAD), R * sp * Math.sin((180 + (180 * i) / N) * RAD)]), ...[...fr].reverse()], { pen: o.pen ?? 'a', fill: o.fill ?? 0.16, line: false, enter: 'fade' }),
      poly('Lt', [...back, ...fr], { pen: 'e', fill: 0.14, w: 2 }),
      arc('Lb', [0, 0], R, 0, 180, { ry: R * sp, dash: true, w: 1.5 }),
      arc('Lc', [0, 0], R, 180, 360, { ry: R * sp }),
      seg('Ll', [-R, 0], [-R, a * cp]),
      seg('Lr', [R, 0], [R, b * cp]),
    ];
  }
  private upper(dz: number, o: number = 1): El[] {
    const { R, a, b, sp, cp } = this,
      T = (a + b) * cp + dz * cp;
    const N = 40;
    const fr = Array.from({ length: N + 1 }, (_, i) => this.rim(180 + (180 * i) / N, dz));
    const els: El[] = [
      poly('Uf', [...fr, ...Array.from({ length: N + 1 }, (_, i): P2 => [R * Math.cos((360 - (180 * i) / N) * RAD), T + R * sp * Math.sin((360 - (180 * i) / N) * RAD)])], { pen: 'd', fill: 0.16, line: false }),
      poly('Ut', [...Array.from({ length: N + 1 }, (_, i) => this.rim((180 * i) / N, dz)), ...fr], { pen: 'd', w: 1.5, dash: true }),
      arc('Ub', [0, T], R, 0, 180, { ry: R * sp }),
      arc('Uc', [0, T], R, 180, 360, { ry: R * sp }),
      seg('Ul', [-R, (a + dz) * cp], [-R, T]),
      seg('Ur', [R, (b + dz) * cp], [R, T]),
    ];
    return o >= 1 ? els : els.map((e): El => ({ ...e, o }));
  }
  /** 下の立体の写し。ang 度まわして、真ん中が高さ y に来るように置く。90度をこえると、底の円がこちらから見えて、切り口がかくれる */
  private twin(ang: number, y: number, o: number = 1): El[] {
    const { R, sp } = this,
      c0 = this.mid,
      N = 40;
    const cs = Math.cos(ang * RAD),
      sn = Math.sin(ang * RAD);
    const mv = (p: P2): P2 => [cs * p[0] - sn * (p[1] - c0), y + sn * p[0] + cs * (p[1] - c0)];
    const run = (g: (t: number) => P2, t0: number, t1: number): P2[] => Array.from({ length: N + 1 }, (_, i) => mv(g(lerp(t0, t1, i / N))));
    const base = (t: number): P2 => [R * Math.cos(t * RAD), R * sp * Math.sin(t * RAD)],
      rim = (t: number): P2 => this.rim(t);
    const past = ang > 90;
    const line = { open: true, enter: 'none' as const };
    return [
      /* 見えている側面は、手前のふちから手前のふちまで。さかさになると、手前とおくが入れかわる */
      poly('Gf', past ? [...run(base, 180, 0), ...run(rim, 0, 180)] : [...run(base, 180, 360), ...run(rim, 360, 180)], { pen: 'd', fill: 0.16, line: false, enter: 'none' }),
      past ? null : poly('Gt', [...run(rim, 0, 180), ...run(rim, 180, 360)], { pen: 'd', fill: 0.14, line: false, enter: 'none' }),
      poly('Gu', run(rim, 0, 180), { ...line, pen: 'd', w: 2 }),
      poly('Gv', run(rim, 180, 360), { ...line, pen: 'd', w: past ? 1.5 : 2, dash: past }),
      poly('Gb', run(base, 0, 180), { ...line, w: past ? 2 : 1.5, dash: !past }),
      poly('Gc', run(base, 180, 360), { ...line, w: 2 }),
      poly('Gl', [mv([-R, 0]), mv(rim(180))], { ...line, w: 2 }),
      poly('Gr', [mv([R, 0]), mv(rim(360))], { ...line, w: 2 }),
    ].flatMap((e): El[] => (e ? [o < 1 ? { ...e, o } : e] : []));
  }
  /** 下の立体の、真ん中の高さ */
  private get mid(): number {
    return ((this.a + this.b) * this.cp) / 4;
  }
  private labs(): El[] {
    const { R, a, b, cp, lab } = this;
    return [
      seg('rl', [0, 0], [R, 0], { pen: 'b', w: 2.4 }),
      dotp('o', [0, 0], { r: 3, pen: 'b' }),
      rimText('rt', [0, 0], R, lab.r, { size: 15 }),
      dim('da', [-R, 0], [-R, a * cp], lab.a, { pen: 'c', off: 17 }),
      dim('db', [R, b * cp], [R, 0], lab.b, { pen: 'c', off: 17 }),
    ];
  }
  start(): Scene {
    return fit([this.low(), this.labs()], 'ななめに切った円柱。低いほうと高いほうの高さが書いてある', { maxH: 210 });
  }
  private get f2(): Frame {
    return frameOf([[...this.low(), ...this.upper(0), ...this.labs(), dim('dd', [-this.R - 1.6, 0], [-this.R - 1.6, (this.a + this.b) * this.cp], this.lab.ab, { off: 14 })]], { maxH: 230 });
  }
  private whole(o: { V?: string; half?: boolean } = {}): Scene {
    const { R, a, b, cp, lab } = this;
    return put(this.f2, [this.low({ fill: o.half ? 0.3 : 0.16 }), this.upper(0, o.half ? 0.35 : 1), this.labs().filter((e) => !(e.id === 'da' || e.id === 'db')), dim('dd', [-R - 0.1, 0], [-R - 0.1, (a + b) * cp], lab.ab, { pen: 'c', off: 17 }), o.V ? txt('V', o.half ? [0, (a * 0.62 + 0.2) * cp] : [0, ((a + b) / 2) * cp], o.V, { pen: 'e', bold: true, size: 17, box: true }) : null], o.half ? '2つ合わせた円柱の、半分' : '同じ立体をさかさにして重ねると、1つの円柱になる図');
  }
  /** 同じ立体を、さかさにして上から重ねる */
  pair(from: Scene): Shot {
    const to = this.whole();
    const f0 = frameIn(from),
      f1 = frameIn(to);
    const { R, a, b, cp, mid } = this;
    /* もう1つを、上へ持ち上げる → 半回転してさかさにする → 下ろして重ねる */
    const top = b * cp + Math.hypot(R, b * cp - mid) + 0.2,
      end = (a + b) * cp - mid;
    const at = (u: number): Scene => {
      const y = u < 0.7 ? lerp(mid, top, ease(ramp(u, 0, 0.3))) : lerp(top, end, ease(ramp(u, 0.7, 1)));
      const els = [...this.low(), ...this.twin(180 * ease(ramp(u, 0.24, 0.72)), y, ramp(u, 0, 0.06))];
      return put(ensure(mixFrame(f0, f1, ease(ramp(u, 0, 0.8))), els), els, to.alt);
    };
    return { fig: to, tween: movie([[0.1, cross(from, at(0))], [0.7, at], [0.2, cross(at(1), to)]]), ms: 3600 };
  }
  total(V: string, half: boolean): Scene {
    return this.whole({ V, half });
  }
}

/* ---- 立方体の面のまん中を結んだ、正八面体 ---- */

export class OctaFig {
  readonly n = 4;
  readonly lab: { a: string; m: string };
  constructor(lab: { a: string; m: string }) {
    this.lab = lab;
  }
  private readonly cam: Cam = { yaw: -20, pitch: 17 };
  private get v(): P3[] {
    const n = this.n,
      m = n / 2;
    return [[m, 0, m], [n, m, m], [m, n, m], [0, m, m], [m, m, n], [m, m, 0]];
  }
  private solid(part: 'all' | 'up' | 'low', dz: number = 0): Solid {
    const v = this.v.map((p): P3 => [p[0], p[1], p[2] + dz]);
    const up = [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]],
      lo = [[1, 0, 5], [2, 1, 5], [3, 2, 5], [0, 3, 5]];
    return part === 'all' ? { v, f: [...up, ...lo] } : part === 'up' ? { v, f: [...up, [0, 3, 2, 1]] } : { v, f: [...lo, [0, 1, 2, 3]] };
  }
  private cube(o: number): El[] {
    const n = this.n;
    return tone(solidEls('b', prism([[0, 0], [n, 0], [n, n], [0, n]], n), { cam: this.cam, fill: 0.02 }), () => ({ o, pen: 'g' }));
  }
  private at(p: P3): P2 {
    return view3(p, this.cam);
  }
  private get f1(): Frame {
    return frameOf([[...this.cube(1), ...this.cubeLabs()]], { maxH: 216 });
  }
  private cubeLabs(): El[] {
    const n = this.n;
    return [beside('ba', this.at([0, 0, 0]), this.at([n, 0, 0]), this.lab.a, -13)];
  }
  start(): Scene {
    return put(this.f1, [this.cube(1), solidEls('o', this.solid('all'), { cam: this.cam, fill: 0.16 }), this.cubeLabs()], '立方体と、その面のまん中の点を結んだ正八面体');
  }
  /** 上と下の、2つの四角錐に分ける */
  split(from: Scene): Shot {
    const f0 = frameIn(from);
    const body = (d: number): El[] => [...solidEls('p', this.solid('low', -d), { cam: this.cam, fill: 0.14, faces: { 4: { pen: 'b', fill: 0.26 } } }), ...solidEls('o', this.solid('up', d), { cam: this.cam, fill: 0.18, faces: { 4: { pen: 'b', fill: 0.26 } } })];
    const f1 = frameOf([[...this.cube(1), ...body(0.7)]], { maxH: 228 });
    const at = (u: number): Scene => put(mixFrame(f0, f1, ease(u)), [this.cube(lerp(1, 0.35, u)), body(0.7 * ease(u))], '正八面体を、上と下の2つの正四角錐に分けた図');
    return { fig: at(1), tween: movie([[0.2, cross(from, at(0))], [0.8, at]]), ms: 1900 };
  }
  /** まん中の正方形を、真上から見た図 */
  face(o: { S?: string } = {}): Scene {
    const n = this.n,
      m = n / 2;
    return fit(
      [
        poly('fo', [[0, 0], [n, 0], [n, n], [0, n]], { pen: 'g', w: 1.6 }),
        poly('p-f4', [[m, 0], [n, m], [m, n], [0, m]], { ...BASE, w: 2.3 }),
        seg('d1', [0, m], [n, m], { pen: 'b', dash: true, w: 1.6 }),
        seg('d2', [m, 0], [m, n], { pen: 'b', dash: true, w: 1.6 }),
        o.S ? null : [beside('dt', [0, m], [n, m], this.lab.a, 11, { pen: 'b', at: 0.7, size: 14 }), beside('du', [m, 0], [m, n], this.lab.a, 20, { pen: 'b', at: 0.28, size: 14 })],
        beside('fa', [0, 0], [n, 0], this.lab.a, -13, { size: 15 }),
        o.S ? txt('S', [m, m], o.S, { pen: 'b', bold: true, size: 17, box: true }) : null,
      ],
      '真上から見た図。底面の正方形の対角線は、立方体の1辺と同じ長さ',
      { maxH: 188 },
    );
  }
  toFace(from: Scene): Shot {
    const to = this.face();
    const f0 = frameIn(from);
    const at = (u: number): Scene => {
      const e = ease(u),
        cam = mixCam(this.cam, TOP, e),
        n = this.n;
      const els: El[] = [...tone(solidEls('b', prism([[0, 0], [n, 0], [n, n], [0, n]], n), { cam, fill: 0 }), () => ({ o: 0.5, pen: 'g' })), poly('p-f4', this.v.slice(0, 4).map((p) => view3(p, cam)), { ...BASE, w: 2.3 })];
      return put(ensure(mixFrame(f0, frameIn(to), e), els), els, to.alt);
    };
    return { fig: to, tween: movie([[0.15, cross(from, at(0))], [0.65, at], [0.2, cross(at(1), to)]]), ms: 1700 };
  }
  /** 上の四角錐だけ（高さは、立方体の1辺の半分） */
  half(o: { V?: string } = {}): Scene {
    const n = this.n,
      m = n / 2;
    const T = this.at([m, m, n]),
      O = this.at([m, m, m]);
    return put(
      this.f1,
      [this.cube(0.4), solidEls('o', this.solid('up'), { cam: this.cam, fill: 0.2, faces: { 4: { pen: 'b', fill: 0.3 } } }), seg('hl', T, O, { pen: 'c', dash: true, w: 1.9 }), o.V ? null : txt('ht', [O[0], (O[1] + T[1]) / 2], this.lab.m, { pen: 'c', dx: 21, box: true }), o.V ? txt('V', this.at([m, m, m * 1.35]), o.V, { pen: 'd', bold: true, size: 16, box: true }) : null, this.cubeLabs()],
      '上の正四角錐。高さは、立方体の1辺の半分',
    );
  }
  total(v: string): Scene {
    return put(this.f1, [this.cube(0.6), solidEls('o', this.solid('all'), { cam: this.cam, fill: 0.26 }), txt('V', this.at([this.n / 2, this.n / 2, this.n / 2]), v, { pen: 'e', bold: true, size: 18, box: true }), this.cubeLabs()], '正八面体の体積を書いた図');
  }
}
