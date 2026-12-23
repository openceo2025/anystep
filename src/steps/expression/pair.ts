/* A・B と名前をつけた2つの式の計算（和と差、2A−3B）。よこに書くやり方と、たてにそろえて書くやり方。画面には依存しない。
 *
 * はじめの行に「A＝…」「B＝…」を置き、次の行で、その項がそのまま（ ）の中へ飛びこむ。
 * だから、「A の所に、A の式をまるごと入れる」が、文を読まなくても見える。 */
import { Q, Q0, Q1, qadd, qmul, qneg, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { isNumT, lookOf, plainMx, sameExpr, termMx, type Term } from '../../kit/algebra.ts';
import { choose, steps, why, type StepOpt } from '../../kit/build.ts';
import { pickEnv, type Env } from '../../kit/fracexp.ts';
import { calc, calc0, ctr, lineMinWidth, type Line } from '../../kit/line.ts';
import { MAX_EM } from '../../kit/lint.ts';
import type { KitSolution } from '../../kit/theme.ts';
import type { Vals } from '../../kit/vals.ts';
import { evalQ, varsOf, type E } from '../../math/ast.ts';
import { grid, mx, row, sym, type M, type TermKind } from '../../math/m.ts';
import { nMx } from '../../math/num.ts';
import { monoKey, monoMx, type Mono } from '../../math/poly.ts';
import { finish, readExpr, substMx, valueLine, withStage } from './calc.ts';
import { Calc } from './engine.ts';
import { NoFig, Stage, type ShowOpt } from './stage.ts';
import type { Pen } from '../../figure/scene.ts';
import { PEN, type Tl, type Zone } from './tiles.ts';
import { bareMx, gfac, hasLike, negTm, nfac, prod, single, sumMx, sumOf, tm, type Look, type NFac, type Nd, type Sum, type Tm } from './tree.ts';
import { scale, whyColumn, whyLike, whySub } from './whys.ts';

const err = (m: string): UserError => new UserError(m);

export interface PPair {
  k: 'two' | 'ab';
  A: E;
  B: E;
  /** 打ったとおりの式 */
  sa: string;
  sb: string;
  /** A、B にかける数（two では 1） */
  ka: Rat;
  kb: Rat;
  op: 'add' | 'sub' | 'rsub';
  /** たてに書いて計算する */
  col: boolean;
  vars: string[];
}

export function readPair(v: Vals, sa: string, sb: string, o: Pick<PPair, 'k' | 'op' | 'col'> & { ka?: Rat; kb?: Rat }): PPair {
  const A = readExpr(v.f[0], 'A ', { num: true }),
    B = readExpr(v.f[1], 'B ', { num: true });
  const vars = [...new Set([...varsOf(A), ...varsOf(B)])].sort();
  if (!vars.length) throw err('A にも B にも、文字がありません。2x−3 のような、文字をふくむ式を入れてください');
  if (vars.length > 3) throw err('文字が多すぎます。A と B を合わせて、3種類までにしてください');
  if (o.col)
    for (const [e, n] of [
      [A, 'A'],
      [B, 'B'],
    ] as const) {
      const s = sumOf(e, n);
      if (!s.a.every(single) || hasLike(s.a)) throw err(`たてに計算するときは、${n} を、かっこの無い、まとめた形で入れてください（例：3x＋4）`);
    }
  return { k: o.k, A, B, sa, sb, ka: o.ka ?? Q1, kb: o.kb ?? Q1, op: o.op, col: o.col, vars };
}

const isOne = (k: Rat): boolean => k.n === 1 && k.d === 1;
/** 「A−B」「2A−3B」の記法 */
export function nameMx(p: PPair, ids?: { a: string; b: string }): string {
  const c = (k: Rat, id?: string): string => (isOne(k) ? '' : k.n === -1 && k.d === 1 ? '-' : id ? `#e{@${id}{${nMx(k)}}}` : nMx(k));
  if (p.op === 'rsub') return 'B-A';
  return `${c(p.ka, ids?.a)}A${p.op === 'add' ? '+' : '-'}${c(p.kb, ids?.b)}B`;
}

/** 式を1つ入れた形。項が1つだけなら、かっこは要らない（負の項には、かっこをつける） */
function unit(s: Sum, k0: Rat, sg0: 1 | -1, id: string): Nd {
  const k = k0.n < 0 ? qneg(k0) : k0,
    sg = (k0.n < 0 ? -sg0 : sg0) as 1 | -1;
  const t = s.a.length === 1 && single(s.a[0]) ? s.a[0] : null;
  const asF = (x: Tm, o: '' | '*'): NFac => ({ k: 'n', id: x.id, o, c: x.c, m: x.m, ...(x.dec ? { dec: true } : {}), ...(x.over ? { over: true } : {}), ...(x.c.n < 0 ? { par: true } : {}) });
  if (t && isOne(k)) {
    if (t.c.n < 0) return prod(sg, [asF(t, '')]);
    return sg > 0 ? { ...t } : negTm(t);
  }
  if (t) return prod(sg, [nfac(k, '', id, { hot: true }), asF(t, '*')]);
  return isOne(k) ? prod(sg, [gfac(s.a)]) : prod(sg, [nfac(k, '', id, { hot: true }), gfac(s.a)]);
}

/** A、B の値も書いた、たしかめの文 */
export function pairCheck(p: PPair, ans: string): string {
  const f = (env: Env): Rat => {
    const a = evalQ(p.A, env),
      b = evalQ(p.B, env);
    if (p.op === 'rsub') return qsub(b, a);
    const y = qmul(p.kb, b);
    return qadd(qmul(p.ka, a), p.op === 'add' ? y : qneg(y));
  };
  const int = (env: Env): boolean => evalQ(p.A, env).d === 1 && evalQ(p.B, env).d === 1;
  const g = (env: Env): Rat => (int(env) ? f(env) : Q(1, 997));
  const r = pickEnv(p.vars, g, (v) => v.d === 1 && v.n !== 0) ?? pickEnv(p.vars, f);
  if (!r) return `答えは $${ans}$。もう一度、符号を見直そう`;
  const a = nMx(evalQ(p.A, r.env)),
    b = nMx(evalQ(p.B, r.env)),
    w = (s: string): string => (s.startsWith('-') ? `(${s})` : s);
  const sub = substMx(ans, r.env),
    v = nMx(f(r.env));
  const k = (q: Rat): string => (isOne(q) ? '' : `${nMx(q)}×`);
  const [x, y] = p.op === 'rsub' ? [b, a] : [a, b];
  const left = `${k(p.ka)}${p.ka.n === 1 && p.ka.d === 1 ? x : w(x)}${p.op === 'add' ? '+' : '-'}${k(p.kb)}${w(y)}`;
  return `${r.text} なら、$A=${a}$、$B=${b}$。\n$${nameMx(p)}=${left}=${v}$\n${valueLine('答え', sub, v)}\nどちらも $${v}$ で、同じ！`;
}

/** はじめの行：A＝…、B＝…、そして計算したい形 */
function head(p: PPair, a: Sum, c: Sum, look: Look, name: string): Line[] {
  void p;
  return [ctr(`A=${sumMx(a, look)}`), ctr(`B=${sumMx(c, look)}`), calc0(name)];
}

export function solvePair(p: PPair): KitSolution {
  return p.col ? solveCol(p) : solveRow(p);
}

/* ---- よこに書く ---- */

function solveRow(p: PPair): KitSolution {
  return withStage(p.vars, (st) => {
    const b = steps(),
      look = lookOf(p.vars);
    const a = sumOf(p.A, 'A'),
      c = sumOf(p.B, 'B');
    const swap = p.op === 'rsub';
    const na = unit(a, p.ka, swap ? -1 : 1, 'kA'),
      nb = unit(c, p.kb, p.op === 'sub' ? -1 : 1, 'kB');
    const root: Sum = { a: swap ? [nb, na] : [na, nb] };
    const name = nameMx(p),
      withId = nameMx(p, { a: 'kA', b: 'kB' });
    if (st) {
      if (root.a.some((n, i) => single(n) && i > 0 && p.op !== 'add')) throw new NoFig();
      st.named(root, swap ? ['B', 'A'] : ['A', 'B']);
    }
    const alt = '2つの式を、タイルで表した図';
    b.start(head(p, a, c, look, withId), {
      label: '2つの式',
      goal: `${name.replace(/-/g, '−').replace(/\+/g, '＋')} を、1つの式にする`,
      desc: `A、B は、**式につけた名前**。$${name}$ の $A$ と $B$ に、その式を入れる`,
      ...(st ? st.show(root, alt) : {}),
    });
    st?.unname(root);
    const par = root.a.some((n) => !single(n));
    const full = sumMx(root, null);
    /* まちがいの例：（ ）をつけずに、そのままならべた式。A＋B のように値が同じになるときは、選択肢に入れない */
    const wrong = swap ? bareMx(c, Q1, '') + bareMx(a, Q1, '-') : bareMx(a, p.ka, '') + bareMx(c, p.kb, p.op === 'add' ? '+' : '-');
    const times = p.op === 'add' && isOne(p.ka) && isOne(p.kb) && a.a.length > 1 && c.a.length > 1;
    const other = swap ? `(${sumMx(a, null)})-(${sumMx(c, null)})` : '';
    const last = swap ? a : c,
      lk = swap ? Q1 : p.kb;
    const minus = p.op !== 'add';
    b.group({
      label: '式を入れる',
      goal: 'A、B を、それぞれの式に入れかえる',
      desc: par ? '式は、ひとまとまり。**（ ）をつけて**入れる' : '項が1つだけなので、（ ）は無くてもよい',
      quiz: choose(
        `$${name}$ に式を入れると、どれ？`,
        `$${full}$`,
        [
          wrong !== full && !sameExpr(wrong, full) && [`$${wrong}$`, '（ ）が無いと、はじめの項だけの計算になってしまうよ'],
          times && [`$(${sumMx(a, null)})(${sumMx(c, null)})$`, `$${name}$ は、たし算だよ。$+$ を書かないと、かけ算になってしまうよ`],
          !!other && [`$${other}$`, `$${name}$ は、「B から A をひく」。順番に気をつけよう`],
          p.op === 'sub' && a.a.length > 1 && c.a.length > 1 && isOne(p.ka) && isOne(p.kb) && [`$(${sumMx(c, null)})-(${sumMx(a, null)})$`, `$${name}$ は、「A から B をひく」。順番に気をつけよう`],
          a.a.length > 1 && c.a.length > 1 && [`$${sumMx({ a: root.a.map((n, i) => (i && n.k === 'p' ? { ...n, s: -n.s as 1 | -1 } : n)) }, null)}$`, `$${name}$ の、まん中の記号を見よう`],
        ],
        '式をまるごと、（ ）でつつんで入れたね',
        sameExpr,
      ),
    });
    const pre = `${minus ? '-' : ''}${isOne(lk) ? '' : nMx(lk)}`;
    const w = minus || !isOne(lk) ? whySub(swap ? 'A' : 'B', sumMx(last, null), bareMx(last, lk, minus ? '-' : ''), `${pre}(${sumMx(last, null)})`) : whyWrap(full);
    const put = calc(sumMx(root, look));
    if (lineMinWidth(put) > MAX_EM) throw err('A と B の式が長すぎます。項をへらしてください');
    b.step(put, { label: '式を入れる', desc: par ? '式は、ひとまとまり。**（ ）をつけて**入れる' : '項が1つだけなので、（ ）は無くてもよい', merge: {}, ...(par ? { why: w } : {}), ...(st ? st.show(root, alt) : {}) });
    const cc = new Calc(b, root, { stage: st, vars: p.vars });
    const r = cc.run();
    return finish(b, r, pairCheck(p, r.mx));
  });
}
const whyWrap = (full: string): ReturnType<typeof why> =>
  why(
    'なぜ、（ ）をつけて入れるの？',
    'A も B も、**式のひとまとまり**。どこからどこまでが A なのか、（ ）があると、ひと目で分かる。',
    [{ lines: [ctr(full)] }, { text: 'たし算だけなら、（ ）が無くても答えは同じ。でも、ひき算や、数をかけるときは、（ ）が無いとまちがえる。**いつもつける**くせにしておくと安心。' }],
  );

/* ---- たてに書く ---- */

const cell = (t: Term | undefined, look: Look, lead: boolean): M | null => {
  if (!t) return null;
  const m = mx(`&${look(t.m)}@${t.id}{${termMx(t)}}`);
  /* 1列めは記号の列なので、2列めの項は「先頭ではない」あつかいになる。＋を書かないように、何も書かない記号を前に置く */
  return lead ? row([sym('', 'u'), m]) : m;
};
/** 答えの段の、まだ書いていない所。札と同じ高さの、見えないますを置く（何も置かないと、ますの高さがちがって、横線が段ちがいになる） */
const blank = (): M => row([sym('', 'u'), { k: 't', s: 1, a: sym('\u00a0', 'n'), kind: '' as TermKind }]);
/** 「なぜ？」に出す札。画面の行と id がかぶらないように、id をつけない */
const bare = (t: Term | undefined, look: Look, i: number): M | null => {
  if (!t) return null;
  const m = mx(`&${look(t.m)}{${termMx(t)}}`);
  return i ? m : row([sym('', 'u'), m]);
};
/** 数の筆算の例（35＋24、または 78−25） */
const digits = (minus: boolean): Line => {
  const [a, b, c] = minus ? ['78', '25', '53'] : ['35', '24', '59'];
  const d = (s: string): M[] => [...s].map((x) => mx(x));
  return ctr(grid([[null, ...d(a)], [mx(minus ? '"−)"' : '"+)"'), ...d(b)], [sym('\u00a0', 'n'), ...d(c)]], { align: 'lrr', rules: [2] }));
};
function solveCol(p: PPair): KitSolution {
  return withStage(p.vars, (st) => {
    const b = steps(),
      look = lookOf(p.vars);
    const a = sumOf(p.A, 'A'),
      c = sumOf(p.B, 'B');
    const swap = p.op === 'rsub',
      minus = p.op !== 'add';
    const up = (swap ? c : a).a as Tm[],
      lo0 = (swap ? a : c).a as Tm[];
    const nu = swap ? 'B' : 'A',
      nl = swap ? 'A' : 'B';
    const name = nameMx(p);
    /* 列：文字の項（出てくる順）、さいごに数の項 */
    const keys: Mono[] = [];
    for (const t of [...up, ...lo0]) if (!isNumT(t) && !keys.some((m) => monoKey(m) === monoKey(t.m))) keys.push(t.m);
    if ([...up, ...lo0].some(isNumT)) keys.push({});
    if (keys.length > 3) throw err('たてに計算できるのは、文字2種類までです。「よこに書いて」をえらんでください');
    const at = (s: readonly Tm[], m: Mono): Tm | undefined => s.find((t) => monoKey(t.m) === monoKey(m) && t.c.n !== 0);
    const isLead = (s: readonly (Tm | undefined)[], i: number): boolean => s.slice(0, i).every((t) => !t);
    const line = (lo: readonly Tm[], mark: string, res?: readonly (Tm | undefined)[]): Line => {
      const cells = (s: readonly (Tm | undefined)[]): (M | null)[] => s.map((t, i) => cell(t, look, isLead(s, i)));
      return ctr(grid([[null, ...cells(keys.map((m) => at(up, m)))], [mx(`@OP{"${mark}"}`), ...cells(keys.map((m) => at(lo, m)))], ...(res ? [[blank(), ...cells(res).map((c) => c ?? blank())]] : [])], { align: 'l' + 'r'.repeat(keys.length), ...(res ? { rules: [2] } : {}) }));
    };

    /* 図：同じ種類のタイルが、たてにならぶ */
    const feet: { id: string; v: string; pen: Pen }[] = [];
    const T = (t: Tm | undefined): Tl[] => (t && st ? st.tiles(t) : []);
    const rows: Tl[][][] = [keys.map((m) => T(at(up, m))), keys.map((m) => T(at(lo0, m)))],
      sum: Tl[][] = keys.map(() => []),
      span = keys.map((_, i) => (rows[0][i].length >= rows[1][i].length ? rows[0][i] : rows[1][i]));
    const zone = (mark: string, onto: readonly (readonly [Tl, string])[] = []): Zone => ({ id: 'col', frame: 'each', side: [{ id: 'su', v: nu, pen: 'd' }, { id: 'sl', v: mark, pen: 'e' }], rows: rows.map((r) => r.map((x) => [...x])), sum: sum.map((x) => [...x]), span, feet: feet.map((f) => ({ ...f })), ...(onto.length ? { onto } : {}) });
    const ALT = '同じ種類のタイルを、たてにそろえた図。線の下が答え';
    const film = (mark: string, o: ShowOpt = {}): Pick<StepOpt, 'fig' | 'tween' | 'ms'> => (st ? st.film(st.lay([zone(mark)], ALT), o) : {});

    /* はじめの図は、A と B をよこにならべる */
    let first: Pick<StepOpt, 'fig' | 'tween' | 'ms'> = {};
    if (st) {
      const z = (id: string, s: readonly Tm[], top: string): Zone => ({ id, frame: 'all', top, blks: s.filter((t) => t.c.n).map((t) => ({ id: t.id, ts: st.tiles(t), label: termMx(t) })) });
      first = st.film(st.lay(swap ? [z('zl', lo0, 'A'), z('zu', up, 'B')] : [z('zu', up, 'A'), z('zl', lo0, 'B')], '2つの式を、タイルで表した図'));
    }
    b.start(head(p, a, c, look, name), {
      label: '2つの式',
      goal: `${name.replace(/-/g, '−').replace(/\+/g, '＋')} を、たてにそろえて計算する`,
      desc: `A、B は、**式につけた名前**。$${name}$ を、筆算のように、たてに計算しよう`,
      ...first,
    });
    const lo = minus ? (scale(lo0, Q(-1)).map((t, i) => ({ ...t, over: lo0[i].over })) as Tm[]) : lo0;
    const res = keys.map((m): Tm => tm(qadd(at(up, m)?.c ?? Q0, at(lo, m)?.c ?? Q0), m, [at(up, m), at(lo, m)].some((t) => t?.dec) ? { dec: true } : {}));
    const ans = res.filter((t) => t.c.n !== 0);
    const out = ans.length ? plainMx(ans) : '0';
    const listing = (s: readonly Term[]): string => s.map((t) => `$${termMx(t)}$`).join('、');

    /* 「どの項の下に書く？」は、上の段にも同じ種類の項があるものでたずねる */
    const ask = lo0.find((t) => t.c.n !== 0 && at(up, t.m)),
      pairQ = ask ? choose(`$${termMx(ask)}$ は、どの項の下に書く？`, `$${termMx(at(up, ask.m)!)}$ の下`, up.filter((t) => t.c.n !== 0 && monoKey(t.m) !== monoKey(ask.m)).map((t) => [`$${termMx(t)}$ の下`, '同じ種類の項を、たてにそろえよう'])) : [];
    b.group({
      label: 'たてにそろえて書く',
      goal: '同じ文字の項が、たてにならぶように書く',
      desc: `上に ${nu}、下に ${nl} を書く。**同じ種類の項**を、たてにそろえる`,
      ...(pairQ.length ? { quiz: pairQ } : {}),
    });
    b.step(line(lo0, minus ? '−)' : '+)'), {
      label: 'たてにそろえて書く',
      merge: {},
      why: why('なぜ、たてにそろえるの？', 'まとめられるのは、**同じ種類の項**だけ。たてにそろえると、どれとどれをまとめるかが、ひと目で分かる。', [{ lines: [digits(minus)], note: '数の筆算。**位が同じ**数字を、たてにそろえる' }, { lines: [ctr(grid([keys.map((m, i) => bare(at(up, m), look, i)), keys.map((m, i) => bare(at(lo0, m), look, i))].map((r, i) => [i ? mx(minus ? '"−)"' : '"+)"') : null, ...r]), { align: 'l' + 'r'.repeat(keys.length) }))], note: '式の筆算。**種類が同じ**項を、たてにそろえる' }], '項が無い所は、あけておく。'),
      ...film(`${minus ? '-' : '+'}${nl}`),
    });
    let L: readonly Tm[] = lo0;
    if (minus) {
      const bad = lo.map((t, i) => (i ? lo0[i] : t));
      b.group({
        label: '下の段の符号を変える',
        goal: 'ひき算を、たし算になおす',
        desc: `$${plainMx(lo0)}$ の符号を、全部変えて $${plainMx(lo)}$`,
        quiz: choose('ひき算をたし算になおすと、下の段は、どれ？', `$${plainMx(lo)}$`, [lo.length > 1 && [`$${plainMx(bad)}$`, 'うしろの項の符号も、変えるのを忘れずに'], [`$${plainMx(lo0)}$`, 'ひく式は、符号を全部変えて、たすよ'], lo.length > 1 && [`$${plainMx(lo.map((t, i) => (i ? t : lo0[0])))}$`, 'はじめの項の符号も、変えるのを忘れずに']], undefined, sameExpr),
      });
      L = lo;
      const fl = new Set<string>();
      if (st) {
        rows[1] = keys.map((m) => {
          const q = Stage.turn(T(at(lo0, m)));
          q.forEach((t) => fl.add(t.id));
          return q;
        });
      }
      b.step(line(lo, '+)'), { label: '下の段の符号を変える', flip: lo.filter((t) => t.c.n).map((t) => t.id), merge: {}, why: whyColumn(lo0), ...film('+', { flip: fl }) });
    }
    b.group({
      label: 'たてに計算する',
      goal: '同じ種類の項を、たてに計算する',
      desc: keys.map((m, i) => `$${eqOf(at(up, m), at(L, m))}=${termMx(res[i])}$`).join('、'),
      quiz: choose(`$${name}$ の答えは、どれ？`, `$${out}$`, [
        minus && [`$${plainMx(keys.map((m, i) => (i ? tm(qadd(at(up, m)?.c ?? Q0, at(lo0, m)?.c ?? Q0), m) : res[i])).filter((t) => t.c.n))}$`, 'うしろの列も、符号を変えてから計算しよう'],
        [`$${plainMx(res.map((t, i) => (i === res.length - 1 ? { ...t, c: qneg(t.c) } : t)).filter((t) => t.c.n))}$`, '数の列の符号を、もう一度たしかめよう'],
        [`$${plainMx(res.map((t, i) => (i ? t : { ...t, c: qadd(t.c, Q1) })).filter((t) => t.c.n))}$`, `$${monoMx(keys[0]) || '数'}$ の列の計算を、もう一度たしかめよう`],
      ], undefined, sameExpr),
    });
    const shown: (Tm | undefined)[] = keys.map(() => undefined);
    keys.forEach((m, i) => {
      const u = at(up, m),
        l = at(L, m);
      let f: Pick<StepOpt, 'fig' | 'tween' | 'ms'> = {};
      if (st) {
        const U = rows[0][i],
          D = rows[1][i];
        const opp = U.length && D.length && U[0].neg !== D[0].neg;
        const mark = minus ? '+' : `+${nl}`;
        let via: ShowOpt['via'];
        /* 符号がちがうときは、少ないほうが多いほうに重なって消え、残りが下に落ちる。同じときは、全部が下に落ちる */
        if (opp) {
          const top = U.length >= D.length,
            big = top ? U : D,
            less = top ? D : U,
            keep = big.slice(0, big.length - less.length);
          rows[top ? 1 : 0][i] = [];
          const bd = st.lay([zone(mark, less.map((t, q) => [t, big[keep.length + q].id] as const))], ALT);
          via = () => bd;
          sum[i] = keep;
        } else sum[i] = [...U, ...D];
        rows[0][i] = [];
        rows[1][i] = [];
        feet[i] = { id: `ft${i}`, v: res[i].c.n ? termMx(res[i], i === 0) : '0', pen: PEN[st.kd(m)] };
        for (let q = 0; q < i; q++) feet[q] ??= { id: `ft${q}`, v: '', pen: 'b' };
        f = film(mark, via ? { via } : {});
      }
      shown[i] = res[i].c.n ? res[i] : undefined;
      const src = [u?.id, l?.id].filter((x): x is string => !!x);
      const v = monoMx(m);
      b.step(line(L, '+)', shown), {
        label: v ? `${v} の列を計算する` : '数の列を計算する',
        desc: res[i].c.n ? `$${eqOf(u, l)}=${termMx(res[i])}$` : `$${eqOf(u, l)}=0$。$0$ の項は、書かない`,
        merge: shown[i] ? { [res[i].id]: src } : {},
        ...(v && u && l && i === 0 ? { why: whyLike([u, l], res[i]) } : {}),
        ...f,
      });
    });
    const end = ans.length ? ans.map((t) => `&${look(t.m)}@${t.id}{${termMx(t)}}`).join('') : '&c{0}';
    b.step(calc0(`${name}=${end}`), { label: '答えを書く', desc: `下の段に出た ${ans.length ? listing(ans) : '$0$'} を、よこにつなげて書く`, merge: {} });
    return finish(b, { mx: out, split: out, ts: ans }, pairCheck(p, out));
  });
}
/** 3x＋(−x) の形。片方しか無いときは、それだけ */
function eqOf(u: Term | undefined, l: Term | undefined): string {
  if (u && l) return `${termMx(u)}+${l.c.n < 0 ? `(${termMx(l)})` : termMx(l)}`;
  return u ? termMx(u) : l ? termMx(l) : '0';
}
