/* 動く点と面積。長方形（または直角三角形）の辺 BC の上を、点P が B から C まで動く。
 *   dot   … △ABP の面積 y を x の式で表し、x と y の変域を求める
 *   dotat … 面積が□になるのは何秒後か
 * 左の図の三角形と、右のグラフの点が、同時に動く。だいだい＝BP（変わる）、緑＝AB と面積（y）。 */
import { Q, qdiv, qmul, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { at } from '../../figure/chart.ts';
import { dotp, poly, seg, txt, type Scene } from '../../figure/scene.ts';
import { choose, steps, why, type Builder } from '../../kit/build.ts';
import { ctr, eq } from '../../kit/line.ts';
import type { Kind } from '../../kit/theme.ts';
import { rOpt, vals, type Vals } from '../../kit/vals.ts';
import { chooseVal } from '../../kit/value.ts';
import { Duo, N, num, T, type Mod, type Pic } from './base.ts';
import { rPos } from './places1.ts';
import { ax, solveX } from './prop.ts';

interface Dot {
  k: string;
  h: Rat;
  w: Rat;
  v: Rat;
  tri: boolean;
  q: Rat | null;
}
const CM2 = "'cm'^2";
const num1 = (name: string): Kind['f'][number] => ({ name, ops: '.', size: 's' });

/** 左の図。xt は BP の文字、yt は面積の文字 */
export const dotPic =
  (h: number, w: number, v: number, tri: boolean, lab: { h: string; w: string }): Pic =>
  ({ x, xt, yt }) => {
    const k = Math.min(88 / w, 112 / h),
      /* 細長い形でも、点の名前が重ならないように、いちばん短い長さを決めておく */
      W = Math.max(42, w * k),
      H = Math.max(42, h * k),
      L = 44,
      B = 152,
      p = L + W * Math.min(1, (v * x) / w);
    const A = at(L, B - H),
      Bp = at(L, B),
      C = at(L + W, B),
      D = at(L + W, B - H);
    return [
      poly('fr', tri ? [A, Bp, C] : [A, Bp, C, D], { w: 2, enter: 'none' }),
      poly('ar', [A, Bp, at(p, B)], { pen: 'c', fill: 0.28, w: 1.6 }),
      seg('ab', A, Bp, { pen: 'd', w: 3.4 }),
      seg('bp', Bp, at(p, B), { pen: 'b', w: 5 }),
      dotp('P', at(p, B), { pen: 'e', r: 6 }),
      txt('nA', at(L - 9, B - H - 8), 'A', { size: 14 }),
      txt('nB', at(L - 9, B + 9), 'B', { size: 14 }),
      txt('nC', at(L + W + 10, B + 9), 'C', { size: 14, o: p > L + W - 15 ? 0 : 1 }),
      ...(tri ? [] : [txt('nD', at(L + W + 10, B - H - 8), 'D', { size: 14 })]),
      txt('nP', at(p, B - 14), 'P', { size: 14, pen: 'e', bold: true, box: true }),
      txt('hh', at(L - 5, B - H / 2), lab.h, { size: 13.5, pen: 'd', bold: true, anchor: 'r' }),
      ...(xt ? [txt('xt', at(Math.max(L + 18, (L + p) / 2), B + 18), xt, { size: 13.5, pen: 'b', bold: true })] : []),
      txt('ww', at(L + W / 2, B - H - 14), tri ? `"BC＝"${lab.w}` : lab.w, { size: 13, pen: 'g' }),
      ...(yt ? [txt('yt', at(74, 192), yt, { size: 14.5, pen: 'c', bold: true })] : []),
    ];
  };

const KIND = (k: string, name: string, sub: string, tail: string, more: Kind['f'], ex: Vals[]): Kind => ({
  k,
  name,
  group: '動く点',
  sub,
  form: `{a} で、AB＝{0} cm、BC＝{1} cm。\n点P は B から C まで、辺 BC の上を\n毎秒 {2} cm で動く。\n${tail}`,
  f: [num1('AB の長さ'), num1('BC の長さ'), num1('P の速さ'), ...more],
  o: [{ name: '図形', items: [{ v: 'rect', t: '長方形 ABCD' }, { v: 'tri', t: '∠B＝90° の直角三角形 ABC' }] }],
  ex,
});
const dotK = KIND('dot', '動く点と面積', '三角形の面積の式と変域', 'x 秒後の三角形 ABP の面積 y cm² の\n式と変域は？', [], [vals('dot', [6, 10, 2], ['rect']), vals('dot', [8, 12, 1], ['rect']), vals('dot', [5, 9, 3], ['tri'])]);
const atK = KIND('dotat', '面積が□になる時', '面積から、何秒後かを求める', '三角形 ABP の面積が\n{3} cm² になるのは何秒後？', [num1('三角形の面積')], [vals('dotat', [6, 10, 2, 18], ['rect']), vals('dotat', [8, 12, 1, 28], ['rect']), vals('dotat', [4, 6, 2, 15], ['tri'])]);

const read = (kind: Kind) => (v: Vals): Dot => {
  const [h, w, s] = [0, 1, 2].map((i) => rPos(v, i, kind, { max: 999 }));
  if (qdiv(w, s).d > 100) throw new UserError('P が C に着く時間が、とても細かい分数になります。BC の長さか速さを、きりのよい数にしてください');
  return { k: kind.k, h, w, v: s, tri: rOpt(v, 0, ['rect', 'tri'] as const) === 'tri', q: kind.f.length > 3 ? rPos(v, 3, kind) : null };
};
const story = (p: Dot): string => `AB が $${N(p.h)}$ cm、BC が $${N(p.w)}$ cm の${p.tri ? '、∠B＝90° の直角三角形 ABC' : '長方形 ABCD'} がある。点P は B を出発して、辺 BC の上を C まで、毎秒 $${N(p.v)}$ cm の速さで動く。`;

function solve(p: Dot): ReturnType<Mod<Dot>['solve']> {
  const { h, w, v, q } = p,
    b = steps(),
    a = qdiv(qmul(h, v), Q(2)),
    end = qdiv(w, v),
    top = qmul(a, end),
    E = num(end),
    D = new Duo({ kind: 'prop', a: num(a), mx: E, my: num(top), pic: dotPic(num(h), num(w), num(v), p.tri, { h: N(h).length < 3 ? `${N(h)}'cm'` : N(h), w: `${N(w)}'cm'` }) });
  const bp = ax(v, 'x', false),
    eqs = `y=${ax(a, 'x', false)}`,
    goal = q ? `面積が $${N(q)}$ cm² になる時間を求める` : '面積の式と、変域を求める';
  const sweep = (from: number, to: number, st: Partial<Parameters<Duo['scene']>[0]>, alt: string): { fig: Scene; tween: (t: number) => Scene; ms: number } => ({
    fig: D.scene({ x: to, ...st }, alt),
    tween: (t) => D.scene({ x: from + (to - from) * t, ...st }, alt),
    ms: 2300,
  });
  b.start([ctr('#b{x}" … P が動いた時間（秒）"'), ctr('#c{y}" … △ABP の面積（"\'cm\'^2"）"')], { label: '2つの量を見つける', goal, desc: 'P が動くと、三角形 ABP の形が変わる。変わるものと、変わらないものを見つけよう', fig: D.scene({ x: E * 0.35, curve: 'no', noDot: true }, '辺BCの上の点Pと、三角形ABP') });
  b.add([ctr(`"底辺 "#b{"BP"}" … 変わる"`), ctr(`"高さ "#d{"AB"}"="${N(h)}'cm'" … 変わらない"`)], {
    label: '底辺と高さを決める',
    goal: '三角形 ABP の、底辺と高さを決める',
    desc: 'P が動くと、BP だけがのびる。AB は、いつも同じ長さ',
    fresh: true,
    ...sweep(E * 0.1, E * 0.75, { curve: 'no', noDot: true }, 'Pが動いて、三角形がのびる'),
    quiz: choose('底辺と高さにするのは、どれとどれ？', 'BP と AB', [
      ['BC と AB', 'BC は、長方形の辺。三角形 ABP の辺は、P までだよ'.replace('長方形の辺', p.tri ? 'もとの三角形の辺' : '長方形の辺')],
      ['AP と BP', 'AP と BP は、垂直ではないよ'],
      ['AP と AB', '底辺と高さは、垂直な2つの長さにしよう'],
    ]),
    why: why('なぜ、BPとABをえらぶの？', '底辺と高さは、**垂直な2つの長さ**。∠B＝90° だから、BP と AB が垂直になっている。', [{ play: [0.25, 0.6, 1].map((k) => D.scene({ x: E * k, curve: 'no', noDot: true }, 'Pが右へ動く')), note: 'BP（だいだい）は変わり、AB（紫）は変わらない', ms: 1200 }], 'AP はななめの線なので、底辺や高さには使いにくい。'),
  });
  b.add(eq('#b{"BP"}', `#b{${bp}}`), {
    label: 'BPをxで表す',
    goal: '$x$ 秒間に P が進む長さを、式にする',
    desc: `毎秒 $${N(v)}$ cm だから、$x$ 秒では $${N(v)}×x$ cm`,
    fresh: true,
    fig: D.scene({ x: E * 0.6, curve: 'no', noDot: true, xt: `${bp}'cm'` }, `BPの長さは ${T(bp)} cm`),
    quiz: chooseVal('$x$ 秒後、BP の長さは何 cm？', `$${bp}$`, [[`$[x/${N(v)}]$`, '長さは、速さ×時間だよ'], [`$x+${N(v)}$`, '1秒ごとに同じ長さずつ進むから、かけ算だよ'], [`$${N(w)}-${bp}$`, 'それは、残りの PC の長さだよ']]),
    why: why('なぜ、速さ×時間なの？', `1秒で $${N(v)}$ cm、2秒で $${N(qmul(v, Q(2)))}$ cm、3秒で $${N(qmul(v, Q(3)))}$ cm。**進んだ長さは、時間に比例**する。`, [{ lines: ctr('#b{"BP"}="速さ"×"時間"') }]),
  });
  b.group({
    label: '面積の式をつくる',
    goal: '底辺×高さ×$[1/2]$ に入れて、$y$ を $x$ で表す',
    desc: `$y=[1/2]×${bp}×${N(h)}$ を計算して、$${eqs}$`,
    quiz: chooseVal('$y$ を $x$ の式で表すと？', `$${eqs}$`, [
      [`$y=${ax(qmul(a, Q(2)), 'x', false)}$`, '三角形の面積だから、$[1/2]$ をかけるのをわすれずに'],
      num(v) !== 1 && [`$y=${ax(qdiv(h, Q(2)), 'x', false)}$`, `BP の長さは、$x$ ではなく $${bp}$ だよ`],
      [`$y=${ax(qdiv(qmul(w, v), Q(2)), 'x', false)}$`, `高さは BC ではなく、AB の $${N(h)}$ cm だよ`],
      [`$y=${N(qdiv(qmul(w, h), Q(2)))}$`, 'それは、P が C に着いたときの面積だよ'],
    ]),
  });
  b.step(eq('#c{y}', `[1/2]×#b{${bp}}×#d{${N(h)}}`), { label: '公式に入れる', desc: '底辺×高さ×$[1/2]$', fresh: true });
  b.step(eq('#c{y}', ax(a, '#b{x}')), {
    label: '計算する',
    desc: `$[1/2]×${N(v)}×${N(h)}=${N(a)}$。$y$ は $x$ に比例する`,
    ...sweep(E * 0.05, E * 0.6, { curve: 'part', eq: eqs }, 'Pが動くと、グラフの点も動く'),
    why: why('なぜ、比例になるの？', '高さが変わらず、**底辺だけが時間に比例してのびる**から。底辺が2倍なら、面積も2倍。', [{ play: [0.4, 0.8].map((k) => D.scene({ x: E * k, curve: 'part' }, 'Pの進んだ長さが2倍になると、面積も2倍')), note: 'BP が2倍になると、三角形の面積も2倍', ms: 1300 }]),
  });

  range(b, p, D, end, eqs, top, !q);
  if (q) {
    const x = qdiv(q, a),
      ok = num(q) <= num(top);
    b.group({ label: '面積の数を入れる', goal, desc: ok ? `$${N(q)}=${ax(a, 'x', false)}$ を解いて、$x=${N(x)}$` : `$${N(q)}$ cm² は、いちばん大きい面積をこえている`, quiz: chooseVal(`面積が $${N(q)}$ cm² のとき、どの式になる？`, `$${N(q)}=${ax(a, 'x', false)}$`, [[`$y=${N(a)}×${N(q)}$`, `$${N(q)}$ は面積だから、$y$ の所に入れるよ`], [`$${N(q)}=${bp}$`, `$${bp}$ は、BP の長さだよ`], [`$${N(q)}=${ax(qmul(a, Q(2)), 'x', false)}$`, '面積の式を、もう一度見よう']]) });
    b.step(eq(`#c{${N(q)}}`, ax(a, '#b{x}')), { label: 'yに代入する', desc: `面積が $${N(q)}$ cm² だから、$y$ の所に $${N(q)}$ を入れる`, fresh: true });
    solveX(b, q, a);
    b.step(eq('#b{x}', `#b{${N(x)}}`), { label: '計算する', desc: `計算では、$x=${N(x)}$`, ...(ok ? sweep(0.01, num(x), { curve: 'all', lim: { x: E, t: N(end) }, eq: eqs, gx: N(x), gy: N(q), hot: true, yt: `${N(q)}${CM2}` }, `${T(N(x))}秒後に、面積が ${T(N(q))} cm²`) : {}) });
    b.add(ctr(ok ? `0≦${N(x)}≦${N(end)}` : `${N(x)}>${N(end)}`), {
      label: '変域に入るか見る',
      goal: 'P が辺 BC の上にいる時間かを、たしかめる',
      desc: ok ? '変域に入っているので、答えにしてよい' : `P は $${N(end)}$ 秒で C に着く。面積は $${N(top)}$ cm² より大きくならない`,
      fresh: true,
      why: why('なぜ、変域を見るの？', '式の計算だけでは、**P が辺からはみ出した答え**も出てしまうから。', [{ fig: D.scene({ x: E, curve: 'all', lim: { x: E, t: N(end) }, yt: `${N(top)}${CM2}` }, 'PがCに着いたとき'), note: `いちばん大きい面積は、P が C に着いたときの $${N(top)}$ cm²` }]),
      quiz: choose(`$x=${N(x)}$ は、答えにしてよい？`, ok ? '変域に入っているから、よい' : '変域の外だから、だめ', [ok ? ['変域の外だから、だめ', `P が C に着くのは $${N(end)}$ 秒。くらべてみよう`] : ['変域に入っているから、よい', `P が C に着くのは $${N(end)}$ 秒。くらべてみよう`]]),
    });
    return ok
      ? b.done({ answer: `$${N(x)}秒後$`, check: `$${N(x)}$ 秒後、BP＝$${N(qmul(v, x))}$ cm。面積は $[1/2]×${N(qmul(v, x))}×${N(h)}=${N(q)}$ cm² で、合っている！`, doneGoal: '時間が分かった！' })
      : b.done({ answer: `**面積が $${N(q)}$ cm² になることはない**`, check: `P が C に着いたとき、面積は $[1/2]×${N(w)}×${N(h)}=${N(top)}$ cm²。これが、いちばん大きい`, doneGoal: '変域をたしかめられた！' });
  }
  return b.done({ answer: `$${eqs}$（$0≦x≦${N(end)}$）\n$y$ の変域は $0≦y≦${N(top)}$`, check: `$x=${N(end)}$ のとき、三角形 ABP は${p.tri ? '三角形 ABC と同じ' : '長方形の半分'}。${p.tri ? `$[1/2]×${N(w)}×${N(h)}` : `$${N(h)}×${N(w)}×[1/2]`}=${N(top)}$ で、式の答えと合う！`, doneGoal: '式と変域が書けた！' });
}
/** 変域。full なら y の変域も */
function range(b: Builder, p: Dot, D: Duo, end: Rat, eqs: string, top: Rat, full: boolean): void {
  const { w, v } = p,
    E = num(end),
    e = N(end);
  b.group({
    label: 'xの変域を求める',
    goal: 'P が辺 BC の上にいる時間の範囲を決める',
    desc: `C に着くのは $${N(w)}÷${N(v)}=${e}$ 秒後。だから、$0≦x≦${e}$`,
    quiz: chooseVal('P が C に着くのは、何秒後？', `$${e}$ 秒後`, [[`$${N(w)}$ 秒後`, `$${N(w)}$ は、BC の長さ（cm）だよ。1秒に何 cm 進む？`], [`$${N(qmul(w, v))}$ 秒後`, '時間は、道のり÷速さだよ'], [`$${N(qdiv(p.h, v))}$ 秒後`, 'P が動くのは、AB ではなく BC の上だよ']]),
  });
  b.step(ctr(`${N(w)}÷${N(v)}=#b{${e}}`), { label: 'Cに着く時間', desc: `BC は $${N(w)}$ cm。毎秒 $${N(v)}$ cm で進む`, fresh: true });
  b.step(ctr(`0≦#b{x}≦#b{${e}}`), {
    label: '範囲を書く',
    desc: `B を出発する $0$ 秒から、C に着く $${e}$ 秒まで`,
    fresh: true,
    fig: D.scene({ x: E, curve: 'all', lim: { x: E, t: e }, eq: eqs, noDot: true }, `PがCに着くのは ${T(e)}秒後。グラフはそこで終わる`),
    tween: (t) => (t === 1 ? D.scene({ x: E, curve: 'all', lim: { x: E, t: e }, eq: eqs, noDot: true }, 'PがCに着いた') : D.scene({ x: E * (0.6 + 0.4 * t), curve: 'part', eq: eqs }, 'PがCへ進む')),
    ms: 1500,
    why: why('なぜ、xに範囲があるの？', 'P は **C まで**しか動かない。C に着いたら終わりだから、それより先の時間には、三角形が無い。', [{ play: [0.02, 0.5, 1].map((k) => D.scene({ x: E * k, curve: 'part', gx: k === 1 ? e : '' }, 'PがBからCまで動く')), note: `P が C に着いた所で、グラフも終わり`, ms: 1300 }], '変域を書かないと、「式はどこまでも続く」という意味になってしまう。'),
  });
  if (!full) return;
  const t = N(top);
  b.add(ctr(`0≦#c{y}≦#c{${t}}`), {
    label: 'yの変域を求める',
    goal: '面積が、いくつからいくつまで変わるかを求める',
    desc: `$x=0$ のとき $y=0$、$x=${e}$ のとき $y=${N(D.o.a)}×${e}=${t}$`,
    fresh: true,
    fig: D.scene({ x: E, curve: 'all', lim: { x: E, t: e, y: t }, eq: eqs, noDot: true, yt: `${t}${CM2}` }, `面積は 0 から ${T(t)} まで`),
    quiz: choose('$y$ の変域は？', `$0≦y≦${t}$`, [t !== e && [`$0≦y≦${e}$`, `それは $x$（時間）の変域だよ。$x=${e}$ のときの面積は？`], [`$0≦y≦${N(qmul(top, Q(2)))}$`, 'いちばん大きいときも、三角形。長方形の半分だよ'], ['$y≧0$', 'P は C で止まる。面積にも、いちばん大きいときがあるよ']]),
    why: why('yの変域は、どう求めるの？', 'グラフの**左のはしと右のはし**で、$y$ の値を見る。比例で、だんだんふえるから、はしが最小と最大。', [{ fig: D.scene({ x: E, curve: 'all', lim: { x: E, t: e, y: t }, noDot: true }, 'グラフの両はし'), note: `左のはしが $(0, 0)$、右のはしが $(${e}, ${t})$`.replace(/, /g, '", "') }]),
  });
}
const mod = (kind: Kind): Mod<Dot> => ({
  kind,
  read: read(kind),
  text: (p) => `AB＝${T(N(p.h))} cm、BC＝${T(N(p.w))} cm、毎秒${T(N(p.v))} cm の点Pと${p.q ? `面積${T(N(p.q))} cm²` : '面積の式'}`,
  ask: (p) => ({ text: `${story(p)}\n${p.q ? `三角形 ABP の面積が $${N(p.q)}$ cm² になるのは、出発してから何秒後だろう。` : '出発してから $x$ 秒後の、三角形 ABP の面積を $y$ cm² とする。$y$ を $x$ の式で表し、$x$ と $y$ の変域を求めよう。'}` }),
  start: (p) => (p.q ? `面積が $${N(p.q)}$ cm² になる時間を求める` : '面積の式と、変域を求める'),
  solve,
});
export const DOTS: Mod[] = [mod(dotK), mod(atK)];
