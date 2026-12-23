/* この単元だけで使う図。ぜんぶ px のまま書く（よこ 303、下が 0、上へ y がふえる）。
 * どの図も、大きさは本当の比のとおり。同じ id の部品は、前の図からなめらかに動く。 */
import { planeFor, type Plane } from '../../figure/graph.ts';
import { arc, circ, dotp, poly, seg, txt, type El, type P2, type Pen, type Scene } from '../../figure/scene.ts';
import { primes, surdMx } from '../../kit/roots.ts';
import { mWidth, mx, plain } from '../../math/m.ts';
import { simpRoot } from '../../math/radical.ts';

export const PX = 303;
/** 図の1まい。H は中身の高さ */
const sheet = (H: number, els: (El | null | false | undefined)[], alt: string, pad: [number, number, number, number] = [12, 20, 12, 20]): Scene => ({
  view: { x0: 0, x1: PX, y0: 0, y1: H },
  h: Math.round(H + pad[0] + pad[2]),
  pad,
  els: els.filter((e): e is El => !!e),
  alt,
});
const box = (x: number, y: number, w: number, h: number): P2[] => [
  [x, y],
  [x + w, y],
  [x + w, y + h],
  [x, y + h],
];
/** 文字のよこ幅（px） */
const tw = (v: string, size: number): number => mWidth(mx(v)) * size;
/** ことばと数の間の、すきま。ふつうの空白は、ことばの端では消えてしまう */
const SP = '\u00a0';
/** 読みあげ用：$ の無い、ただの文字 */
const say = (v: string): string => plain(v).replace(/−/g, 'マイナス');

/* ==== 正方形の1辺 ==== */

/** 面積のわかっている正方形。1辺に、いまの式を書く。
 *  cut があれば、面積 m の小さい正方形 k×k 個に分けて見せる（√(k²m) が k√m になるわけ） */
export function sideFig(o: { area: string; side: string; cut?: { k: number; m: number }; hot?: boolean }): Scene {
  const S = 128,
    x0 = 100,
    y0 = 24;
  const els: (El | null)[] = [];
  const c = o.cut;
  if (c) {
    const u = S / c.k;
    els.push(poly('cell', box(x0, y0, u, u), { pen: 'b', fill: 0.4, line: false, enter: 'fade' }));
    for (let i = 1; i < c.k; i++) {
      els.push(seg(`v${i}`, [x0 + u * i, y0], [x0 + u * i, y0 + S], { pen: 'b', w: c.k > 9 ? 0.8 : 1.3, enter: 'fade' }));
      els.push(seg(`w${i}`, [x0, y0 + u * i], [x0 + S, y0 + u * i], { pen: 'b', w: c.k > 9 ? 0.8 : 1.3, enter: 'fade' }));
    }
    const small = c.m === 1 ? '1' : `√{${c.m}}`;
    /* ますが小さくて、1つずつ書けないときは「√2 が 7こ」とまとめる */
    if (tw(small, 13) + 3 < u) for (let i = 0; i < c.k; i++) els.push(txt(`s${i}`, [x0 + u * (i + 0.5), y0], small, { pen: 'b', dy: 13, size: 13 }));
    else els.push(txt('s0', [x0 + S / 2, y0], `${small}×${c.k}`, { pen: 'b', dy: 13, size: 14 }));
    els.push(txt('am', [x0 + S + 12, y0 + 30], '"1ますの面積"', { pen: 'b', anchor: 'l', size: 12.5 }));
    els.push(txt('am2', [x0 + S + 12, y0 + 11], String(c.m), { pen: 'b', anchor: 'l', size: 16 }));
  }
  els.push(poly('Q', box(x0, y0, S, S), { pen: 'a', w: 3, fill: c ? 0 : 0.12, ...(o.hot ? { hot: true } : {}) }));
  els.push(txt('L', [x0, y0 + S / 2], o.side, { pen: 'a', dx: -10, anchor: 'r', size: 17, bold: true }));
  /* 分数の面積は背が高いので、「面積」との間を広くとる */
  const tall = o.area.includes('[');
  els.push(txt('A', [x0 + S + 12, y0 + S - (tall ? 8 : 14)], '"面積"', { pen: 'k', anchor: 'l', size: 13 }));
  els.push(txt('A2', [x0 + S + 12, y0 + S - (tall ? 38 : 34)], o.area, { pen: 'k', anchor: 'l', size: 16 }));
  return sheet(y0 + S, els, `面積 ${say(o.area)} の正方形。1辺は ${say(o.side)}${c ? `。面積 ${c.m} の小さい正方形が、たて ${c.k}個、よこ ${c.k}個ならんでいる` : ''}`, [12, 20, 10, 20]);
}

/** まとめの動かす図：√n の中の2つ組が外へ出るようすを、数の札と正方形の両方で見せる（n は 2〜100） */
export function outFig(n: number): Scene {
  const { k, m } = simpRoot(n),
    pairs = primes(k),
    rest = primes(m);
  const els: (El | null)[] = [];
  const S = 112,
    x0 = 58,
    y0 = 22,
    H = y0 + S + 58,
    w = 27,
    h = 28,
    ty = H - 36;
  /* 札：2つ組は青い輪でかこみ、残りはだいだい */
  const total = pairs.length * (2 * w + 3) + rest.length * w + (pairs.length - (rest.length ? 0 : 1)) * 15 + Math.max(rest.length - 1, 0) * 11;
  let x = (PX - total) / 2;
  const tile = (id: string, v: number, pen: Pen): void => {
    els.push(poly(id, box(x, ty, w, h), { pen, fill: 0.2, w: 1.4 }), txt(`${id}t`, [x + w / 2, ty + h / 2], String(v), { pen, size: 16, bold: true }));
    x += w;
  };
  pairs.forEach((p, i) => {
    els.push(poly(`r${i}`, box(x - 4, ty - 5, 2 * w + 11, h + 10), { pen: 'a', fill: 0, w: 1.6, dash: true }));
    tile(`p${i}`, p, 'a');
    x += 3;
    tile(`q${i}`, p, 'a');
    x += 15;
  });
  rest.forEach((p, i) => {
    tile(`o${i}`, p, 'b');
    x += 11;
  });
  /* 正方形：面積 m のますが、1辺に k こ */
  const u = S / k;
  if (k > 1) {
    els.push(poly('cell', box(x0, y0, u, u), { pen: 'b', fill: 0.4, line: false }));
    for (let i = 1; i < k; i++) els.push(seg(`v${i}`, [x0 + u * i, y0], [x0 + u * i, y0 + S], { pen: 'b', w: 1.1 }), seg(`w${i}`, [x0, y0 + u * i], [x0 + S, y0 + u * i], { pen: 'b', w: 1.1 }));
    const s = surdMx(1, m);
    els.push(tw(s, 13) + 3 < u ? txt('s', [x0 + u / 2, y0], s, { pen: 'b', dy: 13, size: 13 }) : txt('s', [x0 + S / 2, y0], `${s}×${k}`, { pen: 'b', dy: 13, size: 13 }));
  }
  els.push(poly('Q', box(x0, y0, S, S), { pen: 'a', w: 2.8, fill: k > 1 ? 0 : 0.12 }));
  els.push(txt('L', [x0, y0 + S / 2], `√{${n}}`, { pen: 'a', dx: -9, anchor: 'r', size: 16, bold: true }));
  const X = x0 + S + 20;
  els.push(txt('A', [X, y0 + S - 12], `"全体の面積${SP}"${n}`, { pen: 'a', anchor: 'l', size: 14 }));
  if (k > 1) {
    els.push(txt('E', [X, y0 + S / 2 - 2], `√{${n}}=${m === 1 ? `#a{${k}}` : `#a{${k}}√{#b{${m}}}`}`, { anchor: 'l', size: 19, bold: true }));
    els.push(txt('U', [X, y0 + 12], `"1ますの面積${SP}"${m}`, { pen: 'b', anchor: 'l', size: 13 }));
  } else els.push(txt('E', [X, y0 + S / 2 - 2], '"2つ組が無い"', { pen: 'g', anchor: 'l', size: 15 }));
  return sheet(H, els, `${n} を素数のかけ算に分けると ${primes(n).join('×')}。${k > 1 ? `2つ組が √ の外へ出て、√${n} は ${say(surdMx(k, m))}。面積 ${n} の正方形を、面積 ${m} のます ${k}×${k} 個に分けた図` : `2つ組が無いので、√${n} はこのまま。面積 ${n} の正方形の図`}`, [4, 20, 8, 20]);
}

/* ==== 面積の和・面積の何倍 ==== */

export interface Blob {
  /** 1辺（円なら半径）の記法 */
  side: string;
  /** 面積の記法。まだ書かないときは省く */
  area?: string;
  /** 本当の大きさ（1辺・半径の2乗） */
  a: number;
  pen: Pen;
}
/** 左の図形の面積を、右の1つの図形に「うつす」図。fill が true なら、右がうまる。
 *  kind：s 正方形、c 円（side は半径）。円の面積は π が共通なので、a は半径の2乗でくらべてよい */
export function pourFig(kind: 's' | 'c', parts: readonly Blob[], goal: { side: string; area?: string }, fill: boolean): Scene {
  const N = parts.reduce((s, p) => s + p.a, 0);
  const round = kind === 'c';
  const w1 = round ? 2 : 1;
  const all = [...parts.map((p) => p.a), N];
  const names = [...parts.map((p) => p.side), goal.side].map((s) => `"${round ? '半径' : '1辺'}${SP}"${s}`);
  const areas = [...parts.map((p) => p.area ?? ''), goal.area ?? ''];
  const lw = all.map((_, i) => Math.max(tw(names[i], 13), areas[i] ? tw(areas[i], 15) : 0) + 4);
  const gap = 20;
  /* 文字のはばも入れて、303 におさまる大きさにする */
  let u = 112 / (w1 * Math.sqrt(N));
  const width = (): number => all.reduce((s, a, i) => s + Math.max(w1 * Math.sqrt(a) * u, lw[i]), 0) + gap * parts.length;
  while (width() > PX && u > 0.2) u *= 0.97;
  const H = w1 * Math.sqrt(N) * u,
    y0 = 24;
  let x = (PX - width()) / 2;
  const els: (El | null)[] = [];
  all.forEach((a, i) => {
    const s = w1 * Math.sqrt(a) * u,
      slot = Math.max(s, lw[i]),
      cx = x + slot / 2;
    const last = i === parts.length;
    if (i) els.push(txt(`op${i}`, [x - gap / 2, y0 + Math.min(H / 2, 40)], last ? '=' : '+', { size: 17 }));
    const pen: Pen = last ? 'k' : parts[i].pen;
    if (round) {
      const c: P2 = [cx, y0 + s / 2];
      if (last) {
        let a0 = 90;
        parts.forEach((p, j) => {
          const d = (360 * p.a) / N;
          els.push(arc(`f${j}`, c, s / 2, a0, fill ? a0 + d - (parts.length === 1 ? 0.01 : 0) : a0 + 0.01, { pen: p.pen, fill: fill ? 0.32 : 0, pie: true, line: false, enter: 'none' }));
          a0 += d;
        });
      }
      els.push(circ(`c${i}`, c, s / 2, { pen, w: last ? 2.6 : 2, ...(last ? {} : { fill: 0.24 }) }));
      els.push(seg(`r${i}`, c, [c[0] + s / 2, c[1]], { pen, w: 1.8 }));
    } else {
      if (last) {
        let h0 = 0;
        parts.forEach((p, j) => {
          const h = (s * p.a) / N;
          els.push(poly(`f${j}`, box(cx - s / 2, y0 + (fill ? h0 : 0), s, fill ? h : 0), { pen: p.pen, fill: 0.32, line: false, enter: 'none' }));
          h0 += h;
        });
      }
      els.push(poly(`c${i}`, box(cx - s / 2, y0, s, s), { pen, w: last ? 2.6 : 2, ...(last ? {} : { fill: 0.24 }) }));
    }
    els.push(txt(`n${i}`, [cx, y0], names[i], { pen: last ? 'a' : pen, dy: 13, size: 13, ...(last ? { bold: true } : {}) }));
    if (areas[i]) els.push(txt(`a${i}`, [cx, y0 + s], areas[i], { pen, dy: -12, size: 15 }));
    x += slot + gap;
  });
  const what = round ? '円' : '正方形';
  return sheet(y0 + H, els, `${parts.map((p) => `${round ? '半径' : '1辺'} ${say(p.side)} の${what}`).join('と、')}の面積を合わせた、1つの${what}。その${round ? '半径' : '1辺'}は ${say(goal.side)}`, [30, 20, 10, 20]);
}

/** 同じ図形 n 個ぶんの面積を、1つの図形にする図。st：0 もとの図形だけ、1 n 個ならべる、2 1つの大きい図形にうつす。
 *  from・to は [長さの名前（1辺・半径・直径）, 記法] */
export function timesFig(kind: 's' | 'c', n: number, from: readonly [string, string], to: readonly [string, string], st: 0 | 1 | 2): Scene {
  const shown = Math.min(n, 16),
    cols = Math.ceil(Math.sqrt(shown)),
    rows = Math.ceil(shown / cols);
  const g = 3;
  const nm = [from, to].map(([name, v]) => `"${name}${SP}"${v}`);
  const lw = nm.map((s) => tw(s, 13) + 4);
  let s = Math.min(112 / Math.sqrt(n), (112 - g * (rows - 1)) / rows);
  const block = (): number => cols * s + g * (cols - 1);
  const width = (): number => Math.max(block(), lw[0]) + 44 + Math.max(s * Math.sqrt(n), lw[1]);
  while (width() > PX) s *= 0.97;
  const S = s * Math.sqrt(n),
    H = Math.max(S, rows * s + g * (rows - 1)),
    y0 = 24;
  const left = (PX - width()) / 2;
  const cx = left + Math.max(block(), lw[0]) / 2,
    x0 = cx - block() / 2,
    X = left + Math.max(block(), lw[0]) + 44 + Math.max(S, lw[1]) / 2;
  const els: (El | null)[] = [];
  const one = (id: string, x: number, y: number, o: number): El =>
    kind === 's' ? poly(id, box(x, y, s, s), { pen: 'b', fill: 0.26, w: 1.6, o }) : circ(id, [x + s / 2, y + s / 2], s / 2, { pen: 'b', fill: 0.26, w: 1.6, o });
  for (let i = 0; i < shown; i++) {
    if (!st && i) break;
    const r = Math.floor(i / cols),
      c = i % cols;
    els.push(one(`m${i}`, x0 + c * (s + g), y0 + r * (s + g), 1));
  }
  /* 円の長さは「直径」のこともあるので、線をひいて、どこの長さかを見せる */
  const line = (id: string, name: string, c: number, w: number, pen: Pen): El | null => (kind === 's' ? null : seg(id, [name === '半径' ? c : c - w / 2, y0 + w / 2], [c + w / 2, y0 + w / 2], { pen, w: 2 }));
  els.push(line('l0', from[0], x0 + s / 2, s, 'b'));
  /* もとの長さは、1つめの真下に。まん中に書くと、ならんだぜんぶの長さに見えてしまう */
  els.push(txt('n0', [Math.max(x0 + s / 2, left + lw[0] / 2), y0], nm[0], { pen: 'b', dy: 13, size: 13 }));
  if (st) els.push(txt('x', [cx, y0 + rows * s + g * (rows - 1)], `"面積${SP}"${n}"つぶん"`, { pen: 'b', dy: -12, size: 13 }));
  els.push(seg('go', [left + Math.max(block(), lw[0]) + 9, y0 + H * 0.45], [left + Math.max(block(), lw[0]) + 35, y0 + H * 0.45], { ends: '>', w: 2, pen: 'g' }));
  els.push(kind === 's' ? poly('G', box(X - S / 2, y0, S, S), { pen: 'a', w: 2.8, fill: st === 2 ? 0.3 : 0 }) : circ('G', [X, y0 + S / 2], S / 2, { pen: 'a', w: 2.8, fill: st === 2 ? 0.3 : 0 }));
  els.push(line('l1', to[0], X, S, 'a'));
  els.push(txt('n1', [X, y0], nm[1], { pen: 'a', dy: 13, size: 13, bold: true }));
  const what = kind === 's' ? '正方形' : '円';
  return sheet(y0 + H, els, `${from[0]} ${say(from[1])} の${what}の、${n}つぶんの面積をもつ${what}。その${to[0]}は ${say(to[1])}`, [28, 20, 10, 20]);
}

/* ==== 長方形 ==== */

/** たて・よこの長さがわかる長方形。st：0 そのまま、1 面積をぬる、2 まわりをのばして1本の線にする */
export function rectFig(o: { h: number; w: number; H: string; W: string; mode: 'area' | 'round'; st: 0 | 1 | 2; mid?: string }): Scene {
  /* 辺の文字（√5+√2 など）が、左右にはみ出さないだけのよこ幅にする */
  const u = Math.min(120 / o.h, Math.min(176, PX - 2 * (tw(o.H, 16) + 12)) / o.w),
    h = Math.max(o.h * u, 16),
    w = Math.max(o.w * u, 16),
    x0 = (PX - w) / 2,
    /* 面積を下に書くとき、分数は背が高いので、すきまを広くとる */
    y0 = o.mode === 'area' && /\[/.test(`${o.W}${o.mid ?? ''}`) ? 58 : 40;
  const els: (El | null)[] = [];
  if (o.mode === 'round' && o.st === 2) {
    /* まわりを、たて・よこ・たて・よこの順に、まっすぐのばす */
    const k = 280 / (2 * (o.h + o.w));
    let x = (PX - 280) / 2;
    const y = 52;
    ([
      ['L', o.h, 'b', o.H],
      ['B', o.w, 'a', o.W],
      ['R', o.h, 'b', o.H],
      ['T', o.w, 'a', o.W],
    ] as const).forEach(([id, l, pen, v]) => {
      els.push(seg(id, [x, y], [x + l * k, y], { pen, w: 6 }));
      if (tw(v, 14) + 4 < l * k) els.push(txt(`t${id}`, [x + (l * k) / 2, y], v, { pen, dy: 18, size: 14 }));
      x += l * k;
    });
    if (o.mid) els.push(txt('mid', [PX / 2, y], o.mid, { pen: 'k', dy: -20, size: 17, bold: true }));
    return sheet(96, els, `長方形のまわりを、1本の線にのばした図。長さは ${say(o.mid ?? '')}`, [6, 20, 6, 20]);
  }
  if (o.mode === 'area') els.push(poly('F', box(x0, y0, w, h), { pen: 'd', fill: o.st ? 0.24 : 0.06, line: false, enter: 'fade' }));
  els.push(seg('L', [x0, y0 + h], [x0, y0], { pen: 'b', w: 3 }), seg('B', [x0, y0], [x0 + w, y0], { pen: 'a', w: 3 }), seg('R', [x0 + w, y0], [x0 + w, y0 + h], { pen: 'b', w: 3 }), seg('T', [x0 + w, y0 + h], [x0, y0 + h], { pen: 'a', w: 3 }));
  els.push(txt('tL', [x0, y0 + h / 2], o.H, { pen: 'b', dx: -10, anchor: 'r', size: 16 }), txt('tB', [x0 + w / 2, y0], o.W, { pen: 'a', dy: o.W.includes('[') ? 24 : 17, size: 16 }));
  if (o.mode === 'round') els.push(txt('tR', [x0 + w, y0 + h / 2], o.H, { pen: 'b', dx: 10, anchor: 'l', size: 16 }), txt('tT', [x0 + w / 2, y0 + h], o.W, { pen: 'a', dy: -15, size: 16 }));
  if (o.mid && tw(o.mid, 16) < w - 6 && h > 26) els.push(txt('mid', [x0 + w / 2, y0 + h / 2], o.mid, { pen: 'd', size: 16, bold: true }));
  else if (o.mid) els.push(txt('mid', [x0 + w / 2, 0], `"面積${SP}"${o.mid}`, { pen: 'd', dy: o.mid.includes('[') ? -10 : -6, size: 15, bold: true }));
  return sheet(y0 + h, els, `たて ${say(o.H)}、よこ ${say(o.W)} の長方形`, [o.mode === 'round' ? 30 : 12, 20, 10, 20]);
}

/* ==== 丸太と角材 ==== */

/** 丸太の切り口（円）と、中にぴったり入る正方形。turn は、正方形をまわした角度（0 辺がたてよこ、45 対角線がたてよこ）。
 *  frame は、対角線を1辺とする大きい正方形の見え方（0〜1）。中の正方形は、その半分 */
export function cutFig(o: { d: string; half?: string; dot?: boolean; side?: string; area?: string; turn: number; frame: number; circle: boolean }): Scene {
  const R = 66,
    c: P2 = [PX / 2, R + 24];
  const at = (deg: number, r: number = R): P2 => [c[0] + r * Math.cos((deg * Math.PI) / 180), c[1] + r * Math.sin((deg * Math.PI) / 180)];
  const v = [45, 135, 225, 315].map((a) => at(a + o.turn));
  const els: (El | null)[] = [];
  if (o.circle) els.push(circ('log', c, R, { pen: 'g', w: 2.4, fill: 0.1, o: 1 - 0.55 * o.frame }));
  els.push(poly('fr', box(c[0] - R, c[1] - R, 2 * R, 2 * R), { pen: 'b', w: 2, dash: true, enter: 'fade', o: Math.max(o.frame, 0.01) }));
  els.push(poly('sq', v, { pen: 'a', w: 3, fill: 0.2 }));
  /* 半径しか分かっていないときは、中心から角までの線だけ。次の手で、反対の角までのびて、対角線になる */
  els.push(seg('dg', o.half ? c : v[1], v[3], { pen: 'b', w: 2.4 }));
  /* もう1本の対角線。青い正方形の中の三角形4つと、外の三角形4つが、同じ大きさだと分かる */
  els.push(seg('dh', v[0], v[2], { pen: 'a', w: 1.3, dash: true, enter: 'fade', o: Math.max(o.frame, 0.01) }));
  /* 対角線の長さは、まん中のすぐ上に。大きい正方形が出ているときは、そのたてとよこにも書く */
  els.push(txt('d', o.half ? [c[0] + 28, c[1] - 9] : at(45 + o.turn, 19), o.half ?? o.d, { pen: 'b', size: 15, box: true }));
  if (o.half || o.dot) els.push(dotp('o', c, { pen: 'b', r: 3.4 }));
  if (o.frame > 0.02) {
    els.push(txt('d1', [c[0], c[1] - R], o.d, { pen: 'b', dy: 14, size: 15, o: o.frame }));
    els.push(txt('d2', [c[0] - R, c[1]], o.d, { pen: 'b', dx: -9, anchor: 'r', size: 15, o: o.frame }));
  }
  if (o.side) {
    /* 1辺の文字は右がわの外に。まわすと、大きい正方形の右上の、三角のすきまへ動く */
    const k = o.turn / 45,
      p0: P2 = [c[0] + R + 30, c[1]],
      p1: P2 = [c[0] + R * 0.7, c[1] + R * 0.7];
    els.push(txt('s', [p0[0] + (p1[0] - p0[0]) * k, p0[1] + (p1[1] - p0[1]) * k], o.side, { pen: 'a', size: 17, bold: true, ...(o.turn ? { box: true } : { dx: -8, anchor: 'l' }) }));
    if (!o.turn) els.push(seg('sm', [c[0] + R + 18, c[1]], [c[0] + R * Math.SQRT1_2 + 5, c[1]], { pen: 'a', w: 1.3, ends: '>', enter: 'fade' }));
  }
  if (o.area) els.push(txt('ar', at(225 + o.turn, 24), o.area, { pen: 'a', size: 15, box: true }));
  return sheet(
    2 * R + 26,
    els,
    `${o.circle ? '丸太の切り口の円と、中にぴったり入る正方形' : '正方形と、その対角線'}。${o.half ? `円の半径は ${say(o.half)}` : `対角線は ${say(o.d)}`}${o.side ? `、1辺は ${say(o.side)}` : ''}${o.frame > 0.5 ? '。対角線を1辺とする大きい正方形の、半分の広さ' : ''}`,
    [8, 20, 8, 20],
  );
}

/* ==== 紙 ==== */

/** 紙1まい。短い辺を1辺とする正方形の対角線が、長い辺と同じ長さ。deg は対角線をたおした角度（45 もとの向き、90 長い辺に重なる） */
export function paperFig(o: { short: string; long: string; deg: number | null }): Scene {
  const w = 96,
    L = w * Math.SQRT2,
    x0 = 92,
    /* 短い辺の長さが分数になる問題（長い辺から求めるとき）は、下を広くあけておく */
    y0 = o.long.includes('√') || o.long === 'x' ? 26 : 44;
  const els: (El | null)[] = [poly('sheet', box(x0, y0, w, L), { pen: 'k', w: 2.4, fill: 0.04 })];
  if (o.deg !== null) {
    els.push(poly('sq', box(x0, y0, w, w), { pen: 'b', w: 1.6, fill: 0.16, dash: true, enter: 'fade' }));
    const p = (a: number): P2 => [x0 + L * Math.cos((a * Math.PI) / 180), y0 + L * Math.sin((a * Math.PI) / 180)];
    if (o.deg > 45.5) els.push(arc('sw', [x0, y0], L, 45, o.deg, { pen: 'g', w: 1.4, dash: true, enter: 'none' }));
    els.push(seg('dg', [x0, y0], p(o.deg), { pen: 'a', w: 3.4 }));
  }
  els.push(txt('S', [x0 + w / 2, y0], o.short, { pen: 'b', dy: o.short.includes('[') ? 24 : 15, size: 16 }));
  els.push(txt('G', [x0, y0 + L / 2], o.long, { pen: 'a', dx: -11, anchor: 'r', size: 17, bold: true }));
  els.push(txt('r1', [x0 + w + 18, y0 + L - 20], '"短い辺：長い辺"', { anchor: 'l', size: 12 }));
  els.push(txt('r2', [x0 + w + 38, y0 + L - 42], '#b{1}:#a{√2}', { anchor: 'l', size: 17 }));
  return sheet(y0 + L, els, `長方形の紙。短い辺が ${say(o.short)}、長い辺が ${say(o.long)}。短い辺と長い辺の比は 1：√2${o.deg !== null ? '。短い辺を1辺とする正方形の対角線が、長い辺と同じ長さ' : ''}`, [10, 20, 12, 20]);
}
/** 1辺が1の正方形2つを、対角線で切ってならべかえると、面積2の正方形になる（対角線＝√2）。t：0 → 1 で動く。
 *  三角形は、形を変えずに、45°まわりながら動く */
export function halfFig(t: number, label: boolean): Scene {
  const u = 62,
    y0 = 40,
    xs = [22, 22 + u + 12],
    C: P2 = [228, 71],
    h = u * Math.SQRT1_2;
  const els: (El | null)[] = [];
  xs.forEach((x, i) => els.push(poly(`g${i}`, box(x, y0, u, u), { pen: 'g', w: 1.2, dash: true, o: 0.7 })));
  /* [直角の頂点, 1つめの正方形か 2つめか, はじめの向き（直角の頂点から、斜辺のまん中へ）] */
  const T: [P2, 0 | 1, number][] = [
    [[xs[0], y0 + u], 0, -45],
    [[xs[0] + u, y0], 0, 135],
    [[xs[1], y0 + u], 1, -45],
    [[xs[1] + u, y0], 1, 135],
  ];
  T.forEach(([p, k, a0], i) => {
    const a = a0 + (k ? 45 : -45) * t,
      q: P2 = [p[0] + (C[0] - p[0]) * t, p[1] + (C[1] - p[1]) * t];
    const far = (d: number): P2 => [q[0] + u * Math.cos(((a + d) * Math.PI) / 180), q[1] + u * Math.sin(((a + d) * Math.PI) / 180)];
    els.push(poly(`k${i}`, [q, far(-45), far(45)], { pen: k ? 'b' : 'a', fill: 0.26, w: 1.8 }));
  });
  els.push(txt('u1', [xs[0] + u / 2, y0], '1', { dy: 14, size: 14 }), txt('u2', [xs[1] + u / 2, y0], '1', { dy: 14, size: 14 }));
  if (label) els.push(txt('r', [C[0], C[1] - h], '√2', { pen: 'a', dy: 15, size: 17, bold: true }), txt('rr', [C[0], C[1] + h], `"面積${SP}"2`, { dy: -12, size: 13 }));
  return sheet(126, els, `1辺が1の正方形2つを、対角線で切って、4つの三角形にする。ならべかえると、面積2の正方形になる。その1辺は、もとの正方形の対角線で、長さは √2`, [20, 20, 6, 20]);
}

/* ==== 地震のエネルギー ==== */

/** マグニチュードが1ずつ大きくなると、エネルギーが同じ倍率でふえていく図。
 *  hops は1つ分の倍率の記法、pair は2つ分（いつも 1000倍）、all は、はじめから終わりまで */
export function quakeFig(o: { from: number; n: number; dec: number; hop: string; all?: string; on: number }): Scene {
  const L = 14,
    W = PX - 28,
    u = W / o.n,
    y = 88;
  const at = (i: number): number => L + u * i;
  const els: (El | null)[] = [seg('ax', [0, y], [PX, y], { w: 2, ends: '>', pen: 'g' })];
  for (let i = 0; i <= o.n; i++) {
    els.push(seg(`k${i}`, [at(i), y - 6], [at(i), y + 6], { w: 2 }));
    els.push(txt(`m${i}`, [at(i), y], `M${(o.from + i).toFixed(o.dec)}`.replace('M', '"M"'), { dy: 19, size: 14, ...(i === 0 || i === o.on ? { bold: true } : { o: 0.7 }) }));
  }
  /* 上の山：1つ分の倍率 */
  const arch = (id: string, a: number, b: number, h: number, up: 1 | -1): El =>
    poly(
      id,
      Array.from({ length: 13 }, (_, i) => {
        const t = i / 12;
        /* 下の山は、マグニチュードの数字の下から */
        return [a + (b - a) * t, y + up * ((up > 0 ? 11 : 32) + h * 4 * t * (1 - t))] as P2;
      }),
      { open: true, pen: up > 0 ? 'b' : 'a', w: 2.2 },
    );
  for (let i = 0; o.hop && i < o.n; i++) {
    const on = i < o.on;
    els.push({ ...arch(`h${i}`, at(i) + 4, at(i + 1) - 4, 26, 1), ...(on ? {} : { o: 0.35 }) } as El);
    els.push(txt(`t${i}`, [at(i) + u / 2, y + 37], `×${o.hop}`, { pen: 'b', dy: -13, size: o.hop.length > 4 ? 14 : 17, bold: true, ...(on ? {} : { o: 0.45 }) }));
  }
  /* はじめから終わりまでの倍率は、上に大きな山で */
  if (o.all) {
    els.push({ ...arch('ha', at(0) + 4, at(o.on) - 4, 26, 1), enter: 'fade' } as El);
    els.push(txt('ta', [at(o.on / 2), y + 37], `×${o.all}`, { pen: 'b', dy: -13, size: 17, bold: true }));
  }
  /* 下の山：2つ分で 1000倍 */
  for (let i = 0; i + 2 <= o.n; i += 2) {
    els.push(arch(`p${i}`, at(i) + 4, at(i + 2) - 4, 24, -1));
    els.push(txt(`q${i}`, [at(i + 1), y - 56], '×1000', { pen: 'a', dy: 13, size: 16, bold: true }));
  }
  return sheet(144, els, `${o.hop ? `マグニチュードが 1 大きくなるごとに、エネルギーが ${say(o.hop)} 倍になる図。` : ''}マグニチュードが 2 大きくなると 1000 倍${o.all ? `、${o.on} 大きくなると ${o.all} 倍` : ''}`, [10, 20, 4, 20]);
}

/* ==== 式の値の帯 ==== */

export interface Piece {
  /** 部品の id */
  id: string;
  /** 本当の長さ */
  v: number;
  t: string;
  pen: Pen;
  /** 切りとられた所（点線で、うすく） */
  cut?: boolean;
}
export interface BarRow {
  id: string;
  name: string;
  parts: readonly Piece[];
  /** 帯の右に書く値 */
  note?: string;
}
/** 長さの帯を、たてにならべる。帯の長さは、数の大きさのとおり */
export function barsFig(rows: readonly BarRow[], o: { max: number; alt: string; square?: { side: string; area: string } }): Scene {
  const nameW = Math.max(...rows.map((r) => tw(r.name, 16))) + 12,
    /* 右に値を書く行があるなら、そのぶんをあける */
    room = (r: BarRow): number => PX - nameW - (r.note ? tw(r.note, 15) + 10 : 4),
    u = Math.min((PX - nameW - 4) / o.max, ...rows.map((r) => room(r) / r.parts.reduce((s, p) => s + p.v, 0))),
    rh = 46;
  const H = rows.length * rh - 14;
  const els: (El | null)[] = [];
  rows.forEach((r, i) => {
    const y = H - i * rh - 30;
    els.push(txt(`${r.id}n`, [nameW - 8, y + 15], r.name, { anchor: 'r', size: 16 }));
    let x = nameW;
    for (const p of r.parts) {
      const w = p.v * u;
      els.push(poly(p.id, box(x, y, w, 30), { pen: p.pen, fill: p.cut ? 0.03 : 0.24, w: p.cut ? 1.4 : 2, dash: !!p.cut, enter: 'fade' }));
      const size = tw(p.t, 15) + 4 < w ? 15 : tw(p.t, 12) + 2 < w ? 12 : 0;
      if (size) els.push(txt(`${p.id}t`, [x + w / 2, y + 15], p.t, { pen: p.pen, size, ...(p.cut ? { o: 0.6 } : {}) }));
      x += w;
    }
    if (r.note) els.push(txt(`${r.id}v`, [x + 6, y + 15], r.note, { anchor: 'l', size: 15, bold: true }));
  });
  return sheet(H, els, o.alt, [12, 20, 12, 20]);
}

/* ==== 方程式の長方形 ==== */

/** たて a、よこ x の長方形（面積 a x）で、方程式を見せる。
 *    s が無い　：面積 B。a x = B
 *    in　　　　：はしの s を切りとると、残りが B。a x − s = B
 *    join　　　：切りとっていた s をもどす。a x = B + s
 *    out　　　 ：となりに s をつけると、全部で B。a x + s = B
 *    gone　　　：つけていた s を取りのぞく。a x = B − s（B に、その式を書く）
 *  X には、よこの長さの、いまの式を書く。文字が y なら、X に y を渡す */
export function areaEqFig(o: { a: number; x: number; A: string; X: string; B: string; s?: { v: number; t: string; how: 'in' | 'join' | 'out' | 'gone' }; ax?: string; hot?: boolean }): Scene {
  const s = o.s,
    side = s ? s.v / o.a : 0,
    outer = !!s && (s.how === 'out' || s.how === 'gone');
  const full = o.x + (outer ? side : 0);
  const left = Math.max(30, tw(o.A, 17) + 18),
    tall = o.X.includes('[');
  const u = Math.min(100 / o.a, (PX - left - (s ? Math.max(34, tw(s.t, 15) + 4) : 34)) / full, 200 / full),
    h = Math.max(o.a * u, 34),
    w = Math.max(o.x * u, 26),
    sw = side * u,
    all = w + (outer ? sw : 0),
    x0 = Math.min(Math.max(left, (PX - all) / 2), Math.max(left, PX - all - (s ? tw(s.t, 15) : 0))),
    y0 = tall ? 50 : 36;
  const mainW = s && !outer ? w - sw : w;
  /* 係数が 1（A が空）のときは、面積ではなく、長さの帯として見せる */
  const bar = !o.A;
  const main = s?.how === 'out' ? (bar ? '' : (o.ax ?? '')) : o.B,
    full2 = s?.how === 'out' || bar ? main : `"面積${SP}"${main}`;
  /* 面積の文字の置き場所。長方形の中 → 右のあいている所 → 上、の順に、入る所をさがす。
   * せまくて入らないときは、まず「面積」を省く。「全部で」の矢印が上にあるときは、上には書かない */
  const inn = ([[full2, 15], [main, 15], [main, 12.5]] as const).find(([v, z]) => tw(v, z) < mainW - 8),
    side2 = !inn && !s && x0 + w + 10 + tw(full2, 15) <= PX + 12,
    above = !inn && !side2 && s?.how !== 'out';
  const H = y0 + h + (s?.how === 'out' ? 30 : above ? 24 : 0);
  /** 上に書くときの、まん中の位置（左右のはしから、はみ出さないように） */
  const half2 = tw(full2, 15) / 2,
    ux = Math.min(Math.max(x0 + mainW / 2, half2 - 8), PX + 8 - half2);
  const els: (El | null | false)[] = [
    poly('F', box(x0, y0, w, h), { pen: 'd', fill: 0.16, w: 2, ...(o.hot ? { hot: true } : {}) }),
    !!s && poly('S', box(outer ? x0 + w : x0 + w - sw, y0, sw, h), { pen: s.how === 'in' || s.how === 'gone' ? 'g' : 'c', fill: s.how === 'in' || s.how === 'gone' ? 0.06 : 0.22, w: 1.8, dash: s.how === 'in' || s.how === 'gone', enter: 'fade' }),
    !bar && seg('hh', [x0, y0], [x0, y0 + h], { pen: 'b', w: 3.4 }),
    seg('ww', [x0, y0], [x0 + w, y0], { pen: 'a', w: 3.4 }),
    !bar && txt('A', [x0, y0 + h / 2], o.A, { pen: 'b', dx: -10, anchor: 'r', size: 17 }),
    !main ? null : inn ? txt('B', [x0 + mainW / 2, y0 + h / 2], inn[0], { pen: 'd', size: inn[1] }) : side2 ? txt('B', [x0 + w, y0 + h / 2], full2, { pen: 'd', size: 15, dx: 10, anchor: 'l' }) : above && txt('B', [ux, y0 + h], full2, { pen: 'd', size: 15, dy: -13 }),
    txt('X', [x0 + w / 2, y0], o.X, { pen: 'a', dy: tall ? 25 : 18, size: 17, bold: true }),
  ];
  if (s) {
    const cx = outer ? x0 + w + sw / 2 : x0 + w - sw / 2,
      fit = tw(s.t, 15) + 2 < sw;
    /* せまくて中に入らないときは、右の外に書く（s は、いつも右のはしにある） */
    els.push(txt('St', [fit ? cx : x0 + all, y0 + h / 2], s.t, { pen: s.how === 'in' || s.how === 'gone' ? 'g' : 'c', size: 15, ...(fit ? {} : { dx: 8, anchor: 'l' }) }));
    if (s.how === 'out') {
      els.push(seg('T', [x0, y0 + h + 9], [x0 + all, y0 + h + 9], { pen: 'k', w: 1.4, ends: '<>' }));
      els.push(txt('Tt', [x0 + all / 2, y0 + h + 9], `"全部で${SP}"${o.B}`, { pen: 'k', dy: -12, size: 14 }));
    }
  }
  const what = bar ? '長さ' : '面積';
  const note = !s ? `${what}は ${say(o.B)}` : s.how === 'in' ? `はしの ${say(s.t)} を切りとると、残りの${what}が ${say(o.B)}` : s.how === 'join' ? `${what}は ${say(o.B)} と ${say(s.t)} を合わせた分` : s.how === 'out' ? `となりに${what} ${say(s.t)} をつけると、全部で ${say(o.B)}` : `となりの ${say(s.t)} を取りのぞいた残りの${what}は ${say(o.B)}`;
  return sheet(H, els, `${bar ? `長さ ${say(o.X)} の帯` : `たて ${say(o.A)}、よこ ${say(o.X)} の長方形`}。${note}`, [14, 20, 10, 20]);
}

/* ==== 連立方程式：2本の直線の交点 ==== */

/** ax＋by＝c の直線2本と、その交点。交点の x と y が、連立方程式の答え。
 *  st 0：交点は「？」／ 1：x の値が分かった（交点から x 軸へ点線）／ 2：y の値も分かった */
export function crossFig(o: { rows: readonly (readonly [a: number, b: number, c: number])[]; at: P2; x: string; y: string; st: 0 | 1 | 2; first: 'x' | 'y' }): Scene {
  const P = o.at;
  /* 軸と交わる点が近くにあれば、それも入る広さにする（直線のかたむきが分かりやすい） */
  const near = o.rows.flatMap(([a, b, c]): P2[] => [
    [c / a, 0],
    [0, c / b],
  ]).filter(([x, y]) => Math.abs(x) <= Math.max(5, Math.abs(P[0]) * 1.6) && Math.abs(y) <= Math.max(5, Math.abs(P[1]) * 1.6));
  const g = planeFor([P, ...near], { least: 7, h: 216, cx: 11, cy: 8 });
  const L = o.rows.map(([a, b, c]): [number, number] => [-a / b, c / b]);
  const els: El[] = L.flatMap(([a, b], i) => g.line(`l${i}`, a, b, { pen: LINE[i] }));
  L.forEach((l, i) => {
    const q = tagSpot(g, l, L[1 - i], P);
    if (q) els.push(g.tag(`n${i}`, q, i ? '"②"' : '"①"', { pen: LINE[i], size: 15 }));
  });
  const know = o.st === 2 ? 'xy' : o.st === 1 ? o.first : '';
  els.push(...g.guide('g', P, { ...(know.includes('x') ? { x: o.x, px: 'a' as const } : {}), ...(know.includes('y') ? { y: o.y, py: 'c' as const } : {}) }));
  const [dx, dy] = askSpot(g, L, P);
  els.push(...g.pt('P', P, o.st === 2 ? '' : '"？"', { pen: 'e', r: 5, hollow: o.st < 2, hot: o.st === 2, size: 18, dx, dy, anchor: 'c', box: false }));
  const s = g.scene(els, `2本の直線①と②。交わる点の x と y が、連立方程式の答え${o.st === 2 ? `。x は ${say(o.x)}、y は ${say(o.y)}` : o.st === 1 ? `。${o.first} は ${say(o.first === 'x' ? o.x : o.y)}` : ''}`);
  /* 直線にかくれて読みにくい目もりの数字は、書かない */
  const [kx, ky] = perUnit(g);
  const hit = (x: number, y: number): boolean => L.some(([a, b]) => (Math.abs(a * x + b - y) * ky) / Math.hypot(1, (a * ky) / kx) < 8);
  s.els = s.els.filter((e) => !(e.k === 'txt' && /^ax[xy]-?[0-9.]+$/.test(e.id) && (e.id[2] === 'x' ? hit(e.p[0], e.p[1] - 12 / ky) : hit(e.p[0] - 10 / kx, e.p[1]))));
  return s;
}
const LINE: readonly Pen[] = ['d', 'b'];
/** 図の1目もりが、だいたい何 px か */
const perUnit = (g: Plane): [number, number] => [260 / (g.x1 - g.x0), 180 / (g.y1 - g.y0)];
/** 交点の「？」を置く向き。2本の線と、軸へ下ろす点線から、いちばんはなれた向きをえらぶ */
function askSpot(g: Plane, L: readonly [number, number][], P: P2): P2 {
  const [kx, ky] = perUnit(g),
    R = 18;
  /* 線の向き（px）と、点線の向き */
  const dirs = [...L.flatMap(([a]) => [[kx, a * ky], [-kx, -a * ky]]), [0, P[1] > 0 ? -1 : 1], [P[0] > 0 ? -1 : 1, 0]].map(([x, y]) => Math.atan2(y, x));
  let best = Math.PI / 2,
    top = -1;
  for (let i = 0; i < 24; i++) {
    const t = (Math.PI * i) / 12;
    const gap = Math.min(...dirs.map((d) => Math.abs(Math.atan2(Math.sin(t - d), Math.cos(t - d)))));
    if (gap > top + 1e-9) [best, top] = [t, gap];
  }
  return [Math.cos(best) * R, -Math.sin(best) * R];
}
/** 直線の名前（①・②）を置く場所。交点・もう1本の線・軸・わくから、いちばんはなれた所をえらぶ */
function tagSpot(g: Plane, [a, b]: [number, number], [a2, b2]: [number, number], P: P2): P2 | null {
  const [kx, ky] = perUnit(g);
  let best: P2 | null = null,
    top = 0;
  for (let i = 1; i < 60; i++) {
    const x = g.x0 + ((g.x1 - g.x0) * i) / 60,
      y = a * x + b;
    if (y <= g.y0 || y >= g.y1) continue;
    const far = Math.min(
      Math.hypot((x - P[0]) * kx, (y - P[1]) * ky) * 0.8,
      (Math.abs(a2 * x + b2 - y) * ky) / Math.hypot(1, (a2 * ky) / kx),
      Math.abs(x) * kx,
      Math.abs(y) * ky,
      Math.min(x - g.x0, g.x1 - x) * kx * 1.3,
      Math.min(y - g.y0, g.y1 - y) * ky * 1.3,
    );
    if (far > top) [best, top] = [[x, y], far];
  }
  return best;
}
