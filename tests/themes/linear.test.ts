/* 一次関数：答えを、エンジンとは別の計算（JavaScript の数）で確かめる。
 *   1 共通の約束（lint）
 *   2 どの型の答えも、別の計算と合う（出題された問題と、入力の画面の例）
 *   3 途中の行・説明・たしかめ・なぜ？・やってみる に出てくる「＝」と「≦」が、ぜんぶ正しい
 *   4 特別な場合　5 解けない入力　6 まとめの動かす図
 *   7 共通の部品 funcfig.ts の、先頭に書いた例 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Q, qadd, qmul } from '../../src/core/rational.ts';
import { paper, table } from '../../src/figure/chart.ts';
import { Board, FuncFig, HOP, HOP2, HOP_TALL, RangeFig, barsOn, evenStep, hop, hopsAll, isScaleNum, stairsOn } from '../../src/figure/funcfig.ts';
import { Plane } from '../../src/figure/graph.ts';
import { frameAt, sceneProblems, type El, type Scene } from '../../src/figure/scene.ts';
import { calc, calc0, partsOf, type Line } from '../../src/kit/line.ts';
import { makeTools, seeded } from '../../src/kit/rng.ts';
import { nodesStr, vals, type Vals } from '../../src/kit/vals.ts';
import { mx, plain, type M } from '../../src/math/m.ts';
import { theme } from '../../src/steps/linear/theme.ts';
import { checkTheme, mathIn, problems, throwsUser } from '../theme-kit.ts';

checkTheme(theme);

/* ---- 記法 → JavaScript の計算（エンジンの計算は使わない） ---- */

/** 式の部品を、JavaScript の式にする。ことばが入っていたら null */
function js(m: M): string | null {
  const all = (a: readonly M[]): string | null => {
    let s = '';
    for (const x of a) {
      const t = js(x);
      if (t === null) return null;
      s += t;
    }
    return s;
  };
  switch (m.k) {
    case 's': {
      const v = m.v.trim();
      if (/^[0-9.a-z()=<>+]*$/.test(v)) return v;
      return ({ '−': '-', '-': '-', '×': '*', '÷': '/', '≦': '≦', '≧': '≧' } as Record<string, string>)[v] ?? null;
    }
    case 'r':
      return all(m.a);
    case 'f': {
      const [n, d] = [js(m.n), js(m.d)];
      return n === null || d === null ? null : `((${n})/(${d}))`;
    }
    case '^': {
      const [b, e] = [js(m.b), js(m.e)];
      return b === null || e === null ? null : `((${b})**(${e}))`;
    }
    case '(': {
      const a = js(m.a);
      return a === null ? null : `(${a})`;
    }
    case 't': {
      const a = js(m.a);
      return a === null ? null : `${m.s < 0 ? '-' : '+'}${a}`;
    }
    case 'x':
      return js(m.a);
    default:
      return null;
  }
}
/** 省いてある × をおぎなって、関数にする */
type Fn = (x: number, a?: number, b?: number) => number;
const compile = (s: string): Fn => new Function('x', 'a', 'b', `return ${s.replace(/(\d|\)|[a-z])(?=[a-z(])/g, '$1*')}`) as Fn;
/** 記法の式を、x の関数にする */
function fn(s: string): Fn {
  const t = js(mx(s));
  assert.ok(t !== null, `式として読めない：${s}`);
  return compile(t);
}
const num = (s: string): number => fn(s)(NaN);
const near = (a: number, b: number): boolean => Math.abs(a - b) < 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
const listOf = (s: string): number[] => s.split(',').map(num);

/* ---- どの型の答えも、別の計算と合う ---- */

type Check = (f: string[], o: string[], answer: string) => void;
/** 答えの文の中の n 番目の $…$ */
const M1 = (a: string, i: number = 0): string => mathIn(a)[i];
/** x の変域の中と外の点を、こまかくとる */
const between = (p: number, q: number, n: number = 40): number[] => Array.from({ length: n + 1 }, (_, i) => p + ((q - p) * i) / n);
/** 「-1≦y<7」のような変域を読む */
function rangeOf(s: string): { lo: number; loIn: boolean; hi: number; hiIn: boolean; v: string } {
  const m = /^(.+?)(≦|<)([xy])(≦|<)(.+)$/.exec(s);
  assert.ok(m, `変域の形でない：${s}`);
  return { lo: num(m[1]), loIn: m[2] === '≦', v: m[3], hiIn: m[4] === '≦', hi: num(m[5]) };
}
const inRange = (r: ReturnType<typeof rangeOf>, v: number): boolean => (r.loIn ? v >= r.lo - 1e-9 : v > r.lo + 1e-9) && (r.hiIn ? v <= r.hi + 1e-9 : v < r.hi - 1e-9);
/** 直線の式（右辺）を取り出す */
const right = (s: string): Fn => {
  assert.ok(s.startsWith('y='), s);
  return fn(s.slice(2));
};

/** 場面の y を、式を使わずに、1回ずつ足したり引いたりして出す */
const DOWN: Record<string, boolean> = { inc: true, tin: false, tout: true, spr: false, tmp: true, dst: true, wlk: true, gas: true, fee: false };
function sim(place: string, b: number, r: number, times: number): number {
  let y = b;
  for (let i = 0; i < times; i++) y += DOWN[place] ? -r : r;
  return y;
}

const CHECK: Record<string, Check> = {
  isl: ([s], _, a) => {
    /* 一次関数なら、x を1ずつ増やしたときの増え方が、いつも同じで、0 でない */
    const f = fn(s),
      ys = [-2, -1, 0, 1, 2, 3].map((x) => f(x)),
      ds = ys.slice(1).map((y, i) => y - ys[i]),
      yes = ys.every(Number.isFinite) && ds.every((d) => near(d, ds[0])) && !near(ds[0], 0);
    assert.equal(a.includes('**いえる**'), yes, a);
    assert.equal(a.includes('**いえない**'), !yes, a);
    if (!yes) return;
    const [A, B] = mathIn(a).slice(-2);
    assert.ok(near(num(A.replace('a=', '')), ds[0]) && near(num(B.replace('b=', '')), f(0)), a);
    assert.equal(a.includes('比例'), near(f(0), 0), a);
  },
  ctx: ([b, r], [place], a) => {
    const f = right(M1(a));
    for (const x of [0, 1, 2, 5]) assert.ok(near(f(x), sim(place, num(b), num(r), x)), `${a} x=${x}`);
  },
  shape: ([c], [v], a) => {
    const f = right(M1(a)),
      k = c ? num(c) : 0;
    /* 辺を1つずつたす・タイルを数える、のように、式とは別のやり方で */
    const want: Record<string, (x: number) => number> = { rcp: (x) => k + x + k + x, sqp: (x) => x + x + x + x, sqa: (x) => x * x, rca: (x) => k * x, rci: (x) => k / x, tri: (x) => (k * x) / 2 };
    for (const x of [1, 2, 3, 7]) assert.ok(near(f(x), want[v](x)), `${a} x=${x}`);
    assert.equal(a.includes('**いえる**'), v !== 'sqa' && v !== 'rci', a);
  },
  rate: ([s, p, q], [want], a) => {
    const f = fn(s),
      dy = f(num(q)) - f(num(p));
    assert.ok(near(num(want === 'r' ? M1(a) : M1(a, 1)), want === 'r' ? dy / (num(q) - num(p)) : dy), a);
    if (s.includes('/x')) assert.match(a, /区間によって変わる/);
  },
  inc: ([s, d], _, a) => {
    const f = fn(s);
    /* どこから始めても、同じだけ増える */
    for (const x of [-3, 0, 4]) assert.ok(near(num(M1(a, 1)), f(x + num(d)) - f(x)), a);
  },
  val: ([s, v], [by], a) => {
    const f = fn(s),
      m = M1(a);
    assert.ok(m.startsWith(by === 'x' ? 'y=' : 'x='), a);
    assert.ok(by === 'x' ? near(num(m.slice(2)), f(num(v))) : near(f(num(m.slice(2))), num(v)), a);
  },
  xinc: ([s, d], _, a) => {
    const f = fn(s);
    for (const x of [-3, 0, 4]) assert.ok(near(f(x + num(M1(a, 1))) - f(x), num(d)), a);
  },
  rt: ([xs, ys], _, a) => {
    const x = listOf(xs),
      y = listOf(ys),
      r = x.slice(1).map((v, i) => (y[i + 1] - y[i]) / (v - x[i])),
      same = r.every((v) => near(v, r[0]));
    assert.equal(a.includes('一定でない'), !same, a);
    if (same) assert.ok(near(num(M1(a)), r[0]), a);
  },
  pick: ([r, ...f], _, a) => {
    /* 表ごとに、どの2列をとっても変化の割合が r になるか（となりどうしだけでなく、ぜんぶの組で） */
    const x0 = listOf(f[0]);
    const want = ['ア', 'イ', 'ウ'].filter((_name, i) => {
      if (!f[i * 2 + 1]) return false;
      const x = f[i * 2] ? listOf(f[i * 2]) : x0,
        y = listOf(f[i * 2 + 1]);
      return x.every((p, m) => x.every((q, n) => m >= n || near((y[n] - y[m]) / (q - p), num(r))));
    });
    assert.equal(a, want.length ? `**${want.join(' と ')}**` : 'あてはまる表は**無い**');
  },
  graph: ([s], _, a) => {
    const f = fn(s),
      ps = mathIn(a).map((m) => /^\((.+?)," "(.+)\)$/.exec(m)!.slice(1).map(num));
    assert.equal(ps.length, 2, a);
    assert.ok(!near(ps[0][0], ps[1][0]), a);
    for (const [x, y] of ps) {
      assert.ok(near(f(x), y), a);
      /* 方眼の交点を通る。目もりを読まずに打てる点だけを使う */
      assert.ok(Number.isInteger(x) && Number.isInteger(y), a);
    }
  },
  trio: ([s], _, a) => {
    const f = fn(s);
    assert.ok(near(num(M1(a)), f(1) - f(0)) && near(num(M1(a, 1)), f(0)), a);
  },
  look: ([s], _, a) => {
    const f = fn(s);
    assert.ok(near(num(M1(a)), f(1) - f(0)) && near(num(M1(a, 1)), f(0)), a);
    assert.equal(a.includes('右上がり'), f(5) > f(1), a);
    assert.equal(a.includes('右下がり'), f(5) < f(1), a);
  },
  cmp: ([s, u], _, a) => {
    const f = fn(s),
      g = fn(u),
      [p, q] = [f(1) - f(0), g(1) - g(0)],
      d = g(0) - f(0);
    assert.equal(a.includes('平行移動'), near(p, q), a);
    assert.equal(a.includes('急に'), p * q > 0 && Math.abs(q) > Math.abs(p) + 1e-9, a);
    assert.equal(a.includes('ゆるやか'), p * q > 0 && Math.abs(q) < Math.abs(p) - 1e-9, a);
    assert.equal(/右(上|下)がりから/.test(a), p * q < 0, a);
    const m = mathIn(a).filter((t) => t !== 'y' && t !== 'x');
    if (near(d, 0)) assert.ok(!/上へ|下へ/.test(a), a);
    else {
      assert.ok(m.some((t) => near(num(t), Math.abs(d))), a);
      assert.ok(a.includes(d > 0 ? '上へ' : '下へ') && !a.includes(d > 0 ? '下へ' : '上へ'), a);
    }
  },
  onpt: ([s, x, y], _, a) => {
    const on = near(fn(s)(num(x)), num(y));
    assert.equal(a.includes('**通る**'), on, a);
    assert.equal(a.includes('**通らない**'), !on, a);
  },
  sign: ([s], [d, c, want], a) => {
    /* 目もりの無いグラフに合う数を、たくさん入れてみる */
    const A = [0.2, 0.5, 1, 1.5, 2, 3, 5, 9].map((v) => (d === 'u' ? v : -v)),
      B = c === 'z' ? [0] : [0.2, 0.5, 1, 1.5, 2, 3, 5, 9].map((v) => (c === 'p' ? v : -v));
    assert.ok(a.includes(`#c{a}${d === 'u' ? '>' : '<'}0`) && a.includes(`#d{b}${c === 'p' ? '>' : c === 'n' ? '<' : '='}0`), a);
    if (want === 'e') {
      const f = fn(s),
        got = new Set(A.flatMap((p) => B.map((q) => Math.sign(f(NaN, p, q)))));
      const line = a.split('\n')[1];
      if (got.size > 1) assert.match(line, /決まらない/);
      else assert.ok(line.endsWith(`${got.has(1) ? '>' : got.has(-1) ? '<' : '='}0$`), a);
    }
    if (want === 'g') {
      const line = a.split('\n')[1];
      if (c === 'z') assert.match(line, /平行/);
      else assert.ok(line.includes(B[0] > 0 ? '右上がり' : '右下がり'), a);
      assert.ok(line.includes(A[0] > 0 ? 'より上' : 'より下'), a);
    }
  },
  rng: ([s, p, q], [l, r], a) => {
    const f = fn(s),
      [x1, x2] = [num(p), num(q)],
      R = rangeOf(M1(a));
    assert.equal(R.v, 'y');
    const ys = between(x1, x2).map((x) => f(x));
    assert.ok(near(R.lo, Math.min(...ys)) && near(R.hi, Math.max(...ys)), a);
    for (const x of between(x1, x2).filter((x) => (l === 'e' || x !== x1) && (r === 'e' || x !== x2))) assert.ok(inRange(R, f(x)), `${a} x=${x}`);
    /* ふくまない端の y は、変域に入っていない */
    if (l === 'l') assert.ok(!inRange(R, f(x1)), a);
    if (r === 'l') assert.ok(!inRange(R, f(x2)), a);
  },
  hrng: ([s, p], [rel], a) => {
    const f = fn(s),
      x0 = num(p),
      up = rel[0] === 'g',
      m = /^y(≦|≧|<|>)(.+)$/.exec(M1(a))!,
      c = num(m[2]),
      ok = (y: number): boolean => ({ '≦': y <= c + 1e-9, '≧': y >= c - 1e-9, '<': y < c - 1e-9, '>': y > c + 1e-9 })[m[1]]!;
    for (const d of [0.01, 0.5, 1, 3, 10, 200]) {
      assert.ok(ok(f(up ? x0 + d : x0 - d)), `${a} 中の点`);
      assert.ok(!ok(f(up ? x0 - d : x0 + d)), `${a} 外の点`);
    }
    assert.equal(ok(f(x0)), rel[1] === 'e', `${a} 端`);
  },
  rback: ([s, p, q], [l, r], a) => {
    const f = fn(s),
      [y1, y2] = [num(p), num(q)],
      R = rangeOf(M1(a)),
      given = { lo: y1, loIn: l === 'e', hi: y2, hiIn: r === 'e', v: 'y' };
    assert.equal(R.v, 'x');
    /* x がその変域に入ることと、y がはじめの変域に入ることが、いつも同じ */
    const w = R.hi - R.lo;
    for (const x of between(R.lo - w, R.hi + w, 120)) assert.equal(inRange(R, x), inRange(given, f(x)), `${a} x=${x}`);
  },
  ctxr: ([b, r, e], [place], a) => {
    const [F, X, Y] = mathIn(a),
      f = right(F),
      x = rangeOf(X),
      y = rangeOf(Y);
    assert.ok(near(x.lo, 0) && near(f(0), num(b)) && near(f(x.hi), num(e)), a);
    if (Number.isInteger(x.hi)) assert.ok(near(sim(place, num(b), num(r), x.hi), num(e)), a);
    assert.ok(near(y.lo, Math.min(num(b), num(e))) && near(y.hi, Math.max(num(b), num(e))), a);
  },
  rrng: ([x1, x2, y1, y2], [s], a) => {
    const ms = mathIn(a),
      pairs = Array.from({ length: ms.length / 2 }, (_, i) => [num(ms[2 * i].slice(2)), num(ms[2 * i + 1].slice(2))]);
    assert.equal(pairs.length, s === 'b' ? 2 : 1, a);
    if (s !== 'n') assert.ok(pairs[0][0] > 0, a);
    if (s !== 'p') assert.ok(pairs[pairs.length - 1][0] < 0, a);
    for (const [A, B] of pairs) {
      const e = [A * num(x1) + B, A * num(x2) + B].sort((p, q) => p - q);
      assert.ok(near(e[0], num(y1)) && near(e[1], num(y2)), a);
    }
  },
  tbl: ([xs, xi, yi, xj, yj], _, a) => {
    const f = right(M1(a)),
      ys = mathIn(a.split('\n')[1])
        .slice(1)
        .map(num);
    assert.ok(near(f(num(xi)), num(yi)) && near(f(num(xj)), num(yj)), a);
    assert.deepEqual(ys.length, listOf(xs).length, a);
    listOf(xs).forEach((x, i) => assert.ok(near(f(x), ys[i]), `${a} x=${x}`));
  },
  ax: ([s, x, y], [on], a) => {
    const f = fn(s),
      g = right(M1(a));
    assert.ok(near(g(num(x)), num(y)), a);
    if (on === 'y') return assert.ok(near(f(0), g(0)), a);
    /* もとの直線が x 軸と交わる所を、はさみうちでさがす */
    let [p, q] = [-1000, 1000];
    const s0 = Math.sign(f(p));
    for (let i = 0; i < 90; i++) {
      const m = (p + q) / 2;
      if (Math.sign(f(m)) === s0) p = m;
      else q = m;
    }
    assert.ok(Math.abs(g(p)) < 1e-6, a);
  },
};
const verify = (v: Vals, answer: string): void => CHECK[v.k](v.f.map(nodesStr), v.o, answer);

test('linear：どのレベルの答えも、別の計算と合う。どの型も、どこかのレベルで出る', () => {
  const seen = new Map<string, number>();
  for (const lv of [1, 2, 3, 4])
    for (const { v, sol, code } of problems(theme, lv, 150, 'answers')) {
      seen.set(v.k, (seen.get(v.k) ?? 0) + 1);
      try {
        verify(v, sol.answer);
      } catch (e) {
        throw new Error(`?q=${code}：${(e as Error).message}`);
      }
    }
  assert.deepEqual(theme.kinds.map((k) => k.k).filter((k) => (seen.get(k) ?? 0) < 5), [], '出ない（ほとんど出ない）型がある');
  assert.deepEqual(Object.keys(CHECK).sort(), theme.kinds.map((k) => k.k).sort(), '確かめていない型がある');
});

test('linear：入力の画面の例も、別の計算と合う', () => {
  for (const k of theme.kinds) for (const v of k.ex) verify(v, theme.solve(theme.read(v)).answer);
});

/* ---- 途中に出てくる「＝」「≦」が、ぜんぶ正しい ---- */

/** じっさいにくらべた回数（何もくらべていないのに「正しい」としないように、数えておく） */
let compared = 0;
/** 1つの式の中の ＝ と不等号を調べる。文字の入っていない部分どうしを、計算してくらべる */
function wrongIn(s: string): string | null {
  const ms = s.split(/(≦|≧|=|<|>)/);
  const vals = ms.map((t, i) => {
    if (i % 2 || !t || /[a-z]/.test(t)) return null;
    try {
      const v = compile(t)(NaN);
      return Number.isFinite(v) ? v : null;
    } catch {
      return null;
    }
  });
  for (let i = 0; i < ms.length; i += 2)
    for (let j = i + 2; j < ms.length; j += 2) {
      const [p, q] = [vals[i], vals[j]];
      if (p === null || q === null) continue;
      compared++;
      const rs = new Set(ms.slice(i + 1, j).filter((_, n) => n % 2 === 0));
      const low = [...rs].every((r) => r === '≦' || r === '<' || r === '='),
        high = [...rs].every((r) => r === '≧' || r === '>' || r === '=');
      if (rs.size === 1 && rs.has('=')) {
        if (!near(p, q)) return `${s}（${p} と ${q}）`;
      } else if ((low && p >= q) || (high && p <= q)) return `${s}（大小が合わない）`;
    }
  return null;
}
/** 行のならびを、ひとつづきの計算ごとにつなげて調べる（calc の行は、前の行と等しい） */
function wrongLines(ls: readonly Line[]): string | null {
  const chains: string[] = [];
  for (const l of ls) {
    const s = partsOf(l).map(js);
    if (s.some((t) => t === null)) {
      /* ことばの入った行のあとの calc は、そこから新しく始める */
      if (l.kind !== 'text') chains.push('');
      continue;
    }
    if (l.kind === 'calc' && chains.length && chains[chains.length - 1]) chains[chains.length - 1] += `=${s.join('')}`;
    else chains.push(s.join(''));
  }
  for (const c of chains) {
    const w = c && wrongIn(c);
    if (w) return w;
  }
  return null;
}
const wrongText = (t: string | undefined): string | null => {
  for (const s of mathIn(t ?? '')) {
    const c = js(mx(s)),
      w = c && wrongIn(c);
    if (w) return `${w}　…「${t}」`;
  }
  return null;
};

test('linear：計算を調べる道具が、まちがいを見つけられる', () => {
  for (const s of ['$2×3+1=8$', '$3×4-2=12-2=9$', '$[1/2]+[1/3]=[2/5]$', '$5≦y≦-3$', '$-1<x<-2$', '$y=2×(-3)+1=5$']) assert.ok(wrongText(s), `見のがした：${s}`);
  for (const s of ['$2×3+1=7$', '$-3≦y<5$', '$y=2x+1$', '$(-2)×(-3)=+6$', '$[2/3]×6=4$', '$y≧-1$']) assert.equal(wrongText(s), null);
  /* せまい画面のために切った長い式でも、見のがさない */
  assert.ok(wrongText('$y=200×6+300=1200+300=1600$。'), '切った式のまちがいを見のがした');
  assert.equal(wrongText('$y=200×6+300=1200+300=1500$。'), null);
  assert.ok(wrongLines([calc0('2×3+1'), calc('6+1'), calc('8')]), '行をまたいだまちがいを見のがした');
  assert.equal(wrongLines([calc0('2×3+1'), calc('6+1'), calc('7')]), null);
});

test('linear：途中の行・説明・たしかめ・なぜ？・やってみる に出てくる計算が、ぜんぶ正しい', () => {
  const bad = new Map<string, string>();
  let looked = 0;
  const see = (where: string, w: string | null, code: string): void => {
    looked++;
    if (w && !bad.has(where)) bad.set(where, `${where}：${w}  ?q=${code}`);
  };
  compared = 0;
  const all = [...[1, 2, 3, 4].flatMap((lv) => [...problems(theme, lv, 60, 'sums')])];
  for (const k of theme.kinds) for (const v of k.ex) all.push({ v, p: null as never, sol: theme.solve(theme.read(v)), code: k.k });
  for (const { v, sol, code } of all) {
    for (const s of sol.S) {
      const at = `${v.k}「${s.label}」`;
      see(at, wrongLines(s.lines), code);
      see(`${at}の説明`, wrongText(s.desc), code);
      for (const l of s.lines) if (l.kind === 'text') see(`${at}の文`, wrongText(l.t), code);
      if (!s.why) continue;
      see(`${at}のなぜ？`, wrongText(s.why.rule), code);
      for (const b of s.why.blocks) {
        if ('lines' in b) see(`${at}のなぜ？の式`, wrongLines(Array.isArray(b.lines) ? b.lines : [b.lines]), code);
        see(`${at}のなぜ？の説明`, wrongText('text' in b ? b.text : b.note), code);
      }
    }
    for (const g of sol.G) {
      see(`${v.k}「${g.label}」のまとまり`, wrongText(g.desc), code);
      /* やってみるの文。まちがいの選択肢（a）だけは、わざとまちがえてあるので見ない */
      for (const q of g.quiz ?? []) for (const t of [q.q, q.ok, q.good, ...q.ng.map((x) => x.why)]) see(`${v.k}「${g.label}」の問い`, wrongText(t), code);
    }
    see(`${v.k} の答え`, wrongText(sol.answer.includes('または') ? '' : sol.answer), code);
    see(`${v.k} のたしかめ`, wrongText(sol.check), code);
  }
  assert.deepEqual([...bad.values()], []);
  assert.ok(looked > 5000 && compared > 1500, `調べた所が少なすぎる（${looked} か所、くらべたのは ${compared} 回）`);
});

test('linear：式を1つだけあつかう型では、途中の y＝… が、ずっと同じ関数のまま', () => {
  for (const lv of [1, 2, 3, 4])
    for (const { v, sol, code } of problems(theme, lv, 60, 'same')) {
      if (!['isl', 'rate', 'inc', 'graph', 'look', 'onpt', 'rng', 'hrng'].includes(v.k)) continue;
      const f = fn(nodesStr(v.f[0]));
      for (const s of sol.S)
        for (const l of s.lines) {
          if (l.kind !== 'eq' || js(l.L) !== 'y') continue;
          for (const m of (js(l.R) ?? '').split('=')) {
            if (!/x/.test(m) || /[ab]/.test(m)) continue;
            const g = compile(m);
            for (const x of [-2, 1, 3]) assert.ok(near(f(x), g(x)), `?q=${code}「${s.label}」 y=${m}`);
          }
        }
    }
});

/* ---- 式と句読点 ---- */

/* ---- やってみるの選択肢 ---- */

/** 選択肢を、くらべられる形にする：式は、x・a・b に数を入れた値。文はそのまま */
const AT: [number, number, number][] = [[1.37, 2.21, -0.83], [-2.6, 0.7, 3.3]];
const canon = (t: string): string =>
  t
    .split('$')
    .map((p, i) => {
      if (i % 2 === 0) return p.split('*').join('').trim();
      const c = js(mx(p));
      if (c === null) return p;
      /* 関係の記号で切って、それぞれの値にする */
      return c
        .split(/([=<>≦≧])/)
        .map((q) => {
          if (/^[=<>≦≧]?$/.test(q) || q === 'y') return q;
          try {
            const f = compile(q);
            return AT.map((z) => f(...z).toFixed(6)).join('/');
          } catch {
            return q;
          }
        })
        .join('');
    })
    .join('$');
test('linear：やってみるの「まちがい」に、正しい答えと等しいもの・たがいに等しいものが無い', () => {
  assert.equal(canon('$y=[1/2]x+3$'), canon('$y=0.5x+3$'));
  assert.notEqual(canon('$y=2x+3$'), canon('$y=3x+2$'));
  assert.equal(canon('$[#c{4}/#b{2}]$'), canon('$#c{4}-#b{2}$'));
  const bad = new Set<string>();
  let n = 0;
  for (const lv of [1, 2, 3, 4])
    for (const { v, sol, code } of problems(theme, lv, 120, 'ng'))
      for (const g of sol.G)
        for (const q of g.quiz ?? []) {
          const seen = [canon(q.ok)];
          for (const x of q.ng) {
            n++;
            if (seen.includes(canon(x.a))) bad.add(`${v.k}「${g.label}」${q.ok} と ${x.a}  ?q=${code}`);
            seen.push(canon(x.a));
          }
        }
  /* 見のがしていた問題：増加量の大きさが同じ・差と商が同じ・x の増加量が 1 や −1 になる */
  for (const [f, a, b] of [['-x+4', 3, 7], ['2x-2', -2, 0], ['[1/3]x-4', 0, 3], ['-[1/2]x-3', 0, 2], ['3x', 1, 4]] as const)
    for (const g of theme.solve(theme.read(vals('rate', [f, a, b], ['r']))).G)
      for (const q of g.quiz ?? []) {
        const all = [q.ok, ...q.ng.map((x) => x.a)].map(canon);
        assert.equal(new Set(all).size, all.length, `${f}：${all.join(' ')}`);
        assert.ok(q.ng.length >= 2, `${f} の「${g.label}」の選択肢が少ない`);
      }
  /* y＝−x＋4 は、y の値を x に入れても、正しい x が出てしまう。それを「まちがい」にしない */
  for (const g of theme.solve(theme.read(vals('rback', ['-x+4', -1, 7], ['e', 'e']))).G)
    for (const q of g.quiz ?? []) assert.ok(!q.ng.some((x) => x.a.includes('x=-(-1)+4')), g.label);
  assert.deepEqual([...bad], []);
  assert.ok(n > 3500, `調べた選択肢が少なすぎる（${n}）`);
});
test('linear：同じ式を「2/3 = 2/3」と2回書かない・増えないときに +0 と書かない', () => {
  const bad = new Set<string>();
  const flat = (m: M): string => plain(m).replace(/[\s　]/g, '');
  for (const lv of [1, 2, 3, 4])
    for (const { v, sol, code } of problems(theme, lv, 70, 'twice'))
      for (const s of sol.S) {
        const blocks = (s.why?.blocks ?? []).flatMap((b) => ('lines' in b ? [Array.isArray(b.lines) ? (b.lines as Line[]) : [b.lines as Line]] : []));
        for (const ls of [s.lines, ...blocks]) {
          let last = '';
          for (const l of ls) {
            const ps = partsOf(l).map(flat).join('').split('=');
            if (l.kind === 'calc') ps.unshift(last);
            if (ps.some((p, i) => i && p && p === ps[i - 1])) bad.add(`${v.k}「${s.label}」${ps.join('=')}  ?q=${code}`);
            last = ps[ps.length - 1];
          }
        }
        for (const l of s.lines) if (l.kind === 'text' && /\{\+0\}/.test(l.t)) bad.add(`${v.k}「${s.label}」${l.t}  ?q=${code}`);
      }
  assert.deepEqual([...bad], []);
});
test('linear：「なぜ？」の図の文字が、重ならない', () => {
  const see = (f: Scene, w: string): void => assert.deepEqual(sceneProblems(f), [], w);
  const all = [1, 2, 3, 4].flatMap((lv) => [...problems(theme, lv, 40, 'whyfig')].map(({ v, sol, code }) => ({ k: v.k, sol, code })));
  /* 名札の「ア」が、y 軸の名前に重なっていた問題 */
  all.push({ k: 'pick', code: '名札', sol: theme.solve(theme.read(vals('pick', [-3, '0,1,2,3', '-1,-4,-7,-10', '0,1,2,3', '-7,-9,-11,-13', '0,1,2,3', '-3,-5,-7,-9']))) });
  for (const { k, sol, code } of all)
    for (const s of sol.S)
      for (const b of s.why?.blocks ?? []) {
        if ('fig' in b) see(b.fig, `${k}「${s.why!.title}」${code}`);
        if ('play' in b) for (const f of b.play) see(f, `${k}「${s.why!.title}」${code}`);
      }
});

/* ---- 特別な場合 ---- */

/** 打ったものを解いて、答えに part があることと、別の計算と合うことを確かめる */
const has = (k: string, f: (string | number)[], o: string[], part: string | RegExp): void => {
  const v = vals(k, f, o),
    a = theme.solve(theme.read(v)).answer;
  assert.ok(typeof part === 'string' ? a.includes(part) : part.test(a), `${k} ${f.join(' | ')} → ${a}`);
  verify(v, a);
};

test('linear：整理しないと分からない式', () => {
  has('isl', ['2(x+3)-2x'], [], 'いえない');
  has('isl', ['x^2-x^2+3x'], [], 'いえる');
  has('isl', ['[x-1/2]'], [], '$a=[1/2]$');
  has('isl', ['x'], [], '$a=1$');
  has('isl', ['-x'], [], '$a=-1$');
  has('look', ['5-x'], [], '右下がり');
  has('look', ['2x+3-2'], [], '切片 $1$');
  has('graph', ['3(x-1)'], [], /通る直線/);
  has('graph', ['x'], [], /原点|\(0," "0\)/);
});

test('linear：変域の特別な場合', () => {
  /* どちらの端もふくまない・端が 0・分数の端 */
  has('rng', ['-2x+3', -1, 3], ['l', 'l'], '$-3<y<5$');
  has('rng', ['3x', 0, 2], ['e', 'e'], '$0≦y≦6$');
  has('rng', ['2x+1', '[1/2]', '[5/2]'], ['e', 'l'], '$2≦y<6$');
  has('rng', ['-x', -3, 4], ['l', 'e'], '$-4≦y<3$');
  has('rback', ['-2x+1', -5, 3], ['l', 'e'], '$-1≦x<3$');
  has('rback', ['2x', -4, 0], ['e', 'e'], '$-2≦x≦0$');
  has('hrng', ['-x', 0], ['lt'], '$y>0$');
  has('hrng', ['3x+1', 0], ['le'], '$y≦1$');
  has('hrng', ['-[1/2]x', 3], ['gt'], '$y<-[3/2]$');
});

test('linear：場面・表・式の、特別な場合', () => {
  /* とちゅうで終わる・ちょうど無くなる・小数 */
  has('ctxr', [14, '0.5', 4], ['inc'], '$0≦x≦20$');
  has('ctxr', [10, 4, 0], ['tout'], '$0≦x≦[5/2]$');
  has('ctxr', ['10.0', 4, 0], ['tout'], '$0≦x≦2.5$');
  has('ctx', [0, 3], ['tin'], '$y=3x$');
  has('ctx', [-5, 6], ['tmp'], '$y=-6x-5$');
  has('rt', ['0,2,6', '1,5,13'], [], '$2$');
  has('rt', ['1,2,3', '5,5,5'], [], /0|一定/);
  has('tbl', ['0,1,2,3', 0, 4, 3, -5], [], '$y=-3x+4$');
  has('tbl', ['-3,0,3,6', -3, 1, 6, 7], [], '$y=[2/3]x+3$');
  has('ax', ['2x-4', 0, 4], ['x'], '$y=-2x+4$');
  has('ax', ['x+3', -2, 0], ['y'], '$y=[3/2]x+3$');
  has('rrng', [-2, 2, -3, 5], ['b'], /または/);
  has('onpt', ['2x-3', '[1/2]', -2], [], '**通る**');
  has('cmp', ['2x+1', '2x+1.5'], [], '平行移動');
});

test('linear：表をえらぶ、特別な場合', () => {
  /* x の増え方がちがう・x が列によって不ぞろい・あてはまる表が2つ・1つも無い・表が2つだけ・小数 */
  has('pick', [2, '0,2,4,6', '1,3,5,7', '0,1,2,3', '1,3,5,7', '0,3,6,9', '2,4,6,8'], [], '**イ**');
  has('pick', [-1, '0,1,3,7', '5,4,2,-2', '', '1,2,4,8', '1,2,3', '0,-1,-3'], [], '**ア**');
  has('pick', [3, '1,2,3', '3,6,9', '0,2,4', '1,7,13', '0,1,2', '3,4,5'], [], '**ア と イ**');
  has('pick', [3, '1,2,3', '3,6,9', '0,2,4', '1,7,13', '-1,0,1', '-3,0,3'], [], '**ア と イ と ウ**');
  has('pick', [5, '1,2,3', '3,6,9', '0,2,4', '1,7,13', '', ''], [], '**無い**');
  has('pick', ['[1/2]', '-4,-2,0,2', '1,2,3,4', '0,1,2,3', '-1,1,3,5', '', ''], [], '**ア**');
  has('pick', ['0.5', '0,1,2', '3,3.5,4', '', '3,4,5', '', '3,3.5,4.5'], [], '**ア**');
  has('pick', [0, '0,1,2', '3,3,3', '', '0,1,2', '', '2,1,0'], [], '**ア**');
});

test('linear：符号の、特別な場合', () => {
  has('sign', ['-b'], ['u', 'n', 'e'], '$-b>0$');
  has('sign', ['a^{2}'], ['d', 'p', 'e'], '$a^{2}>0$');
  has('sign', ['ab'], ['u', 'z', 'e'], '$ab=0$');
  has('sign', ['2a+b'], ['d', 'n', 'e'], '$2a+b<0$');
  has('sign', ['2a+b'], ['d', 'p', 'e'], '決まらない');
  has('sign', ['b-a'], ['d', 'p', 'e'], '$b-a>0$');
  has('sign', [''], ['d', 'z', 'g'], '平行');
});

/* ---- 解けない入力は、画面に出せる文で断る ---- */

test('linear：解けない入力', () => {
  /* 一次関数の式でない */
  for (const k of ['graph', 'trio', 'look']) {
    throwsUser(theme, k, ['[12/x]'], [], '分母に x');
    throwsUser(theme, k, ['x^2+1'], [], '2乗');
    throwsUser(theme, k, ['5'], [], 'x の項');
    throwsUser(theme, k, ['2x-2x+1'], [], 'x の項');
    throwsUser(theme, k, [''], []);
  }
  throwsUser(theme, 'isl', ['']);
  throwsUser(theme, 'isl', ['2x+']);
  /* 区間 */
  throwsUser(theme, 'rate', ['2x+3', '1', '1'], ['r']);
  throwsUser(theme, 'rate', ['[12/x]', '0', '3'], ['r']);
  throwsUser(theme, 'rate', ['[12/x]', '-2', '3'], ['r']);
  throwsUser(theme, 'inc', ['2x+3', '0']);
  /* 表 */
  throwsUser(theme, 'rt', ['0,1,2', '3,5']);
  throwsUser(theme, 'rt', ['0,1,1', '3,5,7']);
  throwsUser(theme, 'rt', ['2,1,0', '3,5,7']);
  throwsUser(theme, 'pick', ['', '0,1,2', '3,5,7', '', '1,2,3', '', '']);
  throwsUser(theme, 'pick', ['2', '0,1,2', '3,5,7,9', '', '1,2,3', '', ''], [], '同じ数だけ');
  throwsUser(theme, 'pick', ['2', '0,1,2', '3,5,7', '', '1,2', '', ''], [], 'イ の');
  throwsUser(theme, 'pick', ['2', '0,1,2', '3,5,7', '', '', '', '']);
  throwsUser(theme, 'pick', ['2', '0,2,1', '3,5,7', '', '1,2,3', '', ''], [], '小さいほうから');
  throwsUser(theme, 'pick', ['2', '0,1,2', '3,5,7', '', '1,2,3', '0,1,2', ''], [], 'ウ の y');
  throwsUser(theme, 'pick', ['2', '0,1,2', '3,[1/2],7', '', '1,2,3', '', ''], [], '整数か小数');
  throwsUser(theme, 'tbl', ['0,1,2,3', '5', '4', '3', '-5']);
  throwsUser(theme, 'tbl', ['0,1,2,3', '1', '4', '1', '6']);
  throwsUser(theme, 'tbl', ['0,1,2,3', '1', '4', '3', '4']);
  /* 式の変化・軸の上で交わる直線 */
  throwsUser(theme, 'cmp', ['2x+1', '2x+1']);
  throwsUser(theme, 'ax', ['2x-4', '2', '0'], ['x']);
  throwsUser(theme, 'ax', ['2x-4', '2', '5'], ['x']);
  throwsUser(theme, 'ax', ['2x-4', '0', '5'], ['y']);
  throwsUser(theme, 'ax', ['2x-4', '5', '0'], ['x']);
  throwsUser(theme, 'ax', ['2x-4', '1', '-2'], ['y']);
  /* 変域 */
  throwsUser(theme, 'rng', ['2x+1', '3', '-1'], ['e', 'e']);
  throwsUser(theme, 'rng', ['2x+1', '3', '3'], ['e', 'e']);
  throwsUser(theme, 'rback', ['2x+1', '7', '-1'], ['e', 'e']);
  throwsUser(theme, 'rrng', ['2', '-1', '3', '9'], ['p']);
  throwsUser(theme, 'rrng', ['-1', '2', '9', '3'], ['p']);
  throwsUser(theme, 'ctxr', ['14', '0.5', '20'], ['inc']);
  throwsUser(theme, 'ctxr', ['6', '3', '2'], ['tin']);
  /* 場面の数 */
  throwsUser(theme, 'ctx', ['0', '3'], ['tout']);
  throwsUser(theme, 'ctx', ['0', '3'], ['spr']);
  throwsUser(theme, 'ctx', ['-6', '3'], ['tin']);
  throwsUser(theme, 'ctx', ['5', '4'], ['inc'], '半分');
  throwsUser(theme, 'ctx', ['6', '0'], ['tin']);
  throwsUser(theme, 'shape', [''], ['rcp']);
  throwsUser(theme, 'shape', ['0'], ['tri']);
  /* 符号 */
  throwsUser(theme, 'sign', [''], ['u', 'p', 'e'], '調べる式');
  throwsUser(theme, 'sign', ['5'], ['u', 'p', 'e']);
  throwsUser(theme, 'sign', ['a+b+ab+a^2'], ['u', 'p', 'e']);
});

/* ---- まとめの、動かす図 ---- */

test('linear：まとめの図は、つまみのどの組でも作れて、数が合っている', () => {
  const labs = theme.points.flatMap((p) => (p.lab ? [{ title: p.title, lab: p.lab }] : []));
  assert.ok(labs.length >= 3);
  for (const { title, lab } of labs) {
    let sets: Record<string, number>[] = [{}];
    for (const q of lab.params) {
      const n = Math.round((q.max - q.min) / q.step);
      sets = sets.flatMap((s) => Array.from({ length: n + 1 }, (_, i) => ({ ...s, [q.id]: q.min + i * q.step })));
    }
    for (const v of sets) {
      const s = lab.scene(v);
      assert.deepEqual(sceneProblems(s), [], `${title} ${JSON.stringify(v)}`);
      assert.equal(wrongText(lab.say(v)), null, `${title} ${JSON.stringify(v)}`);
      /* 指で動かす点が図の中にあって、その場で止めれば、つまみの数も変わらない */
      for (const d of lab.drag ?? []) {
        const e = s.els.find((x) => x.id === d.id);
        if (!e || e.k !== 'dot') continue;
        for (const [id, to] of Object.entries(d.move(e.p, v))) assert.ok(Math.abs((to as number) - v[id]) < 1e-6, `${title}「${d.id}」${JSON.stringify(v)} → ${id}=${to}`);
      }
    }
    for (const d of lab.drag ?? []) assert.ok(sets.some((v) => lab.scene(v).els.some((e) => e.id === d.id)), `${title}：動かす点 ${d.id} が、図に無い`);
  }
});

/* ---- 共通の部品 funcfig.ts：先頭の説明に書いた例が、そのまま動く ---- */

/** 図に問題（はみ出し・かさなり・同じ id）が無く、つぎの図への動きのとちゅうも作れる */
function fine(name: string, ...scenes: Scene[]): void {
  scenes.forEach((s, i) => {
    assert.deepEqual(sceneProblems(s), [], `${name} の ${i + 1}枚目`);
    if (i) for (const t of [0, 0.5, 1]) assert.ok(frameAt(scenes[i - 1], s, t).els.length > 0);
  });
}
const idsOf = (s: Scene | readonly El[]): string[] => ('els' in s ? s.els : s).map((e) => e.id);

test('funcfig：1 表とグラフをならべる・2 表につける矢印', () => {
  const F = new FuncFig({ xs: [-1, 0, 1, 2, 3], ys: (x) => qadd(qmul(Q(2), x), Q(3)), top: HOP, bottom: HOP });
  const s = [
    F.scene({ y: 'none', alt: '…' }),
    F.scene({ y: [0, 1], pick: { 1: 'b' }, alt: '…' }),
    F.scene({ y: [0, 1], mark: { 2: '？' }, alt: '…' }),
    F.scene({ hops: [hop('x', 1, 2, '+1'), hop('y', 1, 2, '+2')], on: F.g.line('f', 2, 3), eq: 'y=2x+3', alt: '…' }),
    F.scene({ on: F.g.line('f', 2, 3), eq: { v: 'y=2x+3', at: 'br' }, alt: '…' }),
  ];
  fine('表とグラフ', ...s);
  /* 列の真下に、その点がある */
  assert.ok(F.aligned);
  const p = s[3].els.find((e) => e.id === 'fp-2');
  assert.ok(p?.k === 'dot' && Math.abs(p.p[0] - F.cell(0, 2)[0]) < 0.6, '列と点が、たてにそろっていない');
  /* F.inv で、もとの座標にもどる */
  const q = F.inv(p.p);
  assert.ok(near(Math.round(q[0] * 1e6) / 1e6, 1) && near(Math.round(q[1] * 1e6) / 1e6, 5), `${q}`);
  /* そろえられない表 */
  assert.equal(new FuncFig({ xs: [1, 3, 4, 8], ys: (x) => x }).aligned, false);
  assert.equal(new FuncFig({ xs: [-1, 0, 1], ys: (x) => x, align: false }).aligned, false);
  assert.equal(evenStep([1, 3, 4]), null);
  assert.deepEqual(evenStep([0, 2, 4]), Q(2));

  /* 反比例：x＝0 の所は値が無い */
  const V = new FuncFig({ xs: [-2, -1, 0, 1, 2], ys: (x) => (Number(x.n) ? Q(4 * x.d, x.n) : null), h: 270 });
  fine('反比例の表', V.scene({ on: V.g.hyper('f', 4), alt: '…' }));
  /* 放物線：長い矢印と短い矢印・右はしの矢印 */
  const W = new FuncFig({ xs: [0, 1, 2, 3], ys: (x) => qmul(x, x), top: HOP, bottom: HOP2, h: 280 });
  fine('放物線の表', W.scene({ hops: [...hopsAll('x', 4, '+1'), ...hopsAll('y', 4, (i) => `+${2 * i + 1}`)], on: [W.g.parab('f', 1)], alt: '…' }), W.scene({ hops: [hop('y', 1, 2, '×4'), hop('y', 1, 3, '×9', { lift: 2 })], on: [W.g.parab('f', 1)], alt: '…' }));
  const S = new FuncFig({ xs: [-2, -1, 0, 1, 2], ys: (x) => qmul(Q(3), x), side: true });
  fine('右はしの矢印', S.scene({ side: { v: '×3' }, on: S.g.line('f', 3, 0), alt: '…' }));
  /* 表だけ・分数の矢印・範囲を決めたグラフ */
  const T = new FuncFig({ xs: [0, 1, 2, 3], ys: (x) => qmul(Q(2, 3), x), plane: false, top: HOP, bottom: HOP_TALL });
  fine('表だけ', T.scene({ hops: [...hopsAll('x', 4, '+1'), ...hopsAll('y', 4, '+[2/3]')], alt: '…' }));
  const U = new FuncFig({ xs: [-2, -1, 0, 1, 2], ys: (x) => x, plane: { x: [-6, 6], y: [-4, 4] } });
  fine('範囲を決めたグラフ', U.scene({ alt: '…' }));
});

test('funcfig：3 変域の図', () => {
  const g = new Plane({ x: [-4, 6], y: [-6, 6] });
  const R = new RangeFig(g, { f: (x) => -2 * x + 3, x: [-1, 3], xt: ['-1', '3'], yt: ['5', '-3'], inc: [true, false] });
  const base = g.line('f', -2, 3, { o: 0.4 });
  fine('変域の4つの図', ...[1, 2, 3, 4].map((k) => g.scene([...base, ...R.at(k)], '…')), g.scene([...base, ...R.at(2, { yt: [true, false], rays: [true, false] })], '…'));
  assert.deepEqual([R.lo.y, R.lo.inc, R.hi.y, R.hi.inc], [-3, false, 5, true]);
  for (const t of [0, 0.3, 1]) fine('歩く点', g.scene([...base, ...R.walk(t)], '…'), g.scene([...base, ...R.walk(t, { yt: [true, true] })], '…'));
  /* とちゅうで向きが変わる関数 */
  const h = new Plane({ x: [-3, 3], y: [-1, 6] });
  const P = new RangeFig(h, { f: (x) => x * x, x: [-1, 2], turn: { x: 0, t: '0' } });
  fine('放物線の変域', ...[1, 2, 3, 4].map((k) => h.scene([h.parab('f', 1, { o: 0.4 }), ...P.at(k)], '…')));
  assert.deepEqual([P.lo.y, P.hi.y, P.lo.t], [0, 4, '0']);
  /* y の変域から x の変域へ */
  const B = new RangeFig(g, { f: (x) => 2 * x - 1, x: [-1, 3], from: 'y' });
  fine('逆向き', ...[1, 2, 3, 4].map((k) => g.scene([...g.line('f', 2, -1, { o: 0.4 }), ...B.at(k)], '…')));
  /* 片側だけ。続く側には、端の点も数も無い */
  const H = new RangeFig(g, { f: (x) => -x + 2, x: [1, Infinity] });
  fine('片側だけ', ...[1, 2, 3, 4].map((k) => g.scene([...g.line('f', -1, 2, { o: 0.4 }), ...H.at(k)], '…')));
  assert.ok(H.lo.inf && !H.hi.inf && near(H.hi.y, 1));
  assert.ok(!idsOf(H.at(4)).includes('rg-x1') && idsOf(H.at(4)).includes('rg-x0'));
  /* 直線の傾きや端の場所が変わっても、数がかさならない */
  for (const a of [-3, -1, -0.5, 0.5, 1, 3])
    for (const [x0, x1] of [[-3, 0], [0, 2], [-2, 1], [1, 3], [-1, 3]] as const) {
      const G = new Plane({ x: [-4, 5], y: [-12, 12], sx: 1, sy: 2 });
      fine(`傾き ${a}、${x0}〜${x1}`, G.scene([...G.line('f', a, 1, { o: 0.4 }), ...new RangeFig(G, { f: (x) => a * x + 1, x: [x0, x1] }).at(4)], '…'));
    }
});

test('funcfig：4 階段と棒・5 座標平面を好きな場所に置く', () => {
  const g = new Plane({ x: [-1, 4], y: [-1, 6] });
  const st = stairsOn(g, 's', (x) => x * x, [0, 1, 2], { tx: () => '+1', ty: (i) => `+${2 * i + 1}` });
  fine('階段', g.scene([g.parab('f', 1), ...st], '…'));
  assert.ok(['s-0-x', 's-0-y', 's-1-x', 's-1-yt'].every((id) => idsOf(st).includes(id)), idsOf(st).join());
  const bars = barsOn(g, 'w', [0, 1, 2, 3], (x) => x + 2);
  assert.deepEqual(idsOf(bars), ['w-0', 'w-1', 'w-2', 'w-3']);
  fine('棒', g.scene([...g.line('f', 1, 2), ...bars], '…'));

  const B = new Board(new Plane({ x: [0, 5], y: [0, 20] }), { x: 30, y: 90, w: 280, h: 150 });
  fine('絵とグラフ', paper([...B.base(), ...B.put(B.g.line('f', 3, 2)), ...table('t', [['x', '0', '1'], ['y', '2', '5']], { head: 'col' }).els], 260, '…', isScaleNum));
  const q = B.inv(B.at([2, 8]));
  assert.ok(Math.abs(q[0] - 2) < 1e-9 && Math.abs(q[1] - 8) < 1e-9);
  /* グラフを2つならべる。id がぶつからない */
  const [l, r] = [new Board(new Plane({ x: [0, 5], y: [0, 10] }), { x: 24, y: 40, w: 126, h: 176 }, 'l'), new Board(new Plane({ x: [0, 5], y: [0, 10] }), { x: 184, y: 40, w: 126, h: 176 }, 'r')];
  fine('2つのグラフ', paper([...l.base(), ...l.put(l.g.line('f', 2, 0)), ...r.base(), ...r.put(r.g.line('f', 1, 3))], 256, '…', isScaleNum));
});

/* 出題の数え方が変わっても、同じ種なら同じ問題が出る（リンクや復習で、同じ問題にもどれるように） */
test('linear：同じ種なら、同じ問題', () => {
  for (const lv of [1, 2, 3, 4]) {
    const one = theme.make(lv, makeTools(seeded('again'))),
      two = theme.make(lv, makeTools(seeded('again')));
    assert.deepEqual(one, two);
  }
});
