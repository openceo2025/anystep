/* 箱ひげ図：答えを、アプリの計算を使わない別のやり方（JavaScript の数・総当たり）で確かめる。 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nodesStr, type Vals } from '../../src/kit/vals.ts';
import { ctxOf } from '../../src/steps/boxplot/stat.ts';
import { theme } from '../../src/steps/boxplot/theme.ts';
import { checkTheme, mathIn, problems, solveOf, throwsUser } from '../theme-kit.ts';

checkTheme(theme);

/* ---- 別の計算 ---- */

const med = (a: number[]): number => (a.length % 2 ? a[(a.length - 1) / 2] : (a[a.length / 2 - 1] + a[a.length / 2]) / 2);
const asc = (a: number[]): number[] => [...a].sort((x, y) => x - y);
/** 教科書の四分位数（奇数なら、中央値をのぞいて半分に分ける） */
function five(a: number[]): number[] {
  const s = asc(a),
    h = Math.floor(s.length / 2);
  return [s[0], med(s.slice(0, h)), med(s), med(s.slice(s.length - h)), s[s.length - 1]];
}
const num = (s: string): number => Number(s.replace(/−/g, '-'));
const nums = (s: string): number[] => mathIn(s).map(num);
const list = (v: Vals, i: number): number[] => nodesStr(v.f[i]).split(',').map(num);
const one = (v: Vals, i: number): number => num(nodesStr(v.f[i]));
const five5 = (v: Vals, from: number): number[] => [0, 1, 2, 3, 4].map((i) => one(v, from + i));
const sum = (a: number[]): number => a.reduce((x, y) => x + y, 0);

/** 同じ箱ひげ図になる、整数のデータを全部ならべる（小さい問題だけ） */
function* sameBox(n: number, f: number[]): Generator<number[]> {
  const s: number[] = [];
  function* go(from: number): Generator<number[]> {
    if (s.length === n) {
      if (five(s).every((x, i) => x === f[i])) yield [...s];
      return;
    }
    for (let x = from; x <= f[4]; x++) {
      if (s.length === 0 && x !== f[0]) break;
      s.push(x);
      yield* go(x);
      s.pop();
    }
  }
  yield* go(f[0]);
}

/** その5つの値になる n 個のデータを1つ作る。間の値は、小さいほう（up なら大きいほう）によせる。
 *  k 番目の四分位数が2つの値の平均なら、その2つを上下に開く（r=1 で、となりの値にとどくまで） */
function made(n: number, f: number[], up: boolean, k: number = 0, r: number = 0): number[] {
  const h = Math.floor(n / 2),
    s = Array<number>(n).fill(NaN);
  s[0] = f[0];
  s[n - 1] = f[4];
  const put = (from: number, len: number, j: number): void => {
    const m = from + (len - 1) / 2,
      q = f[j],
      d = j === k ? r * Math.min(q - f[j - 1], f[j + 1] - q) : 0;
    if (Number.isInteger(m)) s[m] = q;
    else [s[m - 0.5], s[m + 0.5]] = [q - d, q + d];
  };
  put(0, h, 1);
  put(0, n, 2);
  put(n - h, h, 3);
  if (up) for (let i = n - 2; i > 0; i--) s[i] = Number.isNaN(s[i]) ? s[i + 1] : s[i];
  else for (let i = 1; i < n; i++) s[i] = Number.isNaN(s[i]) ? s[i - 1] : s[i];
  const g = five(s);
  assert.ok(g.every((x, i) => Math.abs(x - f[i]) < 1e-9) && s.every((x, i) => !i || s[i - 1] <= x), '作ったデータの箱ひげ図がちがう');
  return s;
}
const VARY = [false, true].flatMap((up) => [0, 1, 2, 3].flatMap((k) => (k ? [1e-3, 1] : [0]).map((r) => [up, k, r] as const)));
/** q 以上（以下）の個数の、いちばん少ないとき・多いとき */
function counts(n: number, f: number[], q: number, dir: string): [number, number] {
  const c = VARY.map((x) => made(n, f, ...x).filter((y) => (dir === 'ge' ? y >= q : y <= q)).length);
  return [Math.min(...c), Math.max(...c)];
}
const verdict = (a: string): string => (/正しくない/.test(a) ? 'n' : /わからない/.test(a) ? 'u' : /正しい/.test(a) ? 'y' : '?');

/** 1問ずつ、答えの文から取り出した数・ことばを、別の計算とくらべる。くらべたら true */
function verify(v: Vals, answer: string): boolean {
  const [o0, o1] = v.o,
    got = nums(answer);
  const eq = (want: number[]): true => {
    assert.ok(want.length === got.length && want.every((x, i) => Math.abs(x - got[i]) < 1e-9), `${want} のはずが ${got}：${answer}`);
    return true;
  };
  switch (v.k) {
    case 'raw': {
      const f = five(list(v, 0));
      if (o1 === 'q') return eq([f[1], f[2], f[3]]);
      if (o1 === 'iqr') return eq([f[4] - f[0], f[3] - f[1]]);
      return eq(f);
    }
    case 'pos': {
      const n = one(v, 0),
        s = five(Array.from({ length: n }, (_, i) => i + 1));
      /* 1〜n の数のならびなら、値がそのまま番目になる */
      const w = [s[1], s[2], s[3]].flatMap((x) => (Number.isInteger(x) ? [x] : [x - 0.5, x + 0.5]));
      return eq(w);
    }
    case 'five': {
      const f = five5(v, 0);
      return eq(o1 === 'iqr' ? [f[4] - f[0], f[3] - f[1]] : [f[1], f[3], f[2], f[0], f[4]]);
    }
    case 'read': {
      const f = five5(v, 0);
      return eq(v.o[2] === 'five' ? f : [f[4] - f[0], f[3] - f[1]]);
    }
    case 'rate': {
      const p = { le1: 25, ge1: 75, le2: 50, ge2: 50, le3: 75, ge3: 25, box: 50 }[o1]!;
      assert.equal(got[0], p, answer);
      assert.ok(Math.abs(got[1] - (one(v, 0) * p) / 100) <= 0.5, answer);
      return true;
    }
    case 'two':
    case 'cmp': {
      const [A, B] = [list(v, 0), list(v, 1)].map((a) => (v.k === 'two' ? five(a) : a));
      if (o1 !== 'spread') {
        const d = [1, 2, 3].map((k) => Math.sign(A[k] - B[k])),
          up = d.includes(1),
          down = d.includes(-1);
        const { ab, hi } = ctxOf(o0);
        assert.ok(answer.includes(up && down ? '言い切れない' : up ? `${ab[0]}のほうが、${hi}傾向がある` : down ? `${ab[1]}のほうが、${hi}傾向がある` : 'ちがいは見られない'), answer);
        return true;
      }
      const a = A[3] - A[1],
        b = B[3] - B[1];
      eq([a, b]);
      if (a !== b) assert.ok(answer.includes(`${ctxOf(o0).ab[a > b ? 0 : 1]}のほうが散らばりが大きい`), answer);
      return true;
    }
    case 'which': {
      /* 40個のデータを実際に作り、いちばん少なくなるときでも、その割合になるかを数える */
      const need = { half: 0.5, most: 0.75, some: 0.25 }[v.o[2]]!,
        q = one(v, 3),
        nm = ['A', 'B', 'C'].map((x) => ctxOf(o0).ab[0].replace('A', x));
      [0, 1, 2].forEach((i) => assert.equal(answer.split('（')[0].includes(nm[i]), counts(40, list(v, i), q, o1)[0] >= 40 * need, answer));
      return true;
    }
    case 'least':
      return eq([counts(one(v, 0), five5(v, 1), one(v, 6), o1)[0]]);
    case 'judge': {
      const [lo, hi] = counts(one(v, 0), five5(v, 1), one(v, 6), o1),
        m = one(v, 7);
      assert.equal(verdict(answer), lo >= m ? 'y' : hi < m ? 'n' : 'u', `${lo}〜${hi}：${answer}`);
      return true;
    }
    case 'claim': {
      const n = one(v, 0),
        f = five5(v, 1),
        q = one(v, 6);
      if (o1 === 'mean') {
        const [a, z] = [false, true].map((up) => sum(made(n, f, up)) / n);
        assert.equal(verdict(answer), q < a || q > z ? 'n' : 'u', answer);
      } else if (o1 === 'exist') {
        const has = VARY.map((x) => made(n, f, ...x).includes(q));
        assert.equal(verdict(answer), has.every(Boolean) ? 'y' : 'u', answer);
      } else {
        const real = { med: f[2], range: f[4] - f[0], iqr: f[3] - f[1] }[o1]!;
        assert.equal(verdict(answer), q === real ? 'y' : 'n', answer);
        assert.deepEqual(got, [real]);
      }
      return true;
    }
    case 'concl': {
      const [A, B] = [list(v, 0), list(v, 1)];
      const say = {
        tend: [1, 2, 3].every((k) => B[k] >= A[k]) && [1, 2, 3].some((k) => B[k] > A[k]),
        all: B[0] > A[4],
        mean: sum(made(4000, B, false)) > sum(made(4000, A, true)),
        max: B[4] > A[4],
        spread: B[3] - B[1] > A[3] - A[1],
        cause: false,
      }[o1]!;
      assert.equal(/図から言える/.test(answer), say, answer);
      return true;
    }
    case 'word':
      assert.equal(verdict(answer), o1 === 'whisk' || o1 === 'line' ? 'n' : 'y', answer);
      return true;
    case 'months': {
      const fs = [0, 1, 2].map((i) => list(v, i)),
        val = { med: (f: number[]) => f[2], iqr: (f: number[]) => f[3] - f[1], range: (f: number[]) => f[4] - f[0] }[o1];
      if (!val) {
        /* 変わり方：中央値3つと、四分位範囲3つ */
        const q = fs.map((f) => f[3] - f[1]);
        return eq([...fs.map((f) => f[2]), ...(q.every((x) => x === q[0]) ? [q[0]] : q)]);
      }
      const w = fs.map(val),
        m = Math.max(...w);
      if (w.every((x) => x === m)) return false;
      w.forEach((x, i) => assert.equal(answer.split('（')[0].includes(`${i + 4}月`), x === m, answer));
      return true;
    }
    case 'his': {
      if (o1 !== 'cls') return false;
      const F = list(v, 0),
        [a, h] = [one(v, 1), one(v, 2)];
      /* 1つずつの値を、階級の番号におきかえて、四分位数を求める */
      const q = five(F.flatMap((f, i) => Array(f).fill(i) as number[]));
      if ([1, 2, 3].some((k) => !Number.isInteger(q[k]))) return false;
      return eq([1, 2, 3].flatMap((k) => [a + h * q[k], a + h * (q[k] + 1)]));
    }
    case 'back': {
      const s = nodesStr(v.f[0]).split(',');
      if (!/^\$x\s*=/.test(answer.replace(/#c\{x\}/, 'x')) && mathIn(answer).length !== 1) return false;
      const val = num(mathIn(answer)[0].replace(/^.*=/, ''));
      assert.equal(five(s.map((t) => (t === 'x' ? val : num(t))))[Number(o1.slice(1))], one(v, 1), answer);
      return true;
    }
    case 'gap': {
      const s = nodesStr(v.f[0]).split(','),
        w = Object.fromEntries(mathIn(answer.replace(/#c\{(.)\}/g, '$1')).flatMap((m) => (/^[xyz]\s*=/.test(m) ? [[m[0], num(m.replace(/^.*=/, ''))]] : [])));
      const free = s.filter((t) => /[xyz]/.test(t) && !(t in w));
      /* 範囲で答えるものは、左どなりの値を入れてみる */
      const full: number[] = [];
      s.forEach((t) => full.push(/[xyz]/.test(t) ? (w[t] ?? full[full.length - 1]) : num(t)));
      assert.deepEqual(five(full), list(v, 1), answer);
      assert.deepEqual(full, asc(full), answer);
      assert.ok(free.length < 3);
      return true;
    }
    case 'add':
    case 'fix': {
      const a = list(v, 0);
      if (v.k === 'add') a.push(one(v, 1));
      else a[a.indexOf(one(v, 1))] = one(v, 2);
      const f = five(a);
      return eq([...f, f[3] - f[1]]);
    }
  }
  return false;
}

test('boxplot：どのレベルの答えも、別の計算と合う', () => {
  let n = 0;
  for (const lv of [1, 2, 3, 4])
    for (const { v, sol, code } of problems(theme, lv, 200))
      try {
        if (verify(v, sol.answer)) n++;
      } catch (e) {
        throw new Error(`?q=${code}：${(e as Error).message}`);
      }
  assert.ok(n > 690, `くらべられたのは ${n}問だけ`);
});

test('boxplot：入力の例の答えも、別の計算と合う', () => {
  for (const k of theme.kinds) for (const v of k.ex) verify(v, theme.solve(theme.read(v)).answer);
});

test('boxplot：「○人以上いる」「少なくとも何人」は、同じ箱ひげ図になるデータを全部作って確かめる', () => {
  let asked = 0;
  for (const n of [10, 11, 12, 13]) {
    const f = [1, 3, 5, 6, 8],
      all = [...sameBox(n, f)];
    assert.ok(all.length > 3);
    for (const dir of ['ge', 'le'])
      for (const q of [2, 3, 4, 5, 6, 7]) {
        const cnt = all.map((s) => s.filter((x) => (dir === 'ge' ? x >= q : x <= q)).length),
          lo = Math.min(...cnt),
          hi = Math.max(...cnt);
        const args = [n, ...f, q];
        /* 小数もふくめて考えるので、整数だけの総当たりは、限りの内がわにある。四分位数と同じ値なら、ぴったり合う */
        try {
          const a = nums(solveOf(theme, 'least', args, ['none', dir]).answer)[0];
          assert.ok(a <= lo, `n=${n} ${dir} ${q}：少なくとも ${a}、総当たりでは ${lo}`);
          if ([3, 5, 6].includes(q)) assert.equal(a, lo, `n=${n} ${dir} ${q}`);
        } catch (e) {
          if (!/組み合わせ/.test((e as Error).message)) throw e;
        }
        for (let m = 1; m <= n; m++) {
          let got: string;
          try {
            got = verdict(solveOf(theme, 'judge', [...args, m], ['none', dir]).answer);
          } catch (e) {
            if (!/組み合わせ/.test((e as Error).message)) throw e;
            continue;
          }
          asked++;
          if (got === 'y') assert.ok(lo >= m, `n=${n} ${dir} ${q} ${m}以上：正しいはずが、${lo} のこともある`);
          else if (got === 'n') assert.ok(hi < m, `n=${n} ${dir} ${q} ${m}以上：正しくないはずが、${hi} のこともある`);
          else if ([3, 5, 6].includes(q)) assert.ok(lo < m && hi >= m, `n=${n} ${dir} ${q} ${m}以上：わからないはずが、${lo}〜${hi}`);
        }
      }
  }
  assert.ok(asked > 300);
});

test('boxplot：「かならずいる」「平均値は」も、総当たりと合う', () => {
  for (const n of [10, 11, 12, 13]) {
    const f = [1, 3, 5, 6, 8],
      all = [...sameBox(n, f)],
      ms = all.map((s) => sum(s) / n);
    for (const q of [1, 3, 5, 6, 8, 9]) {
      const has = all.map((s) => s.includes(q)),
        got = verdict(solveOf(theme, 'claim', [n, ...f, q], ['none', 'exist']).answer);
      assert.equal(got, has.every(Boolean) ? 'y' : has.some(Boolean) ? 'u' : 'n', `n=${n} の ${q}`);
    }
    for (const q of [1, 2, 3, 4, 5, 6, 7, 8]) {
      const got = verdict(solveOf(theme, 'claim', [n, ...f, q], ['none', 'mean']).answer);
      assert.notEqual(got, 'y');
      assert.equal(got === 'n', q < Math.min(...ms) - 1e-9 || q > Math.max(...ms) + 1e-9, `n=${n} の平均値 ${q}（${Math.min(...ms)}〜${Math.max(...ms)}）`);
    }
  }
});

test('boxplot：わざと選んだ特別な場合', () => {
  const ans = (k: string, f: (string | number)[], o: string[] = []): string => solveOf(theme, k, f, o).answer;
  /* 四分位数の2つの値が同じとき、小数のデータ、負の数 */
  assert.deepEqual(nums(ans('raw', ['3,3,3,5,5,5,7,7,7,9'], ['none', 'q'])), [3, 5, 7]);
  assert.deepEqual(nums(ans('raw', ['-4,2.5,0,-1,3'], ['none', 'q'])), [-2.5, 0, 2.75]);
  /* 残りの2つが、範囲でしか決まらないとき */
  assert.match(ans('gap', ['x,6,9,11,14,18,y', '2,6,11,18,25'], ['none']), /2.*25/);
  assert.match(ans('gap', ['3,6,x,y,14,18,20', '3,6,11,18,20'], ['none']), /11/);
  /* 結論：重なりが無ければ「どれも」と言える。平均値も言える */
  assert.match(ans('concl', ['1,2,3,4,5', '6,7,8,9,10'], ['none', 'all']), /図から言える/);
  assert.match(ans('concl', ['1,2,3,4,5', '6,7,8,9,10'], ['none', 'mean']), /図から言える/);
  assert.match(ans('concl', ['1,2,3,4,5', '2,3,4,5,6'], ['none', 'mean']), /図からは言えない/);
  assert.match(ans('concl', ['1,2,3,4,5', '2,3,4,5,6'], ['none', 'cause']), /図からは言えない/);
});

test('boxplot：「半分以上」と言えるもの', () => {
  const ans = (f: string[], o: string[]): string => solveOf(theme, 'which', f, o).answer;
  const three = ['8,14,20,26,38', '12,21,27,30,36', '5,11,17,31,44'];
  assert.match(ans([...three, '20'], ['pt', 'ge', 'half']), /A組・B組/);
  assert.match(ans([...three, '20'], ['pt', 'le', 'half']), /A組・C組/);
  assert.match(ans([...three, '21'], ['pt', 'ge', 'most']), /B組/);
  assert.match(ans([...three, '22'], ['pt', 'ge', 'most']), /どれも言えない/);
  assert.match(ans([...three, '26'], ['pt', 'ge', 'some']), /A組・B組・C組/);
});

test('boxplot：「どちらが大きい傾向？」と出題するときは、かならず答えがある', () => {
  for (const { sol, code } of problems(theme, 3, 300, 'tend')) assert.ok(!/言い切れない/.test(sol.answer), code);
});

test('boxplot：ヒストグラムに合う箱ひげ図は、1つだけ', () => {
  for (const { v, sol, code } of problems(theme, 3, 300, 'his')) {
    const p = theme.read(v);
    if (p.k === 'match') {
      const got = [...sol.answer.matchAll(/([アイウ]) は ([①②③])/g)];
      assert.equal(new Set(got.map((m) => m[2])).size, 3, code);
      for (const [i, m] of got.entries()) {
        const f: number[] = p.boxes[p.order['①②③'.indexOf(m[2])]].map((c) => c.n / c.d),
          F = list(v, i),
          [a, h] = [one(v, 3), one(v, 4)],
          q = five(F.flatMap((c, j) => Array(c).fill(j) as number[]));
        for (const k of [1, 2, 3]) assert.ok(f[k] >= a + h * q[k] - 1e-9 && f[k] < a + h * (q[k] + 1) + 1e-9, `${code}：${m[0]}`);
      }
    }
    if (p.k === 'his' && p.to === 'box') {
      const F = list(v, 0),
        [a, h] = [one(v, 1), one(v, 2)],
        q = five(F.flatMap((c, j) => Array(c).fill(j) as number[]));
      const fit = p.cand.filter((c) => [1, 2, 3].every((k) => c.f[k].n / c.f[k].d >= a + h * q[k] - 1e-9 && c.f[k].n / c.f[k].d <= a + h * (q[k] + 1) + 1e-9));
      assert.equal(fit.length, 1, code);
      assert.ok(sol.answer.includes(fit[0].name), code);
    }
  }
});

test('boxplot：解けない入力は、画面に出せる文で断る', () => {
  throwsUser(theme, 'raw', ['1,2,3'], ['pt', 'q']);
  throwsUser(theme, 'raw', ['5,5,5,5,5'], ['pt', 'q'], 'ぜんぶ同じ');
  throwsUser(theme, 'raw', ['1,2,,4,5,6'], ['pt', 'q']);
  throwsUser(theme, 'raw', [''], ['pt', 'q']);
  throwsUser(theme, 'pos', ['4']);
  throwsUser(theme, 'pos', ['7.5']);
  throwsUser(theme, 'five', ['4', '9', '7', '20', '30'], ['pt', 'box']);
  throwsUser(theme, 'read', ['1', '2.37', '4', '5', '900'], ['pt', 'yoko', 'five']);
  throwsUser(theme, 'rate', ['5', '1', '2', '3', '4', '5'], ['pt', 'le1']);
  throwsUser(theme, 'judge', ['30', '1', '2', '3', '4', '5', '9', '8'], ['pt', 'ge'], '基準の値');
  throwsUser(theme, 'cmp', ['1,2,3,4', '1,2,3,4,5'], ['pt', 'high']);
  throwsUser(theme, 'which', ['1,2,3,4,5', '2,3,4,5,6', '1,3,5,7,9', '20'], ['pt', 'ge', 'half'], '外にあります');
  throwsUser(theme, 'his', ['1,2', '0', '5'], ['graph', 'cls']);
  throwsUser(theme, 'his', ['3,5,4', '0', '0'], ['graph', 'cls']);
  throwsUser(theme, 'match', ['3,5,4', '3,5,4', '1,2,9', '0', '5'], []);
  throwsUser(theme, 'fix', ['3,5,4,8,9', '7', '6'], ['pt'], 'ありません');
  throwsUser(theme, 'back', ['3,5,4,8,9,7', '6'], ['pt', 'q2'], 'x を入れて');
  throwsUser(theme, 'back', ['3,5,x,8,9,7', '99'], ['pt', 'q2']);
  throwsUser(theme, 'gap', ['3,x,8,9,12,y,17,20', '3,6,99,16,20'], ['pt']);
  throwsUser(theme, 'gap', ['9,x,3,4,5,y', '3,6,7,16,20'], ['pt']);
});
