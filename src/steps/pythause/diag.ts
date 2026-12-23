/* 対角線：直方体・立方体・残りの辺・直方体の中の2点を結ぶ線分。 */
import { choose, steps } from '../../kit/build.ts';
import { prism, rect, solidEls, type Cam, type P3 } from '../../figure/solid.ts';
import { askTri, roughCm, chooseVal, cm, cm2, ctr, eq, fits, hypOf, legOf, lenOf, M, N, num, plain, powMx, puller, Q, rLen, say, shape, sqOf, T, take, UserError, vals, type Builder, type Job, type Len, type Part1 } from './base.ts';
import { Fig, solidPane, type Look } from './fig.ts';
import { nMx } from '../../math/num.ts';
import { whyPlus } from '../../kit/pythag.ts';
import { rootLen } from '../../kit/pythag.ts';
import { qdiv } from '../../core/rational.ts';
import { whyFirst, whyPerp, whySum, whyX } from './whys.ts';

export const BCAM: Cam = { yaw: -24, pitch: 18 };
/** 直方体 ABCD-EFGH（上の面が ABCD、A の真下が E）。a は EF、d は FG、h は AE。extra は、中点など足したい点 */
export function boxFig(a: number, d: number, h: number, look: Look, extra: (p: Record<string, P3>) => Record<string, P3> = () => ({}), name: string = '直方体', cam: Cam = BCAM): Fig {
  const [x, y, z] = shape(a, d, h);
  const s = prism(rect(x, y), z);
  const p: Record<string, P3> = Object.fromEntries([...'EFGHABCD'].map((n, i) => [n, s.v[i]]));
  return new Fig(solidPane({ ...p, ...extra(p) }, cam, solidEls('s', s, { cam, fill: 0.05 }), `${name} ABCDEFGH の見取図`), look);
}
export const mid = (p: P3, q: P3): P3 => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2];
const DIAG = { pen: 'b' as const, w: 3 };
/** 「なぜ、先に求めるの？」の図：求めたい線と、先に求める面の上の線だけを引く */
const twoLines = (f: Fig, base: string, diag: string): ReturnType<Fig['solo']> => f.solo({ lines: { [diag]: { ...DIAG, dash: true }, [base]: { pen: 'a', w: 3.4 } } });
const sum3 = (...l: Len[]): string => l.map((x) => powMx(x.s)).join('+');

/** 「先に求める長さは？」の問い */
const askFirst = (goal: string, ok: string, ng: [string, string][]) => choose(`$${goal}$ のために、先に求める長さは？`, M(ok), ng.map(([a, w]) => [M(a), w]));

/* ---- 直方体の対角線 ---- */

function solveDiag(b: Builder, f: Fig, d: Len, w: Len, h: Len): Len {
  const eg = take(b, f, {
    legs: ['EF', 'FG'],
    hyp: 'EG',
    v: { EF: w, FG: d },
    goal: '底面の対角線 $EG$ を辺にもつ、直角三角形を見つける',
    desc: '$AG$ の真下にある、底面の対角線 $EG$ に目をつける',
    say: (d.s === w.s ? '底面は正方形。' : '底面は長方形。') + '$△EFG$ は、$∠F=90°$ の直角三角形',
    why: whyFirst('EG', 'AG', '底面', twoLines(f, 'EG', 'AG')),
    quiz: askFirst('AG', 'EG', [
      ['BH', '$BH$ も、箱の中をななめに通る線だよ。先に、1つの面の上にある線をさがそう'],
      ['AB', '$AB$ の長さは、もう分かっているよ。$AG$ を辺にもつ三角形を思いうかべよう'],
      ['CE', '$CE$ も箱の中を通る対角線。まず、面の上の線で考えよう'],
    ]),
    look: { lines: { AG: { ...DIAG, dash: true } } },
  });
  const ag = take(b, f, {
    legs: ['EG', 'AE'],
    hyp: 'AG',
    v: { EG: eg, AE: h },
    goal: '対角線 $AG$ を辺にもつ、直角三角形を見つける',
    desc: `求めた $EG$ と、高さ $AE$ で、$AG$ が斜辺の直角三角形ができる`,
    say: '$AE$ は底面に垂直。$△AEG$ は、$∠E=90°$ の直角三角形',
    why: whyPerp('AE', 'E', 'EG'),
    quiz: askTri('AG', 'AEG', [
      ['EFG', 'それは、さっき使った底面の三角形。$AG$ は辺に入っていないよ'],
      ['AEF', '$AEF$ は手前の面の三角形。$G$ が入っていないよ'],
      ['BFG', '$BFG$ は右の面の三角形。$A$ が入っていないよ'],
    ]),
    pwhy: whySum(w.s, d.s, h.s, 'EG', 'AG'),
  });
  return ag;
}
const checkDiag = (d: Len, w: Len, h: Len, x: Len): string => `3つの辺の2乗を、いっぺんにたしてみる。$${sum3(d, w, h)}=${nMx(sqOf(x))}$ で、$√{${nMx(sqOf(x))}}${x.s === `√{${nMx(sqOf(x))}}` ? '' : `=${x.s}`}$。2回に分けて求めた長さと同じ！`;

const box: Part1 = {
  kind: {
    k: 'box',
    name: '直方体の対角線',
    group: '対角線',
    sub: 'たて・よこ・高さから',
    form: 'たて {0} cm、よこ {1} cm、高さ {2} cm の\n直方体の対角線の長さは？',
    f: ['たて', 'よこ', '高さ'].map((name) => ({ name, keys: ['root', 'frac'], ops: '.', size: 's' })),
    ex: [vals('box', [2, 3, 6]), vals('box', [3, 4, 5]), vals('box', [4, 6, 2]), vals('box', [2, '√5', 4])],
  },
  read(v): Job {
    const [d, w, h] = ['たて', 'よこ', '高さ'].map((n, i) => rLen(v, i, n));
    const mk = (l: Look = {}): Fig => boxFig(N(w), N(d), N(h), { labs: { EF: w.s, FG: d.s, AE: h.s }, ...l });
    const line: Look = { lines: { AG: DIAG } };
    return {
      text: `たて${T(d)}・よこ${T(w)}・高さ${T(h)}の直方体の対角線`,
      ask: { text: `たて ${M(d.s)} cm、よこ ${M(w.s)} cm、高さ ${M(h.s)} cm の直方体 $ABCDEFGH$ がある。対角線 $AG$ の長さを求めよう。` },
      start: '直方体の対角線 $AG$ の長さを求める',
      pic: () => mk().solo(line),
      solve() {
        const b = steps(),
          f = mk();
        b.start(ctr(`EF=${w.s}," "FG=${d.s}," "AE=${h.s}`), { label: '問題の図', goal: '対角線 $AG$ の長さを求める', desc: '#b{だいだいの $AG$} が対角線。箱の中を、向かい合う頂点まで、ななめに通っている', fig: f.solo(line) });
        const x = solveDiag(b, f, d, w, h);
        return fits(b.done({ answer: cm(x.s), check: checkDiag(d, w, h, x), doneGoal: '対角線の長さが求まった！' }));
      },
    };
  },
};

/* ---- 立方体 ---- */

const cube: Part1 = {
  kind: {
    k: 'cube',
    name: '立方体の対角線',
    group: '対角線',
    sub: '1辺から、対角線から',
    form: '{a}が {0} cm の立方体で、\nもう一方の長さは？',
    f: [{ name: '長さ', keys: ['root', 'frac'], ops: '.', size: 's' }],
    o: [{ name: 'わかっている長さ', items: [{ v: 'edge', t: '1辺' }, { v: 'diag', t: '対角線' }] }],
    ex: [vals('cube', [4], ['edge']), vals('cube', [9], ['diag']), vals('cube', ['5√3'], ['diag'])],
    note: '1辺からは対角線を、対角線からは1辺を求める',
  },
  read(v): Job {
    const rev = v.o[0] === 'diag';
    const l = rLen(v, 0, rev ? '対角線' : '1辺');
    const line: Look = { lines: { AG: DIAG } };
    const mk = (): Fig => boxFig(1, 1, 1, { labs: rev ? { AG: { v: l.s, pen: 'b' } } : { EF: l.s, FG: l.s, AE: l.s } }, undefined, '立方体');
    return {
      text: rev ? `対角線が${T(l)}cmの立方体の1辺` : `1辺${T(l)}cmの立方体の対角線`,
      ask: { text: rev ? `対角線 $AG$ の長さが ${M(l.s)} cm の立方体 $ABCDEFGH$ がある。1辺の長さを求めよう。` : `1辺が ${M(l.s)} cm の立方体 $ABCDEFGH$ がある。対角線 $AG$ の長さを求めよう。` },
      start: rev ? '立方体の1辺の長さを求める' : '立方体の対角線 $AG$ の長さを求める',
      pic: () => mk().solo(line),
      solve() {
        const b = steps(),
          f = mk();
        if (!rev) {
          b.start(ctr(`EF=FG=AE=${l.s}`), { label: '問題の図', goal: '対角線 $AG$ の長さを求める', desc: '#b{だいだいの $AG$} が対角線。立方体の中を、向かい合う頂点まで通っている', fig: f.solo(line) });
          const x = solveDiag(b, f, l, l, l);
          return fits(b.done({ answer: cm(x.s), check: checkDiag(l, l, l, x), doneGoal: '対角線の長さが求まった！' }));
        }
        /* 対角線から1辺：1辺を x として、同じ2つの三角形で式を立てる */
        b.start(ctr(`AG=${l.s}`), { label: '問題の図', goal: '立方体の1辺の長さを求める', desc: '分かっているのは、#b{対角線 $AG$} だけ', fig: f.solo(line) });
        f.set({ labs: { EF: 'x', FG: 'x', AE: 'x' }, lines: line.lines });
        b.add(say('1辺を $x$ cm とする'), { label: '1辺を x とおく', goal: '分からない長さを文字で表す', desc: 'たて・よこ・高さは、どれも同じ $x$ cm', fig: f.solo(), why: whyX() });
        f.n = 1;
        const p1 = puller(f, { legs: ['EF', 'FG'], hyp: 'EG' }, 1, 1);
        b.group({
          label: '底面の対角線を x で表す',
          goal: '底面の $△EFG$ で、$EG^2$ を $x$ で表す',
          desc: '$EG^2=2x^2$ になる',
          quiz: chooseVal('$EG^2$ を $x$ で表すと？', M('2x^2'), [
            [M('x^2'), '$EG$ は斜辺。直角をはさむ2辺は、どちらも $x$ だよ'],
            [M('4x^2'), '$x+x$ をしてから2乗していないかな。1つずつ2乗してからたそう'],
            [M('2x'), '$EG$ の「2乗」を表す式だよ。辺の長さを、2乗してからたそう'],
          ]),
        });
        b.step(eq('EG^2', '#a{x^2}+#c{x^2}'), { label: '三平方の定理を使う', desc: '$△EFG$ は $∠F=90°$ の直角三角形。2辺は、どちらも $x$', fig: p1.show({ EF: 'x', FG: 'x', EG: '?' }), fresh: true });
        b.step(eq('EG^2', '2x^2'), { label: 'まとめる', desc: '$x^2$ が2つで $2x^2$', fig: p1.show({ EF: 'x', FG: 'x', EG: { v: 'EG^2=2x^2', hot: true, size: 13 } }) });
        f.n = 2;
        const p2 = puller(f, { legs: ['EG', 'AE'], hyp: 'AG' }, Math.SQRT2, 1);
        const D = sqOf(l),
          x2 = qdiv(D, Q(3)),
          x = rootLen(x2, /\./.test(l.s));
        b.group({
          label: '対角線の式を立てる',
          goal: '$△AEG$ で、$x$ の方程式を作る',
          desc: `$3x^2=${nMx(D)}$ になる`,
          quiz: chooseVal('$△AEG$ から立てられる式は？', M(`2x^2+x^2=${powMx(l.s)}`), [
            [M(`2x^2+${powMx(l.s)}=x^2`), '斜辺は、いちばん長い $AG$ だよ'],
            [M(`x^2+x^2=${powMx(l.s)}`), '底面の対角線の2乗は、$x^2$ ではなかったね'],
            [M(`2x^2+x^2=${l.s}`), '右辺も、斜辺の長さを2乗しよう'],
          ]),
        });
        b.step(eq('#a{2x^2}+#c{x^2}', `#b{${powMx(l.s)}}`), { label: '三平方の定理を使う', desc: '$∠E=90°$。直角をはさむ辺の2乗は $2x^2$ と $x^2$', fig: p2.show({ EG: { v: 'EG^2=2x^2', size: 13 }, AE: 'x', AG: l.s }), fresh: true, why: whyPerp('AE', 'E', 'EG') });
        b.step(eq('3x^2', nMx(D)), { label: 'まとめる', desc: `$2x^2+x^2=3x^2$、$${powMx(l.s)}=${nMx(D)}$`, fig: p2.show({ EG: { v: 'EG^2=2x^2', size: 13 }, AE: 'x', AG: `${powMx(l.s)}=${nMx(D)}` }) });
        b.group({
          label: '方程式を解く',
          goal: '$x$ の値を求める',
          desc: `$x$ は長さなので、正の数。$x=${x.s}$`,
          quiz: chooseVal('$x$ の値は、どれ？', M(x.s), [
            [M(nMx(x2)), 'それは $x^2$ の値。長さになおそう'],
            [M(rootLen(D).s), '両辺を、$x^2$ の前の数でわったかな'],
            [M(rootLen(qdiv(D, Q(2))).s), '$x^2$ は、ぜんぶで3つ分だよ'],
          ]),
        });
        b.step(eq('x^2', nMx(x2)), { label: '両辺を 3 でわる', desc: `$${nMx(D)}÷3=${nMx(x2)}$` });
        b.step(eq('x', x.s), { label: '正の平方根をとる', desc: `$x$ は長さだから正の数。2乗して $${nMx(x2)}$ になる正の数は $${x.s}$`, why: whyPlus('x', nMx(x2), x.s), fig: f.set({ labs: { EF: { v: x.s, hot: true }, FG: x.s, AE: x.s } }).solo() });
        return fits(b.done({ answer: cm(x.s), check: `1辺が ${M(x.s)} cm なら、対角線の2乗は $${sum3(x, x, x)}=${nMx(D)}$。$${powMx(l.s)}=${nMx(D)}$ と同じ！`, doneGoal: '1辺の長さが求まった！' }));
      },
    };
  },
};

/* ---- 対角線と2辺から、残りの辺 ---- */

const side: Part1 = {
  kind: {
    k: 'side',
    name: '対角線から高さ',
    group: '対角線',
    sub: '対角線と、たて・よこから',
    form: 'たて {0} cm、よこ {1} cm、対角線 {2} cm の\n直方体の高さは？',
    f: ['たて', 'よこ', '対角線'].map((name) => ({ name, keys: ['root', 'frac'], ops: '.', size: 's' })),
    ex: [vals('side', [2, 3, 7]), vals('side', [3, 4, 13]), vals('side', [2, 4, 6])],
  },
  read(v): Job {
    const [d, w, g] = ['たて', 'よこ', '対角線'].map((n, i) => rLen(v, i, n));
    const eg0 = hypOf(d, w);
    if (N(g) <= N(eg0) + 1e-9) throw new UserError(`対角線は、底面の対角線 ${roughCm(eg0)} より長くなります。対角線を、もっと長くしてください`);
    const h0 = legOf(g, eg0);
    const line: Look = { lines: { AG: DIAG } };
    const mk = (): Fig => boxFig(N(w), N(d), N(h0), { labs: { EF: w.s, FG: d.s, AG: { v: g.s, pen: 'b' } }, ...line });
    return {
      text: `たて${T(d)}・よこ${T(w)}・対角線${T(g)}の直方体の高さ`,
      ask: { text: `たて ${M(d.s)} cm、よこ ${M(w.s)} cm の直方体 $ABCDEFGH$ がある。対角線 $AG$ が ${M(g.s)} cm のとき、高さ $AE$ を求めよう。` },
      start: '直方体の高さ $AE$ を求める',
      pic: () => mk().solo(),
      solve() {
        const b = steps(),
          f = mk();
        b.start(ctr(`EF=${w.s}," "FG=${d.s}," "AG=${g.s}`), { label: '問題の図', goal: '直方体の高さ $AE$ を求める', desc: '#b{対角線 $AG$} の長さは分かっている。求めるのは、高さ $AE$', fig: f.solo({ lines: { AE: { pen: 'c', w: 3.2 } } }) });
        const eg = take(b, f, {
          legs: ['EF', 'FG'],
          hyp: 'EG',
          v: { EF: w, FG: d },
          goal: '底面の対角線 $EG$ を辺にもつ、直角三角形を見つける',
          desc: '$AE$ と $AG$ をつなぐ、底面の対角線 $EG$ に目をつける',
          say: (d.s === w.s ? '底面は正方形。' : '底面は長方形。') + '$△EFG$ は、$∠F=90°$ の直角三角形',
          quiz: askFirst('AE', 'EG', [
            ['BH', '$BH$ は $AG$ と同じ長さの対角線。$AE$ と $AG$ のはしをつなぐ線をさがそう'],
            ['AB', '$AB$ の長さは、もう分かっているよ'],
            ['CE', '$CE$ も箱の中を通る対角線。まず、面の上の線で考えよう'],
          ]),
        });
        const h = take(b, f, {
          legs: ['EG', 'AE'],
          hyp: 'AG',
          v: { EG: eg, AG: g },
          goal: '高さ $AE$ を辺にもつ、直角三角形を見つける',
          desc: '対角線 $AG$ が斜辺で、$AE$ と $EG$ が直角をはさむ',
          say: '$AE$ は底面に垂直。$△AEG$ は、$∠E=90°$ の直角三角形',
          why: whyPerp('AE', 'E', 'EG'),
          quiz: askTri('AE', 'AEG', [
            ['EFG', 'それは、さっき使った底面の三角形。$AE$ が入っていないよ'],
            ['AEF', '$AF$ の長さは、まだ分からないよ。長さが2つ分かっている三角形をさがそう'],
            ['AEH', '$AH$ の長さは、まだ分からないよ。長さが2つ分かっている三角形をさがそう'],
          ]),
          pwhy: null,
        });
        return fits(b.done({ answer: cm(h.s), check: `3つの辺の2乗をたすと $${sum3(d, w, h)}=${nMx(sqOf(g))}$。対角線の2乗 $${powMx(g.s)}=${nMx(sqOf(g))}$ と同じ！`, doneGoal: '高さが求まった！' }));
      },
    };
  },
};

/* ---- 直方体の中の2点 ---- */

type InK = 'am' | 'mn' | 'dm';
const half = (l: Len): Len => {
  const q = l.v[0];
  const r = lenOf([{ c: Q(q.c.n, q.c.d * 2), n: q.n }]);
  return { v: r.v, s: /\./.test(l.s) ? nMx(r.v[0].c, true) : r.s };
};
const inn: Part1 = {
  kind: {
    k: 'in',
    name: '直方体の中の線分',
    group: '対角線',
    sub: '辺の中点などを結ぶ線',
    form: 'たて {0} cm、よこ {1} cm、高さ {2} cm の\n直方体で、{a} の長さは？',
    f: ['たて', 'よこ', '高さ'].map((name) => ({ name, keys: ['root', 'frac'], ops: '.', size: 's' })),
    o: [
      {
        name: '線分',
        items: [
          { v: 'am', t: 'A と、FG の中点' },
          { v: 'dm', t: 'D と、BF の中点' },
          { v: 'mn', t: 'AB の中点と、FG の中点' },
        ],
      },
    ],
    ex: [vals('in', [4, 4, 4], ['am']), vals('in', [3, 4, 6], ['dm']), vals('in', [4, 6, 6], ['mn'])],
    note: '上の面が $ABCD$、$A$ の真下が $E$ の直方体',
  },
  read(v): Job {
    const [d, w, h] = ['たて', 'よこ', '高さ'].map((n, i) => rLen(v, i, n));
    const k = v.o[0] as InK;
    const un = k === 'am' ? 'AM' : k === 'dm' ? 'DM' : 'MN';
    const where = k === 'am' ? '$FG$ の中点を $M$' : k === 'dm' ? '$BF$ の中点を $M$' : '$AB$ の中点を $M$、$FG$ の中点を $N$';
    const line: Look = { lines: { [un]: DIAG } };
    const cubeQ = d.s === w.s && w.s === h.s;
    const nm = cubeQ ? '立方体' : '直方体';
    const mk = (): Fig =>
      boxFig(
        N(w),
        N(d),
        N(h),
        { labs: { EF: w.s, FG: d.s, AE: h.s }, names: `ABCDEFGH${k === 'mn' ? 'MN' : 'M'}`, dots: k === 'mn' ? 'MN' : 'M' },
        (p): Record<string, P3> => (k === 'am' ? { M: mid(p.F, p.G) } : k === 'dm' ? { M: mid(p.B, p.F) } : { M: mid(p.A, p.B), N: mid(p.F, p.G), P: mid(p.E, p.F) }),
        nm,
      );
    const size = cubeQ ? `1辺が ${M(w.s)} cm の立方体` : `たて ${M(d.s)} cm、よこ ${M(w.s)} cm、高さ ${M(h.s)} cm の直方体`;
    return {
      text: `${cubeQ ? `1辺${T(w)}の立方体` : `${T(d)}・${T(w)}・${T(h)}の直方体`}の中の線分${un}`,
      ask: { text: `${size} $ABCDEFGH$ で、${where} とする。線分 $${un}$ の長さを求めよう。` },
      start: `線分 $${un}$ の長さを求める`,
      pic: () => mk().solo(line),
      solve() {
        const b = steps(),
          f = mk();
        b.start(ctr(`EF=${w.s}," "FG=${d.s}," "AE=${h.s}`), { label: '問題の図', goal: `線分 $${un}$ の長さを求める`, desc: `${where} とした。#b{だいだいの $${un}$} は、${nm}の中を通っている`, fig: f.solo(line) });
        const halfStep = (n: string, of: string, l: Len, t: string): Len => {
          const x = half(l);
          b.add(eq(n, `${l.s}÷2=${x.s}`), { label: '中点までの長さを出す', goal: '中点で分けた、半分の長さを求める', desc: t, fig: f.set({ labs: { [of]: null, [n]: { v: x.s, hot: true } } }).solo(line), fresh: true });
          f.set({ labs: { [n]: x.s } });
          return x;
        };
        let x: Len;
        if (k === 'dm') {
          const bm = halfStep('BM', 'AE', h, `$BF$ は高さと同じ ${M(h.s)} cm。$M$ は真ん中なので、その半分`);
          const bd = take(b, f, {
            legs: ['AB', 'AD'],
            hyp: 'BD',
            v: { AB: w, AD: d },
            goal: '上の面の対角線 $BD$ を辺にもつ、直角三角形を見つける',
            desc: '$DM$ の真上にある、上の面の対角線 $BD$ に目をつける',
            say: (d.s === w.s ? '上の面は正方形。' : '上の面は長方形。') + '$△ABD$ は、$∠A=90°$ の直角三角形',
            why: whyFirst('BD', 'DM', '上の面', twoLines(f, 'BD', 'DM')),
            quiz: askFirst('DM', 'BD', [
              ['DF', '$DF$ は箱の中を通る対角線。$DM$ と $BM$ といっしょに三角形を作る線をさがそう'],
              ['AB', '$AB$ の長さは、もう分かっているよ'],
            ]),
          });
          x = take(b, f, {
            legs: ['BD', 'BM'],
            hyp: 'DM',
            v: { BD: bd, BM: bm },
            goal: '$DM$ を辺にもつ、直角三角形を見つける',
            desc: '求めた $BD$ と $BM$ で、$DM$ が斜辺の直角三角形ができる',
            say: '$BM$ は上の面に垂直。$△DBM$ は、$∠B=90°$ の直角三角形',
            why: whyPerp('BM', 'B', 'BD'),
            quiz: askTri('DM', 'DBM', [
              ['ABD', 'それは上の面の三角形。$DM$ は辺に入っていないよ'],
              ['ABM', '$ABM$ は手前の面の三角形。$D$ が入っていないよ'],
            ]),
            pwhy: whySum(w.s, d.s, bm.s, 'BD', 'DM'),
          });
          return fits(b.done({ answer: cm(x.s), check: `3つの長さの2乗を、いっぺんにたすと $${sum3(w, d, bm)}=${nMx(sqOf(x))}$。${M(powMx(x.s))} と同じ！`, doneGoal: `$${un}$ の長さが求まった！` }));
        }
        const end = k === 'am' ? 'M' : 'N',
          st = k === 'am' ? 'E' : 'P',
          top = k === 'am' ? 'A' : 'M';
        const fm = halfStep(`F${end}`, 'FG', d, `$${end}$ は $FG$ の真ん中なので、$FG$ の半分`);
        let pf = w;
        if (k === 'mn') {
          b.add(say('$M$ から底面に垂線 $MP$ を引く。$P$ は $EF$ の中点'), {
            label: '真下に垂線を引く',
            goal: '$MN$ を斜辺にするために、$M$ の真下の点をとる',
            desc: `$MP$ は高さと同じ ${M(h.s)} cm。$M$ の真下の $P$ も、$EF$ の真ん中`,
            fig: f.set({ names: 'ABCDEFGHMNP', dots: 'MNP', lines: { MP: { pen: 'c', w: 3 } }, labs: { AE: null, MP: h.s } }).solo({ lines: { ...line.lines, MP: { pen: 'c', w: 3, hot: true } } }),
            fresh: true,
            why: whyPerp('MP', 'P', 'PN'),
            quiz: choose('直角三角形を作るために、$M$ から引く線は？', '$M$ から、底面に垂直な線', [
              ['$M$ から、$C$ への線', '$MN$ を斜辺にする直角三角形を作りたい。直角は、どこにできるかな'],
              ['$M$ から、$G$ への線', '長さがすぐに分かる線をえらぼう。高さと同じになる線があるよ'],
            ]),
          });
          pf = halfStep('PF', 'EF', w, '$P$ は $EF$ の真ん中なので、$EF$ の半分');
        }
        const ph = take(b, f, {
          legs: [`${st}F`, `F${end}`],
          hyp: `${st}${end}`,
          v: { [`${st}F`]: pf, [`F${end}`]: fm },
          goal: `底面の線 $${st}${end}$ を辺にもつ、直角三角形を見つける`,
          desc: `$${un}$ の真下にある、底面の線 $${st}${end}$ に目をつける`,
          say: `底面は${d.s === w.s ? '正方形' : '長方形'}。$△${st}F${end}$ は、$∠F=90°$ の直角三角形`,
          why: whyFirst(`${st}${end}`, un, '底面', twoLines(f, `${st}${end}`, un)),
          quiz: askFirst(un, `${st}${end}`, [
            [k === 'am' ? 'AG' : 'FM', k === 'am' ? '$AG$ は、箱の対角線。$M$ を通っていないよ' : '$FM$ は手前の面の線。$MN$ と $MP$ といっしょに三角形を作る線は、どれかな'],
            ['EG', `$EG$ は $${end}$ を通っていないよ。$${un}$ の真下にある線をさがそう`],
          ]),
        });
        x = take(b, f, {
          legs: [`${st}${end}`, `${top}${st}`],
          hyp: `${top}${end}`,
          v: { [`${st}${end}`]: ph, [`${top}${st}`]: h },
          goal: `$${un}$ を辺にもつ、直角三角形を見つける`,
          desc: `求めた $${st}${end}$ と高さで、$${un}$ が斜辺の直角三角形ができる`,
          say: `$${top}${st}$ は底面に垂直。$△${top}${st}${end}$ は、$∠${st}=90°$ の直角三角形`,
          ...(k === 'mn' ? {} : { why: whyPerp('AE', 'E', 'EM') }),
          quiz: askTri(un, `${top}${st}${end}`, [
            [`${st}F${end}`, `それは、さっき使った底面の三角形。$${un}$ は辺に入っていないよ`],
            [`${top}F${end}`, `$${top}F$ の長さが、まだ分からないよ。長さが2つ分かっている三角形をさがそう`],
          ]),
          pwhy: whySum(pf.s, fm.s, h.s, `${st}${end}`, un),
        });
        return fits(b.done({ answer: cm(x.s), check: `3つの長さの2乗を、いっぺんにたすと $${sum3(pf, fm, h)}=${nMx(sqOf(x))}$。${M(powMx(x.s))} と同じ！`, doneGoal: `$${un}$ の長さが求まった！` }));
      },
    };
  },
};

export const DIAGS: Part1[] = [box, cube, side, inn];
export { cm2, num, plain };
