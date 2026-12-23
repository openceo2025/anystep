/* 問題（P）ごとに、途中式を組み立てる。変形そのものは solve.ts、図は strip.ts と shapes.ts。 */
import { Q, qeq, qmul, qneg, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { at, boxAt as box, paper } from '../../figure/chart.ts';
import { txt, type El, type Pen, type Scene } from '../../figure/scene.ts';
import { choose, steps, why, type Builder, type Ng } from '../../kit/build.ts';
import { ctr, eq, type Line } from '../../kit/line.ts';
import type { KitSolution, Why } from '../../kit/theme.ts';
import { mWidth, mx, plain } from '../../math/m.ts';
import { nMx } from '../../math/num.ts';
import { pc, peq, pscale, type Poly } from '../../math/poly.ts';
import { divPoly, eqMx, hasS, lettersOf, let1, mulPoly, nm, pMxs, pick, plugS, plugTs, putS, sideMx, sidePoly, splitS, tm, tmMx, tmPoly, plainTs, withU, type PEnv, type Env, type Side, type Tm } from './core.ts';
import { FORMS, formSides, symOf, type Form, type Sym } from './forms.ts';
import { twoCyl, wallFig, type Pic } from './shapes.ts';
import { Lit, trial, type Shot, type SolveOpt, type Stage } from './solve.ts';
import { stripFor } from './strip.ts';

const NO_FIG: Shot = {};

/* ---- たしかめ ---- */

const one = (s: Side): string | null => (s.ts.length === 1 && !s.dn && !s.ts[0].dn.length && s.ts[0].c.n === 1 && s.ts[0].c.d === 1 && s.ts[0].up.length === 1 && s.ts[0].up[0].k === 'v' && s.ts[0].up[0].n === 1 ? s.ts[0].up[0].v : null);
const nice = (p: Poly): boolean => p.length === 1 && p[0].c.d === 1 && p[0].c.n > 0;
const names = (env: PEnv, vs: readonly string[]): string => vs.map((x) => `$${x}=${pMxs(env[x])}$`).join('、');

/** 文字に数を入れて、もとの式と答えをくらべる文 */
export function checkText(L: Side, R: Side, v: string, ans: Side, eg?: Env): string {
  const all = lettersOf([L, R]).filter((x) => x !== 'π');
  const lone = [one(L), one(R)].find((x) => x && x !== v && !hasS(one(L) === x ? R : L, x)) ?? null;
  const pool: (number | Rat)[] = [3, 2, 4, 5, 6, 8, 10, 7, 9, 12, 1];
  const free = all.filter((x) => x !== v && x !== lone);
  const vars = lone ? [...free, v] : free;
  /* 6x＋2y＝1 のように、整数では答えが負の分数になる式もある */
  if (vars.length === 1) pool.push(Q(1, 2), Q(1, 3), Q(1, 4));
  let best: { env: PEnv; score: number } | null = null;
  /* 公式ごとに、ありそうな数（1本80円、のりしろ2cm など）が決めてあれば、それを使う */
  if (eg && lone) {
    const env: PEnv = Object.fromEntries(vars.map((x) => [x, pc(eg[x])]));
    best = { env: { ...env, [lone]: sidePoly(one(L) === lone ? R : L, env)! }, score: 100 };
  }
  const go = (i: number, env: PEnv): void => {
    if (best && best.score >= 100) return;
    if (i < vars.length) {
      for (const x of vars.length > 3 ? pool.slice(0, 5) : pool) go(i + 1, { ...env, [vars[i]]: pc(x) });
      return;
    }
    const w = lone ? sidePoly(one(L) === lone ? R : L, env) : sidePoly(ans, env);
    if (!w || w.length !== 1) return;
    const e = { ...env, [lone ?? v]: w };
    if (lone && !sidePoly(ans, e)) return;
    if (!lone && (!sidePoly(L, e) || !sidePoly(R, e))) return;
    const vs = Object.values(e);
    const score = (nice(w) ? 60 : w[0].c.d === 1 ? 40 : w[0].c.n > 0 ? 15 : 5) - (Object.values(env).some((x) => x[0].c.d > 1) ? 15 : 0) - (Math.abs(w[0].c.n) > 99 ? 25 : 0) + (new Set(vs.map((x) => pMxs(x))).size === vs.length ? 40 : 0);
    if (!best || score > best.score) best = { env: e, score };
  };
  go(0, {});
  const got = best as { env: PEnv } | null;
  if (!got) return `答えの $${v}=${sideMx(ans)}$ から、逆の手順でもどっていくと、もとの式になる`;
  const env = got.env;
  if (lone) {
    const src = one(L) === lone ? R : L;
    return `たとえば ${names(env, vars)} なら、$${lone}=${plugS(src, env)}=${pMxs(env[lone])}$。答えの式に入れると、$${plugS(ans, env)}=${pMxs(sidePoly(ans, env)!)}$ で、ちゃんと $${v}$ にもどる！`;
  }
  const a = plugS(L, env),
    b = plugS(R, env),
    A = pMxs(sidePoly(L, env)!),
    B = pMxs(sidePoly(R, env)!);
  return `たとえば ${free.length ? `${names(env, free)} なら、$${v}=${pMxs(env[v])}$` : `$${v}=${pMxs(env[v])}$`}。もとの式に入れると、左辺は $${a}${a === A ? '' : `=${A}`}$、右辺は $${b}${b === B ? '' : `=${B}`}$ で、等しい！`;
}
/** 文字の項を先に書いた形（8+3x → 3x+8）。教科書の答えは、この順のことが多い。入れかえなくてよい式は null */
function lettersFirst(s: Side): Side | null {
  const [t0, ...rest] = s.ts;
  if (!rest.length || t0.up.length || t0.dn.length || t0.c.n < 0 || rest[0].c.n < 0 || !rest[0].up.length) return null;
  return { ...s, ts: [...rest, t0] };
}
/** 答えの書き方。項の順をかえた形・項ごとに分けた形でもよいことを、いっしょに書く（本の答えと形がちがって見えても、まよわないように） */
export function answerOf(v: string, ans: Side): string {
  const a = `$${v}=${sideMx(ans)}$`;
  const swap = lettersFirst(ans);
  const other = [swap ? sideMx(swap) : '', ans.dn && ans.ts.length > 1 ? plainTs(splitS(swap ?? ans)) : ''].filter((s) => s && mWidth(mx(s)) <= (swap ? 8 : 13));
  return other.length ? `${a}（${other.map((s) => `$${v}=${s}$`).join('、')} でもよい）` : a;
}

/* ---- 数を入れて、値を求める ---- */

/** 数を入れたあとの行。同じ形になった行は、はぶく */
function valueRows(ans: Side, env: PEnv): { rows: { m: string; desc: string }[]; val: Poly } {
  const val = sidePoly(ans, env);
  if (!val) {
    const zero = [...(ans.dn ? [mulPoly(ans.dn, env)] : []), ...ans.ts.filter((t) => t.dn.length).map((t) => mulPoly({ n: 1, up: t.dn }, env))].some((d) => !d.length);
    throw new UserError(zero ? 'この数だと、分母が 0 になって計算できません。ほかの数に変えてください' : 'この数だと、答えが1つの数になりません。数を見直してください');
  }
  const rows: { m: string; desc: string }[] = [{ m: plugS(ans, env), desc: '' }];
  const add = (m: string, desc: string): void => {
    if (plain(m) !== plain(rows[rows.length - 1].m)) rows.push({ m, desc });
  };
  const join = (ps: Poly[]): string =>
    ps
      .map((p, i) => {
        const s = pMxs(p);
        return i && !s.startsWith('-') ? `+${s}` : s;
      })
      .join('');
  if (ans.dn) {
    const ps = ans.ts.map((t) => tmPoly(t, env)!),
      d = mulPoly(ans.dn, env);
    if (ans.ts.length > 1) add(`[${join(ps)}/${pMxs(d)}]`, '先に、かけ算をする');
    const n = ps.reduce<Poly>((s, p) => norm2(s, p), []);
    add(`[${pMxs(n)}/${pMxs(d)}]`, ans.ts.length > 1 ? '分子の計算をする' : '分子と分母を、それぞれ計算する');
  } else if (ans.ts.length > 1) {
    add(join(ans.ts.map((t) => tmPoly(t, env)!)), '先に、かけ算・わり算をする');
  } else {
    const t = ans.ts[0];
    if (t.dn.length || t.over) {
      const n = tmPoly({ ...t, c: Q(t.c.n), dn: [] }, env)!,
        d = mulPoly({ n: t.c.d, up: t.dn }, env);
      add(`[${pMxs(n)}/${pMxs(d)}]`, '分子と分母を、それぞれ計算する');
    }
  }
  add(pMxs(val), '計算して、1つの数にする');
  return { rows, val };
}
const norm2 = (a: Poly, b: Poly): Poly => {
  const x = [...a, ...b];
  const by = new Map<string, { c: Rat; m: Poly[number]['m'] }>();
  for (const t of x) {
    const k = JSON.stringify(t.m),
      p = by.get(k);
    by.set(k, p ? { c: { n: p.c.n * t.c.d + t.c.n * p.c.d, d: p.c.d * t.c.d }, m: t.m } : t);
  }
  return [...by.values()].map((t) => ({ c: Q(t.c.n, t.c.d), m: t.m })).filter((t) => t.c.n !== 0);
};
function whyPut(L: Side, R: Side, ans: Side, v: string, env: PEnv): Why {
  /* 3×y ではなく 3y と書く。π のついた数があるときは、かけ算のまま見せる */
  const flat = Object.values(env).every((q) => q.length === 1 && !('π' in q[0].m) && q[0].c.d === 1);
  const nums = Object.fromEntries(Object.entries(env).map(([k, q]) => [k, q.length ? q[0].c.n : 0]));
  const a = flat ? eqMx(putS(L, nums), putS(R, nums)) : `${plugKeep(L, env, v)}=${plugKeep(R, env, v)}`;
  return why('先に変形すると、何がいいの？', `先に $${v}=…$ の形にしておけば、数が変わっても、**数を入れて計算するだけ**ですむ。`, [
    { lines: ctr(a), note: `変形せずに数を入れると、$${v}$ の方程式になる。数が変わるたびに、解きなおすことになる` },
    { lines: ctr(`${v}=${plugS(ans, env)}`), note: `$${v}=…$ の式なら、数を入れたら、あとは計算だけ` },
    { text: `どちらのやり方でも、答えは同じ。何回も使うときは、先に変形しておくとはやい。` },
  ]);
}
/** v だけを文字のまま残して、ほかに数を入れた式 */
const plugKeep = (s: Side, env: PEnv, v: string): string => plugS(s, { ...env, [v]: [{ c: Q(1), m: { [v.replace('\\', '')]: 1 } }] });

/** 値を求める手を足す。given は、入れる文字（説明の順） */
function putValues(b: Builder, L: Side, R: Side, ans: Side, v: string, env: PEnv, given: readonly string[], unit: string, fig: (ph: 'put' | 'end', val?: Poly) => Shot, signs: boolean = true): Poly {
  const { rows, val } = valueRows(ans, env);
  const say1 = given.map((x) => `$${x}$ に $${pMxs(env[x])}$`).join('、');
  /* まちがい：2つの数を入れちがえた式・もとの文字をそのまま消した式 */
  const swapEnv: PEnv | null = given.length > 1 ? { ...env, [given[0]]: env[given[1]], [given[1]]: env[given[0]] } : null;
  const neg: PEnv = Object.fromEntries(Object.entries(env).map(([k, p]) => [k, k === given[0] ? pscale(p, -1) : p]));
  const dnS = ans.dn ? plugTs([tm(ans.dn.n, ans.dn.up)], env) : '';
  const glue = /([0-9])×([0-9])/.exec(rows[0].m) ? rows[0].m.replace(/([0-9])×([0-9])/, '$1$2') : null;
  b.add(eq(v, rows[0].m), {
    label: '数を入れる',
    goal: `変形した式に、分かっている数を入れる`,
    desc: `${say1} を入れる`,
    why: whyPut(L, R, ans, v, env),
    ...fig('put'),
    fresh: true,
    quiz: pick('数を入れた式は、どれ？', `$${v}=${rows[0].m}$`, [
      !!swapEnv && !!sidePoly(ans, swapEnv) && [`$${v}=${plugS(ans, swapEnv)}$`, `どの文字に、どの数を入れるのかな。${say1.replace(/ に .*?(、|$)/g, '$1')}を、たしかめよう`],
      !!glue && [`$${v}=${glue}$`, '数と文字の間には、× がかくれているよ。数をならべて書くと、ちがう数になる'],
      signs && [`$${v}=${plugS(ans, neg)}$`, '入れる数の符号を、たしかめよう'],
      ans.ts.length === 1 && !!ans.dn && [`$${v}=[${plugS({ ts: [tm(ans.dn.n, ans.dn.up)] }, env)}/${plugTs(ans.ts, env)}]$`, '分子と分母が、逆になっているよ'],
      ans.ts.length === 1 && !!ans.dn && [`$${v}=${plugTs(ans.ts, env)}×${/[-+]/.test(dnS) ? `(${dnS})` : dnS}$`, '分数の線は、わり算の印。かけ算になっていないかな'],
    ]),
  });
  const res = `$${v}=${withU(val, unit)}$`;
  const wrong = wrongVals(ans, env, val, v, unit, signs);
  b.group({ label: '計算する', goal: `${nm(v)} の値を求める`, desc: res, quiz: pick(`計算すると、$${v}$ はいくつ？`, res, wrong) });
  const rest = rows.slice(1);
  if (!rest.length) b.step(eq(v, `${withU(val, unit)}`), { label: '答えを書く', desc: unit ? `単位をつけて、${res}` : res, ...fig('end', val) });
  rest.forEach((r, i) => {
    const last = i === rest.length - 1;
    b.step(eq(v, last ? withU(val, unit) : r.m), { label: last ? (val.length > 1 ? '答えの形にする' : '1つの数にする') : r.desc.replace(/^先に、/, ''), desc: (last && val.length > 1 ? '$π$ のつく項と、つかない数は、1つにまとめられない' : r.desc) + (last && unit ? `。単位もつけて、${res}` : ''), ...(last ? fig('end', val) : {}) });
  });
  return val;
}
/** 「いくつ？」のまちがい */
function wrongVals(ans: Side, env: PEnv, val: Poly, v: string, unit: string, signs: boolean): Ng[] {
  const out: Ng[] = [];
  const put = (p: Poly | null, w: string): void => {
    if (p && p.length === 1 && !peq(p, val) && p[0].c.d <= 12) out.push([`$${v}=${pMxs(p)}${unit}$`, w]);
  };
  if (ans.dn) {
    const top = ans.ts.reduce<Poly>((s, t) => norm2(s, tmPoly(t, env)!), []),
      d = mulPoly(ans.dn, env);
    if (ans.ts.length > 1) {
      const first = divPoly(tmPoly(ans.ts[0], env)!, d);
      if (first) put(ans.ts.slice(1).reduce<Poly>((s, t) => norm2(s, tmPoly(t, env)!), first), '分母でわるのは、分子の全部だよ');
      put(divPoly(norm2(tmPoly(ans.ts[0], env)!, ans.ts.slice(1).reduce<Poly>((s, t) => norm2(s, pscale(tmPoly(t, env)!, -1)), [])), d), '分子の、＋ と − をたしかめよう');
    }
    put(top, 'わり算が、まだ残っているよ');
    if (ans.dn.n > 1) put(divPoly(top, mulPoly({ n: 1, up: ans.dn.up }, env)), `分母の $${ans.dn.n}$ でも、わったかな`);
  } else if (ans.ts.length > 1) {
    put(norm2(tmPoly(ans.ts[0], env)!, ans.ts.slice(1).reduce<Poly>((s, t) => norm2(s, pscale(tmPoly(t, env)!, -1)), [])), '＋ と − を、たしかめよう');
    put(tmPoly(ans.ts[0], env), `うしろの項を、わすれていないかな`);
  } else {
    const t = ans.ts[0];
    if (Math.abs(t.c.n) > 1) put(tmPoly({ ...t, c: Q(1, t.c.d) }, env), `$${Math.abs(t.c.n)}$ をかけるのを、わすれていないかな`);
    if (t.dn.length) put(tmPoly({ ...t, dn: [] }, env), 'わり算が、まだ残っているよ');
  }
  if (signs) put(pscale(val, -1), '符号を、もう一度たしかめよう');
  put(pscale(val, 2), 'もう一度、かけ算とわり算をたしかめよう');
  put(norm2(val, pc(1)), 'もう一度、ゆっくり計算してみよう');
  return out;
}

/* ---- 1. 等式を、ある文字について解く（for）・値も求める（val） ---- */

interface PEq {
  L: Side;
  R: Side;
  v: string;
  /** 値を求めるとき：入れる文字と数 */
  put?: { v: string; n: Rat };
}
/** 代金：買った数が多いときの、はじめの図（かけ算の式は、まだ見せない）。求める文字の品物が青 */
const buyFig = (n: number, m: number, t: string): { fig: Scene } => {
  const row = (k: string, y: number, pen: Pen, name: string, price: string, count: string): El[] => [
    box(`${k}-b`, 60, y, 224, 38, { pen, fill: 0.16, w: 1.6 }),
    txt(`${k}-n`, at(74, y + 19), `"${name}"`, { size: 13, anchor: 'l', pen }),
    txt(`${k}-p`, at(180, y + 19), price, { size: 14, pen }),
    txt(`${k}-c`, at(270, y + 19), `"${count}"`, { size: 14, anchor: 'r', pen }),
  ];
  return {
    fig: paper(
      [...row('ea', 14, t === 'a' ? 'a' : 'b', '鉛筆', '"1本 "a" 円"', `${n}本`), ...row('eb', 62, t === 'b' ? 'a' : 'b', 'ノート', '"1冊 "b" 円"', `${m}冊`), txt('sum', at(172, 124), '"ぜんぶで "c" 円"', { size: 15 })],
      146,
      `鉛筆 ${n}本と、ノート ${m}冊。1つのねだんと、合計の代金`,
    ),
  };
};
export type PFor = (PEq & { k: 'for' }) | (PEq & { k: 'val' });
/** 打った式が、公式と同じ形なら、公式の図を使う */
function known(L: Side, R: Side, v: string): Form | null {
  const want = [eqMx(L, R), eqMx(R, L)].map(plain);
  for (const f of FORMS) {
    if (!f.draw || f.model || f.k === 'mean' || f.k === 'temp') continue;
    const [a, c] = formSides(f, 2);
    if (want.includes(plain(eqMx(a, c))) && f.to.some((k) => symOf(f, 2, k).v === v)) return f;
  }
  return null;
}
type FigFn = (s: Stage) => Shot;
const let1s = (v: string): Side['ts'][number] => tm(1, [let1(v)]);
/** 式に合う図（無ければ null） */
export function figFor(L: Side, R: Side, v: string, o: SolveOpt = {}): FigFn | null {
  const f = known(L, R, v);
  if (f) return (s) => f.draw!({ ph: s.ph, t: v, lab: (x) => x, by: s.by });
  /* 円柱の側面積 S＝2πrh */
  if ([eqMx(L, R), eqMx(R, L)].map(plain).includes(plain('\\S=2πrh')) && (v === 'r' || v === 'h')) return (s) => wallFig({ ph: s.ph, t: v, lab: (x) => x });
  return stripFor(L, R, v, o);
}
export function solveFor(p: PFor): KitSolution {
  const b = steps(),
    { L, R, v } = p,
    V = nm(v);
  /* 値を求めるときは、できれば、その数の長さで帯をかく。さいごに「y の帯は 2」と読める */
  const real = p.put ? stripFor(L, R, v, {}, { [p.put.v]: p.put.n.n / p.put.n.d }) : null;
  const fig = real ?? figFor(L, R, v);
  const st = (ph: Stage['ph'], l: Side, r: Side): Shot => fig?.({ ph, L: l, R: r }) ?? NO_FIG;
  b.start(eq(sideMx(L), sideMx(R)), { label: '問題の式', desc: `$${v}$ について解く ＝ $${v}=…$ の形にすること`, goal: p.put ? `${V} について解いて、値を求める` : `${V}＝… の形にする`, ...st('start', L, R) });
  /* はじめから y＝… の形なら、変形はいらない */
  const ready = one(L) === v && !hasS(R, v);
  if (ready && !p.put) throw new UserError(`この式は、もう ${V} について解いた形です。ほかの文字をえらぶか、ちがう式を入れてください`);
  let ans: Side;
  const E = new Lit(L, R, v);
  if (ready) ans = R;
  else ans = E.run(b, { fig: (s) => fig?.(s) ?? null });
  if (p.put) {
    const env: PEnv = { [p.put.v]: pc(p.put.n) };
    const val = putValues(b, L, R, ans, v, env, [p.put.v], '', (ph, x) => (real && x ? real({ ph, L: { ts: [let1s(v)] }, R: { ts: [tm(x[0].c)] } }) : real ? real({ ph, L: { ts: [let1s(v)] }, R: ans }) : NO_FIG));
    const e2 = { ...env, [v]: val };
    return b.done({
      answer: `$${v}=${sideMx(ans)}$、$${v}=${pMxs(val)}$`,
      check: `もとの式に $${p.put.v}=${nMx(p.put.n)}$、$${v}=${pMxs(val)}$ を入れると、左辺は $${plugS(L, e2)}${tail(L, e2)}$、右辺は $${plugS(R, e2)}${tail(R, e2)}$ で、等しい！`,
      doneGoal: `${V} の値が求められた！`,
    });
  }
  return b.done({ answer: answerOf(v, ans), check: checkText(L, R, v, ans), doneGoal: `${V} について解けた！` });
}
const tail = (s: Side, env: PEnv): string => {
  const a = plugS(s, env),
    x = pMxs(sidePoly(s, env)!);
  return a === x ? '' : `=${x}`;
};

/* ---- 2. 公式（fm の仲間） ---- */

export interface PForm {
  k: 'form';
  f: Form;
  n: number;
  m: number;
  /** 求める文字（打つ文字） */
  t: string;
  /** 数を入れる文字 → 値。無ければ、変形だけ */
  vals: Record<string, Poly> | null;
}
const unitMx = (s: Sym): string => s.u;
export function solveForm(p: PForm): KitSolution {
  const b = steps(),
    { f, n, m } = p;
  const [L, R] = formSides(f, n, m),
    T = symOf(f, n, p.t),
    v = T.v,
    V = nm(v);
  const known1 = f.ls(n).filter((s) => s.k !== p.t);
  const env: PEnv = {};
  if (p.vals) for (const s of known1) env[s.v] = p.vals[s.k];
  const o: SolveOpt = { moveFirst: f.moveFirst, eg: f.eg };
  const strip = !f.draw ? stripFor(L, R, v, o) : null;
  const drawAt = (ph: Pic['ph'], by?: Stage['by'], lab: (x: string) => string = (x) => x): Shot => f.draw?.({ ph, t: v, lab, n: f.k === 'mean' || f.k === 'tape' ? n : undefined, by }) ?? NO_FIG;
  const fig: FigFn = (s) => (strip ? strip(s) : f.draw ? drawAt(s.ph, s.by) : NO_FIG);
  /* 値を入れない平均の問題は、点数とはかぎらないので「数」とよぶ */
  const tn = p.vals ? T.name : T.name.replace('点数', '数');
  const goal = p.vals ? `${tn}を求める式に変えて、値も求める` : `${tn} ${V} を求める式に変える`;
  if (f.model) {
    const M = f.model(n, m);
    /* 代金の図は、はじめは1本ずつ・1冊ずつの帯。式をつくる手で、5a のように1本にまとまる（はじめから 5a と書くと、問いの答えが見えてしまう） */
    const each = (v: string, k: number): Tm[] => Array.from({ length: k }, () => tm(1, [let1(v)]));
    /* 数が多いと帯が細くなって、名前が重なる。そのときは「1つのねだんと、買った数」だけを見せる */
    const first = f.draw ? drawAt('start') : n + m > 10 ? buyFig(n, m, v) : (strip?.({ ph: 'start', L, R: { ts: [...each('a', n), ...each('b', m)] }, names: { l: '合計', r: '品物', say: 'どちらも、同じ金額', alt: '代金の合計の帯と、買った物のねだんを1つずつならべた帯' } }) ?? NO_FIG);
    b.start([], { label: '図を見る', desc: `${f.told}。文字を使って、式をつくろう`, goal, ...first });
    b.add(eq(sideMx(L), sideMx(R)), {
      label: '等式をつくる',
      goal: `${f.ls(n)[0].name}を、式に表す`,
      desc: M.desc,
      ...(f.draw ? drawAt('model') : (strip?.({ ph: 'start', L, R }) ?? NO_FIG)),
      why: why('どうして、この式になるの？', M.rule, [
        ...(f.draw ? [{ play: [drawAt('start').fig!, drawAt('model').fig!], note: M.note }] : [{ text: M.note }]),
        { lines: ctr(eqMx(L, R)), note: `左辺も右辺も、${f.ls(n)[0].name}を表す` },
      ]),
      quiz: choose(M.q, `$${eqMx(L, R)}$`, M.ng),
      fresh: true,
    });
  } else {
    b.start(eq(sideMx(L), sideMx(R)), { label: '公式', desc: f.told, goal, ...fig({ ph: 'start', L, R }) });
  }
  const E = new Lit(L, R, v);
  const ans = E.run(b, { ...o, fig });
  if (!p.vals) return b.done({ answer: answerOf(v, ans), check: checkText(L, R, v, ans, f.eg), doneGoal: `${tn}を求める式ができた！` });
  const vs = p.vals;
  const lab =
    (val?: Poly) =>
    (x: string): string => {
      if (x === v) return val ? pMxs(val) : v;
      const s = known1.find((y) => y.v === x);
      return s ? pMxs(vs[s.k]) : x;
    };
  const unit = unitMx(T);
  const val = putValues(b, L, R, ans, v, env, known1.map((s) => s.v), unit, (ph, x) => (f.draw && !strip ? drawAt(ph, undefined, lab(x)) : NO_FIG), !!T.any);
  if (!T.any && !(val.length && polyNum(val) > 0)) throw new UserError(`この数だと、${T.name}が 0 以下になってしまいます。数を見直してください`);
  const nv = polyNum(val);
  if (f.k === 'tape' && (T.k === 'a' ? nv <= polyNum(env.b) : nv >= polyNum(env.a))) throw new UserError('この数だと、のりしろがテープより長くなってしまいます。全体の長さを見直してください');
  /* 計算はできても、場面に合わない答えになる数 */
  const odd =
    ['"円"', '"人"'].includes(unit) && val[0].c.d > 1
      ? `\n$${withU(val, unit)}$ は整数ではないので、ほんとうの場面にはない。数を見直そう。`
      : f.k === 'mean' && nv < 0 && known1.every((s) => polyNum(p.vals![s.k]) >= 0)
        ? '\n点数なら、0 より小さくはならない。数を見直そう。'
        : '';
  const e2 = { ...env, [v]: val },
    s0 = f.ls(n)[0];
  return b.done({
    answer: `$${v}=${sideMx(ans)}$、$${v}=${withU(val, unit)}$`,
    check: `もとの式の右辺に入れると、$${plugS(R, e2)}=${pMxs(sidePoly(R, e2) ?? env[s0.v])}$。${s0.name}の $${pMxs(env[s0.v])}$ と、ちゃんと合う！${odd}`,
    doneGoal: `${T.name}が求められた！`,
  });
}
export const polyNum = (p: Poly): number => p.reduce((s, t) => s + (t.c.n / t.c.d) * Math.PI ** (t.m['π'] ?? 0), 0);

/* ---- 3. 2つの等式が、同じ関係を表すかをくらべる（same） ---- */

export interface PSame {
  k: 'same';
  A: [Side, Side];
  B: [Side, Side];
}
export function solveSame(p: PSame): KitSolution {
  const b = steps();
  const line = (s: [Side, Side], tag: string): Line => eq(sideMx(s[0]), sideMx(s[1]), '=', { tag });
  b.start([line(p.A, '①'), line(p.B, '②')], { label: '2つの等式', desc: '見た目がちがっても、同じ関係のことがある。$y$ について解いて、形をそろえよう', goal: '2つの等式が、同じ関係かをくらべる' });
  const run = ([L, R]: [Side, Side], tag: string, first: boolean): Side => {
    const done = one(L) === 'y' && !hasS(R, 'y');
    if (done) return R;
    const E = new Lit(L, R, 'y');
    const { R: ans } = trial(L, R, 'y');
    const ok = `$y=${sideMx(ans)}$`;
    b.group({
      label: `${tag}を y について解く`,
      goal: 'y＝… の形にそろえる',
      desc: `${tag} は $y=${sideMx(ans)}$ になる`,
      quiz: pick(`${tag} を $y$ について解くと、どれ？`, ok, wrongSolve(ans)),
    });
    b.step(eq(sideMx(L), sideMx(R), '=', { tag }), { label: `${tag}の式を見る`, desc: `${tag} を、$y=…$ の形にする`, fresh: true, ...(first ? { why: why('なぜ、y について解くの？', '同じ関係でも、書き方はいろいろある。**同じ形にそろえる**と、同じかどうかが、ひと目で分かる。', [{ lines: [ctr('2x+y=5'), ctr('y=5-2x')], note: '見た目はちがうけれど、同じ関係' }]) } : {}) });
    const inner = Object.create(b) as Builder;
    inner.group = () => inner;
    return E.run(inner, { role: false, quiz: false, tag });
  };
  const a = run(p.A, '①', true),
    c = run(p.B, '②', false);
  const canon = (s: Side): string => [...splitS(s)].sort((x, y) => y.up.length - x.up.length).map((t, i) => tmMx({ ...t, over: false }, i === 0)).join('') || '0';
  const ca = canon(a),
    cb = canon(c),
    same = ca === cb;
  const two = (): Line[] => [eq('y', ca, '=', { tag: '①' }), eq('y', cb, '=', { tag: '②' })];
  const parts = ([[a, ca, '①'], [c, cb, '②']] as const).filter(([s, t]) => plain(sideMx(s)) !== plain(t));
  if (parts.length)
    b.add(two(), {
      label: '書き方をそろえる',
      goal: 'x の項、数の項の順に書く',
      desc: `${parts.map(([s, t, n]) => `${n} は $${sideMx(s)}=${t}$`).join('、')}。項ごとに分けて、$x$ の項を先に書く`,
      fresh: true,
      why: why('1つの分数を、分けて書いていいの？', '分子がたし算・ひき算のとき、**分子の項ごと**に、分母でわって書ける。', [{ lines: [ctr('[6+4/2]=[10/2]=5'), ctr('[6/2]+[4/2]=3+2=5')], note: '数でたしかめると、同じ $5$ になる' }]),
    });
  b.add(two(), {
    label: 'くらべる',
    goal: '2つの式の、x の係数と数の項をくらべる',
    desc: same ? '$x$ の係数も、数の項も同じ。だから、**同じ関係**を表している' : '$x$ の係数か、数の項がちがう。だから、**ちがう関係**を表している',
    fresh: true,
    why: why('どこを見れば、同じと分かるの？', '$y=…$ の形にそろえたら、**$x$ の係数**と**数の項**の、2つをくらべる。', [{ lines: [eq('y', ca), eq('y', cb)], note: same ? 'どちらも同じ。$x$ に何を入れても、$y$ は同じになる' : 'ちがう所がある。同じ $x$ を入れても、いつも同じ $y$ になるとはかぎらない' }]),
    quiz: choose('①と②は、同じ関係を表している？', same ? '同じ関係を表している' : 'ちがう関係を表している', [[same ? 'ちがう関係を表している' : '同じ関係を表している', '$x$ の係数と、数の項を、1つずつくらべてみよう']]),
  });
  const x0 = Q(3),
    ya = sidePoly(a, { x: pc(x0) })!,
    yc = sidePoly(c, { x: pc(x0) })!;
  const x1 = peq(ya, yc) && !same ? Q(2) : x0;
  const y1 = sidePoly(a, { x: pc(x1) })!,
    y2 = sidePoly(c, { x: pc(x1) })!;
  return b.done({
    answer: same ? `同じ関係（どちらも $y=${ca}$）` : `ちがう関係（① $y=${ca}$、② $y=${cb}$）`,
    check: `$x=${nMx(x1)}$ を入れてみると、①は $y=${pMxs(y1)}$、②は $y=${pMxs(y2)}$。${same ? 'どちらも同じ' : 'ちがう値になる'}`,
    doneGoal: 'くらべることができた！',
  });
}
/** 「y について解くと、どれ？」のまちがい */
function wrongSolve(ans: Side): Ng[] {
  const neg = (s: Side, i: number): Side => ({ ...s, ts: s.ts.map((t, j) => (j === i ? { ...t, c: qneg(t.c) } : t)) });
  const each = splitS(ans);
  const out: Ng[] = [];
  if (ans.ts.length > 1) {
    out.push([`$y=${sideMx(neg(ans, 1))}$`, '移項したときの符号を、たしかめよう'], [`$y=${sideMx(neg(ans, 0))}$`, 'はじめの項の符号を、たしかめよう']);
    if (ans.dn) out.push([`$y=${tmMx(each[0])}${tmMx(ans.ts[1], false)}$`, 'わるときは、右辺の全部の項をわるよ']);
  } else out.push([`$y=${sideMx(neg(ans, 0))}$`, '符号を、たしかめよう']);
  out.push([`$y=${plainTs(ans.ts.map((t) => ({ ...t, c: qmul(t.c, Q(2)) })))}$`, '係数でわる所を、たしかめよう']);
  return out;
}

/* ---- 4. 円柱の高さをくらべる（cmp） ---- */

export interface PCmp {
  k: 'cmp';
  /** 半径の倍率・体積の倍率 */
  r: number;
  v: Rat;
}
export function solveCmp(p: PCmp): KitSolution {
  const b = steps(),
    k = p.r,
    m = p.v;
  const hx = Q(m.n, m.d * k * k);
  const rk = `${k}r`,
    same = qeq(m, Q(1));
  const pic = (o: Partial<Parameters<typeof twoCyl>[1]> = {}): { fig: Scene } => ({ fig: twoCyl(k, { x: 'x', r2: rk, ...o }) });
  const kk = k * k;
  b.start([], { label: '図を見る', desc: `もとの円柱は半径 $r$、高さ $h$。新しい円柱は、半径が $${k}$ 倍の $${rk}$。高さを $x$ とする`, goal: '新しい円柱の高さが、もとの何倍かを求める', ...pic({ hot: 'h' }) });
  b.add([eq('"もとの体積"', 'πr^2h'), eq('"新しい体積"', `π×(${rk})^2×x`)], {
    label: '2つの体積を式にする',
    goal: '体積を、文字の式で表す',
    desc: `体積は、底面積 × 高さ。新しい円柱の半径は $${rk}$`,
    ...pic({ hot: 'r', vA: 'πr^2h', vB: `π(${rk})^2x` }),
    why: why('長さが分からないのに、式にできるの？', '文字を使えば、数が分からなくても、**関係**を式にできる。', [{ lines: ctr(`(${rk})^2=${rk}×${rk}=${kk}r^2`), note: `半径が $${k}$ 倍なら、底面積は $${k}×${k}=${kk}$ 倍` }, { text: 'さいごに $r$ が約分で消えるので、$r$ がいくつでも答えは同じになる。' }], `$(${rk})^2$ は $${k}r^2$ ではない。$${k}$ も2乗する。`),
    quiz: pick('新しい円柱の体積を表す式は、どれ？', `$π×(${rk})^2×x$`, [
      [`$π×${k}r^2×x$`, `半径 $${rk}$ の全体を、2乗するよ`],
      [`$2π×${rk}×x$`, 'それは、側面の面積の式。体積は、底面積 × 高さだよ'],
      [`$[1/3]π×(${rk})^2×x$`, '$[1/3]$ をかけるのは、円錐のときだよ'],
    ]),
    fresh: true,
  });
  const right = same ? 'πr^2h' : `${m.d === 1 ? nMx(m) : `[${m.n}/${m.d}]`}πr^2h`;
  b.add(eq(`${kk}πr^2x`, right), {
    label: '等式をつくる',
    goal: '体積の関係を、等式にする',
    desc: same ? `体積が等しいので、＝ で結ぶ。$(${rk})^2=${kk}r^2$` : `新しい体積は、もとの $${nMx(m)}$ 倍。$(${rk})^2=${kk}r^2$`,
    ...pic({ hot: 'h', vA: 'πr^2h', vB: `${kk}πr^2x` }),
    why: why('どちらに、倍の数をかけるの？', same ? '「体積が等しい」は、そのまま **＝** で結べばよい。' : `「新しい体積は、もとの $${nMx(m)}$ 倍」だから、**もとの体積のほう**に $${nMx(m)}$ をかける。`, [{ lines: [eq('"新しい体積"', same ? '"もとの体積"' : `${nMx(m)}×"もとの体積"`)] }, { lines: eq(`${kk}πr^2x`, right) }]),
    quiz: pick('等式にすると、どれ？', `$${kk}πr^2x=${right}$`, [
      [`$${k}πr^2x=${right}$`, `$(${rk})^2$ は、$${k}$ も2乗するよ`],
      same ? [`$πr^2x=${kk}πr^2h$`, '半径が大きいのは、新しい円柱のほうだよ'] : [`$${nMx(m)}×${kk}πr^2x=πr^2h$`, '何倍かしたのは、どちらの体積かな'],
      [`$${kk}πr^2x=${same ? '2' : ''}πrh$`, 'もとの円柱の底面積は、$πr^2$ だよ'],
    ]),
    fresh: true,
  });
  const L: Side = { ts: [tm(kk, [let1('π'), let1('r', 2), let1('x')])] },
    R: Side = { ts: [tm(m, [let1('π'), let1('r', 2), let1('h')])] };
  const E = new Lit(L, R, 'x');
  E.run(b, { role: false, fig: (s) => pic({ hot: 'h', ...(s.ph === 'red' || s.ph === 'div' ? {} : { vA: 'πr^2h', vB: `${kk}πr^2x` }) }) });
  const hs = hx.d === 1 ? nMx(hx) : `[${hx.n}/${hx.d}]`;
  const what = `$${hs}$ 倍`;
  b.add(eq('x', hx.n === 1 && hx.d > 1 ? `[1/${hx.d}]h` : hs === '1' ? 'h' : `${hs}h`), {
    label: '何倍かを読む',
    goal: '式から、高さが何倍かを読み取る',
    desc: `$x$ は $h$ の ${what}。$r$ は消えたので、半径がいくつでも同じ`,
    ...pic({ done: hx.n / hx.d, hot: 'h' }),
    why: why('なぜ、こんなに変わるの？', `半径を $${k}$ 倍にすると、底面積は $${k}×${k}=${kk}$ 倍。高さは、その分だけ少なくてすむ。`, [{ lines: ctr(`${kk}×${hs}=${nMx(m)}`), note: '底面積の倍 × 高さの倍 ＝ 体積の倍' }], '半径の倍と、底面積の倍は、ちがう。'),
    quiz: pick('新しい円柱の高さは、もとの何倍？', what, [
      [`$${m.n === k * m.d ? 1 : nMx(Q(m.n, m.d * k))}$ 倍`, `半径が $${k}$ 倍のとき、底面積は $${k}$ 倍ではないよ`],
      [`$${nMx(Q(m.n * kk, m.d))}$ 倍`, '底面が大きくなった分、高さはどうなるかな'],
      [`$${kk}$ 倍`, 'それは、底面積の倍だよ'],
    ]),
  });
  return b.done({
    answer: `$x=${hs === '1' ? '' : hs}h$ だから、${what}`,
    check: `$r=3$、$h=${kk}$ なら、もとの体積は $π×3^2×${kk}=${9 * kk}π$。新しい円柱は、半径 $${3 * k}$、高さ $${nMx(qmul(hx, Q(kk)))}$ で $${nMx(Q(9 * kk * m.n, m.d))}π$。${same ? '等しい！' : `ちょうど $${nMx(m)}$ 倍！`}`,
    doneGoal: '高さが何倍かが分かった！',
  });
}
