/* 利用：図形の移動・動く点。
 *   ovl … 直角二等辺三角形が、長方形に重なっていくときの面積（2乗の区間 → 一定の区間）
 *   dot … 長方形の辺の上を動く2点と、三角形の面積（2乗の区間 → 比例の区間）
 *   vol … 直方体の辺の上を動く2点と、三角錐の体積（同じ考え方に、1/3 と高さをかける）
 * 図は、左に図形、右にグラフ。同じ時刻で、同時に動く。**形が変わる境目**を、必ず先に見つける。 */
import { Q, Q0, Q1, qadd, qdiv, qeq, qmul, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { at, paper } from '../../figure/chart.ts';
import { Board, clearScale, isScaleNum } from '../../figure/funcfig.ts';
import { dotp, poly, seg, txt, type El, type Pen, type Scene } from '../../figure/scene.ts';
import { choose, steps, why, type Builder } from '../../kit/build.ts';
import { say } from '../../kit/line.ts';
import { quadOf } from '../../kit/quad.ts';
import { chooseVal } from '../../kit/value.ts';
import { rNum, vals, type Vals } from '../../kit/vals.ts';
import { coefMx, nMx, qnum } from '../../math/num.ts';
import { alt, checkSize, ctr, decOf, eq, num, okNum, rootMx, sq, sqMx, type Mod } from './core.ts';
import { baseOf, firstQuad } from './movefig.ts';

type PX = readonly [number, number];
const pl = (id: string, ps: readonly PX[], o: { pen?: Pen; fill?: number; hot?: boolean; w?: number; dash?: boolean; line?: boolean } = {}): El => poly(id, ps.map((p) => at(...p)), { pen: 'a', fill: 0.1, ...o });
const lb = (id: string, x: number, y: number, v: string, o: { pen?: Pen; size?: number; anchor?: 'c' | 'l' | 'r' } = {}): El => txt(id, at(x, y), v, { size: 14, bold: true, ...o });

/** 右がわのグラフ。区間ごとの式を、出したところまでかく */
class SideGraph {
  readonly B: Board;
  readonly f: (x: number) => number;
  readonly cuts: number[];
  constructor(f: (x: number) => number, cuts: number[]) {
    this.f = f;
    this.cuts = cuts;
    const X = cuts[cuts.length - 1],
      Y = Math.max(...cuts.map(f));
    this.B = new Board(firstQuad(X, Y, { xn: 4 }), { x: 196, y: 24, w: 116, h: 168 });
  }
  els(show: number, t?: number, on: readonly El[] = []): El[] {
    const { B, f, cuts } = this,
      g = B.g;
    const P: Pen[] = ['a', 'd'];
    const segs = cuts.slice(0, Math.min(show, cuts.length - 1)).map((c, i) => g.fn(`g${i}`, f, { pen: P[i], from: c, to: cuts[i + 1] }));
    const edge = cuts.length > 2 && show > 0 ? [seg('gc', [cuts[1], 0], [cuts[1], f(cuts[1])], { pen: 'g', dash: true, w: 1.6 })] : [];
    return [...baseOf(B), ...B.put([...edge, ...segs]), ...clearScale(B.put([...on, ...(t !== undefined && show > 0 && t <= cuts[Math.min(show, cuts.length - 1)] + 1e-9 ? [dotp('gt', [t, f(t)], { pen: 'e', r: 5.5, hot: true })] : [])]))];
  }
}

/** 面積（体積）が target になる x を求める手。1つめの区間は2乗、2つめは比例か一定 */
interface Piece {
  /** 1つめの区間の、x² の係数 */
  a: Rat;
  /** 境目の x と、そのときの y */
  t: Rat;
  yt: Rat;
  /** 2つめの区間の、x の係数（比例）。一定のときは null */
  m: Rat | null;
  end: Rat;
}
function solveTarget(b: Builder, p: Piece, y: Rat, dec: boolean, o: { name: string; u: string; fig: (x: number, all?: boolean) => Scene }): string {
  const N = num(dec),
    first = qnum(y) <= qnum(p.yt) + 1e-12;
  const q = sq(p.a, dec);
  const same = qeq(y, p.yt);
  b.add(say(`$y=${N(y)}$ は、境目の $${N(p.yt)}$ ${same ? 'と**同じ**' : `より${first ? '**小さい**' : '**大きい**'}`}`), {
    label: 'どちらの区間か決める',
    goal: `$y=${N(y)}$ になるのは、どちらの式の区間かを見る`,
    desc: `$x=${N(p.t)}$ のとき $y=${N(p.yt)}$。だから、${first ? '1つめ（2乗の式）' : '2つめの式'}を使う`,
    fig: o.fig(qnum(p.t), true),
    fresh: true,
    why: why('なぜ、先に区間を決めるの？', '式は、**使える $x$ の範囲**が決まっている。範囲の外の式に入れると、ちがう答えになる。', [{ lines: ctr(`"境目："x=${N(p.t)}"、"y=${N(p.yt)}`), note: `$${N(y)}$ と $${N(p.yt)}$ をくらべれば、どちらの区間かが分かる` }], '答えが出たら、その $x$ が区間に入っているかも確かめよう。'),
    quiz: choose(`$y=${N(y)}$ になるのは、どちらの区間？`, first ? '1つめの区間（2乗の式）' : '2つめの区間', [[first ? '2つめの区間' : '1つめの区間（2乗の式）', `境目での $y$ は、$${N(p.yt)}$ だったね`]]),
  });
  if (first) {
    const k = qdiv(y, p.a),
      r = rootMx(k, dec);
    b.group({ label: 'x を求める', goal: `$y=${sqMx(q)}$ に $y=${N(y)}$ を入れる`, desc: `$x=${r}$ になる`, quiz: chooseVal(`$${sqMx(q)}=${N(y)}$ になる $x$ は？（$x>0$）`, `$x=${r}$`, [[`$x=${N(k)}$`, 'それは $x^2$ の値。2乗する前の数を考えよう'], [`$x=${N(qdiv(k, Q(2)))}$`, '2乗の逆は、2でわることではないよ'], p.m && [`$x=${N(qdiv(y, p.m))}$`, 'それは、2つめの区間の式だよ'], [`$x=${N(qmul(k, Q(2)))}$`, '2乗して、その数になる数をさがそう']]) });
    b.step(eq(sqMx(q), `#c{${N(y)}}`), { label: '式に入れる', desc: `$y$ の所に $${N(y)}$ を入れる`, fresh: true });
    if (!qeq(p.a, Q1)) b.step(eq('x^2', N(k)), { label: 'x² だけにする', desc: p.a.n === 1 ? `両辺に $${nMx(Q(p.a.d))}$ をかける` : `両辺を $${N(p.a)}$ でわる` });
    b.step(eq('x', r), { label: '正のほうをえらぶ', desc: `$0≦x≦${N(p.t)}$ だから、正の数だけ`, fig: o.fig(Math.sqrt(qnum(k))) });
    return r;
  }
  const x = qdiv(y, p.m!);
  b.group({ label: 'x を求める', goal: `$y=${coefMx(p.m!, 'x', true, dec)}$ に $y=${N(y)}$ を入れる`, desc: `$x=${N(x)}$ になる`, quiz: chooseVal(`$${coefMx(p.m!, 'x', true, dec)}=${N(y)}$ になる $x$ は？`, `$x=${N(x)}$`, [[`$x=${rootMx(qdiv(y, p.a), dec)}$`, 'それは、1つめの区間の式だよ'], [`$x=${N(qdiv(p.m!, y))}$`, 'わる数と、わられる数が逆だよ'], [`$x=${N(qmul(y, p.m!))}$`, '両辺を、$x$ の前の数でわるよ']]) });
  b.step(eq(coefMx(p.m!, 'x', true, dec), `#c{${N(y)}}`), { label: '式に入れる', desc: `$y$ の所に $${N(y)}$ を入れる`, fresh: true });
  b.step(eq('x', N(x)), { label: qeq(p.m!, Q1) ? 'x の値' : `両辺を ${alt(N(p.m!))} でわる`, desc: `$${N(p.t)}≦x≦${N(p.end)}$ に入っている`, fig: o.fig(qnum(x)) });
  return N(x);
}
/** 境目を見つけるときの「なぜ？」 */
const whyCut = (figs: Scene[], note: string): ReturnType<typeof why> => why('なぜ、式が変わるの？', '動いていくと、**形が変わる**ときがある。形が変わると、面積の求め方も変わる。', [{ play: figs, note }], '境目を見落として、ずっと同じ式を使うまちがいが多いよ。');

/* ---- 重なる面積（ovl） ---- */

interface OvlP {
  k: 'ovl';
  s: Rat;
  w: Rat;
  v: Rat;
  y: Rat;
  dec: boolean;
}
function solveOvl(p: OvlP): ReturnType<Mod<OvlP>['solve']> {
  const { s, w, v, y, dec } = p,
    N = num(dec),
    b = steps();
  const a = qdiv(qmul(v, v), Q(2)),
    t = qdiv(s, v),
    end = qdiv(w, v),
    top = qdiv(qmul(s, s), Q(2)),
    [S, W, V] = [qnum(s), qnum(w), qnum(v)],
    flat = !qeq(s, w);
  const f = (x: number): number => (x * V <= S ? ((x * V) ** 2) / 2 : (S * S) / 2);
  const G = new SideGraph(f, flat ? [0, qnum(t), qnum(end)] : [0, qnum(t)]);
  /* 三角形は左から右へ。先（とがった所）が、右に来る */
  const k = Math.min(156 / (S + W), 100 / S),
    X0 = 6 + S * k,
    Yb = 158,
    Hr = Math.min(120, S * k * 1.15);
  const geo = (x: number, o: { hl?: boolean; name?: boolean } = {}): El[] => {
    const m = x * V,
      tip = X0 + m * k,
      ov = Math.min(m, S) * k,
      back = Math.min(tip, X0 + W * k);
    const els: El[] = [pl('rect', [[X0, Yb], [X0 + W * k, Yb], [X0 + W * k, Yb - Hr], [X0, Yb - Hr]], { pen: 'g', fill: 0.06 }), pl('tri', [[tip - S * k, Yb], [tip, Yb], [tip - S * k, Yb - S * k]], { pen: 'b', fill: 0.08 })];
    if (m > 0) els.push(pl('ov', m <= S ? [[X0, Yb], [back, Yb], [X0, Yb - ov]] : [[tip - S * k, Yb], [tip, Yb], [tip - S * k, Yb - S * k]], { pen: 'c', fill: 0.38, hot: o.hl }));
    if (o.name) els.push(lb('on', m <= S ? X0 + ov / 2 : tip - (S * k) / 2, Yb + 14, m <= S ? coefMx(v, "x'cm'", true, dec) : `${N(s)}'cm'`, { pen: 'c' }));
    else els.push(lb('sn', Math.max(24, tip - (S * k) / 2), Yb + 14, `${N(s)}'cm'`, { pen: 'b' }));
    els.push(lb('wn', X0 + (W * k) / 2, Yb - Hr - 12, `${N(w)}'cm'`, { pen: 'g' }));
    return els;
  };
  const sc = (x: number, show: number, al: string, o: { hl?: boolean; name?: boolean; on?: El[] } = {}): Scene => paper([...geo(x, o), ...G.els(show, x, o.on)], 214, al, isScaleNum);
  const T0 = qnum(t);
  const yS = sq(a, dec);
  b.start(say(`三角形が、秒速 $${N(v)}$ cm で右へ動く`), { label: '動きをつかむ', goal: '重なっている部分の形を、順に見る', desc: '緑が、重なっている部分。左から右へ動いていく', fig: sc(T0 * 0.5, 0, '直角二等辺三角形が、長方形に少し重なった図') });
  b.add(say(flat ? `重なりは、**三角形**のまま大きくなり、$x=${N(t)}$ で全部入る` : `重なりは、$x=${N(t)}$ で全部入るまで、三角形のまま大きくなる`), {
    label: '形が変わる境目をさがす',
    goal: '重なりの形が、いつ変わるかを見つける',
    desc: `三角形の1辺は $${N(s)}$ cm。秒速 $${N(v)}$ cm だから、$${N(s)}÷${N(v)}=${N(t)}$ 秒で、全部が中に入る`,
    fig: sc(T0, 0, `三角形が、ちょうど全部、長方形の中に入った図`, { hl: true }),
    tween: (z) => sc(Math.max(0.01, T0 * z), 0, '三角形が右へ動く'),
    ms: 2000,
    fresh: true,
    why: whyCut([sc(T0 * 0.4, 0, '一部が重なっている'), sc(T0, 0, '全部が入った'), ...(flat ? [sc((T0 + qnum(end)) / 2, 0, '中を動いている')] : [])], flat ? '全部入ったあとは、中で動くだけ。重なりの面積は、変わらない' : '全部入ったところが、いちばん大きい重なり'),
    quiz: chooseVal('三角形が、全部入るのは何秒後？', `$${N(t)}$ 秒後`, [[`$${N(end)}$ 秒後`, 'それは、三角形の先が、長方形の右の辺に着くときだよ'], [`$${N(s)}$ 秒後`, `1秒に $${N(v)}$ cm 進むことを使おう`], [`$${N(qmul(s, v))}$ 秒後`, '時間は、道のり÷速さだよ'], [`$${N(qdiv(t, Q(2)))}$ 秒後`, 'そのときは、まだ半分しか入っていないよ']]),
  });
  b.group({ label: '1つめの区間の式', goal: `$0≦x≦${N(t)}$ のとき、重なりの面積を式にする`, desc: `$y=${sqMx(yS)}$ になる`, quiz: chooseVal(`$0≦x≦${N(t)}$ のとき、$y$ の式は？`, `$y=${sqMx(yS)}$`, [[`$y=${coefMx(qmul(v, v), 'x^2', true, dec)}$`, '三角形の面積は、四角形の半分だよ'], [`$y=${coefMx(qdiv(v, Q(2)), 'x', true, dec)}$`, '底辺も高さも、$x$ といっしょに大きくなるよ'], [`$y=${coefMx(qdiv(qmul(v, s), Q(2)), 'x', true, dec)}$`, '重なりの高さは、まだ $' + N(s) + '$ cm になっていないよ'], !qeq(v, Q1) && ['$y=[1/2]x^2$', `$x$ 秒で進むのは、$${coefMx(v, 'x', true, dec)}$ cm だよ`]]) });
  const L = coefMx(v, 'x', true, dec);
  b.step(ctr(`"底辺 "#b{${L}}"、高さ "#b{${L}}`), { label: '重なりの長さを調べる', desc: `$x$ 秒で $${L}$ cm 進む。重なりも直角二等辺三角形だから、底辺と高さは同じ`, fig: sc(T0 * 0.6, 0, `重なりの底辺は ${alt(L)} cm`, { hl: true, name: true }), fresh: true, why: why('なぜ、高さも同じ長さなの？', '重なっている部分も、**直角二等辺三角形**。もとの三角形と同じ形だから、底辺と高さが等しい。', [{ play: [0.3, 0.6, 0.9].map((z) => sc(T0 * z, 0, '重なりは、いつも同じ形の三角形', { hl: true })), note: '大きさは変わっても、形は同じ' }]) });
  b.step(eq('y', `[1/2]×#b{${L}}×#b{${L}}`), { label: '面積の式をつくる', desc: '三角形の面積は、底辺×高さ÷2', fresh: true });
  b.step(eq('y', `#a{${sqMx(yS)}}`), { label: '整理する', desc: `$x$ の2乗に比例する。変域は $0≦x≦${N(t)}$`, fig: sc(T0 * 0.6, 1, `グラフは、${alt(N(t))}秒まで放物線`) });
  if (flat)
    b.add(eq('y', `[1/2]×${N(s)}×${N(s)}=#d{${N(top)}}`), {
      label: '2つめの区間の式',
      goal: `$${N(t)}≦x≦${N(end)}$ のとき、重なりの面積を求める`,
      desc: `三角形が全部入っているので、面積はずっと $#d{${N(top)}}$ cm²。グラフは横にまっすぐ`,
      fig: sc((T0 + qnum(end)) / 2, 2, `そのあとは、面積が一定`),
      tween: (z) => sc(T0 + ((qnum(end) - T0) / 2) * z, 2, '長方形の中を動く'),
      ms: 1500,
      fresh: true,
      why: why('動いているのに、面積は同じなの？', '全部が長方形の中にある間は、**重なっているのは三角形の全部**。どこにあっても、面積は同じ。', [{ play: [T0, (T0 + qnum(end)) / 2, qnum(end)].map((z) => sc(z, 2, '長方形の中を動く三角形')), note: '高さが一定のグラフになる' }], 'ここも2乗の式にしてしまうまちがいが多いよ。'),
      quiz: chooseVal(`$${N(t)}≦x≦${N(end)}$ のとき、$y$ の式は？`, `$y=${N(top)}$`, [[`$y=${sqMx(yS)}$`, '三角形は、もう全部入っているよ。これ以上は大きくならないね'], [`$y=${N(qmul(s, s))}$`, '三角形の面積は、四角形の半分だよ'], [`$y=${N(s)}x$`, '動いても、重なりの大きさは変わらないよ']]),
    });
  const r = solveTarget(b, { a, t, yt: top, m: null, end }, y, dec, { name: '重なり', u: 'cm^2', fig: (x, all) => sc(x, 2, all ? `高さ ${alt(N(y))} の横の線と、境目の点` : `重なりの面積が ${alt(N(y))} になるとき`, { on: [seg('ty', [0, qnum(y)], [all ? G.cuts[G.cuts.length - 1] : x, qnum(y)], { pen: 'c', dash: true, w: 1.8 })] }) });
  return b.done({ answer: `$0≦x≦${N(t)}$ のとき $y=${sqMx(yS)}$${flat ? `、$${N(t)}≦x≦${N(end)}$ のとき $y=${N(top)}$` : ''}。\n面積が $${N(y)}'cm'^2$ になるのは $${r}$ 秒後`, check: `$x=${N(t)}$ を1つめの式に入れると、$y=${N(top)}$。${flat ? '2つめの式と、ちょうどつながっている。' : 'もとの三角形の面積と同じ。'}`, doneGoal: '区間に分けて、式にできた！' });
}
const F1 = (name: string): { name: string; ops: string; keys: ['frac']; size: 's' } => ({ name, ops: '.', keys: ['frac'], size: 's' });
export const ovlMod: Mod<OvlP> = {
  kind: {
    k: 'ovl',
    name: '重なる面積',
    group: '図形の利用',
    sub: '三角形が長方形に重なる',
    form: '直角二等辺三角形（等しい2辺 {0} cm）が、\n横 {1} cm の長方形へ秒速 {2} cm で動く\n面積が {3} cm² になるのは？',
    f: [F1('三角形の辺'), F1('長方形の横'), F1('速さ'), F1('面積')],
    ex: [vals('ovl', [6, 10, 1, 8]), vals('ovl', [8, 14, 2, 18]), vals('ovl', [4, 4, 1, 2])],
    note: '長方形のたては、三角形より長いとする',
  },
  read: (v) => {
    const [s, w, u, y] = ['三角形の辺', '長方形の横', '速さ', '面積'].map((n, i) => rNum(v.f[i], n, { pos: true, max: i === 3 ? 5000 : 100 }));
    [s, w, u].forEach((z) => checkSize('長さや速さ', z, 100, 10));
    if (qnum(w) < qnum(s)) throw new UserError('長方形の横は、三角形の辺と同じか、それより長くしてください（短いと、全部が入りません）');
    if (qnum(w) > qnum(s) * 5) throw new UserError('長方形の横が長すぎて、図に入りません。三角形の辺の 5倍までにしてください');
    const top = qdiv(qmul(s, s), Q(2));
    if (qnum(y) >= qnum(top)) throw new UserError(`重なりの面積は、いちばん大きくて ${alt(nMx(top, true))} cm² です。それより小さい数にしてください`);
    const all = [s, w, u, y, qdiv(s, u), qdiv(w, u), top];
    okNum(...all, qdiv(y, qdiv(qmul(u, u), Q(2))));
    return { k: 'ovl', s, w, v: u, y, dec: decOf(v, ...all) };
  },
  text: (p) => `直角二等辺三角形（${alt(nMx(p.s, p.dec))}cm）と長方形の重なる面積`,
  ask: (p) => {
    const N = num(p.dec);
    return { text: `等しい2辺が $${N(p.s)}'cm'$ の直角二等辺三角形が、横の長さ $${N(p.w)}'cm'$ の長方形に向かって、秒速 $${N(p.v)}'cm'$ で動く。三角形の先が長方形にふれてから $x$ 秒後の、重なった部分の面積を $y'cm'^2$ とする。三角形の先が長方形の右の辺に着くまでを、$x$ の変域に分けて式で表そう。また、面積が $${N(p.y)}'cm'^2$ になるのは何秒後か。` };
  },
  start: () => '重なる面積を、$x$ の式で表す',
  solve: solveOvl,
};

/* ---- 動く点（dot・vol） ---- */

interface DotP {
  k: 'dot' | 'vol';
  /** AB・AD・点P の速さ・点Q の速さ・高さ（vol だけ） */
  ab: Rat;
  ad: Rat;
  v: Rat;
  w: Rat;
  h: Rat | null;
  y: Rat;
  dec: boolean;
}
/** 式の係数と、境目・終わりの時刻 */
function dotPiece(p: Omit<DotP, 'k' | 'y' | 'dec'>): Piece & { qEnd: boolean } {
  const c = p.h ? qdiv(p.h, Q(3)) : Q1,
    a = qmul(c, qdiv(qmul(p.v, p.w), Q(2))),
    m = qmul(c, qdiv(qmul(p.ab, p.w), Q(2))),
    t = qdiv(p.ab, p.v),
    pc = qdiv(qadd(p.ab, p.ad), p.v),
    qd = qdiv(p.ad, p.w),
    qEnd = qnum(qd) <= qnum(pc);
  return { a, m, t, yt: qmul(a, qmul(t, t)), end: qEnd ? qd : pc, qEnd };
}
function solveDot(p: DotP): ReturnType<Mod<DotP>['solve']> {
  const { ab, ad, v, w, h, y, dec } = p,
    N = num(dec),
    b = steps(),
    P = dotPiece(p),
    { a, t, end } = P,
    m = P.m!,
    vol = !!h;
  const [AB, AD, V, W] = [ab, ad, v, w].map(qnum),
    T0 = qnum(t),
    TE = qnum(end),
    two = TE > T0 + 1e-9;
  const f = (x: number): number => (x <= T0 ? qnum(a) * x * x : qnum(m) * x);
  const G = new SideGraph(f, two ? [0, T0, TE] : [0, T0]);
  /* 見取図：AB を横（手前）、AD を奥（vol）か たて（dot） */
  const k = vol ? Math.min(104 / AB, 128 / (AB + 0.5 * AD), 62 / (0.42 * AD)) : Math.min(118 / AB, 128 / AD),
    x0 = 28,
    y0 = 176;
  const pos = (i: number, j: number, up: number = 0): PX => (vol ? [x0 + i * k + j * k * 0.5, y0 - j * k * 0.42 - up] : [x0 + i * k, y0 - j * k]);
  const Hh = 78;
  const geo = (x: number, o: { hl?: boolean; len?: boolean } = {}): El[] => {
    const pm = V * x,
      Pp: PX = pm <= AB ? pos(pm, 0) : pos(AB, Math.min(AD, pm - AB)),
      Qp = pos(0, Math.min(AD, W * x)),
      A = pos(0, 0),
      B = pos(AB, 0),
      C = pos(AB, AD),
      D = pos(0, AD);
    const els: El[] = [pl('sq', [A, B, C, D], { pen: 'g', fill: 0.05 })];
    if (vol) {
      const U = [pos(0, 0, Hh), pos(AB, 0, Hh), pos(AB, AD, Hh), pos(0, AD, Hh)];
      els.push(pl('top', U, { pen: 'g', fill: 0, w: 1.4 }), ...[A, B, C, D].map((z, i) => seg(`e${i}`, at(...z), at(...U[i]), { pen: 'g', w: 1.4, dash: i === 3 })));
      if (x > 0) els.push(pl('s1', [U[0], A, Pp], { pen: 'c', fill: 0.14, w: 1.6 }), pl('s2', [U[0], Pp, Qp], { pen: 'c', fill: 0.2, w: 1.6 }));
      /* 12.75 のような長い数は、左の余白に入らないので、数と cm を2段にする */
      els.push(lb('E', U[0][0] - 9, U[0][1] - 4, 'E'), ...(N(h!).length > 3 && !N(h!).includes('[') ? [lb('hh', x0 - 2, y0 - Hh / 2 - 7, N(h!), { size: 10, anchor: 'r', pen: 'k' }), lb('hu', x0 - 2, y0 - Hh / 2 + 6, "'cm'", { size: 10, anchor: 'r', pen: 'k' })] : [lb('hh', x0 - 4, y0 - Hh / 2, `${N(h!)}'cm'`, { size: 12, anchor: 'r', pen: 'k' })]));
    }
    els.push(pl('apq', [A, Pp, Qp], { pen: 'c', fill: vol ? 0.3 : 0.36, hot: o.hl }));
    els.push(lb('A', A[0] - 9, A[1] + 9, 'A'), lb('B', B[0] + 9, B[1] + 9, 'B'), lb('C', C[0] + 10, C[1] - (vol ? 1 : 6), 'C', vol ? { size: 13 } : {}), lb('D', D[0] - 9, D[1] - 6, 'D', vol ? { size: 13 } : {}));
    if (x > 0) els.push(seg('ap', at(...A), at(...(pm <= AB ? Pp : B)), { pen: 'b', w: 3.6 }), ...(pm > AB ? [seg('bp', at(...B), at(...Pp), { pen: 'b', w: 3.6 })] : []), seg('aq', at(...A), at(...Qp), { pen: 'd', w: 3.6 }));
    els.push(dotp('P', at(...Pp), { pen: 'b', r: 5.5 }), dotp('Q', at(...Qp), { pen: 'd', r: 5.5 }));
    const nearB = Math.abs(pm - AB) * k < 16 || pm * k < 14 || (pm > AB && (AB + AD - pm) * k < (vol ? 30 : 18));
    if (!nearB) els.push(lb('Pn', Pp[0] + (pm <= AB ? 0 : 13), Pp[1] + (pm <= AB ? 14 : vol ? 5 : 0), 'P', { pen: 'b' }));
    if (W * x * k > 14 && (AD - W * x) * k > (vol ? 24 : 14)) els.push(lb('Qn', Qp[0] + (vol ? 12 : -12), Qp[1] - (vol ? 6 : 0), 'Q', { pen: 'd' }));
    /* たての長さは、上の辺か右の辺のそばの、文字のない所に */
    els.push(vol ? lb('adn', (A[0] + D[0]) / 2 - 8, Math.min((A[1] + D[1]) / 2 - Hh - 6, A[1] - Hh - (N(ad).includes('[') ? 30 : 20)), `${N(ad)}'cm'`, { size: 12.5, pen: 'g', anchor: 'r' }) : lb('adn', B[0] - 5, C[1] + 13, `${N(ad)}'cm'`, { size: 12.5, pen: 'g', anchor: 'r' }));
    els.push(lb('abn', (A[0] + B[0]) / 2, B[1] + (N(ab).includes('[') ? 34 : 28), `${N(ab)}'cm'`, { size: 12.5, pen: 'g' }));
    return els;
  };
  const sc = (x: number, show: number, al: string, o: { hl?: boolean; on?: El[] } = {}): Scene => paper([...geo(x, o), ...G.els(show, x, o.on)], 214, al, isScaleNum);
  const S = vol ? '体積' : '面積',
    u = vol ? "'cm'^3" : "'cm'^2",
    Lp = coefMx(v, 'x', true, dec),
    Lq = coefMx(w, 'x', true, dec);
  b.start(say(`P は A → B → C、Q は A → D へ動く`), { label: '点の動きをつかむ', goal: '2つの点が、どの辺の上にいるかを見る', desc: `P は秒速 $${N(v)}$ cm、Q は秒速 $${N(w)}$ cm`, fig: sc(T0 * 0.6, 0, `四角形 ABCD の辺の上を、P と Q が動いている図`) });
  b.add(say(`P が B に着くのは $x=${N(t)}$。そこで**形が変わる**`), {
    label: '境目をさがす',
    goal: 'P が、いる辺が変わるときを見つける',
    desc: `AB は $${N(ab)}$ cm。秒速 $${N(v)}$ cm だから、$${N(ab)}÷${N(v)}=${N(t)}$ 秒後に B に着く`,
    fig: sc(T0, 0, 'P が B に着いた図', { hl: true }),
    tween: (z) => sc(Math.max(0.01, T0 * z), 0, 'P と Q が動く'),
    ms: 2000,
    fresh: true,
    why: whyCut([sc(T0 * 0.5, 0, 'P が AB の上'), sc(T0, 0, 'P が B'), ...(two ? [sc((T0 + TE) / 2, 0, 'P が BC の上')] : [])], two ? 'P が BC に入ると、P の高さ（AB の長さ）は、もう変わらない' : 'P が B に着くと、同時に Q も D に着く'),
    quiz: chooseVal('P が B に着くのは、何秒後？', `$${N(t)}$ 秒後`, [[`$${N(ab)}$ 秒後`, `1秒に $${N(v)}$ cm 進むことを使おう`], [`$${N(qdiv(ab, w))}$ 秒後`, `$${N(w)}$ は Q の速さだよ`], [`$${N(qmul(ab, v))}$ 秒後`, '時間は、道のり÷速さだよ'], [`$${N(qdiv(qadd(ab, ad), v))}$ 秒後`, 'それは、C に着くときだよ']]),
  });
  const base = vol ? '底面の三角形 APQ' : '三角形 APQ';
  const q = sq(a, dec);
  const cS = vol ? `×${N(h!)}` : '';
  b.group({ label: 'P が AB の上のとき', goal: `$0≦x≦${N(t)}$ のとき、${S}を式にする`, desc: `$y=${sqMx(q)}$ になる`, quiz: chooseVal(`$0≦x≦${N(t)}$ のとき、$y$ の式は？`, `$y=${sqMx(q)}$`, [vol && [`$y=${coefMx(qmul(a, Q(3)), 'x^2', true, dec)}$`, '三角錐の体積は、三角柱の何分の1だったかな'], [`$y=${coefMx(qmul(a, Q(2)), 'x^2', true, dec)}$`, '三角形の面積は、底辺×高さ÷2 だよ'], [`$y=${coefMx(a, 'x', true, dec)}$`, 'AP も AQ も、$x$ といっしょに長くなるよ'], [`$y=${coefMx(m, 'x', true, dec)}$`, 'それは、P が BC の上にいるときの式だよ']]) });
  b.step(ctr(`"AP"=#b{${Lp}}"、AQ"=#d{${Lq}}`), { label: '長さを x で表す', desc: `$x$ 秒で、P は $${Lp}$ cm、Q は $${Lq}$ cm 進む`, fig: sc(T0 * 0.6, 0, `AP と AQ が、x 秒で進んだ長さ`, { hl: true }), fresh: true, why: why('なぜ、2乗の式になるの？', '底辺も高さも、**どちらも $x$ に比例**して長くなる。かけると $x×x$ で、$x^2$ が出てくる。', [{ play: [0.35, 0.65, 1].map((z) => sc(T0 * z, 0, 'P と Q が進むと、たても横も長くなる')), note: '時間が2倍になると、たても横も2倍。面積は4倍' }]) });
  b.step(eq('y', `${vol ? '[1/3]×' : ''}[1/2]×#b{${Lp}}×#d{${Lq}}${cS}`), { label: `${S}の式をつくる`, desc: vol ? `${base}の面積に、高さ $${N(h!)}$ cm と $[1/3]$ をかける` : '角 A が直角だから、AP を底辺、AQ を高さとみる', fresh: true });
  b.step(eq('y', `#a{${sqMx(q)}}`), { label: '整理する', desc: `$x$ の2乗に比例する。変域は $0≦x≦${N(t)}$`, fig: sc(T0 * 0.6, 1, `グラフは、${alt(N(t))}秒まで放物線`) });
  if (two) {
    const mm = coefMx(m, 'x', true, dec);
    b.group({ label: 'P が BC の上のとき', goal: `$${N(t)}≦x≦${N(end)}$ のとき、${S}を式にする`, desc: `$y=${mm}$ になる`, quiz: chooseVal(`$${N(t)}≦x≦${N(end)}$ のとき、$y$ の式は？`, `$y=${mm}$`, [[`$y=${sqMx(q)}$`, 'P が BC に入ると、AB にそった長さは、もうのびないよ'], [`$y=${coefMx(qmul(m, Q(2)), 'x', true, dec)}$`, '三角形の面積は、底辺×高さ÷2 だよ'], vol && [`$y=${coefMx(qmul(m, Q(3)), 'x', true, dec)}$`, '$[1/3]$ を、かけ忘れていないかな'], [`$y=${N(P.yt)}$`, 'Q は、まだ動いているよ']]) });
    b.step(ctr(`"底辺 AQ"=#d{${Lq}}"、高さ "#b{${N(ab)}}`), { label: '底辺と高さを見なおす', desc: `AQ を底辺とみると、高さは P から AD までの距離。ずっと AB と同じ $${N(ab)}$ cm`, fig: sc((T0 + TE) / 2, 1, 'P が BC の上にいる図', { hl: true }), tween: (z) => sc(T0 + ((TE - T0) / 2) * z, 1, 'P が BC の上を動く'), ms: 1500, fresh: true, why: why('高さが、なぜ変わらないの？', 'BC と AD は**平行**。だから、P が BC のどこにいても、AD までの距離は同じ。', [{ play: [T0, (T0 + TE) / 2, TE].map((z) => sc(z, 1, 'P が BC の上を動いても、AD までの距離は同じ')), note: 'のびるのは AQ だけ。だから、$x$ に比例する' }], 'ここも2乗の式にしてしまうまちがいが多いよ。') });
    b.step(eq('y', `${vol ? '[1/3]×' : ''}[1/2]×#d{${Lq}}×#b{${N(ab)}}${cS}`), { label: `${S}の式をつくる`, desc: vol ? `底面積に、高さ $${N(h!)}$ cm と $[1/3]$ をかける` : '底辺×高さ÷2', fresh: true });
    b.step(eq('y', `#d{${mm}}`), { label: '整理する', desc: `$x$ に比例する。グラフは直線`, fig: sc((T0 + TE) / 2, 2, 'グラフは、放物線のあとに直線が続く') });
  }
  const r = solveTarget(b, P, y, dec, { name: S, u, fig: (x, all) => sc(x, 2, all ? `高さ ${alt(N(y))} の横の線と、境目の点` : `${S}が ${alt(N(y))} になるとき`, { on: [seg('ty', [0, qnum(y)], [all ? G.cuts[G.cuts.length - 1] : x, qnum(y)], { pen: 'c', dash: true, w: 1.8 })] }) });
  return b.done({ answer: `$0≦x≦${N(t)}$ のとき $y=${sqMx(q)}$${two ? `、$${N(t)}≦x≦${N(end)}$ のとき $y=${coefMx(m, 'x', true, dec)}$` : ''}。\n${S}が $${N(y)}${u}$ になるのは $${r}$ 秒後`, check: two ? `境目の $x=${N(t)}$ を両方の式に入れると、どちらも $y=${N(P.yt)}$。グラフが、ちゃんとつながっている。` : `$x=${N(t)}$ のとき $y=${N(P.yt)}$。P が B、Q が D にいるときの${S}と同じ。`, doneGoal: '区間に分けて、式にできた！' });
}
function readDot(v: Vals, k: 'dot' | 'vol'): DotP {
  const names = ['AB の長さ', 'AD の長さ', '点 P の速さ', '点 Q の速さ', ...(k === 'vol' ? ['高さ', '体積'] : ['面積'])];
  const z = names.map((n, i) => rNum(v.f[i], n, { pos: true, max: i === names.length - 1 ? 20000 : 100 }));
  z.slice(0, -1).forEach((q) => checkSize('長さや速さ', q, 100, 10));
  const [ab, ad, vp, vq] = z,
    h = k === 'vol' ? z[4] : null,
    y = z[z.length - 1];
  if (qnum(ab) / qnum(ad) > 3 || qnum(ad) / qnum(ab) > 3) throw new UserError('AB と AD の長さがちがいすぎて、図が細くなります。3倍までにしてください');
  if (qnum(qdiv(ad, vq)) < qnum(qdiv(ab, vp)) - 1e-9) throw new UserError('点 Q が D に着く前に、点 P が B に着くようにしてください。P を速くするか、Q をおそくしてください');
  const P = dotPiece({ ab, ad, v: vp, w: vq, h }),
    max = qnum(P.end) > qnum(P.t) + 1e-9 ? qmul(P.m!, P.end) : P.yt;
  if (qnum(y) > qnum(max) + 1e-9) throw new UserError(`${k === 'vol' ? '体積' : '面積'}は、いちばん大きくて ${alt(nMx(max, true))} です。${alt(nMx(max, true))} 以下の数にしてください`);
  const all = [...z, P.a, P.t, P.yt, P.end, P.m!];
  okNum(...all, qdiv(y, P.a), qdiv(y, P.m!));
  if (quadOf(P.a, Q0, qmul(y, Q(-1))).xs.some((s) => s.length > 16)) throw new UserError('答えが長い式になります。もう少し、きりのよい数にしてください');
  return { k, ab, ad, v: vp, w: vq, h, y, dec: decOf(v, ...all) };
}
export const dotMod: Mod<DotP> = {
  kind: {
    k: 'dot',
    name: '動く点と三角形',
    group: '図形の利用',
    sub: '△APQ の面積の変わり方',
    form: '長方形 ABCD（AB {0} cm、AD {1} cm）\nP は A→B→C、秒速 {2} cm\nQ は A→D、秒速 {3} cm\n面積が {4} cm² になるのは？',
    f: [F1('AB の長さ'), F1('AD の長さ'), F1('点 P の速さ'), F1('点 Q の速さ'), F1('面積')],
    ex: [vals('dot', [6, 6, 2, 1, 4]), vals('dot', [6, 6, 2, 1, 15]), vals('dot', [8, 12, 2, 1, 32]), vals('dot', [4, 8, 1, 1, 8])],
    note: '△APQ の面積を調べる',
  },
  read: (v) => readDot(v, 'dot'),
  text: (p) => `長方形（${alt(nMx(p.ab, p.dec))}cm・${alt(nMx(p.ad, p.dec))}cm）の辺を動く2点と△APQ`,
  ask: (p) => {
    const N = num(p.dec),
      P = dotPiece(p);
    return { text: `$"AB"=${N(p.ab)}'cm'$、$"AD"=${N(p.ad)}'cm'$ の${qeq(p.ab, p.ad) ? '正方形' : '長方形'} ABCD がある。点 P は A を出て、秒速 $${N(p.v)}'cm'$ で B を通って C まで、点 Q は同時に A を出て、秒速 $${N(p.w)}'cm'$ で D まで動く。$x$ 秒後の $△APQ$ の面積を $y'cm'^2$ とする。$0≦x≦${N(P.end)}$ のとき、$y$ を $x$ の式で表そう。また、面積が $${N(p.y)}'cm'^2$ になるのは何秒後か。` };
  },
  start: () => '$△APQ$ の面積を、$x$ の式で表す',
  solve: solveDot,
};
export const volMod: Mod<DotP> = {
  kind: {
    k: 'vol',
    name: '動く点と立体',
    group: '図形の利用',
    sub: '三角錐の体積の変わり方',
    form: '直方体（AB {0} cm、AD {1} cm、高さ AE {4} cm）\nP は A→B→C、秒速 {2} cm\nQ は A→D、秒速 {3} cm\n体積が {5} cm³ になるのは？',
    f: [F1('AB の長さ'), F1('AD の長さ'), F1('点 P の速さ'), F1('点 Q の速さ'), F1('高さ'), F1('体積')],
    ex: [vals('vol', [6, 6, 2, 1, 6, 8]), vals('vol', [4, 8, 1, 1, 9, 24]), vals('vol', [6, 8, 2, 1, 5, 25])],
    note: '三角錐 E−APQ の体積を調べる',
  },
  read: (v) => readDot(v, 'vol'),
  text: (p) => `直方体の辺を動く2点と、三角錐の体積（高さ ${alt(nMx(p.h!, p.dec))}cm）`,
  ask: (p) => {
    const N = num(p.dec),
      P = dotPiece(p);
    return { text: `$"AB"=${N(p.ab)}'cm'$、$"AD"=${N(p.ad)}'cm'$、高さ $"AE"=${N(p.h!)}'cm'$ の直方体がある。点 P は A を出て、秒速 $${N(p.v)}'cm'$ で B を通って C まで、点 Q は同時に A を出て、秒速 $${N(p.w)}'cm'$ で D まで動く。$x$ 秒後の、点 E を頂点、$△APQ$ を底面とする三角錐の体積を $y'cm'^3$ とする。$0≦x≦${N(P.end)}$ のとき、$y$ を $x$ の式で表そう。また、体積が $${N(p.y)}'cm'^3$ になるのは何秒後か。` };
  },
  start: () => '三角錐の体積を、$x$ の式で表す',
  solve: solveDot,
};
