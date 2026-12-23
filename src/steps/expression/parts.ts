/* 式を読む型：項と係数を答える（terms）、一次式を選ぶ（pick）。画面には依存しない。
 *
 * どちらも、× をはぶく前の形（3x ＝ 3×x、x² ＝ x×x）にもどして見せる。係数も、一次かどうかも、そこを見れば分かるから。
 * 図は表。1手ごとに、ますが1つずつうまっていく。 */
import { Q, Q1, qabs, qeq, type Rat } from '../../core/rational.ts';
import { UserError, type EdNode } from '../../core/step.ts';
import { PW, at } from '../../figure/chart.ts';
import { txt, type El, type Scene } from '../../figure/scene.ts';
import { sheet, StepTable, type StepCell } from '../../figure/story.ts';
import { lookOf, plainMx, term1, termMx, type Term } from '../../kit/algebra.ts';
import { steps, why } from '../../kit/build.ts';
import { calc, calc0, ctr, say } from '../../kit/line.ts';
import type { KitSolution, Quiz } from '../../kit/theme.ts';
import { rExpr, type Vals } from '../../kit/vals.ts';
import { eMx, evalQ, unpar, varsOf, type E } from '../../math/ast.ts';
import { mWidth, mx, plain } from '../../math/m.ts';
import { nMx, pMx, sMx } from '../../math/num.ts';
import { monoDeg, monoMx, toPoly, type Mono, type Poly } from '../../math/poly.ts';
import { lengthArea } from './figs.ts';
import { single, sumOf, type Tm } from './tree.ts';
import { whyCoefOne, whyLinear, whyTerms, whyTidy } from './whys.ts';

const err = (m: string): UserError => new UserError(m);
const LETTERS = 'abcdefghijklmnopqrstuvwxyz';
const KANA = ['ア', 'イ', 'ウ', 'エ'];
const penOf = (m: Mono, vars: readonly string[]): 'a' | 'b' | 'c' | 'e' => (!monoDeg(m) ? 'b' : monoDeg(m) > 1 ? 'e' : vars.indexOf(Object.keys(m).find((k) => m[k])!) > 0 ? 'c' : 'a');
/** x² → x×x、xy → x×y */
const timesOf = (m: Mono): string =>
  Object.keys(m)
    .sort()
    .flatMap((k) => Array.from({ length: m[k] }, () => k))
    .join('×');
/** 3x → 3×x、−x → (−1)×x、[x/3] → [1/3]×x。one なら、係数の 1 も書く */
function longMx(t: { c: Rat; m: Mono; dec?: boolean }, one: boolean): string {
  const l = timesOf(t.m);
  if (!l) return nMx(t.c, !!t.dec);
  if (!one && qeq(qabs(t.c), Q1)) return (t.c.n < 0 ? '-' : '') + l;
  return `${pMx(t.c, !!t.dec)}×${l}`;
}

/* ---- 項と係数 ---- */

export interface PTerms {
  k: 'terms';
  s: string;
  e: E;
  ts: Tm[];
  vars: string[];
  /** 書き方をなおした項（1x → x） */
  raw: { from: string; to: string }[];
}
export function readTerms(a: readonly EdNode[], s: string): PTerms {
  const e = rExpr(a, '式', { vars: LETTERS });
  const vars = varsOf(e).sort();
  if (!vars.length) throw err('文字がありません。3x−5 のような、文字をふくむ式を入れてください');
  if (letterBelow(e)) throw err('分母や ÷ のうしろに文字がある項は、ここではあつかえません。分母は数にしてください');
  const list = e.k === '+' ? e.a.map((t) => t.e) : [e];
  for (const x of list) {
    if (x.k === '(' || hasPar(x)) throw err('かっこのある式は、さきに「式を計算する」でかっこをはずしてから入れてください');
    if (x.k === '*' && x.a.some((t) => t.o !== '')) throw err('× や ÷ の記号は、はぶいた形で入れてください（3×x は 3x、x÷3 は x/3 の分数）');
    if (x.k === '/' && unpar(x.n).k === '+' && (unpar(x.n) as Extract<E, { k: '+' }>).a.length > 1) throw err('分子に ＋ や − がある分数は、2/3x−1/3 のように、1つずつの分数に分けて入れてください');
  }
  const all = sumOf(e).a;
  if (!all.every(single)) throw err('式の形が、むずかしくて読めません。3x−5 のように、項をならべた式を入れてください');
  if (all.length > 5) throw err('項が多すぎます。5つまでにしてください');
  if (all.some((t) => monoDeg(t.m) > 2)) throw err('次数が高すぎます。x² や xy までにしてください');
  if (mWidth(mx(s)) > 18) throw err('式が長すぎます。項をへらしてください');
  const raw: { from: string; to: string }[] = [];
  const ts = all.map((t) => {
    const { raw: r, ...u } = t;
    if (r !== undefined) raw.push({ from: r, to: termMx(u) });
    return u;
  });
  if (ts.some((t) => t.c.n === 0)) throw err('0x のような、0 になる項があります。その項をとってから入れてください');
  return { k: 'terms', s, e, ts, vars, raw };
}
const hasPar = (e: E): boolean => e.k === '(' || (e.k === '*' ? e.a.some((t) => hasPar(t.e)) : e.k === '/' ? false : e.k === '^' ? false : e.k === '+' ? e.a.some((t) => hasPar(t.e)) : false);

export function solveTerms(p: PTerms): KitSolution {
  const { ts, vars } = p,
    look = lookOf(vars),
    b = steps();
  const letters = ts.filter((t) => monoDeg(t.m));
  const deg = Math.max(...ts.map((t) => monoDeg(t.m)));
  /* 表：項 → × を使った形 → 係数。at は、ますが開く順番 */
  const A = 1;
  let n = A;
  const at2 = new Map(letters.map((t) => [t.id, ++n]));
  const rows: (string | StepCell | null)[][] = [
    ['"項"', '"× を使うと"', '"係数"'],
    ...ts.map((t): (string | StepCell | null)[] => {
      const pen = penOf(t.m, vars),
        q = at2.get(t.id);
      return [{ v: termMx(t), at: A, pen }, q ? { v: longMx(t, true), at: q } : { v: '"数だけの項"', at: A, pen: 'g' }, q ? { v: nMx(t.c, !!t.dec), at: q, pen: 'e' } : { v: '"なし"', at: A, pen: 'g' }];
    }),
  ];
  const T = new StepTable('t', rows, { head: 'row', rowH: ts.length > 4 ? 27 : 30, size: 15, cols: [1, 1.35, 0.9] });
  const cap = (v: string, y: number, ok: boolean): El => txt('cap', at(PW / 2, y + 13), v, { size: 15, bold: true, pen: ok ? 'c' : 'e' });
  const fig = (k: number, end: boolean = false): Scene => sheet('項と係数をまとめる表', [(y) => T.at(k, { y }), (y) => ({ els: end ? [cap(deg === 1 ? '"一次式"' : '"一次式ではない"', y, deg === 1)] : [], h: y + 24 })], { gap: 4 });
  const chips = (sep: string): string => ts.map((t, i) => `${i ? sep : ''}&${look(t.m)}@${t.id}{${termMx(t)}}`).join('');
  const src = plainMx(ts);

  b.start(calc0(p.raw.length ? p.s : ts.map((t) => `&${look(t.m)}@${t.id}{${termMx(t)}}`).join('')), {
    label: '問題の式',
    goal: '項に分けて、係数を見つける',
    desc: '**項**は、たし算でつながれた1つ1つ。**係数**は、文字にかけてある数',
    fig: fig(0),
  });
  if (p.raw.length) {
    b.group({ label: '書き方をととのえる', goal: 'いつもの書き方になおしてから考える', desc: p.raw.map((r) => `$${r.from}$ は $${r.to}$`).join('、') });
    b.step(calc(ts.map((t) => `&${look(t.m)}@${t.id}{${termMx(t)}}`).join('')), { why: whyTidy(p.raw.map((r) => ({ ...r, why: '係数の $1$ は、書かずにはぶく' }))) });
  }
  const neg = ts.slice(1).some((t) => t.c.n < 0);
  if (neg) {
    const add = ts.map((t, i) => (i ? '+' : '') + (i && t.c.n < 0 ? `(&${look(t.m)}@${t.id}{${termMx(t)}})` : `&${look(t.m)}@${t.id}{${termMx(t)}}`)).join('');
    const plus = ts.map((t, i) => (i ? '+' : '') + (i && t.c.n < 0 ? `(${termMx(t)})` : termMx(t))).join('');
    const bad = ts.map((t, i) => (i ? '+' : '') + termMx(i && t.c.n < 0 ? { ...t, c: qabs(t.c) } : t)).join('');
    const bad2 = ts.map((t, i) => (i ? '+' : '') + (i && t.c.n < 0 ? `(${termMx(t)})` : t.c.n > 0 ? `(-${termMx(t)})` : termMx(t))).join('');
    b.group({
      label: 'たし算の形になおす',
      goal: 'ひき算をたし算になおして、項を見つけやすくする',
      desc: '$-$ は「負の数をたす」と考える',
      quiz: [
        {
          q: 'たし算だけの式になおすと、どれ？',
          ok: `$${plus}$`,
          ng: [
            { a: `$${bad}$`, why: '$-$ を、ただ $+$ に変えると、ちがう式になるよ' },
            { a: `$${bad2}$`, why: '$-$ がつくのは、$-$ のすぐうしろの項だけだよ' },
          ].filter((x) => x.a !== `$${plus}$`),
        },
      ],
    });
    b.step(calc(add), { desc: '$-$ は「負の数をたす」と考える', why: whyTerms(ts), merge: {} });
  }
  /* 項に分ける */
  const list = (a: readonly Term[]): string => a.map((t) => `$${termMx(t)}$`).join(' と ');
  const ngT: Quiz['ng'] = [];
  if (neg) ngT.push({ a: list(ts.map((t) => ({ ...t, c: qabs(t.c) }))), why: '符号も、項の一部だよ' });
  if (letters.length !== ts.length) ngT.push({ a: list(letters), why: '数だけの項も、項の1つだよ' });
  if (ngT.length < 2) ngT.push({ a: ts.map((t) => `$${nMx(t.c, !!t.dec)}$`).join(' と '), why: '文字もふくめて、1つの項だよ' });
  if (ts.length > 1) {
    b.group({ label: '項に分ける', goal: '$+$ の所で切って、項を1つずつ取り出す', desc: `項は ${list(ts)} の ${ts.length}つ`, quiz: [{ q: `$${src}$ の項は、どれ？`, ok: list(ts), ng: ngT.slice(0, 3) }] });
    b.step(ctr(chips('"　"')), { desc: `項は ${list(ts)} の ${ts.length}つ`, merge: {}, fig: fig(A), ...(neg ? {} : { why: whyTerms(ts) }) });
  }
  /* 係数 */
  letters.forEach((t, i) => {
    const v = termMx(t),
      c = nMx(t.c, !!t.dec),
      l = monoMx(t.m),
      one = qeq(qabs(t.c), Q1),
      frac = !one && t.c.d !== 1 && !t.dec;
    const ng: Quiz['ng'] = [];
    if (one) {
      ng.push({ a: 'なし', why: `係数が無いのではないよ。書くのをはぶいてある数を${t.c.n < 0 ? '、符号といっしょに' : ''}考えよう` });
      ng.push(t.c.n < 0 ? { a: '$1$', why: '符号も、係数の一部だよ' } : { a: '$0$', why: `$0$ なら、$0×${l}=0$ で、項が消えてしまうよ` });
    } else if (t.c.n < 0) ng.push({ a: `$${nMx(qabs(t.c), !!t.dec)}$`, why: '符号も、係数の一部だよ' });
    if (frac) ng.push({ a: `$${t.c.d}$`, why: `$${t.c.d}$ は、わっている数。何をかけるのと同じかな？` });
    ng.push({ a: `$${v}$`, why: `係数は、数だけを答えるよ。文字の $${l}$ は、ふくめない` });
    if (monoDeg(t.m) > 1) ng.push({ a: '$2$', why: `右上の $2$ は、$x$ を2回かけた印。係数は、文字の前の数だよ`.replace('$x$', `$${Object.keys(t.m)[0]}$`) });
    b.group({ label: i ? 'つぎの係数を調べる' : '係数を調べる', goal: `$${v}$ を × を使って書いて、かけてある数を見つける`, desc: `$${v}=${longMx(t, true)}$ だから、$${v}$ の係数は $${c}$`, quiz: [{ q: `$${v}$ の係数は、どれ？`, ok: `$${c}$`, ng: ng.filter((x) => x.a !== `$${c}$`).slice(0, 3) }] });
    b.step(ctr(`&${look(t.m)}@${t.id}{${v}}=${t.c.n < 0 ? `#e{(@${t.id}k{${c}})}` : `#e{@${t.id}k{${c}}}`}×&${look(t.m)}@${t.id}x{${timesOf(t.m)}}`), { label: `${plain(v)} の係数を調べる`.slice(0, 18), desc: `$${v}=${longMx(t, true)}$ だから、$${v}$ の係数は $${c}$`, merge: { [`${t.id}k`]: [t.id], [`${t.id}x`]: [t.id] }, fig: fig(at2.get(t.id)!), why: whyCoefOne(t) });
  });
  /* 一次式かどうか */
  const top = ts.find((t) => monoDeg(t.m) === deg)!,
    v0 = vars[0];
  const reason = deg === 1 ? `$${termMx(top)}$ は、文字が1つだけの項。だから、この式は一次式` : `$${termMx(top)}$ は、$${timesOf(top.m)}$ と、文字が2つかけてある。だから、一次式ではない`;
  b.group({
    label: '一次式かどうか',
    goal: 'いちばん多く文字がかけてある項を見る',
    desc: reason,
    quiz: [
      deg === 1
        ? { q: `$${src}$ は、一次式といえる？`, ok: 'いえる', ng: [{ a: 'いえない', why: `$${termMx(top)}$ は、文字が1つだけの項だよ` }], good: '文字が1つだけの項（一次の項）があって、文字が2つ以上の項が無いね' }
        : { q: `$${src}$ は、一次式といえる？`, ok: 'いえない', ng: [{ a: 'いえる', why: `$${termMx(top)}$ を、$×$ を使って書くと、文字がいくつある？` }], good: '文字が2つかけてある項があるね' },
    ],
  });
  b.step(calc0(ts.map((t) => (t === top ? `!{&${look(t.m)}@${t.id}{${termMx(t)}}}` : `&${look(t.m)}@${t.id}{${termMx(t)}}`)).join('')), { desc: reason, why: deg === 1 ? whyLinear(top, longTerm(top, true)) : whyNot('two', termMx(top), longTerm(top), v0, { m: top.m }), merge: {}, fig: fig(n, true) });
  const c1 = (t: Term): string => `$${nMx(t.c, !!t.dec)}$`;
  const coefs = letters.length > 1 ? `係数は、${letters.map((t) => `$${termMx(t)}$ が ${c1(t)}`).join('、')}` : `$${termMx(letters[0])}$ の係数は ${c1(letters[0])}`;
  /* 項を全部たして、もとの式にもどるかを見る。+ だけの式は「4x+7=4x+7」になって、たしかめに見えないので、ことばで書く */
  const sum = ts.map((t, i) => (i ? `+${t.c.n < 0 ? `(${termMx(t)})` : termMx(t)}` : termMx(t))).join('');
  const back = sum === src ? `${ts.map((t) => `$${termMx(t)}$`).join(' と ')} をたすと $${src}$` : `$${sum}=${src}$`;
  return b.done({
    answer: `項は ${ts.map((t) => `$${termMx(t)}$`).join('、')}\n${coefs}\n${deg === 1 ? '一次式である' : '一次式ではない'}`,
    check: ts.length > 1 ? `項を全部たして、もとにもどるか、たしかめよう。\n${back} で、もとの式と同じ！` : `係数と文字をかけて、もとにもどるか、たしかめよう。\n$${longMx(ts[0], true)}=${src}$ で、同じ！`,
    doneGoal: '項と係数が、全部分かった！',
  });
}

/* ---- 一次式を選ぶ ---- */

type Cls = 'ok' | 'two' | 'num' | 'below';
export interface PPick {
  k: 'pick';
  es: { s: string; e: E; cls: Cls; p: Poly | null; long: string }[];
  l: string;
}
/** 分母や、÷ のうしろに文字があるか */
function letterBelow(e: E): boolean {
  switch (e.k) {
    case '/':
      return varsOf(e.d).length > 0 || letterBelow(e.n);
    case '*':
      return e.a.some((t) => (t.o === '/' && varsOf(t.e).length > 0) || letterBelow(t.e));
    case '+':
      return e.a.some((t) => letterBelow(t.e));
    case '(':
      return letterBelow(e.e);
    default:
      return false;
  }
}
/** × を使った形にもどした式 */
/** 1つの項を、× を使った形に。文字の部分に色をつける。one なら、係数の 1 も書く */
function longTerm(t: { c: Rat; m: Mono; dec?: boolean }, one: boolean = false): string {
  const l = timesOf(t.m),
    a = qabs(t.c),
    sg = t.c.n < 0 ? '-' : '';
  if (!l) return sg + nMx(a, !!t.dec);
  return `${sg}${!one && qeq(a, Q1) ? '' : `${nMx(a, !!t.dec)}×`}#${monoDeg(t.m) > 1 ? 'e' : 'a'}{${l}}`;
}
function longForm(e: E, p: Poly | null, one: boolean = false): string {
  if (!p) {
    const one = (x: E): string => (x.k === '/' && varsOf(x.d).length ? `${eMx(x.n)}÷#e{${eMx(x.d)}}` : eMx(x));
    return e.k === '+' ? e.a.map((t, i) => (t.s < 0 ? '-' : i ? '+' : '') + one(t.e)).join('') : one(e);
  }
  if (!p.length) return '0';
  /* かっこの無い式は、打った順のまま */
  let ts: { c: Rat; m: Mono; dec?: boolean }[] = p.map((t) => ({ c: t.c, m: t.m }));
  try {
    const a = sumOf(e).a;
    if (a.every(single)) ts = a;
  } catch {
    /* むずかしい形の式は、整理した形で書く */
  }
  return ts.map((t, i) => (i && t.c.n > 0 ? '+' : '') + longTerm(t, one)).join('');
}
export function readPick(v: Vals, ss: readonly string[]): PPick {
  const es = v.f.map((a, i): PPick['es'][number] => {
    const name = KANA[i];
    const e = rExpr(a, name, { vars: LETTERS });
    if (mWidth(mx(ss[i])) > 10.5) throw err(`${name}の式が長すぎます。みじかい式にしてください`);
    if (letterBelow(e)) return { s: ss[i], e, cls: 'below', p: null, long: longForm(e, null) };
    let p: Poly;
    try {
      p = toPoly(e);
    } catch (x) {
      if (x instanceof UserError) throw x;
      throw err(`${name}の式の形を確認してください`);
    }
    const d = p.length ? Math.max(...p.map((t) => monoDeg(t.m))) : 0;
    if (d > 3) throw err(`${name}の次数が高すぎます。x³ までにしてください`);
    /* x＋5 のように、× を使っても形が変わらない式は、係数の 1 を書く（1×x＋5）。文字が1つかけてあることが、見て分かるように */
    const plain = longForm(e, p),
      long = bare(plain) === ss[i] ? longForm(e, p, true) : plain;
    if (mWidth(mx(long)) > 14) throw err(`${name}の式が長すぎます。みじかい式にしてください`);
    return { s: ss[i], e, cls: d === 1 ? 'ok' : d === 0 ? 'num' : 'two', p, long };
  });
  const vs = [...new Set(es.flatMap((x) => varsOf(x.e)))].sort();
  if (!vs.length) throw err('どの式にも文字がありません。3x−5 のような、文字をふくむ式を入れてください');
  return { k: 'pick', es, l: vs[0] };
}
/** 0x＋3 や x−x＋1 のように、文字は書いてあるが、計算すると消えて数だけになる式なら、その数。ほかは null */
function gone(x: PPick['es'][number]): string | null {
  return x.cls === 'num' && varsOf(x.e).length ? nMx(x.p?.[0]?.c ?? Q(0)) : null;
}
/** 見分けたわけを、その式の文字や項を使って書く */
function reason(x: PPick['es'][number], l: string): string {
  const g = gone(x);
  if (g !== null) return `計算すると $${g}$ で、文字の項が残らない。だから、一次式ではない`;
  if (x.cls === 'num') return '文字の項が無い。数だけの式は、一次式とはいわない';
  if (x.cls === 'below') return `$${l}$ で**わっている**。文字をかけた項ではないので、一次式ではない`;
  const ts = x.p!.filter((t) => monoDeg(t.m) > 0),
    top = ts.reduce((p, t) => (monoDeg(t.m) > monoDeg(p.m) ? t : p));
  if (x.cls === 'two') return `$${timesOf(top.m)}$ と、文字が${monoDeg(top.m)}つかけてある。だから、一次式ではない`;
  return `文字の項は、${ts.length > 1 ? 'どれも' : ''}文字が1つだけ。だから、一次式`;
}
const TAG: Record<Cls, string> = { ok: '"○"', two: '"×"', num: '"×"', below: '"×"' };
export function solvePick(p: PPick): KitSolution {
  const b = steps(),
    { es } = p;
  const rows: (string | StepCell | null)[][] = [
    ['', '"式"', '"× を使うと"', '"一次式"'],
    ...es.map((x, i): (string | StepCell | null)[] => [KANA[i], x.s, { v: gone(x) ?? (x.cls === 'num' ? '"文字なし"' : x.long), at: i + 1 }, { v: TAG[x.cls], at: i + 1, pen: x.cls === 'ok' ? 'c' : 'e' }]),
  ];
  const tall = es.some((x) => x.s.includes('['));
  const T = new StepTable('p', rows, { head: 'both', rowH: tall ? 34 : 30, size: 15 });
  const oks = es.map((x, i) => (x.cls === 'ok' ? KANA[i] : '')).filter(Boolean);
  const fig = (k: number): Scene => sheet('一次式かどうかを調べる表', [(y) => T.at(k, { y, ...(k > es.length ? { hot: es.flatMap((x, i) => (x.cls === 'ok' ? [`${i + 1}-3`] : [])) } : {}) })]);
  /* 2つずつ、2段に書く（「エ」と式のあいだで、行が折れないように） */
  b.start(say(es.map((x, i) => `${i ? (i === 2 ? '\n' : '　') : ''}${KANA[i]} $${x.s}$`).join('')), {
    label: '4つの式',
    goal: '文字が1つだけの項でできた式を見つける',
    desc: '**一次式**は、文字が1つだけの項でできた式。数だけの項が、いっしょにあってもよい',
    fig: fig(0),
  });
  es.forEach((x, i) => {
    const yes = x.cls === 'ok',
      l = varsOf(x.e)[0] ?? p.l;
    b.group({
      label: `${KANA[i]} を調べる`,
      goal: '× を使って、文字の数を見る',
      desc: reason(x, l),
      quiz: [{ q: `${KANA[i]} の $${x.s}$ は、一次式？`, ok: yes ? '一次式' : '一次式ではない', ng: [{ a: yes ? '一次式ではない' : '一次式', why: yes ? `$${x.s}$ は $${bare(x.long)}$。\nかけてある文字の数を数えよう` : gone(x) !== null ? '先に計算してみよう。文字の項は、残るかな？' : x.cls === 'num' ? '文字の項が、1つも無いよ' : x.cls === 'below' ? `$${l}$ で、わっているよ。かけているのではない` : '文字が、いくつかけてあるかを数えよう' }] }],
    });
    /* いちばん多く文字がかけてある項 */
    const top = x.p?.reduce((a, t) => (monoDeg(t.m) > monoDeg(a.m) ? t : a), x.p[0]),
      dec = x.s.includes('.'),
      g = gone(x);
    b.step(ctr(g !== null ? `"${KANA[i]}　"${x.s}=${g}` : x.cls === 'num' ? `"${KANA[i]}　"${x.s}"　（文字が無い）"` : `"${KANA[i]}　"${x.s}=${x.long}`), {
      desc: reason(x, l),
      merge: {},
      fig: fig(i + 1),
      why: x.cls === 'ok' ? whyLinear(term1(top!.c, top!.m, dec), longTerm({ ...top!, dec }, true)) : whyNot(x.cls, x.s, x.long, l, { m: top?.m, v: g ?? (x.cls === 'num' ? nMx(evalQ(x.e, {})) : ''), gone: g !== null }),
    });
  });
  const ans = oks.length ? oks.join('、') : 'なし';
  b.group({ label: '答えをまとめる', goal: '○ がついた式を答える', desc: oks.length ? '○ がついた式が、一次式' : '○ がついた式は、1つも無い' });
  b.step(say(oks.length ? `一次式は **${oks.join('**、**')}**` : '一次式は **1つも無い**'), { fig: fig(es.length + 1), merge: {} });
  return b.done({ answer: oks.length ? `一次式は ${ans}` : '一次式は、1つも無い', check: checkPick(p), doneGoal: '一次式を、見分けられた！' });
}
const bare = (s: string): string => s.replace(/#[a-z]\{([^{}]*)\}/g, '$1');
/** 一次式でないわけ。m はいちばん次数の高い項の文字、v は数だけの式の値 */
function whyNot(c: Cls, s: string, long: string, l: string, o: { m?: Mono; v?: string; gone?: boolean } = {}): ReturnType<typeof why> {
  if (c === 'num')
    return why('なぜ、数だけの式は一次式でないの？', `一次式は、$${l}$ の値が変わると、**式の値も変わる**。数だけの式は、$${l}$ が何でも、いつも同じ値。`, [{ lines: [ctr(o.gone ? `${s}=${o.v}` : s)], note: o.gone ? `計算すると、$${l}$ が残らない` : `$${l}$ が、どこにも無い` }, { text: `$${l}$ に $1$、$2$、$3$ のどれを入れても、値は $${o.v}$ のまま変わらない。` }]);
  if (c === 'below')
    return why('なぜ、文字でわる式は一次式でないの？', `一次の項は、数と $${l}$ を**かけた**もの。$${bare(long)}$ は、$${l}$ で**わっている**ので、形がちがう。`, [
      { lines: [ctr(`${s}=${long}`), ctr(`[${l}/6]=[1/6]×#a{${l}}`)], note: `下のように、$${l}$ が**分子**にあれば、一次の項になる` },
    ], `$[${l}/6]$ と $[6/${l}]$ を、見まちがえないように。`);
  const ls = o.m ? timesOf(o.m).split('×') : [l, l],
    d = ls.length;
  return why(
    `なぜ、文字を${d}つかけると、一次式でないの？`,
    `「一次」の「一」は、**かけてある文字の数が1つ**という意味。${d}つかけてあれば、「${d > 2 ? '三' : '二'}次」になる。`,
    [...(d === 2 ? [{ play: lengthArea(ls[0], ls[1]), note: `$${ls[0]}$ は長さ、$${ls[0]}×${ls[1]}$ は面積。種類がちがう` }] : []), { lines: [ctr(`${s}=${long}`)], note: `赤い所で、文字が${d}つかけてある` }],
    `$2${l}$ は $2×${l}$ で、文字は1つ。$${l}^2$ は $${l}×${l}$ で、文字は2つ。`,
  );
}
/** 文字に 1、2、3 を入れて、変わり方を見る。一次式なら、いつも同じ数ずつ変わる */
function checkPick(p: PPick): string {
  const val = (x: PPick['es'][number]): Rat[] | null => {
    const vs = varsOf(x.e);
    if (vs.length !== 1) return null;
    try {
      return [1, 2, 3].map((n) => evalQ(x.e, { [vs[0]]: Q(n) }));
    } catch {
      return null;
    }
  };
  const f = (i: number): string => {
    const v = val(p.es[i])!;
    return `${KANA[i]} の値は $${v.map((q) => nMx(q)).join('$、$')}$`;
  };
  const good = p.es.findIndex((x) => x.cls === 'ok' && val(x)?.every((q) => q.d === 1)),
    bad = p.es.findIndex((x) => (x.cls === 'two' || x.cls === 'below') && val(x)?.every((q) => q.d === 1));
  if (good < 0) return '× を使って書いて、かけてある文字の数を、もう一度数えてみよう';
  const v = val(p.es[good])!,
    l = varsOf(p.es[good].e)[0],
    d = Q(v[1].n - v[0].n);
  const a = `$${l}$ に $1$、$2$、$3$ を入れてみよう。\n${f(good)}。いつも $${sMx(d)}$ ずつ変わる。これが一次式の目印。`;
  return bad < 0 ? a : `${a}\n${f(bad)}。変わり方がそろわない`;
}
