/* 解き方（その1）：素因数分解・累乗の形・素数の判定・ふるい・倍数かどうか。画面には依存しない。 */
import { UserError } from '../../core/step.ts';
import { at, paper, PW } from '../../figure/chart.ts';
import { txt, type Scene } from '../../figure/scene.ts';
import { choose, steps, type Builder } from '../../kit/build.ts';
import { calc, calc0, ctr, eq, say, type Line } from '../../kit/line.ts';
import type { KitSolution } from '../../kit/theme.ts';
import { alignFig, card, group, pileEls, rowX, treeFig } from './figs.ts';
import { dotsFig, sieveFig, triesFig } from './figs2.ts';
import { andMx, clue, divisors, expOf, facMx, factor, flat, flatMx, isPrime, listMx, listShort, nextPrime, pensFor, powMx, primesOf, primesTo, product, skipText, testPrimes, type Fac, type Pens } from './num.ts';
import { whyFrom, whyKeep, whyMark, whyRest } from './whys2.ts';
import { whyDivide, whyLadder, whyMultiple, whyOne, whyPow, whyPrime, whySame, whySieve, whySieveStop, whyStop, whyTrap } from './whys.ts';

type Ng = [string, string];

/* ---- まちがえやすい素因数分解 ---- */

/** 素因数分解の、よくあるまちがい（多いものから順） */
export function facNg(n: number, f: Fac): Ng[] {
  const out: Ng[] = [];
  const val = (g: Fac): number => product(g.map(([p, e]) => p ** e));
  const [p, e] = f[0];
  if (flat(f).length >= 3) {
    const big = n / p;
    out.push([`$${p}×${big}$`, `$${big}$ は、まだ分けられるよ`]);
  }
  for (const [i, [q, k]] of f.entries()) {
    if (k > 1) {
      const g = f.map((x, j) => (j === i ? ([q, k - 1] as const) : x));
      out.push([`$${facMx(g)}$`, `かけてもどすと $${val(g)}$。$${q}$ の枚数を数えなおそう`]);
    }
  }
  if (f.length > 1 && f[0][1] !== f[1][1]) {
    const g = f.map((x, j) => (j === 0 ? ([p, f[1][1]] as const) : j === 1 ? ([x[0], e] as const) : x));
    out.push([`$${facMx(g)}$`, '指数を、とりちがえていないかな。素数ごとに枚数を数えよう']);
  }
  const g = f.map((x, j) => (j === f.length - 1 ? ([x[0], x[1] + 1] as const) : x));
  out.push([`$${facMx(g)}$`, `かけてもどすと $${val(g)}$。もとの数にならないよ`]);
  /* 2² と 2×2 は同じ数なので、まちがいとして出さない */
  if (f.length === 1 && p * e !== p ** e) out.push([`$${p}×${e}$`, `指数は、かけた個数。$${p}×${e}$ では $${p * e}$ になってしまうよ`]);
  return out;
}
/** 途中の式。落ちた素数は色つき、のこりは黒。長くなりすぎるときは、落ちた素数を指数でまとめる */
const midMx = (ps: readonly number[], i: number, pens: Pens): string => (i > 11 ? [facMx(group(ps.slice(0, i)), pens), i === ps.length - 1 ? `#${pens(ps[i])}{${ps[i]}}` : `${product(ps.slice(i))}`] : [...ps.slice(0, i).map((p) => `#${pens(p)}{${p}}`), i === ps.length - 1 ? `#${pens(ps[i])}{${ps[i]}}` : `${product(ps.slice(i))}`]).join('×');

/** ほかの問題のとちゅうで使う、素因数分解（1まとまり）。素因数の表を返す */
export function factorSteps(b: Builder, n: number, pens: Pens, o: { label?: string; goal: string; quiz?: boolean }): [number, number][] {
  const f = factor(n),
    ps = flat(f),
    N = ps.length;
  b.group({
    label: o.label ?? '素因数分解する',
    goal: o.goal,
    desc: N === 1 ? `$${n}$ は素数だから、これ以上分けられない` : `$${n}=${facMx(f, pens)}$`,
    ...(o.quiz !== false && N > 1 ? { quiz: choose(`$${n}$ を素因数分解すると、どれ？`, `$${facMx(f)}$`, facNg(n, f), '素数だけのかけ算になっているね') } : {}),
  });
  if (N === 1) {
    b.step(eq(`${n}`, `#${pens(n)}{${n}}`), { label: '素数だと気づく', desc: `$${n}$ は素数。そのまま使う`, fig: treeFig(n, ps, 0, pens), why: whyPrime(n) });
    return f;
  }
  for (let i = 1; i < N; i++) {
    const m = product(ps.slice(i - 1));
    b.step(eq(`${n}`, midMx(ps, i, pens)), {
      label: `${ps[i - 1]} でわる`,
      desc: `${ps[i - 2] === ps[i - 1] ? '' : skipText(ps[i - 2] ?? 1, ps[i - 1])}$${m}÷${ps[i - 1]}=${m / ps[i - 1]}$。$${m}$ を $${ps[i - 1]}×${m / ps[i - 1]}$ に分ける`,
      fig: treeFig(n, ps, i, pens),
      ...(i === 1 ? { why: whyLadder(n, ps, pens) } : i === N - 1 && N > 2 ? { why: whySame(n, pens) } : {}),
    });
  }
  const rep = f.some((x) => x[1] > 1);
  b.step(eq(`${n}`, facMx(f, pens)), {
    label: rep ? '指数でまとめる' : '素数を集める',
    desc: rep ? `同じ素数を重ねて、指数で書く` : `${listMx(ps)} は、どれも1枚ずつ`,
    fig: treeFig(n, ps, N - 1, pens, 'pile'),
  });
  return f;
}

/* ---- 素数かどうかを調べる ---- */

const DOTS = 120; // これより大きい数は、点では見えないので、表にする

function testRun(b: Builder, n: number): void {
  const ts = testPrimes(n),
    big = ts.length ? nextPrime(ts[ts.length - 1]) : 2,
    last = ts[ts.length - 1];
  const hit = ts.find((p) => n % p === 0);
  const fig = (tried: readonly number[]): Scene => (n <= DOTS ? dotsFig(n, tried.length ? tried[tried.length - 1] : 1) : triesFig(n, tried));
  b.add([...(last ? [ctr(`${last}×${last}=${last * last}${last * last === n ? '' : `<${n}`}`)] : []), ctr(`${big}×${big}=${big * big}>${n}`)], {
    label: 'どこまで調べるか',
    goal: 'どの素数まで ためせばよいかを決める',
    desc: ts.length ? `$${big}$ の2乗は $${n}$ をこえる。だから、${listShort(ts)} だけをためせばよい` : `いちばん小さい素数 $2$ の2乗も、$${n}$ をこえる。ためす素数は1つもない`,
    why: whyStop(n, big),
    fig: fig([]),
    quiz: choose(
      `$${n}$ が素数か調べる。どの素数まで ためす？`,
      last ? `$${last}$ まで` : '1つも ためさなくてよい',
      [
        n > 12 ? [`$${n - 1}$ まで ぜんぶ`, 'そんなにためさなくてもだいじょうぶ。2乗した数を見よう'] : null,
        ts.length > 1 ? [`$${ts[ts.length - 2]}$ まで`, `次の素数 $${last}$ の2乗は $${last * last}$。まだ $${n}$ をこえていないよ`] : null,
        [`$${last ? big : 2}$ まで`, `$${big}×${big}=${big * big}$ は $${n}$ をこえるよ`],
        [`$${nextPrime(big)}$ まで`, '2乗が、はじめて もとの数をこえる素数はどれかな'],
      ],
      '2乗がもとの数をこえたら、その先はためさなくてよい',
    ),
  });
  if (!ts.length) return;
  const run = hit ? ts.slice(0, ts.indexOf(hit) + 1) : ts;
  const opts = [2, 3, 5, 7, 11, 13].filter((p) => p !== hit && n !== p);
  b.group({
    label: '小さい素数から ためす',
    goal: `${ts.length > 1 ? '小さい素数から順に' : `${last} で`}、われるかをためす`,
    desc: hit ? `$${hit}$ でわりきれた。$${n}=${hit}×${n / hit}$` : 'どの素数でも、わりきれなかった',
    quiz: choose(
      `$${n}$ をわりきる素数は、どれ？`,
      hit ? `$${hit}$` : 'どれでも わりきれない',
      [...(hit ? [['どれでも わりきれない', '1つずつ、わり算してみよう。九九に出てこない数は、気づきにくいよ'] as Ng] : []), ...opts.filter((p) => !hit || n % p).sort((x, y) => (n % x) / x - (n % y) / y).map((p): Ng => [`$${p}$`, `${clue(n, p)}よ`])],
    ),
  });
  const solo = run.length <= 9 ? run.length : 6;
  run.slice(0, solo).forEach((p, i) => {
    const q = Math.floor(n / p),
      r = n % p;
    b.step(ctr(r ? `${n}÷${p}=${q}" あまり "#e{${r}}` : `${n}÷${p}=#c{${q}}`), { label: `${p} で ためす`, desc: clue(n, p), fig: fig(run.slice(0, i + 1)), ...(i < 2 || p === hit || i === 3 ? { why: p > 5 && !hit ? whyDivide(n, p) : n % p ? whyDivideNo(n, p) : whyDivide(n, p) } : {}) });
  });
  if (solo < run.length) {
    const rest = run.slice(solo),
      no = hit ? rest.slice(0, -1) : rest;
    if (no.length)
      b.step(ctr(no.length === 1 ? `${n}÷${no[0]}` : `${n}÷${no[0]}"、"…"、"${n}÷${no[no.length - 1]}`), {
        label: no.length === 1 ? `${no[0]} で ためす` : `${no[0]} から ${no[no.length - 1]}`,
        desc: `${listShort(no)} も同じようにためす。${no.length > 1 ? 'どれも' : ''}あまりが出て、わりきれない`,
        fig: fig(run.slice(0, solo + no.length)),
      });
    if (hit) b.step(ctr(`${n}÷${hit}=#c{${n / hit}}`), { label: `${hit} で ためす`, desc: clue(n, hit), fig: fig(run) });
  }
}
/** われないときも、見る所は同じ（文だけ「われない」に合わせる） */
const whyDivideNo = (n: number, p: number) => {
  const w = whyDivide(n, p);
  return p <= 5 ? { ...w, warn: `$${n}$ は、この決まりに当てはまらないから、$${p}$ ではわりきれない。` } : w;
};

export function solveIsp(n: number): KitSolution {
  const b = steps();
  if (n === 1) {
    b.start(ctr('1'), { label: '調べる数', desc: '$1$ の約数を考えよう', goal: '1 が素数かを調べる', fig: dotsFig(1, 1) });
    b.add(ctr('"1 の約数："1'), {
      label: '約数を書き出す',
      goal: '約数が2つあるかを見る',
      desc: '$1$ をわりきる自然数は、$1$ だけ。約数は1つしかない',
      why: whyOne(),
      quiz: choose('$1$ の約数は、いくつ？', '1つ', [['2つ', '「$1$ とその数自身」が、どちらも同じ $1$ だよ'], ['0', '$1÷1=1$ で、$1$ は自分をわりきるよ']]),
    });
    return b.done({ answer: '$1$ は素数ではない', check: '素数は、約数がちょうど2つの数。$2$ は約数が $1$ と $2$ だから素数、$1$ は約数が1つだから素数ではない。', doneGoal: '素数ではないと分かった！' });
  }
  const p = factor(n)[0][0],
    prime = p === n;
  b.start(ctr(`${n}`), { label: '調べる数', desc: `$${n}$ を、小さい素数で順にわってみる。1つでもわりきれたら、素数ではない`, goal: `${n} が素数かを調べる`, why: whyPrime(12), fig: n <= DOTS ? dotsFig(n, 1) : triesFig(n, []) });
  testRun(b, n);
  const big = testPrimes(n).length ? nextPrime(testPrimes(n).slice(-1)[0]) : 2;
  b.add(ctr(prime ? `${n}=1×${n}"  だけ"` : `${n}=#c{${p}×${n / p}}`), {
    label: '結論を出す',
    goal: '素数かどうかを答える',
    desc: prime ? `どの素数でもわれない。$${n}$ の約数は $1$ と $${n}$ だけだから、**素数**` : `$1$ と $${n}$ のほかに、$${p}$ という約数がある。だから、**素数ではない**`,
    fig: n <= DOTS ? dotsFig(n, prime ? 1 : p) : triesFig(n, prime ? testPrimes(n) : testPrimes(n).filter((q) => q <= p), false),
    why: prime ? whyOne() : whyTrap(n, p),
    quiz: prime
      ? choose(`$${n}$ が素数といえるわけは？`, big === 2 || n < 4 ? `約数が $1$ と $${n}$ だけだから` : `$${big}$ より小さい素数で われないから`, [n % 2 ? ['奇数だから', '$9$ や $15$ は奇数だけれど、素数ではないよ'] : ['偶数だから', '$4$ や $6$ は偶数だけれど、素数ではないよ'], n > 25 ? ['$2$ でも $3$ でも われないから', '$25$ や $35$ も、$2$ や $3$ でわれないけれど素数ではないよ'] : ['約数が1つだけだから', '$1$ と、その数自身の2つがあるよ']])
      : choose(`$${n}$ は素数？`, `素数ではない。$${p}$ でわれる`, [n % 2 ? ['素数。奇数だから', '奇数でも、$9=3×3$ のように分けられる数があるよ'] : ['素数。約数が多いから', '素数の約数は、ちょうど2つだよ'], [`素数。$${n}=1×${n}$ だから`, 'どんな数でも $1×$（その数）と書けるよ。ほかの分け方はないかな']]),
  });
  return b.done({
    answer: prime ? `$${n}$ は**素数**` : `$${n}$ は素数ではない（$${n}=${facMx(factor(n))}$）`,
    check: prime ? (n < 4 ? `$${n}$ をわりきる自然数は、$1$ と $${n}$ だけ。` : `$${n}$ の約数は $1$ と $${n}$ の2つだけ。$${big}×${big}=${big * big}$ が $${n}$ をこえるので、これより先は調べなくてよい。`) : `$${p}×${n / p}=${n}$。たしかに、$1$ と $${n}$ のほかの約数がある。約数は ${listShort(divisors(n), 8)}。`,
    doneGoal: prime ? '素数だと分かった！' : '素数ではないと分かった！',
  });
}

/* ---- 素因数分解 ---- */

export function solvePf(n: number): KitSolution {
  const f = factor(n),
    ps = flat(f),
    N = ps.length,
    pens = pensFor(f.map((x) => x[0]));
  const b = steps();
  if (N === 1) {
    b.start(calc0(`${n}`), { label: '分ける数', desc: `$${n}$ を分けられる素数があるか、小さい順にためす`, goal: `${n} を素数のかけ算に分ける`, why: whyPrime(n), fig: n <= DOTS ? dotsFig(n, 1) : triesFig(n, []) });
    testRun(b, n);
    b.add(ctr(`${n}`), {
      label: '素数だと分かる',
      goal: 'これ以上分けられるかを答える',
      desc: `どの素数でもわれないから、$${n}$ は素数。これ以上は分けられない`,
      fig: n <= DOTS ? dotsFig(n, 1) : triesFig(n, testPrimes(n), false),
      why: whyOne(),
      quiz: choose(`$${n}$ を素因数分解すると？`, `$${n}$ のまま（素数）`, [[`$1×${n}$`, '$1$ は素数ではないから、使わないよ'], [`$${n}^2$`, `$${n}^2$ は $${n}×${n}$ のことだよ`]]),
    });
    return b.done({ answer: `$${n}$（素数だから、これ以上分けられない）`, check: `$${n}$ の約数は、$1$ と $${n}$ だけ。$1×${n}$ と書いても、$1$ は素数ではないので、分けたことにならない。`, doneGoal: 'これ以上分けられない！' });
  }
  b.start(calc0(`${n}`), { label: '分ける数', desc: `$${n}$ を、素数だけのかけ算になるまで分けていく。小さい素数から順にためす`, goal: `${n} を素数だけのかけ算に分ける`, why: whyPrime(n), fig: treeFig(n, ps, 0, pens) });
  let i = 0;
  for (const [gi, [p, e]] of f.entries()) {
    const m = product(ps.slice(i)),
      times = Math.min(e, N - 1 - i);
    if (!times) break;
    const after = m / p ** times,
      isEnd = i + times === N - 1;
    const other = f.slice(gi + 1).map((x) => x[0]);
    b.group({
      label: times > 1 ? `${p} で われるだけわる` : `${p} でわる`,
      goal: gi === 0 ? '小さい素数から順に、われるかためす' : `のこりの ${m} を、さらに分ける`,
      desc: isEnd ? `$${after}$ は素数だから、ここで終わり` : `${times > 1 ? `$${p}$ で $${times}$ 回われた。` : ''}のこりは $${after}$`,
      quiz: choose(
        `$${m}$ をわりきる、いちばん小さい素数は？`,
        `$${p}$`,
        [
          m % 4 === 0 ? ['$4$', '$4=2×2$ だから、素数ではないよ'] : m % 9 === 0 ? ['$9$', '$9=3×3$ だから、素数ではないよ'] : null,
          ...other.map((q): Ng => [`$${q}$`, `$${q}$ でもわれるけれど、もっと小さい素数でわれないかな`]),
          ['$1$', '$1$ は素数ではないよ。$1$ でわっても、数が変わらない'],
          ...[2, 3, 5, 7].filter((q) => m % q).map((q): Ng => [`$${q}$`, `${clue(m, q)}よ`]),
        ],
        clue(m, p),
      ),
    });
    for (let t = 1; t <= times; t++) {
      i++;
      const v = product(ps.slice(i - 1)),
        q = v / p,
        fin = i === N - 1;
      b.step(calc(midMx(ps, i, pens)), {
        label: times > 1 ? `${p} でわる（${t}回め）` : `${p} でわる`,
        desc: `${t === 1 ? skipText(gi ? f[gi - 1][0] : 1, p) : ''}$${v}÷${p}=${q}$。$${v}$ を $${p}×${q}$ に分ける${fin ? `。$${q}$ も素数だから、もう分けられない` : ''}`,
        fig: treeFig(n, ps, i, pens),
        ...(t === 1 ? { why: whyDivide(v, p) } : fin ? { why: whyLadder(n, ps, pens, true) } : {}),
      });
    }
  }
  const rep = f.some((x) => x[1] > 1);
  b.group({
    label: rep ? '指数を使って書く' : '素数を集める',
    goal: rep ? '同じ素数を、指数でまとめる' : '素数だけになったかを たしかめる',
    desc: rep ? `同じ素数の枚数を、指数で書く。$${n}=${facMx(f, pens)}$` : `${listMx(ps)} は、どれも素数。1枚ずつなので、このままでよい`,
    quiz: rep
      ? choose(N > 7 ? '指数を使って書くと、どれ？' : `$${flatMx(ps)}$ を、指数で書くと？`, `$${facMx(f)}$`, [
          ...f.filter((x) => x[1] > 1 && x[1] !== x[0]).slice(0, 1).map(([p, e]): Ng => [`$${f.map((x) => (x[0] === p ? `${p}×${e}` : powMx(x[0], x[1]))).join('×')}$`, `$${p}×${e}$ は $${p * e}$。$${p}$ を $${e}$ 回かけた形とは、ちがうよ`]),
          ...f.filter((x) => x[1] > 1).slice(0, 1).map(([p, e]): Ng => [`$${[`${p ** e}`, ...f.filter((x) => x[0] !== p).map((x) => powMx(x[0], x[1]))].join('×')}$`, `$${p ** e}$ は素数ではないよ。素数だけのかけ算にしよう`]),
          ...facNg(n, f).slice(1),
        ])
      : choose('答えの書き方で、正しいのは？', `$${flatMx(ps)}$`, [[`$${ps.join('"、"')}$`, 'ならべるだけでは、もとの数にならないよ。かけ算の形で書こう'], [`$1×${flatMx(ps)}$`, '$1$ は素数ではないから、書かないよ'], [`$${ps.join('+')}$`, `たすと $${ps.reduce((x, y) => x + y, 0)}$。もとの数にならないよ`]]),
  });
  b.step([], { label: '素数を下に集める', desc: '枝の先に残った素数を、下に集める', fig: treeFig(n, ps, N - 1, pens, 'tray'), why: whySame(n, pens) });
  if (rep) {
    const [p, e] = f.find((x) => x[1] > 1)!;
    b.step(calc(facMx(f, pens)), { label: '同じ素数を重ねる', desc: `$${p}$ は $${e}$ 枚だから $${p}^${e < 10 ? e : `{${e}}`}$。1枚だけの素数は、そのまま書く`.replace(f.some((x) => x[1] === 1) ? '' : '。1枚だけの素数は、そのまま書く', ''), fig: treeFig(n, ps, N - 1, pens, 'pile'), why: whyPow(p, e) });
  }
  const vs = f.map(([p, e]) => `${p ** e}`);
  return b.done({
    answer: `$${n}=${facMx(f)}$`,
    check: f.length > 1 ? `かけてもどすと、$${vs.join('×')}=${n}$。もとの数にもどる！` : N <= 8 ? `$${ps[0]}$ を $${N}$ 回かけると、$${flatMx(ps)}=${n}$。もとの数にもどる！` : `$${ps[0]}$ を $${N}$ 回かけると $${n}$。もとの数にもどる！`,
    doneGoal: '素数だけのかけ算になった！',
  });
}

/* ---- 同じ数の積を、累乗の形で ---- */

export function readPow(s: string): number[] {
  const parts = s.split('×');
  if (parts.length < 2 || parts.some((x) => !/^\d+$/.test(x))) throw new UserError('2×2×3 のように、自然数を × でつないで入れてください');
  const a = parts.map(Number);
  if (a.some((x) => x < 2 || x > 99)) throw new UserError('かける数は、2 から 99 までの自然数にしてください');
  if (a.length > 10) throw new UserError('かける数は、10個までにしてください');
  return a;
}
export function solvePow(ps: readonly number[]): KitSolution {
  const f = group([...ps].sort((a, b) => a - b)),
    sorted = flat(f),
    pens = pensFor(f.map((x) => x[0])),
    N = ps.length;
  /* 打った順のカードが、小さい順の場所へすべって動くように、id は「小さい順で何番めか」にする */
  const order = ps.map((v, i) => ({ v, i })).sort((a, b) => a.v - b.v || a.i - b.i);
  const line = (a: readonly { v: number; id: number }[]): Scene => {
    const r = rowX(
      a.map((x) => x.v),
      PW / 2,
      320,
    );
    return paper([...a.flatMap((x, i) => card(`c${x.id}`, x.v, r.x[i], 34, pens(x.v), { r: r.r }))], 74, `数のカード ${a.map((x) => x.v).join('、')}`);
  };
  const first = line(ps.map((v, i) => ({ v, id: order.findIndex((o) => o.i === i) }))),
    second = line(sorted.map((v, i) => ({ v, id: i })));
  const mixed = ps.some((v, i) => v !== sorted[i]);
  const b = steps();
  b.start(calc0(flatMx(ps, pens)), { label: '問題の式', desc: '同じ数が何回かけられているかを数えて、短く書く', goal: '累乗の形で書く', fig: first });
  if (mixed)
    b.add(calc(flatMx(sorted, pens)), {
      label: '同じ数をとなりに',
      goal: '同じ数を集めて、数えやすくする',
      desc: 'かけ算は、順番を入れかえても答えが同じ。同じ数をとなりにならべる',
      fig: second,
      why: { title: 'かけ算の順番は、変えていいの？', rule: 'かけ算だけの式は、**順番を入れかえても答えが同じ**。', blocks: [{ lines: [calc0('2×5×2=20'), calc0('2×2×5=20')] }, { text: 'だから、同じ数どうしを、となりに集めてよい。' }] },
    });
  const [p, e] = [...f].sort((x, y) => y[1] - x[1])[0];
  b.add(calc(facMx(f, pens)), {
    label: '指数で書く',
    goal: 'かけた個数を、右上に小さく書く',
    desc: e > 1 ? `$${p}$ は $${e}$ 個かけているから $${p}^${e < 10 ? e : `{${e}}`}$` : '同じ数がないので、このままでよい',
    fig: paper([...pileEls(f, PW / 2, 34, pens), txt('nt', at(PW / 2, 66), f.map(([q, k]) => `"${q} が ${k}個"`).slice(0, 4).join('  "、"  '), { size: 13, pen: 'g' })], 76, `同じ数のカードを重ねた図。${facMx(f)}`),
    why: whyPow(p, e),
    quiz: choose('累乗の形で書くと、どれ？', `$${facMx(f)}$`, [
      e > 1 && e !== p ? [`$${f.map((x) => (x[0] === p ? `${p}×${e}` : powMx(x[0], x[1]))).join('×')}$`, `$${p}×${e}$ は、$${p}$ を $${e}$ 個**たした**数だよ`] : null,
      e > 1 && e ** p !== p ** e ? [`$${f.map((x) => (x[0] === p ? `${e}^${p}` : powMx(x[0], x[1]))).join('×')}$`, '下に大きく書くのが、かける数。右上に小さく書くのが、個数だよ'] : null,
      ...facNg(product(ps), f).slice(1),
      [`$${f.map((x) => powMx(x[0], x[1])).join('+')}$`, 'かけ算の式だから、× でつなごう'],
      [`$(${f.map((x) => x[0]).join('×')})^${N < 10 ? N : `{${N}}`}$`, `$${f.map((x) => x[0]).join('$ や $')}$ が、それぞれ何個あるかを数えよう`],
    ]),
  });
  return b.done({ answer: `$${facMx(f)}$`, check: `指数をたすと $${f.map((x) => x[1]).join('+')}${f.length > 1 ? `=${N}` : ''}$。もとの式の、かける数の個数 $${N}$ と同じ。${product(ps) < 1e6 ? `計算すると $${product(ps)}$ になる。` : ''}`, doneGoal: '短く書けた！' });
}

/* ---- ふるい ---- */

export function solveSieve(a: number, z: number): KitSolution {
  const b = steps();
  const list = primesTo(z).filter((p) => p >= a),
    ts = testPrimes(z),
    pens = pensFor(ts.slice(0, 7));
  const cut = new Map<number, number>();
  const F = (now?: number, end: boolean = false, keep: readonly number[] = []): Scene => sieveFig(a, z, new Map(cut), { ...(now === undefined ? {} : { now }), end, keep, pens });
  b.start([], { label: '数の表を書く', desc: `$${a}$ から $${z}$ までの数をならべて、素数でない数を消していく`, goal: '素数でない数を、順に消していく', fig: F(), why: whySieve() });
  if (a === 1) {
    cut.set(1, 1);
    b.add(ctr('"1 は素数ではない"'), {
      label: '1 を消す',
      goal: '素数ではない 1 を、先に消す',
      desc: '$1$ の約数は $1$ だけ。約数が2つないので、素数ではない',
      fig: F(1),
      why: whyOne(),
      quiz: choose('はじめに消すのは、どの数？', '$1$', [['$2$', '$2$ の約数は $1$ と $2$。ちょうど2つあるから、素数だよ'], ['$3$', '$3$ の約数は $1$ と $3$。ちょうど2つあるから、素数だよ']]),
    });
  }
  const seen: number[] = [];
  for (const p of ts) {
    const gone: number[] = [];
    for (let v = Math.max(2 * p, Math.ceil(a / p) * p); v <= z; v += p)
      if (!cut.has(v)) {
        cut.set(v, p);
        gone.push(v);
      }
    if (p >= a) seen.push(p);
    const left = Array.from({ length: z - a + 1 }, (_, i) => a + i).filter((v) => !cut.has(v) || gone.includes(v));
    const wrong = left.find((v) => v % p && isPrime(v)),
      odd = left.find((v) => v % p && !isPrime(v));
    b.add(ctr(gone.length ? (gone.length > 5 ? `${gone.slice(0, 4).join('"、"')}"、"…"、"${gone[gone.length - 1]}` : gone.join('"、"')) : '"新しく消える数はない"'), {
      label: `${p} の倍数を消す`,
      goal: `${p} でわれる数を消す`,
      desc: `${p >= a ? `$${p}$ は素数だから残す。` : ''}${gone.length ? `$${p}$ より大きい $${p}$ の倍数を消す。新しく消えたのは $${gone.length}$ 個` : `$${p}$ の倍数は、もうぜんぶ消えている`}`,
      fig: F(p, false, seen),
      ...(p >= a && p === 2 ? { why: whyKeep(2) } : a === 1 && (p === 3 || p === 7) ? { why: whyFrom(p) } : a === 1 && p === 5 ? { why: whyMark(5) } : p === ts[0] ? { why: whySieve() } : a > 1 && (p === 3 || p === 5) ? { why: whyMark(p) } : a > 1 && p > 5 && p <= 13 ? { why: whyFrom(p) } : {}),
      quiz:
        p >= a && p === 2
          ? choose(`$${p}$ の倍数を消すとき、$${p}$ は？`, `$${p}$ は残す`, [[`$${p}$ も消す`, `$${p}$ の約数は $1$ と $${p}$ だけ。$${p}$ は素数だよ`]], `$${p}$ は素数。消すのは、$${p}$ より大きい倍数だけ`)
          : gone.length
            ? choose(`$${p}$ の倍数で、まだ残っているのは？`, `$${gone[0]}$`, [wrong ? [`$${wrong}$`, `$${wrong}$ は、$${p}$ でわりきれないよ`] : null, odd ? [`$${odd}$`, `$${odd}$ は、$${p}$ ではわりきれないよ`] : null, a === 1 ? ['$1$', '$1$ は、さいしょに消した数だよ'] : null, cut.size > gone.length + 1 ? [`$${[...cut.keys()].find((v) => v > 1 && !gone.includes(v))!}$`, 'もう消えている数だよ'] : null], `$${gone[0]}=${p}×${gone[0] / p}$`)
            : [],
    });
  }
  const chunks: Line[] = [];
  for (let i = 0; i < Math.min(list.length, 24); i += 8) chunks.push(ctr(list.slice(i, i + 8).join('"、"')));
  const p0 = ts[ts.length - 1] ?? 1,
    q = ts.length ? nextPrime(p0) : 2;
  const fake = [51, 57, 87, 91, 9, 15, 21, 27, 33, 39, 49, 1].concat(Array.from({ length: z - a + 1 }, (_, i) => a + i)).find((v) => v >= a && v <= z && !isPrime(v));
  b.add(list.length ? chunks : ctr('"素数は1つもない"'), {
    label: '残った数を書き出す',
    goal: '消えずに残った数＝素数を答える',
    desc: `次の素数 $${q}$ は、$${q}×${q}=${q * q}$ が $${z}$ をこえる。もう消える数はない。${list.length ? `残った $${list.length}$ この数が素数` : 'ぜんぶ消えたので、素数は無い'}`,
    fig: F(undefined, true),
    why: ts.length ? whySieveStop(z, p0) : whyOne(),
    quiz: choose(
      '残った数について、正しいのは？',
      list.length ? '残った数は、ぜんぶ素数' : 'この中に素数はない',
      [
        [`まだ $${q}$ の倍数を消す`, `$${q}×${q}=${q * q}$ は表の外。それより小さい倍数は、もう消えているよ`],
        list.length > 1 ? [`$${list[list.length - 1]}$ だけが素数`, '消えなかった数は、どの素数でもわれない数だよ'] : list.length ? ['残った数も、素数ではない', '消えなかった数は、どの素数でもわれない数だよ'] : ['いちばん大きい数は素数', 'ぜんぶ、何かの倍数として消えているよ'],
      ],
      fake ? `$${fake}$ は、${fake === 1 ? '約数が1つだから' : `$${factor(fake)[0][0]}$ でわれるから`}消えたね` : undefined,
    ),
  });
  return b.done({
    answer: list.length ? `${listMx(list)}（$${list.length}$ 個）` : `$${a}$ から $${z}$ までに、素数はない`,
    check: fake && fake > 1 ? `まちがえやすい数を見直そう。$${fake}=${facMx(factor(fake))}$ だから、$${fake}$ は素数ではない。` : '残った数を、$2$ や $3$ でわってみよう。どれも、わりきれない。',
    doneGoal: list.length ? '素数が見つかった！' : '素数はないと分かった！',
  });
}

/* ---- 倍数かどうか ---- */

export function solveMul(a: number, d: number): KitSolution {
  const fa = factor(a),
    fd = factor(d),
    ps = primesOf([fd, fa]),
    pens = pensFor(ps),
    ok = a % d === 0;
  const rows = [
    { name: `${a}`, f: fa },
    { name: `${d}`, f: fd },
  ];
  const b = steps();
  b.start(ctr(`${a}"  は  "${d}"  の倍数？"`), { label: '調べること', desc: `わり算をしなくても、素因数をくらべれば分かる`, goal: `${a} が ${d} の倍数かを調べる`, fig: alignFig(rows, ps, pens, { show: 0 }) });
  b.group({
    label: '素因数分解する',
    goal: '2つの数を、素数のかけ算にする',
    desc: `$${a}=${facMx(fa, pens)}$、$${d}=${facMx(fd, pens)}$`,
    quiz: choose(`$${a}$ を素因数分解すると、どれ？`, `$${facMx(fa)}$`, facNg(a, fa)),
  });
  b.step(eq(`${a}`, facMx(fa, pens)), { label: `${a} を分ける`, desc: fa.length === 1 && fa[0][1] === 1 ? `$${a}$ は素数` : `$${a}$ を小さい素数から順にわっていく`, fig: alignFig(rows, ps, pens, { show: 1 }), ...(flat(fa).length > 1 ? { why: whyLadder(a, flat(fa), pens) } : { why: whyPrime(a) }) });
  b.step(eq(`${d}`, facMx(fd, pens)), { label: `${d} を分ける`, desc: fd.length === 1 && fd[0][1] === 1 ? `$${d}$ は素数` : `$${d}$ も素数のかけ算にする`, fig: alignFig(rows, ps, pens, { show: 2 }) });
  const lackP = fd.find(([p, e]) => expOf(fa, p) < e);
  b.group({
    label: '枚数をくらべる',
    goal: `${d} の素数が、${a} にそろっているかを見る`,
    desc: ok ? `$${d}$ に必要な素数が、$${a}$ の中にぜんぶそろっている` : `$${lackP![0]}$ が $${lackP![1]}$ 枚いるのに、$${a}$ には $${expOf(fa, lackP![0])}$ 枚しかない`,
    quiz: choose(
      `$${d}$ の倍数なら、何がそろっている？`,
      `$${facMx(fd)}$ が ぜんぶ`,
      [
        fd.length > 1 ? [`$${powMx(fd[0][0], fd[0][1])}$ だけ`, `$${powMx(fd[0][0], fd[0][1])}$ だけでは、$${fd[0][0] ** fd[0][1]}$ の倍数としか いえないよ`] : null,
        fd.some((x) => x[1] > 1) ? [`${fd.map((x) => `$${x[0]}$`).join(' と ')} が1枚ずつ`, '同じ素数が何枚いるかも、数えよう'] : null,
        ['同じ指数', `$${d}$ より多くふくんでいても、倍数だよ`],
      ],
    ),
  });
  for (const [p, e] of fd) {
    const has = expOf(fa, p);
    b.step(ctr(`#${pens(p)}{${p}}"：必要 ${e}枚、ある ${has}枚"`), { label: `${p} の枚数を見る`, desc: has >= e ? `$${p}$ は $${e}$ 枚必要。$${a}$ には $${has}$ 枚あるから、足りている` : `$${p}$ は $${e}$ 枚必要。$${a}$ には $${has}$ 枚しかないから、足りない`, fig: alignFig(rows, ps, pens, { hot: ps.indexOf(p) }), ...(p === fd[0][0] ? { why: whyMultiple(a, d, fa, fd) } : {}) });
    if (has < e) break;
  }
  const q = Math.floor(a / d);
  b.add(ctr(ok ? `${a}=${d}×${a / d}` : `${a}=${d}×${q}+${a % d}`), {
    label: '結論を出す',
    goal: '倍数かどうかを答える',
    desc: ok ? `のこりの素数をかけると $${a / d}$。$${a}=${d}×${a / d}$ と書けるから、倍数` : `$${d}×□$ の形に書けない。わると $${a % d}$ あまるから、倍数ではない`,
    fig: alignFig(rows, ps, pens, { done: ok ? `${a}=${d}×${a / d}` : `${d}"の倍数ではない"` }),
    why: whyRest(a, d, fa, fd),
    quiz: choose(`$${a}$ は、$${d}$ の倍数？`, ok ? '倍数' : '倍数ではない', [ok ? ['倍数ではない', '必要な素数が、そろっているかを見なおそう'] : ['倍数', '足りない素数がなかったかな']]),
  });
  return b.done({ answer: ok ? `$${a}$ は $${d}$ の倍数（$${a}=${d}×${a / d}$）` : `$${a}$ は $${d}$ の倍数ではない`, check: ok ? `わり算をすると、$${a}÷${d}=${a / d}$ で、わりきれる。` : `わり算をすると、$${a}÷${d}$ は $${q}$ あまり $${a % d}$。わりきれない。`, doneGoal: ok ? '倍数だと分かった！' : '倍数ではないと分かった！' });
}
export { andMx, say };
