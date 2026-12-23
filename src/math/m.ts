/* 式の見た目の部品（M）と、それを短く書くための記法（mx）。
 *
 * どの単元でも、式は「M の木」にしてから画面に出す。M は HTML の文字列・ただの文字・幅の見積もりの3つに変えられる。
 * 画面には依存しない（文字列を返すだけ）ので、Node のテストで、すべての問題の式をそのまま確かめられる。
 *
 * 動きのしくみ：同じ data-id の部品は「同じもの」として、前の行から次の行へすべって動く（src/core/anim.ts）。
 * id をつけていない部品には linkM が、前の行と見くらべて自動で id をつける。
 *
 * ---- mx の記法 ----
 *   3  2.5            数                         x  a            斜体の文字（小文字）
 *   A  ABC            立体（点の名前）            \V             斜体の大文字（面積 S・体積 V など）
 *   + - × ÷ ±         演算記号（- は − になる）   = < > ≦ ≧ ≠ ≒ ≡ ∽ ⊥ //（平行）  関係の記号
 *   [1/3]             分数（[ 分子 / 分母 ]）     x^2  x^{10}    累乗        a_1   下つき
 *   √3  √{12}         根号                       (…) |…| \{…\}  かっこ・絶対値・中かっこ
 *   'cm'              立体の文字（単位など）      "ことば"        画面の書体のことば（かな・漢字は "" なしでもよい）
 *   #a{…}             色ペン（a 青 b だいだい c 緑 d 紫 e 赤 g 灰）。図の色と合わせて使う
 *   @id{…}            id をつける                 !{…}           わくで強調
 *   ~{6}{2}           約分の線（6 を消して 2 と書く）   ⌒{AB}     弧
 *   &x{-3x}           項の札（x 青・c 黄・y 緑・z 赤・b わくだけ）。はじめの + − は項の符号になる
 */
import { wrapHTML } from '../core/phrase.ts';

export type Pen = 'a' | 'b' | 'c' | 'd' | 'e' | 'g' | 'k';
export const PENS: readonly Pen[] = ['a', 'b', 'c', 'd', 'e', 'g', 'k'];

/** 文字の種類：n 数、i 斜体の文字、r 立体、o 演算記号、u 前につく符号、e 関係の記号、t ことば、s 図形の記号 */
export type SymFont = 'n' | 'i' | 'r' | 'o' | 'u' | 'e' | 't' | 's';
/** 項の札の色：x 青、c 黄、y 緑、z 赤、b わくだけ（かっこのまとまり） */
export type TermKind = 'x' | 'c' | 'y' | 'z' | 'b';

export interface MSym {
  k: 's';
  v: string;
  f: SymFont;
  id?: string;
}
export interface MRow {
  k: 'r';
  a: M[];
  id?: string;
  pen?: Pen;
  /** わくで強調 */
  ring?: boolean;
}
export interface MFrac {
  k: 'f';
  n: M;
  d: M;
  id?: string;
}
export interface MSup {
  k: '^' | '_';
  b: M;
  e: M;
  id?: string;
}
export interface MRoot {
  k: 'q';
  a: M;
  id?: string;
}
export interface MPar {
  k: '(';
  a: M;
  o: string;
  c: string;
  id?: string;
}
export interface MTerm {
  k: 't';
  s: 1 | -1;
  a: M;
  kind: TermKind;
  id?: string;
  /** 先頭でも + を書く */
  plus?: boolean;
  /** わくで強調 */
  hl?: boolean;
  /** 打ち消し線 */
  cx?: boolean;
}
export interface MCut {
  k: 'x';
  a: M;
  memo?: M;
  id?: string;
}
/** たてよこに並べた式（連立方程式・筆算）。brace は左の大きな中かっこ、rules は横線を引く行（その行の上） */
export interface MGrid {
  k: 'g';
  rows: (M | null)[][];
  brace?: boolean;
  rules?: number[];
  /** 列ごとの寄せ（l c r）。例：'rcl' */
  align?: string;
  id?: string;
}
export interface MArc {
  k: 'u';
  a: M;
  id?: string;
}
export type M = MSym | MRow | MFrac | MSup | MRoot | MPar | MTerm | MCut | MGrid | MArc;

/** 画面に出すマイナス（U+2212） */
export const MINUS = '−';

/* ---- 組み立てる道具（プログラムから M を作るとき） ---- */

export const sym = (v: string, f: SymFont, id?: string): MSym => (id ? { k: 's', v, f, id } : { k: 's', v, f });
export const row = (a: M[], id?: string): MRow => (id ? { k: 'r', a, id } : { k: 'r', a });
export const op = (v: string, id?: string): MSym => sym(v === '-' ? MINUS : v, 'o', id);
export const rel = (v: string, id?: string): MSym => sym(v, 'e', id);
export const frac = (n: M | string, d: M | string, id?: string): MFrac => ({ k: 'f', n: toM(n), d: toM(d), ...(id ? { id } : {}) });
export const sup = (b: M | string, e: M | string | number, id?: string): MSup => ({ k: '^', b: toM(b), e: toM(typeof e === 'number' ? String(e) : e), ...(id ? { id } : {}) });
export const root = (a: M | string, id?: string): MRoot => ({ k: 'q', a: toM(a), ...(id ? { id } : {}) });
export const par = (a: M | string, id?: string, o: string = '(', c: string = ')'): MPar => ({ k: '(', a: toM(a), o, c, ...(id ? { id } : {}) });
export const term = (s: 1 | -1, a: M | string, kind: TermKind, id?: string): MTerm => ({ k: 't', s, a: toM(a), kind, ...(id ? { id } : {}) });
export const pen = (p: Pen, a: M | string): MRow => {
  const m = toM(a);
  return { k: 'r', a: m.k === 'r' && !m.pen && !m.id ? m.a : [m], pen: p };
};
export const grid = (rows: (M | string | null)[][], opt: Omit<MGrid, 'k' | 'rows'> = {}): MGrid => ({
  k: 'g',
  rows: rows.map((r) => r.map((c) => (c === null ? null : toM(c)))),
  ...opt,
});
export const toM = (x: M | string): M => (typeof x === 'string' ? mx(x) : x);

/* ---- 記法を読む ---- */

const RELS = new Set(['=', '≠', '≒', '<', '>', '≦', '≧', '≡', '∽', '⊥', '→', '⇔', '//']);
const OPS = new Set(['+', MINUS, '×', '÷', '±', ':', '…']);
/** 図形の記号など、式の書体（Noto Serif）に入っていないので画面の書体で出すもの */
const SHAPES = new Set(['△', '∠', '□', '▱', '○', '●', '★', '☆', '▲', '■', '∴', '∵', '⋯', '↑', '↓', '←', '⇒']);
/** 書きまちがえやすい全角の記号は、式の記号に読みかえる */
const ALIAS: Record<string, string> = { '-': MINUS, '－': MINUS, '＝': '=', '＋': '+', '*': '×', '＜': '<', '＞': '>', '：': ':', '∥': '//', '⫽': '//' };
const isKana = (ch: string): boolean => /[぀-ヿ㐀-鿿々〆〇ー・、。「」『』（）！？％〜～℃①-⑳㎝㎠㎤　]/.test(ch);

/** mx の読みちがえは、書いた人（開発者）のまちがい。すぐ気づけるように例外にする。 */
class MxError extends Error {}

const cache = new Map<string, M>();

/** 記法の文字列 → M。同じ文字列は前に読んだものを写して返す（id をつけて回るので、同じ物は使いまわさない）。 */
export function mx(src: string): M {
  let m = cache.get(src);
  if (!m) {
    m = parse(src);
    if (cache.size > 4000) cache.clear();
    cache.set(src, m);
  }
  return cloneM(m);
}

export function cloneM<T extends M>(m: T): T {
  return JSON.parse(JSON.stringify(m)) as T;
}

/** かっこの無い分数か（色ペンや id で包んであるものも） */
const bareFrac = (x: M): boolean => x.k === 'f' || (x.k === 'r' && x.a.length === 1 && bareFrac(x.a[0]));

function parse(src: string): M {
  let i = 0;
  const fail = (why: string): never => {
    throw new MxError(`式の記法がおかしい（${why}、${i + 1}文字目）：${src}`);
  };

  /** stop のどれかの文字が来るまで読む（stop の文字は読まない） */
  function readRow(stop: string): MRow {
    const a: M[] = [];
    /* 中かっこの終わり「\\}」をさがすときは、「\\V」（斜体の大文字）の \\ では止まらない */
    const atStop = (): boolean => stop.includes(src[i]) && (src[i] !== '\\' || src[i + 1] === '}');
    while (i < src.length && !atStop()) {
      const at = readAtom();
      if (!at) continue;
      let m: M = at;
      while (i < src.length && (src[i] === '^' || src[i] === '_')) {
        const k = src[i] as '^' | '_';
        i++;
        /* 分数の2乗は、かっこが無いと、分子だけを2乗したように見える。書きわすれても、かっこをつける */
        if (k === '^' && bareFrac(m)) m = { k: '(', a: m, o: '(', c: ')' };
        m = { k, b: m, e: readArg() };
      }
      a.push(m);
    }
    fixUnary(a);
    return { k: 'r', a };
  }
  function braced(): MRow {
    if (src[i] !== '{') fail('{ が要る');
    i++;
    const r = readRow('}');
    if (src[i] !== '}') fail('} が無い');
    i++;
    return r;
  }
  function readArg(): M {
    if (src[i] === '{') return simplify(braced());
    const a = readAtom();
    return a ?? fail('中身が無い');
  }
  function quoted(q: string): string {
    const j = src.indexOf(q, i + 1);
    if (j < 0) fail(`${q} がとじていない`);
    const s = src.slice(i + 1, j);
    i = j + 1;
    return s;
  }

  function readAtom(): M | null {
    if (i >= src.length) return fail('式が途中で終わっている');
    const raw = src[i];
    const ch = ALIAS[raw] ?? raw;
    if (raw === ' ') {
      i++;
      return null;
    }
    if (/[0-9]/.test(raw)) {
      const m = /^[0-9]+(?:\.[0-9]+)?/.exec(src.slice(i))!;
      i += m[0].length;
      return sym(m[0], 'n');
    }
    if (/[a-zπℓ]/.test(raw)) {
      i++;
      return sym(raw, 'i');
    }
    if (/[A-Z]/.test(raw)) {
      const m = /^[A-Z]+′*/.exec(src.slice(i))!;
      i += m[0].length;
      return sym(m[0], 'r');
    }
    if (raw === '\\') {
      const nx = src[i + 1] ?? '';
      if (/[A-Z]/.test(nx)) {
        i += 2;
        return sym(nx, 'i');
      }
      if (nx === '{') {
        i += 2;
        const r = readRow('\\');
        if (src[i] !== '\\' || src[i + 1] !== '}') fail('\\} が無い');
        i += 2;
        return { k: '(', a: r, o: '{', c: '}' };
      }
      return fail(`\\${nx} は使えない`);
    }
    if (raw === "'") return sym(quoted("'"), 'r');
    /* 前後の空きは、画面で消えないように、消えない空き（U+00A0）にする */
    if (raw === '"') return sym(quoted('"').replace(/^ +| +$/g, (t) => '\u00a0'.repeat(t.length)), 't');
    if (raw === '[') {
      i++;
      const n = readRow('/');
      if (src[i] !== '/') fail('分数の / が無い');
      i++;
      const d = readRow(']');
      if (src[i] !== ']') fail('分数の ] が無い');
      i++;
      return { k: 'f', n: simplify(n), d: simplify(d) };
    }
    if (raw === '√') {
      i++;
      return { k: 'q', a: readArg() };
    }
    if (raw === '⌒') {
      i++;
      return { k: 'u', a: readArg() };
    }
    if (raw === '(') {
      i++;
      const r = readRow(')');
      if (src[i] !== ')') fail(') が無い');
      i++;
      return { k: '(', a: r, o: '(', c: ')' };
    }
    if (raw === '|') {
      i++;
      const r = readRow('|');
      if (src[i] !== '|') fail('| がとじていない');
      i++;
      return { k: '(', a: r, o: '|', c: '|' };
    }
    if (raw === '#') {
      const p = src[i + 1] as Pen;
      if (!PENS.includes(p)) fail('色ペンの名前がちがう');
      i += 2;
      return { ...braced(), pen: p };
    }
    if (raw === '@') {
      const m = /^@([A-Za-z0-9_.-]+)\{/.exec(src.slice(i));
      if (!m) return fail('@id{…} の形でない');
      i += m[0].length - 1;
      const r = braced();
      /* 中身が1つだけなら、その部品に id をつける（外がわに箱を作らない） */
      if (r.a.length === 1 && !r.a[0].id) {
        r.a[0].id = m[1];
        return r.a[0];
      }
      return { ...r, id: m[1] };
    }
    if (raw === '!') {
      i++;
      return { ...braced(), ring: true };
    }
    if (raw === '~') {
      i++;
      const a = simplify(braced());
      const memo = src[i] === '{' ? simplify(braced()) : undefined;
      return memo ? { k: 'x', a, memo } : { k: 'x', a };
    }
    if (raw === '&') {
      const m = /^&([xcyzb])(?:@([A-Za-z0-9_.-]+))?\{/.exec(src.slice(i));
      if (!m) return fail('&x{…} の形でない');
      i += m[0].length - 1;
      const r = braced();
      let s: 1 | -1 = 1,
        plus = false;
      const f = r.a[0];
      if (f && f.k === 's' && (f.v === '+' || f.v === MINUS)) {
        s = f.v === '+' ? 1 : -1;
        plus = f.v === '+';
        r.a.shift();
      }
      const t: MTerm = { k: 't', s, a: simplify(r), kind: m[1] as TermKind };
      if (plus) t.plus = true;
      if (m[2]) t.id = m[2];
      return t;
    }
    if (src.startsWith('//', i)) {
      i += 2;
      return sym('//', 'e');
    }
    if (RELS.has(ch)) {
      i++;
      return sym(ch, 'e');
    }
    if (OPS.has(ch)) {
      i++;
      return sym(ch, 'o');
    }
    if (raw === '°' || raw === '%' || raw === '′' || raw === ',' || raw === '.') {
      i++;
      /* 「48, 72, 84」のように、うしろに空きを書いたら、あけて出す（12,345 と見まちがえないように） */
      return sym(raw === ',' && src[i] === ' ' ? ',\u2009' : raw, 'r');
    }
    if (SHAPES.has(raw)) {
      i++;
      return sym(raw, 's');
    }
    if (isKana(raw)) {
      let j = i;
      while (j < src.length && isKana(src[j]) && !ALIAS[src[j]]) j++;
      const s = src.slice(i, j);
      i = j;
      return sym(s, 't');
    }
    return fail(`「${raw}」は使えない`);
  }

  const r = readRow('');
  if (i < src.length) fail('読みきれない');
  return simplify(r);
}

/** 部品が1つだけの行は、その部品そのものにする */
const simplify = (r: MRow): M => (r.a.length === 1 && !r.pen && !r.id && !r.ring ? r.a[0] : r);

/** 「直径＋半径」「代金−100」のように、漢字・カタカナの名前のうしろの + − は、「たす・ひく」。
 *  「答えは −3」「（ −3」のように、助詞や区切りのうしろなら「符号」 */
const NOUN = /[一-龠々〆ァ-ヶー）」]$/;
/** 先頭や、記号のすぐあとの + − は「符号」にする（前後に間をあけない） */
export function fixUnary(a: M[]): void {
  let prev: M | null = null;
  for (const m of a) {
    /* 「−8, −1, 6」のように、コンマのあとの − は、ひき算ではなく符号 */
    const head = !prev || (prev.k === 's' && (/^[,，、]$/.test(prev.v.trim()) || (prev.f === 'o' && prev.v !== '…') || prev.f === 'e' || prev.f === 'u' || (prev.f === 't' && !NOUN.test(prev.v))));
    if (m.k === 's' && m.f === 'o' && (m.v === '+' || m.v === MINUS || m.v === '±')) {
      if (head) m.f = 'u';
    } else if (m.k === 'r' && !head) {
      /* 5#e{-8} のように、色ペンの中の先頭にある − は、外から見れば「ひく」。まとまりの中だけを見て符号にしたのを、もどす */
      const f = m.a[0];
      if (f && f.k === 's' && f.f === 'u') f.f = 'o';
    }
    prev = m;
  }
}

/* ---- HTML にする ---- */

const ESC: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
export const esc = (s: string): string => s.replace(/[&<>"]/g, (c) => ESC[c]);
const FONT_CLS: Record<SymFont, string> = { n: 'mn', i: 'mi', r: 'mr', o: 'mo', u: 'mu', e: 'me', t: 'mt', s: 'ms' };
const idAttr = (id?: string, suffix: string = ''): string => (id ? ` data-id="${esc(id)}${suffix}"` : '');
const KIND_CLS: Record<TermKind, string> = { x: 'tx', c: 'tc', y: 'ty', z: 'tz', b: 'tb' };

/** 高さの見積もり（1 = ふつうの文字1つぶん）。かっこや根号をのばすのに使う。 */
export function mHeight(m: M): number {
  switch (m.k) {
    case 's':
      return 1;
    case 'r':
      return Math.max(1, ...m.a.map(mHeight));
    case 'f':
      return 0.92 * (mHeight(m.n) + mHeight(m.d)) + 0.1;
    case '^':
      return mHeight(m.b) + 0.2;
    case '_':
      return mHeight(m.b) + 0.1;
    case 'q':
      return mHeight(m.a) + 0.12;
    case 'g':
      return m.rows.reduce((h, r) => h + Math.max(1, ...r.map((c) => (c ? mHeight(c) : 0))) + 0.15, 0);
    default:
      return mHeight(m.a);
  }
}

const parHTML = (ch: string, h: number, id: string | undefined, side: 'o' | 'c'): string => {
  const st = h > 1.35 ? ` style="transform:scaleY(${Math.min(4, h * 0.86).toFixed(2)})"` : '';
  return `<span class="pa${ch === '|' ? ' pb' : ''}"${idAttr(id, side)}><span class="pg"${st}>${ch}</span></span>`;
};

/** M → HTML。lead は「行の先頭（または = のすぐあと）にある」。項の札の + を省くかどうかに使う。 */
export function mHTML(m: M, lead: boolean = true): string {
  switch (m.k) {
    case 's':
      if (m.v === '//') return `<span class="me par"${idAttr(m.id)}><i></i><i></i></span>`;
      return `<span class="${FONT_CLS[m.f]}"${idAttr(m.id)}>${esc(m.v)}</span>`;
    case 'r': {
      const inner = rowHTML(m.a, lead);
      if (!m.pen && !m.id && !m.ring) return inner;
      const cls = ['mrow', m.pen ? 'pen-' + m.pen : '', m.ring ? 'mring' : ''].filter(Boolean).join(' ');
      return `<span class="${cls}"${idAttr(m.id)}>${inner}</span>`;
    }
    case 'f':
      return `<span class="fr nb"><span class="fn">${mHTML(m.n)}</span><span class="fb"${idAttr(m.id)}></span><span class="fd">${mHTML(m.d)}</span></span>`;
    case '^':
      return `<span class="msp">${mHTML(m.b, lead)}<span class="mex">${mHTML(m.e)}</span></span>`;
    case '_':
      return `<span class="msp">${mHTML(m.b, lead)}<span class="msb">${mHTML(m.e)}</span></span>`;
    case 'q':
      return `<span class="mrt"><svg class="rk"${idAttr(m.id, 'h')} viewBox="0 0 10 20" preserveAspectRatio="none" aria-hidden="true"><path d="M0.4 12.4 L2.6 11 L5.4 18.6 L9.9 0.7" vector-effect="non-scaling-stroke"/></svg><span class="ra"><span class="rl"${idAttr(m.id, 'l')}></span>${mHTML(m.a)}</span></span>`;
    case '(': {
      const h = mHeight(m.a);
      return `<span class="pw">${parHTML(m.o, h, m.id, 'o')}${mHTML(m.a)}${parHTML(m.c, h, m.id, 'c')}</span>`;
    }
    case 't': {
      const cls = ['tm', KIND_CLS[m.kind], m.hl ? 'hlt' : '', m.cx ? 'cx' : ''].filter(Boolean).join(' ');
      const showPlus = !lead || m.plus;
      const sg = m.s < 0 || showPlus ? `<span class="sg${lead ? ' ld' : ''}">${m.s < 0 ? MINUS : '+'}</span>` : '';
      return `<span class="${cls}"${idAttr(m.id)}>${sg}${mHTML(m.a)}</span>`;
    }
    case 'x':
      return m.memo
        ? `<span class="rd"><span class="old"${idAttr(m.id)}>${mHTML(m.a)}</span><span class="memo"${idAttr(m.id, 'r')}>${mHTML(m.memo)}</span></span>`
        : `<span class="rd"><span class="old"${idAttr(m.id)}>${mHTML(m.a)}</span></span>`;
    case 'u':
      return `<span class="marc"${idAttr(m.id)}>${mHTML(m.a)}</span>`;
    case 'g': {
      const nc = Math.max(...m.rows.map((r) => r.length));
      const al = m.align ?? 'c'.repeat(nc);
      const rules = new Set(m.rules ?? []);
      /* 横線は、列ごとではなく、行ぜんたいで1本にする（列の間で切れたり、ずれたりしないように） */
      const cells = m.rows
        .map(
          (r, ri) =>
            (rules.has(ri) ? '<span class="grl"></span>' : '') +
            Array.from({ length: nc }, (_, ci) => {
              const c = r[ci];
              return `<span class="gcell al-${al[ci] ?? 'c'}">${c ? mHTML(c, ci === 0) : ''}</span>`;
            }).join(''),
        )
        .join('');
      const g = `<span class="mg" style="grid-template-columns:repeat(${nc},auto)">${cells}</span>`;
      if (!m.brace) return g;
      return `<span class="msys"><svg class="mbr"${idAttr(m.id, 'b')} viewBox="0 0 10 100" preserveAspectRatio="none" aria-hidden="true"><path d="M9.4 1 C4.6 1 5 8 5 20 L5 38 C5 46 4 49 0.8 50 C4 51 5 54 5 62 L5 80 C5 92 4.6 99 9.4 99" vector-effect="non-scaling-stroke"/></svg>${g}</span>`;
    }
  }
}
/** 文字のすぐあとに、英字の単位が来るか */
const unitGap = (p: M | undefined, m: M): boolean => {
  const b = (x: M | undefined): boolean => !!x && ((x.k === 's' && x.f === 'i') || (x.k === '^' && b(x.b)) || (x.k === 't' && b(x.a)) || (x.k === 'r' && b(x.a[x.a.length - 1])));
  const u = (x: M): boolean => (x.k === 's' && x.f === 'r' && /^[a-zL]/.test(x.v)) || (x.k === '^' && u(x.b)) || (x.k === 'r' && !!x.a[0] && u(x.a[0]));
  return b(p) && u(m);
};
/** 横にならべたもの。= や + のすぐあとの項は、先頭と同じあつかい（+ を書かない）にする */
function rowHTML(a: M[], lead: boolean): string {
  let h = '',
    ld = lead;
  a.forEach((m, i) => {
    /* 「a km」のように、文字のあとの単位は、少しあける（akm と読まれないように） */
    if (unitGap(a[i - 1], m)) h += '<span class="ugap"></span>';
    h += mHTML(m, ld);
    ld = m.k === 's' && (m.f === 'e' || m.f === 'o' || m.f === 'u' || m.f === 't');
    /* 約分の線のとなりに書く小さい数が、次の文字に重ならないように、場所をあける */
    if (m.k === 'x' && m.memo && a[i + 1]) {
      const w = 0.62 * mWidth(m.memo) + 0.06 - (ld || (a[i + 1].k === 's' && 'oe'.includes((a[i + 1] as MSym).f)) ? 0.26 : 0);
      if (w > 0) h += `<span class="mgap" style="width:${w.toFixed(2)}em"></span>`;
    }
  });
  return h;
}

/* ---- ただの文字にする（タイトル・共有の文・読み上げ・テスト） ---- */

const SUPS: Record<string, string> = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', n: 'ⁿ' };
/** 分数や累乗を1行で書くとき、中身をかっこでかこむ必要があるか */
/** 色ペン・わくを外して、中身だけにする（かっこがいるかは、中身で決める） */
const bare = (m: M): M => (m.k === 'x' ? bare(m.a) : m.k === 'r' && m.a.length === 1 ? bare(m.a[0]) : m);
const needsPar = (m0: M): boolean => {
  const m = bare(m0);
  if (m.k === 'r') {
    if (m.a.length === 1) return needsPar(m.a[0]);
    return m.a.some((x) => (x.k === 's' && (x.f === 'o' || x.f === 'u' || x.f === 'e')) || x.k === 'f') || (m.a.filter((x) => x.k === 't').length > 1);
  }
  if (m.k === 't') return m.s < 0 || needsPar(m.a);
  return m.k === 'f' || m.k === 'g';
};
export function mText(m: M, lead: boolean = true): string {
  switch (m.k) {
    case 's':
      if (m.f === 'o' || m.f === 'e') return m.v === ':' ? ' : ' : ` ${m.v} `;
      return m.v.replace(/\u2009/g, '').replace(/\u00a0/g, ' ');
    case 'r': {
      let h = '',
        ld = lead;
      for (const x of m.a) {
        h += mText(x, ld);
        ld = x.k === 's' && (x.f === 'e' || x.f === 'o' || x.f === 'u' || x.f === 't');
      }
      return h;
    }
    case 'f': {
      const w = (x: M, all: boolean): string => (needsPar(x) || (all && bare(x).k === 'r') ? `(${mText(x).trim()})` : mText(x).trim());
      /* 3/(2b) と (3/2)b を、まちがえないように、分母がかけ算の形なら、かっこをつける */
      return `${w(m.n, false)}/${w(m.d, true)}`;
    }
    case '^': {
      const e = mText(m.e).trim(),
        b = bare(m.b).k === 'f' || bare(m.b).k === 'r' ? `(${mText(m.b).trim()})` : mText(m.b, lead);
      return b + ([...e].every((c) => SUPS[c]) ? [...e].map((c) => SUPS[c]).join('') : `^(${e})`);
    }
    case '_':
      return mText(m.b, lead) + mText(m.e).trim();
    case 'q': {
      const t = mText(m.a).trim();
      return bare(m.a).k === 's' ? `√${t}` : `√(${t})`;
    }
    case '(':
      return `${m.o}${mText(m.a).trim()}${m.c}`;
    case 't': {
      const b = mText(m.a).trim();
      if (lead) return (m.s < 0 ? MINUS : m.plus ? '+' : '') + b;
      return ` ${m.s < 0 ? MINUS : '+'} ${b}`;
    }
    case 'x':
      return mText(m.a, lead);
    case 'u':
      return `弧${mText(m.a)}`;
    case 'g':
      return m.rows
        .map((r) =>
          r
            .map((c) => (c ? mText(c).trim() : ''))
            .filter(Boolean)
            .join(' '),
        )
        .join(m.brace ? '、' : ' ／ ');
  }
}
/** M や記法の文字列を、ただの文字にする（続いた空白は1つにする） */
export const plain = (x: M | string): string =>
  mText(toM(x))
    .replace(/ {2,}/g, ' ')
    .trim();

/* ---- 幅の見積もり（em）。スマホの幅に入るかを、ブラウザなしで確かめるのに使う ---- */

const FULL = /[　-ヿ㐀-鿿＀-￯①-⑳]/;
const strW = (s: string, f: SymFont): number => {
  let w = 0;
  for (const ch of s) {
    if (ch === '\u00a0' || ch === '\u2009') w += 0.24;
    else if (f === 't' || f === 's' || FULL.test(ch)) w += FULL.test(ch) || f === 's' ? 0.92 : 0.56;
    else if (f === 'n') w += ch === '.' ? 0.28 : 0.56;
    else if (f === 'r') w += /[A-Z]/.test(ch) ? 0.68 : ch === '°' ? 0.4 : ch === 'm' ? 0.88 : 0.56;
    else w += ch === 'm' || ch === 'w' ? 0.85 : 0.54;
  }
  return w;
};
export function mWidth(m: M, lead: boolean = true): number {
  switch (m.k) {
    case 's':
      if (m.f === 'o') return 0.94;
      if (m.f === 'u') return 0.62;
      if (m.f === 'e') return 1.24;
      return strW(m.v, m.f);
    case 'r': {
      let w = 0,
        ld = lead;
      for (const [i, x] of m.a.entries()) {
        w += mWidth(x, ld) + (unitGap(m.a[i - 1], x) ? 0.16 : 0);
        ld = x.k === 's' && (x.f === 'e' || x.f === 'o' || x.f === 'u' || x.f === 't');
      }
      return w + (m.ring ? 0.2 : 0);
    }
    case 'f':
      return 0.86 * Math.max(mWidth(m.n), mWidth(m.d)) + 0.36;
    case '^':
      return mWidth(m.b, lead) + 0.66 * mWidth(m.e) + 0.04;
    case '_':
      return mWidth(m.b, lead) + 0.6 * mWidth(m.e) + 0.04;
    case 'q':
      return mWidth(m.a) + 0.72;
    case '(':
      return mWidth(m.a) + (m.o === '|' ? 0.8 : 1.3);
    case 't':
      return mWidth(m.a) + 0.55 + (m.s < 0 || !lead || m.plus ? (lead ? 0.62 : 0.9) : 0);
    case 'x':
      return mWidth(m.a) + (m.memo ? 0.62 * mWidth(m.memo) : 0);
    case 'u':
      return mWidth(m.a);
    case 'g': {
      const nc = Math.max(...m.rows.map((r) => r.length));
      let w = m.brace ? 0.7 : 0;
      for (let c = 0; c < nc; c++) w += Math.max(0, ...m.rows.map((r) => (r[c] ? mWidth(r[c]!) : 0))) + 0.12;
      return w;
    }
  }
}

/* ---- 動きのための id をつける ---- */

let seq = 0;
const newId = (): string => `z${(++seq).toString(36)}`;
/** テスト用：自動でつける id の番号を振り直す */
export function resetMIds(): void {
  seq = 0;
}

interface Leaf {
  /** 同じ部品かを見くらべる鍵（種類と文字） */
  key: string;
  id?: string;
  /** 画面の data-id につく終わりの文字（かっこは o と c、根号は h と l の2つに分かれる） */
  sfx: readonly string[];
  /** 数や文字か（まとまって1つになる所の「できあがり」に向いているか） */
  main: boolean;
  set(id: string): void;
}
const ONE: readonly string[] = [''];
/** id をつけられる部品を、左から順にならべる */
function leaves(m: M, out: Leaf[]): void {
  const add = (key: string, o: { id?: string }, main: boolean = false, sfx: readonly string[] = ONE): void => {
    out.push({
      key,
      id: o.id,
      sfx,
      main,
      set(id) {
        o.id = id;
        this.id = id;
      },
    });
  };
  switch (m.k) {
    case 's':
      add(`${m.f === 'u' ? 'o' : m.f}:${m.v}`, m, m.f !== 'o' && m.f !== 'u' && m.f !== 'e');
      break;
    case 'r':
      if (m.id) add('row', m);
      m.a.forEach((x) => leaves(x, out));
      break;
    case 'f':
      leaves(m.n, out);
      add('bar', m);
      leaves(m.d, out);
      break;
    case '^':
    case '_':
      leaves(m.b, out);
      leaves(m.e, out);
      break;
    case 'q':
      add('root', m, false, ['h', 'l']);
      leaves(m.a, out);
      break;
    case '(':
      add('par' + m.o, m, false, ['o', 'c']);
      leaves(m.a, out);
      break;
    case 't':
      add(`t:${m.kind}:${m.s}:${mText(m.a)}`, m, true);
      break;
    case 'x':
      add(`x:${mText(m.a)}`, m, true, m.memo ? ['', 'r'] : ONE);
      break;
    case 'u':
      add(`u:${mText(m.a)}`, m, true);
      break;
    case 'g':
      if (m.brace) add('brace', m, false, ['b']);
      m.rows.forEach((r) => r.forEach((c) => c && leaves(c, out)));
      break;
  }
}
/** その式の部品の id（画面の data-id と同じもの） */
export function leafIds(ms: readonly M[]): string[] {
  const L: Leaf[] = [];
  ms.forEach((m) => leaves(m, L));
  return L.flatMap((l) => (l.id ? l.sfx.map((s) => l.id + s) : []));
}

/** まとまる動きを自動でつける部品の数の上限。これより多いと、いちどに飛びすぎて目で追えない */
const MAX_FROM = 9,
  MAX_TO = 5;

/** next の id の無い部品に id をつける。前の行 prev に同じ部品があれば、順番をくずさずに対応させて同じ id にする。
 *  こうしておくと、書く人が id を考えなくても、変わらなかった部分はすべって動き、変わった部分だけが入れかわる。
 *
 *  返すのは「まとまる動き」（できあがる id → もとの id たち）。前後が同じで、あいだだけが変わった所
 *  （8−14 → −6、2×3 → 6 など）は、もとの部品が新しい部品に集まるように見せる。 */
export function linkM(prev: readonly M[] | null, next: readonly M[]): Record<string, string[]> {
  const B: Leaf[] = [];
  next.forEach((m) => leaves(m, B));
  const used = new Set(B.map((l) => l.id).filter(Boolean) as string[]);
  const A: Leaf[] = [];
  (prev ?? []).forEach((m) => leaves(m, A));
  /* すでに next のどこかで使っている id は、対応の相手にしない（同じ id が2つにならないように） */
  const a = A.filter((l) => l.id && !used.has(l.id)),
    b = B.filter((l) => !l.id);
  if (a.length && b.length) {
    /* いちばん長い共通の並び（LCS）。式は長くても数十の部品なので、表をそのまま作る */
    const n = a.length,
      k = b.length;
    const T: Uint16Array[] = Array.from({ length: n + 1 }, () => new Uint16Array(k + 1));
    for (let i = n - 1; i >= 0; i--)
      for (let j = k - 1; j >= 0; j--) T[i][j] = a[i].key === b[j].key ? T[i + 1][j + 1] + 1 : Math.max(T[i + 1][j], T[i][j + 1]);
    let i = 0,
      j = 0;
    while (i < n && j < k) {
      if (a[i].key === b[j].key) {
        b[j].set(a[i].id!);
        i++;
        j++;
      } else if (T[i + 1][j] >= T[i][j + 1]) i++;
      else j++;
    }
  }
  for (const l of B) if (!l.id) l.set(newId());
  /* 書いた人がつけた id が、同じ行で2回使われていないか（動きがおかしくなるので、早く気づけるように） */
  const seen = new Set<string>();
  for (const l of B) {
    if (seen.has(l.id!)) throw new MxError(`同じ id が2回出てくる：${l.id}`);
    seen.add(l.id!);
  }
  return mergesOf(A, B);
}

/** 対応しなかった部品のうち、両がわを同じ部品にはさまれた所を「まとまる動き」にする */
function mergesOf(A: readonly Leaf[], B: readonly Leaf[]): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  if (!A.length) return out;
  const at = new Map(A.map((l, i) => [l.id!, i]));
  const kept = new Set(B.map((l) => l.id!));
  let j = 0,
    left = -1;
  while (j < B.length) {
    const hit = at.get(B[j].id!);
    if (hit !== undefined) {
      left = hit;
      j++;
      continue;
    }
    let e = j;
    while (e < B.length && !at.has(B[e].id!)) e++;
    const right = e < B.length ? at.get(B[e].id!)! : A.length;
    if (right > left) {
      const from = A.slice(left + 1, right).filter((l) => l.id && !kept.has(l.id));
      const run = B.slice(j, e);
      const to = run.find((l) => l.main) ?? run[0];
      if (from.length && from.length <= MAX_FROM && run.length <= MAX_TO) out[to.id! + to.sfx[0]] = from.flatMap((l) => l.sfx.map((s) => l.id + s));
    }
    j = e;
  }
  return out;
}

/* ---- 文章の中の式 ---- */

/** 文章の記法 → HTML。
 *   $…$ の中は mx の式、**…** は太字、#a{…} は色ペン（どちらも、中に $…$ があってよい）、改行は <br>。
 *   ほかはそのままの文字（HTML は書けない）。 */
export function rich(text: string): string {
  let out = '';
  const parts = text.split('$');
  if (parts.length % 2 === 0) throw new MxError(`$ の数が合わない：${text}`);
  marks(parts, text);
  let pre = '';
  parts.forEach((s, i) => {
    if (i % 2) {
      /* 式のすぐあとの「、」「）」「cm」「は」などは、式と同じ行に置く（行の頭に来ると読みにくい） */
      const nx = GLUE.exec(parts[i + 1])![0],
        post = nx.trim() ? nx : '';
      parts[i + 1] = parts[i + 1].slice(post.length);
      const m = mx(s),
        w = mWidth(m);
      const cs = w > (/^\(.*\)\(.*\)$/.test(s) ? 8 : 11) ? chunks(m) : [m];
      const im = (c: M, k: number): string => `<span class="im${cs.length > 1 ? ' ic' : ''}">${mHTML(c, k === 0)}</span>`;
      const nw = (h: string): string => (pre || post ? `<span class="nw">${h}</span>` : h);
      if (cs.length > 1) {
        const last = cs.length - 1;
        const hs = cs.map((c, k) => (k === 0 && pre ? `<span class="nw">${pre}${im(c, k)}</span>` : k === last && post ? `<span class="nw">${im(c, k)}${esc(post)}</span>` : im(c, k)));
        /* 「＝」から次の「＝」までを、ひとかたまりにする（.w は、行に入らなければ、かたまりごと次の行へ行く）。
         * 「∠BCD＝180°／−(39°＋33°)」のような、式の途中の行の変わり目をへらすため。かたまりが1行より長いときだけ、中で折り返す */
        const gs: string[] = [];
        cs.forEach((c, k) => {
          if (!gs.length || headEq(c)) gs.push('');
          gs[gs.length - 1] += hs[k];
        });
        out += gs.length > 1 ? gs.map((g) => `<span class="w">${g}</span>`).join('') : hs.join('');
      } else if (w * 17 + (pre.length + post.length) * 16 > 236) {
        /* 幅 320 の画面では1行に入らないかもしれないので、「、」「。」だけを、式からはなさない */
        const z = /^[、。，．）」』！？…]*/.exec(post)![0];
        out += pre + (z ? `<span class="nw">${im(m, 0)}${z}</span>` : im(m, 0)) + esc(post.slice(z.length));
      } else out += nw(pre + im(m, 0) + esc(post));
      pre = '';
    } else {
      /* 式のすぐ前の「（」「「」も、式と同じ行に置く */
      const o = i + 1 < parts.length ? /[（「『]+$/.exec(s) : null;
      pre = o ? o[0] : '';
      out += richPlain(o ? s.slice(0, -o[0].length) : s);
    }
  });
  return wrapHTML(out);
}
/* 式のあとの、はなさない字：単位 → 「だけ」「から」など → 「には」「では」「は」など → 句読点。
 * 「3 もどる」の「も」や「5 はなれた」の「は」は、助詞ではないので、とらない */
const UNITS =
  '分間|分後|分前|分|秒間|秒後|秒|時間|時|人分|人|個分|個|つ分|つ(?!ぎ|な|く|け|ま|か)|年後|年前|年生|年|日間|日|か月|週間|歳|才|円|本|枚|冊|回|倍|点|通り|とおり|番目|段|台|組|度|割|軸|座標|行目|行|列目|列|けた|マス|箱|袋|匹|羽|足|票|位|周|歩|問|試合|種類';
const GLUE = new RegExp(
  '^[ \u00a0]?(?:(?:cm|mm|km|m|kg|g|mL|dL|L)(?![a-z])[²³]?|[°％%℃]|' +
    UNITS +
    ')?' +
    '(?:以上|以下|未満|から|より|なら|だけ|ずつ|まで|ごと|ほど)?' +
    '(?:(?:に(?!げ)|で|と(?![おきこなくどるっりじ])|へ)?(?:は(?!なれ|ずす|ずし|さむ|さま|さん|じめ|かる|かっ|ない|み出|ね返)|も(?![どとっうらち]))|の(?![こばびぼせ])|に(?!げ)|と(?![おきこなくどるっりじ])|[がをでや]|へ(?![るらりれっ])|だよ?(?=[。！]))?' +
    '[、。，．）」』！？…]*',
);
/** 文章の中の長い式を、折り返せるように、＝や＋−の前で切る */
function chunks(m: M): M[] {
  if (m.k !== 'r' || m.id || m.pen || m.ring) return [m];
  const out: M[][] = [[]];
  m.a.forEach((x, i) => {
    const cut = i > 0 && ((x.k === 's' && (x.f === 'e' || (x.f === 'o' && (x.v === '+' || x.v === MINUS)))) || (x.k === 't' && m.a[i - 1].k !== 's') || (x.k === '(' && m.a[i - 1].k === '(' && mWidth(row(out[out.length - 1])) > 4));
    /* 「y ＝ −6×4＋20」の「y」だけが、行の終わりに残らないように、短い左辺のあとでは切らない */
    if (cut && !(out.length === 1 && mWidth(row(out[0])) < 1.6)) out.push([]);
    out[out.length - 1].push(x);
  });
  return out.map((a) => row(a));
}
/** 「＝」で始まるかたまりか */
const headEq = (c: M): boolean => {
  const h = c.k === 'r' ? c.a[0] : c;
  return h?.k === 's' && h.f === 'e';
};
/** 太字 **…** と色ペン #a{…} を、1文字の印に変える（中に式 $…$ があってもよいように、文ぜんたいを通して見る）。
 *  印は、ふつうの文には出てこない文字（私用領域）：太字の始まり・終わり、ペンの終わり、ペンの始まり（色ごと） */
const BO = '\ue000',
  BC = '\ue001',
  PC = '\ue002',
  PO = 0xe010;
function marks(parts: string[], text: string): void {
  let bold = false,
    pens = 0;
  for (let i = 0; i < parts.length; i += 2)
    parts[i] = parts[i].replace(/\*\*|#[abcdegk]\{|\}/g, (t) => {
      if (t === '**') {
        bold = !bold;
        return bold ? BO : BC;
      }
      if (t !== '}') {
        pens++;
        return String.fromCharCode(PO + PENS.indexOf(t[1] as Pen));
      }
      if (!pens) return t;
      pens--;
      return PC;
    });
  if (bold) throw new MxError(`太字の ** が閉じていない：${text}`);
  if (pens) throw new MxError(`色ペンの } が無い：${text}`);
}
const WITH_UNIT = new RegExp(`(\\d) (?=(?:cm|mm|km|m|kg|g|mL|dL|L|℃)(?![a-z])|(?:${UNITS}))`, 'g');
/** 文の中の「-3」の、半角のマイナスを、全角の − になおす（式の外に数を書いたとき。名前の「A-1」などは、そのまま） */
const minus = (s: string): string => s.replace(/(^|[^A-Za-z0-9])-(?=\d)/g, `$1${MINUS}`);
function richPlain(s: string): string {
  let h = esc(minus(s)).replace(/[\ue000-\ue002\ue010-\ue016]/g, (c) => (c === BO ? '<b>' : c === BC ? '</b>' : c === PC ? '</span>' : `<span class="pen-${PENS[c.charCodeAt(0) - PO]}">`));
  /* 「A さん」「点 P は」「約 3.1」「3 cm」の間では、折り返さない */
  h = h.replace(/(^|[^A-Za-z0-9])([A-Z]) (?=[ぁ-ヿ一-龠])/g, '$1$2\u00a0').replace(/約 (?=[\d−])/g, '約\u00a0').replace(WITH_UNIT, '$1\u00a0');
  return h.replace(/\n/g, '<br>');
}
/** 文章の記法 → ただの文字 */
export function richText(text: string): string {
  const parts = text.split('$');
  if (parts.length % 2) marks(parts, text);
  return parts
    .map((s, i) => (i % 2 ? plain(s) : minus(s.replace(/[\ue000-\ue002\ue010-\ue016]/g, ''))))
    .join('')
    .replace(/\n/g, ' ');
}
