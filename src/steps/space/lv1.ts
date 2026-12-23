/* レベル1 いろいろな立体：
 *   sort 名前と、何面体か　　cnt 角柱・角錐の面・辺・頂点の数　　back 数から、何角柱かを求める
 *   poly 正多面体の数　　isreg 正多面体といえるか　　corner 頂点に集まる角（5種類しかないわけ）　　dual 面の中心を結ぶ */
import { UserError } from '../../core/step.ts';
import { coneEls, cylEls, edgeKey, prism, pyramid, rect, regular, view3, far3, type Solid } from '../../figure/solid.ts';
import { RAD } from '../../figure/geom.ts';
import { ang, angTxt } from '../../figure/scene.ts';
import { choose, quiz, steps, tsu, why, type Builder } from '../../kit/build.ts';
import { ctr, eq, say } from '../../kit/line.ts';
import type { Quiz, Why } from '../../kit/theme.ts';
import { chooseVal } from '../../kit/value.ts';
import { rInt, rOpt, vals } from '../../kit/vals.ts';
import { M, clamp, gon, intField, kanji, opt, reg, type Sub } from './base.ts';
import { REG, dualOf, edgesOf, hull, regName, type RegK } from './bodies.ts';
import { ballFit, dotp, fitPts, lerp, plainEls, poly, put, rotEls, spin, type El, type Fit, type P2, type P3, type Pen, type SHi, type Scene, type Shot } from './figs.ts';

const CAM = { yaw: 24, pitch: 22 };
const pillar = (n: number): Solid => prism(regular(n, 2), 2.9);
const spike = (n: number): Solid => pyramid(regular(n, 2.1), [0, 0, 3.4]);
const range = (n: number): number[] => Array.from({ length: n }, (_, i) => i);
const paint = (ks: readonly number[], p: Pen): Record<number, Pen> => Object.fromEntries(ks.map((k) => [k, p]));
const paintE = (ks: readonly string[], p: Pen): Record<string, Pen> => Object.fromEntries(ks.map((k) => [k, p]));
const camOf = (n: number): { yaw: number; pitch: number } => (n === 3 ? { yaw: 12, pitch: 22 } : n === 4 ? CAM : { yaw: 180 / n / 1.7, pitch: 24 });

/* ---- 共通の「なぜ？」 ---- */

/** 底面を動かすと柱、1点に集めると錐 */
function grow(n: number): Scene[] {
  const f = ballFit(pillar(n), 180, camOf(n));
  const lab = (els: El[], alt: string): Scene => put(f, els, alt);
  return [0.02, 0.35, 0.7, 1].map((t) => lab(plainEls('s', prism(regular(n, 2), 2.9 * t), { f: { 0: 'c', 1: 'c' } }, camOf(n)), `底面の${gon(n)}を、まっすぐ上に動かしているところ`)).concat([1, 0.6, 0.3, 0.02].map((k) => lab(plainEls('s', { v: [...regular(n, 2).map((p): P3 => [p[0], p[1], 0]), ...regular(n, 2).map((p): P3 => [p[0] * k, p[1] * k, 2.9])], f: pillar(n).f }, { f: { 0: 'c' } }, camOf(n)), '上の面が、だんだん小さくなって1点に集まるところ')));
}
const whyPillar = (n: number): Why =>
  why('角柱と角錐は、どこがちがうの？', '**角柱**は、同じ形の底面が**2つ**ある。**角錐**は、底面が**1つ**で、反対がわは1つの頂点に集まる。', [{ play: grow(n), note: '底面を上へ動かすと角柱。上の面を1点にちぢめると角錐になる' }], '角錐の側面は**三角形**、角柱の側面は**長方形**。側面が正三角形とはかぎらない。');
const whyFlat: Why = why(
  '多面体って、何のこと？',
  '**平らな面だけ**でかこまれた立体を**多面体**という。面の数で、四面体、五面体、… とよぶ。',
  [
    { fig: put(fitPts([[-5, -0.9], [5, 3.4]], 150, [14, 12, 20, 12]), [plainEls('p', prism(regular(3, 1.6).map((p): P2 => [p[0] - 3, p[1]]), 2.6), {}, { yaw: 0, pitch: 22 }), cylEls('c', 1.4, 2.6, { cam: { yaw: 0, pitch: 22 }, at: [3, 0, 0], side: { pen: 'e', fill: 0.25 } })], '三角柱と円柱。円柱の側面は曲がっている'), note: '左は平らな面だけ。右は、#e{側面が曲がっている}ので多面体ではない' },
  ],
  '円柱・円錐・球は、曲がった面があるので多面体ではない。',
);

/* ======== sort：立体の名前と、何面体か ======== */

interface S1 {
  k: string;
  n: number;
  t: 'p' | 'y' | 'cyl' | 'cone' | 'ball';
}
const SORT: Record<string, string> = { p3: '三角柱', p4: '四角柱', p5: '五角柱', p6: '六角柱', y3: '三角錐', y4: '四角錐', y5: '五角錐', y6: '六角錐', cyl: '円柱', cone: '円錐', ball: '球' };
const RC = { yaw: 0, pitch: 22 };
const RFIT = fitPts([[-2.6, -0.9], [2.6, 3.7]], 200, [12, 20, 14, 20]);
function sortFig(p: S1, step: 0 | 1 | 2 | 3): Scene {
  const alt = ['名前をあてる立体の見取図', '面が平らか、曲がっているかを調べた図', '底面に色をつけた図', '底面と側面に色をつけた図'][step];
  if (p.t === 'p' || p.t === 'y') {
    const s = p.t === 'p' ? pillar(p.n) : spike(p.n),
      nb = p.t === 'p' ? 2 : 1;
    const f = step === 1 ? paint(range(s.f.length), 'a') : step >= 2 ? { ...paint(range(nb), 'c'), ...(step === 3 ? paint(range(p.n).map((i) => i + nb), 'b') : {}) } : {};
    return put(ballFit(s, 200, camOf(p.n)), plainEls('s', s, { f, ff: step === 1 ? 0.16 : step === 3 ? 0.2 : 0.3 }, camOf(p.n)), alt);
  }
  const side = step === 1 || step === 3 ? { side: { pen: 'e' as Pen, fill: 0.26 } } : {},
    base = step === 2 ? { base: { pen: 'c' as Pen } } : {};
  if (p.t === 'ball') return put(RFIT, [step === 1 || step === 3 ? [poly('s-hi', range(48).map((i): P2 => [1.8 * Math.cos((i * 7.5) * RAD), 1.6 + 1.8 * Math.sin((i * 7.5) * RAD)]), { pen: 'e', fill: 0.26, line: false, enter: 'fade' })] : [], rotEls('s', { ball: { r: 1.8, z: 1.6 / Math.cos(22 * RAD) } }, 22)], alt);
  return put(RFIT, p.t === 'cyl' ? cylEls('s', 1.8, 2.9, { cam: RC, ...side, ...base, ...(step === 2 ? { top: { pen: 'c' } } : {}) }) : coneEls('s', 1.9, 3.6, { cam: RC, ...side, ...base }), alt);
}
const sort: Sub<S1> = {
  kind: {
    k: 'sort',
    name: '立体の名前',
    group: 'いろいろな立体',
    sub: '柱・錐・球の仲間分け、何面体か',
    form: '図の立体（{a}）の仲間分け。\n多面体なら、何面体？',
    f: [],
    o: [opt('立体', SORT)],
    ex: [vals('sort', [], ['p3']), vals('sort', [], ['cone']), vals('sort', [], ['y4']), vals('sort', [], ['p6'])],
  },
  read(v) {
    const k = rOpt(v, 0, Object.keys(SORT));
    const m = /^([py])(\d)$/.exec(k);
    return m ? { k, n: Number(m[2]), t: m[1] as 'p' | 'y' } : { k, n: 0, t: k as 'cyl' };
  },
  fig: (p) => sortFig(p, 0),
  text: (p) => `立体の名前と、何面体か（${SORT[p.k]}）`,
  ask: () => ({ text: '図の立体の名前は？ **多面体**なら、何面体かも答えよう。' }),
  start: () => '立体の名前と、何面体かを答える',
  solve(p) {
    const b = steps(),
      flat = p.n > 0,
      name = SORT[p.k];
    const s = p.t === 'p' ? pillar(p.n) : spike(p.n || 3);
    b.start([], { label: '問題の図', goal: '立体の名前と、何面体かを答える', desc: '見えない辺は、点線でかいてある。まず、面の形を1つずつ見ていこう', ...(flat ? spin('s', s, ballFit(s, 200, camOf(p.n)), {}, '名前をあてる立体の見取図', camOf(p.n)) : { fig: sortFig(p, 0) }) });
    const q1 = flat
      ? quiz('この立体の面は、どうなっている？', '平らな面だけ', [['曲がった面がある', '指でなぞるつもりで見てみよう。どの面も、机にぴったり置けるかな？']])
      : quiz('この立体の面は、どうなっている？', '曲がった面がある', [['平らな面だけ', '横を手でさわると、どんな感じかな？ まるくなっている所はない？']]);
    b.add(say(flat ? '面は、ぜんぶ**平ら** → **多面体**' : `#e{曲がった面}がある → 多面体では**ない**`), {
      label: '面を調べる',
      goal: '平らな面だけでできているかを調べる',
      desc: flat ? 'どの面も平らなので、**多面体**の仲間' : p.t === 'ball' ? '球は、どこも曲がった面でできている' : '底面は平らな円。でも、側面が曲がっている',
      fig: sortFig(p, 1),
      quiz: q1,
      why: whyFlat,
    });
    const ng = (['三角柱', '三角錐', '四角錐', '五角柱', '円柱', '円錐', '球', '六角錐'] as const).filter((x) => x !== name);
    const near = p.t === 'p' ? [SORT[`y${p.n}`], `${kanji(p.n + 2)}角柱`] : p.t === 'y' ? [SORT[`p${p.n}`], `${kanji(p.n + 1)}角錐`] : p.t === 'ball' ? ['円', '円柱'] : p.t === 'cyl' ? ['円錐', '四角柱'] : ['円柱', '三角錐'];
    const say1 = p.t === 'ball' ? 'どこから見ても円に見えるのは？ 平らな図形の名前ではなく、立体の名前で答えよう' : p.t === 'p' || p.t === 'cyl' ? '同じ形の底面が、上と下に2つあるよ。底面の形も見よう' : 'とがった頂点が1つあるよ。底面の形も見よう';
    b.add(say(p.t === 'ball' ? '底面がなく、どこから見ても円 → #c{**球**}' : flat ? `底面は#c{${gon(p.n)}}が${p.t === 'p' ? '2つ → **柱**' : '1つ、反対がわは頂点 → **錐**'}` : p.t === 'cyl' ? '底面は#c{円}が2つ → **柱**' : '底面は#c{円}が1つ、反対がわは頂点 → **錐**'), {
      label: '底面を見る',
      goal: '底面の形と数から、名前を決める',
      desc: p.t === 'ball' ? '底面も頂点もない。だから、柱でも錐でもなく**球**' : `底面が${flat ? gon(p.n) : '円'}で、${p.t === 'p' || p.t === 'cyl' ? '柱' : '錐'}の形。だから**${name}**`,
      fig: sortFig(p, 2),
      quiz: choose('この立体の名前は？', name, [...near, ...ng].map((x) => [x, say1] as [string, string])),
      why: whyPillar(p.n || 6),
    });
    if (!flat) {
      b.add(say(`**${name}**には曲がった面がある → 何面体とは、いわない`), {
        label: '何面体か答える',
        goal: '何面体といえるかを答える',
        desc: '「何面体」とよぶのは、**平らな面だけ**の立体のとき',
        fig: sortFig(p, 3),
        quiz: quiz('この立体は、何面体？', '何面体とは、いわない', [
          [p.t === 'cyl' ? '三面体' : p.t === 'cone' ? '二面体' : '一面体', '曲がった面も、1つと数えていないかな？'],
          ['多面体', '多面体は、平らな面だけでできた立体のことだよ'],
        ]),
        why: whyFlat,
      });
      return b.done({ answer: `**${name}**（多面体ではない）`, check: p.t === 'ball' ? '半円を、直径のまわりに1回転させてもできる。平らな所は、どこにもない' : `底面の${tsu(p.t === 'cyl' ? 2 : 1)}は平らでも、側面は転がすことができる曲がった面`, doneGoal: '立体の仲間分けができた' });
    }
    const nb = p.t === 'p' ? 2 : 1,
      F = p.n + nb;
    b.add(eq('面の数', `#c{${nb}}+#b{${p.n}}=${F}`), {
      label: '面の数を数える',
      goal: '底面と側面を数えて、何面体かを答える',
      desc: `#c{底面が ${nb}つ}、#b{側面が ${p.n}つ}。合わせて ${F}つなので**${kanji(F)}面体**`,
      fig: sortFig(p, 3),
      quiz: choose('この立体は、何面体？', `${kanji(F)}面体`, [
        [`${kanji(p.n)}面体`, '側面だけでなく、底面も数えたかな？'],
        nb === 2 && [`${kanji(p.n + 1)}面体`, '底面は、上と下に2つあるよ'],
        nb === 1 && [`${kanji(p.n + 2)}面体`, '錐の底面は、いくつあるかな？'],
        [`${kanji(p.t === 'p' ? 2 * p.n : p.n + 3)}面体`, '頂点の数ではなく、**面**の数を数えよう'],
      ]),
    });
    return b.done({ answer: `**${name}**（${kanji(F)}面体）`, check: `側面は、底面の辺1本に1つずつつく。底面の辺は ${p.n}本だから、側面は ${p.n}つで合っている`, doneGoal: '立体の仲間分けができた' });
  },
  make: (t) => vals('sort', [], [t.pick(Object.keys(SORT))]),
};

/* ======== cnt：角柱・角錐の、面・辺・頂点の数 ======== */

type Asked = 'all' | 'f' | 'e' | 'v';
interface C1 {
  n: number;
  py: boolean;
  a: Asked;
}
const DRAW = 12;
const nameOf = (n: number, py: boolean): string => `${n <= 100 ? kanji(n) : n}角${py ? '錐' : '柱'}`;
interface CountShow {
  /** 色をつける所 */
  f?: ('base' | 'side')[];
  e?: ('up' | 'low' | 'side')[];
  v?: ('up' | 'low')[];
}
function cntHi(n: number, py: boolean, c: CountShow): SHi {
  const low = range(n).map((i) => edgeKey(i, (i + 1) % n)),
    up = py ? [] : range(n).map((i) => edgeKey(n + i, n + ((i + 1) % n))),
    side = range(n).map((i) => (py ? edgeKey(i, n) : edgeKey(i, n + i)));
  return {
    f: { ...(c.f?.includes('base') ? (py ? { 0: 'c' as Pen } : { 0: 'c' as Pen, 1: 'c' as Pen }) : {}), ...(c.f?.includes('side') ? paint(range(n).map((i) => i + (py ? 1 : 2)), 'b') : {}) },
    e: { ...(c.e?.includes('low') ? paintE(low, 'c') : {}), ...(c.e?.includes('up') ? paintE(up, 'a') : {}), ...(c.e?.includes('side') ? paintE(side, 'b') : {}) },
    v: { ...(c.v?.includes('low') ? paint(range(n), 'c') : {}), ...(c.v?.includes('up') ? (py ? { [n]: 'a' as Pen } : paint(range(n).map((i) => n + i), 'a')) : {}) },
  };
}
function cntFig(n: number, py: boolean, c: CountShow, alt: string): Scene {
  const m = Math.min(n, DRAW),
    s = py ? spike(m) : pillar(m);
  return put(ballFit(s, 200, camOf(m)), plainEls('s', s, cntHi(m, py, c), camOf(m)), alt);
}
const FN = (n: number, py: boolean): number => (py ? n + 1 : n + 2);
const EN = (n: number, py: boolean): number => (py ? 2 * n : 3 * n);
const VN = (n: number, py: boolean): number => (py ? n + 1 : 2 * n);

function countFaces(b: Builder, n: number, py: boolean): void {
  const N = nameOf(n, py),
    nb = py ? 1 : 2,
    F = FN(n, py);
  b.group({
    label: '面を数える',
    goal: `${N}の面の数を求める`,
    desc: `#c{底面 ${nb}つ}と、#b{側面 ${tsu(n)}}で、面は ${tsu(F)}`,
    quiz: chooseVal(`${N}の面の数は？`, `$${F}$`, [
      [`$${n}$`, '側面だけになっていないかな？ 底面も面だよ'],
      py ? [`$${n + 2}$`, '角錐の底面は、いくつあるかな？'] : [`$${n + 1}$`, '角柱の底面は、上と下に2つあるよ'],
      [`$${py ? 2 * n : 2 * n}$`, '底面の辺1本に、側面は1つだけつくよ'],
    ]),
  });
  b.step(eq('底面', `#c{${nb}}`), { label: '底面を数える', desc: py ? `角錐の底面は、下の${gon(n)}の#c{1つ}だけ` : `角柱の底面は、上と下の合同な${gon(n)}で#c{2つ}`, fig: cntFig(n, py, { f: ['base'] }, `${N}の底面に色をつけた図`) });
  b.step(eq('側面', `#b{${n}}`), { label: '側面を数える', desc: `側面は、底面の辺1本に1つずつ。底面の辺は ${n}本だから#b{${tsu(n)}}`, fig: cntFig(n, py, { f: ['base', 'side'] }, `${N}の底面と側面に色をつけた図`), why: whyPillar(Math.min(n, 6)) });
  b.step(eq('面', `#c{${nb}}+#b{${n}}=${F}`), { label: 'たす', desc: `面は ${tsu(F)}。だから、${N}は**${F <= 100 ? kanji(F) : F}面体**` });
}
function countEdges(b: Builder, n: number, py: boolean): void {
  const N = nameOf(n, py),
    E = EN(n, py);
  b.group({
    label: '辺を数える',
    goal: `${N}の辺の数を求める`,
    desc: py ? `底面のまわり ${n}本と、頂点に集まる ${n}本で、辺は ${E}本` : `下 ${n}本、上 ${n}本、たて ${n}本で、辺は ${E}本`,
    quiz: chooseVal(`${N}の辺の数は？`, `$${E}$`, [
      py ? [`$${3 * n}$`, '角錐には、上の底面はないよ'] : [`$${2 * n}$`, '上と下のほかに、たての辺もあるよ'],
      [`$${n}$`, '底面1つ分のまわりだけになっていないかな？'],
      [`$${py ? n + 1 : 4 * n}$`, py ? '頂点の数ではなく、**辺**の数を数えよう' : '側面のたての辺は、となりの側面といっしょに使っているよ'],
    ]),
  });
  if (py) {
    b.step(eq('底面のまわり', `#c{${n}}`), { label: '底面のまわり', desc: `底面の${gon(n)}に、辺が #c{${n}本}`, fig: cntFig(n, py, { e: ['low'] }, `${N}の底面の辺に色をつけた図`) });
    b.step(eq('頂点に集まる辺', `#b{${n}}`), { label: '頂点に集まる辺', desc: `底面の ${n}個の角から、上の頂点へ1本ずつ。#b{${n}本}`, fig: cntFig(n, py, { e: ['low', 'side'] }, `${N}の辺ぜんぶに色をつけた図`), why: whyEdge(n, py) });
    b.step(eq('辺', `#c{${n}}+#b{${n}}=${E}`), { label: 'たす', desc: `辺は、${n}本が2組で ${E}本` });
    return;
  }
  b.step(eq('上と下の底面', `#c{${n}}+#a{${n}}`), { label: '底面のまわり', desc: `${gon(n)}が2つあるので、#c{下に ${n}本}、#a{上に ${n}本}`, fig: cntFig(n, py, { e: ['low', 'up'] }, `${N}の上と下の底面の辺に色をつけた図`) });
  b.step(eq('たての辺', `#b{${n}}`), { label: 'たての辺', desc: `上と下の角を、1つずつ結ぶ。#b{${n}本}`, fig: cntFig(n, py, { e: ['low', 'up', 'side'] }, `${N}の辺ぜんぶに色をつけた図`), why: whyEdge(n, py) });
  b.step(eq('辺', `#c{${n}}+#a{${n}}+#b{${n}}=${E}`), { label: 'たす', desc: `辺は、${n}本が3組で ${E}本` });
}
function countVerts(b: Builder, n: number, py: boolean): void {
  const N = nameOf(n, py),
    V = VN(n, py);
  b.group({
    label: '頂点を数える',
    goal: `${N}の頂点の数を求める`,
    desc: py ? `底面の角が ${tsu(n)}、上の頂点が 1つ。合わせて ${tsu(V)}` : `下の底面に ${tsu(n)}、上の底面に ${tsu(n)}。合わせて ${tsu(V)}`,
    quiz: chooseVal(`${N}の頂点の数は？`, `$${V}$`, [
      [`$${n}$`, py ? 'とがった先の頂点も、わすれずに数えよう' : '底面は2つあるよ。もう1つの底面の角も数えよう'],
      py ? [`$${2 * n}$`, '上は、1点に集まっているよ'] : [`$${3 * n}$`, 'それは辺の数だよ。角の点を数えよう'],
      [`$${n + 2}$`, py ? 'とがった先の頂点は、1つだけだよ' : 'それは面の数だよ。角の点を数えよう'],
    ]),
  });
  b.step(eq('下の底面', `#c{${n}}`), { label: '下の底面の頂点', desc: `底面の${gon(n)}に、頂点が#c{${tsu(n)}}`, fig: cntFig(n, py, { v: ['low'] }, `${N}の下の底面の頂点に印をつけた図`) });
  b.step(eq('頂点', py ? `#c{${n}}+#a{1}=${V}` : `#c{${n}}+#a{${n}}=${V}`), { label: 'ぜんぶの頂点', desc: py ? `とがった先に#a{1つ}。合わせて ${tsu(V)}` : `上の底面にも#a{${tsu(n)}}。合わせて ${tsu(V)}`, fig: cntFig(n, py, { v: ['low', 'up'] }, `${N}の頂点ぜんぶに印をつけた図`), why: whyVert(n, py) });
}
const whyEdge = (n: number, py: boolean): Why => {
  const m = Math.min(n, DRAW);
  return why('数え落とさないためには、どうするの？', '**底面のまわり**と、**底面と底面（頂点）をつなぐ辺**に分けて数える。どちらも、底面の角の数と同じ本数ずつになる。', [{ play: [{}, { e: ['low'] }, ...(py ? [] : [{ e: ['low', 'up'] } as CountShow]), { e: ['low', 'up', 'side'] }].map((c) => cntFig(m, py, c as CountShow, `${nameOf(m, py)}の辺を、組ごとに数えているところ`)), note: py ? `$#c{${m}}$ 本と $#b{${m}}$ 本の2組` : `$#c{${m}}$ 本、$#a{${m}}$ 本、$#b{${m}}$ 本の3組` }]);
};
const whyVert = (n: number, py: boolean): Why => {
  const m = Math.min(n, DRAW);
  return why('頂点は、底面だけ見ればいいの？', py ? '角錐の頂点は、**底面の角**と、**とがった先の1つ**。' : '角柱の頂点は、ぜんぶ**2つの底面の角**にある。側面の途中には、頂点はない。', [{ play: [{}, { v: ['low'] }, { v: ['low', 'up'] }].map((c) => cntFig(m, py, c as CountShow, `${nameOf(m, py)}の頂点を数えているところ`)), note: py ? `下に ${tsu(m)}、上に 1つ` : `下に ${tsu(m)}、上に ${tsu(m)}` }]);
};
const ASKED: Record<Asked, string> = { all: '面・辺・頂点の数', f: '面の数', e: '辺の数', v: '頂点の数' };
const cnt: Sub<C1> = {
  kind: {
    k: 'cnt',
    name: '角柱・角錐の数',
    group: 'いろいろな立体',
    sub: '面・辺・頂点の数を求める',
    form: '{0} 角{a}の {b}',
    f: [intField('角の数')],
    o: [opt('立体', { p: '柱', y: '錐' }), opt('求めるもの', ASKED)],
    ex: [vals('cnt', [5], ['p', 'all']), vals('cnt', [6], ['y', 'e']), vals('cnt', [8], ['p', 'e']), vals('cnt', [4], ['y', 'all'])],
    note: '三角柱なら 3 と入れる',
  },
  read(v) {
    const n = rInt(v.f[0], '角の数');
    if (n < 3) throw new UserError('角の数は、3 以上にしてください（いちばん少ないのは、三角柱・三角錐です）');
    if (n > 100) throw new UserError('角の数は、100 までにしてください');
    return { n, py: rOpt(v, 0, ['p', 'y']) === 'y', a: rOpt(v, 1, ['all', 'f', 'e', 'v']) };
  },
  fig: (p) => cntFig(p.n, p.py, {}, `${nameOf(p.n, p.py)}の見取図`),
  text: (p) => `${nameOf(p.n, p.py)}の${ASKED[p.a]}`,
  ask: (p) => ({ text: `**${nameOf(p.n, p.py)}**の${p.a === 'all' ? '、面・辺・頂点の数' : ASKED[p.a]}は？` }),
  start: (p) => `${nameOf(p.n, p.py)}の${ASKED[p.a]}を求める`,
  solve(p) {
    const { n, py, a } = p,
      b = steps(),
      N = nameOf(n, py),
      m = Math.min(n, DRAW),
      s = py ? spike(m) : pillar(m);
    b.start([], { label: '問題の図', goal: `${N}の${ASKED[a]}を求める`, desc: n > DRAW ? `角の数が多いので、図は${DRAW}角${py ? '錐' : '柱'}でかいてある。考え方は同じ` : '見えない所もあるので、1つずつ指でさして数えるより、**組に分けて**考えよう', ...spin('s', s, ballFit(s, 200, camOf(m)), {}, `${N}の見取図`, camOf(m)) });
    b.add(eq('底面', `#c{"${gon(n)}"}`), {
      label: '底面の形を見る',
      goal: '底面の形から、辺と角の数を知る',
      desc: `${N}の底面は#c{${gon(n)}}。辺が ${n}本、角が ${tsu(n)}`,
      fig: cntFig(n, py, { f: ['base'] }, `${N}の底面に色をつけた図`),
      quiz: choose(`${N}の底面の形は？`, gon(n), [
        [py ? '三角形' : '長方形', `それは**側面**の形だよ。名前の「${n <= 100 ? kanji(n) : n}角」は、何を表しているかな？`],
        [gon(n + (py ? 1 : 2)), 'それは面の数だよ。名前をよく見よう'],
        [gon(n > 3 ? n - 1 : n + 1), '立体の名前は、底面の形でついているよ'],
      ]),
      why: whyPillar(Math.min(n, 6)),
    });
    if (a === 'all' || a === 'f') countFaces(b, n, py);
    if (a === 'all' || a === 'e') countEdges(b, n, py);
    if (a === 'all' || a === 'v') countVerts(b, n, py);
    const [F, E, V] = [FN(n, py), EN(n, py), VN(n, py)];
    const chk = `面 ${F}、頂点 ${V}、辺 ${E} で、${M(`${F}+${V}-${E}=2`)}。へこみのない多面体では、いつも 2 になる`;
    return b.done({ answer: a === 'all' ? `面 $${F}$、辺 $${E}$、頂点 $${V}$` : `$${a === 'f' ? F : a === 'e' ? E : V}$`, check: chk, doneGoal: '組に分けて数えられた' });
  },
  make: (t) => vals('cnt', [t.ri(3, 10)], [t.pick(['p', 'y']), t.pick(['all', 'all', 'f', 'e', 'v'])]),
};

/* ======== back：数から、何角柱・何角錐かを求める ======== */

interface B1 {
  N: number;
  n: number;
  py: boolean;
  a: 'f' | 'e' | 'v';
}
const WHAT = { f: '面', e: '辺', v: '頂点' };
const exprOf = (a: B1['a'], py: boolean): string => (a === 'f' ? (py ? 'n+1' : 'n+2') : a === 'e' ? (py ? '2n' : '3n') : py ? 'n+1' : '2n');
const back: Sub<B1> = {
  kind: {
    k: 'back',
    name: '数から立体を求める',
    group: 'いろいろな立体',
    sub: '辺が 15本の角柱は、何角柱？',
    form: '{a}の数が {0} の角{b}は、\n底面が何角形？',
    f: [intField('数')],
    o: [opt('数えたもの', { e: '辺', f: '面', v: '頂点' }), opt('立体', { p: '柱', y: '錐' })],
    ex: [vals('back', [15], ['e', 'p']), vals('back', [8], ['f', 'y']), vals('back', [12], ['v', 'p'])],
  },
  read(v) {
    const N = rInt(v.f[0], '数', { pos: true }),
      a = rOpt(v, 0, ['e', 'f', 'v']),
      py = rOpt(v, 1, ['p', 'y']) === 'y',
      nm = py ? '角錐' : '角柱';
    if (N > 300) throw new UserError('数は、300 までにしてください');
    const least = a === 'f' ? FN(3, py) : a === 'e' ? EN(3, py) : VN(3, py);
    if (N < least) throw new UserError(`${nm}の${WHAT[a]}は、いちばん少なくて ${least}（三${nm}のとき）です。${least} 以上の数にしてください`);
    const k = a === 'e' ? (py ? 2 : 3) : a === 'v' && !py ? 2 : 1;
    if (N % k) throw new UserError(`${nm}の${WHAT[a]}の数は、いつも ${k} の倍数になります（同じ数が ${k}組あるため）。${k} でわりきれる数にしてください`);
    const n = k > 1 ? N / k : N - (a === 'f' && !py ? 2 : 1);
    if (n > 100) throw new UserError('大きすぎて、図や名前にできません。もっと小さい数にしてください');
    return { N, n, py, a };
  },
  fig: (p) => cntFig(p.py ? 6 : 6, p.py, {}, `${p.py ? '角錐' : '角柱'}の見取図（角の数は、まだ分からない）`),
  text: (p) => `${WHAT[p.a]}の数が ${p.N} の角${p.py ? '錐' : '柱'}は、何角${p.py ? '錐' : '柱'}？`,
  ask: (p) => ({ text: `${WHAT[p.a]}の数が**${p.N}**の角${p.py ? '錐' : '柱'}がある。何角${p.py ? '錐' : '柱'}？` }),
  start: (p) => `何角${p.py ? '錐' : '柱'}かを求める`,
  solve(p) {
    const { N, n, py, a } = p,
      b = steps(),
      w = WHAT[a],
      nm = py ? '錐' : '柱',
      ex = exprOf(a, py);
    b.start(eq(`${w}の数`, `${N}`), { label: '分かっていること', goal: `何角${nm}かを求める`, desc: `図は、見本の六角${nm}。ほんとうの角の数は、まだ分からない`, fig: this.fig(p) });
    b.add(eq('底面の角の数', '#c{n}'), { label: '角の数を n とおく', goal: '分からない角の数を、文字で表す', desc: `底面が $#c{n}$ 角形の、角${nm}と考える`, fig: cntFig(6, py, { f: ['base'] }, `見本の六角${nm}の底面に色をつけた図`) });
    const show: CountShow = a === 'f' ? { f: ['base', 'side'] } : a === 'e' ? { e: ['low', 'up', 'side'] } : { v: ['low', 'up'] };
    const how = a === 'f' ? (py ? '底面 1つと、側面 $n$' : '底面 2つと、側面 $n$') : a === 'e' ? (py ? '底面のまわりに $n$ 本、頂点に集まる辺が $n$ 本' : '下に $n$ 本、上に $n$ 本、たてに $n$ 本') : py ? '底面に $n$、とがった先に 1' : '下の底面に $n$、上の底面に $n$';
    b.add(eq(`${w}の数`, ex), {
      label: `${w}の数を式にする`,
      goal: `${w}の数を、n を使って表す`,
      desc: `${how}。だから ${M(ex)}`,
      fig: cntFig(6, py, show, `見本の六角${nm}の${w}に色をつけた図`),
      quiz: choose(`底面が $n$ 角形のとき、${w}の数は？`, M(ex), [
        ...(['n', 'n+1', 'n+2', '2n', '3n'] as const)
          .filter((x) => x !== ex)
          .sort((x, y) => Number(y === exprOf(a, !py)) - Number(x === exprOf(a, !py)))
          .map((x) => [M(x), x === exprOf(a, !py) ? `それは、角${py ? '柱' : '錐'}のときだよ` : `見本の図で、色のついた${w}を組に分けて数えよう`] as [string, string]),
      ]),
      why: a === 'e' ? whyEdge(6, py) : a === 'v' ? whyVert(6, py) : whyPillar(6),
    });
    b.add(eq(ex, `${N}`), { label: '式を立てる', goal: `${w}の数が ${N} になる n をさがす`, desc: `${w}の数は ${N}。だから ${M(`${ex}=${N}`)}` });
    const mul = /^\d/.test(ex) ? Number(ex[0]) : 0,
      add = mul ? 0 : Number(ex.slice(2));
    b.add(eq('n', `${n}`), {
      label: 'n を求める',
      goal: '方程式を解いて、角の数を求める',
      desc: mul ? `両辺を ${mul} でわる。${M(`${N}÷${mul}=${n}`)}` : `${add} を移項する。${M(`${N}-${add}=${n}`)}`,
      fig: cntFig(n, py, show, `${nameOf(n, py)}の${w}に色をつけた図`),
      quiz: choose('この立体の名前は？', nameOf(n, py), [
        N <= 100 && [nameOf(N, py), `${N} は${w}の数。底面の角の数ではないよ`],
        mul ? n * mul + 0 > 0 && n > 5 && [nameOf(n - 2, py), 'わり算を、もう一度たしかめよう'] : [nameOf(N + add, py), '移項すると、符号が変わるよ'],
        a === 'f' && [nameOf(py ? N - 2 : N - 1, py), `角${nm}の底面は、いくつあるかな？`],
        a !== 'f' && mul === 3 && N % 2 === 0 && N / 2 <= 100 && [nameOf(N / 2, py), '辺は、上・下・たての**3組**あるよ'],
        mul === 2 && N % 3 === 0 && N / 3 >= 3 && [nameOf(N / 3, py), '組の数を、もう一度数えよう'],
        [nameOf(n + 1, py), 'たしかめに、もう一度数を求めてみよう'],
      ]),
      why: why('答えは、どうやって確かめるの？', `求めた${nameOf(n, py)}で、${w}の数をもう一度数えて、${N} になればよい。`, [{ lines: [eq(`${w}の数`, ex.replace(/(\d?)n/, (_, k: string) => (k ? `${k}×${n}` : `${n}`))), eq('', `${N}`)] }]),
    });
    return b.done({ answer: `**${nameOf(n, py)}**`, check: `${nameOf(n, py)}の面は ${FN(n, py)}、辺は ${EN(n, py)}、頂点は ${VN(n, py)}。${w}の数が ${N} で合っている`, doneGoal: '数から立体が分かった' });
  },
  make(t) {
    const a = t.pick(['e', 'e', 'f', 'v'] as const),
      py = t.chance(0.45),
      n = t.ri(3, 12);
    return vals('back', [a === 'f' ? FN(n, py) : a === 'e' ? EN(n, py) : VN(n, py)], [a, py ? 'y' : 'p']);
  },
};

/* ======== poly：正多面体の数 ======== */

const RCAM = { yaw: 18, pitch: 18 };
const regFig = (k: RegK, hi: SHi, alt: string): Scene => put(ballFit(REG[k].s, 200, RCAM), plainEls('s', REG[k].s, hi, RCAM), alt);
/** 手前に見える面をえらぶ */
/** 面 i の、見えている広さ（うしろ向きなら負） */
const seeArea = (s: Solid, i: number): number => {
  const a = s.f[i].map((k) => view3(s.v[k], RCAM));
  return a.reduce((x, p, j) => x + p[0] * a[(j + 1) % a.length][1] - p[1] * a[(j + 1) % a.length][0], 0);
};
function frontFace(s: Solid): number {
  let best = 0,
    z = -1e9;
  s.f.forEach((_, i) => {
    const A = seeArea(s, i);
    if (A > z + 1e-6) (z = A), (best = i);
  });
  return best;
}
const faceEdges = (s: Solid, f: number): string[] => s.f[f].map((a, i) => edgeKey(a, s.f[f][(i + 1) % s.f[f].length]));
/** 2つの面をはなしておいて、くっつける（1本の辺を、2つの面がいっしょに使っている） */
function join(side: number, t: number): Scene {
  const A = regular(side, 1.5),
    h = Math.abs(Math.min(...A.map((p) => p[1]))),
    g = 0.9 * (1 - t);
  const up = A.map((p): P2 => [p[0], p[1] + h + g / 2]),
    dn = A.map((p): P2 => [p[0], -(p[1] + h) - g / 2]);
  const lo = up.filter((p) => p[1] < g / 2 + 1e-6),
    hi = dn.filter((p) => p[1] > -g / 2 - 1e-6);
  return put(fitPts([[-3.4, -3.3], [3.4, 3.3]], 170, [8, 10, 8, 10]), [poly('u', up, { pen: 'a', fill: 0.18 }), poly('d', dn, { pen: 'c', fill: 0.18 }), ...[lo, hi].map((l, i) => poly(`e${i}`, l, { open: true, pen: 'e', w: 4 }))], t < 1 ? '2つの面が、はなれている図' : '2つの面が、1本の辺でくっついた図');
}
interface R1 {
  k: RegK;
  a: 'all' | 'e' | 'v';
}
const REGOPT: Record<RegK, string> = { r4: '正四面体', r6: '正六面体（立方体）', r8: '正八面体', r12: '正十二面体', r20: '正二十面体' };
const RK = Object.keys(REGOPT) as RegK[];
const whyFive: Why = why(
  '正多面体は、なぜ5種類しかないの？',
  '1つの頂点に集まる角の和が**360° より小さく**ないと、立体の角にならない。',
  [
    { play: [3, 4, 5, 6].map((k) => cornerFig(3, k, 0)), note: '正三角形は 3つ・4つ・5つまで。6つでは $60°×6=360°$ で、平らになる' },
    { text: '正方形は 3つまで（$90°×4=360°$）。正五角形も 3つまで（$108°×4=432°$）。正六角形は、3つで $120°×3=360°$。だから、もう作れない。' },
    { text: '**正三角形**の 3・4・5、**正方形**の 3、**正五角形**の 3。合わせて**5種類**。' },
  ],
  '正六角形でも作れる、と思いやすい。3つ集めただけで平らになってしまう。',
);
const poly5: Sub<R1> = {
  kind: {
    k: 'poly',
    name: '正多面体の数',
    group: '正多面体',
    sub: '面の形から、辺・頂点の数を出す',
    form: '{a}の {b}',
    f: [],
    o: [opt('正多面体', REGOPT), opt('求めるもの', { all: '辺と頂点の数', e: '辺の数', v: '頂点の数' })],
    ex: [vals('poly', [], ['r8', 'all']), vals('poly', [], ['r12', 'e']), vals('poly', [], ['r20', 'v']), vals('poly', [], ['r4', 'all']), vals('poly', [], ['r6', 'all'])],
  },
  read: (v) => ({ k: rOpt(v, 0, RK), a: rOpt(v, 1, ['all', 'e', 'v']) }),
  fig: (p) => regFig(p.k, {}, `${REG[p.k].name}の見取図`),
  text: (p) => `${regName(REG[p.k])}の${p.a === 'all' ? '辺と頂点' : p.a === 'e' ? '辺' : '頂点'}の数`,
  ask: (p) => ({ text: `**${REG[p.k].name}**の${p.a === 'all' ? '、辺と頂点の数' : p.a === 'e' ? '辺の数' : '頂点の数'}を、計算で求めよう。` }),
  start: (p) => `${regName(REG[p.k])}の${p.a === 'all' ? '辺と頂点' : p.a === 'e' ? '辺' : '頂点'}の数を求める`,
  solve(p) {
    const r = REG[p.k],
      b = steps(),
      N = regName(r),
      s = r.s,
      ff = frontFace(s),
      all = r.F * r.side,
      sh = reg(r.side);
    const fe = faceEdges(s, ff);
    b.start([], { label: '問題の図', goal: this.start(p), desc: '**正多面体**は、どの面も合同な正多角形で、どの頂点にも同じ数の面が集まる立体（へこみのないもの）', ...spin('s', s, ballFit(s, 200, RCAM), {}, `${r.name}の見取図`, RCAM), why: whyFive });
    b.add([eq('面の形', `#b{"${sh}"}`), eq('面の数', `${r.F}`)], {
      label: '面の形と数を見る',
      goal: '面の形と、面の数をたしかめる',
      desc: `名前のとおり、面は ${tsu(r.F)}。1つの面は#b{${sh}}`,
      fig: regFig(p.k, { f: { [ff]: 'b' }, ff: 0.4 }, `${r.name}の1つの面に色をつけた図`),
      quiz: choose(`${N}の、1つの面の形は？`, sh, [
        ['正三角形', '図の、手前の面をよく見よう。角はいくつある？'],
        ['正方形', '図の、手前の面をよく見よう。角はいくつある？'],
        ['正五角形', '図の、手前の面をよく見よう。角はいくつある？'],
        ['正六角形', '図の、手前の面をよく見よう。角はいくつある？'],
      ]),
    });
    if (p.a !== 'v') {
      b.group({
        label: '辺の数を求める',
        goal: 'ばらばらの面で数えてから、重なりをなおす',
        desc: `${M(`${r.side}×${r.F}÷2=${r.E}`)}。辺は ${r.E}本`,
        quiz: chooseVal(`${N}の辺の数は？`, `$${r.E}$`, [
          [`$${all}$`, '1本の辺を、2つの面がいっしょに使っているよ。2回数えていないかな？'],
          [`$${all / r.per}$`, 'それは頂点の数だよ。1本の辺に集まる面は、いくつかな？'],
          [`$${r.F + r.side}$`, `1つの面に辺が ${r.side}本。面は ${tsu(r.F)}あるよ`],
        ]),
      });
      b.step(eq('ばらばらの面の辺', `#b{${r.side}}×${r.F}=${all}`), { label: 'ばらばらで数える', desc: `1つの面に、辺は #b{${r.side}本}。面が ${tsu(r.F)}あるので ${all}本`, fig: regFig(p.k, { f: { [ff]: 'b' }, e: paintE(fe, 'b') }, `${r.name}の1つの面の辺に色をつけた図`) });
      /* 両がわの面が、どちらも手前によく見える辺をえらぶ */
      const sides = (e: string): number[] => s.f.map((_, i) => i).filter((i) => faceEdges(s, i).includes(e));
      const show = (e: string): number => Math.min(...sides(e).map((i) => seeArea(s, i)));
      const e0 = [...new Set(s.f.flatMap((_, i) => faceEdges(s, i)))].reduce((x, e) => (show(e) > show(x) + 1e-6 ? e : x), fe[0]),
        two = sides(e0);
      b.step(eq('辺', `${all}÷2=${r.E}`), {
        label: '2 でわる',
        desc: `#e{1本の辺}を、となりあう**2つの面**がいっしょに使っている。だから 2 でわって ${r.E}本`,
        fig: regFig(p.k, { f: { [two[0]]: 'b', [two[1]]: 'c' }, e: { [e0]: 'e' }, hot: [e0] }, `${r.name}で、1本の辺を2つの面がいっしょに使っている図`),
        why: why('なぜ、2 でわるの？', '面をくっつけると、2つの辺が**重なって1本**になる。だから、ばらばらに数えた数の半分。', [{ play: [0, 0, 1, 1].map((t) => join(r.side, t)), note: 'はなれているときは #e{2本}。くっつけると #e{1本}' }], '頂点は、2 でわるのではない。1つの頂点には、もっと多くの面が集まっている。'),
      });
    }
    if (p.a !== 'e') {
      const vis = [...range(s.v.length)].sort((x, y) => {
        const c = s.f[ff];
        return Number(c.includes(y)) - Number(c.includes(x));
      })[0];
      const fs = s.f.map((f, i) => (f.includes(vis) ? i : -1)).filter((i) => i >= 0);
      const mix = Object.fromEntries(fs.map((f, i) => [f, (['b', 'c', 'a', 'd', 'g'] as const)[i % 5]])) as Record<number, Pen>;
      b.group({
        label: '頂点の数を求める',
        goal: '1つの頂点に集まる面の数でわる',
        desc: `${M(`${r.side}×${r.F}÷${r.per}=${r.V}`)}。頂点は ${r.V}`,
        quiz: chooseVal(`${N}の頂点の数は？`, `$${r.V}$`, [
          [`$${all}$`, '1つの頂点を、集まった面の数だけ、重ねて数えていないかな？'],
          [`$${r.E}$`, '2 でわるのは辺のとき。頂点には、いくつの面が集まっているかな？'],
          [`$${r.F}$`, 'それは面の数だよ'],
          [`$${all / (r.per + 1)}$`, '集まっている面の数を、図でもう一度数えよう'],
        ].filter((x) => Number.isInteger(Number(x[0].slice(1, -1)))) as [string, string][]),
      });
      b.step(eq('ばらばらの面の角', `#b{${r.side}}×${r.F}=${all}`), { label: 'ばらばらで数える', desc: `1つの面に、角は ${tsu(r.side)}。面が ${tsu(r.F)}あるので ${tsu(all)}`, fig: regFig(p.k, { f: { [ff]: 'b' }, v: paint(s.f[ff], 'b') }, `${r.name}の1つの面の角に印をつけた図`) });
      b.step(eq('1つの頂点に集まる面', `#e{${r.per}}`), { label: '集まる面を数える', desc: `#e{1つの頂点}のまわりに、面が ${tsu(r.per)}集まっている`, fig: regFig(p.k, { f: mix, v: { [vis]: 'e' }, ff: 0.3 }, `${r.name}の1つの頂点に集まる面に色をつけた図`) });
      b.step(eq('頂点', `${all}÷#e{${r.per}}=${r.V}`), {
        label: `${r.per} でわる`,
        desc: `ばらばらの角が ${tsu(r.per)}ずつ重なって、1つの頂点になる。頂点は ${tsu(r.V)}`,
        fig: regFig(p.k, { v: paint(range(r.V), 'e') }, `${r.name}の頂点ぜんぶに印をつけた図`),
        /* 辺は 2 でわり、頂点は集まる面の数でわる。ここを取りちがえやすいので、角が重なるようすを見せる */
        why: why(`なぜ、${r.per} でわるの？`, `1つの頂点には、面の角が ${tsu(r.per)}集まっている。面ごとに数えると、同じ頂点を **${r.per}回**数えたことになる。`, [
          { play: fs.map((_, i) => regFig(p.k, { f: Object.fromEntries(fs.slice(0, i + 1).map((g) => [g, mix[g]])) as Record<number, Pen>, v: { [vis]: 'e' }, ff: 0.3 }, `${r.name}の1つの頂点に集まる面を、${i + 1}つめまで数えた図`)), note: `面を1つずつ数えても、頂点は、いつも同じ #e{赤い点}`, ms: 700 },
          { lines: [eq('数えた角', `${all}`), eq('頂点', `${all}÷${r.per}=${r.V}`)], note: `${r.per}回ずつ数えたので、${r.per} でわると、本当の数になる` },
        ], '2 でわるのは、辺のとき。頂点は「集まる面の数」でわる。'),
      });
    }
    return b.done({ answer: p.a === 'all' ? `辺 $${r.E}$、頂点 $${r.V}$` : `$${p.a === 'e' ? r.E : r.V}$`, check: `面 ${r.F}、頂点 ${r.V}、辺 ${r.E} で、${M(`${r.F}+${r.V}-${r.E}=2`)}。へこみのない多面体では、いつも 2 になる`, doneGoal: '正多面体の数が求められた' });
  },
  make: (t) => vals('poly', [], [t.pick(RK), t.pick(['all', 'all', 'e', 'v'])]),
};

/* ======== isreg：正多面体といえるか ======== */

interface IR {
  name: string;
  s: Solid;
  /** 面の形（ことば） */
  face: string;
  same: boolean;
  /** 面の形が2種類のとき、2つめの形の面 */
  odd: number[];
}
const h3 = Math.sqrt(3);
const ISREG: Record<string, IR> = {
  bi: { name: '正三角形6枚でできた立体', s: hull([...regular(3, 1.9).map((p): P3 => [p[0], p[1], 0]), [0, 0, 1.9 * Math.SQRT2], [0, 0, -1.9 * Math.SQRT2]]), face: '正三角形', same: true, odd: [] },
  r6: { name: '立方体', s: REG.r6.s, face: '正方形', same: true, odd: [] },
  box: { name: '細長い正四角柱', s: prism(rect(1.9, 1.9), 3.4), face: '正方形と長方形', same: false, odd: [2, 3, 4, 5] },
  py: { name: '側面が正三角形の正四角錐', s: pyramid(regular(4, 2.2), [0, 0, 2.2]), face: '正方形と正三角形', same: false, odd: [0] },
  tp: { name: '側面が正方形の正三角柱', s: prism(regular(3, 1.7), 1.7 * h3), face: '正三角形と正方形', same: false, odd: [0, 1] },
  r8: { name: '正三角形8枚でできた立体', s: REG.r8.s, face: '正三角形', same: true, odd: [] },
  r4: { name: '正三角形4枚でできた立体', s: REG.r4.s, face: '正三角形', same: true, odd: [] },
};
/** 正三角形10枚の立体。「なぜ？」の例が、出ている問題と同じ立体（＝答え）にならないように使う */
const BI5: IR = { name: '正三角形10枚でできた立体', s: hull([...regular(5, 2).map((p): P3 => [p[0], p[1], 0]), ...[1, -1].map((g): P3 => [0, 0, g * 2 * Math.sqrt(4 * Math.sin(36 * RAD) ** 2 - 1)])]), face: '正三角形', same: true, odd: [] };
const vCount = (s: Solid): number[] => s.v.map((_, i) => s.f.filter((f) => f.includes(i)).length);
const irCamOf = (r: IR): { yaw: number; pitch: number } => ({ yaw: r === ISREG.bi || r === ISREG.tp ? 9 : 22, pitch: 18 });
const irFig = (r: IR, hi: SHi, alt: string): Scene => put(ballFit(r.s, 200, irCamOf(r)), plainEls('s', r.s, hi, irCamOf(r)), alt);
const isreg: Sub<{ k: string }> = {
  kind: {
    k: 'isreg',
    name: '正多面体といえる？',
    group: '正多面体',
    sub: '2つの条件で、たしかめる',
    form: '{a}は、\n正多面体といえる？',
    f: [],
    o: [opt('立体', Object.fromEntries(Object.entries(ISREG).map(([k, x]) => [k, x.name])))],
    ex: [vals('isreg', [], ['bi']), vals('isreg', [], ['r6']), vals('isreg', [], ['tp']), vals('isreg', [], ['py'])],
  },
  read: (v) => ({ k: rOpt(v, 0, Object.keys(ISREG)) }),
  fig: (p) => irFig(ISREG[p.k], {}, `${ISREG[p.k].name}の見取図`),
  text: (p) => `${ISREG[p.k].name}は、正多面体？`,
  ask: (p) => ({ text: `図は、**${ISREG[p.k].name}**。正多面体といえる？ わけも答えよう。` }),
  start: () => '正多面体といえるかを調べる',
  solve(p) {
    const r = ISREG[p.k],
      b = steps(),
      irCam = irCamOf(r),
      vc = vCount(r.s),
      kinds = [...new Set(vc)].sort((x, y) => x - y),
      ok = r.same && kinds.length === 1;
    /* いちばん手前の頂点 */
    const front = r.s.v.reduce((x, _, i) => (far3(r.s.v[i], irCam) < far3(r.s.v[x], irCam) - 1e-6 ? i : x), 0);
    const vis = (n: number): number => vc.map((c, i) => ({ c, i, z: view3(r.s.v[i], irCam)[1] })).filter((x) => x.c === n).sort((x, y) => (n === 3 ? y.z - x.z : x.z - y.z))[0].i;
    const around = (v: number, pen: Pen): Record<number, Pen> => Object.fromEntries(r.s.f.flatMap((f, i) => (f.includes(v) ? [[i, pen]] : [])));
    b.start([say('① どの面も、**合同な正多角形**'), say('② どの頂点にも、**同じ数**の面が集まる')], { label: '調べること', goal: '正多面体といえるかを調べる', desc: 'へこみのない立体で、①と②の**両方**が成り立つものが、正多面体', ...spin('s', r.s, ballFit(r.s, 200, irCam), {}, `${r.name}の見取図`, irCam) });
    const exB = p.k === 'bi' ? BI5 : ISREG.bi,
      ex2 = [...new Set(vCount(exB.s))].sort((x, y) => x - y);
    const whyBoth = why(
      'なぜ、2つの条件がいるの？',
      '面がぜんぶ同じ正多角形でも、**頂点によって集まる面の数がちがう**立体があるから。',
      [
        {
          play: ex2.map((n, q) => {
            const v = vCount(exB.s).indexOf(n);
            return irFig(exB, { f: Object.fromEntries(exB.s.f.flatMap((f, i) => (f.includes(v) ? [[i, q ? 'b' : 'a'] as const] : []))) as Record<number, Pen>, v: { [v]: 'e' } }, `${exB.name}で、面が ${tsu(n)}集まる頂点`);
          }),
          note: `${exB.name}。面が#a{${tsu(ex2[0])}}集まる頂点と、#b{${tsu(ex2[1])}}集まる頂点がある`,
        },
      ],
      '「面がぜんぶ同じ」だけで、正多面体と決めない。',
    );
    b.add(say(r.same ? `① 面は、ぜんぶ合同な${r.face} → ○` : `① 面が、${r.face}の2種類 → #e{×}`), {
      label: '面の形を調べる',
      goal: 'どの面も合同な正多角形かを調べる',
      desc: r.same ? `どの面も、同じ大きさの${r.face}` : `${r.face}がまざっているので、面が合同でない`,
      fig: irFig(r, r.same ? { f: paint(range(r.s.f.length), 'a'), ff: 0.18 } : { f: { ...paint(range(r.s.f.length), 'a'), ...paint(r.odd, 'b') }, ff: 0.24 }, r.same ? '面にぜんぶ同じ色をつけた図' : '形のちがう面に、ちがう色をつけた図'),
      quiz: r.same
        ? quiz('①の条件は、成り立つ？', '成り立つ', [['成り立たない', '面の形を、1つずつ見くらべよう。ちがう形の面はあるかな？']])
        : quiz('①の条件は、成り立つ？', '成り立たない', [['成り立つ', '底面と側面の形を、見くらべてみよう']]),
      why: whyBoth,
    });
    const [c0, c1] = kinds;
    b.add(say(kinds.length === 1 ? `② どの頂点にも、面が ${tsu(c0)} → ○` : `② 面が ${tsu(c0)}の頂点と、${tsu(c1)}の頂点がある → #e{×}`), {
      label: '頂点を調べる',
      goal: '頂点に集まる面の数をくらべる',
      desc: kinds.length === 1 ? `どの頂点でも、集まる面は ${tsu(c0)}` : `#a{青の頂点}には面が ${tsu(c0)}、#b{だいだいの頂点}には ${tsu(c1)}`,
      fig: kinds.length === 1 ? irFig(r, { f: around(front, 'a'), v: { [front]: 'a' } }, `1つの頂点に、面が ${tsu(c0)}集まっている図`) : irFig(r, { f: { ...around(vis(c1), 'b') }, v: { [vis(c0)]: 'a', [vis(c1)]: 'b' }, ff: 0.22 }, `面が ${tsu(c0)}集まる頂点と、${tsu(c1)}集まる頂点に印をつけた図`),
      quiz: quiz('②の条件は、成り立つ？', kinds.length === 1 ? '成り立つ' : '成り立たない', [[kinds.length === 1 ? '成り立たない' : '成り立つ', kinds.length === 1 ? '頂点を2つえらんで、集まる面の数をくらべてみよう' : '上の頂点と、まわりの頂点で、集まる面の数をくらべてみよう']]),
      why: why('なぜ、頂点を見るの？', '正多面体は、**どの頂点も同じ形のかど**になっている立体。集まる面の数がちがうと、かどの形もちがってしまう。', [
        { play: [...new Set([front, ...kinds.map(vis)])].map((v) => irFig(r, { f: around(v, 'a'), v: { [v]: 'a' }, ff: 0.24 }, '1つの頂点に集まる面に色をつけた図')), note: 'かどを1つずつ見て、集まる面を数える。どのかどでも同じ数かな？' },
      ], '面の形だけを見て、決めない。'),
    });
    const nm = p.k === 'r6' ? '正六面体' : p.k === 'r8' ? '正八面体' : p.k === 'r4' ? '正四面体' : '';
    const bad = !r.same && kinds.length > 1 ? '①も②も' : !r.same ? '①が' : '②が';
    b.add(say(ok ? `①も②も成り立つ → **${nm}**` : `${bad}成り立たない → 正多面体と**いえない**`), {
      label: 'まとめる',
      goal: '2つの条件から、答えを決める',
      desc: ok ? `両方成り立つので、正多面体。面が ${r.s.f.length} なので**${nm}**` : '1つでも成り立たなければ、正多面体とはいえない',
      quiz: choose('この立体は、正多面体といえる？', ok ? `いえる（${nm}）` : 'いえない', ok ? [['いえない', '①と②は、両方とも成り立ったよ']] : [['いえる', r.same ? '面が同じ形でも、②はどうだったかな？' : '①は、どうだったかな？']]),
      fig: irFig(r, {}, `${r.name}の見取図`),
      why: whyFive,
    });
    return b.done({ answer: ok ? `いえる（**${nm}**）` : r.same ? `いえない（頂点に集まる面の数が、${c0} の所と ${c1} の所がある）` : `いえない（面が、${r.face}の2種類）`, check: ok ? '正多面体は、正四面体・正六面体・正八面体・正十二面体・正二十面体の5種類。その中の1つ' : `正多面体で面が ${r.s.f.length} のもの${r.s.f.length === 6 ? 'は、立方体だけ。この立体とはちがう' : 'は、5種類の中にない'}`, doneGoal: '正多面体かどうか、たしかめられた' });
  },
  make: (t) => vals('isreg', [], [t.pick(Object.keys(ISREG))]),
};

/* ======== corner：正多角形を1つの頂点に集める ======== */

/** 正 n 角形を k 枚、1点のまわりに集めた図。t = 0 で平ら、1 で閉じた形 */
export function cornerFig(n: number, k: number, t: number, alt?: string, marks: number = 0): Scene {
  const al = 180 - 360 / n,
    sum = al * k,
    can = sum < 360 - 1e-9;
  const flat = Math.min(al, 360 / k + (al - 360 / k) * 1);
  const ph = can ? lerp(al, 360 / k, t) : flat;
  const sin2 = (1 - Math.cos(al * RAD)) / (1 - Math.cos(ph * RAD)),
    th = Math.asin(Math.sqrt(Math.min(1, sin2)));
  const dir = (j: number): P3 => {
    const w = (90 + (can ? (360 - ph * k) / 2 : 0) + ph * j) * RAD;
    return [Math.sin(th) * Math.cos(w), Math.sin(th) * Math.sin(w), -Math.cos(th)];
  };
  /* 1枚の正 n 角形（1つの頂点が原点、辺が 0° と al° の向き） */
  const L = 1 / (n < 5 ? 1.42 : 1 / Math.sin((180 / n) * RAD)),
    R = L / (2 * Math.sin((180 / n) * RAD));
  const c: P2 = [R * Math.cos((al / 2) * RAD), R * Math.sin((al / 2) * RAD)];
  const pts = range(n).map((i): P2 => {
    const w = (al / 2 + 180 + (360 / n) * i) * RAD;
    return [c[0] + R * Math.cos(w), c[1] + R * Math.sin(w)];
  });
  const cam = { yaw: 0, pitch: lerp(90, 34, can ? t : 0) };
  const pens: Pen[] = ['a', 'c', 'd', 'b'];
  const fs = range(k).map((j) => {
    const U = dir(j),
      W = dir(j + 1);
    const p = pts.map((q): P3 => {
      const y = q[1] / Math.sin(al * RAD),
        x = q[0] - y * Math.cos(al * RAD);
      return [U[0] * x + W[0] * y, U[1] * x + W[1] * y, U[2] * x + W[2] * y];
    });
    const over = al * (j + 1) > 360 + 1e-9;
    return { p: p.map((q) => view3(q, cam)), z: p.reduce((s, q) => s + q[1], 0), pen: over ? ('e' as Pen) : pens[j === k - 1 && k % 4 === 1 ? 1 : j % 4], j };
  });
  if (can && t > 0) fs.sort((a, b) => b.z - a.z);
  const D = Math.max(...pts.map((p) => Math.hypot(p[0], p[1])));
  return { ...put(fitPts([[-D, -D], [D, D]], 200, [10, 10, 10, 10]), [...fs.map((f) => poly(`p${f.j}`, f.p, { pen: f.pen, fill: 0.2, w: 1.9 })), ...range(marks).flatMap((j) => {
    /* 集まる角の印。360° をこえて重なるときは、数字が読めなくなるので、はじめの1つにだけ書く */
    const at = (i: number): P2 => view3(dir(i), cam);
    return [ang(`an${j}`, at(j), [0, 0], at(j + 1), { pen: 'e', r: 17 }), ...(sum <= 360 || !j ? [angTxt(`at${j}`, at(j), [0, 0], at(j + 1), `${al}°`, { pen: 'e', size: 14, bold: true, d: 31 })] : [])];
  }), dotp('o', [0, 0], { pen: 'e', r: 4.5 })], alt ?? `1つの点のまわりに、${reg(n)}を ${k}枚集めた図`) };
}
const RESULT: Record<string, string> = { '3-3': '正四面体', '3-4': '正八面体', '3-5': '正二十面体', '4-3': '正六面体', '5-3': '正十二面体' };
const corner: Sub<{ n: number; k: number }> = {
  kind: {
    k: 'corner',
    name: '頂点に集まる角',
    group: '正多面体',
    sub: '正多面体が5種類しかないわけ',
    form: '正 {0} 角形を、1つの頂点に\n{1} 枚集めて、正多面体は作れる？',
    f: [intField('角の数'), intField('枚数')],
    ex: [vals('corner', [3, 5]), vals('corner', [6, 3]), vals('corner', [5, 3]), vals('corner', [4, 4])],
    note: '正三角形なら 3、正方形なら 4 と入れる',
  },
  read(v) {
    const n = rInt(v.f[0], '角の数'),
      k = rInt(v.f[1], '枚数');
    if (n < 3) throw new UserError('角の数は、3 以上にしてください（正三角形なら 3 です）');
    if (n > 12) throw new UserError('角の数は、12 までにしてください（角が多いと、すぐに 360° をこえるので、12 までで十分です）');
    if (k < 3) throw new UserError('枚数は、3 以上にしてください（2枚以下では、すきまなくかこむ立体の角ができません）');
    if (k > 8) throw new UserError('枚数は、8 までにしてください（7枚より多いと、どの正多角形でも 360° をこえます）');
    if (180 % n && 360 % n) throw new UserError(`正${kanji(n)}角形の1つの角は、わりきれない角になります。ほかの数にしてください`);
    return { n, k };
  },
  fig: (p) => cornerFig(p.n, p.k, 0),
  text: (p) => `${reg(p.n)}を ${p.k}枚集めて、正多面体は作れる？`,
  ask: (p) => ({ text: `**${reg(p.n)}**を、1つの頂点に**${p.k}枚**ずつ集める。正多面体は作れる？` }),
  start: () => '立体の角ができるかを調べる',
  solve(p) {
    const { n, k } = p,
      b = steps(),
      al = 180 - 360 / n,
      sum = al * k,
      can = sum < 360,
      R = reg(n);
    b.start([], { label: '問題の図', goal: '立体の角ができるかを調べる', desc: `#e{赤い点}のまわりに、${R}を ${k}枚ならべた図`, fig: cornerFig(n, k, 0) });
    b.add(eq('1つの角', n === 3 ? '180°÷3=60°' : n === 4 ? '90°' : `180°×(${n}-2)÷${n}=${al}°`), {
      label: '1つの角を求める',
      goal: `${R}の1つの角の大きさを求める`,
      fig: cornerFig(n, k, 0, `${R}の1つの角に印をつけた図`, 1),
      desc: n > 4 ? `${gon(n)}は、三角形 ${tsu(n - 2)}に分けられる。角の和 $${180 * (n - 2)}°$ を ${n} でわる` : n === 3 ? '三角形の角の和は $180°$。3つの角は等しい' : '正方形の角は、どれも直角',
      quiz: chooseVal(`${R}の1つの角は？`, `$${al}°$`, [
        [`$${360 / n}°$`, '360° をわっていないかな？ 三角形に分けて、角の和から考えよう'],
        n !== 4 && ['$90°$', '直角なのは、正方形のときだよ'],
        [`$${n === 3 ? 120 : n === 4 ? 60 : 60}°$`, n > 3 ? '$60°$ は、正三角形の角だよ' : '3つの角をたすと、$180°$ になるはずだよ'],
        [`$${180 * (n - 2)}°$`, 'それは、ぜんぶの角の和だよ'],
      ]),
      why: why(`${R}の角は、どう求めるの？`, n === 3 ? '三角形の3つの角をたすと、いつも $180°$。正三角形は3つの角が等しいので、$3$ でわればよい。' : '対角線で三角形に分けると、角の和が分かる。正多角形は、角がぜんぶ等しいので、角の数でわればよい。', [{ fig: triFan(n), note: n === 3 ? '三角形1つ分で、$180°$' : `三角形が ${tsu(n - 2)}で、${M(`180°×${n - 2}=${180 * (n - 2)}°`)}` }]),
    });
    b.add(eq('集まる角の和', `${al}°×${k}=${sum}°`), {
      label: '角の和を求める',
      goal: `${k}枚分の角の和を求める`,
      desc: `1つの点のまわりに、${M(`${al}°`)} が ${k}枚分で ${M(`${sum}°`)}`,
      quiz: chooseVal(`赤い点に集まる角の和は？`, `$${sum}°$`, [
        [`$${al * (k - 1)}°$`, '図の、ならんだ枚数をもう一度数えよう'],
        [`$${al * (k + 1)}°$`, '図の、ならんだ枚数をもう一度数えよう'],
        [`$${al * n}°$`, `1枚の中の角の数ではなく、集めた**枚数**をかけよう`],
      ]),
      fig: cornerFig(n, k, 0, `${k}枚分の角に印をつけた図`, k),
    });
    b.add(ctr(`${sum}° ${can ? '<' : sum === 360 ? '=' : '>'} 360°`), {
      label: '360° とくらべる',
      goal: '折って、立体の角にできるかを決める',
      desc: can ? `$360°$ より小さいので、すきまがある。すきまをとじると、とがった**立体の角**になる` : sum === 360 ? 'ちょうど $360°$。すきまがなくて**平ら**なままなので、立体の角にならない' : '$360°$ をこえている。#e{赤い面}が**重なって**しまうので、集められない',
      ...(can ? { fig: cornerFig(n, k, 1, `すきまをとじて、立体の角になった図`), tween: (t: number) => cornerFig(n, k, t), ms: 2000 } : {}),
      quiz: choose('折って、立体の角にできる？', can ? 'すきまがあるので、できる' : sum === 360 ? '平らになるので、できない' : '重なるので、できない', [
        ['すきまがあるので、できる', '角の和を、$360°$ とくらべてみよう'],
        ['平らになるので、できない', '$360°$ と、ちょうど等しいかな？'],
        ['重なるので、できない', '$360°$ より、大きいかな？'],
      ]),
      why: why('なぜ、360° とくらべるの？', '1つの点のまわりを、平らにぐるっと1周すると**360°**。それより小さいと、すきまをとじて、とがらせることができる。', [{ play: [0, 0.35, 0.7, 1].map((t) => cornerFig(3, 5, t)), note: `正三角形5枚なら ${M('60°×5=300°')}。すきまの $60°$ 分をとじると、とがる` }], 'ちょうど 360° でも作れない。平らな面になってしまう。'),
    });
    const res = RESULT[`${n}-${k}`];
    b.add(say(can ? `${R}を ${k}枚ずつ → **${res}**` : `${R}を ${k}枚ずつでは、正多面体は**作れない**`), {
      label: '正多面体を答える',
      goal: 'できる正多面体の名前を答える',
      desc: can ? `どの頂点にも ${k}枚ずつ集めていくと、${res}ができる` : '正多面体は、ぜんぶで5種類だけ',
      ...(can ? { fig: put(ballFit(REG[RK.find((x) => regName(REG[x]) === res)!].s, 200, RCAM), plainEls('s', REG[RK.find((x) => regName(REG[x]) === res)!].s, {}, RCAM), `${res}の見取図`) } : {}),
      ...(can ? { quiz: choose(`${R}を ${k}枚ずつ集めた正多面体は？`, res, (n === 3 ? ['正四面体', '正八面体', '正二十面体', '正六面体'] : ['正四面体', '正六面体', '正八面体', '正十二面体']).map((x) => [x, '面の形と、1つの頂点に集まる枚数を思い出そう'] as [string, string])) } : {}),
      why: whyFive,
    });
    return b.done({ answer: can ? `作れる（**${res}**）` : `作れない（角の和が ${M(`${sum}°`)} で、${sum === 360 ? '平らになる' : '360° をこえる'}）`, check: can ? `すきまは ${M(`360°-${sum}°=${360 - sum}°`)}。これをとじた分だけ、とがる` : sum === 360 ? `${R}は、すきまなくしきつめられる。床のタイルのように、平らにならぶ` : `${M(`${sum}°-360°=${sum - 360}°`)} だけ、多すぎる`, doneGoal: '作れるかどうかが分かった' });
  },
  make: (t) => t.pick([[3, 3], [3, 4], [3, 5], [3, 6], [4, 3], [4, 4], [5, 3], [5, 4], [6, 3], [8, 3], [3, 7]].map((x) => vals('corner', x))),
};
function triFan(n: number): Scene {
  const ps = regular(n, 1.6);
  const pens: Pen[] = ['a', 'c', 'd', 'b'];
  return put(fitPts([[-3, -1.7], [3, 1.7]], 150, [10, 10, 10, 10]), range(n - 2).map((i) => poly(`t${i}`, [ps[0], ps[i + 1], ps[i + 2]], { pen: pens[i % 4], fill: 0.2 })), `${reg(n)}を、三角形に分けた図`);
}

/* ======== dual：面の中心を結ぶ ======== */

const DUAL: Record<RegK, RegK> = { r4: 'r4', r6: 'r8', r8: 'r6', r12: 'r20', r20: 'r12' };
const dual: Sub<{ k: RegK }> = {
  kind: {
    k: 'dual',
    name: '面の中心を結ぶ',
    group: '正多面体',
    sub: '立方体の中にできる正多面体',
    form: '{a}の、となりあう面の\n中心を結ぶと、どんな立体？',
    f: [],
    o: [opt('もとの立体', { r6: '立方体', r8: '正八面体', r4: '正四面体', r12: '正十二面体', r20: '正二十面体' })],
    ex: [vals('dual', [], ['r6']), vals('dual', [], ['r8']), vals('dual', [], ['r4'])],
  },
  read: (v) => ({ k: rOpt(v, 0, RK) }),
  fig: (p) => regFig(p.k, {}, `${REG[p.k].name}の見取図`),
  text: (p) => `${p.k === 'r6' ? '立方体' : REG[p.k].name}の面の中心を結んでできる立体`,
  ask: (p) => ({ text: `**${p.k === 'r6' ? '立方体' : REG[p.k].name}**の、となりあう面の中心を結ぶ。できる立体は？` }),
  start: () => '中にできる立体の名前を答える',
  solve(p) {
    const r = REG[p.k],
      q = REG[DUAL[p.k]],
      b = steps(),
      N = p.k === 'r6' ? '立方体' : r.name,
      d = dualOf(r.s),
      fit: Fit = ballFit(r.s, 210, RCAM);
    const outer = (o: SHi = {}): El[] => plainEls('s', r.s, { pen: 'g', fill: 0.03, ...o }, RCAM);
    const dots = d.v.map((v, i) => dotp(`m${i}`, view3(v, RCAM), { pen: 'b', r: 4.5 }));
    const inner = (o: SHi = {}): El[] => plainEls('i', d, { pen: 'b', fill: 0.12, ...o }, RCAM);
    /* もとの頂点1つと、そのまわりの面の中心がつくる面 */
    const v0 = r.s.v.map((v, i) => ({ i, z: view3(v, RCAM)[1] * 0.4 + (v[0] * 0.3 - v[1]) })).sort((x, y) => y.z - x.z)[0].i;
    const near = r.s.f.map((f, i) => (f.includes(v0) ? i : -1)).filter((i) => i >= 0);
    const df = d.f.findIndex((f) => f.length === near.length && f.every((x) => near.includes(x)));
    b.start([], { label: '問題の図', goal: '中にできる立体の名前を答える', desc: `${N}の、それぞれの面の**真ん中**に点をとって、となりどうしを線で結ぶ`, ...spin('s', r.s, fit, {}, `${N}の見取図`, RCAM, 60) });
    b.add(eq('頂点の数', `${r.F}`), {
      label: '面の中心に点をとる',
      goal: 'できる立体の、頂点の数を調べる',
      desc: `面が ${tsu(r.F)}あるので、中心の点も ${tsu(r.F)}。これが、できる立体の#b{頂点}になる`,
      fig: put(fit, [outer(), dots], `${N}の面の中心に、点をとった図`),
      quiz: chooseVal('できる立体の、頂点の数は？', `$${r.F}$`, [
        [`$${r.V}$`, `それは、${N}の頂点の数。点は、**面**に1つずつとるよ`],
        [`$${r.E}$`, `それは、${N}の辺の数。点は、**面**に1つずつとるよ`],
        [`$${r.F - 2}$`, '見えない面の中心も、わすれずに数えよう'],
      ]),
      why: why('なぜ、面の数が頂点の数になるの？', `点は、1つの面に**1つずつ**とる。${N}の面は ${tsu(r.F)}だから、点も ${tsu(r.F)}。`, [{ play: [0, 1, 2, Math.min(4, r.F), r.F].map((k) => put(fit, [outer({ f: paint(range(k), 'a'), ff: 0.14 }), dots.slice(0, k)], `面の中心に、点を ${k}つとった図`)), note: '面を1つぬるごとに、点が1つふえる' }]),
    });
    b.add(eq('1つの面の形', `#c{"${reg(q.side)}"}`), {
      label: '面の形を見る',
      goal: 'できる立体の、面の形を調べる',
      desc: `#e{もとの頂点1つ}のまわりに、面が ${tsu(r.per)}。その中心を結ぶと#c{${reg(q.side)}}`,
      fig: put(fit, [outer({ v: { [v0]: 'e' } }), inner({ f: { [df]: 'c' }, ff: 0.42 }), dots], `${N}の1つの頂点のまわりの、面の中心を結んだ図`),
      ms: 1500,
      quiz: choose('できる立体の、1つの面の形は？', reg(q.side), ['正三角形', '正方形', '正五角形'].map((x) => [x, 'もとの頂点1つのまわりに、面はいくつ集まっているかな？'] as [string, string])),
      why: why('面の形は、どうして分かるの？', `もとの立体の**頂点1つのまわり**の面の中心を結ぶと、新しい面が1つできる。${N}の頂点には、面が ${tsu(r.per)}集まっている。`, [{ fig: put(fit, [outer({ v: { [v0]: 'e' }, f: paint(near, 'a'), ff: 0.16 }), dots.filter((_, i) => near.includes(i)), poly('nf', d.f[df].map((i) => view3(d.v[i], RCAM)), { pen: 'c', fill: 0.4 })], '1つの頂点のまわりの面と、その中心を結んだ図'), note: `点が ${tsu(r.per)}なので、${reg(q.side)}になる` }]),
    });
    b.add(say(`頂点 ${r.F}、面は${reg(q.side)} → **${regName(q)}**`), {
      label: '名前を答える',
      goal: '頂点の数と面の形から、名前を決める',
      desc: `面は、もとの頂点の数と同じ ${r.V}。だから**${q.name}**`,
      ...{ fig: put(fit, [outer(), inner(), dots], `${N}の中に、${q.name}ができた図`), ms: 2600, tween: (t: number) => put(fit, [plainEls('s', r.s, { pen: 'g', fill: 0.03 }, { yaw: RCAM.yaw - 90 * (1 - t), pitch: RCAM.pitch }), plainEls('i', d, { pen: 'b', fill: 0.12 }, { yaw: RCAM.yaw - 90 * (1 - t), pitch: RCAM.pitch })], `${N}の中に、${q.name}ができた図`) },
      quiz: choose('できる立体は？', regName(q), RK.map((x) => regName(REG[x])).sort((x, y) => Number(y === regName(r)) - Number(x === regName(r))).map((x) => [x, '頂点の数と、面の形が合うものをさがそう'] as [string, string])),
    });
    return b.done({ answer: `**${q.name}**`, check: `${q.name}は、面 ${q.F}、頂点 ${q.V}、辺 ${q.E}。もとの${N}（面 ${r.F}、頂点 ${r.V}、辺 ${r.E}）と、面と頂点の数が${p.k === 'r4' ? '同じ' : '入れかわっている'}`, doneGoal: '中にできる立体が分かった' });
  },
  make: (t) => vals('dual', [], [t.pick(['r6', 'r6', 'r8', 'r4', 'r12'])]),
};

export const LV1 = { sort, cnt, back, poly: poly5, isreg, corner, dual };
export { whyFive, whyPillar, whyFlat, cntFig, regFig, clamp, edgesOf };
export type { Quiz, Fit, Shot };
