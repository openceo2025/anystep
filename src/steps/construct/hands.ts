/* 作図の手。3つの基本の作図（垂直二等分線・角の二等分線・垂線）を、どの型でも同じ言葉・同じ動きで出す。
 *   full: true   1手ずつ、問いと「なぜ？」をつけて、ていねいに（基本の作図そのものが目当てのとき）
 *   省くと       1まとまりにする（円の中心・折り目など、基本の作図を道具として使うとき）
 *
 * 手のことばは、教科書の手順と同じように ①②③… の番号をつけて、1行ずつならべる。 */
import { UserError } from '../../core/step.ts';
import { dist, foot, meet, mid, perp, polar, rot, unit, type P2 } from '../../figure/geom.ts';
import type { Scene } from '../../figure/scene.ts';
import { choose, steps, type Builder } from '../../kit/build.ts';
import { say, type Line } from '../../kit/line.ts';
import type { Tools } from '../../kit/rng.ts';
import type { Ask, Kind, KitSolution, Quiz, Why } from '../../kit/theme.ts';
import { rNum, type Vals } from '../../kit/vals.ts';
import type { Pen } from '../../math/m.ts';
import { nMx, qnum } from '../../math/num.ts';
import { an, area, cut, eqs, ln, Pad, pt, rule, type ActO, type It, type Shown, type Stroke } from './pad.ts';
import * as Y from './whys.ts';

/** 1つの型（入力の型1つに、読む・図・解く、が1組） */
export interface Sub<T> {
  kind: Omit<Kind, 'preview'>;
  read: (v: Vals) => T;
  /** もとの図（入力の画面と、はじめの行） */
  pad: (p: T) => Pad;
  text: (p: T) => string;
  ask: (p: T) => Ask;
  start: (p: T) => string;
  solve: (p: T) => KitSolution;
  make: (t: Tools, lv: number) => Vals;
}
/** 名前のついた点 */
export interface NP {
  n: string;
  p: P2;
}
export const np = (n: string, p: P2): NP => ({ n, p });
export const M = (s: string): string => `$${s}$`;
/** 式で終わる言葉のうしろだけ、少しあける（「辺 $BC$ の上」と「いまかいた線の上」） */
export const sp = (s: string): string => (s.endsWith('$') ? `${s} ` : s);
export type Ng = [string, string] | null | false | undefined;
export const at = (a: P2, dir: P2, d: number): P2 => [a[0] + dir[0] * d, a[1] + dir[1] * d];
export const to = (a: P2, b: P2): P2 => unit([b[0] - a[0], b[1] - a[1]]);
export const lim = (x: number, a: number, b: number): number => Math.max(a, Math.min(b, x));

/** 数を1つ読む（図にかける範囲か、も見る） */
export function num(v: Vals, i: number, name: string, min: number, max: number, unitName: string, why: string, places: number = 1): number {
  /* 「∠XOY は」のように、英字のうしろは少しあける */
  if (/[A-Z]$/.test(name)) name += ' ';
  const q = rNum(v.f[i] ?? [], name, { noFrac: true });
  const x = qnum(q);
  if (x < min || x > max) throw new UserError(`${name}は、${nTxt(min)}${unitName} から ${nTxt(max)}${unitName} までにしてください（${why}）`);
  if (10 ** places % q.d) throw new UserError(`${name}は、小数第${places}位までにしてください`);
  return x;
}
const nTxt = (x: number): string => String(x).replace('-', '−');
/** 長さ（記法）。3'cm' */
export const cm = (x: number): string => `${nMx(x, true)}'cm'`;
export const dg = (x: number): string => `${nMx(x, true)}°`;
export const numField = (name: string, ops: string = '.'): Kind['f'][number] => ({ name, ops, size: 's' });

const CIR = '①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰⑱⑲⑳';

export interface HandO {
  label: string;
  desc: string;
  why?: Why;
  /** 式の行を、いっしょに出す */
  lines?: Line[];
}
export class Work {
  readonly b: Builder = steps();
  private k = 0;
  /** もう出した「なぜ？」。同じものを、1つの問題で2回出さない */
  private told = new Set<string>();
  readonly pad: Pad;
  constructor(pad: Pad) {
    this.pad = pad;
  }
  start(text: string | Line[], o: HandO & { goal: string }): this {
    if (o.why) this.told.add(o.why.title);
    this.b.start(typeof text === 'string' ? [say(text)] : text, { label: o.label, desc: o.desc, goal: o.goal, ...(o.why ? { why: o.why } : {}), ...this.pad.show() });
    return this;
  }
  once(y: Why | undefined): { why?: Why } {
    if (!y || this.told.has(y.title)) return {};
    this.told.add(y.title);
    return { why: y };
  }
  group(label: string, goal: string, desc: string, quiz?: Quiz | Quiz[]): this {
    this.b.group({ label, goal, desc, ...(quiz ? { quiz } : {}) });
    return this;
  }
  /** 作図の1手（①②…の番号がつく） */
  hand(text: string, s: Shown, o: HandO): this {
    const no = CIR[this.k++] ?? `(${this.k})`;
    this.b.step([say(`${no} ${text}`), ...(o.lines ?? [])], { label: o.label, desc: o.desc, ...this.once(o.why), ...s });
    return this;
  }
  /** 番号のつかない行（たしかめ・計算） */
  note(lines: Line[], s: Shown | Record<string, never>, o: HandO): this {
    this.b.step(lines, { label: o.label, desc: o.desc, ...this.once(o.why), ...s });
    return this;
  }
  act(strokes: readonly Stroke[], o: ActO = {}): Shown {
    return this.pad.act(strokes, o);
  }
  show(o: ActO): Shown {
    return this.pad.act([], o);
  }
  done(o: { answer: string; check: string; doneGoal: string }): KitSolution {
    this.pad.finish();
    return this.b.done(o);
  }
}
/** 図だけがほしいとき（入力の画面） */
export function figOf(p: Pad): Scene {
  const s = p.show().fig;
  p.finish();
  return s;
}

/* ---- 紙の中におさめる ---- */

const inside = (p: P2, h: number, m: number): boolean => p[0] > m && p[0] < 343 - m && p[1] > m && p[1] < h - m;
/** 点 p から dir の向きへ、紙の中で進める長さ */
export function room(p: P2, dir: P2, h: number, m: number = 16): number {
  let d = 0;
  while (d < 400 && inside(at(p, dir, d + 2), h, m)) d += 2;
  return d;
}

/* ---- どの線を使うかの問い ---- */

export const NAMES = {
  pb: (a: string, b: string): string => `線分 ${M(a + b)} の垂直二等分線`,
  ab: (a: string): string => `${M(`∠${a}`)} の二等分線`,
};

/* ---- 垂直二等分線 ---- */

export interface PbO {
  /** できる線の id */
  id: string;
  pen: Pen;
  full?: boolean;
  /** 交点の名前。full のとき */
  names?: [string, string];
  look?: 'ans' | 'line';
  label?: string;
  goal?: string;
  desc?: string;
  quiz?: Quiz | Quiz[];
  why?: Why;
  /** 線を、紙のはしまでのばさず、ここまでにする */
  span?: [P2, P2];
  add?: It[][];
  /** 交点までの長さ（線分のまん中から） */
  s?: number;
  /** 答えの点。弧の交点が、この点に重ならないように、幅を変える */
  avoid?: P2;
  tail?: string;
}
/** 線分 AB の垂直二等分線をかく。交点2つと、線のはし2つを返す */
export function doPB(w: Work, A: NP, B: NP, o: PbO): { P: P2; Q: P2; ends: [P2, P2] } {
  const m = mid(A.p, B.p),
    half = dist(A.p, B.p) / 2,
    n = perp(to(A.p, B.p)),
    up: P2 = n[1] < -1e-9 || (Math.abs(n[1]) < 1e-9 && n[0] < 0) ? [-n[0], -n[1]] : n,
    dn: P2 = [-up[0], -up[1]];
  const r1 = room(m, up, w.pad.h),
    r2 = room(m, dn, w.pad.h);
  /* 2つの交点は、線分の両がわに同じだけ。せまいときは、広いほうに合わせず、入る大きさにする */
  let s = o.s ?? lim(half * 0.9, 26, Math.max(26, Math.min(r1, r2, 78)));
  if (o.avoid) {
    const k = dist(m, o.avoid);
    if (Math.abs(k - s) < 18) s = k + 20 <= Math.min(r1, r2) ? k + 20 : k - 20 >= 20 ? k - 20 : s;
  }
  const P = at(m, up, s),
    Q = at(m, dn, s);
  const ends: [P2, P2] = o.span ?? [at(m, up, Math.max(s + 4, room(m, up, w.pad.h, 8))), at(m, dn, Math.max(s + 4, room(m, dn, w.pad.h, 8)))];
  const seg = M(A.n + B.n);
  if (o.full) {
    const [p, q] = o.names ?? ['P', 'Q'];
    w.group(`${A.n} を中心に弧をかく`, 'はしの点から、同じきょりの所をさがす', `針を ${M(A.n)} にさして、${seg} の上と下に弧をかく`, [
      ...choose(`針を ${M(A.n)} にさす。コンパスの幅は？`, `${seg} の半分より広くする`, [
        [`${seg} の半分より、せまくする`, 'それだと、両はしからかいた弧が、とどかなくて交わらないよ'],
        [`${seg} のちょうど半分にする`, 'まん中の1点でくっつくだけ。交わる点が2つほしいよ。それに「ちょうど半分」が、まだ分からないね'],
      ]),
    ]);
    w.hand(`点 ${M(A.n)} を中心に、弧をかく`, w.act([cut(`${o.id}A`, A.p, [P, Q], o.pen)]), {
      label: `${A.n} を中心に弧をかく`,
      desc: `幅は、${seg} の半分より広くする。#${o.pen}{この弧の上の点}は、どこも ${M(A.n)} から同じきょり`,
      why: Y.halfWidth(A.n, B.n),
    });
    w.group(`${B.n} を中心に弧をかく`, 'もう1つのはしの点からも、同じきょりの所をさがす', `コンパスの幅を変えずに、針を ${M(B.n)} にさしかえて弧をかく`, [
      ...choose('次は、どうする？', `同じ幅のまま、${M(B.n)} に針をさす`, [
        [`幅を広げて、${M(B.n)} に針をさす`, `幅が変わると、${M(A.n)} からと ${M(B.n)} からのきょりが、ちがってしまうよ`],
        [`同じ幅のまま、${seg} のまん中に針をさす`, 'まん中は、これからさがす所。目分量で決めないようにしよう'],
      ]),
    ]);
    w.hand(`同じ幅で、点 ${M(B.n)} を中心に弧をかく`, w.act([cut(`${o.id}B`, B.p, [P, Q], o.pen)], { add: [pt(p, P, { dir: 90 }), pt(q, Q, { dir: 270 })] }), {
      label: `${B.n} を中心に弧をかく`,
      desc: `2つの弧の交点を ${M(p)}、${M(q)} とする。${M(p)} も ${M(q)} も、${M(A.n)} からと ${M(B.n)} からのきょりが等しい`,
      why: Y.sameWidth(A.n, B.n),
    });
    w.group('交点を結ぶ', '2つの交点を、定規で結ぶ', `${M(p)} と ${M(q)} を通る直線を引く`, [
      ...choose('定規で、どの2点を結ぶ？', `${M(p)} と ${M(q)}`, [
        [`${M(A.n)} と ${M(p)}`, `${M(A.n)} は線分のはし。まん中を通る線にはならないよ`],
        [`${M(p)} と、${seg} のまん中に見える所`, '目分量だと、ずれてしまう。2つの交点を両方使おう'],
      ]),
    ]);
    w.hand(`直線 ${M(p + q)} を引く`, w.act([rule(o.id, ends[0], ends[1], o.look === 'line' ? o.pen : 'e', o.look ?? 'ans')], { add: o.add }), {
      label: '交点を結ぶ',
      desc: `交点は、かならず2つとも使う。直線 ${M(p + q)} が、${seg} の垂直二等分線${o.tail ?? ''}`,
      why: o.why ?? Y.pbTrue([A.n, B.n, p, q], A.p, B.p, P),
    });
    return { P, Q, ends };
  }
  w.group(o.label ?? `${A.n}${B.n} の垂直二等分線`, o.goal ?? `${A.n}、${B.n} から等しいきょりの線をかく`, o.desc ?? `${seg} の垂直二等分線を作図する`, o.quiz);
  w.hand(`${M(A.n)}、${M(B.n)} を中心に、同じ幅の弧をかく`, w.act([cut(`${o.id}A`, A.p, [P, Q], o.pen), cut(`${o.id}B`, B.p, [P, Q], o.pen)], { add: [pt('', P, { id: `${o.id}P`, r: 3, pen: o.pen }), pt('', Q, { id: `${o.id}Q`, r: 3, pen: o.pen })] }), {
    label: '両はしから同じ幅の弧',
    desc: `幅は ${seg} の半分より広くして、変えない。弧は、2か所で交わる`,
    ...(o.why ? {} : { why: Y.halfWidth(A.n, B.n) }),
  });
  w.hand('2つの交点を結ぶ', w.act([rule(o.id, ends[0], ends[1], o.look === 'ans' ? 'e' : o.pen, o.look ?? 'line')], { add: o.add }), {
    label: '交点を結ぶ',
    desc: `これが ${seg} の垂直二等分線。この線の上の点は、${M(A.n)} と ${M(B.n)} から同じきょりにある${o.tail ?? ''}`,
    why: o.why ?? Y.pbDist(A, B, P, Q),
  });
  return { P, Q, ends };
}

/* ---- 角の二等分線 ---- */

export interface AbO {
  id: string;
  pen: Pen;
  pen2: Pen;
  full?: boolean;
  /** full のとき：2辺の上の点と、弧の交点の名前 */
  names?: [string, string, string];
  look?: 'ans' | 'line';
  label?: string;
  goal?: string;
  desc?: string;
  quiz?: Quiz | Quiz[];
  why?: Why;
  /** 頂点から、2辺の上の点までの長さ */
  r?: number;
  /** 答えの点。弧の交点が、この点に重ならないように、幅を変える */
  avoid?: P2;
  /** 頂点から、弧の交点までの長さ */
  far?: number;
  /** 半直線を、ここまでにする */
  end?: P2;
  add?: It[][];
  hide?: string[];
  tail?: string;
  /** 角の名前（省くと、頂点だけで ∠O） */
  name?: string;
}
/** 角 AOB の二等分線をかく。A・B は、辺の上の点なら、どこでもよい。交点 E と、線の先を返す */
export function doAB(w: Work, O: NP, A: NP, B: NP, o: AbO): { C: P2; D: P2; E: P2; end: P2 } {
  const ua = to(O.p, A.p),
    ub = to(O.p, B.p);
  const s0 = unit([ua[0] + ub[0], ua[1] + ub[1]]);
  const half = (Math.acos(lim(ua[0] * ub[0] + ua[1] * ub[1], -1, 1)) * 90) / Math.PI;
  const r = o.r ?? 52;
  const C = at(O.p, ua, r),
    D = at(O.p, ub, r);
  const max = room(O.p, s0, w.pad.h, 14);
  const cos = Math.cos((half * Math.PI) / 180);
  let far = Math.max(r * cos + 14, Math.min(o.far ?? lim(r * cos + r * 0.95, 0, 400), max));
  if (o.avoid) {
    const k = dist(O.p, o.avoid);
    if (Math.abs(k - far) < 18) far = k + 20 <= max ? k + 20 : k - 20 >= r * cos + 14 ? k - 20 : far;
  }
  const E = at(O.p, s0, far);
  const end = o.end ?? at(O.p, s0, Math.max(far + 5, room(O.p, s0, w.pad.h, 8)));
  const ang = o.name ? `∠${o.name}` : `∠${O.n}`;
  if (o.full) {
    const [c, d, e] = o.names ?? ['C', 'D', 'E'];
    w.group(`${O.n} を中心に弧をかく`, '頂点から同じきょりの点を、2つの辺の上にとる', `針を頂点 ${M(O.n)} にさして、2つの辺と交わる弧をかく`, [
      ...choose('はじめに、コンパスの針をどこにさす？', `頂点 ${M(O.n)}`, [
        [`点 ${M(A.n)}`, `${M(A.n)} は、辺の名前をつけるための点。2つの辺に、同じ長さをとりたいね`],
        ['角の内がわの、まん中あたり', '目分量では、ずれてしまうよ。決まった点に針をさそう'],
      ]),
    ]);
    w.hand(`頂点 ${M(O.n)} を中心に弧をかく`, w.act([sweepOf(`${o.id}O`, O.p, C, D, o.pen)], { add: [pt(c, C), pt(d, D)] }), {
      label: `${O.n} を中心に弧をかく`,
      desc: `辺との交点を ${M(c)}、${M(d)} とする。1つの弧だから、${M(`${O.n}${c}=${O.n}${d}`)}`,
      why: Y.abFirst(O.n, c, d, half * 2),
    });
    w.group(`${c} を中心に弧をかく`, `${c} と ${d} から、同じきょりの点をさがす`, `針を ${M(c)} にさして、角の内がわに弧をかく`, [
      ...choose('次は、針をどこにさす？', `いまできた点 ${M(c)}`, [
        [`もう一度、頂点 ${M(O.n)}`, `${M(O.n)} からは、もうかいたね。次は、2つの辺の上にできた点を使おう`],
        [`点 ${M(A.n)}`, `${M(O.n + A.n)} と ${M(O.n + B.n)} の長さは、同じとはかぎらない。弧でとった点を使おう`],
      ]),
    ]);
    w.hand(`点 ${M(c)} を中心に、角の内がわに弧をかく`, w.act([cut(`${o.id}C`, C, [E], o.pen2)]), {
      label: `${c} を中心に弧をかく`,
      desc: `この弧の幅は、はじめの幅と、ちがっていてもよい。次に ${M(d)} からかく弧と、交わる幅にする`,
    });
    w.group(`${d} を中心に弧をかく`, `${d} からも、同じ幅でさがす`, `幅を変えずに、針を ${M(d)} にさしかえて弧をかく`, [
      ...choose(`${M(d)} からかく弧の幅は？`, `${M(c)} からかいたときと同じ幅`, [
        [`${M(c)} からかいたときより、少し広く`, `幅を変えると、できた線が、どちらかの辺にかたよってしまうよ`],
        ['交われば、どんな幅でもよい', `交点が ${M(c)} と ${M(d)} から同じきょりになるようにしたいね`],
      ]),
    ]);
    w.hand(`同じ幅で、点 ${M(d)} を中心に弧をかく`, w.act([cut(`${o.id}D`, D, [E], o.pen2)], { add: [pt(e, E, { dir: 0 })] }), {
      label: `${d} を中心に弧をかく`,
      desc: `2つの弧の交点を ${M(e)} とする。同じ幅だから、${M(`${c}${e}=${d}${e}`)}`,
      why: Y.sameWidth(c, d),
    });
    w.group('頂点と交点を結ぶ', '角を半分に分ける線を引く', `半直線 ${M(O.n + e)} を引く`, [
      ...choose('定規で、どこを結ぶ？', `頂点 ${M(O.n)} と ${M(e)}`, [
        [`${M(c)} と ${M(d)}`, `それは、2つの辺を横切る線。角を半分に分ける線は、頂点から出るよ`],
        [`${M(c)} と ${M(e)}`, '角を分ける線は、どの点から出るかな？'],
      ]),
    ]);
    w.hand(`半直線 ${M(O.n + e)} を引く`, w.act([rule(o.id, O.p, end, 'e', o.look ?? 'ans')], { add: o.add, hide: o.hide }), {
      label: '頂点と交点を結ぶ',
      desc: `頂点 ${M(O.n)} から、${M(e)} を通る半直線。これが、${M(`∠${A.n}${O.n}${B.n}`)} の二等分線`,
      why: o.why ?? Y.abTrue([O.n, c, d, e], O.p, C, D, E),
    });
    return { C, D, E, end };
  }
  w.group(o.label ?? `${ang} の二等分線`, o.goal ?? '2つの辺から等しいきょりの線をかく', o.desc ?? `${M(ang)} の二等分線を作図する`, o.quiz);
  w.hand(`${M(O.n)} を中心に弧をかいて、2つの辺に点をとる`, w.act([sweepOf(`${o.id}O`, O.p, C, D, o.pen)], { add: [pt('', C, { id: `${o.id}C`, r: 3, pen: o.pen }), pt('', D, { id: `${o.id}D`, r: 3, pen: o.pen })] }), {
    label: '頂点を中心に弧をかく',
    desc: `頂点 ${M(O.n)} から同じ長さの所に、点が2つできる`,
    why: Y.abFirst(O.n, '', '', half * 2),
  });
  w.hand('その2点から、同じ幅の弧をかく', w.act([cut(`${o.id}c`, C, [E], o.pen2), cut(`${o.id}d`, D, [E], o.pen2)], { add: [pt('', E, { id: `${o.id}E`, r: 3, pen: o.pen2 })] }), {
    label: '2点から同じ幅の弧',
    desc: 'いまできた2つの点に、順に針をさす。幅は変えない',
  });
  w.hand(`${M(O.n)} と交点を結ぶ`, w.act([rule(o.id, O.p, end, o.look === 'ans' ? 'e' : o.pen, o.look ?? 'line')], { add: o.add, hide: o.hide }), {
    label: '頂点と交点を結ぶ',
    desc: `これが ${M(ang)} の二等分線${o.tail ?? ''}`,
    why: o.why ?? Y.abTrue([O.n, 'C', 'D', 'E'], O.p, C, D, E),
  });
  return { C, D, E, end };
}
function sweepOf(id: string, c: P2, p: P2, q: P2, pen: Pen): Stroke {
  const s = cut(id, c, [p, q], pen, 12);
  return s.k === 'arc' ? { ...s, rs: [[s.rs[0][0], s.rs[s.rs.length - 1][1]] as [number, number]] } : s;
}

/* ---- 直線の上の点を通る垂線 ---- */

export interface OnO {
  id: string;
  pen: Pen;
  pen2: Pen;
  full?: boolean;
  names?: [string, string, string];
  look?: 'ans' | 'line';
  label?: string;
  goal?: string;
  desc?: string;
  quiz?: Quiz | Quiz[];
  why?: Why;
  r?: number;
  far?: number;
  /** 線の両はし */
  span?: [P2, P2];
  add?: It[][];
  hide?: string[];
  tail?: string;
  /** 直線の名前（文に入れる形） */
  line?: string;
}
/** 直線（向き dir）の上の点 P を通る垂線。up は、弧の交点をつくるがわ */
export function doOn(w: Work, P: NP, dir: P2, up: P2, o: OnO): { A: P2; B: P2; C: P2; ends: [P2, P2] } {
  const dn: P2 = [-up[0], -up[1]];
  const r = Math.min(o.r ?? 46, room(P.p, dir, w.pad.h, 10), room(P.p, [-dir[0], -dir[1]], w.pad.h, 10));
  const A = at(P.p, dir, -r),
    B = at(P.p, dir, r);
  const far = Math.min(o.far ?? r * 1.25, room(P.p, up, w.pad.h, 18));
  const C = at(P.p, up, far);
  const ends: [P2, P2] = o.span ?? [at(P.p, dn, room(P.p, dn, w.pad.h, 8)), at(P.p, up, Math.max(far + 4, room(P.p, up, w.pad.h, 8)))];
  const l = o.line ?? '直線 $ℓ$';
  if (o.full) {
    const [a, b, c] = o.names ?? ['A', 'B', 'C'];
    w.group(`${P.n} を中心に弧をかく`, `${P.n} から同じきょりの点を、直線の上に2つとる`, `針を ${M(P.n)} にさして、${sp(l)}と2か所で交わる弧をかく`, [
      ...choose('はじめに、針をどこにさす？', `点 ${M(P.n)}`, [
        [`${sp(l)}の、はしのほう`, `${M(P.n)} が真ん中になるように、左右に同じ長さをとりたいね`],
        [`${sp(l)}からはなれた、真上あたり`, '目分量の点は使えないよ。決まっている点に、針をさそう'],
      ]),
    ]);
    w.hand(`点 ${M(P.n)} を中心に弧をかく`, w.act([cut(`${o.id}P`, P.p, [A, B], o.pen)], { add: [pt(a, A), pt(b, B)] }), {
      label: `${P.n} を中心に弧をかく`,
      desc: `${sp(l)}との交点を ${M(a)}、${M(b)} とする。${M(`${P.n}${a}=${P.n}${b}`)} だから、${M(P.n)} は ${M(a + b)} のまん中`,
      why: Y.onLine(P.n, a, b),
    });
    w.group(`${a}、${b} から弧をかく`, `${a} と ${b} から、同じきょりの点をさがす`, `${M(a)} と ${M(b)} に針をさして、同じ幅の弧をかく`, [
      ...choose(`${M(a)} と ${M(b)} からかく弧の幅は？`, `はじめより広くして、${M(a)} と ${M(b)} で同じ幅にする`, [
        ['はじめの幅と同じにする', `それだと、弧が ${M(P.n)} の所でくっつくだけ。${sp(l)}の外に、点ができないよ`],
        [`${M(a)} からは広く、${M(b)} からはせまくする`, '幅がちがうと、線がかたむいてしまうよ'],
      ]),
    ]);
    w.hand(`点 ${M(a)}、${M(b)} を中心に、同じ幅の弧をかく`, w.act([cut(`${o.id}A`, A, [C], o.pen2), cut(`${o.id}B`, B, [C], o.pen2)], { add: [pt(c, C, { dir: 0 })] }), {
      label: `${a}、${b} から弧をかく`,
      desc: `幅を、はじめより広くする。2つの弧の交点を ${M(c)} とする。${M(`${a}${c}=${b}${c}`)}`,
      why: Y.sameWidth(a, b),
    });
    w.group(`${c} と ${P.n} を結ぶ`, `${P.n} を通る垂線を引く`, `直線 ${M(c + P.n)} を引く`, [
      ...choose('定規で、どの2点を結ぶ？', `${M(c)} と ${M(P.n)}`, [
        [`${M(c)} と ${M(a)}`, `${M(P.n)} を通る線を引きたいね`],
        [`${M(P.n)} と、その真上に見える所`, '目分量で垂直に引くと、ずれてしまう。作図でできた点を使おう'],
      ]),
    ]);
    w.hand(`直線 ${M(c + P.n)} を引く`, w.act([rule(o.id, ends[0], ends[1], 'e', o.look ?? 'ans')], { add: o.add, hide: o.hide }), {
      label: `${c} と ${P.n} を結ぶ`,
      desc: `直線 ${M(c + P.n)} は、${M(P.n)} を通って、${sp(l)}に垂直`,
      why: o.why ?? Y.on180(P.n, a, b, c),
    });
    return { A, B, C, ends };
  }
  w.group(o.label ?? `${P.n} を通る垂線`, o.goal ?? `${P.n} を通って、直線に垂直な線をかく`, o.desc ?? `点 ${M(P.n)} を通る、${sp(l)}の垂線を作図する`, o.quiz);
  w.hand(`${M(P.n)} を中心に弧をかいて、${sp(l)}の上に2点をとる`, w.act([cut(`${o.id}P`, P.p, [A, B], o.pen)], { add: [pt('', A, { id: `${o.id}A`, r: 3, pen: o.pen }), pt('', B, { id: `${o.id}B`, r: 3, pen: o.pen })] }), {
    label: `${P.n} を中心に弧をかく`,
    desc: `${M(P.n)} が、2点のまん中になる`,
    why: Y.onLine(P.n, '', ''),
  });
  w.hand('その2点から、同じ幅の弧をかく', w.act([cut(`${o.id}a`, A, [C], o.pen2), cut(`${o.id}b`, B, [C], o.pen2)], { add: [pt('', C, { id: `${o.id}C`, r: 3, pen: o.pen2 })] }), {
    label: '2点から同じ幅の弧',
    desc: '幅は、はじめより広くする。2つの弧で、同じ幅にする',
  });
  w.hand(`${M(P.n)} と交点を結ぶ`, w.act([rule(o.id, ends[0], ends[1], o.look === 'ans' ? 'e' : o.pen, o.look ?? 'line')], { add: o.add, hide: o.hide }), {
    label: '垂線を引く',
    desc: `${sp(l)}と $90°$ で交わる線ができた${o.tail ?? ''}`,
    why: o.why ?? Y.on180(P.n, 'S', 'T', 'Q', true),
  });
  return { A, B, C, ends };
}

/* ---- 直線の外の点から下ろす垂線 ---- */

export interface OutO {
  id: string;
  pen: Pen;
  pen2: Pen;
  full?: boolean;
  names?: [string, string, string];
  look?: 'ans' | 'line';
  label?: string;
  goal?: string;
  desc?: string;
  quiz?: Quiz | Quiz[];
  why?: Why;
  /** 直線の上の2点を、垂線の足からどれだけはなすか */
  k?: number;
  /** 下の交点を、直線からどれだけはなすか。省くと、できれば P と同じだけ */
  s?: number;
  span?: [P2, P2];
  add?: It[][];
  hide?: string[];
  tail?: string;
  line?: string;
}
/** 点 P から、直線 ab に下ろす垂線。H は直線と交わる点 */
export function doOut(w: Work, P: NP, a: P2, b: P2, o: OutO): { A: P2; B: P2; Q: P2; H: P2; ends: [P2, P2] } {
  const H = foot(P.p, a, b),
    d = dist(P.p, H),
    u = to(a, b),
    dn = to(P.p, H);
  const k = Math.max(16, Math.min(o.k ?? lim(d * 0.8, 30, 62), room(H, u, w.pad.h, 10), room(H, [-u[0], -u[1]], w.pad.h, 10)));
  const A = at(H, u, -k),
    B = at(H, u, k);
  const s = o.s ?? Math.max(14, Math.min(d, room(H, dn, w.pad.h, 15)));
  const Q = at(H, dn, s);
  const ends: [P2, P2] = o.span ?? [at(P.p, dn, -Math.min(20, room(P.p, [-dn[0], -dn[1]], w.pad.h, 8))), at(H, dn, Math.max(s + 4, room(H, dn, w.pad.h, 8)))];
  const l = o.line ?? '直線 $ℓ$';
  if (o.full) {
    const [na, nb, nq] = o.names ?? ['A', 'B', 'Q'];
    w.group(`${P.n} を中心に弧をかく`, `${P.n} から同じきょりの点を、直線の上に2つとる`, `針を ${M(P.n)} にさして、${sp(l)}と2か所で交わる弧をかく`, [
      ...choose('はじめに、針をどこにさす？', `点 ${M(P.n)}`, [
        [`${sp(l)}の上の、${M(P.n)} の真下あたり`, '「真下」は、これから作図で見つける所。目分量で決めないようにしよう'],
        [`${sp(l)}の、はしの点`, `${M(P.n)} から左右に、同じ長さの点をとりたいね`],
      ]),
    ]);
    w.hand(`点 ${M(P.n)} を中心に、${sp(l)}と交わる弧をかく`, w.act([cut(`${o.id}P`, P.p, [A, B], o.pen)], { add: [pt(na, A), pt(nb, B)] }), {
      label: `${P.n} を中心に弧をかく`,
      desc: `${sp(l)}との交点を ${M(na)}、${M(nb)} とする。1つの弧だから、${M(`${P.n}${na}=${P.n}${nb}`)}`,
      why: Y.outFirst(P.n, na, nb),
    });
    w.group(`${na}、${nb} から弧をかく`, `${na} と ${nb} から、同じきょりの点をさがす`, `${M(na)} と ${M(nb)} に針をさして、同じ幅の弧をかく`, [
      ...choose('次は、どうする？', `${M(na)} と ${M(nb)} から、同じ幅の弧をかく`, [
        [`${M(na)} と ${M(nb)} から、ちがう幅の弧をかく`, '幅がちがうと、線がななめになってしまうよ'],
        [`もう一度 ${M(P.n)} から、もっと広い弧をかく`, `${M(P.n)} からは、もうかいたね。次は、${sp(l)}の上にできた点を使おう`],
      ]),
    ]);
    w.hand(`点 ${M(na)}、${M(nb)} を中心に、同じ幅の弧をかく`, w.act([cut(`${o.id}A`, A, [Q], o.pen2), cut(`${o.id}B`, B, [Q], o.pen2)], { add: [pt(nq, Q, { dir: 0 })] }), {
      label: `${na}、${nb} から弧をかく`,
      desc: `2つの弧の交点を ${M(nq)} とする。${M(`${na}${nq}=${nb}${nq}`)}`,
      why: Y.sameWidth(na, nb),
    });
    w.group(`${P.n} と ${nq} を結ぶ`, `${P.n} を通る垂線を引く`, `直線 ${M(P.n + nq)} を引く`, [
      ...choose('定規で、どの2点を結ぶ？', `${M(P.n)} と ${M(nq)}`, [
        [`${M(P.n)} と ${M(na)}`, `${M(P.n + na)} は、弧の半径。${sp(l)}と垂直にはならないよ`],
        [`${M(P.n)} と、${M(na + nb)} のまん中に見える所`, '目分量では、ずれてしまう。作図でできた点を使おう'],
      ]),
    ]);
    w.hand(`直線 ${M(P.n + nq)} を引く`, w.act([rule(o.id, ends[0], ends[1], 'e', o.look ?? 'ans')], { add: o.add, hide: o.hide }), {
      label: `${P.n} と ${nq} を結ぶ`,
      desc: `直線 ${M(P.n + nq)} は、${M(P.n)} を通って、${sp(l)}に垂直`,
      why: o.why ?? Y.outTrue([P.n, na, nb, nq], P.p, A, B, Q),
    });
    return { A, B, Q, H, ends };
  }
  w.group(o.label ?? `${P.n} から垂線をかく`, o.goal ?? `${P.n} から、直線に垂直な線をかく`, o.desc ?? `点 ${M(P.n)} から、${sp(l)}に垂線をひく`, o.quiz);
  w.hand(`${M(P.n)} を中心に弧をかいて、${sp(l)}の上に2点をとる`, w.act([cut(`${o.id}P`, P.p, [A, B], o.pen)], { add: [pt('', A, { id: `${o.id}A`, r: 3, pen: o.pen }), pt('', B, { id: `${o.id}B`, r: 3, pen: o.pen })] }), {
    label: `${P.n} を中心に弧をかく`,
    desc: `${sp(l)}と2か所で交わる幅にする`,
    why: Y.outFirst(P.n, '', ''),
  });
  w.hand('その2点から、同じ幅の弧をかく', w.act([cut(`${o.id}a`, A, [Q], o.pen2), cut(`${o.id}b`, B, [Q], o.pen2)], { add: [pt('', Q, { id: `${o.id}C`, r: 3, pen: o.pen2 })] }), {
    label: '2点から同じ幅の弧',
    desc: `${M(P.n)} と反対がわで交わらせると、かきやすい`,
  });
  w.hand(`${M(P.n)} と交点を結ぶ`, w.act([rule(o.id, ends[0], ends[1], o.look === 'ans' ? 'e' : o.pen, o.look ?? 'line')], { add: o.add, hide: o.hide }), {
    label: '垂線を引く',
    desc: `${sp(l)}と $90°$ で交わる線ができた${o.tail ?? ''}`,
    why: o.why ?? Y.outTrue([P.n, 'S', 'T', 'Q'], P.p, A, B, Q, true),
  });
  return { A, B, Q, H, ends };
}

/* ---- よく使う印 ---- */

/** 直角の印（直線 ab と、点 h から p への線） */
export const square = (id: string, a: P2, h: P2, p: P2, pen: Pen = 'e'): It[] => an(id, a, h, p, { right: true, pen });
export { an, area, choose, cut, eqs, ln, meet, mid, polar, pt, rot, rule, say };
