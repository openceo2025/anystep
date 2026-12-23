/* 因数分解STEP：穴うめ。(x+a)(x+△) の形になる □（hole）と、2乗の形になる □（hsq）の解き方。 */
import { Q, qadd, qeq, qmul, qneg, type Rat } from '../../core/rational.ts';
import { AreaFig, BoxFig, fits } from '../../figure/areafig.ts';
import { termsOf } from '../../kit/algebra.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { calc, calc0, ctr, eq } from '../../kit/line.ts';
import { sqFig } from '../../kit/factors.ts';
import type { KitSolution, WhyBlock } from '../../kit/theme.ts';
import type { Scene } from '../../figure/scene.ts';
import { coefMx, nMx, nTxt, pMx, sMx } from '../../math/num.ts';
import { holeL, holeR, hsqMx, type PHole, type PHsq } from './core.ts';
import { holeFig, sqHoleFig, type HoleTxt, type SqTxt } from './figs.ts';

const $ = (q: Rat): string => `$${nMx(q)}$`;

export function solveHole(p: PHole): KitSolution {
  const { a, d, s, m } = p,
    prod = p.given === 'prod';
  const base: HoleTxt = { mid: prod ? '□' : nMx(s), last: prod ? nMx(m) : '□', a: nMx(a), d: '△' };
  const f = (o: Partial<HoleTxt>): Scene => holeFig({ ...base, ...o });
  const b = steps(),
    G = termsOf(`x${sMx(a)}`),
    H = termsOf(`x${sMx(d)}`),
    box = fits(G, H) && a.n > 0 && d.n > 0 && a.d === 1 && d.d === 1 ? new AreaFig(G, H).view() : new BoxFig(G, H).view();
  b.start(ctr(`${holeL(p)}=${holeR(p)}`), {
    label: '問題の式',
    goal: '左と右をくらべて、△ から順に求める',
    desc: '右のかっこを展開すると、左の式になる。まず △、つぎに □ を求める',
    fig: f({}),
  });
  b.add([ctr('x^2+(#c{a}+#d{b})x+#c{a}#d{b}=(x+#c{a})(x+#d{b})'), ctr(`#c{a}"→"#c{${nMx(a)}}"、　"#d{b}"→"#d{△}`)], {
    label: '公式とくらべる',
    goal: '和の所と、積の所を見つける',
    desc: `$x$ の係数は ${$(a)} と △ の**和**、数の項は**積**`,
    fresh: true,
    fig: f({ hot: prod ? 'last' : 'mid' }),
    why: why(
      'どこから考えればいいの？',
      `数が分かっている所から。この問題では、**${prod ? '数の項（積）' : 'x の係数（和）'}**が ${$(prod ? m : s)} と分かっている。`,
      [
        { lines: [calc0(`(x${sMx(a)})(x+△)`), calc(`x^2+△x${coefMx(a, 'x', false)}+${pMx(a)}×△`), calc(`x^2+(${nMx(a)}+△)x+${pMx(a)}×△`)], note: '展開すると、和と積が出てくる' },
        { text: '□ と △ の両方が入った所からは、まだ何も決まらない。△ だけの所をさがそう。' },
      ],
      '和と積を、取りちがえないように。',
    ),
    quiz: choose(`${prod ? '数の項' : '$x$ の係数'}の ${$(prod ? m : s)} は、どうやってできた数？`, `${$(a)} と △ の**${prod ? '積' : '和'}**`, [
      [`${$(a)} と △ の**${prod ? '和' : '積'}**`, prod ? '和になるのは、$x$ の係数のほうだよ' : '積になるのは、数の項のほうだよ'],
      [`${$(a)} と △ の**差**`, '公式の左がわを、もう一度見てみよう'],
      [`□ と同じ数`, '□ は、もう1つの所の数だよ'],
    ]),
  });
  b.group({
    label: '△ を求める',
    goal: prod ? `かけて ${nTxt(m)} になる数をさがす` : `たして ${nTxt(s)} になる数をさがす`,
    desc: prod ? `$${pMx(a)}×△=${nMx(m)}$ だから、わり算で求める` : `$${nMx(a)}+△=${nMx(s)}$ だから、ひき算で求める`,
    quiz: choose('△ にあてはまる数は？', $(d), [
      [$(qneg(d)), '符号も合うかな？ 式に入れて、たしかめてみよう'],
      [$(prod ? qadd(m, qneg(a)) : qmul(s, a)), prod ? '数の項は積だよ。逆の計算は、わり算' : '$x$ の係数は和だよ。逆の計算は、ひき算'],
      [$(prod ? qmul(m, a) : qadd(s, a)), prod ? '逆の計算は、わり算だよ' : '逆の計算は、ひき算だよ'],
      [$(qadd(d, Q(1))), '式に入れて、たしかめてみよう'],
    ]),
  });
  b.step(prod ? eq(`#c{${pMx(a)}}×#d{△}`, nMx(m)) : eq(`#c{${nMx(a)}}+#d{△}`, nMx(s)), {
    label: prod ? '積の式を立てる' : '和の式を立てる',
    desc: prod ? `数の項は積だから、${$(a)} と △ をかけると ${$(m)}` : `$x$ の係数は和だから、${$(a)} と △ をたすと ${$(s)}`,
    fresh: true,
    why: why(
      prod ? 'なぜ、わり算で求められるの？' : 'なぜ、ひき算で求められるの？',
      prod ? 'かけ算の**逆の計算**は、わり算。' : 'たし算の**逆の計算**は、ひき算。',
      [{ lines: prod ? [ctr('3×□=12'), ctr('□=12÷3=4')] : [ctr('3+□=8'), ctr('□=8-3=5')], note: '小さい数で考えると、分かりやすい' }],
      prod ? '負の数でわるときは、符号に気をつけよう。' : '負の数をひくときは、符号を変えてたす。',
    ),
  });
  b.step(eq('#d{△}', prod ? `${nMx(m)}÷${pMx(a)}` : `${nMx(s)}-${pMx(a)}`), { label: prod ? 'わり算になおす' : 'ひき算になおす', desc: prod ? 'かけ算の逆は、わり算' : 'たし算の逆は、ひき算' });
  b.step(eq('#d{△}', `#d{${nMx(d)}}`), { label: '△ を求める', desc: `△ は ${$(d)}`, fig: f({ d: nMx(d), hot: 'd' }) });
  const o = prod ? s : m;
  b.group({
    label: '□ を求める',
    goal: prod ? '2つの数の和を計算する' : '2つの数の積を計算する',
    desc: `□ は、${$(a)} と ${$(d)} の${prod ? '和' : '積'}`,
    quiz: choose('□ にあてはまる数は？', $(o), [
      [$(prod ? m : s), prod ? '$x$ の係数は、積ではなく和だよ' : '数の項は、和ではなく積だよ'],
      [$(qneg(o)), '符号を、もう一度たしかめよう'],
      [$(prod ? qadd(a, qneg(d)) : qadd(o, a)), 'もう一度、2つの数を見て計算しよう'],
    ]),
  });
  b.step(eq('□', prod ? `#c{${nMx(a)}}+#d{${pMx(d)}}` : `#c{${pMx(a)}}×#d{${pMx(d)}}`), { label: prod ? '和の式を立てる' : '積の式を立てる', desc: `${prod ? '$x$ の係数は、2つの数の和' : '数の項は、2つの数の積'}`, fresh: true });
  const done: Partial<HoleTxt> = prod ? { mid: nMx(s), d: nMx(d), hot: 'mid' } : { last: nMx(m), d: nMx(d), hot: 'last' };
  b.step(eq('□', nMx(o)), {
    label: '□ を求める',
    desc: `$${prod ? `${nMx(a)}+${pMx(d)}` : `${pMx(a)}×${pMx(d)}`}=${nMx(o)}$`,
    fig: f(done),
    why: why('合っているかを、たしかめるには？', '右の式を展開して、左の式と**同じになるか**を見る。', [{ fig: box, note: `$x$ のつくますを合わせると $${s.n ? coefMx(s, 'x', true) : '0'}$、角のますは $${nMx(m)}$` }], '符号をまちがえやすい所。展開して、たしかめよう。'),
  });
  const L = `x^2${s.n ? coefMx(s, 'x', false) : ''}${sMx(m)}`;
  b.add(ctr(`${L}=(x${sMx(a)})(x${sMx(d)})`), { label: '式を完成させる', goal: '求めた数を入れて、式をたしかめる', desc: '□ と △ に数を入れると、因数分解の式が完成する', fresh: true, fig: f({ mid: nMx(s), last: nMx(m), d: nMx(d) }) });
  return b.done({
    answer: `□ は ${$(o)}、△ は ${$(d)}`,
    check: `$(x${sMx(a)})(x${sMx(d)})$ を展開すると、\n$${L}$。\n左の式と、同じになった！`,
    doneGoal: '□ と △ が分かった！',
  });
}

export function solveHsq(p: PHsq): KitSolution {
  const { r, t, v } = p,
    mid = p.given === 'mid',
    neg = mid && v < 0,
    X = coefMx(Q(r), 'x', true),
    XP = r === 1 ? 'x' : `(${X})`,
    lead = coefMx(Q(r * r), 'x^2', true),
    two = 2 * r,
    midV = qmul(Q(two), t),
    last = qmul(t, t),
    b = steps();
  const t0: [string, string, string] = [lead, mid ? coefMx(Q(v), 'x', false) : '+□x', mid ? '+□' : `+${v}`],
    base: SqTxt = { t: t0, X: mid ? '○' : '○', Y: '△' };
  const f = (o: Partial<SqTxt>): Scene => sqHoleFig({ ...base, ...o });
  b.start(ctr(hsqMx(p)), {
    label: '問題の式',
    goal: '2乗の形とくらべて、□ を求める',
    desc: mid ? 'はじめの項とまん中の項から、おわりの □ を決める' : 'はじめの項とおわりの項から、まん中の □ を決める',
    fig: f({}),
  });
  b.add([ctr('#a{○^2}±2×#a{○}×#c{△}+#c{△^2}'), ctr('(#a{○}±#c{△})^2')], {
    label: '2乗の形を思い出す',
    goal: '3つの項の、きまりを見る',
    desc: 'はじめとおわりは**2乗**、まん中は、○と△の積の**2倍**',
    fresh: true,
    fig: f({ mid: '2×#a{○}×#c{△}' }),
    why: why(
      'なぜ、2乗の形はこうなるの？',
      '同じかっこを2回かけると、まん中に**同じ項が2つ**出てくるから。',
      [{ play: [0, 0.5, 1].map((z) => new AreaFig(termsOf('x+3'), termsOf('x+3'), { colPen: ['k', 'c'] }).view(z ? { join: z } : {})), note: 'たとえば $(x+3)^2$。$3x$ の長方形が2つと、角に $3^2=9$' }, { lines: [calc0('(x+3)^2'), calc('x^2+2×3x+3^2'), calc('x^2+6x+9')] }],
      'まん中は「2倍」、おわりは「2乗」。取りちがえないように。',
    ),
    quiz: choose(mid ? 'おわりの □ は、どんな数？' : 'まん中の □x は、どんな項？', mid ? '△ の**2乗**' : '○ と △ の積の**2倍**', mid ? [['△ の**2倍**', '2倍になるのは、まん中の項だよ'], ['まん中の数と**同じ数**', '2乗の公式を、もう一度見てみよう']] : [['○ と △ の**積**', '同じ項が、いくつ出てくるかな？'], ['○ と △ の**和**', '2乗の公式を、もう一度見てみよう']]),
  });
  b.add(ctr(`${lead}=#a{${XP}^2}`), {
    label: '○ を見つける',
    goal: 'はじめの項が、何の2乗かを見る',
    desc: `$${lead}$ は $#a{${X}}$ の2乗だから、○ は $#a{${X}}$`,
    fresh: true,
    fig: f({ X, mid: `2×#a{${X}}×#c{△}`, hot: 'X' }),
    ...(r > 1
      ? {
          quiz: choose('○ にあたるものは？', `$${X}$`, [
            [`$${lead.replace('^2', '')}$`, `$${r * r}$ も、何かの2乗になっているよ`],
            ['$x$', '前の数も、いっしょに考えよう'],
            [`$${lead}$`, '2乗する**前**のものを見つけよう'],
          ]),
        }
      : {}),
  });
  if (mid) {
    b.group({
      label: '△ を求める',
      goal: 'まん中の項から、△ を決める',
      desc: `まん中の $${Math.abs(v)}$ は、$2×${r === 1 ? '' : `${r}×`}△$ のこと。$△=${nMx(t)}$`,
      quiz: choose('△ にあたる数は？', $(t), [
        [$(Q(Math.abs(v))), 'まん中の数は、△ の**2倍**が入っているよ'],
        r > 1 ? [$(Q(Math.abs(v), 2)), `○ が $${X}$ だから、$${r}$ もかかっているよ`] : [$(Q(2 * Math.abs(v))), '2倍ではなく、2でわろう'],
        [$(qadd(t, Q(1))), `2倍して、まん中の数になるか、たしかめよう`],
      ]),
    });
    b.step(eq(`2×${r === 1 ? '' : `#a{${r}}×`}#c{△}`, nMx(Q(Math.abs(v)))), {
      label: 'まん中の数をくらべる',
      desc: `$2×${X}×△$ の $x$ の係数が、$${Math.abs(v)}$ になる${neg ? '（− は、かっこの中の符号になる）' : ''}`,
      fresh: true,
      why: why('まん中から、△ が分かるのはなぜ？', `まん中は、同じ項が**2つ分**。だから、半分にする${r > 1 ? `。さらに、○ の $${r}$ でわる` : ''}。`, [{ lines: [calc0(`2×${X}×△`), calc(`${two}△x`)], note: `これが $${coefMx(Q(Math.abs(v)), 'x', true)}$ と同じになる` }], '先に2乗しないこと。まず △ を求めてから、2乗しよう。'),
    });
    b.step(eq('#c{△}', `${Math.abs(v)}÷${two}`), { label: `${two} でわる`, desc: `$${two}$ をかけた数の逆だから、$${two}$ でわる` });
    b.step(eq('#c{△}', `#c{${nMx(t)}}`), { label: '△ が分かる', desc: `△ は ${$(t)}`, fig: f({ X, Y: nMx(t), mid: `2×#a{${X}}×#c{${nMx(t)}}`, hot: 'Y' }) });
    b.group({
      label: '□ を求める',
      goal: '△ の2乗を計算する',
      desc: `□ は、${$(t)} の2乗`,
      quiz: choose('□ にあてはまる数は？', $(last), [
        [$(qmul(t, Q(2))), '2倍ではなく、2乗だよ'],
        [$(t), '△ を2回かけた数だよ'],
        [$(Q(v * v)), 'まん中の数をそのまま2乗しないよ。△ を2乗しよう'],
      ]),
    });
    b.step(eq('□', t.d === 1 ? `#c{${nMx(t)}}^2` : `(#c{${nMx(t)}})^2`), { label: '2乗の式を立てる', desc: 'おわりの数は、△ の2乗', fresh: true });
    const sq: SqTxt = { t: [lead, t0[1], `+${nMx(last)}`], X, Y: nMx(t), mid: `2×#a{${X}}×#c{${nMx(t)}}`, hot: 'box2' };
    b.step(eq('□', nMx(last)), { label: '□ を求める', desc: `$${pMx(t)}×${pMx(t)}=${nMx(last)}$`, fig: sqHoleFig(sq), why: whyCheck(r, t, neg) });
    const all = `${lead}${coefMx(Q(v), 'x', false)}+${nMx(last)}`,
      an = `(${X}${neg ? '-' : '+'}${nMx(t)})^2`;
    b.add(ctr(`${all}=${an}`), { label: '2乗の形にする', goal: '求めた数を入れて、因数分解してみる', desc: `まん中の符号が $${neg ? '-' : '+'}$ だから、かっこの中も $${neg ? '-' : '+'}$`, fresh: true, fig: sqHoleFig({ ...sq, hot: undefined, foot: `(#a{${X}}${neg ? '-' : '+'}#c{${nMx(t)}})^2` }) });
    return b.done({ answer: `□ は ${$(last)}`, check: `$${an}$ を展開すると、\n$${all}$。\nちゃんと、もとの式の形になった！`, doneGoal: '□ が分かった！' });
  }
  b.add(ctr(`${v}=#c{${nMx(t)}^2}`), {
    label: '△ を見つける',
    goal: 'おわりの項が、何の2乗かを見る',
    desc: `$${v}$ は $#c{${nMx(t)}}$ の2乗だから、△ は $#c{${nMx(t)}}$`,
    fresh: true,
    fig: f({ X, Y: nMx(t), mid: `2×#a{${X}}×#c{${nMx(t)}}`, hot: 'Y' }),
    why: why('何の2乗かは、どうさがすの？', '同じ数を2回かけた数を、小さいほうから思い出してみよう。', [{ lines: [ctr('2^2=4　3^2=9　4^2=16　5^2=25'), ctr('6^2=36　7^2=49　8^2=64　9^2=81')] }], '$2$ でわるのではないよ。2回かけて、その数になるものをさがそう。'),
    quiz: choose('△ にあたる数は？', $(t), [
      [$(Q(v, 2)), '半分ではなく、2回かけてこの数になるものだよ'],
      [$(Q(v)), '2乗する**前**の数を見つけよう'],
      [$(qadd(t, Q(1))), '2回かけて、たしかめてみよう'],
    ]),
  });
  b.group({
    label: '□ を求める',
    goal: '○ と △ の積を2倍する',
    desc: `$2×${X}×${nMx(t)}=${coefMx(midV, 'x', true)}$。まん中の符号は、＋ と − の両方がある`,
    quiz: choose('□ にあてはまる数は？', `$${nMx(midV)}$ と $${nMx(qneg(midV))}$`, [
      [`$${nMx(midV)}$ だけ`, 'まん中が − になる、2乗の形もあったね'],
      [`$${nMx(qmul(Q(r), t))}$ と $${nMx(qneg(qmul(Q(r), t)))}$`, '同じ項が2つ出るから、2倍を忘れずに'],
      [`$${nMx(last)}$ と $${nMx(qneg(last))}$`, 'まん中は、2乗ではなく、積の2倍だよ'],
    ]),
  });
  b.step(eq('□', `2×${r === 1 ? '' : `#a{${r}}×`}#c{${nMx(t)}}`), { label: '2倍の式を立てる', desc: `$2×${X}×${nMx(t)}$ の、$x$ の係数を計算する`, fresh: true });
  const g = (s: string, foot?: string): Scene => sqHoleFig({ t: [lead, s, `+${v}`], X, Y: nMx(t), mid: `2×#a{${X}}×#c{${nMx(t)}}`, ...(foot ? { foot } : { hot: 'box1' }) });
  b.step(eq('□', nMx(midV)), { label: '＋ のほうを求める', desc: `$2×${r === 1 ? '' : `${r}×`}${nMx(t)}=${nMx(midV)}$`, fig: g(`+${coefMx(midV, 'x', true)}`) });
  b.step(eq('□', `±${nMx(midV)}`), {
    label: '− のほうも考える',
    desc: `$(${X}-${nMx(t)})^2$ を展開すると、まん中は $-${coefMx(midV, 'x', true)}$。おわりは、同じ $+${v}$`,
    fig: g(`±${coefMx(midV, 'x', true)}`),
    why: why(
      'なぜ、答えが2つあるの？',
      '負の数を2回かけても、**正の数**になる。だから、おわりの数だけでは、＋か−かが決まらない。',
      [{ lines: [ctr(`(${X}+${nMx(t)})^2=${lead}+${coefMx(midV, 'x', true)}+${v}`), ctr(`(${X}-${nMx(t)})^2=${lead}-${coefMx(midV, 'x', true)}+${v}`)], note: 'どちらも、おわりは同じ数になる' }],
      '問題に「□ は正の数」と書いてあれば、＋ のほうだけを答えよう。',
    ),
  });
  b.add([ctr(`${lead}+${coefMx(midV, 'x', true)}+${v}=(${X}+${nMx(t)})^2`), ctr(`${lead}-${coefMx(midV, 'x', true)}+${v}=(${X}-${nMx(t)})^2`)], { label: '式を完成させる', goal: '求めた数を入れて、因数分解してみる', desc: 'どちらも、2乗の形に因数分解できる', fresh: true, fig: g(`±${coefMx(midV, 'x', true)}`, `(#a{${X}}±#c{${nMx(t)}})^2`) });
  return b.done({ answer: `□ は $${nMx(midV)}$ と $${nMx(qneg(midV))}$`, check: `$(${X}+${nMx(t)})^2$ も $(${X}-${nMx(t)})^2$ も、展開すると、はじめが $${lead}$、おわりが $${v}$ になる！`, doneGoal: '□ が分かった！' });
}
function whyCheck(r: number, t: Rat, neg: boolean): ReturnType<typeof why> {
  const X = termsOf(coefMx(Q(r), 'x', true))[0],
    Y = termsOf(nMx(t))[0],
    ts = termsOf(`${coefMx(Q(r * r), 'x^2', true)}${coefMx(qmul(Q((neg ? -2 : 2) * r), t), 'x', false)}+${nMx(qmul(t, t))}`);
  const bl: WhyBlock[] = [{ fig: sqFig({ X, Y, s: neg ? -1 : 1, ts }, 3), note: 'はじめ・まん中・おわりが、ぜんぶ合う' }];
  return why('なぜ、おわりは2乗なの？', '同じかっこを2回かけると、おわりの数は **△×△** になるから。', bl, qeq(t, Q(2)) ? '$2$ は、2倍しても2乗しても $4$。たまたま同じになるよ。' : 'まん中は2倍、おわりは2乗。ちがう数になるのが、ふつうだよ。');
}
