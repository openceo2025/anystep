/* 「なぜ？」と「まとめ」で使う、説明の図。画面には依存しない。
 *
 * どの図も、長さや面積で「式の大きさ」を見せる。x の長さは決まっていないので、長くしたり短くしたりして、
 * それでも同じ長さになる（ならない）ことを、目で確かめられるようにする。
 * 数が大きい・負の数があるなど、図にできないときは null を返す（そのときは、式と文だけの説明にする）。 */
import { PW, at, boxAt, paper } from '../../figure/chart.ts';
import { dotp, seg, txt, type El, type Pen, type Scene } from '../../figure/scene.ts';
import { mWidth, mx } from '../../math/m.ts';
import { SIZES, board, toScene, type Tl } from './tiles.ts';

type Els = (El | null)[];
const cap = (v: string, y: number, pen: Pen = 'g'): El => txt('cap', at(PW / 2, y), v, { size: 13, pen, enter: 'fade' });
const wOf = (v: string, size: number): number => mWidth(mx(v)) * size;
const int = (n: number): boolean => Number.isInteger(n);

/* ---- 同じ文字の項を、長さで見る ---- */

/** x の帯を n 本ならべる。hollow から先は、点線（とり去った分） */
function strips(id: string, n: number, x: number, y: number, w: number, l: string, o: { hollow?: number; pen?: Pen; h?: number } = {}): El[] {
  const h = o.h ?? 24,
    pen = o.pen ?? 'a';
  return Array.from({ length: n }, (_, i): El[] => {
    const gone = o.hollow !== undefined && i >= o.hollow;
    return [boxAt(`${id}${i}`, x + i * w, y, w, h, { pen: gone ? 'e' : pen, fill: gone ? 0.03 : 0.42, w: 1.7, ...(gone ? { dash: true } : {}) }), ...(w >= 16 ? [txt(`${id}${i}t`, at(x + (i + 0.5) * w, y + h / 2), l, { size: Math.min(15, w * 0.62), pen: gone ? 'e' : pen })] : [])];
  }).flat();
}
/** 2x＋3x＝5x、5x−2x＝3x を、帯の本数で */
export function likeBars(p: number, q: number, l: string): Scene[] | null {
  const b = Math.abs(q),
    s = p + q;
  if (!int(p) || !int(q) || p < 1 || !q || s < 0) return null;
  const n = q > 0 ? s : p;
  if (n > 12) return null;
  const W = Math.min(44, (PW - 62) / n),
    x0 = 6;
  const c = (k: number): string => `${k === 1 ? '' : k}${l}`;
  if (q > 0) {
    const second = (y: number, x: number, w: number): El[] => strips('b', q, x, y, w, l);
    return [
      paper([...strips('a', p, x0, 8, W, l), txt('at', at(x0 + p * W + 8, 20), c(p), { size: 17, anchor: 'l', pen: 'a' }), ...second(46, x0, W), txt('bt', at(x0 + q * W + 8, 58), c(q), { size: 17, anchor: 'l', pen: 'a' }), cap(`"${l} の帯が、${p}本と ${q}本"`, 92)], 104, `${l} の帯が ${p} 本と ${q} 本`),
      paper([...strips('a', p, x0, 26, W, l), ...second(26, x0 + p * W, W), txt('bt', at(x0 + s * W + 8, 38), c(s), { size: 19, anchor: 'l', pen: 'a', bold: true }), cap(`"あわせて、${l} の帯が ${s}本"`, 92)], 104, `つなぐと ${l} の帯が ${s} 本`),
      paper([...strips('a', p, x0, 26, W * 0.55, l), ...second(26, x0 + p * W * 0.55, W * 0.55), txt('bt', at(x0 + s * W * 0.55 + 8, 38), c(s), { size: 19, anchor: 'l', pen: 'a', bold: true }), cap(`"${l} が短くなっても、${s}本のまま"`, 92)], 104, `${l} の長さが変わっても ${s} 本`),
    ];
  }
  return [
    paper([...strips('a', p, x0, 26, W, l), txt('at', at(x0 + p * W + 8, 38), c(p), { size: 18, anchor: 'l', pen: 'a' }), cap(`"${l} の帯が ${p}本"`, 78)], 90, `${l} の帯が ${p} 本`),
    paper([...strips('a', p, x0, 26, W, l, { hollow: p - b }), txt('at', at(x0 + p * W + 8, 38), `-${c(b)}`, { size: 18, anchor: 'l', pen: 'e' }), cap(`"そこから ${b}本をとる"`, 78, 'e')], 90, `${b} 本をとる`),
    s === 0
      ? paper([txt('at', at(PW / 2, 38), '0', { size: 24, bold: true }), cap(`"1本も残らない"`, 78)], 90, '1本も残らない')
      : paper([...strips('a', s, x0, 26, W, l), txt('at', at(x0 + s * W + 8, 38), c(s), { size: 19, anchor: 'l', pen: 'a', bold: true }), cap(`"残りは ${s}本"`, 78)], 90, `残りは ${s} 本`),
  ];
}
/** 3x＋5 と 8x（5x−1 と 4x）の長さくらべ。x の長さで、変わってしまう。b が負のときは、とり去る分を点線で見せる */
export function unlikeScene(a: number, b: number, l: string, xv: number, xmax: number): Scene {
  const X = Math.max(xmax, 2),
    u = (PW - 74) / Math.max((a + b) * X, a * X + Math.max(b, 0));
  const w = xv * u,
    y1 = 34,
    y2 = 84,
    x0 = 6;
  const wide = a * w + b * u,
    all = (a + b) * w;
  const k = (n: number): string => `${n === 1 ? '' : n}${l}`;
  /* 5x−1：x の帯を、1 だけ手前で切る。切った分は、赤い点線のますにする */
  const cut = Array.from({ length: a }, (_, i): El[] => {
    const from = i * w,
      to = Math.min(from + w, wide);
    return to <= from ? [] : [boxAt(`a${i}`, x0 + from, y1, to - from, 24, { pen: 'a', fill: 0.42, w: 1.7 }), ...(to - from >= 16 ? [txt(`a${i}t`, at(x0 + (from + to) / 2, y1 + 12), l, { size: Math.min(15, w * 0.62), pen: 'a' })] : [])];
  }).flat();
  const els: Els = [
    txt('hd', at(x0, 10), `${l}=${xv}`, { size: 15, anchor: 'l', bold: true, enter: 'none' }),
    ...(b > 0 ? strips('a', a, x0, y1, w, l) : cut),
    ...Array.from({ length: Math.abs(b) }, (_, i) => (b > 0 ? boxAt(`u${i}`, x0 + a * w + i * u, y1, u, 24, { pen: 'b', fill: 0.42, w: 1.4 }) : boxAt(`u${i}`, x0 + wide + i * u, y1, u, 24, { pen: 'e', fill: 0.03, w: 1.4, dash: true }))),
    txt('at', at(x0 + Math.max(wide, a * w) + 7, y1 + 12), `${k(a)}${b > 0 ? '+' : '-'}${Math.abs(b)}`, { size: 15, anchor: 'l' }),
    ...strips('c', a + b, x0, y2, w, l),
    /* 点線と重なるときは、点線の右に書く */
    txt('ct', at(x0 + (wide > all && wide - all < 40 ? wide : all) + 7, y2 + 12), k(a + b), { size: 15, anchor: 'l', pen: 'a' }),
    seg('e1', at(x0 + wide, y1 - 4), at(x0 + wide, y2 + 28), { pen: 'e', dash: true, w: 1.6, enter: 'none' }),
  ];
  return paper(els, 118, `${l}=${xv} のとき、${k(a)}${b > 0 ? '+' : '−'}${Math.abs(b)} の長さは ${a * xv + b}、${k(a + b)} の長さは ${(a + b) * xv}`);
}
export function unlikeBars(a: number, b: number, l: string): Scene[] | null {
  if (!int(a) || !int(b) || a < 1 || !b || a + b < 1 || a * 2 + b < 1 || (a + Math.max(b, 0)) * 3 > 42) return null;
  return [unlikeScene(a, b, l, 3, 3), unlikeScene(a, b, l, 2, 3)];
}
/** 種類のちがうタイルは、大きさがべつべつに決まる（x と 1、a と b）。上の図にできない数のときに使う */
export function kindBars(l: string, m: string): Scene[] {
  const pen: Pen = m ? 'c' : 'b',
    n = m || '1',
    x0 = 24;
  const f = (w: number, v: number, c: string): Scene => paper([boxAt('kx', x0, 6, w, 28, { pen: 'a', fill: 0.42, w: 1.8 }), txt('kxt', at(x0 + w / 2, 20), l, { size: 17, pen: 'a' }), boxAt('ky', x0, 46, v, 28, { pen, fill: 0.42, w: 1.8 }), txt('kyt', at(x0 + v / 2, 60), n, { size: 17, pen }), cap(`"${c}"`, 98)], 110, c);
  return m ? [f(120, 76, `${l} と ${m} は、べつの長さ`), f(200, 76, `${l} だけが、長くなることもある`), f(90, 150, `${m} だけが、長くなることもある`)] : [f(120, 28, `${l} のタイルと、1 のタイル`), f(210, 28, `${l} の長さは、いろいろに変わる`), f(70, 28, '1 の長さは、いつも同じ')];
}

/* ---- −( ) は、ひきすぎた分をもどす ---- */

/** □−(2x−3)：2x をひくと 3 だけひきすぎ → 3 をもどす。□−(2x+3)：2x をひいて、さらに 3 もひく */
export function minusBars(big: string, small: string, plus: boolean): Scene[] {
  const x0 = 6,
    W = 300,
    A = 118,
    B = 42,
    y = 34,
    h = 26,
    end = x0 + W;
  const size = (v: string, w: number, max: number = 16): number => Math.min(max, ((w - 6) / wOf(v, 1)) * 1);
  const base = (w: number): El => boxAt('all', x0, y, w, h, { pen: 'g', fill: 0.3, w: 1.6 });
  const inner = plus ? `${big}+${small}` : `${big}-${small}`;
  const brace = (a: number, b: number, v: string, pen: Pen): El[] => [seg('br', at(a, y - 7), at(b, y - 7), { pen, w: 2, enter: 'none', ends: '<>' }), txt('brt', at((a + b) / 2, y - 19), v, { size: 15.5, pen, bold: true })];
  if (!plus)
    return [
      paper([base(W), boxAt('t', end - (A - B), y, A - B, h, { pen: 'd', fill: 0.3, w: 2 }), ...brace(end - (A - B), end, inner, 'd'), cap('"ひきたいのは、この長さ"', 86)], 98, `帯から ${inner} をひきたい`),
      paper([base(W - A), boxAt('t', end - A, y, A, h, { pen: 'e', fill: 0.03, w: 2, dash: true }), txt('tt', at(end - A / 2, y + h / 2), `-${big}`, { size: size(`-${big}`, A), pen: 'e' }), ...brace(end - A, end - A + B, small, 'e'), cap('"まるごとひくと、ひきすぎ！"', 86, 'e')], 98, `${big} をひくと、${small} だけひきすぎる`),
      paper([base(W - A), boxAt('r', end - A, y, B, h, { pen: 'c', fill: 0.42, w: 2 }), txt('rt', at(end - A + B / 2, y + h / 2), `+${small}`, { size: size(`+${small}`, B, 15), pen: 'c', bold: true }), boxAt('t', end - A + B, y, A - B, h, { pen: 'e', fill: 0.03, w: 1.6, dash: true }), cap('"ひきすぎた分を、もどす（＋になる）"', 86, 'c')], 98, `ひきすぎた ${small} を、もどす`),
    ];
  return [
    paper([base(W), boxAt('t', end - (A + B), y, A + B, h, { pen: 'd', fill: 0.3, w: 2 }), ...brace(end - (A + B), end, inner, 'd'), cap('"ひきたいのは、この長さ"', 86)], 98, `帯から ${inner} をひきたい`),
    paper([base(W - A), boxAt('t', end - A, y, A, h, { pen: 'e', fill: 0.03, w: 2, dash: true }), txt('tt', at(end - A / 2, y + h / 2), `-${big}`, { size: size(`-${big}`, A), pen: 'e' }), ...brace(end - A - B, end - A, small, 'e'), cap('"これだけでは、まだひき足りない"', 86, 'e')], 98, `${big} だけでは、まだ ${small} 足りない`),
    paper([base(W - A - B), boxAt('r', end - A - B, y, B, h, { pen: 'e', fill: 0.03, w: 2, dash: true }), txt('rt', at(end - A - B / 2, y + h / 2), `-${small}`, { size: size(`-${small}`, B, 15), pen: 'e' }), boxAt('t', end - A, y, A, h, { pen: 'e', fill: 0.03, w: 2, dash: true }), txt('tt', at(end - A / 2, y + h / 2), `-${big}`, { size: size(`-${big}`, A), pen: 'e' }), cap('"両方とも、ひく"', 86)], 98, `${big} も ${small} も、両方ひく`),
  ];
}

/* ---- 分配法則は、長方形の面積 ---- */

export interface AreaIn {
  /** たての長さ */
  k: string;
  /** よこの2つの部分 */
  a: string;
  b: string;
  /** b をひく（よこが a−b） */
  minus?: boolean;
  /** できあがり */
  ka: string;
  kb: string;
}
/** 高さ k、よこ a±b の長方形。stage 0 ひとつの長方形、1 2つに分ける（ひくときは、大きい長方形を考える）、2 それぞれの面積（ひくときは、切り取る） */
export function areaScene(x: AreaIn, stage: 0 | 1 | 2, d: { wa?: number; wb?: number; h?: number } = {}): Scene {
  const L = 40,
    T = 40,
    H = d.h ?? 74,
    wb = d.wb ?? 84,
    wa = d.wa ?? (x.minus ? 252 : 168);
  const right = x.minus ? L + wa : L + wa + wb,
    cut = x.minus ? L + wa - wb : L + wa;
  const fit = (v: string, w: number, max: number = 16): number => Math.min(max, (w - 6) / wOf(v, 1));
  const dimS = (id: string, a: number, b: number, v: string, pen: Pen, y: number): El[] => [
    seg(`${id}l`, at(a + 1, y), at(b - 1, y), { pen, w: 1.8, ends: '<>', enter: 'none' }),
    txt(`${id}t`, at((a + b) / 2, y - 12), v, { size: Math.max(10, fit(v, b - a, 16)), pen, bold: true }),
  ];
  const els: Els = [txt('k', at(L - 18, T + H / 2), x.k, { size: 19, pen: 'e', bold: true, enter: 'none' }), seg('kl', at(L - 6, T + 1), at(L - 6, T + H - 1), { pen: 'e', w: 1.8, enter: 'none' })];
  if (stage === 0) {
    const w = x.minus ? cut : right;
    els.push(boxAt('A', L, T, w - L, H, { pen: 'd', fill: 0.18, w: 2 }), ...dimS('w', L, w, `${x.a}${x.minus ? '-' : '+'}${x.b}`, 'd', T - 8));
    els.push(txt('At', at((L + w) / 2, T + H / 2), `${x.k}(${x.a}${x.minus ? '-' : '+'}${x.b})`, { size: fit(`${x.k}(${x.a}+${x.b})`, w - L, 19), pen: 'd' }));
  } else {
    const va = stage === 1 ? `${x.k}×${x.a}` : x.ka,
      vb = stage === 1 ? `${x.k}×${x.b}` : x.kb;
    if (!x.minus) {
      els.push(boxAt('A', L, T, wa, H, { pen: 'a', fill: 0.3, w: 2 }), boxAt('B', cut, T, wb, H, { pen: 'b', fill: 0.3, w: 2 }), ...dimS('w', L, cut, x.a, 'a', T - 8), ...dimS('v', cut, right, x.b, 'b', T - 8));
      els.push(txt('At', at(L + wa / 2, T + H / 2), va, { size: fit(va, wa, 20), pen: 'a', bold: stage === 2 }), txt('Bt', at(cut + wb / 2, T + H / 2), vb, { size: fit(vb, wb, 20), pen: 'b', bold: stage === 2 }));
    } else {
      /* ひくときは、まず大きい長方形（よこ a）を考えて（stage 1）、そこから b の分を切り取る（stage 2） */
      const w = stage === 1 ? right : cut,
        v = stage === 1 ? va : `${x.ka}-${x.kb}`;
      els.push(boxAt('A', L, T, w - L, H, { pen: 'a', fill: 0.3, w: 2 }), ...dimS('w', L, right, x.a, 'a', T - 8), txt('At', at((L + w) / 2, T + H / 2), v, { size: fit(v, w - L, 20), pen: 'a', bold: stage === 2 }));
      if (stage === 2) els.push(boxAt('B', cut, T, wb, H, { pen: 'e', fill: 0.05, w: 2, dash: true }), txt('Bt', at(cut + wb / 2, T + H / 2), `-${vb}`, { size: fit(`-${vb}`, wb, 20), pen: 'e', bold: true }), txt('bw', at(cut + wb / 2, T + H + 13), x.b, { size: 15, pen: 'e' }));
    }
  }
  const name = `たて ${x.k}、よこ ${x.a}${x.minus ? '−' : '+'}${x.b} の長方形`;
  return paper(els, T + H + 22, !stage ? name : !x.minus ? `${name}を、2つに分けた図` : `たて ${x.k}、よこ ${x.a} の長方形${stage === 2 ? `から、よこ ${x.b} の分を切り取った図` : ''}`);
}
export const areaPlay = (x: AreaIn): Scene[] => [areaScene(x, 0), areaScene(x, 1), areaScene(x, 2)];

/* ---- 逆数 ---- */

/** 1 の中に [n/d] が何個分あるか */
export function recipBars(n: number, d: number): Scene[] | null {
  if (n < 1 || d < 2 || n > 5 || d > 6 || n === d) return null;
  const x0 = 6,
    long = Math.max(1, n / d),
    U = 280 / (long * d),
    y = 30,
    h = 26;
  const one: El[] = [boxAt('one', x0, y, U * d, h, { pen: 'k', fill: 0, w: 2.2, enter: 'none' }), txt('ot', at(x0 + U * d + 8, y + h / 2), '1', { size: 17, anchor: 'l', bold: true, enter: 'none' })];
  const cells = Array.from({ length: d }, (_, i) => boxAt(`c${i}`, x0 + i * U, y, U, h, { pen: 'a', fill: i < n ? 0.42 : 0.12, w: 1.3 }));
  const unit: El[] = [boxAt('g', x0, y + 42, U * n, h, { pen: 'e', fill: 0.3, w: 2 }), txt('gt', at(x0 + U * n + 8, y + 42 + h / 2), `[${n}/${d}]`, { size: 17, anchor: 'l', pen: 'e' })];
  return [
    paper([...one, ...unit, cap('"1 の中に、下の長さが何個分ある？"', 122)], 144, `長さ 1 の帯と、長さ ${n}/${d} の帯`),
    paper([...cells, ...one, ...Array.from({ length: n }, (_, i) => boxAt(`k${i}`, x0 + i * U, y + 42, U, h, { pen: 'e', fill: 0.3, w: 1.3 })), txt('gt', at(x0 + U * n + 8, y + 42 + h / 2), `[${n}/${d}]`, { size: 17, anchor: 'l', pen: 'e' }), cap(`"1 は ${d}こま、下は ${n}こま"`, 122)], 144, `1 は ${d} こま、${n}/${d} は ${n} こま`),
    paper([...cells, ...one, ...Array.from({ length: n }, (_, i) => boxAt(`k${i}`, x0 + i * U, y + 42, U, h, { pen: 'e', fill: 0.3, w: 1.3 })), txt('ans', at(PW / 2, 124), `1÷[${n}/${d}]=${n === 1 ? d : `[${d}/${n}]`}`, { size: 18, bold: true, pen: 'c' })], 144, `1 は ${n}/${d} の ${d}/${n} 個分`),
  ];
}

/* ---- うち消し合う ---- */

/** 整数の係数 a、b の項を、タイルで合わせる（l が null なら、数の項）。符号がちがえば1枚ずつ打ち消し合い、同じなら枚数がふえる */
export function tilePairs(a: number, b: number, l: string | null): Scene[] | null {
  const p = Math.abs(a),
    q = Math.abs(b);
  if (!int(a) || !int(b) || !p || !q || p + q > 20) return null;
  const kd = l ? ('x' as const) : ('c' as const);
  const T = (id: string, n: number, neg: boolean): Tl[] => Array.from({ length: n }, (_, i) => ({ id: `${id}${i}`, kd, neg }));
  const P = T('p', p, a < 0),
    N = T('n', q, b < 0);
  const lab = (n: number): string => (l ? `${n === 1 ? '' : n === -1 ? '-' : n}${l}` : String(n)),
    both = `${lab(a)}${b > 0 ? '+' : ''}${lab(b)}`,
    say = (n: number): string => `${n < 0 ? '負' : '正'}のタイル ${Math.abs(n)} 枚`;
  const s = SIZES[3],
    names = [l ?? 'x'];
  const one = (ts: readonly Tl[], label: string, alt: string, onto?: readonly (readonly [Tl, string])[]): ReturnType<typeof board> => board([{ id: 'z', blks: ts.length ? [{ id: 'P', ts: [...ts], label, ...(onto ? { onto } : {}) }] : [] }], s, { alt });
  const first = board([{ id: 'z', blks: [{ id: 'P', ts: P, label: lab(a) }, { id: 'N', ts: N, label: lab(b) }] }], s, { alt: `${say(a)}と、${say(b)}` });
  let rest: ReturnType<typeof board>[];
  if (a < 0 === b < 0) rest = [one([...P, ...N], both, 'つなげて、1つにまとめる'), one([...P, ...N], lab(a + b), `あわせて、${say(a + b)}`)];
  else {
    const m = Math.min(p, q),
      big = p >= q ? P : N,
      less = p >= q ? N : P,
      keep = big.length - m;
    rest = [one(big, both, `${m} 枚ずつ重なって、打ち消し合う`, less.map((t, i) => [t, big[keep + i].id] as const)), one(big.slice(0, keep), lab(a + b), keep ? `残りは、${say(a + b)}` : '1枚も残らない')];
  }
  const all = [first, ...rest],
    h = Math.max(...all.map((x) => x.h));
  return all.map((x) => toScene(x, s, names, h));
}

/* ---- 係数が分数の項 ---- */

/** x の帯を d 等分したうちの n こま */
export function partBar(n: number, d: number, l: string): Scene[] | null {
  if (n < 1 || d < 2 || d > 8 || n > d) return null;
  const W = 236,
    x0 = 8,
    y = 22,
    h = 28,
    u = W / d;
  const v = `[${n === 1 ? '' : n}${l}/${d}]`;
  return [
    paper([boxAt('w', x0, y, W, h, { pen: 'a', fill: 0.4, w: 2 }), txt('t', at(x0 + W / 2, y + h / 2), l, { size: 18, pen: 'a' }), txt('r', at(x0 + W + 10, y + h / 2), l, { size: 19, anchor: 'l', pen: 'a' }), cap(`"${l} が 1本"`, 76)], 88, `${l} の帯が1本`),
    paper([...Array.from({ length: d }, (_, i) => boxAt(`c${i}`, x0 + i * u, y, u, h, { pen: 'a', fill: i < n ? 0.42 : 0.03, w: 1.5, ...(i < n ? {} : { dash: true }) })), txt('r', at(x0 + W + 10, y + h / 2), v, { size: 19, anchor: 'l', pen: 'a', bold: true }), cap(`"${d}等分した ${n}個分　→　${l} の ${d}分の${n} 倍"`, 76)], 88, `${l} の帯を ${d} 等分した ${n} 個分`),
  ];
}

/* ---- わり算は、同じ数ずつに分ける ---- */

/** (ax±b)÷k を、k 人に配る */
export function shareScenes(k: number, a: number, b: number, l: string): Scene[] | null {
  if (k < 2 || k > 5 || !a || !b || a % k || b % k || a < 0 || a / k > 4 || Math.abs(b / k) > 6) return null;
  const s = SIZES[4],
    qa = a / k,
    qb = Math.abs(b / k);
  const X: Tl[] = Array.from({ length: a }, (_, i) => ({ id: `x${i}`, kd: 'x', neg: false })),
    C: Tl[] = Array.from({ length: Math.abs(b) }, (_, i) => ({ id: `c${i}`, kd: 'c', neg: b < 0 }));
  const rows = Array.from({ length: k }, (_, r) => [X.slice(r * qa, (r + 1) * qa), C.slice(r * qb, (r + 1) * qb)]);
  const c = (n: number): string => `${n === 1 ? '' : n}${l}`,
    sg = b < 0 ? '-' : '+';
  try {
    const p = board([{ id: 'g', frame: 'all', rows, feet: [{ id: 'fa', v: c(a), pen: 'a' }, { id: 'fb', v: `${sg}${Math.abs(b)}`, pen: 'b' }] }], s, { alt: `${a}${l} と ${b} のタイル` }),
      q = board([{ id: 'g', frame: 'each', rows, feet: [{ id: 'fa', v: `"1人分は　"${c(qa)}`, pen: 'a' }, { id: 'fb', v: `${sg}${qb}`, pen: 'b' }] }], s, { alt: `${k} 人に、同じ数ずつ分ける` });
    const h = Math.max(p.h, q.h);
    return [toScene(p, s, [l], h), toScene(q, s, [l], h)];
  } catch {
    return null;
  }
}

/* ---- 一次と二次 ---- */

/** 文字が1つなら長さ（帯）、2つなら面積（四角形）。「一次」と「二次」のちがいを、形で見せる。x² なら a も b も x */
export function lengthArea(a: string, b: string): Scene[] {
  const U = 62,
    V = a === b ? U : 44,
    top = 18,
    cl = 84,
    cr = 238,
    mid = top + U / 2;
  const bar: El[] = [boxAt('p', cl - U / 2, mid - 10, U, 20, { pen: 'a', fill: 0.42, w: 2 }), txt('pt', at(cl, mid), a, { size: 16, pen: 'a', bold: true }), txt('pc', at(cl, 96), '"長さ（文字が1つ）"', { size: 13, pen: 'a' })];
  const area = (h: number): El => boxAt('r', cr - U / 2, top, U, h, { pen: 'e', fill: 0.22, w: 2 });
  const side: El[] = [txt('ra', at(cr, top - 10), a, { size: 15, pen: 'a', bold: true })];
  const name = a === b ? `${a}^2` : `${a}${b}`;
  const alt = `${a} の帯は長さ、${a}×${b} の四角形は面積`;
  return [
    paper([...bar], 108, `${a} の長さの帯`),
    paper([...bar, area(6), ...side], 108, `${a} の長さの帯を、もう1本`),
    paper([...bar, area(V), ...side, txt('rb', at(cr - U / 2 - 11, top + V / 2), b, { size: 15, pen: a === b ? 'a' : 'c', bold: true }), txt('rt', at(cr, top + V / 2), name, { size: 20, pen: 'e', bold: true }), txt('rc', at(cr, 96), '"面積（文字が2つ）"', { size: 13, pen: 'e' })], 108, alt),
  ];
}

/* ---- まとめの、動かして確かめる図 ---- */

/** 2x＋3x と 5x の長さくらべ。x の長さを変えても、いつも同じ */
export function sameScene(a: number, b: number, l: string, xv: number, xmax: number): Scene {
  const u = (PW - 74) / ((a + b) * xmax),
    w = xv * u,
    x0 = 6,
    y1 = 34,
    y2 = 84,
    end = x0 + (a + b) * w;
  return paper(
    [
      txt('hd', at(x0, 10), `${l}=${xv}`, { size: 15, anchor: 'l', bold: true, enter: 'none' }),
      ...strips('a', a, x0, y1, w, l),
      ...strips('b', b, x0 + a * w, y1, w, l, { pen: 'd' }),
      txt('at', at(end + 7, y1 + 12), `${a}${l}+${b}${l}`, { size: 15, anchor: 'l' }),
      ...strips('c', a + b, x0, y2, w, l),
      txt('ct', at(end + 7, y2 + 12), `${a + b}${l}`, { size: 15, anchor: 'l', pen: 'a' }),
      seg('e1', at(end, y1 - 4), at(end, y2 + 28), { pen: 'c', dash: true, w: 1.8, enter: 'none' }),
    ],
    118,
    `${l}=${xv} のとき、${a}${l}+${b}${l} の長さも ${a + b}${l} の長さも ${(a + b) * xv}`,
  );
}
/** 分配法則の長方形。たて k、よこ x＋b。右下の点を引っぱって、大きさを変えられる */
export const AREA = { L: 40, T: 40, wa: 116, ub: 24, uk: 19 } as const;
export function areaLab(k: number, b: number, l: string): Scene {
  const s = areaScene({ k: String(k), a: l, b: String(b), ka: `${k === 1 ? '' : k}${l}`, kb: String(k * b) }, 2, { wa: AREA.wa, wb: AREA.ub * b, h: AREA.uk * k });
  const H = AREA.T + AREA.uk * 5 + 14;
  s.els.push(dotp('hd', at(AREA.L + AREA.wa + AREA.ub * b, AREA.T + AREA.uk * k), { r: 7, pen: 'c' }));
  s.view = { ...s.view, y0: -H };
  s.h = H + 16;
  return s;
}
