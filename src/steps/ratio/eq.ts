/* 式だけの問題：比例式を解く・等しい比か調べる・外側と内側の積が等しいわけ・比を簡単にする／比の値 */
import { Q, Q1, gcd, qadd, qdiv, qeq, qmul, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { PW, at } from '../../figure/chart.ts';
import { seg, txt, type El, type Scene } from '../../figure/scene.ts';
import { sheet, wOf } from '../../figure/story.ts';
import { choose, steps, why, type Builder, type Ng } from '../../kit/build.ts';
import { ctr, eq as eqL, say } from '../../kit/line.ts';
import { until, type Tools } from '../../kit/rng.ts';
import type { KitSolution, Why } from '../../kit/theme.ts';
import { chooseVal } from '../../kit/value.ts';
import { nodesStr, rExpr, rOpt, vals, type Vals } from '../../kit/vals.ts';
import { mWidth, mx, plain } from '../../math/m.ts';
import { nMx } from '../../math/num.ts';
import { X, crossOf, isNum, nd, num, propMx, propTxt, rLin, rPart, rootOf, show, simplest, toIntBy, valAt, type Prop, type Word } from './base.ts';
import { IN, OUT, chips, oneTape, products, sameTape } from './figs.ts';
import { checkProp, crossEq, hasDot, solveProp, whyScale } from './prop.ts';

/* ==== 比例式を解く ==== */

interface EqP {
  p: Prop;
  /** 打ったままの形（整理する手がいるとき） */
  typed: string[];
  /** typed の、外のかっこが無い形 */
  raw: string[];
}
const EQ_KEYS = ['x', 'frac', 'paren'] as const;
const side = (name: string): { name: string; keys: (typeof EQ_KEYS)[number][]; size: 's' } => ({ name, keys: [...EQ_KEYS], size: 's' });

/** レベル1：数3つと x。どこに x が来てもよい */
function make1(t: Tools): Vals {
  return until(() => {
    const m = t.ri(1, 9),
      n = t.ri(1, 9);
    if (m === n || gcd(m, n) > 1) return null;
    const r = t.rng();
    let s: string[];
    if (r < 0.66) {
      /* 整数の比 */
      const [i, j] = t.sample([1, 2, 3, 4, 5, 6, 7, 8], 2);
      s = [m * i, n * i, m * j, n * j].map(String);
      if (Math.max(m, n) * Math.max(i, j) > 45) return null;
    } else if (r < 0.78) {
      /* 片方が小数の比 */
      const k = t.ri(2, 9),
        j = t.pick([1, 2, 3]);
      const d = [nd(Q(m * j, 10)), nd(Q(n * j, 10))];
      if (!d.some((x) => x.includes('.'))) return null;
      s = t.chance(0.5) ? [`${m * k}`, `${n * k}`, ...d] : [...d, `${m * k}`, `${n * k}`];
      if (Math.max(m, n) * k > 45) return null;
    } else if (r < 0.9) {
      /* 片方が分数の比 */
      const [a, b] = t.sample([2, 3, 4, 5, 6], 2);
      const [p, q] = [t.ri(1, a - 1), t.ri(1, b - 1)];
      if (gcd(p, a) > 1 || gcd(q, b) > 1) return null;
      const [u, w] = simplest([Q(p, a), Q(q, b)]);
      const k = t.ri(2, 6);
      if (u === w || Math.max(u, w) * k > 60) return null;
      const f = [`[${p}/${a}]`, `[${q}/${b}]`];
      s = t.chance(0.5) ? [`${u * k}`, `${w * k}`, ...f] : [...f, `${u * k}`, `${w * k}`];
      const at0 = s[0].startsWith('[') ? 2 : 0;
      s[at0 + t.ri(0, 1)] = 'x';
      return vals('eq', s);
    } else {
      /* 答えが分数になる */
      const [a, b, c] = [t.ri(2, 9), t.ri(2, 9), t.ri(2, 9)];
      const x = Q(b * c, a);
      if (x.d < 2 || x.d > 7 || a === b || a === c || gcd(a, b) > 1) return null;
      return vals('eq', t.pick([[`x`, `${b}`, `${c}`, `${a}`], [`${b}`, 'x', `${a}`, `${c}`], [`${a}`, `${b}`, `${c}`, 'x']]));
    }
    const at0 = s.some((x) => x.includes('.')) ? (s[0].includes('.') || s[1].includes('.') ? 2 : 0) : t.pick([0, 2]);
    s[at0 + t.ri(0, 1)] = 'x';
    return vals('eq', s);
  });
}
const lin = (a: number, b: number): string => X(a, b).s;
/** レベル2：式が入る比例式 */
function make2(t: Tools): Vals {
  return until(() => {
    const m = t.ri(1, 9),
      n = t.ri(1, 9),
      x = t.ri(1, 15),
      f = t.ri(0, 7),
      h = t.nz(-9, 9);
    if (m === n || gcd(m, n) > 1) return null;
    let s: string[];
    if (f <= 1) {
      /* (x+2):6 = 2:3 */
      const k = t.ri(2, 7);
      s = [lin(1, h), `${n * k}`, `${m}`, `${n}`];
      if (m * k - h < 1 || m * k > 45) return null;
      if (t.chance(0.5)) s = [s[1], s[0], s[3], s[2]];
      if (t.chance(0.3)) s = [s[2], s[3], s[0], s[1]];
    } else if (f <= 3) {
      /* (x+2):3 = x:2 */
      if (n === 1 || m === 1) return null;
      const y = Q(h * n, m - n);
      if (y.d !== 1 || y.n < 1 || y.n > 40 || y.n + h < 1) return null;
      s = [lin(1, h), `${m}`, 'x', `${n}`];
      if (t.chance(0.35)) s = [`${m}`, lin(1, h), `${n}`, 'x'];
    } else if (f === 4) {
      /* 2x:9 = 4:3 */
      const a = t.ri(2, 5),
        k = t.ri(2, 6);
      if ((m * k) % a) return null;
      s = [`${a}x`, `${n * k}`, `${m}`, `${n}`];
      if (t.chance(0.5)) s = [s[2], s[3], s[0], s[1]];
    } else if (f === 5) {
      /* (2x-1):3 = 5:1 */
      const a = t.ri(2, 4),
        k = t.ri(1, 6);
      if (a * x + h !== m * k || m * k < 2) return null;
      s = [lin(a, h), `${n * k}`, `${m}`, `${n}`];
      if (t.chance(0.4)) s = [s[2], s[3], s[0], s[1]];
    } else if (f === 6) {
      /* (x+1):(x-2) = 5:4 */
      const g = t.nz(-6, 6);
      if (g === h) return null;
      const y = Q(m * g - n * h, n - m);
      if (y.d !== 1 || y.n < 1 || y.n > 30 || y.n + h < 1 || y.n + g < 1) return null;
      s = [lin(1, h), lin(1, g), `${m}`, `${n}`];
    } else {
      /* x:(10-x) = 2:3 */
      const k = t.ri(2, 8);
      s = ['x', `${(m + n) * k}-x`, `${m}`, `${n}`];
      if ((m + n) * k > 60) return null;
    }
    return vals('eq', s);
  });
}

/** 比の数が、ぜんぶ 0 より大きいときは帯の図、そうでないときは、数を入れたカードの図 */
function doneFig(p: Prop, x: Rat): Scene {
  const q = p.map((l) => valAt(l, x));
  const hot = p.flatMap((l, i) => (isNum(l) ? [] : [[i >> 1, i & 1] as const]));
  const s = q.map((r) => nMx(r, hasDot(p)));
  if (q.every((r) => r.n > 0)) return sameTape([[num(q[0]), num(q[1]), s[0], s[1]], [num(q[2]), num(q[3]), s[2], s[3]]], { hot });
  return chips(s.map((t) => (t.startsWith('-') ? `(${t})` : t)), { pens: p.map((l) => (isNum(l) ? 'g' : 'a')) });
}
const whyTidy = (from: string, to: string): Why => why('先に整理するのは、なぜ？', '同じ文字の項や、数のかけ算をまとめておくと、比例式が短くなり、まちがえにくい。', [{ lines: eqL(from, to), note: '左と右は、書き方がちがうだけで、同じ大きさ' }]);

export const eqW: Word<EqP> = {
  kind: {
    k: 'eq',
    name: '比例式を解く',
    group: '式だけの問題',
    sub: 'x：6＝2：3 など',
    form: '{0} : {1} = {2} : {3}',
    f: [side('左の比の、前の数'), side('左の比の、後ろの数'), side('右の比の、前の数'), side('右の比の、後ろの数')],
    ex: [vals('eq', ['x', '6', '2', '3']), vals('eq', ['x+2', '3', 'x', '2']), vals('eq', ['x', '4', '1.5', '0.5']), vals('eq', ['9', 'x', '[1/2]', '[1/3]']), vals('eq', ['x', '20-x', '2', '3'])],
    note: '求める数を $x$ にする。$x+2$ のような式も、そのまま入れられる',
  },
  make: make1,
  read(v) {
    const names = ['左の比の、前の数', '左の比の、後ろの数', '右の比の、前の数', '右の比の、後ろの数'];
    const ls = v.f.map((f, i) => rLin(f, names[i]));
    const vs = [...new Set(ls.filter((l) => !isNum(l)).map((l) => l.v))];
    if (!vs.length) throw new UserError('求める文字がありません。4つの数のうち、分からないものを x にしてください');
    if (vs.length > 1) throw new UserError(`文字が2種類あります（${vs.join('、')}）。求める文字は1つだけにしてください`);
    const p = ls as unknown as Prop;
    const { sq } = crossOf(p);
    const twice = (!isNum(p[0]) && !isNum(p[3])) || (!isNum(p[1]) && !isNum(p[2]));
    if (sq.n || twice) throw new UserError(`外側どうしか内側どうしをかけると、${vs[0]}×${vs[0]} が出てくる形です。ここでは、${vs[0]}×${vs[0]} が出ない比例式を入れてください`);
    if (Math.max(mWidth(mx(propTxt(p))), mWidth(mx(ls.map((l) => `(${l.typed})`).join(':'))) - 4) > 20) throw new UserError('式が長すぎます。数や式を短くしてください');
    const x = rootOf(p);
    if (x && (Math.abs(x.n) > 1e7 || x.d > 1e5)) throw new UserError('答えの分数が、とても長くなります。もう少し小さい数にしてください');
    return { p, raw: ls.map((l) => l.typed), typed: ls.map((l) => (/[+-]/.test(l.typed.slice(1)) || l.typed.startsWith('-') ? `(${l.typed})` : l.typed)) };
  },
  text: ({ typed }) => plain(`${typed[0]}:${typed[1]}=${typed[2]}:${typed[3]}`).replace(/ : /g, '：').replace(/ = /g, '＝'),
  ask: ({ typed }) => ({ text: '次の比例式を解こう', lines: [ctr(`${typed[0]}:${typed[1]}=${typed[2]}:${typed[3]}`)] }),
  start: ({ p }) => `${p.find((l) => !isNum(l))!.v} にあてはまる数を求める`,
  solve({ p, typed, raw }) {
    const b = steps(),
      v = p.find((l) => !isNum(l))!.v;
    const same = typed.every((s, i) => s === show(p[i]));
    b.start(ctr(same ? propMx(p) : `${typed[0]}:${typed[1]}=${typed[2]}:${typed[3]}`), {
      label: '問題の式',
      desc: `左の比と右の比が等しい。このような式を**比例式**という。$${v}$ にあてはまる数をさがそう`,
      goal: `${v} にあてはまる数を求める`,
      fig: chips(typed),
    });
    if (!same) {
      const i = p.findIndex((l, k) => show(l) !== typed[k]);
      b.add(ctr(propMx(p)), {
        label: '式を整理する',
        goal: '比の中の式を、短くしておく',
        desc: `$${raw[i]}$ は $${p[i].s}$ と書ける`,
        why: whyTidy(raw[i], p[i].s),
        fig: chips(p.map((l) => show(l))),
      });
    }
    const x = rootOf(p);
    if (!x) return noRoot(b, p, v);
    solveProp(b, p, { done: (r) => doneFig(p, r) });
    const q = p.map((l) => valAt(l, x));
    if (!q[1].n || !q[3].n || !q[0].n || !q[2].n) {
      /* 比の数が 0 になる */
      const back = !q[1].n || !q[3].n;
      b.add(say(back ? `$${v}=${nMx(x)}$ だと、比の後ろの数が $0$ になる` : `$${v}=${nMx(x)}$ だと、比の前の数が $0$ になる`), {
        label: '比の数を確かめる',
        goal: `求めた ${v} を、もとの比に入れてみる`,
        desc: back ? '後ろの数が 0 の比は、比の値（前 ÷ 後ろ）が計算できない。だから、比として使えない' : '0 をふくむ比は、ふつうは使わない。ただ、どちらの比の値も 0 で、式としては成り立つ',
        why: why('なぜ、0 だといけないの？', '比の値は、**前の数 ÷ 後ろの数**。0 でわることはできない。', [{ lines: ctr(`${q.slice(0, 2).map((r) => nMx(r)).join(':')}=${q.slice(2).map((r) => nMx(r)).join(':')}`), note: `$${v}=${nMx(x)}$ を入れた形` }, { text: '比は、2つの量の割合を表すもの。片方が 0 だと、何倍しても、もう片方と比べられない。' }]),
      });
      return b.done({ answer: back ? '**あてはまる数はない**' : `$${v}=${nMx(x)}$`, check: `$${v}=${nMx(x)}$ を入れると、比の数に $0$ が出てくる。式の数を見直してみよう`, doneGoal: '比になるかまで、確かめられた！' });
    }
    return b.done({ answer: `$${v}=${nMx(x, hasDot(p))}$`, check: checkProp(p, x), doneGoal: `${v} の値が求められた！` });
  },
};
/** 解が1つに決まらない比例式 */
function noRoot(b: Builder, p: Prop, v: string): KitSolution {
  solveProp(b, p);
  const all = !crossOf(p).zero.n;
  const { E } = crossEq(p);
  const open = (its: typeof E.L): string => {
    let c = Q(0),
      k = Q(0);
    for (const t of its) {
      const add = (co: Rat, x: boolean): void => void (x ? (c = qadd(c, co)) : (k = qadd(k, co)));
      if (t.k === 't') add(t.c, !!Object.keys(t.m).length);
      else for (const u of t.ts) add(qmul(t.c, u.c), !!Object.keys(u.m).length);
    }
    return X(c, k).s.replaceAll('x', v);
  };
  const [l, r] = [open(E.L), open(E.R)];
  b.add([eqL(l, r), say(all ? `左辺と右辺が、いつも同じ` : `どんな $${v}$ でも、等しくならない`)], {
    label: '両辺をくらべる',
    goal: 'かっこをはずして、両辺をくらべる',
    desc: all ? `${v} がどんな数でも、両辺は等しい` : `$${v}$ の項は同じなのに、数の項がちがう`,
    quiz: choose(`$${l}=${r}$ となる $${v}$ は？`, all ? 'どんな数でもよい' : '1つもない', [[all ? '1つもない' : 'どんな数でもよい', '左辺と右辺を、項ごとに見くらべてみよう'], [`$${v}=0$ だけ`, `$${v}$ に、ほかの数も入れて、たしかめてみよう`]]),
    why: why(`${v} の値が決まらないの？`, all ? '左辺と右辺が同じ式なら、どんな数を入れても等しい。' : '同じ数に、ちがう数をたしたものは、等しくならない。', [{ lines: eqL(l, r) }, { text: all ? `$${v}=1$ でも $${v}=2$ でも、左辺と右辺は同じ数になる。` : `$${v}=1$ でも $${v}=2$ でも、左辺と右辺の差は、いつも同じだけある。` }]),
  });
  return b.done({ answer: all ? '**どんな数でもよい**（比の数が 0 になるものはのぞく）' : '**あてはまる数はない**', check: all ? '左の比と右の比は、もともと同じ割合の比になっている' : '左の比と右の比は、どんな数を入れても、等しくならない', doneGoal: '式の意味まで、考えられた！' });
}
export { make1, make2 };

/* ==== 等しい比か、調べる ==== */

interface SameP {
  q: Rat[];
  /** 小数で書くか（分数で打ったら、分数のまま） */
  dec: boolean;
}
export const sameW: Word<SameP> = {
  kind: {
    k: 'same',
    name: '等しい比か調べる',
    group: '式だけの問題',
    sub: '比の値を出して、くらべる',
    form: '{0} : {1} と\n{2} : {3} は、\n等しい比か？',
    f: ['左の比の、前の数', '左の比の、後ろの数', '右の比の、前の数', '右の比の、後ろの数'].map((name) => ({ name, keys: ['frac'] as const, ops: '/.', size: 's' as const })).map((f) => ({ ...f, keys: [...f.keys] })),
    ex: [vals('same', [4, 6, 10, 15]), vals('same', [6, 8, 9, 16]), vals('same', ['0.6', '1.5', 2, 5])],
  },
  make: (t) =>
    until(() => {
      const [m, n] = [t.ri(1, 7), t.ri(1, 9)];
      const [i, j] = t.sample([1, 2, 3, 4, 5, 6], 2);
      if (m === n || gcd(m, n) > 1 || Math.max(m, n) * Math.max(i, j) > 40) return null;
      const s = [m * i, n * i, m * j, n * j];
      /* 半分くらいは、等しくない比。同じ数をたした形（ありがちなかんちがい）もまぜる */
      if (t.chance(0.5)) {
        if (t.chance(0.5)) {
          const k = t.ri(1, 6);
          s[2] = s[0] + k;
          s[3] = s[1] + k;
        } else s[2 + t.ri(0, 1)] += t.pick([1, 2, 3]);
        if (s[0] * s[3] === s[1] * s[2]) return null;
      }
      return vals('same', s);
    }),
  read: (v) => ({ q: v.f.map((f, i) => rPart(f, ['左の比の、前の数', '左の比の、後ろの数', '右の比の、前の数', '右の比の、後ろの数'][i])), dec: !v.f.some((f) => nodesStr(f).includes('[')) }),
  text: ({ q, dec }) => `${plain(nMx(q[0], dec))}：${plain(nMx(q[1], dec))} と ${plain(nMx(q[2], dec))}：${plain(nMx(q[3], dec))} は等しい比か`,
  ask: ({ q, dec }) => ({ text: `$${nMx(q[0], dec)}:${nMx(q[1], dec)}$ と $${nMx(q[2], dec)}:${nMx(q[3], dec)}$ は、等しい比か調べよう` }),
  start: () => '2つの比が、等しいか調べる',
  solve({ q, dec }) {
    const b = steps();
    const s = q.map((x) => nMx(x, dec)),
      quo = (a: Rat, c: Rat): string => `${nMx(a, dec)}÷${nMx(c, dec)}`,
      r = [qdiv(q[0], q[1]), qdiv(q[2], q[3])];
    const ok = qeq(r[0], r[1]);
    const f = (x: Rat): string => nMx(x);
    b.start(ctr(`${s[0]}:${s[1]}"　と　"${s[2]}:${s[3]}`), { label: '2つの比', desc: '見ただけでは、等しいかどうか分からない。**比の値**でくらべよう', goal: '2つの比が、等しいか調べる', fig: chips(s, { rel: '？', alt: `${plain(s[0])} 対 ${plain(s[1])} と、${plain(s[2])} 対 ${plain(s[3])} の数のカード。間に「？」` }) });
    (['左', '右'] as const).forEach((nm, i) => {
      const [a, c] = [q[2 * i], q[2 * i + 1]];
      const raw = a.d === 1 && c.d === 1 && c.n > 1 ? `[${a.n}/${c.n}]` : null;
      const val = f(r[i]);
      b.add(eqL(`"${nm}の比の値"`, `${quo(a, c)}${raw && raw !== val ? `=${raw}` : ''}=#${i ? 'b' : 'a'}{${val}}`), {
        label: `${nm}の比の値を求める`,
        goal: `${nm}の比を、1つの数で表す`,
        desc: `$${s[2 * i]}:${s[2 * i + 1]}$ の比の値は、前の数 ÷ 後ろの数`,
        fresh: true,
        fig: chips(s, { rel: '？', hot: [2 * i, 2 * i + 1], pens: i ? ['g', 'g', 'b', 'b'] : ['a', 'a', 'g', 'g'], alt: `${nm}の比 ${plain(s[2 * i])} 対 ${plain(s[2 * i + 1])} に注目` }),
        quiz: chooseVal(`$${s[2 * i]}:${s[2 * i + 1]}$ の比の値は？`, `$${val}$`, [
          [`$${f(qdiv(c, a))}$`, '前の数を、後ろの数でわるよ。わる順番をたしかめよう'],
          [`$${f(qmul(a, c))}$`, 'かけ算ではなく、わり算だよ'],
          [`$${f(qadd(a, c))}$`, 'たし算ではなく、わり算だよ'],
        ]),
        why: i ? why('比の値で、くらべられるのは、なぜ？', '比の値は「前の数が、後ろの数の何倍か」。この「何倍か」が同じなら、割合も同じ。', [{ text: `$${s[2]}:${s[3]}$ は、前の数が、後ろの数の $${val}$ 倍。` }, { text: '数が大きくても小さくても、「何倍か」だけでくらべられる。' }]) : why('比の値って、何？', '$a:b$ の**比の値**は、$a÷b$。前の数が、後ろの数の何倍かを表す。', [{ fig: oneTape(num(a), num(c), s[0], s[1]), note: `#a{青}は #b{だいだい} の $${val}$ 倍の長さ` }], '後ろの数 ÷ 前の数、ではないよ。$2:3$ の比の値は $[2/3]$。'),
      });
    });
    b.add(ok ? ctr(`${s[0]}:${s[1]}=${s[2]}:${s[3]}`) : ctr(`#a{${f(r[0])}}≠#b{${f(r[1])}}`), {
      label: '比の値をくらべる',
      goal: '比の値が同じか、見くらべる',
      desc: ok ? '比の値が同じだから、2つの比は等しい。＝ でむすんで、比例式が作れる' : '比の値がちがうから、2つの比は等しくない。＝ でむすべない',
      fresh: true,
      fig: sameTape([[num(q[0]), num(q[1]), s[0], s[1]], [num(q[2]), num(q[3]), s[2], s[3]]]),
      quiz: choose('2つの比は、等しい？', ok ? '等しい' : '等しくない', [[ok ? '等しくない' : '等しい', '比の値を、もう一度見くらべよう']]),
      why: ok
        ? why('帯が同じ所で分かれるのは、なぜ？', '等しい比は、**同じ割合**を表す。だから、同じ長さの帯にすると、分かれる所がそろう。', [{ lines: eqL(`${s[0]}×${s[3]}`, `${s[1]}×${s[2]}`), note: `外側の積も、内側の積も $${nMx(qmul(q[0], q[3]), dec)}$。等しい比なら、いつも成り立つ` }])
        : why('外側と内側の積でも、分かるの？', '等しい比なら、外側の積と内側の積も等しくなる。等しくなければ、比もちがう。', [{ lines: ctr(`${s[0]}×${s[3]}=${nMx(qmul(q[0], q[3]), dec)}`), note: '外側の積' }, { lines: ctr(`${s[1]}×${s[2]}=${nMx(qmul(q[1], q[2]), dec)}`), note: '内側の積。大きさがちがう' }], '比の両方に同じ数を**たしても**、等しい比にはならないよ。'),
    });
    return b.done({ answer: ok ? '**等しい比**' : '**等しくない**', check: `外側の積は $${s[0]}×${s[3]}=${nMx(qmul(q[0], q[3]), dec)}$、内側の積は $${s[1]}×${s[2]}=${nMx(qmul(q[1], q[2]), dec)}$。${ok ? '同じだから、等しい比！' : 'ちがうから、等しい比ではない！'}`, doneGoal: '等しいかどうか、分かった！' });
  },
};

/* ==== 外側の積 ＝ 内側の積 になるわけ ==== */

interface WhyP {
  s: string[];
  /** 数だけのとき、その値 */
  q: Rat[] | null;
}
/** 比を分数の形にならべた図。cross で、ななめにかける組を線で結ぶ。bot で、2つの分母を光らせる */
export function fracCards(s: readonly string[], cross: boolean, bot: boolean = false): Scene {
  const size = 20,
    w = Math.max(46, ...s.map((x) => wOf(x, size) + 16));
  const X0 = PW / 2 - 62,
    X1 = PW / 2 + 62,
    ys = [32, 92];
  const pos: [number, number][] = [
    [X0, ys[0]],
    [X0, ys[1]],
    [X1, ys[0]],
    [X1, ys[1]],
  ];
  const pens = [OUT, IN, IN, OUT] as const;
  const els: El[] = [];
  if (cross) els.push(seg('kO', at(X0 + w / 2 + 2, ys[0] + 10), at(X1 - w / 2 - 2, ys[1] - 10), { pen: OUT, w: 2.4 }), seg('kI', at(X0 + w / 2 + 2, ys[1] - 10), at(X1 - w / 2 - 2, ys[0] + 10), { pen: IN, w: 2.4 }));
  s.forEach((v, i) => {
    const [x, y] = pos[i];
    els.push({ k: 'poly', id: `c${i}`, p: [at(x - w / 2, y - 18), at(x + w / 2, y - 18), at(x + w / 2, y + 18), at(x - w / 2, y + 18)], pen: cross ? pens[i] : bot && i % 2 ? 'e' : 'g', fill: 0.14, w: 1.8, ...(bot && i % 2 ? { hot: true } : {}) }, txt(`c${i}-t`, at(x, y), v, { size }));
  });
  els.push(seg('f0', at(X0 - w / 2 - 6, 62), at(X0 + w / 2 + 6, 62), { w: 2.2 }), seg('f1', at(X1 - w / 2 - 6, 62), at(X1 + w / 2 + 6, 62), { w: 2.2 }));
  if (!cross) els.push(txt('eq', at(PW / 2, 62), '=', { size: 20 }));
  return sheet(`${plain(s[0])} を ${plain(s[1])} の上に、${plain(s[2])} を ${plain(s[3])} の上に置いて、分数の形にした図${cross ? `。${plain(s[0])} と ${plain(s[3])}、${plain(s[1])} と ${plain(s[2])} が、ななめの線で結ばれている` : bot ? `。分母の ${plain(s[1])} と ${plain(s[3])} に注目` : ''}`, [() => ({ els, h: 124 })]);
}
export const whyW: Word<WhyP> = {
  kind: {
    k: 'why',
    name: '積が等しいわけ',
    group: '式だけの問題',
    sub: '比の値から ad＝bc をみちびく',
    form: '{0} : {1} = {2} : {3}\nのとき、外側の積と内側の積が\n等しくなるわけ',
    f: ['左の比の、前', '左の比の、後ろ', '右の比の、前', '右の比の、後ろ'].map((name) => ({ name, keys: ['a', 'b', 'c', 'd'], ops: '', size: 's' as const })),
    ex: [vals('why', ['a', 'b', 'c', 'd']), vals('why', [2, 3, 8, 12]), vals('why', [5, 4, 15, 12])],
    note: '文字 $a$、$b$、$c$、$d$ か、整数を入れる',
  },
  make: (t) =>
    until(() => {
      const [m, n, i, j] = [t.ri(1, 7), t.ri(2, 9), t.ri(1, 4), t.ri(2, 6)];
      if (m === n || gcd(m, n) > 1 || i === j || i * n < 2 || Math.max(m, n) * Math.max(i, j) > 36) return null;
      return vals('why', [m * i, n * i, m * j, n * j]);
    }),
  read(v) {
    const names = ['左の比の、前', '左の比の、後ろ', '右の比の、前', '右の比の、後ろ'];
    const es = v.f.map((f, i) => rExpr(f, names[i], { vars: 'abcdxymn' }));
    const s = v.f.map(nodesStr);
    const letters = es.filter((e) => e.k === 'v').length;
    if (letters === 4) {
      if (new Set(s).size < 4) throw new UserError('同じ文字が2回使われています。a、b、c、d のように、4つともちがう文字にしてください');
      return { s, q: null };
    }
    if (letters) throw new UserError('4つとも文字にするか、4つとも整数にしてください');
    const q = v.f.map((f, i) => rPart(f, names[i]));
    if (q.some((x) => x.d !== 1)) throw new UserError('整数を入れてください。小数や分数の比は「比例式を解く」で使えます');
    if (!qeq(qdiv(q[0], q[1]), qdiv(q[2], q[3]))) throw new UserError(`${s[0]}：${s[1]} と ${s[2]}：${s[3]} は、等しい比ではありません。等しい比になる数を入れてください`);
    return { s, q };
  },
  text: ({ s }) => `${s[0]}：${s[1]}＝${s[2]}：${s[3]} で、外側と内側の積が等しいわけ`,
  ask: ({ s, q }) => ({ text: `$${s[0]}:${s[1]}=${s[2]}:${s[3]}$ のとき、${q ? '外側の積と内側の積が等しくなる' : `$${s[0]}${s[3]}=${s[1]}${s[2]}$ となる`}わけを、比の値を使って考えよう` }),
  start: () => '2つの積が等しくなるわけを考える',
  solve({ s, q }) {
    const [a, b, c, d] = s;
    const B = steps();
    const m = (x: string, y: string): string => (q ? `${x}×${y}` : x < y ? `${x}${y}` : `${y}${x}`);
    const one = b === '1' || d === '1';
    B.start(ctr(`@w0{${a}}:@w1{${b}}=@w2{${c}}:@w3{${d}}`), { label: 'もとの比例式', desc: '2つの比が等しい。ここから出発する', goal: '2つの積が等しくなるわけを考える', fig: chips(s) });
    B.add(eqL(`[@w0{${a}}/@w1{${b}}]`, `[@w2{${c}}/@w3{${d}}]`), {
      label: '比の値で書く',
      goal: '比の等式を、分数の等式になおす',
      desc: '等しい比は、比の値も等しい。比の値は、前の数を後ろの数でわったもの',
      fig: fracCards(s, false),
      quiz: choose('比の値を使って書くと、どれ？', `$[${a}/${b}]=[${c}/${d}]$`, [
        [`$[${a}/${b}]=[${d}/${c}]$`, '右の比だけ、上下が逆になっているよ。前の数を分子にしよう'],
        [`$[${a}/${d}]=[${c}/${b}]$`, '同じ比の2つの数で、1つの分数を作るよ'],
      ], undefined, (x, y) => !!q && fracEq(x) === fracEq(y)),
      why: why('比を、分数で書いていいの？', '$a:b$ の比の値は $a÷b$。わり算は、分数の形で書ける。', [{ lines: eqL(`${a}÷${b}`, `[${a}/${b}]`) }, { lines: eqL(`${c}÷${d}`, `[${c}/${d}]`) }, { text: '2つの比が等しいから、この2つの分数も等しい。' }]),
    });
    B.add(eqL(`[@w0{${a}}/@w1{${b}}]×${b}×${d}`, `[@w2{${c}}/@w3{${d}}]×${b}×${d}`), {
      label: '両辺に、2つの分母をかける',
      goal: '分母をなくして、かけ算だけの形にする',
      desc: `両辺に $${b}×${d}$ をかける。同じ数をかけても、等しいまま`,
      fig: fracCards(s, false, true),
      quiz: choose('分母を両方ともなくすには、両辺に何をかける？', `$${b}×${d}$`, [
        !one && [`$${b}$ だけ`, `右辺の分母 $${d}$ が残ってしまうよ`],
        [`$${a}×${c}$`, 'かけるのは分子ではなく、分母にある数だよ'],
        [`$${a}×${d}$`, `左辺の分母 $${b}$ を消せる数は、どれかな`],
      ], undefined, (x, y) => !!q && prodNum(x) === prodNum(y)),
      why: why('両辺に、同じ数をかけていいの？', '等しいもの（$A=B$）に同じ数をかけても、**等しいまま**（$A×C=B×C$）。', [{ lines: eqL('[1/2]', '[2/4]'), note: '小さい数で見てみよう' }, { lines: eqL('[1/2]×8', '[2/4]×8'), note: '両辺に 8 をかける' }, { lines: eqL('4', '4'), note: 'ちゃんと等しいまま' }], '左辺だけ、右辺だけにかけてはいけないよ。'),
    });
    B.group({
      label: '約分する',
      goal: '分母を消して、かけ算だけにする',
      desc: `左辺は $${b}$、右辺は $${d}$ で約分できる`,
      quiz: choose('約分すると、どれ？', `$${a}×${d}=${c}×${b}$`, [
        [`$${a}×${b}=${c}×${d}$`, `左辺で消えるのは、分母と同じ $${b}$ だよ。残るのは？`],
        [`$${a}×${c}=${b}×${d}$`, '分子どうしは、別の辺にあるよ。1つの辺ずつ約分しよう'],
      ], undefined, (x, y) => !!q && truth(x) === truth(y)),
    });
    B.step(eqL(`[@w0{${a}}/~{@w1{${b}}}{1}]×~{${b}}{1}×${d}`, `[@w2{${c}}/~{@w3{${d}}}{1}]×${b}×~{${d}}{1}`), { label: '線を引いて消す', desc: `左辺では $${b}$ と $${b}$、右辺では $${d}$ と $${d}$ が消える`, fig: fracCards(s, true) });
    B.step(eqL(`#d{${a}}×#d{${d}}`, `#c{${c}}×#c{${b}}`), { label: '残ったものを書く', desc: '残ったのは、図のななめの線で結ばれた組', why: why('残ったのは、どの2つ？', '左の分子と右の分母、右の分子と左の分母。もとの比例式では、**外側どうし・内側どうし**になっている。', [{ play: [fracCards(s, false), fracCards(s, true)], note: 'ななめに結んだ2組が残る' }, { fig: chips(s, { pair: true }), note: '比例式にもどすと、外側どうしと内側どうし' }]) });
    B.add(q ? [eqL(`#d{${a}}×#d{${d}}`, `#c{${b}}×#c{${c}}`), ctr(`${nd(qmul(q[0], q[3]))}=${nd(qmul(q[1], q[2]))}`)] : ctr(`#d{${m(a, d)}}=#c{${m(b, c)}}`), {
      label: '外側の積＝内側の積',
      goal: 'もとの比例式とくらべて、きまりにする',
      desc: `#d{外側}の $${a}$ と $${d}$ の積が、#c{内側}の $${b}$ と $${c}$ の積に等しい`,
      fig: products(s, [0, 3, 1, 2]),
      quiz: choose(q ? '成り立つきまりは、どれ？' : `$${a}:${b}=${c}:${d}$ ならば？`, q ? '外側の積 ＝ 内側の積' : `$${m(a, d)}=${m(b, c)}$`, q ? [['前の数の積 ＝ 後ろの数の積', '残った組を、もとの比例式の中でさがしてみよう'], ['左の比の積 ＝ 右の比の積', '残った組は、＝ をはさんで、はなれた所にあるよ']] : [[`$${m(a, c)}=${m(b, d)}$`, '前の数どうし・後ろの数どうしではないよ。残った組を見直そう'], [`$${m(a, b)}=${m(c, d)}$`, '同じ比の中の2つではないよ。＝ をはさんだ組だよ']]),
      why: why('このきまりは、何の役に立つの？', '4つの数のうち1つが分からなくても、かけ算の式にして求められる。', [{ lines: ctr('x:6=2:3'), note: 'たとえば、この比例式は' }, { lines: eqL('x×3', '6×2'), note: '外側の積＝内側の積 で、方程式になる' }]),
    });
    return B.done({
      answer: q ? `$${a}×${d}=${b}×${c}$` : `$${m(a, d)}=${m(b, c)}$`,
      check: q ? `外側の積は $${a}×${d}=${nd(qmul(q[0], q[3]))}$、内側の積は $${b}×${c}=${nd(qmul(q[1], q[2]))}$。ちゃんと等しい！` : `数を入れてみよう。$2:3=4:6$ なら、$2×6=12$、$3×4=12$ で等しい！`,
      doneGoal: 'わけが説明できた！',
    });
  },
};
/** 「[2/3]=[8/12]」の、両辺の値 */
const fracEq = (s: string): string => [...s.matchAll(/\[(\d+)\/(\d+)\]/g)].map((m) => (Number(m[1]) / Number(m[2])).toFixed(8)).join('=');
const prodNum = (s: string): number => [...s.matchAll(/\d+/g)].reduce((p, m) => p * Number(m[0]), 1);
/** 「2×12=8×3」が、正しい等式か */
const truth = (s: string): boolean => {
  const n = [...s.matchAll(/\d+/g)].map((m) => Number(m[0]));
  return n[0] * n[1] === n[2] * n[3];
};

/* ==== 比を簡単にする・比の値 ==== */

interface SimpP {
  a: Rat;
  b: Rat;
  /** 分数で打ったか */
  fa: boolean;
  fb: boolean;
  want: 'r' | 'v';
}
export const simpW: Word<SimpP> = {
  kind: {
    k: 'simp',
    name: '比を簡単にする',
    group: '式だけの問題',
    sub: '小数・分数の比、比の値も',
    form: '{0} : {1} の {a} は？',
    f: ['前の数', '後ろの数'].map((name) => ({ name, keys: ['frac'], ops: '/.', size: 'm' as const })),
    o: [{ name: '求めるもの', items: [{ v: 'r', t: '簡単な整数の比' }, { v: 'v', t: '比の値' }] }],
    ex: [vals('simp', [12, 18], ['r']), vals('simp', ['0.6', '1.5'], ['r']), vals('simp', ['[2/3]', '[3/4]'], ['r']), vals('simp', [9, 12], ['v'])],
  },
  make: (t) => simpMake(t, 1),
  read(v) {
    const [a, b] = [rPart(v.f[0], '前の数'), rPart(v.f[1], '後ろの数')];
    const fr = v.f.map((f) => nodesStr(f).includes('['));
    if (toIntBy([a, b], fr.some(Boolean)) > 10000) throw new UserError('分母が大きすぎます。もう少し小さい数の比にしてください');
    return { a, b, fa: fr[0], fb: fr[1], want: rOpt(v, 0, ['r', 'v']) };
  },
  text: ({ a, b, fa, fb, want }) => `${plain(nMx(a, !fa))}：${plain(nMx(b, !fb))} ${want === 'r' ? 'を簡単な整数の比にする' : 'の比の値'}`,
  ask: ({ a, b, fa, fb, want }) => ({ text: want === 'r' ? '次の比を、いちばん簡単な整数の比になおそう' : '次の比の、比の値を求めよう', lines: [ctr(`${nMx(a, !fa)}:${nMx(b, !fb)}`)] }),
  start: ({ want }) => (want === 'r' ? 'いちばん簡単な整数の比になおす' : '比の値を求める'),
  solve({ a, b, fa, fb, want }) {
    const B = steps();
    const [na, nb] = [num(a), num(b)];
    let s: [string, string] = [nMx(a, !fa), nMx(b, !fb)];
    const [ea, eb] = simplest([a, b]);
    const kinds = fa || fb ? '分母をはらう' : '小数をなくす';
    B.start(ctr(`${s[0]}:${s[1]}`), { label: '問題の比', desc: '帯は、この比の割合で分けたもの。青が前の数、だいだいが後ろの数', goal: want === 'r' ? 'いちばん簡単な整数の比になおす' : '比の値を求める', fig: oneTape(na, nb, s[0], s[1]) });
    const k = toIntBy([a, b], fa || fb);
    const u = [qmul(a, Q(k)), qmul(b, Q(k))];
    const g = gcd(u[0].n, u[1].n);
    const cut: [number, number] = [ea, eb];
    const opt = (x: Rat, y: Rat): string => `$${nd(x)}:${nd(y)}$`;
    const eqRatio = (p: string, q: string): boolean => p === q;
    if (k > 1) {
      const frac = fa || fb;
      B.group({
        label: `比の両方を ${k} 倍`,
        goal: `${frac ? '分数' : '小数'}をなくして、整数の比にする`,
        desc: `両方に $${k}$ をかけると、$${u[0].n}:${u[1].n}$`,
        quiz: choose(frac ? '分母を両方ともなくすには、何をかける？' : '両方を整数にするには、何をかける？', `両方に $${k}$`, [
          [`前の数だけに $${k}$`, '片方だけにかけると、割合が変わってしまうよ'],
          k !== 10 && !frac && ['両方に $10$', '10 をかけても、まだ小数が残っているよ'],
          frac && a.d > 1 && a.d !== k && [`両方に $${a.d}$`, `$${s[1]}$ のほうが、まだ整数にならないよ`],
          frac && b.d > 1 && b.d !== k && [`両方に $${b.d}$`, `$${s[0]}$ のほうが、まだ整数にならないよ`],
          !frac && [`両方に $${k}$ をたす`, 'たすと、割合が変わってしまうよ。かけ算を使おう'],
        ]),
      });
      B.step(ctr(`${s[0]}×#e{${k}}:${s[1]}×#e{${k}}`), { label: kinds, desc: frac ? `分母を両方とも消せる数は $${k}$。両方にかける` : `小数点が右へ ${String(k).length - 1} つ動くように、両方に $${k}$ をかける`, fig: oneTape(na, nb, s[0], s[1], { mark: `×${k}` }), why: whyScale(a, b, k, true, !frac) });
      s = [`${u[0].n}`, `${u[1].n}`];
      B.step(ctr(`${s[0]}:${s[1]}`), { label: 'かけ算をする', desc: `$${nMx(a, !fa)}×${k}=${s[0]}$、$${nMx(b, !fb)}×${k}=${s[1]}$`, fig: oneTape(na, nb, s[0], s[1]) });
    }
    if (g > 1) {
      const half = [2, 3, 5, 7].find((d) => g % d === 0 && d < g);
      B.group({
        label: `両方を ${g} でわる`,
        goal: 'これ以上わり切れない所まで、小さくする',
        desc: `$${s[0]}$ と $${s[1]}$ の最大公約数 $${g}$ で、両方をわる`,
        quiz: choose(`$${s[0]}:${s[1]}$ を、いちばん簡単にすると？`, `$${ea}:${eb}$`, [
          half !== undefined && [opt(Q(u[0].n / half), Q(u[1].n / half)), 'まだ両方をわり切れる数があるよ'],
          ea !== eb && [`$${eb}:${ea}$`, '比は、順番も大切。前の数は前のままにしよう'],
          ea !== eb && [opt(Q(ea), u[1]), '片方だけでなく、両方を同じ数でわろう'],
          [opt(Q(ea + 1), Q(eb)), 'わり算を、もう一度たしかめよう'],
        ], undefined, eqRatio),
      });
      B.step(ctr(`${s[0]}÷#e{${g}}:${s[1]}÷#e{${g}}`), { label: '最大公約数でわる', desc: `$${s[0]}$ も $${s[1]}$ も、$${g}$ でわり切れる`, fig: oneTape(na, nb, s[0], s[1], { mark: `÷${g}` }), why: whyScale(u[0], u[1], g, false) });
      B.step(ctr(`${ea}:${eb}`), { label: 'わり算をする', desc: `$${s[0]}÷${g}=${ea}$、$${s[1]}÷${g}=${eb}$。帯を同じ大きさで区切ると、$${ea}$ 個と $${eb}$ 個`, fig: oneTape(na, nb, `${ea}`, `${eb}`, { cut }) });
      s = [`${ea}`, `${eb}`];
    }
    if (want === 'r') {
      if (k === 1 && g === 1)
        B.add(ctr(`${ea}:${eb}`), {
          label: 'もう、いちばん簡単',
          goal: '両方をわり切れる数があるか、さがす',
          desc: `$${ea}$ と $${eb}$ を両方わり切れる数は、1 だけ。これが答え`,
          fig: oneTape(na, nb, `${ea}`, `${eb}`, { cut }),
          quiz: choose(`$${ea}:${eb}$ は、もっと簡単になる？`, 'もう簡単にならない', [['まだ簡単になる', '両方をわり切れる数が、1 のほかにあるかな']]),
          why: why('どこまで小さくすればいいの？', '両方の数をわり切れる数が **1 だけ**になったら、いちばん簡単な整数の比。', [{ text: `$${ea}$ と $${eb}$ の最大公約数は $1$。だから、これ以上は小さくならない。` }]),
        });
      const did = k > 1 && g > 1 ? '同じ数をかけて、同じ数でわった' : k > 1 ? `両方に $${k}$ をかけた` : `両方を $${g}$ でわった`;
      return B.done({ answer: `$${ea}:${eb}$`, check: k === 1 && g === 1 ? `比の値は $${nMx(qdiv(a, b))}$。もう約分できない分数だから、これがいちばん簡単な比` : `比の値でたしかめると、もとの比も $${ea}:${eb}$ も、$${nMx(qdiv(a, b))}$ で同じ。${did}だけだから、割合は変わっていない！`, doneGoal: '簡単な整数の比になった！' });
    }
    const r = qdiv(a, b),
      rs = nMx(r);
    B.add(eqL('"比の値"', `${s[0]}÷${s[1]}=${rs}`), {
      label: '前の数 ÷ 後ろの数',
      goal: '前の数が、後ろの数の何倍かを求める',
      desc: `比の値は、前の数を後ろの数でわったもの。$${s[0]}÷${s[1]}=${rs}$`,
      fresh: true,
      fig: oneTape(na, nb, `${ea}`, `${eb}`, { cut }),
      quiz: chooseVal('比の値は、どれ？', `$${rs}$`, [
        [`$${nMx(qdiv(b, a))}$`, 'わる順番が逆だよ。前の数を、後ろの数でわろう'],
        [`$${nMx(qdiv(a, qadd(a, b)))}$`, '全体（前と後ろの和）ではなく、後ろの数でわろう'],
        [`$${nMx(qsub(qadd(a, b), Q1))}$`, 'わり算で求めるよ'],
      ] as Ng[]),
      why: why('比の値は、何を表すの？', '前の数が、後ろの数の**何倍か**を表す。比が等しければ、比の値も等しい。', [{ fig: oneTape(na, nb, `${ea}`, `${eb}`, { cut }), note: `#a{青}の長さは、#b{だいだい}の $${rs}$ 倍` }], '$2:3$ は比、$[2/3]$ は比の値。比の値は、1つの数で答える。'),
    });
    return B.done({ answer: `$${rs}$`, check: `後ろの数 $${nMx(b, !fb)}$ に比の値をかけると、$${nMx(b, !fb)}×${rs}=${nMx(a, !fa)}$。前の数にもどる！`, doneGoal: '比の値が求められた！' });
  },
};
/** hard が 2 なら、小数・分数の比 */
export function simpMake(t: Tools, hard: 1 | 2): Vals {
  return until(() => {
    const [m, n] = [t.ri(1, 9), t.ri(1, 9)];
    if (m === n || gcd(m, n) > 1) return null;
    const w = t.chance(0.7) ? 'r' : 'v';
    if (hard === 1) {
      const k = t.ri(2, 12);
      return Math.max(m, n) * k > 90 ? null : vals('simp', [m * k, n * k], [w]);
    }
    const f = t.ri(0, 2);
    if (f === 0) {
      const k = t.ri(1, 6);
      const [a, b] = [Q(m * k, 10), Q(n * k, 10)];
      return a.d === 1 && b.d === 1 ? null : vals('simp', [nd(a), nd(b)], ['r']);
    }
    const [p, q] = t.sample([2, 3, 4, 5, 6, 8, 9], 2);
    const [c, d] = [t.ri(1, p - 1), t.ri(1, q - 1)];
    if (gcd(c, p) > 1 || gcd(d, q) > 1) return null;
    const whole = f === 2 ? t.ri(2, 6) : 0;
    const e = simplest([Q(c, p), whole ? Q(whole) : Q(d, q)]);
    if (Math.max(...e) > 30) return null;
    return vals('simp', whole ? [`[${c}/${p}]`, whole] : [`[${c}/${p}]`, `[${d}/${q}]`], ['r']);
  });
}
