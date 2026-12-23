/* 等式の変形：答えと途中の行を、解き方とは別の方法で確かめる。
 * 文字に小数の値を入れて、JavaScript の数の計算だけで、左辺と右辺が等しいかを見る（エンジンの計算は使わない）。 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { KitSolution } from '../../src/kit/theme.ts';
import { nodesStr, type Vals } from '../../src/kit/vals.ts';
import { mx } from '../../src/math/m.ts';
import { kindOfEq } from '../../src/steps/rearrange/make.ts';
import { theme } from '../../src/steps/rearrange/theme.ts';
import { checkTheme, mathIn, problems, solveOf, throwsUser } from '../theme-kit.ts';

checkTheme(theme);

/* ---- 式の部品（木）を、そのまま数の計算にする ---- */

type Env = Record<string, number>;
interface N {
  k: string;
  v?: string;
  f?: string;
  s?: number;
  a?: N | N[];
  n?: N;
  d?: N;
  b?: N;
  e?: N;
}
/** 大文字の S・V と小文字は、同じ文字としてあつかう（打つときは小文字） */
const low = (v: string): string => (v === 'ℓ' ? 'l' : v.toLowerCase());
type Tok = { t: 'v' | 'o'; s: string };
function toks(n: N, env: Env): Tok[] {
  const V = (s: string): Tok[] => [{ t: 'v', s: `(${s})` }];
  switch (n.k) {
    case 'r':
      return (n.a as N[]).flatMap((x) => toks(x, env));
    case 's':
      if (n.f === 'n') return V(n.v!);
      if (n.f === 'i') {
        const x = n.v === 'π' ? Math.PI : env[low(n.v!)];
        assert.ok(x !== undefined, `値の無い文字 ${n.v}`);
        return V(`${x}`);
      }
      if (n.f === 'o' || n.f === 'u') return [{ t: 'o', s: ({ '×': '*', '÷': '/', '−': '-' } as Record<string, string>)[n.v!] ?? n.v! }];
      return []; /* 単位 */
    case 't':
      /* 札：符号つきの項 */
      return [{ t: 'o', s: n.s! < 0 ? '-' : '+' }, ...toks(n.a as N, env)];
    case 'x':
      return toks(n.a as N, env);
    case 'f':
      return V(`(${js(n.n!, env)})/(${js(n.d!, env)})`);
    case '(':
      return V(js(n.a as N, env));
    case '^':
      return V(`${js(n.b!, env)}**${js(n.e!, env)}`);
    default:
      if (n.a && !Array.isArray(n.a)) return toks(n.a, env);
      throw new Error(`知らない部品 ${n.k}`);
  }
}
function js(n: N, env: Env): string {
  let out = '',
    prev = 'o';
  for (const t of toks(n, env)) {
    if (t.t === 'v' && prev === 'v') out += '*';
    out += t.t === 'o' ? ` ${t.s} ` : t.s;
    prev = t.t;
  }
  return out;
}
const val = (n: N | string, env: Env): number => Number(new Function(`return ${js((typeof n === 'string' ? mx(n) : n) as N, env)}`)());
const near = (a: number, b: number): boolean => Math.abs(a - b) <= 1e-7 * Math.max(1, Math.abs(a), Math.abs(b));
const letters = (n: unknown, out: Set<string> = new Set()): Set<string> => {
  if (Array.isArray(n)) n.forEach((x) => letters(x, out));
  else if (n && typeof n === 'object') {
    const x = n as N;
    if (x.k === 's' && x.f === 'i' && x.v !== 'π') out.add(low(x.v!));
    Object.values(n).forEach((y) => letters(y, out));
  }
  return out;
};
interface EqLine {
  kind: string;
  L: N;
  R: N;
  tag?: unknown;
}
const rowsOf = (sol: KitSolution): EqLine[] => sol.S.flatMap((s) => s.lines as unknown as EqLine[]).filter((l) => l.kind === 'eq');

/** 途中の行がぜんぶ、同じ値の組で成り立つこと */
function allTrue(sol: KitSolution, env: Env, code: string): void {
  for (const l of rowsOf(sol)) {
    const [a, b] = [val(l.L, env), val(l.R, env)];
    assert.ok(near(a, b), `?q=${code}：途中の行が正しくない ${a} と ${b}　${JSON.stringify(l.L).slice(0, 200)}`);
  }
}
/** 答えの「v＝式」を読んで、v の値を出す */
function answer(sol: KitSolution): [string, string][] {
  return mathIn(sol.answer).map((s) => s.split('=') as [string, string]);
}
const VALS = [2.3, 3.7, 1.9, 4.1, 5.3, 1.3];
const envOf = (vs: Iterable<string>, i: number): Env => Object.fromEntries([...vs].map((v, j) => [v, VALS[(i + j * 2 + (j > 2 ? 1 : 0)) % VALS.length]]));

/** 公式：この表は、教科書の公式を手で書いたもの。欄のならびと、はじめの文字の求め方 */
const FM: Record<string, { v: string; f: (e: Env) => number }> = {
  rect: { v: 's a b', f: (e) => e.a * e.b },
  peri: { v: 'l a b', f: (e) => 2 * e.a + 2 * e.b },
  tri: { v: 's a h', f: (e) => (e.a * e.h) / 2 },
  trap: { v: 's a b h', f: (e) => ((e.a + e.b) / 2) * e.h },
  circ: { v: 'l r', f: (e) => 2 * Math.PI * e.r },
  box: { v: 'v a b c', f: (e) => e.a * e.b * e.c },
  cyl: { v: 'v r h', f: (e) => Math.PI * e.r * e.r * e.h },
  cone: { v: 'v r h', f: (e) => (Math.PI * e.r * e.r * e.h) / 3 },
  mean: { v: 'm a b c', f: (e) => (e.n === 3 ? (e.a + e.b + e.c) / 3 : (e.a + e.b) / 2) },
  speed: { v: 'v x t', f: (e) => e.x / e.t },
  pct: { v: 'y a x', f: (e) => (e.x * e.a) / 100 },
  temp: { v: 'f c', f: (e) => (e.c * 9) / 5 + 32 },
  road: { v: 's a b x', f: (e) => e.a * (e.b - e.x) },
  tape: { v: 'l a b', f: (e) => e.n * e.a - (e.n - 1) * e.b },
  track: { v: 'l a r', f: (e) => 2 * e.a + 2 * Math.PI * e.r },
  buy: { v: 'c a b', f: (e) => e.n * e.a + e.m * e.b },
};
const num = (ns: Vals['f'][number]): number | null => (ns.length ? val(nodesStr(ns), {}) : null);

/** 公式の問題を確かめる：文字の答えも、値の答えも、公式の表と合うこと */
function checkForm(v: Vals, sol: KitSolution, code: string): void {
  const T = FM[v.k];
  const names = T.v.split(' ');
  const cnt = v.k === 'buy' ? 2 : v.k === 'tape' ? 1 : 0;
  const given = v.f.slice(cnt).map(num);
  const extra: Env = { n: v.k === 'mean' ? (v.o.includes('n3') ? 3 : 2) : cnt ? num(v.f[0])! : 0, m: cnt > 1 ? num(v.f[1])! : 0 };
  const [[s, expr], other] = answer(sol);
  /* 数を入れていない問題の2つめは、「y＝… でもよい」の式 */
  const second = given.some((x) => x !== null) ? other : undefined;
  const t = low(s.replace('\\', ''));
  /* 文字の答え：いろいろな値で、公式にもどる */
  for (let i = 0; i < 4; i++) {
    const e = { ...envOf(names, i), ...(v.k === 'mean' ? {} : extra) };
    const full = { ...e, ...extra };
    if (v.k === 'mean') delete (full as Partial<Env>).m;
    const e2: Env = { ...full, ...(v.k === 'mean' ? { m: e.m } : {}) };
    e2[names[0]] = t === names[0] ? 0 : e2[names[0]];
    e2[t] = val(expr, e2);
    assert.ok(near(T.f(e2), e2[names[0]]), `?q=${code}：${s}=${expr} が、公式と合わない`);
    if (!second) allTrue(sol, e2, code);
    if (!second && other) assert.ok(near(val(other[1], e2), e2[t]), '「でもよい」の式がちがう');
  }
  if (!second) return;
  const e: Env = { ...extra };
  names.forEach((x, i) => {
    if (given[i] != null) e[x] = given[i]!;
  });
  if (v.k === 'mean' && given[0] == null) delete e.m;
  e[t] = val(second[1].replace(/"[^"]*"/g, '').replace(/cm\^?[23]?|km|°F|℃/g, ''), e);
  assert.ok(near(T.f(e), e[names[0]]), `?q=${code}：${second.join('=')} が、公式と合わない`);
  allTrue(sol, e, code);
}
/** その等式が成り立つ y（1次式）を、2つの値から求める */
function rootOf(line: EqLine, v: string, env: Env): number {
  const f = (y: number): number => val(line.L, { ...env, [v]: y }) - val(line.R, { ...env, [v]: y });
  return f(0) / (f(0) - f(1));
}

function check(v: Vals, sol: KitSolution, code: string): void {
  if (v.k in FM) return checkForm(v, sol, code);
  const rows = rowsOf(sol);
  if (v.k === 'for' || v.k === 'fm') {
    const [s, expr] = answer(sol)[0],
      t = low(s.replace('\\', ''));
    assert.equal(t, v.o[0], code);
    const vs = letters([rows[0].L, rows[0].R]);
    assert.ok(!letters(mx(expr)).has(t), `?q=${code}：答えの右辺に ${t} が残っている`);
    for (let i = 0; i < 4; i++) {
      const e = envOf([...vs].filter((x) => x !== t), i);
      e[t] = val(expr, e);
      if (!Number.isFinite(e[t]) || Math.abs(e[t]) < 1e-9 || Math.abs(e[t]) > 1e6) continue;
      allTrue(sol, e, code);
      for (const [, b] of answer(sol).slice(1)) assert.ok(near(val(b, e), e[t]), `?q=${code}：「でもよい」の式がちがう`);
    }
  } else if (v.k === 'val') {
    const [[, a], [, b]] = answer(sol);
    const e: Env = { x: num(v.f[1])! };
    e.y = val(b, {});
    assert.ok(near(val(a, e), e.y), code);
    allTrue(sol, e, code);
  } else if (v.k === 'same') {
    const [A, B] = rows;
    const same = [1.7, -2.9].every((x) => near(rootOf(A, 'y', { x }), rootOf(B, 'y', { x })));
    assert.equal(sol.answer.startsWith('同じ関係'), same, `?q=${code}：${sol.answer}`);
  } else {
    const [r, m] = [num(v.f[0])!, num(v.f[1])!];
    const eqs = answer(sol);
    assert.ok(near(val(eqs[0][1], { h: 1 }), m / (r * r)), `?q=${code}：${sol.answer}`);
    /* 途中の行：x＝m/r² 倍の高さなら、ぜんぶ成り立つ（「体積」の文字だけの行はのぞく） */
    for (const l of rows.slice(2)) assert.ok(near(val(l.L, { r: 1.3, h: 2, x: (2 * m) / (r * r) }), val(l.R, { r: 1.3, h: 2, x: (2 * m) / (r * r) })), code);
  }
}

for (const lv of [1, 2, 3, 4])
  test(`rearrange：レベル${lv} の答えと途中の行が、別の計算と合う`, () => {
    const kinds = new Set<string>();
    for (const { v, sol, code } of problems(theme, lv, 200, 'math')) {
      kinds.add(v.k);
      try {
        check(v, sol, code);
      } catch (e) {
        throw new Error(`?q=${code}：${(e as Error).message}`);
      }
    }
    assert.ok(kinds.size >= 2);
  });

/* ---- 選択肢 ---- */

test('rearrange：「どれ？」のまちがいは、正解と等しくない・まちがいどうしも等しくない', () => {
  let n = 0;
  for (const lv of [1, 2, 3, 4])
    for (const { sol, code } of problems(theme, lv, 50, 'quiz'))
      for (const g of sol.G)
        for (const q of g.quiz ?? []) {
          /* 式だけの選択肢を、値にしてくらべる（v＝式 は、右辺の値） */
          const opts = [q.ok, ...q.ng.map((x) => x.a)];
          const sides = opts.map((o) => {
            const m = mathIn(o);
            return m.length === 1 && o === `$${m[0]}$` && m[0].split('=').length === 2 ? m[0].split('=') : null;
          });
          if (sides.some((s) => !s)) continue;
          const vs = letters(sides.flat().map((s) => mx(s!)));
          /* 2つの等式が同じ意味か：でたらめな値での「左辺−右辺」の比が、いつも同じなら同じ式 */
          const envs = [0, 1, 2, 3].map((i) => envOf(vs, i));
          const sig = sides.map((s) => envs.map((e) => val(s![0], e) - val(s![1], e)));
          for (let i = 0; i < sig.length; i++)
            for (let j = 0; j < i; j++) {
              const [a, b] = [sig[i], sig[j]];
              const same = a.every((x, k) => near(x * b[0], b[k] * a[0])) && a[0] !== 0 && b[0] !== 0;
              assert.ok(!same, `?q=${code}：同じ式の選択肢「${opts[i]}」「${opts[j]}」`);
            }
          n++;
        }
  assert.ok(n > 300, `くらべた問いが少ない（${n}）`);
});

/* ---- いろいろな入力 ---- */

test('rearrange：教科書と入試でよく出る形が、正しく解ける', () => {
  for (const [eq, v, want] of [
    ['2x+3y=12', 'y', '[12-2x/3]'],
    ['6x+2y=1', 'y', '[1-6x/2]'],
    ['s=[1/2]ah', 'h', '[2s/a]'],
    ['s=[1/2](a+b)h', 'a', '[2s/h]-b'],
    ['s=[1/2](a+b)h', 'h', '[2s/a+b]'],
    ['l=2πr', 'r', '[l/2π]'],
    ['v=[1/3]πr^2h', 'h', '[3v/πr^2]'],
    ['m=[a+b/2]', 'a', '2m-b'],
    ['c=2(a+b)', 'b', '[c/2]-a'],
    ['ax+b=cx+d', 'x', '[d-b/a-c]'],
    ['[1/a]+[1/b]=[1/c]', 'c', '[ab/a+b]'],
    ['y=[a/x]+b', 'x', '[a/y-b]'],
    ['0.5x+0.2y=1', 'y', '5-2.5x'],
    ['-2x+3y=0', 'x', '[3y/2]'],
    ['xy=x+y', 'y', '[x/x-1]'],
    ['3(x+y)=2(x-y)', 'y', '-[x/5]'],
    ['ab=0', 'a', '0'],
    ['c=[5/9](f-32)', 'f', '[9c/5]+32'],
    ['s=2(ab+bc+ca)', 'c', '[s-2ab/2(a+b)]'],
    ['[x/a]+[y/b]=1', 'y', 'b-[bx/a]'],
    ['v=[a+b/t]', 't', '[a+b/v]'],
  ] as const) {
    const sol = solveOf(theme, kindOfEq(eq), [eq], [v]);
    const [, got] = answer(sol)[0];
    const vs = new Set([...letters(mx(want)), ...letters(mx(got))]);
    for (let i = 0; i < 4; i++) {
      const e = envOf(vs, i);
      assert.ok(near(val(got, e), val(want, e)), `${eq} を ${v} について：${got}（正しくは ${want}）`);
    }
  }
});

test('rearrange：解けない入力は、画面に出せる文で断る', () => {
  throwsUser(theme, 'for', [''], ['y']);
  throwsUser(theme, 'for', ['2x+3y'], ['y']);
  throwsUser(theme, 'for', ['2x+3y=12'], ['a'], 'がありません');
  throwsUser(theme, 'fm', ['v=πr^2h'], ['r'], '2乗');
  throwsUser(theme, 'for', ['3x+5=11'], ['x']);
  throwsUser(theme, 'for', ['y=2x+3'], ['y'], 'もう');
  throwsUser(theme, 'for', ['x+y=x+3'], ['x']);
  throwsUser(theme, 'val', ['2x+3y=12', ''], []);
  throwsUser(theme, 'val', ['2a+3b=12', '3'], []);
  throwsUser(theme, 'same', ['2x+3y=6', ''], []);
  throwsUser(theme, 'cmp', ['0', '1'], []);
  /* 公式：一部だけ空らん・道の幅がよこより長い・平均に合わない個数 */
  throwsUser(theme, 'tri', ['12', '', ''], ['h']);
  throwsUser(theme, 'road', ['', '5', '4', '9'], ['x']);
  throwsUser(theme, 'tri', ['0', '6', ''], ['h']);
  /* 0 でわることになる値・のりしろがテープより長くなる数・道の幅がよこと同じ */
  throwsUser(theme, 'val', ['xy=12', '0'], [], '分母が 0');
  throwsUser(theme, 'tape', ['5', '5', '10', ''], ['b'], 'のりしろ');
  throwsUser(theme, 'tape', ['3', '5', '', '10'], ['a'], 'のりしろ');
  throwsUser(theme, 'road', ['20', '', '4', '4'], ['a'], '以上');
});

test('rearrange：場面に合わない答えには、数を見直す文がつく', () => {
  const chk = (k: string, f: (string | number)[], o: string[]): string => solveOf(theme, k, f, o).check ?? '';
  assert.match(chk('buy', [3, 7, 1000, 80, ''], ['b']), /整数ではない/);
  assert.doesNotMatch(chk('buy', [5, 3, 850, 80, ''], ['b']), /整数ではない/);
  assert.match(chk('mean', [10, 90, '', ''], ['n2', 'b']), /0 より小さく/);
  assert.doesNotMatch(chk('mean', [75, 68, '', ''], ['n2', 'b']), /0 より小さく/);
});

test('rearrange：π のある長さは「数＋π の項」の順に書き、長さの選択肢に負の数を出さない', () => {
  const s = solveOf(theme, 'track', ['200+60π', 100, ''], ['r']);
  assert.ok(/200\+60π/.test(s.check ?? '') && !/60π\+200/.test(s.check ?? ''));
  for (const g of s.G) for (const q of g.quiz ?? []) for (const x of q.ng) assert.doesNotMatch(x.a, /^\$r=-/);
});

test('rearrange：1/a＋1/b＝1/c では「分母だけを取り出す」まちがいが選択肢にある', () => {
  const s = solveOf(theme, 'for', ['[1/a]+[1/b]=[1/c]'], ['c']);
  assert.ok(s.G.some((g) => (g.quiz ?? []).some((q) => q.ng.some((x) => ['$a+b=c$', '$c=a+b$'].includes(x.a)))));
});

test('rearrange：出題に出てくる文字は、ぜんぶキーで打てる', () => {
  const keys = (k: string): Set<string> => new Set<string>(theme.kinds.find((x) => x.k === k)!.f[0].keys);
  /* 削除のキーと合わせて 16 まで（1行に8つ。これより多いと、せまい画面からはみ出す） */
  assert.ok(keys('for').size <= 15 && keys('fm').size <= 15);
  for (const lv of [1, 2, 3, 4])
    for (const { v, code } of problems(theme, lv, 50, 'keys'))
      if (v.k === 'for' || v.k === 'fm') for (const c of nodesStr(v.f[0]).match(/[a-zπ]/g) ?? []) assert.ok(keys(v.k).has(c), `?q=${code}：${c} のキーが無い`);
});
