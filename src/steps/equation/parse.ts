/* 入力された式を読む。入力エディタの「ノード列」から方程式（項の列）を作る。DOM には依存しない。
 *
 *  ノード: {t:'c', v:'3'|'x'|'+'|'-'|'*'|'/'|'.'|'('|')'}   {t:'f', n:[...], d:[...]}
 */
import { Q, Q1, qFromStr, qabs, qdiv, qeq, qint, qmul, type Rat } from '../../core/rational.ts';
import { hasX, linSum, solveLin, tF, tN, tP, tX, type Equation, type Term } from './model.ts';

import { UserError, type EdNode } from '../../core/step.ts';

/* ノードの型と、入力した人に見せるエラーは、どのステップでも同じものを使う（src/core/step.ts） */
export { UserError, type EdNode };

const PErr = (m: string): UserError => new UserError(m);

type Token = { ty: 'frac'; n: EdNode[]; d: EdNode[] } | { ty: 'num'; s: string } | { ty: '+' | '-' | '*' | '/' | '(' | ')' | 'x' };
type PFactor = { ty: 'num'; q: Rat; dec: boolean } | { ty: 'x' } | { ty: 'par'; sum: PTerm[] } | { ty: 'frac'; n: PTerm[]; d: PTerm[] };
interface PTerm {
  s: number;
  prod: { op: '*' | '/'; f: PFactor }[];
}

function tokenize(arr: EdNode[]): Token[] {
  const out: Token[] = [];
  let i = 0;
  while (i < arr.length) {
    const n = arr[i];
    if (n.t === 'f') {
      out.push({ ty: 'frac', n: n.n, d: n.d });
      i++;
      continue;
    }
    /* 累乗と √ のキーは方程式STEP には無い。細工したリンクなどで来たときのため */
    if (n.t !== 'c') throw PErr('累乗や √ のある式は、ここではあつかえません');
    if (/[0-9.]/.test(n.v)) {
      let s = '';
      for (let c = arr[i]; i < arr.length && c.t === 'c' && /[0-9.]/.test(c.v); c = arr[i]) {
        s += c.v;
        i++;
      }
      if ((s.match(/\./g) || []).length > 1 || s === '.' || s.endsWith('.')) throw PErr('小数点の位置を確認してください');
      out.push({ ty: 'num', s });
      continue;
    }
    out.push({ ty: n.v } as Token);
    i++;
  }
  return out;
}

function parseList(arr: EdNode[], what: string): PTerm[] {
  const tk = tokenize(arr);
  let i = 0;
  if (!tk.length) throw PErr(what + 'が空です');
  const peek = (): Token | undefined => tk[i];
  function sum(): PTerm[] {
    const terms: PTerm[] = [];
    let s = 1;
    let p = peek();
    if (p && (p.ty === '+' || p.ty === '-')) {
      s = p.ty === '-' ? -1 : 1;
      i++;
    }
    for (;;) {
      terms.push({ s, prod: prod() });
      p = peek();
      if (!p || p.ty === ')') break;
      if (p.ty === '+' || p.ty === '-') {
        s = p.ty === '-' ? -1 : 1;
        i++;
        const q = peek();
        if (!q || q.ty === ')') throw PErr('式が ＋ や − で終わっています');
        continue;
      }
      throw PErr('式の形を確認してください');
    }
    return terms;
  }
  function prod(): PTerm['prod'] {
    const fs: PTerm['prod'] = [{ op: '*', f: factor() }];
    for (;;) {
      const p = peek();
      if (!p) break;
      if (p.ty === '*' || p.ty === '/') {
        i++;
        const q = peek();
        if (q && (q.ty === '-' || q.ty === '+')) throw PErr('× や ÷ のあとの − は、かっこでかこんでください');
        fs.push({ op: p.ty, f: factor() });
        continue;
      }
      if (p.ty === 'num' || p.ty === 'x' || p.ty === '(' || p.ty === 'frac') {
        fs.push({ op: '*', f: factor() });
        continue;
      }
      break;
    }
    return fs;
  }
  function factor(): PFactor {
    const p = peek();
    if (!p) throw PErr('式が途中で終わっています');
    i++;
    if (p.ty === 'num') return { ty: 'num', q: qFromStr(p.s), dec: p.s.includes('.') };
    if (p.ty === 'x') return { ty: 'x' };
    if (p.ty === '(') {
      const s = sum();
      const q = peek();
      if (!q || q.ty !== ')') throw PErr('かっこが閉じていません');
      i++;
      return { ty: 'par', sum: s };
    }
    if (p.ty === 'frac') {
      if (!p.n.length || !p.d.length) throw PErr('分数の□が空です');
      return { ty: 'frac', n: parseList(p.n, '分子'), d: parseList(p.d, '分母') };
    }
    if (p.ty === ')') throw PErr('かっこの数が合っていません');
    throw PErr('記号が続いています。式を確認してください');
  }
  const s = sum();
  if (i < tk.length) throw PErr('かっこの数が合っていません');
  return s;
}

function convSum(terms: PTerm[]): Term[] {
  return terms.map(convTerm);
}

type Stem = { k: 'x' } | { k: 'p'; items: Term[] } | { k: 'f'; items: Term[]; den: Rat };

function convTerm(term: PTerm): Term {
  let coef = Q1,
    dec = false,
    frac = false,
    xf = false;
  let st = null as Stem | null;
  const setSt = (v: Stem): void => {
    if (st) throw PErr('x×x のような式は、まだあつかえません（一次方程式のみ）');
    st = v;
  };
  for (const { op, f } of term.prod) {
    if (f.ty === 'num') {
      if (f.q.n === 0 && op === '/') throw PErr('0 でわることはできません');
      coef = op === '/' ? qdiv(coef, f.q) : qmul(coef, f.q);
      if (f.dec) dec = true;
      if (op === '/') frac = true;
      continue;
    }
    if (op === '/' && f.ty !== 'frac' && f.ty !== 'par') throw PErr('x でわる式は、まだあつかえません');
    if (f.ty === 'x') {
      setSt({ k: 'x' });
      continue;
    }
    let items: Term[],
      den = Q1;
    if (f.ty === 'par') items = convSum(f.sum);
    else {
      items = convSum(f.n);
      const dl = linSum(convSum(f.d));
      if (dl.a.n !== 0) throw PErr('分母に x がある式は、まだあつかえません');
      if (dl.b.n === 0) throw PErr('分母が 0 です');
      den = dl.b;
      frac = true;
    }
    if (op === '/') {
      const l = linSum(items);
      if (l.a.n !== 0) throw PErr('x をふくむ式でわる形は、まだあつかえません');
      coef = qdiv(qmul(coef, den), l.b);
      frac = true;
      continue;
    }
    if (items.length === 1 && items[0].k !== 'f') {
      const t = items[0],
        sq = t.s < 0 ? -1 : 1;
      if (t.k === 'n') {
        coef = qdiv(qmul(coef, Q(sq)), den);
        coef = qmul(coef, t.v);
        if (t.fmt === 'd') dec = true;
        if (t.fmt === 'f') frac = true;
        continue;
      }
      if (t.k === 'x') {
        setSt({ k: 'x' });
        coef = qdiv(qmul(qmul(coef, Q(sq)), t.c), den);
        if (t.fmt === 'd') dec = true;
        if (t.fmt === 'f') frac = true;
        if (t.fmt === 'xf' || !qeq(den, Q1)) xf = true;
        continue;
      }
      if (t.k === 'p') {
        coef = qmul(coef, Q(sq));
        coef = qmul(coef, t.c);
        if (qeq(den, Q1)) setSt({ k: 'p', items: t.items });
        else setSt({ k: 'f', items: t.items, den });
        continue;
      }
    }
    if (items.length === 1 && items[0].k === 'f' && qeq(den, Q1)) {
      const t = items[0];
      coef = qmul(coef, Q(t.s));
      setSt({ k: 'f', items: t.items, den: Q(t.den) });
      continue;
    }
    if (qeq(den, Q1)) setSt({ k: 'p', items });
    else setSt({ k: 'f', items, den });
  }
  coef = qmul(coef, Q(term.s));
  const pref = dec ? 'd' : xf ? 'xf' : frac ? 'f' : null;
  if (!st) return tN(coef, dec ? 'd' : frac ? 'f' : null);
  if (st.k === 'x') return tX(coef, pref);
  if (st.items.some((t) => t.k === 'f')) throw PErr('かっこの中の分数の式は、まだあつかえません');
  if (st.k === 'p') return tP(coef, st.items, dec ? 'd' : frac ? 'f' : null);
  if (!qint(st.den)) throw PErr('分母は整数にしてください');
  if (!qeq(qabs(coef), Q1)) throw PErr('分数の前の数は、分子に入れてください');
  return tF(coef.n < 0 ? -1 : 1, st.items, st.den.n);
}

/** 左辺・右辺のノード列から方程式を作る。読めない式は UserError を投げる。 */
export function parseEquation(L: EdNode[], R: EdNode[]): Equation {
  const eq: Equation = { L: convSum(parseList(L, '左辺')), R: convSum(parseList(R, '右辺')) };
  if (![...eq.L, ...eq.R].some(hasX)) throw PErr('x が入っていません');
  const r = solveLin(eq);
  if (r.none) throw PErr(r.all ? 'x にどんな数を入れても成り立つ式です（解はすべての数）' : 'この方程式には解がありません');
  return eq;
}
