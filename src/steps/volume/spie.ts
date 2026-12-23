/* 途中式：底面がおうぎ形の柱（円柱を、ケーキのように切り分けた形。中心角が 180° なら、かまぼこの形）。
 *
 * 柱だから、体積は 底面積×高さ、表面積は 底面積×2＋側面積。ほかの柱とちがうのは次の2つ：
 *   ・底面積と弧の長さに、中心角の割合（中心角÷360）をかける
 *   ・側面の横の長さは「弧＋半径2つ分」。π のつく数と、つかない数がまざるので、答えも 20π+120 のような形になる */
import { why } from '../../kit/build.ts';
import type { Why } from '../../kit/theme.ts';
import { choose, dbl, eq, Fm, pi, Q, qadd, qdiv, qmul, qnum, seedOf, sq, tMul, type Builder, type Of, type Rat } from './base.ts';
import { RAD, type P2, type Scene } from './figs.ts';
import { PrismFig, type Shape } from './fprism.ts';
import { down, type Out } from './scone.ts';
import { goalOf, volSteps, type Plan } from './sprism.ts';
import { whyPie, whySurface } from './whys.ts';

/** 弧を、いくつのまっすぐな線でかくか（まん中に文字を置けるように、奇数） */
const N = 23;

/** 180° なら、2つの半径がまっすぐつながって、1つの辺（直径）になる */
const isHalf = (g: Rat): boolean => qnum(g) === 180;
export const pieName = (g: Rat): string => (isHalf(g) ? '半円の柱' : 'おうぎ形の柱');

/** 底面の形。半径を 4 とした座標で、0→1 の辺が手前にくる */
function pieShape(f: Fm, r: Rat, g: Rat): Shape {
  const R = 4,
    a = qnum(g),
    half = isHalf(g);
  const on = (t: number, x0: number): P2 => [x0 + R * Math.cos(t * RAD), R * Math.sin(t * RAD)];
  const x0 = half ? R : 0;
  const bow = Array.from({ length: N + 1 }, (_, i) => on((a * i) / N, x0));
  return {
    b: half ? [[0, 0], ...bow.slice(0, -1)] : [[0, 0], ...bow],
    soft: [1, N + 1],
    /* 半円では、中心角の印のかわりに、中心の点と半径の線をかく */
    corner: { c: [x0, 0], r: R, deg: a, v: half ? '' : `${f.n(g)}°` },
    need: [{ id: 'r', a: [x0, 0], b: [x0 + R, 0], v: f.u(r), d: -13 }],
  };
}

/** 側面の横の長さは、弧だけではない */
function whyEdges(play: Scene[], f: Fm, r: Rat, arc: Rat, half: boolean): Why {
  return why(
    'なぜ、弧のほかに半径もたすの？',
    '側面は、弧の所のまがった面だけでなく、**切り口の平らな面**もあるから。',
    [
      { play, note: `底面のまわりを1周すると、弧 $${f.pi(arc)}$ cm と、${half ? `直径 $${f.n(dbl(r))}$ cm（半径2つ分）` : `2つの半径（$${f.n(r)}$ cm ずつ）`}` },
      { text: 'ケーキを切り分けたところを思いうかべよう。丸い外がわの面と、ナイフで切った面がある。' },
    ],
    '弧だけにすると、切り口の面をわすれてしまう。',
  );
}
/** π のつく数と、つかない数は、1つにまとめられない */
const whyMix = (f: Fm, a: Rat, b: Rat, c: Rat): Why =>
  why(
    `π の数と、ふつうの数は、たせないの？`,
    '$π$ は、決まった1つの数を表す文字。$2x+3$ がこれ以上まとめられないのと同じで、たし算の形のまま答える。',
    [
      { lines: [eq('π のつく数', `${f.pi(a)}+${f.pi(b)}=${f.pi(qadd(a, b))}`), eq('ふつうの数', f.n(c))], note: '$π$ のつく数どうしだけを、まとめる' },
      { text: `$${f.pi(qadd(a, b))}+${f.n(c)}$ を $${f.pi(qadd(qadd(a, b), c))}$ としてはいけない。$${f.n(c)}$ には $π$ がかけられていないから。` },
    ],
    'かっこをつけて、うしろに単位を書く。',
  );

export function solvePie(b: Builder, p: Of<'pie'>, f: Fm): Out {
  const { r, g, h } = p,
    /* 割合は、小数の問題でも分数で書く（1/6 などは、小数で書けない） */
    F = new Fm(false),
    k = qdiv(g, Q(360)),
    half = isHalf(g);
  const part = `[${f.n(g)}/360]`,
    kx = F.n(k);
  const S = pi(qmul(sq(r), k)),
    arc = qmul(dbl(r), k);
  const seed = seedOf(r, g, h),
    name = pieName(g),
    face = half ? '半円' : 'おうぎ形';
  const shape = pieShape(f, r, g);
  const fig = new PrismFig(name, shape, h, f.u(h), { lie: true, width: qnum(r) * (half ? 2 : qnum(g) > 90 ? 1.6 : 1) });
  const cm2 = f.u(S, 'cm2');
  b.start([], { label: '問題の図', desc: `底面は、半径 $${f.n(r)}$ cm${half ? '' : `、中心角 $${f.n(g)}°$`} の#b{${face}}。柱の#c{高さ}は $${f.n(h)}$ cm`, goal: goalOf(p.w), fig: fig.start() });

  const rows: Plan['rows'] = [
    { m: `π×${f.n(r)}^2×${part}`, label: '底面積の式を書く', desc: `半径 $${f.n(r)}$ cm の円の面積の、$${part}$ 倍` },
    { m: `π×${f.n(r)}^2×${kx}`, label: '約分する', desc: down(f, g, k) },
    { m: `${f.pi(sq(r))}×${kx}`, label: '2乗を計算する', desc: `$${f.n(r)}×${f.n(r)}=${f.n(sq(r))}$` },
    { m: f.q(S), label: '底面積を計算する', desc: `$${f.n(sq(r))}×${kx}=${f.n(S.c)}$ だから、$${f.q(S)}$` },
  ];
  const plan: Plan = {
    face,
    other: '長方形',
    rows: part === kx ? rows.filter((_, i) => i !== 1) : rows,
    S,
    q: `${face}の面積の式は、どれ？`,
    ng: [
      [`$π×${f.n(r)}^2$`, `それは、円ぜんぶの面積だよ。${face}は、その一部`],
      qnum(r) === 2 ? null : [`$2π×${f.n(r)}×${part}$`, 'それは、弧の長さの式だよ。面積は、半径を2回かける'],
      [`$${f.n(r)}^2×${part}$`, '円の面積の式には、もう1つかけるものがあるよ'],
      [`$π×${f.n(r)}^2×[${f.n(g)}/180]$`, '円ぜんぶの中心角は 360° だよ'],
    ],
    why: whyPie(f, r, g),
  };

  if (p.w === 'v') {
    const V = volSteps(b, f, plan, fig, h, { seed, name, lie: true });
    const all = pi(qmul(sq(r), h));
    return {
      answer: `$${f.u(V, 'cm3')}$`,
      check: `円柱を切り分けたとみる。半径 $${f.n(r)}$ cm、高さ $${f.n(h)}$ cm の円柱の体積は $${f.q(all)}$ で、その $${kx}$ は $${f.q(V)}$。同じになった`,
      doneGoal: '体積が求められた！',
    };
  }

  /* ---- 表面積 ---- */
  const two = dbl(r),
    side = pi(qmul(arc, h)),
    flat = qmul(two, h),
    edge = `${f.pi(arc)}+${f.n(two)}`;
  const mid = Math.floor(N / 2) + 1;
  const n = shape.b.length;
  const labs = (v: string): (string | null)[] => Array.from({ length: n }, (_, i) => (i === 0 ? f.u(half ? two : r) : i === mid ? v : i === n - 1 && !half ? f.u(r) : null));
  const opens = fig.opens([0, 0.34, 0.67, 1]);
  b.add(eq('表面積', '#b{底面積}×2+#a{側面積}'), {
    label: '展開図にひらく',
    goal: '立体をひらいて、どんな面があるかを見る',
    desc: `#b{${face}}が2つと、#a{側面}の長方形が1つになる`,
    quiz: choose(`この立体の表面積は、どうやって求める？`, '#b{底面積} $×2$ ＋ #a{側面積}', [
      ['#b{底面積} ＋ #a{側面積}', '展開図を見よう。同じ形の底面が、向かい合っているよ'],
      ['#b{底面積} × #c{高さ}', 'それは体積の式だよ。表面積は、まわりの面の広さの合計'],
      ['#a{側面積} だけ', '底面も、外から見える面だよ'],
    ]),
    ...fig.open(b.figure!, fig.net({ hi: 'all' })),
    why: whySurface(opens, `${name}は、${face}が2つと、長方形が1つに分かれる。まがった面と平らな面は、ひらくと1つにつながる`, '底面は2つある。1つしかたさないまちがいが、とても多い。'),
  });
  b.group({ label: '底面積を求める', goal: '#b{底面}1つの面積を求める', desc: `${face}の面積は $${cm2}$`, quiz: choose(plan.q, `$${plan.rows[0].m}$`, plan.ng) });
  plan.rows.forEach((y, i) => {
    const last = i === plan.rows.length - 1;
    b.step(eq('#b{底面積}', last ? `#b{${y.m}}` : y.m), { label: y.label, desc: y.desc, ...(i === 0 ? { fig: fig.net({ hi: 'base' }), why: plan.why } : last ? { fig: fig.net({ hi: 'base', S: cm2 }) } : {}) });
  });

  b.group({
    label: '弧の長さを求める',
    goal: `${face}の#b{弧の長さ}を求める`,
    desc: `弧は円周の $${kx}$ で、$${f.pi(arc)}$ cm`,
    quiz: choose(`${face}の#b{弧の長さ}の式は、どれ？`, `$2π×${f.n(r)}×${part}$`, [
      qnum(r) === 2 ? null : [`$π×${f.n(r)}^2×${part}$`, 'それは、面積の式だよ。いまは、まわりの長さを考えよう'],
      [`$2π×${f.n(r)}$`, 'それは、円ぜんぶの円周だよ'],
      [`$2×${f.n(r)}×${part}$`, '円周の式には、もう1つかけるものがあるよ'],
    ]),
  });
  b.step(eq('弧', `2π×${f.n(r)}×${part}`), { label: '弧の長さの式を書く', desc: `半径 $${f.n(r)}$ cm の円周の、$${part}$ 倍`, fig: fig.net({ hi: 'edge', edges: labs('弧'), S: cm2 }) });
  if (part !== kx) b.step(eq('弧', `2π×${f.n(r)}×${kx}`), { label: '約分する', desc: '面積のときと、同じ割合' });
  b.step(eq('弧', `#b{${f.u(pi(arc))}}`), { label: '弧の長さを計算する', desc: `$2×${f.n(r)}×${kx}=${f.n(arc)}$ だから、$${f.pi(arc)}$`, fig: fig.net({ hi: 'edge', edges: labs(f.u(pi(arc))), S: cm2 }) });

  b.group({
    label: '側面の横の長さ',
    goal: '#a{側面}の長方形の、横の長さを求める',
    desc: `弧と、半径2つ分をたして $(${edge})$ cm`,
    quiz: choose('側面の長方形の、横の長さは？', '弧の長さ ＋ 半径2つ分', [
      ['弧の長さ だけ', '切り口の平らな面も、側面だよ。底面のまわりを1周してみよう'],
      ['弧の長さ ＋ 半径1つ分', '底面のまわりに、まっすぐな所はどれだけあるかな'],
      ['円ぜんぶの円周', '底面は、円の一部だよ'],
    ]),
  });
  b.step(eq('横', `${f.pi(arc)}+${f.n(r)}×2`), { label: 'まわりの長さの式', desc: '底面のまわりを1周する長さ。弧と、半径2つ分', why: whyEdges([...opens].reverse(), f, r, arc, half) });
  b.step(eq('横', edge), { label: 'かけ算を先に', desc: `$${f.n(r)}×2=${f.n(two)}$。$π$ のつく数とは、まとめられない`, fig: fig.net({ hi: 'edge', sum: `(${edge})'cm'`, S: cm2 }) });

  const A = `${f.q(side)}+${f.n(flat)}`;
  b.group({
    label: '側面積を求める',
    goal: 'たて×横 で、#a{側面積}を求める',
    desc: `たて $${f.n(h)}$ cm の長方形だから、$(${A})'cm'^2$`,
    quiz: choose('#a{側面積}を計算すると、どれ？', `$${A}$`, [
      qnum(h) === 1 ? null : [`$${f.q(side)}+${f.n(two)}$`, 'たての長さは、かっこの中の両方にかけるよ'],
      [`$${f.pi(qadd(side.c, flat))}$`, '$π$ のつかない数まで、$π$ の数にしてしまっているよ'],
      qnum(h) === 1 ? null : [`$${f.pi(arc)}+${f.n(flat)}$`, 'たての長さは、かっこの中の両方にかけるよ'],
    ]),
  });
  b.step(eq('#a{側面積}', `#c{${f.n(h)}}×(${edge})`), { label: '側面積の式を書く', desc: `たては柱の#c{高さ} $${f.n(h)}$ cm、横は $(${edge})$ cm`, fig: fig.net({ hi: 'side', sum: `(${edge})'cm'`, S: cm2 }) });
  b.step(eq('#a{側面積}', `#a{${A}}`), { label: 'かっこをはずす', desc: `$${f.n(h)}×${f.pi(arc)}=${f.q(side)}$ と、$${f.n(h)}×${f.n(two)}=${f.n(flat)}$`, fig: fig.net({ hi: 'all', sum: `(${edge})'cm'`, S: cm2 }) });

  const D = tMul(S, Q(2)),
    T = pi(qadd(D.c, side.c)),
    ans = `(${f.q(T)}+${f.n(flat)})'cm'^2`;
  b.group({
    label: 'ぜんぶの面をたす',
    goal: '底面2つと側面をたして、表面積を求める',
    desc: `$π$ のつく数どうしをまとめて、$${ans}$`,
    quiz: choose('表面積の式に数を入れると、どれ？', `$${f.q(S)}×2+${A}$`, [
      [`$${f.q(S)}+${A}$`, '底面は、2つあるよ'],
      [`$(${f.q(S)}+${A})×2$`, '側面は、ひとつながりで1つだけ。2倍するのは、どの面かな'],
      [`$${f.q(S)}×2+${f.q(side)}$`, '切り口の平らな面を、わすれているよ'],
    ]),
  });
  b.step(eq('表面積', `#b{${f.q(S)}}×2+#a{${A}}`), { label: '数を入れる', desc: '底面は2つあるから、2倍する' });
  b.step(eq('表面積', `#b{${f.q(D)}}+#a{${A}}`), { label: 'かけ算を先に', desc: `2つの底面で $${f.q(S)}×2=${f.q(D)}$` });
  b.step(eq('表面積', `#e{${ans}}`), { label: 'まとめて単位をつける', desc: `$${f.q(D)}+${f.q(side)}=${f.q(T)}$。$${f.n(flat)}$ は、そのまま残す`, why: whyMix(f, D.c, side.c, flat) });
  return {
    answer: `$${ans}$`,
    check: `円柱を切り分けたとみる。もとの円柱の表面積 $${f.q(tMul(pi(dbl(r)), qadd(r, h)))}$ の $${kx}$ は $${f.q(T)}$。そこへ、切り口の面 $${f.n(flat)}$ がふえる。同じになった`,
    doneGoal: '表面積が求められた！',
  };
}
