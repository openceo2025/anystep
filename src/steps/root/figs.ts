/* 平方根の図（その1）：正方形と1辺・方眼の正方形・大小のカード・拡大する数直線・2本の数直線。
 * どの図も、幅 327px の紙に px で置く（chart.ts の paper・at）。1つの問題の中では大きさを変えないので、同じ部品がなめらかに動く。 */
import { at, paper, PW } from '../../figure/chart.ts';
import { rot, type P2 } from '../../figure/geom.ts';
import { niceStep } from '../../figure/numline.ts';
import { curve, dotp, poly, seg, txt, type El, type Pen, type Scene } from '../../figure/scene.ts';
import { mWidth, mx } from '../../math/m.ts';
import { nMx } from '../../math/num.ts';

const r6 = (v: number): number => Math.round(v * 1e6) / 1e6;
/** 図の中の、色つきの四角 */
export const boxP = (id: string, x: number, y: number, w: number, h: number, o: { pen?: Pen; fill?: number; line?: boolean; hot?: boolean; dash?: boolean; o?: number; w?: number; enter?: El['enter'] } = {}): El =>
  poly(id, [at(x, y), at(x + w, y), at(x + w, y + h), at(x, y + h)], { enter: 'fade', ...o });

export interface Tick {
  v: number;
  /** 目もりの数字（記法） */
  t?: string;
  big?: boolean;
  pen?: Pen;
  bold?: boolean;
  /** 数字を、よこへずらす（px） */
  dx?: number;
}
/** よこの数直線。y は線の高さ（px）。値 v の場所は X(v) */
export function axis(id: string, y: number, v0: number, v1: number, ticks: readonly Tick[], o: { L?: number; R?: number; low?: number; size?: number; end?: boolean } = {}): { els: El[]; X: (v: number) => number } {
  const L = o.L ?? 16,
    R = o.R ?? PW - 16;
  const X = (v: number): number => L + ((v - v0) / (v1 - v0)) * (R - L);
  const els: El[] = [seg(id, at(L - 12, y), at(R + 13, y), { w: 2, ends: o.end === false ? undefined : '>', enter: 'none' })];
  for (const t of ticks) {
    const x = X(t.v);
    if (x < L - 13 || x > R + 8) continue;
    const h = t.big ? 7 : 4;
    els.push(seg(`${id}k${r6(t.v)}`, at(x, y - h), at(x, y + h), { w: t.big ? 1.8 : 1.1, pen: t.pen ?? (t.v === 0 ? 'k' : 'g'), enter: 'fade' }));
    if (t.t) els.push(txt(`${id}n${r6(t.v)}`, at(x + (t.dx ?? 0), y + (o.low ?? 17)), t.t, { size: o.size ?? 13, pen: t.pen ?? 'g', bold: t.bold, enter: 'fade' }));
  }
  return { els, X };
}

/* ---- 正方形の面積と1辺（平方根のいちばん大事な図） ---- */

export interface Side {
  /** 1辺の長さ（記法。'?' もよい） */
  side: string;
  area: string;
  /** 正方形の上に書く式（7×7=49 など） */
  cap?: string;
  hot?: boolean;
  /** うすくする（いま見ていないほう） */
  dim?: boolean;
}
/** 数直線の上に、面積 A の正方形を立てる。右は正の数、左は負の数。s は1辺の大きさ（数）。
 *  nb は、両どなりの整数を目もりに書く（√7 が 2 と 3 の間にある、と見せるとき） */
export function rootsFig(o: { s: number; r?: Side | null; l?: Side | null; nb?: boolean; tall?: boolean; alt: string }): Scene {
  const S = 112,
    y = 152,
    C = PW / 2;
  const k = o.s > 0 ? S / o.s : 34;
  const X = (v: number): number => C + v * k;
  const max = 146 / k;
  const step = o.s >= 1 && o.s <= 12 ? 1 : o.s > 0 ? niceStep(2.6 * o.s, 14) : 1;
  const els: El[] = [seg('ax', at(8, y), at(PW - 3, y), { w: 2, ends: '>', enter: 'none' })];
  const near = o.nb && o.s >= 1 ? [Math.floor(o.s), Math.ceil(o.s)] : [];
  /* √99 の 9 と 10 のように、となりの目もりが近いと、数字が重なる。足りない分だけ、両がわへずらす */
  const half = (v: number): number => (mWidth(mx(nMx(v))) * 13) / 2;
  const apart = (v: number): number => {
    const other = near.find((n) => n !== Math.abs(v));
    if (other === undefined) return 0;
    const lack = half(v) + half(v < 0 ? -other : other) + 4 - k;
    return lack <= 0 ? 0 : ((Math.abs(v) > other ? 1 : -1) * Math.sign(v) * lack) / 2;
  };
  /* √99 から下ろした点線が、10 の字の上を通るときは、字の後ろを白くぬいて、読めるようにする */
  const cross = (v: number): { box?: boolean } => (Math.abs(Math.abs(X(v) + apart(v) - C) - S) < half(v) + 2 ? { box: true } : {});
  const tallSide = [o.r, o.l].some((w) => w?.side.includes('['));
  for (let i = -Math.floor(max / step); i * step <= max; i++) {
    const v = r6(i * step),
      big = v === 0 || near.includes(Math.abs(v));
    els.push(seg(`k${v}`, at(X(v), y - (big ? 6 : 4)), at(X(v), y + (big ? 6 : 4)), { w: big ? 1.7 : 1, pen: v === 0 ? 'k' : 'g', enter: 'none' }));
    if (near.includes(v) && o.r) els.push(txt(`n${v}`, at(X(v) + apart(v), y + 16), nMx(v), { size: 13, pen: 'g', ...cross(v) }));
    if (near.includes(-v) && v < 0 && o.l) els.push(txt(`n${v}`, at(X(v) + apart(v), y + 16), nMx(v), { size: 13, pen: 'g', ...cross(v) }));
  }
  els.push(txt('n0', at(C, y + 16), '0', { size: 13, enter: 'none' }));
  /* 正方形の上の式が長いと、左右の式が、まん中でくっついて1つの式に見える。足りない分だけ、外がわへずらす */
  const capS = (w: Side): number => (mWidth(mx(w.cap ?? '')) * 14 > 150 ? 12 : 14),
    capW = (w: Side): number => mWidth(mx(w.cap ?? '')) * capS(w),
    capOut = o.l?.cap && o.r?.cap ? Math.max(0, (capW(o.l) + capW(o.r)) / 2 + 14 - S) / 2 : 0;
  const one = (id: string, w: Side, sg: 1 | -1, pen: Pen): void => {
    const x0 = sg > 0 ? C : C - S,
      op = w.dim ? 0.3 : 1;
    els.push(boxP(`${id}q`, x0, y - S, S, S, { pen, fill: 0.14, w: 2, hot: w.hot, o: op }));
    els.push(txt(`${id}m`, at(x0 + S / 2, y - S / 2 - 17), '面積', { size: 12.5, pen: 'g', o: op }));
    els.push(txt(`${id}a`, at(x0 + S / 2, y - S / 2 + (w.area.includes('[') ? 13 : 6)), w.area, { size: 21, pen, bold: true, o: op }));
    els.push(seg(`${id}s`, at(C, y), at(C + sg * S, y), { pen, w: 5, o: op }));
    const low = near.length ? (tallSide ? 46 : 37) : w.side.includes('[') ? 26 : 19;
    els.push(txt(`${id}t`, at(C + sg * S, y + low), w.side, { size: 17, pen, bold: true, o: op }));
    if (near.length) els.push(seg(`${id}d`, at(C + sg * S, y + 2), at(C + sg * S, y + 27), { pen, w: 1.3, dash: true, o: op }));
    if (w.cap) els.push(txt(`${id}c`, at(x0 + S / 2 + sg * capOut, y - S - 14), w.cap, { size: capS(w), pen, o: op }));
  };
  if (o.s === 0) els.push(dotp('zero', at(C, y), { pen: 'a', r: 7 }), txt('zt', at(C, y - 26), '0^2=0', { size: 17, pen: 'a', bold: true }));
  else {
    if (o.l) one('l', o.l, -1, 'e');
    if (o.r) one('r', o.r, 1, 'a');
  }
  return paper(els, o.tall || (near.length && tallSide) ? 220 : 206, o.alt);
}

/* ---- 2つの正方形をかさねて、1辺をくらべる ---- */

/** 面積 a・b の正方形を、0 にそろえて重ねる。面積の大きいほうが、1辺も長い */
export function nestFig(a: { v: number; t: string; s: string }, b: { v: number; t: string; s: string }): Scene {
  const [p, q] = a.v <= b.v ? [a, b] : [b, a];
  const y = 158,
    big = Math.max(q.v, 0.0001),
    k = 136 / Math.sqrt(big),
    x0 = 74;
  const same = p.v === q.v;
  const X = (v: number): number => x0 + v * k;
  const sp = Math.sqrt(p.v) * k,
    sq = Math.sqrt(q.v) * k;
  /* 短いほうの長さが 0 に近いと、目もりの 0 と重なる。字のまん中を右へよせて、0 は左へよける */
  const wide = (s: string): number => mWidth(mx(s)) * 15,
    wa = wide(same ? `${p.s}=${q.s}` : p.s),
    ax = Math.max(X(Math.sqrt(p.v)), x0 - 6 + wa / 2),
    zero = ax - wa / 2 < x0 + 9 ? x0 - 13 : x0;
  /* 2つの辺がほとんど同じ長さのとき、下の文字が重ならないように、段をずらす */
  const close = sq - sp < 34 || x0 + sq - ax < (wa + wide(q.s)) / 2 + 5;
  /* 分数は、たてに長い。段と段の間を広げる */
  const tallS = `${a.s}${b.s}`.includes('['),
    tallA = `${a.t}${b.t}`.includes('['),
    r1 = tallS ? 24 : 19,
    r2 = close ? (tallS ? 60 : 39) : r1;
  const els: El[] = [
    seg('ax', at(x0 - 22, y), at(PW - 10, y), { w: 2, ends: '>', enter: 'none' }),
    seg('k0', at(x0, y - 6), at(x0, y + 6), { w: 1.7, enter: 'none' }),
    txt('n0', at(zero, y + 16), '0', { size: 13, enter: 'none' }),
    boxP('qb', x0, y - sq, sq, sq, { pen: 'b', fill: 0.12, w: 2 }),
    ...(same ? [] : [boxP('qa', x0, y - sp, sp, sp, { pen: 'a', fill: 0.16, w: 2 })]),
    txt('ta', at(ax, y + r1), same ? `${p.s}=${q.s}` : p.s, { size: 15, pen: same ? 'b' : 'a', bold: true }),
    ...(same ? [] : [txt('tb', at(X(Math.sqrt(q.v)), y + r2), q.s, { size: 15, pen: 'b', bold: true })]),
    ...(close && !same ? [seg('db', at(x0 + sq, y + 2), at(x0 + sq, y + r2 - (tallS ? 18 : 9)), { pen: 'b', w: 1.2, dash: true })] : []),
    ...(same ? [] : [txt('aa', at(x0 + sq + 14, y - (tallA ? 78 : 92)), `"面積 "${p.t}`, { size: 15, pen: 'a', anchor: 'l', bold: true })]),
    txt('ab', at(x0 + sq + 14, y - 116), `"面積 "${q.t}`, { size: 15, pen: 'b', anchor: 'l', bold: true }),
  ];
  return paper(els, tallS && close ? 238 : 206, `面積のちがう2つの正方形をかさねた図。面積が大きいほうが、1辺も長い`);
}

/* ---- 方眼の中の、ななめの正方形 ---- */

/** 1辺が (p, q) の向きの正方形。面積は p²+q²。
 *  st：0 方眼と1辺、1 まわりの大きい正方形、2 かどの三角形、3 中の正方形、4 数直線にたおした所。t は 3→4 の途中（0〜1） */
export function tileFig(p: number, q: number, st: 0 | 1 | 2 | 3 | 4, t: number = 1, o: { area?: string; side?: string } = {}): Scene {
  const m = p + q,
    u = Math.min(150 / m, 34),
    H = 158,
    x0 = 16,
    n = p * p + q * q;
  const at2 = (v: P2): P2 => at(x0 + v[0] * u, H - v[1] * u);
  const A: P2 = [p, 0];
  const sq: P2[] = [A, [m, p], [q, m], [0, q]];
  const th = (Math.atan2(p, q) * 180) / Math.PI;
  const turn = st === 4 ? -th * t : 0;
  const S = sq.map((v) => rot(v, turn, A));
  const cols = Math.floor((PW - 6 - x0) / u);
  const els: El[] = [];
  for (let i = 0; i <= cols; i++) els.push(seg(`gx${i}`, at2([i, 0]), at2([i, m]), { pen: 'g', w: 0.7, o: 0.45, enter: 'none' }));
  for (let j = 0; j <= m; j++) els.push(seg(`gy${j}`, at2([0, j]), at2([cols, j]), { pen: 'g', w: 0.7, o: 0.45, enter: 'none' }));
  const tri: P2[][] = [
    [[0, 0], [p, 0], [0, q]],
    [[p, 0], [m, 0], [m, p]],
    [[m, p], [m, m], [q, m]],
    [[q, m], [0, m], [0, q]],
  ];
  if (q > 0) {
    if (st >= 1 && st <= 3) els.push(poly('big', [[0, 0], [m, 0], [m, m], [0, m]].map((v) => at2(v as unknown as P2)), { pen: 'k', w: 2, enter: 'draw', o: st === 3 ? 0.45 : 1 }));
    if (st >= 2 && st <= 3) tri.forEach((v, i) => els.push(poly(`tri${i}`, v.map(at2), { pen: 'b', fill: st === 2 ? 0.3 : 0.1, w: 1.4, o: st === 3 ? 0.45 : 1, enter: 'fade' })));
  }
  if (st === 0) els.push(seg('e0', at2(sq[0]), at2(sq[1]), { pen: 'a', w: 3 }), dotp('pa', at2(sq[0]), { r: 4, pen: 'a' }), dotp('pb', at2(sq[1]), { r: 4, pen: 'a' }));
  else els.push(poly('sq', S.map(at2), { pen: 'a', fill: st >= 3 ? 0.24 : 0.06, w: 2.4, hot: st === 3 }));
  if (st >= 3) {
    const c: P2 = [(S[0][0] + S[2][0]) / 2, (S[0][1] + S[2][1]) / 2];
    els.push(txt('ar', at2(c), o.area ?? `${n}`, { size: 20, pen: 'a', bold: true, box: false }));
  }
  if (st === 4) {
    const s = Math.sqrt(n),
      fl = Math.floor(s + 1e-9),
      up = Math.ceil(s - 1e-9);
    const on = Math.max(0, (t - 0.6) / 0.4);
    els.push(seg('ax', at2([0, 0]), at(PW - 4, H), { w: 2, ends: '>', enter: 'none' }));
    for (let i = 0; p + i <= cols + 0.01; i++) {
      const big = i === 0 || i === fl || i === up;
      els.push(seg(`tk${i}`, at(x0 + (p + i) * u, H - 4), at(x0 + (p + i) * u, H + 5), { w: big ? 1.8 : 1.1, enter: 'none' }));
      /* √ からの点線が、となりの整数の字にかからないように、字を外がわへずらす */
      const off = up !== fl && Math.abs(i - s) * u < 11 ? Math.sign(i - s) * (11 - Math.abs(i - s) * u) : 0;
      if (big) els.push(txt(`tn${i}`, at(x0 + (p + i) * u + off, H + 16), String(i), { size: 13, pen: i ? 'g' : 'k' }));
    }
    if (up !== fl) els.push(seg('rd', at(x0 + (p + s) * u, H), at(x0 + (p + s) * u, H + 26), { pen: 'a', w: 1.3, dash: true, o: on }));
    els.push(txt('rt', at(x0 + (p + s) * u, H + (up !== fl ? 38 : 16)), o.side ?? (up === fl ? `${s}` : `√{${n}}`), { size: 17, pen: 'a', bold: true, o: on }));
  }
  /* まっすぐな正方形のとき、同じ目もりの数字が2回出ないようにする */
  const ids = new Set<string>();
  const out = els.filter((e) => !(e.id === `tn${Math.sqrt(n)}`) && !ids.has(e.id) && !!ids.add(e.id));
  return paper(out, 206, st === 4 ? `面積 ${n} の正方形を、数直線にのせた図` : `方眼にかいた、面積 ${st >= 3 ? n : '？'} の正方形`);
}

/* ---- 大小：カードと数直線 ---- */

export interface Card {
  id: string;
  t: string;
  /** およその大きさ */
  v: number;
  /** 2乗の数（記法） */
  sq?: string;
  pen: Pen;
}
/** 数直線を拡大して見せるか。符号が同じで、となりの数との間が、0 からの数直線では見分けられないほどせまいとき */
export function closeUp(cards: readonly { v: number }[]): boolean {
  const vs = cards.map((c) => c.v).sort((a, b) => a - b);
  if (vs[0] <= 0 && vs[vs.length - 1] >= 0) return false;
  const far = Math.max(Math.abs(vs[0]), Math.abs(vs[vs.length - 1])) + 1;
  /* 広くちらばっているときは、拡大しても見やすくならない */
  if (vs[vs.length - 1] - Math.min(...vs) > far * 0.45) return false;
  return vs.some((v, i) => i > 0 && v - vs[i - 1] > 1e-9 && (v - vs[i - 1]) / far < 0.05);
}
/** 数のカードを、order の順にならべる。sq は 2乗を下に書くカード、line は数直線へ下ろす。cut は、カードの間（何枚めの前か）にしきりを入れる */
export function cardsFig(cards: readonly Card[], order: readonly string[], o: { sq?: readonly string[]; line?: boolean; hot?: readonly string[]; dim?: readonly string[]; cut?: number; alt: string }): Scene {
  const n = order.length,
    by = new Map(cards.map((c) => [c.id, c]));
  const w = Math.min(74, (PW - 6) / n - 6),
    gap = 6,
    x0 = (PW - n * w - (n - 1) * gap) / 2;
  const y = 158;
  const vs = cards.map((c) => c.v);
  const lo = Math.min(0, ...vs),
    hi = Math.max(0, ...vs);
  let v0 = Math.floor(lo - 0.3),
    v1 = Math.ceil(hi + 0.3);
  let step = v1 - v0 <= 14 ? 1 : niceStep(v1 - v0, 10);
  if (o.line && closeUp(cards)) {
    const a = Math.min(...vs),
      z = Math.max(...vs);
    step = niceStep((z - a) * 1.7, 5);
    v0 = r6((Math.floor(a / step + 1e-9) - 0.7) * step);
    v1 = r6((Math.ceil(z / step - 1e-9) + 0.7) * step);
  }
  const ticks: Tick[] = [];
  for (let i = Math.ceil(v0 / step); i * step <= v1; i++) ticks.push({ v: r6(i * step), t: nMx(r6(i * step), true), big: true });
  const A = axis('ax', y, v0, v1, ticks, { L: 18, R: PW - 20, size: 12.5 });
  const els: El[] = [...A.els];
  if (!o.line) for (const e of els) if (e.id !== 'ax') e.o = 0.45;
  order.forEach((id, i) => {
    const c = by.get(id)!,
      x = x0 + i * (w + gap),
      cx = x + w / 2,
      op = o.dim?.includes(id) ? 0.35 : 1;
    const tall = c.t.includes('[');
    const wd = mWidth(mx(c.t));
    els.push(boxP(`c${id}`, x, 4, w, 42, { pen: c.pen, fill: 0.13, w: 1.8, hot: o.hot?.includes(id), o: op }));
    els.push(txt(`t${id}`, at(cx, 25), c.t, { size: Math.min(tall ? 15 : 18, (w - 6) / wd), pen: c.pen, bold: true, o: op }));
    const has = o.sq?.includes(id) && c.sq;
    if (has) {
      const sw = mWidth(mx(c.sq!));
      els.push(txt(`s${id}`, at(cx, 64), c.sq!, { size: Math.min(c.sq!.includes('[') ? 13 : 16, (w + 4) / sw), pen: 'd', bold: true, o: op }));
    }
    if (o.line) {
      const px = A.X(c.v);
      els.push(curve(`l${id}`, [at(cx, has ? 78 : 47), at(cx, 88), at(px, y - 18), at(px, y)], { pen: c.pen, w: 1.4, o: 0.8 }));
      /* となりの点と重なるときは、点を小さくする */
      const gapPx = Math.min(...cards.filter((d) => d.id !== id && Math.abs(d.v - c.v) > 1e-9).map((d) => Math.abs(A.X(d.v) - px)), 99);
      els.push(dotp(`d${id}`, at(px, y), { pen: c.pen, r: gapPx < 11 ? Math.max(2.4, gapPx * 0.42) : 5 }));
    }
  });
  if (o.sq?.length) els.push(txt('sqn', at(1, 82), '（下は 2乗した数）', { size: 11, pen: 'd', anchor: 'l', o: o.line ? 0 : 0.9 }));
  if (o.cut) els.push(seg('cut', at(x0 + o.cut * (w + gap) - gap / 2, 0), at(x0 + o.cut * (w + gap) - gap / 2, o.sq?.length ? 78 : 52), { pen: 'g', dash: true, w: 1.6 }));
  return paper(els, 186, o.alt);
}

/* ---- はさみうち：数直線を拡大する ---- */

export interface Pinch {
  /** はさむ数（文字のまま。2.60 とは書かない） */
  lo: string;
  hi: string;
  /** それぞれの2乗 */
  loSq: string;
  hiSq: string;
}
/** √n を、from から to（10目もり）の数直線で見る。pin があれば、はさむ2つの数と、その2乗を出す。
 *  同じ目もりには同じ id がつくので、次の図へ移ると、数直線がほんとうに拡大されていくように見える */
export function zoomFig(n: { v: number; t: string; q: string }, from: number, to: number, step: number, o: { pin?: Pinch | null; pt?: boolean; alt: string }): Scene {
  const y = 116,
    pad = (to - from) * 0.05;
  const cnt = Math.round((to - from) / step);
  const ticks: Tick[] = [];
  const pinv = o.pin ? [Number(o.pin.lo), Number(o.pin.hi)] : [];
  for (let i = 0; i <= cnt; i++) {
    const v = r6(from + i * step);
    const end = i === 0 || i === cnt;
    const isPin = pinv.some((p) => Math.abs(p - v) < step / 100);
    /* 数字がぶつかるとき（はしの数と、はさむ数がとなりどうし）は、はしの数字を出さない */
    const crowd = !isPin && pinv.some((p) => Math.abs(p - v) < step * 1.5) && cnt > 6;
    ticks.push({ v, big: end || isPin, ...((end && !crowd) || isPin || cnt <= 6 ? { t: nMx(v, true) } : {}), pen: isPin ? (Math.abs(pinv[0] - v) < step / 100 ? 'a' : 'b') : 'g', bold: isPin, ...(isPin && cnt > 6 ? { dx: (Math.abs(pinv[0] - v) < step / 100 ? -1 : 1) * Math.max(0, String(v).length * 4 - 9) } : {}) });
  }
  const A = axis('ax', y, from - pad, to + pad, ticks, { L: 20, R: PW - 22, size: 13 });
  const els: El[] = [];
  const X = (v: number): number => Math.max(4, Math.min(PW - 4, A.X(v)));
  if (o.pin) {
    const [a, b] = pinv;
    els.push(boxP('band', X(a), y - 22, X(b) - X(a), 22, { pen: 'c', fill: 0.28, line: false }));
  }
  /* 図の外にある目もりも、うすくして残しておく。拡大するとき、外へ流れて出ていくのが見える */
  els.push(...A.els);
  if (o.pin) {
    const [a, b] = pinv;
    const t1 = `${o.pin.lo}^2=${o.pin.loSq}`,
      t2 = `${o.pin.hi}^2=${o.pin.hiSq}`;
    const sz = Math.min(15.5, 146 / Math.max(mWidth(mx(t1)), mWidth(mx(t2))));
    els.push(boxP('ba', 1, 4, 157, 46, { pen: 'a', fill: 0.1, w: 1.5 }), boxP('bb', PW - 158, 4, 157, 46, { pen: 'b', fill: 0.1, w: 1.5 }));
    els.push(txt('ta', at(79, 18), t1, { size: sz, pen: 'a', bold: true }), txt('tb', at(PW - 79, 18), t2, { size: sz, pen: 'b', bold: true }));
    els.push(txt('ua', at(79, 38), `${n.q}" より小さい"`, { size: 12, pen: 'a' }), txt('ub', at(PW - 79, 38), `${n.q}" より大きい"`, { size: 12, pen: 'b' }));
    els.push(curve('la', [at(79, 50), at(X(a), 78), at(X(a), y - 8)], { pen: 'a', w: 1.6 }), curve('lb', [at(PW - 79, 50), at(X(b), 78), at(X(b), y - 8)], { pen: 'b', w: 1.6 }));
  }
  if (o.pt !== false) els.push(dotp('p', at(X(n.v), y), { pen: 'c', r: 5.5 }), seg('pl', at(X(n.v), y + 4), at(X(n.v), y + 31), { pen: 'c', w: 1.4, dash: true }), txt('pt', at(X(n.v), y + 42), n.t, { size: 17, pen: 'c', bold: true }));
  return paper(els, 172, o.alt);
}

/* ---- √n の数直線と、n の数直線（2乗でつなぐ） ---- */

export interface End {
  /** √n のほうの数 */
  v: number;
  t: string;
  /** 2乗した数（記法）。'?' ならまだ */
  sq?: string;
  eq: boolean;
}
/** 上が √n、下が n。両はしを2乗でつなぐ。ints は、あてはまる整数 n */
export function twoLineFig(a: End, b: End, o: { ints?: readonly number[]; alt: string }): Scene {
  const y1 = 42,
    y2 = 140,
    xa = 62,
    xb = PW - 62;
  const A = a.v * a.v * (a.v < 0 ? 0 : 1),
    B = b.v * b.v;
  const X = (n: number): number => xa + ((n - A) / (B - A || 1)) * (xb - xa);
  const els: El[] = [
    seg('u', at(26, y1), at(PW - 8, y1), { w: 2, ends: '>', enter: 'none' }),
    seg('ur', at(xa, y1), at(xb, y1), { w: 5, pen: 'c' }),
    txt('un', at(2, y1), '√n', { size: 16, pen: 'c', bold: true, anchor: 'l' }),
    txt('ua', at(xa, y1 - 22), a.t, { size: 16, pen: 'a', bold: true }),
    txt('ub', at(xb, y1 - 22), b.t, { size: 16, pen: 'b', bold: true }),
    dotp('uda', at(xa, y1), { pen: 'a', r: 6, hollow: !a.eq }),
    dotp('udb', at(xb, y1), { pen: 'b', r: 6, hollow: !b.eq }),
  ];
  if (a.sq || b.sq) {
    els.push(seg('w', at(26, y2), at(PW - 8, y2), { w: 2, ends: '>' }), txt('wn', at(2, y2), 'n', { size: 16, pen: 'c', bold: true, anchor: 'l' }), seg('wr', at(xa, y2), at(xb, y2), { w: 5, pen: 'c' }));
    els.push(seg('va', at(xa, y1 + 9), at(xa, y2 - 10), { pen: 'a', w: 1.8, ends: '>' }), seg('vb', at(xb, y1 + 9), at(xb, y2 - 10), { pen: 'b', w: 1.8, ends: '>' }));
    els.push(txt('qa', at(xa + 8, (y1 + y2) / 2), '2乗', { size: 12.5, pen: 'a', anchor: 'l' }), txt('qb', at(xb - 8, (y1 + y2) / 2), '2乗', { size: 12.5, pen: 'b', anchor: 'r' }));
    const big = (s: string): number => (s.includes('[') ? 30 : 24);
    els.push(txt('wa', at(xa, y2 + big(a.sq ?? '')), a.sq ?? '0', { size: 16, pen: 'a', bold: true }), txt('wb', at(xb, y2 + big(b.sq ?? '')), b.sq ?? '', { size: 16, pen: 'b', bold: true }));
    const show = o.ints ?? [];
    if (show.length) {
      const every = Math.max(1, Math.ceil(show.length / 40));
      const lab = show.length <= 1 ? 1 : Math.max(1, Math.ceil(28 / Math.max(0.01, X(1) - X(0))));
      let last = -99;
      /* 両はしの数（162.5625 など）が長いときは、その分だけ、となりの数字を書かない */
      const wd = (s: string, z: number): number => (mWidth(mx(s)) * z) / 2,
        [ea, eb] = [wd(a.sq ?? '0', 16), wd(b.sq ?? '', 16)];
      show.forEach((n, i) => {
        if (i % every === 0) els.push(dotp(`i${n}`, at(X(n), y2), { pen: 'c', r: show.length > 22 ? 2.5 : 4 }));
        const me = wd(String(n), 13) + 4,
          edge = Math.abs(X(n) - xa) < Math.max(26, ea + me) || Math.abs(X(n) - xb) < Math.max(26, eb + me);
        if (!edge && i - last >= lab) {
          els.push(txt(`j${n}`, at(X(n), y2 + 24), String(n), { size: 13, pen: 'c' }));
          last = i;
        }
      });
    }
    els.push(dotp('wda', at(xa, y2), { pen: 'a', r: 6, hollow: !a.eq }), dotp('wdb', at(xb, y2), { pen: 'b', r: 6, hollow: !b.eq }));
  }
  return paper(els, 184, o.alt);
}

/* ---- 数直線の上の点と、整数 ---- */

export interface Mark {
  id: string;
  v: number;
  t: string;
  pen: Pen;
  /** 上に書く小さな文（2乗したもの など） */
  cap?: string;
  hollow?: boolean;
}
/** 点を2つまで置き、間の整数を光らせる。keep は、まだ点を打たないけれど、数直線の中に入れておく数。ask は「どこ？」の文 */
export function intsFig(ms: readonly Mark[], o: { ints?: readonly number[]; band?: [number, number]; from?: number; keep?: readonly number[]; ask?: string; alt: string }): Scene {
  const y = 100;
  const vs = [...ms.map((m) => m.v), ...(o.keep ?? []), ...(o.from !== undefined ? [o.from] : [])];
  let v0 = Math.floor(Math.min(...vs) - 0.2),
    v1 = Math.ceil(Math.max(...vs) + 0.2);
  while (v1 - v0 < 5) {
    v1++;
    if (v1 - v0 < 5 && o.from === undefined) v0--;
  }
  const range = v1 - v0;
  const step = range <= 16 ? 1 : niceStep(range, 12);
  const ticks: Tick[] = [];
  for (let i = v0; i <= v1; i++) if (range <= 40 || i % step === 0) ticks.push({ v: i, big: i % step === 0, ...(i % step === 0 ? { t: nMx(i) } : {}), ...(o.ints?.includes(i) ? { pen: 'c' as Pen, bold: true } : {}) });
  const A = axis('ax', y, v0, v1, ticks, { L: 20, R: PW - 22 });
  const els: El[] = [];
  if (o.band) els.push(boxP('band', A.X(o.band[0]), y - 12, A.X(o.band[1]) - A.X(o.band[0]), 12, { pen: 'c', fill: 0.3, line: false }));
  els.push(...A.els);
  /* 2つの点が近いときは、上の文字の段をずらす */
  const px = ms.map((m) => A.X(m.v));
  const wide = ms.map((m) => Math.max(mWidth(mx(m.t)) * 17, m.cap ? mWidth(mx(m.cap)) * 12.5 : 0));
  ms.forEach((m, i) => {
    const near = i > 0 && Math.abs(px[i] - px[i - 1]) < (wide[i] + wide[i - 1]) / 2 + 6;
    const up = near ? 74 : 34;
    const w = wide[i] / 2 + 2,
      tx = Math.max(w, Math.min(PW - w, px[i]));
    els.push(seg(`m${m.id}l`, at(px[i], y - 5), at(px[i], y - up + 11), { pen: m.pen, w: 1.4, dash: true }));
    els.push(txt(`m${m.id}t`, at(tx, y - up), m.t, { size: 17, pen: m.pen, bold: true, box: near }));
    if (m.cap) els.push(txt(`m${m.id}c`, at(tx, y - up - (near ? 17 : 18)), m.cap, { size: 12.5, pen: m.pen }));
    els.push(dotp(`m${m.id}`, at(px[i], y), { pen: m.pen, r: 6, hollow: m.hollow !== false }));
  });
  if (o.ask) els.push(txt('ask', at(PW / 2, 22), o.ask, { size: 15.5, pen: 'd', bold: true }));
  for (const v of o.ints ?? []) if (range <= 40) els.push(dotp(`g${v}`, at(A.X(v), y), { pen: 'c', r: range > 24 ? 3.4 : 5 }));
  return paper(els, 128, o.alt);
}
