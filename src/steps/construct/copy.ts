/* コンパスで「うつす」作図：線分の長さ・角・三角形。 */
import { UserError } from '../../core/step.ts';
import { circleCircle, dist, polar, triSSS, type P2 } from '../../figure/geom.ts';
import { fitTo } from '../../figure/anglefig.ts';
import { ctr, eq } from '../../kit/line.ts';
import { until } from '../../kit/rng.ts';
import { chooseVal } from '../../kit/value.ts';
import { rOpt, vals } from '../../kit/vals.ts';
import { nMx } from '../../math/num.ts';
import { an, area, choose, cm, cut, dg, eqs, ln, M, num, numField, pt, rule, Work, type Sub } from './hands.ts';
import { by, meas, Pad, sweep, type Stroke } from './pad.ts';
import * as Y from './whys.ts';

/* ---- 線分の長さをうつす ---- */

type LenK = 'one' | 'sum' | 'dbl' | 'mix' | 'dif';
interface Len {
  a: number;
  b: number;
  k: LenK;
}
const LEN: Record<LenK, { t: string; mx: string; parts: ('a' | 'b')[] }> = {
  sum: { t: 'a＋b', mx: 'a+b', parts: ['a', 'b'] },
  one: { t: 'a', mx: 'a', parts: ['a'] },
  dbl: { t: '2a', mx: '2a', parts: ['a', 'a'] },
  mix: { t: '2a＋b', mx: '2a+b', parts: ['a', 'a', 'b'] },
  dif: { t: 'a−b', mx: 'a-b', parts: ['a', 'b'] },
};
const lenVal = (p: Len): number => Math.round((p.k === 'dif' ? p.a - p.b : LEN[p.k].parts.reduce((s, x) => s + p[x], 0)) * 100) / 100;
function lenPts(p: Len): { a: [P2, P2]; b: [P2, P2]; O: P2; e: P2; s: number } {
  const all = Math.max(p.a, p.b, p.k === 'dif' ? p.a : lenVal(p)),
    s = Math.min(250 / all, 130 / Math.max(p.a, p.b));
  return { a: [[34, 150], [34 + p.a * s, 150]], b: [[34, 108], [34 + p.b * s, 108]], O: [34, 42], e: [330, 42], s };
}
export const len: Sub<Len> = {
  kind: {
    k: 'len',
    name: '長さをうつす',
    group: 'うつす作図',
    sub: '線分 a、b から a＋b など',
    form: '長さ a＝{0} cm、b＝{1} cm の線分から、\n長さ {a} の線分をつくる',
    f: [numField('a の長さ'), numField('b の長さ')],
    o: [{ name: 'つくる長さ', items: (['sum', 'dif', 'dbl', 'mix', 'one'] as const).map((v) => ({ v, t: LEN[v].t })) }],
    ex: [vals('len', [5, 3], ['sum']), vals('len', [6, 4], ['dif']), vals('len', [4, 3], ['mix'])],
  },
  read(v) {
    const p: Len = { a: num(v, 0, 'a の長さ', 1, 20, 'cm', '紙に図をかける長さにするため'), b: num(v, 1, 'b の長さ', 1, 20, 'cm', '紙に図をかける長さにするため'), k: rOpt(v, 0, ['sum', 'dif', 'dbl', 'mix', 'one']) };
    if (p.k === 'dif' && p.a === p.b) throw new UserError('a と b が同じ長さだと、a−b は 0 になって、線分ができません。a を長くしてください');
    if (p.k === 'dif' && p.a < p.b) throw new UserError('a−b をつくるには、a を b より長くしてください');
    if (Math.max(p.a, p.b) > Math.min(p.a, p.b) * 6) throw new UserError('a と b の長さが、ちがいすぎます。短いほうを、長いほうの6分の1より長くしてください（図が小さくなりすぎるため）');
    return p;
  },
  pad(p) {
    const q = lenPts(p);
    return new Pad(
      176,
      [ln('a', q.a[0], q.a[1], { pen: 'a', w: 2.6 }), ln('b', q.b[0], q.b[1], { pen: 'b', w: 2.6 }), pt('', q.a[0], { id: 'a0', pen: 'a', r: 3 }), pt('', q.a[1], { id: 'a1', pen: 'a', r: 3 }), pt('', q.b[0], { id: 'b0', pen: 'b', r: 3 }), pt('', q.b[1], { id: 'b1', pen: 'b', r: 3 }), by('a', q.a[0], q.a[1], 'a', { pen: 'a', dir: 90, size: 17 }), by('b', q.b[0], q.b[1], 'b', { pen: 'b', dir: 90, size: 17 }), ln('l', q.O, q.e), pt('O', q.O, { dir: 250 })],
      `長さ ${p.a} cm の線分 a と、長さ ${p.b} cm の線分 b。下に、点O から右へのびる半直線`,
    );
  },
  text: (p) => `a＝${p.a}cm、b＝${p.b}cm から、長さ ${LEN[p.k].t} の線分`,
  ask: (p) => ({ text: `長さ $a$、$b$ の線分がある（${M(`a=${cm(p.a)}`)}、${M(`b=${cm(p.b)}`)}）。\n半直線の上に、長さ **${M(LEN[p.k].mx)}** の線分をつくろう。` }),
  start: (p) => `長さ ${LEN[p.k].t} の線分をつくる`,
  solve(p) {
    const w = new Work(this.pad(p)),
      q = lenPts(p),
      L = LEN[p.k];
    w.start(`$O$ から出る半直線の上に、長さ ${M(L.mx)} をとる`, { label: '問題の図', desc: 'コンパスは、**長さをうつす道具**。目もりは読まない', goal: this.start(p), why: Y.carryLen() });
    let x = q.O[0],
      n = 0;
    const names = L.parts.length === 1 ? ['P'] : L.parts.length === 2 ? ['P', 'Q'] : ['P', 'Q', 'R'];
    let prev = 'O';
    let at: P2 = q.O;
    for (const k of L.parts) {
      const back = p.k === 'dif' && n === 1;
      const r = p[k] * q.s,
        next: P2 = [x + (back ? -r : r), q.O[1]],
        nm = names[n],
        src = q[k],
        pen = k === 'a' ? 'a' : 'b',
        same = n > 0 && L.parts[n - 1] === k;
      const quiz = back
        ? choose(`長さ ${M(k)} を、${M(prev)} からどちらへとる？`, `$O$ のほうへ、もどす`, [
            ['$O$ と反対の、右のほうへ', 'それだと $a+b$ になるよ。ひき算だから、短くしたいね'],
            ['どちらでもよい', '右にとると長くなり、左にとると短くなる。つくりたいのは $a-b$'],
          ])
        : n === 0
          ? choose(`長さ ${M(k)} をうつすには、どうする？`, `コンパスを、線分 ${M(k)} の両はしに合わせる`, [
              ['定規の目もりで、長さをはかる', '作図では、目もりを使わない。読みとりのずれも出てしまうよ'],
              ['だいたい同じ長さを、見た目でとる', '目分量では、ぴったりにならないね'],
            ])
          : choose(same ? `もう1つ ${M(k)} をとる。針はどこ？` : `次に、長さ ${M(k)} をとる。針はどこ？`, `いまできた点 ${M(prev)}`, [
              ['点 $O$', `$O$ からとると、${M(L.parts[n - 1])} と重なってしまう。つづきにとろう`],
              ['半直線の、右のはし', `${M(prev)} のつづきに、すきまなくとりたいね`],
            ]);
      w.group(back ? `${k} をもどす` : `${k} をとる`, back ? `P から O のほうへ、長さ ${k} をとる` : `半直線の上に、長さ ${k} をとる`, `コンパスを ${M(k)} の長さに合わせて、${M(prev)} を中心に弧をかく`, quiz);
      const s: Stroke[] = same ? [] : [meas(src[0], src[1], pen)];
      s.push(cut(`c${n}`, at, [next], pen));
      w.hand(same ? `同じ幅で、${M(prev)} を中心に弧をかく` : `幅を ${M(k)} に合わせて、${M(prev)} を中心に弧をかく`, w.act(s, { add: [pt(nm, next, { dir: back ? 90 : 270 }), eqs(`e${n}`, at, next, k === 'a' ? 1 : 2, pen)] }), {
        label: back ? `${k} をもどす` : `${k} をとる`,
        desc: back ? `${M(prev)} から、$O$ のほうへもどって、交点を ${M(nm)} とする。${M(`${prev}${nm}=${k}`)}` : `半直線との交点を ${M(nm)} とする。${M(`${prev}${nm}=${k}`)}`,
        why: n ? Y.chainLen(back) : Y.radius('O'),
      });
      x = next[0];
      at = next;
      prev = nm;
      n++;
    }
    const last = prev,
      v = lenVal(p);
    w.group('できた長さを見る', 'できた線分が、求める長さか、たしかめる', `$O$ から ${M(last)} までが、求める長さ`, chooseVal(`線分 ${M('O' + last)} の長さは？`, M(cm(v)), [
      p.k === 'dif' && [M(cm(Math.round((p.a + p.b) * 100) / 100)), 'もどした分だけ、短くなっているよ'],
      p.k === 'mix' && [M(cm(Math.round((p.a + p.b) * 100) / 100)), '$a$ を、何回とったかな？'],
      p.k === 'dbl' && [M(cm(p.a)), '$a$ を、つづけて2回とったね'],
      p.k === 'one' && [M(cm(p.b)), 'うつしたのは、どちらの線分かな？'],
      p.k !== 'one' && [M(cm(p.a)), `$O$ から ${M(last)} まで、ぜんぶでいくつ分かな？`],
      p.k === 'sum' && [M(cm(p.b)), '$a$ のつづきに、$b$ をとったね'],
    ]));
    const f = p.k === 'dif' ? `${nMx(p.a, true)}-${nMx(p.b, true)}` : L.parts.map((k) => nMx(p[k], true)).join('+');
    w.note([eq(`O${last}`, L.parts.length === 1 ? `a=${cm(v)}` : `${L.mx}=${f}=${cm(v)}`)], w.show({ hide: ['e1', 'e0', 'e2'], add: [ln('ans', q.O, at, { pen: 'e', w: 3.6, role: 'mark' })], alt: `線分 O${last} が、求める長さ` }), {
      label: 'できた長さを見る',
      desc: `赤い線分 ${M('O' + last)} が、長さ ${M(L.mx)}`,
      why: Y.carryLen(),
    });
    return w.done({ answer: `線分 ${M('O' + last)}（長さ ${M(L.parts.length === 1 ? cm(v) : `${L.mx}=${cm(v)}`)}）`, check: p.k === 'dif' ? `${M(`O${last}`)} に $b$ をたすと、${M(`${nMx(v, true)}+${nMx(p.b, true)}=${nMx(p.a, true)}`)}。もとの $a$ の長さにもどる。` : `コンパスを、もとの線分にもう一度合わせて、${M('O' + last)} の上に順に重ねてみよう。すきまなく、ぴったり重なる。`, doneGoal: `長さ ${L.t} の線分ができた！` });
  },
  make: (t) =>
    until(() => {
      const k = t.pick(['sum', 'sum', 'dif', 'dbl', 'mix'] as const),
        a = t.ri(3, 9),
        b = t.ri(2, 7);
      return a === b || (k === 'dif' && a - b < 1) ? null : vals('len', [a, b], [k]);
    }),
};

/* ---- 角をうつす ---- */

interface Ca {
  deg: number;
}
function caPts(p: Ca): { O: P2; X: P2; Y: P2; O2: P2; X2: P2; r: number; P: P2; Q: P2; P2: P2; Q2: P2; Y2: P2 } {
  const wide = p.deg > 90,
    O: P2 = [wide ? 82 : 26, 44],
    O2: P2 = [wide ? 252 : 200, 44],
    L = wide ? 78 : 128,
    r = wide ? 52 : 74;
  const g = (o: P2, l: number, d: number): P2 => polar(o, l, d);
  const up = Math.min(L, 134 / Math.sin((p.deg * Math.PI) / 180));
  return { O, X: g(O, L, 0), Y: g(O, up, p.deg), O2, X2: g(O2, wide ? 82 : L + 4, 0), r, P: g(O, r, 0), Q: g(O, r, p.deg), P2: g(O2, r, 0), Q2: g(O2, r, p.deg), Y2: g(O2, up, p.deg) };
}
export const ca: Sub<Ca> = {
  kind: {
    k: 'ca',
    name: '角をうつす',
    group: 'うつす作図',
    sub: '同じ大きさの角をつくる',
    form: '∠XOY＝{0}° と同じ大きさの角を、\nべつの所につくる',
    f: [numField('∠XOY の大きさ')],
    ex: [vals('ca', [50]), vals('ca', [75]), vals('ca', [120])],
    note: '分度器は使わない。コンパスで長さをうつす',
  },
  read(v) {
    return { deg: num(v, 0, '∠XOY', 20, 160, '°', '図に、はっきりかける大きさにするため') };
  },
  pad(p) {
    const q = caPts(p);
    return new Pad(Math.max(q.Y[1], q.Q[1] + 14) + 28, [ln('ox', q.O, q.X), ln('oy', q.O, q.Y), pt('O', q.O, { bare: true, dir: 230 }), pt('X', q.X, { bare: true, dir: 270 }), pt('Y', q.Y, { bare: true, dir: p.deg - 60 }), ln('o2', q.O2, q.X2), pt('O′', q.O2, { id: 'O2', dir: 230, r: 3 }), pt('X′', q.X2, { id: 'X2', bare: true, dir: 270 })], '左に角XOY、右に半直線 O′X′');
  },
  text: (p) => `${p.deg}° の角 ∠XOY を、うつす`,
  ask: (p) => ({ text: `半直線 $O′X′$ の上がわに、${M(`∠XOY`)}（${M(dg(p.deg))}）と **同じ大きさの角** を作図しよう。` }),
  start: () => '∠XOY と同じ大きさの角を、右につくる',
  solve(p) {
    const w = new Work(this.pad(p)),
      q = caPts(p);
    w.start('$∠XOY$ と同じ角を、半直線 $O′X′$ の上がわにつくる', { label: '問題の図', desc: '角そのものは、うつせない。でも **長さ** なら、コンパスでうつせる。同じ三角形をつくろう', goal: this.start(p) });
    w.group('O を中心に弧をかく', '角の2つの辺の上に、点をとる', '$O$ を中心に、2つの辺と交わる弧をかく', choose('はじめに、針をどこにさす？', '角の頂点 $O$', [
      ['点 $X$', '$X$ は、辺の名前をつけるための点。2つの辺に、同じ長さをとりたいね'],
      ['点 $O′$', '先に、もとの角のほうで、うつす長さを決めよう'],
    ]));
    w.hand('$O$ を中心に、2つの辺と交わる弧をかく', w.act([sweep('w', q.O, q.P, q.Q, 'a')], { add: [pt('P', q.P, { dir: 270 }), pt('Q', q.Q)] }), { label: 'O を中心に弧をかく', desc: '辺との交点を $P$、$Q$ とする。幅は、すきな長さでよい', why: Y.radius('O') });
    w.group('同じ幅でうつす', '右にも、同じ半径の弧をかく', '幅を変えずに、$O′$ を中心に弧をかく', choose('$O′$ を中心にかく弧の幅は？', '$OP$ と同じ幅', [
      ['$OX$ と同じ幅', '左の弧は、どの長さでかいたかな？ 同じ三角形をつくりたいね'],
      ['すきな幅', '左の弧と幅がちがうと、同じ形にならないよ'],
    ]));
    w.hand('同じ幅で、$O′$ を中心に弧をかく', w.act([sweep('x', q.O2, q.P2, q.Q2, 'a', 22)], { add: [pt('P′', q.P2, { id: 'P2', dir: 270 })] }), { label: '同じ幅でうつす', desc: '半直線 $O′X′$ との交点を $P′$ とする。$O′P′=OP$', why: Y.carryLen() });
    w.group('PQ の長さをうつす', '角のひらきぐあいを、長さでうつす', 'コンパスを $PQ$ に合わせて、$P′$ を中心に弧をかく', choose('角のひらきぐあいをうつすには、どの長さを使う？', '$PQ$ の長さ', [
      ['$OP$ の長さ', 'それは、もううつした長さ。角が大きくなると長くなるのは、どこかな？'],
      ['$OY$ の長さ', '辺の長さを変えても、角の大きさは変わらないよ'],
    ]));
    w.hand('コンパスの幅を、$PQ$ に合わせる', w.act([meas(q.P, q.Q, 'b')], { add: [ln('pq', q.P, q.Q, { pen: 'b', dash: true, role: 'mark' })] }), { label: 'PQ に幅を合わせる', desc: '$P$ に針、$Q$ に鉛筆の先を合わせる' });
    w.hand('その幅で、$P′$ を中心に弧をかく', w.act([cut('y', q.P2, [q.Q2], 'b')], { add: [pt('Q′', q.Q2, { id: 'Q2' })] }), { label: 'P′ を中心に弧をかく', desc: '2つの弧の交点を $Q′$ とする。$P′Q′=PQ$', why: Y.sss() });
    w.group('O′ と Q′ を結ぶ', '角の、もう1つの辺を引く', '半直線 $O′Q′$ を引く', choose('定規で、どこを結ぶ？', '$O′$ と $Q′$', [
      ['$P′$ と $Q′$', '角の辺は、頂点から出るよ。右の角の頂点はどこ？'],
      ['$X′$ と $Q′$', '$X′$ は、辺の上の点。頂点から引こう'],
    ]));
    w.hand('半直線 $O′Q′$ を引く', w.act([rule('ans', q.O2, q.Y2, 'e', 'ans')]), { label: 'O′ と Q′ を結ぶ', desc: '$∠X′O′Q′$ が、求める角' });
    w.group('同じ三角形か見る', '本当に同じ角か、たしかめる', '3つの辺の長さが、どれも同じ', choose('△$OPQ$ と △$O′P′Q′$ で、同じ長さの辺は？', '3つの辺が、それぞれ同じ', [
      ['1つの辺だけが同じ', '$OP$、$OQ$ は同じ半径。$PQ$ の長さもうつしたね'],
      ['同じ辺は無い', 'どの長さを、コンパスでうつしたかな？'],
    ]));
    w.note([ctr('OP=O′P′, OQ=O′Q′'), ctr('PQ=P′Q′')], w.show({ add: [eqs('e1', q.O, q.P, 1, 'a'), eqs('e2', q.O, q.Q, 1, 'a'), eqs('e3', q.P, q.Q, 2, 'b'), eqs('f1', q.O2, q.P2, 1, 'a'), eqs('f2', q.O2, q.Q2, 1, 'a'), eqs('f3', q.P2, q.Q2, 2, 'b'), area('t1', [q.O, q.P, q.Q], 'a'), area('t2', [q.O2, q.P2, q.Q2], 'a')], alt: '左右の三角形は、3つの辺がそれぞれ等しい' }), { label: '同じ三角形か見る', desc: '3つの辺がそれぞれ同じ長さだから、形も大きさも同じ三角形', why: Y.copy() });
    w.note([eq('∠X′O′Q′', `∠XOY=${dg(p.deg)}`)], w.show({ hide: ['t1', 't2', 'e1', 'e2', 'f1', 'f2', ...(p.deg > 80 ? ['e3', 'f3', 'pq'] : [])], add: [an('m1', q.X, q.O, q.Y, { pen: 'e', r: 24, v: dg(p.deg) }), an('m2', q.X2, q.O2, q.Y2, { pen: 'e', r: 24, v: dg(p.deg) })], alt: `どちらの角も ${p.deg}度` }), { label: '角の大きさ', desc: '同じ三角形だから、角の大きさも同じ' });
    return w.done({ answer: `$∠X′O′Q′$ が、$∠XOY$ と同じ大きさの角（${M(dg(p.deg))}）`, check: 'うすい紙に $∠XOY$ をうつしとって、右の図に重ねてみよう。2つの辺が、ぴったり重なる。', doneGoal: '同じ大きさの角ができた！' });
  },
  make: (t) => vals('ca', [t.pick([35, 40, 45, 50, 55, 65, 70, 75, 80, 100, 110, 120, 130])]),
};

/* ---- 三角形をうつす ---- */

interface Ct {
  a: number;
  b: number;
  c: number;
}
function ctPts(p: Ct): { t: [P2, P2, P2]; u: [P2, P2, P2]; l: [P2, P2]; h: number } {
  /* 左の三角形と同じ大きさのものを、右にもかける大きさにする */
  const [A, B, C] = triSSS(p.a, p.b, p.c);
  const t = fitTo([A, B, C] as [P2, P2, P2], { x0: 24, y0: 48, x1: 152, y1: 176 }) as [P2, P2, P2];
  const low = t[1][1];
  const tt = t.map((q): P2 => [q[0], q[1] - low + 48]) as [P2, P2, P2];
  const u = tt.map((q): P2 => [q[0] + 166, q[1]]) as [P2, P2, P2];
  return { t: tt, u, l: [[168, 48], [336, 48]], h: Math.max(...tt.map((q) => q[1])) + 34 };
}
export const ct: Sub<Ct> = {
  kind: {
    k: 'ct',
    name: '三角形をうつす',
    group: 'うつす作図',
    sub: '3辺の長さから三角形をかく',
    form: 'BC＝{0} cm、CA＝{1} cm、AB＝{2} cm の\n△ABC と同じ三角形をかく',
    f: [numField('BC'), numField('CA'), numField('AB')],
    ex: [vals('ct', [6, 5, 4]), vals('ct', [5, 5, 5]), vals('ct', [5, 4, 3])],
  },
  read(v) {
    const [a, b, c] = ['BC', 'CA', 'AB'].map((n, i) => num(v, i, n, 1, 30, 'cm', '紙に図をかける長さにするため'));
    const m = Math.max(a, b, c),
      r = a + b + c - m;
    if (m >= r) throw new UserError('この3つの長さでは、三角形ができません。いちばん長い辺を、ほかの2つの辺の和より短くしてください');
    const p = { a, b, c },
      [A, B, C] = triSSS(a, b, c);
    const h = A[1] / m;
    if (h < 0.2 || B[0] > C[0] || A[0] < -0.45 * a || A[0] > 1.45 * a) throw new UserError('三角形が細長くなりすぎて、図が見えにくくなります。3つの辺の長さを、もう少し近づけてください');
    return p;
  },
  pad(p) {
    const q = ctPts(p),
      [A, B, C] = q.t;
    const g: P2 = [(A[0] + B[0] + C[0]) / 3, (A[1] + B[1] + C[1]) / 3];
    const d = (a: P2, b: P2): number => (Math.atan2((a[1] + b[1]) / 2 - g[1], (a[0] + b[0]) / 2 - g[0]) * 180) / Math.PI;
    return new Pad(
      q.h,
      [ln('bc', B, C), ln('ca', C, A), ln('ab', A, B), pt('A', A, { bare: true, dir: 90 }), pt('B', B, { bare: true, dir: 200 }), pt('C', C, { bare: true, dir: 340 }), by('a', B, C, cm(p.a), { dir: 270, size: 13 }), by('b', C, A, cm(p.b), { dir: d(C, A), size: 13 }), by('c', A, B, cm(p.c), { dir: d(A, B), size: 13 }), ln('l', q.l[0], q.l[1]), pt('B′', q.u[1], { id: 'B2', dir: 250, r: 3 })],
      `三角形ABC。BC=${p.a} cm、CA=${p.b} cm、AB=${p.c} cm。右に、点B′ を通る直線`,
    );
  },
  text: (p) => `3辺が ${p.a}cm、${p.b}cm、${p.c}cm の三角形をうつす`,
  ask: (p) => ({ text: `${M(`BC=${cm(p.a)}`)}、${M(`CA=${cm(p.b)}`)}、${M(`AB=${cm(p.c)}`)} の $△ABC$ がある。\n右の直線の上に、**同じ三角形** を作図しよう。` }),
  start: () => '△ABC と、ぴったり重なる三角形をかく',
  solve(p) {
    const w = new Work(this.pad(p)),
      q = ctPts(p),
      [A, B, C] = q.t,
      [A2, B2, C2] = q.u;
    w.start('$△ABC$ と同じ三角形 $A′B′C′$ をかく', { label: '問題の図', desc: '3つの **辺の長さ** を、コンパスで順にうつす。角をはからなくてもかける', goal: this.start(p), why: Y.carryLen() });
    w.group('BC をうつす', '直線の上に、辺 BC と同じ長さをとる', 'コンパスを $BC$ に合わせて、$B′$ を中心に弧をかく', choose('直線の上に $C′$ をとるには、どの長さをうつす？', '$BC$', [
      p.c !== p.a && ['$AB$', '$B′$ から $C′$ までに当たる辺は、もとの三角形ではどれかな？'],
      p.b !== p.a && ['$CA$', '$C′$ は、$B′$ からの長さで決まるよ'],
      ['直線の右のはしまでの長さ', '直線のはしは、紙に合わせてかいてあるだけ。もとの三角形の辺を使おう'],
    ]));
    w.hand('$BC$ の長さを、$B′$ から直線の上にとる', w.act([meas(B, C, 'a'), cut('x', B2, [C2], 'a')], { add: [pt('C′', C2, { id: 'C2', dir: 290, r: 3 }), eqs('e1', B, C, 1, 'a'), eqs('f1', B2, C2, 1, 'a')] }), { label: 'BC をうつす', desc: '直線との交点を $C′$ とする。$B′C′=BC$', why: Y.radius('B′') });
    w.group('A′ をさがす', '残りの頂点を、2つの長さで決める', '$B′$ から $AB$、$C′$ から $CA$ の長さの弧をかく', choose('$A′$ は、どんな点？', '$B′$ から $AB$、$C′$ から $CA$ の長さの点', [
      ['$B′$ から $CA$、$C′$ から $AB$ の長さの点', 'それだと、左右がうら返しの三角形になる。対応する辺をたしかめよう'],
      p.b !== p.c && ['$B′C′$ のまん中の、真上の点', '真上にあるのは、$AB$ と $CA$ が同じ長さのときだけだよ'],
      ['直線の上がわの、すきな点', '3つの辺の長さを、ぜんぶそろえたいね'],
    ], undefined, p.b === p.c ? (a, b) => a !== b && a.includes('長さの点') && b.includes('長さの点') : undefined));
    w.hand('$AB$ の長さの幅で、$B′$ を中心に弧をかく', w.act([meas(B, A, 'b'), cut('y', B2, [A2], 'b')], { add: [eqs('e2', A, B, 2, 'b')] }), { label: 'AB をうつす', desc: 'この弧の上の点は、どこも $B′$ から $AB$ と同じきょり' });
    w.hand('$CA$ の長さの幅で、$C′$ を中心に弧をかく', w.act([meas(C, A, 'c'), cut('z', C2, [A2], 'c')], { add: [eqs('e3', C, A, 3, 'c'), pt('A′', A2, { id: 'A2', dir: 90 })] }), { label: 'CA をうつす', desc: '2つの弧の交点が $A′$。両方の長さに合う点は、上がわにここだけ', why: Y.sss() });
    w.group('辺を引く', '3つの頂点を結ぶ', '$A′$ と $B′$、$A′$ と $C′$ を結ぶ', choose('できる三角形は、もとの三角形とくらべると？', '形も大きさも同じ', [
      ['形は同じで、大きさがちがう', '長さは、コンパスでそのままうつしたね'],
      ['角の大きさだけがちがう', '3つの辺の長さが決まると、三角形の形は1つに決まるよ'],
    ]));
    w.hand('$A′B′$、$A′C′$ を結ぶ', w.act([rule('r1', A2, B2, 'e', 'ans'), rule('r2', A2, C2, 'e', 'ans')], { add: [ln('r3', B2, C2, { pen: 'e', w: 3, role: 'mark' }), area('t', [A2, B2, C2], 'e', { fill: 0.1 })], hide: ['f1'] }), { label: '辺を引く', desc: '3つの辺が、それぞれもとの三角形と同じ長さになった' });
    w.note([ctr('A′B′=AB, B′C′=BC'), ctr('C′A′=CA')], w.show({ add: [eqs('g1', B2, C2, 1, 'a'), eqs('g2', A2, B2, 2, 'b'), eqs('g3', C2, A2, 3, 'c')], alt: '2つの三角形は、3つの辺がそれぞれ等しい' }), { label: '長さをくらべる', desc: '同じ印の辺どうしは、コンパスでうつした同じ長さ', why: Y.copy() });
    void circleCircle;
    void dist;
    return w.done({ answer: `$△A′B′C′$ が、$△ABC$ と同じ三角形`, check: `うつした3つの長さは ${M(cm(p.a))}、${M(cm(p.b))}、${M(cm(p.c))}。紙を切りぬいて重ねると、ぴったり重なる。`, doneGoal: '同じ三角形がかけた！' });
  },
  make: (t) =>
    until(() => {
      const a = t.ri(4, 9),
        b = t.ri(3, 9),
        c = t.ri(3, 9),
        m = Math.max(a, b, c);
      if (a + b + c - m < m * 1.25 || a < 0.7 * m) return null;
      return vals('ct', [a, b, c]);
    }),
};
