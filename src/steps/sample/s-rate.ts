/* 割合から推定する型。
 *   rat   全体 N 個から n 個を取り出したら、k 個が目あてのものだった
 *   tv    視聴率（標本での割合を百分率にして、全体の世帯数へ）
 *   reps  取り出してもどす、を何回かくり返した平均から
 *   vote  開票速報（一部の票だけで、当選確実と言えるか） */
import { Q, gcd, qdiv, qmul, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { type El, type Scene, txt, seg } from '../../figure/scene.ts';
import { choose, steps, tsu, why, type Builder } from '../../kit/build.ts';
import { ctr, eq, say } from '../../kit/line.ts';
import { until } from '../../kit/rng.ts';
import type { Why } from '../../kit/theme.ts';
import { chooseVal } from '../../kit/value.ts';
import { rList, rOpt, vals } from '../../kit/vals.ts';
import { fixed } from '../../math/num.ts';
import { askNum, askProp, checkPart, nd, near, num, q1, rCount, rHit, roundTo, short, wd, type Word } from './base.ts';
import { at, bell, boxAt, drawN, em, fitSize, paper, pot, PW, share, sheet, spread, strips, type Bar, type PotO, type Shape } from './figs.ts';
import { checkTimes, PLACE, ROUND, roundAsk, roundStep, solveProp, unitOf, type Round } from './prop.ts';
import { whyAbout, whyAll, whyBig, whyRandom, whyRatio } from './whys.ts';

/* ---- 場面 ---- */

export interface Thing {
  t: string;
  /** 母集団の名前（「袋の中の玉」）、目あてのもの、残り */
  all: string;
  hit: string;
  rest: string;
  u: string;
  shape: Shape;
  /** 「袋の中の赤玉」 */
  inAll: string;
  q: (N: number, n: number, k: number) => string;
  ask: string;
}
const TH = {
  ball: {
    t: '袋の赤玉と白玉',
    all: '袋の中の玉',
    hit: '赤玉',
    rest: '白玉',
    u: '個',
    shape: 'ball',
    inAll: '袋の中の赤玉',
    q: (N, n, k) => `袋の中に、赤玉と白玉が合わせて $${N}$ 個入っている。よくかきまぜてから、$${n}$ 個を無作為に取り出すと、赤玉が $${k}$ 個あった。`,
    ask: '袋の中の赤玉は、およそ何個と考えられるだろう？',
  },
  bad: {
    t: '製品の不良品',
    all: '作った製品',
    hit: '不良品',
    rest: '良品',
    u: '個',
    shape: 'box',
    inAll: '作った製品の中の不良品',
    q: (N, n, k) => `工場で作った $${N}$ 個の製品から、$${n}$ 個を無作為に取り出して調べると、不良品が $${k}$ 個あった。`,
    ask: '作った製品の中の不良品は、およそ何個と考えられるだろう？',
  },
  yes: {
    t: '生徒のアンケート',
    all: '全校生徒',
    hit: '毎朝食べる人',
    rest: 'ほかの人',
    u: '人',
    shape: 'man',
    inAll: '全校の、毎朝食べる人',
    q: (N, n, k) => `全校生徒 $${N}$ 人の中学校で、$${n}$ 人を無作為に選んで「朝ごはんを毎日食べるか」を聞くと、「毎日食べる」と答えた人が $${k}$ 人いた。`,
    ask: '全校で、朝ごはんを毎日食べる人は、およそ何人と考えられるだろう？',
  },
  city: {
    t: '市の中学生の調査',
    all: '市の中学生',
    hit: '読んだ人',
    rest: 'ほかの人',
    u: '人',
    shape: 'man',
    inAll: '市の中学生の中の、読んだ人',
    q: (N, n, k) => `ある市の中学生 $${N}$ 人から、$${n}$ 人を無作為に選んで聞くと、「先月、本を3冊以上読んだ」と答えた人が $${k}$ 人いた。`,
    ask: '市の中学生の中で、本を3冊以上読んだ人は、およそ何人と考えられるだろう？',
  },
  seed: {
    t: '種の発芽',
    all: '種全体',
    hit: '芽が出る種',
    rest: '出ない種',
    u: '粒',
    shape: 'seed',
    inAll: '種全体の中の、芽が出る種',
    q: (N, n, k) => `$${N}$ 粒の花の種がある。この中から $${n}$ 粒を無作為に選んでまくと、$${k}$ 粒から芽が出た。`,
    ask: '残りもふくめた $N$ 粒全部をまくとしたら、芽が出る種は、およそ何粒と考えられるだろう？',
  },
} satisfies Record<string, Thing>;
type TK = keyof typeof TH;
const TKS = Object.keys(TH) as TK[];

/* ---- 上の段・下の段の作り方 ---- */

export interface Ctx {
  /** 図にかく数 */
  D: number;
  m: number;
  kk: number;
  f: number;
  shape: Shape;
}
export const ctxOf = (N: number, n: number, k: number, shape: Shape): Ctx => {
  const D = drawN(N);
  const m = n <= 24 && n < D ? n : Math.max(1, Math.min(20, D - 1));
  return { D, m, kk: m === n ? k : share(m, k / n), f: k / n, shape };
};
type Look = 'gray' | 'seen' | 'full';
/** gray 中身が分からない、seen 標本だけ分かった、full 全体も、同じ割合とみた */
export const potOf = (c: Ctx, look: Look, o: Pick<PotO, 'bag' | 'tray'> & Partial<PotO>): El[] => {
  const big = share(c.D - c.m, c.f);
  return pot({ shape: c.shape, D: c.D, m: c.m, pen: (i) => (look === 'gray' ? null : i < c.m ? (i < c.kk ? 'e' : null) : look === 'full' && i - c.m < big ? 'e' : null), ...o });
};
export const altBars = (s: string, w: string): string => `標本の帯（${s}）と、全体の帯（${w}）。分かれ目の場所がそろっている`;

/* ---- rat ---- */

interface Rat1 {
  s: TK;
  N: number;
  n: number;
  k: number;
  how: 'prop' | 'mul';
  r: Round;
}
const x1 = (p: Pick<Rat1, 'N' | 'n' | 'k'>): Rat => qdiv(qmul(q1(p.N), q1(p.k)), q1(p.n));

/** 答えの手。「およそ」をつける */
export function finish(b: Builder, o: { v: number; u: string; inAll: string; fig: Scene; why: Why; quiz?: boolean; desc?: string }): void {
  const w = `およそ $${o.v}$ ${o.u}`;
  b.add(say(`${o.inAll}は、**${w}**`), {
    label: '答える',
    goal: '推定した数だと分かるように、答える',
    desc: o.desc ?? '標本から予想した数だから、「およそ」をつける',
    fig: o.fig,
    why: o.why,
    ...(o.quiz === false
      ? {}
      : {
          quiz: choose('どう答えるのがよい？', `${w}と考えられる`, [
            [`ちょうど $${o.v}$ ${o.u}だ`, '標本を取りなおすと、数は少し変わるよ。言い切れるかな？'],
            [`かならず $${o.v}$ ${o.u}より多い`, '標本からは、多いほうか少ないほうかまでは、決められないよ'],
            ['全部を調べないと、何も分からない', '無作為に取り出した標本からは、だいたいのようすが分かるよ'],
          ]),
        }),
  });
}

export const ratW: Word<Rat1> = {
  kind: {
    k: 'rat',
    name: '割合から個数',
    group: '割合から推定する',
    sub: '袋の玉・不良品・アンケート',
    form: '{a}\n全体 {0} から {1} を\n無作為に取り出すと、\n目あてのものが {2} あった。\n{b} で解き、\n{c} のがい数で答える',
    f: [
      { name: '全体の数', ops: '', size: 'm' },
      { name: '取り出した数', ops: '', size: 's' },
      { name: '目あての数', ops: '', size: 's' },
    ],
    o: [
      { name: '場面', items: TKS.map((v) => ({ v, t: TH[v].t })) },
      {
        name: '解き方',
        items: [
          { v: 'prop', t: '比例式' },
          { v: 'mul', t: '割合をかける式' },
        ],
      },
      ROUND,
    ],
    ex: [vals('rat', [300, 20, 6], ['ball', 'prop', 'r1']), vals('rat', [8000, 200, 3], ['bad', 'mul', 'r1']), vals('rat', [470, 40, 27], ['yes', 'prop', 'r10']), vals('rat', [1500, 60, 48], ['seed', 'mul', 'r1']), vals('rat', [500, 25, 0], ['bad', 'prop', 'r1'])],
    note: '目あてのものは、赤玉・不良品・「はい」の人・芽が出た種など',
  },
  make(t, lv) {
    return until(() => {
      const s = t.pick(TKS);
      const n = s === 'ball' ? t.pick([10, 20, 20, 25, 30, 40]) : s === 'bad' ? t.pick([100, 150, 200, 300, 400]) : s === 'seed' ? t.pick([20, 40, 50, 60]) : s === 'yes' ? t.pick([40, 50, 60, 80]) : t.pick([100, 150, 200, 300]);
      const k = s === 'ball' ? t.ri(2, n - 2) : s === 'bad' ? t.ri(1, 6) : s === 'seed' ? t.ri(Math.round(n * 0.6), n - 2) : t.ri(Math.round(n * 0.2), Math.round(n * 0.85));
      const N = s === 'ball' ? t.pick([120, 150, 200, 240, 300, 400, 500]) : s === 'bad' ? t.pick([2000, 3000, 5000, 6000, 8000, 10000, 12000]) : s === 'seed' ? t.pick([300, 400, 500, 800, 1000]) : s === 'yes' ? t.pick([320, 360, 400, 450, 480, 540, 600]) : t.pick([3000, 4500, 6000, 7500, 9000]);
      const x = x1({ N, n, k });
      const rough = lv >= 3 || t.chance(0.3);
      if (!rough) return x.d === 1 && x.n <= 9000 ? vals('rat', [N, n, k], [s, t.pick(['prop', 'prop', 'mul']), 'r1']) : null;
      const r: Round = num(x) > 1000 ? t.pick(['r10', 'r100']) : 'r10';
      return x.d <= 30 && num(x) > 40 && x.n % (x.d * unitOf(r)) !== 0 ? vals('rat', [N, n, k], [s, t.pick(['prop', 'mul']), r]) : null;
    });
  },
  read(v) {
    const s = rOpt(v, 0, TKS),
      how = rOpt(v, 1, ['prop', 'mul'] as const),
      r = rOpt(v, 2, ['r1', 'r10', 'r100'] as const);
    const N = rCount(v.f[0], '全体の数'),
      n = rCount(v.f[1], '取り出した数');
    const k = rHit(v.f[2], '目あての数', n, '取り出した数');
    checkPart(n, N, '全体の数', '取り出した数');
    const p = { s, N, n, k, how, r };
    const x = x1(p);
    if (k > 0 && roundTo(x, unitOf(r)) === 0) throw new UserError(`答えはおよそ ${fixed(x, 2)} で、${PLACE[r]}のがい数にすると 0 になってしまいます。${r === 'r1' ? '取り出した数を見直すか、全体の数を大きくしてください' : 'もっと細かい位までのがい数にしてください'}`);
    return p;
  },
  text: (p) => `${TH[p.s].t}：${p.N}${TH[p.s].u}から${p.n}${TH[p.s].u}取ると${p.k}${TH[p.s].u}`,
  ask: (p) => ({ text: `${TH[p.s].q(p.N, p.n, p.k)}${TH[p.s].ask.replace('$N$', `$${p.N}$`)}${p.k ? roundAsk(p.r, x1(p)) : ''}` }),
  start: (p) => `${TH[p.s].inAll}の数を推定する`,
  solve(p) {
    const T = TH[p.s],
      { N, n, k } = p,
      u = T.u;
    const c = ctxOf(N, n, k, T.shape),
      x = x1(p),
      b = steps();
    const f0 = { bag: `${T.all} ${N}${u}`, tray: '取り出す' },
      f1 = { bag: `母集団 ${N}${u}`, tray: `標本 ${n}${u}` };
    const small = c.D < N || c.m < n;
    b.start([], { label: '図に整理する', desc: `灰色は、まだ中身が分からないもの。一部を取り出して、全体を予想する${small ? '（図では、数をへらしてかいてある）' : ''}`, goal: `${T.inAll}の数を推定する`, fig: sheet(potOf(c, 'gray', f0), `${T.all} ${N}${u}が入った箱と、からの標本の箱。中身はまだ分からない`) });
    takeSteps(b, { c, N, n, k, T, f0, f1 });

    const sBar: Bar = { l: wd(`${T.hit} ${k}${u}`), all: wd(`全部で ${n}${u}`) };
    const wBar = (v: string, all = `全部で ${N}${u}`): Bar => ({ l: `"${T.hit} "${v}"${u}"`, all: wd(all) });
    const done = (v: string): Scene => sheet([...potOf(c, 'full', { ...f1, out: true, mix: 'b' }), ...strips(c.f, sBar, { ...wBar(v), hot: true })], altBars(`${n}${u}のうち ${T.hit} ${k}${u}`, `${N}${u}のうち ${T.hit} ${v}${u}`));
    if (k === 0 || k === n) return edge(b, p, T, done);

    let ans: Rat;
    if (p.how === 'prop') {
      ans = solveProp(b, {
        p: ['x', q1(N), q1(k), q1(n)],
        pens: ['e', 'a', 'e', 'c'],
        sayX: `${T.inAll}の数を $x$ ${u}とする`,
        descX: '求めるものを x とおく。下の帯が、全体を表す',
        desc: `どちらも「${T.hit}：全部」の順。左が全体、右が標本`,
        goal: `「${T.hit}：全部」の比を、全体と標本で作る`,
        quiz: askProp(
          `「${T.hit}：全部」の順の、正しい比例式は？`,
          ['x', q1(N), q1(k), q1(n)],
          [
            n !== k * 2 && [['x', q1(N), q1(k), q1(n - k)], `右の比の $${n - k}$ は、標本の中の${T.rest}の数。「全部」の数とくらべよう`],
            [['x', q1(N), q1(n), q1(k)], '右の比の順が逆になっているよ。左と同じ順にそろえよう'],
            [[q1(N), 'x', q1(k), q1(n)], `左の比の順が逆になっているよ。$${N}$ は「全部」の数だね`],
          ],
          'どちらの比も、同じ順にならんでいるね',
        ),
        why: whyRatio(T.shape, c.f, T.hit),
        figX: sheet([...potOf(c, 'seen', { ...f1, out: true, mix: 'b' }), ...strips(c.f, sBar, wBar('x'))], altBars(`${n}${u}のうち ${T.hit} ${k}${u}`, `${N}${u}のうち ${T.hit} x ${u}`)),
        bars: strips(c.f, sBar, wBar('x')),
        done,
      });
    } else {
      ans = mulSteps(b, { N, n, k, T, c, f1, x, sBar, done });
    }
    const v = roundStep(b, ans, p.r, u, done(String(roundTo(ans, unitOf(p.r)))));
    finish(b, { v, u, inAll: T.inAll, fig: done(String(v)), why: whyAbout({ n, k, hit: T.hit, u, est: (j) => (N * j) / n, what: '全体' }) });
    return b.done({ answer: `およそ $${v}$ ${u}`, check: checkTimes(N, n, k, x, v, '全体', T.hit, u), doneGoal: '一部から、全体を推定できた！' });
  },
};

/** 標本を取り出す → 標本の中を調べる */
function takeSteps(b: Builder, o: { c: Ctx; N: number; n: number; k: number; T: Thing; f0: { bag: string; tray: string }; f1: { bag: string; tray: string } }): void {
  const { c, N, n, k, T, f0, f1 } = o,
    u = T.u;
  b.group({
    label: '標本を取り出す',
    goal: '母集団と標本を見分けて、数を整理する',
    desc: `母集団は${T.all} $${N}$ ${u}。取り出した $${n}$ ${u}が標本`,
    quiz: askNum('標本の大きさは？', n, u, [
      [N, 'それは、調べたいもの全体（母集団）の数だよ。標本は、取り出した一部のこと'],
      [k, `それは、標本の中の${T.hit}の数だよ。標本は、取り出したもの全部`],
      [N - n, 'それは、取り出さなかった残りの数だよ'],
    ]),
  });
  if (c.shape === 'ball') b.step([], { label: 'よくかきまぜる', desc: 'どの玉も同じように選ばれるように、よくかきまぜる', why: whyRandom(c.shape, c.f, T.hit), fig: sheet(potOf(c, 'gray', { ...f0, mix: 'b' }), '玉がよくまざった箱') });
  b.step(ctr(`"標本の大きさ"=#c{${n}}`), {
    label: '無作為に取り出す',
    desc: `母集団から、$${n}$ ${u}を無作為に取り出した。標本の中の${u === '人' ? '人数' : '個数'}を「標本の大きさ」という`,
    why: c.shape === 'ball' ? whyAll(String(N), u) : whyRandom(c.shape, c.f, T.hit),
    fig: sheet(potOf(c, 'gray', { ...f1, out: true, mix: 'b' }), `母集団 ${N}${u}の箱から、標本 ${n}${u}が右の箱に移った図`),
  });
  b.step(k < n ? ctr(`"標本："#e{${wd(T.hit)}${k}}","${wd(T.rest)}${n - k}`) : ctr(`"標本："#e{${wd(T.hit)}${k}}`), {
    label: '標本の中を調べる',
    desc: k === 0 ? `標本 $${n}$ ${u}の中に、${T.hit}は1つも無かった` : k === n ? `標本 $${n}$ ${u}が、ぜんぶ${T.hit}だった` : `標本 $${n}$ ${u}のうち、${T.hit}は $${k}$ ${u}。色がついたものが${T.hit}`,
    fig: sheet([...potOf(c, 'seen', { ...f1, out: true, mix: 'b' }), ...strips(c.f, { l: wd(`${T.hit} ${k}${u}`), all: wd(`全部で ${n}${u}`), hot: true }, null)], `標本 ${n}${u}のうち、${T.hit}が ${k}${u}だと分かった図`),
  });
}

/** 割合をかけるやり方 */
function mulSteps(b: Builder, o: { N: number; n: number; k: number; T: Thing; c: Ctx; f1: { bag: string; tray: string }; x: Rat; sBar: Bar; done: (v: string) => Scene }): Rat {
  const { N, n, k, T, c, f1, x, sBar } = o;
  const g = gcd(k, n);
  const fr = g > 1 ? `[${k / g}/${n / g}]` : `[${k}/${n}]`;
  const wB: Bar = { l: `"${T.hit} "x"${T.u}"`, all: wd(`全部で ${N}${T.u}`) };
  const P = (hot: boolean): El[] => [...potOf(c, 'seen', { ...f1, out: true, mix: 'b' }), ...strips(c.f, { ...sBar, hot }, null)];
  b.group({
    label: '標本での割合を求める',
    goal: `標本の中で、${T.hit}がどれだけの割合かを出す`,
    desc: `割合は「${T.hit}の数 ÷ 標本の大きさ」`,
    quiz: chooseVal(`標本での、${T.hit}の割合は？`, `$[${k}/${n}]$`, [
      [`$[${k}/${n - k}]$`, `分母の $${n - k}$ は、${T.rest}の数。割合は「全部」をもとにするよ`],
      [`$[${n}/${k}]$`, '分母と分子が逆だよ。割合は 1 より大きくならないはず'],
      [`$[${k}/${N}]$`, `$${k}$ ${T.u}は、標本の中の数。母集団ではなく、標本の大きさでわろう`],
    ]),
  });
  b.step(eq('"標本での割合"', `[#e{${k}}/#c{${n}}]`), { label: '割合を式にする', desc: `標本 $${n}$ ${T.u}のうち、${T.hit}が $${k}$ ${T.u}`, why: whyRatio(T.shape, c.f, T.hit), fig: sheet(P(true), `標本 ${n}${T.u}のうち ${T.hit} ${k}${T.u}の帯`) });
  if (g > 1) b.step(eq('"標本での割合"', fr), { label: '約分する', desc: `分母と分子を $${g}$ でわる` });
  const mul = `#a{${N}}×${fr}`;
  b.group({
    label: '全体に、割合をかける',
    goal: '全体でも同じ割合とみて、数を求める',
    desc: `全体 $${N}$ ${T.u}の $${fr}$ が${T.hit}と考える`,
    quiz: chooseVal('全体での数を求める式は？', `$${N}×${fr}$`, [
      [`$${N}÷${fr}$`, 'わると、全体より多くなってしまうよ。「全体の何分のいくつ」だから？'],
      [`$${n}×${fr}$`, `$${n}$ は標本の大きさ。知りたいのは、全体の数だよ`],
      [`$${N}×[${k}/${N}]$`, `それだと、標本の中の数にもどってしまうよ`],
    ]),
  });
  b.step(eq('x', mul), { label: '式を立てる', desc: `${T.inAll}を $x$ ${T.u}とする。全体の割合も $${fr}$ とみる`, why: whyMul(k / g, n / g), fig: sheet([...potOf(c, 'seen', { ...f1, out: true, mix: 'b' }), ...strips(c.f, sBar, wB)], altBars(`${n}${T.u}のうち ${T.hit} ${k}${T.u}`, `${N}${T.u}のうち ${T.hit} x ${T.u}`)) });
  b.step(eq('x', short(x, 2) ? nd(x) : fixed(x, 2), short(x, 2) ? '=' : '≒'), { label: '計算する', desc: `$${N}×${k / g}÷${n / g}$ を計算する`, fig: o.done(near(x)) });
  return x;
}
/** 割合をかけるわけ。分母が 12 までなら、その問題の割合で帯を分ける。大きいときは 2/5 の例にする */
function whyMul(k: number, n: number): Why {
  const own = n <= 12;
  const [a, m] = own ? [k, n] : [2, 5];
  const els: El[] = [boxAt('w', 0.8, 22, PW - 1.6, 26, { pen: 'a', fill: 0.06, w: 1.6 })];
  for (let i = 0; i < m; i++) els.push(boxAt(`c${i}`, (PW / m) * i + 0.8, 22, PW / m - 1.6, 26, { pen: i < a ? 'e' : 'a', fill: i < a ? 0.42 : 0.04, w: 1.3 }));
  els.push(txt('l', at(1, 11), wd(`${tsu(m)}に分けた ${tsu(a)}分`), { anchor: 'l', pen: 'e', bold: true, size: 13 }), txt('r', at(PW - 1, 11), wd('全体'), { anchor: 'r', pen: 'a', bold: true, size: 13 }));
  return why('なぜ、割合をかけるの？', `「全体の $[${a}/${m}]$」は、**全体を ${tsu(m)}に分けた ${tsu(a)}分**。$${m}$ でわって、$${a}$ をかけるので、全体 × 割合で求められる。`, [
    { fig: paper(els, 54, `全体の帯を ${tsu(m)}に分けて、${tsu(a)}分に色をつけた図`), note: own ? '標本でも全体でも、この割合は同じとみる' : `小さい数の例。この問題の $[${k}/${n}]$ でも、考え方は同じ` },
    { text: '比例式で解いても、同じ答えになる。' },
  ]);
}

/** 標本の中に、目あてのものが1つも無い・全部がそうだった */
function edge(b: Builder, p: Rat1, T: Thing, done: (v: string) => Scene): ReturnType<Builder['done']> {
  const { N, n, k } = p,
    zero = k === 0,
    u = T.u;
  b.add(eq('x', `${N}×[${k}/${n}]=${zero ? 0 : N}`), {
    label: '割合をかけてみる',
    goal: '標本での割合を、全体にあてはめてみる',
    desc: zero ? `標本での割合は $0$。そのままかけると、$0$ ${u}になる` : `標本での割合は $1$。そのままかけると、全部の $${N}$ ${u}になる`,
    fig: done(zero ? '0' : String(N)),
    why: whyRatio(T.shape, 0.3, T.hit),
    quiz: choose('この結果から、どう言える？', zero ? `${T.hit}は、あるとしても少なそう` : `ほとんどが${T.hit}だろう`, [
      [zero ? `${T.hit}は、1つも無いと決まった` : `全部が${T.hit}だと決まった`, '調べていないものが、まだたくさん残っているよ'],
      ['標本から、何も分からない', '割合が、とても小さいか大きいかは、読みとれるよ'],
    ]),
  });
  b.add(say(zero ? `調べていない ${N - n} ${u}の中に、あるかもしれない` : `調べていない ${N - n} ${u}の中に、ちがうものがあるかもしれない`), {
    label: '言い切れるかを考える',
    goal: '推定した数を、そのまま信じてよいかを考える',
    desc: '標本を大きくして調べなおすと、もっとくわしく分かる',
    why: whyBig(0.1, Math.min(n, 100)),
  });
  return b.done({
    answer: zero ? `推定では $0$ ${u}。ただし、1つも無いとは言い切れない` : `推定では $${N}$ ${u}。ただし、全部とは言い切れない`,
    check: `調べたのは $${n}$ ${u}だけ。残りの $${N - n}$ ${u}は、まだ調べていない`,
    doneGoal: '標本から言えることを、整理できた！',
  });
}

/* ---- tv：視聴率 ---- */

interface Tv {
  n: number;
  k: number;
  N: number;
}
const pctOf = (k: number, n: number): { q: Rat; s: string; ex: boolean } => {
  const q = Q(k * 100, n);
  return { q, s: short(q, 1) ? nd(q) : fixed(q, 1), ex: short(q, 1) };
};
export const tvW: Word<Tv> = {
  kind: {
    k: 'tv',
    name: '視聴率',
    group: '割合から推定する',
    sub: '百分率にして、全体へ',
    form: '{0} 世帯を無作為に選ぶと、\n番組を見た世帯が {1} 。\n視聴率は？\n全体 {2} 世帯では？',
    f: [
      { name: '選んだ世帯の数', ops: '', size: 'm' },
      { name: '見た世帯の数', ops: '', size: 'm' },
      { name: '全体の世帯の数', ops: '', size: 'l' },
    ],
    ex: [vals('tv', [600, 90, 200000]), vals('tv', [900, 117, 5000000]), vals('tv', [200, 37, 80000])],
  },
  make: (t) =>
    until(() => {
      const n = t.pick([200, 300, 400, 500, 600, 900]);
      const k = Math.round((n * t.ri(16, 100)) / 400);
      const N = t.pick([20000, 50000, 80000, 200000, 500000]);
      return short(Q(k * 100, n), 1) && (N * k) % n === 0 ? vals('tv', [n, k, N]) : null;
    }),
  read(v) {
    const n = rCount(v.f[0], '選んだ世帯の数', 1e6);
    const k = rHit(v.f[1], '見た世帯の数', n, '選んだ世帯の数');
    const N = rCount(v.f[2], '全体の世帯の数');
    checkPart(n, N, '全体の世帯の数', '選んだ世帯の数');
    if (!k) throw new UserError('見た世帯が 0 だと、視聴率は 0 % です。1 以上の数を入れてください');
    if (roundTo(Q(k * 10 * 100, n), 1) === 0) throw new UserError('視聴率が 0.1 % より小さくなってしまいます。見た世帯の数を見直してください');
    return { n, k, N };
  },
  text: (p) => `視聴率：${p.n}世帯のうち${p.k}世帯が見た`,
  ask: (p) => ({ text: `ある番組の視聴率を調べる。全体の $${p.N}$ 世帯から $${p.n}$ 世帯を無作為に選ぶと、そのうち $${p.k}$ 世帯が、この番組を見ていた。視聴率は、およそ何 % だろう？ また、全体では、およそ何世帯が見たと考えられるだろう？` }),
  start: () => '標本から、視聴率を推定する',
  solve({ n, k, N }) {
    const b = steps(),
      c = ctxOf(N, n, k, 'home'),
      P = pctOf(k, n),
      x = Q(N, n).d === 1 ? q1((N / n) * k) : qmul(q1(N), Q(k, n));
    const f1 = { bag: `母集団 ${N}世帯`, tray: `標本 ${n}世帯` };
    const sB = (l: string): Bar => ({ l: wd(l), all: wd(`全部で ${n}世帯`) }),
      wB = (l: string): Bar => ({ l, all: wd(`全部で ${N}世帯`) });
    const top = (look: Look, out = true): El[] => potOf(c, look, { ...(out ? f1 : { bag: `全体 ${N}世帯`, tray: '選ぶ世帯' }), out });
    b.start([], { label: '図に整理する', desc: '全部の家は調べられない。一部の世帯を選んで、全体を予想する', goal: '標本から、視聴率を推定する', fig: sheet(top('gray', false), `全体の ${N}世帯の図。どの家が見たかは、まだ分からない`) });
    b.add(ctr(`"標本の大きさ"=#c{${n}}`), {
      label: '標本を選ぶ',
      goal: '母集団と標本を見分ける',
      desc: `標本は $${n}$ 世帯。そのうち $${k}$ 世帯が見ていた`,
      why: whyAll(String(N), '世帯'),
      fig: sheet([...top('seen'), ...strips(c.f, sB(`見た ${k}世帯`), null)], `標本 ${n}世帯のうち ${k}世帯が見ていた図`),
      quiz: askNum('標本の大きさは？', n, '世帯', [
        [N, 'それは、母集団の大きさだよ。標本は、選んで調べた一部'],
        [k, 'それは、標本の中で、番組を見ていた世帯の数だよ'],
        [n - k, 'それは、標本の中で、見ていなかった世帯の数だよ'],
      ]),
    });
    const hundred = `[${k}/${n}]×100`;
    b.group({
      label: '視聴率を求める',
      goal: '標本での割合を、百分率（%）になおす',
      desc: '視聴率は「見た世帯 ÷ 調べた世帯 × 100」',
      quiz: chooseVal('視聴率（%）を求める式は？', `$${hundred}$`, [
        [`$[${n}/${k}]×100$`, '分母と分子が逆だよ。もとにするのは、調べた世帯の数'],
        [`$[${k}/${n - k}]×100$`, `$${n - k}$ は、見ていない世帯の数。もとにするのは「全部」だよ`],
        [`$[${k}/${n}]$`, 'それは割合。百分率にするには、もう1つ計算がいるよ'],
      ]),
    });
    b.step(eq('"視聴率"', hundred), { label: '式を立てる', desc: '割合に $100$ をかけると、百分率（%）になる', why: whyRatio('home', c.f, '見た家') });
    b.step(eq('"視聴率"', `${P.s}"（%）"`, P.ex ? '=' : '≒'), { label: '計算する', desc: P.ex ? `標本の $${P.s}$ % が見ていた` : `わり切れないので、小数第一位までのがい数にする`, fig: sheet([...top('seen'), ...strips(c.f, sB(`見た ${P.s}%`), null)], `標本のうち ${P.s}% が見ていた帯`) });
    b.group({
      label: '全体の世帯数にする',
      goal: '全体でも同じ割合とみて、見た世帯の数を求める',
      desc: `全体 $${N}$ 世帯に、標本での割合をかける`,
      quiz: chooseVal('全体で見た世帯の数を求める式は？', `$${N}×[${k}/${n}]$`, [
        [`$${N}×${P.s}$`, `% の数を、そのままかけると、全体より多くなってしまうよ`],
        [`$${N}÷[${k}/${n}]$`, 'わると、全体より多くなってしまうよ'],
        [`$${n}×[${k}/${n}]$`, 'それは、標本の中で見た世帯の数だよ'],
      ]),
    });
    b.step(eq('x', `${N}×[${k}/${n}]`), { label: '式を立てる', desc: '全体で見た世帯を $x$ 世帯とする', why: whyBig(c.f, Math.min(n, 1000)), fig: sheet([...top('seen'), ...strips(c.f, sB(`見た ${P.s}%`), wB('"見た "x"世帯"'))], altBars(`見た ${P.s}%`, '見た x 世帯')) });
    const done = (v: string): Scene => sheet([...top('full'), ...strips(c.f, sB(`見た ${P.s}%`), { ...wB(wd(`見た ${v}世帯`)), hot: true })], altBars(`見た ${P.s}%`, `見た ${v}世帯`));
    b.step(eq('x', x.d === 1 ? nd(x) : fixed(x, 1), x.d === 1 || short(x, 1) ? '=' : '≒'), { label: '計算する', desc: `$${N}×${k}÷${n}$ を計算する`, fig: done(near(x)) });
    const v = roundStep(b, x, 'r1', '世帯', done(String(roundTo(x, 1))));
    finish(b, { v, u: '世帯', inAll: `視聴率はおよそ $${P.s}$ %。見た世帯`, fig: done(String(v)), why: whyAbout({ n, k, hit: '見た世帯', u: '世帯', est: (j) => (N * j) / n, what: '全体' }) });
    return b.done({ answer: `視聴率は およそ $${P.s}$ %、見た世帯は およそ $${v}$ 世帯`, check: checkTimes(N, n, k, x, v, '全体', '見た世帯', '世帯'), doneGoal: '視聴率を推定できた！' });
  },
};

/* ---- reps：何回か取り出した平均から ---- */

interface Reps {
  N: number;
  n: number;
  v: number[];
}
/** 回ごとの、目あての個数の棒 */
function repsTop(v: readonly number[], n: number, mean: Rat | null, hot?: boolean): El[] {
  const base = 88,
    H = 58,
    w = Math.min(46, PW / v.length),
    x0 = (PW - w * v.length) / 2,
    max = Math.max(...v, 1);
  const els: El[] = [txt('rt', at(1, 8), wd(`取り出した ${n}個の中の、赤玉の数`), { anchor: 'l', size: 12.5, pen: 'c', bold: true, enter: 'none' })];
  v.forEach((q, i) => {
    const h = Math.max(1, (q / max) * H);
    els.push(boxAt(`r${i}`, x0 + w * i + 3, base - h, w - 6, h, { pen: 'e', fill: 0.35, w: 1.3, enter: 'fade', ...(hot ? { hot: true } : {}) }), txt(`rv${i}`, at(x0 + w * (i + 0.5), base - 9), String(q), { size: 13, bold: true }), txt(`rn${i}`, at(x0 + w * (i + 0.5), base + 10), wd(w < 30 ? `${i + 1}` : `${i + 1}回`), { size: 11, pen: 'g', enter: 'none' }));
  });
  els.push(seg('rb', at(x0 - 2, base), at(x0 + w * v.length + 2, base), { w: 1.6, enter: 'none' }));
  if (mean) {
    const y = base - (num(mean) / max) * H,
      t = `平均 ${near(mean)}個`;
    els.push(seg('rm', at(0, y), at(PW, y), { pen: 'd', w: 2, dash: true }), txt('rmt', at(PW - 1, 8), wd(t), { anchor: 'r', pen: 'd', bold: true, size: fitSize(wd(t), 100, 13) }));
  }
  return els;
}
export const repsW: Word<Reps> = {
  kind: {
    k: 'reps',
    name: '何回か取り出す',
    group: '割合から推定する',
    sub: '取り出してもどす、の平均',
    form: '赤玉と白玉が合わせて {0} 個。\n{1} 個取り出して赤玉を数え、\n袋にもどす。\nくり返した結果は\n{2}\n赤玉は、およそ何個？',
    f: [
      { name: '袋の玉の数', ops: '', size: 'm' },
      { name: '1回に取り出す数', ops: '', size: 's' },
      { name: '赤玉の数のならび', keys: [','], ops: '', size: 'full' },
    ],
    ex: [vals('reps', [400, 20, '7,5,6,8,4']), vals('reps', [500, 25, '9,7,8,10,6,8']), vals('reps', [600, 30, '11,9,14,10'])],
    note: '回ごとの赤玉の数を「,」でくぎって入れる',
  },
  make: (t) =>
    until(() => {
      const n = t.pick([10, 20, 20, 25, 30, 40]),
        c = t.pick([4, 5, 5, 5, 6, 8, 10]),
        mid = t.ri(3, Math.floor(n * 0.6));
      const v = Array.from({ length: c }, () => Math.min(n, Math.max(1, mid + t.ri(-3, 3))));
      const N = t.pick([200, 300, 400, 500, 600, 800, 1000]);
      const sum = v.reduce((a, b) => a + b, 0),
        m = Q(sum, c);
      return new Set(v).size >= 3 && short(m, 1) && (N * sum) % (n * c) === 0 ? vals('reps', [N, n, v.join(',')]) : null;
    }),
  read(v) {
    const N = rCount(v.f[0], '袋の玉の数'),
      n = rCount(v.f[1], '1回に取り出す数', 1e6);
    checkPart(n, N, '袋の玉の数', '1回に取り出す数');
    const l = rList(v.f[2], '赤玉の数のならび', { int: true, min: 0, minLen: 2, maxLen: 12 }).map(num);
    const over = l.find((q) => q > n);
    if (over !== undefined) throw new UserError(`赤玉の数のならびに、${over} があります。1回に取り出すのは ${n} 個なので、${n} までの数にしてください`);
    if (l.every((q) => q === 0)) throw new UserError('赤玉が 1個も出ていません。1つは、1 以上の数にしてください');
    if (l.every((q) => q === n)) throw new UserError('取り出した玉が、いつも全部赤玉です。白玉の数が分からないので、数を見直してください');
    if (roundTo(Q(l.reduce((a, b) => a + b, 0) * N, n * l.length), 1) === 0) throw new UserError('推定した赤玉の数が 0 個になってしまいます。袋の玉の数を見直してください');
    return { N, n, v: l };
  },
  text: (p) => `${p.N}個から${p.n}個ずつ${p.v.length}回取り出した平均`,
  ask: (p) => ({ text: `袋の中に、赤玉と白玉が合わせて $${p.N}$ 個入っている。よくかきまぜて $${p.n}$ 個を取り出し、赤玉の数を調べて袋にもどす。これを $${p.v.length}$ 回くり返すと、赤玉の数は、下のようになった。袋の中の赤玉は、およそ何個と考えられるだろう？`, lines: [ctr(p.v.join(', '))] }),
  start: () => '何回かの平均から、赤玉の数を推定する',
  solve({ N, n, v }) {
    const b = steps(),
      sum = v.reduce((a, c) => a + c, 0),
      m = Q(sum, v.length),
      f = num(m) / n;
    const mS = near(m);
    b.start([], { label: '図に整理する', desc: `棒は、1回ごとの赤玉の数。同じ袋から取っても、回によって少しちがう`, goal: '何回かの平均から、赤玉の数を推定する', fig: sheet(repsTop(v, n, null), `${v.length}回の赤玉の数 ${v.join('、')} を表す棒`) });
    const plus = v.join('+');
    b.group({
      label: '1回あたりの平均を出す',
      goal: '回によるちがいを、平均してならす',
      desc: `$${v.length}$ 回の赤玉の数の平均を求める`,
      quiz: choose('どの数を使うのがよい？', `${v.length} 回の平均`, [
        ['いちばん多かった回の数', '多い回だけを使うと、多すぎる予想になってしまうよ'],
        ['1回目の数だけ', '1回だけだと、たまたま多い・少ないのえいきょうを受けやすいよ'],
        [`${v.length} 回の合計`, `合計は、${n * v.length} 個分の数。1回分の ${n} 個とは、くらべられないね`],
      ]),
    });
    b.step(em(plus) > 20 ? [ctr(v.slice(0, 6).join('+')), ctr(`+${v.slice(6).join('+')}=${sum}`)] : ctr(`${plus}=${sum}`), { label: '合計する', desc: `$${v.length}$ 回分を、ぜんぶたす`, fig: sheet(repsTop(v, n, null, true), `${v.length}回の赤玉の数を、ぜんぶたす図`) });
    b.step(eq('"平均"', `${sum}÷${v.length}${short(m, 2) ? `=${nd(m)}` : ''}`), {
      label: '回数でわる',
      desc: short(m, 2) ? `1回あたり、赤玉が $${nd(m)}$ 個` : `わり切れないので、$[${sum}/${v.length}]$ のまま使う（およそ $${mS}$ 個）`,
      why: why('なぜ、何回も取って平均するの？', '1回だけだと、たまたま赤玉が多い・少ないことがある。何回分も合わせると、**大きい標本**と同じになって、外れにくい。', [{ fig: sheet(repsTop(v, n, m), '回ごとの棒と、平均の線', 106), note: '回ごとの数は、平均のまわりにちらばる' }, { lines: ctr(`${n}×${v.length}=${n * v.length}`), note: `$${v.length}$ 回分で、$${n * v.length}$ 個を調べたのと同じ` }]),
      fig: sheet(repsTop(v, n, m), `${v.length}回の平均が ${mS}個だと分かる図`),
    });
    const sB: Bar = { l: wd(`赤玉 ${mS}個`), all: wd(`全部で ${n}個`) },
      wB = (x: string): Bar => ({ l: `"赤玉 "${x}"個"`, all: wd(`全部で ${N}個`) });
    const done = (x: string): Scene => sheet([...repsTop(v, n, m), ...strips(f, sB, { ...wB(x), hot: true })], altBars(`${n}個のうち赤玉 ${mS}個`, `${N}個のうち赤玉 ${x}個`));
    const x = solveProp(b, {
      p: ['x', q1(N), m, q1(n)],
      pens: ['e', 'a', 'e', 'c'],
      sayX: '袋の中の赤玉の数を $x$ 個とする',
      descX: '求めるものを x とおく。下の帯が、袋全体を表す',
      desc: `どちらも「赤玉：全部」の順。右の比には、平均の $${nd(m)}$ を使う`,
      goal: '「赤玉：全部」の比を、袋全体と標本で作る',
      quiz: askProp('「赤玉：全部」の順の、正しい比例式は？', ['x', q1(N), m, q1(n)], [
        [['x', q1(N), q1(sum), q1(n)], `$${sum}$ は $${v.length}$ 回分の合計。$${n}$ 個は 1回分だよ`],
        [['x', q1(N), q1(n), m], '右の比の順が逆だよ。左と同じ「赤玉：全部」の順にしよう'],
        [['x', q1(N), m, q1(v.length)], `$${v.length}$ は回数。1回に取り出した玉の数とくらべよう`],
      ]),
      why: whyRatio('ball', f, '赤玉'),
      figX: sheet([...repsTop(v, n, m), ...strips(f, sB, wB('x'))], altBars(`${n}個のうち赤玉 ${mS}個`, `${N}個のうち赤玉 x 個`)),
      bars: strips(f, sB, wB('x')),
      done,
    });
    const r = roundStep(b, x, 'r1', '個', done(String(roundTo(x, 1))));
    finish(b, { v: r, u: '個', inAll: '袋の中の赤玉', fig: done(String(r)), why: whyBig(f, n) });
    const tot = n * v.length;
    return b.done({ answer: `およそ $${r}$ 個`, check: `合計で見ても、$${tot}$ 個のうち赤玉が $${sum}$ 個。$${N}×[${sum}/${tot}]${x.d === 1 ? '=' : '≒'}${r}$ で、同じ数になる！`, doneGoal: '何回かの標本から、推定できた！' });
  },
};

/* ---- vote：開票速報 ---- */

interface Vote {
  N: number;
  n: number;
  a: number;
}
export const voteW: Word<Vote> = {
  kind: {
    k: 'vote',
    name: '開票速報',
    group: '割合から推定する',
    sub: '一部の票で、当選確実？',
    form: '投票の総数は {0} 票。\nいま開けた {1} 票のうち、\nA さんが {2} 票、\n残りは B さん。\nもう当選確実と言える？',
    f: [
      { name: '投票の総数', ops: '', size: 'm' },
      { name: '開けた票の数', ops: '', size: 'm' },
      { name: 'Aさんの票の数', ops: '', size: 'm' },
    ],
    ex: [vals('vote', [50000, 1000, 600]), vals('vote', [40000, 400, 206]), vals('vote', [80000, 2000, 860])],
    note: '開けた票は、いろいろな投票所から、かたよりなく選ばれたとする',
  },
  make: (t) => {
    const n = t.pick([400, 500, 1000, 2000]),
      p = t.pick([40, 42, 51, 52, 56, 58, 60, 62, 65]);
    return vals('vote', [t.pick([20000, 30000, 40000, 50000, 80000]), n, (n * p) / 100]);
  },
  read(v) {
    const N = rCount(v.f[0], '投票の総数'),
      n = rCount(v.f[1], '開けた票の数'),
      a = rHit(v.f[2], 'Aさんの票の数', n, '開けた票の数');
    checkPart(n, N, '投票の総数', '開けた票の数');
    const top = Math.max(a, n - a);
    if (top * 2 > N) throw new UserError(`${a * 2 > n ? 'A' : 'B'}さんの票（${top}）が、もう投票の総数（${N}）の半分をこえています。残りを開けなくても当選が決まっているので、推定はいりません。開けた票の数を、もっと少なくしてください`);
    if (n < 50) throw new UserError('開けた票が少なすぎて、ちらばりが大きくなります。50票以上にしてください');
    if (a < 5 || n - a < 5) throw new UserError('2人の票の差が大きすぎます。Aさんも Bさんも、5票以上になるようにしてください');
    return { N, n, a };
  },
  text: (p) => `開票速報：${p.n}票のうちAさんが${p.a}票`,
  ask: (p) => ({ text: `A さんと B さんの2人が立候補した選挙で、投票の総数は $${p.N}$ 票。いろいろな投票所からかたよりなく開けた $${p.n}$ 票を数えると、A さんが $${p.a}$ 票、B さんが $${p.n - p.a}$ 票だった。全部を開ける前に、「当選確実」と言えるだろうか？` }),
  start: () => '一部の票から、選挙の結果を推定する',
  solve({ N, n, a }) {
    const b = steps(),
      f = a / n,
      c = ctxOf(N, n, a, 'box'),
      P = pctOf(a, n),
      R = pctOf(n, N);
    const bag = `投票の総数 ${N}票`,
      f1 = { bag, tray: `開けた ${n}票` };
    const sB: Bar = { l: wd(`Aさん ${a}票`), in: wd(`Bさん ${n - a}票`), all: wd(`全部で ${n}票`) };
    /* 開けた票が全体に近づくほど、残りが少なくなって、ずれは小さくなる */
    const se = 100 * Math.sqrt(((f * (1 - f)) / n) * ((N - n) / (N - 1))),
      p = f * 100;
    const lo = Math.max(0, Math.round((p - 2 * se) * 10) / 10),
      hi = Math.min(100, Math.round((p + 2 * se) * 10) / 10);
    const win = lo > 50 ? 'A' : hi < 50 ? 'B' : '';
    const far = Math.max(2.4 * se, Math.abs(p - 50) + 1.2 * se, 3);
    const step = far > 25 ? 20 : far > 11 ? 10 : far > 5 ? 5 : 2;
    const dots = (on: boolean, range: boolean): Scene =>
      spread({ min: Math.max(0, p - far), max: Math.min(100, p + far), step, axis: wd('Aさんの割合（％）'), mu: { v: 50, t: wd('半分 50%'), pen: 'd' }, rowH: 96, rows: [on ? { id: 'v', name: `${n}票ずつ、何回も`, v: bell(p, se).filter((q) => q >= 0 && q <= 100), pen: 'c', range } : { id: 'v', name: 'いまの結果', v: [p], pen: 'e' }], alt: on ? `Aさんの割合が、およそ ${lo}% から ${hi}% の間にちらばる点の図。50% に線がある` : `Aさんの割合が ${P.s}% の点と、50% の線` });
    b.start([], { label: '図に整理する', desc: '開けた票は、投票全体の一部。これを標本と考える', goal: '一部の票から、選挙の結果を推定する', fig: sheet(potOf(c, 'gray', { bag, tray: '開けた票' }), `投票の総数 ${N}票の図`) });
    b.add(eq('"開票率"', `[${n}/${N}]×100${R.ex ? '=' : '≒'}${R.s}"（%）"`), {
      label: '標本の大きさを見る',
      goal: '母集団と標本を見分ける',
      desc: `母集団は $${N}$ 票、標本は $${n}$ 票。開いたのは、全体の $${R.s}$ %`,
      why: whyRandom('box', f, 'Aさんの票'),
      fig: sheet([...potOf(c, 'seen', { ...f1, out: true }), ...strips(c.f, sB, null)], `開けた ${n}票のうち、Aさんが ${a}票の図`),
      quiz: choose('この調べ方の、母集団は？', `投票の総数 $${N}$ 票`, [
        [`開けた票 $${n}$ 票`, 'それは標本だよ。母集団は、ようすを知りたい全体のこと'],
        [`A さんの票 $${a}$ 票`, 'それは、標本の中の A さんの票だよ'],
      ]),
    });
    b.add(eq('"Aさんの割合"', `[${a}/${n}]×100${P.ex ? '=' : '≒'}${P.s}"（%）"`), {
      label: 'Aさんの割合を求める',
      goal: '標本での、A さんの割合を出す',
      desc: `半分の $50$ % とくらべる。いまは $${P.s}$ %`,
      why: whyRatio('box', f, 'Aさんの票'),
      fig: dots(false, false),
      quiz: chooseVal('A さんの割合（%）を求める式は？', `$[${a}/${n}]×100$`, [
        [`$[${a}/${N}]×100$`, 'まだ開けていない票で、わっているよ。標本の中での割合を出そう'],
        [`$[${a}/${n - a}]×100$`, 'B さんの票でわっているよ。もとにするのは、開けた票の全部'],
        [`$[${n - a}/${n}]×100$`, 'それは、B さんの割合だよ'],
      ]),
    });
    const inR = lo <= 50 && hi >= 50;
    b.group({
      label: 'ずれのはばを考える',
      goal: '標本による割合のずれが、どれくらいかを見る',
      desc: `$${n}$ 票の標本なら、ずれを考えても、だいたい $${lo}$ % ～ $${hi}$ %`,
      quiz: choose(
        '点のはばと、50 % の線から、何が分かる？',
        inR ? 'はばの中に 50 % があり、逆転もありうる' : `はばが 50 % より${win === 'A' ? '上' : '下'}で、逆転しにくい`,
        [
          inR ? [a * 2 === n ? '票が同じだから、結果も同点になる' : `${a * 2 > n ? 'A' : 'B'} さんのほうが多いから、もう決まり`, '50 % の線が、点のはばの中に入っていないかな？'] : ['はばがあるから、何も言えない', '点は、50 % の線をまたいでいるかな？'],
          [`開票率が ${R.s} % だから、何も分からない`, '大切なのは、開票率より、標本の大きさと選び方だよ'],
        ],
      ),
    });
    b.step([], { label: '何回も取ったと考える', desc: `同じように $${n}$ 票を開けることを、何回もしたとする。点1つが1回分`, fig: dots(true, false), why: whyBig(f, n) });
    b.step(ctr(`${lo}～${hi}"（%）"`), { label: 'はばを読む', desc: `A さんの割合は、ほとんどが $${lo}$ % ～ $${hi}$ % の間になる（計算で作った例）`, fig: dots(true, true) });
    b.add(say(win ? `${win} さんは**当選確実**といえそう` : 'まだ**当選確実とは言えない**'), {
      label: '答える',
      goal: 'ずれのはばをもとに、当選確実かを答える',
      desc: win ? `ずれを考えても、A さんの割合は $50$ % より${win === 'A' ? '大きい' : '小さい'}。逆転は、ほとんど起こらない` : 'ずれのはばの中に $50$ % がある。もっと多くの票を開けよう',
      why: why('全部を開けなくても、分かるの？', '**かたよりなく開けた標本**なら、全体の割合は、標本の割合の近くにある。差がずれのはばより大きければ、結果は変わりにくい。', [{ text: '開票率が低くても、開けた票が何百・何千とあれば、ずれは小さい。' }, { text: '1つの地区の票だけを開けたのなら、かたよりがある。そのときは「当選確実」と言えない。' }], '標本が少ないから、かならず外れる、というわけではないよ。'),
    });
    return b.done({ answer: win ? `${win} さんは当選確実といえそう` : 'まだ当選確実とは言えない', check: `開けた票では、$${a}$ 票と $${n - a}$ 票。割合のずれは、だいたい $${nd(Q(Math.round(2 * se * 10), 10))}$ % 以内。$50$ % までの差は $${nd(Q(Math.round(Math.abs(p - 50) * 10), 10))}$ %`, doneGoal: '一部の票から、結果を考えられた！' });
  },
};
