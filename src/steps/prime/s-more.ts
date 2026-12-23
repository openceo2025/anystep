/* 解き方（その4）：素数をえらぶ・何の2乗か・直方体と立方体。画面には依存しない。 */
import { choose as choose0, steps, why } from '../../kit/build.ts';
import { calc0, ctr, eq, type Line } from '../../kit/line.ts';
import type { KitSolution, Why } from '../../kit/theme.ts';
import { pairFig, treeFig } from './figs.ts';
import { boxFig, chipFig } from './figs3.ts';
import { andMx, clue, facMx, factor, flat, gcdAll, isPrime, lcmAll, listMx, nextPrime, pensFor, product, sameNum, testPrimes, type Fac } from './num.ts';
import { factorSteps } from './s-basic.ts';
import { rungSteps } from './s-div.ts';
import { decide } from './s-word.ts';
import { whyHalf, whyKeep } from './whys2.ts';
import { whyDivide, whyEven, whyOne, whyPrime, whyStop, whyTrap } from './whys.ts';

type Ng = [string, string];
const choose = (q: string, ok: string, ng: Parameters<typeof choose0>[2], good?: string) => choose0(q, ok, ng, good, sameNum);

/* ---- いくつかの数から、素数をえらぶ ---- */

export function solveSel(a: readonly number[]): KitSolution {
  const b = steps(),
    top = Math.max(...a),
    ts = testPrimes(top),
    cut = new Map<number, number>(),
    pens = pensFor([...new Set(a.filter((v) => v > 1 && !isPrime(v)).map((v) => factor(v)[0][0]))].sort((x, y) => x - y));
  const F = (now?: number, end: boolean = false) => chipFig(a, new Map(cut), { ...(now === undefined ? {} : { now }), end, pens });
  const list = a.filter(isPrime);
  b.start([], { label: 'ならんだ数を見る', desc: '素数でない数を、小さい素数の倍数から順に消していく', goal: '素数でない数を見つけて消す', fig: F(), why: whyPrime(12) });
  if (a.includes(1)) {
    cut.set(1, 1);
    b.add(ctr('"1 は素数ではない"'), {
      label: '1 を消す',
      goal: '素数ではない 1 を、先に消す',
      desc: '$1$ の約数は $1$ だけ。約数が2つないので、素数ではない',
      fig: F(1),
      why: whyOne(),
      quiz: choose('$1$ は、素数？', '素数ではない', [['素数', '素数は、約数がちょうど2つの数。$1$ の約数を書き出してみよう']]),
    });
  }
  for (const p of ts) {
    const left = a.filter((v) => !cut.has(v)),
      gone = left.filter((v) => v > p && v % p === 0);
    if (!gone.length) continue;
    for (const v of gone) cut.set(v, p);
    const stay = left.filter((v) => v % p).sort((x, y) => (isPrime(x) ? 1 : 0) - (isPrime(y) ? 1 : 0) || x - y);
    const lines: Line[] = gone.length <= 3 ? gone.map((v) => eq(`${v}`, `${p}×${v / p}`)) : [ctr(gone.join('"、"'))];
    b.add(lines, {
      label: `${p} の倍数を消す`,
      goal: `${p} でわれる数を消す`,
      desc: `${a.includes(p) ? `$${p}$ は素数だから残す。` : ''}${gone.length === 1 ? clue(gone[0], p) : `${listMx(gone)} は、$${p}$ でわりきれる`}`,
      fig: F(p),
      why: p === 2 ? whyKeep(2) : p <= 5 ? whyDivide(gone[0], p) : whyTrap(gone[0], p),
      quiz: choose(`$${p}$ より大きい $${p}$ の倍数は、どれ？`, listMx(gone), [
        ...stay.slice(0, 2).map((v): Ng => [listMx(a.filter((x) => gone.includes(x) || x === v)), `$${v}$ を見よう。${clue(v, p)}よ`]),
        ['1つもない', p > 5 ? '九九に出てこない数は、気づきにくいよ。わり算をしてみよう' : '1つずつ、わりきれるかをためしてみよう'],
        gone.length > 1 ? [`$${gone[0]}$ だけ`, 'ほかの数も、わりきれないかな'] : null,
      ]),
    });
  }
  const rest = Math.max(1, ...list),
    tp = testPrimes(rest),
    big = tp.length ? nextPrime(tp[tp.length - 1]) : 2;
  const trap = a.find((v) => v % 2 && v > 1 && !isPrime(v)),
    even = a.find((v) => v % 2 === 0 && v > 2);
  const mix = (v: number): string => listMx(a.filter((x) => isPrime(x) || x === v));
  b.add(list.length ? ctr(list.join('"、"')) : ctr('"素数は1つもない"'), {
    label: '残った数を答える',
    goal: '残った数が、素数かを確かめる',
    desc: list.length ? `${tp.length ? `$${big}×${big}=${big * big}$ は $${rest}$ をこえる。$${tp[tp.length - 1]}$ までの素数でわれなければ、` : 'どれも、約数が1とその数自身だけ。'}残った数は**素数**` : '1つも残らなかった。だから、この中に素数はない',
    fig: F(undefined, true),
    why: tp.length ? whyStop(rest, big) : whyOne(),
    quiz: choose('素数は、どれ？', list.length ? listMx(list) : '1つもない', [
      trap ? [mix(trap), `$${trap}$ は奇数だけれど、$${factor(trap)[0][0]}$ でわりきれたね`] : null,
      a.includes(1) ? [mix(1), '$1$ の約数は、いくつあったかな'] : null,
      list.includes(2) && list.length > 1 ? [listMx(list.filter((v) => v !== 2)), '$2$ は偶数だけれど、約数は $1$ と $2$ の2つだけだよ'] : null,
      even ? [mix(even), `$${even}$ は、$2$ でわりきれるよ`] : null,
      ['ぜんぶ', '消した数が、あったかな'],
    ]),
  });
  const out = a.filter((v) => v > 1 && !isPrime(v));
  return b.done({
    answer: list.length ? listMx(list) : 'この中に素数はない',
    check: out.length ? `ほかの数は、かけ算に分けられる。${out.slice(0, 4).map((v) => `$${v}=${factor(v)[0][0]}×${v / factor(v)[0][0]}$`).join('、')}。` : a.includes(1) ? '$1$ のほかは、どの素数でもわりきれない数だけ。' : 'どの数も、$1$ とその数自身のほかに約数がない。',
    doneGoal: list.length ? '素数が見つかった！' : '素数はないと分かった！',
  });
}

/* ---- 何の2乗か ---- */

export function solveRt(n: number, k: 2 | 3): KitSolution {
  const f = factor(n),
    pens = pensFor(f.map((x) => x[0])),
    odd = f.filter(([, e]) => e % k),
    ok = !odd.length,
    cond = k === 2 ? '偶数' : ' $3$ の倍数';
  const b = steps();
  b.start(ctr(`${n}=○^${k}`), { label: '求めること', desc: `同じ自然数 ○ を $${k}$ 回かけて、$${n}$ になるかを調べる`, goal: `${n} がどんな数の ${k}乗かを調べる`, fig: treeFig(n, flat(f), 0, pens) });
  factorSteps(b, n, pens, { goal: '素数のカードに分けて、枚数を見る' });
  b.add(ctr(`"指数："${f.map(([p, e]) => `#${pens(p)}{${p}"は"${e}}`).join('"、"')}`), {
    label: `${k}段にならべる`,
    goal: `同じ組を ${k} つ作れるかを見る`,
    desc: ok ? `どの指数も${cond}。同じ組が、$${k}$ つできる` : `${andMx(odd.map((x) => x[0]))} の指数が${cond}でない。同じ組を $${k}$ つ作れない`,
    fig: pairFig(f, k, 'x', 'slots', pens),
    why: whyEven(k, ok ? f.reduce((r, [p, e]) => r * p ** (e / k), 1) : 0),
    quiz: choose(`$${n}$ は、ある自然数の${k}乗といえる？`, ok ? `いえる。指数がぜんぶ${cond}` : `いえない。指数が${cond}でない素数がある`, [
      ok ? [`いえない。指数が${cond}でない素数がある`, '素数ごとに、指数をもう一度見よう'] : [`いえる。指数がぜんぶ${cond}`, '指数の無い素数は、指数が $1$ だよ'],
      n % k === 0 ? [`いえる。$${n}$ が${cond}だから`, 'もとの数ではなく、指数を見よう'] : k === 2 ? [`いえない。$${n}$ が奇数だから`, '$9=3^2$ のように、奇数でも2乗になる数があるよ。指数を見よう'] : null,
    ]),
  });
  const r = Math.round(n ** (1 / k));
  if (!ok) {
    const lo = r ** k > n ? r - 1 : r,
      pw = (v: number): string => `${v}^${k}=${v ** k}`;
    b.add(ctr(`"ある自然数の${k}乗ではない"`), {
      label: '結論を出す',
      goal: `${k}乗かどうかを答える`,
      desc: `同じ組を $${k}$ つ作れないから、$${n}$ は自然数の${k}乗ではない`,
      why: why(`ほかの方法でも、たしかめられる？`, `近い数の${k}乗で、はさんでみる。`, [{ lines: [ctr(pw(lo)), ctr(pw(lo + 1))], note: `$${n}$ は、この2つの間。$${lo}$ と $${lo + 1}$ の間に自然数はないから、${k}乗にならない` }]),
      quiz: choose('正しいのは？', `$${n}$ は、自然数の${k}乗ではない`, [[`$${n}$ は、$${lo}$ の${k}乗`, `$${lo}$ を $${k}$ 回かけると、$${lo ** k}$ だよ`], [`$${n}$ は、$${lo + 1}$ の${k}乗`, `$${lo + 1}$ を $${k}$ 回かけると、$${(lo + 1) ** k}$ だよ`]]),
    });
    return b.done({ answer: `$${n}$ は、ある自然数の${k}乗ではない`, check: `$${pw(lo)}$、$${pw(lo + 1)}$。$${n}$ は、この間にある。`, doneGoal: `${k}乗ではないと分かった！` });
  }
  const rf: Fac = f.map(([p, e]) => [p, e / k] as const),
    one = facMx(rf),
    flat1 = `${r}` === one;
  b.group({
    label: '1段分をかける',
    goal: '○ にあたる数を求める',
    desc: `1段分のカードをかけると $${r}$。$${n}=${r}^${k}$`,
    quiz: choose(`$${n}$ は、何の${k}乗？`, `$${r}$ の${k}乗`, [
      n / k !== r && n % k === 0 ? [`$${n / k}$ の${k}乗`, `$${k}$ でわるのではなく、同じ数を $${k}$ 回かけて $${n}$ になる数だよ`] : null,
      product(f.map((x) => x[0])) !== r ? [`$${product(f.map((x) => x[0]))}$ の${k}乗`, '1段に、同じ素数が何枚あるかも見よう'] : null,
      [`$${r + 2}$ の${k}乗`, '1段分のカードを、もう一度かけてみよう'],
      [`$${n}$ の${k}乗`, `$${n}$ は、${k}乗したあとの数だよ`],
    ]),
  });
  b.step(eq(`${n}`, `(${facMx(rf, pens)})^${k}`), { label: `${k}つの組に分ける`, desc: `指数を $${k}$ でわると、1段分になる`, fig: pairFig(f, k, 'x', 'root', pens), why: whyHalf(k) });
  if (!flat1) b.step(eq(`${n}`, `#c{${r}^${k}}`), { label: 'もとの数を計算する', desc: `1段分をかけて、$${one}=${r}$` });
  return b.done({ answer: `$${n}$ は、$${r}$ の${k}乗`, check: `$${Array(k).fill(r).join('×')}=${n}$。もとの数にもどる！`, doneGoal: `何の${k}乗かが分かった！` });
}

/* ---- 直方体と立方体 ---- */

const whyBox = (A: number, B: number, C: number, how: 'cut' | 'join'): Why =>
  how === 'cut'
    ? why('なぜ、公約数をさがすの？', '立方体は、たて・よこ・高さが**どれも同じ長さ**。その長さで、3つの辺がぜんぶわりきれないと、すき間やあまりが出る。', [
        { play: [boxFig(8, 12, 4, null), boxFig(8, 12, 4, { a: 2, b: 2, c: 2 }), boxFig(8, 12, 4, { a: 4, b: 4, c: 4 }, { hot: true })], note: '$8$、$12$、$4$ の例。$2$ でも $4$ でも、ぴったり分けられる。いちばん大きいのは $4$', ms: 1300 },
      ], '1つの辺だけわりきれても、だめ。3つとも見よう。')
    : why('なぜ、公倍数をさがすの？', `つみ重ねると、たては $${A}$ の倍数、よこは $${B}$ の倍数、高さは $${C}$ の倍数になる。立方体なら、**3つが等しい**＝公倍数。`, [
        { play: [boxFig(3, 2, 1, null, { frame: 6 }), boxFig(3, 6, 1, { a: 3, b: 2, c: 1 }, { frame: 6 }), boxFig(6, 6, 1, { a: 3, b: 2, c: 1 }, { frame: 6 }), boxFig(6, 6, 6, { a: 3, b: 2, c: 1 }, { hot: true })], note: 'たて $3$、よこ $2$、高さ $1$ の例。よこ、たて、高さの順に重ねていくと、1辺 $6$ の立方体になる', ms: 1300 },
      ], 'つみ重ねると、もとの直方体より大きくなる。だから、公約数ではないよ。');

export function solveBox(A: number, B: number, C: number, how: 'cut' | 'join'): KitSolution {
  const b = steps(),
    ds = [A, B, C],
    cut = how === 'cut',
    v = cut ? gcdAll(ds) : lcmAll(ds),
    [na, nb, nc] = ds.map((x) => (cut ? x / v : v / x)),
    N = na * nb * nc;
  const three = ds.map((x) => `$${x}$`).join('、');
  const goal = cut ? 'いちばん大きい立方体の1辺を求める' : 'いちばん小さい立方体の1辺を求める';
  b.start([], { label: '図に書く', desc: `たて $${A}'cm'$、よこ $${B}'cm'$、高さ $${C}'cm'$。${cut ? '同じ大きさの立方体に、すき間なく分ける' : '同じ向きに、すき間なくつみ重ねる'}`, goal, fig: boxFig(A, B, C, null, cut ? {} : { frame: v }) });
  decide(b, cut ? 'g' : 'l', {
    line: eq('"1辺"', `${ds.join('"と"')}"の${cut ? '公約数' : '公倍数'}"`),
    goal: '立方体の1辺が、どんな数かを考える',
    desc: cut ? `1辺の長さは、${three} をぜんぶわりきる数。いちばん大きくしたいから、最大公約数` : `1辺の長さは、${three} のどの倍数にもなる数。いちばん小さくしたいから、最小公倍数`,
    fig: boxFig(A, B, C, null, cut ? {} : { frame: v }),
    why: whyBox(A, B, C, how),
    no: cut ? 'それだと、もとの直方体より大きくなってしまうよ' : 'つみ重ねると、もとの直方体より大きくなるはずだよ',
  });
  rungSteps(b, ds, cut ? 'g' : 'l', { fold: true, goal: `3つの数の${cut ? '最大公約数' : '最小公倍数'}を求める` });
  const sum = cut ? { a: v, b: v, c: v } : { a: A, b: B, c: C },
    big: [number, number, number] = cut ? [A, B, C] : [v, v, v];
  b.add(eq('"1辺"', `#c{${v}'cm'}`), {
    label: '立方体にもどす',
    goal: '求めた数が、何の長さかを たしかめる',
    desc: cut ? `1辺 $${v}'cm'$ の立方体なら、どの辺もぴったり分けられる` : `たても、よこも、高さも $${v}'cm'$ で、立方体になる`,
    fig: boxFig(...big, sum, { hot: true }),
    quiz: choose(`$${v}$ は、何を表している？`, '立方体の1辺の長さ', [['立方体の体積', '体積は、1辺×1辺×1辺だよ'], [cut ? '立方体の個数' : '使った直方体の個数', '個数は、このあとで求めるよ']]),
  });
  const per = (x: number, m: number): string => (cut ? `${x}÷${v}=${m}` : `${v}÷${x}=${m}`);
  b.add([eq('"たて"', `${per(A, na)}"（個）"`), eq('"よこ"', `${per(B, nb)}"（個）"`), eq('"高さ"', `${per(C, nc)}"（個）"`), eq('"ぜんぶ"', `${na}×${nb}×${nc}=#c{${N}"（個）"}`)], {
    label: '個数を求める',
    goal: cut ? '立方体が何個できるかを求める' : '直方体を何個使ったかを求める',
    desc: `たてに $${na}$ 個、よこに $${nb}$ 個、高さに $${nc}$ 個。3つをかけて $${N}$ 個`,
    why: why('なぜ、3つをかけるの？', '1だんに「たて×よこ」こならび、それが**高さの分だけ**重なっているから。', [{ lines: [calc0(`"1だん："${na}×${nb}=${na * nb}"（個）"`), calc0(`"${nc}だん："${na * nb}×${nc}=${N}"（個）"`)] }], 'たてとよこだけだと、1だん分だよ。'),
    quiz: choose(cut ? '立方体は、ぜんぶで何個？' : '直方体は、ぜんぶで何個いる？', `$${na}×${nb}×${nc}=${N}$（個）`, [
      [`$${na}+${nb}+${nc}=${na + nb + nc}$（個）`, '1だんに何個ならび、それが何だん重なるかを考えよう'],
      [`$${na}×${nb}=${na * nb}$（個）`, 'それは、1だん分の個数だよ'],
      [`$${v}$ 個`, `$${v}$ は、1辺の長さだよ`],
      [`$${N + 1}$ 個`, 'かけ算を、もう一度見直そう'],
    ]),
  });
  return b.done({
    answer: cut ? `1辺 $${v}'cm'$ の立方体が $${N}$ 個` : `1辺 $${v}'cm'$ の立方体。直方体は $${N}$ 個`,
    check: `1辺を見直すと、${ds.map((x) => `$${cut ? `${x}÷${v}` : `${v}÷${x}`}$`).join('、')} は、どれもわりきれる。${cut ? `$${andList([na, nb, nc])}$ の3つに共通の約数は、もう $1$ だけ。` : ''}`,
    doneGoal: cut ? 'ぴったり分けられた！' : '立方体ができた！',
  });
}
const andList = (a: readonly number[]): string => a.join('"、"');
