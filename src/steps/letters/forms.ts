/* 文字式の書き方（レベル1）と、式の値（レベル2）の型。書きかえの手は write.ts、計算は value.ts。画面には依存しない。 */
import { choose, steps } from '../../kit/build.ts';
import { ctr } from './lines.ts';
import type { Tools } from '../../kit/rng.ts';
import type { FieldDef, KitSolution, Kind } from '../../kit/theme.ts';
import { nodesStr, rNum, vals, type Vals } from '../../kit/vals.ts';
import { varsOf, type E } from '../../math/ast.ts';
import { mWidth, mx, plain } from '../../math/m.ts';
import { nMx } from '../../math/num.ts';
import { evalQ } from './evals.ts';
import type { AnyMod, Env, Mod } from './flow.ts';
import { evalAt } from './flow.ts';
import { Q, qeq } from './rat.ts';
import { bodyMx, err, PEN, PLAIN, readE, sumMx, treeOf, type Sum } from './tree.ts';
import { solveVal, type ValP } from './value.ts';
import { BACK, Writer, WRITE, type Phase } from './write.ts';

const EXPR = (keys: FieldDef['keys'], size: FieldDef['size'] = 'full'): FieldDef => ({ name: '式', keys, size });

interface Form {
  e: E;
  s: string;
  /** 書きかえたあとの式 */
  out: string;
}
/** 文字に入れて、たしかめる数。分母が 0 にならないものをさがす */
function tryEnv(e: E): Env | null {
  const vs = [...varsOf(e)].sort();
  if (vs.includes('π')) return null;
  for (const set of [[2, 5, 3, 4, 7], [4, 3, 5, 2, 7], [6, 2, 3, 5, 7]]) {
    const env: Env = Object.fromEntries(vs.map((v, i) => [v, Q(set[i % set.length])]));
    try {
      evalQ(e, env);
      return env;
    } catch {
      /* つぎの組 */
    }
  }
  return null;
}
function readForm(v: Vals, phases: readonly Phase[], done: string): Form {
  const e = readE(v.f[0], '式'),
    s = nodesStr(v.f[0]);
  if (!varsOf(e).length) throw err('文字がありません。a や x の入った式を入れてください');
  if (mWidth(mx(s)) > 17) throw err('式が長すぎます。もう少し短い式にしてください');
  if (varsOf(e).some((x) => x !== 'π') && varsOf(e).length > 5) throw err('文字は、5種類までにしてください');
  if (/\((?:-|\d+)?[a-z][0-9a-z]*\)\^/.test(s)) throw err('(2a)² のように、かっこの中がかけ算の累乗は、中2で習います。a×a の形で入れてください');
  if (/(?:^|[^0-9.a-z])0(?:[×÷(]|[a-zπ])|[×÷]0(?![0-9.])/.test(s)) throw err('0 をかけたり、0 をわったりすると、答えはいつも 0 です。0 でない数を入れてください');
  /* 先に一度、最後まで書きかえてみる。断る文も、ここで出る */
  const t = treeOf(e);
  const b = steps();
  b.start(ctr(sumMx(t, PEN)), {});
  const w = new Writer(b, t, { line: ctr, phases, quiz: false });
  if (!w.run()) throw err(done);
  const env = tryEnv(e);
  if (!varsOf(e).includes('π') && !env) throw err('この式は、分母が 0 になってしまいます。式を確認してください');
  return { e, s, out: w.text };
}
/** たしかめの文：もとの式と、答えの式に、同じ数を入れてみる */
function checkSame(p: Form): string {
  const env = tryEnv(p.e);
  if (!env) return '× と ÷ を書きもどすと、もとの式と同じ計算になる。';
  const dec = p.s.includes('.');
  const a = evalQ(p.e, env),
    b = evalAt(p.out, env);
  return `$${Object.entries(env)
    .map(([k, v]) => `${k}=${nMx(v)}`)
    .join('$、$')}$ を入れると、もとの式は $${nMx(a, dec)}$、答えの式も $${nMx(b, dec)}$。同じ式だと分かる。`;
}
const isLetter = (t: Sum[number]): boolean => t.up.some((x) => x.f.k !== 'n');
/** 別の書き方・まだまとめられること・まとめられないこと、の注 */
function noteOf(out: string): string {
  const t = treeOf(readE(vals('w', [out]).f[0], '式'));
  const f = t.find((x) => x.dn && x.dn.length === 1 && x.dn[0].f.k === 'n' && isLetter(x));
  let s = '';
  if (f && f.dn) {
    const n = f.up.filter((x) => x.f.k === 'n'),
      r = f.up.filter((x) => x.f.k !== 'n');
    const body = bodyMx({ ...f, up: r, dn: null }, PLAIN);
    const grp = r.length === 1 && r[0].f.k === 'g';
    s += `$${bodyMx(f, PLAIN)}$ は、$[${n.length ? bodyMx({ ...f, up: n, dn: null }, PLAIN) : '1'}/${bodyMx({ ...f, up: f.dn, dn: null }, PLAIN)}]${grp && !body.startsWith('(') ? `(${body})` : body}$ と書いてもよい。`;
  }
  if (t.length > 1) {
    const key = t.map((x) => (isLetter(x) && !x.dn ? bodyMx({ ...x, up: x.up.filter((y) => y.f.k !== 'n'), dn: null }, PLAIN) : `#${x.dn ? bodyMx(x, PLAIN) : ''}`));
    const same = key.find((k, i) => !k.startsWith('#') && key.indexOf(k) !== i);
    s += same ? `$${same}$ のついた項どうしは、このあと1つにまとめることもできる。` : '＋ と − は、はぶけない。文字の部分がちがう項は、これ以上まとめられない。';
  }
  return s;
}

const L2: readonly (readonly [string, string])[] = [['a', 'b'], ['x', 'y'], ['a', 'b'], ['m', 'n'], ['x', 'y']];
const neg = (t: Tools, a: number, b: number): string => (t.chance(0.45) ? `(-${t.ri(a, b)})` : String(t.ri(a, b)));

/* ---- ×・÷ を使わない形に書く ---- */

export const write: Mod<Form> = {
  kind: {
    k: 'write',
    name: 'きまりどおりに書く',
    group: '文字式の表し方',
    sub: '× や ÷ を使わない形にする',
    form: '次の式を、文字式のきまりで書く\n{0}',
    f: [EXPR(['a', 'b', 'x', 'y', 'paren', 'frac', 'sq', 'pow'])],
    ex: [vals('write', ['b×(-3)×a']), vals('write', ['a×a×5-b÷2']), vals('write', ['(x+y)÷4×3']), vals('write', ['a÷(b×c)']), vals('write', ['x×(-1)×y'])],
    note: '× や ÷ のある式を入れる。文字は、ほかのアルファベットも打てる',
  },
  make(t) {
    const [p, q] = t.pick(L2),
      l = t.pick(['a', 'x', 'y', 'b', 'n']);
    const r = t.ri(0, 11);
    let s: string;
    if (r === 0) s = t.chance(0.5) ? `${l}×${neg(t, 2, 9)}` : `${q}×${neg(t, 2, 9)}×${p}`;
    else if (r === 1) s = t.pick([`${p}×${p}×${q}`, `${p}×${p}×${t.ri(2, 9)}`, `${p}×${q}×${p}×${t.ri(2, 9)}`, `${p}×${p}×${p}×${neg(t, 2, 5)}`]);
    else if (r === 2) s = t.pick([`(-1)×${l}`, `${q}×1×${p}`, `${p}×(-1)×${q}`]);
    else if (r === 3) s = t.pick([`0.1×${l}`, `${l}×0.1×${l === 'b' ? 'c' : 'z'}`, `${l}×0.${t.ri(2, 9)}`, `${l}×(-0.1)`]);
    else if (r === 4) s = t.pick([`${l}÷${t.ri(2, 9)}`, `${l}÷(-${t.ri(2, 9)})`, `${t.ri(2, 9)}÷${l}`, `${p}÷${q}`]);
    else if (r === 5) s = `(${p}${t.pick(['+', '-'])}${q})÷${t.ri(2, 9)}`;
    else if (r === 6) s = `(${p}${t.pick(['+', '-'])}${q})×${neg(t, 2, 9)}`;
    else if (r === 7) s = t.pick([`${p}÷${q}×${t.ri(2, 9)}`, 'a÷b×c', `${p}×${t.ri(2, 4)}÷${t.pick([5, 7, 9])}`, `x÷y×z`]);
    else if (r === 8) s = t.pick(['a÷(b×c)', 'x÷(y×z)', `${p}÷(${t.ri(2, 5)}×${q})`, `${t.ri(2, 9)}÷(${p}×${q})`]);
    else if (r === 9) s = `${p}×${t.ri(2, 9)}${t.pick(['+', '-'])}${q}÷${t.ri(2, 9)}`;
    else if (r === 10) s = t.pick([`${p}×${t.ri(2, 9)}${t.pick(['+', '-'])}${q}×${t.ri(2, 9)}`, `${t.ri(2, 9)}-${l}×${t.ri(2, 9)}`, `${p}×${p}×${t.ri(2, 9)}-${q}`, `${p}×${t.ri(2, 9)}+${t.ri(1, 9)}`]);
    else s = `(${p}+${q})÷${t.pick([4, 5, 7, 8])}×3`;
    return vals('write', [s]);
  },
  read: (v) => readForm(v, WRITE, 'もう、文字式のきまりどおりの形です。× や ÷ のある式を入れてください'),
  text: ({ s }) => plain(s),
  ask: ({ s }) => `次の式を、× や ÷ を使わないで表そう。\n$${s}$`,
  start: () => '× や ÷ を使わない形で書く',
  solve(p): KitSolution {
    const b = steps(),
      t = treeOf(p.e);
    const many = t.length > 1;
    b.start(ctr(sumMx(t, PEN)), {
      label: '問題の式',
      desc: many ? '＋ と − で区切って、項ごとに見る。#b{橙}は数、#a{青}は文字' : '#b{橙}は数、#a{青}は文字。分けて見ると、書きなおしやすい',
      goal: '× や ÷ を使わない形で書く',
    });
    new Writer(b, t, { line: ctr }).run();
    if (!b.asked) b.ask(choose('きまりどおりの書き方は、どれ？', `$${p.out}$`, [[`$${p.s}$`, '× や ÷ が、まだ残っているよ']]));
    return b.done({ answer: `$${p.out}$`, check: checkSame(p) + noteOf(p.out), doneGoal: '文字式のきまりどおりに書けた！' });
  },
};

/* ---- ×・÷ を使った形にもどす ---- */

export const back: Mod<Form> = {
  kind: {
    k: 'back',
    name: '× や ÷ にもどす',
    group: '文字式の表し方',
    sub: 'はぶかれた記号を書く',
    form: '次の式を、× や ÷ を使って書く\n{0}',
    f: [EXPR(['a', 'b', 'x', 'y', 'frac', 'paren', 'sq', 'pow'])],
    ex: [vals('back', ['5a-[b/2]']), vals('back', ['[x+y/3]']), vals('back', ['-3a^2b']), vals('back', ['2(a+b)'])],
    note: '分数は [分数] のキーで打つ',
  },
  make(t) {
    const [p, q] = t.pick(L2),
      n = t.ri(2, 9),
      m = t.ri(2, 9),
      o = t.pick(['+', '-']);
    return vals('back', [t.pick([`${n}${p}${q}`, `${n}${p}${o}[${q}/${m}]`, `[${p}${o}${q}/${n}]`, `${p}^2${q}`, `${n}${p}^2`, `-${n}${p}`, `${n}(${p}${o}${q})`, `[${n === 9 ? 7 : n}${p}/${n === 9 ? 5 : 9}]`, `${n}${p}${o}${m}${q}`, `[${p}/${q}]${o}${n}`])]);
  },
  read: (v) => readForm(v, BACK, 'はぶかれている × や ÷ がありません。3ab や、分数のある式を入れてください'),
  text: ({ s }) => `${plain(s)} を × や ÷ で表す`,
  ask: ({ s }) => `次の式を、× や ÷ を使って表そう。\n$${s}$`,
  start: () => 'はぶかれた × や ÷ を書く',
  solve(p): KitSolution {
    const b = steps(),
      t = treeOf(p.e);
    b.start(ctr(sumMx(t, PEN)), { label: '問題の式', desc: '数と文字、文字と文字がくっついている所に、× がかくれている。分数の線は、÷ と同じ', goal: 'はぶかれた記号を見つける' });
    new Writer(b, t, { line: ctr, phases: BACK }).run();
    return b.done({ answer: `$${p.out}$`, check: checkSame(p) + (/\)÷|\)×/.test(p.out) ? '（ ）は、1つのまとまりのしるし。はずすと、ちがう計算になる。' : '順番を入れかえたかけ算でも、正しい。'), doneGoal: '× や ÷ を使って書けた！' });
  },
};

/* ---- 式の値 ---- */

const VKEYS: FieldDef['keys'] = ['x', 'y', 'a', 'b', 'frac', 'paren', 'sq', 'pow'];
function readVal(v: Vals, n: 1 | 2): ValP {
  const s = nodesStr(v.f[n]);
  const e = readE(v.f[n], '式');
  const vs = varsOf(e).filter((x) => x !== 'π');
  if (varsOf(e).includes('π')) throw err('π のある式の値は、ここでは求められません。x や a の式を入れてください');
  if (!vs.length) throw err('文字がありません。x の入った式を入れてください');
  if (vs.length > n) throw err(n === 1 ? '文字が2種類あります。「文字が2つ」の型をえらんでください' : '文字は、2種類までにしてください');
  if (n === 2 && vs.length === 1) throw err('文字が1種類だけです。「文字が1つ」の型をえらんでください');
  if (e.k === 'v') throw err('文字1つだけの式です。2x＋5 のように、計算のある式を入れてください');
  if (mWidth(mx(s)) > 11) throw err('式が長すぎます。もう少し短い式にしてください');
  const env = [...vs].sort().map((x, i) => {
    const q = rNum(v.f[i], `${n === 1 ? '文字' : i ? '2つめの文字' : '1つめの文字'}の値`, { min: -100, max: 100 });
    return { v: x, q, dec: nodesStr(v.f[i]).includes('.') };
  });
  const p: ValP = { e, s, env };
  let q;
  try {
    q = evalQ(e, Object.fromEntries(env.map((x) => [x.v, x.q])));
  } catch {
    throw err('分母が 0 になります。0 でわることはできないので、別の数を入れてください');
  }
  if (Math.abs(q.n) > 99999 || q.d > 9999) throw err('答えの数が大きくなりすぎます。小さい数にしてください');
  return p;
}
const evText = (p: ValP): string => p.env.map((x) => `${x.v}=${nMx(x.q, x.dec)}`).join('、');
const valMod = (k: string, n: 1 | 2, kind: Omit<Kind, 'k'>, make: (t: Tools) => Vals): Mod<ValP> => ({
  kind: { k, ...kind },
  make,
  read: (v) => readVal(v, n),
  text: (p) => plain(`${p.s}" （"${evText(p).replace('、', '"、"')}"）"`),
  ask: (p) => `${p.env.map((x) => `$${x.v}=${nMx(x.q, x.dec)}$`).join('、')} のとき、次の式の値を求めよう。\n$${p.s}$`,
  start: () => '式の値を求める',
  solve: solveVal,
});
const VF = (name: string): FieldDef => ({ name, keys: ['frac'], ops: '-.', size: 's' });
export const val1 = valMod(
  'val1',
  1,
  {
    name: '式の値（文字が1つ）',
    group: '式の値',
    sub: 'x の値を入れて計算する',
    form: 'x ＝ {0} のとき、\n次の式の値\n{1}',
    f: [VF('x の値'), EXPR(VKEYS)],
    ex: [vals('val1', [-3, '2x+5']), vals('val1', [-3, '-x^2']), vals('val1', [4, '[12/x]-1']), vals('val1', ['[1/2]', '6x-1'])],
    note: '式の文字は、a など、ほかの文字でもよい',
  },
  (t) => {
    const x = t.pick(['x', 'x', 'a']),
      n = t.ri(2, 6),
      m = t.ri(1, 9),
      v = t.chance(0.65) ? -t.ri(2, 6) : t.ri(2, 6);
    const r = t.ri(0, 9);
    if (r === 0) return vals('val1', [v, `${n}${x}+${m}`]);
    if (r === 1) return vals('val1', [v, `${m}-${n}${x}`]);
    if (r === 2) return vals('val1', [-t.ri(2, 9), t.pick([`-${x}`, `-${x}+${m}`, `-${n}${x}`])]);
    if (r === 3) return vals('val1', [-t.ri(2, 6), t.pick([`${x}^2`, `-${x}^2`, `${x}^2+${m}`, `-${x}^2+${m}`, `(-${x})^2`])]);
    if (r === 4) {
      const d = t.pick([2, 3, 4, 6]) * (t.chance(0.5) ? -1 : 1);
      return vals('val1', [d, t.pick([`[12/${x}]`, `[24/${x}]`, `[12/${x}]+${m}`, `${m}-[24/${x}]`])]);
    }
    if (r === 5) return vals('val1', [v, `${x}^2${t.pick(['+', '-'])}${n}${x}`]);
    if (r === 6) {
      const d = t.pick([2, 3, 4]);
      return vals('val1', [d * t.ri(2, 4) * (t.chance(0.6) ? -1 : 1), `[${x}/${d}]${t.pick(['+', '-'])}${m}`]);
    }
    if (r === 7) return vals('val1', [v, `${n}(${x}${t.pick(['+', '-'])}${m})`]);
    if (r === 8) return vals('val1', [t.pick(['[1/2]', '[1/3]', '-[1/2]', '-[2/3]']), `${t.pick([6, 12])}${x}${t.pick(['+', '-'])}${m}`]);
    return vals('val1', [t.pick(['0.5', '0.2', '-0.5', '1.5']), `${t.pick([2, 4, 10])}${x}${t.pick(['+', '-'])}${m}`]);
  },
);
export const val2 = valMod(
  'val2',
  2,
  {
    name: '式の値（文字が2つ）',
    group: '式の値',
    sub: 'x と y の値を入れて計算する',
    form: 'x ＝ {0}、y ＝ {1} のとき、\n次の式の値\n{2}',
    f: [VF('1つめの文字の値'), VF('2つめの文字の値'), EXPR(VKEYS)],
    ex: [vals('val2', [3, -2, '2x-3y']), vals('val2', [-2, 5, '-x^2+y']), vals('val2', [6, -3, '[x/y]+4']), vals('val2', [-4, 2, 'ab-b^2'])],
    note: '$a$ と $b$ の式なら、左が $a$、右が $b$ の値になる（アルファベット順）',
  },
  (t) => {
    const [x, y] = t.pick([['x', 'y'], ['a', 'b']] as const);
    const n = t.ri(2, 5),
      m = t.ri(2, 5);
    const s = (a: number, b: number): number => t.ri(a, b) * (t.chance(0.5) ? -1 : 1);
    let u = s(2, 5),
      w = s(2, 5);
    if (u > 0 && w > 0) w = -w;
    const r = t.ri(0, 6);
    if (r === 5) {
      w = s(2, 4);
      u = w * s(2, 4);
      return vals('val2', [u, w, t.pick([`[${x}/${y}]`, `[${x}/${y}]+${m}`, `${m}-[${x}/${y}]`])]);
    }
    return vals('val2', [u, w, [`${n}${x}+${m}${y}`, `${n}${x}-${m}${y}`, `${x}${y}+${m}`, `${x}^2-${y}`, `-${x}+${m}${y}`, '', `${n}${x}-${y}^2`][r]]);
  },
);
export const FORMS: AnyMod[] = [write, back, val1, val2];
export { qeq };
