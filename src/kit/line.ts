/* 途中式の1行（Line）。式を「どう置くか」（まん中・＝でそろえる・左からつづける）をもつ。画面には依存しない。
 *
 *   ctr('2x+3')           まん中に置く
 *   eq('x', '7-3')        L = R。どの行でも ＝ の位置がそろう（方程式の形）
 *   calc('4-12')          「= 4−12」。計算をつづける行（前の行と等しい、という印の = が左につく）
 *   calc0('5-9')          計算のはじめの行（= は無いが、あとの calc の行と左がそろう）
 *   left('…')             左から書く式（証明など）
 *   say('…')              文章（rich の記法。長ければ折り返す）
 * 式は mx の記法の文字列でも、M でもよい。 */
import { cloneM, mHTML, mText, mWidth, rel, rich, richText, toM, type M } from '../math/m.ts';

export interface EqLine {
  kind: 'eq';
  L: M;
  /** まん中の記号（=、<、∽ など） */
  rel: M;
  R: M;
  /** 式の番号（①など）。行の右はしに出す */
  tag?: string;
}
export interface OneLine {
  kind: 'center' | 'calc' | 'calc0' | 'left';
  R: M;
  tag?: string;
}
export interface TextLine {
  kind: 'text';
  t: string;
}
export type Line = EqLine | OneLine | TextLine;
export type LineOpt = { tag?: string };

export const ctr = (m: M | string, o: LineOpt = {}): Line => ({ kind: 'center', R: toM(m), ...o });
export const eq = (L: M | string, R: M | string, r: string = '=', o: LineOpt = {}): Line => ({ kind: 'eq', L: toM(L), rel: rel(r), R: toM(R), ...o });
export const calc = (m: M | string, o: LineOpt = {}): Line => ({ kind: 'calc', R: toM(m), ...o });
export const calc0 = (m: M | string, o: LineOpt = {}): Line => ({ kind: 'calc0', R: toM(m), ...o });
export const left = (m: M | string, o: LineOpt = {}): Line => ({ kind: 'left', R: toM(m), ...o });
export const say = (t: string): Line => ({ kind: 'text', t });

export function cloneLine(l: Line): Line {
  switch (l.kind) {
    case 'text':
      return { ...l };
    case 'eq':
      return { ...l, L: cloneM(l.L), rel: cloneM(l.rel), R: cloneM(l.R) };
    default:
      return { ...l, R: cloneM(l.R) };
  }
}
/** その行の式（左から順に） */
export const partsOf = (l: Line): M[] => (l.kind === 'text' ? [] : l.kind === 'eq' ? [l.L, l.rel, l.R] : [l.R]);

/** 行 → HTML。n は同じ欄の中の何行目か（＝の id を行ごとに変えるため） */
export function lineHTML(l: Line, n: number = 0): string {
  const eqId = n ? `EQ${n}` : 'EQ';
  if (l.kind === 'text') return `<p class="ltxt">${rich(l.t)}</p>`;
  const tag = l.tag ? `<span class="ltag">${l.tag}</span>` : '';
  const tg = l.tag ? ' tagged' : '';
  switch (l.kind) {
    case 'eq': {
      const v = l.rel.k === 's' ? l.rel.v : '=';
      const es = v === '//' ? '<span class="me par"><i></i><i></i></span>' : v === '<' ? '&lt;' : v === '>' ? '&gt;' : v;
      return `<div class="eq${tg}"><div class="side" data-side="L">${wrap(l.L)}</div><span class="es" data-id="${eqId}">${es}</span><div class="side" data-side="R">${wrap(l.R)}</div>${tag}</div>`;
    }
    case 'calc':
    case 'calc0':
      return `<div class="eq run${tg}"><span class="eqs"${l.kind === 'calc' ? ` data-id="${eqId}"` : ''}>${l.kind === 'calc' ? '=' : ''}</span><div class="side">${wrap(l.R)}</div>${tag}</div>`;
    case 'left':
      return `<div class="eq left${tg}"><div class="side">${wrap(l.R)}</div>${tag}</div>`;
    default:
      return `<div class="eq expr${tg}"><div class="side">${wrap(l.R)}</div>${tag}</div>`;
  }
}
/** 辺の中身を1つの箱にまとめる。部品と部品のあいだの空きは、式の書体の空きだけにしたいので（.side の gap を効かせない） */
const wrap = (m: M): string => `<span class="mx">${mHTML(m)}</span>`;

export function lineText(l: Line): string {
  if (l.kind === 'text') return richText(l.t);
  const t = (m: M): string => mText(m).replace(/ {2,}/g, ' ').trim();
  const tag = l.tag ? ` ${l.tag}` : '';
  if (l.kind === 'eq') return `${t(l.L)} ${t(l.rel)} ${t(l.R)}${tag}`.replace(/ {2,}/g, ' ');
  return (l.kind === 'calc' ? '= ' : '') + t(l.R) + tag;
}
/** 行の幅の見積もり（em）。eq は ＝ をまん中にそろえるので、長いほうの辺の2倍 */
export function lineWidth(l: Line): number {
  if (l.kind === 'text') return 0;
  const tag = l.tag ? 1.6 : 0;
  if (l.kind === 'eq') return 2 * Math.max(mWidth(l.L), mWidth(l.R)) + 1.3 + tag;
  return mWidth(l.R) + (l.kind === 'calc' || l.kind === 'calc0' ? 1.35 : 0) + tag;
}
/** ＝ をまん中からずらしてもよいとき（fitBox の .uneven）の、いちばんせまい幅。文字の最小の大きさで入るかは、これで決まる */
export function lineMinWidth(l: Line): number {
  if (l.kind !== 'eq') return lineWidth(l);
  return mWidth(l.L) + mWidth(l.R) + 1.3 + (l.tag ? 1.6 : 0);
}
