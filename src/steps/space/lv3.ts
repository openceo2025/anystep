/* レベル3 動かしてできる立体・投影図：
 *   move 面や線を動かす　　rev・ball・revx 回転体（名前・2種類の切り口）　　revr もとの図形を答える
 *   proj 投影図をかく　　projr 投影図から立体をあてる　　high 高さと、投影図に表れる長さ */
import { UserError } from '../../core/step.ts';
import { prism, regular, revolve, view3, type P3 } from '../../figure/solid.ts';
import { RAD } from '../../figure/geom.ts';
import { dim, type El } from '../../figure/scene.ts';
import { choose, quiz, steps, why, type Ng as Pair } from '../../kit/build.ts';
import { eq, say } from '../../kit/line.ts';
import type { KitSolution, Why } from '../../kit/theme.ts';
import { chooseVal } from '../../kit/value.ts';
import { rOpt, vals } from '../../kit/vals.ts';
import type { Rat } from '../../core/rational.ts';
import { Q, qmul } from '../../core/rational.ts';
import { clamp, cm, lenField, n$, num, opt, rLen, type Sub } from './base.ts';
import { PROJ, ballP, boxOf, coneP, cylP, fitPts, flatEls, halfP, lerp, mixCam, plainEls, poly, prismP, projBody, projFig, put, pyrP, ramp, rotEls, seg, dotp, txt, circ, type Cam, type Fit, type P2, type Pen, type Proj, type Rot, type Scene, type Shot } from './figs.ts';

const two = (q: Rat): Rat => qmul(q, Q(2));

/* ======== move：面や線を動かす ======== */

type MK = 'tri' | 'sq' | 'rect' | 'pent' | 'hex' | 'circ';
const MS: Record<MK, { t: string; b: P2[]; r: string }> = {
  tri: { t: '三角形', b: regular(3, 2), r: '三角柱' },
  sq: { t: '正方形', b: regular(4, 2), r: '正四角柱' },
  rect: { t: '長方形', b: [[-2, -1.1], [2, -1.1], [2, 1.1], [-2, 1.1]], r: '四角柱（直方体）' },
  pent: { t: '五角形', b: regular(5, 1.9), r: '五角柱' },
  hex: { t: '六角形', b: regular(6, 1.9), r: '六角柱' },
  circ: { t: '円', b: [], r: '円柱' },
};
interface M1 {
  k: MK;
  line: boolean;
  h: Rat;
}
const MC: Cam = { yaw: 20, pitch: 24 };
const mH = (p: M1): number => clamp(1.5 + num(p.h) * 0.16, 1.7, 3.4);
const mFit = (p: M1): Fit => fitPts([[-2.5, -1.1], [2.5, mH(p) + 1.2]], 210, [16, 40, 12, 40]);
/** t：動かした割合。面を動かすときは高さ、線分を動かすときは、まわりを進んだ長さ */
function moveFig(p: M1, t: number, o: { arrow?: boolean; dim?: string; alt?: string } = {}): Scene {
  const S = MS[p.k],
    H = mH(p),
    v = (q: P3): P2 => view3(q, MC),
    round = p.k === 'circ';
  const path: P2[] = round ? Array.from({ length: 49 }, (_, i): P2 => [1.8 * Math.cos((-160 + i * 7.5) * RAD), 1.8 * Math.sin((-160 + i * 7.5) * RAD)]) : [...S.b, S.b[0]];
  const els: El[] = [];
  if (!p.line) {
    const h = Math.max(0.02, H * t);
    if (round) els.push(...rotEls('s', { parts: [{ r0: 1.8, z0: 0, r1: 1.8, z1: h }] }, MC.pitch, { fill: 0.1 }), circ('up', v([0, 0, h]), 1.8, { ry: 1.8 * Math.sin(MC.pitch * RAD), pen: 'a', fill: 0.3, w: 2.4 }));
    else els.push(...plainEls('s', prism(S.b, h), { f: { 1: 'a' } }, MC));
  } else {
    /* まわりの道にそって、線分が通ったあと */
    els.push(poly('ft', path.slice(0, -1).map((q) => v([q[0], q[1], 0])), { pen: 'g', w: 2 }));
    const L = path.map((q, i) => (i ? Math.hypot(q[0] - path[i - 1][0], q[1] - path[i - 1][1]) : 0)),
      all = L.reduce((a, b) => a + b, 0);
    let left = all * t;
    const w: P2[] = [path[0]];
    for (let i = 1; i < path.length && left > 1e-9; i++) {
      const k = Math.min(1, left / L[i]);
      w.push([lerp(path[i - 1][0], path[i][0], k), lerp(path[i - 1][1], path[i][1], k)]);
      left -= L[i];
      if (!round || i % 12 === 0) if (k === 1 && t < 1 && !round) els.push(seg(`c${i}`, v([path[i][0], path[i][1], 0]), v([path[i][0], path[i][1], H]), { pen: 'b', w: 1.6 }));
    }
    if (t >= 1) els.push(...(round ? rotEls('s', { parts: [{ r0: 1.8, z0: 0, r1: 1.8, z1: H }] }, MC.pitch, { fill: 0 }) : plainEls('s', prism(S.b, H), { fill: 0 }, MC)));
    /* かべは、1まいずつの四角形に分けてぬる（1つの多角形にすると、前とうしろが打ち消しあう） */
    const wall = w.slice(1).map((q, i) => poly(`wl${i}`, [v([w[i][0], w[i][1], 0]), v([q[0], q[1], 0]), v([q[0], q[1], H]), v([w[i][0], w[i][1], H])], { pen: 'b', fill: 0.22, line: false, enter: 'none' }));
    els.unshift(...wall);
    const e = w[w.length - 1];
    els.push(seg('ln', v([e[0], e[1], 0]), v([e[0], e[1], H]), { pen: 'a', w: 4 }));
  }
  if (o.arrow) els.push(...(p.line ? [seg('ar', v([-0.4, -2.35, 0]), v([1.2, -2.35, 0]), { pen: 'e', ends: '>', w: 2.4 })] : [0, 1, 2].map((i) => { const q = round ? ([[-1, 0], [0, 0], [1, 0]] as const)[i] : ([[S.b[0][0] * 0.55, S.b[0][1] * 0.55], [0, 0], [S.b[1][0] * 0.55, S.b[1][1] * 0.55]] as const)[i]; return seg(`ar${i}`, v([q[0], q[1], 0.1]), v([q[0], q[1], 1.3]), { pen: 'e', ends: '>', w: 2.4 }); })));
  if (o.dim) {
    const x = Math.max(...path.map((q) => v([q[0], q[1], 0])[0])),
      q = path.map((c) => v([c[0], c[1], 0])).find((c) => Math.abs(c[0] - x) < 1e-9)!;
    const y1 = q[1] + H * Math.cos(MC.pitch * RAD);
    els.push(dim('hd', [x + 0.15, q[1]], [x + 0.15, y1], o.dim, { pen: 'c', off: -14 }));
  }
  return put(mFit(p), els, o.alt ?? (p.line ? `${S.t}の周にそって、線分を動かす図` : `${S.t}を、垂直な方向に動かす図`));
}
const move: Sub<M1> = {
  kind: {
    k: 'move',
    name: '面や線を動かす',
    group: '動かしてできる立体',
    sub: '動かすと、角柱や円柱になる',
    form: '{a}{b}。\n動かす長さ（線分の長さ）は {0} cm。\nできる形は？',
    f: [lenField('長さ')],
    o: [opt('面の形', Object.fromEntries(Object.entries(MS).map(([k, x]) => [k, x.t]))), opt('動かし方', { up: 'を、垂直な方向に動かす', line: 'の周にそって、垂直な線分を1まわりさせる' })],
    ex: [vals('move', [6], ['tri', 'up']), vals('move', [8], ['circ', 'up']), vals('move', [5], ['pent', 'line']), vals('move', [7], ['circ', 'line'])],
  },
  read: (v) => ({ k: rOpt(v, 0, Object.keys(MS) as MK[]), line: rOpt(v, 1, ['up', 'line']) === 'line', h: rLen(v, 0, '長さ') }),
  fig: (p) => moveFig(p, 0, { arrow: true }),
  text: (p) => (p.line ? `${MS[p.k].t}の周にそって、線分を動かしてできる形` : `${MS[p.k].t}を ${n$(p.h)} cm 動かしてできる立体`),
  ask: (p) => ({ text: p.line ? `**${MS[p.k].t}**の周にそって、その面に垂直な長さ $${cm(p.h)}$ の線分を、1まわりさせる。線分が通ったあとは、どんな形？` : `**${MS[p.k].t}**を、その面に**垂直な方向**に $${cm(p.h)}$ 動かす。どんな立体ができる？ 高さは？` }),
  start: () => '動かしたあとにできる形を調べる',
  solve(p) {
    const st = steps(),
      S = MS[p.k],
      H = cm(p.h),
      name = p.k === 'rect' ? '四角柱' : S.r;
    st.start([], { label: '問題の図', goal: '動かしたあとにできる形を調べる', desc: p.line ? `#a{青い線分}が、${S.t}の周の上にまっすぐ立っている` : `${S.t}を、#e{矢印}の向きに動かす`, fig: moveFig(p, 0, { arrow: true }) });
    const whyMove = why(
      '角柱は、面を動かしてできるの？',
      '面を**垂直な方向**にまっすぐ動かすと、面の大きさは変わらないまま、通ったあとが積みかさなる。',
      [{ play: [0, 0.3, 0.65, 1].map((t) => moveFig({ ...p, line: false }, t)), note: `うすい${S.t}の紙を、何まいも重ねたのと同じ。動かした長さが**高さ**になる` }],
      'ななめに動かすと、まっすぐ立った柱にはならない。',
    );
    if (!p.line) {
      st.add(say(`${S.t}の通ったあと → **${S.r}**`), {
        label: 'まっすぐ動かす',
        goal: '面が通ったあとの形を見る',
        desc: `上の面も下の面も、同じ大きさの${S.t}。だから**${S.r}**`,
        fig: moveFig(p, 1),
        tween: (t) => moveFig(p, t),
        ms: 2200,
        quiz: choose('できる立体は？', name, ([[p.k === 'circ' ? '円錐' : `${name.slice(-3, -1)}錐`, '動かしている間、面の大きさは変わるかな？'], [p.k === 'circ' ? '球' : '円柱', `動かしている面は、${S.t}だよ`], [p.k === 'tri' ? '四角柱' : '三角柱', `底面の形は、動かした面と同じだよ`]] as Pair[]).map(([a, s]) => [a.replace('四角錐', '四角錐'), s] as Pair)),
        why: whyMove,
      });
      st.add(eq('"高さ"', H), {
        label: '高さを答える',
        goal: '動かした長さが、どこの長さになるかを見る',
        desc: `動かした長さ $${H}$ が、そのまま**高さ**になる`,
        fig: moveFig(p, 1, { dim: H }),
        quiz: quiz(`動かした長さ $${H}$ は、立体のどこの長さ？`, '高さ', [['底面のまわりの長さ', '動かした向きは、上だよ。その向きの長さは？'], ['底面の1辺（直径）', '底面の大きさは、動かす前から決まっているよ']]),
        why: why('なぜ、高さになるの？', '高さは、2つの底面の**間のはば**。下の底面から、垂直に動かした長さと同じ。', [{ play: [0.4, 0.7, 1].map((t) => moveFig(p, t)), note: '動かすほど、高くなる' }]),
      });
      return st.done({ answer: `**${S.r}**、高さ $${H}$`, check: `できた立体の底面は${S.t}で、2つある。側面は、${p.k === 'circ' ? '1つの曲がった面' : '長方形がならぶ'}`, doneGoal: 'できる立体が分かった' });
    }
    const whyL = why('線を動かすと、何になるの？', '**点**が動くと線、**線**が動くと面、**面**が動くと立体ができる。', [{ play: [0, 0.35, 0.7, 1].map((t) => moveFig(p, t)), note: '線分が進むと、通ったあとが、おび（面）になっていく' }], `中はからっぽ。面を動かした${S.r}とちがって、ふたと底はない。`);
    st.add(say('線分が通ったあと → **面**ができる'), {
      label: '周にそって動かす',
      goal: '線分が通ったあとの形を見る',
      desc: '線分は、面に垂直なまま進む。通ったあとが、かべのような面になる',
      fig: moveFig(p, 1),
      tween: (t) => moveFig(p, t),
      ms: 3000,
      quiz: quiz('線分が通ったあとは、何になる？', '面', [['線', '線を横へ動かすと、はばが出るよ'], ['中までつまった立体', '線分は、周の上だけを通るよ。中はどうなっているかな？']]),
      why: whyL,
    });
    st.add(say(`**${S.r.replace('（直方体）', '')}の側面**`), {
      label: '形の名前を答える',
      goal: 'どの立体の、どこにあたるかを答える',
      desc: `${S.t}のまわりを、ぐるっとかこむ面。${S.r.replace('（直方体）', '')}の#b{側面}と同じ形で、ふたと底はない`,
      quiz: choose('できた形は、どの立体のどこ？', `${S.r.replace('（直方体）', '')}の側面`, [
        [`${S.r.replace('（直方体）', '')}の底面`, '底面は、もとの面のことだよ。立っているのは？'],
        [p.k === 'circ' ? '円錐の側面' : '角錐の側面', '線分は、まっすぐ立ったまま動くよ。上は1点に集まるかな？'],
      ]),
      why: whyMove,
    });
    st.add(eq('"高さ"', H), { label: '高さを見る', goal: '線分の長さが、どこにあたるかを見る', desc: `線分の長さ $${H}$ が、側面の**高さ**になる`, fig: moveFig(p, 1, { dim: H }), why: whyL });
    return st.done({ answer: `**${S.r.replace('（直方体）', '')}の側面**（高さ $${H}$）`, check: `上と下に、${S.t}のふたをつけると、${S.r.replace('（直方体）', '')}になる`, doneGoal: 'できる形が分かった' });
  },
  make: (t) => vals('move', [t.ri(3, 12)], [t.pick(Object.keys(MS)), t.pick(['up', 'up', 'line'])]),
};

/* ======== 回転体 ======== */

interface Spec {
  k: string;
  /** 回す図形・できる立体 */
  from: string;
  name: string;
  note: string;
  /**まわす形（軸からのきょり, 高さ） */
  prof: P2[];
  rot: Rot;
  /** 軸をふくむ平面で切った切り口 */
  ax: string;
  axP: P2[][];
  axWrong: Pair[];
  /** 軸に垂直な平面で切った切り口：高さ z、円の半径（2つなら、内がわの穴） */
  pp: string;
  z: number;
  rs: number[];
  ppNote: string;
  wrong: Pair[];
}
type AK = 'name' | 'ax' | 'pp';
const arcP = (r: number, c: number, a0: number, a1: number, n = 24): P2[] => Array.from({ length: n + 1 }, (_, i): P2 => [r * Math.cos((a0 + ((a1 - a0) * i) / n) * RAD), c + r * Math.sin((a0 + ((a1 - a0) * i) / n) * RAD)]);
const NOTMOVE = '切り口は、立体を切ったときに出てくる**平らな面**の形だよ';
function specOf(k: string, r = 1.9, h = 3): Spec {
  const base = { ppNote: 'どの高さで切っても、軸からのきょりが等しい', wrong: [] as Pair[] };
  if (k === 'rect') return { ...base, k, from: '長方形', name: '円柱', note: '1つの辺が軸に重なっている', prof: [[0, 0], [r, 0], [r, h], [0, h]], rot: { parts: [{ r0: r, z0: 0, r1: r, z1: h }] }, ax: '長方形', axP: [[[-r, 0], [r, 0], [r, h], [-r, h]]], axWrong: [['円', 'それは、軸に**垂直な**平面で切ったときの切り口だよ'], ['三角形', '上と下のはばは、同じかな？']], pp: '円', z: h * 0.55, rs: [r], wrong: [['円錐', '上の辺も、同じ長さで回るよ。上はとがるかな？'], ['直方体', '回すと、かどが円をえがくよ'], ['球', 'まっすぐな辺が、横で回っているよ']] };
  if (k === 'tri') return { ...base, k, from: '直角三角形', name: '円錐', note: '直角をはさむ辺の1つが軸に重なっている', prof: [[0, 0], [r, 0], [0, h]], rot: { parts: [{ r0: r, z0: 0, r1: 0, z1: h }] }, ax: '二等辺三角形', axP: [[[-r, 0], [r, 0], [0, h]]], axWrong: [['円', 'それは、軸に**垂直な**平面で切ったときの切り口だよ'], ['直角三角形', '軸の反対がわにも、同じ形があるよ。合わせると？'], ['長方形', '上は、1点に集まっているよ']], pp: '円', z: h * 0.35, rs: [r * 0.65], ppNote: '切る高さで、円の大きさは変わる。いちばん大きいのは底面', wrong: [['円柱', '上の頂点は、軸の上にあるよ。回っても、広がるかな？'], ['三角柱', '回すと、底の辺が円をえがくよ'], ['三角錐', '底面は、回ってできる形だよ。かどはあるかな？']] };
  if (k === 'semi') return { ...base, k, from: '半円', name: '球', note: '直径が軸に重なっている', prof: arcP(r, r, -90, 90), rot: { ball: { r, z: r } }, ax: '円', axP: [arcP(r, r, 0, 360, 48)], axWrong: [['半円', '軸の反対がわにも、同じ形があるよ'], ['長方形', '球は、どこも曲がった面だよ']], pp: '円', z: r * 1.4, rs: [r * Math.sqrt(1 - 0.16)], ppNote: '球は、どこで切っても切り口は円。中心を通るとき、いちばん大きい', wrong: [['円', '円は平らな図形。回してできるのは**立体**だよ'], ['円柱', 'まるい線が回るよ。まっすぐな所はあるかな？'], ['半球', '直径のまわりに1回転すると、上も下もまるくなるよ']] };
  if (k === 'quar') return { ...base, k, from: '円を4つに分けたおうぎ形', name: '半球', note: '半径の1つが軸に重なっている', prof: [[0, 0], ...arcP(r, 0, 0, 90)], rot: { ball: { r, z: 0, half: true } }, ax: '半円', axP: [arcP(r, 0, 0, 180, 32)], axWrong: [['円', '下は平らだよ。上だけがまるいね'], ['円を4つに分けた形', '軸の反対がわにも、同じ形があるよ'], ['三角形', 'ふちは、まっすぐな線かな？']], pp: '円', z: r * 0.4, rs: [r * Math.sqrt(1 - 0.16)], ppNote: '高い所で切るほど、円は小さくなる', wrong: [['球', '下は平らだよ。まるいのは、上だけだね'], ['円錐', 'ふちは、曲がった線だよ'], ['円柱', '上へいくほど、せまくなっているよ']] };
  if (k === 'trap') return { ...base, k, from: '台形', name: '円錐の上を切りとった立体', note: '平行な2辺に垂直な辺が、軸に重なっている', prof: [[0, 0], [2, 0], [1.1, 2.6], [0, 2.6]], rot: { parts: [{ r0: 2, z0: 0, r1: 1.1, z1: 2.6 }] }, ax: '台形', axP: [[[-2, 0], [2, 0], [1.1, 2.6], [-1.1, 2.6]]], axWrong: [['円', 'それは、軸に**垂直な**平面で切ったときの切り口だよ'], ['長方形', '上と下のはばは、同じかな？'], ['三角形', '上は、1点に集まっているかな？']], pp: '円', z: 1.2, rs: [2 - (0.9 * 1.2) / 2.6], ppNote: '上のほうで切るほど、円は小さくなる', wrong: [['円柱', '上の辺と下の辺は、長さがちがうよ'], ['円錐', '上は、とがらずに平らになっているよ'], ['大小の円柱を重ねた立体', 'ななめの辺は、だんだん細くなる面をつくるよ']] };
  if (k === 'ell') return { ...base, k, from: 'L字形', name: '大小の円柱を重ねた立体', note: 'L字のせなかの辺が、軸に重なっている', prof: [[0, 0], [2.1, 0], [2.1, 1.3], [1, 1.3], [1, 3], [0, 3]], rot: { parts: [{ r0: 2.1, z0: 0, r1: 2.1, z1: 1.3 }, { r0: 1, z0: 1.3, r1: 1, z1: 3 }] }, ax: '2つの長方形を重ねた形', axP: [[[-2.1, 0], [2.1, 0], [2.1, 1.3], [1, 1.3], [1, 3], [-1, 3], [-1, 1.3], [-2.1, 1.3]]], axWrong: [['L字形', '軸の反対がわにも、同じ形があるよ'], ['円', 'それは、軸に**垂直な**平面で切ったときの切り口だよ'], ['1つの長方形', '上と下で、はばがちがうよ']], pp: '円', z: 0.7, rs: [2.1], ppNote: '下の段で切ると大きい円、上の段で切ると小さい円になる', wrong: [['1つの円柱', '上と下で、軸からのきょりがちがうよ'], ['円柱の上に円錐をのせた立体', '上の部分も、はばは変わらないよ'], ['円錐の上を切りとった立体', 'はばは、とちゅうで急に変わっているよ']] };
  if (k === 'far') return { ...base, k, from: '軸からはなれた長方形', name: '円柱のまん中に、円柱の穴があいた立体', note: '長方形と軸の間に、すきまがある', prof: [[0.95, 0], [2.1, 0], [2.1, 2.5], [0.95, 2.5]], rot: { parts: [{ r0: 2.1, z0: 0, r1: 2.1, z1: 2.5 }], hole: 0.95 }, ax: '2つのはなれた長方形', axP: [[[0.95, 0], [2.1, 0], [2.1, 2.5], [0.95, 2.5]], [[-2.1, 0], [-0.95, 0], [-0.95, 2.5], [-2.1, 2.5]]], axWrong: [['1つの長方形', 'まん中は、からっぽだよ。切り口はつながるかな？'], ['ドーナツのような形', 'それは、軸に**垂直な**平面で切ったときの切り口だよ']], pp: 'ドーナツのような形', z: 1.3, rs: [2.1, 0.95], ppNote: '大きい円から、同じ中心の小さい円をのぞいた形', wrong: [['円柱', '軸と長方形の間の、すきまはどうなるかな？'], ['大小の円柱を重ねた立体', 'はばは、上も下も同じだよ。すきまに注目しよう'], ['2つの円柱', '回すと、ぐるっとつながるよ']] };
  if (k === 'house') return { ...base, k, from: '長方形と直角三角形を合わせた図形', name: '円柱の上に円錐をのせた立体', note: 'まっすぐな長い辺が、軸に重なっている', prof: [[0, 0], [1.9, 0], [1.9, 1.7], [0, 3.6]], rot: { parts: [{ r0: 1.9, z0: 0, r1: 1.9, z1: 1.7 }, { r0: 1.9, z0: 1.7, r1: 0, z1: 3.6 }] }, ax: '五角形（家の形）', axP: [[[-1.9, 0], [1.9, 0], [1.9, 1.7], [0, 3.6], [-1.9, 1.7]]], axWrong: [['台形', '軸の反対がわにも、同じ形があるよ。合わせると？'], ['円', 'それは、軸に**垂直な**平面で切ったときの切り口だよ'], ['三角形', '下の部分は、はばが変わらないよ']], pp: '円', z: 0.9, rs: [1.9], ppNote: '円柱の所は同じ大きさ、円錐の所は上ほど小さい', wrong: [['円錐', '下の部分は、はばが変わらないよ'], ['円柱', '上は、とがっているよ'], ['大小の円柱を重ねた立体', '上の部分は、だんだん細くなるよ']] };
  if (k === 'dia') return { ...base, k, from: '二等辺三角形', name: '2つの円錐を、底面で合わせた立体', note: '底辺が軸に重なっている', prof: [[0, 0], [1.9, 1.8], [0, 3.6]], rot: { parts: [{ r0: 0, z0: 0, r1: 1.9, z1: 1.8 }, { r0: 1.9, z0: 1.8, r1: 0, z1: 3.6 }] }, ax: 'ひし形', axP: [[[0, 0], [1.9, 1.8], [0, 3.6], [-1.9, 1.8]]], axWrong: [['二等辺三角形', '軸の反対がわにも、同じ形があるよ。合わせると？'], ['円', 'それは、軸に**垂直な**平面で切ったときの切り口だよ']], pp: '円', z: 1.1, rs: [(1.9 * 1.1) / 1.8], ppNote: 'まん中で切ると、いちばん大きい円になる', wrong: [['1つの円錐', '上にも下にも、とがった先があるよ'], ['球', 'ふちは、まっすぐな辺だよ'], ['円柱', '軸からのきょりが、まん中だけ大きいよ']] };
  throw new UserError('図形を、えらびなおしてください');
}
const zTop = (s: Spec): number => Math.max(...s.prof.map((p) => p[1]));
const PIT = 22;
/**いちばん上の面の半径（とがっていれば 0） */
const topR = (s: Spec): number => Math.max(...s.prof.filter((p) => Math.abs(p[1] - zTop(s)) < 1e-6).map((p) => p[0]));
/** 名前などの長さ：r は横、h はたて（書かない型もある） */
interface Lens {
  r?: string;
  h?: string;
  d?: string;
}
function rFit(s: Spec): Fit {
  const R = Math.max(...s.prof.map((p) => p[0])),
    H = zTop(s);
  return fitPts([[-R - 0.2, -R * 0.42], [R + 0.2, Math.max(H * 0.93 + Math.max(0.55, topR(s) * 0.38 + 0.32), H + 0.35)]], 216, [22, 60, 16, 60]);
}
interface RO {
  turn?: number;
  pitch?: number;
  /** 切り口。a は軸をふくむ平面、p は垂直な平面 */
  cut?: 'a' | 'p';
  /** 立体のこさ（0 で切り口だけ） */
  body?: number;
  lens?: Lens;
  alt?: string;
}
function revFig(s: Spec, o: RO = {}): Scene {
  const fit = rFit(s),
    p = o.pitch ?? PIT,
    H = zTop(s),
    turn = o.turn ?? 1,
    els: El[] = [];
  const c = Math.cos(p * RAD);
  const up = p > 60 ? H * 0.45 * (1 - c) : 0;
  const mv = (e: El[]): El[] => (up ? e.map((x) => shiftEl(x, up)) : e);
  if (turn < 1) els.push(...revolve('r', s.prof, turn, { cam: { yaw: 0, pitch: p }, axis: false }));
  else if (o.body !== 0) els.push(...mv(rotEls('s', s.rot, p, o.body === undefined ? {} : { o: o.body, fill: 0.04 })));
  if (o.cut === 'a') els.push(...s.axP.map((q, i) => poly(`ca${i}`, q.map((x): P2 => [x[0], x[1] * c]), { pen: 'e', fill: 0.3, w: 2.4 })));
  if (o.cut === 'p') {
    const y = s.z * c + up;
    els.push(circ('cp0', [0, y], s.rs[0], { ry: s.rs[0] * Math.sin(p * RAD), pen: 'e', fill: 0.3, w: 2.4 }));
    if (s.rs[1]) els.push(circ('cp1', [0, y], s.rs[1], { ry: s.rs[1] * Math.sin(p * RAD), pen: 'e', w: 2.4 }));
  }
  /* 軸の名前 ℓ が、上の面の円に重ならない高さまで、軸をのばす */
  const axT = H * c + Math.max(0.55, topR(s) * Math.sin(p * RAD) + 0.32);
  if (p < 60) els.unshift(seg('ax', [0, -0.35 * c - 0.2], [0, axT], { pen: 'g', dash: true, w: 1.6, enter: 'none' })), els.push(txt('axl', [0, axT], 'ℓ', { dx: 11, dy: 3, size: 16 }));
  const L = o.lens;
  if (L && s.rot.ball) {
    /* 球・半球は、中心から右へ、半径を1本かく */
    const R = s.rot.ball.r,
      y = s.rot.ball.z * c;
    if (o.cut !== 'p') els.push(seg('lrs', [0, y], [R, y], { pen: 'b', w: 2.4 }), txt('lr', [R / 2, y], L.r ?? '', { pen: 'b', dy: -12, size: 15, bold: true }), dotp('lrd', [0, y], { r: 3 }));
  } else if (L) {
    const R = Math.max(...s.prof.map((q) => q[0]));
    if (turn < 0.01 || o.cut !== 'a') {
      if (L.r && o.cut !== 'p') els.push(turn < 0.01 ? dim('lr', [0, 0], [s.prof[1][0], 0], L.r, { pen: 'b', off: -16 }) : seg('lrs', [0, 0], [R, 0], { pen: 'b', w: 2.2 }), ...(turn < 0.01 ? [] : [txt('lr', [R / 2, 0], L.r, { pen: 'b', dy: 11, size: 15, box: true })]));
      if (L.r && o.cut === 'p') els.push(seg('lrs', [0, s.z * c + up], [s.rs[0], s.z * c + up], { pen: 'b', w: 2.4 }), txt('lr', [s.rs[0] / 2, s.z * c + up], L.r, { pen: 'b', dy: -12, size: 16, bold: true }));
      if (L.h && o.cut !== 'p') els.push(s.k === 'tri' ? dim('lh', [0, 0], [0, H * c], L.h, { pen: 'c', off: 18 }) : dim('lh', [R, 0], [R, H * c], L.h, { pen: 'c', off: -16 }));
    } else {
      if (L.d) els.push(dim('ld', [-R, 0], [R, 0], L.d, { pen: 'b', off: -16 }));
      if (L.h) els.push(s.k === 'tri' ? dim('lh', [0, 0], [0, H], L.h, { pen: 'c', off: 18 }) : dim('lh', [R, 0], [R, H], L.h, { pen: 'c', off: -16 }));
    }
  }
  return put(fit, els, o.alt ?? '回転体の図');
}
/** 上へずらす（真上から見るとき、図のまん中に置くため） */
function shiftEl(e: El, y: number): El {
  const m = (p: P2): P2 => [p[0], p[1] + y];
  if (e.k === 'circ' || e.k === 'arc') return { ...e, c: m(e.c) };
  if (e.k === 'seg') return { ...e, a: m(e.a), b: m(e.b) };
  if (e.k === 'poly') return { ...e, p: e.p.map(m) };
  return e;
}
const whyTurn = (s: Spec): Why => why('回すと、なぜ円ができるの？', '軸からのきょりが変わらないまま1回転するので、図形の上の点は、どれも**円**をえがく。', [{ play: [0, 0.3, 0.6, 1].map((t) => revFig(s, { turn: t })), note: '頂点が通ったあとを見よう。軸を中心にした円になっている' }], '軸の上にある点は、回っても動かない。だから、そこはとがったり、中心になったりする。');
const whyCut = (s: Spec): Why => why('2種類の切り口は、どうちがうの？', `軸を**ふくむ**平面で切ると、もとの図形と、それを軸で折り返した図形。軸に**垂直な**平面で切ると、いつも${s.rs[1] ? '**円**をもとにした形' : '**円**'}。`, [{ fig: revFig(s, { cut: 'a', body: 0.55 }), note: '軸をふくむ平面で、たてに切ったところ' }, { fig: revFig(s, { cut: 'p', body: 0.55 }), note: '軸に垂直な平面で、水平に切ったところ' }], 'たてに切るか、水平に切るか。どちらの切り口を聞かれているか、よく見よう。');
const AKN: Record<AK, string> = { name: 'できる立体', ax: '軸をふくむ平面で切った切り口', pp: '軸に垂直な平面で切った切り口' };
const akOpt = opt('答えるもの', { name: 'できる立体', ax: '軸をふくむ平面で切った切り口', pp: '軸に垂直な平面で切った切り口' });

interface RevP {
  s: Spec;
  a: AK;
  r?: Rat;
  h?: Rat;
}
const lensOf = (p: RevP): Lens => ({ ...(p.r ? { r: cm(p.r), d: cm(two(p.r)) } : {}), ...(p.h ? { h: cm(p.h) } : {}) });
const revAsk = (p: RevP): string => `図のように、**${p.s.from}**${p.r ? `（${p.s.k === 'rect' ? `横 $${cm(p.r)}$、たて $${cm(p.h!)}$` : p.s.k === 'tri' ? `底辺 $${cm(p.r)}$、高さ $${cm(p.h!)}$` : `半径 $${cm(p.r)}$`}）` : ''}を、直線 $ℓ$ を軸として1回転させる。\n${p.a === 'name' ? '**どんな立体**ができる？' : `**${AKN[p.a]}**は、どんな形？`}`;
const revText = (p: RevP): string => {
  const f = p.s.k === 'quar' ? '円を4つに分けた形' : p.s.k === 'house' ? '長方形と直角三角形' : p.s.from;
  return `${f}を回した立体${p.a === 'name' ? 'の名前' : p.a === 'ax' ? '（軸をふくむ切り口）' : '（軸に垂直な切り口）'}`;
};
function solveRev(p: RevP): KitSolution {
  const { s, a } = p,
    st = steps(),
    L = lensOf(p),
    R = p.r ? n$(p.r) : '';
  st.start([], { label: '問題の図', goal: a === 'name' ? '回してできる立体を調べる' : '切り口の形を調べる', desc: `${s.note}。この#a{図形}を、**回転の軸** $ℓ$ のまわりに1回転させる`, fig: revFig(s, { turn: 0, lens: L, alt: `${s.from}と、回転の軸 ℓ の図` }) });
  st.add(say(`1回転させる → **${s.name}**`), {
    label: '軸のまわりに回す',
    goal: '図形が通ったあとの形を見る',
    desc: s.k === 'far' ? '軸と長方形の間のすきまは、回しても何も通らない。だから、まん中に**穴**があく' : s.k === 'semi' ? 'まるい線が1回転すると、どこから見てもまるい**球**になる' : '軸からはなれた点は、どれも、軸を中心にした円をえがく',
    fig: revFig(s, { alt: `できた立体：${s.name}の見取図` }),
    tween: (t) => (t < 0.99 ? revFig(s, { turn: Math.min(0.998, t) }) : revFig(s)),
    ms: 3000,
    quiz: choose('1回転させると、どんな立体になる？', s.name, s.wrong),
    why: whyTurn(s),
  });
  if (a === 'name') {
    if (p.r) {
      const ball = s.k === 'semi' || s.k === 'quar';
      st.add([eq(ball ? '"球の半径"'.replace('球', s.name) : '"底面の半径"', `#b{${cm(p.r)}}`), ...(p.h ? [eq('"高さ"', `#c{${cm(p.h)}}`)] : [])], {
        label: '長さをうつす',
        goal: 'もとの図形の長さが、どこになるかを見る',
        desc: ball ? `もとの図形の半径 $${cm(p.r)}$ が、そのまま${s.name}の半径` : `軸からのきょり $${cm(p.r)}$ が底面の**半径**、軸にそった長さ $${cm(p.h!)}$ が**高さ**`,
        fig: revFig(s, { lens: L, alt: `${s.name}に、長さを書きこんだ図` }),
        quiz: chooseVal(ball ? `できた${s.name}の半径は？` : `できた${s.name}の、底面の**半径**は？`, `$${cm(p.r)}$`, [[`$${cm(two(p.r))}$`, 'それは直径。軸からはしまでの長さが、半径だよ'], p.h && [`$${cm(p.h)}$`, 'それは高さだよ。軸から、いちばん遠い点までの長さは？'], [`$${cm(qmul(p.r, Q(1, 2)))}$`, '軸からはしまでが、そのまま半径だよ。半分にしなくていい']]),
        why: why('なぜ、軸からのきょりが半径なの？', '回るとき、軸が円の**中心**になる。中心から円周までの長さが、半径。', [{ play: [0, 0.35, 0.7, 1].map((t) => revFig(s, { turn: t })), note: '軸から遠い点ほど、大きな円をえがく' }]),
      });
    }
    st.add(say(s.k === 'tri' ? '側面をつくった、ななめの辺 → **母線**' : s.k === 'rect' ? '側面をつくった、たての辺 → **母線**' : `軸をふくむ平面で切ると、**${s.ax}**`), {
      label: '切って、たしかめる',
      goal: '軸をふくむ平面で切って、もとの図形とくらべる',
      desc: `切り口の右半分は、回す前の${s.k === 'quar' ? 'おうぎ形' : s.k === 'house' ? '図形' : s.from}と同じ形${s.k === 'tri' || s.k === 'rect' ? '。円柱・円錐の側面をつくる線を**母線**という' : ''}`,
      fig: revFig(s, { cut: 'a', body: 0.6, alt: `${s.name}を、軸をふくむ平面で切った図` }),
      why: whyCut(s),
    });
    return st.done({ answer: `**${s.name}**${p.r ? (p.h ? `（底面の半径 $${cm(p.r)}$、高さ $${cm(p.h)}$）` : `（半径 $${cm(p.r)}$）`) : ''}`, check: s.k === 'far' ? '穴の半径は、軸から長方形までのきょりと同じ' : `真上から見ると円に見える。回転体は、軸の方向から見ると、いつも${s.rs[1] ? '円をもとにした形' : '円'}`, doneGoal: 'できる立体が分かった' });
  }
  const ax = a === 'ax';
  const to = ax ? 0 : 90;
  st.add(say(ax ? '軸 $ℓ$ を**ふくむ**平面で切る → たてに切る' : '軸 $ℓ$ に**垂直な**平面で切る → 水平に切る'), {
    label: '切る向きをたしかめる',
    goal: 'どの向きに切るかを、図で見る',
    desc: ax ? `軸 $ℓ$ を通るように、まっ二つに切る。ケーキを、上から真ん中で切る感じ` : `軸 $ℓ$ と $90°$ になるように切る。だいこんの輪切りと同じ`,
    fig: revFig(s, { cut: ax ? 'a' : 'p', body: 0.6, alt: ax ? '軸をふくむ平面で切った図' : '軸に垂直な平面で切った図' }),
    quiz: quiz(ax ? '「軸をふくむ平面で切る」のは、どっち？' : '「軸に垂直な平面で切る」のは、どっち？', ax ? '軸にそって、たてに切る' : '輪切りのように、水平に切る', [[ax ? '輪切りのように、水平に切る' : '軸にそって、たてに切る', ax ? '軸の線が、まるごと切り口の上にのるのは、どちらかな？' : '軸と切り口が、$90°$ でぶつかるのは、どちらかな？']]),
    why: whyCut(s),
  });
  const shape = ax ? s.ax : s.pp;
  st.add(say(`切り口は#e{**${shape}**}`), {
    label: ax ? '真正面から見る' : '真上から見る',
    goal: '切り口を、まっすぐ見て形を答える',
    desc: ax ? `もとの図形と、軸で折り返した図形がならんで、${shape}になる` : s.rs[1] ? '外がわの円と、穴の円。間の部分が切り口' : `軸からのきょりが、どこも等しい。だから**円**${s.k === 'rect' || p.r || !s.ppNote ? '' : `。${s.ppNote}`}`,
    fig: revFig(s, { cut: ax ? 'a' : 'p', pitch: to, body: 0, alt: `切り口を、まっすぐ見た図` }),
    tween: (t) => revFig(s, { cut: ax ? 'a' : 'p', pitch: lerp(PIT, to, ramp(t, 0, 0.8)), body: 0.6 * (1 - ramp(t, 0.6, 1)) || 0 }),
    ms: 2600,
    quiz: choose('切り口は、どんな形？', shape, ax ? s.axWrong : s.rs[1] ? [['円', 'まん中の穴は、どうなるかな？'], ['2つのはなれた長方形', 'それは、軸を**ふくむ**平面で切ったときの切り口だよ']] : [[s.ax === '円' ? '半円' : s.ax, s.ax === '円' ? '1まわりぶん、ぐるっとあるよ' : 'それは、軸を**ふくむ**平面で切ったときの切り口だよ'], ['だ円', '見取図では、つぶれて見えるだけだよ。真上から見ると？'], ['半円', '1まわりぶん、ぐるっとあるよ']]),
    why: ax ? why('なぜ、もとの2つ分の形になるの？', '半回転すると、図形は**軸の反対がわ**に来る。だから、切り口は、もとの図形と折り返した図形を合わせた形。', [{ play: [0, 0.25, 0.5].map((t) => revFig(s, { turn: t })), note: '軸の右にあった図形が、半回転で左に来る' }], '「もとの図形」だけを答えない。軸の反対がわも、わすれずに。') : whyTurn(s),
  });
  let size = '';
  if (p.r) {
    const D = two(p.r);
    if (ax && s.k === 'rect') size = `（横 $${cm(D)}$、たて $${cm(p.h!)}$）`;
    else if (ax && s.k === 'tri') size = `（底辺 $${cm(D)}$、高さ $${cm(p.h!)}$）`;
    else if (ax) size = `（半径 $${cm(p.r)}$）`;
    else size = s.k === 'rect' ? `（半径 $${cm(p.r)}$）` : '';
    if (ax && p.h)
      st.add([eq(s.k === 'rect' ? '"横"' : '"底辺"', `#b{${n$(p.r)}}×2=#b{${cm(D)}}`), eq(s.k === 'rect' ? '"たて"' : '"高さ"', `#c{${cm(p.h)}}`)], {
        label: '長さを求める',
        goal: '切り口の大きさを求める',
        desc: `軸の右と左に、半径 $${cm(p.r)}$ が1つずつ。だから 2倍になる`,
        fig: revFig(s, { cut: 'a', pitch: 0, body: 0, lens: L, alt: '切り口に、長さを書きこんだ図' }),
        quiz: chooseVal(`切り口の${s.k === 'rect' ? '横の長さ' : '底辺の長さ'}は？`, `$${cm(D)}$`, [[`$${cm(p.r)}$`, '軸の反対がわにも、同じ長さがあるよ'], [`$${cm(p.h)}$`, 'それは、軸の向きの長さだよ']]),
      });
    else if (ax || s.k === 'rect')
      st.add(eq('"半径"', `#b{${cm(p.r)}}`), { label: '大きさを答える', goal: '切り口の大きさを答える', desc: s.k === 'rect' ? `どの高さで切っても、軸からふちまでは $${cm(p.r)}$` : `もとの図形の半径と同じ $${cm(p.r)}$`, fig: revFig(s, { cut: ax ? 'a' : 'p', pitch: to, body: 0, lens: L, alt: '切り口の大きさを調べた図' }), why: whyTurn(s) });
    else
      st.add(say(`いちばん大きいとき、半径 $#b{${cm(p.r)}}$`), { label: '大きさを考える', goal: '切る高さで、大きさが変わることを見る', desc: s.ppNote, fig: revFig(widest(s), { cut: 'p', body: 0.6, alt: '切り口がいちばん大きくなる所で切った図' }), why: whyCut(s) });
  }
  return st.done({ answer: `**${shape}**${size}`, check: ax ? '切り口を軸で折ると、ぴったり重なる。軸について線対称な形になっている' : `図形の上の点は、軸のまわりに円をえがく。だから、輪切りの形は${s.rs[1] ? '円をもとにした形' : '円'}になる${R && s.k === 'rect' ? `（半径 ${R} cm）` : ''}`, doneGoal: '切り口の形が分かった' });
}
/** 切り口の円が、いちばん大きくなる高さで切る */
const widest = (s: Spec): Spec => {
  const [r, z] = s.prof.reduce((x, p) => (p[0] > x[0] + 1e-6 ? p : x), s.prof[0]);
  return { ...s, z, rs: [r] };
};
const ratioSpec = (k: string, r: Rat, h: Rat): Spec => {
  const q = clamp(num(h) / num(r), 0.75, 2.2);
  const R = Math.min(2.2, 3.3 / q);
  return specOf(k, R, R * q);
};
const rev: Sub<RevP> = {
  kind: {
    k: 'rev',
    name: '回転体（基本）',
    group: '動かしてできる立体',
    sub: '長方形・直角三角形を回す',
    form: '{a}を 1回転。\n底の辺 {0} cm、軸の辺 {1} cm。\n{b}は？',
    f: [lenField('底の辺'), lenField('軸の辺')],
    o: [opt('図形', { rect: '長方形', tri: '直角三角形' }), akOpt],
    ex: [vals('rev', [3, 5], ['rect', 'name']), vals('rev', [4, 6], ['tri', 'name']), vals('rev', [3, 4], ['tri', 'ax']), vals('rev', [2, 5], ['rect', 'pp'])],
    note: '軸に垂直な辺と、軸に重なる辺の長さを入れる',
  },
  read(v) {
    const r = rLen(v, 0, '底の辺'),
      h = rLen(v, 1, '軸の辺');
    return { s: ratioSpec(rOpt(v, 0, ['rect', 'tri']), r, h), a: rOpt(v, 1, ['name', 'ax', 'pp']), r, h };
  },
  fig: (p) => revFig(p.s, { turn: 0, lens: lensOf(p), alt: `${p.s.from}と、回転の軸 ℓ の図` }),
  text: revText,
  ask: (p) => ({ text: revAsk(p) }),
  start: (p) => (p.a === 'name' ? '回してできる立体を調べる' : '切り口の形を調べる'),
  solve: solveRev,
  make: (t) => vals('rev', [t.ri(2, 6), t.ri(3, 9)], [t.pick(['rect', 'tri']), t.pick(['name', 'ax', 'ax', 'pp'])]),
};
const ball: Sub<RevP> = {
  kind: {
    k: 'ball',
    name: '半円を回す',
    group: '動かしてできる立体',
    sub: '球・半球と、その切り口',
    form: '半径 {0} cm の{a}を 1回転。\n{b}は？',
    f: [lenField('半径')],
    o: [opt('図形', { semi: '半円', quar: '円の4分の1' }), akOpt],
    ex: [vals('ball', [4], ['semi', 'name']), vals('ball', [3], ['quar', 'name']), vals('ball', [5], ['semi', 'ax'])],
  },
  read: (v) => ({ s: specOf(rOpt(v, 0, ['semi', 'quar'])), a: rOpt(v, 1, ['name', 'ax', 'pp']), r: rLen(v, 0, '半径') }),
  fig: (p) => revFig(p.s, { turn: 0, lens: lensOf(p), alt: `${p.s.from}と、回転の軸 ℓ の図` }),
  text: revText,
  ask: (p) => ({ text: revAsk(p) }),
  start: (p) => (p.a === 'name' ? '回してできる立体を調べる' : '切り口の形を調べる'),
  solve: solveRev,
  make: (t) => vals('ball', [t.ri(2, 9)], [t.pick(['semi', 'semi', 'quar']), t.pick(['name', 'ax', 'pp'])]),
};
const XK = { trap: '台形', ell: 'L字形', far: '軸からはなれた長方形', house: '長方形＋直角三角形', dia: '二等辺三角形' };
const revx: Sub<RevP> = {
  kind: {
    k: 'revx',
    name: '回転体（いろいろ）',
    group: '動かしてできる立体',
    sub: '台形・L字・はなれた図形を回す',
    form: '{a}を 1回転。\n{b}は？',
    f: [],
    o: [opt('図形', XK), akOpt],
    ex: [vals('revx', [], ['far', 'name']), vals('revx', [], ['trap', 'ax']), vals('revx', [], ['ell', 'name']), vals('revx', [], ['far', 'pp']), vals('revx', [], ['dia', 'ax']), vals('revx', [], ['house', 'name'])],
  },
  read: (v) => ({ s: specOf(rOpt(v, 0, Object.keys(XK))), a: rOpt(v, 1, ['name', 'ax', 'pp']) }),
  fig: (p) => revFig(p.s, { turn: 0, alt: `${p.s.from}と、回転の軸 ℓ の図` }),
  text: revText,
  ask: (p) => ({ text: revAsk(p) }),
  start: (p) => (p.a === 'name' ? '回してできる立体を調べる' : '切り口の形を調べる'),
  solve: solveRev,
  make: (t) => vals('revx', [], [t.pick(Object.keys(XK)), t.pick(['name', 'name', 'ax', 'pp'])]),
};

/* ======== revr：もとの図形を答える ======== */

const RK: Record<string, string> = { rect: '円柱', tri: '円錐', semi: '球', quar: '半球', trap: '円錐の上を切りとった立体', ell: '大小の円柱を重ねた立体', far: '穴のあいた円柱', house: '円柱の上に円錐をのせた立体', dia: '2つの円錐を合わせた立体' };
const revr: Sub<{ s: Spec }> = {
  kind: {
    k: 'revr',
    name: 'もとの図形は？',
    group: '動かしてできる立体',
    sub: '回転体から、回した図形を答える',
    form: '{a}は、\nどんな図形を回した立体？',
    f: [],
    o: [opt('回転体', RK)],
    ex: [vals('revr', [], ['tri']), vals('revr', [], ['far']), vals('revr', [], ['semi'])],
  },
  read: (v) => ({ s: specOf(rOpt(v, 0, Object.keys(RK))) }),
  fig: (p) => revFig(p.s, { alt: `${p.s.name}の見取図と、回転の軸 ℓ` }),
  text: (p) => `${RK[p.s.k]}は、何を回した立体？`,
  ask: (p) => ({ text: `図の**${p.s.name}**は、直線 $ℓ$ を軸として、どんな平面図形を1回転させた立体？` }),
  start: () => '回す前の図形を見つける',
  solve(p) {
    const { s } = p,
      st = steps();
    const half = (o: number): Scene => {
      const f = revFig(s, { cut: 'a', pitch: 0, body: 0 });
      return { ...f, els: [...f.els.map((e) => (e.id.startsWith('ca') ? { ...e, o } : e)), poly('hf', s.prof, { pen: 'a', fill: 0.32, w: 2.6 })], alt: '切り口の、軸から右の半分に色をつけた図' };
    };
    st.start([], { label: '問題の図', goal: '回す前の図形を見つける', desc: '回転体は、軸を**ふくむ**平面で切ると、もとの図形が見えてくる', fig: this.fig(p) });
    st.add(say('軸 $ℓ$ をふくむ平面で切る'), { label: '軸をふくんで切る', goal: '立体を、軸にそってまっ二つに切る', desc: '軸の線が、切り口の上にのるように切る', fig: revFig(s, { cut: 'a', body: 0.6, alt: '軸をふくむ平面で切った図' }), why: whyCut(s) });
    st.add(say(`切り口は#e{${s.ax}}`), {
      label: '切り口の形を見る',
      goal: '切り口を、真正面から見る',
      desc: `切り口は${s.ax}。軸 $ℓ$ で折ると、ぴったり重なる`,
      fig: revFig(s, { cut: 'a', pitch: 0, body: 0, alt: '切り口を真正面から見た図' }),
      tween: (t) => revFig(s, { cut: 'a', pitch: lerp(PIT, 0, ramp(t, 0, 0.8)), body: 0.6 * (1 - ramp(t, 0.6, 1)) || 0 }),
      ms: 2200,
      quiz: choose('軸をふくむ平面で切った、切り口の形は？', s.ax, s.axWrong.map(([a, w]) => [a, w] as Pair)),
      why: whyCut(s),
    });
    const other = Object.keys(RK).map((k) => specOf(k).from);
    const wrongF = [s.ax === '円' ? '円' : s.ax === '二等辺三角形' ? '二等辺三角形' : '', ...(s.k === 'rect' ? ['軸からはなれた長方形', '直角三角形'] : s.k === 'far' ? ['長方形', 'L字形'] : s.k === 'dia' ? ['直角三角形', '半円'] : []), ...other].filter((x) => x && x !== s.from);
    st.add(say(`軸の片がわだけ → **${s.from}**`), {
      label: '片がわだけを見る',
      goal: '切り口を軸で分けて、片がわを見る',
      desc: `切り口を、軸 $ℓ$ で2つに分けた#a{片がわ}が、回す前の図形。${s.note}`,
      fig: half(0.35),
      quiz: choose('回す前の図形は？', s.from, wrongF.map((w) => [w, w === s.ax ? 'それは、切り口の全体だよ。軸の**片がわだけ**を見よう' : '切り口を軸で半分に分けて、右がわだけを見よう'] as Pair)),
      why: why('なぜ、片がわだけでいいの？', '半回転すると、片がわの図形が反対がわに来る。だから、片がわが**1回転**すれば、立体がぜんぶできる。', [{ play: [0, 0.25, 0.5, 1].map((t) => revFig(s, { turn: t })), note: '片がわだけを回しても、もとの立体になる' }]),
    });
    st.add(say(`回すと、**${s.name}**にもどる`), { label: '回してたしかめる', goal: '1回転させて、もとの立体になるかを見る', desc: '軸のまわりに1回転させると、問題の立体と同じになった', fig: revFig(s, { alt: `回してできた${s.name}` }), tween: (t) => (t < 0.99 ? revFig(s, { turn: Math.min(0.998, t) }) : revFig(s)), ms: 2600 });
    return st.done({ answer: `**${s.from}**（${s.note}）`, check: `1回転させると、${s.name}になる`, doneGoal: '回す前の図形が分かった' });
  },
  make: (t) => vals('revr', [], [t.pick(Object.keys(RK))]),
};

/* ======== proj：投影図をかく ======== */

const PK = Object.fromEntries(PROJ.map((p) => [p.k, p.name]));
const pj = (k: string): Proj => PROJ.find((p) => p.k === k)!;
const FRONT: Cam = { yaw: 0, pitch: 0 };
const TOP: Cam = { yaw: 0, pitch: 90 };
/**ななめ → 正面 → 真上、と見る向きを変える */
export const whyProj = (p: Proj): Why =>
  why('なぜ、2つの向きから見るの？', '1つの向きからだけでは、ちがう立体が**同じ形**に見えてしまう。正面と真上の2つを合わせると、立体がしぼれる。', [{ fig: twoSame(), note: '円柱と四角柱。どちらも、正面から見ると**長方形**。真上から見ると、ちがいが分かる' }, { play: [projBody(p, p.cam, 'ななめ上から見た図'), projBody(p, FRONT, '正面から見た図', ['正面から', 'a']), projBody(p, p.cam, 'ななめ上から見た図'), projBody(p, TOP, '真上から見た図', ['真上から', 'b'])], note: '見る向きを変えると、見える形が変わる', ms: 900 }], '立面図は**真正面**、平面図は**真上**。逆にしないように。');
function twoSame(): Scene {
  const y = 0;
  const A = (x: number, f: (id: string, at: P2) => El[]): El[] => f(`f${x}`, [x, y]);
  return put(fitPts([[-4.6, -4.6], [4.6, 3.2]], 200, [10, 12, 10, 12]), [A(-2.4, (id, at) => flatEls(id, cylP.front, at, 'a')), A(2.4, (id, at) => flatEls(id, prismP(4).front, at, 'a')), flatEls('t1', cylP.plan, [-2.4, -2.5], 'b'), flatEls('t2', prismP(4).plan, [2.4, -2.5], 'b')], '上に立面図、下に平面図。円柱と四角柱は、立面図が同じ長方形で、平面図がちがう');
}
const whyDash: Why = why('見えない辺は、どうかくの？', '見える線は**実線**、かげになって見えない線は**破線**（短い線をならべた線）でかく。', [{ fig: projFig(prismP(3), { guide: true }), note: '三角柱を、正面が1つの側面になるように置いた図。うしろの辺は見えないので、破線' }], '見えない辺を、実線でかかない。何もかかないのも、まちがい。');
const shapeNg = (ok: string, all: readonly string[], s: string): Pair[] => all.filter((x) => x !== ok).map((x) => [x, s] as Pair);
const proj: Sub<{ p: Proj }> = {
  kind: {
    k: 'proj',
    name: '投影図をかく',
    group: '投影図',
    sub: '立面図と平面図の形を答える',
    form: '{a}の投影図。\n立面図と平面図は、どんな形？',
    f: [],
    o: [opt('立体', PK)],
    ex: [vals('proj', [], ['cyl']), vals('proj', [], ['y4']), vals('proj', [], ['p3']), vals('proj', [], ['cone']), vals('proj', [], ['house'])],
  },
  read: (v) => ({ p: pj(rOpt(v, 0, Object.keys(PK))) }),
  fig: ({ p }) => projBody(p, p.cam, `${p.name}の見取図`),
  text: ({ p }) => `${p.name}の投影図`,
  ask: ({ p }) => ({ text: `図の**${p.name}**の投影図をかく。**立面図**と**平面図**は、どんな形になる？` }),
  start: () => '立面図と平面図の形を調べる',
  solve({ p }) {
    const st = steps(),
      ds = p.front.segs?.some((s) => s.dash);
    st.start([], { label: '問題の図', goal: '立面図と平面図の形を調べる', desc: '**立面図**は真正面から見た図、**平面図**は真上から見た図。合わせて**投影図**という', fig: projBody(p, p.cam, `${p.name}の見取図`), ms: 2200, ...(p.cam.yaw ? { tween: (t: number) => projBody(p, { yaw: p.cam.yaw - 70 * (1 - t), pitch: p.cam.pitch }, `${p.name}の見取図`) } : {}) });
    st.add(eq('"立面図"', `#a{"${p.front.name}"}`), {
      label: '真正面から見る',
      goal: '正面から見た形（立面図）を調べる',
      desc: `目の高さを下げて、真正面から見る。#a{${p.front.name}}に見える${ds ? '。うしろにかくれた辺もある' : ''}`,
      fig: projBody(p, FRONT, `${p.name}を真正面から見た図`, ['真正面から', 'a']),
      tween: (t) => projBody(p, mixCam(p.cam, FRONT, t), `${p.name}を見る向きを変えている図`),
      ms: 2200,
      quiz: choose('真正面から見ると、どんな形？', p.front.name, [
        ...(p.plan.name !== p.front.name ? [[p.plan.name, 'それは、真**上**から見た形だよ。目の高さを、横に合わせよう'] as Pair] : []),
        ...shapeNg(p.front.name, p.k === 'cyl' ? ['円', '三角形'] : p.k === 'house' || p.k === 'tower' ? ['長方形', '三角形'] : p.k === 'step' ? ['1つの長方形', '三角形'] : ['長方形', '三角形', '円', '半円'], '見取図を、真横から見たところを思いうかべよう。奥行きは見えなくなるよ'),
      ]),
      why: whyProj(p),
    });
    st.add(eq('"平面図"', `#b{"${p.plan.name}"}`), {
      label: '真上から見る',
      goal: '真上から見た形（平面図）を調べる',
      desc: `目を真上に持っていく。#b{${p.plan.name}}に見える${p.plan.dot ? '。頂点は、まん中の点' : p.plan.segs?.length ? '。中の辺も見える' : ''}`,
      fig: projBody(p, TOP, `${p.name}を真上から見た図`, ['真上から', 'b']),
      tween: (t) => projBody(p, mixCam(FRONT, TOP, t), `${p.name}を見る向きを変えている図`),
      ms: 2400,
      quiz: choose('真上から見ると、どんな形？', p.plan.name, [
        ...(p.plan.name !== p.front.name ? [[p.front.name, 'それは、真**正面**から見た形だよ。上からのぞきこんでみよう'] as Pair] : []),
        ...shapeNg(p.plan.name, p.plan.circs ? ['半円', '四角形', '三角形'] : p.plan.name === '三角形' ? ['四角形', '円'] : ['三角形', '五角形', '六角形', '円'], p.k === 'lie' ? '横にたおしてあるよ。上からは、どの面が見えるかな？' : '底面は、どんな形だったかな？'),
      ]),
      why: whyProj(p),
    });
    st.add(say('上に**立面図**、下に**平面図**。はばをそろえて、ならべてかく'), {
      label: '上下にならべてかく',
      goal: '2つの図を、投影図の形にまとめる',
      desc: ds ? '横のはばは、上下でそろう。正面から**見えない辺**は、破線でかく' : `横のはばは、上下でそろう。${p.plan.segs?.length ? '真上から見える辺も、かきこむ' : '点線のように、まっすぐ下におろす'}`,
      fig: projFig(p, { guide: true }, `${p.name}の投影図。上が立面図（${p.front.name}）、下が平面図（${p.plan.name}）`),
      quiz: ds
        ? quiz('正面から見えない、うしろの辺はどうかく？', '破線でかく', [['実線でかく', '見える辺と、区別がつかなくなるよ'], ['かかない', '見えなくても、そこに辺があることを表したいね']])
        : quiz('投影図で、上にかくのはどっち？', '立面図（真正面から見た図）', [['平面図（真上から見た図）', '真上から見た図は、床にうつった形。だから下にかくよ']]),
      why: ds ? whyDash : why('なぜ、上下にならべるの？', '立面図は**うしろのかべ**に、平面図は**床**にうつした形。かべと床を1まいにひらくと、上下にならぶ。', [{ play: [0, 0.5, 1].map((t) => wallFig(t)), note: '箱を後ろのかべにうつした形と、床にうつした形。床をひらくと、上下にならぶ' }]),
    });
    return st.done({ answer: `立面図は**${p.front.name}**、平面図は**${p.plan.name}**`, check: '横のはばは、立面図も平面図も同じ。どちらも、立体の横はばを表している', doneGoal: '投影図がかけた' });
  },
  make: (t) => vals('proj', [], [t.pick(Object.keys(PK))]),
};
/** 後ろのかべと床にうつした形を、1まいにひらく */
function wallFig(t: number): Scene {
  const c: Cam = { yaw: lerp(-28, 0, t), pitch: lerp(24, 0, t) };
  const a = t * 90 * RAD;
  /* 床は、かべとの境目（y = 2, z = 0）を軸に、手前を下げる */
  const fl = (x: number, y: number): P3 => [x, 2 - (2 - y) * Math.cos(a), -(2 - y) * Math.sin(a)];
  const v = (p: P3): P2 => view3(p, c);
  const wall = (x: number, z: number): P3 => [x, 2, z];
  const els: El[] = [
    poly('w', [wall(-2.4, 0), wall(2.4, 0), wall(2.4, 3.2), wall(-2.4, 3.2)].map(v), { pen: 'g', fill: 0.1, w: 1.4 }),
    poly('f', [fl(-2.4, 2), fl(2.4, 2), fl(2.4, -1.8), fl(-2.4, -1.8)].map(v), { pen: 'g', fill: 0.16, w: 1.4 }),
    poly('wa', [wall(-1.1, 0.5), wall(1.1, 0.5), wall(1.1, 2.6), wall(-1.1, 2.6)].map(v), { pen: 'a', fill: 0.3, w: 2.2 }),
    poly('fa', [fl(-1.1, 1), fl(1.1, 1), fl(1.1, -0.8), fl(-1.1, -0.8)].map(v), { pen: 'b', fill: 0.3, w: 2.2 }),
  ];
  if (t < 0.5) els.push(...plainEls('bx', prism([[-1.1, -0.8], [1.1, -0.8], [1.1, 1], [-1.1, 1]], 2.1, 0.5), { fill: 0.04 }, c));
  return put(fitPts([[-3.2, -3.9], [3.2, 4]], 210, [8, 10, 8, 10]), els, 'かべと床に、立体の形をうつした図');
}

/* ======== projr：投影図から立体をあてる ======== */

interface PR {
  f: 'r' | 't' | 'c' | 'h';
  t: 'c' | '3' | '4' | '5' | '6';
  p: Proj;
}
const FN = { r: '長方形', t: '三角形', c: '円', h: '半円' };
const TN = { c: '円', '3': '三角形', '4': '四角形', '5': '五角形', '6': '六角形' };
const projr: Sub<PR> = {
  kind: {
    k: 'projr',
    name: '投影図から立体',
    group: '投影図',
    sub: '立面図と平面図から、立体の名前',
    form: '立面図が {a}、\n平面図が {b}の立体は？',
    f: [],
    o: [opt('立面図', FN), opt('平面図', { c: '円', a: '三角形', b: '四角形', d: '五角形', e: '六角形' })],
    ex: [vals('projr', [], ['r', 'c']), vals('projr', [], ['t', 'b']), vals('projr', [], ['r', 'a']), vals('projr', [], ['c', 'c'])],
    note: '図の中の線ははぶいて、外がわの形をえらぶ',
  },
  read(v) {
    const f = rOpt(v, 0, ['r', 't', 'c', 'h']),
      t = ({ c: 'c', a: '3', b: '4', d: '5', e: '6' } as const)[rOpt(v, 1, ['c', 'a', 'b', 'd', 'e'])];
    if ((f === 'c' || f === 'h') && t !== 'c') throw new UserError(`立面図が${FN[f]}なら、平面図も円になります。正面から見て${f === 'c' ? 'まるい' : '半円の'}立体は、上から見てもまるいからです。平面図を「円」にしてください`);
    const p = f === 'c' ? ballP : f === 'h' ? halfP : t === 'c' ? (f === 'r' ? cylP : coneP) : f === 'r' ? prismP(Number(t)) : pyrP(Number(t));
    return { f, t, p };
  },
  fig: ({ p }) => projFig(p, { guide: true }, '立体の投影図。上が立面図、下が平面図'),
  text: (q) => `立面図が${FN[q.f]}、平面図が${TN[q.t]}の立体`,
  ask: (q) => ({ text: `図は、ある立体の投影図。立面図は**${FN[q.f]}**、平面図は**${TN[q.t]}**。何という立体？` }),
  start: () => '投影図が表す立体を見つける',
  solve(q) {
    const { p } = q,
      st = steps(),
      flat = q.t !== 'c',
      B = TN[q.t];
    st.start([], { label: '問題の図', goal: '投影図が表す立体を見つける', desc: '#a{上が立面図}（真正面から見た図）、#b{下が平面図}（真上から見た図）', fig: this.fig(q) });
    const cand = q.f === 'r' ? '円柱・角柱' : q.f === 't' ? '円錐・角錐' : q.f === 'c' ? '球' : '半球';
    st.add(say(`正面から見ると#a{${FN[q.f]}} → **${cand}**のなかま`), {
      label: '立面図を見る',
      goal: '立面図から、柱か錐か球かを考える',
      desc: q.f === 'r' ? '上も下も同じはば。だから、**柱**のなかま' : q.f === 't' ? '上が1点に集まっている。だから、**錐**のなかま' : q.f === 'c' ? '正面から見てもまるい。とがった所も、まっすぐな所もない' : '下が平らで、上がまるい',
      fig: projFig(p, { guide: false, more: (y) => [poly('hi', hiBox(p, 'front', y), { pen: 'a', line: false, fill: 0.12, enter: 'fade' })] }, '立面図に色をつけた投影図'),
      quiz: choose(`立面図が${FN[q.f]}になるのは、どの立体のなかま？`, cand, [
        ['円柱・角柱', '柱を正面から見ると、上も下も同じはばに見えるよ'],
        ['円錐・角錐', '錐を正面から見ると、上がとがって見えるよ'],
        ['球', '球は、どこから見ても円に見えるよ'],
      ]),
      why: whyProj(p),
    });
    st.add(say(`真上から見ると#b{${B}} → ${q.f === 'c' ? 'どこから見ても円' : `底面が**${B}**`}`), {
      label: '平面図を見る',
      goal: '平面図から、底面の形を知る',
      desc: q.f === 'c' ? '正面から見ても、真上から見ても円' : `真上から見えるのは、底面と同じ形。底面は#b{${B}}${q.f === 't' ? (flat ? '。中の線は、頂点に集まる辺' : '。まん中の点は、頂点') : ''}`,
      fig: projFig(p, { more: (y) => [poly('hi', hiBox(p, 'plan', y), { pen: 'b', line: false, fill: 0.12, enter: 'fade' })] }, '平面図に色をつけた投影図'),
      quiz: choose('この立体の名前は？', p.name, [
        flat && [q.f === 'r' ? '円柱' : '円錐', '平面図の形は、まるいかな？'],
        !flat && q.f === 'r' && ['四角柱', '立面図は、横から見た形だよ。底面の形は、平面図で見よう'],
        !flat && q.f === 't' && ['三角錐', '立面図の三角形は、横から見た形だよ。底面の形は、平面図で見よう'],
        q.f === 't' && [flat ? `${p.name[0]}角柱` : '円柱', '立面図を、もう一度見よう。上は、とがっているよ'],
        q.f === 'r' && [flat ? `${p.name[0]}角錐` : '円錐', '立面図を、もう一度見よう。上も下も、同じはばだよ'],
        flat && q.t !== '4' && [q.f === 'r' ? '四角柱' : '四角錐', '底面の形は、平面図で見よう'],
        q.f === 'c' && ['円柱', '円柱を正面から見ると、長方形に見えるよ'],
        q.f === 'c' && ['円錐', '円錐を正面から見ると、三角形に見えるよ'],
        q.f === 'h' && ['球', '下は、平らになっているよ'],
        q.f === 'h' && ['円錐', '立面図のふちは、まっすぐな線かな？'],
        !flat && q.f !== 'c' && q.f !== 'h' && ['球', '球なら、正面から見ても円になるよ'],
      ]),
      why: why('平面図だけでは、決まらないの？', `真上から見て${B}になる立体は、いくつもある。`, [{ fig: twoTop(q.t), note: `どちらも、真上から見た**外がわ**の形は${B}。正面から見た形（上の図）で、区別できる` }], '片方の図だけで、立体を決めない。'),
    });
    st.add(say(`**${p.name}**`), {
      label: '立体にもどす',
      goal: '2つの図から、立体の形をたしかめる',
      desc: `真上から見た形から、ななめ、正面へと動かすと、2つの図と合う`,
      fig: projBody(p, p.cam, `${p.name}の見取図`),
      tween: (t) => projBody(p, t < 0.5 ? mixCam(TOP, FRONT, t * 2) : mixCam(FRONT, p.cam, t * 2 - 1), `${p.name}を、見る向きを変えながら見た図`),
      ms: 3600,
    });
    return st.done({ answer: `**${p.name}**`, check: `${p.name}を真正面から見ると${FN[q.f]}、真上から見ると${B}。問題の投影図と合う`, doneGoal: '投影図の立体が分かった' });
  },
  make: (t) => vals('projr', [], t.pick([['r', 'c'], ['t', 'c'], ['c', 'c'], ['h', 'c'], ...['r', 't'].flatMap((f) => ['a', 'b', 'd', 'e'].map((x) => [f, x]))])),
};
const hiBox = (p: Proj, w: 'front' | 'plan', y: number): P2[] => {
  const b = boxOf(p[w]),
    b2 = boxOf(p.plan),
    ballUp = w === 'front' && p.front.name === '円' ? b.y1 : 0;
  const dy = w === 'front' ? 0.55 + ballUp : y;
  const x = Math.max(b.x1, b2.x1) + 0.35;
  return [[-x, b.y0 + dy - 0.25], [x, b.y0 + dy - 0.25], [x, b.y1 + dy + 0.25], [-x, b.y1 + dy + 0.25]];
};
function twoTop(t: PR['t']): Scene {
  const A = t === 'c' ? cylP : prismP(Number(t)),
    B = t === 'c' ? coneP : pyrP(Number(t));
  return put(fitPts([[-4.6, -4.8], [4.6, 3.6]], 206, [10, 12, 10, 12]), [flatEls('a1', A.front, [-2.4, 0], 'a'), flatEls('b1', B.front, [2.4, 0], 'a'), flatEls('a2', A.plan, [-2.4, -2.6], 'b'), flatEls('b2', B.plan, [2.4, -2.6], 'b')], '平面図の外がわの形は同じで、立面図がちがう2つの立体');
}

/* ======== high：高さと、投影図に表れる長さ ======== */

interface HP {
  py: boolean;
  r: Rat;
  h: Rat;
  l: Rat;
  q: 'h' | 'fw' | 'fs' | 'pr';
}
const HQ = { h: '立体の高さ', fw: '立面図の三角形の底辺', fs: '立面図の三角形の等しい辺', pr: '平面図の、円の半径（正方形の1辺）' };
const hq = (p: HP): string => (p.q === 'pr' ? (p.py ? '平面図の正方形の1辺' : '平面図の円の半径') : HQ[p.q]);
const hGeo = (p: HP): { r: number; h: number } => {
  const k = clamp(num(p.h) / num(p.r), 0.7, 2.4),
    r = Math.min(2.3, 3.5 / k);
  return { r, h: r * k };
};
function highFig(p: HP, pitch: number, o: { pens?: Partial<Record<'r' | 'h' | 'l', Pen>>; flat?: 'front' | 'top'; ans?: string; alt?: string } = {}): Scene {
  const { r, h } = hGeo(p),
    yaw = p.py ? lerp(0, 24, clamp(pitch / 18, 0, 1) * (pitch > 40 ? 0 : 1)) : 0;
  const c: Cam = { yaw, pitch },
    v = (q: P3): P2 => view3(q, c);
  const sq: P2[] = [[-r, -r], [r, -r], [r, r], [-r, r]];
  const fit = fitPts([[-2.9, -1.5], [2.9, Math.max(3.4, h)]], 214, [18, 40, 18, 40]);
  const up = o.flat === 'top' ? 1 : 0;
  const g = (q: P2): P2 => [q[0], q[1] + up];
  const els: El[] = [];
  if (o.flat === 'front') els.push(poly('tri', [[-r, 0], [r, 0], [0, h]], { pen: 'k', fill: 0.05, w: 2.2 }));
  else if (o.flat === 'top') els.push(...(p.py ? [poly('sq', sq.map(g), { pen: 'k', fill: 0.05, w: 2.2 }), ...sq.map((q, i) => seg(`sd${i}`, g(q), g([0, 0]), { pen: 'g', w: 1.5 }))] : [circ('ci', g([0, 0]), r, { pen: 'k', fill: 0.05, w: 2.2 })]));
  else els.push(...(p.py ? plainEls('s', { v: [...sq.map((q): P3 => [q[0], q[1], 0]), [0, 0, h]], f: [[3, 2, 1, 0], [0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]] }, { fill: 0.05 }, c) : rotEls('s', { parts: [{ r0: r, z0: 0, r1: 0, z1: h }] }, pitch)));
  const O: P3 = [0, 0, h],
    Hh: P3 = [0, 0, 0],
    A: P3 = [r, 0, 0];
  const pn = o.pens ?? {};
  const A2 = p.py ? 'M' : 'A';
  if (o.flat !== 'top') {
    els.push(seg('oh', v(O), v(Hh), { pen: pn.h ?? 'g', w: pn.h ? 3.4 : 1.8, dash: !pn.h }), seg('ha', v(Hh), v(A), { pen: pn.r ?? 'g', w: pn.r ? 3.4 : 1.8, dash: !pn.r }), seg('oa', v(O), v(A), { pen: pn.l ?? 'k', w: pn.l ? 3.4 : 2 }));
    const sz = 0.24;
    els.push(poly('ra', [v([sz, 0, 0]), v([sz, 0, sz]), v([0, 0, sz])], { open: true, pen: pn.h ?? 'g', w: 1.6 }));
    els.push(dotp('dh', v(Hh), { r: 3 }), txt('no', v(O), 'O', { dy: -12, size: 14 }), txt('nh', v(Hh), 'H', { dx: -9, dy: 11, size: 14 }), txt('na', v(A), A2, p.py && !o.flat ? { dx: 2, dy: 15, size: 14 } : { dx: 11, dy: 8, size: 14 }));
    if (!o.flat) els.push(txt('th', v([0, 0, h * 0.45]), cm(p.h), { dx: -6, anchor: 'r', size: 15, pen: pn.h ?? 'k', box: true }), txt('tr', v([r / 2, 0, 0]), cm(p.r), { ...(!p.py && h / r < 1.15 ? { dy: 12, dx: 2, box: true } : { dy: -10, dx: 9 }), size: 15, pen: pn.r ?? 'k' }), txt('tl', v([r * 0.5, 0, h * 0.5]), cm(p.l), { dx: 9, dy: -7, anchor: 'l', size: 15, pen: pn.l ?? 'k' }));
  } else els.push(dotp('dh', g([0, 0]), { r: 3 }), ...(p.py ? [] : [seg('ha', g([0, 0]), g([r, 0]), { pen: 'b', w: 3 })]));
  if (o.flat === 'front' && o.ans) {
    if (p.q === 'fw') els.push(dim('an', [-r, 0], [r, 0], o.ans, { pen: 'b', off: -30 }));
    if (p.q === 'fs') els.push(seg('ob', [0, h], [-r, 0], { pen: 'd', w: 3.4 }), txt('an', [r * 0.5, h * 0.5], o.ans, { dx: 9, dy: -7, anchor: 'l', size: 16, pen: 'd', bold: true }), txt('an2', [-r * 0.5, h * 0.5], o.ans, { dx: -9, dy: -7, anchor: 'r', size: 16, pen: 'd', bold: true }));
    if (p.q === 'h') els.push(txt('an', [0, h * 0.4], o.ans, { dx: -6, anchor: 'r', size: 16, pen: 'c', bold: true }));
  }
  if (o.flat === 'top' && o.ans) els.push(p.py ? dim('an', g(sq[0]), g(sq[1]), o.ans, { pen: 'b', off: -16 }) : txt('an', g([r / 2, 0]), o.ans, { dy: -12, size: 16, pen: 'b', bold: true }));
  return put(fit, els, o.alt ?? `${p.py ? '正四角錐' : '円錐'}の見取図。頂点 O、底面の中心 H、${p.py ? '底面の辺の中点 M' : '底面の円周の上の点 A'}`);
}
const high: Sub<HP> = {
  kind: {
    k: 'high',
    name: '高さと投影図の長さ',
    group: '投影図',
    sub: '高さはどこ？ 投影図に出る長さは？',
    form: '{a}\nHA（HM）＝{0} cm、OH＝{1} cm\nOA（OM）＝{2} cm\n{b}は？',
    f: [lenField('HA（HM）'), lenField('OH'), lenField('OA（OM）')],
    o: [opt('立体', { cone: '円錐', pyr: '正四角錐' }), opt('求めるもの', HQ)],
    ex: [vals('high', [3, 4, 5], ['cone', 'h']), vals('high', [5, 12, 13], ['cone', 'fw']), vals('high', [3, 4, 5], ['pyr', 'fs']), vals('high', [6, 8, 10], ['cone', 'pr'])],
    note: 'O は頂点、H は底面の中心。A は底面の円周の上の点、M は底面の辺の中点',
  },
  read(v) {
    const py = rOpt(v, 0, ['cone', 'pyr']) === 'pyr',
      a = py ? 'M' : 'A';
    const r = rLen(v, 0, `H${a}`),
      h = rLen(v, 1, 'OH'),
      l = rLen(v, 2, `O${a}`);
    const L = Math.hypot(num(r), num(h));
    if (num(l) <= Math.max(num(r), num(h))) throw new UserError(`O${a} は、ななめの長さなので、OH や H${a} より長くなります。3つの長さを、たしかめてください`);
    if (Math.abs(L - num(l)) > 0.11) throw new UserError(`H${a}＝${n$(r)} cm、OH＝${n$(h)} cm のとき、O${a} は ${Math.abs(L * 10 - Math.round(L * 10)) < 1e-9 ? '' : 'およそ '}${Math.round(L * 10) / 10} cm になります。O${a} の長さを、たしかめてください`);
    return { py, r, h, l, q: rOpt(v, 1, ['h', 'fw', 'fs', 'pr']) };
  },
  fig: (p) => highFig(p, 18),
  text: (p) => `${p.py ? '正四角錐' : '円錐'}の、${hq(p)}`,
  ask: (p) => ({ text: `図の${p.py ? '正四角錐（$H$ は底面の正方形の中心、$M$ は辺の中点）' : '円錐（$H$ は底面の円の中心）'}で、$${p.py ? 'HM' : 'HA'}=${cm(p.r)}$、$OH=${cm(p.h)}$、$${p.py ? 'OM' : 'OA'}=${cm(p.l)}$。\n**${hq(p)}**は何 cm？` }),
  start: (p) => `${hq(p)}を求める`,
  solve(p) {
    const st = steps(),
      A = p.py ? 'M' : 'A',
      N = p.py ? '正四角錐' : '円錐',
      D = two(p.r);
    const lens: [string, Rat][] = [
      ['OH', p.h],
      [`O${A}`, p.l],
      [`H${A}`, p.r],
    ];
    st.start([], { label: '問題の図', goal: this.start(p), desc: `頂点 $O$、底面の中心 $H$、${p.py ? '底面の辺の中点 $M$' : '底面の円周の上の点 $A$'}。3つの長さが分かっている`, fig: highFig(p, 18) });
    st.add(eq('"底面に垂直な線分"', '#c{OH}'), {
      label: '高さをさがす',
      goal: '底面に垂直な線分（高さ）を見つける',
      desc: `$#c{OH}$ は底面と $90°$。$O${A}$ は**ななめ**だから、高さではない`,
      fig: highFig(p, 18, { pens: { h: 'c' }, alt: `高さ OH に色をつけた${N}の図` }),
      quiz: choose(`この${N}の**高さ**を表す線分は？`, '$OH$', [[`$O${A}$`, `それは、ななめの線分だよ${p.py ? '' : '（母線）'}。底面と $90°$ になっているかな？`], [`$H${A}$`, 'それは、底面の上の線分だよ']]),
      why: why('なぜ、ななめの長さは高さではないの？', '高さは、頂点と底面との**距離**。底面に**垂直**に下ろした、いちばん短い線分の長さ。', [{ fig: highFig(p, 18, { pens: { h: 'c', l: 'e' } }), note: `#c{緑}の $OH$ は、まっすぐ。#e{赤}の $O${A}$ はななめなので、もっと長い` }, { text: '身長をはかるときも、体をまっすぐにして、床に垂直にはかる。ななめにはかると、長くなってしまう。' }], p.py ? '側面の三角形の高さ $OM$ を、立体の高さとまちがえない。' : '母線の長さを、円錐の高さとまちがえない。'),
    });
    if (p.q === 'h') {
      st.add(eq('OH', `#c{${cm(p.h)}}`), {
        label: '長さを読む',
        goal: '高さを答える',
        desc: `$OH=${cm(p.h)}$ だから、高さは $${cm(p.h)}$`,
        fig: highFig(p, 0, { flat: 'front', pens: { h: 'c' }, ans: cm(p.h), alt: '真正面から見て、高さをたしかめた図' }),
        quiz: chooseVal(`${N}の高さは？`, `$${cm(p.h)}$`, lens.slice(1).map(([n, q]) => [`$${cm(q)}$`, `それは $${n}$ の長さだよ。底面に垂直なのは、どれだったかな？`] as Pair)),
        why: why('高さは、投影図のどこに出る？', '真正面から見た**立面図**に、そのままの長さで表れる。奥へたおれて見えることがないから。', [{ fig: highFig(p, 0, { flat: 'front', pens: { h: 'c' }, ans: cm(p.h) }), note: '立面図の三角形の高さが、立体の高さ' }]),
      });
      return st.done({ answer: `$${cm(p.h)}$`, check: `高さ $${cm(p.h)}$ は、ななめの $O${A}=${cm(p.l)}$ より短い。垂直な線分が、いちばん短いので合っている`, doneGoal: '高さが分かった' });
    }
    const top = p.q === 'pr';
    st.add(say(top ? `真上から見る → ${p.py ? '正方形' : '円'}` : '真正面から見る → 二等辺三角形'), {
      label: top ? '平面図を考える' : '立面図を考える',
      goal: top ? '真上から見た形を考える' : '真正面から見た形を考える',
      desc: top ? `平面図は、底面と同じ形。${p.py ? '1辺は、$HM$ の2つ分' : '$HA$ が、そのまま円の半径'}` : `立面図は、底辺が底面の${p.py ? 'はば' : '直径'}、高さが $OH$ の二等辺三角形`,
      fig: highFig(p, top ? 90 : 0, { flat: top ? 'top' : 'front', alt: top ? '真上から見た図' : '真正面から見た図' }),
      quiz: choose(top ? '平面図は、どんな形？' : '立面図は、どんな形？', top ? (p.py ? '正方形' : '円') : '二等辺三角形', top ? [['二等辺三角形', 'それは、真正面から見た形だよ'], [p.py ? '円' : '半円', '底面の形を思い出そう']] : [[p.py ? '正方形' : '円', 'それは、真上から見た形だよ'], ['長方形', '上は、1点に集まっているよ']]),
      why: whyProj(p.py ? pyrP(4) : coneP),
    });
    const ans = p.q === 'fw' || (top && p.py) ? D : p.q === 'fs' ? p.l : p.r;
    const dbl = ans === D;
    st.add(eq(p.q === 'fs' ? '"等しい辺"' : p.q === 'fw' ? '"底辺"' : p.py ? '"1辺"' : '"半径"', dbl ? `${n$(p.r)}×2=#b{${cm(D)}}` : `${p.q === 'fs' ? `O${A}=#d{` : `HA=#b{`}${cm(ans)}}`), {
      label: '長さをうつす',
      goal: '立体のどの長さが表れるかを考える',
      desc: p.q === 'fs' ? `$O${A}$ は、奥にも手前にもかたむいていない。だから真正面から見ると、本当の長さ $${cm(p.l)}$ で表れる` : dbl ? `$H$ の右と左に、$${cm(p.r)}$ が1つずつ。合わせて $${cm(D)}$` : `$HA$ は底面の半径。真上から見ると、そのままの長さ`,
      fig: highFig(p, top ? 90 : 0, { flat: top ? 'top' : 'front', ans: cm(ans), pens: p.q === 'fs' ? { l: 'd' } : {}, alt: `${hq(p)}が ${n$(ans)} cm と分かった図` }),
      quiz: chooseVal(`${hq(p)}は？`, `$${cm(ans)}$`, [dbl && [`$${cm(p.r)}$`, '$H$ の反対がわにも、同じ長さがあるよ'], p.q === 'fs' && [`$${cm(p.h)}$`, 'それは、三角形の高さだよ。ななめの辺の長さは？'], !dbl && [`$${cm(D)}$`, p.q === 'fs' ? 'それは、底辺の長さだよ' : 'それは直径だよ。聞かれているのは半径'], [`$${cm(p.l)}$`, `それは $O${A}$ の長さだよ`], [`$${cm(p.h)}$`, 'それは、立体の高さだよ']]),
      why: why('投影図の長さは、いつも本当の長さ？', '見ている向きに**垂直な面の上**にある線分だけが、本当の長さで表れる。奥へのびる線分は、短く見える。', [{ text: 'えんぴつを目の前で横に持つと、本当の長さに見える。先を自分のほうに向けると、短く見える。' }, ...(p.py ? [{ text: '正四角錐の側面の辺（頂点と、底面のかどを結ぶ辺）は、奥へかたむいている。だから、立面図には本当の長さが出ない。' }] : [])]),
    });
    return st.done({ answer: `$${cm(ans)}$`, check: p.q === 'fs' ? `ななめの辺 $${cm(p.l)}$ は、高さ $${cm(p.h)}$ より長い。図の形と合う` : dbl ? `半分にすると $${cm(p.r)}$。$H${A}$ の長さにもどる` : `直径は $${cm(D)}$。立面図の底辺も、同じ長さになる`, doneGoal: '投影図に表れる長さが分かった' });
  },
  make(t) {
    const [a, b, c] = t.pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15], [8, 15, 17], [4, 3, 5], [8, 6, 10], [1.5, 2, 2.5], [2.5, 6, 6.5], [4.5, 6, 7.5], [7, 24, 25]] as const);
    return vals('high', [String(a), String(b), String(c)], [t.pick(['cone', 'pyr']), t.pick(['h', 'h', 'fw', 'fs', 'pr'])]);
  },
};

export const LV3 = { move, rev, ball, revx, revr, proj, projr, high };
export { specOf, revFig, projBody, FRONT, TOP, NOTMOVE };
export type { Spec, Shot };
