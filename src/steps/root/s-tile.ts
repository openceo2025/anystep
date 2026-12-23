/* 図でつかむ平方根：方眼の正方形（tile）・丸太とさしがね（log）。 */
import { Q } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { ctr } from '../../kit/line.ts';
import { rInt, vals } from '../../kit/vals.ts';
import { nMx, qnum } from '../../math/num.ts';
import { plain } from '../../math/m.ts';
import { tileFig } from './figs.ts';
import { logFig } from './figs2.ts';
import { decS, flo, isqrt, qsq, qsqrt, readN, sqOf, type N, type Part } from './part.ts';

/** n = p²+q²（p ≧ q）。ちょうど2乗の数は q = 0。できなければ null */
export function twoSquares(n: number): [number, number] | null {
  for (let q = 0; 2 * q * q <= n; q++) {
    const p = isqrt(n - q * q);
    if (p !== null) return [p, q];
  }
  return null;
}

/* ---- tile：方眼に、面積 n の正方形をかく ---- */

interface TileP {
  n: number;
  p: number;
  q: number;
}
const TILES = [2, 5, 8, 10, 13, 17, 18, 20, 26, 29, 34, 41];
export const tile: Part<TileP> = {
  kind: {
    k: 'tile',
    name: '方眼の正方形',
    group: '平方根の意味',
    sub: '面積 2 や 5 の正方形の1辺',
    form: '1目もり 1 cm の方眼に、\n面積 {0} cm² の正方形をかく。\n1辺は何 cm？',
    f: [{ name: '面積', ops: '', size: 's' }],
    ex: [vals('tile', [5]), vals('tile', [2]), vals('tile', [8]), vals('tile', [9]), vals('tile', [13])],
    note: '方眼の点をむすんでかける正方形（2、5、8、10、13 など）',
    preview: (v) => {
      const n = rInt(v.f[0], '面積', { min: 1, max: 50 });
      const s = twoSquares(n);
      return s ? tileFig(s[0], s[1], 0) : null;
    },
  },
  make: (t) => vals('tile', [t.pick(TILES)]),
  read(v) {
    const n = rInt(v.f[0], '面積', { min: 1, max: 50 });
    const s = twoSquares(n);
    if (!s) {
      const can = Array.from({ length: 50 }, (_, i) => i + 1).filter((x) => twoSquares(x));
      const lo = can.filter((x) => x < n).pop(),
        hi = can.find((x) => x > n);
      throw new UserError(`面積 ${n} の正方形は、方眼の点をむすんでは、かけません。${[lo, hi].filter((x) => x).join(' や ')} なら、かけます`);
    }
    return { n, p: s[0], q: s[1] };
  },
  text: (p) => `面積 ${p.n} cm² の正方形の1辺`,
  ask: (p) => ({ text: `1目もりが 1 cm の方眼に、面積が $${p.n}'cm'^2$ の正方形をかいた。\nこの正方形の1辺の長さは何 cm？` }),
  start: () => '面積から、1辺の長さを求める',
  solve({ n, p, q }) {
    const b = steps();
    const m = p + q,
      s = isqrt(n),
      A = `${n}'cm'^2`,
      R = s === null ? `√{${n}}` : `${s}`;
    const turn = (t: number): ReturnType<typeof tileFig> => tileFig(p, q, 4, t, { area: A });
    if (q === 0) {
      b.start(ctr(`"（1辺）"^2=${n}`), { label: '面積と1辺', desc: '正方形の面積は、1辺 × 1辺', goal: '面積から、1辺の長さを求める', fig: tileFig(p, 0, 0) });
      b.add(ctr(`${s}×${s}=${n}`), {
        label: '2乗する前の数をさがす',
        goal: `2乗すると $${n}$ になる正の数をさがす`,
        desc: `$${s}^2=${n}$ だから、1辺は $${s}'cm'$`,
        fig: turn(1),
        why: why('なぜ、負の数は答えにならないの？', '1辺は**長さ**だから、いつも正の数。', [{ lines: ctr(`√{${n}}=${s}`), note: `$${n}$ の平方根は $±${s}$。長さになるのは、正のほうだけ` }]),
        quiz: choose('1辺の長さは？', `$${s}'cm'$`, [
          [`$${nMx(Q(n, 2), true)}'cm'$`, '半分ではないよ。2乗して、面積になる数は？'],
          [`$±${s}'cm'$`, '長さに、負の数はあるかな'],
          [`$${n * n}'cm'$`, '逆だよ。2乗する前の数をさがそう'],
          [`$${(s ?? 0) + 1}'cm'$`, '2乗して、たしかめよう'],
        ]),
      });
      return b.done({ answer: `$${s}'cm'$`, check: `方眼で数えても、1辺は $${s}$ 目もり。$${s}×${s}=${n}$。`, doneGoal: '1辺の長さが、分かった！' });
    }
    b.start(ctr(`"（1辺）"^2=${n}`), { label: '面積と1辺', desc: '1辺が、方眼のななめの線になる。目もりでは、長さが読めない', goal: '面積から、1辺の長さを求める', fig: tileFig(p, q, 0) });
    b.group({
      label: '面積をたしかめる',
      goal: 'ななめの正方形の面積を、まわりの形から求める',
      desc: `大きい正方形から、かどの直角三角形4つをひくと $${n}'cm'^2$`,
      quiz: choose('ななめの正方形の面積は、どう求める？', '大きい正方形 − 三角形4つ', [
        ['ななめの1辺を、ものさしではかる', 'ぴったりの目もりにならないよ。面積から考えよう'],
        ['大きい正方形の半分', p === q ? 'たまたま同じ数になるけれど、いつも半分とはかぎらないよ' : '三角形4つ分が、ちょうど半分とはかぎらないよ'],
      ]),
    });
    b.step(ctr(`${m}×${m}=${m * m}`), { label: 'まわりの大きい正方形', desc: `まわりの正方形は、1辺 $${m}'cm'$。面積は $${m * m}'cm'^2$`, fig: tileFig(p, q, 1) });
    b.step(ctr(`#b{[1/2]×${p}×${q}}×4=#b{${2 * p * q}}`), { label: 'かどの三角形4つ', desc: `直角三角形は、1つが $[${p}×${q}/2]'cm'^2$。4つで $${2 * p * q}'cm'^2$`, fig: tileFig(p, q, 2) });
    b.step(ctr(`${m * m}-#b{${2 * p * q}}=#a{${n}}`), {
      label: 'ひき算する',
      desc: `ななめの正方形の面積は $${n}'cm'^2$`,
      fig: tileFig(p, q, 3, 1, { area: A }),
      why: why('なぜ、ななめの正方形をかくの？', '目もりにそった正方形だと、面積は 1、4、9、16… だけ。**ななめ**にすると、間の面積も作れる。', [{ play: [tileFig(p, q, 1), tileFig(p, q, 2), tileFig(p, q, 3)], note: `大きい正方形から、だいだいの三角形をとる` }]),
    });
    const lo = Math.floor(Math.sqrt(n));
    b.add(ctr(`"（1辺）"=${R}`), {
      label: '1辺を√で表す',
      goal: `2乗すると $${n}$ になる正の数を書く`,
      desc: s === null ? `$${lo}^2=${lo * lo}$、$${lo + 1}^2=${(lo + 1) ** 2}$ だから、整数ではない。$√{${n}}'cm'$ と書く` : `$${s}^2=${n}$ だから、$${s}'cm'$`,
      quiz: choose('1辺の長さは？', `$${R}'cm'$`, [
        [`$${nMx(Q(n, 2), true)}'cm'$`, '半分ではないよ。2乗して、面積になる数は？'],
        [`$${p + (q === p ? 0 : 1)}'cm'$`, `$${p + (q === p ? 0 : 1)}^2$ は、$${n}$ になるかな`],
        [`$±${R}'cm'$`, '長さに、負の数はあるかな'],
        [`$${n}'cm'$`, 'それは面積の数だよ'],
      ]),
      why: why('√ は、どんなときに使うの？', `**2乗して** $${n}$ **になる正の数**を、整数で書けないとき、$√{${n}}$ と書く。`, [{ lines: s === null ? [ctr(`${lo}^2=${lo * lo}`), ctr(`(√{${n}})^2=${n}`), ctr(`${lo + 1}^2=${(lo + 1) ** 2}`)] : [ctr(`(√{${n}})^2=${n}`), ctr(`√{${n}}=${s}`)] }], '1辺は長さだから、正のほうだけ。$±$ はつけないよ。'),
    });
    if (s === null)
      b.add(ctr(`${lo}<√{${n}}<${lo + 1}`), {
        label: '数直線にのせる',
        goal: '正方形をまわして、1辺の長さを数直線で読む',
        desc: `1辺を数直線に重ねると、$${lo}$ と $${lo + 1}$ の間にある。約 $${flo(Math.sqrt(n), 2)}'cm'$`,
        fig: turn(1),
        tween: turn,
        ms: 1500,
        why: why('√の数にも、場所があるの？', `$√{${n}}$ は、数直線の上の**1つの点**。まわしても、1辺の長さは変わらない。`, [{ play: [turn(0), turn(0.5), turn(1)], note: `面積 $${n}$ の正方形を、そのまま数直線へたおす` }]),
        quiz: choose(`$√{${n}}$ は、どこにある？`, `$${lo}$ と $${lo + 1}$ の間`, [
          [`$${lo + 1}$ と $${lo + 2}$ の間`, `2乗してくらべよう。$${lo + 1}^2$ は、$${n}$ より大きい？ 小さい？`],
          lo > 1 ? [`$${lo - 1}$ と $${lo}$ の間`, `$${lo}^2=${lo * lo}$。$${n}$ とくらべてみよう`] : null,
          [`$${n - 1}$ と $${n + 1}$ の間`, `$${n}$ は面積。1辺ではないよ`],
        ]),
      });
    else b.add(ctr(`√{${n}}=${s}`), { label: '数直線にのせる', goal: '正方形をまわして、1辺の長さを数直線で読む', desc: `ちょうど $${s}$ の所にくる`, fig: turn(1), tween: turn, ms: 1500 });
    return b.done({ answer: `$${R}'cm'$`, check: `1辺を2乗すると $${sqOf(R)}=${n}$。面積 $${n}'cm'^2$ にもどる！`, doneGoal: '1辺の長さが、分かった！' });
  },
};

/* ---- log：丸太からとれる角材（さしがね） ---- */

export const log: Part<N> = {
  kind: {
    k: 'log',
    name: '丸太とさしがね',
    group: 'およその値',
    sub: '丸太からとれる角材の1辺',
    form: '直径 {0} cm の丸太から、\n切り口が正方形の角材をとる。\nいちばん大きい角材の1辺は？',
    f: [{ name: '直径', ops: '.', size: 's' }],
    ex: [vals('log', [20]), vals('log', [30]), vals('log', [24]), vals('log', [15])],
  },
  make: (t) => vals('log', [t.pick([10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32, 36, 40, 50])]),
  read: (v) => {
    const d = readN(v.f[0], '直径', { pos: true, max: 300, noFrac: true });
    if (d.q.d > 10) throw new UserError('直径は、整数か、小数第1位までの数にしてください');
    return d;
  },
  text: (d) => `直径 ${plain(d.s)} cm の丸太からとれる角材の1辺`,
  ask: (d) => ({ text: `直径 $${d.s}'cm'$ の丸太から、切り口が正方形になる角材をとる。いちばん大きい角材の、切り口の1辺は何 cm？ およその値も求める（小数第1位まで）。` }),
  start: () => '切り口の面積から、1辺の長さを求める',
  solve(d) {
    const b = steps();
    const D = `${d.s}'cm'`,
      dd = qsq(d.q),
      half = Q(dd.n, dd.d * 2),
      hs = decS(half, 4),
      ex = qsqrt(half);
    const R = ex ? nMx(ex, true) : `√{${hs}}`,
      v = Math.sqrt(qnum(half)),
      ap = flo(Math.round(v * 10) / 10, 1);
    const S = `${hs}'cm'^2`,
      sd = `${R}'cm'`;
    b.start(ctr(`"直径 "=#b{${D}}`), { label: '丸太の切り口', desc: '丸太の切り口は円。直径が分かっている', goal: '切り口の面積から、1辺の長さを求める', fig: logFig({ d: D, st: 0, alt: `直径 ${plain(d.s)} cm の円` }) });
    b.add(ctr(`"対角線 "=#b{${D}}`), {
      label: 'いちばん大きい正方形',
      goal: '円の中に、いちばん大きい正方形をかく',
      desc: '4つの頂点が円の上にあるとき、いちばん大きい。このとき、**対角線＝直径**',
      fig: logFig({ d: D, st: 1, alt: '円の中に、頂点が円の上にある正方形' }),
      why: why('なぜ、対角線が直径になるの？', '円の中に引ける、いちばん長い線が直径。正方形の中で、いちばん長い線が対角線。', [{ play: [logFig({ d: D, st: 0, alt: '円と直径' }), logFig({ d: D, st: 1, alt: '円と正方形' })], note: '対角線を直径いっぱいにすると、いちばん大きくなる' }], '1辺を直径と同じにすると、かどが円からはみ出るよ。'),
      quiz: choose('直径と同じ長さなのは、正方形のどこ？', '対角線', [['1辺', '1辺を直径と同じにすると、かどが円からはみ出るよ'], ['1辺の半分', '図で、円の端から端までの線をさがそう']]),
    });
    b.group({
      label: '切り口の面積を求める',
      goal: '対角線の長さから、正方形の面積を求める',
      desc: `1辺が $${D}$ の正方形の、ちょうど半分`,
      quiz: choose('切り口の面積は、どう求める？', `$${d.s}×${d.s}÷2$`, [
        [`$${d.s}×${d.s}$`, 'それは、外がわの点線の正方形の面積だよ'],
        [`$${d.s}×2$`, '面積は、長さ × 長さで求めるよ'],
        [`$${d.s}×${d.s}÷4$`, '点線の正方形の、いくつ分になるか、三角形を数えよう'],
      ]),
    });
    b.step(ctr(`#b{${d.s}×${d.s}}=${decS(dd, 4)}`), { label: '外がわの正方形', desc: `まわりに、1辺 $${D}$ の正方形をかく。面積は $${decS(dd, 4)}'cm'^2$`, fig: logFig({ d: D, st: 2, alt: '円の外がわに、点線の大きい正方形' }) });
    b.step(ctr(`#b{${decS(dd, 4)}}÷2=#a{${hs}}`), {
      label: '半分にする',
      desc: `角材の切り口は、点線の正方形の半分。面積は $${S}$`,
      fig: logFig({ d: D, st: 3, area: S, alt: `切り口の面積は ${hs} 平方センチ` }),
      why: why('なぜ、ちょうど半分なの？', '点線の正方形は、同じ三角形が8つ。切り口は、そのうちの4つ。', [{ fig: logFig({ d: D, st: 2, alt: '点線の正方形と、中の正方形' }), note: '中の三角形を1つずつ外へ折ると、外がわの三角形とぴったり重なる' }]),
    });
    b.add(ctr(`"（1辺）"=${R}`), {
      label: '1辺を√で表す',
      goal: `2乗すると $${hs}$ になる正の数を書く`,
      desc: ex ? `$${R}^2=${hs}$ だから、1辺は $${sd}$` : `2乗すると $${hs}$ になる正の数は $√{${hs}}$`,
      fig: logFig({ d: D, st: 3, area: S, side: sd, alt: `1辺は ${plain(R)} cm` }),
      quiz: choose('1辺の長さは？', `$${sd}$`, [
        [`$${decS(Q(half.n, half.d * 2), 4)}'cm'$`, '面積の半分ではなく、2乗する前の数だよ'],
        [`$${decS(Q(d.q.n, d.q.d * 2), 4)}'cm'$`, 'それは半径の長さだよ'],
        [`$${S.replace("^2", '')}$`, 'それは面積の数だよ'],
      ]),
      why: why('なぜ、√ が出てくるの？', '面積から1辺にもどすのが √ のはたらき。', [{ lines: [ctr(`"（1辺）"^2=${hs}`), ctr(`"（1辺）"=${ex ? `√{${hs}}=${R}` : R}`)] }]),
    });
    const lo = Math.floor(v * 10) / 10,
      hi = Math.round((lo + 0.1) * 10) / 10;
    b.add(ctr(ex ? `√{${hs}}=${R}` : `√{${hs}}≒${ap}`), {
      label: 'およその値を求める',
      goal: '小数で、どのくらいの長さかを知る',
      desc: ex ? 'ちょうどの数になる' : `$${flo(lo)}^2=${flo(lo * lo)}$、$${flo(hi)}^2=${flo(hi * hi)}$。$${hs}$ は、この間で $${ap}^2$ に近い`,
      fig: logFig({ d: D, st: 4, side: sd, read: ex ? `${R}` : `"約 "${ap}`, alt: 'さしがねの裏の目もりを、直径に当てた図' }),
      why: why(
        'さしがねだと、計算しなくても読めるの？',
        '大工さんの**さしがね**の裏には、ふつうの $√2$ **倍**の間かくの目もり（角目）がある。直径に当てると、角材の1辺が読める。',
        [
          { fig: logFig({ d: D, st: 4, side: sd, read: ex ? `${R}` : `"約 "${ap}`, alt: '直径に、裏の目もりを当てた図' }), note: `目もりの間かくが $√2$ 倍だから、読む数は、直径 ÷ $√2$ になる` },
          { lines: [ctr("1'cm'×1'cm'=1'cm'^2"), ctr("√2'cm'×√2'cm'=2'cm'^2")], note: '1辺が 1 の正方形の対角線は $√2$（面積2の正方形の1辺）。対角線は、いつも1辺の $√2$ 倍' },
        ],
        '裏の目もりで読んだ数は、**角材の1辺**。直径の長さではないよ。',
      ),
      quiz: ex ? undefined : choose(`$√{${hs}}$ に、いちばん近いのは？`, `$${ap}$`, [
        [`$${flo(v * 10, 0) === ap ? flo(v * 2, 1) : flo(qnum(half) / 2, 1)}$`, '2乗して、面積の数に近いかたしかめよう'],
        [`$${flo(Math.round(v * 10) / 10 + 2, 1)}$`, '2乗すると、大きくなりすぎるよ'],
        [`$${flo(Math.round(v * 10) / 10 - 2, 1)}$`, '2乗すると、小さすぎるよ'],
      ]),
    });
    return b.done({ answer: ex ? `$${sd}$` : `$${sd}$\n（約 $${ap}'cm'$）`, check: `$√2≒1.414$ だから、直径 ÷ $1.414$ は、$${d.s}÷1.414≒${flo(qnum(d.q) / 1.414, 1)}$。同じくらいの長さになる！`, doneGoal: '角材の1辺が、分かった！' });
  },
};
