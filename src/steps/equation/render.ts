/* 式を HTML の文字列・説明文用のテキストにする。文字列を返すだけで DOM には触らない。
 * 同じ data-id の要素は「同じもの」として、アニメーションで動きをつなぐ。 */
import { Q1, qdecPlaces, qeq, qint, type Rat } from '../../core/rational.ts';
import type { Equation, Fmt, FqPart, Term } from './model.ts';

export const MINUS = '−';

export function rq(q: Rat, fmt?: Fmt): string {
  if (fmt === 'd') {
    const k = qdecPlaces(q);
    if (k >= 0) return (q.n / q.d).toFixed(k);
  }
  if (q.d === 1) return String(q.n);
  return frH(String(q.n), String(q.d));
}
export const frH = (n: string, d: string | number, did?: string): string =>
  `<span class="fr"><span class="fn">${n}</span><span class="fd"${did ? ` data-id="${did}"` : ''}>${d}</span></span>`;
const X = '<span class="v">x</span>';

function sgH(t: { s: number }, lead: boolean): string {
  if (lead && t.s > 0) return '';
  return `<span class="sg${lead ? ' ld' : ''}">${t.s < 0 ? MINUS : '+'}</span>`;
}
function kH(t: { id: string; s: number }, lead: boolean, coef: string): string {
  const c = sgH(t, lead) + (coef ? `<span class="cf">${coef}</span>` : '');
  return c ? `<span class="k" data-id="${t.id}k">${c}</span>` : '';
}

export function renderTerm(t: Term, lead: boolean): string {
  let cls = 'tb',
    body = '';
  if (t.k === 'n') {
    cls = 'tc';
    body = sgH(t, lead) + `<span class="nm">${rq(t.v, t.fmt)}</span>`;
  } else if (t.k === 'x') {
    cls = 'tx';
    if (t.fmt === 'xf' && !qint(t.c)) body = kH(t, lead, '') + frH((t.c.n === 1 ? '' : t.c.n) + X, t.c.d);
    else body = kH(t, lead, qeq(t.c, Q1) ? '' : rq(t.c, t.fmt)) + X;
  } else if (t.k === 'p') {
    const coef = t.showX ? (qeq(t.c, Q1) ? '1' : rq(t.c, t.cfmt)) : qeq(t.c, Q1) ? '' : rq(t.c, t.cfmt);
    body =
      kH(t, lead, coef) +
      (t.showX ? `<span class="op xop" data-id="${t.id}x">×</span>` : '') +
      `<span class="pw"><span class="pa">(</span>${renderSum(t.items)}<span class="pa">)</span></span>`;
  } else if (t.k === 'mp') {
    cls = (t.t.k === 'x' ? 'tx' : 'tc') + ' mp';
    const mt = t.M.s < 0 ? `(${MINUS}${rq(t.M.v, t.M.fmt)})` : rq(t.M.v, t.M.fmt);
    const ih = renderTerm({ ...t.t, id: '_' }, true).replace(/ data-id="[^"]*"/g, '');
    body =
      sgH(t, lead) +
      `<span class="k" data-id="${t.id}m">${mt}<span class="op">×</span></span>` +
      (t.t.s < 0 ? `<span class="pa">(</span>${ih}<span class="pa">)</span>` : ih);
  } else if (t.k === 'fq') {
    cls = 'tc tq';
    const part = (p: FqPart): string => {
      if (p.u)
        return `<span class="un" data-id="${p.id}u">${p.s < 0 ? `(${MINUS}1)` : '1'}<span class="op">×</span></span><span class="nm" data-id="${p.id}">${rq(p.v)}</span>`;
      const txt = (p.s < 0 ? MINUS : '') + rq(p.v);
      if (p.memo)
        return `<span class="rd"><span class="nm old" data-id="${p.id}">${txt}</span><span class="memo" data-id="${p.id}r">${rq(p.memo)}</span></span>`;
      return `<span class="nm" data-id="${p.id}">${txt}</span>`;
    };
    body =
      (t.s < 0 ? `<span class="sg ld" data-id="${t.id}s">${MINUS}</span>` : '') +
      `<span class="fr"><span class="fn">${part(t.n)}</span><span class="fd">${part(t.d)}</span></span>`;
  } else if (t.k === 'f') {
    body = sgH(t, lead) + frH(renderSum(t.items), t.den, t.id + 'd');
  } else if (t.k === 'q') {
    cls = 'tc tq';
    const den = `<span class="k" data-id="${t.dk.id}">${t.dk.s < 0 ? MINUS : ''}${rq(t.dk.v)}</span>`;
    body =
      (t.s < 0 || !lead ? `<span class="sg" data-id="${t.id}s">${t.s < 0 ? MINUS : '+'}</span>` : '') +
      frH(renderTerm(t.numT, true), den);
  } else if (t.k === 'm') {
    body = sgH(t, lead) + `<span class="nm">${t.M}</span><span class="op">×</span>` + renderTerm({ ...t.t, s: 1 }, true);
  }
  if (t.hl) cls += ' hlt';
  if (t.cx) cls += ' cx';
  return `<span class="tm ${cls}" data-id="${t.id}">${body}</span>`;
}
export function renderSum(items: Term[]): string {
  return items.map((t, i) => renderTerm(t, i === 0)).join('');
}
export function renderEq(eq: Equation): string {
  return `<div class="eq"><div class="side" data-side="L">${renderSum(eq.L)}</div><span class="es" data-id="EQ">=</span><div class="side" data-side="R">${renderSum(eq.R)}</div></div>`;
}
export function renderExpr(items: Term[]): string {
  return `<div class="eq expr"><div class="side">${renderSum(items)}</div></div>`;
}

/* ---- 文字だけの表記（説明文用） ---- */
export function pq(q: Rat, fmt?: Fmt): string {
  if (fmt === 'd') {
    const k = qdecPlaces(q);
    if (k >= 0) return (q.n / q.d).toFixed(k);
  }
  return q.d === 1 ? String(q.n) : q.n + '/' + q.d;
}
export function ptxt(t: Term, lead: boolean): string {
  const sg = t.s < 0 ? MINUS : lead ? '' : '+';
  let b = '';
  if (t.k === 'n') b = pq(t.v, t.fmt);
  else if (t.k === 'x')
    b =
      (qeq(t.c, Q1) ? '' : t.fmt === 'xf' && !qint(t.c) ? '' : pq(t.c, t.fmt)) +
      (t.fmt === 'xf' && !qint(t.c) ? (t.c.n === 1 ? '' : t.c.n) + 'x/' + t.c.d : 'x');
  else if (t.k === 'p') b = (qeq(t.c, Q1) ? '' : pq(t.c, t.cfmt)) + '(' + psum(t.items) + ')';
  else if (t.k === 'f') b = '(' + psum(t.items) + ')/' + t.den;
  return sg + b;
}
export const psum = (items: Term[]): string =>
  items
    .map((t, i) => {
      const s = ptxt(t, i === 0);
      return i === 0 ? s : ' ' + s.replace(/^([+−])/, '$1 ');
    })
    .join('');
/** 符号つきの項（例：+5x、−8） */
export const stxt = (t: Term): string => ptxt({ ...t, s: 1 }, true).replace(/^/, t.s < 0 ? MINUS : '+');
export const pn = (s: number, v: Rat): string => (s < 0 ? `(${MINUS}${pq(v)})` : `(+${pq(v)})`);
/** 式全体を1行のテキストに（タイトルや共有文で使う） */
export const eqText = (eq: Equation): string => `${psum(eq.L)} = ${psum(eq.R)}`;
