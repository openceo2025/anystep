/* 円とおうぎ形の図の、共通の部品。
 *
 * ここの図は、座標がそのまま px（幅 343、上が +y）。どんな数を打たれても、円はいつも見やすい大きさにかき、数は文字で書く。
 * 色の約束（式・文・図で同じ）：半径 = 青 a、弧・まわり = だいだい b、中心角 = 赤 e、面積 = 緑 c、円全体 = 紫 d。 */
import { lerpP, polar, type P2 } from '../../figure/geom.ts';
import { arc, circ, curve, dim, dotp, poly, seg, txt, type El, type Pen, type Scene } from '../../figure/scene.ts';
import { mWidth, mx } from '../../math/m.ts';

export const W = 343;
/** px で置いた部品を、図にする */
export const pic = (h: number, els: readonly (El | null | undefined | false | readonly (El | null | undefined | false)[])[], alt: string): Scene => ({
  view: { x0: 0, y0: 0, x1: W, y1: h },
  h,
  pad: [0, 0, 0, 0],
  els: (els.flat() as (El | null | undefined | false)[]).filter((e): e is El => !!e),
  alt,
});
const RD = Math.PI / 180;

/** 長さ L の曲線を、同じ曲がり具合（k。0 ならまっすぐ）でかく。まん中の点が m、そこでの向きが dir（度） */
export function bend(L: number, k: number, m: P2, dir: number, n = 40): P2[] {
  const d0 = dir * RD;
  return Array.from({ length: n + 1 }, (_, i) => {
    const s = L * (i / n - 0.5);
    if (Math.abs(k) * L < 1e-5) return [m[0] + s * Math.cos(d0), m[1] + s * Math.sin(d0)] as const;
    const t = d0 + s * k;
    return [m[0] + (Math.sin(t) - Math.sin(d0)) / k, m[1] - (Math.cos(t) - Math.cos(d0)) / k] as const;
  });
}
/** 弧（中心 c、半径 R、a0 から a1）が、長さを変えずに、まっすぐのびていく途中の形。u = 0 で弧、1 でまっすぐ（まん中が to） */
export function unroll(c: P2, R: number, a0: number, a1: number, to: P2, u: number): P2[] {
  const L = R * (a1 - a0) * RD,
    am = (a0 + a1) / 2,
    d0 = am + 90;
  /* いちばん少ない回転で、よこ向きになるほうへ */
  const d1 = Math.round(d0 / 180) * 180;
  return bend(L, (1 - u) / R, lerpP(polar(c, R, am), to, u), d0 + (d1 - d0) * u);
}
/** 円周の外がわ・内がわに置く文字。向き deg に d px はなす。文字の幅の分も、はなして置く */
export function ringTxt(id: string, c: P2, R: number, deg: number, v: string, o: Parameters<typeof txt>[3] & { d?: number } = {}): El {
  const { d = 7, ...rest } = o;
  const s = rest.size ?? 15,
    w = (mWidth(mx(v)) * s) / 2,
    h = v.includes('[') ? s * 1.15 : s * 0.62;
  const x = Math.cos(deg * RD),
    y = Math.sin(deg * RD);
  /* 文字の四角が、円にふれない所まで出す */
  return txt(id, polar(c, R + d + Math.abs(x) * w + Math.abs(y) * h, deg), v, rest);
}

/* ---- おうぎ形 ---- */

/** おうぎ形の図の、いつもの大きさと中心 */
export const SR = 74;
export const SC: P2 = [W / 2, 97];
export interface SecO {
  /** 円の半径（px）と中心 */
  R?: number;
  c?: P2;
  h?: number;
  /** 中心角（度） */
  a: number;
  /** 半径・中心角・弧の長さ・面積の文字（記法） */
  rl?: string;
  al?: string;
  bl?: string;
  sl?: string;
  /** 打った数の文字か（id を i0 などにする） */
  ids?: { r?: string; a?: string; b?: string; s?: string };
  /** 円を d 個に分ける線 */
  parts?: number;
  /** 円全体の見せ方：dash 点線、len 円周を強く、area 面積をぬる、none なし */
  whole?: 'dash' | 'len' | 'area' | 'none';
  /** 目立たせる所：r 半径、a 中心角、b 弧、s 面積、e まわり（弧と半径2本） */
  hot?: 'r' | 'a' | 'b' | 's' | 'e';
  /** うすくする */
  dim?: boolean;
  more?: readonly (El | null | undefined | false)[];
  alt?: string;
}
/** 大きさ（px）をそろえた、おうぎ形の図の部品 */
export function secEls(o: SecO): El[] {
  const R = o.R ?? SR,
    c: P2 = o.c ?? SC,
    a = o.a,
    whole = o.whole ?? 'dash',
    ids = o.ids ?? {};
  const f = o.dim ? 0.35 : 1;
  const out: (El | false | undefined)[] = [];
  /* 円全体 */
  if (whole !== 'none')
    out.push(circ('C', c, R, { pen: whole === 'dash' ? 'g' : 'd', w: whole === 'len' ? 4 : 1.6, dash: whole === 'dash', fill: whole === 'area' ? 0.16 : 0, hot: whole === 'len' || whole === 'area' }));
  /* 分ける線 */
  if (o.parts && o.parts <= 24 && o.parts > 1)
    for (let i = 0; i < o.parts; i++) {
      const t = (360 * i) / o.parts;
      if (t > 0.01 && Math.abs(t - a) > 0.01) out.push(seg(`sp${i}`, c, polar(c, R, t), { pen: 'g', w: 1.2, o: t < a ? 0.4 : 0.75 }));
    }
  out.push(arc('S', c, R, 0, a, { pie: true, pen: 'c', fill: o.hot === 's' ? 0.34 : 0.17, line: false, o: f }));
  const rh = o.hot === 'r' || o.hot === 'e';
  out.push(seg('r2', c, polar(c, R, a), { pen: rh ? 'a' : 'k', w: rh ? 3.4 : 2, hot: o.hot === 'e', o: f }), seg('r1', c, polar(c, R, 0), { pen: rh ? 'a' : 'k', w: rh ? 3.4 : 2, hot: rh, o: f }));
  out.push(arc('A', c, R, 0, a, { pen: 'b', w: o.hot === 'b' || o.hot === 'e' ? 4 : 2.6, hot: o.hot === 'b' || o.hot === 'e', o: f }));
  out.push(dotp('O', c, { r: 3 }));
  if (o.al !== undefined) {
    const small = a < 24;
    out.push({ k: 'ang', id: 'g', c, a0: 0, a1: a, r: small ? 32 : 20, pen: 'e', fill: 0.18, hot: o.hot === 'a' });
    const d = a < 40 ? 50 : a < 60 ? 43 : a < 90 ? 41 : a < 160 ? 42 : a < 200 ? 36 : 42;
    out.push(small ? txt(ids.a ?? 'al', polar(c, 25, a / 2 + 180), o.al, { pen: 'e', size: 15, dx: -4 }) : txt(ids.a ?? 'al', polar(c, d, a / 2), o.al, { pen: 'e', size: 15, box: !!o.parts && o.parts <= 24, o: 1 }));
  }
  if (o.rl !== undefined) out.push(txt(ids.r ?? 'rl', [c[0] + R * 0.54, c[1]], o.rl, { pen: 'a', dy: o.rl.includes('[') ? 21 : 13, size: 15, box: a > 340 || (!!o.parts && o.parts <= 24) }));
  if (o.bl !== undefined) out.push(ringTxt(ids.b ?? 'bl', c, R, a / 2, o.bl, { pen: 'b', bold: true, size: 16 }));
  if (o.sl !== undefined) {
    /* 面積の文字は、おうぎ形の中。せまいときや、中に角の文字があるときは、外に出す。
     * 外に弧の長さの文字もあるときは、となりにずらして、細い線でつなぐ */
    const wide = a >= 75 && o.al === undefined;
    const ta = o.bl !== undefined ? a + 25 : a / 2;
    if (!wide && o.bl !== undefined) out.push(seg('sll', polar(c, R * 0.72, a / 2), polar(c, R + 7, ta), { pen: 'c', w: 1.2 }));
    out.push(wide ? txt(ids.s ?? 'sl', polar(c, a > 200 ? R * 0.45 : R * 0.58, a / 2), o.sl, { pen: 'c', bold: true, size: 15 }) : ringTxt(ids.s ?? 'sl', c, R, ta, o.sl, { pen: 'c', bold: true, size: 15, d: 8 }));
  }
  for (const e of o.more ?? []) if (e) out.push(e);
  return out.filter((e): e is El => !!e);
}
/* 読み上げの文。中心角の文字が図に無いときは、言わない（中心角を求める問題で、答えを先に言ってしまわないように） */
const angName = (o: SecO): string => (o.al ? `中心角 ${plainish(o.al)} の` : '');
const plainish = (s: string): string => s.replace(/\[([^/]+)\/([^\]]+)\]/g, '$2分の$1').replace(/'/g, '').replace(/\^2/g, '²').replace(/-/g, '−').replace(/"/g, '');
export const sec = (o: SecO): Scene => pic(o.h ?? 212, secEls(o), o.alt ?? `${angName(o)}おうぎ形${o.rl ? `。半径 ${plainish(o.rl)}` : ''}${o.bl ? `。弧の長さ ${plainish(o.bl)}` : ''}${o.sl ? `。面積 ${plainish(o.sl)}` : ''}`);

/** 弧が、まっすぐのびて「長さ」になる図。おうぎ形は上に、のびた線は下に。u = 0〜1。per なら、半径2本もならべて「まわり」にする */
export function flat(o: SecO & { per?: boolean; lab?: string; labR?: string; tall?: boolean }, u: number): Scene {
  /* 分数の文字は背が高いので、円を小さくして、線の上と下をあける（動きの途中でも同じ大きさにするため、呼ぶ側から tall で渡せる） */
  const tall = o.tall ?? !!(o.lab?.includes('[') || o.labR?.includes('['));
  const a = o.a,
    room = 300;
  const R = Math.min(tall ? 60 : 70, room / (a * RD + (o.per ? 2 : 0)));
  const c: P2 = [W / 2, tall ? 146 : 128];
  const y = tall ? 38 : 26,
    L = R * a * RD,
    tot = L + (o.per ? 2 * R : 0);
  const x0 = (W - tot) / 2;
  const arcTo: P2 = [x0 + (o.per ? R : 0) + L / 2, y];
  const es = secEls({ ...o, R, c, rl: u > 0.5 && o.per ? undefined : o.rl, whole: 'dash', hot: undefined, dim: true, bl: undefined, sl: undefined });
  const p = polar(c, R, a);
  const lerpSeg = (id: string, p0: P2, p1: P2, q0: P2, q1: P2): El => seg(id, lerpP(p0, q0, u), lerpP(p1, q1, u), { pen: 'a', w: 3.6 });
  return pic(
    210,
    [
      es,
      o.per && lerpSeg('u1', c, polar(c, R, 0), [x0, y], [x0 + R, y]),
      o.per && lerpSeg('u2', c, p, [x0 + R + L, y], [x0 + tot, y]),
      curve('U', unroll(c, R, 0, a, arcTo, u), { pen: 'b', w: 4 }),
      u > 0.95 && [
        ...(o.per ? [x0, x0 + R, x0 + R + L, x0 + tot] : [x0, x0 + L]).map((x, i) => seg(`tk${i}`, [x, y - 5], [x, y + 5], { pen: 'g', w: 1.6 })),
        o.lab !== undefined && txt('Ul', [arcTo[0], y], o.lab, { pen: 'b', bold: true, dy: o.lab.includes('[') ? -22 : -14, size: 16 }),
        !!o.per && o.labR !== undefined && txt('u1l', [x0 + R / 2, y], o.labR, { pen: 'a', dy: o.labR.includes('[') ? 21 : 14, size: 14 }),
        !!o.per && o.labR !== undefined && txt('u2l', [x0 + tot - R / 2, y], o.labR, { pen: 'a', dy: o.labR.includes('[') ? 21 : 14, size: 14 }),
      ],
    ],
    o.alt ?? (o.per ? 'おうぎ形のまわりを、弧と半径2本に分けて、1本の線にならべた図' : 'おうぎ形の弧が、まっすぐな線にのびた図'),
  );
}

/* ---- 円 ---- */

export interface CirO {
  R?: number;
  c?: P2;
  h?: number;
  rl?: string;
  dl?: string;
  ids?: { r?: string; d?: string; b?: string; s?: string };
  bl?: string;
  sl?: string;
  hot?: 'r' | 'd' | 'b' | 's';
  more?: readonly (El | null | undefined | false)[];
  alt?: string;
}
export function cirEls(o: CirO): El[] {
  const R = o.R ?? 78,
    c: P2 = o.c ?? [W / 2, 104];
  const out: (El | false | undefined)[] = [
    circ('C', c, R, { pen: o.hot === 'b' ? 'b' : 'k', w: o.hot === 'b' ? 4 : 2, fill: 0, hot: o.hot === 'b' }),
    arc('S', c, R, 0, 359.99, { pie: true, pen: 'c', fill: o.hot === 's' ? 0.3 : 0.1, line: false }),
  ];
  if (o.dl !== undefined) out.push(seg('dm', [c[0] - R, c[1]], [c[0] + R, c[1]], { pen: 'd', w: o.hot === 'd' ? 3.4 : 2, hot: o.hot === 'd' }), txt(o.ids?.d ?? 'dl', [c[0] - (o.rl ? R * 0.5 : 0), c[1]], o.dl, { pen: 'd', dy: o.rl || o.dl.includes('[') ? 21 : 14, size: 15 }));
  if (o.rl !== undefined) out.push(seg('r1', c, [c[0] + R, c[1]], { pen: 'a', w: o.hot === 'r' ? 3.6 : 2.4, hot: o.hot === 'r' }), txt(o.ids?.r ?? 'rl', [c[0] + R / 2, c[1]], o.rl, { pen: 'a', dy: o.rl.includes('[') ? -21 : -13, size: 15 }));
  out.push(dotp('O', c, { r: 3.4 }));
  if (o.bl !== undefined) out.push(ringTxt(o.ids?.b ?? 'bl', c, R, 40, o.bl, { pen: 'b', bold: true, size: 15 }));
  if (o.sl !== undefined) out.push(txt(o.ids?.s ?? 'sl', [c[0], c[1] - R * 0.52], o.sl, { pen: 'c', bold: true, size: 16 }));
  for (const e of o.more ?? []) if (e) out.push(e);
  return out.filter((e): e is El => !!e);
}
export const cir = (o: CirO): Scene => pic(o.h ?? 206, cirEls(o), o.alt ?? `円${o.rl ? `。半径 ${plainish(o.rl)}` : ''}${o.dl ? `。直径 ${plainish(o.dl)}` : ''}${o.bl ? `。円周 ${plainish(o.bl)}` : ''}${o.sl ? `。面積 ${plainish(o.sl)}` : ''}`);

/** 円が1回転して、円周の長さの線ができる図。u = 0〜1。下に、直径を3本ならべて、くらべる */
export function rollLine(u: number, lab?: string, dl?: string): Scene {
  const R = 39,
    L = 2 * Math.PI * R,
    x0 = (W - L) / 2,
    y = 58;
  const c: P2 = [x0 + L * u, y + R];
  const p = polar(c, R, -90 - 360 * u);
  const D = 2 * R;
  return pic(
    lab ? 158 : 150,
    [
      seg('gr', [12, y], [W - 12, y], { pen: 'g', w: 1.2 }),
      seg('ln', [x0, y], [Math.max(x0 + 0.01, x0 + L * u), y], { pen: 'b', w: 4.4 }),
      circ('C', c, R, { w: 2, pen: 'k', fill: 0.04 }),
      /* まだ地面にふれていない所だけ、色を残す */
      arc('Cb', c, R, -450, -90 - 360 * u, { pen: 'b', w: 4 }),
      seg('rr', c, p, { pen: 'a', w: 2 }),
      dotp('O', c, { r: 3 }),
      dotp('mk', p, { pen: 'b', r: 5 }),
      u > 0.98 && [
        ...[0, 1, 2].map((i) => seg(`d${i}`, [x0 + D * i, y - 16], [x0 + D * (i + 1), y - 16], { pen: 'd', w: 3, ends: '<>' })),
        ...[0, 1, 2].map((i) => txt(`dl${i}`, [x0 + D * (i + 0.5), y - 16], dl ?? '直径', { pen: 'd', dy: 14, size: 13 })),
        !!lab && txt('Ll', [x0 + L * 0.38, y], lab, { pen: 'b', bold: true, dy: lab.includes('[') ? -20 : -14, size: 16 }),
      ],
    ],
    '円が1回転して進んだ長さが、円周の長さ。直径の3つ分より少し長い',
  );
}
/** 円を n 個のおうぎ形に切って、互いちがいにならべる（u = 0 円、1 ならべた形）。おうぎ形でも同じ（a < 360） */
export function slices(u: 0 | 1, o: { n?: number; a?: number; top?: string; side?: string; bot?: string }): Scene {
  const a = o.a ?? 360,
    n = o.n ?? 16,
    R = Math.min(72, 300 / (a * RD) * 1.9),
    c: P2 = [W / 2, 96],
    w = a / n;
  const half = (R * a * RD) / 2,
    x0 = (W - half) / 2,
    y0 = 96 - R / 2;
  const els: El[] = [];
  for (let i = 0; i < n; i++) {
    const up = i % 2 === 0,
      x = x0 + (half * (i + 0.5)) / n;
    const pen: Pen = i % 2 ? 'a' : 'c';
    if (!u) els.push(arc(`p${i}`, c, R, 90 + a / 2 - w * (i + 1), 90 + a / 2 - w * i, { pie: true, pen, fill: 0.28, w: 1.2 }));
    /* 偶数番めは先を上に、奇数番めは先を下に向ける */
    else els.push(arc(`p${i}`, [x, up ? y0 + R : y0], R, (up ? 270 : 90) - w / 2, (up ? 270 : 90) + w / 2, { pie: true, pen, fill: 0.28, w: 1.2 }));
  }
  if (u) {
    if (o.top) els.push(dim('dt', [x0, y0 + R], [x0 + half, y0 + R], o.top, { pen: 'b', off: 18, size: 14 }));
    if (o.side) els.push(txt('ds', [x0 + half, y0 + R / 2], o.side, { pen: 'a', size: 14, anchor: 'l', dx: 12 }), seg('dsl', [x0 + half + 7, y0], [x0 + half + 7, y0 + R], { pen: 'a', w: 2, ends: '<>' }));
  }
  return pic(192, [els], u ? '細いおうぎ形を互いちがいにならべた、長方形に近い形' : `${a >= 360 ? '円' : 'おうぎ形'}を細いおうぎ形に切った図`);
}
/** おうぎ形を、たまねぎのような細い帯に分けて、まっすぐのばすと、三角形になる。u = 0〜1 */
export function onion(u: number, a: number, L?: string, r?: string): Scene {
  const R = Math.min(84, 262 / (a * RD)),
    top: P2 = [W / 2, 124],
    m = 9;
  const els: El[] = [];
  const c: P2 = top;
  for (let i = m; i >= 1; i--) {
    const rr = (R * i) / m;
    const to: P2 = [top[0], top[1] - rr];
    els.push(curve(`o${i}`, unroll(c, rr, 270 - a / 2, 270 + a / 2, to, u), { pen: i === m ? 'b' : 'c', w: i === m ? 4 : 2.4 }));
  }
  const e0 = polar(c, R, 270 - a / 2);
  els.push(seg('h', c, [c[0], c[1] - R], { pen: 'a', w: 2.4 }));
  if (u >= 1) {
    const half = (R * a * RD) / 2;
    els.push(poly('tri', [top, [top[0] - half, top[1] - R], [top[0] + half, top[1] - R]], { pen: 'g', w: 1.2, dash: true, fill: 0 }));
    if (L) els.push(txt('L', [top[0], top[1] - R], L, { pen: 'b', bold: true, dy: L.includes('[') ? 21 : 15, size: 15 }));
    if (r) els.push(txt('r', [top[0], top[1] - R * 0.6], r, { pen: 'a', dx: 6, anchor: 'l', size: 14, box: true }));
  } else els.push(seg('e', c, e0, { pen: 'g', w: 1.4 }));
  return pic(150, [els], u ? '弧を1本ずつまっすぐにのばして、三角形にした図' : 'おうぎ形を、中心が同じ細い弧に分けた図');
}
/** 選んだ所だけ打っていないときに、数の代わりに出す文字 */
export const HATENA = '"？"';
