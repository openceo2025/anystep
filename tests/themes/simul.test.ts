/* 連立方程式：答えを、解き方とは別の方法で確かめる。
 *   ・打った式を JavaScript の式に直し、答えの値を入れて「左辺＝右辺」になるかを見る（エンジンの計算は使わない）
 *   ・「解はない」「無数にある」は、2つの式の係数の比を、数で調べる
 *   ・自然数の解・解えらび・解かどうかは、しらみつぶしに数を入れて調べる
 *   ・途中のどの行の式も、答えの値を入れると成り立つかを見る
 * あわせて、ほかの単元も使う共通の手 src/kit/simul.ts を、いろいろな形の式でためす。 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Q } from '../../src/core/rational.ts';
import { UserError } from '../../src/core/step.ts';
import { sceneProblems } from '../../src/figure/scene.ts';
import { term1 } from '../../src/kit/algebra.ts';
import { steps } from '../../src/kit/build.ts';
import { lintSolution, lintVals } from '../../src/kit/lint.ts';
import { lineText } from '../../src/kit/line.ts';
import { makeTools, seeded } from '../../src/kit/rng.ts';
import { Simul, balance, plugMx, ptMx, twoLines, type EqSrc, type SimulMethod, type SimulSolveOpt, type SimulView } from '../../src/kit/simul.ts';
import type { KitSolution } from '../../src/kit/theme.ts';
import { nodesStr, vals, type Vals } from '../../src/kit/vals.ts';
import { mx, plain } from '../../src/math/m.ts';
import { theme } from '../../src/steps/simul/theme.ts';
import { checkTheme, mathIn, problems, solveOf, throwsUser } from '../theme-kit.ts';

checkTheme(theme);

/* ---- 別の計算の道具 ---- */

type Env = Record<string, number>;
/** 式（記法でも、画面に出る文字でもよい）に値を入れて、JavaScript で計算する */
function js(src: string, env: Env = {}): number {
  let c = made.get(src);
  if (!c) {
    let t = src.replace(/[−－]/g, '-').replace(/×/g, '*').replace(/÷/g, '/').replace(/[\s\\"]/g, '');
    /* 分数 [a/b] は、中に分数が無いものから順に (a)/(b) に直す */
    for (let k = 0; k < 6 && t.includes('['); k++) t = t.replace(/\[([^[\]]*)\/([^[\]/]*)\]/g, '(($1)/($2))');
    t = t.replace(/(\d|\)|[a-zXY])(?=[a-zXY(])/g, '$1*').replace(/\)(?=\d)/g, ')*');
    assert.match(t, /^[-+*/().\da-zXY]+$/, `計算できない式：${src}`);
    const vs = [...new Set(t.match(/[a-zXY]/g) ?? [])];
    c = { vs, f: new Function(...vs, `return (${t.replace(/--/g, '- -')});`) as (...x: number[]) => number };
    made.set(src, c);
  }
  for (const v of c.vs) assert.ok(v in env, `値の無い文字 ${v}：${src}`);
  return c.f(...c.vs.map((v) => env[v]));
}
/** 同じ式は、1回だけ組み立てる（時間がかかるので） */
const made = new Map<string, { vs: string[]; f: (...x: number[]) => number }>();
const near = (a: number, b: number): boolean => Math.abs(a - b) < 1e-7 * (1 + Math.abs(a) + Math.abs(b));
/** 「左辺＝右辺」に値を入れて、成り立つか */
const holds = (eq: string, env: Env): boolean => {
  const [L, R] = eq.split('=');
  return near(js(L, env), js(R, env));
};
/** ax+by=c の a・b・c を、数を入れて読みとる */
const coefs = (eq: string): [number, number, number] => {
  const [L, R] = eq.split('='),
    f = (x: number, y: number): number => js(L, { x, y }) - js(R, { x, y });
  const c = f(0, 0);
  return [f(1, 0) - c, f(0, 1) - c, -c];
};
/** 2つの式の解（1組に決まらなければ null と、その理由） */
function cramer(e1: string, e2: string): { x: number; y: number } | 'none' | 'many' {
  const [a, b, c] = coefs(e1),
    [d, e, f] = coefs(e2),
    D = a * e - b * d;
  if (!near(D, 0)) return { x: (c * e - b * f) / D, y: (a * f - c * d) / D };
  return near(c * e, b * f) && near(a * f, c * d) ? 'many' : 'none';
}
/** 画面で「、」が行の頭に来ないように、句読点とかっこは式の中に入れてある（steps/simul/base.ts の tied）。それを、式の外にもどす */
const loose = (s: string): string => s.replace(/"([、。」）]+)"\$/g, '$$$1').replace(/\$"([（「])"/g, '$1$$');
/** 「$x=4$、$y=2$」→ { x: 4, y: 2 } */
const envOf = (answer: string): Env => {
  const out: Env = {};
  for (const m of mathIn(answer)) {
    const p = m.split('=');
    if (p.length === 2 && /^[a-zXY]$/.test(p[0].replace(/\\/g, ''))) out[p[0].replace(/\\/g, '')] = js(p[1]);
  }
  return out;
};
/** 「$(1, 5)$、$(2, 3)$」→ [[1, 5], [2, 3]] */
const pairsOf = (answer: string): [number, number][] =>
  mathIn(answer).map((m) => {
    const p = /^\((.+), ?(.+)\)$/.exec(m.replace(/""/g, ''));
    assert.ok(p, `組でない：${m}`);
    return [js(p[1]), js(p[2])];
  });
const fields = (v: Vals): string[] => v.f.map((q) => nodesStr(q));

/** 画面に出る行のうち、数だけの等式・答えの文字だけの等式になる所が、答えの値で成り立つか。成り立たない行を返す */
function falseLines(sol: KitSolution, env: Env): string[] {
  const out: string[] = [];
  sol.S.forEach((st, i) => {
    for (const l of st.lines)
      for (const part of lineText(l).split(/[／、\n]/)) {
        const s = part
          .replace(/[①②③④⑤⑥](\s*×\s*\d+)?/g, ' ')
          .replace(/[+−]\)/g, ' ')
          .trim();
        if (!s.includes('=') || /[ぁ-ん一-龥：:≠]/.test(s)) continue;
        const sides = s.split('=').map((q) => q.trim());
        if (sides.some((q) => !q)) continue;
        const vs = sides.map((q) => js(q, env));
        if (vs.some((q) => !near(q, vs[0]))) out.push(`${i + 1}行目「${st.label}」 ${s}`);
      }
  });
  return out;
}

/* ---- 出題の答え ---- */

/** 型ごとの、答えの調べ方。まちがっていれば、その理由を返す */
function wrong(v: Vals, sol: KitSolution): string | null {
  const f = fields(v),
    ans = loose(sol.answer),
    env = envOf(ans);
  const bad = (eqs: string[], e: Env): string | null => eqs.filter((q) => !holds(q, e)).map((q) => `${q} が成り立たない`)[0] ?? null;
  switch (v.k) {
    case 'sys':
    case 'tbl': {
      const r = cramer(f[0], f[1]);
      if (r === 'none') return ans === '解はない' ? null : '解はないはず';
      if (r === 'many') return /無数/.test(ans) ? null : '無数にあるはず';
      return 'x' in env && 'y' in env ? bad(f, env) : '答えに x と y が無い';
    }
    case 'abc': {
      const w = f.map((q) => js(q, env));
      return w.every((q) => near(q, w[0])) ? null : `3つの値が ${w.join()}`;
    }
    case 'ratio': {
      const [p, q, r, s] = f.slice(0, 4).map((z) => js(z, env));
      if (!near(p * s, q * r)) return `比が等しくない ${p}:${q}＝${r}:${s}`;
      return bad([f[4]], env);
    }
    case 'recip':
      return bad(f, env);
    case 'coef':
      return bad(f.slice(0, 2), { ...env, x: js(f[2]), y: js(f[3]) });
    case 'same':
    case 'cond': {
      const free = f.filter((q) => !/[ab]/.test(q)),
        rest = f.filter((q) => /[ab]/.test(q));
      if (free.length !== 2) return 'x と y だけの式が2つでない';
      const r = cramer(free[0], free[1]);
      return typeof r === 'string' ? '先に解く2つの解が決まらない' : bad(rest, { ...env, ...r });
    }
    case 'one': {
      const ps = pairsOf(ans);
      for (const [x, y] of ps) if (!holds(f[0], { x, y })) return `(${x}, ${y}) が成り立たない`;
      if (v.o?.[0] === 'tab') return ps.length >= 5 ? null : '表の組が少ない';
      /* しらみつぶしに数える。いくらでもあるときは、答えにそう書いてあること */
      const lo = v.o?.[0] === 'nat' ? 1 : 0,
        all: string[] = [],
        [a, b, c] = coefs(f[0]);
      for (let x = lo; x <= 200; x++) for (let y = lo; y <= 200; y++) if (near(a * x + b * y, c)) all.push(`${x},${y}`);
      if (/いくらでも/.test(ans)) return all.length > ps.length ? null : 'いくらでもあるわけではない';
      const got = ps.map((p) => p.join()).sort();
      return got.join(' ') === all.sort().join(' ') ? null : `組は ${all.join(' ')} のはず`;
    }
    case 'chk': {
      const ok = f.slice(0, 2).every((q) => holds(q, { x: js(f[2]), y: js(f[3]) }));
      return (ans === '解である') === ok ? null : `正しくは ${ok ? '解である' : '解ではない'}`;
    }
    case 'sel': {
      const hit = f
        .slice(2)
        .map((q) => q.split(',').map((z) => js(z)))
        .map(([x, y], i) => (f.slice(0, 2).every((q) => holds(q, { x, y })) ? 'アイウ'[i] : ''))
        .join('');
      return ans.startsWith(`${hit}（`) && hit.length === 1 ? null : `正しくは ${hit || 'なし'}`;
    }
  }
  return `調べ方を書いていない型 ${v.k}`;
}

/** 途中の行をたしかめるときの、文字の値。式の数で解が決まらない問題（表・組えらびなど）は null */
function valuesOf(v: Vals, sol: KitSolution): Env | null {
  const f = fields(v),
    env = envOf(loose(sol.answer));
  if (['one', 'chk', 'sel', 'tbl'].includes(v.k) || !Object.keys(env).length) return null;
  if (v.k === 'recip') return { ...env, X: 1 / env.x, Y: 1 / env.y };
  if (v.k === 'coef') return { ...env, x: js(f[2]), y: js(f[3]) };
  if (v.k === 'same' || v.k === 'cond') return { ...env, ...(cramer(...(f.filter((q) => !/[ab]/.test(q)) as [string, string])) as Env) };
  return env;
}

/** やってみるの「まちがい」に、正しい式が入っていないこと */
function quizCheck(sol: KitSolution, env: Env, code: string): void {
  for (const g of sol.G)
    for (const q of g.quiz ?? [])
      for (const n of q.ng) {
        const m = mathIn(loose(n.a));
        /* 式が1つだけの選択肢。文字が1つなら、解を入れて成り立つものは、まちがいとはいえない。
         * 文字が2つなら、解が 0 をふくむとき、ぐうぜん成り立つことがある（x−y＝1 と x＋y＝−1）。正解の何倍かになっているかで見る */
        if (m.length !== 1 || loose(n.a) !== `$${m[0]}$` || m[0].split('=').length !== 2) continue;
        /** 文字が2つの式なら、x と y の式に読みかえる（a と b、X と Y も同じに調べる） */
        const two = (e: string): string | null => {
          const vs = [...new Set(e.match(/[abxyXY]/g) ?? [])].sort();
          return vs.length === 2 ? e.replaceAll(vs[0], 'x').replaceAll(vs[1], 'y').replaceAll('\\', '') : null;
        };
        const names = (e: string): string => [...new Set(e.match(/[abxyXY]/g) ?? [])].sort().join('');
        const ok = mathIn(loose(q.ok))[0],
          [t, u] = [two(m[0]), two(ok)];
        if (t) {
          /* 使っている文字がちがえば、別のもの */
          if (!u || names(ok) !== names(m[0])) continue;
          const [p, c] = [coefs(t), coefs(u)];
          const same = near(p[0] * c[1], p[1] * c[0]) && near(p[0] * c[2], p[2] * c[0]) && near(p[1] * c[2], p[2] * c[1]);
          assert.ok(!same, `?q=${code} 「${q.q ?? g.label}」の ${n.a} は、正解と同じ意味`);
          continue;
        }
        /* 「x＝3、y＝−2 を入れると？」は、逆に入れた式が、a の値によってぐうぜん成り立つことがある。手順のまちがいなので、のぞく */
        if (/入れると/.test(q.q ?? '')) continue;
        assert.ok(!holds(m[0], env), `?q=${code} 「${q.q ?? g.label}」の ${n.a} は、正しい式`);
      }
}

test('simul：どのレベルの答えも、途中のどの行も、もとの式と合う', () => {
  const kinds = new Set<string>();
  for (const lv of [1, 2, 3, 4])
    for (const { v, sol, code } of problems(theme, lv, 200)) {
      kinds.add(v.k);
      assert.equal(wrong(v, sol), null, `?q=${code} 答え ${sol.answer}`);
      const env = valuesOf(v, sol);
      if (env) assert.deepEqual(falseLines(sol, env), [], `?q=${code}`);
      if (env) quizCheck(sol, env, code);
    }
  /* 出題に、入力できる型がぜんぶ出てくること */
  assert.deepEqual([...kinds].sort(), theme.kinds.map((k) => k.k).sort());
});

test('simul：入力の例の答えも、もとの式に入れると成り立つ', () => {
  for (const k of theme.kinds) for (const v of k.ex) assert.equal(wrong(v, theme.solve(theme.read(v))), null, `${k.k} ${fields(v).join(' ; ')}`);
});

test('simul：レベルごとに、設計どおりの型が出る', () => {
  const seen = [1, 2, 3, 4].map((lv) => {
    const k: Record<string, number> = {};
    for (let i = 0; i < 300; i++) {
      const v = theme.make(lv, makeTools(seeded(`mix/${lv}/${i}`)));
      const key = v.k === 'sys' ? `sys-${v.o![0]}` : v.k;
      k[key] = (k[key] ?? 0) + 1;
    }
    return k;
  });
  for (const k of ['sys-add', 'one', 'tbl', 'chk', 'sel']) assert.ok(seen[0][k] > 5, `レベル1 に ${k}`);
  for (const k of ['sys-add', 'sys-sub', 'sys-auto']) assert.ok(seen[1][k] > 5, `レベル2 に ${k}`);
  for (const k of ['abc', 'coef', 'same', 'cond', 'ratio', 'recip']) assert.ok(seen[3][k] > 5, `レベル4 に ${k}`);
  /* レベル3は、かっこ・分数・小数。レベル4には、解がない・無数にある問題もまざる */
  const src = (lv: number): string[] => Array.from({ length: 300 }, (_, i) => fields(theme.make(lv, makeTools(seeded(`mix/${lv}/${i}`)))).join(';'));
  const s3 = src(3);
  assert.ok(s3.filter((s) => s.includes('(')).length > 40 && s3.filter((s) => s.includes('[')).length > 40 && s3.filter((s) => s.includes('.')).length > 40);
  const s4 = Array.from({ length: 300 }, (_, i) => theme.make(4, makeTools(seeded(`mix/4/${i}`)))).filter((v) => v.k === 'sys');
  const kind = (s: 'none' | 'many'): number => s4.filter((v) => cramer(...(fields(v) as [string, string])) === s).length;
  assert.ok(kind('none') >= 3 && kind('many') >= 3, `解がない ${kind('none')}、無数 ${kind('many')}`);
});

/* ---- 任意の問題 ---- */

test('simul：いろいろな形の連立方程式が解ける', () => {
  for (const [a, b, want] of [
    ['3x+2y=16', 'x+2y=8', '$x=4$、$y=2$'],
    ['y=2x-3', '3x+2y=8', '$x=2$、$y=1$'],
    ['x=3', '2x+y=10', '$x=3$、$y=4$'],
    ['2x=6', 'y=x-3', '$x=3$、$y=0$'],
    ['2x+3y=0', 'x-y=0', '$x=0$、$y=0$'],
    ['3x=2y', 'x+y=5', '$x=2$、$y=3$'],
    ['7=2x+y', '1=x-y', '$x=[8/3]$、$y=[5/3]$'],
    ['2x+y=x-y+6', '3(x-y)=2x-4y+5', '$x=4$、$y=1$'],
    ['0.5x+1.2y=2.2', '[x/2]-[y+1/2]=0', '$x=2$、$y=1$'],
    ['0.02x+0.05y=0.24', 'x+y=9', '$x=7$、$y=2$'],
    ['[2x-y/3]=[x+y/4]', 'x+y=12', '$x=7$、$y=5$'],
    ['120x+80y=1000', 'x+y=10', '$x=5$、$y=5$'],
    ['-x-y=-3', '-2x+y=0', '$x=1$、$y=2$'],
    ['x+y=1', 'x-y=0', '$x=[1/2]$、$y=[1/2]$'],
    ['2x+y=4', '4x+2y=5', '解はない'],
    ['y=2x+1', 'y=2x-3', '解はない'],
    ['2x-y=3', '4x-2y=6', '解は無数にある'],
  ] as const)
    for (const how of ['auto', 'add', 'sub']) {
      const sol = solveOf(theme, 'sys', [a, b], [how]);
      assert.equal(loose(sol.answer).replace(/（.*）$/, ''), want, `${a} ; ${b}（${how}）`);
    }
});

test('simul：ほかの型も、向きが逆・0・分数・特別な場合を解ける', () => {
  for (const [k, f, o, part] of [
    ['abc', ['13', '3x+2y', '5x-y'], [], '$x=3$、$y=2$'],
    ['abc', ['x+y+1', '2x-y', '3x-2y+1'], [], '$x='],
    ['abc', ['x+y', 'x+y', '3'], [], '無数'],
    ['ratio', ['3', '2', 'x', 'y'], [], '$x=6$、$y=4$'],
    ['ratio', ['x-1', 'y+2', '1', '3'], [], '$x='],
    ['recip', ['[1/x]+[1/y]=[5/6]', '[1/x]-[1/y]=[1/6]'], [], '$x=2$、$y=3$'],
    /* 1/x＝0 になる x は無い */
    ['recip', ['[1/x]-[1/y]=0', '[1/x]+[1/y]=0'], [], '解はない'],
    ['coef', ['ax+by=1', 'bx+ay=-4', '2', '-3'], [], '$a='],
    ['same', ['ax+by=5', '2x+y=7', 'bx+ay=7', 'x-y=2'], [], '$a=1$、$b=2$'],
    ['cond', ['ax+y=9', 'x+y=5', '2x-y=1'], [], '$a=3$'],
    ['one', ['2x+4y=5'], ['nat'], 'ない'],
    ['one', ['y=8-2x'], ['nat'], '$(1, 6)$'],
    ['tbl', ['y=2x+1', 'y=2x-2'], [], '解はない'],
    ['chk', ['x+y=5', 'x-y=1', '3', '2'], [], '解である'],
    ['chk', ['x+y=5', 'x-y=1', '1', '4'], [], '解ではない'],
  ] as const) {
    const g = k === 'ratio' ? [...f, '2x-y=8'] : [...f];
    const ans = loose(solveOf(theme, k, g, [...o]).answer);
    assert.ok(ans.includes(part), `${k} ${g.join(' ; ')} → ${ans}`);
  }
});

test('simul：解けない入力は、画面に出せる文で断る', () => {
  const sys = (a: string, b: string): void => throwsUser(theme, 'sys', [a, b], ['auto']);
  sys('', 'x+y=5');
  sys('x+y', 'x-y=1');
  sys('x+y=5', '3=3');
  sys('x+y=5', 'x+y=x+y');
  sys('xy=6', 'x+y=5');
  sys('x+y=5', '[1/x]+y=2');
  sys('x+y=5=z', 'x-y=1');
  sys('x=3', '2x=6');
  sys('(x+1)(y+2)=0', 'x+y=5');
  throwsUser(theme, 'abc', ['3', '5', 'x+y']);
  throwsUser(theme, 'abc', ['x+y=3', 'x-y', '3']);
  throwsUser(theme, 'ratio', ['x', 'y', '0', '2', 'x+y=5']);
  throwsUser(theme, 'ratio', ['x', 'y', '3', '2', 'x']);
  throwsUser(theme, 'recip', ['x+y=5', '[1/x]-[1/y]=1']);
  throwsUser(theme, 'recip', ['[1/x]+[1/y]=2', '[x/2]+[1/y]=1']);
  throwsUser(theme, 'coef', ['x+y=5', 'x-y=1', 3, 2].map(String));
  throwsUser(theme, 'coef', ['ax+by=7', 'bx+ay=8', '0', '0']);
  throwsUser(theme, 'same', ['ax+by=5', 'x+y=3', 'bx+ay=7', 'ax-y=2']);
  throwsUser(theme, 'cond', ['x+y=5', '2x-y=1', 'x+3y=9']);
  throwsUser(theme, 'one', ['2x=6'], ['nat']);
  throwsUser(theme, 'chk', ['x+y=5', 'x-y=1', 'x', '2']);
  throwsUser(theme, 'sel', ['x+y=5', 'x-y=1', '3', '3,2', '1,4']);
});

test('simul：かける数が大きくなりすぎる文字は、消す文字にえらばない', () => {
  const sol = solveOf(theme, 'sys', ['3x-(y-5)=24', '[x/5]+[3y/2]=-5'], ['add']);
  assert.ok(sol.S.some((st) => /①の両辺を2倍する/.test(st.label)), sol.S.map((st) => st.label).join());
  assert.ok(!sol.S.some((st) => /15倍/.test(st.label)));
});

test('simul：x＝2、y＝3 のように、はじめから値が分かっていても、図がこわれない', () => {
  for (const [k, g] of [
    ['sys', ['x=2', 'y=3']],
    ['sys', ['y=3', 'x=2']],
    ['abc', ['x', 'y', '3']],
  ] as const)
    assert.deepEqual(lintSolution(solveOf(theme, k, [...g], k === 'sys' ? ['auto'] : [])), [], g.join(' ; '));
});

test('simul：レベル1に、式ぜんぶを同じ数でわれる問題を出さない', () => {
  const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
  for (let i = 0; i < 400; i++) {
    const v = theme.make(1, makeTools(seeded(`prim/${i}`)));
    if (v.k !== 'sys') continue;
    for (const e of fields(v)) assert.equal(coefs(e).map((c) => Math.abs(Math.round(c))).reduce(gcd), 1, e);
  }
});

/* ---- 共通の手（src/kit/simul.ts） ---- */

const run = (a: EqSrc, b: EqSrc, o: SimulSolveOpt = {}, S: Simul = new Simul(a, b)): { S: Simul; sol: KitSolution; r: Record<string, { n: number; d: number }> | null } => {
  const B = steps();
  B.start(S.lines(), { label: '問題', goal: 'x と y の値を求める', desc: '2つの式を成り立たせる組をさがす' });
  const r = S.solve(B, o);
  return { S, r, sol: B.done({ answer: S.answer(), check: S.check() }) };
};

test('simul の共通の手：使い方の説明のとおりに動く', () => {
  const { S, sol, r } = run('3x+2y=16', 'x+2y=8');
  assert.deepEqual([r!.x, r!.y], [Q(4), Q(2)]);
  assert.equal(S.answer(), '$x=4$、$y=2$');
  assert.equal(S.how(), 'add');
  assert.deepEqual(lintSolution(sol), []);
  /* 文字と番号を変える */
  const T = new Simul('2a+3b=8', '3a-2b=-1', { vars: ['a', 'b'], tags: ['③', '④'] });
  const t = run('', '', {}, T);
  assert.equal(T.answer(), '$a=1$、$b=2$');
  assert.ok(t.sol.S.some((s) => /③/.test(`${s.desc}${s.lines.map(lineText).join()}`)) && !t.sol.S.some((s) => /[①②]/.test(`${s.desc}${s.lines.map(lineText).join()}`)));
  /* [左辺, 右辺] と、大文字（1/x を X とおいた式） */
  assert.equal(run(['120x+80y', '1000'], ['x+y', '10']).S.answer(), '$x=5$、$y=5$');
  const X = (n: number) => term1(Q(n), { '\\X': 1 }),
    Y = (n: number) => term1(Q(n), { '\\Y': 1 });
  const U = new Simul([[X(1), Y(1)], [term1(Q(5))]], [[X(1), Y(-1)], [term1(Q(1))]], { vars: ['\\X', '\\Y'] });
  assert.equal(plain(mx(U.answer().replace(/\$/g, ''))).replace(/\s/g, ''), 'X=3、Y=2');
});

test('simul の共通の手：fold を指定すると、「ふつう」では1まとまりになる', () => {
  const a = run('3x+2y=16', 'x+2y=8', { fold: true });
  assert.equal(a.sol.G.length, 2);
  assert.equal(a.sol.G[1].label, '連立方程式を解く');
  /* 「こまかく」では、1手ずつ読める */
  assert.ok(a.sol.S.length > 6);
  const last = a.sol.S.at(-1)!.lines.map(lineText).join();
  assert.match(last, /x = 4/);
  assert.match(last, /y = 2/);
  const b = run('y=2x-3', 'y=-x+6', { fold: '交点を求める', goal: '2つの式を連立方程式として解く' });
  assert.equal(b.sol.G[1].label, '交点を求める');
  /* 問いを出さない設定 */
  assert.equal(run('3x+2y=16', 'x+2y=8', { fold: true, quiz: false }).sol.G[1].quiz?.length ?? 0, 0);
});

test('simul の共通の手：どんな形の式でも、どの行も正しく、同じ答えになる', () => {
  const t = makeTools(seeded('kit/simul'));
  const k = (n: number, v: string, lead: boolean): string => (n === 0 ? '' : `${n < 0 ? '-' : lead ? '' : '+'}${Math.abs(n) === 1 ? '' : Math.abs(n)}${v}`);
  for (let i = 0; i < 60; i++) {
    const x = t.ri(-5, 7),
      y = t.ri(-5, 7);
    const one = (): string => {
      const a = t.nz(-6, 6),
        b = t.nz(-6, 6),
        c = t.nz(-5, 5);
      const cs = c < 0 ? `${c}` : `+${c}`;
      return t.pick([
        () => `${k(a, 'x', true)}${k(b, 'y', false)}=${a * x + b * y}`,
        () => `y=${k(a, 'x', true)}${y - a * x < 0 ? '' : '+'}${y - a * x}`,
        () => `x=${k(b, 'y', true)}${x - b * y < 0 ? '' : '+'}${x - b * y}`,
        () => `${k(a, 'x', true)}${cs}=${k(b, 'y', true)}${a * x + c - b * y < 0 ? '' : '+'}${a * x + c - b * y}`,
        () => `3(x${cs})${k(b, 'y', false)}=${3 * (x + c) + b * y}`,
        () => `[x/2]${k(a, 'y', false)}=${x % 2 ? `[${x + 2 * a * y}/2]` : x / 2 + a * y}`,
      ])();
    };
    const e = [one(), one()] as const,
      want = cramer(...e);
    for (const method of ['auto', 'add', 'sub'] as SimulMethod[])
      for (const fold of [false, true]) {
        const ex = `${e.join(' ; ')} ${method}${fold ? ' fold' : ''}`;
        const { S, sol, r } = run(e[0], e[1], { method, fold });
        assert.equal(S.kind, typeof want === 'string' ? want : 'one', ex);
        assert.deepEqual(
          lintSolution(sol).filter((s) => !(fold && /問いが1つも無い/.test(s))),
          [],
          ex,
        );
        if (typeof want === 'string') {
          assert.equal(r, null, ex);
          continue;
        }
        const env = { x: r!.x.n / r!.x.d, y: r!.y.n / r!.y.d };
        assert.ok(near(env.x, want.x) && near(env.y, want.y), ex);
        assert.deepEqual(falseLines(sol, env), [], ex);
      }
  }
});

test('simul の共通の手：図をつくる側に、いまの様子がわたる', () => {
  const at: string[] = [];
  const { sol } = run('y=2x-3', '3x+2y=8', {
    fig: (v: SimulView) => {
      at.push(v.at);
      /* 項の id は、いつも重ならない */
      const ids = v.eqs.flatMap((e) => [...e.L, ...e.R]).map((q) => q.id);
      assert.equal(new Set(ids).size, ids.length, v.at);
      return null;
    },
  });
  assert.equal(at.length, sol.S.length - 1);
  for (const k of ['pick', 'plug', 'open', 'solve', 'back', 'done']) assert.ok(at.includes(k), `${k} が無い：${at.join()}`);
  for (const [a, b] of [
    ['x+y=5', 'x-y=1'],
    ['x+y=5', 'x+y=2'],
    ['x+y=5', '2x+2y=10'],
    ['x=3', 'x+y=4'],
  ]) {
    const S = new Simul(a, b);
    assert.deepEqual(sceneProblems(S.graph({ alt: 'グラフ' })), [], `${a} ${b}`);
    assert.deepEqual(sceneProblems(twoLines(...S.std, { root: null })), [], `${a} ${b}`);
  }
  assert.deepEqual(sceneProblems(balance([{ id: 'a', v: '3x' }], [{ id: 'b', v: '6' }], { alt: 'てんびん' })), []);
});

test('simul の共通の手：記法の小さな道具', () => {
  const S = new Simul('3x-2y=16', 'x+2y=8');
  assert.equal(plain(mx(plugMx(S.eqs[0].L, { x: Q(4), y: Q(-2) }))).replace(/\s/g, ''), '3×4−2×(−2)');
  assert.equal(plain(mx(plugMx(S.eqs[1].L, { x: Q(4) }))).replace(/\s/g, ''), '4+2y');
  /* 「,」の後ろの − は、数の符号。前後に間をあけない */
  assert.equal(plain(mx(ptMx(Q(3), Q(-2)))), '(3,−2)');
  assert.equal(plain(mx(ptMx(Q(-1), Q(1, 2)))), '(−1,1/2)');
});

test('simul の共通の手：解けない式は、やさしい文で断る', () => {
  for (const [a, b] of [
    ['x+y', 'x-y=1'],
    ['x^2+y=5', 'x-y=1'],
    ['x+z=5', 'x-y=1'],
    ['2x+y=2x+y', 'x-y=1'],
    ['x=3', '2x=6'],
  ])
    assert.throws(
      () => new Simul(a, b),
      (e: unknown) => e instanceof UserError && /ください/.test(e.message),
      `${a} ; ${b}`,
    );
});

/* でたらめな入力をためす道具（scripts/fuzz.ts）が見つけて、直したもの。また同じ所がこわれたら、ここで気づけるようにする */
test('simul：でたらめな入力で見つけた不具合が、もどっていない', () => {
  const ok = (k: string, f: string[], o: string[] = []): void => assert.deepEqual(lintVals(theme, vals(k, f, o)).problems, [], `${k} ${f.join(' ; ')}`);
  throwsUser(theme, 'recip', ['[3/x]+[0/y]=7', '[2/x]-[2/y]=-6'], [], '分子が 0'); // 図の座標が、数でなくなっていた
  ok('recip', ['[3/x]+[1/y]=7', '[2/x]-[2/y]=-6']);
  ok('cond', ['3x+y=9', 'a-2y=4', 'x=y+3']);
});
