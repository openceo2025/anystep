/* 式の展開：答えと、途中のどの行も、別の計算で確かめる。
 * 別の計算＝「文字に数を入れて、JavaScript の数で計算する」。もとの式は、打った欄からこのファイルで組み立てる（エンジンの展開は使わない）。
 * 共通の部品（src/kit/multi.ts・src/figure/areafig.ts）の約束も、ここで確かめる。 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AreaFig, BoxFig, fits, pairFig } from '../../src/figure/areafig.ts';
import { sceneProblems, type Scene } from '../../src/figure/scene.ts';
import { termsOf } from '../../src/kit/algebra.ts';
import { steps } from '../../src/kit/build.ts';
import { eq, lineText, type Line } from '../../src/kit/line.ts';
import { lintVals } from '../../src/kit/lint.ts';
import { answerOf, checkBy, formulaMx, judge, mistakes, Multi, multOf, sameMul, sumMx, type Form } from '../../src/kit/multi.ts';
import type { KitSolution } from '../../src/kit/theme.ts';
import { nodesStr, vals, type Vals } from '../../src/kit/vals.ts';
import { toM, type M } from '../../src/math/m.ts';
import { theme } from '../../src/steps/expand/theme.ts';
import { checkTheme, mathIn, problems, solveOf, throwsUser } from '../theme-kit.ts';

checkTheme(theme);

/* ==== 別の計算：式の木に数を入れて、JavaScript の数で計算する ==== */

type Env = Record<string, number>;
type Tok = { v: number } | { o: string };
function toks(m: M, env: Env, out: Tok[]): void {
  switch (m.k) {
    case 's':
      if (m.f === 'n') out.push({ v: Number(m.v) });
      else if (m.f === 'i') {
        assert.ok(m.v in env, `文字 ${m.v} の値が無い`);
        out.push({ v: env[m.v] });
      } else if (m.f === 'o' || m.f === 'u' || m.f === 'e') out.push({ o: m.v });
      else assert.fail(`計算できない文字：${m.v}`);
      return;
    case 'r':
      m.a.forEach((x) => toks(x, env, out));
      return;
    case 't':
      out.push({ o: m.s < 0 ? '−' : '+' });
      toks(m.a, env, out);
      return;
    case 'f':
      out.push({ v: val(m.n, env) / val(m.d, env) });
      return;
    case '^':
      out.push({ v: val(m.b, env) ** val(m.e, env) });
      return;
    case '(':
      out.push({ v: val(m.a, env) });
      return;
    case 'x':
      toks(m.a, env, out);
      return;
    default:
      assert.fail(`計算できない形：${m.k}`);
  }
}
/** ×・÷ のない「ならび」は、先にかける（÷3xy は ÷(3xy) と読む。学校の約束） */
function calcToks(ts: Tok[]): number {
  let i = 0;
  const op = (): string => (i < ts.length && 'o' in ts[i] ? (ts[i] as { o: string }).o : '');
  const run = (): number => {
    assert.ok(i < ts.length && 'v' in ts[i], '数のあるはずの所に、数が無い');
    let v = 1;
    while (i < ts.length && 'v' in ts[i]) v *= (ts[i++] as { v: number }).v;
    return v;
  };
  let s = 0;
  for (let first = true; i < ts.length; first = false) {
    let sg = 1;
    if (op() === '+' || op() === '−') sg = op() === '−' ? (i++, -1) : (i++, 1);
    else assert.ok(first, `記号が無い所がある（${op()}）`);
    let v = run();
    while (op() === '×' || op() === '÷') {
      const o = op();
      i++;
      const w = run();
      v = o === '×' ? v * w : v / w;
    }
    s += sg * v;
  }
  return s;
}
function val(m: M, env: Env): number {
  const t: Tok[] = [];
  toks(m, env, t);
  return calcToks(t);
}
const num = (s: string, env: Env): number => val(toM(s), env);
/** 式のならびの値（calc・calc0 の行だけ）。2つめからの calc0 は、長い式の折り返しなので、前の行につなげて計算する */
function rowVals(lines: readonly Line[], env: Env): number[] {
  const out: Tok[][] = [];
  lines.forEach((l, i) => {
    if (l.kind !== 'calc' && l.kind !== 'calc0') return;
    const t: Tok[] = [];
    toks(l.R, env, t);
    if (l.kind === 'calc0' && i > 0 && out.length) out[out.length - 1].push(...t);
    else out.push(t);
  });
  return out.map(calcToks);
}
const ENVS: Env[] = [1, 2, 3].map((k) => Object.fromEntries([...'abcdefghijklmnopqrstuvwxyz'].map((c, i) => [c, Number((((i * 7 + k * 5) % 19) / 4 - 2.13 * (k - 1.6)).toFixed(3))])));
const near = (a: number, b: number): boolean => Math.abs(a - b) <= 1e-7 * Math.max(1, Math.abs(a), Math.abs(b));

/** 打った欄から、もとの式を組み立てる（展開する型だけ） */
function srcOf(v: Vals): string | null {
  const [a, b] = v.f.map(nodesStr);
  switch (v.k) {
    case 'ex':
      return a;
    case 'div':
      return `(${a})÷(${b})`;
    case 'col':
      return `(${a})(${b})`;
    case 'fab':
      return `(x+(${a}))(x+(${b}))`;
    case 'fx':
      return v.o[0] === 'pm' ? `((${a})+(${b}))((${a})-(${b}))` : `((${a})${v.o[0] === 'sq' ? '+' : '-'}(${b}))^2`;
    case 'rect':
      return `(x${v.o[0] === 'up' ? '+' : '-'}${a})(x${v.o[1] === 'up' ? '+' : '-'}${b})`;
    default:
      return null;
  }
}
/** 答えが「かっこの無い、同類項をまとめ終わった式」になっているか */
function tidyAnswer(s: string): boolean {
  const body = s.replace(/^\((.*)\)$/, '$1');
  if (/[()×÷]/.test(body)) return false;
  const ls = body.split(/(?=[+-])/).map((t) => t.replace(/^[+-]/, '').replace(/^(\d+(\.\d+)?|\[\d+\/\d+\])/, ''));
  return new Set(ls).size === ls.length;
}
const id = (s: string): string => s.replace(/\^\{(\d)\}/g, '^$1');
/** 項のならびの順を気にしない形 */
const bag = (s: string): string[] => id(s).split(/(?=[+-])/).map((t) => (/^[+-]/.test(t) ? t : `+${t}`)).sort();

/** 2つの式の積の、決まった項の係数。係数と次数の表にして、自前でかける */
function coefOf(a: string, b: string, m: string): number {
  const mono = (s: string): string => {
    const n: Record<string, number> = {};
    for (const [, c, e] of s.matchAll(/([a-z])(?:\^\{?(\d+)\}?)?/g)) n[c] = (n[c] ?? 0) + Number(e ?? 1);
    return JSON.stringify(Object.entries(n).sort());
  };
  const poly = (s: string): [number, string][] =>
    s.split(/(?=[+-])/).map((t) => {
      const [, sg, c, rest] = t.match(/^([+-]?)(\d+(?:\.\d+)?|\[\d+\/\d+\])?(.*)$/)!;
      const k = !c ? 1 : c.startsWith('[') ? Number(c.slice(1, -1).split('/')[0]) / Number(c.slice(1, -1).split('/')[1]) : Number(c);
      return [sg === '-' ? -k : k, rest];
    });
  return poly(a).reduce((s, [c, p]) => s + poly(b).reduce((t, [d, q]) => t + (mono(p + q) === mono(m) ? c * d : 0), 0), 0);
}

/* ==== どのレベルの答えも合っているか ==== */

test('expand：どのレベルの答えも、もとの式と等しい', () => {
  for (const lv of [1, 2, 3, 4])
    for (const { v, sol, code } of problems(theme, lv, 200)) {
      const at = `?q=${code}`,
        src = srcOf(v),
        [a, b, c] = v.f.map(nodesStr),
        ns = mathIn(sol.answer).map(id);
      if (src) {
        /* 長い答えは、折り返せるように2つの $…$ に分けて書いてある */
        const ans = v.k === 'rect' ? ns[0] : ns.join('');
        for (const env of ENVS) assert.ok(near(num(src, env), num(ans, env)), `${at}：${src} と ${ans} がちがう`);
        assert.ok(tidyAnswer(ans), `${at}：${ans} は、まだまとめられる`);
        if (v.k === 'rect') assert.equal(ns[1], "'cm'^2", at);
      } else if (v.k === 'hole') {
        /* (x+p)(x+□)=x²+△x+○：和が △、積が ○ */
        const [p, w, box, other] = [a, b, ns[0], ns[1]].map((s) => num(s, {}));
        assert.ok(v.o[0] === 'prod' ? near(p * box, w) && near(p + box, other) : near(p + box, w) && near(p * box, other), `${at}：${sol.answer}`);
        assert.ok(sol.answer.includes(v.o[0] === 'prod' ? '△' : '○'), at);
      } else if (v.k === 'hsq') {
        const [w, box, other] = [a, ns[0], ns[1]].map((s) => num(s, {}));
        assert.ok(box > 0 && (v.o[1] === 'last' ? near(box * box, w) && near(2 * box, other) : near(2 * box, w) && near(box * box, other)), `${at}：${sol.answer}`);
      } else if (v.k === 'coef') assert.ok(near(num(ns[0], {}), coefOf(a, b, c)), `${at}：係数は ${coefOf(a, b, c)} のはずが ${sol.answer}`);
      else if (v.k === 'chk') {
        const ok = ENVS.every((env) => near(num(a, env), num(b, env)));
        assert.equal(sol.answer.startsWith('合っている'), ok, `${at}：${sol.answer}`);
        if (!ok) {
          assert.ok(sol.answer.startsWith('まちがっている'), at);
          for (const env of ENVS) assert.ok(near(num(a, env), num(ns[0], env)), `${at}：${sol.answer}`);
        }
      } else assert.fail(`${at}：調べていない型 ${v.k}`);
    }
});

/* ==== 図の中の式も合っているか ==== */

/** 面積の図・かけ算の表の、ますに書いた式（t00…、合わせた所 t01、A を開いた所 ot・qt） */
const cellsOf = (s: Scene): string[] => s.els.flatMap((e) => (e.k === 'txt' && /^(o?t\d\d|qt\d)$/.test(e.id) && e.v ? [id(e.v)] : []));
/** ますの式を、ぜんぶたした値 */
const total = (cs: readonly string[], env: Env): number => cs.reduce((p, c) => p + num(c, env), 0);
/** その問題で A とおいた式（無ければ null） */
const letA = (sol: KitSolution): string | null => {
  const l = sol.S.flatMap((s) => s.lines.map(lineText)).find((t) => t.endsWith('= A'));
  return l ? l.slice(0, -3).replace(/ /g, '').replace(/−/g, '-') : null;
};

test('expand：図のますの式をぜんぶたすと、どの手でも、もとの式と等しい', () => {
  let n = 0;
  const look = (src: string, sol: KitSolution): void => {
    const A = letA(sol),
      all = sol.S.map((s) => (s.fig ? cellsOf(s.fig) : []));
    for (const [i, s] of sol.S.entries()) {
      const cs = all[i],
        next = all[i + 1] ?? [];
      /* まだ書きとちゅうの図（次の手で、ますがふえる）は、とばす */
      if (!cs.length || (next.length > cs.length && cs.every((c) => next.includes(c)))) continue;
      for (const env of ENVS) {
        const e = A ? { ...env, A: num(A, env) } : env;
        assert.ok(near(total(cs, e), num(src, env)), `${src}：「${s.label}」の図のます ${cs.join('、')} をたしても、もとの式にならない`);
      }
      n++;
    }
  };
  const own = ['(a+b+c)^2', '(x+y+2z)^2', '(x+y+3)(x+y+5)', '(x+y-3)^2', '(2x+y+1)^2', '(a+b+c)(a+b-c)', '(a+2b+3)(a+2b-1)', '(x+3)^2', '(x-3)^2', '(x-3)(x+7)', '(2x+3y)^2', '(3x-2)(3x+5)', '(x+2)(y+5)', '(a+b)(x+y+2)', '-2x(x-3y+1)'];
  for (const s of own) look(s, solveOf(theme, 'ex', [s], ['auto']));
  for (const lv of [1, 2, 3])
    for (const { v, sol } of problems(theme, lv)) {
      const src = srcOf(v);
      /* 1つずつかける問題は、図もとちゅうまでしか書かれていない。2つ以上の積や、式の計算は、表で見せる */
      if (!src || v.o[0] === 'each' || !['ex', 'fab', 'fx'].includes(v.k) || multOf(src).length > 1) continue;
      const it = multOf(src)[0];
      if (it.k === 'p' && it.fs.length <= 2 && !Object.keys(it.m).length && it.c.n === it.c.d) look(src, sol);
    }
  assert.ok(n > 200, `図が ${n} まいしか調べられていない`);
});

test('expand：途中のどの行も、もとの式と等しい', () => {
  let n = 0;
  for (const lv of [1, 2, 3, 4])
    for (const { v, sol, code } of problems(theme, lv, 60, 'rows')) {
      const src = v.k === 'chk' ? nodesStr(v.f[0]) : srcOf(v);
      if (!src) continue;
      for (const e0 of ENVS.slice(0, 2)) {
        const env = { ...e0 };
        sol.S.forEach((s, i) => {
          /* まちがいさがしの1行めは、わざと まちがえた式 */
          if (v.k === 'chk' && i === 0) return;
          /* 「x+y = A」の行で、A の値が決まる */
          for (const l of s.lines) {
            if (l.kind !== 'center' || l.R.k !== 'r' || !lineText(l).endsWith('= A')) continue;
            const k = l.R.a.findIndex((q) => q.k === 's' && q.v === '=');
            env.A = val({ k: 'r', a: l.R.a.slice(0, k) }, env);
          }
          for (const x of rowVals(s.lines, env)) {
            n++;
            assert.ok(near(x, num(src, env)), `?q=${code} の ${i + 1}行め「${s.lines.map(lineText).join(' ／ ')}」が、もとの式 ${src} と等しくない`);
          }
        });
      }
    }
  assert.ok(n > 1500, `調べた行が少ない（${n}）`);
});

/* ==== いろいろな入力 ==== */

test('expand：いろいろな形の式を、正しく展開する', () => {
  for (const [s, a] of [
    ['(x+3)(x+5)', 'x^2+8x+15'],
    ['(x+2)(y+5)', 'xy+5x+2y+10'],
    ['-3x(2x-4y+1)', '-6x^2+12xy-3x'],
    ['(x+2)×3', '3x+6'],
    ['-(x+2)', '-x-2'],
    ['(x-6)^2', 'x^2-12x+36'],
    ['(3-x)^2', '9-6x+x^2'],
    ['(-x-3)^2', 'x^2+6x+9'],
    ['(5+x)(5-x)', '25-x^2'],
    ['(x-3)(-x-3)', '9-x^2'],
    ['(-x+5)(x-2)', '-x^2+7x-10'],
    ['(3+x)(x+5)', 'x^2+8x+15'],
    ['(2x-3y)^2', '4x^2-12xy+9y^2'],
    ['(3x+4)(3x-4)', '9x^2-16'],
    ['(x+100)(x-100)', 'x^2-10000'],
    ['(x+[1/2])^2', 'x^2+x+[1/4]'],
    ['(x+0.5)(x-1.2)', 'x^2-0.7x-0.6'],
    ['(x+y+3)(x+y-2)', 'x^2+2xy+y^2+x+y-6'],
    ['(x+y-3)(x-y+3)', 'x^2-y^2+6y-9'],
    ['(x+2)(x^2-2x+4)', 'x^3+8'],
    ['(x+3)^2-(x+1)(x-1)', '6x+10'],
    ['2(x+1)^2-(x-3)(x+2)', 'x^2+5x+8'],
    ['(x+2)(x-2)-(x+2)(x-2)', '0'],
    ['5+(x+2)(x+3)', 'x^2+5x+11'],
    ['(x+1)(x+2)(x+3)', 'x^3+6x^2+11x+6'],
    ['(x+2)(x-2)(x^2+4)', 'x^4-16'],
    ['(x+2)^3', 'x^3+6x^2+12x+8'],
    ['(4x^2+6x)÷2x', '2x+3'],
    ['(2x+1)(x-3)(x+3)', '2x^3+x^2-18x-9'],
    ['(-x+3)(x+3)', '9-x^2'],
    ['[1/2](x+4)^2', '[1/2]x^2+4x+8'],
    ['(ab+3)(ab-5)', 'a^2b^2-2ab-15'],
  ] as const)
    for (const how of ['auto', 'each']) assert.deepEqual(bag(mathIn(solveOf(theme, 'ex', [s], [how]).answer).join('')), bag(a), `${s}（${how}）`);
});

test('expand：わり算・公式・筆算・文章題・穴うめ', () => {
  const ans = (k: string, f: (string | number)[], o: string[] = []): string => id(solveOf(theme, k, f, o).answer);
  assert.equal(ans('div', ['4x^2-6xy', '[2/3]x']), '$6x-9y$');
  assert.equal(ans('div', ['6a^2b-9ab', '-3ab']), '$-2a+3$');
  assert.equal(ans('div', ['6x^2y-9xy', '3xy']), '$2x-3$');
  assert.equal(ans('div', ['3x^2+2x', '2x']), '$[3/2]x+1$');
  assert.equal(ans('fx', ['5', 'x'], ['pm']), '$25-x^2$');
  assert.equal(ans('fx', ['2x', '3y'], ['sq']), '$4x^2+12xy+9y^2$');
  assert.equal(ans('fab', [-4, -6]), '$x^2-10x+24$');
  assert.equal(ans('fab', ['[1/2]', '[3/2]']), '$x^2+2x+[3/4]$');
  assert.equal(ans('fab', ['0.5', '-1.5']), '$x^2-x-0.75$');
  assert.equal(ans('col', ['x^2+4', 'x-2']), '$x^3-2x^2+4x-8$');
  assert.equal(ans('col', ['3+2x', '-4+x']), '$2x^2-5x-12$');
  assert.equal(ans('rect', [3, 2], ['up', 'down']), "$(x^2+x-6)$ $'cm'^2$");
  assert.equal(ans('hole', [-4, -20], ['prod']), '□ は $5$、△ は $1$');
  assert.equal(ans('hole', [5, -1], ['sum']), '□ は $-6$、○ は $-30$');
  assert.equal(ans('hsq', [5], ['diff', 'mid']), '□ は $[5/2]$、○ は $[25/4]$');
  assert.equal(ans('coef', ['x^2+2x-3', '3x^2-x+4', 'x^2']), '$-7$');
  assert.equal(ans('coef', ['x+1', 'x+2', 'x^3']), '$0$');
  assert.equal(ans('chk', ['(x+3)^2', '6x+x^2+9']), '合っている');
  assert.equal(ans('chk', ['(x-3)^2-(x+4)(x-4)', '-6x-7']), 'まちがっている。正しくは $-6x+25$');
});

/** $…$ が1つだけの選択肢の値。式でないもの・計算できないものは null */
function choiceVal(a: string, env: Env): number | null {
  const m = a.match(/^\$([^$]+)\$$/);
  if (!m) return null;
  try {
    return num(m[1], { ...env, A: 1.37 });
  } catch {
    return null;
  }
}
test('expand：まちがいの選択肢は、どれも正解と等しくない', () => {
  /* 見た目はちがっても値が同じだと、正しくえらんだ人に「ちがうよ」と言ってしまう */
  let n = 0;
  for (const lv of [1, 2, 3, 4])
    for (const { sol, code } of problems(theme, lv, 200))
      for (const q of sol.G.flatMap((g) => g.quiz ?? [])) {
        const ok = ENVS.map((e) => choiceVal(q.ok, e));
        if (ok.includes(null)) continue;
        for (const { a } of q.ng) {
          const v = ENVS.map((e) => choiceVal(a, e));
          if (v.includes(null)) continue;
          n++;
          assert.ok(!v.every((x, i) => near(x!, ok[i]!)), `${code}　${q.q}　${a} は、正解 ${q.ok} と等しい`);
        }
      }
  assert.ok(n > 500, `くらべた選択肢が少なすぎる（${n}）`);
});

test('expand：まとめ忘れ・打ち消し忘れのまちがいを、問いの選択肢に出す', () => {
  const quizOf = (s: string, how: string, q: string) => solveOf(theme, 'ex', [s], [how]).G.flatMap((g) => g.quiz ?? []).find((x) => x.q === q);
  assert.ok(quizOf('(2x-1)(x+4)', 'each', '次は、何をする？')?.ng.some((c) => c.a === 'これで終わりにする'));
  assert.equal(id(quizOf('(x+3)^2+(x-3)^2', 'auto', 'まとめると、どれ？')?.ng[0].a ?? ''), '$2x^2+12x+18$');
  /* まとめる項が無い式では、「次は、何をする？」をたずねない */
  assert.equal(quizOf('(a+3)(b+1)', 'auto', '次は、何をする？'), undefined);
});

test('expand：見直しで見つかった、まちがいの選択肢・説明の直し', () => {
  const G = (s: string, how: string = 'auto') => solveOf(theme, 'ex', [s], [how]).G;
  const ng = (s: string, part: string): string[] => G(s).flatMap((g) => g.quiz ?? []).filter((q) => (q.q ?? '').includes(part)).flatMap((q) => q.ng.map((x) => id(x.a)));
  /* (○+△)² は、○ と △ を入れかえても正しい */
  assert.ok(!ng('(4a+5)^2', 'にあたるのは').includes('$○$ が $5$、$△$ が $4a$'));
  assert.ok(ng('(4a+5)^2', 'にあたるのは').length >= 2, '選択肢が少なすぎる');
  assert.ok(ng('(4a-5)^2', 'にあたるのは').includes('$○$ が $5$、$△$ が $4a$'));
  /* (3a−2b)(3a+2b) では、△ = −2b とみても合ってしまう */
  assert.ok(!ng('(3a-2b)(3a+2b)', 'にあたるのは').some((a) => a.includes('$-2b$')));
  assert.ok(ng('(2x+y)(2x-y)', 'にあたるのは').some((a) => a.includes('$-y$')));
  /* x²×(−2) を −4x とする、ありえないまちがいを出さない */
  assert.ok(!ng('(x^2+4)(x-2)', 'かっこをはずすと').includes('$x^3-4x+4x-8$'));
  /* 文字が1種類の答えは、次数の順にならべて終わる */
  for (const [s, a] of [['(2x+1)(x-3)(x+3)', '$2x^3+x^2-18x-9$'], ['(5+x)(5-x)', '$25-x^2$']]) assert.equal(mathIn(solveOf(theme, 'ex', [s], ['auto']).answer).join('').replace(/[{}]/g, ''), a.slice(1, -1), s);
  /* 分配法則の a・b と、問題の a・b がまぎれない（aab+bab と書かない） */
  for (const s of ['(a+b)(a-b-2)', '(a+3)(a+4)', 'a(a+2)-3a(a-1)'])
    for (const how of ['auto', 'each']) for (const x of solveOf(theme, 'ex', [s], [how]).S) assert.ok(!/分配法則：\$a[ab]/.test(x.why?.rule ?? ''), s);
  assert.ok(solveOf(theme, 'ex', ['(a+b)(a-b-2)'], ['auto']).S.some((x) => x.why?.rule.includes('$m×ab+n×ab=(m+n)×ab$')));
  /* 負の長さ・負の面積と言わない */
  const div = solveOf(theme, 'div', ['-9x^2+3x', '(-[3/4]x)']);
  assert.ok(!/長方形|面積/.test(JSON.stringify(div)), '負の項のあるわり算は、かけ算の表で説明する');
  assert.match(JSON.stringify(solveOf(theme, 'div', ['4x^2+6x', '2x'])), /長方形/);
  /* 項が1つのかっこ・大きすぎて正しく計算できない数は、わけを言って断る */
  throwsUser(theme, 'ex', ['(3x)^2'], ['auto'], '項が1つだけ');
  for (const s of ['(x+999999)^3', '(x+208067)^3', '9999(x+9999999)^2', '([1/997]x+[1/991])^3']) throwsUser(theme, 'ex', [s], ['auto'], '大きくなりすぎ');
});

test('expand：分数の係数の筆算・かけ算の表でも、図の文字が重ならない', () => {
  const see = (k: string, f: string[], o: string[] = []): void => {
    for (const s of solveOf(theme, k, f, o).S) {
      if (s.fig) assert.deepEqual(sceneProblems(s.fig), [], `${f.join(' ／ ')} の「${s.label}」`);
      for (const w of s.why?.blocks ?? []) if ('play' in w) for (const p of w.play) assert.deepEqual(sceneProblems(p), [], `${f.join(' ／ ')} の「${s.label}」のなぜ？`);
    }
  };
  see('col', ['[1/2]x+1', '2x-4']);
  see('col', ['x^2+[1/2]x-1', '2x+4']);
  see('ex', ['(x-[2/3])(x+[1/6])'], ['auto']);
  see('ex', ['(x-4)(x-6)'], ['auto']);
  see('div', ['4x^2-6xy', '[2/3]x']);
});

test('expand：小数で打った数は、図の中でも小数のまま', () => {
  for (const s of solveOf(theme, 'rect', ['0.5', '1.5'], ['up', 'down']).S) assert.ok(!/\d\/\d/.test(s.fig?.alt ?? ''), s.fig?.alt);
});

test('expand：解けない入力は、画面に出せる文で断る', () => {
  const ex = (s: string, part: string): void => throwsUser(theme, 'ex', [s], ['auto'], part);
  ex('', '空');
  ex('x+3', 'かっこのある式');
  ex('(x+3)(x+5', '閉じていません');
  ex('(x+3)(x+5)+', '終わっています');
  ex('()(x+2)', '空');
  ex('(x+x)(x+2)', '同類項');
  ex('2(3+4)', '同類項');
  ex('(x+0)(x+2)', '0');
  ex('0(x+2)', '0');
  ex('((x+1)^2+3)^2', '中のかっこ');
  ex('(x+1)÷(x+2)', '項が1つ');
  ex('[1/x](x+2)', '分母に文字');
  ex('(x+3)(x+5)=0', '使えません');
  ex('(x+1)^5', '3乗まで');
  ex('(a+b+c+x+y)(a+b)', '文字の種類');
  ex('(x+1)(x+2)(x+3)(x+4)(x+5)', '');
  throwsUser(theme, 'div', ['4x^2', '2x'], [], '項が2つ以上');
  throwsUser(theme, 'div', ['4x^2+6x', 'x+1'], [], '項が1つ');
  throwsUser(theme, 'div', ['4x^2+6x', '0'], [], '0');
  throwsUser(theme, 'div', ['3x^2+2', '2x'], [], '分母に文字');
  throwsUser(theme, 'fab', [' '.trim(), '5'], [], '空');
  throwsUser(theme, 'fab', ['0', '5'], [], '0 でない');
  throwsUser(theme, 'fx', ['x', 'x'], ['sq'], 'ちがうもの');
  throwsUser(theme, 'fx', ['-2x', '3'], ['sq'], '− のつかない');
  throwsUser(theme, 'fx', ['x+1', '3'], ['sq'], '項が1つ');
  throwsUser(theme, 'rect', ['0', '2'], ['up', 'up'], '0 より大きい');
  throwsUser(theme, 'hole', ['5', '5'], ['sum'], '0 になって');
  throwsUser(theme, 'hole', ['5', '0'], ['prod'], '0 でない');
  throwsUser(theme, 'hsq', ['50'], ['diff', 'last'], '同じ数を2回');
  throwsUser(theme, 'col', ['2x', 'x-3'], [], '2つ以上');
  throwsUser(theme, 'col', ['x+3', 'y+2'], [], '筆算');
  throwsUser(theme, 'chk', ['x+3', 'x^2'], [], 'かっこのある式');
  throwsUser(theme, 'chk', ['(x+3)^2', 'y^2+9'], [], '無い文字');
  throwsUser(theme, 'coef', ['x+1', 'x+2', '5'], [], '文字のある項');
  throwsUser(theme, 'coef', ['x+1', 'x+2', '2x'], [], '数をつけずに');
});

/* ==== 共通の部品：src/kit/multi.ts ==== */

test('multi：どの公式の形かを見分ける', () => {
  const T = termsOf;
  for (const [f, g, form] of [
    ['x+3', 'x+3', 'sq'],
    ['x-3', 'x-3', 'sq'],
    ['x+3', 'x-3', 'pm'],
    ['5+x', '5-x', 'pm'],
    ['x+3', 'x-7', 'ab'],
    ['3+x', 'x+5', 'ab'],
    ['2x+1', '2x-5', 'ab'],
    ['x+2y', 'x-5y', 'ab'],
    ['x+y+3', 'x+y-2', 'ab'],
    ['x+y-3', 'x-y+3', 'pm'],
    ['a+b+c', 'a+b+c', 'sq'],
    ['x+2', 'y+5', 'dist'],
    ['2x+1', 'x+4', 'dist'],
  ] as [string, string, Form][])
    assert.equal(judge(T(f), T(g)).form, form, `(${f})(${g})`);
  assert.equal(formulaMx(judge(T('x+3'), T('x-7'))).L, '(x+#c{a})(x+#d{b})');
  assert.ok(formulaMx(judge(T('5+x'), T('5-x'))).L.includes('○'), '問題の x と公式の x がまぎれるときは、○ と △ で書く');
  /* まちがいの選択肢は、答えとちがうものだけ */
  for (const [f, g] of [
    ['x+3', 'x+5'],
    ['x-3', 'x-3'],
    ['2x+3', '2x-3'],
    ['x+1', 'x+1'],
    ['x+2', 'x+2'],
  ])
    for (const m of mistakes(T(f), T(g))) assert.ok(!sameMul(sumMx(m.ts), sumMx(answerOf(multOf(`(${f})(${g})`)))), `(${f})(${g}) のまちがいに、正しい答えがまざっている`);
});

test('multi：ほかの計算のとちゅうで、1まとまりにして使える', () => {
  const b = steps();
  b.start(eq('(x+3)(x-2)', '6'), { label: '問題の式', goal: '解く', desc: '問題の式' });
  const M = new Multi(b, '(x+3)(x-2)', { fold: '左辺を展開する', line: (m) => eq(m, '6'), quiz: false });
  assert.equal(sumMx(M.run()), 'x^2+x-6'.replace('^2', '^{2}'));
  const sol = b.done({ answer: 'x', check: '' });
  assert.equal(sol.G.length, 2, 'まとまりは、問題の式と「左辺を展開する」の2つ');
  for (const s of sol.S) for (const l of s.lines) assert.ok(l.kind === 'eq' && lineText(l).endsWith('= 6'), s.lines.map(lineText).join());
  /* 途中の行も、左辺の値が変わらない */
  for (const s of sol.S) for (const l of s.lines) if (l.kind === 'eq') assert.ok(near(val(l.L, { x: 1.7 }), (1.7 + 3) * (1.7 - 2)));
});

test('multi：÷3xy は ÷(3xy) と読む・たしかめの文', () => {
  assert.equal(sumMx(answerOf(multOf('(6x^2y-9xy)÷3xy'))), '2x-3');
  const its = multOf('(x+3)(x+5)');
  assert.match(checkBy(its, answerOf(its)), /同じになった/);
});

/* ==== 共通の部品：src/figure/areafig.ts ==== */

test('areafig：どの長さでも、動きのとちゅうでも、文字が重ならない・はみ出さない', () => {
  const T = termsOf;
  const bad = new Set<string>();
  const see = (name: string, s: Parameters<typeof sceneProblems>[0]): void => sceneProblems(s).forEach((p) => bad.add(`${name}：${p}`));
  for (let a = -9; a <= 9; a++)
    for (let b = -9; b <= 9; b++) {
      if (!a || !b) continue;
      const f = `x${a < 0 ? a : `+${a}`}`,
        g = `x${b < 0 ? b : `+${b}`}`,
        A = new AreaFig(T(f), T(g)),
        s = a + b;
      see(`${f},${g} start`, A.start());
      see(`${f},${g} cut`, A.view({ cut: 'row' }));
      for (const t of [0, 0.5, 1]) see(`${f},${g} ${t}`, A.isPM ? A.view({ swing: t }) : A.view({ join: t }));
      if (s) see(`${f},${g} sum`, A.view({ join: 1, sum: `${s === 1 ? '' : s === -1 ? '-' : s}x`, sumLen: String(Math.abs(s)) }));
    }
  assert.deepEqual([...bad], []);
});

test('areafig：長方形にできる式・できない式', () => {
  const T = termsOf;
  assert.ok(fits(T('x+3'), T('x-5')));
  assert.ok(fits(T('2a'), T('3a-5b')));
  assert.ok(!fits(T('-x+3'), T('x+5')), 'はじめの項が負なら、長方形にしない');
  assert.ok(!fits(T('x+2'), T('x-3y+1')), '3項で負の項があれば、長方形にしない');
  assert.deepEqual(sceneProblems(new BoxFig(T('x+2'), T('x-3y+1'), { tray: true }).view({ tray: T('x^2-3xy+3x-6y+2') })), []);
  for (let n = 0; n <= 4; n++) assert.deepEqual(sceneProblems(pairFig(T('x+3'), T('x-5'), n)), []);
});

/* でたらめな入力をためす道具（scripts/fuzz.ts）が見つけて、直したもの。また同じ所がこわれたら、ここで気づけるようにする */
test('expand：でたらめな入力で見つけた不具合が、もどっていない', () => {
  const ok = (k: string, f: string[], o: string[] = []): void => assert.deepEqual(lintVals(theme, vals(k, f, o)).problems, [], `${k} ${f.join(' ; ')}`);
  ok('ex', ['(x+[1/2])(x-[144/2])'], ['each']); // 図の下にならべた分数の積が、番号とかさなっていた
  ok('ex', ['([7/3]x+1)^{2}'], ['each']);
  throwsUser(theme, 'fab', ['-1000000', '-6'], [], '画面に入りません'); // なぜ？の中の式が、はみ出していた
});
