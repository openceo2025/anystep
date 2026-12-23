/* 正の数・負の数：どの型の答えも、解き方とは別の方法（ふつうの数の計算、しらみつぶし、BigInt、時計を1時間ずつ動かす、など）で確かめる。 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { makeTools, seeded } from '../../src/kit/rng.ts';
import { lintVals } from '../../src/kit/lint.ts';
import { nodesStr, type Vals, vals } from '../../src/kit/vals.ts';
import { canBe, doMove, LINES, nextMove } from '../../src/steps/number/s-letter.ts';
import { theme } from '../../src/steps/number/theme.ts';
import { Q } from '../../src/core/rational.ts';
import { checkTheme, mathIn, N, problems, solveOf, throwsUser } from '../theme-kit.ts';

checkTheme(theme);

/** 1つの数（単位・＋・分数つき）を、ふつうの数にする */
function num(s: string): number {
  const t = s.replace(/"[^"]*"|'[^']*'|[ぁ-んァ-ヶ一-龠ー℃]/g, '').replace(/−/g, '-');
  const m = /^([+-]?)(?:\[(\d+(?:\.\d+)?)\/(\d+)\]|(\d+(?:\.\d+)?))$/.exec(t);
  assert.ok(m, `数として読めない：${s}`);
  const v = m[2] ? Number(m[2]) / Number(m[3]) : Number(m[4]);
  return m[1] === '-' ? -v : v;
}
const near = (a: number, b: number, m: string): void => assert.ok(Math.abs(a - b) < 1e-9, `${m}：${b} のはずが ${a}`);
const same = (a: number[], b: number[], m: string): void => {
  assert.equal(a.length, b.length, `${m}：${b.join(' ')} のはずが ${a.join(' ')}`);
  a.forEach((x, i) => near(x, b[i], m));
};
/** 区切りの記号は、入力の画面では , になっている */
const list = (s: string): number[] => s.split(/[,、]/).map(num);
const ints = (ok: (v: number) => boolean): number[] => Array.from({ length: 241 }, (_, i) => i - 120).filter(ok);
const count = (ans: string): number => num(/（\$(\d+)\$ 個）/.exec(ans)![1]);
const strip = (ans: string): number[] => mathIn(ans.replace(/（\$\d+\$ 個）/, '')).map(num);
/** 時計を1時間ずつ動かして、日付と時刻を出す */
function clock(h: number, d: number): string {
  let day = 0,
    t = h;
  for (let i = 0; i < Math.abs(d); i++) {
    t += Math.sign(d);
    if (t === 24) [t, day] = [0, day + 1];
    if (t === -1) [t, day] = [23, day - 1];
  }
  return `${day < 0 ? '前の日の' : day > 0 ? '次の日の' : ''}${t}時`;
}
const F: Record<string, (a: number, b: number) => number> = {
  ab: (a, b) => a * b, adb: (a, b) => a / b, apb: (a, b) => a + b, amb: (a, b) => a - b, bma: (a, b) => b - a,
  ab2: (a, b) => a * b * b, a2b: (a, b) => a * a * b, ma: (a) => -a, mab: (a, b) => -(a * b), mb2: (_a, b) => -(b * b),
};
const SZ = [1, 2, 3, 5, 8];
/** 符号と絶対値の条件に合う数をぜんぶ入れて、出てきた符号を集める */
function signs(k: string, a: number, b: number, big: string): Set<number> {
  const out = new Set<number>();
  for (const x of SZ) for (const y of SZ) if (big === 'n' ? true : big === 'a' ? x > y : y > x) out.add(Math.sign(F[k](a * x, b * y)));
  return out;
}

function check(v: Vals, ans: string, code: string): void {
  const f = v.f.map(nodesStr),
    o = v.o,
    m = mathIn(ans);
  const n = (i: number): number => num(f[i] || '0');
  switch (v.k) {
    case 'sign':
      assert.match(m[0], o[1] === 'up' ? /^\+/ : /^-/, code);
      return near(num(m[0]), n(0) * (o[1] === 'up' ? 1 : -1), code);
    case 'opp':
      /* o[1] を ＋ と決めたとき、o[2] のほうの量を表す */
      return near(num(m[0]), o[1] === o[2] ? n(0) : -n(0), code);
    case 'flip':
      return near(num(m[0]), -n(0), code);
    case 'line':
      return same(m.map(num), list(f[0]).sort((a, b) => a - b), code);
    case 'read': {
      let t = n(1);
      for (let i = 0; i < n(2); i++) t += (o[0] === 'r' ? 1 : -1) * n(0);
      return near(num(m[0]), t, code);
    }
    case 'move':
      return near(num(m[0]), o[0] === 'up' ? n(0) + n(1) : n(0) - n(1), code);
    case 'abs': {
      const xs = list(f[0]);
      const got = m.map(num);
      return xs.length === 1 ? same(got, [Math.abs(xs[0])], code) : same(got, xs.flatMap((x) => [x, Math.abs(x)]), code);
    }
    case 'absn':
      return same(m.map(num).sort((a, b) => a - b), [...new Set([-n(0), n(0)])].sort((a, b) => a - b), code);
    case 'absr': {
      const w = ints((x) => (o[0] === 'le' ? Math.abs(x) <= n(0) : Math.abs(x) < n(0)));
      same(strip(ans), w, code);
      return assert.equal(count(ans), w.length, code);
    }
    case 'absb':
    case 'betw': {
      const g = (x: number): number => (v.k === 'absb' ? Math.abs(x) : x);
      const w = ints((x) => (o[0] === 'ge' ? g(x) >= n(0) : g(x) > n(0)) && (o[1] === 'le' ? g(x) <= n(1) : g(x) < n(1)));
      if (!w.length) return assert.match(ans, /ない/, code);
      same(strip(ans), w, code);
      return assert.equal(count(ans), w.length, code);
    }
    case 'comp': {
      const xs = list(f[0]);
      if (o[0] === 'ab') {
        const got = m.flatMap((s) => s.split(/[=<、]/)).map(num);
        got.reduce((p, c) => (assert.ok(Math.abs(p) <= Math.abs(c), code), c));
        return same([...got].sort((a, b) => a - b), xs.sort((a, b) => a - b), code);
      }
      assert.ok(o[0] === 'sm' ? !m[0].includes('>') : !m[0].includes('<'), `${code}：不等号の向き`);
      return same(m[0].split(/[=<>]/).map(num), xs.sort((a, b) => (o[0] === 'sm' ? a - b : b - a)), code);
    }
    case 'dist': {
      const [a, b] = [n(0), n(1)];
      if (o[0] === 'dist') return near(num(m[0]), a > b ? a - b : b - a, code);
      const x = num(m[0]);
      return near(Math.abs(x - a), Math.abs(b - x), code);
    }
    case 'base': {
      const xs = list(f[1]);
      return near(num(m[0]), xs.reduce((a, b) => a + b) / xs.length, code);
    }
    case 'away':
      return same(m.map(num).sort((a, b) => a - b), [n(0) - n(1), n(0) + n(1)].sort((a, b) => a - b), code);
    case 'orig': {
      /* 基準を1つずつ動かして、ちがいが合うところをさがすかわりに、足して確かめる */
      near(num(m[0]) + n(0), n(1), code);
      if (f[2]) near(num(m[1]) - num(m[0]), n(2), code);
      return;
    }
    case 'basd': {
      const xs = list(f[1]).map((d) => n(0) + d);
      const mean = xs.reduce((a, b) => a + b) / xs.length;
      if (o[1] === 'mean') return near(num(m[0]), mean, code);
      if (o[1] === 'range') return near(num(m[0]), Math.max(...xs) - Math.min(...xs), code);
      /* 目標は1日分。何日分かの合計でくらべる */
      const d = xs.reduce((a, b) => a + b) - n(0) * xs.length;
      assert.equal(/^届いた|^ちょうど/.test(ans), d >= 0, `${code}：${ans}`);
      if (d) near(num(m[0]), Math.abs(d), code);
      return;
    }
    case 'day': {
      const ds = list(f[1]);
      const h = [0];
      ds.forEach((d) => h.push(h[h.length - 1] + d));
      const shift = o[0] === 'first' ? n(0) : n(0) - h[h.length - 1];
      const xs = h.map((x) => x + shift);
      if (o[2] === 'end') return near(num(m[0]), o[0] === 'first' ? xs[xs.length - 1] : xs[0], code);
      const best = o[2] === 'max' ? Math.max(...xs) : Math.min(...xs);
      near(num(m[0]), best, code);
      const days = [...ans.matchAll(/(\d+)日目/g)].map((x) => Number(x[1]));
      return assert.deepEqual(days, xs.flatMap((x, i) => (Math.abs(x - best) < 1e-9 ? [i + 1] : [])), code);
    }
    case 'hike': {
      const h = [0];
      list(f[0]).forEach((d) => h.push(h[h.length - 1] + d));
      if (o[0] === 'last') {
        const e = h[h.length - 1];
        if (e === 0) return assert.match(ans, /同じ/, code);
        assert.match(ans, e > 0 ? /高い/ : /低い/, code);
        return near(num(m[0]), Math.abs(e), code);
      }
      const top = Math.max(...h);
      h.forEach((x, i) => assert.equal(m.includes('ABCDEFGHIJ'[i]) && !(i === 0 && x !== top), x === top || (i === 0 && x === top), `${code}：${ans}`));
      return;
    }
    case 'gap': {
      const d = n(0) - n(1);
      if (!d) return assert.match(ans, /同じ/, code);
      assert.match(ans, d > 0 ? /高い/ : /低い/, code);
      return near(num(m[0]), Math.abs(d), code);
    }
    case 'tz': {
      if (f[0].includes('.')) return;
      const w = clock(n(1), o[0] === 'tokyo' ? n(0) : -n(0));
      return assert.equal(m[0].replace(/"/g, ''), f[2] && f[2] !== '0' ? `${w}${Number(f[2])}分` : w, code);
    }
    case 'tz2': {
      if (f[0].includes('.') || f[1].includes('.')) return;
      const w = clock(n(2), n(1) - n(0));
      return assert.equal(m[0].replace(/"/g, ''), f[3] && f[3] !== '0' ? `${w}${Number(f[3])}分` : w, code);
    }
    case 'dice':
      return near(num(m[0]), list(f[0]).reduce((p, x) => p + ((x % 2 === 0) === (o[0] === 'even') ? x : -x), 0), code);
    case 'janken': {
      let p = 0;
      for (let i = 0; i < n(2); i++) p += n(0);
      for (let i = 0; i < n(3); i++) p -= n(1);
      return near(num(m[0]), p, code);
    }
    case 'cls': {
      const xs = list(f[0]);
      const want = [xs.filter((x) => x > 0 && Number.isInteger(x)), xs.filter((x) => Number.isInteger(x)), xs.filter((x) => x < 0)];
      return ans.split('\n').forEach((l, i) => same(mathIn(l).map(num), want[i], `${code}：${l}`));
    }
    case 'set': {
      /* −6 から 6 までの数を、ぜんぶ入れてみる（数全体のときは、0 でわる場合だけが計算できない） */
      const P = o[0] === 'nat' ? [1, 2, 3, 4, 5, 6] : [-6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6];
      const op: Record<string, (a: number, b: number) => number> = { add: (a, b) => a + b, sub: (a, b) => a - b, mul: (a, b) => a * b, div: (a, b) => a / b };
      const ok = P.every((a) => P.every((b) => (o[1] === 'div' && b === 0) || o[0] === 'num' || (Number.isInteger(op[o[1]](a, b)) && (o[0] === 'int' || op[o[1]](a, b) > 0))));
      return assert.equal(!ans.includes('かぎらない'), ok, `${code}：${ans}`);
    }
    case 'lsign': {
      const s = signs(o[3], o[0] === 'p' ? 1 : -1, o[1] === 'p' ? 1 : -1, o[2]);
      const w = s.size > 1 ? /決まらない/ : s.has(1) ? /は正の数$/ : /は負の数$/;
      return assert.match(ans, w, code);
    }
    case 'lpick': {
      const w = o[2] === 'p' ? 1 : -1;
      const hit = ['ab', 'adb', 'apb', 'amb'].filter((k) => { const s = signs(k, o[0] === 'p' ? 1 : -1, o[1] === 'p' ? 1 : -1, 'n'); return s.size === 1 && s.has(w); });
      const nm: Record<string, string> = { ab: 'ab', adb: 'a÷b', apb: 'a+b', amb: 'a-b' };
      return assert.deepEqual(hit.length ? m : [], hit.map((k) => nm[k]), `${code}：${ans}`);
    }
    case 'lback': {
      const ok = new Set<string>();
      for (const a of ints((x) => Math.abs(x) < 9))
        for (const b of ints((x) => Math.abs(x) < 9)) {
          const c = { agb: a > b, alb: a < b, sp: a + b > 0, sm: a + b < 0 }[o[1]];
          if (c && Math.sign(a * b) === (o[0] === 'p' ? 1 : -1)) ok.add(`$a$ は${a > 0 ? '正' : '負'}、$b$ は${b > 0 ? '正' : '負'}`);
        }
      return assert.equal(ans, ok.size === 1 ? [...ok][0] : 'これだけでは決まらない', code);
    }
    case 'magic': {
      const g = m.map(num);
      f.forEach((s, i) => s && near(g[i], num(s), code));
      const S = LINES.map((L) => L.reduce((s, i) => s + g[i], 0));
      return S.forEach((s) => near(s, S[0], code));
    }
    case 'cyc':
      return assert.equal(BigInt(m[0]), BigInt(n(0)) ** BigInt(n(1)) % 10n, code);
    default:
      assert.fail(`検算していない型：${v.k}`);
  }
}

test('number：どのレベルの答えも、別の計算と合う', () => {
  for (const lv of [1, 2, 3, 4]) for (const { v, sol, code } of problems(theme, lv, Math.max(N, 200))) check(v, sol.answer, `?q=${code}`);
});

test('number：入力の画面の例と、選択のぜんぶの組み合わせも、別の計算と合う', () => {
  for (const kind of theme.kinds) {
    for (const v of kind.ex) check(v, theme.solve(theme.read(v)).answer, `例 ${kind.k}`);
    if (kind.f.length) continue;
    /* 欄の無い型は、選べるものをぜんぶためす */
    let all: string[][] = [[]];
    for (const g of kind.o ?? []) all = all.flatMap((a) => g.items.map((i) => [...a, i.v]));
    for (const o of all) {
      check(vals(kind.k, [], o), solveOf(theme, kind.k, [], o).answer, `${kind.k} ${o.join('.')}`);
      assert.deepEqual(lintVals(theme, vals(kind.k, [], o)).problems, [], `${kind.k} ${o.join('.')}`);
    }
  }
});

test('number：手で打ちそうな、いろいろな数', () => {
  const T: [string, (string | number)[], string[]?][] = [
    ['sign', ['0.1'], ['num', 'dn']],
    ['line', ['0,-0.5,[1/3],-3']],
    ['read', ['[1/3]', 0, 5], ['l']],
    ['move', [-3, 3], ['up']],
    ['abs', ['-1000']],
    ['abs', ['[1/2],-0.25,0,-7']],
    ['absn', [0]],
    ['absr', [1], ['lt']],
    ['absr', ['0.5'], ['le']],
    ['betw', ['0.2', '0.8'], ['gt', 'lt']],
    ['betw', ['-[7/2]', '-1'], ['gt', 'le']],
    ['comp', ['-1,-1.5,-[4/3]'], ['sm']],
    ['comp', ['-0.01,-0.1,0,0.01'], ['bg']],
    ['comp', ['-3,3,2'], ['ab']],
    ['dist', ['-1.5', '-[1/2]'], ['mid']],
    ['base', [100, '100,100,100'], ['no']],
    ['base', [70, '55,90'], ['ten']],
    ['basd', [0, '+1,-1'], ['no', 'goal']],
    ['day', [10, '+5,-5,+5'], ['first', 'nin', 'max']],
    ['hike', ['+10,-10'], ['last']],
    ['hike', ['-10,-5'], ['top']],
    ['gap', [-3, -12], ['temp']],
    ['tz', [-14, 0, ''], ['tokyo']],
    ['tz', [-14, 23, 30], ['city']],
    ['tz2', [-17, 1, 23, 45]],
    ['dice', ['1,1,1,1,1,1'], ['even']],
    ['janken', [3, 2, 0, 5]],
    ['cls', ['0,1,-1,[6/3],-2.5']],
    ['cyc', [10, 9]],
    ['cyc', [99, 99999]],
    ['cyc', [2, 4]],
    /* + をつけて打っても、符号が2つにならない */
    ['sign', ['+5'], ['num', 'up']],
    ['sign', ['+5'], ['num', 'dn']],
    ['opp', ['+12'], ['money', 'x', 'y']],
    ['flip', ['+300'], ['income']],
    ['move', ['+2', '+6'], ['dn']],
    ['read', ['+2', '+4', 3], ['l']],
    ['absn', ['+7']],
    ['absr', ['+3'], ['le']],
    ['betw', ['-2', '+3'], ['gt', 'lt']],
    ['dist', ['+4', '-6'], ['mid']],
    ['base', ['+70', '+68,+75,70'], ['ten']],
    ['gap', ['+8', '-5'], ['temp']],
    ['tz', ['+3', 22, ''], ['tokyo']],
    /* いちばん高い地点が2つ以上ある・A のまま */
    ['hike', ['+20,-10,+10'], ['top']],
    ['hike', ['0,0'], ['top']],
    ['hike', ['-10,+10'], ['top']],
    /* 絶対値が同じ数がまじる */
    ['comp', ['3,-3'], ['ab']],
    ['comp', ['2,-3,3,-2'], ['ab']],
  ];
  for (const [k, f, o] of T) {
    const v = vals(k, f, o ?? []);
    assert.deepEqual(lintVals(theme, v).problems, [], `${k} ${f.join(' ; ')}`);
    check(v, theme.solve(theme.read(v)).answer, `${k} ${f.join(' ; ')} ${(o ?? []).join('.')}`);
  }
});

test('number：魔方陣は、決まるものなら、どのますが空でもとける', () => {
  /* 答えが1通りに決まるかは、「まん中 c と、ずれ p・q」の3つの数についての連立方程式の階数で分かる */
  const R = [[1, 1, 0], [1, -1, -1], [1, 0, 1], [1, -1, 1], [1, 0, 0], [1, 1, -1], [1, 0, -1], [1, 1, 1], [1, -1, 0]];
  const rank = (rows: number[][]): number => {
    const m = rows.map((r) => [...r]);
    let r = 0;
    for (let c = 0; c < 3; c++) {
      const p = m.findIndex((x, i) => i >= r && Math.abs(x[c]) > 1e-9);
      if (p < 0) continue;
      [m[r], m[p]] = [m[p], m[r]];
      for (let i = r + 1; i < m.length; i++) {
        const k = m[i][c] / m[r][c];
        for (let j = c; j < 3; j++) m[i][j] -= k * m[r][j];
      }
      r++;
    }
    return r;
  };
  const cell = R.map(([c, p, q]) => c * 2 + p * 3 + q * 7);
  let n = 0;
  for (let b = 1; b < 511; b++) {
    const show = cell.map((_, i) => !!(b >> i & 1));
    if (show.filter(Boolean).length < 3 || rank(R.filter((_, i) => show[i])) < 3) continue;
    let g: ReturnType<typeof Q>[] | (ReturnType<typeof Q> | null)[] = cell.map((x, i) => (show[i] ? Q(x) : null)),
      S: ReturnType<typeof Q> | null = null;
    for (let i = 0; i < 20; i++) {
      const m = nextMove(g, S);
      if (!m) break;
      ({ g, S } = doMove(g, S, m));
    }
    assert.ok(S && g.every((x, i) => x && x.n === cell[i] && x.d === 1), `見えている所：${show.map((x) => (x ? '■' : '□')).join('')}`);
    n++;
  }
  assert.ok(n > 300);
});

test('number：魔方陣は、どうしても作れない数を、足りない数と見分けて断る', () => {
  /* 3つの数がたがいにしばられるのは、[向かい合う2つとまん中] と [すみと、向かいがわの2つの辺] の8組だけ。
     どちらも、はじめの数 × 2 = 残りの2つの和。それ以外の3つは、どんな数でも魔方陣が作れる */
  const TIED = [[4, 0, 8], [4, 1, 7], [4, 2, 6], [4, 3, 5], [0, 5, 7], [2, 3, 7], [6, 1, 5], [8, 1, 3]];
  let no = 0;
  for (let i = 0; i < 9; i++) for (let j = i + 1; j < 9; j++) for (let k = j + 1; k < 9; k++)
    for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) {
      const v = new Map([[i, x], [j, y], [k, z]]);
      const t = TIED.find((c) => c.every((m) => v.has(m)));
      const want = !t || 2 * v.get(t[0])! === v.get(t[1])! + v.get(t[2])!;
      assert.equal(canBe(Array.from({ length: 9 }, (_, m) => (v.has(m) ? Q(v.get(m)!) : null))), want, `${i} ${j} ${k}：${x} ${y} ${z}`);
      if (!want) no++;
    }
  assert.ok(no > 100);
});

test('number：問いの正解が2つにならない・答えが先に図に出ない', () => {
  /* 絶対値の順：同じきょりの数を入れかえただけのものは、まちがいではない */
  for (const f of ['3,-3', '-3,3', '2,-3,3,-2', '-1,1,-1.5']) {
    const sol = solveOf(theme, 'comp', [f], ['ab']);
    for (const g of sol.G) for (const q of g.quiz ?? []) for (const [a] of q.ng.map((x) => (Array.isArray(x) ? x : [x.a]))) {
      const xs = mathIn(a).map(num);
      if (q.q?.includes('小さい順') && xs.length === f.split(',').length && [...xs].sort().join() === list(f).sort().join()) assert.ok(xs.some((x, i) => i > 0 && Math.abs(xs[i - 1]) > Math.abs(x)), `${f}：${a}`);
    }
  }
  /* 積の形：はじめの図は、式のまま（ばらした形は、問いのあとで見せる） */
  assert.match(solveOf(theme, 'lsign', [], ['m', 'm', 'n', 'a2b']).S[0].fig!.alt, /^a²b/);
  /* まん中の数：半分に分ける手では、まだまん中の点を出さない */
  const mid = solveOf(theme, 'dist', [-7, 3], ['mid']).S;
  assert.ok(!mid[mid.length - 2].fig!.els.some((e) => e.id === 'm') && mid[mid.length - 1].fig!.els.some((e) => e.id === 'm'));
});

test('number：どのレベルにも、4つ以上の型がまざる', () => {
  for (const lv of [1, 2, 3, 4]) {
    const ks = new Set(Array.from({ length: 200 }, (_, i) => theme.make(lv, makeTools(seeded(`mix/${lv}/${i}`))).k));
    assert.ok(ks.size >= 4, `レベル${lv}：${[...ks].join(' ')}`);
  }
});

test('number：解けない入力は、画面に出せる文で断る', () => {
  throwsUser(theme, 'sign', [''], ['num', 'up']);
  throwsUser(theme, 'sign', ['0'], ['num', 'up']);
  throwsUser(theme, 'absn', ['-3']);
  throwsUser(theme, 'absr', ['-1'], ['le']);
  throwsUser(theme, 'betw', ['5', '2'], ['gt', 'lt']);
  throwsUser(theme, 'comp', ['3'], ['sm']);
  throwsUser(theme, 'base', ['50', ''], ['ten']);
  throwsUser(theme, 'tz', ['-14', '25', ''], ['tokyo']);
  throwsUser(theme, 'dice', ['7,1'], ['even']);
  throwsUser(theme, 'janken', ['2', '1', '1.5', '2']);
  throwsUser(theme, 'gap', ['-3', '-3'], ['temp'], '同じ値');
  throwsUser(theme, 'cyc', ['1', '5']);
  throwsUser(theme, 'cyc', ['3', '2.5']);
  throwsUser(theme, 'magic', ['1', '2', '', '', '', '', '', '', ''], [], '3つ以上');
  throwsUser(theme, 'magic', ['1', '2', '3', '4', '5', '6', '7', '8', '9'], [], 'ぜんぶ');
  throwsUser(theme, 'magic', ['1', '2', '3', '4', '9', '', '', '', ''], [], '同じにはなりません');
  throwsUser(theme, 'magic', ['1', '', '', '', '5', '', '', '', '9'], [], '決まりません');
  throwsUser(theme, 'magic', ['1', '', '', '', '', '2', '', '4', ''], [], '同じにはなりません');
});

/* でたらめな入力をためす道具（scripts/fuzz.ts）が見つけて、直したもの。また同じ所がこわれたら、ここで気づけるようにする */
test('number：でたらめな入力で見つけた不具合が、もどっていない', () => {
  const ok = (k: string, f: string[], o: string[] = []): void => assert.deepEqual(lintVals(theme, vals(k, f, o)).problems, [], `${k} ${f.join(' ; ')}`);
  ok('absb', ['1.5', '45'], ['gt', 'lt']); // 短い2つの矢印の文字が、かさなっていた
});
