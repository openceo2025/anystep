/* 問題の値（Vals）＝「入力の画面で打ったもの」そのもの。画面には依存しない。
 *
 * どの単元の問題も、出題でも入力でも、この形で表す。出題した問題は、必ず人が打って入れられる問題になる
 * （＝どの問題も「任意の問題」として解ける）。共有コード（codec.ts）も、この形をそのまま写したもの。
 *   k 型の名前（'calc' など。1つの単元に、いくつかの型がある）
 *   f 入力欄の中身（ノード列）
 *   o えらんだもの（選択肢の値） */
import { Q, type Rat } from '../core/rational.ts';
import { UserError, type EdNode } from '../core/step.ts';
import { evalQ, parseE, varsOf, type E, type ReadOpt } from '../math/ast.ts';
import { nMx } from '../math/num.ts';
import { toPoly, type Poly } from '../math/poly.ts';
import { toRad, type Rad } from '../math/radical.ts';

export interface Vals {
  k: string;
  f: EdNode[][];
  o: string[];
}

/** 記法の文字列 → ノード列。mx と同じ書き方で、打てるものだけを使う：
 *    数字 . 文字 + - × ÷ ( ) , : = π と、分数 [a/b]、累乗 x^2 x^{10}、根号 √3 √{12} */
export function nodesOf(s: string): EdNode[] {
  let i = 0;
  const bad = (): never => {
    throw new Error(`打てない記法：${s}（${i + 1}文字目）`);
  };
  const MAP: Record<string, string> = { '−': '-', '×': '*', '÷': '/', '＝': '=' };
  function list(stop: string): EdNode[] {
    const out: EdNode[] = [];
    while (i < s.length && !stop.includes(s[i])) {
      const ch = s[i];
      if (ch === ' ') i++;
      else if (ch === '[') {
        i++;
        const n = list('/');
        if (s[i++] !== '/') bad();
        const d = list(']');
        if (s[i++] !== ']') bad();
        out.push({ t: 'f', n, d });
      } else if (ch === '^') {
        i++;
        out.push({ t: 'p', e: arg() });
      } else if (ch === '√') {
        i++;
        out.push({ t: 'r', a: arg() });
      } else {
        /* 「/」は分数 [a/b] の中だけ。わり算は ÷ と書く */
        const v = MAP[ch] ?? ch;
        if (ch === '/' || !/^[0-9.a-zπ+\-*/(),:=<>≦≧]$/.test(v)) bad();
        out.push({ t: 'c', v });
        i++;
      }
    }
    return out;
  }
  function arg(): EdNode[] {
    if (s[i] === '{') {
      i++;
      const a = list('}');
      if (s[i++] !== '}') bad();
      return a;
    }
    const m = /^(?:[0-9]+|[a-z])/.exec(s.slice(i));
    if (!m) return bad();
    i += m[0].length;
    return [...m[0]].map((v) => ({ t: 'c', v }));
  }
  const r = list('');
  if (i < s.length) bad();
  return r;
}
/** ノード列 → 記法（mx でそのまま描ける）。打ったとおりの形 */
export function nodesStr(a: readonly EdNode[]): string {
  return a
    .map((n) => {
      switch (n.t) {
        case 'f':
          return `[${nodesStr(n.n)}/${nodesStr(n.d)}]`;
        case 'p':
          return `^{${nodesStr(n.e)}}`;
        case 'r':
          return `√{${nodesStr(n.a)}}`;
        default:
          return n.v === '*' ? '×' : n.v === '/' ? '÷' : n.v;
      }
    })
    .join('');
}

type FieldSrc = string | number | Rat;
/** 問題の値を作る。欄は、記法の文字列か数で書く */
export const vals = (k: string, f: readonly FieldSrc[] = [], o: readonly string[] = []): Vals => ({
  k,
  f: f.map((x) => nodesOf(typeof x === 'string' ? x : nMx(x))),
  o: [...o],
});

/* ---- 欄を読む（読めなければ、画面に出してよい文の UserError） ---- */

const err = (m: string): UserError => new UserError(m);
export interface NumOpt {
  /** 整数だけ */
  int?: boolean;
  /** 正の数だけ */
  pos?: boolean;
  /** 0 はだめ */
  nz?: boolean;
  min?: number;
  max?: number;
  /** 分数はだめ（小数はよい） */
  noFrac?: boolean;
}
const splitBy = (a: readonly EdNode[], ch: string): EdNode[][] => {
  const out: EdNode[][] = [[]];
  for (const n of a) {
    if (n.t === 'c' && n.v === ch) out.push([]);
    else out[out.length - 1].push(n);
  }
  return out;
};

/** 英字や数字で終わる名前（∠APB など）のうしろに、半角の空きを入れる（「∠APBが」とくっつくと、読みにくい） */
const ha = (name: string): string => (/[0-9A-Za-z′°]$/.test(name) ? `${name} ` : name);
/** 数を1つ読む */
export function rNum(a: readonly EdNode[], name: string, o: NumOpt = {}): Rat {
  if (!a.length) throw err(`${ha(name)}が空です`);
  const e = parseE(a, { what: name });
  const lit = (x: E): boolean => x.k === 'n' || (x.k === '(' && lit(x.e)) || (x.k === '+' && x.a.length === 1 && lit(x.a[0].e)) || (x.k === '/' && lit(x.n) && lit(x.d));
  if (!lit(e)) throw err(`${name}には、数を1つだけ入れてください`);
  const q = evalQ(e);
  const v = q.n / q.d;
  if (o.int && q.d !== 1) throw err(`${name}は、整数で入れてください`);
  if (o.noFrac && JSON.stringify(a).includes('"f"')) throw err(`${name}は、整数か小数で入れてください`);
  if (o.pos && v <= 0) throw err(`${name}は、0 より大きい数にしてください`);
  if (o.nz && q.n === 0) throw err(`${name}は、0 でない数にしてください`);
  if (o.min !== undefined && v < o.min) throw err(`${name}は、${txt(o.min)} 以上にしてください`);
  if (o.max !== undefined && v > o.max) throw err(`${name}は、${txt(o.max)} 以下にしてください`);
  return q;
}
const txt = (n: number): string => String(n).replace('-', '−');
/** 整数を1つ読む */
export const rInt = (a: readonly EdNode[], name: string, o: NumOpt = {}): number => rNum(a, name, { ...o, int: true }).n;

/** 「,」で区切ってならべた数を読む（データなど） */
export function rList(a: readonly EdNode[], name: string, o: NumOpt & { minLen?: number; maxLen?: number } = {}): Rat[] {
  if (!a.length) throw err(`${ha(name)}が空です`);
  const parts = splitBy(a, ',');
  /* 最後の「,」は、打ちかけとみなして見のがす */
  if (parts.length > 1 && !parts[parts.length - 1].length) parts.pop();
  if (parts.some((p) => !p.length)) throw err(`${name}に、数がぬけている所があります（「,」が続いています）。ぬけている所に数を入れるか、「,」を1つ消してください`);
  if (o.minLen && parts.length < o.minLen) throw err(`${name}は、${o.minLen}個以上入れてください（「,」で区切ります）`);
  if (o.maxLen && parts.length > o.maxLen) throw err(`${name}は、${o.maxLen}個までにしてください`);
  return parts.map((p, i) => rNum(p, `${name}の${i + 1}つめ`, o));
}
/** 式を読む（打ったとおりの形の木） */
export const rExpr = (a: readonly EdNode[], name: string, o: ReadOpt = {}): E => parseE(a, { what: name, ...o });
/** 多項式として読む */
export function rPoly(a: readonly EdNode[], name: string, o: ReadOpt & { maxDeg?: number } = {}): Poly {
  const p = toPoly(rExpr(a, name, o));
  if (o.maxDeg !== undefined && p.some((t) => Object.values(t.m).reduce((s, n) => s + n, 0) > o.maxDeg!)) throw err(`${name}の次数が高すぎます。${o.maxDeg}次式までにしてください`);
  return p;
}
/** √ をふくむ数として読む */
export const rRad = (a: readonly EdNode[], name: string, o: { pos?: boolean } = {}): Rad => {
  const r = toRad(rExpr(a, name, { root: true }));
  if (o.pos && r.reduce((s, t) => s + (t.c.n / t.c.d) * Math.sqrt(t.n), 0) <= 0) throw err(`${name}は、0 より大きい数にしてください`);
  return r;
};
/** 「左辺 = 右辺」の形の欄を、= で2つに分ける */
export function rSides(a: readonly EdNode[], name: string): [EdNode[], EdNode[]] {
  const p = splitBy(a, '=');
  if (p.length === 1) throw err(`${name}に「=」がありません。「左辺＝右辺」の形で入れてください`);
  if (p.length > 2) throw err(`${name}の「=」は1つだけにしてください`);
  if (!p[0].length) throw err(`${name}の左辺が空です。＝ の左にも、数や文字を入れてください`);
  if (!p[1].length) throw err(`${name}の右辺が空です。＝ の右にも、数や文字を入れてください`);
  return [p[0], p[1]];
}
/** 比 a:b の欄を読む */
export function rRatio(a: readonly EdNode[], name: string): [EdNode[], EdNode[]] {
  const p = splitBy(a, ':');
  if (p.length !== 2 || !p[0].length || !p[1].length) throw err(`${name}は「2:3」のように入れてください`);
  return [p[0], p[1]];
}
/** えらんだものを確かめる（決まった値のどれかでなければ、こわれたリンク） */
export function rOpt<T extends string>(v: Vals, i: number, ok: readonly T[]): T {
  const x = v.o[i] as T;
  if (!ok.includes(x)) throw err('えらんだものを確認してください');
  return x;
}
export { Q, evalQ, varsOf };
