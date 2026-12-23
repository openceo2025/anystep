/* 因数分解：答えを、別の方法（文字に数を代入・総当たり）で確かめる。 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lintVals } from '../../src/kit/lint.ts';
import { nodesStr, vals } from '../../src/kit/vals.ts';
import { theme } from '../../src/steps/factor/theme.ts';
import { checkTheme, mathIn, problems, solveOf, throwsUser } from '../theme-kit.ts';
import { valueAt } from '../kit.factors.test.ts';

checkTheme(theme);

const ENVS = [
  { x: 1.3, y: 0.7, a: 2.1, b: -1.6, m: 0.9, n: 1.1, z: 0.4 },
  { x: -2.4, y: 3.1, a: 0.6, b: 1.7, m: -1.2, n: 2.3, z: 1.9 },
];
const near = (p: number, q: number): boolean => Math.abs(p - q) < 1e-6 * Math.max(1, Math.abs(p));
const same = (s: string, t: string): boolean => ENVS.every((e) => near(valueAt(s, e), valueAt(t, e)));
/** 答えの、かっこの外に ＋ や − が残っていない（かけ算だけの形） */
function isProduct(s: string): boolean {
  let d = 0;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '(') d++;
    else if (s[i] === ')') d--;
    else if (i && !d && /[+\-−]/.test(s[i])) return false;
  }
  return true;
}
const num = (s: string): number => Number(s.replace(/−/g, '-'));
/** x²+bx+c が整数の範囲で因数分解できるか（しらみつぶし） */
function splits(b: number, c: number): boolean {
  for (let p = -120; p <= 120; p++) if (p * (b - p) === c) return true;
  return false;
}
/** かっこの中の ax²+bx+c が、まだ分けられないか（判別式で見る。エンジンは使わない） */
function leftover(s: string): string | null {
  for (const [, g] of s.matchAll(/\(([^()]*)\)/g)) {
    const f = (x: number): number => valueAt(g, { ...ENVS[0], x });
    if (/[a-wyz]/.test(g) || !/x\^2/.test(g) || /x\^[34]/.test(g)) continue;
    const c = f(0),
      a = (f(1) + f(-1)) / 2 - c,
      b = (f(1) - f(-1)) / 2,
      D = b * b - 4 * a * c;
    if (D >= 0 && Number.isInteger(Math.sqrt(D))) return g;
  }
  return null;
}

test('factor：答えは、もとの式と同じ値で、かけ算だけの形で、もう分けられない', () => {
  let n = 0;
  for (const lv of [1, 2, 3, 4])
    for (const { v, sol, code } of problems(theme, lv, 200)) {
      if (v.k !== 'fac' && v.k !== 'fx') continue;
      const q = v.k === 'fac' ? nodesStr(v.f[0]) : `x^2+(${nodesStr(v.f[0])})x+(${nodesStr(v.f[1])})`,
        got = mathIn(sol.answer)[0];
      assert.ok(same(q, got), `?q=${code}：${q} → ${got}`);
      assert.ok(isProduct(got), `?q=${code}：${got} は、かけ算だけの形ではない`);
      assert.equal(leftover(got), null, `?q=${code}：${got} は、まだ分けられる`);
      n++;
    }
  assert.ok(n > 400);
});

test('factor：2つの数・タイル・穴うめ・□ をぜんぶ・まちがいさがしも、別の計算と合う', () => {
  const seen = new Set<string>();
  for (const lv of [1, 2, 3, 4])
    for (const { v, sol, code } of problems(theme, lv, 200, 'other')) {
      const f = v.f.map(nodesStr),
        ns = mathIn(sol.answer).map(num);
      seen.add(v.k);
      if (v.k === 'pq') {
        assert.equal(ns.length, 2, code);
        assert.equal(ns[0] * ns[1], num(f[0]), code);
        assert.equal(ns[0] + ns[1], num(f[1]), code);
      } else if (v.k === 'tile') {
        const [b, c] = f.map(num),
          sides = mathIn(sol.answer).filter((s) => /^x\+\d+$/.test(s)).map((s) => num(s.slice(2)));
        assert.equal(sides.length, 2, `${code}：${sol.answer}`);
        assert.equal(sides[0] + sides[1], b, code);
        assert.equal(sides[0] * sides[1], c, code);
      } else if (v.k === 'hole') {
        const [a, w] = f.map(num),
          [o, d] = ns;
        assert.equal(v.o[0] === 'prod' ? a * d : a + d, w, code);
        assert.equal(v.o[0] === 'prod' ? a + d : a * d, o, code);
      } else if (v.k === 'hsq') {
        /* 判別式が 0 になるとき、2乗の形になる */
        const [r2, w] = f.map(num);
        assert.equal(ns.length, v.o[0] === 'mid' ? 1 : 2, code);
        for (const o of ns) assert.ok(v.o[0] === 'mid' ? near(w * w, 4 * r2 * o) : near(o * o, 4 * r2 * w), code);
      } else if (v.k === 'cnt') {
        const c = num(f[0]),
          all: number[] = [];
        for (let b = -110; b <= 110; b++) if (splits(b, c)) all.push(b);
        assert.deepEqual([...ns].sort((x, y) => x - y), all, code);
      } else if (v.k === 'chk') {
        const ok = same(f[0], f[1]),
          say = sol.answer;
        if (!ok) assert.ok(/まちがっている|消してしまった/.test(say), `${code}：${say}`);
        else assert.ok(!/まちがっている|消してしまった/.test(say), `${code}：${say}`);
        if (/これ以上因数分解できない/.test(say)) assert.ok(same(mathIn(say)[0], f[0]) && !leftover(`(${f[0]})`), `${code}：${say}`);
        else if (/^合っている/.test(say)) assert.ok(isProduct(f[1]) && !leftover(f[1]), code);
        else assert.ok(same(mathIn(say)[0], f[0]) && isProduct(mathIn(say)[0]), `${code}：${say}`);
      }
    }
  for (const k of ['pq', 'tile', 'hole', 'hsq', 'cnt', 'chk']) assert.ok(seen.has(k), `${k} が一度も出ない`);
});

test('factor：教科書と入試の形が、ぜんぶ解ける', () => {
  for (const [s, a] of [
    ['ax+ay', 'a(x+y)'],
    ['6x^2y-9xy^2', '3xy(2x-3y)'],
    ['4a^2-2a', '2a(2a-1)'],
    ['x^2+7x+10', '(x+2)(x+5)'],
    ['x^2+10x+25', '(x+5)^2'],
    ['9a^2-6ab+b^2', '(3a-b)^2'],
    ['25-y^2', '(5+y)(5-y)'],
    ['9a^2-16b^2', '(3a+4b)(3a-4b)'],
    ['2x^2-8x-10', '2(x+1)(x-5)'],
    ['ax^2-9a', 'a(x+3)(x-3)'],
    ['(x+y)^2-5(x+y)+6', '(x+y-2)(x+y-3)'],
    ['(x+3)(x-2)-6', '(x-3)(x+4)'],
    ['ab-a-b+1', '(a-1)(b-1)'],
    ['x^2+2x+1-y^2', '(x+y+1)(x-y+1)'],
    ['x^2-y^2+2y-1', '(x+y-1)(x-y+1)'],
  ] as const) {
    const got = mathIn(solveOf(theme, 'fac', [s]).answer)[0];
    assert.ok(same(s, got) && same(a, got) && isProduct(got), `${s} → ${got}`);
    assert.equal(got.split('(').length, a.split('(').length, `${s} → ${got}`);
  }
});

test('factor：分けられない式は、わけを言う。解けない入力は、画面に出せる文で断る', () => {
  for (const s of ['x^2+9', 'x^2+3x+4', 'x^2-2', '4x^2+9']) assert.match(solveOf(theme, 'fac', [s]).answer, /因数分解できない/, s);
  throwsUser(theme, 'fac', ['']);
  throwsUser(theme, 'fac', ['x+']);
  throwsUser(theme, 'fac', ['3x']);
  throwsUser(theme, 'fac', ['2x+3x']);
  throwsUser(theme, 'fac', ['x^2-x^2']);
  throwsUser(theme, 'fac', ['(x+1)(x+2)']);
  throwsUser(theme, 'fac', ['x+2']);
  throwsUser(theme, 'tile', ['0', '4']);
  throwsUser(theme, 'cnt', ['0']);
  throwsUser(theme, 'hole', ['0', '5'], ['prod']);
  throwsUser(theme, 'hsq', ['3', '6'], ['mid']);
  throwsUser(theme, 'chk', ['x^2-4', '']);
});

test('factor：やってみるの「まちがい」に、正しい答えがまざっていない', () => {
  /* 選択肢がどれも1つの式のとき、文字に数を入れて、正解と値をくらべる。A や B とおいた文字も、1つの文字とみる */
  const one = (s: string): string | null => {
    const m = /^(?:できる。)?\$([^$]*)\$$/.exec(s);
    return m && !/[=□○△×÷"±]/.test(m[1]) ? m[1].replace(/\\A/g, 'm').replace(/\\B/g, 'n') : null;
  };
  let n = 0;
  for (const lv of [1, 2, 3, 4])
    for (const { sol, code } of problems(theme, lv, 200, 'quiz'))
      for (const g of sol.G)
        for (const q of g.quiz ?? []) {
          const ok = one(q.ok ?? '');
          if (!ok || /共通因数は/.test(q.q ?? '')) continue;
          const before: string[] = [];
          for (const { a } of q.ng) {
            const x = one(a);
            if (!x) continue;
            n++;
            /* まちがいどうしも、同じ値の式がならんでいないこと */
            assert.ok(!before.some((u) => same(u, x)), `?q=${code}：「${q.q}」まちがいに、同じ ${x} が2つ`);
            before.push(x);
            /* 値が同じでもよいのは、x(x+7)+10 のように「かけ算だけの形でない」ものだけ */
            assert.ok(!same(ok, x) || (isProduct(ok) && !isProduct(x)), `?q=${code}：「${q.q}」${ok} と ${x}`);
          }
        }
  assert.ok(n > 2000);
});

test('factor：はじめの図に、「どの方法を使う？」の答えが出ていない', () => {
  for (const s of ['x^2-49', 'x^2+2x-15', 'x^2+7x+10', 'x^2-10x+25', 'x^2+10x+25', 'x^2+9', '2x^2-8'])
    assert.doesNotMatch(solveOf(theme, 'fac', [s]).S[0].fig!.alt!, /かけて|欠けた|2乗|2倍/, s);
});

test('factor：(x+y)(x+y−3)−10 は、展開しないで A とおく。もどすと1つの項になるかっこは、前に出す', () => {
  for (const [s, a] of [
    ['(x+y)(x+y-3)-10', '(x+y+2)(x+y-5)'],
    ['(a-b)(a-b+2)-8', '(a-b-2)(a-b+4)'],
    ['(x+y+1)(x+y-2)-4', '(x+y+2)(x+y-3)'],
    ['(x-1)^2+4(x-1)+3', 'x(x+2)'],
    ['(x-1)^2+2(x-1)+1', 'x^2'],
    ['16-(x-1)^2', '(3+x)(5-x)'],
  ] as const) {
    const sol = solveOf(theme, 'fac', [s]);
    assert.equal(mathIn(sol.answer)[0].replace(/[{}]/g, ''), a, s);
    if (/\)\(/.test(s)) assert.ok(sol.S.some((x) => /とおく/.test(x.label ?? '')), s);
  }
});

test('factor：まちがいさがしの見分け（合っている答えを、途中と言わない）', () => {
  for (const [q, a, say] of [
    ['x^4-16', '(x^2+4)(x+2)(x-2)', /^合っている/],
    ['x^4-16', '(x^2+4)(x^2-4)', /まだ途中/],
    ['x^2-[1/4]', '(x+[1/2])(x-[1/2])', /^合っている/],
    ['3x^2-27', '-3(3+x)(3-x)', /^合っている/],
    ['x^2-6x+9', '(3-x)^2', /^合っている/],
    ['4x^2-36', '(2x+6)(2x-6)', /まだ途中/],
    ['4a^2-2a', 'a(4a-2)', /まだ途中/],
    ['2x^2-8', '(x-2)(x+2)', /わって消して/],
    ['x^2+7x+10', 'x(x+7)+10', /かけ算だけの形になっていない/],
    ['x^2+9', '(x+3)^2', /まちがっている。.*これ以上因数分解できない/],
    ['x^2+9', '(x+3)(x-3)', /まちがっている。.*これ以上因数分解できない/],
  ] as const)
    assert.match(solveOf(theme, 'chk', [q, a]).answer, say, `${q} → ${a}`);
});

/* でたらめな入力をためす道具（scripts/fuzz.ts）が見つけて、直したもの。また同じ所がこわれたら、ここで気づけるようにする */
test('factor：でたらめな入力で見つけた不具合が、もどっていない', () => {
  const ok = (k: string, f: string[], o: string[] = []): void => assert.deepEqual(lintVals(theme, vals(k, f, o)).problems, [], `${k} ${f.join(' ; ')}`);
  ok('fac', ['xy+xy-1']); // 問いが1つも無かった
});
