/* 展開STEP：決まった項の係数だけを求める（coef）・展開が合っているかをたしかめる（chk）。 */
import { qabs, qadd, qeq, qneg, Q, Q0, type Rat } from '../../core/rational.ts';
import { BoxFig, pensOf } from '../../figure/areafig.ts';
import { paper, table, type Cell } from '../../figure/chart.ts';
import type { Scene } from '../../figure/scene.ts';
import { term1, termMx, type Term } from '../../kit/algebra.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { calc, calc0, ctr, say, type Line } from '../../kit/line.ts';
import { answerOf, expandProd, mistakes, Multi, sameMul, sumMx, tidy, valueOf, type MItem } from '../../kit/multi.ts';
import type { KitSolution, Quiz, WhyBlock } from '../../kit/theme.ts';
import { grid, mWidth, mx, plain } from '../../math/m.ts';
import { nMx, pMx } from '../../math/num.ts';
import { monoDeg, monoKey, monoMx, norm, type Mono } from '../../math/poly.ts';
import type { PChk, PCoef } from './core.ts';

const px = (t: Term): string => (t.c.n < 0 ? `(${termMx(t, true)})` : termMx(t, true));
const tx = (t: Term): string => `$${termMx(t, true)}$`;

/* ==== 係数だけを求める ==== */

export function solveCoef(p: PCoef): KitSolution {
  const { F, G, m } = p,
    key = monoKey(m),
    name = `$${monoMx(m)}$`,
    B = new BoxFig(F, G, { tray: true }),
    b = steps(),
    src = `(${sumMx(F)})(${sumMx(G)})`;
  /* m になる組 */
  const hits = F.flatMap((f, i) => G.map((g, j) => ({ i, j, f, g, t: expandProd([f], [g])[0] }))).filter((x) => monoKey(x.t.m) === key);
  const sum = hits.reduce((s, x) => qadd(s, x.t.c), Q0),
    full = tidy(expandProd(F, G));
  const pairT = (x: (typeof hits)[number]): string => `${px(x.f)}×${px(x.g)}`;
  b.start(ctr(src), {
    label: '問題の式',
    goal: `${plainM(m)} になる組だけをさがす`,
    desc: `ぜんぶを展開しなくてよい。求めたいのは、${name} の項だけ`,
    fig: B.view({ show: 0 }),
    why: why(
      'ぜんぶ展開しなくても、いいの？',
      `展開した式の ${name} の項は、かけて ${name} になる**組だけ**からできる。`,
      [{ lines: [calc0('(x+2)(x+3)'), calc('x^2+#a{3x+2x}+6')], note: 'たとえば $x$ の係数なら、$x×3$ と $2×x$ の2つの組だけで $5$ と分かる' }],
      'ほかの項は、同類項ではないので、まざらない。',
    ),
  });
  if (!hits.length) {
    b.add(say(`かけて ${name} になる組は、1つも無い`), {
      label: '組をさがす',
      goal: `かけて ${plainM(m)} になる組をさがす`,
      desc: `どの組をかけても、${name} の項はできない`,
      fig: B.view({ dim: () => true }),
      why: why('項が無いときは、どうするの？', `${name} の項が無いのは、「${name} が **0 こ**」と考える。だから、係数は $0$。`, [{ lines: ctr(`x+1=0x^2+x+1`), note: 'たとえば $x+1$ の、$x^2$ の係数は $0$' }]),
      quiz: choose(`${name} の係数は？`, '$0$', [
        ['$1$', `${name} になる組は、あったかな？`],
        [`$${nMx(full[0].c)}$`, `それは、$${monoMx(full[0].m) || '1'}$ の係数だよ`],
      ]),
    });
    return b.done({ answer: '$0$', check: checkFull(full, name, Q0, src), doneGoal: '係数が分かった！' });
  }
  /* 組をさがす：前のかっこの項を、1つずつ見ていく */
  b.group({
    label: `${plainM(m)} になる組をさがす`,
    goal: '前のかっこの項を1つずつ見て、相手をさがす',
    desc: `かけて ${name} になる組は、$${hits.length}$ つ`,
    quiz: quizPairs(p, hits),
  });
  const lines: Line[] = [];
  hits.forEach((x, n) => {
    lines.push(ctr(pairT(x)));
    const on = (i: number, j: number): boolean => hits.slice(0, n + 1).some((h) => h.i === i && h.j === j);
    b.step([...lines], {
      label: `${n + 1}つめの組`,
      desc: monoDeg(x.f.m) === 0 ? `${tx(x.f)} は数だから、相手は ${name} の項の ${tx(x.g)}` : monoKey(x.f.m) === key ? `${tx(x.f)} は、もう ${name} の項。相手は、数の ${tx(x.g)}` : `${tx(x.f)} にかけて ${name} になるのは、${tx(x.g)}`,
      fig: B.view({ on, hot: (i, j) => i === x.i && j === x.j, cellT: (i, j) => (on(i, j) ? pairT(hits.find((h) => h.i === i && h.j === j)!) : null) }),
      ...(n ? {} : { fresh: true }),
      merge: {},
      ...(n === hits.length - 1
        ? {
            why: why(
              '見落とさないコツは？',
              '前のかっこの項を**左から順に**見て、「何をかければ、その項になる？」と考える。',
              [
                { fig: new BoxFig(F, G).view({ on: (i, j) => hits.some((h) => h.i === i && h.j === j) }), note: hits.length > 1 && hits.every((h) => h.i + h.j === hits[0].i + hits[0].j) ? `${name} になる組は、表の中で、ななめにならぶ` : `色のついたますが、${name} になる組` },
                { lines: hits.slice(0, 3).map((h) => ctr(`${monoMx(h.f.m) || '"数"'}×${monoMx(h.g.m) || '"数"'}=${monoMx(m)}`)), note: 'まず、文字の部分だけを見てさがすと早い' },
              ],
              '数の項も、わすれずに見よう。',
            ),
          }
        : {}),
    });
  });
  const ts = hits.map((x) => x.t);
  const onAll = (i: number, j: number): boolean => hits.some((h) => h.i === i && h.j === j);
  b.add(calc0(sumMx(ts)), {
    label: 'それぞれをかける',
    goal: '見つけた組だけを、かけ算する',
    desc: hits.map((h) => `$${pairT(h)}=${termMx(h.t, true)}$`).slice(0, 3).join('、'),
    fresh: true,
    fig: B.view({ on: onAll, hot: () => true }),
    why: why('かけるときに、気をつけることは？', '係数どうし、文字どうしをかける。**符号も、つけたまま**かける。', [{ lines: hits.slice(0, 3).map((h) => ctr(`${pMx(h.f.c)}×${pMx(h.g.c)}=${nMx(h.t.c)}`)), note: '係数だけを、ぬき出した計算' }], '$-x$ の係数は $-1$、$x^2$ の係数は $1$。見えない $1$ に気をつけよう。'),
    quiz: choose(
      'それぞれをかけると、どれ？',
      `$${sumMx(ts)}$`,
      [
        ...ts.map((t, i): [string, string] | false => t.c.n < 0 && [`$${sumMx(ts.map((q, k) => (k === i ? neg(q) : q)))}$`, `$${pairT(hits[i])}$ の符号を、たしかめよう`]),
        ts.length > 1 && [`$${sumMx(ts.slice(0, -1))}$`, '見つけた組を、ぜんぶかけたかな？'],
        ...ts.map((_, i): [string, string] => [`$${sumMx(ts.map((q, k) => (k === i ? neg(q) : q)))}$`, `$${pairT(hits[i])}$ の符号を、たしかめよう`]),
      ],
      undefined,
      sameMul,
    ),
  });
  const cs = ts.map((t, i) => (t.c.n < 0 || !i ? nMx(t.c) : `+${nMx(t.c)}`)).join('');
  if (ts.length > 1) {
    b.group({
      label: '係数をたす',
      goal: '同類項なので、係数をたして1つにする',
      desc: `$${cs}=${nMx(sum)}$ だから、${name} の係数は $${nMx(sum)}$`,
      quiz: choose(`${name} の係数は？`, `$${nMx(sum)}$`, [
        [`$${nMx(ts.reduce((s, t) => qadd(s, qabs(t.c)), Q0))}$`, '符号も、いっしょにたそう'],
        [`$${nMx(qneg(sum))}$`, 'たした答えは、正の数？ 負の数？'],
        [`$${nMx(ts[0].c)}$`, `${name} になる組は、ほかにもあったね`],
        [`$${nMx(qadd(sum, Q(1)))}$`, 'もう一度、計算してみよう'],
      ]),
    });
    b.step(calc(`(${cs})${monoMx(m)}`), { label: '係数を集める', desc: '文字の部分は同じなので、係数だけをたす' });
    const all = [term1(sum, m)],
      end = B.view({ on: onAll, tray: all });
    b.step(calc(sum.n ? termMx(all[0], true) : '0'), {
      label: '係数をたす',
      ...(sum.n ? { fig: end, tween: B.dropping(end, { on: onAll, tray: all }), ms: 1500 } : {}),
      desc: sum.n ? `${name} の項は $${termMx(term1(sum, m), true)}$` : `ちょうど $0$ になって、${name} の項は消える`,
      why: why('答えに、文字はつけないの？', '**係数**は、文字の前についている**数**のこと。だから、数だけを答える。', [{ lines: ctr(`${sum.n ? termMx(term1(sum, m), true) : `0${monoMx(m)}`}"　の係数は"　${nMx(sum)}`) }], '符号も係数の一部。$-$ をわすれないように。'),
    });
  }
  return b.done({ answer: `$${nMx(sum)}$`, check: checkFull(full, name, sum, src), doneGoal: '係数が分かった！' });
}
const neg = (t: Term): Term => ({ ...t, c: qneg(t.c) });
/** 目的やラベルに書く、ただの文字（x²） */
const plainM = (m: Mono): string => plain(monoMx(m));
function checkFull(full: readonly Term[], name: string, c: Rat, src: string): string {
  const s = sumMx(full);
  return mWidth(mx(s)) < 19 ? `ぜんぶ展開すると $${s}$。${name} の係数は、たしかに $${nMx(c)}$！` : `$${src}$ をぜんぶ展開して、${name} の項だけを集めても、係数は $${nMx(c)}$ になる。`;
}
type Hit = { i: number; j: number; f: Term; g: Term; t: Term };
function quizPairs(p: PCoef, hits: readonly Hit[]): Quiz[] {
  const { F, G, m } = p,
    name = `$${monoMx(m)}$`,
    n = hits.length;
  const h = hits.find((x) => monoDeg(x.f.m) && monoDeg(x.g.m)) ?? hits[0];
  const say2 = (f: Term, g: Term): string => `${tx(f)} と ${tx(g)}`;
  const others = F.flatMap((f) => G.map((g) => ({ f, g, t: expandProd([f], [g])[0] }))).filter((x) => monoKey(x.t.m) !== monoKey(m));
  others.sort((a, b) => Number(b.f === h.f || b.g === h.g) - Number(a.f === h.f || a.g === h.g));
  return [
    ...choose(
      `かけて ${name} になるのは、どの2つ？`,
      say2(h.f, h.g),
      others.map((x): [string, string] => [say2(x.f, x.g), `かけると、$${monoMx(x.t.m) || '"数"'}$ の項になるよ`.replace('$"数"$ の項', '数の項')]),
    ),
    ...choose(`${name} になる組は、ぜんぶでいくつ？`, `$${n}$ つ`, [
      n > 1 && [`$${n - 1}$ つ`, '前のかっこの項を、左から順に見てみよう。まだあるよ'],
      [`$${n + 1}$ つ`, 'かけた結果の、文字の部分をたしかめよう'],
      [`$${F.length * G.length}$ ${F.length * G.length < 10 ? 'つ' : '個'}`, `それは、ぜんぶの組の数だよ。${name} になるのは、どれとどれ？`],
    ]),
  ];
}

/* ==== 展開が合っているか ==== */

/** 出された答えが、どんなまちがいかを見つける（分からなければ null） */
export function reasonOf(its: readonly MItem[], ans: readonly Term[]): string | null {
  const s = sumMx(tidy(ans));
  const one = its.length === 1 ? its[0] : null;
  if (one?.k === 'p' && one.fs.length === 2) {
    const k = term1(one.c, one.m);
    for (const x of mistakes(one.fs[0], one.fs[1])) if (sumMx(tidy(expandProd(x.ts, [k]))) === s) return x.why;
  }
  for (const w of signSlips(its)) if (sumMx(w.ts) === s) return w.why;
  return null;
}
/** いくつかの積の和で、かっこの符号や、前の数をまちがえた答え。at は何番目のまとまりか、part はそのまとまりだけのまちがい */
export function signSlips(its: readonly MItem[]): { ts: Term[]; why: string; at: number; part: Term[] }[] {
  const out: { ts: Term[]; why: string; at: number; part: Term[] }[] = [];
  its.forEach((it, n) => {
    if (it.k !== 'p' || (its.length === 1 && it.fs.length > 1)) return;
    const rest = its.filter((_, k) => k !== n).flatMap(valueOf),
      v = valueOf(it),
      k = term1(it.c, it.m),
      inner = valueOf({ ...it, c: Q(1), m: {} });
    const put = (part: Term[], w: string): void => void out.push({ ts: tidy([...rest, ...part]), why: w, at: n, part });
    if (it.c.n < 0) put([v[0], ...v.slice(1).map(neg)], '前に $-$ があるかっこをはずすとき、うしろの項の符号を変えわすれているよ');
    if (!qeq(qabs(it.c), Q(1)) || monoDeg(it.m)) put([v[0], ...inner.slice(1).map((t) => (it.c.n < 0 ? neg(t) : t))], `かっこの前の $${termMx(k, true)}$ を、うしろの項にかけわすれているよ`);
  });
  return out;
}

export function solveChk(p: PChk): KitSolution {
  const { its } = p,
    b = steps(),
    M = new Multi(b, its, { fig: true });
  const right = answerOf(its),
    ans = p.ans,
    keys = [...new Set(norm([...right, ...ans].map((t) => ({ c: Q(1), m: t.m }))).map((t) => monoKey(t.m)))];
  const find = (ts: readonly Term[], k: string): Term | null => ts.find((t) => monoKey(t.m) === k) ?? null;
  const bad = keys.filter((k) => {
      const x = find(right, k),
        y = find(ans, k);
      return !x || !y || !qeq(x.c, y.c);
    }),
    same = !bad.length;
  const nameOf = (k: string): string => {
    const t = find(right, k) ?? find(ans, k)!;
    return monoDeg(t.m) ? `$${monoMx(t.m)}$ の項` : '数の項';
  };
  /* 数を入れてたしかめる例。いまの問題と同じ (x+3)² にならないようにする（答えを、先に教えてしまうため） */
  const d = p.s.includes('3') ? 5 : 3;
  b.start([calc0(p.s), calc(sumMx(ans))], {
    label: 'A\u00a0さんの答え',
    goal: '自分で展開して、A\u00a0さんの答えとくらべる',
    desc: '合っているかは、見ただけでは分からない。**自分で展開して、くらべる**と分かる',
    fig: M.fig(),
    why: why(
      'ほかのたしかめ方も、あるの？',
      '$x$ に数を入れて、もとの式と答えが**同じ値**になるかを見る方法もある。',
      [{ lines: [ctr(`(1+${d})^2=${(1 + d) ** 2}`), ctr(`1^2+${d * d}=${1 + d * d}`)], note: `$(x+${d})^2$ と $x^2+${d * d}$ に $x=1$ を入れると、値がちがう。だから $(x+${d})^2=x^2+${d * d}$ は、まちがい` }],
      '1つの数で値がちがえば、まちがいと分かる。同じ値になったときは、ほかの数でもたしかめよう。',
    ),
  });
  b.add(M.line(), { label: '自分で展開する', goal: 'もとの式を、はじめから展開する', desc: 'A\u00a0さんの答えは見ないで、もとの式から計算する', fresh: true, fig: M.fig() });
  M.run();
  const reason = same ? null : reasonOf(its, ans);
  /* 1行に1つの式。項の種類ごとに列をそろえ、ちがう所だけを、色とわくで目立たせる */
  const row = (ts: readonly Term[], pen: string): (string | null)[] =>
    keys.map((k) => {
      const t = find(ts, k),
        ng = bad.includes(k);
      if (!t) return ng ? `#${pen}{!{"なし"}}` : null;
      const s = termMx(t, !keys.slice(0, keys.indexOf(k)).some((q) => find(ts, q)));
      return ng ? `#${pen}{!{${s}}}` : s;
    });
  const names = bad.map(nameOf).join('と、');
  b.add(
    ctr(
      grid(
        [
          ['"正しい式　"', ...row(right, 'c')],
          ['"A さん　"', ...row(ans, 'e')],
        ],
        { align: `l${'r'.repeat(keys.length)}` },
      ),
    ),
    {
      label: 'くらべる',
      goal: '項を1つずつ見くらべる',
      desc: same ? 'どの項も同じ。A\u00a0さんの答えは、合っている' : `${names}がちがう${reason ? `。${reason}` : ''}`,
      fresh: true,
      fig: compareFig(right, ans, keys, bad),
      why: same
        ? why('ならぶ順番がちがっていたら？', '項の順番がちがっても、**同じ項がそろっていれば、同じ式**。', [{ lines: ctr('9+6x+x^2=x^2+6x+9'), note: 'たし算は、順番を変えても同じ' }], '次数の高い順に書くと、見くらべやすいよ。')
        : why(
            'A\u00a0さんは、どこでまちがえた？',
            reason ? `${reason.replace(/[。？]?$/, (e) => e || '。')}` : `${names}を、もう一度計算してみよう。`,
            whereWrong(its, ans, bad),
            'まちがいには、わけがある。「どうして、そうなったか」が分かると、次はふせげるよ。',
          ),
      quiz: [
        ...choose('A\u00a0さんの答えは、合っている？', same ? '合っている' : 'まちがっている', [[same ? 'まちがっている' : '合っている', '自分で展開した式と、項を1つずつくらべてみよう']]),
        ...(same ? [] : quizBad(keys, bad, nameOf)),
      ],
    },
  );
  return b.done({
    answer: same ? '合っている' : `まちがっている。正しくは $${sumMx(right) || '0'}$`,
    check: M.check(),
    doneGoal: same ? '合っていることを、たしかめた！' : 'まちがいを見つけて、直せた！',
  });
}
/** まちがえた所を、図や式で見せる：積が1つなら、かけ算の表のどのますか。いくつかの式なら、どのかっこのはずし方か */
function whereWrong(its: readonly MItem[], ans: readonly Term[], bad: readonly string[]): WhyBlock[] {
  const one = its.length === 1 ? its[0] : null,
    s = sumMx(tidy(ans)),
    slip = signSlips(its).find((w) => sumMx(w.ts) === s);
  if (one?.k === 'p' && one.fs.length === 2 && qeq(one.c, Q(1)) && !monoDeg(one.m) && one.fs[0].length * one.fs[1].length <= 9) {
    const [F, G] = one.fs,
      B = new BoxFig(F, G),
      all = expandProd(F, G);
    const lines = bad.slice(0, 2).map((k) => {
      const hits = all.map((t, i) => ({ t, f: F[Math.floor(i / G.length)], g: G[i % G.length] })).filter((x) => monoKey(x.t.m) === k),
        r = tidy(hits.map((x) => x.t));
      return hits.length ? ctr(`${hits.map((x) => `${px(x.f)}×${px(x.g)}`).join('+')}=${sumMx(r) || '0'}`) : null;
    });
    return [
      { fig: B.view({ hot: (i, j) => bad.includes(monoKey(all[i * G.length + j].m)) }), note: '光っているますの項が、A\u00a0さんの答えとちがう' },
      { lines: lines.filter((l) => l !== null), note: 'この計算を、たしかめよう' },
    ];
  }
  if (slip) {
    const it = its[slip.at],
      inner = it.k === 'p' ? valueOf({ ...it, c: Q(1), m: {} }) : [],
      k = it.k === 'p' ? term1(it.c, it.m) : term1(1),
      head = qeq(k.c, Q(-1)) && !monoDeg(k.m) ? '-' : termMx(k, true),
      v = valueOf(it);
    return [
      { lines: [ctr(`${head}(${sumMx(inner)})=${sumMx(slip.part.slice(0, 1))}#e{${rest(slip.part)}}`)], note: 'A\u00a0さんの計算。はじめの項しか、正しくなっていない' },
      { lines: [ctr(`${head}(${sumMx(inner)})=${sumMx(v.slice(0, 1))}#c{${rest(v)}}`)], note: '正しい計算。かっこの中の、**どの項にも**かける' },
    ];
  }
  return [{ text: '展開した式を1行ずつ書いて、どの行からちがっているかをさがそう。' }];
}
/** 2つめからの項（符号つき） */
const rest = (ts: readonly Term[]): string => ts.slice(1).map((t) => termMx(t, false)).join('');
function quizBad(keys: readonly string[], bad: readonly string[], nameOf: (k: string) => string): Quiz[] {
  const list = (ks: readonly string[]): string => ks.map(nameOf).join('と、');
  if (keys.length < 2) return [];
  const good = keys.filter((k) => !bad.includes(k));
  return choose('ちがっているのは、どこ？', list(bad), [
    ...good.map((k): [string, string] => [nameOf(k), 'そこは、同じになっているよ']),
    bad.length > 1 && [nameOf(bad[0]), 'ほかにも、ちがう所があるよ'],
    good.length > 0 && [list(keys), '同じになっている項も、あるよ'],
    good.length > 1 && [list(good), 'そこは、同じになっているよ'],
  ]);
}
/** 正しい式と、出された答えを、項の種類ごとにならべた表 */
function compareFig(right: readonly Term[], ans: readonly Term[], keys: readonly string[], bad: readonly string[]): Scene {
  const monos = keys.map((k) => [...right, ...ans].find((t) => monoKey(t.m) === k)!.m),
    pens = pensOf(monos);
  const row = (ts: readonly Term[], wrong: boolean): Cell[] =>
    monos.map((m, i) => {
      const t = ts.find((x) => monoKey(x.m) === keys[i]),
        ng = bad.includes(keys[i]);
      return { v: t ? termMx(t, true) : 'なし', pen: ng && wrong ? 'e' : t ? pens(m) : 'g', bold: true, ...(ng ? { hot: true, fill: wrong ? 'e' : 'c' } : { fill: pens(m) }) };
    });
  const head: Cell[] = [{ v: '' }, ...monos.map((m): Cell => ({ v: monoMx(m) || '数', pen: 'g' }))];
  const t = table('cmp', [head, [{ v: '正しい式' }, ...row(right, false)], [{ v: '"A さん"' }, ...row(ans, true)]], { head: 'both', rowH: 44, cols: [78, ...monos.map(() => (327 - 78) / monos.length)], size: 17 });
  const said = monos.map((m, i) => `${plainM(m) || '数'}の項は、正しい式が ${plainT(right, keys[i])}、A\u00a0さんが ${plainT(ans, keys[i])}`);
  return paper(t.els, t.h, `正しい式と、A\u00a0さんの答えをくらべた表。${said.join('。')}`);
}
const plainT = (ts: readonly Term[], k: string): string => {
  const t = ts.find((x) => monoKey(x.m) === k);
  return t ? plain(termMx(t, true)) : 'なし';
};
