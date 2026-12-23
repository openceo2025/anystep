/* レベル2 直線と平面：
 *   plane 平面が1つに決まる条件　　pair 2つの辺の位置関係　　edge 平行・垂直・ねじれの辺を全部
 *   diag 対角線とねじれの位置にある辺　　lface 辺と面　　face 面と、面・辺　　dist 点と平面の距離　　truth 「〜ならば〜」は正しいか */
import { UserError } from '../../core/step.ts';
import { ang } from '../../figure/scene.ts';
import { far3, prism, rect } from '../../figure/solid.ts';
import { RAD } from '../../figure/geom.ts';
import { choose, quiz, steps, tsu, why, type Ng as Pair } from '../../kit/build.ts';
import { ctr, eq, say } from '../../kit/line.ts';
import type { Quiz, Why } from '../../kit/theme.ts';
import { chooseVal } from '../../kit/value.ts';
import { rOpt, vals, type Vals } from '../../kit/vals.ts';
import type { Tools } from '../../kit/rng.ts';
import { C, M, clamp, cm, lenField, letters, listJ, listM, n$, num, opt, rLen, rLet, type Sub } from './base.ts';
import { BODY, allEdges, allFaces, angleKnown, bodyOf, eName, edgeOf, fName, faceOf, meetAt, needAngle, rel, relF, relFF, type Body, type Edge } from './bodies.ts';
import { bodyEls, bodyFig, bodyFit, cen3, dotp, fitPts, poly, put, seg, sway, txt, view3, type Cam, type El, type Fit, type Hi, type P2, type P3, type Pen, type Scene, type Shot } from './figs.ts';
import type { Rat } from '../../core/rational.ts';

const BOD = Object.fromEntries(Object.values(BODY).map((b) => [b.k, b.name]));
const bodyOpt = opt('立体', BOD);
/** 頂点をえらぶ前でも、名前の入った立体を見せる */
const blank = (v: Vals): Scene | null => {
  const b = BODY[v.o[0] as 'box'];
  return b ? bodyFig(b, bodyFit(b), {}, `${b.name}の見取図`) : null;
};
const penE = (es: readonly string[], p: Pen): Record<string, Pen> => Object.fromEntries(es.map((e) => [e, p]));

/* ---- 共通の「なぜ？」 ---- */

/** 見る向きで、交わって見えたり、はなれて見えたりする2直線 */
function skewView(yaw: number, pitch: number, alt: string): Scene {
  const c: Cam = { yaw, pitch };
  const v = (p: P3): P2 => view3(p, c);
  const f = fitPts([[-3, -1.7], [3, 1.9]], 160, [12, 14, 12, 14]);
  return put(f, [seg('a', v([-2.2, 0, -0.9]), v([2.2, 0, -0.9]), { pen: 'a', w: 3.4 }), seg('b', v([0, -2.2, 0.9]), v([0, 2.2, 0.9]), { pen: 'e', w: 3.4 }), seg('h', v([0, 0, -0.9]), v([0, 0, 0.9]), { pen: 'g', dash: true, w: 1.6 })], alt);
}
export const whySkew: Why = why(
  'ねじれの位置って、どういうこと？',
  '**平行でもなく、のばしても交わらない** 2つの直線の位置関係。同じ平面の上にのせることができない。',
  [
    { play: [skewView(40, 66, '上から見ると、2直線が交わって見える'), skewView(40, 40, 'ななめから見た2直線'), skewView(30, 14, '横から見ると、2直線がはなれている')], note: '道路と、その上をまたぐ橋のようなもの。上から見ると交わって見えても、横から見ると**高さがちがう**' },
  ],
  '「はなれている辺」が全部、ねじれの位置ではない。平行な辺や、のばすと交わる辺はちがう。',
);
const whyPar = (b: Body, e: Edge, g: Edge): Why => {
  const fit = bodyFit(b),
    [x, y] = [eName(b, e), eName(b, g)];
  const q = [b.s.v[e[0]], b.s.v[e[1]], b.s.v[g[1]], b.s.v[g[0]]];
  return why('平行かどうかは、どう確かめるの？', '2つの辺が**同じ平面の上**にあって、どこまでのばしても**交わらない**とき、平行。', [{ fig: bodyFig(b, fit, { e: { [x]: 'a', [y]: 'c' }, more: (cam) => [poly('pl', q.map((p) => view3(p, cam)), { pen: 'c', fill: 0.22, line: false })] }, `${x} と ${y} を通る平面に色をつけた図`), note: `${C('a', x)} と ${C('c', y)} を結ぶと、平らな四角形になる` }]);
};
const whyExt = (b: Body, e: Edge, g: Edge): Why => {
  const [x, y] = [eName(b, e), eName(b, g)],
    fit = bodyFit(b, [meetAt(b.s, e, g)]);
  return why('はなれた辺でも「交わる」なの？', '位置関係を調べるときは、辺を**まっすぐのばした直線**で考える。のばして交われば、ねじれの位置ではない。', [{ fig: bodyFig(b, fit, { e: { [x]: 'a', [y]: 'b' }, ext: [[e, g, 'b']] }, `${x} と ${y} をのばすと交わる図`), note: `${C('a', x)} と ${C('b', y)} を、点線のようにのばすと1点で交わる` }], '同じ面の上にある2つの辺は、平行か、のばすと交わるかの、どちらか。');
};
/** 直角かどうか、その面だけを正面から見る */
const whyPerp = (b: Body, e: Edge, g: Edge): Why => {
  const [x, y] = [eName(b, e), eName(b, g)];
  const box = ['cube', 'box'].includes(b.k);
  const up = e[1] - e[0] === b.s.v.length / 2 || g[1] - g[0] === b.s.v.length / 2;
  return why('垂直かどうかは、どう分かるの？', box ? '直方体と立方体の面は、どれも**長方形（正方形）**。だから、となりあう辺は全部垂直に交わる。' : up ? '角柱の側面は**長方形**。だから、たての辺と底面の辺は垂直に交わる。' : '2つの辺がのっている面の**形**を見る。その角が $90°$ かどうかで決まる。', [{ fig: bodyFig(b, bodyFit(b), { e: { [x]: 'a', [y]: 'b' }, ra: raOf(b, e, g) }, `${x} と ${y} が垂直に交わる図`), note: '見取図では、直角が $90°$ に見えないことがある。見た目ではなく、**面の形**で考えよう' }], '見取図で直角に見えるかどうかで、決めない。');
};
/** 2つの辺の、交わる頂点での直角の印 */
function raOf(b: Body, e: Edge, g: Edge): Hi['ra'] {
  const c = e.find((x) => g.includes(x));
  if (c === undefined) return [];
  return [[b.names[c], b.names[e[0] === c ? e[1] : e[0]], b.names[g[0] === c ? g[1] : g[0]]]];
}

/* ======== pair：2つの辺の位置関係 ======== */

interface P2E {
  b: Body;
  e: Edge;
  g: Edge;
}
const LLNAME = { par: '平行', perp: '垂直に交わる', meet: '交わる（垂直ではない）', ext: '交わる（のばすと交わる）', skew: 'ねじれの位置', same: '' };
const pickBody = (t: Tools, w: readonly string[]): Body => bodyOf(t.pick(w));
const pair: Sub<P2E> = {
  kind: {
    k: 'pair',
    name: '2つの辺の関係',
    group: '直線と直線',
    sub: '平行・交わる・ねじれのどれか',
    form: '{a}の\n辺 {b}{c} と 辺 {d}{e} の\n位置関係は？',
    f: [],
    o: [bodyOpt, ...['1つめの辺のはし', '1つめの辺のもう1つのはし', '2つめの辺のはし', '2つめの辺のもう1つのはし'].map((n) => letters(n, 'L', true))],
    ex: [vals('pair', [], ['box', 'a', 'b', 'c', 'g']), vals('pair', [], ['tri', 'a', 'b', 'd', 'e']), vals('pair', [], ['trap', 'a', 'b', 'c', 'd']), vals('pair', [], ['pyr', 'o', 'a', 'b', 'c'])],
    note: '頂点の名前は、図を見てえらぶ',
  },
  read(v) {
    const b = bodyOf(v.o[0]);
    const e = edgeOf(b, rLet(v, 1), rLet(v, 2)),
      g = edgeOf(b, rLet(v, 3), rLet(v, 4));
    if (rel(b.s, e, g) === 'same') throw new UserError('同じ辺が2回えらばれています。ちがう辺をえらんでください');
    return { b, e, g };
  },
  blank,
  fig: (p) => bodyFig(p.b, pairFit(p), { e: { [eName(p.b, p.e)]: 'a', [eName(p.b, p.g)]: 'e' } }, `${p.b.name}の見取図。辺 ${eName(p.b, p.e)} と辺 ${eName(p.b, p.g)} に色がついている`),
  text: (p) => `${p.b.name}の辺 ${eName(p.b, p.e)} と辺 ${eName(p.b, p.g)} の位置関係`,
  ask: (p) => ({ text: `図は${p.b.note}。辺 ${C('a', eName(p.b, p.e))} と 辺 ${C('e', eName(p.b, p.g))} の位置関係は？\n（辺は、まっすぐのばして考える）` }),
  start: (p) => `辺 ${eName(p.b, p.e)} と辺 ${eName(p.b, p.g)} の位置関係を調べる`,
  solve(p) {
    const { b, e, g } = p,
      [x, y] = [eName(b, e), eName(b, g)],
      r = rel(b.s, e, g),
      open = r === 'meet' && !angleKnown(b, e, g),
      fit = pairFit(p),
      st = steps();
    const base: Hi = { e: { [x]: 'a', [y]: 'e' } },
      alt = this.fig(p).alt,
      fig = (h: Hi, a: string = alt): Scene => bodyFig(b, fit, { ...base, ...h }, a);
    const X = C('a', x),
      Y = C('e', y);
    st.start([], { label: '問題の図', goal: this.start(p), desc: `辺 ${X} と辺 ${Y} に色をつけた。図を動かして、立体の形をつかもう`, ...sway(b, fit, base, alt) });
    const cross = r === 'perp' || r === 'meet' || r === 'ext';
    const mp = cross ? meetAt(b.s, e, g) : null;
    const shared = e.find((i) => g.includes(i));
    st.add(say(cross ? (r === 'ext' ? 'のばすと、1点で**交わる**' : `頂点 $${b.names[shared!]}$ で**交わる**`) : 'のばしても、**交わらない**'), {
      label: '交わるか調べる',
      goal: '2つの辺をのばして、交わるかを調べる',
      desc: r === 'ext' ? `${X} と ${Y} は、図の中でははなれている。でも、同じ面の上にあって、のばすと1点で交わる` : cross ? `${X} と ${Y} は、頂点 $${b.names[shared!]}$ をいっしょに使っている` : `${X} と ${Y} を、どちらへのばしても出あわない`,
      fig: fig(r === 'ext' ? { ext: [[e, g, 'e']] } : mp ? { v: { [b.names[shared!]]: 'b' } } : {}, cross ? '2つの辺が交わる点に印をつけた図' : '交わらない2つの辺の図'),
      quiz: quiz('2つの辺をまっすぐのばすと、交わる？', cross ? '交わる' : '交わらない', [[cross ? '交わらない' : '交わる', cross ? (r === 'ext' ? '2つの辺は、同じ面の上にあるよ。のばした先を想像してみよう' : '2つの辺の名前に、同じ文字がないかな？') : '図では近くに見えても、奥と手前、上と下にはなれていないかな？']]),
      why: r === 'ext' ? whyExt(b, e, g) : why('辺の名前だけで、交わるか分かる？', '名前に**同じ文字**があれば、その頂点で交わる。無いときは、のばして考える。', [{ text: `${M(x)} と ${M(y)} では、${cross ? `$${b.names[shared!]}$ が同じ。だから、点 $${b.names[shared!]}$ で交わる` : '同じ文字がない。だから、のばすとどうなるかを図で見る'}` }, { fig: fig({ v: Object.fromEntries([...x, ...y].map((c) => [c, x.includes(c) && y.includes(c) ? 'b' : x.includes(c) ? 'a' : 'e'])) as Record<string, Pen> }, '2つの辺の、はしの頂点に印をつけた図') }]),
    });
    if (cross && r !== 'ext') {
      st.add(say(open ? '交わる角の大きさは**決まらない**' : r === 'perp' ? '交わる角は $90°$ → **垂直**' : '交わる角は $90°$ では**ない**'), {
        label: '角度を調べる',
        goal: '交わる角が 90° かを、面の形で調べる',
        desc: open ? `${b.name}というだけでは、${X} と ${Y} の間の角の大きさは分からない。見取図の見た目で決めてはいけない` : r === 'perp' ? `${X} と ${Y} がのっている面は${b.k === 'cube' ? '正方形' : g[1] - g[0] === b.s.v.length / 2 || e[1] - e[0] === b.s.v.length / 2 || b.k === 'box' ? '長方形' : b.k === 'rtri' ? '直角三角形' : '正方形'}。その角だから $90°$` : `${X} と ${Y} がのっている面の角は、$90°$ ではない`,
        fig: fig({ v: { [b.names[shared!]]: 'b' }, ...(r === 'perp' ? { ra: raOf(b, e, g) } : {}) }, '交わる角を調べた図'),
        quiz: open ? quiz('2つの辺の交わる角は、$90°$？', 'これだけでは決まらない', [['$90°$ になる', '直角になると分かる手がかりは、問題の中にあるかな？'], ['$90°$ ではない', '見た目だけで決めていないかな？ 高さや辺の長さは、書かれていないよ']]) : quiz('2つの辺の交わる角は、$90°$？', r === 'perp' ? '$90°$ になる' : '$90°$ ではない', [[r === 'perp' ? '$90°$ ではない' : '$90°$ になる', '見取図の見た目ではなく、面の形で考えよう。その面は、長方形？ 三角形？']]),
        why: open ? whyOpen(b, e, g) : whyPerp2(b, e, g, r === 'perp'),
      });
    } else if (!cross) {
      const pl = r === 'par' ? [b.s.v[e[0]], b.s.v[e[1]], b.s.v[g[1]], b.s.v[g[0]]] : null;
      const ff = r === 'skew' ? b.s.f.findIndex((f) => e.every((i) => f.includes(i))) : -1;
      if (pl) {
        /* 四角形がねじれないように、向きをそろえる */
        const d1 = pl[1].map((v, i) => v - pl[0][i]),
          d2 = pl[2].map((v, i) => v - pl[3][i]);
        if (d1.reduce((s, v, i) => s + v * d2[i], 0) < 0) [pl[2], pl[3]] = [pl[3], pl[2]];
      }
      st.add(say(r === 'par' ? '**同じ平面**の上にある' : '**同じ平面**の上には、のらない'), {
        label: '同じ平面か調べる',
        goal: '2つの辺が、同じ平面の上にあるかを調べる',
        desc: r === 'par' ? `${X} と ${Y} の両はしを結ぶと、平らな四角形になる` : `${X} がのっている面から、${Y} は**つき出している**。1まいの板には、のせられない`,
        fig: r === 'par' ? fig({ more: (cam) => [poly('pl', pl!.map((q) => view3(q, cam)), { pen: 'c', fill: 0.24, line: false, enter: 'fade' })] }, '2つの辺を通る平面に色をつけた図') : fig({ f: { [fName(b, ff)]: 'a' } }, `辺 ${x} がのっている面に色をつけた図`),
        quiz: quiz('2つの辺を、1まいの平らな板にのせられる？', r === 'par' ? 'のせられる' : 'のせられない', [[r === 'par' ? 'のせられない' : 'のせられる', r === 'par' ? '向きをくらべよう。同じ向きなら、間に板をはれるよ' : '向きがちがっていて、交わってもいないよ。板を曲げないと、のらないかも']]),
        why: r === 'par' ? whyPar(b, e, g) : whySkew,
      });
    }
    const ans = open ? '交わる' : LLNAME[r];
    const says: Record<string, string> = { 平行: '平行な2つの辺は、同じ向き。向きをくらべよう', 垂直に交わる: '交わる点と、そこの角度を見よう', ねじれの位置: 'ねじれの位置は、交わらず、平行でもないとき', '交わる（垂直ではない）': '交わる点と、そこの角度を見よう', '交わる（のばすと交わる）': '交わる点が、本当にあるかな？' };
    const sk = r === 'skew' ? sway(b, fit, { ...base, hot: [x, y] }, `ねじれの位置にある、辺 ${x} と辺 ${y}`, 40, 3400) : null;
    st.add(say(`${X} と ${Y} は**${ans}**`), {
      label: '関係を答える',
      goal: '調べたことから、位置関係を決める',
      desc: r === 'skew' ? '平行でもなく、交わりもしない。立体を回して見ると、よく分かる' : r === 'par' ? '同じ平面の上にあって、交わらない。だから平行' : r === 'ext' ? '見た目がはなれていても、のばすと交わる。ねじれの位置ではない' : open ? '1つの点で交わることは、はっきりしている。角の大きさは決まらないので、「交わる」と答える' : '交わる点と角度から、関係が決まった',
      ...(sk ?? { fig: fig(r === 'perp' ? { ra: raOf(b, e, g) } : r === 'ext' ? { ext: [[e, g, 'e']] } : {}) }),
      quiz: choose('2つの辺の位置関係は？', ans, (r === 'ext' || open ? ['ねじれの位置', '平行'] : ['ねじれの位置', '平行', '垂直に交わる', '交わる（垂直ではない）']).map((a) => [a, says[a]] as Pair)),
      why: r === 'skew' ? why('2直線の関係は、全部で何通り？', '**交わる・平行・ねじれの位置**の3通り。交わるか、同じ平面の上にあるか、の2つを調べれば決まる。', [{ lines: [ctr('"交わる" → "同じ平面の上"'), ctr('"平行" → "同じ平面の上"'), ctr('"ねじれの位置" → "同じ平面の上にない"')] }]) : whySkew,
    });
    return st.done({ answer: `**${ans}**`, check: r === 'skew' ? `向きがちがうので平行ではない。同じ頂点もなく、のばしても出あわない` : r === 'par' ? `${M(x)} と ${M(y)} は、同じ向きにまっすぐのびている` : r === 'ext' ? '2つの辺は、同じ底面の上にある。平行でない2直線なので、のばすと必ず交わる' : `2つの辺の名前に、どちらも $${b.names[shared!]}$ が入っている`, doneGoal: '2つの辺の関係が分かった' });
  },
  make(t) {
    const b = pickBody(t, ['cube', 'box', 'box', 'tri', 'rtri', 'trap', 'hex', 'pyr', 'tetra']),
      es = allEdges(b),
      e = t.pick(es),
      want = t.pick(['skew', 'skew', 'par', 'perp', 'any', 'ext']);
    const c = es.filter((g) => g !== e && (want === 'any' ? rel(b.s, e, g) !== 'same' : rel(b.s, e, g) === want));
    const g = t.pick(c.length ? c : es.filter((h) => rel(b.s, e, h) !== 'same'));
    return vals('pair', [], [b.k, ...eName(b, e).toLowerCase(), ...eName(b, g).toLowerCase()]);
  },
};
/** 立体の名前だけでは角の大きさが決まらないことを、2つの辺をふくむ三角形だけを取り出して見せる */
const whyOpen = (b: Body, e: Edge, g: Edge): Why => {
  const c = e.find((i) => g.includes(i))!,
    end = (q: Edge): string => b.names[q[0] === c ? q[1] : q[0]],
    [p, q, o] = [end(e), end(g), b.names[c]];
  /* 下の辺の長さは同じで、上の角だけが 60°・90°・115° の三角形 */
  const one = (d: number): Scene => {
    const top: P2 = [0, 1 / Math.tan((d / 2) * RAD)],
      [l, r]: P2[] = [[-1, 0], [1, 0]];
    return put(
      fitPts([[-1.25, -0.25], [1.25, 1.95]], 180, [14, 14, 14, 14]),
      [
        poly('t', [top, l, r], { pen: 'b', fill: 0.12, line: false }),
        seg('b', l, r, { pen: 'g', dash: true }),
        seg('l', top, l, { pen: 'a', w: 3.4 }),
        seg('r', top, r, { pen: 'e', w: 3.4 }),
        ang('an', l, top, r, { pen: 'k', right: d === 90 }),
        txt('nl', l, p, { dx: -13, dy: 10 }),
        txt('nr', r, q, { dx: 13, dy: 10 }),
        txt('no', top, o, { dy: -14 }),
      ],
      `点 ${o} の角が ${d}° の三角形 ${[o, p, q].join('')}`,
    );
  };
  return why('どうして、角の大きさが決まらないの？', `**${b.name}**というだけでは、高さや辺の長さは決まっていない。形がちがえば、角の大きさもちがう。`, [{ play: [60, 90, 115].map(one), note: `点 $${[o, p, q].join('$・$')}$ を結ぶ三角形を取り出した図。どの形も考えられる` }], '見取図の中の角は、見る向きでも変わって見える。直角の印や長さが無いときは、見た目で「垂直」や「垂直ではない」と決めない。');
};
const whyPerp2 = (b: Body, e: Edge, g: Edge, perp: boolean): Why =>
  perp
    ? whyPerp(b, e, g)
    : why('90° でないことは、どう分かるの？', `2つの辺は、${b.k === 'pyr' ? '四角錐の**側面の二等辺三角形**' : 'この立体の**底面**'}にのっている。その面の角が $90°$ ではない。`, [{ fig: bodyFig(b, bodyFit(b), { e: { [eName(b, e)]: 'a', [eName(b, g)]: 'e' }, f: { [fName(b, b.s.f.findIndex((f) => [...e, ...g].every((i) => f.includes(i))))]: 'b' } }, '2つの辺がのっている面に色をつけた図'), note: '色のついた面の形を見よう。長方形なら直角、三角形や六角形なら直角とはかぎらない' }]);
const pairFit = (p: P2E): Fit => bodyFit(p.b, rel(p.b.s, p.e, p.g) === 'ext' ? [meetAt(p.b.s, p.e, p.g)] : []);

/* ======== edge：平行・垂直・ねじれの辺を全部 ======== */

interface E1 {
  b: Body;
  e: Edge;
  d: 'par' | 'perp' | 'skew';
}
const DN = { par: '平行な辺', perp: '垂直に交わる辺', skew: 'ねじれの位置にある辺' };
const DP: Record<E1['d'], Pen> = { par: 'c', perp: 'b', skew: 'e' };
function split(b: Body, e: Edge): Record<'par' | 'perp' | 'meet' | 'ext' | 'skew', Edge[]> {
  const o = { par: [], perp: [], meet: [], ext: [], skew: [] } as Record<'par' | 'perp' | 'meet' | 'ext' | 'skew', Edge[]>;
  for (const g of allEdges(b)) {
    const r = rel(b.s, e, g);
    if (r !== 'same') o[r].push(g);
  }
  return o;
}
/** 辺のならびの、まちがいの選択肢：1つ落とす・よけいなものを入れる */
function edgeNg(b: Body, ok: readonly Edge[], extra: readonly (readonly [readonly Edge[], string])[], drop: string): Pair[] {
  /* 辺は、よぶたびに新しい配列になる。番号の組で見くらべる（同じ物かどうかでくらべると、いつも「ない」になってしまう） */
  const nm = (l: readonly Edge[]): string => listJ(allEdges(b).filter((g) => l.some((h) => h[0] === g[0] && h[1] === g[1])).map((g) => eName(b, g)));
  const out: Pair[] = [];
  for (const [l, s] of extra) if (l.length) out.push([nm([...ok, ...l]), s]);
  if (ok.length > 1) out.push([nm(ok.slice(0, -1)), drop]);
  if (ok.length) for (const [l, s] of extra) if (l.length) out.push([nm(l), s]);
  if (ok.length) out.push(['ない', '図の中を、もう一度さがしてみよう']);
  return out;
}
/* 名前だけで見くらべられるように、辺を同じ物にそろえる */
const canon = (b: Body, l: readonly Edge[]): Edge[] => allEdges(b).filter((g) => l.some((h) => h[0] === g[0] && h[1] === g[1]));
const edgeQ = (b: Body, q: string, ok: readonly Edge[], extra: readonly (readonly [readonly Edge[], string])[], drop: string): Quiz[] => {
  const o = canon(b, ok);
  return choose(q, listJ(o.map((g) => eName(b, g))), edgeNg(b, o, extra, drop).map(([a, s]) => [a, s] as Pair));
};
const edge: Sub<E1> = {
  kind: {
    k: 'edge',
    name: '辺をすべて答える',
    group: '直線と直線',
    sub: '平行・垂直・ねじれの位置の辺',
    form: '{a}で、辺 {b}{c} と\n{d}をすべて',
    f: [],
    o: [bodyOpt, letters('辺のはし', 'L', true), letters('辺のもう1つのはし', 'L', true), opt('さがす辺', DN)],
    ex: [vals('edge', [], ['box', 'a', 'b', 'skew']), vals('edge', [], ['tri', 'a', 'b', 'skew']), vals('edge', [], ['trap', 'a', 'b', 'skew']), vals('edge', [], ['pyr', 'o', 'a', 'skew']), vals('edge', [], ['hex', 'a', 'b', 'par']), vals('edge', [], ['box', 'b', 'f', 'perp'])],
    note: '頂点の名前は、図を見てえらぶ',
  },
  read(v) {
    const b = bodyOf(v.o[0]);
    const e = edgeOf(b, rLet(v, 1), rLet(v, 2)),
      d = rOpt(v, 3, ['par', 'perp', 'skew']);
    /* 正四角錐の頂点 O から出る辺は、向かいの辺と垂直になることもある */
    if (d === 'perp') needAngle(b, eName(b, e).includes('O'));
    return { b, e, d };
  },
  blank,
  fig: (p) => bodyFig(p.b, eFit(p.b, p.e), { e: { [eName(p.b, p.e)]: 'a' } }, `${p.b.name}の見取図。辺 ${eName(p.b, p.e)} に色がついている`),
  text: (p) => `${p.b.name}で、辺 ${eName(p.b, p.e)} と${DN[p.d]}`,
  ask: (p) => ({ text: `図は${p.b.note}。辺 ${C('a', eName(p.b, p.e))} と**${DN[p.d]}**を、すべて答えよう。${split(p.b, p.e).ext.length && p.d === 'skew' ? '\n（辺は、まっすぐのばして考える）' : ''}` }),
  start: (p) => `${DN[p.d]}を、すべて見つける`,
  solve(p) {
    const { b, e, d } = p,
      x = eName(b, e),
      X = C('a', x),
      s = split(b, e),
      fit = eFit(b, e),
      st = steps(),
      all = allEdges(b).length;
    const nm = (l: readonly Edge[]): string[] => l.map((g) => eName(b, g));
    const at: Hi = { e: { [x]: 'a' } };
    const fig = (h: Hi, alt: string): Scene => bodyFig(b, fit, { ...h, e: { ...at.e, ...h.e } }, alt);
    st.start([], { label: '問題の図', goal: this.start(p), desc: `辺 ${X} に色をつけた。ほかの辺を、${X} とくらべていこう`, ...sway(b, fit, at, this.fig(p).alt) });
    const meets = [...s.perp, ...s.meet];
    /* 交わる辺 */
    const doMeet = (quizIt: boolean): void => {
      st.add(eq('"交わる辺"', listM(nm(canon(b, meets)), 'b')), {
        label: '交わる辺を見つける',
        goal: `${x} と、頂点で交わる辺を見つける`,
        desc: `点 $${x[0]}$ と点 $${x[1]}$ から出ている辺をさがす。名前に ${M(x[0])} か ${M(x[1])} が入っている`,
        fig: fig({ e: { ...penE(nm(meets), 'b') }, v: { [x[0]]: 'a', [x[1]]: 'a' } }, `辺 ${x} と交わる辺に色をつけた図`),
        quiz: quizIt ? edgeQ(b, `$${x}$ と、頂点で交わる辺は？`, meets, [[s.par.slice(0, 1), '平行な辺がまざっていないかな？'], [s.skew.slice(0, 1), `$${x[0]}$ か $${x[1]}$ を通っていない辺がまざっているよ`]], '数え落としがあるよ。両はしの頂点から出る辺を、1本ずつたどろう') : [],
        why: meets.length ? why('交わる辺は、どうさがすの？', `辺の**両はしの頂点**から出ている辺を、1本ずつたどる。`, [{ play: [x[0], x[1]].map((c) => fig({ e: penE(nm(meets).filter((n) => n.includes(c)), 'b'), v: { [c]: 'b' } }, `頂点 ${c} から出る辺に色をつけた図`)), note: `まず点 $${x[0]}$ から、つぎに点 $${x[1]}$ から` }]) : whySkew,
      });
    };
    const doExt = (): void => {
      if (!s.ext.length) return;
      st.add(eq('"のばすと交わる辺"', listM(nm(s.ext), 'd')), {
        label: 'のばすと交わる辺',
        goal: 'のばすと交わる辺を、よけておく',
        desc: `同じ面の上にあって平行でない辺は、のばすと交わる。${listJ(nm(s.ext), 'd')} は、ねじれの位置では**ない**`,
        fig: fig({ e: { ...penE(nm(meets), 'b'), ...penE(nm(s.par), 'c'), ...penE(nm(s.ext), 'd') }, ext: s.ext.map((g) => [e, g, 'd'] as const) }, `辺 ${x} と、のばすと交わる辺を、点線でのばした図`),
        quiz: edgeQ(b, `はなれているけれど、のばすと $${x}$ と交わる辺は？`, s.ext, [[s.par.filter((g) => b.s.f.some((f) => [...e, ...g].every((i) => f.includes(i)))).slice(0, 1), '平行な辺は、のばしても交わらないよ'], [s.skew.slice(0, 1), `$${x}$ と同じ面の上にある辺だけが、のばすと交わるよ`]], '同じ面の上の辺を、もう一度見よう'),
        why: whyExt(b, e, s.ext[0]),
      });
    };
    const doPar = (quizIt: boolean): void => {
      st.add(eq('"平行な辺"', listM(nm(s.par), 'c')), {
        label: '平行な辺を見つける',
        goal: `${x} と同じ向きの辺を見つける`,
        desc: s.par.length ? `${X} と同じ向きの辺は ${listJ(nm(s.par), 'c')}` : `${X} と同じ向きの辺は、1つもない`,
        fig: fig({ e: { ...(d === 'par' ? {} : penE(nm(meets), 'b')), ...penE(nm(s.par), 'c') } }, `辺 ${x} と平行な辺に色をつけた図`),
        quiz: quizIt && !s.par.length ? quiz(`$${x}$ と平行な辺は、ある？`, '1本もない', [['ある', `$${x}$ と同じ向きの辺が、見つかるかな？ 1本ずつくらべよう`]]) : quizIt ? edgeQ(b, `$${x}$ と平行な辺は？`, s.par, [[s.ext.slice(0, 1), 'のばすと交わる辺がまざっているよ。向きをくらべよう'], [s.skew.slice(0, 1), '向きがちがう辺がまざっていないかな？'], [meets.slice(0, 1), `$${x}$ と交わる辺は、平行ではないよ`]], '反対側にある、見えにくい辺もさがそう') : [],
        why: s.par.length ? whyPar(b, e, s.par[s.par.length - 1]) : why('平行かどうかは、何を見るの？', '平行な2直線は、**同じ平面の上**にあって、**同じ向き**。どこまでのばしても、間のはばが変わらない。', [{ play: nm([...meets, ...s.skew]).slice(0, 4).map((g) => fig({ e: { [g]: 'd' } }, `辺 ${x} と辺 ${g} をくらべる図`)), note: '1本ずつくらべても、同じ向きの辺が見つからない' }], '見取図では、奥へのびる辺がななめに見える。見た目の長さだけで決めない。'),
      });
    };
    let ans: Edge[];
    if (d === 'par') {
      ans = s.par;
      doPar(true);
      const near = s.par.filter((g) => b.s.f.some((f) => [...e, ...g].every((i) => f.includes(i)))),
        far = s.par.filter((g) => !near.includes(g));
      st.add(say(s.par.length ? `同じ面の上：${listJ(nm(near), 'c')}\nはなれた所：${listJ(nm(far), 'c')}` : '平行な辺は、**ない**'), {
        label: '見落としを調べる',
        goal: '見落としがないかを、確かめる',
        desc: far.length ? `同じ面の上だけでなく、立体の反対側にも ${listJ(nm(far), 'c')} がある` : s.par.length ? 'ほかの辺は、どれも向きがちがう' : 'どの辺も、向きがちがうか、頂点で交わっている',
        ...sway(b, fit, { e: { [x]: 'a', ...penE(nm(s.par), 'c') } }, `辺 ${x} と、平行な辺`),
        why: why('どうすれば、見落とさないの？', `辺の数は、全部で ${all}本。${s.par.length ? '平行な辺は、はなれていても**同じ向き**。' : ''}交わる辺・平行な辺・残りの辺に分けると、数え落とさない。`, [{ lines: [eq('"交わる"', `${meets.length + s.ext.length}"本"`), eq('"平行"', `${s.par.length}"本"`), eq('"ねじれの位置"', `${s.skew.length}"本"`), eq(`${x}"自身"`, '1"本"')], note: `合わせて ${all}本` }]),
      });
    } else if (d === 'perp') {
      ans = s.perp;
      doMeet(true);
      st.add([eq('"垂直に交わる辺"', listM(nm(s.perp), 'b')), ...(s.meet.length ? [eq('"垂直でない辺"', listM(nm(s.meet)))] : [])], {
        label: '角度を調べる',
        goal: '交わる角が 90° のものだけを残す',
        desc: s.meet.length ? (s.perp.length ? `面の形を見る。${listJ(nm(s.meet))} とは、$90°$ で交わらない` : 'どの面でも、交わる角は $90°$ ではない') : '面はどれも長方形（正方形）なので、交わる角は全部 $90°$',
        fig: fig({ e: penE(nm(s.perp), 'b'), ra: s.perp.flatMap((g) => raOf(b, e, g) ?? []) }, `辺 ${x} と垂直に交わる辺に、直角の印をつけた図`),
        quiz: edgeQ(b, `$${x}$ と**垂直に**交わる辺は？`, s.perp, [[s.meet.length ? s.meet : [], '交わる角が $90°$ でない辺があるよ。面の形を見よう'], [s.par.slice(0, 1), '平行な辺がまざっているよ'], [s.skew.slice(0, 1), `$${x}$ と交わっていない辺がまざっているよ`]], '両はしの頂点を、どちらも調べたかな？'),
        why: s.perp.length ? whyPerp(b, e, s.perp[0]) : whyPerp2(b, e, s.meet[0], false),
      });
    } else {
      ans = s.skew;
      doMeet(true);
      doPar(true);
      doExt();
      const w = why('なぜ、残りがねじれの位置なの？', '2つの直線の関係は、**交わる・平行・ねじれの位置**の3つだけ。交わる辺と平行な辺をのぞけば、残りが全部、ねじれの位置。', whySkew.blocks, whySkew.warn);
      st.add(eq('"残りの辺"', listM(nm(s.skew), 'e')), {
        label: '残りがねじれの位置',
        goal: '交わる辺と平行な辺をのぞいて、残りを見る',
        desc: s.skew.length ? `${X} と交わらず、平行でもない辺。立体を動かして見ると、高さや向きがちがう` : '残る辺は、1本もない',
        ...sway(b, fit, { e: { [x]: 'a', ...penE(nm(s.skew), 'e') }, hot: [x] }, `辺 ${x} と、ねじれの位置にある辺`, 36, 3400),
        quiz: edgeQ(b, `$${x}$ と、ねじれの位置にある辺は？`, s.skew, [[s.ext, 'のばすと交わる辺は、ねじれの位置ではないよ'], [s.par.slice(-1), '平行な辺は、ねじれの位置ではないよ'], [meets.slice(-1), `$${x}$ と交わっている辺がまざっているよ`]], '残った辺を、1本ずつ指でなぞって数えよう'),
        why: w,
      });
    }
    const cnt = `交わる ${meets.length + s.ext.length}本、平行 ${s.par.length}本、ねじれの位置 ${s.skew.length}本、${x} 自身が 1本。合わせて ${all}本で、辺の数と合う`;
    return st.done({ answer: ans.length ? listJ(nm(canon(b, ans)), DP[d]) : 'ない', check: cnt, doneGoal: `${DN[d]}が分かった` });
  },
  make(t) {
    const b = pickBody(t, ['cube', 'box', 'box', 'tri', 'tri', 'rtri', 'trap', 'trap', 'hex', 'pyr', 'pyr', 'tetra', 'pent']),
      d = t.pick(b.k === 'pyr' || b.k === 'tetra' ? (['skew'] as const) : (['skew', 'skew', 'par', 'perp'] as const));
    const ok = allEdges(b).filter((e) => split(b, e)[d].length > 0);
    return vals('edge', [], [b.k, ...eName(b, t.pick(ok)).toLowerCase(), d]);
  },
};
const eFit = (b: Body, e: Edge): Fit => bodyFit(b, split(b, e).ext.map((g) => meetAt(b.s, e, g)));

/* ======== diag：対角線とねじれの位置にある辺 ======== */

interface D2 {
  b: Body;
  e: Edge;
  /** 対角線がのっている面。立体の中を通る対角線（AG など）は null */
  on: string | null;
}
/** 対角線を、立体の図に重ねてかく。立体の中や、うらの面を通るときは点線 */
function diagEls(p: D2, pen: Pen): NonNullable<Hi['more']> {
  const [u, w] = [p.b.s.v[p.e[0]], p.b.s.v[p.e[1]]];
  return (cam) => {
    let front = false;
    if (p.on) {
      /* 面のまん中が、立体のまん中より手前なら、見えている面 */
      front = far3(cen3([...p.on].map((c) => p.b.s.v[p.b.names.indexOf(c)])), cam) < far3(cen3(p.b.s.v), cam);
    }
    return [seg('dg', view3(u, cam), view3(w, cam), { pen, w: 3.4, dash: !front })];
  };
}
const diag: Sub<D2> = {
  kind: {
    k: 'diag',
    name: '対角線とねじれ',
    group: '直線と直線',
    sub: '対角線と、ねじれの位置にある辺',
    form: '{a}で、対角線 {b}{c} と\nねじれの位置にある辺をすべて',
    f: [],
    o: [opt('立体', { box: BOD.box, cube: BOD.cube }), letters('対角線のはし', 'L', true), letters('もう1つのはし', 'L', true)],
    ex: [vals('diag', [], ['cube', 'a', 'c']), vals('diag', [], ['box', 'a', 'g']), vals('diag', [], ['cube', 'b', 'g']), vals('diag', [], ['box', 'd', 'e'])],
    note: '対角線は、同じ面のむかいの頂点か、いちばん遠い頂点を結んだ線',
  },
  read(v) {
    const b = bodyOf(rOpt(v, 0, ['box', 'cube'])),
      [x, y] = [rLet(v, 1), rLet(v, 2)];
    const [i, j] = [b.names.indexOf(x), b.names.indexOf(y)];
    if (i < 0 || j < 0) throw new UserError(`${b.name}の頂点は A から H までです。図を見て、えらび直してください`);
    if (i === j) throw new UserError('対角線の両はしは、ちがう頂点をえらんでください');
    if (allEdges(b).some((g) => g.includes(i) && g.includes(j))) throw new UserError(`${x} と ${y} を結ぶ線は、対角線ではなく辺です。辺の問題は「辺をすべて答える」の型で調べられます`);
    const f = allFaces(b).find((k) => b.s.f[k].includes(i) && b.s.f[k].includes(j));
    return { b, e: i < j ? [i, j] : [j, i], on: f === undefined ? null : fName(b, f) };
  },
  blank,
  fig: (p) => bodyFig(p.b, bodyFit(p.b), { more: diagEls(p, 'a') }, `${p.b.name}の見取図。対角線 ${eName(p.b, p.e)} に色がついている`),
  text: (p) => `${p.b.name}で、対角線 ${eName(p.b, p.e)} とねじれの位置にある辺`,
  ask: (p) => ({ text: `図は${p.b.note}。${p.on ? `面 $${p.on}$ の対角線` : '立体の中を通る対角線'} ${C('a', eName(p.b, p.e))} と**ねじれの位置にある辺**を、すべて答えよう。` }),
  start: () => 'ねじれの位置にある辺を、すべて見つける',
  solve(p) {
    const { b, e } = p,
      x = eName(b, e),
      X = C('a', x),
      fit = bodyFit(b),
      st = steps(),
      all = allEdges(b);
    const meet = all.filter((g) => ['perp', 'meet'].includes(rel(b.s, e, g))),
      skew = all.filter((g) => rel(b.s, e, g) === 'skew');
    const nm = (l: readonly Edge[]): string[] => l.map((g) => eName(b, g));
    const hi = (h: Hi = {}): Hi => ({ ...h, more: diagEls(p, 'a') });
    const fig = (h: Hi, alt: string): Scene => bodyFig(b, fit, hi(h), alt);
    st.start([], { label: '問題の図', goal: this.start(p), desc: `対角線 ${X} は、${p.on ? `面 $${p.on}$ の上` : '立体の中'}をななめに通る。12本の辺を、${X} とくらべていこう`, ...sway(b, fit, hi(), this.fig(p).alt) });
    st.add(eq('"交わる辺"', listM(nm(meet), 'b')), {
      label: '交わる辺を見つける',
      goal: `${x} と、頂点で交わる辺を見つける`,
      desc: `点 $${x[0]}$ から3本、点 $${x[1]}$ から3本、辺が出ている`,
      fig: fig({ e: penE(nm(meet), 'b'), v: { [x[0]]: 'a', [x[1]]: 'a' } }, `対角線 ${x} と交わる辺に色をつけた図`),
      quiz: edgeQ(b, `対角線 $${x}$ と、頂点で交わる辺は？`, meet, [[skew.slice(0, 1), `$${x[0]}$ も $${x[1]}$ も通っていない辺がまざっているよ`]], '数え落としがあるよ。両はしの頂点から出る辺を、1本ずつたどろう'),
      why: why('交わる辺は、どうさがすの？', '対角線の**両はしの頂点**から出ている辺を、1本ずつたどる。', [{ play: [x[0], x[1]].map((c) => fig({ e: penE(nm(meet).filter((n) => n.includes(c)), 'b'), v: { [c]: 'b' } }, `頂点 ${c} から出る3本の辺に色をつけた図`)), note: `まず点 $${x[0]}$ から、つぎに点 $${x[1]}$ から` }]),
    });
    /* 3つの向きの辺を、1組ずつ色をつける */
    const dirs = [all[0], all.find((g) => rel(b.s, all[0], g) === 'perp')!, all.find((g) => g[1] - g[0] === 4)!].map((d) => all.filter((g) => ['same', 'par'].includes(rel(b.s, d, g))));
    st.add(eq('"平行な辺"', '"ない"'), {
      label: '平行な辺を調べる',
      goal: `${x} と同じ向きの辺があるかを調べる`,
      desc: `${b.name}の辺の向きは、たて・横・高さの**3つだけ**。対角線はななめなので、どれとも平行でない`,
      fig: fig({ e: { ...penE(nm(dirs[0]), 'c'), ...penE(nm(dirs[1]), 'd'), ...penE(nm(dirs[2]), 'b') } }, '12本の辺を、向きごとに3つの色に分けた図'),
      quiz: quiz(`対角線 $${x}$ と平行な辺は、ある？`, '1本もない', [['ある', '辺の向きは、たて・横・高さの3つだよ。対角線と同じ向きはあるかな？']]),
      why: why('平行な辺は、本当にないの？', '平行な2直線は、**同じ向き**の直線。辺の向きを、1つずつくらべてみよう。', [{ play: dirs.map((d, i) => fig({ e: penE(nm(d), (['c', 'd', 'b'] as const)[i]) }, '同じ向きの4本の辺に色をつけた図')), note: `4本ずつ、3つの向き。どの向きも ${X} とはちがう` }]),
    });
    st.add(eq('"ねじれの位置"', listM(nm(skew), 'e')), {
      label: '残りの辺を答える',
      goal: '交わらず、平行でもない辺を残す',
      desc: `辺は12本。交わる${meet.length}本をのぞいた、残りの${skew.length}本が、ねじれの位置にある`,
      ...sway(b, fit, hi({ e: penE(nm(skew), 'e') }), `対角線 ${x} とねじれの位置にある辺`),
      quiz: edgeQ(b, `対角線 $${x}$ と、**ねじれの位置**にある辺は？`, skew, [[meet.slice(0, 1), `$${x[0]}$ か $${x[1]}$ を通る辺は、対角線と交わっているよ`]], '残りの辺を、もう一度数えよう。反対側の辺もさがそう'),
      why: whySkew,
    });
    return st.done({ answer: listJ(nm(skew), 'e'), check: `交わる辺${meet.length}本、平行な辺0本、ねじれの位置の辺${skew.length}本。合わせて12本で、辺の数と合う`, doneGoal: '対角線とねじれの位置にある辺が分かった' });
  },
  make(t) {
    const k = t.pick(['cube', 'box', 'box']),
      b = bodyOf(k);
    const ds = b.s.v.flatMap((_, i) => b.s.v.flatMap((__, j) => (i < j && !allEdges(b).some((g) => g.includes(i) && g.includes(j)) ? [[i, j]] : [])));
    const [i, j] = t.pick(ds);
    return vals('diag', [], [k, b.names[i].toLowerCase(), b.names[j].toLowerCase()]);
  },
};

/* ======== lface：辺と面 ======== */

const f$ = (b: Body, i: number): string => fName(b, i);
const faceJ = (a: readonly string[], pen?: Pen): string => (a.length ? a.map((s) => `面 ${pen ? C(pen, s) : M(s)}`).join('、') : 'ない');
const penF = (l: readonly string[], p: Pen): Record<string, Pen> => Object.fromEntries(l.map((x) => [x, p]));
const listNg = (all: readonly string[], ok: readonly string[], extra: readonly (readonly [readonly string[], string])[], drop: string, J: (a: readonly string[]) => string): Pair[] => {
  const so = (l: readonly string[]): string[] => all.filter((x) => l.includes(x));
  return [...extra.filter(([l]) => l.length).map(([l, s]): Pair => [J(so([...ok, ...l])), s]), ...(ok.length > 1 ? [[J(ok.slice(0, -1)), drop] as Pair] : []), ...(ok.length ? extra.filter(([l]) => l.length).map(([l, s]): Pair => [J(so(l)), s]) : []), ...(ok.length ? [['ない', '図の中を、もう一度さがしてみよう'] as Pair] : [])];
};
interface L1 {
  b: Body;
  e: Edge;
  d: 'par' | 'perp' | 'in';
}
const LD = { par: '平行な面', perp: '垂直な面', in: 'ふくむ面' };
/** 名前が多いとき（六角柱の側面など）は、4つずつ2行に分ける */
const rows = (name: string, a: readonly string[], pen: Pen): ReturnType<typeof eq>[] => (a.length > 5 ? [eq(name, listM(a.slice(0, 4), pen)), eq('""', listM(a.slice(4), pen))] : [eq(name, listM(a, pen))]);
const whyIn: Why = why('辺をふくむ面は、平行ではないの？', '面の上に**のっている**辺は、面と何か所も（全部の点で）くっついている。平行は「**どこまでのばしても交わらない**」こと。', [{ fig: tableFig('in'), note: '机（面）の上に、ぴったり置いたえんぴつ#a{青}と、宙にうかせて持った#c{緑}。平行なのは#c{緑}' }], 'その辺をふくむ面を、平行な面に入れない。');
/** 机と、えんぴつの図 */
function tableFig(k: 'in' | 'perp' | 'lean'): Scene {
  const c: Cam = { yaw: 28, pitch: 24 };
  const v = (p: P3): P2 => view3(p, c);
  const f = fitPts([[-3.4, -1.7], [3.4, 2.9]], 170, [8, 14, 8, 14]);
  const top = poly('tb', [v([-2.6, -1.8, 0]), v([2.6, -1.8, 0]), v([2.6, 1.8, 0]), v([-2.6, 1.8, 0])], { pen: 'g', fill: 0.18, w: 1.8 });
  if (k === 'in') return put(f, [top, seg('a', v([-1.8, -0.9, 0]), v([1.4, -0.9, 0]), { pen: 'a', w: 4 }), seg('b', v([-1.4, 0.7, 1.5]), v([1.8, 0.7, 1.5]), { pen: 'c', w: 4 }), ...[-1.4, 1.8].map((x, i) => seg(`d${i}`, v([x, 0.7, 1.5]), v([x, 0.7, 0]), { pen: 'g', dash: true, w: 1.4 }))], '机の上に置いたえんぴつと、宙にうかせたえんぴつ');
  const tip: P3 = k === 'perp' ? [0, 0, 2.5] : [0, 1.5, 2];
  return put(f, [top, seg('m', v([-1.9, 0, 0]), v([1.9, 0, 0]), { pen: 'b', w: 2.4 }), seg('n', v([0, -1.5, 0]), v([0, 1.5, 0]), { pen: 'c', w: 2.4 }), seg('l', v([0, 0, 0]), v(tip), { pen: 'a', w: 4 }), dotp('o', v([0, 0, 0]), { r: 4 })], k === 'perp' ? '机にまっすぐ立てたえんぴつ' : '机に、かたむけて立てたえんぴつ');
}
export const whyPlanePerp: Why = why(
  '面に垂直かは、どう確かめるの？',
  '交わる点を通る、面の上の**2本の直線**と垂直なら、その面に垂直。1本だけでは足りない。',
  [{ play: [tableFig('lean'), tableFig('perp'), tableFig('lean')], note: 'かたむいたえんぴつも、#b{横の線}とは $90°$ になれる。#c{もう1本}とも $90°$ なら、まっすぐ立っている' }],
  '面の上の1本の直線に垂直なだけで、面に垂直だと決めない。',
);
const lface: Sub<L1> = {
  kind: {
    k: 'lface',
    name: '辺と面の関係',
    group: '直線と平面',
    sub: '辺に平行な面・垂直な面をすべて',
    form: '{a}で、辺 {b}{c} {d}を\nすべて',
    f: [],
    o: [bodyOpt, letters('辺のはし', 'L', true), letters('辺のもう1つのはし', 'L', true), opt('さがす面', { par: 'に平行な面', perp: 'に垂直な面', in: 'をふくむ面' })],
    ex: [vals('lface', [], ['box', 'a', 'b', 'par']), vals('lface', [], ['box', 'b', 'f', 'perp']), vals('lface', [], ['tri', 'a', 'd', 'par']), vals('lface', [], ['tri', 'c', 'f', 'perp'])],
    note: '頂点の名前は、図を見てえらぶ',
  },
  read(v) {
    const b = bodyOf(v.o[0]);
    const e = edgeOf(b, rLet(v, 1), rLet(v, 2)),
      d = rOpt(v, 3, ['par', 'perp', 'in']);
    if (d === 'perp') needAngle(b, false);
    return { b, e, d };
  },
  blank,
  fig: (p) => bodyFig(p.b, bodyFit(p.b), { e: { [eName(p.b, p.e)]: 'a' } }, `${p.b.name}の見取図。辺 ${eName(p.b, p.e)} に色がついている`),
  text: (p) => `${p.b.name}で、辺 ${eName(p.b, p.e)} ${p.d === 'in' ? 'を' : 'に'}${LD[p.d]}`,
  ask: (p) => ({ text: `図は${p.b.note}。辺 ${C('a', eName(p.b, p.e))} ${p.d === 'in' ? 'を' : 'に'}**${LD[p.d]}**を、すべて答えよう。` }),
  start: (p) => `${LD[p.d]}を、すべて見つける`,
  solve(p) {
    const { b, e, d } = p,
      x = eName(b, e),
      X = C('a', x),
      fit = bodyFit(b),
      st = steps(),
      fs = allFaces(b),
      all = fs.map((i) => f$(b, i));
    const g = { in: [] as string[], par: [] as string[], perp: [] as string[], cross: [] as string[] };
    for (const i of fs) g[relF(b.s, e, i)].push(f$(b, i));
    const hit = [...g.perp, ...g.cross];
    const fig = (h: Hi, alt: string): Scene => bodyFig(b, fit, { ...h, e: { [x]: 'a', ...h.e } }, alt);
    const Q = (q: string, ok: string[], ex: [string[], string][], drop: string): Quiz[] => choose(q, faceJ(ok), listNg(all, ok, ex, drop, faceJ));
    st.start([], { label: '問題の図', goal: this.start(p), desc: `辺 ${X} に色をつけた。面は、全部で ${tsu(all.length)}ある`, ...sway(b, fit, { e: { [x]: 'a' } }, this.fig(p).alt) });
    st.add(eq('"ふくむ面"', listM(g.in, 'd')), {
      label: '辺をふくむ面を見る',
      goal: `${x} がのっている面を見つける`,
      desc: `${X} は、${faceJ(g.in, 'd')} の**ふち**。この2つの面の上にのっている`,
      fig: fig({ f: penF(g.in, 'd') }, `辺 ${x} をふくむ2つの面に色をつけた図`),
      quiz: Q(`$${x}$ が**のっている**面は？`, g.in, [[g.par.slice(0, 1), '辺が、その面の上にのっているかな？'], [hit.slice(0, 1), '辺が、1点だけで面とぶつかっていないかな？']], '1つの辺は、いつも**2つの面**の境目だよ'),
      why: whyIn,
    });
    if (d !== 'in') {
      st.add([eq('"交わる面"', listM(hit, 'b')), ...(d === 'perp' && g.cross.length ? [eq('"垂直な面"', listM(g.perp, 'b'))] : [])], {
        label: d === 'perp' ? '垂直な面を見つける' : '交わる面を見つける',
        goal: d === 'perp' ? `${x} と 90° でぶつかる面を見つける` : `${x} をのばすとぶつかる面を、よけておく`,
        desc: d === 'perp' ? (g.perp.length ? `${X} は、${faceJ(g.perp, 'b')} の上の2本の辺と、どちらも $90°$ で交わる` : `${X} が $90°$ でぶつかる面は、1つもない`) : hit.length ? `${X} をのばすと、${faceJ(hit, 'b')} を通りぬける` : `${X} とぶつかる面はない`,
        fig: fig({ f: penF(d === 'perp' ? g.perp : hit, 'b') }, `辺 ${x} と${d === 'perp' ? '垂直な' : '交わる'}面に色をつけた図`),
        quiz: d === 'perp' ? Q(`$${x}$ に**垂直な**面は？`, g.perp, [[g.in.slice(0, 1), `$${x}$ がのっている面は、垂直ではないよ`], [g.cross.slice(0, 1), 'ぶつかるけれど、$90°$ かな？ 面の上の2本の辺で、確かめよう'], [g.par.slice(0, 1), 'その面とは、ぶつからないよ']], '反対側のはしでも、面とぶつかっていないかな？') : [],
        why: whyPlanePerp,
      });
    }
    if (d === 'par')
      st.add(eq('"残りの面"', listM(g.par, 'c')), {
        label: '残りが平行な面',
        goal: '交わらない面だけを残す',
        desc: g.par.length ? `${X} をどちらへのばしても、${faceJ(g.par, 'c')} とは交わらない` : '残る面はない。どの面とも、のばすと交わる',
        ...sway(b, fit, { e: { [x]: 'a' }, f: penF(g.par, 'c') }, `辺 ${x} と平行な面`),
        quiz: Q(`$${x}$ に**平行な**面は？`, g.par, [[g.in, `$${x}$ がのっている面は、平行に入れないよ`], [g.perp.slice(0, 1), 'その面とは、ぶつかるよ'], [g.cross.slice(0, 1), `$${x}$ をのばすと、その面とぶつかるよ`]], 'はなれた所にある面も、見のがしていないかな？'),
        why: why('直線と平面の関係は、何通り？', '**平面の上にある・1点で交わる・平行**の3通り。平行は、どこまでのばしても交わらないこと。', [{ play: [fig({ f: penF(g.in, 'd') }, '辺をふくむ面'), ...(hit.length ? [fig({ f: penF(hit, 'b') }, '辺と交わる面')] : []), fig({ f: penF(g.par, 'c') }, '辺と平行な面')], note: `#d{ふくむ} → #b{交わる} → #c{平行}` }]),
      });
    else
      st.add(eq('"答え"', listM(g[d], d === 'in' ? 'd' : 'b')), {
        label: '見落としを調べる',
        goal: 'ほかの面が、ちがうことを確かめる',
        desc: d === 'in' ? `残りの面は、${X} と1点でぶつかるか、はなれている` : `残りの面は、${X} がのっているか、${g.cross.length ? 'ななめにぶつかるか、' : ''}はなれている`,
        ...sway(b, fit, { e: { [x]: 'a' }, f: penF(g[d], d === 'in' ? 'd' : 'b') }, `辺 ${x} と、答えの面`),
      });
    const ans = g[d];
    return st.done({ answer: faceJ(ans, d === 'in' ? 'd' : d === 'par' ? 'c' : 'b'), check: `面は、${x} がのっている面 ${g.in.length}、交わる面 ${hit.length}、平行な面 ${g.par.length}。合わせて ${all.length} で、面の数と合う`, doneGoal: `${LD[d]}が分かった` });
  },
  make(t) {
    const b = pickBody(t, ['cube', 'box', 'box', 'tri', 'tri', 'rtri', 'hex', 'trap']),
      d = t.pick(['par', 'par', 'perp', 'perp', 'in'] as const);
    const ok = allEdges(b).filter((e) => d === 'in' || b.s.f.some((_, i) => relF(b.s, e, i) === d));
    return vals('lface', [], [b.k, ...eName(b, t.pick(ok)).toLowerCase(), d]);
  },
};

/* ======== face：面と、面・辺 ======== */

interface F1 {
  b: Body;
  f: number;
  d: 'fpar' | 'fperp' | 'epar' | 'eperp';
}
const FD = { fpar: '平行な面', fperp: '垂直な面', epar: '平行な辺', eperp: '垂直な辺' };
const whyFF: Why = why(
  '2つの面が垂直って、どういうこと？',
  '一方の面が、もう一方の面に**垂直な直線をふくんでいる**とき、2つの面は垂直。',
  [
    {
      play: [30, 60, 90].map((g) => {
        const c: Cam = { yaw: 26, pitch: 22 };
        const v = (p: P3): P2 => view3(p, c);
        const y = Math.cos(g * RAD) * 2.2,
          z = Math.sin(g * RAD) * 2.2;
        return put(fitPts([[-3.2, -1.5], [3.2, 2.7]], 170, [8, 14, 8, 14]), [poly('p', [v([-2, -1.6, 0]), v([2, -1.6, 0]), v([2, 1.9, 0]), v([-2, 1.9, 0])], { pen: 'g', fill: 0.18 }), poly('q', [v([-2, 0, 0]), v([2, 0, 0]), v([2, y, z]), v([-2, y, z])], { pen: 'b', fill: 0.26 }), seg('k', v([-2, 0, 0]), v([2, 0, 0]), { w: 3 })], `2つの面が ${g}° で交わっている図`);
      }),
      note: 'ノートをひらくように、面のひらきぐあいを変える。まっすぐ立ったとき $90°$。2つの面が交わる線を**交線**という',
    },
  ],
);
const face: Sub<F1> = {
  kind: {
    k: 'face',
    name: '面との関係',
    group: '直線と平面',
    sub: '面に平行・垂直な面や辺をすべて',
    form: '{a}で、3点 {b}{c}{d} を通る面に\n{e}をすべて',
    f: [],
    o: [bodyOpt, letters('面の頂点1', 'L', true), letters('面の頂点2', 'L', true), letters('面の頂点3', 'L', true), opt('さがすもの', FD)],
    ex: [vals('face', [], ['box', 'a', 'b', 'c', 'fpar']), vals('face', [], ['box', 'a', 'b', 'c', 'epar']), vals('face', [], ['tri', 'a', 'b', 'c', 'eperp']), vals('face', [], ['tri', 'b', 'c', 'e', 'fperp'])],
    note: '面 ABCD なら、A・B・C のように、面の頂点を3つえらぶ',
  },
  read(v) {
    const b = bodyOf(v.o[0]);
    const f = faceOf(b, [rLet(v, 1), rLet(v, 2), rLet(v, 3)]),
      d = rOpt(v, 4, ['fpar', 'fperp', 'epar', 'eperp']);
    /* 正四角錐の、向かいあう側面どうしは、高さしだいで垂直になることもある */
    if (d === 'fperp' || d === 'eperp') needAngle(b, d === 'fperp' && fName(b, f).includes('O'));
    return { b, f, d };
  },
  blank,
  fig: (p) => bodyFig(p.b, bodyFit(p.b), { f: { [f$(p.b, p.f)]: 'a' } }, `${p.b.name}の見取図。面 ${f$(p.b, p.f)} に色がついている`),
  text: (p) => `${p.b.name}で、面 ${f$(p.b, p.f)} に${FD[p.d]}`,
  ask: (p) => ({ text: `図は${p.b.note}。面 ${C('a', f$(p.b, p.f))} に**${FD[p.d]}**を、すべて答えよう。` }),
  start: (p) => `${FD[p.d]}を、すべて見つける`,
  solve(p) {
    const { b, f, d } = p,
      F = f$(b, f),
      FF = `面 ${C('a', F)}`,
      fit = bodyFit(b),
      st = steps(),
      isF = d === 'fpar' || d === 'fperp';
    const fig = (h: Hi, alt: string): Scene => bodyFig(b, fit, { ...h, f: { [F]: 'a', ...h.f } }, alt);
    st.start([], { label: '問題の図', goal: this.start(p), desc: `${FF} に色をつけた。答えるのは**${isF ? '面' : '辺'}**`, ...sway(b, fit, { f: { [F]: 'a' } }, this.fig(p).alt) });
    if (isF) {
      const g = { par: [] as string[], perp: [] as string[], cross: [] as string[] };
      for (const i of allFaces(b)) {
        const r = relFF(b.s, f, i);
        if (r !== 'same') g[r].push(f$(b, i));
      }
      const all = allFaces(b)
        .map((i) => f$(b, i))
        .filter((x) => x !== F);
      const adj = all.filter((x) => [...x].filter((c) => F.includes(c)).length >= 2),
        off = all.filter((x) => !adj.includes(x));
      const Q = (q: string, ok: string[], ex: [string[], string][], drop: string): Quiz[] => choose(q, faceJ(ok), listNg(all, ok, ex, drop, faceJ));
      st.add(rows('"となりの面"', adj, 'b'), {
        label: 'となりの面を見る',
        goal: `面 ${F} と、辺でつながる面を見つける`,
        desc: `${FF} の、それぞれの辺の先に、となりの面が1つずつある。となりの面とは**交わっている**`,
        fig: fig({ f: penF(adj, 'b') }, `面 ${F} のとなりの面に色をつけた図`),
        quiz: d === 'fpar' ? Q(`面 $${F}$ と、辺でつながっている面は？`, adj, [[off.slice(0, 1), '辺をいっしょに使っていない面がまざっているよ']], '面のまわりの辺を、1本ずつたどろう') : [],
        why: why('となりの面は、いくつあるの？', `面の**辺1本**につき、となりの面が1つ。面 ${M(F)} には辺が ${F.length}本あるので、となりの面も ${tsu(F.length)}。`, [{ play: adj.slice(0, 4).map((x) => fig({ f: { [x]: 'b' } }, `となりの面 ${x}`)), note: '1本ずつ、辺の先の面を見ていく' }]),
      });
      if (d === 'fpar')
        st.add(eq('"交わらない面"', listM(g.par, 'c')), {
          label: '平行な面を見つける',
          goal: 'どこまで広げても交わらない面をさがす',
          desc: g.par.length ? `${FF} と向かい合っていて、広げても交わらないのは ${faceJ(g.par, 'c')}` : off.length ? `${faceJ(off)} は、はなれているけれど、広げると交わる。平行な面はない` : 'どの面とも、辺で交わっている。平行な面はない',
          ...sway(b, fit, { f: { [F]: 'a', ...penF(g.par, 'c') } }, `面 ${F} と平行な面`),
          quiz: Q(`面 $${F}$ に**平行な**面は？`, g.par, [[off.filter((x) => !g.par.includes(x)).slice(0, 1), 'はなれていても、広げると交わる面があるよ'], [adj.slice(0, 1), `面 $${F}$ と、辺で交わっている面がまざっているよ`]], '反対側を見てみよう'),
          why: why('はなれている面は、全部平行？', '平行なのは、どこまで**広げても交わらない**面。角柱の2つの底面は、いつも平行。', [{ fig: fig({ f: penF(g.par, 'c') }, `面 ${F} と、平行な面の図`), note: g.par.length ? '2つの面の間のはばは、どこでも同じ' : 'この面に平行な面は、ない' }]),
        });
      else {
        st.add([...rows('"垂直な面"', g.perp, 'b'), ...(g.cross.length ? [eq('"垂直でない面"', listM(g.cross))] : [])], {
          label: '角度を調べる',
          goal: '面と面のひらきが 90° のものを残す',
          desc: g.cross.length ? (g.perp.length ? `${faceJ(g.perp, 'b')} は、${FF} に垂直な辺をふくんでいる。残りは $90°$ ではない` : 'どの面も、ななめに交わっている。垂直な面はない') : `となりの面は、どれも ${FF} に垂直な辺をふくんでいる`,
          ...sway(b, fit, { f: { [F]: 'a', ...penF(g.perp, 'b') } }, `面 ${F} と垂直な面`),
          quiz: Q(`面 $${F}$ に**垂直な**面は？`, g.perp, [[g.cross, '面と面のひらきが、$90°$ でないものがあるよ'], [g.par, '向かい合う面は、平行だよ']], '面のまわりの辺を、1本ずつたどろう'),
          why: whyFF,
        });
      }
      const ans = d === 'fpar' ? g.par : g.perp;
      return st.done({ answer: faceJ(ans, d === 'fpar' ? 'c' : 'b'), check: `面 ${F} のほかに、面は ${all.length}。平行な面 ${g.par.length}、垂直な面 ${g.perp.length}${g.cross.length ? `、どちらでもない面 ${g.cross.length}` : ''} で、合っている`, doneGoal: `${FD[d]}が分かった` });
    }
    const g = { in: [] as string[], par: [] as string[], perp: [] as string[], cross: [] as string[] };
    const all = allEdges(b).map((e) => eName(b, e));
    for (const e of allEdges(b)) g[relF(b.s, e, f)].push(eName(b, e));
    const Q = (q: string, ok: string[], ex: [string[], string][], drop: string): Quiz[] => choose(q, listJ(ok), listNg(all, ok, ex, drop, listJ));
    const hit = [...g.perp, ...g.cross];
    st.add(eq('"面の上の辺"', listM(g.in, 'd')), {
      label: '面の上の辺をのぞく',
      goal: `面 ${F} の上にある辺を、よけておく`,
      desc: `${FF} のふちの ${g.in.length}本は、面の**上にある**。平行でも垂直でもない`,
      fig: fig({ e: penE(g.in, 'd') }, `面 ${F} の上にある辺に色をつけた図`),
      why: whyIn,
    });
    st.add(eq('"面と交わる辺"', listM(hit, 'b')), {
      label: '交わる辺を見つける',
      goal: '面から、つき出ている辺を見つける',
      desc: hit.length ? `${FF} の頂点から、面の外へ出ている辺${g.cross.length ? 'や、のばすとぶつかる辺' : ''}` : 'つき出ている辺はない',
      fig: fig({ e: penE(hit, 'b') }, `面 ${F} と交わる辺に色をつけた図`),
      quiz: d === 'epar' ? Q(`面 $${F}$ と**交わる**辺は？`, hit, [[g.par.slice(0, 1), 'のばしても、面とぶつからない辺がまざっているよ'], [g.in.slice(0, 1), '面の上にのっている辺がまざっているよ']], '面のそれぞれの頂点から、外へ出る辺をたどろう') : [],
      why: whyPlanePerp,
    });
    if (d === 'epar')
      st.add(eq('"残りの辺"', listM(g.par, 'c')), {
        label: '残りが平行な辺',
        goal: 'のばしても面と交わらない辺を残す',
        desc: g.par.length ? `${listJ(g.par, 'c')} は、どこまでのばしても ${FF} と交わらない` : '残る辺はない',
        ...sway(b, fit, { f: { [F]: 'a' }, e: penE(g.par, 'c') }, `面 ${F} と平行な辺`),
        quiz: Q(`面 $${F}$ に**平行な**辺は？`, g.par, [[g.in.slice(0, 1), '面の上にのっている辺は、平行に入れないよ'], [hit.slice(0, 1), '面とぶつかる辺がまざっているよ']], '反対側の辺を、1本ずつ数えよう'),
        why: why('反対側の辺は、全部平行？', `平行な面の上にある直線は、もとの面と**ぶつからない**。だから、平行な面の上の辺は、全部平行。`, [{ fig: fig({ e: penE(g.par, 'c') }, `面 ${F} と平行な辺に色をつけた図`), note: `面の${g.par.length ? '反対側にある' : '反対側に、平行な'}辺を見よう` }]),
      });
    else
      st.add([eq('"垂直な辺"', listM(g.perp, 'b')), ...(g.cross.length ? [eq('"ななめの辺"', listM(g.cross))] : [])], {
        label: '角度を調べる',
        goal: '面にまっすぐ立っている辺だけを残す',
        desc: g.perp.length ? `${listJ(g.perp, 'b')} は、${FF} の上の2本の辺と、どちらも $90°$ で交わる` : '面にまっすぐ立っている辺は、1本もない',
        ...sway(b, fit, { f: { [F]: 'a' }, e: penE(g.perp, 'b'), ra: footRa(b, f, g.perp) }, `面 ${F} と垂直な辺。直角の印がついている`),
        quiz: Q(`面 $${F}$ に**垂直な**辺は？`, g.perp, [[g.cross, '面に、ななめにぶつかる辺があるよ'], [g.par.slice(0, 1), '面とぶつからない辺がまざっているよ'], [g.in.slice(0, 1), '面の上にのっている辺がまざっているよ']], '面のどの頂点からも、辺が出ていないかな？'),
        why: whyPlanePerp,
      });
    return st.done({ answer: d === 'epar' ? listJ(g.par, 'c') : listJ(g.perp, 'b'), check: `辺は、面の上に ${g.in.length}本、交わる ${hit.length}本、平行 ${g.par.length}本。合わせて ${all.length}本で、辺の数と合う`, doneGoal: `${FD[d]}が分かった` });
  },
  make(t) {
    const b = pickBody(t, ['cube', 'box', 'box', 'tri', 'tri', 'rtri', 'hex', 'trap']),
      d = t.pick(['fpar', 'fperp', 'epar', 'eperp'] as const);
    const ok = allFaces(b).filter((f) => (d[0] === 'f' ? allFaces(b).some((g) => relFF(b.s, f, g) === (d === 'fpar' ? 'par' : 'perp')) : allEdges(b).some((e) => relF(b.s, e, f) === (d === 'epar' ? 'par' : 'perp'))));
    return vals('face', [], [b.k, ...f$(b, t.pick(ok)).slice(0, 3).toLowerCase(), d]);
  },
};

/** 面に垂直な辺のうち、いちばん手前の1本に、直角の印を2つつける（面の上の2本の辺と 90°） */
function footRa(b: Body, f: number, es: readonly string[]): Hi['ra'] {
  const vs = b.s.f[f],
    at = (c: string): number => b.names.indexOf(c);
  const foot = es.map((e) => (vs.includes(at(e[0])) ? [e[0], e[1]] : [e[1], e[0]])).sort((x, y) => far3(b.s.v[at(x[0])], b.cam) - far3(b.s.v[at(y[0])], b.cam))[0];
  if (!foot) return [];
  const k = vs.indexOf(at(foot[0]));
  return [1, vs.length - 1].map((d) => [foot[0], foot[1], b.names[vs[(k + d) % vs.length]]] as const);
}

/* ======== dist：点と平面の距離 ======== */

interface D1 {
  L: [Rat, Rat, Rat];
  q: string;
}
/** AB・AD・AE の3つの向き。q は、点と面・面と面 */
const DQ: Record<string, { t: string; pt: boolean; ax: 0 | 1 | 2; f: string[]; e: string }> = {
  p1: { t: '点 A と面 EFGH の距離', pt: true, ax: 2, f: ['EFGH'], e: 'AE' },
  p2: { t: '点 A と面 BCGF の距離', pt: true, ax: 0, f: ['BCGF'], e: 'AB' },
  p3: { t: '点 A と面 CDHG の距離', pt: true, ax: 1, f: ['CDHG'], e: 'AD' },
  q1: { t: '面 ABCD と面 EFGH の距離', pt: false, ax: 2, f: ['ABCD', 'EFGH'], e: 'AE' },
  q2: { t: '面 ABFE と面 CDHG の距離', pt: false, ax: 1, f: ['ABFE', 'CDHG'], e: 'AD' },
  q3: { t: '面 ADHE と面 BCGF の距離', pt: false, ax: 0, f: ['ADHE', 'BCGF'], e: 'AB' },
};
function distBody(p: D1): Body {
  const [ab, ad, ae] = p.L.map(num),
    m = Math.max(ab, ad, ae);
  const k = (v: number): number => clamp((v / m) * 4.2, 2.3, 4.2);
  const w = k(ad),
    d = k(ab);
  return { ...BODY.box, s: prism(rect(w, d).map((q): P2 => [q[0] - w / 2, q[1] - d / 2]), k(ae)), cam: { yaw: 28, pitch: 22 } };
}
const distTags = (p: D1): Hi['tag'] => [
  ['EF', cm(p.L[0]), 'k'],
  ['AD', cm(p.L[1]), 'k'],
  ['AE', cm(p.L[2]), 'k'],
];
const dist: Sub<D1> = {
  kind: {
    k: 'dist',
    name: '点と平面の距離',
    group: '直線と平面',
    sub: '直方体の、点と面・面と面',
    form: '直方体の AB＝{0} cm、\nAD＝{1} cm、AE＝{2} cm。\n{a}は？',
    f: [lenField('AB'), lenField('AD'), lenField('AE')],
    o: [opt('求める距離', Object.fromEntries(Object.entries(DQ).map(([k, x]) => [k, x.t])))],
    ex: [vals('dist', [3, 6, 4], ['p1']), vals('dist', [4, 7, 5], ['p2']), vals('dist', [5, 8, 3], ['q2'])],
    note: '頂点の名前は、上の面が ABCD、下の面が EFGH（A の下が E）',
  },
  read: (v) => ({ L: [rLen(v, 0, 'AB'), rLen(v, 1, 'AD'), rLen(v, 2, 'AE')], q: rOpt(v, 0, Object.keys(DQ)) }),
  fig: (p) => {
    const b = distBody(p);
    return bodyFig(b, bodyFit(b, [], 214, 0), { tag: distTags(p) }, `直方体の見取図。AB＝${n$(p.L[0])} cm、AD＝${n$(p.L[1])} cm、AE＝${n$(p.L[2])} cm`);
  },
  text: (p) => `直方体の、${DQ[p.q].t}`,
  ask: (p) => ({ text: `図の直方体で、$AB=${cm(p.L[0])}$、$AD=${cm(p.L[1])}$、$AE=${cm(p.L[2])}$。\n**${DQ[p.q].t.replace(/([A-H]+)/g, '$$$1$$')}**は？` }),
  start: (p) => `${DQ[p.q].t}を求める`,
  solve(p) {
    const q = DQ[p.q],
      b = distBody(p),
      fit = bodyFit(b, [], 214, 0),
      st = steps(),
      v = p.L[q.ax];
    const tag = distTags(p)!;
    const fig = (h: Hi, alt: string): Scene => bodyFig(b, fit, { tag, ...h }, alt);
    const pens: Pen[] = ['a', 'c'];
    const f0 = Object.fromEntries(q.f.map((f, i) => [f, q.pt ? 'c' : pens[i]])) as Record<string, Pen>;
    const far = { AE: 'AG', AB: 'AC', AD: 'AC' }[q.e]!;
    const at = (c: string): P3 => b.s.v[b.names.indexOf(c)];
    const others = ['AB', 'AD', 'AE'].filter((e) => e !== q.e);
    st.start([], { label: '問題の図', goal: this.start(p), desc: `直方体は、向かい合う辺の長さが等しい。$EF$ は $AB$ と同じ $${cm(p.L[0])}$`, fig: this.fig(p) });
    st.add(say(q.pt ? `点 $#e{A}$ と、面 $#c{${q.f[0]}}$` : `面 $#a{${q.f[0]}}$ と、面 $#c{${q.f[1]}}$`), { label: '面に色をつける', goal: 'どことどこの距離かを、図で見る', desc: q.pt ? `点 $#e{A}$ は、面 $#c{${q.f[0]}}$ の外にある` : 'この2つの面は**平行**。間のはばは、どこでも同じ', fig: fig({ f: f0, ...(q.pt ? { v: { A: 'e' } } : {}) }, `${q.t}を調べる図`), why: q.pt ? whyPlanePerp : why('間のはばは、どこでも同じ？', '平行な2つの平面は、どこまで広げても交わらない。だから、間のはばは**どこではかっても同じ**。', [{ text: '床と天井の間の高さは、へやのどこではかっても同じ。その高さが、2つの平面の距離。' }]) });
    st.add(eq('"距離を表す辺"', `#b{${q.e}}`), {
      label: '垂直な辺をさがす',
      goal: '面に垂直な線分をさがす',
      desc: `${q.pt ? '点と平面の距離は、面に**垂直**に下ろした線分の長さ' : '平行な2平面の距離は、一方から、もう一方に**垂直**に下ろした線分の長さ'}。面 $${q.f[q.f.length - 1]}$ に垂直なのは $#b{${q.e}}$`,
      fig: fig({ f: f0, e: { [q.e]: 'b' }, hot: [q.e], ...(q.pt ? { v: { A: 'e', [q.e[1]]: 'b' } } : {}) }, `面に垂直な辺 ${q.e} に色をつけた図`),
      quiz: choose('距離を表しているのは、どの線分？', M(q.e), [[M(far), 'ななめの線分は、いちばん短い線ではないよ。面に垂直なのは？'], ...others.map((o): Pair => [M(o), 'その辺は、面に平行か、面の上にあるよ。面に垂直な辺をさがそう'])]),
      why: why('なぜ、垂直な線分の長さなの？', '点から平面までの線の中で、**いちばん短い**のが、垂直に下ろした線分だから。', [{ fig: fig({ tag: [], f: f0, e: { [q.e]: 'b' }, more: (cam) => [seg('fa', view3(at('A'), cam), view3(at(far[1]), cam), { pen: 'e', dash: true, w: 2 })] }, '垂直な線分と、ななめの線分をくらべた図'), note: `#b{垂直}な $#b{${q.e}}$ のほうが、#e{ななめ}の $#e{${far}}$ より短い` }], 'ななめの線の長さを、距離や高さにしない。角錐・円錐の**高さ**も、頂点と底面の距離のこと。'),
    });
    st.add(eq('"距離"', cm(v)), {
      label: '長さを読む',
      goal: `${q.e} の長さを答える`,
      desc: `$${q.e}=${cm(v)}$ だから、距離は $${cm(v)}$`,
      fig: fig({ f: f0, e: { [q.e]: 'b' }, tag: tag.map((t) => (t[0] === { AB: 'EF', AD: 'AD', AE: 'AE' }[q.e] ? ([t[0], t[1], 'b'] as const) : t)) }, `${q.t}が ${n$(v)} cm と分かった図`),
      quiz: chooseVal('距離は何 cm？', `$${cm(v)}$`, others.map((o): Pair => [`$${cm(p.L[['AB', 'AD', 'AE'].indexOf(o)])}$`, `それは $${o}$ の長さだよ。面に垂直なのは、どの辺だったかな？`])),
    });
    return st.done({ answer: `$${cm(v)}$`, check: `$${q.e}$ は、面 $${q.f[q.f.length - 1]}$ の上の2本の辺と、どちらも $90°$ で交わる。だから、面に垂直で合っている`, doneGoal: '距離が求められた' });
  },
  make(t) {
    const [a, b, c] = t.sample([2, 3, 4, 5, 6, 7, 8, 9, 10], 3);
    return vals('dist', [a, b, c], [t.pick(Object.keys(DQ))]);
  },
};

/* ======== truth：「〜ならば〜」は正しいか ======== */

interface Demo {
  hi: Hi;
  /** 結論が成り立っているか */
  ok: boolean;
  say: string;
}
interface St {
  t: string;
  /** 条件・結論（記法） */
  c: string;
  r: string;
  ok: boolean;
  demo: Demo[];
  why: Why;
}
const D = (hi: Hi, ok: boolean, s: string): Demo => ({ hi: { bare: true, ...hi }, ok, say: s });
const tg = (...a: [string, string, Pen][]): Hi['tag'] => a;
const midPlane = (cam: Cam): El[] => {
  const s = BODY.box.s;
  const m = [0, 1, 2, 3].map((i) => cen3([s.v[i], s.v[i + 4]]));
  return [poly('mp', m.map((p) => view3(p, cam)), { pen: 'd', fill: 0.3, enter: 'fade' }), txt('mt', view3(cen3(m), cam), 'R', { pen: 'd', size: 17, bold: true })];
};
const line3 = (id: string, p: string, q: string, pen: Pen, label: string) => (cam: Cam): El[] => {
  const s = BODY.box,
    a = view3(s.s.v[s.names.indexOf(p)], cam),
    b = view3(s.s.v[s.names.indexOf(q)], cam);
  return [seg(id, a, b, { pen, w: 3.4 }), txt(`${id}t`, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], label, { pen, size: 16, bold: true, box: true, dy: -3 })];
};
const whyOne: Why = why('成り立つ例があっても、だめなの？', '「ならば」が正しいといえるのは、**いつでも**成り立つときだけ。成り立たない例が**1つでも**あれば、正しくない。', [{ text: 'たとえば「2でわりきれる数は、4でもわりきれる」。$8$ は成り立つけれど、$6$ は成り立たない。だから、正しくない。' }, { text: '空間では、平面のときに正しかったことが、成り立たないことがある。直方体の辺や面に当てはめて、確かめよう。' }]);
const TR: Record<string, St> = {
  a: { t: 'ℓ⊥P、m⊥P ならば ℓ//m', c: 'ℓ⊥P, m⊥P', r: 'ℓ//m', ok: true, demo: [D({ e: { BF: 'a', CG: 'b' }, f: { EFGH: 'g' }, tag: tg(['BF', 'ℓ', 'a'], ['CG', 'm', 'b'], ['EFGH', 'P', 'k']) }, true, '床 $P$ に、2本の柱がまっすぐ立っている。同じ向きなので平行'), D({ e: { BF: 'a', DH: 'b' }, f: { EFGH: 'g' }, tag: tg(['BF', 'ℓ', 'a'], ['DH', 'm', 'b'], ['EFGH', 'P', 'k']) }, true, '$m$ を別の柱にしても、やっぱり平行')], why: why('なぜ、いつでも平行になるの？', '同じ床に**まっすぐ立てた柱**は、どれも真上を向く。向きが同じなので、平行。', [{ text: '電柱がならんでいるようすを思いうかべよう。どの電柱も、地面に垂直。だから、電柱どうしは平行。' }]) },
  b: { t: 'ℓ//P、m//P ならば ℓ//m', c: 'ℓ//P, m//P', r: 'ℓ//m', ok: false, demo: [D({ e: { AB: 'a', CD: 'b' }, f: { EFGH: 'g' }, tag: tg(['AB', 'ℓ', 'a'], ['CD', 'm', 'b'], ['EFGH', 'P', 'k']) }, true, 'このえらび方だと、$ℓ//m$ になっている'), D({ e: { AB: 'a', BC: 'b' }, f: { EFGH: 'g' }, tag: tg(['AB', 'ℓ', 'a'], ['BC', 'm', 'b'], ['EFGH', 'P', 'k']) }, false, '$ℓ$ も $m$ も $P$ に平行。でも、$ℓ$ と $m$ は**交わっている**')], why: whyOne },
  c: { t: 'ℓ⊥m、ℓ⊥n ならば m//n', c: 'ℓ⊥m, ℓ⊥n', r: 'm//n', ok: false, demo: [D({ e: { BF: 'a', BC: 'b', FG: 'c' }, tag: tg(['BF', 'ℓ', 'a'], ['BC', 'm', 'b'], ['FG', 'n', 'c']) }, true, 'このえらび方だと、$m//n$ になっている'), D({ e: { BF: 'a', BC: 'b', EF: 'c' }, tag: tg(['BF', 'ℓ', 'a'], ['BC', 'm', 'b'], ['EF', 'n', 'c']) }, false, '$ℓ$ は $m$ とも $n$ とも垂直。でも、$m$ と $n$ は**ねじれの位置**')], why: why('平面では正しかったのに、なぜ？', '1つの**平面の上**なら、同じ直線に垂直な2直線は平行。空間では、向きが自由なので、平行とはかぎらない。', [{ text: '柱に、上と下で、ちがう向きの棒をつけたようすを思いうかべよう。どちらも柱に垂直だけれど、平行ではない。' }], '平面での性質が、空間でもそのまま成り立つとはかぎらない。') },
  d: { t: 'ℓ//m、ℓ//n ならば m//n', c: 'ℓ//m, ℓ//n', r: 'm//n', ok: true, demo: [D({ e: { BF: 'a', CG: 'b', DH: 'c' }, tag: tg(['BF', 'ℓ', 'a'], ['CG', 'm', 'b'], ['DH', 'n', 'c']) }, true, '$m$ も $n$ も、$ℓ$ と同じ向き。だから $m$ と $n$ も同じ向き'), D({ e: { BC: 'a', FG: 'b', EH: 'c' }, tag: tg(['BC', 'ℓ', 'a'], ['FG', 'm', 'b'], ['EH', 'n', 'c']) }, true, '別の3本でも、同じ向きなので平行')], why: why('なぜ、いつでも平行になるの？', '平行とは、**向きが同じ**ということ。2本とも $ℓ$ と同じ向きなら、おたがいも同じ向き。', [{ text: 'えんぴつを3本持って、2本を1本めと同じ向きにそろえてみよう。残りの2本どうしも、同じ向きになる。' }]) },
  e: { t: 'P//Q、P//R ならば Q//R', c: 'P//Q, P//R', r: 'Q//R', ok: true, demo: [D({ f: { ABCD: 'a', EFGH: 'b' }, tag: tg(['ABCD', 'P', 'a'], ['EFGH', 'Q', 'b']), more: midPlane }, true, 'ビルの階のように、3つの面が重ならずにならんでいる。どの2つも平行')], why: why('なぜ、いつでも平行になるの？', '平行な平面は、**間のはばがどこでも同じ**。どちらも $P$ と平行なら、おたがいの間のはばも変わらない。', [{ text: 'ビルの床を思いうかべよう。2階と3階が、どちらも1階の床に平行なら、2階と3階の床も平行。' }]) },
  f: { t: 'P⊥Q、P⊥R ならば Q//R', c: 'P⊥Q, P⊥R', r: 'Q//R', ok: false, demo: [D({ f: { EFGH: 'g', BCGF: 'a', ADHE: 'b' }, tag: tg(['EFGH', 'P', 'k'], ['BCGF', 'Q', 'a'], ['ADHE', 'R', 'b']) }, true, 'このえらび方だと、$Q//R$ になっている'), D({ f: { EFGH: 'g', BCGF: 'a', CDHG: 'b' }, tag: tg(['EFGH', 'P', 'k'], ['BCGF', 'Q', 'a'], ['CDHG', 'R', 'b']) }, false, '$Q$ も $R$ も床 $P$ に垂直なかべ。でも、となりどうしで**交わっている**')], why: why('へやのかべで考えると？', '床に垂直なかべは4つある。向かい合うかべは平行、**となりのかべは交わる**。', [{ text: '今いるへやのかどを見てみよう。2つのかべは、どちらも床に垂直なのに、交わっている。' }]) },
  g: { t: 'ℓ⊥P、ℓ⊥Q ならば P//Q', c: 'ℓ⊥P, ℓ⊥Q', r: 'P//Q', ok: true, demo: [D({ e: { BF: 'a' }, f: { EFGH: 'g', ABCD: 'c' }, tag: tg(['BF', 'ℓ', 'a'], ['EFGH', 'P', 'k'], ['ABCD', 'Q', 'c']) }, true, '1本の柱に、床と天井がどちらも垂直。だから、床と天井は平行'), D({ e: { BC: 'a' }, f: { ABFE: 'g', CDHG: 'c' }, tag: tg(['BC', 'ℓ', 'a'], ['ABFE', 'P', 'k'], ['CDHG', 'Q', 'c']) }, true, '横向きの $ℓ$ でも、同じように平行')], why: why('なぜ、いつでも平行になるの？', '1本の直線に垂直な平面は、どれも**同じ向き**。だから、ずらしても交わらない。', [{ text: '1本のくしに、だんごをうすく切ってさしたようすを思いうかべよう。くしに垂直な面は、どれも平行にならぶ。' }]) },
  h: { t: 'ℓ//P、ℓ//Q ならば P//Q', c: 'ℓ//P, ℓ//Q', r: 'P//Q', ok: false, demo: [D({ e: { BC: 'a' }, f: { EFGH: 'g', ADHE: 'c' }, tag: tg(['BC', 'ℓ', 'a'], ['EFGH', 'P', 'k'], ['ADHE', 'Q', 'c']) }, false, '$ℓ$ は $P$ とも $Q$ とも平行。でも、$P$ と $Q$ は**交わっている**')], why: whyOne },
  i: { t: 'ℓ⊥P、P//Q ならば ℓ⊥Q', c: 'ℓ⊥P, P//Q', r: 'ℓ⊥Q', ok: true, demo: [D({ e: { BF: 'a' }, f: { EFGH: 'g', ABCD: 'c' }, tag: tg(['BF', 'ℓ', 'a'], ['EFGH', 'P', 'k'], ['ABCD', 'Q', 'c']) }, true, '床に垂直な柱は、床と平行な天井にも垂直'), D({ e: { BC: 'a' }, f: { ABFE: 'g', CDHG: 'c' }, tag: tg(['BC', 'ℓ', 'a'], ['ABFE', 'P', 'k'], ['CDHG', 'Q', 'c']) }, true, '横向きの $ℓ$ でも、同じように垂直')], why: why('なぜ、いつでも垂直になるの？', '平行な平面は、**同じ向き**の平面。向きが同じなら、直線とぶつかる角も同じ。', [{ text: 'ビルの柱は、1階の床に垂直なら、2階の床にも、3階の床にも垂直。' }]) },
  j: { t: 'ℓ//P、P⊥Q ならば ℓ⊥Q', c: 'ℓ//P, P⊥Q', r: 'ℓ⊥Q', ok: false, demo: [D({ e: { BC: 'a' }, f: { EFGH: 'g', CDHG: 'c' }, tag: tg(['BC', 'ℓ', 'a'], ['EFGH', 'P', 'k'], ['CDHG', 'Q', 'c']) }, true, 'このえらび方だと、$ℓ⊥Q$ になっている'), D({ e: { BC: 'a' }, f: { EFGH: 'g', ADHE: 'c' }, tag: tg(['BC', 'ℓ', 'a'], ['EFGH', 'P', 'k'], ['ADHE', 'Q', 'c']) }, false, '$Q$ を別のかべにすると、$ℓ$ と $Q$ は**平行**')], why: whyOne },
  k: { t: 'ℓ//m、m⊥P ならば ℓ⊥P', c: 'ℓ//m, m⊥P', r: 'ℓ⊥P', ok: true, demo: [D({ e: { BF: 'a', CG: 'b' }, f: { EFGH: 'g' }, tag: tg(['BF', 'ℓ', 'a'], ['CG', 'm', 'b'], ['EFGH', 'P', 'k']) }, true, 'まっすぐ立った柱 $m$ と同じ向きの $ℓ$ も、床 $P$ に垂直'), D({ e: { DH: 'a', CG: 'b' }, f: { EFGH: 'g' }, tag: tg(['DH', 'ℓ', 'a'], ['CG', 'm', 'b'], ['EFGH', 'P', 'k']) }, true, '$ℓ$ を別の柱にしても、やっぱり垂直')], why: why('なぜ、いつでも垂直になるの？', '平行な直線は**同じ向き**。向きが同じなら、平面とぶつかる角も同じ $90°$。', [{ text: '机に、2本のえんぴつを同じ向きに立てる。1本がまっすぐなら、もう1本もまっすぐ。' }]) },
  l: { t: '交わらない2直線は、平行である', c: '"交わらない2直線" ℓ, m', r: 'ℓ//m', ok: false, demo: [D({ e: { AB: 'a', CD: 'b' }, tag: tg(['AB', 'ℓ', 'a'], ['CD', 'm', 'b']) }, true, 'このえらび方だと、$ℓ//m$ になっている'), D({ e: { AB: 'a', CG: 'b' }, tag: tg(['AB', 'ℓ', 'a'], ['CG', 'm', 'b']) }, false, '交わらないけれど、平行でもない。**ねじれの位置**')], why: whySkew },
  m: { t: 'ℓ//P なら、ℓ は P 上のどの直線とも平行', c: 'ℓ//P', r: 'ℓ//m "（"m" は "P" 上のどの直線でも）"', ok: false, demo: [D({ e: { BC: 'a', FG: 'b' }, f: { EFGH: 'g' }, tag: tg(['BC', 'ℓ', 'a'], ['FG', 'm', 'b'], ['EFGH', 'P', 'k']) }, true, '$P$ の上の、この直線 $m$ とは平行'), D({ e: { BC: 'a', EF: 'b' }, f: { EFGH: 'g' }, tag: tg(['BC', 'ℓ', 'a'], ['EF', 'm', 'b'], ['EFGH', 'P', 'k']) }, false, '$P$ の上の、この直線 $m$ とは**ねじれの位置**')], why: whySkew },
  n: { t: 'ℓ⊥P なら、交点を通る P 上の直線と垂直', c: 'ℓ⊥P', r: 'ℓ⊥m "（"m" は交点を通る" P" 上の直線）"', ok: true, demo: [D({ e: { BF: 'a', FG: 'b' }, f: { EFGH: 'g' }, ra: [['F', 'B', 'G']], tag: tg(['BF', 'ℓ', 'a'], ['FG', 'm', 'b'], ['EFGH', 'P', 'k']) }, true, '交点を通る直線 $m$ と、$90°$ で交わる'), D({ e: { BF: 'a' }, f: { EFGH: 'g' }, more: line3('dg', 'F', 'H', 'b', 'm'), tag: tg(['BF', 'ℓ', 'a']) }, true, 'ななめの直線 $m$ をえらんでも、やっぱり $90°$')], why: why('なぜ、どの直線とも垂直なの？', '直線が平面に**垂直**というのは、交点を通る、面の上の**どの直線とも** $90°$ ということ。', [{ play: [tableFig('perp'), tableFig('lean'), tableFig('perp')], note: 'まっすぐ立ったえんぴつは、#b{横の線}とも#c{奥への線}とも $90°$。かたむくと、$90°$ でない線が出てくる' }, { text: '床にまっすぐ立てた柱は、床にどの向きの線をひいても、その線と $90°$。' }]) },
  o: { t: 'ℓ が P 上の1本の直線と垂直なら ℓ⊥P', c: '"交点を通る" P "上の1本" m "と、"ℓ⊥m', r: 'ℓ⊥P', ok: false, demo: [D({ e: { BF: 'a', FG: 'b' }, f: { EFGH: 'g' }, ra: [['F', 'B', 'G']], tag: tg(['BF', 'ℓ', 'a'], ['FG', 'm', 'b'], ['EFGH', 'P', 'k']) }, true, 'このえらび方だと、$ℓ⊥P$ になっている'), D({ e: { FG: 'b' }, f: { EFGH: 'g' }, more: line3('dg', 'A', 'F', 'a', 'ℓ'), tag: tg(['FG', 'm', 'b'], ['EFGH', 'P', 'k']) }, false, '$ℓ$ は $m$ と垂直。でも、$P$ に対して**ななめ**になっている')], why: whyPlanePerp },
  p: { t: 'P//Q なら、P 上の ℓ と Q 上の m は平行', c: 'P//Q', r: 'ℓ//m "（"ℓ" は "P" 上、"m" は "Q" 上）"', ok: false, demo: [D({ e: { BC: 'a', FG: 'b' }, f: { ABCD: 'g', EFGH: 'g' }, tag: tg(['BC', 'ℓ', 'a'], ['FG', 'm', 'b'], ['ABCD', 'P', 'k'], ['EFGH', 'Q', 'k']) }, true, 'このえらび方だと、$ℓ//m$ になっている'), D({ e: { BC: 'a', EF: 'b' }, f: { ABCD: 'g', EFGH: 'g' }, tag: tg(['BC', 'ℓ', 'a'], ['EF', 'm', 'b'], ['ABCD', 'P', 'k'], ['EFGH', 'Q', 'k']) }, false, '$ℓ$ と $m$ は交わらないけれど、向きがちがう。**ねじれの位置**')], why: whySkew },
  q: { t: 'ℓ⊥P で、Q が ℓ をふくむなら P⊥Q', c: 'ℓ⊥P, Q "は" ℓ "をふくむ"', r: 'P⊥Q', ok: true, demo: [D({ e: { BF: 'a' }, f: { EFGH: 'g', BCGF: 'c' }, tag: tg(['BF', 'ℓ', 'a'], ['EFGH', 'P', 'k'], ['BCGF', 'Q', 'c']) }, true, 'まっすぐ立った柱をふくむかべは、床に垂直'), D({ e: { BF: 'a' }, f: { EFGH: 'g', ABFE: 'c' }, tag: tg(['BF', 'ℓ', 'a'], ['EFGH', 'P', 'k'], ['ABFE', 'Q', 'c']) }, true, '同じ柱をふくむ別のかべも、床に垂直')], why: whyFF },
};
const BOX = BODY.box;
const TF: Fit = bodyFit(BOX);
const truth: Sub<{ k: string }> = {
  kind: {
    k: 'truth',
    name: 'いつも正しい？',
    group: '直線と平面',
    sub: '空間の直線・平面の文が正しいか',
    form: '空間で、次の文は正しい？\n{a}',
    f: [],
    o: [opt('調べる文', Object.fromEntries(Object.entries(TR).map(([k, x]) => [k, x.t])))],
    ex: [vals('truth', [], ['a']), vals('truth', [], ['c']), vals('truth', [], ['b']), vals('truth', [], ['g'])],
    note: 'ℓ・m・n はちがう直線、P・Q・R はちがう平面',
  },
  read: (v) => ({ k: rOpt(v, 0, Object.keys(TR)) }),
  fig: () => bodyFig(BOX, TF, { bare: true }, '調べるのに使う直方体の見取図'),
  text: (p) => `「${TR[p.k].t}」は正しい？`,
  ask: (p) => ({ text: '空間で、次のことは**いつも正しい**？ 直方体の辺や面に当てはめて考えよう。', lines: [ctr(TR[p.k].c), eq('"ならば"', TR[p.k].r, '')] }),
  start: () => 'いつも正しいかを、直方体で調べる',
  solve(p) {
    const s = TR[p.k],
      st = steps(),
      N = s.demo.length;
    const strip = (h: Hi): Hi => h;
    const L = [ctr(s.c), eq('"ならば"', s.r, '')];
    st.start(L, { label: '調べる文', goal: 'いつも正しいかを、直方体で調べる', desc: '頭の中だけだと、むずかしい。直方体の**辺を直線**、**面を平面**と考えて、当てはめよう', ...sway(BOX, TF, { bare: true }, '調べるのに使う直方体の見取図') });
    const d0 = s.demo[0],
      dn = s.demo[N - 1];
    st.add(say(`条件に合う辺や面を、えらぶ`), { label: '条件に当てはめる', goal: '条件に合う辺や面を、直方体からさがす', desc: `$${s.c}$ が成り立つように、色をつけた`, ...sway(BOX, TF, strip(d0.hi), '条件に合う辺や面に色をつけた直方体', 28), why: why('なぜ、直方体で考えるの？', '直方体には、**平行**な辺や面、**垂直**な辺や面、**ねじれの位置**の辺が、全部そろっているから。', [{ text: 'へや（床・かべ・天井・柱）でもよい。形のはっきりしたもので考えると、まちがえにくい。' }]) });
    st.add(say(d0.ok ? `この図では、${M(s.r.replace(/ ?".*/, ''))} が成り立つ` : `この図では、${M(s.r.replace(/ ?".*/, ''))} が#e{成り立たない}`), { label: '結論を調べる', goal: 'この図で、結論が成り立つかを見る', desc: d0.say, fig: bodyFig(BOX, TF, { ...d0.hi, hot: Object.keys(d0.hi.e ?? {}) }, '結論が成り立つかを調べた直方体'), why: whyOne });
    if (N > 1)
      st.add(say(dn.ok ? '別のえらび方でも、成り立つ' : `別のえらび方だと、#e{成り立たない}`), {
        label: '別のえらび方をする',
        goal: '条件に合う、ほかのえらび方でも調べる',
        desc: dn.say,
        ...sway(BOX, TF, strip(dn.hi), '別の辺や面に色をつけた直方体', 28),
        quiz: quiz('条件に合う、ほかの辺や面でも成り立つ？', dn.ok ? 'いつも成り立つ' : '成り立たないことがある', [[dn.ok ? '成り立たないことがある' : 'いつも成り立つ', dn.ok ? '向きに注目して、ほかの辺や面でもためしてみよう' : '同じ条件のまま、ちがう向きの辺や、となりの面をえらんでみよう']]),
        why: whyOne,
      });
    st.add(say(s.ok ? '**いつも正しい**' : '成り立たない例がある → **正しくない**'), {
      label: '答えを決める',
      goal: 'いつも正しいといえるかを決める',
      desc: s.ok ? s.why.rule.replace(/。$/, '') : '成り立たない例が、1つでもあれば「正しくない」',
      quiz: quiz('この文は、いつも正しい？', s.ok ? '正しい' : '正しくない', [[s.ok ? '正しくない' : '正しい', s.ok ? '成り立たない例は、見つかったかな？' : '成り立たない例が、1つあったよ']]),
      why: s.why,
    });
    return st.done({ answer: s.ok ? '**正しい**' : '**正しくない**', check: s.ok ? s.why.blocks.map((x) => ('text' in x ? x.text : '')).find(Boolean)?.replace(/。$/, '') || '直方体のどの辺・面をえらんでも、成り立つ' : `成り立たない例：${dn.say}`, doneGoal: '正しいかどうかが決まった' });
  },
  make: (t) => vals('truth', [], [t.pick(Object.keys(TR))]),
};

/* ======== plane：平面が1つに決まる条件 ======== */

type PK = 'p3' | 'c3' | 'p2' | 'lp' | 'ln' | 'cr' | 'pa' | 'sk';
interface PD {
  t: string;
  pts: P3[];
  ls: [P3, P3][];
  /** one 1つに決まる、many いくつもある、none 1つもない */
  a: 'one' | 'many' | 'none';
  /**そこからとれる3点 */
  tri: P3[];
  say: string;
}
const A3: P3 = [-1.7, 0, 0],
  B3: P3 = [1.7, 0, 0],
  M3: P3 = [0, 0, 0],
  C3: P3 = [0.3, 1.9, 0];
const ln = (y: number): [P3, P3] => [
  [-2.5, y, 0],
  [2.5, y, 0],
];
const PL: Record<PK, PD> = {
  p3: { t: '一直線上にない3点', pts: [A3, B3, C3], ls: [], a: 'one', tri: [A3, B3, C3], say: '3点が三角形をつくる。その三角形をのせる平面は、1つだけ' },
  c3: { t: '一直線上にある3点', pts: [A3, M3, B3], ls: [], a: 'many', tri: [], say: '3点は、1本の線の上にならんでいる。その線を軸にして、平面がくるくる回る' },
  p2: { t: '2点', pts: [A3, B3], ls: [], a: 'many', tri: [], say: '2点だけでは、それを結ぶ線を軸にして、平面がくるくる回る' },
  lp: { t: '1つの直線と、その上にない1点', pts: [C3], ls: [ln(0)], a: 'one', tri: [A3, B3, C3], say: '直線の上から2点をとると、もとの点と合わせて、一直線上にない3点になる' },
  ln: { t: '1つの直線と、その上の1点', pts: [M3], ls: [ln(0)], a: 'many', tri: [], say: '点が直線の上にあるので、その直線を軸にして、平面がくるくる回る' },
  cr: { t: '交わる2つの直線', pts: [], ls: [ln(0), [[-0.9, -1.3, 0], [1, 2.2, 0]]], a: 'one', tri: [B3, [0.73, 1.7, 0], [-0.19, 0, 0]], say: '交点と、それぞれの直線の上の点を1つずつとると、一直線上にない3点になる' },
  pa: { t: '平行な2つの直線', pts: [], ls: [ln(0), ln(1.8)], a: 'one', tri: [A3, B3, [0.3, 1.8, 0]], say: '一方の直線から2点、もう一方から1点とると、一直線上にない3点になる' },
  sk: { t: 'ねじれの位置にある2直線', pts: [], ls: [ln(0), [[0.4, -1.2, 1.7], [0.4, 2.2, 1.7]]], a: 'none', tri: [], say: '一方の直線をのせると、もう一方がのらない。両方をふくむ平面は、1つもない' },
};
const PCAM: Cam = { yaw: 24, pitch: 26 };
const PFIT = fitPts([[-3.3, -2], [3.3, 3]], 196, [10, 16, 10, 16]);
/** 平面（x 軸のまわりに g° 起こしたもの）と、点・直線 */
export function planeFig(k: PK, g: number | null, o: { tri?: boolean; ghost?: boolean } = {}, alt: string = ''): Scene {
  const d = PL[k],
    v = (p: P3): P2 => view3(p, PCAM);
  const pl = (id: string, a: number, op: number): El => {
    const c = Math.cos(a * RAD),
      s = Math.sin(a * RAD);
    return poly(id, ([[-2.6, -1.3], [2.6, -1.3], [2.6, 2.4], [-2.6, 2.4]] as const).map(([x, y]) => v([x, y * c, y * s])), { pen: 'c', fill: 0.2 * op, w: 1.6, o: op, enter: 'fade' });
  };
  return put(PFIT, [o.ghost ? [pl('g1', -28, 0.55), pl('g2', 40, 0.55)] : [], g === null ? [] : [pl('pl', g, 1)], d.ls.map((l, i) => seg(`l${i}`, v(l[0]), v(l[1]), { pen: i ? 'b' : 'a', w: 3 })), o.tri && d.tri.length ? [poly('tr', d.tri.map(v), { pen: 'e', fill: 0.16, w: 2 })] : [], o.tri ? d.tri.map((p, i) => dotp(`t${i}`, v(p), { pen: 'e', r: 5 })) : [], d.pts.map((p, i) => dotp(`p${i}`, v(p), { pen: o.tri && d.tri.length ? 'e' : 'a', r: 5.5 }))], alt || `${d.t}の図`);
}
export const whyThree: Why = why(
  'なぜ、3点で平面が決まるの？',
  '2点だけだと、平面はその2点を結ぶ線を軸に**回ってしまう**。線の上にない3つめの点が、平面をピタッと止める。',
  [
    { play: [planeFig('p2', -28), planeFig('p2', 40), planeFig('p2', 10), planeFig('p3', 0)], note: '2点では、板がぐらぐら。3点めでささえると止まる' },
    { text: '**3本足のいす**（三脚）が、でこぼこの地面でもぐらつかないのは、3つの足先を通る平面が**1つだけ**あるから。4本足だと、4つめの足がういてしまうことがある。' },
  ],
  '3点でも、**一直線上**にならんでいると、2点のときと同じで決まらない。',
);
const plane: Sub<{ k: PK }> = {
  kind: {
    k: 'plane',
    name: '平面が決まる条件',
    group: '直線と平面',
    sub: '3点・2直線で平面は1つに決まる？',
    form: '{a}を\nふくむ平面は、1つに決まる？',
    f: [],
    o: [opt('条件', Object.fromEntries(Object.entries(PL).map(([k, x]) => [k, x.t])))],
    ex: [vals('plane', [], ['p3']), vals('plane', [], ['c3']), vals('plane', [], ['cr']), vals('plane', [], ['sk'])],
  },
  read: (v) => ({ k: rOpt(v, 0, Object.keys(PL) as PK[]) }),
  fig: (p) => planeFig(p.k, null),
  text: (p) => `${PL[p.k].t}をふくむ平面は、1つ？`,
  ask: (p) => ({ text: `**${PL[p.k].t}**をふくむ平面は、1つに決まる？` }),
  start: () => '平面が1つに決まるかを調べる',
  solve(p) {
    const d = PL[p.k],
      st = steps(),
      one = d.a === 'one';
    st.start([], { label: '問題の図', goal: '平面が1つに決まるかを調べる', desc: 'この点や直線に、うすい板（平面）をあててみよう', fig: planeFig(p.k, null) });
    st.add(say(one ? '**一直線上にない3点**を、とれる' : d.a === 'many' ? '一直線上にない3点を、**とれない**' : '3点はとれる。でも、直線がのるとはかぎらない'), {
      label: '3点をさがす',
      goal: '一直線上にない3点が、とれるかを調べる',
      desc: one ? (p.k === 'p3' ? '3点を結ぶと、三角形になる。だから、一直線上にない3点' : d.say) : d.a === 'many' ? '点が、どれも1本の線の上にならんでしまう' : '2つの直線は交わらず、向きもちがう。両方がのる板をさがしてみよう',
      fig: planeFig(p.k, null, { tri: true }),
      quiz: d.a === 'none' ? [] : quiz('ここから、一直線上にない3点をとれる？', one ? 'とれる' : 'とれない', [[one ? 'とれない' : 'とれる', one ? '3点を結んで、三角形ができないかな？' : '3点を結んでみよう。三角形になるかな？']]),
      why: whyThree,
    });
    const swing = (t: number): number => (d.a === 'many' ? 46 * Math.sin(2 * Math.PI * t) : 46 * (1 - t));
    st.add(say(one ? '板が、ぴったり**止まる**' : d.a === 'many' ? '板が、**くるくる回る**' : '一方をのせると、もう一方が**のらない**'), {
      label: '平面をあててみる',
      goal: '平面をあてて、動くかどうかを見る',
      desc: one && p.k !== 'p3' ? 'いま見つけた3点にあてると、板はもう動かない。のせられる平面は、1つだけ' : d.say,
      fig: planeFig(p.k, 0, d.a === 'many' ? { ghost: true } : { tri: one }, one ? '平面が1つに決まった図' : d.a === 'many' ? '同じ点や直線を通る平面が、いくつもある図' : '一方の直線をふくむ平面から、もう一方の直線がはなれている図'),
      tween: (t) => planeFig(p.k, swing(t), one ? { tri: true } : {}),
      ms: 2800,
      quiz: choose('この条件をふくむ平面は、いくつある？', one ? '1つだけ' : d.a === 'many' ? 'いくつもある' : '1つもない', [
        ['1つだけ', d.a === 'many' ? '板を、線を軸にして回してみよう。止まるかな？' : '2つの直線が、同じ板にのるかな？'],
        ['いくつもある', one ? '板を回そうとすると、3つめの点からはなれてしまうよ' : 'まず、1つでも見つかるかな？ 2つの直線がのる板をさがそう'],
        ['1つもない', '点や直線がのる板を、1まいさがしてみよう'],
      ]),
      why: p.k === 'sk' ? whySkew : whyThree,
    });
    st.add(say(one ? '平面は**1つに決まる**' : `平面は 1つに**決まらない**（${d.a === 'many' ? 'いくつもある' : '1つもない'}）`), { label: '答えを決める', goal: '1つに決まるかどうかを答える', desc: one ? '一直線上にない3点があれば、平面は1つに決まる' : d.a === 'many' ? '平面を止めるには、線の上にない点が、もう1ついる' : '平面が決まる2直線は、**交わる**2直線か、**平行な**2直線', why: whyThree });
    return st.done({ answer: one ? '1つに**決まる**' : `**決まらない**（${d.a === 'many' ? 'いくつもある' : '1つもない'}）`, check: one ? 'ほかの平面にかたむけると、どれかの点が平面からはなれてしまう' : d.a === 'many' ? 'ノートの背のように、1本の線を軸に、何まいものページがひらく' : 'ねじれの位置は、同じ平面の上にない位置関係のこと', doneGoal: '平面が決まるかどうかが分かった' });
  },
  make: (t) => vals('plane', [], [t.pick(Object.keys(PL))]),
};

export const LV2 = { plane, pair, edge, diag, lface, face, dist, truth };
export { skewView, tableFig, whyFF, bodyEls, penE };
export type { Shot };
