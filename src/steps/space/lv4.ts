/* レベル4 展開図・最短の道：
 *   isnet 立方体の展開図になるか　　netf 向かい合う面・垂直な面　　netp 重なる点　　nete 重なる辺
 *   cyl・cylr 円柱の側面　　cone・coner・conel 円錐の側面（中心角・弧・半径・母線）
 *   short 直方体　　shortt 三角柱を1まわり　　shortc 円錐を1まわり（最短のひも） */
import { UserError } from '../../core/step.ts';
import { Q, qadd, qdiv, qeq, qmul, qsub, type Rat } from '../../core/rational.ts';
import { RAD } from '../../figure/geom.ts';
import { ang, angTxt, dim, type View } from '../../figure/scene.ts';
import { openCone, openCyl } from '../../figure/solid.ts';
import { choose, quiz, steps, why, type Ng as Pair } from '../../kit/build.ts';
import { eq, say } from '../../kit/line.ts';
import type { KitSolution, Why } from '../../kit/theme.ts';
import type { Tools } from '../../kit/rng.ts';
import { chooseVal } from '../../kit/value.ts';
import { rList, rOpt, vals } from '../../kit/vals.ts';
import { cm, intField, lenField, letters, n$, num, opt, rLen, rLet, type Sub } from './base.ts';
import { cen3, circ, curve, dotp, far3, lerp, mixCam, mixView, poly, ramp, seg, txt, view3, type Cam, type El, type P2, type P3, type Pen, type Scene } from './figs.ts';
import { CUBE_KEYS, CUBE_OPT, NET_OPT, build, cellsToFaces, cenP, clash, foldFace, foldShot, netFig, netOf, opposite, rimE, rollTo, rowsToCells, zipsFor, zipsPoint, type NHi, type Net, type Zip } from './nets.ts';

const LAB = 'アイウエオカ';
const G1 = '展開図',
  G2 = '円柱・円錐の展開図',
  G3 = '最短の道';

/** 折って、またひらく動き（とちゅうまで） */
const peek =
  (n: Net, hi: NHi, max: number = 0.62) =>
  (t: number): Scene =>
    netFig(n, max * Math.sin(Math.PI * t), hi);

/* ======== isnet：立方体の展開図になるか ======== */

interface IN {
  net: Net;
  cells: P2[];
  bad: [number, number] | null;
}
/** 4つのますが、正方形の形にならんでいる所 */
const block22 = (c: readonly P2[]): number[] | null => {
  const at = (x: number, y: number): number => c.findIndex((q) => q[0] === x && q[1] === y);
  for (const [x, y] of c) {
    const b = [at(x, y), at(x + 1, y), at(x, y + 1), at(x + 1, y + 1)];
    if (b.every((i) => i >= 0)) return b;
  }
  return null;
};
const PENS3: Pen[] = ['a', 'b', 'c'];
/** 向かい合う3組に、色をつける */
const oppPens = (n: Net): Record<number, Pen> => {
  const o: Record<number, Pen> = {};
  let k = 0;
  n.f.forEach((_, i) => {
    if (o[i]) return;
    o[i] = o[opposite(n, i)] = PENS3[k++];
  });
  return o;
};
const line3 = (): Net => build({ k: 'l3', name: '立方体の一部', f: cellsToFaces([[0, 0], [1, 0], [2, 0]]), dih: () => 90, labels: 'アイウ' });
const L3 = line3();
const whySkip: Why = why('なぜ、1つおきが向かい合うの？', 'まっすぐならんだ3つのますを折ると、**コの字**の形になる。両はしの2つが、向かい合う面。', [{ play: [0, 0.35, 0.7, 1].map((t) => netFig(L3, t, { f: { 0: 'c', 2: 'c' }, faces: true }, '3つならんだますを折っている図')), note: 'となりどうしは、折ると垂直になる。1つおきの#c{ア}と#c{ウ}が、平行になる' }], 'となりの面は、向かい合う面ではない。となりとは、いつも垂直。');
/** 出題に使う、立方体にならない形 */
export const BADS: number[][][] = [
  [[0, 1, 2, 3, 4], [0]],
  [[0, 1, 2, 3, 4], [2]],
  [[0, 1], [0, 1, 2, 3]],
  [[1, 2], [0, 1, 2, 3]],
  [[0, 1, 2], [0, 1, 2]],
  [[0, 2], [0, 1, 2], [1]],
  [[0, 1, 2, 3], [0, 3]],
  [[0, 1, 2, 3], [0, 2]],
  [[0], [0], [0, 1, 2, 3]],
  [[1], [1], [0, 1, 2, 3]],
  [[0, 1], [0, 1], [1, 2]],
  [[0, 1, 2], [0, 1], [1]],
];
const isnet: Sub<IN> = {
  kind: {
    k: 'isnet',
    name: '立方体の展開図？',
    group: G1,
    sub: '6つのますの形が、立方体になるか',
    form: 'ますの場所を、段ごとに左から数える\n1段目 {0}\n2段目 {1}\n3段目 {2}\n4段目 {3}',
    f: ['1段目', '2段目', '3段目', '4段目'].map((n) => ({ name: n, ops: ',', size: 'm' as const })),
    ex: [vals('isnet', ['2', '1,2,3,4', '3', '0'], []), vals('isnet', ['1,2', '2,3,4', '2', '0'], []), vals('isnet', ['1,2', '1,2,3,4', '0', '0'], []), vals('isnet', ['1,2,3', '3,4,5', '0', '0'], [])],
    note: '左から何番目のますかを、コンマで区切る。ますのない段は 0。例：1段目 2、2段目 1,2,3,4',
  },
  read(v) {
    const rows = [0, 1, 2, 3].map((i) => {
      const a = rList(v.f[i] ?? [], `${i + 1}段目`, { int: true, maxLen: 6 }).map((q) => q.n);
      if (a.length === 1 && a[0] === 0) return [];
      if (a.some((x) => x < 1 || x > 6)) throw new UserError(`${i + 1}段目のますの場所は、1 から 6 までの数にしてください。ますのない段は 0 だけを入れます`);
      if (new Set(a).size < a.length) throw new UserError(`${i + 1}段目に、同じ数が2回入っています`);
      return a;
    });
    const cells = rowsToCells(rows);
    if (cells.length !== 6) throw new UserError(`ますの数が、いま${cells.length ? `${cells.length}つ` : 'ありません。'}${cells.length ? 'です。' : ''}立方体の面は6つなので、6つのますの形を入れてください`);
    const con = [cells[0]];
    for (let i = 0; i < con.length; i++) for (const r of cells) if (!con.includes(r) && Math.abs(r[0] - con[i][0]) + Math.abs(r[1] - con[i][1]) === 1) con.push(r);
    if (con.length < 6) throw new UserError('ますが、はなれています。6つのますが、辺でつながった形にしてください');
    return { cells, bad: clash(cells), net: build({ k: 'q', name: '立方体', cells, f: cellsToFaces(cells), dih: () => 90, labels: LAB }) };
  },
  fig: (p) => netFig(p.net, 0, { faces: true }, '6つの正方形をつなげた図'),
  text: () => 'この形は、立方体の展開図？',
  ask: () => ({ text: '図の、6つの正方形をつなげた形を折ると、**立方体**になる？' }),
  start: () => '立方体になるかどうかを調べる',
  solve({ net, cells, bad }) {
    const st = steps();
    st.start([], { label: '問題の図', goal: '立方体になるかどうかを調べる', desc: '立方体の面は6つ。向かい合う面が**3組**できれば、立方体になる', fig: this.fig({ net, cells, bad }) });
    const all = [...LAB];
    if (bad) {
      const b4 = block22(cells);
      if (b4) {
        st.add(say(`${b4.map((i) => all[i]).sort().join('・')} が、1つの点に集まっている`), {
          label: '集まる面を数える',
          goal: '1つの頂点に集まる面の数を見る',
          desc: '正方形が4つ集まると $90°×4=360°$。すきまがないので、折り曲げてとがらせることができない',
          fig: netFig(net, 0, { faces: true, f: Object.fromEntries(b4.map((i) => [i, 'e'])) }, '田の字にならんだ4つのますに色をつけた図'),
          quiz: chooseVal('立方体の1つの頂点に集まる面は、いくつ？', '3つ', [['4つ', 'さいころのかどを思いうかべよう。4つだと、平らになるよ'], ['2つ', '2つだけでは、かどができないよ'], ['6つ', 'それは、面の全部の数だよ']]),
          why: why('なぜ、田の字の形はだめなの？', '立方体のかどには、面が**3つ**集まる。4つ集まると、平らなまま。', [{ fig: netFig(net, 0, { f: Object.fromEntries(b4.map((i) => [i, 'e'])) }), note: '赤い4つのますの真ん中の点は、$360°$ うまっている' }, { text: '折るには、点のまわりに**すきま**がいる。すきまをとじると、かどがとがる。' }], '「田」の字がふくまれていたら、立方体にはならない。'),
        });
      } else {
        st.add(say(`**${all[bad[0]]}**と**${all[bad[1]]}**が、同じ場所に来る`), {
          label: '折ったようすを考える',
          goal: '折ったとき、重なってしまう面をさがす',
          desc: '折っていくと、2つの#e{赤い面}が、立方体の**同じ面**の場所に来る',
          fig: netFig(net, 0, { faces: true, f: { [bad[0]]: 'e', [bad[1]]: 'e' } }, '折ると重なる2つのますに色をつけた図'),
          tween: peek(net, { faces: true, f: { [bad[0]]: 'e', [bad[1]]: 'e' } }, 0.8),
          ms: 3000,
          quiz: choose('折ったとき、重なってしまう2つの面は？', `${all[bad[0]]}と${all[bad[1]]}`, [[0, 1], [4, 5], [2, 3], [1, 2], [0, 5]].filter(([a, b]) => !dupFaces(net, a, b)).map(([a, b]) => [`${all[a]}と${all[b]}`, '頭の中で、1つずつ折ってみよう。その2つは、べつの場所に来るよ'] as Pair)),
          why: why('なぜ、重なるとだめなの？', '面は6つしかない。2つが同じ場所に来ると、**ふさがらない面**が1つできてしまう。', [{ play: [0, 0.4, 0.8].map((t) => netFig(net, t, { faces: true, f: { [bad[0]]: 'e', [bad[1]]: 'e' } })), note: '赤い2つの面が、近づいていく' }]),
        });
      }
      st.add(say('**立方体にはならない**'), {
        label: '折ってみる',
        goal: '折って、ふさがらない面があることを見る',
        desc: `**${all[bad[0]]}**と**${all[bad[1]]}**が重なって、ふさがらない所ができる`,
        fig: netFig(net, 0.82, { faces: true, f: { [bad[0]]: 'e', [bad[1]]: 'e' } }, '折っても、立方体にならない図'),
        tween: (t) => netFig(net, 0.82 * t, { faces: true, f: { [bad[0]]: 'e', [bad[1]]: 'e' } }),
        ms: 2800,
        why: whySkip,
      });
      return st.done({ answer: '立方体の展開図では**ない**', check: '向かい合う面の組が、3組そろわない。立方体になるには、3組いる', doneGoal: '立方体にならないと分かった' });
    }
    const op = oppPens(net),
      prs = net.f.map((_, i) => [i, opposite(net, i)]).filter(([a, b]) => a < b);
    prs.forEach(([a, b], k) => {
      const pen = PENS3[k],
        o1 = Object.fromEntries(Object.entries(op).filter(([, p]) => PENS3.indexOf(p) <= k)) as Record<number, Pen>,
        r = rollTo(cells, a, b)!;
      st.add(say(`#${pen}{**${all[a]}**と**${all[b]}**} が向かい合う`), {
        label: `向かい合う組をさがす${'①②③'[k]}`,
        goal: `向かい合う面の${k + 1}組目を見つける`,
        desc: r.path.length ? `${all[a]}と${all[b]}は、間の面に、両がわから折りあわさって向かい合う` : `${all[a]}と${all[b]}は、まっすぐならんだ**1つおき**。折ると向かい合う`,
        fig: netFig(net, 0, { faces: true, f: o1 }, `向かい合う面 ${k + 1}組に色をつけた図`),
        ...(r.path.length ? { tween: peek(net, { faces: true, f: o1 }, 0.85), ms: 2800 } : {}),
        ...(k === 0 ? { quiz: quiz('まっすぐ3つならんだますで、折ると向かい合うのは？', '両はしの2つ（1つおき）', [['となりどうしの2つ', 'となりどうしは、折ると $90°$ になるよ']]) } : {}),
        why: whySkip,
      });
    });
    st.add(say('向かい合う面が**3組** → 立方体になる'), {
      label: '折ってみる',
      goal: '折って、立方体になるかをたしかめる',
      desc: '重なる面も、ふさがらない面もない。**立方体**ができる',
      ...foldShot(net, { faces: true, f: op }, '組み立てた立方体'),
      quiz: quiz('この形は、立方体の展開図といえる？', 'いえる', [['いえない', '向かい合う面が3組そろって、重なる面もなかったよ']]),
    });
    return st.done({ answer: '立方体の展開図で**ある**', check: '6つの面が、3組の向かい合う面に分かれている。立方体の展開図は、裏返しや回転を同じと見ると、ぜんぶで11種類', doneGoal: '立方体になると分かった' });
  },
  make(t) {
    let rows: number[][];
    if (t.chance(0.5)) {
      const c = netOf(t.pick(CUBE_KEYS)).cells!;
      rows = toRows(c);
    } else rows = t.pick(BADS);
    if (t.chance(0.5)) {
      const m = Math.max(...rows.flat());
      rows = rows.map((r) => r.map((x) => m - x).sort((a, b) => a - b));
    }
    if (t.chance(0.5)) rows = [...rows].reverse();
    return vals('isnet', [0, 1, 2, 3].map((i) => (rows[i]?.length ? rows[i].map((x) => x + 1).join(',') : '0')), []);
  },
};
export const toRows = (c: readonly P2[]): number[][] => {
  const top = Math.max(...c.map((p) => p[1]));
  return Array.from({ length: top + 1 }, (_, i) => c.filter((p) => p[1] === top - i).map((p) => p[0]).sort((a, b) => a - b));
};
/** 折ったとき、面 a と b が同じ場所に来るか */
const dupFaces = (n: Net, a: number, b: number): boolean => {
  const c = n.cells!;
  return a === b || clashAll(c).some(([x, y]) => (x === a && y === b) || (x === b && y === a));
};
function clashAll(c: readonly P2[]): [number, number][] {
  const out: [number, number][] = [];
  const n = build({ k: 'q', name: '', f: cellsToFaces(c), dih: () => 90 });
  /* 裏と表が同じ場所に来る組は「同じ向きの面」。向かい合わず、垂直でもない組をさがす */
  for (let i = 0; i < c.length; i++) for (let j = i + 1; j < c.length; j++) if (sameSpot(n, i, j)) out.push([i, j]);
  return out;
}
const sameSpot = (n: Net, i: number, j: number): boolean => {
  const a = cenOf(n, i),
    b = cenOf(n, j);
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 1e-4;
};
const cenOf = (n: Net, i: number): P3 => cen3(foldFace(n, i, 1));

/* ======== netf：向かい合う面・垂直な面 ======== */

interface NF {
  n: Net;
  i: number;
  perp: boolean;
}
/**ころがす途中の図：面 m を、いまの場所 at から、中心 piv のまわりに a° 回した所にかく */
function rollFig(n: Net, m: number, at: P2, hi: Record<number, Pen>, o: { piv?: P2; a?: number; ghost?: boolean; ext: readonly P2[]; mark?: El[] }): Scene {
  const s = netFig(n, 0, { faces: true, f: hi }, `面${LAB[m]}を、ころがしている図`);
  const rot = (q: P2): P2 => {
    if (!o.piv || !o.a) return q;
    const c = Math.cos(o.a * RAD),
      k = Math.sin(o.a * RAD),
      x = q[0] - o.piv[0],
      y = q[1] - o.piv[1];
    return [o.piv[0] + x * c - y * k, o.piv[1] + x * k + y * c];
  };
  const sq: P2[] = ([[0, 0], [1, 0], [1, 1], [0, 1]] as P2[]).map((q) => rot([at[0] + q[0], at[1] + q[1]]));
  const pen = hi[m] ?? 'a';
  const all = [...n.f.flat(), ...o.ext.flatMap((q): P2[] => [q, [q[0] + 1, q[1] + 1]])];
  const view: View = { x0: Math.min(...all.map((p) => p[0])), x1: Math.max(...all.map((p) => p[0])), y0: Math.min(...all.map((p) => p[1])), y1: Math.max(...all.map((p) => p[1])) };
  const moved = o.piv !== undefined || at[0] !== n.cells![m][0] || at[1] !== n.cells![m][1];
  return {
    ...s,
    view,
    els: [
      ...s.els.filter((e) => e.id !== `f${m}` && e.id !== `n${m}`),
      ...(moved ? [poly('gh', n.f[m], { pen: 'g', dash: true, w: 1.4 })] : []),
      poly('mv', sq, { pen, fill: 0.36, w: 2.2 }),
      txt('mvn', cenP(sq), LAB[m], { size: 17, bold: true, pen }),
      ...(o.piv ? [dotp('pv', o.piv, { pen: 'e', r: 4.5 })] : []),
      ...(o.mark ?? []),
    ],
  };
}
const whyRoll = (n: Net): Why => {
  const z = zipsFor(n, (q) => q.span === 0)[0];
  return why('面をころがして、はりなおしていいの？', '**へこんだ所**の両がわの辺は、組み立てるとぴったりくっつく。だから、切ってそこへはりなおしても、できる立方体は同じ。', [{ play: [0, 0.35, 0.7, 1].map((t) => netFig(n, t, { e: { [z.i]: 'b', [z.j]: 'b' } })), note: '#b{だいだい色}の2つの辺が、折るとくっつく' }], 'ころがせるのは、かどを中心に $90°$ ずつ。はなれた所へは、動かせない。');
};
const netf: Sub<NF> = {
  kind: {
    k: 'netf',
    name: '向かい合う面',
    group: G1,
    sub: '組み立てたとき、平行・垂直な面',
    form: '立方体の展開図 {a}。\n面{b}と{c}な面は？',
    f: [],
    o: [opt('展開図', CUBE_OPT), opt('面', Object.fromEntries([...LAB].map((c, i) => ['abcdef'[i], c]))), opt('関係', { par: '平行', perp: '垂直' })],
    ex: [vals('netf', [], ['c1', 'c', 'par']), vals('netf', [], ['c3', 'a', 'par']), vals('netf', [], ['c10', 'd', 'perp']), vals('netf', [], ['c7', 'a', 'par'])],
    note: '面は、上の段の左から順に ア、イ、ウ、…。①〜⑪は、立方体の展開図 11種類',
  },
  read: (v) => ({ n: netOf(rOpt(v, 0, CUBE_KEYS)), i: 'abcdef'.indexOf(rOpt(v, 1, [...'abcdef'])), perp: rOpt(v, 2, ['par', 'perp']) === 'perp' }),
  fig: (p) => netFig(p.n, 0, { faces: true, f: { [p.i]: 'a' } }, `立方体の展開図。面${LAB[p.i]}に色をつけた図`),
  text: (p) => `立方体の展開図で、面${LAB[p.i]}と${p.perp ? '垂直' : '平行'}な面`,
  ask: (p) => ({ text: `図は、立方体の展開図。組み立てたとき、**面${LAB[p.i]}**と**${p.perp ? '垂直' : '平行（向かい合う）'}**な面は？` }),
  start: (p) => `面${LAB[p.i]}と${p.perp ? '垂直' : '平行'}な面をさがす`,
  solve(p) {
    const { n, i } = p,
      j = opposite(n, i),
      st = steps(),
      A = LAB[i],
      B = LAB[j],
      r = rollTo(n.cells!, i, j)!;
    const others = n.f.map((_, k) => k).filter((k) => k !== i && k !== j);
    st.start([], { label: '問題の図', goal: this.start(p), desc: `#a{面${A}}を調べる。向かい合う面は、まっすぐならんだ**1つおき**の所にある`, fig: this.fig(p) });
    const ext = r.path.map((s) => s[1]);
    const m = r.move,
      Mn = LAB[m];
    r.path.forEach((s, k) =>
      st.add(say(`面${Mn}を、赤い点のまわりに $90°$ ころがす`), {
        label: `ころがして動かす${r.path.length > 1 ? '①②③'[k] : ''}`,
        goal: k ? 'もう1回ころがして、まっすぐな列に近づける' : 'まっすぐな列に入るように、面を動かす',
        desc: k ? (k === r.path.length - 1 ? 'もう1回 $90°$ ころがすと、まっすぐな列に入る' : 'まだ、まっすぐ1つおきにならんでいない。もう1回 $90°$ ころがす') : `面${A}と、1つおきにならぶ面がない。へこんだ所の辺はくっつくので、面${Mn}をころがして、はりなおす`,
        fig: rollFig(n, m, s[1], { [i]: 'a' }, { ext }),
        tween: (t) => rollFig(n, m, s[0], { [i]: 'a' }, { ext, piv: s[2], a: 90 * s[3] * t }),
        ms: 1600,
        why: whyRoll(n),
      }),
    );
    const last = r.path.length ? r.path[r.path.length - 1][1] : n.cells![m];
    st.add(say(`1つおきの面 → #c{**面${B}**}`), {
      label: '1つおきの面を見る',
      goal: `面${A}から、まっすぐ1つとばした面を見つける`,
      desc: `まっすぐならんだ3つの、両はしの#a{面${A}}と#c{面${B}}。折ると**向かい合う**`,
      fig: r.path.length ? rollFig(n, m, last, { [i]: 'a', [j]: 'c' }, { ext }) : netFig(n, 0, { faces: true, f: { [i]: 'a', [j]: 'c' } }, `向かい合う面に色をつけた展開図`),
      quiz: choose(`面${A}と向かい合う面は？`, `面${B}`, others.map((k) => [`面${LAB[k]}`, nextTo(n, i, k) ? 'となりの面は、折ると垂直になるよ。1つとばした面を見よう' : r.path.length ? 'ころがしたあとの図で、まっすぐ1つおきの面を見よう' : 'まっすぐならんだ列で、1つおきの面をさがそう'] as Pair)),
      why: whySkip,
    });
    if (p.perp)
      st.add(say(`のこりの4つ → #b{${others.map((k) => `**${LAB[k]}**`).join('、')}}`), {
        label: 'のこりの面を見る',
        goal: '向かい合う面のほかを、ぜんぶあげる',
        desc: `立方体の2つの面は、**平行か垂直**のどちらか。面${B}だけが平行だから、のこりの4つは垂直`,
        fig: netFig(n, 0, { faces: true, f: { [i]: 'a', ...Object.fromEntries(others.map((k) => [k, 'b' as Pen])) } }, '垂直な面に色をつけた展開図'),
        quiz: chooseVal(`面${A}と垂直な面は、いくつ？`, '4つ', [['1つ', '1つなのは、平行な面だよ'], ['5つ', '6つの面から、面' + A + 'と、向かい合う面をのぞこう'], ['2つ', '図の中でとなりにある面だけではないよ。組み立てると、4つの辺それぞれで、べつの面とくっつくよ']]),
        why: why('なぜ、4つなの？', '正方形の面には辺が4本。1本の辺ごとに、となりの面が1つずつ、垂直にくっつく。', [{ play: [0, 0.5, 1].map((t) => netFig(n, t, { faces: true, f: { [i]: 'a', ...Object.fromEntries(others.map((k) => [k, 'b' as Pen])) } })), note: '#b{だいだい色}の4つの面が、#a{青い面}のまわりをかこむ' }]),
      });
    const hf: Record<number, Pen> = p.perp ? { [i]: 'a', ...Object.fromEntries(others.map((k) => [k, 'b' as Pen])) } : { [i]: 'a', [j]: 'c' };
    st.add(say(p.perp ? `面${A}のまわりを、4つの面がかこむ` : `面${A}と面${B}は**平行**`), {
      label: '折ってたしかめる',
      goal: '組み立てて、答えをたしかめる',
      desc: p.perp ? `#b{4つの面}は、どれも#a{面${A}}と辺でくっついて、垂直になっている` : `#a{面${A}}と#c{面${B}}は、辺も点も共有しないで、向かい合っている`,
      ...foldShot(n, { faces: true, f: hf }, '組み立てた立方体'),
    });
    return st.done({ answer: p.perp ? `面${others.map((k) => LAB[k]).join('、面')}` : `面${B}`, check: p.perp ? `面${A}と平行なのは面${B}だけ。$6-1-1=4$ で、垂直な面は4つ` : `面${B}から見ても、向かい合うのは面${A}。のこりの4つは、2つずつ組になる`, doneGoal: p.perp ? '垂直な面がぜんぶ分かった' : '向かい合う面が分かった' });
  },
  make: (t) => vals('netf', [], [t.pick(CUBE_KEYS), t.pick([...'abcdef']), t.pick(['par', 'par', 'perp'])]),
};
const nextTo = (n: Net, a: number, b: number): boolean => Math.abs(n.cells![a][0] - n.cells![b][0]) + Math.abs(n.cells![a][1] - n.cells![b][1]) === 1;

/* ======== netp・nete：重なる点・重なる辺 ======== */

const at = (n: Net, i: number): number => (i + n.rim.length) % n.rim.length;
const cntAt = (n: Net, v: number): number => n.f.filter((f) => f.some((q) => Math.hypot(q[0] - n.rim[v][0], q[1] - n.rim[v][1]) < 1e-6)).length;
const whyZip = (n: Net, z: Zip): Why =>
  why('なぜ、その2つの辺がくっつくの？', z.span ? '中がわの辺がとじると、そのすぐ外がわの辺も、となりどうしになってとじる。**ファスナー**をしめていくのと同じ。' : `点 $${n.names[at(n, z.i + 1)]}$ のまわりには、集まる面が、もうそろっている。あとは、すきまをとじるだけ。`, [
    { play: [0, 0.3, 0.6, 0.85, 1].map((t) => netFig(n, t, { e: { [z.i]: 'b', [z.j]: 'b' } })), note: '色のついた2つの辺が、近づいてくっつく' },
    { text: 'ファスナーは、とじた所から順に、となりへ進む。展開図のふちも、へこんだ所から外へ、順にくっついていく。' },
  ]);
/**ふちを1組ずつとじる手をならべる */
function zipSteps(st: ReturnType<typeof steps>, n: Net, zs: readonly Zip[], base: NHi, what: 'p' | 'e', key: number): void {
  const old: Record<number, Pen> = {};
  zs.forEach((z, k) => {
    const E1 = rimE(n, z.i),
      E2 = rimE(n, z.j),
      a = n.names[z.i],
      b = n.names[at(n, z.j + 1)],
      v = n.names[at(n, z.i + 1)],
      w = n.names[z.j];
    const hi: NHi = { pts: true, ...base, e: { ...old, [z.i]: 'b', [z.j]: 'b' }, link: [[z.i, at(n, z.j + 1), 'e']], v: { ...(base.v ?? {}), [z.i]: 'e', [at(n, z.j + 1)]: 'e', ...(what === 'p' ? { [key]: 'a' as Pen } : {}) } };
    const near = [at(n, z.i - 1), at(n, z.j + 1), at(n, z.j + 2), at(n, z.i - 2)].filter((e) => e !== z.i && e !== z.j);
    st.add(say(`#b{辺$${E1}$} と#b{辺$${E2}$} がくっつく → $#e{${a}}$ と $#e{${b}}$ が重なる`), {
      label: `ふちをとじる${zs.length > 1 ? '①②③④⑤⑥'[k] : ''}`,
      goal: z.span ? 'いまとじた所の、すぐ外がわの辺を見る' : 'すきまをはさんだ、となりどうしの辺を見る',
      desc: z.span ? `$${v}$ と $${w}$ が重なる。だから、そのすぐ外がわの辺$${E1}$ と辺$${E2}$ も、となりどうしになってくっつく` : `点 $${v}$ には、もう面が${cntAt(n, z.j)}つ集まっている。だから、両どなりの辺$${E1}$ と辺$${E2}$ がくっつく`,
      fig: netFig(n, 0, hi, `くっつく2つの辺に色をつけた展開図`),
      tween: peek(n, { ...hi, link: [] }),
      ms: 2600,
      quiz: choose(`辺$${E1}$ とくっつく辺は？`, `辺$${E2}$`, near.map((e) => [`辺$${rimE(n, e)}$`, z.span ? `いま重なった $${v}$ と $${w}$ の、すぐ外がわの辺を見よう` : `点 $${v}$ をはさんで、反対がわの辺を見よう`] as Pair)),
      why: whyZip(n, z),
    });
    old[z.i] = old[z.j] = 'g';
  });
}
interface NPt {
  n: Net;
  i: number;
}
const netp: Sub<NPt> = {
  kind: {
    k: 'netp',
    name: '重なる点',
    group: G1,
    sub: '組み立てたとき、重なる点をさがす',
    form: '{a}の展開図。\n点 {b} と重なる点は？',
    f: [],
    o: [opt('展開図', NET_OPT), letters('点', 'N')],
    ex: [vals('netp', [], ['pyr', 'a']), vals('netp', [], ['tri', 'c']), vals('netp', [], ['c2', 'a']), vals('netp', [], ['ta', 'b']), vals('netp', [], ['box', 'b'])],
    note: '点の名前は、いちばん上の段の左から、反時計回りに A、B、C、…',
  },
  read(v) {
    const n = netOf(rOpt(v, 0, Object.keys(NET_OPT))),
      c = rLet(v, 1),
      i = n.names.indexOf(c);
    if (i < 0) throw new UserError(`この展開図のふちの点は、A から ${n.names[n.names.length - 1]} までです。点を、えらびなおしてください`);
    return { n, i };
  },
  blank(v) {
    const m = NET_OPT[v.o[0]];
    return m ? netFig(netOf(v.o[0]), 0, { pts: true }) : null;
  },
  fig: (p) => netFig(p.n, 0, { pts: true, v: { [p.i]: 'a' } }, `${p.n.name}の展開図。点 ${p.n.names[p.i]} に色をつけた図`),
  text: (p) => `${p.n.name}の展開図で、点 ${p.n.names[p.i]} と重なる点`,
  ask: (p) => ({ text: `図は、**${p.n.name}**の展開図。組み立てたとき、点 $${p.n.names[p.i]}$ と重なる点を、**ぜんぶ**答えよう。` }),
  start: (p) => `点 $${p.n.names[p.i]}$ と重なる点をさがす`,
  solve(p) {
    const { n, i } = p,
      st = steps(),
      X = n.names[i],
      zs = zipsPoint(n, i),
      mem = n.cls.flatMap((c, k) => (c === n.cls[i] && k !== i ? [k] : [])),
      names = mem.map((k) => n.names[k]);
    st.start([], { label: '問題の図', goal: this.start(p), desc: `ふちの辺は、組み立てると**2本ずつ**くっつく。どの辺とどの辺がくっつくかを、順に見つける`, fig: this.fig(p) });
    zipSteps(st, n, zs, {}, 'p', i);
    const hi: NHi = { pts: true, v: { [i]: 'a', ...Object.fromEntries(mem.map((k) => [k, 'e' as Pen])) } };
    const oth = [...n.names].filter((c) => c !== X && !names.includes(c));
    const near = [at(n, i + 1), at(n, i - 1), at(n, i + 3), at(n, i - 3)].map((k) => n.names[k]).filter((c) => oth.includes(c));
    st.add(say(names.length ? `点 $#a{${X}}$ と重なるのは $#e{${names.join(', ')}}$` : `点 $#a{${X}}$ と重なる点は**ない**`), {
      label: '折ってたしかめる',
      goal: `点 $${X}$ と重なる点を、まとめて答える`,
      desc: names.length ? `とじた辺のはしの点をつなぐと、$${[X, ...names].join('$、$')}$ が1つの頂点になる` : `$${X}$ の両どなりの辺どうしが、くっついた。だから、$${X}$ はほかの点と重ならず、1点だけで頂点になる`,
      ...foldShot(n, hi, `組み立てた${n.name}`),
      quiz: choose(`点 $${X}$ と重なる点は？`, names.length ? names.map((c) => `$${c}$`).join('、') : 'ない', [
        names.length > 1 && [`$${names[0]}$ だけ`, 'ほかにもあるよ。とじた辺のはしの点を、ぜんぶ見よう'],
        names.length === 0 && [`$${near[0]}$`, `$${X}$ のとなりの点だよ。辺でつながった点どうしは、重ならないよ`],
        ...near.slice(names.length ? 0 : 1).map((c) => [`$${c}$`, 'とじた辺で、重なった点の組を思い出そう'] as Pair),
        names.length > 0 && ['ない', '赤い点線で結んだ点を見よう'],
      ]),
      why: why('重なる点は、いくつあるの？', '1つの頂点に集まる**面の数**と、展開図の中で切りはなされた所の数で決まる。', [{ play: [0, 0.4, 0.75, 1].map((t) => netFig(n, t, hi)), note: names.length ? '色のついた点が、1つに集まる' : '青い点は、ほかの点と重ならない' }], '1つ見つけて、終わりにしない。重なる点は、2つ以上あることも、ないこともある。'),
    });
    return st.done({ answer: names.length ? `点 $${names.join('$、点 $')}$` : '重なる点は**ない**', check: names.length ? `くっつく2つの辺は、長さが等しい。${names.length > 1 ? `$${X}$ から順にたどっても、$${names.join('$、$')}$ に着く` : `$${names[0]}$ から見ても、重なるのは $${X}$ だけ`}` : `$${X}$ のまわりに、面が${cntAt(n, i)}つそろっている。もう、ほかの点が入る所はない`, doneGoal: '重なる点がぜんぶ分かった' });
  },
  make(t) {
    const k = t.pick([...CUBE_KEYS, 'box', 'box', 'tri', 'tri', 'pyr', 'pyr', 'ta', 'tb', 'oc', 'oc']),
      n = netOf(k);
    let i = t.ri(0, n.rim.length - 1);
    if (n.cls.filter((c) => c === n.cls[i]).length === 1 && t.chance(0.7)) i = at(n, i + 1);
    return vals('netp', [], [k, n.names[i].toLowerCase()]);
  },
};
interface NE {
  n: Net;
  e: number;
  nm: string;
}
const nete: Sub<NE> = {
  kind: {
    k: 'nete',
    name: '重なる辺',
    group: G1,
    sub: '組み立てたとき、くっつく辺をさがす',
    form: '{a}の展開図。\n辺 {b}{c} と重なる辺は？',
    f: [],
    o: [opt('展開図', NET_OPT), letters('辺のはしの点', 'N'), letters('もう1つの点', 'N')],
    ex: [vals('nete', [], ['tri', 'c', 'd']), vals('nete', [], ['c7', 'e', 'f']), vals('nete', [], ['oc', 'b', 'c']), vals('nete', [], ['c1', 'a', 'b'])],
    note: '点の名前は、いちばん上の段の左から、反時計回りに A、B、C、…。となりあう2つの点をえらぶ',
  },
  read(v) {
    const n = netOf(rOpt(v, 0, Object.keys(NET_OPT))),
      a = rLet(v, 1),
      b = rLet(v, 2),
      i = n.names.indexOf(a),
      j = n.names.indexOf(b),
      L = n.names[n.names.length - 1];
    if (i < 0 || j < 0) throw new UserError(`この展開図のふちの点は、A から ${L} までです。点を、えらびなおしてください`);
    if (i === j) throw new UserError('辺のはしは、ちがう2つの点をえらんでください');
    const e = at(n, i + 1) === j ? i : at(n, j + 1) === i ? j : -1;
    if (e < 0) throw new UserError(`${a}${b} は、展開図のふちの辺ではありません。A と B、B と C、… のように、ふちでとなりあう2つの点をえらんでください`);
    return { n, e, nm: rimE(n, e) };
  },
  blank: (v) => (NET_OPT[v.o[0]] ? netFig(netOf(v.o[0]), 0, { pts: true }) : null),
  fig: (p) => netFig(p.n, 0, { pts: true, e: { [p.e]: 'a' } }, `${p.n.name}の展開図。辺 ${p.nm} に色をつけた図`),
  text: (p) => `${p.n.name}の展開図で、辺 ${p.nm} と重なる辺`,
  ask: (p) => ({ text: `図は、**${p.n.name}**の展開図。組み立てたとき、辺 $${p.nm}$ と重なる辺は？` }),
  start: (p) => `辺 $${p.nm}$ と重なる辺をさがす`,
  solve(p) {
    const { n, e, nm } = p,
      st = steps(),
      m = n.mate[e],
      mm = rimE(n, m),
      zs = zipsFor(n, (z) => z.i === e || z.j === e);
    st.start([], { label: '問題の図', goal: this.start(p), desc: `ふちの辺は、組み立てると**2本ずつ**くっつく。すきまがある所から、順にとじていく`, fig: this.fig(p) });
    zipSteps(st, n, zs, {}, 'e', e);
    const fold: NHi = { pts: true, e: { [e]: 'a', [m]: 'e' }, v: Object.fromEntries([e, at(n, e + 1), m, at(n, m + 1)].map((k) => [k, 'e' as Pen])) };
    /* rim[e] は mate の終わりの点と、rim[e+1] は mate の始まりの点と重なる */
    let [a, b, c, d] = [n.names[e], n.names[at(n, e + 1)], n.names[at(n, m + 1)], n.names[m]];
    /* となりどうしの辺なら、1つのはしは同じ点。ちがう点の組のほうを、a と c にする */
    if (a === c) [a, b, c, d] = [b, a, d, c];
    const ends = b === d ? `$${b}$ は、どちらの辺にもある点。もう一方のはしの $${a}$ と $${c}$ が重なる` : `$${a}$ は $${c}$ と、$${b}$ は $${d}$ と重なる`;
    st.add(say(`#a{辺$${nm}$} と重なるのは #e{**辺**$${mm}$}`), {
      label: '折ってたしかめる',
      goal: '組み立てて、くっつくことをたしかめる',
      desc: `${ends}。だから、辺$${nm}$ と辺$${mm}$ が、1本の辺になる`,
      ...foldShot(n, fold, `組み立てた${n.name}`),
      quiz: choose(`$${a}$ と重なる点は？`, `$${c}$`, [b !== d && [`$${d}$`, `$${d}$ は、もう1つのはし $${b}$ と重なるよ`], [`$${b}$`, `$${a}$ と $${b}$ は、同じ辺の両はしだよ`]]),
      why: whyZip(n, zs[zs.length - 1]),
    });
    return st.done({ answer: `辺 $${mm}$`, check: `重なる辺は、長さが等しい。${ends}`, doneGoal: '重なる辺が分かった' });
  },
  make(t) {
    const k = t.pick([...CUBE_KEYS, 'box', 'box', 'tri', 'tri', 'pyr', 'ta', 'tb', 'oc', 'oc']),
      n = netOf(k),
      i = t.ri(0, n.rim.length - 1),
      s = [n.names[i], n.names[at(n, i + 1)]].sort().map((c) => c.toLowerCase());
    return vals('nete', [], [k, ...s]);
  },
};

/* ======== 円柱・円錐の展開図 ======== */

const pi = (q: Rat): string => (qeq(q, Q(1)) ? 'π' : `${n$(q)}π`);
const picm = (q: Rat): string => `${pi(q)}'cm'`;
const dbl = (q: Rat): Rat => qmul(q, Q(2));
const FPAD: [number, number, number, number] = [22, 34, 22, 34];
interface CyO {
  r?: string;
  h?: string;
  /** 側面の横の長さ */
  w?: string;
  rim?: boolean;
  alt?: string;
}
function cylFig(r: number, h: number, t: number, o: CyO = {}): Scene {
  const k = Math.min(1.9, Math.max(0.5, h / r)),
    R = 1.6,
    H = R * k * 1.3;
  const c = openCyl('c', R, H, t, { fill: 0.1 });
  const a = c.at;
  const els: El[] = [...c.els];
  if (o.r) els.push(seg('rr', a.b, a.br, { pen: 'b', w: 2.4 }), t > 0.5 ? txt('rt', a.br, o.r, { pen: 'b', size: 15, dx: 7, anchor: 'l', bold: true }) : txt('rt', [(a.b[0] + a.br[0]) / 2, a.b[1]], o.r, { pen: 'b', size: 15, dy: 12, bold: true, box: true }));
  if (o.rim && t > 0.98) els.push(circ('rim', a.b, R, { pen: 'e', w: 3.6 }));
  if (o.h) els.push(t > 0.5 ? dim('hh', a.s0, a.t0, o.h, { pen: 'c', off: 16 }) : dim('hh', [a.br[0], a.b[1]], [a.br[0], a.b[1] + (a.a[1] - a.b[1])], o.h, { pen: 'c', off: -16 }));
  if (o.w && t > 0.98) els.push(seg('ww', a.s0, a.s1, { pen: 'e', w: 3.6 }), txt('wt', [(a.s0[0] + a.s1[0]) / 2, a.s0[1]], o.w, { pen: 'e', size: 16, dy: -13, bold: true }));
  return { view: c.view, h: 214, pad: FPAD, els, alt: o.alt ?? (t > 0.5 ? '円柱の展開図。側面は長方形、底面は2つの円' : '円柱の見取図') };
}
const whyCyl: Why = why('なぜ、横の長さが円周と同じなの？', '側面の長方形を丸めると、上と下の円の**ふち**に、ぴったり1まわりする。だから、横の長さは底面の円周と同じ。', [{ play: [0, 0.35, 0.7, 1].map((t) => cylFig(3, 5, t, { rim: true, w: t > 0.98 ? '1まわりぶん' : undefined })), note: '側面をひらくと、円のふちが、まっすぐのびて長方形の横になる' }, { text: 'かんづめのラベルをはがして広げると、長方形になる。ラベルの横は、かんのまわりの長さ。' }], '横の長さは、**直径**ではない。直径は、円の中をまっすぐ通る長さ。');
const cyl: Sub<{ r: Rat; h: Rat }> = {
  kind: { k: 'cyl', name: '円柱の側面', group: G2, sub: '展開図の、長方形のたてと横', form: '底面の半径 {0} cm、\n高さ {1} cm の円柱。\n側面の長方形の、たてと横は？', f: [lenField('半径'), lenField('高さ')], ex: [vals('cyl', [3, 5], []), vals('cyl', [4, 10], []), vals('cyl', ['2.5', 6], [])] },
  read: (v) => ({ r: rLen(v, 0, '半径'), h: rLen(v, 1, '高さ') }),
  fig: (p) => cylFig(num(p.r), num(p.h), 0, { r: cm(p.r), h: cm(p.h) }),
  text: (p) => `半径${n$(p.r)}cm、高さ${n$(p.h)}cmの円柱の側面の展開図`,
  ask: (p) => ({ text: `底面の半径 $${cm(p.r)}$、高さ $${cm(p.h)}$ の円柱がある。展開図をかくとき、**側面の長方形のたてと横**は、それぞれ何 cm？` }),
  start: () => '側面の長方形のたてと横を求める',
  solve(p) {
    const st = steps(),
      F = (t: number, o: CyO = {}): Scene => cylFig(num(p.r), num(p.h), t, o),
      W = dbl(p.r);
    st.start([], { label: '問題の図', goal: this.start(p), desc: '側面は曲がった面。切ってひらくと、平らな**長方形**になる', fig: this.fig(p) });
    st.add(eq('"たて"', `#c{${cm(p.h)}}`), { label: '側面をひらく', goal: '展開図をかいて、たての長さを見る', desc: `長方形のたては、円柱の**高さ**と同じ $${cm(p.h)}$`, fig: F(1, { h: cm(p.h), r: cm(p.r) }), tween: (t) => F(t), ms: 2400, quiz: chooseVal('長方形のたての長さは？', `$${cm(p.h)}$`, [[`$${cm(p.r)}$`, 'それは、底面の半径だよ。たては、円柱のどこの長さかな？'], [`$${cm(W)}$`, 'それは、底面の直径だよ'], [`$${cm(qadd(p.h, W))}$`, '底面の円は、長方形のたてには入らないよ']]), why: whyCyl });
    st.add(eq('"横"', '"底面の円周"'), { label: '横と等しい長さは？', goal: '長方形の横が、どこの長さかを見つける', desc: '長方形を丸めてもどすと、横は#e{円のふち}に1まわりぴったり重なる', fig: F(1, { rim: true, w: '横', alt: '側面の長方形の横と、底面の円周に色をつけた図' }), tween: (t) => F(Math.abs(1 - 2 * t) ** 0.8, {}), ms: 3000, quiz: quiz('長方形の横は、どこの長さと同じ？', '底面の円周', [['底面の直径', 'ラベルをまくところを思いうかべよう。円の**まわり**を1周するよ'], ['円柱の高さ', 'それは、たての長さだよ']]), why: whyCyl });
    st.add(eq('"横"', `2π×${n$(p.r)}=#e{${picm(W)}}`), { label: '円周を計算する', goal: '底面の円周を計算する', desc: `円周は「直径 × $π$」。直径は $${n$(p.r)}×2=${n$(W)}$ だから $${picm(W)}$`, fig: F(1, { rim: true, w: picm(W), h: cm(p.h), alt: '側面の長方形の、横の長さが分かった図' }), quiz: chooseVal('底面の円周は？', `$${picm(W)}$`, [[`$${picm(p.r)}$`, '円周は、**直径** × $π$ だよ。半径を2倍しよう'], [`$${picm(qmul(p.r, p.r))}$`, 'それは、円の面積の計算だよ'], [`$${cm(W)}$`, 'それは直径。円周は、その $π$ 倍だよ']]), why: why('円周は、どうやって求める？', '円周 ＝ 直径 × $π$ ＝ $2π$ × 半径。', [{ text: `半径 $${n$(p.r)}$ の円なら、直径は $${n$(W)}$。円周は、直径の約 $3.14$ 倍の長さ。` }]) });
    return st.done({ answer: `たて $${cm(p.h)}$、横 $${picm(W)}$`, check: `$π$ を約 $3.14$ とすると、横は約 $${n$(Math.round(num(W) * 3.14 * 10) / 10)}'cm'$。直径 $${cm(W)}$ の3倍より少し長く、合っている`, doneGoal: 'たてと横が分かった' });
  },
  make: (t) => vals('cyl', [t.ri(2, 9), t.ri(3, 15)], []),
};
const cylr: Sub<{ w: Rat; h: Rat }> = {
  kind: { k: 'cylr', name: '側面から底面の半径', group: G2, sub: '円柱の側面の横から、半径を求める', form: '円柱の側面の展開図は、\nたて {0} cm、横 {1}π cm の長方形。\n底面の半径は？', f: [lenField('たて'), lenField('横（πの前の数）')], ex: [vals('cylr', [5, 6], []), vals('cylr', [8, 10], []), vals('cylr', [4, 7], [])] },
  read: (v) => ({ h: rLen(v, 0, 'たて'), w: rLen(v, 1, '横（πの前の数）') }),
  fig: (p) => cylFig(num(p.w) / 2, num(p.h), 1, { h: cm(p.h), w: picm(p.w) }),
  text: (p) => `側面がたて${n$(p.h)}cm、横${n$(p.w)}πcmの円柱の半径`,
  ask: (p) => ({ text: `円柱の展開図で、側面の長方形は、たて $${cm(p.h)}$、横 $${picm(p.w)}$（底面の円周の向き）。**底面の半径**は何 cm？` }),
  start: () => '底面の半径を求める',
  solve(p) {
    const st = steps(),
      r = qdiv(p.w, Q(2)),
      F = (t: number, o: CyO = {}): Scene => cylFig(num(r), num(p.h), t, o);
    st.start([], { label: '問題の図', goal: this.start(p), desc: '長方形を丸めると円柱になる。横の長さが、底面の円を1まわりする', fig: this.fig(p) });
    st.add(eq('"底面の円周"', `#e{${picm(p.w)}}`), { label: '等しい長さを見つける', goal: '底面の円周の長さを知る', desc: `長方形の横 $${picm(p.w)}$ が、そのまま底面の**円周**`, fig: F(1, { rim: true, w: picm(p.w), alt: '側面の横と、底面の円周に色をつけた図' }), tween: (t) => F(Math.abs(1 - 2 * t) ** 0.8), ms: 3000, quiz: quiz(`横の長さ $${picm(p.w)}$ と等しいのは？`, '底面の円周', [['底面の直径', '長方形を丸めると、横は円の**まわり**を1周するよ'], ['底面の半径', '長方形を丸めると、横は円の**まわり**を1周するよ']]), why: whyCyl });
    st.add(eq('"直径"', `${pi(p.w)}÷π=${cm(p.w)}`), { label: '直径を求める', goal: '円周から、直径を求める', desc: `円周 ＝ 直径 × $π$ だから、$π$ でわると直径になる`, fig: F(1, { rim: true, alt: '底面の円に色をつけた展開図' }), why: why('なぜ、π でわるの？', '円周は、直径の $π$ 倍。だから、円周を $π$ でわると直径にもどる。', [{ text: `直径が $${cm(p.w)}$ の円の円周は $${n$(p.w)}×π=${picm(p.w)}$。` }]), quiz: chooseVal('円周から直径を求めるには？', '$π$ でわる', [['$2$ でわる', '円周 ＝ 直径 × $π$ だったね。$π$ をかける前にもどそう'], ['$π$ をかける', '直径に $π$ をかけたものが、円周だよ']]) });
    st.add(eq('"半径"', `${n$(p.w)}÷2=#b{${cm(r)}}`), { label: '半径を求める', goal: '直径を半分にして、半径を求める', desc: '半径は、直径の半分', fig: F(0, { r: cm(r), h: cm(p.h) }), tween: (t) => F(1 - t), ms: 2200, quiz: chooseVal('底面の半径は？', `$${cm(r)}$`, [[`$${cm(p.w)}$`, 'それは直径だよ。半径は、その半分'], [`$${cm(dbl(p.w))}$`, '2倍ではなく、半分にしよう'], [`$${picm(r)}$`, '$π$ は、もうわったあとだよ']]) });
    return st.done({ answer: `$${cm(r)}$`, check: `半径 $${cm(r)}$ の円周は $2π×${n$(r)}=${pi(p.w)}$。長方形の横と等しい`, doneGoal: '底面の半径が分かった' });
  },
  make: (t) => vals('cylr', [t.ri(3, 12), t.ri(2, 9) * 2], []),
};

interface CoO {
  r?: string;
  l?: string;
  arc?: string;
  ang?: string;
  rim?: boolean;
  /** 底面の円周だけに色をつける */
  circ?: boolean;
  full?: boolean;
  /** 頂点を通らないひも：0 はたるんだ道、1 はまっすぐ */
  rope?: number;
  ropeT?: string;
  tri?: boolean;
  A?: boolean;
  alt?: string;
}
/** 円錐の側面を t だけひらいた図 */
function coneFig(r: number, l: number, t: number, o: CoO = {}): Scene {
  const q = Math.min(0.93, Math.max(0.09, r / l)),
    L = 3,
    R = L * q;
  const c = openCone('c', R, L, t, { fill: 0.1, open: o.rope !== undefined && t > 0.02 ? true : undefined }),
    a = c.at,
    B = Math.PI * q;
  const flat = t > 0.98;
  const els: El[] = [...c.els];
  const onArc = (f: number, k: number = 1): P2 => [a.a[0] + L * k * Math.sin(B * f), a.a[1] - L * k * Math.cos(B * f)];
  let view: View = c.view;
  if (o.full && flat) {
    els.unshift(circ('full', a.a, L, { pen: 'g', dash: true, w: 1.6 }));
    view = { ...view, x0: Math.min(view.x0, a.a[0] - L), x1: Math.max(view.x1, a.a[0] + L), y1: Math.max(view.y1, a.a[1] + L) };
  }
  if (flat && o.ang) els.push(ang('an', a.p0, a.a, a.p1, { pen: 'a', reflex: q > 0.5 }), angTxt('ant', a.p0, a.a, a.p1, o.ang, { pen: 'a', size: 15, bold: true, reflex: q > 0.5, ...(q < 0.2 ? { d: 62 } : {}) }));
  if (o.l) {
    if (flat) {
      /* 半径の文字は、おうぎ形の外がわ（右の辺の外）に置く */
      const u: P2 = [a.p1[0] - a.a[0], a.p1[1] - a.a[1]];
      els.push(txt('lt', [a.a[0] + u[0] * 0.55, a.a[1] + u[1] * 0.55], o.l, { pen: 'c', size: 15, bold: true, box: true, dx: Math.cos(B) * 20, dy: -Math.sin(B) * 13 }));
    }
    else els.push(txt('lt', [(a.a[0] + R) / 2, (a.a[1] + a.b[1]) / 2], o.l, { pen: 'c', size: 15, bold: true, dx: 10, dy: -8, anchor: 'l' }), seg('ll', a.a, [silX(a, R), a.b[1]], { pen: 'c', w: 2.6 }));
  }
  if (o.r && (o.rope === undefined || !flat)) els.push(seg('rr', a.b, a.br, { pen: 'b', w: 2.4 }), flat && q < 0.55 ? txt('rt', a.br, o.r, { pen: 'b', size: 15, dx: 7, anchor: 'l', bold: true }) : txt('rt', [(a.b[0] + a.br[0]) / 2, a.b[1]], o.r, { pen: 'b', size: 15, dy: flat ? -10 : 14, bold: true, box: !flat, ...(R < 0.7 ? { dx: 24 } : {}) }));
  if (o.circ && flat) els.push(circ('rim', a.b, R, { pen: 'e', w: 3.4 }));
  if (o.rim && flat) els.push(...(o.rope === undefined ? [circ('rim', a.b, R, { pen: 'e', w: 3.4 })] : []), curve('arc', Array.from({ length: 41 }, (_, i) => onArc(-1 + i / 20)), { pen: 'e', w: 3.4 }));
  if (o.arc && flat) {
    const f = o.rope !== undefined ? 0 : q > 0.5 ? 0.62 : 0.72,
      p = onArc(f);
    els.push(txt('at', p, o.arc, { pen: 'e', size: 15, bold: true, dx: 10 + 8 * Math.sin(B * f), dy: 12 * Math.cos(B * f) + 4, anchor: Math.sin(B * f) > 0.2 ? 'l' : 'c', box: true }));
  }
  if (o.rope !== undefined) {
    /* 展開図の上の道を、円錐の上の道にもどす：母線の角 b と、頂点からのきょり rho */
    const cam: Cam = { yaw: 0, pitch: 20 * (1 - t) },
      al0 = Math.asin(R / L),
      al = al0 + (Math.PI / 2 - al0) * t,
      w = (Math.PI / 2) * t,
      rot = (y: number, z: number): P3 => [0, y * Math.cos(w) - z * Math.sin(w), y * Math.sin(w) + z * Math.cos(w)],
      ax = rot(0, -1),
      fr = rot(-1, 0),
      top = Math.sqrt(L * L - R * R),
      k = Math.sin(al0) / Math.sin(al);
    const P = (th: number, rho: number): P3 => {
      const b = (th / Math.sin(al0)) * k,
        ca = Math.cos(al),
        sa = Math.sin(al);
      return [rho * sa * Math.sin(b), rho * (ax[1] * ca + fr[1] * sa * Math.cos(b)), top + rho * (ax[2] * ca + fr[2] * sa * Math.cos(b))];
    };
    const N = 48,
      half = Math.min(B, Math.PI * 0.499);
    /* たるんだ道：まっすぐな線から、はっきりずれる深さにする */
    const sag = 1 - Math.cos(half),
      deep = half < 0.9 ? sag + 0.17 : sag * 0.55;
    const pts = Array.from({ length: N + 1 }, (_, i) => {
      const th = -B + (2 * B * i) / N;
      const str = (L * Math.cos(half)) / Math.cos((th / B) * half),
        loose = L * (1 - deep * Math.cos((th / B) * (Math.PI / 2)));
      return { th, rho: lerp(loose, str, o.rope!) };
    });
    const pr = pts.map((s) => view3(P(s.th, s.rho), cam)),
      V = view3([0, 0, top], cam);
    const cr = (i: number): number => (pr[i][0] - V[0]) * (pr[i + 1][1] - V[1]) - (pr[i][1] - V[1]) * (pr[i + 1][0] - V[0]);
    /* 見えている側は、まん中（手前）と同じ向き */
    const sg = Math.sign(cr(N / 2));
    let run: P2[] = [pr[0]],
      vis = Math.sign(cr(0)) === sg,
      k2 = 0;
    const push = (): void => void (run.length > 1 && els.push(curve(`rp${k2++}`, run, { pen: 'e', w: vis ? 3 : 2, dash: !vis, enter: 'none' })));
    for (let i = 0; i < N; i++) {
      const s = Math.sign(cr(i)) === sg;
      if (s !== vis) push(), (run = [pr[i]]), (vis = s);
      run.push(pr[i + 1]);
    }
    push();
    if (o.tri && flat) els.push(poly('tri', [a.a, a.p0, a.p1], { pen: 'd', fill: 0.2, w: 2 }));
    if (o.A !== false) {
      els.push(dotp('dA', pr[0], { pen: 'e', r: 4 }), txt('nA', pr[0], 'A', flat ? { dx: -8, dy: 13, size: 15 } : { dy: -13, dx: 0, size: 15, box: true }));
      if (flat) els.push(dotp('dB', pr[N], { pen: 'e', r: 4 }), txt('nB', pr[N], 'A′', { dx: 9, dy: 13, size: 15 }));
    }
    if (o.ropeT && flat) els.push(txt('rl', [(pr[0][0] + pr[N][0]) / 2, (pr[0][1] + pr[N][1]) / 2], o.ropeT, { pen: 'e', size: 16, bold: true, dy: -13 }));
  }
  if (flat || t < 0.02) els.push(txt('nO', a.a, 'O', { dy: flat && q > 0.5 ? 13 : -12, size: 14 }));
  return { view, h: 224, pad: FPAD, els, alt: o.alt ?? (flat ? '円錐の展開図。側面はおうぎ形、底面は円' : '円錐の見取図') };
}
/** 見取図の、右の輪かくの足もと */
const silX = (a: Record<string, P2>, R: number): number => a.b[0] + R * 0.985;
const whyArc = (r: number, l: number): Why => why('なぜ、弧の長さと円周が等しいの？', '側面のおうぎ形を丸めると、**弧**が底面の円の**ふち**に、ぴったり1まわりする。', [{ play: [0, 0.35, 0.7, 1].map((t) => coneFig(r, l, t, { rim: true })), note: '組み立てると、弧と円周が重なる。だから、長さが等しい' }], '弧の長さは、底面の**直径**でも、母線でもない。');
const chkAngle = (r: Rat, l: Rat): void => {
  if (num(l) <= num(r)) throw new UserError('母線は、底面の半径より長くしてください。母線が半径以下だと、とがった立体になりません');
};
interface Cn {
  r: Rat;
  l: Rat;
  arc: boolean;
}
const cone: Sub<Cn> = {
  kind: { k: 'cone', name: '円錐の側面', group: G2, sub: 'おうぎ形の弧の長さと中心角', form: '底面の半径 {0} cm、\n母線 {1} cm の円錐。\n側面のおうぎ形の{a}は？', f: [lenField('半径'), lenField('母線')], o: [opt('求めるもの', { ang: '中心角', arc: '弧の長さ' })], ex: [vals('cone', [2, 6], ['ang']), vals('cone', [3, 8], ['ang']), vals('cone', [4, 9], ['arc']), vals('cone', [5, 6], ['ang'])] },
  read(v) {
    const r = rLen(v, 0, '半径'),
      l = rLen(v, 1, '母線');
    chkAngle(r, l);
    return { r, l, arc: rOpt(v, 0, ['ang', 'arc']) === 'arc' };
  },
  fig: (p) => coneFig(num(p.r), num(p.l), 0, { r: cm(p.r), l: cm(p.l) }),
  text: (p) => `半径${n$(p.r)}cm、母線${n$(p.l)}cmの円錐の、側面の${p.arc ? '弧の長さ' : '中心角'}`,
  ask: (p) => ({ text: `底面の半径 $${cm(p.r)}$、母線 $${cm(p.l)}$ の円錐がある。展開図で、側面の**おうぎ形の${p.arc ? '弧の長さ' : '中心角'}**を求めよう。` }),
  start: (p) => `おうぎ形の${p.arc ? '弧の長さ' : '中心角'}を求める`,
  solve(p) {
    const st = steps(),
      R = num(p.r),
      L = num(p.l),
      F = (t: number, o: CoO = {}): Scene => coneFig(R, L, t, o),
      C = dbl(p.r),
      D = dbl(p.l),
      a = qdiv(qmul(p.r, Q(360)), p.l);
    openCone1(st, p, F, this.start(p));
    st.add(eq('"底面の円周"', `2π×${n$(p.r)}=#e{${picm(C)}}`), circStep(p.r, F(1, { r: cm(p.r), l: cm(p.l), circ: true, alt: '底面の円周に色をつけた展開図' })));
    st.add(eq('"弧の長さ"', `#e{${picm(C)}}`), arcStep(p, F, picm(C)));
    if (p.arc) return st.done({ answer: `$${picm(C)}$`, check: `母線 $${cm(p.l)}$ の円を1まわりすると $2π×${n$(p.l)}=${picm(D)}$。弧は、それより短いので合っている`, doneGoal: '弧の長さが分かった' });
    st.add(eq('"円全体の円周"', `2π×${n$(p.l)}=${picm(D)}`), { label: '円全体の円周を出す', goal: 'おうぎ形のもとの円の、円周を求める', desc: `おうぎ形は、半径が**母線** $${cm(p.l)}$ の円の一部。円全体の円周は $${picm(D)}$`, fig: F(1, { rim: true, l: cm(p.l), full: true, arc: picm(C), alt: 'おうぎ形のもとの円を点線でかいた図' }), quiz: chooseVal('おうぎ形のもとの円の、円周は？', `$${picm(D)}$`, [[`$${picm(C)}$`, 'それは底面の円周。もとの円の半径は、母線だよ'], [`$${picm(p.l)}$`, '円周は、**直径** × $π$ だよ'], [`$${picm(qadd(C, D))}$`, 'もとの円の半径は、母線の長さだけだよ']]), why: why('もとの円の半径は、なぜ母線なの？', '頂点 $O$ から底面のふちまでは、どこも母線の長さ。だから、ひらくと $O$ が中心、母線が半径のおうぎ形になる。', [{ play: [0, 0.5, 1].map((t) => F(t, { l: t === 0 || t === 1 ? cm(p.l) : undefined })), note: '母線の長さは、ひらいても変わらない' }], '底面の半径と、おうぎ形の半径（母線）を、とりちがえない。') });
    st.add(eq('"中心角"', `360×[${pi(C)}/${pi(D)}]=#a{${n$(a)}°}`), {
      label: '中心角を求める',
      goal: '弧が、円全体のどれだけかを使う',
      desc: `弧は、円全体の $[${pi(C)}/${pi(D)}]=${fracS(qdiv(p.r, p.l))}$。中心角も、$360°$ の同じ割合になる`,
      fig: F(1, { rim: true, l: cm(p.l), full: true, arc: picm(C), ang: `${n$(a)}°`, alt: '中心角が分かった、おうぎ形の図' }),
      quiz: chooseVal('おうぎ形の中心角は？', `$${n$(a)}°$`, [[`$${n$(qsub(Q(360), a))}°$`, 'それは、のこりの角だよ。弧のあるほうを見よう'], [`$${n$(qdiv(a, Q(2)))}°$`, '$360°$ の割合だよ。$180°$ で計算していないかな？'], num(a) < 180 && [`$${n$(dbl(a))}°$`, '弧は「円周」、円全体も「円周」。どちらも $2π$ をつけてくらべよう'], [`$180°$`, '円全体の、半分になっているかな？'], ['$360°$', 'それは円全体だよ。弧は、その一部だけだね']]),
      why: why('なぜ、弧の割合で角が分かるの？', '1つの円では、中心角が2倍になると、弧の長さも2倍になる（**比例**）。だから、割合が同じ。', [{ text: `弧が、円全体の $${fracS(qdiv(p.r, p.l))}$ なら、角も $360°$ の $${fracS(qdiv(p.r, p.l))}$。` }], '$2π$ が約分できるので、中心角は $360×["半径"/"母線"]$ と、まとめて計算してもよい。'),
    });
    return st.done({ answer: `$${n$(a)}°$`, check: `中心角 $${n$(a)}°$ の弧は $2π×${n$(p.l)}×${fracS(qdiv(a, Q(360)))}=${pi(C)}$。底面の円周と等しい`, doneGoal: '中心角が分かった' });
  },
  make(t) {
    const [r, l] = nice(t);
    return vals('cone', [r, l], [t.pick(['ang', 'ang', 'arc'])]);
  },
};
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
/** 条件に合うものが出るまで、えらびなおす */
function until<T>(mk: () => T, ok: (x: T) => boolean): T {
  let x = mk();
  for (let i = 0; i < 4000 && !ok(x); i++) x = mk();
  return x;
}
const fracS = (q: Rat): string => (q.d === 1 ? String(q.n) : `[${q.n}/${q.d}]`);
/** 中心角が整数になる、半径と母線 */
const nice = (t: Tools): [number, number] => until(() => [t.ri(1, 9), t.ri(3, 18)] as [number, number], ([r, l]) => r < l && (360 * r) % l === 0 && r / l > 0.12 && r / l <= 0.84);
function openCone1(st: ReturnType<typeof steps>, p: { r: Rat; l: Rat }, F: (t: number, o?: CoO) => Scene, goal: string): void {
  st.start([], { label: '問題の図', goal, desc: '側面は曲がった面。切ってひらくと、どんな形になるかを見る', fig: F(0, { r: cm(p.r), l: cm(p.l) }) });
  st.add(say('側面 → **おうぎ形**　　底面 → **円**'), { label: '展開図をかく', goal: '円錐をひらいて、展開図にする', desc: `母線にそって切って、ひらく。おうぎ形の**半径**は、母線の $${cm(p.l)}$`, fig: F(1, { r: cm(p.r), l: cm(p.l) }), tween: (t) => F(t), ms: 2600, quiz: chooseVal('おうぎ形の半径になるのは？', `母線の $${cm(p.l)}$`, [[`底面の半径の $${cm(p.r)}$`, 'おうぎ形の半径は、頂点からふちまでの長さだよ'], [`底面の直径の $${cm(dbl(p.r))}$`, '頂点から、ふちまでの長さだよ']]), why: why('側面は、なぜおうぎ形になるの？', '頂点から底面のふちまでの長さ（**母線**）が、どこも等しい。ひらくと、頂点から等しいきょりの点がならぶので、円の一部になる。', [{ play: [0, 0.35, 0.7, 1].map((t) => F(t)), note: '頂点を中心に、ひろがっていく' }], '三角形ではない。下の線は、まるい**弧**になる。') });
}
const circStep = (r: Rat, fig: Scene): Parameters<ReturnType<typeof steps>['add']>[1] => ({ label: '底面の円周を出す', goal: '底面の円の、円周を求める', desc: `円周 ＝ 直径 × $π$。直径は $${n$(r)}×2=${n$(dbl(r))}$`, fig, quiz: chooseVal('底面の円周は？', `$${picm(dbl(r))}$`, [[`$${picm(r)}$`, '円周は、**直径** × $π$ だよ。半径を2倍しよう'], [`$${picm(qmul(r, r))}$`, 'それは、円の面積の計算だよ'], [`$${cm(dbl(r))}$`, 'それは直径。円周は、その $π$ 倍だよ']]) });
const arcStep = (p: { r: Rat; l: Rat }, F: (t: number, o?: CoO) => Scene, C: string, label: string = '弧の長さにうつす'): Parameters<ReturnType<typeof steps>['add']>[1] => ({ label, goal: '弧と、底面の円周をくらべる', desc: '組み立てると、弧と円のふちが重なる。だから、**弧の長さ ＝ 底面の円周**', fig: F(1, { rim: true, arc: C, l: cm(p.l), alt: 'おうぎ形の弧と、底面の円周に色をつけた図' }), tween: (t) => F(Math.abs(1 - 2 * t) ** 0.8), ms: 3000, quiz: quiz('組み立てたとき、おうぎ形の弧と重なるのは？', '底面の円周', [['底面の直径', '丸めたところを思いうかべよう。円の**まわり**と重なるよ'], ['母線', '母線は、おうぎ形の半径になっているよ']]), why: whyArc(num(p.r), num(p.l)) });

const coner: Sub<{ a: Rat; l: Rat }> = {
  kind: { k: 'coner', name: 'おうぎ形から半径', group: G2, sub: '中心角と母線から、底面の半径', form: '円錐の側面の展開図は、\n半径 {0} cm、中心角 {1}° のおうぎ形。\n底面の半径は？', f: [lenField('おうぎ形の半径'), intField('中心角')], ex: [vals('coner', [6, 120], []), vals('coner', [9, 80], []), vals('coner', [8, 180], []), vals('coner', [12, 210], [])] },
  read(v) {
    const l = rLen(v, 0, 'おうぎ形の半径'),
      a = rList(v.f[1] ?? [], '中心角', { int: true, minLen: 1, maxLen: 1 })[0];
    if (a.n < 1 || a.n > 359) throw new UserError('中心角は、1° から 359° までにしてください。360° だと円になって、とがった立体になりません');
    return { a, l };
  },
  fig: (p) => coneFig(num(p.a) / 360, 1, 1, { l: cm(p.l), ang: `${n$(p.a)}°` }),
  text: (p) => `母線${n$(p.l)}cm、中心角${n$(p.a)}°の円錐の底面の半径`,
  ask: (p) => ({ text: `円錐の展開図で、側面は半径 $${cm(p.l)}$、中心角 $${n$(p.a)}°$ のおうぎ形。**底面の半径**は何 cm？` }),
  start: () => '底面の半径を求める',
  solve(p) {
    const st = steps(),
      k = qdiv(p.a, Q(360)),
      r = qmul(p.l, k),
      C = dbl(r),
      F = (t: number, o: CoO = {}): Scene => coneFig(num(p.a) / 360, 1, t, o);
    st.start([], { label: '問題の図', goal: this.start(p), desc: `おうぎ形の半径は、円錐の**母線** $${cm(p.l)}$`, fig: this.fig(p) });
    st.add(eq('"弧の長さ"', `2π×${n$(p.l)}×${fracS(k)}=#e{${picm(C)}}`), {
      label: '弧の長さを求める',
      goal: 'おうぎ形の弧の長さを求める',
      desc: `中心角 $${n$(p.a)}°$ は、円全体の $[${n$(p.a)}/360]${k.d === 360 ? '' : `=${fracS(k)}`}$。弧も、円周の $${fracS(k)}$`,
      fig: F(1, { rim: true, full: true, l: cm(p.l), ang: `${n$(p.a)}°`, arc: picm(C), alt: 'おうぎ形の弧に色をつけた図' }),
      quiz: chooseVal('おうぎ形の弧の長さは？', `$${picm(C)}$`, [[`$${picm(r)}$`, '円周は $2π$ × 半径だよ。2倍をわすれていないかな？'], [`$${picm(dbl(p.l))}$`, 'それは、円全体の円周だよ。その一部だけだね'], [`$${picm(qmul(qmul(p.l, p.l), k))}$`, 'それは、おうぎ形の面積の計算だよ']]),
      why: why('弧の長さは、どう求める？', 'おうぎ形は、円の一部。弧は、円全体の円周の「中心角 ÷ $360$」倍。', [{ fig: F(1, { rim: true, full: true, ang: `${n$(p.a)}°` }), note: `円全体（点線）の $${fracS(k)}$ が、おうぎ形` }]),
    });
    st.add(eq('"底面の円周"', `#e{${picm(C)}}`), arcStep({ r, l: p.l }, F, picm(C), '底面の円周にうつす'));
    st.add(eq('"底面の半径"', `${pi(C)}÷π÷2=#b{${cm(r)}}`), {
      label: '半径を求める',
      goal: '円周から、底面の半径を求める',
      desc: `円周を $π$ でわると直径 $${cm(C)}$。その半分が半径`,
      fig: F(0, { r: cm(r), l: cm(p.l) }),
      tween: (t) => F(1 - t),
      ms: 2400,
      quiz: chooseVal('底面の半径は？', `$${cm(r)}$`, [[`$${cm(C)}$`, 'それは直径だよ。半分にしよう'], [`$${cm(dbl(C))}$`, '円周 ＝ 直径 × $π$。$π$ でわって、半分にしよう'], [`$${cm(p.l)}$`, 'それは、おうぎ形の半径（母線）だよ']]),
      why: whyArc(num(p.a) / 360, 1),
    });
    return st.done({ answer: `$${cm(r)}$`, check: `$360×[${pi(C)}/${pi(dbl(p.l))}]=${n$(p.a)}$。中心角 $${n$(p.a)}°$ にもどる`, doneGoal: '底面の半径が分かった' });
  },
  make(t) {
    const [r, l] = nice(t);
    return vals('coner', [l, (360 * r) / l], []);
  },
};

/* 底面の半径と中心角から、母線をもとめる（coner の逆） */
const conel: Sub<{ r: Rat; a: Rat }> = {
  kind: { k: 'conel', name: '中心角から母線', group: G2, sub: '底面の半径と中心角から、母線', form: '底面の半径 {0} cm の円錐。\n側面のおうぎ形の中心角は {1}°。\n母線は？', f: [lenField('底面の半径'), intField('中心角')], ex: [vals('conel', [3, 120], []), vals('conel', [4, 90], []), vals('conel', [5, 180], []), vals('conel', [6, 216], [])] },
  read(v) {
    const r = rLen(v, 0, '底面の半径'),
      a = rList(v.f[1] ?? [], '中心角', { int: true, minLen: 1, maxLen: 1 })[0];
    if (a.n < 1 || a.n > 359) throw new UserError('中心角は、1° から 359° までにしてください。360° だと円になって、とがった立体になりません');
    return { r, a };
  },
  fig: (p) => coneFig(num(p.a) / 360, 1, 1, { r: cm(p.r), ang: `${n$(p.a)}°` }),
  text: (p) => `底面の半径${n$(p.r)}cm、中心角${n$(p.a)}°の円錐の母線`,
  ask: (p) => ({ text: `底面の半径が $${cm(p.r)}$ の円錐がある。展開図で、側面のおうぎ形の中心角は $${n$(p.a)}°$。**母線の長さ**は何 cm？` }),
  start: () => '母線の長さを求める',
  solve(p) {
    const st = steps(),
      k = qdiv(p.a, Q(360)),
      l = qdiv(p.r, k),
      C = dbl(p.r),
      D = dbl(l),
      an = `${n$(p.a)}°`,
      /* 母線は、これから求めるもの。答えが出るまで、図に長さを書かない */
      F = (t: number, o: CoO = {}): Scene => coneFig(num(p.a) / 360, 1, t, { ...o, l: undefined, ang: an });
    st.start([], { label: '問題の図', goal: this.start(p), desc: 'おうぎ形の**半径**が、円錐の母線。この長さを求める', fig: this.fig(p) });
    st.add(eq('"底面の円周"', `2π×${n$(p.r)}=#e{${picm(C)}}`), circStep(p.r, F(1, { r: cm(p.r), circ: true, alt: '底面の円周に色をつけた展開図' })));
    st.add(eq('"弧の長さ"', `#e{${picm(C)}}`), arcStep({ r: p.r, l }, F, picm(C)));
    st.add(eq('"円全体の円周"', `${pi(C)}÷${fracS(k)}=${picm(D)}`), {
      label: '円全体の円周を出す',
      goal: '弧から、もとの円の円周を求める',
      desc: `中心角 $${an}$ は、円全体の $[${n$(p.a)}/360]${k.d === 360 ? '' : `=${fracS(k)}`}$。弧も、円全体の $${fracS(k)}$ だから、$${fracS(k)}$ でわる`,
      fig: F(1, { rim: true, full: true, arc: picm(C), alt: 'おうぎ形のもとの円を、点線でかいた図' }),
      quiz: chooseVal('おうぎ形のもとの円の、円周は？', `$${picm(D)}$`, [[`$${picm(qmul(C, k))}$`, 'それだと、弧より短いよ。円全体は、弧より長いはずだね'], [`$${picm(C)}$`, 'それは弧の長さ。円全体の一部だよ'], [`$${picm(dbl(C))}$`, '弧は、円全体の半分になっているかな？ 中心角を見よう']]),
      why: why('なぜ、わり算になるの？', `「円全体 × $${fracS(k)}$ ＝ 弧」だから、円全体は「弧 ÷ $${fracS(k)}$」。`, [{ fig: F(1, { rim: true, full: true }), note: `点線の円全体の $${fracS(k)}$ が、弧` }, { text: '全体の $[1/3]$ が $6$ なら、全体は $6÷[1/3]=18$。これと同じ計算' }]),
    });
    st.add(eq('"母線"', `${pi(D)}÷π÷2=#c{${cm(l)}}`), {
      label: '母線を求める',
      goal: '円周から、もとの円の半径を求める',
      desc: `$π$ でわると直径 $${cm(D)}$。その半分の半径が、円錐の**母線**`,
      fig: coneFig(num(p.a) / 360, 1, 0, { r: cm(p.r), l: cm(l), alt: '組み立てた円錐に、母線の長さを書いた図' }),
      tween: (t) => coneFig(num(p.a) / 360, 1, 1 - t),
      ms: 2400,
      quiz: chooseVal('母線の長さは？', `$${cm(l)}$`, [[`$${cm(D)}$`, 'それは、もとの円の直径だよ。半分にしよう'], [`$${cm(p.r)}$`, 'それは、底面の半径だよ'], [`$${cm(dbl(D))}$`, '円周 ＝ 直径 × $π$。$π$ でわって、半分にしよう']]),
      why: why('もとの円の半径は、なぜ母線なの？', '頂点 $O$ から底面のふちまでは、どこも母線の長さ。だから、ひらくと $O$ が中心、母線が半径のおうぎ形になる。', [{ play: [0, 0.5, 1].map((t) => coneFig(num(p.a) / 360, 1, t)), note: '母線の長さは、ひらいても変わらない' }]),
    });
    return st.done({ answer: `$${cm(l)}$`, check: `$360×[${pi(C)}/${pi(D)}]=${n$(p.a)}$。中心角 $${an}$ にもどる`, doneGoal: '母線の長さが分かった' });
  },
  make(t) {
    const [r, l] = nice(t);
    return vals('conel', [r, (360 * r) / l], []);
  },
};

/* ======== short・shortt：角柱の側面を通る、最短の道 ======== */

interface Rope {
  /** 側面の横の長さ。順に通る */
  w: Rat[];
  h: Rat;
  /** 求める所（何本目の辺か。1 が、はじめの面と次の面の間） */
  at: number;
  /** 下から はかる（求めるのが、辺の下がわ） */
  low?: boolean;
  top: string[];
  bot: string[];
  /** 通る点の名前 */
  mid: string[];
  box: boolean;
}
interface RpO {
  /** 道のまがり方：0 はたるんだ道、1 はまっすぐ */
  s?: number;
  dims?: boolean;
  ans?: string;
  mark?: boolean;
  alt?: string;
}
const RCAM: Cam = { yaw: -32, pitch: 22 };
/** 側面を t だけひらいた図。はじめの面を動かさずに、次の面を手前へひらく */
function ropeFig(p: Rope, t: number, o: RpO = {}): Scene {
  const S = p.w.reduce((a, q) => a + num(q), 0),
    k = 6 / S,
    w = p.w.map((q) => Math.max(1.3, num(q) * k)),
    W = w.reduce((a, b) => a + b, 0),
    h = Math.min(p.box ? 4.6 : 3.6, Math.max(1.9, num(p.h) * k)),
    s = o.s ?? 0;
  /* 曲がる角（外角） */
  const T = p.box ? [90] : triTurns(w);
  const base = (u: number): P2[] => {
    let d = 0,
      q: P2 = [0, 0];
    const out: P2[] = [q];
    w.forEach((x, i) => {
      if (i) d += T[i - 1] * (1 - u);
      q = [q[0] + x * Math.cos(d * RAD), q[1] + x * Math.sin(d * RAD)];
      out.push(q);
    });
    return out;
  };
  /* 三角柱は、手前の2つの面が同じくらい見える向きから見る（向きを決めておくと、正三角形のとき、面がま横を向いてつぶれる） */
  const eye: Cam = p.box ? RCAM : { yaw: -T[0] / 2, pitch: 22 };
  const cam = mixCam(eye, { yaw: 0, pitch: 0 }, t);
  const b = base(t),
    v = (q: P2, z: number): P2 => view3([q[0], q[1], z], cam);
  const n = w.length;
  const vis = w.map((_, i) => {
    const [a, c, d] = [v(b[i], 0), v(b[i + 1], 0), v(b[i + 1], h)];
    return (c[0] - a[0]) * (d[1] - a[1]) - (c[1] - a[1]) * (d[0] - a[0]) > 1e-6;
  });
  const els: El[] = [];
  const order = w.map((_, i) => i).sort((x, y) => far3([(b[y][0] + b[y + 1][0]) / 2, (b[y][1] + b[y + 1][1]) / 2, 0], cam) - far3([(b[x][0] + b[x + 1][0]) / 2, (b[x][1] + b[x + 1][1]) / 2, 0], cam));
  for (const i of order) els.push(poly(`fc${i}`, [v(b[i], 0), v(b[i + 1], 0), v(b[i + 1], h), v(b[i], h)], { pen: (['a', 'c', 'd'] as Pen[])[i], fill: vis[i] ? 0.13 : 0.04, line: false }));
  /* 直方体の、ひらかない残りの辺 */
  const fade = Math.max(0, 1 - 2.2 * t);
  let nameE: P2 | null = null;
  if (p.box && fade > 0) {
    const e: P2 = [b[2][0] - b[1][0] + b[0][0], b[2][1] - b[1][1] + b[0][1]];
    els.push(seg('x1', v(b[0], h), v(e, h), { o: fade }), seg('x2', v(e, h), v(b[2], h), { o: fade }), seg('x3', v(b[0], 0), v(e, 0), { o: fade, dash: true, w: 1.5 }), seg('x4', v(e, 0), v(b[2], 0), { o: fade, dash: true, w: 1.5 }), seg('x5', v(e, 0), v(e, h), { o: fade, dash: true, w: 1.5 }));
    if (t < 0.02) {
      els.push(txt('xa', v(e, h), 'A', { dy: -11, size: 14 }));
      nameE = v(e, 0);
    }
  }
  w.forEach((_, i) => {
    els.push(seg(`tp${i}`, v(b[i], h), v(b[i + 1], h), {}), seg(`bt${i}`, v(b[i], 0), v(b[i + 1], 0), vis[i] ? {} : { dash: true, w: 1.5 }));
  });
  for (let i = 0; i <= n; i++) {
    if (i === n && !p.box && t < 0.02) continue;
    const see = (i > 0 && vis[i - 1]) || (i < n && vis[i]) || (!p.box && i === 0 && vis[n - 1]);
    els.push(seg(`ve${i}`, v(b[i], 0), v(b[i], h), see ? {} : { dash: true, w: 1.5 }));
  }
  /* 道：まっすぐなら、横に進んだ分だけ下がる。たるんだ道は、少し上を通る */
  const cum = [0];
  w.forEach((x) => cum.push(cum[cum.length - 1] + x));
  const z = cum.map((c, i) => {
    const u = 1 - c / W;
    return h * (u + (i > 0 && i < n ? (u > 0.4 ? -0.2 : 0.2) * (1 - s) : 0));
  });
  if (o.mark) els.push(seg('mk', v(b[p.at], p.low ? 0 : h), v(b[p.at], z[p.at]), { pen: 'c', w: 4.4 }));
  w.forEach((_, i) => els.push(seg(`rp${i}`, v(b[i], z[i]), v(b[i + 1], z[i + 1]), { pen: 'e', w: vis[i] ? 3 : 2, dash: !vis[i], enter: 'none' })));
  /* うしろの頂点 E の名前は、P の名前とぶつかるときは書かない */
  if (nameE) {
    const q = v(b[1], z[1]);
    if (Math.hypot(q[0] - nameE[0], q[1] - nameE[1]) > 1.3) els.push(txt('xe', nameE, 'E', { dx: -10, dy: -9, size: 14, box: true }));
  }
  const flat = t > 0.98,
    still = flat || t < 0.02;
  if (still) {
    p.mid.forEach((c, i) => {
      const q = v(b[i + 1], z[i + 1]),
        q0 = i ? v(b[i], z[i]) : null;
      if (q0 && !flat && Math.hypot(q[0] - q0[0], q[1] - q0[1]) < 0.9) return void els.push(dotp(`pd${i}`, q, { pen: 'e', r: 4 }));
      els.push(dotp(`pd${i}`, v(b[i + 1], z[i + 1]), { pen: 'e', r: 4 }), txt(`pn${i}`, v(b[i + 1], z[i + 1]), c, { ...(p.low && i === 0 ? { dx: 10, dy: -11 } : !flat && i === 1 ? { dx: 12, dy: 8 } : { dx: -10, dy: 12 }), size: 15, pen: 'e', bold: true }));
    });
    for (let i = 0; i <= n; i++) {
      if (i === n && !p.box && !flat) continue;
      const pr = i === n && !p.box ? '′' : '';
      els.push(txt(`tn${i}`, v(b[i], h), p.top[i] + pr, { dy: -12, dx: !flat && i === 0 ? -8 : 0, size: 14 }), txt(`bn${i}`, v(b[i], 0), p.bot[i] + pr, { dy: 13, dx: !flat && i === 0 ? -6 : 0, size: 14 }));
    }
    els.push(dotp('ds', v(b[0], h), { pen: 'e', r: 4 }), dotp('de', v(b[n], 0), { pen: 'e', r: 4 }));
  }
  if (flat && o.dims) {
    w.forEach((_, i) => els.push(txt(`dw${i}`, [(cum[i] + cum[i + 1]) / 2, 0], cm(p.w[i]), { dy: 14, size: 14, pen: (['a', 'c', 'd'] as Pen[])[i], bold: true })));
    els.push(dim('dh', [0, 0], [0, h], cm(p.h), { off: 16 }));
  }
  /* 立体にもどした図では、短い数のときだけ書く（せまくて、ほかの名前とぶつかるため） */
  if (o.ans && (flat || (t < 0.02 && (p.box || (p.at === 1 && !p.low)) && !o.ans.includes('/')))) els.push(txt('an', v(b[p.at], (z[p.at] + (p.low ? 0 : h)) / 2), o.ans, { dx: p.low ? -8 : 8, anchor: p.low ? 'r' : 'l', size: 15, pen: 'c', bold: true, box: true }));
  const all = (u: number): View => {
    const c = mixCam(eye, { yaw: 0, pitch: 0 }, u),
      q = base(u),
      e: P2[] = p.box && u < 0.5 ? [[q[2][0] - q[1][0] + q[0][0], q[2][1] - q[1][1] + q[0][1]]] : [];
    const a = [...q, ...e].flatMap((x) => [view3([x[0], x[1], 0], c), view3([x[0], x[1], h], c)]);
    return { x0: Math.min(...a.map((x) => x[0])), x1: Math.max(...a.map((x) => x[0])), y0: Math.min(...a.map((x) => x[1])), y1: Math.max(...a.map((x) => x[1])) };
  };
  return { view: mixView(all(0), all(1), t), h: 218, pad: [24, 36, 26, 40], els, alt: o.alt ?? (flat ? '側面をひらいた展開図と、ひもの図' : `${p.box ? '直方体' : '三角柱'}の側面に、ひもをかけた図`) };
}
/** 3辺が a, b, c の三角形をひとまわりするときの、曲がる角 */
function triTurns([a, b, c]: number[]): number[] {
  const in2 = (x: number, y: number, z: number): number => Math.acos(Math.min(1, Math.max(-1, (x * x + y * y - z * z) / (2 * x * y)))) / RAD;
  return [180 - in2(a, b, c), 180 - in2(b, c, a)];
}
const whyStraight = (play: Scene[]): Why => why('なぜ、展開図で直線になるの？', '平らな面の上で、2点を結ぶいちばん短い線は**線分**。展開図は、立体の面を切ってひらいただけなので、面の上の道の長さは変わらない。', [{ play, note: 'たるんだ道を、ぴんと引っぱると、まっすぐになる' }, { text: '学校まで行くのに、まがった道より、まっすぐな道のほうが短いのと同じ。立体のままだと、まっすぐかどうか分からない。だから、**ひらいて平らにする**。' }], '立体の図の上で、線がまっすぐに見えても、いちばん短いとはいえない。かならず展開図でたしかめる。');
const ropeName = (p: Rope): string => (p.low ? `${p.mid[p.at - 1]}${p.bot[p.at]}` : `${p.top[p.at]}${p.mid[p.at - 1]}`);
function solveRope(p: Rope, goal: string): KitSolution {
  const st = steps(),
    S = p.w.reduce((a, q) => qadd(a, q), Q(0)),
    x = p.w.slice(0, p.at).reduce((a, q) => qadd(a, q), Q(0)),
    part = p.low ? qsub(S, x) : x,
    ans = qdiv(qmul(p.h, part), S),
    nm = ropeName(p),
    n = p.w.length,
    A = p.top[0],
    E = `${p.bot[n]}${p.box ? '' : '′'}`;
  const F = (t: number, o: RpO = {}): Scene => ropeFig(p, t, o);
  st.start([], { label: '問題の図', goal, desc: `ひもは、${p.box ? '2つ' : '3つ'}の側面を順に通る。このままでは、いちばん短い通り方が分かりにくい`, fig: F(0, { alt: '立体の側面に、ひもをかけた図' }) });
  st.add(say(`ひもが通る面を、**1まいにひらく**`), {
    label: '展開図をかく',
    goal: 'ひもが通る面だけを、平らにひらく',
    desc: p.box ? `面を、辺$${p.top[1]}${p.bot[1]}$ でつないだままひらく。大きな長方形になる` : `辺$${p.top[0]}${p.bot[0]}$ で切ってひらく。右はしの $${p.top[0]}′$、$${p.bot[0]}′$ は、組み立てると $${p.top[0]}$、$${p.bot[0]}$ と重なる`,
    fig: F(1, { dims: true }),
    tween: (t) => F(t),
    ms: 2600,
    quiz: quiz('いちばん短い通り方を調べるには、どうする？', '通る面を、1まいの平面にひらく', [['見取図の上で、まっすぐな線をひく', '見取図では、面がななめにかかれているよ。本当の長さにならないね'], ['辺の上だけを通る', '面の上を、ななめに通るほうが短くなるよ']]),
    why: whyStraight([0, 0.5, 1].map((s) => F(1, { s }))),
  });
  st.add(say(`いちばん短い → **線分**$${A}${E}$`), {
    label: 'まっすぐ結ぶ',
    goal: 'はじめと終わりの点を、直線で結ぶ',
    desc: `ひもを、ぴんと引っぱる。$${A}$ と $${E}$ を結ぶ**線分**が、いちばん短い`,
    fig: F(1, { s: 1, dims: true, alt: '展開図で、2点をまっすぐに結んだ図' }),
    tween: (t) => F(1, { s: ramp(t, 0, 0.8), dims: true }),
    ms: 1800,
    quiz: quiz('ひもがいちばん短いとき、展開図ではどんな線？', `$${A}$ と $${E}$ を結ぶ線分`, [['辺のまん中を通る折れ線', 'まがった所があると、引っぱってもっと短くできるよ'], ['辺にそった折れ線', '辺にそうと、遠回りになるよ']]),
    why: whyStraight([0, 0.5, 1].map((s) => F(1, { s }))),
  });
  st.add(eq('"横の長さ"', `${p.w.map((q, i) => `#${'acd'[i]}{${n$(q)}}`).join('+')}=${cm(S)}`), {
    label: '横の長さをたす',
    goal: 'ひらいた長方形の、横の長さを求める',
    desc: `線分$${A}${E}$ は、横に $${cm(S)}$ 進む間に、下へ $${cm(p.h)}$ 下がる`,
    fig: F(1, { s: 1, dims: true, mark: true, alt: `求める長さ ${nm} に色をつけた展開図` }),
    quiz: chooseVal('ひらいた長方形の横は、ぜんぶで何 cm？', `$${cm(S)}$`, [[`$${cm(p.w[0])}$`, 'ひもが通る面は、1つだけではないよ'], n === 3 && [`$${cm(qadd(p.w[0], p.w[1]))}$`, '3つの側面を、ぜんぶたそう'], [`$${cm(qadd(S, p.h))}$`, '高さは、たての長さだよ'], [`$${cm(qmul(p.w[0], p.w[1]))}$`, '横にならんでいるから、たし算だよ']]),
  });
  const rat = qdiv(part, S);
  st.add(eq(nm, `${n$(p.h)}×[${n$(part)}/${n$(S)}]=#c{${cm(ans)}}`), {
    label: '下がる長さを求める',
    goal: `横に進んだ割合から、$${nm}$ を求める`,
    desc: `まっすぐな線だから、下がる長さは、横に進んだ長さに**比例**する。${p.low ? `$${E}$ から` : `$${A}$ から`}横に $${n$(part)}$ は、全体の $${fracS(rat)}$`,
    fig: F(1, { s: 1, dims: true, mark: true, ans: cm(ans), alt: `${nm} の長さが分かった展開図` }),
    quiz: chooseVal(`$${nm}$ の長さは？`, `$${cm(ans)}$`, [[`$${cm(qsub(p.h, ans))}$`, `それは、同じ辺の${p.low ? '上' : '下'}がわの長さだよ`], [`$${cm(qdiv(p.h, Q(2)))}$`, '横の長さがちがうから、まん中とはかぎらないよ'], [`$${cm(qdiv(p.h, Q(n + 1)))}$`, '等しく分けるのではなく、横に進んだ割合を使おう'], [`$${cm(part)}$`, 'それは、横に進んだ長さだよ']]),
    why: why('なぜ、割合で求められるの？', 'まっすぐな坂道では、横に2倍進むと、2倍下がる。下がる長さは、横の長さに**比例**する。', [{ fig: F(1, { s: 1, dims: true, mark: true }), note: `横に $${n$(S)}$ で $${n$(p.h)}$ 下がる。だから、横に $${n$(part)}$ なら、その $${fracS(rat)}$ だけ` }]),
  });
  st.add(say(`もとの立体にもどすと、辺の上の点を通る`), { label: '組み立てて見る', goal: '展開図を、もとの立体にもどす', desc: `折り目で曲がっても、面の上ではまっすぐ。$${nm}=${cm(ans)}$ の所を通る`, fig: F(0, { s: 1, mark: true, ans: cm(ans), alt: 'いちばん短いひもをかけた立体の図' }), tween: (t) => F(1 - t, { s: 1, mark: true }), ms: 2600 });
  return st.done({ answer: `$${nm}=${cm(ans)}$`, check: qeq(p.h, S) ? `ひらいた長方形は、たても横も $${cm(S)}$ の正方形。対角線は、横に進んだ分と同じだけ下がるので、合っている` : `同じ辺の、もう一方は $${n$(p.h)}-${n$(ans)}=${n$(qsub(p.h, ans))}$。$${n$(ans)}:${n$(qsub(p.h, ans))}$ と $${n$(part)}:${n$(qsub(S, part))}$ は、同じ比になっている`, doneGoal: `$${nm}$ の長さが分かった` });
}
const boxRope = (x: Rat, y: Rat, z: Rat, low: boolean): Rope => ({ w: [x, y], h: z, at: 1, low, top: ['B', 'C', 'D'], bot: ['F', 'G', 'H'], mid: ['P'], box: true });
const short: Sub<Rope> = {
  kind: { k: 'short', name: '直方体の最短の道', group: G3, sub: '2つの面を通る、いちばん短いひも', form: 'BC {0} cm、CD {1} cm、CG {2} cm の直方体。\nB から辺CGを通って H まで、最短のひも。\n{a}の長さは？', f: [lenField('BC'), lenField('CD'), lenField('CG')], o: [opt('求める長さ', { cp: 'CP', pg: 'PG' })], ex: [vals('short', [3, 2, 5], ['cp']), vals('short', [4, 2, 9], ['cp']), vals('short', [6, 4, 5], ['pg'])], note: 'ひもと辺CGの交わる点が P' },
  read: (v) => boxRope(rLen(v, 0, 'BC'), rLen(v, 1, 'CD'), rLen(v, 2, 'CG'), rOpt(v, 0, ['cp', 'pg']) === 'pg'),
  fig: (p) => ropeFig(p, 0),
  text: (p) => `直方体の B から H への最短のひもと、${ropeName(p)}`,
  ask: (p) => ({ text: `$BC=${cm(p.w[0])}$、$CD=${cm(p.w[1])}$、$CG=${cm(p.h)}$ の直方体に、点 $B$ から**辺$CG$ の上の点 $P$ を通って**点 $H$ まで、ひもをかける。ひもの長さが**いちばん短い**とき、$${ropeName(p)}$ は何 cm？` }),
  start: (p) => `最短のときの $${ropeName(p)}$ を求める`,
  solve(p) {
    return solveRope(p, this.start(p));
  },
  make(t) {
    /* 横は a:b を g 倍、高さは (a+b) を m 倍。答えは a×m になる */
    const [a, b, g, m] = until(
      () => [t.ri(1, 5), t.ri(1, 5), t.ri(1, 4), t.ri(1, 5)] as const,
      ([p, q, u, w]) => p !== q && gcd(p, q) === 1 && u !== w && Math.max(p, q) <= 3 * Math.min(p, q) && w / u >= 0.5 && w / u <= 1.5 && (p + q) * u <= 18 && (p + q) * u >= 5 && Math.min(p, q) * u >= 2,
    );
    const [x, y, z] = [a * g, b * g, (a + b) * m];
    return vals('short', [x, y, z], [t.pick(['cp', 'cp', 'pg'])]);
  },
};
const shortt: Sub<Rope> = {
  kind: { k: 'shortt', name: '三角柱を1まわり', group: G3, sub: '3つの側面を通る、いちばん短いひも', form: 'AB {0}、BC {1}、CA {2}、AD {3} cm の三角柱。\nA から辺BE、CF を通って D まで、最短のひも。\n{a}の長さは？', f: [lenField('AB'), lenField('BC'), lenField('CA'), lenField('AD')], o: [opt('求める長さ', { bp: 'BP', cq: 'CQ', pe: 'PE' })], ex: [vals('shortt', [3, 4, 5, 12], ['bp']), vals('shortt', [4, 4, 4, 9], ['cq']), vals('shortt', [5, 6, 4, 15], ['bp'])], note: 'ひもと、辺BE、辺CFの交わる点が P、Q' },
  read(v) {
    const w = ['AB', 'BC', 'CA'].map((n, i) => rLen(v, i, n)),
      h = rLen(v, 3, 'AD'),
      s = w.map(num).sort((a, b) => a - b);
    if (s[0] + s[1] <= s[2] + 1e-9) throw new UserError('その3つの長さでは、底面の三角形ができません。いちばん長い辺を、ほかの2辺の和より短くしてください');
    const o = rOpt(v, 0, ['bp', 'cq', 'pe']);
    return { w, h, at: o === 'cq' ? 2 : 1, low: o === 'pe', top: ['A', 'B', 'C', 'A'], bot: ['D', 'E', 'F', 'D'], mid: ['P', 'Q'], box: false };
  },
  fig: (p) => ropeFig(p, 0),
  text: (p) => `三角柱を1まわりする最短のひもと、${ropeName(p)}`,
  ask: (p) => ({ text: `$AB=${cm(p.w[0])}$、$BC=${cm(p.w[1])}$、$CA=${cm(p.w[2])}$、$AD=${cm(p.h)}$ の三角柱に、点 $A$ から**辺$BE$ の点 $P$、辺$CF$ の点 $Q$ を通って**点 $D$ まで、ひもを1まわりかける。**いちばん短い**とき、$${ropeName(p)}$ は何 cm？` }),
  start: (p) => `最短のときの $${ropeName(p)}$ を求める`,
  solve(p) {
    return solveRope(p, this.start(p));
  },
  make(t) {
    const g = until(() => [t.ri(3, 8), t.ri(3, 8), t.ri(3, 8), t.ri(6, 24)] as const, ([a, b, c, h]) => {
      const s = a + b + c,
        m = Math.max(a, b, c);
      return m < s - m && h !== s && (2 * h * a) % s === 0 && (2 * h * b) % s === 0 && h / s > 0.35 && h / s < 1.6;
    });
    return vals('shortt', [...g], [t.pick(['bp', 'cq', 'cq', 'pe'])]);
  },
};
interface SC {
  r: Rat;
  l: Rat;
  a: Rat;
  len: boolean;
}
const shortc: Sub<SC> = {
  kind: { k: 'shortc', name: '円錐を1まわり', group: G3, sub: '側面を1周する、いちばん短いひも', form: '底面の半径 {0} cm、母線 {1} cm の円錐。\nA から側面を1周する最短のひも。\n{a}は？', f: [lenField('半径'), lenField('母線')], o: [opt('求めるもの', { ang: '側面の中心角', len: 'ひもの長さ（60°のとき）' })], ex: [vals('shortc', [1, 6], ['len']), vals('shortc', [2, 8], ['ang']), vals('shortc', [2, 12], ['len']), vals('shortc', [3, 9], ['ang'])], note: 'ひもの長さは、母線が半径の6倍（中心角が60°）のときに求められる' },
  read(v) {
    const r = rLen(v, 0, '半径'),
      l = rLen(v, 1, '母線');
    chkAngle(r, l);
    const a = qdiv(qmul(r, Q(360)), l),
      len = rOpt(v, 0, ['ang', 'len']) === 'len';
    if (num(a) >= 180) throw new UserError('側面の中心角が 180° 以上になります。このときは、展開図で A と A′ を結ぶ線分が、おうぎ形の中を通りません。母線を、半径の2倍より長くしてください');
    if (len && num(a) !== 60) throw new UserError(`ひもの長さを求めるには、側面の中心角が 60° になるようにします。母線を、半径の6倍（${n$(qmul(r, Q(6)))} cm）にしてください`);
    return { r, l, a, len };
  },
  fig: (p) => coneFig(num(p.r), num(p.l), 0, { rope: 0, r: cm(p.r), l: cm(p.l), alt: '円錐の側面に、ひもを1まわりかけた図' }),
  text: (p) => `円錐を1まわりする最短のひもと、${p.len ? 'その長さ' : '側面の中心角'}`,
  ask: (p) => ({ text: `底面の半径 $${cm(p.r)}$、母線 $${cm(p.l)}$ の円錐がある。底面のふちの点 $A$ から、側面を1まわりして $A$ にもどるひもを、**いちばん短く**かける。${p.len ? '**ひもの長さ**は何 cm？' : '展開図の**おうぎ形の中心角**と、ひものかき方は？'}` }),
  start: (p) => (p.len ? 'いちばん短いひもの長さを求める' : '中心角と、最短のひもの線を求める'),
  solve(p) {
    const st = steps(),
      F = (t: number, o: CoO = {}): Scene => coneFig(num(p.r), num(p.l), t, { rope: 0, ...o }),
      C = dbl(p.r),
      D = dbl(p.l),
      at$ = `${n$(p.a)}°`;
    st.start([], { label: '問題の図', goal: this.start(p), desc: 'ひもは、曲がった側面の上を1まわりする。平らにひらいて考える', fig: this.fig(p) });
    st.add(say(`側面をひらく → $A$ と $A′$ は、組み立てると同じ点`), { label: '側面をひらく', goal: '側面を、おうぎ形にひらく', desc: `母線$OA$ で切ってひらく。おうぎ形の半径は、母線の $${cm(p.l)}$`, fig: F(1, { l: cm(p.l) }), tween: (t) => F(t), ms: 2800, quiz: quiz('ひらいたとき、ひものはじめと終わりの点は、どこに来る？', 'おうぎ形の弧の、両はし', [['おうぎ形の頂点', '$A$ は、底面のふちの点だよ'], ['弧のまん中', '$A$ の所で切ってひらいたよ。切り口は、左右に分かれるね']]), why: whyStraight([0, 0.5, 1].map((s) => F(1, { rope: s }))) });
    st.add(eq('"弧の長さ"', `2π×${n$(p.r)}=#e{${picm(C)}}`), { label: '弧の長さを求める', goal: '底面の円周から、弧の長さを求める', desc: `弧の長さは、底面の円周と等しい。$${picm(C)}$`, fig: F(1, { l: cm(p.l), rim: true, arc: picm(C), alt: 'おうぎ形の弧に色をつけた図' }), quiz: chooseVal('おうぎ形の弧の長さは？', `$${picm(C)}$`, [[`$${picm(D)}$`, 'それは、母線を半径とする円全体の円周だよ'], [`$${picm(p.r)}$`, '円周は、**直径** × $π$ だよ'], [`$${cm(p.l)}$`, 'それは母線。おうぎ形の半径だよ']]), why: whyArc(num(p.r), num(p.l)) });
    st.add(eq('"中心角"', `360×[${pi(C)}/${pi(D)}]=#a{${at$}}`), { label: '中心角を求める', goal: '弧の割合から、中心角を求める', desc: `円全体の円周は $2π×${n$(p.l)}=${pi(D)}$。弧は、その $${fracS(qdiv(p.r, p.l))}$ だから、角も $360°$ の $${fracS(qdiv(p.r, p.l))}$`, fig: F(1, { l: cm(p.l), rim: true, ang: at$, alt: '中心角が分かった、おうぎ形の図' }), quiz: chooseVal('中心角は？', `$${at$}$`, [[`$${n$(qmul(p.a, Q(2)))}°$`, '弧は $2π$ × 半径、円全体も $2π$ × 母線。割合は、半径 ÷ 母線だよ'], [`$${n$(qdiv(p.a, Q(2)))}°$`, '$360°$ の割合だよ。$180°$ で計算していないかな？'], ['$180°$', '円全体の、半分になっているかな？']]), why: whyArc(num(p.r), num(p.l)) });
    st.add(say(`いちばん短い → **線分**$AA′$`), { label: 'まっすぐ結ぶ', goal: 'ひもの両はしの点を、直線で結ぶ', desc: `ひもを、ぴんと引っぱる。線分$AA′$ が、いちばん短い`, fig: F(1, { rope: 1, l: cm(p.l), ang: at$, alt: '展開図で、2点をまっすぐに結んだ図' }), tween: (t) => F(1, { rope: ramp(t, 0, 0.8), l: cm(p.l), ang: at$ }), ms: 1800, quiz: quiz('いちばん短いひもは、展開図のどの線？', "線分$AA′$", [["弧$AA′$", 'それは、底面のふちにそった道。まがっているから、もっと短くできるよ'], ["$A$→$O$→$A′$ の折れ線", '頂点まで上がると、遠回りになるよ']]), why: whyStraight([0, 0.5, 1].map((s) => F(1, { rope: s }))) });
    if (p.len) {
      st.add(say(`$OA=OA′$、角 $60°$ → **正三角形**`), { label: '三角形の形を調べる', goal: '色をつけた三角形の、形を調べる', desc: `$OA$ と $OA′$ は、どちらも母線で等しい。のこりの2つの角は $(180-60)÷2=60°$ ずつ。3つの角が $60°$ だから正三角形`, fig: F(1, { rope: 1, tri: true, l: cm(p.l), ang: at$, alt: '三角形に色をつけた展開図' }), quiz: quiz("三角形$OAA′$ は、どんな三角形？", '正三角形', [['直角三角形', '3つの角を計算しよう。$90°$ の角はあるかな？'], ['ふつうの二等辺三角形', '2辺が等しいだけでなく、頂点の角が $60°$ だよ。のこりの角は？']]), why: why('なぜ、正三角形といえるの？', '2辺が等しい三角形は、その下の2つの角も等しい。頂点の角が $60°$ なら、のこりも $60°$ ずつ。', [{ text: '$180°-60°=120°$。2つの角で等しく分けると、$60°$ ずつ。3つの角がすべて等しい三角形は、正三角形。' }], '中心角が $60°$ でないときは、正三角形にはならない。') });
      st.add(eq('AA′', `OA=#e{${cm(p.l)}}`), { label: 'ひもの長さを答える', goal: '正三角形の、辺の長さを使う', desc: `正三角形の3辺は等しい。だから、ひもの長さは母線と同じ $${cm(p.l)}$`, fig: F(1, { rope: 1, tri: true, l: cm(p.l), ropeT: cm(p.l), alt: 'ひもの長さが分かった図' }), quiz: chooseVal('ひもの長さは？', `$${cm(p.l)}$`, [[`$${picm(C)}$`, 'それは、弧の長さ。底面のふちを1まわりする道だよ'], [`$${cm(D)}$`, 'それは、頂点を通って往復する長さだよ'], [`$${cm(p.r)}$`, 'それは、底面の半径だよ']]) });
      st.add(say('円錐にもどすと、手前で上に上がる道'), { label: '組み立てて見る', goal: '展開図を、円錐にもどす', desc: 'まっすぐな線が、円錐の上では、上に上がって下りてくる道になる', fig: F(0, { rope: 1, alt: 'いちばん短いひもをかけた円錐の図' }), tween: (t) => F(1 - t, { rope: 1 }), ms: 2600 });
      return st.done({ answer: `$${cm(p.l)}$`, check: `底面のふちを1まわりすると $${picm(C)}$（約 $${n$(Math.round(num(C) * 31.4) / 10)}'cm'$）。$${cm(p.l)}$ は、それより短い`, doneGoal: 'いちばん短いひもの長さが分かった' });
    }
    st.add(say('円錐にもどすと、手前で上に上がる道'), { label: '組み立てて見る', goal: '展開図を、円錐にもどす', desc: 'まっすぐな線が、円錐の上では、上に上がって下りてくる道になる', fig: F(0, { rope: 1, alt: 'いちばん短いひもをかけた円錐の図' }), tween: (t) => F(1 - t, { rope: 1 }), ms: 2600 });
    return st.done({ answer: `中心角 $${at$}$。ひもは、展開図の**線分**$AA′$`, check: `中心角 $${at$}$ の弧は $2π×${n$(p.l)}×${fracS(qdiv(p.a, Q(360)))}=${pi(C)}$。底面の円周と等しい`, doneGoal: '中心角と、最短のひもが分かった' });
  },
  make(t) {
    if (t.chance(0.5)) {
      const r = t.ri(1, 9);
      return vals('shortc', [r, r * 6], ['len']);
    }
    const [r, l] = until(() => [t.ri(1, 6), t.ri(4, 24)] as const, ([a, b]) => (360 * a) % b === 0 && b / a >= 2.5 && b / a <= 9 && b !== 6 * a);
    return vals('shortc', [r, l], ['ang']);
  },
};

export const LV4 = { isnet, netf, netp, nete, cyl, cylr, cone, coner, conel, short, shortt, shortc };
export { cylFig, coneFig, ropeFig, boxRope, whySkip };
