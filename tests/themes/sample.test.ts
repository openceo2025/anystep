/* 標本調査：答えを、別の計算（JavaScript の、ふつうの計算）で確かめる。エンジンの計算は使わない。 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lintVals } from '../../src/kit/lint.ts';
import { nodesStr, vals, type Vals } from '../../src/kit/vals.ts';
import { theme } from '../../src/steps/sample/theme.ts';
import { checkTheme, mathIn, problems, solveOf, throwsUser } from '../theme-kit.ts';

checkTheme(theme);

const LVS = [1, 2, 3, 4];
/** 四捨五入（正の数だけ）。わり算の小さなずれで、ちょうど半分が落ちないようにする */
const round = (x: number, s: number): number => Math.floor(x / s + 0.5 + 1e-9) * s;
const PLACE: Record<string, number> = { r0: 0.1, r1: 1, r10: 10, r100: 100 };
const nums = (v: Vals): number[] => v.f.map((f) => Number(nodesStr(f)));
const list = (v: Vals, i: number): number[] => nodesStr(v.f[i]).split(',').map(Number);
const near = (a: number, b: number, m: string): void => assert.ok(Math.abs(a - b) < 1e-9, `${m}：${b} のはずが ${a}`);
/** 答えの中の数（$ $ の中が、数だけのもの） */
const got = (s: string): number[] => mathIn(s).map(Number);

/** 型ごとの、別の計算での答え。数の答えが無い型は null */
function want(v: Vals): number[] | null {
  const f = nums(v);
  switch (v.k) {
    case 'rat':
      return f[2] === 0 || f[2] === f[1] ? null : [round((f[0] * f[2]) / f[1], PLACE[v.o[2]])];
    case 'tv':
      return [round((f[1] / f[0]) * 100, 0.1), round((f[2] * f[1]) / f[0], 1)];
    case 'reps': {
      const a = list(v, 2);
      return [round((f[0] * (a.reduce((x, y) => x + y, 0) / a.length)) / f[1], 1)];
    }
    case 'plan':
      return [round((f[0] * f[2]) / f[1], 1)];
    case 'tot':
      return [round((f[0] * (v.o[1] === 'rest' ? f[1] - f[2] : f[1])) / f[2], PLACE[v.o[2]])];
    case 'mark':
      return [round((f[0] * f[1]) / f[2], PLACE[v.o[1]])];
    case 'add':
      return [round((f[0] * (f[1] - f[2])) / f[2], PLACE[v.o[2]])];
    case 'mean': {
      const a = list(v, 1),
        m = a.reduce((x, y) => x + y, 0) / a.length;
      return [round(v.o[1] === 'sum' ? m * f[0] : m, PLACE[v.o[2]])];
    }
    case 'term':
      return [f[0], f[1], f[1]];
    default:
      return null;
  }
}

test('sample：数の答えは、別の計算と合う', () => {
  const seen = new Set<string>();
  for (const lv of LVS)
    for (const { v, sol, code } of problems(theme, lv, 200)) {
      const w = want(v);
      if (!w) continue;
      seen.add(v.k);
      const g = got(sol.answer);
      assert.equal(g.length, w.length, `?q=${code}：${sol.answer}`);
      w.forEach((x, i) => near(g[i], x, `?q=${code}`));
      if (v.k !== 'term') assert.match(sol.answer, /およそ/, `?q=${code}：推定には「およそ」をつける`);
    }
  for (const k of ['term', 'rat', 'tv', 'reps', 'plan', 'tot', 'mark', 'add', 'mean']) assert.ok(seen.has(k), `${k} が1回も出ていない`);
});

test('sample：乱数で選ぶ番号は、1つずつ読んだものと合う', () => {
  let n = 0;
  for (const { v, sol, code } of problems(theme, 1, 300)) {
    if (v.k !== 'rand') continue;
    n++;
    const N = Number(nodesStr(v.f[0])),
      k = Number(nodesStr(v.f[1])),
      s = nodesStr(v.f[2]),
      w = String(N).length;
    const out: number[] = [];
    for (let i = 0; i + w <= s.length && out.length < k; i += w) {
      const x = Number(s.slice(i, i + w));
      if (x >= 1 && x <= N && !out.includes(x)) out.push(x);
    }
    assert.deepEqual((sol.answer.match(/\d+/g) ?? []).map(Number), out, `?q=${code}：${sol.answer}`);
  }
  assert.ok(n > 10);
});

test('sample：開票速報の結論は、50 % とずれのはばで決まる', () => {
  let n = 0;
  for (const { v, sol, code } of problems(theme, 4, 300)) {
    if (v.k !== 'vote') continue;
    n++;
    const [N, m, a] = nums(v),
      p = a / m,
      d = 2 * Math.sqrt(((p * (1 - p)) / m) * ((N - m) / (N - 1)));
    const w = p - d > 0.5 ? 'A さんは当選確実' : p + d < 0.5 ? 'B さんは当選確実' : 'まだ当選確実とは言えない';
    assert.ok(sol.answer.includes(w), `?q=${code}：${sol.answer}`);
  }
  assert.ok(n > 5);
});

test('sample：どちらの調査が信用できるか・箱ひげ図の結論', () => {
  let a = 0,
    b = 0;
  for (const { v, sol, code } of problems(theme, 3, 300)) {
    const f = nums(v);
    if (v.k === 'size') {
      a++;
      const [ra, rb] = [v.o[1] === 'rnd', v.o[2] === 'rnd'];
      const w = !ra && !rb ? 'どちらも信用できない' : ra && rb ? (f[0] === f[1] ? '同じくらい' : f[0] > f[1] ? '調査 A の' : '調査 B の') : ra ? '調査 A の' : '調査 B の';
      assert.ok(sol.answer.includes(w), `?q=${code}：${sol.answer}`);
    }
    if (v.k === 'box') {
      b++;
      const [A, B] = [list(v, 1), list(v, 3)];
      const small = A[4] - A[0] < B[4] - B[0] && A[3] - A[1] < B[3] - B[1] ? 'A' : 'B';
      assert.ok(sol.answer.startsWith(small), `?q=${code}：${sol.answer}`);
      assert.equal(small, f[0] > f[2] ? 'A' : 'B', `?q=${code}：出題では、標本が大きいほうが ちらばりが小さい`);
    }
  }
  assert.ok(a > 10 && b > 10);
});

test('sample：開けた票が全体に近いときも、残りの票で逆転できるかどうかと合う', () => {
  /* 残り 100 票。B さんが逆転するには、その 3分の2 より多くが要る。いままでは半分より少ないので、まず起こらない */
  assert.match(solveOf(theme, 'vote', [1000, 900, 465], []).answer, /A さんは当選確実/);
  assert.match(solveOf(theme, 'vote', [1000, 900, 452], []).answer, /まだ当選確実とは言えない/);
  throwsUser(theme, 'vote', ['1000', '900', '510'], [], '半分をこえています');
  throwsUser(theme, 'vote', ['1000', '900', '390'], [], '半分をこえています');
});

test('sample：調査の見直しは、言ってよいもの・いけないものが、表の ○ × と合う', () => {
  for (const s of ['many', 'lead', 'exact', 'few', 'other', 'reply', 'gap', 'tvsmall', 'early', 'fine']) {
    const sol = solveOf(theme, 'claim', [], [s]);
    const all = JSON.stringify(sol);
    const table = /見直しの表。[^"]*/.exec(all)?.[0] ?? '';
    assert.ok(table, `${s}：見直しの表がある`);
    assert.equal(table.includes('×'), s !== 'fine', s);
    assert.match(sol.answer, s === 'fine' ? /^言ってよい/ : /^言ってはいけない/, s);
  }
});

test('sample：問いの選択肢に、考えなくても消せるもの（負の数の解）を入れない', () => {
  for (const lv of LVS)
    for (const { v, sol, code } of problems(theme, lv, 200))
      for (const g of sol.G)
        for (const q of g.quiz ?? []) {
          const s = JSON.stringify(q);
          assert.ok(!/x=-/.test(s), `?q=${code}：${s.slice(0, 200)}`);
          assert.ok(!/何けた/.test(s) || !/[0-9$] けたずつ/.test(theme.ask(theme.read(v)).text ?? ''), `?q=${code}：問題文に、けた数の答えが出ている`);
        }
});

test('sample：全数か標本かの答え', () => {
  const ans = (k: string, o: string[]): string => solveOf(theme, k, [], o).answer;
  for (const k of ['census', 'health']) assert.match(ans('kind', [k]), /^\*\*全数調査/, k);
  for (const k of ['battery', 'tv', 'apple', 'fish']) assert.match(ans('kind', [k]), /^\*\*標本調査/, k);
  assert.match(ans('own', ['y', 'n', 'n']), /^\*\*標本調査/);
  assert.match(ans('own', ['n', 'y', 'n']), /^\*\*標本調査/);
  assert.match(ans('own', ['n', 'y', 'y']), /^\*\*全数調査/);
  assert.match(ans('own', ['n', 'n', 'n']), /^\*\*全数調査/);
});

test('sample：教科書の例題のような数', () => {
  const a = (k: string, f: (string | number)[], o: string[]): number[] => got(solveOf(theme, k, f, o).answer);
  assert.deepEqual(a('rat', [300, 20, 6], ['ball', 'prop', 'r1']), [90]);
  assert.deepEqual(a('rat', [300, 20, 6], ['ball', 'mul', 'r1']), [90]);
  assert.deepEqual(a('rat', [470, 40, 27], ['yes', 'prop', 'r10']), [320]);
  assert.deepEqual(a('tot', [60, 40, 5], ['ball', 'all', 'r1']), [480]);
  assert.deepEqual(a('tot', [60, 40, 5], ['ball', 'rest', 'r1']), [420]);
  assert.deepEqual(a('mark', [60, 40, 5], ['fish', 'r1']), [480]);
  /* 加えた 60 個をひき忘れて 480 と答えないこと。2つの解き方で、同じ答えになる */
  assert.deepEqual(a('add', [60, 40, 5], ['stone', 'whole', 'r1']), [420]);
  assert.deepEqual(a('add', [60, 40, 5], ['stone', 'part', 'r1']), [420]);
  assert.deepEqual(a('mean', [1200, '28,31,25,34,27'], ['dict', 'sum', 'r1']), [34800]);
  assert.deepEqual(a('tv', [600, 90, 200000], []), [15, 30000]);
  assert.deepEqual(a('reps', [400, 20, '7,5,6,8,4'], []), [120]);
});

test('sample：0個・全部のときは、言い切らない', () => {
  assert.match(solveOf(theme, 'rat', [500, 25, 0], ['bad', 'prop', 'r1']).answer, /言い切れない/);
  assert.match(solveOf(theme, 'rat', [500, 25, 25], ['bad', 'mul', 'r1']).answer, /言い切れない/);
});

test('sample：むずかしい数でも、文と図の決まりを守る', () => {
  const bad: string[] = [];
  for (const v of [
    vals('rat', [500, 25, 0], ['bad', 'prop', 'r1']),
    vals('rat', [500, 25, 25], ['ball', 'mul', 'r1']),
    vals('rat', [987654, 1234, 777], ['yes', 'prop', 'r100']),
    vals('tv', [900, 113, 5000000], []),
    vals('tv', [900, 162, 18000000], []),
    vals('vote', [80000, 1000, 500], []),
    vals('vote', [80000, 1000, 495], []),
    vals('size', [40, 40], ['walk', 'rnd', 'rnd']),
    vals('size', [200, 300], ['run', 'bias', 'bias']),
    vals('own', [], ['n', 'n', 'n']),
    vals('mark', [150, 80, 7], ['fish', 'r100']),
    vals('add', [200, 70, 9], ['bean', 'part', 'r100']),
  ])
    for (const m of lintVals(theme, v).problems) bad.push(`${v.k} ${v.f.map(nodesStr).join(' / ')}：${JSON.stringify(m)}`);
  assert.deepEqual(bad, []);
});

test('sample：解けない入力は、画面に出せる文で断る', () => {
  throwsUser(theme, 'rat', ['20', '300', '6'], ['ball', 'prop', 'r1']);
  throwsUser(theme, 'rat', ['300', '20', '21'], ['ball', 'prop', 'r1']);
  throwsUser(theme, 'rat', ['300', '20', ''], ['ball', 'prop', 'r1']);
  throwsUser(theme, 'rat', ['300', '2.5', '1'], ['ball', 'prop', 'r1']);
  throwsUser(theme, 'term', ['40', '40'], ['school']);
  throwsUser(theme, 'tv', ['600', '0', '200000'], [], '0 %');
  for (const [k, o] of [
    ['tot', ['ball', 'all', 'r1']],
    ['mark', ['fish', 'r1']],
    ['add', ['ball', 'part', 'r1']],
  ] as const)
    throwsUser(theme, k, ['60', '40', '0'], [...o]);
  throwsUser(theme, 'rand', ['40', '5', '1738'], []);
  throwsUser(theme, 'mean', ['1200', '28'], ['dict', 'sum', 'r1']);
  throwsUser(theme, 'own', [], ['y', 'n', 'y'], 'どちらかを「いいえ」');
  throwsUser(theme, 'box', ['10', '56,58,60,61', '40', '58,59,60,61,62'], ['egg']);
  throwsUser(theme, 'box', ['10', '56,58,60,59,64', '40', '58,59,60,61,62'], ['egg']);
  throwsUser(theme, 'vote', ['50000', '10', '6'], [], '50票以上');
});
