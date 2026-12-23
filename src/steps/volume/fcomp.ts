/* 組み合わせた立体・くりぬいた立体・回転体の図。どれも、まわる軸が1本のまるい立体なので、同じしくみで描く。
 *
 * 1つの図は「部分」（下の立体 A と、上（くりぬく所）の立体 B）でできている。
 * sep を 0 → 1 にすると、B が上へはなれて、「2つの立体に分けて考える」が目で見える。 */
import { ang } from '../../figure/scene.ts';
import {
  CAMR,
  FRONT,
  RAD,
  arc,
  ball,
  beside,
  circ,
  clamp,
  cross,
  dim,
  dotp,
  ease,
  edgeR,
  ensure,
  fit,
  frameIn,
  frameOf,
  leftBy,
  lerp,
  lidText,
  mixCam,
  mixFrame,
  movie,
  poly,
  put,
  ramp,
  rimText,
  round,
  scaleOf,
  seg,
  tone,
  txt,
  view3,
  wide,
  type Cam,
  type El,
  type Frame,
  type Look,
  type P2,
  type Pen,
  type Scene,
} from './figs.ts';
import type { Shot } from './fprism.ts';

export type Form = 'cyl' | 'cone' | 'ball' | 'half' | 'tower' | 'bore' | 'pipe' | 'drop' | 'dome' | 'two' | 'cap' | 'twin' | 'frus' | 'scoop';
/** 長さ（本当の値）。R 下（外）の半径、r 上（穴）の半径、h 下の立体の高さ、k 上の立体（くりぬく立体）の高さ */
export interface Dims {
  R: number;
  r?: number;
  h?: number;
  k?: number;
}
/** 寸法の文字（記法）。無いものは描かない。H は全体の高さ、l・m は母線（上・下） */
export interface CLab {
  R?: string;
  r?: string;
  h?: string;
  k?: string;
  l?: string;
  m?: string;
  H?: string;
}
/** 面の名前：side 下の立体の側面、top 上の立体の側面（球の面）、in 穴の中の面、base 下の底面、lid 上の面（輪の形もふくむ）、join くっつく面 */
export type Face = 'side' | 'top' | 'in' | 'base' | 'lid' | 'join';
export type Paint = Partial<Record<Face, Look>>;

const RR = 3;
const SP = Math.sin(CAMR.pitch * RAD),
  CP = Math.cos(CAMR.pitch * RAD);
/** くりぬく形か */
const HOLE: readonly Form[] = ['bore', 'pipe', 'scoop'];

export class CompFig {
  readonly form: Form;
  readonly R = RR;
  readonly r: number;
  readonly h: number;
  readonly k: number;
  readonly lab: CLab;
  readonly name: string;
  constructor(name: string, form: Form, d: Dims, lab: CLab) {
    this.name = name;
    this.form = form;
    this.lab = lab;
    const s = RR / d.R;
    this.r = d.r === undefined ? RR : RR * clamp(d.r / d.R, 0.32, form === 'pipe' ? 0.74 : 0.8);
    let h = (d.h ?? 0) * s,
      k = (d.k ?? 0) * s;
    if (form === 'half' || form === 'ball') h = k = RR;
    /* 円柱・円錐だけのときは、fround.ts の図と同じ高さにする（回転したあと、その図へつなぐため） */
    else if (form === 'cyl') h = 2 * RR * clamp(h / (2 * RR), 0.36, 1.45);
    else if (form === 'cone') h = clamp(h || RR * 1.4, RR * 0.7, RR * 2.5);
    /* 半球をくりぬいた円柱：穴のふかさは、半径と同じ */
    else if (form === 'scoop') {
      k = RR;
      h = h > RR + 1e-6 ? clamp(h, RR * 1.18, 7) : RR;
    } else {
      /* 高すぎ・低すぎは、見やすい高さにとどめる（図は正確ではない） */
      const inner = form === 'bore' || form === 'frus';
      const tot = inner ? h : h + (form === 'drop' || form === 'dome' ? RR * 0.9 : 0) + k;
      const q = clamp(tot, 3.4, 7) / (tot || 1);
      h *= q;
      k *= q;
      if (h) h = Math.max(h, 1.3);
      if (k) k = Math.max(k, 1.3);
      if (inner) k = Math.min(k, h);
      if (form === 'frus') k = Math.min(Math.max((h * this.r) / RR, h * 0.3), h * 0.8);
    }
    this.h = h;
    this.k = k;
  }
  /** くりぬく形か */
  get hole(): boolean {
    return HOLE.includes(this.form);
  }
  /** 上の立体（または、くりぬく立体）がのっている高さ */
  private get zB(): number {
    switch (this.form) {
      case 'bore':
        return this.h - this.k;
      case 'pipe':
        return 0;
      case 'drop':
        return RR;
      case 'frus':
      case 'scoop':
        return this.h - this.k;
      default:
        return this.h;
    }
  }
  /** はなすときの、うごく長さ */
  private get gap(): number {
    switch (this.form) {
      case 'bore':
      case 'scoop':
        return this.k + 0.7;
      case 'pipe':
        return this.h + 0.7;
      default:
        return 2.4;
    }
  }

  /** 立体の部品。sep は、上の立体をはなす割合。a・b は、下・上の立体のこさ */
  body(o: { paint?: Paint; sep?: number; a?: number; b?: number; penA?: Pen; penB?: Pen } = {}): El[] {
    const { form, R, r, h, k } = this;
    const p = o.paint ?? {},
      sep = o.sep ?? 0,
      dz = sep * this.gap,
      off = sep > 0.02;
    const A: El[] = [],
      B: El[] = [];
    const cyl = (id: string, rr: number, hh: number, z: number, x: Parameters<typeof round>[4] = {}): El[] => round(id, rr, rr, hh, { at: [0, 0, z], ...x });
    switch (form) {
      case 'cyl':
        A.push(...cyl('A', R, h, 0, { side: p.side, base: p.base, top: p.lid }));
        break;
      case 'cone':
        A.push(...round('A', R, 0, h, { side: p.side, base: p.base }));
        break;
      case 'ball':
        A.push(...ball('A', R, { at: [0, 0, R], side: p.side }));
        break;
      case 'half':
        A.push(...ball('A', R, { half: 'up', side: p.side, flat: p.base }));
        break;
      case 'tower':
        A.push(...cyl('A', R, h, 0, { side: p.side, base: p.base, top: off ? p.join : { fill: 0 }, lid: off ? 'line' : 'dash' }));
        B.push(...round('B', R, 0, k, { at: [0, 0, h + dz], side: p.top, base: off ? p.join : undefined, noBack: !off }));
        break;
      case 'dome':
        A.push(...cyl('A', R, h, 0, { side: p.side, base: p.base, top: off ? p.join : { fill: 0 }, lid: off ? 'line' : 'dash' }));
        B.push(...ball('B', R, { at: [0, 0, h + dz], half: 'up', side: p.top, flat: off ? p.join : undefined, back: off ? 'dash' : 'none' }));
        break;
      case 'drop':
        A.push(...ball('A', R, { at: [0, 0, R], half: 'down', side: p.side, flat: off ? p.join : undefined, back: off ? 'line' : 'dash' }));
        B.push(...round('B', R, 0, k, { at: [0, 0, R + dz], side: p.top, base: off ? p.join : undefined, noBack: !off }));
        break;
      case 'twin':
        A.push(...round('A', 0, R, h, { side: p.side, top: off ? p.join : { fill: 0 }, lid: off ? 'line' : 'dash' }));
        B.push(...round('B', R, 0, k, { at: [0, 0, h + dz], side: p.top, base: off ? p.join : undefined, noBack: !off }));
        break;
      case 'two':
      case 'cap': {
        const cone = form === 'cap';
        A.push(...cyl('A', R, h, 0, { side: p.side, base: p.base, top: p.lid ?? { fill: 0.05 }, lid: off ? 'line' : 'none' }));
        if (!off) {
          /* 下の立体の上の面の、後ろがわ：上の立体にかくれる所は点線 */
          const a0 = this.hideFrom(cone);
          A.push(arc('A-u0', [0, h * CP], R, 0, a0, { ry: R * SP }), arc('A-u2', [0, h * CP], R, 180 - a0, 180, { ry: R * SP }), arc('A-u1', [0, h * CP], R, a0, 180 - a0, { ry: R * SP, dash: true, w: 1.5 }));
        }
        /* 上の立体が、のっている円（くっつく面）*/
        if (off && p.join) A.push(circ('A-jf', [0, h * CP], r, { ry: r * SP, fill: p.join.fill ?? 0.3, line: false, pen: p.join.pen ?? 'e', enter: 'fade' }));
        B.push(...(cone ? round('B', r, 0, k, { at: [0, 0, h + dz], side: p.top, base: off ? p.join : undefined }) : cyl('B', r, k, h + dz, { side: p.top, top: p.lid, base: off ? p.join : undefined })));
        break;
      }
      case 'bore':
        A.push(...cyl('A', R, h, 0, { side: p.side, base: p.base, top: p.lid ?? { fill: 0 } }));
        A.push(...round('H', 0, R, k, { at: [0, 0, h - k], dash: true, side: p.in ?? { fill: 0.1, pen: 'g' } }).filter((e) => !/-t[bt]$/.test(e.id)));
        if (off) B.push(...round('B', 0, R, k, { at: [0, 0, h - k + dz], side: p.top ?? { pen: 'd', fill: 0.22 }, top: { pen: p.top?.pen ?? 'd', fill: 0.18 } }));
        break;
      case 'scoop':
        A.push(...cyl('A', R, h, 0, { side: p.side, base: p.base, top: p.lid ?? { fill: 0 } }));
        A.push(...ball('H', R, { at: [0, 0, h], half: 'down', dash: true, back: 'none', side: p.in ?? { fill: 0.1, pen: 'g' } }).filter((e) => e.id !== 'H-bt'));
        if (off) B.push(...ball('B', R, { at: [0, 0, h + dz], half: 'down', side: p.top ?? { pen: 'd', fill: 0.22 }, flat: { pen: p.top?.pen ?? 'd', fill: 0.18 } }));
        break;
      case 'pipe':
        A.push(...cyl('A', R, h, 0, { side: p.side, base: p.base, top: p.lid ?? { fill: 0 } }));
        A.push(...round('H', r, r, h, { dash: true, side: p.in ?? { fill: 0.1, pen: 'g' } }).filter((e) => !/-t[bt]$/.test(e.id)));
        /* 上と下の面は、穴のあいた輪の形 */
        A.push(circ('H-top', [0, h * CP], r, { ry: r * SP, w: 2, fill: p.lid ? 0 : 0.05 }));
        if (off) B.push(...round('B', r, r, h, { at: [0, 0, dz], side: p.top ?? { pen: 'd', fill: 0.22 }, top: { pen: p.top?.pen ?? 'd', fill: 0.18 } }));
        break;
      case 'frus': {
        A.push(...round('A', R, r, h - k, { side: p.side, base: p.base, top: p.lid ?? { fill: 0.05 } }));
        const g = round('B', r, 0, k, { at: [0, 0, h - k + dz], side: p.top ?? { fill: off ? 0.2 : 0.02, pen: 'd' }, base: off ? p.join : undefined, dash: !off, noBack: !off });
        B.push(...(off ? g : g.filter((e) => e.id !== 'B-bt')));
      }
    }
    const pA = o.penA,
      pB = o.penB;
    const look = (els: El[], q: number | undefined, pen: Pen | undefined): El[] => (q === undefined && !pen ? els : tone(els, () => ({ o: q, pen: undefined })).map((e): El => (pen && e.k !== 'txt' && !/-(sf|bf|tf|jf)$/.test(e.id) ? { ...e, pen } : e)));
    return [...look(A, o.a, pA), ...look(B, o.b, pB)];
  }
  /** 下の立体の上の円の後ろがわで、上の立体にかくれ始める角 */
  private hideFrom(cone: boolean): number {
    const { R, r, h, k } = this;
    if (!cone) return Math.acos(clamp(r / R, 0, 1)) / RAD;
    const [t, b] = edgeR(r, 0, k, { at: [0, 0, h] });
    for (let a = 2; a < 90; a++) {
      const p: P2 = [R * Math.cos(a * RAD), h * CP + R * SP * Math.sin(a * RAD)];
      /* 円錐の右のふちより左に入ったら、かくれる */
      const x = b[0] + ((p[1] - b[1]) / (t[1] - b[1])) * (t[0] - b[0]);
      if (p[0] < x) return a;
    }
    return 88;
  }

  /** 寸法 */
  labels(o: { skip?: string; dz?: number } = {}): El[] {
    const { form, R, r, h, k, lab } = this;
    const no = (c: string): boolean => (o.skip ?? '').includes(c);
    const out: El[] = [];
    const top = (this.zB + k) * CP,
      jb = this.zB * CP;
    const rad = (id: string, y: number, rr: number, v: string, d: number, left = false): void => {
      out.push(seg(`${id}l`, [0, y], [left ? -rr : rr, y], { pen: 'b', w: 2.4 }), dotp(`${id}o`, [0, y], { r: 3, pen: 'b' }), txt(`${id}t`, [(left ? -rr : rr) / 2, y], v, { pen: 'b', dy: d }));
    };
    /* hw は、その高さでの立体の半分のはば */
    const inner = (id: string, y1: number, y0: number, v: string, at: number, hw: number): void => {
      out.push(seg(`${id}l`, [0, y1], [0, y0], { pen: 'c', dash: true, w: 1.8 }), this.beam(`${id}t`, lerp(y0, y1, at), v, hw, this.s3, 15));
    };
    const edge = (id: string, p: [P2, P2], v: string, d: number, at = 0.46): void => {
      out.push(seg(`${id}l`, p[0], p[1], { pen: 'd', w: 2.6 }), beside(`${id}t`, p[0], p[1], v, d, { pen: 'd', at }));
    };
    /* 半径 */
    if (lab.R && !no('R')) {
      if (form === 'cyl') rad('R', h * CP, R, lab.R, -11);
      else if (form === 'ball') rad('R', R * CP, R, lab.R, -12);
      else if (form === 'drop' || form === 'twin') rad('R', jb, R, lab.R, 12);
      else if (form === 'bore' || form === 'scoop') rad('R', h * CP, R, lab.R, -11);
      else rad('R', 0, R, lab.R, 11);
    }
    if (lab.r && !no('r')) {
      if (form === 'pipe') {
        rad('r', h * CP, r, lab.r, -11, true);
        if (r < R * 0.66) out[out.length - 1] = txt('rt', [-r * 0.5, h * CP + (r * 0.93 + R * 0.98) * SP * 0.5], lab.r, { pen: 'b', size: 14 });
      }
      else if (form === 'two') rad('r', (h + k) * CP, r, lab.r, -11);
      else if (form === 'cap') rad('r', h * CP, r, lab.r, 11);
      else if (form === 'frus') {
        rad('r', (h - k) * CP, r, lab.r, -10);
        /* 上の円が小さいときは、円の外に書く */
        if (r < R * 0.46) out[out.length - 1] = txt('rt', [r, (h - k) * CP], lab.r, { pen: 'b', dx: 7, dy: 3, anchor: 'l' });
      }
    }
    /* 高さ */
    if (lab.h && !no('h')) {
      if (form === 'cone') {
        inner('h', h * CP, 0, lab.h, 0.4, R * 0.6);
        out.push(ang('ha', [0, h * CP], [0, 0], [R, 0], { right: true, r: 8, w: 1.3, pen: 'c' }));
      } else if (form === 'twin') inner('h', h * CP, 0, lab.h, 0.36, R * 0.36);
      else out.push(dim('hh', [R, h * CP], [R, 0], lab.h, { pen: 'c', off: 18 }));
    }
    if (lab.k && !no('k')) {
      if (form === 'two') out.push(dim('kh', [r, (h + k) * CP], [r, h * CP], lab.k, { pen: 'c', off: 18 }));
      else if (form === 'bore') inner('k', h * CP, (h - k) * CP, lab.k, 0.62, R);
      else if (form === 'frus') inner('k', h * CP, (h - k) * CP, lab.k, 0.46, r * 0.54);
      else {
        const at = this.above(R, k, this.s3, 0.48);
        inner('k', top, jb, lab.k, at, (form === 'cap' ? r : R) * (1 - at));
      }
    }
    if (lab.H && !no('H')) out.push(dim('Hh', [-R, 0], [-R, top], lab.H, { pen: 'c', off: 17 }));
    /* 母線 */
    if (lab.l && !no('l')) {
      if (form === 'cone') edge('l', edgeR(R, 0, h), lab.l, 22);
      else if (form === 'bore') edge('l', [[R, h * CP], [0, (h - k) * CP]], lab.l, 17, 0.62);
      else if (form === 'cap') edge('l', edgeR(r, 0, k, { at: [0, 0, h] }), lab.l, 22);
      else if (form === 'frus') edge('l', edgeR(r, 0, k, { at: [0, 0, h - k] }), lab.l, 21);
      else edge('l', edgeR(R, 0, k, { at: [0, 0, this.zB] }), lab.l, 22);
    }
    if (lab.m && !no('m')) {
      if (form === 'twin') edge('m', [[R * 0.985, h * CP], [0, 0]], lab.m, 20);
      else if (form === 'frus') edge('m', edgeR(R, 0, h, { left: true }), lab.m, -22, 0.66);
    }
    return out;
  }
  /** 円錐の中で、底面のおくの点線（半径 rr のだ円）にかからない高さ（円錐の高さ k の何倍か） */
  private above(rr: number, k: number, sc: number, low: number): number {
    return clamp((rr * SP + 13 / sc) / (k * CP), low, 0.76);
  }
  /** 立体の中の高さの点線に、数字をつける。細くて中に入らないときは、立体の左の外に書く。sc は図の縮尺（1 が何 px か） */
  private beam(id: string, y: number, v: string, hw: number, sc: number, size: number): El {
    return hw * sc >= wide(v, size) + 9 ? txt(id, [0, y], v, { pen: 'c', dx: leftBy(v, size), size }) : txt(id, [-hw, y], v, { pen: 'c', dx: -7, anchor: 'r', size });
  }
  /** だいたいの縮尺（寸法の文字を入れる前の図から見つもる） */
  private c3?: number;
  private get s3(): number {
    this.c3 ??= scaleOf(frameOf([this.body()], { maxH: 214 }));
    return this.c3;
  }
  private c2?: number;
  private get s2(): number {
    this.c2 ??= scaleOf(frameOf([this.apart(1)], { maxH: 200 }));
    return this.c2;
  }
  private fr?: Frame;
  get f3(): Frame {
    this.fr ??= frameOf([[...this.body(), ...this.labels()]], { maxH: 228 });
    return this.fr;
  }
  start(alt?: string): Scene {
    return put(this.f3, [this.body(), this.labels()], alt ?? `${this.name}の見取図`);
  }
  /** 見る所に色をつけた図 */
  look(paint: Paint, o: { skip?: string; more?: El[]; alt?: string; a?: number; b?: number } = {}): Scene {
    return put(this.f3, [this.body({ paint, a: o.a, b: o.b }), this.labels({ skip: o.skip }), o.more], o.alt ?? `${this.name}の、面に色をつけた図`);
  }

  /** 2つに分けた図。hi で、一方だけをはっきり見せる。va・vb は、中に書く体積 */
  private apart(sep: number, o: { hi?: 'A' | 'B'; va?: string; vb?: string } = {}): El[] {
    const paint: Paint = { side: { pen: 'a', fill: o.hi === 'B' ? 0.06 : 0.24 }, top: { pen: 'd', fill: o.hi === 'A' ? 0.06 : 0.24 } };
    const lo = 0.34;
    return this.body({ paint, sep, ...(o.hi === 'B' ? { a: lo } : {}), ...(o.hi === 'A' ? { b: lo } : {}) });
  }
  /** 分けた図のわく */
  private get f2(): Frame {
    return frameOf([[...this.apart(1), ...this.sideLabs()]], { maxH: 230 });
  }
  /** 分けたときの寸法（はなれた立体に、それぞれの長さを書く） */
  private sideLabs(hi?: 'A' | 'B', bare: boolean = false): El[] {
    const { form, R, r, h, k, lab } = this,
      dz = this.gap;
    const out: El[] = [];
    const zb = this.zB + dz;
    /* 文字の場所：in 線のすぐ下（上）、low 手前のふちの下、top おくのふちの上、end 線の右はし */
    const rad = (id: string, y: number, rr: number, v: string, w: number | 'low' | 'top' | 'end'): void => {
      const t = `${id}t`;
      out.push(
        seg(`${id}l`, [0, y], [rr, y], { pen: 'b', w: 2.4 }),
        dotp(`${id}o`, [0, y], { r: 3, pen: 'b' }),
        w === 'low' ? rimText(t, [0, y], rr, v) : w === 'top' ? lidText(t, [0, y], rr, v) : w === 'end' ? txt(t, [rr, y], v, { pen: 'b', size: 14, dx: 6, anchor: 'l' }) : txt(t, [rr / 2, y], v, { pen: 'b', dy: w, size: 14 }),
      );
    };
    if (hi !== 'B') {
      if (form === 'drop') rad('R', R * CP, R, lab.R ?? '', 12);
      else if (form === 'twin') rad('R', h * CP, R, lab.R ?? '', -9);
      else if (form !== 'frus') rad('R', 0, R, lab.R ?? '', 'low');
      if (bare && form === 'twin') return out;
      if (lab.h && form === 'twin') out.push(seg('hl', [0, h * CP], [0, 0], { pen: 'c', dash: true, w: 1.8 }), this.beam('ht', h * CP * 0.36, lab.h, R * 0.36, this.s2, 14));
      else if (lab.h && form !== 'frus') out.push(dim('hh', [R, h * CP], [R, 0], lab.h, { pen: 'c', off: 17, size: 14 }));
    }
    if (hi !== 'A') {
      const rb = form === 'tower' || form === 'drop' || form === 'dome' || form === 'twin' || form === 'bore' || form === 'scoop' ? R : r;
      const rv = rb === R && form !== 'two' && form !== 'cap' && form !== 'pipe' && form !== 'frus' ? lab.R : lab.r;
      if (form === 'bore' || form === 'scoop') rad('q', (zb + k) * CP, rb, rv ?? '', 'top');
      else if (form === 'pipe' || form === 'two') rad('q', (zb + (form === 'pipe' ? h : k)) * CP, rb, rv ?? '', 'top');
      else rad('q', zb * CP, rb, rv ?? '', 'end');
      const kv = lab.k ?? (form === 'bore' || form === 'pipe' ? lab.h : undefined);
      if (kv && form !== 'dome' && !(bare && form !== 'pipe' && form !== 'two')) {
        if (form === 'pipe' || form === 'two') out.push(dim('kh', [rb, (zb + (form === 'pipe' ? h : k)) * CP], [rb, zb * CP], kv, { pen: 'c', off: 17, size: 14 }));
        else {
          const at = form === 'bore' ? 0.6 : this.above(rb, k, this.s2, 0.46);
          out.push(seg('kl', [0, (zb + k) * CP], [0, zb * CP], { pen: 'c', dash: true, w: 1.8 }), this.beam('kt', (zb + k * at) * CP, kv, rb * (form === 'bore' ? at : 1 - at), this.s2, 14));
        }
      }
    }
    return out;
  }
  /** 上の立体が、上へはなれていく動き */
  split(from: Scene): Shot {
    const f = this.f2,
      f0 = frameIn(from),
      alt = this.hole ? `${this.name}を、くりぬく前の円柱と、くりぬいた立体に分けた図` : `${this.name}を、2つの立体に分けた図`;
    const labs = this.sideLabs();
    const at = (u: number): Scene => {
      const els = this.apart(ease(ramp(u, 0, 0.8))),
        o = ramp(u, 0.8, 1);
      return put(ensure(mixFrame(f0, f, ease(ramp(u, 0, 0.8))), els), [els, o > 0 ? labs.map((e): El => ({ ...e, o })) : null], alt);
    };
    return { fig: at(1), tween: movie([[0.16, cross(from, at(0))], [0.84, at]]), ms: 2000 };
  }
  /** 分けたまま、一方に注目する */
  part(hi: 'A' | 'B', v?: string): Scene {
    const z = hi === 'A' ? this.midA : this.midB;
    /* 上の立体が細いときは、体積の数字を左の外に書く（立体が数字にかくれないように） */
    const aside = hi === 'B' && 2 * this.wB * scaleOf(this.f2) < 92;
    return put(this.f2, [this.apart(1, { hi }), this.sideLabs(hi, !!v), v ? txt('V', [aside ? -this.wB : 0, z * CP], v, { pen: hi === 'A' ? 'a' : 'd', bold: true, size: 16, box: true, ...(aside ? { anchor: 'r', dx: -9 } : {}) }) : null], `${this.name}の、${hi === 'A' ? '下' : '上'}の立体に注目した図`);
  }
  /** 上の立体の半径 */
  private get wB(): number {
    return this.form === 'pipe' || this.form === 'two' || this.form === 'cap' || this.form === 'frus' ? this.r : this.R;
  }
  private get midA(): number {
    const { form, h, k } = this;
    return form === 'drop' ? RR * 0.42 : form === 'twin' ? h * 0.62 : form === 'frus' ? (h - k) * 0.5 : h * 0.42;
  }
  private get midB(): number {
    const { form, h, k } = this,
      z = this.zB + this.gap;
    return form === 'bore' || form === 'scoop' ? z + k * 0.62 : form === 'pipe' ? h * 0.4 + z : form === 'dome' ? z + RR * 0.45 : form === 'two' ? z + k * 0.45 : z + k * 0.24;
  }
  /** もとの形にもどして、答えを書く */
  join(from: Scene, v: string): Shot {
    const f = this.f3,
      f2 = this.f2;
    const paint: Paint = this.hole ? { side: { pen: 'a', fill: 0.24 }, in: { pen: 'g', fill: 0.06 } } : { side: { pen: 'a', fill: 0.26 }, top: { pen: 'a', fill: 0.26 } };
    const alt = `${this.name}の体積を書いた図`;
    if (this.form === 'frus') return this.leave(from, v);
    const y = this.hole ? (this.form === 'bore' || this.form === 'scoop' ? Math.max((this.h - this.k) * 0.5, 0.75) : this.h * 0.42) : this.zB * 0.5 + (this.form === 'drop' ? 0.6 : 0.2);
    const at = (u: number): Scene => {
      const s = 1 - ease(ramp(u, 0, 0.7));
      const els = this.body({ paint, sep: s });
      const o = ramp(u, 0.7, 1);
      return put(ensure(mixFrame(f2, f, 1 - s), els), [els, o > 0 ? txt('V', [0, y * CP], v, { pen: 'e', bold: true, size: 18, box: true, o }) : null], alt);
    };
    return { fig: at(1), tween: movie([[0.16, cross(from, at(0))], [0.84, at]]), ms: 1700 };
  }

  /** 円錐の上を切り取った立体：小さい円錐が消えて、下の部分だけが残る */
  private leave(from: Scene, v: string): Shot {
    const f = this.f3,
      f2 = this.f2,
      side = { pen: 'a' as Pen, fill: 0.26 };
    const alt = `${this.name}の体積を書いた図。切り取った小さい円錐は、点線だけ`;
    const end = put(f, [this.body({ paint: { side, lid: { pen: 'a', fill: 0.12 }, top: { pen: 'g', fill: 0 } } }), txt('V', [0, (this.h - this.k) * 0.5 * CP], v, { pen: 'e', bold: true, size: 18, box: true })], alt);
    const at = (u: number): Scene => {
      const e = ease(u);
      const up1 = this.body({ paint: { side, lid: { pen: 'a', fill: 0.12 }, top: { pen: 'd', fill: 0.24 } }, sep: 1 + 0.3 * e }).map((x): El => (x.id.startsWith('B') ? { ...x, o: (x.o ?? 1) * (1 - ramp(u, 0.1, 0.8)) } : x));
      return put(ensure(mixFrame(f2, f, e), up1.filter((x) => !x.id.startsWith('B'))), up1, alt);
    };
    return { fig: end, tween: movie([[0.16, cross(from, at(0))], [0.56, at], [0.28, cross(at(1), end)]]), ms: 1900 };
  }

  /* ---- 回転体 ---- */

  /** まわす前の図形（軸からのきょり・高さ） */
  get prof(): P2[] {
    const { form, R, r, h, k } = this;
    const arcP = (a0: number, a1: number, z: number): P2[] => Array.from({ length: 25 }, (_, i): P2 => [R * Math.cos(lerp(a0, a1, i / 24) * RAD), z + R * Math.sin(lerp(a0, a1, i / 24) * RAD)]);
    switch (form) {
      case 'cyl':
        return [[0, 0], [R, 0], [R, h], [0, h]];
      case 'cone':
        return [[0, 0], [R, 0], [0, h]];
      case 'ball':
        return arcP(-90, 90, R);
      case 'half':
        return [[0, 0], ...arcP(0, 90, 0)];
      case 'tower':
        return [[0, 0], [R, 0], [R, h], [0, h + k]];
      case 'bore':
        return [[0, 0], [R, 0], [R, h], [0, h - k]];
      case 'scoop':
        return [[0, 0], [R, 0], ...arcP(0, -90, h)];
      case 'pipe':
        return [[r, 0], [R, 0], [R, h], [r, h]];
      case 'two':
        return [[0, 0], [R, 0], [R, h], [r, h], [r, h + k], [0, h + k]];
      case 'cap':
        return [[0, 0], [R, 0], [R, h], [r, h], [0, h + k]];
      case 'twin':
        return [[0, 0], [R, h], [0, h + k]];
      case 'dome':
        return [[0, 0], [R, 0], ...arcP(0, 90, h)];
      case 'drop':
        return [...arcP(-90, 0, R), [0, R + k]];
      default:
        return [[0, 0], [R, 0], [r, h - k], [0, h - k]];
    }
  }
  /** まわしたとき、円をえがく点 */
  private get corner(): P2[] {
    const { form, R, r, h, k } = this;
    switch (form) {
      case 'cyl':
      case 'bore':
      case 'scoop':
        return [[R, 0], [R, h]];
      case 'tower':
      case 'dome':
        return [[R, 0], [R, h]];
      case 'drop':
        return [[R, R]];
      case 'cone':
      case 'half':
        return [[R, 0]];
      case 'ball':
        return [[R, R]];
      case 'pipe':
        return [[R, 0], [R, h], [r, 0], [r, h]];
      case 'two':
        return [[R, 0], [R, h], [r, h], [r, h + k]];
      case 'cap':
        return [[R, 0], [R, h], [r, h]];
      case 'twin':
        return [[R, h]];
      default:
        return [[R, 0], [r, h - k]];
    }
  }
  /** 平面の図形と軸の図。lab は、辺ごとの長さ */
  plane(lab: readonly { id: string; a: P2; b: P2; v: string; d: number; pen?: Pen; line?: boolean }[], alt: string): Scene {
    const z = this.prof.map((p) => p[1]),
      z0 = Math.min(...z),
      z1 = Math.max(...z);
    const at = (p: P2): P2 => view3([p[0], 0, p[1]], FRONT);
    return fit(
      [
        poly('sp', this.prof.map(at), { pen: 'a', fill: 0.2, w: 2.3 }),
        seg('ax', [0, z0 - 0.7], [0, z1 + 0.7], { pen: 'k', w: 1.8, dash: true }),
        txt('axt', [0, z1 + 0.7], 'ℓ', { dx: -11, dy: 2, size: 16 }),
        ...lab.flatMap((m) => [...(m.line ? [seg(`${m.id}l`, at(m.a), at(m.b), { pen: m.pen ?? 'b', w: 2.2, dash: m.pen === 'c' })] : []), beside(`${m.id}t`, at(m.a), at(m.b), m.v, m.d, { pen: m.pen ?? 'b' })]),
        /* 軸の左がわにも、まわった先の形をうすく見せる場所をとる */
        poly('_w', [[-this.R * 0.6, z0], [-this.R * 0.6, z1]], { line: false, open: true }),
      ],
      alt,
      { maxH: 214 },
    );
  }
  /** 図形を、軸のまわりに turn 度だけまわした所（通ったあとの残像もふくむ） */
  sweep(turn: number, cam: Cam = CAMR): El[] {
    const pt = (p: P2, deg: number): P2 => view3([p[0] * Math.cos(deg * RAD), -p[0] * Math.sin(deg * RAD), p[1]], cam);
    const sp = Math.sin(cam.pitch * RAD);
    const els: El[] = [];
    for (let d = 0; d < turn - 1; d += 24) els.push(poly(`sg${d}`, this.prof.map((p) => pt(p, d)), { pen: 'a', fill: 0.05, line: false, enter: 'none' }));
    this.corner.forEach((c, i) => {
      if (turn > 1) els.push(arc(`sc${i}`, view3([0, 0, c[1]], cam), c[0], -turn, 0, { ry: c[0] * sp, w: 1.6, pen: 'a', enter: 'none' }));
    });
    els.push(poly('sp', this.prof.map((p) => pt(p, turn)), { pen: 'a', fill: 0.24, w: 2.3, enter: 'none' }));
    const z = this.prof.map((p) => p[1]);
    els.push(seg('ax', view3([0, 0, Math.min(...z) - 0.7], cam), view3([0, 0, Math.max(...z) + 0.7], cam), { pen: 'k', w: 1.8, dash: true, enter: 'none' }));
    return els;
  }
  /** 図形が、軸のまわりに1回転して、立体ができる動き。to は、そのあとにつなぐ図（円柱・円錐・球だけのとき） */
  spin(from: Scene, to: Scene = this.start()): Shot {
    /* 球の図は、中心を原点にかいてある。まわしながら、その場所へずらす */
    const dy = this.form === 'ball' && to.els.some((e) => e.id === 'rl') ? -this.R * CP : 0;
    const f0 = frameIn(from),
      f1 = frameIn(to);
    const at = (u: number): Scene => {
      const c = ease(ramp(u, 0, 0.3)),
        cam = mixCam(FRONT, CAMR, c);
      const els = this.sweep(ease(ramp(u, 0.12, 0.95)) * 360, cam);
      const out = dy ? els.map((e) => up(e, dy * c)) : els;
      return put(ensure(mixFrame(f0, f1, ease(ramp(u, 0, 0.5))), out), out, `図形が、軸 ℓ のまわりをまわって、${this.name}ができていくところ`);
    };
    return { fig: to, tween: movie([[0.06, cross(from, at(0))], [0.72, at], [0.22, cross(at(1), to)]]), ms: 3200 };
  }
}
/** 部品を、上下に d だけずらす */
function up(e: El, d: number): El {
  const m = (p: P2): P2 => [p[0], p[1] + d];
  if (e.k === 'seg') return { ...e, a: m(e.a), b: m(e.b) };
  if (e.k === 'poly') return { ...e, p: e.p.map(m) };
  if (e.k === 'arc' || e.k === 'circ') return { ...e, c: m(e.c) };
  return e;
}
export type { Cam };
