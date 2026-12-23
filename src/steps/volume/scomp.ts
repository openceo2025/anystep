/* 組み合わせた立体・くりぬいた立体・回転体・上を切り取った円錐の途中式。
 *
 * 体積：2つの立体に分ける → 1つずつ体積 → たす（ひく）
 * 表面積：外から見える面に色をつける → 1つずつ面積 → たす。くっついている面は入れない。 */
import { cancel, choose, dbl, eq, pi, Q, qadd, qdiv, qeq, qmul, qnum, qsub, say, seedOf, sq, THIRD, tMul, type Builder, type CombShape, type Fm, type Line, type Of, type Qt, type Quiz, type Rat, type RevShape } from './base.ts';
import { CompFig, type CLab, type Dims, type Form, type Paint } from './fcomp.ts';
import type { El, Look, P2, Pen, Scene } from './figs.ts';
import type { Shot } from './fprism.ts';
import { BallFig, CylFig } from './fround.ts';
import { ballSurface, ballV, ballVolume } from './sball.ts';
import { coneCheck, coneFig, coneSurface, tipCheck, tipVolume, type Out } from './scone.ts';
import { circlePlan, cylCheck, cylSurface, goalOf, volSteps } from './sprism.ts';
import { why } from '../../kit/build.ts';
import type { Why } from '../../kit/theme.ts';
import { whyCircle, whyCube, whyFan, whyHeight, whyJoin, whyPi, whyReduce, whyRoll, whySpin, whySplit, whyThird, thirdOf } from './whys.ts';

/* ---- 部分の立体 ---- */

type Solid = 'cyl' | 'cone' | 'half';
interface Piece {
  form: Solid;
  /** 画面での名前（「大きい円柱」） */
  name: string;
  pen: 'a' | 'd';
  r: Rat;
  /** 円柱・円錐の高さ */
  h: Rat | null;
  /** 円錐の母線（書いてあれば、まちがいの選択肢に使う） */
  l?: Rat | null;
}
const volOf = (x: Piece): Qt => (x.form === 'half' ? tMul(ballV(x.r), Q(1, 2)) : tMul(pi(qmul(sq(x.r), x.h!)), x.form === 'cone' ? THIRD : Q(1)));

/** 1つの部分の体積の式（はじめの行から、答えの前まで） */
function pieceRows(f: Fm, x: Piece): { m: string; label: string; desc: string }[] {
  const r = f.n(x.r),
    S = sq(x.r);
  const sqRow = (m: string): { m: string; label: string; desc: string } => ({ m, label: '2乗を計算する', desc: `$${r}×${r}=${f.n(S)}$` });
  if (x.form === 'cyl') return [{ m: `π×#b{${r}^2}×#c{${f.n(x.h!)}}`, label: `${x.name}の式を書く`, desc: `底面の円の面積に、高さ $${f.n(x.h!)}$ cm をかける` }, sqRow(`${f.pi(S)}×${f.n(x.h!)}`)];
  if (x.form === 'half') {
    const c3 = qmul(S, x.r),
      cut = c3.d === 1 && c3.n % 3 === 0;
    return [
      { m: `[4/3]π×#b{${r}^3}×[1/2]`, label: `${x.name}の式を書く`, desc: '球の体積 $[4/3]πr^3$ の、ちょうど半分' },
      { m: `[4/3]π×${f.n(qmul(S, x.r))}×[1/2]`, label: '3乗を計算する', desc: `$${r}×${r}×${r}=${f.n(qmul(S, x.r))}$` },
      { m: `[2/3]π×${f.n(c3)}`, label: '分数どうしをかける', desc: '$[4/3]×[1/2]=[2/3]$' },
      ...(cut ? [{ m: `[2/~{3}{1}]π×~{${c3.n}}{${c3.n / 3}}`, label: '3 で約分する', desc: `$${c3.n}÷3=${c3.n / 3}$` }] : []),
    ];
  }
  const c = cancel(3, [{ v: S, pi: true }, { v: x.h! }], f);
  return [
    { m: `[1/3]×π×#b{${r}^2}×#c{${f.n(x.h!)}}`, label: `${x.name}の式を書く`, desc: `底面の円の面積に、高さ $${f.n(x.h!)}$ cm をかけて、その $[1/3]$` },
    sqRow(`[1/3]×${f.pi(S)}×${f.n(x.h!)}`),
    ...(c ? [{ m: c, label: '3 で約分する', desc: S.d === 1 && S.n % 3 === 0 ? `$${S.n}÷3=${S.n / 3}$` : `$${f.n(x.h!)}÷3=${f.n(qmul(x.h!, THIRD))}$` }] : []),
  ];
}
/** 最後のかけ算を、数で言う（約分したあとの数で） */
function lastMul(f: Fm, x: Piece, V: Qt): string {
  const S = sq(x.r),
    end = `$${f.q(V)}$`;
  if (x.form === 'cyl') return `$${f.n(S)}×${f.n(x.h!)}=${f.n(V.c)}$ だから、${end}`;
  const [a, b] = x.form === 'half' ? [Q(2), qmul(S, x.r)] : [S, x.h!];
  if (a.d === 1 && b.d === 1 && (a.n % 3 === 0 || b.n % 3 === 0)) return `$${a.n % 3 ? `${a.n}×${b.n / 3}` : `${a.n / 3}×${b.n}`}=${f.n(V.c)}$ だから、${end}`;
  return `$${f.n(a)}×${f.n(b)}=${f.n(qmul(a, b))}$。それを 3 でわって、${end}`;
}
/** 1つの部分の体積を求めるまとまり */
function pieceGroup(b: Builder, f: Fm, x: Piece, o: { fig: Scene | Shot; last: Scene; quiz?: boolean; other?: Rat | null; why?: Why }): Qt {
  const V = volOf(x),
    rows = pieceRows(f, x),
    r = f.n(x.r);
  const L = `#${x.pen}{${x.name}}`;
  const ng: ([string, string] | null)[] =
    x.form === 'cyl'
      ? [
          [`$[1/3]×π×${r}^2×${f.n(x.h!)}$`, '$[1/3]$ をかけるのは、先がとがった円錐のときだよ'],
          o.other ? [`$π×${r}^2×${f.n(o.other)}$`, `高さは、どこからどこまでかな。図の${x.name}だけを見よう`] : null,
          [`$2π×${r}×${f.n(x.h!)}$`, 'それは側面積の式だよ。体積は、底面の円の面積×高さ'],
          [`$${r}^2×${f.n(x.h!)}$`, '円の面積には、$π$ もかけるよ'],
        ]
      : x.form === 'cone'
        ? [
            [`$π×${r}^2×${f.n(x.h!)}$`, 'それは円柱の体積だよ。先がとがっているときは？'],
            x.l ? [`$[1/3]×π×${r}^2×${f.n(x.l)}$`, `$${f.n(x.l)}$ cm は、ななめの母線だよ。まっすぐ上にはかった高さを使おう`] : null,
            o.other ? [`$[1/3]×π×${r}^2×${f.n(o.other)}$`, `高さは、どこからどこまでかな。図の${x.name}だけを見よう`] : null,
            [`$[1/2]×π×${r}^2×${f.n(x.h!)}$`, '錐は、柱の何分の1だったかな'],
          ]
        : [
            [`$[4/3]π×${r}^3$`, 'それは、球ぜんぶの体積だよ。いまは半分だけ'],
            [`$4π×${r}^2×[1/2]$`, 'それは表面積の式だよ。体積は、半径を3回かける'],
            [`$[1/3]×π×${r}^3$`, 'それは円錐の体積だよ。球の公式を思い出そう'],
          ];
  b.group({ label: `${x.name}の体積`, goal: `${L}の体積を求める`, desc: `${L}の体積は $${f.q(V)}$`, quiz: o.quiz === false ? undefined : choose(`${L}の体積の式は、どれ？`, `$${rows[0].m.replace(/#[abcd]\{([^{}]*)\}/g, '$1')}$`, ng) });
  const w = o.why ?? (x.form === 'cyl' ? whyCircle(f, x.r) : x.form === 'cone' ? whyThird('cone', f.u(pi(qmul(sq(x.r), x.h!)), 'cm3')) : whyCube(f, x.r));
  rows.forEach((y, i) => b.step(eq(L, y.m), { label: y.label, desc: y.desc, ...(i === 0 ? { ...('tween' in o.fig ? o.fig : { fig: o.fig }), why: w } : {}) }));
  b.step(eq(L, `#${x.pen}{${f.q(V)}}`), { label: '計算する', desc: lastMul(f, x, V), fig: o.last });
  return V;
}

/** 動き（tween）から、順に動く図のならびをつくる（「なぜ？」の中で使う） */
const frames = (s: Shot, ts: readonly number[]): Scene[] => [...ts.map((t) => s.tween(t)), s.fig];

/* ---- 体積 ---- */

interface Comp {
  form: Form;
  fig: CompFig;
  /** 立体の名前（「円柱の上に円錐をのせた立体」） */
  name: string;
  A: Piece;
  B: Piece;
  hole: boolean;
}
export function compVolume(b: Builder, f: Fm, c: Comp, seed: number): Qt {
  const { fig, A, B, hole } = c,
    frus = c.form === 'frus',
    gone = frus ? '切り取った' : 'くりぬいた',
    op = hole ? '-' : '+';
  const nA = `#a{${A.name}}`,
    nB = `#d{${B.name}}`;
  const shot = fig.split(b.figure!);
  const big: Paint = { side: { pen: 'a', fill: 0.22 }, top: { pen: 'a', fill: 0.22 } };
  const quiz: Quiz[] = hole
    ? choose('体積は、どうやって求める？', `${nA} − ${nB}`, [
        [`${nA} ＋ ${nB}`, `${B.name}の所は、なくなっている部分だよ。たすのかな、ひくのかな`],
        [`${nA} だけ`, `${B.name}の分だけ、もとの${A.name}より小さくなっているよ`],
        [`${nB} − ${nA}`, '大きいほうから、小さいほうをひこう'],
      ])
    : choose('体積は、どうやって求める？', `${nA} ＋ ${nB}`, [
        [`${nA} − ${nB}`, 'くっついて、大きくなっている立体だよ'],
        [`${nA} × ${nB}`, '分けた立体の体積は、合わせるときにたすよ'],
        [`${nA} だけ`, `${B.name.startsWith('上の') ? '' : '上の'}${B.name}も、立体の一部だよ`],
      ]);
  b.add(eq('体積', `${nA}${op}${nB}`), {
    label: frus ? 'もとの円錐を考える' : hole ? 'くりぬく前を考える' : '2つの立体に分ける',
    goal: '公式が使える立体に分けて、求め方を決める',
    desc: frus ? `切り取る前の${nA}から、上の${nB}をひく` : hole ? `${nA}から、くりぬいた${nB}をひく` : `${nA}と${nB}に分けて、あとでたす`,
    quiz,
    ...(frus ? { fig: fig.look(big) } : shot),
    why: whySplit(frames(shot, [0.17, 0.5]), hole, A.name, B.name, frus ? '切り取' : 'くりぬ'),
  });
  const va = volOf(A),
    vb = volOf(B),
    a3 = f.u(va, 'cm3'),
    b3 = f.u(vb, 'cm3');
  pieceGroup(b, f, A, { fig: frus ? fig.look(big) : fig.part('A'), last: frus ? fig.look(big, { more: [bigV(fig, a3)], skip: 'kl' }) : fig.part('A', a3), other: B.h ?? null });
  const same = A.form === B.form;
  pieceGroup(b, f, B, {
    fig: frus ? shot : fig.part('B'),
    last: fig.part('B', b3),
    other: A.h ?? null,
    quiz: !same || seed % 2 === 0,
    ...(same ? { why: B.form === 'cone' ? whyReduce(f.pi(sq(B.r)), f.n(B.h!), 3, thirdOf(f, sq(B.r), B.h!, 'π'), f.q(vb)) : whySame(f, A, B) } : {}),
  });
  const T = pi(op === '+' ? qadd(va.c, vb.c) : qsub(va.c, vb.c));
  b.group({
    label: hole ? 'ひいて答えを出す' : 'たして答えを出す',
    goal: hole ? `${gone}分をひいて、体積を求める` : '2つの体積をたして、全体の体積を求める',
    desc: `$${f.q(va)}${op}${f.q(vb)}=${f.q(T)}$。単位は cm³`,
    quiz: choose('$π$ のついた数を計算すると、どれ？', `$${f.q(va)}${op}${f.q(vb)}=${f.q(T)}$`, [
      [`$${f.q(va)}${op}${f.q(vb)}=${f.n(T.c)}$`, '$π$ が消えてしまっているよ'],
      hole ? [`$${f.q(va)}+${f.q(vb)}=${f.pi(qadd(va.c, vb.c))}$`, `${gone}分は、なくなっているよ`] : [`$${f.q(va)}+${f.q(vb)}=${f.n(T.c)}π^2$`, 'たし算では、$π$ は $π$ のまま。$x+x$ が $x^2$ にならないのと同じ'],
      [`$${f.q(va)}×${f.q(vb)}$`, '2つの体積は、かけ算ではないよ'],
    ]),
  });
  const j = fig.join(b.figure!, f.u(T, 'cm3'));
  b.step(eq('体積', `#a{${f.q(va)}}${op}#d{${f.q(vb)}}`), { label: '数を入れる', desc: hole ? `${A.name}から、${B.name}をひく` : `${A.name}と${B.name}をたす`, why: whyPi(f, va.c, vb.c, op) });
  b.step(eq('体積', `#e{${f.u(T, 'cm3')}}`), { label: '計算して単位をつける', desc: `$${f.n(va.c)}${op}${f.n(vb.c)}=${f.n(T.c)}$ だから、$${f.q(T)}$`, ...j });
  return T;
}
const bigV = (fig: CompFig, v: string): El => ({ k: 'txt', id: 'V', p: [0, fig.h * 0.94 * 0.24], v, pen: 'a', bold: true, size: 17, box: true });
const whySame = (f: Fm, A: Piece, B: Piece): Why =>
  why('2つの円柱は、何がちがうの？', `式の形は同じ。ちがうのは、入れる#b{半径}と#c{高さ}だけ。`, [
    { lines: [eq(A.name, `π×#b{${f.n(A.r)}^2}×#c{${f.n(A.h!)}}`), eq(B.name, `π×#b{${f.n(B.r)}^2}×#c{${f.n(B.h!)}}`)], note: 'どちらの円柱の長さなのか、図で1つずつ確かめる' },
  ], '半径が2倍になると、底面積は 2倍ではなく **4倍** になる。大きさのちがいに気をつけよう。');

/* ---- 表面積 ---- */

interface Side {
  name: string;
  pen: Pen;
  paint: Paint;
  S: Rat;
  rows: { m: string; label: string; desc: string }[];
  ng: ([string, string] | null)[];
  why: (o: CompFig) => Why;
  /** 式に書くときの倍（輪が上下に2つ、など） */
  times?: number;
  /** 同じ種類の側面が2つあるとき、2つ目では同じ説明をくり返さず、ちがう所を見せる */
  kind?: 'cyl' | 'cone';
}
/** 同じ種類の側面の、2つ目の「なぜ？」 */
const whySecond = (a: Side, b: Side): Why =>
  b.kind === 'cyl'
    ? why('2つの側面は、どこがちがうの？', 'どちらも、ひらくと長方形。たてはその円柱の#c{高さ}、横はその円柱の円周になる。', [{ lines: [eq(`#${a.pen}{${a.name}}`, a.rows[0].m), eq(`#${b.pen}{${b.name}}`, b.rows[0].m)], note: 'どの円の#b{半径}なのか、図で1つずつ確かめる' }], '半径がちがえば、円周もちがう。同じ数を使いまわさないように。')
    : qeq(a.S, b.S)
      ? why('もう1つの円錐も、同じ計算でいいの？', 'いい。底面の円も#d{母線}も同じ長さだから、側面のおうぎ形は合同になる。', [{ lines: [eq(`#${a.pen}{${a.name}}`, a.rows[0].m), eq(`#${b.pen}{${b.name}}`, b.rows[0].m)], note: '同じ面積が、2つ分ある' }], '2つ目をたすのを、わすれないように。')
      : why('2つの円錐は、どこがちがうの？', '底面の円は同じだから、#b{半径}も同じ。ちがうのは、#d{母線}の長さだけ。', [{ lines: [eq(`#${a.pen}{${a.name}}`, a.rows[0].m), eq(`#${b.pen}{${b.name}}`, b.rows[0].m)], note: 'どちらの円錐の#d{母線}なのか、図で1つずつ確かめる' }], 'まっすぐ上にはかった高さではなく、ななめの長さを使う。');
const COL = { side: { pen: 'a', fill: 0.34 }, top: { pen: 'd', fill: 0.34 }, base: { pen: 'b', fill: 0.42 } } as const satisfies Record<string, Look>;
const sideCyl = (f: Fm, name: string, r: Rat, h: Rat, pen: 'a' | 'd', key: 'side' | 'top' | 'in'): Side => {
  const S = qmul(dbl(r), h);
  return {
    name,
    pen,
    paint: { [key]: { pen, fill: 0.36 } },
    S,
    rows: [
      { m: `#c{${f.n(h)}}×(2π×#b{${f.n(r)}})`, label: '側面積の式を書く', desc: `ひらくと、たてが高さの $${f.n(h)}$ cm、横が円周の長方形になる` },
      { m: `#c{${f.n(h)}}×${f.pi(dbl(r))}`, label: '円周を計算する', desc: `$2×${f.n(r)}=${f.n(dbl(r))}$ だから、$${f.pi(dbl(r))}$` },
      { m: `#${pen}{${f.pi(S)}}`, label: '計算する', desc: `$${f.n(h)}×${f.n(dbl(r))}=${f.n(S)}$` },
    ],
    ng: [
      [`$${f.n(h)}×π×${f.n(r)}^2$`, 'それは体積の式だよ。長方形の横は、円の面積ではなく円周'],
      [`$${f.n(h)}×${f.n(dbl(r))}$`, '横の長さは、直径ではなく円周だよ'],
      [`$[1/2]×${f.n(h)}×(2π×${f.n(r)})$`, '側面は長方形だから、半分にはしないよ'],
    ],
    why: () => whyRoll(f, r, new CylFig(r, h, { r: f.u(r), h: f.u(h) }).rolls([0, 0.35, 0.7, 1], f.u(pi(dbl(r))))),
    kind: 'cyl',
  };
};
const sideCone = (f: Fm, name: string, r: Rat, l: Rat, h: Rat | null, pen: 'a' | 'd', key: 'side' | 'top' | 'in'): Side => {
  const S = qmul(r, l);
  return {
    name,
    pen,
    paint: { [key]: { pen, fill: 0.36 } },
    S,
    rows: [
      { m: `π×#d{${f.n(l)}}×#b{${f.n(r)}}`, label: '側面積の式を書く', desc: '円錐の側面積は $π×$母線$×$半径' },
      { m: `#${pen}{${f.pi(S)}}`, label: '計算する', desc: `$${f.n(l)}×${f.n(r)}=${f.n(S)}$` },
    ],
    ng: [
      h ? [`$π×${f.n(h)}×${f.n(r)}$`, `$${f.n(h)}$ cm は高さだよ。側面のおうぎ形の半径は、ななめの母線`] : null,
      [`$π×${f.n(l)}^2$`, 'それは、半径が母線の円ぜんぶの面積だよ'],
      [`$[1/3]×π×${f.n(r)}^2×${f.n(l)}$`, 'それは体積の式だよ。いまは面の広さを求める'],
    ],
    why: () => whyFan(f, r, l),
    kind: 'cone',
  };
};
const sideHalf = (f: Fm, name: string, r: Rat, pen: 'a' | 'd', key: 'side' | 'top' | 'in'): Side => {
  const S = dbl(sq(r));
  return {
    name,
    pen,
    paint: { [key]: { pen, fill: 0.36 } },
    S,
    rows: [
      { m: `4π×#b{${f.n(r)}^2}×[1/2]`, label: '丸い面の式を書く', desc: '球の表面積 $4πr^2$ の、ちょうど半分' },
      { m: `4π×${f.n(sq(r))}×[1/2]`, label: '2乗を計算する', desc: `$${f.n(r)}×${f.n(r)}=${f.n(sq(r))}$` },
      { m: `${f.pi(dbl(S))}×[1/2]`, label: '球の表面積を計算', desc: `$4×${f.n(sq(r))}=${f.n(dbl(S))}$ だから、球ぜんぶなら $${f.pi(dbl(S))}$` },
      { m: `#${pen}{${f.pi(S)}}`, label: '半分にする', desc: `$${f.n(dbl(S))}÷2=${f.n(S)}$` },
    ],
    ng: [
      [`$4π×${f.n(r)}^2$`, 'それは、球ぜんぶの表面積だよ'],
      [`$[4/3]π×${f.n(r)}^3×[1/2]$`, 'それは体積の式だよ。面積は、半径を2回かける'],
      [`$π×${f.n(r)}^2$`, 'それは、平らな円の面積だよ'],
    ],
    why: () =>
      why('半球の丸い面は、円いくつ分？', '球の表面積は、同じ半径の円の4つ分。その半分だから、円**2つ分**になる。', [{ lines: [eq('円1つ', f.pi(sq(r))), eq('丸い面', `${f.pi(sq(r))}×2=${f.pi(S)}`)], note: '4つ分の半分は、2つ分' }], key === 'in' ? '半球の平らな円の所は、くりぬいたあとの**あな**で、面が無い。だから、ここではたさない。' : '平らな円は、ほかの立体とくっついていて見えない。だから、ここではたさない。'),
  };
};
const disk = (f: Fm, name: string, r: Rat, paint: Paint, other?: Rat): Side => ({
  name,
  pen: 'b',
  paint,
  S: sq(r),
  rows: [
    { m: `π×${f.n(r)}^2`, label: '円の面積の式を書く', desc: `半径 $${f.n(r)}$ cm の円` },
    { m: `#b{${f.pi(sq(r))}}`, label: '計算する', desc: `$${f.n(r)}×${f.n(r)}=${f.n(sq(r))}$` },
  ],
  ng: [
    [`$2π×${f.n(r)}$`, 'それは円周だよ。面積は、半径を2回かける'],
    [`$${f.n(r)}^2$`, '$π$ をわすれているよ'],
    [`$π×${f.n(dbl(r))}^2$`, other && qeq(other, dbl(r)) ? 'それは、もう1つの大きい円の面積だよ' : `$${f.n(dbl(r))}$ cm は直径だよ`],
  ],
  why: () => whyCircle(f, r),
});
const ring = (f: Fm, name: string, R: Rat, r: Rat, paint: Paint, times?: number): Side => {
  const S = qsub(sq(R), sq(r));
  return {
    name,
    pen: 'b',
    paint,
    S,
    times,
    rows: [
      { m: `π×${f.n(R)}^2-π×${f.n(r)}^2`, label: '輪の面積の式を書く', desc: `大きい円から、小さい円をひいた形` },
      { m: `${f.pi(sq(R))}-${f.pi(sq(r))}`, label: '2乗を計算する', desc: `$${f.n(R)}^2=${f.n(sq(R))}$、$${f.n(r)}^2=${f.n(sq(r))}$` },
      { m: `#b{${f.pi(S)}}`, label: 'ひき算をする', desc: `$${f.n(sq(R))}-${f.n(sq(r))}=${f.n(S)}$` },
    ],
    ng: [
      [`$π×${f.n(qsub(R, r))}^2$`, '半径を先にひくと、ちがう円になってしまうよ。面積どうしをひこう'],
      [`$π×${f.n(R)}^2$`, 'まん中の、小さい円の所は入れないよ'],
      [`$π×${f.n(R)}^2+π×${f.n(r)}^2$`, 'まん中は、あいているのかな、うまっているのかな'],
    ],
    why: () =>
      why('輪の形の面積は、どう考えるの？', '大きい円の紙から、まん中の小さい円を切りぬいた形とみる。', [{ lines: [eq('大きい円', `π×${f.n(R)}^2=${f.pi(sq(R))}`), eq('小さい円', `π×${f.n(r)}^2=${f.pi(sq(r))}`), eq('輪', `${f.pi(sq(R))}-${f.pi(sq(r))}=${f.pi(S)}`)] }], `$${f.n(R)}-${f.n(r)}=${f.n(qsub(R, r))}$ を半径とした円の面積とは、ちがう大きさになる。`),
  };
};

export function compSurface(b: Builder, f: Fm, c: Comp, sides: Side[], o: { join?: Paint; where?: string; seed: number; check: string }): Qt {
  const { fig } = c;
  const all: Paint = Object.assign({}, ...sides.map((s) => s.paint));
  const nm = (s: Side): string => `#${s.pen}{${s.name}}${s.times ? `×${s.times}` : ''}`;
  const sum = sides.map(nm).join('+');
  const lines: Line[] = sum.replace(/#[a-g]\{|\}/g, '').length > 19 ? [eq('表面積', sides.slice(0, 2).map(nm).join('+')), eq('', '+' + sides.slice(2).map(nm).join('+'), '')] : [eq('表面積', sum)];
  b.add(lines, {
    label: '外から見える面をさがす',
    goal: '外から見える面を、ぜんぶ見つける',
    desc: `色をつけた ${sides.reduce((s, x) => s + (x.times ?? 1), 0)} つの面をたす${o.join ? '。くっついている面は入れない' : c.form === 'frus' ? '。切り口の円も、外から見える' : c.hole ? '。穴の中の面も、外からさわれる' : ''}`,
    quiz: o.join
      ? choose('表面積に**入れない**面は、どれ？', 'くっついている面', [
          ['底の面', '持ち上げれば、下から見えるよ'],
          [`${sides[0].name}`, '横から見える面だよ'],
          ['ぜんぶの面を入れる', '中にかくれて、さわれない面はないかな'],
        ])
      : c.form === 'frus'
        ? choose('この立体の表面積に入れる面は、どれ？', '側面と、上と下の2つの円', [
            ['側面と、下の円だけ', '上から見てみよう。切り口の円も、外から見えるよ'],
            ['もとの円錐の側面と、下の円', '上の小さい円錐は、もうないよ。残った側面だけを考えよう'],
            ['側面だけ', '上から見ても、下から見ても、円の面が見えるよ'],
          ])
      : c.hole
        ? choose('くりぬいた所の内がわの面は、どうする？', '表面積に入れる', [
            ['表面積に入れない', '指を入れれば、さわれる面だよ'],
            ['表面積からひく', 'ひくのは体積のとき。面の広さは、ふえているよ'],
          ])
        : choose('表面積に入れる面は、いくつある？', `${sides.length} つ`, [
            [`${sides.length - 1} つ`, '上・下・横から見て、もう一度数えてみよう'],
            [`${sides.length + 1} つ`, '同じ面を、2回数えていないかな'],
          ]),
    fig: fig.look(all, { skip: '' }),
    why: o.join ? whyJoin(fig.look(o.join, { alt: `${c.name}で、くっついている面に色をつけた図` }), o.where ?? '') : whyFaces(fig.look(all), c),
  });
  let k = 0;
  for (const s of sides) {
    const L = `#${s.pen}{${s.name}}`;
    b.group({
      label: `${s.name}の面積`.length > 18 ? s.name : `${s.name}の面積`,
      goal: `${L}の面積を求める`,
      desc: `${L}は $${f.pi(s.S)}$${s.times ? `（1つ分）` : ''}`,
      quiz: k < 3 ? choose(`${L}の面積の式は、どれ？`, `$${s.rows[0].m.replace(/#[abcd]\{([^{}]*)\}/g, '$1')}$`, s.ng) : undefined,
    });
    const same = s.kind && sides.slice(0, k).find((x) => x.kind === s.kind);
    s.rows.forEach((y, i) => b.step(eq(L, y.m), { label: y.label, desc: y.desc, ...(i === 0 ? { fig: fig.look(s.paint), why: same ? whySecond(same, s) : s.why(fig) } : {}) }));
    k++;
  }
  const T = sides.reduce((s, x) => qadd(s, qmul(x.S, Q(x.times ?? 1))), Q(0));
  const eqn = sides.map((s) => `#${s.pen}{${f.pi(s.S)}}${s.times ? `×${s.times}` : ''}`).join('+');
  b.group({
    label: 'ぜんぶの面をたす',
    goal: '見つけた面をたして、表面積を求める',
    desc: `ぜんぶたして $${f.pi(T)}$。単位は cm²`,
    quiz: choose('表面積の式に数を入れると、どれ？', `$${sides.map((s) => `${f.pi(s.S)}${s.times ? `×${s.times}` : ''}`).join('+')}$`, [
      o.join ? [`$${sides.map((s) => f.pi(s.S)).join('+')}+${f.pi(sq(c.B.r))}$`, 'くっついている面まで、入れてしまっているよ'] : [`$${sides.slice(0, -1).map((s) => f.pi(s.S)).join('+')}$`, `${sides[sides.length - 1].name}を、わすれているよ`],
      sides.some((s) => s.times) ? [`$${sides.map((s) => f.pi(s.S)).join('+')}$`, '輪の形の面は、上にも下にもあるよ'] : [`$${sides.map((s) => f.n(s.S)).join('+')}$`, '$π$ が消えてしまっているよ'],
      [`$${f.pi(T)}^2$`, '$π$ どうしをかけてはいないよ'],
    ]),
  });
  b.step(eq('表面積', eqn), { label: '数を入れる', desc: '見つけた面を、ぜんぶたす', fig: fig.look(all), why: whyPi(f, sides[0].S, sides[1].S, '+', sides.slice(2).map((x) => qmul(x.S, Q(x.times ?? 1)))) });
  if (sides.some((s) => s.times)) b.step(eq('表面積', sides.map((s) => f.pi(qmul(s.S, Q(s.times ?? 1)))).join('+')), { label: 'かけ算を先に', desc: '輪の形の面は、上と下に2つある' });
  b.step(eq('表面積', `#e{${f.u(pi(T), 'cm2')}}`), { label: 'たして単位をつける', desc: `$π$ の前の数をたすと $${f.n(T)}$。面積だから、単位は cm²` });
  return pi(T);
}
const whyFaces = (fig: Scene, c: Comp): Why =>
  why('どの面を入れるか、どう決めるの？', '**外からさわれるか**どうかで決める。上から・下から・横から見て、見える面をぜんぶ入れる。', [{ fig, note: c.form === 'frus' ? '上を切り取ると、切り口の円が外に出てくる。だから、円は上と下の2つ' : c.hole ? '穴の中の面も、指を入れればさわれる。だから表面積に入れる' : '色のついている面が、外から見える面' }], c.form === 'frus' ? '切り取った小さい円錐の側面は、もうない。上の円とまちがえないように。' : c.hole ? '体積では「ひく」けれど、表面積では穴の中の面が**ふえる**。まざらないように。' : '面をわすれないように、図に印をつけながら数えよう。');

/* ---- 組み合わせの形ごとのちがい ---- */

export interface CompIn {
  form: Form;
  name: string;
  R: Rat;
  r?: Rat;
  h?: Rat | null;
  k?: Rat | null;
  l?: Rat | null;
  m?: Rat | null;
}
/** 形から、図・部分・面のならびを決める */
export function compOf(f: Fm, x: CompIn, lab?: Partial<CLab>): { c: Comp; sides: () => Side[]; join?: Paint; where?: string } {
  const { form, R, r, h, k, l, m } = x;
  const u = (v: Rat | null | undefined): string | undefined => (v ? f.u(v) : undefined);
  const dims: Dims = { R: qnum(R), ...(r ? { r: qnum(r) } : {}), ...(h ? { h: qnum(h) } : {}), ...(k ? { k: qnum(k) } : {}) };
  const fig = new CompFig(x.name, form, dims, { R: u(R), r: u(r), h: u(h), k: u(k), l: u(l), m: u(m), ...lab });
  const P = (form2: Solid, name: string, pen: 'a' | 'd', rr: Rat, hh: Rat | null | undefined, ll?: Rat | null): Piece => ({ form: form2, name, pen, r: rr, h: hh ?? null, l: ll ?? null });
  const J: Paint = { join: { pen: 'e', fill: 0.4 } };
  const mk = (A: Piece, B: Piece, hole = false): Comp => ({ form, fig, name: x.name, A, B, hole });
  switch (form) {
    /* 円柱・円錐・球だけの回転体。図だけを使い、体積や面積は、それぞれの立体の解き方で求める */
    case 'cyl':
    case 'cone':
    case 'ball':
    case 'half': {
      const one = P(form === 'ball' ? 'half' : form, x.name, 'a', R, h, l);
      return { c: mk(one, one), sides: () => [] };
    }
    case 'tower':
      return { c: mk(P('cyl', '円柱', 'a', R, h), P('cone', '円錐', 'd', R, k, l)), sides: () => [sideCone(f, '円錐の側面', R, l!, k ?? null, 'd', 'top'), sideCyl(f, '円柱の側面', R, h!, 'a', 'side'), disk(f, '底面', R, { base: COL.base })], join: J, where: '円柱の上の面と、円錐の底面が重なっている' };
    case 'dome':
      return { c: mk(P('cyl', '円柱', 'a', R, h), P('half', '半球', 'd', R, null)), sides: () => [sideHalf(f, '半球の丸い面', R, 'd', 'top'), sideCyl(f, '円柱の側面', R, h!, 'a', 'side'), disk(f, '底面', R, { base: COL.base })], join: J, where: '円柱の上の面と、半球の平らな面が重なっている' };
    case 'drop':
      return { c: mk(P('half', '半球', 'a', R, null), P('cone', '円錐', 'd', R, k, l)), sides: () => [sideCone(f, '円錐の側面', R, l!, k ?? null, 'd', 'top'), sideHalf(f, '半球の丸い面', R, 'a', 'side')], join: J, where: '円錐の底面と、半球の平らな面が重なっている' };
    case 'twin':
      return { c: mk(P('cone', '下の円錐', 'a', R, h, m), P('cone', '上の円錐', 'd', R, k, l)), sides: () => [sideCone(f, '上の円錐の側面', R, l!, k ?? null, 'd', 'top'), sideCone(f, '下の円錐の側面', R, m!, h ?? null, 'a', 'side')], join: J, where: '2つの円錐の底面が重なっている' };
    case 'two':
      return { c: mk(P('cyl', '下の円柱', 'a', R, h), P('cyl', '上の円柱', 'd', r!, k)), sides: () => [sideCyl(f, '下の側面', R, h!, 'a', 'side'), sideCyl(f, '上の側面', r!, k!, 'd', 'top'), disk(f, '底面', R, { base: COL.base }), { ...disk(f, '上の面', R, { lid: { pen: 'b', fill: 0.4 } }), rows: [{ m: `π×${f.n(R)}^2`, label: '上から見た面積', desc: `上から見ると、輪の形と小さい円が合わさって、半径 $${f.n(R)}$ cm の円1つに見える` }, { m: `#b{${f.pi(sq(R))}}`, label: '計算する', desc: `底面と同じ、$${f.pi(sq(R))}$` }], why: () => whyAbove(f, R, r!) }], join: J, where: '上の円柱の底面が、下の円柱にのっている所' };
    case 'cap':
      return { c: mk(P('cyl', '円柱', 'a', R, h), P('cone', '円錐', 'd', r!, k, l)), sides: () => [sideCone(f, '円錐の側面', r!, l!, k ?? null, 'd', 'top'), sideCyl(f, '円柱の側面', R, h!, 'a', 'side'), ring(f, '輪の面', R, r!, { lid: { pen: 'b', fill: 0.4 } }), disk(f, '底面', R, { base: COL.base })], join: J, where: '円錐の底面が、円柱にのっている所' };
    case 'bore':
      return { c: mk(P('cyl', '円柱', 'a', R, h), P('cone', '円錐', 'd', R, k, l), true), sides: () => [sideCyl(f, '円柱の側面', R, h!, 'a', 'side'), sideCone(f, '穴の中の面', R, l!, k ?? null, 'd', 'in'), disk(f, '底面', R, { base: COL.base })] };
    case 'scoop':
      return { c: mk(P('cyl', '円柱', 'a', R, h), P('half', '半球', 'd', R, null), true), sides: () => [sideCyl(f, '円柱の側面', R, h!, 'a', 'side'), sideHalf(f, '穴の中の面', R, 'd', 'in'), disk(f, '底面', R, { base: COL.base })] };
    case 'pipe':
      return { c: mk(P('cyl', '大きい円柱', 'a', R, h), P('cyl', '小さい円柱', 'd', r!, h), true), sides: () => [sideCyl(f, '外の側面', R, h!, 'a', 'side'), sideCyl(f, '穴の側面', r!, h!, 'd', 'in'), ring(f, '輪の面', R, r!, { lid: { pen: 'b', fill: 0.4 }, base: { pen: 'b', fill: 0.3 } }, 2)] };
    default: {
      const S = qsub(qmul(R, m ?? Q(1)), qmul(r!, l ?? Q(1)));
      return {
        c: mk(P('cone', '大きい円錐', 'a', R, h, m), P('cone', '小さい円錐', 'd', r!, k, l), true),
        sides: () => [
          {
            name: '側面',
            pen: 'a',
            paint: { side: { pen: 'a', fill: 0.36 } },
            S,
            rows: [
              { m: `π×${f.n(m!)}×${f.n(R)}-π×${f.n(l!)}×${f.n(r!)}`, label: '側面積の式を書く', desc: '大きい円錐の側面積から、切り取った円錐の側面積をひく' },
              { m: `${f.pi(qmul(m!, R))}-${f.pi(qmul(l!, r!))}`, label: 'かけ算を先に', desc: `$${f.n(m!)}×${f.n(R)}=${f.n(qmul(m!, R))}$、$${f.n(l!)}×${f.n(r!)}=${f.n(qmul(l!, r!))}$` },
              { m: `#a{${f.pi(S)}}`, label: 'ひき算をする', desc: `$${f.n(qmul(m!, R))}-${f.n(qmul(l!, r!))}=${f.n(S)}$` },
            ],
            ng: [
              [`$π×${f.n(m!)}×${f.n(R)}$`, 'それは、切り取る前の円錐の側面積だよ'],
              [`$π×${f.n(qsub(m!, l!))}×${f.n(R)}$`, '残った側面は、上のほうがせまくなっているよ。大きい円錐から小さい円錐をひこう'],
              [`$π×${f.n(m!)}×${f.n(R)}+π×${f.n(l!)}×${f.n(r!)}$`, '上の円錐は、もうなくなっているよ'],
            ],
            why: () => whyFan(f, R, m!),
          },
          disk(f, '下の円', R, { base: COL.base }),
          { ...disk(f, '上の円', r!, { lid: { pen: 'b', fill: 0.42 } }, R), why: () => why('切り口の円も、表面積に入れるの？', '入れる。上を切り取ると、切り口の円が外に出てくる。', [{ fig: fig.look({ lid: { pen: 'b', fill: 0.42 } }), note: `切り口は、半径 $${f.n(r!)}$ cm の円` }], 'もとの円錐には無かった面。わすれやすいので、上から見た図も思いうかべよう。') },
        ],
      };
    }
  }
}
const whyAbove = (f: Fm, R: Rat, r: Rat): Why =>
  why('上の面は、なぜ円1つ分になるの？', '真上から見ると、輪の形の面と、上の小さい円が、すきまなく合わさって見えるから。', [
    { lines: [eq('輪の形', `${f.pi(sq(R))}-${f.pi(sq(r))}`), eq('小さい円', f.pi(sq(r))), eq('合わせて', f.pi(sq(R)))], note: 'ひいた小さい円の分が、上の円柱の上の面でもどってくる' },
  ], '輪と小さい円を別々に計算してたしても、同じ答えになる。');

/** 体積の、別の求め方でのたしかめ */
export function compCheck(f: Fm, x: CompIn, V: Qt): string {
  const { form, R, r, h, k } = x,
    S = sq(R),
    v = f.q(V);
  const third = (a: Rat): Rat => qmul(a, THIRD);
  switch (form) {
    case 'tower': {
      const H = qadd(h!, third(k!));
      return `円錐は、高さが $[1/3]$ の円柱と同じ体積になる。高さ $${f.n(h!)}+${f.n(third(k!))}=${f.n(H)}$ cm の円柱とみると、$${f.pi(S)}×${f.n(H)}=${v}$ で、同じになった`;
    }
    case 'bore': {
      const H = qsub(h!, third(k!));
      return `円錐は、高さが $[1/3]$ の円柱と同じ体積になる。高さ $${f.n(h!)}-${f.n(third(k!))}=${f.n(H)}$ cm の円柱とみると、$${f.pi(S)}×${f.n(H)}=${v}$ で、同じになった`;
    }
    case 'twin':
      return `2つの円錐は底面が同じ。高さをつなげて $${f.n(h!)}+${f.n(k!)}=${f.n(qadd(h!, k!))}$ cm の円錐とみると、$[1/3]×${f.pi(S)}×${f.n(qadd(h!, k!))}=${v}$ で、同じになった`;
    case 'dome': {
      const H = qadd(h!, qmul(Q(2, 3), R));
      return `半球は、高さが半径の $[2/3]$ の円柱と同じ体積。高さ $${f.n(h!)}+${f.n(qmul(Q(2, 3), R))}=${f.n(H)}$ cm の円柱とみると、$${f.pi(S)}×${f.n(H)}=${v}$ で、同じになった`;
    }
    case 'scoop': {
      const e = qmul(Q(2, 3), R),
        H = qsub(h!, e);
      return `半球は、高さが半径の $[2/3]$ の円柱と同じ体積。高さ $${f.n(h!)}-${f.n(e)}=${f.n(H)}$ cm の円柱とみると、$${f.pi(S)}×${f.n(H)}=${v}$ で、同じになった`;
    }
    case 'drop': {
      const H = qadd(qmul(Q(2, 3), R), third(k!));
      return `どちらも同じ底面の円柱になおして考える。高さは $${f.n(qmul(Q(2, 3), R))}+${f.n(third(k!))}=${f.n(H)}$ cm になる。$${f.pi(S)}×${f.n(H)}=${v}$ で、同じになった`;
    }
    case 'pipe': {
      const D = qsub(S, sq(r!));
      return `底面が輪の形の柱とみる。輪の面積は $${f.pi(S)}-${f.pi(sq(r!))}=${f.pi(D)}$ になる。高さをかけると $${f.pi(D)}×${f.n(h!)}=${v}$ で、同じになった`;
    }
    case 'frus': {
      const t = qdiv(r!, R),
        c3 = qmul(sq(t), t);
      return `小さい円錐は、半径も高さも $${f.n(t)}$ 倍だから、体積は $${f.n(t)}×${f.n(t)}×${f.n(t)}=${f.n(c3)}$ 倍。残りは大きい円錐の $${f.n(qsub(Q(1), c3))}$ 倍だから、$${f.pi(qmul(third(h!), sq(R)))}×${f.n(qsub(Q(1), c3))}=${v}$ で、同じになった`;
    }
    case 'two': {
      const H = qadd(h!, k!),
        D = qsub(S, sq(r!));
      return `下の円柱を、同じ太さのまま上までのばすと $${f.pi(S)}×${f.n(H)}=${f.pi(qmul(S, H))}$ になる。そこから、上の輪の部分 $${f.pi(D)}×${f.n(k!)}=${f.pi(qmul(D, k!))}$ をひくと $${v}$ で、同じになった`;
    }
    default:
      return `だいたいの大きさを見る。同じ太さのまま上までのばした円柱は $${f.pi(qmul(S, qadd(h!, k!)))}$、下の円柱だけなら $${f.pi(qmul(S, h!))}$ になる。$${v}$ は、そのあいだにある`;
  }
}
/** 表面積の、別の求め方でのたしかめ */
export function surfCheckOf(f: Fm, x: CompIn, S: Qt): string {
  const { form, R, r, h, l, m } = x,
    c = sq(R),
    s = f.q(S);
  const cone = (rr: Rat, ll: Rat): Rat => qadd(qmul(rr, ll), sq(rr)),
    cyl = (rr: Rat, hh: Rat): Rat => qmul(dbl(rr), qadd(rr, hh));
  switch (form) {
    case 'tower':
    case 'cap': {
      const j = sq(form === 'cap' ? r! : R),
        A = cone(form === 'cap' ? r! : R, l!),
        B = cyl(R, h!);
      return `別々の立体の表面積をたしてから、くっついた円2つ分をひいてもよい。$${f.pi(A)}+${f.pi(B)}-${f.pi(j)}×2=${s}$ で、同じになった`;
    }
    case 'dome': {
      const A = qmul(Q(3), c),
        B = cyl(R, h!);
      return `別々の立体の表面積をたしてから、くっついた円2つ分をひいてもよい。$${f.pi(A)}+${f.pi(B)}-${f.pi(c)}×2=${s}$ で、同じになった`;
    }
    case 'drop': {
      const A = qmul(Q(3), c),
        B = cone(R, l!);
      return `別々の立体の表面積をたしてから、くっついた円2つ分をひいてもよい。$${f.pi(B)}+${f.pi(A)}-${f.pi(c)}×2=${s}$ で、同じになった`;
    }
    case 'twin':
      return `2つの側面の母線をつなげて考える。$π×(${f.n(l!)}+${f.n(m!)})×${f.n(R)}=${s}$ で、同じになった`;
    case 'two':
      return `下の円柱だけなら $${f.pi(cyl(R, h!))}$ になる。上にのせてふえるのは、上の円柱の側面 $${f.pi(qsub(S.c, cyl(R, h!)))}$ だけ。合わせて $${s}$`;
    case 'pipe':
      return `外と穴の側面をまとめると、$2π×(${f.n(R)}+${f.n(r!)})×${f.n(h!)}=${f.pi(qmul(dbl(qadd(R, r!)), h!))}$ になる。これに輪2つ分をたすと $${s}$ で、同じになった`;
    case 'scoop':
      return `くりぬく前の円柱は $${f.pi(cyl(R, h!))}$ になる。上の円1つ分がなくなって、半球の丸い面（円2つ分）がふえる。$${f.pi(cyl(R, h!))}+${f.pi(c)}=${s}$ で、同じになった`;
    case 'bore':
      return `くりぬく前の円柱は $${f.pi(cyl(R, h!))}$ になる。上の円がなくなって、穴の中の面がふえる。$${f.pi(cyl(R, h!))}-${f.pi(c)}+${f.pi(qmul(R, l!))}=${s}$ で、同じになった`;
    default:
      return `もとの円錐の表面積 $${f.pi(cone(R, m!))}$ から、上の側面 $${f.pi(qmul(r!, l!))}$ をひいて、切り口の円 $${f.pi(sq(r!))}$ をたしても $${s}$ で、同じになった`;
  }
}

/* ---- 組み合わせ（comb）・上を切り取った円錐（frus） ---- */

const COMB: Record<CombShape, { name: string; desc: (f: Fm, x: CompIn) => string }> = {
  tower: { name: '円柱に円錐をのせた立体', desc: () => '円柱の上に、底面が同じ大きさの円錐がのっている' },
  bore: { name: '円錐をくりぬいた円柱', desc: () => '円柱の上の面から、円錐の形にくりぬいてある' },
  scoop: { name: '半球をくりぬいた円柱', desc: () => '円柱の上の面から、同じ半径の半球の形にくりぬいてある' },
  pipe: { name: '穴のあいた円柱', desc: () => '円柱のまん中に、円柱の形の穴があいている' },
  drop: { name: '半球に円錐をのせた立体', desc: () => '半球の上に、底面が同じ大きさの円錐がのっている' },
  dome: { name: '円柱に半球をのせた立体', desc: () => '円柱の上に、同じ半径の半球がのっている' },
  twin: { name: '2つの円錐を合わせた立体', desc: () => '底面が同じ大きさの2つの円錐が、上下にくっついている' },
};
export const combName = (s: CombShape): string => COMB[s].name;
export function combIn(p: Of<'comb'>): CompIn {
  const [a, b, c, d] = p.x;
  const name = COMB[p.s].name;
  switch (p.s) {
    case 'tower':
      return { form: 'tower', name, R: a!, h: b, k: c, l: d };
    case 'bore':
      return { form: 'bore', name, R: a!, h: b, k: c, l: d };
    case 'pipe':
      return { form: 'pipe', name, R: a!, r: b!, h: c };
    case 'drop':
      return { form: 'drop', name, R: a!, k: b, l: c };
    case 'dome':
    case 'scoop':
      return { form: p.s, name, R: a!, h: b };
    default:
      return { form: 'twin', name, R: a!, k: b, h: c, l: d, m: p.x[4] };
  }
}
function finish(b: Builder, f: Fm, x: CompIn, w: 'v' | 's', seed: number): Out {
  const o = compOf(f, x);
  if (w === 'v') {
    const V = compVolume(b, f, o.c, seed);
    return { answer: `$${f.u(V, 'cm3')}$`, check: compCheck(f, x, V), doneGoal: '体積が求められた！' };
  }
  const S = compSurface(b, f, o.c, o.sides(), { join: o.join, where: o.where, seed, check: '' });
  return { answer: `$${f.u(S, 'cm2')}$`, check: surfCheckOf(f, x, S), doneGoal: '表面積が求められた！' };
}
export function solveComb(b: Builder, p: Of<'comb'>, f: Fm): Out {
  const x = combIn(p),
    o = compOf(f, x);
  b.start([], { label: '問題の図', desc: COMB[p.s].desc(f, x), goal: goalOf(p.w), fig: o.c.fig.start() });
  return finish(b, f, x, p.w, seedOf(...p.x));
}
export const frusIn = (p: Of<'frus'>): CompIn => ({ form: 'frus', name: '円錐の上を切り取った立体', R: p.R, r: p.r, h: p.H, k: p.h, l: p.l, m: p.L });
export function solveFrus(b: Builder, p: Of<'frus'>, f: Fm): Out {
  const x = frusIn(p),
    o = compOf(f, x);
  b.start([], { label: '問題の図', desc: '円錐を底面と平行な平面で切って、上の小さい円錐を取りのぞいた立体', goal: goalOf(p.w), fig: o.c.fig.start() });
  return finish(b, f, x, p.w, seedOf(p.R, p.H, p.r));
}

/* ---- 回転体 ---- */

type RevInfo = {
  /** 図形の名前・できる立体の名前 */
  flat: string;
  made: string;
  form: Form;
  /** ア〜オの意味（入力の案内と、図の文字） */
  f: string[];
  /** まちがいの名前と、図のどこを見ればよいかの一言 */
  ng: [string, string][];
};
const ROUND = 'まわすと、角のない丸い立体になるよ';
export const REV: Record<RevShape, RevInfo> = {
  rect: { flat: '長方形', made: '円柱', form: 'cyl', f: ['横', 'たて'], ng: [['直方体', ROUND], ['円錐', '軸からのきょりは、上に行くほど変わるかな'], ['球', 'ふちは、まっすぐかな、丸いかな']] },
  rtri: { flat: '直角三角形', made: '円錐', form: 'cone', f: ['横', 'たて', 'ななめ'], ng: [['三角錐', ROUND], ['円柱', 'ななめの辺があるよ。軸からのきょりは、上でも下でも同じかな'], ['三角柱', ROUND]] },
  semi: { flat: '半円', made: '球', form: 'ball', f: ['半径'], ng: [['半球', 'ぐるっと1周まわすと、反対がわにも同じ形ができるよ'], ['円', 'まわしてできるのは、平らな形ではなく立体だよ'], ['円柱', 'ふちが丸いよ。軸からのきょりは、上でも下でも同じかな']] },
  quar: { flat: '4分の1の円', made: '半球', form: 'half', f: ['半径'], ng: [['球', 'この図形の下は、平らな辺だよ。まわすと、下はどんな面になるかな'], ['円錐', 'ふちは、まっすぐかな、丸いかな'], ['円柱', 'ふちが丸いよ。軸からのきょりは、上でも下でも同じかな']] },
  trap: { flat: '台形（上がななめ）', made: '円柱に円錐をのせた立体', form: 'tower', f: ['横', '短いたて', '長いたて', 'ななめ'], ng: [['円柱', '上のふちが、ななめだよ。上は平らな面になるかな'], ['台形の柱', ROUND], ['円錐をくりぬいた円柱', 'いちばん高いのは、軸の所だよ。まん中はへこむかな']] },
  trapb: { flat: '台形（軸のほうが短い）', made: '円錐をくりぬいた円柱', form: 'bore', f: ['横', '長いたて', '短いたて', 'ななめ'], ng: [['円柱に円錐をのせた立体', 'いちばん低いのは、軸の所だよ。まん中はとがるかな'], ['円柱', '上のふちが、ななめだよ。上は平らな面になるかな'], ['台形の柱', ROUND]] },
  ell: { flat: 'L字の形', made: '2つの円柱を重ねた立体', form: 'two', f: ['下の横', '下のたて', '上の横', '上のたて'], ng: [['1つの円柱', 'とちゅうで、軸からのきょりが急に変わる所があるよ'], ['穴のあいた円柱', '図形は軸にくっついているから、穴はあかないよ'], ['直方体を2つ重ねた立体', ROUND]] },
  rectri: { flat: '長方形と直角三角形', made: '円柱に小さい円錐をのせた立体', form: 'cap', f: ['下の横', '下のたて', '上の横', '上のたて', 'ななめ'], ng: [['2つの円柱を重ねた立体', '上の図形には、ななめの辺があるよ'], ['1つの円錐', '下の図形は長方形だよ。そこは、どんな立体になるかな'], ['円柱に三角柱をのせた立体', ROUND]] },
  dtri: { flat: '三角形（1辺が軸の上）', made: '2つの円錐を合わせた立体', form: 'twin', f: ['横', '上のたて', '下のたて', '上のななめ', '下のななめ'], ng: [['1つの円錐', 'とがった所は、上と下のどちらにもあるよ'], ['三角柱', ROUND], ['円柱', 'ななめの辺があるよ。軸からのきょりは、ずっと同じかな']] },
  ring: { flat: '軸からはなれた長方形', made: '穴のあいた円柱', form: 'pipe', f: ['軸からのきょり', '横', 'たて'], ng: [['円柱', '図形と軸のあいだに、すきまがあるよ'], ['直方体', ROUND], ['2つの円柱を重ねた立体', '長方形は1つだよ。とちゅうで、軸からのきょりは変わるかな']] },
  qrect: { flat: '長方形と4分の1の円', made: '円柱に半球をのせた立体', form: 'dome', f: ['横と円の半径', 'たて'], ng: [['円柱に円錐をのせた立体', '上のふちは、まっすぐかな、丸いかな'], ['球', '下の図形は長方形だよ。そこは、どんな立体になるかな'], ['円柱に球をのせた立体', '上は4分の1の円だよ。1周まわすと、球のどれだけになるかな']] },
  qtri: { flat: '直角三角形と4分の1の円', made: '半球に円錐をのせた立体', form: 'drop', f: ['横と円の半径', '上のたて', 'ななめ'], ng: [['円錐', '下のふちが丸いよ。そこは、どんな立体になるかな'], ['球に円錐をのせた立体', '下は4分の1の円だよ。1周まわすと、球のどれだけになるかな'], ['円柱に円錐をのせた立体', '下のふちは、まっすぐかな、丸いかな']] },
};
/** 図形の長さ（ア〜オ）から、立体の長さへ */
export function revIn(p: Of<'rev'>): CompIn {
  const i = REV[p.s],
    [a, b, c, d, e] = p.x;
  const o = { form: i.form, name: i.made };
  switch (p.s) {
    case 'rect':
      return { ...o, R: a!, h: b };
    case 'rtri':
      return { ...o, R: a!, h: b, l: c };
    case 'semi':
    case 'quar':
      return { ...o, R: a! };
    case 'trap':
      return { ...o, R: a!, h: b, k: c && b ? qsub(c, b) : null, l: d };
    case 'trapb':
      return { ...o, R: a!, h: b, k: c && b ? qsub(b, c) : null, l: d };
    case 'ell':
      return { ...o, R: a!, h: b, r: c!, k: d };
    case 'rectri':
      return { ...o, R: a!, h: b, r: c!, k: d, l: e };
    case 'dtri':
      return { ...o, R: a!, k: b, h: c, l: d, m: e };
    case 'ring':
      return { ...o, r: a!, R: qadd(a!, b!), h: c };
    case 'qrect':
      return { ...o, R: a!, h: b };
    default:
      return { ...o, R: a!, k: b, l: c };
  }
}
/** まわす前の図形に書く寸法 */
function planeLabs(p: Of<'rev'>, fig: CompFig, f: Fm): { id: string; a: P2; b: P2; v: string; d: number; pen?: Pen; line?: boolean }[] {
  const { R, r, h, k } = fig,
    u = (i: number): string => (p.x[i] ? f.u(p.x[i]!) : '');
  const out: { id: string; a: P2; b: P2; v: string; d: number; pen?: Pen; line?: boolean }[] = [];
  const add = (i: number, a: P2, b: P2, d: number, pen: Pen, line = false): void => {
    if (p.x[i]) out.push({ id: `x${i}`, a, b, v: u(i), d, pen, line });
  };
  switch (p.s) {
    case 'rect':
      add(0, [0, 0], [R, 0], -13, 'b');
      add(1, [R, 0], [R, h], -20, 'c');
      break;
    case 'rtri':
      add(0, [0, 0], [R, 0], -13, 'b');
      add(1, [0, 0], [0, h], 20, 'c');
      add(2, [0, h], [R, 0], 16, 'd');
      break;
    case 'semi':
      add(0, [0, R], [R, R], 12, 'b', true);
      break;
    case 'quar':
      add(0, [0, 0], [R, 0], -13, 'b');
      break;
    case 'trap':
      add(0, [0, 0], [R, 0], -13, 'b');
      add(1, [R, 0], [R, h], -20, 'c');
      add(2, [0, 0], [0, h + k], 20, 'c');
      add(3, [0, h + k], [R, h], 16, 'd');
      break;
    case 'trapb':
      add(0, [0, 0], [R, 0], -13, 'b');
      add(1, [R, 0], [R, h], -20, 'c');
      add(2, [0, 0], [0, h - k], 20, 'c');
      add(3, [0, h - k], [R, h], 16, 'd');
      break;
    case 'ell':
      add(0, [0, 0], [R, 0], -13, 'b');
      add(1, [R, 0], [R, h], -20, 'c');
      add(2, [0, h + k], [r, h + k], 13, 'b');
      add(3, [r, h], [r, h + k], -20, 'c');
      break;
    case 'rectri':
      add(0, [0, 0], [R, 0], -13, 'b');
      add(1, [R, 0], [R, h], -20, 'c');
      add(2, [0, h], [r, h], -12, 'b', true);
      add(3, [0, h], [0, h + k], 20, 'c');
      add(4, [0, h + k], [r, h], 16, 'd');
      break;
    case 'dtri':
      add(0, [0, h], [R, h], 12, 'b', true);
      add(1, [0, h], [0, h + k], 20, 'c');
      add(2, [0, 0], [0, h], 20, 'c');
      add(3, [0, h + k], [R, h], 16, 'd');
      add(4, [0, 0], [R, h], -18, 'd');
      break;
    case 'ring':
      add(0, [0, 0], [r, 0], -13, 'e', true);
      add(1, [r, 0], [R, 0], -13, 'b');
      add(2, [R, 0], [R, h], -20, 'c');
      break;
    case 'qrect':
      add(0, [0, 0], [R, 0], -13, 'b');
      add(1, [R, 0], [R, h], -20, 'c');
      break;
    default:
      add(0, [0, R], [R, R], -12, 'b', true);
      add(1, [0, R], [0, R + k], 20, 'c');
      add(2, [0, R + k], [R, R], 16, 'd');
  }
  return out;
}
export function solveRev(b: Builder, p: Of<'rev'>, f: Fm): Out {
  const i = REV[p.s],
    x = revIn(p),
    { form, R, h, l } = x;
  const o = compOf(f, x),
    fig = o.c.fig;
  const seed = seedOf(...p.x);
  const single = form === 'cyl' || form === 'cone' || form === 'ball' || form === 'half';
  const plain = fig.plane(planeLabs(p, fig, f), `${i.flat}と、軸になる直線 ℓ`);
  b.start([], { label: '問題の図', desc: `#a{${i.flat}}を、直線 $ℓ$ のまわりに1回転させる`, goal: goalOf(p.w), fig: plain });
  /* 円柱・円錐・球だけのときは、その立体の図へつなぐ */
  const cyl = form === 'cyl' ? new CylFig(R, h!, { r: f.u(R), h: f.u(h!) }) : null,
    cone = form === 'cone' ? coneFig(R, h ?? null, l ?? null, false, f) : null,
    ball = form === 'ball' || form === 'half' ? new BallFig(form === 'half', { r: f.u(R) }) : null;
  const end = cyl?.start() ?? cone?.start() ?? ball?.start();
  const spin = fig.spin(b.figure!, end);
  b.add(say(`できる立体：**${i.made}**`), {
    label: '1回転させる',
    goal: 'まわしてできる立体の、形を見つける',
    desc: single ? `${i.made}になる。軸からのきょり $${f.n(R)}$ cm が、${form === 'ball' || form === 'half' ? '球' : '底面の円'}の#b{半径}になる` : `まわすと、${i.made}になる`,
    quiz: choose(`この${i.flat.replace(/（.*）/, '')}を1回転させると、どんな立体になる？`, i.made, i.ng),
    ...spin,
    why: whySpin(frames(spin, [0.1, 0.25, 0.42, 0.6]), p.s === 'ring' ? '。軸からはなれている分が、穴になる' : ''),
  });
  if (p.s === 'trap' || p.s === 'trapb') {
    const [, s, t] = p.x,
      long = p.s === 'trap' ? t! : s!,
      short = p.s === 'trap' ? s! : t!;
    const k = qsub(long, short);
    b.add(eq('#c{円錐の高さ}', `${f.n(long)}-${f.n(short)}=#c{${f.n(k)}}`), {
      label: '円錐の高さを求める',
      goal: '円錐の部分の#c{高さ}を求める',
      desc: `長いほうから短いほうをひいて、$${f.n(k)}$ cm`,
      quiz: choose('#c{円錐の高さ}は、どうやって求める？', `$${f.n(long)}-${f.n(short)}$`, [
        [`$${f.n(long)}$ のまま`, '円錐の部分は、どこから始まっているかな。図で確かめよう'],
        p.x[3] ? [`ななめの $${f.n(p.x[3]!)}$`, 'ななめの長さは母線だよ。高さは、まっすぐ上にはかる'] : null,
        [`$${f.n(long)}+${f.n(short)}$`, '長いほうの中に、短いほうがふくまれているよ'],
      ]),
      fig: fig.look({ [p.s === 'trap' ? 'top' : 'in']: { pen: 'd', fill: 0.3 } }),
      why: p.x[3] ? whyHeight(f, k, p.x[3], fig.start()) : why('なぜ、ひき算をするの？', '台形のたての長さには、円柱の部分と円錐の部分がまざっているから。', [{ fig: plain, note: `$${f.n(long)}$ cm のうち、$${f.n(short)}$ cm までが長方形の部分` }], '図の中のどこの長さなのかを、指でたどって確かめよう。'),
    });
  }
  if (p.s === 'ring')
    b.add(eq('#b{外の半径}', `${f.n(p.x[0]!)}+${f.n(p.x[1]!)}=#b{${f.n(R)}}`), {
      label: '外の円の半径を求める',
      goal: '大きい円柱の、底面の#b{半径}を求める',
      desc: `軸から図形の外がわまで、$${f.n(p.x[0]!)}+${f.n(p.x[1]!)}=${f.n(R)}$ cm`,
      quiz: choose('大きい円柱の#b{半径}は、どれ？', `$${f.n(p.x[0]!)}+${f.n(p.x[1]!)}$`, [
        [`$${f.n(p.x[1]!)}$`, 'それは長方形の横の長さだよ。軸（円の中心）からはかろう'],
        [`$${f.n(p.x[0]!)}$`, 'それは、穴の円の半径だよ'],
        [`$${f.n(p.x[0]!)}×${f.n(p.x[1]!)}$`, '長さをつなげるときは、かけ算ではないよ'],
      ]),
      fig: fig.look({ side: { pen: 'a', fill: 0.26 } }),
      why: why('なぜ、軸からはかるの？', '円の中心は、いつも軸の上にある。半径は、中心から円までの長さ。', [{ fig: plain, note: `軸からいちばん近い所が $${f.n(p.x[0]!)}$ cm、いちばん遠い所が $${f.n(R)}$ cm` }], '長方形の横の長さを、そのまま半径にしないように。'),
    });
  if (!single) return finish(b, f, x, p.w, seed);
  if (ball) return p.w === 'v' ? ballVolume(b, f, R, ball, { half: form === 'half' }) : ballSurface(b, f, R, ball, { half: form === 'half' });
  if (cyl) {
    if (p.w === 'v') {
      const V = volSteps(b, f, circlePlan(f, R), cyl, h!, { seed, name: '円柱', round: true, cont: true });
      return { answer: `$${f.u(V, 'cm3')}$`, check: cylCheck(f, R, h!, V), doneGoal: '体積が求められた！' };
    }
    const S = cylSurface(b, f, R, h!, cyl, 's', seed);
    return { answer: `$${f.u(S, 'cm2')}$`, check: `まとめて $2π×$半径×（半径＋高さ） でも計算できる。$2π×${f.n(R)}×(${f.n(R)}+${f.n(h!)})=${f.q(S)}$ で、同じ答えになる`, doneGoal: '表面積が求められた！' };
  }
  if (p.w === 'v') {
    const plan = circlePlan(f, R);
    const V = tipVolume(b, f, plan, cone!, h!, { seed, name: '円錐', col: '円柱', kind: 'cone', l: l ?? null });
    return { answer: `$${f.u(V, 'cm3')}$`, check: tipCheck(f, plan.S, h!, V, '円柱'), doneGoal: '体積が求められた！' };
  }
  const S = coneSurface(b, f, R, l!, cone!, 's', seed, { h });
  return { answer: `$${f.u(S, 'cm2')}$`, check: coneCheck(f, R, l!), doneGoal: '表面積が求められた！' };
}
