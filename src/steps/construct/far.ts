/* 円周の上の点で、直線からいちばん遠い点・近い点。「点と直線のきょりは垂線の長さ」を、円に使う（公立高校の入試でよく出る作図）。 */
import { UserError } from '../../core/step.ts';
import { foot, polar, type P2 } from '../../figure/geom.ts';
import { ctr, eq } from '../../kit/line.ts';
import { why } from '../../kit/build.ts';
import type { Why } from '../../kit/theme.ts';
import { rOpt, vals } from '../../kit/vals.ts';
import { ellAt } from './basic.ts';
import { choose, cm, doOut, ln, M, np, num, numField, pt, square, Work, type Sub } from './hands.ts';
import { cir, nameAt, Pad, reel, type It } from './pad.ts';

interface Far {
  r: number;
  d: number;
  far: boolean;
}
/** 図は、半径ときょりの割合のとおりにかく。直線の下に、作図の弧をかく場所をのこす */
const spot = (p: Far): { O: P2; H: P2; a: P2; b: P2; r: number; h: number } => {
  const s = Math.min(166 / (p.r + p.d), 66 / p.r),
    y = 52,
    H: P2 = [171, y];
  return { O: [171, y + p.d * s], H, a: [9, y], b: [334, y], r: p.r * s, h: Math.round(y + (p.r + p.d) * s + 24) };
};

/** 円周の上の点を動かして、直線までのきょりをくらべる */
function whyFar(p: Far): Why {
  const O: P2 = [171, 112],
    r = 48,
    y = 30;
  const f = (d: number, ok = false): { add: It[][]; alt: string } => {
    const R = polar(O, r, d),
      F = foot(R, [0, y], [343, y]);
    return { add: [ln('d', R, F, { pen: ok ? 'e' : 'g', w: 2.8, role: 'mark' }), pt('', R, { id: 'q', pen: ok ? 'e' : 'g', r: 4.6 }), ln('or', O, R, { pen: 'b', w: 2.4, role: 'mark' })], alt: ok ? '点と O と垂線が一直線にならんだとき' : 'ななめの所の点と、直線までの垂線' };
  };
  const dirs = p.far ? [20, 55, 125, 90] : [-15, -50, -130, -90];
  return why(
    p.far ? 'なぜ、O を通る垂線の上が、いちばん遠いの？' : 'なぜ、O を通る垂線の上が、いちばん近いの？',
    p.far ? '円周の上の点は、$O$ から半径の分しかはなれられない。その長さを **ぜんぶ、$ℓ$ とまっすぐ反対の向き** に使った点が、いちばん遠い。' : '円周の上の点は、$O$ から半径の分しか $ℓ$ に近づけない。その長さを **ぜんぶ、$ℓ$ にまっすぐ向かう向き** に使った点が、いちばん近い。',
    [{ play: reel(178, [ln('l', [14, y], [329, y]), nameAt('ℓ', ellAt([14, y], [329, y])), cir('c', O, r, { pen: 'a' }), pt('O', O, { dir: p.far ? 250 : 110 }), ...f(dirs[0]).add], dirs.slice(1).map((d, i) => f(d, i === 2)), '円と、円周の上の点から直線までの垂線'), note: `#b{だいだいの半径} が $ℓ$ に垂直になったとき、$ℓ$ までの長さが、いちばん${p.far ? '長い' : '短い'}`, ms: 1000 }],
    '「見た目でいちばん上」の点をとるのではなく、垂線を作図して決めよう。',
  );
}

export const far: Sub<Far> = {
  kind: {
    k: 'far',
    name: '円周の上の点',
    group: '接線と円',
    sub: '直線からいちばん遠い点・近い点',
    form: '半径 {0} cm の円O と、中心から {1} cm はなれた直線ℓ。\n円周の上で、ℓ から {a} 点',
    f: [numField('円の半径'), numField('O と ℓ のきょり')],
    o: [{ name: 'さがす点', items: [{ v: 'far', t: 'いちばん遠い' }, { v: 'near', t: 'いちばん近い' }] }],
    ex: [vals('far', [3, 5], ['far']), vals('far', [2, 5], ['near'])],
  },
  read(v) {
    const r = num(v, 0, '円の半径', 0.5, 50, 'cm', '紙に図をかける長さにするため'),
      d = num(v, 1, 'O と ℓ のきょり', 0.5, 200, 'cm', '紙に図をかける長さにするため');
    if (d <= r) throw new UserError('O と ℓ のきょりが半径より長くないと、円と直線がくっついてしまいます。O と ℓ のきょりを、半径より長くしてください');
    if (d > r * 5) throw new UserError('円が小さすぎて、図が見えなくなります。O と ℓ のきょりを、半径の5倍までにしてください');
    if (d < r * 1.15) throw new UserError('円と直線が近すぎて、図で見分けられません。O と ℓ のきょりを、もう少し長くしてください');
    return { r, d, far: rOpt(v, 0, ['far', 'near']) === 'far' };
  },
  pad(p) {
    const { O, a, b, r, h } = spot(p);
    return new Pad(h, [ln('l', a, b), nameAt('ℓ', ellAt(a, b)), cir('c', O, r), pt('O', O, { r: 4 })], '円O と、円の外にある直線ℓ');
  },
  text: (p) => `円周の上で、直線ℓ から${p.far ? 'いちばん遠い' : 'いちばん近い'}点の作図（半径${p.r}cm、きょり${p.d}cm）`,
  ask: (p) => ({ text: `円 $O$ と、円の外に直線 $ℓ$ がある。円周の上の点のうち、$ℓ$ とのきょりが **いちばん${p.far ? '長い' : '短い'}** 点 $P$ を作図しよう。` }),
  start: (p) => `ℓ からいちばん${p.far ? '遠い' : '近い'}、円周の上の点を見つける`,
  solve(p) {
    const w = new Work(this.pad(p)),
      { O, a, b, r, H } = spot(p),
      top: P2 = [O[0], O[1] + r],
      low: P2 = [O[0], O[1] - r],
      P = p.far ? top : low,
      N = p.far ? low : top,
      ans = p.far ? p.d + p.r : p.d - p.r;
    w.start(`円周の上で、$ℓ$ までの長さが **いちばん${p.far ? '長く' : '短く'}** なる所をさがす`, { label: '問題の図', desc: '$ℓ$ までの長さは、円周のどこに点をとるかで変わる。見た目ではなく、作図で決めよう', goal: this.start(p) });
    doOut(w, np('O', O), a, b, {
      id: 'v',
      pen: 'a',
      pen2: 'b',
      full: false,
      goal: '円の中心を通る、ℓ の垂線をかく',
      desc: '中心 $O$ を通る $ℓ$ の垂線が、円と交わる所に目をつける',
      quiz: choose(`いちばん${p.far ? '遠い' : '近い'}点を見つけるには、どの線をかく？`, '$O$ を通る、$ℓ$ の垂線', [
        ['$O$ を通る、$ℓ$ に平行な線', 'その線と円の交点は、$ℓ$ から、$O$ と同じだけはなれた点だよ'],
        ['円の外の、すきな点を通る垂線', '円の中心を通らないと、まん中からずれてしまうよ'],
      ]),
      span: [[O[0], O[1] + r + 14], [O[0], 8]],
      add: [pt('H', H, { r: 3.6 }), square('s', b, H, O, 'a')],
      tail: '。$ℓ$ との交点を $H$ とする',
      why: whyFar(p),
    });
    w.group('P を決める', '2つの交点のうち、どちらかをえらぶ', '垂線と円の交点は2つある', choose('垂線と円の交点は2つ。$P$ は、どちら？', p.far ? '$O$ をはさんで、$ℓ$ と反対がわの交点' : '$O$ と $ℓ$ の間にある交点', [
      [p.far ? '$O$ と $ℓ$ の間にある交点' : '$O$ をはさんで、$ℓ$ と反対がわの交点', `$ℓ$ までの長さを、2つの点でくらべてみよう。${p.far ? '長い' : '短い'}のは、どちらかな`],
      ['$H$', '$H$ は $ℓ$ の上の点。円周の上の点をえらぼう'],
    ]));
    w.hand(`垂線と円の交点のうち、$ℓ$ から${p.far ? '遠い' : '近い'}ほうを $P$ とする`, w.show({ add: [pt('P', P, { r: 5, pen: 'e' }), pt('', N, { id: 'n', r: 3, pen: 'g' })], alt: '垂線と円の交点 P' }), { label: 'P を決める', desc: `もう1つの交点（灰色の点）は、$ℓ$ からいちばん${p.far ? '近い' : '遠い'}点` });
    w.note(
      [eq('PH', p.far ? 'OH+OP' : 'OH-OP'), eq('', `${cm(p.d)}${p.far ? '+' : '-'}${cm(p.r)}`), eq('', cm(ans)), ctr('PH⊥ℓ')],
      w.show({ add: [ln('ph', P, H, { pen: 'e', w: 3, role: 'mark' })], alt: '点 P から直線ℓ までの長さ' }),
      { label: 'きょりをたしかめる', desc: `$PH$ は、$O$ から $ℓ$ までの長さ${p.far ? 'に、半径をたした長さ' : 'から、半径をひいた長さ'}` },
    );
    return w.done({ answer: `$O$ を通る $ℓ$ の垂線と、円 $O$ の交点のうち、$ℓ$ から${p.far ? '遠い' : '近い'}ほうの点 $P$`, check: `円周の上に、ほかの点をとって、$ℓ$ までの垂線の長さをはかってみよう。どれも ${M(cm(ans))} より${p.far ? '短い' : '長い'}。`, doneGoal: '点P が見つかった！' });
  },
  make: (t) => {
    const r = t.ri(2, 4);
    return vals('far', [r, r + t.ri(1, 4)], [t.pick(['far', 'far', 'near'])]);
  },
};
