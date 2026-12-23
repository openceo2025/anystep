/* 作図の応用：紙を折ったときの折り目・直線に寄る最短の道・2つの直線に寄る最短の道。
 * どちらも「折ると重なる点どうしは、折り目の線について対称」を使う。 */
import { UserError } from '../../core/step.ts';
import { fitTo, foldP } from '../../figure/anglefig.ts';
import { dist, foot, meet, mid, polar, reflect, type P2 } from '../../figure/geom.ts';
import { dotp, poly, type El } from '../../figure/scene.ts';
import { ctr, eq } from '../../kit/line.ts';
import { until } from '../../kit/rng.ts';
import type { Quiz } from '../../kit/theme.ts';
import { rOpt, vals } from '../../kit/vals.ts';
import { ellAt } from './basic.ts';
import { area, at, choose, cut, dg, doAB, doPB, eqs, lim, ln, M, NAMES, np, num, numField, pt, rule, to, Work, type NP, type Sub } from './hands.ts';
import { full, nameAt, Pad } from './pad.ts';
import * as Y from './whys.ts';

/* ---- 折り目 ---- */

type FK = 'ac' | 'ab' | 'bm' | 'e1' | 'e2';
interface Fold {
  t: number;
  y: number;
  k: FK;
}
interface FoldG {
  A: P2;
  B: P2;
  C: P2;
  D: P2;
  M: P2;
  h: number;
  /** 折り目の両はし */
  c: [P2, P2];
}
function foldPts(p: Fold): FoldG {
  const h = 230;
  /* 対角線の両はしを重ねるときは、折り返した紙が下にはみ出す。そのぶん、紙を小さくして上へ寄せる */
  const over = p.k === 'ac' ? (Math.min(p.t, p.y) ** 2 * Math.max(p.t, p.y)) / (p.t ** 2 + p.y ** 2) : 0;
  const wide = p.k === 'ac' && p.t > p.y;
  const s = Math.min(216 / (p.y + (wide ? 2 * over : 0)), (over && !wide ? 186 : 136) / (p.t + (wide ? 0 : over))),
    w = p.y * s,
    q = p.t * s,
    x = 171 - w / 2,
    y = over && !wide ? h - 24 - q : (h - q) / 2;
  const A: P2 = [x, y + q],
    B: P2 = [x, y],
    C: P2 = [x + w, y],
    D: P2 = [x + w, y + q],
    m = mid(A, D);
  const line: [P2, P2] =
    p.k === 'e1'
      ? [B, at(B, to([0, 0], [1, 1]), 10)]
      : p.k === 'e2'
        ? [C, at(C, [to(C, B)[0] + to(C, A)[0], to(C, B)[1] + to(C, A)[1]], 10)]
        : ((): [P2, P2] => {
            const [a, b] = p.k === 'ac' ? [A, C] : p.k === 'ab' ? [A, B] : [B, m];
            const u = to(a, b),
              n = mid(a, b);
            return [n, at(n, [-u[1], u[0]], 10)];
          })();
  /* 折り目が、長方形のふちと交わる点 */
  const hit: P2[] = [];
  for (const [a, b] of [[A, B], [B, C], [C, D], [D, A]] as [P2, P2][]) {
    const z = meet(line[0], line[1], a, b);
    if (!z) continue;
    const L = dist(a, b);
    if (dist(a, z) <= L + 1e-6 && dist(b, z) <= L + 1e-6 && !hit.some((o) => dist(o, z) < 1e-6)) hit.push(z);
  }
  return { A, B, C, D, M: m, h, c: [hit[0], hit[1]] };
}
const FOLD: Record<FK, { t: string; ask: string; a: string; b: string }> = {
  ac: { t: '頂点A を、頂点C に重ねる', ask: '頂点 $A$ が、頂点 $C$ に重なる', a: 'A', b: 'C' },
  ab: { t: '頂点A を、頂点B に重ねる', ask: '頂点 $A$ が、頂点 $B$ に重なる', a: 'A', b: 'B' },
  bm: { t: '頂点B を、AD の中点M に重ねる', ask: '頂点 $B$ が、辺 $AD$ の中点 $M$ に重なる', a: 'B', b: 'M' },
  e1: { t: '辺BA を、辺BC に重ねる', ask: '辺 $BA$ が、辺 $BC$ に重なる', a: 'BA', b: 'BC' },
  e2: { t: '辺CB を、対角線CA に重ねる', ask: '辺 $CB$ が、対角線 $CA$ に重なる', a: 'CB', b: 'CA' },
};
export const fold: Sub<Fold> = {
  kind: {
    k: 'fold',
    name: '折り目の線',
    group: '作図の応用',
    sub: '点を点に・辺を辺に重ねる',
    form: '長方形の紙ABCD（たて {0} cm、横 {1} cm）を、\n{a}ように折る。\n折り目の線を作図する',
    f: [numField('たて'), numField('横')],
    o: [{ name: '折り方', items: (Object.keys(FOLD) as FK[]).map((v) => ({ v, t: FOLD[v].t })) }],
    ex: [vals('fold', [6, 9], ['ac']), vals('fold', [6, 9], ['e1']), vals('fold', [5, 8], ['bm']), vals('fold', [6, 9], ['e2'])],
  },
  read(v) {
    const t = num(v, 0, 'たての長さ', 1, 100, 'cm', '紙に図をかける長さにするため'),
      y = num(v, 1, '横の長さ', 1, 100, 'cm', '紙に図をかける長さにするため');
    if (Math.max(t, y) > 2.5 * Math.min(t, y)) throw new UserError('長方形が細長くなりすぎて、図が見えにくくなります。長いほうを、短いほうの 2.5倍までにしてください');
    return { t, y, k: rOpt(v, 0, ['ac', 'ab', 'bm', 'e1', 'e2']) };
  },
  pad(p) {
    const g = foldPts(p);
    return new Pad(
      g.h,
      [area('paper', [g.A, g.B, g.C, g.D], 'g', { line: true, fill: 0.08 }), pt('A', g.A, { bare: true, dir: 135 }), pt('B', g.B, { bare: true, dir: 225 }), pt('C', g.C, { bare: true, dir: 315 }), pt('D', g.D, { bare: true, dir: 45 }), ...(p.k === 'bm' ? [pt('M', g.M, { dir: 90 })] : []), ...(p.k === 'e2' ? [ln('ca', g.C, g.A)] : [])],
      `長方形の紙ABCD。たて ${p.t} cm、横 ${p.y} cm`,
    );
  },
  text: (p) => `長方形の紙（${p.t}×${p.y}）で、${FOLD[p.k].t.replace('頂点', '').replace('、頂点', '、')}折り目`,
  ask: (p) => ({ text: `長方形の紙 $ABCD$ を、**${FOLD[p.k].ask}** ように折る。\nこのときの **折り目の線** を作図しよう。` }),
  start: () => '折ったときにできる、折り目の線をかく',
  solve(p) {
    const w = new Work(this.pad(p)),
      g = foldPts(p),
      F = FOLD[p.k];
    const side = p.k === 'e1' || p.k === 'e2';
    const of = (n: string): P2 => ({ A: g.A, B: g.B, C: g.C, D: g.D, M: g.M })[n as 'A']!;
    w.start(`折ると、${side ? `辺 ${M(F.a)} と ${M(F.b)}` : `点 ${M(F.a)} と ${M(F.b)}`} がぴったり重なる`, { label: '問題の図', desc: '折って重なる図形どうしは、折り目について **線対称**。折り目が対称の軸になる', goal: this.start(p) });
    if (!side) {
      const A = np(F.a, of(F.a)),
        B = np(F.b, of(F.b));
      const drawn = p.k === 'ab';
      w.group(drawn ? '重なる点を見つける' : '重なる点を結ぶ', '折り目が、どんな線かを考える', drawn ? '重なる2点は、辺 $AB$ の両はし' : `重なる点 ${M(F.a)} と ${M(F.b)} を結ぶ`, choose('折り目は、どんな線になる？', NAMES.pb(F.a, F.b), [
        p.k === 'ac' ? (p.t === p.y ? ['$A$ と、$BC$ の中点を結ぶ線', 'その線で折っても、$A$ は動かないよ。$A$ と $C$ から等しいきょりの線は？'] : ['もう1本の対角線 $BD$', '$BD$ で折っても、$A$ は $C$ に重ならないよ。$A$ と $C$ から等しいきょりの線は？']) : [NAMES.ab(F.a), '点を点に重ねるときは、2つの **点** から等しいきょりの線を考えよう'],
        [`直線 ${M(F.a + F.b)}`, `その線で折っても、${M(F.a)} は動かないよ`],
      ]));
      if (drawn) w.note([ctr('A" と "B" が重なる"')], w.show({ add: [pt('', g.A, { id: 'fa', pen: 'a', r: 5 }), pt('', g.B, { id: 'fb', pen: 'a', r: 5 })], alt: '重なる2つの点A、B' }), { label: '重なる点を見つける', desc: '線分 $AB$ の垂直二等分線をかけばよい', why: Y.fold('A', 'B') });
      else w.hand(`${M(F.a)} と ${M(F.b)} を結ぶ`, w.act([rule('d', A.p, B.p, 'g', 'line')], { add: [pt('', A.p, { id: 'fa', pen: 'a', r: 5 }), pt('', B.p, { id: 'fb', pen: 'a', r: 5 })] }), { label: '重なる点を結ぶ', desc: `線分 ${M(F.a + F.b)} の垂直二等分線をかけばよい`, why: Y.fold(F.a, F.b) });
      doPB(w, A, B, { id: 'k', pen: 'a', quiz: choose('折り目の上の点は、どんな点？', `${M(F.a)} と ${M(F.b)} から等しいきょり`, [[`${M(F.a)} のほうに近い`, '折ると2つの点が重なるから、折り目からのきょりは同じだよ'], ['辺からのきょりが、どこも同じ', 'こんどは、点と点を重ねているよ']]) });
    } else {
      const O = np(F.a[0], of(F.a[0])),
        X = np(F.a[1], of(F.a[1])),
        Z = np(F.b[1], of(F.b[1]));
      const nm = `${X.n}${O.n}${Z.n}`;
      doAB(w, O, X, Z, {
        id: 'k',
        pen: 'a',
        pen2: 'b',
        name: nm,
        r: 48,
        goal: '折り目になる線をかく',
        desc: `${M(`∠${nm}`)} の二等分線をかく`,
        quiz: choose('折り目は、どんな線になる？', NAMES.ab(nm), [
          [p.k === 'e1' ? '$B$ と、$AD$ の中点を結ぶ線' : '$C$ と、$AB$ の中点を結ぶ線', '向かいの辺の「まん中」を通るとはかぎらないよ。折り目の両がわの **角** は、どうなる？'],
          !(p.k === 'e1' && p.t === p.y) && [NAMES.pb(X.n, Z.n), `点 ${M(X.n)} が ${M(Z.n)} に重なるとはかぎらないよ。重なるのは、辺と辺だね`],
          p.k === 'e1' && p.t !== p.y && ['対角線 $BD$', '対角線が角を半分に分けるのは、正方形のときだけだよ'],
        ]),
        why: Y.foldSide(O.n),
      });
    }
    /* 紙の中の部分だけが折り目。動かすほうの紙を、折り目で折り返す */
    const [c0, c1] = g.c;
    const move = p.k === 'ac' || p.k === 'ab' ? g.A : p.k === 'bm' ? g.B : p.k === 'e1' ? g.A : g.B;
    const sgn = (x: P2): number => (c1[0] - c0[0]) * (x[1] - c0[1]) - (c1[1] - c0[1]) * (x[0] - c0[0]);
    const ring: P2[] = [];
    const vs = [g.A, g.B, g.C, g.D];
    vs.forEach((v, i) => {
      if (sgn(v) * sgn(move) > 1e-3) ring.push(v);
      const n = vs[(i + 1) % 4];
      for (const c of [c0, c1]) if (Math.abs(dist(v, c) + dist(c, n) - dist(v, n)) < 1e-6 && !ring.some((r) => dist(r, c) < 1e-6)) ring.push(c);
    });
    w.group('折り目を決める', '紙の中にある部分が、折り目になる', 'かいた線のうち、紙の中の部分が折り目', choose('折り目は、かいた線のどの部分？', '紙の中にある部分', [['弧の交点から交点まで', '弧の交点は、線を引くための目印。折り目は、紙のはしからはしまでだよ'], ['紙の外もふくめた全部', '紙が無い所には、折り目はつかないね']]));
    w.hand('紙の中の部分を、折り目とする', w.act([rule('ans', c0, c1, 'e', 'ans')]), { label: '折り目を決める', desc: '赤い線が、紙についた折り目' });
    const at1 = (t: number): El[] => [
      poly('flap', ring.map((x) => foldP(x, c0, c1, t)), { pen: 'a', fill: 0.3, w: 2 }),
      dotp('fly', foldP(move, c0, c1, t), { pen: 'a', r: 5 }),
    ];
    w.group('折ってたしかめる', '本当に重なるか、紙を折ってみる', `折り目で折ると、${side ? '辺が辺に' : '点が点に'}重なる`);
    w.note([ctr(side ? `"辺 "${F.a}" と "${F.b}" が重なる"` : `${F.a}" と "${F.b}" が重なる"`)], w.pad.play(at1, { ms: 2200, alt: `折り目で折ったところ。${side ? `辺${F.a} が ${F.b}` : `${F.a} が ${F.b}`} に重なっている` }), { label: '折ってたしかめる', desc: side ? '青い紙の辺が、もう1つの辺にぴったり重なった' : `青い点 ${M(F.a)} が、${M(F.b)} の上にぴったり重なった`, why: Y.bothSides() });
    return w.done({ answer: side ? `${NAMES.ab(`${F.a[1]}${F.a[0]}${F.b[1]}`)}（紙の中の部分）が **折り目**` : `${NAMES.pb(F.a, F.b)}（紙の中の部分）が **折り目**`, check: side ? '折り目の両がわの角は、折ると重なるから等しい。二等分線になっている。' : `折り目の上のどの点からも、${M(F.a)} と ${M(F.b)} までの長さは等しい。コンパスでくらべてみよう。`, doneGoal: '折り目がかけた！' });
  },
  make: (t) =>
    until(() => {
      const a = t.ri(4, 9),
        b = t.ri(5, 14);
      return b <= a || b > 2.2 * a ? null : vals('fold', [a, b], [t.pick(['ac', 'ac', 'ab', 'bm', 'e1', 'e1', 'e2'])]);
    }),
};

/* ---- 直線に寄る、最短の道 ---- */

interface Sho {
  a: number;
  b: number;
  w: number;
}
function shoPts(p: Sho): { A: P2; B: P2; A2: P2; P: P2; F: P2; G: P2; h: number } {
  const h = 232,
    b = Math.abs(p.b),
    x = (p.w * p.a) / (p.a + b);
  const [A, B, A2, P, F, G] = fitTo([[0, p.a], [p.w, p.b], [0, -p.a], [x, 0], [0, 0], [p.w, 0]] as P2[], { x0: 62, y0: 24, x1: 290, y1: h - 28 });
  return { A, B, A2, P, F, G, h };
}
export const short: Sub<Sho> = {
  kind: {
    k: 'short',
    name: '最短の道',
    group: '作図の応用',
    sub: '川に寄って帰る、いちばん短い道',
    form: '直線ℓ から {0} cm の点A と、{1} cm の点B がある。\n（横に {2} cm はなれている）\nAP＋PB が最短になる、ℓ の上の点P',
    f: [numField('A と ℓ のきょり', '-.'), numField('B と ℓ のきょり', '-.'), numField('横のきょり')],
    ex: [vals('short', [3, 4, 7]), vals('short', [4, 2, 6]), vals('short', [3, -4, 6])],
    note: 'ℓ の反対がわにある点は、$-4$ のように、負の数で入れる',
  },
  read(v) {
    const a = num(v, 0, 'A と ℓ のきょり', -20, 20, 'cm', '紙に図をかける長さにするため'),
      b = num(v, 1, 'B と ℓ のきょり', -20, 20, 'cm', '紙に図をかける長さにするため'),
      w = num(v, 2, '横のきょり', 0, 40, 'cm', '紙に図をかける長さにするため');
    if (a === 0 || b === 0) throw new UserError('点が ℓ の上にあると、寄り道をしなくても ℓ を通っています。きょりは 0 でない数にしてください');
    if (w === 0) throw new UserError('A と B がたてにならぶと、まっすぐ下りる道が、そのまま最短です。横のきょりを、0 より大きくしてください');
    const p = a < 0 ? { a: -a, b: -b, w } : { a, b, w };
    const q = shoPts(p);
    if (Math.min(dist(q.A, q.F), dist(q.B, q.G)) < 22 || dist(q.F, q.G) < 50) throw new UserError('この数だと、点と直線が近づきすぎて、図が見えにくくなります。3つの長さを、もう少し近い数にしてください');
    return p;
  },
  pad(p) {
    const { A, B, F, G, h } = shoPts(p),
      [a, b] = full(F, G, h, 8);
    return new Pad(h, [ln('l', a, b), nameAt('ℓ', ellAt(a, b)), pt('A', A, { r: 4.4 }), pt('B', B, { r: 4.4 })], p.b > 0 ? '直線ℓ と、同じがわにある2点A、B' : '直線ℓ と、その両がわにある2点A、B');
  },
  text: (p) => (p.b > 0 ? '直線ℓ に寄って、A から B へ行く最短の道' : '直線ℓ をこえて、A から B へ行く最短の道'),
  ask: (p) => ({ text: `$A$ から、直線 $ℓ$（川の岸）${p.b > 0 ? 'に寄って' : 'を通って'}、$B$ へ行く。\n$AP+PB$ が **いちばん短く** なる、$ℓ$ の上の点 $P$ を作図しよう。` }),
  start: () => '道がいちばん短くなる点P を見つける',
  solve(p) {
    const w = new Work(this.pad(p)),
      { A, B, A2, P, F, G, h } = shoPts(p);
    if (p.b < 0) {
      w.start('$A$ と $B$ は、$ℓ$ の **反対がわ** にある', { label: '問題の図', desc: 'どの道を通っても、かならず $ℓ$ を1回はこえる', goal: this.start(p) });
      w.group('まっすぐ結ぶ', 'いちばん短い道をかく', '$A$ と $B$ を、まっすぐ結ぶ', choose('$A$ から $B$ への、いちばん短い道は？', '$A$ と $B$ を結ぶ線分', [['$A$ から $ℓ$ へまっすぐ下りて、$B$ へ行く道', 'その道は、とちゅうで折れまがっている。まっすぐより長くなるよ'], p.a !== -p.b && [`${NAMES.pb('A', 'B')} と $ℓ$ の交点を通る道`, 'それは「2点から等しいきょり」の点。いちばん短い道とは、かぎらないよ']]));
      w.hand('線分 $AB$ を引く', w.act([rule('ans', A, B, 'e', 'ans')], { add: [pt('P', P, { pen: 'e', r: 5 })] }), { label: 'まっすぐ結ぶ', desc: '$AB$ と $ℓ$ の交点を $P$ とする', why: Y.straight() });
      w.group('くらべる', 'ほかの点を通る道と、長さをくらべる', 'ほかの点を通ると、折れまがって遠回りになる');
      const Q = at(P, to(F, G), dist(P, G) > 46 ? 36 : -36);
      w.note([ctr('AP+PB<AQ+QB')], w.show({ add: [pt('Q', Q, { pen: 'g' }), ln('q1', A, Q, { pen: 'g', dash: true, role: 'mark' }), ln('q2', Q, B, { pen: 'g', dash: true, role: 'mark' })], alt: 'ほかの点Q を通る道は、折れまがっている' }), { label: 'くらべる', desc: '2点を結ぶ線のうち、いちばん短いのは **線分**', why: Y.straight() });
      return w.done({ answer: '線分 $AB$ と $ℓ$ の交点 $P$', check: 'ひもを $A$ と $B$ の間でぴんと張ってみよう。まっすぐになって、$P$ の所を通る。', doneGoal: '最短の道が見つかった！' });
    }
    const u = to(F, G),
      d = dist(A, F),
      k = lim(d * 0.8, 22, 52);
    const C = at(F, u, -k),
      D = at(F, u, k);
    w.start('$A$ から $ℓ$ に寄って $B$ へ。折れまがった道を、**まっすぐ** になおしたい', { label: '問題の図', desc: '長さを変えずに、道を1本のまっすぐな線分になおせれば、それがいちばん短い', goal: this.start(p) });
    w.group('A を折り返す', 'ℓ について、A と対称な点 A′ をかく', '$ℓ$ を折り目にして、$A$ と重なる点 $A′$ を作図する', choose('はじめに、何をかく？', '$ℓ$ について $A$ と対称な点 $A′$', [
      p.a !== p.b && [NAMES.pb('A', 'B'), 'それを使うと「2点から等しいきょり」の点になる。いちばん短い道の点とは、かぎらないよ'],
      ['$A$ から $ℓ$ への垂線の足（そこが $P$）', '$A$ からは近くても、$B$ までが遠くなってしまうよ'],
      ['線分 $AB$', '$AB$ をかいても、$ℓ$ に寄れないね'],
    ]));
    w.hand('$A$ を中心に弧をかいて、$ℓ$ の上に $C$、$D$ をとる', w.act([cut('c', A, [C, D], 'a')], { add: [pt('C', C, { dir: 250 }), pt('D', D, { dir: 290 })] }), { label: 'A を中心に弧をかく', desc: '$AC=AD$ になる。垂線の作図の、はじめの手と同じ' });
    w.hand('同じ幅で、$C$、$D$ を中心に、反対がわへ弧をかく', w.act([cut('d1', C, [A2], 'a'), cut('d2', D, [A2], 'a')], { add: [pt('A′', A2, { id: 'A2', pen: 'b', r: 4.6, dir: 0 })] }), { label: 'A′ をとる', desc: '4つの長さが等しいひし形になるから、交点 $A′$ は、$A$ を $ℓ$ で折り返した点', why: Y.pbTrue(['A', 'A′', 'C', 'D'], A, A2, C, 'なぜ、A′ は折り返した点なの？') });
    w.group('A′ と B を結ぶ', 'まっすぐな道をかいて、P を決める', '$A′$ と $B$ を、まっすぐ結ぶ', choose('点 $P$ は、どう決める？', '$A′$ と $B$ を結ぶ線と、$ℓ$ の交点', [
      ['$A$ と $A′$ を結ぶ線と、$ℓ$ の交点', '$B$ が関係していないね。$B$ までの道も、まっすぐにしたい'],
      ['$C$ と $D$ のまん中', 'そこは、$A$ の真下。$B$ が遠くなってしまうよ'],
    ]));
    w.hand('線分 $A′B$ を引き、$ℓ$ との交点を $P$ とする', w.act([rule('m', A2, B, 'b', 'line')], { add: [pt('P', P, { pen: 'e', r: 5.2 })] }), { label: 'A′ と B を結ぶ', desc: '$A′$ から $B$ への、いちばん短い道は、まっすぐな線分', why: Y.straight() });
    w.group('A→P→B の道', 'もとの A からの道にもどす', '$AP$ と $PB$ を結ぶ', choose('$AP$ と等しい長さは？', '$A′P$', [p.a !== p.b && ['$PB$', '$AP$ と $PB$ は、等しいとはかぎらないよ'], ['$AC$', '$C$ は、折り返しに使った点。$ℓ$ で折ると、$AP$ はどこに重なる？']]));
    w.hand('$A$ と $P$、$P$ と $B$ を結ぶ', w.act([rule('ans1', A, P, 'e', 'ans'), rule('ans2', P, B, 'e', 'ans')]), { label: 'A→P→B の道', desc: 'これが、$ℓ$ に寄って $B$ へ行く、いちばん短い道' });
    w.note([eq('AP+PB', 'A′P+PB=A′B')], w.show({ add: [eqs('e1', A, P, 1, 'e', { w: 3 }), eqs('e2', A2, P, 1, 'b')], alt: 'AP と A′P は同じ長さ。だから道の長さは A′B と同じ' }), { label: '長さを見る', desc: '折ると重なるから $AP=A′P$。道の長さは、まっすぐな $A′B$ と同じ', why: Y.mirror('A', 'B') });
    const Q = at(P, u, dist(P, G) > dist(P, F) ? 40 : -40);
    w.note([ctr('AP+PB<AQ+QB')], w.show({ add: [pt('Q', Q, { pen: 'g' }), ln('q1', A, Q, { pen: 'g', dash: true, role: 'mark' }), ln('q2', Q, B, { pen: 'g', dash: true, role: 'mark' }), ln('q3', A2, Q, { pen: 'g', dash: true, role: 'mark' })], alt: 'ほかの点Q を通ると、A′→Q→B が折れまがって長くなる' }), { label: 'ほかの点とくらべる', desc: 'ほかの点 $Q$ だと、$A′→Q→B$ が折れまがる。だから長くなる' });
    void h;
    return w.done({ answer: '$ℓ$ について $A$ と対称な点 $A′$ をとり、線分 $A′B$ と $ℓ$ の交点を $P$ とする', check: `$B$ のほうを折り返して $B′$ をとり、$A$ と結んでみよう。$ℓ$ との交点は、同じ $P$ になる。`, doneGoal: '最短の道が見つかった！' });
  },
  make: (t) =>
    until(() => {
      const a = t.ri(2, 6),
        b = t.ri(2, 6),
        w = t.ri(4, 10);
      if (a + b < w * 0.6 || w < Math.max(a, b)) return null;
      const v = vals('short', [a, t.chance(0.1) ? -b : b, w]);
      try {
        short.read(v);
        return v;
      } catch {
        return null;
      }
    }),
};

/* ---- 2つの直線に寄る、最短の道 ---- */

interface Sh2 {
  deg: number;
  k: 'aa' | 'ab';
}
function sh2Pts(p: Sh2): { O: P2; X: P2; Z: P2; A: P2; B: P2; A2: P2; B2: P2; P: P2; Q: P2; h: number } {
  const h = 236,
    O0: P2 = [0, 0],
    t = p.deg,
    X0 = polar(O0, 1.45, -t / 2),
    Z0 = polar(O0, 1.45, t / 2);
  const A0 = polar(O0, 1, p.k === 'aa' ? t * 0.06 : -t * 0.14),
    B0 = p.k === 'aa' ? A0 : polar(O0, 0.72, t * 0.14);
  const A1 = reflect(A0, O0, X0),
    B1 = reflect(B0, O0, Z0);
  const P0 = meet(A1, B1, O0, X0)!,
    Q0 = meet(A1, B1, O0, Z0)!;
  const [O, A, B, A2, B2, P, Q] = fitTo([O0, A0, B0, A1, B1, P0, Q0] as P2[], { x0: 30, y0: 26, x1: 290, y1: h - 26 }, 210);
  const ray = (d: number): P2 => {
    const e = full(O, polar(O, 10, d), h, 8)[1];
    return dist(O, e) > 300 ? polar(O, 300, d) : e;
  };
  return { O, X: ray(-t / 2), Z: ray(t / 2), A, B, A2, B2, P, Q, h };
}
export const sh2: Sub<Sh2> = {
  kind: {
    k: 'shorttwo',
    name: '2直線に寄る道',
    group: '作図の応用',
    sub: 'OX と OY に寄る、最短の道',
    form: '∠XOY＝{0}° の中で、\n{a}、いちばん短い道',
    f: [numField('∠XOY')],
    o: [{ name: '道', items: [{ v: 'ab', t: 'A→OX→OY→B と進む' }, { v: 'aa', t: 'A→OX→OY→A と、もとにもどる' }] }],
    ex: [vals('shorttwo', [50], ['ab']), vals('shorttwo', [45], ['aa']), vals('shorttwo', [70], ['ab'])],
  },
  read(v) {
    const deg = num(v, 0, '∠XOY', 0, 180, '°', '180° より小さい角を考えます'),
      k = rOpt(v, 0, ['ab', 'aa']);
    if (deg >= 90) throw new UserError('∠XOY が 90° 以上だと、頂点O を通る道がいちばん短くなって、2つの点P、Q に分かれません。90° より小さい角にしてください');
    if (deg < 30 || deg > 72) throw new UserError('∠XOY は、30° から 72° までにしてください（図の点が重なって、見えにくくなるため）');
    return { deg, k };
  },
  pad(p) {
    const q = sh2Pts(p);
    return new Pad(q.h, [ln('ox', q.O, q.X), ln('oy', q.O, q.Z), pt('O', q.O, { bare: true, dir: 180 }), pt('X', at(q.X, to(q.X, q.O), 8), { bare: true, dir: -p.deg / 2 + 90 }), pt('Y', at(q.Z, to(q.Z, q.O), 8), { bare: true, dir: p.deg / 2 - 90 }), pt('A', q.A, { r: 4.4 }), ...(p.k === 'ab' ? [pt('B', q.B, { r: 4.4 })] : [])], `角XOY は ${p.deg}度。角の中に${p.k === 'ab' ? '点A、B' : '点A'}`);
  },
  text: (p) => `${p.deg}° の角の2辺に寄る最短の道（${p.k === 'ab' ? 'A から B へ' : 'A にもどる'}）`,
  ask: (p) => ({ text: `${M(`∠XOY=${dg(p.deg)}`)} の中に${p.k === 'ab' ? '点 $A$、$B$' : '点 $A$'} がある。\n$A$ から、辺 $OX$ の上の点 $P$、辺 $OY$ の上の点 $Q$ を順に通って、${p.k === 'ab' ? '$B$ へ行く' : '$A$ にもどる'} **最短の道** を作図しよう。` }),
  start: (p) => `A→P→Q→${p.k === 'ab' ? 'B' : 'A'} が、いちばん短くなる道をかく`,
  solve(p) {
    const w = new Work(this.pad(p)),
      q = sh2Pts(p),
      two = p.k === 'ab';
    const B = two ? 'B' : 'A',
      B2 = two ? 'B′' : 'A′′';
    w.start('折れまがりが2つある道を、**1本のまっすぐな線** になおしたい', { label: '問題の図', desc: '折れまがる所は、$OX$ の上と $OY$ の上。1つずつ、長さを変えずに、まっすぐになおそう', goal: this.start(p) });
    const flip = (S: NP, a: P2, b: P2, S2: NP, id: string, pen: 'a' | 'c', idn: string, sideN: string, quiz: Quiz[]): void => {
      const F = foot(S.p, a, b),
        d = dist(S.p, F),
        k = lim(d * 0.7, 15, Math.max(15, Math.min(40, dist(F, a) - 4)));
      const u = to(a, b),
        C = at(F, u, -k),
        D = at(F, u, k);
      w.group(`${S.n} を ${sideN} で折り返す`, `${sideN} について、${S.n} と対称な点をかく`, `${M(sideN)} を折り目にして、${M(S.n)} と重なる点 ${M(S2.n)} をかく`, quiz);
      w.hand(`${M(S.n)} を中心に弧をかいて、${M(sideN)} の上に2点をとる`, w.act([cut(`${id}a`, S.p, [C, D], pen, 12)], { add: [pt('', C, { id: `${id}c`, r: 3, pen }), pt('', D, { id: `${id}d`, r: 3, pen })] }), { label: `${S.n} を中心に弧をかく`, desc: '垂線の作図の、はじめの手と同じ' });
      w.hand(`同じ幅で、その2点を中心に弧をかき、交点を ${M(S2.n)} とする`, w.act([cut(`${id}e`, C, [S2.p], pen, 13), cut(`${id}f`, D, [S2.p], pen, 13)], { add: [pt(S2.n, S2.p, { id: idn, pen: 'b', r: 4.6 })] }), { label: '折り返した点をとる', desc: `4つの長さが等しいから、${M(S2.n)} は ${M(S.n)} を ${M(sideN)} で折り返した点`, why: Y.pbTrue([S.n, S2.n, 'C', 'D'], S.p, S2.p, C, `なぜ、${S2.n} は折り返した点なの？`) });
    };
    flip(np('A', q.A), q.O, q.X, np('A′', q.A2), 'f1', 'a', 'A2', 'OX', choose('はじめに寄るのは $OX$。何をかく？', '$OX$ について $A$ と対称な点', [
      ['$A$ から $OX$ に下ろした垂線の足（そこが $P$）', '$A$ からは近くても、そのあとの道が遠くなるかもしれないよ'],
      ['$∠XOY$ の二等分線', 'それは「2辺から等しいきょり」の線。いちばん短い道とは、ちがうよ'],
    ]));
    flip(np(B, q.B), q.O, q.Z, np(B2, q.B2), 'f2', 'c', 'B2', 'OY', choose('道の終わりのほうは、どうする？', `${M(B)} を、$OY$ で折り返す`, [
      [`${M(B)} を、$OX$ で折り返す`, `${M(B)} の前に寄るのは、どちらの辺かな？`],
      ['そのままにする', 'それだと、$OY$ の所で、道が折れまがったままになるよ'],
    ]));
    w.group('まっすぐ結ぶ', '折り返した2点を結んで、P と Q を決める', `${M('A′')} と ${M(B2)} を結ぶ`, choose('点 $P$、$Q$ は、どう決める？', `線分 ${M(`A′${B2}`)} と、$OX$、$OY$ の交点`, [
      [two ? '線分 $AB$ と、$OX$、$OY$ の交点' : '$A$ から $OX$、$OY$ に下ろした垂線の足', two ? '線分 $AB$ は、角の中にある。$OX$ や $OY$ とは交わらないよ' : 'それだと、$P$ から $Q$ までの長さが考えられていないね'],
      ['弧と辺が交わった点', 'それは、折り返しに使っただけの点だよ'],
    ]));
    w.hand(`線分 ${M(`A′${B2}`)} を引く`, w.act([rule('m', q.A2, q.B2, 'b', 'line')], { add: [pt('P', q.P, { pen: 'e', r: 5 }), pt('Q', q.Q, { pen: 'e', r: 5 })] }), { label: 'まっすぐ結ぶ', desc: '$OX$ との交点を $P$、$OY$ との交点を $Q$ とする', why: Y.straight() });
    w.group('道をかく', 'もとの点からの道にもどす', `$A→P→Q→${B}$ と結ぶ`, choose('この道の長さと等しいのは？', `線分 ${M(`A′${B2}`)} の長さ`, [[`線分 ${M(`A${two ? 'B' : 'O'}`)} の長さ`, '折り返すと重なる線分を使って、まっすぐになおしたね'], ['$OP+OQ$ の長さ', '$AP$ は、折ると、どの線分に重なるかな？']]));
    w.hand(`${M('A')}、${M('P')}、${M('Q')}、${M(B)} を順に結ぶ`, w.act([rule('ans1', q.A, q.P, 'e', 'ans'), rule('ans2', q.P, q.Q, 'e', 'ans'), rule('ans3', q.Q, q.B, 'e', 'ans')]), { label: '道をかく', desc: 'これが、$OX$ と $OY$ に寄る、いちばん短い道' });
    w.note([eq('AP', 'A′P'), eq(`Q${B}`, `Q${B2}`)], w.show({ add: [eqs('e1', q.A, q.P, 1, 'e', { w: 3 }), eqs('e2', q.A2, q.P, 1, 'b'), eqs('e3', q.Q, q.B, 2, 'e', { w: 3 }), eqs('e4', q.Q, q.B2, 2, 'b')], alt: '折り返した線分どうしは、同じ長さ' }), { label: '長さを見る', desc: `折ると重なるから、道の長さは、まっすぐな ${M(`A′${B2}`)} と同じ。だから最短`, why: Y.mirror('A', 'Q') });
    return w.done({ answer: two ? '$OX$ について $A$ と対称な点 $A′$、$OY$ について $B$ と対称な点 $B′$ をとる。線分 $A′B′$ と $OX$、$OY$ の交点が $P$、$Q$' : '$OX$、$OY$ について $A$ と対称な点 $A′$、$A′′$ をとる。線分 $A′A′′$ と $OX$、$OY$ の交点が $P$、$Q$', check: `$P$ や $Q$ を少しずらすと、${M('A′')} から ${M(B2)} への線が折れまがって、長くなる。まっすぐな今の道が最短。`, doneGoal: '最短の道が見つかった！' });
  },
  make: (t) => vals('shorttwo', [t.pick([35, 40, 45, 50, 50, 55, 60, 60, 65, 70])], [t.pick(['ab', 'ab', 'aa'])]),
};
