/* 方程式を成り立たせる整数の組（lat）。直線の上で、座標が整数の点をさがす。
 * x に順に数を入れて1組目を見つけ、あとは傾きを使って、次の組へとんでいく。 */
import { Q, gcd, qadd, qneg, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { dotp, sceneProblems, type El } from '../../figure/scene.ts';
import { choose, steps, why, tsu } from '../../kit/build.ts';
import { calc0, ctr, say, type Line } from '../../kit/line.ts';
import type { KitSolution } from '../../kit/theme.ts';
import { rOpt, vals } from '../../kit/vals.ts';
import { nMx, pMx, qnum } from '../../math/num.ts';
import { Cvs, EQ, alt, axAt, eqMx, pMxy, pPen, pt, rEqn, subLine, xy, yAt, type Eqn, type Mod, type Pt } from './base.ts';
import { toY } from './hands.ts';

type W = 'nat' | 'non' | 'int';
interface Lat {
  k: 'lat';
  e: Eqn;
  w: W;
}
const WORD: Record<W, string> = { nat: '自然数', non: '0 以上の整数', int: '整数' };
/** 合う組。first は1組目、list は順にならべたもの（endless なら、はじめのいくつか） */
export function solutions(e: Eqn, w: W): { first: Pt | null; list: Pt[]; endless: boolean; never: boolean } {
  const l = e.ln,
    lo = w === 'nat' ? 1 : w === 'non' ? 0 : -Infinity;
  const d = l.a.d,
    n = l.a.n;
  /* 分母の数だけためせば、整数になる x があるかどうかが分かる */
  const some = Array.from({ length: d }, (_, i) => i).find((x) => yAt(l, x).d === 1);
  if (some === undefined) return { first: null, list: [], endless: false, never: true };
  if (w === 'int') {
    const f = pt(some, yAt(l, some)),
      list = [-2, -1, 0, 1, 2].map((k) => pt(some + k * d, qadd(f[1], Q(k * n))));
    return { first: f, list, endless: true, never: false };
  }
  let x = some;
  while (x < lo) x += d;
  /* 右上がりのときは、y が小さすぎる間は先へ進む */
  if (n > 0) while (qnum(yAt(l, x)) < lo) x += d;
  const list: Pt[] = [];
  for (; list.length < (n > 0 ? 4 : 400) && qnum(yAt(l, x)) >= lo; x += d) list.push(pt(x, yAt(l, x)));
  return { first: list[0] ?? null, list, endless: n > 0, never: false };
}
const ps = (list: readonly Pt[]): string => list.map((p) => `$${pMxy(p)}$`).join('、');

export const latMod: Mod<Lat> = {
  kind: {
    k: 'lat',
    name: '整数になる組',
    group: '直線の応用',
    sub: 'x も y も自然数になる組',
    form: '方程式 {0} に合う、\nx も y も {a} の組をすべて',
    f: [{ name: '方程式', ...EQ }],
    o: [
      {
        name: 'x と y の範囲',
        items: [
          { v: 'nat', t: '自然数' },
          { v: 'non', t: '0 以上の整数' },
          { v: 'int', t: '整数' },
        ],
      },
    ],
    ex: [vals('lat', ['2x+3y=18'], ['nat']), vals('lat', ['x+2y=8'], ['non']), vals('lat', ['3x-2y=1'], ['int']), vals('lat', ['2x+4y=7'], ['nat'])],
    note: '自然数は、1、2、3、…。0 はふくまない',
  },
  read(v) {
    const e = rEqn(v.f[0], '方程式'),
      w = rOpt(v, 0, ['nat', 'non', 'int'] as const);
    if (!e.A.n || !e.B.n) throw new UserError('x と y の両方がある方程式を入れてください（2x＋3y＝18 など）');
    if (e.ln.a.d > 20 || Math.abs(e.ln.a.n) > 20 || Math.abs(qnum(e.ln.b)) > 200) throw new UserError('方程式の数が大きすぎます。もう少し小さい数にしてください');
    return { k: 'lat', e, w };
  },
  text: (t) => `${alt(eqMx(t.e))} に合う${WORD[t.w]}の組`.replace(/(\d+)分の(\d*[xy]?)/g, '$2/$1'),
  ask: (t) => ({ text: `$x$、$y$ がどちらも${WORD[t.w]}のとき、次の方程式に合う $x$、$y$ の組を${t.w === 'int' ? '求めよう' : 'すべて求めよう'}。`, lines: [ctr(eqMx(t.e))] }),
  start: (t) => `合う${WORD[t.w]}の組を、${t.w === 'int' ? '見つける' : 'すべて見つける'}`,
  solve(t) {
    const { e, w } = t,
      l = e.ln,
      d = l.a.d,
      n = l.a.n,
      { first, list, endless, never } = solutions(e, w);
    const lo = w === 'nat' ? 1 : 0;
    const shown = list.length > 9 ? [...list.slice(0, 3)] : list;
    /* 1組目が見つかるまでに、ためす x */
    const x0 = w === 'int' ? 0 : lo,
      stop = first ? qnum(first[0]) : Math.min(x0 + 7, Math.max(x0 + 1, l.a.n < 0 ? Math.floor((lo - qnum(l.b)) / qnum(l.a)) : x0 + d)),
      tries = Array.from({ length: Math.max(1, stop - x0 + 1) }, (_, i) => x0 + i);
    /* 図に入れる範囲：答えの点と、軸 */
    const after: Pt | null = list.length ? pt(qnum(list[list.length - 1][0]) + d, qnum(list[list.length - 1][1]) + n) : null;
    const make = (small: boolean): Cvs => new Cvs({
      pts: Object.fromEntries(shown.map((p, i) => [`s${i}`, { p, pen: 'e' as const, ...(small ? {} : { v: '' }) }])),
      lines: { f: l },
      ...(shown.length > 1 ? { stairs: { s: { from: shown[0], to: shown[1] } } } : {}),
      see: [...(w === 'int' ? [] : [[Math.min(12, Math.max(4, stop)), 0] as const]), ...(Math.abs(qnum(l.b)) <= 14 && w !== 'int' ? [xy(pt(0, l.b))] : [])],
    });
    /* 点が多いときや、点が近くて座標の文字がかさなるとき（3x−2y＝144 など）は、図に座標を書かない（組は、式の行に書いてある） */
    const few = shown.length <= 6,
      C0 = make(few);
    const crowd = few && [2, shown.length].some((n) => sceneProblems(C0.scene([...(shown.length > 1 ? C0.stair('s') : []), ...shown.slice(0, n).flatMap((_, i) => C0.dot(`s${i}`))], '')).some((m) => m.includes('重なる')));
    const many = !few || crowd,
      C = crowd ? make(false) : C0;
    const dots = (k: number, hot = -1): El[] => shown.slice(0, k).flatMap((_, i) => C.dot(`s${i}`, { hot: i === hot, t: !many }));
    const zone = w === 'int' ? [] : [C.g.region('zn', [[lo ? 0.5 : 0, lo ? 0.5 : 0], [C.g.x1, lo ? 0.5 : 0], [C.g.x1, C.g.y1], [lo ? 0.5 : 0, C.g.y1]], { pen: 'b', fill: 0.1 })];
    const b = steps();
    b.start(ctr(eqMx(e)), {
      label: '問題の方程式',
      goal: latMod.start(t),
      desc: `合う組は、直線の上に数えきれないほどある。そのうち、$x$ も $y$ も${WORD[w]}のものをさがす`,
      fig: C.scene([...zone, ...C.line('f')], `${alt(eqMx(e))} の直線${w === 'int' ? '' : '。色のついた所が、さがす範囲'}`),
    });
    /* どんな整数でも合わないとき */
    if (never) return none(b, t, C);
    toY(b, e, { goal: 'x を決めると y が計算できる形にする' });
    const rows: Line[] = (tries.length > 4 ? [tries[0], tries[1], tries[tries.length - 1]] : tries).map((x) => {
      const y = yAt(l, x);
      return calc0(`x=#b{${nMx(Q(x))}}" のとき "y=${y.d === 1 ? `!{#c{${nMx(y)}}}` : `#g{${nMx(y)}}`}`);
    });
    const tryDots = (): El[] => tries.filter((x) => C.has(pt(x, yAt(l, x))) && (!first || x !== qnum(first[0]))).map((x) => dotp(`t${x}`, [x, qnum(yAt(l, x))], { pen: 'g', hollow: true, r: 4.4 }));
    const lone = tries.length === 1;
    b.add(rows, {
      label: first ? '1組目をさがす' : 'x に順に数を入れる',
      goal: first ? 'x に順に数を入れて、y も整数になる所を見つける' : `${WORD[w]}の組があるかを、順にためす`,
      desc: first ? `$x=${nMx(first[0])}$ のとき、$y$ も${WORD[w]}の $${nMx(first[1])}$ になる。1組目は $${pMxy(first)}$` : `$y$ が${WORD[w]}になる $x$ が、見つからない`,
      fig: C.scene([...zone, ...C.line('f', { o: 0.6 }), ...tryDots(), ...(first ? dotFor(C, shown, first, many) : [])], first ? `1組目の点 ${alt(pMxy(first))}` : '範囲の中に、かどの点がない'),
      why: why('なぜ、順に入れていくの？', `$x$ を決めると、$y$ は計算で決まる。$x$ は${w === 'int' ? '整数' : WORD[w]}だけなので、$${x0}$ から順に入れれば、見落とさない。`, [{ lines: rows.slice(0, 3), note: d > 1 ? '分数になったら、その組は使えない' : '計算するだけで、組が見つかる' }]),
      fresh: true,
      ...(first
        ? {
            quiz: choose(`$x$ も $y$ も${WORD[w]}の組は、どれ？`, `$${pMxy(first)}$`, [
              !lone && [`$${pMxy(pt(tries[0], yAt(l, tries[0])))}$`, `$y$ は${WORD[w]}になっているかな`],
              first[0].n !== first[1].n && [`$${pMxy([first[1], first[0]])}$`, '式に入れて、成り立つか確かめよう'],
              [`$${pMxy([first[0], qadd(first[1], Q(1))])}$`, `$x=${nMx(first[0])}$ を、式に入れて計算しよう`],
              [`$${pMxy([qadd(first[0], Q(1)), first[1]])}$`, `$x=${nMx(qadd(first[0], Q(1)))}$ を、式に入れて計算しよう`],
            ]),
          }
        : { quiz: choose(`$x$ も $y$ も${WORD[w]}の組は、ある？`, 'ない', [['1組だけある', '表の $y$ を、1つずつ見てみよう'], ['たくさんある', '直線が、色のついた所をどう通っているかを見よう']]) }),
    });
    if (!first) return b.done({ answer: `合う${WORD[w]}の組は、ない`, check: `$x$ がこれより大きくなると、$y$ は${w === 'nat' ? ' $0$ 以下' : '負の数'}になる。だから、この先にもない。`, doneGoal: '合う組がないと分かった！' });
    const two = list.length > 1 ? list[1] : after!;
    const down = n < 0;
    const jump = `$x$ が $#b{${d}}$ 増えると、$y$ は $#c{${Math.abs(n)}}$ ${down ? '減る' : '増える'}`;
    b.add(ctr(`${pMxy(first)}"→"(${nMx(first[0])}#b{+${d}}," "${nMx(first[1])}#c{${n < 0 ? '-' : '+'}${Math.abs(n)}})=${pMxy(two)}`), {
      label: '傾きを使って次へとぶ',
      goal: '1つずつためさずに、次の組を見つける',
      desc: `傾きが $${nMx(l.a)}$ なので、${jump}`,
      fig: C.scene([...zone, ...C.line('f', { o: 0.6 }), ...(shown.length > 1 ? [...C.stair('s'), ...dots(2, 1)] : dots(1))], `${alt(pMxy(first))} から、右へ ${d}、たてへ ${n < 0 ? '−' : '＋'}${Math.abs(n)}`),
      why: why('なぜ、その間に組はないの？', `$x$ を $1$ 増やすと、$y$ は $${nMx(l.a)}$ 変わる。$y$ がまた整数になるのは、$x$ が $${d}$ 増えたとき。`, [{ lines: [calc0(`${axAt(l.a, Q(d), '#b')}=#c{${nMx(Q(n))}}`)], note: d > 1 ? `$${d}$ より少ないと、$y$ の変化が分数のまま。だから、間に整数の組はない` : `傾きが整数なので、$x$ が $1$ 増えるごとに、次の組が見つかる` }]),
      fresh: true,
      quiz: choose(`$${pMxy(first)}$ の次の組は、どれ？`, `$${pMxy(two)}$`, [
        d !== Math.abs(n) && [`$${pMxy(pt(qadd(first[0], Q(Math.abs(n))), qadd(first[1], Q(down ? -d : d))))}$`, '傾きの分母が $x$、分子が $y$ の変化だよ'],
        [`$${pMxy(pt(qadd(first[0], Q(d)), qadd(first[1], Q(-n))))}$`, '傾きの符号を見よう。$y$ は増えるかな、減るかな'],
        [`$${pMxy(pt(qadd(first[0], Q(1)), qadd(first[1], Q(down ? -1 : 1))))}$`, '式に入れて、成り立つか確かめよう'],
      ]),
    });
    if (endless) {
      const arr = w === 'int' ? list : list.slice(0, 4);
      b.add(arr.map((p) => ctr(pPen(p))).slice(0, 5), {
        label: '同じように続ける',
        goal: '見つけ方をくり返して、組をならべる',
        desc: w === 'int' ? `反対がわへも、とべる。$x$ を $${d}$ 減らすと、$y$ は $${Math.abs(n)}$ ${down ? '増える' : '減る'}` : `右上がりの直線なので、$x$ も $y$ も、いくらでも大きくできる`,
        fig: C.scene([...zone, ...C.line('f'), ...dots(shown.length)], '直線の上の、座標が整数の点'),
        why: why('答えは、いくつあるの？', '直線は、どこまでも続く。だから、整数の組も**数えきれないほど**ある。', [{ text: '「正の数」や「何以下」などの範囲があって、右下がりの直線のときは、組の数が決まる。' }]),
        fresh: true,
        quiz: choose('合う組は、ぜんぶでいくつある？', '数えきれないほどある', [[`${arr.length}組だけ`, '直線は、まだ先まで続いているよ'], ['1組だけ', 'いま、2組目が見つかったよ']]),
      });
      return b.done({ answer: `${ps(arr)} など、数えきれないほどある`, check: `どれも、$x$ が $${d}$ 増えるごとに、$y$ が $${Math.abs(n)}$ ${down ? '減って' : '増えて'}いる。${check1(e, arr[1])}`, doneGoal: '組の見つけ方が分かった！' });
    }
    const end = after!;
    const showAll = list.length <= 9;
    const rowsOf = (a: readonly Pt[]): Line[] => {
      const out: Line[] = [];
      for (let i = 0; i < a.length; i += 3) out.push(ctr(a.slice(i, i + 3).map(pPen).join('"、"')));
      return out;
    };
    const zero = w === 'nat' && end[1].n === 0;
    b.add(showAll ? rowsOf(list) : [ctr(list.slice(0, 3).map(pPen).join('"、"')), say('…'), ctr(pPen(list[list.length - 1]))], {
      label: '範囲の終わりまで続ける',
      goal: `${WORD[w]}でなくなる所まで、くり返す`,
      desc: `次は $${pMxy(end)}$ で、$y$ が${zero ? ' $0$。$0$ は自然数ではないので、入れない' : `${WORD[w]}でなくなる。ここで終わり`}`,
      fig: C.scene([...zone, ...C.line('f'), ...dots(shown.length)], `${WORD[w]}の組の点が、${tsu(list.length)}`),
      why: why(`どこで、止めればいいの？`, `問題の「${WORD[w]}」が、範囲を決めている。${w === 'nat' ? '自然数は $1$、$2$、$3$、…。**$0$ も負の数も、ふくまない**。' : '**$0$ はふくむ**けれど、負の数はふくまない。'}`, [{ lines: [ctr(`${pMxy(list[list.length - 1])}" の次は "${pMxy(end)}`)], note: `$y$ 座標が $${nMx(end[1])}$ なので、範囲の外` }], '問題文の「自然数」「0以上」「正の整数」を、はじめに線を引いて確かめておこう。'),
      fresh: true,
      quiz: choose('組は、ぜんぶで何組ある？', `${list.length}組`, [
        [`${list.length + 1}組`, zero ? '自然数に、$0$ は入るかな' : '範囲の外の組まで、数えていないかな'],
        list.length > 1 && [`${list.length - 1}組`, '1組目も、数えたかな'],
        ['数えきれないほどある', '右下がりの直線なので、$y$ はいつか範囲の外に出るよ'],
      ]),
    });
    return b.done({
      answer: showAll ? `${ps(list)} の ${list.length}組` : `${ps(list.slice(0, 3))} … $${pMxy(list[list.length - 1])}$ の ${list.length}組`,
      check: `もとの式に入れて確かめる。${check1(e, list[list.length - 1])}`,
      doneGoal: '組がぜんぶ見つかった！',
    });
  },
};
/** その点の名札つきの点 */
function dotFor(C: Cvs, shown: readonly Pt[], p: Pt, many: boolean): El[] {
  const i = shown.findIndex((q) => q[0].n === p[0].n && q[1].n === p[1].n);
  return i < 0 ? [] : C.dot(`s${i}`, { hot: true, t: !many });
}
/** もとの式に入れた計算 */
function check1(e: Eqn, p: Pt): string {
  if (e.form === 'y') return `$x=${nMx(p[0])}$ なら $y=${subLine(e.ln, p[0])}$。合っている！`;
  const one = (c: Rat, v: Rat): string => (c.n === c.d ? pMx(v) : `${nMx(c)}×${pMx(v)}`);
  const s = `${one(e.A, p[0]).replace(/^\((.*)\)$/, '$1')}${e.B.n < 0 ? '-' : '+'}${one(e.B.n < 0 ? qneg(e.B) : e.B, p[1])}=${nMx(e.C)}`;
  return `$${s}$。合っている！`;
}
/** 整数の組が1つもないとき：左辺がいつも g の倍数になるのに、右辺はそうでない */
function none(b: ReturnType<typeof steps>, t: Lat, C: Cvs): KitSolution {
  const { e, w } = t;
  /* 係数を、整数だけの式になおす */
  const m = [e.A, e.B, e.C].reduce((x, q) => (x * q.d) / gcd(x, q.d), 1);
  let [A, B, K] = [e.A, e.B, e.C].map((q) => (q.n * m) / q.d);
  const h = gcd(gcd(Math.abs(A), Math.abs(B)), Math.abs(K)) || 1;
  [A, B, K] = [A / h, B / h, K / h];
  const g = gcd(Math.abs(A), Math.abs(B));
  const co = (c: number, v: string, first: boolean): string => `${c < 0 ? '-' : first ? '' : '+'}${Math.abs(c) === 1 ? '' : Math.abs(c)}${v}`;
  const left = `${co(A, 'x', true)}${co(B, 'y', false)}`,
    inn = `${co(A / g, 'x', true)}${co(B / g, 'y', false)}`;
  b.add([ctr(`${left}=${g}(${inn})`), ctr(`"右辺は "${nMx(Q(K))}`)], {
    label: '左辺と右辺をくらべる',
    goal: '整数の組があるかどうかを、式の形から考える',
    desc: `$x$ と $y$ が整数なら、左辺は**かならず $${g}$ の倍数**。でも、右辺の $${nMx(Q(K))}$ は $${g}$ の倍数ではない`,
    fig: C.scene(C.line('f'), '直線は、方眼のかどを1つも通らない'),
    why: why(`なぜ、左辺は ${g} の倍数なの？`, `$x$ の係数も $y$ の係数も、$${g}$ の倍数。だから、$${g}$ でくくれる。$(${inn})$ は整数なので、$${g}×("整数")$ になる。`, [{ lines: [ctr(`${left}=${g}(${inn})`)], note: `$${g}$ の倍数は、どうやっても $${nMx(Q(K))}$ にはならない` }, { text: '分からないときは、$x$ に $1$、$2$、$3$、…と入れてみよう。$y$ は、いつも分数になる。' }]),
    fresh: true,
    quiz: choose(`$x$ と $y$ が整数のとき、$${left}$ の値は？`, `いつも $${g}$ の倍数`, [['どんな整数にもなる', `係数が、どちらも $${g}$ の倍数だよ`], [`$${nMx(Q(K))}$ になることがある`, `$${g}×("整数")$ の形になるよ`]]),
  });
  return b.done({ answer: `合う${WORD[w]}の組は、ない`, check: `$x=1$ のとき $y=${nMx(yAt(e.ln, 1))}$、$x=2$ のとき $y=${nMx(yAt(e.ln, 2))}$。いつも分数になる。`, doneGoal: '合う組がないと分かった！' });
}
