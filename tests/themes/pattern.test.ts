/* 規則性：答えを、式を使わない方法（図の棒や石を1つずつ作って数える・数を順にならべる・カレンダーを作ってさがす）で確かめる。 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nodesStr, vals, type Vals } from '../../src/kit/vals.ts';
import { sameValue } from '../../src/kit/value.ts';
import { theme } from '../../src/steps/pattern/theme.ts';
import { itemsOf, type Geo } from '../../src/steps/pattern/figs.ts';
import { HOWS } from '../../src/steps/pattern/how.ts';
import { LIN, type LinGeo } from '../../src/steps/pattern/shapes.ts';
import { checkTheme, mathIn, problems, solveOf, throwsUser } from '../theme-kit.ts';

checkTheme(theme);

/* ---- 1つずつ数える ---- */

/** 正 k 角形を m 個ならべた棒を、はしの点の組として集める（同じ棒は1本） */
function polyRow(k: number, m: number): number {
  const s = new Set<string>();
  const key = (p: number[], q: number[]): string => [p, q].map((x) => x.map((v) => Math.round(v * 1000) + 0).join('/')).sort().join('|');
  const add = (ps: number[][]): void => ps.forEach((p, i) => s.add(key(p, ps[(i + 1) % ps.length])));
  const h = Math.sqrt(3) / 2;
  for (let i = 0; i < m; i++) {
    if (k === 4) add([[i, 0], [i + 1, 0], [i + 1, 1], [i, 1]]);
    else if (k === 3) add(i % 2 ? [[i / 2, h], [i / 2 + 1, h], [i / 2 + 0.5, 0]] : [[i / 2, 0], [i / 2 + 1, 0], [i / 2 + 0.5, h]]);
    else add([0, 1, 2, 3, 4, 5].map((j) => [2 * h * i + Math.cos(((30 + 60 * j) * Math.PI) / 180), Math.sin(((30 + 60 * j) * Math.PI) / 180)]));
  }
  return s.size;
}
function twoRows(m: number): number {
  const s = new Set<string>();
  for (let i = 0; i < m; i++) for (const j of [0, 1]) for (const e of [`h${i},${j}`, `h${i},${j + 1}`, `v${i},${j}`, `v${i + 1},${j}`]) s.add(e);
  return s.size;
}
/** ますの条件に合うものを数える */
const grid = (w: number, h: number, ok: (x: number, y: number) => boolean): number => {
  let c = 0;
  for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) if (ok(x, y)) c++;
  return c;
};
function brute(g: Geo, n: number): number {
  switch (g) {
    case 'sq': return polyRow(4, n);
    case 'tri': return polyRow(3, n);
    case 'hex': return polyRow(6, n);
    case 'two': return twoRows(n);
    case 'table': {
      /* 1台ずつ6人。となりとくっついた側の席は消す */
      let c = 0;
      for (let i = 0; i < n; i++) c += 4 + (i === 0 ? 1 : 0) + (i === n - 1 ? 1 : 0);
      return c;
    }
    case 'pin': {
      const s = new Set<string>();
      for (let i = 0; i < n; i++) for (const x of [i, i + 1]) for (const y of [0, 1]) s.add(`${x},${y}`);
      return s.size;
    }
    case 'gosq': return ringCount(4, n + 1);
    case 'gotri': return ringCount(3, n + 1);
    case 'cross': return grid(2 * n + 1, 2 * n + 1, (x, y) => x === n || y === n);
    case 'ell': return grid(n, n, (x, y) => x === 0 || y === 0);
    case 'tile': return grid(n + 2, n + 2, (x, y) => x === 0 || y === 0 || x === n + 1 || y === n + 1);
    case 'peri': {
      /* 階段のますを1つずつ見て、となりにますが無い側だけを数える */
      const has = (x: number, y: number): boolean => x >= 0 && x < n && y >= 0 && y <= x;
      let c = 0;
      for (let x = 0; x < n; x++) for (let y = 0; y <= x; y++) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!has(x + a, y + b)) c++;
      return c;
    }
    case 'full': return grid(n, n, () => true);
    case 'rect': return grid(n + 1, n, () => true);
    case 'stairs': return grid(n, n, (x, y) => y <= x);
  }
}
/** 正 k 角形の周りに、1辺 m 個ずつ。辺ごとに置いて、同じ場所は1個と数える */
function ringCount(k: number, m: number): number {
  const s = new Set<string>();
  for (let j = 0; j < k; j++) for (let i = 0; i < m; i++) s.add(i === m - 1 ? `${(j + 1) % k}:0` : `${j}:${i}`);
  return s.size;
}
/** 記法の式を計算する（n に数を入れて） */
function js(src: string, n = 0): number {
  let t = src.replace(/−/g, '-').replace(/#[a-g]\{([^{}]*)\}/g, '($1)').replace(/(\d+)段目|(\d+)番目/g, '$1');
  for (let i = 0; i < 4; i++) t = t.replace(/\[([^[\]/]+)\/([^[\]/]+)\]/g, '(($1)/($2))');
  t = t.replace(/\^\{([^{}]*)\}/g, '**($1)').replace(/\^(\w)/g, '**$1').replace(/×/g, '*').replace(/÷/g, '/');
  t = t.replace(/(\d|\)|n)(?=[n(])/g, '$1*');
  t = t.replace(/(^|[^\w)])-(\w+)\*\*/g, '$10-$2**');
  return Number(new Function('n', `return ${t}`)(n));
}
const F = (v: Vals, i: number): number => Number(nodesStr(v.f[i]));
const list = (v: Vals): number[] => nodesStr(v.f[0]).split(',').map(Number);
const near = (a: number, b: number): boolean => Math.abs(a - b) < 1e-6;
const NONE = /ない|かこめない/;

/** 1問の答えを確かめる */
function check(v: Vals, ans: string, code = ''): void {
  const m = mathIn(ans);
  const say = `?q=${code} ${v.k} ${v.f.map(nodesStr).join(' ')} ${v.o.join(' ')} → ${ans}`;
  const eq = (a: number, b: number): void => assert.ok(near(a, b), `${say}（${a} ≠ ${b}）`);
  switch (v.k) {
    case 'fig': {
      const g = v.o[0] as Geo;
      eq(Number(m.at(-1)), brute(g, F(v, 0)));
      for (const n of [1, 2, 3, 7]) eq(js(m[1], n), brute(g, n));
      break;
    }
    case 'rev': {
      const g = v.o[0] as Geo,
        T = F(v, 0);
      let hit = 0;
      for (let n = 1; n <= 60 && !hit; n++) if (brute(g, n) === T) hit = n;
      if (NONE.test(ans)) assert.equal(hit, 0, say);
      else eq(Number(m[0]), hit);
      break;
    }
    case 'ring': {
      const k = { tri: 3, sq: 4, pen: 5, hex: 6 }[v.o[0]]!;
      if (v.o[1] === 'side') {
        eq(Number(m.at(-1)), ringCount(k, F(v, 0)));
        eq(js(m[1], 9), ringCount(k, 9));
      } else {
        let hit = 0;
        for (let n = 2; n <= 100 && !hit; n++) if (ringCount(k, n) === F(v, 0)) hit = n;
        if (NONE.test(ans)) assert.equal(hit, 0, say);
        else eq(Number(m[0]), hit);
      }
      break;
    }
    case 'tape': {
      /* 1枚ずつ置いて、右のはしの場所を見る */
      const [L, s] = [F(v, 0), F(v, 1)];
      const end = (n: number): number => {
        let x = 0,
          e = 0;
        for (let i = 0; i < n; i++) {
          e = x + L;
          x = e - s;
        }
        return e;
      };
      if (v.o[0] === 'len') {
        eq(Number(m.at(-1)), end(F(v, 2)));
        eq(js(m[1], 6), end(6));
      } else if (NONE.test(ans)) for (let n = 1; n < 200; n++) assert.notEqual(end(n), F(v, 2), say);
      else eq(end(Number(m[0])), F(v, 2));
      break;
    }
    case 'yaku': {
      const n = Number(m[1]);
      eq(ringCount(4, n), Number(m[0]));
      /* 本当に n 個ずつならべて、4列めの個数を見る */
      eq(Number(m[0]) - 3 * n, F(v, 0));
      assert.ok(F(v, 0) < n, say);
      break;
    }
    case 'magic': {
      const x = js(m[0]);
      eq((x + F(v, 0)) * F(v, 1) - F(v, 2), F(v, 3));
      break;
    }
    case 'loop': {
      /* 1つずつならべて、数える */
      const one = list(v),
        n = F(v, 1);
      const all = Array.from({ length: n }, (_, i) => one[i % one.length]);
      eq(Number(m.at(-1)), v.o[0] === 'sum' ? all.reduce((a, b) => a + b, 0) : all[n - 1]);
      break;
    }
    case 'seq': {
      const xs = list(v);
      /* 差の表を下からのばして、つづきを作る（式は使わない） */
      const next = (n: number): number => {
        const rows: number[][] = [xs];
        while (rows.at(-1)!.some((d) => d !== 0)) rows.push(rows.at(-1)!.slice(1).map((d, i) => d - rows.at(-1)![i]));
        while (rows[0].length < n) for (let i = rows.length - 2; i >= 0; i--) rows[i].push(rows[i].at(-1)! + (rows[i + 1].at(-1) ?? 0));
        return rows[0][n - 1];
      };
      if (v.o[0] === 'at') {
        eq(js(m.at(-1)!), next(F(v, 1)));
        for (const n of [1, 2, 3, 4]) eq(js(m[1], n), xs[n - 1]);
      } else {
        let hit = 0;
        for (let n = 1; n <= 60 && !hit; n++) if (next(n) === F(v, 1)) hit = n;
        if (NONE.test(ans)) assert.equal(hit, 0, say);
        else eq(Number(m[0]), hit);
      }
      break;
    }
    case 'cal': {
      /* 週ごとの表を作って、かこめる場所をぜんぶ試す */
      const w = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'].indexOf(v.o[1]);
      const G: (number | undefined)[][] = Array.from({ length: 6 }, (_, r) => Array.from({ length: 7 }, (_, c) => ((d) => (d >= 1 && d <= 31 ? d : undefined))(r * 7 + c - w + 1)));
      const sh: Record<string, string[]> = { h3: ['###'], v3: ['#', '#', '#'], dr: ['#..', '.#.', '..#'], dl: ['..#', '.#.', '#..'], x5: ['.#.', '###', '.#.'], sq4: ['##', '##'], sq9: ['###', '###', '###'] };
      const s = sh[v.o[0]];
      const found: string[] = [];
      for (let r = 0; r + s.length <= 6; r++)
        for (let c = 0; c + s[0].length <= 7; c++) {
          const ds = s.flatMap((row, i) => [...row].flatMap((ch, j) => (ch === '#' ? [G[r + i][c + j]] : [])));
          if (ds.every((d) => d !== undefined) && ds.reduce((a, b) => a! + b!, 0) === F(v, 0)) found.push(ds.slice().sort((a, b) => a! - b!).join(','));
        }
      if (NONE.test(ans)) assert.deepEqual(found, [], say);
      else assert.deepEqual([m.slice(0, -1).map(Number).sort((a, b) => a - b).join(',')], found, say);
      break;
    }
    case 'tbl': {
      const [k, r, c] = [F(v, 0), F(v, 1), F(v, 2)];
      let x = 0;
      for (let i = 1; i <= r; i++) for (let j = 1; j <= k; j++) {
        x++;
        if (i === r && j === c) eq(Number(m.at(-1)), x);
      }
      eq(js(m[1], 3), 2 * k + c);
      break;
    }
    case 'tblr': {
      const [k, X] = [F(v, 0), F(v, 1)];
      let r = 1,
        c = 1;
      for (let x = 1; x < X; x++) if (++c > k) [r, c] = [r + 1, 1];
      assert.deepEqual([Number(m[0]), Number(m[1])], [r, c], say);
      break;
    }
    case 'pyr': {
      const row = (n: number): number[] => {
        let x = 1;
        for (let i = 1; i < n; i++) x += 2 * i - 1;
        return Array.from({ length: 2 * n - 1 }, (_, i) => x + i);
      };
      const val = (n: number): number => ({ r: row(n).at(-1)!, l: row(n)[0], cnt: row(n).length, mid: row(n)[n - 1] })[v.o[0]]!;
      eq(Number(m.at(-1)), val(F(v, 0)));
      for (const n of [1, 2, 5]) eq(js(m[1], n), val(n));
      break;
    }
    case 'how':
      assert.ok(m.length >= 2, say);
      break;
    default:
      assert.fail(say);
  }
}

test('pattern：どのレベルの答えも、1つずつ数えた答えと合う', () => {
  for (const lv of [1, 2, 3, 4]) for (const { v, sol, code } of problems(theme, lv, 200)) check(v, sol.answer, code);
});

test('pattern：図に描いた部品の数が、数えた個数と合う', () => {
  for (const g of ['sq', 'tri', 'hex', 'two', 'table', 'pin', 'gosq', 'gotri', 'cross', 'ell', 'tile', 'peri', 'full', 'rect', 'stairs'] as Geo[])
    for (let n = 1; n <= 6; n++) assert.equal(itemsOf(g, n).it.filter((x) => x.u >= 0).length, brute(g, n), `${g} の ${n}番目`);
});

test('pattern：まちがいの選択肢は、正解とも、ほかのまちがいとも等しくない', () => {
  const tail = (s: string): string => s.replace(/\$[^$]*\$/g, '□');
  for (const lv of [1, 2, 3, 4])
    for (const { sol, code } of problems(theme, lv, 200, 'quiz'))
      for (const q of sol.G.flatMap((g) => g.quiz ?? [])) {
        const all = [q.ok, ...q.ng.map((x) => x.a)].filter((a) => /^\$[^$]*\$[^$]*$/.test(a));
        all.forEach((a, i) => all.slice(i + 1).forEach((b) => assert.ok(tail(a) !== tail(b) || sameValue(a, b) !== '=', `?q=${code}「${q.q}」${a} と ${b}`)));
      }
});

test('pattern：入力した、いろいろな問題', () => {
  const T: [string, (string | number)[], string[]][] = [
    ['fig', [1], ['sq']], ['fig', [100], ['ell']], ['fig', [1], ['stairs']], ['fig', [2], ['tile']],
    ['fig', [1], ['peri']], ['fig', [50], ['peri']], ['rev', [100], ['peri']], ['rev', [102], ['peri']],
    ['rev', [4], ['sq']], ['rev', [1], ['full']], ['rev', [101], ['sq']], ['rev', [150], ['full']], ['rev', [90], ['rect']], ['rev', [100], ['stairs']], ['rev', [1], ['ell']], ['rev', [7], ['table']],
    ['ring', [2], ['tri', 'side']], ['ring', [3], ['tri', 'all']], ['ring', [50], ['sq', 'all']],
    ['tape', [10, 9, 5], ['len']], ['tape', [20, 3, 100], ['cm']], ['tape', [20, 3, 20], ['cm']], ['tape', [5, 1, 1], ['len']],
    ['seq', ['4,8,12,16', 25], ['at']], ['seq', ['10,7,4,1', 20], ['at']], ['seq', ['10,7,4,1', -20], ['find']], ['seq', ['10,7,4,1', 5], ['find']], ['seq', ['0.5,1,1.5,2', 9], ['at']], ['seq', ['-5,-3,-1,1', 10], ['at']],
    ['seq', ['1,4,9,16', 10], ['at']], ['seq', ['0,3,8,15', 10], ['at']], ['seq', ['2,6,12,20', 110], ['find']], ['seq', ['1,3,6,10', 60], ['find']], ['seq', ['5,12,21,32', 7], ['at']], ['seq', ['1,4,9,16', 1], ['find']], ['seq', ['7,11,15,19', 3], ['find']],
    ['cal', [63], ['h3', 'sun']], ['cal', [40], ['x5', 'wed']], ['cal', [50], ['h3', 'mon']], ['cal', [96], ['sq4', 'wed']], ['cal', [90], ['v3', 'sat']], ['cal', [75], ['x5', 'sun']],
    ['tbl', [10, 1, 10], []], ['tbl', [2, 50, 1], []], ['tblr', [7, 7], []], ['tblr', [7, 1], []], ['pyr', [2], ['l']], ['pyr', [2], ['mid']],
    ['magic', [3, 2, 6, 15], []], ['magic', [5, 4, 30, -2], []], ['yaku', [1], []], ['yaku', [100], []],
  ];
  for (const [k, f, o] of T) {
    const sol = solveOf(theme, k, f, o);
    check(vals(k, f, o), sol.answer, `${k}/${f.join('/')}`);
  }
});

test('pattern：かけていく列・くり返す列', () => {
  assert.deepEqual(mathIn(solveOf(theme, 'seq', ['3,6,12,24', 8], ['at']).answer), ['n', '3×2^{n-1}', '8', '384']);
  assert.deepEqual(mathIn(solveOf(theme, 'seq', ['2,4,8,16', 512], ['find']).answer), ['9']);
  assert.deepEqual(mathIn(solveOf(theme, 'seq', ['1,2,3,1,2,3', 50], ['at']).answer), ['50', '2']);
  assert.deepEqual(mathIn(solveOf(theme, 'seq', ['1,2,3,1,2,3', 51], ['at']).answer), ['51', '3']);
  assert.match(solveOf(theme, 'seq', ['1,2,3,1,2,3', 7], ['find']).answer, /出てこない/);
});

test('pattern：解けない入力は、画面に出せる文で断る', () => {
  throwsUser(theme, 'seq', ['1,2,4', '5'], ['at'], '4 つ以上');
  assert.deepEqual(mathIn(solveOf(theme, 'seq', ['1,4,7', 20], ['at']).answer), ['n', '3n-2', '20', '58']);
  assert.match(solveOf(theme, 'seq', ['4,9,16,25', 10], ['at']).check ?? '', /\(n\+1\)\^2/);
  assert.match(solveOf(theme, 'seq', ['2,6,12,20', 10], ['at']).check ?? '', /n\(n\+1\)/);
  assert.deepEqual(mathIn(solveOf(theme, 'loop', ['1,4,2,8,5,7', 50], ['sum']).answer), ['221']);
  assert.deepEqual(mathIn(solveOf(theme, 'loop', ['1,2,1,2', 7], ['at']).answer), ['7', '1']);
  throwsUser(theme, 'loop', ['3', '5'], ['at'], '2 つ以上');
  throwsUser(theme, 'loop', ['3,3', '5'], ['at'], '何番目でも');
  throwsUser(theme, 'loop', ['3,1,4', '2'], ['sum'], '3 以上');
  throwsUser(theme, 'seq', ['1,1,2,3,5,8', '10'], ['at'], '前の2つの数');
  throwsUser(theme, 'seq', ['1,5,2,9', '10'], ['at'], '見つけられません');
  throwsUser(theme, 'seq', ['5,5,5,5', '10'], ['at'], '同じ数');
  throwsUser(theme, 'rev', ['3'], ['sq'], '1番目でも 4本');
  throwsUser(theme, 'tape', ['5', '5', '3'], ['len'], '短く');
  throwsUser(theme, 'tape', ['20', '3', '15'], ['cm'], '20 以上');
  throwsUser(theme, 'ring', ['1'], ['sq', 'side']);
  throwsUser(theme, 'ring', ['3'], ['sq', 'all'], '4 個');
  throwsUser(theme, 'tbl', ['6', '3', '7'], [], '6 個しか');
  throwsUser(theme, 'fig', [''], ['sq']);
  throwsUser(theme, 'cal', ['4'], ['x5', 'sun'], '小さすぎ');
});

/* ---- 見直しで見つかった点。もどらないように確かめる ---- */

test('pattern：減る列の問いに「増える」が出ず、レベル1には減る列が出ない', () => {
  for (const lv of [1, 2, 3])
    for (const { v, sol, code } of problems(theme, lv, 200, 'down')) {
      if (v.k !== 'seq') continue;
      const xs = nodesStr(v.f[0]).split(',').map((x) => Number(x.replace('−', '-')));
      if (!(xs[1] < xs[0])) continue;
      assert.notEqual(lv, 1, `?q=${code} レベル1に減る列`);
      const q = sol.G.flatMap((g) => g.quiz ?? [])[0];
      for (const a of q.ng) assert.doesNotMatch(a.a, /増え/, `?q=${code}「${a.a}」`);
    }
});

test('pattern：逆に求める問題でも、n にする前に、番号を使った式を見せる', () => {
  for (const g of ['sq', 'tri', 'ell', 'peri'] as LinGeo[]) {
    const labels = solveOf(theme, 'rev', [LIN[g].a * 20 + LIN[g].b], [g]).S.map((s) => s.label);
    const i = labels.indexOf('番号を n にする');
    assert.ok(i > 0 && labels[i - 1] === '番号を使って表す', `${g}: ${labels.join(' / ')}`);
  }
});

test('pattern：答えが整数の数あてに、分数のまちがいは出さない', () => {
  let seen = 0;
  for (const { v, sol, code } of [3, 4].flatMap((lv) => [...problems(theme, lv, 200, 'magic')])) {
    if (v.k !== 'magic' || sol.answer.includes('/')) continue;
    for (const q of sol.G.flatMap((g) => g.quiz ?? []).filter((x) => x.q?.includes('思った数'))) {
      seen++;
      for (const a of q.ng) assert.ok(!a.a.includes('/'), `?q=${code}「${a.a}」`);
    }
  }
  assert.ok(seen > 0);
});

test('pattern：式の意味のたしかめは、別の数え方の式とくらべる', () => {
  for (const h of Object.keys(HOWS)) {
    const eqs = [...(solveOf(theme, 'how', [4], [h]).check ?? '').matchAll(/\$([^$]*)=\d+\$/g)].map((m) => m[1]);
    const f = eqs.filter((x) => x !== 'n');
    assert.equal(f.length, 2, h);
    assert.notEqual(f[0], f[1], h);
  }
});
