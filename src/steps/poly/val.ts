/* 式の値（val2・valab）：簡単にしてから、代入する。条件の比（ratio・equal）：k を使って表してから、代入する。画面には依存しない。 */
import { Q, Q0, Q1, qabs, qadd, qdiv, qeq, qmul, type Rat } from '../../core/rational.ts';
import { UserError, type EdNode } from '../../core/step.ts';
import type { Scene } from '../../figure/scene.ts';
import type { Term } from '../../kit/algebra.ts';
import { Arith } from '../../kit/arith.ts';
import { choose, steps, why, type Builder, tsu } from '../../kit/build.ts';
import { passing } from '../../kit/fracexp.ts';
import { calc, calc0, ctr, eq, lineMinWidth } from '../../kit/line.ts';
import { monoCalc, monoMx, monoPic, readMono, sameValue, type MonoEx, type MonoRes } from '../../kit/monocalc.ts';
import type { KitSolution, Why } from '../../kit/theme.ts';
import { nodesOf, nodesStr, rInt, rNum, type Vals } from '../../kit/vals.ts';
import { eMx, evalQ, parseE, varsOf, type E } from '../../math/ast.ts';
import { coefMx, nMx, pMx } from '../../math/num.ts';
import { monoDeg, monoKey, monoMx as litMx, pMxs, pdeg, pval, toPoly, type Mono, type Poly } from '../../math/poly.ts';
import { Calc, chu2, ndsMx, nodes } from './calc.ts';
import { plugFig, ratioFig } from './cards.ts';
import { readExpr } from './solve.ts';
import { withStage } from './tiles.ts';
import { AZ, valOf, whyParen, whySimple } from './whys.ts';

const err = (m: string): UserError => new UserError(m);
const M = (s: string): string => `$${s}$`;

/* ---- 式の値 ---- */

export interface PVal {
  /** 文字と、入れる数 */
  env: Record<string, Rat>;
  names: [string, string];
  e: E;
  src: string;
  mono: MonoEx | null;
}
/** × ÷ だけの式か */
const isMono = (e: E): boolean => (e.k === '(' ? isMono(e.e) : e.k === '+' ? e.a.length === 1 && isMono(e.a[0].e) : (e.k === '*' && e.a.every((t) => single(t.e))) || (e.k === '^' && single(e.b)));
const single = (e: E): boolean => (e.k === '(' ? single(e.e) : e.k === '+' ? e.a.length === 1 && single(e.a[0].e) : e.k === '*' ? e.a.every((t) => single(t.e)) : e.k === '^' ? single(e.b) : e.k === '/' ? single(e.n) && single(e.d) : e.k !== 'q');
export function readVal(v: Vals, names: [string, string]): PVal {
  const x = rNum(v.f[0], `${names[0]} の値`, { min: -99, max: 99 }),
    y = rNum(v.f[1], `${names[1]} の値`, { min: -99, max: 99 });
  const e = readExpr(v, 2, '式');
  const vs = varsOf(e);
  if (!vs.length) throw err(`式に、文字がありません。${names[0]} や ${names[1]} のある式を入れてください`);
  if (vs.some((q) => !names.includes(q))) throw err(`式の文字は、${names[0]} と ${names[1]} だけにしてください`);
  const ops = (q: E): boolean => q.k === '*' && q.a.some((t) => t.o === '*' || t.o === '/');
  const inner = e.k === '+' && e.a.length === 1 ? e.a[0].e : e;
  const mono = /* −x^2 や 3xy は、もう1つの項。そのまま代入するので、ここには入れない */
    isMono(e) && (ops(inner) || (inner.k === '^' && inner.b.k === '(')) ? readMono(e) : null;
  const env = { [names[0]]: x, [names[1]]: y };
  if (!mono) nodes(e);
  let val: Rat;
  try {
    val = evalQ(e, env);
  } catch {
    throw err('この数を入れると、0 でわることになってしまいます。ちがう数にしてください');
  }
  if (Math.abs(val.n) > 99999 || val.d > 999) throw err('式の値が大きくなりすぎます。もう少し小さい数にしてください');
  return { env, names, e, src: nodesStr(v.f[2]), mono };
}
/** 文字に数を入れた式。かけ算の × を書き、負の数・分数の累乗にはかっこをつける */
export function plug(s: string, env: Record<string, Rat>, paren: boolean = true): string {
  let out = '';
  for (let i = 0; i < s.length; i++) {
    const ch = s[i],
      x = /[a-z]/.test(ch) ? env[ch] : undefined;
    if (!x) {
      out += ch;
      continue;
    }
    const pow = s[i + 1] === '^';
    /* 式のいちばん前に来る負の数は、2乗でなければ、かっこが無くてもよい（-3+1） */
    const w = paren && ((x.n < 0 && (pow || !/^$|\[$/.test(out))) || (x.d !== 1 && pow)) ? `(${nMx(x)})` : nMx(x);
    out += (/[0-9\])}]$/.test(out) ? '×' : '') + w;
  }
  return out;
}
const envText = (p: PVal): string => p.names.filter((v) => varsOf(p.e).includes(v)).map((v) => `$${v}=${nMx(p.env[v])}$`).join('、');

/** (−1)⁷ を、かけ算で7回ならべた行は、画面の幅に入らないことがある。
 * そのときは、ならべる手をはぶいて、すぐに計算した行へ進む（何回かけるかは、次の手の説明に書いてある） */
export function fitRows(sol: KitSolution): KitSolution {
  const drop = (i: number): boolean => sol.S[i].lines.some((l) => lineMinWidth(l) > 23.5) && sol.S[i + 1]?.g === sol.S[i].g;
  sol.S.forEach((s, i) => {
    if (drop(i) && s.why && !sol.S[i + 1].why) sol.S[i + 1].why = s.why;
  });
  sol.S = sol.S.filter((_, i) => !drop(i));
  return sol;
}
export function solveVal(p: PVal): KitSolution {
  const vars = varsOf(p.e).sort();
  const used = Object.fromEntries(vars.map((v) => [v, p.env[v]]));
  const go = (res: { mx: string; ts: Term[] }, b: Builder, fig: ((k: 0 | 1 | 2) => Scene | null) | null, simplified: boolean): Rat => {
    /* 文字が消えたとき */
    const m = res.mx;
    if (!/[a-z]/.test(m)) {
      b.add(ctr(m), {
        label: '文字が消えた',
        goal: '代入する文字が残っているか、たしかめる',
        desc: '簡単にすると、文字が無くなった。代入しなくても、これが式の値',
        why: why('代入しなくていいの？', '同類項が 0 になったり、約分したりして、文字が全部消えた。**どんな数を入れても**、値は同じ。', [{ text: `$${vars[0]}$ が 1 でも 100 でも、この式の値は、いつも $${m}$ だよ。` }]),
        quiz: choose('この式の値は、どうなる？', `いつも $${m}$`, [['代入する数によって変わる', '文字が残っているかな？'], ['決まらない', '簡単にした式を、よく見よう']]),
      });
      return valOf(m, {});
    }
    const s = plug(m, used),
      neg = s.includes('(') ? vars.find((v) => used[v].n < 0 && m.includes(v)) : undefined;
    const naked = plug(m, used, false),
      swap = vars.length === 2 ? plug(m, { [vars[0]]: used[vars[1]], [vars[1]]: used[vars[0]] }) : null;
    const glued = m.replace(/[a-z]/g, (c) => (used[c] ? nMx(used[c]) : c));
    const turned = plug(m, Object.fromEntries(vars.map((v) => [v, Q(-used[v].n, used[v].d)])));
    /* -2xy の x と y を入れかえても値は同じ。値が同じ式は、「まちがい」に入れない */
    const differs = (w: string): boolean => {
      try {
        return !sameValue(w, s);
      } catch {
        return false;
      }
    };
    const figs = (k: 0 | 1 | 2): Scene | null => fig?.(k) ?? null;
    const f1 = figs(1),
      f0 = figs(0),
      last = b.figure;
    b.add(calc(colored(m, used, vars)), {
      label: '代入する',
      goal: simplified ? '簡単にした式に、数を入れる' : '文字のところに、数を入れる',
      desc: `$${m}$ に、${vars.filter((v) => m.includes(v)).map((v) => `$${v}=${nMx(used[v])}$`).join('、')} を入れる${neg && s.includes('(') ? '。負の数にはかっこをつける' : ''}`,
      merge: {},
      /* −2＋9×5 のように、かっこの要らない式では、かっこの話をしない */
      why: neg && s.includes('(') ? whyParen(neg, used[neg], s) : whySimple(p.src, m),
      quiz: choose('代入した式は、どれ？', M(s), [
        naked !== s && [M(naked), '負の数を入れるときは、かっこをつけよう'],
        differs(glued) && !/[-+]{2}/.test(glued) && [M(glued), '数と文字のあいだには、かくれた × があるよ'],
        !!swap && differs(swap) && [M(swap), `${vars.map((v) => `$${v}$`).join(' と ')} の数が、入れかわっているよ`],
        differs(s.replace('×', '+')) && [M(s.replace('×', '+')), 'かくれているのは、× だよ'],
        differs(turned) && [M(turned), '入れる数の符号を、たしかめよう'],
      ]),
      ...(f1 && last ? { fig: f1, tween: f0 ? passing(last, [[f0, 0.4], [f0, 0.15], [f1, 0.45]]) : passing(last, [[f1, 1]]), ms: 2200 } : {}),
    });
    if (m.includes('/')) return fraction(b, m, used);
    /* 項が1つの数だけになったとき（x に 3 を入れるだけ、など）は、もう計算する所が無い */
    const only = parseE(nodesOf(s), { what: '式' });
    if (only.k === 'n' || (only.k === '(' && /^\(-?[0-9]+\)$/.test(s))) return valOf(m, used);
    const a = new Arith(b, parseE(nodesOf(s), { what: '式' }), { quiz: true, pre: 'v', line: (x) => calc(x) });
    return a.run();
  };
  const finish = (b: Builder, r: Rat, m: string, under: Scene | null = null): KitSolution => {
    const v = evalQ(p.e, p.env);
    if (!qeq(v, r)) throw new Error(`式の値が合わない ${nMx(v)} ${nMx(r)}`);
    const sol = b.done({
      answer: M(nMx(r)),
      check: m === p.src ? `もう一度、${envText(p)} を入れて計算してみよう。$${nMx(v)}$ になる` : `簡単にする前の式 $${p.src}$ に、${envText(p)} をそのまま入れても、$${nMx(v)}$ になる。同じ！`,
      doneGoal: '式の値が求められた！',
    });
    /* 計算の共通の部品（arith）の注意「2² は 2×2 ではない」は、2² のときだけは成り立たないので、はずす */
    for (const x of sol.S) if (x.why?.warn?.includes('$2^{2}$ は $2×2$ ではない')) x.why = { ...x.why, warn: '指数の 2 は「2回かける」という意味。「2 をかける」ではないよ。' };
    /* 代入したあとの計算では、カードの下に、項ごとの積を書いた図を見せる */
    const at = sol.S.findIndex((x) => x.label === '代入する'),
      from = sol.S[at]?.fig;
    if (under && from)
      sol.S.slice(at + 1).forEach((x, i) => {
        x.fig = under;
        if (!i) {
          x.tween = passing(from, [[under, 1]]);
          x.ms = 1200;
        }
      });
    return sol;
  };
  const head = `${envText(p)} を入れる問題`;
  const env1 = Object.fromEntries(vars.map((v) => [v, nMx(used[v])]));

  if (p.mono) {
    const ex = readMono(p.e),
      pic = monoPic(ex),
      b = steps();
    b.start(calc0(monoMx(ex)), { label: '問題の式', desc: `${head}。いきなり入れずに、まず**式を簡単にする**`, goal: '代入する前に、式を簡単にする', why: whySimple(p.src, null), ...(pic ? { fig: pic.first } : {}) });
    const r: MonoRes = monoCalc(b, ex, { line: calc, pic });
    const ts: Term[] = [{ k: 't', id: 'v', c: r.c, m: r.up }];
    const fig = pic ? (k: 0 | 1 | 2): Scene | null => (k === 1 ? pic.value(r, env1) : null) : null;
    const v = go({ mx: r.mx, ts }, b, fig, true);
    return finish(b, v, r.mx);
  }
  return chu2(
    withStage(vars, (st) => {
      const b = steps(),
        root = nodes(p.e),
        c = new Calc(b, root, { stage: st, vars, bars: !st });
      const plainAll = root.every((n) => n.k === 't' && n.raw === undefined) && new Set(root.map((n) => (n.k === 't' ? monoKey(n.m) : ''))).size === root.length;
      /* xy² のように、タイルにできない項は、数と文字のカードで見せる */
      const own = c.startFig(),
        cards = plainAll && !own.fig ? plugFig(root as Term[], vars, null, null) : null;
      const first = cards ? { fig: cards } : own;
      b.start(calc0(c.mx()), {
        label: '問題の式',
        desc: plainAll ? `${head}。もう簡単な形なので、そのまま代入できる` : `${head}。いきなり入れずに、まず**式を簡単にする**`,
        goal: plainAll ? '文字に数を入れて、計算する' : '代入する前に、式を簡単にする',
        ...(plainAll ? {} : { why: whySimple(p.src, null) }),
        ...first,
      });
      const r = plainAll ? { mx: ndsMx(root, null), ts: root as Term[] } : c.run();
      const has = !!b.figure;
      const prods = products(r.ts, used);
      const fig = has && !r.mx.includes('/') ? (k: 0 | 1 | 2): Scene | null => plugFig(r.ts, vars, k ? env1 : null, k === 2 ? prods : null) : null;
      const v = go(r, b, fig, !plainAll);
      return finish(b, v, r.mx, r.ts.length > 1 ? (fig?.(2) ?? null) : null);
    }),
  );
}
const products = (ts: readonly Term[], env: Record<string, Rat>): string[] => ts.map((t) => nMx(Object.keys(t.m).reduce((s, v) => Array.from({ length: t.m[v] }).reduce<Rat>((q) => qmul(q, env[v] ?? Q1), s), t.c)));
/** 代入した数に色をつけた式 */
function colored(m: string, env: Record<string, Rat>, vars: readonly string[]): string {
  const pen = ['a', 'c', 'd'];
  let out = '',
    bare = '';
  for (let i = 0; i < m.length; i++) {
    const ch = m[i],
      x = /[a-z]/.test(ch) ? env[ch] : undefined;
    if (!x) {
      out += ch;
      bare += ch;
      continue;
    }
    const w = (x.n < 0 && (m[i + 1] === '^' || !/^$|\[$/.test(bare))) || (x.d !== 1 && m[i + 1] === '^') ? `(${nMx(x)})` : nMx(x),
      t = /[0-9\])}]$/.test(bare) ? '×' : '';
    /* 指数は、色の中に入れる（外に置くと、かっこが二重になる） */
    const up = /^\^(\{\d+\}|\d)/.exec(m.slice(i + 1))?.[0] ?? '';
    out += `${t}#${pen[vars.indexOf(ch)] ?? 'k'}{${w}${up}}`;
    bare += t + w + up;
    i += up.length;
  }
  return out;
}
/** [2x−y/6] の形に代入したあとの計算。分子と分母を、べつべつに計算してから約分する */
function fraction(b: Builder, m: string, env: Record<string, Rat>): Rat {
  const e = parseE(nodesOf(m), { what: '', vars: AZ });
  const neg = e.k === '+' && e.a.length === 1 && e.a[0].s < 0;
  const f = e.k === '+' && e.a.length === 1 ? e.a[0].e : e;
  const v = evalQ(e, env);
  if (f.k !== '/') {
    /* [3/2]x のように、分数の係数がついた形 */
    return new Arith(b, parseE(nodesOf(plug(m, env)), { what: '式' }), { quiz: true, pre: 'v', line: (x) => calc(x) }).run();
  }
  const n = evalQ(f.n, env),
    d = evalQ(f.d, env),
    s = neg ? '-' : '';
  const parts = toPoly(f.n).length > 1 ? toPolyTerms(f.n, env) : '';
  const minus = (n.n < 0) !== neg && n.n !== 0;
  const raw = `${minus ? '-' : ''}[${nMx(qabs(n))}/${nMx(d)}]`;
  /* （はじめの項＋つぎの数）を先に計算してしまう、よくあるまちがい */
  const two = toPoly(f.n);
  let hasty: Rat | null = null;
  if (two.length === 2 && monoDeg(two[1].m) === 1 && !qeq(qabs(two[1].c), Q1)) hasty = qmul(qadd(pval([two[0]], env), two[1].c), env[Object.keys(two[1].m)[0]]);
  b.group({ label: '分子と分母を計算する', goal: '分数の線の上と下を、べつべつに計算する', desc: `分子は $${nMx(n)}$、分母は $${nMx(d)}$` });
  b.ask(choose('分子を計算すると、どれ？', M(nMx(n)), [[M(nMx(Q(-n.n, n.d))), '符号を、もう一度たしかめよう'], [M(nMx(qadd(n, Q(2)))), '代入した数で、もう一度計算しよう'], hasty && [M(nMx(hasty)), 'かけ算を、先に計算しよう']]));
  const w: Why = why('なぜ、上と下をべつべつに計算するの？', '分数の線は「分子ぜんぶ ÷ 分母ぜんぶ」という意味。だから、上と下を**それぞれ1つの数**にしてから、わる。', [{ lines: [calc0('[2+6/4]'), calc('[8/4]'), calc('2')] }], '分子の片方だけを、分母と約分しないように。');
  if (parts) b.step(calc(`${s}[${parts}/${nMx(d)}]`), { label: 'かけ算をする', desc: '分子のかけ算を、先に計算する', why: w });
  b.step(calc(raw), { label: '分子を1つの数に', desc: `分子は $${nMx(n)}$、分母は $${nMx(d)}$${n.n < 0 ? '。負の符号は、分数の前に出す' : ''}`, ...(parts ? {} : { why: w }) });
  if (nMx(v) !== raw) b.add(calc(nMx(v)), { label: '約分する', goal: 'いちばん簡単な数にする', desc: `$${raw}=${nMx(v)}$`, why: why('これは、約分できる？', '分子と分母を、同じ数でわれるときは、約分してから答える。', [{ lines: calc0(`${raw}=${nMx(v)}`) }]) });
  return v;
}
function toPolyTerms(e: E, env: Record<string, Rat>): string {
  if (e.k !== '+') return '';
  return e.a
    .map((t, i) => {
      const x = evalQ(t.e, env),
        y = t.s < 0 ? Q(-x.n, x.d) : x;
      return `${y.n < 0 ? '' : i ? '+' : ''}${nMx(y)}`;
    })
    .join('');
}

/* ---- 条件が比のとき ---- */

export interface PRatio {
  k: 'ratio' | 'equal';
  names: string[];
  n: number[];
  e: E;
  src: string;
  num: Poly;
  den: Poly;
}
function splitColon(a: readonly EdNode[]): EdNode[][] {
  const out: EdNode[][] = [[]];
  for (const n of a) {
    if (n.t === 'c' && n.v === ':') out.push([]);
    else out[out.length - 1].push(n);
  }
  return out;
}
export function readRatio(v: Vals): PRatio {
  const p = splitColon(v.f[0]);
  if (p.length < 2 || p.length > 3 || p.some((x) => !x.length)) throw err('比は、2:3 か 2:3:5 のように入れてください');
  return build(v, 'ratio', p.map((x) => rInt(x, '比の数', { min: 1, max: 60 })), 1);
}
export function readEqual(v: Vals): PRatio {
  return build(v, 'equal', [rInt(v.f[0], 'a の分母', { min: 1, max: 60 }), rInt(v.f[1], 'b の分母', { min: 1, max: 60 })], 2);
}
/** 式のどこかで、文字のある式でわっているか */
const varIn = (e: E): boolean => (e.k === '/' ? varsOf(e.d).length > 0 : e.k === '+' ? e.a.some((t) => varIn(t.e)) : e.k === '*' ? e.a.some((t) => varIn(t.e) || (t.o === '/' && varsOf(t.e).length > 0)) : e.k === '(' && varIn(e.e));
/** 多項式にする。項の順番は、打ったとおり（c−a を −a+c にしない。前の式と見くらべやすいように） */
function typedOrder(e: E): Poly {
  const p = toPoly(e),
    ks: string[] = [];
  const walk = (x: E): void => {
    if (x.k === '(') return walk(x.e);
    if (x.k === '+') return x.a.forEach((t) => walk(t.e));
    for (const t of toPoly(x)) ks.push(monoKey(t.m));
  };
  walk(e);
  const at = (t: Poly[number]): number => (ks.includes(monoKey(t.m)) ? ks.indexOf(monoKey(t.m)) : 99);
  return [...p].sort((x, y) => at(x) - at(y));
}
function build(v: Vals, k: 'ratio' | 'equal', n: number[], at: number): PRatio {
  const names = ['a', 'b', 'c'].slice(0, n.length),
    e = readExpr(v, at, '式', 16);
  const vs = varsOf(e);
  if (!vs.length) throw err('式に、文字がありません。a や b のある式を入れてください');
  if (vs.some((x) => !names.includes(x))) throw err(`式の文字は、${names.join('、')} だけにしてください`);
  /* 分子と分母に分ける */
  let num: E = e,
    den: E | null = null;
  const strip = (x: E): E => (x.k === '(' ? strip(x.e) : x);
  const top = strip(e);
  if (top.k === '/') {
    num = top.n;
    den = top.d;
  } else if (top.k === '*' && top.a.length === 2 && top.a[1].o === '/') {
    num = top.a[0].e;
    den = top.a[1].e;
  }
  if (!den && varIn(top)) throw err('分母に文字のある分数が、2つ以上あります。1つの分数にまとめて入れてください');
  const N = typedOrder(num),
    D = den ? typedOrder(den) : toPoly(parseE(nodesOf('1')));
  const env = Object.fromEntries(names.map((x, i) => [x, Q(n[i])]));
  if (!D.length || !pval(D, env).n) throw err('この比だと、分母が 0 になってしまいます。式か比を見直してください');
  return { k, names, n, e, src: eMx(e), num: N, den: D };
}
export const condMx = (p: PRatio): string => (p.k === 'ratio' ? `${p.names.join(':')}=${p.n.join(':')}` : p.names.map((x, i) => (p.n[i] === 1 ? x : `[${x}/${p.n[i]}]`)).join('='));
/** k の項をならべる（まとめない）。d は k の次数 */
const pMxsRaw = (a: readonly { c: Rat; d: number }[]): string =>
  a.map((t, i) => coefMx(t.c, t.d ? litMx({ k: t.d }) : '', i === 0)).join('') || '0';
/** 多項式に a = 2k などを入れて、k の次数ごとにまとめる */
function inK(a: Poly, env: Record<string, Rat>): Poly {
  const by = new Map<number, Rat>();
  for (const t of a) {
    const d = monoDeg(t.m);
    by.set(d, qadd(by.get(d) ?? Q0, pval([t], env)));
  }
  return [...by.entries()]
    .sort((x, y) => y[0] - x[0])
    .filter(([, c]) => c.n !== 0)
    .map(([d, c]) => ({ c, m: (d ? { k: d } : {}) as Mono }));
}
export function solveRatio(p: PRatio): KitSolution {
  const b = steps(),
    env = Object.fromEntries(p.names.map((x, i) => [x, Q(p.n[i])])),
    frac = !(p.den.length === 1 && !monoDeg(p.den[0].m) && qeq(p.den[0].c, Q1));
  const kOf = (i: number): string => `${p.n[i] === 1 ? '' : p.n[i]}k`;
  const N = inK(p.num, env),
    D = inK(p.den, env);
  const lin = [p.num, p.den].every((a) => pdeg(a) <= 1);
  const partOk = !!ratioFig(p.names, p.n, { k: false }) && lin && N.length === 1 && N[0].c.d === 1 && N[0].c.n > 0 && (!frac || (D.length === 1 && monoDeg(D[0].m) === 1 && D[0].c.d === 1 && D[0].c.n > 0));
  const rows = partOk ? [{ name: pMxs(p.num), n: N[0].c.n }, ...(frac ? [{ name: pMxs(p.den), n: D[0].c.n }] : [])] : undefined;
  const parts = rows ? ratioFig(p.names, p.n, { k: true, parts: rows }) : null;
  const wait = parts ? { parts: rows, ask: true } : {};
  const base = ratioFig(p.names, p.n, { k: false, ...wait });
  const kfig = base ? ratioFig(p.names, p.n, { k: true, ...wait }) : null;
  const move = (f: Scene | null): object => (f && b.figure ? { fig: f, tween: passing(b.figure, [[f, 1]]), ms: 1400 } : {});
  const cond = condMx(p);
  b.start([ctr(cond), ctr(p.src)], {
    label: '問題の条件と式',
    desc: p.k === 'ratio' ? '分かっているのは、**比だけ**。$a$ や $b$ の数そのものは、決まっていない' : '分かっているのは、2つの分数が**等しい**ことだけ。$a$、$b$ の数は決まっていない',
    goal: '1つの文字 k だけで表す',
    ...(base ? { fig: base } : {}),
  });
  const list = p.names.map((x, i) => `${x}=${kOf(i)}`);
  const ok = list.map(M).join('、');
  const nums = p.names.map((x, i) => M(`${x}=${p.n[i]}`)).join('、');
  b.group({ label: 'k を使って表す', goal: '比の1つ分を k として、どの文字も k で表す', desc: `$${cond}$ から、${ok} と表せる` });
  b.ask(
    choose(p.k === 'ratio' ? '比の1つ分を k とすると、どう表せる？' : '等しい値を k とすると、a と b は？', ok, [
      [nums, p.k === 'ratio' ? '比は、数そのものではないよ。$4:6$ や $20:30$ も、$2:3$ と同じ比だね' : '分母の数が、そのまま文字の値とは決まらないよ'],
      [p.names.map((x, i) => M(`${x}=${p.n[i]}+k`)).join('、'), p.k === 'ratio' ? '比は「何倍か」の関係。たすのではなく、かけよう' : `$[a/${p.n[0]}]=k$ なら、$a$ は $k$ の ${p.n[0]} 倍だよ`],
      p.k === 'equal' ? [p.names.map((x, i) => M(p.n[i] === 1 ? `${x}=k` : `${x}=[k/${p.n[i]}]`)).join('、'), `$[a/${p.n[0]}]=k$ の両辺に、$${p.n[0]}$ をかけよう`] : [p.names.map((x, i) => M(`${x}=${p.n[p.n.length - 1 - i] === 1 ? '' : p.n[p.n.length - 1 - i]}k`)).join('、'), '比の順番と、文字の順番を合わせよう'],
    ]),
  );
  const why0 = ratioFig(p.names, p.n, { k: true });
  const whyK: Why = p.k === 'ratio'
    ? why('なぜ、k を使うの？', `$${cond}$ は、${p.names.map((x, i) => `$${x}$ が ${tsu(p.n[i])}分`).join('、')}ということ。「1つ分」の大きさは分からないので、$k$ とおく。`, [
        ...(why0 ? [{ fig: why0, note: 'ます1つが k。どのますも同じ大きさ' }] : []),
        { text: `$k=1$ なら ${nums}。$k=10$ なら ${p.names.map((x, i) => M(`${x}=${p.n[i] * 10}`)).join('、')}。どちらも、同じ比だよ。` },
      ], '比の数を、そのまま文字の値だと思わないこと。')
    : why('なぜ、＝ k とおくの？', '2つの分数は、**同じ値**になっている。その値に $k$ と名前をつけると、$a$ も $b$ も $k$ だけで表せる。', [
        { lines: [calc0(`[a/${p.n[0]}]=k`), calc0(`a=${kOf(0)}`)], note: `両辺に $${p.n[0]}$ をかける` },
        ...(why0 ? [{ fig: why0, note: 'ます1つが k。a と b の、ますの数の比が分かる' }] : []),
      ], '$[a/3]=[b/4]$ から、$a=3$、$b=4$ とは決まらない。');
  if (p.k === 'equal') b.step([ctr(`${cond}=k`)], { label: '＝ k とおく', desc: '等しい値に、k と名前をつける', why: whyK, ...move(kfig) });
  b.step(p.names.map((x, i) => eq(x, `#${['a', 'c', 'd'][i]}{${kOf(i)}}`)), { label: 'k で表す', desc: p.k === 'equal' ? `両辺に分母の数をかけて、${ok}` : `1つ分を k とすると、${ok}`, ...(p.k === 'ratio' ? { why: whyK } : {}), merge: {}, ...move(kfig) });
  /* 代入 */
  const put = (a: Poly): string => {
    const s = pMxs(a);
    let out = '';
    for (let i = 0; i < s.length; i++) {
      const at = p.names.indexOf(s[i]);
      if (at < 0) {
        out += s[i];
        continue;
      }
      const w = p.n[at] === 1 ? 'k' : s[i + 1] === '^' ? `(${p.n[at]}k)` : `${p.n[at]}k`;
      out += (/[0-9k)}]$/.test(out) ? '×' : '') + w;
    }
    return out;
  };
  /* 分子が −7k^2 のような1つの負の項なら、符号は分数の前に出す */
  const whole = (x: string, y: string): string => (!frac ? x : /^-[^-+]+$/.test(x) ? `-[${x.slice(1)}/${y}]` : `[${x}/${y}]`);
  /* 代入したあとの、かけ算・累乗だけをすませた形（まだ同類項はまとめない） */
  const mid = (a: Poly): string => pMxsRaw(a.map((t) => ({ c: pval([t], env), d: monoDeg(t.m) })));
  /** かける所を、たしてしまった係数。文字が1つで、係数が 1 でない項だけ */
  const slip = (t: Poly[number]): Rat => {
    const v = pval([t], env);
    return monoDeg(t.m) === 1 && !qeq(qabs(t.c), Q1) && t.c.d === 1 ? Q((v.n < 0 ? -1 : 1) * (Math.abs(t.c.n) + p.n[p.names.indexOf(Object.keys(t.m)[0])])) : v;
  };
  const s1 = whole(put(p.num), put(p.den)),
    s2 = whole(pMxs(N), pMxs(D));
  const raw = (a: Poly): string => pMxs(a).replace(/[abc]/g, (x) => `${p.n[p.names.indexOf(x)]}`);
  b.add(calc0(s1), {
    label: '式に代入する',
    goal: '式の文字を、全部 k で書きかえる',
    desc: `$${p.src}$ の文字を、k の式に書きかえる`,
    fresh: true,
    why: why('代入すると、何がいいの？', '文字が $k$ の1種類だけになる。すると、**同類項**になって、まとめたり約分したりできる。', [{ lines: [calc0(p.src), calc(s1)] }], '数をかけるときは、× を書いて、かけ忘れをふせごう。'),
    quiz: choose('代入すると、どれ？', M(s1), [
      /* 数だけにしてしまう */
      p.num.length > 0 && !/[0-9][0-9]/.test(`${raw(p.num)} ${raw(p.den)}`) && [M(whole(raw(p.num), raw(p.den))), '比の数に、k をつけわすれているよ'],
      /\)\^/.test(s1) ? [M(s1.replace(/\((\d+k)\)\^/g, '$1^')), '数もいっしょに2乗するよ。かっこをつけよう'] : [M(whole(put(p.num).replace(/k/, `k^2`), put(p.den))), 'k は、1つずつ入れよう'],
      frac && [M(whole(put(p.den), put(p.num))), '分子と分母が、入れかわっているよ'],
    ], undefined, sameValue),
    ...move(parts),
  });
  const sm = whole(mid(p.num), mid(p.den));
  if (sm !== s1)
    b.add(calc(sm), {
      label: 'かけ算をする',
      goal: '同類項をまとめる前に、かけ算をすませる',
      desc: [p.num, ...(frac ? [p.den] : [])]
        .flatMap((a) => a.map((t) => [put([{ ...t, c: qabs(t.c) }]), mid([{ ...t, c: qabs(t.c) }])]))
        .filter(([x, y]) => x !== y)
        .slice(0, 3)
        .map(([x, y]) => `$${x}=${y}$`)
        .join('、'),
      why: why('k のついた式は、どうかけるの？', '数は数どうし、$k$ は $k$ どうしをかける。', [{ lines: [calc0('2×3k=6k'), calc0('2k×3k=6k^2'), calc0('(3k)^2=9k^2')] }], '$(3k)^2$ は、3 も2乗する。$3k^2$ ではないよ。'),
      quiz: choose('かけ算をすませると、どれ？', M(sm), [
        /* 2×4k を 6k とする（かけずに、たす） */
        [M(whole(pMxsRaw(p.num.map((t) => ({ c: slip(t), d: monoDeg(t.m) }))), mid(p.den))), '数どうしは、たすのではなく、かけるよ'],
        [M(whole(mid(p.num), pMxsRaw(p.den.map((t) => ({ c: slip(t), d: monoDeg(t.m) }))))), '数どうしは、たすのではなく、かけるよ'],
        [M(whole(pMxsRaw(p.num.map((t) => ({ c: pval([t], env), d: monoDeg(t.m) + 1 }))), mid(p.den))), 'k は、いくつかけてある？'],
      ], undefined, sameValue),
    });
  if (s2 !== sm)
    b.add(calc(s2), {
      label: 'k の項をまとめる',
      goal: frac ? '分子と分母を、それぞれ簡単にする' : 'k の項を1つにまとめる',
      desc: [[p.num, N] as const, ...(frac ? [[p.den, D] as const] : [])]
        .filter(([a, c]) => mid(a) !== pMxs(c))
        .map(([a, c]) => `$${mid(a)}=${pMxs(c)}$`)
        .join('、'),
      why: why('k の項は、まとめていいの？', `$k$ は、どれも**同じ大きさ**の「1つ分」。だから、$k$ が何こ分あるかを数えられる。`, [...(parts ? [{ fig: parts, note: 'ますの数を、そのまま数えればよい' }] : []), { lines: calc0(mid(p.num) !== pMxs(N) ? `${mid(p.num)}=${pMxs(N)}` : `${mid(p.den)}=${pMxs(D)}`) }]),
      quiz: choose('まとめると、どれ？', M(s2), [
        [M(whole(pMxs(N.map((t) => ({ ...t, c: qadd(t.c, Q1) }))), pMxs(D))), 'k が何こ分あるか、数えなおそう'],
        [M(whole(pMxs(N.map((t) => ({ ...t, m: { k: (t.m.k ?? 0) + 1 } }))), pMxs(D))), 'たし算・ひき算では、k の指数は変わらないよ'],
        [M(whole(pMxs(N.map((t) => ({ ...t, c: Q(-t.c.n, t.c.d) }))), pMxs(D))), '符号をたしかめよう'],
      ], undefined, sameValue),
    });
  const zero = N.length === 0;
  const single = N.length === 1 && D.length === 1;
  const same = single && monoDeg(N[0].m) === monoDeg(D[0].m);
  if (zero || same || (single && !monoDeg(N[0].m) && !monoDeg(D[0].m))) {
    const v = zero ? Q0 : qdiv(N[0].c, D[0].c);
    if (nMx(v) !== s2) {
      const K = zero ? '' : litMx(N[0].m),
        num = zero ? '0' : `${nMx(N[0].c)}`;
      b.group({ label: 'k を約分する', goal: '上と下の k を消して、数だけにする', desc: zero ? '分子が 0 なので、式の値は 0' : `上と下の $${K}$ が消えて、数だけが残る` });
      b.ask(choose('k を約分すると、どれ？', M(nMx(v)), [
        !zero && [M(`${nMx(v)}k`), '上の k と下の k が、ペアで消えるよ'],
        !zero && v.n !== v.d && [M(nMx(qdiv(Q1, v))), '分子と分母を、入れかえていないかな'],
        [M(nMx(qadd(v, Q1))), '残った数で、もう一度計算しよう'],
        zero && [M('1'), '分子が 0 の分数は、いくつになる？'],
      ]));
      const cut = zero ? `[0/${pMxs(D)}]` : `${N[0].c.n < 0 ? '-' : ''}[${qeq(qabs(N[0].c), Q1) ? '' : num.replace('-', '')}~{${K}}/${qeq(D[0].c, Q1) ? '' : nMx(D[0].c)}~{${K}}]`;
      if (!zero && K) b.step(calc(cut), { label: 'k を約分する', desc: `上と下の $${K}$ を消す`, why: why('k の値が分からないのに、いいの？', '上と下に**同じ k** があるので、$k$ がいくつでも約分できる。だから、比だけで値が決まる。', [{ text: `$k=1$ でも $k=10$ でも、答えは同じ $${nMx(v)}$ になるよ。` }, { lines: [calc0(`[${nMx(qmul(N[0].c, Q(10 ** monoDeg(N[0].m))))}/${nMx(qmul(D[0].c, Q(10 ** monoDeg(D[0].m))))}]=${nMx(v)}`)], note: '$k=10$ としたとき' }]) });
      b.step(calc(nMx(v)), { label: '数だけになった', desc: zero ? '$0$ をどんな数でわっても $0$' : `$${nMx(N[0].c)}÷${pMx(D[0].c)}=${nMx(v)}$`, merge: {}, ...(zero ? { why: why('分子が 0 だと、どうなる？', '$0$ を何こに分けても、1つ分は $0$。', [{ lines: calc0('0÷5=0') }]) } : {}) });
    }
    const t = 10;
    const big = Object.fromEntries(p.names.map((x, i) => [x, Q(p.n[i] * t)]));
    if (!qeq(evalQ(p.e, big), v)) throw new Error('比の式の値が合わない');
    return b.done({ answer: M(nMx(v)), check: `${p.names.map((x, i) => M(`${x}=${p.n[i] * t}`)).join('、')} でためしても、条件に合う。$${p.src}$ は、やっぱり $${nMx(v)}$`, doneGoal: '比だけで、値が決まった！' });
  }
  /* k が残る：1つに決まらない */
  const left = single ? pMxs([{ c: qdiv(N[0].c, D[0].c), m: { k: monoDeg(N[0].m) - monoDeg(D[0].m) } }]) : s2;
  const at = (k: number): string => nMx(evalQ(p.e, Object.fromEntries(p.names.map((x, i) => [x, Q(p.n[i] * k)]))));
  const shown = single && monoDeg(N[0].m) < monoDeg(D[0].m) ? s2 : left;
  b.add(calc(shown), {
    label: 'k が残った',
    goal: '値が1つに決まるか、たしかめる',
    desc: `$k=1$ なら $${at(1)}$、$k=2$ なら $${at(2)}$。k によって変わるので、値は決まらない`,
    why: why('なぜ、値が決まらないの？', '比が同じでも、**1つ分の大きさ k** がちがえば、文字の値は変わる。約分で $k$ が消えない式は、値が決まらない。', [
      { text: `${p.names.map((x, i) => M(`${x}=${p.n[i]}`)).join('、')} でも、${p.names.map((x, i) => M(`${x}=${p.n[i] * 2}`)).join('、')} でも、条件に合う。でも、式の値は $${at(1)}$ と $${at(2)}$ で、ちがうね。` },
    ], '比だけから値が決まるのは、分子と分母の次数が同じ分数の式。'),
    quiz: choose('この式の値は、決まる？', '1つに決まらない（k が残る）', [[`$${at(1)}$ に決まる`, 'それは $k=1$ のときだけ。$k=2$ なら、どうなる？'], ['$0$ に決まる', 'k に数を入れてみよう']]),
  });
  return b.done({ answer: `$${shown}$ となり、値は1つに決まらない`, check: `$k$ を 1、2 と変えると、値は $${at(1)}$、$${at(2)}$ と変わる。比だけでは決められない`, doneGoal: 'k が残るので、決まらない' });
}
