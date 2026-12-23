/* 平行四辺形の作図：3点 A、B、C から、条件を1つ使って点 D を決める（draw）。
 * コンパスの弧がのび、直線がひかれて、点 D が決まるようすを、1手ずつ見せる。 */
import { angleScene, type LineSpec } from '../../figure/anglefig.ts';
import { arc, dotp, type El, type Pen, type Scene } from '../../figure/scene.ts';
import { eq, say } from '../../kit/line.ts';
import type { Why } from '../../kit/theme.ts';
import { rOpt, vals } from '../../kit/vals.ts';
import { G_COND, lerpP, nameAll, pgAt, type P2, type Pg, type Sub } from './base.ts';
import { FIVE, whyFive } from './cond.ts';
import { choose, steps, why } from './kitx.ts';

const HOW = ['side', 'par', 'one', 'dia'] as const;
type How = (typeof HOW)[number];
interface DrawP {
  k: How;
  z: number;
}
const USE: Record<How, { cond: string; t: string }> = {
  side: { cond: 'tops', t: '2組の辺がそれぞれ等しい' },
  par: { cond: 'topp', t: '2組の辺がそれぞれ平行' },
  one: { cond: 'top1', t: '1組の辺が平行で等しい' },
  dia: { cond: 'topm', t: '対角線がまん中で交わる' },
};
const five = (k: How): string => FIVE.find((x) => x.k === USE[k].cond)!.t;
const geo = (z: number): Pg => pgAt([64, 78, 112][z], [128, 122, 126][z], [150, 176, 156][z], 48, [160, 164, 176][z]);
const deg = (c: P2, p: P2): number => (Math.atan2(p[1] - c[1], p[0] - c[0]) * 180) / Math.PI;
const far = (a: P2, b: P2): number => Math.hypot(a[0] - b[0], a[1] - b[1]);
/** a と b を通る直線を、両がわに少しのばす */
const long = (id: string, a: P2, b: P2, k: number, o: Partial<LineSpec>): LineSpec => ({ id, a: lerpP(a, b, -0.12), b: lerpP(a, b, -0.12 + (1.26 + 0.12) * k), ...o });

interface Opt {
  /** AB、BC の見せ方 */
  ab?: Partial<LineSpec>;
  bc?: Partial<LineSpec>;
  add?: LineSpec[];
  els?: El[];
  d?: boolean;
  o?: boolean;
  alt: string;
}
function fig(g: Pg, o: Opt, prev?: Scene | null): Scene {
  return angleScene(
    {
      h: 216,
      lines: [{ id: 'AB', a: g.B, b: g.A, ...o.ab }, { id: 'BC', a: g.B, b: g.C, ...o.bc }, ...(o.add ?? [])],
      els: [...(o.els ?? []), dotp('pA', g.A, { r: 3.4 }), dotp('pB', g.B, { r: 3.4 }), dotp('pC', g.C, { r: 3.4 }), ...(o.d ? [dotp('pD', g.D, { r: 5, pen: 'e' })] : [])],
      names: [...nameAll({ A: g.A, B: g.B, C: g.C }, g.O), ...(o.d ? [{ p: g.D, v: 'D', from: g.O }] : []), ...(o.o ? [{ p: g.O, v: 'O' }] : [])],
      alt: o.alt,
    },
    prev,
  );
}
/** 中心 c から、D の前後にかく弧。k は、かけた割合 */
const bow = (id: string, c: P2, d: P2, k: number, pen: Pen): El => arc(id, c, far(c, d), deg(c, d) - 16, deg(c, d) - 16 + 32 * k, { pen, w: 2.6 });
const CIRCLE: Why = why('なぜ、コンパスで弧をかくの？', '弧の上の点は、**中心からのきょりが、どれも同じ**。だから、同じ長さの点を、ぜんぶさがせる。', [{ text: 'もとの辺にコンパスを合わせて、**開きを変えずに** 動かす。ものさしの目もりは、使わなくてよい。' }], '弧の1つの点だけを見て、「ここが $D$」と決めない。もう1つの手がかりがいる。');
const RULER = (line: string): Why => why('なぜ、ずらすと平行になるの？', '三角定規をずらすと、**同位角がいつも同じ** 大きさになるから。', [{ text: `1まいの三角定規を $${line}$ に合わせ、もう1まいを固定して、それにそって **すべらせる**。` }, { lines: [say('同位角が等しい → 2直線は **平行**')] }], '目で見て「平行そう」にひくのではなく、定規をずらしてひく。');

export const draw: Sub<DrawP> = {
  kind: {
    k: 'draw',
    name: '平行四辺形の作図',
    group: G_COND,
    sub: '条件を使って点 D を決める',
    form: '3点 A、B、C から、▱ABCD をかく。\n使う条件：{a}\n（図は {b}）',
    f: [],
    o: [
      { name: '使う条件', items: HOW.map((k) => ({ v: k, t: USE[k].t })) },
      { name: '図の形', items: [0, 1, 2].map((i) => ({ v: `s${i}`, t: `形${i + 1}` })) },
    ],
    ex: [vals('draw', [], ['side', 's0']), vals('draw', [], ['par', 's0']), vals('draw', [], ['one', 's0']), vals('draw', [], ['dia', 's0'])],
    note: '条件がかわると、かき方もかわる。できる図は同じ',
  },
  read: (v) => ({ k: rOpt(v, 0, HOW), z: Number(rOpt(v, 1, ['s0', 's1', 's2'] as const)[1]) }),
  fig: (p) => fig(geo(p.z), { alt: '3点 A、B、C と、辺 AB、辺 BC。点 D は、まだ決まっていない' }),
  text: (p) => `平行四辺形の作図：${USE[p.k].t}（形${p.z + 1}）`,
  ask: (p) => ({ text: `3点 $A$、$B$、$C$ がある。\n条件「${five(p.k)}」を使って、$▱ABCD$ をかこう。` }),
  start: () => '残りの頂点 D の場所を決める',
  solve(p) {
    const b = steps(),
      g = geo(p.z),
      { A, B, C, D, O } = g;
    const base = '3点 A、B、C と、辺 AB、辺 BC';
    b.start(say('残りの頂点 $#e{D}$ は、どこ？'), { label: '問題の図', goal: '残りの頂点 D の場所を決める', desc: '頂点は、まわる順に $A$、$B$、$C$、$D$。$D$ は、$A$ とも $C$ とも結ばれる', fig: draw.fig(p) });
    const AD: LineSpec = { id: 'AD', a: A, b: D, pen: 'e', w: 3 },
      CD: LineSpec = { id: 'CD', a: C, b: D, pen: 'e', w: 3 };
    const last = (add: LineSpec[], els: El[], ab: Partial<LineSpec>, bc: Partial<LineSpec>, prev: Scene, label: string, line: string, o: boolean = false): void => {
      b.add([say(line), say(`→ 四角形 $ABCD$ は **平行四辺形**`)], {
        label,
        goal: '条件に当てはまることを、たしかめる',
        desc: `条件「${five(p.k)}」に当てはまる`,
        fig: fig(g, { ab, bc, add, els, d: true, o, alt: '平行四辺形 ABCD がかけた図' }, prev),
        quiz: choose(
          'どの条件に当てはまるから、平行四辺形と言える？',
          five(p.k),
          FIVE.filter((x) => x.k !== USE[p.k].cond && x.k !== 'topa')
            .slice(0, 3)
            .map((x): [string, string] => [x.t, 'かいた順を思い出そう。同じにしたのは、どこだったかな？']),
        ),
        why: whyFive(USE[p.k].cond),
      });
    };
    if (p.k === 'side') {
      const f1 = (k: number): Scene => fig(g, { bc: { pen: 'c', w: 4 }, els: [bow('ba', A, D, k, 'c')], alt: `${base}。A を中心に、半径が BC と同じ弧をかいた図` });
      b.add(say('$A$ を中心に、半径 $#c{BC}$ の弧をかく'), {
        label: '1つめの弧',
        goal: 'AD＝BC となる点を、ぜんぶさがす',
        desc: '$AD$ と向かい合う辺は $BC$。コンパスを $BC$ の長さに開いて、$A$ に針をさす',
        fig: f1(1),
        tween: f1,
        ms: 1400,
        quiz: choose('$A$ から $D$ までの長さは、どの辺と同じにする？', '$BC$', [['$AB$', '$AB$ と $AD$ は、となり合う辺だよ。向かい合う辺は、どれ？'], ['$AC$', '$AC$ は、対角線だよ']]),
        why: CIRCLE,
      });
      const f2 = (k: number): Scene => fig(g, { ab: { pen: 'a', w: 4 }, bc: { pen: 'c' }, els: [bow('ba', A, D, 1, 'c'), bow('bc', C, D, k, 'a')], alt: `${base}。A と C を中心にした2つの弧が交わった図` });
      b.add(say('$C$ を中心に、半径 $#a{AB}$ の弧をかく'), {
        label: '2つめの弧',
        goal: 'CD＝AB となる点を、ぜんぶさがす',
        desc: '$CD$ と向かい合う辺は $AB$。コンパスを $AB$ の長さに開きなおして、$C$ に針をさす',
        fig: f2(1),
        tween: f2,
        ms: 1400,
        quiz: choose('次は、どこを中心に、どの長さで弧をかく？', '$C$ を中心に、$AB$ の長さ', [['$C$ を中心に、$BC$ の長さ', '$CD$ と向かい合う辺は、どれかな？'], ['$B$ を中心に、$AB$ の長さ', '$D$ は $B$ とは結ばないよ。$BD$ は対角線になるね']]),
      });
      const els = [bow('ba', A, D, 1, 'g'), bow('bc', C, D, 1, 'g')];
      const f3 = fig(g, { ab: { pen: 'a' }, bc: { pen: 'c' }, els, d: true, alt: '2つの弧の交点を D とした図' }, f2(1));
      b.add(say('2つの弧の **交点** を $#e{D}$ とする'), { label: '交点をとる', goal: '両方に当てはまる点を決める', desc: '交点は、$AD=BC$ と $CD=AB$ の **両方** に合う', fig: f3 });
      last([{ ...AD, pen: 'c', tick: 2 }, { ...CD, pen: 'a', tick: 1 }], els, { pen: 'a', w: 3, tick: 1 }, { pen: 'c', w: 3, tick: 2 }, f3, '結ぶ', '$A$ と $D$、$C$ と $D$ を結ぶ');
    } else if (p.k === 'par') {
      const f1 = (k: number): Scene => fig(g, { bc: { pen: 'c', w: 4, par: 1 }, add: [long('la', A, D, k, { pen: 'c', w: 2.4, ...(k === 1 ? { par: 1, parAt: 0.3 } : {}) })], alt: `${base}。A を通り、BC に平行な直線をひいた図` });
      b.add(say('$A$ を通り、$#c{BC}$ に **平行な直線** をひく'), {
        label: '1本めの平行線',
        goal: 'AD // BC となる線をひく',
        desc: '三角定規を $BC$ に合わせて、$A$ の所まで **すべらせる**。$D$ は、この直線の上のどこか',
        fig: f1(1),
        tween: f1,
        ms: 1500,
        quiz: choose('$A$ を通る直線は、どの辺に平行にひく？', '$BC$', [['$AB$', '$A$ は、$AB$ の上の点だよ。平行な線はひけないね'], ['$AC$', '$AC$ は、対角線だよ。向かい合う辺をさがそう']]),
        why: RULER('BC'),
      });
      const l1 = long('la', A, D, 1, { pen: 'c', w: 2.4, par: 1, parAt: 0.3 });
      const f2 = (k: number): Scene => fig(g, { ab: { pen: 'a', w: 4, par: 2 }, bc: { pen: 'c', par: 1 }, add: [l1, long('lc', C, D, k, { pen: 'a', w: 2.4, ...(k === 1 ? { par: 2, parAt: 0.4 } : {}) })], alt: `${base}。A と C を通る、2本の平行線が交わった図` });
      b.add(say('$C$ を通り、$#a{AB}$ に **平行な直線** をひく'), {
        label: '2本めの平行線',
        goal: 'CD // AB となる線をひく',
        desc: 'こんどは、三角定規を $AB$ に合わせて、$C$ の所まですべらせる',
        fig: f2(1),
        tween: f2,
        ms: 1500,
        quiz: choose('次は、どんな直線をひく？', '$C$ を通り、$AB$ に平行', [['$C$ を通り、$AC$ に平行', '$C$ は $AC$ の上の点だよ。平行な線はひけないね'], ['$B$ を通り、$AC$ に平行', '$D$ と結ばれる点は、$A$ と $C$ だよ']]),
      });
      const l2 = long('lc', C, D, 1, { pen: 'g', w: 1.4 });
      const f3 = fig(g, { ab: { pen: 'a', par: 2 }, bc: { pen: 'c', par: 1 }, add: [{ ...l1, pen: 'g', w: 1.4 }, l2], d: true, alt: '2本の平行線の交点を D とした図' }, f2(1));
      b.add(say('2本の直線の **交点** を $#e{D}$ とする'), { label: '交点をとる', goal: '両方に当てはまる点を決める', desc: '交点は、$AD//BC$ と $CD//AB$ の **両方** に合う', fig: f3 });
      last([{ ...AD, pen: 'c', par: 1 }, { ...CD, pen: 'a', par: 2 }], [], { pen: 'a', w: 3, par: 2 }, { pen: 'c', w: 3, par: 1 }, f3, '四角形にする', '$AD//BC$、$AB//DC$');
    } else if (p.k === 'one') {
      const f1 = (k: number): Scene => fig(g, { bc: { pen: 'c', w: 4, par: 1 }, add: [long('la', A, D, k, { pen: 'c', w: 2.4, ...(k === 1 ? { par: 1, parAt: 0.3 } : {}) })], alt: `${base}。A を通り、BC に平行な直線をひいた図` });
      b.add(say('$A$ を通り、$#c{BC}$ に **平行な直線** をひく'), {
        label: '平行線をひく',
        goal: 'AD // BC となる線をひく',
        desc: '三角定規を $BC$ に合わせて、$A$ の所まで **すべらせる**。$D$ は、この直線の上のどこか',
        fig: f1(1),
        tween: f1,
        ms: 1500,
        quiz: choose('$A$ を通る直線は、どの辺に平行にひく？', '$BC$', [['$AB$', '$A$ は、$AB$ の上の点だよ。平行な線はひけないね'], ['$AC$', '$AC$ は、対角線だよ。向かい合う辺をさがそう']]),
        why: RULER('BC'),
      });
      const l1 = long('la', A, D, 1, { pen: 'g', w: 1.6 });
      const f2 = (k: number): Scene => fig(g, { bc: { pen: 'c', w: 4, par: 1 }, add: [l1], els: [bow('ba', A, D, k, 'c')], d: k === 1, alt: `${base}。平行線の上に、AD＝BC となる点 D をとった図` });
      b.add(say('その直線の上に、$#c{AD=BC}$ となる点 $#e{D}$ をとる'), {
        label: '同じ長さをとる',
        goal: '平行線の上で、長さを BC にそろえる',
        desc: 'コンパスを $BC$ の長さに開き、$A$ に針をさして、直線と交わらせる。$D$ は、$A$ から見て **$C$ のあるほう** にとる',
        fig: f2(1),
        tween: f2,
        ms: 1400,
        quiz: choose('この直線の上で、$D$ をどこにとる？', '$AD=BC$ となる所', [['$AD=AB$ となる所', 'それでは、向かい合う辺の長さが、そろわないね'], ['どこでもよい', '平行なだけだと、台形になることがあるよ']]),
        why: why('なぜ、長さもそろえるの？', '1組の辺が平行な **だけ** では、**台形** のこともあるから。', [{ lines: [say('$AD//BC$ … 向きが同じ'), say('$AD=BC$ … 長さも同じ')], note: '同じ1組の辺で、両方そろえる' }], '$D$ を反対がわにとると、四角形 $ABCD$ の辺が交わってしまう。'),
      });
      last([{ ...AD, pen: 'c', par: 1, tick: 1 }, CD], [], {}, { pen: 'c', w: 3, par: 1, tick: 1 }, f2(1), '結ぶ', '$C$ と $D$ を結ぶ');
    } else {
      const AC = (t: boolean): LineSpec[] => [{ id: 'AO', a: A, b: O, pen: 'b', w: 2.6, ...(t ? { tick: 1 } : {}) }, { id: 'OC', a: O, b: C, pen: 'b', w: 2.6, ...(t ? { tick: 1 } : {}) }];
      const f1 = fig(g, { add: AC(true), o: true, alt: `${base}。対角線 AC と、そのまん中の点 O` });
      b.add(say('対角線 $#b{AC}$ をひき、**中点** を $O$ とする'), {
        label: '対角線の中点',
        goal: '対角線が交わる場所を決める',
        desc: '平行四辺形の対角線は、それぞれの **中点** で交わる。だから、$O$ は $AC$ のまん中',
        fig: f1,
        quiz: choose('2本の対角線は、$AC$ のどこで交わる？', '$AC$ の中点', [['$A$ に近い所', '$OA=OC$ になるのは、どこかな？'], ['$C$ に近い所', '$OA=OC$ になるのは、どこかな？']]),
      });
      const f2 = (k: number): Scene => fig(g, { add: [...AC(true), { id: 'BO', a: B, b: O, pen: 'a', w: 3, ...(k === 1 ? { tick: 2 } : {}) }, ...(k > 0.02 ? [{ id: 'OD', a: O, b: lerpP(O, D, k), pen: 'a' as Pen, w: 3, ...(k === 1 ? { tick: 2 } : {}) }] : [])], o: true, d: k === 1, alt: `${base}。B と O を結んだ線を、同じ長さだけのばして D をとった図` });
      b.add(say('$BO$ をのばして、$#a{OD=OB}$ となる点 $#e{D}$ をとる'), {
        label: '同じ長さだけのばす',
        goal: 'O が、BD のまん中にもなるようにする',
        desc: 'コンパスを $OB$ の長さに開いて、$O$ の向こうがわに、同じ長さをとる',
        fig: f2(1),
        tween: f2,
        ms: 1600,
        quiz: choose('$D$ は、どこにとる？', '$BO$ をのばした先で、$OD=OB$ の所', [['$BO$ をのばした先で、$OD=OA$ の所', '2本の対角線の長さは、等しいとはかぎらないよ'], ['$O$ から $AC$ に垂直な線の上', '垂直に交わるのは、ひし形のときだよ']]),
        why: why('なぜ、同じ長さだけのばすの？', '$O$ のまわりに **半回転** させると、$B$ は、$O$ の向こうがわの **同じきょり** の所に行くから。', [{ lines: [eq('OA', 'OC'), eq('OB', 'OD')], note: '半回転で、A は C に、B は D に重なる' }], '長さをそろえるのは、$OB$ と $OD$。$OA$ と $OB$ ではない。'),
      });
      last([...AC(true), { id: 'BO', a: B, b: O, pen: 'a', w: 2, tick: 2 }, { id: 'OD', a: O, b: D, pen: 'a', w: 2, tick: 2 }, AD, CD], [], { w: 3, pen: 'e' }, { w: 3, pen: 'e' }, f2(1), '結ぶ', '$A$ と $D$、$C$ と $D$ を結ぶ', true);
    }
    return b.done({
      answer: '点 $D$ が決まって、$▱ABCD$ がかけた',
      check: `できた図では、使わなかった性質も成り立つ。${p.k === 'side' ? '三角定規をあてると、向かい合う辺が **平行** になっている。' : p.k === 'dia' ? '向かい合う辺の **長さ** をくらべると、等しくなっている。' : '対角線をひくと、**まん中** で交わる。'}`,
      doneGoal: '条件を使って、かけた！',
    });
  },
  make: (t) => vals('draw', [], [t.pick(HOW), `s${t.ri(0, 2)}`]),
};
