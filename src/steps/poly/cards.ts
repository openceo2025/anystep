/* 数と文字のカードの図（項のつくりを見る・文字に数を入れる・比を k のマスで見る）。画面には依存しない。
 * 色は、式の札とそろえる：数はだいだい、1つめの文字は青、2つめは緑、3つめは紫。 */
import { qabs, qeq, Q1 } from '../../core/rational.ts';
import { PW, at, boxAt, paper } from '../../figure/chart.ts';
import { seg, txt, type El, type Pen, type Scene } from '../../figure/scene.ts';
import { termMx, type Term } from '../../kit/algebra.ts';
import { penOf } from '../../kit/monocalc.ts';
import { mWidth, mx, plain } from '../../math/m.ts';
import { nMx } from '../../math/num.ts';

const tw = (v: string, s: number): number => mWidth(mx(v)) * s;
const shiftX = (els: readonly El[], dx: number): El[] => {
  const m = (q: readonly [number, number]): readonly [number, number] => [q[0] + dx, q[1]];
  return els.map((e): El => (e.k === 'txt' ? { ...e, p: m(e.p) } : e.k === 'poly' ? { ...e, p: e.p.map(m) } : e.k === 'seg' ? { ...e, a: m(e.a), b: m(e.b) } : e));
};
const lettersOf = (t: Term): string[] =>
  Object.keys(t.m)
    .sort()
    .flatMap((v) => Array.from({ length: t.m[v] }, () => v));
const card = (id: string, x: number, y: number, w: number, h: number, v: string, pen: Pen, o: { dim?: boolean; hot?: boolean; size?: number } = {}): El[] => [
  boxAt(id, x, y, w, h, { pen, fill: 0.18, w: o.hot ? 2.6 : 1.6, ...(o.dim ? { o: 0.25 } : {}), ...(o.hot ? { hot: true } : {}) }),
  txt(`${id}t`, at(x + w / 2, y + h / 2), v, { size: o.size ?? h * 0.62, pen, bold: true, ...(o.dim ? { o: 0.25 } : {}) }),
];

/* ---- 項のつくり ---- */

export interface TermView {
  /** 0 式のまま、1 項に分ける、2 数と文字のカードにほどく */
  open: 0 | 1 | 2;
  /** 下のカードの場所をとらない（まとめの図） */
  slim?: boolean;
  /** 目立たせるもの：係数 か 文字 */
  hot?: 'coef' | 'let';
  /** カードの下に書く文字（次数など） */
  foot?: readonly string[];
  /** 目立たせる項（ほかはうすくする） */
  only?: readonly number[];
  /** 同類項の組の色（わくの色） */
  group?: readonly (Pen | null)[];
}
/** 項ごとに1列。上に項、下に数と文字のカード。入らなければ null */
export function termFig(ts: readonly Term[], vars: readonly string[], o: TermView): Scene | null {
  const pen = penOf(vars),
    n = ts.length,
    /* 項と項のあいだ。＋ が入る広さ */
    sp = 18;
  if (n > 5) return null;
  const deg = Math.max(1, ...ts.map((t) => lettersOf(t).length)),
    u = deg > 4 ? 20 : 25,
    cw = Math.min(96, (PW - (n - 1) * sp) / n);
  if (deg > 6) return null;
  const labels = ts.map((t) => termMx(t));
  const size = Math.min(22, ...labels.map((l) => ((cw - 14) / tw(l, 1)) * 1));
  if (size < 11) return null;
  const els: El[] = [];
  const W = cw * n + sp * (n - 1);
  /* カードにほどく前は、項を図のまん中に置く */
  const tall = ts.some((t) => t.c.d !== 1) ? 12 : 0;
  const base = o.slim ? 30 : 60 + (deg + 1) * (u + 4) + tall;
  const Y = o.open === 2 ? 28 : (base + 26) / 2;
  ts.forEach((t, i) => {
    const x = i * (cw + sp),
      cx = x + cw / 2,
      dim = !!o.only && !o.only.includes(i),
      g = o.group?.[i];
    if (o.open > 0) els.push(boxAt(`b${i}`, x, Y - 22, cw, 44, { pen: g ?? 'g', fill: g ? 0.16 : 0.04, w: g ? 2.4 : 1.5, ...(dim ? { o: 0.3 } : {}) }));
    els.push(txt(`t${i}`, at(cx, Y), o.open ? labels[i] : `${i && t.c.n > 0 ? '+' : ''}${labels[i]}`, { size, bold: true, ...(dim ? { o: 0.3 } : {}) }));
    if (o.open > 0 && i) els.push(txt(`p${i}`, at(x - sp / 2, Y), '+', { size: 17, pen: 'e', bold: true }));
    if (o.open < 2) return;
    const L = lettersOf(t),
      one = qeq(qabs(t.c), Q1) && L.length > 0,
      c = one ? (t.c.n < 0 ? '-1' : '1') : nMx(t.c);
    let y = 60;
    const w0 = Math.max(u + 6, tw(c, u * 0.62) + 10);
    const h0 = t.c.d !== 1 ? u + 12 : u;
    els.push(...card(`n${i}`, cx - w0 / 2, y, w0, h0, c, 'b', { dim: dim || o.hot === 'let', hot: o.hot === 'coef', size: u * 0.62 }));
    y += h0 + 4;
    L.forEach((v, j) => {
      els.push(...card(`l${i}-${j}`, cx - (u + 6) / 2, y, u + 6, u, v, pen(v), { dim: dim || o.hot === 'coef', hot: o.hot === 'let' }));
      y += u + 4;
    });
  });
  if (o.foot) o.foot.forEach((f, i) => f && els.push(txt(`f${i}`, at(i * (cw + sp) + cw / 2, base + 12), f, { size: 16, pen: 'e', bold: true })));
  return paper(shiftX(els, (PW - W) / 2), base + 26, `${plain(ts.map((t, i) => termMx(t, i === 0)).join(''))} を、項ごとに分けた図`);
}

/* ---- 文字に数を入れる ---- */

/** 項ごとに、係数と文字のカードをならべる。put があれば、文字のかわりに数を書く。prod は、カードの下に積を書く */
export function plugFig(ts: readonly Term[], vars: readonly string[], put: Readonly<Record<string, string>> | null, prod: readonly string[] | null): Scene | null {
  const pen = penOf(vars);
  for (const u of [30, 26, 22, 19]) {
    const els: El[] = [];
    let x = 0;
    ts.forEach((t, i) => {
      const L = lettersOf(t),
        a = qabs(t.c);
      const s = t.c.n < 0 ? '-' : i ? '+' : '';
      if (s) {
        els.push(txt(`s${i}`, at(x + 9, 40), s, { size: 24, pen: s === '-' ? 'e' : 'k', bold: true }));
        x += 22;
      }
      const x0 = x;
      x += 5;
      const cs: [string, string, Pen][] = [...(qeq(a, Q1) && L.length ? [] : [[`n${i}`, nMx(a), 'b'] as [string, string, Pen]]), ...L.map((v, j): [string, string, Pen] => [`l${i}-${j}`, put?.[v] ?? v, pen(v)])];
      const h = u + (cs.some((c) => c[1].includes('[')) ? 14 : 0);
      for (const [id, v, p] of cs) {
        const w = Math.max(u, tw(v, u * 0.6) + 10);
        els.push(...card(id, x, 40 - h / 2, w, h, v, p, { size: u * 0.6 }));
        x += w + 4;
      }
      x += 1;
      els.unshift(boxAt(`b${i}`, x0, 40 - h / 2 - 6, x - x0, h + 12, { pen: 'g', fill: 0.04, w: 1.3 }));
      if (prod) els.push(seg(`a${i}`, at((x0 + x) / 2, 40 + h / 2 + 8), at((x0 + x) / 2, 40 + h / 2 + 20), { pen: 'g', w: 1.6, ends: '>' }), txt(`v${i}`, at((x0 + x) / 2, 40 + h / 2 + 36), prod[i], { size: 19, bold: true, pen: 'b' }));
      x += 6;
    });
    x -= 6;
    if (x <= PW) return paper(shiftX(els, (PW - x) / 2), 112, put ? '文字のカードに、数を入れた図' : '項ごとに、数と文字のカードをならべた図');
  }
  return null;
}

/* ---- 比を k のマスで見る ---- */

const RP: readonly Pen[] = ['a', 'c', 'd'];
/** a、b、c の帯。known が false なら、マスの中身を書かない。top・bot は、分子・分母の帯（マスの数） */
export function ratioFig(names: readonly string[], n: readonly number[], o: { k: boolean; parts?: readonly { name: string; n: number }[]; /** 下の帯（求める式）を、まだ「？」にしておく */ ask?: boolean }): Scene | null {
  const rows = [...names.map((v, i) => ({ id: v, name: v, n: n[i], pen: RP[i] })), ...(o.parts ?? []).map((p, i) => ({ id: `r${i}`, name: p.name, n: p.n, pen: (i ? 'g' : 'e') as Pen }))];
  if (rows.some((r) => r.n < 1 || r.n > 24)) return null;
  const nameW = Math.max(...rows.map((r) => tw(r.name, 17))) + 12;
  const max = Math.max(...rows.map((r) => r.n)),
    cell = Math.min(34, (PW - nameW - 6) / max),
    els: El[] = [];
  if (nameW > 130) return null;
  rows.forEach((r, i) => {
    const gap = i >= names.length ? 10 : 0,
      y = 8 + i * 31 + gap;
    els.push(txt(`${r.id}n`, at(nameW - 10, y + 12), r.name, { size: 17, pen: r.pen, bold: true, anchor: 'r' }));
    if (o.ask && i >= names.length) {
      els.push(txt(`${r.id}q`, at(nameW + 12, y + 12), '"？"', { size: 18, pen: r.pen, bold: true }));
      return;
    }
    for (let j = 0; j < r.n; j++) {
      els.push(boxAt(`${r.id}b${j}`, nameW + j * cell, y, cell, 24, { pen: r.pen, fill: 0.2, w: 1.5 }));
      if (o.k && cell > 13) els.push(txt(`${r.id}k${j}`, at(nameW + (j + 0.5) * cell, y + 12), 'k', { size: Math.min(15, cell * 0.6), pen: r.pen }));
    }
  });
  return paper(els, 16 + rows.length * 31 + (o.parts ? 10 : 0), `${rows.map((r) => `${plain(r.name)} は ${r.n} マス`).join('、')}の帯`);
}
