/* 円のことばと性質（弧・弦・中心角・接線）と、作図（円の中心・接線・3点を通る円）。数を打つ欄はなく、題をえらぶだけの型。 */
import { add as vadd, circleCircle, dirOf, dist, mid, mul, polar, sub, unit, type P2 } from '../../figure/geom.ts';
import { arc, circ, dotp, poly, seg, txt, type El, type Scene } from '../../figure/scene.ts';
import { steps, why } from '../../kit/build.ts';
import { ctr, eq, say } from '../../kit/line.ts';
import type { KitSolution, Why } from '../../kit/theme.ts';
import { vals } from '../../kit/vals.ts';
import { askT, rOpt, type Def } from './base.ts';
import { pic, W } from './figs.ts';
import { whyPerp, whyTan } from './whys.ts';

const O: P2 = [W / 2, 106];
const R = 78;
type Es = (El | false | undefined | null)[];

/* ---- word ---- */

type Topic = 'arc' | 'twice' | 'perp' | 'tan';
interface Word {
  t: Topic;
}
const T_ITEMS = [
  { v: 'arc', t: '弧・弦・中心角・おうぎ形' },
  { v: 'twice', t: '中心角を2倍にすると？' },
  { v: 'perp', t: '弦の垂直二等分線' },
  { v: 'tan', t: '円と直線・接線' },
];

/** 円と、2点 A・B の図 */
const abFig = (o: { arc?: 'short' | 'long'; chord?: boolean; ang?: boolean; pie?: boolean; lab?: Es; alt: string }): Scene => {
  const a0 = -20,
    a1 = 80,
    A = polar(O, R, a1),
    B = polar(O, R, a0);
  return pic(
    212,
    [
      circ('C', O, R, { w: 2 }),
      o.pie && arc('S', O, R, a0, a1, { pie: true, pen: 'c', fill: 0.3, line: false }),
      (o.ang || o.pie) && seg('oa', O, A, { pen: 'a', w: 2.4 }),
      (o.ang || o.pie) && seg('ob', O, B, { pen: 'a', w: 2.4 }),
      o.arc === 'short' && arc('A1', O, R, a0, a1, { pen: 'b', w: 4.6, hot: true }),
      o.arc === 'long' && arc('A2', O, R, a1, a0 + 360, { pen: 'd', w: 4.6, hot: true }),
      o.pie && arc('A1', O, R, a0, a1, { pen: 'b', w: 3.4 }),
      o.chord && seg('ab', A, B, { pen: 'c', w: 3.8, hot: true }),
      o.ang && { k: 'ang' as const, id: 'g', c: O, a0, a1, r: 22, pen: 'e' as const, fill: 0.22, hot: true },
      dotp('O', O, { r: 3.4 }),
      txt('On', O, 'O', { dx: -12, dy: 8 }),
      dotp('A', A, { r: 4.5 }),
      dotp('B', B, { r: 4.5 }),
      txt('An', A, 'A', { dy: -15, dx: 4 }),
      txt('Bn', B, 'B', { dx: 15, dy: 6 }),
      ...(o.lab ?? []),
    ],
    o.alt,
  );
};
const solveArc = (): KitSolution => {
  const b = steps();
  b.start([], { label: '問題の図', desc: '円 O の周の上に、2つの点 A、B がある', goal: '円に関することばを、図とつなげる', fig: abFig({ alt: '円Oと、周の上の2点A、B' }) });
  b.group({
    label: '弧を見つける',
    goal: '円周の一部分の名前を知る',
    desc: '円周のうち、A から B までの部分を **弧 AB** という。記号は $⌒{AB}$',
    quiz: askT('円周のうち、A から B までの部分を何という？', '弧', [['弦', '弦は、A と B をまっすぐ結んだ線分だよ'], ['半径', '半径は、中心と円周の上の点を結ぶ線分だよ'], ['中心角', '中心角は、角の名前だよ']]),
  });
  b.step([ctr('#b{⌒{AB}}'), say('円周の一部分で、曲がった線')], {
    label: '短いほうの弧',
    desc: '弧 AB は、#b{曲がった線}。記号も、曲がった形をのせて $⌒{AB}$ と書く',
    fig: abFig({ arc: 'short', lab: [txt('l', polar(O, R + 26, 30), '⌒{AB}', { pen: 'b', bold: true, size: 17, dx: 6 })], alt: '短いほうの弧ABに色がついた図' }),
    why: why('弧 AB は、1つだけ？', 'A と B で円周を切ると、**短いほう**と**長いほう**の2つに分かれる。ふつう、弧 AB といえば短いほうをさす。', [{ play: [abFig({ arc: 'short', alt: '短いほうの弧' }), abFig({ arc: 'long', alt: '長いほうの弧' })], note: '長いほうを言いたいときは、途中に点 C をとって「弧 ACB」のように言う', ms: 1200 }]),
  });
  b.step([ctr('#d{⌒{AB}}'), say('反対がわを通る、長いほうの弧もある')], { label: '長いほうの弧', desc: '同じ2点でも、反対がわを通ると #d{長いほうの弧} になる', fig: abFig({ arc: 'long', alt: '長いほうの弧に色がついた図' }) });
  b.add([ctr('"弦 "#c{AB}'), say('弧の両はしを結んだ、まっすぐな線分')], {
    label: '弦を見つける',
    goal: '2点をまっすぐ結ぶ線分の名前を知る',
    desc: '円周の上の2点を結ぶ線分を **弦 AB** という。まっすぐな線',
    fresh: true,
    fig: abFig({ chord: true, lab: [txt('l', polar(O, R * 0.64, 30), '弦', { pen: 'c', bold: true, dx: -11, dy: 8, size: 16 })], alt: '弦ABに色がついた図' }),
    why: why('弧と弦は、どうやって見分けるの？', '「弓」を思いうかべよう。曲がった木の部分が **弧**、ぴんと張った糸（つる）が **弦**。', [{ fig: abFig({ arc: 'short', chord: true, alt: '弧と弦で、弓の形になる' }), note: '#b{弧}は曲がっていて、#c{弦}はまっすぐ。両はしは同じ点' }], '長さをくらべると、弧のほうが弦より長い。'),
    quiz: askT('A と B を結んだ、まっすぐな線分を何という？', '弦', [['弧', '弧は、円周の一部分。曲がっているよ'], ['直径', '直径は、中心を通る特別な弦だよ'], ['接線', '接線は、円に1点でふれる直線だよ']]),
  });
  b.add([ctr('#e{∠AOB}'), say('2つの半径がつくる角')], {
    label: '中心角を見つける',
    goal: '中心にできる角の名前を知る',
    desc: 'O と A、O と B を結んでできる角を、弧 AB に対する **中心角** という',
    fresh: true,
    fig: abFig({ ang: true, arc: 'short', alt: '中心角AOBに色がついた図' }),
    why: why('「弧に対する」って、どういうこと？', '弧が1つ決まると、その両はしと中心を結んだ角も、1つ決まる。この組を「弧 AB に対する中心角」という。', [{ play: [twFig(40, {}), twFig(80, {}), twFig(120, {})], note: '弧が長くなると、中心角も大きくなる', ms: 800 }]),
    quiz: askT('弧 AB に対する中心角は、どれ？', '$∠AOB$', [['$∠OAB$', '角の頂点は、中心 O だよ'], ['$∠ABO$', '角の頂点は、中心 O だよ']]),
  });
  b.add([ctr('"おうぎ形 "#c{OAB}'), say('弧と、2つの半径でかこまれた形')], {
    label: 'おうぎ形を見つける',
    goal: '弧と半径でかこまれた形の名前を知る',
    desc: '弧 AB と、半径 OA、OB でかこまれた図形を **おうぎ形** という',
    fresh: true,
    fig: abFig({ pie: true, ang: true, alt: 'おうぎ形OABに色がついた図' }),
    quiz: askT('弧と2つの半径でかこまれた形を何という？', 'おうぎ形', [['弧', '弧は線の名前。かこまれた形の名前を答えよう'], ['三角形', '3つのうちの1つは、曲がった線だよ'], ['半円', '半円は、中心角が 180° の、特別な形だよ']]),
  });
  return b.done({ answer: '弧 = 円周の一部、弦 = 2点を結ぶ線分、中心角 = 2つの半径がつくる角', check: '曲がっていれば弧、まっすぐなら弦。中心 O に頂点があれば中心角。おうぎ形は、弧と半径2本でかこまれた形。', doneGoal: 'ことばと図がつながった！' });
};

/** 中心角 a のおうぎ形。弧・弦をいっしょに見せる */
function twFig(a: number, o: { chord?: boolean; hot?: 'b' | 's' | 'c'; two?: boolean; old?: boolean }): Scene {
  const c: P2 = [W / 2, 96],
    q = 76,
    s0 = 0;
  const A = polar(c, q, s0),
    B = polar(c, q, a),
    M = polar(c, q, 50);
  return pic(196, [
    circ('C', c, q, { pen: 'g', dash: true, w: 1.3 }),
    arc('S', c, q, s0, a, { pie: true, pen: 'c', fill: o.hot === 's' ? 0.36 : 0.15, line: false }),
    seg('oa', c, A, { w: 2 }),
    seg('ob', c, B, { w: 2 }),
    o.two && a > 60 && seg('om', c, M, { pen: 'g', w: 1.5 }),
    arc('A', c, q, s0, a, { pen: 'b', w: o.hot === 'b' ? 4.8 : 3, hot: o.hot === 'b' }),
    o.chord && seg('ch', A, B, { pen: 'd', w: 3.2, hot: o.hot === 'c' }),
    o.old && seg('c1', A, M, { pen: 'd', w: 1.6, dash: true }),
    o.old && seg('c2', M, B, { pen: 'd', w: 1.6, dash: true }),
    { k: 'ang', id: 'g', c, a0: s0, a1: a, r: 18, pen: 'e', fill: 0.2 },
    txt('al', [c[0] + 118, c[1] + 66], `"中心角" ${a}°`, { pen: 'e', size: 14 }),
    dotp('O', c, { r: 3.2 }),
  ], `中心角${a}°のおうぎ形`);
}
const solveTwice = (): KitSolution => {
  const b = steps();
  b.start(eq('"中心角"', '#e{50°}'), { label: '問題の図', desc: '中心角が $#e{50°}$ のおうぎ形。中心角だけを、2倍の $100°$ にしてみる', goal: '弧・面積・弦が、どう変わるか調べる', fig: twFig(50, { chord: true }) });
  b.add(eq('"中心角"', '#e{50°}×2=#e{100°}'), { label: '中心角を2倍にする', goal: '同じ円の中で、角だけを大きくする', desc: '半径は変えずに、中心角を2倍にひらく', fig: twFig(100, { two: true, chord: true }), ms: 1300 });
  b.add(eq('"弧の長さ"', '#b{"2倍"}'), {
    label: '弧の長さをくらべる',
    goal: '弧が何倍になったかを見る',
    desc: '同じ弧が2つならんでいる。弧の長さは、ちょうど **2倍**',
    fresh: true,
    fig: twFig(100, { two: true, hot: 'b' }),
    why: why('なぜ、ちょうど2倍になるの？', '同じ円から切り取った、中心角 50° のおうぎ形は、どこで切っても **ぴったり重なる**。それが2つならんでいる。', [{ play: [twFig(50, {}), twFig(100, { two: true })], note: '3倍なら3つ、4倍なら4つならぶ', ms: 1200 }]),
    quiz: askT('中心角を2倍にすると、弧の長さは？', '2倍になる', [['変わらない', '図の弧を、見くらべてみよう'], ['4倍になる', '同じ弧が、いくつならんでいるかな？'], ['2倍より短い', '弧は円周にそっているよ。まっすぐな弦とは、ちがう']]),
  });
  b.add(eq('"面積"', '#c{"2倍"}'), {
    label: '面積をくらべる',
    goal: 'おうぎ形の広さが何倍かを見る',
    desc: '同じおうぎ形が2つならんでいる。面積も **2倍**',
    fresh: true,
    fig: twFig(100, { two: true, hot: 's' }),
    why: why('円の面積のときは、4倍ではなかった？', '4倍になるのは、**半径**を2倍にしたとき。いまは半径は同じで、中心角だけが2倍だから、面積も2倍。', [{ lines: [eq('"半径を2倍"', '"面積は4倍"'), eq('"中心角を2倍"', '"面積は2倍"')] }], '何を2倍にしたのかを、よく見よう。'),
    quiz: askT('中心角を2倍にすると、面積は？', '2倍になる', [['4倍になる', '4倍になるのは、半径を2倍にしたとき。半径は同じだよ'], ['変わらない', '色のついた所を、見くらべてみよう']]),
  });
  b.add(eq('"弦の長さ"', '#d{"2倍より短い"}'), {
    label: '弦の長さをくらべる',
    goal: '弦も2倍になるか、たしかめる',
    desc: '点線は、もとの弦2本分。まっすぐ結んだ弦は、それより短い',
    fresh: true,
    fig: twFig(100, { two: true, chord: true, old: true, hot: 'c' }),
    why: why('なぜ、弦は2倍にならないの？', 'もとの弦2本は、とちゅうで**折れ曲がっている**。まっすぐ結ぶ新しい弦のほうが、近道になる。', [{ fig: twFig(100, { two: true, chord: true, old: true }), note: '中心角を 180° にすると、弦は直径。そこから先は、ひらくほど短くなっていく' }], '中心角に比例するのは、弧の長さと面積だけ。'),
    quiz: askT('中心角を2倍にすると、弦の長さは？', '2倍より短い', [['2倍になる', '点線（もとの弦2本分）と、まっすぐな弦をくらべてみよう'], ['変わらない', 'もとの弦と、新しい弦を見くらべよう']]),
  });
  return b.done({ answer: '弧の長さと面積は2倍になる。弦の長さは2倍にならない', check: '中心角を $180°$ から $360°$ へ2倍にすると、弧は円1周分になるけれど、弦の両はしは同じ点に重なって、長さは $0$。弦が比例しないことが、よくわかる。', doneGoal: '変わり方がわかった！' });
};

/** 弦とその垂直二等分線 */
const ppFig = (o: { m?: boolean; perp?: boolean; rad?: boolean; hideO?: boolean }): Scene => {
  const A = polar(O, R, 205),
    B = polar(O, R, 300),
    M = mid(A, B),
    u = unit(sub(O, M));
  return pic(
    212,
    [
      circ('C', O, R, {}),
      o.rad && poly('T', [O, A, B], { pen: 'a', fill: 0.1, line: false }),
      seg('ab', A, B, { pen: 'c', w: 3 }),
      o.perp && seg('pp', vadd(M, mul(u, -34)), vadd(M, mul(u, 158)), { pen: 'd', w: 2.6, hot: true }),
      o.rad && seg('oa', O, A, { pen: 'a', w: 2.4, tick: 1 }),
      o.rad && seg('ob', O, B, { pen: 'a', w: 2.4, tick: 1 }),
      o.perp && poly('rt', [vadd(M, mul(u, 11)), vadd(vadd(M, mul(u, 11)), mul(unit(sub(B, M)), 11)), vadd(M, mul(unit(sub(B, M)), 11))], { open: true, pen: 'd', w: 1.8 }),
      o.m && dotp('M', M, { pen: 'e', r: 5 }),
      o.m && txt('Mn', M, 'M', { dx: -21, dy: 9, pen: 'e' }),
      dotp('O', O, { r: 4 }),
      txt('On', O, 'O', { dx: 14, dy: -8 }),
      dotp('A', A),
      dotp('B', B),
      txt('An', A, 'A', { dx: -13, dy: 5 }),
      txt('Bn', B, 'B', { dx: 9, dy: 14 }),
    ],
    `円Oと弦AB${o.perp ? '。弦の垂直二等分線は中心Oを通る' : ''}`,
  );
};
const solvePerp = (): KitSolution => {
  const b = steps();
  b.start([], { label: '問題の図', desc: '円 O に、弦 AB がひいてある', goal: '弦の垂直二等分線が、どこを通るか調べる', fig: ppFig({}) });
  b.add(ctr('OA=OB'), {
    label: '中心と両はしを結ぶ',
    goal: '等しい長さを見つける',
    desc: 'OA も OB も、この円の半径。長さは等しい',
    fig: ppFig({ rad: true }),
    why: why('なぜ、OA と OB は等しいの？', '円は、中心から**同じきょり**にある点を集めた形。中心と円周を結ぶ線分は、どれも半径。', [{ text: 'コンパスで円をかくとき、はりと、えんぴつの先のきょりは変わらない。だから、どの点も中心から同じきょりにある。' }]),
    quiz: askT('OA と OB の長さが等しいのは、なぜ？', 'どちらも円の半径だから', [['どちらも弦だから', '弦は、円周の上の2点を結ぶ線分だよ'], ['∠AOB が直角だから', '直角とは、かぎらないよ']]),
  });
  b.add(say('O は、A と B から**同じきょり**にある点'), {
    label: '点Oの場所を考える',
    goal: '2点から同じきょりの点が、どこにあるか思い出す',
    desc: '2点 A、B から同じきょりにある点は、線分 AB の **垂直二等分線** の上にある',
    fig: ppFig({ rad: true, m: true }),
    why: whyPerp(),
    quiz: askT('A と B から同じきょりにある点は、どこにある？', '線分 AB の垂直二等分線の上', [['線分 AB の上', '線分の上で同じきょりなのは、まん中の1点だけだよ'], ['∠AOB の二等分線の上', '角の二等分線は、2つの「辺」から同じきょりの点の集まりだよ']]),
  });
  b.add(say('弦の垂直二等分線は、**円の中心を通る**'), {
    label: '垂直二等分線をひく',
    goal: '線が、中心を通ることを見る',
    desc: 'AB のまん中 M を通って、AB に垂直な直線をひくと、中心 O を通る',
    fig: ppFig({ rad: true, m: true, perp: true }),
    ms: 1200,
    quiz: askT('弦 AB の垂直二等分線が、かならず通るのは？', '円の中心 O', [['点 A', '垂直二等分線が通るのは、AB のまん中だよ'], ['点 B', '垂直二等分線が通るのは、AB のまん中だよ']]),
  });
  return b.done({ answer: '弦の垂直二等分線は、円の中心を通る', check: '紙にかいた円を、A と B が重なるように折ると、折り目は中心を通る。どの弦でも同じになるので、円の中心をさがすときに使える。', doneGoal: '性質がわかった！' });
};

/** 円と直線。y は中心からのきょり（px） */
const lnFig = (y: number, o: { r?: boolean; q?: boolean; n?: string } = {}): Scene => {
  const c: P2 = [W / 2, 116],
    q = 68,
    Y = c[1] - y;
  const x = y < q ? Math.sqrt(q * q - y * y) : 0;
  return pic(
    204,
    [
      circ('C', c, q, {}),
      seg('l', [34, Y], [W - 34, Y], { pen: 'b', w: 3, hot: y === q }),
      txt('ln', [W - 34, Y], 'ℓ', { pen: 'b', dx: 13 }),
      o.r && seg('r', c, [c[0], Y], { pen: 'a', w: 3 }),
      o.q && { k: 'ang' as const, id: 'q', c: [c[0], Y] as const, a0: 0, a1: 90, right: true, pen: 'e' as const, hot: true },
      y < q && dotp('P', [c[0] - x, Y], { pen: 'e', r: 5 }),
      y < q && dotp('Q', [c[0] + x, Y], { pen: 'e', r: 5 }),
      y === q && dotp('P', [c[0], Y], { pen: 'e', r: 5.5 }),
      y === q && dotp('Q', [c[0], Y], { pen: 'e', r: 5.5 }),
      y === q && txt('An', [c[0], Y], 'A', { dy: 14, pen: 'e' }),
      dotp('O', c, { r: 3.4 }),
      txt('On', c, 'O', { dx: -13, dy: -6 }),
      !!o.n && txt('n', [34, 188], o.n, { anchor: 'l', pen: 'e', size: 15, dx: 0 }),
    ],
    y > q ? '円と、円にふれない直線' : y === q ? '円に1点でふれる接線' : '円と2点で交わる直線',
  );
};
const solveTan = (): KitSolution => {
  const b = steps();
  b.start([], { label: '問題の図', desc: '円 O と、直線 $ℓ$ がある。直線を、少しずつずらしてみる', goal: '円と直線の、ふれ方を調べる', fig: lnFig(26) });
  b.add(say('円と直線が、**2点**で交わる'), {
    label: '交わる点を数える',
    goal: '直線が円を通るときの、点の数を見る',
    desc: '直線が円の中を通ると、円周と2つの点で交わる',
    fig: lnFig(26, { n: '"2点で交わる"' }),
    quiz: askT('いま、円と直線が交わる点はいくつ？', '2つ', [['1つ', '直線は、円に入る所と、出る所があるよ'], ['0', '直線は、円の中を通っているよ']]),
  });
  b.add(say('**1点だけ**でふれる直線 … **接線**'), {
    label: '直線を外へずらす',
    goal: '交わる点が1つになるときを見つける',
    desc: '2つの点が近づいて、1つに重なる。このとき、直線は円に **接する** という',
    fig: lnFig(68, { n: '"1点でふれる"' }),
    tween: (t) => lnFig(t < 1 ? 26 + 41.9 * t : 68, { n: t < 1 ? undefined : '"1点でふれる"' }),
    ms: 1500,
    why: why('「接する」と「交わる」は、どうちがう？', '**接する**は、1点だけでふれて、円の中に入らないこと。交わるときは、円の中に入って2点を通る。', [{ play: [lnFig(26), lnFig(50), lnFig(68), lnFig(82)], note: '2点 → 1点 → 0。ちょうど1点になる場所は、1か所だけ', ms: 800 }]),
    quiz: askT('円に1点だけでふれる直線を何という？', '接線', [['弦', '弦は、円周の上の2点を結ぶ線分だよ'], ['直径', '直径は、中心を通る弦だよ'], ['半径', '半径は、中心と円周の上の点を結ぶ線分だよ']]),
  });
  b.add(say('ふれる点 A … **接点**'), {
    label: '接点と中心を結ぶ',
    goal: '接点と、半径の関係を見る',
    desc: '接線が円にふれる点を **接点** という。中心 O と接点 A を結ぶと、半径になる',
    fig: lnFig(68, { r: true }),
    quiz: askT('接線が円にふれる点を何という？', '接点', [['中点', '中点は、線分のまん中の点だよ'], ['頂点', '頂点は、図形のかどの点だよ'], ['中心', '中心は、円のまん中の点 O だよ']]),
  });
  b.add(ctr('#b{ℓ}⊥#a{OA}'), {
    label: '角をたしかめる',
    goal: '半径と接線がつくる角を調べる',
    desc: '円の接線は、**接点を通る半径に垂直**。記号で $ℓ⊥OA$',
    fresh: true,
    fig: lnFig(68, { r: true, q: true }),
    why: whyTan(),
    quiz: askT('接線と、接点を通る半径の関係は？', '垂直（$ℓ⊥OA$）', [['平行（$ℓ//OA$）', '接線と半径は、点 A で出会っているよ'], ['長さが等しい', '直線は、どこまでものびている。長さはくらべられないよ']]),
  });
  return b.done({ answer: '円の接線は、接点を通る半径に垂直', check: '自転車のタイヤと地面を思いうかべよう。タイヤは地面に1点でふれていて、中心から、その点へまっすぐ下ろした線は、地面と垂直になっている。', doneGoal: '接線の性質がわかった！' });
};

const SOLVE: Record<Topic, () => KitSolution> = { arc: solveArc, twice: solveTwice, perp: solvePerp, tan: solveTan };
const FIG: Record<Topic, () => Scene> = { arc: () => abFig({ alt: '円Oと、周の上の2点A、B' }), twice: () => twFig(50, { chord: true }), perp: () => ppFig({}), tan: () => lnFig(26) };
const TEXT: Record<Topic, string> = {
  arc: '円 O の周の上に、2点 A、B がある。**弧 AB・弦 AB・中心角・おうぎ形**は、それぞれどこ？',
  twice: '同じ円で、おうぎ形の中心角を **2倍** にする。弧の長さ・面積・弦の長さは、それぞれ2倍になる？',
  perp: '円 O に弦 AB をひいた。**弦 AB の垂直二等分線**は、どこを通る？',
  tan: '円 O に直線を近づけていく。**1点だけでふれる**のは、どんなとき？',
};
export const wordK: Def<Word> = {
  kind: { k: 'word', name: 'ことばと性質', group: '円', sub: '弧・弦・中心角・接線', form: '{a}', f: [], o: [{ name: '調べること', items: T_ITEMS }], ex: [vals('word', [], ['arc']), vals('word', [], ['twice']), vals('word', [], ['perp']), vals('word', [], ['tan'])] },
  read: (v) => ({ t: rOpt(v, 0, ['arc', 'twice', 'perp', 'tan']) }),
  text: (d) => T_ITEMS.find((x) => x.v === d.t)!.t,
  ask: (d) => ({ text: TEXT[d.t] }),
  start: (d) => ({ arc: '円に関することばを、図とつなげる', twice: '何が2倍になるかを調べる', perp: '垂直二等分線が通る点を見つける', tan: '円と直線のふれ方を調べる' })[d.t],
  fig: (d) => FIG[d.t](),
  solve: (d) => SOLVE[d.t](),
};

/* ---- draw：作図 ---- */

type DT = 'cen' | 'tan' | 'tri';
interface Draw {
  t: DT;
}
const D_ITEMS = [
  { v: 'cen', t: '円の中心を求める' },
  { v: 'tan', t: '円の接線をひく' },
  { v: 'tri', t: '3つの点を通る円をかく' },
];
/** コンパスの線：c を中心に、点 p のあたりだけにかく、短い弧 */
const mk = (id: string, c: P2, p: P2, hot = false, o = 1): El => arc(id, c, dist(c, p), dirOf(c, p) - 13, dirOf(c, p) + 13, { pen: 'b', w: 2.4, hot, o });
/** 線分 AB の垂直二等分線の、コンパスの線と直線 */
interface Bis {
  p: P2;
  q: P2;
  els: (id: string, st: number) => Es;
}
const bis = (A: P2, B: P2, k = 0.62, ext: [number, number] = [14, 14]): Bis => {
  const rr = dist(A, B) * k,
    [p, q] = circleCircle(A, rr, B, rr);
  const u = unit(sub(q, p));
  return {
    p,
    q,
    els: (id, st) => [
      st >= 1 && mk(`${id}a1`, A, p, st === 1),
      st >= 1 && mk(`${id}a2`, A, q, st === 1),
      st >= 2 && mk(`${id}b1`, B, p, st === 2),
      st >= 2 && mk(`${id}b2`, B, q, st === 2),
      st >= 2 && dotp(`${id}p`, p, { pen: 'e', r: 3.6 }),
      st >= 2 && dotp(`${id}q`, q, { pen: 'e', r: 3.6 }),
      st >= 3 && seg(`${id}l`, vadd(p, mul(u, -ext[0])), vadd(q, mul(u, ext[1])), { pen: 'd', w: 2.6, hot: st === 3 }),
    ],
  };
};
const compassWhy = (): Why =>
  why('なぜ、この線が垂直二等分線になるの？', '同じ半径でかいた弧の交点は、A からも B からも**同じきょり**。そういう点を2つ見つけて結べば、垂直二等分線になる。', [
    {
      play: [1, 2, 3].map((st) => {
        const A: P2 = [96, 90],
          B: P2 = [247, 90],
          s = bis(A, B);
        return pic(196, [seg('ab', A, B, { w: 2.4 }), dotp('A', A), dotp('B', B), txt('An', A, 'A', { dx: -14 }), txt('Bn', B, 'B', { dx: 14 }), s.els('m', st), st === 3 && [seg('x1', A, s.p, { pen: 'a', w: 1.4, dash: true }), seg('x2', B, s.p, { pen: 'a', w: 1.4, dash: true }), seg('x3', A, s.q, { pen: 'a', w: 1.4, dash: true }), seg('x4', B, s.q, { pen: 'a', w: 1.4, dash: true })]], '線分ABの垂直二等分線の作図');
      }),
      note: '点線の4本は、どれも同じ長さ。ひし形の対角線は、垂直に交わって、まん中で切り合う',
      ms: 900,
    },
  ], 'A を中心にしたときと、B を中心にしたときで、**コンパスのはばを変えない**こと。');

const cenFig = (s1: number, s2: number, o: { O?: boolean } = {}): Scene => {
  const A = polar(O, R, 152),
    B = polar(O, R, 236),
    C = polar(O, R, 304),
    D = polar(O, R, 28);
  const m1 = bis(A, B, 0.55, [10, 58]),
    m2 = bis(C, D, 0.55, [10, 58]);
  /* 交点の並びは、円の外 → 中 の順にする（直線を中心の先までのばすため） */
  const fix = (m: Bis, P: P2, Q: P2): Bis => (dist(m.p, O) >= dist(m.q, O) ? m : bis(Q, P, 0.55, [10, 58]));
  const a = fix(m1, A, B),
    b = fix(m2, C, D);
  const pt = (n: string, p: P2): Es => [dotp(n, p), txt(`${n}n`, polar(O, R + 14, dirOf(O, p)), n)];
  return pic(
    214,
    [
      circ('C', O, R, {}),
      s1 >= 0 && [seg('ab', A, B, { pen: 'c', w: 2.8, hot: s1 === 0 }), ...pt('A', A), ...pt('B', B)],
      a.els('m', s1),
      s2 >= 0 && [seg('cd', C, D, { pen: 'c', w: 2.8, hot: s2 === 0 }), dotp('CC', C), txt('CCn', polar(O, R + 14, dirOf(O, C)), 'C'), ...pt('D', D)],
      b.els('n', s2),
      o.O && dotp('O', O, { pen: 'e', r: 6 }),
      o.O && txt('On', O, 'O', { dy: -18, pen: 'e', bold: true, size: 17 }),
    ],
    `円${s1 >= 0 ? 'と弦AB' : ''}${s1 >= 3 ? 'の垂直二等分線' : ''}${s2 >= 0 ? '、弦CD' : ''}${s2 >= 3 ? 'の垂直二等分線' : ''}${o.O ? '。2本の交点が中心O' : ''}`,
  );
};
const drawCen = (): KitSolution => {
  const b = steps();
  b.start([], { label: '問題の図', desc: '円だけがあって、中心がわからない。定規とコンパスで、中心をさがす', goal: '円の中心を、作図で見つける', fig: cenFig(-1, -1) });
  b.add(say('① 弦 AB をひく'), { label: '弦を1本ひく', goal: '中心を通る線を見つける準備をする', desc: '円周の上に、2点 A、B をとって結ぶ。場所は、どこでもよい', fig: cenFig(0, -1), why: whyPerp(), quiz: askT('円の中心を見つけるのに、使える性質は？', '弦の垂直二等分線は、中心を通る', [['接線は、半径に垂直', 'まだ接線も半径もないよ。円の上の点から考えよう'], ['いちばん長い弦は、直径', '目で見て、いちばん長い弦をさがすのは、正確ではないよ'], ['弧の長さは、中心角に比例', '中心角は、中心がわからないとはかれないよ']]) });
  const sub1 = '弦 AB の **垂直二等分線** をひく。中心は、この線の上のどこかにある';
  b.group({ label: '垂直二等分線をひく', goal: '中心が乗っている線を、1本かく', desc: sub1, quiz: askT('垂直二等分線の作図で、はじめにすることは？', 'A と B を中心に、同じ半径の弧をかく', [['AB のまん中を、目ではかって決める', '作図では、目もりや目分量は使わないよ'], ['A だけを中心に、円をかく', 'B からも同じきょりの点を見つけたいね']]) });
  b.step(say('② A を中心に、弧をかく'), { label: 'Aを中心に弧をかく', desc: 'コンパスを、AB の半分より大きく開く。A を中心にして、AB の両がわに弧をかく', fig: cenFig(1, -1) });
  b.step(say('③ B を中心に、同じ半径の弧をかく'), { label: 'Bを中心に弧をかく', desc: 'コンパスの開きを**変えないで**、B を中心に弧をかく。交点が2つできる', fig: cenFig(2, -1), why: compassWhy() });
  b.step(say('④ 2つの交点を結ぶ'), { label: '交点を結ぶ', desc: '交点を通る直線が、AB の垂直二等分線。中心は、この直線の上にある', fig: cenFig(3, -1) });
  b.group({ label: 'もう1本の弦でも同じに', goal: '中心が乗っている線を、もう1本かく', desc: 'ちがう向きの弦 CD をひいて、その **垂直二等分線** もひく', quiz: askT('中心を1点に決めるには、どうする？', '別の弦をひいて、垂直二等分線をもう1本かく', [['線の上の、まん中あたりの点にする', '目分量では、正確な中心にならないよ'], ['AB に平行な弦をひく', '平行な弦だと、垂直二等分線が同じ線になって、1点に決まらないよ']]) });
  b.step(say('⑤ 弦 CD をひく'), { label: 'もう1本の弦をひく', desc: 'AB と平行にならないように、弦 CD をひく', fig: cenFig(3.5, 0) });
  b.step(say('⑥ CD の垂直二等分線をひく'), {
    label: '同じように作図する',
    desc: 'C、D を中心に同じ半径の弧をかいて、交点を結ぶ',
    fig: cenFig(3.5, 3),
    why: why('なぜ、弦が2本いるの？', '1本の線だけでは、中心は「この線の上のどこか」としかわからない。**2本が交わる所**なら、1点に決まる。', [{ play: [cenFig(3.5, -1), cenFig(3.5, 3.5, { O: true })], note: 'どちらの線の上にもある点は、交点だけ', ms: 1200 }]),
  });
  b.add(say('⑦ 2本の交点が、中心 **O**'), { label: '交点が中心になる', goal: '2本の線の交点を見つける', desc: 'どちらの直線の上にもある点が、円の中心 O', fig: cenFig(3.5, 3.5, { O: true }), quiz: askT('円の中心は、どこ？', '2本の垂直二等分線の交点', [['弦 AB のまん中', 'AB のまん中は、中心から少しはなれているよ'], ['弦 AB と弦 CD の交点', '弦どうしは、交わらないこともあるよ']]) });
  return b.done({ answer: '2本の弦の垂直二等分線の交点が、円の中心 O', check: '見つけた O にコンパスのはりを置いて、OA の長さで円をかくと、もとの円にぴったり重なる。', doneGoal: '中心が見つかった！' });
};

const tanD = (st: number): Scene => {
  const c: P2 = [104, 104],
    q = 58,
    A: P2 = [c[0] + q, c[1]],
    k = 40;
  const P: P2 = [A[0] - k, A[1]],
    Q: P2 = [A[0] + k, A[1]];
  const [u] = circleCircle(P, 64, Q, 64);
  return pic(
    214,
    [
      circ('C', c, q, {}),
      st >= 1 && seg('l', c, [W - 40, c[1]], { pen: 'a', w: 2.6, hot: st === 1 }),
      st >= 2 && [arc('s1', A, k, 166, 194, { pen: 'b', w: 2.4, hot: st === 2 }), arc('s2', A, k, -14, 14, { pen: 'b', w: 2.4, hot: st === 2 }), dotp('P', P, { pen: 'e', r: 4 }), dotp('Q', Q, { pen: 'e', r: 4 }), txt('Pn', P, 'P', { dy: 16, dx: -4 }), txt('Qn', Q, 'Q', { dy: 16, dx: 6 })],
      st >= 3 && [mk('p1', P, u, st === 3), mk('q1', Q, u, st === 3), dotp('Rp', u, { pen: 'e', r: 4 }), txt('Rn', u, 'R', { dx: 21, dy: -4 })],
      st >= 4 && seg('t', [A[0], A[1] - 88], [A[0], A[1] + 92], { pen: 'd', w: 3.4, hot: true }),
      st >= 5 && poly('rt', [[A[0] + 12, A[1]], [A[0] + 12, A[1] + 12], [A[0], A[1] + 12]], { open: true, pen: 'e', w: 2 }),
      dotp('O', c, { r: 3.6 }),
      txt('On', c, 'O', { dx: -13 }),
      dotp('A', A, { r: 4.4 }),
      txt('An', A, 'A', { dx: 11, dy: st >= 1 ? 16 : 0 }),
    ],
    `円Oと、周の上の点A${st >= 1 ? '。直線OA' : ''}${st >= 4 ? '。Aを通る垂線が接線' : ''}`,
  );
};
const drawTan = (): KitSolution => {
  const b = steps();
  b.start([], { label: '問題の図', desc: '円 O の周の上に、点 A がある。A を通る接線を、定規とコンパスでひく', goal: '点 A を通る接線を作図する', fig: tanD(0) });
  b.add(say('① 半直線 **OA** をひく'), {
    label: '半径をのばす',
    goal: '接線と垂直になる線を用意する',
    desc: 'O と A を結び、A の先まで**のばす**。接線は、この直線に垂直になる',
    fig: tanD(1),
    why: whyTan(),
    quiz: askT('接線をひくのに、使う性質は？', '接線は、接点を通る半径に垂直', [['弦の垂直二等分線は、中心を通る', 'それは、中心をさがすときに使うよ'], ['中心角と弧の長さは、比例する', '長さではなく、線の向きを考えよう']]),
  });
  b.group({
    label: 'Aを通る垂線を作図する',
    goal: 'A を通って、OA に垂直な直線をかく',
    desc: 'A の左右に同じきょりの点 P、Q をとり、そこから **垂線** を作図する',
    quiz: askT('A を通って OA に垂直な線を、どうやってひく？', 'A の両がわに同じきょりの点をとって、弧をかく', [['三角定規で、直角に見えるようにひく', '作図で使うのは、定規（線をひくだけ）とコンパスだよ'], ['円にさわるように、目で合わせてひく', '目分量だと、少しずれて2点で交わってしまうよ']]),
  });
  b.step(say('② A を中心に弧をかき、P、Q をとる'), { label: 'PとQをとる', desc: 'A を中心に、同じ半径の弧を両がわにかく。直線 OA との交点を P、Q とする', fig: tanD(2), why: why('なぜ、半径をのばしておくの？', 'A の**両がわ**に、同じきょりの点をとりたいから。外がわに線がないと、Q がとれない。', [{ play: [tanD(1), tanD(2)], note: 'AP と AQ は、同じ長さ', ms: 1000 }], '半径を延長しないまま、垂線をかこうとしないこと。') });
  b.step(say('③ P、Q を中心に、同じ半径の弧をかく'), { label: '交点Rを見つける', desc: 'P、Q を中心に、**同じ半径**の弧をかいて、交点を R とする', fig: tanD(3) });
  b.add(say('④ 直線 **AR** をひく … 接線'), {
    label: 'AとRを結ぶ',
    goal: '接線をかく',
    desc: '直線 AR は、OA に垂直。だから、円 O の接線になる',
    fig: tanD(5),
    ms: 1100,
    why: why('なぜ、AR は OA に垂直なの？', 'A も R も、P と Q から**同じきょり**にある。だから AR は、線分 PQ の垂直二等分線になる。', [{ lines: [eq('AP', 'AQ'), eq('RP', 'RQ')], note: '同じ開きのコンパスでかいたので、どちらも等しい' }]),
    quiz: askT('接線になるのは、どの直線？', '直線 AR', [['直線 PR', 'P は、円の中の点。A を通っていないよ'], ['直線 OR', 'A を通っていて、OA に垂直な線をえらぼう']]),
  });
  return b.done({ answer: 'A を通り、OA に垂直な直線 AR が接線', check: '接線は、点 A いがいでは円にふれない。分度器をあてると、OA と AR の角は $90°$ になっている。', doneGoal: '接線がひけた！' });
};

const triD = (s1: number, s2: number, o: { O?: boolean; c?: boolean; ab?: boolean; r?: boolean } = {}): Scene => {
  const c: P2 = [W / 2, 108],
    q = 80;
  const A = polar(c, q, 122),
    B = polar(c, q, 206),
    C = polar(c, q, 318);
  const far = (P: P2, Q: P2, k: number, e: [number, number]): Bis => {
    const m = bis(P, Q, k, e);
    return dist(m.p, c) >= dist(m.q, c) ? m : bis(Q, P, k, e);
  };
  const m1 = far(A, B, 0.6, [8, 52]),
    m2 = far(B, C, 0.53, [2, 62]);
  const nm = (n: string, p: P2): Es => [dotp(n, p, { r: 5 }), txt(`${n}n`, polar(c, q + 16, dirOf(c, p)), n)];
  return pic(
    216,
    [
      o.c && circ('Z', c, q, { pen: 'e', w: 3, hot: true }),
      s1 >= 0 && seg('ab', A, B, { w: 2 }),
      s2 >= 0 && seg('bc', B, C, { w: 2 }),
      m1.els('m', s1),
      m2.els('n', s2),
      o.r && [seg('ra', c, A, { pen: 'a', w: 2, tick: 1 }), seg('rb', c, B, { pen: 'a', w: 2, tick: 1 }), seg('rc', c, C, { pen: 'a', w: 2, tick: 1 })],
      nm('A', A),
      nm('B', B),
      nm('C', C),
      o.O && dotp('O', c, { pen: 'e', r: 5.5 }),
      o.O && txt('On', c, 'O', { dx: 17, dy: -10, pen: 'e', bold: true }),
    ],
    `3点A、B、C${o.O ? 'から同じきょりの点O' : ''}${o.c ? 'を中心にして、3点を通る円' : ''}`,
  );
};
const drawTri = (): KitSolution => {
  const b = steps();
  b.start([], { label: '問題の図', desc: '一直線上にない3つの点 A、B、C。この3点を、全部通る円をかきたい', goal: '円の中心になる点を見つける', fig: triD(-1, -1) });
  b.add(ctr('OA=OB=OC'), {
    label: '中心の条件を考える',
    goal: '中心が、どんな点かを決める',
    desc: '3点が同じ円の上にあるなら、中心 O から3点までのきょりは、どれも**半径で等しい**',
    fig: triD(0, 0),
    why: why('なぜ、きょりが等しい点をさがすの？', '円は、中心から同じきょりの点の集まり。3点から同じきょりの点が見つかれば、そこにはりを置いて、円がかける。', [{ play: [triD(-1, -1), triD(3.5, 3.5, { O: true, r: true })], note: '3本の線分の長さが、どれも同じになる点', ms: 1200 }]),
    quiz: askT('3点を通る円の中心は、どんな点？', '3点から同じきょりにある点', [['3点のまん中あたりの点', '「あたり」では、正確な円がかけないよ'], ['A と C を結んだ線分のまん中', 'B までのきょりも、同じでないといけないよ']]),
  });
  b.group({ label: 'ABの垂直二等分線をひく', goal: 'A と B から同じきょりの点を集める', desc: 'A、B から同じきょりの点は、AB の **垂直二等分線** の上にある', quiz: askT('A と B から同じきょりの点は、どこ？', '線分 AB の垂直二等分線の上', [['線分 AB の上の、どの点でも', '線分の上で同じきょりなのは、まん中だけだよ'], ['∠ABC の二等分線の上', '角の二等分線は、2つの辺から同じきょりの点の集まりだよ']]) });
  b.step(say('① A、B を中心に、同じ半径の弧をかく'), { label: '弧をかく', desc: 'コンパスの開きを変えないで、A と B を中心に弧をかく', fig: triD(2, 0), why: compassWhy() });
  b.step(say('② 交点を結ぶ'), { label: '交点を結ぶ', desc: 'この直線の上の点なら、A と B から同じきょり', fig: triD(3, 0) });
  b.add(say('③ BC の垂直二等分線もひく'), { label: 'BCも同じようにする', goal: 'B と C から同じきょりの点を集める', desc: 'B、C を中心に同じ半径の弧をかいて、交点を結ぶ', fig: triD(3.5, 3), quiz: askT('次に、どの線をひく？', '線分 BC の垂直二等分線', [['∠ABC の二等分線', '角の二等分線は、2つの辺から同じきょりの点の集まりだよ'], ['A から BC にひいた垂線', '垂線では、きょりが等しい点は見つからないよ']]) });
  b.add(say('④ 交点 **O** を中心に、円をかく'), {
    label: '交点を中心に円をかく',
    goal: '見つけた中心で、円をかく',
    desc: '交点 O は、3点から同じきょり。OA を半径にして円をかくと、B も C も通る',
    fig: triD(3.5, 3.5, { O: true, c: true }),
    ms: 1300,
    why: why('2本だけで、いいの？', 'AB の線の上だから $OA=OB$。BC の線の上だから $OB=OC$。つなげると、$OA=OB=OC$ になる。', [{ lines: [eq('OA', 'OB'), eq('OB', 'OC'), eq('OA', 'OB=OC')], note: 'CA の垂直二等分線も、同じ点 O を通る' }]),
    quiz: askT('円の中心は、どこ？', '2本の垂直二等分線の交点', [['線分 AB のまん中', 'C までのきょりが、ちがってしまうよ'], ['点 B', 'B は、円周の上の点になるよ']]),
  });
  return b.done({ answer: 'AB と BC の垂直二等分線の交点 O を中心に、半径 OA の円をかく', check: 'コンパスを OA の長さに開いたまま、B と C にあててみる。どちらもぴったり合えば、正しくかけている。', doneGoal: '3点を通る円がかけた！' });
};
const DS: Record<DT, () => KitSolution> = { cen: drawCen, tan: drawTan, tri: drawTri };
const DT_TEXT: Record<DT, string> = {
  cen: '中心がわからない円がある。定規とコンパスで、**円の中心**を作図しよう。',
  tan: '円 O の周の上に、点 A がある。**A を通る円 O の接線**を、定規とコンパスで作図しよう。',
  tri: '一直線上にない3つの点 A、B、C がある。**3点を通る円**を、定規とコンパスで作図しよう。',
};
export const drawK: Def<Draw> = {
  kind: { k: 'draw', name: '円の作図', group: '円', sub: '中心・接線・3点を通る円', form: '{a}', f: [], o: [{ name: '作図', items: D_ITEMS }], ex: [vals('draw', [], ['cen']), vals('draw', [], ['tan']), vals('draw', [], ['tri'])], note: '使うのは、定規（線をひく）とコンパスだけ' },
  read: (v) => ({ t: rOpt(v, 0, ['cen', 'tan', 'tri']) }),
  text: (d) => `作図：${D_ITEMS.find((x) => x.v === d.t)!.t}`,
  ask: (d) => ({ text: DT_TEXT[d.t] }),
  start: (d) => ({ cen: '円の中心を、作図で見つける', tan: '点 A を通る接線を作図する', tri: '3点を通る円を作図する' })[d.t],
  fig: (d) => (d.t === 'cen' ? cenFig(-1, -1) : d.t === 'tan' ? tanD(0) : triD(-1, -1)),
  solve: (d) => DS[d.t](),
};
export const WORDS: Def[] = [wordK, drawK];
export { ppFig, twFig };
