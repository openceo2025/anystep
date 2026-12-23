/* 文字を使った式：答えを、エンジンを使わずに確かめる。
 *   ・このファイルの中だけの小さな計算（文字に数を入れて、JavaScript の数で計算する）で、もとの式・場面の計算と、答えの式の値をくらべる
 *   ・文字式のきまり（× や ÷ が残っていない、1a や a3 がない）は、文字のならびを見て確かめる */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lintVals } from '../../src/kit/lint.ts';
import { nodesStr, vals, type Vals } from '../../src/kit/vals.ts';
import { theme } from '../../src/steps/letters/theme.ts';
import { checkTheme, mathIn, problems, solveOf, throwsUser } from '../theme-kit.ts';

checkTheme(theme);

/* ---- 記法の式を、数にする（エンジンの読みとりも計算も使わない） ---- */

type Env = Record<string, number>;
function ev(src: string, env: Env): number {
  const s = src.replace(/"[^"]*"|'[^']*'(\^\d)?/g, '').replace(/−/g, '-').replace(/[\s\u2009]/g, '');
  let i = 0;
  const sum = (): number => {
    let v = 0,
      first = true;
    for (;;) {
      let g = 1;
      if (s[i] === '+' || s[i] === '-') g = s[i++] === '-' ? -1 : 1;
      else if (!first) return v;
      v += g * prod();
      first = false;
    }
  };
  const prod = (): number => {
    let v = pow();
    for (;;) {
      if (s[i] === '×') (i++, (v *= pow()));
      else if (s[i] === '÷') {
        i++;
        /* ÷3b のように、× をはぶいた積でわるときは、ひとまとまり */
        let d = pow();
        while (i < s.length && /[a-zπ(]/.test(s[i])) d *= pow();
        v /= d;
      } else if (i < s.length && /[0-9a-zπ([]/.test(s[i])) v *= pow();
      else return v;
    }
  };
  const pow = (): number => {
    let v = atom();
    while (s[i] === '^') {
      i++;
      const m = /^(?:\{(\d+)\}|(\d))/.exec(s.slice(i));
      assert.ok(m, `指数が読めない：${src}`);
      i += m[0].length;
      v **= Number(m[1] ?? m[2]);
    }
    return v;
  };
  const atom = (): number => {
    const m = /^\d+(\.\d+)?/.exec(s.slice(i));
    if (m) return ((i += m[0].length), Number(m[0]));
    const c = s[i++];
    if (c === '(') {
      const v = sum();
      assert.equal(s[i++], ')', `かっこが合わない：${src}`);
      return v;
    }
    if (c === '[') {
      const n = sum();
      assert.equal(s[i++], '/', `分数が読めない：${src}`);
      const d = sum();
      assert.equal(s[i++], ']', `分数が読めない：${src}`);
      return n / d;
    }
    if (c === 'π') return Math.PI;
    assert.ok(c && c in env, `読めない文字「${c}」：${src}`);
    return env[c];
  };
  const v = sum();
  assert.equal(i, s.length, `最後まで読めない：${src}`);
  return v;
}
const ENVS: Env[] = [3, 5, 8].map((k) => Object.fromEntries([...'abcdefghijklmnopqrstuvwxyz'].map((c, i) => [c, k + ((i * 7) % 11) + 0.5 * (i % 3)])));
const near = (a: number, b: number): boolean => Math.abs(a - b) < 1e-7 * Math.max(1, Math.abs(a), Math.abs(b));
/** 答えの式。前のことば（時速 など）と、単位をとる */
const body = (ans: string): string => mathIn(ans)[0].replace(/["'][^"']*["'](\^\d)?/g, '').replace(/[円個人点本枚]|時間|分|秒|割/g, '');
/** 文字式のきまりどおりか */
function tidy(s: string, at: string): void {
  assert.ok(!/[×÷]/.test(s), `${at}：× か ÷ が残っている ${s}`);
  assert.ok(!/(^|[^0-9.])1[a-zπ(]/.test(s), `${at}：1 をはぶいていない ${s}`);
  assert.ok(!/[a-z)π]\d/.test(s.replace(/\^\{?\d+\}?/g, '^')), `${at}：数が文字のうしろにある ${s}`);
  assert.ok(!/([a-z])\1/.test(s), `${at}：累乗になっていない ${s}`);
}

/* ---- 書き方・もどし方・式の値 ---- */

test('letters：書きかえても、式の値が変わらない', () => {
  for (const { v, sol, code } of problems(theme, 1, 200, 'value')) {
    const a = nodesStr(v.f[0]),
      b = mathIn(sol.answer)[0];
    for (const e of ENVS) assert.ok(near(ev(a, e), ev(b, e)), `?q=${code}：${a} → ${b}`);
    if (v.k === 'write') tidy(b, `?q=${code}`);
    else {
      assert.ok(!/[0-9a-z)][a-z(]/.test(b), `?q=${code}：× が、まだはぶかれている ${b}`);
      assert.ok(!b.includes('['), `?q=${code}：分数が残っている ${b}`);
    }
  }
});
test('letters：式の値が、別の計算と合う', () => {
  for (const { v, sol, code } of problems(theme, 2, 200, 'value')) {
    const n = v.f.length - 1,
      s = nodesStr(v.f[n]);
    const vs = [...new Set(s.match(/[a-z]/g))].sort();
    const env = Object.fromEntries(vs.map((x, i) => [x, ev(nodesStr(v.f[i]), {})]));
    assert.ok(near(ev(s, env), ev(mathIn(sol.answer)[0], {})), `?q=${code}：${s} = ${ev(s, env)} のはずが ${sol.answer}`);
  }
});

/* ---- 数量：場面のとおりに、JavaScript で計算する ---- */

const PER: Record<string, number> = { h: 3600, min: 60, s: 1, kmh: 3600, mmin: 60, msec: 1 };
const SIZE: Record<string, number> = { km: 1e6, m: 1e3, cm: 10, mm: 1, kg: 1e3, g: 1, l: 1e3, dl: 100, ml: 1, h: 3600, min: 60, s: 1 };
type Q = (f: number[], o: string[], v: Vals) => number;
const QTY: Record<string, Q> = {
  cost: ([a, b]) => a * b,
  costs: ([a, m, b, n]) => a * m + b * n,
  change: ([a, m, t]) => t - a * m,
  avg: ([a]) => a,
  dist: ([v, t], [vu, tu]) => (v * t * PER[tu]) / PER[vu],
  speed: ([d, t]) => d / t,
  time: ([d, v], [du, vu]) => (d * (du === 'km' && vu !== 'kmh' ? 1000 : du === 'm' && vu === 'kmh' ? 1 / 1000 : 1)) / v,
  pct: ([a, p], [, u, c]) => a * (c === 'part' ? p / (u === 'pct' ? 100 : 10) : c === 'down' ? 1 - p / (u === 'pct' ? 100 : 10) : 1 + p / (u === 'pct' ? 100 : 10)),
  salt: ([p, w]) => (p / 100) * w,
  unit: ([a, b], [ua, ub, c, to]) => (a * SIZE[ua] + (c === 'add' ? 1 : -1) * b * SIZE[ub]) / SIZE[to],
  per: ([m, g], [c]) => (c === 'm' ? g / m : m / g),
  share: ([a, n]) => a / n,
  digit: ([h, a, b]) => (h || 0) * 100 + a * 10 + b,
  remain: ([d, q, r]) => d * q + r,
  rect: ([a, b], [c]) => (c === 'area' ? a * b : a + b + a + b),
  left: ([t, a, m]) => t - a * m,
  trap: ([a, b, h]) => (a * h) / 2 + (b * h) / 2,
  solid: ([a, b, c]) => a * b * c,
  tri: ([a, h], [c]) => (c === 'tri' ? (a * h) / 2 : a * h),
  circle: ([x], [d, sh, c]) => {
    const r = d === 'r' ? x : x / 2,
      k = sh === 'half' ? 0.5 : 1;
    return c === 'area' ? Math.PI * r * r * k : 2 * Math.PI * r * k + (sh === 'half' ? 2 * r : 0);
  },
  stick: ([n], [c]) => (c === 'sq' ? 4 + 3 * (n - 1) : 3 + 2 * (n - 1)),
};
const read = (v: Vals, e: Env): number[] =>
  v.f.map((f) => {
    const s = nodesStr(f);
    if (!s) return NaN;
    if (s.includes(',')) {
      const a = s.split(',').map((x) => ev(x, e));
      return a.reduce((p, c) => p + c, 0) / a.length;
    }
    return ev(s, e);
  });
const sorts = (n: number): Record<string, number> => ({ even: 2 * n, odd: 2 * n + 1, m3: 3 * n, m4: 4 * n, m5: 5 * n, m6: 6 * n, m7: 7 * n, m8: 8 * n, m9: 9 * n });

test('letters：数量を表した式が、場面の計算と合う', () => {
  const seen = new Set<string>();
  for (const { v, sol, code } of problems(theme, 3, 500, 'qty')) {
    seen.add(v.k);
    if (v.k === 'mean' || v.k === 'mrect') continue;
    for (const e of ENVS) {
      if (v.k === 'sort') {
        const x = e[nodesStr(v.f[0])];
        if (v.o[0] === 'seq' || v.o[0] === 'mid') {
          const g = mathIn(sol.answer).map((m) => ev(m, e));
          const lo = v.o[0] === 'seq' ? x : x - 1;
          assert.deepEqual(g, [lo, lo + 1, lo + 2], `?q=${code}`);
        } else assert.ok(near(ev(mathIn(sol.answer)[0], e), sorts(x)[v.o[0]]), `?q=${code}`);
        continue;
      }
      const want = QTY[v.k](read(v, e), v.o as string[], v),
        s = body(sol.answer);
      assert.ok(near(ev(s, e), want), `?q=${code}：${sol.answer} は ${ev(s, e)}。場面の計算は ${want}`);
    }
    if (v.k !== 'sort') tidy(body(sol.answer).replace(/'[^']*'/g, ''), `?q=${code}`);
  }
  for (const k of [...Object.keys(QTY), 'sort', 'mean', 'mrect']) assert.ok(seen.has(k), `レベル3に ${k} が出ない`);
});

/* ---- 等式・不等式：左辺・右辺の値と、記号 ---- */

const SIGN: Record<string, string> = { eq: '=', le: '≦', ge: '≧', lt: '<', gt: '>' };
type Rel = (f: number[], o: string[]) => [number, string, number];
const REL: Record<string, Rel> = {
  rcost: ([a, m, k, t], [r]) => [a * m + (k || 0), r, t],
  rbuy: ([t, a, m], [c]) => [a * m, c === 'ok' ? 'le' : c === 'over' ? 'lt' : 'gt', t],
  rchange: ([t, a, m, b]) => [t - a * m, 'eq', b],
  rdeal: ([t, a, m, b], [c]) => [a * m + (c === 'over' ? b : -b), 'eq', t],
  rnum: ([x, k, p, t], [o, r]) => [x * k + (o === 'add' ? 1 : -1) * (p || 0), r, t],
  rway: ([d, v, t, l], [r]) => [d - v * t, r, l],
  rweight: ([b, a, m, t], [u, r]) => [a * m + b, r, u === 'kg' ? t * 1000 : t],
  roff: ([a, p, t], [r]) => [a * (1 - p / 10), r, t],
  rtwo: ([a, m, b, n], [r]) => [a * m, r, b * n],
  rtime: ([d, v, t], [, r]) => [d / v, r, t],
  ravg: ([m, t], [r]) => [m, r, t],
};
test('letters：等式・不等式の、両辺と記号が正しい', () => {
  const seen = new Set<string>();
  for (const { v, sol, code } of problems(theme, 4, 400, 'rel')) {
    seen.add(v.k);
    if (v.k === 'mrel') continue;
    const m = /^(.*?)([=≦≧<>])(.*)$/.exec(mathIn(sol.answer)[0]);
    assert.ok(m, `?q=${code}：${sol.answer}`);
    for (const e of ENVS) {
      const [L, r, R] = REL[v.k](read(v, e), v.o as string[]);
      assert.equal(m[2], SIGN[r], `?q=${code}：${sol.answer}`);
      assert.ok(near(ev(m[1], e), L) && near(ev(m[3], e), R), `?q=${code}：${sol.answer} は ${ev(m[1], e)}、${ev(m[3], e)}。場面は ${L}、${R}`);
    }
    tidy(m[1], `?q=${code}`);
    tidy(m[3], `?q=${code}`);
  }
  for (const k of [...Object.keys(REL), 'mrel']) assert.ok(seen.has(k), `レベル4に ${k} が出ない`);
});

test('letters：えらぶ問題の「まちがい」に、正解と同じ値の式が入っていない', () => {
  for (const lv of [1, 2, 3, 4])
    for (const { sol, code } of problems(theme, lv, 120, 'ng'))
      for (const g of sol.G)
        for (const q of g.quiz ?? []) {
          const one = (s: string): string | null => (/^\$[^$]*\$$/.test(s) && !/[ぁ-んァ-ヶ一-龠"'=≦≧<>%]|[×÷+-]-/.test(s) ? s.slice(1, -1) : null);
          const ok = one(q.ok);
          /* 「書き方」をたずねる手は、値が同じでも形がちがうものを、わざと入れる */
          if (!ok || lv === 1 || /書くと|なおすと|書きもどすと|次の行|計算すると|はずすと|はぶくと/.test(q.q ?? '次の行')) continue;
          for (const n of q.ng) {
            const s = one(n.a);
            if (s) assert.ok(!ENVS.every((e) => near(ev(ok, e), ev(s, e))), `?q=${code}：「${q.q}」の ${q.ok} と ${n.a} は同じ値`);
          }
        }
});

test('letters：問いの答えが、問いの前の図に出ていない', () => {
  const flat = (s: string): string => s.replace(/#[a-g]\{/g, '').replace(/[{}$"\\\s\u2009]/g, '');
  for (const lv of [3, 4])
    for (const { v, sol, code } of problems(theme, lv, 300, 'leak')) {
      if (v.k === 'mrect' || v.k === 'mean' || v.k === 'mrel') continue;
      sol.G.forEach((G, g) => {
        const at = sol.S.findIndex((s) => s.g === g),
          fig = sol.S.slice(0, at).filter((s) => s.fig).at(-1)?.fig;
        if (!fig) return;
        const js = flat(JSON.stringify(fig));
        /* 数だけの答え（0.2 など）は、図の座標とぶつかるので、文字や単位のあるものだけ見る */
        for (const q of G.quiz ?? []) if (/[a-z]/.test(q.ok)) assert.ok(!js.includes(`:${flat(q.ok)},`), `?q=${code}：「${q.q}」の答え ${q.ok} が、前の図に出ている`);
      });
    }
});
test('letters：等式・不等式のたしかめの例が、本当に成り立つ', () => {
  let n = 0;
  for (const { sol, code } of problems(theme, 4, 300, 'example')) {
    const m = /\$([\d.]+)([=≦≧<>])([\d.]+)\$ だから、たしかに成り立つ/.exec(sol.check ?? '');
    if (!m) continue;
    n++;
    const [a, b] = [Number(m[1]), Number(m[3])];
    assert.ok({ '=': a === b, '≦': a <= b, '≧': a >= b, '<': a < b, '>': a > b }[m[2]], `?q=${code}：${sol.check}`);
    /* 例の数を、答えの式に入れても、同じ値になる */
    const env = Object.fromEntries([...(sol.check ?? '').matchAll(/\$([a-z])=([\d.]+)\$/g)].map((x) => [x[1], Number(x[2])]));
    const w = /^(.*?)([=≦≧<>])(.*)$/.exec(mathIn(sol.answer)[0])!;
    assert.ok(near(ev(w[1], env), a) && near(ev(w[3], env), b), `?q=${code}：${sol.check}`);
  }
  assert.ok(n > 80, `例のある問題が少ない（${n}）`);
});

/* ---- 決まった問題 ---- */

const ans = (k: string, f: (string | number)[], o: string[] = []): string => sol(k, f, o).replace(/["\u2009]/g, '').replace(/\^\{(\d)\}/g, '^$1');
const sol = (k: string, f: (string | number)[], o: string[]): string => solveOf(theme, k, f, o).answer;
test('letters：教科書の問題', () => {
  for (const [s, a] of [
    ['b×(-3)×a', '-3ab'],
    ['(x+y)×5', '5(x+y)'],
    ['a×a×b', 'a^2b'],
    ['(-1)×a', '-a'],
    ['0.1×x', '0.1x'],
    ['x÷3', '[x/3]'],
    ['(a-b)÷2', '[a-b/2]'],
    ['a÷b×c', '[ac/b]'],
    ['a÷(b×c)', '[a/bc]'],
    ['x÷(-5)', '-[x/5]'],
    ['x×3-y÷5', '3x-[y/5]'],
    ['(x+y)÷4×3', '[3(x+y)/4]'],
  ] as const)
    assert.equal(ans('write', [s]), `$${a}$`, s);
  assert.equal(ans('back', ['5a-[b/2]']), '$5×a-b÷2$');
  assert.equal(ans('back', ['[x+y/3]']), '$(x+y)÷3$');
  for (const [x, s, a] of [
    [-3, '2x+5', '-1'],
    [-3, '-x', '3'],
    [-3, 'x^2', '9'],
    [-3, '-x^2', '-9'],
    [4, '[12/x]', '3'],
    [-3, '(-x)^2', '9'],
    [3, '(-x)^2', '9'],
    [-2, '-(-x)^3', '-8'],
    [-3, '-(-x)', '-3'],
    [-3, '(2x)^2', '36'],
    [0, 'x^2', '0'],
  ] as const)
    assert.equal(ans('val1', [x, s]), `$${a}$`, s);
  assert.equal(ans('digit', ['', 'x', 'y']), '$10x+y$');
  assert.equal(ans('sort', ['n'], ['odd']), '$2n+1$');
  assert.equal(ans('remain', ['3', 'a', '2']), '$3a+2$');
  assert.equal(ans('unit', ['a', 'b'], ['m', 'cm', 'add', 'cm']), "$(100a+b)'cm'$");
  assert.equal(ans('unit', ['x', 'y'], ['h', 'min', 'add', 'h']), '$(x+[y/60])時間$');
  assert.equal(ans('circle', ['r'], ['r', 'full', 'len']), "$2πr'cm'$");
  assert.equal(ans('circle', ['r'], ['r', 'full', 'area']), "$πr^2'cm'^2$");
  assert.equal(ans('circle', ['10'], ['d', 'full', 'area']), "$25π'cm'^2$");
  assert.equal(ans('rcost', ['120', 'x', '80', '1000'], ['le']), '$120x+80≦1000$');
  assert.equal(ans('rbuy', ['1000', 'a', '6'], ['over']), '$6a<1000$');
  assert.equal(ans('rtime', ['x', '60', '20'], ['mmin', 'ge']), '$[x/60]≧20$');
  assert.equal(ans('rtime', ['a', '4', 'b'], ['kmh', 'eq']), '$[a/4]=b$');
  assert.equal(ans('ravg', ['a,b,c', '80'], ['ge']), '$[a+b+c/3]≧80$');
  assert.match(ans('mrect', ['a', 'b', '2(a+b)']), /まわりの長さ/);
  assert.match(ans('mrect', ['a', 'b', 'ab']), /面積/);
  assert.match(ans('mean', ['a', 'b', '2a+3b'], ['fee']), /大人 2 人と子ども 3 人の入館料の合計/);
  assert.match(ans('mrel', ['a', 'b', '1000-3a', 'c'], ['pen', 'eq']), /おつりは、\$c\$ 円と等しい/);
  assert.match(ans('mrel', ['a', 'b', '2a+3b', '3000'], ['fee', 'le']), /合計は、\$3000\$ 円以下である/);
});

test('letters：解けない入力は、画面に出せる文で断る', () => {
  throwsUser(theme, 'write', [''], [], '');
  throwsUser(theme, 'write', ['3ab'], [], 'きまりどおり');
  throwsUser(theme, 'write', ['3×5'], [], '文字');
  throwsUser(theme, 'write', ['a×']);
  throwsUser(theme, 'write', ['a÷0']);
  throwsUser(theme, 'write', ['a×b÷a']);
  throwsUser(theme, 'write', ['a×0'], [], '0');
  throwsUser(theme, 'mrel', ['a', 'b', '1000', '2a+b'], ['fee', 'gt'], '入れかえて');
  throwsUser(theme, 'write', ['0÷a'], [], '0');
  throwsUser(theme, 'write', ['(2a)^2×b'], [], '中2');
  throwsUser(theme, 'rtime', ['1200', '60', 'x'], ['mmin', 'eq'], '文字');
  throwsUser(theme, 'ravg', ['80', 'x'], ['ge'], '2個以上');
  throwsUser(theme, 'back', ['a+b']);
  throwsUser(theme, 'val1', ['3', '2x+y'], [], '2種類');
  throwsUser(theme, 'val1', ['0', '[12/x]'], [], '0');
  throwsUser(theme, 'val1', ['', '2x']);
  throwsUser(theme, 'val1', ['3', 'x'], [], '計算');
  throwsUser(theme, 'val2', ['3', '2', '2x+1'], [], '1種類');
  throwsUser(theme, 'cost', ['80', '3'], [], '文字');
  throwsUser(theme, 'cost', ['0', 'x']);
  throwsUser(theme, 'cost', ['x', '2.5'], [], '整数');
  throwsUser(theme, 'change', ['600', '3', 'x'].slice(0, 2).concat(['']));
  throwsUser(theme, 'avg', ['a']);
  throwsUser(theme, 'unit', ['a', 'b'], ['m', 'g', 'add', 'm'], '長さ');
  throwsUser(theme, 'digit', ['', '12', 'x']);
  throwsUser(theme, 'sort', ['2'], ['odd']);
  throwsUser(theme, 'remain', ['3', 'a', '5'], [], '小さい');
  throwsUser(theme, 'mean', ['a', 'a', '2a'], ['fee'], 'ちがう文字');
  throwsUser(theme, 'mean', ['a', 'b', 'ab'], ['fee']);
  throwsUser(theme, 'mrect', ['a', 'b', '7a+b']);
});

/* でたらめな入力をためす道具（scripts/fuzz.ts）が見つけて、直したもの。また同じ所がこわれたら、ここで気づけるようにする */
test('letters：でたらめな入力で見つけた不具合が、もどっていない', () => {
  const ok = (k: string, f: string[], o: string[] = []): void => assert.deepEqual(lintVals(theme, vals(k, f, o)).problems, [], `${k} ${f.join(' ; ')}`);
  ok('pct', ['n', '5'], ['nin', 'wari', 'up']); // 同じ選択肢が2つあった
});

/* 残りの量・台形・直方体は、教科書の例題にあるのに打てなかった */
test('letters：残りの量・台形・直方体の体積', () => {
  for (const [k, f, o, want] of [
    ['left', ['5', 'x', '3'], ['m'], "$(5-3x)'m'$"],
    ['left', ['a', '8', 'n'], ['mai'], '$(a-8n)枚$'],
    ['trap', ['a', 'b', 'h'], [], "$[h(a+b)/2]'cm'^2$"],
    ['trap', ['9', '3', 'x'], [], "$6x'cm'^2$"],
    ['solid', ['a', 'a', 'a'], [], "$a^3'cm'^3$"],
    ['solid', ['a', 'b', '5'], [], "$5ab'cm'^3$"],
  ] as const) {
    assert.equal(solveOf(theme, k, [...f], [...o]).answer.replace(/"\s"/g, '').replace(/\^\{(\d)\}/g, '^$1'), want);
    assert.deepEqual(lintVals(theme, vals(k, [...f], [...o])).problems, []);
  }
  throwsUser(theme, 'left', ['5', '2', '3'], ['m'], '文字の式になりません');
  throwsUser(theme, 'trap', ['a', 'a', '3'], [], '平行四辺形');
});
