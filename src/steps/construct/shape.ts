/* 図形の作図：三角形の高さと、面積を2等分する直線・平行線・交わる2つの円（たこ形・ひし形）の性質。 */
import { UserError } from '../../core/step.ts';
import { fitTo } from '../../figure/anglefig.ts';
import { dirOf, dist, foot, lerpP, mid, triAngles, type P2 } from '../../figure/geom.ts';
import { ctr, eq } from '../../kit/line.ts';
import { until } from '../../kit/rng.ts';
import { chooseVal } from '../../kit/value.ts';
import { rOpt, vals } from '../../kit/vals.ts';
import { nMx } from '../../math/num.ts';
import { area, at, choose, cm, cut, doOn, doOut, doPB, eqs, lim, ln, M, np, num, numField, pt, room, rule, square, to, Work, type NP, type Sub } from './hands.ts';
import { by, cir, full, nameAt, Pad } from './pad.ts';
import { ellAt } from './basic.ts';
import * as Y from './whys.ts';

/** 三角形の2つの角を読む（B と C）。残りの角 A も、つぶれない大きさか見る */
export function rTri(v: Parameters<Sub<unknown>['read']>[0], min: number, max: number): [number, number] {
  const B = num(v, 0, '∠B', 1, 179, '°', '三角形の角にするため'),
    C = num(v, 1, '∠C', 1, 179, '°', '三角形の角にするため');
  if (B + C >= 180) throw new UserError('∠B と ∠C の和が 180° 以上だと、三角形ができません。2つの角の和を、180° より小さくしてください');
  for (const [n, x] of [['∠B', B], ['∠C', C], ['残りの ∠A', 180 - B - C]] as const) if (x < min || x > max) throw new UserError(`${n} が ${String(Math.round(x * 10) / 10)}° になります。どの角も ${min}° から ${max}° までにしてください（三角形が細長くなって、図が見えにくくなるため）`);
  return [B, C];
}
/** 三角形の頂点の名前（外がわに置く）と3辺 */
export function triIts(A: P2, B: P2, C: P2): ReturnType<typeof ln>[] {
  const g: P2 = [(A[0] + B[0] + C[0]) / 3, (A[1] + B[1] + C[1]) / 3];
  return [ln('AB', A, B), ln('BC', B, C), ln('CA', C, A), pt('A', A, { bare: true, dir: dirOf(g, A) }), pt('B', B, { bare: true, dir: dirOf(g, B) }), pt('C', C, { bare: true, dir: dirOf(g, C) })];
}

/* ---- 高さ・面積の2等分 ---- */

type TriK = 'bc' | 'ca' | 'ab' | 'med';
interface Tri {
  B: number;
  C: number;
  k: TriK;
}
const SIDE: Record<'bc' | 'ca' | 'ab', [number, number, number]> = { bc: [0, 1, 2], ca: [1, 2, 0], ab: [2, 0, 1] };
const ABC = 'ABC';
function triPts(p: Tri): { ps: [P2, P2, P2]; h: number } {
  const t = triAngles(p.B, p.C, 1);
  const ex: P2[] = [];
  if (p.k !== 'med') {
    const [v, a, b] = SIDE[p.k],
      f = foot(t[v], t[a], t[b]);
    /* 垂線の足と、その向こうがわ（弧の交点のぶん）も、紙に入れる */
    ex.push(f, at(f, to(t[v], f), Math.min(0.34, dist(t[v], f) * 0.5)));
  }
  const q = fitTo([...t, ...ex] as P2[], { x0: 40, y0: p.k === 'med' ? 62 : 34, x1: 303, y1: 200 });
  return { ps: [q[0], q[1], q[2]], h: 226 };
}
export const tri: Sub<Tri> = {
  kind: {
    k: 'tri',
    name: '三角形の高さ',
    group: '角・三角形・図形',
    sub: '高さ・面積を2等分する直線',
    form: '△ABC（∠B＝{0}°、∠C＝{1}°）で、\n{a}を作図する',
    f: [numField('∠B'), numField('∠C')],
    o: [{ name: '作図するもの', items: [{ v: 'bc', t: 'BC を底辺とするときの高さ' }, { v: 'ca', t: 'CA を底辺とするときの高さ' }, { v: 'ab', t: 'AB を底辺とするときの高さ' }, { v: 'med', t: 'A を通り、面積を2等分する直線' }] }],
    ex: [vals('tri', [65, 45], ['bc']), vals('tri', [35, 115], ['bc']), vals('tri', [60, 50], ['med']), vals('tri', [70, 50], ['ca'])],
    note: '$90°$ より大きい角があると、高さは三角形の外に出る',
  },
  read(v) {
    const [B, C] = rTri(v, 20, 135);
    const k = rOpt(v, 0, ['bc', 'ca', 'ab', 'med']);
    const an = [180 - B - C, B, C];
    if (k !== 'med') {
      const [, a, b] = SIDE[k];
      for (const i of [a, b]) if (an[i] === 90) throw new UserError(`∠${ABC[i]} が 90° なので、辺${ABC[SIDE[k][0]]}${ABC[i]} がそのまま高さになります。作図はいりません。べつの底辺をえらぶか、角を変えてください`);
    }
    return { B, C, k };
  },
  pad(p) {
    const { ps, h } = triPts(p);
    return new Pad(h, triIts(...ps), `三角形ABC。角Bは ${p.B}度、角Cは ${p.C}度`);
  },
  text: (p) => (p.k === 'med' ? '頂点A を通り、△ABC の面積を2等分する直線' : `△ABC の、${p.k.toUpperCase()} を底辺とするときの高さ（${p.B}°、${p.C}°）`),
  ask: (p) => ({ text: p.k === 'med' ? '頂点 $A$ を通り、$△ABC$ の **面積を2等分** する直線を作図しよう。' : `$△ABC$ で、辺 ${M(p.k.toUpperCase())} を底辺とするときの **高さ** となる線分を作図しよう。` }),
  start: (p) => (p.k === 'med' ? '△ABC の面積を半分に分ける直線をかく' : `${p.k.toUpperCase()} を底辺とするときの高さをかく`),
  solve(p) {
    const w = new Work(this.pad(p)),
      { ps, h } = triPts(p);
    const N: NP[] = ps.map((q, i) => np(ABC[i], q));
    if (p.k === 'med') {
      const [A, B, C] = N,
        m = mid(B.p, C.p),
        iso = Math.abs(dist(A.p, B.p) - dist(A.p, C.p)) < 1e-6;
      w.start('$A$ を通る直線で、三角形を同じ面積の2つに分ける', { label: '問題の図', desc: '分けた2つの三角形は、高さが同じ。面積を等しくするには、何をそろえればよい？', goal: this.start(p) });
      doPB(w, B, C, {
        id: 'l',
        pen: 'a',
        label: 'BC の中点を見つける',
        goal: '底辺 BC を、半分ずつに分ける',
        desc: '$BC$ の垂直二等分線をかいて、中点 $M$ を見つける',
        quiz: choose('$A$ と、どこを結べばよい？', '$BC$ のまん中の点', [
          /* 二等辺三角形では、二等分線も垂線も中点を通るので、まちがいの選択肢にしない */
          !iso && ['$∠A$ を半分に分ける線と $BC$ の交点', '角を半分にしても、底辺の長さは半分とはかぎらないよ'],
          !iso && ['$A$ から $BC$ に下ろした垂線の足', 'それは高さの線。左右の底辺の長さは、等しいとはかぎらないよ'],
          ['$BC$ を、$B$ から $3$ 分の $1$ の所で分ける点', '底辺の長さが、左右でちがってしまうね'],
        ]),
        add: [pt('M', m, { pen: 'e', r: 4.6, dir: 315 })],
        tail: '。$BC$ との交点が、中点 $M$',
      });
      const u = to(A.p, m);
      w.group('A と M を結ぶ', '面積を2等分する直線を引く', '直線 $AM$ を引く', choose('左右の三角形で、同じなのは？', '底辺の長さと高さ', [!iso && ['3つの辺の長さ', '$AB$ と $AC$ の長さは、同じとはかぎらないよ'], !iso && ['まわりの長さ', 'まわりの長さは、面積とは関係がないよ。面積の公式を思い出そう'], ['底辺の長さだけ（高さはちがう）', '高さは、どちらも $A$ から $BC$ までのきょりだよ']]));
      w.hand('直線 $AM$ を引く', w.act([rule('ans', at(A.p, u, -Math.min(18, room(A.p, [-u[0], -u[1]], h, 6))), at(m, u, Math.min(40, room(m, u, h, 8))), 'e', 'ans')]), { label: 'A と M を結ぶ', desc: '$△ABM$ と $△ACM$ に分かれる' });
      w.note([eq('BM', 'CM')], w.show({ add: [area('t1', [A.p, B.p, m], 'a', { fill: 0.18 }), area('t2', [A.p, m, C.p], 'b', { fill: 0.18 }), eqs('m1', B.p, m, 1, 'c'), eqs('m2', m, C.p, 1, 'c')], alt: '2つの三角形は、底辺の長さと高さが等しい' }), { label: '面積をくらべる', desc: '底辺が等しく、高さはどちらも $A$ から $BC$ までのきょり。だから面積が等しい', why: Y.halfArea() });
      return w.done({ answer: '直線 $AM$（$M$ は $BC$ の中点）', check: '三角形の面積は、底辺×高さ÷2。$△ABM$ と $△ACM$ は、底辺も高さも同じだから、面積も同じになる。', doneGoal: '面積を2等分できた！' });
    }
    const [iv, ia, ib] = SIDE[p.k];
    const V = N[iv],
      A = N[ia],
      B = N[ib],
      H = foot(V.p, A.p, B.p);
    const side = p.k.toUpperCase(),
      u = to(A.p, B.p);
    const da = (H[0] - A.p[0]) * u[0] + (H[1] - A.p[1]) * u[1],
      L = dist(A.p, B.p),
      db = L - da,
      iso = Math.abs(da - db) < 1e-6;
    const outside = da < 0 || db < 0;
    const near = Math.min(da, db),
      need = outside || near < 20;
    w.start(`辺 ${M(side)} が底辺のときの、**高さ** をかく`, {
      label: '問題の図',
      desc: `底辺が ${M(side)} のとき、高さは、向かいの頂点 ${M(V.n)} から底辺までの **きょり**`,
      goal: this.start(p),
      why: Y.height(false),
    });
    const d = dist(V.p, H);
    let k = Math.min(lim(d * 0.7, 24, 56), need ? 56 : near);
    if (need) {
      const [e0, e1] = full(A.p, B.p, h, 9);
      /* 垂線の足があるほうへ、のばす */
      const right = db < da;
      const from = right ? B.p : A.p,
        end = right ? e1 : e0;
      w.group(`${side} をのばす`, '垂線がとどくように、底辺をのばす', `辺 ${M(side)} を、${M(right ? B.n : A.n)} の先へのばす`, choose(`${M(V.n)} を中心に弧をかいても、辺 ${M(side)} と2か所で交わらない。どうする？`, `辺 ${M(side)} をのばす`, [
        ['三角形の中で、だいたい垂直な線を引く', '目分量では、垂直にならない。高さは、三角形の外に出ることもあるよ'],
        ['べつの辺を底辺にする', `問題は「${side} が底辺のとき」。底辺をふくむ直線で考えよう`],
      ]));
      w.hand(`辺 ${M(side)} を、${M(right ? B.n : A.n)} の先へのばす`, w.act([rule('ex', from, end, 'k', 'line', true)]), { label: '底辺をのばす', desc: outside ? '高さは、底辺をふくむ直線までのきょり。三角形の外に出てもよい' : '弧と2か所で交わるように、のばしておく', why: outside ? Y.height(true) : undefined });
      k = Math.min(k, room(H, u, h, 10), room(H, [-u[0], -u[1]], h, 10));
    }
    doOut(w, V, A.p, B.p, {
      id: 'v',
      pen: 'a',
      pen2: 'b',
      k,
      line: `${need ? '直線' : '辺'} ${M(side)}`,
      look: 'line',
      label: `${V.n} から垂線をかく`,
      goal: `${V.n} から、底辺に垂直な線をかく`,
      desc: `${M(V.n)} から、${M(side)} に垂線を下ろす`,
      quiz: choose('高さをかくには、どの作図を使う？', `${M(V.n)} を通る、${M(side)} の垂線`, [
        !iso && [`${M(side)} の垂直二等分線`, `それは ${M(side)} のまん中を通る線。${M(V.n)} を通るとはかぎらないよ`],
        !iso && [`${M(`∠${V.n}`)} の二等分線`, '角を半分にする線は、底辺に垂直とはかぎらないよ'],
        [`${M(V.n)} を通る、${M(side)} に平行な線`, '平行な線は、底辺と交わらないよ。きょりをはかる線は、底辺に垂直だね'],
      ]),
      add: [pt('H', H, { pen: 'e', r: 4.4 })],
      tail: '。底辺との交点を $H$ とする',
    });
    w.group('高さを決める', '高さとなる線分をはっきりさせる', `線分 ${M(V.n + 'H')} が高さ`, choose('高さは、どの線分？', M(V.n + 'H'), [
      [M(V.n + A.n), `それは三角形の辺。${M(side)} と垂直ではないよ`],
      [M(V.n + B.n), `それは三角形の辺。${M(side)} と垂直ではないよ`],
    ]));
    w.note([ctr(`${V.n}H⊥${side}`)], w.show({ add: [ln('ans', V.p, H, { pen: 'e', w: 3.4, role: 'mark' }), square('r', at(H, u, -20), H, V.p), area('t', ps, 'a', { fill: 0.1 })], alt: `線分 ${V.n}H が、${side} を底辺とするときの高さ` }), { label: '高さを決める', desc: `${M(V.n)} から底辺${need ? 'をふくむ直線' : ''}までの、いちばん短い線${outside ? '。三角形の外にある' : ''}`, why: Y.reach() });
    return w.done({ answer: `線分 ${M(V.n + 'H')} が、${M(side)} を底辺とするときの **高さ**`, check: `面積は、${M(side)} × ${M(V.n + 'H')} ÷ 2 で求められる。${M(V.n + 'H')} が底辺と垂直になっているか、紙の角（かど）を当ててたしかめよう。`, doneGoal: '高さがかけた！' });
  },
  make: (t, lv) =>
    until(() => {
      const ob = lv >= 3,
        B = t.ri(5, 13) * 5,
        C = ob ? t.ri(20, 25) * 5 : t.ri(7, 14) * 5,
        k = ob ? t.pick(['bc', 'ca'] as const) : t.pick(['bc', 'bc', 'ca', 'ab', 'med', 'med'] as const);
      if (B + C > 155 || B === 90 || C === 90 || B + C === 90 || (!ob && B + C < 95)) return null;
      return vals('tri', [B, C], [ob ? k : k]);
    }),
};

/* ---- 平行線 ---- */

interface Para {
  tilt: number;
  k: 'perp' | 'rhom';
}
function paraPts(p: Para): { P: P2; a: P2; b: P2; u: P2; up: P2; h: number } {
  const h = 226,
    t = p.tilt % 180,
    u: P2 = [Math.cos((t * Math.PI) / 180), Math.sin((t * Math.PI) / 180)];
  let up: P2 = [-u[1], u[0]];
  if (up[1] < -1e-9) up = [-up[0], -up[1]];
  const o = at([171, 113], up, -44),
    [a, b] = full(o, at(o, u, 10), h, 8);
  return { P: at(o, up, 68), a, b, u, up, h };
}
export const para: Sub<Para> = {
  kind: {
    k: 'para',
    name: '平行線',
    group: '角・三角形・図形',
    sub: '点を通って、直線に平行な線',
    form: '点P を通り、直線ℓ に平行な直線\n（ℓ のかたむき {0}°、しかた：{a}）',
    f: [numField('ℓ のかたむき')],
    o: [{ name: 'しかた', items: [{ v: 'perp', t: '垂線を2回' }, { v: 'rhom', t: 'ひし形をつくる' }] }],
    ex: [vals('para', [0], ['perp']), vals('para', [0], ['rhom']), vals('para', [20], ['perp'])],
  },
  read: (v) => ({ tilt: num(v, 0, 'ℓ のかたむき', 0, 180, '°', '180° で、もとの向きにもどるため'), k: rOpt(v, 0, ['perp', 'rhom']) }),
  pad(p) {
    const { P, a, b, h } = paraPts(p);
    return new Pad(h, [ln('l', a, b), nameAt('ℓ', ellAt(a, b)), pt('P', P, { r: 4.4 })], '直線ℓ と、その外の点P');
  },
  text: (p) => `点P を通り、直線ℓ に平行な直線（${p.k === 'perp' ? '垂線を2回' : 'ひし形'}、かたむき ${p.tilt}°）`,
  ask: (p) => ({ text: `点 $P$ を通り、直線 $ℓ$ に **平行な直線** を作図しよう。${p.k === 'rhom' ? '（ひし形をつくるしかた）' : ''}` }),
  start: () => 'P を通って、ℓ に平行な直線をかく',
  solve(p) {
    const w = new Work(this.pad(p)),
      { P, a, b, u, up, h } = paraPts(p),
      goal = this.start(p);
    if (p.k === 'perp') {
      w.start('点 $P$ を通って、$ℓ$ に平行な直線をかく', { label: '問題の図', desc: '目分量では、向きが少しずれてしまう。$90°$ を使って、向きをそろえよう', goal });
      const line = full(P, at(P, up, 10), h, 8);
      const { H } = doOut(w, np('P', P), a, b, {
        id: 'v',
        pen: 'a',
        pen2: 'b',
        k: 46,
        label: '1回めの垂線',
        goal: 'P を通る、ℓ の垂線をかく',
        desc: '$P$ から、$ℓ$ に垂線をひく',
        span: line[0][1] > line[1][1] ? line : [line[1], line[0]],
        quiz: choose('平行線をかくために、はじめに何をかく？', '$P$ を通る、$ℓ$ の垂線', [
          ['$P$ を通る、平行に見える線', '目分量では、ずれてしまう。$90°$ を使って、向きをそろえよう'],
          ['$ℓ$ の垂直二等分線', '$ℓ$ は直線で、はしが無いから、まん中が決まらないよ'],
        ]),
      });
      const side: P2 = room(P, u, h) > room(P, [-u[0], -u[1]], h) ? u : [-u[0], -u[1]];
      const pl = full(P, at(P, u, 10), h, 8);
      doOn(w, np('P', P), up, side, {
        id: 'ans',
        pen: 'd',
        pen2: 'c',
        r: 32,
        far: 54,
        look: 'ans',
        line: 'いまかいた線',
        label: '2回めの垂線',
        goal: 'その垂線に、さらに垂直な線をかく',
        desc: '$P$ を通って、いまかいた線に垂直な線をかく',
        span: pl,
        quiz: choose('$ℓ$ に平行な線は、次の何をかけばできる？', '$P$ を通る、いまかいた線の垂線', [
          ['$P$ を通る、$ℓ$ の垂線をもう1本', '$P$ を通る $ℓ$ の垂線は、1本しか引けないよ'],
          ['いまかいた線の、垂直二等分線', 'こんどは、$P$ を通る線にしたいね'],
        ]),
        add: [square('r1', b, H, P, 'a'), square('r2', at(P, side, 30), P, H, 'e')],
        why: Y.parallel(),
      });
      w.group('平行をたしかめる', '本当に平行か、たしかめる', '2本とも、同じ線に垂直', choose('2本の直線が平行といえるのは、なぜ？', '同じ1本の直線に、どちらも垂直だから', [['長さが同じだから', '直線は、どこまでものびている。長さではくらべられないよ'], ['見た目が平行だから', '見た目ではなく、角で考えよう']]));
      w.note([ctr('ℓ//(P"を通る赤い直線")')], w.show({ add: [eqs('q1', at(P, side, 84), at(H, side, 84), 2, 'c', { dash: true })], alt: '2本の直線の間は、どこも同じ長さ' }), { label: '平行をたしかめる', desc: 'どちらの直線も、同じ線と $90°$ で交わっている。だから平行' });
      return w.done({ answer: '赤い直線が、点 $P$ を通り $ℓ$ に **平行な直線**', check: 'コンパスで、2本の直線の間の長さ（垂線の長さ）を、2か所でくらべてみよう。どこでも同じになる。', doneGoal: '平行線がかけた！' });
    }
    const r = 88,
      H = foot(P, a, b),
      s: 1 | -1 = room(P, u, h) >= 100 && p.tilt <= 90 ? 1 : room(P, [-u[0], -u[1]], h) >= 100 ? -1 : 1;
    const v: P2 = [u[0] * s, u[1] * s];
    const A = at(H, v, -Math.sqrt(r * r - 68 * 68)),
      R = Math.min(r, room(P, v, h, 14));
    const B = at(A, v, R),
      Q = at(P, v, R);
    void B;
    w.start('点 $P$ を通って、$ℓ$ に平行な直線をかく', { label: '問題の図', desc: 'ひし形の **向かい合う辺は平行**。$P$ と $ℓ$ を使って、ひし形をつくる', goal, why: Y.rhomb() });
    w.group('P から弧をかく', 'ひし形の、1つめの辺を決める', '$P$ を中心に、$ℓ$ と交わる弧をかく', choose('ひし形をつくるには、何を同じにする？', '4つの辺の長さ', [['4つの角の大きさ', '4つの角が同じだと長方形。ひし形は、どんな四角形だったかな？'], ['2本の対角線の長さ', 'ひし形の対角線は、長さがちがってもよいよ']]));
    const A1 = at(H, v, -Math.sqrt(Math.max(0, R * R - 68 * 68)));
    const B1 = at(A1, v, R);
    w.hand('$P$ を中心に、$ℓ$ と交わる弧をかく', w.act([cut('a', P, [A1], 'a')], { add: [pt('A', A1)] }), { label: 'P から弧をかく', desc: '交点の1つを $A$ とする。この幅を、さいごまで変えない', why: Y.radius('P') });
    w.group('同じ幅でひし形', '残りの2つの頂点を決める', '同じ幅で、$ℓ$ の上に $B$、つぎに $Q$ をとる', choose('$ℓ$ の上の点 $B$ は、どう決める？', '同じ幅で、$A$ を中心に弧をかく', [['幅を広げて、$A$ を中心に弧をかく', '$AB$ の長さも、$PA$ と同じにしたいね'], ['もう一度、$P$ を中心に弧をかく', '$AB$ の長さを決めるから、針は $A$ だね']]));
    w.hand('同じ幅で、$A$ を中心に弧をかいて、$ℓ$ の上に $B$ をとる', w.act([cut('b', A1, [B1], 'a')], { add: [pt('B', B1)] }), { label: 'B をとる', desc: '$AB=PA$' });
    w.hand('同じ幅で、$P$ と $B$ を中心に弧をかく', w.act([cut('c', P, [Q], 'a'), cut('d', B1, [Q], 'a')], { add: [pt('Q', Q)] }), { label: 'Q をとる', desc: '2つの弧の交点を $Q$ とする。$PQ=BQ=PA$', why: Y.sameWidth('P', 'B') });
    w.group('P と Q を結ぶ', 'P を通る平行線を引く', '直線 $PQ$ を引く', choose('$ℓ$ と平行になるのは、どの直線？', '直線 $PQ$', [['直線 $PA$', '$PA$ は、$ℓ$ と $A$ で交わっているよ'], ['直線 $PB$', '$PB$ は、$ℓ$ と $B$ で交わっているよ']]));
    const pl = full(P, Q, h, 8);
    w.hand('直線 $PQ$ を引く', w.act([rule('ans', pl[0], pl[1], 'e', 'ans')]), { label: 'P と Q を結ぶ', desc: 'ひし形の辺 $PQ$ は、向かい合う辺 $AB$（$ℓ$ の上）と平行' });
    w.note([ctr('PA=AB=BQ=QP'), ctr('PQ//ℓ')], w.show({ add: [eqs('e1', P, A1, 1, 'a'), eqs('e2', A1, B1, 1, 'a'), eqs('e3', B1, Q, 1, 'a'), eqs('e4', Q, P, 1, 'a'), area('t', [P, A1, B1, Q], 'a')], alt: '四角形PABQは、4つの辺が等しいひし形' }), { label: 'ひし形を見る', desc: '4つの辺が等しいから、四角形 $PABQ$ はひし形' });
    return w.done({ answer: '直線 $PQ$ が、点 $P$ を通り $ℓ$ に **平行な直線**（$PQ//ℓ$）', check: '垂線を2回かくしかたでも、同じ直線になる。$P$ を通って $ℓ$ に平行な直線は、1本しかないからだよ。', doneGoal: '平行線がかけた！' });
  },
  make: (t) => vals('para', [t.pick([0, 0, 0, 5, 10, 15, 20, 165, 170, 175])], [t.pick(['perp', 'perp', 'rhom'])]),
};

/* ---- 交わる2つの円 ---- */

interface Two {
  a: number;
  b: number;
  pq: number;
  k: 'per' | 'pm' | 'qb';
}
function twoPts(p: Two): { A: P2; B: P2; P: P2; Q: P2; M: P2; ra: number; rb: number; h: number } {
  const am = Math.sqrt(p.a * p.a - (p.pq * p.pq) / 4),
    bm = Math.sqrt(p.b * p.b - (p.pq * p.pq) / 4);
  const h = 212,
    s = Math.min(318 / (am + bm + p.a + p.b), 192 / (2 * Math.max(p.a, p.b)));
  const wide = (am + bm + p.a + p.b) * s,
    x = 171 - wide / 2 + p.a * s,
    y = h / 2;
  const m: P2 = [x + am * s, y];
  return { A: [x, y], B: [m[0] + bm * s, y], P: [m[0], y + (p.pq * s) / 2], Q: [m[0], y - (p.pq * s) / 2], M: m, ra: p.a * s, rb: p.b * s, h };
}
export const two: Sub<Two> = {
  kind: {
    k: 'two',
    name: '交わる2つの円',
    group: '角・三角形・図形',
    sub: 'たこ形・ひし形と、対称の軸',
    form: '半径 {0} cm の円A と、半径 {1} cm の円B が、\n2点P、Q で交わる。PQ＝{2} cm のとき、\n{a}',
    f: [numField('円A の半径'), numField('円B の半径'), numField('PQ の長さ')],
    o: [{ name: '求めるもの', items: [{ v: 'per', t: '四角形APBQ のまわりの長さ' }, { v: 'pm', t: 'AB と PQ の交点M までの PM' }, { v: 'qb', t: 'QB の長さ' }] }],
    ex: [vals('two', [5, 8, 6], ['per']), vals('two', [5, 5, 6], ['per']), vals('two', [4, 7, 6], ['pm'])],
  },
  read(v) {
    const a = num(v, 0, '円A の半径', 1, 50, 'cm', '紙に図をかける長さにするため'),
      b = num(v, 1, '円B の半径', 1, 50, 'cm', '紙に図をかける長さにするため'),
      pq = num(v, 2, 'PQ の長さ', 0.1, 100, 'cm', '紙に図をかける長さにするため');
    if (pq >= 2 * Math.min(a, b)) throw new UserError(`PQ は、小さいほうの円の直径（${String(2 * Math.min(a, b))} cm）より短くしてください（円の中の線分は、直径より長くならないため）`);
    if (Math.max(a, b) > 3 * Math.min(a, b)) throw new UserError('2つの円の大きさが、ちがいすぎます。大きいほうの半径を、小さいほうの3倍までにしてください');
    if (pq < 0.4 * Math.min(a, b)) throw new UserError('PQ が短すぎて、2つの交点が見分けにくくなります。もう少し長くしてください');
    return { a, b, pq, k: rOpt(v, 0, ['per', 'pm', 'qb']) };
  },
  pad(p) {
    const q = twoPts(p);
    return new Pad(q.h, [cir('ca', q.A, q.ra), cir('cb', q.B, q.rb), pt('A', q.A, { dir: 180 }), pt('B', q.B, { dir: 0 }), pt('P', q.P, { dir: 90 }), pt('Q', q.Q, { dir: 270 })], `2点P、Qで交わる2つの円。中心A の円の半径は ${p.a} cm、中心B の円の半径は ${p.b} cm`);
  },
  text: (p) => `半径 ${p.a}cm と ${p.b}cm の、交わる2つの円`,
  ask: (p) => ({ text: `半径 ${M(cm(p.a))} の円 $A$ と、半径 ${M(cm(p.b))} の円 $B$ が、2点 $P$、$Q$ で交わっている。${M(`PQ=${cm(p.pq)}`)} のとき、${p.k === 'per' ? '**四角形 $APBQ$ のまわりの長さ** を求めよう。' : p.k === 'qb' ? '線分 **$QB$** の長さを求めよう。' : '$AB$ と $PQ$ の交点を $M$ として、線分 **$PM$** の長さを求めよう。'}` }),
  start: (p) => (p.k === 'per' ? '四角形APBQ のまわりの長さを求める' : p.k === 'qb' ? 'QB の長さを求める' : 'PM の長さを求める'),
  solve(p) {
    const w = new Work(this.pad(p)),
      q = twoPts(p),
      same = p.a === p.b,
      x = (n: number): string => nMx(Math.round(n * 100) / 100, true);
    const pb = same ? 'a' : 'b';
    w.start(`作図でよく出てくる図。2つの円の **交点** に目をつける`, { label: '問題の図', desc: '垂直二等分線や垂線の作図では、いつも、このように2つの円を交わらせている', goal: this.start(p) });
    w.group('半径をかく', '同じ長さの線分を見つける', '中心と交点を結ぶと、どれも円の半径になる', choose('$AP$ と、いつも等しい長さなのは？', '$AQ$', [
      !same && ['$BP$', '$BP$ は、円 $B$ の半径。円 $A$ の半径は、どれとどれかな？'],
      ['$AB$', '$AB$ は、中心と中心を結ぶ線。円の半径とはかぎらないよ'],
      ['$PQ$', '$PQ$ は、交点どうしを結ぶ線。半径ではないよ'],
    ]));
    w.note([eq('AP', `AQ=${cm(p.a)}`)], w.show({ add: [eqs('e1', q.A, q.P, 1, 'a'), eqs('e2', q.A, q.Q, 1, 'a')], alt: 'AP と AQ は、円A の半径' }), { label: '円A の半径', desc: '$P$ も $Q$ も、円 $A$ の上の点。だから、$A$ からのきょりは同じ', why: Y.radius('A', 'なぜ、AP と AQ は同じ長さなの？', '$P$ と $Q$ は、同じ円の上の点。') });
    w.note([eq('BP', `BQ=${cm(p.b)}`)], w.show({ add: [eqs('e3', q.B, q.P, same ? 1 : 2, pb), eqs('e4', q.B, q.Q, same ? 1 : 2, pb)], alt: 'BP と BQ は、円B の半径' }), { label: '円B の半径', desc: '$P$ も $Q$ も、円 $B$ の上の点' });
    if (p.k !== 'qb') {
      w.group('対称の軸を見つける', '四角形APBQ が、どの線で折ると重なるか調べる', `直線 $AB$ が **対称の軸**`, choose('四角形 $APBQ$ は、どんな図形？', same ? '線対称で、点対称でもある図形（ひし形）' : '直線 $AB$ を対称の軸とする、線対称な図形', [
        same ? ['線対称でも、点対称でもない図形', '4つの辺が等しい四角形だよ。折ったり、半回転させたりしてみよう'] : ['点対称な図形', '半回転させると、短い辺と長い辺が重なってしまうよ'],
        same ? ['いつも正方形になる図形', '4つの辺は等しいけれど、角は $90°$ とはかぎらないよ'] : ['直線 $PQ$ を対称の軸とする、線対称な図形', '左の辺と右の辺では、長さがちがうね。同じ長さなのは、上と下だよ'],
      ]));
      w.note([ctr(same ? 'AP=AQ=BP=BQ' : 'AP=AQ, BP=BQ')], w.show({ add: [area('f', [q.A, q.P, q.B, q.Q], 'c', { fill: 0.16 }), ln('ax', q.A, q.B, { pen: 'e', w: 2.6, role: 'mark' })], alt: '四角形APBQは、直線ABで折ると重なる' }), { label: '対称の軸', desc: `直線 $AB$ で折ると、$P$ と $Q$ が重なる${same ? '。4つの辺が等しい **ひし形**' : '。となり合う2組の辺が等しい、たこの形'}`, why: Y.twoCirc('A', 'B', same) });
    }
    if (p.k === 'per') {
      const v = 2 * p.a + 2 * p.b;
      w.group('まわりの長さ', '4つの辺の長さをたす', '等しい辺が2つずつある', chooseVal('まわりの長さを求める式は？', M(`${x(p.a)}×2+${x(p.b)}×2`), [
        [M(`${x(p.a)}+${x(p.b)}`), '四角形の辺は、4つあるよ。同じ長さの辺は、いくつずつかな？'],
        [M(`${x(p.a)}×2+${x(p.b)}×2+${x(p.pq)}`), '$PQ$ は、四角形の中を通る対角線。まわりの辺ではないよ'],
        [M(`${x(p.a)}×${x(p.b)}`), 'それは面積を求めるときのような式。まわりの長さは、たし算だね'],
      ]));
      w.note([eq('"まわりの長さ"', `${x(p.a)}×2+${x(p.b)}×2`)], w.show({ hide: ['ax'], alt: '四角形の4つの辺' }), { label: '式をつくる', desc: '$AP$ と $AQ$、$BP$ と $BQ$ が、それぞれ同じ長さ' });
      w.note([eq('"まわりの長さ"', cm(Math.round(v * 100) / 100))], w.show({ add: [area('f', [q.A, q.P, q.B, q.Q], 'e', { fill: 0.1, line: true })], hide: ['e1', 'e2', 'e3', 'e4'], alt: '四角形APBQのまわり' }), { label: '計算する', desc: `${M(`${x(2 * p.a)}+${x(2 * p.b)}=${x(v)}`)}` });
      return w.done({ answer: `まわりの長さは ${M(cm(Math.round(v * 100) / 100))}`, check: `上の2辺 $AP+PB$ は ${M(`${x(p.a)}+${x(p.b)}=${x(p.a + p.b)}`)}。下の2辺も同じだから、${M(`${x(p.a + p.b)}×2=${x(v)}`)}。`, doneGoal: 'まわりの長さが求められた！' });
    }
    if (p.k === 'pm') {
      w.group('PM を求める', '対称の軸と、点P、Q の関係を使う', '$M$ は、線分 $PQ$ のまん中', chooseVal('$PM$ を求める式は？', M(`${x(p.pq)}÷2`), [
        [M(`${x(p.a)}÷2`), `${M(x(p.a))} は円 $A$ の半径。$PM$ は、$PQ$ の一部だよ`],
        [M(`${x(p.b)}-${x(p.a)}`), '半径のちがいは、$PM$ とは関係がないよ。折ると重なる長さを見よう'],
        [M(`${x(p.pq)}×2`), '$PM$ は、$PQ$ より短いはずだね'],
      ]));
      w.note([eq('PM', `QM=${x(p.pq)}÷2`)], w.show({ hide: ['f', 'e1', 'e2', 'e3', 'e4'], add: [ln('pq', q.P, q.Q, { pen: 'c', role: 'mark' }), pt('M', q.M, { pen: 'e', dir: 230 }), eqs('m1', q.P, q.M, 3, 'c'), eqs('m2', q.M, q.Q, 3, 'c'), square('r', q.B, q.M, q.P)], alt: '直線AB は、線分PQ の垂直二等分線' }), { label: 'まん中の点', desc: '$P$ と $Q$ が折って重なるから、直線 $AB$ は、$PQ$ の **垂直二等分線**' });
      w.note([eq('PM', cm(Math.round((p.pq / 2) * 100) / 100))], w.show({ add: [ln('m1', q.P, q.M, { pen: 'e', w: 3.4, role: 'mark' }), by('pm', q.P, q.M, `PM=${cm(Math.round((p.pq / 2) * 100) / 100)}`, { pen: 'e', dir: 0 })], hide: ['gr', 'm1'], alt: 'PM の長さ' }), { label: '計算する', desc: `${M(cm(p.pq))} の半分` });
      return w.done({ answer: M(`PM=${cm(Math.round((p.pq / 2) * 100) / 100)}`), check: `$PM$ と $QM$ をたすと、${M(`${x(p.pq / 2)}+${x(p.pq / 2)}=${x(p.pq)}`)}。$PQ$ の長さにもどる。`, doneGoal: 'PM の長さが求められた！' });
    }
    w.group('QB を決める', 'QB が、どの円の半径かを見る', '$QB$ は、円 $B$ の半径', chooseVal('$QB$ の長さは？', M(cm(p.b)), [
      [M(cm(p.a)), 'それは円 $A$ の半径。$B$ は、どちらの円の中心かな？'],
      [M(cm(p.pq)), 'それは $PQ$ の長さ。$QB$ は、中心と円の上の点を結んでいるよ'],
      [M(cm(Math.round((p.b / 2) * 100) / 100)), '半径を、半分にしなくてよいよ'],
    ]));
    w.note([eq('QB', cm(p.b))], w.show({ hide: ['e1', 'e2', 'e3'], add: [ln('e4', q.B, q.Q, { pen: 'e', w: 3.4, role: 'mark' }), by('qb', q.B, q.Q, cm(p.b), { pen: 'e', dir: 300 })], alt: 'QB は円B の半径' }), { label: 'QB を決める', desc: '中心 $B$ と、円の上の点 $Q$ を結ぶ線分だから、半径と同じ', why: Y.twoCirc('A', 'B', same) });
    return w.done({ answer: M(`QB=${cm(p.b)}`), check: `直線 $AB$ で折ると、$QB$ は $PB$ に重なる。$PB$ も円 $B$ の半径だから、${M(cm(p.b))}。`, doneGoal: 'QB の長さが求められた！' });
  },
  make: (t) =>
    until(() => {
      const a = t.ri(3, 9),
        b = t.chance(0.25) ? a : t.ri(3, 10),
        pq = t.ri(3, 14),
        k = t.pick(['per', 'per', 'pm'] as const);
      return pq > 1.75 * Math.min(a, b) || pq < Math.min(a, b) || Math.max(a, b) > 2 * Math.min(a, b) ? null : vals('two', [a, b, pq], [k]);
    }),
};
void lerpP;
