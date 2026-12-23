/* 動く点と面積。
 *   dot   … 長方形の辺の上を、点P が動く      dotr … 直角三角形の辺の上を、点P が動く
 *   dot2  … 点が2つ動く                        ovl  … 図形が動いて重なる
 *   dread … 面積のグラフから、辺の長さや速さを逆に読む
 * 面積が一次関数になるのは、「底辺が一定で、高さが同じだけずつ変わる」とき。どの型も、この見方で式をつくる。 */
import { UserError } from '../../core/step.ts';
import { at } from '../../figure/chart.ts';
import { dotp, poly, seg, txt, type El, type Scene } from '../../figure/scene.ts';
import { bars, sheet } from '../../figure/story.ts';
import { choose, steps, why, type Builder } from '../../kit/build.ts';
import { ctr, eq, say } from '../../kit/line.ts';
import type { Why } from '../../kit/theme.ts';
import { chooseVal } from '../../kit/value.ts';
import { rNum, rOpt, vals } from '../../kit/vals.ts';
import { qnum } from '../../math/num.ts';
import { Duo, N, Q, T, dom, lin, le, lt, mk, pcOf, pieceAt, qadd, qdiv, qeq, qmul, qneg, qsub, readout, tickAt, valAt, yAt, type Look, type Mod, type Pc, type Rat } from './core.ts';
import { checkFrom, useAt, useWhen, type Ctx, type Hits } from './moves.ts';

const sec = (q: Rat): string => `$${N(q)}$ 秒`;
const cm = (q: Rat): string => `$${N(q)}$ cm`;
/** 文字式の長さ。たし算・ひき算があるときは、かっこでくくってから単位をつける：(18−2x) cm */
const ln = (e: string): string => (/.[-+]/.test(e) ? `$(${e})$ cm` : `$${e}$ cm`);
const cm2 = (q: Rat): string => `$${N(q)}'cm'^2$`;
const half = Q(1, 2);
const H = 102;
type XY = [number, number];

/* ---- 図形の絵 ---- */

interface Pic {
  /** 頂点の名前 → 紙の px */
  V: Record<string, XY>;
  /** 頂点の順（ふちの線） */
  ring: string[];
  /** P が通る順 */
  path: string[];
  /** 道のり（cm）。path の辺ごと */
  len: number[];
  /** 三角形の、動かない2つの頂点 */
  base: [string, string];
  /** 辺の長さの文字 */
  side: Record<string, string>;
}
const lerp = (a: XY, b: XY, k: number): XY => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
const center = (g: Pic): XY => {
  const p = g.ring.map((n) => g.V[n]);
  return [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length];
};
/** 道のり s cm 進んだ所と、何番目の辺の上か */
function onPath(g: Pic, s: number): { p: XY; i: number } {
  let r = s;
  for (let i = 0; i < g.len.length; i++) {
    if (r <= g.len[i] + 1e-9 || i === g.len.length - 1) return { p: lerp(g.V[g.path[i]], g.V[g.path[i + 1]], Math.min(1, Math.max(0, r / g.len[i]))), i };
    r -= g.len[i];
  }
  return { p: g.V[g.path[0]], i: 0 };
}
/** 辺の外がわに置く文字 */
function outer(g: Pic, id: string, a: XY, b: XY, v: string, o: { pen?: 'b' | 'c' | 'k'; bold?: boolean } = {}): El {
  const [cx, cy] = center(g),
    m = lerp(a, b, 0.5);
  const up = Math.abs(a[0] - b[0]) < 1;
  if (up) return txt(id, at(m[0] + (m[0] < cx ? -7 : 7), m[1]), v, { size: 13, anchor: m[0] < cx ? 'r' : 'l', enter: 'none', ...o });
  if (Math.abs(a[1] - b[1]) < 1) return txt(id, at(m[0], m[1] + (m[1] < cy ? -10 : 11)), v, { size: 13, enter: 'none', ...o });
  return txt(id, at(m[0] + 10, m[1] - 9), v, { size: 13, anchor: 'l', enter: 'none', ...o });
}
/** s … 進んだ道のり（cm）。vary … 変わる長さ（'up' は出発点から P まで、'down' は P から終点まで）に書く文字 */
function dotPic(g: Pic, s: number, o: { tri?: boolean; vary?: { k: 'up' | 'down'; v: string }; hbase?: boolean; hide?: boolean } = {}): El[] {
  const { p, i } = onPath(g, s);
  const c = center(g),
    d = Math.hypot(c[0] - p[0], c[1] - p[1]) || 1;
  const P = at(p[0], p[1]);
  const ps = g.ring.map((n) => at(...g.V[n]));
  const U = g.V[g.path[i]],
    W = g.V[g.path[i + 1]];
  const hide = o.vary ? [g.path[i], g.path[i + 1]].sort().join('') : '';
  const A = at(...g.V[g.base[0]]),
    B = at(...g.V[g.base[1]]);
  const tri = o.tri !== false;
  return [
    poly('tri', [A, P, B], { pen: 'c', fill: tri ? 0.26 : 0, w: 1.6, line: tri, enter: 'none' }),
    poly('rec', ps, { pen: 'k', w: 2, enter: 'none' }),
    ...g.len.slice(0, i + 1).map((_, j) => {
      const a = g.V[g.path[j]],
        b = j < i ? g.V[g.path[j + 1]] : p;
      return seg(`tr${j}`, at(...a), at(...b), { pen: 'b', w: 4, o: o.vary?.k === 'down' ? 0.3 : 0.75, enter: 'none' });
    }),
    ...(o.vary?.k === 'down' ? [seg('vr', P, at(...W), { pen: 'b', w: 5, hot: true, enter: 'none' })] : []),
    ...(o.vary?.k === 'up' ? [seg('vr', at(...U), P, { pen: 'b', w: 5, hot: true, enter: 'none' })] : []),
    ...(o.hbase ? [seg('bs', A, B, { pen: 'c', w: 4.5, enter: 'none' })] : []),
    ...Object.entries(g.side)
      .filter(([k]) => k !== hide)
      .map(([k, v]) => outer(g, `sd${k}`, g.V[k[0]], g.V[k[1]], v)),
    ...(o.vary ? [outer(g, 'vrt', o.vary.k === 'up' ? U : p, o.vary.k === 'up' ? p : W, o.vary.v, { pen: 'b', bold: true })] : []),
    ...g.ring.map((n) => {
      const q = g.V[n],
        e = Math.hypot(q[0] - c[0], q[1] - c[1]) || 1;
      return txt(`v${n}`, at(q[0] + ((q[0] - c[0]) / e) * 11, q[1] + ((q[1] - c[1]) / e) * 11), n, { size: 14, enter: 'none' });
    }),
    dotp('P', P, { pen: 'b', r: 6, enter: 'none' }),
    /* 三角形の下の辺では、中へよせると線や C と重なるので、点の右上に書く */
    txt('Pt', g.ring.length === 3 && Math.abs(p[1] - g.V.C[1]) < 0.5 && p[0] > g.V.B[0] + 1 ? at(p[0] + 7, p[1] - 14) : at(p[0] + ((c[0] - p[0]) / d) * 14, p[1] + ((c[1] - p[1]) / d) * 14), 'P', { size: 14, pen: 'b', bold: true, halo: true, enter: 'none' }),
  ];
}
/** たて h・よこ w（cm）を、絵に入る大きさにする。つぶれすぎないように、比を 1:2.6 までにとどめる */
function fitBox(h: number, w: number): { x: number; y: number; w: number; h: number } {
  const r = Math.min(2.6, Math.max(1 / 1.5, w / h));
  let ph = 62,
    pw = ph * r;
  if (pw > 112) {
    pw = 112;
    ph = pw / r;
  }
  return { x: 52, y: 17 + (62 - ph) / 2, w: pw, h: ph };
}

interface DotFig {
  D: Duo;
  look(t: number, o?: Partial<Look> & { vary?: { k: 'up' | 'down'; v: string }; hbase?: boolean }): Look;
}
function areaDuo(pcs: Pc[], wide: Rat[], X?: number): Duo {
  const top = Math.max(...pcs.flatMap((p) => [qnum(yAt(p, p.x0)), qnum(yAt(p, p.x1))]));
  return new Duo({ H, gh: 104, X: X ?? qnum(pcs[pcs.length - 1].x1), Y: top, xName: '時間"（秒）"', yName: `面積"（"'cm'^2"）"`, curves: [{ id: 'f', pen: 'a', pcs }], wide: wide.map(N) });
}
const out = (l: Partial<Look>, t: number, u: number, pcs: Pc[]): El[] => {
  const x = l.xv === undefined ? tickAt(t, u, pcs) : l.xv;
  return readout(x === null ? '？' : `${N(x)}"秒"`, l.yv ? `${N(l.yv)}'cm'^2` : null, { nameX: '時間', nameY: '面積', x: 208, w: 44, y: 32 });
};
function dotFig(g: Pic, v: Rat, pcs: Pc[], wide: Rat[]): DotFig {
  const D = areaDuo(pcs, wide),
    u = D.g.sx;
  return {
    D,
    look: (t, l = {}) => {
      const { vary, hbase, ...r } = l;
      return { t, alt: `図形の辺の上を動く点 P と、面積のグラフ`, ...r, pic: [...dotPic(g, qnum(v) * t, { ...(vary ? { vary } : {}), ...(hbase ? { hbase } : {}) }), ...out(l, t, u, pcs), ...(l.pic ?? [])] };
    },
  };
}
const ctxOf = (b: Builder, D: Duo, look: Ctx['look'], pcs: Pc[], names: string[], yn = '面積'): Ctx => ({ b, D, id: 'f', pcs, names, look, when: (n) => `${n} 秒後`, yn, uy: "$'cm'^2$" });

/* ---- 1つの区間 ---- */

interface Part {
  /** 辺の名前（AB） */
  on: string;
  kind: 'up' | 'flat' | 'down';
  /** 動かない長さ（底辺か高さ）の名前と、長さ */
  fix: string;
  fixQ: Rat;
  /** 変わる長さの名前（AP・DP）。flat なら、変わらない高さの名前 */
  vary: string;
  /** flat のときの高さ */
  hq?: Rat;
  /** 底辺が動かない（true）か、底辺が変わって高さが動かない（false）か */
  baseFixed: boolean;
}
/** 目的の文。変域が長い分数のときは、1行に入らないので、辺の名前で言う */
const domGoal = (p: Pc, on: string, tri: string): string => (dom(p).length > 14 ? `P が辺 ${on} の上のときの、△${tri} の面積を式にする` : `$${dom(p)}$ のときの、△${tri} の面積を式にする`);
/** 折れ目の時間を求める手 */
function turnSteps(b: Builder, F: DotFig, g: Pic, v: Rat, ts: Rat[], lens: Rat[], tri: string): void {
  const mid = Math.min(1, lens.length - 2);
  const name = g.path.slice(1);
  const sums = lens.map((_, i) => lens.slice(0, i + 1));
  const ask = mid;
  b.add(sums.map((s, i) => eq(`"P が ${name[i]} に着く"`, `${s.length > 1 ? `(${s.map(N).join('+')})` : N(s[0])}÷${N(v)}=${N(ts[i])}`)), {
    label: '曲がる時間を求める',
    goal: 'P がどの辺の上にいるかで、場合を分ける',
    desc: `時間 ＝ 道のり ÷ 速さ。P が ${g.path.slice(1, -1).join('・')} で曲がると、△${tri} の変わり方も変わる`,
    quiz: chooseVal(`P が ${name[ask]} に着くのは、何秒後？`, `$${N(ts[ask])}$ 秒後`, [
      ask > 0 ? [`$${N(qdiv(lens[ask], v))}$ 秒後`, `${g.path[0]} から ${name[ask]} まで、進んだ道のりをぜんぶたそう`] : null,
      [`$${N(sums[ask].reduce((s, q) => qadd(s, q), Q(0)))}$ 秒後`, `それは道のり（cm）だよ。1秒に $${N(v)}$ cm 進むよ`],
      [`$${N(qmul(v, sums[ask].reduce((s, q) => qadd(s, q), Q(0))))}$ 秒後`, '時間は、道のりを速さで「わる」と出るよ'],
      [`$${N(qadd(ts[ask], Q(1)))}$ 秒後`, '道のりを、もう一度たしかめよう'],
    ]),
    why: why('なぜ、辺ごとに分けるの？', `P がいる辺が変わると、三角形の変わり方が変わるから。グラフも、そこで折れ曲がる。`, [{ play: lens.map((_, i) => F.D.at(F.look((i ? qnum(ts[i - 1]) : 0) * 0.5 + qnum(ts[i]) * 0.5, { upto: { f: -1 } }))), ms: 1200, note: `P が ${g.path.slice(0, -1).map((n, i) => `辺 $${n}${g.path[i + 1]}$`).join(' → ')} の上にいるとき` }], '1つの式だけで、全部を表すことはできない。'),
    ...F.D.run(0, qnum(ts[ts.length - 1]), (t) => F.look(t, { upto: { f: -1 } }), 3200),
  });
}
/** 底辺が一定で高さが変わると、一次関数になるわけ */
function whyBase(F: DotFig, p: Pc, i: number, part: Part, v: Rat, tri: string): Why {
  const x0 = qnum(p.x0),
    w = qnum(p.x1) - x0;
  const up = part.kind === 'up';
  return why(
    'なぜ、面積が一次関数になるの？',
    `${part.baseFixed ? `底辺 $${part.fix}$` : `高さ $${part.fix}$`} は変わらない。${part.baseFixed ? '高さ' : '底辺'}だけが、いつも同じ速さで${up ? 'ふえる' : 'へる'}から。`,
    [
      { play: [0.25, 0.5, 0.75].map((k) => F.D.at(F.look(x0 + w * (up ? k : k), { now: ['f'], hbase: part.baseFixed, upto: { f: qnum(p.x1) }, hot: [`f${i}`], alt: `△${tri} の${part.baseFixed ? '高さ' : '底辺'}だけが変わる` }))), ms: 1000, note: `1秒ごとに、$${part.vary}$ は $${N(v)}$ cm ずつ${up ? '長く' : '短く'}なる。面積も、同じ量ずつ${up ? 'ふえる' : 'へる'}` },
    ],
  );
}
/** 1つの区間の式をつくる手 */
function partSteps(c: Ctx, F: DotFig, i: number, part: Part, v: Rat, total: Rat, tri: string): void {
  const p = c.pcs[i],
    b = c.b,
    f = lin(p.a, p.b),
    x0 = qnum(p.x0),
    x1 = qnum(p.x1),
    mid = (x0 + x1) / 2;
  const vx = lin(v, Q(0)),
    up: Record<string, number> = { f: x1 },
    before: Record<string, number> = { f: i ? x0 : -1 };
  const nm = `P が辺 ${part.on} の上`;
  if (part.kind === 'flat') {
    b.add([ctr(`y=[1/2]×${N(part.fixQ)}×${N(part.hq!)}=#a{${f}}`)], {
      label: `${nm}の式`,
      goal: domGoal(p, part.on, tri),
      desc: `底辺 $${part.fix}$ も、高さも変わらない。面積はずっと ${cm2(p.b)}`,
      quiz: chooseVal(`P が辺 $${part.on}$ の上にいる間の式は、どれ？`, `$y=${f}$`, [
        [`$y=${lin(c.pcs[0].a, Q(0))}$`, '高さは、もう変わらないよ'],
        [`$y=${N(qmul(part.fixQ, part.hq!))}$`, '三角形の面積は、$[1/2]$ をかけるよ'],
        [`$y=0$`, 'グラフが水平でも、面積は 0 ではないよ'],
      ]),
      why: why('P が動いているのに、なぜ変わらないの？', `P は、底辺 $${part.fix}$ と平行に動いている。だから、高さが変わらない。`, [{ play: [0.15, 0.5, 0.85].map((k) => F.D.at(F.look(x0 + (x1 - x0) * k, { hbase: true, upto: up, now: ['f'], hot: [`f${i}`] }))), ms: 1000, note: '三角形の形は変わるけれど、底辺も高さも同じ。面積も同じ' }]),
      ...F.D.run(x0, x1, (t) => F.look(t, { upto: { f: t }, now: ['f'], hbase: true })),
      fresh: true,
    });
    return;
  }
  const down = part.kind === 'down';
  const expr = down ? `${N(total)}-${vx}` : vx;
  b.group({
    label: `${nm}の式`,
    goal: domGoal(p, part.on, tri),
    desc: `$${part.vary}=${expr}$ だから、$y=${f}$`,
    quiz: [
      ...chooseVal(`P が辺 $${part.on}$ の上のとき、$${part.vary}$ の長さは？`, ln(expr), down
        ? [
            [`$${vx}$ cm`, `それは、出発点から P まで進んだ道のりだよ。残りの長さを考えよう`],
            [ln(lin(v, qneg(total))), 'ひく順が逆だよ。全部の道のりから、進んだ分をひこう'],
            [ln(`${N(qsub(total, qmul(v, p.x0)))}-${vx}`), `$x$ は、出発してからの時間。進んだ道のりは、はじめからの $${vx}$ cm だよ`],
          ]
        : [
            [ln(`x+${N(v)}`), `1秒に $${N(v)}$ cm だから、$x$ 秒ではかけ算になるよ`],
            v.n !== v.d ? ['$x$ cm', `1秒に $${N(v)}$ cm 進むよ`] : null,
            [`$[x/${N(qadd(v, v.n === v.d ? Q(1) : Q(0)))}]$ cm`, '道のり ＝ 速さ × 時間 だよ'],
            [ln(lin(v, part.fixQ)), `$${part.vary}$ は、P が進んだ分だけの長さだよ`],
          ]),
      ...chooseVal('面積 $y$ の式は、どれ？', `$y=${f}$`, [
        [`$y=${lin(qmul(p.a, Q(2)), qmul(p.b, Q(2)))}$`, '三角形の面積は、$[1/2]$ をかけるよ'],
        down ? [`$y=${lin(p.a, Q(0))}$`, `$${part.vary}$ は ${ln(expr)}。全部の道のりも、わすれずに`] : [`$y=${lin(qmul(half, part.fixQ), Q(0))}$`, `$${part.vary}$ は $${vx}$ cm だよ`],
        [`$y=${lin(qneg(p.a), p.b)}$`, down ? 'P が進むと、面積はへっていくよ' : 'P が進むと、面積はふえていくよ'],
      ]),
    ],
  });
  b.step([eq(part.vary, expr)], {
    label: down ? '残りの長さを表す' : '変わる長さを表す',
    desc: down ? `全部の道のり $${N(total)}$ cm から、進んだ $${vx}$ cm をひく` : `1秒に $${N(v)}$ cm 進むから、$x$ 秒では $${vx}$ cm`,
    fig: F.D.at(F.look(mid, { upto: before, vary: { k: part.kind as 'up' | 'down', v: part.vary }, xv: null })),
    why: down
      ? why('残りの長さは、どう考えるの？', `P の通り道を、まっすぐにのばして見る。全部の道のりから、進んだ分をひけばよい。`, [
          { fig: sheet('通り道をまっすぐにのばした帯。進んだ分と、残り', [(y) => bars('ln', [{ parts: [{ n: qnum(v) * mid, v: `"進んだ "${vx}`, pen: 'b' }, { n: Math.max(0.01, qnum(total) - qnum(v) * mid), v: part.vary, pen: 'c' }], up: [{ of: [0, 1], v: `"全部で "${N(total)}'cm'` }] }], { y })]), note: `$${part.vary}=${N(total)}-${vx}$` },
        ], `$${part.vary}=${vx}$ としないように。$${vx}$ は、出発点からの道のり。`)
      : whyBase(F, p, i, part, v, tri),
    fresh: true,
  });
  const fx = part.baseFixed ? [N(part.fixQ), down ? `(${expr})` : vx] : [down ? `(${expr})` : vx, N(part.fixQ)];
  b.step([ctr(`y=[1/2]×${fx[0]}×${fx[1]}`)], {
    label: '面積の式に入れる',
    desc: `底辺 $${part.baseFixed ? part.fix : part.vary}$、高さ $${part.baseFixed ? part.vary : part.fix}$ の三角形`,
    fig: F.D.at(F.look(mid, { upto: before, vary: { k: part.kind as 'up' | 'down', v: part.vary }, hbase: part.baseFixed, xv: null })),
    ...(down ? { why: whyBase(F, p, i, part, v, tri) } : {}),
    fresh: true,
  });
  b.step([ctr(`y=#a{${f}}\u3000(${dom(p)})`)], { label: '計算してまとめる', desc: down ? `かっこの前は $[1/2]×${N(part.fixQ)}=${N(qmul(half, part.fixQ))}$。かっこの中のどちらにもかける` : `$[1/2]×${N(part.fixQ)}×${N(v)}=${N(p.a)}$`, ...F.D.run(x0, x1, (t) => F.look(t, { upto: { f: t }, now: ['f'] })) });
}
/** 答えの文（いくつあっても） */
function timesText(h: Hits): string {
  const a = [...h.xs.map((x) => ({ k: qnum(x), t: `**$${N(x)}$ 秒後**` })), ...(h.flat ? [{ k: qnum(h.flat.x0), t: `**$${N(h.flat.x0)}$ 秒後から $${N(h.flat.x1)}$ 秒後まで**` }] : [])].sort((p, q) => p.k - q.k);
  return a.map((x) => x.t).join('と、');
}
const askAW = { name: '求めるもの', items: [{ v: 'at', t: 'その時間の面積' }, { v: 'when', t: '面積がその値になる時' }] };
/** 出題と入力で共通の、範囲の確かめ */
function checkAsk(q: Rat, askX: boolean, end: Rat, top: Rat, endWord: string): void {
  if (!askX && lt(end, q)) throw new UserError(`${endWord}（${T(end)} 秒後）までの時間にしてください`);
  if (askX && lt(top, q)) throw new UserError(`面積は、いちばん大きくても ${T(top)} cm² です。それより大きくなることはありません`);
  if (askX && q.n === 0) throw new UserError('面積が 0 になるのは、三角形ができないときです。0 より大きい数にしてください');
}
const tooThin = (a: Rat, b: Rat): void => {
  if (qnum(a) > qnum(b) * 12 || qnum(b) > qnum(a) * 12) throw new UserError('たてとよこの長さが、ちがいすぎます。図で見分けられる数にしてください');
};
/** 面積の値から逆に、図形で確かめる文 */
function areaCheck(c: Ctx, x: Rat): string {
  return checkFrom(c, x);
}
/** 式と変域をまとめて答える（「y を x の式で表そう」のとき） */
function finishExpr(c: Ctx): ReturnType<Mod['solve']> {
  const ps = c.pcs,
    n = ps.length,
    E = qnum(ps[n - 1].x1);
  const fx = (p: Pc): string => `y=${lin(p.a, p.b)}`;
  const folds = ps.slice(0, -1).map((p, i) => mk(p.x1, yAt(p, p.x1), { id: `v${i}` }));
  /* さいごの区間のまん中の時間で、どの式を使うかをきく */
  const last = ps[n - 1],
    m0 = qmul(half, qadd(last.x0, last.x1)),
    m = le(Q(Math.floor(qnum(m0))), last.x0) ? m0 : Q(Math.floor(qnum(m0)));
  const f1 = ps[0].x1,
    y1 = yAt(ps[0], f1);
  c.b.add(
    ps.map((p) => ctr(`${fx(p)}\u3000(${dom(p)})`)),
    {
      label: '式と変域をまとめる',
      goal: `${n} つの式を、$x$ の変域といっしょに書く`,
      desc: '式だけでは、いつ使うのかが分からない。変域もセットで書く',
      quiz: choose(`$x=${N(m)}$ のときの面積を求めるなら、どの式を使う？`, `$${fx(last)}$`, [...ps.slice(0, -1).reverse().map((p, k): [string, string] => [`$${fx(p)}$`, `それは、$x$ が $${N(ps[n - 2 - k].x0)}$ から $${N(ps[n - 2 - k].x1)}$ までの式だよ`]), ['どれを使ってもよい', '入れて計算すると、ちがう値になるよ。変域を見よう']]),
      why: why('なぜ、変域も書くの？', 'P がいる辺がかわると、使う式もかわるから。変域は「この式を使ってよい時間」を表している。', [{ play: ps.map((p) => c.D.at(c.look((qnum(p.x0) + qnum(p.x1)) / 2, { now: ['f'] }))), ms: 1200, note: ps.map((p) => `$${dom(p)}$ なら $${fx(p)}$`).join('、') }]),
      ...c.D.run(0, E, (t) => c.look(t, { upto: { f: t }, now: ['f'], marks: t >= E - 1e-9 ? folds : [] }), 2800),
      fresh: true,
    },
  );
  return c.b.done({
    answer: ps.map((p) => `**$${fx(p)}$**（$${dom(p)}$）`).join('、'),
    check: `折れ目の $x=${N(f1)}$ を入れると、前の式もあとの式も $y=${N(y1)}$。グラフがつながっている！`,
    doneGoal: '変域ごとに、式で表せた！',
  });
}
function finishDot(c: Ctx, q: Rat, askX: boolean, expr = false, still = '底辺も高さも'): ReturnType<Mod['solve']> {
  if (expr) return finishExpr(c);
  if (askX) {
    const h = useWhen(c, q, { goal: `$y=${N(q)}$ となる $x$ を求める` });
    const x = h.xs[h.xs.length - 1];
    return c.b.done({
      answer: timesText(h),
      check: h.flat && !h.xs.length ? `その間は、${still}変わらない。だから、ずっと ${cm2(q)}。` : `${areaCheck(c, x)}`,
      doneGoal: '面積の変わり方が分かった！',
    });
  }
  const y = useAt(c, q, { goal: `$x=${N(q)}$ を入れて、面積を求める` });
  return c.b.done({ answer: `**${cm2(y)}**`, check: areaCheck(c, q), doneGoal: '面積の変わり方が分かった！' });
}

/* ---- dot ---- */

export interface Dot {
  a: Rat;
  b: Rat;
  v: Rat;
  way: 'abcd' | 'bcda';
  q: Rat;
  askX: boolean;
  /** 値ではなく、変域ごとの式を答える */
  expr?: boolean;
}
function rectPic(a: Rat, b: Rat, path: string[], base: [string, string], side: Record<string, string>): Pic {
  const r = fitBox(qnum(a), qnum(b));
  const L: Record<string, number> = { AB: qnum(a), CD: qnum(a), BC: qnum(b), DA: qnum(b) };
  return {
    V: { A: [r.x, r.y], B: [r.x, r.y + r.h], C: [r.x + r.w, r.y + r.h], D: [r.x + r.w, r.y] },
    ring: ['A', 'B', 'C', 'D'],
    path,
    len: path.slice(1).map((n, i) => L[path[i] + n]),
    base,
    side,
  };
}
export const dotMod: Mod<Dot> = {
  kind: {
    k: 'dot',
    name: '長方形の辺の上',
    group: '動く点と面積',
    sub: '点P が、3つの辺を動く',
    form: 'AB＝{0} cm、BC＝{1} cm の長方形 ABCD。\n点P が毎秒 {2} cm で {a} と動く。\n{b}\n時間（秒）か面積（cm²）：{3}',
    f: [
      { name: 'AB の長さ', ops: '.', size: 's' },
      { name: 'BC の長さ', ops: '.', size: 's' },
      { name: 'P の秒速', ops: '.', size: 's' },
      { name: '時間か面積', ops: '.', size: 's' },
    ],
    o: [{ name: 'P の動き', items: [{ v: 'abcd', t: 'A→B→C→D（△APD）' }, { v: 'bcda', t: 'B→C→D→A（△ABP）' }] }, askAW],
    ex: [vals('dot', [6, 8, 2, 12], ['abcd', 'when']), vals('dot', [4, 6, 1, 13], ['abcd', 'at']), vals('dot', [6, 10, 2, 15], ['bcda', 'when']), vals('dot', [6, 8, 2, 24], ['abcd', 'when'])],
    preview: (v) => {
      try {
        const [a, b] = [rNum(v.f[0], 'AB', { pos: true, max: 1000 }), rNum(v.f[1], 'BC', { pos: true, max: 1000 })];
        const w = v.o[0] === 'bcda' ? ['B', 'C', 'D', 'A'] : ['A', 'B', 'C', 'D'];
        const g = rectPic(a, b, w, w[0] === 'A' ? ['A', 'D'] : ['A', 'B'], { AB: `${N(a)}'cm'`, BC: `${N(b)}'cm'` });
        return sheet(`長方形 ABCD。AB=${T(a)} cm、BC=${T(b)} cm`, [() => ({ els: dotPic(g, g.len[0] * 0.55), h: H })]);
      } catch {
        return null;
      }
    },
  },
  read(v) {
    const [a, b, s] = [0, 1, 2].map((i) => rNum(v.f[i], this.kind.f[i].name, { pos: true, max: 1000 })),
      way = rOpt(v, 0, ['abcd', 'bcda'] as const),
      askX = rOpt(v, 1, ['at', 'when'] as const) === 'when',
      q = rNum(v.f[3], askX ? '面積' : '時間', { min: 0, max: 1000000 });
    tooThin(a, b);
    const [L1, L2] = way === 'abcd' ? [a, b] : [b, a];
    checkAsk(q, askX, qdiv(qadd(qmul(L1, Q(2)), L2), s), qmul(half, qmul(a, b)), `P が ${way === 'abcd' ? 'D' : 'A'} に着く`);
    return { a, b, v: s, way, q, askX };
  },
  text: ({ a, b, v, way }) => `長方形${T(a)}cm×${T(b)}cmの辺を${way === 'abcd' ? 'A→B→C→D' : 'B→C→D→A'}と毎秒${T(v)}cm`,
  ask: ({ a, b, v, way, q, askX, expr }) => {
    const tri = way === 'abcd' ? 'APD' : 'ABP',
      w = way.toUpperCase();
    return { text: `$AB=${N(a)}'cm'$、$BC=${N(b)}'cm'$ の長方形 $ABCD$ がある。点 P は $${w[0]}$ を出発して、毎秒 ${cm(v)} で、辺の上を $${w[1]}$、$${w[2]}$ を通って $${w[3]}$ まで動く。\n出発してから $x$ 秒後の $△${tri}$ の面積を $y'cm'^2$ とする。${expr ? '$y$ を $x$ の式で表そう。$x$ の変域も書こう。' : askX ? `面積が ${cm2(q)} になるのは、何秒後？ すべて答えよう。` : `${sec(q)}後の面積は？`}` };
  },
  start: () => 'P の場所ごとに、面積を式とグラフにする',
  solve({ a, b, v, way, q, askX, expr }) {
    const path = way.toUpperCase().split(''),
      tri = way === 'abcd' ? 'APD' : 'ABP',
      [L1, B] = way === 'abcd' ? [a, b] : [b, a],
      total = qadd(qmul(L1, Q(2)), B);
    const t1 = qdiv(L1, v),
      t2 = qdiv(qadd(L1, B), v),
      t3 = qdiv(total, v),
      S = qmul(half, qmul(L1, B));
    const pcs = [pcOf(Q(0), Q(0), t1, S), pcOf(t1, S, t2, S), pcOf(t2, S, t3, Q(0))];
    const base: [string, string] = way === 'abcd' ? ['A', 'D'] : ['A', 'B'];
    const g = rectPic(a, b, path, base, { AB: `${N(a)}'cm'`, BC: `${N(b)}'cm'` });
    const F = dotFig(g, v, pcs, [S, askX ? q : yAt(pcs[pieceAt(pcs, q)], q)]);
    const bd = steps(),
      e = (i: number): string => path[i] + path[i + 1];
    const c = ctxOf(bd, F.D, F.look, pcs, [`P が辺 ${e(0)} の上`, `P が辺 ${e(1)} の上`, `P が辺 ${e(2)} の上`]);
    bd.start([], { label: '図形と点P を見る', goal: 'P が動くと、三角形がどう変わるかを見る', desc: `P は ${path[0]} から、毎秒 ${cm(v)} で進む。緑の三角形が $△${tri}$`, fig: F.D.at(F.look(qnum(t1) * 0.5, { upto: { f: -1 }, xv: null })) });
    turnSteps(bd, F, g, v, [t1, t2, t3], [L1, B, L1], tri);
    const fix = way === 'abcd' ? 'AD' : 'AB';
    partSteps(c, F, 0, { on: e(0), kind: 'up', fix, fixQ: B, vary: `${path[0]}P`, baseFixed: true }, v, total, tri);
    partSteps(c, F, 1, { on: e(1), kind: 'flat', fix, fixQ: B, vary: e(0), hq: L1, baseFixed: true }, v, total, tri);
    partSteps(c, F, 2, { on: e(2), kind: 'down', fix, fixQ: B, vary: `${path[3]}P`, baseFixed: true }, v, total, tri);
    return finishDot(c, q, askX, expr);
  },
};

/* ---- dotr ---- */

export interface DotR {
  a: Rat;
  b: Rat;
  v: Rat;
  q: Rat;
  askX: boolean;
  expr?: boolean;
}
function triPic(a: Rat, b: Rat): Pic {
  const r = fitBox(qnum(a), qnum(b));
  return { V: { A: [r.x, r.y], B: [r.x, r.y + r.h], C: [r.x + r.w, r.y + r.h] }, ring: ['A', 'B', 'C'], path: ['A', 'B', 'C'], len: [qnum(a), qnum(b)], base: ['A', 'C'], side: { AB: `${N(a)}'cm'`, BC: `${N(b)}'cm'` } };
}
export const dotrMod: Mod<DotR> = {
  kind: {
    k: 'dotr',
    name: '直角三角形の辺の上',
    group: '動く点と面積',
    sub: '点P が、2つの辺を動く',
    form: '∠B＝90°、AB＝{0} cm、BC＝{1} cm の直角三角形 ABC。\n点P が毎秒 {2} cm で A→B→C と動く。\n△APC：{a}\n時間（秒）か面積（cm²）：{3}',
    f: [
      { name: 'AB の長さ', ops: '.', size: 's' },
      { name: 'BC の長さ', ops: '.', size: 's' },
      { name: 'P の秒速', ops: '.', size: 's' },
      { name: '時間か面積', ops: '.', size: 's' },
    ],
    o: [askAW],
    ex: [vals('dotr', [6, 8, 2, 12], ['when']), vals('dotr', [8, 12, 2, 7], ['at']), vals('dotr', [6, 9, 1, 18], ['when'])],
    preview: (v) => {
      try {
        const [a, b] = [rNum(v.f[0], 'AB', { pos: true, max: 1000 }), rNum(v.f[1], 'BC', { pos: true, max: 1000 })];
        const g = triPic(a, b);
        return sheet(`直角三角形 ABC。AB=${T(a)} cm、BC=${T(b)} cm、角 B が直角`, [() => ({ els: dotPic(g, g.len[0] * 0.55), h: H })]);
      } catch {
        return null;
      }
    },
  },
  read(v) {
    const [a, b, s] = [0, 1, 2].map((i) => rNum(v.f[i], this.kind.f[i].name, { pos: true, max: 1000 })),
      askX = rOpt(v, 0, ['at', 'when'] as const) === 'when',
      q = rNum(v.f[3], askX ? '面積' : '時間', { min: 0, max: 1000000 });
    tooThin(a, b);
    checkAsk(q, askX, qdiv(qadd(a, b), s), qmul(half, qmul(a, b)), 'P が C に着く');
    return { a, b, v: s, q, askX };
  },
  text: ({ a, b, v }) => `直角三角形（${T(a)}cmと${T(b)}cm）の辺をA→B→Cと毎秒${T(v)}cm`,
  ask: ({ a, b, v, q, askX, expr }) => ({ text: `$∠B=90°$、$AB=${N(a)}'cm'$、$BC=${N(b)}'cm'$ の直角三角形 $ABC$ がある。点 P は $A$ を出発して、毎秒 ${cm(v)} で、辺の上を $B$ を通って $C$ まで動く。\n出発してから $x$ 秒後の $△APC$ の面積を $y'cm'^2$ とする。${expr ? '$y$ を $x$ の式で表そう。$x$ の変域も書こう。' : askX ? `面積が ${cm2(q)} になるのは、何秒後？ すべて答えよう。` : `${sec(q)}後の面積は？`}` }),
  start: () => 'P の場所ごとに、面積を式とグラフにする',
  solve({ a, b, v, q, askX, expr }) {
    const total = qadd(a, b),
      t1 = qdiv(a, v),
      t2 = qdiv(total, v),
      S = qmul(half, qmul(a, b));
    const pcs = [pcOf(Q(0), Q(0), t1, S), pcOf(t1, S, t2, Q(0))];
    const g = triPic(a, b);
    const F = dotFig(g, v, pcs, [S, askX ? q : yAt(pcs[pieceAt(pcs, q)], q)]);
    const bd = steps();
    const c = ctxOf(bd, F.D, F.look, pcs, ['P が辺 AB の上', 'P が辺 BC の上']);
    bd.start([], { label: '図形と点P を見る', goal: 'P が動くと、三角形がどう変わるかを見る', desc: `P は A から、毎秒 ${cm(v)} で進む。緑の三角形が $△APC$`, fig: F.D.at(F.look(qnum(t1) * 0.5, { upto: { f: -1 }, xv: null })) });
    turnSteps(bd, F, g, v, [t1, t2], [a, b], 'APC');
    partSteps(c, F, 0, { on: 'AB', kind: 'up', fix: 'BC', fixQ: b, vary: 'AP', baseFixed: false }, v, total, 'APC');
    partSteps(c, F, 1, { on: 'BC', kind: 'down', fix: 'AB', fixQ: a, vary: 'CP', baseFixed: false }, v, total, 'APC');
    return finishDot(c, q, askX, expr);
  },
};

/* ---- dotx：変域ごとに、式で表す ---- */

type ExprP = { tri: true; p: DotR } | { tri: false; p: Dot };
/** 解き方は dot・dotr と同じ。さいごに「式と変域」をまとめる */
export const dotxMod: Mod<ExprP> = {
  kind: {
    k: 'dotx',
    name: '面積を式で表す',
    group: '動く点と面積',
    sub: '変域ごとに、y を x の式で',
    form: '{a}\nAB＝{0} cm、BC＝{1} cm\n点P は毎秒 {2} cm で動く',
    f: [
      { name: 'AB の長さ', ops: '.', size: 's' },
      { name: 'BC の長さ', ops: '.', size: 's' },
      { name: 'P の秒速', ops: '.', size: 's' },
    ],
    o: [{ name: '図形と P の動き', items: [{ v: 'abcd', t: '長方形 A→B→C→D（△APD）' }, { v: 'bcda', t: '長方形 B→C→D→A（△ABP）' }, { v: 'abc', t: '直角三角形 A→B→C（△APC）' }] }],
    ex: [vals('dotx', [6, 8, 2], ['abcd']), vals('dotx', [6, 10, 2], ['bcda']), vals('dotx', [6, 8, 1], ['abc'])],
    note: '直角三角形は、∠B が $90°$ の △ABC',
    preview: (v) => {
      const tri = v.o[0] === 'abc';
      return (tri ? dotrMod : dotMod).kind.preview!({ ...v, o: tri ? ['when'] : [v.o[0], 'when'] });
    },
  },
  read(v) {
    const way = rOpt(v, 0, ['abcd', 'bcda', 'abc'] as const);
    const [a, b, s] = [0, 1, 2].map((i) => rNum(v.f[i], this.kind.f[i].name, { pos: true, max: 1000 }));
    tooThin(a, b);
    const p = { a, b, v: s, q: qmul(half, qmul(a, b)), askX: true, expr: true };
    return way === 'abc' ? { tri: true, p } : { tri: false, p: { ...p, way } };
  },
  text: (u) => `面積を式で：${u.tri ? dotrMod.text(u.p) : dotMod.text(u.p)}`,
  ask: (u) => (u.tri ? dotrMod.ask(u.p) : dotMod.ask(u.p)),
  start: () => 'P の場所ごとに分けて、y を x の式で表す',
  solve: (u) => (u.tri ? dotrMod.solve(u.p) : dotMod.solve(u.p)),
};

/* ---- dot2 ---- */

export interface Dot2 {
  a: Rat;
  b: Rat;
  p: Rat;
  q: Rat;
  opp: boolean;
  s: Rat;
}
export const dot2Mod: Mod<Dot2> = {
  kind: {
    k: 'dot2',
    name: '点が2つ動く',
    group: '動く点と面積',
    sub: '台形の面積が変わる',
    form: 'AB＝{0} cm、BC＝{1} cm の長方形 ABCD。\nP は A から D へ毎秒 {2} cm、\nQ は {a} 毎秒 {3} cm で動く。\n台形 ABQP が {4} cm² になるのは？',
    f: [
      { name: 'AB の長さ', ops: '.', size: 's' },
      { name: 'BC の長さ', ops: '.', size: 's' },
      { name: 'P の秒速', ops: '.', size: 's' },
      { name: 'Q の秒速', ops: '.', size: 's' },
      { name: '面積', ops: '.', size: 's' },
    ],
    o: [{ name: 'Q の動き', items: [{ v: 'bc', t: 'B から C へ' }, { v: 'cb', t: 'C から B へ' }] }],
    ex: [vals('dot2', [6, 12, 1, 2, 27], ['bc']), vals('dot2', [8, 12, 3, 1, 64], ['cb']), vals('dot2', [6, 10, 2, 3, 24], ['cb'])],
  },
  read(v) {
    const [a, b, p, q, s] = v.f.map((f, i) => rNum(f, this.kind.f[i].name, { pos: true, max: i === 4 ? 1000000 : 1000 })),
      opp = rOpt(v, 0, ['bc', 'cb'] as const) === 'cb';
    tooThin(a, b);
    if (qnum(p) > qnum(q) * 10 || qnum(q) > qnum(p) * 10) throw new UserError('P と Q の速さが、ちがいすぎます。近い数にしてください');
    const end = qdiv(b, lt(p, q) ? q : p);
    const y0 = opp ? qmul(half, qmul(a, b)) : Q(0),
      k = opp ? qsub(p, q) : qadd(p, q);
    if (k.n === 0) throw new UserError('P と Q の速さが同じで向きが反対だと、面積はずっと変わりません。ちがう速さにしてください');
    const y1 = qadd(y0, qmul(qmul(half, qmul(a, k)), end));
    const [lo, hi] = lt(y0, y1) ? [y0, y1] : [y1, y0];
    if (lt(s, lo) || lt(hi, s)) throw new UserError(`面積は ${T(lo)} cm² から ${T(hi)} cm² までの間で変わります。その間の数にしてください`);
    if (qeq(s, y0)) throw new UserError('それは、出発したときの面積です。ちがう数にしてください');
    return { a, b, p, q, opp, s };
  },
  text: ({ a, b, p, q }) => `長方形${T(a)}cm×${T(b)}cmで、毎秒${T(p)}cmのPと毎秒${T(q)}cmのQが動く`,
  ask: ({ a, b, p, q, opp, s }) => ({ text: `$AB=${N(a)}'cm'$、$BC=${N(b)}'cm'$ の長方形 $ABCD$ がある。点 P は $A$ から $D$ へ毎秒 ${cm(p)}、点 Q は ${opp ? '$C$ から $B$' : '$B$ から $C$'} へ毎秒 ${cm(q)} で、同時に出発する。どちらかが着いたら、2点とも止まる。\n台形 $ABQP$ の面積が ${cm2(s)} になるのは、何秒後？` }),
  start: () => '2つの点の場所から、面積を式にする',
  solve({ a, b, p, q, opp, s }) {
    const end = qdiv(b, lt(p, q) ? q : p);
    const k = opp ? qsub(p, q) : qadd(p, q),
      sum0 = opp ? b : Q(0),
      m = qmul(half, a);
    const pc: Pc = { a: qmul(m, k), b: qmul(m, sum0), x0: Q(0), x1: end };
    const pcs = [pc],
      x = qdiv(qsub(s, pc.b), pc.a);
    const r = fitBox(qnum(a), qnum(b));
    const D = areaDuo(pcs, [s, yAt(pc, end)]),
      u = D.g.sx,
      kx = r.w / qnum(b);
    const pic = (t: number, l: Partial<Look>, hl = 0): El[] => {
      const px = r.x + qnum(p) * t * kx,
        qx = opp ? r.x + r.w - qnum(q) * t * kx : r.x + qnum(q) * t * kx;
      const y0 = r.y,
        y1 = r.y + r.h;
      return [
        poly('tri', [at(r.x, y0), at(r.x, y1), at(qx, y1), at(px, y0)], { pen: 'c', fill: 0.26, w: 1.6, enter: 'none' }),
        poly('rec', [at(r.x, y0), at(r.x, y1), at(r.x + r.w, y1), at(r.x + r.w, y0)], { w: 2, enter: 'none' }),
        seg('ap', at(r.x, y0), at(px, y0), { pen: 'b', w: 4.5, ...(hl & 1 ? { hot: true } : {}), enter: 'none' }),
        seg('bq', at(r.x, y1), at(qx, y1), { pen: 'd', w: 4.5, ...(hl & 2 ? { hot: true } : {}), enter: 'none' }),
        ...(['A', 'B', 'C', 'D'] as const).map((n, i) => txt(`v${n}`, at(i < 2 ? r.x - 9 : r.x + r.w + 9, i === 0 || i === 3 ? y0 - 6 : y1 + 6), n, { size: 14, enter: 'none' })),
        txt('sdAB', at(r.x - 9, (y0 + y1) / 2), `${N(a)}'cm'`, { size: 13, anchor: 'r', enter: 'none' }),
        dotp('P', at(px, y0), { pen: 'b', r: 5.5, enter: 'none' }),
        dotp('Q', at(qx, y1), { pen: 'd', r: 5.5, enter: 'none' }),
        txt('Pt', at(px + (px < r.x + 22 ? 10 : px > r.x + r.w - 14 ? -10 : 0), y0 - 11), 'P', { size: 14, pen: 'b', bold: true, enter: 'none' }),
        txt('Qt', at(qx + (qx < r.x + 22 ? 10 : qx > r.x + r.w - 14 ? -10 : 0), y1 + 12), 'Q', { size: 14, pen: 'd', bold: true, enter: 'none' }),
        ...out(l, t, u, pcs),
      ];
    };
    const look = (t: number, l: Partial<Look> = {}, hl = 0): Look => ({ t, alt: '長方形の辺の上を動く P と Q と、面積のグラフ', ...l, pic: pic(t, l, hl) });
    const bd = steps(),
      E = qnum(end);
    const c = ctxOf(bd, D, look, pcs, ['P と Q が動いている間']);
    const bq = opp ? `${N(b)}-${lin(q, Q(0))}` : lin(q, Q(0)),
      ap = lin(p, Q(0)),
      f = lin(pc.a, pc.b);
    bd.start([], { label: '2つの点の動きを見る', goal: 'P と Q が動くと、台形がどう変わるかを見る', desc: `${opp ? 'P は右へ、Q は左へ' : 'P も Q も、右へ'}動く。緑の図形が台形 $ABQP$`, fig: D.at(look(E * 0.3, { upto: { f: -1 }, xv: null })) });
    bd.add([eq('AP', `#b{${ap}}`), eq('BQ', `#d{${bq}}`)], {
      label: '2つの長さを表す',
      goal: '$x$ 秒後の2つの長さを、$x$ の式にする',
      desc: opp ? `Q は C から動くので、$BQ$ は $${N(b)}$ cm からへっていく` : `どちらも、進んだ分だけ長くなる`,
      quiz: chooseVal('$x$ 秒後の $BQ$ の長さは、どれ？', ln(bq), [
        opp ? [ln(lin(q, Q(0))), 'それは $CQ$（Q が進んだ長さ）だよ'] : [ln(`${N(b)}-${lin(q, Q(0))}`), 'それは $QC$（残りの長さ）だよ'],
        !qeq(p, q) ? [ln(`${opp ? `${N(b)}-` : ''}${ap}`), 'それは、P の速さで計算しているよ'] : null,
        opp ? [ln(lin(q, qneg(b))), 'ひく順が逆だよ。全部の長さから、進んだ分をひこう'] : [ln(`x+${N(q)}`), '1秒に進む長さに、秒の数をかけよう'],
      ]),
      why: why('長さを式にするときのコツは？', '「出発点からの長さ」なら 速さ×時間。「残りの長さ」なら 全部−進んだ分。', [{ play: [0.1, 0.4, 0.75].map((j) => D.at(look(E * j, { upto: { f: -1 }, xv: null }, 3))), ms: 1000, note: `$BQ$ は、1秒に $${N(q)}$ cm ずつ${opp ? 'へる' : 'ふえる'}` }]),
      ...D.run(0, E * 0.6, (t) => look(t, { upto: { f: -1 }, xv: null }, 3)),
    });
    bd.group({
      label: '面積を式にする',
      goal: '台形の面積の公式に、$x$ の式を入れる',
      desc: `$y=${f}$。一次関数になる`,
      quiz: chooseVal('台形の面積 $y$ の式は、どれ？', `$y=${f}$`, [
        [`$y=${lin(qmul(pc.a, Q(2)), qmul(pc.b, Q(2)))}$`, '台形の面積は、$[1/2]$ をかけるよ'],
        opp ? [`$y=${lin(qmul(m, qadd(p, q)), pc.b)}$`, `$BQ$ は ${ln(bq)}。Q の分は、ひき算になるよ`] : [`$y=${lin(qmul(m, p), Q(0))}$`, '$BQ$ の分も、入れよう'],
        [`$y=${lin(qneg(pc.a), pc.b)}$`, '面積は、ふえていくかな、へっていくかな'],
        [`$y=${lin(pc.a, qadd(pc.b, a))}$`, '$x=0$ のときの面積を、たしかめよう'],
      ]),
    });
    bd.step([ctr(`y=[1/2]×(${ap}+${bq})×${N(a)}`)], { label: '公式に入れる', desc: '台形の面積 ＝ $[1/2]$ ×（上底＋下底）× 高さ', fresh: true, fig: D.at(look(E * 0.6, { upto: { f: -1 }, xv: null }, 3)), why: why('なぜ、これも一次関数になるの？', '高さ $AB$ は変わらない。上底と下底の和が、いつも同じ速さで変わるから。', [{ lines: [ctr(`${ap}+${bq}=${lin(k, sum0)}`)], note: `上底と下底の和は、1秒に $${N(k)}$ cm ずつ変わる` }]) });
    bd.step([ctr(`y=${N(m)}(${lin(k, sum0)})`)], { label: 'かっこの中をまとめる', desc: `$[1/2]×${N(a)}=${N(m)}$、$${ap}+${bq}=${lin(k, sum0)}$` });
    bd.step([ctr(`y=#a{${f}}\u3000(${dom(pc)})`)], { label: '一次関数になった', desc: `$x$ は、先に着く点が止まる $${N(end)}$ 秒後まで`, ...D.run(0, E, (t) => look(t, { upto: { f: t }, now: ['f'] })) });
    useWhen(c, s, { goal: `$y=${N(s)}$ を入れて、$x$ を求める` });
    const AP = qmul(p, x),
      BQ = opp ? qsub(b, qmul(q, x)) : qmul(q, x);
    return bd.done({ answer: `**$${N(x)}$ 秒後**`, check: `$${N(x)}$ 秒後は $AP=${N(AP)}'cm'$、$BQ=${N(BQ)}'cm'$。面積は $[1/2]×(${N(AP)}+${N(BQ)})×${N(a)}=${N(s)}$ で合う！`, doneGoal: '2つの点の問題が解けた！' });
  },
};

/* ---- ovl ---- */

export interface Ovl {
  h1: Rat;
  w1: Rat;
  h2: Rat;
  w2: Rat;
  v: Rat;
  q: Rat;
  askX: boolean;
}
export const ovlMod: Mod<Ovl> = {
  kind: {
    k: 'ovl',
    name: '重なる図形',
    group: '動く点と面積',
    sub: '動く長方形の、重なりの面積',
    form: 'たて {0} cm、よこ {1} cm の長方形アが、\nたて {2} cm、よこ {3} cm の長方形イへ、\n毎秒 {4} cm で動いて重なる。\n{a}\n時間（秒）か面積（cm²）：{5}',
    f: [
      { name: 'アのたて', ops: '.', size: 's' },
      { name: 'アのよこ', ops: '.', size: 's' },
      { name: 'イのたて', ops: '.', size: 's' },
      { name: 'イのよこ', ops: '.', size: 's' },
      { name: 'アの秒速', ops: '.', size: 's' },
      { name: '時間か面積', ops: '.', size: 's' },
    ],
    o: [askAW],
    ex: [vals('ovl', [4, 6, 5, 10, 2, 16], ['when']), vals('ovl', [6, 8, 6, 5, 1, 10], ['at']), vals('ovl', [4, 6, 4, 6, 1, 12], ['when'])],
    note: '2つの長方形は、同じ直線の上にある。はじめは、となりにくっついている',
  },
  read(v) {
    const [h1, w1, h2, w2, s] = [0, 1, 2, 3, 4].map((i) => rNum(v.f[i], this.kind.f[i].name, { pos: true, max: 1000 })),
      askX = rOpt(v, 0, ['at', 'when'] as const) === 'when',
      q = rNum(v.f[5], askX ? '面積' : '時間', { min: 0, max: 1000000 });
    tooThin(w1, w2);
    tooThin(h1, h2);
    if (qnum(w1) > 12 * qnum(h1) || qnum(h1) > 12 * qnum(w1)) tooThin(h1, w1);
    const h = lt(h1, h2) ? h1 : h2,
      w = lt(w1, w2) ? w1 : w2;
    if (!askX && lt(qdiv(qadd(w1, w2), s), q)) throw new UserError(`重なりがなくなる（${T(qdiv(qadd(w1, w2), s))} 秒後）までの時間にしてください`);
    if (askX && lt(qmul(h, w), q)) throw new UserError(`重なりの面積は、いちばん大きくても ${T(qmul(h, w))} cm² です。それ以下の数にしてください`);
    if (askX && q.n === 0) throw new UserError('面積が 0 なのは、重なっていないときです。0 より大きい数にしてください');
    return { h1, w1, h2, w2, v: s, q, askX };
  },
  text: ({ h1, w1, h2, w2, v }) => `重なる長方形：${T(h1)}×${T(w1)}cmが${T(h2)}×${T(w2)}cmへ毎秒${T(v)}cm`,
  ask: ({ h1, w1, h2, w2, v, q, askX }) => ({ text: `直線の上に、たて ${cm(h1)}・よこ ${cm(w1)} の長方形アと、たて ${cm(h2)}・よこ ${cm(w2)} の長方形イが、くっついてならんでいる。アが、イのほうへ毎秒 ${cm(v)} で動く。\n動きはじめてから $x$ 秒後の、重なった部分の面積を $y'cm'^2$ とする。${askX ? `面積が ${cm2(q)} になるのは、何秒後？ すべて答えよう。` : `${sec(q)}後の面積は？`}` }),
  start: () => '重なった部分の面積を、式とグラフにする',
  solve({ h1, w1, h2, w2, v, q, askX }) {
    const h = lt(h1, h2) ? h1 : h2,
      small = lt(w1, w2) ? w1 : w2,
      big = lt(w1, w2) ? w2 : w1,
      S = qmul(h, small),
      all = qadd(w1, w2);
    const t1 = qdiv(small, v),
      t2 = qdiv(big, v),
      t3 = qdiv(all, v);
    const eqW = qeq(w1, w2);
    const pcs = eqW ? [pcOf(Q(0), Q(0), t1, S), pcOf(t1, S, t3, Q(0))] : [pcOf(Q(0), Q(0), t1, S), pcOf(t1, S, t2, S), pcOf(t2, S, t3, Q(0))];
    const names = eqW ? ['重なりがふえる間', '重なりがへる間'] : ['重なりがふえる間', 'ぜんぶ重なっている間', '重なりがへる間'];
    /* 絵：アは左から右へ。通りぬけるまで入るように縮める */
    const [H1, W1, H2, W2, V] = [h1, w1, h2, w2, v].map(qnum);
    const k = Math.min(186 / (2 * W1 + W2), 56 / Math.max(H1, H2)),
      kx = Math.max(k, 150 / (2 * W1 + W2)),
      ky = Math.min(56 / Math.max(H1, H2), kx * 1.6);
    const X0 = 8,
      G = 82,
      bx = X0 + W1 * kx;
    const D = areaDuo(pcs, [S, askX ? q : yAt(pcs[pieceAt(pcs, q)], q)]),
      u = D.g.sx;
    const pic = (t: number, l: Partial<Look>, lab?: string): El[] => {
      const ax = X0 + V * t * kx,
        l0 = Math.max(ax, bx),
        l1 = Math.min(ax + W1 * kx, bx + W2 * kx),
        w = Math.max(0.01, l1 - l0),
        hh = qnum(h) * ky;
      const R = (x: number, ww: number, hg: number) => [at(x, G), at(x, G - hg), at(x + ww, G - hg), at(x + ww, G)];
      return [
        seg('gr', at(2, G), at(200, G), { pen: 'g', w: 2, enter: 'none' }),
        poly('ov', R(l0, w, hh), { pen: 'c', fill: 0.5, w: 2, line: w > 0.5, enter: 'none' }),
        poly('ib', R(bx, W2 * kx, H2 * ky), { pen: 'd', w: 2, enter: 'none' }),
        poly('aa', R(ax, W1 * kx, H1 * ky), { pen: 'a', fill: 0.1, w: 2, enter: 'none' }),
        txt('an', at(ax + Math.min(10, (W1 * kx) / 2), H2 * ky < 20 ? G - Math.max(H1 * ky, H2 * ky + 18) - 9 : G - 11), 'ア', { size: 13, pen: 'a', bold: true, box: true, enter: 'none' }),
        txt('bn', at(bx + (W2 * kx) / 2, G - H2 * ky - 9), 'イ', { size: 13, pen: 'd', bold: true, enter: 'none' }),
        ...(lab && w > 1 ? [seg('ol', at(l0, G + 5), at(l1, G + 5), { pen: 'b', w: 4, hot: true, enter: 'none' }), txt('olt', at((l0 + l1) / 2, G + 15), lab, { size: 13, pen: 'b', bold: true, enter: 'none' })] : []),
        ...readout(l.xv === null ? '？' : `${N(l.xv ?? tickAt(t, u, pcs))}"秒"`, l.yv ? `${N(l.yv)}'cm'^2` : null, { nameX: '時間', nameY: '面積', x: 222, w: 38, y: 30 }),
      ];
    };
    const look = (t: number, l: Partial<Look> & { lab?: string } = {}): Look => {
      const { lab, ...r } = l;
      return { t, alt: '動く長方形アと、止まっている長方形イの重なりと、面積のグラフ', ...r, pic: pic(t, l, lab) };
    };
    const bd = steps(),
      E = qnum(t3);
    const c = ctxOf(bd, D, look, pcs, names, '重なりの面積');
    const vx = lin(v, Q(0));
    bd.start([], { label: '動き方を見る', goal: '重なった部分が、どう変わるかを見る', desc: `アが右へ、毎秒 ${cm(v)} で動く。緑の部分が、重なった所`, fig: D.at(look(0, { upto: { f: -1 }, xv: Q(0) })) });
    bd.add(eqW ? [eq('"ぴったり重なる"', `${N(small)}÷${N(v)}=${N(t1)}`), eq('"はなれる"', `(${N(w1)}+${N(w2)})÷${N(v)}=${N(t3)}`)] : [eq('"ふえるのが終わる"', `${N(small)}÷${N(v)}=${N(t1)}`), eq('"へりはじめる"', `${N(big)}÷${N(v)}=${N(t2)}`), eq('"はなれる"', `(${N(w1)}+${N(w2)})÷${N(v)}=${N(t3)}`)], {
      label: '変わり目の時間を求める',
      goal: '重なり方が変わる時を見つける',
      desc: `せまいほうのよこは ${cm(small)}。それだけ進むと、重なりはふえなくなる`,
      quiz: chooseVal('重なりが、それ以上ふえなくなるのは何秒後？', `$${N(t1)}$ 秒後`, [
        !eqW ? [`$${N(t2)}$ 秒後`, 'よこのせまいほうが、すっかり重なる時を考えよう'] : null,
        [`$${N(t3)}$ 秒後`, 'それは、アがイから出てしまう時だよ'],
        [`$${N(small)}$ 秒後`, `それは長さ（cm）だよ。1秒に $${N(v)}$ cm 動くよ`],
        [`$${N(qdiv(h, v))}$ 秒後`, 'たてではなく、よこの長さで考えよう'],
      ]),
      why: why('なぜ、とちゅうで変わり方が変わるの？', '重なりは、せまいほうがすっかり入ると、もうふえない。出はじめると、へっていく。', [{ play: (eqW ? [0.5, 1, 1.5] : [0.5, (1 + qnum(t2) / qnum(t1)) / 2, (qnum(t2) + E) / 2 / qnum(t1)]).map((j) => D.at(look(qnum(t1) * j, { upto: { f: -1 } }))), ms: 1200, note: eqW ? 'ふえる → ぴったり重なる → へる' : 'ふえる → 同じまま → へる' }]),
      ...D.run(0, E, (t) => look(t, { upto: { f: -1 } }), 3200),
    });
    const p0 = pcs[0];
    bd.group({
      label: '重なりがふえる間の式',
      goal: '重なった長方形の、たてとよこを式にする',
      desc: `よこは $${vx}$ cm、たては ${cm(h)}。$y=${lin(p0.a, Q(0))}$`,
      quiz: chooseVal(`ふえている間（$${dom(p0)}$）の式は、どれ？`, `$y=${lin(p0.a, Q(0))}$`, [
        !qeq(h1, h2) ? [`$y=${lin(qmul(v, lt(h1, h2) ? h2 : h1), Q(0))}$`, '重なった部分のたては、低いほうの長方形で決まるよ'] : null,
        [`$y=${lin(qmul(half, p0.a), Q(0))}$`, '重なりは長方形。$[1/2]$ はかけないよ'],
        [`$y=${lin(h, Q(0))}$`, `よこの長さは $${vx}$ cm だよ`],
        [`$y=${lin(p0.a, S)}$`, 'はじめ（$x=0$）は、重なっていないよ'],
      ]),
    });
    bd.step([eq('"よこ"', vx)], { label: '重なりのよこを表す', desc: `アが進んだ分だけ、重なりのよこが長くなる`, fig: D.at(look(qnum(t1) * 0.6, { upto: { f: -1 }, xv: null, lab: vx })), fresh: true, why: why('なぜ、面積が一次関数になるの？', `重なりのたて ${cm(h)} は変わらない。よこだけが、1秒に $${N(v)}$ cm ずつふえるから。`, [{ play: [0.3, 0.6, 0.9].map((j) => D.at(look(qnum(t1) * j, { upto: { f: qnum(t1) }, now: ['f'], hot: ['f0'] }))), ms: 1000, note: `1秒に $${N(h)}×${N(v)}=${N(p0.a)}$ $'cm'^2$ ずつふえる` }]) });
    bd.step([ctr(`y=${N(h)}×${vx}=#a{${lin(p0.a, Q(0))}}`)], { label: '面積の式にする', desc: `長方形の面積 ＝ たて × よこ。$${dom(p0)}$`, ...D.run(0, qnum(t1), (t) => look(t, { upto: { f: t }, now: ['f'] })), fresh: true });
    if (!eqW)
      bd.add([ctr(`y=${N(h)}×${N(small)}=#a{${N(S)}}`)], {
        label: 'ぜんぶ重なる間の式',
        goal: `$${dom(pcs[1])}$ の間の面積を求める`,
        desc: `よこのせまい${lt(w1, w2) ? 'ア' : 'イ'}が、すっかり重なっている。面積は ${cm2(S)} のまま`,
        quiz: chooseVal(`$${dom(pcs[1])}$ の間の式は、どれ？`, `$y=${N(S)}$`, [
          [`$y=${lin(p0.a, Q(0))}$`, '動いていても、重なりはもうふえないよ'],
          [`$y=${N(qmul(h, big))}$`, '重なりのよこは、せまいほうの長さだよ'],
          ['$y=0$', '重なりは、なくなっていないよ'],
        ]),
        why: why('動いているのに、なぜ同じなの？', 'せまいほうが、広いほうの中にすっかり入っているから。重なりの形が変わらない。', [{ play: [0.1, 0.5, 0.9].map((j) => D.at(look(qnum(t1) + (qnum(t2) - qnum(t1)) * j, { upto: { f: qnum(t2) }, now: ['f'], hot: ['f1'] }))), ms: 1000, note: '緑の部分の、たてもよこも同じ' }]),
        ...D.run(qnum(t1), qnum(t2), (t) => look(t, { upto: { f: t }, now: ['f'] })),
        fresh: true,
      });
    const i = pcs.length - 1,
      pz = pcs[i],
      ex = `${N(all)}-${vx}`;
    bd.group({
      label: '重なりがへる間の式',
      goal: '残っている重なりの、よこを式にする',
      desc: `よこは ${ln(ex)}。$y=${lin(pz.a, pz.b)}$`,
      quiz: chooseVal('へっている間の、重なりのよこの長さは？', ln(ex), [
        [`$${vx}$ cm`, 'それは、アが動いた道のりだよ'],
        [ln(`${N(big)}-${vx}`), '重なりがなくなるのは、2つのよこの和だけ進んだ時だよ'],
        [ln(lin(v, qneg(all))), 'ひく順が逆だよ'],
      ]),
    });
    bd.step([eq('"よこ"', ex)], { label: '残りのよこを表す', desc: `ぜんぶ出るまでに $${N(w1)}+${N(w2)}=${N(all)}$ cm 動く。残りは ${ln(ex)}`, fig: D.at(look((qnum(pz.x0) + E) / 2, { upto: { f: qnum(pz.x0) }, xv: null, lab: 'よこ' })), fresh: true, why: why('なぜ、2つのよこをたすの？', 'アの左はしが、イの右はしまで来ると、重なりがなくなる。それまでに動く道のりが、2つのよこの和。', [{ play: [0, (qnum(pz.x0) + E) / 2, E].map((t) => D.at(look(t, {}))), ms: 1200, note: `$${N(w1)}+${N(w2)}=${N(all)}$ cm 動くと、ちょうど出る` }]) });
    bd.step([ctr(`y=${N(h)}(${ex})`)], { label: '面積の式に入れる', desc: 'たて × よこ', fresh: true });
    bd.step([ctr(`y=#a{${lin(pz.a, pz.b)}}\u3000(${dom(pz)})`)], { label: 'かっこをはずす', desc: `$${N(h)}$ を、かっこの中のどちらにもかける`, ...D.run(qnum(pz.x0), E, (t) => look(t, { upto: { f: t }, now: ['f'] })) });
    return finishDot(c, q, askX, false, '重なりのたてもよこも');
  },
};

/* ---- dread ---- */

export interface DRead {
  x1: Rat;
  x2: Rat;
  k: Rat;
  know: 'v' | 'ab';
}
export const dreadMod: Mod<DRead> = {
  kind: {
    k: 'dread',
    name: 'グラフから長さを読む',
    group: '動く点と面積',
    sub: '折れ目から、辺の長さや速さ',
    form: '長方形 ABCD の辺を、P が A→B→C→D と動く。\n△APD のグラフの折れ目は {0} 秒と {1} 秒。\n{a} が {2} のとき、ほかの長さは？',
    f: [
      { name: '1つ目の折れ目', ops: '.', size: 's' },
      { name: '2つ目の折れ目', ops: '.', size: 's' },
      { name: '分かっている数', ops: '.', size: 's' },
    ],
    o: [{ name: '分かっているもの', items: [{ v: 'v', t: 'P の秒速（cm）' }, { v: 'ab', t: 'AB の長さ（cm）' }] }],
    ex: [vals('dread', [3, 7, 2], ['v']), vals('dread', [4, 10, 8], ['ab']), vals('dread', [5, 9, 1], ['v'])],
  },
  read(v) {
    const [x1, x2, k] = v.f.map((f, i) => rNum(f, this.kind.f[i].name, { pos: true, max: 1000 })),
      know = rOpt(v, 0, ['v', 'ab'] as const);
    if (!lt(x1, x2)) throw new UserError('2つ目の折れ目は、1つ目よりあとの時間にしてください');
    tooThin(x1, qsub(x2, x1));
    return { x1, x2, k, know };
  },
  text: ({ x1, x2, k, know }) => `面積のグラフの折れ目が${T(x1)}秒と${T(x2)}秒（${know === 'v' ? `毎秒${T(k)}cm` : `AB=${T(k)}cm`}）`,
  ask({ x1, x2, k, know }) {
    const v = know === 'v' ? k : qdiv(k, x1);
    const S = qmul(half, qmul(qmul(v, x1), qmul(v, qsub(x2, x1))));
    void S;
    return { text: `長方形 $ABCD$ の辺の上を、点 P が $A→B→C→D$ と、一定の速さで動く。$x$ 秒後の $△APD$ の面積 $y'cm'^2$ のグラフは、$x=${N(x1)}$ と $x=${N(x2)}$ で折れ曲がった。\n${know === 'v' ? `P の速さは毎秒 ${cm(k)}。$AB$、$BC$ の長さと、面積のいちばん大きい値は？` : `$AB$ の長さは ${cm(k)}。P の速さ、$BC$ の長さと、面積のいちばん大きい値は？`}` };
  },
  start: () => '折れ目が、P のどんな時かを読み取る',
  solve({ x1, x2, k, know }) {
    const v = know === 'v' ? k : qdiv(k, x1),
      a = qmul(v, x1),
      d2 = qsub(x2, x1),
      b = qmul(v, d2),
      S = qmul(half, qmul(a, b)),
      x3 = qadd(x2, x1);
    const pcs = [pcOf(Q(0), Q(0), x1, S), pcOf(x1, S, x2, S), pcOf(x2, S, x3, Q(0))];
    const D = areaDuo(pcs, [S]),
      u = D.g.sx,
      bd = steps();
    /* たての目もりの数を出すと答えが見えてしまうので、面積が分かるまで消しておく */
    const view = (t: number, l: Partial<Look>, side: Record<string, string>, showY = false) => {
      const g = rectPic(a, b, ['A', 'B', 'C', 'D'], ['A', 'D'], side);
      const s = D.at({ t, alt: '長方形の辺の上を動く点 P と、面積のグラフ', ...l, pic: [...dotPic(g, qnum(v) * t), ...out(l, t, u, pcs)] });
      return showY ? s : { ...s, els: s.els.filter((e) => !/^axy-?[0-9.]+$/.test(e.id)) };
    };
    const M1 = mk(x1, S, { yt: null, id: 'k1' }),
      M2 = mk(x2, S, { yt: null, id: 'k2' });
    const ab0 = know === 'ab' ? `${N(a)}'cm'` : '"？"';
    const s0 = { AB: ab0, BC: '"？"' };
    const run = (from: number, to: number, l: (t: number) => Partial<Look>, side: Record<string, string>, ms = 2000) => ({ fig: view(to, l(to), side), tween: (j: number) => view(from + (to - from) * j, l(from + (to - from) * j), side), ms });
    bd.start([], { label: '問題のグラフ', goal: 'グラフの折れ目を、たしかめる', desc: `$x=${N(x1)}$ と $x=${N(x2)}$ で、変わり方が変わっている`, fig: view(0, { marks: [M1, M2], xv: Q(0) }, s0) });
    bd.add([say(`$x=${N(x1)}$ で **B**、$x=${N(x2)}$ で **C** に着く`)], {
      label: '折れ目の意味を読む',
      goal: '折れ目の時に、P がどこにいるかを考える',
      desc: '頂点で曲がると、面積の変わり方が変わる。だから折れ目は、頂点に着いた時',
      quiz: choose(`$x=${N(x1)}$ の折れ目は、P がどうなった時？`, '頂点 $B$ に着いた時', [
        ['速さが変わった時', 'P の速さは、ずっと同じだよ'],
        ['頂点 $C$ に着いた時', '面積が変わらなくなるのは、どの辺に入ったときかな'],
        ['辺 $AB$ のまん中に来た時', '同じ辺の上にいる間は、変わり方は変わらないよ'],
      ]),
      why: why('折れ目は、なぜ頂点なの？', 'P が $AB$ の上では高さがふえ、$BC$ の上では高さが変わらない。変わり方が変わるのは、頂点を通る時だけ。', [{ play: [0.6, 1, 1.4].map((j) => view(Math.min(qnum(x1) * j, qnum(x2)), { now: ['f'], marks: [M1, M2] }, s0)), ms: 1100, note: 'P が B を通る時に、グラフも折れ目を通る' }]),
      ...run(0, qnum(x3), () => ({ now: ['f'], marks: [M1, M2] }), s0, 3400),
    });
    if (know === 'v')
      bd.add([ctr(`AB=${N(v)}×${N(x1)}=#b{${N(a)}}`)], {
        label: 'AB の長さを求める',
        goal: `A から B まで、$${N(x1)}$ 秒かかったことを使う`,
        desc: `毎秒 ${cm(v)} で $${N(x1)}$ 秒。$AB$ は ${cm(a)}`,
        quiz: chooseVal('$AB$ の長さを求める式は、どれ？', `$${N(v)}×${N(x1)}$`, [
          [`$${N(x1)}÷${N(v)}$`, '道のり ＝ 速さ × 時間 だよ'],
          [`$${N(v)}×${N(x2)}$`, `$${N(x2)}$ 秒は、C に着くまでの時間だよ`],
          [`$${N(v)}+${N(x1)}$`, '速さと時間は、かけるんだよ'],
        ]),
        why: why('時間から、なぜ長さが分かるの？', 'P は一定の速さで動く。かかった時間が分かれば、進んだ長さが出る。', [{ lines: [ctr('"道のり"="速さ"×"時間"'), ctr(`${N(v)}×${N(x1)}=${N(a)}`)] }], 'グラフの傾きは「面積」のふえ方。P の速さではないよ。'),
        ...run(0, qnum(x1), () => ({ now: ['f'], marks: [M1] }), { ...s0, AB: `${N(a)}'cm'` }),
        fresh: true,
      });
    else
      bd.add([ctr(`"速さ"=${N(a)}÷${N(x1)}=#b{${N(v)}}`)], {
        label: 'P の速さを求める',
        goal: `$AB=${N(a)}'cm'$ を、$${N(x1)}$ 秒で進んだことを使う`,
        desc: `毎秒 ${cm(v)}`,
        quiz: chooseVal('P の速さを求める式は、どれ？', `$${N(a)}÷${N(x1)}$`, [
          [`$${N(x1)}÷${N(a)}$`, '速さ ＝ 道のり ÷ 時間 だよ'],
          [`$${N(a)}×${N(x1)}$`, '速さ ＝ 道のり ÷ 時間 だよ'],
          [`$${N(a)}÷${N(x2)}$`, `$${N(x2)}$ 秒は、C に着くまでの時間だよ`],
        ]),
        why: why('グラフの傾きが、速さじゃないの？', 'たてが「面積」だから、傾きは「1秒でふえる面積」。P の速さは、道のり ÷ 時間 で求める。', [{ text: `$AB$ は ${cm(a)}。B に着くのは $${N(x1)}$ 秒後。だから、1秒に $${N(v)}$ cm。` }], 'たての軸が何を表しているかを、いつも見よう。'),
        ...run(0, qnum(x1), () => ({ now: ['f'], marks: [M1] }), s0),
        fresh: true,
      });
    const s1 = { AB: `${N(a)}'cm'`, BC: `${N(b)}'cm'` };
    bd.add([ctr(`BC=${N(v)}×(${N(x2)}-${N(x1)})=#b{${N(b)}}`)], {
      label: 'BC の長さを求める',
      goal: `B から C までにかかった時間を、グラフで読む`,
      desc: `水平な所のよこの長さ、$${N(x2)}-${N(x1)}=${N(d2)}$ 秒。$BC$ は ${cm(b)}`,
      quiz: chooseVal('$BC$ の長さを求める式は、どれ？', `$${N(v)}×(${N(x2)}-${N(x1)})$`, [
        [`$${N(v)}×${N(x2)}$`, `$${N(x2)}$ 秒は、A を出てからの時間。B を出てからの時間を使おう`],
        [`$${N(v)}×${N(x1)}$`, 'それは $AB$ の長さだよ'],
        [`$(${N(x2)}-${N(x1)})÷${N(v)}$`, '道のり ＝ 速さ × 時間 だよ'],
      ]),
      why: why('なぜ、ひき算をするの？', 'グラフのよこは「A を出てからの時間」。B から C までの時間は、その差になる。', [{ fig: view(qnum(x2), { hot: ['f1'], marks: [M1, M2] }, s1), note: `水平な線は、$x=${N(x1)}$ から $x=${N(x2)}$ まで。$${N(d2)}$ 秒間` }]),
      ...run(qnum(x1), qnum(x2), () => ({ now: ['f'], marks: [M1, M2], hot: ['f1'] }), s1),
      fresh: true,
    });
    bd.add([ctr(`y=[1/2]×${N(b)}×${N(a)}=#c{${N(S)}}`)], {
      label: 'いちばん大きい面積',
      goal: '水平な所の高さを、三角形の面積として求める',
      desc: `P が $BC$ の上にいる間、底辺は $AD=${N(b)}'cm'$、高さは $AB=${N(a)}'cm'$`,
      quiz: chooseVal('面積のいちばん大きい値は？', cm2(S), [
        [cm2(qmul(a, b)), '$△APD$ は三角形。$[1/2]$ をかけよう'],
        [cm2(qmul(half, qmul(a, a))), '底辺は $AD$。$BC$ と同じ長さだよ'],
        [cm2(qadd(a, b)), 'たすのではなく、底辺と高さをかけるよ'],
      ]),
      why: why('なぜ、水平な所がいちばん大きいの？', 'P が $BC$ の上にいるとき、$AD$ からいちばんはなれている。高さが、いちばん大きい。', [{ play: [0.5, 1, 1.5].map((j) => view(Math.min(qnum(x1) * j, qnum(x2)), { now: ['f'] }, s1)), ms: 1100, note: '三角形の高さを見くらべよう' }]),
      fig: view((qnum(x1) + qnum(x2)) / 2, { xv: qdiv(qadd(x1, x2), Q(2)), yv: S, now: ['f'], hot: ['f1'], marks: [{ ...M1, yt: N(S) }, M2] }, s1, true),
      fresh: true,
    });
    return bd.done({
      answer: know === 'v' ? `$AB$ は **${cm(a)}**、$BC$ は **${cm(b)}**、いちばん大きい面積は **${cm2(S)}**` : `P は**毎秒 ${cm(v)}**、$BC$ は **${cm(b)}**、いちばん大きい面積は **${cm2(S)}**`,
      check: `$CD$ も ${cm(a)} だから、D に着くのは $${N(x2)}+${N(x1)}=${N(x3)}$ 秒後。グラフが $0$ にもどる時と合っている！`,
      doneGoal: 'グラフから図形が読めた！',
    });
  },
};

/* ---- まとめの動かす図 ---- */

/** AB=4cm、BC=6cm の長方形を、P が毎秒 1cm で A→B→C→D と動く */
export function dotLab(): { scene(t: number): Scene; say(t: number): string; near(x: number, y: number): number; end: number } {
  const g = rectPic(Q(4), Q(6), ['A', 'B', 'C', 'D'], ['A', 'D'], { AB: "4'cm'", BC: "6'cm'" });
  const pcs = [pcOf(Q(0), Q(0), Q(4), Q(12)), pcOf(Q(4), Q(12), Q(10), Q(12)), pcOf(Q(10), Q(12), Q(14), Q(0))];
  const F = dotFig(g, Q(1), pcs, [Q(12)]);
  return {
    end: 14,
    scene: (t) => F.D.at(F.look(t, { xv: Q(Math.round(t * 2), 2), yv: Q(Math.round(valAt(pcs, t) * 2), 2), now: ['f'], hot: [`f${t < 4 ? 0 : t < 10 ? 1 : 2}`], hbase: true })),
    say: (t) =>
      t < 4
        ? `P は辺 $AB$ の上。高さが $${N(Q(Math.round(t * 2), 2))}$ cm にふえて、面積もふえる。$y=3x$`
        : t < 10
          ? 'P は辺 $BC$ の上。高さは $4$ cm のままで、面積も変わらない。$y=12$'
          : `P は辺 $CD$ の上。高さ $DP$ は $14-${N(Q(Math.round(t * 2), 2))}=${N(Q(28 - Math.round(t * 2), 2))}$ cm にへる。$y=-3x+42$`,
    /* 指で動かした所に、いちばん近い点までの道のり */
    near: (x, y) => {
      let best = 0,
        d = Infinity;
      for (let k = 0; k <= 28; k++) {
        const [px, py] = onPath(g, k / 2).p,
          e = Math.hypot(px - x, -py - y);
        if (e < d) {
          d = e;
          best = k / 2;
        }
      }
      return best;
    },
  };
}
