/* 反比例：答えを、エンジンとは別の計算（JavaScript のふつうの数）で確かめる。
 *   1 共通の約束（lint）
 *   2 どの型の答えも、別の計算と合う（出題された問題と、入力の画面の例）
 *   3 途中の行・説明・たしかめ・なぜ？ に出てくる計算の「＝」が、ぜんぶ正しい
 *   4 特別な場合　5 解けない入力　6 まとめの、動かす図 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sceneProblems } from '../../src/figure/scene.ts';
import { partsOf } from '../../src/kit/line.ts';
import type { KitSolution, Why } from '../../src/kit/theme.ts';
import { nodesStr, vals, type Vals } from '../../src/kit/vals.ts';
import { theme } from '../../src/steps/inverse/theme.ts';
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
/** 式の右辺（記法）に、x の数を入れて計算する。反比例の式も、比例・1次の式も読める */
const evalAt = (s: string, x: number): number => {
  const t = bare(s)
    .replace(/^y=/, '')
    .replace(/(\d|\])x/g, '$1×x')
    .replace(/x/g, `(${x})`);
  const v = num(t);
  assert.ok(v !== null, `計算できない式：${s}`);
  return v;
};
/** 「y＝12/x」の比例定数。反比例の形でなければ NaN */
const constIn = (s: string): number => {
  const t = bare(s);
  if (!/^y=-?\[[^x]+\/\(?-?\d*x\)?\]$/.test(t)) return NaN;
  return evalAt(t, 1);
};
const F = (v: Vals): number[] => v.f.map((f) => num(nodesStr(f)) ?? NaN);
const L = (v: Vals, i: number): number[] => nodesStr(v.f[i]).split(',').map((s) => num(s)!);
/** 変域の答え「−6≦y＜2」 */
const domIn = (s: string): { lo: number; hi: number; li: boolean; hi2: boolean } => {
  const m = /^(.*?)(≦|<)[xy](≦|<)(.*)$/.exec(bare(s));
  assert.ok(m, `変域の形でない：${s}`);
  return { lo: num(m[1])!, hi: num(m[4])!, li: m[2] === '≦', hi2: m[3] === '≦' };
};
/** 場面の式：□ と x から y（ここだけの計算）。inv は、反比例かどうか */
const CTX: Record<string, { f: (n: number, x: number) => number; inv: boolean }> = {
  rect: { f: (n, x) => n / x, inv: true },
  dist: { f: (n, x) => n / x, inv: true },
  walk: { f: (n, x) => n / x, inv: true },
  tank: { f: (n, x) => n / x, inv: true },
  share: { f: (n, x) => n / x, inv: true },
  tape: { f: (n, x) => n / x, inv: true },
  tri: { f: (n, x) => (2 * n) / x, inv: true },
  peri: { f: (n, x) => n / 2 - x, inv: false },
  book: { f: (n, x) => n - x, inv: false },
  pen: { f: (n, x) => n * x, inv: false },
};
const same = (xs: number[]): boolean => xs.every((x) => near(x, xs[0]));

function checkAnswer(v: Vals, sol: KitSolution): void {
  const a = sol.answer,
    m = mathIn(a),
    f = F(v),
    at = `${v.k} ${v.f.map(nodesStr).join(' | ')} ${v.o.join()} → ${a}`;
  const ok = (c: boolean, why: string = ''): void => assert.ok(c, `${at} ${why}`);
  const form = m.find((s) => s.startsWith('y='));
  const dom = (lo: number, hi: number, li: boolean, hi2: boolean): void => {
    const d = domIn(m[0]);
    ok(d.lo < d.hi, '小さいほうが左');
    ok(near(d.lo, lo) && near(d.hi, hi) && d.li === li && d.hi2 === hi2, '変域');
  };
  /** 比例定数 k で、変域 [p, q] のときの、もう一方の変域 */
  const range = (k: number, p: number, q: number, li: boolean, hi2: boolean): void => {
    const u = k / p,
      w = k / q;
    if (u < w) dom(u, w, li, hi2);
    else dom(w, u, hi2, li);
  };
  switch (v.k) {
    case 'ctx': {
      const c = CTX[v.o[0]];
      ok(/反比例する/.test(a) === c.inv, '反比例かどうか');
      for (const x of [1, 2, 5]) ok(near(evalAt(form!, x), c.f(f[0], x)), `x=${x}`);
      if (c.inv) ok(near(num(m[m.length - 1])!, c.f(f[0], 1)), '比例定数');
      break;
    }
    case 'isi': {
      const s = nodesStr(v.f[0]),
        g = (x: number): number => (v.o[0] === 'xy' ? num(s)! / x : evalAt(`y=${s}`, x));
      const inv = near(2 * g(2), g(1)) && near(3 * g(3), g(1)) && near(-1 * g(-1), g(1));
      ok(/反比例する/.test(a) === inv, '反比例かどうか');
      if (inv) ok(near(num(m[m.length - 1])!, g(1)), '比例定数');
      break;
    }
    case 'tc': {
      const k = L(v, 0)[0] * L(v, 1)[0];
      ok(near(num(m[0])!, k) && near(constIn(form!), k));
      break;
    }
    case 'val': {
      const s = bare(m[0]);
      ok(s.startsWith(v.o[0] === 'x' ? 'y=' : 'x=') && near(num(s.slice(2))!, f[0] / f[1]));
      break;
    }
    case 'chg':
      ok(near(num(m[m.length - 1])!, v.o[0] === 't' ? 1 / f[1] : f[1]), '何倍か');
      break;
    case 'graph': {
      ok(/右上と左下/.test(a) === f[0] > 0, '場所');
      for (const [, x, y] of bare(a).matchAll(/\((-?[\d.]+),(-?[\d.]+)\)/g)) ok(near(Number(x) * Number(y), f[0]), '通る点');
      break;
    }
    case 'match': {
      const ks = m.filter((s) => s.startsWith('y=')).map(constIn);
      ok(ks.length === L(v, 0).length && [...ks].sort().join() === [...L(v, 0)].sort().join(), '式がぜんぶある');
      break;
    }
    case 'onp':
      ok(/グラフの上にある/.test(a.replace(/\*/g, '')) === near(f[1] * f[2], f[0]), 'グラフの上か');
      break;
    case 'dir':
      ok(/減る/.test(a) === f[0] > 0 && /増える$/.test(a.replace(/[*。]/g, '')) === f[0] < 0, '増減');
      break;
    case 'pair': {
      const k = f[0] * f[1];
      ok(near(constIn(form!), k), '式');
      if (v.o[0] !== 'e') {
        const last = bare(m[m.length - 1]);
        ok(last.startsWith(v.o[0] === 'x' ? 'y=' : 'x=') && near(num(last.slice(2))!, k / f[2]), 'ほかの値');
      }
      break;
    }
    case 'read':
      ok(near(constIn(form!), f[0] * f[1]));
      break;
    case 'tbl': {
      const k = f[0] * f[1];
      ok(near(constIn(form!), k), '式');
      const xs = [...new Set([f[0], ...L(v, 2)])].sort((p, q) => p - q);
      const ys = a.slice(a.indexOf('左から')).replace('左から', '').split('、').map((s) => (/×/.test(s) ? null : num(s.replace(/[$ ]/g, ''))));
      ok(ys.length === xs.length && xs.every((x, i) => (x === 0 ? ys[i] === null : near(ys[i]!, k / x))), '表');
      break;
    }
    case 'area': {
      const k = f[0] * (v.o[0] === 't' ? 2 : 1) * (v.o[1] === 'n' ? -1 : 1);
      ok(near(num(m[0].replace('a=', ''))!, k) && near(constIn(form!), k));
      break;
    }
    case 'judge': {
      const [xs, ys] = [L(v, 0), L(v, 1)];
      const pro = xs.every((x, i) => x !== 0 || ys[i] === 0) && same(xs.map((x, i) => [x, ys[i]]).filter(([x]) => x).map(([x, y]) => y / x)),
        inv = xs.every((x) => x !== 0) && same(xs.map((x, i) => x * ys[i]));
      ok(/どちらでもない/.test(a) === (!pro && !inv), 'どちらでもない');
      if (inv) ok(/反比例/.test(a) && near(constIn(form!), xs[0] * ys[0]), '反比例');
      if (pro) ok(!/反比例/.test(a) && xs.every((x, i) => near(evalAt(form!, x), ys[i])), '比例');
      break;
    }
    case 'rng':
    case 'rback':
      range(f[0], f[1], f[2], v.o[0] === 'e', v.o[1] === 'e');
      break;
    case 'ctxr':
      range(f[0], f[1], f[2], true, true);
      break;
    case 'rr': {
      const k = num(m[0].replace('a=', ''))!,
        ys = [k / f[0], k / f[1]].sort((p, q) => p - q);
      [f[2], f[3]].forEach((y, i) => ok(Number.isNaN(y) || near(y, ys[i]), 'y の端'));
      const h = [f[2], f[3]].findIndex((y) => Number.isNaN(y));
      ok(h < 0 ? m.length === 1 : near(num(m[1].replace('b=', ''))!, ys[h]), 'b');
      break;
    }
    default:
      assert.fail(`確かめ方の無い型：${v.k}`);
  }
}

for (const lv of [1, 2, 3, 4])
  test(`Lv${lv}：答えが、別の計算と合う`, () => {
    const seen = new Set<string>();
    for (const { v, sol } of problems(theme, lv, 200)) {
      seen.add(v.k);
      checkAnswer(v, sol);
    }
    /* 1つのレベルに、4〜8つの型 */
    assert.ok(seen.size >= 4 && seen.size <= 8, `Lv${lv} の型：${[...seen].join()}`);
  });
test('入力の画面の例も、答えが合う', () => {
  for (const k of theme.kinds) for (const v of k.ex) checkAnswer(v, solveOf(theme, k.k, v.f.map(nodesStr), v.o));
});
test('いろいろな数でも、答えが合う', () => {
  const go = (k: string, f: (string | number)[], o: string[] = []): void => {
    checkAnswer(vals(k, f, o), solveOf(theme, k, f, o));
  };
  for (const a of [1, -1, 5, -7, 30, 100]) for (const x of [2, -3, 5]) for (const o of ['x', 'y']) go('val', [a, x], [o]);
  for (const x of [1, -1, 7, -9]) for (const y of [3, -8, 11]) go('pair', [x, y, 2], ['x']);
  for (const a of [1, -2, 5, 36, -24]) go('graph', [a]);
  for (const s of ['1', '-1', '7', '-13', '2.4']) go('rng', [s, 1, 3], ['l', 'e']);
  for (const S of ['1', '7', '2.5', '100']) for (const o of ['r', 't']) for (const w of ['p', 'n']) go('area', [S], [o, w]);
});

/* ---- 3 計算の「＝」 ---- */

/** 記法の中の「A＝B＝C」が正しいか。数だけの部分どうしをくらべる */
function eqBad(mx: string): string | null {
  for (const part of bare(mx).split(/"[^"]*"|[,、…]/)) {
    const ps = part.split('=').map((s) => num(s));
    for (let i = 1; i < ps.length; i++) if (ps[i] !== null && ps[i - 1] !== null && !near(ps[i]!, ps[i - 1]!)) return part;
  }
  return null;
}
test('途中式・説明・たしかめ・なぜ？ の計算が、ぜんぶ正しい', () => {
  const sols: KitSolution[] = [];
  for (const lv of [1, 2, 3, 4]) for (const { sol } of problems(theme, lv, 120)) sols.push(sol);
  for (const k of theme.kinds) for (const v of k.ex) sols.push(theme.solve(theme.read(v)));
  let n = 0;
  const see = (s: string, where: string): void => {
    n++;
    const e = eqBad(s);
    assert.equal(e, null, `${where}：${s}`);
  };
  for (const sol of sols) {
    const at = sol.answer;
    [sol.answer, sol.check].forEach((s) => mathIn(s ?? '').forEach((q) => see(q, at)));
    for (const st of sol.S) {
      const w = `${at}「${st.label}」`;
      for (const l of st.lines) for (const q of partsOf(l)) if (typeof q === 'string') see(q, w);
      mathIn(st.desc ?? '').forEach((q) => see(q, `${w}の説明`));
      mathIn(st.why?.rule ?? '').forEach((q) => see(q, `${w}のなぜ？`));
      for (const bl of st.why?.blocks ?? []) {
        if ('lines' in bl) for (const l of [bl.lines].flat()) for (const q of partsOf(l)) if (typeof q === 'string') see(q, `${w}のなぜ？の式`);
        mathIn('note' in bl ? (bl.note ?? '') : 'text' in bl ? bl.text : '').forEach((q) => see(q, `${w}のなぜ？の一言`));
      }
    }
  }
  assert.ok(n > 3000, `調べた式の数 ${n}`);
});

/* ---- 4 特別な場合 ---- */

test('比例定数が 1・−1・分数・小数', () => {
  assert.match(solveOf(theme, 'pair', [1, 1, ''], ['e']).answer, /\[1\/x\]/);
  assert.match(solveOf(theme, 'pair', [-1, 1, ''], ['e']).answer, /-\[1\/x\]/);
  assert.match(solveOf(theme, 'pair', ['[2/3]', 9, ''], ['e']).answer, /\[6\/x\]/);
  assert.ok(solveOf(theme, 'pair', ['0.5', 8, ''], ['e']).answer.includes('[4/x]'));
});
test('0 の列は ×、減っていく比例は「比例」', () => {
  assert.match(solveOf(theme, 'tbl', [2, 6, '-3,0,3']).answer, /×/);
  assert.match(solveOf(theme, 'judge', ['1,2,3', '-2,-4,-6']).answer, /比例/);
  assert.doesNotMatch(solveOf(theme, 'judge', ['1,2,3', '-2,-4,-6']).answer, /反比例/);
  assert.match(solveOf(theme, 'judge', ['1,2,3', '9,8,7']).answer, /どちらでもない/);
});
test('大小の順：a＞0 は入れかわり、a＜0 は同じ', () => {
  assert.deepEqual(domIn(mathIn(solveOf(theme, 'rng', [12, 2, 6], ['e', 'l']).answer)[0]), { lo: 2, hi: 6, li: false, hi2: true });
  assert.deepEqual(domIn(mathIn(solveOf(theme, 'rng', [-12, 2, 6], ['e', 'l']).answer)[0]), { lo: -6, hi: -2, li: true, hi2: false });
  assert.deepEqual(domIn(mathIn(solveOf(theme, 'rng', [12, -6, -2], ['e', 'l']).answer)[0]), { lo: -6, hi: -2, li: false, hi2: true });
});

/* ---- 5 解けない入力 ---- */

test('解けない入力は、やさしい言葉でことわる', () => {
  const no: [string, (string | number)[], string[]?][] = [
    ['ctx', [0], ['rect']],
    ['isi', [''], ['y']],
    ['val', [12, 0], ['x']],
    ['val', [12, 0], ['y']],
    ['val', [0, 3], ['x']],
    ['tc', ['1,2,3', '6,5,4']],
    ['tc', ['0,1,2', '0,6,3']],
    ['tc', ['1,2,3', '6,3']],
    ['graph', [0]],
    ['match', ['12,12'], ['f']],
    ['match', ['12,0'], ['f']],
    ['match', ['12,11'], ['t']],
    ['onp', [0, 1, 2]],
    ['dir', [0], ['p']],
    ['pair', [0, 5, ''], ['e']],
    ['pair', [5, 0, ''], ['e']],
    ['pair', [2, 6, 0], ['x']],
    ['pair', [2, 6, 0], ['y']],
    ['pair', [2, 6, ''], ['x']],
    ['read', [0, 3]],
    ['read', ['1.5', 4]],
    ['read', [20, 1]],
    ['tbl', [0, 3, '1,2']],
    ['tbl', [2, 6, '2']],
    ['tbl', [2, 6, '']],
    ['area', [0], ['r', 'p']],
    ['area', [-6], ['r', 'p']],
    ['rng', [12, -2, 6], ['e', 'e']],
    ['rng', [12, 0, 6], ['l', 'e']],
    ['rng', [12, 6, 2], ['e', 'e']],
    ['rng', [12, 3, 3], ['e', 'e']],
    ['rng', [0, 1, 3], ['e', 'e']],
    ['rback', [12, -3, 3], ['e', 'e']],
    ['ctxr', [24, 6, 4], ['dist']],
    ['ctxr', [24, 0, 4], ['dist']],
    ['rr', [2, 6, 3, 8]],
    ['rr', [2, 6, '', '']],
    ['rr', [2, 6, '', 0]],
    ['rr', [-2, 6, 3, 9]],
    ['judge', ['1', '2']],
    ['judge', ['1,1,2', '3,3,6']],
  ];
  for (const [k, f, o] of no) throwsUser(theme, k, f.map(String), o ?? []);
});

/* ---- 6 まとめの、動かす図 ---- */

test('まとめの動かす図は、どのつまみでも、文字が重ならず、はみ出さない', () => {
  for (const pt of theme.points) {
    if (!pt.lab) continue;
    const lab = pt.lab;
    let vs: Record<string, number>[] = [{}];
    for (const p of lab.params) {
      const step = p.step ?? 1,
        n = Math.round((p.max - p.min) / step),
        k = Math.max(1, Math.floor(n / 16));
      const xs = Array.from({ length: Math.floor(n / k) + 1 }, (_, i) => p.min + i * k * step);
      vs = vs.flatMap((v) => xs.map((x) => ({ ...v, [p.id]: x })));
    }
    const bad = new Set<string>();
    for (const v of vs) {
      for (const e of sceneProblems(lab.scene(v))) bad.add(`${e} ${JSON.stringify(v)}`);
      for (const s of mathIn(lab.say?.(v) ?? '')) assert.equal(eqBad(s.replace(/≒/g, '"≒"')), null, `${pt.title}：${s}`);
    }
    assert.deepEqual([...bad].slice(0, 6), [], pt.title);
  }
});

/* ---- 7 見直しで見つけた所 ---- */

/** なぜ？ の中の文字・式・図の読み上げ文を、ぜんぶつなげる */
const said = (w: Why): string =>
  [
    w.rule,
    ...w.blocks.flatMap((b) => [
      'note' in b ? (b.note ?? '') : '',
      'text' in b ? (b.text ?? '') : '',
      ...('lines' in b && b.lines ? [b.lines].flat().flatMap((l) => partsOf(l).map(String)) : []),
      ...('fig' in b && b.fig ? [b.fig.alt] : []),
      ...('play' in b && b.play ? b.play.map((s) => s.alt) : []),
    ]),
  ]
    .map(bare)
    .join(' ');

test('このあとの問いの答えが、先の「なぜ？」に出ていない', () => {
  /** 答えの手より前の、なぜ？ に、その数が出てこないこと */
  const hidden = (sol: KitSolution, n: number, upTo: number = sol.S.length - 1): void => {
    for (const st of sol.S.slice(0, upTo)) if (st.why) assert.doesNotMatch(said(st.why), new RegExp(`(?<![\\d.])${n}(?![\\d.])`), `${sol.answer}「${st.label}」`);
  };
  /* 値を入れて計算：x の値 */
  hidden(solveOf(theme, 'val', [84, 7], ['y']), 12);
  hidden(solveOf(theme, 'val', [-68, -4], ['y']), 17);
  /* 変域から比例定数：もう一方の端 b */
  hidden(solveOf(theme, 'rr', [2, 11, '', 77]), 14);
  hidden(solveOf(theme, 'rr', [-6, -2, 13, '']), 39);
  /* 式を見て：比例定数。表から：比例定数（1つの列で計算する手まで） */
  hidden(solveOf(theme, 'isi', ['[35/x]'], ['y']), 35);
  hidden(solveOf(theme, 'tc', ['2,4,8', '32,16,8']), 64, 2);
  /* 場面：「いつも同じになるのは？」と聞く前に、x×y と言わない */
  const c = solveOf(theme, 'ctx', [36], ['rect']),
    q = c.S.findIndex((st) => st.label === 'xとyをかけてみる');
  assert.ok(q > 0);
  for (const st of c.S.slice(0, q)) if (st.why) assert.doesNotMatch(said(st.why), /x×y/, st.label);
});
test('何倍になるか の「なぜ？」は、その問題の倍で説明する', () => {
  const titles = (f: number[], o: string): string => solveOf(theme, 'chg', f, [o]).S.map((s) => s.why?.title ?? '').join();
  assert.match(titles([12, 3], 't'), /xが3倍だとyは3分の1/);
  assert.match(titles([24, 2], 'd'), /xが2分の1だとyは2倍/);
});
test('題の1行の分数は、もとの式と同じ意味になる', () => {
  const t = (s: string): string => theme.text(theme.read(vals('isi', [s], ['y'])));
  assert.match(t('[12/x+1]'), /12\/\(x＋1\)/);
  assert.match(t('[12/x]+1'), /12\/x＋1/);
  assert.match(t('x^2'), /x²/);
});
test('たしかめの文が、その場合に合っている', () => {
  assert.doesNotMatch(solveOf(theme, 'tbl', [3, -4, '0']).check ?? '', /どちらも/);
  assert.match(solveOf(theme, 'judge', ['0,1,2', '1,3,5']).check ?? '', /x=0/);
  assert.match(solveOf(theme, 'judge', ['-1,1,2', '0,3,4']).check ?? '', /0\$ になることはない/);
});
test('正の数だけの計算の問いに、符号だけちがう選択肢を入れない', () => {
  const wrongs = (r: KitSolution): string => JSON.stringify(r, (k, v) => (k === 'fig' || k === 'figOut' ? undefined : v)).match(/"ng":\[.*?\}\]/g)?.join() ?? '';
  const w = wrongs(solveOf(theme, 'onp', [24, 3, 9]));
  assert.match(w, /12/);
  assert.doesNotMatch(w, /-27/);
  /* 負の数が出てくるときは、符号のまちがいがいちばん多いので、入れておく */
  assert.match(wrongs(solveOf(theme, 'onp', [-24, 3, -9])), /27/);
});
