/* 変域。
 *   rng   … y＝a/x で、x の変域から y の変域を求める
 *   rback … y の変域から x の変域を求める
 *   ctxr  … 場面（速さ・水そう・長方形）で、x の変域から y の変域を求める
 *   rr    … x の変域と y の変域の両方から、比例定数を求める（片方の端が分からない問題も）
 * 反比例のグラフは x＝0 で切れているので、変域は 0 をまたがないものだけ。
 * グラフの図は「x 軸の帯を、曲線にぶつけて、y 軸へはね返す」。a＞0 なら、右へ行くほど下がるので、大小が入れかわる。 */
import { Q, qdecPlaces, qdiv, qeq, qmul, qneg, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { RangeFig } from '../../figure/funcfig.ts';
import { fitPlane, scaleOf, tallOn } from '../../figure/planefit.ts';
import { dotp, seg, txt, type El, type P2, type Pen, type Scene } from '../../figure/scene.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { ctr, eq, say } from '../../kit/line.ts';
import type { KitSolution, Why } from '../../kit/theme.ts';
import { rNum, rOpt, vals, type Vals } from '../../kit/vals.ts';
import { chooseVal } from '../../kit/value.ts';
import { nMx, pMx, qnum } from '../../math/num.ts';
import { alt, altInv, checkSize, flat, flatInv, fOf, formQuiz, inv, invMx, invPen, isDec, morphPlay, nOf, pOf, ptMx, rCoef, rectOn, subLine, whySign, yAt, invPlane, type Inv, type Mod, withSign } from './core.ts';
import { checkPlace, lOf, placeOf, type Place } from './places.ts';

type Inc = readonly [boolean, boolean];
const rel = (inc: boolean): string => (inc ? '≦' : '<');
/** 変域の記法。小さいほう・大きいほうの順にわたす */
const dom = (lo: string, hi: string, inc: Inc, v: 'x' | 'y', pen?: Pen): string => {
  const c = (s: string): string => (pen ? `#${pen}{${s}}` : s);
  return `${c(lo)}${rel(inc[0])}${v}${rel(inc[1])}${c(hi)}`;
};
const flatDom = (lo: string, hi: string, inc: Inc, v: string): string => `${flat(lo)}${inc[0] ? '≦' : '＜'}${v}${inc[1] ? '≦' : '＜'}${flat(hi)}`;
const SIGNS = [
  { v: 'e', t: '≦' },
  { v: 'l', t: '＜' },
];
const incOf = (v: Vals): Inc => [rOpt(v, 0, ['e', 'l']) === 'e', rOpt(v, 1, ['e', 'l']) === 'e'];
/** 変域の両はしを読む。反比例では 0 をまたげない */
function readEnds(v: Vals, i: number, name: 'x' | 'y', max: number): [Rat, Rat] {
  const a = rNum(v.f[i], `${name} の変域の左の数`),
    b = rNum(v.f[i + 1], `${name} の変域の右の数`);
  checkEnds(a, b, name, max);
  return [a, b];
}
function checkEnds(a: Rat, b: Rat, name: 'x' | 'y', max: number): void {
  [a, b].forEach((q) => checkSize(`${name} の変域の数`, q, max, 6));
  if (qeq(a, b)) throw new UserError(`${name} の変域の両はしが同じ数です。ちがう数を入れてください`);
  if (qnum(a) > qnum(b)) throw new UserError(`${name} の変域は、左に小さい数、右に大きい数を入れてください`);
  if (a.n <= 0 && b.n >= 0) throw new UserError(`反比例では ${name}＝0 になることがなく、グラフは 0 の所で切れています。${name} の変域は、両はしとも正の数か、両はしとも負の数にしてください`);
}

/* ================ rng・rback・ctxr ================ */

interface Rng {
  k: 'rng' | 'rback' | 'ctxr';
  l: Inv;
  /** 分かっているほうの変域（小さい順） */
  v: [Rat, Rat];
  inc: Inc;
  pl?: Place;
  /** 場面の □ の数 */
  n?: Rat;
}
const whyFlip = (l: Inv, scene: Scene, A: 'x' | 'y', B: 'x' | 'y', lo: string, hi: string): Why =>
  l.a.n > 0
    ? why('なぜ、大小が入れかわるの？', `$x×y$ が決まった正の数だから、$${A}$ が大きくなると、$${B}$ は**小さく**なる。`, [{ fig: scene, note: '右へ行くほど、曲線は下がっていく。左の端がいちばん高い' }, { lines: ctr(`#${B === 'y' ? 'c' : 'b'}{${lo}}" ＜ "#${B === 'y' ? 'c' : 'b'}{${hi}}`), note: '書くときは、いつも小さい数を左に' }], `$${hi}≦${B}≦${lo}$ と書くと、「$${hi}$ 以上で $${lo}$ 以下の数」になる。そんな数は無いよ。`)
    : why('なぜ、大小の順が同じなの？', '比例定数が**負の数**のとき、右へ行くほど曲線は**上がる**。だから、小さい端どうし、大きい端どうしが組になる。', [{ fig: scene, note: '右へ行くほど、曲線は上がっていく。左の端がいちばん低い' }], '「反比例なら、かならず大小が入れかわる」と、おぼえないこと。グラフの向きを見よう。');
const whyMark = (fig: Scene, A: string, x: string, B: string, y: string): Why =>
  why('≦ と ＜ は、どうやって決めるの？', `$${A}=${x}$ がふくまれないなら、そのときの $${B}=${y}$ も**ふくまれない**。端の点ごとに、セットで考える。`, [{ fig, note: '● は、その数をふくむ（≦）。○ は、ふくまない（＜）' }], '記号の場所ではなく、**どの端の点か**を見て決めよう。');
function solveRng(p: Rng): KitSolution {
  const { l, inc, pl } = p,
    b = steps(),
    back = p.k === 'rback',
    up = l.a.n < 0,
    N = (q: Rat): string => nOf(l, q),
    P = (q: Rat): string => pOf(l, q);
  /* raw：分かっている変域の、左の数・右の数に対する、もう一方の値 */
  const raw = p.v.map((q) => qdiv(l.a, q)) as [Rat, Rat];
  /* x の左の端・右の端の順にそろえる */
  const x: [Rat, Rat] = back ? (up ? raw : [raw[1], raw[0]]) : p.v,
    xi: Inc = back && !up ? [inc[1], inc[0]] : inc;
  const y = x.map((q) => yAt(l, q)) as [Rat, Rat];
  const lo = up ? 0 : 1,
    hi = 1 - lo;
  const yi: Inc = [xi[lo], xi[hi]];
  const g = fitPlane([[0, 0], [qnum(x[0]), qnum(y[0])], [qnum(x[1]), qnum(y[1])]], { h: 252, least: 6, leastY: 6, tall: tallOn(N, x, y) });
  const F = new RangeFig(g, { f: fOf(l), x: [qnum(x[0]), qnum(x[1])], inc: xi, xt: [N(x[0]), N(x[1])], yt: [N(y[0]), N(y[1])], ...(back ? { from: 'y' as const } : {}) });
  const side = x[0].n > 0 ? 'f-p' : 'f-n';
  const line = (o: number): El[] => g.hyper('f', qnum(l.a), { o }).filter((e) => o > 0.5 || e.id === side);
  const sc = (els: readonly El[], a: string): Scene => g.scene([...line(0.35), ...els], a);
  /* もう一方の曲線が、図の中に見えているか */
  const ox = x[0].n > 0 ? g.x0 : g.x1,
    oy = y[0].n > 0 ? g.y0 : g.y1;
  const twoSeen = Math.abs(ox * oy) > Math.abs(qnum(l.a));
  const A = back ? 'y' : 'x',
    B = back ? 'x' : 'y',
    ca: Pen = back ? 'c' : 'b',
    cb: Pen = back ? 'b' : 'c';
  const xd = dom(N(x[0]), N(x[1]), xi, 'x'),
    yd = dom(N(y[lo]), N(y[hi]), yi, 'y');
  const given = dom(N(p.v[0]), N(p.v[1]), inc, A, ca),
    gAlt = flatDom(N(p.v[0]), N(p.v[1]), inc, A);
  if (pl) {
    b.start([say(`$#b{x}$ … #b{${pl.X}（${pl.ux}）}`), say(`$#c{y}$ … #c{${pl.Y}（${pl.uy}）}`), ctr(given)], {
      label: '場面を整理する',
      goal: `${pl.Y}が、どの範囲になるかを求める`,
      desc: `$x$ の動ける範囲が、$${N(p.v[0])}$ から $${N(p.v[1])}$ までと決まっている`,
      fig: g.scene(F.at(1), `x 軸の上に、${gAlt} の帯`),
    });
    b.add(eq('y', invPen(l)), {
      label: '場面を式にする',
      goal: '$y$ を $x$ の式で表す',
      desc: `${pl.X}×${pl.Y} が、いつも${pl.mean}の $#d{${N(l.a)}}$ になる。だから、反比例`,
      fig: g.scene([...line(0.9).filter((e) => e.id === side), ...F.at(1)], `${altInv(l)} のグラフ`),
      fresh: true,
      why: why('なぜ、反比例といえるの？', `${pl.X}×${pl.Y}は、**${pl.mean}**。はじめに決まっているので、変わらない。`, [{ play: morphPlay(l), note: `$x×y$ は、いつも $#d{${N(l.a)}}$`, ms: 1000 }]),
      quiz: formQuiz(l, '$y$ を $x$ の式で表すと、どれ？'),
    });
  } else
    b.start([eq('y', invPen(l)), ctr(given)], {
      label: `問題の式と、${A} の変域`,
      goal: `$${B}$ の変域を求める`,
      desc: `$${A}$ がこの範囲を動くとき、$${B}$ はどこからどこまで動くかを調べる${twoSeen ? '' : '（図には、使うほうの曲線だけが見えている）'}`,
      fig: g.scene(line(0.9), `${altInv(l)} のグラフ`),
    });
  if (!pl || back) b.group({ label: '使う所だけを見る', goal: `グラフのうち、$${A}$ の変域に入る所を見つける`, desc: `$${A}$ 軸の帯を、グラフにぶつける。太くなった所だけを使う` });
  const mark = `${inc[0] === inc[1] ? `両はしは${inc[0] ? 'ふくむ（●）' : 'ふくまない（○）'}` : `$${N(p.v[inc[0] ? 0 : 1])}$ はふくむ（●）、$${N(p.v[inc[0] ? 1 : 0])}$ はふくまない（○）`}`;
  if (!pl) b.step(ctr(given), { label: `${A} 軸に帯をかく`, desc: `$${A}$ が動けるのは、$${N(p.v[0])}$ から $${N(p.v[1])}$ まで。${mark}`, fig: sc(F.at(1), `${A} 軸の上に、${gAlt} の帯`), fresh: true });
  else b.group({ label: '使う所だけを見る', goal: 'グラフのうち、変域に入る所を見つける', desc: 'だいだいの帯を、グラフにぶつける。太くなった所だけを使う' });
  b.step(say('曲線の**太い所**だけが、この問題のグラフ'), {
    label: 'グラフにぶつける',
    desc: `帯の${back ? '真横' : up === x[0].n > 0 ? '真下' : '真上'}にある所だけが、変域に入っている`,
    fig: sc(F.at(2), `グラフのうち、${gAlt} の部分だけが太い`),
    fresh: true,
    why: why(`$${A}$ の範囲で、$${B}$ の範囲も決まるの？`, `グラフの上の点は、$x$ と $y$ の組。$${A}$ の動ける範囲が決まると、点の動ける所が決まり、$${B}$ **の範囲も決まる**。`, [{ play: [1, 2, 3, 4].map((k) => sc(F.at(k), `帯がグラフにぶつかって、もう一方の軸へはね返る（${k}つめ）`)), note: `$${A}$ 軸 → 曲線 → $${B}$ 軸 の順に、目で追ってみよう`, ms: 1000 }], '変域の外まで、グラフを使わないこと。'),
  });
  b.group({
    label: `両はしの ${B} を求める`,
    goal: `2つの端で、$${B}$ の値を計算する`,
    desc: `$${A}=${N(p.v[0])}$ のとき $${B}=${N(raw[0])}$、$${A}=${N(p.v[1])}$ のとき $${B}=${N(raw[1])}$`,
    quiz: chooseVal(`$${A}=${N(p.v[0])}$ のとき、$${B}$ の値は？`, `$${B}=${N(raw[0])}$`, withSign(l.a.n < 0 || p.v[0].n < 0, `$${B}=${N(raw[0])}$`, [`$${B}=${N(qneg(raw[0]))}$`, '符号のきまりを、たしかめよう'], [
      [`$${B}=${N(qmul(l.a, p.v[0]))}$`, 'かけるのではなく、わるよ'],
      [`$${B}=${N(raw[1])}$`, `それは $${A}=${N(p.v[1])}$ のとき。もう一方の端だよ`],
    ])),
  });
  const showAt = (i: number): number => (back && !up ? 1 - i : i);
  const seen: [boolean, boolean] = [false, false];
  [0, 1].forEach((i) => {
    seen[showAt(i)] = true;
    const q = p.v[i];
    const frac = q.d !== 1 && !l.dec;
    const rows = back ? [ctr(`#b{x}×#c{${P(q)}}=#d{${N(l.a)}}`), ctr(`#b{x}=#d{${N(l.a)}}÷#c{${P(q)}}${frac ? `=#d{${N(l.a)}}×#c{${pOf(l, qdiv(Q(1), q))}}` : ''}=#b{${N(raw[i])}}`)] : [ctr(`y=${subLine(l, q)}`)];
    b.step(rows, {
      label: back ? (i ? '上の端の x を求める' : '下の端の x を求める') : i ? '右の端の y を求める' : '左の端の y を求める',
      desc: back ? `$xy=${N(l.a)}$ の $y$ に $${N(q)}$ を入れる` : `$x=${N(q)}$ を式に入れる`,
      fig: sc(back ? F.at(i ? 3 : 2) : F.at(2, { yt: [...seen], rays: [...seen] }), `${i ? '2つの端' : '1つめの端'}から、${B} 軸へ`),
      fresh: true,
      ...(i ? { why: whyEnds(l, x, y) } : {}),
    });
  });
  if (!back)
    b.add(say(`$x$ が大きくなると、$y$ は $#c{${N(y[0])}}$ から $#c{${N(y[1])}}$ へ**${up ? '上がる' : '下がる'}**`), {
      label: '点を動かして見る',
      goal: 'どちらの端が大きいかを、グラフで見る',
      desc: up ? '右へ行くほど上がるので、左の端が小さく、右の端が大きい' : '右へ行くほど下がるので、**左の端が大きく、右の端が小さい**',
      fig: sc(F.walk(1, { yt: [true, true] }), `点が左の端から右の端まで動いた。y 軸の ${alt(N(y[lo]))} から ${alt(N(y[hi]))} までがぬられた`),
      tween: (t) => sc(F.walk(t, { yt: [true, true] }), '点がグラフの上を動く'),
      ms: 2200,
      fresh: true,
      why: whyFlip(l, sc(F.at(3), '両はしの点'), A, B, N(y[lo]), N(y[hi])),
      quiz: choose('$y$ がいちばん大きいのは、どこ？', up ? `右の端（$x=${N(x[1])}$）` : `左の端（$x=${N(x[0])}$）`, [
        [up ? `左の端（$x=${N(x[0])}$）` : `右の端（$x=${N(x[1])}$）`, '右へ行くと、曲線は上がるかな。下がるかな'],
        ['まん中あたり', '曲線は、変域のとちゅうで向きを変えないよ'],
      ]),
    });
  const [aL, aH] = back ? [x[0], x[1]] : [y[lo], y[hi]],
    ai = back ? xi : yi,
    ans = back ? xd : yd,
    mixed = inc[0] !== inc[1],
    flip = !up;
  b.add(ctr(dom(N(aL), N(aH), ai, B, cb)), {
    label: '小さいほうから書く',
    goal: `$${B}$ の変域を、不等号で書く`,
    desc: `${flip ? `$${A}$ のときと**大小の順が逆**になる。` : `$${A}$ のときと、大小の順は同じ。`}小さい数を左に、大きい数を右に書く`,
    fig: sc(F.at(4), `${B} の変域は ${flatDom(N(aL), N(aH), ai, B)}`),
    fresh: true,
    why: mixed ? whyMark(sc(F.at(4), '端の点。ふくむほうは黒丸、ふくまないほうは白丸'), A, N(p.v[inc[0] ? 1 : 0]), B, N(raw[inc[0] ? 1 : 0])) : back ? whyFlip(l, sc(F.at(3), '両はしの点'), A, B, N(aL), N(aH)) : undefined,
    quiz: choose(`$${B}$ の変域は、どれ？`, `$${ans}$`, [
      flip && [`$${dom(N(aH), N(aL), [ai[1], ai[0]], B)}$`, `$${N(aH)}$ 以上で、$${N(aL)}$ 以下の数は、あるかな`],
      mixed && [`$${dom(N(aL), N(aH), [ai[1], ai[0]], B)}$`, `$${N(aL)}$ になる点は、● かな、○ かな`],
      [`$${dom(N(p.v[0]), N(p.v[1]), inc, B)}$`, `それは $${A}$ の変域の数だよ。$${B}$ の値で書こう`],
      !flip && [`$${dom(N(aH), N(aL), [ai[1], ai[0]], B)}$`, '小さい数を左に、大きい数を右に書くよ'],
      !mixed && [`$${dom(N(aL), N(aH), [!ai[0], !ai[1]], B)}$`, `端の数をふくむかどうかは、$${A}$ の変域と同じだよ`],
    ]),
  });
  const m = between(l, x[0], x[1]);
  return b.done({
    answer: pl ? `$${ans}$（${pl.Y}は $${N(aL)}$ ${pl.uy}${ai[0] ? '以上' : 'より長く'} $${N(aH)}$ ${pl.uy}${ai[1] ? '以下' : '未満'}）` : `$${ans}$`,
    check: `間の数 $x=${N(m)}$ を入れると $y=${subLine(l, m)}$。${back ? `$y$ は変域の中で、$x$ も $${xd}$ に入っている！` : `$y$ の変域 $${yd}$ に、ちゃんと入っている！`}`,
    doneGoal: `$${B}$ の変域が分かった！`,
  });
}
function whyEnds(l: Inv, x: readonly Rat[], y: readonly Rat[]): Why {
  const N = (q: Rat): string => nOf(l, q),
    m = between(l, x[0], x[1]);
  return why('なぜ、両はしだけ調べればいいの？', '曲線は、変域のとちゅうで**向きを変えない**。だから、いちばん大きい所と小さい所は、かならず両はしにある。', [{ lines: [x[0], m, x[1]].map((q) => ctr(`x=#b{${N(q)}}" のとき "y=#c{${N(yAt(l, q))}}`)), note: `間の $y=${N(yAt(l, m))}$ は、両はしの $${N(y[0])}$ と $${N(y[1])}$ の間に入っている` }], '$x=0$ をまたぐときは、グラフが切れているので、この方法は使えない。');
}
/** 2つの数の間で、y がきりのよい数になる x */
function between(l: Inv, a: Rat, b: Rat): Rat {
  const u = qnum(a),
    v = qnum(b);
  const c: number[] = [];
  for (let i = Math.floor(u) + 1; i < v; i++) c.push(i);
  const nice = c.filter((i) => i !== 0 && yAt(l, i).d === 1);
  const pick = nice[Math.floor(nice.length / 2)] ?? c[Math.floor(c.length / 2)];
  return pick === undefined ? Q(a.n * b.d + b.n * a.d, 2 * a.d * b.d) : Q(pick);
}
function finish(k: Rng['k'], l: Inv, e: [Rat, Rat], inc: Inc, dec: boolean): Rng {
  const o = e.map((q) => qdiv(l.a, q));
  if (o.some((q) => Math.abs(qnum(q)) > 1000 || (q.d > 12 && !(dec && qdecPlaces(q) >= 0 && qdecPlaces(q) <= 2)))) throw new UserError('答えの数が、大きすぎるか、こまかい分数になります。もう少しきりのよい数にしてください');
  const r = Math.max(qnum(e[1]) / qnum(e[0]), qnum(e[0]) / qnum(e[1]));
  if (r > 40) throw new UserError('変域の両はしが、はなれすぎていて図にかけません。もう少し近い数にしてください');
  return { k, l: { ...l, dec: dec && [l.a, ...e, ...o].every((q) => qdecPlaces(q) >= 0 && qdecPlaces(q) <= 2) }, v: e, inc };
}
const rngForm = (k: 'rng' | 'rback'): Mod<Rng> => {
  const A = k === 'rng' ? 'x' : 'y',
    B = k === 'rng' ? 'y' : 'x';
  return {
    kind: {
      k,
      name: k === 'rng' ? 'yの変域' : 'xの変域',
      group: '変域と見分け方',
      sub: `${A}の変域から求める`,
      form: `比例定数が {0} の反比例で、\n$${A}$ の変域が\n{1} {a} $${A}$ {b} {2}`,
      f: [
        { name: '比例定数', keys: ['frac'], ops: '-.', size: 'm' },
        { name: '変域の左の数', keys: ['frac'], ops: '-.', size: 's' },
        { name: '変域の右の数', keys: ['frac'], ops: '-.', size: 's' },
      ],
      o: [
        { name: '左の不等号', items: SIGNS },
        { name: '右の不等号', items: SIGNS },
      ],
      ex: k === 'rng' ? [vals(k, [12, 2, 6], ['e', 'e']), vals(k, [-8, 1, 4], ['e', 'l']), vals(k, [6, -6, -2], ['e', 'e'])] : [vals(k, [12, 2, 4], ['e', 'e']), vals(k, [-18, -9, -3], ['e', 'l'])],
      note: `$0$ をまたがない変域を入れる（反比例には、$${A}=0$ の所が無い）`,
    },
    read(v) {
      const l = rCoef(v.f[0], '比例定数', 600, 6);
      return finish(k, l, readEnds(v, 1, A, 300), incOf(v), isDec(...v.f));
    },
    text: (p) => `${flatInv(p.l)}（${flatDom(nOf(p.l, p.v[0]), nOf(p.l, p.v[1]), p.inc, A)}）の ${B} の変域`,
    ask: (p) => ({ text: `$y=${invMx(p.l)}$ で、$${A}$ の変域が $${dom(nOf(p.l, p.v[0]), nOf(p.l, p.v[1]), p.inc, A)}$ のとき、$${B}$ の変域を求めよう。` }),
    start: () => `$${B}$ の変域を求める`,
    solve: solveRng,
  };
};
export const rngMod = rngForm('rng');
export const rbackMod = rngForm('rback');

/* ---- ctxr：場面の変域 ---- */

const RPLACE: { v: string; t: string; say: (n: string, a: string, b: string) => string }[] = [
  { v: 'dist', t: '□ km を、時速 x km で進む', say: (n, a, b) => `$${n}$ km の道のりを、時速 $x$ km で進むときにかかる時間を $y$ 時間とする。速さを時速 $${a}$ km から $${b}$ km までの間で変えるとき、かかる時間はどの範囲になるかな。` },
  { v: 'walk', t: '□ m を、分速 x m で進む', say: (n, a, b) => `$${n}$ m の道のりを、分速 $x$ m で進むときにかかる時間を $y$ 分とする。速さを分速 $${a}$ m から $${b}$ m までの間で変えるとき、かかる時間はどの範囲になるかな。` },
  { v: 'tank', t: '□ L の水そうに、毎分 x L 入れる', say: (n, a, b) => `$${n}$ L 入る空の水そうに、毎分 $x$ L ずつ水を入れると、$y$ 分でいっぱいになる。1分間に入れる量を $${a}$ L から $${b}$ L までの間で変えるとき、かかる時間はどの範囲になるかな。` },
  { v: 'rect', t: '面積 □ cm² の長方形のよこが x cm', say: (n, a, b) => `面積が $${n}'cm'^2$ の長方形の、よこの長さを $x$ cm、たての長さを $y$ cm とする。よこの長さを $${a}$ cm から $${b}$ cm までの間で変えるとき、たての長さはどの範囲になるかな。` },
];
export const ctxrMod: Mod<Rng> = {
  kind: {
    k: 'ctxr',
    name: '場面の変域',
    group: '変域と見分け方',
    sub: '速さ・水そう・長方形',
    form: '□ $=$ {0} として、\n{a}\n$x$ が {1} から {2} まで',
    f: [
      { name: '□ の数', ops: '.', size: 'm' },
      { name: 'x のはじめ', ops: '.', size: 's' },
      { name: 'x の終わり', ops: '.', size: 's' },
    ],
    o: [{ name: '場面', items: RPLACE.map(({ v, t }) => ({ v, t })) }],
    ex: [vals('ctxr', [24, 4, 6], ['dist']), vals('ctxr', [1200, 60, 80], ['walk']), vals('ctxr', [60, 3, 12], ['tank']), vals('ctxr', [36, 4, 9], ['rect'])],
    note: '場面をえらんで、数を打つ',
  },
  read(v) {
    const pl = placeOf(rOpt(v, 0, RPLACE.map((p) => p.v))),
      n = checkPlace(pl, rNum(v.f[0], '□ の数', { pos: true })),
      a = rNum(v.f[1], 'x のはじめ', { pos: true }),
      b = rNum(v.f[2], 'x の終わり', { pos: true });
    checkEnds(a, b, 'x', 300);
    const dec = isDec(...v.f);
    return { ...finish('ctxr', lOf({ pl, n, dec }), [a, b], [true, true], dec), pl, n };
  },
  text: (p) => `${flat(p.pl!.t.replace('□', nOf(p.l, p.n!)))}（${flatDom(nOf(p.l, p.v[0]), nOf(p.l, p.v[1]), p.inc, 'x')}）`,
  ask: (p) => ({ text: RPLACE.find((q) => q.v === p.pl!.v)!.say(nOf(p.l, p.n!), nOf(p.l, p.v[0]), nOf(p.l, p.v[1])) }),
  start: (p) => `${p.pl!.Y}が、どの範囲になるかを求める`,
  solve: solveRng,
};

/* ================ rr：変域から比例定数 ================ */

interface Rr {
  k: 'rr';
  l: Inv;
  x: [Rat, Rat];
  y: [Rat, Rat];
  /** 分からない y の端（0 左、1 右）。両方分かっているときは null */
  hole: 0 | 1 | null;
}
function solveRr(p: Rr): KitSolution {
  const { l, x, y, hole } = p,
    b = steps(),
    N = (q: Rat): string => nOf(l, q),
    P = (q: Rat): string => pOf(l, q),
    up = l.a.n < 0;
  const [xa, xb] = x.map(qnum),
    [ya, yb] = y.map(qnum);
  const T = (i: 0 | 1, solved: boolean): string => (hole === i && !solved ? 'b' : N(y[i]));
  const g = fitPlane([[0, 0], [xa, ya], [xb, yb]], { h: 252, least: 6, leastY: 6, tall: tallOn(N, x, y) });
  const box: El = { k: 'poly', id: 'bx', p: [[xa, ya], [xb, ya], [xb, yb], [xa, yb]], pen: 'g', w: 1.6, dash: true, fill: 0.06 };
  const right = xa > 0,
    above = ya > 0;
  /* y の両端が近いと、2つの数が重なる。足りないぶんを、上下に半分ずつはなす（分数は、たてに長い） */
  const need = [0, 1].some((i) => N(y[i]).includes('[')) ? 30 : 20,
    push = Math.max(0, need - (yb - ya) * scaleOf(g).ky) / 2;
  const nums = (solved: boolean): El[] => [
    ...[0, 1].map((i) => txt(`nx${i}`, [i ? xb : xa, 0], N(x[i]), { pen: 'b', bold: true, size: 14, dy: above ? 14 : -13, box: true })),
    ...([0, 1] as const).map((i) => txt(`ny${i}`, [0, i ? yb : ya], T(i, solved), { pen: 'c', bold: true, size: 14, dx: right ? -8 : 8, dy: i ? -push : push, anchor: right ? 'r' : 'l', box: true })),
  ];
  const bands: El[] = [seg('bx0', [xa, 0], [xb, 0], { pen: 'b', w: 5, o: 0.6 }), seg('by0', [0, ya], [0, yb], { pen: 'c', w: 5, o: 0.6 })];
  const base = (els: readonly El[], t: string, solved: boolean = false): Scene => g.scene([box, ...bands, ...els, ...nums(solved)], t);
  /* 曲線が通る2つのかど */
  const c: [P2, P2] = up ? [[xa, ya], [xb, yb]] : [[xa, yb], [xb, ya]],
    dots = (pen: Pen = 'e'): El[] => c.map((q, i) => dotp(`c${i}`, q, { pen, r: 6.2 })),
    curve = g.hyper('f', qnum(l.a)),
    part = g.fn('p', fOf(l), { from: xa, to: xb, w: 4 });
  const yi = up ? ([0, 1] as const) : ([1, 0] as const);
  /* 比例定数を求める端：y が分かっているほう */
  const e: 0 | 1 = hole !== null && yi[0] === hole ? 1 : 0,
    o: 0 | 1 = e ? 0 : 1;
  const xd = dom(N(x[0]), N(x[1]), [true, true], 'x', 'b'),
    yd = dom(T(0, false), T(1, false), [true, true], 'y', 'c');
  b.start([eq('y', '[#d{a}/x]'), ctr(xd), ctr(yd)], {
    label: '問題の式と、2つの変域',
    goal: hole === null ? '比例定数 $a$ を求める' : '比例定数 $a$ と、$b$ の値を求める',
    desc: 'グラフの両はしは、点線のわくの**かど**に来る。どのかどを通るかを考える',
    fig: base([], 'x の変域と y の変域で決まる、点線のわく'),
  });
  b.add(say(`わくがあるのは、原点の **${right ? '右' : '左'}${above ? '上' : '下'}** → $a$ は **${up ? '負' : '正'}の数**`), {
    label: 'aの符号を決める',
    goal: 'わくの場所から、$a$ の符号を決める',
    desc: `$x$ は${right ? '正' : '負'}の数、$y$ は${above ? '正' : '負'}の数。${up ? 'ちがう' : '同じ'}符号なので、積は${up ? '負' : '正'}の数`,
    fresh: true,
    quiz: choose('$a$ の符号は、どちら？', up ? '負の数' : '正の数', [[up ? '正の数' : '負の数', '$a=x×y$ だったね。$x$ と $y$ の符号を、変域で見よう'], ['変域からは決められない', '変域を見ると、$x$ と $y$ の符号が分かるよ']]),
    why: whySign(),
  });
  b.add([0, 1].map((i) => say(`${i ? '右' : '左'}の端：$x=#b{${N(x[i])}}$ のとき $y=#c{${T(yi[i], false)}}$`)), {
    label: '通るかどを決める',
    goal: '左の端と右の端で、$y$ が大きいほうか小さいほうかを決める',
    desc: up ? '右へ行くほど**上がる**曲線。左の端で $y$ は小さく、右の端で大きい' : '右へ行くほど**下がる**曲線。左の端で $y$ は大きく、右の端で小さい',
    fig: base([part, ...dots()], `曲線が、わくのかどからかどへ通る`),
    fresh: true,
    why: why('どうして、そのかどを通るの？', up ? '$a$ が負の数のとき、$x$ が増えると $y$ も**増える**。だから、小さい端どうしが組になる。' : '$a$ が正の数のとき、$x$ が増えると $y$ は**減る**。だから、$x$ の小さい端と、$y$ の大きい端が組になる。', [{ play: [base(dots().slice(0, 1), '左の端のかど'), base(dots(), '両はしのかど'), base([part, ...dots()], 'かどからかどへ、曲線をひく')], note: up ? '左下のかど → 右上のかど' : '左上のかど → 右下のかど', ms: 900 }], up ? undefined : '$x$ の小さい端と $y$ の小さい端を、組にしないように。'),
    quiz: choose(`$x=${N(x[0])}$ のとき、$y$ の値は？`, `$y=${T(yi[0], false)}$`, [[`$y=${T(yi[1], false)}$`, up ? '右へ行くほど上がる曲線。左の端は、高いかな、低いかな' : '右へ行くほど下がる曲線。左の端は、高いかな、低いかな'], ['$y=0$', '反比例では、$y$ が $0$ になることはないよ']]),
  });
  const xe = x[e],
    ye = y[yi[e]];
  const other = qmul(x[e], y[yi[o]]);
  b.add(ctr(`#d{a}=#b{${P(xe)}}×#c{${P(ye)}}=#d{${N(l.a)}}`), {
    label: '比例定数を求める',
    goal: `$x$ と $y$ の両方が分かる端で、積を計算する`,
    desc: `${e ? '右' : '左'}の端では、$x=${N(xe)}$、$y=${N(ye)}$。$a=x×y$ に入れる`,
    fresh: true,
    why: whyMulLite(l, xe, ye),
    quiz: chooseVal('$a$ の値は、どれ？', `$a=${N(l.a)}$`, withSign(xe.n < 0 || ye.n < 0, `$a=${N(l.a)}$`, [`$a=${N(qneg(l.a))}$`, '符号を、もう一度たしかめよう'], [
      hole === null && [`$a=${N(other)}$`, '組にする端が、入れかわっていないかな'],
      [`$a=${N(qdiv(ye, xe))}$`, 'わり算ではなく、かけ算だよ'],
      [`$a=${N(qmul(x[0], x[1]))}$`, '$x$ どうしをかけていないかな。$x$ と $y$ をかけるよ'],
    ])),
  });
  const xo = x[o],
    yo = y[yi[o]];
  b.add(ctr(`#c{${hole === null ? 'y' : 'b'}}=#d{${N(l.a)}}÷#b{${P(xo)}}=#c{${N(yo)}}`), {
    label: hole === null ? 'もう一方の端で確かめる' : 'もう一方の端を求める',
    goal: hole === null ? '求めた $a$ が、もう一方の端でも合うかを見る' : '求めた式で、$b$ の値を計算する',
    desc: hole === null ? `$x=${N(xo)}$ のとき $y=${N(yo)}$。$y$ の変域と合っている` : `${o ? '右' : '左'}の端は $x=${N(xo)}$。$y=${invPen(l)}$ に入れると、$b=#c{${N(yo)}}$`,
    fig: base([...curve.map((q) => ({ ...q, o: 0.4 })), part, ...dots('a')], `${altInv(l)} の曲線が、わくのかどを通る`, true),
    fresh: true,
    ...(hole === null
      ? {}
      : { quiz: chooseVal('$b$ の値は、どれ？', `$b=${N(yo)}$`, [[`$b=${N(qmul(l.a, xo))}$`, 'かけるのではなく、わるよ'], [`$b=${N(qneg(yo))}$`, '符号を、変域で見直そう'], [`$b=${N(xo)}$`, 'それは $x$ の値だよ']]) }),
  });
  return b.done({
    answer: hole === null ? `$a=${N(l.a)}$` : `$a=${N(l.a)}$、$b=${N(yo)}$`,
    check: `$y=${invMx(l)}$ なら、$x=${N(x[0])}$ のとき $y=${N(yAt(l, x[0]))}$、$x=${N(x[1])}$ のとき $y=${N(yAt(l, x[1]))}$。$y$ の変域 $${dom(N(y[0]), N(y[1]), [true, true], 'y')}$ と合っている！`,
    doneGoal: hole === null ? '比例定数が分かった！' : '$a$ と $b$ が分かった！',
  });
}
/** 1つの端だけで a が求まるわけ。もう一方の端の値は、このあとの問いで聞くので見せない */
function whyMulLite(l: Inv, x: Rat, y: Rat): Why {
  const p: P2 = [qnum(x), qnum(y)],
    g = invPlane([p], { h: 210, least: 8, leastY: 8 }),
    s = Math.sign(p[0]),
    r = Math.sqrt(Math.abs(qnum(l.a)));
  const f = (X: number): Scene => {
    const q: P2 = [X, qnum(l.a) / X],
      sc = g.scene([...g.hyper('f', qnum(l.a)), ...rectOn(g, 'r', q), dotp('p', q, { pen: 'e', r: 6 })], '曲線の上のどの点でも、軸とつくる長方形の広さは同じ');
    /* 目もりの数があると、もう一方の端が読めてしまう */
    return { ...sc, els: sc.els.filter((e) => !(e.k === 'txt' && /^ax/.test(e.id) && /^[-−\d.]+$/.test(e.v))) };
  };
  return why('1つの端だけで、aが求まるの？', '曲線の上の点は、どこでも $x×y=a$。だから、$x$ と $y$ の**両方が分かる点が1つ**あればよい。', [
    { lines: [ctr(`#b{x}×#c{y}=#d{a}`), ctr(`#b{${pMx(x, l.dec)}}×#c{${pMx(y, l.dec)}}=#d{${nOf(l, l.a)}}`)], note: `分かっている端の点 $${ptMx(x, y, l.dec)}$ で計算した` },
    { play: [p[0], s * r * 1.02, s * r * 0.8].map(f), note: '点が曲線の上を動いても、長方形の広さは変わらない', ms: 1000 },
  ]);
}
export const rrMod: Mod<Rr> = {
  kind: {
    k: 'rr',
    name: '変域から比例定数',
    group: '変域と見分け方',
    sub: 'xとyの変域が両方ある',
    form: '$y=[a/x]$ で、\nx の変域 {0} $≦x≦$ {1}\ny の変域 {2} $≦y≦$ {3}',
    f: ['x の変域の左の数', 'x の変域の右の数', 'y の変域の左の数', 'y の変域の右の数'].map((name) => ({ name, keys: ['frac' as const], ops: '-.', size: 's' as const })),
    ex: [vals('rr', [2, 6, 3, 9]), vals('rr', [3, 8, '', 8]), vals('rr', [1, 4, -12, -3]), vals('rr', [-6, -2, 2, ''])],
    note: '$y$ の変域で、分からない端が1つあるときは、空のままでよい（$b$ として求める）',
  },
  read(v) {
    const x = readEnds(v, 0, 'x', 100);
    const h = [2, 3].filter((i) => !v.f[i].length);
    if (h.length > 1) throw new UserError('y の変域の数が、両方とも空です。少なくとも1つは入れてください');
    const dec = isDec(...v.f);
    if (!h.length) {
      const y = readEnds(v, 2, 'y', 500),
        up = x[0].n > 0 !== y[0].n > 0;
      const a = up ? [qmul(x[0], y[0]), qmul(x[1], y[1])] : [qmul(x[0], y[1]), qmul(x[1], y[0])];
      if (!qeq(a[0], a[1])) throw new UserError(`この2つの変域に合う、反比例のグラフはありません。両はしの積が ${flat(nMx(a[0], dec))} と ${flat(nMx(a[1], dec))} で、そろわないからです。変域の数を見直してください`);
      return { k: 'rr', l: inv(a[0], dec), x, y, hole: null };
    }
    const hole: 0 | 1 = h[0] === 2 ? 0 : 1,
      known = rNum(v.f[hole ? 2 : 3], `y の変域の${hole ? '左' : '右'}の数`);
    if (!known.n) throw new UserError('反比例では、y が 0 になることはありません。0 でない数にしてください');
    checkSize('y の変域の数', known, 500, 6);
    /* 分かっている端（下か上か）と、グラフの向きから、組になる x を決める */
    const up = x[0].n > 0 !== known.n > 0,
      low = hole === 1,
      xk = low === up ? x[0] : x[1],
      xo = low === up ? x[1] : x[0];
    const a = qmul(xk, known),
      other = qdiv(a, xo);
    if (other.d > 12) throw new UserError('答えが、こまかい分数になります。もう少しきりのよい数にしてください');
    return { k: 'rr', l: inv(a, dec), x, y: low ? [known, other] : [other, known], hole };
  },
  text: (p) => `y＝a/x（${flatDom(nOf(p.l, p.x[0]), nOf(p.l, p.x[1]), [true, true], 'x')}、${flatDom(p.hole === 0 ? 'b' : nOf(p.l, p.y[0]), p.hole === 1 ? 'b' : nOf(p.l, p.y[1]), [true, true], 'y')}）の a${p.hole === null ? '' : ' と b'}`,
  ask: (p) => ({ text: `反比例 $y=[a/x]$ で、$x$ の変域が $${dom(nOf(p.l, p.x[0]), nOf(p.l, p.x[1]), [true, true], 'x')}$ のとき、$y$ の変域は $${dom(p.hole === 0 ? 'b' : nOf(p.l, p.y[0]), p.hole === 1 ? 'b' : nOf(p.l, p.y[1]), [true, true], 'y')}$ である。${p.hole === null ? '$a$ の値を求めよう。' : '$a$ と $b$ の値を求めよう。'}` }),
  start: (p) => (p.hole === null ? '比例定数 $a$ を求める' : '比例定数 $a$ と、$b$ の値を求める'),
  solve: solveRr,
};
