/* √の計算：答えを、解き方とは別の方法で確かめる。
 *   ・画面に出る式を、そのまま JavaScript の小数で計算して、問題の式と答えの大きさをくらべる（√の計算の部品は使わない）
 *   ・答えの形（√の中が最小の自然数、分母に√が無い、まとめ残しが無い）を、文字で調べる
 *   ・途中のどの行も、大きさが変わっていない／方程式の行は、解を入れると成り立つ
 *   ・図形の答えは、面積にもどす。方程式・連立方程式は、もとの式に代入する
 * うしろの半分は、ほかの単元も使う src/kit/roots.ts のテスト。 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sceneProblems } from '../../src/figure/scene.ts';
import { steps } from '../../src/kit/build.ts';
import { ctr, eq, lineText, partsOf, type Line } from '../../src/kit/line.ts';
import { lintVals } from '../../src/kit/lint.ts';
import { makeTools, seeded } from '../../src/kit/rng.ts';
import { RootCalc, finalMx, foldRoot, pmRoot, putIn, sameRoot } from '../../src/kit/roots.ts';
import type { KitSolution } from '../../src/kit/theme.ts';
import { nodesStr, vals, type Vals } from '../../src/kit/vals.ts';
import { mx, type M } from '../../src/math/m.ts';
import { theme } from '../../src/steps/rootcalc/theme.ts';
import { checkTheme, mathIn, problems, solveOf, throwsUser } from '../theme-kit.ts';

checkTheme(theme);

/* ==== 画面の式を、小数で計算する ==== */

type Env = Record<string, number>;
/** ことばの入った式（正方形の面積 など）は、計算できない */
class Words extends Error {}

/** 式を、小数で計算する。× を省いて続くものは、ひとまとまり（÷2√3 は ÷(2√3)） */
function valOf(ms: readonly M[], env: Env): number {
  type Tok = { o: string } | { n: number };
  const T: Tok[] = [];
  const add = (x: M): void => {
    switch (x.k) {
      case 'r':
        x.a.forEach(add);
        return;
      case 's':
        if (/^\d+(\.\d+)?$/.test(x.v)) T.push({ n: Number(x.v) });
        else if (x.v in env) T.push({ n: env[x.v] });
        else if (/^[+−×÷]$/.test(x.v)) T.push({ o: x.v });
        else throw new Words(x.v);
        return;
      case 'f':
        T.push({ n: valOf([x.n], env) / valOf([x.d], env) });
        return;
      case 'q':
        T.push({ n: Math.sqrt(valOf([x.a], env)) });
        return;
      case '(':
        T.push({ n: valOf([x.a], env) });
        return;
      case '^':
        T.push({ n: valOf([x.b], env) ** valOf([x.e], env) });
        return;
      case 't':
        T.push({ o: x.s < 0 ? '−' : '+' });
        add(x.a);
        return;
      default:
        /* 約分の線をひいた数は、もとの数を読む */
        if ('a' in x) add(x.a as M);
        else throw new Words(x.k);
    }
  };
  ms.forEach(add);
  let i = 0;
  const op = (): string => (T[i] && 'o' in T[i] ? (T[i] as { o: string }).o : '');
  const glued = (): number => {
    let v = 1,
      n = 0;
    for (; T[i] && 'n' in T[i]; i++, n++) v *= (T[i] as { n: number }).n;
    if (!n) throw new Words('数が無い');
    return v;
  };
  let sum = 0;
  do {
    let s = 1;
    for (; op() === '+' || op() === '−'; i++) if (op() === '−') s = -s;
    let v = glued();
    while (op() === '×' || op() === '÷') {
      const mul = op() === '×';
      i++;
      const w = glued();
      v = mul ? v * w : v / w;
    }
    sum += s * v;
  } while (i < T.length);
  return sum;
}
/** 記法の式を、小数で計算する。文の中の式には「、」が入っていることがあるので、とりのぞく */
const num = (s: string, env: Env = {}): number => valOf([mx(s.replace(/"[、。）」！？：]+"/g, ''))], env);
const same = (a: number, b: number, e: number = 1e-7): boolean => Math.abs(a - b) <= e * Math.max(1, Math.abs(a), Math.abs(b));

/** 式を、関係の記号（= ≒ など）で切る */
function cutRel(ms: readonly M[]): { rel: string; ms: M[] }[] {
  const out: { rel: string; ms: M[] }[] = [{ rel: '', ms: [] }];
  const go = (x: M): void => {
    if (x.k === 'r') x.a.forEach(go);
    else if (x.k === 's' && x.f === 'e') out.push({ rel: x.v, ms: [] });
    else out[out.length - 1].ms.push(x);
  };
  ms.forEach(go);
  return out;
}

/** 途中式のどの行も正しいか。env は、文字の値（方程式の解など）。
 *  same0 は、「= …」と続く行の大きさ（問題の式の値）。省くと、はじめの行の値 */
function checkRows(sol: KitSolution, env: Env, code: string, same0?: number): number {
  let base = same0,
    seen = 0;
  const say = (ls: readonly Line[]): string => ls.map(lineText).join(' ／ ');
  for (const s of sol.S) {
    for (const [i, l] of s.lines.entries()) {
      if (l.kind === 'text') continue;
      if ((l.kind === 'calc' || l.kind === 'calc0') && cutRel([l.R]).length === 1) {
        /* 長い式は、2行に分けて書く。うしろの行は + や − で始まる。前の行といっしょに計算する */
        const rest = s.lines[i + 1],
          tail = (x: Line | undefined): boolean => x?.kind === 'calc0' && /^[+−]/.test(lineText(x));
        if (i && s.lines[i - 1].kind === 'calc' && tail(l)) continue;
        /* 「= …」で続く行。はじめの式と、いつも同じ大きさ */
        try {
          const v = valOf([l.R], env) + (l.kind === 'calc' && tail(rest) && rest.kind === 'calc0' ? valOf([rest.R], env) : 0);
          base ??= v;
          assert.ok(same(v, base), `?q=${code}：${say([l])} は ${v} で、${base} とちがう`);
          seen++;
        } catch (e) {
          if (!(e instanceof Words)) throw e;
        }
        continue;
      }
      const ps = cutRel(partsOf(l));
      let prev: number | null = null;
      ps.forEach((p, i) => {
        let v: number | null = null;
        try {
          v = valOf(p.ms, env);
        } catch (e) {
          if (!(e instanceof Words)) throw e;
        }
        if (i && prev !== null && v !== null) {
          if (p.rel === '=') assert.ok(same(prev, v), `?q=${code}：${say([l])} が正しくない（${prev} と ${v}）`);
          else if (p.rel === '≒') assert.ok(same(prev, v, 0.002), `?q=${code}：${say([l])} が、およその値になっていない（${prev} と ${v}）`);
          seen++;
        }
        prev = v;
      });
    }
  }
  return seen;
}

/** 答えの形：√の中が最小の自然数、分母に√が無い、まとめ残しが無い、約分ずみ */
function tidy(a: string, code: string): void {
  const roots = [...a.matchAll(/√\{(\d+)\}/g)].map((m) => Number(m[1]));
  for (const n of roots) {
    assert.ok(n > 1, `?q=${code}：${a} に √1 がある`);
    for (let k = 2; k * k <= n; k++) assert.ok(n % (k * k) !== 0, `?q=${code}：${a} の √${n} は、まだ外へ出せる`);
  }
  assert.equal(new Set(roots).size, roots.length, `?q=${code}：${a} に、まとめられる項が残っている`);
  assert.ok(!/\/[^\]]*√/.test(a), `?q=${code}：${a} の分母に√がある`);
  assert.ok(!/[×÷(]/.test(a), `?q=${code}：${a} に、計算が残っている`);
  for (const m of a.matchAll(/\[(\d+)(?:√\{\d+\})?\/(\d+)\]/g)) {
    const g = (x: number, y: number): number => (y ? g(y, x % y) : x);
    assert.equal(g(Number(m[1]), Number(m[2])), 1, `?q=${code}：${a} が約分できる`);
  }
}

/* ==== 型ごとの、別の確かめ方 ==== */

/** 問題と答えから、正しいかを確かめる。どの型も、この単元の計算の部品は使わない */
function verify(v: Vals, sol: KitSolution, code: string): void {
  const f = v.f.map((a) => nodesStr(a)),
    A = mathIn(sol.answer);
  const ok = (got: number, want: number): void => assert.ok(same(got, want), `?q=${code}：答え ${sol.answer}（${got}）が、${want} と合わない`);
  assert.ok(A.length, `?q=${code}：答えに式が無い`);
  switch (v.k) {
    case 'calc': {
      ok(num(A[0]), num(f[0]));
      assert.ok(checkRows(sol, {}, code, num(f[0])) > 0);
      break;
    }
    case 'simp':
      ok(num(A[0]), Math.sqrt(num(f[0])));
      checkRows(sol, {}, code, Math.sqrt(num(f[0])));
      break;
    case 'into': {
      const want = num(f[0]) * Math.sqrt(num(f[1]));
      ok(num(A[0]), want);
      checkRows(sol, {}, code, want);
      assert.match(A[0], /^-?√\{\d+\}$/, `?q=${code}：√だけの形でない`);
      return;
    }
    case 'rat':
      ok(num(A[0]), num(f[0]) / num(f[1]));
      checkRows(sol, {}, code, num(f[0]) / num(f[1]));
      break;
    case 'val': {
      const x = num(f[0]);
      ok(num(A[0]), num(f[1], { x }));
      assert.ok(checkRows(sol, { x }, code, num(f[1], { x })) > 1);
      break;
    }
    case 'apv': {
      /* 値を入れる前の行は、ほんとうの大きさ。入れたあとの行は、√n を打った小数におきかえて計算した大きさ */
      const n = num(f[0]),
        a = num(f[1]),
        c = num(f[2]) / Math.sqrt(n),
        got = num(A[0]),
        i = sol.S.findIndex((s) => s.label === '√の値を入れる');
      assert.ok(i > 0, `?q=${code}：値を入れる手が無い`);
      checkRows({ ...sol, S: sol.S.slice(0, i) }, {}, code, num(f[2]));
      if (Math.abs(c * n - Math.round(c * n)) < 1e-9) assert.ok(same(got, c * a, 5.1e-4), `?q=${code}：答え ${sol.answer} が ${c * a} と合わない`);
      assert.ok(Math.abs(got - num(f[2])) < 0.06 * (1 + Math.abs(c)), `?q=${code}：答え ${sol.answer} が、ほんとうの値 ${num(f[2])} から遠い`);
      if (!sol.answer.startsWith('約')) checkRows({ ...sol, S: sol.S.slice(i) }, {}, code, got);
      return;
    }
    case 'val2': {
      const e = { x: num(f[0]), y: num(f[1]) };
      ok(num(A[0]), num(f[2], e));
      assert.ok(checkRows(sol, e, code, num(f[2], e)) > 1);
      break;
    }
    case 'eq': {
      const x = num(A[0].replace(/^x=/, '')),
        [l, r] = f[0].split('=');
      ok(num(l, { x }), num(r, { x }));
      assert.ok(checkRows(sol, { x }, code) > 0);
      break;
    }
    case 'sim': {
      const m = Object.fromEntries(A.flatMap((s) => s.split(',')).map((s) => s.split('='))) as Record<string, string>;
      const e = { x: num(m.x), y: num(m.y) };
      for (const s of f) {
        const [l, r] = s.split('=');
        ok(num(l, e), num(r, e));
      }
      assert.ok(checkRows(sol, e, code) > 2);
      tidy(m.x, code);
      tidy(m.y, code);
      return;
    }
    case 'side':
      ok(num(A[0]) ** 2, num(f[0]));
      checkRows(sol, { x: num(A[0]) }, code);
      break;
    case 'sum':
      ok(num(A[0]) ** 2, num(f[0]) ** 2 + num(f[1]) ** 2);
      break;
    case 'times':
      ok(num(A[0]) ** 2, num(f[1]) * num(f[0]) ** 2);
      break;
    case 'rect': {
      const [h, w] = f.map((s) => num(s));
      ok(num(A[0]), v.o[0] === 'a' ? h * w : 2 * (h + w));
      break;
    }
    case 'cut': {
      const d = num(f[0]) * (v.o[0] === 'r' ? 2 : 1);
      ok(2 * num(A[0]) ** 2, d * d);
      checkRows(sol, { x: num(A[0]) }, code);
      break;
    }
    case 'paper': {
      const a = num(f[0]),
        x = num(A[0]);
      ok(v.o[0] === 's' ? x / a : a / x, Math.SQRT2);
      checkRows(sol, { x }, code);
      break;
    }
    case 'quake':
      ok(num(A[0]), 1000 ** ((num(f[0]) - num(f[1])) / 2));
      break;
    default:
      assert.fail(`確かめ方を書いていない型 ${v.k}`);
  }
  tidy(A[0].replace(/^x=/, ''), code);
}

test('rootcalc：どのレベルの答えも、別の計算と合い、√の中が最小で、分母に√が無い', () => {
  const kinds = new Set<string>();
  for (const lv of [1, 2, 3, 4])
    for (const { v, sol, code } of problems(theme, lv, 200)) {
      verify(v, sol, code);
      kinds.add(v.k);
    }
  /* どの型も、どこかのレベルに出てくる */
  assert.deepEqual(
    theme.kinds.map((k) => k.k).filter((k) => !kinds.has(k)),
    [],
  );
});
test('rootcalc：入力の例と、まとめの例題の答えも、別の計算と合う', () => {
  for (const v of [...theme.kinds.flatMap((k) => k.ex), ...theme.points.flatMap((p) => (p.ex ? [p.ex] : []))]) verify(v, theme.solve(theme.read(v)), `${v.k} ${v.f.map(nodesStr).join(' ')}`);
});

test('rootcalc：やってみるの「まちがい」に、正解と等しい式が入っていない', () => {
  let n = 0;
  /* 「×」の付いた式だけの選択肢を、小数で計算してくらべる。ことばや文字の入ったものは、くらべられない */
  const at = (a: string): number | null => {
    const m = /^\$([^$]*)\$$/.exec(a);
    try {
      return m ? num(m[1]) : null;
    } catch (e) {
      if (e instanceof Words) return null;
      throw e;
    }
  };
  for (const lv of [1, 2, 3, 4])
    for (const { sol, code } of problems(theme, lv, 100))
      for (const q of sol.G.flatMap((g) => g.quiz ?? [])) {
        /* 素因数分解のとちゅう（100×2）は、大きさは同じで、分け方が足りないまちがい */
        if (q.q?.includes('素因数分解')) continue;
        const ok = at(q.ok);
        if (ok === null) continue;
        for (const x of q.ng) {
          const v = at(x.a);
          if (v === null) continue;
          n++;
          assert.ok(!same(ok, v, 1e-9), `?q=${code}：${q.q} の ${x.a} は、正解の ${q.ok} と等しい`);
        }
      }
  assert.ok(n > 1000, `くらべた数が少ない：${n}`);
});
test('rootcalc：√の値を使う問題（√3＝1.732 のときの √12 など）', () => {
  for (const [n, a, e, want] of [
    ['3', '1.732', '√{12}', '$3.464$'],
    ['3', '1.732', '[6/√3]', '$3.464$'],
    ['2', '1.414', '[1/√2]', '$0.707$'],
    ['3', '1.732', '√{0.03}', '$0.1732$'],
    ['3', '1.732', '(√3+1)^2', '$7.464$'],
    ['3', '1.732', '[1/√3]', '約 $0.577$'],
    ['3', '1.732', '-√{27}', '$-5.196$'],
  ])
    assert.equal(solveOf(theme, 'apv', [n, a, e]).answer, want, e);
  throwsUser(theme, 'apv', ['3', '1.732', '√{18}'], [], '√2 が残ります');
  throwsUser(theme, 'apv', ['3', '2', '√{12}'], [], '約 1.732');
});
test('rootcalc：出題のくばり方', () => {
  for (const { v } of problems(theme, 1, 200)) assert.notEqual(v.k, 'quake', '地震の問題は、レベル1には長すぎる');
  for (const lv of [1, 2])
    for (const { v, code } of problems(theme, lv, 200)) {
      const f = v.f.map(nodesStr);
      /* 「1辺 3 cm を 3 倍」は、どちらの 3 か分からなくなる */
      if (v.k === 'times' && v.o[0] !== 'p') assert.notEqual(f[0], f[1], code);
      /* √6×√6÷√2 は、√の中をまとめる練習にならない */
      if (v.k === 'calc') assert.doesNotMatch(f[0], /(√\{\d+\})×\1/, code);
    }
});
test('rootcalc：集めただけの帯には、まだ計算していない式を書く（「1」や「√3」だけにしない）', () => {
  const sol = solveOf(theme, 'calc', ['2-√3-9-2√3']);
  const labels = (i: number): string[] => (sol.S[i].fig?.els ?? []).filter((e) => e.id.startsWith('l')).map((e) => String((e as { v?: unknown }).v));
  const at = sol.S.findIndex((x) => x.label === '√が同じ項を集める');
  assert.ok(at > 0);
  assert.deepEqual(labels(at).filter((t) => t === '1' || t === '√{3}'), []);
  assert.ok(labels(at).includes('2-9'), labels(at).join(' '));
});

/* ==== この単元で受けもつ、教科書の問題 ==== */

const ans = (k: string, f: (string | number)[], o: string[] = []): string[] => mathIn(solveOf(theme, k, f, o).answer);

test('rootcalc：√をふくむ式', () => {
  for (const [s, a] of [
    /* 乗法・除法 */
    ['√3×√5', '√{15}'],
    ['√{18}÷√2', '3'],
    ['-√2×√7', '-√{14}'],
    ['2√3×4√5', '8√{15}'],
    ['√2×√8', '4'],
    ['√{12}×√{45}', '6√{15}'],
    ['2√6×√8÷√3', '8'],
    ['√{48}÷√6×√2', '4'],
    /* × を省いた続きは、ひとまとまりのわる数 */
    ['6√{10}÷2√5', '3√{2}'],
    ['√3÷√5', '[√{15}/5]'],
    ['(-√3)×(-√6)', '3√{2}'],
    ['(-√3)^2', '3'],
    ['(2√3)^2', '12'],
    ['√0', '0'],
    /* 加法・減法 */
    ['3√2+5√2', '8√{2}'],
    ['√{12}+√{27}', '5√{3}'],
    ['√8-√{18}+√{50}', '4√{2}'],
    ['[6/√3]+√{27}', '5√{3}'],
    ['[6/√3]-√{27}', '-√{3}'],
    ['5√3-√3', '4√{3}'],
    ['√8+√2', '3√{2}'],
    ['√{12}-2√3', '0'],
    ['4√3+√5-√3', '3√{3}+√{5}'],
    ['7+2√5-3', '4+2√{5}'],
    /* 展開 */
    ['√2(√6+3)', '2√{3}+3√{2}'],
    ['(√5+√2)^2', '7+2√{10}'],
    ['(√5-√2)^2', '7-2√{10}'],
    ['(√7+2)(√7-2)', '3'],
    ['(√3+1)(√3-4)', '-1-3√{3}'],
    ['(√3+2)(√3-1)', '1+√{3}'],
    ['(√6+√2)(√6-√2)', '4'],
    ['(2√3+1)^2', '13+4√{3}'],
    ['(√3+1)^2-√{12}', '4'],
    ['(√2+√3)(√5+1)', null],
    /* 項が2つあるかっこに、負の数をかける・わる */
    ['(√5-2)×(-3)', '-3√{5}+6'],
    ['(√5-2)(-√3)', '-√{15}+2√{3}'],
    ['5-(√5-2)×(-3)', '-1+3√{5}'],
    ['(√5-2)÷(-√3)', '-[√{15}/3]+[2√{3}/3]'],
    ['[9√5-6/-√7]', null],
    /* 2つの項のかっこと、1つの数の2乗がまじった式 */
    ['(1-√{15})(√8-√2)^2', '2-2√{15}'],
    /* 分数に整数をかける */
    ['√{13}-[4√5/3]×13', '√{13}-[52√{5}/3]'],
  ] as const) {
    const r = solveOf(theme, 'calc', [s]);
    const got = mathIn(r.answer)[0];
    if (a !== null) {
      assert.ok(same(num(got), num(a)), `${s} = ${got}`);
      assert.ok(got === a || got.length === a.length, `${s}：書き方が ${got}（${a} のはず）`);
    }
    checkRows(r, {}, s, num(s));
    tidy(got, s);
  }
});
test('rootcalc：√2＋√3 は、√5 にまとめない', () => {
  const r = solveOf(theme, 'calc', ['√2+√3']);
  assert.equal(mathIn(r.answer)[0], '√{2}+√{3}');
  assert.ok(r.S.some((s) => s.why));
});
test('rootcalc：√の中を簡単に・√の中へ入れる・分母の有理化', () => {
  for (const [n, a] of [
    ['72', '6√{2}'],
    ['[7/9]', '[√{7}/3]'],
    ['0.03', '[√{3}/10]'],
    ['0.5', '[√{2}/2]'],
    ['49', '7'],
    ['30', '√{30}'],
    ['[1/2]', '[√{2}/2]'],
    ['0.25', '[1/2]'],
    ['1', '1'],
  ])
    assert.equal(ans('simp', [n])[0], a, `√${n}`);
  assert.equal(ans('into', [3, 2])[0], '√{18}');
  assert.equal(ans('into', [-2, 7])[0], '-√{28}');
  for (const [n, d, a] of [
    ['1', '√2', '[√{2}/2]'],
    ['6', '√3', '2√{3}'],
    ['3', '2√6', '[√{6}/4]'],
    ['√2', '3√5', '[√{10}/15]'],
    ['√3', '√{20}', '[√{15}/10]'],
    ['√3+1', '√2', null],
  ] as const) {
    const got = ans('rat', [n, d])[0];
    if (a) assert.equal(got, a, `${n}/${d}`);
    tidy(got, `${n}/${d}`);
  }
});
test('rootcalc：式の値は、因数分解してから入れる', () => {
  assert.equal(ans('val', ['√3+1', 'x^2-2x+1'])[0], '3');
  assert.equal(ans('val2', ['√5+√2', '√5-√2', 'x^2-y^2'])[0], '4√{10}');
  assert.equal(ans('val2', ['√5+√2', '√5-√2', 'x^2+xy+y^2'])[0], '17');
  /* 因数分解した式が、途中に出てくる */
  const t = (k: string, f: string[]): string => solveOf(theme, k, f).S.flatMap((s) => s.lines.map(lineText)).join('\n');
  assert.match(t('val', ['√3+1', 'x^2-2x+1']), /\(x − 1\)²/);
  assert.match(t('val2', ['√5+√2', '√5-√2', 'x^2-y^2']), /\(x \+ y\)\(x − y\)/);
  /* 符号だけがちがう組でなければ、そのまま入れる */
  assert.doesNotMatch(t('val2', ['√3+1', '√2', 'x^2-y^2']), /\(x \+ y\)\(x − y\)/);
  assert.equal(ans('val2', ['√3+1', '√2', 'x^2-y^2'])[0], '2+2√{3}');
});
test('rootcalc：係数に√がある方程式・連立方程式', () => {
  assert.equal(ans('eq', ['√3x=6'])[0], 'x=2√{3}');
  assert.equal(ans('eq', ['√2x-√6=√{24}'])[0], 'x=3√{3}');
  assert.equal(ans('eq', ['√5x=0'])[0], 'x=0');
  /* 文字が右がわだけにある式は、左右を入れかえてから解く */
  assert.equal(ans('eq', ['√{24}=√2x'])[0], 'x=2√{3}');
  assert.equal(ans('eq', ['[8/2]=x'])[0], 'x=4');
  assert.equal(ans('eq', ['x=10-8√{12}'])[0], 'x=10-16√{3}');
  assert.match(solveOf(theme, 'sim', ['√2x+y=5', 'x-√2y=√2']).answer, /x=2√\{2\}.*y=1/);
  /* 右辺がどちらも 0 */
  assert.match(solveOf(theme, 'sim', ['√8x+y=0', '4x-2√2y=0']).answer, /x=0.*y=0/);
});
test('rootcalc：面積と長さ・紙・地震', () => {
  assert.equal(ans('sum', [2, 4], ['c'])[0], '2√{5}');
  assert.equal(ans('times', [3, 2], ['s'])[0], '3√{2}');
  assert.equal(ans('cut', [20], ['d'])[0], '10√{2}');
  assert.equal(ans('cut', [10], ['r'])[0], '10√{2}');
  assert.equal(ans('paper', [21], ['s', 'c'])[0], '21√{2}');
  assert.match(solveOf(theme, 'quake', [7, 6]).answer, /10√\{10\}.*約\s32 倍/);
  /* √2＋√50 のように、計算すると1つの項になる長さも、かっこに入れてかける */
  for (const [h, w, o, a] of [
    ['7', '√2+√{50}', 'a', '42√{2}'],
    ['√2+√8', '√2+√{50}', 'a', '36'],
    ['√8+√2', '√3', 'a', '3√{6}'],
    ['√5+√2', '√5-√2', 'a', '3'],
  ])
    assert.equal(ans('rect', [h, w], [o])[0], a, `${h} と ${w} の長方形`);
  assert.equal(ans('cut', ['√2+√8'], ['d'])[0], '3');
  assert.equal(ans('cut', ['1+2'], ['r'])[0], '3√{2}');
});

test('rootcalc：解けない入力は、画面に出せる文で断る', () => {
  throwsUser(theme, 'calc', ['']);
  throwsUser(theme, 'calc', ['5']);
  throwsUser(theme, 'calc', ['6-1'], [], '√の入った式');
  throwsUser(theme, 'calc', ['√{30}']);
  throwsUser(theme, 'calc', ['√3+']);
  throwsUser(theme, 'calc', ['√3÷0']);
  throwsUser(theme, 'calc', ['[√3/0]']);
  throwsUser(theme, 'calc', ['√{-3}']);
  throwsUser(theme, 'calc', ['√{√2}']);
  /* 分母に項が2つある形は、高校で習う */
  throwsUser(theme, 'calc', ['[1/√3+1]'], [], '高校');
  throwsUser(theme, 'rat', ['1', '√3+√2'], [], '高校');
  throwsUser(theme, 'rat', ['1', '0']);
  throwsUser(theme, 'rat', ['√2', '3']);
  throwsUser(theme, 'simp', ['0']);
  throwsUser(theme, 'simp', ['-4']);
  throwsUser(theme, 'val', ['√3+1', '5']);
  throwsUser(theme, 'eq', ['x^2=3']);
  throwsUser(theme, 'eq', ['√3x']);
  throwsUser(theme, 'eq', ['√2x=√2x+1']);
  /* もう解けている式 */
  throwsUser(theme, 'eq', ['x=3']);
  throwsUser(theme, 'eq', ['-3=x']);
  throwsUser(theme, 'sim', ['√2x+y=5', '√2x+y=3']);
  throwsUser(theme, 'side', ['-3']);
  throwsUser(theme, 'sum', ['0', '3'], ['c']);
  throwsUser(theme, 'quake', ['5', '7']);
});

/* ==== ほかの単元も使う部品（src/kit/roots.ts） ==== */

/** 部品だけで解いて、行と答えを返す */
function part(run: (b: ReturnType<typeof steps>) => void): KitSolution {
  const b = steps();
  b.start(ctr('x'), { label: '式', desc: '式', goal: '式' });
  run(b);
  return b.done({ answer: '', check: '' });
}

test('roots：foldRoot は、1まとまりで計算し、行の大きさが変わらない', () => {
  for (const [s, a] of [
    ['√{45}', '3√{5}'],
    ['√{49}', '7'],
    ['[6/√3]', '2√{3}'],
    ['√{4^2+6^2}', '2√{13}'],
    ['√{13^2-5^2}', '12'],
    ['[1/2]×6×3√3', '9√{3}'],
    ['[1/3]×π×4', null],
    ['2√5×√5', '10'],
  ] as const) {
    if (a === null) continue;
    const sol = part((b) => {
      const v = foldRoot(b, s, { line: (m) => eq('x', m) });
      assert.ok(same(v.reduce((t, r) => t + (r.c.n / r.c.d) * Math.sqrt(r.n), 0), num(s)), s);
    });
    assert.equal(sol.G.length, 2, `${s} が1まとまりにならない`);
    const last = sol.S[sol.S.length - 1].lines[0];
    assert.equal(lineText(last), lineText(eq('x', a)), s);
    checkRows(sol, { x: num(s) }, s);
  }
  /* 1手も要らない式では、行を足さない */
  assert.equal(part((b) => void foldRoot(b, '√{30}')).S.length, 1);
});
test('roots：でたらめに作った式でも、どの行も同じ大きさで、答えの形が整っている', () => {
  const t = makeTools(seeded('roots'));
  const root = (): string => `√{${t.pick([2, 3, 5, 6, 7, 8, 12, 18, 20, 27, 48, 50])}}`,
    mono = (): string => t.pick([root(), root(), `${t.ri(2, 5)}${root()}`, String(t.ri(1, 9))]),
    two = (): string => `${mono()}${t.pick(['+', '-'])}${mono()}`,
    op = (): string => t.pick(['×', '÷']);
  const SHAPES: (() => string)[] = [
    () => `${mono()}${op()}${mono()}${op()}${mono()}`,
    () => `(-${mono()})${op()}${mono()}`,
    () => `${mono()}-${mono()}${op()}${mono()}+${mono()}`,
    () => `${mono()}(${two()})-${mono()}`,
    () => `(${two()})(${two()})`,
    () => `(${two()})^2${t.pick(['+', '-'])}${mono()}`,
    () => `(${two()})${op()}(-${mono()})`,
    () => `[${two()}/${root()}]-[${mono()}/${t.ri(2, 6)}]`,
    () => `(${two()})×(${root()})^2`,
  ];
  for (let i = 0; i < 270; i++) {
    const s = SHAPES[i % SHAPES.length]();
    const b = steps(),
      r = new RootCalc(b, s, { quiz: true, fig: true });
    b.start(r.line(true), { label: '式', desc: '式', goal: '式', fig: r.fig() });
    r.run();
    const sol = b.done({ answer: `$${r.answer}$`, check: r.check() });
    checkRows(sol, {}, s, num(s));
    assert.ok(same(num(r.answer), num(s)), `${s} = ${r.answer}`);
    tidy(r.answer, s);
    for (const x of sol.S) if (x.fig) assert.deepEqual(sceneProblems(x.fig), [], `${s} の図`);
  }
});
test('roots：foldRoot を続けて2回使っても、id がぶつからない', () => {
  const sol = part((b) => {
    foldRoot(b, '√{45}', { line: (m) => eq('x', m) });
    b.add(eq('y', '√{20}'), { label: '次の式', goal: '式', desc: '式', fresh: true });
    foldRoot(b, '√{20}', { line: (m) => eq('y', m) });
  });
  const ids = (l: Line): string[] => [...JSON.stringify(l).matchAll(/"id":"([^"]+)"/g)].map((m) => m[1]);
  const first = new Set(sol.S.filter((s) => lineText(s.lines[0]).startsWith('x = ')).flatMap((s) => s.lines.flatMap(ids)));
  for (const s of sol.S.filter((t) => lineText(t.lines[0]).startsWith('y'))) for (const i of s.lines.flatMap(ids)) assert.ok(!first.has(i), `id ${i} が2回目にも出てくる`);
});
test('roots：pmRoot は、解の公式の p±√n を、約分までする', () => {
  for (const [p, n, d] of [
    [-3, 5, 2],
    [-4, 12, 2],
    [-6, 72, 6],
    [2, 20, 4],
    [5, 49, 6],
    [0, 48, 4],
    [4, 8, -2],
  ]) {
    let r = { p: { n: 0, d: 1 }, c: { n: 0, d: 1 }, n: 0 };
    part((b) => {
      r = pmRoot(b, { p, n, d }, { line: (m) => eq('x', m) });
    });
    const got = [1, -1].map((s) => r.p.n / r.p.d + ((s * r.c.n) / r.c.d) * Math.sqrt(r.n)).sort((a, b) => a - b),
      want = [1, -1].map((s) => (p + s * Math.sqrt(n)) / d).sort((a, b) => a - b);
    assert.ok(same(got[0], want[0]) && same(got[1], want[1]), `(${p}±√${n})/${d}`);
  }
});
test('roots：putIn・finalMx・sameRoot', () => {
  part((b) => assert.equal(putIn(b, 3, 2), 18));
  assert.equal(finalMx('√{12}+√{27}'), '5√{3}');
  assert.equal(finalMx('[6/√3]'), '2√{3}');
  assert.ok(sameRoot('$√{8}$', '$2√{2}$'));
  assert.ok(!sameRoot('$√{8}$', '$√{2}$'));
  /* 答えは、計算しおわったあとに読む */
  const b = steps(),
    r = new RootCalc(b, '√{8}+√{2}', {});
  b.start(r.line(true), { label: '式', desc: '式', goal: '式' });
  r.run();
  assert.equal(r.answer, '3√{2}');
});

/* でたらめな入力をためす道具（scripts/fuzz.ts）が見つけて、直したもの。また同じ所がこわれたら、ここで気づけるようにする */
test('rootcalc：でたらめな入力で見つけた不具合が、もどっていない', () => {
  const ok = (k: string, f: string[], o: string[] = []): void => assert.deepEqual(lintVals(theme, vals(k, f, o)).problems, [], `${k} ${f.join(' ; ')}`);
  ok('rect', ['√{5}-0', '√{5}+2'], ['l']); // −0 を消すだけの、行の無いまとまりができていた
  ok('val', ['15', 'x^{2}-16']); // √ の出てこない式で、なぜ？が足りなかった
  ok('rat', ['0', '√{10}']); // 答えが 0 のとき、問いが無かった
});
