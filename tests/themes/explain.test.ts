/* 式で説明：答えと途中の式を、解き方とは別の方法（たくさんの数を入れて計算する）で確かめる。 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lineText } from '../../src/kit/line.ts';
import type { KitSolution } from '../../src/kit/theme.ts';
import { nodesStr, vals, type Vals } from '../../src/kit/vals.ts';
import { theme } from '../../src/steps/explain/theme.ts';
import { checkTheme, mathIn, problems, solveOf, throwsUser } from '../theme-kit.ts';

checkTheme(theme);

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
const mod = (a: number, q: number): number => ((a % q) + q) % q;
const range = (a: number, b: number): number[] => Array.from({ length: b - a + 1 }, (_, i) => a + i);

/** 画面の式（2(m + n) + 1 など）を、文字に数を入れて計算する。計算できない行は null */
function ev(s: string, env: Record<string, number>): number | null {
  const t = s
    .replace(/\[([^[\]/]+)\/([^[\]/]+)\]/g, '(($1)/($2))')
    .replace(/[\s\\]/g, '')
    .replace(/[−]/g, '-')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/[{]/g, '(')
    .replace(/[}]/g, ')')
    .replace(/²|\^2/g, '**2');
  if (!t || /[^0-9a-zπ+\-*/().]/.test(t)) return null;
  const js = t
    .replace(/([0-9a-zπ)])(?=[a-zπ(])/g, '$1*')
    .replace(/[a-zπ]/g, (c) => (c === 'π' ? '(Math.PI)' : `(${env[c]})`));
  return Number(new Function(`return ${js}`)());
}
const ENVS = [0, 1].map((k) => Object.fromEntries([...'abcdefghijklmnopqrstuvwxyz'].map((c, i) => [c, ((i * 7 + 3 * k) % 11) + 2])));

/** 「=」でつながった行の値が、全部同じか。たしかめた行の数を返す */
function chain(sol: KitSolution, code: string): number {
  let cur: string | null = null,
    n = 0;
  for (const s of sol.S) {
    const runs: { eq: boolean; s: string }[] = [];
    let last = '';
    for (const l of s.lines) {
      const tx = lineText(l);
      if (l.kind === 'calc') runs.push({ eq: true, s: tx.replace(/^\s*=/, '') });
      else if (l.kind === 'calc0' && (last === 'calc' || last === 'calc0') && !runs[runs.length - 1].s.includes('=')) runs[runs.length - 1].s += tx;
      else runs.push({ eq: false, s: l.kind === 'calc0' ? tx : '"' });
      last = l.kind;
    }
    for (const r of runs) {
      if (r.eq && cur !== null)
        for (const e of ENVS) {
          const a = ev(cur, e),
            b = ev(r.s, e);
          if (a === null || b === null) continue;
          assert.ok(Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(a)), `?q=${code}：${cur} と ${r.s} の値がちがう`);
          n++;
        }
      cur = r.s;
    }
  }
  return n;
}

/** たくさんの答えの数から、「どんな数か」を言葉にする（説明は使わない） */
function nameOf(xs: readonly number[]): string {
  const g = xs.reduce(gcd, 0);
  if (g > 1) return g === 2 ? '偶数' : `${g}の倍数`;
  const G = xs.map((x) => x - xs[0]).reduce(gcd, 0);
  return G === 2 ? '奇数' : G > 2 ? `${G} でわると ${mod(xs[0], G)} 余る数` : 'きまりなし';
}
const plain = (s: string): string => s.replace(/\$/g, '');
const CLS: Record<string, (n: number) => number> = { int: (n) => n, even: (n) => 2 * n, odd: (n) => 2 * n + 1, m3: (n) => 3 * n, m4: (n) => 4 * n, m5: (n) => 5 * n };
const OP: Record<string, (a: number, b: number) => number> = { add: (a, b) => a + b, sub: (a, b) => a - b, mul: (a, b) => a * b };
const IS: Record<string, (x: number) => boolean> = { even: (x) => x % 2 === 0, odd: (x) => mod(x, 2) === 1, ...Object.fromEntries([3, 4, 5, 6, 8, 9, 10, 12].map((q) => [`m${q}`, (x: number) => x % q === 0])) };
const num = (s: string): number => ev(s, ENVS[0])!;
const near = (a: number, b: number): boolean => Math.abs(a - b) < 1e-9 * Math.max(1, Math.abs(a));

/** 型ごとの、答えのたしかめ。まちがっていたら文を返す */
function wrong(v: Vals, sol: KitSolution): string | null {
  const A = plain(sol.answer),
    f = v.f.map(nodesStr),
    o = v.o;
  const starts = (want: string): string | null => (A.startsWith(want) ? null : `「${want}」のはずが「${A}」`);
  const ns = range(-15, 15);
  switch (v.k) {
    case 'sum': {
      const k = Number(f[0]);
      return starts(`${nameOf(ns.map((n) => { const l = range(n, n + k - 1).map(CLS[o[0]]); return o[1] === 'ends' ? l[0] + l[k - 1] : l.reduce((a, b) => a + b, 0); }))}になる`);
    }
    case 'gap':
      return starts(`${nameOf(ns.map((n) => 2 * CLS[o[0]](n) + Number(f[0])))}になる`);
    case 'oe':
      return A === nameOf(ns.flatMap((a) => ns.map((b) => OP[o[2]](CLS[o[0]](a), CLS[o[1]](b)))).map((x) => mod(x, 2))) || A === (OP[o[2]](CLS[o[0]](8), CLS[o[1]](5)) % 2 ? '奇数' : '偶数') ? null : A;
    case 'rem': {
      const [q, r, s] = f.map(Number);
      const rs = new Set(ns.flatMap((a) => ns.map((b) => mod(OP[o[0]](q * a + r, q * b + s), q))));
      return rs.size === 1 ? starts(`余りは ${[...rs][0]}`) : '余りが1つに決まらない';
    }
    case 'dig': {
      const xs = (o[0] === 'd2' ? range(10, 99) : range(100, 999)).map((x) => {
        const d = [...String(x)].map(Number);
        const y = o[1] === 'dsum' ? d.reduce((a, b) => a + b, 0) : Number((o[1] === 'rot' ? [...d.slice(1), d[0]] : [...d].reverse()).join(''));
        return o[2] === 'add' ? x + y : x - y;
      });
      return starts(`${nameOf(xs)}になる`);
    }
    case 'made': {
      const xs: number[] = [];
      for (const a of range(1, 9)) for (const b of range(0, 9)) {
        if (o[0] === 'mid' && a + b < 10) xs.push(100 * a + 10 * (a + b) + b);
        if (o[0] === 'same') xs.push(111 * a);
        if (o[0] === 'pal') xs.push(Number(`${a}${b}${b}${a}`));
        if (o[0] === 'twice') xs.push(Number(`${a}${b}${a}${b}`));
        if (o[0] === 'six') xs.push(Number(`${a}${b}7${a}${b}7`), Number(`${a}${b}2${a}${b}2`));
      }
      if (o[0] === 'six') return [7, 11, 13].every((q) => xs.every((x) => x % q === 0) && A.includes(`${q} でも`)) ? null : A;
      return starts(`${nameOf(xs)}になる`);
    }
    case 'div': {
      const q = Number(o[0].slice(1));
      return starts(`${q}の倍数${Number(f[0]) % q === 0 ? 'である' : 'ではない'}`);
    }
    case 'cal': {
      const w = Number(f[0]);
      /* 表を本当に作って、図と同じ形の所をたす */
      const at = (r: number, c: number): number => r * w + c + 1;
      const S: Record<string, [number, number][]> = { row: [[0, -1], [0, 0], [0, 1]], col: [[-1, 0], [0, 0], [1, 0]], dr: [[-1, -1], [0, 0], [1, 1]], dl: [[-1, 1], [0, 0], [1, -1]], cross: [[-1, 0], [0, -1], [0, 0], [0, 1], [1, 0]], nine: range(-1, 1).flatMap((r) => range(-1, 1).map((c): [number, number] => [r, c])), sq: [[0, 0], [0, 1], [1, 0], [1, 1]] };
      const cells = range(1, 4).flatMap((r) => range(1, w - 2).map((c): [number, number] => [r, c]));
      if (o[0] === 'x') return cells.every(([r, c]) => at(r, c) + at(r + 1, c + 1) === at(r, c + 1) + at(r + 1, c)) && A.includes('いつでも等しい') ? null : A;
      const want = nameOf(cells.map(([r, c]) => S[o[0]].reduce((t, [y, x]) => t + at(r + y, c + x), 0)));
      return starts(`${want === '偶数' ? '2の倍数' : want}になる`);
    }
    case 'road':
      return near(num(mathIn(sol.answer)[0]), 2 * Math.PI * (77 + Number(f[0])) - 2 * Math.PI * 77) ? null : A;
    case 'rope':
      return near(num(mathIn(sol.answer)[0]) * 2 * Math.PI, Number(f[0])) ? null : A;
    case 'semi':
      return starts('等しい');
    case 'flat': {
      const k = num(f[0]);
      return near(num(mathIn(sol.answer)[0]), o[1] === 'area' ? k * k : k) ? null : A;
    }
    case 'vol': {
      const k = num(f[0]) ** 2 * num(f[1]);
      return near(k, 1) ? starts('1 倍') : near(num(mathIn(sol.answer)[0]), k) ? null : A;
    }
    case 'fib': {
      const l = f.map(Number);
      while (l.length < 17) l.push(l[l.length - 1] + l[l.length - 2]);
      if (o[0] === 'last') return starts(`一の位は ${l[16] % 10}`);
      const s = l.slice(0, 10).reduce((a, b) => a + b, 0);
      return s === 11 * l[6] && A.includes(String(s)) ? null : A;
    }
    case 'bday': {
      const [m, d] = f.map(Number);
      return (m * 4 + 9) * 25 + d - 225 === 100 * m + d && sol.S.some((s) => s.lines.some((l) => lineText(l).includes(String(100 * m + d)))) ? null : '計算の結果が出てこない';
    }
    case 'rdr': {
      const [q, r] = f.map(Number);
      const xs = ns.map((n) => ev(A, { n })!);
      return xs.every((x) => mod(x, q) === r) && xs[1] - xs[0] === q ? null : A;
    }
    case 'look': {
      const xs = ns.flatMap((n) => ns.map((m) => ev(f[0], { ...ENVS[0], n, m })!));
      return A.replace('、', '').endsWith(nameOf(xs)) ? null : `${nameOf(xs)} のはずが ${A}`;
    }
    case 'pick': {
      const good = f.map((s) => ns.every((n) => IS[o[0]](ev(s, { ...ENVS[0], n })!)));
      const want = ['ア', 'イ', 'ウ'].filter((_, i) => good[i]).join('、');
      return want ? starts(want) : A.includes('ない') ? null : A;
    }
    case 'no':
    case 'nos': {
      let all: { t: string; v: number }[];
      let ok: (x: number) => boolean;
      if (v.k === 'no') {
        const sg = { add: ' + ', sub: ' − ', mul: ' × ' }[o[2]];
        all = range(0, 24).flatMap((a) => range(0, 24).map((b) => [CLS[o[0]](a), CLS[o[1]](b)])).map(([a, b]) => ({ t: `${a}${sg}${b} = ${OP[o[2]](a, b)}`, v: OP[o[2]](a, b) }));
        ok = IS[o[3]];
      } else {
        const k = Number(f[0]);
        all = range(0, 40)
          .map((n) => range(n, n + k - 1).map(CLS[o[0]]))
          .map((l) => ({ l, v: l.reduce((a, b) => a + b, 0) }))
          .map(({ l, v }) => ({ t: `${k <= 4 ? l.join('+') : `${l[0]}+${l[1]}+"…"+${l[k - 1]}`}=${v}`, v }));
        ok = (x) => x % Number(f[1]) === 0;
      }
      if (all.every((x) => ok(x.v))) return starts('予想は、正しい');
      const m = /反例 ([^）]+)）/.exec(A)?.[1].replace(/\s|-/g, (c) => (c === '-' ? '−' : ''));
      const hit = all.find((x) => x.t.replace(/\s/g, '') === m);
      if (!A.startsWith('正しくない') || !hit || ok(hit.v)) return `反例がおかしい：${A}`;
      const name = nameOf(all.map((x) => x.v));
      return name === 'きまりなし' ? null : A.includes(`いつでも${name}`) ? null : `正しくは ${name} のはずが ${A}`;
    }
  }
  return null;
}

test('explain：どのレベルの答えも、数をたくさん入れた計算と合う', () => {
  const seen = new Set<string>();
  for (const lv of [1, 2, 3, 4])
    for (const { v, sol, code } of problems(theme, lv, 200)) {
      seen.add(v.k);
      const bad = wrong(v, sol);
      assert.equal(bad, null, `?q=${code}：${bad}`);
    }
  assert.deepEqual(theme.kinds.map((k) => k.k).filter((k) => !seen.has(k)), [], '一度も出題されない型がある');
});

test('explain：「=」でつながった行は、どれも同じ値', () => {
  let n = 0;
  for (const lv of [1, 2, 3, 4]) for (const { sol, code } of problems(theme, lv, 60, 'chain')) n += chain(sol, code);
  for (const k of theme.kinds) for (const v of k.ex) n += chain(theme.solve(theme.read(v)), k.k);
  assert.ok(n > 1500, `たしかめた行が少ない（${n}）`);
});

test('explain：入力できる組み合わせを、広く調べても、答えが合う', () => {
  const all: Vals[] = [];
  const C = ['even', 'odd', 'm3', 'm4', 'm5'];
  for (const a of C) for (const b of C) for (const op of ['add', 'sub', 'mul']) for (const t of Object.keys(IS)) all.push(vals('no', [], [a, b, op, t]));
  for (const c of ['int', 'even', 'odd', 'm3']) for (const k of range(2, 7)) for (const q of [2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14]) all.push(vals('nos', [k, q], [c]));
  for (const q of range(3, 9)) for (const r of range(1, q - 1)) for (const s of range(0, q - 1)) for (const op of ['add', 'sub', 'mul']) all.push(vals('rem', [q, r, s], [op]));
  for (const x of [35, 53, 30, 33, 99, 10]) for (const [w, op] of [['swap', 'add'], ['swap', 'sub'], ['dsum', 'sub']]) all.push(vals('dig', [x], ['d2', w, op]));
  for (const x of [527, 725, 500, 333, 101]) for (const w of ['swap', 'dsum', 'rot']) all.push(vals('dig', [x], ['d3', w, 'sub']));
  let n = 0;
  for (const v of all) {
    let sol: KitSolution;
    try {
      sol = theme.solve(theme.read(v));
    } catch (e) {
      assert.equal((e as Error).name, 'UserError', `${JSON.stringify(v)}：${(e as Error).stack}`);
      continue;
    }
    n++;
    const bad = wrong(v, sol);
    assert.equal(bad, null, `${v.k} ${v.f.map(nodesStr).join()} ${v.o.join()}：${bad}`);
    if (n % 7 === 0) chain(sol, `${v.k} ${v.o.join()}`);
  }
  assert.ok(n > 1000, `解けた数が少ない（${n}）`);
});

test('explain：いろいろな予想の反例は、本当に合わない', () => {
  const prime = (n: number): boolean => n > 1 && range(2, n - 1).every((d) => n % d);
  assert.ok(prime(2) && prime(3) && (2 + 3) % 2 === 1 && !prime(9));
  for (const [id, x] of [['pp', '2 + 3 = 5'], ['po', '2 = 2 × 1'], ['op', '9 = 3 × 3'], ['big', '3 + (−2) = 1'], ['dbl', '(−4) × 2 = −8']] as const) {
    const a = plain(solveOf(theme, 'pr', [], [id]).answer).replace(/\s/g, '').replace(/-/g, '−');
    assert.ok(a.startsWith('正しくない') && a.includes(x.replace(/\s/g, '')), `${id}：${a}`);
  }
});

test('explain：解けない入力は、画面に出せる文で断る', () => {
  throwsUser(theme, 'sum', ['4'], ['int', 'all', 'mid'], '真ん中');
  throwsUser(theme, 'sum', ['2'], ['int', 'ends', 'lo']);
  throwsUser(theme, 'gap', ['3'], ['even'], '偶数');
  throwsUser(theme, 'dig', ['35'], ['d2', 'rot', 'sub']);
  throwsUser(theme, 'dig', ['352'], ['d3', 'swap', 'add']);
  throwsUser(theme, 'dig', ['352'], ['d2', 'swap', 'add']);
  throwsUser(theme, 'made', ['254'], ['mid']);
  throwsUser(theme, 'div', ['12'], ['n3']);
  throwsUser(theme, 'cal', ['7', '1'], ['cross'], 'わく');
  throwsUser(theme, 'flat', ['1'], ['circle', 'area'], '1倍');
  throwsUser(theme, 'vol', ['1', '1'], ['cyl'], '1倍');
  throwsUser(theme, 'bday', ['2', '30'], [], '2月');
  throwsUser(theme, 'nos', ['3', '1'], ['int']);
  throwsUser(theme, 'look', ['5'], []);
  throwsUser(theme, 'look', ['n^2'], []);
  throwsUser(theme, 'look', ['2(3(n+1)+1)'], [], 'かっこの中のかっこ');
  throwsUser(theme, 'pick', ['2n', '2m', '2n+1'], ['even']);
  throwsUser(theme, 'sum', [''], ['int', 'all', 'lo']);
});

test('explain：例は3つとも値がちがい、「例に出ていない数」は本当に出ていない', () => {
  const all: Vals[] = [];
  for (const a of ['odd', 'even']) for (const b of ['odd', 'even']) for (const op of ['add', 'sub', 'mul']) all.push(vals('oe', [], [a, b, op]));
  for (const q of range(3, 9)) for (const r of range(0, q - 1)) for (const s of range(0, q - 1)) all.push(vals('rem', [q, r, s], ['mul']));
  /* たしかめに使う 74・954・888 などを、入力の数にしたときも調べる */
  for (const x of [74, 85, 35, 90]) for (const w of ['swap', 'dsum']) all.push(vals('dig', [x], ['d2', w, 'sub']));
  for (const x of [954, 862, 725]) for (const w of ['swap', 'dsum', 'rot']) all.push(vals('dig', [x], ['d3', w, 'sub']));
  for (const [id, xs] of [['mid', [253, 561, 121]], ['same', [888, 222, 333]], ['pal', [9119, 2772, 4004]], ['twice', [9393, 3838, 4747]]] as const) for (const x of xs) all.push(vals('made', [x], [id]));
  for (const v of all) {
    const sol = theme.solve(theme.read(v));
    const id = `${v.k} ${v.f.map(nodesStr).join()} ${v.o.join()}`;
    const ex = sol.S[1].lines.map((l) => lineText(l).replace(/\s/g, ''));
    assert.equal(ex.length, 3, id);
    if (v.k !== 'made') assert.equal(new Set(ex.map((t) => t.split('=')[1].split('→')[0])).size, 3, `${id}：同じ値の例がある ${ex.join(' / ')}`);
    const t = /例に出ていない \$(\d+)\$/.exec(sol.check ?? '')?.[1];
    if (v.k === 'dig' || v.k === 'made') assert.ok(t && ex.every((l) => !l.startsWith(t)), `${id}：例に出ている数でたしかめている（${t}）`);
  }
});

test('explain：「なぜ余りにならないの？」の余りは、わる数より小さい', () => {
  let n = 0;
  for (const q of range(3, 9)) for (const r of range(1, q - 1)) for (const s of range(1, q - 1)) for (const op of ['add', 'mul'])
    for (const st of theme.solve(theme.read(vals('rem', [q, r, s], [op]))).S) {
      const w = JSON.stringify(st.why ?? '');
      if (!w.includes('余りにならないの')) continue;
      n++;
      for (const m of w.matchAll(/余りは \$(\d+)\$/g)) assert.ok(Number(m[1]) < q && Number(m[1]) === mod(op === 'add' ? r + s : r * s, q), `${q} ${r} ${s} ${op}：余り ${m[1]}`);
    }
  assert.ok(n > 100, `調べた数が少ない（${n}）`);
});

test('explain：小数第2位までの長さは、どれも受けつける', () => {
  for (const x of ['1.25', '0.75', '2.05', '0.5']) for (const [k, o] of [['road', 'pond'], ['rope', 'earth']] as const) assert.equal(wrong(vals(k, [x], [o]), solveOf(theme, k, [x], [o])), null, `${k} ${x}`);
});

test('explain：「式をえらぶ」の説明は、あてはまる数が本当にあるときだけ、そう言う', () => {
  for (const [a, c] of [[2, 1], [3, 1], [6, 5], [4, 2], [1, 3], [-2, 1], [2, 2]]) for (const [id, q] of [['m3', 3], ['m4', 4], ['m5', 5], ['m6', 6], ['even', 2]] as const) {
    const f = `${a === 1 ? '' : a}n+${c}`;
    const d = theme.solve(theme.read(vals('pick', [f, '2n', '3n'], [id]))).S[1].desc ?? '';
    const hits = range(1, 60).filter((n) => mod(a * n + c, q) === 0);
    if (d.includes('何を入れても')) assert.equal(hits.length, 0, `${f} ${id}：${d}`);
    const m = /n=(\d+)\$ のとき \$(-?\d+)\$ で/.exec(d);
    if (m) assert.ok(a * Number(m[1]) + c === Number(m[2]) && mod(Number(m[2]), q) === 0, `${f} ${id}：${d}`);
    if (!m && hits.length && hits.length < 60) assert.fail(`${f} ${id}：${d}`);
  }
});

test('explain：式を読み取る…かっこのある式も、はずさずに読めるものは、そのまま読む', () => {
  const run = (f: string): KitSolution => theme.solve(theme.read(vals('look', [f])));
  const want: [string, string][] = [['3(n+1)', 'いつでも3の倍数'], ['2(m+n)+1', 'いつでも奇数'], ['(n-1)+n+(n+1)', 'いつでも3の倍数'], ['5(n+1)-2', 'いつでも、5 でわると 3 余る数'], ['4(2n+2)', 'いつでも8の倍数'], ['n-n+1+n-2', '決まった倍数にはならない']];
  for (const [f, a] of want) assert.equal(run(f).answer, a, f);
  assert.ok(!run('3(n+1)').S.some((s) => s.label === 'かっこをはずす'));
});
