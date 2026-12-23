/* 円そのものの問題：周の長さ・面積、逆に半径を求める、いちばん長い弦・接線までのきょり、接線や弦の角。 */
import { Q, qadd, qdiv, qint, qmul, qsub, type Rat } from '../../core/rational.ts';
import { add as vadd, lerpP, polar, type P2 } from '../../figure/geom.ts';
import { ang, angTxt, circ, dotp, poly, seg, txt, type El, type Scene } from '../../figure/scene.ts';
import { steps, why, type Builder } from '../../kit/build.ts';
import { eq, say } from '../../kit/line.ts';
import type { Kind, Why } from '../../kit/theme.ts';
import { rNum, vals } from '../../kit/vals.ts';
import { qnum } from '../../math/num.ts';
import { about, ask, askT, CM, CM2, dbl, decOf, Fm, half, LEN, no, PI, rLen, rootOf, rOpt, rPi, sq, type Def } from './base.ts';
import { cir, pic, rollLine, W } from './figs.ts';
import { whyArea, whyLen, whyPi, whyRoot, whyTan } from './whys.ts';

export const RD_OPT = { name: '半径か直径か', items: [{ v: 'r', t: '半径' }, { v: 'd', t: '直径' }] };

/* ---- 共通の手 ---- */

/** 直径 → 半径 */
export function halfRows(b: Builder, r: Rat, f: Fm, figA: Scene, figB: Scene): void {
  const d = dbl(r);
  b.group({
    label: '半径を求める',
    goal: '公式に使う、半径を求める',
    desc: `半径は、直径の半分。$${f.n(d)}÷2=${f.n(r)}$`,
    quiz: ask('半径は、何 cm？', f.n(r), [
      [f.n(d), 'それは直径。中心から円周までの長さを考えよう'],
      [f.n(dbl(d)), '半径は、直径より短いよ'],
      [`${f.n(r)}π`, '半径は、まっすぐな線の長さ。π はつかないよ'],
    ]),
  });
  b.step(eq('"半径"', `#d{${f.n(d)}}÷2`), { label: '直径を2でわる', desc: `直径は、中心を通って円のはしからはしまで。半径は、その半分`, fig: figA, why: whyHalfD(r, f) });
  b.step(eq('"半径"', `#a{${f.n(r)}}`), { label: '計算する', desc: `半径は $#a{${f.n(r)}}$ cm`, fig: figB });
}
const whyHalfD = (r: Rat, f: Fm): Why =>
  why(
    'なぜ、直径を2でわるの？',
    '半径は **中心から円周まで**、直径は **円周から中心を通って円周まで** の長さ。直径には、半径が2本ならんでいる。',
    [{ play: [cir({ dl: f.n(dbl(r)) + CM, hot: 'd' }), cir({ rl: f.n(r) + CM, hot: 'r', more: [seg('r3', [W / 2 - 78, 104], [W / 2, 104], { pen: 'a', w: 2.4 })] })], note: `直径 $${f.n(dbl(r))}$ cm を2つに分けると、半径が $${f.n(r)}$ cm ずつ` }],
    '公式の $r$ は半径。直径のまま入れると、面積は4倍になってしまう。',
  );

const whyDbl = (r: Rat, f: Fm): Why =>
  why(
    'なぜ、直径は半径の2倍なの？',
    '直径は、円周から**中心を通って**円周までの線分。中心の左に半径が1本、右にも1本あって、合わせて2本分。',
    [{ play: [cir({ rl: f.n(r) + CM, hot: 'r' }), cir({ rl: f.n(r) + CM, hot: 'r', more: [seg('r3', [W / 2 - 78, 104], [W / 2, 104], { pen: 'a', w: 2.4 })] }), cir({ dl: f.n(dbl(r)) + CM, hot: 'd' })], note: `$${f.n(r)}$ cm の半径が、一直線に2本ならんで、$${f.n(dbl(r))}$ cm` }],
    '図に書いてある長さが、**半径か直径か**を、はじめにたしかめよう。',
  );

/** 円周を求める行 */
export function lenRows(b: Builder, r: Rat, f: Fm, o: { ids?: { r: string } } = {}): Rat {
  const l = dbl(r);
  const at = f.n(r);
  b.group({
    label: '円周の公式に入れる',
    goal: '円周の公式に、半径を入れる',
    desc: `円周は $2πr$。$r$ に $#a{${at}}$ を入れる`,
    quiz: ask('円周を求める式は、どれ？', `2π×${at}`, [
      [`π×${f.sq(r)}`, '半径を2回かけるのは、面積の公式だよ'],
      [`π×${at}`, '「直径×π」だよ。直径は、半径の2つ分'],
      [`2π×${f.n(l)}`, '$r$ に入れるのは半径。直径を入れると、2倍になってしまうよ'],
    ]),
  });
  b.step(eq('"円周"', '2π#a{r}'), { label: '公式を書く', desc: '円周 = 直径 × π = 2 × 半径 × π。文字で書くと $2πr$', fig: cir({ rl: at + CM, hot: 'b', ids: o.ids }), why: whyLen(r, f) });
  b.step(eq('"円周"', `2π×#a{${at}}`), { label: '半径を入れる', desc: `$r$ に、半径の $#a{${at}}$ を入れる`, fig: cir({ rl: at + CM, hot: 'r', ids: o.ids }) });
  b.add(eq('"円周"', `#b{${f.pi(l)}}`), {
    label: '計算する',
    goal: '数を計算して、π をうしろに書く',
    desc: `$2×${at}=${f.n(l)}$ だから、$${f.pi(l)}$。円を1回転させた長さになる`,
    fig: rollLine(1, f.pi(l) + CM),
    tween: (t) => rollLine(t, f.pi(l) + CM),
    ms: 2200,
    why: whyPi(l, f),
    quiz: ask('計算すると、どれ？', f.pi(l), [
      [f.n(l), 'π をつけ忘れているよ'],
      [`${f.n(qadd(Q(2), r))}π`, `$2π×${at}$ は、かけ算。$2$ と $${at}$ をかけよう`],
      [f.pi(sq(r)), '2乗ではなくて、2倍だよ'],
      /* 半径 2 のときは、上の2つが正解と同じ数になる */
      qnum(r) === 2 && [f.pi(r), '公式の $2$ と、半径の $2$。両方かけるよ'],
    ]),
  });
  return l;
}
/** 円の面積を求める行 */
export function areaRows(b: Builder, r: Rat, f: Fm, o: { ids?: { r: string } } = {}): Rat {
  const s = sq(r),
    at = f.n(r),
    R = 78,
    c: P2 = [W / 2, 104];
  const base = { rl: at + CM, ids: o.ids };
  /* 正方形の図では、半径が分数だと、正方形の中の数とぶつかるので、半径の文字を出さない */
  const sqBase = at.includes('[') ? {} : base;
  b.group({
    label: '面積の公式に入れる',
    goal: '面積の公式に、半径を入れる',
    desc: `円の面積は $πr^2$。$r$ に $#a{${at}}$ を入れる`,
    quiz: ask('面積を求める式は、どれ？', `π×${f.sq(r)}`, [
      [`2π×${at}`, 'それは円周の長さ。面積は、長さを2回かけるよ'],
      [`π×${f.sq(dbl(r))}`, '$r$ に入れるのは半径。直径ではないよ'],
      [`π×${at}`, '半径は、2回かけるよ'],
    ]),
  });
  b.step(eq('"面積"', 'π#a{r}^2'), { label: '公式を書く', desc: '円の面積 = 半径 × 半径 × π。文字で書くと $πr^2$', fig: cir({ ...base, hot: 's' }), why: whyArea(r, f) });
  b.step(eq('"面積"', `π×#a{${f.sq(r)}}`), { label: '半径を入れる', desc: `$r$ に、半径の $#a{${at}}$ を入れる`, fig: cir({ ...base, hot: 'r' }) });
  b.group({
    label: '計算する',
    goal: '2乗を計算して、π をうしろに書く',
    desc: `$${f.sq(r)}=${f.n(s)}$ だから、$${f.pi(s)}$`,
    quiz: ask('計算すると、どれ？', f.pi(s), [
      [f.pi(dbl(r)), `$${f.sq(r)}$ は $${at}×${at}$。$${at}×2$ ではないよ`],
      [f.n(s), 'π をつけ忘れているよ'],
      [f.pi(half(s)), '半径を2回かけた数を、もう一度計算してみよう'],
    ]),
  });
  b.step(eq('"面積"', `π×#a{${f.n(s)}}`), {
    label: '2乗を計算する',
    desc: `$#a{${f.sq(r)}}=${at}×${at}=#a{${f.n(s)}}$。半径を1辺とする正方形の面積`,
    fig: cir({ ...sqBase, more: [poly('sqr', [c, [c[0] + R, c[1]], [c[0] + R, c[1] + R], [c[0], c[1] + R]], { pen: 'a', fill: 0.22, hot: true }), txt('sqt', [c[0] + R / 2, c[1] + R / 2 + 8], f.n(s), { pen: 'a', bold: true, size: 17 })] }),
  });
  b.step(eq('"面積"', `#c{${f.pi(s)}}`), { label: 'π をうしろに書く', desc: `円の面積は、青い正方形の π 倍。$#c{${f.pi(s)}}$ になる`, fig: cir({ ...base, hot: 's', sl: f.pi(s) + CM2 }), why: whyPi(s, f) });
  return s;
}

/* ---- circ：円の周の長さ・面積 ---- */

interface Circ {
  r: Rat;
  by: 'r' | 'd';
  w: 'len' | 'area';
  f: Fm;
}
const given = (d: Circ): Rat => (d.by === 'r' ? d.r : dbl(d.r));
const circFig = (d: Circ): Scene => (d.by === 'r' ? cir({ rl: d.f.n(d.r) + CM, ids: { r: 'i0' }, hot: d.w === 'len' ? 'b' : 's' }) : cir({ dl: d.f.n(dbl(d.r)) + CM, ids: { d: 'i0' }, hot: d.w === 'len' ? 'b' : 's' }));
export const circK: Def<Circ> = {
  kind: {
    k: 'circ',
    name: '円の周・面積',
    group: '円',
    sub: '半径や直径から求める',
    form: '{a} {0} cm の円の{b}',
    f: [LEN('長さ')],
    o: [RD_OPT, { name: '求めるもの', items: [{ v: 'len', t: '周の長さ' }, { v: 'area', t: '面積' }] }],
    ex: [vals('circ', [5], ['r', 'len']), vals('circ', [4], ['r', 'area']), vals('circ', [12], ['d', 'area']), vals('circ', ['2.5'], ['r', 'len'])],
    note: '円周率は π のまま答える',
  },
  read: (v) => {
    const by = rOpt(v, 0, ['r', 'd']),
      x = rLen(v, 0, by === 'r' ? '半径' : '直径');
    return { by, w: rOpt(v, 1, ['len', 'area']), r: by === 'r' ? x : half(x), f: new Fm(decOf(v)) };
  },
  text: (d) => `${d.by === 'r' ? '半径' : '直径'}${d.f.t(given(d))}cmの円の${d.w === 'len' ? '周の長さ' : '面積'}`,
  ask: (d) => ({ text: `${d.by === 'r' ? '半径' : '直径'} $${d.f.n(given(d))}$ cm の円の、**${d.w === 'len' ? '周の長さ' : '面積'}**を求めよう。円周率は π とする。` }),
  start: (d) => `円の${d.w === 'len' ? '周の長さ' : '面積'}を求める`,
  fig: circFig,
  solve(d) {
    const { r, f } = d,
      b = steps();
    b.start([], {
      label: '問題の図',
      desc: d.w === 'len' ? `求めるのは、#b{円のまわりの長さ}。わかっているのは、${d.by === 'r' ? '#a{半径}' : '#d{直径}'}` : `求めるのは、#c{円の中の広さ}。わかっているのは、${d.by === 'r' ? '#a{半径}' : '#d{直径}'}`,
      goal: circK.start(d),
      fig: circFig(d),
    });
    if (d.by === 'd') halfRows(b, r, f, cir({ dl: f.n(dbl(r)) + CM, hot: 'd' }), cir({ rl: f.n(r) + CM, hot: 'r' }));
    if (d.w === 'len') {
      const l = lenRows(b, r, f),
        D = dbl(r);
      return b.done({
        answer: `$${f.pi(l)}${CM}$`,
        check: `直径は $${f.n(D)}$ cm。その3つ分は $${f.n(qmul(D, Q(3)))}$ cm。$${f.pi(l)}$ cm はおよそ ${about(qnum(l) * Math.PI)} cm で、それより少し長い。円周として、ちょうどよい大きさ！`,
        doneGoal: '周の長さが求められた！',
      });
    }
    const s = areaRows(b, r, f);
    return b.done({
      answer: `$${f.pi(s)}${CM2}$`,
      check: `1辺 $${f.n(r)}$ cm の正方形は $${f.n(s)}${CM2}$。円の面積はおよそ $${about(qnum(s) * Math.PI)}${CM2}$ で、正方形の3つ分と少し。4つ分（円を囲む正方形）より小さいから、合っている！`,
      doneGoal: '面積が求められた！',
    });
  },
};

/* ---- cback：周の長さ・面積から、半径を求める ---- */

type Want = 'r' | 'd' | 'len' | 'area';
interface Back {
  g: 'len' | 'area';
  c: Rat;
  r: Rat;
  w: Want;
  f: Fm;
}
const WNAME: Record<Want, string> = { r: '半径', d: '直径', len: '周の長さ', area: '面積' };
const backFig = (d: Back): Scene =>
  d.g === 'len' ? cir({ rl: '#a{x}'.replace('#a{x}', 'x'), bl: `${d.f.pi(d.c)}${CM}`, ids: { b: 'i0' }, hot: 'b' }) : cir({ rl: 'x', sl: `${d.f.pi(d.c)}${CM2}`, ids: { s: 'i0' }, hot: 's' });
/** πx² = 36π から半径を求める行。まえに式を1行出しておく */
export function rootRows(b: Builder, s: Rat, r: Rat, f: Fm, figX: Scene, figR: Scene): void {
  b.add(eq('x^2', f.n(s)), {
    label: '両辺を π でわる',
    goal: 'x² だけにする',
    desc: `両辺に π があるので、π でわると $x^2=${f.n(s)}$`,
    badge: '÷π',
    fig: figX,
    why: whyDivPi(f.pi(s), f.n(s)),
  });
  b.add(eq('x', `#a{${f.n(r)}}`), {
    label: '半径を見つける',
    goal: '2回かけてその数になる、正の数をさがす',
    desc: `$${f.n(r)}×${f.n(r)}=${f.n(s)}$ だから、半径は $#a{${f.n(r)}}$ cm`,
    fig: figR,
    why: whyRoot(s, r, f),
    quiz: ask(`2回かけて ${f.t(s)} になる、正の数は？`, f.n(r), [
      [f.n(half(s)), `$${f.n(half(s))}×${f.n(half(s))}$ を計算してみよう。2でわるのとは、ちがうよ`],
      [f.n(qadd(r, Q(1))), '2回かけて、たしかめてみよう'],
      [f.n(s), '1回だけの数だね。同じ数を2回かけるよ'],
    ]),
  });
}
const whyDivPi = (a: string, c: string): Why =>
  why('なぜ、π でわっていいの？', '等式の両辺を、同じ数でわっても、等式は成り立つ。π も、3.14… という1つの数。', [
    { lines: [eq('πx^2', a), eq('πx^2÷π', `${a}÷π`), eq('x^2', c)], note: 'π を文字のように見て、両辺からいっしょに消す' },
    { text: '答えに π が残らないのは、半径がまっすぐな線の長さだから。' },
  ]);
export const cbackK: Def<Back> = {
  kind: {
    k: 'cback',
    name: '円の半径を求める',
    group: '円',
    sub: '周の長さや面積から逆に',
    form: '{a}が {0} の円の{b}',
    f: [PI('周の長さや面積')],
    o: [
      { name: 'わかっているもの', items: [{ v: 'len', t: '周の長さ（cm）' }, { v: 'area', t: '面積（cm²）' }] },
      { name: '求めるもの', items: [{ v: 'r', t: '半径' }, { v: 'd', t: '直径' }, { v: 'area', t: '面積' }, { v: 'len', t: '周の長さ' }] },
    ],
    ex: [vals('cback', ['12π'], ['len', 'r']), vals('cback', ['49π'], ['area', 'r']), vals('cback', ['10π'], ['len', 'area']), vals('cback', ['36π'], ['area', 'len'])],
    note: 'π のキーで $12π$ のように打つ',
  },
  read: (v) => {
    const g = rOpt(v, 0, ['len', 'area']),
      w = rOpt(v, 1, ['r', 'd', 'area', 'len']),
      c = rPi(v, 0, WNAME[g]);
    if (g === w) throw no(`${WNAME[g]}は、もうわかっています。求めるものを、ほかにしてください`);
    const r = g === 'len' ? half(c) : rootOf(c);
    if (!r) throw no('この面積だと、半径がきりのよい数になりません。25π や 36π のような数にしてください（中3 の平方根で習います）');
    return { g, w, c, r, f: new Fm(decOf(v)) };
  },
  text: (d) => `${WNAME[d.g]}が${d.f.tpi(d.c)}${d.g === 'len' ? 'cm' : 'cm²'}の円の${WNAME[d.w]}`,
  ask: (d) => ({ text: `${WNAME[d.g]}が $${d.f.pi(d.c)}${d.g === 'len' ? CM : CM2}$ の円の、**${WNAME[d.w]}**を求めよう。` }),
  start: (d) => (d.w === 'r' ? '円の半径を求める' : `まず半径、それから${WNAME[d.w]}を求める`),
  fig: backFig,
  solve(d) {
    const { r, f, c } = d,
      b = steps();
    const F = backFig(d);
    b.start([], { label: '問題の図', desc: `わかっているのは${d.g === 'len' ? '#b{周の長さ}' : '#c{面積}'}。半径がわかれば、ほかの長さも面積も求められる`, goal: cbackK.start(d), fig: F });
    const figR = d.g === 'len' ? cir({ rl: f.n(r) + CM, bl: `${f.pi(c)}${CM}`, hot: 'r' }) : cir({ rl: f.n(r) + CM, sl: `${f.pi(c)}${CM2}`, hot: 'r' });
    if (d.g === 'len') {
      b.add(eq('2π#a{x}', `#b{${f.pi(c)}}`), {
        label: '半径をxとして式に',
        goal: '半径を x として、方程式をつくる',
        desc: `円周の公式 $2πr$ の $r$ を $x$ にすると、$2πx$。これが $${f.pi(c)}$ に等しい`,
        fig: F,
        why: whyLen(r, f),
        quiz: ask2('式は、どれ？', `2πx=${f.pi(c)}`, [
          [`πx^2=${f.pi(c)}`, '$πx^2$ は面積。わかっているのは、周の長さだよ'],
          [`πx=${f.pi(c)}`, '円周は「直径×π」。半径の2つ分だよ'],
          [`2πx=${f.n(c)}`, `円周は $${f.pi(c)}$。π を忘れないように`],
        ]),
      });
      b.group({
        label: '両辺を2πでわる',
        goal: 'x だけにする',
        desc: `両辺を $2π$ でわると、$x=${f.n(r)}$`,
        quiz: ask('半径は、どれ？', f.n(r), [
          [f.n(c), '$2x$ がその数。もう1回、2でわろう'],
          [f.n(dbl(c)), '2をかけるのではなく、2でわるよ'],
          [`${f.n(r)}π`, 'π は、わり算で消えるよ'],
        ]),
      });
      b.step(eq('x', `[${f.pi(c)}/2π]`), { label: '両辺を2πでわる', badge: '÷2π', desc: '$x$ についている $2π$ を、わり算でなくす', why: why('なぜ、2π でまとめてわるの？', '$2πx$ は $2π×x$。$x$ にかかっている $2π$ でわれば、$x$ だけが残る。', [{ lines: [eq('[2πx/2π]', 'x'), eq(`[${f.pi(c)}/2π]`, f.n(r))], note: 'π どうしは、約分で消える' }]) });
      b.step(eq('x', `#a{${f.n(r)}}`), { label: '計算する', desc: `π が約分で消えて、$${f.n(c)}÷2=${f.n(r)}$`, fig: figR });
    } else {
      b.add(eq('π#a{x}^2', `#c{${f.pi(c)}}`), {
        label: '半径をxとして式に',
        goal: '半径を x として、方程式をつくる',
        desc: `面積の公式 $πr^2$ の $r$ を $x$ にすると、$πx^2$。これが $${f.pi(c)}$ に等しい`,
        fig: F,
        why: whyArea(r, f),
        quiz: ask2('式は、どれ？', `πx^2=${f.pi(c)}`, [
          [`2πx=${f.pi(c)}`, '$2πx$ は周の長さ。わかっているのは、面積だよ'],
          [`πx=${f.pi(c)}`, '面積は、半径を2回かけるよ'],
          [`πx^2=${f.n(c)}`, `面積は $${f.pi(c)}$。π を忘れないように`],
        ]),
      });
      rootRows(b, c, r, f, F, figR);
    }
    let ans = `$${f.n(r)}${CM}$`;
    if (d.w === 'd') {
      b.add(eq('"直径"', `${f.n(r)}×2=#d{${f.n(dbl(r))}}`), { label: '直径を求める', goal: '半径から、直径を求める', desc: `直径は、半径の2つ分。$${f.n(r)}×2=${f.n(dbl(r))}$`, fresh: true, fig: cir({ dl: f.n(dbl(r)) + CM, hot: 'd' }), quiz: ask('直径は、どれ？', f.n(dbl(r)), [[f.n(r), 'それは半径だよ'], [f.n(half(r)), '直径は、半径より長いよ']]) });
      ans = `$${f.n(dbl(r))}${CM}$`;
    } else if (d.w === 'area') ans = `$${f.pi(areaRows(b, r, f))}${CM2}$`;
    else if (d.w === 'len') ans = `$${f.pi(lenRows(b, r, f))}${CM}$`;
    return b.done({
      answer: ans,
      check: d.g === 'len' ? `半径 $${f.n(r)}$ cm の円周は $2π×${f.n(r)}=${f.pi(c)}$。問題の周の長さと同じになる！` : `半径 $${f.n(r)}$ cm の円の面積は $π×${f.sq(r)}=${f.pi(c)}$。問題の面積と同じになる！`,
      doneGoal: `${WNAME[d.w]}が求められた！`,
    });
  },
};
/** 等式をえらぶ問い（値はくらべられないので、見た目だけで見分ける） */
export const ask2 = (q: string, ok: string, ng: [string, string][]): ReturnType<typeof askT> => askT(q, `$${ok}$`, ng.map(([a, w]) => [`$${a}$`, w] as [string, string]));

/* ---- chord：いちばん長い弦・中心から接線までのきょり ---- */

interface Chord {
  r: Rat;
  w: 'max' | 'tan';
  f: Fm;
}
const C0: P2 = [W / 2, 102];
const R0 = 76;
/** 中心から y だけはなれた弦 */
const chFig = (y: number, d: Chord, o: { lab?: string; r?: boolean; id?: string } = {}): Scene => {
  const x = Math.sqrt(R0 * R0 - y * y),
    q: P2 = [C0[0], C0[1] + y];
  return pic(
    204,
    [
      circ('C', C0, R0, {}),
      seg('ch', [q[0] - x, q[1]], [q[0] + x, q[1]], { pen: 'c', w: 3.6, hot: true }),
      dotp('A', [q[0] - x, q[1]], { pen: 'c' }),
      dotp('B', [q[0] + x, q[1]], { pen: 'c' }),
      txt('An', [q[0] - x, q[1]], 'A', { dx: -14 }),
      txt('Bn', [q[0] + x, q[1]], 'B', { dx: 14 }),
      dotp('O', C0, { r: 3.4 }),
      txt('On', C0, 'O', { dy: 14, dx: -10 }),
      o.r && seg('r', C0, polar(C0, R0, -50), { pen: 'a', w: 2.4 }),
      o.r && txt(o.id ?? 'i0', polar(C0, R0 / 2, -50), d.f.n(d.r) + CM, { pen: 'a', dx: 24, dy: 4, size: 15 }),
      !!o.lab && txt('lab', q, o.lab, { pen: 'c', bold: true, dy: o.lab.includes('[') ? -21 : -14, size: 16, dx: 10 }),
    ],
    `円と弦AB。${y ? '弦は中心を通らない' : '弦は中心を通る'}`,
  );
};
const tFig = (d: Chord, o: { right?: boolean; lab?: string; hot?: boolean } = {}): Scene => {
  const c: P2 = [W / 2, 88],
    R = 66,
    A: P2 = [c[0], c[1] + R];
  return pic(
    190,
    [
      circ('C', c, R, {}),
      seg('t', [44, A[1]], [W - 44, A[1]], { pen: 'b', w: 3 }),
      txt('tn', [W - 44, A[1]], 'ℓ', { pen: 'b', dx: 13 }),
      o.right && seg('oa', c, A, { pen: 'e', w: 3.4, hot: o.hot }),
      o.right && { k: 'ang' as const, id: 'q', c: A, a0: 180, a1: 270, right: true, pen: 'e' as const },
      o.right && dotp('A', A, { pen: 'e' }),
      o.right && txt('An', A, 'A', { dy: -13 }),
      seg('r', c, polar(c, R, -35), { pen: 'a', w: 2.4 }),
      txt('i0', polar(c, R / 2, -35), d.f.n(d.r) + CM, { pen: 'a', dx: -8, dy: 17, size: 15 }),
      dotp('O', c, { r: 3.4 }),
      txt('On', c, 'O', { dx: -13, dy: 4 }),
      !!o.lab && txt('lab', lerpP(c, A, 0.5), o.lab, { pen: 'e', bold: true, anchor: 'l', dx: 8, size: 16 }),
    ],
    `円と接線ℓ。${o.right ? '中心Oと接点Aを結ぶ半径は、接線に垂直' : ''}`,
  );
};
export const chordK: Def<Chord> = {
  kind: {
    k: 'chord',
    name: '弦・接線の長さ',
    group: '円',
    sub: 'いちばん長い弦、接線まで',
    form: '半径 {0} cm の円の\n{a}',
    f: [LEN('半径')],
    o: [{ name: '求めるもの', items: [{ v: 'max', t: 'いちばん長い弦の長さ' }, { v: 'tan', t: '中心から接線までのきょり' }] }],
    ex: [vals('chord', [7], ['max']), vals('chord', [4], ['tan']), vals('chord', ['3.5'], ['max'])],
  },
  read: (v) => ({ r: rLen(v, 0, '半径'), w: rOpt(v, 0, ['max', 'tan']), f: new Fm(decOf(v)) }),
  text: (d) => (d.w === 'max' ? `半径${d.f.t(d.r)}cmの円の、いちばん長い弦` : `半径${d.f.t(d.r)}cmの円の、中心から接線まで`),
  ask: (d) => ({ text: d.w === 'max' ? `半径 $${d.f.n(d.r)}$ cm の円に弦をひく。**いちばん長い弦**の長さは？` : `半径 $${d.f.n(d.r)}$ cm の円 O に、直線 $ℓ$ が接している。中心 O と直線 $ℓ$ の**きょり**は？` }),
  start: (d) => (d.w === 'max' ? 'いちばん長い弦をさがす' : '中心と接線のきょりを求める'),
  fig: (d) => (d.w === 'max' ? chFig(56, d, { r: true }) : tFig(d)),
  solve(d) {
    const { r, f } = d,
      b = steps(),
      D = dbl(r);
    b.start([], { label: '問題の図', desc: d.w === 'max' ? '円の上の2点を結ぶ線分を **弦** という。図の #c{緑の線} は、弦 AB' : '円に1点だけでふれる直線を **接線**、ふれる点を **接点** という', goal: chordK.start(d), fig: chordK.fig(d) });
    if (d.w === 'max') {
      const y = 56;
      b.add(say('弦は、**中心に近いほど長い**'), {
        label: '弦を動かしてみる',
        goal: '弦を動かして、長さの変わり方を見る',
        desc: '弦を中心のほうへ動かすと、だんだん長くなる',
        fig: chFig(24, d, { r: true }),
        tween: (t) => chFig(y + (24 - y) * t, d, { r: true }),
        ms: 1300,
        quiz: askT('弦が長くなるのは、どちらへ動かしたとき？', '中心のほう', [['円の外のほう', '円のはしに近づくと、弦は短くなっていくよ'], ['どちらへ動かしても同じ', '円のはしの近くの弦と、くらべてみよう']]),
      });
      b.add(eq('"いちばん長い弦"', '"直径"'), {
        label: '中心を通る弦を見る',
        goal: 'いちばん長い弦が何かを見つける',
        desc: '中心を通るとき、いちばん長い。中心を通る弦は、**直径**',
        fig: chFig(0, d, { r: true }),
        tween: (t) => chFig(24 * (1 - t), d, { r: true }),
        ms: 1100,
        why: why('なぜ、直径がいちばん長いの？', '弦の両はしから中心までは、どちらも半径。A から B へ行くとき、中心によって行くと、半径2本分のきょりになる。', [{ play: [chWhy(50), chWhy(24), chWhy(0)], note: 'まっすぐ行く弦 AB は、中心によるまわり道（半径2本分）より短い。同じになるのは、中心を通るときだけ', ms: 1000 }], '弦は、曲がった弧ではなく、まっすぐな線分。'),
        quiz: askT('いちばん長い弦は、何という？', '直径', [['半径', '半径は、中心から円周まで。弦は、円周から円周までだよ'], ['円周', '円周は曲がった線。弦は、まっすぐな線分だよ'], ['接線', '接線は、円に1点でふれる直線だよ']]),
      });
      b.add(eq('"直径"', `#a{${f.n(r)}}×2=#c{${f.n(D)}}`), {
        label: '半径を2倍する',
        goal: '半径から、直径を求める',
        desc: `直径は、半径の2つ分。$${f.n(r)}×2=${f.n(D)}$`,
        fig: chFig(0, d, { lab: f.n(D) + CM }),
        why: whyDbl(r, f),
        quiz: ask('長さは、何 cm？', f.n(D), [[f.n(r), 'それは半径。直径は、その2つ分だよ'], [f.pi(D), 'それは円周の長さ。直径は、まっすぐな線だよ'], [f.n(half(r)), '半径より長くなるはずだよ']]),
      });
      return b.done({ answer: `$${f.n(D)}${CM}$`, check: `中心を通らない弦は、中心によるまわり道（半径2本分で $${f.n(D)}$ cm）より短い。ちょうど $${f.n(D)}$ cm になるのは、中心を通るときだけ。`, doneGoal: 'いちばん長い弦がわかった！' });
    }
    b.add(say('接線は、接点を通る半径に**垂直**'), {
      label: '接点と中心を結ぶ',
      goal: '接点へ向かう半径をかく',
      desc: '接点を A とする。半径 OA と接線は、垂直に交わる',
      fig: tFig(d, { right: true, hot: true }),
      why: whyTan(),
      quiz: askT('接点を通る半径と、接線の角は？', '90°', [['60°', '図を左右に折ると、ぴったり重なる。左右の角は同じだよ'], ['円の大きさで変わる', '大きい円でも小さい円でも、同じ形になるよ'], ['180°', '半径と接線は、一直線ではないよ']]),
    });
    b.add(eq('"きょり"', 'OA'), {
      label: 'きょりを表す線分を見る',
      goal: '点と直線のきょりが、どの線分かを決める',
      desc: '点と直線のきょりは、点からひいた**垂線の長さ**。だから OA がきょりになる',
      fig: tFig(d, { right: true, hot: true }),
      why: why('なぜ、垂線の長さがきょりなの？', '点から直線までの、**いちばん短い長さ**を「きょり」という。まっすぐ垂直に進むのが、いちばん近い。', [{ fig: tDist(), note: 'ななめに進む線は、どれも垂線より長い' }]),
      quiz: askT('点と直線のきょりとは、どの長さ？', '点からひいた垂線の長さ', [['点からななめにひいた線の長さ', 'ななめの線は、いちばん短い線ではないよ'], ['直線の長さ', '直線は、どこまでものびているよ']]),
    });
    b.add(eq('"きょり"', `#e{${f.n(r)}}`), {
      label: '半径と同じだとわかる',
      goal: 'OA の長さを答える',
      desc: `OA は、この円の半径。だから $#e{${f.n(r)}}$ cm`,
      fig: tFig(d, { right: true, lab: f.n(r) + CM }),
      quiz: ask('OA の長さは、何 cm？', f.n(r), [[f.n(D), 'OA は直径ではなく、中心から円周の上の点までだよ'], [f.n(half(r)), '中心から円周までの長さは、どこでも同じだよ'], [f.pi(r), 'まっすぐな線の長さに、π はつかないよ']]),
    });
    return b.done({ answer: `$${f.n(r)}${CM}$`, check: `きょりが $${f.n(r)}$ cm より短い直線は、円と2点で交わる。長い直線は、円にふれない。ちょうど $${f.n(r)}$ cm のときだけ、接する。`, doneGoal: 'きょりが求められた！' });
  },
};
const chWhy = (y: number): Scene => {
  const x = Math.sqrt(R0 * R0 - y * y),
    A: P2 = [C0[0] - x, C0[1] + y],
    B: P2 = [C0[0] + x, C0[1] + y];
  return pic(200, [circ('C', C0, R0, { pen: 'g', w: 1.6 }), seg('oa', C0, A, { pen: 'a', w: 2.6 }), seg('ob', C0, B, { pen: 'a', w: 2.6 }), seg('ab', A, B, { pen: 'c', w: 3.4 }), dotp('O', C0, { r: 4 }), txt('On', C0, 'O', { dy: 15 }), txt('An', A, 'A', { dx: -13 }), txt('Bn', B, 'B', { dx: 13 })], '弦ABと、中心Oを通るまわり道');
};
const tDist = (): Scene => {
  const c: P2 = [W / 2, 104],
    y = 24;
  return pic(124, [seg('t', [30, y], [W - 30, y], { pen: 'b', w: 3 }), ...[-110, -60, 60, 110].map((x, i) => seg(`n${i}`, c, [c[0] + x, y], { pen: 'g', w: 1.4, dash: true })), seg('h', c, [c[0], y], { pen: 'e', w: 3.6 }), { k: 'ang', id: 'q', c: [c[0], y], a0: 0, a1: 90, right: true, pen: 'e' }, dotp('O', c), txt('On', c, 'O', { dx: 14, dy: -4 })], '点Oから直線へ、垂線と、ななめの線をひいた図');
};

/* ---- tang：接線・弦と角 ---- */

type TW = 'apo' | 'apb' | 'oab';
interface Tang {
  a: Rat;
  w: TW;
  x: Rat;
  f: Fm;
}
interface TO {
  /** わかっている角・直角・答えを、どこまで出すか */
  right?: boolean;
  ans?: string;
  x?: boolean;
  eqs?: boolean;
  hot?: 'right' | 'fig' | 'x';
}
/** 図の角。かたよった角を打たれても、つぶれない形にする */
const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));
const tangFig = (d: Tang, o: TO = {}): Scene => {
  const g = `${d.f.n(d.a)}°`,
    xl = o.ans ?? 'x';
  const xo = { pen: 'b' as const, size: 15, bold: !!o.ans };
  if (d.w === 'oab') {
    const h = clamp(qnum(d.a), 44, 134) / 2,
      c: P2 = [W / 2, 112],
      R = 94;
    const A = polar(c, R, 270 - h),
      B = polar(c, R, 270 + h);
    return pic(
      216,
      [
        circ('C', c, R, { pen: 'g', w: 1.6 }),
        poly('T', [c, A, B], { pen: 'c', fill: 0.12, line: false }),
        seg('ab', A, B, { w: 2.4 }),
        seg('oa', c, A, { pen: 'a', w: 2.6, tick: o.eqs ? 1 : 0, hot: o.hot === 'fig' }),
        seg('ob', c, B, { pen: 'a', w: 2.6, tick: o.eqs ? 1 : 0, hot: o.hot === 'fig' }),
        ang('g', A, c, B, { pen: 'e', r: h > 60 ? 14 : 18, fill: 0.2 }),
        angTxt('i0', A, c, B, g, { pen: 'e', d: h < 30 ? 42 : h > 60 ? 25 : 34, size: 15 }),
        ang('x', B, A, c, { pen: 'b', r: 20, fill: 0.2, hot: o.hot === 'x' }),
        /* 平たい三角形では、角の中に文字が入らないので、弦の下に書く */
        h > 56 ? txt('xt', [A[0] + 36, A[1]], xl, { ...xo, dy: xl.includes('[') ? 21 : 13 }) : angTxt('xt', B, A, c, xl, { ...xo, d: 36 }),
        o.eqs && ang('x2', A, B, c, { pen: 'b', r: 20, fill: 0.2 }),
        dotp('O', c, { r: 3.4 }),
        txt('On', c, 'O', { dy: -14 }),
        txt('An', A, 'A', { dx: -12, dy: 10 }),
        txt('Bn', B, 'B', { dx: 12, dy: 10 }),
      ],
      `円の半径OA、OBと弦AB。角AOB が ${d.f.t(d.a)}°`,
    );
  }
  const two = d.w === 'apb',
    h = two ? clamp(qnum(d.a) / 2, 42.5, 64) : clamp(qnum(d.a), 42, 62);
  const R = two ? 76 : 80,
    o0: P2 = [two ? 92 : 102, two ? 104 : 100],
    p: P2 = [o0[0] + R / Math.cos((h * Math.PI) / 180), o0[1]];
  const A = polar(o0, R, h),
    B = polar(o0, R, -h);
  const far = (T: P2): P2 => vadd(T, [(T[0] - p[0]) * 0.32, (T[1] - p[1]) * 0.32]);
  const els: (El | false)[] = [
    circ('C', o0, R, { pen: 'g', w: 1.6 }),
    two ? poly('T', [o0, A, p, B], { pen: 'c', fill: 0.12, line: false }) : poly('T', [o0, A, p], { pen: 'c', fill: 0.12, line: false }),
    seg('pa', p, far(A), { pen: 'k', w: 2.4 }),
    two && seg('pb', p, far(B), { pen: 'k', w: 2.4 }),
    !two && seg('op', o0, p, { w: 2.2 }),
    seg('oa', o0, A, { pen: 'a', w: 2.6 }),
    two && seg('ob', o0, B, { pen: 'a', w: 2.6 }),
    !!o.right && { k: 'ang', id: 'q', c: A, a0: h + 180, a1: h + 270, right: true, pen: 'd', w: 2.4, hot: o.hot === 'right' },
    !!o.right && two && { k: 'ang', id: 'q2', c: B, a0: 90 - h, a1: 180 - h, right: true, pen: 'd', w: 2.4, hot: o.hot === 'right' },
    two ? ang('g', B, o0, A, { pen: 'e', r: 18, fill: 0.2 }) : ang('g', p, o0, A, { pen: 'e', r: 20, fill: 0.2 }),
    two ? angTxt('i0', B, o0, A, g, { pen: 'e', d: 34, size: 15 }) : angTxt('i0', p, o0, A, g, { pen: 'e', d: 40, size: 15 }),
    two ? ang('x', A, p, B, { pen: 'b', r: 22, fill: 0.2, hot: o.hot === 'x' }) : ang('x', A, p, o0, { pen: 'b', r: 26, fill: 0.2, hot: o.hot === 'x' }),
    two ? angTxt('xt', A, p, B, xl, { ...xo, d: 36 }) : angTxt('xt', A, p, o0, xl, { ...xo, d: 48 }),
    dotp('O', o0, { r: 3.4 }),
    txt('On', o0, 'O', { dx: -13, dy: two ? 0 : 6 }),
    dotp('A', A),
    txt('An', A, 'A', { dx: 5, dy: -15 }),
    two && dotp('B', B),
    two && txt('Bn', B, 'B', { dx: 5, dy: 15 }),
    dotp('P', p),
    txt('Pn', p, 'P', { dx: 15 }),
  ];
  return pic(two ? 208 : 202, [els], `円Oと、点Pからひいた接線${two ? 'PA、PB。角AOB' : 'PA。角AOP'} が ${d.f.t(d.a)}°`);
};
const TN: Record<TW, { g: string; x: string }> = { apo: { g: '∠AOP', x: '∠APO' }, apb: { g: '∠AOB', x: '∠APB' }, oab: { g: '∠AOB', x: '∠OAB' } };
export const tangK: Def<Tang> = {
  kind: {
    k: 'tang',
    name: '接線・弦と角',
    group: '円',
    sub: '接線は半径に垂直を使う',
    form: '{a} の図で、\n中心 O の所の角が {0}° のとき、\n残りの角は？',
    f: [{ name: '角', ops: '.', size: 's' }],
    o: [{ name: '図', items: [{ v: 'apo', t: '接線が1本' }, { v: 'apb', t: '接線が2本' }, { v: 'oab', t: '半径2本と弦' }] }],
    ex: [vals('tang', [55], ['apo']), vals('tang', [130], ['apb']), vals('tang', [80], ['oab'])],
  },
  read: (v) => {
    const w = rOpt(v, 0, ['apo', 'apb', 'oab']),
      a = rNum(v.f[0], '角', { pos: true });
    if (w === 'apo' && qnum(a) >= 90) throw no('接線が1本の図では、∠AOP は 90° より小さい角にしてください（接点の所が 90° なので、三角形ができません）');
    if (w !== 'apo' && qnum(a) >= 180) throw no('∠AOB は、180° より小さい角にしてください');
    return { a, w, f: new Fm(decOf(v)), x: w === 'apo' ? qsub(Q(90), a) : w === 'apb' ? qsub(Q(180), a) : half(qsub(Q(180), a)) };
  },
  text: (d) => (d.w === 'oab' ? `∠AOB=${d.f.t(d.a)}°の弦ABと、∠OAB` : d.w === 'apo' ? `接線PAと、∠APO（∠AOP=${d.f.t(d.a)}°）` : `接線PA・PBと、∠APB（∠AOB=${d.f.t(d.a)}°）`),
  ask: (d) => ({
    text:
      d.w === 'oab'
        ? `円 O の周の上に、2点 A、B がある。$∠AOB=${d.f.n(d.a)}°$ のとき、$∠OAB$ の大きさを求めよう。`
        : d.w === 'apo'
          ? `PA は円 O の接線で、A は接点。$∠AOP=${d.f.n(d.a)}°$ のとき、$∠APO$ の大きさを求めよう。`
          : `PA、PB は円 O の接線で、A、B は接点。$∠AOB=${d.f.n(d.a)}°$ のとき、$∠APB$ の大きさを求めよう。`,
  }),
  start: () => '角の大きさを求める',
  fig: (d) => tangFig(d),
  solve(d) {
    const { f, a, w, x } = d,
      b = steps(),
      A = f.n(a),
      X = f.n(x),
      nm = TN[w].x;
    b.start(eq(TN[w].g, `#e{${A}°}`), { label: '問題の図', desc: `わかっている角は $#e{${A}°}$。求める角を $#b{x}$ とする`, goal: '角の大きさを求める', fig: tangFig(d) });
    if (w === 'oab') {
      b.add(eq('OA', 'OB'), {
        label: '等しい長さを見つける',
        goal: '三角形 OAB が、どんな三角形か調べる',
        desc: 'OA と OB は、どちらも円の半径。だから △OAB は **二等辺三角形**',
        fresh: true,
        fig: tangFig(d, { eqs: true, hot: 'fig' }),
        why: why('なぜ、二等辺三角形になるの？', '円は、中心から**同じきょり**にある点の集まり。中心と円周の上の点を結ぶと、いつも半径になる。', [{ fig: tangFig(d, { eqs: true }), note: '2つの辺が等しいので、∠A と ∠B も等しい' }]),
        quiz: askT('△OAB は、どんな三角形？', '二等辺三角形（OA = OB）', [['正三角形', 'AB の長さは、半径と同じとはかぎらないよ'], ['直角三角形', '90° の角があるとは、書かれていないよ'], ['二等辺三角形（OA = AB）', '円の半径になっている辺は、どれとどれかな？']]),
      });
      b.add(eq('#b{x}+#b{x}', `180°-#e{${A}°}`), {
        label: '三角形の角の和を使う',
        goal: '残りの2つの角の和を求める',
        desc: `三角形の3つの角の和は $180°$。$#e{${A}°}$ をのぞいた残りが、等しい2つの角`,
        fresh: true,
        fig: tangFig(d, { eqs: true, hot: 'x' }),
        why: why('なぜ、180° からひくの？', '三角形の3つの角をたすと、いつも $180°$。1つがわかれば、残りの2つの**和**がわかる。', [{ lines: [eq(`#e{${A}°}+x+x`, '180°'), eq('x+x', `${f.n(qsub(Q(180), a))}°`)] }]),
        quiz: ask('残りの2つの角の和は？', `180-${A}`, [[`360-${A}`, '三角形の3つの角の和は、何度かな？'], qnum(d.a) < 90 && [`90-${A}`, '直角三角形ではないよ'], [A, '真ん中の角と、残りの角は同じとはかぎらないよ']]),
      });
      b.add(eq('#b{x}', `${f.n(qsub(Q(180), a))}°÷2=#b{${X}°}`), {
        label: '2でわる',
        goal: '1つ分の角を求める',
        desc: `2つの角は等しいから、$${f.n(qsub(Q(180), a))}°$ を2でわって $${X}°$`,
        fig: tangFig(d, { eqs: true, ans: `${X}°` }),
        why: why('なぜ、2つの角は等しいの？', '二等辺三角形は、まん中で折ると、ぴったり重なる。重なる角は等しい。', [{ text: 'OA と OB が重なるように折ると、∠A と ∠B も重なる。小学校で習った、二等辺三角形の性質。' }]),
        quiz: ask('x は、何度？', X, [[f.n(qsub(Q(180), a)), 'それは2つ分の角。1つ分にしよう'], [f.n(half(a)), '真ん中の角を2つに分けるのではないよ'], [A, '等しいのは、下の2つの角だよ']]),
      });
      return b.done({ answer: `$${nm}=${X}°$`, check: `$${X}°+${X}°+${A}°=180°$。三角形の角の和になる！`, doneGoal: '角が求められた！' });
    }
    const two = w === 'apb';
    b.add(two ? [eq('∠OAP', '#d{90°}'), eq('∠OBP', '#d{90°}')] : eq('∠OAP', '#d{90°}'), {
      label: '直角をかき入れる',
      goal: '接線のきまりから、わかる角をふやす',
      desc: `円の接線は、接点を通る半径に垂直。${two ? '接点は A と B の2つ' : 'OA と PA の角は $90°$'}`,
      fresh: true,
      fig: tangFig(d, { right: true, hot: 'right' }),
      why: whyTan(),
      quiz: askT('接線のきまりで、90° とわかる角は？', two ? '$∠OAP$ と $∠OBP$' : '$∠OAP$', [[two ? '$∠AOB$' : '$∠AOP$', `中心の角は $${A}°$ と書いてあるよ`], [two ? '$∠APB$' : '$∠APO$', 'それは、求めたい角。直角になるのは、接点の所だよ']]),
    });
    const sum = two ? 360 : 180;
    b.add(eq('#b{x}', two ? `360°-#d{90°}-#d{90°}-#e{${A}°}` : `180°-#d{90°}-#e{${A}°}`), {
      label: two ? '四角形の角の和を使う' : '三角形の角の和を使う',
      goal: '全部の角の和から、わかっている角をひく',
      desc: two ? '四角形 OAPB の4つの角の和は $360°$。わかっている3つの角をひく' : '△OAP の3つの角の和は $180°$。わかっている2つの角をひく',
      fresh: true,
      fig: tangFig(d, { right: true, hot: 'x' }),
      why: two
        ? why('なぜ、四角形は 360° なの？', '四角形は、対角線で **2つの三角形** に分けられる。$180°×2=360°$。', [{ fig: tangFig({ ...d, w: 'apo', a: half(a), f: new Fm(true) }), note: 'OP をひくと、上と下に同じ形の直角三角形ができる。図は上の半分' }])
        : why('なぜ、180° からひくの？', '三角形の3つの角をたすと、いつも $180°$。2つの角がわかれば、残りの1つが決まる。', [{ lines: [eq(`#d{90°}+#e{${A}°}+#b{x}`, '180°'), eq('#b{x}', `180°-#d{90°}-#e{${A}°}`)] }]),
      quiz: ask('x を求める式は、どれ？', two ? `360-90-90-${A}` : `180-90-${A}`, [
        [two ? `180-90-${A}` : `360-90-${A}`, two ? '四角形の角の和は、何度かな？' : '三角形の角の和は、何度かな？'],
        [two ? `360-90-${A}` : `180-${A}`, two ? '接点は2つ。直角も2つあるよ' : '接点の所の直角も、ひこう'],
        [`90+${A}`, 'わかっている角を、全体からひこう'],
      ]),
    });
    b.add(eq('#b{x}', `#b{${X}°}`), { label: '計算する', goal: '角の大きさを出す', desc: `$${sum}°$ から順にひいて、$${X}°$`, fig: tangFig(d, { right: true, ans: `${X}°` }) });
    return b.done({
      answer: `$${nm}=${X}°$`,
      check: two ? `4つの角をたすと、$90°+90°+${A}°+${X}°=360°$。∠AOB と ∠APB は、いつもたして $180°$ になる。` : `3つの角をたすと、$90°+${A}°+${X}°=180°$。三角形の角の和になる！`,
      doneGoal: '角が求められた！',
    });
  },
};
export const CIRCLE: Def[] = [circK, cbackK, chordK, tangK];
export const isInt = qint;
export const half2 = (a: Rat): Rat => qdiv(a, Q(2));
export type { Kind };
