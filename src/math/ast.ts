/* 式を「読んだとおりの形」で持つ木（E）。入力エディタのノード列から作る。画面には依存しない。
 *
 * 打ったとおりの形を残すので、2×3 と 6、(+3) と 3、2x と 2×x を区別できる。
 * 値を求める（evalQ・evalE）ことも、式の記法にもどす（eMx）こともできる。
 * 文字式として計算するときは toPoly（poly.ts）、√ をふくむ数として計算するときは toRad（radical.ts）で変える。 */
import { Q, Q0, Q1, gcd, qadd, qdiv, qFromStr, qmul, qneg, type Rat } from '../core/rational.ts';
import { UserError, type EdNode } from '../core/step.ts';

export type E =
  /** 数（符号なし）。f は書き方：i 整数、d 小数、f 分数（上下とも整数のもの） */
  | { k: 'n'; v: Rat; f: 'i' | 'd' | 'f'; s: string }
  /** 文字（π もここ） */
  | { k: 'v'; v: string }
  /** 和。s は項の前の符号、plus は「先頭なのに + が書いてある」 */
  | { k: '+'; a: { s: 1 | -1; e: E; plus?: boolean }[] }
  /** 積・商。o は前の記号（'' は記号なし＝省いた ×。先頭も ''） */
  | { k: '*'; a: { o: '' | '*' | '/'; e: E }[] }
  | { k: '^'; b: E; n: E }
  | { k: '('; e: E }
  /** 分数の形（分子か分母が、ただの整数でないもの） */
  | { k: '/'; n: E; d: E }
  | { k: 'q'; e: E };

export interface ReadOpt {
  /** 入力欄の名前（「○○が空です」のように使う） */
  what?: string;
  /** 使ってよい文字（例：'xy'）。省くと、文字は使えない */
  vars?: string;
  /** √ を使ってよいか */
  root?: boolean;
  /** 数の大きさの上限（けた数） */
  digits?: number;
}
const err = (m: string): UserError => new UserError(m);

type Tok = { ty: 'n'; s: string } | { ty: 'v'; v: string } | { ty: 'f'; n: EdNode[]; d: EdNode[] } | { ty: 'p'; e: EdNode[] } | { ty: 'r'; a: EdNode[] } | { ty: '+' | '-' | '*' | '/' | '(' | ')' };

function tokens(arr: readonly EdNode[], o: ReadOpt): Tok[] {
  const out: Tok[] = [];
  const max = o.digits ?? 7;
  for (let i = 0; i < arr.length; ) {
    const n = arr[i];
    if (n.t === 'f') out.push({ ty: 'f', n: n.n, d: n.d });
    else if (n.t === 'p') out.push({ ty: 'p', e: n.e });
    else if (n.t === 'r') {
      if (!o.root) throw err('ここでは √ は使えません。√ の無い式を入れてください');
      out.push({ ty: 'r', a: n.a });
    } else if (/[0-9.]/.test(n.v)) {
      let s = '';
      while (i < arr.length) {
        const c = arr[i];
        if (c.t !== 'c' || !/[0-9.]/.test(c.v)) break;
        s += c.v;
        i++;
      }
      if ((s.match(/\./g) || []).length > 1 || s.startsWith('.') || s.endsWith('.')) throw err('小数点の位置を確認してください');
      if (s.replace('.', '').length > max) throw err(`数が大きすぎます。${max}けたまでの数にしてください`);
      if (/^0\d/.test(s)) throw err('0 で始まる数になっています。数を確認してください');
      out.push({ ty: 'n', s });
      continue;
    } else if (/[a-zπ]/.test(n.v)) {
      if (!(o.vars ?? '').includes(n.v))
        throw err(!o.vars ? 'ここには、文字の入らない数の式を入れてください' : o.vars.length > 6 ? `「${n.v}」は、ここでは使えない文字です` : `ここで使える文字は ${[...o.vars].join('、')} だけです`);
      out.push({ ty: 'v', v: n.v });
    } else if ('+-*/()'.includes(n.v)) out.push({ ty: n.v as '+' });
    else throw err(`「${n.v}」は、ここでは使えません${n.v === '=' ? '。= の無い式を入れてください' : n.v === ':' ? '。比の2つの数は、べつべつの欄に分けて入れてください' : n.v === ',' ? '。この欄には、1つだけ入れてください' : ''}`);
    i++;
  }
  return out;
}

/** ノード列 → 式の木。読めなければ、画面に出してよい文の UserError を投げる。 */
export function parseE(arr: readonly EdNode[], o: ReadOpt = {}): E {
  const what = o.what ?? '式';
  const tk = tokens(arr, o);
  if (!tk.length) throw err(`${what}が空です`);
  let i = 0;
  const peek = (): Tok | undefined => tk[i];

  function sum(): E {
    const a: { s: 1 | -1; e: E; plus?: boolean }[] = [];
    let s: 1 | -1 = 1,
      plus = false;
    let p = peek();
    if (p && (p.ty === '+' || p.ty === '-')) {
      s = p.ty === '-' ? -1 : 1;
      plus = p.ty === '+';
      i++;
    }
    for (;;) {
      a.push({ s, e: prod(), ...(plus ? { plus } : {}) });
      plus = false;
      p = peek();
      if (!p || p.ty === ')') break;
      if (p.ty === '+' || p.ty === '-') {
        s = p.ty === '-' ? -1 : 1;
        i++;
        const q = peek();
        if (!q || q.ty === ')') throw err('式が ＋ や − で終わっています。つづきの数や文字を入れてください');
        if (q.ty === '+' || q.ty === '-') throw err('＋ や − が続いています。負の数は、かっこでかこんでください');
        continue;
      }
      throw err('式の形を確認してください');
    }
    return a.length === 1 && a[0].s === 1 && !a[0].plus ? a[0].e : { k: '+', a };
  }
  function prod(): E {
    const a: { o: '' | '*' | '/'; e: E }[] = [{ o: '', e: factor() }];
    for (;;) {
      const p = peek();
      if (!p) break;
      if (p.ty === '*' || p.ty === '/') {
        i++;
        const q = peek();
        if (q && (q.ty === '-' || q.ty === '+')) throw err('× や ÷ のあとの − は、かっこでかこんでください');
        a.push({ o: p.ty, e: p.ty === '/' ? divisor() : factor() });
        continue;
      }
      if (joined(a[a.length - 1].e)) {
        a.push({ o: '', e: factor() });
        continue;
      }
      break;
    }
    return a.length === 1 ? a[0].e : { k: '*', a };
  }
  /** 次が、× を省いて続いている部品か（2x の x、3(x+1) の (…) など） */
  function joined(last: E): boolean {
    const p = peek();
    if (!p) return false;
    if (p.ty === 'n') throw err('文字やかっこのあとに数が続いています。× を入れるか、数を前に書いてください');
    if (p.ty === 'f' && last.k === 'n') throw err('数と分数がならんでいます。帯分数は、仮分数になおして入れてください');
    return p.ty === 'v' || p.ty === '(' || p.ty === 'f' || p.ty === 'r';
  }
  /** ÷ のうしろ。× を省いてつながっているもの（3xy、2√3）は、1つのまとまりとしてわる。
   *  6x²y÷3xy は、教科書の約束では 6x²y÷(3xy)。3 だけでわって x と y をかけるのではない */
  function divisor(): E {
    const a: { o: ''; e: E }[] = [{ o: '', e: factor() }];
    while (joined(a[a.length - 1].e)) a.push({ o: '', e: factor() });
    return a.length === 1 ? a[0].e : { k: '*', a };
  }
  function factor(): E {
    let b = primary();
    while (peek()?.ty === 'p') {
      const p = tk[i++] as { ty: 'p'; e: EdNode[] };
      if (!p.e.length) throw err('累乗の、右上の数が空です。数を入れてください');
      if (b.k === '^') throw err('累乗の右上に、もう1つ指数がついています。指数は、1つだけにしてください');
      b = { k: '^', b, n: parseE(p.e, { ...o, what: '累乗の右上の数', root: false }) };
    }
    return b;
  }
  function primary(): E {
    const p = peek();
    if (!p) throw err('式が途中で終わっています。つづきの数や文字を入れてください');
    i++;
    switch (p.ty) {
      case 'n':
        return { k: 'n', v: qFromStr(p.s), f: p.s.includes('.') ? 'd' : 'i', s: p.s };
      case 'v':
        return { k: 'v', v: p.v };
      case '(': {
        if (peek()?.ty === ')') throw err('かっこの中が空です。数や文字を入れてください');
        const s = sum();
        if (peek()?.ty !== ')') throw err('かっこが閉じていません。「 ) 」を入れてください');
        i++;
        return { k: '(', e: s };
      }
      case 'f': {
        if (!p.n.length || !p.d.length) throw err('分数の□が空です。数や文字を入れてください');
        const n = parseE(p.n, { ...o, what: '分子' }),
          d = parseE(p.d, { ...o, what: '分母' });
        if (d.k === 'n' && d.v.n === 0) throw err('分母が 0 です。分母を、0 でない数にしてください');
        if (n.k === 'n' && d.k === 'n' && n.f === 'i' && d.f === 'i') return { k: 'n', v: Q(n.v.n, d.v.n), f: 'f', s: `[${n.s}/${d.s}]` };
        return { k: '/', n, d };
      }
      case 'r':
        if (!p.a.length) throw err('√ の中が空です。数を入れてください');
        return { k: 'q', e: parseE(p.a, { ...o, what: '√ の中' }) };
      case 'p':
        throw err('累乗の数の左に、数や文字がありません。先に、数や文字を入れてください');
      case ')':
        throw err('かっこの数が合っていません。「 ( 」と「 ) 」の数をそろえてください');
      default:
        throw err('記号が続いています。式を確認してください');
    }
  }
  const r = sum();
  if (i < tk.length) throw err('かっこの数が合っていません。「 ( 」と「 ) 」の数をそろえてください');
  return r;
}

/** 式の木 → 式の記法（mx）。打ったとおりの形にもどる */
export function eMx(e: E): string {
  switch (e.k) {
    case 'n':
      return e.s;
    case 'v':
      return e.v;
    case '+':
      return e.a.map((t, i) => (t.s < 0 ? '-' : i || t.plus ? '+' : '') + eMx(t.e)).join('');
    case '*':
      return e.a.map((t) => (t.o === '*' ? '×' : t.o === '/' ? '÷' : '') + eMx(t.e)).join('');
    case '^':
      return `${eMx(e.b)}^{${eMx(e.n)}}`;
    case '(':
      return `(${eMx(e.e)})`;
    case '/':
      return `[${eMx(e.n)}/${eMx(e.d)}]`;
    case 'q':
      return `√{${eMx(e.e)}}`;
  }
}

/** 正の整数の指数（それ以外は UserError） */
export function expOf(n: E, max: number = 9): number {
  if (n.k !== 'n' || n.f !== 'i' || n.v.n < 1 || n.v.n > max) throw err(`累乗の右上の数は、1〜${max} の整数にしてください`);
  return n.v.n;
}
export function qpow(b: Rat, n: number): Rat {
  let r = Q1;
  for (let i = 0; i < n; i++) r = qmul(r, b);
  return r;
}
const LIM = 1e12;
const guard = (q: Rat): Rat => {
  if (!Number.isFinite(q.n) || !Number.isFinite(q.d) || Math.abs(q.n) > LIM || q.d > LIM) throw err('計算のとちゅうの数が、大きくなりすぎます。もう少し小さい数か、小数のけたの少ない数にしてください');
  return q;
};
/** 値（有理数）。文字は env から。√ は、ちょうど開けるときだけ */
export function evalQ(e: E, env: Record<string, Rat> = {}): Rat {
  switch (e.k) {
    case 'n':
      return e.v;
    case 'v':
      if (!env[e.v]) throw err(`${e.v} の値が決まっていません`);
      return env[e.v];
    case '+':
      return guard(e.a.reduce((s, t) => qadd(s, t.s < 0 ? qneg(evalQ(t.e, env)) : evalQ(t.e, env)), Q0));
    case '*':
      return guard(
        e.a.reduce((s, t) => {
          const v = evalQ(t.e, env);
          if (t.o !== '/') return qmul(s, v);
          if (v.n === 0) throw err('0 でわることはできません。わる数を、0 でない数にしてください');
          return qdiv(s, v);
        }, Q1),
      );
    case '^':
      return guard(qpow(evalQ(e.b, env), expOf(e.n)));
    case '(':
      return evalQ(e.e, env);
    case '/': {
      const d = evalQ(e.d, env);
      if (d.n === 0) throw err('分母が 0 です。分母を、0 でない数にしてください');
      return guard(qdiv(evalQ(e.n, env), d));
    }
    case 'q': {
      const v = evalQ(e.e, env);
      if (v.n < 0) throw err('√ の中が負の数になっています。0 以上の数にしてください');
      const a = Math.round(Math.sqrt(v.n)),
        b = Math.round(Math.sqrt(v.d));
      if (a * a !== v.n || b * b !== v.d) throw err('√ がはずれない数です');
      return Q(a, b);
    }
  }
}
/** 値（小数）。検算に使う */
export function evalE(e: E, env: Record<string, number> = {}): number {
  switch (e.k) {
    case 'n':
      return e.v.n / e.v.d;
    case 'v':
      return e.v === 'π' ? Math.PI : (env[e.v] ?? NaN);
    case '+':
      return e.a.reduce((s, t) => s + t.s * evalE(t.e, env), 0);
    case '*':
      return e.a.reduce((s, t) => (t.o === '/' ? s / evalE(t.e, env) : s * evalE(t.e, env)), 1);
    case '^':
      return evalE(e.b, env) ** evalE(e.n, env);
    case '(':
      return evalE(e.e, env);
    case '/':
      return evalE(e.n, env) / evalE(e.d, env);
    case 'q':
      return Math.sqrt(evalE(e.e, env));
  }
}
/** 式に出てくる文字（出てくる順） */
export function varsOf(e: E): string[] {
  const s = new Set<string>();
  const walk = (x: E): void => {
    switch (x.k) {
      case 'v':
        s.add(x.v);
        break;
      case '+':
        x.a.forEach((t) => walk(t.e));
        break;
      case '*':
        x.a.forEach((t) => walk(t.e));
        break;
      case '^':
        walk(x.b);
        walk(x.n);
        break;
      case '/':
        walk(x.n);
        walk(x.d);
        break;
      case '(':
      case 'q':
        walk(x.e);
        break;
    }
  };
  walk(e);
  return [...s];
}
/** かっこを1まい外す（(3) → 3） */
export const unpar = (e: E): E => (e.k === '(' ? unpar(e.e) : e);
export { gcd };
