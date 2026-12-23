/* しきつめ模様：三角形を、どの移動で重ねるか（tile）、ある移動で重なる三角形をぜんぶさがす（tileset）。
 *
 * 重なるかどうかは、頂点の座標から機械的にさがす（三角形を三角形に重ねる動かし方は、多くて6通り。それを1つずつ調べる）。 */
import { UserError } from '../../core/step.ts';
import { centroid, cross, dirOf, dist, dot, mid, polar, rot, sub, unit, type P2 } from '../../figure/geom.ts';
import { poly, seg, txt, type El, type Pen, type Scene } from '../../figure/scene.ts';
import { choose, steps, why, type Ng } from '../../kit/build.ts';
import { say } from '../../kit/line.ts';
import { until } from '../../kit/rng.ts';
import type { KitSolution, Why } from '../../kit/theme.ts';
import { rOpt, vals } from '../../kit/vals.ts';
import { Sheet, dirT, foldOver, same, slideBy, spot, turnBy, tw, type Nm, type Path, type Seg2, type Sub, type Tw } from './base.ts';

const GROUP = '組み合わせ・応用';
const KANA = [...'アイウエオカキクケコサシスセソタチツ'];
type FK = 'sq' | 'rh' | 'hex' | 'asa';
const FKS: readonly FK[] = ['sq', 'rh', 'hex', 'asa'];
interface Pat {
  t: string;
  pt: Record<string, P2>;
  tiles: P2[][];
  /** 点 O を通り、名前のある2点を結ぶ直線（重なる三角形をさがす問題で、折り目に使うもの） */
  lines: [string, string][];
  /** 名前のある点を結ぶ線分のうち、図にかいてあるもの（真ん中の点を言うときに使う） */
  sides: [string, string][];
  shape: string;
}
const PATS: Record<FK, Pat> = (() => {
  const O: P2 = [0, 0];
  const box = (w: number, h: number): Record<string, P2> => ({ A: [-w, h], B: [-w, -h], C: [w, -h], D: [w, h], E: [0, h], F: [-w, 0], G: [0, -h], H: [w, 0], O });
  const s = box(3, 3),
    r = box(4.6, 3);
  const T = (pt: Record<string, P2>, xs: string[]): P2[][] => xs.map((x) => [...x].map((c) => pt[c]));
  const hx = (R: number): Record<string, P2> => ({ ...Object.fromEntries([...'ABCDEF'].map((c, i) => [c, polar(O, R, 120 + 60 * i)])), O }) as Record<string, P2>;
  const h = hx(3.2);
  const ring = ['AB', 'BC', 'CD', 'DE', 'EF', 'FA'];
  const asa = ring.flatMap((e): P2[][] => {
    const a = h[e[0]],
      b = h[e[1]],
      g = centroid([O, a, b]);
    return [
      [g, O, a],
      [g, a, b],
      [g, b, O],
    ];
  });
  const sd = (xs: string): [string, string][] => xs.split(' ').map((x) => [x[0], x[1]]);
  return {
    sq: { t: '正方形を8つに分けた図', pt: s, tiles: T(s, ['OAE', 'OED', 'ODH', 'OHC', 'OCG', 'OGB', 'OBF', 'OFA']), lines: sd('AC BD EG FH'), sides: sd('OA OB OC OD OE OF OG OH AB BC CD AD'), shape: '直角二等辺三角形' },
    rh: { t: '長方形とひし形のもよう', pt: r, tiles: T(r, ['AFE', 'OEF', 'OHE', 'DEH', 'BGF', 'OFG', 'OGH', 'CHG']), lines: sd('EG FH'), sides: sd('EF FG GH EH OE OF OG OH AB BC CD AD'), shape: '直角三角形' },
    hex: { t: '正六角形を6つに分けた図', pt: h, tiles: T(h, ring.map((e) => 'O' + e)), lines: sd('AD BE CF'), sides: sd('OA OB OC OD OE OF AB BC CD DE EF AF'), shape: '正三角形' },
    asa: { t: '麻の葉もよう', pt: h, tiles: asa, lines: sd('AD BE CF'), sides: sd('OA OB OC OD OE OF AB BC CD DE EF AF'), shape: '二等辺三角形' },
  };
})();

/* ---- 重ねる動かし方をさがす ---- */

type Mv = { k: 's'; v: P2; n: string } | { k: 'f'; a: P2; b: P2; n: string } | { k: 'r'; o: P2; deg: number; n: string };
const pathOf = (m: Mv, c: P2): Path => (m.k === 's' ? slideBy(m.v) : m.k === 'f' ? foldOver(m.a, m.b, c) : turnBy(m.o, m.deg));
const setEq = (a: readonly P2[], b: readonly P2[]): boolean => a.every((p) => b.some((q) => dist(p, q) < 1e-6));
const moveTo = (m: Mv, t: readonly P2[]): P2[] => t.map((q) => pathOf(m, q)(q, 1));

function nameP(F: Pat, p: P2): string | null {
  for (const [n, q] of Object.entries(F.pt)) if (same(p, q)) return `点 $${n}$`;
  for (const [a, b] of F.sides) if (same(p, mid(F.pt[a], F.pt[b]))) return `線分 $${a}${b}$ の真ん中の点`;
  /* 名前のない点でも、三角形が3つ集まっている点なら、その三角形で言える（麻の葉もよう） */
  const at = F.tiles.flatMap((t, i) => (t.some((q) => same(p, q)) ? [KANA[i]] : []));
  if (at.length === 3) return `三角形 ${at.join('・')} の集まる点`;
  return null;
}
function nameL(F: Pat, a: P2, b: P2): string | null {
  const on = (p: P2): boolean => Math.abs(cross(unit(sub(b, a)), sub(p, a))) < 1e-6;
  const ns = Object.entries(F.pt).filter(([, q]) => on(q));
  if (ns.length >= 2) {
    /* いちばんはなれた2点で名前をつける */
    let best: [string, string, number] = ['', '', -1];
    for (const [n, p] of ns) for (const [m, q] of ns) if (n < m && dist(p, q) > best[2]) best = [n, m, dist(p, q)];
    return `直線 $${best[0]}${best[1]}$`;
  }
  const ms = F.sides.filter(([x, y]) => x !== 'O' && y !== 'O' && on(mid(F.pt[x], F.pt[y])));
  if (ns.length === 1 && ms.length) return `点 $${ns[0][0]}$ と、線分 $${ms[0].join('')}$ の真ん中を通る直線`;
  return null;
}
/** 点の動きを、名前のある2点の矢印で言う */
function nameV(F: Pat, v: P2): string | null {
  const ps = Object.entries(F.pt);
  let best: string | null = null;
  for (const [n, p] of ps) for (const [m, q] of ps) if (n !== m && same(sub(q, p), v) && (!best || n !== 'O')) best = best ?? `矢印 $${n} → ${m}$`;
  return best;
}
function motions(F: Pat, S: readonly P2[], T: readonly P2[]): Mv[] {
  const out: Mv[] = [];
  for (const pm of [[0, 1, 2], [1, 2, 0], [2, 0, 1], [0, 2, 1], [2, 1, 0], [1, 0, 2]]) {
    const U = pm.map((i) => T[i]);
    if (![0, 1, 2].every((i) => Math.abs(dist(S[i], S[(i + 1) % 3]) - dist(U[i], U[(i + 1) % 3])) < 1e-6)) continue;
    const sg = cross(sub(S[1], S[0]), sub(S[2], S[0])) * cross(sub(U[1], U[0]), sub(U[2], U[0])) > 0;
    const a = dirOf(S[0], S[1]),
      b = dirOf(U[0], U[1]);
    if (sg) {
      const d = ((((b - a) % 360) + 540) % 360) - 180;
      if (Math.abs(d) < 1e-6) {
        const v = sub(U[0], S[0]),
          n = nameV(F, v);
        if (n) out.push({ k: 's', v, n });
      } else {
        /* 回転の中心：S0 と U0 を結ぶ線分の垂直二等分線の上で、角が d になる点 */
        const m = mid(S[0], U[0]),
          w = sub(U[0], S[0]),
          h = 1 / (2 * Math.tan(((d < 0 ? d + 360 : d) * Math.PI) / 360));
        const o: P2 = [m[0] - w[1] * h, m[1] + w[0] * h];
        const n = nameP(F, o),
          deg = Math.round(Math.abs(d) - 180) === 0 ? 180 : Math.round(d);
        if (n) out.push({ k: 'r', o, deg, n });
      }
    } else {
      const ax = polar([0, 0], 1, (a + b) / 2),
        c = mid(S[0], U[0]);
      if (Math.abs(dot(sub(U[0], S[0]), ax)) > 1e-6) continue; // すべりながら折り返す動きなので、1回の対称移動ではない
      const q: P2 = [c[0] + ax[0], c[1] + ax[1]],
        n = nameL(F, c, q);
      if (n) out.push({ k: 'f', a: c, b: q, n });
    }
  }
  /* 点 O を中心とするもの、名前の短いものを先に */
  const score = (m: Mv): number => (m.k === 'r' && same(m.o, [0, 0]) ? 0 : 1) + m.n.length / 100 + (m.k === 'r' ? Math.abs(m.deg) / 1e4 : 0);
  return out.sort((x, y) => score(x) - score(y));
}
/** 「〜を」。式で終わるときだけ、間を少しあける */
const wo = (n: string): string => (n.endsWith('$') ? `${n} を` : `${n}を`);
const rotT = (d: number): string => (Math.abs(d) === 180 ? '$180°$' : `${dirT(d < 0)}に $${Math.abs(d)}°$`);
const mvT = (m: Mv): string => (m.k === 's' ? `${m.n} の向きに、その長さだけ平行移動` : m.k === 'f' ? `${wo(m.n)}軸として対称移動` : `${wo(m.n)}中心に、${rotT(m.deg)} 回転移動`);

/* ---- 図 ---- */

/** 台は、もようごとに1つだけ作って使いまわす（名前の場所を決める計算が重いので） */
const SH = new Map<FK, { sh: Sheet; lines: Seg2[] }>();
function sheetOf(f: FK): { sh: Sheet; lines: Seg2[] } {
  const old = SH.get(f);
  if (old) return old;
  const F = PATS[f],
    sh = new Sheet(Object.values(F.pt), { margin: 0.62, grid: false, minW: 10, minH: 6 });
  const es: Seg2[] = F.tiles.flatMap((t): Seg2[] => [[t[0], t[1]], [t[1], t[2]], [t[2], t[0]]]);
  sh.place(Object.entries(F.pt).map(([n, p]): Nm => ({ id: n, p, v: n, from: [0, 0] })), es, { size: 14, dots: F.tiles.map(centroid) });
  /* 同じ線を2回ひかない */
  const seen = new Set<string>();
  const lines = es.filter(([a, b]) => {
    const k = [a, b].map((p) => p.map((x) => x.toFixed(3)).join()).sort().join('|');
    return seen.has(k) ? false : !!seen.add(k);
  });
  const out = { sh, lines };
  SH.set(f, out);
  return out;
}
function pat(f: FK, o: { fill?: Record<number, Pen>; on?: El[] } = {}): Scene {
  const F = PATS[f],
    { sh, lines } = sheetOf(f);
  return sh.scene(
    [
      ...Object.entries(o.fill ?? {}).map(([i, pen]) => poly(`f${i}`, F.tiles[+i], { pen, fill: 0.34, line: false, enter: 'fade' })),
      ...lines.map(([a, b], i) => seg(`e${i}`, a, b, { w: 1.7 })),
      ...(o.on ?? []),
      ...F.tiles.map((t, i) => txt(`k${i}`, centroid(t), KANA[i], { size: f === 'asa' ? 12 : 15, bold: !!o.fill?.[i], pen: o.fill?.[i] ?? 'k', ...(o.fill?.[i] ? {} : { halo: true }) })),
      ...sh.labs(Object.keys(F.pt).filter((n) => n !== 'O'), { o: 0.75 }),
      /* 点 O は、線の集まる所にある。文字のうしろを白くぬいて、読めるようにする */
      { ...sh.lab('O', { pen: 'b' }), box: true } as El,
    ],
    F.t,
  );
}
/** 動かし方の目印：矢印・軸・中心 */
function markOf(f: FK, m: Mv, S: readonly P2[]): El[] {
  if (m.k === 's') {
    /* 三角形の名前にかぶらないように、矢印の両はしを少しけずる */
    const a = centroid(S),
      L = Math.hypot(...m.v),
      c = Math.min(0.42, L / 5) / L;
    return [seg('mv', [a[0] + m.v[0] * c, a[1] + m.v[1] * c], [a[0] + m.v[0] * (1 - c), a[1] + m.v[1] * (1 - c)], { pen: 'c', w: 2.6, ends: '>' })];
  }
  if (m.k === 'r') return [spot('mo', m.o, 'b', { r: 6 })];
  const u = unit(sub(m.b, m.a)),
    [X, Y] = f === 'rh' ? [4.75, 3.15] : f === 'sq' ? [3.05, 3.05] : [3.35, 2.9];
  /* 軸を、図のはしまでのばす（点の名前にかからない長さ） */
  const mids = dot(m.a, u);
  const at = (k: number): P2 => [m.a[0] + u[0] * (k - mids), m.a[1] + u[1] * (k - mids)];
  const o = at(0);
  let lo = -9,
    hi = 9;
  for (const [i, W] of [[0, X], [1, Y]] as const) {
    if (Math.abs(u[i]) < 1e-6) continue;
    const a = (-W - o[i]) / u[i],
      b = (W - o[i]) / u[i];
    lo = Math.max(lo, Math.min(a, b));
    hi = Math.min(hi, Math.max(a, b));
  }
  return [seg('ma', at(lo), at(hi), { pen: 'b', w: 3 })];
}
function flight(f: FK, m: Mv, s: number, fill: Record<number, Pen>): Tw {
  const S = PATS[f].tiles[s],
    P = pathOf(m, centroid(S));
  return (t) => pat(f, { fill, on: [...markOf(f, m, S), poly('fly', S.map((q) => P(q, t)), { pen: 'e', fill: 0.34, w: 2.6 })] });
}
const whyMove = (f: FK, m: Mv, s: number): Why => {
  const tt = flight(f, m, s, { [s]: 'a' });
  const T: Record<Mv['k'], [string, string, string]> = {
    s: ['平行移動は、何を言えばいいの？', '**どの向きに、どれだけ**動かすか。この2つがそろうと、行き先が1つに決まる。', '「平行移動」だけでは、どこへ動くか分からない。'],
    f: ['対称移動は、何を言えばいいの？', '**どの直線を軸にするか**。折り目が決まると、行き先が1つに決まる。', '「対称移動」だけでなく、軸の直線も答えよう。'],
    r: ['回転移動は、何を言えばいいの？', '**中心・向き・角度**の3つ。どれか1つでも変わると、ちがう場所に着く。', '「中心」「時計回りか反時計回りか」「何度」の、どれも書きわすれないようにしよう。'],
  };
  return why(T[m.k][0], T[m.k][1], [{ play: [0, 0.35, 0.7, 1].map(tt), note: mvT(m) }], m.k === 'r' && Math.abs(m.deg) === 180 ? '$180°$ だけは、どちらに回しても同じ所に着く。だから、向きは書かなくてよい。' : T[m.k][2]);
};

/* ================ どの移動で重なる？ ================ */

interface TileP {
  f: FK;
  s: number;
  t: number;
}
const TOPT = (name: string): { name: string; items: { v: string; t: string }[] } => ({ name, items: KANA.map((t, i) => ({ v: `t${i + 1}`, t })) });
function readTile(v: string, f: FK, what: string): number {
  const i = Number(/^t(\d+)$/.exec(v)?.[1] ?? 0) - 1,
    n = PATS[f].tiles.length;
  if (i < 0 || i >= KANA.length) throw new UserError('三角形をえらんでください');
  if (i >= n) throw new UserError(`この図の三角形は、ア から ${KANA[n - 1]} までです。${what}を、その中からえらんでください`);
  return i;
}
/** 2回の移動で重ねるやり方（とちゅうの三角形を1つはさむ）。軸で折り返してから、ほかの移動 */
function twoStep(f: FK, s: number, t: number): { u: number; a: Mv; b: Mv } | null {
  const F = PATS[f];
  let best: { u: number; a: Mv; b: Mv; c: number } | null = null;
  F.tiles.forEach((U, u) => {
    if (u === s || u === t) return;
    const a = motions(F, F.tiles[s], U)[0],
      b = motions(F, U, F.tiles[t])[0];
    if (!a || !b) return;
    const c = a.n.length + b.n.length;
    if (!best || c < best.c) best = { u, a, b, c };
  });
  return best;
}
const tile: Sub<TileP> = {
  kind: {
    k: 'tile',
    name: 'どの移動で重なる？',
    group: GROUP,
    sub: 'もようの三角形を重ねる',
    form: '{a}で、\n三角形 {b} を、三角形 {c} に重ねる移動は？',
    f: [],
    o: [{ name: '図', items: FKS.map((v) => ({ v, t: PATS[v].t })) }, TOPT('もとの三角形'), TOPT('重ねる三角形')],
    ex: [vals('tile', [], ['sq', 't1', 't3']), vals('tile', [], ['rh', 't1', 't7']), vals('tile', [], ['hex', 't1', 't3']), vals('tile', [], ['rh', 't1', 't3']), vals('tile', [], ['asa', 't2', 't8'])],
    note: 'ケ から ツ までの三角形は、麻の葉もようだけにある',
  },
  read: (v) => {
    const f = rOpt(v, 0, FKS),
      s = readTile(v.o[1], f, 'もとの三角形'),
      t = readTile(v.o[2], f, '重ねる三角形');
    if (s === t) throw new UserError('同じ三角形が2回えらばれています。ちがう三角形をえらんでください');
    return { f, s, t };
  },
  fig: (p) => pat(p.f, { fill: { [p.s]: 'a', [p.t]: 'e' } }),
  text: (p) => `三角形${KANA[p.s]}を${KANA[p.t]}に重ねる移動`,
  ask: (p) => ({ text: `${PATS[p.f].t}がある。小さい三角形は、どれも同じ形・同じ大きさ。#a{三角形 ${KANA[p.s]}} を #e{三角形 ${KANA[p.t]}} に重ねるには、どんな移動をすればよい？` }),
  start: () => '重ねるための移動をさがす',
  solve(p): KitSolution {
    const { f, s, t } = p,
      F = PATS[f],
      S = F.tiles[s],
      T = F.tiles[t],
      b = steps();
    const ms = motions(F, S, T),
      get = (k: Mv['k']): Mv | undefined => ms.find((m) => m.k === k);
    const a = KANA[s],
      z = KANA[t],
      fill: Record<number, Pen> = { [s]: 'a', [t]: 'e' };
    const Sl = get('s'),
      Fl = get('f'),
      Ro = get('r');
    const hits = (m: Mv): boolean => setEq(moveTo(m, S), T);
    b.start([], { label: '問題の図', desc: `#a{三角形 ${a}} を動かして、#e{三角形 ${z}} に重ねる。平行移動・対称移動・回転移動を、1つずつためそう。`, goal: '平行移動で重なるかを調べる', fig: pat(f, { fill }) });
    /* 1. 平行移動 */
    const v0 = sub(centroid(T), centroid(S)),
      try0: Mv = Sl ?? { k: 's', v: v0, n: '' };
    b.add([say(Sl ? `平行移動：**重なる**` : '平行移動：重ならない')], {
      label: '平行移動をためす',
      goal: 'そのままずらして、重なるかを見る',
      desc: Sl ? `2つの三角形は、向きが同じ。${Sl.n} の向きに、その長さだけずらすと重なる。` : `ずらしただけでは、向きが合わない。三角形 ${a} と ${z} は、向きがちがう。`,
      fig: pat(f, { fill, on: [...markOf(f, try0, S), poly('fly', moveTo(try0, S), { pen: Sl ? 'e' : 'g', fill: Sl ? 0.34 : 0.16, w: 2.4, dash: !Sl })] }),
      ...tw(Sl ? flight(f, try0, s, fill) : (x) => pat(f, { fill, on: [...markOf(f, try0, S), poly('fly', S.map((q) => slideBy(v0)(q, x)), { pen: 'g', fill: 0.16, w: 2.4, dash: true })] }), 1800),
      quiz: choose(`${a} をそのままずらすだけで、${z} に重なる？`, Sl ? '重なる' : '重ならない', [[Sl ? '重ならない' : '重なる', 'とがった先が、どちらを向いているかを見くらべよう']]),
      why: Sl ? whyMove(f, Sl, s) : why('平行移動で重なるのは、どんなとき？', '平行移動では、**向きが変わらない**。だから、向きが同じ図形どうしだけが重なる。', [{ fig: pat(f, { fill, on: [poly('fly', moveTo(try0, S), { pen: 'g', fill: 0.16, w: 2.4, dash: true })] }), note: `灰色の点線は、${a} をそのままずらしたもの。${z} とは、向きが合っていない` }]),
    });
    /* 2. 対称移動 */
    const axN = F.lines.map((l) => ({ n: `直線 $${l.join('')}$`, m: { k: 'f', a: F.pt[l[0]], b: F.pt[l[1]], n: '' } as Mv })).filter((x) => !hits(x.m));
    const pb = ((): Mv => {
      const c = mid(centroid(S), centroid(T)),
        w = sub(centroid(T), centroid(S));
      return { k: 'f', a: c, b: [c[0] - w[1], c[1] + w[0]], n: '' };
    })();
    const tryF = Fl ?? pb;
    b.add([say(Fl ? '対称移動：**重なる**' : '対称移動：重ならない')], {
      label: '対称移動をためす',
      goal: '折り返して、重なるかを見る',
      desc: Fl ? `${wo(Fl.n)}折り目にして折ると、${a} が ${z} に重なる。` : `${a} と ${z} の真ん中で折ってみても、ぴったりとは重ならない。`,
      fig: pat(f, { fill, on: [...markOf(f, tryF, S), poly('fly', moveTo(tryF, S), { pen: Fl ? 'e' : 'g', fill: Fl ? 0.34 : 0.16, w: 2.4, dash: !Fl })] }),
      ...tw((x) => pat(f, { fill, on: [...markOf(f, tryF, S), poly('fly', S.map((q) => pathOf(tryF, centroid(S))(q, x)), { pen: Fl ? 'e' : 'g', fill: Fl ? 0.34 : 0.16, w: 2.4, dash: !Fl })] }), 2100),
      quiz: Fl ? choose(`${a} を折り返して ${z} に重ねるには、どこを軸にする？`, Fl.n, [...axN.map((x): Ng => [x.n, `その直線で折ると、${a} はどこへ行くかな`]), ['どこで折っても重ならない', `${a} と ${z} の、ちょうど真ん中を通る線をさがそう`]]) : choose(`${a} を折り返して、${z} に重ねられる？`, '重ねられない', [['重ねられる', '折ると裏返しになるよ。頂点が、頂点に重なるかを見よう']]),
      why: Fl ? whyMove(f, Fl, s) : why('軸は、どうやってさがすの？', '軸は、対応する点を結ぶ線分の**真ん中を、垂直に**通る。その直線で折って、重ならなければ、軸は無い。', [{ fig: pat(f, { fill, on: [...markOf(f, tryF, S), poly('fly', moveTo(tryF, S), { pen: 'g', fill: 0.16, w: 2.4, dash: true })] }), note: `${a} と ${z} の真ん中で折ったようす。向きが合わない` }]),
    });
    /* 3. 回転移動 */
    const rots: Ng[] = [];
    if (Ro && Ro.k === 'r') {
      const R = Ro;
      const cand = (deg: number, w: string): void => {
        const m: Mv = { k: 'r', o: R.o, deg, n: R.n };
        if (!hits(m)) rots.push([`${wo(R.n)}中心に、${rotT(deg)}`, w]);
      };
      if (R.deg !== 180) cand(-R.deg, '向きが反対だよ。時計のはりの動きを思いうかべよう');
      cand(R.deg === 180 ? 90 : 180, '回す角を、もう一度見よう');
      if (Math.abs(R.deg) !== 90) cand(R.deg < 0 ? -90 : 90, '回す角を、もう一度見よう');
      else cand(R.deg / 2, '回す角を、もう一度見よう');
    }
    const h: Mv = { k: 'r', o: mid(centroid(S), centroid(T)), deg: 180, n: '' };
    b.add([say(Ro ? '回転移動：**重なる**' : '回転移動：重ならない')], {
      label: '回転移動をためす',
      goal: '回して、重なるかを見る',
      desc: Ro && Ro.k === 'r' ? `${wo(Ro.n)}中心に、${rotT(Ro.deg)} 回すと、${a} が ${z} に重なる。` : `${a} と ${z} は、裏返しの関係。回しても、裏返しにはならないので、重ならない。`,
      fig: pat(f, { fill, on: Ro ? [...markOf(f, Ro, S), poly('fly', moveTo(Ro, S), { pen: 'e', fill: 0.34, w: 2.6 })] : [...markOf(f, h, S), poly('fly', moveTo(h, S), { pen: 'g', fill: 0.16, w: 2.4, dash: true })] }),
      ...tw(Ro ? flight(f, Ro, s, fill) : (x) => pat(f, { fill, on: [...markOf(f, h, S), poly('fly', S.map((q) => rot(q, 180 * x, h.k === 'r' ? h.o : [0, 0])), { pen: 'g', fill: 0.16, w: 2.4, dash: true })] }), 2100),
      quiz: Ro ? choose(`${a} を回して ${z} に重ねるには？`, `${wo(Ro.n)}中心に、${rotT((Ro as { deg: number }).deg)}`, rots) : choose(`${a} を回して、${z} に重ねられる？`, '重ねられない', [['重ねられる', '回しても、裏返しにはならないよ。直角のとなりの、長い辺・短い辺のならびを見よう']]),
      why: Ro ? whyMove(f, Ro, s) : why('裏返しって、どうやって見分けるの？', '直角の頂点から、**短い辺 → 長い辺**と見る。回る向きが反対なら、裏返しの関係。', [{ fig: pat(f, { fill, on: [poly('fly', moveTo(h, S), { pen: 'g', fill: 0.16, w: 2.4, dash: true })] }), note: `灰色の点線は、${a} を $180°$ 回したもの。${z} の形とは合わない` }, { text: '平行移動と回転移動では、裏返しにならない。裏返しになるのは、対称移動だけ。' }]),
    });
    const found = [Sl, Fl, Ro].filter((m): m is Mv => !!m);
    if (found.length) {
      return b.done({
        answer: `${mvT(found[0])}${found.length > 1 ? `\n（ほかに：${found.slice(1).map(mvT).join('、')}）` : ''}`,
        check: `${found[0].k === 's' ? '「向き」と「長さ」' : found[0].k === 'f' ? '「軸」' : Math.abs((found[0] as { deg: number }).deg) === 180 ? '「中心」「角度」' : '「中心」「向き」「角度」'}まで書けている。条件がそろって、はじめて行き先が1つに決まる。${found[0].k === 'r' && Math.abs(found[0].deg) === 180 ? '$180°$ は、どちら回りでも同じ所に着く。' : ''}`,
        doneGoal: '重ねるための移動が分かった！',
      });
    }
    const w = twoStep(f, s, t)!;
    const U = F.tiles[w.u],
      fu: Record<number, Pen> = { ...fill, [w.u]: 'd' };
    b.group({
      label: '2回の移動で考える',
      goal: 'とちゅうの三角形をはさんで重ねる',
      desc: `1回では重ならない。三角形 ${KANA[w.u]} をはさんで、2回動かすと重なる。`,
      quiz: choose('1回の移動で重ならないときは、どうする？', '2回の移動を組み合わせる', [
        ['形を少し変える', '移動では、形も大きさも変えないよ'],
        ['重ねることはできない', '1回でだめでも、続けて動かすとどうかな'],
      ]),
    });
    b.step([say(`1回目：${mvT(w.a)}`)], { label: '1回目の移動', desc: `${a} を、まず #d{三角形 ${KANA[w.u]}} に重ねる。`, fig: pat(f, { fill: fu, on: markOf(f, w.a, S) }), ...tw((x) => pat(f, { fill, on: [...markOf(f, w.a, S), poly('fly', S.map((q) => pathOf(w.a, centroid(S))(q, x)), { pen: 'd', fill: 0.34, w: 2.6 })] }), 1900), why: whyMove(f, w.a, s) });
    b.step([say(`2回目：${mvT(w.b)}`)], { label: '2回目の移動', desc: `つぎに、#d{${KANA[w.u]}} を #e{${z}} に重ねる。`, fig: pat(f, { fill: fu, on: [...markOf(f, w.b, U), poly('fly', T, { pen: 'e', fill: 0.34, w: 2.6 })] }), ...tw(flight(f, w.b, w.u, fu), 1900) });
    return b.done({ answer: `1回の移動では重ならない。\n例：${mvT(w.a)}し、つぎに${mvT(w.b)}する`, check: `とちゅうの三角形 ${KANA[w.u]} は、${a} とも ${z} とも、1回の移動で重なる。ほかの三角形をはさむやり方もある。`, doneGoal: '重ねるための移動が分かった！' });
  },
  make: (t) =>
    until(() => {
      const f = t.pick<FK>(['sq', 'sq', 'rh', 'rh', 'rh', 'hex', 'asa']),
        n = PATS[f].tiles.length,
        [a, b] = t.sample(Array.from({ length: n }, (_, i) => i), 2);
      const k = motions(PATS[f], PATS[f].tiles[a], PATS[f].tiles[b]).length;
      return k || t.chance(0.25) ? vals('tile', [], [f, `t${a + 1}`, `t${b + 1}`]) : null;
    }),
};

/* ================ 重なる三角形をぜんぶ ================ */

interface SetP {
  f: FK;
  s: number;
  m: 's' | 'r' | 'f';
}
/** その移動で重なる三角形と、動かし方 */
export function allOf(p: SetP): { i: number; m: Mv }[] {
  const F = PATS[p.f],
    S = F.tiles[p.s],
    out: { i: number; m: Mv }[] = [];
  const add = (m: Mv): void => {
    const i = F.tiles.findIndex((t) => setEq(moveTo(m, S), t));
    if (i >= 0 && i !== p.s && !out.some((x) => x.i === i)) out.push({ i, m });
  };
  if (p.m === 's') F.tiles.forEach((T) => motions(F, S, T).filter((m) => m.k === 's').forEach(add));
  else if (p.m === 'r') for (let d = 30; d < 360; d += 30) [d, d === 90 || d === 270 ? d : 0].filter(Boolean).forEach(() => add({ k: 'r', o: [0, 0], deg: d === 180 ? 180 : -d, n: '点 $O$' }));
  else F.lines.forEach((l) => add({ k: 'f', a: F.pt[l[0]], b: F.pt[l[1]], n: `直線 $${l.join('')}$` }));
  return out;
}
const SETQ: Record<SetP['m'], { t: string; q: string; look: string; ng: Ng[] }> = {
  s: { t: '平行移動だけ', q: '**1回の平行移動**で重なる三角形', look: '向きが同じ三角形', ng: [['となりにある三角形', 'となりどうしでも、向きがちがうことがあるよ'], ['裏返しになっている三角形', 'ずらすだけでは、裏返しにならないよ']] },
  r: { t: '点 O を中心とする回転だけ', q: '**点 $O$ を中心とする、1回の回転移動**で重なる三角形', look: '$O$ から見て、同じ形で回った所にある三角形', ng: [['向きが同じ三角形', '回すと、向きは変わるよ'], ['裏返しになっている三角形', '回すだけでは、裏返しにならないよ']] },
  f: { t: '点 O を通る直線で折るだけ', q: '**1回の対称移動**で重なる三角形', look: '折り目の反対がわにある三角形', ng: [['向きが同じ三角形', '折ると、裏返しになるよ'], ['$O$ のまわりを回った所にある三角形', '回すのではなく、折ったときに重なるものをさがそう']] },
};
/** 折り目にする直線を、名前で言う。もようには、ほかにも点 O を通る線があるので、どの直線のことかを、問題文ではっきりさせる */
const axesOf = (F: Pat): string => `直線 ${F.lines.map((l) => `$${l.join('')}$`).join('、')} `;
const tileset: Sub<SetP> = {
  kind: {
    k: 'tileset',
    name: '重なる三角形をぜんぶ',
    group: GROUP,
    sub: '1回で重なるものをさがす',
    form: '{a}で、\n三角形 {b} を {c} 動かす。\n重なる三角形を、ぜんぶさがす',
    f: [],
    o: [{ name: '図', items: FKS.map((v) => ({ v, t: PATS[v].t })) }, TOPT('もとの三角形'), { name: '動かし方', items: (['s', 'r', 'f'] as const).map((v) => ({ v, t: SETQ[v].t })) }],
    ex: [vals('tileset', [], ['hex', 't1', 's']), vals('tileset', [], ['sq', 't1', 'r']), vals('tileset', [], ['rh', 't1', 'f']), vals('tileset', [], ['asa', 't1', 'r'])],
    note: 'ケ から ツ までの三角形は、麻の葉もようだけにある',
  },
  read: (v) => {
    const f = rOpt(v, 0, FKS);
    return { f, s: readTile(v.o[1], f, 'もとの三角形'), m: rOpt(v, 2, ['s', 'r', 'f']) };
  },
  fig: (p) => pat(p.f, { fill: { [p.s]: 'a' } }),
  text: (p) => `三角形${KANA[p.s]}と、${p.m === 's' ? '平行移動' : p.m === 'r' ? '回転移動' : '対称移動'}で重なる三角形`,
  ask: (p) => ({ text: `${PATS[p.f].t}がある。#a{三角形 ${KANA[p.s]}} を動かすとき、${p.m === 'f' ? `${axesOf(PATS[p.f])}のどれかを軸とする、` : ''}${SETQ[p.m].q}を、**すべて**答えよう。` }),
  start: () => '重なる三角形を、もれなくさがす',
  solve(p): KitSolution {
    const { f, s } = p,
      F = PATS[f],
      S = F.tiles[s],
      Q = SETQ[p.m],
      hit = allOf(p),
      b = steps(),
      a = KANA[s];
    const base: Record<number, Pen> = { [s]: 'a' };
    const sw = p.m === 's' ? null : p.m === 'f' ? F.lines.map((l): Mv => ({ k: 'f', a: F.pt[l[0]], b: F.pt[l[1]], n: `直線 $${l.join('')}$` })) : null;
    b.start([], { label: '問題の図', desc: `#a{三角形 ${a}} を動かして、ぴったり重なる三角形をさがす。もとの ${a} は、数えない。`, goal: 'どんな三角形をさがすかを決める', fig: pat(f, { fill: base }) });
    const mk: El[] = p.m === 'r' ? [spot('mo', [0, 0], 'b', { r: 6 })] : p.m === 'f' ? sw!.map((m, i) => ({ ...markOf(f, m, S)[0], id: `ax${i}` }) as El) : [];
    const demo: Mv = hit[0]?.m ?? (p.m === 's' ? { k: 's', v: [1, 0], n: '' } : p.m === 'r' ? { k: 'r', o: [0, 0], deg: 180, n: '点 $O$' } : sw![0]);
    const dt = flight(f, demo, s, base);
    b.add([say(`さがすのは：${Q.look}`)], {
      label: 'さがす目印を決める',
      goal: '動かしたあとの向きを考える',
      desc: p.m === 's' ? '平行移動では、向きが変わらない。だから、**向きが同じ**三角形だけをさがせばよい。' : p.m === 'r' ? `点 $O$ を中心に、${a} をぐるっと回していく。ぴったり重なる所で、とめて見る。` : `折り目にする直線は、$${F.lines.length}$ 本ある。1本ずつ折ってみる。`,
      fig: pat(f, { fill: base, on: mk }),
      quiz: choose('どんな三角形をさがせばよい？', Q.look, Q.ng),
      why: why(p.m === 's' ? '平行移動だと、なぜ向きが同じなの？' : p.m === 'r' ? '回すと、どんなふうに動くの？' : '折ると、どこに重なるの？', p.m === 's' ? 'まっすぐずらすだけで、**回したり裏返したりしない**から。' : p.m === 'r' ? '点 $O$ はとまったまま、三角形全体が、**同じきょりのまま**回っていく。' : '折り目から**同じきょりの、反対がわ**に重なる。', [{ play: [0, 0.35, 0.7, 1].map(dt), note: p.m === 's' ? '動いている間も、向きはずっと同じ' : p.m === 'r' ? '点 $O$ が、回転の中心' : 'だいだいの線が、折り目' }]),
    });
    const names = (ix: readonly number[]): string => [...ix].sort((x, y) => x - y).map((i) => KANA[i]).join('、');
    const all = hit.map((h) => h.i);
    if (hit.length) {
      const sets: Ng[] = [];
      const others = F.tiles.map((_, i) => i).filter((i) => i !== s && !all.includes(i));
      sets.push([names([...all, s]), `もとの三角形 ${a} は、数えないよ`]);
      if (all.length > 1) sets.push([names(all.slice(0, -1)), 'まだ、ほかにもあるよ。ぐるっと見てみよう']);
      if (others.length) sets.push([names([...all, others[0]]), `${KANA[others[0]]} は、この動かし方で重なるかな`]);
      if (others.length > 1) sets.push([names([others[0]]), 'その三角形は、この動かし方で重なるかな']);
      b.group({
        label: '順に動かしてみる',
        goal: '重なる三角形を、1つずつ見つける',
        desc: `重なるのは、${names(all)} の、合わせて $${all.length}$ 個。`,
        quiz: choose('重なる三角形を、すべてえらぶと？', names(all), sets),
      });
      hit.forEach((h, j) => {
        const fl: Record<number, Pen> = { ...base, ...Object.fromEntries(hit.slice(0, j).map((x) => [x.i, 'e' as Pen])) };
        const dg = h.m.k === 'r' ? (((-h.m.deg % 360) + 360) % 360) : 0;
        b.step([say(`${h.m.k === 's' ? `${h.m.n} の分だけずらす` : h.m.k === 'f' ? `${h.m.n}で折る` : dg === 180 ? '$180°$ 回す' : `時計回りに $${dg}°$ 回す`} → **${KANA[h.i]}**`)], {
          label: `${KANA[h.i]} に重なる`,
          desc: `${h.m.k === 's' ? `${h.m.n} の向きに、その長さだけずらすと` : h.m.k === 'f' ? `${wo(h.m.n)}折り目にして折ると` : `点 $O$ を中心に${dg === 180 ? ' ' : '時計回りに '}$${dg}°$ 回すと`}、${KANA[h.i]} に重なる。`,
          fig: pat(f, { fill: { ...fl, [h.i]: 'e' }, on: markOf(f, h.m, S) }),
          ...tw(flight(f, h.m, s, fl), 1700),
          ...(j === 0 ? { why: whyMove(f, h.m, s) } : {}),
        });
      });
      return b.done({ answer: `**${names(all)}**`, check: p.m === 's' ? `ほかの三角形は、向きが ${a} とちがう。だから、ずらすだけでは重ならない。` : p.m === 'r' ? '$360°$ まで回すと、もとの場所にもどる。もとの三角形は、答えに入れない。' : '折り目にする直線を、ぜんぶためした。1本の軸に、重なる三角形は1つずつ。', doneGoal: '重なる三角形が、ぜんぶ見つかった！' });
    }
    b.add([say('重なる三角形は、**1つも無い**')], {
      label: '1つずつ見くらべる',
      goal: '同じ向きの三角形があるかを見る',
      desc: `ほかの三角形は、どれも ${a} と向きがちがう。だから、ずらすだけで重なるものは無い。`,
      fig: pat(f, { fill: { ...base, ...Object.fromEntries(F.tiles.map((_, i) => [i, 'g' as Pen]).filter(([i]) => i !== s)) } }),
      quiz: choose('重なる三角形は、いくつある？', '1つも無い', [['1つある', `直角の頂点から出る2つの辺の向きが、${a} と同じものはあるかな`], ['3つある', `直角の頂点から出る2つの辺の向きが、${a} と同じものはあるかな`]]),
      why: why('向きが同じって、どう見るの？', '**対応する辺が、同じ向き**を向いているか。1つでもちがえば、向きはちがう。', [{ fig: pat(f, { fill: base }), note: `${a} の直角の頂点から、2つの辺がどちらへのびているかを見る` }]),
    });
    return b.done({ answer: '**1つも無い**', check: `8つの三角形は、点 $O$ のまわりにならんでいて、どれも向きがちがう。`, doneGoal: 'ぜんぶの三角形を調べた！' });
  },
  make: (t) => {
    const f = t.pick<FK>(['sq', 'rh', 'hex', 'hex', 'asa']);
    return vals('tileset', [], [f, `t${t.ri(1, PATS[f].tiles.length)}`, t.pick(f === 'sq' ? ['r', 'f'] : ['s', 's', 'r', 'f'])]);
  },
};
/** まとめの図：麻の葉もようの三角形を、点 O のまわりに 60° ずつ回していくと、もようになる */
export const tileShow: Scene[] = [0, 1, 2, 3, 4, 5].map((n) => {
  const S = PATS.asa.tiles[0];
  const ix = Array.from({ length: n + 1 }, (_, j) => PATS.asa.tiles.findIndex((t) => setEq(S.map((q) => rot(q, 60 * j, [0, 0])), t)));
  return pat('asa', { fill: Object.fromEntries(ix.map((i, j) => [i, (j ? 'e' : 'a') as Pen])), on: [spot('mo', [0, 0], 'b', { r: 6 })] });
});
export const TILES = { tile, tileset };
export { PATS, motions, moveTo, setEq, KANA, type Mv };
