/* 逆に求める問題（高さ・母線・半径）、体積のくらべっこ、投影図から体積を求める問題の途中式。
 *
 * 逆に求めるときは、分からない長さを x として「体積の式」をそのまま書き、方程式として解く。 */
import { byLabel, choose, dbl, eq, per, pi, Q, qdiv, qeq, qmul, qnum, qt, seedOf, say, sq, tAdd, THIRD, tMul, tSub, type BackR, type Builder, type Fm, type Of, type Qt, type Rat } from './base.ts';
import { clamp, type P2, type Scene } from './figs.ts';
import { PairFig, ProjFig } from './fproj.ts';
import { PrismFig } from './fprism.ts';
import { PyrFig } from './fpyr.ts';
import { BallFig, ConeFig, CylFig } from './fround.ts';
import { pyrFig, pyrPlan, thirdRows, tipCheck, tipVolume, type Out } from './scone.ts';
import { circlePlan, cylCheck, radiusGroup, setOf, volSteps, type Plan } from './sprism.ts';
import { why } from '../../kit/build.ts';
import type { Why } from '../../kit/theme.ts';
import { whyArc, whyBack, whyBallS, whyBallV, whyCircle, whyFan, whyLayers, whyRoll, whyThird, whyTimes } from './whys.ts';

const cm = (f: Fm, v: Rat): string => `$${f.u(v)}$`;
/** x の前の数（1 なら書かない） */
const co = (f: Fm, a: Qt): string => f.q(a) === '1' ? '' : f.q(a);

/** a x = G を解く2行 */
function solveX(b: Builder, f: Fm, a: Qt, G: Qt, x: Rat, o: { name: string; last: Scene; why?: boolean; pen?: string }): void {
  const X = `#${o.pen ?? 'e'}{x}`;
  b.step(eq(X, per(f.q(G), f.q(a))), {
    label: byLabel(f.pq(a)),
    desc: `$x$ だけにするために、両辺を $${f.q(a)}$ でわる`,
    ...(o.why === false ? {} : { why: whyBack([`${co(f, a)}x=${f.q(G)}`, `x=${per(f.q(G), f.q(a))}`, `x=${f.n(x)}`], a.pi ? '$π$ は、分子にも分母にもあるので、約分して消える' : `$${f.n(a.c)}$ 倍してできた数だから、$${f.n(a.c)}$ でわればもどる`, a.pi ? '$π$ を 3.14 にしなくてよい。文字のまま約分できる。' : '両辺を**同じ数**でわる。片方だけにしないように。') }),
  });
  b.step(eq(X, `#e{${f.u(x)}}`), { label: '計算して単位をつける', desc: `$${f.n(G.c)}÷${f.n(a.c)}=${f.n(x)}$${a.pi ? '。$π$ は約分で消える' : ''}。長さだから、単位は cm`, fig: o.last });
}

/** [1/3]×S×x = G で、S が 3 でわり切れないとき。先に両辺を 3 倍して分母をなくすと、分数の計算をしないですむ */
function times3(b: Builder, f: Fm, S: Qt, G: Qt, x: Rat, o: { name: string; last: Scene; pen?: string }): void {
  const G3 = tMul(G, Q(3));
  b.step(eq(`${co(f, S)}#${o.pen ?? 'e'}{x}`, f.q(G3)), { label: '両辺を 3 倍する', desc: `分母の 3 をなくすため。右辺は $${f.q(G)}×3=${f.q(G3)}$` });
  solveX(b, f, S, G3, x, o);
}

/* ---- 高さ・母線を求める ---- */

export function solveBack(b: Builder, p: Of<'back'>, f: Fm): Out {
  const { s, g, r, G } = p,
    cone = s === 'cone';
  const S = pi(sq(r)),
    C = pi(dbl(r));
  const name = cone ? '円錐' : '円柱';
  const what = cone && g !== 'v' ? '母線' : '高さ';
  const unit = g === 'v' ? ('cm3' as const) : ('cm2' as const);
  const gw = g === 'v' ? '体積' : g === 'l' ? '側面積' : '表面積';
  /* 答え */
  const rest = g === 's' ? tSub(G, cone ? S : tMul(S, Q(2))) : G;
  const x = g === 'v' ? (cone ? qdiv(qmul(G.c, Q(3)), S.c) : qdiv(G.c, S.c)) : cone ? qdiv(rest.c, r) : qdiv(rest.c, C.c);
  const xp = `#${what === '母線' ? 'd' : 'c'}{x}`;
  const cyl = cone ? null : new CylFig(r, x, { r: f.u(r), h: 'x' }),
    cylE = cone ? null : new CylFig(r, x, { r: f.u(r), h: f.u(x) });
  const cn = cone ? new ConeFig(r, g === 'v' ? x : null, g === 'v' ? null : x, { r: f.u(r), ...(g === 'v' ? { h: 'x' } : { l: 'x' }) }) : null,
    cnE = cone ? new ConeFig(r, g === 'v' ? x : null, g === 'v' ? null : x, { r: f.u(r), ...(g === 'v' ? { h: f.u(x) } : { l: f.u(x) }) }) : null;
  const seed = seedOf(r, G.c);
  b.start([], { label: '問題の図', desc: `底面の半径 $${f.n(r)}$ cm の${name}。${gw}は $${f.u(G, unit)}$。${what}を $#${what === '母線' ? 'd' : 'c'}{x}$ cm とする`, goal: `${name}の${what}を求める`, fig: (cyl ?? cn)!.start() });

  if (g === 'v') {
    b.add(eq('体積', cone ? '[1/3]×#b{底面積}×#c{高さ}' : '#b{底面積}×#c{高さ}'), {
      label: '体積の式を思い出す',
      goal: '体積の公式の、どこが分からないかを見る',
      desc: `体積と底面の半径は分かっている。分からないのは#c{高さ}だけ`,
      quiz: choose(`${name}の体積の式は、どれ？`, cone ? '$[1/3]×$ #b{底面積} × #c{高さ}' : '#b{底面積} × #c{高さ}', [
        [cone ? '#b{底面積} × #c{高さ}' : '$[1/3]×$ #b{底面積} × #c{高さ}', cone ? 'それは円柱の体積だよ' : 'それは円錐の体積だよ'],
        ['#b{底面の円周} × #c{高さ}', 'それは側面積の式だよ'],
        ['#b{底面積} ＋ #c{高さ}', '体積は、底面が高さのぶんだけ積み重なったもの。たし算かな、かけ算かな'],
      ]),
      fig: cone ? cn!.ghost() : cyl!.bases(),
      why: cone ? whyThird('cone', f.u(tMul(G, Q(3)), 'cm3')) : whyLayers(f, S, x, cylE!.grows([0.02, 0.4, 0.75, 1], f.u(S, 'cm2')), true),
    });
    const plan = circlePlan(f, r);
    b.group({ label: '底面積を求める', goal: '#b{底面積}を求める', desc: `円の面積は $${f.u(S, 'cm2')}$`, quiz: choose(plan.q, `$${plan.rows[0].m}$`, plan.ng) });
    const face = (cyl ?? cn)!;
    b.step(eq('#b{底面積}', plan.rows[0].m), { label: plan.rows[0].label, desc: plan.rows[0].desc, ...face.toFace(b.figure!), why: whyCircle(f, r) });
    b.step(eq('#b{底面積}', `#b{${plan.rows[1].m}}`), { label: plan.rows[1].label, desc: plan.rows[1].desc, fig: face.face({ area: f.u(S, 'cm2') }) });
    const k = cone ? tMul(S, THIRD) : S;
    b.group({
      label: '高さを x cm として解く',
      goal: '体積の式をつくって、#c{高さ x} を求める',
      desc: `$${cone ? '[1/3]×' : ''}${f.q(S)}×x=${f.q(G)}$ から、$x=${f.n(x)}$`,
      quiz: choose('高さを $x$ cm とすると、どの式になる？', `$${cone ? '[1/3]×' : ''}${f.q(S)}×x=${f.q(G)}$`, [
        cone ? [`$${f.q(S)}×x=${f.q(G)}$`, '円錐の体積には、$[1/3]$ がつくよ'] : [`$[1/3]×${f.q(S)}×x=${f.q(G)}$`, 'これは円柱だから、$[1/3]$ はつかないよ'],
        [`$${f.q(C)}×x=${f.q(G)}$`, `$${f.q(C)}$ は円周だよ。体積に使うのは、底面の円の面積`],
        [`$${f.q(G)}×x=${f.q(S)}$`, '体積は、いちばんあとに出てくる数。右に書くのはどちらかな'],
      ]),
    });
    b.step(eq(`${cone ? '[1/3]×' : ''}#b{${f.q(S)}}×${xp}`, f.q(G)), { label: '体積の式を書く', desc: `体積が $${f.q(G)}$ になるように、式をつくる`, ...face.stack(b.figure!, f.u(S, 'cm2')), fresh: true });
    const end = { name: '高さ', last: (cylE ?? cnE)!.start(), pen: 'c' };
    if (cone && k.c.d !== 1) times3(b, f, S, G, x, end);
    else {
      if (cone) b.step(eq(`${co(f, k)}${xp}`, f.q(G)), { label: '左辺を計算する', desc: `$[1/3]×${f.q(S)}=${f.q(k)}$` });
      solveX(b, f, k, G, x, end);
    }
    const V = tMul(tMul(S, x), cone ? THIRD : Q(1));
    return { answer: cm(f, x), check: `高さ ${cm(f, x)} で、体積を計算してみる。$${cone ? '[1/3]×' : ''}${f.q(S)}×${f.n(x)}=${f.q(V)}$ で、問題の体積と同じになった`, doneGoal: '高さが求められた！' };
  }
  /* 側面積・表面積から */
  const fig = (cyl ?? cn)!,
    end = (cylE ?? cnE)!;
  const net = (o: { hi: 'side' | 'base' | 'all' | 'edge'; S?: string; A?: string; c?: string }): Scene => fig.net(o);
  const side = cone ? `π×${xp}×#b{半径}` : `${xp}×#b{底面の円周}`;
  b.add(eq(gw, g === 'l' ? side : cone ? '#b{底面積}+#a{側面積}' : '#b{底面積}×2+#a{側面積}'), {
    label: '展開図にひらく',
    goal: `${gw}が、どんな面でできているかを見る`,
    desc: g === 'l' ? (cone ? '側面のおうぎ形の半径が、求めたい#d{母線}' : '側面の長方形の、たてが#c{高さ}、横が底面の円周') : cone ? '円が1つと、おうぎ形が1つ' : '円が2つと、長方形が1つ',
    quiz:
      g === 's'
        ? choose(`${name}の表面積の式は、どれ？`, cone ? '#b{底面積} ＋ #a{側面積}' : '#b{底面積} $×2$ ＋ #a{側面積}', [
            [cone ? '#b{底面積} $×2$ ＋ #a{側面積}' : '#b{底面積} ＋ #a{側面積}', '展開図で、円がいくつあるか数えてみよう'],
            ['#b{底面積} × 高さ', 'それは体積の式だよ'],
          ])
        : choose(`${name}の側面積の式は、どれ？`, cone ? '$π×$ #d{母線} $×$ #b{底面の半径}' : '#c{高さ} × #b{底面の円周}', [
            [cone ? '$π×$ 母線 $×$ 母線' : '#c{高さ} × #b{底面積}', cone ? 'それは、半径が母線の円ぜんぶの面積だよ' : 'それは体積の式だよ。側面の長方形の、たてと横を見よう'],
            [cone ? '$[1/3]×$ 底面積 $×$ 高さ' : '#c{高さ} × #b{底面の直径}', cone ? 'それは体積の式だよ' : '横の長さは、円のまわり1周分だよ'],
          ]),
    ...fig.open(b.figure!, net({ hi: g === 'l' ? 'side' : 'all' })),
    why: cone ? whyFan(f, r, x) : whyRoll(f, r, fig.rolls([0, 0.35, 0.7, 1], f.u(C))),
  });
  if (g === 's') {
    const plan = circlePlan(f, r);
    b.group({ label: '底面積を求める', goal: '#b{底面}の円の面積を求める', desc: `円の面積は $${f.u(S, 'cm2')}$${cone ? '' : `。2つで $${f.q(tMul(S, Q(2)))}$`}` });
    b.step(eq('#b{底面積}', plan.rows[0].m), { label: plan.rows[0].label, desc: plan.rows[0].desc, fig: net({ hi: 'base' }), why: whyCircle(f, r) });
    b.step(eq('#b{底面積}', `#b{${plan.rows[1].m}}`), { label: plan.rows[1].label, desc: plan.rows[1].desc, fig: net({ hi: 'base', S: f.u(S, 'cm2') }) });
    b.group({
      label: '側面積を求める',
      goal: '表面積から底面の分をひいて、#a{側面積}を求める',
      desc: `$${f.q(G)}-${cone ? f.q(S) : f.q(tMul(S, Q(2)))}=${f.q(rest)}$`,
      quiz: choose('#a{側面積}は、どうやって求める？', cone ? `$${f.q(G)}-${f.q(S)}$` : `$${f.q(G)}-${f.q(S)}×2$`, [
        cone ? [`$${f.q(G)}-${f.q(S)}×2$`, '円錐の底面は1つだけだよ'] : [`$${f.q(G)}-${f.q(S)}$`, '円柱の底面は、上と下に2つあるよ'],
        [`$${f.q(G)}+${f.q(S)}$`, '表面積には、もう底面が入っているよ。側面だけにするには？'],
      ]),
    });
    b.step(eq('#a{側面積}', cone ? `${f.q(G)}-#b{${f.q(S)}}` : `${f.q(G)}-#b{${f.q(S)}}×2`), { label: '底面の分をひく', desc: `表面積から、円${cone ? '1つ' : '2つ'}分をのぞくと、側面だけが残る`, fig: net({ hi: 'side', S: f.u(S, 'cm2') }) });
    if (!cone) b.step(eq('#a{側面積}', `${f.q(G)}-#b{${f.q(tMul(S, Q(2)))}}`), { label: '円2つ分を計算する', desc: `$${f.n(S.c)}×2=${f.n(dbl(S.c))}$` });
    b.step(eq('#a{側面積}', `#a{${f.q(rest)}}`), { label: 'ひき算をする', desc: `$${f.n(G.c)}-${f.n(cone ? S.c : dbl(S.c))}=${f.n(rest.c)}$`, fig: net({ hi: 'side', S: f.u(S, 'cm2'), A: f.u(rest, 'cm2') }) });
  }
  if (cone) {
    b.group({
      label: '母線を x cm として解く',
      goal: '側面積の式をつくって、#d{母線 x} を求める',
      desc: `$π×x×${f.n(r)}=${f.q(rest)}$ から、$x=${f.n(x)}$`,
      quiz: choose('母線を $x$ cm とすると、どの式になる？', `$π×x×${f.n(r)}=${f.q(rest)}$`, [
        [`$π×x^2=${f.q(rest)}$`, 'それは、半径が $x$ の円ぜんぶの面積だよ。側面は、その一部'],
        [`$2π×x=${f.q(rest)}$`, 'それは円周の式だよ。いまは面積の式をつくりたい'],
        [`$π×${f.n(r)}^2×x=${f.q(rest)}$`, 'それは体積の式の形だよ'],
      ]),
    });
    b.step(eq(`π×${xp}×${f.n(r)}`, f.q(rest)), { label: '側面積の式を書く', desc: '側面積は $π×$母線$×$半径', fig: net({ hi: 'side', A: f.u(rest, 'cm2') }), why: seed % 2 ? whyArc(f, r, cn!.rolls([0, 0.4, 0.75, 1], f.u(C))) : undefined, fresh: true });
    b.step(eq(`${f.pi(r)}${xp}`, f.q(rest)), { label: '左辺をまとめる', desc: `$π×x×${f.n(r)}$ は $${f.pi(r)}x$ と書ける` });
    solveX(b, f, pi(r), rest, x, { name: '母線', last: end.start(), pen: 'd' });
  } else {
    b.group({
      label: '高さを x cm として解く',
      goal: '側面積の式をつくって、#c{高さ x} を求める',
      desc: `$x×${f.pi(C.c)}=${f.q(rest)}$ から、$x=${f.n(x)}$`,
      quiz: choose('高さを $x$ cm とすると、どの式になる？', `$x×${f.pi(C.c)}=${f.q(rest)}$`, [
        [`$x×${f.q(S)}=${f.q(rest)}$`, `$${f.q(S)}$ は、底面の面積だよ。長方形の横は、円周`],
        [`$x×${f.n(dbl(r))}=${f.q(rest)}$`, '横の長さは、直径ではなく円周だよ'],
      ]),
    });
    b.step(eq(`${xp}×2π×#b{${f.n(r)}}`, f.q(rest)), { label: '側面積の式を書く', desc: 'たて×横。横は、底面の円周', fig: net({ hi: 'side', c: f.u(C), A: f.u(rest, 'cm2') }), fresh: true });
    b.step(eq(`${f.pi(C.c)}${xp}`, f.q(rest)), { label: '左辺をまとめる', desc: `$2π×${f.n(r)}=${f.pi(C.c)}$` });
    solveX(b, f, C, rest, x, { name: '高さ', last: end.start(), pen: 'c' });
  }
  const A = cone ? pi(qmul(x, r)) : tMul(C, x);
  const chk = cone ? `側面積は $π×${f.n(x)}×${f.n(r)}=${f.q(A)}$` : `側面積は $${f.n(x)}×${f.pi(C.c)}=${f.q(A)}$`;
  return { answer: cm(f, x), check: g === 'l' ? `${what} ${cm(f, x)} で計算してみる。${chk} で、問題の側面積と同じになった` : `${what} ${cm(f, x)} で計算してみる。${chk} になる。底面${cone ? '1つ' : '2つ'}をたすと $${f.q(tAdd(A, cone ? S : tMul(S, Q(2))))}$ で、問題の表面積と同じになった`, doneGoal: `${what}が求められた！` };
}

/* ---- 半径を求める ---- */

/** 半径の2乗（3乗）と、その根 */
export function radiusOf(s: BackR, G: Qt, h: Rat | null): { pow: 1 | 2 | 3; v: Rat; r: number } {
  const c = G.c;
  switch (s) {
    case 'cyl': {
      const v = qdiv(c, h!);
      return { pow: 2, v, r: Math.sqrt(qnum(v)) };
    }
    case 'cone': {
      const v = qdiv(qmul(c, Q(3)), h!);
      return { pow: 2, v, r: Math.sqrt(qnum(v)) };
    }
    case 'ball': {
      const v = qdiv(qmul(c, Q(3)), Q(4));
      return { pow: 3, v, r: Math.cbrt(qnum(v)) };
    }
    case 'balls': {
      const v = qdiv(c, Q(4));
      return { pow: 2, v, r: Math.sqrt(qnum(v)) };
    }
    case 'cyll': {
      const v = qdiv(c, qmul(Q(2), h!));
      return { pow: 1, v, r: qnum(v) };
    }
    default: {
      const v = qdiv(c, h!);
      return { pow: 1, v, r: qnum(v) };
    }
  }
}
/** 2回（3回）かけてできた数を、もとの数にもどす */
const whyRoot = (f: Fm, v: Rat, r: Rat, k: 2 | 3): Why => {
  const R = qnum(r);
  const near = [R - 1, R, R + 1].filter((x) => x > 0 && Number.isInteger(x));
  const show = near.length > 1 ? near : [R];
  const m = (x: number): string => (k === 2 ? `${x}×${x}` : `${x}×${x}×${x}`);
  return why(`${k === 2 ? '2' : '3'}回かけた数から、どうやって半径を見つけるの？`, `小さい数から順に${k === 2 ? '2回' : '3回'}かけてみて、$${f.n(v)}$ になる数をさがす。`, [
    Number.isInteger(R) ? { lines: show.map((x) => eq(m(x), String(k === 2 ? x * x : x ** 3))), note: `$${f.n(r)}$ のとき、ちょうど $${f.n(v)}$ になる` } : { lines: [eq(k === 2 ? `${f.n(r)}×${f.n(r)}` : `${f.n(r)}×${f.n(r)}×${f.n(r)}`, f.n(v))], note: 'ちょうど同じになる数が、半径' },
  ], `$${f.n(v)}÷${k}$ ではない。${k === 2 ? '「2乗」' : '「3乗」'}は、同じ数を${k}回かけること。`);
};
export function solveBackr(b: Builder, p: Of<'backr'>, f: Fm): Out {
  const { s, G, h } = p;
  const { pow, v, r: rn } = radiusOf(s, G, h);
  const r = Q(Math.round(rn * 100), 100);
  const isCyl = s === 'cyl' || s === 'cyll',
    isCone = s === 'cone' || s === 'conel',
    ball = s === 'ball' || s === 'balls';
  const name = isCyl ? '円柱' : isCone ? '円錐' : '球';
  const gw = s === 'cyl' || s === 'cone' || s === 'ball' ? '体積' : s === 'balls' ? '表面積' : '側面積';
  const unit = gw === '体積' ? ('cm3' as const) : ('cm2' as const);
  const H = h ? f.u(h) : undefined;
  const mk = (rl: string): CylFig | ConeFig | BallFig => (isCyl ? new CylFig(r, h!, { r: rl, h: H }) : isCone ? new ConeFig(r, s === 'cone' ? h : null, s === 'conel' ? h : null, { r: rl, ...(s === 'cone' ? { h: H } : { l: H }) }) : new BallFig(false, { r: rl }));
  const fig = mk('r'),
    end = mk(f.u(r));
  const hw = s === 'conel' ? `#d{母線}は $${f.n(h!)}$ cm` : h ? `#c{高さ}は $${f.n(h)}$ cm` : '';
  b.start([], { label: '問題の図', desc: `${gw}が $${f.u(G, unit)}$ の${name}。${hw ? `${hw}。` : ''}半径を $#b{r}$ cm とする`, goal: `${ball ? '球' : '底面の円'}の半径を求める`, fig: fig.start() });
  const F: Record<BackR, [string, string]> = {
    cyl: ['π×#b{r^2}×#c{高さ}', '底面積×高さ'],
    cone: ['[1/3]×π×#b{r^2}×#c{高さ}', '円錐は、円柱の $[1/3]$'],
    ball: ['[4/3]π#b{r^3}', '球の体積の公式'],
    balls: ['4π#b{r^2}', '球の表面積の公式'],
    cyll: ['#c{高さ}×2π#b{r}', '側面をひらくと、たてが高さ、横が円周の長方形'],
    conel: ['π×#d{母線}×#b{r}', '側面のおうぎ形の面積'],
  };
  const N: Record<BackR, [string, [string, string][]]> = {
    cyl: ['$πr^2×$高さ', [['$2πr×$高さ', 'それは側面積の式だよ'], ['$[1/3]×πr^2×$高さ', 'それは円錐の体積だよ']]],
    cone: ['$[1/3]×πr^2×$高さ', [['$πr^2×$高さ', 'それは円柱の体積だよ'], ['$π×$母線$×r$', 'それは側面積の式だよ']]],
    ball: ['$[4/3]πr^3$', [['$4πr^2$', 'それは表面積の公式だよ'], ['$[1/3]πr^3$', '円錐の公式とまざっているよ']]],
    balls: ['$4πr^2$', [['$[4/3]πr^3$', 'それは体積の公式だよ'], ['$πr^2$', 'それは、円1つの面積だよ']]],
    cyll: ['高さ$×2πr$', [['高さ$×πr^2$', 'それは体積の式だよ'], ['高さ$×2r$', '横の長さは、直径ではなく円周だよ']]],
    conel: ['$π×$母線$×r$', [['$π×$母線$×$母線', 'それは、円ぜんぶの面積だよ'], ['$[1/3]×πr^2×$母線', 'それは体積の式とまざっているよ']]],
  };
  const w0: Why = s === 'cyl' ? whyLayers(f, pi(v), h!, (end as CylFig).grows([0.02, 0.4, 0.75, 1], ''), true) : s === 'cone' ? whyThird('cone', f.u(tMul(G, Q(3)), 'cm3')) : s === 'ball' ? whyBallV(f, r, [new BallFig(false, { r: f.u(r) }).can({ hLab: f.u(dbl(r)) }), new BallFig(false, { r: f.u(r) }).can({ hLab: f.u(dbl(r)), lv: 2 / 3, ball: false, lab: '[2/3]' })]) : s === 'balls' ? whyBallS(f, r, new BallFig(false, { r: f.u(r) }).can({ side: true, hLab: f.u(dbl(r)) })) : s === 'cyll' ? whyRoll(f, r, (end as CylFig).rolls([0, 0.35, 0.7, 1], f.u(pi(dbl(r))))) : whyFan(f, r, h!);
  const openIt = s === 'cyll' ? (fig as CylFig).open(b.figure!, (fig as CylFig).net({ hi: 'side' })) : s === 'conel' ? (fig as ConeFig).open(b.figure!, (fig as ConeFig).net({ hi: 'side' })) : null;
  b.add(eq(gw, F[s][0]), { label: '公式を思い出す', goal: `${name}の${gw}の公式を、文字 r を使って書く`, desc: F[s][1], quiz: choose(`${name}の${gw}の式は、どれ？`, N[s][0], N[s][1]), ...(openIt ?? { fig: s === 'cyl' ? (fig as CylFig).bases() : s === 'cone' ? (fig as ConeFig).ghost() : (fig as BallFig).whole() }), why: w0 });
  /* 式 */
  const R2 = pow === 3 ? '#b{r^3}' : pow === 2 ? '#b{r^2}' : '#b{r}';
  const lhs: Record<BackR, string> = { cyl: `π×#b{r^2}×${h ? f.n(h) : ''}`, cone: `[1/3]×π×#b{r^2}×${h ? f.n(h) : ''}`, ball: '[4/3]π×#b{r^3}', balls: '4π×#b{r^2}', cyll: `${h ? f.n(h) : ''}×2π×#b{r}`, conel: `π×${h ? f.n(h) : ''}×#b{r}` };
  const plain = (x: string): string => x.replace(/#b\{(r(?:\^\d)?)\}/g, '$1');
  const wrong: Record<BackR, string> = { cyl: `2π×r×${h ? f.n(h) : ''}`, cone: `π×r^2×${h ? f.n(h) : ''}`, ball: '4π×r^2', balls: '[4/3]π×r^3', cyll: `${h ? f.n(h) : ''}×π×r^2`, conel: `π×${h ? f.n(h) : ''}^2×r` };
  b.group({
    label: '式をつくって整理する',
    goal: pow === 1 ? '式をつくって、半径 #b{r} を求める' : `式をつくって、$r^${pow}$ がいくつかを求める`,
    desc: `$${plain(lhs[s])}=${f.q(G)}$ から、$${plain(R2)}=${f.n(v)}$`,
    quiz: choose('半径を $r$ cm とすると、どの式になる？', `$${plain(lhs[s])}=${f.q(G)}$`, [
      [`$${wrong[s]}=${f.q(G)}$`, `${gw}の式になっているか、公式と見くらべよう`],
      [`$${plain(lhs[s]).replace('π×', '').replace('π', '')}=${f.q(G)}$`, '左の式にも、$π$ があるはずだよ'],
    ]),
  });
  b.step(eq(lhs[s], f.q(G)), { label: '数を入れる', desc: `分かっている数を入れて、${gw}の $${f.q(G)}$ と等しいとおく`, ...(openIt ? { fig: s === 'cyll' ? (fig as CylFig).net({ hi: 'side', A: f.u(G, 'cm2') }) : (fig as ConeFig).net({ hi: 'side', A: f.u(G, 'cm2') }) } : {}), fresh: true });
  /* 分母に 3 が残るときは、先に両辺を 3 倍しておく */
  const x3 = s === 'ball' || (s === 'cone' && qmul(h!, THIRD).d !== 1);
  const W = x3 ? tMul(G, Q(3)) : G;
  const k: Qt = s === 'cyl' ? pi(h!) : s === 'cone' ? pi(x3 ? h! : qmul(h!, THIRD)) : s === 'ball' || s === 'balls' ? pi(4) : s === 'cyll' ? pi(dbl(h!)) : pi(h!);
  if (x3) b.step(eq(`${f.q(k)}${R2}`, f.q(W)), { label: '両辺を 3 倍する', desc: `分母の 3 をなくすため。右辺は $${f.q(G)}×3=${f.q(W)}$` });
  else if (s !== 'balls') b.step(eq(`${f.q(k)}${R2}`, f.q(G)), { label: '左辺をまとめる', desc: `数をまとめて、$${f.q(k)}$ を前に書く` });
  b.step(eq(R2, per(f.q(W), f.q(k))), { label: byLabel(f.pq(k)), desc: `$${plain(R2)}$ だけにするために、両辺を $${f.q(k)}$ でわる`, why: whyBack([`${f.q(k)}${plain(R2)}=${f.q(W)}`, `${plain(R2)}=${per(f.q(W), f.q(k))}`, `${plain(R2)}=${f.n(v)}`], '$π$ は、分子にも分母にもあるので、約分して消える', '$π$ を 3.14 にしなくてよい。文字のまま約分できる。') });
  if (pow === 1) b.step(eq(R2, `#e{${f.u(r)}}`), { label: '計算して単位をつける', desc: `$π$ は約分で消えて、$${f.n(G.c)}÷${f.n(k.c)}=${f.n(r)}$。長さだから、単位は cm`, fig: end.start() });
  else {
    b.step(eq(R2, f.n(v)), { label: '右辺を計算する', desc: `$π$ は約分で消えて、$${f.n(W.c)}÷${f.n(k.c)}=${f.n(v)}$` });
    const near = qeq(qmul(v, Q(1, pow)), r) ? null : f.n(qmul(v, Q(1, pow)));
    b.group({
      label: '半径を見つける',
      goal: `${pow}回かけて $${f.n(v)}$ になる数をさがす`.replace(/\$/g, ''),
      desc: `$${pow === 2 ? `${f.n(r)}×${f.n(r)}` : `${f.n(r)}×${f.n(r)}×${f.n(r)}`}=${f.n(v)}$ だから、半径は $${f.n(r)}$ cm`,
      quiz: choose(`$r^${pow}=${f.n(v)}$ になる正の数 $r$ は、どれ？`, `$${f.n(r)}$`, [near ? [`$${near}$`, `$${f.n(v)}÷${pow}$ ではないよ。同じ数を${pow}回かけて、$${f.n(v)}$ になる数をさがそう`] : [`$${f.n(qmul(r, Q(2)))}$`, `${pow}回かけて、たしかめてみよう`], [`$${f.n(v)}$`, `$${f.n(v)}$ は、もう${pow}回かけたあとの数だよ`]]),
    });
    b.step(eq(R2, pow === 2 ? `${f.n(r)}×${f.n(r)}` : `${f.n(r)}×${f.n(r)}×${f.n(r)}`), { label: `${pow}回かけた形にする`, desc: `同じ数を${pow}回かけて $${f.n(v)}$ になるのは、$${f.n(r)}$`, why: whyRoot(f, v, r, pow) });
    b.step(eq('#b{r}', `#e{${f.u(r)}}`), { label: '半径を答える', desc: '長さだから、正の数。単位は cm', fig: end.start() });
  }
  const put = `${plain(lhs[s]).replace(/r/g, `${f.n(r)}`)}`;
  return { answer: cm(f, r), check: `半径 ${cm(f, r)} で計算してみる。$${put}=${f.q(G)}$ で、問題の${gw}と同じになった`, doneGoal: '半径が求められた！' };
}

/* ---- 角柱・角錐の高さ ---- */

const PENTA: P2[] = [[0, 0], [3, -0.2], [4.4, 1.8], [2.4, 3.6], [-0.4, 2.4]];
export function solveBackp(b: Builder, p: Of<'backp'>, f: Fm): Out {
  const { s, g, a, V } = p,
    pyr = s === 'pyr';
  const S = g === 'S' ? a : sq(a),
    x = qdiv(pyr ? qmul(V, Q(3)) : V, S);
  const name = g === 'S' ? (pyr ? '五角錐' : '五角柱') : pyr ? '正四角錐' : '正四角柱';
  const A = f.u(S, 'cm2');
  const mk = (hv: string): { start: Scene; stack: (from: Scene) => { fig: Scene; tween: (t: number) => Scene; ms: number }; face: (area?: string) => Scene; ghost: Scene } => {
    if (pyr) {
      const y = 4.6,
        H = clamp((qnum(x) / Math.sqrt(qnum(S))) * y, y * 0.7, y * 1.4);
      const fg = new PyrFig(name, g === 'S' ? PENTA : [[0, 0], [y, 0], [y, y], [0, y]], g === 'S' ? 4.2 : H, { ...(g === 'S' ? {} : { a: f.u(a) }), h: hv });
      return { start: g === 'S' ? fg.given(A) : fg.start(), stack: (from) => fg.stack(from, A), face: (area) => (g === 'S' ? fg.given(A) : fg.face({ area })), ghost: fg.ghost() };
    }
    const n = qnum(a);
    const fg = g === 'S' ? new PrismFig(name, { b: PENTA, need: [] }, x, hv, { width: Math.max(3, Math.sqrt(qnum(S))) }) : new PrismFig(name, { b: [[0, 0], [n, 0], [n, n], [0, n]], need: [{ id: 'front', a: [0, 0], b: [n, 0], v: f.u(a), d: -13 }, { id: 'side', a: [n, 0], b: [n, n], v: f.u(a), d: -20 }] }, x, hv, { width: n });
    return { start: g === 'S' ? fg.given(A) : fg.start(), stack: (from) => fg.stack(from, A), face: (area) => (g === 'S' ? fg.given(A) : fg.face({ area })), ghost: g === 'S' ? fg.given(A) : fg.bases() };
  };
  const fig = mk('x'),
    end = mk(f.u(x));
  b.start([], { label: '問題の図', desc: `${g === 'S' ? `#b{底面積}が $${A}$` : `底面が1辺 $${f.n(a)}$ cm の#b{正方形}`}、体積が $${f.u(V, 'cm3')}$ の${name}。高さを $#c{x}$ cm とする`, goal: `${name}の高さを求める`, fig: fig.start });
  b.add(eq('体積', pyr ? '[1/3]×#b{底面積}×#c{高さ}' : '#b{底面積}×#c{高さ}'), {
    label: '体積の式を思い出す',
    goal: '体積の公式の、どこが分からないかを見る',
    desc: '体積と#b{底面}は分かっている。分からないのは#c{高さ}だけ',
    quiz: choose(`${name}の体積の式は、どれ？`, pyr ? '$[1/3]×$ #b{底面積} × #c{高さ}' : '#b{底面積} × #c{高さ}', [
      [pyr ? '#b{底面積} × #c{高さ}' : '$[1/3]×$ #b{底面積} × #c{高さ}', pyr ? 'それは柱の体積だよ。先がとがっているときは？' : '$[1/3]$ をかけるのは、錐のときだよ'],
      ['#b{底面積} ＋ #c{高さ}', '体積は、底面が高さのぶんだけ積み重なったもの。たし算かな、かけ算かな'],
      ['#b{底面積} × 2 ＋ 側面積', 'それは表面積の式だよ'],
    ]),
    fig: fig.ghost,
    why: pyr ? whyThird('pyr', f.u(qmul(V, Q(3)), 'cm3')) : whyLayers(f, qt(S), x, [0.02, 0.4, 0.75, 1].map((u) => fig.stack(fig.start).tween(0.4 + u * 0.6))),
  });
  if (g === 'sq') {
    b.group({ label: '底面積を求める', goal: '#b{底面積}を求める', desc: `正方形の面積は $${A}$`, quiz: choose('#b{底面積}の式は、どれ？', `$${f.n(a)}×${f.n(a)}$`, [[`$${f.n(a)}×4$`, 'それは、正方形のまわりの長さだよ'], [`$${f.n(a)}×2$`, '面積は、たて×横 だよ']]) });
    b.step(eq('#b{底面積}', `${f.n(a)}×${f.n(a)}`), { label: '底面積の式を書く', desc: `1辺 $${f.n(a)}$ cm の正方形`, fig: fig.face(), why: why('なぜ、底面積から先に求めるの？', '分かっているのは、底面の**1辺**の長さ。体積の式に入れるのは、1辺ではなく**底面積**だから、先に面積にしておく。', [{ fig: fig.face() }, { lines: [eq('"体積"', `${pyr ? '[1/3]×' : ''}#b{"底面積"}×#c{"高さ"}`)], note: '底面積が数になれば、分からないのは#c{高さ}だけになる' }], '底面の1辺を、そのまま体積の式に入れないように。') });
    b.step(eq('#b{底面積}', `#b{${f.n(S)}}`), { label: '底面積を計算する', desc: `$${f.n(a)}×${f.n(a)}=${f.n(S)}$`, fig: fig.face(A) });
  }
  const k = pyr ? qmul(S, THIRD) : S;
  b.group({
    label: '高さを x cm として解く',
    goal: '体積の式をつくって、#c{高さ x} を求める',
    desc: `$${pyr ? '[1/3]×' : ''}${f.n(S)}×x=${f.n(V)}$ から、$x=${f.n(x)}$`,
    quiz: choose('高さを $x$ cm とすると、どの式になる？', `$${pyr ? '[1/3]×' : ''}${f.n(S)}×x=${f.n(V)}$`, [
      pyr ? [`$${f.n(S)}×x=${f.n(V)}$`, '錐の体積には、$[1/3]$ がつくよ'] : [`$[1/3]×${f.n(S)}×x=${f.n(V)}$`, 'これは柱だから、$[1/3]$ はつかないよ'],
      [`$${f.n(V)}×x=${f.n(S)}$`, '底面積に高さをかけたものが、体積になるよ'],
      [`$${f.n(S)}+x=${f.n(V)}$`, '底面積と高さは、かけるよ'],
    ]),
  });
  b.step(eq(`${pyr ? '[1/3]×' : ''}#b{${f.n(S)}}×#c{x}`, f.n(V)), { label: '体積の式を書く', desc: `体積が $${f.n(V)}$ になるように、式をつくる`, ...fig.stack(b.figure!), fresh: true });
  const goal = { name: '高さ', last: end.start, pen: 'c' };
  if (pyr && k.d === 1) b.step(eq(`${co(f, qt(k))}#c{x}`, f.n(V)), { label: '左辺を計算する', desc: `$[1/3]×${f.n(S)}=${f.n(k)}$` });
  if (pyr && k.d !== 1) times3(b, f, qt(S), qt(V), x, goal);
  else if (!qeq(k, Q(1))) solveX(b, f, qt(k), qt(V), x, goal);
  else b.step(eq('#c{x}', `#e{${f.u(x)}}`), { label: '高さを答える', desc: '$1×x$ は、$x$ のこと。長さだから、単位は cm', fig: end.start });
  return { answer: cm(f, x), check: `高さ ${cm(f, x)} で、体積を計算してみる。$${pyr ? '[1/3]×' : ''}${f.n(S)}×${f.n(x)}=${f.n(V)}$ で、問題の体積と同じになった`, doneGoal: '高さが求められた！' };
}

/* ---- 体積は何倍か ---- */

export function solveRatio(b: Builder, p: Of<'ratio'>, f: Fm): Out {
  const A = { s: p.s1, r: p.r1, h: p.h1 },
    B = { s: p.s2, r: p.r2, h: p.h2 };
  const vol = (q: typeof A): Qt => tMul(pi(qmul(sq(q.r), q.h)), q.s === 'cone' ? THIRD : Q(1));
  const va = vol(A),
    vb = vol(B),
    k = qdiv(vb.c, va.c);
  const nm = (s: 'cyl' | 'cone'): string => (s === 'cyl' ? '円柱' : '円錐');
  const fig = new PairFig({ ...A, rl: f.u(A.r), hl: f.u(A.h) }, { ...B, rl: f.u(B.r), hl: f.u(B.h) });
  const a3 = f.u(va, 'cm3'),
    b3 = f.u(vb, 'cm3');
  b.start([], { label: '問題の図', desc: `#a{ア}は${nm(A.s)}、#d{イ}は${nm(B.s)}。イの体積は、アの体積の何倍かを調べる`, goal: 'イの体積が、アの体積の何倍かを求める', fig: fig.scene() });
  const one = (id: 'ア' | 'イ', q: typeof A, V: Qt, pen: 'a' | 'd', figs: [Scene, Scene], other: typeof A): void => {
    const cone = q.s === 'cone',
      S = pi(sq(q.r));
    b.group({
      label: `${id}の体積を求める`,
      goal: `#${pen}{${id}}の${nm(q.s)}の体積を求める`,
      desc: `#${pen}{${id}}の体積は $${f.u(V, 'cm3')}$`,
      quiz: choose(`#${pen}{${id}}の体積の式は、どれ？`, `$${cone ? '[1/3]×' : ''}π×${f.n(q.r)}^2×${f.n(q.h)}$`, [
        cone ? [`$π×${f.n(q.r)}^2×${f.n(q.h)}$`, 'それは円柱の体積だよ。先がとがっているときは？'] : [`$[1/3]×π×${f.n(q.r)}^2×${f.n(q.h)}$`, `それは円錐の体積だよ。${id}の形を、もう一度見よう`],
        [`$${cone ? '[1/3]×' : ''}2π×${f.n(q.r)}×${f.n(q.h)}$`, '底面積は、円周ではなく円の面積だよ'],
        qeq(other.r, q.r) && qeq(other.h, q.h) ? null : [`$${cone ? '[1/3]×' : ''}π×${f.n(other.r)}^2×${f.n(other.h)}$`, 'それは、もう1つの立体の長さだよ'],
      ]),
    });
    /* アとイで、同じ説明をくり返さない */
    const reason = (): Why => {
      if (id === 'イ' && other.s === q.s) return cone ? whyCircle(f, q.r) : whyLayers(f, S, q.h, new CylFig(q.r, q.h, { r: f.u(q.r), h: f.u(q.h) }).grows([0.02, 0.4, 0.75, 1], f.u(S, 'cm2')), true);
      return cone ? whyThird('cone', f.u(tMul(S, q.h), 'cm3')) : whyCircle(f, q.r);
    };
    const L = `#${pen}{${id}}`;
    b.step(eq(L, `${cone ? '[1/3]×' : ''}π×#b{${f.n(q.r)}^2}×#c{${f.n(q.h)}}`), { label: `${id}の式を書く`, desc: cone ? '円錐だから、$[1/3]×$底面積$×$高さ' : '円柱だから、底面積×高さ', fig: figs[0], fresh: true, why: reason() });
    b.step(eq(L, `${cone ? '[1/3]×' : ''}${f.q(S)}×${f.n(q.h)}`), { label: '2乗を計算する', desc: `$${f.n(q.r)}×${f.n(q.r)}=${f.n(S.c)}$` });
    const rest = cone ? thirdRows(f, S, q.h) : [{ m: '', label: '計算する', desc: `$${f.n(S.c)}×${f.n(q.h)}=${f.n(V.c)}$` }];
    rest.forEach((x, i) => {
      const last = i === rest.length - 1;
      b.step(eq(L, last ? `#${pen}{${f.q(V)}}` : x.m), { label: x.label, desc: x.desc, ...(last ? { fig: figs[1] } : {}) });
    });
  };
  one('ア', A, va, 'a', [fig.scene({ hi: 'A' }), fig.scene({ hi: 'A', va: a3 })], B);
  one('イ', B, vb, 'd', [fig.scene({ hi: 'B', va: a3 }), fig.scene({ va: a3, vb: b3 })], A);
  const kr = qdiv(B.r, A.r),
    kh = qdiv(B.h, A.h),
    ks = qmul(kr, kr);
  const ck = A.s === B.s ? Q(1) : B.s === 'cone' ? THIRD : Q(3);
  b.group({
    label: '何倍かを求める',
    goal: 'イの体積を、アの体積でわる',
    desc: `$${f.q(vb)}÷${f.q(va)}=${f.n(k)}$`,
    quiz: choose('「イはアの何倍」の式は、どれ？', `$${f.q(vb)}÷${f.q(va)}$`, [
      [`$${f.q(va)}÷${f.q(vb)}$`, '「アの何倍」だから、もとになるのはア。もとになるほうでわろう'],
      [`$${f.q(vb)}-${f.q(va)}$`, 'それは、ちがいの大きさだよ。何倍かは、わり算で求める'],
    ]),
  });
  const same = qeq(kr, Q(1));
  b.step(eq('イ÷ア', per(`#d{${f.q(vb)}}`, `#a{${f.q(va)}}`)), {
    label: 'イをアでわる',
    desc: 'もとになる大きさ（ア）でわる',
    fresh: true,
    why: same
      ? why('計算しなくても、何倍か分かる？', '底面積も高さも体積に「かけて」いる。だから、それぞれ何倍かをかければ、体積が何倍かが分かる。', [{ lines: [eq('底面積', '半径が同じだから 1 倍'), eq('高さ', `${f.n(B.h)}÷${f.n(A.h)}=${f.n(kh)} 倍`), ...(A.s === B.s ? [] : [eq('形', `${B.s === 'cone' ? '円柱から円錐' : '円錐から円柱'}で ${f.n(ck)} 倍`)])], note: `合わせて $${f.n(qmul(kh, ck))}$ 倍` }], '形がちがうときは、$[1/3]$ のことをわすれないように。')
      : whyTimes(f, kr, A.r, B.r),
  });
  b.step(eq('イ÷ア', `#e{${f.n(k)}}`), { label: '計算する', desc: `$π$ どうしは約分できる。$${f.n(vb.c)}÷${f.n(va.c)}=${f.n(k)}$` });
  const parts = [`底面積は $${f.n(ks)}$ 倍`, `高さは $${f.n(kh)}$ 倍`, ...(A.s === B.s ? [] : [`${B.s === 'cone' ? '円錐にすると' : '円柱にすると'} $${f.n(ck)}$ 倍`])];
  return { answer: `$${f.n(k)}$ 倍`, check: `長さから考えてみる。${parts.join('、')}。かけると $${[ks, kh, ...(A.s === B.s ? [] : [ck])].map((v) => f.n(v)).join('×')}=${f.n(k)}$ 倍。同じになった`, doneGoal: '何倍かが求められた！' };
}

/* ---- 投影図 ---- */

export const projName = (f: 'rect' | 'tri', t: 'circ' | 'quad' | 'tri', sqr: boolean = false): string => (t === 'circ' ? (f === 'rect' ? '円柱' : '円錐') : t === 'quad' ? (f === 'rect' ? (sqr ? '正四角柱' : '直方体') : sqr ? '正四角錐' : '四角錐') : f === 'rect' ? '三角柱' : '三角錐');
export function solveProj(b: Builder, p: Of<'proj'>, f: Fm): Out {
  const { w, h, d } = p,
    round = p.t === 'circ',
    tip = p.f === 'tri',
    sqr = qeq(w, d);
  const name = projName(p.f, p.t, sqr),
    r = qdiv(w, Q(2));
  const pf = new ProjFig(p.f, p.t, { w: qnum(w), h: qnum(h), d: qnum(d) }, { w: f.u(w), h: f.u(h), ...(round ? {} : { d: f.u(d) }) });
  const front = tip ? '三角形' : '長方形',
    top = round ? '円' : p.t === 'quad' ? (sqr ? '正方形' : '長方形') : '三角形';
  b.start([], { label: '問題の図', desc: `上の#a{立面図}は正面から見た形、下の#b{平面図}は真上から見た形`, goal: '投影図が表す立体の、体積を求める', fig: pf.start() });
  /* 立体の図 */
  const cyl = round && !tip ? new CylFig(r, h, { r: f.u(r), d: f.u(w), h: f.u(h) }) : null,
    cone = round && tip ? new ConeFig(r, h, null, { r: f.u(r), d: f.u(w), h: f.u(h) }) : null;
  const set = !round && !tip ? setOf(p.t === 'quad' ? { k: 'box', a: w, b: d, h, w: 'v', dec: f.dec } : { k: 'tri', a: w, h: d, p: null, q: null, H: h, w: 'v', lie: false, dec: f.dec }, f) : null;
  const pri = set ? new PrismFig(set.name, set.shape, set.H, f.u(h), { width: set.width, ...(p.t === 'tri' ? { cam: { yaw: -18, pitch: 30 } } : {}) }) : null;
  let pyr: PyrFig | null = null,
    pplan: Plan | null = null;
  if (!round && tip) {
    if (p.t === 'tri') {
      const q = { k: 'tpyr' as const, a: w, h: d, H: h, l: null, w: 'v' as const, dec: f.dec };
      pyr = pyrFig(q, f);
      pplan = pyrPlan(q, f);
    } else if (sqr) {
      const q = { k: 'pyr' as const, a: w, h, l: null, w: 'v' as const, dec: f.dec };
      pyr = pyrFig(q, f);
      pplan = pyrPlan(q, f);
    } else {
      const y = 4.6,
        z = clamp((qnum(d) / qnum(w)) * y, 2.4, 6);
      pyr = new PyrFig('四角錐', [[0, 0], [y, 0], [y, z], [0, z]], clamp((qnum(h) / qnum(w)) * y, y * 0.6, y * 1.4), { a: f.u(w), b: f.u(d), h: f.u(h) });
      pplan = setOf({ k: 'box', a: w, b: d, h, w: 'v', dec: f.dec }, f).plan;
    }
  }
  const solid = (cyl ?? cone ?? pri ?? pyr)!.start();
  const others: Record<string, [string, string][]> = {
    円柱: [['円錐', '円錐を正面から見ると、三角形に見えるよ'], ['球', '球は、正面から見ても円に見えるよ'], ['直方体', '直方体を真上から見ると、長方形に見えるよ']],
    円錐: [['円柱', '円柱を正面から見ると、長方形に見えるよ'], ['三角錐', '三角錐を真上から見ると、三角形に見えるよ'], ['三角柱', '真上から見ると円。底面は、丸い形だよ']],
    直方体: [['四角錐', '四角錐を正面から見ると、三角形に見えるよ'], ['円柱', '円柱を真上から見ると、円に見えるよ'], ['三角柱', '真上から見た形は、何角形かな']],
    正四角柱: [['正四角錐', '正四角錐を正面から見ると、三角形に見えるよ'], ['円柱', '円柱を真上から見ると、円に見えるよ'], ['三角柱', '真上から見た形は、何角形かな']],
    三角柱: [['三角錐', '三角錐を正面から見ると、三角形に見えるよ'], ['直方体', '真上から見た形は、何角形かな'], ['円柱', '円柱を真上から見ると、円に見えるよ']],
  };
  const ng = others[name] ?? [[name === '三角錐' ? '三角柱' : '四角柱', '柱を正面から見ると、長方形に見えるよ'], ['円錐', '円錐を真上から見ると、円に見えるよ'], [name === '三角錐' ? '四角錐' : '三角錐', '真上から見た形は、何角形かな']];
  b.add(say(`立体の形：**${name}**`), {
    label: '立体の形を決める',
    goal: '立面図と平面図から、もとの立体を思いうかべる',
    desc: `正面から見ると#a{${front}}だから${tip ? '錐' : '柱'}。真上から見ると#b{${top}}だから、底面は${top}`,
    quiz: choose(`正面から見ると#a{${front}}、真上から見ると#b{${top}}。この立体は？`, name, ng),
    ...pf.form(b.figure!, solid),
    why: why('2つの図から、なぜ形が分かるの？', '柱を正面から見ると長方形、錐を正面から見ると三角形に見える。底面の形は、真上から見れば分かる。', [{ play: pf.looks(), note: `同じ${name}を、正面から見ると${front}、真上から見ると${top}` }], '立面図だけでは、底面が円なのか四角形なのか分からない。かならず**2つとも**見る。'),
  });
  b.add(eq('#c{高さ}', `#c{${f.u(h)}}`), {
    label: '高さを読みとる',
    goal: '立体の#c{高さ}を、投影図から読みとる',
    desc: '高さは、立面図のたての長さ。平面図には出てこない',
    quiz: choose('立体の#c{高さ}は、投影図のどこを見れば分かる？', '立面図の、たての長さ', [
      ['平面図の、たての長さ', '平面図は真上から見た形。高さは、上から見ても分からないよ'],
      tip ? ['立面図の、ななめの辺の長さ', 'ななめの辺は、母線や側面の長さだよ。まっすぐ上にはかろう'] : ['立面図の、横の長さ', '横の長さは、底面のほうの長さだよ'],
    ]),
    fresh: true,
  });
  const seed = seedOf(w, h, d);
  if (round) radiusGroup(b, f, r, (cyl ?? cone)!.start({ half: true }));
  if (tip) {
    const plan = round ? circlePlan(f, r, { d: true }) : pplan!;
    const V = tipVolume(b, f, plan, (cone ?? pyr)!, h, { seed, name, col: round ? '円柱' : p.t === 'quad' ? '四角柱' : '三角柱', kind: round ? 'cone' : 'pyr', l: null });
    return { answer: `$${f.u(V, 'cm3')}$`, check: tipCheck(f, plan.S, h, V, round ? '円柱' : p.t === 'quad' ? '四角柱' : '三角柱'), doneGoal: '体積が求められた！' };
  }
  const plan = round ? circlePlan(f, r, { d: true }) : set!.plan;
  const V = volSteps(b, f, plan, (cyl ?? pri)!, h, { seed, name, round, cont: true });
  return { answer: `$${f.u(V, 'cm3')}$`, check: round ? cylCheck(f, r, h, V) : `逆にたどってみる。体積 $${f.q(V)}$ を高さ $${f.n(h)}$ でわると $${f.q(plan.S)}$ で、底面積にもどる`, doneGoal: '体積が求められた！' };
}
