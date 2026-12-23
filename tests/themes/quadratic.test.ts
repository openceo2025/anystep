/* 二次方程式STEP のテスト。答えは「もとの式に、ふつうの数（JS の計算）を入れて成り立つか」で確かめる。 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { UserError } from '../../src/core/step.ts';
import { lintVals } from '../../src/kit/lint.ts';
import { vals } from '../../src/kit/vals.ts';
import { theme } from '../../src/steps/quadratic/theme.ts';
import type { P } from '../../src/steps/quadratic/core.ts';
import type { KitSolution } from '../../src/kit/theme.ts';
import { checkTheme, mathIn, N, problems, solveOf, throwsUser } from '../theme-kit.ts';

checkTheme(theme);

/** 記法を、ふつうの数で計算する小さな計算機（部品の計算は使わない）。at は文字に入れる数 */
function num(s: string, at: Record<string, number> = {}): number {
  let i = 0;
  const sum = (): number => {
    let v = 0,
      sg = 1;
    if (s[i] === '-') (sg = -1), i++;
    else if (s[i] === '+') i++;
    v = sg * prod();
    while (s[i] === '+' || s[i] === '-') {
      const k = s[i++] === '-' ? -1 : 1;
      v += k * prod();
    }
    return v;
  };
  const prod = (): number => {
    let v = pow();
    while (i < s.length && !'+-)]}/'.includes(s[i])) {
      if (s[i] === '×') i++;
      v *= pow();
    }
    return v;
  };
  const pow = (): number => {
    const b = atom();
    return s[i] === '^' ? (i++, b ** atom()) : b;
  };
  const atom = (): number => {
    const c = s[i++];
    if (c === '(' || c === '{') {
      const v = sum();
      i++;
      return v;
    }
    if (c === '[') {
      const n = sum();
      i++;
      const d = sum();
      i++;
      return n / d;
    }
    if (c === '√') return Math.sqrt(atom());
    if (/\d/.test(c)) {
      let t = c;
      while (/[\d.]/.test(s[i] ?? '')) t += s[i++];
      return Number(t);
    }
    assert.ok(c in at, `読めない文字 ${c}（${s}）`);
    return at[c];
  };
  const v = sum();
  assert.equal(i, s.length, `読みのこし：${s}`);
  return v;
}
const near = (a: number, b: number): boolean => Math.abs(a - b) < 1e-6 * (1 + Math.abs(a));
/** 答えの文から、x の値をぜんぶ読む（± は2つに） */
const xsOf = (ans: string): number[] =>
  mathIn(ans)
    .filter((m) => m.startsWith('x='))
    .flatMap((m) => (m.includes('±') ? [num(m.slice(2).replace('±', '-')), num(m.slice(2).replace('±', '+'))] : [num(m.slice(2))]));
/** 左辺 − 右辺 の符号が変わる所と 0 になる所の数。解の個数を、解き方とは別に数える（二次式の判別をせず、3点から係数を出す） */
function countRoots(f: (x: number) => number): number {
  const c = f(0),
    a = (f(1) + f(-1)) / 2 - c,
    b = (f(1) - f(-1)) / 2;
  assert.ok(near(f(3), 9 * a + 3 * b + c), '2次より高い式になっている');
  if (Math.abs(a) < 1e-9) return Math.abs(b) < 1e-9 ? -1 : 1;
  const low = f(-b / (2 * a)) * Math.sign(a);
  return Math.abs(low) < 1e-7 ? 1 : low > 0 ? 0 : 2;
}

function check(p: P, sol: KitSolution, code: string): void {
  const ans = sol.answer;
  switch (p.k) {
    case 'eq': {
      const f = (x: number): number => num(p.L.s, { x }) - num(p.R.s, { x });
      const xs = xsOf(ans),
        n = countRoots(f);
      if (n >= 0) assert.equal(new Set(xs.map((x) => x.toFixed(6))).size, n, `解の数 ${code} ${ans}`);
      for (const x of xs) assert.ok(Math.abs(f(x)) < 1e-6, `${code} ${ans}`);
      return;
    }
    case 'sq': {
      const [sq, h] = mathIn(ans).map((m) => num(m.slice(2)));
      const b = p.b.n / p.b.d,
        s = b < 0 ? -1 : 1;
      for (const x of [0, 1, -2, 3.5]) assert.ok(near(x * x + b * x + sq, (x + s * h) ** 2), code);
      return;
    }
    case 'chk': {
      const hit = p.xs.map((x) => x.n / x.d).filter((x) => near(num(p.L.s, { x }), num(p.R.s, { x })));
      assert.deepEqual(
        mathIn(ans).map((m) => num(m)),
        hit,
        code,
      );
      return;
    }
    case 'is': {
      /* 3つおきの差（4点）で、いちばん高い次数が 2 かを見る */
      const names = p.eqs
        .map((e, i) => {
          const f = (x: number): number => num(e.L.s, { x }) - num(e.R.s, { x });
          const d2 = f(2) - 2 * f(1) + f(0),
            d3 = f(3) - 3 * f(2) + 3 * f(1) - f(0);
          return near(d3, 0) && !near(d2, 0) ? 'アイウ'[i] : '';
        })
        .filter(Boolean);
      assert.equal(ans, names.join('、') || 'どれもちがう', code);
      return;
    }
    case 'der': {
      /* 公式の a・b・c に数を入れた2つの値と、答えの2つの解が、どちらも、もとの式で成り立つ */
      const [F, ...rest] = mathIn(ans);
      const f = (x: number): number => p.a * x * x + p.b * x + p.c;
      const by = xsOf(`$${F}$`.replace(/a/g, `(${p.a})`).replace(/b/g, `(${p.b})`).replace(/c/g, `(${p.c})`)),
        xs = rest.flatMap((m) => xsOf(`$${m}$`));
      assert.equal(xs.length, 2, code);
      for (const x of [...by, ...xs]) assert.ok(Math.abs(f(x)) < 1e-6, `${code} ${ans}`);
      assert.ok(!near(xs[0], xs[1]) && by.every((x) => xs.some((y) => near(x, y))), code);
      return;
    }
    case 'num': {
      const xs = xsOf(ans);
      const s = p.more ? 1 : -1;
      for (const x of xs) {
        assert.ok(near(x * x, p.m * x + s * p.d), code);
        if (p.pos) assert.ok(x > 0, code);
      }
      const D = p.m ** 2 + 4 * s * p.d;
      const all = D < 0 ? [] : [(p.m - Math.sqrt(D)) / 2, (p.m + Math.sqrt(D)) / 2];
      assert.equal(xs.length, new Set(all.filter((x) => !p.pos || x > 1e-9)).size, code);
      return;
    }
    case 'sub': {
      /* 方程式を本当に解いて、2つの解をどちらも式に入れてみる */
      const g = (x: number): number => num(p.L.s, { x }) - num(p.R.s, { x });
      const c0 = g(0),
        a2 = (g(1) + g(-1)) / 2 - c0,
        a1 = (g(1) - g(-1)) / 2;
      for (const s of [1, -1]) assert.ok(near(num(p.V.s, { a: (-a1 + s * Math.sqrt(Math.max(0, a1 * a1 - 4 * a2 * c0))) / (2 * a2) }), num(mathIn(ans)[0])), code);
      return;
    }
    case 'ab': {
      const [a, b] = mathIn(ans).map((m) => num(m.slice(2)));
      const x = p.p.n / p.p.d,
        y = p.q.n / p.q.d;
      for (const z of [x, y]) assert.ok(near(z * z + a * z + b, 0), code);
      assert.ok(near(x + y, -a), code);
      return;
    }
    default: {
      const a = num(mathIn(ans)[0].slice(2));
      const f = (x: number): number => num(p.L.s, { x, a }) - num(p.R.s, { x, a });
      let r: number;
      if (p.k === 'one') r = p.r.reduce((s, t) => s + (t.c.n / t.c.d) * Math.sqrt(t.n), 0);
      else {
        const g = (x: number): number => num(p.L1.s, { x }) - num(p.R1.s, { x });
        const c = g(0),
          A = (g(1) + g(-1)) / 2 - c,
          B = (g(1) - g(-1)) / 2;
        const [u, w] = [-1, 1].map((k) => (-B + k * Math.sqrt(B * B - 4 * A * c)) / (2 * A));
        r = p.big ? Math.max(u, w) : Math.min(u, w);
      }
      assert.ok(Math.abs(f(r)) < 1e-6, `${code} 分かっている解が合わない ${ans}`);
      const o = xsOf(ans);
      if (countRoots(f) === 2) {
        assert.equal(o.length, 1, code);
        assert.ok(Math.abs(f(o[0])) < 1e-6 && !near(o[0], r), `${code} ${ans}`);
      } else assert.equal(o.length, 0, code);
    }
  }
}

for (const lv of [1, 2, 3, 4])
  test(`レベル${lv}：200問の答えを、もとの式に入れると成り立つ`, () => {
    for (const { p, sol, code } of problems(theme, lv, Math.max(N, 200))) check(p, sol, code);
  });

test('入力の例も、答えが正しい', () => {
  for (const k of theme.kinds)
    for (const v of k.ex) {
      const p = theme.read(v);
      check(p, theme.solve(p), JSON.stringify(v));
    }
});

const eqA = (L: string, R: string, m: string = 'auto'): string => solveOf(theme, 'eq', [L, R], [m]).answer;
test('特別な場合：解がない・重なる・x² が消える・いつでも成り立つ', () => {
  assert.match(eqA('x^2', '-4'), /ない/);
  assert.match(eqA('x^2+x+1', '0', 'formula'), /ない/);
  assert.equal(eqA('x^2-6x+9', '0'), '$x=3$');
  assert.equal(eqA('x(x+2)', 'x^2+6'), '$x=3$');
  assert.equal(eqA('x^2', '0'), '$x=0$');
  assert.match(eqA('(x+1)^2', 'x^2+2x+1'), /すべて|どんな|いつでも|ぜんぶ/);
  assert.equal(eqA('x^2', '5x'), '$x=0$、$x=5$');
  /* もう1つの解が無い（重なる） */
  assert.match(solveOf(theme, 'one', ['x^2+ax+9', '0', '-3']).answer, /無い/);
  /* 正の解が無い数の問題 */
  assert.match(solveOf(theme, 'num', ['1', '5'], ['less', 'pos']).answer, /ない/);
  assert.equal(solveOf(theme, 'is', ['3x=1', 'x^3=x', 'x^2=x^2+x']).answer, 'どれもちがう');
  assert.equal(solveOf(theme, 'chk', ['1,2', 'x^2', '25']).answer, '解は、この中に無い');
});

/* 作り手が思いつかない形でも、止まらずに、正しく解けること（x²−1/4＝0 で止まったことがある） */
test('いろいろな形の式を、5つの解き方ぜんぶで解いても、答えが正しい', () => {
  const sg = (s: string): string => (s.startsWith('-') ? s : `+${s}`);
  const ks = ['1', '4', '-9', '2', '-[1/4]', '[4/9]', '-[2/3]', '0.25', '-1.5', '12'];
  const forms: [string, string][] = ks.flatMap((k, i): [string, string][] => {
    const w = ks[(i + 3) % ks.length];
    return [
      ['x^2', k],
      [`x^2${sg(k)}`, '0'],
      [`3x^2${sg(k)}`, w],
      [`[1/2]x^2${sg(k)}`, '0'],
      [`x^2${sg(k)}x`, '0'],
      [`x^2${sg(k)}x`, w],
      [`(x${sg(k)})^2`, w],
      [`2(x-1)^2${sg(k)}`, '0'],
      [`(2x+3)^2`, k],
      [`(x${sg(k)})(x${sg(w)})`, '0'],
      [`(x-1)(x+3)`, k],
      [k, 'x^2-3x'],
      [`x^2${sg(k)}`, `x^2+2x`],
    ];
  });
  let n = 0;
  for (const [L, R] of forms)
    for (const m of ['auto', 'root', 'factor', 'formula', 'square']) {
      const v = vals('eq', [L, R], [m]);
      let p: P;
      try {
        p = theme.read(v);
      } catch (e) {
        /* 途中の式が長くなりすぎるものだけは、断ってよい */
        assert.ok(e instanceof UserError && /長く|多く/.test(e.message), `${L}=${R} ${m}：${(e as Error).message}`);
        continue;
      }
      check(p, theme.solve(p), `${L}=${R} ${m}`);
      n++;
    }
  assert.ok(n > 550, `解けたのは ${n}`);
});

test('えらんだ解き方が使える式では、その解き方で解く', () => {
  const by = (L: string, R: string, m: string): string => solveOf(theme, 'eq', [L, R], [m]).S.map((s) => s.label).join('・');
  assert.match(by('x^2', '9', 'formula'), /a・b・c を読みとる/);
  assert.match(by('x^2', '9', 'factor'), /どちらかが 0/);
  assert.match(by('x^2-9', '0', 'root'), /± をつける/);
});

test('x² が消える式や、x² の無い式を「二次方程式」と書かない', () => {
  const ask = (L: string, R: string): string => theme.ask!(theme.read(vals('eq', [L, R], ['auto']))).text ?? '';
  assert.match(ask('x(x+2)', 'x^2+6'), /^次の方程式/);
  assert.match(ask('x', '3'), /^次の方程式/);
  assert.match(ask('x^2', '4'), /二次方程式/);
});

/** 中にある文字列を、ぜんぶ取り出す */
const strings = (o: unknown): string[] => (typeof o === 'string' ? [o] : o && typeof o === 'object' ? Object.values(o).flatMap(strings) : []);
test('分数の2乗には、かっこをつける（分子だけの2乗に見えないように）', () => {
  const list: [string, string[], string[]][] = [
    ['eq', ['x^2+5x+1', '0'], ['square']],
    ['eq', ['x^2-[1/4]', '0'], ['auto']],
    ['eq', ['2x^2-5x+2', '0'], ['square']],
    ['der', ['2', '5', '1'], []],
    ['der', ['3', '-7', '1'], []],
    ['chk', ['[1/2],-[1/2],2', '2x^2-5x+2', '0'], []],
    ['one', ['2x^2+ax-3', '0', '-[3/2]'], []],
    ['ab', ['[1/2]', '-[1/3]'], []],
    ['sub', ['2x^2-6x-3', '0', 'a(a-3)'], []],
    ['sub', ['x^2', '5', '3a^2-1'], []],
    ['sub', ['x^2-3x-5', '0', '3a-a^2'], []],
    ['sq', ['5'], []],
    ['sq', ['-3'], []],
  ];
  for (const [k, f, o] of list) for (const s of strings(solveOf(theme, k, f, o))) assert.doesNotMatch(s, /\]\^/, `${k} ${f}`);
});

test('おかしな入力は、わけを言って断る', () => {
  throwsUser(theme, 'eq', ['5', '3'], ['auto'], 'x のある式');
  throwsUser(theme, 'eq', ['x^3', '8'], ['auto']);
  throwsUser(theme, 'eq', ['', '0'], ['auto']);
  throwsUser(theme, 'eq', ['(987x+123)(456x-789)', '(321x+654)(777x+111)'], ['auto']);
  throwsUser(theme, 'sq', ['0'], []);
  throwsUser(theme, 'der', ['0', '1', '1'], []);
  throwsUser(theme, 'der', ['1', '2', '1'], [], 'c を小さく');
  throwsUser(theme, 'chk', ['2,2', 'x^2', '4'], [], '同じ数');
  throwsUser(theme, 'chk', ['1', 'x+1', '2'], [], '二次方程式');
  throwsUser(theme, 'is', ['x^2', 'x=1', 'x=2'], []);
  throwsUser(theme, 'one', ['x^2+3x', '0', '1'], [], 'a のある式');
  throwsUser(theme, 'one', ['x^2+ax', '0', '0'], [], 'a が消えて');
  throwsUser(theme, 'one', ['x^2+ax+1', '0', '√2'], [], '√ が残って');
  throwsUser(theme, 'one', ['x^2+ax-a', '0', '1'], []);
  throwsUser(theme, 'sub', ['x^2-5x+2', '0', 'a^2-3a'], [], '同じ割合');
  throwsUser(theme, 'sub', ['x^2-5x+2', '0', 'a+1'], [], 'a² の項');
  throwsUser(theme, 'sub', ['x^2+x+2', '0', 'a^2+a'], [], '解がありません');
  throwsUser(theme, 'sub', ['(x+1)^2', '5', 'a^2+2a'], [], 'かっこをはずして');
  throwsUser(theme, 'two', ['x^2+1', '0', 'x^2+ax+1', '0'], ['big'], '2つになりません');
  throwsUser(theme, 'two', ['x^2', '2', 'x^2+ax+1', '0'], ['big'], '√');
});

/* でたらめな入力をためす道具（scripts/fuzz.ts）が見つけて、直したもの。また同じ所がこわれたら、ここで気づけるようにする */
test('quadratic：でたらめな入力で見つけた不具合が、もどっていない', () => {
  const ok = (k: string, f: string[], o: string[] = []): void => assert.deepEqual(lintVals(theme, vals(k, f, o)).problems, [], `${k} ${f.join(' ; ')}`);
  throwsUser(theme, 'one', ['x^{2}+ax+6', '0', '999'], [], 'けた数が多く'); // 途中の式が、はみ出していた
  ok('one', ['x^{2}+ax+6', '0', '2']);
  ok('eq', ['30x^{2}', '0.5'], ['auto']); // 2つの解が近くて、矢印の文字がかさなっていた
  ok('eq', ['25x^{2}+x-1', '0'], ['formula']);
  ok('eq', ['2(x+4)', '(8x+6)(8x-6)-(8x+6)(8x-6)'], ['auto']); // 右辺がぜんぶ消えると、止まっていた
});
