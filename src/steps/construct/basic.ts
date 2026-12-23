/* 3つの基本の作図：垂直二等分線（中点）・角の二等分線・垂線（直線の上の点／外の点）。1手ずつ、ていねいに。 */
import { UserError } from '../../core/step.ts';
import { dirOf, dist, foot, mid, polar, reflect, type P2 } from '../../figure/geom.ts';
import { ctr, eq } from '../../kit/line.ts';
import { rOpt, vals } from '../../kit/vals.ts';
import { an, area, at, choose, cm, cut, dg, doAB, doOn, doOut, doPB, eqs, lim, M, mid as mid2, np, num, numField, pt, rule, square, to, Work, ln, type Sub } from './hands.ts';
import { by, full, nameAt, Pad } from './pad.ts';
import * as Y from './whys.ts';

void mid2;

/* ---- 垂直二等分線・中点 ---- */

interface Pb {
  len: number;
  what: 'bis' | 'mid' | 'qua';
  way: 'h' | 's' | 'v';
}
function pbPts(p: Pb): { A: P2; B: P2; h: number } {
  const h = p.way === 'h' ? 206 : 226;
  /* 4等分は、点と線が多いので、長くかく */
  const L = p.what === 'qua' ? { h: 268, s: 230, v: 190 }[p.way] : p.way === 'v' ? lim(80 + p.len * 7, 90, 150) : p.way === 's' ? lim(100 + p.len * 9, 112, 190) : lim(104 + p.len * 11, 116, 236);
  const a = p.way === 'h' ? 0 : p.way === 'v' ? 90 : 26;
  const c: P2 = [171, h / 2];
  return { A: polar(c, L / 2, a + 180), B: polar(c, L / 2, a), h };
}
export const pb: Sub<Pb> = {
  kind: {
    k: 'pb',
    name: '垂直二等分線',
    group: '基本の作図',
    sub: '線分のまん中・中点',
    form: '長さ {0} cm の線分AB の{a}\n（線分の向き：{b}）',
    f: [numField('線分AB の長さ')],
    o: [
      { name: '作図するもの', items: [{ v: 'bis', t: '垂直二等分線' }, { v: 'mid', t: '中点M' }, { v: 'qua', t: '4等分する点' }] },
      { name: '線分の向き', items: [{ v: 'h', t: '横' }, { v: 's', t: 'ななめ' }, { v: 'v', t: 'たて' }] },
    ],
    ex: [vals('pb', [6], ['bis', 'h']), vals('pb', [8], ['mid', 's']), vals('pb', [5], ['bis', 'v']), vals('pb', [12], ['qua', 'h'])],
    note: '長さは、図の大きさと、たしかめに使う。作図では、目もりを使わない',
  },
  read: (v) => ({ len: num(v, 0, '線分AB の長さ', 1, 30, 'cm', '紙に図をかける長さにするため'), what: rOpt(v, 0, ['bis', 'mid', 'qua']), way: rOpt(v, 1, ['h', 's', 'v']) }),
  pad(p) {
    const { A, B, h } = pbPts(p);
    return new Pad(h, [ln('AB', A, B), pt('A', A, { dir: dirOf(B, A) }), pt('B', B, { dir: dirOf(A, B) })], `線分AB。長さは ${p.len} cm`);
  },
  text: (p) => `${p.len} cm の線分AB ${{ bis: '垂直二等分線', mid: '中点', qua: 'を4等分する点' }[p.what].replace(/^(?!を)/, 'の')}`,
  ask: (p) => ({ text: p.what === 'qua' ? `長さ ${M(cm(p.len))} の線分 $AB$ を **4等分する点** $C$、$M$、$D$ を作図しよう。` : p.what === 'bis' ? `長さ ${M(cm(p.len))} の線分 $AB$ の **垂直二等分線** を作図しよう。` : `長さ ${M(cm(p.len))} の線分 $AB$ の **中点** $M$ を作図しよう。` }),
  start: (p) => (p.what === 'qua' ? '線分 AB を、同じ長さの4つに分ける' : p.what === 'bis' ? '線分 AB の垂直二等分線をかく' : '線分 AB のまん中の点 M を見つける'),
  solve(p) {
    const w = new Work(this.pad(p));
    const { A, B } = pbPts(p),
      m = mid(A, B),
      h2 = p.len / 2;
    if (p.what === 'qua') return quarter(w, p, A, B, m, this.start(p));
    w.start(p.what === 'bis' ? '線分 $AB$ を、垂直に、2等分する直線をかく' : '線分 $AB$ を2等分する点（**中点** $M$）を見つける', {
      label: '問題の図',
      desc: '使ってよいのは、線を引く **定規** と、円をかいて長さをうつす **コンパス** だけ。目もりは使わない',
      goal: this.start(p),
      why: Y.carryLen(),
    });
    const { P, Q } = doPB(w, np('A', A), np('B', B), {
      id: 'l',
      pen: 'a',
      full: true,
      look: p.what === 'bis' ? 'ans' : 'line',
      ...(p.what === 'mid' ? { add: [pt('M', m, { pen: 'e', r: 5, dir: dirOf(A, B) + 40 })], tail: '。線分 $AB$ と交わる点が、中点 $M$' } : {}),
    });
    w.group('等しい長さを見る', '本当に、まん中で垂直か、たしかめる', '同じ幅でかいた弧だから、4つの長さが等しい', choose('四角形 $APBQ$ は、どんな四角形？', '4つの辺が等しい四角形（ひし形）', [
      ['となり合う辺の長さが、どれもちがう四角形', '4つの辺は、どれも同じコンパスの幅でうつした長さだよ'],
      ['いつも、角がぜんぶ $90°$ の正方形', 'コンパスの幅を変えると、角の大きさは変わる。いつも等しいのは、どこかな？'],
    ]));
    w.note([ctr('AP=BP=AQ=BQ')], w.show({ add: [eqs('e1', A, P, 1, 'a'), eqs('e2', B, P, 1, 'a'), eqs('e3', A, Q, 1, 'a'), eqs('e4', B, Q, 1, 'a'), area('f', [A, P, B, Q], 'a')], alt: '四角形 APBQ は、4つの辺が等しいひし形' }), {
      label: '等しい長さを見る',
      desc: '同じ幅の弧の上にあるから、この4つの長さは等しい。直線 $PQ$ で折ると、$A$ と $B$ が重なる',
    });
    w.note([eq('AM', `BM=${cm(p.len)}÷2=${cm(h2)}`), ctr('AB⊥PQ')], w.show({ hide: ['f'], add: [...(p.what === 'bis' ? [pt('M', m, { pen: 'e', dir: dirOf(A, B) + 40 })] : []), eqs('m1', A, m, 2, 'c'), eqs('m2', m, B, 2, 'c'), square('r', B, m, P)], alt: '線分のまん中 M で、直角に交わっている' }), {
      label: '長さと角',
      desc: '折ると重なるから、交点 $M$ は $AB$ のまん中。両がわの角も等しいので、$180°÷2=90°$',
    });
    return w.done({
      answer: p.what === 'bis' ? '直線 $PQ$ が、線分 $AB$ の **垂直二等分線**' : `直線 $PQ$ と線分 $AB$ の交点が **中点** $M$（${M(`AM=BM=${cm(h2)}`)}）`,
      check: `コンパスで $AM$ の長さをとって、$M$ から $B$ のほうへうつすと、ぴったり $B$ に重なる。長さは、どちらも ${M(cm(h2))}。`,
      doneGoal: p.what === 'bis' ? '垂直二等分線がかけた！' : '中点が見つかった！',
    });
  },
  make: (t, lv) => (lv >= 2 ? vals('pb', [t.pick([4, 6, 8, 10, 12, 14, 16])], ['qua', t.pick(['h', 'h', 's'])]) : vals('pb', [t.ri(4, 12)], [t.chance(0.65) ? 'bis' : 'mid', t.pick(['h', 'h', 's', 'v'])])),
};
/** 4等分：2等分を、2回くり返す */
function quarter(w: Work, p: Pb, A: P2, B: P2, m: P2, goal: string): ReturnType<Work['done']> {
  const C = mid(A, m),
    D = mid(m, B),
    q = M(cm(p.len / 4)),
    d = dirOf(A, B) + 40;
  w.start('線分 $AB$ の上に、4つの同じ長さに分ける点をとる', { label: '問題の図', desc: '目もりではかって、4でわることはできない。知っている作図を組み合わせよう', goal, why: Y.carryLen() });
  doPB(w, np('A', A), np('B', B), {
    id: 'l',
    pen: 'a',
    s: 62,
    label: 'まん中の点を見つける',
    goal: 'まず、2等分する点を見つける',
    quiz: choose('4等分するために、はじめに見つけるのは、どの点？', '$AB$ のまん中の点', [
      ['見た目で、$A$ から4分の1くらいの点', '目分量では、ずれてしまうよ。作図で正確に決められる点は？'],
      ['コンパスの幅をすきに決めて、$A$ から4回とった点', 'それだと、4回めが $B$ にぴったりこないよ'],
    ]),
    add: [pt('M', m, { pen: 'e', r: 4.4, dir: d })],
    tail: '。$AB$ との交点が、中点 $M$',
  });
  doPB(w, np('A', A), np('M', m), {
    id: 'l1',
    pen: 'c',
    label: 'AM を2等分する',
    goal: '半分を、さらに半分に分ける',
    quiz: choose('$M$ が見つかった。次に、何をする？', '$AM$ と $MB$ を、それぞれ2等分する', [
      ['$A$ と $B$ を中心に、もっと広い幅の弧をかく', 'それだと、また同じ点 $M$ が見つかるだけだよ'],
      ['$AM$ だけを、4等分する', '$AM$ は、もう $AB$ の半分。あと、いくつに分ければよいかな？'],
    ]),
    why: Y.sameWidth('A', 'M'),
    add: [pt('C', C, { pen: 'e', r: 4.4, dir: d })],
    tail: '。$AB$ との交点を $C$ とする',
  });
  doPB(w, np('M', m), np('B', B), { id: 'l2', pen: 'd', label: 'MB を2等分する', goal: '残りの半分も、半分に分ける', add: [pt('D', D, { pen: 'e', r: 4.4, dir: d })], tail: '。$AB$ との交点を $D$ とする' });
  w.group('長さをくらべる', '4つの長さが等しいか、たしかめる', '$AB$ の半分の、そのまた半分', choose('$AC$ の長さは、$AB$ の何分の1？', '4分の1', [
    ['2分の1', '$AB$ の2分の1は、$AM$ の長さだね。$C$ は、$AM$ のまん中だよ'],
    ['3分の1', '$AB$ は、同じ長さのいくつに分かれたかな？'],
  ]));
  w.note([ctr('AC=CM=MD=DB')], w.show({ add: [eqs('q1', A, C, 1, 'e'), eqs('q2', C, m, 1, 'e'), eqs('q3', m, D, 1, 'e'), eqs('q4', D, B, 1, 'e')], alt: '4つの線分は、どれも同じ長さ' }), { label: '長さをくらべる', desc: '$AM=MB$ で、それぞれのまん中が $C$ と $D$。だから4つとも等しい', why: Y.quarterWhy() });
  w.note([eq('AC', `${cm(p.len)}÷4=${cm(p.len / 4)}`)], w.show({ alt: '1つ分は、AB の4分の1' }), { label: '1つ分の長さ', desc: `${M(`${cm(p.len)}÷2=${cm(p.len / 2)}`)}、${M(`${cm(p.len / 2)}÷2=${cm(p.len / 4)}`)} と、2回に分けて考えてもよい` });
  return w.done({ answer: `点 $C$、$M$、$D$ が、線分 $AB$ を4等分する点（1つ分は ${q}）`, check: 'コンパスの幅を $AC$ に合わせて、$C$ から順にうつしていくと、$M$、$D$、$B$ にぴったり重なる。', doneGoal: '線分を4等分できた！' });
}

/* ---- 角の二等分線 ---- */

interface Ab {
  deg: number;
  way: 'r' | 'u' | 'l';
}
function abPts(p: Ab): { O: P2; A: P2; B: P2; h: number } {
  const h = 220,
    d = p.deg;
  if (p.way === 'u' || d > 120) {
    const O: P2 = [171, d > 120 ? 40 : 26],
      L = d > 120 ? 140 : 172;
    return { O, A: polar(O, L, 90 - d / 2), B: polar(O, L, 90 + d / 2), h };
  }
  const O0: P2 = [d > 90 ? 100 : 46, 30],
    A = polar(O0, 210, 0),
    B = polar(O0, Math.min(200, 168 / Math.sin((d * Math.PI) / 180)), d);
  if (p.way === 'r') return { O: O0, A, B, h };
  const f = (q: P2): P2 => [343 - q[0], q[1]];
  return { O: f(O0), A: f(A), B: f(B), h };
}
export const ab: Sub<Ab> = {
  kind: {
    k: 'ab',
    name: '角の二等分線',
    group: '基本の作図',
    sub: '角を、半分に分ける線',
    form: '∠AOB＝{0}° の二等分線\n（角の向き：{a}）',
    f: [numField('∠AOB の大きさ')],
    o: [{ name: '角の向き', items: [{ v: 'r', t: '右にひらく' }, { v: 'u', t: '上にひらく' }, { v: 'l', t: '左にひらく' }] }],
    ex: [vals('ab', [60], ['r']), vals('ab', [100], ['u']), vals('ab', [44], ['l'])],
    note: '角の大きさは、図とたしかめに使う。作図では、分度器を使わない',
  },
  read(v) {
    const deg = num(v, 0, '∠AOB', 0, 180, '°', '角は 180° より小さいものを考えます');
    if (deg === 180) throw new UserError('180° は一直線です。「垂線」の型で、直線の上の点を通る垂線をえらんでください（180° の半分の 90° になります）');
    if (deg > 170) throw new UserError('∠AOB は、170° までにしてください（180° に近いと、一直線と見分けにくいため）');
    if (deg < 20) throw new UserError('∠AOB は、20° 以上の角にしてください（せまいと、弧が重なって見えなくなるため）');
    return { deg, way: rOpt(v, 0, ['r', 'u', 'l']) };
  },
  pad(p) {
    const { O, A, B, h } = abPts(p);
    return new Pad(h, [ln('OA', O, A), ln('OB', O, B), pt('O', O, { bare: true, dir: (dirOf(A, O) + dirOf(B, O)) / 2 }), pt('A', at(O, to(O, A), dist(O, A) - 8), { bare: true }), pt('B', at(O, to(O, B), dist(O, B) - 8), { bare: true })], `角AOB。大きさは ${p.deg}度`);
  },
  text: (p) => `${p.deg}° の角 ∠AOB の二等分線`,
  ask: (p) => ({ text: `${M(`∠AOB=${dg(p.deg)}`)} の **二等分線** を作図しよう。` }),
  start: () => '∠AOB を半分に分ける線をかく',
  solve(p) {
    const w = new Work(this.pad(p));
    const { O, A, B } = abPts(p);
    w.start('$∠AOB$ を、2つの等しい角に分ける半直線をかく', {
      label: '問題の図',
      desc: '分度器は使わない。コンパスで「同じ長さ」をとって、まん中を見つける',
      goal: '∠AOB を半分に分ける線をかく',
    });
    const wide = p.deg > 120;
    const { C, D, E } = doAB(w, np('O', O), np('A', A), np('B', B), { id: 'l', pen: 'a', pen2: 'b', full: true, r: wide ? 60 : p.deg < 40 ? 84 : 66, far: p.deg < 40 ? 168 : wide ? 100 : 132 });
    w.group('等しい長さを見る', '本当に、半分になっているか、たしかめる', '同じ幅の弧だから、等しい長さが2組ある', choose('四角形 $OCED$ は、どの線で折ると重なる？', '直線 $OE$', [
      ['直線 $CD$', '$OC$ と $CE$ の長さは、同じとはかぎらない。長さが同じ辺どうしが重なる線は？'],
      ['点 $O$ を中心に回すと重なる', 'それは点対称の考え方。ここでは「折って重なる」線対称を考えよう'],
    ]));
    w.note([ctr('OC=OD, CE=DE')], w.show({ add: [eqs('e1', O, C, 1, 'a'), eqs('e2', O, D, 1, 'a'), eqs('e3', C, E, 2, 'b'), eqs('e4', D, E, 2, 'b'), area('f', [O, C, E, D], 'a')], alt: '四角形 OCED は、となり合う2組の辺が等しい、たこの形' }), {
      label: '等しい長さを見る',
      desc: '#a{青い印}どうし、#b{だいだいの印}どうしは同じ長さ。直線 $OE$ で折ると、ぴったり重なる',
    });
    w.note([eq('∠AOE', `∠BOE=${dg(p.deg)}÷2=${dg(p.deg / 2)}`)], w.show({ hide: ['f', 'e1', 'e2', 'e3', 'e4'], add: [an('x', A, O, E, { pen: 'c', r: 30, v: dg(p.deg / 2) }), an('y', E, O, B, { pen: 'c', r: 30, v: dg(p.deg / 2) })], alt: '2つの角は、どちらももとの角の半分' }), {
      label: '角の大きさ',
      desc: '折ると重なるから、2つの角は等しい',
    });
    return w.done({
      answer: `半直線 $OE$ が、$∠AOB$ の **二等分線**（${M(`∠AOE=∠BOE=${dg(p.deg / 2)}`)}）`,
      check: `2つの角をたすと、${M(`${dg(p.deg / 2)}+${dg(p.deg / 2)}=${dg(p.deg)}`)}。もとの $∠AOB$ にもどる。`,
      doneGoal: '角の二等分線がかけた！',
    });
  },
  make: (t) => vals('ab', [t.pick([40, 50, 60, 70, 80, 90, 100, 110, 120, 130, 140, 36, 48, 56, 64, 72, 76, 84])], [t.pick(['r', 'r', 'u', 'l'])]),
};

/* ---- 垂線 ---- */

interface Pl {
  k: 'on' | 'out' | 'two';
  tilt: number;
}
function plPts(p: Pl): { P: P2; a: P2; b: P2; up: P2; u: P2; h: number } {
  const h = 224;
  /* ℓ のかたむき。P は、ℓ の上がわ（たての線なら左がわ）に置く */
  const t = ((p.tilt % 180) + 180) % 180;
  const u: P2 = [Math.cos((t * Math.PI) / 180), Math.sin((t * Math.PI) / 180)];
  let up: P2 = [-u[1], u[0]];
  if (up[1] < -1e-9) up = [-up[0], -up[1]];
  const c: P2 = [171, h / 2];
  const o = p.k === 'on' ? at(c, up, -34 * Math.abs(up[1])) : at(c, up, -4);
  const [a, b] = full(o, at(o, u, 10), h, 8);
  const P = p.k === 'on' ? o : at(o, up, 74);
  return { P, a, b, up, u, h };
}
/** ℓ の名前を置く所 */
export const ellAt = (a: P2, b: P2): P2 => {
  const e = a[0] > b[0] + 1 ? a : b;
  const o = e === a ? b : a;
  return at(e, to(e, o), 12);
};
export const pl: Sub<Pl> = {
  kind: {
    k: 'pl',
    name: '垂線',
    group: '基本の作図',
    sub: '点を通って、直線に垂直な線',
    form: '{a}点P を通る、直線ℓ の垂線\n（ℓ のかたむき {0}°）',
    f: [numField('ℓ のかたむき')],
    o: [{ name: '点P の場所と、しかた', items: [{ v: 'on', t: 'ℓ の上にある' }, { v: 'out', t: 'ℓ の上にない' }, { v: 'two', t: 'ℓ の上にない（べつのしかたで）' }] }],
    ex: [vals('pl', [0], ['out']), vals('pl', [0], ['on']), vals('pl', [30], ['two'])],
    note: 'かたむき $0°$ は横、$90°$ はたて',
  },
  read: (v) => ({ tilt: num(v, 0, 'ℓ のかたむき', 0, 180, '°', '180° で、もとの向きにもどるため'), k: rOpt(v, 0, ['on', 'out', 'two']) }),
  pad(p) {
    const { P, a, b, h, up } = plPts(p);
    return new Pad(h, [ln('l', a, b), nameAt('ℓ', ellAt(a, b)), pt('P', P, { dir: dirOf([0, 0], up) - 50, r: 4.4 })], p.k === 'on' ? '直線ℓ と、その上の点P' : '直線ℓ と、その外にある点P');
  },
  text: (p) => `直線ℓ の${p.k === 'on' ? '上' : '外'}の点P を通る垂線（${p.tilt === 0 ? '横の直線' : `かたむき ${p.tilt}°`}${p.k === 'two' ? '・べつのしかた' : ''}）`,
  ask: (p) => ({ text: p.k === 'on' ? '直線 $ℓ$ の **上にある** 点 $P$ を通る、$ℓ$ の **垂線** を作図しよう。' : `直線 $ℓ$ の **上にない** 点 $P$ を通る、$ℓ$ の **垂線** を作図しよう。${p.k === 'two' ? '（$ℓ$ の上の2点を中心に、円をかくしかた）' : ''}` }),
  start: () => '点P を通って、ℓ に垂直な直線をかく',
  solve(p) {
    const w = new Work(this.pad(p));
    const { P, a, b, up, u, h } = plPts(p);
    const goal = this.start(p);
    if (p.k === 'on') {
      w.start('点 $P$ を通って、直線 $ℓ$ に垂直な直線をかく', { label: '問題の図', desc: '$P$ のまわりは一直線。つまり $180°$ の角。これを半分にすれば $90°$ になる', goal });
      const { A, B, C } = doOn(w, np('P', P), u, up, { id: 'v', pen: 'a', pen2: 'b', full: true, r: 58, far: 84 });
      w.group('直角をたしかめる', '本当に垂直か、たしかめる', '左右が折って重なるので、2つの角は等しい', choose('$∠APC$ と $∠BPC$ について、正しいのは？', '等しくて、合わせて $180°$', [
        ['等しくて、合わせて $90°$', '$A$、$P$、$B$ は一直線にならんでいるよ。合わせると何度かな？'],
        ['$∠APC$ のほうが大きい', '直線 $CP$ で折ると、$A$ と $B$ が重なる。角の大きさはどうなるかな？'],
      ]));
      w.note([eq('∠APC', '∠BPC=180°÷2=90°')], w.show({ add: [eqs('e1', P, A, 1, 'a'), eqs('e2', P, B, 1, 'a'), eqs('e3', A, C, 2, 'b'), eqs('e4', B, C, 2, 'b'), square('r', B, P, C)], alt: '左右の三角形は、折るとぴったり重なる。まん中の角は直角' }), {
        label: '直角をたしかめる',
        desc: '$PA=PB$、$AC=BC$ だから、直線 $CP$ で折ると、ぴったり重なる。$ℓ⊥CP$',
      });
      return w.done({ answer: '直線 $CP$ が、点 $P$ を通る $ℓ$ の **垂線**（$ℓ⊥CP$）', check: '紙を、点 $P$ の所で、$ℓ$ が $ℓ$ に重なるように折ってみよう。折り目が、直線 $CP$ と重なる。', doneGoal: '垂線がかけた！' });
    }
    if (p.k === 'out') {
      w.start('点 $P$ を通って、直線 $ℓ$ に垂直な直線をかく', { label: '問題の図', desc: '$P$ から同じきょりの点を、$ℓ$ の上に2つつくれば、垂直二等分線と同じようにかける', goal });
      const { A, B, Q, H } = doOut(w, np('P', P), a, b, { id: 'v', pen: 'a', pen2: 'b', full: true, k: 56, s: 58 });
      w.group('直角をたしかめる', '本当に垂直か、たしかめる', '等しい長さが2組あるので、折ると重なる', choose('四角形 $PAQB$ は、どの線で折ると重なる？', '直線 $PQ$', [
        ['直線 $ℓ$', '$PA$ と $AQ$ の長さは、同じとはかぎらないよ。長さが同じ辺どうしが重なる線は？'],
        ['どの線で折っても重ならない', '$PA=PB$、$AQ=BQ$ だね。左右をくらべてみよう'],
      ]));
      w.note([ctr('PA=PB, AQ=BQ')], w.show({ add: [eqs('e1', P, A, 1, 'a'), eqs('e2', P, B, 1, 'a'), eqs('e3', A, Q, 2, 'b'), eqs('e4', B, Q, 2, 'b'), area('f', [P, A, Q, B], 'a')], alt: '四角形 PAQB は、直線 PQ で折ると重なる' }), {
        label: '等しい長さを見る',
        desc: '直線 $PQ$ で折ると、$A$ と $B$ が重なる',
      });
      w.note([ctr('ℓ⊥PQ')], w.show({ hide: ['f'], add: [square('r', B, H, P), eqs('m1', A, H, 3, 'c'), eqs('m2', H, B, 3, 'c')], alt: '直線 PQ は、直線ℓ と直角に交わっている' }), { label: '直角', desc: '重なる2つの角は等しいから、$180°÷2=90°$' });
      return w.done({ answer: '直線 $PQ$ が、点 $P$ を通る $ℓ$ の **垂線**（$ℓ⊥PQ$）', check: '$ℓ$ が $ℓ$ に重なるように、$P$ を通る線で折ってみよう。折り目が、直線 $PQ$ と重なる。', doneGoal: '垂線がかけた！' });
    }
    /* ℓ の上の2点を中心に、P を通る円を2つかくしかた */
    const H = foot(P, a, b),
      A = at(H, u, -70),
      B = at(H, u, 46),
      Q = reflect(P, a, b);
    const end = full(P, Q, h, 8);
    w.start('点 $P$ を通って、直線 $ℓ$ に垂直な直線をかく', { label: '問題の図', desc: 'こんどは、$ℓ$ を折り目にして、$P$ と重なる点をさがすしかた', goal });
    w.group('1つめの円をかく', 'P を通る円を、ℓ の上の点を中心にかく', '$ℓ$ の上に、すきな点 $A$ をとって、$P$ を通る弧をかく', choose('点 $A$ を中心に弧をかく。幅は？', '$A$ から $P$ までの長さ', [
      ['$A$ から $ℓ$ のはしまでの長さ', '$P$ と、折り返した点を見つけたいね。$P$ を通る弧にしよう'],
      ['すきな幅でよい', 'この弧は、$P$ を通らないと役に立たないよ'],
    ]));
    w.hand('$ℓ$ の上に点 $A$ をとり、$P$ を通る弧をかく', w.act([cut('a', A, [P, Q], 'a')], { add: [pt('A', A)] }), { label: 'A を中心に弧をかく', desc: '点 $A$ は、$ℓ$ の上なら、どこにとってもよい。弧は、$ℓ$ の反対がわまでかく', why: Y.out2True('P', 'A', 'B', 'Q', P, A, B) });
    w.group('2つめの円をかく', '折り返した点を、1つに決める', '$ℓ$ の上に、もう1つの点 $B$ をとって、$P$ を通る弧をかく', choose('点 $B$ を中心にかく弧の幅は？', '$B$ から $P$ までの長さ', [
      ['1つめの弧と、同じ幅', 'ここでは、同じ幅でなくてよい。大事なのは、どの点を通ることかな？'],
      ['$A$ から $B$ までの長さ', 'その弧は、$P$ を通らないかもしれないよ'],
    ]));
    w.hand('$ℓ$ の上に点 $B$ をとり、$P$ を通る弧をかく', w.act([cut('b', B, [P, Q], 'b')], { add: [pt('B', B), pt('Q', Q)] }), { label: 'B を中心に弧をかく', desc: '2つの弧は、$P$ と、反対がわの $Q$ で交わる。$Q$ は、$P$ を $ℓ$ で折り返した点' });
    w.group('P と Q を結ぶ', 'P を通る垂線を引く', '直線 $PQ$ を引く', choose('定規で、どの2点を結ぶ？', '$P$ と $Q$', [
      ['$A$ と $Q$', '$AQ$ は、円の半径。$ℓ$ とは垂直にならないよ'],
      ['$B$ と $P$', '$BP$ は、円の半径。どの点とどの点が、折ると重なるかな？'],
    ]));
    w.hand('直線 $PQ$ を引く', w.act([rule('v', end[0], end[1], 'e', 'ans')], { add: [square('r', b, H, P)] }), { label: 'P と Q を結ぶ', desc: '$P$ と $Q$ は、$ℓ$ で折ると重なる2点。だから、直線 $PQ$ は $ℓ$ に垂直', why: Y.outTrue(['A', 'P', 'Q', 'B'], A, P, Q, B) });
    w.group('等しい長さを見る', '本当に垂直か、たしかめる', '同じ円の半径どうしは等しい', choose('四角形 $APBQ$ は、どの線で折ると重なる？', '直線 $ℓ$', [
      ['直線 $PQ$', '$A$ からの幅と $B$ からの幅は、ちがっていたね。長さが同じ辺は、どれとどれ？'],
      ['折っても重ならない', '$AP=AQ$、$BP=BQ$ だね。上下をくらべてみよう'],
    ]));
    w.note([ctr('AP=AQ, BP=BQ'), ctr('ℓ⊥PQ')], w.show({ add: [eqs('e1', A, P, 1, 'a'), eqs('e2', A, Q, 1, 'a'), eqs('e3', B, P, 2, 'b'), eqs('e4', B, Q, 2, 'b')], alt: '四角形 APBQ は、直線ℓ で折ると重なる' }), { label: '等しい長さを見る', desc: '$ℓ$ で折ると、$P$ と $Q$ が重なる。$ℓ$ の両がわの角は等しいから $90°$' });
    void by;
    return w.done({ answer: '直線 $PQ$ が、点 $P$ を通る $ℓ$ の **垂線**（$ℓ⊥PQ$）', check: '$P$ から弧をかくしかたでも、同じ直線になる。直線の外の点を通る垂線は、1本しか引けないからだよ。', doneGoal: '垂線がかけた！' });
  },
  make: (t, lv) => vals('pl', [t.pick([0, 0, 0, 10, 15, 20, 30, 45, 60, 90, 120, 150, 160, 165, 170])], [lv >= 3 ? 'two' : t.pick(['on', 'out', 'out'])]),
};
