/* 式の利用：答えと途中の式を、解き方とは別の方法（数を入れて計算する・ぜんぶ数える・図形の公式）で確かめる。 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lineText } from '../../src/kit/line.ts';
import type { KitSolution } from '../../src/kit/theme.ts';
import { nodesStr, vals, type Vals } from '../../src/kit/vals.ts';
import { theme } from '../../src/steps/calcuse/theme.ts';
import { checkTheme, mathIn, problems, solveOf, throwsUser } from '../theme-kit.ts';

checkTheme(theme);

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
const mod = (a: number, q: number): number => ((a % q) + q) % q;
const range = (a: number, b: number): number[] => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const near = (a: number, b: number): boolean => Math.abs(a - b) < 1e-7 * Math.max(1, Math.abs(a));

/** 画面の式を、文字に数を入れて計算する。計算できない行（言葉・＝の入った行）は null */
function ev(s: string, env: Record<string, number>): number | null {
  const t = s
    .replace(/#[a-z]\{([^{}]*)\}/g, '$1')
    .replace(/\[([^[\]/]+)\/([^[\]/]+)\]/g, '(($1)/($2))')
    .replace(/[\s\\]/g, '')
    .replace(/−/g, '-')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/\^\{(\d+)\}|\^(\d)/g, (_, a, b) => `**${a ?? b}`)
    .replace(/²/g, '**2')
    .replace(/³/g, '**3')
    .replace(/[{]/g, '(')
    .replace(/[}]/g, ')');
  if (!t || /[^0-9a-zℓπ+\-*/().]/.test(t)) return null;
  const js = t
    .replace(/([0-9a-zπ)])(?=[a-zπ(])/g, '$1*')
    /* −3**2 は JavaScript では書けないので、0− の形にする */
    .replace(/(^|\()-/g, '$10-')
    .replace(/[a-zπ]/g, (c) => (c === 'π' ? '(Math.PI)' : `(${env[c]})`));
  try {
    return Number(new Function(`return ${js}`)());
  } catch {
    return null;
  }
}
const ENVS = [0, 1].map((k) => Object.fromEntries([...'abcdefghijklmnopqrstuvwxyz'].map((c, i) => [c, ((i * 7 + 3 * k) % 11) + 2])));
const num = (s: string): number => {
  const v = ev(s, ENVS[0]);
  assert.ok(v !== null, `計算できない：${s}`);
  return v;
};

/** 「=」でつながった行の値が、全部同じか。たしかめた行の数を返す。env があるときは、その値で計算する */
function chain(sol: KitSolution, code: string, envs: Record<string, number>[], skipEq = false): number {
  let cur: string | null = null,
    n = 0;
  for (const s of sol.S) {
    const runs: { eq: boolean; s: string }[] = [];
    let last = '';
    for (const l of s.lines) {
      const tx = lineText(l);
      if (l.kind === 'calc') runs.push({ eq: true, s: tx.replace(/^\s*=/, '') });
      else if (l.kind === 'calc0' && (last === 'calc' || last === 'calc0') && runs.length && !tx.includes('=') && !runs[runs.length - 1].s.includes('=')) runs[runs.length - 1].s += tx;
      else runs.push({ eq: false, s: tx });
      last = l.kind;
    }
    for (const r of runs) {
      /* 「S＝…」「n＝2026 とおくと」の行は、＝の右がわから つながりを見る */
      const body = r.s.includes('=') ? r.s.slice(r.s.lastIndexOf('=') + 1) : r.s;
      if (r.eq && cur !== null)
        for (const e of envs) {
          const a = ev(cur, e),
            b = ev(body, e);
          if (a === null || b === null) continue;
          assert.ok(near(a, b), `?q=${code}：${cur} と ${body} の値がちがう（${a}、${b}）`);
          n++;
        }
      /* 公式そのものや、言葉の行は、つながりに入れない */
      const seen = ev(body, envs[0] ?? {});
      if (seen !== null && Number.isFinite(seen) && !(skipEq && r.s.includes('=') && !r.eq)) cur = body;
    }
  }
  return n;
}

/* ---- 数の性質：例をたくさん計算して、結論の文と合うか見る ---- */

const NS = range(1, 30);
const CLS: Record<string, (n: number) => number> = { int: (n) => n, even: (n) => 2 * n, odd: (n) => 2 * n + 1 };
/** 結論の文が、組（使った数たち xs と、その答え v）のぜんぶで正しいか */
function holds(ends: string, rows: { xs: number[]; v: number }[]): boolean {
  const all = (f: (r: { xs: number[]; v: number }) => boolean): boolean => rows.every(f);
  const sum = (a: number[]): number => a.reduce((x, y) => x + y, 0);
  const mid = (xs: number[]): number => sum(xs) / xs.length;
  let m: RegExpMatchArray | null;
  if ((m = ends.match(/^(\d+)の倍数になる(（まん中の数の(\d+)倍）)?$/))) return all((r) => r.v % Number(m![1]) === 0) && (!m[3] || all((r) => r.v === Number(m![3]) * mid(r.xs)));
  if (ends === '奇数になる') return all((r) => mod(r.v, 2) === 1);
  if (ends === '偶数になる') return all((r) => mod(r.v, 2) === 0);
  if (ends === '3でわると2余る数になる') return all((r) => mod(r.v, 3) === 2);
  if (/^[24]つの数の和に等しい$/.test(ends)) return all((r) => r.v === sum(r.xs) && r.xs.length === Number(ends[0]));
  if ((m = ends.match(/^2つの数の和の \$(\d+)\$ 倍になる$/))) return all((r) => r.v === Number(m![1]) * sum(r.xs));
  if ((m = ends.match(/^いつも \$(\d+)\$ になる/))) return all((r) => r.v === Number(m![1]));
  if ((m = ends.match(/^間の(奇|偶)数の2乗になる$/))) return all((r) => r.v === mid(r.xs) ** 2 && mod(mid(r.xs), 2) === (m![1] === '奇' ? 1 : 0));
  if (ends === 'まん中の数の2乗になる') return all((r) => r.v === mid(r.xs) ** 2);
  return false;
}
/** その問題の計算を、はじめの問題文どおりに作る */
function rowsOf(v: Vals): { xs: number[]; v: number }[] | null {
  const o = v.o,
    f = v.f.map((x) => Number(nodesStr(x)));
  const seq = (k: number, ty: string): number[][] => NS.map((n) => range(n, n + k - 1).map(CLS[ty]));
  switch (v.k) {
    case 'cons2':
      return seq(2, o[0]).map((xs) => ({ xs, v: o[1] === 'sd' ? xs[1] ** 2 - xs[0] ** 2 : o[1] === 'p1' ? xs[0] * xs[1] + 1 : xs[0] ** 2 + xs[1] ** 2 }));
    case 'cons3':
      return seq(3, o[0]).map((xs) => ({ xs, v: { mid: xs[1] ** 2 - xs[0] * xs[2], ends: xs[2] ** 2 - xs[0] ** 2, p1: xs[0] * xs[2] + 1, ss: xs[0] ** 2 + xs[1] ** 2 + xs[2] ** 2 }[o[1]]! }));
    case 'cons4':
      return seq(4, o[0]).map((xs) => ({ xs, v: xs[2] * xs[3] - xs[0] * xs[1] }));
    case 'odds':
      return NS.flatMap((a) => NS.map((b) => {
        const [x, y] = [2 * Math.max(a, b) + 1, 2 * Math.min(a, b) + 1];
        return { xs: [x, y], v: { oo: x * y, eo: 2 * a * (2 * b + 1), o1: x * x - 1, od: x * x - y * y }[o[0]]! };
      }));
    case 'dig':
      return range(10, 99).map((x) => ({ xs: [x], v: x * x - (10 * (x % 10) + Math.floor(x / 10)) ** 2 }));
    case 'chg':
      return NS.map((n) => (o[0] === 'mid' ? { xs: [n], v: (n + f[0]) ** 2 - n * (n + 2 * f[0]) } : { xs: [n, n + f[0]], v: (n + f[0]) ** 2 - n ** 2 }));
    case 'four': {
      /* 本物の表を作って、わくの中の数をひろう */
      const w = f[0],
        at = (r: number, c: number): number => r * w + c + 1;
      return range(0, 5).flatMap((r) =>
        range(0, w - (o[0] === 'x2' ? 2 : 3)).map((c) =>
          o[0] === 'cross'
            ? { xs: [], v: at(r + 1, c) * at(r + 1, c + 2) - at(r, c + 1) * at(r + 2, c + 1) }
            : { xs: [], v: ((k) => at(r, c + k) * at(r + k, c) - at(r, c) * at(r + k, c + k))(o[0] === 'x2' ? 1 : 2) },
        ),
      );
    }
  }
  return null;
}

/* ---- 答えのたしかめ ---- */

/** はじめの n 番目を、置き方どおりに数える */
function stones(k: string, n: number): number {
  let c = 0;
  if (k === 'frame') {
    for (const x of range(0, n)) for (const y of range(0, n)) if (x === 0 || y === 0 || x === n || y === n) c++;
  } else if (k === 'tile') {
    for (const x of range(0, n + 1)) for (const y of range(0, n + 1)) if (x === 0 || y === 0 || x === n + 1 || y === n + 1) c++;
  } else if (k === 'odd') for (const i of range(1, n)) c += 2 * i - 1;
  else if (k === 'near') c = n * (n + 2) + 1;
  else for (const i of range(1, n)) c += i + (i - 1);
  return c;
}
/** 道の面積：外がわの図形から内がわの図形をひく。[π のない部分、π の係数] */
function band(v: Vals): [number, number] {
  const f = v.f.map((x) => Number(nodesStr(x)));
  if (v.k === 'rroad') return [(f[0] + 2 * f[2]) * (f[1] + 2 * f[2]) - f[0] * f[1], 0];
  if (v.k === 'track') return [2 * f[0] * f[2], (f[1] + f[2]) ** 2 - f[1] ** 2];
  if (v.k === 'fan') return [0, (((f[0] + f[1]) ** 2 - f[0] ** 2) * f[2]) / 360];
  return v.o[0] === 'sq' ? [(f[0] + 2 * f[1]) ** 2 - f[0] ** 2, 0] : [0, (f[0] + f[1]) ** 2 - f[0] ** 2];
}

/** 型ごとの、答えのたしかめ。まちがっていたら文を返す */
function wrong(v: Vals, sol: KitSolution, shown: string[]): string | null {
  const f = v.f.map(nodesStr),
    A = sol.answer,
    ms = mathIn(A);
  const eq = (want: number): string | null => (ms.length === 1 && near(num(ms[0]), want) ? null : `${want} のはずが ${A}`);
  const rows = rowsOf(v);
  if (rows) return holds(A, rows) ? null : `結論がちがう：${A}（${rows.slice(0, 4).map((r) => r.v)}）`;
  switch (v.k) {
    case 'num':
      return eq(num(f[0]));
    case 'fast':
      return eq(Number(f[0]) * Number(f[1]));
    case 'val1':
    case 'val2':
      return eq(ev(f[0], { x: num(f[1]), y: f[2] ? num(f[2]) : 0 })!);
    case 'pmv': {
      const s = num(f[0]),
        d = num(f[1]);
      return eq(((s + d) / 2) ** 2 - ((s - d) / 2) ** 2);
    }
    case 'sym': {
      /* 本当に x と y を求めて、求める式（問題の欄に出る式）に入れる */
      return eq(ev(shown[0], xyOf(v))!);
    }
    case 'facn': {
      const c = Number(f[0]);
      const ns = range(1, 400).filter((n) => range(-400, 400).some((p) => p !== 0 && c % p === 0 && p + c / p === n));
      return ms.slice(1).map(num).join() === ns.join() || ms.map(num).join() === ns.join() ? null : `${ns} のはずが ${A}`;
    }
    case 'dsq': {
      const N = Number(f[0]),
        ps = range(1, 300).flatMap((y) => range(y + 1, y + 300).filter((x) => x * x - y * y === N).map((x) => [x, y]));
      const got = ms.join().match(/\d+/g)!.map(Number);
      if (v.o[0] === 'nk') return [...got].sort((a, b) => a - b).join() === ps.map((p) => p[1]).sort((a, b) => a - b).join() ? null : `${ps} のはずが ${A}`;
      return range(0, got.length / 2 - 1).map((i) => got.slice(2 * i, 2 * i + 2).join()).sort().join('/') === ps.map((p) => p.join()).sort().join('/') ? null : `${ps} のはずが ${A}`;
    }
    case 'road':
    case 'rroad':
    case 'track':
    case 'fan': {
      const [a, b] = band(v),
        want = a + b * Math.PI;
      /* 数でためした面積と、文字の式に数を入れた値の、両方を見る */
      const numeric = mathIn(sol.check!).flatMap((s) => s.split('=')).map((s) => ev(s, ENVS[0])).filter((x) => x !== null);
      if (!numeric.some((x) => near(x, want))) return `面積 ${want} が、たしかめに出てこない：${sol.check}`;
      const g = f.map(Number);
      const env: Record<string, number> = v.k === 'rroad' ? { p: g[0], q: g[1], a: g[2] } : v.k === 'track' ? { p: g[0], r: g[1], a: g[2] } : { p: g[0], r: g[0], a: g[1] };
      /* おうぎ形の答えの式には、もう中心角が入っている */
      return near(ev(ms[ms.length - 1], env)!, want) ? null : `文字の式がちがう：${A}`;
    }
    case 'geo': {
      const a = Number(f[0]),
        b = Number(f[1]),
        am = (a + b) / 2,
        mp = a - am;
      const half = (r: number): number => (Math.PI * r * r) / 2;
      const T: Record<string, [number, number]> = {
        sum: [a * a + b * b, 2 * (am ** 2 + mp ** 2)],
        dif: [a * a - b * b, 2 * (a + b) * mp],
        rec: [a * b, am ** 2 - mp ** 2],
      };
      const t = T[v.o[0]];
      if (t) return near(...t) && sol.check!.includes(`$${t[0]}$`) ? null : `両がわの値がちがう：${sol.check}`;
      /* ナイフの形：大きい半円から、2つの半円を…と、式どおりに計算して くらべる */
      const got = ev(ms[0], { a: a, b: b })!;
      const R = a + b;
      const want = v.o[0] === 'knife' ? KNIFE(a, b, half) : Math.PI * (R * R - a * a - b * b);
      return near(got, want) ? null : `${want / Math.PI}π のはずが ${A}`;
    }
    case 'pat': {
      const N = Number(f[0]),
        forms = mathIn(A.split('\n')[0]).filter((s) => /n/.test(s) && s !== 'n');
      for (const n of range(1, 12)) for (const s of forms) if (ev(s, { n }) !== stones(v.o[0], n)) return `${n}番目：${s} と、数えた ${stones(v.o[0], n)}`;
      return forms.length && num(ms[ms.length - 1]) === stones(v.o[0], N) ? null : `${N}番目は ${stones(v.o[0], N)}：${A}`;
    }
    case 'fastp':
      return range(1, 9).every((a) => range(0, 9).every((b) => (10 * a + b) * (10 * a + 10 - b) === 100 * a * (a + 1) + b * (10 - b))) ? null : 'しくみがちがう';
  }
  return `たしかめ方が無い型 ${v.k}`;
}
/** 直径 2a と 2b の半円を、直径 2(a+b) の半円からとった残り（アルベロス） */
const KNIFE = (a: number, b: number, half: (r: number) => number): number => half(a + b) - half(a) - half(b);

/** 和（差）と積、和と差 から、本当の x と y */
function xyOf(v: Vals): { x: number; y: number } {
  const [p, q] = v.f.map((s) => num(nodesStr(s)));
  if (v.k === 'pmv') return { x: (p + q) / 2, y: (p - q) / 2 };
  const x = (p + Math.sqrt(p * p + (v.o[0] === 'sum' ? -4 : 4) * q)) / 2;
  return { x, y: v.o[0] === 'sum' ? p - x : x - p };
}
const shownOf = (v: Vals): string[] => (theme.ask(theme.read(v)).lines ?? []).map(lineText);
const PER = process.env.FULL ? 800 : 200;

for (const lv of [1, 2, 3, 4])
  test(`式の利用：レベル${lv} の答えと途中の式が、別の計算と合う`, () => {
    let lines = 0;
    const kinds = new Set<string>();
    for (const { v, sol, code } of problems(theme, lv, PER, 'calc')) {
      kinds.add(v.k);
      const w = wrong(v, sol, shownOf(v));
      assert.equal(w, null, `?q=${code}：${w}`);
      /* 式の値の問題は、その値を入れて計算する。代入した行は数だけ、文字の行は文字のままで、同じ値になる */
      const f = v.f.map(nodesStr);
      const envs = v.k === 'val1' || v.k === 'val2' ? [{ x: num(f[1]), y: f[2] ? num(f[2]) : 0 }] : v.k === 'sym' || v.k === 'pmv' ? [xyOf(v)] : v.k === 'num' ? [{ n: Number((f[0].match(/\d+/g) ?? [0])[0]) }] : v.k === 'fastp' ? [{ a: 4, b: 3, c: 7 }] : ENVS;
      /* 速算は、「2＋8＝10」のような、たしかめの行が、つながりの前にある */
      lines += chain(sol, code, envs, v.k === 'fast');
      /* 問いの選択肢は、どれもちがう文。まちがいには、かならず一言がある */
      for (const g of sol.G)
        for (const q of g.quiz ?? []) {
          assert.equal(new Set([q.ok, ...q.ng.map((x) => x.a)]).size, q.ng.length + 1, `?q=${code}：同じ選択肢（${q.q}）`);
          assert.ok(q.ng.length && q.ng.every((x) => x.why), `?q=${code}：一言が無い（${q.q}）`);
        }
    }
    assert.ok(lines > PER, `「=」のつながりを ${lines} 行しか、たしかめていない`);
    assert.ok(kinds.size >= (lv === 1 ? 2 : 4), `型が少ない：${[...kinds]}`);
  });

test('式の利用：えらべる組み合わせは、ぜんぶ正しく解ける', () => {
  const F: Record<string, (string | number)[]> = { four: [8], pat: [17], chg: [4], facn: [-12], dsq: [21], road: [9, 3], rroad: [7, 11, 3], track: [30, 12, 4], fan: [9, 3, 120], geo: [9, 5], pmv: ['2.5', '-4'], sym: [-7, 10] };
  let n = 0;
  for (const kd of theme.kinds) {
    if (!kd.o?.length) continue;
    let combos: string[][] = [[]];
    for (const o of kd.o) combos = combos.flatMap((c) => o.items.map((x) => [...c, x.v]));
    for (const o of combos) {
      if (kd.k === 'sym' && o[0] === 'dif' && ['com', 'one', 'inv', 'rat'].includes(o[1])) continue;
      const sol = solveOf(theme, kd.k, F[kd.k] ?? [], o);
      const v: Vals = { k: kd.k, f: vals('x', F[kd.k] ?? []).f, o };
      if (kd.k === 'sym') continue;
      assert.equal(wrong(v, sol, []), null, `${kd.k} ${o}`);
      n++;
    }
  }
  assert.ok(n > 40, String(n));
});

test('式の利用：2けたの速算は、使える組ぜんぶで、途中の式まで正しい', () => {
  let n = 0;
  for (const x of range(11, 99))
    for (const y of range(11, 99)) {
      const [a, b, c, d] = [Math.floor(x / 10), x % 10, Math.floor(y / 10), y % 10];
      if (!((a === c && b + d === 10) || (a + c === 10 && b === d && b > 0))) continue;
      const sol = solveOf(theme, 'fast', [x, y]);
      assert.equal(num(mathIn(sol.answer)[0]), x * y, `${x}×${y}`);
      chain(sol, `fast ${x}×${y}`, [{}], true);
      n++;
    }
  assert.ok(n > 140, String(n));
});

test('式の利用：教科書や入試でよく出る問題', () => {
  const a = (k: string, f: (string | number)[], o: string[] = []): string => solveOf(theme, k, f, o).answer;
  for (const [s, v] of [['99×101', 9999], ['102^2', 10404], ['98^2', 9604], ['65^2-35^2', 3000], ['48×52', 2496], ['105×95', 9975], ['7.5^2×3.14-2.5^2×3.14', 157], ['2026^2-2025×2027', 1], ['37×23+37×77', 3700], ['103×104', 10712], ['25×13×4', 1300]] as [string, number][]) assert.equal(a('num', [s]), `$${v}$`);
  assert.equal(a('fast', [35, 35]), '$1225$');
  assert.equal(a('fast', [42, 48]), '$2016$');
  assert.equal(a('fast', [41, 49]), '$2009$');
  assert.equal(a('val1', ['x^2+4x+4', 98]), '$10000$');
  assert.equal(a('val2', ['x^2-y^2', '7.5', '2.5']), '$50$');
  assert.equal(a('sym', [5, 3], ['sum', 'sq']), '$19$');
  assert.equal(a('cons3', [], ['int', 'p1']), 'まん中の数の2乗になる');
  assert.equal(a('four', [7], ['x2']), 'いつも $7$ になる');
});

test('式の利用：使える公式を、正しくえらぶ', () => {
  const plan = (s: string): string => {
    const g = solveOf(theme, 'num', [s]).G.flatMap((x) => x.quiz ?? []).find((q) => q.q?.includes('どの公式'));
    return g ? mathIn(g.ok)[0] : '';
  };
  assert.equal(plan('99×101'), '(x+a)(x-a)=x^2-a^2');
  assert.equal(plan('102^2'), '(x+a)^2=x^2+2ax+a^2');
  assert.equal(plan('98^2'), '(x-a)^2=x^2-2ax+a^2');
  assert.equal(plan('103×104'), '(x+a)(x+b)=x^2+(a+b)x+ab');
  assert.equal(plan('65^2-35^2'), 'x^2-a^2=(x+a)(x-a)');
  assert.equal(plan('37×23+37×77'), 'mx+my=m(x+y)');
  assert.equal(plan('3^2+4×5'), '');
  /* 公式がかくれている式：まん中がまとめて書いてある、順番がちがう、はじめから公式の形 */
  const sq = 'x^2+2ax+a^2=(x+a)^2',
    sqm = 'x^2-2ax+a^2=(x-a)^2';
  assert.equal(plan('98^2+4×98+4'), sq);
  assert.equal(plan('97^2+6×97+9'), sq);
  assert.equal(plan('101^2-2×101+1'), sqm);
  assert.equal(plan('75^2+25^2+2×75×25'), sq);
  assert.equal(plan('(100-1)(100+1)'), '(x+a)(x-a)=x^2-a^2');
  assert.equal(plan('(100+3)^2'), '(x+a)^2=x^2+2ax+a^2');
  assert.equal(plan('99×101+1'), '(x+a)(x-a)=x^2-a^2');
  assert.equal(plan('-99×101'), '(x+a)(x-a)=x^2-a^2');
  assert.equal(plan('102×98×2'), '(x+a)(x-a)=x^2-a^2');
  assert.equal(plan('(-98)^2'), '(x-a)^2=x^2-2ax+a^2');
  assert.equal(plan('50^2-49^2+48^2-47^2'), 'x^2-a^2=(x+a)(x-a)');
  assert.equal(plan('-35^2+65^2'), 'x^2-a^2=(x+a)(x-a)');
  /* 2乗の形に見えて、ちがうもの */
  assert.equal(plan('98^2+4×98+3'), '');
  assert.equal(plan('98^2+5×98+4'), '');
});

test('式の利用：いろいろな形の数の式で、答えも途中の式も正しい', () => {
  const list: string[] = [];
  for (const a of [47, 48, 52, 97, 98, 99, 101, 103, 198, 201])
    for (const k of [1, 2, 3]) list.push(`${a}^2+${2 * k}×${a}+${k * k}`, `${a}^2-${2 * k}×${a}+${k * k}`, `${k * k}+${a}^2+${2 * k}×${a}`, `${a}^2+${2 * k}×${a}+${k * k + 1}`, `(-${a})^2`, `-${a}×${a + k}`, `${a}×${a + 2 * k}×${k + 1}`, `${a}×${a + 2 * k}+${k * k}`, `${a}×${k + 2}`, `(${a}+${k})(${a}-${k})`, `-${a}^2+${a + k}^2`, `${a}^2-${a - 1}^2+${a - 2}^2-${a - 3}^2`, `${k + 2}×(-${a})+${k + 2}×${2 * a}`);
  list.push('(100-3)(100+5)', '(200-1)^2', '(65+35)(65-35)', '(12+3)×4', '9×11', '3.14×10.2×9.8', '-3^2×7+2', '7×(-8)×25×4', '(-4)^2-(-3)^2');
  for (const s of list) {
    const sol = solveOf(theme, 'num', [s]);
    const want = ev(s, {})!;
    assert.ok(near(num(mathIn(sol.answer)[0]), want), `${s} は ${want}、答えは ${sol.answer}`);
    chain(sol, s, [{ n: Number(s.match(/\d+(\.\d+)?/)![0]) }]);
  }
});

test('式の利用：式を変形したら、図の「はこ」もへる', () => {
  /* 部品がつくった行の図を、あとから入れかえている。入れわすれると、図がずっと元のままになる */
  const boxes = (s: { fig?: { els: { id?: string }[] } }): number => (s.fig?.els ?? []).filter((e) => /^e\d$/.test(e.id ?? '')).length;
  const sol = solveOf(theme, 'val1', ['(x+3)^2-(x+2)(x+5)', 27]);
  const last = sol.S.findIndex((s) => s.label === '代入する');
  assert.ok(sol.S[last - 1].fig, '代入の前の行に、図が無い');
  assert.equal(boxes(sol.S[last - 1]), 2);
  const f = solveOf(theme, 'val1', ['x^2+4x+4', 98]);
  const at = f.S.findIndex((s) => s.label === '代入する');
  assert.equal(boxes(f.S[at - 1]), 1);
});

test('式の利用：同じ式を、2行つづけて書かない', () => {
  const list: [string, (string | number)[], string[]][] = [['val2', ['x^2-y^2', '7.5', '2.5'], []], ['val2', ['x^2+2xy+y^2', 7, 3], []], ['val1', ['x^2+4x+4', 98], []], ['cons3', [], ['int', 'ss']], ['cons2', [], ['int', 'p1']], ['val1', ['x^2-x^2', 4], []]];
  for (const [k, f, o] of list) {
    const sol = solveOf(theme, k, f, o);
    let prev = '';
    for (const s of sol.S) {
      const ls = s.lines.filter((l) => l.kind === 'calc').map(lineText);
      for (const x of ls) {
        assert.notEqual(x, prev, `${k} ${f} ${o}：${x} が、2行つづいている`);
        prev = x;
      }
    }
  }
});

test('式の利用：カレンダーに、32日より後の日は出てこない', () => {
  for (const o of ['x2', 'x3', 'cross']) {
    const sol = solveOf(theme, 'four', [7], [o]);
    for (const s of sol.S)
      for (const e of s.fig?.els ?? []) if (e.k === 'txt' && /^v\d+-\d+$/.test(e.id)) assert.ok(Number(e.v) >= 1 && Number(e.v) <= 31, `${o}：${e.v}日`);
    /* 例とたしかめの数も、31 まで */
    const days = sol.S[1].lines.flatMap((l) => lineText(l).split('=')[0].match(/\d+/g) ?? []).map(Number);
    assert.ok(days.length === 12 && days.every((d) => d >= 1 && d <= 31), `${o}：${days}`);
  }
});

test('式の利用：長さが負になる和と差では、面積の図を使わない', () => {
  const rect = (s: number, d: number): boolean => solveOf(theme, 'pmv', [s, d]).S.some((x) => (x.fig?.els ?? []).some((e) => e.id === 'ld' || e.id === 'lbl'));
  assert.equal(rect(12, 5), true);
  assert.equal(rect(-4, 3), false);
  assert.equal(rect(3, -4), false);
  assert.equal(rect(4, 9), false);
});

test('式の利用：負の数や分数を代入しても、ことわらずに解ける', () => {
  assert.equal(solveOf(theme, 'val1', ['(x+2)(x-2)-(x+1)(x-4)', '[-2/3]']).answer, '$-2$');
  assert.equal(solveOf(theme, 'val1', ['3x+5-x', 4]).answer, '$13$');
  assert.equal(solveOf(theme, 'val1', ['x^2-x^2', 4]).answer, '$0$');
  /* 教科書と同じ書き方：(−3+3) であって、((−3)+3) ではない */
  const put = solveOf(theme, 'val1', ['x^2+3x', -3]).S.find((s) => s.label === '代入する')!;
  assert.equal(lineText(put.lines[0]).replace(/[\s=]/g, ''), '−3×(−3+3)');
});

test('式の利用：答えられない入力は、わけを言ってことわる', () => {
  throwsUser(theme, 'num', ['35'], [], '数が1つだけ');
  throwsUser(theme, 'num', ['1.5^3×3.14'], [], '2乗だけ');
  throwsUser(theme, 'fast', ['42', '47'], [], '速算が使えない');
  throwsUser(theme, 'val1', ['3+5', '2'], [], '入っていません');
  throwsUser(theme, 'val1', ['x', '2'], [], '文字1つだけ');
  throwsUser(theme, 'sym', ['2', '5'], ['sum', 'sq'], 'ありません');
  throwsUser(theme, 'sym', ['5', '0'], ['sum', 'inv'], '分母');
  throwsUser(theme, 'sym', ['5', '3'], ['dif', 'com'], '1つに決まりません');
  throwsUser(theme, 'sym', ['5', '3'], ['dif', 'rat'], '1つに決まりません');
  throwsUser(theme, 'sym', ['5', '0'], ['sum', 'rat'], '分母');
  throwsUser(theme, 'chg', ['0'], ['mid'], '0 ずつ');
  throwsUser(theme, 'dsq', ['0'], ['xy']);
  throwsUser(theme, 'rroad', ['8', '8', '2'], [], '正方形');
  throwsUser(theme, 'fan', ['6', '2', '360'], [], '円');
  throwsUser(theme, 'geo', ['4', '8'], ['sum'], 'AP を PB より長く');
  throwsUser(theme, 'road', ['2', '30'], ['sq']);
});
