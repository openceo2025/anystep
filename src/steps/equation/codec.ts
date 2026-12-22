/* 共有URL用：式を、URLにそのまま置ける短い文字列（コード）にする。DOM には依存しない。
 *
 * 使う文字は英数字と「-」「.」だけ。LINE やメールでリンクが途中で切れないようにするため、
 * かっこや「+」「=」は使わない。
 *
 *   0-9 . x   そのまま          P  +        -  −
 *   T  ×      D  ÷             O  (        C  )
 *   F 分子 V 分母 Z  分数        E  ＝（左辺と右辺の区切り）
 *
 *   例）4x − 9 = 11        →  4x-9E11
 *       (2x+3)/4 = x − 1/2 →  F2xP3V4ZEx-F1V2Z
 *
 * コードは「入力エディタのノード列」をそのまま写したもの。分数（上下に書く）と ÷ を区別できる。
 */
import { Q1, qdecPlaces, qeq, qint, type Rat } from '../../core/rational.ts';
import type { Equation, Fmt, Term } from './model.ts';
import type { EdNode } from './parse.ts';

/** コードの長さの上限（URL が長くなりすぎないように） */
export const MAX_LEN = 240;
/** 分数の中に分数を入れられる段の数 */
export const MAX_DEPTH = 3;

const TO_CODE: Record<string, string> = { '+': 'P', '-': '-', '*': 'T', '/': 'D', '(': 'O', ')': 'C', '.': '.', x: 'x' };
const FROM_CODE: Record<string, string> = Object.fromEntries(Object.entries(TO_CODE).map(([k, v]) => [v, k]));
const isDigit = (ch: string): boolean => ch >= '0' && ch <= '9';

function enc(arr: EdNode[]): string {
  return arr
    .map((n) => {
      if (n.t === 'f') return 'F' + enc(n.n) + 'V' + enc(n.d) + 'Z';
      if (n.t !== 'c') throw new Error('コードにできないノード: ' + n.t);
      if (isDigit(n.v)) return n.v;
      const c = TO_CODE[n.v];
      if (!c) throw new Error('コードにできない文字: ' + n.v);
      return c;
    })
    .join('');
}

/** 左辺・右辺のノード列 → コード */
export function encodeNodes(L: EdNode[], R: EdNode[]): string {
  return enc(L) + 'E' + enc(R);
}

/** コード → 左辺・右辺のノード列。読めないコードは null（例外は投げない）。 */
export function decodeNodes(code: string): { L: EdNode[]; R: EdNode[] } | null {
  if (typeof code !== 'string' || !code.length || code.length > MAX_LEN) return null;
  let i = 0;
  const fail = new Error('bad code');
  function list(depth: number, stop: string): EdNode[] {
    const out: EdNode[] = [];
    while (i < code.length) {
      const ch = code[i];
      if (ch === stop) break;
      i++;
      if (isDigit(ch)) out.push({ t: 'c', v: ch });
      else if (ch === 'F') {
        if (depth >= MAX_DEPTH) throw fail;
        const n = list(depth + 1, 'V');
        if (code[i++] !== 'V') throw fail;
        const d = list(depth + 1, 'Z');
        if (code[i++] !== 'Z') throw fail;
        out.push({ t: 'f', n, d });
      } else {
        const v = FROM_CODE[ch];
        if (!v) throw fail;
        out.push({ t: 'c', v });
      }
    }
    return out;
  }
  try {
    const L = list(0, 'E');
    if (code[i++] !== 'E') return null;
    const R = list(0, '');
    if (i !== code.length) return null;
    return { L, R };
  } catch (e) {
    if (e === fail) return null;
    throw e;
  }
}

/* ---- 項の列 → ノード列（ランダム出題の問題を共有できるようにする）---- */
const chars = (s: string): EdNode[] => [...s].map((v) => ({ t: 'c', v }));

function numNodes(q: Rat, fmt: Fmt): EdNode[] {
  if (q.d === 1) return chars(String(q.n));
  if (fmt === 'd') {
    const k = qdecPlaces(q);
    if (k >= 0) return chars((q.n / q.d).toFixed(k));
  }
  return [{ t: 'f', n: chars(String(q.n)), d: chars(String(q.d)) }];
}
function termNodes(t: Term): EdNode[] {
  switch (t.k) {
    case 'n':
      return numNodes(t.v, t.fmt);
    case 'x':
      if (qeq(t.c, Q1)) return chars('x');
      if (t.fmt === 'xf' && !qint(t.c)) return [{ t: 'f', n: chars((t.c.n === 1 ? '' : String(t.c.n)) + 'x'), d: chars(String(t.c.d)) }];
      return [...numNodes(t.c, t.fmt), ...chars('x')];
    case 'p':
      return [...(qeq(t.c, Q1) ? [] : numNodes(t.c, t.cfmt)), ...chars('('), ...sumNodes(t.items), ...chars(')')];
    case 'f':
      return [{ t: 'f', n: sumNodes(t.items), d: chars(String(t.den)) }];
    default:
      throw new Error('表示用の項は共有できません: ' + t.k);
  }
}
function sumNodes(items: Term[]): EdNode[] {
  return items.flatMap((t, i) => [...(t.s < 0 ? chars('-') : i === 0 ? [] : chars('+')), ...termNodes(t)]);
}

/** 方程式（項の列）を、入力エディタで打ったときと同じノード列にする */
export function unparse(eq: Equation): { L: EdNode[]; R: EdNode[] } {
  return { L: sumNodes(eq.L), R: sumNodes(eq.R) };
}

/** 方程式 → コード */
export function encodeEquation(eq: Equation): string {
  const n = unparse(eq);
  return encodeNodes(n.L, n.R);
}
