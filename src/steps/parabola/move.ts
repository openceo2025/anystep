/* 利用：速さ。
 *   avg  … 平均の速さ（変化の割合と同じもの）
 *   avg2 … 2つの区間の、平均の速さをくらべる
 *   brk  … 制動距離（速さの2乗に比例）。距離から速さも
 *   stop … 停止距離＝空走距離（比例）＋制動距離（2乗に比例） */
import { Q, qadd, qdiv, qeq, qmul, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { at, boxAt, paper } from '../../figure/chart.ts';
import { walker } from '../../figure/story.ts';
import { seg, txt, type El, type Scene } from '../../figure/scene.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { say } from '../../kit/line.ts';
import type { Why } from '../../kit/theme.ts';
import { chooseVal } from '../../kit/value.ts';
import { rNum, rOpt, vals } from '../../kit/vals.ts';
import { fixed, nMx, qnum } from '../../math/num.ts';
import { alt, altSq, calc0, checkSize, ctr, decOf, eq, noPen, num, okNum, rSq, rootMx, sqMx, sqPen, subLine, tilesFig, whyShort, yAt, type Mod, type Sq } from './core.ts';
import { MoveFig, type MoveKind } from './movefig.ts';
import { over } from './rate.ts';

/* ---- 平均の速さ（avg・avg2） ---- */

const SCENES: { v: MoveKind; t: string; ask: string; what: string }[] = [
  { v: 'slope', t: '坂を転がる球', ask: '球が坂を転がりはじめてから $x$ 秒間に進む距離を $y$ m とすると、次の関係がある。', what: '球' },
  { v: 'fall', t: '落ちる物', ask: '物が落ちはじめてから $x$ 秒間に落ちる距離を $y$ m とすると、次の関係がある。', what: '物' },
  { v: 'car', t: '走りだした電車', ask: '電車が駅を出てから $x$ 秒間に進む距離を $y$ m とすると、次の関係がある。', what: '電車' },
];
interface AvgP {
  k: 'avg' | 'avg2';
  s: (typeof SCENES)[number];
  q: Sq;
  x1: Rat;
  x2: Rat;
  x3?: Rat;
  x4?: Rat;
}
const SPEED = '（進んだ距離）÷（かかった時間）';
function chordEls(F: MoveFig, p: number, r: number, st: boolean, id: string = 'c'): El[] {
  const f = F.f;
  return [...(st ? [seg(`${id}x`, [p, f(p)], [r, f(p)], { pen: 'b', w: 2.4, ends: '>' }), seg(`${id}y`, [r, f(p)], [r, f(r)], { pen: 'c', w: 2.4, ends: '>' })] : []), seg(`${id}l`, [p, f(p)], [r, f(r)], { pen: 'd', w: 3 })];
}
/** 矢印のそばの数（時間と距離）。三角形の中や、横の矢印の下に、入るだけの広さがあるときだけ書く */
function sizeEls(F: MoveFig, p: number, r: number, dx: string, dy: string): El[] {
  const { kx, ky } = F.B,
    [W, H] = [(r - p) * kx, (F.f(r) - F.f(p)) * ky];
  if (dx.includes('[') || dy.includes('[')) return [];
  return [
    ...(F.f(p) * ky > 17 && W > 26 ? [txt('szx', [(p + r) / 2, F.f(p)], `${dx}"秒"`, { dy: 11, size: 13, pen: 'b', bold: true, box: true })] : []),
    ...(W > 62 && H > 56 ? [txt('szy', [r, F.f(p) + (F.f(r) - F.f(p)) * 0.27], `${dy}'m'`, { dx: -7, anchor: 'r', size: 13, pen: 'c', bold: true })] : []),
  ];
}
const whyAvg = (F: MoveFig, p: number, r: number, v1: string, v2: string): Why =>
  why('変化の割合と、同じものなの？', '**同じ**。たての増加量が「進んだ距離」、横の増加量が「かかった時間」。だから、わり算の答えは**平均の速さ**になる。', [{ play: [F.scene({ marks: [{ x: p, v: v1 }, { x: r, v: v2 }] }, '2つの時刻の場所と、グラフの2点'), F.scene({ marks: [{ x: p, v: v1 }, { x: r, v: v2 }], on: chordEls(F, p, r, true) }, '横は時間、たては距離。2点を結ぶ直線の傾きが平均の速さ')], note: 'だいだいが時間、緑が距離、紫の直線の傾きが平均の速さ' }], '「平均」とつくのは、とちゅうで速さが変わりつづけるから。その間を、同じ速さで進んだと考えたときの速さだよ。');
function solveAvg(p: AvgP): ReturnType<Mod<AvgP>['solve']> {
  const { q, x1, x2, s } = p,
    N = num(q.dec),
    b = steps(),
    two = p.k === 'avg2';
  const last = two ? p.x4! : x2;
  const F = new MoveFig(q, s.v, qnum(last));
  const S = (x: Rat): string => `${N(x)}"秒後"`;
  const res = (a: Rat, c: Rat): { y1: Rat; y2: Rat; dx: Rat; dy: Rat; v: Rat } => { const y1 = yAt(q, a), y2 = yAt(q, c), dx = qsub(c, a), dy = qsub(y2, y1); return { y1, y2, dx, dy, v: qdiv(dy, dx) }; };
  const A = res(x1, x2);
  const [p1, p2] = [qnum(x1), qnum(x2)];
  const m12 = [{ x: p1, v: S(x1) }, { x: p2, v: S(x2) }];
  b.start(eq('y', sqPen(q)), { label: '分かっている式', goal: two ? '2つの区間の、平均の速さをくらべる' : '平均の速さを求める', desc: `$x$ は時間（秒）、$y$ は進んだ距離（m）。だんだん速くなる`, fig: F.scene({ now: qnum(last), ghosts: true, curve: 'thin' }, `${s.t}の、時間ごとの場所と、グラフ`), tween: (t) => F.scene({ now: qnum(last) * t, curve: 'thin' }, '物とグラフの点が、同時に動く'), ms: 1800 });
  b.add(ctr(`"（平均の速さ）"=["進んだ距離"/"かかった時間"]`), {
    label: '求め方を決める',
    goal: '速さは、何を何でわるかを決める',
    desc: `使うのは、$${N(x1)}$ 秒後から $${N(x2)}$ 秒後までの**間だけ**の距離と時間`,
    fig: F.scene({ marks: m12, curve: 'thin' }, `${alt(N(x1))}秒後と ${alt(N(x2))}秒後の場所`),
    fresh: true,
    why: whyAvg(F, p1, p2, S(x1), S(x2)),
    quiz: choose('平均の速さは、どう求める？', SPEED, [['（かかった時間）÷（進んだ距離）', '1秒あたりの距離だから、何でわればいいかな'], ['（はじめの速さ＋あとの速さ）÷2', '速さどうしではなく、**進んだ距離**から考えよう'], ['（あとの時刻の $y$）÷（あとの時刻の $x$）', '求めたいのは、その**間**だけの速さだよ']]),
  });
  const oneSec = (R: typeof A, a: Rat, c: Rat, part: string): void => {
    const [u, w] = [qnum(a), qnum(c)],
      mk = [{ x: u, v: S(a) }, { x: w, v: S(c) }];
    b.group({ label: `${part}進んだ距離`, goal: `$${N(a)}$ 秒後から $${N(c)}$ 秒後までに進んだ距離を求める`, desc: `$#c{${N(R.y2)}}-#c{${N(R.y1)}}=${N(R.dy)}$ で、$#c{${N(R.dy)}}$ m`, quiz: chooseVal(`$${N(a)}$ 秒後から $${N(c)}$ 秒後までに進んだ距離は？`, `$${N(R.dy)}'m'$`, [[`$${N(R.y2)}'m'$`, 'それは、はじめ（0秒）からの距離だよ。区間のはじめまでの分をひこう'], [`$${N(yAt(q, R.dx))}'m'$`, 'だんだん速くなるので、同じ時間でも、はじめと、あとでは進む距離がちがうよ'], [`$${N(qadd(R.y1, R.y2))}'m'$`, '2つの距離は、たすのではなく、ひくよ'], [`$${N(qmul(q.a, R.dx))}'m'$`, '$x$ を2乗してから、計算しよう']]) });
    b.step(eq('y', a.n ? subLine(q, a) : '#c{0}'), { label: `${alt(N(a))}秒後までの距離`, desc: a.n ? `はじめから $#c{${N(R.y1)}}$ m 進んでいる` : '出発したばかりで、まだ進んでいない', fresh: true });
    b.step(eq('y', subLine(q, c)), { label: `${alt(N(c))}秒後までの距離`, desc: `はじめから $#c{${N(R.y2)}}$ m 進んでいる`, fresh: true });
    b.step(calc0(`#c{${N(R.y2)}-${N(R.y1)}}=#c{${N(R.dy)}}`), { label: '間の距離を出す', desc: `この間に進んだのは $${N(R.dy)}$ m`, fig: F.scene({ marks: mk, on: [...chordEls(F, u, w, true), ...sizeEls(F, u, w, N(R.dx), N(R.dy))] }, `横の矢印が時間 ${alt(N(R.dx))}秒、たての矢印が距離 ${alt(N(R.dy))} m`), fresh: true });
    const ov = over(R.dy, R.dx, q.dec);
    b.add(noPen(ov) === N(R.v) ? calc0(ov) : calc0(`${ov}=#d{${N(R.v)}}`), {
      label: `${part}平均の速さ`,
      goal: '進んだ距離を、かかった時間でわる',
      desc: `かかった時間は $${N(c)}-${N(a)}=#b{${N(R.dx)}}$ 秒。だから、秒速 $#d{${N(R.v)}}$ m`,
      fresh: true,
      why: whyShort(q, a, c),
      quiz: chooseVal(`${part}平均の速さは？`, `秒速 $${N(R.v)}'m'$`, [[`秒速 $${N(R.dy)}'m'$`, 'それは進んだ距離。かかった時間でわろう'], [`秒速 $${N(qdiv(R.y2, c))}'m'$`, 'それは、0秒からの平均だよ。区間だけで考えよう'], [`秒速 $${N(qdiv(R.dy, c))}'m'$`, 'かかった時間は、あとの時刻ではなく、2つの時刻の差だよ'], [`秒速 $${N(qmul(q.a, R.dx))}'m'$`, `$x$ は「ひいた数」ではなく、それぞれを2乗するよ`]]),
    });
  };
  oneSec(A, x1, x2, two ? '1つめの' : '');
  const short = (a: Rat, c: Rat): string => `${qeq(q.a, Q(1)) ? '' : `${N(q.a)}×`}(${N(a)}+${N(c)})`;
  if (!two) return b.done({ answer: `秒速 $${N(A.v)}'m'$`, check: `$a(p+q)$ の式でも、$${short(x1, x2)}=${N(A.v)}$。同じ答えになった。`, doneGoal: '平均の速さが分かった！' });
  const [x3, x4] = [p.x3!, p.x4!],
    B = res(x3, x4);
  oneSec(B, x3, x4, '2つめの');
  const same = qeq(A.v, B.v),
    more = qnum(A.v) > qnum(B.v),
    k = more ? qdiv(A.v, B.v) : qdiv(B.v, A.v);
  const big = more ? [x1, x2] : [x3, x4];
  b.add(say(same ? '2つの平均の速さは**同じ**' : `$${N(big[0])}$ 秒後から $${N(big[1])}$ 秒後までのほうが**速い**（$${N(k)}$ 倍）`), {
    label: '2つをくらべる',
    goal: 'どちらの区間が速いかを決める',
    desc: `秒速 $${N(A.v)}$ m と、秒速 $${N(B.v)}$ m`,
    fig: F.scene({ marks: [{ x: p1 }, { x: p2 }, { x: qnum(x3) }, { x: qnum(x4) }], on: [...chordEls(F, p1, p2, false, 'c'), ...chordEls(F, qnum(x3), qnum(x4), false, 'e')] }, '2つの区間の直線の傾きをくらべた図'),
    fresh: true,
    quiz: choose('平均の速さが速いのは？', same ? '同じ' : `$${N(big[0])}$ 秒後から $${N(big[1])}$ 秒後まで`, [[same ? `$${N(x3)}$ 秒後から $${N(x4)}$ 秒後まで` : `$${N(more ? x3 : x1)}$ 秒後から $${N(more ? x4 : x2)}$ 秒後まで`, '2つの秒速を、見くらべよう'], !same && ['同じ', '2つの秒速は、同じ数だったかな']]),
  });
  return b.done({ answer: `秒速 $${N(A.v)}'m'$ と、秒速 $${N(B.v)}'m'$。${same ? '同じ速さ' : `$${N(big[0])}$ 秒後から $${N(big[1])}$ 秒後までのほうが速い`}`, check: `$a(p+q)$ の式でも、$${short(x1, x2)}=${N(A.v)}$、$${short(x3, x4)}=${N(B.v)}$。同じ答えになった。`, doneGoal: '区間によって、平均の速さがちがう！' });
}
const T = (name: string): { name: string; ops: string; keys: ['frac']; size: 's' } => ({ name, ops: '.', keys: ['frac'], size: 's' });
function readTime(...x: Rat[]): void {
  x.forEach((q) => checkSize('時間', q, 1000, 10));
}
export const avgMod: Mod<AvgP> = {
  kind: {
    k: 'avg',
    name: '平均の速さ',
    group: '速さの利用',
    sub: '何秒後から何秒後まで',
    form: '{a}：$y=$ {0}\n{1} 秒後から {2} 秒後まで',
    f: [{ name: '式', keys: ['x', 'sq', 'frac'], ops: '.', size: 'l' }, T('はじめの時間'), T('あとの時間')],
    o: [{ name: '場面', items: SCENES.map(({ v, t }) => ({ v, t })) }],
    ex: [vals('avg', ['2x^2', 1, 3], ['slope']), vals('avg', ['5x^2', 2, 4], ['fall']), vals('avg', ['[1/2]x^2', 0, 6], ['car']), vals('avg', ['4.9x^2', 1, 2], ['fall'])],
    note: '$x$ は秒、$y$ は m',
  },
  read: (v) => readAvg(v, 'avg'),
  text: (p) => `${p.s.t}（${altSq(p.q)}）${alt(nMx(p.x1, p.q.dec))}〜${alt(nMx(p.x2, p.q.dec))}秒の平均の速さ`,
  ask: (p) => ({ text: `${p.s.ask}$${nMx(p.x1, p.q.dec)}$ 秒後から $${nMx(p.x2, p.q.dec)}$ 秒後までの、**平均の速さ**を求めよう。`, lines: [eq('y', sqMx(p.q))] }),
  start: () => '平均の速さを求める',
  solve: solveAvg,
};
function readAvg(v: Parameters<Mod['read']>[0], k: 'avg' | 'avg2'): AvgP {
  const s = SCENES.find((x) => x.v === rOpt(v, 0, SCENES.map((z) => z.v)))!,
    q = rSq(v.f[0]);
  if (q.a.n < 0) throw new UserError('距離は 0 以上なので、x² の前の数は正の数にしてください');
  const xs = v.f.slice(1).map((f, i) => rNum(f, ['はじめの時間', 'あとの時間', '2つめのはじめの時間', '2つめのあとの時間'][i], { min: 0, max: 1000 }));
  readTime(...xs);
  for (let i = 0; i < xs.length; i += 2) if (qnum(xs[i]) >= qnum(xs[i + 1])) throw new UserError('あとの時間は、はじめの時間より大きい数にしてください');
  if (k === 'avg2' && qnum(xs[2]) < qnum(xs[1])) throw new UserError('2つめの区間は、1つめの区間のあとにしてください');
  const ys = xs.map((x) => yAt(q, x));
  okNum(...ys);
  q.dec = decOf(v, q.a, ...xs, ...ys, qmul(q.a, qadd(xs[0], xs[1])), ...(k === 'avg2' ? [qmul(q.a, qadd(xs[2], xs[3]))] : []));
  return { k, s, q, x1: xs[0], x2: xs[1], ...(k === 'avg2' ? { x3: xs[2], x4: xs[3] } : {}) };
}
export const avg2Mod: Mod<AvgP> = {
  kind: {
    k: 'avg2',
    name: '区間をくらべる',
    group: '速さの利用',
    sub: '2つの区間の平均の速さ',
    form: '{a}：$y=$ {0}\n{1} 秒後から {2} 秒後までと、\n{3} 秒後から {4} 秒後まで',
    f: [{ name: '式', keys: ['x', 'sq', 'frac'], ops: '.', size: 'l' }, T('1つめのはじめの時間'), T('1つめのあとの時間'), T('2つめのはじめの時間'), T('2つめのあとの時間')],
    o: [{ name: '場面', items: SCENES.map(({ v, t }) => ({ v, t })) }],
    ex: [vals('avg2', ['2x^2', 0, 2, 2, 4], ['slope']), vals('avg2', ['5x^2', 0, 1, 1, 2], ['fall']), vals('avg2', ['[1/4]x^2', 2, 4, 6, 8], ['car'])],
  },
  read: (v) => readAvg(v, 'avg2'),
  text: (p) => `${p.s.t}（${altSq(p.q)}）2つの区間の平均の速さ`,
  ask: (p) => {
    const N = num(p.q.dec);
    return { text: `${p.s.ask}$${N(p.x1)}$ 秒後から $${N(p.x2)}$ 秒後までと、$${N(p.x3!)}$ 秒後から $${N(p.x4!)}$ 秒後までの、平均の速さをくらべよう。`, lines: [eq('y', sqMx(p.q))] };
  },
  start: () => '2つの区間の、平均の速さをくらべる',
  solve: solveAvg,
};

/* ---- 制動距離（brk）・停止距離（stop） ---- */

const km = (s: string): string => `時速 $${s}'km'$`;
/** 速さと距離の帯。上がはじめの速さ、下が求める速さ */
function brakeFig(rows: { name: string; free?: [number, string]; brake?: [number, string]; q?: boolean }[], a: string, max: number, k?: string): Scene {
  const X = 74,
    W = 236;
  const els: El[] = [];
  rows.forEach((r, i) => {
    const Y = 30 + i * 76;
    els.push(...walker(`car${i}`, 34, Y + 24, { by: 'car', pen: i ? 'a' : 'b' }), txt(`nm${i}`, at(36, Y - 20), r.name, { size: 13, bold: true, pen: i ? 'a' : 'b' }));
    els.push(seg(`rd${i}`, at(8, Y + 26), at(318, Y + 26), { pen: 'g', w: 1.6 }));
    let x = X;
    if (r.free) {
      const w = Math.max(3, (r.free[0] / max) * W);
      els.push(boxAt(`f${i}`, x, Y + 2, w, 20, { pen: 'b', fill: 0.22, w: 1.6 }), txt(`ft${i}`, at(x + w / 2, w < 46 ? Y - 8 : Y + 12), r.free[1], { size: 12.5, pen: 'b' }));
      x += w;
    }
    if (r.brake) {
      const w = Math.max(3, (r.brake[0] / max) * W);
      els.push(boxAt(`b${i}`, x, Y + 2, w, 20, { pen: 'c', fill: 0.26, w: 1.6 }), txt(`bt${i}`, w < 46 ? at(Math.min(300, x + w + 4), Y + 12) : at(x + w / 2, Y + 12), r.brake[1], { size: 12.5, pen: 'c', bold: true, anchor: w < 46 ? 'l' : 'c' }));
      x += w;
    }
    if (r.q) els.push(txt(`q${i}`, at(X + 14, Y + 12), '？', { size: 17, bold: true, pen: 'c' }));
  });
  if (k) els.push(txt('k', at(196, 78), k, { size: 14, bold: true, pen: 'd' }));
  return paper(els, 142, a);
}
interface BrkP {
  k: 'brk';
  v0: Rat;
  d0: Rat;
  want: 'd' | 'v';
  w: Rat;
  dec: boolean;
}
const whyBrake = (k: Rat, dec: boolean): Why =>
  why('なぜ、距離は2倍ではないの？', `制動距離は、速さの**2乗**に比例する。速さが $${nMx(k, dec)}$ 倍なら、距離は $${nMx(k, dec).includes('[') ? `(${nMx(k, dec)})` : nMx(k, dec)}^2=${nMx(qmul(k, k), dec)}$ 倍。`, [{ play: [tilesFig(1), tilesFig(2), tilesFig(3)], note: '辺が2倍の正方形に、もとの正方形が4こ入るのと同じ。速さが2倍なら距離は4倍、3倍なら9倍' }], '「速さが2倍なら、止まるまでの距離も2倍」と思うまちがいが多い。だから、スピードの出しすぎはあぶないんだよ。');
function solveBrk(p: BrkP): ReturnType<Mod<BrkP>['solve']> {
  const { v0, d0, w, dec } = p,
    N = num(dec),
    b = steps(),
    toD = p.want === 'd';
  if (toD) {
    const k = qdiv(w, v0),
      k2 = qmul(k, k),
      d = qmul(d0, k2),
      max = Math.max(qnum(d), qnum(d0)) * 1.12;
    const r0 = { name: `"時速"${N(v0)}'km'`, brake: [qnum(d0), `${N(d0)}'m'`] as [number, string] },
      n1 = `"時速"${N(w)}'km'`;
    b.start(ctr(`"時速 "#b{${N(v0)}}'km'" で "#c{${N(d0)}}'m'`), { label: '分かっていること', goal: `${km(N(w))} のときの、制動距離を求める`, desc: '**制動距離**は、ブレーキがきき始めてから、止まるまでに進む距離', fig: brakeFig([r0, { name: n1, q: true }], `時速${alt(N(v0))} km の制動距離は ${alt(N(d0))} m。時速${alt(N(w))} km はまだ分からない`, max) });
    b.add(ctr(`${N(w)}÷${N(v0)}=#b{${N(k)}}`), { label: '速さが何倍かを見る', goal: '速さが、何倍になったかを求める', desc: `速さは $#b{${N(k)}}$ 倍`, fresh: true, why: why('なぜ、「何倍か」を調べるの？', '2乗に比例するときは、**何倍になったか**だけで答えが出せる。$a$ を求めなくてよい。', [{ lines: [ctr('"速さが 2倍 → 距離は 4倍"'), ctr('"速さが 3倍 → 距離は 9倍"')], note: '倍の数を2乗すると、距離の倍になる' }], '$y=ax^2$ とおいて $a$ を求めても、同じ答えになるよ。'), quiz: chooseVal('速さは、何倍？', `$${N(k)}$ 倍`, [[`$${N(qdiv(v0, w))}$ 倍`, 'もとにするのは、はじめの速さだよ'], qnum(w) > qnum(v0) && [`$${N(qsub(w, v0))}$ 倍`, 'ひくのではなく、わると「何倍」が分かるよ'], [`$${N(qadd(k, Q(1)))}$ 倍`, 'もう一度、わり算をしてみよう']]) });
    b.add(ctr(`${N(k).includes('[') ? `(${N(k)})` : N(k)}^2=#c{${N(k2)}}`), { label: '距離が何倍かを決める', goal: '「2乗に比例」から、距離が何倍かを考える', desc: `速さが $${N(k)}$ 倍だから、制動距離は $#c{${N(k2)}}$ 倍`, fig: brakeFig([r0, { name: n1, q: true }], `距離は ${alt(N(k2))} 倍になる`, max, `"速さ "${N(k)}"倍 → 距離 "${N(k2)}"倍"`), fresh: true, why: whyBrake(k, dec), quiz: chooseVal('制動距離は、何倍になる？', `$${N(k2)}$ 倍`, [[`$${N(k)}$ 倍`, 'それは「比例」のとき。制動距離は、速さの2乗に比例するよ'], [`$${N(qmul(k, Q(2)))}$ 倍`, '2倍するのではなく、2乗するよ'], [`$${N(qmul(k, k2))}$ 倍`, 'かけ合わせるのは、2回だよ']]) });
    b.add(ctr(`${N(d0)}×${N(k2)}=#c{${N(d)}}`), { label: '制動距離を求める', goal: 'もとの距離に、倍をかける', desc: `${km(N(w))} のとき、$#c{${N(d)}}$ m 進んでから止まる`, fig: brakeFig([r0, { name: n1, brake: [qnum(d), `${N(d)}'m'`] }], `時速${alt(N(w))} km の制動距離は ${alt(N(d))} m`, max, `"速さ "${N(k)}"倍 → 距離 "${N(k2)}"倍"`), fresh: true, quiz: chooseVal('制動距離は、何 m？', `$${N(d)}'m'$`, [[`$${N(qmul(d0, k))}'m'$`, '距離も同じ倍になる、と考えていないかな'], [`$${N(qadd(d0, k2))}'m'$`, '「何倍」だから、かけ算だよ'], [`$${N(qmul(d0, qmul(k, Q(2))))}'m'$`, '2乗は、2をかけることではないよ']]) });
    const a = qdiv(d0, qmul(v0, v0));
    return b.done({ answer: `$${N(d)}'m'$`, check: `$y=ax^2$ とおくと、$a=${N(d0)}÷${N(v0)}^2=${nMx(a)}$。$x=${N(w)}$ を入れても $y=${N(d)}$ になる。`, doneGoal: '制動距離が分かった！' });
  }
  const r = qdiv(w, d0),
    s = rootMx(r, dec),
    ansSq = qmul(r, qmul(v0, v0)),
    ans = rootMx(ansSq, dec),
    exact = !ans.includes('√'),
    max = Math.max(qnum(w), qnum(d0)) * 1.12;
  const r0 = { name: `"時速"${N(v0)}'km'`, brake: [qnum(d0), `${N(d0)}'m'`] as [number, string] };
  const near = fixed(Math.round(Math.sqrt(qnum(ansSq)) * 1e6) / 1e6, 1);
  b.start(ctr(`"時速 "#b{${N(v0)}}'km'" で "#c{${N(d0)}}'m'`), { label: '分かっていること', goal: `制動距離が $${N(w)}$ m になる速さを求める`, desc: '**制動距離**は、ブレーキがきき始めてから、止まるまでに進む距離', fig: brakeFig([r0, { name: '"時速 ？"', brake: [qnum(w), `${N(w)}'m'`] }], `時速${alt(N(v0))} km の制動距離は ${alt(N(d0))} m。${alt(N(w))} m のときの速さは分からない`, max) });
  b.add(ctr(`${N(w)}÷${N(d0)}=#c{${N(r)}}`), { label: '距離が何倍かを見る', goal: '制動距離が、何倍になったかを求める', desc: `距離は $#c{${N(r)}}$ 倍`, fresh: true, why: why('なぜ、「何倍か」を調べるの？', '2乗に比例するときは、**何倍になったか**だけで答えが出せる。$a$ を求めなくてよい。', [{ lines: [ctr('"速さが 2倍 → 距離は 4倍"'), ctr('"速さが 3倍 → 距離は 9倍"')], note: '倍の数を2乗すると、距離の倍になる' }], '$y=ax^2$ とおいて $a$ を求めても、同じ答えになるよ。'), quiz: chooseVal('制動距離は、何倍？', `$${N(r)}$ 倍`, [[`$${N(qdiv(d0, w))}$ 倍`, 'もとにするのは、はじめの距離だよ'], qnum(w) > qnum(d0) && [`$${N(qsub(w, d0))}$ 倍`, 'ひくのではなく、わると「何倍」が分かるよ'], [`$${N(qadd(r, Q(1)))}$ 倍`, 'もう一度、わり算をしてみよう']]) });
  b.add(ctr(`"（速さの倍）"^2=${N(r)}" → "#b{${s}}"倍"`), { label: '速さが何倍かを決める', goal: '2乗して、その倍になる数を考える', desc: `2乗して $${N(r)}$ になる正の数は $#b{${s}}$。だから、速さは $#b{${s}}$ 倍`, fig: brakeFig([r0, { name: '"時速 ？"', brake: [qnum(w), `${N(w)}'m'`] }], '距離の倍から、速さの倍を考える', max, `"距離 "${N(r)}"倍 → 速さ "${s}"倍"`), fresh: true, why: whyBrake(exact ? Q(Math.round(Math.sqrt(qnum(r)) * r.d), r.d) : Q(2), dec), quiz: chooseVal('速さは、何倍？', `$${s}$ 倍`, [[`$${N(r)}$ 倍`, 'それは距離の倍。速さは、2乗する前の数だよ'], [`$${N(qdiv(r, Q(2)))}$ 倍`, '2でわるのではなく、「2乗すると何になるか」を考えよう'], [`$${N(qmul(r, r))}$ 倍`, '2乗するのは、速さの倍のほうだよ']]) });
  b.add(ctr(`${N(v0)}×${s}=#b{${ans}}`), { label: '速さを求める', goal: 'もとの速さに、倍をかける', desc: `制動距離が $${N(w)}$ m になるのは、時速 $#b{${ans}}$ km${exact ? '' : `（およそ $${near}$ km）`}`, fig: brakeFig([r0, { name: exact ? `"時速"${ans}'km'` : `"約"${near}'km'`, brake: [qnum(w), `${N(w)}'m'`] }], `時速 ${alt(ans)} km`, max, `"距離 "${N(r)}"倍 → 速さ "${s}"倍"`), fresh: true });
  return b.done({ answer: `時速 $${ans}'km'$${exact ? '' : `（およそ $${near}'km'$）`}`, check: `速さを $${s}$ 倍にすると、制動距離は $${s.length > 1 ? `(${s})` : s}^2=${N(r)}$ 倍。$${N(d0)}×${N(r)}=${N(w)}$ で合っている。`, doneGoal: '距離から、速さが分かった！' });
}
export const brkMod: Mod<BrkP> = {
  kind: {
    k: 'brk',
    name: '制動距離',
    group: '速さの利用',
    sub: 'ブレーキをかけてからの距離',
    form: '時速 {0} km で {1} m\n{a} {2} のときの、もう一方の値',
    f: [T('はじめの速さ'), T('はじめの制動距離'), T('もう1つの値')],
    o: [{ name: '入れる値', items: [{ v: 'd', t: '時速（km）＝' }, { v: 'v', t: '距離（m）＝' }] }],
    ex: [vals('brk', [30, 5, 60], ['d']), vals('brk', [40, 10, 90], ['v']), vals('brk', [40, 8, 100], ['d']), vals('brk', [50, 14, 28], ['v'])],
    note: '制動距離は、速さの2乗に比例する',
  },
  read: (v) => {
    const v0 = rNum(v.f[0], 'はじめの速さ', { pos: true, max: 300 }),
      d0 = rNum(v.f[1], 'はじめの制動距離', { pos: true, max: 1000 }),
      want = rOpt(v, 0, ['d', 'v']),
      w = rNum(v.f[2], 'もう1つの値', { pos: true, max: want === 'd' ? 300 : 5000 });
    if (qeq(w, want === 'd' ? v0 : d0)) throw new UserError('もう1つの値が、はじめの値と同じです。ちがう数にしてください');
    const r = want === 'd' ? qdiv(w, v0) : qdiv(w, d0);
    if (r.d > 40 || r.n > 400) throw new UserError('何倍かを表す数が、大きすぎるか、こまかい分数になります。もう少し、きりのよい数にしてください');
    const all = want === 'd' ? [v0, d0, w, r, qmul(r, r), qmul(d0, qmul(r, r))] : [v0, d0, w, r];
    okNum(...all);
    return { k: 'brk', v0, d0, want, w, dec: all.every((q) => q.d === 1 || [2, 4, 5, 10, 20, 25, 100].includes(q.d)) };
  },
  text: (p) => `制動距離（時速${alt(nMx(p.v0, p.dec))}kmで${alt(nMx(p.d0, p.dec))}m）${p.want === 'd' ? `時速${alt(nMx(p.w, p.dec))}km` : `${alt(nMx(p.w, p.dec))}m`} のとき`,
  ask: (p) => ({ text: `自動車の制動距離は、速さの**2乗に比例**する。時速 $${nMx(p.v0, p.dec)}'km'$ のときの制動距離が $${nMx(p.d0, p.dec)}'m'$ である自動車がある。${p.want === 'd' ? `時速 $${nMx(p.w, p.dec)}'km'$ のときの制動距離は、何 m か。` : `制動距離が $${nMx(p.w, p.dec)}'m'$ になるのは、時速何 km のときか。`}` }),
  start: (p) => (p.want === 'd' ? '制動距離を求める' : '速さを求める'),
  solve: solveBrk,
};
interface StopP {
  k: 'stop';
  v0: Rat;
  f0: Rat;
  d0: Rat;
  w: Rat;
  dec: boolean;
}
function solveStop(p: StopP): ReturnType<Mod<StopP>['solve']> {
  const { v0, f0, d0, w, dec } = p,
    N = num(dec),
    b = steps(),
    k = qdiv(w, v0),
    k2 = qmul(k, k),
    f = qmul(f0, k),
    d = qmul(d0, k2),
    sum = qadd(f, d),
    max = Math.max(qnum(sum), qnum(f0) + qnum(d0)) * 1.06;
  const K = N(k).includes('[') ? `(${N(k)})` : N(k);
  const r0 = { name: `"時速"${N(v0)}'km'`, free: [qnum(f0), `${N(f0)}'m'`] as [number, string], brake: [qnum(d0), `${N(d0)}'m'`] as [number, string] },
    n1 = `"時速"${N(w)}'km'`;
  b.start(ctr(`"空走 "#b{${N(f0)}}'m'"、 制動 "#c{${N(d0)}}'m'`), { label: '分かっていること', goal: '停止距離が、何の和かを考える', desc: 'だいだいが空走距離（ブレーキをふむまで）、緑が制動距離（ブレーキがきいてから）', fig: brakeFig([r0, { name: n1, q: true }], `時速${alt(N(v0))} km では、空走距離 ${alt(N(f0))} m と制動距離 ${alt(N(d0))} m`, max) });
  b.add(ctr('"（停止距離）"=#b{"（空走距離）"}+#c{"（制動距離）"}'), { label: '停止距離のしくみ', goal: '2つの距離に分けて考える', desc: '空走距離は速さに**比例**、制動距離は速さの**2乗に比例**する', fresh: true, why: why('空走距離って、何？', '「あぶない」と思ってから、ブレーキがきき始めるまでの間も、車は**同じ速さで進んでいる**。その距離が空走距離。', [{ fig: brakeFig([r0], '空走距離と制動距離の帯', (qnum(f0) + qnum(d0)) * 1.1), note: '同じ時間だけ進むので、速さが2倍なら、空走距離も2倍になる' }], '空走距離をたし忘れるまちがいが多いよ。'), quiz: choose('停止距離は、どう求める？', '空走距離と制動距離をたす', [['制動距離だけを答える', 'ブレーキがきき始めるまでにも、車は進んでいるよ'], ['制動距離から空走距離をひく', '止まるまでに進んだ距離の、ぜんぶだよ']]) });
  b.add(ctr(`${N(w)}÷${N(v0)}=${N(k)}`), { label: '速さが何倍かを見る', goal: '速さが、何倍になったかを求める', desc: `速さは $${N(k)}$ 倍`, fresh: true, why: why('なぜ、「何倍か」を調べるの？', '2乗に比例するときは、**何倍になったか**だけで答えが出せる。$a$ を求めなくてよい。', [{ lines: [ctr('"速さが 2倍 → 距離は 4倍"'), ctr('"速さが 3倍 → 距離は 9倍"')], note: '倍の数を2乗すると、距離の倍になる' }], '$y=ax^2$ とおいて $a$ を求めても、同じ答えになるよ。') });
  b.add(ctr(`${N(f0)}×${N(k)}=#b{${N(f)}}`), { label: '空走距離を求める', goal: '速さに比例する距離を求める', desc: `比例だから、同じ $${N(k)}$ 倍で $#b{${N(f)}}$ m`, fig: brakeFig([r0, { name: n1, free: [qnum(f), `${N(f)}'m'`] }], `空走距離は ${alt(N(f))} m`, max), fresh: true, quiz: chooseVal(`時速 $${N(w)}$ km の空走距離は？`, `$${N(f)}'m'$`, [[`$${N(qmul(f0, k2))}'m'$`, '空走距離は、速さの2乗ではなく、速さに比例するよ'], [`$${N(f0)}'m'$`, '速さが変わると、空走距離も変わるよ'], [`$${N(qadd(f0, k))}'m'$`, '「何倍」だから、かけ算だよ']]) });
  b.add(ctr(`${N(d0)}×${K}^2=#c{${N(d)}}`), { label: '制動距離を求める', goal: '速さの2乗に比例する距離を求める', desc: `2乗に比例だから、$${K}^2=${N(k2)}$ 倍で $#c{${N(d)}}$ m`, fig: brakeFig([r0, { name: n1, free: [qnum(f), `${N(f)}'m'`], brake: [qnum(d), `${N(d)}'m'`] }], `制動距離は ${alt(N(d))} m`, max), fresh: true, why: whyBrake(k, dec), quiz: chooseVal(`時速 $${N(w)}$ km の制動距離は？`, `$${N(d)}'m'$`, [[`$${N(qmul(d0, k))}'m'$`, '制動距離は、速さの**2乗**に比例するよ'], [`$${N(qmul(d0, qmul(k, Q(2))))}'m'$`, '2乗は、2をかけることではないよ'], [`$${N(d0)}'m'$`, '速さが変わると、制動距離も変わるよ']]) });
  b.add(ctr(`#b{${N(f)}}+#c{${N(d)}}=${N(sum)}`), { label: '2つをたす', goal: '空走距離と制動距離をたして、停止距離を出す', desc: `止まるまでに、ぜんぶで $${N(sum)}$ m 進む`, fresh: true, fig: brakeFig([r0, { name: n1, free: [qnum(f), `${N(f)}'m'`], brake: [qnum(d), `${N(d)}'m'`] }], `停止距離は ${alt(N(sum))} m`, max, `"停止距離 "${N(sum)}'m'`) });
  return b.done({ answer: `$${N(sum)}'m'$`, check: `時速 $${N(v0)}$ km のときの停止距離は $${N(f0)}+${N(d0)}=${N(qadd(f0, d0))}$ m。速さは $${N(k)}$ 倍なのに、停止距離は $${N(k)}$ 倍より${qnum(k) > 1 ? '長く' : '短く'}なっている。`, doneGoal: '停止距離が分かった！' });
}
export const stopMod: Mod<StopP> = {
  kind: {
    k: 'stop',
    name: '停止距離',
    group: '速さの利用',
    sub: '空走距離と制動距離の和',
    form: '時速 {0} km で\n空走距離 {1} m、制動距離 {2} m\n時速 {3} km の停止距離',
    f: [T('はじめの速さ'), T('空走距離'), T('制動距離'), T('求める速さ')],
    ex: [vals('stop', [30, 6, 5, 60]), vals('stop', [40, 8, 10, 80]), vals('stop', [20, 4, 2, 60])],
    note: '空走距離は速さに比例、制動距離は速さの2乗に比例',
  },
  read: (v) => {
    const [v0, f0, d0, w] = ['はじめの速さ', '空走距離', '制動距離', '求める速さ'].map((n, i) => rNum(v.f[i], n, { pos: true, max: i % 3 ? 1000 : 300 }));
    if (qeq(v0, w)) throw new UserError('2つの速さが同じです。ちがう速さにしてください');
    const k = qdiv(w, v0);
    if (k.d > 20 || qnum(k) > 15) throw new UserError('速さの倍が、大きすぎるか、こまかい分数になります。もう少し、きりのよい数にしてください');
    const all = [v0, f0, d0, w, k, qmul(k, k), qmul(f0, k), qmul(d0, qmul(k, k))];
    okNum(...all);
    return { k: 'stop', v0, f0, d0, w, dec: all.every((q) => q.d === 1 || [2, 4, 5, 10, 20, 25, 100].includes(q.d)) };
  },
  text: (p) => `時速${alt(nMx(p.w, p.dec))}km の停止距離（空走距離＋制動距離）`,
  ask: (p) => ({ text: `ある自動車は、時速 $${nMx(p.v0, p.dec)}'km'$ で走っているとき、空走距離が $${nMx(p.f0, p.dec)}'m'$、制動距離が $${nMx(p.d0, p.dec)}'m'$ である。空走距離は速さに比例し、制動距離は速さの2乗に比例する。時速 $${nMx(p.w, p.dec)}'km'$ のときの**停止距離**は、何 m か。` }),
  start: () => '停止距離を求める',
  solve: solveStop,
};
