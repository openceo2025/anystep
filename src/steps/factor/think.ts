/* 因数分解STEP：考える問題。□ をぜんぶさがす（cnt）と、まちがいさがし（chk）の解き方。 */
import { Q, qdiv, qeq, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { term1, type Term } from '../../kit/algebra.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { chooseMul, Factor, facMistakes, facMx, factorOf, pairsOf } from '../../kit/factors.ts';
import { calc, calc0, ctr, eq, lineMinWidth } from '../../kit/line.ts';
import { answerOf, hasPar, Multi, sumMx, type MItem } from '../../kit/multi.ts';
import type { KitSolution } from '../../kit/theme.ts';
import { nMx, sMx } from '../../math/num.ts';
import { monoKey, norm, peq } from '../../math/poly.ts';
import { quad, type PChk, type PCnt } from './core.ts';
import { cmpFig, cntFig } from './figs.ts';

/* ==== x²+□x+c が因数分解できる □ をすべて ==== */

/** □ になる整数を、大きい順に（しらみつぶしではなく、かけて c の組から） */
export function cntAll(c: number): number[] {
  const all = pairsOf(1, c).rows.flatMap(([p, q]) => [p + q, -p - q]);
  return [...new Set(all.map((v) => v || 0))].sort((a, b) => b - a);
}
export function solveCnt(p: PCnt): KitSolution {
  const { c } = p,
    pairs = pairsOf(1, c).rows,
    n = pairs.length,
    ans = cntAll(c),
    s0 = `x^2+□x${sMx(c)}`,
    b = steps();
  const f = (a: number, d: number, s: number): ReturnType<typeof cntFig> => cntFig(c, pairs, a, d, s);
  const list = ans.map((v) => `$${nMx(v)}$`).join('、');
  b.start(ctr(s0), { label: '問題の式', goal: '□ が、どんな数になるかを考える', desc: '因数分解できたとすると、どんな形になるかを考える', fig: f(0, 0, 0) });
  b.add([ctr(`${s0}=(x+#c{a})(x+#d{b})`), ctr(`"かけて" ${nMx(c)}"、　たして" □`)], {
    label: '公式とくらべる',
    goal: '分かっている数と、分からない数を分ける',
    desc: `2つの数をかけると $${nMx(c)}$、たすと □。かけて $${nMx(c)}$ の組が分かれば、□ が分かる`,
    fresh: true,
    why: why(
      '□ は、どんな数でもいいの？',
      `因数分解できるのは、かけて $${nMx(c)}$ になる組の**和**のときだけ。`,
      [{ lines: [calc0('(x+a)(x+b)'), calc('x^2+(a+b)x+ab')], note: `$ab=${nMx(c)}$ は決まっている。だから、$a+b$ になれる数も、かぎられる` }],
      '1つ見つけて、終わりにしない。「すべて」と書いてあるときは、組をぜんぶ書き出そう。',
    ),
    quiz: choose('□ は、どんな数？', `かけて $${nMx(c)}$ になる2つの数の**和**`, [
      [`たして $${nMx(c)}$ になる2つの数の**積**`, '和と積が、逆になっているよ'],
      [`$${nMx(c)}$ の**半分**`, '半分を使うのは、2乗の形のときだよ'],
      ['どんな整数でもよい', '□ が $100$ のとき、因数分解できるかな？'],
    ]),
  });
  b.group({
    label: 'かけ算の組をぜんぶ書く',
    goal: `かけて ${String(c).replace('-', '−')} になる整数の組を、のこさず書き出す`,
    desc: `組は、ぜんぶで $${n * 2 - (c < 0 && pairs.some(([u, v]) => u + v === 0) ? 1 : 0)}$ 組`,
    quiz: choose(`かけて $${nMx(c)}$ になる組を、さがすときに大切なのは？`, c > 0 ? '**どちらも負**の組も書く' : '**−を反対につけた**組も書く', [
      ['**正の数**だけをさがす', c > 0 ? '負の数どうしをかけても、正の数になるよ' : 'かけて負になるには、どちらかが負の数だよ'],
      ['1つ見つけたら、終わりにする', '「すべて」求める問題だよ'],
    ]),
  });
  const show = (k: 1 | -1): string[] => {
    const t = pairs.slice(0, 8).map(([u, v]) => `"("${nMx(k * u)}"、"${nMx(k * v)}")"`);
    return t.length > 3 ? [t.slice(0, 3).join('　'), t.slice(3, 6).join('　')].filter(Boolean) : [t.join('　')];
  };
  b.step(show(1).map((s) => ctr(s)), {
    label: c > 0 ? 'どちらも正の組' : '大きいほうが正の組',
    desc: '$1$ から順に、わり切れる数をさがしていく',
    fresh: true,
    fig: f(n, 0, 0),
    tween: (t) => f(t >= 1 ? n : Math.floor(t * (n + 0.6)), 0, 0),
    ms: 500 + 300 * n,
    why: why('もれなく書き出すには？', '小さい数から順に、**わり切れるか**をためす。2つの数の大きさが入れかわったら、終わり。', [{ lines: pairs.slice(0, 4).map(([u, v]) => ctr(`${Math.abs(c)}÷${Math.abs(u)}=${Math.abs(v)}`)), note: 'わった答えが、組の相手になる' }], '$1$ と、その数自身の組を忘れやすいよ。'),
  });
  b.step(show(-1).map((s) => ctr(s)), {
    label: c > 0 ? 'どちらも負の組' : '大きいほうが負の組',
    desc: '符号を反対にしても、かけた数は同じ',
    fresh: true,
    fig: f(n, n, 0),
    tween: (t) => f(n, t >= 1 ? n : Math.floor(t * (n + 0.6)), 0),
    ms: 500 + 300 * n,
  });
  const col = (vs: readonly number[]): string => vs.map((v) => nMx(v)).join('、　'),
    half = Math.ceil(ans.length / 2),
    rows = ans.length > 5 ? [col(ans.slice(0, half)), col(ans.slice(half))] : [col(ans)];
  const top = ans[0];
  b.add(rows.map((s) => ctr(s)), {
    label: 'それぞれの和を計算する',
    goal: '組の数をたして、□ を求める',
    desc: `2つの数の和が、□ になる。${ans.includes(0) ? '□ が $0$ のときは、2乗の差になる' : '同じ大きさで、＋と−の両方がある'}`,
    fresh: true,
    fig: f(n, n, 2 * n),
    tween: (t) => f(n, n, t >= 1 ? 2 * n : Math.floor(t * (2 * n + 0.6))),
    ms: 600 + 260 * n,
    why: why('本当に因数分解できる？', '見つけた組を、そのままかっこに入れれば、因数分解した形になる。', [{ lines: pairs.slice(0, 3).map(([u, v]) => ctr(`${quad(u + v, c)}=(x${sMx(u)})(x${sMx(v)})`)) }], 'どれか1つを展開して、もとにもどるか、たしかめてみよう。'),
    quiz: choose('□ にあてはまる整数は、ぜんぶで何個？', `$${ans.length}$ 個`, [
      ans.length !== n ? [`$${n}$ 個`, '符号を反対にした組も、かぞえよう'] : null,
      [`$${ans.length + 1}$ 個`, '同じ和になる組が、まざっていないかな？'],
      [`$${Math.max(1, ans.length - 1)}$ 個`, '見おとしている組がないか、表を見直そう'],
    ]),
  });
  return b.done({ answer: list, check: `たとえば □ が $${nMx(top)}$ のとき、\n$${quad(top, c)}=${facMx(factorOf(quad(top, c)))}$。\nちゃんと因数分解できる！`, doneGoal: '□ が、のこさず見つかった！' });
}

/* ==== まちがいさがし ==== */

type Verdict = 'ok' | 'half' | 'sum' | 'lost' | 'bad';
const VERDICT: Record<Verdict, string> = {
  ok: '合っている',
  half: 'まちがいではないが、まだ途中',
  sum: 'かけ算だけの形になっていない',
  lost: '前の数を、わって消してしまった',
  bad: 'まちがっている',
};
const T = (t: { c: Rat; m: Term['m'] }): Term => term1(t.c, t.m);

/** かっこの中が、まだ分けられるか。(x+1/2) のような分数や、x²+4 のような「分けられない式」は、もう終わり */
function canSplit(ts: readonly Term[]): boolean {
  try {
    const f = factorOf([...ts]);
    return f.fs.reduce((s, x) => s + x.n, 0) > 1 || Object.keys(f.m).length > 0 || (f.c.d === 1 && Math.abs(f.c.n) > 1);
  } catch (e) {
    if (!(e instanceof UserError)) throw e;
    return false;
  }
}
export function judgeChk(p: PChk): { v: Verdict; a: Term[]; z: Term[]; right: string; none: boolean } {
  const a = answerOf(p.its).map(T),
    z = answerOf(p.ans).map(T);
  if (!a.length || !z.length) throw new UserError('計算すると 0 になる式です。式を見直してください');
  /* 正しい答え。もう積の形の式は、断る */
  let right: string,
    none = false;
  try {
    const f = factorOf(p.its);
    right = facMx(f);
    none = f.fs.length === 1 && f.fs[0].n === 1 && f.c.n === 1 && f.c.d === 1 && !Object.keys(f.m).length;
  } catch (e) {
    if (!(e instanceof UserError)) throw e;
    throw new UserError(`もとの式について：${e.message}`);
  }
  if (!peq(norm(a), norm(z))) {
    const k = a.length === z.length && a.every((t) => z.some((u) => monoKey(u.m) === monoKey(t.m))) ? qdiv(a[0].c, z.find((u) => monoKey(u.m) === monoKey(a[0].m))!.c) : null;
    const lost = !!k && !qeq(k, Q(-1)) && a.every((t) => qeq(qdiv(t.c, z.find((u) => monoKey(u.m) === monoKey(t.m))!.c), k));
    return { v: lost ? 'lost' : 'bad', a, z, right, none };
  }
  if (p.ans.length > 1) return { v: none ? 'ok' : 'sum', a, z, right, none };
  /* 答えの中のかっこが、まだ分けられるか */
  const one = p.ans[0],
    more = one.k === 'p' && one.fs.some(canSplit);
  return { v: more ? 'half' : 'ok', a, z, right, none };
}
export function solveChk(p: PChk): KitSolution {
  const { v, a, z, right, none } = judgeChk(p),
    b = steps(),
    open = hasPar(p.ans),
    fig = (part: boolean, judge: boolean): ReturnType<typeof cmpFig> => cmpFig(a, z, part, judge);
  b.start([ctr(p.s), ctr(`"→"　${p.t}`)], {
    label: '問題の式と答え',
    goal: '答えを展開して、もとの式とくらべる',
    desc: '上がもとの式、下が、因数分解したという答え',
    fig: fig(false, false),
  });
  const zs = sumMx(z);
  if (open) {
    b.add(ctr(p.t), {
      label: '答えの式を取り出す',
      goal: '逆の計算で、たしかめる',
      desc: '因数分解の逆は、展開。答えを展開して、もとの式にもどるかを見る',
      fresh: true,
      why: why(
        'なぜ、展開すればたしかめられるの？',
        '因数分解と展開は、**逆の計算**だから。',
        [{ lines: [ctr('x^2+5x+6"　→　"(x+2)(x+3)'), ctr('(x+2)(x+3)"　→　"x^2+5x+6')], note: '正しければ、展開すると、かならずもとの式にもどる' }],
        'テストでも使えるたしかめ方。答えを書いたら、頭の中で展開してみよう。',
      ),
      quiz: choose('答えが合っているかを、たしかめるには？', '答えを**展開**して、もとの式とくらべる', [
        ['もとの式を、もう一度**展開**する', 'もとの式は、もうかっこのない形だよ'],
        ['かっこの中の数を**たす**', '式ぜんぶが同じになるかを、たしかめたいね'],
      ]),
    });
    new Multi(b, p.ans, { fold: '答えを展開する', goal: 'かっこをはずして、まとめる' }).run();
  }
  /* くらべる前に、展開した式を表に書き入れておく（「この答えは？」は、この表を見て考える） */
  b.add([ctr(sumMx(a)), ctr(zs)], {
    label: '上下にならべる',
    goal: '同じ種類の項を、たてにそろえる',
    desc: `${open ? '展開した式' : '答えの式'}を、表の下の段に書き入れる`,
    fresh: true,
    fig: fig(true, false),
  });
  const verdict = VERDICT[v],
    wrong = (['ok', 'half', 'sum', 'lost', 'bad'] as const).filter((x) => x !== v);
  const tip: Record<Verdict, string> = {
    ok: '表を見ると、ちがう項があるか、まだつづきがあるよ',
    half: v === 'ok' ? 'かっこの中は、もう公式の形になっていないよ' : v === 'sum' ? 'かっこの外に、たし算・ひき算が残っていないかな？' : '表で、もとの式と同じ式になっているかを見よう',
    sum: 'いちばん外がわが、かけ算だけかどうかを見よう',
    lost: v === 'bad' ? '項の数が、ぜんぶ同じ数でわられているかな？' : '表の2つの式は、どの項も同じだよ',
    bad: '表の1つ1つの項を、くらべてみよう',
  };
  const bad = a.filter((t) => !z.some((u) => monoKey(u.m) === monoKey(t.m) && qeq(u.c, t.c))),
    extra = z.filter((t) => !a.some((u) => monoKey(u.m) === monoKey(t.m)));
  const say =
    v === 'ok'
      ? 'どの項も同じ。かっこの中も、もう分けられない。だから、正しい答え'
      : v === 'half'
        ? 'どの項も同じなので、まちがいではない。でも、かっこの中がまだ因数分解できる'
        : v === 'sum'
          ? 'どの項も同じ。でも、たし算・ひき算が外に残っているので、因数分解とはいえない'
          : v === 'lost'
            ? 'どの項も、同じ数でわった形になっている。前に出した数を、書き忘れている'
            : [
                ...bad.slice(0, 1).map((t) => {
                  const u = z.find((w) => monoKey(w.m) === monoKey(t.m));
                  return u ? `$${sumMx([t])}$ のはずの項が、$${sumMx([u])}$ になっている` : `$${sumMx([t])}$ の項が、無くなっている`;
                }),
                ...extra.slice(0, 1).map((t) => `$${sumMx([t])}$ が、よけいに出ている`),
              ].join('。');
  b.add([ctr(sumMx(a)), ctr(`${v === 'bad' || v === 'lost' ? '≠' : '='}　${zs}`)], {
    label: 'もとの式とくらべる',
    goal: '項を1つずつ、くらべる',
    desc: say,
    fresh: true,
    fig: fig(true, true),
    why:
      v === 'half'
        ? why('途中で止めると、だめなの？', '「因数分解しなさい」は、**もう分けられない所まで**分けること。', [{ lines: [calc0('12'), calc('2×6'), calc('2×2×3')], note: '数を素数の積にするとき、$2×6$ で止めないのと同じ' }], '答えを書く前に、かっこの中をもう一度見よう。')
        : v === 'sum'
          ? why('かっこがあっても、だめなの？', '因数分解は、式**ぜんぶ**を1つのかけ算にすること。', [{ lines: [ctr('x(x+7)+10'), ctr('(x+2)(x+5)')], note: '上は、さいごに「＋10」が残っている。下は、かけ算だけ' }], 'さいごの計算が「たす」「ひく」なら、まだ因数分解できていないよ。')
          : v === 'lost'
            ? why('なぜ、わって消してはだめなの？', '式を数でわると、**ちがう式**になってしまうから。', [{ lines: [ctr('2x+6=2(x+3)'), ctr('2x+6≠x+3')], note: '$x=1$ を入れると、$2x+6=8$、$x+3=4$。値がちがう' }], '両辺をわってよいのは、＝でつながった**方程式**のとき。式だけのときは、数を前に残しておこう。')
            : why('どこで、まちがえやすいの？', '展開してくらべると、**どの項がちがうか**が分かる。', [{ fig: fig(true, true), note: v === 'ok' ? '緑のますは、同じ項' : '赤いますが、合っていない項' }], v === 'ok' ? '正しくても、かっこの中がまだ分けられないかも、見ておこう。' : 'はじめとおわりだけでなく、**まん中の項**もたしかめよう。'),
    quiz: choose('この答えは？', verdict, wrong.sort((x, y) => ['ok', 'bad', 'half', 'lost', 'sum'].indexOf(x) - ['ok', 'bad', 'half', 'lost', 'sum'].indexOf(y)).map((x): [string, string] => [VERDICT[x], x === 'bad' && (v === 'half' || v === 'sum') ? 'もとの式と、値は同じになっているよ' : x === 'bad' && v === 'ok' ? 'どの項も、同じになっているよ' : x === 'bad' ? '項の数が、ぜんぶ同じ数でわられているよ。何をしてしまったのかな？' : tip[x]])),
  });
  if (v === 'ok') return b.done({ answer: '合っている', check: `$${p.t}$ を展開すると、$${sumMx(z)}$。もとの式と同じで、もう分けられない！`, doneGoal: 'たしかめができた！' });
  if (none) {
    /* x²+4 のように、もとの式がもう分けられないとき */
    const N = new Factor(b, p.its as MItem[], { fig: true });
    b.add(ctr(p.s), { label: 'もとの式にもどる', goal: 'はじめから、順に考えなおす', desc: '①共通因数　②項の数　の順に見ていく', fresh: true, fig: N.fig() });
    N.run();
    return b.done({ answer: `${verdict}。$${right}$ は、これ以上因数分解できない`, check: N.check(), doneGoal: '分けられないことが分かった！' });
  }
  const wide = lineMinWidth(eq(p.s, right)) > 18,
    F = new Factor(b, p.its as MItem[], { fold: '正しく因数分解する', goal: '共通因数 → 公式 の順に、さいごまで', fig: true, ...(wide ? {} : { line: (m: string) => eq(p.s, m) }) });
  b.add(ctr(p.s), { label: 'もとの式にもどる', goal: 'はじめから、順に考えなおす', desc: '①共通因数　②項の数　の順に見ていく', fresh: true, fig: F.fig() });
  F.run();
  b.ask(
    chooseMul('正しく因数分解すると、どれ？', `$${right}$`, [
      v === 'bad' ? [`$${p.t}$`, 'さっき、展開したら、もとの式にもどらなかったね'] : v === 'lost' ? [`$${p.t}$`, '前の数が、なくなっているよ'] : null,
      ...facMistakes(factorOf(p.its)),
    ]),
  );
  return b.done({ answer: `${verdict}。正しくは $${right}$`, check: `$${right}$ を展開すると、\n$${sumMx(a)}$。\nもとの式にもどった！`, doneGoal: '正しい答えになおせた！' });
}
