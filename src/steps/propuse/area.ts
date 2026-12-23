/* グラフと面積・整数の点。
 *   foot … 双曲線の上の点から軸に垂線をひいた、長方形・三角形の面積
 *   tri  … 交点と軸の上の点でできる三角形　two … 2つの比例のグラフと、たての線でできる三角形
 *   lat  … x座標もy座標も整数になる点の個数
 * 面積の図では、底辺＝b だいだい、高さ＝c 緑、図形＝e 赤のうすぬり。 */
import { Q, qabs, qdiv, qeq, qmul, qneg, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { dotp, seg, type El, type P2, type Scene } from '../../figure/scene.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { ctr, eq, say } from '../../kit/line.ts';
import type { Kind, Why } from '../../kit/theme.ts';
import { rOpt, vals } from '../../kit/vals.ts';
import { chooseVal } from '../../kit/value.ts';
import { pMx } from '../../math/num.ts';
import { F, num, T, type Mod } from './base.ts';
import { Cv, HYP, LINE, P, fits, hy, neg, pm, pr, pTxt, rK, stepY, type Pt } from './cross.ts';

const num1 = (name: string, ops = '-.'): Kind['f'][number] => ({ name, keys: ['frac'], ops, size: 's' });
const CM = `'cm'^2`;
const UNIT = '座標の1目もりを 1 cm とする。';

/* ---- foot ---- */
interface Foot {
  k: 'foot';
  rect: boolean;
  /** 面積から比例定数を求めるか */
  back: boolean;
  n: Rat;
  a: Rat;
  S: Rat;
}
const footK: Kind = {
  k: 'foot',
  name: '反比例と面積',
  group: 'グラフと面積',
  sub: '点から軸にひいた線でできる図形',
  form: 'y＝a/x（a > 0）の上の点P から、\nx 軸に垂線 PQ、y 軸に垂線 PR をひく。\n{a} {0} のとき、もう一方は？\n図形は{b}',
  f: [num1('分かっている数', '.')],
  o: [
    { name: '分かるもの', items: [{ v: 'a', t: '比例定数 a が' }, { v: 's', t: '面積（cm²）が' }] },
    { name: '図形', items: [{ v: 'rect', t: '長方形 OQPR' }, { v: 'tri', t: '三角形 OQP' }] },
  ],
  ex: [vals('foot', [12], ['a', 'tri']), vals('foot', [18], ['s', 'rect']), vals('foot', [5], ['s', 'tri'])],
};
/** 双曲線の上を P が動く図 */
export function footFig(a: number, x: number, rect: boolean, area: string, o: { tag?: string; names?: string; alt?: string } = {}): Scene {
  const m = Math.sqrt(a),
    C = new Cv([[m * 2.1, 0], [0, m * 2.1], [0, 0]], { h: 230 }).hyper('h', a, HYP),
    y = a / x;
  const ps: P2[] = rect ? [[0, 0], [x, 0], [x, y], [0, y]] : [[0, 0], [x, 0], [x, y]];
  const els: El[] = [C.g.region('rg', ps, { pen: 'e', fill: 0.16, line: false }), seg('w', [0, 0], [x, 0], { pen: 'b', w: 4.5 }), seg('h1', [x, 0], [x, y], { pen: 'c', w: 4.5 })];
  if (rect) els.push(seg('t', [0, y], [x, y], { pen: 'g', dash: true, w: 1.6 }));
  else els.push(seg('t', [0, 0], [x, y], { pen: 'g', w: 1.6 }));
  els.push(...C.g.pt('Q', [x, 0], '"Q"', { pen: 'k', r: 3.5, dy: 14, dx: 0, anchor: 'c' }), ...(rect ? C.g.pt('R', [0, y], '"R"', { pen: 'k', r: 3.5, dx: -13, dy: 0, anchor: 'c' }) : []), ...C.g.pt('P', [x, y], o.tag ?? '"P"', { pen: 'e', r: 6.5, dx: 9, dy: -12, anchor: 'l' }));
  if (area) els.push({ k: 'txt', id: 'ar', p: rect ? [x / 2, y / 2] : [x * 0.66, y / 3], v: area, pen: 'e', size: 14.5, bold: true, box: true });
  /* 右上は、いつもあいている。点P が動いても重ならないように、式はそこに書く */
  if (o.names) els.push({ k: 'txt', id: 'nm', p: [Math.max(m * 1.95, C.g.x1 * 0.8), Math.max(m * 1.75, C.g.y1 * 0.83)], v: o.names, pen: HYP, size: 15, bold: true, anchor: 'r' });
  return C.scene(els, o.alt ?? '双曲線の上の点Pと、軸でできる図形', { nums: false });
}
const footM: Mod<Foot> = {
  kind: footK,
  read(v) {
    const n = rK(v, 0, footK),
      back = rOpt(v, 0, ['a', 's'] as const) === 's',
      rect = rOpt(v, 1, ['rect', 'tri'] as const) === 'rect';
    if (n.n < 0) throw new UserError(`${back ? '面積' : '比例定数'}は、0 より大きい数にしてください${back ? '' : `。面積は、${T(F(Q(-n.n, n.d)))} を入れたときと同じです`}`);
    const a = back ? (rect ? n : qmul(n, Q(2))) : n;
    return { k: 'foot', rect, back, n, a, S: rect ? a : qdiv(a, Q(2)) };
  },
  text: (p) => (p.back ? `${p.rect ? '長方形' : '三角形'}の面積が ${T(F(p.S))} cm² のときの反比例の式` : `y＝${T(hy(p.a))} の上の点でできる${p.rect ? '長方形' : '三角形'}の面積`),
  ask: (p) => ({ text: `$y=${p.back ? '[a/x]' : hy(p.a)}$${p.back ? '（$a>0$）' : ''}のグラフの上に、$x$ 座標が正の点P をとる。P から $x$ 軸に垂線 PQ${p.rect ? '、$y$ 軸に垂線 PR' : ''} をひく。${UNIT}\n${p.back ? `${p.rect ? '長方形 OQPR' : '三角形 OQP'} の面積が $${F(p.S)}${CM}$ のとき、$a$ の値を求めよう。` : `${p.rect ? '長方形 OQPR' : '三角形 OQP'} の面積を求めよう。`}` }),
  start: (p) => (p.back ? '面積から、比例定数 $a$ を求める' : '図形の面積を求める'),
  solve(p) {
    const b = steps(),
      { rect, a, S, back } = p,
      av = num(a),
      m = Math.sqrt(av),
      nm = back ? 'y=[a/x]' : `y=${hy(a)}`,
      fig = rect ? '長方形 OQPR' : '三角形 OQP',
      f = (k: number, area: string, tag?: string): Scene => footFig(av, m * k, rect, area, { names: nm, ...(tag ? { tag } : {}), alt: `点Pから軸に垂線をひいてできる${rect ? '長方形' : '三角形'}` });
    b.start(ctr(back ? 'y=[a/x]' : `y=${hy(a)}`), { label: '反比例の式', goal: footM.start(p), desc: '点P の場所は、決まっていない。それでも面積は求められる', fig: f(1.35, back ? `${F(S)}${CM}` : '') });
    b.add(ctr('"P"(#b{x}", "#c{y})'), {
      label: '点Pを文字で表す',
      goal: '点P の座標から、図形の辺の長さを見つける',
      desc: 'P の座標を $(x, y)$ とすると、OQ の長さが $x$、PQ の長さが $y$',
      fresh: true,
      fig: f(1.35, '', '"P"(x", "y)'),
      quiz: choose('$y$ の値と同じ長さなのは？', 'PQ', [['OQ', 'OQ はよこの長さ。$x$ と同じだよ'], ['OP', 'OP はななめの線。座標とは、同じにならないよ']]),
      why: why('なぜ、座標が長さになるの？', '$x$ 座標は、原点から**よこに**進んだ長さ。$y$ 座標は、**たてに**進んだ長さ。', [{ fig: f(1.35, '', '"P"(x", "y)'), note: 'だいだいの線が $x$、緑の線が $y$' }], '座標が負の数のときは、長さにするときに符号をとる。'),
    });
    b.group({
      label: '面積を式にする',
      goal: `${fig} の面積を、$x$ と $y$ で表す`,
      desc: rect ? '長方形の面積は、よこ×たて。つまり $xy$' : '三角形の面積は、底辺×高さ÷2。つまり $[1/2]xy$',
      quiz: choose(`${fig} の面積を表す式は？`, rect ? '$xy$' : '$[1/2]xy$', [rect ? ['$[1/2]xy$', '$[1/2]$ をかけるのは、三角形のときだよ'] : ['$xy$', '長方形の半分だよ'], ['$x+y$', '面積は、長さどうしのかけ算だよ'], ['$2x+2y$', 'それは、長方形のまわりの長さだよ']]),
    });
    b.step(eq('"面積"', rect ? '#b{x}×#c{y}' : '[1/2]×#b{x}×#c{y}'), { label: '辺の長さを入れる', desc: rect ? 'よこ OQ が $x$、たて PQ が $y$' : '底辺 OQ が $x$、高さ PQ が $y$', fresh: true });
    b.add(ctr(`#b{x}×#c{y}=#d{${back ? 'a' : F(a)}}`), {
      label: '積が一定を使う',
      goal: '$x×y$ の値を、反比例の式から見つける',
      desc: '反比例のグラフでは、どの点でも $xy$ が比例定数になる',
      fresh: true,
      fig: f(0.75, ''),
      tween: (t) => f(1.35 - 0.6 * t, ''),
      ms: 2400,
      why: why('点Pを動かしても、面積は同じ？', '**同じ**。よこがのびた分だけ、たてがちぢむ。かけた答えは、いつも比例定数になる。', [{ play: [0.6, 1, 1.6].map((k) => f(k, '')), note: '形は変わるが、面積は変わらない', ms: 1500 }]),
      quiz: choose('点P を動かすと、面積はどうなる？', '変わらない', [['右へ行くほど大きくなる', 'よこはのびるけれど、たてはどうなる？'], ['右へ行くほど小さくなる', 'たてはちぢむけれど、よこはどうなる？']]),
    });
    if (!back) {
      b.add(eq('"面積"', rect ? `#d{${F(a)}}` : `[1/2]×#d{${F(a)}}=#e{${F(S)}}`), { label: '面積を求める', goal: '面積の式に、$xy$ の値を入れる', desc: `$xy$ の所に $${F(a)}$ を入れる`, fresh: true, fig: f(0.95, `${F(S)}${CM}`), quiz: chooseVal('面積は、いくつ？', `$${F(S)}${CM}$`, [[`$${F(rect ? qdiv(a, Q(2)) : a)}${CM}$`, rect ? '長方形だから、半分にしなくてよいよ' : '三角形だから、$[1/2]$ をかけるよ'], [`$${F(qmul(a, Q(2)))}${CM}$`, '2倍にする必要は、あるかな'], [`$${F(qdiv(a, Q(4)))}${CM}$`, '$[1/2]$ をかけるのは、1回だけだよ']]) });
    } else {
      b.group({ label: 'aを求める', goal: '面積の数を入れて、$a$ を求める', desc: rect ? `面積が、そのまま $a$ になる。$a=${F(a)}$` : `面積の2倍が $a$。$a=${F(S)}×2=${F(a)}$`, quiz: chooseVal('$a$ の値は？', `$${F(a)}$`, [[`$${F(rect ? qmul(S, Q(2)) : S)}$`, rect ? '長方形の面積は、$xy$ そのものだよ' : '三角形の面積は、$xy$ の半分だよ'], [`$${F(qdiv(S, Q(2)))}$`, '面積と $xy$ の、どちらが大きい？'], [`$${F(qmul(S, Q(4)))}$`, '2倍にするのは、1回だけだよ']]) });
      b.step(eq(rect ? '#d{a}' : '[1/2]×#d{a}', F(S)), { label: '式をつくる', desc: `面積の $xy$ の所を $a$ にして、面積 $${F(S)}$ と等しいとする`, fresh: true });
      if (!rect) b.step(eq('#d{a}', `${F(S)}×2=#d{${F(a)}}`), { label: '両辺に2をかける', desc: '両辺に $2$ をかける' });
    }
    const x1 = Q(1);
    return back
      ? b.done({ answer: `$a=${F(a)}$`, check: `たとえば P$${pm([x1, a])}$ とすると、面積は $${rect ? '' : '[1/2]×'}1×${F(a)}=${F(S)}$。合っている！`, doneGoal: '比例定数が分かった！' })
      : b.done({ answer: `$${F(S)}${CM}$`, check: `たとえば P$${pm([x1, a])}$ とすると、$${rect ? '' : '[1/2]×'}1×${F(a)}=${F(S)}$。P$${pm([Q(2), qdiv(a, Q(2))])}$ でも、$${rect ? '' : '[1/2]×'}2×${F(qdiv(a, Q(2)))}=${F(S)}$。どこでも同じ！`, doneGoal: '面積が分かった！' });
  },
};

/* ---- 三角形の共通 ---- */

const whyBase = (C: Cv, els: El[], base: string, axis: string): Why =>
  why('底辺は、どうえらぶの？', `**軸に重なる辺や、軸に平行な辺**をえらぶ。長さが、座標からすぐに分かるから。`, [{ fig: C.scene(els, `底辺は ${base}`), note: `${base} は、${axis}。ななめの辺の長さは、座標からすぐには分からない` }]);

/* ---- tri ---- */
interface Tri {
  k: 'tri';
  h: Rat;
  A: Pt;
  B: Pt;
  onX: boolean;
  both: boolean;
}
const triK: Kind = {
  k: 'tri',
  name: '交点と三角形',
  group: 'グラフと面積',
  sub: '交点・原点・軸の上の点の三角形',
  form: 'y＝{0}/x と、比例のグラフが\n点A、C で交わる。\nA の x 座標は {1}。\n点B は{a}の、座標が {2} の点。\n{b}の面積は？',
  f: [num1('反比例の比例定数'), num1('点A の x 座標'), num1('点B の座標')],
  o: [
    { name: '点Bのある軸', items: [{ v: 'x', t: 'x 軸の上' }, { v: 'y', t: 'y 軸の上' }] },
    { name: '三角形', items: [{ v: 'oab', t: '三角形 OAB' }, { v: 'abc', t: '三角形 ABC' }] },
  ],
  ex: [vals('tri', [12, 3, 5], ['x', 'oab']), vals('tri', [8, 2, 6], ['y', 'oab']), vals('tri', [18, 3, '-5'], ['x', 'abc'])],
};
const triM: Mod<Tri> = {
  kind: triK,
  read(v) {
    const h = rK(v, 0, triK),
      x = rK(v, 1, triK, { max: 60 }),
      q = rK(v, 2, triK, { max: 60 }),
      onX = rOpt(v, 0, ['x', 'y'] as const) === 'x',
      A: Pt = [x, qdiv(h, x)];
    fits(A);
    return { k: 'tri', h, A, B: onX ? [q, Q(0)] : [Q(0), q], onX, both: rOpt(v, 1, ['oab', 'abc'] as const) === 'abc' };
  },
  text: (p) => `y＝${T(hy(p.h))} の上の A（x＝${T(F(p.A[0]))}）と B${pTxt(p.B)} の三角形`,
  ask: (p) => ({ text: `$y=${hy(p.h)}$ のグラフと、比例のグラフが、2点 A、C で交わっている。点A の $x$ 座標は $${F(p.A[0])}$、点B の座標は $${pm(p.B)}$ である。${UNIT}\n三角形 ${p.both ? 'ABC' : 'OAB'} の面積を求めよう。` }),
  start: (p) => `三角形 ${p.both ? 'ABC' : 'OAB'} の面積を求める`,
  solve(p) {
    const b = steps(),
      { h, A, B, onX, both } = p,
      K = neg(A),
      base = qabs(onX ? B[0] : B[1]),
      ht = qabs(onX ? A[1] : A[0]),
      S1 = qdiv(qmul(base, ht), Q(2)),
      S = both ? qmul(S1, Q(2)) : S1,
      l = num(qdiv(A[1], A[0])),
      nm = { h: `y=${hy(h)}` };
    const C = new Cv([P(A), P(K), P(B), [0, 0]]).line('l', l, LINE).hyper('h', num(h), HYP);
    const tri = (pt: P2, id: string, pen: 'e' | 'b' = 'e'): El => C.g.region(id, [[0, 0], pt, P(B)], { pen, fill: 0.17 });
    const T1 = tri(P(A), 't1'),
      T2 = tri(P(K), 't2');
    const At = `"A"${pm(A)}`;
    /* 点の名前は、三角形の外がわへ */
    const pts = (a: string, hot = false): El[] => [...C.pt('B', B, '"B"', { pen: 'k', avoid: [T1] }), ...(both ? C.pt('C', K, '"C"', { pen: 'k', avoid: [T2] }) : []), ...C.pt('A', A, a, { hot, avoid: [T1] })];
    const bs = seg('bs', [0, 0], P(B), { pen: 'b', w: 5 }),
      foot: P2 = onX ? [P(A)[0], 0] : [0, P(A)[1]],
      hs = seg('hs', P(A), foot, { pen: 'c', w: 4.5 });
    const all = [T1, ...(both ? [T2] : [])];
    C.hold(() => pts(At), C.guide(A, F(A[0]), F(A[1])));
    b.start(ctr(`y=${hy(h)}`), { label: '反比例の式', goal: triM.start(p), desc: '底辺と高さを、座標から読みとる作戦で進める', fig: C.scene([...all, ...pts('"A"')], `三角形 ${both ? 'ABC' : 'OAB'}`, { names: nm, nums: false }) });
    stepY(b, C, A, `y=${hy(h)}`, `${F(h)}÷#b{${pMx(A[0])}}`, ['h'], nm, [qmul(h, A[0])]);
    if (both)
      b.add(say('三角形 ABC ＝ #e{三角形 OAB} ＋ #b{三角形 OBC}'), {
        label: '2つに分ける',
        goal: '底辺の長さが分かる三角形に分ける',
        desc: '辺 OB で切ると、どちらも底辺が OB の三角形になる',
        fresh: true,
        fig: C.scene([T1, tri(P(K), 't2', 'b'), bs, ...pts('"A"')], '三角形ABCを、OBで2つに分ける'),
        why: why('なぜ、2つに分けるの？', '三角形 ABC には、軸に重なる辺が無い。**OB で切ると、底辺と高さが座標から読める**三角形になる。', [{ play: [C.scene([T1, T2, ...pts('"A"')], '分ける前'), C.scene([T1, tri(P(K), 't2', 'b'), bs, ...pts('"A"')], '分けたあと')], note: '赤とだいだいの、2つの三角形の底辺は、どちらも OB', ms: 1300 }]),
        quiz: choose('どこで切ると、計算しやすい？', '辺 OB', [['辺 AB のまん中', 'まん中の点の座標は、すぐには分からないよ'], ['点A から $y$ 軸へ', 'それだと、形のちがう部分がふえてしまうよ']]),
      });
    b.add(eq('#b{"底辺 OB"}', `#b{${F(base)}'cm'}`), {
      label: '底辺を決める',
      goal: '長さがすぐに分かる辺を、底辺にする',
      desc: `OB は ${onX ? '$x$' : '$y$'} 軸の上の辺。長さは $${F(base)}$ cm${(onX ? B[0] : B[1]).n < 0 ? '（座標は負の数でも、長さは正の数）' : ''}`,
      fresh: true,
      fig: C.scene([...all, bs, ...pts(At)], `底辺OBは ${T(F(base))} cm`),
      why: whyBase(C, [...all, bs, ...pts(At)], 'OB', `$${onX ? 'x' : 'y'}$ 軸の上の辺`),
      quiz: choose('三角形 OAB で、底辺にするとよいのは？', '辺 OB', [['辺 OA', 'ななめの辺の長さは、座標からすぐには分からないよ'], ['辺 AB', '軸の上にある辺はどれかな']]),
    });
    b.add(eq('#c{"高さ"}', `#c{${F(ht)}'cm'}`), {
      label: '高さを決める',
      goal: '底辺に垂直な長さを見つける',
      desc: `点A から ${onX ? '$x$' : '$y$'} 軸までの長さ。A の ${onX ? '$y$' : '$x$'} 座標 $${F(onX ? A[1] : A[0])}$ ${(onX ? A[1] : A[0]).n < 0 ? 'の符号をとって' : 'から'}、$${F(ht)}$ cm`,
      fresh: true,
      fig: C.scene([...all, bs, hs, ...pts(At, true)], `高さは ${T(F(ht))} cm`),
      why: why('高さは、なぜ座標で分かるの？', `底辺が ${onX ? '$x$' : '$y$'} 軸の上にあるから、高さは**軸からのはなれ方**。A の ${onX ? '$y$' : '$x$'} 座標から分かる。`, [{ fig: C.scene([bs, hs, ...pts(At)], '緑の線が高さ'), note: '緑の線は、だいだいの底辺（をのばした線）に垂直' }], '座標が負の数でも、長さは正の数。符号をとって使おう。'),
      quiz: chooseVal('高さは、どれ？', `$${F(ht)}'cm'$`, [[`$${F(qabs(onX ? A[0] : A[1]))}'cm'$`, `底辺は${onX ? 'よこ' : 'たて'}向き。高さは、どちら向き？`], [`$${F(qneg(ht))}'cm'$`, '長さは、負の数にはならないよ'], [`$${F(base)}'cm'$`, 'それは、底辺の長さだよ']]),
    });
    b.group({ label: '面積を計算する', goal: '底辺×高さ×$[1/2]$ を計算する', desc: both ? `片方が $${F(S1)}$、もう片方も底辺と高さが同じで $${F(S1)}$。合わせて $${F(S)}$` : `$[1/2]×${F(base)}×${F(ht)}=${F(S)}$`, quiz: chooseVal('三角形 OAB の面積は？', `$${F(S1)}${CM}$`, [[`$${F(qmul(base, ht))}${CM}$`, '三角形だから、$[1/2]$ をかけるのをわすれずに'], [`$${F(Q(base.n * ht.d + ht.n * base.d, base.d * ht.d))}${CM}$`, 'たすのではなく、かけるよ'], [`$${F(qdiv(S1, Q(2)))}${CM}$`, '$[1/2]$ をかけるのは、1回だけだよ']]) });
    b.step(eq('#e{"△OAB"}', `[1/2]×#b{${F(base)}}×#c{${F(ht)}}=${F(S1)}`), { label: '△OAB の面積', desc: '底辺×高さ×$[1/2]$', fresh: true, fig: C.scene([T1, bs, hs, ...pts(At)], `三角形OABの面積は ${T(F(S1))}`) });
    if (both) {
      const f2: P2 = onX ? [P(K)[0], 0] : [0, P(K)[1]];
      b.step(eq('#b{"△OBC"}', `[1/2]×#b{${F(base)}}×#c{${F(ht)}}=${F(S1)}`), { label: '△OBC の面積', desc: 'C は A と原点について対称。だから、高さが同じ', fresh: true, fig: C.scene([tri(P(K), 't2', 'b'), bs, seg('hs', P(K), f2, { pen: 'c', w: 4.5 }), ...pts(At)], '三角形OBCの高さ'), why: why('なぜ、高さが同じなの？', 'A と C は、原点について対称な点。**軸からのはなれ方が同じ**になる。', [{ lines: [ctr(`"A"${pm(A)}`), ctr(`"C"${pm(K)}`)], note: '符号が反対なだけで、長さは同じ' }]) });
      b.step(eq('"△ABC"', `${F(S1)}+${F(S1)}=#e{${F(S)}}`), { label: 'たす', desc: '2つの三角形を合わせる', fresh: true, fig: C.scene([...all, ...pts(At)], `三角形ABCの面積は ${T(F(S))}`) });
    }
    const box = qmul(base, ht);
    return b.done({ answer: `$${F(S)}${CM}$`, check: both ? `底辺 OB が共通で、高さの合計は $${F(ht)}+${F(ht)}=${F(qmul(ht, Q(2)))}$。$[1/2]×${F(base)}×${F(qmul(ht, Q(2)))}=${F(S)}$ で、同じ答え！` : `底辺と高さが同じ長方形は $${F(base)}×${F(ht)}=${F(box)}$。三角形はその半分で $${F(S)}$。合っている！`, doneGoal: '面積が分かった！' });
  },
};

/* ---- two ---- */
interface Two {
  k: 'two';
  a: Rat;
  c: Rat;
  x: Rat;
}
const twoK: Kind = {
  k: 'two',
  name: '2つの比例と三角形',
  group: 'グラフと面積',
  sub: 'たての線で切った三角形の面積',
  form: 'y＝{0}x の上の点A と、\ny＝{1}x の上の点B。\nx 座標は、どちらも {2}。\n三角形 OAB の面積は？',
  f: [num1('1つめの比例定数'), num1('2つめの比例定数'), num1('A と B の x 座標')],
  ex: [vals('two', [2, '[1/2]', 4]), vals('two', [1, '-1', 5]), vals('two', [3, 1, '-2'])],
};
const twoM: Mod<Two> = {
  kind: twoK,
  read(v) {
    const a = rK(v, 0, twoK),
      c = rK(v, 1, twoK),
      x = rK(v, 2, twoK, { max: 60 });
    if (qeq(a, c)) throw new UserError('2つの比例定数が同じなので、A と B が重なってしまいます。ちがう数にしてください');
    fits([x, qmul(a, x)], [x, qmul(c, x)]);
    return { k: 'two', a, c, x };
  },
  text: (p) => `y＝${T(pr(p.a))}、y＝${T(pr(p.c))} と x＝${T(F(p.x))} でできる三角形`,
  ask: (p) => ({ text: `$y=${pr(p.a)}$ のグラフの上に点A、$y=${pr(p.c)}$ のグラフの上に点B がある。A と B の $x$ 座標は、どちらも $${F(p.x)}$ である。${UNIT}\n三角形 OAB の面積を求めよう。` }),
  start: () => '三角形 OAB の面積を求める',
  solve(p) {
    const b = steps(),
      A: Pt = [p.x, qmul(p.a, p.x)],
      B: Pt = [p.x, qmul(p.c, p.x)],
      up = num(A[1]) > num(B[1]),
      [U, D] = up ? [A, B] : [B, A],
      len = qsub(U[1], D[1]),
      h = qabs(p.x),
      S = qdiv(qmul(len, h), Q(2)),
      C = new Cv([P(A), P(B), [0, 0]]).line('l', num(p.a), LINE).line('m', num(p.c), 'd'),
      nm = { l: `y=${pr(p.a)}`, m: `y=${pr(p.c)}` },
      reg = C.g.region('t', [[0, 0], P(A), P(B)], { pen: 'e', fill: 0.17 });
    const pt = (a: string, c: string): El[] => {
      const x = C.pt('A', A, a, { avoid: [reg] });
      return [...x, ...C.pt('B', B, c, { avoid: [reg, ...x] })];
    };
    const [At, Bt] = [`"A"${pm(A)}`, `"B"${pm(B)}`],
      bs = seg('bs', P(A), P(B), { pen: 'b', w: 5 }),
      hs = seg('hs', [0, 0], [num(p.x), 0], { pen: 'c', w: 4.5 });
    C.hold(() => pt(At, Bt));
    b.start([ctr(`y=#a{${pr(p.a)}}`), ctr(`y=#d{${pr(p.c)}}`)], { label: '2つの式', goal: '三角形 OAB の面積を求める', desc: `A も B も、$x$ 座標が $${F(p.x)}$。だから、たてにならんでいる`, fig: C.scene([reg, ...pt('"A"', '"B"')], '三角形OAB', { names: nm, nums: false }) });
    b.group({ label: 'AとBの座標を求める', goal: 'それぞれの式に、$x$ 座標を入れる', desc: `A$${pm(A)}$、B$${pm(B)}$`, quiz: chooseVal('点A の $y$ 座標は？', `$${F(A[1])}$`, [[`$${F(B[1])}$`, 'それは、点B の $y$ 座標だよ'], A[1].n < 0 && [`$${F(qneg(A[1]))}$`, '符号を、もう一度たしかめよう'], [`$${F(qdiv(p.x, p.a))}$`, 'わるのではなく、比例定数をかけるよ'], [`$${F(Q(p.a.n * p.x.d + p.x.n * p.a.d, p.a.d * p.x.d))}$`, 'たすのではなく、かけるよ']]) });
    b.step(eq('#a{"A："y}', `${F(p.a)}×${pMx(p.x)}=${F(A[1])}`), { label: '点Aのy座標', desc: `$y=${pr(p.a)}$ に $x=${F(p.x)}$ を入れる`, fresh: true, fig: C.scene([reg, ...pt(At, '"B"')], `点A ${pTxt(A)}`), why: why('なぜ、先に座標を求めるの？', '三角形の辺の長さは、**頂点の座標の差**から分かるから。', [{ text: 'A と B の $x$ 座標は同じ。だから、辺 AB はたてにまっすぐ。長さは、$y$ 座標の差になる。' }]) });
    b.step(eq('#d{"B："y}', `${F(p.c)}×${pMx(p.x)}=${F(B[1])}`), { label: '点Bのy座標', desc: `$y=${pr(p.c)}$ に $x=${F(p.x)}$ を入れる`, fresh: true, fig: C.scene([reg, ...pt(At, Bt)], `点B ${pTxt(B)}`) });
    b.add(eq('#b{"底辺 AB"}', `${F(U[1])}-${pMx(D[1])}=#b{${F(len)}}`), {
      label: '底辺を決める',
      goal: '長さが座標から分かる辺を、底辺にする',
      desc: `AB は $y$ 軸に平行。上の点の $y$ 座標から、下の点の $y$ 座標をひいて $${F(len)}$ cm`,
      fresh: true,
      fig: C.scene([reg, bs, ...pt(At, Bt)], `底辺ABは ${T(F(len))} cm`),
      why: whyBase(C, [reg, bs, ...pt(At, Bt)], 'AB', '$y$ 軸に平行な辺'),
      quiz: chooseVal('底辺を AB とすると、長さは？', `$${F(len)}'cm'$`, [[`$${F(qabs(Q(A[1].n * B[1].d + B[1].n * A[1].d, A[1].d * B[1].d)))}'cm'$`, '長さは、上の点と下の点の座標の差だよ'], [`$${F(qabs(A[1]))}'cm'$`, `それは、点A から $x$ 軸までの長さだよ`], [`$${F(h)}'cm'$`, 'それは、$y$ 軸からのはなれ方だよ']]),
    });
    b.add(eq('#c{"高さ"}', `#c{${F(h)}}`), {
      label: '高さを決める',
      goal: '底辺に垂直な長さを見つける',
      desc: `原点O から、辺 AB（をのばした線）までの長さ。$x$ 座標${p.x.n < 0 ? 'の符号をとって' : 'の'} $${F(h)}$ cm`,
      fresh: true,
      fig: C.scene([reg, bs, hs, ...pt(At, Bt)], `高さは ${T(F(h))} cm`),
      quiz: choose('AB を底辺にしたとき、高さは？', 'O から AB までの、よこの長さ', [['OA の長さ', '高さは、底辺に垂直な長さだよ。OA は、ななめ'], ['OB の長さ', '高さは、底辺に垂直な長さだよ'], ['A の $y$ 座標', '底辺はたて向き。高さは、よこ向きになるよ']]),
      why: why('高さが、三角形の外にあってもいいの？', '高さは、**底辺をのばした直線に垂直**にはかる。三角形の外に出ても、公式はそのまま使える。', [{ fig: C.scene([reg, bs, hs], '緑の線が高さ'), note: '緑の線は、だいだいの底辺（をのばした線）に垂直' }]),
    });
    b.add(eq('"面積"', `[1/2]×#b{${F(len)}}×#c{${F(h)}}=#e{${F(S)}}`), { label: '面積を計算する', goal: '底辺×高さ×$[1/2]$ を計算する', desc: `面積は $${F(S)}$ cm²`, fresh: true, fig: C.scene([reg, bs, hs, ...pt(At, Bt)], `面積は ${T(F(S))}`), quiz: chooseVal('面積は？', `$${F(S)}${CM}$`, [[`$${F(qmul(len, h))}${CM}$`, '三角形だから、$[1/2]$ をかけるのをわすれずに'], [`$${F(qdiv(qmul(qabs(A[1]), h), Q(2)))}${CM}$`, '底辺は、AB の長さだよ']]) });
    const s1 = qdiv(qmul(qabs(A[1]), h), Q(2)),
      s2 = qdiv(qmul(qabs(B[1]), h), Q(2)),
      sum = num(A[1]) * num(B[1]) < 0;
    return b.done({ answer: `$${F(S)}${CM}$`, check: `$x$ 軸で区切った2つの直角三角形は、$${F(s1)}$ と $${F(s2)}$。${sum ? 'たす' : '大きいほうから小さいほうをひく'}と $${F(sum ? Q(s1.n * s2.d + s2.n * s1.d, s1.d * s2.d) : qabs(qsub(s1, s2)))}$ で、同じ答え！`, doneGoal: '面積が分かった！' });
  },
};

/* ---- lat ---- */
interface Lat {
  k: 'lat';
  a: number;
  pos: boolean;
}
export const divisors = (n: number): number[] => {
  const m = Math.abs(n),
    r: number[] = [];
  for (let i = 1; i <= m; i++) if (m % i === 0) r.push(i);
  return r;
};
const latK: Kind = {
  k: 'lat',
  name: '整数の点',
  group: 'グラフと面積',
  sub: 'x 座標も y 座標も整数の点の個数',
  form: 'y＝{0}/x のグラフの上に、\nx 座標も y 座標も整数の点は何個？\n{a}',
  f: [{ name: '比例定数', ops: '-', size: 's' }],
  o: [{ name: '数える所', items: [{ v: 'all', t: 'グラフ全体' }, { v: 'pos', t: 'x > 0 の部分だけ' }] }],
  ex: [vals('lat', [12], ['all']), vals('lat', ['-6'], ['all']), vals('lat', [16], ['pos'])],
};
const latM: Mod<Lat> = {
  kind: latK,
  read(v) {
    const a = num(rK(v, 0, latK, { int: true, max: 400 }));
    return { k: 'lat', a, pos: rOpt(v, 0, ['all', 'pos'] as const) === 'pos' };
  },
  text: (p) => `y＝${T(hy(Q(p.a)))} の上の、座標が整数の点の個数${p.pos ? '（x > 0）' : ''}`,
  ask: (p) => ({ text: `$y=${hy(Q(p.a))}$ のグラフ${p.pos ? 'の $x>0$ の部分' : ''}の上に、$x$ 座標も $y$ 座標も整数である点は、何個あるだろう。` }),
  start: () => '座標が整数の点を、もれなく数える',
  solve({ a, pos }) {
    const b = steps(),
      ds = divisors(a),
      n = ds.length,
      m = Math.abs(a),
      sg = a < 0 ? -1 : 1,
      C = new Cv(pos ? [[m, 0], [0, sg * m], [0, 0]] : [[m, m], [-m, -m]]).hyper('h', a, HYP, pos),
      nm = { names: { h: `y=${hy(Q(a))}` } };
    const pts = (list: readonly number[], pen: 'e' | 'b' = 'e'): El[] => list.map((x) => dotp(`p${x}`, [x, a / x], { pen, r: n > 12 ? 3.6 : 5 }));
    const nd = ds.map((x) => -x);
    /* 約数でない小さい数（1 でも約数でもない） */
    const bad = Array.from({ length: m + 3 }, (_, i) => i + 2).find((x) => m % x !== 0)!;
    b.start(ctr(`y=${hy(Q(a))}`), { label: '反比例の式', goal: '座標が整数の点を、もれなく数える', desc: 'グラフの上には、点が限りなくある。その中から、整数の点だけをさがす', fig: C.scene([], '反比例のグラフ', nm) });
    b.add(ctr(`xy=${F(a)}`), {
      label: '積の形にする',
      goal: 'かけて比例定数になる整数の組を、さがす形にする',
      desc: `$x$ と $y$ は、かけて $${F(a)}$ になる整数の組`,
      fresh: true,
      why: why('なぜ、約数をさがすの？', `$y=${F(a)}÷x$ が整数になるのは、$x$ が $${m}$ を**わりきる**とき。つまり、$x$ が $${m}$ の約数のとき。`, [{ lines: [ctr(`x=${ds[Math.min(1, n - 1)]}" のとき "y=${F(a / ds[Math.min(1, n - 1)])}`), ctr(`x=${bad}" のとき "y=${F(Q(a, bad))}`)], note: `$${bad}$ は $${m}$ の約数ではないので、$y$ が整数にならない` }]),
      quiz: choose('$y$ が整数になるのは、$x$ がどんな数のとき？', `$${m}$ の約数`, [[`$${m}$ の倍数`, `$x=${2 * m}$ だと、$y$ は $${F(Q(sg, 2))}$ になってしまうよ`], ['どんな整数でもよい', `$x=${bad}$ をためしてみよう。わりきれるかな`], [`$${m}$ より小さい整数`, `$x=${bad}$ をためしてみよう。わりきれるかな`]]),
    });
    const rows: string[] = [];
    for (let i = 0; i < n; i += 6) rows.push(ds.slice(i, i + 6).join('", "'));
    b.add(rows.map((r) => ctr(r)), {
      label: '約数をぜんぶ書く',
      goal: `$${m}$ の約数を、もれなく書き出す`,
      desc: `$1$ と $${m}$ から、組にして書くと、もれない。ぜんぶで $${n}$ 個`,
      fresh: true,
      fig: C.scene(pts(ds), `x が正の、${n}個の点`, nm),
      why: why('もれなく書くには、どうするの？', '**かけて同じ数になる組**で書いていく。小さいほうから順に、わりきれるかをためす。', [{ lines: ds.filter((d) => d * d <= m).map((d) => ctr(`${d}×${m / d}=${m}`)).slice(0, 9), note: m === 1 ? '1 は、1 だけが約数' : '左の数と右の数が、どちらも約数' }], '$1$ と、その数自身をわすれやすい。'),
      quiz: chooseVal(`$${m}$ の約数は、何個ある？`, `$${n}$ 個`, [n > 2 && [`$${n - 2}$ 個`, `$1$ と $${m}$ を、わすれていないかな`], n > 1 && [`$${n - 1}$ 個`, '1つ、もれているよ。組にして書いてみよう'], [`$${n + 1}$ 個`, 'わりきれない数が、入っていないかな'], [`$${n + 2}$ 個`, 'わりきれない数が、入っていないかな']]),
    });
    if (pos) {
      b.add(say(`$x>0$ の点は $${n}$ 個`), { label: '点の個数を答える', goal: '約数の個数を、点の個数になおす', desc: `約数1つに、点が1つ。$x>0$ なので、負の数は数えない`, fresh: true, why: why('なぜ、負の数は数えないの？', '問題は $x>0$ の部分だけ。グラフの右がわの曲線だけを見る。', [{ fig: C.scene(pts(ds), '右がわの曲線の上の点', nm), note: '1つの約数に、点が1つ' }]) });
      return b.done({ answer: `$${n}$ 個`, check: `どの点も、かけると $${F(a)}$。${ds.slice(0, 3).map((x) => `$${pm([Q(x), Q(a / x)])}$`).join('、')}${n > 3 ? ' など' : ''}、たしかに整数の組！`, doneGoal: 'もれなく数えられた！' });
    }
    b.add([ctr(`"x が正："#e{${n}"個"}`), ctr(`"x が負："#b{${n}"個"}`)], {
      label: '負の数も数える',
      goal: '左がわの曲線の点も数える',
      desc: '約数に − をつけた数でも、わりきれる。だから、負のほうにも同じ数だけある',
      fresh: true,
      fig: C.scene([...pts(ds), ...pts(nd, 'b')], `左右合わせて ${2 * n}個の点`, nm),
      why: why('負の数でも、よいの？', '「整数」には、**負の数もふくまれる**。負の数でわっても、わりきれれば整数になる。', [{ lines: [ctr(`${F(a)}÷1=${F(a)}`), ctr(`${F(a)}÷(-1)=${F(-a)}`)], note: 'グラフの、左がわの曲線の上にも点がある' }], '正の数だけ数えて、半分しか答えないまちがいが多い。'),
      quiz: choose('$x$ が負の数の点は、何個ある？', `$${n}$ 個`, [['$0$ 個', `$x=-1$ のとき、$y=${F(-a)}$。これも整数だよ`], [`$${2 * n}$ 個`, 'それは、左右を合わせた個数だよ'], n > 2 && [`$${n / 2 === Math.floor(n / 2) ? n / 2 : n - 1}$ 個`, '正のときと、同じようにならぶよ']]),
    });
    b.add(eq('"個数"', `${n}×2=${2 * n}`), { label: '合わせる', goal: '正のほうと負のほうを合わせる', desc: `ぜんぶで $${2 * n}$ 個`, fresh: true, why: why('0は、入らないの？', '$x=0$ では、わり算ができない。だから、$x=0$ の点は**無い**。', [{ text: '反比例のグラフは、$y$ 軸とも $x$ 軸とも交わらない。' }]) });
    return b.done({ answer: `$${2 * n}$ 個`, check: `グラフは原点について対称。右に $${n}$ 個、左にも $${n}$ 個で、合わせて $${2 * n}$ 個！`, doneGoal: 'もれなく数えられた！' });
  },
};
export const AREAS: Mod[] = [footM, triM, twoM, latM];
