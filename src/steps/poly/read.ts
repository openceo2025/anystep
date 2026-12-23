/* 式のつくりを読む型（deg）：項・係数・次数・何次式か・単項式か多項式か・同類項。画面には依存しない。
 *
 * 図は、項ごとに1列（cards.ts の termFig）。項を「数のカード」と「文字のカード」にほどくので、次数は文字のカードを数えれば分かる。 */
import { Q, Q1, qabs, qeq } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import type { Pen } from '../../figure/scene.ts';
import { lookOf, plainMx, sumLike, term1, termMx, type Term } from '../../kit/algebra.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { passing } from '../../kit/fracexp.ts';
import { calc0, ctr } from '../../kit/line.ts';
import type { KitSolution, Why } from '../../kit/theme.ts';
import { rExpr, type Vals } from '../../kit/vals.ts';
import { varsOf, type E } from '../../math/ast.ts';
import { nMx } from '../../math/num.ts';
import { monoDeg, monoKey, monoMx } from '../../math/poly.ts';
import { nodes, type T } from './calc.ts';
import { termFig, type TermView } from './cards.ts';
import { AZ, whySquare } from './whys.ts';

export const ASKS = ['term', 'coef', 'deg', 'name', 'mono', 'like'] as const;
export type AskKind = (typeof ASKS)[number];
export interface PDeg {
  ts: T[];
  ask: AskKind;
  vars: string[];
  src: string;
}
const err = (m: string): UserError => new UserError(m);
/** 分母に文字があるか */
const under = (e: E): boolean => (e.k === '/' ? varsOf(e.d).length > 0 || under(e.n) : e.k === '+' || e.k === '*' ? (e.a as { e: E; o?: string }[]).some((t) => under(t.e) || (t.o === '/' && varsOf(t.e).length > 0)) : e.k === '(' ? under(e.e) : false);
export function readDeg(v: Vals, ask: AskKind): PDeg {
  const e = rExpr(v.f[0], '式', { vars: AZ });
  if (under(e)) throw err('分母に文字がある式は、単項式でも多項式でもありません。文字でわらない式を入れてください');
  const a = nodes(e);
  /* 1x のような書き方は、x になおして読む */
  for (const n of a) if (n.raw !== undefined && !/[×÷(]/.test(n.raw)) delete n.raw;
  if (!a.every((n): n is T => n.k === 't' && n.raw === undefined)) throw err('3x²−5x＋2 のように、かっこや × の無い、項をならべた式を入れてください');
  if (a.some((t) => t.c.n === 0)) throw err('0 の項は、とりのぞいて入れてください');
  if (a.length > 5) throw err('項が多すぎます。5つまでにしてください');
  const vars = varsOf(e).sort();
  if (vars.length > 3) throw err('文字は3種類までにしてください');
  if (a.some((t) => monoDeg(t.m) > 6)) throw err('次数が大きすぎます。1つの項の文字は、かけ合わせて6こまでにしてください');
  if (!termFig(a, vars, { open: 2 })) throw err('式が長すぎて、図に入りません。項をへらしてください');
  if (ask === 'like' && a.length < 2) throw err('同類項をさがすには、2つ以上の項を入れてください');
  if (ask === 'coef' && !vars.length) throw err('文字のある式を入れてください');
  const ks = a.map((t) => monoKey(t.m));
  if ((ask === 'deg' || ask === 'name') && new Set(ks).size < ks.length) throw err('同類項があります。次数を調べる前に、「多項式の計算」でまとめてください');
  return { ts: a, ask, vars, src: plainMx(a) };
}
const M = (s: string): string => `$${s}$`;
const KAN = ['〇', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二', '十三', '十四', '十五'];
const kan = (k: number): string => `${KAN[k] ?? k}次式`;
export const askText = (p: PDeg): string =>
  ({ term: '項をすべて答える', coef: '文字の項の、係数を答える', deg: '次数を答える', name: '何次式かを答える', mono: '単項式か多項式かを答える', like: '同類項を見つける' })[p.ask];

const whyTerm = (p: PDeg): Why => {
  const n = p.ts.find((t) => t.c.n < 0);
  return why('なぜ、符号も項に入れるの？', '多項式は、**単項式のたし算**の形で表した式。1つ1つの単項式を **項** という。ひき算は、負の数のたし算になおせる。', [
    { lines: n ? [calc0('5-3=5+(-3)'), calc0(p.src === termMx(n) ? termMx(n) : sumMx(p.ts))] : [calc0(sumMx(p.ts))], note: 'たし算の記号 ＋ で、くぎって見る' },
    { text: n ? `だから、$${termMx(n)}$ は、$-$ までふくめて1つの項だよ。` : '$-$ のついた項があるときは、$-$ までふくめて1つの項だよ。' },
  ], '項を答えるとき、前の $-$ を落とすまちがいが多い。');
};
const sumMx = (ts: readonly Term[]): string => ts.map((t, i) => (i ? (t.c.n < 0 ? `+(${termMx(t)})` : `+${termMx(t)}`) : termMx(t))).join('');

export function solveDeg(p: PDeg): KitSolution {
  const { ts, vars, ask } = p,
    b = steps(),
    look = lookOf(vars),
    n = ts.length;
  const card = (t: Term, lead: boolean): string => `&${look(t.m)}@${t.id}{${lead || t.c.n < 0 ? '' : '+'}${termMx(t)}}`;
  const show = (o: TermView): object => {
    const f = termFig(ts, vars, o)!;
    return b.figure ? { fig: f, tween: passing(b.figure, [[f, 1]]), ms: 1300 } : { fig: f };
  };
  const degs = ts.map((t) => monoDeg(t.m)),
    top = Math.max(...degs);
  const list = (a: readonly Term[]): string => a.map((t) => M(termMx(t))).join('、');
  b.start(calc0(ts.map((t, i) => card(t, i === 0)).join('')), {
    label: '問題の式',
    desc: { term: '＋ と − の所で、くぎって見よう', coef: '係数は、文字の項の「数の部分」', deg: '次数は、**かけ合わせている文字の個数**', name: 'まず、項ごとに次数を調べる', mono: '項がいくつあるかを数える', like: '文字の部分（文字と指数）が、まったく同じ項をさがす' }[ask],
    goal: askText(p),
    ...show({ open: 0 }),
  });

  /* 1) 項に分ける */
  const neg = ts.find((t) => t.c.n < 0);
  if (n > 1)
    b.add(calc0(ts.map((t, i) => (i ? (t.c.n < 0 ? `+(${card(t, true)})` : `+${card(t, true)}`) : card(t, true))).join('')), {
      label: '項に分ける',
      goal: 'たし算の形にして、項をはっきりさせる',
      desc: neg ? `$${termMx(neg)}$ は、$-$ もふくめて1つの項` : 'たし算の ＋ で、くぎる',
      why: whyTerm(p),
      merge: {},
      quiz: choose(`$${p.src}$ の項は、どれ？`, list(ts), [
        neg ? [list(ts.map((t) => (t === neg ? { ...t, c: qabs(t.c) } : t))), '$-$ も、項の一部だよ。たし算の形で考えよう'] : [list(ts.map((t, i) => (i ? { ...t, c: Q(-t.c.n, t.c.d) } : t))), '符号は、式のとおりに'],
        ts.some((t) => !monoDeg(t.m)) && n > 1 ? [list(ts.filter((t) => monoDeg(t.m))), '文字の無い数（定数項）も、項の1つだよ'] : [list(ts.slice(0, -1)), '項が1つ、たりないよ'],
        ts.some((t) => monoDeg(t.m)) && [ts.filter((t) => monoDeg(t.m)).map((t) => M(monoMx(t.m))).join('、'), '数の部分も、項にふくまれるよ'],
      ]),
      ...show({ open: 1 }),
    });

  let answer = '',
    check = '',
    done = '';
  if (ask === 'term') {
    const c = ts.find((t) => !monoDeg(t.m));
    if (n === 1) {
      b.add(ctr(card(ts[0], true)), { label: '項は1つだけ', goal: '項がいくつあるか、たしかめる', desc: 'たし算・ひき算が無いので、式ぜんたいが1つの項', why: whyTerm(p), quiz: choose('この式の項は、いくつ？', '1つ', [['2つ', '数と文字は、かけ算でつながっているよ'], ['0', '項は、1つはあるよ']]), ...show({ open: 1 }) });
    }
    b.add(ctr(ts.map((t) => card(t, true)).join('", "')), {
      label: '項をならべて答える',
      goal: '符号もふくめて、項を全部書く',
      desc: `項は ${list(ts)} の ${n} つ${c && n > 1 ? `。$${termMx(c)}$ は文字の無い項で、**定数項** という` : ''}`,
      why: why('項は、どこまでが1つなの？', '**かけ算でつながったもの**は、まとめて1つの項。たし算でつながった所が、項のさかい目。', [{ lines: calc0(`${termMx(ts[0])}${monoDeg(ts[0].m) && !qeq(qabs(ts[0].c), Q1) ? `=${nMx(ts[0].c)}×${monoMx(ts[0].m).replace(/([a-z])(?=[a-z])/g, '$1×')}` : ''}`), note: 'かけ算だけなので、1つの項' }]),
      merge: {},
      ...show({ open: 2 }),
    });
    answer = list(ts);
    check = n > 1 ? `答えた項を全部たすと、$${sumMx(ts)}$。もとの式にもどる！` : 'たし算の記号が無いので、項は1つだけ';
    done = '項が全部見つかった！';
  } else if (ask === 'coef') {
    const L = ts.filter((t) => monoDeg(t.m)),
      one = L.find((t) => qeq(qabs(t.c), Q1)),
      m = one ?? L.find((t) => t.c.n < 0) ?? L[0],
      c = ts.find((t) => !monoDeg(t.m));
    const over = L.find((t) => t.c.d !== 1);
    b.add(
      L.map((t) => calc0(`${card(t, true)}=#b{${t.c.n < 0 ? `(${nMx(t.c, !!t.dec)})` : nMx(t.c, !!t.dec)}}×${monoMx(t.m)}`)),
      {
        label: '数と文字に分ける',
        goal: '文字の項を「数 × 文字」の形で見る',
        desc: one ? `$${termMx(one)}$ は $${nMx(one.c, !!one.dec)}×${monoMx(one.m)}$ のこと。書いていない 1 がある` : '文字にかけている数が、係数',
        merge: {},
        why: one
          ? why(`$${termMx(one)}$ の係数は、いくつ？`.replace(/\$/g, '').replace(/-/g, '−').replace(/\^\{(\d)\}/g, (_, d: string) => '⁰¹²³⁴⁵⁶'[Number(d)]), `$${termMx(one)}$ には、数が見えない。でも、$1$ を**省いて書いている**だけ。係数は $${nMx(one.c, !!one.dec)}$。`, [{ lines: [calc0(`${termMx(one)}=${one.c.n < 0 ? '(-1)' : '1'}×${monoMx(one.m)}`)] }, { text: '「係数は無い」や「0」ではないよ。0 なら、項そのものが消えてしまう。' }])
          : over
            ? why('分数の形のときの係数は？', `$${termMx(over)}$ は、$${nMx(over.c, !!over.dec)}$ と $${monoMx(over.m)}$ をかけたもの。`, [{ lines: calc0(`${termMx(over)}=${over.c.n < 0 ? `(${nMx(over.c, !!over.dec)})` : nMx(over.c, !!over.dec)}×${monoMx(over.m)}`) }])
            : why('なぜ、係数を調べるの？', '係数は、その文字が**何こ分あるか**を表す数。同類項をまとめるときに、この数を計算する。', [{ lines: [calc0('3x+2x'), calc0('=(3+2)x'), calc0('=5x')] }], '符号も、係数の一部。'),
        quiz: choose(`$${monoMx(m.m)}$ の係数は、どれ？`, M(nMx(m.c, !!m.dec)), [
          one ? ['$0$', '0 をかけると、項が消えてしまうよ'] : [M(nMx(Q(-m.c.n, m.c.d), !!m.dec)), '符号も、係数にふくめるよ'],
          m.c.n < 0 ? [M(nMx(qabs(m.c), !!m.dec)), '前の $-$ も、係数の一部だよ'] : null,
          monoDeg(m.m) > 1 ? [M(String(monoDeg(m.m))), 'それは次数。係数は、文字の前の数だよ'] : null,
          m.c.d !== 1 && !m.dec ? [M(nMx(Q(m.c.d, 1))), '分母だけでなく、かけている数ぜんぶを見よう'] : null,
          [M(nMx(Q(m.c.n + m.c.d, m.c.d), !!m.dec)), '文字にかけている数を、よく見よう'],
        ]),
        ...show({ open: 2, hot: 'coef' }),
      },
    );
    answer = L.map((t) => `$${monoMx(t.m)}$ の係数は $${nMx(t.c, !!t.dec)}$`).join('、\n');
    check = `係数に文字をかけると、${list(L)} にもどる${c ? `。$${termMx(c)}$ は文字の無い項（定数項）なので、係数は考えない` : ''}`;
    done = '係数がわかった！';
  } else if (ask === 'deg' || ask === 'name') {
    const m = ts[degs.indexOf(top)],
      hi = ts.find((t) => Object.values(t.m).some((k) => k > 1)) ?? m;
    const rep = (t: Term): string => {
      const s = Object.keys(t.m)
        .sort()
        .flatMap((v) => Array.from({ length: t.m[v] }, () => `#${['a', 'c', 'd'][vars.indexOf(v)] ?? 'k'}{${v}}`));
      return [...(qeq(t.c, Q1) && s.length ? [] : [t.c.n < 0 ? `(${nMx(t.c, !!t.dec)})` : nMx(t.c, !!t.dec)]), ...s].join('×');
    };
    const whyDeg = why('なぜ、文字の個数を数えるの？', '次数は、**かけ合わせている文字の個数**。係数の大きさは、関係ない。', [
      { lines: calc0(`${termMx(hi)}=${rep(hi).replace(/#[a-z]\{(.)\}/g, '$1')}`), note: `文字は $${monoDeg(hi.m)}$ こ。だから次数は $${monoDeg(hi.m)}$` },
      { text: '1つの文字の長さが「線」、2つかけると「面積」、3つかけると「体積」。次数がちがうと、種類がちがう量になるよ。' },
    ], '係数についた数や指数は、次数に数えない。');
    b.add(n === 1 ? calc0(`${card(m, true)}=${rep(m)}`) : ts.map((t) => calc0(monoDeg(t.m) ? `${card(t, true)}=${rep(t)}` : `${card(t, true)}"（文字なし）"`)), {
      label: '文字の個数を数える',
      goal: '項ごとに、かけ合わせている文字を数える',
      desc: ts.map((t, i) => (degs[i] ? `$${termMx(t)}$ は文字が $${degs[i]}$ こ` : `$${termMx(t)}$ は文字が無いので $0$`)).join('、'),
      merge: {},
      why: whyDeg,
      quiz: choose(`$${termMx(hi)}$ の次数は、どれ？`, M(String(monoDeg(hi.m))), [
        [M(String(Object.keys(hi.m).length)), '$x^2$ は $x×x$。同じ文字も、1つずつ数えよう'],
        !qeq(qabs(hi.c), Q1) && hi.c.d === 1 && [M(nMx(qabs(hi.c))), 'それは係数。数えるのは、文字の個数だよ'],
        [M(String(monoDeg(hi.m) + 1)), '数のカードは、次数に入れないよ'],
        monoDeg(hi.m) > 1 && [M(String(monoDeg(hi.m) - 1)), '文字を1つずつ、書きならべて数えよう'],
      ]),
      ...show({ open: 2, hot: 'let', foot: degs.map((d) => `"${d}次"`) }),
    });
    if (n > 1) {
      const idx = degs.flatMap((d, i) => (d === top ? [i] : []));
      const total = degs.reduce((s, d) => s + d, 0);
      const word = ask === 'name';
      const w = (k: number): string => (word ? kan(k) : M(String(k)));
      b.add(ctr(ts.map((t, i) => `${i ? (t.c.n < 0 ? '' : '+') : ''}${i === idx[0] ? `!{${termMx(t)}}` : termMx(t)}`).join('')), {
        label: 'いちばん大きい次数',
        goal: '項の次数のうち、いちばん大きいものを選ぶ',
        desc: `項の次数は ${degs.map((d) => M(String(d))).join('、')}。いちばん大きい $${top}$ が、この式の次数`,
        merge: {},
        why: why('なぜ、たさずに一番大きいのを見るの？', '次数は、式の**種類**を表す。多項式では、いちばん次数の高い項が、その式の種類を決める。', [
          { text: `たとえば $x^2+x+1$ は、$x^2$ があるから二次式。$x$ の項をふやして $x^2+5x+1$ にしても、二次式のままだよ。` },
          { text: `次数をたすのは、文字を**かけ合わせた**とき。ここでは、項をたしているだけだね。` },
        ], '各項の次数をたすのは、よくあるまちがい。'),
        quiz: choose(word ? 'この式は、何次式？' : 'この多項式の次数は、どれ？', w(top), [
          total !== top && [w(total), '項の次数は、たさないよ。いちばん大きいものを見よう'],
          [w(n), 'それは、項の数だね'],
          degs[0] !== top && [w(degs[0]), 'はじめの項とはかぎらない。全部の項をくらべよう'],
          [w(top + 1), '文字の個数を、もう一度数えよう'],
        ]),
        ...show({ open: 2, hot: 'let', only: idx, foot: degs.map((d) => `"${d}次"`) }),
      });
    } else if (ask === 'name')
      b.add(ctr(card(m, true)), { label: '何次式か答える', goal: '次数から、式の名前を決める', desc: `次数が $${top}$ なので、${kan(top)}`, merge: {}, why: why('何次式って、どういう意味？', '次数が 1 の式を**一次式**、2 の式を**二次式**という。', [{ text: '$3x$ や $2x+y$ は一次式。$x^2$ や $xy+1$ は二次式だよ。' }]), quiz: choose('この式は、何次式？', kan(top), [[kan(top + 1), '文字の個数を数えよう'], [kan(top + 2), '数のカードは、数えないよ']]), ...show({ open: 2, hot: 'let', foot: [`"${top}次"`] }) });
    answer = ask === 'name' ? (top ? kan(top) : '文字の無い式（定数）') : `次数は $${top}$${n > 1 && top ? `（${kan(top)}）` : ''}`;
    check = n > 1 ? `いちばん次数の高い項は $${termMx(m)}$。文字を ${top} こかけている` : `文字を書きならべると ${top} こ。係数の $${nMx(m.c, !!m.dec)}$ は数えない`;
    done = ask === 'name' ? '何次式かわかった！' : '次数がわかった！';
  } else if (ask === 'mono') {
    const one = n === 1;
    b.add(ctr(ts.map((t, i) => card(t, i === 0)).join('')), {
      label: '項の数を数える',
      goal: '項が1つか、2つ以上かを見る',
      desc: one ? '項は1つだけ。数や文字を、**かけ合わせただけ**の式' : `項は ${n} つ。単項式を、**たし算でつないだ**式`,
      merge: {},
      why: why('単項式と多項式は、何がちがうの？', '数や文字を**かけ合わせただけ**の式が単項式。単項式の**和の形**になった式が多項式。', [
        { text: '$3x$、$-ab^2$、$[x/3]$、$5$ は単項式。$[x/3]$ は $[1/3]×x$ のことだから、かけ算だけの式だよ。' },
        { text: '$3x+2$、$a-b$ は多項式。＋ や − でつながった項が、2つ以上あるね。' },
      ], '$-x$ や $[x/3]$ も、項は1つ。前の $-$ や分数の線にまどわされないように。'),
      quiz: choose('この式は、どっち？', one ? '単項式' : '多項式', [[one ? '多項式' : '単項式', one ? '＋ や − でつながった項は、いくつある？ 先頭の符号は、項の一部だよ' : 'かけ算だけの式かな？ 項の数を数えよう']]),
      ...show({ open: 2 }),
    });
    answer = one ? '単項式' : `多項式（項は ${n} つ）`;
    check = one ? 'たし算・ひき算でつながった所が無いので、項は1つ' : `項は ${list(ts)}。2つ以上あるので、多項式`;
    done = '見分けられた！';
  } else {
    const ks = [...new Set(ts.map((t) => monoKey(t.m)))],
      groups = ks.map((k) => ts.filter((t) => monoKey(t.m) === k)).filter((g) => g.length > 1);
    const pens: Pen[] = ['a', 'c', 'd'];
    const colors = ts.map((t): Pen | null => {
      const i = groups.findIndex((g) => g.includes(t));
      return i < 0 ? null : pens[i];
    });
    const say = (g: readonly Term[]): string => g.map((t) => M(termMx(t))).join(' と ');
    const all = groups.map(say).join('、');
    const lone = ts.filter((t) => !groups.some((g) => g.includes(t)));
    b.add(calc0(ts.map((t, i) => card(t, i === 0)).join('')), {
      label: '文字の部分をくらべる',
      goal: '数をのぞいて、文字の部分だけを見る',
      desc: ts.map((t) => (monoDeg(t.m) ? `$${termMx(t)}$ は $${monoMx(t.m)}$` : `$${termMx(t)}$ は文字なし`)).join('、'),
      merge: {},
      why: why('なぜ、数は見なくていいの？', '係数は「何こ分か」。種類を決めているのは、**文字の部分**だけ。', [{ text: 'りんご3こと、りんご5こは、どちらもりんご。数がちがっても、種類は同じだね。' }], '文字の順番だけがちがう $ab$ と $ba$ は、同じ種類。'),
      ...show({ open: 2, hot: 'let' }),
    });
    const sq = ts.find((t) => ts.some((u) => Object.keys(u.m).join() === Object.keys(t.m).join() && monoKey(u.m) !== monoKey(t.m) && monoDeg(t.m)));
    const pair = (a: Term, c: Term): string => `${M(termMx(a))} と ${M(termMx(c))}`;
    const ngs: [string, string][] = [];
    ts.forEach((t, i) =>
      ts.slice(i + 1).forEach((u) => {
        if (monoKey(t.m) === monoKey(u.m)) return;
        const like = Object.keys(t.m).join() === Object.keys(u.m).join() || qeq(qabs(t.c), qabs(u.c));
        ngs[like ? 'unshift' : 'push']([pair(t, u), Object.keys(t.m).join() === Object.keys(u.m).join() ? '文字は同じでも、指数がちがうよ' : '文字の部分がちがうよ']);
      }),
    );
    b.add(calc0(ts.map((t, i) => card(t, i === 0)).join('')), {
      label: groups.length ? '同じ組を見つける' : '同類項は無い',
      goal: '文字と指数が、まったく同じものを組にする',
      desc: groups.length ? `${all} が同類項${lone.length ? `。${lone.map((t) => M(termMx(t))).join('、')} は、なかまがいない` : ''}` : '文字の部分が、どれもちがう',
      merge: {},
      why: sq ? whySquare(Object.keys(sq.m)[0]) : why('同類項は、何のために見つけるの？', '同類項どうしは、**1つの項にまとめられる**から。', [groups.length ? { lines: calc0(`${plainMx(groups[0])}=${termMx(sumLike(groups[0]).ts[0])}`), note: '係数だけを計算すればよい' } : { lines: calc0(`3x+5x=${termMx(term1(8, { x: 1 }))}`), note: '係数だけを計算すればよい' }]),
      quiz: choose('同類項は、どれとどれ？', groups.length ? say(groups[0].slice(0, 2)) : '同類項は無い', groups.length ? [...ngs, ['同類項は無い', '文字の部分が同じ項が、かくれているよ']] : ngs),
      ...show({ open: 1, group: colors }),
    });
    answer = groups.length ? all : '同類項は無い';
    check = groups.length ? `文字の部分は、${groups.map((g) => (monoDeg(g[0].m) ? `どちらも $${monoMx(g[0].m)}$` : 'どちらも文字なし')).join('、')}${groups.some((g) => g.length > 2) ? '（3つとも同じ組もある）' : ''}` : '文字の部分に、同じものが1組も無い';
    done = '同類項を見分けられた！';
  }
  return b.done({ answer, check, doneGoal: done });
}
