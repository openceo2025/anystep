/* 式の計算：答えと途中の行を、別の計算（文字に数を入れて、JavaScript で計算）で確かめる。 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Line } from '../../src/kit/line.ts';
import { lintVals } from '../../src/kit/lint.ts';
import { nodesStr, vals, type Vals } from '../../src/kit/vals.ts';
import { mx, type M } from '../../src/math/m.ts';
import { theme } from '../../src/steps/poly/theme.ts';
import { checkTheme, mathIn, problems, solveOf, throwsUser } from '../theme-kit.ts';

checkTheme(theme);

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
const ENVS: Env[] = [
  { a: 2, b: 3, c: 7, x: 5, y: 11, z: 4 },
  { a: -3, b: 1.5, c: 0.7, x: -2, y: 0.5, z: -1.3 },
];
const S = (v: Vals, i: number): string => nodesStr(v.f[i]);
const val = (s: string, e: Env): number => value(mx(s), e);

/** 問題の答えになるはずの値。kind ごとに、問題文から直接計算する */
function want(v: Vals, e: Env): number | null {
  const n = (i: number, d: number = 1): number => (v.f[i].length ? val(S(v, i), {}) : d);
  switch (v.k) {
    case 'calc':
    case 'mono':
      return val(S(v, 0), e);
    case 'two': {
      const [A, B] = [val(S(v, 0), e), val(S(v, 1), e)];
      return v.o[0] === 'add' ? A + B : v.o[0] === 'sub' ? A - B : B - A;
    }
    case 'ab':
      return n(2) * val(S(v, 0), e) + (v.o[0] === 'add' ? 1 : -1) * n(3) * val(S(v, 1), e);
    case 'hole': {
      const [A, C] = [val(S(v, 0), e), val(S(v, 1), e)];
      return v.o[0] === 'add' ? C - A : A - C;
    }
    case 'miss': {
      const [A, W] = [val(S(v, 0), e), val(S(v, 1), e)];
      return v.o[0] === 'sub' ? W - 2 * A : W + 2 * A;
    }
    case 'val2':
      return val(S(v, 2), { x: n(0), y: n(1) });
    case 'valab':
      return val(S(v, 2), { a: n(0), b: n(1) });
    case 'ratio': {
      const [a, b, c] = S(v, 0).split(':').map(Number);
      return val(S(v, 1), { a: a * 1.7, b: b * 1.7, c: (c ?? 0) * 1.7 });
    }
    case 'equal':
      return val(S(v, 2), { a: n(0) * 1.7, b: n(1) * 1.7 });
  }
  return null;
}

for (const lv of [1, 2, 3, 4])
  test(`poly：レベル${lv} の答えも、途中のどの行も、別の計算と合う`, () => {
    let rows = 0;
    for (const { v, sol, code } of problems(theme, lv, process.env.FULL ? 600 : 200, 'answer')) {
      if (v.k === 'deg') continue;
      for (const e of ENVS) {
        const w = want(v, e)!;
        for (const a of mathIn(sol.answer)) assert.ok(near(val(a, e), w), `?q=${code}：答え ${a}`);
        const plug = v.k === 'val2' || v.k === 'valab' ? { ...e, ...(v.k === 'val2' ? { x: val(S(v, 0), {}), y: val(S(v, 1), {}) } : { a: val(S(v, 0), {}), b: val(S(v, 1), {}) }) } : { ...e, k: 2.3 };
        for (const s of sol.S)
          for (const l of s.lines) {
            const m = exprOf(l);
            if (!m || JSON.stringify(m).includes('"A"') || JSON.stringify(m).includes('"B"')) continue;
            rows++;
            /* miss の前半は「ある式」を求める計算。そこまでの行は、ある式の値と合えばよい */
            const w1 = v.k === 'miss' ? w + (v.o[0] === 'sub' ? 1 : -1) * val(S(v, 0), e) : w;
            assert.ok(near(value(m, plug), w) || near(value(m, plug), w1), `?q=${code}：${s.label}`);
          }
      }
    }
    assert.ok(rows > 200);
  });

test('poly：問いの正解は1つだけ（まちがいの選択肢の値が、正解と同じにならない）', () => {
  for (const lv of [1, 2, 3, 4])
    for (const { sol, code } of problems(theme, lv, 60, 'quiz'))
      for (const g of sol.G)
        for (const q of g.quiz ?? []) {
          if (!/かっこをはずすと|まとめると|約分して|計算すると|代入した式は/.test(q.q ?? '')) continue;
          const ok = mathIn(q.ok);
          if (ok.length !== 1) continue;
          for (const x of q.ng) {
            const w = mathIn(x.a);
            /* 6×-1 のような、（ ）を忘れた書き方は、値は同じでも「まちがい」 */
            if (w.length !== 1 || /[×÷+-]-/.test(w[0])) continue;
            let same = true;
            try {
              same = ENVS.every((e) => near(val(w[0], { ...e, k: 2 }), val(ok[0], { ...e, k: 2 })));
            } catch {
              same = false;
            }
            assert.ok(!same, `?q=${code}：${q.q} の ${x.a}`);
          }
        }
});

test('poly：いろいろな形の式が解ける', () => {
  for (const [k, f, a, o] of [
    ['calc', ['2x+3y'], '2x+3y'],
    ['calc', ['3x-3x'], '0'],
    ['calc', ['x+y-x-y'], '0'],
    ['calc', ['2x^2-3x-x^2+5x'], 'x^{2}+2x'],
    ['calc', ['(6x-9y)÷3'], '2x-3y'],
    ['calc', ['(8x-6y)÷(-[2/3])'], '-12x+9y'],
    ['calc', ['[2x-y/3]-[x+3y/2]'], '[x-11y/6]'],
    ['calc', ['7x-(2y-(3x-5y))'], '10x-7y'],
    ['calc', ['0.5x+1.2y-0.3x'], '0.2x+1.2y'],
    ['calc', ['2x×3y-xy'], '5xy'],
    ['calc', ['a+b+c-a'], 'b+c'],
    ['calc', ['[3(x-y)/2]-[2(x+y)/3]'], '[5x-13y/6]'],
    ['calc', ['[-2(x-y)/3]+x'], '[x+2y/3]'],
    ['calc', ['-[3(x-y)/4]-[x+y/2]'], '[-5x+y/4]'],
    ['calc', ['[4(x+y)/2]-x'], 'x+2y'],
    ['calc', ['[3(2x-y)/6]'], '[2x-y/2]'],
    ['calc', ['[1/2]x-[2/3]y+[1/3]x'], '[5/6]x-[2/3]y'],
    ['mono', ['(-3a)^2×2b'], '18a^{2}b'],
    ['two', ['5x-3y', '2x-4y'], '3x+y', ['sub', 'col']],
    ['two', ['x^2-4x', '3x-2'], 'x^{2}-7x+2', ['sub', 'col']],
    ['two', ['5x-2y', '3x-6y'], '-2x-4y', ['rsub', 'row']],
    ['ab', ['2x-y', 'x+3y', '2', '3'], 'x-11y', ['sub']],
    ['ab', ['2x-y', 'x+3y', '', ''], '3x+2y', ['add']],
    ['hole', ['4a+b', 'a-3b'], '3a+4b', ['sub']],
    ['miss', ['2a-4b', '5a+b'], 'a+9b', ['sub']],
    ['miss', ['3x-2y', 'x+5y'], '7x+y', ['add']],
    ['miss', ['x', '2x+3y'], '3y', ['sub']],
    ['calc', ['8(a-a)'], '0'],
    ['calc', ['3x-2(4y-y)'], '3x-6y'],
    ['calc', ['-(5x-2x)'], '-3x'],
    ['val2', ['3', '-2', '2(x+3y)-3(x-y)'], '-21'],
    ['val2', ['3', '4', '[2x-y/3]-[x+3y/2]'], '-[41/6]'],
    ['val2', ['3', '-2', 'x+2y-x-2y'], '0'],
    ['valab', ['-3', '2', '6a^2b÷2a'], '-18'],
    ['val2', ['-2', '5', '-x^2'], '-4'],
    ['val2', ['-2', '5', 'x^2'], '4'],
    ['val2', ['-2', '3', 'xy^2'], '-18'],
    ['val2', ['-2', '3', '(-x)^2'], '4'],
    ['ratio', ['2:3:4', '[2c-a/b]'], '2'],
    ['ratio', ['2:3:5', '[a+b/c]'], '1'],
    ['ratio', ['3:2', '[a+2b/a-b]'], '7'],
    ['ratio', ['1:1', '[a-b/a+b]'], '0'],
    ['equal', ['3', '4', '[a+b/b]'], '[7/4]'],
  ] as [string, string[], string, string[]?][]) {
    const got = mathIn(solveOf(theme, k, f, o ?? []).answer)[0].replace(/\^(\d)/g, '^{$1}');
    assert.equal(got, a, `${k} ${f.join(' ; ')}`);
  }
});

test('poly：項・係数・次数・同類項', () => {
  const a = (s: string, o: string): string => solveOf(theme, 'deg', [s], [o]).answer.replace(/\^\{?(\d)\}?/g, '^$1');
  assert.equal(a('3x^2-5x+2', 'term'), '$3x^2$、$-5x$、$2$');
  assert.match(a('-x+[y/3]-4', 'coef'), /\$x\$ の係数は \$-1\$/);
  assert.match(a('-5x^2y', 'deg'), /次数は \$3\$/);
  assert.equal(a('4x^2y-3xy+5', 'name'), '三次式');
  assert.equal(a('-x', 'mono'), '単項式');
  assert.match(a('x-2', 'mono'), /^多項式/);
  assert.equal(a('3x^2-2x+x^2+5x', 'like'), '$3x^2$ と $x^2$、$-2x$ と $5x$');
  assert.equal(a('x^2+x', 'like'), '同類項は無い');
});

test('poly：打った順番と、書き方を変えない', () => {
  /* c−a を −a+c に、0.3 を 3/10 に、書きかえない */
  const r = solveOf(theme, 'ratio', ['2:3:4', '[c-a/b]']).S.map((s) => String((s.lines[0] as { mx?: string }).mx ?? JSON.stringify(s.lines[0])));
  assert.ok(!r.some((l) => /-2k\s*\+\s*4k/.test(l)), r.join(' / '));
  assert.match(solveOf(theme, 'deg', ['0.3x-y'], ['coef']).answer, /\$x\$ の係数は \$0\.3\$/);
});

test('poly：いちばん前のかっこを「前が ＋」と言わない', () => {
  const s = solveOf(theme, 'two', ['3x+y', 'x-2y'], ['add', 'row']);
  const t = JSON.stringify(s.G.concat(s.S as never[]));
  assert.ok(t.includes('はじめのかっこ'), 'はじめのかっこ');
});

test('poly：比だけでは決まらない式は、決まらないと答える', () => {
  assert.match(solveOf(theme, 'ratio', ['2:3', 'a+b']).answer, /1つに決まらない/);
  assert.match(solveOf(theme, 'ratio', ['2:3', '[a^2/b]']).answer, /1つに決まらない/);
});

test('poly：解けない入力は、画面に出せる文で断る', () => {
  throwsUser(theme, 'calc', ['']);
  throwsUser(theme, 'calc', ['3x']);
  throwsUser(theme, 'calc', ['3+5'], [], '文字の無い式');
  throwsUser(theme, 'calc', ['(x+1)(x+2)'], [], '展開');
  throwsUser(theme, 'calc', ['x(x+2)'], [], '展開');
  throwsUser(theme, 'calc', ['(x+y)^2'], [], '展開');
  throwsUser(theme, 'calc', ['3x+']);
  throwsUser(theme, 'calc', ['(2x+y)÷0']);
  throwsUser(theme, 'mono', ['3x+2y']);
  throwsUser(theme, 'mono', ['3x÷0']);
  throwsUser(theme, 'two', ['3', '5'], ['add', 'col'], '文字');
  throwsUser(theme, 'two', ['2(x+y)', 'x'], ['add', 'col'], 'かっこの無い形');
  throwsUser(theme, 'hole', ['2x', ''], ['add']);
  throwsUser(theme, 'val2', ['2', '3', '[x/y-3]']);
  throwsUser(theme, 'val2', ['2', '3', '[x+y/x-y]'], [], '分母に文字');
  throwsUser(theme, 'ratio', ['2:3', '[a/b]+[b/a]'], [], '1つの分数にまとめて');
  throwsUser(theme, 'hole', ['0', 'x'], ['sub'], '左の式に、0 の項');
  throwsUser(theme, 'val2', ['2', '3', 'a+b'], [], 'x と y だけ');
  throwsUser(theme, 'val2', ['', '3', 'x+y']);
  throwsUser(theme, 'ratio', ['2', '[a+b/a]'], [], '比は');
  throwsUser(theme, 'ratio', ['2:3', '[a+b/c]'], [], 'だけにして');
  throwsUser(theme, 'ratio', ['1:1', '[a/a-b]'], [], '分母が 0');
  throwsUser(theme, 'equal', ['0', '3', '[a/b]']);
  throwsUser(theme, 'deg', ['2(x+y)'], ['deg']);
  throwsUser(theme, 'deg', ['x+2x'], ['deg'], '同類項');
});

test('poly：図は、どのレベルの問題にもついている', () => {
  for (const lv of [1, 2, 3, 4]) for (const { sol, code } of problems(theme, lv, 60, 'fig')) assert.ok(sol.S[0].fig, `?q=${code}`);
});

/* でたらめな入力をためす道具（scripts/fuzz.ts）が見つけて、直したもの。また同じ所がこわれたら、ここで気づけるようにする */
test('poly：でたらめな入力で見つけた不具合が、もどっていない', () => {
  const ok = (k: string, f: string[], o: string[] = []): void => assert.deepEqual(lintVals(theme, vals(k, f, o)).problems, [], `${k} ${f.join(' ; ')}`);
  ok('two', ['x-3y', '1'], ['sub', 'col']); // たてにならべる相手の無い式で、落ちていた
  ok('val2', ['-3', '-1', '-8xy^{7}÷4y']); // (−1) を何回もならべた行が、はみ出していた
  ok('mono', ['a^{2}a^{3}']); // 問いが1つも無かった
  throwsUser(theme, 'mono', ['2.5'], [], '数が1つだけ');
});
