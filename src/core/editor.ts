/* 式の入力エディタ（中身と操作だけ。画面には依存しない）。
 *
 * 式は「ノードの列」で持つ。
 *   {t:'c', v:'3'|'x'|'+'|'-'|'*'|'/'|'.'|'('|')'}   1文字
 *   {t:'f', n:[...], d:[...]}                          分数（分子の列・分母の列）
 * カーソルは「どの列の、何番目のすきまにいるか」。
 *
 * どのステップでも使う（P1-1 で src/steps/equation/ から移した）。いまは方程式の形（左辺・右辺、x）だけ。
 * 入力欄が1つのものや、累乗・ほかの文字のノードは、正負の数（P1-3）を作るときに足す。 */
import type { EdNode } from './step.ts';

export type { EdNode };

/** 画面に出すマイナス（U+2212） */
const MINUS = '−';

export type Side = 'L' | 'R';
export interface Cursor {
  arr: EdNode[];
  pos: number;
}
export interface Editor {
  L: EdNode[];
  R: EdNode[];
  cur: Cursor;
  /** 画面の data-l / data-slot の番号 → 列（描くたびに作り直す） */
  lists: EdNode[][];
}

export function createEditor(): Editor {
  const L: EdNode[] = [],
    R: EdNode[] = [];
  return { L, R, cur: { arr: L, pos: 0 }, lists: [] };
}

/** カーソルが止まれる場所を、左から順にならべる */
export function edPositions(ed: Editor): Cursor[] {
  const out: Cursor[] = [];
  const walk = (arr: EdNode[]): void => {
    for (let i = 0; i <= arr.length; i++) {
      out.push({ arr, pos: i });
      const n = arr[i];
      if (i < arr.length && n.t === 'f') {
        walk(n.n);
        walk(n.d);
      }
    }
  };
  walk(ed.L);
  walk(ed.R);
  return out;
}
export function edIndex(ed: Editor, ps: Cursor[]): number {
  return ps.findIndex((p) => p.arr === ed.cur.arr && p.pos === ed.cur.pos);
}
export function edMove(ed: Editor, dir: number): void {
  const ps = edPositions(ed);
  const i = edIndex(ed, ps);
  const j = Math.max(0, Math.min(ps.length - 1, i + dir));
  ed.cur = ps[j];
}
function edParent(ed: Editor, arr: EdNode[]): { arr: EdNode[]; idx: number; which: 'n' | 'd' } | null {
  let found: { arr: EdNode[]; idx: number; which: 'n' | 'd' } | null = null;
  const walk = (list: EdNode[]): void => {
    list.forEach((n, i) => {
      if (n.t !== 'f') return;
      if (n.n === arr) found = { arr: list, idx: i, which: 'n' };
      else if (n.d === arr) found = { arr: list, idx: i, which: 'd' };
      else {
        walk(n.n);
        walk(n.d);
      }
    });
  };
  walk(ed.L);
  walk(ed.R);
  return found;
}
const isAtom = (n: EdNode | undefined): boolean => !!n && n.t === 'c' && /[0-9.x]/.test(n.v);

/** キーを1つ入れる。k は 1文字、または 'frac'（分数）・'paren'（かっこ）。 */
export function edInsert(ed: Editor, k: string): void {
  const c = ed.cur;
  if (k === 'frac') {
    const f: { t: 'f'; n: EdNode[]; d: EdNode[] } = { t: 'f', n: [], d: [] };
    const prev = c.arr[c.pos - 1];
    let take = 0;
    if (prev && prev.t === 'c' && prev.v === ')') {
      /* 直前が「)」なら、対応する「(」までを分子にする */
      let depth = 0;
      for (let i = c.pos - 1; i >= 0; i--) {
        const n = c.arr[i],
          v = n.t === 'c' ? n.v : '';
        if (v === ')') depth++;
        else if (v === '(') {
          depth--;
          if (depth === 0) {
            take = c.pos - i;
            break;
          }
        }
      }
    } else {
      /* 直前の数や x を分子にする */
      let i = c.pos - 1;
      while (i >= 0 && isAtom(c.arr[i])) {
        take++;
        i--;
      }
    }
    if (take > 0) {
      f.n = c.arr.splice(c.pos - take, take);
      c.pos -= take;
      c.arr.splice(c.pos, 0, f);
      ed.cur = { arr: f.d, pos: 0 };
    } else {
      c.arr.splice(c.pos, 0, f);
      ed.cur = { arr: f.n, pos: 0 };
    }
    return;
  }
  if (k === 'paren') {
    c.arr.splice(c.pos, 0, { t: 'c', v: '(' }, { t: 'c', v: ')' });
    c.pos++;
    return;
  }
  c.arr.splice(c.pos, 0, { t: 'c', v: k });
  c.pos++;
}

/** 1つ消す（削除キー） */
export function edBack(ed: Editor): void {
  const c = ed.cur;
  if (c.pos > 0) {
    const n = c.arr[c.pos - 1];
    if (n.t === 'f' && (n.n.length || n.d.length)) {
      ed.cur = { arr: n.d, pos: n.d.length };
      return;
    }
    c.arr.splice(c.pos - 1, 1);
    c.pos--;
    return;
  }
  const p = edParent(ed, c.arr);
  if (p) {
    const f = p.arr[p.idx];
    if (f.t !== 'f') return;
    if (p.which === 'd') {
      ed.cur = { arr: f.n, pos: f.n.length };
      return;
    }
    if (!f.n.length && !f.d.length) p.arr.splice(p.idx, 1);
    ed.cur = { arr: p.arr, pos: p.idx };
    return;
  }
  if (c.arr === ed.R) ed.cur = { arr: ed.L, pos: ed.L.length };
}

const EDISP: Record<string, string> = { '-': MINUS, '*': '×', '/': '÷', x: 'x' };
export function edRenderList(ed: Editor, arr: EdNode[]): string {
  const li = ed.lists.push(arr) - 1;
  let h = '';
  for (let i = 0; i <= arr.length; i++) {
    if (ed.cur.arr === arr && ed.cur.pos === i) h += '<span class="caret"></span>';
    if (i === arr.length) break;
    const n = arr[i];
    if (n.t === 'c') {
      const cls = n.v === 'x' ? ' x' : /[+\-*/]/.test(n.v) ? ' o' : '';
      h += `<span class="ek${cls}" data-l="${li}" data-i="${i}">${EDISP[n.v] || n.v}</span>`;
    } else {
      const nl = ed.lists.length;
      const num = edRenderList(ed, n.n),
        den = edRenderList(ed, n.d);
      const act = (a: EdNode[]): string => (ed.cur.arr === a ? ' act' : '');
      h += `<span class="efr"><span class="efn${n.n.length ? '' : ' empty'}${act(n.n)}" data-slot="${nl}">${num}</span><span class="efb"></span><span class="efd${n.d.length ? '' : ' empty'}${act(n.d)}" data-slot="${nl + 1}">${den}</span></span>`;
    }
  }
  return h;
}
/** その列が、左辺・右辺のどちらの中にあるか */
export function edSideOf(ed: Editor, arr: EdNode[]): Side {
  const has = (list: EdNode[]): boolean => list === arr || list.some((n) => n.t === 'f' && (has(n.n) || has(n.d)));
  return has(ed.L) ? 'L' : 'R';
}
/** 左辺・右辺の HTML と、いまカーソルがある辺 */
export function edRenderSides(ed: Editor): { L: string; R: string; on: Side } {
  ed.lists = [];
  const html = { L: '', R: '' };
  for (const s of ['L', 'R'] as const) {
    const arr = ed[s];
    let h = edRenderList(ed, arr);
    if (!arr.length && ed.cur.arr !== arr) h = '<span class="ph"></span>';
    html[s] = h;
  }
  return { L: html.L, R: html.R, on: edSideOf(ed, ed.cur.arr) };
}

/** 式を入れ直す（カーソルは右辺の最後へ） */
export function edFill(ed: Editor, L: EdNode[], R: EdNode[]): void {
  ed.L.length = 0;
  ed.R.length = 0;
  ed.L.push(...L);
  ed.R.push(...R);
  ed.cur = { arr: ed.R, pos: ed.R.length };
}

/** 文字のならび → ノード列（空白はとばす） */
export const edChars = (s: string): EdNode[] => [...s].filter((ch) => ch !== ' ').map((v) => ({ t: 'c', v }));

const OK_CHARS = new Set('0123456789x+-*/().');
/** 保存しておいた下書きなど、外から来たデータをノード列として確かめる。おかしければ null。 */
export function sanitizeNodes(x: unknown, depth: number = 0): EdNode[] | null {
  if (!Array.isArray(x) || x.length > 200 || depth > 8) return null;
  const out: EdNode[] = [];
  for (const n of x as unknown[]) {
    if (!n || typeof n !== 'object') return null;
    const o = n as { t?: unknown; v?: unknown; n?: unknown; d?: unknown };
    if (o.t === 'c' && typeof o.v === 'string' && OK_CHARS.has(o.v)) out.push({ t: 'c', v: o.v });
    else if (o.t === 'f') {
      const nn = sanitizeNodes(o.n, depth + 1),
        dd = sanitizeNodes(o.d, depth + 1);
      if (!nn || !dd) return null;
      out.push({ t: 'f', n: nn, d: dd });
    } else return null;
  }
  return out;
}
