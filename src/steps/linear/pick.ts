/* 変化の割合が、決まった値になる表をえらぶ（pick）。
 *
 * よくあるまちがいは、「x の増え方を見ずに、となりどうしの y の差だけで決める」（学力調査で、3人に1人）。
 * だから、どの表でも、図には x の矢印（だいだい）と y の矢印（緑）を**いっしょに**出し、わり算をしてから ○ × をつける。
 * 右はしの「？」が、表を1つ調べるたびに、変化の割合の数に変わっていく。 */
import { Q1, qadd, qdiv, qeq, qmul, qneg, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { PW, at, boxAt, paper, table } from '../../figure/chart.ts';
import { arcArrow } from '../../figure/funcfig.ts';
import { circ, curve, dotp, seg, txt, type El, type P2, type Scene } from '../../figure/scene.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { ctr, say, type Line } from '../../kit/line.ts';
import type { FieldDef, Why } from '../../kit/theme.ts';
import { nodesStr, rList, rNum, vals, type Vals } from '../../kit/vals.ts';
import { nMx, qnum, sMx } from '../../math/num.ts';
import { alt, checkSize, fitPlane, gainMx, linMx, linPen, px, spotsAt, subMx, type Lin, type Mod, type Spot, type Tag } from './core.ts';
import { ABOUT, overIs, smooth, whyDivide } from './rate.ts';

/** 1つの表。r は、となりどうしの変化の割合。same は、それがいつも同じか。hit は、さがしている表か */
interface Tab {
  name: string;
  xs: Rat[];
  ys: Rat[];
  dx: Rat[];
  dy: Rat[];
  r: Rat[];
  same: boolean;
  hit: boolean;
}
export interface Pick {
  k: 'pick';
  a: Rat;
  ts: Tab[];
  dec: boolean;
}
const NAMES = ['ア', 'イ', 'ウ'];
const allSame = (qs: readonly Rat[]): boolean => qs.every((q) => qeq(q, qs[0]));

function tabOf(name: string, xs: Rat[], ys: Rat[], a: Rat): Tab {
  if (xs.length !== ys.length) throw new UserError(`${name} の x は ${xs.length}個、y は ${ys.length}個です。同じ数だけ入れてください`);
  if (xs.some((x, i) => i > 0 && qnum(x) <= qnum(xs[i - 1]))) throw new UserError(`${name} の x は、小さいほうから順に入れてください`);
  for (const q of [...xs, ...ys]) {
    if (Math.abs(qnum(q)) > 1000) throw new UserError('数が大きすぎます。1000 までの数にしてください');
    if (q.d !== 1 && 100 % q.d !== 0) throw new UserError('表の中の数は、整数か小数で入れてください');
  }
  const dx = xs.slice(1).map((x, i) => qsub(x, xs[i])),
    dy = ys.slice(1).map((y, i) => qsub(y, ys[i])),
    r = dx.map((d, i) => qdiv(dy[i], d)),
    same = allSame(r);
  return { name, xs, ys, dx, dy, r, same, hit: same && qeq(r[0], a) };
}
/** 表の y が空の「ウ」は、無いものとする。イ・ウ の x が空なら、ア と同じ x とみなす（打つ数をへらすため） */
function readPick(v: Vals): Pick {
  const a = rNum(v.f[0], '変化の割合');
  checkSize('変化の割合', a, 100);
  const s = v.f.slice(1).map(nodesStr);
  const row = (i: number, name: string): Rat[] => rList(v.f[i], name, { minLen: 3, maxLen: 5 });
  const x0 = row(1, 'ア の x の列');
  const ts = NAMES.flatMap((n, i): Tab[] => {
    const fx = 1 + i * 2,
      fy = fx + 1;
    if (i === 2 && !s[fy - 1]) {
      if (s[fx - 1]) throw new UserError('ウ の y が空です。ウ を使わないときは、x も空にしてください');
      return [];
    }
    return [tabOf(n, i && !s[fx - 1] ? x0 : row(fx, `${n} の x の列`), row(fy, `${n} の y の列`), a)];
  });
  const dec = s.join().includes('.') || nodesStr(v.f[0]).includes('.');
  if (!dec && ts.some((t) => [...t.xs, ...t.ys].some((q) => q.d !== 1))) throw new UserError('表の中の数は、整数か小数で入れてください');
  return { k: 'pick', a, ts, dec };
}

/* ---- 図：表をたてに3つならべ、矢印と、右はしの ○ × をつける ---- */

/** 表の左はし・表の幅・右の欄のまん中（px） */
const X0 = 25,
  TW = 246,
  RX = (X0 + TW + PW) / 2 + 1;
/** 1段の高さと、矢印を書く場所の高さ */
const RH = 20,
  HOPS = 21,
  BH = RH * 2 + HOPS * 2;
/** ○ と ×（文字より太く、同じ大きさになるように、線でかく） */
const mark = (id: string, x: number, y: number, ok: boolean): El[] =>
  ok ? [circ(id, at(x, y), 6.6, { pen: 'c', w: 2.6 })] : [seg(`${id}a`, at(x - 5, y - 5), at(x + 5, y + 5), { pen: 'e', w: 2.6 }), seg(`${id}b`, at(x + 5, y - 5), at(x - 5, y + 5), { pen: 'e', w: 2.6 })];
interface View {
  /** 矢印を出す表の番号 */
  hops?: number;
  /** ここまでの番号の表は、もう調べた（右の欄に、変化の割合と ○ ×） */
  done?: number;
  /** さいご：あてはまる表だけを残して、ほかをうすくする */
  end?: boolean;
  alt: string;
}
function show(p: { ts: readonly Tab[]; dec: boolean }, v: View): Scene {
  const N = (q: Rat): string => nMx(q, p.dec);
  const els: El[] = [];
  p.ts.forEach((t, i) => {
    const top = i * BH + HOPS,
      my = top + RH,
      n = t.xs.length;
    const T = table(`t${i}`, [['x', ...t.xs.map(N)], ['y', ...t.ys.map(N)]], { head: 'col', rowH: RH, size: 13.5, x: X0, y: top, w: TW, cols: [24, ...t.xs.map(() => (TW - 24) / n)] });
    const part: El[] = [txt(`n${i}`, at(10, my), t.name, { size: 16, bold: true, pen: v.end && t.hit ? 'c' : 'k', enter: 'none' }), ...T.els];
    if (v.hops === i || (v.end && t.hit))
      for (let j = 0; j < n - 1; j++) {
        const [a, b] = [T.mid(0, j + 1)[0] + 3, T.mid(0, j + 2)[0] - 3];
        part.push(
          arcArrow(`h${i}x${j}`, a, b, top - 1, 6, { pen: 'b' }),
          txt(`h${i}x${j}t`, at((a + b) / 2, top - 14), sMx(t.dx[j], p.dec), { size: 12.5, bold: true, pen: 'b' }),
          arcArrow(`h${i}y${j}`, a, b, top + RH * 2 + 1, 6, { up: false, pen: 'c' }),
          txt(`h${i}y${j}t`, at((a + b) / 2, top + RH * 2 + 14.5), gainMx(t.dy[j], p.dec), { size: 12.5, bold: true, pen: 'c' }),
        );
      }
    /* 右の欄：調べる前は「？」、調べたら 変化の割合 と ○ × */
    if (v.done === undefined || i > v.done) part.push(txt(`r${i}`, at(RX, my), '"？"', { size: 16, pen: 'g', bold: true }));
    else {
      const up = t.r[0].d !== 1 && !N(t.r[0]).includes('.') ? 11 : 9;
      part.push(...(t.same ? [txt(`r${i}`, at(RX, my - up), N(t.r[0]), { size: 16, bold: true, pen: 'c' })] : [txt(`r${i}`, at(RX, my - 18), '一定で', { size: 12.5, bold: true }), txt(`q${i}`, at(RX, my - 3.5), 'ない', { size: 12.5, bold: true })]), ...mark(`m${i}`, RX, my + 14, t.hit));
    }
    if (v.end && t.hit) els.push(boxAt(`hit${i}`, -2, i * BH - 3, PW + 4, BH + 6, { pen: 'c', fill: 0.12, w: 2 }));
    els.push(...(v.end && !t.hit ? part.map((e) => ({ ...e, o: 0.3 })) : part));
  });
  return paper(els, p.ts.length * BH, v.alt);
}
/** 打っている間の表。まだ読めない欄は、とばす */
function previewPick(v: Vals): Scene | null {
  const get = (i: number): Rat[] => {
    try {
      return rList(v.f[i], '', { minLen: 1, maxLen: 5 });
    } catch {
      return [];
    }
  };
  const x0 = get(1);
  const ts = NAMES.flatMap((name, i): Tab[] => {
    const xs = get(1 + i * 2),
      ys = get(2 + i * 2);
    const X = xs.length || i === 0 ? xs : x0,
      n = Math.min(X.length, ys.length);
    if (!n || [...X, ...ys].some((q) => Math.abs(qnum(q)) > 1000)) return [];
    return [{ name, xs: X.slice(0, n), ys: ys.slice(0, n), dx: [], dy: [], r: [], same: false, hit: false }];
  });
  return ts.length ? show({ ts, dec: v.f.map(nodesStr).join().includes('.') }, { alt: '入力した表' }) : null;
}

/* ---- 解き方 ---- */

/** 表の、一次関数の式（変化の割合が一定のとき） */
const linOf = (t: Tab, dec: boolean): Lin => ({ a: t.r[0], b: qsub(t.ys[0], qmul(t.r[0], t.xs[0])), dec });
/** 「+2 ずつ」か「+1、+3、+2」 */
const each = (qs: readonly Rat[], pen: 'b' | 'c', dec: boolean): string => (allSame(qs) ? `$#${pen}{${gainMx(qs[0], dec)}}$ ずつ` : qs.map((q) => `$#${pen}{${gainMx(q, dec)}}$`).join('、'));

/** 3つの表をグラフにすると、どうなるか */
function whyGraph(p: Pick): Why {
  const { ts, dec, a } = p;
  const pts = ts.flatMap((t) => t.xs.map((x, i): P2 => [qnum(x), qnum(t.ys[i])]));
  const g = fitPlane(pts, { h: 236, least: 8, leastY: 7 });
  const els: El[] = ts.flatMap((t, i): El[] => {
    const ps = t.xs.map((x, k): P2 => [qnum(x), qnum(t.ys[k])]),
      o = { pen: t.hit ? ('a' as const) : ('g' as const), w: t.hit ? 2.8 : 2 };
    const l = linOf(t, dec);
    return [...(t.same ? g.line(`f${i}`, qnum(l.a), qnum(l.b), o) : [curve(`f${i}`, smooth(ps), o)]), ...ps.map((q, k) => dotp(`d${i}-${k}`, q, { pen: o.pen, r: 4 }))];
  });
  /* 名前は、右はしの点のそば（ほかの点や線にかからない所） */
  const near: Spot[] = [{ dx: 12, dy: 0, anchor: 'l' }, { dx: 0, dy: -17, anchor: 'c' }, { dx: 0, dy: 17, anchor: 'c' }, { dx: -12, dy: 0, anchor: 'r' }, { dx: 11, dy: 13, anchor: 'l' }, { dx: 11, dy: -13, anchor: 'l' }];
  /* 2つの表が、同じ直線になることもある。そのときは、2つめの名前を、左はしの点のそばに書く */
  const twin = (t: Tab, q: Tab): boolean => t.same && q.same && qeq(linOf(q, dec).a, linOf(t, dec).a) && qeq(linOf(q, dec).b, linOf(t, dec).b);
  const where = ts.map((t, i): number => [t.xs.length - 1, 0, 1][ts.slice(0, i).filter((q) => twin(t, q)).length]);
  /* ほかの表の線のほうが近い所に名前を書くと、どちらの名前か分からなくなる。自分の線がいちばん近い所だけを、候補にする */
  const T = px(g);
  /** 図にかいてある線（px の折れ線）。直線は、図のふちまで */
  const track = ts.map((t): [number, number][] => {
    const s = t.same ? g.line('_', qnum(linOf(t, dec).a), qnum(linOf(t, dec).b))[0] : null;
    return (s && s.k === 'seg' ? [s.a, s.b] : t.xs.map((x, k): P2 => [qnum(x), qnum(t.ys[k])])).map((q) => [T.x(q), T.y(q)]);
  });
  const gap = (t: Tab, X: number, Y: number): number => {
    const ps = track[ts.indexOf(t)];
    return Math.min(
      ...ps.slice(1).map(([x1, y1], k) => {
        const [x0, y0] = ps[k],
          u = Math.max(0, Math.min(1, ((X - x0) * (x1 - x0) + (Y - y0) * (y1 - y0)) / ((x1 - x0) ** 2 + (y1 - y0) ** 2)));
        return Math.hypot(X - x0 - u * (x1 - x0), Y - y0 - u * (y1 - y0));
      }),
    );
  };
  const tags = ts.map((t, i): Tag => {
    const p: P2 = [qnum(t.xs[where[i]]), qnum(t.ys[where[i]])];
    /* 点のそばがせまいときは、直線のはしの近くも使う */
    const [e0, e1] = [track[i][0], track[i][track[i].length - 1]].sort((a, b) => a[0] - b[0]);
    /* 急な直線は左右に、ゆるやかな直線は上下に、はなして書く */
    const steep = Math.abs(e1[1] - e0[1]) > Math.abs(e1[0] - e0[0]);
    const ends = t.same ? [0.95, 0.8, 0.6, 0.06, 0.2, 0.35].flatMap((u): Spot[] => [-14, 14].map((d) => ({ dx: e0[0] + (e1[0] - e0[0]) * u - T.x(p) + (steep ? d : 0), dy: e0[1] + (e1[1] - e0[1]) * u - T.y(p) + (steep ? 0 : d), anchor: 'c' as const }))) : [];
    const mine = [...near, ...ends].filter((c) => {
      const X = T.x(p) + c.dx + (c.anchor === 'l' ? 8 : c.anchor === 'r' ? -8 : 0),
        Y = T.y(p) + c.dy;
      return ts.every((q) => q === t || twin(q, t) || gap(q, X, Y) > gap(t, X, Y) + 4);
    });
    return { p, v: t.name, cands: mine.length ? mine : near, avoid: els.filter((e) => e.k !== 'poly'), size: 16 };
  });
  const spots = spotsAt(g, tags);
  const lines = ts.filter((t) => t.same);
  const zig = ts.some((t) => !t.same);
  return why(
    'グラフにすると、どこがちがうの？',
    `変化の割合は、グラフでは**直線の傾き方**になる。${zig ? '一定でない表の点は、一直線にならばない。' : '数がちがえば、傾き方もちがう。'}`,
    [
      { fig: g.scene([...els, ...ts.map((t, i) => txt(`n${i}`, tags[i].p, t.name, { ...spots[i], size: 16, bold: true, box: true, pen: t.hit ? 'a' : 'k' }))], `${ts.map((t) => t.name).join('・')} の表を、グラフにしたもの`), note: ts.some((t) => t.hit) ? `青い直線が、変化の割合 $${nMx(a, dec)}$ の表` : `変化の割合が $${nMx(a, dec)}$ の直線は、1本もない` },
      ...(lines.length ? [{ lines: lines.map((t) => ctr(`${t.name}"　"y=${linPen(linOf(t, dec))}`)), note: '式にすると、$x$ の前の数が変化の割合になっている' }] : []),
    ],
    '$x=0$ のときの $y$ は、$y$ 軸の上の高さ（切片）。変化の割合とは、別の数だよ。',
  );
}
/** 表ごとの「なぜ？」。その表が、どんなまちがいをさそう表かによって変える */
function whyTab(t: Tab, a: Rat, dec: boolean, first: boolean): Why | undefined {
  const N = (q: Rat): string => nMx(q, dec);
  const [dx, dy, r] = [t.dx[0], t.dy[0], t.r[0]],
    i0 = t.xs.findIndex((x) => x.n === 0),
    flat = allSame(t.dx) && allSame(t.dy);
  if (!t.same) {
    /* はじめの2列だけで決めると、まちがう：2点を通る直線から、あとの点がはなれていく */
    const ps = t.xs.map((x, i): P2 => [qnum(x), qnum(t.ys[i])]),
      l: Lin = { a: r, b: qsub(t.ys[0], qmul(r, t.xs[0])), dec },
      g = fitPlane(ps, { h: 214, least: 8, leastY: 7 });
    const base = [...g.line('f', qnum(l.a), qnum(l.b), { pen: 'g', dash: true, w: 1.8 })];
    const dots = (n: number): El[] => ps.slice(0, n).map((q, i) => dotp(`d${i}`, q, { pen: i < 2 ? 'a' : 'e', r: 4.6 }));
    return why(
      'はじめの 2列だけで、決めてはいけないの？',
      `はじめの 2列では $${N(r)}$。でも、ほかの列では**ちがう数**になる。ぜんぶの列を調べて、いつも同じかを見る。`,
      [{ play: Array.from({ length: ps.length - 1 }, (_, i) => g.scene([...base, ...dots(i + 2)], `${t.name} の点を、左から ${i + 2}個打った図`)), note: 'はじめの 2点を通る直線（点線）から、赤い点がはずれていく', ms: 900 }],
      '「変化の割合が ○」といえるのは、**どの列でも**同じ数になる表だけ。',
    );
  }
  /* y の差だけを見ると、さがしている数と同じに見える表 */
  if (flat && qeq(dy, a) && !qeq(dx, Q1)) {
    const w = whyDivide(dx, dy, r, dec);
    return { ...w, title: `$y$ は $${N(dy.n < 0 ? qneg(dy) : dy)}$ ずつ${dy.n < 0 ? '減って' : '増えて'}いるのに、ちがうの？`, rule: `$y$ が $${N(dy)}$ 変わる間に、$x$ は $${N(dx)}$ 増えている。$x$ が **1 増えたとき**の分にすると、$${N(r)}$。`, warn: '$y$ の差だけを見て決めないこと。かならず、$x$ の増え方も見よう。' };
  }
  if (i0 >= 0 && qeq(t.ys[i0], a))
    return why(`表に $${N(a)}$ があるのに、ちがうの？`, `その $${N(a)}$ は、$x=0$ のときの $y$ の**値**。どれだけ**増えたか**を表す数ではない。`, [{ lines: [ctr(`x=#b{0}→y=#d{${N(a)}}`), ctr(`"変化の割合"　${overIs(dy, dx, r, dec)}`)], note: '上は「はじめの高さ」、下は「1 進んだときに増える分」' }], '$x=0$ のときの $y$ は、式 $y=ax+b$ の $b$。変化の割合は $a$ のほうだよ。');
  if (qeq(r, qneg(a)))
    return why(`$${N(a)}$ と $${N(r)}$ は、どうちがうの？`, `$y$ が**減る**ときは、増加量が負の数。だから、変化の割合も**負の数**になる。`, [{ lines: [ctr(`#c{${N(t.ys[1])}}-${t.ys[0].n < 0 ? `(${N(t.ys[0])})` : N(t.ys[0])}=#c{${N(dy)}}`)], note: `$y$ は $${N(t.ys[0])}$ から $${N(t.ys[1])}$ へ。あとの数から、前の数をひくと $${N(dy)}$` }], '大きさが同じでも、符号がちがえば、別の変化の割合。');
  if (dy.n && qeq(qdiv(dx, dy), a))
    return why('わり算の上と下は、どう決めるの？', '「$x$ が **1** 増えたときの分」にするので、$x$ の増加量で**わる**。だから、$x$ が下（分母）。', [{ lines: [ctr(overIs(dy, dx, r, dec))], note: `$x$ が $${N(dx)}$ 増えて、$y$ は $${N(dy)}$ 変わる。1 あたりは $${N(r)}$` }], `上と下を逆にすると、$${N(a)}$ になってしまう。それは「$y$ が 1 増えるときの $x$」。`);
  /* まちがえやすい所が無い表では、変化の割合の意味を、1回だけ話す */
  return first ? whyDivide(dx, dy, r, dec) : undefined;
}

function solvePick(p: Pick): ReturnType<Mod<Pick>['solve']> {
  const { a, ts, dec } = p,
    b = steps(),
    N = (q: Rat): string => nMx(q, dec),
    A = N(a),
    all = ts.map((t) => t.name).join('・');
  const rows = (t: Tab): string => `${t.name}：x は ${t.xs.map((x) => alt(N(x))).join('、')}、y は ${t.ys.map((y) => alt(N(y))).join('、')}`;
  const know = (n: number): string => ts.slice(0, n + 1).map((t) => `${t.name} は${t.same ? ` ${alt(N(t.r[0]))}` : '一定でない'}`).join('、');

  b.start(say(`変化の割合が**いつも** $#c{${A}}$ の表をさがす`), {
    label: `${ts.length}つの表を見る`,
    goal: `変化の割合が $${A}$ の表をえらぶ`,
    desc: '変化の割合は、$y$ の増加量を $x$ の増加量でわったもの。表を1つずつ調べる',
    fig: show(p, { alt: `表が ${ts.length}つ。${ts.map(rows).join('。')}` }),
  });

  let told = false;
  ts.forEach((t, i) => {
    const n = t.xs.length,
      r = t.r[0],
      flat = allSame(t.dx) && allSame(t.dy),
      i0 = t.xs.findIndex((x) => x.n === 0),
      gap = !allSame(t.dx) || !qeq(t.dx[0], Q1);
    const slip = t.same && !t.hit && allSame(t.dy) && qeq(t.dy[0], a);
    const verdict = !t.same ? 'わり算の答えが、列によってちがう。一定ではない' : t.hit ? `どの列でも $${N(r)}$。さがしている表` : slip ? `$y$ の差は $${N(t.dy[0])}$ でも、$x$ は $${N(t.dx[0])}$ 増えている。1 あたりは $${N(r)}$` : `どの列でも $${N(r)}$。$${A}$ ではない`;
    const odd = t.r.find((q) => !qeq(q, r));
    b.group({
      label: `${t.name} を調べる`,
      goal: `${t.name} の変化の割合を求める`,
      desc: verdict,
      quiz: choose(`${t.name} の変化の割合は？`, t.same ? `いつも $${N(r)}$` : '一定ではない', [
        !t.same && [`いつも $${N(r)}$`, 'それは、はじめの 2列だけ。ほかの列でも、わり算をしてみよう'],
        !t.same && !!odd && [`いつも $${N(odd)}$`, 'そうならない列もあるよ。ぜんぶの列を見よう'],
        t.same && gap && [`いつも $${N(t.dy[0])}$`, `$y$ の差だけになっているよ。$x$ は $${N(t.dx[0])}$ 増えているね`],
        t.same && r.n !== 0 && [`いつも $${N(qdiv(Q1, r))}$`, '上と下が逆だよ。$x$ の増加量で**わる**'],
        t.same && i0 >= 0 && [`いつも $${N(t.ys[i0])}$`, 'それは、$x=0$ のときの $y$ の値。増え方ではないよ'],
        t.same && r.n !== 0 && [`いつも $${N(qneg(r))}$`, '$y$ が増えているか、減っているかを、たしかめよう'],
        t.same && ['一定ではない', 'となりどうしのわり算の答えを、もう一度くらべてみよう'],
        [`いつも $${N(qadd(r, Q1))}$`, 'わり算を、もう一度たしかめよう'],
      ]),
    });
    b.step(say(`${t.name}：$x$ は ${each(t.dx, 'b', dec)}、$y$ は ${each(t.dy, 'c', dec)}`), {
      label: '増加量を書く',
      desc: gap ? '上の矢印が $x$、下の矢印が $y$。$x$ の増え方が $1$ ずつではないことに注意' : '上の矢印が $x$ の増加量、下の矢印が $y$ の増加量',
      fig: show(p, { hops: i, done: i - 1, alt: `${t.name} の表。x の増加量は ${t.dx.map((q) => alt(sMx(q, dec))).join('、')}、y の増加量は ${t.dy.map((q) => alt(gainMx(q, dec))).join('、')}` }),
      fresh: true,
    });
    const w = whyTab(t, a, dec, !told);
    if (w?.title === ABOUT) told = true;
    const div: Line[] = flat ? [ctr(overIs(t.dy[0], t.dx[0], r, dec))] : t.r.map((q, j) => ctr(`x:${N(t.xs[j])}→${N(t.xs[j + 1])}"　"${overIs(t.dy[j], t.dx[j], q, dec)}`));
    b.step(div, {
      label: 'わり算をする',
      desc: verdict,
      fig: show(p, { hops: i, done: i, alt: `${know(i)}。${n}列とも調べた` }),
      why: w,
      fresh: true,
    });
  });

  const hits = ts.filter((t) => t.hit),
    right = hits.map((t) => t.name).join(' と ');
  const say1 = (names: string): string => (names ? names : 'あてはまる表は無い');
  /* ほかの選び方：1つだけ・2つ。その表をえらびたくなるわけに合わせて、一言をかえる */
  const slipOf = (t: Tab): string => (!t.same ? `${t.name} は、列によって、わり算の答えがちがったよ` : t.hit ? `${t.name} のほかにも、あてはまる表があるよ` : `${t.name} の、わり算の答えを思い出そう`);
  const two = ts.flatMap((t, i) => ts.slice(i + 1).map((u) => [t, u] as const));
  b.add(say(hits.length ? `変化の割合がいつも $#c{${A}}$ なのは **${right}**` : `変化の割合がいつも $#c{${A}}$ の表は、**無い**`), {
    label: 'あてはまる表をえらぶ',
    goal: `わり算の答えが $${A}$ の表をえらぶ`,
    desc: ts.map((t) => `${t.name} は${t.same ? ` $${N(t.r[0])}$` : '一定でない'}`).join('、'),
    fig: show(p, { done: ts.length - 1, end: true, alt: hits.length ? `${right} の表だけが、○` : `${all} の、どれにも ○ がつかない` }),
    why: whyGraph(p),
    quiz: choose(`変化の割合がいつも $${A}$ になる表は？`, say1(right), [
      ...ts.map((t): [string, string] | false => t.name !== right && [t.name, slipOf(t)]),
      ...two.map(([t, u]): [string, string] | false => `${t.name} と ${u.name}` !== right && [`${t.name} と ${u.name}`, t.hit && u.hit ? 'もう1つの表も、見なおしてみよう' : slipOf(t.hit ? u : t)]),
      hits.length > 0 && ['あてはまる表は無い', '1つずつ、わり算の答えを見なおしてみよう'],
    ]),
    fresh: true,
  });
  const h = hits[0],
    l = h && linOf(h, dec),
    e = h && h.xs.length - 1;
  return b.done({
    answer: hits.length ? `**${right}**` : 'あてはまる表は**無い**',
    check: h
      ? `${h.name} を式にすると $y=${linMx(l)}$。右はしの $x=${N(h.xs[e])}$ を入れると $${subMx(l, h.xs[e], 'k')}=${N(h.ys[e])}$。表と合っている！`
      : `変化の割合は、${ts.map((t) => `${t.name} が${t.same ? ` $${N(t.r[0])}$` : '一定でない'}`).join('、')}。どれも「いつも $${A}$」ではない！`,
    doneGoal: '表をえらべた！',
  });
}

export const pickMod: Mod<Pick> = {
  kind: {
    k: 'pick',
    name: '変化の割合で表をえらぶ',
    group: '変化の割合',
    sub: 'ア・イ・ウのどれ？',
    form: '変化の割合が {0} の表は？\n$"ア\u00a0の\u00a0"x$ {1}\n$"ア\u00a0の\u00a0"y$ {2}\n$"イ\u00a0の\u00a0"x$ {3}\n$"イ\u00a0の\u00a0"y$ {4}\n$"ウ\u00a0の\u00a0"x$ {5}\n$"ウ\u00a0の\u00a0"y$ {6}',
    f: [{ name: 'さがす変化の割合', keys: ['frac'], ops: '-.', size: 's' }, ...NAMES.flatMap((n) => ['x', 'y'].map((c): FieldDef => ({ name: `${n} の ${c}`, keys: [','], ops: '-.', size: 'full' })))],
    ex: [
      vals('pick', [2, '0,1,2,3', '2,3,4,5', '0,2,4,6', '1,3,5,7', '0,3,6,9', '1,7,13,19']),
      vals('pick', [-3, '0,1,2,3', '7,4,1,-2', '', '-5,-2,1,4', '', '4,1,-4,-11']),
      vals('pick', ['[1/2]', '-4,-2,0,2', '1,2,3,4', '0,1,2,3', '-1,1,3,5', '', '']),
    ],
    note: 'コンマで区切って入れる（3〜5個）。イ と ウ の x は、ア と同じなら空でよい',
    preview: previewPick,
  },
  read: readPick,
  text: (p) => `変化の割合が ${alt(nMx(p.a, p.dec))} の表を、${p.ts.map((t) => t.name).join('・')} からえらぶ`,
  ask: (p) => ({
    text: `${p.ts.map((t) => t.name).join('、')} の表は、それぞれ $x$ と $y$ の関係を表している。**変化の割合**が、いつも $${nMx(p.a, p.dec)}$ になるのはどれ？`,
  }),
  start: (p) => `変化の割合が ${alt(nMx(p.a, p.dec))} の表をさがす`,
  solve: solvePick,
};
