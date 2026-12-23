/* データSTEP の図の部品 その2：表と横の棒・累積の階段・相対度数の折れ線・多数回の実験のグラフ・目もりのトリック。 */
import { dotp, poly, seg, txt, type El, type P2, type Pen, type Scene } from '../../figure/scene.ts';
import { nMx, qnum } from '../../math/num.ts';
import { at, axes, boxAt, clsCol, clsW, em, lineEls, paper, PW, sheet, topOf, wd, type Cell, type Col, type HistG, type Sheet } from './figs.ts';
import { cls, edge, K, midS, par, relFmt, relS, type Tab } from './model.ts';

const minus = (s: string): string => s.replace(/-/g, '−');

/* ---- 度数分布表と、その右の横向きの棒 ---- */

export type ColKey = 'mid' | 'f' | 'mf' | 'cum' | 'rel' | 'crel';
export interface TabO {
  cols: readonly ColKey[];
  /** 上から何行めまで数が入っているか（省くと全部） */
  fill?: Partial<Record<ColKey, number>>;
  /** 合計の行に書くもの */
  foot?: Partial<Record<ColKey, string>>;
  /** 色をつける行 */
  hot?: Record<number, Pen>;
  /** 右の棒：度数／下の行ほど右へずれる階段（累積度数）。from が 'l' なら、下の行から積む */
  bars?: 'f' | 'stair' | 'none';
  from?: 's' | 'l';
  /** 階段を、何行めまで（積む順で）積んだか */
  upto?: number;
  /** 棒の所に引く、たての線（全体を N とした位置） */
  cut?: { at: number; label: string; pen?: Pen };
  dim?: (r: number) => boolean;
  /** 見出しを変えるとき（大きいほうからの合計など） */
  heads?: Partial<Record<ColKey, string>>;
  /** ますの中身を自分で決めるとき（わからない所の x など） */
  cell?: (key: ColKey, r: number) => string | Cell | null | undefined;
  /** 棒の長さの基準（省くと、いちばん大きい度数） */
  max?: number;
  h?: number;
  alt?: string;
  more?: (g: { sh: Sheet; x0: number; x1: number; bar: (r: number) => [number, number, number, number] }) => El[];
}
const HEAD: Record<ColKey, string> = { mid: '階級値', f: '度数', mf: '階級値×度数', cum: '累積度数', rel: '相対度数', crel: '累積相対度数' };
const PENS: Record<ColKey, Pen> = { mid: 'd', f: 'a', mf: 'k', cum: 'b', rel: 'c', crel: 'c' };
const WIDE: Record<ColKey, number> = { mid: 46, f: 42, mf: 74, cum: 54, rel: 58, crel: 68 };

export function tableFig(T: Tab, o: TabO): Scene {
  const k = K(T),
    foot = o.foot ? 1 : 0,
    hh = 22,
    rows = k + foot,
    rh = Math.min(28, Math.max(16.5, ((o.h ?? 218) - hh) / rows));
  const R = relFmt(T.f, T.N),
    C = relFmt(T.cum, T.N);
  /* 度数や、階級値×度数のけたが多いときは、列を広げる */
  const val = (key: ColKey, r: number): string => {
    switch (key) {
      case 'mid':
        return midS(T, r);
      case 'f':
        return String(T.f[r]);
      case 'mf':
        return nMx((qnum(T.lo) + qnum(T.w) * (r + 0.5)) * T.f[r], true);
      case 'cum':
        return String(T.cum[r]);
      case 'rel':
        return relS(T.f[r], T.N, R);
      case 'crel':
        return relS(T.cum[r], T.N, C);
    }
  };
  const c0 = clsW(T, 12.5);
  const cols: Col[] = [
    clsCol(T, foot ? ['合計'] : [], c0),
    ...o.cols.map((key): Col => {
      const cells = T.f.map((_, r): string | Cell | null => {
        const own = o.cell?.(key, r);
        if (own !== undefined) return own;
        return (o.fill?.[key] ?? k) > r ? val(key, r) : null;
      });
      return { key, head: wd(o.heads?.[key] ?? HEAD[key]), w: Math.max(WIDE[key], ...T.f.map((_, r) => em(val(key, r)) * 13 + 8)), pen: PENS[key], cells: foot ? [...cells, o.foot![key] ? { v: o.foot![key]!, bold: true, pen: 'k' } : null] : cells };
    }),
  ];
  /* 列が多くて入りきらないときは、同じ割合でせまくする（棒の場所は 40px 残す） */
  const need = cols.reduce((s, c) => s + c.w, 0),
    room = PW - (o.bars === 'none' ? 0 : 44);
  if (need > room) cols.forEach((c) => (c.w *= room / need));
  const sh = sheet(cols, rows, { rh, hh, foot: !!foot, hot: o.hot, dim: o.dim, size: Math.min(13.5, rh * 0.62) });
  const els: El[] = [...sh.els],
    x0 = sh.right + 7,
    x1 = PW - 3;
  const stair = o.bars === 'stair',
    unit = (x1 - x0) / (stair ? T.N : (o.max ?? Math.max(...T.f, 1))),
    low = o.from !== 'l';
  const bar = (r: number): [number, number, number, number] => {
    const [y, h] = sh.row(r);
    const before = low ? T.cum[r] - T.f[r] : T.N - T.cum[r];
    return [x0 + (stair ? before * unit : 0), y + 3, T.f[r] * unit, h - 6];
  };
  if (o.bars !== 'none') {
    els.push(seg('bax', at(x0, hh), at(x0, sh.row(k - 1)[0] + rh), { pen: 'g', w: 1.4, enter: 'none' }));
    T.f.forEach((f, r) => {
      const [x, y, w, h] = bar(r),
        step = low ? r : k - 1 - r,
        on = !stair || step < (o.upto ?? k);
      /* 左の辺が、柱にしたときの底になる順に点をならべる（ヒストグラムへ起き上がるように動く） */
      els.push(poly(`b${r}`, [at(x, y), at(x + w, y), at(x + w, y + h), at(x, y + h)], { pen: stair && on ? 'b' : 'a', fill: stair && on ? 0.35 : 0.2, w: 1.5, enter: 'fade', ...(!on || o.dim?.(r) || !f ? { o: f ? 0.3 : 0.5 } : {}), ...(o.hot?.[r] ? { hot: true } : {}) }));
      if (stair && on) {
        /* 段と段をつなぐ点線（前の段の終わりから始まることが分かるように） */
        const nx = low ? r + 1 : r - 1;
        if (nx >= 0 && nx < k && step + 1 < (o.upto ?? k)) {
          const X = x + w,
            [ny] = sh.row(nx);
          els.push(seg(`bj${r}`, at(X, low ? y + h : y), at(X, low ? ny + 3 : ny + rh - 3), { pen: 'b', w: 1.2, dash: true, enter: 'fade' }));
        }
      }
    });
    if (o.cut) {
      const X = x0 + o.cut.at * unit,
        p = o.cut.pen ?? 'e',
        w = em(o.cut.label) * 12;
      els.push(seg('cut', at(X, hh - 2), at(X, sh.row(k - 1)[0] + rh), { pen: p, w: 2.2, dash: true }), txt('cutt', at(Math.min(PW - w / 2, Math.max(sh.right + 4 + w / 2, X)), hh / 2 - 1), o.cut.label, { pen: p, bold: true, size: 12 }));
    }
  }
  els.push(...(o.more?.({ sh, x0, x1, bar }) ?? []));
  const alt = o.alt ?? `度数分布表。${T.f.map((f, i) => `${cls(T, i)}が ${f}`).join('、')}`;
  return paper(els, sh.h + 2, minus(alt));
}

/* ---- 累積度数のグラフ ---- */

export interface CumO {
  h?: number;
  /** dots 点だけ、full 線まで。省くと、段だけ */
  line?: 'dots' | 'full';
  /** 「ここまで何人か」を読む階級。右はしから上へ、点から左へ、点線をひく */
  read?: number;
  /** 段をうすくする（線を目立たせたいとき） */
  thin?: boolean;
}
/** 階級ごとの段を、前の段の上に積んだ図。1つの段の高さが度数、段の上までの高さが累積度数。
 *  段の id は表の階段の棒と同じ（b0…）なので、表の棒が起き上がって、この図になる */
export function cumFig(T: Tab, o: CumO = {}): Scene {
  const k = K(T),
    h = o.h ?? 212,
    lo = qnum(T.lo),
    w = qnum(T.w),
    max = topOf(T.N);
  const ev = Math.max(1, Math.ceil((Math.max(em(edge(T, 0)), em(edge(T, k))) * 11.5 + 5) / ((PW - 46) / (k + 0.8))));
  const { els, g } = axes({ lo: lo - w * 0.3, hi: lo + w * (k + 0.5), max, h, ticks: Array.from({ length: k + 1 }, (_, i) => ({ v: lo + w * i, s: i % ev ? '' : edge(T, i) })).filter((t) => t.s), xName: par(T.c.u), yName: `累積度数${par(T.c.n)}` });
  const X = (i: number): number => g.x(lo + w * i),
    out: El[] = [...els];
  T.f.forEach((f, i) => {
    const a = X(i),
      b = X(i + 1),
      y0 = g.y(T.cum[i] - f),
      y1 = g.y(T.cum[i]),
      on = o.read === i;
    out.push(poly(`bb${i}`, [at(a, g.base), at(a, y0), at(b, y0), at(b, g.base)], { pen: 'b', fill: on ? 0.2 : 0.07, line: false, enter: 'fade' }));
    out.push(poly(`b${i}`, [at(a, y0), at(a, y1), at(b, y1), at(b, y0)], { pen: 'b', fill: 0.35, w: 1.5, enter: 'fade', ...(o.thin ? { o: 0.35 } : {}) }));
    /* 段の高さ（度数）を中に書く。線が段をななめに通るので、線を引いたあとは書かない */
    if (!o.line && y0 - y1 > 15) out.push(txt(`bf${i}`, at((a + b) / 2, (y0 + y1) / 2), `+${f}`, { size: 12.5, pen: 'a', bold: true }));
  });
  if (o.line === 'full') out.push(poly('cl', [at(X(0), g.base), ...T.cum.map((c, i) => at(X(i + 1), g.y(c)))], { open: true, pen: 'b', w: 2.8 }));
  if (o.line) [0, ...T.cum].forEach((c, i) => out.push(dotp(`cd${i}`, at(X(i), g.y(c)), { pen: 'b', r: 4, ...(o.read === i - 1 ? { hot: true } : {}) })));
  if (o.read !== undefined) {
    const x = X(o.read + 1),
      y = g.y(T.cum[o.read]);
    out.push(seg('ru', at(x, g.base), at(x, y), { pen: 'e', w: 2.2, dash: true }), seg('rl', at(x, y), at(g.L, y), { pen: 'e', w: 2.2, dash: true, ends: '>' }));
    /* 線が上のほうを通るときは、軸の名前とぶつかるので、数を線の下に書く */
    out.push(txt('rv', at(g.L + 22, y < 34 ? y + 12 : y - 11), `${T.cum[o.read]}"${T.c.n}"`, { pen: 'e', bold: true, size: 14, box: true }));
  }
  return paper(out, h, minus(`累積度数のグラフ。${T.cum.map((c, i) => `${edge(T, i + 1)}未満は ${c}`).join('、')}`));
}

/* ---- 2つの分布の折れ線（度数でも、相対度数でも） ---- */

export interface PairO {
  /** true なら相対度数の折れ線 */
  rel: boolean;
  /** 片方だけ、うすくする */
  dim?: 'a' | 'b';
  /** 色をつける階級（はばの帯） */
  band?: number[];
  /** 強く見せる境目の番号（よこ目もりの数字を、赤い太字にする） */
  edge?: number;
  more?: (g: HistG) => El[];
  h?: number;
  only?: 'a' | 'b';
}
export function pairFig(A: Tab, B: Tab, nm: readonly [string, string], o: PairO): Scene {
  const k = K(A),
    h = o.h ?? 208,
    lo = qnum(A.lo),
    w = qnum(A.w);
  const fa = o.rel ? A.f.map((f) => f / A.N) : A.f,
    fb = o.rel ? B.f.map((f) => f / B.N) : B.f;
  const m = Math.max(...fa, ...fb);
  const st = m > 0.5 ? 0.2 : m > 0.25 ? 0.1 : 0.05;
  const max = o.rel ? (Math.floor(m / st + 1e-9) + 1) * st : topOf(m);
  const ev = Math.max(1, Math.ceil((em(edge(A, k)) * 11.5 + 5) / ((PW - 46) / (k + 2))));
  const { els, g } = axes({ lo: lo - w, hi: lo + w * (k + 1), max, h, ticks: Array.from({ length: k + 1 }, (_, i) => ({ v: lo + w * i, s: i === o.edge || (i % ev === 0 && !(o.edge !== undefined && Math.abs(i - o.edge) < ev)) ? edge(A, i) : '', hot: i === o.edge })), xName: par(A.c.u), yName: o.rel ? '相対度数' : `度数${par(A.c.n)}`, ...(o.rel ? { fmtY: (v: number) => (v ? String(Math.round(v * 100) / 100) : '0') } : {}) });
  const col = (i: number): [number, number, number] => [g.x(lo + w * i), g.x(lo + w * (i + 1)), g.x(lo + w * (i + 0.5))];
  const G: HistG = { ...g, col };
  const out: El[] = [];
  new Set(o.band ?? []).forEach((i) => out.push(boxAt(`bd${i}`, col(i)[0], g.top, col(i)[1] - col(i)[0], g.base - g.top, { pen: 'g', fill: 0.16, line: false })));
  out.push(...els);
  if (o.only !== 'b') out.push(...lineEls('pa', fa, G, { pen: 'a', dim: o.dim === 'a', r: 3.4 }));
  if (o.only !== 'a') out.push(...lineEls('pb', fb, G, { pen: 'b', dim: o.dim === 'b', r: 3.4 }));
  /* どちらの線かを、右上に書く */
  const tag = (id: string, n: string, pen: Pen, x: number): El[] => [seg(`${id}s`, at(x, 7), at(x + 18, 7), { pen, w: 3, enter: 'none' }), txt(`${id}n`, at(x + 23, 7), wd(n), { size: 12.5, pen, bold: true, anchor: 'l', enter: 'none' })];
  const la = `${nm[0]}（${A.N}）`,
    lb = `${nm[1]}（${B.N}）`,
    wb = em(wd(lb)) * 12.5 + 27,
    wa = em(wd(la)) * 12.5 + 33;
  out.push(...tag('ta', la, 'a', PW - wa - wb), ...tag('tb', lb, 'b', PW - wb));
  out.push(...(o.more?.(G) ?? []));
  return paper(out, h, minus(`${nm[0]} と ${nm[1]} の、${o.rel ? '相対度数' : '度数'}の折れ線`));
}
/** 2つの相対度数の表 */
export function pairTable(A: Tab, B: Tab, nm: readonly [string, string], o: { a?: boolean; b?: boolean; hot?: Record<number, Pen> } = {}): Scene {
  const k = K(A),
    Ra = relFmt(A.f, A.N),
    Rb = relFmt(B.f, B.N),
    c0 = clsW(A, 12),
    w = (PW - c0) / 4,
    rh = Math.min(26, Math.max(16.5, (200 - 22) / (k + 1)));
  const col = (key: string, head: string, pen: Pen, cells: (string | null)[], tot: string | null): Col => ({ key, head: wd(head), w, pen, cells: [...cells, tot === null ? null : { v: tot, bold: true, pen: 'k' }] });
  const none = A.f.map(() => null);
  const sh = sheet(
    [
      clsCol(A, ['合計'], c0),
      col('af', `${nm[0]} 度数`, 'a', A.f.map(String), String(A.N)),
      col('ar', `${nm[0]} 相対`, 'a', o.a ? A.f.map((f) => relS(f, A.N, Ra)) : none, o.a ? '1' : null),
      col('bf', `${nm[1]} 度数`, 'b', B.f.map(String), String(B.N)),
      col('br', `${nm[1]} 相対`, 'b', o.b ? B.f.map((f) => relS(f, B.N, Rb)) : none, o.b ? '1' : null),
    ],
    k + 1,
    { rh, hh: 22, foot: true, hot: o.hot, size: Math.min(13.5, rh * 0.62) },
  );
  return paper(sh.els, sh.h + 2, minus(`${nm[0]} と ${nm[1]} の度数分布表`));
}

/* ---- くり返しためしたときの、相対度数のグラフ ---- */

export interface TrialO {
  /** 何番めまで点をうったか（省くと全部） */
  upto?: number;
  /** 近づいていく値の点線 */
  goal?: { v: number; label: string };
  hot?: number;
  labels?: string[];
  h?: number;
  /** 数え方（回・人） */
  u?: string;
}
export function trialFig(n: readonly number[], r: readonly number[], o: TrialO = {}): Scene {
  const h = o.h ?? 196,
    L = 34,
    up = o.upto ?? n.length,
    m = Math.max(...r, o.goal?.v ?? 0);
  const max = m > 0.78 ? 1 : m > 0.55 ? 0.8 : m > 0.36 ? 0.6 : m > 0.17 ? 0.4 : 0.2;
  const { els, g } = axes({ lo: 0, hi: n.length + 0.35, max, h, ticks: n.map((v, i) => ({ v: i + 0.75, s: String(v) })), xName: `（${o.u ?? '回'}）`, yName: '相対度数', L });
  const X = (i: number): number => g.x(i + 0.75);
  const out: El[] = [...els];
  if (o.goal) out.push(seg('goal', at(L, g.y(o.goal.v)), at(PW - 12, g.y(o.goal.v)), { pen: 'e', w: 2.2, dash: true }), txt('goalt', at(PW - 14, g.y(o.goal.v) - 12), o.goal.label, { pen: 'e', bold: true, size: 13.5, anchor: 'r', box: true }));
  /* 点の数がふえても、線が「のびていく」ように、線は1本ずつ書く */
  for (let i = 1; i < up; i++) out.push(seg(`tl${i}`, at(X(i - 1), g.y(r[i - 1])), at(X(i), g.y(r[i])), { pen: 'c', w: 2.4 }));
  for (let i = 0; i < up; i++) {
    out.push(dotp(`td${i}`, at(X(i), g.y(r[i])), { pen: 'c', r: 4.2, ...(o.hot === i ? { hot: true } : {}) }));
    /* いちばん右は、近づく値の数字と重なるので、点線があるときは書かない */
    if (o.labels?.[i] && !(o.goal && i === n.length - 1)) {
      /* 線と重ならないがわ（となりより高ければ上、低ければ下）に数を書く */
      const a = i ? r[i - 1] : r[i],
        b = i + 1 < up ? r[i + 1] : r[i],
        above = r[i] >= (a + b) / 2 - 1e-9;
      const cy = g.y(r[i]),
        ly = above ? (cy - 12 < 14 ? cy + 13 : cy - 12) : cy + 13 > g.base - 6 ? cy - 12 : cy + 13;
      /* 点線の上に来る数は、白い下じきをつけて読めるようにする */
      out.push(txt(`tt${i}`, at(X(i), ly), o.labels[i], { size: 11.5, pen: 'c', bold: true, ...(o.goal && Math.abs(ly - g.y(o.goal.v)) < 11 ? { box: true } : {}) }));
    }
  }
  return paper(out, h, `ためした数と相対度数の折れ線グラフ。${n.map((v, i) => `${v}${o.u ?? '回'}で ${Math.round(r[i] * 1000) / 1000}`).slice(0, up).join('、')}`);
}

/* ---- 目もりのトリック（棒グラフ） ---- */

/** 値の棒グラフ。lo は、たての目もりのはじまり */
export function barsFig(vs: readonly number[], lo: number, o: { hi?: number; labels?: string[]; pick?: Record<number, Pen>; h?: number; marks?: { i: number; label: string }[]; alt?: string; step?: number } = {}): Scene {
  const h = o.h ?? 200,
    L = 44,
    B = 26,
    Tp = 20,
    hi = o.hi ?? Math.max(...vs);
  const y = (v: number): number => h - B - ((v - lo) / (hi - lo || 1)) * (h - Tp - B);
  const els: El[] = [];
  const raw = (hi - lo) / 5,
    p = 10 ** Math.floor(Math.log10(raw)),
    st = o.step ?? [1, 2, 5, 10].map((k) => k * p).find((k) => k >= raw - 1e-9)!;
  for (let i = 0; lo + i * st <= hi + 1e-9; i++) {
    const v = Math.round((lo + i * st) * 1e6) / 1e6;
    els.push(seg(`gy${i}`, at(L, y(v)), at(PW - 6, y(v)), { pen: 'g', w: 0.8, o: 0.45, enter: 'none' }), txt(`yn${i}`, at(L - 5, y(v)), nMx(v, true), { size: 11.5, pen: i === 0 ? 'e' : 'g', bold: i === 0, anchor: 'r', enter: 'none' }));
  }
  const n = vs.length,
    cw = (PW - L - 16) / n,
    bw = Math.min(46, cw * 0.62);
  vs.forEach((v, i) => {
    const cx = L + 8 + cw * (i + 0.5),
      pen = o.pick?.[i] ?? 'a',
      m = o.marks?.find((q) => q.i === i);
    els.push(poly(`b${i}`, [at(cx - bw / 2, y(lo)), at(cx - bw / 2, y(v)), at(cx + bw / 2, y(v)), at(cx + bw / 2, y(lo))], { pen, fill: 0.32, w: 1.7, enter: 'fade' }));
    els.push(txt(`bn${i}`, at(cx, y(v) - 9), nMx(v, true), { size: 12.5, bold: true }));
    if (m) {
      const mid = (y(v) + y(lo)) / 2;
      if (y(lo) - y(v) > 30) els.push(txt(`bm${i}`, at(cx, mid), m.label, { size: 13, bold: true, pen, box: true }));
      else if (em(m.label) * 13 + 8 < cw - bw) els.push(txt(`bm${i}`, at(cx + bw / 2 + 4, Math.min(mid, y(lo) - 9)), m.label, { size: 13, bold: true, pen, anchor: 'l' }));
    }
    els.push(txt(`bl${i}`, at(cx, h - 11), o.labels?.[i] ?? wd(`${i + 1}つめ`), { size: 12, pen: 'g', enter: 'none' }));
  });
  els.push(seg('ax', at(L, y(lo)), at(PW - 4, y(lo)), { w: 1.8, enter: 'none' }), seg('ay', at(L, y(lo)), at(L, 6), { w: 1.8, enter: 'none' }));
  return paper(els, h, o.alt ?? `棒グラフ。値は ${vs.join('、')}。たての目もりは ${lo} から始まる`);
}

/* ---- 「以上・未満」の境目 ---- */

/** 境目の数が、左の階級には入らず（白い丸）、右の階級に入る（黒い丸）ことを見せる図 */
export function edgeFig(T: Tab, j: number): Scene {
  const X = [18, 118, 218, 318].map((x) => x - 4),
    y = 74,
    v = edge(T, j);
  const els: El[] = [
    boxAt('l', X[0], 28, X[1] - X[0], 24, { pen: 'g', fill: 0.14, line: false }),
    boxAt('r', X[1], 28, X[2] - X[1], 24, { pen: 'a', fill: 0.3, line: false }),
    txt('lt', at((X[0] + X[1]) / 2, 40), `${v}未満`, { size: 13.5, pen: 'g' }),
    txt('rt', at((X[1] + X[2]) / 2, 40), `${v}以上`, { size: 13.5, pen: 'a', bold: true }),
    seg('ax', at(4, y), at(PW - 4, y), { w: 2, ends: '>' }),
    ...[0, 1, 2].map((i) => txt(`n${i}`, at(X[i], y + 17), edge(T, j - 1 + i), { size: 13, bold: i === 1, ...(i === 1 ? { pen: 'a' as Pen } : { pen: 'g' as Pen }) })),
    seg('ls', at(X[0], y - 11), at(X[1] - 6, y - 11), { pen: 'g', w: 3 }),
    dotp('ld', at(X[1] - 6, y - 11), { pen: 'g', r: 4.5, hollow: true }),
    seg('rs', at(X[1] + 5, y - 11), at(X[2] - 6, y - 11), { pen: 'a', w: 3 }),
    dotp('rd', at(X[1] + 5, y - 11), { pen: 'a', r: 4.8 }),
    dotp('re', at(X[2] - 6, y - 11), { pen: 'a', r: 4.5, hollow: true }),
    ...[0, 1, 2].map((i) => seg(`k${i}`, at(X[i], y - 4), at(X[i], y + 4), { w: 1.6, pen: 'g' })),
  ];
  return paper(els, 98, minus(`数直線。${v} は、左の階級にはふくまれず、右の階級にふくまれる`));
}

/* ---- 折れ線の下の広さ＝ヒストグラムの広さ ---- */

/** 切り取った三角（赤）と、つけたした三角（緑）。境目ごとに、同じ大きさの三角が1組ずつできる */
export function areaTris(f: readonly number[], g: HistG): El[] {
  const n = f.length,
    out: El[] = [];
  const mid = (i: number): number => (i < 0 ? 2 * g.col(0)[2] - g.col(1)[2] : i >= n ? 2 * g.col(n - 1)[2] - g.col(n - 2)[2] : g.col(i)[2]);
  for (let i = -1; i < n; i++) {
    const a = f[i] ?? 0,
      b = f[i + 1] ?? 0;
    if (a === b) continue;
    const X = i < 0 ? g.col(0)[0] : g.col(i)[1],
      m = g.y((a + b) / 2);
    const lowI = a < b ? i : i + 1,
      hiI = a < b ? i + 1 : i;
    const T3 = (id: string, p: P2[], pen: Pen): El => poly(id, p, { pen, fill: 0.5, w: 1, enter: 'fade' });
    out.push(T3(`ad${i + 1}`, [at(mid(lowI), g.y(Math.min(a, b))), at(X, g.y(Math.min(a, b))), at(X, m)], 'c'), T3(`cu${i + 1}`, [at(mid(hiI), g.y(Math.max(a, b))), at(X, g.y(Math.max(a, b))), at(X, m)], 'e'));
  }
  return out;
}

/* ---- 階級値で代表させる ---- */

/** 階級の中にちらばった点（gather なら、真ん中に集めた点） */
export function midFig(T: Tab, i: number, gather: boolean): Scene {
  const a = 40,
    z = PW - 40,
    m = (a + z) / 2,
    y = 66;
  const ps = [0.06, 0.2, 0.36, 0.5, 0.62, 0.79, 0.93];
  const els: El[] = [
    boxAt('bd', a, 14, z - a, y - 14, { pen: 'a', fill: 0.12, line: false }),
    seg('ax', at(8, y), at(PW - 8, y), { w: 2, enter: 'none' }),
    ...[a, m, z].map((x, j) => seg(`k${j}`, at(x, y - 5), at(x, y + 5), { w: 1.6, pen: j === 1 ? 'd' : 'g', enter: 'none' })),
    txt('na', at(a, y + 17), edge(T, i), { size: 13, pen: 'g' }),
    txt('nz', at(z, y + 17), edge(T, i + 1), { size: 13, pen: 'g' }),
    txt('nm', at(m, y + 17), midS(T, i), { size: 14, pen: 'd', bold: true }),
    ...ps.map((p, j) => dotp(`q${j}`, gather ? at(m, y - 9 - (j % 7) * 6.4) : at(a + (z - a) * p, y - 10 - (j % 2) * 13), { r: 4.6, pen: gather ? 'd' : 'a' })),
  ];
  return paper(els, 92, minus(gather ? `階級の中の点を、真ん中の ${midS(T, i)} に集めた図` : `${edge(T, i)} 以上 ${edge(T, i + 1)} 未満の階級の中に、点がちらばっている図`));
}

/* ---- 全体を 1 とみる帯 ---- */

export interface Whole {
  /** 部分の割合（0〜1） */
  r: number;
  /** 上に書く文字（人数など）：全体と部分 */
  all: string;
  part: string;
  /** 下に書く割合：全体（いつも 1）と部分 */
  rel: string;
  /** 残りの部分に書く文字 */
  rest?: string;
  restRel?: string;
  /** いちばん下の、全体の書き方（省くと「全体＝1」。％で考えるときは「全体＝100％」） */
  one?: string;
  hot?: 'all' | 'part' | 'rest';
  pen?: Pen;
  /** 部分の割合の色（省くと pen と同じ） */
  relPen?: Pen;
}
/** 「ここからここまで」のかぎと、その名前。up なら帯の上がわ */
function lab(id: string, x0: number, x1: number, yy: number, s: string, up: boolean, p: Pen | undefined, size: number = 13.5): El[] {
  const t = up ? -5 : 5,
    half = (em(s) * size) / 2 + 3;
  return [
    poly(id, [at(x0 + 1, yy), at(x0 + 1, yy + t), at(x1 - 1, yy + t), at(x1 - 1, yy)], { open: true, pen: p ?? 'g', w: 1.5, enter: 'fade' }),
    txt(`${id}t`, at(Math.min(PW - half, Math.max(half, (x0 + x1) / 2)), yy + t * 3), s, { size, bold: true, ...(p ? { pen: p } : {}) }),
  ];
}
/** 「平均値以上は、全体の半分いるか」を見る帯。sure は線より右の階級（かならず入る）、maybe は線のある階級（全部は入らないかもしれない）。
 * ヒストグラムの柱と同じ色にして、柱を横にならべたものに見えるようにする */
export function halfFig(o: { N: number; sure: number; maybe: number; half: string; u: string }): Scene {
  const y = 50,
    h = 34,
    u = `"${o.u}"`,
    x1 = (PW * o.sure) / o.N,
    x2 = (PW * (o.sure + o.maybe)) / o.N,
    all = o.sure + o.maybe;
  const box = (id: string, a: number, b: number, pen: Pen, fill: number): El[] => (b - a < 0.5 ? [] : [poly(id, [at(a, y), at(b, y), at(b, y + h), at(a, y + h)], { pen, fill, w: 1.8, enter: 'fade' })]);
  const els: El[] = [
    ...box('w1', x2, PW, 'g', 0.1),
    ...box('w0', 0, x1, 'b', 0.42),
    ...box('wm', x1, x2, 'e', 0.3),
    ...lab('ua', 0, PW, 24, `${o.N}${u}`, true, undefined),
    ...(o.maybe && o.sure ? lab('dp', 0, x1, y + h + 3, `"少なくて"${o.sure}${u}`, false, 'b') : []),
    ...lab('da', 0, x2, y + h + (o.maybe && o.sure ? 30 : 3), `${o.maybe ? '"多くて"' : ''}${all}${u}`, false, o.maybe ? 'e' : 'b'),
    seg('hf', at(PW / 2, y - 6), at(PW / 2, y + h + 3), { w: 2, dash: true, enter: 'fade' }),
    txt('hft', at(PW / 2, y - 14), `"半分"${o.half}${u}`, { size: 13, bold: true }),
  ];
  return paper(els, y + h + (o.maybe && o.sure ? 54 : 27), `全体 ${o.N}${o.u}の帯。平均値以上は、${o.maybe && o.sure ? `少なくて${o.sure}${o.u}、` : ''}${o.maybe ? '多くて' : ''}${all}${o.u}。半分は${o.half}${o.u}`);
}
/** 小さい順にならべた N 個の、真ん中。前とうしろが同じ数になることを、1ますずつ見せる */
export function middleFig(N: number, u: string): Scene {
  const odd = N % 2 === 1,
    m = odd ? 1 : 2,
    h = (N - m) / 2,
    y = 30,
    H = 26,
    cell = PW / N,
    each = cell >= 7,
    mw = Math.max(14, cell * m),
    x1 = (PW - mw) / 2,
    x2 = x1 + mw,
    side = { pen: 'a', fill: 0.2, w: 1.2 } as const,
    mid = { pen: 'e', fill: 0.5, w: 1.6, hot: true } as const,
    no = odd ? `${h + 1}` : `${h + 1}・${h + 2}`;
  /* 人数が多くて1ますがせますぎるときは、前・真ん中・うしろの3つにまとめる */
  const cells: El[] = each
    ? Array.from({ length: N }, (_, i) => boxAt(`c${i}`, i * cell + 0.8, y, cell - 1.6, H, i >= h && i < h + m ? mid : side))
    : [boxAt('c0', 0, y, x1 - 1, H, side), boxAt('c1', x1, y, mw, H, mid), boxAt('c2', x2 + 1, y, PW - x2 - 1, H, side)];
  return paper(
    [
      ...cells,
      txt('m', at(PW / 2, y - 14), `"${no}番目"`, { pen: 'e', bold: true, size: 14 }),
      ...(h ? [...lab('l', 0, x1, y + H + 3, `"前に"${h}"${u}"`, false, 'a'), ...lab('r', x2, PW, y + H + 3, `"うしろに"${h}"${u}"`, false, 'a')] : []),
    ],
    y + H + (h ? 27 : 4),
    `小さい順にならべた ${N}${u}。真ん中は ${no}番目で、前に ${h}${u}、うしろに ${h}${u}`,
  );
}
/** 全体を、分かっている分と x に分けた帯 */
export function partsFig(all: number, known: number, u: string): Scene {
  const y = 34,
    h = 32,
    x = PW * Math.min(0.86, Math.max(0.14, known / (all || 1)));
  return paper(
    [
      ...lab('ua', 0, PW, 24, `${all}"${u}"`, true, undefined),
      boxAt('w0', 0, y, x, h, { pen: 'a', fill: 0.3, w: 1.8 }),
      boxAt('w1', x, y, PW - x, h, { pen: 'b', fill: 0.14, w: 1.8, hot: true }),
      txt('w0t', at(x / 2, y + h / 2), `${known}"${u}"`, { size: 14.5, bold: true, pen: 'a' }),
      txt('w1t', at((x + PW) / 2, y + h / 2), 'x', { size: 17, bold: true, pen: 'b' }),
    ],
    y + h + 4,
    `全体 ${all}${u}の帯。分かっている ${known}${u}と、残りの x に分かれている`,
  );
}
/** 帯1本を「全体」とみて、上に人数、下に割合を書く。同じ長さのものが、上と下で対応して見える */
export function wholeFig(o: Whole): Scene {
  const y = 50,
    h = 34,
    pen = o.pen ?? 'a',
    r = Math.min(0.97, Math.max(0.03, o.r)),
    x = PW * r;
  const els: El[] = [
    poly('w0', [at(0, y), at(x, y), at(x, y + h), at(0, y + h)], { pen, fill: 0.32, w: 1.8, enter: 'fade', ...(o.hot === 'part' ? { hot: true } : {}) }),
    poly('w1', [at(x, y), at(PW, y), at(PW, y + h), at(x, y + h)], { pen: 'g', fill: o.hot === 'rest' ? 0.3 : 0.1, w: 1.8, enter: 'fade', ...(o.hot === 'rest' ? { hot: true } : {}) }),
    ...lab('ua', 0, PW, 24, o.all, true, o.hot === 'all' ? 'e' : undefined),
    /* 部分がせまくて文字が入らないときは、帯のすぐ上に書く */
    ...(x > em(o.part) * 14.5 + 5 ? [txt('up', at(x / 2, y + h / 2), o.part, { size: 14.5, bold: true, ...(o.hot === 'part' ? {} : { pen }) })] : [txt('up', at(Math.max((em(o.part) * 14.5) / 2 + 2, x / 2), y - 11), o.part, { size: 14.5, bold: true, pen })]),
    ...(o.rest && (1 - r) * PW > em(o.rest) * 13.5 + 8 ? [txt('ur', at((x + PW) / 2, y + h / 2), o.rest, { size: 13.5 })] : []),
    ...lab('dp', 0, x, y + h + 3, o.rel, false, o.relPen ?? pen),
    ...(o.restRel ? lab('dr', x, PW, y + h + 3, o.restRel, false, o.hot === 'rest' ? 'e' : undefined) : []),
    ...lab('da', 0, PW, y + h + 30, o.one ?? '"全体"=1', false, o.hot === 'all' ? 'e' : undefined),
  ];
  return paper(els, y + h + 54, minus(`全体を 1 とみる帯。全体は ${o.all}、色のついた部分は ${o.part}（${o.rel}）`.replace(/["']/g, '')));
}
