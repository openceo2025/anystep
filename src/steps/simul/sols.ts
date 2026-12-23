/* 「解」そのものをあつかう型。画面には依存しない。
 *   one 二元一次方程式の解をさがす（自然数の解をぜんぶ・0以上の整数の解をぜんぶ・表をつくる）
 *   tbl 2つの式の解の表から、共通の組をさがす
 *   chk 組が、連立方程式の解かどうかを確かめる
 *   sel ア・イ・ウの組から、解をえらぶ */
import { Q, Q1, qabs, qadd, qeq, qmul, type Rat } from '../../core/rational.ts';
import { sameValue } from '../../kit/value.ts';
import { UserError } from '../../core/step.ts';
import { Plane } from '../../figure/graph.ts';
import { declutter, type Scene } from '../../figure/scene.ts';
import { expandAll, plainMx, term1, type Item, type Term } from '../../kit/algebra.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { ctr, eq, say, type Line } from '../../kit/line.ts';
import { Simul, plugMx, ptMx, type SimEq } from '../../kit/simul.ts';
import type { FieldDef, WhyBlock } from '../../kit/theme.ts';
import { rList, rNum, rOpt, vals } from '../../kit/vals.ts';
import { grid, mx, row, sym, type M } from '../../math/m.ts';
import { nMx, nTxt, qnum } from '../../math/num.ts';
import { monoKey } from '../../math/poly.ts';
import { eqField, eqOf, gcdN, isInt, num, numField, pt, readPair, small, tidy, yOf, type Sub } from './base.ts';
import { dotsFig, pickTable, pile, solTable, twoTables, type Col } from './maps.ts';
import { braceLine, srcOf, tilePreview, titleOf } from './sys.ts';
import { TileFig, type TileRow, type TileView } from './tiles.ts';

type Tri = [Rat, Rat, Rat];
const stdL = (s: Tri): Term[] => [term1(s[0], { x: 1 }), term1(s[1], { y: 1 })];

/* ==== one：二元一次方程式の解 ==== */

type How = 'nat' | 'zero' | 'tab';
interface OneP {
  e: SimEq;
  /** 整数にそろえた ax+by=c */
  s: Tri;
  how: How;
  S: Simul;
}
const NAME: Record<How, string> = { nat: '自然数', zero: '0以上の整数', tab: '' };
/** 1回分の、数を入れた結果 */
interface Try {
  u: number;
  w: Rat;
  ok: boolean;
}
interface Plan {
  /** 数を入れる文字（0 が x、1 が y） */
  n: 0 | 1;
  tries: Try[];
  kind: 'some' | 'none' | 'many';
}
const MAXN = 11;

function planOne(s: Tri, how: How): Plan {
  const lo = how === 'nat' ? 1 : 0;
  const [a, b, c] = s.map((q) => q.n) as [number, number, number];
  const run = (n: 0 | 1, max: number, stop: (w: Rat) => boolean): Try[] => {
    const out: Try[] = [];
    for (let u = how === 'tab' ? 0 : lo; out.length < max; u++) {
      const w = n === 0 ? Q(c - a * u, b) : Q(c - b * u, a);
      out.push({ u, w, ok: isInt(w) && w.n >= lo });
      if (stop(w)) break;
    }
    return out;
  };
  if (how === 'tab') return { n: 0, tries: run(0, 6, () => false), kind: 'many' };
  if (b > 0) {
    /* 係数の大きい文字に入れると、調べる回数が少ない */
    const n: 0 | 1 = b > a ? 1 : 0;
    const tries = run(n, 60, (w) => num(w) < lo);
    if (tries.length > MAXN) throw new UserError('調べる数が多くて、表に入りきりません。＝ の右の数を、もう少し小さくしてください');
    return { n, tries, kind: tries.some((t) => t.ok) ? 'some' : 'none' };
  }
  /* 3x−2y=1 のように、一方をふやすと、もう一方もふえる */
  const can = c % gcdN(a, -b) === 0;
  const n: 0 | 1 = a === 1 && b !== -1 ? 1 : 0;
  let found = 0;
  const all = run(n, 40, () => false);
  const cut = all.findIndex((t) => (t.ok && ++found === 3 ? true : false));
  const size = can ? cut + 1 : 6;
  if (can && (cut < 0 || size > MAXN)) throw new UserError('解になる組が、表の外の大きな数になってしまいます。もう少し小さい数の式にしてください');
  return { n, tries: all.slice(0, Math.max(size, 5)), kind: can ? 'many' : 'none' };
}

/** 数を入れたタイルの式と、その下の表 */
function oneFigs(p: OneP, plan: Plan): { start: Scene; at: (i: number) => ReturnType<typeof pile>; end: Scene } {
  const L = stdL(p.s),
    R = [term1(p.s[2])];
  const u = plan.n ? 'y' : 'x',
    w = plan.n ? 'x' : 'y';
  const row = (t?: Try): TileRow => {
    if (!t) return { id: 'r0', L, R };
    const known: Record<string, Rat> = { [u]: Q(t.u) };
    if (t.ok || p.how === 'tab') known[w] = t.w;
    return { id: 'r0', L, R, known, ok: t.ok || p.how === 'tab' };
  };
  const say0 = pt(`${plainMx(L)}=${plainMx(R)}`);
  const views: TileView[] = [
    { rows: [row()], alt: `タイルの図。${say0}` },
    ...plan.tries.map((t): TileView => ({ rows: [row(t)], alt: `${say0} の ${u} に ${t.u} を入れた図`, ms: 900 })),
  ];
  const T = new TileFig(['x', 'y'], p.S.look, views);
  const mark = p.how !== 'tab';
  /** 表の1列。数を入れる文字が y のときも、表は x が上、y が下 */
  const col = (t: Try, done: boolean): Col => {
    const v = nMx(Q(t.u)),
      o = nMx(t.w);
    return plan.n ? { x: done ? o : '', y: v, ...(done && mark ? { ok: t.ok } : {}) } : { x: v, ...(done ? { y: o, ...(mark ? { ok: t.ok } : {}) } : {}) };
  };
  const low =
    (k: number, end: boolean) =>
    (y: number): ReturnType<typeof solTable> => {
      const cols = plan.tries.map((t, i) => ({ ...col(t, i < k), ...(end && (t.ok || p.how === 'tab') ? { fill: 'c' as const } : {}) }));
      /* ふえていく分のますは、調べるまで空けておく */
      const shown = p.how === 'tab' ? cols : cols.map((c, i) => (i <= k - 1 || (k === 0 && i === 0) ? c : { x: '', y: null }));
      return solTable(
        shown.map((c) => ({ ...c, y: c.y === null ? '' : c.y })),
        { y, mark, n: plan.tries.length, ...(k && !end ? { cur: k - 1 } : {}) },
      );
    };
  const blank = (y: number): ReturnType<typeof solTable> => low(0, false)(y);
  const head = { fig: T.first(views[0]) };
  const start = pile(head, blank, `${views[0].alt}。下に、x と y の値を書く表`).fig!;
  const list = (k: number): string => plan.tries.slice(0, k).map((t) => (plan.n ? `x=${nTxt(t.w)}、y=${t.u}` : `x=${t.u}、y=${nTxt(t.w)}`) + (mark ? (t.ok ? '（○）' : '（×）') : '')).join('、');
  const at = (i: number): ReturnType<typeof pile> => pile(T.next(views[i + 1]), low(i + 1, false), `${views[i + 1].alt}。表は ${list(i + 1)}`);
  const end = pile({ fig: new TileFig(['x', 'y'], p.S.look, views).first(views[0]) }, low(plan.tries.length, true), `${say0} の解の表。${list(plan.tries.length)}`).fig!;
  return { start, at, end };
}

/** 組をならべた行（多いときは、4組ずつ） */
const pairLines = (ps: readonly string[]): Line[] => Array.from({ length: Math.ceil(ps.length / 4) }, (_, i) => ctr(ps.slice(i * 4, i * 4 + 4).join('"、"')));

export const one: Sub<OneP> = {
  kind: {
    k: 'one',
    name: '式1つの解',
    group: '解をさがす・確かめる',
    sub: '自然数の解をぜんぶ・解の表',
    form: '{0} の\n{a}',
    f: [eqField('式')],
    o: [
      {
        name: '求めるもの',
        items: [
          { v: 'nat', t: '自然数の解をぜんぶ' },
          { v: 'zero', t: '0以上の整数の解をぜんぶ' },
          { v: 'tab', t: 'x が 0〜5 のときの表' },
        ],
      },
    ],
    ex: [vals('one', ['2x+y=7'], ['nat']), vals('one', ['3x+2y=16'], ['nat']), vals('one', ['x+3y=9'], ['zero']), vals('one', ['2x-y=1'], ['nat']), vals('one', ['2x+y=8'], ['tab'])],
    note: '自然数は、1、2、3、… のこと。$0$ や負の数、分数は入らない。',
    preview: (v) => tilePreviewOne(new Simul(eqOf(v.f[0], '式'), 'x-y=0', { tags: ['式', ''] })),
  },
  read: (v) => {
    const how = rOpt(v, 0, ['nat', 'zero', 'tab'] as const);
    const S = new Simul(eqOf(v.f[0], '式'), 'x-y=0', { tags: ['この式', ''] });
    const raw = S.std[0];
    raw.forEach((q) => small(q, '式'));
    if (raw[0].n === 0 || raw[1].n === 0) throw new UserError('x と y の両方が入った式にしてください（二元一次方程式は、文字が2つある式です）');
    const s = tidy([...raw]);
    planOne(s, how);
    return { e: S.eqs[0], s, how, S };
  },
  text: (p) => (p.how === 'tab' ? titleOf('解の表：', [srcOf(p.e)]) : titleOf(`${NAME[p.how]}の解：`, [srcOf(p.e)])),
  ask: (p) => ({
    text: p.how === 'tab' ? '$x$ の値が $0$、$1$、$2$、$3$、$4$、$5$ のとき、次の二元一次方程式を成り立たせる $y$ の値を求めて、解の表をつくろう。' : `次の二元一次方程式の解のうち、$x$ も $y$ も**${NAME[p.how]}**であるものを、すべて求めよう。`,
    lines: [ctr(srcOf(p.e))],
  }),
  start: (p) => (p.how === 'tab' ? '式を成り立たせる x と y の組を、表にする' : `${NAME[p.how]}の解を、ぜんぶ見つける`),
  solve: (p) => {
    const b = steps(),
      { s, how } = p;
    const plan = planOne(s, how),
      F = oneFigs(p, plan);
    const L = stdL(s),
      R = term1(s[2]);
    const u = plan.n ? 'y' : 'x',
      w = plan.n ? 'x' : 'y',
      ku = s[plan.n],
      kw = s[plan.n ? 0 : 1];
    const std = `${plainMx(L)}=${nMx(s[2])}`,
      typed = srcOf(p.e);
    const nat = NAME[how],
      lo = how === 'nat' ? 1 : 0;
    b.start(ctr(typed), {
      label: '問題',
      goal: how === 'tab' ? '式を成り立たせる x と y の組を、表にする' : `${nat}の解を、ぜんぶ見つける`,
      desc: `文字が2つある**二元一次方程式**。成り立たせる $x$ と $y$ の**組**が、解`,
      fig: F.start,
      why: why('「解」が、2つの数の組になるの？', '文字が2つあるので、$x$ と $y$ の**両方の値**がそろって、はじめて式が成り立つかどうかが決まる。', [
        { lines: ctr(std), note: whyPairNote(s) },
        { text: `1年生の方程式の解は「$x=2$」のように1つの数だった。二元一次方程式の解は、$x=$○、$y=$△ の**組**で答える。` },
      ]),
    });
    if (typed !== std)
      b.add(ctr(std), {
        label: '式を整える',
        goal: '数を入れやすい形にする',
        desc: `$x$ と $y$ の項を左辺に集めて、係数を整数にした`,
        why: why('形を変えても、解は同じなの？', '移項しても、両辺に同じ数をかけても、式を成り立たせる組は変わらない。', [{ lines: [ctr(typed), ctr(std)], note: 'どちらの式も、同じ組で成り立つ。数を入れて計算しやすいほうを使おう' }]),
      });

    /* どちらの文字に、何を入れるか */
    const range = how === 'tab' ? '$0$ から $5$ まで' : how === 'nat' ? '$1$、$2$、$3$、… と' : '$0$、$1$、$2$、… と';
    const big = plan.n === 1 && how !== 'tab' && num(kw) > 0 && num(ku) > num(kw);
    b.add(ctr(std), {
      label: '調べ方を決める',
      goal: how === 'tab' ? 'x の値を1つずつ入れて、y を求める' : 'もれなく調べる方法を決める',
      desc: `${big ? `係数の大きい $${u}$ のほうが、入れられる数が少ない。` : ''}$${u}$ に ${range}順に入れて、$${w}$ を計算する`,
      quiz:
        how === 'tab'
          ? choose('$x$ と $y$ の組は、どうやって見つける？', '$x$ に数を入れて、$y$ の値を計算する', [
              ['$x$ と $y$ に、同じ数を入れる', '$x$ と $y$ は、ちがう文字。同じ数とは限らないよ'],
              ['$y$ を消して、$x$ だけの式にする', '式は1つだけ。$x$ に数を入れて、$y$ を求めよう'],
            ])
          : choose(`${nat}の解をさがす。$${u}$ には、どの数を入れていく？`, how === 'nat' ? '$1$、$2$、$3$、… と順に' : '$0$、$1$、$2$、… と順に', [
              how === 'nat' ? ['$0$、$1$、$2$、… と順に', '$0$ は、自然数に入るかな'] : ['$1$、$2$、$3$、… と順に', '「0以上」は、$0$ もふくむよ'],
              ['$-1$ や $[1/2]$ など、どんな数も', `いまさがしているのは、${nat}の解だよ`],
              ['好きな数を1つだけ', '解は、1組とは限らないよ。順に調べよう'],
            ]),
      why:
        how === 'tab'
          ? why('y に数を入れてはいけないの？', 'どちらに入れてもよい。この問題は $x$ の値**が決まっている**ので、$x$ に入れる。', [
              { lines: eq(plugMx(L, { x: Q1 }), nMx(s[2])), note: '$x=1$ を入れると、残る文字は $y$ だけ' },
              { lines: eq(plugMx(L, { y: Q1 }), nMx(s[2])), note: '$y=1$ を入れると、残る文字は $x$ だけ' },
              { text: 'どちらから決めても、式を成り立たせる組が見つかるよ。' },
            ])
          : why(`なぜ、${range.replace(/\$/g, '').replace(/、… と/, '…')}順に入れるの？`, `$x$ も $y$ も${nat}だから、入れてよいのは ${how === 'nat' ? '$1$、$2$、$3$、…' : '$0$、$1$、$2$、$3$、…'} だけ。順に入れれば、**もれなく**調べられる。`, [
              ...(big ? [{ text: `$${u}$ は、1つふえると $${plainMx([term1(ku, { [u]: 1 })])}$ が $${nMx(ku)}$ もふえる。だから、早く終わりが来るよ。` }] : []),
              { text: how === 'nat' ? '$0$ は自然数ではない。負の数や分数も、自然数ではないよ。' : '0以上の整数には、$0$ も入る。負の数や分数は入らないよ。' },
            ]),
    });

    /* 順に入れる */
    const good = plan.tries.filter((t) => t.ok || how === 'tab');
    const sample = plan.tries.find((t) => t.ok) ?? plan.tries[Math.min(1, plan.tries.length - 1)];
    const lastT = plan.tries[plan.tries.length - 1];
    const stops = how !== 'tab' && plan.kind !== 'many' && num(kw) > 0 && num(ku) > 0;
    const wAt = (t: Try, sg: 1 | -1): Rat => ({ n: s[2].n + sg * ku.n * t.u, d: 1 });
    /* 数を入れてから答えが出るまでの行。同じ行が続くときは、1つにする */
    const solved = (t: Try): Line[] => {
      const rest = term1(kw, { [w]: 1 }),
        c = t.u ? [term1(Q(ku.n * t.u))] : [];
      const all: [string, string][] = [
        [plugMx(L, { [u]: Q(t.u) }), nMx(R.c)],
        [plainMx(plan.n ? [rest, ...c] : [...c, rest]), nMx(R.c)],
        [plainMx([rest]), nMx(wAt(t, -1))],
        [w, nMx(t.w)],
      ];
      return all.filter(([l, r], i) => i === 0 || l !== all[i - 1][0] || r !== all[i - 1][1]).map(([l, r]) => eq(l, r));
    };
    b.group({
      label: '順に入れて調べる',
      goal: how === 'tab' ? '表を、左からうめていく' : `$${u}$ に順に入れて、${nat}の組をさがす`.replace(/\$/g, ''),
      desc: how === 'tab' ? 'どの組も、式を成り立たせる' : `${nat}の組になったのは、${good.length ? `$${u}$ が ${good.map((t) => `$${t.u}$`).join('、')} のとき` : '1つもなかった'}`,
      quiz: [
        ...choose(`$${u}=${sample.u}$ を入れると、$${w}$ は？`, `$${w}=${nMx(sample.w)}$`, [
          wrongW(wAt(sample, 1), kw, sample.w) && [`$${w}=${nMx(wrongW(wAt(sample, 1), kw, sample.w)!)}$`, `$${plugMx([term1(ku, { [u]: 1 })], { [u]: Q(sample.u) })}$ を右辺へ移すと、符号が変わるよ`],
          kw.n !== 1 && wAt(sample, -1).n !== sample.w.n && [`$${w}=${nMx(wAt(sample, -1))}$`, `$${w}$ の係数で、わり忘れていないかな`],
          [`$${w}=${nMx({ n: s[2].n, d: 1 })}$`, `$${u}$ に $${sample.u}$ を入れて、計算しよう`],
        ]),
        ...(stops
          ? choose(`$${u}=${lastT.u}$ で、$${w}=${nMx(lastT.w)}$ になった。次は？`, 'ここで調べるのを終わる', [
              [`$${u}=${lastT.u + 1}$ も調べる`, `$${u}$ をふやすと、$${w}$ はもっと小さくなるよ`],
              [`$${w}=${nMx(lastT.w)}$ も、解に入れる`, `$${nMx(lastT.w)}$ は、${nat}かな`],
            ])
          : []),
      ],
    });
    plan.tries.forEach((t, i) => {
      const known = { [u]: Q(t.u) };
      const end = stops && i === plan.tries.length - 1;
      const rest = `${plainMx([term1(kw, { [w]: 1 })])}=${nMx(wAt(t, -1))}`;
      const calc = qeq(kw, Q1) ? '' : `$${rest}$ だから、`;
      const d =
        how === 'tab'
          ? `${calc}$${w}=${nMx(t.w)}$。組 $${ptMx(Q(t.u), t.w)}$ は、解の1つ`
          : t.ok
            ? `${calc}$${w}=${nMx(t.w)}$。$${u}$ も $${w}$ も${nat}だから、**解の1つ**`
            : end
              ? `$${w}=${nMx(t.w)}$ で、$${lo}$ より小さくなった。ここからは、もっと小さくなるので**終わり**`
              : !isInt(t.w)
                ? `${calc}$${w}=${nMx(t.w)}$。${nat}ではないので、解に入れない`
                : `$${w}=${nMx(t.w)}$。${nat}ではないので、解に入れない`;
      b.step([eq(plugMx(L, known, p.S.look, (_, x) => `&c@U{${nMx(x)}}`), `&c@R{${nMx(R.c)}}`), eq(`&${plan.n ? 'x' : 'y'}@W{${w}}`, `&c@V{${nMx(t.w)}}`)], {
        label: `${u} が ${t.u} のとき`,
        desc: d,
        ...F.at(i),
        merge: {},
        ...(i === 0
          ? {
              why: why(`${u} に数を入れると、なぜ ${w} が決まるの？`, `$${u}$ を数に変えると、文字は $${w}$ **だけ**。これなら、1年生のときと同じように解ける。`, [
                { lines: solved(t), note: `これを解くと、$${w}$ の値が1つに決まる` },
              ]),
            }
          : end
            ? { why: whyStop(plan, s, nat) }
            : !t.ok && how !== 'tab' && !plan.tries.slice(1, i).some((x) => !x.ok)
              ? { why: why('なぜ、この組は解に入れないの？', `式は成り立っている。でも、いまさがしているのは **${nat}** の組だから。`, [{ lines: ctr(`${plugMx(L, { [u]: Q(t.u), [w]: t.w })}=${nMx(R.c)}`), note: `式は成り立つ。でも、$${nMx(t.w)}$ は${nat}ではない` }]) }
              : {}),
      });
    });

    /* 答える */
    const ps = good.map((t) => (plan.n ? ptMx(t.w, Q(t.u)) : ptMx(Q(t.u), t.w)));
    const asRat = good.map((t): readonly [Rat, Rat] => (plan.n ? [t.w, Q(t.u)] : [Q(t.u), t.w]));
    if (how === 'tab') {
      b.add(pairLines(ps), {
        label: '解を組で書く',
        goal: '表の組を、解として答える',
        desc: '表の組は、どれも解。$x$ に入れる数を変えれば、**解はいくらでも見つかる**',
        fig: dotsFig(s, asRat, { line: true, alt: `${pt(std)} の解を点でとると、直線の上にならぶグラフ` }),
        quiz: choose('この方程式の解は、いくつある？', 'いくらでもある', [
          ['1組だけ', '表には、成り立つ組がいくつもあるよ'],
          [`表にある${ps.length}組だけ`, '$x$ には、$6$ や $0.5$ も入れられるよ'],
        ]),
        why: why('解は、本当にいくらでもあるの？', '$x$ がどんな数でも、それに合う $y$ が1つ決まる。だから、組は**いくらでも**つくれる。', [
          { play: [dotsFig(s, asRat, { alt: '表の組を、点でとったグラフ', h: 210 }), dotsFig(s, asRat, { line: true, alt: '点が、1つの直線の上にならぶグラフ', h: 210 })], note: '表の組を点でとると、まっすぐにならぶ。この直線の上の点は、どれも解' },
        ]),
      });
      return b.done({ answer: `${ps.map((q) => `$${q}$`).join('、')} など`, check: `たとえば $${ps[1]}$ を入れると、$${plugMx(L, { x: asRat[1][0], y: asRat[1][1] })}=${nMx(s[2])}$。たしかに合う。`, doneGoal: '解の組が、表にならんだ' });
    }
    if (!good.length) {
      b.add(say(`${nat}の解は**ない**`), {
        label: '答える',
        goal: '調べた結果をまとめる',
        desc: `どの数を入れても、$x$ と $y$ が両方とも${nat}になる組は、見つからなかった`,
        fig: F.end,
        why: whyNone(s, nat, how === 'nat'),
      });
      return b.done({ answer: `${nat}の解はない`, check: whyNoneText(s, how === 'nat'), doneGoal: '調べた結果が分かった' });
    }
    const many = plan.kind === 'many';
    const swap = asRat.map(([x, y]) => ptMx(y, x));
    b.add([...pairLines(ps), ...(many ? [ctr('"…と、いつまでも続く"')] : [])], {
      label: '答えを組で書く',
      goal: '見つけた組を、もれなく書く',
      desc: many ? `$${u}$ をふやすと、$${w}$ もふえていく。**${nat}の解は、いくらでもある**` : `${nat}の解は、**${ps.length}組**。$(x, y)$ の順に書く`,
      fig: F.end,
      quiz: many
        ? choose(`${nat}の解は、いくつある？`, 'いくらでもある', [
            [`${good.length}組だけ`, `$${u}$ を、もっとふやしてみよう。まだ見つかるよ`],
            ['1組だけ', '表に○が、いくつもあるよ'],
          ])
        : choose(`${nat}の解は、どれ？`, ps.map((q) => `$${q}$`).join('、'), [
            ps.length > 1 && [`$${ps[0]}$ だけ`, '○がついた組は、ほかにもあるよ。解は1組とは限らない'],
            swap[0] !== ps[0] && [swap.map((q) => `$${q}$`).join('、'), '$(x, y)$ の順に書こう。$x$ と $y$ が逆になっていないかな'],
            [asRat.map(([x]) => `$x=${nMx(x)}$`).join('、'), '$x$ の値だけでは、解にならないよ。$y$ と組にしよう'],
            [[...ps, ...plan.tries.filter((t) => !t.ok).slice(0, 1).map((t) => (plan.n ? ptMx(t.w, Q(t.u)) : ptMx(Q(t.u), t.w)))].map((q) => `$${q}$`).join('、'), `×がついた組が、まざっているよ。${nat}かどうかを見よう`],
          ]),
      why: many
        ? why('なぜ、いくらでもあるの？', `$${plainMx(L)}$ は、ひき算の形。$${u}$ をふやしても、$${w}$ もふやせば、$${nMx(s[2])}$ のままにできる。`, [
            { lines: pairLines(ps), note: `$x$ も $y$ も、同じ調子でふえていく。終わりは来ない` },
          ])
        : why('二元一次方程式の解は、1組ではないの？', '1つの式だけでは、答えは1組に決まらない。合う組は**ぜんぶ**解。', [
            { play: [dotsFig(s, asRat, { alt: '解の組を、点でとったグラフ', h: 210, names: ps.length <= 4 }), dotsFig(s, asRat, { line: true, alt: '点が、1つの直線の上にならぶグラフ', h: 210, names: ps.length <= 4 })], note: `$x$ や $y$ が${nat}でなくてよければ、直線の上の点はぜんぶ解。${nat}の組は、その中の ${ps.length} 組` },
          ]),
    });
    const [cx, cy] = asRat[0];
    return b.done({
      answer: `${ps.map((q) => `$${q}$`).join('、')}${many ? ' など、いくらでもある' : ''}`,
      check: `たとえば $x=${nMx(cx)}$、$y=${nMx(cy)}$ を入れると、$${plugMx(L, { x: cx, y: cy })}=${nMx(s[2])}$。たしかに合う。${many ? '' : 'ほかの組も、同じように確かめよう。'}`,
      doneGoal: `${nat}の解が、ぜんぶ見つかった`,
    });
  },
};
/** 符号をまちがえたときの値 */
function wrongW(top: Rat, k: Rat, ok: Rat): Rat | null {
  const v = Q(top.n, k.n);
  return v.n === ok.n && v.d === ok.d ? null : v;
}
function whyPairNote(s: Tri): string {
  for (let x = 1; x <= 12; x++) {
    const y = yOf(s, Q(x));
    if (y.d === 1 && y.n >= 0) return `$x=${x}$、$y=${nMx(y)}$ なら成り立つ。$x=${x}$、$y=${nMx({ n: y.n + 1, d: 1 })}$ では成り立たない`;
  }
  const y = yOf(s, Q(1));
  return `$x=1$、$y=${nMx(y)}$ なら成り立つ。$x$ だけ決めても、$y$ がちがえば成り立たない`;
}
function whyStop(plan: Plan, s: Tri, nat: string): ReturnType<typeof why> {
  const [u, w] = plan.n ? ['y', 'x'] : ['x', 'y'];
  const ku = s[plan.n],
    kw = s[plan.n ? 0 : 1];
  const d = Q(ku.n, kw.n);
  const T = plan.tries.slice(-3);
  return why('なぜ、ここで終わっていいの？', `$${u}$ が 1 ふえるたびに、$${w}$ は $${nMx(d)}$ ずつ**へっていく**。だから、ここからは小さくなるだけ。`, [
    { lines: T.map((t) => ctr(`${u}=${t.u}"　→　"${w}=${nMx(t.w)}`)), note: `ここからの $${w}$ は、もう${nat}にならない。ぜんぶ調べ終わった` },
  ]);
}
const whyNoneText = (s: Tri, nat: boolean): string => {
  const [a, b, c] = s.map((q) => q.n);
  const g = gcdN(a, Math.abs(b));
  if (g > 1 && c % g) return `$${plainMx(stdL(s))}$ は、いつも $${g}$ の倍数になる。$${c < 0 ? `-${-c}` : c}$ は $${g}$ の倍数ではないので、成り立つ整数の組はない。`;
  if (b > 0 && c < (nat ? a + b : 0)) return `いちばん小さい $${nat ? `x=1$、$y=1` : `x=0$、$y=0`}$ を入れても、左辺は $${nat ? a + b : 0}$。もう $${c < 0 ? `-${-c}` : c}$ より大きい。`;
  return '表のどの列も、$x$ と $y$ の一方が、条件に合わない数になっている。';
};
function whyNone(s: Tri, nat: string, isNat: boolean): ReturnType<typeof why> {
  return why(`なぜ、${nat}の解がないの？`, '解がいつもあるとは限らない。**調べて見つからない**ことも、りっぱな答え。', [{ lines: ctr(`${plainMx(stdL(s))}=${nMx(s[2])}`) }, { text: whyNoneText(s, isNat) }]);
}
/** 打っている途中の図（①だけの1行） */
function tilePreviewOne(S: Simul): Scene {
  const e = S.eqs[0];
  const v: TileView = { rows: [{ id: 'r0', L: e.L, R: e.R }], alt: `タイルの図。${pt(srcOf(e))}` };
  return new TileFig(S.vars, S.look, [v]).first(v);
}

/* ==== tbl：2つの表から、共通の組をさがす ==== */

interface TblP {
  S: Simul;
  xs: number[];
}
const sameCol = (S: Simul, x: number): boolean => qeq(yOf([...S.std[0]], Q(x)), yOf([...S.std[1]], Q(x)));

export const tbl: Sub<TblP> = {
  kind: {
    k: 'tbl',
    name: '2つの表で解く',
    group: '解をさがす・確かめる',
    sub: '①の解と②の解から共通の組',
    form: '① {0}\n② {1}\nの解を、表をつくって見つける',
    f: [eqField('①の式'), eqField('②の式')],
    ex: [vals('tbl', ['x+y=7', '2x-y=2']), vals('tbl', ['2x+y=10', 'x-y=2']), vals('tbl', ['x+y=5', 'x+2y=8']), vals('tbl', ['y=2x+1', 'y=2x-2'])],
    note: '$x$ に $0$、$1$、$2$、… を入れて、2つの表をつくる。$y$ の係数が 1 の式だと、計算しやすい。',
    preview: (v) => tilePreview(readPair(v)),
  },
  read: (v) => {
    const S = readPair(v);
    if (S.std.some((s) => s[1].n === 0)) throw new UserError('表をつくるので、どちらの式にも y が入っている形にしてください');
    if (S.std.some((s) => s[0].n === 0)) throw new UserError('表をつくるので、どちらの式にも x が入っている形にしてください');
    const x0 = S.root ? S.root.x : null;
    let from = 0;
    if (x0 && isInt(x0)) {
      if (Math.abs(x0.n) > 60) throw new UserError('解の数が大きくて、表に入りません。もう少し小さい数にしてください');
      if (x0.n < 0 || x0.n > 6) from = x0.n - 3;
    }
    return { S, xs: Array.from({ length: 7 }, (_, i) => from + i) };
  },
  text: ({ S }) => titleOf('2つの表で解く：', S.eqs.map(srcOf)),
  ask: ({ S }) => ({ text: '①の解と②の解を、それぞれ**表**にして、連立方程式の解を見つけよう。', lines: [braceLine(S.eqs)] }),
  start: () => '①と②に共通の組を、表で見つける',
  solve: ({ S, xs }) => {
    const b = steps();
    const s: [Tri, Tri] = [[...S.std[0]], [...S.std[1]]];
    const ys = s.map((q) => xs.map((x) => yOf(q, Q(x))));
    const col = (i: 0 | 1, k: number): Col[] => xs.map((x, j) => ({ x: nMx(Q(x)), ...(j < k ? { y: nMx(ys[i][j]) } : {}) }));
    const name = (i: 0 | 1): string => `"${S.tags[i]}　"${srcOf(S.eqs[i])}`;
    const hit = xs.findIndex((x) => sameCol(S, x)),
      /* ①と②で y がちがう、はじめの列 */
      differ = xs.findIndex((x, j) => j > 0 && !sameCol(S, x));
    const alt = (i: 0 | 1, k: number): string => (k ? xs.slice(0, k).map((x, j) => `x=${nTxt(Q(x))} のとき y=${nTxt(ys[i][j])}`).join('、') : 'まだ空');
    const fig = (k0: number, k1: number, o: { cur?: 0 | 1; pick?: number } = {}): Scene => {
      const paint = (cs: Col[]): Col[] => (o.pick === undefined ? cs : cs.map((c, j) => (j === o.pick ? { ...c, fill: 'c' } : c)));
      return twoTables({ name: name(0), cols: paint(col(0, k0)) }, { name: name(1), cols: paint(col(1, k1)) }, { ...o, alt: `2つの表。①は ${alt(0, k0)}。②は ${alt(1, k1)}${o.pick !== undefined ? `。どちらの表にもあるのは x=${nTxt(Q(xs[o.pick]))}、y=${nTxt(ys[0][o.pick])}` : ''}` });
    };
    b.start(S.lines(), {
      label: '問題',
      goal: '①と②に共通の組を、表で見つける',
      desc: '式が1つだけなら、解はいくつもある。**どちらの表にもある組**が、連立方程式の解',
      fig: fig(0, 0),
      why: why('なぜ、表を2つつくるの？', '連立方程式の解は、①の解であり、②の解でもある組。だから、両方をならべて**同じ組**をさがす。', [{ lines: S.lines() }, { text: '①の表にある組は、どれも①を成り立たせる。②の表にある組は、どれも②を成り立たせる。両方にある組なら、どちらも成り立つよ。' }]),
    });
    for (const i of [0, 1] as const) {
      const x1 = xs[0],
        L = S.eqs[i];
      const y1 = ys[i][0],
        kn = { x: Q(x1) };
      b.group({
        label: `${S.tags[i]}の解の表をつくる`,
        goal: `${S.tags[i]}を成り立たせる組を、ならべる`,
        desc: `$x$ に $${nMx(Q(x1))}$ から順に入れて、$y$ を求めた`,
        quiz: choose(`${S.tags[i]}で、$x=${nMx(Q(xs[2]))}$ のとき $y$ は？`, `$y=${nMx(ys[i][2])}$`, [
          [`$y=${nMx(qmul(ys[i][2], Q(-1)))}$`, '符号を、もう一度見てみよう'],
          [`$y=${nMx(ys[i][1])}$`, `$x=${nMx(Q(xs[2]))}$ を入れて、計算しよう`],
          [`$y=${nMx(qadd(ys[i][2], Q(ys[i][2].n === ys[i][1].n - 1 ? 2 : 1)))}$`, `${S.tags[i]}に入れて、左辺と右辺が等しくなるか見よう`],
        ]),
      });
      b.step([eq(plugMx(L.L, kn, S.look, (_, x) => `&c{${nMx(x)}}`), plugMx(L.R, kn, S.look, (_, x) => `&c{${nMx(x)}}`), '=', { tag: L.tag }), eq('&y{y}', `&c{${nMx(y1)}}`)], {
        label: `x が ${nTxt(Q(x1))} のとき`,
        desc: `${L.tag}の $x$ に $${nMx(Q(x1))}$ を入れると、$y=${nMx(y1)}$`,
        fig: fig(i ? xs.length : 1, i ? 1 : 0, { cur: i }),
        fresh: true,
        ...(i === 0 ? { why: why('表は、どうやってつくるの？', '$x$ に数を入れると、文字が $y$ だけの方程式になる。それを解けば、$y$ が決まる。', [{ lines: [eq(plugMx(L.L, kn), plugMx(L.R, kn)), eq('y', nMx(y1))], note: `組 $${ptMx(Q(x1), y1)}$ は、${L.tag}の解の1つ` }]) } : {}),
      });
      b.step(S.lineOf(L), {
        label: '残りも、同じように',
        desc: `$x$ に $${nMx(Q(xs[1]))}$、$${nMx(Q(xs[2]))}$、… と入れて、${L.tag}の表が完成`,
        fig: fig(xs.length, i ? xs.length : 0, { cur: i }),
        ...(i === 1 && differ > 0 ? { why: why('②の表は、①とどこがちがうの？', '同じ $x$ でも、式がちがえば $y$ もちがう。**同じになる所**が、さがしている組。', [{ lines: ([0, 1] as const).map((j) => eq('y', nMx(ys[j][differ]), '=', { tag: S.tags[j] })), note: `$x=${nMx(Q(xs[differ]))}$ のとき。$y$ がちがうので、この組は解ではない` }]) } : {}),
      });
    }
    const all = fig(xs.length, xs.length);
    if (S.root && hit >= 0) {
      const x = Q(xs[hit]),
        y = ys[0][hit];
      const only = (i: 0 | 1): string => {
        const j = hit === 0 ? 1 : hit - 1;
        return ptMx(Q(xs[j]), ys[i][j]);
      };
      b.add(S.pair(), {
        label: '共通の組をさがす',
        goal: 'どちらの表にもある組を見つける',
        desc: `$x=${nMx(x)}$ のとき、①でも②でも $y=${nMx(y)}$。**どちらの表にもある**のは、この組だけ`,
        fig: fig(xs.length, xs.length, { pick: hit }),
        merge: {},
        quiz: choose('連立方程式の解は、どの組？', `$${ptMx(x, y)}$`, [
          [`$${only(0)}$`, '①の表にはあるね。②の表にもあるかな'],
          [`$${only(1)}$`, '②の表にはあるね。①の表にもあるかな'],
          !qeq(x, y) && [`$${ptMx(y, x)}$`, '$(x, y)$ の順に書くよ。逆になっていないかな'],
        ]),
        why: why('なぜ、共通の組だけが解なの？', '連立方程式の解は、**2つの式をどちらも**成り立たせる組。一方だけに合う組は、解ではない。', [
          { fig: S.graph({ h: 210 }), note: '表の組を点でとると、①も②も直線になる。どちらの直線の上にもある点は、交わった1点だけ' },
        ], '①の表にあるだけで、解だと決めないように。かならず②も見よう。'),
      });
      return b.done({ answer: S.answer(), check: S.check(), doneGoal: '共通の組が見つかった' });
    }
    if (S.root) {
      /* 解が整数でない・表の外：表では見つからないので、計算で求める */
      b.add(say('整数の $x$ の表には、共通の組が**ない**'), {
        label: '共通の組をさがす',
        goal: 'どちらの表にもある組を見つける',
        desc: '同じ $x$ で、$y$ も同じになる所が見つからない。解は、整数ではない組かもしれない',
        fig: all,
        why: why('表で見つからないときは、どうするの？', '表に書けるのは、とびとびの $x$ だけ。間の数が解のときは、**計算**で求めよう。', [{ fig: S.graph({ h: 210 }), note: '2つの直線は、交わっている。だから、解は1組ある' }]),
      });
      S.solve(b, { fold: '計算で解を求める' });
      return b.done({ answer: S.answer(), check: S.check(), doneGoal: '計算で、解の組が求められた' });
    }
    const none = S.kind === 'none',
      gap = qadd(ys[0][0], qmul(ys[1][0], Q(-1)));
    b.add(say(none ? '共通の組は**ない**' : 'どの組も、**どちらの表にもある**'), {
      label: none ? '共通の組がない' : '2つの表が同じ',
      goal: 'どちらの表にもある組を見つける',
      desc: none ? `どの $x$ でも、①と②の $y$ は $${nMx(gap.n < 0 ? { n: -gap.n, d: gap.d } : gap)}$ ちがう。どこまで調べても、同じにはならない` : 'どの $x$ でも、①と②の $y$ が同じ。表のどの組も、連立方程式の解になる',
      fig: all,
      quiz: choose('連立方程式の解は？', none ? '解はない' : '解は無数にある', none ? [['表のどの組も解', '①と②で、$y$ の値をたてに見くらべよう'], ['解は $x=0$、$y=0$', '$(0, 0)$ は、どちらの表にもあるかな']] : [['解はない', '①と②で、$y$ の値をたてに見くらべよう'], ['1組だけ', 'どちらの表にもある組は、1つだけかな']]),
      why: why(none ? '解がないことも、あるの？' : '解が無数にあることも、あるの？', none ? '2つの式を**どちらも**成り立たせる組がなければ、「解はない」が答え。' : '①と②は、形を整えると**同じ式**。だから、①の解は、ぜんぶ②の解になる。', [{ fig: S.graph({ h: 210 }), note: none ? '2つの直線は平行。どこまでのばしても、交わらない' : '2つの直線は、ぴったり重なっている' }]),
    });
    return b.done({ answer: S.answer(), check: S.check(), doneGoal: none ? '共通の組が無いことが分かった' : '2つの式が、同じ式だと分かった' });
  },
};

/* ==== chk：組が解かどうか ==== */

interface ChkP {
  S: Simul;
  x: Rat;
  y: Rat;
}
interface Res {
  Lp: string;
  Rp: string;
  L: Rat;
  R: Rat;
  ok: boolean;
}
const valOf = (its: readonly Item[], k: Record<string, Rat>): Rat => expandAll(its).reduce((s, t) => qadd(s, monoKey(t.m) ? qmul(t.c, k[Object.keys(t.m).find((v) => t.m[v])!]) : t.c), Q(0));
function test(e: SimEq, k: Record<string, Rat>): Res {
  const L = valOf(e.L, k),
    R = valOf(e.R, k);
  return { Lp: plugMx(e.L, k), Rp: plugMx(e.R, k), L, R, ok: qeq(L, R) };
}
/** 左辺と右辺を、上下にならべる。計算した値は、見くらべやすいように同じ列にそろえて、同じ数なら緑、ちがえば赤で書く。
 *  l・r は [入れた式, 計算した値（まだなら省く）]。式がもう数だけのときは、値の列だけに書く */
type Side = readonly [string, Rat?];
function twoSides(l: Side, r: Side | null, o: { tag?: string } = {}): Line {
  const pen = l[1] && r?.[1] ? (qeq(l[1], r[1]) ? 'c' : 'e') : '';
  /* ますの中の札は、そのままだと「+5」と出るので、先頭のしるしを前に置く */
  const cell = (s: string): M => row([sym('', 'u'), mx(s)]);
  const line = (name: string, [s, v]: Side): (M | string | null)[] => {
    if (!v) return [name, '=', cell(s)];
    const w = cell(pen ? `#${pen}{${nMx(v)}}` : nMx(v));
    return s === nMx(v) ? [name, null, null, '=', w] : [name, '=', cell(s), '=', w];
  };
  return ctr(grid([line('"左辺"', l), ...(r ? [line('"右辺"', r)] : [])], { align: 'rclcl' }), o);
}
/** 代入のまちがい：x と y を逆に入れた形、3x に 4 を入れて 34 とした形 */
function plugWrongs(e: SimEq, k: Record<string, Rat>, ok: string): ([string, string] | false)[] {
  const sw = plugMx(e.L, { x: k.y, y: k.x });
  const t0 = e.L.find((t): t is Term => t.k === 't' && monoKey(t.m) !== '' && Math.abs(t.c.n) > 1 && t.c.d === 1);
  const v0 = t0 ? Object.keys(t0.m)[0] : '';
  const glue = t0 && k[v0].d === 1 && k[v0].n >= 0 ? ok.replace(`${Math.abs(t0.c.n)}×${k[v0].n}`, `${Math.abs(t0.c.n)}${k[v0].n}`) : ok;
  return [
    /* x+y のような式では、x と y を逆に入れても値が同じ。まちがいとは言えないので、出さない */
    sw !== ok && !sameValue(`$${sw}$`, `$${ok}$`) && [`$${sw}$`, '$x$ に入れる数と、$y$ に入れる数が、逆になっていないかな'],
    (k.x.n < 0 || k.y.n < 0) && [`$${plugMx(e.L, { x: qabs(k.x), y: qabs(k.y) })}$`, '負の数の − を、わすれていないかな'],
    glue !== ok && [`$${glue}$`, `$${plainMx([t0!])}$ は「$${nMx(t0!.c)}$ かける $${v0}$」。数をならべるだけでは、ちがうよ`],
    [`$${plainMx(e.L)}$`, '文字を、数に置きかえよう'],
  ];
}

export const chk: Sub<ChkP> = {
  kind: {
    k: 'chk',
    name: '解かどうか',
    group: '解をさがす・確かめる',
    sub: '組を代入して確かめる',
    form: '① {0}\n② {1}\nx＝{2}、y＝{3} は解か',
    f: [eqField('①の式'), eqField('②の式'), numField('x の値'), numField('y の値')],
    ex: [vals('chk', ['3x+2y=16', 'x+2y=8', 4, 2]), vals('chk', ['2x+y=7', 'x-3y=6', 2, 3]), vals('chk', ['5x-2y=4', '3x+y=9', 2, 3]), vals('chk', ['y=2x+5', '3x-y=-7', -2, 1])],
    note: '解でないときは、計算して、正しい解も出すよ。',
    preview: (v) => tilePreview(readPair(v)),
  },
  read: (v) => {
    const S = readPair(v),
      x = rNum(v.f[2], 'x の値'),
      y = rNum(v.f[3], 'y の値');
    small(x, 'x の値');
    small(y, 'y の値');
    return { S, x, y };
  },
  text: ({ S, x, y }) => titleOf(`x＝${nTxt(x)}、y＝${nTxt(y)} は解？ `, S.eqs.map(srcOf)),
  ask: ({ S, x, y }) => ({ text: `$x=${nMx(x)}$、$y=${nMx(y)}$ は、次の連立方程式の解といえるか、確かめよう。`, lines: [braceLine(S.eqs)] }),
  start: () => '①にも②にも合う組かどうかを確かめる',
  solve: ({ S, x, y }) => {
    const b = steps(),
      k = { x, y };
    const T0 = S.eqs.map((e) => test(e, k)) as [Res, Res];
    const both = T0[0].ok && T0[1].ok;
    const last: 0 | 1 = T0[0].ok ? 1 : 0;
    /* 図：文字のタイルに数を入れ、左の合計と右をくらべる */
    const base = (i: 0 | 1, o: Partial<TileRow> = {}): TileRow => ({ id: `r${i}`, tag: S.tags[i], L: S.eqs[i].L, R: S.eqs[i].R, line: i, ...o });
    const say0 = S.eqs.map((e) => `${e.tag}は ${pt(srcOf(e))}`).join('、');
    const w = (i: 0 | 1): TileRow => ({ id: 'w', L: [term1(T0[i].L, {}, false, `wl${i}`)], R: [term1(T0[i].R, {}, false, `wr${i}`)], line: 2, eq: T0[i].ok ? '=' : '≠' });
    const done = (i: 0 | 1): Partial<TileRow> => ({ known: k, ok: T0[i].ok });
    const V: TileView[] = [
      { rows: [base(0), base(1)], alt: `タイルの図。${say0}` },
      { rows: [base(0, { known: k }), base(1, { o: 0.36 })], alt: '①のタイルに、x と y の値を入れた図' },
      { rows: [base(0, done(0)), base(1, { o: 0.36 }), w(0)], alt: `①の左辺の合計は ${nTxt(T0[0].L)}、右辺は ${nTxt(T0[0].R)}。${T0[0].ok ? '等しい' : '等しくない'}` },
      { rows: [base(0, { ...done(0), o: 0.36 }), base(1, { known: k })], alt: '②のタイルに、x と y の値を入れた図' },
      { rows: [base(0, { ...done(0), o: 0.36 }), base(1, done(1)), w(1)], alt: `②の左辺の合計は ${nTxt(T0[1].L)}、右辺は ${nTxt(T0[1].R)}。${T0[1].ok ? '等しい' : '等しくない'}` },
      { rows: [base(0, done(0)), base(1, last ? done(1) : { o: 0.36 })], alt: both ? '①も②も、左と右が等しくなった図' : `${S.tags[last]}は、左と右が等しくない図` },
    ];
    const T = new TileFig(['x', 'y'], S.look, V);
    b.start(S.lines(), {
      label: '問題',
      goal: '①にも②にも合う組かどうかを確かめる',
      desc: `$x$ に $${nMx(x)}$、$y$ に $${nMx(y)}$ を入れて、**どちらの式も成り立てば**、解といえる`,
      fig: T.first(V[0]),
      why: why('「解である」って、どういうこと？', '2つの式に入れたとき、**どちらの式でも**、左辺と右辺が等しくなること。', [{ lines: S.lines() }, { text: '一方だけに合う組は、いくつもある。両方を確かめて、はじめて「解」といえるよ。' }]),
    });
    for (const i of last ? ([0, 1] as const) : ([0] as const)) {
      const e = S.eqs[i],
        r = T0[i],
        two = e.R.some((t) => t.k === 'g' || monoKey(t.m) !== '');
      /* 入れた数の札（id → とんでくる前の札） */
      const from: Record<string, string[]> = {};
      const put = (v: string, q: Rat): string => {
        const id = `p${i}${Object.keys(from).length}`;
        from[id] = [`k${v}`];
        return `&c@${id}{${nMx(q)}}`;
      };
      const L1 = plugMx(e.L, k, undefined, put),
        R1 = two ? plugMx(e.R, k, undefined, put) : '';
      b.group({
        label: `${e.tag}に入れて確かめる`,
        goal: `${e.tag}が成り立つかどうかを調べる`,
        desc: r.ok ? `${e.tag}は成り立つ` : `${e.tag}は成り立たない`,
        quiz: [
          ...(i === 1 ? choose('①は成り立った。もう、解といえる？', 'まだいえない。②も確かめる', [['いえる。①に合うから、解', '連立方程式の解は、どちらの式も成り立たせる組だよ'], ['②も、同じ組で合うはず', '①に合う組は、いくつもある。②にも合うとは限らないよ']]) : []),
          ...choose(`${e.tag}の左辺に $x=${nMx(x)}$、$y=${nMx(y)}$ を入れると？`, `$${r.Lp}$`, plugWrongs(e, k, r.Lp)),
        ],
      });
      const label = `${e.tag}に代入する`,
        desc = `${e.tag}の $x$ に $${nMx(x)}$、$y$ に $${nMx(y)}$ を入れる`;
      /* 途中：式の下に、入れる値がならぶ → 値の札が、x と y の場所へとんでいく */
      b.step([S.lineOf(e), ctr(`x=&c@kx{${nMx(x)}}"、"y=&c@ky{${nMx(y)}}`)], { label, desc, fresh: true, mid: true, ...T.next({ rows: i ? [base(0, { ...done(0), o: 0.36 }), base(1)] : [base(0), base(1, { o: 0.36 })], alt: `タイルの図。${e.tag}に値を入れるところ` }) });
      b.step(twoSides([L1], two ? [R1] : null), {
        label,
        desc,
        merge: from,
        ...T.next(V[i ? 3 : 1]),
        why: i
          ? why('①に合ったのに、②も調べるの？', `①に合う組は、いくつもある。その組が**②にも合う**かどうかは、入れてみないと分からない。`, [
              { lines: S.lineOf(S.eqs[0]), note: others(S, 0, x) || `$x=${nMx(x)}$、$y=${nMx(y)}$ のほかにも、合う組がいくつもある` },
              { text: 'その中で、②にも合う組だけが、解になるよ。' },
            ])
          : why('文字に数を入れるときは、どう書くの？', `$3x$ は $3×x$ のこと。文字の場所に数を入れたら、**× を書いて**計算する。`, [
              { lines: [eq('"左辺"', plainMx(e.L)), eq('"左辺"', r.Lp)], note: `$x$ の場所に $${nMx(x)}$、$y$ の場所に $${nMx(y)}$` },
            ], '負の数を入れるときは、（ ）をつけよう。'),
      });
      b.step(twoSides([r.Lp, r.L], [r.Rp, r.R]), {
        label: '左辺と右辺をくらべる',
        desc: r.ok ? `左辺は $${nMx(r.L)}$、右辺も $${nMx(r.R)}$。等しいから、${e.tag}は**成り立つ**` : `左辺は $${nMx(r.L)}$、右辺は $${nMx(r.R)}$。等しくないから、${e.tag}は**成り立たない**`,
        ...T.next(V[i ? 4 : 2]),
        merge: {},
        why: i
          ? why('左辺は、どの順に計算するの？', '**かけ算を先に**、たし算・ひき算はあとで計算する。', [{ lines: [eq('"左辺"', r.Lp), ...(byTimes(e, k) !== r.Lp && byTimes(e, k) !== nMx(r.L) ? [eq('"左辺"', byTimes(e, k))] : []), eq('"左辺"', nMx(r.L))], note: r.ok ? `右辺も $${nMx(r.R)}$。同じ数になった` : `右辺は $${nMx(r.R)}$。同じ数にならなかった` }])
          : why('「成り立つ」って、どうなること？', '数を入れて計算したとき、左辺と右辺が**同じ数**になること。', [{ lines: ctr(`${nMx(r.L)}${r.ok ? '=' : '≠'}${nMx(r.R)}`), note: r.ok ? '同じ数になったので、成り立つ' : 'ちがう数になったので、成り立たない' }]),
      });
    }
    const sol = `$x=${nMx(x)}$、$y=${nMx(y)}$`;
    b.add(say(both ? `${sol} は、この連立方程式の**解である**` : `${sol} は、この連立方程式の**解ではない**`), {
      label: '答える',
      goal: '調べた結果から、解かどうかを決める',
      desc: both ? '①も②も成り立ったから、解といえる' : last ? '①は成り立つけれど、②は成り立たない。だから、解ではない' : '①が成り立たない。1つでも成り立たなければ、解ではない。②は調べなくてよい',
      ...T.next(V[5]),
      quiz: choose('では、この組は解といえる？', both ? 'いえる。①にも②にも合った' : last ? 'いえない。②に合わなかった' : 'いえない。①に合わなかった', [
        both ? ['いえない。ほかの組も調べないと、分からない', '2つの式の、どちらにも合ったね'] : last ? ['いえる。①が成り立ったから', '解は、**どちらの式も**成り立たせる組だよ'] : ['まだ分からない。②も調べる', '1つでも成り立たなければ、もう解にはならないよ'],
        both ? ['いえない。$x$ と $y$ がちがう数だから', '$x$ と $y$ は、ちがう数でよいよ'] : ['いえる。答えは、いつも整数だから', '成り立つかどうかは、代入した結果で決めよう'],
      ]),
      why: why(both ? 'なぜ、2つとも確かめたの？' : last ? 'なぜ、一方だけでは解といえないの？' : 'なぜ、②を調べなくていいの？', last ? '1つの式に合う組は、いくつもある。**2つとも**合う組だけが、解になる。' : '解は、①も②も成り立たせる組。①で落ちた組は、②がどうなっても、解にはならない。', [
        last ? { fig: chkGraph(S, x, y, both), note: both ? '点は、2つの直線が交わる所にある' : '点は、①の直線の上にはある。でも、②の直線の上にはない' } : { fig: chkGraph(S, x, y, both), note: '点は、①の直線の上にない。だから、交わる点でもない' },
      ]),
    });
    const real = S.root ? `この連立方程式を解くと、${S.answer()} になる。` : S.kind === 'none' ? 'この連立方程式には、解がない。' : 'この連立方程式の解は、無数にある。';
    return b.done({ answer: both ? '解である' : '解ではない', check: both ? `解いて求めても、${S.root ? `${S.answer()} になる。` : '①と②は同じ式なので、①に合う組はどれも解になる。'}` : real, doneGoal: '解かどうかが分かった' });
  },
};
/** かけ算だけを先に計算した形（2−3×3 → 2−9） */
const byTimes = (e: SimEq, k: Record<string, Rat>): string => plainMx(expandAll(e.L).map((t) => term1(monoKey(t.m) ? qmul(t.c, k[Object.keys(t.m).find((v) => t.m[v])!]) : t.c, {}, !!t.dec)));
/** 式に合う、ほかの整数の組（2つまで） */
function others(S: Simul, i: 0 | 1, x: Rat): string {
  const s: Tri = [...S.std[i]];
  if (!s[0].n || !s[1].n || !isInt(x)) return '';
  const out: string[] = [];
  for (const d of [1, -1, 2, -2, 3, -3, 4, -4, 5, -5]) {
    const v = yOf(s, Q(x.n + d));
    if (out.length < 2 && isInt(v) && Math.abs(v.n) < 60) out.push(`$${ptMx(Q(x.n + d), v)}$`);
  }
  return out.length === 2 ? `${out.join(' や ')} も、${S.tags[i]}に合う` : '';
}
/** 2直線と、調べた点 */
function chkGraph(S: Simul, x: Rat, y: Rat, both: boolean): Scene {
  const g0 = S.graph({ h: 210 });
  if (both) return g0;
  const px = qnum(x),
    py = qnum(y);
  /* 調べた点が図の外にあるときは、2直線の図だけにする */
  const { x0, x1, y0, y1 } = g0.view;
  if (px <= x0 || px >= x1 || py <= y0 || py >= y1) return g0;
  const g = new Plane({ x: [x0, x1], y: [y0, y1], h: 210 });
  /* 点の名前と重なる目もりの数字や O は、省く */
  const s: Scene = { ...g0, els: [...g0.els.filter((e) => !e.id.startsWith('X')), ...g.pt('Z', [px, py], ptMx(x, y), { pen: 'b', r: 5.5, hot: true, dx: px > (x0 + x1) / 2 ? -9 : 9, dy: py > (y0 + y1) / 2 ? 14 : -13, anchor: px > (x0 + x1) / 2 ? 'r' : 'l' })], alt: `2つの直線と、調べた点（${nTxt(x)}, ${nTxt(y)}）のグラフ` };
  return declutter(s, (id) => /^ax[xy]-?[0-9.]+$/.test(id) || id === 'axO');
}

/* ==== sel：組をえらぶ ==== */

interface SelP {
  S: Simul;
  c: [Rat, Rat][];
}
const KANA = ['ア', 'イ', 'ウ'];
const pairField = (n: string): FieldDef => ({ name: `${n}の組`, keys: [',', 'frac'], ops: '-.', size: 'm' });

export const sel: Sub<SelP> = {
  kind: {
    k: 'sel',
    name: '解をえらぶ',
    group: '解をさがす・確かめる',
    sub: 'ア〜ウの組から、解を見つける',
    form: '① {0}\n② {1}\nの解は、どれ？ （x, y の順に入れる）\nア {2} イ {3} ウ {4}',
    f: [eqField('①の式'), eqField('②の式'), pairField('ア'), pairField('イ'), pairField('ウ')],
    ex: [vals('sel', ['x+2y=8', '3x-y=3', '4,2', '2,3', '1,0']), vals('sel', ['2x-y=5', 'x+y=4', '1,3', '4,3', '3,1']), vals('sel', ['3x+y=1', 'x-2y=12', '1,-2', '2,-5', '0,-6'])],
    note: '組は $4,2$ のように、$x$、$y$ の順に「,」でくぎって入れる。',
    preview: (v) => tilePreview(readPair(v)),
  },
  read: (v) => {
    const S = readPair(v);
    const c = [2, 3, 4].map((i, n): [Rat, Rat] => {
      const a = rList(v.f[i], `${KANA[n]}の組`, { minLen: 2, maxLen: 2 });
      a.forEach((q) => small(q, `${KANA[n]}の組`));
      return [a[0], a[1]];
    });
    if (c.some((p, i) => c.slice(0, i).some((q) => qeq(p[0], q[0]) && qeq(p[1], q[1])))) throw new UserError('同じ組が2つあります。ちがう組にしてください');
    return { S, c };
  },
  text: ({ S }) => titleOf('解をえらぶ：', S.eqs.map(srcOf)),
  ask: ({ S, c }) => ({ text: `次の連立方程式の解は、どれか。\n${c.map((p, i) => `**${KANA[i]}** $${ptMx(...p)}$`).join('　')}`, lines: [braceLine(S.eqs)] }),
  start: () => '①も②も成り立たせる組をえらぶ',
  solve: ({ S, c }) => {
    const b = steps();
    const R = c.map(([x, y]) => S.eqs.map((e) => test(e, { x, y })) as [Res, Res]);
    const alive = c.map((_, i) => i).filter((i) => R[i][0].ok);
    const ans = alive.filter((i) => R[i][1].ok);
    const altOf = (n0: number, n1: number): string => c.map((p, i) => `${KANA[i]} は（${nTxt(p[0])}, ${nTxt(p[1])}）${i < n0 ? `、①は${R[i][0].ok ? '○' : '×'}` : ''}${alive.indexOf(i) >= 0 && alive.indexOf(i) < n1 ? `、②は${R[i][1].ok ? '○' : '×'}` : ''}`).join('。');
    const fig = (n0: number, n1: number, end: boolean = false): Scene =>
      pickTable(
        c.map((p, i) => {
          const j = alive.indexOf(i),
            d1 = i < n0,
            d2 = j >= 0 && j < n1;
          const out = (d1 && !R[i][0].ok) || (d2 && !R[i][1].ok);
          return { name: KANA[i], pair: ptMx(...p), ok: [d1 ? R[i][0].ok : undefined, d2 ? R[i][1].ok : undefined], ...(out && !(n1 === 0 && i === n0 - 1) && !(n1 > 0 && !end && j === n1 - 1) ? { o: 0.35 } : {}), ...(end && ans.includes(i) ? { fill: 'c' as const } : {}) };
        }),
        { alt: `組と式の表。${altOf(n0, n1)}`, ...(end ? {} : n1 ? { cur: [alive[n1 - 1], 1] as const } : n0 ? { cur: [n0 - 1, 0] as const } : {}) },
      );
    b.start(S.lines(), {
      label: '問題',
      goal: '①も②も成り立たせる組をえらぶ',
      desc: '3つの組を、まず①に入れて調べる。**合わない組は、そこで外してよい**',
      fig: fig(0, 0),
      why: why('方程式を解かずに、えらべるの？', '解は、式に入れると**左辺と右辺が等しくなる**組。だから、入れて確かめれば、解かどうかが分かる。', [{ lines: S.lines() }, { text: '3つの組を2つの式に入れるので、計算は多くても6回。①に合わない組を先に外すと、もっと少なくてすむよ。' }]),
    });
    /** 左辺と右辺を、べつべつに計算した2行。入れた数は札にして、どの組の計算かを右はしに書く */
    const line = (i: number, n: 0 | 1): Line => {
      const r = R[i][n],
        e = S.eqs[n],
        k = { x: c[i][0], y: c[i][1] };
      const side = (its: readonly Item[], p: string, q: Rat): Side => [p === nMx(q) ? p : plugMx(its, k, undefined, (_, v) => `&c{${nMx(v)}}`), q];
      return twoSides(side(e.L, r.Lp, r.L), side(e.R, r.Rp, r.R), { tag: KANA[i] });
    };
    const say1 = (i: number, n: 0 | 1): string => {
      const r = R[i][n],
        t = S.tags[n];
      const right = r.Rp === nMx(r.R) ? `右辺も $${nMx(r.R)}$` : `右辺も $${r.Rp}=${nMx(r.R)}$`;
      return r.ok ? `左辺は $${nMx(r.L)}$、${right}。${KANA[i]}は、${t}に合う` : `左辺は $${nMx(r.L)}$、右辺は $${r.Rp === nMx(r.R) ? nMx(r.R) : `${r.Rp}=${nMx(r.R)}`}$。${KANA[i]}は、${t}に合わない`;
    };
    const first = R.findIndex((r) => r[0].ok);
    b.group({
      label: '①に入れて調べる',
      goal: '①に合わない組を外す',
      desc: alive.length ? `①に合うのは、${alive.map((i) => KANA[i]).join('と')}` : '①に合う組は、1つもなかった',
      quiz: choose(`${KANA[Math.max(0, first)]}の組を、①の左辺に入れると？`, `$${R[Math.max(0, first)][0].Lp}$`, plugWrongs(S.eqs[0], { x: c[Math.max(0, first)][0], y: c[Math.max(0, first)][1] }, R[Math.max(0, first)][0].Lp)),
    });
    c.forEach((_, i) =>
      b.step(line(i, 0), {
        label: `${KANA[i]}を①に入れる`,
        desc: say1(i, 0),
        fig: fig(i + 1, 0),
        fresh: true,
        ...(i === 0
          ? { why: why('x と y の、どちらにどちらを入れるの？', `$(x, y)$ は、**左**が $x$、**右**が $y$。$${ptMx(...c[0])}$ なら、$x=${nMx(c[0][0])}$、$y=${nMx(c[0][1])}$。`, [{ lines: [eq('"左辺"', plainMx(S.eqs[0].L)), eq('"左辺"', R[0][0].Lp)], note: '文字を数に置きかえて、計算する' }], '$x$ と $y$ を逆に入れるまちがいが多いよ。') }
          : {}),
      }),
    );
    if (alive.length) {
      b.group({
        label: '②に入れて調べる',
        goal: '残った組が、②にも合うか確かめる',
        desc: ans.length ? `②にも合うのは、${ans.map((i) => KANA[i]).join('と')}` : '②にも合う組は、なかった',
        quiz: choose(alive.length > 1 ? `①に合うのは${alive.map((i) => KANA[i]).join('と')}。次は？` : `①に合うのは${KANA[alive[0]]}だけ。次は？`, '②にも入れて、確かめる', [
          [`${KANA[alive[0]]}を、答えにする`, '一方の式に合うだけでは、まだ解とはいえないよ'],
          alive.length < 3 && ['①に合わなかった組も、②に入れて調べる', '①に合わない組は、もう解にはならないよ'],
        ]),
      });
      alive.forEach((i, j) =>
        b.step(line(i, 1), {
          label: `${KANA[i]}を②に入れる`,
          desc: say1(i, 1),
          fig: fig(c.length, j + 1),
          fresh: true,
          ...(j === 0 ? { why: why('なぜ、②も調べるの？', '連立方程式の解は、**2つの式をどちらも**成り立たせる組だから。', [{ text: `①に合う組は、ほかにもたくさんある。②にも合ってはじめて、解といえるよ。` }], '①に合っただけで、答えにしないように。') } : {}),
        }),
      );
    }
    const names = ans.map((i) => KANA[i]).join('と');
    b.add(say(ans.length ? `解は **${names}**` : 'この中に、解は**ない**'), {
      label: '答える',
      goal: '①も②も○の組を答える',
      desc: ans.length ? `①にも②にも合う組は、${names}。$x=${nMx(c[ans[0]][0])}$、$y=${nMx(c[ans[0]][1])}$ が解` : 'どの組も、①か②のどちらかに合わない',
      fig: fig(c.length, alive.length, true),
      quiz: choose('連立方程式の解は、どれ？', ans.length ? names : 'この中にはない', [...KANA.map((n, i): [string, string] | false => !ans.includes(i) && ans.length < 2 && [n, R[i][0].ok ? '②の○×も見よう' : '①の○×を見よう']).slice(0, 3)]),
      why: why('一方だけ○の組は、なぜ解ではないの？', '一方の式に合う組は、いくつもある。**どちらにも合う**組だけが、解になる。', [{ fig: S.graph({ h: 210 }), note: S.root ? '①の直線の上の点は、①に合う組。②の直線の上の点は、②に合う組。両方に合うのは、交わる点だけ' : '①の直線と②の直線' }] as WhyBlock[]),
    });
    const real = S.root ? `連立方程式を解いても、${S.answer()} になる。` : S.kind === 'none' ? 'この連立方程式には、もともと解がない。' : 'この連立方程式は、①と②が同じ式で、解が無数にある。';
    return b.done({ answer: ans.length ? `${names}（${ans.map((i) => `$x=${nMx(c[i][0])}$、$y=${nMx(c[i][1])}$`).join('、')}）` : 'この中に解はない', check: real, doneGoal: ans.length ? '①にも②にも合う組が、えらべた' : 'この中に解が無いことが分かった' });
  },
};
