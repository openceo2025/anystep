/* 二次方程式STEP：問題の形・打ったものの読みとり・タイトルと問題文。 */
import { Q, qeq, qint, qneg, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { ctr, eq, type Line } from '../../kit/line.ts';
import { Quad, type Method } from '../../kit/quad.ts';
import type { Ask } from '../../kit/theme.ts';
import { nodesOf, nodesStr, rExpr, rInt, rList, rNum, rOpt, rRad, rSides, type Vals } from '../../kit/vals.ts';
import type { E } from '../../math/ast.ts';
import { plain } from '../../math/m.ts';
import { coefMx, nMx, pMx, sMx } from '../../math/num.ts';
import { norm, pdeg, psub, pvars, toPoly, type Poly } from '../../math/poly.ts';
import { rMx, rnum, type Rad } from '../../math/radical.ts';

/** 方程式の1つの辺：打ったとおりの記法と、読んだ木 */
export interface Side {
  s: string;
  e: E;
}
export type P =
  | { k: 'eq'; L: Side; R: Side; m: Method }
  | { k: 'sq'; b: Rat }
  | { k: 'chk'; L: Side; R: Side; xs: Rat[] }
  | { k: 'is'; eqs: { L: Side; R: Side }[] }
  | { k: 'der'; a: number; b: number; c: number }
  | { k: 'num'; m: number; d: number; more: boolean; pos: boolean }
  | { k: 'ab'; p: Rat; q: Rat }
  | { k: 'one'; L: Side; R: Side; r: Rad }
  | { k: 'sub'; L: Side; R: Side; V: Side }
  | { k: 'two'; L1: Side; R1: Side; big: boolean; L: Side; R: Side };

export const A_NAMES = ['ア', 'イ', 'ウ'];
/* 1けたの累乗は x^2 の形にそろえる（形を見て文を選ぶため） */
const side = (n: Vals['f'][number], name: string, vars: string): Side => ({ s: nodesStr(n).replace(/\^\{(\d)\}/g, '^$1'), e: rExpr(n, name, { vars }) });

/** 1つの文字に数を入れた多項式 */
export function putIn(p: Poly, v: string, x: Rat): Poly {
  return norm(
    p.map((t) => {
      const n = t.m[v] ?? 0;
      const { [v]: _, ...m } = t.m;
      let c = t.c;
      for (let i = 0; i < n; i++) c = Q(c.n * x.n, c.d * x.d);
      return { c, m };
    }),
  );
}

function withA(L: Side, R: Side): void {
  const p = psub(toPoly(L.e), toPoly(R.e));
  if (!pvars(p).includes('a')) throw new UserError('a のある式を入れてください。例：x²＋ax−6');
  if (pdeg(p, 'x') !== 2) throw new UserError('x の2乗の項がある方程式を入れてください');
  if (pdeg(p, 'a') > 1) throw new UserError('a の2乗が出てくる式は、ここでは解けません。a が1乗の式にしてください');
}

export function readP(v: Vals): P {
  switch (v.k) {
    case 'eq': {
      const L = side(v.f[0], '左辺', 'x'),
        R = side(v.f[1], '右辺', 'x');
      const m = rOpt(v, 0, ['auto', 'root', 'factor', 'formula', 'square'] as const);
      if (!pvars(toPoly(L.e)).length && !pvars(toPoly(R.e)).length && !/x/.test(L.s + R.s)) throw new UserError('x のある式を入れてください');
      new Quad(L.e, R.e);
      return { k: 'eq', L, R, m };
    }
    case 'sq':
      return { k: 'sq', b: rNum(v.f[0], 'x の係数', { nz: true, min: -60, max: 60 }) };
    case 'chk': {
      const xs = rList(v.f[0], 'しらべる数', { minLen: 1, maxLen: 5, min: -30, max: 30 });
      if (xs.some((x, i) => xs.findIndex((y) => qeq(x, y)) < i)) throw new UserError('しらべる数に、同じ数が2回入っています。ちがう数にしてください');
      const L = side(v.f[1], '左辺', 'x'),
        R = side(v.f[2], '右辺', 'x');
      const q = new Quad(L.e, R.e);
      if (q.abc[0].n === 0) throw new UserError('整理すると、x の2乗の項がなくなります。二次方程式を入れてください');
      return { k: 'chk', L, R, xs };
    }
    case 'is': {
      const eqs = v.f.map((f, i) => {
        const [l, r] = rSides(f, A_NAMES[i]);
        const e = { L: side(l, `${A_NAMES[i]} の左辺`, 'x'), R: side(r, `${A_NAMES[i]} の右辺`, 'x') };
        if (Math.max(pdeg(toPoly(e.L.e)), pdeg(toPoly(e.R.e))) > 3) throw new UserError('4乗や、それより大きい項のある式は、使えません。3乗までの式にしてください');
        if (!/x/.test(e.L.s + e.R.s)) throw new UserError(`${A_NAMES[i]} に、x がありません。x のある式を入れてください`);
        return e;
      });
      return { k: 'is', eqs };
    }
    case 'der': {
      const a = rInt(v.f[0], 'a', { min: 1, max: 9 }),
        b = rInt(v.f[1], 'b', { nz: true, min: -20, max: 20 }),
        c = rInt(v.f[2], 'c', { min: -50, max: 50 });
      if (b * b - 4 * a * c <= 0) throw new UserError('この数だと、√の中が 0 以下になります。解が2つになるように、c を小さくしてください');
      return { k: 'der', a, b, c };
    }
    case 'num': {
      const m = rInt(v.f[0], '何倍', { min: 1, max: 60 }),
        d = rInt(v.f[1], 'ちがい', { min: 1, max: 2000 });
      return { k: 'num', m, d, more: rOpt(v, 0, ['more', 'less'] as const) === 'more', pos: rOpt(v, 1, ['pos', 'any'] as const) === 'pos' };
    }
    case 'ab':
      return { k: 'ab', p: rNum(v.f[0], '1つめの解', { min: -50, max: 50 }), q: rNum(v.f[1], '2つめの解', { min: -50, max: 50 }) };
    case 'one': {
      const L = side(v.f[0], '左辺', 'xa'),
        R = side(v.f[1], '右辺', 'xa');
      withA(L, R);
      return { k: 'one', L, R, r: rRad(v.f[2], '1つの解') };
    }
    case 'sub':
      return { k: 'sub', L: side(v.f[0], '左辺', 'x'), R: side(v.f[1], '右辺', 'x'), V: side(v.f[2], '値を求める式', 'a') };
    default: {
      const L1 = side(v.f[0], '1つめの左辺', 'x'),
        R1 = side(v.f[1], '1つめの右辺', 'x'),
        L = side(v.f[2], '2つめの左辺', 'xa'),
        R = side(v.f[3], '2つめの右辺', 'xa');
      const q = new Quad(L1.e, R1.e);
      if (q.roots.kind !== 'two') throw new UserError('1つめの方程式の解が2つになりません。解が2つある式にしてください');
      if (q.roots.n !== 1) throw new UserError('1つめの方程式の解に √ が出てきます。解が整数か分数になる式にしてください');
      withA(L, R);
      return { k: 'two', L1, R1, big: rOpt(v, 0, ['big', 'small'] as const) === 'big', L, R };
    }
  }
}

const eqTx = (L: Side, R: Side): string => `${plain(L.s)}＝${plain(R.s)}`.replace(/\s/g, '');
export const eqL = (L: Side, R: Side): Line => eq(L.s, R.s);
const cut = (s: string): string => ([...s].length > 44 ? `${[...s].slice(0, 43).join('')}…` : s);

/** タイトルと共有の文（ただの文字） */
export function textP(p: P): string {
  const n = (x: Rat): string => plain(nMx(x)).replace(/\s/g, '');
  switch (p.k) {
    case 'eq':
      return cut(eqTx(p.L, p.R));
    case 'sq':
      return `${sqLeft(p.b, plain)}＝（ ）² の空らん`;
    case 'chk':
      return cut(`${eqTx(p.L, p.R)} の解はどれ`);
    case 'is':
      return cut(`二次方程式をえらぶ（${p.eqs.map((e) => eqTx(e.L, e.R)).join('、')}）`);
    case 'der':
      return `解の公式を導く（${plain(derMx(p)).replace(/\s/g, '')}＝0 とならべて）`;
    case 'num':
      return `2乗すると、${p.m === 1 ? 'もとの数' : `${p.m}倍`}より ${p.d} ${p.more ? '大きい' : '小さい'}数`;
    case 'ab':
      return qeq(p.p, p.q) ? `解が ${n(p.p)} だけの二次方程式` : `解が ${n(p.p)} と ${n(p.q)} の二次方程式`;
    case 'one':
      return cut(`${eqTx(p.L, p.R)} の1つの解が ${plain(rMx(p.r)).replace(/\s/g, '')}`);
    case 'sub':
      return cut(`${eqTx(p.L, p.R)} の解 a と、${plain(p.V.s).replace(/\s/g, '')} の値`);
    default:
      return cut(`${eqTx(p.L1, p.R1)} と ${eqTx(p.L, p.R)}`);
  }
}
const derMx = (p: { a: number; b: number; c: number }): string => `${coefMx(p.a, 'x^2')}${coefMx(p.b, 'x', false)}${p.c ? sMx(p.c) : ''}`;
const sqLeft = (b: Rat, f: (s: string) => string): string => f(`x^2${b.n < 0 ? '-' : '+'}${nMx(Q(Math.abs(b.n), b.d)) === '1' ? '' : nMx(Q(Math.abs(b.n), b.d))}x+□`).replace(/\s/g, '');
export const sqMx = (b: Rat): string => sqLeft(b, (s) => s);

/** 問題の欄 */
export function askP(p: P): Ask {
  switch (p.k) {
    case 'eq': {
      /* x² が消える式は、二次方程式ではないので「方程式」と書く */
      const quad = ['two', 'one', 'none'].includes(new Quad(p.L.e, p.R.e).roots.kind);
      const by = { auto: quad ? '次の二次方程式を解こう' : '次の方程式を解こう', root: '平方根の考えを使って解こう', factor: '因数分解を使って解こう', formula: '解の公式を使って解こう', square: '（　）の2乗の形に直して解こう' }[p.m];
      return { text: by, lines: [eqL(p.L, p.R)] };
    }
    case 'sq':
      return { text: '$□$ と $○$ にあてはまる数を求めよう', lines: [eq(sqMx(p.b), `(x${p.b.n < 0 ? '-' : '+'}○)^2`)] };
    case 'chk':
      return { text: `${p.xs.map((x) => `$${nMx(x)}$`).join('、')} のうち、次の方程式の解はどれ？`, lines: [eqL(p.L, p.R)] };
    case 'is':
      return { text: '次の中から、二次方程式をえらぼう', lines: p.eqs.map((e, i) => ctr(`"${A_NAMES[i]}"　${e.L.s}=${e.R.s}`)) };
    case 'der':
      return { text: '下の数の式とならべて、上の式から解の公式を導こう', lines: [eq('ax^2+bx+c', '0'), eq(derMx(p), '0')] };
    case 'num':
      return { text: `ある${p.pos ? '正の' : ''}数 $x$ を2乗した数は、${p.m === 1 ? '$x$' : `$x$ を $${p.m}$ 倍した数`}より $${p.d}$ だけ${p.more ? '大きい' : '小さい'}。$x$ を求めよう` };
    case 'ab':
      return qeq(p.p, p.q)
        ? { text: `次の二次方程式の解が $${nMx(p.p)}$ だけのとき、$a$ と $b$ の値を求めよう`, lines: [eq('x^2+ax+b', '0')] }
        : { text: `次の二次方程式の2つの解が、$${nMx(p.p)}$ と $${nMx(p.q)}$ のとき、$a$ と $b$ の値を求めよう`, lines: [eq('x^2+ax+b', '0')] };
    case 'one':
      return { text: `次の二次方程式の解の1つが $${rMx(p.r)}$ のとき、$a$ の値と、もう1つの解を求めよう`, lines: [eqL(p.L, p.R)] };
    case 'sub':
      return { text: `次の二次方程式の解の1つを $a$ とするとき、$${p.V.s}$ の値を求めよう`, lines: [eqL(p.L, p.R)] };
    default:
      return { text: `①の${p.big ? '大きい' : '小さい'}ほうの解が、②の解の1つになっている。$a$ の値と、②のもう1つの解を求めよう`, lines: [eq(p.L1.s, p.R1.s, '=', { tag: '①' }), eq(p.L.s, p.R.s, '=', { tag: '②' })] };
  }
}
export function startP(p: P): string {
  switch (p.k) {
    case 'eq':
      return '等号が成り立つ x の値を、ぜんぶ求める';
    case 'sq':
      return '□ と ○ に入る数を求める';
    case 'chk':
      return '等号が成り立つ数を、ぜんぶ見つける';
    case 'is':
      return '整理して、x の2乗の項が残る式をえらぶ';
    case 'der':
      return '数の式と同じ手順で、文字の式を x＝ の形にする';
    case 'num':
      return '式をつくって、x の値を求める';
    case 'ab':
      return '2つの解から、a と b の値を求める';
    case 'sub':
      return 'a を求めないで、式の値を求める';
    default:
      return 'a の値と、もう1つの解を求める';
  }
}

/** 式の木の x に、数（記法）を入れて書く。3x → 3×(−2)、x² → (−2)² */
export function subst(e: E, v: string, val: string): string {
  const neg = /^-|[+]|.-/.test(val) || val.startsWith('[');
  const X = neg ? `(${val})` : val;
  const has = (x: E): boolean => {
    switch (x.k) {
      case 'v':
        return x.v === v;
      case '+':
        return x.a.some((t) => has(t.e));
      case '*':
        return x.a.some((t) => has(t.e));
      case '^':
        return has(x.b);
      case '(':
      case 'q':
        return has(x.e);
      case '/':
        return has(x.n) || has(x.d);
      default:
        return false;
    }
  };
  const go = (x: E): string => {
    switch (x.k) {
      case 'n':
        return x.s.startsWith('[') || x.f !== 'f' ? x.s : nMx(x.v);
      case 'v':
        return x.v === v ? X : x.v;
      case '+':
        return x.a.map((t, i) => `${t.s < 0 ? '-' : i ? '+' : ''}${go(t.e)}`).join('');
      case '*':
        return x.a
          .map((t, i) => {
            const s = go(t.e);
            if (!i) return s;
            const o = t.o === '*' ? '×' : t.o === '/' ? '÷' : '';
            /* 3x → 3×2。かっこどうし（(x+1)(x−3)）は、そのままならべる */
            return `${o || (/^[\d[]/.test(s) || (t.e.k !== '(' && has(t.e)) || (t.e.k === '^' && t.e.b.k !== '(' && has(t.e.b)) || (x.a[i - 1].e.k === 'v' && has(x.a[i - 1].e)) ? '×' : '')}${s}`;
          })
          .join('');
      case '^':
        return `${go(x.b)}^${go(x.n)}`;
      case '(':
        return `(${go(x.e)})`;
      case '/':
        return `[${go(x.n)}/${go(x.d)}]`;
      default:
        return `√{${go(x.e)}}`;
    }
  };
  return go(e);
}
export const radIsRat = (r: Rad): Rat | null => (r.length === 0 ? Q(0) : r.length === 1 && r[0].n === 1 ? r[0].c : null);
export const radNum = (r: Rad): number => rnum(r);
export const treeOf = (s: string, vars: string): E => rExpr(nodesOf(s), '式', { vars });
export { nMx, pMx, qint, qneg };
