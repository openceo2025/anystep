/* 比例：答えを、エンジンとは別の計算（JavaScript のふつうの数）で確かめる。
 *   1 共通の約束（lint）
 *   2 どの型の答えも、別の計算と合う（出題された問題と、入力の画面の例）
 *   3 途中の行・説明・たしかめ・なぜ？ に出てくる計算の「＝」が、ぜんぶ正しい
 *   4 特別な場合　5 解けない入力　6 まとめの、動かす図 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sceneProblems } from '../../src/figure/scene.ts';
import { partsOf } from '../../src/kit/line.ts';
import type { KitSolution } from '../../src/kit/theme.ts';
import { nodesStr, type Vals } from '../../src/kit/vals.ts';
import { FNS } from '../../src/steps/proportion/mean.ts';
import { theme } from '../../src/steps/proportion/theme.ts';
import { checkTheme, mathIn, problems, solveOf, throwsUser } from '../theme-kit.ts';

checkTheme(theme);

/* ---- 記法 → ふつうの数（エンジンの計算は使わない） ---- */

const bare = (s: string): string => {
  let t = s,
    p = '';
  while (t !== p) [p, t] = [t, t.replace(/#[a-z]\{([^{}]*)\}/g, '$1')];
  return t.replace(/−/g, '-');
};
/** 数だけの式を計算する。文字やことばが入っていたら null */
function num(s: string): number | null {
  let t = bare(s).trim();
  if (!t) return null;
  t = t.replace(/\[([^[\]/]+)\/([^[\]/]+)\]/g, '(($1)/($2))').replace(/×/g, '*').replace(/÷/g, '/');
  if (!/^[-+*/().\d\s]+$/.test(t) || !/\d/.test(t)) return null;
  t = t.replace(/--/g, '- -').replace(/\+-/g, '+ -');
  try {
    return Function(`"use strict";return (${t})`)() as number;
  } catch {
    /* 「(3,」のような、式の切れはし */
    return null;
  }
}
const near = (a: number, b: number): boolean => Math.abs(a - b) < 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
/** 「y＝(3/2)x」の、x の前の数 */
const coefIn = (s: string): number => {
  const m = /^y=(.*)x$/.exec(bare(s));
  assert.ok(m, `y＝ax の形でない：${s}`);
  return m[1] === '' ? 1 : m[1] === '-' ? -1 : num(m[1])!;
};
const F = (v: Vals): number[] => v.f.map((f) => num(nodesStr(f)) ?? NaN);
/** 変域の答え「−6≦y＜2」 */
const domIn = (s: string): { lo: number; hi: number; li: boolean; hi2: boolean } => {
  const m = /^(.*?)(≦|<)[xy](≦|<)(.*)$/.exec(bare(s));
  assert.ok(m, `変域の形でない：${s}`);
  return { lo: num(m[1])!, hi: num(m[4])!, li: m[2] === '≦', hi2: m[3] === '≦' };
};

/** 場面の式：x と □ から y（ここだけの計算） */
const CTX: Record<string, { f: (n: number, x: number) => number; prop: boolean }> = {
  pen: { f: (n, x) => n * x, prop: true },
  wire: { f: (n, x) => n * x, prop: true },
  walk: { f: (n, x) => n * x, prop: true },
  tank: { f: (n, x) => n * x, prop: true },
  poly: { f: (n, x) => n * x, prop: true },
  tria: { f: (n, x) => (n * x) / 2, prop: true },
  more: { f: (n, x) => n + 2 * x, prop: false },
  bag: { f: (n, x) => 120 * x + n, prop: false },
  read: { f: (n, x) => n - x, prop: false },
  share: { f: (n, x) => n / x, prop: false },
  dist: { f: (n, x) => n / x, prop: false },
};
/** 式の右辺（記法）に、x の数を入れて計算する */
const evalAt = (s: string, x: number): number => {
  const t = bare(s)
    .replace(/^y=/, '')
    .replace(/(\d|\])x/g, '$1×x')
    .replace(/x/g, `(${x})`);
  const v = num(t);
  assert.ok(v !== null, `計算できない式：${s}`);
  return v;
};

function checkAnswer(v: Vals, sol: KitSolution): void {
  const a = sol.answer,
    m = mathIn(a),
    f = F(v),
    at = `${v.k} ${v.f.map(nodesStr).join(' | ')} ${v.o.join()} → ${a}`;
  const ok = (c: boolean, why: string = ''): void => assert.ok(c, `${at} ${why}`);
  switch (v.k) {
    case 'fun': {
      /* 1つの x に、y が2つより多くなる場面だけが、関数でない */
      const s = FNS.find((q) => q.v === v.o[0])!;
      ok(['body', 'peri', 'mult', 'abs', 'book'].includes(s.v) === /関数ではない/.test(a), '関数かどうか');
      break;
    }
    case 'ctx': {
      const c = CTX[v.o[0]];
      ok(/比例する/.test(a) === c.prop, '比例かどうか');
      const form = m.find((s) => s.startsWith('y='))!;
      for (const x of [1, 2, 5]) ok(near(evalAt(form, x), c.f(f[0], x)), `x=${x}`);
      break;
    }
    case 'isp': {
      const s = nodesStr(v.f[0]),
        g = (x: number): number => evalAt(`y=${s.replace(/\^(?:2|\{2\})/g, '×x')}`, x);
      const prop = near(g(2), 2 * g(1)) && near(g(3), 3 * g(1)) && near(g(-1), -g(1));
      ok(/比例する/.test(a) === prop, '比例かどうか');
      if (prop) ok(near(num(m[m.length - 1])!, g(1)), '比例定数');
      break;
    }
    case 'ieq': {
      /* 答えの式どおりの y を、もとの等式に入れて、左右がそろうか。比例しないなら、どんな a でも合わない */
      const js = (s: string): string => s.replace(/\[([^/\]]*)\/([^\]]*)\]/g, '(($1)/($2))').replace(/(\d|\))(?=[xy(])/g, '$1*').replace(/xy/g, 'x*y');
      const g = (s: string): ((x: number, y: number) => number) => new Function('x', 'y', `return ${js(s)}`) as (x: number, y: number) => number;
      const [L, R] = v.f.map((q) => g(nodesStr(q)));
      const holds = (k: number): boolean => [1, 2, -3].every((x) => near(L(x, k * x), R(x, k * x)));
      if (/比例する/.test(a)) ok(holds(num(m[m.length - 1])!), '比例定数');
      else for (let k = -60; k <= 60; k++) ok(k === 0 || !holds(k / 6), '比例しない');
      break;
    }
    case 'tj': {
      const [xs, ys] = v.f.map((q) => nodesStr(q).split(',').map((s) => num(s)!));
      const i = xs.findIndex((x) => x !== 0),
        r = ys[i] / xs[i];
      const prop = r !== 0 && xs.every((x, j) => near(ys[j], r * x));
      ok(/比例しない/.test(a) !== prop, '比例かどうか');
      if (prop) ok(near(coefIn(m.find((s) => /^y=/.test(s) && s.endsWith('x'))!), r), '式');
      break;
    }
    case 'val': {
      const s = bare(m[0]);
      ok(s.startsWith(v.o[0] === 'x' ? 'y=' : 'x=') && near(num(s.slice(2))!, v.o[0] === 'x' ? f[0] * f[1] : f[1] / f[0]));
      break;
    }
    case 'chg': {
      const word = /減る/.test(a) ? -1 : 1,
        n = num(m[m.length - 1])!;
      if (v.o[0] === 't') ok(near(n, f[1]) && /倍/.test(a));
      else ok(near(word * n, f[0] * f[1]));
      break;
    }
    case 'pt': {
      const [x, y] = f;
      if (v.o[0] === 'd') {
        ok(x === 0 || a.includes(x > 0 ? '右へ' : '左へ'));
        ok(y === 0 || a.includes(y > 0 ? '上へ' : '下へ'));
        break;
      }
      const want = { r: [x, y], x: [x, -y], y: [-x, y], o: [-x, -y] }[v.o[0]]!;
      const got = /\((.*?),"? ?"?(.*?)\)$/.exec(bare(m[m.length - 1]).replace(/"[A-Z]"/g, ''))!;
      ok(near(num(got[1])!, want[0]) && near(num(got[2].replace(/"/g, ''))!, want[1]));
      break;
    }
    case 'mv': {
      const got = /\((.*?),"? ?"?(.*?)\)$/.exec(bare(m[m.length - 1]).replace(/"[A-Z]"/g, ''))!;
      ok(near(num(got[1])!, f[0] + (v.o[0] === 'r' ? f[2] : -f[2])) && near(num(got[2].replace(/"/g, ''))!, f[1] + (v.o[1] === 'u' ? f[3] : -f[3])));
      break;
    }
    case 'tri': {
      const [ax, ay, bx, by, cx, cy] = f,
        s = Math.abs((bx - ax) * (cy - ay) - (cx - ax) * (by - ay)) / 2;
      ok(near(parseFloat(bare(m[0]).startsWith('[') ? String(num(bare(m[0]).replace(/'.*$/, ''))) : bare(m[0])), s), String(s));
      break;
    }
    case 'graph': {
      const got = /\((.*?),"? ?"?(.*?)\)/.exec(bare(m[0]))!;
      ok(near(num(got[2].replace(/"/g, ''))! / num(got[1])!, f[0]));
      ok(a.includes(f[0] > 0 ? '右上がり' : '右下がり'));
      break;
    }
    case 'onp':
      ok(/通らない/.test(a) !== near(f[0] * f[1], f[2]));
      break;
    case 'match': {
      const want = nodesStr(v.f[0])
        .split(',')
        .map((s) => num(s)!)
        .sort((p, q) => p - q);
      ok(JSON.stringify(m.map(coefIn).sort((p, q) => p - q)) === JSON.stringify(want));
      break;
    }
    case 'pair': {
      const r = f[1] / f[0];
      ok(near(coefIn(m[0]), r), '式');
      if (v.o[0] !== 'e') {
        const last = bare(m[m.length - 1]);
        ok(near(num(last.slice(2))!, v.o[0] === 'x' ? r * f[2] : f[2] / r) && last.startsWith(v.o[0] === 'x' ? 'y=' : 'x='), 'ほかの値');
      }
      break;
    }
    case 'read':
      ok(near(coefIn(m[0]), f[1] / f[0]));
      break;
    case 'tbl': {
      const r = f[1] / f[0],
        xs = [f[0], ...nodesStr(v.f[2]).split(',').map((s) => num(s)!)].sort((p, q) => p - q);
      ok(near(coefIn(m[0]), r), '式');
      const all = a.slice(a.indexOf('左から'));
      const ys = (mathIn(all).length ? mathIn(all) : all.replace('左から', '').split('、')).flatMap((s) => bare(s).split(/[、,]/)).map((s) => num(s.replace(/"/g, ''))!);
      ok(ys.length === xs.length && ys.every((y, i) => near(y, r * xs[i])), JSON.stringify(ys));
      break;
    }
    case 'ineq': {
      const t = bare(m[0]);
      const has = (x: number): boolean => {
        const two = /^(.*?)(≦|<)x(≦|<)(.*)$/.exec(t);
        if (two) return (two[2] === '≦' ? num(two[1])! <= x : num(two[1])! < x) && (two[3] === '≦' ? x <= num(two[4])! : x < num(two[4])!);
        const one = /^x(≦|<|≧|>)(.*)$/.exec(t)!,
          n = num(one[2])!;
        return { '≦': x <= n, '<': x < n, '≧': x >= n, '>': x > n }[one[1]]!;
      };
      const want = (x: number): boolean => ({ e: x >= f[0], g: x > f[0], n: true })[v.o[0]]! && ({ e: x <= f[1], l: x < f[1], s: x < f[1], n: true })[v.o[1]]!;
      for (const x of [...f.filter((q) => !Number.isNaN(q)).flatMap((q) => [q - 0.1, q, q + 0.1]), -1e4, 1e4]) ok(has(x) === want(x), `x=${x}`);
      break;
    }
    case 'rng':
    case 'rback': {
      const g = (q: number): number => (v.k === 'rng' ? f[0] * q : q / f[0]),
        e = [
          { q: g(f[1]), i: v.o[0] === 'e' },
          { q: g(f[2]), i: v.o[1] === 'e' },
        ].sort((p, q) => p.q - q.q);
      const d = domIn(m[0]);
      ok(near(d.lo, e[0].q) && near(d.hi, e[1].q) && d.li === e[0].i && d.hi2 === e[1].i);
      break;
    }
    case 'ctxr': {
      const [T, r] = f,
        k = v.o[0];
      const a0 = k === 'dot' ? r / 2 : r,
        xe = k === 'dot' || k === 'wire' ? T : T / r;
      ok(near(coefIn(m.find((s) => /^y=/.test(bare(s)))!), a0), '式');
      const ds = m.filter((s) => s.includes('≦')).map(domIn);
      ok(ds.length === 2 && ds[0].lo === 0 && ds[1].lo === 0 && near(ds[0].hi, xe) && near(ds[1].hi, xe * a0), '変域');
      break;
    }
    case 'rr': {
      const as = m.map((s) => num(bare(s).replace(/^a=/, ''))!);
      ok(as.length > 0);
      for (const q of as) {
        const e = [q * f[0], q * f[1]].sort((p, r) => p - r);
        ok(near(e[0], f[2]) && near(e[1], f[3]), `a=${q}`);
      }
      /* 対称な変域なら、答えは2つ */
      ok((as.length === 2) === (near(f[0], -f[1]) && near(f[2], -f[3])));
      break;
    }
    default:
      assert.fail(`確かめ方が無い型：${v.k}`);
  }
}

test('比例：出題された問題と例の答えが、別の計算と合う', () => {
  const seen = new Set<string>();
  for (const lv of [1, 2, 3, 4])
    for (const { v, sol } of problems(theme, lv, 200, 'answer')) {
      checkAnswer(v, sol);
      seen.add(v.k);
    }
  for (const k of theme.kinds) for (const v of k.ex) checkAnswer(v, theme.solve(theme.read(v)));
  for (const p of theme.points) if (p.ex) checkAnswer(p.ex, theme.solve(theme.read(p.ex)));
  /* どの型も、どこかのレベルで出る */
  assert.deepEqual(theme.kinds.map((k) => k.k).filter((k) => !seen.has(k)), []);
});

/** 「＝」でつながった計算が、正しいか。文字の入った所は、とばす */
function eqOk(s: string, where: string): void {
  for (const part of bare(s).split(/"[^"]*"|→|、/)) {
    const v = part.split('=').map((t) => num(t.replace(/^\s*,|,\s*$/g, '')));
    for (let i = 1; i < v.length; i++) if (v[i] !== null && v[i - 1] !== null) assert.ok(near(v[i]!, v[i - 1]!), `計算が合わない：${s}（${where}）`);
  }
}
test('比例：途中の行・説明・たしかめ・なぜ？の計算が、ぜんぶ正しい', () => {
  let n = 0;
  for (const lv of [1, 2, 3, 4])
    for (const { sol, code } of problems(theme, lv, 60, 'calc')) {
      const see = (s: string | undefined): void => mathIn(s ?? '').forEach((t) => (n++, eqOk(t, code)));
      see(sol.check);
      see(sol.answer);
      for (const st of sol.S) {
        see(st.desc);
        see(st.why?.rule);
        for (const w of st.why?.blocks ?? []) see('note' in w ? w.note : 'text' in w ? w.text : '');
        for (const l of st.lines) for (const q of partsOf(l)) typeof q === 'string' && (n++, eqOk(q, code));
      }
    }
  assert.ok(n > 1500, `確かめた式が少ない（${n}）`);
});

test('比例：特別な場合', () => {
  /* 比例定数が 1・−1 のときは、1 を書かない */
  assert.match(solveOf(theme, 'pair', [3, 3, ''], ['e']).answer, /y=x/);
  assert.match(solveOf(theme, 'pair', [3, -3, ''], ['e']).answer, /y=-x/);
  /* 対称な変域では、比例定数が2つ */
  assert.deepEqual(mathIn(solveOf(theme, 'rr', [-2, 2, -4, 4]).answer), ['a=2', 'a=-2']);
  /* 端が 0 の変域 */
  assert.deepEqual(mathIn(solveOf(theme, 'rr', [0, 4, -8, 0]).answer), ['a=-2']);
  assert.equal(bare(mathIn(solveOf(theme, 'rng', [-2, 0, 3], ['e', 'l']).answer)[0]), '-6<y≦0');
  /* x＝0 のときの y */
  assert.match(solveOf(theme, 'pair', [2, 6, 0], ['x']).answer, /y=0/);
  /* 軸の上の点・原点 */
  for (const p of [[0, 0], [0, 3], [-4, 0]]) for (const o of ['d', 'r', 'x', 'y', 'o']) assert.ok(solveOf(theme, 'pt', p, [o]).S.length > 1);
  /* 小数で入れたら、小数で答える */
  assert.match(solveOf(theme, 'pair', [2, '0.5', ''], ['e']).answer, /0\.25x/);
  /* 値を入れる：0・1・−1・小数・分数 */
  assert.deepEqual(mathIn(solveOf(theme, 'val', [-4, 0], ['x']).answer), ['y=0']);
  assert.deepEqual(mathIn(solveOf(theme, 'val', [-4, 0], ['y']).answer), ['x=0']);
  assert.deepEqual(mathIn(solveOf(theme, 'val', [-1, -5], ['x']).answer), ['y=5']);
  assert.deepEqual(mathIn(solveOf(theme, 'val', [1, 7], ['y']).answer), ['x=7']);
  assert.deepEqual(mathIn(solveOf(theme, 'val', ['0.5', 3], ['y']).answer), ['x=6']);
  assert.deepEqual(mathIn(solveOf(theme, 'val', ['[2/3]', 4], ['x']).answer), ['y=[8/3]']);
  /* 1.0x や 2x+0 のような式も、比例と見分ける */
  assert.match(solveOf(theme, 'isp', ['3x+0']).answer, /比例する/);
  /* 「y＝」の形でない等式も、比例と見分ける */
  for (const [l, r, k] of [['[y/x]', '5', '5'], ['[x/y]', '3', '[1/3]'], ['2x', '3y', '[2/3]'], ['4x-y', '0', '4'], ['[x/2]', '[y/3]', '[3/2]'], ['y', '-x', '-1']]) assert.equal(mathIn(solveOf(theme, 'ieq', [l, r]).answer).pop(), k);
  for (const [l, r] of [['xy', '12'], ['x+y', '10'], ['y-2', 'x'], ['y', '[12/x]']]) assert.match(solveOf(theme, 'ieq', [l, r]).answer, /比例しない/);
});

test('比例：見直しで見つけたまちがいが、もどっていない', () => {
  const all = (s: KitSolution): string => s.S.flatMap((t) => [t.why?.title, t.why?.rule, t.why?.warn, ...(t.why?.blocks ?? []).map((q) => ('note' in q ? q.note : 'text' in q ? q.text : ''))]).join(' ');
  /* 絶対値：矢印が2本でも、関数ではない */
  const abs = all(solveOf(theme, 'fun', [], ['abs']));
  assert.match(abs, /2本以上/);
  assert.doesNotMatch(abs, /2本より多く/);
  /* x の変域を求める問題の「なぜ？」は、x の数で話す（12≦y≦−12 ではなく 3≦x≦−3） */
  const back = all(solveOf(theme, 'rback', [-4, -12, 12], ['e', 'e']));
  assert.match(back, /3≦x≦-3/);
  assert.doesNotMatch(back, /12≦y≦-12/);
  /* 三角形の面積のたしかめ：高さが外に出るときは、ひき算（22.5−15） */
  assert.match(solveOf(theme, 'tri', [-1, -4, 5, 1, -4, -4]).check!, /22\.5-15=7\.5/);
  assert.match(solveOf(theme, 'tri', [1, 5, -3, -1, 4, -1]).check!, /12\+9=21/);
  assert.match(solveOf(theme, 'tri', [0, 0, 4, 0, 0, 3]).check!, /12÷2=6/);
  /* 分数でわるときは、逆数をかける手を見せる */
  for (const s of [solveOf(theme, 'pair', [-16, 4, -2], ['y']), solveOf(theme, 'val', ['-[3/4]', 9], ['y']), solveOf(theme, 'pair', ['[1/2]', '[1/3]', ''], ['e'])]) assert.ok(s.S.some((t) => t.label === '逆数をかける'));
  /* 急な直線が下のはしの点を通るときも、名前（ア・イ…）と座標がかさならない */
  for (const f of ['3,-4', '-4,4,[3/4]', '[4/3],3,-4', '3,-4,[3/2]', '-[4/3],-[1/4],-4,-1']) for (const s of solveOf(theme, 'match', [f]).S) assert.deepEqual(sceneProblems(s.fig!), []);
  /* 近い2つの数でも、数直線の文字がかさならない */
  for (const f of [['-1.1', '-1'], ['2.4', '2.5'], ['[1/3]', '[1/2]'], [0, '0.1']]) for (const t of solveOf(theme, 'ineq', f, ['g', 'e']).S) assert.deepEqual(sceneProblems(t.fig!), []);
});

test('比例：解けない入力は、やさしく断る', () => {
  throwsUser(theme, 'val', ['0', '3'], ['x'], '0');
  throwsUser(theme, 'val', ['2', ''], ['x']);
  throwsUser(theme, 'graph', ['0'], [], '0');
  throwsUser(theme, 'graph', ['']);
  throwsUser(theme, 'pair', ['0', '4', ''], ['e']);
  throwsUser(theme, 'pair', ['3', '0', ''], ['e']);
  throwsUser(theme, 'pair', ['3', '6', ''], ['x'], '式だけ');
  throwsUser(theme, 'pair', ['3', '6', '0'], ['y']);
  throwsUser(theme, 'read', ['0', '0'], [], '原点');
  throwsUser(theme, 'read', ['0', '3']);
  throwsUser(theme, 'read', ['3', '0']);
  throwsUser(theme, 'match', ['2'], []);
  throwsUser(theme, 'match', ['2,2'], [], '同じ数');
  throwsUser(theme, 'match', ['3,4'], [], '近すぎて');
  throwsUser(theme, 'ineq', ['', ''], ['n', 'n'], 'なし');
  throwsUser(theme, 'ineq', ['5', '2'], ['e', 'e'], '小さい数');
  throwsUser(theme, 'ineq', ['3', '3'], ['e', 'e'], '同じ');
  throwsUser(theme, 'rng', ['2', '3', '1'], ['e', 'e'], '小さい数');
  throwsUser(theme, 'rng', ['0', '1', '3'], ['e', 'e']);
  throwsUser(theme, 'rback', ['2', '3', '3'], ['e', 'e'], '同じ');
  throwsUser(theme, 'rr', ['1', '2', '1', '5'], [], 'ありません');
  throwsUser(theme, 'tri', ['0', '0', '1', '1', '2', '2'], []);
  throwsUser(theme, 'tbl', ['0', '3', '1,2'], []);
});

test('比例：まとめの動かす図が、どのつまみの値でも、正しくかける', () => {
  for (const p of theme.points) {
    const lab = p.lab;
    if (!lab) continue;
    const go = (i: number, v: Record<string, number>): void => {
      if (i === lab.params.length) {
        assert.deepEqual(sceneProblems(lab.scene(v)), [], `${p.title} ${JSON.stringify(v)}`);
        const s = lab.say!(v);
        mathIn(s).forEach((t) => eqOk(t, `${p.title} ${JSON.stringify(v)}`));
        assert.doesNotMatch(s, /NaN|undefined|-0(?![.\d])/, p.title);
        return;
      }
      const q = lab.params[i];
      for (let x = q.min; x <= q.max + 1e-9; x += q.step ?? 1) go(i + 1, { ...v, [q.id]: x });
    };
    go(0, {});
  }
});
