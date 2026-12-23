/* いろいろな関数。
 *   step … 駐車場などの料金（はじめの○分まで○円、そのあと○分ごとに○円）。階段のグラフ
 *   post … 荷物の料金表（○kg まで○円）。階段のグラフ
 *   dbl  … 倍々に増える量（紙を折る・細胞が分かれる）。y＝ax² とのちがいも見る */
import { qadd, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { FuncFig, HOP, hopsAll } from '../../figure/funcfig.ts';
import { Plane } from '../../figure/graph.ts';
import { dotp, seg, txt, type El, type Scene } from '../../figure/scene.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { say } from '../../kit/line.ts';
import type { KitSolution, Why } from '../../kit/theme.ts';
import { chooseVal } from '../../kit/value.ts';
import { rInt, rList, rNum, rOpt, vals } from '../../kit/vals.ts';
import { comma, nMx, qnum } from '../../math/num.ts';
import { alt, calc0, ctr, eq, type Mod } from './core.ts';
import { niceStep } from './movefig.ts';

const W = (n: number): string => comma(n);

/** 軸の上の ○ が、すぐ左の目もりの数にかかるので、その数だけ少し左へずらす */
export const offCircle = (S: Scene, y: number | null): Scene => (y === null ? S : { ...S, els: S.els.map((e) => (e.k === 'txt' && e.id === `axy${y}` ? { ...e, dx: (e.dx ?? 0) - 4 } : e)) });
/** 階段のグラフ。段 i は、cuts[i] より大きく cuts[i+1] 以下で、値が ys[i] */
class StairFig {
  readonly g: Plane;
  readonly cuts: number[];
  readonly ys: number[];
  constructor(cuts: number[], ys: number[], u: string) {
    this.cuts = cuts;
    this.ys = ys;
    const X = cuts[cuts.length - 1],
      Y = Math.max(...ys);
    const sy = niceStep(Y, 5);
    let sx = niceStep(X, 5);
    /* 段の境目が、目もりにのるようにする */
    const d = Math.min(...cuts.slice(1).map((c, i) => c - cuts[i]));
    if (cuts.every((c) => Math.abs(c / d - Math.round(c / d)) < 1e-9) && X / d <= 12) sx = d;
    this.g = new Plane({ x: [0, X * 1.1], y: [0, Y * 1.18], sx, sy, nx: X / sx > 8 ? sx * 2 : sx, ny: sy, h: 232, xName: `"（${u}）"`, yName: '"（円）"', noO: true });
  }
  scene(show: number, a: string, o: { x?: number; hot?: number; marks?: boolean } = {}): Scene {
    const { g, cuts, ys } = this,
      els: El[] = [];
    for (let i = 0; i < Math.min(show, ys.length); i++) {
      const pen = o.hot === i ? 'e' : 'a';
      els.push(seg(`s${i}`, [cuts[i], ys[i]], [cuts[i + 1], ys[i]], { pen, w: 3.4 }), dotp(`o${i}`, [cuts[i], ys[i]], { pen, hollow: true, r: 5 }), dotp(`c${i}`, [cuts[i + 1], ys[i]], { pen, r: 5 }));
    }
    if (o.x !== undefined) {
      const i = this.at(o.x);
      els.push(seg('xv', [o.x, 0], [o.x, ys[i]], { pen: 'b', dash: true, w: 1.8 }), dotp('xp', [o.x, ys[i]], { pen: 'b', r: 6, hot: true }), seg('xh', [o.x, ys[i]], [0, ys[i]], { pen: 'c', dash: true, w: 1.8 }), txt('xt', [o.x, 0], nMx(o.x, true), { pen: 'b', dy: 13, size: 14, bold: true, box: true }));
    }
    return offCircle(g.scene(els, a), cuts[0] === 0 ? ys[0] : null);
  }
  at(x: number): number {
    return Math.max(0, this.cuts.slice(1).findIndex((c) => x <= c + 1e-9));
  }
}
/** ● と ○ の意味 */
const whyEnds = (F: StairFig, i: number, u: string): Why =>
  why('● と ○ は、何がちがうの？', '● は、その点を**ふくむ**。○ は、**ふくまない**。ちょうど境目の料金は、● のほうで読む。', [{ fig: F.scene(Math.min(i + 2, F.ys.length), '段の左のはしは白丸、右のはしは黒丸'), note: `ちょうど $${nMx(F.cuts[i + 1], true)}$ ${u}のときは、$${W(F.ys[i])}$ 円。それをこえると、次の段になる` }], '● と ○ を逆にすると、ちょうどのときの料金が、変わってしまうよ。');
const whyFunc = (F: StairFig, u: string): Why => why('1本の線でなくても、関数なの？', `関数。$x$（${u}）を決めると、$y$（料金）が**ただ1つに決まる**から。`, [{ play: [F.scene(1, '1つめの段'), F.scene(F.ys.length, 'ぜんぶの段')], note: 'どの $x$ の所にも、点は1つだけ' }, { text: '反対に、$y$（料金）を決めても、$x$ は1つに決まらない。だから、$x$ は $y$ の関数ではない。' }], '「1つの式で表せないと関数ではない」は、まちがいだよ。');

interface Bill {
  F: StairFig;
  x: number;
  u: string;
  what: string;
  b: ReturnType<typeof steps>;
}
/** 境目・関数かどうか・グラフから読む の3手（料金と送料で同じ） */
function finishBill(o: Bill): { i: number } {
  const { F, x, u, b } = o,
    i = F.at(x),
    X = nMx(x, true),
    edge = Math.abs(F.cuts[i + 1] - x) < 1e-9;
  b.add(say('$x$ を決めると、$y$ は**1つに決まる** → $y$ は $x$ の関数'), {
    label: '関数といえるか',
    goal: '$y$ が $x$ の関数かどうかを確かめる',
    desc: '式で表せなくても、とびとびの階段の形でも、関数といえる',
    fresh: true,
    why: whyFunc(F, o.what),
    quiz: choose('$y$ は $x$ の関数といえる？', 'いえる（$x$ を決めると、$y$ が1つに決まる）', [['いえない（1つの式で表せないから）', '式があるかどうかではなく、「1つに決まるか」で考えるよ'], ['いえない（同じ $y$ になる $x$ がたくさんあるから）', '見るのは、$x$ から $y$ への決まり方だよ']]),
  });
  const lo = nMx(F.cuts[i], true),
    hi = nMx(F.cuts[i + 1], true);
  b.add([ctr(`#b{${lo}<${X}≦${hi}}" → "#c{${W(F.ys[i])}"円"}`)], {
    label: 'グラフから読む',
    goal: `$x=${X}$ が、どの段に入るかを見る`,
    desc: `$${X}$ ${u}は、「$${lo}$ ${u}より大きく、$${hi}$ ${u}まで」の段${edge ? '。ちょうど境目は ● のほう' : ''}`,
    fig: F.scene(99, `x が ${alt(X)} の所の高さは ${F.ys[i]} 円`, { x, hot: i }),
    fresh: true,
    quiz: choose(`$x=${X}$ のとき、料金はいくら？`, `$${W(F.ys[i])}$ 円`, [
      edge && i + 1 < F.ys.length && [`$${W(F.ys[i + 1])}$ 円`, 'ちょうどの所は、● と ○ のどちらかな'],
      i > 0 && [`$${W(F.ys[i - 1])}$ 円`, `$${lo}$ ${u}を、もうこえているよ`],
      !edge && i + 1 < F.ys.length && [`$${W(F.ys[i + 1])}$ 円`, `まだ $${hi}$ ${u}をこえていないよ`],
      [`$${W(F.ys[i] + (F.ys[1] ?? F.ys[0]))}$ 円`, 'グラフの高さを、もう一度読もう'],
    ]),
  });
  return { i };
}

/* ---- 駐車料金（step） ---- */

interface StepP {
  k: 'step';
  t0: Rat;
  y0: number;
  dt: Rat;
  dy: number;
  x: Rat;
}
function solveStep(p: StepP): KitSolution {
  const { t0, y0, dt, dy, x } = p,
    b = steps(),
    [T0, D, X] = [qnum(t0), qnum(dt), qnum(x)],
    N = (r: Rat): string => nMx(r, true);
  const need = X <= T0 + 1e-9 ? 0 : Math.ceil((X - T0) / D - 1e-9),
    n = Math.max(3, need + 1);
  const cuts = [0, T0, ...Array.from({ length: n - 1 }, (_, i) => T0 + D * (i + 1))],
    ys = Array.from({ length: n }, (_, i) => y0 + dy * i);
  const F = new StairFig(cuts, ys, '分');
  b.start(say(`$#b{${N(t0)}}$ 分まで $#c{${W(y0)}}$ 円。そのあと $#b{${N(dt)}}$ 分ごとに $#c{${W(dy)}}$ 円`), { label: '料金のきまり', goal: '時間と料金の関係を、グラフにする', desc: '$x$ は時間（分）、$y$ は料金（円）', fig: F.scene(0, '横が時間、たてが料金の座標平面') });
  b.group({ label: '階段のグラフをかく', goal: '料金のきまりを、1段ずつグラフにかく', desc: `$${N(t0)}$ 分をこえると、$${N(dt)}$ 分ごとに1段上がる`, quiz: choose(`はじめの $${N(t0)}$ 分間のグラフは、どんな形？`, '横にまっすぐな線', [['原点から上がっていく直線', `1分でも $${N(t0)}$ 分でも、料金は同じだよ`], ['放物線', '時間がのびても、料金は変わらないよ']]) });
  b.step(ctr(`0<x≦${N(t0)}" のとき  "y=#c{${W(y0)}}`), { label: '1つめの段', desc: `$${N(t0)}$ 分ちょうどまでは、$${W(y0)}$ 円`, fig: F.scene(1, `${alt(N(t0))}分まで、高さ ${y0} の横線`, { hot: 0 }), fresh: true });
  b.step(ctr(`${N(t0)}<x≦${N(qadd(t0, dt))}" のとき  "y=#c{${W(y0 + dy)}}`), { label: '2つめの段', desc: `$${N(t0)}$ 分を少しでもこえると、$${W(dy)}$ 円増える`, fig: F.scene(2, `そのあと ${alt(N(dt))}分、高さ ${y0 + dy} の横線`, { hot: 1 }), fresh: true, why: whyEnds(F, 0, '分') });
  b.step(say(`$${N(dt)}$ 分ごとに、$${W(dy)}$ 円ずつ上がる`), { label: '同じようにくり返す', desc: 'とびとびに上がる、階段の形になる', fig: F.scene(n, '階段の形のグラフ'), fresh: true });
  finishBill({ F, x: X, u: '分', what: '時間', b });
  const ans = y0 + dy * need;
  return b.done({ answer: `$${W(ans)}$ 円。$y$ は $x$ の関数と**いえる**`, check: need ? `$${N(x)}-${N(t0)}=${N(qsub(x, t0))}$ 分が、追加の時間。$${N(dt)}$ 分ずつに分けると $${need}$ 回分なので、$${W(y0)}+${W(dy)}×${need}=${W(ans)}$ 円。` : `$${N(x)}$ 分は $${N(t0)}$ 分以内なので、はじめの料金の $${W(y0)}$ 円だけ。`, doneGoal: '階段のグラフから、料金が読めた！' });
}
const F1 = (name: string, dec: boolean = false): { name: string; ops: string; size: 's' } => ({ name, ops: dec ? '.' : '', size: 's' });
export const stepMod: Mod<StepP> = {
  kind: {
    k: 'step',
    name: '駐車場の料金',
    group: 'いろいろな関数',
    sub: '○分ごとに上がる階段',
    form: 'はじめの {0} 分まで {1} 円、\nそのあと {2} 分ごとに {3} 円\n{4} 分とめたときの料金',
    f: [F1('はじめの時間'), F1('はじめの料金'), F1('追加の時間'), F1('追加の料金'), F1('とめた時間')],
    ex: [vals('step', [60, 300, 30, 100, 100]), vals('step', [30, 200, 30, 100, 120]), vals('step', [60, 400, 20, 100, 45])],
  },
  read: (v) => {
    const t0 = rNum(v.f[0], 'はじめの時間', { pos: true, int: true, max: 1440 }),
      y0 = rInt(v.f[1], 'はじめの料金', { pos: true, max: 10000 }),
      dt = rNum(v.f[2], '追加の時間', { pos: true, int: true, max: 1440 }),
      dy = rInt(v.f[3], '追加の料金', { pos: true, max: 10000 }),
      x = rNum(v.f[4], 'とめた時間', { pos: true, int: true, max: 5000 });
    if ((qnum(x) - qnum(t0)) / qnum(dt) > 9) throw new UserError('段の数が多すぎて、グラフに入りません。とめた時間を短くするか、追加の時間を長くしてください');
    if (qnum(t0) / qnum(dt) > 12) throw new UserError('追加の時間が短すぎて、グラフが読めません。はじめの時間の 12分の1 より長くしてください');
    return { k: 'step', t0, y0, dt, dy, x };
  },
  text: (p) => `駐車場の料金（${nMx(p.t0)}分まで${W(p.y0)}円）${nMx(p.x)}分とめたとき`,
  ask: (p) => ({ text: `ある駐車場の料金は、はじめの $${nMx(p.t0)}$ 分までは $${W(p.y0)}$ 円で、そのあとは $${nMx(p.dt)}$ 分ごとに $${W(p.dy)}$ 円ずつ増える。$x$ 分とめたときの料金を $y$ 円とする。グラフをかいて、$${nMx(p.x)}$ 分とめたときの料金を求めよう。また、$y$ は $x$ の関数といえるか。` }),
  start: () => '料金のグラフをかいて、読み取る',
  solve: solveStep,
};

/* ---- 荷物の料金（post） ---- */

interface PostP {
  k: 'post';
  ws: Rat[];
  ys: number[];
  x: Rat;
}
function solvePost(p: PostP): KitSolution {
  const { ws, ys, x } = p,
    b = steps(),
    N = (r: Rat): string => nMx(r, true),
    F = new StairFig([0, ...ws.map(qnum)], ys, 'kg');
  b.start(say(ws.map((w, i) => `$${N(w)}$ kg まで $${W(ys[i])}$ 円`).join('、')), { label: '料金の表', goal: '重さと料金の関係を、グラフにする', desc: '$x$ は重さ（kg）、$y$ は料金（円）', fig: F.scene(0, '横が重さ、たてが料金の座標平面') });
  b.group({ label: '階段のグラフをかく', goal: '料金のきまりを、1段ずつグラフにかく', desc: '境目の重さで、とびとびに上がる', quiz: choose(`$${N(ws[0])}$ kg ちょうどの料金は、どちらの段？`, `$${W(ys[0])}$ 円の段（● のほう）`, [[`$${W(ys[1])}$ 円の段（○ のほう）`, `「$${N(ws[0])}$ kg まで」は、$${N(ws[0])}$ kg をふくむかな`], ['どちらでもよい', '1つの重さの料金は、1つに決まっているよ']]) });
  ws.forEach((w, i) => b.step(ctr(`${i ? N(ws[i - 1]) : '0'}<x≦${N(w)}" のとき  "y=#c{${W(ys[i])}}`), { label: `${i + 1}つめの段`, desc: i ? `$${N(ws[i - 1])}$ kg を少しでもこえると、$${W(ys[i])}$ 円になる` : `$${N(w)}$ kg ちょうどまでは、$${W(ys[i])}$ 円`, fig: F.scene(i + 1, `高さ ${ys[i]} の横線`, { hot: i }), fresh: true, ...(i === 1 ? { why: whyEnds(F, 0, 'kg') } : {}) }));
  const { i } = finishBill({ F, x: qnum(x), u: 'kg', what: '重さ', b });
  return b.done({ answer: `$${W(ys[i])}$ 円。$y$ は $x$ の関数と**いえる**`, check: i ? `料金の表で見ると、$${N(x)}$ kg は「$${N(ws[i - 1])}$ kg まで」には入らず、「$${N(ws[i])}$ kg まで」に入る。だから $${W(ys[i])}$ 円。` : `料金の表で見ると、$${N(x)}$ kg は、いちばん上の「$${N(ws[0])}$ kg まで」に入る。だから $${W(ys[0])}$ 円。`, doneGoal: '階段のグラフから、料金が読めた！' });
}
export const postMod: Mod<PostP> = {
  kind: {
    k: 'post',
    name: '荷物の料金',
    group: 'いろいろな関数',
    sub: '○kgまで○円の表',
    form: '重さの上限（kg） {0}\n料金（円） {1}\n重さ {2} kg のときの料金',
    f: [{ name: '重さの上限', keys: [','], ops: '.', size: 'full' }, { name: '料金', keys: [','], ops: '', size: 'full' }, F1('重さ', true)],
    ex: [vals('post', ['2,5,10', '600,800,1100', 4]), vals('post', ['1,3,5', '500,700,900', 3]), vals('post', ['5,10,20,30', '800,1000,1300,1700', 12])],
    note: '「,」で区切って、小さい順に2〜5こ',
  },
  read: (v) => {
    const ws = rList(v.f[0], '重さの上限', { minLen: 2, maxLen: 5, pos: true, max: 1000 }),
      ys = rList(v.f[1], '料金', { minLen: 2, maxLen: 5, pos: true, int: true, max: 99999 }).map(qnum),
      x = rNum(v.f[2], '重さ', { pos: true, max: 1000 });
    if (ws.length !== ys.length) throw new UserError(`重さの上限が ${ws.length}こ、料金が ${ys.length}こです。同じ数だけならべてください`);
    if (ws.some((w, i) => i > 0 && qnum(w) <= qnum(ws[i - 1]))) throw new UserError('重さの上限は、小さい順にならべてください');
    if (ys.some((y, i) => i > 0 && y <= ys[i - 1])) throw new UserError('料金は、小さい順にならべてください');
    const last = qnum(ws[ws.length - 1]);
    if (qnum(x) > last) throw new UserError(`重さは、いちばん大きい上限の ${nMx(ws[ws.length - 1], true)} kg までにしてください`);
    if (ws.some((w, i) => (qnum(w) - (i ? qnum(ws[i - 1]) : 0)) / last < 0.05)) throw new UserError('重さの区切りがせますぎて、グラフが読めません。もう少しはなれた数にしてください');
    return { k: 'post', ws, ys, x };
  },
  text: (p) => `荷物の料金（${p.ws.map((w) => nMx(w, true)).join('・')} kg まで）${nMx(p.x, true)} kg のとき`,
  ask: (p) => ({ text: `ある店の荷物の料金は、${p.ws.map((w, i) => `$${nMx(w, true)}$ kg まで $${W(p.ys[i])}$ 円`).join('、')}である。重さ $x$ kg の料金を $y$ 円とする。グラフをかいて、$${nMx(p.x, true)}$ kg の荷物の料金を求めよう。また、$y$ は $x$ の関数といえるか。` }),
  start: () => '料金のグラフをかいて、読み取る',
  solve: solvePost,
};

/* ---- 倍々に増える（dbl） ---- */

const DBL = [
  { v: 'fold', t: '紙を半分に折る', x: '折った回数', xu: '回', yu: '枚', ask: (a: number) => `${a === 1 ? '1枚の紙' : `$${a}$ 枚重ねた紙`}を、半分に折ることをくり返す。$x$ 回折ったときに重なっている枚数を $y$ 枚とする。` },
  { v: 'cell', t: '1時間ごとに2つに分かれる細胞', x: '時間', xu: '時間', yu: 'こ', ask: (a: number) => `ある細胞は、1時間ごとに、1つが2つに分かれて増える。はじめに $${a}$ こあるとき、$x$ 時間後の数を $y$ ことする。` },
];
interface DblP {
  k: 'dbl';
  s: (typeof DBL)[number];
  a: number;
  n: number;
}
function solveDbl(p: DblP): KitSolution {
  const { s, a, n } = p,
    b = steps(),
    val = (x: number): number => a * 2 ** x;
  const m = Math.min(5, Math.max(4, n)),
    xs = Array.from({ length: m + 1 }, (_, i) => i);
  const F = new FuncFig({ xs, ys: xs.map(val), top: HOP, bottom: HOP, h: 262 });
  const ans = val(n),
    pw = (k: number): string => (a === 1 ? `2^${k > 9 ? `{${k}}` : k}` : `${a}×2^${k > 9 ? `{${k}}` : k}`);
  b.start(say(`はじめ（$x=0$）は $${a}$ ${s.yu}`), { label: 'はじめの数', goal: `${s.x}が1増えると、どうなるかを考える`, desc: `1${s.xu}ごとに、数が2倍になる`, fig: F.scene({ y: [0], mark: Object.fromEntries(xs.slice(1).map((i) => [i, '？'])), alt: `x が 0 のとき y は ${a}` }) });
  b.group({ label: '表をつくる', goal: '1つ前の数を、2倍していく', desc: `$${xs.map((x) => val(x)).join(', ')}$ と増える`, quiz: chooseVal('$x=3$ のとき、$y$ の値は？', `$${val(3)}$`, [[`$${a + 6}$`, '2ずつたすのではなく、2倍にするよ'], [`$${a * 6}$`, '$2×3$ ではなく、2を3回かけるよ'], [`$${val(2)}$`, 'もう1回、2倍しよう'], [`$${a * 9}$`, 'かけるのは、$3$ ではなく $2$ だよ']]) });
  [1, 2, 3].forEach((x) => b.step(eq('y', `${val(x - 1)}×2=#c{${val(x)}}`), { label: `x＝${x} のとき`, desc: `1つ前の $${val(x - 1)}$ を2倍する`, fig: F.scene({ y: xs.slice(0, x + 1), mark: Object.fromEntries(xs.slice(x + 1).map((i) => [i, '？'])), pick: { [x]: 'b' }, hops: hopsAll('y', x + 1, '×2'), alt: `x が ${x} のとき y は ${val(x)}` }), fresh: true, ...(x === 1 ? { why: why('なぜ、「たす2」ではないの？', s.v === 'fold' ? '折ると、いま重なっている紙が**ぜんぶ二重**になる。だから、2枚増えるのではなく、2倍になる。' : 'いまある細胞が、**ぜんぶ2つに分かれる**。だから、2こ増えるのではなく、2倍になる。', [{ lines: [calc0(`${a}" → "${val(1)}" → "${val(2)}" → "${val(3)}`)], note: `増えた数は $${val(1) - val(0)}$、$${val(2) - val(1)}$、$${val(3) - val(2)}$。増え方も、2倍になっていく` }]) } : {}) }));
  b.add(say('はじめはゆっくり、あとから**急に**増える'), {
    label: 'グラフで見る',
    goal: '表の点をならべて、増え方を見る',
    desc: '$x$ が1増えるたびに、高さが2倍になる',
    fig: F.scene({ y: 'all', hops: hopsAll('y', m + 1, '×2'), alt: '点が、急に高くなっていくグラフ' }),
    fresh: true,
    why: why('y＝ax² とは、ちがうの？', '**ちがう**。$y=ax^2$ は「$x$ が2倍なら $y$ は4倍」。こちらは「$x$ が**1増える**たびに $y$ が2倍」。', [{ lines: [ctr(`x^2"："1", "4", "9", "16", "25", "36`), ctr(`2^x"："2", "4", "8", "16", "32", "64`)], note: '$x=1$ から $6$ まで。はじめは似ていても、あとは倍々のほうが、ずっと速く増える' }], '$2^3$ は $2×2×2$。$3^2=3×3$ と、まちがえないようにしよう。'),
    quiz: choose('この増え方は、$y=ax^2$ といえる？', 'いえない', [['いえる', '$x$ が $1$ から $2$ へ2倍になったとき、$y$ は4倍になっているかな']]),
  });
  b.add([ctr(`"2を "${n}" 回かける"`), eq('y', `${pw(n)}=#c{${W(ans)}}`)], {
    label: `x＝${n} のとき`,
    goal: `2を何回かけるかを考えて、計算する`,
    desc: `$${n}$ ${s.xu}だから、2を $${n}$ 回かける`,
    fresh: true,
    quiz: chooseVal(`$x=${n}$ のとき、$y$ の値は？`, `$${W(ans)}$`, [[`$${W(a * 2 * n)}$`, '$2×$ ではなく、2を**くり返しかける**よ'], [`$${W(val(n - 1))}$`, 'もう1回、2倍しよう'], [`$${W(a * n * n)}$`, `$${n}^2$ ではなく、2を $${n}$ 回かけるよ`], [`$${W(val(n + 1))}$`, '2をかける回数が、1回多いよ']]),
  });
  return b.done({ answer: `$${W(ans)}$ ${s.yu}。$y=ax^2$ とは**いえない**`, check: `反対に、$${W(ans)}$ を2で $${n}$ 回わると、はじめの $${a}$ にもどる。`, doneGoal: '倍々に増えるようすが分かった！' });
}
export const dblMod: Mod<DblP> = {
  kind: {
    k: 'dbl',
    name: '倍々に増える',
    group: 'いろいろな関数',
    sub: '紙を折る・細胞が分かれる',
    form: '{a}\nはじめの数 {0}\n{1} 回（時間）のとき',
    f: [F1('はじめの数'), F1('回数（時間）')],
    o: [{ name: '場面', items: DBL.map(({ v, t }) => ({ v, t })) }],
    ex: [vals('dbl', [1, 6], ['fold']), vals('dbl', [3, 5], ['cell']), vals('dbl', [1, 10], ['cell'])],
  },
  read: (v) => {
    const s = DBL.find((x) => x.v === rOpt(v, 0, DBL.map((z) => z.v)))!,
      a = rInt(v.f[0], 'はじめの数', { pos: true, max: 100 }),
      n = rInt(v.f[1], '回数（時間）', { min: 1, max: 15 });
    return { k: 'dbl', s, a, n };
  },
  text: (p) => `${p.s.t}（はじめ ${p.a}${p.s.yu}）${p.n}${p.s.xu}のとき`,
  ask: (p) => ({ text: `${p.s.ask(p.a)}$${p.n}$ ${p.s.v === 'fold' ? '回折った' : '時間後の'}ときの $y$ の値を求めよう。また、$y$ の増え方は $y=ax^2$ といえるか。`.replace('時間後のとき', '時間後') }),
  start: () => '2倍ずつ増えるようすを調べる',
  solve: solveDbl,
};
