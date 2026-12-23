/* 平方根：答えを、解き方とは別の計算（JavaScript の小数の計算・総当たり・わり算）で確かめる。 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lintVals } from '../../src/kit/lint.ts';
import type { KitSolution } from '../../src/kit/theme.ts';
import { nodesStr, vals, type Vals } from '../../src/kit/vals.ts';
import { plain, richText } from '../../src/math/m.ts';
import { theme } from '../../src/steps/root/theme.ts';
import { checkTheme, mathIn, problems, solveOf, throwsUser } from '../theme-kit.ts';

checkTheme(theme);

/** 記法の数や式を、JavaScript の式にして計算する */
function js(s: string): number {
  let t = s.replace(/−/g, '-').replace(/#[a-z]\{([^{}]*)\}/g, '$1');
  t = t.replace(/√([0-9.]+)/g, '√{$1}').replace(/π/g, '(Math.PI)');
  for (let i = 0; i < 6; i++) t = t.replace(/\[([^[\]]*?)\/([^[\]]*?)\]/g, '(($1)/($2))').replace(/√\{([^{}√]*)\}/g, 'SQ($1)').replace(/\^\{([^{}]*)\}/g, '**($1)').replace(/\^(\d)/g, '**($1)');
  t = t.replace(/(\d|\))(?=SQ|\()/g, '$1*').replace(/×/g, '*').replace(/÷/g, '/');
  /* はじめの − は「−1×」と書く（−3**2 は、JavaScript では書けない） */
  t = t.replace(/(^|[(*/+-])-/g, '$1-1*');
  return Number(new Function('SQ', `return ${t}`)(Math.sqrt));
}
const near = (a: number, b: number, msg: string, e = 1e-9): void => assert.ok(Math.abs(a - b) <= e * Math.max(1, Math.abs(b)), `${msg}：${a} ≠ ${b}`);
const f = (v: Vals, i: number): string => nodesStr(v.f[i]);
/** 数のならびの答え（n=… と、（6 個）や（√の値は…）を、のぞく） */
const row = (sol: KitSolution): number[] => mathIn(sol.answer.split('（')[0]).map((x) => js(x.replace(/^n=/, '')));
const first = (sol: KitSolution): string => mathIn(sol.answer)[0] ?? '';
/** くり返す小数を、長くのばした数にする */
const long = (s: string): number => {
  const m = /^(-?\d+\.\d*?)(\d+?)\2+\.\.\.$/.exec(s);
  return m ? Number(m[1] + m[2].repeat(30)) : js(s);
};
/** 有理数か：√は、中の数を分数にして、分母・分子が整数の2乗かを、総当たりで見る */
function rational(s: string): boolean {
  const m = /√\{(.+)\}/.exec(s);
  if (!m) return !s.includes('π');
  const x = js(m[1]);
  for (let q = 1; q <= 1000; q++) if (Math.abs(Math.sqrt(x) * q - Math.round(Math.sqrt(x) * q)) < 1e-10 && Math.abs(Math.round(Math.sqrt(x) * q) ** 2 - x * q * q) < 1e-7) return true;
  return false;
}

/** 型ごとの、答えの確かめ方 */
const CHECK: Record<string, (v: Vals, sol: KitSolution, tag: string) => void> = {
  sq(v, sol, tag) {
    const x = js(f(v, 0));
    if (x < 0) return assert.match(richText(sol.answer), /無い|ない/, tag);
    const a = first(sol);
    if (x === 0) return near(js(a), 0, tag);
    assert.ok(a.startsWith('±'), `${tag} ${a}`);
    near(js(a.slice(1)) ** 2, x, tag);
  },
  sim: (v, sol, tag) => near(js(first(sol)), js(f(v, 0)), tag),
  jud(v, sol, tag) {
    const right: Record<string, boolean> = { only: false, pm: false, neg: false, sq: false, nega: false, half: js(f(v, 0)) === 4, two: true, abs: true };
    const said = !sol.answer.startsWith('正しくない');
    assert.equal(said, right[v.o![0]], `${tag} ${v.o![0]} ${richText(sol.answer)}`);
  },
  tile: (v, sol, tag) => near(js(first(sol).replace(/'cm'/, '')) ** 2, js(f(v, 0)), tag),
  log(v, sol, tag) {
    const d = js(f(v, 0)),
      [a, b] = mathIn(sol.answer).map((x) => js(x.replace(/'cm'/, '')));
    near(a, d / Math.SQRT2, tag);
    if (b !== undefined) near(b, d / Math.SQRT2, tag, 0.06);
  },
  cmp(v, sol, tag) {
    const given = f(v, 0).split(',').map(js),
      got = mathIn(sol.answer).join('').split(/[<=]/).map(js);
    assert.equal(got.length, given.length, tag);
    given.sort((a, b) => a - b).forEach((x, i) => near(got[i], x, tag));
  },
  btw(v, sol, tag) {
    const [a, b] = [js(f(v, 0)), js(f(v, 1))],
      [o1, o2] = v.o!;
    const all: number[] = [];
    for (let n = 1; n < 5000; n++) {
      const r = Math.sqrt(n);
      if ((o1 === 'le' ? r >= a - 1e-12 : r > a + 1e-12) && (o2 === 'le' ? r <= b + 1e-12 : r < b - 1e-12)) all.push(n);
    }
    if (!all.length) return assert.match(sol.answer, /無い/, tag);
    const got = row(sol);
    assert.equal(got[0], all[0], tag);
    assert.equal(got[got.length - 1], all[all.length - 1], tag);
    assert.ok(richText(sol.answer).includes(`${all.length} 個`), `${tag} ${richText(sol.answer)} ${all.length}`);
  },
  mid(v, sol, tag) {
    const [a, b] = [js(f(v, 0)), js(f(v, 1))].sort((x, y) => x - y);
    const all: number[] = [];
    for (let n = -300; n <= 300; n++) if (n > a + 1e-12 && n < b - 1e-12) all.push(n);
    if (!all.length) return assert.match(sol.answer, /無い/, tag);
    const got = row(sol);
    assert.equal(got[0], all[0], tag);
    assert.ok(richText(sol.answer).includes(`${all.length} 個`), `${tag} ${richText(sol.answer)}`);
  },
  low(v, sol, tag) {
    const x = js(f(v, 0)),
      o = v.o![0];
    let m = 0;
    while (o === 'lt' ? m + 1 < x - 1e-12 : m + 1 <= x + 1e-12) m++;
    if (!m) return;
    const got = row(sol);
    assert.equal(got[got.length - 1], m, `${tag} ${o} ${first(sol)}`);
  },
  apx(v, sol, tag) {
    const x = Math.sqrt(js(f(v, 0))),
      k = Number(v.o![0][1]);
    const got = first(sol).split('=')[1] ?? first(sol);
    near(js(got.replace('…', '')), Math.floor(x * 10 ** k + 1e-9) / 10 ** k, tag);
    /* 「およその値」として書いた数は、四捨五入した値 */
    const round = mathIn(sol.answer)[1];
    if (round) near(js(round), Math.round(x * 10 ** k) / 10 ** k, tag);
  },
  tbl(v, sol, tag) {
    const [a, val, c] = [0, 1, 2].map((i) => js(f(v, i)));
    const k = Math.log10(c / a) / 2;
    if (Math.abs(k - Math.round(k)) > 1e-9) return assert.match(sol.answer, /できない/, tag);
    near(js(first(sol).split('=')[1]), val * 10 ** Math.round(k), tag);
    near(js(first(sol).split('=')[1]), Math.sqrt(c), tag, 0.002);
  },
  tbl2(v, sol, tag) {
    near(js(first(sol).split('=')[1]), Math.sqrt(js(f(v, 4))), tag, 0.002);
  },
  cls(v, sol, tag) {
    const given = f(v, 0).split(',');
    const [rat, irr] = sol.answer.split('\n').map((x) => mathIn(x));
    assert.equal(rat.length, given.filter(rational).length, `${tag} ${richText(sol.answer)}`);
    assert.equal(irr.length, given.filter((x) => !rational(x)).length, `${tag} ${richText(sol.answer)}`);
    given.filter((x) => !rational(x)).forEach((x, i) => near(js(irr[i]), js(x), tag));
  },
  dec(v, sol, tag) {
    const x = js(f(v, 0));
    const s = richText(sol.answer);
    const shown = /= (\d+\.\d+)/.exec(s)?.[1] ?? /(\d+\.\d+)/.exec(s)![1];
    assert.ok(Math.abs(Number(shown) - x) < 10 ** -(shown.split('.')[1].length) + 1e-15, `${tag} ${s} ${x}`);
    /* 分母の素因数が 2 と 5 だけなら有限、ほかがあれば循環 */
    let d = Math.round(1);
    const m = /\[(\d+)\/(\d+)\]/.exec(f(v, 0))!;
    const g = (a: number, b: number): number => (b ? g(b, a % b) : a);
    d = Number(m[2]) / g(Number(m[1]), Number(m[2]));
    while (d % 2 === 0) d /= 2;
    while (d % 5 === 0) d /= 5;
    assert.ok(s.includes(d === 1 ? '有限小数' : '循環小数'), `${tag} ${s}`);
  },
  rep: (v, sol, tag) => near(js(first(sol)), long(f(v, 0)), tag, 1e-12),
  err(v, sol, tag) {
    const x = js(f(v, 0)),
      e = { k3: 3, k2: 2, k1: 1, k0: 0, d1: -1, d2: -2, d3: -3 }[v.o![0]]!;
    const m = /^(.+)≦a<(.+)$/.exec(first(sol))!;
    const [lo, hi] = [js(m[1]), js(m[2])];
    /* はしの、すぐ内がわと外がわを、ほんとうに四捨五入してみる */
    const u = 10 ** e,
      round = (y: number): number => Math.floor(y / u + 0.5 + 1e-7) * u;
    near(round(lo), x, tag);
    near(round(hi - u / 1000), x, tag);
    assert.ok(Math.abs(round(hi) - x) > u / 2 && Math.abs(round(lo - u / 1000) - x) > u / 2, tag);
    near(js(mathIn(sol.answer)[1].replace(/['"].*$/, '')), u / 2, tag);
  },
  gap(v, sol, tag) {
    near(js(first(sol)), js(f(v, 1)) - js(f(v, 0)), tag, 1e-9);
    near(js(mathIn(sol.answer)[1]), Math.abs(js(f(v, 1)) - js(f(v, 0))), tag, 1e-9);
  },
  sig(v, sol, tag) {
    const x = js(f(v, 0)),
      k = Number(v.o![0][1]);
    const a = first(sol),
      mant = a.split('×')[0];
    assert.equal(mant.replace('.', '').length, k, `${tag} ${a}`);
    assert.ok(Number(mant) >= 1 && Number(mant) < 10, `${tag} ${a}`);
    /* JavaScript の toExponential と比べる（四捨五入のはしは、少しだけ上へずらす） */
    near(js(a), Number((x * (1 + 1e-12)).toExponential(k - 1)), tag);
  },
  pla(v, sol, tag) {
    const n = js(f(v, 1)) * (v.o![0] === 'dn' ? -1 : 1),
      last = n - (f(v, 0).split('.')[1]?.length ?? 0);
    const name = last >= 0 ? ['一', '十', '百', '千', '一万', '十万', '百万', '千万', '一億'][last] + 'の位' : `小数第${-last}位`;
    assert.ok(sol.answer.startsWith(name), `${tag} ${sol.answer} ${name}`);
  },
  nat(v, sol, tag) {
    const k = js(f(v, 0)),
      [op, z] = v.o!;
    const ok = (n: number): boolean => {
      const x = op === 'mul' ? k * n : op === 'div' ? k / n : op === 'sub' ? k - n : k + n;
      if (x < 0 || !Number.isInteger(x)) return false;
      const r = Math.round(Math.sqrt(x));
      return r * r === x && (z === 'z' || r > 0);
    };
    const all: number[] = [];
    for (let n = 1; n <= 12000 && !(all.length && (op === 'mul' || op === 'add')); n++) if (ok(n)) all.push(n);
    if (!all.length) return assert.match(sol.answer, /無い/, tag);
    assert.deepEqual(row(sol), all, tag);
  },
  natk(v, sol, tag) {
    const [k, c] = [js(f(v, 0)), js(f(v, 1))];
    const all: number[] = [];
    for (let n = 1; n <= k; n++) {
      const x = k - c * n;
      if (x >= (v.o![0] === 'z' ? 0 : 1) && Math.round(Math.sqrt(x)) ** 2 === x) all.push(n);
    }
    if (!all.length) return assert.match(sol.answer, /無い/, tag);
    assert.deepEqual(row(sol).sort((a, b) => a - b), all, tag);
  },
  part(v, sol, tag) {
    const x = js(f(v, 0)),
      a = Math.floor(x),
      b = x - a;
    const m = mathIn(sol.answer);
    if (v.o![0] === 'ab') {
      near(js(m[0].replace('a=', '')), a, tag);
      return near(js(m[1].replace('b=', '')), b, tag);
    }
    const want = { prod: a * b, sqb: b * b, sum: a * a + b * b, nice: b * b + 2 * a * b }[v.o![0]]!;
    near(js(m[0]), want, tag, 1e-8);
  },
};

test('root：どのレベルの答えも、別の計算と合う', () => {
  const seen = new Set<string>();
  for (const lv of [1, 2, 3, 4])
    for (const { v, sol, code } of problems(theme, lv, 200)) {
      seen.add(v.k);
      CHECK[v.k](v, sol, `?q=${code}`);
    }
  /* どの型も、どこかのレベルに出てくる */
  assert.deepEqual(theme.kinds.map((k) => k.k).filter((k) => !seen.has(k)), []);
});

test('root：入力の例も、別の計算と合う', () => {
  for (const k of theme.kinds) for (const v of k.ex) CHECK[k.k](v, theme.solve(theme.read(v)), `${k.k} ${v.f.map(nodesStr).join(' ')}`);
});

test('root：√(k−cn) が整数になる n を、総当たり', () => {
  for (let k = 2; k <= 60; k++) for (const c of [1, 2, 3, 5, 7]) for (const z of ['n', 'z']) CHECK.natk(vals('natk', [k, c], [z]), solveOf(theme, 'natk', [k, c], [z]), `natk ${k} ${c} ${z}`);
});

/** 選択肢を、数として読む（数や式でないものは null） */
const num = (s: string): number | null => {
  const m = /^\$([^$]+)\$$/.exec(s);
  if (!m || /[=<>≦≧≒…"']/.test(m[1]) || /[a-zA-Z]/.test(m[1])) return null;
  try {
    const x = js(m[1]);
    return Number.isFinite(x) ? x : null;
  } catch {
    return null;
  }
};
test('root：やってみるの「まちがい」に、正しいものが入っていない', () => {
  let n = 0;
  for (const lv of [1, 2, 3, 4])
    for (const { sol, code } of problems(theme, lv, 200))
      for (const s of sol.G)
        for (const q of s.quiz ?? []) {
          const tag = `?q=${code} ${richText(q.q ?? '')}`;
          const right = num(q.ok);
          for (const w of q.ng) {
            const x = num(w.a);
            /* 有効数字や位取りは、値が同じでも書き方がちがえば、まちがい（2.3×10³ と 2.30×10³） */
            if (x !== null && right !== null && !/×/.test(w.a)) {
              n++;
              assert.ok(Math.abs(x - right) > 1e-9, `${tag} ${w.a}`);
            }
            /* 「√5 は、どの整数の間？」のまちがいに、√5 をはさむ組が無い */
            const at = /^\$([^$]+)\$ は、どの/.exec(q.q ?? ''),
              bt = /^\$([^$]+)\$ と \$([^$]+)\$ の間$/.exec(w.a);
            if (at && bt) {
              n++;
              const v = js(at[1]);
              assert.ok(!(js(bt[1]) < v && v < js(bt[2])), `${tag} ${w.a}`);
            }
          }
        }
  assert.ok(n > 1000, `くらべた数が少ない：${n}`);
});

/** 答えの文（画面の文字のまま） */
const ans = (k: string, fs: (string | number)[], o: string[] = []): string => richText(solveOf(theme, k, fs, o).answer).replace(/\u200b/g, '');

test('root：√が整数になる n を、いろいろな数で総当たり', () => {
  for (let k = 1; k <= 90; k++)
    for (const op of ['mul', 'div', 'sub', 'add'])
      for (const z of ['n', 'z']) {
        CHECK.nat(vals('nat', [k], [op, z]), solveOf(theme, 'nat', [k], [op, z]), `nat ${k} ${op} ${z}`);
      }
});

test('root：とくべつな場合', () => {
  assert.match(ans('sq', [0]), /^0/);
  assert.match(ans('sq', [-9]), /無い/);
  /* 先に計算してから考える、ひっかけの問題 */
  assert.equal(ans('sq', ['√{16}']), ans('sq', [4]));
  assert.equal(ans('sq', ['(-3)^2']), ans('sq', [9]));
  assert.equal(ans('sq', ['√{25}']), ans('sq', [5]));
  assert.match(ans('sq', ['-√{16}']), /無い/);
  throwsUser(theme, 'sq', ['√{7}'], [], '√がはずれる');
  assert.equal(ans('sim', ['√{(-3)^2}']), '3');
  assert.equal(ans('sim', ['(-√7)^2']), '7');
  assert.equal(ans('sim', ['-√{81}']), '−9');
  assert.equal(ans('nat', [54], ['mul', 'n']), 'n = 6（√の値は 18）');
  assert.equal(ans('nat', [20], ['sub', 'z']), 'n = 4、11、16、19、20');
  assert.equal(ans('nat', [20], ['sub', 'n']), 'n = 4、11、16、19');
  assert.match(ans('nat', [1], ['sub', 'n']), /無い/);
  assert.equal(ans('rep', ['0.1212...']), '4/33');
  assert.equal(ans('rep', ['0.333...']), '1/3');
  assert.equal(ans('part', ['√7'], ['ab']), 'a = 2、b = √7 − 2');
  assert.equal(ans('part', ['√{13}'], ['nice']), '4');
  assert.equal(ans('sig', [2300], ['n3']), '2.30 × 10³');
  assert.equal(ans('sig', [9996], ['n3']), '1.00 × 10⁴');
  assert.equal(ans('sig', ['0.0052'], ['n2']), '5.2 × 1/10³');
  assert.match(ans('err', ['157.4'], ['d1', 'cm']), /^157\.35 ≦ a < 157\.45/);
  assert.match(ans('pla', ['2.30', 3], ['up']), /^十の位/);
  assert.match(ans('tbl', [2, '1.414', 20]), /できない/);
  assert.equal(ans('cmp', ['[√2/3],[2/√3],√{[2/3]},[2/3]']), '√2/3 < 2/3 < √(2/3) < 2/√3');
  assert.match(ans('cls', ['[√3/2],[√9/2]']), /^有理数：√9\/2\s無理数：√3\/2/);
  assert.equal(ans('natk', [45, 3], ['z']), 'n = 3、12、15');
  assert.match(ans('natk', [11, 4], ['n']), /無い|n =/);
  assert.match(ans('apx', [2], ['d2']), /^√2 = 1\.41 …\s*（約 1\.41）/);
  assert.match(ans('apx', [7], ['d2']), /四捨五入すると、約 2\.65/);
  assert.equal(plain('√{2}'), '√2');
});

test('root：解けない入力は、画面に出せる文で断る', () => {
  throwsUser(theme, 'sq', ['']);
  throwsUser(theme, 'sim', ['√{-9}']);
  throwsUser(theme, 'cmp', ['3']);
  throwsUser(theme, 'cmp', ['3,,4']);
  throwsUser(theme, 'btw', ['4', '3'], ['lt', 'lt']);
  throwsUser(theme, 'cls', ['√5']);
  throwsUser(theme, 'cls', ['2π,3'], [], 'π か −π');
  throwsUser(theme, 'rep', ['-0.333...'], [], '0 より大きい');
  throwsUser(theme, 'natk', ['45', '0'], ['z']);
  throwsUser(theme, 'cls', ['0.12...,3']);
  throwsUser(theme, 'cls', ['√{-4},3']);
  throwsUser(theme, 'dec', ['[6/3]']);
  throwsUser(theme, 'dec', ['[1/17]'], [], '長すぎて');
  throwsUser(theme, 'dec', ['[1/0]']);
  throwsUser(theme, 'rep', ['5']);
  throwsUser(theme, 'rep', ['0.999...']);
  throwsUser(theme, 'rep', ['0.5000...']);
  throwsUser(theme, 'err', ['157.4'], ['k0', 'cm'], '位');
  throwsUser(theme, 'sig', ['0'], ['n2']);
  throwsUser(theme, 'pla', ['23', '3'], ['up'], '10 未満');
  throwsUser(theme, 'nat', ['0'], ['mul', 'n']);
  throwsUser(theme, 'part', ['√9'], ['ab']);
  throwsUser(theme, 'part', ['√2+√3'], ['ab']);
  throwsUser(theme, 'tile', ['3']);
});

/* でたらめな入力をためす道具（scripts/fuzz.ts）が見つけて、直したもの。また同じ所がこわれたら、ここで気づけるようにする */
test('root：でたらめな入力で見つけた不具合が、もどっていない', () => {
  const ok = (k: string, f: string[], o: string[] = []): void => assert.deepEqual(lintVals(theme, vals(k, f, o)).problems, [], `${k} ${f.join(' ; ')}`);
  ok('sim', ['√{[0/81]}']); // 中身の無い √ という、読めない書き方ができて、落ちていた
  ok('natk', ['180', '4'], ['z']); // 2乗の数が1行に14個ならんで、はみ出していた
  ok('sq', ['99']); // 目もりの 9 と 10 が、かさなっていた
  ok('sim', ['√{122}']);
  ok('sim', ['-√{[120/25]}']); // √の中の分数が、図の下にはみ出していた
  ok('cmp', ['4,√{0.25}']);
  ok('btw', ['√{24}', '12.75'], ['lt', 'lt']);
});
