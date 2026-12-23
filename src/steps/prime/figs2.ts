/* 素因数分解の図（その2）：点をならべた長方形・ふるい・約数の表・時間の線・タイル・分ける図・段つみ。画面には依存しない。 */
import { at, boxAt, paper, PW, table, type Cell } from '../../figure/chart.ts';
import { dotp, seg, txt, type El, type Pen, type Scene } from '../../figure/scene.ts';
import { card, cardW } from './figs.ts';
import { powMx, type Fac, type Pens } from './num.ts';

/* ---- 点を長方形にならべる ---- */

/** n この点を rows 行にならべる。あまった点は赤で、右にはみ出す。きれいな長方形になれば「わりきれる」 */
export function dotsFig(n: number, rows: number, o: { H?: number; plain?: boolean; turn?: boolean } = {}): Scene {
  const full = Math.floor(n / rows),
    rest = n % rows,
    cols = full + (rest ? 1 : 0),
    H = o.H ?? 150;
  const pitch = Math.min(22, 312 / cols, (H - 30) / rows),
    r = Math.max(1, pitch * 0.34),
    w = cols * pitch,
    x0 = (PW - w) / 2,
    y0 = 6 + (H - 34 - rows * pitch) / 2;
  const ok = !rest && rows > 1 && full > 1 && !o.plain;
  const els: El[] = [];
  if (!o.plain && full > 0) els.push(boxAt('fr', x0 - 1, y0 - 1, full * pitch + 2, rows * pitch + 2, { pen: ok ? 'c' : 'g', fill: ok ? 0.14 : 0.06, w: ok ? 2.5 : 1.2, ...(ok ? { hot: true } : {}) }));
  for (let i = 0; i < n; i++) {
    const c = Math.floor(i / rows),
      q = i % rows;
    els.push(dotp(`d${i}`, at(x0 + (c + 0.5) * pitch, y0 + (q + 0.5) * pitch), { r, pen: i >= full * rows && !o.plain ? 'e' : ok ? 'c' : 'a', enter: 'none' }));
  }
  const s = o.plain ? `${n}"個"` : `${rows}'行' × ${full}'列'${rest ? ` "と、あまり " ${rest}` : ''}`;
  els.push(txt('ct', at(PW / 2, H - 8), s.replace(/'([行列こ])'/g, '"$1"'), { size: 15, bold: true, pen: ok ? 'c' : rest && !o.plain ? 'e' : 'k' }));
  return paper(els, H + 4, `点 ${n}個を、${rows}行にならべた図。${rest ? `${rest} 個あまる` : `${rows}×${full} の長方形になる`}`);
}
/** ためした素数と、あまりの表。大きい数のとき */
export function triesFig(n: number, tried: readonly number[], hot: boolean = true): Scene {
  const win = tried.slice(-6);
  const head: Cell[] = [{ v: 'わる数' }, ...win.map((p) => ({ v: `${p}`, bold: true }))],
    sq: Cell[] = [{ v: '2乗すると' }, ...win.map((p) => ({ v: `${p * p}` }))],
    rem: Cell[] = [{ v: 'あまり' }, ...win.map((p, i) => ({ v: `${n % p}`, bold: true, pen: (n % p ? 'e' : 'c') as Pen, ...(hot && i === win.length - 1 ? { hot: true, fill: (n % p ? 'e' : 'c') as Pen } : {}) }))];
  while (head.length < 7) {
    head.push({ v: '' });
    sq.push({ v: '' });
    rem.push({ v: '' });
  }
  const t = table('t', [head, sq, rem], { head: 'both', cols: [1.7, 1, 1, 1, 1, 1, 1], size: 13, y: 28 });
  return paper([txt('ttl', at(PW / 2, 11), `${n}'を、素数で順にわる'`.replace(/'/g, '"'), { size: 15, bold: true }), ...t.els], 28 + t.h + 2, tried.length ? `${n} を ${tried.join('、')} でわったあまりの表` : `${n} を、これから素数でわってみる表`);
}

/* ---- ふるい ---- */

/** 数の表。cut[数] = 消した素数（1 は 1）。最後に残った素数は color で光る */
export function sieveFig(a: number, b: number, cut: ReadonlyMap<number, number>, o: { now?: number; keep?: readonly number[]; end?: boolean; pens: Pens }): Scene {
  const r0 = Math.floor((a - 1) / 10),
    rows = Math.floor((b - 1) / 10) - r0 + 1,
    cw = PW / 10,
    h = Math.min(28, 236 / rows);
  const els: El[] = [];
  const keep = new Set(o.keep ?? []);
  const size = Math.min(15, h * 0.62, b >= 1000 ? 11.5 : 15);
  for (let v = a; v <= b; v++) {
    const x = ((v - 1) % 10) * cw,
      y = (Math.floor((v - 1) / 10) - r0) * h;
    const by = cut.get(v),
      hot = by !== undefined && by === o.now,
      win = by === undefined && (o.end || keep.has(v));
    if (by !== undefined) els.push(boxAt(`f${v}`, x + 1, y + 1, cw - 2, h - 2, { pen: by === 1 ? 'g' : o.pens(by), fill: hot ? 0.34 : 0.1, line: false }));
    else if (win) els.push(boxAt(`f${v}`, x + 1.5, y + 1.5, cw - 3, h - 3, { pen: keep.has(v) && !o.end ? o.pens(v) : 'c', fill: o.end ? 0.2 : 0.05, w: 2, ...(o.end ? {} : v === o.now ? { hot: true } : {}) }));
    els.push(txt(`n${v}`, at(x + cw / 2, y + h / 2), `${v}`, { size, bold: by === undefined, ...(by !== undefined ? { pen: 'g' as Pen, o: hot ? 1 : 0.55 } : win && o.end ? { pen: 'c' as Pen } : {}) }));
    if (hot) els.push(seg(`x${v}`, at(x + 6, y + h - 5), at(x + cw - 6, y + 5), { pen: by === 1 ? 'g' : o.pens(by!), w: 1.8 }));
  }
  return paper(els, rows * h, `${a} から ${b} までの数の表。消した数は ${cut.size} 個`);
}

/* ---- 約数：えらび方と、かけ算の表 ---- */

/** 素数ごとの「何枚使うか」。shown は何段めまで出すか */
export function choiceFig(f: Fac, shown: number, pens: Pens, foot?: string): Scene {
  const h = 38,
    wide = Math.max(26, ...f.map(([p]) => cardW(p))),
    els: El[] = [];
  f.forEach(([p, e], i) => {
    const y = 18 + i * h,
      on = i < shown,
      pen = pens(p);
    els.push(...card(`c${i}`, p, 4 + Math.max(13, cardW(p) / 2), y, pen, { hot: i === shown - 1 && !foot }), txt(`e${i}`, at(wide + 8, y), `×${e}`, { size: 13, pen, anchor: 'l' }));
    if (!on) return;
    const vs = e <= 5 ? Array.from({ length: e + 1 }, (_, k) => `${p ** k}`) : ['1', `${p}`, `${p * p}`, '…', `${p ** e}`];
    const ws = vs.map((s) => Math.max(24, s.length * 8 + 9)),
      sum = ws.reduce((a, b) => a + b, 0),
      room = 218 - wide,
      k = Math.min(1, room / (sum + (vs.length - 1) * 4));
    let x = wide + 40;
    vs.forEach((s, q) => {
      const w = ws[q] * k;
      els.push(...(s === '…' ? [] : [boxAt(`h${i}-${q}`, x, y - 12, w, 24, { pen, fill: 0.1, w: 1.5 })]), txt(`g${i}-${q}`, at(x + w / 2, y), s, { size: Math.min(14, 14 * k + 0.5), bold: true, pen }));
      x += w + 4 * k;
    });
    els.push(txt(`w${i}`, at(PW - 4, y), `${e + 1}"とおり"`, { size: 14, bold: true, pen, anchor: 'r' }));
  });
  const H = f.length * h + (foot !== undefined ? 30 : 0);
  if (foot) els.push(txt('ft', at(PW / 2, f.length * h + 14), foot, { size: 16, bold: true, pen: 'e' }));
  return paper(els, H, `約数を作るための、素数のえらび方。${f.slice(0, shown).map(([p, e]) => `${p} は ${e + 1} とおり`).join('、') || 'まだえらんでいない'}`);
}
/** 表がスマホの画面に入る形か（たて12・よこ9まで） */
export const gridFits = (a: number, b: number): boolean => Math.min(a, b) <= 8 && Math.max(a, b) <= 12;
/** かけ算の表。side と top の数をかけて、約数を作る。fill は、うめた組の数（side の1つにつき1組） */
export function gridFig(side: readonly number[], top: readonly number[], fill: number, pens: { side: Pen; top: Pen }, o: { hot?: boolean; all?: boolean; marks?: ReadonlyMap<number, string> } = {}): Scene {
  /* 横に長すぎる表は、たてと横を入れかえる */
  const flip = top.length > 8 && side.length <= 8;
  const R = flip ? top.length : side.length,
    C = flip ? side.length : top.length;
  const cw = Math.min(56, (PW - 4) / (C + 1)),
    h = Math.min(31, 224 / (R + 1)),
    x0 = (PW - cw * (C + 1)) / 2;
  const big = String(side[side.length - 1] * top[top.length - 1]).length,
    size = Math.min(15, h * 0.6, (cw - 4) / (big * 0.6));
  const X = (c: number): number => x0 + cw * (c + 0.5),
    Y = (r: number): number => 1 + h * (r + 0.5);
  const pr = flip ? pens.top : pens.side,
    pc = flip ? pens.side : pens.top;
  const els: El[] = [boxAt('hr', x0, 1 + h, cw, h * R, { pen: pr, fill: 0.12, line: false }), boxAt('hc', x0 + cw, 1, cw * C, h, { pen: pc, fill: 0.12, line: false }), txt('x', at(X(0), Y(0)), '×', { size: 15, pen: 'g' })];
  for (let i = 0; i < side.length; i++)
    for (let j = 0; j < top.length; j++) {
      const r = (flip ? j : i) + 1,
        c = (flip ? i : j) + 1;
      const now = i === fill - 1 && !o.all;
      els.push(boxAt(`b${i}-${j}`, X(c) - cw / 2, Y(r) - h / 2, cw, h, { pen: i < fill ? (now ? 'c' : 'g') : 'g', fill: i < fill ? (now ? 0.2 : 0.05) : 0, w: 1 }));
      if (i < fill) els.push(txt(`v${i}-${j}`, at(X(c), Y(r)), `${side[i] * top[j]}`, { size, bold: true, ...(now ? { hot: true } : {}) }));
    }
  side.forEach((v, i) => els.push(txt(`s${i}`, flip ? at(X(i + 1), Y(0)) : at(X(0), Y(i + 1)), `${v}`, { size, bold: true, pen: pens.side })));
  top.forEach((v, j) => els.push(txt(`t${j}`, flip ? at(X(0), Y(j + 1)) : at(X(j + 1), Y(0)), `${v}`, { size, bold: true, pen: pens.top })));
  return paper(els, h * (R + 1) + 2, `かけ算の表。たてに ${(flip ? top : side).join('、')}、よこに ${(flip ? side : top).join('、')}`);
}
/** かけて n になる組を、弧の代わりに2段でならべた図（約数の見落としを調べる） */
export function pairsFig(n: number, ds: readonly number[]): Scene {
  const half = ds.slice(0, Math.ceil(ds.length / 2)).slice(0, 8),
    cw = Math.min(56, PW / half.length);
  const x0 = (PW - cw * half.length) / 2,
    els: El[] = [];
  half.forEach((d, i) => {
    const x = x0 + cw * (i + 0.5),
      s = Math.min(16, (cw - 4) / (String(n).length * 0.6));
    els.push(boxAt(`p${i}`, x - cw / 2 + 2, 2, cw - 4, 66, { pen: 'c', fill: 0.08, w: 1.5 }), txt(`u${i}`, at(x, 16), `${d}`, { size: s, bold: true }), txt(`m${i}`, at(x, 35), '×', { size: 12, pen: 'g' }), txt(`l${i}`, at(x, 54), `${n / d}`, { size: s, bold: true }));
  });
  return paper(els, 70, `かけて ${n} になる組：${half.map((d) => `${d}×${n / d}`).join('、')}`);
}

/* ---- 時間の線 ---- */

export interface TimeOpt {
  /** どこまで印をつけるか（0 は、はじめの同時だけ） */
  upA: number;
  upB: number;
  meet?: boolean;
  names: readonly [string, string];
  unit: string;
}
/** 2つのくりかえしを、上下の線にならべた図。印のたての位置がそろった所が「同時」 */
export function timeFig(a: number, b: number, L: number, o: TimeOpt): Scene {
  const x0 = 20,
    w = PW - 44,
    X = (t: number): number => x0 + (w * t) / L;
  const yA = 42,
    yB = 112;
  const els: El[] = [];
  if (o.meet) els.push(boxAt('mt', X(L) - 12, 24, 24, 114, { pen: 'c', fill: 0.2, w: 2, hot: true }));
  els.push(boxAt('m0', X(0) - 12, 24, 24, 114, { pen: 'g', fill: 0.1, line: false }));
  const lane = (id: string, y: number, step: number, up: number, pen: Pen, name: string): void => {
    els.push(seg(`${id}l`, at(x0, y), at(x0 + w, y), { pen: 'g', w: 1.5 }), txt(`${id}n`, at(4, y - 29), name, { size: 13, bold: true, pen, anchor: 'l' }));
    const n = Math.floor(L / step),
      every = Math.max(1, Math.ceil(26 / (w / n)));
    /* 印が多すぎるときは、間を省いて、はじめと終わりの近くだけにする */
    for (let k = 0; k <= n; k++) {
      const t = k * step;
      if (t > up || (t === L && !o.meet)) continue;
      if (n > 40 && k > 20 && k < n - 6) continue;
      els.push(dotp(`${id}d${k}`, at(X(t), y), { pen, r: Math.min(6, Math.max(2.2, (w / n) * 0.36)), ...(t === L ? { hot: true } : {}) }));
      if (k > 0 && ((k % every === 0 && n - k >= every) || k === n)) els.push(txt(`${id}v${k}`, at(X(t), y + 17), `${t}`, { size: 12, pen }));
    }
  };
  lane('a', yA, a, o.upA, 'a', o.names[0]);
  lane('b', yB, b, o.upB, 'b', o.names[1]);
  els.push(txt('t0', at(X(0), 149), 'はじめ', { size: 11, pen: 'g' }));
  if (o.meet) els.push(txt('tm', at(PW - 2, 149), `${L}"${o.unit}後に同時"`, { size: 13, bold: true, pen: 'c', anchor: 'r' }));
  return paper(els, 158, `${a}${o.unit}ごとと ${b}${o.unit}ごとの時間の線${o.meet ? `。${L}${o.unit}後にそろう` : ''}`);
}

/* ---- 長方形とタイル ---- */

/** たて H よこ W の長方形。s があれば、1辺 s のます目で区切る（はみ出す所は赤い点線） */
export function rectFig(H: number, W: number, s?: number, o: { hot?: boolean; bad?: boolean; side?: boolean } = {}): Scene {
  const k = Math.min(268 / W, 150 / H);
  let w = W * k,
    h = H * k;
  const odd = w < 40 || h < 34; // 細長すぎるときは、見える太さにする
  w = Math.max(w, 40);
  h = Math.max(h, 34);
  const x0 = (PW - w) / 2 + 14,
    y0 = 24;
  const els: El[] = [];
  const nx = s ? Math.ceil(W / s - 1e-9) : 0,
    ny = s ? Math.ceil(H / s - 1e-9) : 0;
  if (s) {
    const cw = (w * s) / W,
      ch = (h * s) / H;
    /* ますが細かすぎるときは、左上のかどだけに線を引く */
    const lim = (n: number, c: number): number => (c < 4 ? 3 : n);
    const mx = lim(nx, cw),
      my = lim(ny, ch);
    els.push(boxAt('sq', x0, y0, cw, ch, { pen: 'c', fill: 0.3, w: 2.5, ...(o.hot ? { hot: true } : {}) }));
    for (let i = 1; i < mx + (o.bad ? 1 : 0); i++) els.push(seg(`gx${i}`, at(x0 + cw * i, y0), at(x0 + cw * i, y0 + (cw < 4 ? ch * 3 : o.bad ? ch * ny : h)), { pen: i * s > W ? 'e' : 'c', w: 1.4, dash: i * s > W }));
    for (let i = 1; i < my + (o.bad ? 1 : 0); i++) els.push(seg(`gy${i}`, at(x0, y0 + ch * i), at(x0 + (ch < 4 ? cw * 3 : o.bad ? cw * nx : w), y0 + ch * i), { pen: i * s > H ? 'e' : 'c', w: 1.4, dash: i * s > H }));
  }
  els.push(boxAt('re', x0, y0, w, h, { fill: s ? 0 : 0.06, w: 2.5 }));
  els.push(txt('tw', at(x0 + w / 2, 10), `${W}'cm'`, { size: 15, bold: true, pen: 'a' }), txt('th', at(x0 - 7, y0 + h / 2), `${H}'cm'`, { size: 15, bold: true, pen: 'b', anchor: 'r' }));
  const over = o.bad && s ? Math.max(0, (h * s * ny) / H - h) : 0;
  if (o.side && s) els.push(txt('ts', at(PW / 2, y0 + h + 18 + over), `"1辺：" ${s}'cm'`, { size: 15, bold: true, pen: o.bad ? 'e' : 'c' }));
  return paper(els, y0 + Math.max(h, 34) + 28 + over, `たて ${H} cm、よこ ${W} cm の長方形${s ? `を、1辺 ${s} cm の正方形で区切った図` : ''}${odd ? '（図の形は正確ではない）' : ''}`);
}
/** たて H よこ W のカードを、右と下へならべて、1辺 L の正方形を作る図。nx・ny は、いまならべた数 */
export function tilesFig(H: number, W: number, L: number, nx: number, ny: number, o: { done?: boolean; label?: boolean } = {}): Scene {
  const S = 168,
    k = S / L,
    x0 = (PW - S) / 2 + 12,
    y0 = 24;
  const cw = W * k,
    ch = H * k;
  const els: El[] = [];
  els.push(boxAt('fr', x0, y0, S, S, { pen: 'c', dash: !o.done, w: o.done ? 3 : 1.5, fill: 0, ...(o.done ? { hot: true } : { o: 0.5 }) }));
  /* 枚数がとても多いときは、間を省いて線だけにする */
  const many = nx * ny > 150;
  if (many) {
    const mx = cw < 4 ? 0 : nx,
      my = ch < 4 ? 0 : ny;
    els.push(boxAt('mb', x0, y0, cw * nx, ch * ny, { pen: 'a', fill: 0.1, w: 1.5 }));
    for (let i = 1; i < mx; i++) els.push(seg(`mx${i}`, at(x0 + cw * i, y0), at(x0 + cw * i, y0 + ch * ny), { pen: 'a', w: 1 }));
    for (let i = 1; i < my; i++) els.push(seg(`my${i}`, at(x0, y0 + ch * i), at(x0 + cw * nx, y0 + ch * i), { pen: 'a', w: 1 }));
  } else for (let r = 0; r < ny; r++) for (let c = 0; c < nx; c++) els.push(boxAt(`t${r}-${c}`, x0 + c * cw, y0 + r * ch, cw, ch, { pen: r + c === 0 ? 'b' : 'a', fill: r + c === 0 ? 0.3 : 0.12, w: 1.5 }));
  if (o.label !== false) {
    els.push(txt('tw', at(x0 + (cw * nx) / 2, 11), o.done ? `${L}'cm'` : `${W * nx}'cm'`, { size: 15, bold: true, pen: o.done ? 'c' : 'a' }));
    els.push(txt('th', at(x0 - 7, y0 + (ch * ny) / 2), o.done ? `${L}'cm'` : `${H * ny}'cm'`, { size: 15, bold: true, pen: o.done ? 'c' : 'b', anchor: 'r' }));
  }
  return paper(els, y0 + S + 6, `たて ${H} cm、よこ ${W} cm の長方形を、よこに ${nx} まい、たてに ${ny} まいならべた図`);
}

/* ---- 同じ数ずつ分ける ---- */

export interface Goods {
  name: string;
  /** 分ける数（あまり・たりない分を直したあと） */
  n: number;
  /** 正ならあまり、負ならたりない数 */
  over: number;
  pen: Pen;
}
/** 2種類のものを、g 人に分ける図。人を横にならべ、1人の列の中に点を入れる。g が無ければ、まだ分けていない山 */
export function shareFig(gs: readonly [Goods, Goods], g?: number, o: { cut?: boolean } = {}): Scene {
  const all = gs[0].n + gs[1].n + Math.abs(gs[0].over) + Math.abs(gs[1].over);
  const dots = all <= 170;
  const els: El[] = [];
  const x0 = 62,
    w = PW - x0 - 4,
    bh = 62;
  gs.forEach((q, i) => {
    const y = 6 + i * (bh + 12),
      id = i ? 'b' : 'a';
    const per = g ? q.n / g : 0;
    const total = q.n + Math.max(0, q.over);
    els.push(txt(`${id}n`, at(0, y + 20), `"${q.name}"`, { size: 13, bold: true, pen: q.pen, anchor: 'l' }), txt(`${id}c`, at(0, y + 41), `${o.cut || g ? q.n : q.n + q.over}"個"`, { size: 14, bold: true, anchor: 'l' }));
    els.push(boxAt(`${id}f`, x0, y, w, bh, { pen: 'g', fill: 0.03, w: 1 }));
    if (g) {
      const cw = w / g;
      if (g <= 60) for (let k = 1; k < g; k++) els.push(seg(`${id}s${k}`, at(x0 + cw * k, y), at(x0 + cw * k, y + bh), { pen: 'c', w: g > 24 ? 1 : 2 }));
      if (dots) {
        const c = Math.max(1, Math.round(Math.sqrt((per * cw) / bh))),
          r = Math.ceil(per / c),
          p = Math.min(15, (cw - 4) / c, (bh - 4) / r);
        for (let k = 0; k < q.n; k++) {
          const m = Math.floor(k / per),
            t = k % per;
          els.push(dotp(`${id}d${k}`, at(x0 + cw * (m + 0.5) + ((t % c) - (c - 1) / 2) * p, y + bh / 2 + (Math.floor(t / c) - (r - 1) / 2) * p), { pen: q.pen, r: Math.max(1.2, Math.min(5, p * 0.38)), enter: 'none' }));
        }
      } else els.push(txt(`${id}p`, at(x0 + w / 2, y + bh / 2), `"1人に" ${per}"個"`, { size: 16, bold: true, pen: q.pen, box: true }));
    } else if (dots) {
      const shown = q.over < 0 && !o.cut ? q.n + q.over : total;
      const c = Math.ceil(Math.sqrt((shown * w) / bh)),
        p = Math.min(15, w / (c + 1), (bh - 4) / Math.ceil(shown / c));
      for (let k = 0; k < shown; k++) {
        const extra = k >= q.n || (q.over < 0 && k >= q.n + q.over);
        if (extra && o.cut && q.over > 0) continue;
        els.push(dotp(`${id}d${k}`, at(x0 + 8 + ((k % c) + 0.5) * p, y + bh / 2 + (Math.floor(k / c) - (Math.ceil(shown / c) - 1) / 2) * p), { pen: extra && o.cut ? 'c' : q.pen, r: Math.max(1.4, Math.min(5, p * 0.38)), ...(extra && o.cut ? { hot: true } : {}), enter: 'pop' }));
      }
    } else els.push(boxAt(`${id}bar`, x0 + 6, y + 18, (w - 12) * (o.cut ? q.n / total : 1), bh - 36, { pen: q.pen, fill: 0.3, w: 1.5 }));
  });
  const H = 6 + 2 * bh + 12 + (g ? 26 : 4);
  if (g) els.push(txt('ft', at(x0 + w / 2, H - 9), `${g}"人に分ける"`, { size: 15, bold: true, pen: 'c' }));
  return paper(els, H, g ? `${g} 人に、${gs[0].name}を ${gs[0].n / g} 個ずつ、${gs[1].name}を ${gs[1].n / g} 個ずつ分けた図` : `${gs[0].name}と${gs[1].name}の山`);
}

/* ---- 1 から n までの積にふくまれる、素数 p の数 ---- */

/** p の倍数を横にならべ、ふくまれる p の枚数だけ、点を積む。shown は何段めまで積むか */
export function stackFig(n: number, p: number, shown: number, pen: Pen): Scene {
  const m = Math.floor(n / p),
    cw = Math.min(46, PW / m);
  let top = 0;
  for (let q = p; q <= n; q *= p) top++;
  const h = Math.min(28, 150 / top),
    base = top * h + 8,
    x0 = (PW - cw * m) / 2,
    r = Math.min(11, cw * 0.4, h * 0.42);
  const els: El[] = [seg('bs', at(x0, base), at(x0 + cw * m, base), { pen: 'g', w: 1.5 })];
  const every = Math.max(1, Math.ceil(26 / cw));
  for (let j = 1; j <= m; j++) {
    const v = p * j,
      x = x0 + cw * (j - 0.5);
    if (j % every === 0 || m === 1) els.push(txt(`v${j}`, at(x, base + 13), `${v}`, { size: 13, bold: true }));
    for (let k = 1, q = p; v % q === 0 && k <= shown; k++, q *= p) {
      const y = base - h * (k - 0.5);
      if (r >= 8 && p < 100) els.push(...card(`k${j}-${k}`, p, x, y, pen, { r, hot: k === shown }));
      else els.push(dotp(`k${j}-${k}`, at(x, y), { pen, r: Math.max(1.8, r), ...(k === shown ? { hot: true } : {}) }));
    }
  }
  return paper(els, base + 26, `${p} の倍数 ${m} 個に、${p} が何枚ふくまれるかを積んだ図。${shown} 段めまで`);
}
export { powMx };
