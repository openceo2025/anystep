/* 式の入力エディタ（中身と操作だけ。画面には依存しない）。
 *
 * 式は「ノードの列」で持つ。
 *   {t:'c', v:'3'|'x'|'+'|'-'|'*'|'/'|'.'|'('|')'|…}   1文字
 *   {t:'f', n:[...], d:[...]}                          分数（分子の列・分母の列）
 *   {t:'p', e:[...]}                                   累乗の指数（すぐ左の数・文字・かっこにつく）
 *   {t:'r', a:[...]}                                   根号（√ の中の列）
 * カーソルは「どの列の、何番目のすきまにいるか」。
 *
 * 入力欄はいくつでも持てる（F）。方程式STEP は左辺・右辺の2つで、L と R という名前でも使える。
 * 分数だけの式での動きは、旧版（legacy/）と同じ。tests/equation.editor.test.ts で1操作ごとにくらべている。 */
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
  /** 入力欄（左から、上から順に） */
  readonly F: EdNode[][];
  /** 1つめと2つめの欄（方程式STEP の左辺・右辺） */
  readonly L: EdNode[];
  readonly R: EdNode[];
  cur: Cursor;
  /** 画面の data-l / data-slot の番号 → 列（描くたびに作り直す） */
  lists: EdNode[][];
  /** 数の前の符号（−3 の −）を、ひき算の − と見分けて描く（新しい単元） */
  signs?: boolean;
}

export function createEditor(fields: number = 2): Editor {
  const F: EdNode[][] = Array.from({ length: Math.max(1, fields) }, () => []);
  return { F, L: F[0], R: F[1] ?? F[0], cur: { arr: F[0], pos: 0 }, lists: [] };
}

/** そのノードの中にある列（分数なら分子と分母） */
export function edKids(n: EdNode): EdNode[][] {
  switch (n.t) {
    case 'f':
      return [n.n, n.d];
    case 'p':
      return [n.e];
    case 'r':
      return [n.a];
    default:
      return [];
  }
}

/** カーソルが止まれる場所を、左から順にならべる */
export function edPositions(ed: Editor): Cursor[] {
  const out: Cursor[] = [];
  const walk = (arr: EdNode[]): void => {
    for (let i = 0; i <= arr.length; i++) {
      out.push({ arr, pos: i });
      if (i < arr.length) edKids(arr[i]).forEach(walk);
    }
  };
  ed.F.forEach(walk);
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
interface Parent {
  arr: EdNode[];
  idx: number;
  /** 親のノードの、何番目の列か（分数なら 0 が分子、1 が分母） */
  which: number;
}
function edParent(ed: Editor, arr: EdNode[]): Parent | null {
  let found: Parent | null = null;
  const walk = (list: EdNode[]): void => {
    list.forEach((n, i) => {
      edKids(n).forEach((kid, w) => {
        if (kid === arr) found = { arr: list, idx: i, which: w };
        else walk(kid);
      });
    });
  };
  ed.F.forEach(walk);
  return found;
}
/** 分数キーをおしたときに、分子に取りこむもの（数・文字・累乗・根号） */
const isAtom = (n: EdNode | undefined): boolean => !!n && (n.t === 'c' ? /[0-9.a-zπ]/.test(n.v) : n.t !== 'f');

/** キーを1つ入れる。k は 1文字、または次のどれか：
 *   'frac' 分数、'paren' かっこ、'pow' 累乗（指数を打つ）、'sq' 2乗、'root' 根号 */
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
      /* 直前の数や文字を分子にする */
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
  if (k === 'pow') {
    const p: { t: 'p'; e: EdNode[] } = { t: 'p', e: [] };
    c.arr.splice(c.pos, 0, p);
    ed.cur = { arr: p.e, pos: 0 };
    return;
  }
  if (k === 'sq') {
    c.arr.splice(c.pos, 0, { t: 'p', e: [{ t: 'c', v: '2' }] });
    c.pos++;
    return;
  }
  if (k === 'root') {
    const r: { t: 'r'; a: EdNode[] } = { t: 'r', a: [] };
    c.arr.splice(c.pos, 0, r);
    ed.cur = { arr: r.a, pos: 0 };
    return;
  }
  c.arr.splice(c.pos, 0, { t: 'c', v: k });
  c.pos++;
}

/** 1つ消す（削除キー） */
export function edBack(ed: Editor): void {
  const c = ed.cur;
  if (c.pos > 0) {
    const kids = edKids(c.arr[c.pos - 1]);
    if (kids.some((k) => k.length)) {
      /* 分数・累乗・根号は、いきなり全部を消さずに、まず中へ入る */
      const last = kids[kids.length - 1];
      ed.cur = { arr: last, pos: last.length };
      return;
    }
    c.arr.splice(c.pos - 1, 1);
    c.pos--;
    return;
  }
  const p = edParent(ed, c.arr);
  if (p) {
    const kids = edKids(p.arr[p.idx]);
    if (p.which > 0) {
      const before = kids[p.which - 1];
      ed.cur = { arr: before, pos: before.length };
      return;
    }
    if (kids.every((k) => !k.length)) p.arr.splice(p.idx, 1);
    ed.cur = { arr: p.arr, pos: p.idx };
    return;
  }
  /* 欄の先頭：1つ前の欄の最後へ */
  const f = ed.F.indexOf(c.arr);
  if (f > 0) ed.cur = { arr: ed.F[f - 1], pos: ed.F[f - 1].length };
}

const EDISP: Record<string, string> = { '-': MINUS, '*': '×', '/': '÷', '<': '&lt;', '>': '&gt;' };
export function edRenderList(ed: Editor, arr: EdNode[]): string {
  const li = ed.lists.push(arr) - 1;
  let h = '';
  for (let i = 0; i <= arr.length; i++) {
    if (ed.cur.arr === arr && ed.cur.pos === i) h += '<span class="caret"></span>';
    if (i === arr.length) break;
    const n = arr[i];
    if (n.t === 'c') {
      /* sgn：数の前の符号（先頭・かっこのすぐあと・記号のすぐあと の + −）。間をつめて見せるのは新しい単元だけ（kit.css） */
      const before = arr[i - 1];
      const sign = ed.signs && /[+-]/.test(n.v) && (!before || (before.t === 'c' && /[(+\-*/=<>≦≧:,]/.test(before.v)));
      const cls = /[a-z]/.test(n.v) ? ' x' : sign ? ' o sgn' : /[+\-*/=<>≦≧:]/.test(n.v) ? ' o' : '';
      h += `<span class="ek${cls}" data-l="${li}" data-i="${i}">${EDISP[n.v] || n.v}</span>`;
      continue;
    }
    const nl = ed.lists.length;
    const act = (a: EdNode[]): string => (a.length ? '' : ' empty') + (ed.cur.arr === a ? ' act' : '');
    if (n.t === 'f') {
      const num = edRenderList(ed, n.n);
      /* 分母の番号は、分子を描いたあとで数える。旧版は「分子の次」と決めていたので、分子の中にも分数があると、
       * 分母をタップしたときに別の列へとんでいた（2026-12-23 に直した） */
      const dl = ed.lists.length;
      const den = edRenderList(ed, n.d);
      h += `<span class="efr"><span class="efn${act(n.n)}" data-slot="${nl}">${num}</span><span class="efb"></span><span class="efd${act(n.d)}" data-slot="${dl}">${den}</span></span>`;
    } else if (n.t === 'p') h += `<span class="epw${act(n.e)}" data-slot="${nl}">${edRenderList(ed, n.e)}</span>`;
    else
      h += `<span class="ert"><svg class="rk" viewBox="0 0 10 20" preserveAspectRatio="none" aria-hidden="true"><path d="M0.4 12.4 L2.6 11 L5.4 18.6 L9.9 0.7" vector-effect="non-scaling-stroke"/></svg><span class="era${act(n.a)}" data-slot="${nl}">${edRenderList(ed, n.a)}</span></span>`;
  }
  return h;
}
/** その列が、何番目の欄の中にあるか（無ければ -1） */
export function edFieldOf(ed: Editor, arr: EdNode[]): number {
  const has = (list: EdNode[]): boolean => list === arr || list.some((n) => edKids(n).some(has));
  return ed.F.findIndex(has);
}
/** その列が、左辺・右辺のどちらの中にあるか */
export const edSideOf = (ed: Editor, arr: EdNode[]): Side => (edFieldOf(ed, arr) === 0 ? 'L' : 'R');

/** すべての欄の HTML と、いまカーソルがある欄の番号 */
export function edRender(ed: Editor): { html: string[]; on: number } {
  ed.lists = [];
  const html = ed.F.map((arr) => {
    const h = edRenderList(ed, arr);
    return !arr.length && ed.cur.arr !== arr ? '<span class="ph"></span>' : h;
  });
  return { html, on: edFieldOf(ed, ed.cur.arr) };
}
/** 左辺・右辺の HTML と、いまカーソルがある辺 */
export function edRenderSides(ed: Editor): { L: string; R: string; on: Side } {
  const { html, on } = edRender(ed);
  return { L: html[0], R: html[1], on: on === 0 ? 'L' : 'R' };
}

/** 式を入れ直す（カーソルは最後の欄の最後へ） */
export function edFill(ed: Editor, ...lists: EdNode[][]): void {
  ed.F.forEach((f, i) => {
    f.length = 0;
    f.push(...(lists[i] ?? []));
  });
  const last = ed.F[ed.F.length - 1];
  ed.cur = { arr: last, pos: last.length };
}

/** 文字のならび → ノード列（空白はとばす） */
export const edChars = (s: string): EdNode[] => [...s].filter((ch) => ch !== ' ').map((v) => ({ t: 'c', v }));

/** 方程式STEP の入力で使える文字 */
const OK_CHARS = '0123456789x+-*/().';
/** 保存しておいた下書きなど、外から来たデータをノード列として確かめる。おかしければ null。
 *  chars は使ってよい文字。ext を true にすると、累乗と根号も通す。 */
export function sanitizeNodes(x: unknown, depth: number = 0, chars: string = OK_CHARS, ext: boolean = false): EdNode[] | null {
  if (!Array.isArray(x) || x.length > 200 || depth > 8) return null;
  const out: EdNode[] = [];
  for (const n of x as unknown[]) {
    if (!n || typeof n !== 'object') return null;
    const o = n as { t?: unknown; v?: unknown; n?: unknown; d?: unknown; e?: unknown; a?: unknown };
    const inner = (v: unknown): EdNode[] | null => sanitizeNodes(v, depth + 1, chars, ext);
    if (o.t === 'c' && typeof o.v === 'string' && o.v.length === 1 && chars.includes(o.v)) out.push({ t: 'c', v: o.v });
    else if (o.t === 'f') {
      const nn = inner(o.n),
        dd = inner(o.d);
      if (!nn || !dd) return null;
      out.push({ t: 'f', n: nn, d: dd });
    } else if (ext && o.t === 'p') {
      const e = inner(o.e);
      if (!e) return null;
      out.push({ t: 'p', e });
    } else if (ext && o.t === 'r') {
      const a = inner(o.a);
      if (!a) return null;
      out.push({ t: 'r', a });
    } else return null;
  }
  return out;
}
