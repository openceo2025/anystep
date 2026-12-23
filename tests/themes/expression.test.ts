/* 文字式の計算：答えも、途中の行も、文の中の式も、エンジンとは別の計算（JavaScript の数）で確かめる。
 *   1 共通の約束（lint）
 *   2 どの型の答えも、文字に数を入れた計算と合う
 *   3 途中の行・説明・たしかめ・なぜ？ に出てくる「＝」が、ぜんぶ正しい
 *   4 やってみるの選択肢：正解と同じ値のまちがいが、まざっていない
 *   5 いろいろな式の答え（0 になる・はじめから簡単・小数と分数など）　6 解けない入力　7 でたらめに打った式
 *   8 図とまとめ　9 共通の部品 fracexp.ts（文字が2つ以上でも動く）
 *
 * 値をくらべるときは、文字に「きりの悪い数」を入れる。きりの良い数だと、まちがった式でも、たまたま同じ値になることがあるから。 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sceneProblems } from '../../src/figure/scene.ts';
import { itemsOf, termsOf, type Group } from '../../src/kit/algebra.ts';
import { steps } from '../../src/kit/build.ts';
import { coefPic, collectFrac, fracCards, fracPic, fracSum, pickEnv, timesFrac } from '../../src/kit/fracexp.ts';
import { calc, calc0, type Line } from '../../src/kit/line.ts';
import { lintVals } from '../../src/kit/lint.ts';
import { makeTools, seeded, type Tools } from '../../src/kit/rng.ts';
import type { KitSolution, Quiz, WhyBlock } from '../../src/kit/theme.ts';
import { nodesStr, vals, type Vals } from '../../src/kit/vals.ts';
import { mx, type M } from '../../src/math/m.ts';
import { Q } from '../../src/core/rational.ts';
import { UserError } from '../../src/core/step.ts';
import { theme } from '../../src/steps/expression/theme.ts';
import { checkTheme, mathIn, problems, solveOf, throwsUser } from '../theme-kit.ts';

checkTheme(theme);

/* ---- 記法 → JavaScript の計算（エンジンの計算は使わない） ---- */

type Env = Record<string, number>;
const NAMES = [...'abcdefghijklmnopqrstuvwxyz', 'A', 'B', 'BOX'];
/** 文字に入れる数。きりの悪い数にして、たまたま同じになるのをさける */
const ENV: Env = Object.fromEntries(NAMES.map((n, i) => [n, 1.37 + i * 0.7319]));
const X2: Env = { ...ENV, x: -2.713, a: 5.119, y: 0.877, b: -3.331 };

/** 式の部品を、JavaScript の式にする。ことばが入っていたら null */
function js(m: M): string | null {
  const all = (a: readonly (M | null)[]): string | null => {
    let s = '';
    for (const x of a) {
      const t = x ? js(x) : '';
      if (t === null) return null;
      s += t;
    }
    return s;
  };
  switch (m.k) {
    case 's': {
      const v = m.v.trim();
      if (m.f === 't') return /^[アイウエ]$/.test(v) || v === '' ? '' : null;
      if (v === '□') return 'BOX';
      if (/^[0-9.a-zAB()=]*$/.test(v)) return v;
      return ({ '−': '-', '+': '+', '-': '-', '×': '*', '÷': '/' } as Record<string, string>)[v] ?? null;
    }
    case 'r':
      return all(m.a);
    case 'f': {
      const [n, d] = [js(m.n), js(m.d)];
      return n === null || d === null ? null : `((${n})/(${d}))`;
    }
    case '^': {
      const [b, e] = [js(m.b), js(m.e)];
      return b === null || e === null ? null : `((${b})**(${e}))`;
    }
    case '(': {
      const a = js(m.a);
      return a === null ? null : `(${a})`;
    }
    case 't': {
      const a = js(m.a);
      /* 前に空白を入れる。「+」のあとに「+8」が来ると、JavaScript では「++」（1ふやす）と読まれてしまうから */
      return a === null ? null : ` ${m.s < 0 ? '-' : '+'}${a}`;
    }
    case 'x':
    case 'u':
      return js(m.a);
    default:
      return null;
  }
}
const memo = new Map<string, ((...a: number[]) => number) | null>();
/** 記法の式の値。式として読めないものは null */
function val(m: M | string, env: Env = ENV): number | null {
  let s: string | null;
  try {
    s = js(typeof m === 'string' ? mx(m) : m);
  } catch {
    return null;
  }
  if (!s || s.includes('=')) return null;
  let f = memo.get(s);
  if (f === undefined) {
    try {
      /* 省いてある × をおぎなう */
      f = new Function(...NAMES, `return ${s.replace(/(BOX|\d|\)|[a-zAB])(?=[a-zAB(])/g, '$1*')}`) as (...a: number[]) => number;
    } catch {
      f = null;
    }
    memo.set(s, f);
  }
  if (!f) return null;
  const v = f(...NAMES.map((n) => env[n]));
  return Number.isFinite(v) ? v : null;
}
const near = (a: number, b: number): boolean => Math.abs(a - b) <= 1e-8 * Math.max(1, Math.abs(a), Math.abs(b));
/** 「＝」でつないだ式の、それぞれの値 */
const chainOf = (s: string, env: Env = ENV): (number | null)[] => splitEq(s).map((p) => val(p, env));
/** かっこや分数の中でない「=」で分ける */
function splitEq(s: string): string[] {
  const out = [''];
  let dep = 0;
  for (const c of s) {
    if ('[{('.includes(c)) dep++;
    else if (']})'.includes(c)) dep--;
    if (c === '=' && !dep) out.push('');
    else out[out.length - 1] += c;
  }
  return out;
}

/* ---- 問題の、ほんとうの値 ---- */

const F = (v: Vals, i: number): string => nodesStr(v.f[i]);
/** その問題で、文字に env を入れたときの、答えの値（terms・pick は、式の値） */
function want(v: Vals, env: Env): number {
  const n = (i: number): number => {
    const r = val(F(v, i), env);
    assert.ok(r !== null, `読めない：${F(v, i)}`);
    return r;
  };
  switch (v.k) {
    case 'calc':
    case 'terms':
      return n(0);
    case 'two':
      return v.o[0] === 'add' ? n(0) + n(1) : v.o[0] === 'sub' ? n(0) - n(1) : n(1) - n(0);
    case 'ab': {
      const ka = v.f[2].length ? n(2) : 1,
        kb = v.f[3].length ? n(3) : 1;
      return ka * n(0) + (v.o[0] === 'add' ? kb : -kb) * n(1);
    }
    case 'back':
      return v.o[0] === 'add' ? n(1) - n(0) : n(1) + n(0);
    /* たすところをひいて R：もとは R＋P、正しい答えは R＋2P */
    case 'miss':
      return v.o[0] === 'add' ? n(1) + 2 * n(0) : n(1) - 2 * n(0);
    default:
      return NaN;
  }
}
/** その問題で使う文字（A、B、□ もふくむ） */
function envOf(v: Vals, base: Env): Env {
  if (v.k === 'two' || v.k === 'ab') return { ...base, A: val(F(v, 0), base)!, B: val(F(v, 1), base)! };
  if (v.k === 'back') return { ...base, BOX: want(v, base) };
  if (v.k === 'miss') return { ...base, BOX: v.o[0] === 'add' ? val(F(v, 1), base)! + val(F(v, 0), base)! : val(F(v, 1), base)! - val(F(v, 0), base)! };
  return base;
}

/* ---- 行と文を調べる ---- */

/** 筆算の1かたまり：上の段 ± 下の段。答えの段があれば、列ごとに合っているかも見る */
function gridValue(m: Extract<M, { k: 'g' }>, env: Env, where: string): number {
  const cells = (r: (M | null)[]): (number | null)[] => r.slice(1).map((c) => (c ? val(c, env) : null));
  const mark = JSON.stringify(m.rows[1][0]);
  const sg = mark.includes('+') ? 1 : -1;
  const [up, lo] = [cells(m.rows[0]), cells(m.rows[1])];
  if (m.rows[2])
    cells(m.rows[2]).forEach((c, i) => {
      if (c !== null) assert.ok(near(c, (up[i] ?? 0) + sg * (lo[i] ?? 0)), `${where}：${i + 1}列めの計算`);
    });
  return [...up].reduce<number>((a, c) => a + (c ?? 0), 0) + sg * lo.reduce<number>((a, c) => a + (c ?? 0), 0);
}
/** 1つの問題の、途中の行をぜんぶ調べる。＝ でつないだ行は、前の行と同じ値。返り値は、値を調べた行の数 */
function checkRows(sol: KitSolution, env: Env, where: string): number {
  let last: number | null = null,
    n = 0;
  for (const s of sol.S) {
    for (const l of s.lines) {
      if (l.kind === 'text') continue;
      if (l.kind === 'eq') {
        const [a, b] = [val(l.L, env), val(l.R, env)];
        assert.ok(a !== null && b !== null && near(a, b), `${where}：行「${s.label}」の両辺がちがう`);
        n++;
        continue;
      }
      const m = l.R as M;
      if (m.k === 'g') {
        const g = gridValue(m, env, where);
        assert.ok(last === null || near(last, g), `${where}：筆算の行「${s.label}」`);
        last = g;
        n++;
        continue;
      }
      /* 「A＝3x＋4」のように、行の中に ＝ があるとき */
      const t = js(m);
      if (t === null) continue;
      const vs = t.split('=').map((p) => valJs(p, env));
      if (vs.some((v) => v === null)) continue;
      for (const v of vs) assert.ok(near(v!, vs[0]!), `${where}：行「${s.label}」の ＝`);
      if (l.kind === 'calc') assert.ok(last !== null && near(last, vs[0]!), `${where}：行「${s.label}」で、値が変わった`);
      last = vs[0];
      n++;
    }
  }
  return n;
}
function valJs(s: string, env: Env): number | null {
  if (!s) return null;
  let f = memo.get(`#${s}`);
  if (f === undefined) {
    try {
      f = new Function(...NAMES, `return ${s.replace(/(BOX|\d|\)|[a-zAB])(?=[a-zAB(])/g, '$1*')}`) as (...a: number[]) => number;
    } catch {
      f = null;
    }
    memo.set(`#${s}`, f);
  }
  return f ? f(...NAMES.map((n) => env[n])) : null;
}
/** 文の中の「$…＝…$」と「$式$ は $数$」が正しいか。「$x=2$」と書いてあれば、そのあとの式に、その数を入れて調べる */
function checkText(s: string | undefined, env0: Env, where: string): number {
  if (!s) return 0;
  const env = { ...env0 };
  let set = false,
    n = 0;
  for (const m of mathIn(s)) {
    const a = /^([a-zAB])=(.+)$/.exec(m);
    if (!a || a[2].includes('=')) continue;
    const v = val(a[2], env);
    if (v !== null && !/[a-z]/.test(a[2])) {
      env[a[1]] = v;
      set = true;
    }
  }
  for (const m of mathIn(s)) {
    if (!m.includes('=')) continue;
    const vs = chainOf(m, env);
    if (vs.some((v) => v === null)) continue;
    for (const v of vs) assert.ok(near(v!, vs[0]!), `${where}：「${m}」がまちがい（${s}）`);
    n++;
  }
  /* 「$3x+2x$ は $10$、$5x$ も $10$ で」 */
  if (set)
    for (const m of s.matchAll(/\$([^$=]+)\$ (?:は|も) \$(-?[0-9.]+|-?\[[0-9]+\/[0-9]+\])\$/g)) {
      const [a, b] = [val(m[1], env), val(m[2], env)];
      if (a === null || b === null) continue;
      assert.ok(near(a, b), `${where}：「${m[1]} は ${m[2]}」がまちがい（${s}）`);
      n++;
    }
  return n;
}
/** 「なぜ？」の中の式。calc の行は、前の行と等しい。□ のある等式は、同じ □ になる */
function checkBlock(b: WhyBlock, env: Env, where: string): void {
  if ('text' in b && b.text) checkText(b.text, env, where);
  if ('note' in b) checkText(b.note as string | undefined, env, where);
  if (!('lines' in b) || !b.lines) return;
  let last: number | null = null,
    box: number | null = null;
  for (const l of b.lines as Line[]) {
    if (l.kind === 'text') continue;
    if (l.kind === 'eq') {
      const f = (q: number): number => val(l.L, { ...env, BOX: q })! - val(l.R, { ...env, BOX: q })!;
      const r = -f(0) / (f(1) - f(0));
      assert.ok(box === null || near(box, r), `${where}：□ の値が変わった`);
      box = r;
      continue;
    }
    const t = js(l.R as M);
    if (t === null) continue;
    const vs = t.split('=').map((p) => valJs(p, env));
    if (vs.some((v) => v === null)) continue;
    for (const v of vs) assert.ok(near(v!, vs[0]!), `${where}：なぜ？ の中の ＝`);
    if (l.kind === 'calc') assert.ok(last !== null && near(last, vs[0]!), `${where}：なぜ？ の途中で、値が変わった`);
    last = vs[0];
  }
}
/** $…$ だけの選択肢 */
const only = (a: string): string | null => /^\$([^$]+)\$$/.exec(a)?.[1] ?? null;
function checkQuiz(q: Quiz, env: Env, env2: Env, where: string): void {
  /* 一言の中の「＝」も、正しい式だけ */
  for (const s of [q.q, q.good, ...q.ng.map((x) => x.why)]) checkText(s, env, `${where} 問い「${q.q}」`);
  const ok = only(q.ok);
  if (!ok) return;
  const v = val(ok, env),
    v2 = val(ok, env2);
  if (v === null || v2 === null) return;
  /* 「$…$ を計算すると、どれ？」「$…$ のかっこをはずすと？」は、その式と同じ値になる */
  const src = /^\$([^$]+)\$ (?:を計算すると|のかっこをはずすと|は、どう書ける|は、どう書く)/.exec(q.q ?? '')?.[1];
  if (src) {
    const w = val(src, env);
    assert.ok(w !== null && near(w, v), `${where}：問い「${q.q}」の正解 ${ok}`);
  }
  for (const n of q.ng) {
    const a = only(n.a);
    if (!a) continue;
    const w = val(a, env),
      w2 = val(a, env2);
    if (w === null || w2 === null) continue;
    assert.ok(!(near(w, v) && near(w2, v2)), `${where}：問い「${q.q}」のまちがい ${a} が、正解 ${ok} と同じ値`);
  }
}
/** 1つの問題を、すみずみまで調べる */
function checkAll(sol: KitSolution, v: Vals, where: string): void {
  const env = envOf(v, ENV),
    env2 = envOf(v, X2);
  const rows = checkRows(sol, env, where);
  checkRows(sol, env2, where);
  if (v.k !== 'pick') assert.ok(rows >= 2, `${where}：値を調べられた行が少ない（${rows}）`);
  checkText(sol.check, env, where);
  for (const s of sol.S) {
    checkText(s.desc, env, where);
    if (!s.why) continue;
    checkText(s.why.rule, env, where);
    checkText(s.why.warn, env, where);
    /* 「なぜ、$3x-x$ は $2x$ になるの？」 */
    const t = /^なぜ、\$([^$]+)\$ は \$([^$]+)\$ (?:になるの|なの)/.exec(s.why.title);
    if (t) assert.ok(near(val(t[1], env)!, val(t[2], env)!), `${where}：${s.why.title}`);
    s.why.blocks.forEach((b) => checkBlock(b, env, `${where} なぜ？「${s.why!.title}」`));
  }
  for (const g of sol.G) {
    checkText(g.goal, env, where);
    checkText(g.desc, env, where);
    g.quiz?.forEach((q) => checkQuiz(q, env, env2, where));
  }
}

/* ---- 答え ---- */

/** 出題と、入力の画面の例を、ぜんぶ集める */
function* everything(n?: number, seed?: string): Generator<{ v: Vals; sol: KitSolution; code: string; lv: number }> {
  for (const lv of [1, 2, 3, 4]) for (const m of problems(theme, lv, n, seed)) yield { ...m, lv };
  for (const k of theme.kinds) for (const v of k.ex) yield { v, sol: theme.solve(theme.read(v)), code: `例 ${k.k} ${v.f.map(nodesStr).join(' | ')}`, lv: 0 };
}

test('expression：計算の答えが、文字に数を入れた計算と合う', () => {
  let n = 0;
  for (const { v, sol, code } of everything()) {
    if (v.k === 'terms' || v.k === 'pick') continue;
    const a = mathIn(sol.answer).map((s) => splitEq(s).pop()!);
    assert.ok(a.length >= 1, `?q=${code}：答えに式が無い`);
    for (const env of [ENV, X2]) {
      const w = want(v, env);
      /* 「でもよい」の、べつの書き方も調べる */
      for (const s of a) {
        const g = val(s, env);
        assert.ok(g !== null && near(g, w), `?q=${code}：答え ${s} = ${g}、正しくは ${w}`);
      }
    }
    n++;
  }
  assert.ok(n > 150);
});

test('expression：答えは、これ以上まとめられない形になっている', () => {
  for (const { v, sol, code } of everything()) {
    if (v.k === 'terms' || v.k === 'pick') continue;
    const s = splitEq(mathIn(sol.answer)[0]).pop()!;
    /* 1つの分数なら分子を見る。（ ）が残っていない・同じ文字が2回出てこない・数の項は1つ */
    const top = /^-?\[(.+)\/\d+\]$/.exec(s)?.[1] ?? s;
    assert.ok(!/[()×÷]/.test(s), `?q=${code}：${s} に、まだ計算が残っている`);
    if (top.includes('[')) continue;
    for (const l of new Set(top.match(/[a-z]/g) ?? [])) assert.equal(top.split(l).length - 1, 1, `?q=${code}：${s} に $${l}$ の項が2つある`);
    assert.ok((top.match(/(^|[+-])[0-9.]+(?=$|[+-])/g) ?? []).length <= 1, `?q=${code}：${s} に数の項が2つある`);
    assert.ok(!/(^|[^0-9.])1[a-z]/.test(s), `?q=${code}：${s} の 1 がはぶかれていない`);
  }
});

test('expression：項と係数が正しい', () => {
  let n = 0;
  for (const { v, sol, code } of everything(200, 'terms')) {
    if (v.k !== 'terms') continue;
    n++;
    const [ts, cs, kind] = sol.answer.split('\n');
    const terms = mathIn(ts);
    /* 項を全部たすと、もとの式 */
    for (const env of [ENV, X2]) assert.ok(near(terms.reduce((a, t) => a + val(t, env)!, 0), want(v, env)), `?q=${code}`);
    /* 係数：項の値 ÷ 文字の部分の値（文字に 1 を入れた値と同じ） */
    const one: Env = { ...ENV, ...Object.fromEntries([...'abcdefghijklmnopqrstuvwxyz'].map((l) => [l, 1])) };
    const pairs = mathIn(cs);
    assert.equal(pairs.length, terms.filter((t) => /[a-z]/.test(t)).length * 2, `?q=${code}`);
    for (let i = 0; i < pairs.length; i += 2) assert.ok(near(val(pairs[i], one)!, val(pairs[i + 1])!), `?q=${code}：${pairs[i]} の係数`);
    assert.equal(kind, F(v, 0).includes('^') ? '一次式ではない' : '一次式である', `?q=${code}`);
  }
  assert.ok(n >= 15, `項と係数の問題が少ない（${n}）`);
});

test('expression：一次式の見分けが正しい', () => {
  /* 一次式は、x を同じだけふやすと、値も同じだけ変わる（変わらない式は、数だけの式） */
  const isLinear = (s: string): boolean => {
    const l = /[a-z]/.exec(s)?.[0];
    if (!l) return false;
    const f = (x: number): number | null => val(s, { ...ENV, [l]: x });
    const [a, b, c, z] = [f(1.5), f(2.5), f(3.5), f(0)];
    return a !== null && b !== null && c !== null && z !== null && near(b - a, c - b) && !near(a, b);
  };
  let n = 0;
  for (const { v, sol, code } of everything(200, 'pick')) {
    if (v.k !== 'pick') continue;
    n++;
    const ok = [0, 1, 2, 3].filter((i) => isLinear(F(v, i))).map((i) => 'アイウエ'[i]);
    assert.equal(sol.answer, ok.length ? `一次式は ${ok.join('、')}` : '一次式は、1つも無い', `?q=${code}`);
  }
  assert.ok(n >= 10, `一次式を選ぶ問題が少ない（${n}）`);
});

/* ---- たしかめ ---- */

test('expression：たしかめの「もとの式」と「答え」は、同じ数を入れた、ほんとうの値', () => {
  let n = 0;
  for (const { v, sol, code } of everything()) {
    if (v.k === 'terms' || v.k === 'pick' || v.k === 'miss') continue;
    const c = sol.check ?? '';
    /* 文の中の「$x=2$」を集める。A、B、□ は、式から出した値 */
    const env: Env = { ...ENV };
    for (const m of mathIn(c)) {
      const a = /^([a-z])=(-?\d+)$/.exec(m);
      if (a) env[a[1]] = Number(a[2]);
    }
    const w = v.k === 'back' ? val(F(v, 1), env)! : want(v, env);
    const ends = [...c.matchAll(/^(もとの式|答え|左|右)(?:：|の値は )(.+)$/gm)];
    for (const [, name, rest] of ends) {
      const last = mathIn(rest).at(-1)!;
      const g = val(splitEq(last).pop()!, env);
      assert.ok(g !== null && near(g, w), `?q=${code}：たしかめの「${name}」が ${last}、正しくは ${w}`);
      n++;
    }
    /* 「どんな数を入れても、いつも 0 になる」のほかは、2つの値をくらべている */
    assert.ok(ends.length >= (v.k === 'two' || v.k === 'ab' ? 1 : 2) || /いつも|もう一度/.test(c), `?q=${code}：${c}`);
  }
  assert.ok(n > 300);
});

/* ---- 途中の行と、文と、問い ---- */

test('expression：途中のどの行も値が変わらず、文の中の式と、問いの選択肢も正しい', () => {
  for (const { v, sol, code } of everything()) checkAll(sol, v, `?q=${code}`);
});

test('expression：どのレベルでも、やってみるの問いが、続けて出てくる', () => {
  for (const lv of [1, 2, 3, 4]) {
    let g = 0,
      q = 0;
    for (const { sol } of problems(theme, lv)) {
      g += sol.G.length - 1;
      q += sol.G.filter((x) => x.quiz?.length).length;
    }
    assert.ok(q / g > 0.7, `レベル${lv}：問いのあるまとまりが少ない（${q}/${g}）`);
  }
});

/* ---- いろいろな式 ---- */

const ANSWERS: readonly (readonly [string, string])[] = [
  ['3x-5+2x+4', '5x-1'],
  ['5x-x', '4x'],
  ['x-5x', '-4x'],
  ['3a-2b-a+5b', '2a+3b'],
  ['4-x+3x-9', '2x-5'],
  /* 0 になる・項が消える */
  ['x-x', '0'],
  ['3x-3x+2', '2'],
  ['2x+3-2x-3', '0'],
  ['2x+3-x-3', 'x'],
  ['(3x+1)-(3x+1)', '0'],
  ['0×(2x-1)', '0'],
  ['0x+3x', '3x'],
  ['[x+1/2]-[x+1/2]', '0'],
  /* はじめから、いちばん簡単な形 */
  ['3x+2', '3x+2'],
  ['2x-3y', '2x-3y'],
  ['[x/2]+3', '[x/2]+3'],
  ['[2x-1/3]', '[2x-1/3]'],
  /* 書き方をととのえる */
  ['1x+2x', '3x'],
  ['x×3+2x', '5x'],
  ['[6x/3]+x', '3x'],
  ['+3x-2x', 'x'],
  /* 小数・分数の係数 */
  ['0.5x-1.2x', '-0.7x'],
  ['1.5x+0.5x', '2x'],
  ['[1/2]x+0.5x', 'x'],
  ['[2/3]x-[1/2]x+[1/4]', '[1/6]x+[1/4]'],
  ['[1/2]x-[3/2]x', '-x'],
  /* かっこ */
  ['-(2x-3)', '-2x+3'],
  ['5x-(-3x)', '8x'],
  ['-(-3x)+2x', '5x'],
  ['(3x+4)-(x-5)', '2x+9'],
  ['((x+1))+2', 'x+3'],
  ['5x-(3x-2(x-1))', '4x-2'],
  /* かける・わる */
  ['3x×(-4)', '-12x'],
  ['12x÷(-4)', '-3x'],
  ['8x÷[2/3]', '12x'],
  ['x÷3', '[x/3]'],
  ['6x÷4', '[3x/2]'],
  ['2×3x×4', '24x'],
  ['2(3x)', '6x'],
  ['-2(3x-5)', '-6x+10'],
  ['3(x+1)×2', '6x+6'],
  ['(9x-6)÷3', '3x-2'],
  ['(9x-6)÷(-3)', '-3x+2'],
  ['(4x-6)÷[2/3]', '6x-9'],
  ['(4x-6)÷4', '[2x-3/2]'],
  ['0.3(2x-5)', '0.6x-1.5'],
  ['(0.6x-0.9)÷0.3', '2x-3'],
  ['0.6x÷3', '0.2x'],
  ['0.6x÷(-3)', '-0.2x'],
  ['7x÷3.5', '2x'],
  ['2×3x÷0.5', '12x'],
  ['x÷0.5×2', '4x'],
  ['x÷0.5÷2', 'x'],
  ['2×3+4x', '6+4x'],
  ['2×3+4x-1', '4x+5'],
  /* いろいろな計算 */
  ['2(3x-1)-3(x-4)', '3x+10'],
  ['2(x+2y)-3(x-y)', '-x+7y'],
  ['[1/2](4x-6)+[2/3](6x+3)', '6x-1'],
  ['[2x-1/3]-[x+2/4]', '[5x-10/12]'],
  ['[x+1/2]-[x-3/3]', '[x+9/6]'],
  ['x-[x-3/2]', '[x+3/2]'],
  ['[x/2]+[x/3]', '[5x/6]'],
  ['[6x-9/3]', '2x-3'],
  ['[4x-6/8]', '[2x-3/4]'],
  ['12×[3x-1/4]', '9x-3'],
  ['[2x-1/3]×6', '4x-2'],
  ['[x+1/2]+[x-1/2]', 'x'],
  /* 教科書にはあまり無いが、打てる形：分子がまとめられる・分子に（ ）がある・分母が 1・0 の項 */
  ['[a+5a/3]+1', '2a+1'],
  ['[2(3x+1)/2]', '3x+1'],
  ['[4(x+1)/6]', '[2(x+1)/3]'],
  ['[-3(x+1)/6]', '-[x+1/2]'],
  ['[x+2x/3]×2', '2x'],
  ['[3(11b+3b)/3]+8y×9', '14b+72y'],
  ['3-[2a+1/1]', '-2a+2'],
  ['-0a+3a', '3a'],
];
test('expression：いろいろな式が、正しく解ける', () => {
  for (const [s, a] of ANSWERS) {
    const sol = solveOf(theme, 'calc', [s]);
    assert.equal(mathIn(sol.answer)[0], a, s);
    checkAll(sol, vals('calc', [s]), s);
  }
});

test('expression：2つの式・逆に考える型の、特別な場合', () => {
  const cases: [string, (string | number)[], string[], string][] = [
    ['two', ['3x+4', 'x-5'], ['sub', 'row'], '2x+9'],
    ['two', ['3x+4', 'x-5'], ['sub', 'col'], '2x+9'],
    ['two', ['3x+4', 'x-5'], ['rsub', 'col'], '-2x-9'],
    ['two', ['3x', 'x-5'], ['sub', 'col'], '2x+5'],
    ['two', ['3x+4', '4'], ['sub', 'col'], '3x'],
    ['two', ['2x-3', '2x-3'], ['sub', 'col'], '0'],
    ['two', ['2x-3', '2x-3'], ['sub', 'row'], '0'],
    ['two', ['a+b-1', '2a-3b'], ['add', 'col'], '3a-2b-1'],
    ['two', ['5', '2x+3'], ['sub', 'row'], '-2x+2'],
    ['two', ['-x', '-3x'], ['sub', 'row'], '2x'],
    ['ab', ['3x-1', 'x-4', 2, 3], ['sub'], '3x+10'],
    ['ab', ['x+2', '2x-3', '', 4], ['add'], '9x-10'],
    ['ab', ['x+2', '2x-3', -1, ''], ['sub'], '-3x+1'],
    ['ab', ['2x-4', '3x+6', '[1/2]', '[1/3]'], ['add'], '2x'],
    ['ab', ['x', '2x', 3, 2], ['sub'], '-x'],
    ['back', ['2x-3', '5x+1'], ['add'], '□=3x+4'],
    ['back', ['2x-3', '5x+1'], ['sub'], '□=7x-2'],
    ['back', ['2x-3', '2x-3'], ['add'], '□=0'],
    ['back', ['4', '3x+4'], ['add'], '□=3x'],
    ['miss', ['3x-2', '5x+4'], ['add'], '11x'],
    ['miss', ['x+5', '4x-1'], ['sub'], '2x-11'],
    ['miss', ['-3x', 'x+2'], ['add'], '-5x+2'],
    ['back', ['[1/2]x-1', '2x+3'], ['add'], '□=[3/2]x+4'],
    ['back', ['x+1', '-3'], ['sub'], '□=x-2'],
    ['miss', ['0.5x', 'x-1'], ['add'], '2x-1'],
  ];
  for (const [k, f, o, a] of cases) {
    const at = `${k} ${f.join(' | ')} ${o.join()}`,
      sol = solveOf(theme, k, f, o);
    assert.equal(mathIn(sol.answer)[0], a, at);
    checkAll(sol, vals(k, f, o), at);
  }
});

test('expression：項と係数・一次式を選ぶ型の、特別な場合', () => {
  const ans = (s: string): string => solveOf(theme, 'terms', [s]).answer.replace(/\n/g, '／');
  assert.equal(ans('-x+2'), '項は $-x$、$2$／$-x$ の係数は $-1$／一次式である');
  assert.equal(ans('[x/3]-4'), '項は $[x/3]$、$-4$／$[x/3]$ の係数は $[1/3]$／一次式である');
  assert.equal(ans('x^2-4x+1'), '項は $x^{2}$、$-4x$、$1$／係数は、$x^{2}$ が $1$、$-4x$ が $-4$／一次式ではない');
  assert.equal(ans('7x'), '項は $7x$／$7x$ の係数は $7$／一次式である');
  assert.equal(solveOf(theme, 'pick', ['7', 'x^2', '[3/x]', '2(x+1)']).answer, '一次式は エ');
  assert.equal(solveOf(theme, 'pick', ['7', 'x^2', '[3/x]', '5']).answer, '一次式は、1つも無い');
  /* 計算すると文字が消える式（0x、x−x＋1）も、わけを説明して、一次式ではないとする */
  const v = vals('pick', ['0x+3', 'x-x+1', 'x^2-x^2+x', '0x']),
    sol = theme.solve(theme.read(v));
  assert.equal(sol.answer, '一次式は ウ');
  assert.ok(sol.G.some((g) => g.desc?.includes('$3$ で、文字の項が残らない')));
  assert.deepEqual(lintVals(theme, v).problems, []);
  /* 係数の問いの一言が、答えを言ってしまわない */
  for (const s of ['x+2', '-x+2', '[x/3]-4', '-[2x/5]+1'])
    for (const g of solveOf(theme, 'terms', [s]).G)
      for (const q of g.quiz ?? []) if (/の係数は、どれ/.test(q.q ?? '')) for (const n of q.ng) assert.ok(!n.why.includes(q.ok), `${s}：${n.why}`);
});

/* ---- 解けない入力 ---- */

test('expression：解けない入力は、画面に出せる文で断る', () => {
  for (const [s, part] of [
    ['', '空です'],
    ['5', '文字'],
    ['3+4', '文字'],
    ['3x', '項が1つだけ'],
    ['3x+', ''],
    ['(2x+1', ''],
    ['x^2+x', '中2'],
    ['x×x+1', '中2'],
    ['2x×3y', '中2'],
    ['x(x+1)', '中2'],
    ['3x÷0', '0'],
    ['(x+1)÷0', '0'],
    ['6÷x', '÷'],
    ['[3/x]+1', '分母'],
    ['[x/0]+1', ''],
    ['a+b+c+d', '3種類'],
    ['x+1+x+2+x+3+x+4+x+5+x+6+x+7+x+8', '長'],
    /* 何がだめかだけでなく、どうすればよいかも書く */
    ['3x÷0+1', '0 でない数にしてください'],
    ['[x+1/0]', '0 でない数にしてください'],
    ['2(x+1', '入れてください'],
    ['3x+', '入れてください'],
    ['2x+3=5', '= の無い式'],
  ] as const)
    throwsUser(theme, 'calc', [s], [], part || undefined);
  throwsUser(theme, 'two', ['', 'x+1'], ['add', 'row'], 'A が空');
  throwsUser(theme, 'two', ['3', '4'], ['add', 'row'], '文字');
  throwsUser(theme, 'two', ['2(x+1)', 'x'], ['sub', 'col'], 'たてに');
  throwsUser(theme, 'ab', ['x+1', 'x+2', '0', '3'], ['add']);
  throwsUser(theme, 'ab', ['x+1', 'x+2', '2', '-3'], ['add'], '正の数');
  throwsUser(theme, 'terms', ['7'], [], '文字');
  throwsUser(theme, 'terms', ['2(x+1)'], [], 'かっこ');
  throwsUser(theme, 'terms', ['[3/x]+1'], [], '分母');
  throwsUser(theme, 'pick', ['1', '2', '3', '4'], [], '文字');
  throwsUser(theme, 'pick', ['x+1', '', 'x', '4'], [], '空');
  throwsUser(theme, 'back', ['x+1', ''], ['add'], '空');
  throwsUser(theme, 'miss', ['3', '4'], ['add'], '文字');
});

/* ---- でたらめに打った式 ---- */

/** 人が打ちそうな、でたらめな式。数・小数・分数・かっこ・÷・入れ子を、まぜて作る */
function wild(t: Tools): Vals {
  const l = t.pick(['x', 'x', 'x', 'a', 'y']);
  const num = (): string => t.pick([String(t.ri(0, 12)), String(t.ri(1, 9)), `${t.ri(0, 9)}.${t.ri(1, 9)}`, `[${t.ri(1, 9)}/${t.ri(1, 9)}]`]);
  const item = (): string => t.pick([`${num()}${l}`, l, num(), `[${l}/${t.ri(1, 9)}]`, `${t.ri(2, 9)}${t.pick(['x', 'y', 'a'])}`]);
  const sum = (): string => (t.chance(0.15) ? '-' : '') + Array.from({ length: t.ri(1, 3) }, (_, i) => (i ? t.pick(['+', '-']) : '') + item()).join('');
  const chunk = (): string =>
    t.pick([item, item, () => `(${sum()})`, () => `${num()}(${sum()})`, () => `(${sum()})×${t.chance(0.3) ? `(-${num()})` : num()}`, () => `(${sum()})÷${num()}`, () => `[${sum()}/${t.ri(1, 12)}]`, () => `${num()}×[${sum()}/${t.ri(1, 9)}]`, () => `${item()}÷${num()}`, () => `(${item()}-${num()}(${sum()}))`])();
  const expr = (): string => Array.from({ length: t.ri(1, 3) }, (_, i) => (i ? t.pick(['+', '-']) : '') + chunk()).join('');
  const r = t.rng();
  if (r < 0.7) return vals('calc', [expr()]);
  if (r < 0.8) return vals('two', [sum(), sum()], [t.pick(['add', 'sub', 'rsub']), t.pick(['row', 'col'])]);
  if (r < 0.88) return vals('ab', [sum(), sum(), t.chance(0.2) ? '' : num(), num()], [t.pick(['add', 'sub'])]);
  return vals(t.pick(['back', 'miss']), [sum(), sum()], [t.pick(['add', 'sub'])]);
}
test('expression：長い小数や分数がならんでも、画面に入る', () => {
  for (const s of ['(2x)÷3+8x÷3-3.2(-3a-1x-[x/3])', '2.7+3.2x-[[9x/5]+[8x/9]/10]-1(-2.7x+0x)', '([7/8]-x-5x)-(1.8-5(x+3y+6a))']) {
    const v = vals('calc', [s]);
    checkAll(theme.solve(theme.read(v)), v, s);
    assert.deepEqual(lintVals(theme, v).problems, [], s);
  }
});
test('expression：でたらめに打った式も、正しく解けるか、画面に出せる文で断る', () => {
  let ok = 0,
    no = 0;
  for (let i = 0; i < (process.env.FULL ? 4000 : 300); i++) {
    const v = wild(makeTools(seeded(`wild/${i}`))),
      at = `${v.k} ${v.o.join()} ${v.f.map(nodesStr).join(' | ')}`;
    let sol: KitSolution;
    try {
      sol = theme.solve(theme.read(v));
    } catch (e) {
      /* 断るときは、画面に出せる文（UserError）だけ */
      assert.ok(e instanceof UserError, `${at}：${String(e)}`);
      no++;
      continue;
    }
    ok++;
    const a = splitEq(mathIn(sol.answer)[0]).pop()!;
    for (const env of [ENV, X2]) assert.ok(near(val(a, env)!, want(v, env)), `${at}：答え ${a}`);
    checkAll(sol, v, at);
    assert.deepEqual(lintVals(theme, v).problems, [], at);
  }
  assert.ok(ok > 180 && no > 0, `解けた ${ok}、断った ${no}`);
});

/* ---- 図とまとめ ---- */

test('expression：ほとんどの問題に、1手ごとに動く図がある', () => {
  for (const lv of [1, 2, 3, 4]) {
    let fig = 0,
      n = 0,
      still = 0;
    for (const { sol, code } of problems(theme, lv)) {
      n++;
      if (!sol.S[0].fig) {
        /* はじめに無い図が、途中から出てこない（表示の場所が、がくっと動くから） */
        assert.ok(sol.S.every((s) => !s.fig), `?q=${code}：途中から図が出る`);
        continue;
      }
      fig++;
      /* 図が1つも変わらない問題は、動きで伝わらない */
      if (new Set(sol.S.map((s) => JSON.stringify(s.fig?.els))).size < 2) still++;
    }
    assert.ok(fig / n >= 0.95, `レベル${lv}：図のある問題が少ない（${fig}/${n}）`);
    assert.equal(still, 0, `レベル${lv}：図が動かない問題がある`);
  }
});

test('expression：まとめの、動かす図の説明が、いつも正しい', () => {
  let labs = 0;
  for (const p of theme.points) {
    checkText(p.text, ENV, p.title);
    p.lines?.forEach((l) => {
      if (l.kind === 'text' || l.kind === 'eq') return;
      const t = js(l.R as M);
      const vs = t?.split('=').map((q) => valJs(q, ENV)) ?? [];
      if (vs.length > 1 && !vs.includes(null)) for (const v of vs) assert.ok(near(v!, vs[0]!), `${p.title} の式`);
    });
    if (!p.lab) continue;
    labs++;
    /* つまみを、はしからはしまで動かす */
    const go = (i: number, at: Record<string, number>): void => {
      const q = p.lab!.params[i];
      if (!q) {
        const s = p.lab!.say(at);
        const n = checkText(s, { ...ENV, ...at }, p.title);
        assert.ok(n > 0 || s.includes('とき'), `${p.title}：${s}`);
        assert.deepEqual(sceneProblems(p.lab!.scene(at)), [], p.title);
        return;
      }
      for (let v = q.min; v <= q.max + 1e-9; v += q.step) go(i + 1, { ...at, [q.id]: v });
    };
    go(0, {});
  }
  assert.ok(labs >= 3);
});

/* ---- 共通の部品 fracexp.ts ---- */

test('fracexp：分数の式の和・差。文字が2つ以上でも、どの行も値が変わらない', () => {
  for (const [s, a, split] of [
    /* ファイルの先頭に書いた例 */
    ['[2x-y/3]-[x+3y/2]', '[x-11y/6]', '[1/6]x-[11/6]y'],
    ['[2x-1/3]-[x+2/4]', '[5x-10/12]', '[5/12]x-[5/6]'],
    ['x-[x-3/2]', '[x+3/2]', '[1/2]x+[3/2]'],
    ['[x/2]+[y/3]-1', '[3x+2y-6/6]', '[1/2]x+[1/3]y-1'],
    ['2(x-1)-[x+3/2]', '[3x-7/2]', '[3/2]x-[7/2]'],
    ['[1/2](3x-1)-[2/3](x+4)', '[5x-19/6]', '[5/6]x-[19/6]'],
    /* 文字が3つ・項が3つ・0 になる・約分して分数でなくなる・負の項だけが残る */
    ['[a-b/2]+[b-c/3]-[c-a/6]', '[4a-b-3c/6]', '[2/3]a-[1/6]b-[1/2]c'],
    ['[x+y/2]-[x-y/3]+[x/6]', '[2x+5y/6]', '[1/3]x+[5/6]y'],
    ['[x-y/2]-[x-y/2]', '0', '0'],
    ['[3x+y/2]+[x-y/2]', '2x', '2x'],
    ['[x/3]-[x/2]', '-[x/6]', '-[1/6]x'],
    ['[1/2]([1/3]x-y)-[x/4]', undefined, undefined],
  ] as const)
    for (const o of ['plain', 'fine', 'pic'] as const) {
      const its = itemsOf(s),
        b = steps(),
        pic = o === 'pic' ? fracPic(its) : null;
      b.start(calc0(fracCards(its)), { ...(pic ? { fig: pic.first } : {}) });
      const r = fracSum(b, its, { line: calc, ...(o === 'fine' ? { fine: true } : {}), ...(pic ? { pic } : {}) });
      const sol = b.done({ answer: `$${r.mx}$` });
      const where = `fracSum ${s}（${o}）`;
      assert.ok(checkRows(sol, ENV, where) >= 2 && checkRows(sol, X2, where) >= 2, where);
      assert.ok(near(val(r.mx)!, val(s)!) && near(val(r.split)!, val(s)!), `${where}：答え ${r.mx}`);
      if (a !== undefined) assert.deepEqual([r.mx, r.split], [a, split], where);
      if (pic) for (const x of sol.S) assert.deepEqual(sceneProblems(x.fig!), [], where);
      for (const g of sol.G) g.quiz?.forEach((q) => checkQuiz(q, ENV, X2, where));
      for (const x of sol.S) x.why?.blocks.forEach((w) => checkBlock(w, ENV, where));
    }
});

test('fracexp：係数が分数の項をまとめる', () => {
  for (const [s, a] of [
    ['[2/3]x-[1/2]x+[1/4]', '[1/6]x+[1/4]'],
    ['[1/2]a+[1/3]b-[1/4]a+[1/6]b', '[1/4]a+[1/2]b'],
    ['[1/2]x+[1/2]x', 'x'],
    ['[1/3]x-[1/3]x', '0'],
    ['[3/4]x-x', '-[1/4]x'],
    ['3x-5+2x', '5x-5'],
  ] as const) {
    const ts = termsOf(s),
      b = steps();
    b.start(calc0(s));
    const r = collectFrac(b, ts, { line: calc });
    const mxs = r.map((t, i) => (i && t.c.n > 0 ? '+' : '') + termText(t)).join('');
    const sol = b.done({ answer: `$${mxs}$` });
    assert.equal(mxs, a, s);
    assert.ok(checkRows(sol, ENV, s) >= 2 && checkRows(sol, X2, s) >= 2, s);
  }
  /* 図にできるのは、同じ文字の項だけのとき */
  assert.ok(coefPic(termsOf('[1/2]x+[1/3]x')));
  assert.equal(coefPic(termsOf('[1/2]x+[1/3]y')), null);
  assert.equal(coefPic(termsOf('2x+3x')), null);
});
/** 項を記法で書く（テストのための、かんたんな書き方） */
function termText(t: { c: { n: number; d: number }; m: Record<string, number> }): string {
  const l = Object.keys(t.m).join(''),
    a = Math.abs(t.c.n),
    n = t.c.d === 1 ? (a === 1 && l ? '' : String(a)) : `[${a}/${t.c.d}]`;
  return `${t.c.n < 0 ? '-' : ''}${n}${l}`;
}

test('fracexp：数 × 分数の式', () => {
  for (const [n, s, after, a] of [
    [12, '[3x-1/4]', false, '3(3x-1)'],
    [6, '[2x-y/3]', true, '2(2x-y)'],
    [6, '[x-1/4]', false, '[3(x-1)/2]'],
    [-4, '[a+2b/2]', false, '-2(a+2b)'],
    [5, '[x-2y/3]', false, '[5(x-2y)/3]'],
  ] as const) {
    const [g] = itemsOf(s) as Group[],
      b = steps(),
      k = n < 0 ? `(${n})` : String(n);
    b.start(calc0(after ? `${s}×${k}` : `${k}×${s}`));
    const r = timesFrac(b, n, g, { line: calc, after });
    const sol = b.done({ answer: '' });
    assert.ok(checkRows(sol, ENV, s) >= 2 && checkRows(sol, X2, s) >= 2, s);
    assert.ok(near(val(a)!, n * val(s)!), `${n}×${s} の答えの例がまちがい`);
    /* 返り値の、かっこの前の数：'[3(x-1)/2]' なら 3/2 */
    const k0 = Number(/\d+/.exec(a)![0]) * (a.startsWith('-') ? -1 : 1),
      d0 = Number(/\/(\d+)\]$/.exec(a)?.[1] ?? 1);
    assert.deepEqual([r.c.n, r.c.d], [k0, d0], `${n}×${s}`);
  }
});

test('fracexp：図にできない式は、null を返す（例外にしない）', () => {
  for (const s of ['x-1', '[x/25]+[x/2]', '[x/2]+[x/3]+[x/4]+[x/5]', '[1/2]([1/3]x-1)-[x/4]']) assert.equal(fracPic(itemsOf(s)), null, s);
  const p = pickEnv(['x', 'y'], (e) => Q(e.x.n + e.y.n));
  assert.ok(p && p.env.x.n !== p.env.y.n);
});
