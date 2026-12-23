/* 錐（正四角錐・三角錐・円錐）の、体積・表面積・展開図の途中式。
 *
 * 体積：同じ底面・高さの柱の3分の1と考える → 底面積 → 数を入れて約分
 * 表面積：展開図にひらく → 底面積 → 側面（おうぎ形・三角形） → たす。底面は1つだけ。 */
import { cancel, choose, dbl, eq, gcdN, half, per, pi, Q, qdiv, qmul, qnum, qt, seedOf, sq, tAdd, THIRD, tMul, type Builder, type Fm, type Of, type Qt, type Quiz, type Rat } from './base.ts';
import { clamp, RAD, type P2, type Scene } from './figs.ts';
import { PrismFig, type Shot } from './fprism.ts';
import { PyrFig } from './fpyr.ts';
import { ConeFig, CylFig } from './fround.ts';
import { areaGroup, circlePlan, goalOf, radiusGroup, type ColFig, type Plan } from './sprism.ts';
import { why } from '../../kit/build.ts';
import type { Why } from '../../kit/theme.ts';
import { whyAng, whyArc, whyCircle, whyFan, whyHeight, whyLayers, whyOpen, whyPart, whyPi, whyReduce, whySurface, whyThird, whyTri } from './whys.ts';

export type Out = { answer: string; check: string; doneGoal: string };
const v3 = (f: Fm, V: Qt): string => `$${f.u(V, 'cm3')}$`;
const s2 = (f: Fm, S: Qt): string => `$${f.u(S, 'cm2')}$`;

/** 錐の図（円錐でも角錐でも、同じ名前で使う） */
interface TipFig {
  start: () => Scene;
  ghost: () => Scene;
  face: (o?: { area?: string }) => Scene;
  toFace: (from: Scene, o?: { area?: string }) => Shot;
  stack: (from: Scene, S: string) => Shot;
  melt: (from: Scene, v?: string) => Shot;
}
export interface TipOpt {
  seed: number;
  /** 立体の名前と、くらべる柱の名前 */
  name: string;
  col: string;
  kind: 'cone' | 'pyr';
  /** 母線（側面の三角形の高さ）。書いてあれば、まちがいの選択肢に使う */
  l: Rat | null;
  /** 底面積が、はじめから分かっている */
  given?: boolean;
}

/** [1/3]×A×B を計算する行（約分できるときは、約分の行も出す）。はじめの行は、呼ぶ側で書く */
export function thirdRows(f: Fm, S: Qt, h: Rat): { m: string; label: string; desc: string }[] {
  const V = tMul(tMul(S, h), THIRD);
  const c = cancel(3, [{ v: S.c, pi: S.pi, pen: 'b' }, { v: h, pen: 'c' }], f);
  if (c) {
    const who = S.c.d === 1 && S.c.n % 3 === 0 ? S.c : h;
    return [
      { m: c, label: '3 で約分する', desc: `$${f.n(who)}÷3=${f.n(qdiv(who, Q(3)))}$。先に約分すると、数が小さくなる` },
      { m: f.q(V), label: 'かけて計算する', desc: `$${f.q({ c: who === S.c ? qdiv(S.c, Q(3)) : S.c, pi: S.pi })}×${f.n(who === S.c ? h : qdiv(h, Q(3)))}=${f.q(V)}$` },
    ];
  }
  const P = qmul(S.c, h);
  if (V.c.d === 1 || (f.dec && !f.n(V.c).startsWith('['))) return [{ m: f.q(V), label: '計算する', desc: `$${f.n(S.c)}×${f.n(h)}=${f.n(P)}$、それを 3 でわって $${f.q(V)}$` }];
  if (P.d !== 1) return [{ m: f.q(V), label: '計算する', desc: `$${f.n(S.c)}×${f.n(h)}=${f.n(P)}$。それに $[1/3]$ をかけて、$${f.q(V)}$` }];
  return [
    { m: `[${f.n(P)}${S.pi ? 'π' : ''}/3]`, label: '分子をかける', desc: `$${f.n(S.c)}×${f.n(h)}=${f.n(P)}$。分母の 3 は、もう約分できない` },
    { m: f.q(V), label: '答えの形にする', desc: S.pi ? '$π$ を、分数の横に書く' : '約分できないので、分数のまま答える' },
  ];
}

/** 錐の体積 */
export function tipVolume(b: Builder, f: Fm, plan: Plan, fig: TipFig, h: Rat, o: TipOpt): Qt {
  const S = plan.S,
    V = tMul(tMul(S, h), THIRD),
    C = tMul(S, h);
  const a = f.u(S, 'cm2');
  b.add(eq('体積', '[1/3]×#b{底面積}×#c{高さ}'), {
    label: '柱の3分の1と考える',
    goal: `${o.name}の体積の、求め方を決める`,
    desc: `${o.name}の体積は、底面も高さも同じ${o.col}の $[1/3]$`,
    quiz:
      o.seed % 2
        ? choose(`${o.name}の体積は、同じ底面・高さの${o.col}の何倍？`, '$[1/3]$ 倍', [
            ['$[1/2]$ 倍', '半分より小さいよ。水をうつす実験では、何杯でいっぱいになったかな'],
            ['$[2/3]$ 倍', 'それは、球と円柱をくらべたときの数だよ'],
            ['同じ', '先がとがっている分だけ、小さくなるよ'],
          ])
        : choose(`${o.name}の体積を求める式は、どれ？`, '$[1/3]×$ #b{底面積} × #c{高さ}', [
            ['#b{底面積} × #c{高さ}', `それは${o.col}の体積だよ。先がとがると、小さくなる`],
            ['$[1/2]×$ #b{底面積} × #c{高さ}', '三角形の面積は半分だったけれど、立体では半分にならないよ'],
            ['#b{底面積} ＋ 側面積', 'それは表面積の式だよ。中身の量を考えよう'],
          ]),
    fig: fig.ghost(),
    why: whyThird(o.kind, f.u(C, 'cm3')),
  });
  if (!o.given) areaGroup(b, f, plan, fig as unknown as ColFig, { seed: o.seed });
  const st = fig.stack(b.figure!, a);
  const rows = thirdRows(f, S, h);
  const lw = o.kind === 'cone' ? '母線' : '側面の三角形の高さ';
  b.group({
    label: '数を入れて計算する',
    goal: '底面積と高さの数を入れて、計算する',
    desc: `$[1/3]×${f.q(S)}×${f.n(h)}=${f.q(V)}$。単位は cm³`,
    quiz: choose('体積の式に数を入れると、どれ？', `$[1/3]×${f.q(S)}×${f.n(h)}$`, [
      o.l ? [`$[1/3]×${f.q(S)}×${f.n(o.l)}$`, `$${f.n(o.l)}$ cm は${lw}だよ。底面に垂直な長さを使おう`] : null,
      [`$${f.q(S)}×${f.n(h)}$`, `それだと、${o.col}の体積になってしまうよ`],
      S.pi ? [`$[1/3]×${f.n(S.c)}×${f.n(h)}$`, '底面積の $π$ を、わすれているよ'] : [`$[1/2]×${f.q(S)}×${f.n(h)}$`, '錐は、柱の何分の1だったかな'],
      [`$[1/3]×(${f.q(S)}+${f.n(h)})$`, '底面積と高さは、たすのではなく、かけるよ'],
    ]),
  });
  b.step(eq('体積', `[1/3]×#b{${f.q(S)}}×#c{${f.n(h)}}`), { label: '数を入れる', desc: `まず${o.col}（底面積×高さ）を考えて、その $[1/3]$`, ...st, why: o.l && !o.given ? whyHeight(f, h, o.l, fig.start(), o.kind === 'pyr') : whyReduce(f.q(S), f.n(h), 3, midOf(f, S, h), f.q(V)) });
  rows.forEach((r, i) => {
    const last = i === rows.length - 1;
    b.step(eq('体積', last ? `#e{${f.u(V, 'cm3')}}` : r.m), { label: r.label, desc: last ? `${r.desc}。単位は cm³` : r.desc, ...(last ? fig.melt(b.figure!, f.u(V, 'cm3')) : {}) });
  });
  return V;
}
/** 約分したあとの式（なぜ？の中で使う） */
function midOf(f: Fm, S: Qt, h: Rat): string {
  if (S.c.d === 1 && S.c.n % 3 === 0) return `${f.q({ c: qdiv(S.c, Q(3)), pi: S.pi })}×${f.n(h)}`;
  if (h.d === 1 && h.n % 3 === 0) return `${f.q(S)}×${f.n(qdiv(h, Q(3)))}`;
  return qmul(S.c, h).d === 1 ? `[${f.q({ c: qmul(S.c, h), pi: S.pi })}/3]` : '';
}

/* ---- 角錐 ---- */

const reg3 = (a: number, hb: number): P2[] => [[-a / 2, 0], [a / 2, 0], [0, hb]];
/** 角錐の図（底面の1辺を 4.6 にそろえる）。高さか、側面の三角形の高さのどちらかから、形を決める */
export function pyrFig(p: Of<'pyr'> | Of<'tpyr'>, f: Fm): PyrFig {
  const a = 4.6,
    s = a / qnum(p.a);
  const four = p.k === 'pyr';
  const hb = four ? 0 : clamp(qnum(p.h) * s, 2.6, 5.6);
  const base: P2[] = four ? [[0, 0], [a, 0], [a, a], [0, a]] : reg3(a, hb);
  const ht = four ? p.h : p.H;
  const inr = four ? a / 2 : hb / 3;
  const H = ht ? qnum(ht) * s : Math.sqrt(Math.max(0.5, (qnum(p.l!) * s) ** 2 - inr * inr));
  return new PyrFig(four ? '正四角錐' : '三角錐', base, clamp(H, a * 0.6, a * 1.5), { a: f.u(p.a), ...(four ? {} : { hb: f.u(p.h) }), ...(ht ? { h: f.u(ht) } : {}), ...(p.l ? { l: f.u(p.l) } : {}) });
}
export function pyrPlan(p: Of<'pyr'> | Of<'tpyr'>, f: Fm): Plan {
  if (p.k === 'pyr') {
    const S = sq(p.a);
    return {
      face: '正方形',
      other: '三角形',
      rows: [
        { m: `${f.n(p.a)}×${f.n(p.a)}`, label: '底面積の式を書く', desc: `底面は、1辺 $${f.n(p.a)}$ cm の正方形` },
        { m: f.n(S), label: '底面積を計算する', desc: `$${f.n(p.a)}×${f.n(p.a)}=${f.n(S)}$` },
      ],
      S: qt(S),
      q: '#b{底面積}を求める式は、どれ？',
      ng: [
        [`$${f.n(p.a)}×4$`, 'それは、正方形のまわりの長さだよ。いまは広さを求めたい'],
        p.h ? [`$${f.n(p.a)}×${f.n(p.h)}$`, `$${f.n(p.h)}$ cm は、錐の高さだよ。底面の正方形だけを見よう`] : null,
        [`$[1/2]×${f.n(p.a)}×${f.n(p.a)}$`, '底面は正方形だから、半分にはしないよ'],
        [`$${f.n(p.a)}×2$`, '「2乗」は、同じ数を2回かけることだよ'],
      ],
    };
  }
  const S = half(qmul(p.a, p.h));
  return {
    face: '三角形',
    other: '三角形',
    rows: [
      { m: `[1/2]×${f.n(p.a)}×${f.n(p.h)}`, label: '底面積の式を書く', desc: `底面は、底辺 $${f.n(p.a)}$ cm、高さ $${f.n(p.h)}$ cm の三角形` },
      { m: f.n(S), label: '底面積を計算する', desc: `$${f.n(p.a)}×${f.n(p.h)}=${f.n(qmul(p.a, p.h))}$ の半分で、$${f.n(S)}$` },
    ],
    S: qt(S),
    q: '#b{底面積}を求める式は、どれ？',
    ng: [
      [`$${f.n(p.a)}×${f.n(p.h)}$`, 'それだと長方形の面積になるよ。三角形は、その半分'],
      p.H ? [`$[1/2]×${f.n(p.a)}×${f.n(p.H)}$`, `$${f.n(p.H)}$ cm は、錐の高さだよ。底面の三角形の中にある高さを使おう`] : null,
      p.l ? [`$[1/2]×${f.n(p.a)}×${f.n(p.l)}$`, `$${f.n(p.l)}$ cm は、側面の三角形の高さだよ`] : null,
      [`$[1/3]×${f.n(p.a)}×${f.n(p.h)}$`, '面積を求めるときは、まだ $[1/3]$ をかけないよ'],
    ],
    why: whyTri(f, p.a, p.h, { a: 6, h: clamp((qnum(p.h) / qnum(p.a)) * 6, 3, 7), x: 3 }),
  };
}
export function solvePyr(b: Builder, p: Of<'pyr'> | Of<'tpyr'>, f: Fm): Out {
  const four = p.k === 'pyr',
    name = four ? '正四角錐' : '三角錐',
    fig = pyrFig(p, f),
    plan = pyrPlan(p, f);
  const ht = four ? p.h : p.H;
  const seed = seedOf(p.a, ht, p.l);
  const size = four ? `底面は、1辺 $${f.n(p.a)}$ cm の#b{正方形}` : `底面は、底辺 $${f.n(p.a)}$ cm、高さ $${f.n(p.h)}$ cm の#b{三角形}`;
  b.start([], { label: '問題の図', desc: `${size}。${ht && p.w === 'v' ? `錐の高さは $#c{${f.n(ht)}}$ cm` : `側面の三角形の高さは $#d{${f.n(p.l!)}}$ cm`}`, goal: goalOf(p.w), fig: fig.start() });
  if (p.w === 'v') {
    const V = tipVolume(b, f, plan, fig, ht!, { seed, name, col: four ? '四角柱' : '三角柱', kind: 'pyr', l: p.l });
    return { answer: v3(f, V), check: tipCheck(f, plan.S, ht!, V, four ? '四角柱' : '三角柱'), doneGoal: '体積が求められた！' };
  }
  const S = pyrSurface(b, f, p, plan, fig, seed);
  const n = four ? 4 : 3,
    A = qmul(half(qmul(p.a, p.l!)), Q(n)),
    around = qmul(p.a, Q(n));
  return {
    answer: s2(f, S),
    check: `側面の三角形 ${n} つは、高さがどれも $${f.n(p.l!)}$ cm。底辺をつなげて $${f.n(around)}$ cm とみると、$[1/2]×${f.n(around)}×${f.n(p.l!)}=${f.n(A)}$ で、側面積と同じになる`,
    doneGoal: p.w === 's' ? '表面積が求められた！' : '側面積が求められた！',
  };
}
export const tipCheck = (f: Fm, S: Qt, h: Rat, V: Qt, col: string): string => `同じ底面・高さの${col}の体積は $${f.q(S)}×${f.n(h)}=${f.q(tMul(S, h))}$ になる。求めた体積の3つ分も $${f.q(V)}×3=${f.q(tMul(V, Q(3)))}$ で、同じになった`;

function pyrSurface(b: Builder, f: Fm, p: Of<'pyr'> | Of<'tpyr'>, plan: Plan, fig: PyrFig, seed: number): Qt {
  const four = p.k === 'pyr',
    n = four ? 4 : 3,
    l = p.l!,
    ht = four ? p.h : p.H;
  const one = half(qmul(p.a, l)),
    A = qmul(one, Q(n)),
    all = p.w === 's';
  const name = four ? '正四角錐' : '三角錐';
  const opens = [0, 0.35, 0.7, 1].map((t) => fig.open(fig.start(), fig.net({ hi: 'all' })).tween(0.16 + 0.84 * t));
  b.add(eq(all ? '表面積' : '#a{側面積}', all ? '#b{底面積}+#a{側面積}' : `#a{三角形1つ}×${n}`), {
    label: '展開図にひらく',
    goal: '立体をひらいて、どんな面があるかを見る',
    desc: `まん中に#b{底面の${plan.face}}が1つ、まわりに#a{側面の三角形}が ${n} つ`,
    quiz: all
      ? choose(`${name}の表面積は、どうやって求める？`, '#b{底面積} ＋ #a{側面積}', [
          ['#b{底面積} $×2$ ＋ #a{側面積}', '錐の底面は、いくつあるかな。上はとがっているよ'],
          ['$[1/3]×$ #b{底面積} × 高さ', 'それは体積の式だよ。表面積は、まわりの面の広さの合計'],
          ['#a{側面積} だけ', '底面も、外から見える面だよ'],
        ])
      : choose(`${name}の#a{側面}は、どんな面？`, `合同な三角形が ${n} つ`, [
          ['1つの長方形', 'それは柱の側面だよ。錐は、上で1つの点に集まっている'],
          ['1つのおうぎ形', 'それは円錐の側面だよ。底面のまわりが、まっすぐな辺でできているときは？'],
        ]),
    ...fig.open(b.figure!, fig.net({ hi: 'all' })),
    why: whySurface(opens, `${name}は、底面1つと、側面の三角形 ${n} つに分かれる`, '柱とちがって、錐の底面は**1つだけ**。2倍しないように。'),
  });
  if (all) {
    b.group({ label: '底面積を求める', goal: '#b{底面}の面積を求める', desc: `底面の${plan.face}の面積は $${f.u(plan.S, 'cm2')}$`, quiz: choose(plan.q, `$${plan.rows[0].m}$`, plan.ng) });
    b.step(eq('#b{底面積}', plan.rows[0].m), { label: plan.rows[0].label, desc: plan.rows[0].desc, fig: fig.net({ hi: 'base' }), ...(plan.why ? { why: plan.why } : {}) });
    b.step(eq('#b{底面積}', `#b{${plan.rows[1].m}}`), { label: plan.rows[1].label, desc: plan.rows[1].desc, fig: fig.net({ hi: 'base', S: f.u(plan.S, 'cm2') }) });
  }
  const S0 = all ? f.u(plan.S, 'cm2') : undefined;
  b.group({
    label: '側面の三角形1つ',
    goal: '#a{側面}の三角形1つの面積を求める',
    desc: `底辺 $${f.n(p.a)}$ cm、高さ $${f.n(l)}$ cm の三角形だから、$${f.n(one)}'cm'^2$`,
    quiz: choose('側面の三角形1つの面積の式は、どれ？', `$[1/2]×${f.n(p.a)}×${f.n(l)}$`, [
      ht ? [`$[1/2]×${f.n(p.a)}×${f.n(ht)}$`, `$${f.n(ht)}$ cm は、錐の高さだよ。側面の三角形の上にある長さを使おう`] : null,
      [`$${f.n(p.a)}×${f.n(l)}$`, 'それだと長方形の面積だよ。三角形は、その半分'],
      [`$[1/3]×${f.n(p.a)}×${f.n(l)}$`, '$[1/3]$ は体積のとき。三角形の面積は、長方形の何分の1かな'],
      [`$[1/2]×(${f.n(p.a)}+${f.n(l)})$`, '底辺と高さは、かけ算だよ'],
    ]),
  });
  b.step(eq('三角形1つ', `[1/2]×${f.n(p.a)}×#d{${f.n(l)}}`), { label: '三角形の面積の式', desc: `底辺は底面の辺の $${f.n(p.a)}$ cm、高さは#d{側面の三角形の高さ} $${f.n(l)}$ cm`, fig: fig.net({ hi: 'one', S: S0 }), why: ht ? whyHeight(f, ht, l, fig.start(), true) : whySlope(f, p.a, l, fig.start()) });
  b.step(eq('三角形1つ', f.n(one)), { label: '計算する', desc: `$${f.n(p.a)}×${f.n(l)}=${f.n(qmul(p.a, l))}$ の半分で、$${f.n(one)}$`, fig: fig.net({ hi: 'one', S: S0, A: f.u(one, 'cm2') }) });
  b.group({
    label: '側面積を求める',
    goal: `三角形 ${n} つ分で、#a{側面積}を求める`,
    desc: `合同な三角形が ${n} つだから、$${f.n(one)}×${n}=${f.n(A)}$`,
    quiz: seed % 2 ? choose('#a{側面積}は、三角形いくつ分？', `${n} つ分`, [[`${n - 1} つ分`, '見取図でかくれている面も、数えよう'], [`${n + 1} つ分`, '底面まで数えていないかな。側面だけを数えよう'], ['2 つ分', '側面は、底面の辺の数だけあるよ']]) : undefined,
  });
  b.step(eq('#a{側面積}', `${f.n(one)}×${n}`), { label: `${n} つ分にする`, desc: `側面は、同じ形の三角形が ${n} つ`, fig: fig.net({ hi: 'side', S: S0, A: f.u(one, 'cm2') }), why: whyFour(f, p.a, l, n, one) });
  b.step(eq('#a{側面積}', all ? `#a{${f.n(A)}}` : `#e{${f.u(A, 'cm2')}}`), { label: '側面積を計算する', desc: `$${f.n(one)}×${n}=${f.n(A)}$` });
  if (!all) return qt(A);
  return addTwo(b, f, plan.S, qt(A), { fig: fig.net({ hi: 'all', S: S0, A: f.u(one, 'cm2') }) });
}
const whySlope = (f: Fm, a: Rat, l: Rat, fig: Scene): Why =>
  why('どの長さが、三角形の高さになるの？', '三角形の高さは、底辺に**垂直**な長さ。側面の三角形の、頂点からまっすぐ下ろした線を使う。', [{ fig, note: `$#b{${f.n(a)}}$ cm が底辺、$#d{${f.n(l)}}$ cm が高さ` }], '側面の三角形の、ななめの辺ではないことに気をつけよう。');
const whyFour = (f: Fm, a: Rat, l: Rat, n: number, one: Rat): Why =>
  why('なぜ、1つ分を何倍かすればいいの？', '底面の辺の長さがどれも同じで、頂点がまん中の真上にあるから、側面はどれも**合同**になる。', [
    { lines: [eq('1つずつ', Array.from({ length: n }, () => f.n(one)).join('+')), eq('まとめて', `${f.n(one)}×${n}`)], note: '同じ数をくり返したすのは、かけ算と同じ' },
    { text: `底辺をつなげて考えてもよい。$[1/2]×(${f.n(a)}×${n})×${f.n(l)}$ も、同じ答えになる。` },
  ], '底面の辺の長さがちがう錐では、側面を1つずつ計算しよう。');

/** 底面1つと側面をたす */
export function addTwo(b: Builder, f: Fm, S: Qt, A: Qt, o: { fig?: Scene; why?: Why } = {}): Qt {
  const T = tAdd(S, A);
  b.group({
    label: 'ぜんぶの面をたす',
    goal: '底面1つと側面をたして、表面積を求める',
    desc: `$${f.q(S)}+${f.q(A)}=${f.q(T)}$。面積だから、単位は cm²`,
    quiz: choose('表面積の式に数を入れると、どれ？', `$${f.q(S)}+${f.q(A)}$`, [
      [`$${f.q(S)}×2+${f.q(A)}$`, '錐の底面は、1つだけだよ'],
      [`$${f.q(S)}×${f.q(A)}$`, '面積どうしは、合わせるときにたすよ'],
      [`$[1/3]×(${f.q(S)}+${f.q(A)})$`, '$[1/3]$ をかけるのは、体積のときだよ'],
    ]),
  });
  b.step(eq('表面積', `#b{${f.q(S)}}+#a{${f.q(A)}}`), { label: '数を入れる', desc: '錐の底面は1つだけ。2倍はしない', ...(o.fig ? { fig: o.fig } : {}), ...(o.why ? { why: o.why } : S.pi ? { why: whyPi(f, S.c, A.c, '+') } : { why: why('柱と錐で、式がちがうのはなぜ？', '柱には底面が2つ、錐には底面が1つしかないから。', [{ lines: [eq('柱', '#b{底面積}×2+#a{側面積}'), eq('錐', '#b{底面積}+#a{側面積}')], note: '錐は、上が1つの点になっている' }], '見取図や展開図をかいて、面がいくつあるか数えてから計算しよう。') }) });
  b.step(eq('表面積', `#e{${f.u(T, 'cm2')}}`), { label: 'たして単位をつける', desc: `$${f.q(S)}+${f.q(A)}=${f.q(T)}$。面積だから、単位は cm²` });
  return T;
}

/* ---- 円錐 ---- */

export function coneFig(r: Rat, h: Rat | null, l: Rat | null, d: boolean, f: Fm): ConeFig {
  return new ConeFig(r, h, l, { r: f.u(r), ...(d ? { d: f.u(dbl(r)) } : {}), ...(h ? { h: f.u(h) } : {}), ...(l ? { l: f.u(l) } : {}) });
}
export function solveCone(b: Builder, p: Of<'cone'>, f: Fm): Out {
  const { r, h, l, w } = p,
    fig = coneFig(r, h, l, p.d, f),
    seed = seedOf(r, h, l);
  const base = p.d ? `底面は、直径 $${f.n(dbl(r))}$ cm の#b{円}` : `底面は、半径 $${f.n(r)}$ cm の#b{円}`;
  b.start([], { label: '問題の図', desc: `${base}。${[h ? `高さは $#c{${f.n(h)}}$ cm` : '', l ? `#d{母線}は $#d{${f.n(l)}}$ cm` : ''].filter(Boolean).join('、')}`, goal: goalOf(w), fig: fig.start() });
  if (p.d) radiusGroup(b, f, r, fig.start({ half: true }));
  if (w === 'v') {
    const plan = circlePlan(f, r, { d: p.d });
    const V = tipVolume(b, f, plan, fig, h!, { seed, name: '円錐', col: '円柱', kind: 'cone', l });
    return { answer: v3(f, V), check: tipCheck(f, plan.S, h!, V, '円柱'), doneGoal: '体積が求められた！' };
  }
  const S = coneSurface(b, f, r, l!, fig, w, seed, { h, d: p.d });
  return { answer: s2(f, S), check: coneCheck(f, r, l!), doneGoal: w === 's' ? '表面積が求められた！' : '側面積が求められた！' };
}
/** おうぎ形の面積の別の公式で確かめる */
export const coneCheck = (f: Fm, r: Rat, l: Rat): string => `おうぎ形の面積は $[1/2]×$弧の長さ$×$半径 でも出せる。$[1/2]×${f.pi(dbl(r))}×${f.n(l)}=${f.pi(qmul(r, l))}$ で、側面積と同じになる`;

/** 円錐の表面積（want が l なら、側面積だけ） */
export function coneSurface(b: Builder, f: Fm, r: Rat, l: Rat, fig: ConeFig, want: 's' | 'l', seed: number, o: { h?: Rat | null; d?: boolean } = {}): Qt {
  const S = pi(sq(r)),
    C = pi(dbl(r)),
    A = pi(qmul(l, r)),
    all = want === 's';
  const cm2 = (q: Qt): string => f.u(q, 'cm2');
  b.add(eq(all ? '表面積' : '#a{側面積}', all ? '#b{底面積}+#a{側面積}' : 'π×#d{母線}×#b{半径}'), {
    label: '展開図にひらく',
    goal: '円錐をひらいて、どんな面があるかを見る',
    desc: '#a{側面}はおうぎ形になる。おうぎ形の半径は、#d{母線}の長さ',
    quiz: all
      ? choose('円錐の表面積は、どうやって求める？', '#b{底面積} ＋ #a{側面積}', [
          ['#b{底面積} $×2$ ＋ #a{側面積}', '円錐の底面は、いくつあるかな。上はとがっているよ'],
          ['$[1/3]×$ #b{底面積} × 高さ', 'それは体積の式だよ。表面積は、まわりの面の広さの合計'],
          ['#a{側面積} だけ', '底面の円も、外から見える面だよ'],
        ])
      : choose('円錐の#a{側面}をひらくと、どんな形になる？', 'おうぎ形', [
          ['長方形', 'それは円柱の側面だよ。円錐は、上が1つの点になっている'],
          ['三角形', '底面のまわりは円だから、下のふちはまがった線になるよ'],
          ['円', '1周ぐるりとつながった円ではなく、すきまがあくよ'],
        ]),
    ...fig.open(b.figure!, fig.net({ hi: 'all' })),
    why: whySurface(fig.opens([0, 0.34, 0.67, 1]), '円錐は、円が1つと、おうぎ形が1つに分かれる', '柱とちがって、錐の底面は**1つだけ**。2倍しないように。'),
  });
  if (all) {
    const plan = circlePlan(f, r, { d: o.d });
    b.group({ label: '底面積を求める', goal: '#b{底面}の円の面積を求める', desc: `円の面積は $${cm2(S)}$`, quiz: seed % 2 ? undefined : choose(plan.q, `$${plan.rows[0].m}$`, plan.ng) });
    b.step(eq('#b{底面積}', plan.rows[0].m), { label: plan.rows[0].label, desc: plan.rows[0].desc, fig: fig.net({ hi: 'base' }), why: whyCircle(f, r) });
    b.step(eq('#b{底面積}', `#b{${plan.rows[1].m}}`), { label: plan.rows[1].label, desc: plan.rows[1].desc, fig: fig.net({ hi: 'base', S: cm2(S) }) });
  }
  const S0 = all ? cm2(S) : undefined;
  arcGroup(b, f, r, fig, o.h ?? null);
  b.group({
    label: '側面積を求める',
    goal: 'おうぎ形の面積（#a{側面積}）を求める',
    desc: `$π×${f.n(l)}×${f.n(r)}=${f.q(A)}$`,
    quiz: choose('#a{側面積}の式は、どれ？', `$π×${f.n(l)}×${f.n(r)}$`, [
      o.h ? [`$π×${f.n(o.h)}×${f.n(r)}$`, `$${f.n(o.h)}$ cm は高さだよ。おうぎ形の半径になるのは、ななめの母線`] : null,
      [`$π×${f.n(l)}^2$`, 'それは、半径が母線の円ぜんぶの面積だよ。側面は、その一部'],
      [`$2π×${f.n(l)}×${f.n(r)}$`, '弧の長さ×母線 の、半分になるよ'],
      [`$[1/3]×π×${f.n(l)}×${f.n(r)}$`, '$[1/3]$ をかけるのは、体積のときだよ'],
    ]),
  });
  b.step(eq('#a{側面積}', `π×#d{${f.n(l)}}×#b{${f.n(r)}}`), { label: '側面積の式を書く', desc: '側面積は $π×$#d{母線}$×$#b{底面の半径}', fig: fig.net({ hi: 'side', c: f.u(C), S: S0 }), why: whyFan(f, r, l) });
  b.step(eq('#a{側面積}', all ? `#a{${f.q(A)}}` : `#e{${cm2(A)}}`), { label: '側面積を計算する', desc: `$${f.n(l)}×${f.n(r)}=${f.n(qmul(l, r))}$。$π$ はうしろに書く`, fig: fig.net({ hi: all ? 'all' : 'side', c: f.u(C), S: S0, A: cm2(A) }) });
  if (!all) return A;
  return addTwo(b, f, S, A);
}
/** おうぎ形の弧の長さ ＝ 底面の円周 */
export function arcGroup(b: Builder, f: Fm, r: Rat, fig: ConeFig, h: Rat | null = null): void {
  const C = pi(dbl(r));
  b.group({
    label: '弧の長さを求める',
    goal: 'おうぎ形の#b{弧の長さ}を求める',
    desc: `弧の長さは、底面の円周と同じ $${f.pi(C.c)}$ cm`,
    quiz: choose('おうぎ形の#b{弧の長さ}は、何と同じ？', '底面の円の、まわりの長さ', [
      ['母線の長さ', '母線は、おうぎ形の半径になるよ'],
      ['底面の円の面積', '長さと面積は、くらべられないよ'],
      ['底面の円の直径', '組み立てたとき、弧は円のまわりを1周するよ'],
      h ? [`円錐の高さ`, '高さは立体の中にある長さで、展開図には出てこないよ'] : null,
    ]),
  });
  b.step(eq('弧の長さ', `2π×#b{${f.n(r)}}`), { label: '円周の式を書く', desc: '組み立てると、弧が底面の円のまわりに、ぴったりくっつく', ...fig.roll(b.figure!, `2π×${f.n(r)}'cm'`), why: whyArc(f, r, fig.rolls([0, 0.35, 0.7, 1], `2π×${f.n(r)}'cm'`)) });
  b.step(eq('弧の長さ', f.u(C)), { label: '弧の長さを計算する', desc: `$2×${f.n(r)}=${f.n(C.c)}$ だから、$${f.pi(C.c)}$`, fig: fig.net({ hi: 'edge', c: f.u(C) }) });
}

/* ---- 中心角を使う求め方 ---- */

export function solveFan(b: Builder, p: Of<'fan'>, f: Fm): Out {
  const { r, l, w } = p,
    fig = coneFig(r, null, l, false, f);
  const C = pi(dbl(r)),
    D = pi(dbl(l)),
    k = qdiv(r, l),
    ang = qmul(Q(360), k);
  const A = pi(qmul(r, l)),
    S = pi(sq(r));
  const deg = `${f.n(ang)}°`;
  b.start([], { label: '問題の図', desc: `底面の半径 $${f.n(r)}$ cm、#d{母線} $${f.n(l)}$ cm の円錐`, goal: w === 'ang' ? '側面のおうぎ形の中心角を求める' : w === 'l' ? '中心角を使って、側面積を求める' : '中心角を使って、表面積を求める', fig: fig.start() });
  b.add(eq('おうぎ形の半径', `#d{${f.u(l)}}`), {
    label: '展開図にひらく',
    goal: '側面のおうぎ形の、半径を見つける',
    desc: `側面をひらくとおうぎ形になる。その半径は、#d{母線}の $${f.n(l)}$ cm`,
    quiz: choose('おうぎ形の半径になるのは、どの長さ？', '#d{母線}', [
      ['底面の円の半径', '底面の半径は、下の小さい円の中にあるよ。おうぎ形の中心は、円錐の頂点'],
      ['円錐の高さ', '高さは立体の中にある長さだよ。ひらいた面の上には出てこない'],
      ['底面の円周', 'それは、おうぎ形の弧の長さになるよ'],
    ]),
    ...fig.open(b.figure!, fig.net({ hi: 'side' })),
    why: whyOpen(f, l, fig.opens([0, 0.34, 0.67, 1])),
  });
  arcGroup(b, f, r, fig);
  b.group({
    label: '中心角を求める',
    goal: '弧が円周の何倍かを調べて、#e{中心角}を求める',
    desc: `弧は円周の $${f.n(k)}$ 倍だから、中心角は $360×${f.n(k)}=${f.n(ang)}$ 度`,
    quiz: choose('#e{中心角}を求める式は、どれ？', `$360×[${f.pi(C.c)}/${f.pi(D.c)}]$`, [
      [`$360×[${f.pi(D.c)}/${f.pi(C.c)}]$`, '分母と分子が逆だよ。弧のほうが、円周より短い'],
      [`$180×[${f.pi(C.c)}/${f.pi(D.c)}]$`, '円をぜんぶ1周すると、何度かな'],
      [`$360×[${f.n(r)}/${f.pi(D.c)}]$`, '長さどうしをくらべよう。上に来るのは、弧の長さだよ'],
    ]),
  });
  b.step(eq('円ぜんぶの円周', `2π×#d{${f.n(l)}}`), { label: '円ぜんぶの円周', desc: `半径が母線と同じ $${f.n(l)}$ cm の円を考える`, fig: fig.net({ hi: 'side', c: f.u(C) }), why: whyAng(f, r, l, ang) });
  b.step(eq('円ぜんぶの円周', f.u(D)), { label: '円周を計算する', desc: `$2×${f.n(l)}=${f.n(D.c)}$ だから、$${f.pi(D.c)}$` });
  b.step(eq('#e{中心角}', `360×[${f.pi(C.c)}/${f.pi(D.c)}]`), { label: '中心角の式を書く', desc: `弧 $${f.pi(C.c)}$ は、円周 $${f.pi(D.c)}$ の何倍か。中心角も、360° の同じ倍になる`, fresh: true });
  b.step(eq('#e{中心角}', `360×${f.n(k)}`), { label: '約分する', desc: '$π$ どうしも約分できる' });
  b.step(eq('#e{中心角}', `#e{${deg}}`), { label: '中心角を計算する', desc: `$360×${f.n(k)}=${f.n(ang)}$`, fig: fig.net({ hi: 'side', c: f.u(C), ang: deg }) });
  if (w === 'ang') return { answer: `$${deg}$`, check: `底面の半径÷母線 でも求められる。$${f.n(r)}÷${f.n(l)}=${f.n(k)}$ だから、$360×${f.n(k)}=${f.n(ang)}$ で、同じ答えになる`, doneGoal: '中心角が求められた！' };
  fanArea(b, f, l, ang, k, A, fig, { c: f.u(C), ang: deg }, w === 'l', { C, D });
  if (w === 's') {
    baseCircle(b, f, r, fig, { ang: deg, A: f.u(A, 'cm2') });
    addTwo(b, f, S, A, { fig: fig.net({ hi: 'all', S: f.u(S, 'cm2'), A: f.u(A, 'cm2'), ang: deg }) });
  }
  return { answer: w === 'l' ? s2(f, A) : s2(f, tAdd(S, A)), check: `中心角を使わない公式 $π×$母線$×$半径 でも確かめる。$π×${f.n(l)}×${f.n(r)}=${f.q(A)}$ で、同じになった`, doneGoal: w === 'l' ? '側面積が求められた！' : '表面積が求められた！' };
}
/** [120/360] を約分するときの説明。何でわるかも言う */
export function down(f: Fm, ang: Rat, k: Rat): string {
  const g = ang.d === 1 ? gcdN(ang.n, 360) : 1;
  return g > 1 ? `$${f.n(ang)}$ と $360$ を、どちらも $${g}$ でわると、$${f.n(k)}$` : `$[${f.n(ang)}/360]=${f.n(k)}$`;
}
/** おうぎ形の面積を、中心角から */
function fanArea(b: Builder, f: Fm, l: Rat, ang: Rat, k: Rat, A: Qt, fig: ConeFig, lab: { c?: string; ang: string }, last: boolean, arc?: { C: Qt; D: Qt }): void {
  /* 中心角が整数にならないときは、角度のかわりに「弧÷円周」を使う（同じ割合で、分数の中に分数が入らない） */
  const byArc = arc && f.n(ang).startsWith('['),
    part = byArc ? `[${f.pi(arc.C.c)}/${f.pi(arc.D.c)}]` : `[${f.n(ang)}/360]`;
  b.group({
    label: 'おうぎ形の面積',
    goal: byArc ? '弧の割合を使って、#a{側面積}を求める' : '中心角を使って、#a{側面積}を求める',
    desc: `半径 $${f.n(l)}$ cm の円の $${f.n(k)}$ 倍で、$${f.u(A, 'cm2')}$`,
    quiz: choose('おうぎ形の面積の式は、どれ？', `$π×${f.n(l)}^2×${part}$`, [
      [`$2π×${f.n(l)}×${part}$`, 'それは、弧の長さの式だよ。面積は、半径を2回かける'],
      byArc ? [`$π×${f.n(l)}×${part}$`, '円の面積は、半径を2回かけるよ'] : [`$π×${f.n(l)}^2×[${f.n(ang)}/180]$`, '円ぜんぶは 360° だよ'],
      [`$π×${f.n(l)}^2$`, 'それは、円ぜんぶの面積だよ。おうぎ形は、その一部'],
    ]),
  });
  b.step(eq('#a{側面積}', `π×#d{${f.n(l)}^2}×${part}`), {
    label: '面積の式を書く',
    desc: byArc ? '円ぜんぶの面積に、弧の割合（弧÷円周）をかける' : '円ぜんぶの面積に、中心角の割合をかける',
    fig: fig.net({ hi: 'side', ...lab }),
    why: why(byArc ? 'なぜ、弧÷円周 をかけるの？' : 'なぜ、中心角÷360 をかけるの？', byArc ? '弧が円周の何倍かと、面積が円ぜんぶの何倍かは、同じ割合になるから。' : 'おうぎ形は、円を中心角の分だけ切り取った形。面積も、円ぜんぶの同じ割合になる。', [
      { lines: [eq('円ぜんぶ', `π×${f.n(l)}^2=${f.pi(sq(l))}`), eq('割合', `${part}=${f.n(k)}`), eq('おうぎ形', `${f.pi(sq(l))}×${f.n(k)}=${f.q(A)}`)], note: 'ピザを切り分けるのと同じ。中心角が大きいほど、広くなる' },
    ], '弧の長さは $2π×$半径、面積は $π×$半径の2乗。どちらに割合をかけるのか、たしかめよう。'),
  });
  b.step(eq('#a{側面積}', `π×#d{${f.n(l)}^2}×${f.n(k)}`), { label: '約分する', desc: last && !arc ? down(f, ang, k) : `$${part}=${f.n(k)}$。${arc ? 'さっき求めた、弧と円周の割合と同じ' : '弧の長さのときと、同じ割合'}` });
  b.step(eq('#a{側面積}', `${f.pi(sq(l))}×${f.n(k)}`), { label: '2乗を計算する', desc: `$${f.n(l)}×${f.n(l)}=${f.n(sq(l))}$` });
  b.step(eq('#a{側面積}', last ? `#e{${f.u(A, 'cm2')}}` : `#a{${f.q(A)}}`), { label: '側面積を計算する', desc: `$${f.n(sq(l))}×${f.n(k)}=${f.n(A.c)}$ だから、$${f.q(A)}$`, fig: fig.net({ hi: 'side', ...lab, A: f.u(A, 'cm2') }) });
}
/** 底面の円の面積（展開図の上で） */
function baseCircle(b: Builder, f: Fm, r: Rat, fig: ConeFig, lab: { ang?: string; A?: string }): void {
  const S = pi(sq(r)),
    plan = circlePlan(f, r);
  b.group({ label: '底面積を求める', goal: '#b{底面}の円の面積を求める', desc: `円の面積は $${f.u(S, 'cm2')}$` });
  b.step(eq('#b{底面積}', plan.rows[0].m), { label: plan.rows[0].label, desc: plan.rows[0].desc, fig: fig.net({ hi: 'base', ...lab }), why: whyCircle(f, r) });
  b.step(eq('#b{底面積}', `#b{${plan.rows[1].m}}`), { label: plan.rows[1].label, desc: plan.rows[1].desc, fig: fig.net({ hi: 'base', S: f.u(S, 'cm2'), ...lab }) });
}

/** おうぎ形から円錐をつくる */
export function solveFan2(b: Builder, p: Of<'fan2'>, f: Fm): Out {
  const { l, g, w } = p;
  const k = qdiv(g, Q(360)),
    r = qmul(l, k);
  const fig = new ConeFig(r, null, l, { r: 'r', l: f.u(l) }),
    fig2 = coneFig(r, null, l, false, f);
  const C = pi(dbl(r)),
    A = pi(qmul(r, l)),
    S = pi(sq(r));
  const deg = `${f.n(g)}°`;
  b.start([], { label: '問題の図', desc: `側面は、半径 $${f.n(l)}$ cm、中心角 $${deg}$ のおうぎ形`, goal: w === 'r' ? '底面の円の半径を求める' : w === 'l' ? '円錐の側面積を求める' : '円錐の表面積を求める', fig: fig.net({ hi: 'all', ang: deg }) });
  if (w !== 'l') {
    b.group({
      label: '弧の長さを求める',
      goal: 'おうぎ形の#b{弧の長さ}を求める',
      desc: `$2π×${f.n(l)}×[${f.n(g)}/360]=${f.pi(C.c)}$`,
      quiz: choose('おうぎ形の#b{弧の長さ}の式は、どれ？', `$2π×${f.n(l)}×[${f.n(g)}/360]$`, [
        [`$π×${f.n(l)}^2×[${f.n(g)}/360]$`, 'それは、おうぎ形の面積の式だよ'],
        [`$2π×${f.n(l)}$`, 'それは、円ぜんぶの円周だよ。おうぎ形は、その一部'],
        [`$2π×${f.n(l)}×[${f.n(g)}/180]$`, '円ぜんぶは 360° だよ'],
      ]),
    });
    b.step(eq('弧の長さ', `2π×#d{${f.n(l)}}×[${f.n(g)}/360]`), { label: '弧の長さの式を書く', desc: `半径 $${f.n(l)}$ cm の円周の、$[${f.n(g)}/360]$ 倍`, fig: fig.net({ hi: 'side', ang: deg }), why: whyPart(f, r, l, g) });
    b.step(eq('弧の長さ', `2π×#d{${f.n(l)}}×${f.n(k)}`), { label: '約分する', desc: down(f, g, k) });
    b.step(eq('弧の長さ', f.u(C)), { label: '弧の長さを計算する', desc: `$2×${f.n(l)}×${f.n(k)}=${f.n(C.c)}$ だから、$${f.pi(C.c)}$`, fig: fig.net({ hi: 'side', ang: deg, c: f.u(C) }) });
    b.group({
      label: '底面の半径を求める',
      goal: '弧の長さ＝底面の円周 から、#b{半径}を求める',
      desc: `$2π×$半径$=${f.pi(C.c)}$ だから、半径は $${f.n(r)}$ cm`,
      quiz: choose('底面の半径を $r$ cm とすると、どの式になる？', `$2πr=${f.pi(C.c)}$`, [
        [`$πr^2=${f.pi(C.c)}$`, '左の式は、円の面積だよ。くらべているのは、長さどうし'],
        [`$2πr=${f.n(l)}$`, `$${f.n(l)}$ cm は母線だよ。底面の円周と同じになるのは？`],
        [`$πr=${f.pi(C.c)}$`, '円周は、直径×π だよ。半径のときは？'],
      ]),
    });
    b.step(eq('2π#b{r}', f.pi(C.c)), { label: '式を立てる', desc: '組み立てると、弧は底面の円のまわりにぴったりくっつく', ...fig.roll(b.figure!, f.u(C), { ang: deg }), why: whyArc(f, r, fig2.rolls([0, 0.35, 0.7, 1], f.u(C))) });
    b.step(eq('#b{r}', per(f.pi(C.c), '2π')), { label: '両辺を2πでわる', desc: '半径だけにするために、両辺を $2π$ でわる' });
    b.step(eq('#b{r}', w === 'r' ? `#e{${f.u(r)}}` : `#b{${f.n(r)}}`), { label: '半径を計算する', desc: `$π$ どうしを約分して、$${f.n(C.c)}÷2=${f.n(r)}$`, fig: fig2.net({ hi: 'base', ang: deg }) });
    if (w === 'r') return { answer: `$${f.u(r)}$`, check: `底面の円周は $2π×${f.n(r)}=${f.pi(C.c)}$ で、おうぎ形の弧の長さと同じになる`, doneGoal: '底面の半径が求められた！' };
  }
  fanArea(b, f, l, g, k, A, w === 'l' ? fig : fig2, { ang: deg }, w === 'l');
  if (w === 's') {
    baseCircle(b, f, r, fig2, { ang: deg, A: f.u(A, 'cm2') });
    addTwo(b, f, S, A, { fig: fig2.net({ hi: 'all', S: f.u(S, 'cm2'), A: f.u(A, 'cm2'), ang: deg }) });
  }
  return {
    answer: w === 'l' ? s2(f, A) : s2(f, tAdd(S, A)),
    check: w === 'l' ? `弧の長さから確かめる。弧は $2π×${f.n(l)}×${f.n(k)}=${f.pi(C.c)}$ になる。$[1/2]×$弧$×$半径 で計算すると、$[1/2]×${f.pi(C.c)}×${f.n(l)}=${f.q(A)}$ で、同じになった` : `側面積を $π×$母線$×$半径 で確かめる。$π×${f.n(l)}×${f.n(r)}=${f.q(A)}$ で、同じになった`,
    doneGoal: w === 'l' ? '側面積が求められた！' : '表面積が求められた！',
  };
}

/* ---- 底面積と高さが分かっている立体 ---- */

const PENTA: P2[] = [[0, 0], [3, -0.2], [4.4, 1.8], [2.4, 3.6], [-0.4, 2.4]];
/** 錐では、手前の辺が高さの点線と重ならないように、少しまわした五角形を使う */
const PENTA2: P2[] = [-126, -54, 18, 90, 162].map((t): P2 => [2.5 * Math.cos((t + 41) * RAD), 2.5 * Math.sin((t + 41) * RAD)]);
/** 底面積に π がついていれば、底面は円 */
export const areaName = (p: Of<'area'>): string => (p.S.pi ? (p.s === 'pri' ? '円柱' : '円錐') : p.s === 'pri' ? '五角柱' : '五角錐');
export function solveArea(b: Builder, p: Of<'area'>, f: Fm): Out {
  const S = p.S,
    a = f.u(S, 'cm2'),
    n = f.q(S),
    seed = seedOf(S.c, p.h),
    name = areaName(p),
    face = S.pi ? '円' : '五角形',
    /* 図にだけ使う、だいたいの半径 */
    r = Q(Math.max(1, Math.round(Math.sqrt(qnum(S.c)) * 10)), 10);
  const plan: Plan = { face, other: S.pi ? 'まがった面' : '長方形', rows: [], S, q: '', ng: [] };
  const start = (fig: Scene): Builder => b.start([], { label: '問題の図', desc: `#b{底面積}は $${a}$、#c{高さ}は $${f.n(p.h)}$ cm`, goal: goalOf('v'), fig });
  if (p.s === 'pri') {
    const fig = S.pi ? new CylFig(r, p.h, { h: f.u(p.h) }) : new PrismFig(name, { b: PENTA, need: [] }, p.h, f.u(p.h), { width: Math.max(3, Math.sqrt(qnum(S.c))) });
    start(fig.given(a));
    const V = tMul(S, p.h);
    b.add(eq('体積', '#b{底面積}×#c{高さ}'), {
      label: '体積の式を書く',
      goal: '底面積と高さから、体積の式を書く',
      desc: `底面が${face}でも、柱の体積は 底面積×高さ`,
      quiz: choose(`この${name}の体積は、どうやって求める？`, '#b{底面積} × #c{高さ}', [
        [S.pi ? '円の半径を求めてから計算する' : '五角形の辺の長さをはかってから計算する', 'もう底面積が分かっているよ。それに高さをかけよう'],
        ['#b{底面積} × #c{高さ} $×[1/3]$', '$[1/3]$ をかけるのは、先がとがった立体（錐）のときだよ'],
        ['#b{底面積} $×2$ ＋ #c{高さ}', '表面積の式とまざっているよ。体積は、積み重なった量'],
      ]),
      fig: fig.given(a),
      why: whyLayers(f, S, p.h, fig.grows([0.02, 0.35, 0.7, 1], a), S.pi),
    });
    b.group({
      label: '数を入れて計算する',
      goal: '底面積に高さをかける',
      desc: `$${n}×${f.n(p.h)}=${f.q(V)}$。単位は cm³`,
      quiz: choose('体積は、どれ？', v3(f, V), [
        [`$${f.u(V, 'cm2')}$`, 'cm² は面積の単位だよ'],
        [`$${f.u(tMul(V, THIRD), 'cm3')}$`, 'これは柱だから、$[1/3]$ はかけないよ'],
        S.pi ? [`$${f.u(qt(V.c), 'cm3')}$`, '底面積についていた $π$ が、消えてしまっているよ'] : [`$${f.u(tAdd(S, qt(p.h)), 'cm3')}$`, 'たすのではなく、高さの分だけ積み重ねるよ'],
      ]),
    });
    b.step(eq('体積', `#b{${n}}×#c{${f.n(p.h)}}`), { label: '数を入れる', desc: `底面が、高さ $${f.n(p.h)}$ cm のぶんだけ積み重なる`, ...fig.stack(b.figure!, a) });
    b.step(eq('体積', `#e{${f.u(V, 'cm3')}}`), { label: '計算して単位をつける', desc: `$${n}×${f.n(p.h)}=${f.q(V)}$`, fig: fig.total(a, f.u(V, 'cm3')) });
    return { answer: v3(f, V), check: `逆にたどってみる。体積 $${f.q(V)}$ を高さ $${f.n(p.h)}$ でわると $${n}$ で、底面積にもどる`, doneGoal: '体積が求められた！' };
  }
  let tip: TipFig;
  if (S.pi) {
    const fig = new ConeFig(r, p.h, null, { h: f.u(p.h) });
    tip = { start: () => fig.given(a), ghost: () => fig.ghost({ hi: true }), face: () => fig.given(a), toFace: (from) => fig.toFace(from), stack: (from, s) => fig.stack(from, s), melt: (from, v) => fig.melt(from, v) };
  } else {
    const fig = new PyrFig('五角錐', PENTA2, 4.2, { h: f.u(p.h) });
    tip = { start: () => fig.given(a), ghost: () => fig.ghost(), face: () => fig.given(a), toFace: (from) => fig.toFace(from), stack: (from, s) => fig.stack(from, s), melt: (from, v) => fig.melt(from, v) };
  }
  start(tip.start());
  const col = S.pi ? '円柱' : '五角柱';
  const V = tipVolume(b, f, plan, tip, p.h, { seed, name, col, kind: S.pi ? 'cone' : 'pyr', l: null, given: true });
  return { answer: v3(f, V), check: tipCheck(f, S, p.h, V, col), doneGoal: '体積が求められた！' };
}
export type { Quiz };
