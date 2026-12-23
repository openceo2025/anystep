/* 球：平面で切った切り口、立方体がちょうど入る球、円錐の中と外の球。 */
import { choose, steps, why } from '../../kit/build.ts';
import type { Why } from '../../kit/theme.ts';
import { ballEls, coneEls, prism, solidEls, view3, type Cam, type P3 } from '../../figure/solid.ts';
import { ap, calcG, chooseVal, cm, cm2, cm3, ctr, eq, fin, fits, hypOf, isRat, lenOf, M, N, nMx, piS, powMx, puller, Q, quick, rLen, ratOf, say, sqOf, T, take, UserError, vals, type Job, type Part1 } from './base.ts';
import { BCAM } from './diag.ts';
import { circ, dotp, Fig, planePane, poly, solidPane, type El, type Look, type P2, type Pane, type Scene } from './fig.ts';
import { F1, halfOf } from './pyr.ts';
import { whyPerp, whyTangent } from './whys.ts';

/* ---- 球を平面で切る ---- */

const SCAM: Cam = { yaw: 0, pitch: 18 };
/** 球と、中心から d はなれた切り口。k は、切り口の高さ（球の半径を 1 として） */
function ballPane(k: number): Pane {
  const p = Math.sqrt(1 - k * k);
  const ring = (from: number, to: number): P2[] => Array.from({ length: 25 }, (_, i) => {
    const t = from + ((to - from) * i) / 24;
    return view3([p * Math.cos(t), p * Math.sin(t), k], SCAM);
  });
  const all = [...ring(-Math.PI, 0), ...ring(0, Math.PI)];
  const body: El[] = [
    ...ballEls('s', 1, { cam: SCAM, fill: 0.05 }),
    poly('cutf', all, { pen: 'e', fill: 0.22, line: false }),
    poly('cutb', ring(0, Math.PI), { pen: 'e', open: true, w: 1.8, dash: true }),
    poly('cuta', ring(-Math.PI, 0), { pen: 'e', open: true, w: 2.4 }),
  ];
  return solidPane({ O: [0, 0, 0], H: [0, 0, k], P: [p, 0, k] }, SCAM, body, '球を平面で切った図（O は球の中心、H は切り口の円の中心、P は切り口のふちの点）', [[-1, 0], [1, 0], [0, 1], [0, -1]]);
}
export const ballFig = (k: number, look: Look): Fig =>
  new Fig(ballPane(Math.min(Math.max(k, 0.3), 0.86)), { dots: 'OHP', lines: { OH: { pen: 'c', w: 2.4 }, HP: { pen: 'a', w: 2.6 }, OP: { pen: 'b', w: 2.6 } }, ...look }, { mar: [42, 12, 42, 12] });
const whySlice = (): Why => {
  const at = (k: number): Scene => ballFig(k, { labs: {} }).solo();
  return why('なぜ、OH と HP は垂直なの？', '球を平面で切ると、切り口はいつも円。球の中心と、切り口の円の中心を結ぶ線は、**切り口の平面に垂直**になる。', [
    { play: [at(0.3), at(0.55), at(0.8)], note: '切る平面を動かしても、$OH$ は切り口に垂直なまま。切り口の円だけが小さくなる', ms: 900 },
  ], '球の半径と、切り口の円の半径は、ちがう長さ。');
};
const findSlice = (): { goal: string; desc: string; say: string; why: Why; quiz: ReturnType<typeof choose> } => ({
  goal: '球の中心と、切り口の円を結ぶ直角三角形を見つける',
  desc: `$OP$ は球の半径、$HP$ は切り口の円の半径、$OH$ は中心からのきょり`,
  say: '$OH$ は切り口に垂直。$△OHP$ は、$∠H=90°$ の直角三角形',
  why: whySlice(),
  quiz: choose('$△OHP$ の斜辺は、どれ？', '球の半径 $OP$', [
    ['切り口の円の半径 $HP$', '$HP$ は切り口の上の線。直角の向かいにある辺をさがそう'],
    ['中心からのきょり $OH$', '$OH$ は切り口に垂直な線。直角をはさむ辺だよ'],
  ]),
});

const ball: Part1 = {
  kind: {
    k: 'ball',
    name: '球の切り口',
    group: '切り口・球',
    sub: '切り口の円の半径・面積',
    form: '半径 {0} cm の球を、中心から {1} cm の\nきょりにある平面で切った、切り口の円の{a}は？',
    f: [F1('球の半径'), F1('中心からのきょり')],
    o: [{ name: '求めるもの', items: [{ v: 'x', t: '半径' }, { v: 's', t: '面積' }] }],
    ex: [vals('ball', [5, 3], ['s']), vals('ball', [6, 4], ['s']), vals('ball', [13, 5], ['x'])],
  },
  read(v): Job {
    const r = rLen(v, 0, '球の半径'),
      d = rLen(v, 1, '中心からのきょり');
    const area = v.o[0] === 's';
    if (N(d) >= N(r) - 1e-9) throw new UserError(`中心からのきょりが、球の半径（${T(r)} cm）以上だと、切り口の円ができません。もっと小さい数にしてください`);
    const mk = (): Fig => ballFig(N(d) / N(r), { labs: { OP: { v: r.s, pen: 'b' }, OH: { v: d.s, pen: 'c' } } });
    return {
      text: `半径${T(r)}の球の切り口の${area ? '面積' : '半径'}`,
      ask: { text: `半径 ${M(r.s)} cm の球を、中心 $O$ からのきょりが ${M(d.s)} cm の平面で切る。切り口の円の${area ? '面積' : '半径'}を求めよう。` },
      start: `切り口の円の${area ? '面積' : '半径'}を求める`,
      pic: () => mk().solo(),
      solve() {
        const b = steps(),
          f = mk();
        b.start(ctr(`#b{OP=${r.s}}," "#c{OH=${d.s}}`), { label: '問題の図', goal: `切り口の円の${area ? '面積' : '半径'}を求める`, desc: '#e{赤い円} が切り口。$H$ は、その円の中心', fig: f.solo() });
        const x = take(b, f, { legs: ['HP', 'OH'], hyp: 'OP', v: { OH: d, OP: r }, ...findSlice() });
        if (!area) return fits(b.done({ answer: cm(x.s), check: `切り口の円の半径は、球の半径より小さいはず。${ap(N(x))} cm は、${M(r.s)} cm より小さい。2乗の和も $${powMx(x.s)}+${powMx(d.s)}=${nMx(sqOf(r))}$ で、$${powMx(r.s)}$ と同じ！`, doneGoal: '切り口の半径が求まった！' }));
        const S = calcG(b, fin(powMx(x.s)).s, { label: '切り口の面積を求める', goal: '円の面積の公式に入れる', first: '円の面積は $π×$半径の2乗', shown: `π×#a{${powMx(x.s)}}`, left: '\\S', pi: true, unit: "'cm'^2", q: '切り口の面積は、どれ？', ng: [[powMx(r.s), '球の半径ではなく、切り口の円の半径を使うよ'], [`2×${x.s}`, 'それは円周の長さだよ'], [x.s, '半径を2乗するのを、わすれていないかな']], fig: f.solo({ lines: { HP: { pen: 'a', w: 3.6, hot: true } } }) });
        return fits(b.done({ answer: cm2(piS(S.s)), check: `切り口の半径の2乗は $${S.s}$。中心からのきょりの2乗をたすと $${S.s}+${powMx(d.s)}=${nMx(sqOf(r))}$ で、球の半径の2乗 $${powMx(r.s)}$ と同じ！`, doneGoal: '切り口の面積が求まった！' }));
      },
    };
  },
};

const BW = { x: '半径', s: '表面積', v: '体積' } as const;
const ballr: Part1 = {
  kind: {
    k: 'ballr',
    name: '切り口から球へ',
    group: '切り口・球',
    sub: '球の半径・表面積・体積',
    form: '球を、中心から {0} cm の平面で切ると、\n切り口は半径 {1} cm の円。球の{a}は？',
    f: [F1('中心からのきょり'), F1('切り口の半径')],
    o: [{ name: '求めるもの', items: [{ v: 'x', t: '半径' }, { v: 's', t: '表面積' }, { v: 'v', t: '体積' }] }],
    ex: [vals('ballr', [3, 4], ['s']), vals('ballr', [2, 4], ['x']), vals('ballr', [5, 12], ['x']), vals('ballr', ['3√3', 3], ['v'])],
  },
  read(v): Job {
    const d = rLen(v, 0, '中心からのきょり'),
      p = rLen(v, 1, '切り口の半径');
    const w = v.o[0] as keyof typeof BW;
    const k = N(d) / Math.hypot(N(d), N(p));
    const mk = (): Fig => ballFig(k, { labs: { HP: { v: p.s, pen: 'a' }, OH: { v: d.s, pen: 'c' } } });
    return {
      text: `切り口の半径${T(p)}・きょり${T(d)}の球の${BW[w]}`,
      ask: { text: `球を、中心 $O$ からのきょりが ${M(d.s)} cm の平面で切ったら、切り口が半径 ${M(p.s)} cm の円になった。この球の${BW[w]}を求めよう。` },
      start: `球の${BW[w]}を求める`,
      pic: () => mk().solo(),
      solve() {
        const b = steps(),
          f = mk();
        b.start(ctr(`#c{OH=${d.s}}," "#a{HP=${p.s}}`), { label: '問題の図', goal: `球の${BW[w]}を求める`, desc: '#e{赤い円} が切り口。球の半径は、中心 $O$ と、球の表面の点を結んだ長さ', fig: f.solo() });
        const r = take(b, f, { legs: ['HP', 'OH'], hyp: 'OP', v: { OH: d, HP: p }, ...findSlice() });
        if (w === 'x') return fits(b.done({ answer: cm(r.s), check: `切り口の半径にもどしてみる。$${powMx(r.s)}-${powMx(d.s)}=${nMx(sqOf(p))}$ で、$${powMx(p.s)}$ と同じ！`, doneGoal: '球の半径が求まった！' }));
        const q = nMx(sqOf(r));
        const fig = f.solo({ lines: { OP: { pen: 'b', w: 3.8, hot: true } } });
        if (w === 's') {
          const S = calcG(b, `4×${q}`, { label: '表面積を求める', goal: '球の表面積の公式に入れる', first: '球の表面積は $4π×$半径の2乗', shown: `4π×#b{${powMx(r.s)}}`, left: '\\S', pi: true, unit: "'cm'^2", q: '球の表面積は、どれ？', ng: [[`4×${powMx(p.s)}`, '切り口の半径ではなく、球の半径を使うよ'], [q, 'それは、球の中心を通る円の面積。表面積は、その4倍だよ'], [`[4/3]×${q}×${r.s}`, 'それは、球の体積の公式だよ']], fig });
          return fits(b.done({ answer: cm2(piS(S.s)), check: `球の表面積は、中心を通る円（$${piS(q)}$）の4つ分。$${piS(q)}×4=${piS(S.s)}$ で同じ！`, doneGoal: '球の表面積が求まった！' }));
        }
        const V = calcG(b, `[4/3]×${q}×${r.s}`, { label: '体積を求める', goal: '球の体積の公式に入れる', first: '球の体積は $[4/3]π×$半径の3乗', shown: `[4/3]π×#b{${r.s.length > 1 && r.s.includes('√') ? `(${r.s})` : r.s}^3}`, next: ['3乗を計算する', `$${powMx(r.s)}=${q}$ に、もう1回 $${r.s}$ をかける`], left: '\\V', pi: true, unit: "'cm'^3", q: '球の体積は、どれ？', ng: [[`4×${q}`, 'それは、表面積の公式だよ'], [`[4/3]×${q}`, '体積は、半径の3乗を使うよ。2乗になっていないかな'], [`[4/3]×${powMx(p.s)}×${p.s}`, '切り口の半径ではなく、球の半径を使うよ']], fig });
        return fits(b.done({ answer: cm3(piS(V.s)), check: `球がちょうど入る円柱（高さは直径）の体積の $[2/3]$ になる。$π×${powMx(r.s)}×${fin(`2×${r.s}`).s}×[2/3]=${piS(V.s)}$ で同じ！`, doneGoal: '球の体積が求まった！' }));
      },
    };
  },
};

/* ---- 立方体がちょうど入る球 ---- */

function cubePane(): Pane {
  const s = 1 / Math.sqrt(3);
  const P = (x: number, y: number, z: number): P3 => [x * s, y * s, z * s];
  const p: Record<string, P3> = { A: P(-1, -1, 1), B: P(1, -1, 1), C: P(1, 1, 1), D: P(-1, 1, 1), E: P(-1, -1, -1), F: P(1, -1, -1), G: P(1, 1, -1), H: P(-1, 1, -1), O: [0, 0, 0] };
  const cube = prism([[-s, -s], [s, -s], [s, s], [-s, s]], 2 * s);
  const low = { ...cube, v: cube.v.map((q): P3 => [q[0], q[1], q[2] - s]) };
  return solidPane(p, BCAM, [...ballEls('bl', 1, { cam: BCAM, fill: 0.05 }), ...solidEls('s', low, { cam: BCAM, fill: 0.08 })], '球の中に、8つの頂点がぴったりふれる立方体が入った図', [[-1, 0], [1, 0], [0, 1], [0, -1]]);
}
const cubeball: Part1 = {
  kind: {
    k: 'cubeball',
    name: '球に入る立方体',
    group: '切り口・球',
    sub: '対角線＝球の直径',
    form: '球の中に、頂点が8つともふれる立方体がある。\n{a}が {0} cm のとき、もう一方は？',
    f: [F1('長さ')],
    o: [{ name: 'わかっているもの', items: [{ v: 'a', t: '立方体の1辺' }, { v: 'r', t: '球の半径' }] }],
    ex: [vals('cubeball', [4], ['a']), vals('cubeball', [6], ['r']), vals('cubeball', ['3√3'], ['r'])],
    note: '1辺が分かっているときは球の半径を、球の半径が分かっているときは1辺を求める',
  },
  read(v): Job {
    const byA = v.o[0] === 'a';
    const g = rLen(v, 0, byA ? '1辺' : '球の半径');
    const base: Look = { names: 'AEGO', dots: 'O', lines: { AG: { pen: 'b', w: 2.8 } } };
    const mk = (l: Look = {}): Fig => new Fig(cubePane(), { ...base, ...l }, { mar: [42, 12, 42, 12] });
    const f0 = (): Fig => mk(byA ? { labs: { AE: { v: g.s, pen: 'c' } } } : { labs: { OG: { v: g.s, pen: 'b' } } });
    return {
      text: byA ? `1辺${T(g)}の立方体がちょうど入る球の半径` : `半径${T(g)}の球にちょうど入る立方体の1辺`,
      ask: { text: byA ? `1辺が ${M(g.s)} cm の立方体の8つの頂点が、すべて1つの球の面の上にある。この球の半径を求めよう。` : `半径 ${M(g.s)} cm の球の中に立方体があり、8つの頂点が、すべて球の面の上にある。この立方体の1辺の長さを求めよう。` },
      start: byA ? '球の半径を求める' : '立方体の1辺の長さを求める',
      pic: () => f0().solo(),
      solve() {
        const b = steps(),
          f = f0();
        b.start(ctr(byA ? `"立方体の1辺 "${g.s}` : `"球の半径 "${g.s}`), { label: '問題の図', goal: byA ? '球の半径を求める' : '立方体の1辺の長さを求める', desc: '立方体の8つの頂点が、どれも球の面にふれている', fig: f.solo() });
        const ag = byA ? null : fin(`2×${g.s}`);
        b.add(byA ? say('対角線 $AG$ は、球の直径と等しい') : eq('#b{AG}', `2×${g.s}=${ag!.s}`), {
          label: '直径になる線を見つける',
          goal: '球の直径と等しい線を、立方体の中にさがす',
          desc: '立方体の**対角線** $AG$ は、球の中心 $O$ を通る。だから、球の直径になる',
          fresh: true,
          fig: f.set({ labs: ag ? { OG: null, AG: { v: ag.s, pen: 'b' } } : {} }).solo({ lines: { AG: { pen: 'b', w: 4, hot: true } } }),
          quiz: choose('球の直径と等しい長さは、どれ？', '立方体の対角線 $AG$', [
            ['面の対角線 $EG$', '$EG$ は、底の面の上の線。球の中心を通っているかな'],
            ['立方体の1辺 $AE$', '辺は、球の中心を通らないよ'],
          ]),
          why: why('なぜ、AG は直径なの？', '立方体の真ん中の点は、8つの頂点から**同じきょり**にある。だから、そこが球の中心。', [
            { fig: f.solo({ labs: { AG: null, AE: null }, lines: { OE: { pen: 'c', w: 2.2 }, AG: { pen: 'b', w: 3.4 } }, names: 'AEGO' }), note: '$OA$ も $OG$ も $OE$ も、球の半径。$A$・$O$・$G$ は一直線にならぶので、$AG$ は半径2つ分' },
          ], '面の対角線を直径と思ってしまう まちがいが多い。中心を通る線をえらぼう。'),
        });
        if (byA) {
          f.set({ labs: { AE: { v: g.s, pen: 'c' } } });
          const fc = f;
          fc.set({ names: 'AEFGO', labs: { EF: { v: g.s, pen: 'a' }, FG: { v: g.s, pen: 'c' } } });
          const eg = quick(b, fc, { legs: ['EF', 'FG'], hyp: 'EG', v: { EF: g, FG: g }, label: '面の対角線を求める', goal: '底の面の $△EFG$ で、$EG$ を求める', desc: '底の面は正方形。$△EFG$ は $∠F=90°$ の直角三角形' });
          fc.set({ names: 'AEGO', labs: { EF: null, FG: null, EG: { v: eg.s, pen: 'a' } } });
          const x = quick(b, fc, { legs: ['EG', 'AE'], hyp: 'AG', v: { EG: eg, AE: g }, label: '立方体の対角線を求める', goal: '$△AEG$ で、対角線 $AG$ を求める', desc: '$AE$ は底の面に垂直なので、$∠E=90°$', why: whyPerp('AE', 'E', 'EG') });
          const r = halfOf(x);
          b.add(eq('"半径"', `${x.s}÷2=${r.s}`), { label: '半分にして、半径にする', goal: '直径から、球の半径を求める', desc: '$AG$ は直径なので、その半分が半径', fresh: true, fig: fc.set({ lines: { EG: null }, labs: { EG: null, AE: null, AG: null, OG: { v: r.s, pen: 'b', hot: true } } }).solo(), quiz: chooseVal('球の半径は、どれ？', M(r.s), [[M(x.s), 'それは直径の長さ。半分にしよう'], [M(halfOf(eg).s), '面の対角線ではなく、立方体の対角線を使うよ'], [M(halfOf(g).s), 'それは、中心から面までのきょり。頂点は、もっと遠くにあるよ']]) });
          return fits(b.done({ answer: cm(r.s), check: `$O$ から面までは $${halfOf(g).s}$、面の真ん中から頂点までは、面の対角線の半分で $${halfOf(eg).s}$。$${powMx(halfOf(g).s)}+${powMx(halfOf(eg).s)}=${nMx(sqOf(r))}$ で、$${powMx(r.s)}$ と同じ！`, doneGoal: '球の半径が求まった！' }));
        }
        const x = lenOf(fin(`${g.s}×2×[1/3]×√{3}`).v);
        const d2 = nMx(sqOf(ag!)),
          x2 = nMx(sqOf(x));
        f.set({ labs: { AE: { v: 'x', pen: 'c' }, AG: { v: ag!.s, pen: 'b' } } });
        f.n++;
        const p1 = puller(f, { legs: ['EF', 'FG'], hyp: 'EG' }, 1, 1);
        b.group({ label: '対角線を x で表す', goal: '1辺を $x$ cm として、$AG$ の2乗を $x$ で表す', desc: '$AG^2=3x^2$ になる', quiz: chooseVal('1辺が $x$ の立方体で、$AG^2$ を表す式は？', '$3x^2$', [['$2x^2$', 'それは、面の対角線 $EG$ の2乗だよ'], ['$x^2$', 'それは、1辺の2乗だよ'], ['$9x^2$', '$x^2$ を3つたしたら、いくつになるかな']]) });
        b.step(eq('EG^2', '#a{x^2}+#c{x^2}=2x^2'), { label: '面の対角線の2乗', desc: '底の面の $△EFG$ は、$∠F=90°$ の直角三角形', fresh: true, ms: 1000, fig: p1.show({ EF: 'x', FG: 'x', EG: { v: 'EG', hot: true } }, { names: 'AEFGO' }) });
        f.n++;
        const p2 = puller(f, { legs: ['EG', 'AE'], hyp: 'AG' }, Math.SQRT2, 1);
        b.step(eq('#b{AG^2}', '#a{2x^2}+#c{x^2}=3x^2'), { label: '立方体の対角線の2乗', desc: '$AE$ は底の面に垂直。$△AEG$ は、$∠E=90°$ の直角三角形', fresh: true, ms: 1000, fig: p2.show({ EG: { v: 'EG^2=2x^2', size: 13 }, AE: 'x', AG: { v: ag!.s, hot: true } }), why: whyPerp('AE', 'E', 'EG') });
        b.group({ label: '方程式を解く', goal: '$AG$ の長さから、$x$ を求める', desc: `$x=${x.s}$`, quiz: chooseVal('1辺 $x$ は、どれ？', M(x.s), [[M(fin(`${g.s}×√{2}`).s), '直径を、面の対角線の長さと思っていないかな'], [M(fin(`2×${g.s}×[1/3]`).s), '$3x^2$ の 3 は、$x$ の2乗にかかっているよ'], [M(fin(`[1/3]×${g.s}×√{3}`).s), 'それは、1辺の半分。半径のまま計算していないかな']]) });
        b.step(eq('3x^2', `${powMx(ag!.s)}`), { label: '方程式を立てる', desc: `$AG=${ag!.s}$ を、2乗してあてはめる`, fresh: true, fig: p2.show({ EG: { v: 'EG^2=2x^2', size: 13 }, AE: 'x', AG: ag!.s }) });
        b.step(eq('x^2', `[${d2}/3]${`[${d2}/3]` === x2 ? '' : `=${x2}`}`), { label: '両辺を 3 でわる', desc: `$${powMx(ag!.s)}=${d2}$` });
        const raw = `√{${x2}}`;
        b.step(eq('x', raw === x.s || x2.includes('[') ? x.s : `${raw}=${x.s}`), { label: '正の平方根をとる', desc: x2.includes('[') ? `$x>0$。分母を有理化すると $${x.s}$` : '$x$ は長さなので、正の数だけ', fig: (f.set({ labs: { AE: { v: x.s, pen: 'c' }, AG: null } }), p2.show({ AE: { v: x.s, hot: true }, AG: ag!.s })) });
        return fits(b.done({ answer: cm(x.s), check: `1辺が $${x.s}$ なら、対角線の2乗は $${powMx(x.s)}×3=${d2}$。球の直径の2乗 $${powMx(ag!.s)}=${d2}$ と同じ！`, doneGoal: '1辺の長さが求まった！' }));
      },
    };
  },
};

/* ---- 円錐の中の球・外の球 ---- */

const insc: Part1 = {
  kind: {
    k: 'insc',
    name: '円錐と球',
    group: '切り口・球',
    sub: '中の球・外の球の半径',
    form: '底面の半径 {0} cm、高さ {1} cm の円錐に、\n{a}球の半径は？',
    f: [F1('底面の半径'), F1('高さ')],
    o: [{ name: '球', items: [{ v: 'in', t: 'ちょうど入る（中の）' }, { v: 'out', t: 'ちょうどかぶさる（外の）' }] }],
    ex: [vals('insc', [3, 4], ['in']), vals('insc', [5, 12], ['in']), vals('insc', [3, 9], ['out']), vals('insc', [4, 2], ['out'])],
    note: '中の球は、底面と側面にふれる球。外の球は、頂点と底面のふちを通る球',
  },
  read(v): Job {
    const r = rLen(v, 0, '底面の半径'),
      h = rLen(v, 1, '高さ');
    const [rq, hq] = [ratOf(r, '底面の半径'), ratOf(h, '高さ')];
    const inn = v.o[0] === 'in';
    const k = N(h) / N(r);
    if (k > 6 || k < 0.25) throw new UserError('円錐が細長すぎるか、平たすぎて、図にかけません。高さを、半径の 0.25倍から 6倍までにしてください');
    const l = hypOf(r, h);
    if (inn && !isRat(l)) throw new UserError(`母線が ${T(l)} cm で、球の半径に √ がまじった式が残ります。半径3・高さ4 や、半径5・高さ12 のように、母線が √ の無い数になる組で入れてください`);
    if (!inn && Math.abs(k - 1) < 1e-9) throw new UserError(`高さと半径が同じときは、球の中心が底面の中心 H と重なり、球の半径は ${T(r)} cm のままです。ちがう長さで入れてください`);
    const [R, H] = [N(r), N(h)];
    const x = inn ? (R * H) / (R + N(l)) : (R * R + H * H) / (2 * H);
    const c = inn ? x : H - x;
    /* O から A（左のふち）への母線に、中心から下ろした足 */
    const L = N(l);
    const T0: P2 = [-(x * H) / L, c + (x * R) / L];
    const pane = planePane('s', { O: [0, H], H: [0, 0], A: [-R, 0], B: [R, 0], P: [0, c], ...(inn ? { T: T0 } : {}) }, `円錐と球を、真ん中で切った断面（O は頂点、P は球の中心）`, {
      body: [circ('ball', [0, c], x, { pen: 'd', fill: 0.12, w: 2.4 }), poly('tri', [[0, H], [-R, 0], [R, 0]], { w: 2.4, pen: 'k', fill: 0.03 }), dotp('n-p', [0, c], { r: 3 })],
      ext: [[-x, c], [x, c], [0, c - x], [0, c + x]],
    });
    const mk = (): Fig => new Fig(pane, { names: 'OHABP', lines: { OH: { pen: 'g', w: 1.6, dash: true } }, labs: { ...(inn ? { HB: { v: r.s, pen: 'a' as const } } : { AH: { v: r.s, pen: 'a' as const } }) } }, { mar: [42, 20, 42, 30] });
    const sol = (): Scene => {
      /* 円錐と球を、本当の割合でかく。球は、どこから見ても円に見える */
      const m = Math.max(2 * R, H);
      const [r1, h1, x1, c1] = [R / m, H / m, x / m, c / m];
      const cam: Cam = { yaw: 0, pitch: 16 };
      const o = view3([0, 0, c1], cam);
      const p = solidPane({ O: [0, 0, h1], H: [0, 0, 0], A: [r1, 0, 0] }, cam, [circ('ball', o, x1, { pen: 'd', fill: 0.16, w: 2.2 }), ...coneEls('s', r1, h1, { cam, fill: 0.03 })], `円錐と${inn ? 'その中の' : 'それをつつむ'}球の見取図`, [[o[0] - x1, o[1]], [o[0] + x1, o[1]], [o[0], o[1] - x1], [o[0], o[1] + x1], [-r1, 0], view3([0, -r1, 0], cam)]);
      return new Fig(p, { labs: { AH: { v: r.s, pen: 'a' }, OH: { v: h.s, pen: 'c' } }, lines: { AH: { pen: 'a', w: 2.4 }, OH: { pen: 'c', w: 2.4 } } }, { mar: [42, 16, 42, 16] }).solo();
    };
    const what = inn ? '円錐の中に、底面と側面にぴったりふれる球が入っている' : '円錐の頂点と、底面のふちのすべての点を通る球がある';
    return {
      text: `半径${T(r)}・高さ${T(h)}の円錐${inn ? 'の中の' : 'にかぶさる'}球の半径`,
      ask: { text: `底面の半径が ${M(r.s)} cm、高さが ${M(h.s)} cm の円錐がある。${what}。この球の半径を求めよう。` },
      start: '球の半径を求める',
      pic: sol,
      solve() {
        const b = steps(),
          f = mk();
        b.start(ctr(`#a{AH=${r.s}}," "#c{OH=${h.s}}`), { label: '問題の図', goal: '球の半径を求める', desc: `${what}`, fig: sol() });
        b.add(say(`真ん中で切ると、円錐は**二等辺三角形**、球は**円**に見える`), {
          label: '真ん中で切る',
          goal: '頂点と球の中心を通る平面で切って、平面の図にする',
          desc: '$P$ が球の中心。#d{円} の半径が、球の半径になる',
          fresh: true,
          ms: 1100,
          fig: f.solo(),
          quiz: choose('円錐と球を、頂点と球の中心を通る平面で切ると、どう見える？', '二等辺三角形と円', [
            ['2つの円', '底面に平行に切ると、そう見えるよ。頂点を通って切ると？'],
            ['長方形と円', '長方形に見えるのは円柱。円錐の頂点は、とがっているよ'],
          ]),
          why: why('なぜ、切って考えるの？', '立体のままでは、線がかさなって見にくい。**中心を通る平面**で切ると、球の半径も、母線も、本当の長さで見える。', [{ fig: f.solo({ labs: { [inn ? 'HB' : 'AH']: r.s, OH: h.s } }), note: '断面の三角形の底辺は底面の直径、高さは円錐の高さ' }]),
        });
        if (inn) {
          const ll = quick(b, f, { legs: ['AH', 'OH'], hyp: 'OA', v: { AH: r, OH: h }, label: '母線を求める', goal: '断面の三角形の、残りの辺の長さを求める', desc: '$△OAH$ は $∠H=90°$ の直角三角形。$OB$ も、同じ長さになる' });
          const ab = fin(`2×${r.s}`);
          f.set({ labs: { HB: null, AB: { v: ab.s, pen: 'a' }, OB: { v: ll.s, pen: 'b' } }, lines: { OA: { pen: 'b', w: 2.4 }, OB: { pen: 'b', w: 2.4 } } });
          const S = calcG(b, `[1/2]×${ab.s}×${h.s}`, { label: '三角形の面積を求める', goal: '断面の $△OAB$ の面積を求める', first: `底辺 $AB=${ab.s}$、高さ $OH=${h.s}$`, left: '△OAB', q: '$△OAB$ の面積は、どれ？', ng: [[`[1/2]×${r.s}×${h.s}`, '底辺は半径ではなく、直径の $AB$ だよ'], [`${ab.s}×${h.s}`, '三角形の面積だよ。半分にしよう'], [`[1/2]×${ab.s}×${ll.s}`, '高さは $OH$。ななめの $OA$ ではないよ']], fig: f.solo({ labs: { OH: { v: h.s, pen: 'c' } }, lines: { OH: { pen: 'c', w: 3 } } }) });
          const half = fin(`[1/2]×(${ab.s}+${ll.s}+${ll.s})`);
          const xx = lenOf(Q(rq.n * hq.n * 1, rq.d * hq.d));
          const ans = fin(`${xx.s}÷${half.s}`);
          const [op, ot] = [fin(`${h.s}-${ans.s}`), fin(`${ll.s}-${r.s}`)];
          const thr = { fills: [{ id: 't1', p: 'PAB', pen: 'a' as const, fill: 0.26 }, { id: 't2', p: 'POA', pen: 'b' as const, fill: 0.22 }, { id: 't3', p: 'POB', pen: 'c' as const, fill: 0.22 }] };
          b.group({ label: '面積を3つに分ける', goal: '球の半径を $x$ として、面積をもう1通りで表す', desc: `$${half.s}x=${S.s}$ になる`, quiz: chooseVal('$P$ で分けた3つの三角形の、高さは？', '$x$（どれも球の半径）', [[M(h.s), 'それは、大きい三角形の高さ。$P$ から辺までのきょりを見よう'], [M(ll.s), 'それは、辺の長さ。底辺のほうになるよ']]) });
          b.step(say('$△OAB=△PAB+△POA+△POB$'), { label: '中心と頂点を結ぶ', desc: `$P$ から3つの辺までのきょりは、どれも円の半径 $x$`, fresh: true, fig: f.set({ names: 'OHABPT', lines: { PT: { pen: 'd', w: 2.4 }, PH: { pen: 'd', w: 2.4 } }, labs: { PT: { v: 'x', pen: 'd' } } }).solo({ ...thr, rights: ['PTA'] }), why: whyTangent('P', 'T', '円が辺にふれる点（接点）では、**半径と辺が垂直**になる。だから、半径 $x$ が三角形の高さになる。', 'なぜ、どの三角形も高さが x なの？') });
          b.step(eq(`[1/2]×(${ab.s}+${ll.s}+${ll.s})×x`, S.s), { label: '面積の式を立てる', desc: '3つとも高さが $x$ なので、底辺をまとめてたせる', fig: f.solo(thr) });
          b.step(eq(`${half.s === '1' ? '' : half.s}x`, S.s), { label: 'かっこの中を計算する', desc: `$[1/2]×${fin(`${ab.s}+${ll.s}+${ll.s}`).s}=${half.s}$` });
          b.step(eq('x', ans.s), { label: '両辺をわる', desc: `$${S.s}÷${half.s}=${ans.s}$`, fig: f.solo({ labs: { PT: { v: ans.s, pen: 'd', hot: true } } }) });
          return fits(b.done({ answer: cm(ans.s), check: `母線と円がふれる点が $T$。$OP=${h.s}-${ans.s}=${op.s}$。$AT=AH=${r.s}$（1点から引いた2本の接線）なので $OT=${ll.s}-${r.s}=${ot.s}$。$△OPT$ で $${powMx(ot.s)}+${powMx(ans.s)}=${nMx(sqOf(op))}$ となり、$OP^2$ と同じ！`, doneGoal: '球の半径が求まった！' }));
        }
        /* 外の球：PA = PO = x、PH は高さと x の差 */
        const low = x > H;
        const [ph, phS] = low ? [`x-${h.s}`, `x-${h.s}`] : [`${h.s}-x`, `${h.s}-x`];
        f.n++;
        const p = puller(f, { legs: ['AH', 'PH'], hyp: 'PA' }, R, Math.abs(c));
        b.group({ label: '直角三角形を見つける', goal: '球の半径 $x$ を使って、直角三角形の3辺を表す', desc: `$PA=PO=x$、$PH=${ph}$`, quiz: chooseVal('球の半径を $x$ とすると、$PH$ の長さは？', M(ph), [[M('x'), '$PO$ の長さが $x$。$PH$ は、残りの部分だよ'], [M(`${h.s}+x`), '$O$・$P$・$H$ のならびを、図で見てみよう'], low ? [M(`${h.s}-x`), '図では、中心 $P$ は底面より下にあるよ。どちらが長いかな'] : [M(`x-${h.s}`), '図では、中心 $P$ は円錐の中にある。どちらが長いかな']]) });
        b.step(say('$△PAH$ は、$∠H=90°$ の直角三角形'), { label: '直角三角形を見つける', desc: `$PA$ と $PO$ は球の半径で $x$。$PH$ は、${low ? '$PO$ から高さをひいた長さ' : '高さから $PO$ をひいた長さ'}`, fresh: true, fig: p.find({ labs: { OP: { v: 'x', pen: 'b' } }, lines: { OP: { pen: 'b', w: 2.6 } } }), why: whyPerp('OH', 'H', 'AH') });
        b.group({ label: '三平方の定理を使う', goal: '$x$ についての方程式を立てる', desc: `$x^2=(${phS})^2+${powMx(r.s)}$`, quiz: chooseVal('$x$ を求める方程式は、どれ？', M(`x^2=(${phS})^2+${powMx(r.s)}`), [[M(`x^2=${powMx(h.s)}+${powMx(r.s)}`), '$PH$ は、高さ $OH$ ぜんぶではないよ'], [M(`(${phS})^2=x^2+${powMx(r.s)}`), '斜辺は $PA$。$x$ が、いちばん長い辺だよ']]) });
        b.step(eq('#b{x^2}', `#c{(${phS})^2}+#a{${powMx(r.s)}}`), { label: '方程式を立てる', desc: `斜辺は $PA=x$`, fresh: true, ms: 1000, fig: p.show({ AH: r.s, PH: phS, PA: { v: 'x', hot: true } }) });
        const h2 = nMx(sqOf(h)),
          r2 = nMx(sqOf(r)),
          t2 = fin(`2×${h.s}`).s,
          sum = fin(`${h2}+${r2}`).s;
        const ans = fin(`${sum}÷${t2}`);
        b.group({ label: '方程式を解く', goal: 'かっこを開いて、$x$ を求める', desc: `$x=${ans.s}$`, quiz: chooseVal('球の半径 $x$ は、どれ？', M(ans.s), [[M(fin(`${sum}÷${h.s}`).s), '$2x$ のままになっていないかな。最後に半分にしよう'], [M(halfOf(h).s), '高さの真ん中に、中心があるとはかぎらないよ'], [M(fin(`${r2}÷${t2}`).s), `かっこを開いたときの $${h2}$ を、わすれていないかな`]]) });
        b.step(eq('x^2', low ? `x^2-${t2}x+${h2}+${r2}` : `${h2}-${t2}x+x^2+${r2}`), { label: 'かっこを開く', desc: `$(a-b)^2=a^2-2ab+b^2$ を使う`, fresh: true });
        b.step(eq(`${t2}x`, sum), { label: '移項して整理する', desc: `両辺の $x^2$ は消える。$${h2}+${r2}=${sum}$` });
        b.step(eq('x', ans.s), { label: '両辺をわる', desc: `$${sum}÷${t2}=${ans.s}$`, fig: p.show({ AH: r.s, PH: fin(low ? `${ans.s}-${h.s}` : `${h.s}-${ans.s}`).s, PA: { v: ans.s, hot: true } }) });
        return fits(b.done({ answer: cm(ans.s), check: `$PH=${fin(low ? `${ans.s}-${h.s}` : `${h.s}-${ans.s}`).s}$ として、2乗の和は $${powMx(fin(low ? `${ans.s}-${h.s}` : `${h.s}-${ans.s}`).s)}+${powMx(r.s)}=${nMx(sqOf(ans))}$。$x^2$ と同じ！`, doneGoal: '球の半径が求まった！' }));
      },
    };
  },
};

export const BALLS: Part1[] = [ball, ballr, cubeball, insc];
