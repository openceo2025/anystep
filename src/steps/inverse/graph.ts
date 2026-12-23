/* 反比例のグラフ（双曲線）。
 *   graph … 表をつくって点をとり、なめらかな2つの曲線にする
 *   match … 式とグラフを組にする（出る場所と、通る点で見分ける）
 *   onp   … 点がグラフの上にあるか（x×y を計算する）
 *   dir   … x>0（x<0）の範囲で、x が増えると y は増えるか、減るか */
import { Q, qeq, qmul, qdiv, qneg, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { FuncFig } from '../../figure/funcfig.ts';
import { Plane } from '../../figure/graph.ts';
import { nameCurve, ptTag, scaleOf } from '../../figure/planefit.ts';
import { dotp, seg, txt, type El, type P2, type Pen, type Scene } from '../../figure/scene.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { ctr, eq, say } from '../../kit/line.ts';
import { makeTools, seeded } from '../../kit/rng.ts';
import type { Why } from '../../kit/theme.ts';
import { rList, rNum, rOpt, vals } from '../../kit/vals.ts';
import { chooseVal } from '../../kit/value.ts';
import { nMx, pMx, qnum } from '../../math/num.ts';
import { alt, altInv, checkSize, flat, flatInv, fOf, inv, invMx, invPen, invPlane, isDec, named, nOf, pOf, ptMx, rectOn, subLine, whyAxis, whyMul, whyOne, whySmooth, whyTwo, whyZero, yAt, rCoef, type Inv, type Mod, withSign } from './core.ts';
import { niceXs } from './mean.ts';

/** グラフの出る場所 */
export const placeWord = (l: Inv): string => (l.a.n > 0 ? '右上と左下' : '左上と右下');

/* ================ graph ================ */

interface Gr {
  k: 'graph';
  l: Inv;
}
/** 表に入れる正の x。約数を使う（整数の点は、方眼の上に正しくとれる） */
function graphXs(a: number): number[] {
  const n = Math.abs(a);
  if (n === 1) return [1, 2, 4];
  if (n === 2) return [1, 2, 4];
  if (n === 3) return [1, 2, 3];
  const ds = Array.from({ length: n }, (_, i) => i + 1).filter((d) => n % d === 0);
  if (ds.length === 2) return [1, 2, n];
  if (ds.length <= 4) return ds;
  const s = Math.floor((ds.length - 4) / 2);
  return ds.slice(s, s + 4);
}
function solveGraph(p: Gr): ReturnType<Mod<Gr>['solve']> {
  const { l } = p,
    b = steps(),
    neg = l.a.n < 0,
    pos = graphXs(l.a.n),
    m = pos.length;
  const xsN = [...pos.map((x) => -x).reverse(), 0, ...pos],
    xs = xsN.map((x) => Q(x));
  const N = (q: Rat): string => nOf(l, q);
  const top = Math.max(...pos, ...pos.map((x) => Math.abs(qnum(yAt(l, x))))),
    /* いちばん上の点が、軸の名前「y」に重ならないだけの、よゆうをとる */
    M = Math.max(top * 1.3, 5);
  const F = new FuncFig({ xs, ys: (x) => (x.n ? yAt(l, x) : null), plane: { x: [-M, M], y: [-M, M] }, align: false, h: 292, ...(m === 4 ? { size: 12.5 } : {}) }),
    g = F.g,
    f = fOf(l);
  const posI = pos.map((_, i) => m + 1 + i),
    negI = pos.map((_, i) => i),
    dots = [...negI, ...posI];
  b.start(eq('y', invPen(l)), {
    label: '問題の式',
    goal: '表をつくって、点をとり、グラフをかく',
    desc: `$x$ には、$${Math.abs(l.a.n)}$ を**わり切れる数**をえらぶと、$y$ が整数になって、点をとりやすい`,
    fig: F.scene({ y: 'none', alt: `x が ${xsN.map((x) => alt(String(x))).join('、')} の表と、まだ何もかいていない座標平面` }),
  });
  const back = Q(-pos[Math.min(1, m - 1)]),
    yb = yAt(l, back);
  b.group({
    label: '表をつくる',
    goal: '式に $x$ の値を入れて、$y$ を求める',
    desc: `$x=0$ のときの値は**ない**。負の数のときは、符号に気をつける`,
    quiz: chooseVal(`$x=${N(back)}$ のとき、$y$ の値は？`, `$y=${N(yb)}$`, [
      [`$y=${N(qneg(yb))}$`, '符号のきまりを思い出そう。わる数は負の数だよ'],
      [`$y=${N(qmul(l.a, back))}$`, 'かけるのではなく、わるよ'],
      [`$y=${N(yAt(l, pos[m - 1] === -back.n ? pos[0] : pos[m - 1]))}$`, '$x$ に入れる数を、たしかめよう'],
    ]),
  });
  const half = Math.ceil(m / 2);
  b.step(pos.slice(0, half).map((x) => ctr(`y=${subLine(l, x)}`)), { label: 'xが正の数のとき', desc: `$x=${pos[0]}$ から順に入れる`, fig: F.scene({ y: posI.slice(0, half), dots: 'none', pick: Object.fromEntries(posI.slice(0, half).map((i) => [i, 'c' as Pen])), alt: '表の右側が、半分うまった' }), fresh: true });
  if (m > half) b.step(pos.slice(half).map((x) => ctr(`y=${subLine(l, x)}`)), { label: '残りの正の数', desc: `$x$ が大きくなるほど、$y$ は $0$ に近い数になる`, fig: F.scene({ y: posI, dots: 'none', pick: Object.fromEntries(posI.slice(half).map((i) => [i, 'c' as Pen])), alt: '表の右側がうまった' }), fresh: true });
  b.step(ctr(`#d{${N(l.a)}}÷#b{0}" … 計算できない"`), { label: 'xが 0 のとき', desc: '$0$ でわることはできない。表には × と書く', fig: F.scene({ y: [m, ...posI], dots: 'none', pick: { [m]: 'e' }, alt: 'x＝0 の列は × になった' }), fresh: true, why: whyZero(l) });
  b.step([...pos].reverse().slice(0, 2).map((x) => ctr(`y=${subLine(l, -x)}`)), { label: 'xが負の数のとき', desc: `正の数のときと、$y$ の**符号だけ**がちがう${m > 2 ? '。残りの列も同じように求める' : ''}`, fig: F.scene({ y: 'all', dots: 'none', pick: Object.fromEntries(negI.map((i) => [i, 'c' as Pen])), alt: '表がぜんぶうまった' }), fresh: true });
  const p1 = Q(pos[1]),
    y1 = yAt(l, p1);
  b.add(ctr(posI.slice(0, 3).map((i) => ptMx(xs[i], yAt(l, xs[i]), false, true)).join('"　"')), {
    label: '点をとる',
    goal: '表の列を、1つずつ点にする',
    desc: `上の段が $x$ 座標、下の段が $y$ 座標。${neg ? '左上と右下' : '右上と左下'}に、点が分かれて出た`,
    fig: F.scene({ y: 'all', alt: `表の ${dots.length} つの列が、点になってグラフに落ちた` }),
    fresh: true,
    quiz: chooseVal(`表の $x=${N(p1)}$ の列は、どの点になる？`, `$${ptMx(p1, y1)}$`, [
      !qeq(p1, y1) && [`$${ptMx(y1, p1)}$`, '左が $x$ 座標、右が $y$ 座標だよ'],
      [`$${ptMx(p1, qneg(y1))}$`, '$y$ の符号を、表で見直そう'],
      [`$${ptMx(qneg(p1), y1)}$`, '$x$ の符号を、表で見直そう'],
    ]),
  });
  /* 間の点：となりの点との間を、こまかく区切る */
  const between = (s: 1 | -1, k: number): El[] => {
    const out: El[] = [];
    for (let i = 0; i + 1 < m; i++) for (let j = 1; j < k; j++) {
      const x = s * (pos[i] + ((pos[i + 1] - pos[i]) * j) / k);
      out.push(dotp(`q${s > 0 ? 'p' : 'n'}${i}-${j}`, [x, f(x)], { pen: 'a', r: 2.7 }));
    }
    return out;
  };
  const xm = Q(pos[0] * 2 + 1, 2),
    small = [...between(1, 5), ...between(-1, 5)];
  b.add(ctr(`y=${subLine(l, xm)}`), {
    label: '間の点も調べる',
    goal: '点と点の間が、どうなっているかを見る',
    desc: `$x=${N(xm)}$ のような、間の数でも $y$ が決まる。細かくとると、点は**曲がって**ならぶ`,
    fig: F.scene({ y: 'all', on: small, alt: '点と点の間に、小さい点がたくさんならんだ。まっすぐではなく、曲がっている' }),
    fresh: true,
    why: whySmooth(l),
    quiz: choose(`$x=${pos[0]}$ と $x=${pos[1]}$ の間にも、グラフの点はある？`, `ある。$x=${N(xm)}$ でも $y$ が決まる`, [
      ['ない。表にある点だけ', `$x=${N(xm)}$ を式に入れて、計算してみよう`],
      ['あるけれど、$y$ はどこも同じ', `$x=${pos[0]}$ と $x=${pos[1]}$ で、$y$ はちがっていたよ`],
    ]),
  });
  const curve = g.hyper('f', qnum(l.a));
  b.group({
    label: 'なめらかな曲線にする',
    goal: '点を通る線をひく',
    desc: '点を、**なめらかな曲線**でつなぐ。曲線は**2つ**できる',
    quiz: choose('点を、どうつなぐとよい？', 'なめらかな2つの曲線でつなぐ', [
      ['となりの点を、直線でつなぐ', '間の点は、まっすぐにならんでいたかな'],
      ['ぜんぶの点を、1本の曲線でつなぐ', '$x=0$ の所には、点があったかな'],
      ['$x$ が正の数の所だけ、曲線をかく', '$x$ が負の数の所にも、点があるよ'],
    ]),
  });
  b.step(say(`$x>0$ の点をつなぐ → **${neg ? '右下' : '右上'}**の曲線`), { label: '1つめの曲線', desc: 'ものさしは使わず、手でなめらかにつなぐ', fig: F.scene({ y: 'all', on: curve.filter((e) => e.id === 'f-p'), alt: `${neg ? '右下' : '右上'}に、なめらかな曲線が1つ` }), fresh: true });
  b.step(say(`$x<0$ の点をつなぐ → **${neg ? '左上' : '左下'}**の曲線`), { label: '2つめの曲線', desc: '$x=0$ の点が無いので、2つの曲線は**つながらない**', fig: F.scene({ y: 'all', on: curve, eq: `y=${invPen(l)}`, alt: `${altInv(l)} のグラフ。${placeWord(l)}に、曲線が2つ` }), fresh: true, why: whyTwo(l) });
  /* 軸との間に残るすきまを、赤い線で見せる */
  /* y 軸のほうは、軸の名前「y」・点・目もりの数に重ならないように、少し内がわ */
  const E = M * 0.97,
    V = M * 0.67,
    W = Math.abs(f(V)),
    ends: El[] = [seg('g1', [E, 0], [E, f(E)], { pen: 'e', w: 3.4 }), seg('g2', [-E, 0], [-E, f(-E)], { pen: 'e', w: 3.4 }), seg('g3', [0, neg ? -V : V], [W, neg ? -V : V], { pen: 'e', w: 3.4 }), seg('g4', [0, neg ? V : -V], [-W, neg ? V : -V], { pen: 'e', w: 3.4 })];
  b.add(say('$x$ 軸にも $y$ 軸にも**近づく**けれど、**ぶつからない**'), {
    label: '軸の近くを見る',
    goal: '曲線のはしを、どうかけばよいかを知る',
    desc: `#e{赤い線}が、軸とのすきま。先へ行くほどせまくなるけれど、$0$ にはならない`,
    fig: F.scene({ y: 'all', on: [...curve, ...ends], eq: `y=${invPen(l)}`, alt: '曲線のはしと軸の間に、すきまが残っている' }),
    fresh: true,
    why: whyAxis(l),
    quiz: choose('曲線を先までのばすと、軸とはどうなる？', '近づくけれど、ぶつからない', [
      ['軸にぶつかって、重なる', `$${N(l.a)}$ をどんな数でわると、$0$ になるかな`],
      ['軸をこえて、反対がわへ行く', '$x>0$ のとき、$y$ の符号は変わるかな'],
      ['だんだん、軸からはなれる', '$x$ が大きいとき、$y$ は $0$ に近いかな。遠いかな'],
    ]),
  });
  return b.done({
    answer: `**${placeWord(l)}**にある、なめらかな2つの曲線（**双曲線**）。${[pos[0], pos[m - 1]].map((x) => `$${ptMx(x, yAt(l, x))}$`).join('、')} などを通る`,
    check: `グラフの点 $${ptMx(p1, y1)}$ で $x×y$ を計算すると、$${N(p1)}×${pMx(y1)}=${N(l.a)}$。比例定数と同じ！`,
    doneGoal: 'グラフがかけた！',
  });
}
const rGraph = (v: Parameters<Mod<Gr>['read']>[0]): Gr => {
  const l = rCoef(v.f[0]);
  if (l.a.d !== 1) throw new UserError('点を方眼の交点にとれるように、比例定数は整数にしてください');
  if (Math.abs(l.a.n) > 36) throw new UserError('方眼の中にかけるように、比例定数は −36 から 36 までの整数にしてください');
  return { k: 'graph', l: inv(l.a) };
};
export const graphMod: Mod<Gr> = {
  kind: {
    k: 'graph',
    name: 'グラフをかく',
    group: 'グラフ',
    sub: '表から点をとって、曲線に',
    form: '比例定数が {0} の\n反比例のグラフ',
    f: [{ name: '比例定数', ops: '-', size: 'm' }],
    ex: [vals('graph', [6]), vals('graph', [-12]), vals('graph', [4]), vals('graph', [-8])],
    note: '$y=[6/x]$ なら $6$、$y=-[12/x]$ なら $-12$',
  },
  read: rGraph,
  text: (p) => `${flatInv(p.l)} のグラフをかく`,
  ask: (p) => ({ text: '次の反比例のグラフをかこう。', lines: [ctr(`y=${invMx(p.l)}`)] }),
  start: () => '表をつくって、点をとり、グラフをかく',
  solve: solveGraph,
};

/* ================ match ================ */

const KANA = ['ア', 'イ', 'ウ', 'エ'];
interface Match {
  k: 'match';
  ls: Inv[];
  /** 式 i のグラフの名前（ア・イ…の番号） */
  who: number[];
  /** 式ではなく、表と組にする */
  tab: boolean;
}
const R = 8;
const mg = new Plane({ x: [-R - 0.6, R + 0.6], y: [-R - 0.6, R + 0.6], sx: 1, sy: 1, nx: 2, ny: 2, h: 252 });
/** 方眼の中で読める、右がわの交点。まん中に近いもの */
export function lattice(a: number, max: number = R): [number, number] | null {
  const n = Math.abs(a);
  const c = Array.from({ length: max }, (_, i) => i + 1).filter((x) => n % x === 0 && n / x <= max);
  if (!c.length) return null;
  const x = c.reduce((p, q) => (Math.abs(q - Math.sqrt(n)) < Math.abs(p - Math.sqrt(n)) ? q : p));
  return [x, a / x];
}
function matchFig(p: Match, o: { pens?: Pen[]; at?: number } = {}): Scene {
  const curves = p.ls.map((l, i) => {
    const on = o.at === undefined || o.at === i;
    return mg.hyper(`f${i}`, qnum(l.a), { pen: o.pens?.[i] ?? 'k', o: on ? 1 : 0.28, w: on && o.at !== undefined ? 3.6 : 2.6 });
  });
  const els: El[] = curves.flat();
  /* 名前は、左がわの曲線の「線の上」に書く。そばに書くと、となりの曲線の名前に見えてしまう。
   * 右がわは、通る点の座標を出すので、あけておく。ほかの曲線・ほかの名前から、いちばん遠い所をえらぶ */
  const names: El[] = [];
  const k = scaleOf(mg),
    put: P2[] = [];
  const far = (a: P2, b: P2): number => Math.hypot((a[0] - b[0]) * k.kx, (a[1] - b[1]) * k.ky);
  p.ls.forEach((l, i) => {
    const a = qnum(l.a),
      r = Math.sqrt(Math.abs(a));
    const score = (q: P2): number => {
      const others = p.ls.filter((m, j) => j !== i && m.a.n * l.a.n > 0).flatMap((m) => Array.from({ length: 80 }, (_, t): P2 => [-0.3 - t * 0.1, qnum(m.a) / (-0.3 - t * 0.1)]));
      return Math.min(24, Math.abs(q[0]) * k.kx - 14, Math.abs(q[1]) * k.ky - 14, ...others.map((z) => far(q, z)), ...put.map((z) => far(q, z) - 8));
    };
    const spots = [1, 1.25, 0.8, 1.55, 0.65, 1.9].map((s): P2 => [-r * s, a / (-r * s)]).filter((q) => Math.abs(q[0]) < 8 && Math.abs(q[1]) < 8);
    const best = spots.reduce((q, z) => (score(z) > score(q) + 1 ? z : q));
    put.push(best);
    names.push(txt(`k${i}`, best, KANA[p.who[i]], { size: 16, bold: true, pen: o.pens?.[i] ?? 'k', box: true, o: o.at === undefined || o.at === i ? 1 : 0.6 }));
  });
  els.push(...names);
  if (o.at !== undefined) {
    const [x, y] = lattice(p.ls[o.at].a.n)!;
    els.push(...mg.guide('gd', [x, y], { x: '', y: '', px: 'b', py: 'c' }), ...named(mg, 'pt', Q(x), Q(y), { avoid: [...curves.flat(), ...names] }));
  }
  return mg.scene(els, o.at === undefined ? `双曲線が ${p.ls.length} 組。${p.who.map((_, j) => `${KANA[j]}は${placeWord(p.ls[p.who.indexOf(j)])}`).join('、')}` : `グラフ${KANA[p.who[o.at]]}は、点 (${lattice(p.ls[o.at].a.n)!.map((v) => alt(String(v))).join(', ')}) を通る`);
}
function whyFar(): Why {
  return why('比例定数が大きいと、どうなる？', '比例定数の**絶対値**（符号をとった数）が大きいほど、点と原点でつくる長方形が広い。だから、曲線は原点から**遠く**なる。', [{ play: [2, 6, 12, 24].map((a) => mg.scene([...mg.hyper('f', a), ...rectOn(mg, 'r', [Math.sqrt(a), Math.sqrt(a)])], `比例定数 ${a} の双曲線`)), note: '$2$、$6$、$12$、$24$ と大きくすると、紫の長方形も広くなって、曲線は外へ動く', ms: 900 }]);
}
const NO = ['①', '②', '③'];
/** 表にのせる x。グラフの交点を読む x をふくむ、つづいた3つ */
function tabXs(l: Inv): number[] {
  const n = Math.abs(l.a.n),
    d = Array.from({ length: n }, (_, i) => i + 1).filter((x) => n % x === 0),
    i = d.indexOf(lattice(l.a.n)![0]),
    s = Math.max(0, Math.min(i - 1, d.length - 3));
  return d.slice(s, s + 3);
}
/** 表を1行で書く */
const tabLine = (l: Inv, i: number): string => {
  const xs = tabXs(l);
  return `"${NO[i]}　"#b{x}" … "${xs.join('", "')}"　　"#c{y}" … "${xs.map((x) => nMx(yAt(l, x))).join('", "')}`;
};
function solveMatch(p: Match): ReturnType<Mod<Match>['solve']> {
  const { ls, who, tab } = p,
    b = steps(),
    ids = ls.map((_, i) => i);
  const pos = ids.filter((i) => ls[i].a.n > 0),
    neg = ids.filter((i) => ls[i].a.n < 0),
    pens = ls.map((l): Pen => (l.a.n > 0 ? 'a' : 'e'));
  const form = (i: number): string => `y=${invMx(ls[i])}`;
  /** 問題の中での呼び方：式そのもの、または ① などの番号 */
  const nm = (i: number): string => (tab ? NO[i] : `$${form(i)}$`);
  const T = tab ? '表' : '式';
  b.start(tab ? ids.map((i) => ctr(tabLine(ls[i], i))) : ctr(ids.map(form).join('"　　"')), { label: `${T}とグラフ`, goal: `${T}とグラフを、組にする`, desc: 'グラフの出る**場所**と、**通る点**で見分ける', fig: matchFig(p) });
  if (pos.length && neg.length)
    b.add([say(`#a{右上と左下} ${pos.map((i) => KANA[who[i]]).sort().join('・')} ← ${pos.map(nm).join('、')}`), say(`#e{左上と右下} ${neg.map((i) => KANA[who[i]]).sort().join('・')} ← ${neg.map(nm).join('、')}`)], {
      label: '場所で、2つに分ける',
      goal: tab ? '$x$ と $y$ の符号で、グラフを分ける' : '比例定数の符号で、グラフを分ける',
      desc: tab ? '$x$ と $y$ が同じ符号の表は右上と左下、ちがう符号の表は左上と右下' : '比例定数が正の数なら右上と左下、負の数なら左上と右下',
      fig: matchFig(p, { pens }),
      fresh: true,
      why: whyTwo(ls[neg[0]]),
      quiz: choose(`グラフが**左上と右下**に出る${T}は、どれ？`, neg.map(nm).join('、'), [
        [pos.map(nm).join('、'), tab ? '$x$ が正の数のとき、$y$ も正の数。点は右上に出るよ' : '比例定数が正の数だと、$x$ と $y$ は同じ符号になるよ'],
        [ids.filter((i) => i !== neg[0]).map(nm).join('、'), tab ? '1つずつ、$x$ と $y$ の符号をたしかめよう' : '1つずつ、比例定数の符号をたしかめよう'],
        [ids.map(nm).join('、'), tab ? '下の段の符号が、ちがう表があるよ' : '$x=1$ を入れて、$y$ の符号を見てみよう'],
      ]),
    });
  const order = [...pos, ...neg];
  order.forEach((i, j) => {
    const l = ls[i],
      [x, y] = lattice(l.a.n)!,
      others = [...(l.a.n > 0 ? pos : neg), ...(l.a.n > 0 ? neg : pos)].filter((q) => q !== i);
    b.add(say(`${nm(i)} は、$x=#b{${x}}$ のとき $y=#c{${nMx(y)}}$ → **${KANA[who[i]]}**`), {
      label: `通る点で見分ける（${j + 1}つめ）`,
      goal: tab ? '表の1つの列を点にして、グラフをさがす' : '式から通る点を求めて、グラフをさがす',
      desc: `点 $${ptMx(x, y)}$ を通るのは、グラフ **${KANA[who[i]]}**`,
      fig: matchFig(p, { pens, at: i }),
      fresh: true,
      why:
        j === 0
          ? why('通る点は、どうやって決めるの？', `$x$ と $y$ をかけて $${nMx(l.a)}$ になる整数の組をさがす。方眼の交点なので、読みやすい。`, [{ lines: ctr(`#b{${x}}×#c{${pMx(y)}}=#d{${nMx(l.a)}}`), note: `点 $${ptMx(x, y)}$ が見つかった` }, { fig: mg.scene([...mg.hyper('f', l.a.n), ...rectOn(mg, 'r', [x, y], { v: nMx(l.a) }), dotp('p', [x, y], { pen: 'e', r: 6 })], '点と原点でつくる長方形') }])
          : j === 1
            ? whyFar()
            : whyOne(l, Q(x)),
      ...(j < order.length - 1 || order.length < 3
        ? { quiz: choose(`${nm(i)} のグラフは、どれ？`, KANA[who[i]], others.map((q) => [KANA[who[q]], ls[q].a.n * l.a.n < 0 ? `${tab ? '$x$ と $y$ ' : '比例定数'}の符号と、グラフの場所をくらべよう` : `$x=${x}$ のとき、$y$ はいくつ？ その点を通るグラフをさがそう`] as [string, string])) }
        : {}),
    });
  });
  const c = order[order.length - 1],
    [cx, cy] = lattice(ls[c].a.n)!;
  return b.done({
    answer: KANA.slice(0, ls.length).map((k, j) => `${k} … ${nm(who.indexOf(j))}${tab ? `（$${form(who.indexOf(j))}$）` : ''}`).join('\n'),
    check: `${tab ? `${NO[c]} の表の積は $${nMx(ls[c].a)}$ なので、式は $${form(c)}$。` : `$${form(c)}$ に `}$x=${-cx}$ を入れると $y=${nMx(-cy)}$。グラフ ${KANA[who[c]]} は、反対がわの点 $${ptMx(-cx, -cy)}$ も通っている！`,
    doneGoal: `${T}とグラフが組になった！`,
  });
}
export const matchMod: Mod<Match> = {
  kind: {
    k: 'match',
    name: 'グラフを組にする',
    group: 'グラフ',
    sub: '出る場所と、通る点で見分ける',
    form: '$y=[a/x]$ の $a$ が {0}\n{a} とグラフを組にする',
    f: [{ name: 'a の値', keys: [','], ops: '-', size: 'l' }],
    o: [{ name: '組にするもの', items: [{ v: 'f', t: '式' }, { v: 't', t: '表' }] }],
    ex: [vals('match', ['12,4,-8'], ['f']), vals('match', ['-6,6,24'], ['t']), vals('match', ['-4,-20'], ['f'])],
    note: '比例定数を「,」でくぎって、2つか3つ入れる',
  },
  read(v) {
    const qs = rList(v.f[0], 'a の値', { minLen: 2, maxLen: 3, int: true });
    qs.forEach((q) => {
      if (!q.n) throw new UserError('a が 0 だと、反比例になりません。0 でない数にしてください');
      if (!lattice(q.n)) throw new UserError(`${flat(nMx(q))} のグラフは、この方眼（8 まで）の交点を通りません。6、12、−8 のような数にしてください`);
    });
    qs.forEach((q, i) =>
      qs.slice(i + 1).forEach((r) => {
        if (qeq(q, r)) throw new UserError('同じ数が2回あります。ちがう数をならべてください');
        const k = q.n / r.n;
        if (k > 0 && Math.max(k, 1 / k) < 1.45) throw new UserError(`${flat(nMx(q))} と ${flat(nMx(r))} のグラフは、近すぎて見分けにくいです。もう少しはなれた数にしてください`);
      }),
    );
    const who = makeTools(seeded(`match/${qs.map((q) => q.n).join()}`)).shuffle(qs.map((_, i) => i));
    return { k: 'match', ls: qs.map((q) => inv(q)), who, tab: rOpt(v, 0, ['f', 't']) === 't' };
  },
  text: (p) => `${p.ls.map((l) => flatInv(l)).join('、')} の${p.tab ? '表と' : ''}グラフ`,
  ask: (p) => ({ text: `下の図の双曲線 ${KANA.slice(0, p.ls.length).join('、')} は、${p.tab ? `次の表 ${NO.slice(0, p.ls.length).join('、')} の、どれかを表すグラフ。表` : '次の反比例のグラフ。式'}とグラフを組にしよう。`, lines: p.tab ? p.ls.map((l, i) => ctr(tabLine(l, i))) : [ctr(p.ls.map((l) => `y=${invMx(l)}`).join('"　　"'))] }),
  start: (p) => `${p.tab ? '表' : '式'}とグラフを、組にする`,
  solve: solveMatch,
};

/* ================ onp ================ */

interface Onp {
  k: 'onp';
  l: Inv;
  x: Rat;
  y: Rat;
}
function solveOnp(p: Onp): ReturnType<Mod<Onp>['solve']> {
  const { l, x, y } = p,
    b = steps(),
    N = (q: Rat): string => nOf(l, q),
    P = (q: Rat): string => pOf(l, q);
  const real = yAt(l, x),
    ok = qeq(real, y),
    xy = qmul(x, y);
  const g = invPlane([[qnum(x), qnum(y)], [qnum(x), qnum(real)]], { least: 10, leastY: 10 }),
    curve = g.hyper('f', qnum(l.a)),
    name = nameCurve(g, 'nm', curve, `y=${invPen(l)}`, { avoid: named(g, 'P', x, y, { avoid: curve, dec: l.dec }) });
  const Pt = (avoid: readonly El[] = curve): El[] => named(g, 'P', x, y, { avoid, dec: l.dec }),
    rect = rectOn(g, 'r', [qnum(x), qnum(y)], { pen: 'g' });
  const pt = ptMx(x, y, l.dec);
  b.start(eq('y', invPen(l)), {
    label: '問題の式と点',
    goal: `点 $${pt}$ が、グラフの上にあるかを調べる`,
    desc: '目で見るだけでは、わずかなずれに気づけない。**計算**でたしかめる',
    fig: g.scene(Pt([]), `点 (${alt(N(x))}, ${alt(N(y))}) だけをかいた座標平面`),
  });
  b.add(eq('#b{x}×#c{y}', `#d{${N(l.a)}}`), {
    label: '調べることを決める',
    goal: 'グラフの上の点が、どんな点かを考える',
    desc: `グラフの上の点は、どれも $x×y=#d{${N(l.a)}}$ になる`,
    fresh: true,
    why: why('グラフの上の点は、どんな点？', 'グラフは「式に合う $x$ と $y$ の組」を、ぜんぶ点にしたもの。だから、上にある点は**式に合う**。', [{ play: [0.7, 1, 1.5].map((k) => { const X = Math.sqrt(Math.abs(qnum(l.a))) * k; return g.scene([...curve, ...rectOn(g, 'r', [X, fOf(l)(X)]), dotp('q', [X, fOf(l)(X)], { pen: 'a', r: 6 })], '曲線の上の点でつくる長方形は、いつも同じ広さ'); }), note: `曲線の上なら、どこでも $x×y=${N(l.a)}$。長方形の広さが同じ`, ms: 900 }]),
    quiz: chooseVal(`$y=${invMx(l)}$ のグラフの上の点は、いつもどうなる？`, `$x×y=${N(l.a)}$`, [
      [`$y÷x=${N(l.a)}$`, 'それは比例 $y=ax$ のグラフの点だよ'],
      [`$x+y=${N(l.a)}$`, `式に $x=1$ を入れて、$y$ を求めてみよう。たすと $${N(l.a)}$ になるかな`],
    ]),
  });
  b.add(ctr(`#b{${P(x)}}×#c{${P(y)}}=${N(xy)}`), {
    label: '点の座標をかける',
    goal: '点の $x$ 座標と $y$ 座標の積を求める',
    desc: `左の数が $x$ 座標、右の数が $y$ 座標。積は $${N(xy)}$`,
    fig: g.scene([...rect, ...Pt([])], `点と原点でつくる長方形。積は ${alt(N(xy))}`),
    fresh: true,
    quiz: chooseVal(`点 $${pt}$ で、$x×y$ は？`, `$${N(xy)}$`, withSign(x.n < 0 || y.n < 0, `$${N(xy)}$`, [`$${N(qneg(xy))}$`, '符号のきまりを、たしかめよう'], [
      [`$${N(Q(x.n * y.d + y.n * x.d, x.d * y.d))}$`, 'たすのではなく、かけるよ'],
      [`$${N(l.a)}$`, '式の数ではなく、点の座標を使って計算しよう'],
      qdiv(y, x).d <= 60 && [`$${N(qdiv(y, x))}$`, 'わるのではなく、かけるよ'],
    ])),
  });
  b.add(say(ok ? `$#d{${N(xy)}}$ は比例定数と**同じ** → グラフの上に**ある**` : `$#e{${N(xy)}}$ は、比例定数 $#d{${N(l.a)}}$ と**ちがう** → グラフの上に**ない**`), {
    label: '比例定数とくらべる',
    goal: '積が、比例定数と同じかどうかを見る',
    desc: ok ? 'グラフをかくと、点はちょうど曲線の上にのっている' : `$x=${N(x)}$ のときの正しい $y$ は $${N(real)}$。点は、曲線からずれている`,
    fig: g.scene([...curve, ...Pt(curve), ...name, ...(ok ? [] : [dotp('T', [qnum(x), qnum(real)], { pen: 'a', r: 5 }), seg('dv', [qnum(x), qnum(real)], [qnum(x), qnum(y)], { pen: 'e', dash: true, w: 2 })])], ok ? '点は、曲線の上にある' : '点は、曲線の上にない'),
    fresh: true,
    why: whyMul(l, x),
    quiz: choose(`点 $${pt}$ は、グラフの上にある？`, ok ? 'ある' : 'ない', [
      [ok ? 'ない' : 'ある', `$${N(xy)}$ と、比例定数 $${N(l.a)}$ をくらべよう`],
      ['計算だけでは決められない', '式に合う点は、かならずグラフの上にあるよ'],
    ]),
  });
  return b.done({
    answer: ok ? `点 $${pt}$ は、グラフの上に**ある**` : `点 $${pt}$ は、グラフの上に**ない**`,
    check: `式に $x=${N(x)}$ を入れると、$y=${subLine(l, x)}$。点の $y$ 座標 $${N(y)}$ と${ok ? '同じ！' : 'ちがう！'}`,
    doneGoal: 'グラフの上にあるかが分かった！',
  });
}
export const onpMod: Mod<Onp> = {
  kind: {
    k: 'onp',
    name: '点を通るか',
    group: 'グラフ',
    sub: '座標をかけて、たしかめる',
    form: '比例定数が {0} の反比例の\nグラフは、点（ {1} , {2} ）を通る？',
    f: [
      { name: '比例定数', keys: ['frac'], ops: '-.', size: 'm' },
      { name: 'x 座標', keys: ['frac'], ops: '-.', size: 's' },
      { name: 'y 座標', keys: ['frac'], ops: '-.', size: 's' },
    ],
    ex: [vals('onp', [12, -3, -4]), vals('onp', [-8, 2, 4]), vals('onp', [18, 3, 5]), vals('onp', [6, 4, '[3/2]'])],
  },
  read(v) {
    const l = rCoef(v.f[0], '比例定数', 400, 6),
      x = rNum(v.f[1], 'x 座標'),
      y = rNum(v.f[2], 'y 座標');
    if (!x.n || !y.n) throw new UserError('反比例のグラフは、軸の上の点を通ることはありません。0 でない座標にしてください');
    checkSize('x 座標', x, 60, 6);
    checkSize('y 座標', y, 60, 6);
    const r = yAt(l, x);
    if (r.d > 40 || Math.abs(qnum(r)) > 400) throw new UserError('比例定数と座標の大きさが、はなれすぎています。もう少し近い数にしてください');
    return { k: 'onp', l: { a: l.a, dec: isDec(...v.f) }, x, y };
  },
  text: (p) => `${flatInv(p.l)} のグラフは、点（${flat(nOf(p.l, p.x))}, ${flat(nOf(p.l, p.y))}）を通る？`,
  ask: (p) => ({ text: `$y=${invMx(p.l)}$ のグラフは、点 $${ptMx(p.x, p.y, p.l.dec)}$ を通るかな。` }),
  start: (p) => `点 $${ptMx(p.x, p.y, p.l.dec)}$ が、グラフの上にあるかを調べる`,
  solve: solveOnp,
};

/* ================ dir ================ */

interface Dir {
  k: 'dir';
  l: Inv;
  side: 'p' | 'n';
}
function solveDir(p: Dir): ReturnType<Mod<Dir>['solve']> {
  const { l, side } = p,
    b = steps(),
    right = side === 'p',
    up = l.a.n < 0,
    f = fOf(l);
  const N = (q: Rat): string => nOf(l, q);
  const cs = niceXs(l.a),
    lo = cs[0],
    hi = cs[2];
  /* 左の点 → 右の点（どちらの側でも、左から右へ進む） */
  const x1 = right ? lo : qneg(hi),
    x2 = right ? hi : qneg(lo),
    y1 = yAt(l, x1),
    y2 = yAt(l, x2);
  const g = invPlane([[qnum(lo), f(qnum(lo))], [qnum(hi), f(qnum(hi))]], { least: 10, leastY: 10 });
  const all = g.hyper('f', qnum(l.a)),
    on = right ? 'f-p' : 'f-n',
    half = all.map((e) => ({ ...e, ...(e.id === on ? { w: 3.4 } : { o: 0.22 }) }) as El);
  const rng = right ? 'x>0' : 'x<0';
  const mark = (id: string, x: Rat, y: Rat, pen: Pen, avoid: readonly El[] = []): El[] => [...g.guide(`${id}g`, [qnum(x), qnum(y)], { x: '', y: '', px: 'b', py: 'c' }), dotp(id, [qnum(x), qnum(y)], { pen, r: 6 }), ptTag(g, `${id}-n`, [qnum(x), qnum(y)], ptMx(x, y, l.dec), { avoid: [...half, ...avoid], size: 14, bold: true, pen, box: true })];
  const m1 = mark('p', x1, y1, 'k'),
    m2 = mark('q', x2, y2, 'e', m1);
  b.start([eq('y', invPen(l)), ctr(rng)], {
    label: '問題の式と範囲',
    goal: `$${rng}$ で、$x$ が増えると $y$ がどうなるかを調べる`,
    desc: `グラフは**2つ**の曲線。どちらの曲線の話なのかを、先に決める`,
    fig: g.scene(all, `${altInv(l)} のグラフ`),
  });
  b.add(ctr(rng), {
    label: '使う曲線を決める',
    goal: 'どちらの曲線を見ればよいかを決める',
    desc: `$${rng}$ だから、$y$ 軸の**${right ? '右' : '左'}がわ**の曲線だけを見る`,
    fig: g.scene(half, `${right ? '右' : '左'}がわの曲線だけを、こくした`),
    fresh: true,
    why: why('なぜ、片方ずつ考えるの？', '$x=0$ の所で、グラフは切れている。$0$ をまたぐと、$y$ がとんでしまうので、**1つの曲線ごと**に考える。', [{ lines: [ctr(`x=-1" のとき "y=${N(yAt(l, -1))}`), ctr(`x=1" のとき "y=${N(yAt(l, 1))}`)], note: `$0$ をまたぐと、$y$ は $${N(yAt(l, -1))}$ から $${N(yAt(l, 1))}$ へとぶ。それぞれの曲線の中では、${up ? '増えて' : '減って'}いるのに、またぐと${up ? '小さく' : '大きく'}なっている` }, { fig: whyJump(l) }], '「反比例は、いつも減る」と、まとめて言わないようにしよう。'),
    quiz: choose(`$${rng}$ のとき、どちらの曲線を見る？`, `$y$ 軸の${right ? '右' : '左'}がわ`, [[`$y$ 軸の${right ? '左' : '右'}がわ`, `$${rng}$ は、$x$ が${right ? '正' : '負'}の数ということだよ`], ['両方の曲線', '$x$ の範囲が決まっているよ']]),
  });
  b.group({
    label: '2つのxで計算する',
    goal: '左の点と右の点で、$y$ の値をくらべる',
    desc: `$x=${N(x1)}$ のとき $y=${N(y1)}$、$x=${N(x2)}$ のとき $y=${N(y2)}$`,
    quiz: chooseVal(`$x=${N(x2)}$ のとき、$y$ の値は？`, `$y=${N(y2)}$`, withSign(l.a.n < 0 || x2.n < 0, `$y=${N(y2)}$`, [`$y=${N(qneg(y2))}$`, '符号のきまりを、たしかめよう'], [[`$y=${N(qmul(l.a, x2))}$`, 'かけるのではなく、わるよ'], [`$y=${N(y1)}$`, `それは $x=${N(x1)}$ のときだよ`]])),
  });
  b.step(ctr(`y=${subLine(l, x1)}`), { label: '左の点', desc: `$x=${N(x1)}$ を入れる`, fig: g.scene([...half, ...m1], `左の点 (${alt(N(x1))}, ${alt(N(y1))})`), fresh: true });
  b.step(ctr(`y=${subLine(l, x2)}`), { label: '右の点', desc: `$x=${N(x2)}$ を入れる。$${N(x1)}$ より大きい数`, fig: g.scene([...half, ...m1, ...m2], `右の点 (${alt(N(x2))}, ${alt(N(y2))})`), fresh: true });
  const walk = (t: number): Scene => {
    const a = qnum(x1),
      z = qnum(x2),
      x = a + (z - a) * t;
    return g.scene([...half, ...m1.filter((e) => !e.id.startsWith('pg')), ...m2.filter((e) => !e.id.startsWith('qg')), g.region('r', [[0, 0], [x, 0], [x, f(x)], [0, f(x)]], { pen: 'd', fill: 0.16 }), dotp('w', [x, f(x)], { pen: 'e', r: 7.5, hot: true })], `点が、曲線の上を右へ進む。y は${up ? '増えて' : '減って'}いく`);
  };
  b.add(say(`$y$ は $#c{${N(y1)}}$ から $#c{${N(y2)}}$ へ **${up ? '増えた' : '減った'}**`), {
    label: '点を右へ動かして見る',
    goal: '$x$ が増えるとき、$y$ が上がるか下がるかを見る',
    desc: `右へ進むと、点は**${up ? '上' : '下'}**へ動く。長方形の広さは、変わらない`,
    fig: walk(1),
    tween: walk,
    ms: 2400,
    fresh: true,
    why: why(up ? 'なぜ、増えるの？' : 'なぜ、減るの？', up ? '比例定数が負の数のとき、右へ進むほど $y$ は**増える**。どちらの曲線でも、右上がりになっている。' : '比例定数が正の数のとき、右へ進むほど $y$ は**減る**。どちらの曲線でも、右下がりになっている。', [{ lines: [ctr(`#b{${N(x1)}}×#c{${P2(y1, l)}}=#d{${N(l.a)}}`), ctr(`#b{${N(x2)}}×#c{${P2(y2, l)}}=#d{${N(l.a)}}`)], note: `$${N(y1)}$ と $${N(y2)}$ では、$${N(y2)}$ のほうが${up ? '大きい' : '小さい'}` }, ...(y1.n < 0 ? [{ text: `負の数の大小に注意。数直線で右にあるほうが大きいので、$${N(up ? y1 : y2)}<${N(up ? y2 : y1)}$。` }] : [])], up ? '「反比例は、いつも減る」はまちがい。**比例定数が負の数**なら、増えるよ。' : undefined),
    quiz: choose(`$${rng}$ で $x$ が増えると、$y$ は？`, up ? '増える' : '減る', [[up ? '減る' : '増える', `$${N(y1)}$ と $${N(y2)}$ では、どちらが大きいかな`], ['変わらない', '変わらないのは $x×y$。$y$ は変わっているよ'], up ? ['反比例だから、かならず減る', '反比例は、減ることではなく「積が同じ」ことだったね'] : null]),
  });
  return b.done({
    answer: `$${rng}$ で $x$ が増えると、$y$ は**${up ? '増える' : '減る'}**`,
    check: `間の数 $x=${N(mid(x1, x2))}$ でも調べると、$y=${N(yAt(l, mid(x1, x2)))}$。$${N(y1)}$ と $${N(y2)}$ の間に入っている！`,
    doneGoal: '増えるか減るかが分かった！',
  });
}
const P2 = (y: Rat, l: Inv): string => pOf(l, y);
/** 2つの x の間の数。y がきりのよいものをえらぶ */
function mid(a: Rat, b: Rat): Rat {
  const h = Q(a.n * b.d + b.n * a.d, 2 * a.d * b.d);
  return h.d === 1 ? h : Q(Math.round(qnum(h) + 0.01));
}
/** 0 をまたぐ所で、y がとぶ図 */
function whyJump(l: Inv): Scene {
  const a = qnum(l.a),
    r = Math.max(4, Math.abs(a) * 1.25),
    g = new Plane({ x: [-4, 4], y: [-r, r], h: 200 });
  return g.scene([...g.hyper('f', a, { o: 0.6 }), dotp('p', [-1, -a], { pen: 'e', r: 6 }), dotp('q', [1, a], { pen: 'e', r: 6 }), seg('j', [-1, -a], [1, a], { pen: 'e', dash: true, w: 2, ends: '>' }), txt('t', [a > 0 ? 1.4 : -1.4, a > 0 ? -r * 0.5 : -r * 0.5], '"y がとぶ"', { pen: 'e', bold: true, size: 14, box: true, anchor: a > 0 ? 'l' : 'r' })], 'x が −1 から 1 へ変わると、y の値がとぶ');
}
export const dirMod: Mod<Dir> = {
  kind: {
    k: 'dir',
    name: '増えるか減るか',
    group: 'グラフ',
    sub: 'x>0 や x<0 での変わり方',
    form: '比例定数が {0} の反比例で、\n{a} のとき $x$ が増えると $y$ は？',
    f: [{ name: '比例定数', ops: '-', size: 'm' }],
    o: [{ name: 'x の範囲', items: [{ v: 'p', t: 'x＞0' }, { v: 'n', t: 'x＜0' }] }],
    ex: [vals('dir', [12], ['p']), vals('dir', [-6], ['p']), vals('dir', [8], ['n']), vals('dir', [-12], ['n'])],
  },
  read(v) {
    const l = rCoef(v.f[0], '比例定数', 100, 1);
    if (l.a.d !== 1) throw new UserError('グラフで見やすいように、比例定数は整数にしてください');
    return { k: 'dir', l: inv(l.a), side: rOpt(v, 0, ['p', 'n']) };
  },
  text: (p) => `${flatInv(p.l)} で、x${p.side === 'p' ? '＞' : '＜'}0 のとき増える？減る？`,
  ask: (p) => ({ text: `$y=${invMx(p.l)}$ で、$x${p.side === 'p' ? '>' : '<'}0$ のとき、$x$ の値が増えると $y$ の値は増えるかな。減るかな。` }),
  start: (p) => `$x${p.side === 'p' ? '>' : '<'}0$ で、$x$ が増えると $y$ がどうなるかを調べる`,
  solve: solveDir,
};
