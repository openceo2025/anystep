/* 2つの移動をつづけた図をかく：平行移動 → 対称移動、対称移動 → 平行移動、平行移動 → 90° の回転移動。
 * two.ts は「1回の移動で言いかえる」問題。こちらは、1回の移動では言いかえられない、教科書の「2回動かした図をかこう」。 */
import { UserError } from '../../core/step.ts';
import { centroid, sub, type P2 } from '../../figure/geom.ts';
import { seg, type El, type Scene } from '../../figure/scene.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { say } from '../../kit/line.ts';
import { until } from '../../kit/rng.ts';
import type { KitSolution } from '../../kit/theme.ts';
import { rInt, rOpt, vals } from '../../kit/vals.ts';
import { Sheet, add2, clean, dirT, edges, foldOver, moving, pickPoint, pr, shape, slideBy, spot, tw, turnBy, wayP, wayT, type Nm, type Path, type Seg2, type Sub } from './base.ts';

type How = 'sf' | 'fs' | 'st';
interface ComboP {
  k: How;
  v: P2;
}
const N = ['A', 'B', 'C'],
  M = N.map((n) => pr(n)),
  L = N.map((n) => pr(n, 2));
const P0: P2[] = [[1, 3], [0, 0], [3, 1]];
const names = (ps: readonly P2[], ids: readonly string[]): Nm[] => ps.map((p, i) => ({ id: ids[i], p, v: ids[i], from: centroid(ps) }));

/** 軸や中心は、動かしていく側に置く（3つの図形が、なるべく重ならずにならぶ） */
function kit(p: ComboP) {
  const v = p.v,
    s = v[0] < 0 ? -1 : 1,
    p0 = P0;
  const edge = (ps: readonly P2[]): number => (s > 0 ? Math.max(...ps.map((q) => q[0])) + 1 : Math.min(...ps.map((q) => q[0])) - 1);
  const slid = p0.map((q) => add2(q, v));
  const x = edge(p.k === 'fs' ? p0 : slid);
  const O: P2 = [x, Math.min(...slid.map((q) => q[1]))];
  const cw = s > 0;
  const fold = foldOver([x, 0], [x, 1]),
    turn = turnBy(O, cw ? -90 : 90),
    slide = slideBy(v);
  const g1: Path = p.k === 'fs' ? fold : slide,
    g2: Path = p.k === 'fs' ? slide : p.k === 'sf' ? fold : turn;
  const p1 = p0.map((q) => clean(g1(q, 1))),
    p2 = p1.map((q) => clean(g2(q, 1)));
  const sh = new Sheet([...p0, ...p1, ...p2, ...(p.k === 'st' ? [O] : [])], { margin: 0.8 });
  const ax: Seg2 | null = p.k === 'st' ? null : sh.line([x, 0], [0, 1]);
  const axN: Nm[] = ax ? [{ id: 'l', p: ax[1], v: 'ℓ', from: [ax[1][0] - 1, ax[1][1]] }] : [{ id: 'O', p: O, v: 'O', gap: 3 }];
  const segs: Seg2[] = [...edges(p0), ...edges(p1), ...edges(p2), ...(ax ? [ax] : [])];
  sh.place([...axN, ...names(p0, N), ...names(p1, M), ...names(p2, L)], segs);
  const keep: El[] = ax ? [seg('ax', ax[0], ax[1], { pen: 'b', w: 2.6 }), sh.lab('l', { pen: 'b' })] : [spot('sO', O, 'b', { r: 5 }), sh.lab('O', { pen: 'b' })];
  return { p0, p1, p2, g1, g2, sh, keep, segs, x, O, cw };
}
type K = ReturnType<typeof kit>;
const s0 = (k: K, o?: number): El[] => [shape('p0', k.p0, 'a', o ? { o } : {}), ...k.sh.labs(N, { pen: 'a' })];
const s1 = (k: K, o?: number): El[] => [shape('p1', k.p1, 'd', o ? { o } : {}), ...k.sh.labs(M, { pen: 'd' })];
const s2 = (k: K): El[] => [shape('p2', k.p2, 'e'), ...k.sh.labs(L, { pen: 'e' })];

const figOf = (p: ComboP): Scene => {
  const k = kit(p);
  return k.sh.scene([...k.keep, ...s0(k)], `方眼の上の三角形 ABC と、${p.k === 'st' ? '回転の中心 O' : '対称の軸 ℓ'}`);
};

function solve(p: ComboP): KitSolution {
  const b = steps(),
    k = kit(p),
    { sh, p0, p1, p2, x } = k,
    T = wayT(p.v),
    turn = `点 $O$ を中心に、${dirT(k.cw)}に $90°$ 回転移動`,
    flip = '直線 $ℓ$ を軸として対称移動';
  const t1 = p.k === 'fs' ? flip : `${T} 平行移動`,
    t2 = p.k === 'fs' ? `${T} 平行移動` : p.k === 'sf' ? flip : turn;
  const far = Math.abs(p1[0][0] - x),
    back = sub(p2[0], p0[0]);
  b.start([], { label: '問題の図', desc: `動かすのは2回。**1回ずつ、順に**かいていこう。`, goal: '1回ずつ、順に動かしてみる', fig: figOf(p) });
  b.add([say(`1回目：${t1}`)], {
    label: '1回目の移動',
    goal: '1回目に動かした図形をかく',
    desc: `${p.k === 'fs' ? '軸 $ℓ$ をはさんで反対がわの、軸から同じ長さの所へうつす。' : `どの頂点も、${T} だけずらす。`}できた図形が #d{$△A′B′C′$}。`,
    fig: sh.scene([...k.keep, ...s0(k), ...s1(k)], '1回目の移動のあとの図'),
    ...tw(moving(sh, [...k.keep, ...s0(k)], p0, k.g1, N, M, '1回目の移動のようす', { pen: 'd', id: 'p1' }), 2000),
    quiz: choose(
      p.k === 'fs' ? '$A$ から軸 $ℓ$ までは、何ます？' : '$B$ は、どれだけ動く？',
      p.k === 'fs' ? `$${Math.abs(p0[0][0] - x)}"ます"$` : T,
      p.k === 'fs'
        ? [
            [`$${Math.abs(p0[0][0] - x) * 2}"ます"$`, 'それは、$A$ から $A′$ までの長さ。軸までを数えよう'],
            [`$${Math.abs(p0[0][0] - x) + 1}"ます"$`, '点の数ではなく、ますの数を数えよう'],
          ]
        : [
            [wayT([-p.v[0], -p.v[1]]), '向きが反対だよ'],
            ['$A$ の動き方とは、ちがう', '平行移動では、どの頂点も同じだけ動くよ'],
          ],
    ),
  });
  const [ax2, ay2] = p2[0];
  const pick = pickPoint(
    sh,
    '$A′$ は、図のどの点に動く？',
    p2[0],
    p.k === 'fs'
      ? [
          [add2(p0[0], p.v), 'それは、はじめの $A$ をずらした点。$A′$ から数えよう'],
          [[p1[0][0] - p.v[0], p1[0][1] - p.v[1]], '向きが反対だよ'],
          [[ax2 + 2, ay2], 'ますの数を、もう一度数えよう'],
          [[ax2 - 2, ay2], 'ますの数を、もう一度数えよう'],
        ]
      : p.k === 'sf'
        ? [
            [k.g2(p0[0], 1), 'それは、はじめの $A$ を折り返した点。$A′$ を折り返そう'],
            [[ax2 + 2, ay2], '軸から $A′$ までのますと、軸からその点までのますを、くらべよう'],
            [[ax2 - 2, ay2], '軸から $A′$ までのますと、軸からその点までのますを、くらべよう'],
            [[ax2, ay2 - 2], '軸に**垂直**に進もう'],
          ]
        : [
            [[2 * k.O[0] - p1[0][0], 2 * k.O[1] - p1[0][1]], 'それは $180°$ 回した所だよ'],
            [turnBy(k.O, k.cw ? 90 : -90)(p1[0], 1), '回す向きが、反対だよ'],
            [[ax2, ay2 + 2], '$O$ からの長さが、$OA′$ と同じかな'],
            [[ax2 + 2, ay2], '$O$ と $A′$ を結ぶ線を、$90°$ だけ回した所かな'],
          ],
    [...p0, ...p1],
    k.segs,
    [...L],
    '1つの頂点の行き先が分かったね',
  );
  const wrong = p0.map((q) => clean(k.g2(q, 1)));
  const base1 = [...k.keep, ...s0(k, 0.4), ...s1(k)];
  b.add([say('2回目に動かすのは、$△A′B′C′$')], {
    label: '2回目に動かす図形',
    goal: '2回目に、どの図形を動かすかを決める',
    desc: '「つづけて動かす」のだから、**1回目に動かしたあとの図形**を動かす。#a{$△ABC$} は、もう使わない。',
    fig: sh.scene([...base1, ...pick.els(sh)], '2回目に動かす三角形 A′B′C′ と、A′ の行き先の候補'),
    quiz: choose('2回目に動かすのは、どの図形？', '$△A′B′C′$', [
      ['$△ABC$', 'それは、1回目に動かす前の図形。「つづけて」に気をつけよう'],
      ['$△ABC$ と $△A′B′C′$ の両方', '動かす図形は、いつも1つだよ'],
    ]),
    /* はじめの図形を動かしてしまった図が方眼からはみ出すときは、図を出さず、ことばだけで伝える */
    why: why('なぜ、△ABC を動かしてはいけないの？', '2回の移動は、つながっている。1回目に**着いた所**が、2回目の**出発点**になる。', [
      wrong.every((q) => sh.inside(q, 0)) ? { fig: sh.scene([...k.keep, ...s0(k, 0.5), ...s1(k, 0.5), shape('bad', wrong, 'g', { dash: true }), ...s2(k)], 'はじめの三角形を動かした灰色の点線の図形と、正しい赤い図形'), note: '灰色の点線は、$△ABC$ のほうを動かしてしまった図。場所がちがう' } : { text: '$△ABC$ のほうを動かすと、1回目の移動が、無かったことになってしまう。' },
    ]),
  });
  b.add([say(`2回目：${t2}`)], {
    label: '2回目の移動',
    goal: '2回目に動かした図形をかく',
    desc: p.k === 'sf' ? `$A′$ から軸までは $${far}"ます"$。反対がわへも $${far}"ます"$ 進んだ点が $A′′$。$B′$ と $C′$ も同じようにうつす。` : p.k === 'fs' ? `$A′, B′, C′$ を、どれも ${T} だけずらす。` : `$OA′$ を、長さを変えずに $90°$ 回した先が $A′′$。$B′$ と $C′$ も、同じ向きに $90°$ 回す。`,
    fig: sh.scene([...k.keep, ...s0(k, 0.4), ...s1(k, 0.5), ...s2(k)], '2回目の移動のあとの図'),
    ...tw(moving(sh, [...k.keep, ...s0(k, 0.4), ...s1(k, 0.5)], p1, k.g2, M, L, '2回目の移動のようす', { id: 'p2' }), 2000),
    quiz: pick.quiz,
  });
  const inv = p.k !== 'st';
  b.add([say(inv ? '形と大きさは同じ。向きは**裏返し**' : '形と大きさは同じ。**裏返しではない**')], {
    label: 'はじめの図とくらべる',
    goal: 'かいた図が正しいかを、向きで調べる',
    desc: inv ? '折り返すのは1回だけだから、はじめの図形とくらべると、裏返しになっている。' : '平行移動でも回転移動でも、裏返しにはならない。向きだけが $90°$ 変わった。',
    fig: sh.scene([...k.keep, ...s0(k), ...s2(k)], 'はじめの三角形と、さいごの三角形をくらべた図'),
    quiz: choose('$△ABC$ と $△A′′B′′C′′$ をくらべると？', inv ? '形も大きさも同じで、裏返し' : '形も大きさも同じで、裏返しではない', [
      [inv ? '形も大きさも同じで、裏返しではない' : '形も大きさも同じで、裏返し', '$A→B→C$ と、$A′′→B′′→C′′$ を、指でなぞろう。回る向きは同じかな'],
      ['大きさが変わっている', 'どの移動でも、形と大きさは変わらないよ'],
    ]),
    why: why('裏返しかどうかは、どう見分ける？', '頂点を $A→B→C$ の順になぞる。回る向きが**反対になっていたら、裏返し**。', [
      { play: [sh.scene([...k.keep, ...s0(k)], 'はじめの三角形'), sh.scene([...k.keep, ...s0(k, 0.4), ...s1(k)], '1回目のあと'), sh.scene([...k.keep, ...s0(k, 0.4), ...s1(k, 0.3), ...s2(k)], '2回目のあと')], note: inv ? '裏返しになるのは、軸で折り返したときだけ' : '1回目も2回目も、裏返しにはならない' },
    ]),
  });
  return b.done({
    answer: back[0] || back[1] ? `$△A′′B′′C′′$（$A′′$ は、$A$ から ${wayT(back)} の点）` : '$△A′′B′′C′′$（$A′′$ は、$A$ と同じ場所）',
    check: p.k === 'sf' ? `軸 $ℓ$ から $A′$ までと $A′′$ までは、どちらも $${far}"ます"$。` : p.k === 'fs' ? `$A′→A′′$ も $B′→B′′$ も、${T}。` : `$OA′$ と $OA′′$ は、長さが同じで、間の角は $90°$。`,
    doneGoal: '2回動かした図がかけた！',
  });
}

export const combo: Sub<ComboP> = {
  kind: {
    k: 'combo',
    name: '2回動かした図',
    group: '組み合わせ・応用',
    sub: 'ずらす・折り返す・回すを、つづけて',
    form: '{a}\n平行移動は、{b}へ {0} ます、{c}へ {1} ます',
    f: [
      { name: '左右のますの数', ops: '-', size: 's' },
      { name: '上下のますの数', ops: '-', size: 's' },
    ],
    o: [
      { name: '動かす順', items: [{ v: 'sf', t: '平行移動 → 対称移動' }, { v: 'fs', t: '対称移動 → 平行移動' }, { v: 'st', t: '平行移動 → 90° の回転移動' }] },
      { name: '左右', items: [{ v: 'r', t: '右' }, { v: 'l', t: '左' }] },
      { name: '上下', items: [{ v: 'u', t: '上' }, { v: 'd', t: '下' }] },
    ],
    ex: [vals('combo', [4, 1], ['sf', 'r', 'd']), vals('combo', [2, 2], ['fs', 'r', 'd']), vals('combo', [5, 1], ['st', 'r', 'd'])],
    note: '軸 ℓ は、たての直線。軸や回転の中心の場所は、図で見せるよ',
  },
  read: (v) => {
    const a = rInt(v.f[0] ?? [], '左右のますの数', { min: -9, max: 9 }),
      b = rInt(v.f[1] ?? [], '上下のますの数', { min: -9, max: 9 });
    if (!a && !b) throw new UserError('0ますと 0ますでは、図形が動きません。どちらかを、1以上の数にしてください');
    const p: ComboP = { k: rOpt(v, 0, ['sf', 'fs', 'st']) as How, v: [(rOpt(v, 1, ['r', 'l']) === 'r' ? a : -a) + 0, (rOpt(v, 2, ['u', 'd']) === 'u' ? b : -b) + 0] };
    kit(p);
    return p;
  },
  fig: figOf,
  text: (p) => (p.k === 'fs' ? `対称移動して、${wayP(p.v)} 平行移動` : `${wayP(p.v)} 平行移動して、${p.k === 'sf' ? '対称移動' : '90°回転'}`),
  ask: (p) => {
    const T = `**${wayT(p.v)}** 平行移動`,
      F = '#b{直線 $ℓ$} を軸として**対称移動**';
    const two = p.k === 'sf' ? [T, F] : p.k === 'fs' ? [F, T] : [T, `#b{点 $O$} を中心に**${dirT(p.v[0] >= 0)}に $90°$** 回転移動`];
    return { text: `方眼の上の $△ABC$ を、${two[0]}し、つづけて ${two[1]}した図をかこう。` };
  },
  start: () => '2回動かした図をかく',
  solve,
  make: (t) =>
    until(() => {
      const how = t.pick(['sf', 'sf', 'fs', 'st']),
        v = vals('combo', how === 'fs' ? [t.ri(1, 4), t.ri(1, 3)] : [t.ri(4, 6), t.ri(0, 2)], [how, t.pick(['r', 'l']), t.pick(['u', 'd'])]);
      try {
        return kit(combo.read(v)).sh.k >= 17 ? v : null;
      } catch (e) {
        if (e instanceof UserError) return null;
        throw e;
      }
    }, 200),
};
