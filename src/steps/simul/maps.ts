/* この単元の、タイルいがいの図。画面には依存しない。
 *   ・解の表（x と y の値の組をならべる）、2つの表（①の解と②の解から、共通の組をさがす）、組と式の○×の表
 *   ・1つの直線のグラフ（二元一次方程式の解は、直線の上にならぶ）
 *   ・3本の同じ長さの帯（A＝B＝C）、比例式の外がわと内がわ、比の帯
 *   ・式の流れ図（解が分かっている式・a と b のある式を、どの順に使うか） */
import type { Rat } from '../../core/rational.ts';
import { PW, at, boxAt, paper, table, type Cell } from '../../figure/chart.ts';
import { planeFor } from '../../figure/graph.ts';
import { curve, seg, txt, type El, type P2, type Pen, type Scene } from '../../figure/scene.ts';
import type { StepOpt } from '../../kit/build.ts';
import { EQ_PEN, ptMx } from '../../kit/simul.ts';
import { mWidth, mx } from '../../math/m.ts';
import { qnum } from '../../math/num.ts';

type Move = Pick<StepOpt, 'fig' | 'tween' | 'ms'>;

/** 図を上下にならべる。上は動きつき（タイルの図）でもよい。下は、上の図の高さを受けとって作る */
export function pile(top: Move, low: (y: number) => { els: El[]; h: number }, alt: string, gap: number = 8): Move {
  const h1 = -top.fig!.view.y0;
  const b = low(h1 + gap);
  const join = (s: Scene): Scene => paper([...s.els, ...b.els], b.h, alt);
  return { fig: join(top.fig!), ...(top.tween ? { tween: (t: number) => join(top.tween!(t)) } : {}), ...(top.ms ? { ms: top.ms } : {}) };
}

/* ---- 解の表 ---- */

export interface Col {
  x: string;
  y?: string | null;
  /** ○ か × */
  ok?: boolean;
  /** 塗る色 */
  fill?: Pen;
}
export interface SolOpt {
  /** 左上の y（px） */
  y?: number;
  /** いま調べている列（わくがつく） */
  cur?: number;
  /** ○× の行を出すか */
  mark?: boolean;
  names?: readonly [string, string];
  /** ますの数（列の幅を、はじめからそろえておく） */
  n?: number;
  id?: string;
}
/** x と y の値の組の表。cur の列には赤いわくがつき、次の図でとなりの列へすべる */
export function solTable(cols: readonly Col[], o: SolOpt = {}): { els: El[]; h: number } {
  const id = o.id ?? 's',
    n = Math.max(o.n ?? 0, cols.length),
    [u, w] = o.names ?? ['x', 'y'];
  const col = (f: (c: Col) => Cell | string | null): (Cell | string | null)[] => Array.from({ length: n }, (_, i) => (cols[i] ? f(cols[i]) : null));
  const paint = (c: Col): Partial<Cell> => (c.fill ? { fill: c.fill } : {});
  const rows: (Cell | string | null)[][] = [
    [{ v: u, pen: 'a', bold: true }, ...col((c) => ({ v: c.x, ...paint(c) }))],
    [{ v: w, pen: 'c', bold: true }, ...col((c) => (c.y === undefined ? null : { v: c.y ?? '−', ...paint(c), ...(c.ok === false ? { pen: 'g' as Pen } : {}) }))],
  ];
  if (o.mark) rows.push([{ v: '"解"', pen: 'g' }, ...col((c) => (c.ok === undefined ? null : { v: c.ok ? '○' : '×', pen: c.ok ? 'c' : 'e', bold: true, ...paint(c) }))]);
  const tall = cols.some((c) => (c.y ?? '').includes('[') || c.x.includes('['));
  const t = table(id, rows, { head: 'col', y: o.y ?? 0, rowH: tall ? 34 : 27, size: 14.5, cols: [0.9, ...Array.from({ length: n }, () => 1)] });
  const els = [...t.els];
  if (o.cur !== undefined) {
    const [x, y, cw, ch] = t.cell(0, o.cur + 1);
    els.push(boxAt(`${id}cur`, x + 0.5, y + 0.5, cw - 1, ch * rows.length - 1, { pen: 'e', w: 2.6, hot: true }));
  }
  return { els, h: t.h };
}

/** ①の表と②の表を、上下にならべる。pick の列を、2つの表をつらぬくわくで囲む */
export function twoTables(a: { name: string; cols: readonly Col[] }, b: { name: string; cols: readonly Col[] }, o: { pick?: number; cur?: 0 | 1; alt: string }): Scene {
  const els: El[] = [],
    names: El[] = [];
  let y = 0;
  const tops: number[] = [];
  let last = { x: 0, w: 0, y: 0 };
  [a, b].forEach((s, i) => {
    const pen = EQ_PEN[i];
    const dim = o.cur !== undefined && o.cur !== i ? { o: 0.35 } : {};
    /* 式の名前は、最後に（わくの線より上に）描く。わくの線が、字と重ならないように */
    names.push(txt(`n${i}`, at(2, y + 9), s.name, { size: 14, anchor: 'l', pen, bold: true, box: true, ...dim }));
    const t = solTable(s.cols, { y: y + 20, id: `t${i}` });
    els.push(...t.els.map((e) => (o.cur !== undefined && o.cur !== i ? { ...e, o: 0.35 } : e)));
    tops.push(y + 20);
    y = t.h + 14;
    if (o.pick !== undefined) {
      const n = s.cols.length + 0.9,
        w = PW / n;
      last = { x: w * (0.9 + o.pick), w, y: t.h };
    }
  });
  if (o.pick !== undefined) els.push(boxAt('pick', last.x - 1, tops[0] - 2, last.w + 2, last.y - tops[0] + 4, { pen: 'e', w: 3, hot: true, enter: 'fade' }));
  return paper([...els, ...names], y - 14 + 4, o.alt);
}

/** 組（ア・イ・ウ）と、①②に入れたときの○×の表 */
export function pickTable(rows: readonly { name: string; pair: string; ok: readonly [boolean | undefined, boolean | undefined]; fill?: Pen; o?: number }[], o: { cur?: readonly [number, number]; alt: string }): Scene {
  const mk = (b: boolean | undefined): Cell | null => (b === undefined ? null : { v: b ? '○' : '×', pen: b ? 'c' : 'e', bold: true });
  const t = table(
    'k',
    [
      [null, { v: '(x, y)' }, { v: '"①"', pen: EQ_PEN[0] }, { v: '"②"', pen: EQ_PEN[1] }],
      ...rows.map((r) => {
        const f = r.fill ? { fill: r.fill } : {};
        const c = (x: Cell | null): Cell | null => (x ? { ...x, ...f } : null);
        return [c({ v: `"${r.name}"`, bold: true }), c({ v: r.pair }), c(mk(r.ok[0])), c(mk(r.ok[1]))];
      }),
    ],
    { head: 'row', rowH: 34, size: 16, cols: [0.7, 1.5, 1, 1] },
  );
  /* もう解でないと分かった組は、うすくする */
  const els = t.els.map((e) => {
    const m = /^k-(\d+)-/.exec(e.id);
    const r = m ? rows[Number(m[1]) - 1] : undefined;
    return r?.o !== undefined ? { ...e, o: r.o } : e;
  });
  if (o.cur) {
    const [x, y, w, h] = t.cell(o.cur[0] + 1, o.cur[1] + 2);
    els.push(boxAt('cur', x + 1, y + 1, w - 2, h - 2, { pen: 'e', w: 2.6, hot: true }));
  }
  return paper(els, t.h, o.alt);
}

/* ---- 二元一次方程式のグラフ ---- */

/** 解の組を点でとる。line をつけると、点を通る直線も引く */
export function dotsFig(s: readonly [Rat, Rat, Rat], pts: readonly (readonly [Rat, Rat])[], o: { line?: boolean; hot?: number; h?: number; alt: string; names?: boolean }): Scene {
  const ps = pts.map(([x, y]): P2 => [qnum(x), qnum(y)]);
  /* 右はしの点の名前が、軸の名前「x」と重ならないように、右を少し広くとる */
  const xs = ps.map((p) => p[0]),
    room = Math.max(...xs) + Math.max(2, (Math.max(...xs, 0) - Math.min(...xs, 0)) * 0.28);
  const g = planeFor([...ps, [room, 0]], { least: 8, h: o.h ?? 230 });
  const k = -qnum(s[0]) / qnum(s[1]),
    m = qnum(s[2]) / qnum(s[1]);
  return g.scene(
    [
      ...(o.line ? g.line('L', k, m, { pen: 'd', w: 2.4 }) : []),
      ...pts.flatMap(([x, y], i) => g.pt(`P${i}`, ps[i], o.names && i % Math.ceil(pts.length / 4) === 0 ? ptMx(x, y) : '', { pen: 'c', r: 5, hot: o.hot === i, dx: 8, dy: -10, anchor: 'l' })),
    ],
    o.alt,
  );
}

/* ---- A＝B＝C ---- */

/** 3本の同じ長さの帯。pairs の組を、右がわの①②のかぎで結ぶ */
export function threeBars(vs: readonly [string, string, string], o: { pairs?: readonly (readonly [number, number])[]; hot?: number; alt: string }): Scene {
  const X = 30,
    W = 216,
    H = 30,
    GAP = 11;
  const els: El[] = [];
  const top = 6,
    y = (i: number): number => top + i * (H + GAP);
  /* 両はしの点線で「長さが同じ」を見せる */
  els.push(seg('eL', at(X, top - 4), at(X, y(2) + H + 4), { dash: true, pen: 'g', w: 1.3, enter: 'none' }), seg('eR', at(X + W, top - 4), at(X + W, y(2) + H + 4), { dash: true, pen: 'g', w: 1.3, enter: 'none' }));
  vs.forEach((v, i) => {
    const num = !/[a-z]/.test(v);
    const size = Math.min(16, (16 * (W - 14)) / (mWidth(mx(v)) * 16));
    els.push(txt(`n${i}`, at(X - 15, y(i) + H / 2), 'ABC'[i], { size: 15, pen: 'g', bold: true, enter: 'none' }), boxAt(`b${i}`, X, y(i), W, H, { pen: num ? 'b' : 'a', fill: num ? 0.2 : 0.12, w: 1.8, enter: 'none', ...(o.hot === i ? { hot: true } : {}) }), txt(`v${i}`, at(X + W / 2, y(i) + H / 2), v, { size, enter: 'none' }));
  });
  /* はばのせまい組を内がわに、広い組を外がわに。同じ帯から2本出るときは、少し上下にずらす */
  const ps = o.pairs ?? [];
  const wide = ps.length > 1 && ps[0][1] - ps[0][0] > ps[1][1] - ps[1][0] ? 0 : 1;
  ps.forEach(([a, b], n) => {
    const outer = ps.length > 1 && n === wide,
      q = ps[n ? 0 : 1];
    const off = (i: number): number => (!q || !q.includes(i) ? 0 : (i === a) === (i === q[0]) ? (outer === (i === a) ? -5 : 5) : i === a ? 5 : -5);
    const x = X + W + 6 + (outer ? 34 : 0),
      ya = y(a) + H / 2 + off(a),
      yb = y(b) + H / 2 + off(b),
      pen = EQ_PEN[n];
    els.push(
      curve(`k${n}`, [at(X + W + 3, ya), at(x + 8, ya), at(x + 8, yb), at(X + W + 3, yb)], { pen, w: 2.6 }),
      txt(`t${n}`, at(x + 9, (ya + yb) / 2), n ? '"②"' : '"①"', { size: 16, pen, bold: true, box: true }),
    );
  });
  return paper(els, y(2) + H + 6, o.alt);
}

/* ---- 比例式 ---- */

const bow = (id: string, x1: number, x2: number, y: number, dy: number, pen: Pen, hot: boolean): El =>
  curve(
    id,
    Array.from({ length: 21 }, (_, i) => {
      const t = i / 20;
      return at(x1 + (x2 - x1) * t, y + dy * 4 * t * (1 - t));
    }),
    { pen, w: 2.6, hot },
  );
/** A：B＝C：D。外がわどうし（上の弓）と、内がわどうし（下の弓）を結ぶ */
export function ratioFig(vs: readonly [string, string, string, string], o: { arcs?: boolean; alt: string }): Scene {
  const size = 17,
    ws = vs.map((v) => mWidth(mx(v)) * size + 18);
  const gaps = [18, 26, 18];
  const total = ws.reduce((a, b) => a + b, 0) + gaps.reduce((a, b) => a + b, 0);
  const k = Math.min(1, (PW - 8) / total);
  let x = (PW - total * k) / 2;
  const Y = o.arcs ? 40 : 14,
    H = 32;
  const els: El[] = [],
    mid: number[] = [];
  vs.forEach((v, i) => {
    const w = ws[i] * k,
      out = i === 0 || i === 3,
      pen: Pen = o.arcs ? (out ? 'd' : 'e') : 'g';
    els.push(boxAt(`r${i}`, x, Y, w, H, { pen, fill: 0.13, w: 1.8, enter: 'none' }), txt(`q${i}`, at(x + w / 2, Y + H / 2), v, { size: size * k, enter: 'none' }));
    mid.push(x + w / 2);
    x += w;
    if (i < 3) {
      els.push(txt(`o${i}`, at(x + (gaps[i] * k) / 2, Y + H / 2), i === 1 ? '=' : ':', { size: 19 * k, enter: 'none' }));
      x += gaps[i] * k;
    }
  });
  if (o.arcs) els.push(bow('out', mid[0], mid[3], Y - 2, -30, 'd', true), bow('in', mid[1], mid[2], Y + H + 2, 20, 'e', true), txt('outT', at((mid[0] + mid[3]) / 2, Y - 32), '×', { size: 17, pen: 'd', bold: true, box: true }), txt('inT', at((mid[1] + mid[2]) / 2, Y + H + 22), '×', { size: 17, pen: 'e', bold: true, box: true }));
  return paper(els, o.arcs ? Y + H + 34 : Y + H + 14, o.alt);
}
/** x：y＝m：n を、同じ大きさのますで見せる帯。both なら、x を n 本・y を m 本ならべて、長さがそろうところ */
export function ratioBars(m: number, n: number, o: { both?: boolean; alt: string; vars?: readonly [string, string] }): Scene {
  const [u, w] = o.vars ?? ['x', 'y'];
  const L = 34,
    room = PW - L - 6,
    c = room / (o.both ? m * n : Math.max(m, n) * 1.4);
  const row = (id: string, y: number, k: number, copies: number, pen: Pen, name: string): El[] => [
    txt(`${id}n`, at(L - 8, y + 13), name, { size: 16, anchor: 'r', pen }),
    ...Array.from({ length: copies }, (_, j) => boxAt(`${id}b${j}`, L + j * k * c, y, k * c, 26, { pen, fill: 0.2, w: 2 })),
    ...Array.from({ length: copies * k }, (_, i) => i)
      .filter((i) => i % k)
      .map((i) => seg(`${id}s${i}`, at(L + i * c, y + 3), at(L + i * c, y + 23), { pen, w: 1, o: 0.6 })),
  ];
  const els = [...row('A', 6, m, o.both ? n : 1, 'a', o.both ? `${n}${u}` : u), ...row('B', 44, n, o.both ? m : 1, 'c', o.both ? `${m}${w}` : w)];
  return paper(els, 76, o.alt);
}

/* ---- 式の流れ図（同じ解をもつ2組・解が③もみたす） ---- */

export interface FlowOpt {
  /** 式。ab は、a か b のある式 */
  eqs: readonly { tag: string; v: string; ab: boolean }[];
  /** 0 問題の形、1 a・b のない2つをえらぶ、2 左右に分ける、3 x と y が分かった、4 残りの式に入れる、5 a と b が分かった */
  at: 0 | 1 | 2 | 3 | 4 | 5;
  /** 分かった x・y、a・b（記法） */
  xy?: string;
  ab?: string;
  /** 4 で、x・y を入れたあとの式と、新しい番号 */
  then?: readonly { tag: string; v: string }[];
  /** 4 で、いま値を入れている式（a・b のある式の中での番号）。矢印がその式へ向く。省くと全部 */
  on?: number;
  /** 計算している途中の式。「？」の箱の中に書く（箱の中身が、1手ごとに答えへ近づいていく） */
  now?: string;
  alt: string;
}
/** 左に「先に解く式」、右に「あとで使う式」。上から下へ、使う順番に矢印がのびる */
export function flowFig(o: FlowOpt): Scene {
  const BW = 146,
    BH = 32,
    PX = [0, PW - BW],
    els: El[] = [];
  const split = o.at >= 2;
  const L = o.eqs.filter((e) => !e.ab),
    R = o.eqs.filter((e) => e.ab);
  const rowsN = Math.max(L.length, R.length);
  const posOf = (e: (typeof o.eqs)[number], i: number): [number, number] => {
    if (!split) return o.eqs.length === 4 ? [PX[i % 2 === 0 ? 0 : 1], i < 2 ? 0 : BH + 12] : [PX[i % 2], i < 2 ? 0 : BH + 12];
    const s = e.ab ? R : L;
    return [PX[e.ab ? 1 : 0], s.indexOf(e) * (BH + 8)];
  };
  o.eqs.forEach((e, i) => {
    const [x, y] = posOf(e, i);
    const pen: Pen = e.ab ? 'b' : 'a',
      lit = (o.at === 1 && !e.ab) || (o.at === 4 && e.ab && (o.on === undefined || o.on === R.indexOf(e))),
      dim = (o.at === 1 && e.ab) || (o.at === 2 && e.ab) || (o.at === 5 && !e.ab);
    const { tag, v } = o.at >= 4 && e.ab && o.then ? o.then[R.indexOf(e)] : e;
    const size = Math.min(14.5, (BW - 28) / mWidth(mx(v)));
    const op = dim ? { o: 0.4 } : {};
    els.push(
      boxAt(`e${i}`, x, y, BW, BH, { pen, fill: 0.12, w: 1.8, enter: 'none', ...op, ...(lit ? { hot: true } : {}) }),
      txt(`g${i}`, at(x + 13, y + BH / 2), `"${tag}"`, { size: 13, pen: 'g', enter: 'none', ...op }),
      txt(`v${i}`, at(x + 22 + (BW - 26) / 2, y + BH / 2), v, { size, enter: 'none', ...op }),
    );
  });
  const y1 = split ? rowsN * (BH + 8) - 8 : 2 * BH + 12;
  const yL = L.length * (BH + 8) - 8,
    yR = R.length * (BH + 8) - 8;
  let h = y1;
  const head = (id: string, x: number, y: number, v: string | undefined, pen: Pen, hot: boolean, now?: string): void => {
    const s = v ?? now;
    els.push(boxAt(`${id}b`, x, y, BW, BH, { pen, fill: v ? 0.26 : now ? 0.08 : 0.03, w: 2, dash: !v, ...(hot ? { hot: true } : {}) }), txt(`${id}v`, at(x + BW / 2, y + BH / 2), s ?? '"？"', { size: s ? Math.min(15.5, (BW - 10) / mWidth(mx(s))) : 15.5, bold: !!v, pen: v ? pen : now ? 'k' : 'g' }));
  };
  if (split) {
    const yy = y1 + 28;
    els.push(seg('aL', at(BW / 2, yL + 3), at(BW / 2, yy - 4), { ends: '>', pen: 'a', w: 2.6 }));
    head('xy', 0, yy, o.xy, 'a', o.at === 3, o.at === 2 ? o.now : undefined);
    if (o.at >= 4) {
      /* 分かった値を、a・b のある式へ */
      const to = o.at === 4 && o.on !== undefined ? o.on * (BH + 8) + BH / 2 : yR / 2;
      els.push(curve('aM', [at(BW + 2, yy + BH / 2), at(PW / 2, yy + BH / 2), at(PW / 2, to), at(PX[1] - 10, to)], { pen: 'a', w: 2.6 }), seg('aMh', at(PX[1] - 16, to), at(PX[1] - 2, to), { ends: '>', pen: 'a', w: 2.6 }));
      els.push(seg('aR', at(PX[1] + BW / 2, yR + 3), at(PX[1] + BW / 2, yy - 4), { ends: '>', pen: 'b', w: 2.6 }));
      head('ab', PX[1], yy, o.ab, 'b', o.at === 5, o.now);
    }
    h = yy + BH;
  }
  return paper(els, h + 3, o.alt);
}
