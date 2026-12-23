/* 単項式の乗除の部品（src/kit/monocalc.ts）。どの行も、文字に数を入れたときの値が変わらないことを、JavaScript の計算で確かめる。 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { UserError } from '../src/core/step.ts';
import { steps } from '../src/kit/build.ts';
import { calc, calc0, type Line } from '../src/kit/line.ts';
import { lintSolution } from '../src/kit/lint.ts';
import { monoCalc, monoCheck, monoMx, monoPic, readMono, whyCut, sameValue } from '../src/kit/monocalc.ts';
import type { KitSolution } from '../src/kit/theme.ts';
import { mx, type M } from '../src/math/m.ts';

/** 画面に出す式（M）を、文字に数を入れて計算する。単元の計算（ast・poly・rational）は使わない */
type Env = Readonly<Record<string, number>>;
function value(m: M, env: Env): number {
  const t: (number | '+' | '-' | '×' | '÷')[] = [];
  const put = (x: M): void => {
    const last = t[t.length - 1];
    switch (x.k) {
      case 'r':
        return x.a.forEach(put);
      case 's': {
        if (x.v === '') return;
        if (x.v === '−' || x.v === '+') return void t.push(x.v === '+' ? '+' : '-');
        if (x.v === '×' || x.v === '÷') return void t.push(x.v);
        if (x.f === 'i') {
          assert.ok(x.v in env, `知らない文字：${x.v}`);
          return void t.push(env[x.v]);
        }
        assert.ok(Number.isFinite(Number(x.v)), `読めない記号：${x.v}`);
        return void t.push(Number(x.v));
      }
      case 'f':
        return void t.push(value(x.n, env) / value(x.d, env));
      case '^':
        return void t.push(value(x.b, env) ** value(x.e, env));
      case '(':
        return void t.push(value(x.a, env));
      case 't':
        if (x.s < 0) t.push('-');
        else if (typeof last === 'number') t.push('+');
        return put(x.a);
      case 'x':
        return put(x.a);
      default:
        throw new Error(`計算できない部品：${x.k}`);
    }
  };
  put(m);
  /* ×の書いていない積は、÷ より先にまとめる（6ab÷2a は 6ab÷(2a)） */
  let sum = 0,
    i = 0;
  while (i < t.length) {
    let s = 1;
    while (t[i] === '+' || t[i] === '-') if (t[i++] === '-') s = -s;
    let v = s,
      o: '×' | '÷' = '×';
    for (;;) {
      let g = 1,
        n = 0;
      while (typeof t[i] === 'number') (g *= t[i++] as number), n++;
      assert.ok(n > 0, '式のとちゅうに、数が無い');
      v = o === '×' ? v * g : v / g;
      if (t[i] !== '×' && t[i] !== '÷') break;
      o = t[i++] as '×' | '÷';
    }
    sum += v;
  }
  return sum;
}
const near = (a: number, b: number): boolean => Math.abs(a - b) < 1e-7 * (1 + Math.abs(b));
/** その行の式（＝ でつないだ計算の行だけ） */
const exprOf = (l: Line): M | null => (l.kind === 'calc' || l.kind === 'calc0' ? l.R : null);

const solve = (s: string, pic: boolean = true): { sol: KitSolution; mx: string; alt: string } => {
  const ex = readMono(s),
    p = pic ? monoPic(ex) : null,
    b = steps();
  b.start(calc0(monoMx(ex)), { label: '問題の式', desc: '数どうし・文字どうしを計算する', goal: '1つの式にまとめる', ...(p ? { fig: p.first } : {}) });
  const r = monoCalc(b, ex, { line: calc, pic: p });
  return { sol: b.done({ answer: `$${r.mx}$`, check: monoCheck(ex, r) }), mx: r.mx, alt: r.alt };
};
const ENV = [
  { a: 2, b: 3, x: 5, y: 7 },
  { a: -3, b: 1.5, x: -2, y: 0.5 },
];

test('monocalc：教科書の形の答え', () => {
  for (const [s, a] of [
    ['3x×(-4y)', '-12xy'],
    ['(-3a)^2×2b', '18a^{2}b'],
    ['-(3a)^2', '-9a^{2}'],
    ['a^2×a^3', 'a^{5}'],
    ['8ab÷2a', '4b'],
    ['6ab÷[2/3]b', '9a'],
    ['[2/3]ab^2÷[4/9]b', '[3ab/2]'],
    ['12x^2y÷(-4x)×3y', '-9xy^{2}'],
    ['2x÷6xy', '[1/3y]'],
    ['ab÷ab', '1'],
    ['0×a', '0'],
    ['(-2x)^3÷4x^2', '-2x'],
  ] as const) {
    const m = solve(s).mx.replace(/\^(\d)/g, '^{$1}');
    assert.equal(m, a, s);
  }
});

test('monocalc：どの行の値も、もとの式と同じ', () => {
  const T = ['x', '2x', '-3y', 'xy', '-4x^2', '6x^2y', '[2/3]x', '-[3/4]y', '[1/2]xy^2', '5'];
  let n = 0;
  for (const p of T)
    for (const q of T)
      for (const o of ['×', '÷'])
        for (const r of ['', '×2x', '÷(-6y)']) {
          const s = `${p}${o}${q.startsWith('-') ? `(${q})` : q}${r}`;
          const { sol } = solve(s);
          for (const env of ENV)
            for (const st of sol.S)
              for (const l of st.lines) {
                const m = exprOf(l);
                if (!m) continue;
                n++;
                assert.ok(near(value(m, env), value(mx(s), env)), `${s}：${st.label}`);
              }
        }
  assert.ok(n > 3000, `調べた行が少ない（${n}）`);
});

test('monocalc：共通の約束（文の長さ・行のはば・問い・なぜ）を守っている', () => {
  for (const s of ['3x×(-4y)', '(-3a)^2×2b', '12x^2y÷(-4x)×3y', '[2/3]ab^2÷[4/9]b', '(-[1/2]x)^2×(-8y)÷xy', '(-2ab)^2÷[2/3]ab^2×(-b)', '0.5a×4b', '7a÷7']) assert.deepEqual(lintSolution(solve(s).sol), [], s);
});

test('monocalc：図が無くても、同じ答えになる', () => {
  for (const s of ['(-3a)^2×2b', '6ab÷[2/3]b']) assert.equal(solve(s, false).mx, solve(s).mx);
});

test('monocalc：あつかえない式は、画面に出せる文で断る', () => {
  for (const s of ['3x÷0', '(x+1)×2', '3x+2y']) assert.throws(() => readMono(s), UserError, s);
});

test('monocalc：「なぜ約分できる？」の、消える文字と残る文字は、かならずちがう', () => {
  for (const v of ['x', 'y', 'a', 'b', null]) {
    const x = v ?? 'x',
      t = JSON.stringify(whyCut(v));
    assert.ok(!t.includes(`${x}×${x}×${x}`), `${x}：同じ文字が3つならぶ`);
    const eq = [...t.matchAll(/\$(\w)=[35]\$/g)].map((m) => m[1]);
    assert.equal(new Set(eq).size, 2, `${x}：${eq}`);
  }
});

test('monocalc：選択肢の値くらべ', () => {
  assert.ok(sameValue('$6ab$', '$[12ab/2]$'));
  assert.ok(!sameValue('$[3/2]b$', '$[3/2b]$'));
});
