/* 一次関数の利用：答えを、式をつくらない別の方法で確かめる。
 * 場面をそのまま計算する関数 f（1分ずつ足す・2人の場所の差・三角形の面積を座標で出す、など）を用意して、
 *   ・「その時間の値」は f(x) と同じか
 *   ・「その値になる時」は f(x)＝y になっているか、数え落としがないか（グラフの端から端まで細かく調べる）
 * を見る。 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nodesStr, type Vals } from '../../src/kit/vals.ts';
import { theme } from '../../src/steps/lineuse/theme.ts';
import { checkTheme, mathIn, problems, solveOf, throwsUser } from '../theme-kit.ts';

checkTheme(theme);

const num = (s: string): number => {
  const t = s.replace(/−/g, '-').trim();
  const m = /^(-?)\[(\d+)\/(\d+)\]$/.exec(t);
  return m ? ((m[1] ? -1 : 1) * Number(m[2])) / Number(m[3]) : Number(t);
};
const field = (v: Vals): string[] => v.f.map((f) => nodesStr(f));
const nums = (v: Vals): number[] => field(v).map(num);
/** 答えの文の、数だけの部分 */
const got = (ans: string): number[] => mathIn(ans).map(num).filter((x) => Number.isFinite(x));
const near = (a: number, b: number): boolean => Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(b));

type F = (x: number) => number;
interface Model {
  f: F;
  /** 調べる時間のはし */
  end: number;
  ask: 'y' | 'x';
  q: number;
}
type XY = [number, number];
/** 三角形の面積（座標から） */
const area = (...p: XY[]): number => Math.abs(p.reduce((s, a, i) => s + a[0] * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * a[1], 0)) / 2;
/** 折れ線の道の上を、s だけ進んだ所 */
function along(ps: XY[], s: number): XY {
  for (let i = 0; i + 1 < ps.length; i++) {
    const L = Math.hypot(ps[i + 1][0] - ps[i][0], ps[i + 1][1] - ps[i][1]);
    if (s <= L + 1e-9) return [ps[i][0] + ((ps[i + 1][0] - ps[i][0]) * s) / L, ps[i][1] + ((ps[i + 1][1] - ps[i][1]) * s) / L];
    s -= L;
  }
  return ps[ps.length - 1];
}
/** 折れ目の表から、その時刻の値を、比で出す */
const lerpList =
  (xs: number[], ys: number[]): F =>
  (x) => {
    const i = Math.max(
      0,
      xs.findIndex((v, k) => k > 0 && x <= v + 1e-9) - 1,
    );
    return ys[i] + ((ys[i + 1] - ys[i]) * (x - xs[i])) / (xs[i + 1] - xs[i]);
  };

/** 場面を、そのまま計算する */
function model(v: Vals): Model | null {
  const o = v.o,
    n = nums(v);
  const ask = (a: string): 'x' | 'y' => (a === 'x' || a === 'when' ? 'x' : 'y');
  if (v.k === 'grow') {
    const s = ['heat', 'spring', 'pool'].includes(String(o[0])) ? 1 : -1;
    return { f: (x) => n[0] + s * n[1] * x, end: 1000, ask: ask(o[1]), q: n[2] };
  }
  if (v.k === 'two') {
    /* 2点からの比で、のばす */
    const [x0, y0, x1, y1] = n;
    return { f: (x) => y0 + ((x - x0) / (x1 - x0)) * (y1 - y0), end: 2000, ask: ask(o[1]), q: n[4] };
  }
  if (v.k === 'free') {
    const [k, b, a, q] = n;
    return { f: (x) => (x > k ? b + a * (x - k) : b), end: k * 30 + 100, ask: ask(o[0]), q };
  }
  if (v.k === 'rest') {
    const [ts, ds] = field(v)
      .slice(0, 2)
      .map((s) => s.split(',').map(num));
    return { f: lerpList(ts, ds), end: ts[ts.length - 1], ask: ask(o[0]), q: n[2] };
  }
  if (v.k === 'gap') {
    const [va, t, vb, q] = n;
    return { f: (x) => va * x - vb * Math.max(0, x - t), end: (vb * t) / (vb - va), ask: ask(o[0]), q };
  }
  if (v.k === 'tank') {
    const [y0, r1, t, r2, q] = n;
    return { f: (x) => y0 + r1 * x + r2 * Math.max(0, x - t), end: t * 26, ask: ask(o[0]), q };
  }
  if (v.k === 'wall') {
    const [s1, s2, h, r, q] = n;
    /* 入った水を、左 → 右 → 全体 の順にくばる */
    const f: F = (x) => {
      const w = r * x;
      if (w <= s1 * h) return w / s1;
      if (w <= (s1 + s2) * h) return h;
      return h + (w - (s1 + s2) * h) / (s1 + s2);
    };
    return { f, end: (((s1 + s2) * h) / r) * 9, ask: ask(o[0]), q };
  }
  if (v.k === 'dan') {
    const [s1, h, s2, r, q] = n;
    /* 入った水の体積を、下の段 → 上の段 の順にくばる */
    const f: F = (x) => (r * x <= s1 * h ? (r * x) / s1 : h + (r * x - s1 * h) / s2);
    return { f, end: ((s1 * h) / r) * 13, ask: ask(o[0]), q };
  }
  if (v.k === 'dot' || v.k === 'dotr') {
    const [a, b, s, q] = n;
    const A: XY = [0, a],
      B: XY = [0, 0],
      C: XY = [b, 0],
      D: XY = [b, a];
    const way = v.k === 'dotr' ? [A, B, C] : o[0] === 'abcd' ? [A, B, C, D] : [B, C, D, A];
    const f: F = (x) => {
      const P = along(way, s * x);
      return v.k === 'dotr' ? area(A, P, C) : o[0] === 'abcd' ? area(A, P, D) : area(A, B, P);
    };
    const len = v.k === 'dotr' ? a + b : o[0] === 'abcd' ? 2 * a + b : 2 * b + a;
    return { f, end: len / s, ask: ask(o[v.k === 'dotr' ? 0 : 1]), q };
  }
  if (v.k === 'dot2') {
    const [a, b, p, s, q] = n;
    const f: F = (x) => area([0, a], [0, 0], [o[0] === 'cb' ? b - s * x : s * x, 0], [p * x, a]);
    return { f, end: b / Math.max(p, s), ask: 'x', q };
  }
  if (v.k === 'ovl') {
    const [h1, w1, h2, w2, s, q] = n;
    /* アは [−w1+sx, sx]、イは [0, w2] */
    const f: F = (x) => Math.min(h1, h2) * Math.max(0, Math.min(s * x, w2) - Math.max(s * x - w1, 0));
    return { f, end: (w1 + w2) / s, ask: ask(o[0]), q };
  }
  return null;
}
/** f(x)＝q になる所を、細かく調べて数える（まっすぐな部分をはさむので、符号の変わり目で足りる）。平らな所は null */
function crossings(m: Model): number | null {
  const n = 40000,
    h = m.end / n;
  let c = 0,
    run = 0;
  let s0 = Math.sign(m.f(0) - m.q);
  for (let i = 1; i <= n; i++) {
    const d = m.f(i * h) - m.q,
      s = Math.abs(d) < 1e-9 ? 0 : Math.sign(d);
    run = s === 0 ? run + 1 : 0;
    if (run > 3) return null;
    if (s !== 0) {
      if (s0 !== 0 && s !== s0) c++;
      s0 = s;
    }
  }
  return c;
}

/** そのほかの型の、確かめ方 */
function special(v: Vals, ans: string, code: string): void {
  const n = nums(v),
    g = got(ans),
    at = `?q=${code}：${ans}`;
  if (v.k === 'fee') {
    const A: F = (x) => n[0] + n[1] * x,
      B: F = (x) => n[2] + n[3] * x;
    if (v.o[1] === 'same') {
      assert.ok(near(A(g[0]), B(g[0])) && near(A(g[0]), g[1]), at);
      assert.equal(/少なければ(.)/.test(ans), true, at);
    } else {
      /* 1回ずつ数えて、はじめて B が安くなる回数 */
      let k = 0;
      while (B(k) >= A(k)) k++;
      assert.equal(g[0], k, at);
    }
  } else if (v.k === 'feeat') {
    const A = n[0] + n[1] * n[4],
      B = n[2] + n[3] * n[4];
    assert.ok(near(g[0], Math.abs(A - B)), at);
    assert.ok(ans.includes(A < B ? 'A' : 'B'), at);
  } else if (v.k === 'cap') {
    const f: F = (x) => n[1] + n[2] * Math.max(0, x - n[0]);
    assert.ok(near(f(g[0]), n[3]), at);
  } else if (v.k === 'meet') {
    const [d, va, vb, t] = n;
    assert.ok(near(va * g[0] + vb * (g[0] - t), d) && near(g[1], va * g[0]), at);
  } else if (v.k === 'chase') {
    const [va, t, vb, d] = n;
    /* 1分の 1/100 ずつ進めて、駅に着くまでに追いつくか */
    let hit = false;
    for (let x = t; va * x < d - 1e-9; x += 0.01) if (vb * (x - t) >= va * x - 1e-6) hit = true;
    if (!hit) assert.match(ans, /追いつけない/, at);
    else assert.ok(near(va * g[0], vb * (g[0] - t)) && near(va * g[0], g[1]), at);
  } else if (v.k === 'bus') {
    const [d, T, s, w] = n;
    /* バスの場所を、往復の時こくから直接出す */
    const bus: F = (x) => {
      const c = 2 * (T + s),
        r = ((x % c) + c) % c;
      return r <= T ? (d * r) / T : r <= T + s ? d : r <= 2 * T + s ? d - (d * (r - T - s)) / T : 0;
    };
    const x = g[0];
    assert.ok(near(bus(x), w * x), at);
    /* はじめの1回をのぞいて、出会う回数を数える */
    let c = 0,
      pv = 1;
    for (let u = 0.01; u < x - 1e-6; u += 0.003) {
      const z = Math.sign(bus(u) - w * u);
      if (z && z !== pv) c++;
      if (z) pv = z;
    }
    assert.equal(c, v.o[0] === 'over' ? 1 : 0, at);
  } else if (v.k === 'read') {
    const [ts, ds] = field(v).map((s) => s.split(',').map(num));
    const sp = ts.slice(1).map((x, i) => Math.abs((ds[i + 1] - ds[i]) / (x - ts[i])));
    if (v.o[0] === 'stop') assert.ok(near(g[0], ts.slice(1).reduce((s, x, i) => s + (ds[i + 1] === ds[i] ? x - ts[i] : 0), 0)), at);
    else assert.ok(near(g[g.length - 1], v.o[0] === 'first' ? sp[0] : v.o[0] === 'last' ? sp[sp.length - 1] : Math.max(...sp)), at);
  } else if (v.k === 'empty') {
    const [y0, r1, t, r2] = n;
    assert.ok(near(y0 - r1 * Math.min(t, g[0]) - r2 * Math.max(0, g[0] - t), 0), at);
  } else if (v.k === 'dread') {
    const [x1, x2, k] = n,
      s = v.o[0] === 'v' ? k : k / x1;
    const [AB, BC] = v.o[0] === 'v' ? [g[0], g[1]] : [k, g[1]];
    if (v.o[0] === 'ab') assert.ok(near(g[0], s), at);
    assert.ok(near(AB / s, x1) && near((AB + BC) / s, x2) && near(num(ans.match(/\$([\d.[\]/]+)'cm'\^2\$/)![1]), area([0, AB], [0, 0], [BC, AB])), at);
  } else if (v.k === 'dotx') {
    /* 「式（変域）」を読んで、変域の中の点で、座標から出した面積とくらべる */
    const [a, b, s] = n,
      way = v.o[0];
    const m = model({ ...v, k: way === 'abc' ? 'dotr' : 'dot', o: way === 'abc' ? ['when'] : [way, 'when'], f: [...v.f, v.f[0]] })!;
    const parts = [...ans.matchAll(/\*\*\$y=([^$]*)\$\*\*（\$([^$]+)≦x≦([^$]+)\$）/g)];
    assert.equal(parts.length, way === 'abc' ? 2 : 3, at);
    let from = 0;
    for (const [, e, l, r] of parts) {
      const [x0, x1] = [num(l), num(r)];
      assert.ok(near(x0, from), at);
      from = x1;
      /* ax+b の形を、係数と定数に分けて読む */
      const t = e.replace(/−/g, '-'),
        k = /^(-?(?:\[\d+\/\d+\]|[\d.]*))x(.*)$/.exec(t);
      const A = k ? (k[1] === '' ? 1 : k[1] === '-' ? -1 : num(k[1])) : 0,
        B = k ? (k[2] ? num(k[2].replace('+', '')) : 0) : num(t);
      for (const w of [0, 0.3, 0.8, 1]) {
        const x = x0 + (x1 - x0) * w;
        assert.ok(near(A * x + B, m.f(x)), `${at}：x=${x} で ${A * x + B} と ${m.f(x)}`);
      }
    }
    assert.ok(near(from, (way === 'abc' ? a + b : way === 'abcd' ? 2 * a + b : 2 * b + a) / s), at);
  } else if (v.k === 'tab') {
    /* 最小二乗法の直線からも、大きくはなれない */
    const [xs, ys] = field(v).map((s) => s.split(',').map(num)),
      mx = xs.reduce((a, b) => a + b) / xs.length,
      my = ys.reduce((a, b) => a + b) / ys.length;
    const a = xs.reduce((s, x, i) => s + (x - mx) * (ys[i] - my), 0) / xs.reduce((s, x) => s + (x - mx) ** 2, 0);
    const back = v.o[1] === 'x';
    const want = my + a * ((back ? g[0] : n[2]) - mx),
      span = Math.max(...ys) - Math.min(...ys);
    assert.ok(Math.abs(want - (back ? n[2] : g[0])) < span * 0.15, `${at}（最小二乗法では ${want}）`);
  } else assert.fail(`確かめ方の無い型：${v.k}`);
}
function verify(v: Vals, ans: string, code: string): void {
  const m = model(v);
  if (!m) return special(v, ans, code);
  const g = got(ans),
    at = `?q=${code}：${ans}`;
  if (m.ask === 'y') {
    const a = v.k === 'dot' || v.k === 'dotr' || v.k === 'ovl' ? num(ans.match(/\$([^$]*?)'cm'\^2\$/)![1]) : g[0];
    assert.ok(near(a, m.f(m.q)), `${at} のはずが ${m.f(m.q)}`);
    return;
  }
  const c = crossings(m);
  if (c === null) {
    /* ずっと同じ値の区間：両はしと、まん中 */
    const i = ans.includes('から') ? g.slice(0, 2) : [];
    assert.ok(i.length === 2 && [i[0], (i[0] + i[1]) / 2, i[1]].every((x) => near(m.f(x), m.q)), at);
    return;
  }
  const xs = [...ans.matchAll(/\*\*(?:標高 )?\$([^$]*)\$/g)].map((u) => num(u[1]));
  assert.ok(xs.length > 0 && xs.every((x) => near(m.f(x), m.q)), at);
  /* ちょうど折れ目の頂点で1回だけふれるときは、符号が変わらない */
  assert.ok(xs.length === c || (c === 0 && xs.length === 1), `${at}：答えは ${c} こ`);
}

for (const lv of [1, 2, 3, 4])
  test(`lineuse：レベル${lv} の答えが、場面をそのまま計算したものと合う`, () => {
    const kinds = new Set<string>();
    for (const { v, sol, code } of problems(theme, lv, 200, 'ans')) {
      kinds.add(v.k + v.o.join());
      verify(v, sol.answer, code);
    }
    assert.ok(kinds.size >= 4, [...kinds].join(' '));
  });

test('lineuse：どの選択肢も、正しいものと同じ文にならない', () => {
  for (const lv of [1, 2, 3, 4])
    for (const { sol, code } of problems(theme, lv, 60, 'quiz'))
      for (const g of sol.G)
        for (const q of g.quiz ?? []) {
          const all = [q.ok, ...q.ng.map((x) => x.a)];
          assert.equal(new Set(all).size, all.length, `?q=${code}：${all.join(' / ')}`);
        }
});

test('lineuse：入力の例は、どれも正しく解ける', () => {
  for (const k of theme.kinds)
    for (const v of k.ex) {
      const s = theme.solve(theme.read(v)).answer;
      if (/(ならない|同じになることはない|追いつけない|出会わない)/.test(s)) continue;
      verify(v, s, `${k.k} ${field(v).join(' ')}`);
    }
});

test('lineuse：特別な場合', () => {
  const a = (k: string, f: (string | number)[], o: string[] = []): string => solveOf(theme, k, f, o).answer;
  /* 値がずっと同じ区間・ちょうど頂点 */
  /* 単元の定番：水そうに水を入れる・ガソリンがへる */
  assert.deepEqual(got(a('grow', [10, 3, 40], ['pool', 'x'])), [10]);
  assert.deepEqual(got(a('two', [20, 38, 100, 30, 0], ['fuel', 'x'])), [400]);
  assert.match(a('dot', [6, 8, 2, 24], ['abcd', 'when']), /3\$ 秒後から \$7/);
  assert.deepEqual(got(a('dotr', [6, 8, 2, 24], ['when'])), [3]);
  assert.match(a('wall', [200, 300, 12, 600, 12], ['when']), /4\$ 分後から \$10/);
  assert.match(a('free', [5, 2000, 300, 2000], ['x']), /ずっと/);
  /* 出会わない・追いつけない・ならない */
  assert.match(a('meet', [1000, 100, 50, 10]), /出会わない/);
  assert.match(a('chase', [80, 5, 80, 2000]), /追いつけない/);
  assert.match(a('chase', [80, 5, 60, 2000]), /追いつけない/);
  assert.match(a('fee', [500, 20, 1000, 20], ['call', 'same']), /同じになることはない/);
  assert.match(a('grow', [20, 5, 18], ['heat', 'y']), /ならない/);
  /* 交点がちょうど整数の「何回から」は、次の回 */
  assert.equal(got(a('fee', [0, 300, 1000, 100], ['gym', 'from']))[0], 6);
  assert.equal(got(a('fee', [0, 300, 1100, 100], ['gym', 'from']))[0], 6);
  /* わり切れない答え */
  assert.deepEqual(got(a('meet', [1000, 70, 80, 0]))[0], 20 / 3);
  /* 時速・km。0.5 時間は 30 分 */
  assert.match(a('chase', [4, 1, 12, 20], ['km']), /1\.5\$ 時間後\*\*（1 時間 30 分）.*6\$ km/);
  assert.match(a('meet', [32, 4, 12, 0], ['km']), /2\$ 時間後.*8\$ km/);
  assert.match(a('read', ['0,2,3,4.5', '0,8,8,26'], ['last', 'km']), /時速 \$12\$ km/);
  assert.match(a('rest', ['0,2,3,5', '0,24,24,0', 6], ['when', 'km']), /30 分.*4\.5\$ 時間後/);
  /* 段のある水そう：ちょうど段の高さ、上のほうがせまい水そう */
  assert.deepEqual(got(a('dan', [200, 12, 600, 600, 12], ['when'])), [4]);
  assert.deepEqual(got(a('dan', [600, 5, 200, 500, 10], ['at'])), [15]);
  assert.equal(got(a('fee', [80000, 12000, 110000, 6000], ['fridge', 'from']))[0], 6);
});

/** 1つの問題の、画面に出る文をぜんぶつないだもの */
function words(k: string, f: (string | number)[], o: string[] = []): string {
  const out: string[] = [];
  const walk = (v: unknown, key = ''): void => {
    if (typeof v === 'string') out.push(v);
    else if (v && typeof v === 'object' && key !== 'fig' && key !== 'play') for (const [n, u] of Object.entries(v)) walk(u, n);
  };
  walk(solveOf(theme, k, f, o));
  return out.join('\n');
}

test('lineuse：見直しで見つけた、おかしな文が出ない', () => {
  /* y の値から x を求めるとき、意味のない式（y=4x+212）ではなく「y の値を x に入れた」まちがいを出す */
  const w = words('grow', [20, 4, 48], ['heat', 'x']);
  assert.ok(!w.includes('4x+212') && w.includes('4×48+20'), 'y を x に入れたまちがい');
  /* ぴったり一直線にならぶ表では、「ぴったり一直線」をまちがいにしない */
  const t = words('tab', ['0,2,4,6', '20,30,40,50', 10], ['heat', 'y']);
  assert.ok(!t.includes('ぴったり一直線') && !t.includes('少しずれる'));
  assert.ok(words('tab', ['0,2,4,6,8', '20,30,41,49,60', 10], ['heat', 'y']).includes('ぴったり一直線'));
  /* 切片が 0 の区間を「切片 0 の一次関数」とよばない */
  assert.ok(!words('wall', [200, 300, 12, 600, 14], ['at']).includes('切片 $0$ の一次関数'));
  /* 時速の問題に、分や m がまざらない */
  for (const [k, f, o] of [['meet', [32, 4, 12, 1], ['km']], ['chase', [4, 2, 12, 20], ['km']], ['chase', [4, 2, 12, 9], ['km']], ['chase', [4, 2, 3, 20], ['km']], ['read', ['0,2,3,4.5', '0,8,8,26'], ['fast', 'km']], ['rest', ['0,2,3,5', '0,24,24,0', 6], ['when', 'km']], ['rest', ['0,2,3,5', '0,24,24,0', 4], ['at', 'km']]] as [string, (string | number)[], string[]][]) {
    const s = words(k, f, o).replace(/（(\d+ 時間 )?\d+ 分）/g, '');
    const bad = s.match(/.{0,20}(分速|\d\$? 分[^の]|1分|何分|分間|\$ m[^a-z]).{0,12}/);
    assert.equal(bad, null, `${k} ${f}：${bad?.[0]}`);
  }
  /* 文字式の長さは、かっこでくくってから単位をつける */
  for (const [k, f, o] of [['dot', [6, 8, 2, 12], ['abcd', 'when']], ['dot2', [6, 12, 1, 2, 30], ['cb']], ['ovl', [4, 6, 5, 10, 2, 7], ['at']]] as [string, (string | number)[], string[]][]) {
    const bad = [...words(k, f, o).matchAll(/\$([^$\n]+)\$ cm/g)].map((m) => m[1]).filter((e) => /.[-−+]/.test(e) && !/^\(.*\)$/.test(e) && !e.includes('='));
    assert.deepEqual(bad, [], k);
  }
});

test('lineuse：解けない入力は、画面に出せる文で断る', () => {
  const no = (k: string, f: (string | number)[], o: string[] = [], part?: string): void => throwsUser(theme, k, f.map(String), o, part);
  no('grow', ['', 5, 8], ['heat', 'y']);
  no('grow', [20, 5, 10], ['heat', 'x'], '大きい数');
  no('two', [2, 30, 2, 45, 10], ['heat', 'y'], '同じ');
  no('two', [2, 45, 5, 30, 10], ['heat', 'y'], 'ふえる');
  no('tab', ['0,2,4', '20,60,25', 8], ['heat', 'y'], '一直線');
  no('tab', ['0,2,4', '20,30,40,50', 8], ['heat', 'y'], '同じ数');
  no('fee', [500, 20, 500, 20], ['call', 'same'], '同じ');
  no('free', [5, 2000, 300, 1500], ['x'], '2000');
  no('meet', [0, 60, 90, 0]);
  no('chase', [60, 60, 100, 3000], [], '着いて');
  no('read', ['0,10,20', '0,600,1400'], ['stop'], '止まって');
  no('read', ['0,10', '0,600'], ['first']);
  no('read', ['5,10,15', '0,600,600'], ['stop'], '0 から');
  no('rest', ['0,10,15,25', '0,600,600,1400', 2000], ['when'], '1400');
  no('bus', [600, 6, 4, 200], ['back'], '速く');
  no('gap', [160, 10, 60, 5], ['at'], '速く');
  no('gap', [60, 10, 160, 900], ['when'], '600');
  no('tank', [10, 2, 5, 4, 5], ['when'], '10');
  no('empty', [20, 5, 8, 2], [], '空');
  no('wall', [200, 300, 12, 600, 9999], ['when']);
  no('dot', [6, 8, 2, 30], ['abcd', 'when'], '24');
  no('dot', [6, 8, 2, 11], ['abcd', 'at'], '10');
  no('dot', [6, 0, 2, 11], ['abcd', 'at']);
  no('dotr', [6, 8, 2, 25], ['when'], '24');
  no('dot2', [6, 12, 2, 2, 27], ['cb'], '変わりません');
  no('ovl', [4, 6, 5, 10, 2, 25], ['when'], '24');
  no('dread', [7, 3, 2], ['v'], 'あと');
  no('dan', [200, 12, 200, 600, 10], ['at'], '段');
  no('dan', [200, 12, 600, 600, 999], ['at'], '大きすぎ');
  no('dan', [200, 0, 600, 600, 9], ['at']);
  no('dotx', [6, 0, 2], ['abcd']);
  no('dotx', [6, 100, 2], ['abc'], 'ちがいすぎ');
  no('meet', [500, 4, 5, 0], ['km'], '2 日');
  no('rest', ['0,18,22,32', '9,1260,1260,2160', 2], ['when', 'm'], '9 m'); // 答えの文が、空になっていた
});
