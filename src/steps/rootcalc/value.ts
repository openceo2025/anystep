/* 式の値の型：val は x だけ、val2 は x と y。
 * √をそのまま入れると計算が長くなる式は、先に因数分解（または x＋y などの形に変える）してから入れる。 */
import { gcd } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import type { Scene } from '../../figure/scene.ts';
import { choose, steps, why, type Builder } from '../../kit/build.ts';
import { calc, calc0, ctr, eq, lineMinWidth } from '../../kit/line.ts';
import { RootCalc, sameRoot } from '../../kit/roots.ts';
import { until, type Tools } from '../../kit/rng.ts';
import type { Quiz, Why } from '../../kit/theme.ts';
import { nodesStr, rExpr, rRad, vals } from '../../kit/vals.ts';
import { eMx, type E } from '../../math/ast.ts';
import { mWidth, mx, plain } from '../../math/m.ts';
import { coefOf, pMxs, pdeg, toPoly, type Poly } from '../../math/poly.ts';
import { rMx, radd, rnum, rsub, type Rad } from '../../math/radical.ts';
import { barsFig, sideFig, type BarRow, type Piece } from './figs.ts';
import { near, sqMx, sure, type Part } from './part.ts';

/* ==== 数を入れる ==== */

/** 文字に入れる数。s は打ったとおり（計算した形とちがうときは、計算した形） */
interface Num {
  s: string;
  v: Rad;
  x: number;
}
function readNum(a: Parameters<typeof rRad>[0], name: string): Num {
  const v = rRad(a, name);
  if (!v.length) throw new UserError(`${name}は、0 でない数にしてください`);
  if (v.length > 2) throw new UserError(`${name}は、√3＋1 のように、項を2つまでにしてください`);
  if (v.some((t) => t.n > 200 || Math.abs(t.c.n) > 99 || t.c.d > 20)) throw new UserError(`${name}の数が大きすぎます。もう少し小さい数にしてください`);
  const typed = nodesStr(a);
  /* √12 や √3＋1＋2 のように打たれたら、計算した形にしてから使う */
  return { s: plain(typed) === plain(rMx(v)) || (v.length === 2 && typed.length <= rMx(v).length + 6 && !/[×÷()[\]]/.test(typed) && typed.replace(/[^√]/g, '').length <= 2 && sorted(typed) === sorted(rMx(v))) ? typed : rMx(v), v, x: rnum(v) };
}
const sorted = (s: string): string => [...plain(s)].filter((c) => c !== '+' && c !== '(' && c !== ')').sort().join('');
const isTwo = (n: Num): boolean => n.v.length > 1;
/** 数だけの項があるか（√3+1 の 1）。あれば、x²−2x+1 のような式は、因数分解してから入れると短くなる */
const hasNum = (n: Num): boolean => n.v.some((t) => t.n === 1);
/** かけ算や、ひき算のうしろに置く形。2つの項や負の数は、かっこに入れる */
const wrap = (n: Num): string => (isTwo(n) || n.s.startsWith('-') ? `(${n.s})` : n.s);

/** 式の中の文字を、数に入れかえた記法 */
function put(e: E, to: Record<string, Num>): string {
  const go = (x: E, solo: boolean): string => {
    switch (x.k) {
      case 'n':
        return eMx(x);
      case 'v':
        return solo && !to[x.v].s.startsWith('-') ? to[x.v].s : wrap(to[x.v]);
      case '+':
        /* はじめの項だけは、かっこなしで書く（√3+1 から始める） */
        return x.a.map((t, i) => (t.s < 0 ? '-' : i || t.plus ? '+' : '') + go(t.e, i === 0 && t.s > 0)).join('');
      case '*': {
        let prev = '';
        return x.a
          .map((t, i) => {
            const s = go(t.e, false);
            /* 2x は 2√3、2×2√3、2(√3+1)。数どうしがならぶときだけ × を書く */
            const op = t.o === '*' ? '×' : t.o === '/' ? '÷' : i && (/^[\d[]/.test(s) || (/^√/.test(s) && !/^\d+$/.test(prev)) || (/\)$/.test(prev) && !s.startsWith('('))) ? '×' : '';
            prev = s;
            return op + s;
          })
          .join('');
      }
      case '^':
        return `${x.b.k === 'v' ? `(${to[x.b.v].s})` : go(x.b, false)}^{${eMx(x.n)}}`;
      case '(':
        return `(${go(x.e, true)})`;
      case '/':
        return `[${go(x.n, true)}/${go(x.d, true)}]`;
      case 'q':
        throw new UserError('式の中に√は入れられません。√の数は、x の値のほうに入れてください');
    }
  };
  return go(e, true);
}
/** 小数で計算した値（検算用。画面の式とは別の道で計算する） */
function numOf(p: Poly, at: Record<string, number>): number {
  return p.reduce((s, t) => s + (t.c.n / t.c.d) * Object.entries(t.m).reduce((q, [v, n]) => q * at[v] ** n, 1), 0);
}
const hasDiv = (e: E): boolean => (e.k === '*' ? e.a.some((t) => t.o === '/' || hasDiv(t.e)) : e.k === '+' ? e.a.some((t) => hasDiv(t.e)) : e.k === '(' ? hasDiv(e.e) : e.k === '^' ? hasDiv(e.b) : e.k === '/');
/** かっこが無く、項がいくつもある式（因数分解を考える形） */
const spread = (e: E): boolean => e.k === '+' && e.a.length > 1 && e.a.every((t) => t.e.k !== '(' && (t.e.k !== '*' || t.e.a.every((u) => u.e.k !== '(')) && (t.e.k !== '^' || t.e.b.k !== '('));

/** 入れたあとの式が、画面にはいるか・計算できるかを見る */
function trial(s: string): void {
  if (mWidth(mx(s)) > 20.5) throw new UserError('数を入れた式が長すぎます。もう少し短い式にしてください');
  const b = steps();
  const c = new RootCalc(b, s, {});
  b.start(c.line(true));
  c.run();
  if (b.done({ answer: '' }).S.length > 24) throw new UserError('途中の式が長くなりすぎます。もう少し短い式にしてください');
}
/** RootCalc の図（表・帯・札）が描けるなら、それを使う */
const canDraw = (s: string): boolean => {
  const b = steps();
  return !!new RootCalc(b, s, { fig: true }).fig();
};

/* ==== 帯 ==== */

/** x＝c√n＋k の形か（c は正、k は整数）。帯に描けるのは、値が正のときだけ */
interface Lin {
  r: string;
  w: number;
  k: number;
}
function linOf(v: Rad): Lin | null {
  const q = v.find((t) => t.n > 1),
    c = v.find((t) => t.n === 1);
  if (!q || v.length > 2 || (v.length === 2 && !c) || q.c.n < 0 || q.c.d > 1 || (c && c.c.d > 1)) return null;
  return { r: `${q.c.n > 1 ? q.c.n : ''}√{${q.n}}`, w: q.c.n * Math.sqrt(q.n), k: c ? c.c.n : 0 };
}
/** c√n＋k の帯。was は、前の行の k（そこから、取ったり足したりした所を見せる） */
function linBar(id: string, name: string, L: Lin, k: number, was?: number): BarRow | null {
  if (L.w + k <= 0.05) return null;
  const parts: Piece[] = [];
  if (k >= 0) {
    parts.push({ id: `${id}r`, v: L.w, t: L.r, pen: 'a' });
    if (k > 0) parts.push({ id: `${id}k`, v: k, t: String(k), pen: 'b' });
    if (was !== undefined && was > k) parts.push({ id: `${id}c`, v: was - k, t: String(was - k), pen: 'g', cut: true });
  } else {
    parts.push({ id: `${id}r`, v: L.w + k, t: `${L.r}-${-k}`, pen: 'a' });
    parts.push({ id: `${id}c`, v: -k, t: String(-k), pen: 'g', cut: true });
  }
  return { id, name, parts, note: k === 0 && was !== undefined ? `=${L.r}` : was !== undefined ? `=${L.r}${k > 0 ? '+' : '-'}${Math.abs(k)}` : undefined };
}
const xBars = (x: Num, rows: { name: string; p: number }[]): Scene | null => {
  const L = linOf(x.v);
  if (!L) return null;
  const R = [linBar('x', 'x', L, L.k), ...rows.map((r, i) => linBar(`f${i}`, r.name, L, L.k + r.p, L.k))];
  if (R.some((r) => !r)) return null;
  const rs = R as BarRow[];
  return barsFig(rs, { max: Math.max(...rs.map((r) => r.parts.reduce((s, p) => s + p.v, 0))), alt: `x の長さの帯。x は ${plain(x.s)}${rows.map((r, i) => `、${plain(r.name)} は ${plain((rs[i + 1].note ?? '').slice(1))}`).join('')}` });
};

/* ==== val：x だけ ==== */

/** 因数分解した形：g(x+p)(x+q)。p＝q なら 2乗 */
interface Form {
  g: number;
  p: number;
  q: number;
  s: string;
}
const lin = (p: number): string => (p ? `(x${p > 0 ? '+' : '-'}${Math.abs(p)})` : 'x');
const formMx = (g: number, p: number, q: number): string => `${g > 1 ? g : ''}${p === q ? (p ? `${lin(p)}^2` : 'x^2') : `${lin(p)}${lin(q)}`}`;
function factor(p: Poly): Form | null {
  if (pdeg(p) !== 2) return null;
  const c = [2, 1, 0].map((n) => coefOf(p, 'x', n));
  if (c.some((t) => t.d > 1) || c[0].n <= 0) return null;
  const [a, b, d] = c.map((t) => t.n);
  const g = gcd(gcd(a, Math.abs(b)), Math.abs(d)) || a;
  if (a !== g || (!b && !d)) return null;
  const B = b / g,
    C = d / g,
    D = B * B - 4 * C,
    R = Math.round(Math.sqrt(Math.max(D, 0)));
  if (D < 0 || R * R !== D || (B + R) % 2) return null;
  /* x(x+q) の x を先に、(x+3)(x−3) は + を先に、ほかは小さい数を先に */
  let [p1, p2] = [(B + R) / 2, (B - R) / 2];
  if (p2 === 0 || (p1 !== 0 && p1 !== -p2 && Math.abs(p2) < Math.abs(p1))) [p1, p2] = [p2, p1];
  return { g, p: p1, q: p2, s: formMx(g, p1, p2) };
}

interface Val {
  x: Num;
  s: string;
  e: E;
  p: Poly;
  /** 先に因数分解するなら、その形 */
  f: Form | null;
  /** 数を入れた式 */
  in: string;
}
/** 符号を1つ、まちがえた形。項と項の間の − を ＋ にする。無ければ、かっこのはじめの − をとる（「(+1−√7)」のような、ふつう書かない形にしない） */
const misSign = (s: string): string => (/[^(×÷-]-/.test(s) ? s.replace(/([^(×÷-])-/, '$1+') : s.replace(/-/, ''));
const askFactor = (p: Poly, f: Form): Quiz[] => {
  const { g, p: a, q: b } = f;
  return choose(`$${pMxs(p)}$ を、かけ算の形にすると？`, `$${f.s}$`, [
    a === b ? [`$${formMx(g, -a, -a)}$`, `展開すると、まん中の項が $${pm(-2 * a * g)}x$ になってしまうよ`] : a === -b ? [`$${formMx(g, b < 0 ? b : a, b < 0 ? b : a)}$`, `展開すると、$x$ の項が出てきてしまうよ`] : [`$${formMx(g, -a, -b)}$`, '展開して、$x$ の項の符号をたしかめよう'],
    a === b ? [`$${formMx(g, a, -a)}$`, '展開すると、$x$ の項が消えてしまうよ'] : a && b ? [`$${formMx(g, 1, a * b)}$`, `たして $x$ の係数、かけて数の項になる2つの数をさがそう`] : [`$${g > 1 ? g : ''}x(x${-b > 0 ? '+' : '-'}${Math.abs(b)})$`, '展開して、符号をたしかめよう'],
    a + b && a && b ? [`$x(${g > 1 ? g : ''}x${pm(g * (a + b))})$`, '最後の数の項が、ぬけているよ'] : null,
    a === -b ? [`$${formMx(g, b < 0 ? a : b, b < 0 ? a : b)}$`, `展開すると、$x$ の項が出てきてしまうよ`] : null,
    a && !b ? [`$${g > 1 ? g : ''}x(x${a > 0 ? '+' : '-'}${Math.abs(a) > 1 ? Math.abs(a) : ''}x)$`, 'くくり出した $x$ は、うしろの項からもとるよ'] : null,
    b && !a ? [`$${g > 1 ? g : ''}x(x${b > 0 ? '+' : '-'}${Math.abs(b) > 1 ? Math.abs(b) : ''}x)$`, 'くくり出した $x$ は、うしろの項からもとるよ'] : null,
  ]);
};
const whyFactor = (direct: string, form: string, n: Num): Why =>
  why(
    'そのまま数を入れたら、だめなの？',
    'だめではない。でも、**かけ算の形にしてから**入れると、かっこの中が短くなって、計算がずっとらく。',
    [
      ...(lineMinWidth(calc0(direct)) < 21 ? [{ lines: calc0(direct), note: 'そのまま入れた式。展開して、まとめて…と、計算が長くなる' }] : []),
      { lines: calc0(form), note: 'かけ算の形に入れた式。かっこの中を、すぐ計算できる' },
    ],
    `$x$ に入れるときは、$${n.s}$ を、かならず**かっこに入れる**。`,
  );

export const val: Part<Val> = {
  kind: {
    k: 'val',
    name: '式の値（x だけ）',
    group: '式の値・方程式',
    sub: 'x＝√3＋1 のときの、式の値',
    form: '$x=$ {0} のとき\n{1} の値を求める',
    f: [
      { name: 'x の値', keys: ['root'], ops: '+-', size: 'm' },
      { name: '式', keys: ['x', 'sq', 'paren'], ops: '+-*', size: 'full' },
    ],
    ex: [vals('val', ['√3+1', 'x^2-2x+1']), vals('val', ['√7-3', 'x^2-9']), vals('val', ['3+√2', 'x^2-6x+8']), vals('val', ['√5+2', 'x^2-2x']), vals('val', ['√6', 'x^2-2x+3'])],
  },
  make: (t) => makeVal(t),
  read(v) {
    const x = readNum(v.f[0], 'x の値');
    const e = rExpr(v.f[1], '式', { vars: 'x' });
    const s = nodesStr(v.f[1]);
    if (!s.includes('x')) throw new UserError('式に、文字 x を入れてください');
    if (hasDiv(e)) throw new UserError('式の中のわり算・分数は、まだあつかえません。＋・−・× の式にしてください');
    if (mWidth(mx(s)) > 15) throw new UserError('式が長すぎます。もう少し短い式にしてください');
    const p = toPoly(e);
    if (pdeg(p) > 3) throw new UserError('x の3乗までの式にしてください');
    if (p.some((t) => Math.abs(t.c.n) > 200)) throw new UserError('式の数が大きすぎます。もう少し小さい数にしてください');
    const f = isTwo(x) && hasNum(x) && spread(e) ? factor(p) : null;
    const src = f ? putForm(f, x) : put(e, { x });
    trial(src);
    return { x, s, e, p, f, in: src };
  },
  text: (p) => `x＝${plain(p.x.s)} のとき、${plain(p.s)} の値`,
  ask: (p) => ({ text: `$x=${p.x.s}$ のとき、次の式の値を求める。`, lines: [ctr(p.s)] }),
  start: (p) => (p.f ? '式をかけ算の形に変えてから、x の値を入れる' : 'x に数を入れて、式の値を求める'),
  solve(p) {
    const b = steps();
    const rows = p.f ? [p.f.p, ...(p.f.p === p.f.q ? [] : [p.f.q])].filter((k) => k !== 0) : [];
    const base = xBars(p.x, []),
      full = p.f && rows.length ? xBars(p.x, rows.map((k) => ({ name: lin(k).slice(1, -1), p: k }))) : null;
    const draw = canDraw(p.in);
    /* 途中で図が消えたり、出てきたりしないように、はじめから終わりまで描けるときだけ、帯をつける */
    const fig = base && (full || draw || !p.f) ? base : null;
    /* x の値も、式も、左からそろえて書く（あとの「= …」の行とも、左がそろう） */
    b.start([calc0(`x=${p.x.s}`), calc0(p.s)], {
      label: '問題の式',
      desc: p.f ? `すぐに入れないで、式の形をよく見よう` : `式の $x$ を、ぜんぶ $${p.x.s}$ に入れかえる`,
      goal: this.start(p),
      ...(fig ? { fig } : {}),
    });
    if (p.f) {
      b.add(calc0(p.f.s), {
        label: '因数分解する',
        goal: '式を、かけ算の形に変える',
        desc: p.f.p === p.f.q ? `$a^2${p.f.p < 0 ? '-' : '+'}2ab+b^2=(a${p.f.p < 0 ? '-' : '+'}b)^2$ が使える形` : p.f.p === -p.f.q ? '$a^2-b^2=(a+b)(a-b)$ が使える形' : p.f.p === 0 ? '$x$ が、どの項にもある' : `たして $${p.f.p + p.f.q}$、かけて $${p.f.p * p.f.q}$ になる2つの数をさがす`,
        why: whyFactor(put(p.e, { x: p.x }), p.in, p.x),
        quiz: askFactor(p.p, p.f),
      });
    }
    substitute(b, [['x', p.x]], p.f ? p.f.s : p.s, p.in, {
      fig: full ?? fig,
      note: p.f ? `$x$ の所に、$${p.x.s}$ をそのまま入れる` : `$x$ の所に、$${p.x.s}$ を入れる${isTwo(p.x) || p.x.s.startsWith('-') || /x\^/.test(p.s) ? '。かっこをつけて入れる' : ''}`,
      ng: badPut(p),
      why: p.f ? undefined : why('かっこは、いつつけるの？', '**2乗や、かけ算の相手**になるときは、$x$ の数をまるごと、かっこに入れる。', [{ lines: [eq('x^2', `(${p.x.s})^2`)], note: isTwo(p.x) || /^-|√/.test(p.x.s) ? `かっこがないと、$${p.x.s}^2$ となって、${isTwo(p.x) ? 'うしろの数だけの2乗になってしまう' : p.x.s.includes('√') ? '√の中の数だけの2乗に見えてしまう' : '符号をのぞいた数だけの2乗になってしまう'}` : `$${p.x.s}$ のような正の数なら、かっこが無くても同じ。負の数や $√3+1$ を入れるときは、かならずつけよう` }]),
    });
    const sq = p.f && p.f.p === p.f.q && p.f.g === 1 ? linOf(p.x.v) : null;
    const L = sq && sq.k + p.f!.p === 0 ? sq : null;
    const r = new RootCalc(b, p.in, {
      quiz: true,
      line: (m) => calc(m),
      ...(L && (full ?? fig)
        ? { fig: (now: string) => squareNow(now, L.r) ?? (full ?? fig)! }
        : draw && fig
          ? { fig: true }
          : {}),
    });
    /* 数を入れた行は substitute が出したので、ここからは、あとの行だけ */
    r.line(true);
    if (draw && fig && !L) r.fig();
    const v = r.run();
    const at = numOf(p.p, { x: p.x.x });
    sure(rnum(v), at, this.text(p));
    return b.done({
      answer: `$${r.answer}$`,
      check: `小数で確かめると、$x$ は約 ${near(p.x.x, 3)}。はじめの式に入れて計算すると約 ${near(at)} で、答えの $${r.answer}$${v.length && v.some((t) => t.n > 1) ? `（約 ${near(rnum(v))}）` : ' '}と同じ！`,
      doneGoal: '式の値が求められた！',
    });
  },
};
/** (√3)² の行と、その答えの行には、1辺が √3 の正方形を出す */
function squareNow(now: string, r: string): Scene | null {
  if (now === `(${r})^{2}` || now === `(${r})^2`) return sideFig({ area: '"？"', side: r });
  if (/^\d+$/.test(now)) return sideFig({ area: now, side: r, hot: true });
  return null;
}
const putForm = (f: Form, x: Num): string => {
  const one = (k: number): string => `(${x.s}${k ? `${k > 0 ? '+' : '-'}${Math.abs(k)}` : ''})`;
  return `${f.g > 1 ? f.g : ''}${f.p === f.q ? `${one(f.p)}^2` : `${one(f.p)}${one(f.q)}`}`;
};
/** 数を入れるときの、よくあるまちがい */
function badPut(p: Val): ([string, string] | null)[] {
  if (p.f) {
    const { p: a, q: b } = p.f;
    return [
      a !== b ? [`$(${p.x.s})${b ? `(${b > 0 ? '+' : ''}${b})` : ''}$`, '2つのかっこの、どちらの $x$ にも入れるよ'] : [`$(${p.x.s})^2${a > 0 ? '+' : ''}${a}$`, `$${a > 0 ? '+' : ''}${a}$ も、2乗するかっこの中に入るよ`],
      [`$${putForm({ ...p.f, p: -a, q: -b }, p.x)}$`, 'かっこの中の符号が、変わってしまっているよ'],
      a !== b ? [`$${putForm({ ...p.f, p: a, q: a }, p.x)}$`, '2つのかっこは、中の数がちがうよ'] : null,
    ];
  }
  const two = isTwo(p.x);
  return [
    /x\^/.test(p.s) ? [`$${put(p.e, { x: { ...p.x, s: p.x.s } }).replace(`(${p.x.s})^{2}`, two ? `${p.x.s}^2` : p.x.s)}$`, two ? 'かっこをつけないと、うしろの数だけの2乗になってしまうよ' : '$x^2$ は、2乗するのを忘れないように'] : null,
    /\dx/.test(p.s) ? [`$${plain(put(p.e, { x: p.x })) ? put(p.e, { x: p.x }).replace(/(\d)([√(])/, '$1+$2') : ''}$`, '数と $x$ の間には、× がかくれているよ'] : null,
    [`$${misSign(put(p.e, { x: p.x }))}$`, '式の符号は、そのままにして入れるよ'],
    /x\^/.test(p.s) && !two ? [`$${put(p.e, { x: { ...p.x, s: p.x.s } }).replace(`(${p.x.s})^{2}`, `2×${p.x.s}`)}$`, '$x^2$ は、2倍ではなく2乗だよ'] : null,
  ];
}

/** 「x＝… の値が、式の中へおりてくる」動きで、数を入れる */
function substitute(b: Builder, xs: [string, Num][], form: string, src: string, o: { fig: Scene | null; note: string; ng: ([string, string] | null)[]; why?: Why }): void {
  b.group({
    label: '数を入れる',
    goal: `${xs.map(([v]) => v).join(' と ')} の所に、数を入れる`,
    desc: o.note,
    quiz: choose(`$${xs.map(([v, n]) => `${v}=${n.s}`).join('$、$')}$ を入れると、どれ？`, `$${src}$`, o.ng, undefined, sameRoot),
  });
  b.step([...xs.map(([v, n]) => calc0(`${v}=${n.s}`)), calc0(form)], { mid: true, label: '数を入れる', desc: o.note, merge: {} });
  b.step(calc(src), { label: '数を入れる', desc: o.note, ...(o.fig ? { fig: o.fig } : {}), ...(o.why ? { why: o.why } : {}) });
}

/* ==== 出題 ==== */

const pm = (n: number): string => (n < 0 ? '-' : '+') + Math.abs(n);
const quad = (b: number, c: number): string => `x^2${b ? `${b < 0 ? '-' : '+'}${Math.abs(b) === 1 ? '' : Math.abs(b)}x` : ''}${c ? pm(c) : ''}`;
function makeVal(t: Tools): ReturnType<typeof vals> {
  return until(() => {
    const n = t.pick([2, 3, 5, 6, 7, 10]),
      k = t.ri(1, 4) * (t.chance(0.6) ? 1 : -1);
    const x = t.chance(0.85) ? `√{${n}}${pm(k)}` : k > 0 ? `${k}+√{${n}}` : `√{${n}}${pm(k)}`;
    const f = t.rng();
    let s: string;
    if (f < 0.34) s = quad(-2 * k, k * k);
    else if (f < 0.5) s = quad(0, -k * k);
    else if (f < 0.66) s = quad(-k, 0);
    else if (f < 0.88) {
      const [u, w] = t.sample([-2, -1, 1, 2], 2);
      const [p, q] = [u - k, w - k];
      if (!p || !q || p === -q) return null;
      s = quad(p + q, p * q);
    } else {
      const c = t.nz(-5, 5);
      return vals('val', [`√{${n}}`, quad(t.nz(-4, 4), c)]);
    }
    return vals('val', [x, s]);
  });
}

/* ==== val2：x と y ==== */

/** x＋y・x−y・xy のどれを使って、どんな形にするか */
interface Plan {
  s: string;
  use: ('S' | 'D' | 'P')[];
  /** S・D・P に値を入れた式を作る */
  put: (g: { S: string; D: string; P: string; x: string }) => string;
  rule: string;
  factor: boolean;
}
interface Val2 {
  x: Num;
  y: Num;
  s: string;
  e: E;
  p: Poly;
  f: Plan | null;
}
const cf = (p: Poly, x: number, y: number): number | null => {
  const t = p.find((u) => (u.m.x ?? 0) === x && (u.m.y ?? 0) === y);
  return t ? (t.c.d === 1 ? t.c.n : null) : 0;
};
/** a×(数)²。数が1つなら 2×4²、√があれば 2(2√3)² */
const put2 = (a: number, s: string): string => `${a > 1 ? (sqMx(s).startsWith('(') ? a : `${a}×`) : ''}${sqMx(s)}`;
function planOf(p: Poly): Plan | null {
  const c = { A: cf(p, 2, 0), B: cf(p, 1, 1), C: cf(p, 0, 2), D: cf(p, 2, 1), F: cf(p, 1, 2) };
  if (Object.values(c).some((v) => v === null)) return null;
  const [A, B, C, D, F] = [c.A!, c.B!, c.C!, c.D!, c.F!];
  const n = [A, B, C, D, F].filter((v) => v).length;
  if (n !== p.length || n < 2) return null;
  const k = (g: number): string => (g === 1 ? '' : String(g));
  if (D > 0 && Math.abs(F) === D && !A && !B && !C) {
    const plus = F > 0;
    return { s: `${k(D)}xy(x${plus ? '+' : '-'}y)`, use: ['P', plus ? 'S' : 'D'], put: (g) => `${D > 1 ? `${D}×` : ''}${g.P}×${plus ? g.S : g.D}`, rule: '$xy$ が、どちらの項にもある', factor: true };
  }
  if (D || F || A <= 0) return null;
  if (C === -A && !B) return { s: `${k(A)}(x+y)(x-y)`, use: ['S', 'D'], put: (g) => `${A > 1 ? `${A}×` : ''}${g.S}×${g.D}`, rule: '$a^2-b^2=(a+b)(a-b)$ が使える形', factor: true };
  if (C === A && Math.abs(B) === 2 * A) {
    const plus = B > 0;
    return { s: `${k(A)}(x${plus ? '+' : '-'}y)^2`, use: [plus ? 'S' : 'D'], put: (g) => put2(A, plus ? g.S : g.D), rule: `$a^2${plus ? '+' : '-'}2ab+b^2=(a${plus ? '+' : '-'}b)^2$ が使える形`, factor: true };
  }
  if (C === A && A === 1 && B < 2) {
    const m = B - 2;
    return { s: `(x+y)^2-${m === -1 ? '' : -m}xy`, use: ['S', 'P'], put: (g) => `${sqMx(g.S)}-${m === -1 ? '' : `${-m}×`}${g.P}`, rule: `$(x+y)^2=x^2+2xy+y^2$ だから、$${m === -1 ? '' : -m}xy$ をひけばよい`, factor: false };
  }
  if (C === 0 && Math.abs(B) === A) {
    const plus = B > 0;
    return { s: `${k(A)}x(x${plus ? '+' : '-'}y)`, use: [plus ? 'S' : 'D'], put: (g) => `${A > 1 ? `${A}×` : ''}${g.x}×${plus ? g.S : g.D}`, rule: '$x$ が、どちらの項にもある', factor: true };
  }
  return null;
}
/** x と y の帯（x＝A＋B、y＝A−B の組のとき）。on：S なら たした帯、D なら ひいた帯も出す */
function pairFig(x: Num, y: Num, on: '' | 'S' | 'D'): Scene | null {
  const s = radd(x.v, y.v),
    d = rsub(x.v, y.v);
  if (s.length !== 1 || d.length !== 1 || y.x <= 0.05 || d[0].c.n < 0) return null;
  const A = rnum(s) / 2,
    B = rnum(d) / 2;
  const half = (v: Rad): string => rMx(v.map((t) => ({ c: t.c.n % 2 ? { n: t.c.n, d: t.c.d * 2 } : { n: t.c.n / 2, d: t.c.d }, n: t.n })));
  const [a, b] = [half(s), half(d)];
  const rows: BarRow[] = [
    { id: 'x', name: 'x', parts: [{ id: 'xa', v: A, t: a, pen: 'a' }, { id: 'xb', v: B, t: b, pen: 'b' }] },
    { id: 'y', name: 'y', parts: [{ id: 'ya', v: A - B, t: `${a}-${b}`, pen: 'c' }, { id: 'yb', v: B, t: b, pen: 'g', cut: true }] },
  ];
  /* たすと、x の √2 が、y の切りとられた所をちょうどうめる。ひくと、√2 が2つ残る */
  if (on === 'S') rows.push({ id: 's', name: 'x+y', parts: [{ id: 'sa', v: A, t: a, pen: 'a' }, { id: 'sb', v: B, t: b, pen: 'b' }, { id: 'sc', v: A - B, t: `${a}-${b}`, pen: 'c' }], note: `=${rMx(s)}` });
  if (on === 'D') rows.push({ id: 's', name: 'x-y', parts: [{ id: 'sc', v: A - B, t: 'y', pen: 'g', cut: true }, { id: 'sa', v: B, t: b, pen: 'b' }, { id: 'sb', v: B, t: b, pen: 'b' }], note: `=${rMx(d)}` });
  return barsFig(rows, { max: 2 * A, alt: `x は ${plain(x.s)}、y は ${plain(y.s)} の長さの帯${on === 'S' ? `。x と y をたすと ${plain(rMx(s))}` : on === 'D' ? `。x から y をひくと ${plain(rMx(d))}` : ''}` });
}

export const val2: Part<Val2> = {
  kind: {
    k: 'val2',
    name: '式の値（x と y）',
    group: '式の値・方程式',
    sub: 'x＋y・x−y・xy を先に出す',
    form: '$x=$ {0}\n$y=$ {1} のとき\n{2} の値を求める',
    f: [
      { name: 'x の値', keys: ['root'], ops: '+-', size: 'm' },
      { name: 'y の値', keys: ['root'], ops: '+-', size: 'm' },
      { name: '式', keys: ['x', 'y', 'sq', 'paren'], ops: '+-*', size: 'full' },
    ],
    ex: [vals('val2', ['√5+√2', '√5-√2', 'x^2-y^2']), vals('val2', ['√3+1', '√3-1', 'x^2+2xy+y^2']), vals('val2', ['√7+√3', '√7-√3', 'xy']), vals('val2', ['√6+2', '√6-2', 'x^2+y^2']), vals('val2', ['√3+√2', '√3-√2', 'x^2y+xy^2'])],
  },
  make: (t) => {
    const [x, y] = t.pick([
      ['√{5}+√{2}', '√{5}-√{2}'],
      ['√{7}+√{3}', '√{7}-√{3}'],
      ['√{3}+√{2}', '√{3}-√{2}'],
      ['√{6}+√{2}', '√{6}-√{2}'],
      ['√{5}+√{3}', '√{5}-√{3}'],
      ['√{7}+√{2}', '√{7}-√{2}'],
      ['√{3}+1', '√{3}-1'],
      ['√{6}+2', '√{6}-2'],
      ['√{5}+1', '√{5}-1'],
      ['√{7}+2', '√{7}-2'],
      ['3+√{2}', '3-√{2}'],
      ['2+√{3}', '2-√{3}'],
    ]);
    return vals('val2', [x, y, t.pick(['x^2-y^2', 'x^2-y^2', 'x^2-y^2', 'x^2+2xy+y^2', 'x^2-2xy+y^2', 'xy', 'x^2y+xy^2', 'x^2y-xy^2', 'x^2+y^2', 'x^2+y^2', 'x^2+xy+y^2', 'x^2-xy', 'x^2+xy'])]);
  },
  read(v) {
    const x = readNum(v.f[0], 'x の値'),
      y = readNum(v.f[1], 'y の値');
    const e = rExpr(v.f[2], '式', { vars: 'xy' }),
      s = nodesStr(v.f[2]);
    if (!s.includes('x') || !s.includes('y')) throw new UserError('式に、文字 x と y の両方を入れてください。x だけの式は「式の値（x だけ）」をえらんでください');
    if (hasDiv(e)) throw new UserError('式の中のわり算・分数は、まだあつかえません。＋・−・× の式にしてください');
    if (mWidth(mx(s)) > 13) throw new UserError('式が長すぎます。もう少し短い式にしてください');
    const p = toPoly(e);
    if (pdeg(p) > 3) throw new UserError('3次までの式にしてください');
    if (p.some((t) => Math.abs(t.c.n) > 100)) throw new UserError('式の数が大きすぎます。もう少し小さい数にしてください');
    /* x＋y や x−y を先に出すとらくになるのは、√5＋√2 と √5−√2 のように、符号だけがちがう組のとき */
    const f = isTwo(x) && isTwo(y) && radd(x.v, y.v).length === 1 && rsub(x.v, y.v).length === 1 && spread(e) ? planOf(p) : null;
    trial(f ? f.put(parts(x, y)) : put(e, { x, y }));
    return { x, y, s, e, p, f };
  },
  text: (p) => {
    const [x, y, e] = [p.x.s, p.y.s, p.s].map(plain),
      t = `x＝${x}、y＝${y} のとき、${e} の値`;
    return t.length <= 44 ? t : `${e} の値（x＝${x}、y＝${y}）`;
  },
  ask: (p) => ({ text: `$x=${p.x.s}$、$y=${p.y.s}$ のとき、次の式の値を求める。`, lines: [ctr(p.s)] }),
  start: (p) => (p.f ? 'x＋y などを先に出せる形にして、値を求める' : 'x と y に数を入れて、式の値を求める'),
  solve(p) {
    const b = steps();
    const base = pairFig(p.x, p.y, '');
    b.start([calc0(`x=${p.x.s}`), calc0(`y=${p.y.s}`), calc0(p.s)], {
      label: '問題の式',
      desc: p.f ? '$x$ と $y$ は、符号だけがちがう。たしたり、かけたりすると、√がへりそう' : '$x$ と $y$ の所に、それぞれの数を入れる',
      goal: this.start(p),
      ...(base ? { fig: base } : {}),
    });
    const at = numOf(p.p, { x: p.x.x, y: p.y.x });
    const fin = (r: RootCalc, v: Rad): ReturnType<typeof b.done> => {
      sure(rnum(v), at, this.text(p));
      return b.done({
        answer: `$${r.answer}$`,
        check: `小数で確かめると、$x$ は約 ${near(p.x.x, 3)}、$y$ は約 ${near(p.y.x, 3)}。はじめの式に入れると約 ${near(at)} で、答えの $${r.answer}$${v.some((t) => t.n > 1) ? `（約 ${near(rnum(v))}）` : ' '}と同じ！`,
        doneGoal: '式の値が求められた！',
      });
    };
    if (!p.f) {
      const src = put(p.e, { x: p.x, y: p.y });
      /* はじめの行に図が無いなら、途中から出さない */
      const draw = !!base && canDraw(src);
      substitute(b, [['x', p.x], ['y', p.y]], p.s, src, {
        fig: base,
        note: isTwo(p.x) || isTwo(p.y) ? '2つの項がある数は、かっこに入れてから入れる' : `$x$ と $y$ の所に、それぞれの数を入れる`,
        ng: [[`$${put(p.e, { x: p.y, y: p.x })}$`, '$x$ と $y$ の数が、入れかわっているよ'], [`$${src.replace(/[()]/g, '')}$`, 'かっこをつけないと、かけ算が一部の項だけになってしまうよ'], [`$${misSign(src)}$`, '符号は、そのままにして入れるよ']],
        why: why('かっこは、いるの？', '**数をまるごと、1つのまとまりとして入れる**ため。かけ算や2乗の相手になるときは、かならずつける。', [{ lines: calc0(src), note: `$x$ のかわりに $${wrap(p.x)}$、$y$ のかわりに $${wrap(p.y)}$` }]),
      });
      const r = new RootCalc(b, src, { quiz: true, line: (m) => calc(m), ...(draw ? { fig: true } : {}) });
      r.line(true);
      if (draw) r.fig();
      return fin(r, r.run());
    }
    const f = p.f;
    b.add(calc0(f.s), {
      label: f.factor ? '因数分解する' : '(x＋y)² を使って表す',
      goal: f.factor ? '式を、かけ算の形に変える' : 'x＋y と xy だけの式に変える',
      desc: f.rule,
      why: f.factor
        ? whyFactor2(put(p.e, { x: p.x, y: p.y }), f)
        : why('どうして、$xy$ をひくの？', '$(x+y)^2$ を展開すると、$x^2$ と $y^2$ のほかに **$2xy$ が出てくる**。'.replace('**$2xy$ が出てくる**', '$2xy$ も出てくる'), [{ lines: [calc0('(x+y)^2'), calc('x^2+2xy+y^2')], note: `余分な $xy$ の分を、ひいて合わせる` }], '$x^2+y^2$ と $(x+y)^2$ は、同じではないよ。'),
      quiz: f.factor
        ? choose(`$${p.s}$ を、かけ算の形にすると？`, `$${f.s}$`, [
            f.s === '(x+y)(x-y)' ? ['$(x-y)^2$', '展開すると、$xy$ の項が出てきてしまうよ'] : f.s.endsWith('^2') ? [`$${f.s.includes('+') ? f.s.replace('+', '-') : f.s.replace('-', '+')}$`, '展開すると、$xy$ の項の符号が、反対になってしまうよ'] : [`$${f.s.replace(/([+-])y\)$/, (_, c: string) => `${c === '+' ? '-' : '+'}y)`)}$`, '展開して、符号をたしかめよう'],
            f.s.endsWith('^2') ? ['$(x+y)(x-y)$', '展開すると、$xy$ の項が消えてしまうよ'] : f.s.includes('xy(') ? ['$x(xy+y)$', '$y$ も、かっこの外へ出せるよ'] : null,
            f.s === '(x+y)(x-y)' ? ['$(x+y)^2$', '展開すると、$y^2$ の符号が $+$ になってしまうよ'] : null,
            /^x\(x[+-]y\)$/.test(f.s) ? [`$${f.s.replace('y)', 'xy)')}$`, 'くくり出した $x$ は、うしろの項からもとるよ'] : null,
          ])
        : choose(`$${p.s}$ と等しい式は？`, `$${f.s}$`, [['$(x+y)^2$', '展開すると、$2xy$ が余分に出てくるよ'], [`$${f.s.replace(/\)\^2-/, ')^2+')}$`, '余分な分は、たすのではなく、ひくよ'], ['$(x+y)(x-y)$', 'それは $x^2-y^2$ のときの形だよ']]),
    });
    for (const u of f.use) {
      if (u === 'P') {
        const src = `${wrap(p.x)}${isTwo(p.x) && isTwo(p.y) ? '' : '×'}${wrap(p.y)}`;
        /* = でそろえると、右がわが長くて字が小さくなるので、左から書く */
        const c = new RootCalc(b, src, { line: (m) => calc0(`xy=${m}`), fold: true });
        b.group({ label: 'xy を計算する', goal: '式の中で使う、xy の値を出す', desc: `$xy=${rMx(rmulx(p.x.v, p.y.v))}$` });
        b.step(c.line(true), { label: 'xy の式を作る', desc: '$x$ と $y$ を、かっこに入れてかける', fresh: true, ...(base ? { fig: base } : {}) });
        c.run();
        b.ask(choose('$xy$ の値は、どれ？', `$${c.answer}$`, [[`$${rMx(radd(sq1(p.x.v), sq1(p.y.v)))}$`, '$(a+b)(a-b)$ のうしろは、ひき算だよ'], [`$${rMx(radd(p.x.v, p.y.v))}$`, 'それは、$x+y$ の値だよ']], undefined, sameRoot));
        continue;
      }
      const plus = u === 'S';
      const w = plus ? radd(p.x.v, p.y.v) : rsub(p.x.v, p.y.v);
      const name = plus ? 'x+y' : 'x-y';
      const o = plus ? rsub(p.x.v, p.y.v) : radd(p.x.v, p.y.v);
      b.group({
        label: plus ? 'x＋y を計算する' : 'x−y を計算する',
        goal: `式の中で使う、${plus ? 'x＋y' : 'x−y'} の値を出す`,
        desc: `$${name}=${rMx(w)}$`,
        quiz: choose(`$${name}$ の値は、どれ？`, `$${rMx(w)}$`, [[`$${rMx(o)}$`, `それは、$${plus ? 'x-y' : 'x+y'}$ の値だよ`], w.length ? [`$${rMx(w.map((t) => ({ c: t.c, n: t.n * 2 })))}$`, '√の中の数は、たさないよ'] : null, [`$0$`, `ぜんぶの項が消えるわけでは、ないよ`]], undefined, sameRoot),
      });
      b.step(calc0(`${name}=(${p.x.s})${plus ? '+' : '-'}(${p.y.s})`), { label: `${plus ? 'x＋y' : 'x−y'} の式を作る`, desc: `$x$ と $y$ を、かっこに入れて${plus ? 'たす' : 'ひく'}`, fresh: true });
      const g = pairFig(p.x, p.y, plus ? 'S' : 'D');
      b.step(calc0(`${name}=${rMx(w)}`), {
        label: `${plus ? 'x＋y' : 'x−y'} を計算する`,
        desc: plus ? '符号がちがう項どうしが、たすと消える' : 'ひく式は、符号が変わる。同じ項どうしが消える',
        ...(g ? { fig: g } : {}),
        why: plus
          ? why('どうして、片方の√だけが残るの？', '$x$ と $y$ は、**符号が1か所だけちがう**。そこをたすと、ちょうど $0$ になる。', [{ lines: [calc0(open(p.x, p.y, 1)), calc(rMx(w))], note: g ? '図でも、$x$ のうしろの帯が、$y$ の切りとられた所をうめている' : '同じ大きさで、符号が反対の項が消える' }])
          : why('ひき算のかっこは、どうはずすの？', 'かっこの前が $-$ のときは、**中の符号をぜんぶ変えて**はずす。', [{ lines: [calc0(open(p.x, p.y, -1)), calc(rMx(w))], note: '同じ項が消えて、うしろの項が2つ残る' }], 'うしろの項の符号を変えわすれると、答えが $0$ や、ちがう数になってしまうよ。'),
      });
    }
    const g = parts(p.x, p.y);
    const src = f.put(g);
    const r = new RootCalc(b, src, { quiz: true, line: (m) => calc(m), ...(canDraw(src) && base ? { fig: true } : {}) });
    const rf = canDraw(src) && base ? r.fig() : null;
    /* 2乗する数（2√6 など）。なぜ？の例に、その問題の数を使う */
    const one = /^\((\d*)√\{(\d+)\}\)\^2/.exec(src),
      sqOf = { s: one ? `${one[1]}√{${one[2]}}` : '2√{3}', c: Number(one?.[1] || (one ? 1 : 2)), n: Number(one?.[2] ?? 3) };
    b.add([calc0(f.s), r.line(true)], {
      label: '値を入れる',
      goal: '先に出した値を、式に入れる',
      desc: `${f.use.map((u) => `$${{ S: 'x+y', D: 'x-y', P: 'xy' }[u]}=${rMx({ S: radd(p.x.v, p.y.v), D: rsub(p.x.v, p.y.v), P: rmulx(p.x.v, p.y.v) }[u])}$`).join('、')} を入れる`,
      fresh: true,
      ...(rf ? { fig: rf } : {}),
      ...(/^\(.*\)\^2/.test(src)
        ? {
            why: why('かっこをつけるのは、どうして？', '$x+y$ や $x-y$ は、**1つのまとまり**。2乗するときは、まるごと2乗する。', [
              { lines: [calc0(`(${sqOf.s})^2`), calc(`${sqOf.c}^2×(√{${sqOf.n}})^2`), calc(`${sqOf.c * sqOf.c}×${sqOf.n}=${sqOf.c * sqOf.c * sqOf.n}`)], note: `外の数の $${sqOf.c}$ も、2乗する` },
            ], `かっこがないと、√の中の数だけの2乗に見えてしまうよ。`),
          }
        : {}),
    });
    return fin(r, r.run());
  },
};
const rmulx = (a: Rad, b: Rad): Rad => new RootCalc(steps(), `(${rMx(a)})(${rMx(b)})`, {}).value;
const sq1 = (a: Rad): Rad => a.map((t) => ({ c: { n: t.c.n * t.c.n * t.n, d: t.c.d * t.c.d }, n: 1 }));
/** x±y の、かっこをはずした形 */
const open = (x: Num, y: Num, s: 1 | -1): string => `${x.s}${y.v.map((_, i) => ptOf(y, i, s)).join('')}`;
/** y の i 番めの項を、打った順番のまま、符号をつけて書く */
function ptOf(y: Num, i: number, s: 1 | -1): string {
  const parts = y.s.match(/[+-]?[^+-]+/g) ?? [y.s];
  const p = parts[i] ?? '';
  const neg = p.startsWith('-');
  return ((neg ? -1 : 1) * s < 0 ? '-' : '+') + p.replace(/^[+-]/, '');
}
/** x＋y・x−y・xy の値の記法。かけ算の相手になるので、2つの項や負の数は、かっこに入れる */
function parts(x: Num, y: Num): { S: string; D: string; P: string; x: string } {
  const w = (v: Rad): string => {
    const s = v.length ? rMx(v) : '0';
    return v.length > 1 || s.startsWith('-') ? `(${s})` : s;
  };
  return { S: w(radd(x.v, y.v)), D: w(rsub(x.v, y.v)), P: w(rmulx(x.v, y.v)), x: wrap(x) };
}
const whyFactor2 = (direct: string, f: Plan): Why =>
  why(
    'そのまま数を入れたら、だめなの？',
    'だめではない。でも、**たした値・ひいた値・かけた値は、√がへって短くなる**。それを使う形にすると、計算がらく。',
    [
      ...(lineMinWidth(calc0(direct)) < 22 ? [{ lines: calc0(direct), note: 'そのまま入れた式。2乗の展開を、何回もすることになる' }] : [{ text: 'そのまま入れると、とても長い式になる。' }]),
      { lines: calc0(f.s), note: `$${f.use.map((u) => ({ S: 'x+y', D: 'x-y', P: 'xy' })[u]).join('$ と $')}$ が分かれば、計算できる形` },
    ],
  );
