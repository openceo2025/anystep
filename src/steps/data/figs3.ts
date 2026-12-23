/* データSTEP の図の部品 その3：2人のデータを上下にならべる・種類ごとの棒・時間の折れ線・2本の帯・100日のマス・サイズの表。 */
import { niceStep } from '../../figure/numline.ts';
import { poly, seg, txt, type El, type Pen, type Scene } from '../../figure/scene.ts';
import { nMx, qnum } from '../../math/num.ts';
import { at, axes, boxAt, brace, em, paper, PW, rectP, roundP, sheet, tickS, topOf, wd } from './figs.ts';
import { counts, K, type Data, type Tab } from './model.ts';
import { Q, type Rat } from '../../core/rational.ts';

const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));
const minus = (s: string): string => s.replace(/-/g, '−');

/* ---- 2人（2つ）のデータを、同じ数直線でくらべる ---- */

export interface RowMark {
  id: string;
  row: 0 | 1;
  v: number;
  label: string;
  pen: Pen;
}
export interface TwoDotsO {
  marks?: RowMark[];
  /** 範囲の矢印を出す（どの段か） */
  span?: (0 | 1)[];
  dim?: 0 | 1;
  xName?: string;
}
/** 上の段に A、下の段に B の点。数直線は同じ目もりなので、位置と広がりをそのままくらべられる */
export function twoDots(A: Data, B: Data, nm: readonly [string, string], o: TwoDotsO = {}): Scene {
  const D = [A, B] as const,
    all = [...A.v, ...B.v].map(qnum),
    lo = Math.min(...all),
    hi = Math.max(...all),
    pad = Math.max((hi - lo) * 0.03, 0.3);
  const st = Math.max(niceStep(hi - lo + pad * 2, 8), A.dp || B.dp ? 0.1 : 1);
  const a = Math.floor(Math.max(lo >= 0 ? 0 : -1e9, lo - pad) / st + 1e-9) * st,
    b = Math.ceil((hi + pad) / st - 1e-9) * st,
    L = 16,
    x = (v: number): number => L + ((v - a) / (b - a || 1)) * (PW - L * 2);
  const cs = D.map(counts),
    most = Math.max(...cs.flatMap((c) => c.map((q) => q.ids.length)));
  let gap = 99;
  cs.forEach((c) => c.forEach((q, i) => i && (gap = Math.min(gap, x(qnum(q.q)) - x(qnum(c[i - 1].q))))));
  const r = clamp(Math.min((gap - 0.8) / 2, 46 / (most * 2.2)), 2.8, 5.6),
    H = Math.max(28, most * (r * 2 + 1) + 6);
  const head = 34,
    y = [head + H, head * 2 + H * 2 + 6],
    els: El[] = [];
  for (let i = 0; a + i * st <= b + 1e-9; i++) {
    const v = Math.round((a + i * st) * 1e6) / 1e6;
    els.push(seg(`g${i}`, at(x(v), y[0]), at(x(v), y[1]), { pen: 'g', w: 0.8, o: 0.35, enter: 'none' }), txt(`xn${i}`, at(x(v), y[1] + 13), tickS(v, st), { size: 11.5, pen: 'g', enter: 'none' }));
  }
  D.forEach((d, k) => {
    const pen: Pen = k ? 'b' : 'a',
      dim = o.dim === k ? { o: 0.3 } : {};
    els.push(seg(`ax${k}`, at(L - 8, y[k]), at(PW - L + 8, y[k]), { w: 1.8, enter: 'none' }), txt(`nm${k}`, at(2, y[k] - H - 26), wd(nm[k]), { size: 13, bold: true, pen, anchor: 'l', enter: 'none' }));
    for (const c of cs[k]) c.ids.forEach((id, j) => els.push(poly(`${k ? 'e' : 'd'}${id}`, roundP(x(qnum(c.q)), y[k] - r - 3 - j * (r * 2 + 1), r), { pen, fill: 0.75, w: 1, enter: 'fade', ...dim })));
    if (o.span?.includes(k as 0 | 1)) {
      const vs = d.v.map(qnum),
        p = x(Math.min(...vs)),
        q = x(Math.max(...vs));
      if (q > p) els.push(seg(`sp${k}`, at(p, y[k] - H - 2), at(q, y[k] - H - 2), { pen, w: 2.4, ends: '<>' }));
    }
  });
  const nmW = nm.map((n) => em(wd(n)) * 13 + 8);
  (o.marks ?? []).forEach((m) => {
    const w = em(m.label) * 13;
    els.push(seg(m.id, at(x(m.v), y[m.row] - H - 6), at(x(m.v), y[m.row] + 3), { pen: m.pen, w: 2.2, dash: true }), txt(`${m.id}t`, at(clamp(x(m.v), nmW[m.row] + w / 2 + 2, PW - w / 2 - 2), y[m.row] - H - 15), m.label, { pen: m.pen, bold: true, size: 13, box: true }));
  });
  if (o.xName) els.push(txt('xname', at(PW - 2, y[1] + 28), wd(o.xName), { size: 12, anchor: 'r', enter: 'none' }));
  return paper(els, y[1] + (o.xName ? 36 : 22), minus(`${nm[0]}（${A.n}個）と ${nm[1]}（${B.n}個）のデータを、同じ数直線に点で表した図`));
}

/** くらべた結果の表。win は、その行でよいほう（0 か 1。null は同じ） */
export function scoreFig(nm: readonly [string, string], rows: readonly { name: string; a: string; b: string; win: 0 | 1 | null }[], upto: number = rows.length): Scene {
  const rh = 30,
    c0 = 96,
    w = (PW - c0) / 2;
  const cell = (s: string, on: boolean, pen: Pen): { v: string; pen?: Pen; bold?: boolean } => (on ? { v: `!{${s}}`, pen, bold: true } : { v: s });
  const sh = sheet(
    [
      { key: 'c', head: '', w: c0, cells: rows.map((r) => r.name) },
      { key: 'a', head: wd(nm[0]), w, pen: 'a', cells: rows.map((r, i) => (i < upto ? cell(r.a, r.win === 0, 'a') : null)) },
      { key: 'b', head: wd(nm[1]), w, pen: 'b', cells: rows.map((r, i) => (i < upto ? cell(r.b, r.win === 1, 'b') : null)) },
    ],
    rows.length,
    { rh, hh: 24, size: 15 },
  );
  return paper(sh.els, sh.h + 2, minus(`くらべる表。${rows.slice(0, upto).map((r) => `${r.name}は ${nm[0]} が ${r.a}、${nm[1]} が ${r.b}`).join('、')}`.replace(/["']/g, '')));
}

/* ---- 種類ごとの人数（質的データ） ---- */

/** 1人1枚のカードを出せる人数の上限。これより多いときは、棒だけにする */
export const CARD_MAX = 40;
export interface CatO {
  /** cards ばらばらのカード、stack 種類ごとに積んだカード、bars 棒グラフ、band 帯グラフ */
  as: 'cards' | 'stack' | 'bars' | 'band';
  /** カードのならび順（人 → 種類の番号） */
  who: readonly number[];
}
export function catFig(names: readonly string[], f: readonly number[], o: CatO): Scene {
  const N = f.reduce((a, b) => a + b, 0),
    els: El[] = [];
  const PENS: Pen[] = ['a', 'b', 'c', 'd', 'e', 'g'];
  const n = f.length,
    word = (i: number): string => wd(names[i]);
  const small = N <= CARD_MAX;
  if (o.as === 'cards') {
    if (!small) {
      /* 人数が多いときは、数えた結果の表から始める */
      const w = PW / n,
        rh = 32;
      f.forEach((v, i) => {
        els.push(boxAt(`h${i}`, w * i, 6, w, rh, { pen: 'g', fill: 0.16, w: 1.2, enter: 'none' }), boxAt(`v${i}`, w * i, 6 + rh, w, rh, { pen: 'g', w: 1.2, enter: 'none' }));
        els.push(txt(`cl${i}`, at(w * (i + 0.5), 6 + rh / 2), word(i), { size: Math.min(13.5, (w - 5) / em(word(i))), enter: 'none' }), txt(`cn${i}`, at(w * (i + 0.5), 6 + rh * 1.5), String(v), { size: 15, enter: 'none' }));
      });
      return paper(els, 76, `種類ごとの人数の表。${names.slice(0, n).map((s, i) => `${s} ${f[i]}人`).join('、')}`);
    }
    const per = N > 24 ? 8 : 6,
      gap = 4,
      cw = (PW - gap * (per - 1)) / per,
      ch = 24;
    o.who.forEach((k, i) => {
      const x = (i % per) * (cw + gap),
        y = 4 + Math.floor(i / per) * (ch + gap);
      els.push(poly(`d${i}`, rectP(x, y, cw, ch), { pen: 'a', fill: 0.14, w: 1.3, enter: 'fade' }), txt(`n${i}`, at(x + cw / 2, y + ch / 2), word(k), { size: Math.min(13, (cw - 5) / em(word(k))) }));
    });
    return paper(els, 4 + Math.ceil(N / per) * (ch + gap) + 2, `1人ずつの答えのカード ${N}枚`);
  }
  if (o.as === 'band') {
    let x = 0;
    f.forEach((v, i) => {
      const w = (PW * v) / N;
      els.push(poly(`c${i}`, [at(x, 86), at(x, 44), at(x + w, 44), at(x + w, 86)], { pen: PENS[i], fill: 0.32, w: 1.8, enter: 'fade', ...(v ? {} : { o: 0 }) }));
      const s = Math.min(13, (w - 4) / em(word(i)));
      if (v && s >= 9) els.push(txt(`cl${i}`, at(x + w / 2, 57), word(i), { size: s, bold: true, pen: PENS[i] }));
      const pc = `${Math.round((v * 100) / N)}%`;
      if (v && w > em(pc) * 12 + 2) els.push(txt(`cn${i}`, at(x + w / 2, s >= 9 ? 74 : 65), pc, { size: 12.5 }));
      x += w;
    });
    els.push(...brace('all', 0, PW, 38, '"全体"100%', { up: true, size: 13 }));
    [0, 25, 50, 75, 100].forEach((p, i) => els.push(seg(`t${i}`, at((PW * p) / 100, 88), at((PW * p) / 100, 94), { pen: 'g', w: 1.4, enter: 'none' }), txt(`tn${i}`, at(clamp((PW * p) / 100, 9, PW - 14), 104), String(p), { size: 11.5, pen: 'g', enter: 'none' })));
    return paper(els, 118, `帯グラフ。${names.slice(0, n).map((s, i) => `${s} ${Math.round((f[i] * 100) / N)}パーセント`).join('、')}`);
  }
  /* 棒（カードを積んだ形・棒グラフ） */
  const h = 206,
    max = topOf(Math.max(...f));
  const { els: ax, g } = axes({ lo: 0, hi: n, max, h, ticks: [], yName: '（人）' });
  els.push(...ax);
  const cw = (g.R - g.L) / n,
    bw = Math.min(44, cw * 0.62),
    uh = (g.base - g.top) / max;
  f.forEach((v, i) => {
    const cx = g.L + cw * (i + 0.5);
    if (o.as === 'stack') {
      let j = 0;
      o.who.forEach((k, id) => {
        if (k !== i) return;
        els.push(poly(`d${id}`, rectP(cx - bw / 2 + 1, g.base - (j + 1) * uh + 0.8, bw - 2, uh - 1.6), { pen: PENS[i], fill: 0.24, w: 1.2, enter: 'fade' }));
        j++;
      });
    } else els.push(poly(`c${i}`, [at(cx - bw / 2, g.base), at(cx - bw / 2, g.y(v)), at(cx + bw / 2, g.y(v)), at(cx + bw / 2, g.base)], { pen: PENS[i], fill: 0.32, w: 1.8, enter: 'fade' }));
    els.push(txt(`cl${i}`, at(cx, g.base + 13), word(i), { size: Math.min(12.5, (cw - 4) / em(word(i))), pen: 'k', enter: 'none' }), txt(`cn${i}`, at(cx, g.y(v) - 9), String(v), { size: 13, bold: true, pen: PENS[i] }));
  });
  return paper(els, h - 12, `種類ごとの人数を、棒の高さで表した図。${names.slice(0, n).map((s, i) => `${s} ${f[i]}人`).join('、')}`);
}

/* ---- 時間の順にならんだ値（折れ線グラフ） ---- */

export function seriesFig(names: readonly string[], v: readonly number[], o: { as: 'cards' | 'dots' | 'line'; u: string; txt: (i: number) => string }): Scene {
  const n = v.length,
    els: El[] = [];
  if (o.as === 'cards') {
    const per = n > 8 ? 6 : Math.min(n, 5),
      gap = 4,
      cw = (PW - gap * (per - 1)) / per;
    v.forEach((_, i) => {
      const x = (i % per) * (cw + gap),
        y = 4 + Math.floor(i / per) * 46;
      els.push(poly(`d${i}`, rectP(x, y, cw, 42), { pen: 'a', fill: 0.12, w: 1.3, enter: 'fade' }), txt(`k${i}`, at(x + cw / 2, y + 11), wd(names[i]), { size: 11.5, pen: 'g' }), txt(`n${i}`, at(x + cw / 2, y + 29), o.txt(i), { size: Math.min(14.5, (cw - 6) / em(o.txt(i))) }));
    });
    return paper(els, 4 + Math.ceil(n / per) * 46 + 2, minus(`時間の順の値。${v.map((_, i) => `${names[i]} ${o.txt(i)}`).join('、')}`));
  }
  const lo = Math.min(...v),
    hi = Math.max(...v);
  const base = lo < 0 || lo < (hi - lo) * 1.5 ? Math.min(0, lo) : lo - (hi - lo || 1) * 0.3;
  const st = Math.max(niceStep(hi - base || 1, 6), 1e-6),
    b0 = Math.floor(base / st + 1e-9) * st,
    top = Math.ceil(hi / st + 1e-9) * st || 1,
    L = 36,
    h = 200,
    B = 34,
    Tp = 24;
  const X = (i: number): number => L + ((i + 0.5) / n) * (PW - L - 6),
    Y = (q: number): number => h - B - ((q - b0) / (top - b0 || 1)) * (h - Tp - B);
  for (let i = 0; b0 + i * st <= top + 1e-9; i++) {
    const q = Math.round((b0 + i * st) * 1e6) / 1e6;
    els.push(seg(`gy${i}`, at(L, Y(q)), at(PW - 4, Y(q)), { pen: 'g', w: 0.8, o: q === 0 ? 0.9 : 0.4, enter: 'none' }), txt(`yn${i}`, at(L - 5, Y(q)), nMx(q, true), { size: 11.5, pen: 'g', anchor: 'r', enter: 'none' }));
  }
  const every = Math.max(1, Math.ceil((Math.max(...names.slice(0, n).map((s) => em(wd(s)))) * 11 + 3) / ((PW - L - 6) / n)));
  v.forEach((_, i) => i % every === 0 && els.push(txt(`k${i}`, at(X(i), h - B + 13), wd(names[i]), { size: 11, pen: 'g', enter: 'none' })));
  els.push(seg('ay', at(L, h - B), at(L, 14), { w: 1.8, enter: 'none' }), seg('ax', at(L, h - B), at(PW - 2, h - B), { w: 1.8, enter: 'none' }), txt('yname', at(2, 7), wd(`（${o.u}）`), { size: 12, anchor: 'l', enter: 'none' }));
  if (o.as === 'line') for (let i = 1; i < n; i++) els.push(seg(`l${i}`, at(X(i - 1), Y(v[i - 1])), at(X(i), Y(v[i])), { pen: 'b', w: 2.6 }));
  v.forEach((q, i) => els.push(poly(`d${i}`, roundP(X(i), Y(q), 4.4), { pen: 'b', fill: 0.85, w: 1, enter: 'fade' })));
  return paper(els, h - 8, minus(`${o.as === 'line' ? '折れ線グラフ' : '点を打ったグラフ'}。${v.map((_, i) => `${names[i]} ${o.txt(i)}`).join('、')}`));
}

/* ---- 質的データと量的データのちがい ---- */

/** 答えのカードを、2つの箱に分けた図 */
export function typeFig(): Scene {
  const bw = 158;
  const box = (i: number, head: string, cards: readonly string[], foot: string, pen: Pen): El[] => {
    const x = i * (PW - bw),
      c = x + bw / 2;
    return [
      boxAt(`b${i}`, x, 1, bw, 150, { pen, fill: 0.07, w: 1.6 }),
      txt(`h${i}`, at(c, 17), wd(head), { size: 15, bold: true, pen }),
      ...cards.flatMap((s, j) => [boxAt(`c${i}${j}`, x + 18, 33 + j * 30, bw - 36, 25, { pen, fill: 0.16, w: 1.2 }), txt(`t${i}${j}`, at(c, 45.5 + j * 30), s, { size: 13.5 })]),
      txt(`f${i}`, at(c, 137), wd(foot), { size: 13, bold: true }),
    ];
  };
  return paper(
    [...box(0, '質的データ', ['"カレー"', '"自転車で通学"', '"背番号"7'], '種類や名前', 'b'), ...box(1, '量的データ', ['"身長"152"cm"', '"通学"20"分"', '"テスト"75"点"'], '大きさ（量）', 'a')],
    153,
    '質的データの例は、カレー・自転車で通学・背番号7。量的データの例は、身長152cm・通学20分・テスト75点',
  );
}

/* ---- 2本の帯（起こった割合をくらべる） ---- */

export interface Band {
  name: string;
  /** ためした回数・起こった回数 */
  n: number;
  h: number;
  /** 帯の右に書く相対度数 */
  rel?: string;
}
/** 帯の長さは、same なら同じ（全体を1とみる）、そうでなければ回数に合わせる */
export function bandsFig(bs: readonly Band[], o: { same: boolean; u: string; hot?: number }): Scene {
  const max = Math.max(...bs.map((b) => b.n)),
    W = PW - 4,
    els: El[] = [];
  bs.forEach((b, i) => {
    const y = 24 + i * 78,
      w = o.same ? W : Math.max(24, (W * b.n) / max),
      p = b.n ? (w * b.h) / b.n : 0,
      pen: Pen = i ? 'b' : 'a';
    els.push(txt(`nm${i}`, at(2, y - 13), wd(b.name), { size: 13.5, bold: true, pen, anchor: 'l', enter: 'none' }));
    els.push(poly(`h${i}`, [at(2, y), at(2 + p, y), at(2 + p, y + 28), at(2, y + 28)], { pen, fill: 0.42, w: 1.6, enter: 'fade', ...(o.hot === i ? { hot: true } : {}) }));
    els.push(poly(`r${i}`, [at(2 + p, y), at(2 + w, y), at(2 + w, y + 28), at(2 + p, y + 28)], { pen: 'g', fill: 0.1, w: 1.6, enter: 'fade' }));
    const s = `${b.h}"${o.u}"`,
      sw = em(s) * 13;
    /* 色の部分がせまければ、そのとなりへ。帯そのものが短ければ、帯の外へ出す */
    const x = p > sw + 6 ? 2 + p / 2 : (w < p + sw + 12 ? 2 + w : 2 + p) + sw / 2 + 6;
    /* 色のこい帯の中では、数を黒で書く（同じ色どうしだと読みにくいので） */
    els.push(txt(`hv${i}`, at(Math.min(PW - sw / 2 - 2, x), y + 14), s, { size: 13, bold: true, ...(o.hot === i && p > sw + 6 ? {} : { pen }) }));
    els.push(txt(`nv${i}`, at(PW - 2, y - 13), o.same ? `"${b.n}${o.u}を1とみる"` : `"全部で"${b.n}"${o.u}"`, { size: 12.5, anchor: 'r', pen: 'g' }));
    if (b.rel) els.push(txt(`rv${i}`, at(clamp(2 + p, 34, PW - 34), y + 42), b.rel, { size: 14.5, bold: true, pen }));
  });
  return paper(els, 24 + bs.length * 78 - 26, bs.map((b) => `${b.name}は ${b.n}${o.u}のうち ${b.h}${o.u}`).join('、'));
}

/* ---- 100日のマス（降水確率の意味） ---- */

/** 似た天気の日 100日を、小さなマスで表す。mixed なら、雨の日がばらばらにまざっている */
export function daysFig(p: number, o: { mixed: boolean; label?: boolean }): Scene {
  const per = 20,
    g = 3,
    s = (PW - g * (per - 1)) / per,
    k = Math.round(p * 100),
    els: El[] = [];
  /* 雨の日の場所：mixed のときは、順番をまぜる（7 とびに数えると、かたよらずに散らばる） */
  const rank = (i: number): number => (o.mixed ? (i * 37 + 11) % 100 : Math.floor(i / per) + (i % per) * 5);
  for (let i = 0; i < 100; i++) {
    const x = (i % per) * (s + g),
      y = 26 + Math.floor(i / per) * (s + g),
      wet = rank(i) < k;
    els.push(boxAt(`y${i}`, x, y, s, s, { pen: wet ? 'a' : 'g', fill: wet ? 0.55 : 0.1, w: 1, enter: 'fade' }));
  }
  const h = 26 + 5 * (s + g);
  els.push(txt('t', at(PW / 2, 10), '"似た天気の日が"100"日あったら"', { size: 13, bold: true, enter: 'none' }));
  if (o.label) els.push(...brace('w', 0, Math.max(s, (Math.ceil(k / 5) || 1) * (s + g) - g), h + 1, `"雨の日 およそ"${k}"日"`, { pen: 'a', size: 14 }));
  return paper(els, h + (o.label ? 24 : 2), `100日を表す 100個のマス。そのうち ${k}個に色がついていて、雨の日を表す`);
}

/* ---- サイズごとの売れた数・仕入れる数 ---- */

export interface StockO {
  /** 相対度数・計算した数・仕入れる数を、何番めまで書いたか */
  rel?: string[];
  calc?: string[];
  buy?: string[];
  hot?: number[];
  tot?: { rel?: string; calc?: string; buy?: string };
}
export function stockFig(sz: readonly string[], f: readonly number[], N: number, n: string, o: StockO = {}): Scene {
  const k = sz.length,
    fill = (a: string[] | undefined, t?: string): (string | { v: string; bold: boolean } | null)[] => [...sz.map((_, i) => a?.[i] ?? null), t ? { v: t, bold: true } : null];
  const cw = 70,
    rest = PW - cw,
    rh = clamp((206 - 22) / (k + 1), 17, 27);
  const sh = sheet(
    [
      { key: 'c', head: '"サイズ（cm）"', w: cw, cells: [...sz, '合計'] },
      { key: 'f', head: '"売れた数"', w: rest * 0.23, pen: 'a', cells: [...f.map(String), { v: String(N), bold: true, pen: 'k' }] },
      { key: 'r', head: '相対度数', w: rest * 0.23, pen: 'c', cells: fill(o.rel, o.tot?.rel) },
      { key: 'm', head: '"計算した数"', w: rest * 0.27, cells: fill(o.calc, o.tot?.calc) },
      { key: 'b', head: '"仕入れる数"', w: rest * 0.27, pen: 'b', cells: [...sz.map((_, i) => (o.buy?.[i] ? { v: o.buy[i], pen: 'b' as Pen, bold: true } : null)), o.tot?.buy ? { v: o.tot.buy, bold: true, pen: 'k' } : null] },
    ],
    k + 1,
    { rh, hh: 22, foot: true, hot: Object.fromEntries((o.hot ?? []).map((i) => [i, 'b' as Pen])), size: Math.min(14, rh * 0.62) },
  );
  return paper(sh.els, sh.h + 2, `サイズごとの表。${sz.map((s, i) => `${s}cm は ${f[i]}${n}`).join('、')}`);
}
/** サイズごとに売れた数の棒グラフ */
export function sizeBars(sz: readonly string[], f: readonly number[], n: string, o: { hot?: number[] } = {}): Scene {
  const h = 200,
    k = sz.length,
    max = topOf(Math.max(...f)),
    { els, g } = axes({ lo: 0, hi: k, max, h, ticks: [], yName: `（${n}）`, xName: '（cm）' }),
    cw = (g.R - g.L) / k,
    bw = Math.min(36, cw * 0.66),
    out: El[] = [...els];
  f.forEach((v, i) => {
    const cx = g.L + cw * (i + 0.5),
      hit = o.hot?.includes(i);
    out.push(poly(`b${i}`, [at(cx - bw / 2, g.base), at(cx - bw / 2, g.y(v)), at(cx + bw / 2, g.y(v)), at(cx + bw / 2, g.base)], { pen: hit ? 'b' : 'a', fill: hit ? 0.42 : 0.24, w: 1.7, enter: 'fade' }));
    out.push(txt(`bn${i}`, at(cx, g.y(v) - 9), String(v), { size: Math.min(12.5, (cw - 2) / em(String(v))), bold: true }), txt(`bl${i}`, at(cx, g.base + 13), sz[i], { size: Math.min(12, (cw - 3) / em(sz[i])), pen: 'g', enter: 'none' }));
  });
  return paper(out, h - 4, `サイズごとに売れた数の棒グラフ。${sz.map((s, i) => `${s}cm は ${f[i]}${n}`).join('、')}`);
}

/* ---- ためした結果の表（回数・起こった回数・相対度数） ---- */

export function trialTable(n: readonly number[], h: readonly number[], rel: readonly (string | null)[], o: { u: string; hd: string; hot?: number }): Scene {
  const m = n.length,
    c0 = clamp(em(wd(o.hd)) * 13.5 + 14, 74, 90),
    w = (PW - c0) / m,
    rh = 32,
    els: El[] = [];
  const row = (id: string, y: number, head: string, vs: readonly (string | null)[], pen?: Pen): void => {
    els.push(txt(`${id}h`, at(c0 / 2, y + rh / 2), wd(head), { size: Math.min(12.5, (c0 - 6) / em(wd(head))), ...(pen ? { pen, bold: true } : {}), enter: 'none' }));
    vs.forEach((v, i) => v && els.push(txt(`${id}${i}`, at(c0 + w * (i + 0.5), y + rh / 2), v, { size: Math.min(14, (w - 3) / em(v)), ...(pen ? { pen, bold: true } : {}) })));
  };
  els.push(boxAt('hd', 0, 4, c0, rh * 3, { pen: 'g', fill: 0.16, line: false, enter: 'none' }));
  if (o.hot !== undefined) els.push(boxAt('on', c0 + w * o.hot, 4, w, rh * 3, { pen: 'c', fill: 0.18, line: false }));
  for (let r = 0; r <= 3; r++) els.push(seg(`l${r}`, at(0, 4 + rh * r), at(PW, 4 + rh * r), { pen: 'g', w: r % 3 ? 1 : 1.5, enter: 'none' }));
  [0, c0, ...n.map((_, i) => c0 + w * (i + 1))].forEach((x, i, a) => els.push(seg(`v${i}`, at(x, 4), at(x, 4 + rh * 3), { pen: 'g', w: i === 0 || i === a.length - 1 ? 1.5 : 1, enter: 'none' })));
  row('n', 4, `${o.u}`, n.map(String));
  row('h', 4 + rh, o.hd, h.map(String), 'a');
  row('r', 4 + rh * 2, '相対度数', rel, 'c');
  return paper(els, rh * 3 + 8, `ためした結果の表。${n.map((x, i) => `${x}のうち ${h[i]}`).join('、')}`);
}

/* ---- データに合わせて、階級を決める ---- */

/** 4〜7 個くらいの階級になる、きりのよい幅を選ぶ */
export function autoTab(D: Data): { lo: Rat; w: Rat } {
  const vs = D.v.map(qnum),
    lo = Math.min(...vs),
    hi = Math.max(...vs),
    m = 10 ** D.dp;
  let best = { lo: Q(0), w: Q(1), k: 99 };
  for (const p of [1, 10, 100, 1000])
    for (const b of [1, 2, 5]) {
      /* 小数のデータなら、幅も小数にする（0.5 など） */
      const w = (b * p) / m,
        a = Math.floor(lo / w + 1e-9) * w,
        k = Math.floor((hi - a) / w + 1e-9) + 1;
      if (k >= 2 && Math.abs(k - 5) < Math.abs(best.k - 5)) best = { lo: Q(Math.round(a * m), m), w: Q(b * p, m), k };
    }
  return { lo: best.lo, w: best.w };
}
/** 相対度数の折れ線の「広がり」：度数のある階級の数 */
export const wide = (T: Tab): number => {
  const on = T.f.map((f, i) => (f ? i : -1)).filter((i) => i >= 0);
  return on.length ? on[on.length - 1] - on[0] + 1 : K(T);
};
