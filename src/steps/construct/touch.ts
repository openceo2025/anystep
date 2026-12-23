/* 円の接線の作図・接線と角度・直線や角の2辺に接する円の作図。どれも「接線は、接点を通る半径に垂直」を使う。 */
import { UserError } from '../../core/step.ts';
import { dist, mid, polar, type P2 } from '../../figure/geom.ts';
import { ctr, eq } from '../../kit/line.ts';
import { until } from '../../kit/rng.ts';
import { chooseVal } from '../../kit/value.ts';
import { rOpt, vals } from '../../kit/vals.ts';
import { ellAt } from './basic.ts';
import { an, area, at, choose, cm, cut, dg, doAB, doOn, doOut, eqs, ln, M, NAMES, np, num, numField, pt, room, rule, say, square, to, Work, type Sub } from './hands.ts';
import { cir, full, nameAt, Pad, round, type It } from './pad.ts';
import * as Y from './whys.ts';

/* ---- 円周の上の点を通る接線 ---- */

interface Tan {
  deg: number;
  r: number;
}
function tanPts(p: Tan): { O: P2; P: P2; r: number; u: P2; up: P2; h: number } {
  const h = 226,
    r = 62,
    u: P2 = [Math.cos((p.deg * Math.PI) / 180), Math.sin((p.deg * Math.PI) / 180)];
  const O = at([171, 113], u, -30),
    P = at(O, u, r);
  /* 弧の交点は、紙の広いほうにつくる */
  const v: P2 = [-u[1], u[0]],
    w: P2 = [u[1], -u[0]];
  return { O, P, r, u, up: room(P, v, h) >= room(P, w, h) ? v : w, h };
}
export const tan: Sub<Tan> = {
  kind: {
    k: 'tan',
    name: '円の接線',
    group: '接線と円',
    sub: '円周の上の点を通る接線',
    form: '半径 {0} cm の円O の、円周の上の点P を通る接線\n（P は、O から見て {1}° の向き）',
    f: [numField('円の半径'), numField('P の向き')],
    ex: [vals('tan', [4, 0]), vals('tan', [5, 60]), vals('tan', [3, 140])],
    note: '向きは、右が $0°$、上が $90°$、左が $180°$、下が $270°$',
  },
  read: (v) => ({ r: num(v, 0, '円の半径', 1, 100, 'cm', '紙に図をかける長さにするため'), deg: num(v, 1, 'P の向き', 0, 360, '°', '360° で、1まわりするため') }),
  pad(p) {
    const { O, P, r, h } = tanPts(p);
    return new Pad(h, [cir('c', O, r), pt('O', O, { dir: p.deg + 180 }), pt('P', P, { r: 4.4, dir: p.deg + 45 })], '円O と、円周の上の点P');
  },
  text: (p) => `円O の、円周の上の点P を通る接線（P は ${p.deg}° の向き）`,
  ask: (p) => ({ text: `半径 ${M(cm(p.r))} の円 $O$ の、円周の上の点 $P$ を通る **接線** を作図しよう。` }),
  start: () => '点P で円O に接する直線をかく',
  solve(p) {
    const w = new Work(this.pad(p)),
      { O, P, u, up, h } = tanPts(p);
    w.start('点 $P$ で、円 $O$ にちょうど1点だけでくっつく直線をかく', { label: '問題の図', desc: '目分量で引くと、ずれてしまう。接線と **半径** の関係を手がかりにしよう', goal: this.start(p) });
    w.group('OP をのばす', '垂線をかくために、半径を外へのばす', '半直線 $OP$ を引く', choose('接線をかくには、どの線をかけばよい？', '$P$ を通る、$OP$ の垂線', [
      ['$OP$ の垂直二等分線', 'それだと、$OP$ のまん中を通る線になる。$P$ を通りたいね'],
      ['円にさわるように、目で見て引いた線', '目分量では、円と2点で交わったり、はなれたりしてしまうよ'],
      ['$P$ を通って、$OP$ に重なる線', 'それは円の中を通る線。接線は、円の外がわで1点だけくっつくよ'],
    ]));
    w.hand('半直線 $OP$ を引く', w.act([rule('op', O, at(P, u, room(P, u, h, 8)), 'k', 'line')]), { label: 'OP をのばす', desc: '**接線は、接点を通る半径に垂直**。$P$ で垂線をかけるように、半径を円の外までのばす', why: Y.tangent() });
    doOn(w, np('P', P), u, up, {
      id: 'ans',
      pen: 'a',
      pen2: 'b',
      look: 'ans',
      r: 38,
      far: 54,
      line: '直線 $OP$',
      goal: 'P を通って、OP に垂直な線をかく',
      quiz: choose('$P$ を通る垂線をかく。はじめに、針をどこにさす？', '$P$', [
        ['$O$', '$O$ を中心にしても、もとの円と同じような円がかけるだけだね。垂線が通る点は？'],
        ['のばした線の、右のはし', '線のはしは、紙に合わせてかいてあるだけ。意味のある点を使おう'],
      ]),
    });
    w.group('垂直をたしかめる', '接線になっているか、たしかめる', '接線と半径は垂直', choose('できた線と円は、何か所でくっついている？', '1か所（点 $P$ だけ）', [['2か所', '$OP$ に垂直な線なら、$P$ のほかの点は、$O$ からもっと遠いよ'], ['1か所もくっついていない', '点 $P$ を通るようにかいたね']]));
    w.note([ctr('OP⊥"接線"')], w.show({ add: [square('s', O, P, at(P, up, 20)), ln('rr', O, P, { pen: 'b', w: 2.8, role: 'mark' })], alt: '半径OPと接線は垂直' }), { label: '垂直をたしかめる', desc: '点 $P$ を **接点** という。$OP$ は、この円の半径', why: Y.reach() });
    return w.done({ answer: '点 $P$ を通る、半直線 $OP$ の垂線が、円 $O$ の **接線**', check: `$O$ から接線までのきょりは、$OP$、つまり半径と同じ ${M(cm(p.r))}。だから、円はちょうど接線にとどく。`, doneGoal: '接線がかけた！' });
  },
  make: (t) => vals('tan', [t.ri(2, 9), t.pick([0, 20, 30, 45, 60, 90, 120, 135, 150, 180, 200, 225, 315, 330])]),
};

/* ---- 直線に接する円 ---- */

interface Tp {
  x: number;
  y: number;
}
function tpPts(p: Tp): { P: P2; A: P2; O: P2; r: number; h: number } {
  const r = (p.x * p.x + p.y * p.y) / (2 * p.y),
    h = 228;
  const lo = Math.min(-r, p.x),
    hi = Math.max(r, p.x);
  const s = Math.min(172 / (2 * r), 270 / (hi - lo));
  const x = 171 - ((lo + hi) / 2) * s,
    y = 40;
  return { P: [x, y], A: [x + p.x * s, y + p.y * s], O: [x, y + r * s], r: r * s, h };
}
export const tp: Sub<Tp> = {
  kind: {
    k: 'tp',
    name: '直線に接する円',
    group: '接線と円',
    sub: '接点と、通る点が決まっている',
    form: '点P で直線ℓ に接し、点A を通る円\n（A は、P から右に {0} cm、ℓ から上に {1} cm）',
    f: [numField('右に', '-.'), numField('上に')],
    ex: [vals('tp', [5, 3]), vals('tp', [-4, 5]), vals('tp', [3, 6])],
    note: '左にあるときは、$-4$ のように、負の数で入れる',
  },
  read(v) {
    const x = num(v, 0, '右への長さ', -20, 20, 'cm', '紙に図をかける長さにするため'),
      y = num(v, 1, '上への長さ', 0, 20, 'cm', '紙に図をかける長さにするため');
    if (y === 0) throw new UserError('A が ℓ の上にあると、P で接する円は A を通れません。上への長さを、0 より大きくしてください');
    const q = tpPts({ x, y });
    if (dist(q.P, q.A) < 58) throw new UserError('この数だと、円がとても大きくなって、A と P がくっついて見えます。上への長さを、もう少し大きくしてください');
    return { x, y };
  },
  pad(p) {
    const { P, A, h } = tpPts(p),
      a: P2 = [8, P[1]],
      b: P2 = [335, P[1]];
    return new Pad(h, [ln('l', a, b), nameAt('ℓ', ellAt(a, b)), pt('P', P, { dir: 230, r: 4.4 }), pt('A', A, { r: 4.4, dir: p.x < 0 ? 180 : 0 })], '直線ℓ と、その上の点P、ℓ の上がわの点A');
  },
  text: () => '点P で直線ℓ に接し、点A を通る円の作図',
  ask: () => ({ text: '点 $P$ で直線 $ℓ$ に **接し**、点 $A$ を **通る** 円を作図しよう。' }),
  start: () => 'P で ℓ に接して、A も通る円をかく',
  solve(p) {
    const w = new Work(this.pad(p)),
      { P, A, O, h } = tpPts(p);
    w.start([say('中心の条件は2つ'), say('① $P$ で $ℓ$ に接する'), say('② $P$ と $A$ を通る')], { label: '条件を分ける', desc: '円をかくには、**中心** と **半径** がいる。まず、中心のある線を2本さがす', goal: this.start(p) });
    doOn(w, np('P', P), [1, 0], [0, 1], {
      id: 'k1',
      pen: 'a',
      pen2: 'b',
      r: Math.min(40, P[0] - 14, 329 - P[0]),
      far: 58,
      span: [[P[0], 8], [P[0], h - 8]],
      label: '条件①の線をかく',
      goal: 'P で接する円の、中心がある線をかく',
      quiz: choose('点 $P$ で $ℓ$ に接する円の中心は、どの線の上？', '$P$ を通る、$ℓ$ の垂線', [
        p.x !== 0 && ['$A$ を通る、$ℓ$ の垂線', '接線と垂直なのは、**接点** を通る半径。接点はどの点かな？'],
        ['直線 $ℓ$', '中心が $ℓ$ の上にあると、円は $ℓ$ と2点で交わってしまうよ'],
      ]),
      why: Y.onRadius(),
    });
    w.group('条件②の線をかく', 'P と A から等しいきょりの線をかく', '線分 $PA$ の垂直二等分線をかく', choose('円が $P$ と $A$ を通る。中心は、どの線の上？', NAMES.pb('P', 'A'), [
      p.x !== 0 && ['直線 $PA$', '中心が $PA$ の上にあるのは、$PA$ が直径のときだけだよ'],
      p.x === 0 && ['$P$ から上へ引いた、すきな長さの線', '$A$ からのきょりも、そろえたいね'],
      ['$PA$ と $ℓ$ がつくる角の二等分線', '角の二等分線は「2つの **辺** から等しい」とき。ここは「2つの **点**」だね'],
    ]));
    w.hand('線分 $PA$ を引く', w.act([rule('pa', P, A, 'k', 'line')]), { label: 'P と A を結ぶ', desc: 'この線分の垂直二等分線をかく' });
    pbIn(w, P, A, 'k2', 'c', O);
    w.group('中心と半径を決める', '2本の線の交点を中心に、円をかく', '交点 $O$ を中心に、$OP$ を半径とする円をかく', choose('円の半径は、どの長さ？', '$OP$', [['$PA$', '$PA$ は、円の上の2点を結ぶ線。中心から始まる長さは？'], p.x !== 0 && ['$PA$ の半分', '$PA$ が直径とはかぎらないね']]));
    w.hand('2本の線の交点を $O$ とする', w.show({ add: [pt('O', O, { pen: 'e', r: 5.2, dir: p.x < 0 ? 0 : 180 })], alt: '2本の線の交点O が、円の中心' }), { label: '中心を決める', desc: 'どちらの条件にも合う点は、ここだけ', why: Y.bothLines() });
    w.hand('$O$ を中心、半径 $OP$ の円をかく', w.act([round('ans', O, P, 'e', true)]), { label: '円をかく', desc: '$P$ で $ℓ$ に接して、$A$ も通る' });
    w.note([ctr('OP=OA, OP⊥ℓ')], w.show({ add: [eqs('e1', O, P, 1, 'b'), eqs('e2', O, A, 1, 'b'), square('s', [335, P[1]], P, O, 'b')], alt: 'OP と OA は半径。OP は直線ℓ と垂直' }), { label: '条件をたしかめる', desc: '$OP$ と $OA$ は、どちらも半径。$OP$ は $ℓ$ に垂直' });
    return w.done({ answer: '$P$ を通る $ℓ$ の垂線と、$PA$ の垂直二等分線の交点 $O$ を中心とする、半径 $OP$ の円', check: '$OA$ の長さを、コンパスで $OP$ とくらべてみよう。同じ長さだから、円は $A$ もちょうど通る。', doneGoal: '条件に合う円がかけた！' });
  },
  make: (t) =>
    until(() => {
      const x = t.nz(-7, 7),
        y = t.ri(2, 8);
      const q = tpPts({ x, y });
      return dist(q.P, q.A) < 72 || Math.abs(x) < 2 ? null : vals('tp', [x, y]);
    }),
};
/** まとまりの中の、垂直二等分線の2手 */
function pbIn(w: Work, A: P2, B: P2, id: string, pen: 'a' | 'c', avoid: P2): void {
  const m = mid(A, B),
    u = to(A, B),
    n: P2 = [-u[1], u[0]],
    n2: P2 = [u[1], -u[0]],
    h = w.pad.h;
  const top = Math.min(room(m, n, h), room(m, n2, h)),
    k = dist(m, avoid);
  let s = Math.max(24, Math.min(dist(A, B) * 0.45, 60, top));
  /* 弧の交点が、円の中心に重ならないようにする */
  if (Math.abs(k - s) < 18) s = k + 20 <= top ? k + 20 : k - 20 >= 20 ? k - 20 : s;
  const X = at(m, n, s),
    Z = at(m, n2, s);
  w.hand('$P$、$A$ を中心に、同じ幅の弧をかく', w.act([cut(`${id}A`, A, [X, Z], pen), cut(`${id}B`, B, [X, Z], pen)], { add: [pt('', X, { id: `${id}x`, r: 3, pen }), pt('', Z, { id: `${id}z`, r: 3, pen })] }), { label: '両はしから同じ幅の弧', desc: '幅は $PA$ の半分より広くして、変えない' });
  w.hand('2つの交点を結ぶ', w.act([rule(id, at(m, n, Math.max(s, room(m, n, h, 8))), at(m, n2, Math.max(s, room(m, n2, h, 8))), pen, 'line')]), { label: '交点を結ぶ', desc: 'この線の上の点は、$P$ と $A$ から同じきょりにある', why: Y.pbDist({ n: 'P', p: A }, { n: 'A', p: B }, X, Z) });
}

interface Tc {
  d: number;
  tilt: number;
}
function tcPts(p: Tc): { O: P2; a: P2; b: P2; h: number; H: P2; u: P2 } {
  const h = 230,
    t = p.tilt % 180,
    u: P2 = [Math.cos((t * Math.PI) / 180), Math.sin((t * Math.PI) / 180)];
  let up: P2 = [-u[1], u[0]];
  if (up[1] < -1e-9) up = [-up[0], -up[1]];
  const H = at([171, 115], up, -44),
    [a, b] = full(H, at(H, u, 10), h, 8);
  return { O: at(H, up, 76), a, b, h, H, u };
}
export const tc: Sub<Tc> = {
  kind: {
    k: 'tc',
    name: '中心が決まった円',
    group: '接線と円',
    sub: '点O を中心に、直線に接する円',
    form: '直線ℓ から {0} cm はなれた点O を中心として、\nℓ に接する円（ℓ のかたむき {1}°）',
    f: [numField('O と ℓ のきょり'), numField('ℓ のかたむき')],
    ex: [vals('tc', [4, 0]), vals('tc', [5, 25]), vals('tc', [3, 160])],
  },
  read: (v) => ({ d: num(v, 0, 'O と ℓ のきょり', 0.5, 100, 'cm', '紙に図をかける長さにするため'), tilt: num(v, 1, 'ℓ のかたむき', 0, 180, '°', '180° で、もとの向きにもどるため') }),
  pad(p) {
    const { O, a, b, h } = tcPts(p);
    return new Pad(h, [ln('l', a, b), nameAt('ℓ', ellAt(a, b)), pt('O', O, { r: 4.4 })], '直線ℓ と、その外の点O');
  },
  text: (p) => `点O を中心に、直線ℓ に接する円の作図（かたむき ${p.tilt}°）`,
  ask: () => ({ text: '点 $O$ を中心として、直線 $ℓ$ に **接する** 円を作図しよう。' }),
  start: () => 'O を中心に、ℓ にちょうど接する円をかく',
  solve(p) {
    const w = new Work(this.pad(p)),
      { O, a, b, H } = tcPts(p);
    w.start('中心は $O$ と決まっている。あとは、**半径** を決めればよい', { label: '問題の図', desc: '半径が長いと $ℓ$ と2点で交わり、短いと $ℓ$ にとどかない。ちょうどの長さをさがす', goal: this.start(p) });
    doOut(w, np('O', O), a, b, {
      id: 'v',
      pen: 'a',
      pen2: 'b',
      full: false,
      goal: 'ちょうどとどく長さを、垂線で決める',
      quiz: choose('ちょうどよい半径は、どうやって決める？', '$O$ から $ℓ$ に垂線を下ろす', [
        ['$O$ から $ℓ$ へ、すきな向きに線を引く', 'ななめの線は、垂線より長い。円が $ℓ$ を通りこしてしまうよ'],
        ['円が $ℓ$ にさわるまで、少しずつ幅を変える', '目分量では、ぴったりにならないね。いちばん短い線は？'],
      ]),
      add: [pt('H', H, { r: 4.4 }), square('s', b, H, O, 'a')],
      tail: '。$ℓ$ との交点を $H$ とする',
      why: Y.reach(),
    });
    w.group('円をかく', '半径 OH の円をかく', '$O$ を中心に、$OH$ を半径とする円をかく', choose('円の半径は、どの長さ？', '$OH$', [['はじめの弧の幅', 'その弧は、$ℓ$ と2点で交わっていたね。接するのは1点だけだよ'], ['$OH$ の2倍', 'それだと、$ℓ$ を通りこしてしまうよ']]));
    w.hand('$O$ を中心、半径 $OH$ の円をかく', w.act([round('ans', O, H, 'e', true)]), { label: '円をかく', desc: '$H$ が **接点**。$ℓ$ は、この円の接線', why: Y.tangent() });
    w.note([eq('OH', cm(p.d)), ctr('OH⊥ℓ')], w.show({ add: [ln('r', O, H, { pen: 'b', w: 2.8, role: 'mark' })], alt: '半径OHは、直線ℓ と垂直' }), { label: '接点をたしかめる', desc: '接点を通る半径と、接線は垂直', why: Y.radius('O', 'なぜ、H は円の上にあるの？', '$OH$ を半径にしたから、$H$ は円の上の点。') });
    return w.done({ answer: '$O$ を中心とする、半径 $OH$ の円（$H$ は $O$ から $ℓ$ に下ろした垂線との交点）', check: `円の半径は、$O$ と $ℓ$ のきょりと同じ ${M(cm(p.d))}。$ℓ$ の上のほかの点は、$O$ からもっと遠いので、円とは $H$ だけでくっつく。`, doneGoal: '直線に接する円がかけた！' });
  },
  make: (t) => vals('tc', [t.ri(2, 9), t.pick([0, 0, 10, 15, 20, 30, 150, 160, 165, 170])]),
};

/* ---- 角の2辺に接する円 ---- */

interface Ta {
  deg: number;
  d: number;
}
function taPts(p: Ta): { O: P2; X: P2; Z: P2; P: P2; I: P2; Q: P2; h: number } {
  const h = 226,
    k = Math.tan((p.deg * Math.PI) / 360);
  const op = Math.min(168, 82 / k, 270 / (1 + k));
  /* 角がひらくほど、円の左はしが頂点に近づくので、頂点を右へ寄せる */
  const O: P2 = [p.deg > 85 ? 96 : 34, 36];
  const len = Math.min(300, (h - 12 - O[1]) / Math.sin((p.deg * Math.PI) / 180), p.deg > 90 ? 110 : 400);
  return { O, X: [332, O[1]], Z: polar(O, len, p.deg), P: [O[0] + op, O[1]], I: [O[0] + op, O[1] + op * k], Q: polar(O, op, p.deg), h };
}
export const ta: Sub<Ta> = {
  kind: {
    k: 'ta',
    name: '角の2辺に接する円',
    group: '接線と円',
    sub: '接点が決まっている円',
    form: '∠XOY＝{0}° の2辺に接し、OX とは\nOP＝{1} cm の点P で接する円',
    f: [numField('∠XOY'), numField('OP')],
    ex: [vals('ta', [60, 5]), vals('ta', [45, 6]), vals('ta', [90, 4])],
  },
  read: (v) => ({ deg: num(v, 0, '∠XOY', 25, 110, '°', '円を、紙の中に見やすくかくため'), d: num(v, 1, 'OP', 1, 100, 'cm', '紙に図をかける長さにするため') }),
  pad(p) {
    const q = taPts(p);
    return new Pad(q.h, [ln('ox', q.O, q.X), ln('oy', q.O, q.Z), pt('O', q.O, { bare: true, dir: 220 }), pt('X', at(q.X, [-1, 0], 8), { bare: true, dir: 270 }), pt('Y', at(q.Z, to(q.Z, q.O), 8), { bare: true, dir: p.deg + 90 }), pt('P', q.P, { dir: 270, r: 4.4 })], `角XOY は ${p.deg}度。辺OX の上に点P`);
  },
  text: (p) => `${p.deg}° の角の2辺に接し、点P が接点の円`,
  ask: (p) => ({ text: `${M(`∠XOY=${dg(p.deg)}`)} の **2つの辺に接する** 円のうち、辺 $OX$ と **点 $P$ で接する** 円を作図しよう。` }),
  start: () => '2辺に接して、接点の1つが P の円をかく',
  solve(p) {
    const w = new Work(this.pad(p)),
      q = taPts(p);
    w.start([say('中心の条件は2つ'), say('① 2辺から等しいきょり'), say('② $P$ が接点')], { label: '条件を分ける', desc: '条件を1つずつ「線」になおして、その交点を中心にする', goal: this.start(p) });
    doAB(w, np('O', q.O), np('X', q.X), np('Y', q.Z), {
      id: 'k1',
      pen: 'a',
      pen2: 'a',
      name: 'XOY',
      r: 46,
      label: '条件①の線をかく',
      goal: '2辺から等しいきょりの線をかく',
      quiz: choose('$OX$ と $OY$ の両方に接する円の中心は、どの線の上？', NAMES.ab('XOY'), [
        ['線分 $XY$ の垂直二等分線', '垂直二等分線は「2つの **点** から等しい」とき。ここは「2つの **辺**」だね'],
        ['$P$ を通る、$OY$ の垂線', '$OY$ のほうの接点は、まだ分からないよ'],
      ]),
      why: Y.abDist('O'),
    });
    doOn(w, np('P', q.P), [1, 0], [0, 1], {
      id: 'k2',
      pen: 'c',
      pen2: 'd',
      line: '辺 $OX$',
      r: Math.min(34, dist(q.O, q.P) - 6),
      far: 46,
      label: '条件②の線をかく',
      goal: 'P が接点になる円の、中心がある線をかく',
      quiz: choose('点 $P$ で $OX$ に接する円の中心は、どの線の上？', '$P$ を通る、$OX$ の垂線', [
        [NAMES.pb('O', 'P'), 'それは $OP$ のまん中を通る線。接点 $P$ を通りたいね'],
        ['辺 $OX$', '中心が $OX$ の上にあると、円は $OX$ と2点で交わってしまうよ'],
      ]),
      why: Y.onRadius(),
    });
    w.group('円をかく', '中心と半径を決めて、円をかく', '交点 $C$ を中心に、$CP$ を半径とする円をかく', choose('円の半径は、どの長さ？', '$CP$', [['$CO$', '$CO$ は、角の頂点までの長さ。円は頂点を通らないよ'], ['$OP$', '$OP$ は、辺の上の長さ。中心から接点までの長さは？']]));
    w.hand('2本の線の交点を $C$ とする', w.show({ add: [pt('C', q.I, { pen: 'e', r: 5.2 })], alt: '2本の線の交点C が、円の中心' }), { label: '中心を決める', desc: 'どちらの条件にも合う点は、ここだけ', why: Y.bothLines() });
    w.hand('$C$ を中心、半径 $CP$ の円をかく', w.act([round('ans', q.I, q.P, 'e', true)]), { label: '円をかく', desc: '中心だけでなく、**半径を決める** のをわすれずに' });
    w.note([ctr('CP⊥OX')], w.show({ add: [ln('r', q.I, q.P, { pen: 'b', w: 2.6, role: 'mark' }), ln('r2', q.I, q.Q, { pen: 'b', w: 2.6, role: 'mark' }), square('s', q.X, q.P, q.I, 'b'), square('s2', q.Z, q.Q, q.I, 'b')], alt: '中心から2つの辺へ下ろした垂線は、どちらも半径' }), { label: '2辺をたしかめる', desc: '$C$ から $OY$ までのきょりも、$CP$ と等しい。だから $OY$ にも接する' });
    return w.done({ answer: '$∠XOY$ の二等分線と、$P$ を通る $OX$ の垂線の交点 $C$ を中心とする、半径 $CP$ の円', check: '紙を、二等分線で折ってみよう。$OX$ と $OY$ が重なって、円も自分自身に重なる。だから、$OY$ にも同じように接している。', doneGoal: '2辺に接する円がかけた！' });
  },
  make: (t) => vals('ta', [t.pick([40, 45, 50, 60, 60, 70, 75, 80, 90]), t.ri(3, 9)]),
};

/* ---- 接線と角度 ---- */

type AK = 'apb' | 'aob' | 'apo' | 'aop';
const AN: Record<AK, string> = { apb: '∠APB', aob: '∠AOB', apo: '∠APO', aop: '∠AOP' };
interface Tq {
  g: AK;
  x: number;
  q: AK;
}
const halfOf = (p: Tq): number => (p.g === 'apb' ? p.x / 2 : p.g === 'aob' ? 90 - p.x / 2 : p.g === 'apo' ? p.x : 90 - p.x);
const angOf = (k: AK, h: number): number => Math.round((k === 'apb' ? 2 * h : k === 'aob' ? 180 - 2 * h : k === 'apo' ? h : 90 - h) * 100) / 100;
function tqPts(p: Tq): { O: P2; P: P2; A: P2; B: P2; r: number; h: number } {
  const h = 226,
    al = halfOf(p),
    s = Math.sin((al * Math.PI) / 180),
    r = Math.min(80, 292 / (1 + 1 / s));
  const op = r / s;
  const x0 = 171 - (op + r) / 2 + r;
  const O: P2 = [x0, h / 2],
    P: P2 = [x0 + op, h / 2];
  return { O, P, A: polar(O, r, 90 - al), B: polar(O, r, al - 90), r, h };
}
/** 点P の角の印の大きさ。角がせまいほど、大きくかかないと数字が入らない */
const apbR = (half: number): number => (half < 16 ? 62 : half < 20 ? 50 : half > 66 ? 20 : 32);
export const tq: Sub<Tq> = {
  kind: {
    k: 'tq',
    name: '接線と角度',
    group: '接線と円',
    sub: '接線⊥半径から角を求める',
    form: '円の外の点P から、円O に2本の接線PA、PB を引く。\n{a}＝{0}° のとき、{b} は？',
    f: [numField('分かっている角')],
    o: [
      { name: '分かっている角', items: (Object.keys(AN) as AK[]).map((v) => ({ v, t: AN[v] })) },
      { name: '求める角', items: (['aob', 'apb', 'aop', 'apo'] as const).map((v) => ({ v, t: AN[v] })) },
    ],
    ex: [vals('tq', [50], ['apb', 'aob']), vals('tq', [130], ['aob', 'apb']), vals('tq', [35], ['apo', 'aop'])],
    note: 'A、B は接点',
  },
  read(v) {
    const g = rOpt(v, 0, ['apb', 'aob', 'apo', 'aop']),
      q = rOpt(v, 1, ['aob', 'apb', 'aop', 'apo']);
    if (g === q) throw new UserError('分かっている角と、求める角が同じです。べつの角をえらんでください');
    const whole = g === 'apb' || g === 'aob';
    const x = num(v, 0, AN[g], 0, 180, '°', whole ? '接点の所に、90° の角が2つあるから' : '三角形の角の和が 180° だから');
    if (x >= (whole ? 180 : 90)) throw new UserError(`${AN[g]} は、${whole ? '180' : '90'}° より小さくしてください（接線と半径のところに、もう 90° の角があるため）`);
    const p = { g, x, q },
      h = halfOf(p);
    if (h < 12 || h > 78) throw new UserError(`この角だと、点P が${h < 12 ? '遠くにはなれて' : '円にくっついて'}、図が見えにくくなります。${AN[g]} を、${whole ? '24° から 156°' : '12° から 78°'} までにしてください`);
    return p;
  },
  pad(p) {
    const q = tqPts(p);
    const e = (T: P2): P2 => at(T, to(q.P, T), Math.min(40, room(T, to(q.P, T), q.h, 8)));
    return new Pad(q.h, [cir('c', q.O, q.r), ln('pa', q.P, e(q.A)), ln('pb', q.P, e(q.B)), pt('O', q.O, { dir: 180 }), pt('P', q.P, { dir: 0 }), pt('A', q.A, { dir: 90 }), pt('B', q.B, { dir: 270 }), ...(p.g === 'apb' ? [an('kapb', q.A, q.P, q.B, { pen: 'a', v: dg(p.x), r: apbR(p.x / 2) })] : [])], `円O と、円の外の点P から引いた2本の接線PA、PB${p.g === 'apb' ? `。∠APB は ${p.x}度` : ''}`);
  },
  text: (p) => `2本の接線と角度（${AN[p.g]}＝${p.x}° のときの ${AN[p.q]}）`,
  ask: (p) => ({ text: `円 $O$ の外の点 $P$ から、2本の **接線** $PA$、$PB$ を引いた（$A$、$B$ は接点）。\n${M(`${AN[p.g]}=${dg(p.x)}`)} のとき、${M(AN[p.q])} の大きさを求めよう。` }),
  start: (p) => `${AN[p.q]} の大きさを求める`,
  solve(p) {
    const w = new Work(this.pad(p)),
      q = tqPts(p),
      half = halfOf(p);
    const pts: Record<AK, [P2, P2, P2]> = { apb: [q.A, q.P, q.B], aob: [q.A, q.O, q.B], apo: [q.A, q.P, q.O], aop: [q.A, q.O, q.P] };
    const mark = (k: AK, v: string, pen: 'a' | 'e' | 'c'): It[] => an(`k${k}`, ...pts[k], { pen, v, r: k === 'apb' || k === 'apo' ? apbR(half) : 24 });
    const V = (k: AK): number => angOf(k, half);
    const isHalf = (k: AK): boolean => k === 'apo' || k === 'aop';
    w.start('接点 $A$、$B$ と、中心 $O$ を結ぶ線に目をつける', { label: '問題の図', desc: '接線と、接点を通る半径。この2本の線がつくる角が、いちばんの手がかり', goal: this.start(p) });
    w.group('半径をかく', '接線と半径の、直角を見つける', '$O$ と、接点 $A$、$B$ を結ぶ', choose('$∠OAP$ の大きさは？', '$90°$', [[M(dg(p.x)), `${M(dg(p.x))} は ${M(AN[p.g])} の大きさ。接線と、接点を通る半径の間の角は？`], ['$60°$', '接線と半径の関係を思い出そう'], ['分からない', '$PA$ は接線、$OA$ は半径だね']]));
    w.note([ctr('∠OAP=∠OBP=90°')], w.show({ add: [ln('oa', q.O, q.A, { pen: 'b', w: 2.4, role: 'mark' }), ln('ob', q.O, q.B, { pen: 'b', w: 2.4, role: 'mark' }), square('sa', q.O, q.A, q.P, 'b'), square('sb', q.O, q.B, q.P, 'b'), mark(p.g, dg(p.x), 'a')], alt: `半径と接線は垂直。${AN[p.g]} は ${p.x}度` }), { label: '半径をかく', desc: '接線は、接点を通る半径に **垂直**', why: Y.tangent() });
    let cur = p.g;
    /* 直線 OP をかくと、大きい角の数字に線がかかる。はじめの角の数字は、線のあとで置きなおす */
    const again = (now: AK): It[][] => (now === p.g ? [] : [mark(p.g, dg(p.x), 'a')]);
    const toHalf = (k: AK): void => {
      /* 半分の角と、全体の角をつなぐ */
      const dbl = !isHalf(k);
      const v = V(k),
        u = V(cur);
      w.group(dbl ? '折ると重なる' : '半分に分ける', `${AN[cur]} から ${AN[k]} を求める`, '直線 $OP$ で折ると、上下がぴったり重なる', chooseVal(`${M(AN[k])} の大きさは？`, M(dg(v)), [
        [M(dg(Math.round((dbl ? u / 2 : u * 2) * 100) / 100)), dbl ? `${M(AN[k])} は、${M(AN[cur])} より大きいはずだね` : `${M(AN[k])} は、${M(AN[cur])} の一部だよ`],
        [M(dg(u)), `${M(AN[k])} と ${M(AN[cur])} は、同じ角ではないよ。図でくらべてみよう`],
        Math.abs(180 - u) > 0 && [M(dg(Math.round((180 - u) * 100) / 100)), 'ここでは、直線 $OP$ で折ったときに重なる角を考えよう'],
      ]));
      w.note([eq(AN[k], dbl ? `${AN[cur]}×2=${dg(v)}` : `${AN[cur]}÷2=${dg(v)}`)], w.show({ hide: [`gk${cur}`, `tk${cur}`, `gk${p.g}`, `tk${p.g}`], add: [ln('op', q.O, q.P, { pen: 'c', w: 2.2, role: 'mark' }), ...again(cur), mark(k, dg(v), k === p.q ? 'e' : 'a')], alt: `直線OPで折ると重なる。${AN[k]} は ${v}度` }), { label: dbl ? '折ると重なる' : '半分に分ける', desc: `上下の三角形は、折ると重なる。だから ${M(dbl ? `${AN[cur]}=∠B${AN[cur].slice(2)}` : `${AN[k]}=∠B${AN[k].slice(2)}`)}`, why: Y.tanFold() });
      cur = k;
    };
    const across = (k: AK): void => {
      const tri = isHalf(k),
        u = V(cur),
        v = V(k),
        sum = tri ? 180 : 360;
      const poly = tri ? [q.O, q.A, q.P] : [q.O, q.A, q.P, q.B];
      const f = tri ? `180°-90°-${dg(u)}` : `360°-90°-90°-${dg(u)}`;
      w.group(tri ? '三角形の角の和' : '四角形の角の和', `${AN[cur]} と直角から、${AN[k]} を求める`, tri ? '三角形 $OAP$ の角の和は $180°$' : '四角形 $OAPB$ の角の和は $360°$', chooseVal(`${M(AN[k])} を求める式は？`, M(f), [
        [M(`${sum}°-${dg(u)}`), '直角のぶんも、ひくのをわすれずに'],
        tri ? [M(`360°-90°-${dg(u)}`), '三角形の角の和は、何度だったかな？'] : [M(`360°-90°-${dg(u)}`), '直角は、$A$ と $B$ の2か所にあるよ'],
        [M(dg(u)), '向かい合う角は、等しいとはかぎらないよ'],
      ]));
      w.note([eq(AN[k], f)], w.show({ add: [area('poly', poly, 'c', { fill: 0.14 }), ...(tri ? [ln('op', q.O, q.P, { pen: 'c', w: 2.2, role: 'mark' })] : [])], alt: tri ? '三角形OAPに目をつける' : '四角形OAPBに目をつける' }), { label: '式をつくる', desc: tri ? '三角形 $OAP$ の3つの角の和は $180°$' : '四角形 $OAPB$ の4つの角の和は $360°$', why: tri ? Y.sum180() : Y.sum360() });
      w.note([eq(AN[k], dg(v))], w.show({ hide: ['poly'], add: [mark(k, dg(v), k === p.q ? 'e' : 'a')], alt: `${AN[k]} は ${v}度` }), { label: '計算する', desc: tri ? `${M(`180°-90°=90°`)}、${M(`90°-${dg(u)}=${dg(v)}`)}` : `${M('360°-180°=180°')}、${M(`180°-${dg(u)}=${dg(v)}`)}` });
      cur = k;
    };
    const other: Record<AK, AK> = { apb: 'aob', aob: 'apb', apo: 'aop', aop: 'apo' },
      dbl: Record<AK, AK> = { apb: 'apo', apo: 'apb', aob: 'aop', aop: 'aob' };
    if (p.q === other[p.g]) across(p.q);
    else if (p.q === dbl[p.g]) toHalf(p.q);
    else {
      across(other[p.g]);
      toHalf(p.q);
    }
    const s = isHalf(p.q);
    return w.done({
      answer: M(`${AN[p.q]}=${dg(V(p.q))}`),
      check: s ? `三角形 $OAP$ の角をたすと、${M(`90°+${dg(V('apo'))}+${dg(V('aop'))}=180°`)}。ちょうど $180°$ になる。` : `四角形 $OAPB$ の角をたすと、${M(`90°+90°+${dg(V('apb'))}+${dg(V('aob'))}=360°`)}。ちょうど $360°$ になる。`,
      doneGoal: `${AN[p.q]} が求められた！`,
    });
  },
  make: (t) =>
    until(() => {
      const g = t.pick(['apb', 'apb', 'aob', 'apo', 'aop'] as const),
        q = t.pick(['aob', 'apb', 'aop', 'apo'] as const);
      if (g === q) return null;
      const x = g === 'apb' ? t.ri(16, 40) * 2 : g === 'aob' ? t.ri(50, 74) * 2 : g === 'apo' ? t.ri(16, 40) : t.ri(48, 72);
      return vals('tq', [x], [g, q]);
    }),
};
