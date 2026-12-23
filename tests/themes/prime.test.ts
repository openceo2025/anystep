/* 素因数分解：答えを、解き方とは別の方法（1つずつ順にためす・たしていく・かけてもどす）で確かめる。 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { UserError } from '../../src/core/step.ts';
import { lintSolution } from '../../src/kit/lint.ts';
import { nodesStr, vals, type Vals } from '../../src/kit/vals.ts';
import { theme } from '../../src/steps/prime/theme.ts';
import { checkTheme, mathIn, problems, solveOf, throwsUser } from '../theme-kit.ts';

checkTheme(theme);

/* ---- 別の方法：定義どおりに、1つずつためす ---- */

const range = (a: number, b: number): number[] => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
const divs = (n: number): number[] => range(1, n).filter((d) => n % d === 0);
const prime = (n: number): boolean => n > 1 && range(2, n - 1).every((d) => n % d !== 0);
/** 大きい公約数から順にためす */
const gcd = (a: readonly number[]): number => {
  let d = Math.min(...a);
  while (a.some((x) => x % d)) d--;
  return d;
};
/** いちばん大きい数の倍数を、順にためす */
const lcm = (a: readonly number[]): number => {
  const m = Math.max(...a);
  let v = m;
  while (a.some((x) => v % x)) v += m;
  return v;
};
/** 2^3×3 の形 → 素数と指数（書かれたまま） */
const terms = (s: string): [number, number][] =>
  s.split('×').map((t) => {
    const m = /^(\d+)(?:\^\{?(\d+)\}?)?$/.exec(t);
    assert.ok(m, `読めない式：${s}`);
    return [Number(m[1]), Number(m[2] ?? 1)];
  });
const value = (s: string): number => terms(s).reduce((v, [p, e]) => v * p ** e, 1);
const nums = (s: string): number[] => mathIn(s).map(Number);

/** 答えの文が正しいかを、型ごとに確かめる */
function verify(v: Vals, answer: string): void {
  const F = v.f.map(nodesStr),
    N = F.map(Number),
    [o0, o1] = v.o,
    m = mathIn(answer);
  const id = `${v.k} ${F.join(' ')} ${v.o.join(' ')} → ${answer}`;
  switch (v.k) {
    case 'pf': {
      if (prime(N[0])) return assert.ok(m[0] === F[0] && answer.includes('素数'), id);
      const [l, r] = m[0].split('=');
      assert.equal(l, F[0], id);
      assert.equal(value(r), N[0], id);
      const ps = terms(r).map((x) => x[0]);
      assert.ok(ps.every(prime), `素数でない数が残っている ${id}`);
      return assert.deepEqual(ps, [...new Set(ps)].sort((a, b) => a - b), id);
    }
    case 'pow': {
      const xs = F[0].split('×').map(Number);
      return assert.deepEqual(terms(m[0]), [...new Set(xs)].sort((a, b) => a - b).map((p) => [p, xs.filter((x) => x === p).length]), id);
    }
    case 'isp':
      return assert.equal(!answer.includes('素数ではない'), prime(N[0]), id);
    case 'sieve': {
      const want = range(N[0], N[1]).filter(prime);
      return assert.deepEqual(want.length ? nums(answer).slice(0, -1) : [], want, id);
    }
    case 'sel': {
      const want = F[0].split(',').map(Number).filter(prime);
      return want.length ? assert.deepEqual(nums(answer), want, id) : assert.match(answer, /素数はない/, id);
    }
    case 'rt': {
      const k = o0 === 'p2' ? 2 : 3,
        r = range(1, 400).find((x) => x ** k === N[0]);
      return r ? assert.equal(answer, `$${N[0]}$ は、$${r}$ の${k}乗`, id) : assert.match(answer, /ではない/, id);
    }
    case 'box': {
      const s = Number(/\$(\d+)'cm'\$/.exec(answer)![1]),
        c = Number(m[m.length - 1]),
        V = N[0] * N[1] * N[2];
      assert.equal(s, o0 === 'cut' ? gcd(N) : lcm(N), id);
      return assert.equal(o0 === 'cut' ? s ** 3 * c : V * c, o0 === 'cut' ? V : s ** 3, id);
    }
    case 'mul':
      return assert.equal(!answer.includes('ではない'), Number.isInteger(N[0] / N[1]), id);
    case 'divs':
      return o0 === 'all' ? assert.deepEqual(nums(answer), divs(N[0]), id) : assert.equal(nums(answer)[0], divs(N[0]).length, id);
    case 'gcm': {
      const a = F[0].split(',').map(Number);
      return assert.equal(nums(answer)[0], o0 === 'g' ? gcd(a) : lcm(a), id);
    }
    case 'sq': {
      const k = o1 === 'p2' ? 2 : 3;
      const pw = (x: number): boolean => Math.round(x ** (1 / k)) ** k === x;
      let q = 1;
      while (!(o0 === 'x' ? pw(N[0] * q) : N[0] % q === 0 && pw(N[0] / q))) q++;
      const t = o0 === 'x' ? N[0] * q : N[0] / q;
      assert.equal(Number(m[0]), q, id);
      assert.ok(m[1].endsWith(`=${t}`), id);
      return assert.equal(Number(m[2]) ** k, t, id);
    }
    case 'fact': {
      let c = 0;
      for (let x of range(1, N[0]))
        while (x % N[1] === 0) {
          x /= N[1];
          c++;
        }
      return assert.equal(nums(answer)[0], c, id);
    }
    case 'gl': {
      const B = nums(answer)[0];
      assert.equal(gcd([N[2], B]), N[0], id);
      return assert.equal(lcm([N[2], B]), N[1], id);
    }
    case 'gl2': {
      const want: number[] = [];
      for (const a of divs(N[1])) for (const b of divs(N[1])) if (a <= b && gcd([a, b]) === N[0] && lcm([a, b]) === N[1]) want.push(a, b);
      return assert.deepEqual(nums(answer), want, id);
    }
    case 'rem': {
      const want = range(1, Math.max(N[0], N[2])).filter((d) => N[0] % d === N[1] && N[2] % d === N[3]);
      return assert.deepEqual(nums(answer), o0 === 'all' ? want : want.slice(-1), id);
    }
    case 'lrem': {
      let x = N[3];
      while (x % N[0] !== N[2] || x % N[1] !== N[2]) x++;
      return assert.equal(nums(answer)[0], x, id);
    }
    case 'tile': {
      const s = Number(/\$(\d+)'cm'\$/.exec(answer)![1]),
        c = Number(m[m.length - 1]);
      assert.equal(s, o0 === 'cut' ? gcd([N[0], N[1]]) : lcm([N[0], N[1]]), id);
      return assert.equal(o0 === 'cut' ? s * s * c : N[0] * N[1] * c, o0 === 'cut' ? N[0] * N[1] : s * s, id);
    }
    case 'bus': {
      let t = 1;
      while (t % N[0] || t % N[1]) t++;
      const all = N[2] * 60 + N[3] + t,
        [h, mi] = [Math.floor(all / 60) % 24, all % 60];
      assert.equal(m[0].replace(/"/g, ''), `${h}時${mi ? `${mi}分` : ''}`, id);
      return assert.equal(answer.includes('日'), all >= 1440, id);
    }
    case 'cyc':
      return assert.equal(nums(answer)[0], lcm(N), id);
    case 'share': {
      const r = o0 === 'over' ? N[2] : -N[2],
        s = o1 === 'over' ? N[3] : -N[3];
      const ok = range(1, Math.max(N[0] - r, N[1] - s)).filter((g) => (N[0] - r) % g === 0 && (N[1] - s) % g === 0 && g > Math.max(N[2], N[3]));
      const [g, a, b] = nums(answer);
      assert.equal(g, ok[ok.length - 1], id);
      return assert.deepEqual([g * a + r, g * b + s], [N[0], N[1]], id);
    }
    default:
      assert.fail(`確かめ方の無い型：${v.k}`);
  }
}

test('prime：どのレベルの答えも、1つずつためした結果と合う', () => {
  for (const lv of [1, 2, 3, 4]) for (const { v, sol } of problems(theme, lv, 150, 'ans')) verify(v, sol.answer);
});

test('prime：入力の例の答えも、別の方法と合う', () => {
  for (const k of theme.kinds) for (const v of k.ex) verify(v, theme.solve(theme.read(v)).answer);
});

test('prime：人が打ちそうな、いろいろな数でも、正しく解けて、約束を守っている', () => {
  const T: [string, (string | number)[], string[]][] = [];
  for (const n of [2, 3, 4, 5, 6, 9, 12, 49, 100, 169, 997, 1024, 9973, 10403, 30030, 65536, 83160, 99991, 100000]) {
    T.push(['pf', [n], []], ['isp', [n], []], ['divs', [n], ['cnt']], ['sq', [n], ['x', 'p2']], ['sq', [n], ['d', 'p2']]);
    if (n <= 10000) T.push(['sq', [n], ['x', 'p3']], ['sq', [n], ['d', 'p3']]);
    if (n < 2000 || n === 65536 || n === 99991) T.push(['divs', [n], ['all']]);
  }
  for (const n of [210, 840, 1260, 720, 512, 1536]) T.push(['divs', [n], ['all']]);
  for (const [a, b] of [[1, 2], [1, 10], [24, 28], [90, 97], [1, 100], [901, 1000], [95, 194], [2, 3]]) T.push(['sieve', [a, b], []]);
  for (const s of ['24,36', '7,11', '5,25', '8192,4096', '9973,9967', '6,10,15', '12,24,36', '4,9,25', '100,75,50', '8,9', '2,3'])
    for (const w of ['g', 'l']) for (const h of ['lad', 'exp']) T.push(['gcm', [s], [w, h]]);
  for (const [a, b] of [[10, 10], [7, 14], [14, 7], [9999, 101], [9240, 221], [64, 16]]) T.push(['mul', [a, b], []]);
  for (const s of ['2×2', '3×5', '10×10×10', '97×97×89', '2×2×2×2×2×2×2×2×2×2', '4×4×6']) T.push(['pow', [s], []]);
  for (const [a, b] of [[1, 5], [5, 1], [7, 11], [1000, 999], [3, 1000], [24, 36], [2, 4], [6, 7]]) T.push(['tile', [a, b], ['cut']], ['tile', [a, b], ['join']]);
  for (const f of [[5, 10, 23, 50], [1, 2, 0, 0], [7, 11, 12, 0], [179, 180, 6, 30], [10, 15, 9, 30]]) T.push(['bus', f, []]);
  for (const [a, b] of [[1, 7], [13, 17], [997, 1000], [30, 45]]) for (const u of ['y', 'd', 'm', 's']) T.push(['cyc', [a, b], [u]]);
  T.push(['share', [5, 7, 0, 0], ['over', 'over']], ['share', [1000, 750, 0, 0], ['over', 'over']], ['share', [100, 80, 4, 0], ['short', 'over']], ['share', [12, 12, 0, 0], ['over', 'over']], ['share', [1, 1, 0, 0], ['over', 'over']]);
  T.push(['gl', [1, 35, 5], []], ['gl', [6, 6, 6], []], ['gl', [1, 30, 30], []], ['gl', [12, 5040, 144], []], ['gl2', [1, 210], []], ['gl2', [1, 2], []], ['gl2', [100, 3600], []], ['gl2', [2, 16], []]);
  T.push(['rem', [20, 2, 30, 0], ['all']], ['rem', [100, 1, 100, 1], ['max']], ['lrem', [2, 3, 1, 1], []], ['lrem', [7, 9, 6, 1000], []], ['lrem', [8, 8, 3, 50], []], ['fact', [2, 2], []], ['fact', [100, 2], []], ['fact', [100, 97], []], ['fact', [81, 3], []]);
  for (const s of ['1,2,9,17,27,51', '4,6,8', '1,4', '2,3', '1000,997,961', '91,1', '2,4,6,8,10,12,14,16', '7,49,77,91,97,119,133,143', '3,2,1']) T.push(['sel', [s], []]);
  for (const n of [2, 4, 8, 36, 64, 144, 240, 441, 729, 1000, 65536, 99999, 99856]) T.push(['rt', [n], ['p2']], ['rt', [n], ['p3']]);
  for (const f of [[18, 30, 12], [5, 7, 9], [1, 1, 300], [6, 6, 4], [299, 300, 1], [2, 3, 5], [10, 20, 40]]) T.push(['box', f, ['cut']], ...(lcm(f) <= 10000 ? [['box', f, ['join']] as [string, number[], string[]]] : []));
  const bad: string[] = [];
  for (const [k, f, o] of T) {
    const v = vals(k, f, o);
    const sol = theme.solve(theme.read(v));
    verify(v, sol.answer);
    for (const x of lintSolution(sol)) bad.push(`${k} ${f.join(' ')} ${o.join(' ')}：${x}`);
  }
  assert.deepEqual(bad.slice(0, 25), []);
});

test('prime：でたらめに打っても、解けるか、画面に出せる文で断る', () => {
  let seed = 7;
  const r = (n: number): number => (seed = (seed * 16807) % 2147483647) % n;
  let solved = 0;
  for (let i = 0; i < 700; i++) {
    const kd = theme.kinds[i % theme.kinds.length];
    const big = [12, 60, 400, 3000][r(4)];
    const f = kd.f.map(() => (kd.k === 'pow' ? [r(9) + 1, r(9) + 1, r(5) + 1].join('×') : kd.k === 'gcm' || kd.k === 'sel' ? [r(big), r(big), r(big)].slice(0, 2 + r(2)).join(',') : r(big)));
    const v = vals(kd.k, f, (kd.o ?? []).map((o) => o.items[r(o.items.length)].v));
    try {
      const p = theme.read(v);
      verify(v, theme.solve(p).answer);
      solved++;
    } catch (e) {
      if (!(e instanceof UserError)) throw new Error(`${kd.k} ${f.join(' ')}：${(e as Error).message}`);
    }
  }
  assert.ok(solved > 200, `解けた数が少ない：${solved}`);
});

/** 「7×5=35（枚）」「35 枚」のような答えの数。式の形をきいている選択肢（= の無いかけ算など）は、くらべない */
const answerNum = (s: string): string | null => {
  const t = s.replace(/[$ （）()こ枚回]/g, '').replace(/^.*=/, '');
  return /^\d+$/.test(t) ? t : null;
};
test('prime：やってみるのまちがいに、正解と同じ数になるものが無い', () => {
  const check = (v: Vals, sol: ReturnType<typeof theme.solve>): void => {
    for (const x of sol.G.flatMap((g) => g.quiz ?? [])) {
      const ok = answerNum(x.ok);
      for (const g of x.ng) assert.ok(ok === null || answerNum(g.a) !== ok, `${v.k} ${v.f.map(nodesStr).join(' ')}：${x.q} ${x.ok} / ${g.a}`);
    }
  };
  let seen = 0;
  for (const lv of [1, 2, 3, 4]) for (const { v, sol } of problems(theme, lv, 150, 'ng')) (check(v, sol), seen++);
  /* 前に、正しいものがまじっていた形 */
  for (const [k, f, o] of [['tile', [5, 7], ['join']], ['tile', [6, 12], ['join']], ['tile', [5, 7], ['cut']], ['divs', [6], ['cnt']], ['divs', [10], ['all']], ['share', [64, 40, 0, 0], ['over', 'over']], ['share', [4, 6, 0, 0], ['over', 'over']], ['gl', [2, 12, 4], []], ['gl', [1, 6, 2], []], ['bus', [4, 16, 8, 0], []], ['bus', [160, 144, 8, 0], []], ['box', [3, 5, 7], ['join']], ['box', [1, 2, 3], ['cut']]] as [string, number[], string[]][]) {
    const v = vals(k, f, o);
    check(v, theme.solve(theme.read(v)));
  }
  assert.equal(seen, 600);
  /* あまりをひいた数は公倍数。あまりの倍数でもあることが多いので、まちがいに入れない */
  assert.ok(!JSON.stringify(solveOf(theme, 'lrem', ['6', '27', '3', '50'])).includes('$3$ の倍数'));
  assert.ok(!JSON.stringify(solveOf(theme, 'sieve', ['90', '97'])).includes('$97$ だけが素数'));
});

test('prime：なぜ？の例が、この問題の答えと同じ数にならない', () => {
  /* 72×3=6^3、48×3=12^2。例も 6^3・12^2 だと、問いの前に答えが見える */
  for (const [n, o, leak] of [['72', 'p3', '216=6^3'], ['48', 'p2', '144=12^2']]) assert.ok(!JSON.stringify(solveOf(theme, 'sq', [n], ['x', o])).includes(`だから $${leak}$`));
  assert.ok(!JSON.stringify(solveOf(theme, 'rt', ['144'], ['p2'])).includes('だから $144=12^2$'));
});

test('prime：素数・1・はじめから2乗の数は、そのことを説明する', () => {
  assert.match(solveOf(theme, 'pf', ['97']).answer, /これ以上分けられない/);
  assert.match(solveOf(theme, 'isp', ['1']).answer, /素数ではない/);
  assert.match(solveOf(theme, 'isp', ['2']).answer, /\*\*素数\*\*/);
  assert.match(solveOf(theme, 'sq', ['144'], ['x', 'p2']).check!, /はじめから/);
  assert.match(solveOf(theme, 'gcm', ['8,9'], ['g', 'lad']).answer, /\$1\$/);
  assert.match(solveOf(theme, 'bus', ['30', '45', '23', '0']).answer, /次の日/);
});

test('prime：解けない入力は、画面に出せる文で断る', () => {
  throwsUser(theme, 'pf', ['1']);
  throwsUser(theme, 'pf', ['100001']);
  throwsUser(theme, 'pf', ['']);
  throwsUser(theme, 'pow', ['7'], [], '×');
  throwsUser(theme, 'pow', ['1×2'], [], '2 から 99');
  throwsUser(theme, 'sel', ['7'], []);
  throwsUser(theme, 'sel', ['7,7'], [], '同じ数');
  throwsUser(theme, 'sel', ['0,7'], []);
  throwsUser(theme, 'rt', ['1'], ['p2']);
  throwsUser(theme, 'box', ['5', '5', '5'], ['cut'], '立方体');
  throwsUser(theme, 'box', ['299', '300', '293'], ['join'], '大きくなりすぎ');
  throwsUser(theme, 'sieve', ['50', '10'], [], '大きくしてください');
  throwsUser(theme, 'sieve', ['1', '900'], [], '100 個まで');
  throwsUser(theme, 'divs', ['83160'], ['all'], '個数だけ');
  throwsUser(theme, 'divs', ['2310'], ['all'], '個数だけ');
  throwsUser(theme, 'gcm', ['12'], ['g', 'lad']);
  throwsUser(theme, 'gcm', ['12,12'], ['g', 'lad'], '同じ数');
  throwsUser(theme, 'fact', ['20', '4'], [], '素数ではありません');
  throwsUser(theme, 'fact', ['5', '7'], [], '出てきません');
  throwsUser(theme, 'gl', ['6', '40', '12'], [], '倍数になるはず');
  throwsUser(theme, 'gl', ['6', '72', '12'], [], 'ありません');
  throwsUser(theme, 'rem', ['20', '7', '30', '8'], ['all'], 'ありません');
  throwsUser(theme, 'lrem', ['4', '6', '5', '10'], [], 'わる数より小さい');
  throwsUser(theme, 'tile', ['5', '5'], ['cut'], '正方形');
  throwsUser(theme, 'bus', ['10', '10', '8', '0'], [], '同じ');
  throwsUser(theme, 'bus', ['10', '15', '24', '0']);
  throwsUser(theme, 'share', ['50', '38', '20', '2'], ['over', 'over'], '人数より小さい');
});
