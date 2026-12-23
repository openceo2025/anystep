/* 角錐：正四角錐・長方形の底面の四角錐・正三角錐・正四面体の、高さ・体積・表面積。 */
import { choose, steps, why } from '../../kit/build.ts';
import { openPyr, pyramid, solidEls, type P3 } from '../../figure/solid.ts';
import { whySpecial } from '../../kit/pythag.ts';
import type { Kind } from '../../kit/theme.ts';
import { askTri, calcG, chooseVal, cm, cm2, cm3, ctr, eq, fin, fits, hypOf, legOf, M, N, nMx, powMx, quick, rLen, roughCm, shape, sqOf, T, take, UserError, vals, type Builder, type Job, type Len, type Ng, type Part1, type Rat, type Why } from './base.ts';
import { BCAM, mid } from './diag.ts';
import { Fig, planePane, solidPane, type Look, type Scene } from './fig.ts';
import { whyFoot, whyPerp, whySlant, whyThird } from './whys.ts';

const F1 = (name: string): Kind['f'][number] => ({ name, keys: ['root', 'frac'], ops: '.', size: 's' });
export const halfOf = (l: Len): Len => {
  const x = fin(`[1/2]×(${l.s})`.replace(/\((\d+(?:\.\d+)?)\)/, '$1').replace(/\((.*)\)/, '$1'));
  return /\d\.\d/.test(l.s) ? { v: x.v, s: dec(x) } : x;
};
const dec = (x: Len): string => (x.v.length === 1 && x.v[0].n === 1 && 1000 % x.v[0].c.d === 0 ? nMx(x.v[0].c, true) : x.s);
/** 底面積：a×b */
const mulS = (...s: string[]): string => s.join('×');

/** 体積の手。S は底面積、h は高さ */
export function volume(b: Builder, f: Fig, S: Len, h: Len, hn: string, base: string | null, o: { bad?: readonly (readonly [string, string] | null)[] } = {}): Len {
  return calcG(b, `[1/3]×${S.s}×${h.s}`, {
    label: '体積を求める',
    goal: '底面積と高さから、体積を求める',
    first: `錐の体積は $[1/3]×$底面積$×$高さ。高さは $${hn}=${h.s}$`,
    left: '\\V',
    q: '体積は、どれ？',
    unit: "'cm'^3",
    ng: [[mulS(S.s, h.s), '柱の体積になっているよ。錐なら、もう1つかけるものがある'], ...(o.bad ?? [])],
    why: whyThird(),
    fig: f.solo({ fills: base ? [{ id: 'base', p: base, pen: 'a', fill: 0.3, line: false }] : [], lines: { [hn]: { pen: 'c', w: 3.4, hot: true } } }),
  });
}

/* ---- 正四角錐・四角錐 ---- */

export function quadFig(a: number, d: number, h: number, look: Look, name: string): Fig {
  const [x, y, z] = shape(a, d, h);
  const s = pyramid([[0, 0], [x, 0], [x, y], [0, y]], [x / 2, y / 2, z]);
  const p: Record<string, P3> = Object.fromEntries([...'ABCDO'].map((n, i) => [n, s.v[i]]));
  p.H = [x / 2, y / 2, 0];
  p.M = mid(p.B, p.C);
  return new Fig(solidPane(p, BCAM, solidEls('s', s, { cam: BCAM, fill: 0.05 }), `${name} OABCD の見取図`), { names: 'ABCDO', ...look });
}
const OH: Look = { names: 'ABCDOH', lines: { OH: { pen: 'c', w: 3 } } };
/** 底面の対角線 AC → その半分 AH */
function halfDiag(b: Builder, f: Fig, w: Len, d: Len, un: string, sq: boolean): Len {
  const ac = take(b, f, {
    legs: ['AB', 'BC'],
    hyp: 'AC',
    v: { AB: w, BC: d },
    goal: '底面の対角線 $AC$ を辺にもつ、直角三角形を見つける',
    desc: '$H$ は底面の対角線の交点。まず、対角線 $AC$ の長さを出す',
    say: `底面は${sq ? '正方形' : '長方形'}。$△ABC$ は、$∠B=90°$ の直角三角形`,
    why: whyFoot('OA', 4, sq),
    quiz: choose(`$${un}$ のために、先に求める長さは？`, '底面の対角線 $AC$', [
      ['側面の三角形の高さ', `$${un}$ と $H$ をふくむ三角形を考えよう。底面の上の長さが、1つ要るよ`],
      ['底面のまわりの長さ', 'まわりの長さは、直角三角形の辺にはならないよ'],
    ]),
    look: { lines: { OH: { pen: 'c', w: 2.4, dash: true } } },
  });
  const ah = halfOf(ac);
  f.set({ labs: { AC: null }, lines: { AC: { pen: 'g', w: 1.8 } } });
  b.add(eq('AH', `[${ac.s}/2]=${ah.s}`), {
    label: '対角線を半分にする',
    goal: '$AC$ の半分の、$AH$ の長さを求める',
    desc: '対角線は、真ん中の $H$ で2等分される',
    fresh: true,
    fig: f.set({ labs: { AH: { v: ah.s, pen: 'a' } } }).solo({ lines: { AH: { pen: 'a', w: 3.4, hot: true } } }),
    quiz: chooseVal('$AH$ の長さは、どれ？', M(ah.s), [
      [M(ac.s), 'それは対角線 $AC$ ぜんぶの長さ。$H$ は真ん中の点だよ'],
      [M(halfOf(w).s), 'それは底面の辺の半分。$AH$ は、対角線の半分だよ'],
      [M(fin(`${ac.s}×2`).s), '$H$ は $AC$ の真ん中。長くなるかな、短くなるかな'],
    ]),
  });
  return ah;
}
const triOHA = (b: Builder, f: Fig, v: Record<string, Len>, un: string): Len =>
  take(b, f, {
    legs: ['AH', 'OH'],
    hyp: 'OA',
    v,
    goal: `$${un}$ を辺にもつ、直角三角形を見つける`,
    desc: un === 'OH' ? '斜辺は $OA$。直角をはさむ辺の $AH$ は、いま求めた' : '求めた $AH$ と高さ $OH$ で、$OA$ が斜辺の直角三角形ができる',
    say: '$OH$ は底面に垂直。$△OHA$ は、$∠H=90°$ の直角三角形',
    why: whyPerp('OH', 'H', 'AH'),
    quiz: askTri(un, 'OHA', [
      ['OAB', '$OAB$ は側面の三角形。直角三角形ではないよ'],
      ['ABC', 'それは、さっき使った底面の三角形。$O$ が入っていないよ'],
      ['OAC', '$OAC$ は、直角三角形とはかぎらないよ。その半分なら、どうかな'],
    ]),
    pwhy: null,
    look: { lines: { OH: { pen: 'c', w: 3 } } },
  });
const OM: Look = { names: 'ABCDOM' };
/** 正四角錐を、底面のまわりに開く図 */
function netScene(t: number): Scene {
  const n = openPyr('n', [[-1, -1], [1, -1], [1, 1], [-1, 1]], [0, 0, 1.5], t);
  const w = planePane('w', {}, t === 1 ? '正四角錐の展開図。正方形のまわりに、合同な二等辺三角形が4つ' : '正四角錐を開いているところ', { body: n.els, ext: [[n.view.x0, n.view.y0], [n.view.x1, n.view.y1]] });
  return new Fig(w, {}, { h: 176, mar: [6, 6, 6, 6] }).solo();
}
/** 側面の高さから、表面積 */
function surface(b: Builder, f: Fig, a: Len, om: Len, n: number): { S: Len; side: Len } {
  const one = calcG(b, `[1/2]×${a.s}×${om.s}`, {
    label: '側面1つの面積を求める',
    goal: '側面の三角形1つの面積を求める',
    first: `底辺 $BC=${a.s}$、高さ $OM=${om.s}$ の三角形`,
    unit: "'cm'^2",
    q: '側面の三角形1つの面積は？',
    ng: [[mulS(a.s, om.s), '三角形の面積だよ。半分にするのを、わすれていないかな'], null],
    fig: f.solo({ fills: [{ id: 'sd', p: 'O B C', pen: 'b', fill: 0.34, line: false }] }),
  });
  const base = calcG(b, mulS(a.s, a.s), { label: '底面積を求める', goal: '底面の正方形の面積を求める', first: `1辺が ${M(a.s)} cm の正方形`, unit: "'cm'^2", fig: f.solo({ fills: [{ id: 'base', p: 'A B C D', pen: 'a', fill: 0.34, line: false }] }) });
  const side = fin(mulS(one.s, String(n)));
  const src = `${side.s}+${base.s}`;
  b.add(eq('"側面積"', `${one.s}×${n}=${side.s}`), {
    label: '側面をぜんぶたす',
    goal: '同じ三角形が、いくつあるかを数える',
    desc: `合同な三角形が、ぐるっと4つある`,
    fresh: true,
    why: why('なぜ、4倍すればいいの？', '底面は正方形、ほかの辺もどれも等しい。だから、側面は**3辺がそれぞれ等しい**、合同な二等辺三角形になる。', [
      { play: [0, 0.5, 1].map((t) => netScene(t)), note: '側面を開くと、同じ形の三角形が4つ、正方形のまわりにならぶ（展開図）', ms: 900 },
    ]),
    fig: f.solo({ fills: ['O A B', 'O B C', 'O C D', 'O D A'].map((p, i) => ({ id: `sd${i}`, p, pen: 'b' as const, fill: 0.16, line: false })) }),
  });
  const S = calcG(b, src, {
    label: '表面積を求める',
    goal: '側面積と底面積をたす',
    first: `側面積 $${side.s}$ と、底面積 $${base.s}$ をたす`,
    unit: "'cm'^2",
    q: '表面積は、どれ？',
    ng: [
      [side.s, '底面をたすのを、わすれていないかな'],
      [`${one.s}+${base.s}`, '側面の三角形は、1つだけではないよ'],
      [`${side.s}+${base.s}×2`, '錐の底面は、1つだけだよ'],
    ],
    fig: f.solo({ fills: [...['O A B', 'O B C', 'O C D', 'O D A'].map((p, i) => ({ id: `sd${i}`, p, pen: 'b' as const, fill: 0.16, line: false })), { id: 'base', p: 'A B C D', pen: 'a' as const, fill: 0.3, line: false }] }),
  });
  return { S, side };
}
/** 表面積のたしかめ：側面の4つの三角形を、底辺をつなげて1つの三角形と見る（高さがどれも OM なので、底辺をまとめてたせる） */
function sideCheck(a: Len, om: Len, S: Len): string {
  const round = fin(`4×${a.s}`),
    side = fin(`[1/2]×${round.s}×${om.s}`),
    base = fin(mulS(a.s, a.s));
  return `側面の4つの三角形は、高さがどれも $${om.s}$。底辺をまとめると、$[1/2]×${round.s}×${om.s}=${side.s}$。底面積 $${base.s}$ をたすと $${S.s}$ で、同じ！`;
}
/** 高さのたしかめ：側面の高さ OM² を2通りで出す */
const checkH = (l: Len, h: Len, a: Len): string => {
  const q = halfOf(a);
  const z = nMx(sqOf(legOf(l, q)));
  return `辺 $BC$ の真ん中を $M$ として、$OM^2$ を2通りで出す。側面で $${powMx(l.s)}-${powMx(q.s)}=${z}$、立体の中で $${powMx(h.s)}+${powMx(q.s)}=${z}$。同じになる！`;
};
const PW = { h: '高さ', v: '体積', s: '表面積', e: 'OA の長さ' } as const;

const pyr: Part1 = {
  kind: {
    k: 'pyr',
    name: '正四角錐',
    group: '角錐・円錐',
    sub: '高さ・体積・表面積',
    form: '底面の1辺が {0} cm、\n{a}が {1} cm の正四角錐の{b}は？',
    f: [F1('底面の1辺'), F1('2つめの長さ')],
    o: [
      { name: 'わかっているもの', items: [{ v: 'edge', t: 'ほかの辺' }, { v: 'high', t: '高さ' }] },
      { name: '求めるもの', items: [{ v: 'h', t: '高さ' }, { v: 'v', t: '体積' }, { v: 's', t: '表面積' }, { v: 'e', t: 'ほかの辺の長さ' }] },
    ],
    ex: [vals('pyr', [6, 9], ['edge', 'h']), vals('pyr', [4, 6], ['edge', 'v']), vals('pyr', [6, 5], ['edge', 's']), vals('pyr', [6, 4], ['high', 's']), vals('pyr', [8, 7], ['high', 'e'])],
    note: '底面が正方形で、ほかの4つの辺が等しい四角錐',
  },
  read(v): Job {
    const g = v.o[0] as 'edge' | 'high',
      w = v.o[1] as keyof typeof PW;
    const a = rLen(v, 0, '底面の1辺'),
      l0 = rLen(v, 1, g === 'edge' ? 'ほかの辺' : '高さ');
    if ((g === 'edge' && w === 'e') || (g === 'high' && w === 'h')) throw new UserError('求めるものが、もう分かっている長さと同じです。ほかのものをえらんでください');
    const ah0 = halfOf(hypOf(a, a));
    if (g === 'edge' && N(l0) <= N(ah0) + 1e-9) throw new UserError(`この長さだと、4つの辺が上でとどきません。ほかの辺を、${roughCm(ah0)} より長くしてください`);
    const h0 = g === 'high' ? l0 : legOf(l0, ah0);
    const mk = (): Fig => quadFig(N(a), N(a), N(h0), { labs: { AB: a.s, ...(g === 'edge' ? { OC: l0.s } : { OH: { v: l0.s, pen: 'c' } }) }, ...(g === 'high' ? OH : {}) }, '正四角錐');
    const gt = g === 'edge' ? 'ほかの辺' : '高さ',
      wt = w === 'e' ? '$OA$ の長さ' : PW[w],
      solid = w === 'e' ? '正四角錐の、' : '正四角錐の';
    return {
      text: `底面の1辺${T(a)}・${gt}${T(l0)}の正四角錐の${w === 'e' ? 'ほかの辺' : PW[w]}`,
      ask: { text: `底面が1辺 ${M(a.s)} cm の正方形で、${g === 'edge' ? `ほかの辺がどれも ${M(l0.s)} cm` : `高さが ${M(l0.s)} cm`} の正四角錐 $OABCD$ がある。${wt}を求めよう。` },
      start: `${solid}${wt}を求める`,
      pic: () => mk().solo(),
      solve() {
        const b = steps(),
          f = mk();
        const needH = g === 'edge' && (w === 'h' || w === 'v');
        b.start(ctr(`AB=${a.s}," "${g === 'edge' ? 'OA' : 'OH'}=${l0.s}`), {
          label: '問題の図',
          goal: `${solid}${wt}を求める`,
          desc: w === 's' ? '表面積は、底面の正方形1つと、側面の三角形4つの和' : g === 'edge' ? '高さは、頂点 $O$ から底面に垂直に下ろした線の長さ' : '底面に垂直な $OH$ が、立体の高さ',
          fig: f.solo(needH ? OH : {}),
        });
        if (w === 's') {
          f.set(OM);
          const m = halfOf(a);
          let om: Len;
          if (g === 'edge') {
            f.set({ labs: { BM: { v: m.s, pen: 'a' } }, lines: { OM: { pen: 'c', w: 2.4, dash: true } } });
            om = take(b, f, {
              legs: ['BM', 'OM'],
              hyp: 'OB',
              v: { BM: m, OB: l0 },
              goal: '側面の三角形の高さ $OM$ を求める',
              desc: `側面は二等辺三角形。$M$ は $BC$ の真ん中なので、$BM=${m.s}$`,
              say: '側面の $△OBC$ の高さを $OM$ とする。$△OMB$ は、$∠M=90°$ の直角三角形',
              why: whySlant('OH', 'OM'),
              quiz: askTri('OM', 'OMB', [
                ['OBC', '$OBC$ は側面の二等辺三角形。直角は無いよ。高さで半分に分けてみよう'],
                ['ABC', '$ABC$ は底面の三角形。$OM$ が入っていないよ'],
              ]),
            });
          } else {
            f.set({ names: 'ABCDOHM', labs: { HM: { v: m.s, pen: 'a' } } });
            om = take(b, f, {
              legs: ['HM', 'OH'],
              hyp: 'OM',
              v: { HM: m, OH: l0 },
              goal: '側面の三角形の高さ $OM$ を求める',
              desc: `$M$ は $BC$ の真ん中。$H$ は正方形の真ん中なので、$HM$ は1辺の半分で $${m.s}$`,
              say: '$OH$ は底面に垂直。$△OHM$ は、$∠H=90°$ の直角三角形',
              why: whySlant('OH', 'OM'),
              quiz: askTri('OM', 'OHM', [
                ['OBC', '$OBC$ は側面の二等辺三角形。分かっている高さ $OH$ が入っていないよ'],
                ['ABC', '$ABC$ は底面の三角形。$OM$ が入っていないよ'],
              ]),
            });
          }
          const r = surface(b, f, a, om, 4);
          return fits(b.done({ answer: cm2(r.S.s), check: sideCheck(a, om, r.S), doneGoal: '表面積が求まった！' }));
        }
        let h = l0;
        if (needH || w === 'e') {
          f.set(OH);
          const ah = halfDiag(b, f, a, a, w === 'e' ? 'OA' : 'OH', true);
          if (w === 'e') {
            const e = triOHA(b, f, { AH: ah, OH: l0 }, 'OA');
            return fits(b.done({ answer: cm(e.s), check: checkH(e, l0, a), doneGoal: '辺の長さが求まった！' }));
          }
          h = triOHA(b, f, { AH: ah, OA: l0 }, 'OH');
          if (w === 'h') return fits(b.done({ answer: cm(h.s), check: checkH(l0, h, a), doneGoal: '高さが求まった！' }));
          /* もう使わない AH の数は消す（AB の数とならんで、迷うので） */
          f.set({ labs: { AH: null } });
        }
        const S = calcG(b, mulS(a.s, a.s), { label: '底面積を求める', goal: '底面の正方形の面積を求める', first: `1辺が ${M(a.s)} cm の正方形`, unit: "'cm'^2", ng: [[`${a.s}×4`, 'それは、まわりの長さだよ']], q: '底面積は、どれ？', fig: f.solo({ fills: [{ id: 'base', p: 'A B C D', pen: 'a', fill: 0.34, line: false }] }) });
        const V = volume(b, f, S, h, 'OH', 'A B C D', { bad: [g === 'edge' ? [`[1/3]×${S.s}×${l0.s}`, '$OA$ は高さではないよ。高さは、底面に垂直な $OH$'] : null, [`[1/2]×${S.s}×${h.s}`, '三角形の面積の $[1/2]$ と、まざっていないかな']] });
        return fits(b.done({ answer: cm3(V.s), check: `3倍すると $${V.s}×3=${fin(`${V.s}×3`).s}$。底面と高さが同じ直方体の体積 $${S.s}×${h.s}=${fin(`${S.s}×${h.s}`).s}$ と同じ！`, doneGoal: '体積が求まった！' }));
      },
    };
  },
};

const rpyr: Part1 = {
  kind: {
    k: 'rpyr',
    name: '底面が長方形の錐',
    group: '角錐・円錐',
    sub: 'ほかの辺がどれも等しい',
    form: '底面が、たて {0} cm、よこ {1} cm の長方形で、\nほかの辺がどれも {2} cm の四角錐の{a}は？',
    f: [F1('たて'), F1('よこ'), F1('ほかの辺')],
    o: [{ name: '求めるもの', items: [{ v: 'h', t: '高さ' }, { v: 'v', t: '体積' }] }],
    ex: [vals('rpyr', [6, 8, 13], ['v']), vals('rpyr', [4, 8, 6], ['v']), vals('rpyr', [2, 4, 5], ['h'])],
  },
  read(v): Job {
    const d = rLen(v, 0, 'たて'),
      w = rLen(v, 1, 'よこ'),
      l = rLen(v, 2, 'ほかの辺');
    const want = v.o[0] as 'h' | 'v';
    const ah0 = halfOf(hypOf(w, d));
    if (N(l) <= N(ah0) + 1e-9) throw new UserError(`この長さだと、4つの辺が上でとどきません。ほかの辺を、${roughCm(ah0)} より長くしてください`);
    const h0 = legOf(l, ah0);
    const mk = (): Fig => quadFig(N(w), N(d), N(h0), { labs: { AB: w.s, BC: d.s, OA: l.s } }, '四角錐');
    return {
      text: `底面が${T(d)}×${T(w)}、ほかの辺${T(l)}の四角錐の${PW[want]}`,
      ask: { text: `底面が、たて ${M(d.s)} cm、よこ ${M(w.s)} cm の長方形で、ほかの辺がどれも ${M(l.s)} cm の四角錐 $OABCD$ がある。${PW[want]}を求めよう。` },
      start: `四角錐の${PW[want]}を求める`,
      pic: () => mk().solo(),
      solve() {
        const b = steps(),
          f = mk();
        b.start(ctr(`AB=${w.s}," "BC=${d.s}," "OA=${l.s}`), { label: '問題の図', goal: `四角錐の${PW[want]}を求める`, desc: '高さは、頂点 $O$ から底面に垂直に下ろした線 $OH$ の長さ', fig: f.solo(OH) });
        f.set(OH);
        const ah = halfDiag(b, f, w, d, 'OH', false);
        const h = triOHA(b, f, { AH: ah, OA: l }, 'OH');
        if (want === 'h') return fits(b.done({ answer: cm(h.s), check: checkR(l, h, w, d), doneGoal: '高さが求まった！' }));
        /* もう使わない AH の数は消す（AB の数とならんで、迷うので） */
        f.set({ labs: { AH: null } });
        const S = calcG(b, mulS(d.s, w.s), { label: '底面積を求める', goal: '底面の長方形の面積を求める', first: `たて ${M(d.s)} cm、よこ ${M(w.s)} cm の長方形`, unit: "'cm'^2", fig: f.solo({ fills: [{ id: 'base', p: 'A B C D', pen: 'a', fill: 0.34, line: false }] }) });
        const V = volume(b, f, S, h, 'OH', 'A B C D', { bad: [[`[1/3]×${S.s}×${l.s}`, '$OA$ は高さではないよ。高さは、底面に垂直な $OH$'], [`[1/2]×${S.s}×${h.s}`, '三角形の面積の $[1/2]$ と、まざっていないかな']] });
        return fits(b.done({ answer: cm3(V.s), check: `3倍すると $${V.s}×3=${fin(`${V.s}×3`).s}$。底面と高さが同じ直方体の体積 $${S.s}×${h.s}=${fin(`${S.s}×${h.s}`).s}$ と同じ！`, doneGoal: '体積が求まった！' }));
      },
    };
  },
};
/** 長方形の底面のとき：BC の中点 M で、OM² を2通りに出す（BM は BC の半分、HM は AB の半分） */
function checkR(l: Len, h: Len, w: Len, d: Len): string {
  const bm = halfOf(d),
    hm = halfOf(w);
  const z = nMx(sqOf(legOf(l, bm)));
  return `辺 $BC$ の真ん中を $M$ として、$OM^2$ を2通りで出す。側面で $${powMx(l.s)}-${powMx(bm.s)}=${z}$、立体の中で $${powMx(h.s)}+${powMx(hm.s)}=${z}$。同じになる！`;
}

/* ---- 正三角錐・正四面体 ---- */

function triFig(a: number, h: number, look: Look, name: string): Fig {
  /* 底面 BCD：BC が手前、D が奥 */
  const r3 = Math.sqrt(3);
  const [x, z] = shape(a, h);
  const s = pyramid([[0, 0], [x, 0], [x / 2, (x * r3) / 2]], [x / 2, (x * r3) / 6, z]);
  const p: Record<string, P3> = Object.fromEntries([...'BCDA'].map((n, i) => [n, s.v[i]]));
  p.H = [x / 2, (x * r3) / 6, 0];
  p.M = [x / 2, 0, 0];
  const cam = { yaw: -14, pitch: 24 };
  return new Fig(solidPane(p, cam, solidEls('s', s, { cam, fill: 0.05 }), `${name} ABCD の見取図`), { names: 'ABCD', ...look });
}
const why30: Why = why('なぜ、角 HBM は 30° なの？', '$H$ は正三角形の真ん中。$BH$ は、$60°$ の角 $B$ を**ちょうど半分**に分けている。', [
  {
    fig: new Fig({ id: 's', p: { B: [0, 0], C: [2, 0], D: [1, Math.sqrt(3)], H: [1, Math.sqrt(3) / 3], M: [1, 0] }, body: [], alt: '真上から見た底面の正三角形。真ん中の H と、3つの頂点を結んだ図' }, {}, { h: 176 }).solo({
      fills: [{ id: 'a', p: 'B C D', pen: 'g', fill: 0.08 }],
      lines: { HC: { w: 1.6 }, HD: { w: 1.6 } },
      tri: { id: 't', legs: ['BM', 'HM'], hyp: 'BH' },
      angs: [{ a: 'HBM', v: '30°', r: 22 }],
    }),
    note: '真ん中と頂点を結ぶと、同じ形の三角形が3つ。左右も対称',
  },
  { text: '$∠M=90°$、$∠B=30°$ なので、$△HBM$ は $30°$・$60°$・$90°$ の三角形。3辺の比 $1:2:√{3}$ が使える。' },
]);
function solveTri(b: Builder, f: Fig, a: Len, l: Len, want: 'h' | 'v'): { h: Len; S?: Len; V?: Len } {
  const m = halfOf(a);
  f.set({ names: 'ABCDHM', lines: { AH: { pen: 'c', w: 3 } }, labs: { BM: { v: m.s, pen: 'a' } } });
  const bh = take(b, f, {
    legs: ['BM', 'HM'],
    hyp: 'BH',
    v: { BM: m },
    want: 'BH',
    ratio: { t: '30', part: ['√3', '1', '2'], why: whySpecial('30') },
    goal: '底面の線 $BH$ を辺にもつ、直角三角形を見つける',
    desc: `$H$ は底面の真ん中、$M$ は $BC$ の真ん中。$BM=${m.s}$`,
    say: '$△HBM$ は、$∠M=90°$、$∠B=30°$ の直角三角形',
    why: why30,
    quiz: choose('$AH$ のために、先に求める長さは？', '底面の上の $BH$', [
      ['側面の三角形の高さ', '$A$ と $H$ をふくむ直角三角形を作りたい。底面の上の長さが1つ要るよ'],
      ['底面のまわりの長さ', 'まわりの長さは、直角三角形の辺にはならないよ'],
    ]),
  });
  f.set({ labs: { BM: null } });
  /* 体積までもとめるときは、手が長くなるので、2回目の三平方の定理は短く書く */
  const h = want === 'v' ? quick(b, f, {
    legs: ['BH', 'AH'],
    hyp: 'AB',
    v: { BH: bh, AB: l },
    label: '高さを求める',
    goal: '$△AHB$ で、高さ $AH$ を求める',
    desc: '$AH$ は底面に垂直。$△AHB$ は $∠H=90°$ で、斜辺は $AB$',
    why: whyFoot(l.s, 3),
  }) : take(b, f, {
    legs: ['BH', 'AH'],
    hyp: 'AB',
    v: { BH: bh, AB: l },
    goal: '高さ $AH$ を辺にもつ、直角三角形を見つける',
    desc: '斜辺は $AB$。直角をはさむ辺の $BH$ は、いま求めた',
    say: '$AH$ は底面に垂直。$△AHB$ は、$∠H=90°$ の直角三角形',
    why: whyFoot(l.s, 3),
    quiz: askTri('AH', 'AHB', [
      ['ABC', '$ABC$ は側面の三角形。直角三角形ではないよ'],
      ['HBM', 'それは、さっき使った底面の三角形。$A$ が入っていないよ'],
      ['ABM', '$ABM$ は側面の中の三角形。$AM$ は側面の高さで、立体の高さではないよ'],
    ]),
  });
  if (want === 'h') return { h };
  const dm = fin(`${m.s}×√{3}`);
  b.add(eq('DM', `${m.s}×√{3}=${dm.s}`), {
    label: '底面の三角形の高さ',
    goal: '底面の正三角形の高さ $DM$ を求める',
    desc: `$△DBM$ も $30°$・$60°$・$90°$ の三角形。$DM$ は $BM$ の $√{3}$ 倍`,
    fresh: true,
    fig: f.solo({ labs: { DM: { v: dm.s, pen: 'c', hot: true }, BM: { v: m.s, pen: 'a' }, BH: null }, lines: { DM: { pen: 'c', w: 3.4, hot: true }, BH: null } }),
    why: whySpecial('30'),
  });
  const S = calcG(b, `[1/2]×${a.s}×${dm.s}`, { label: '底面積を求める', goal: '底面の正三角形の面積を求める', first: `底辺 $BC=${a.s}$、高さ $DM=${dm.s}$ の三角形`, unit: "'cm'^2", fig: f.solo({ fills: [{ id: 'base', p: 'B C D', pen: 'a', fill: 0.34, line: false }], labs: { BH: null } }) });
  const V = volume(b, f, S, h, 'AH', 'B C D', { bad: [[`[1/3]×${S.s}×${l.s}`, `$AB$ は高さではないよ。高さは、底面に垂直な $AH$`], [`[1/2]×${S.s}×${h.s}`, '三角形の面積の $[1/2]$ と、まざっていないかな']] });
  return { h, S, V };
}
const triCheckH = (a: Len, l: Len, h: Len): string => {
  const m = halfOf(a),
    hm = fin(`${m.s}÷√{3}`),
    z = nMx(sqOf(legOf(l, m)));
  return `$AM^2$ を2通りで出す。側面で $${powMx(l.s)}-${powMx(m.s)}=${z}$。立体の中では、$HM=${hm.s}$ なので $${powMx(h.s)}+${powMx(hm.s)}=${z}$。同じになる！`;
};
const triCheckV = (V: Len, S: Len, h: Len): string => `3倍すると $${V.s}×3=${fin(`${V.s}×3`).s}$。底面と高さが同じ三角柱の体積 $${S.s}×${h.s}=${fin(`${S.s}×${h.s}`).s}$ と同じ！`;

const tet: Part1 = {
  kind: {
    k: 'tet',
    name: '正四面体',
    group: '角錐・円錐',
    sub: 'どの面も同じ正三角形',
    form: '1辺が {0} cm の正四面体の{a}は？',
    f: [F1('1辺')],
    o: [{ name: '求めるもの', items: [{ v: 'h', t: '高さ' }, { v: 'v', t: '体積' }, { v: 's', t: '表面積' }] }],
    ex: [vals('tet', [6], ['h']), vals('tet', [6], ['v']), vals('tet', [4], ['s'])],
  },
  read(v): Job {
    const a = rLen(v, 0, '1辺'),
      w = v.o[0] as 'h' | 'v' | 's';
    const mk = (): Fig => triFig(1, Math.sqrt(2 / 3), { labs: { AC: a.s } }, '正四面体');
    return {
      text: `1辺${T(a)}cmの正四面体の${PW[w]}`,
      ask: { text: `1辺が ${M(a.s)} cm の正四面体 $ABCD$ がある。${w === 'h' ? '頂点 $A$ から底面 $BCD$ までの高さ' : PW[w]}を求めよう。` },
      start: `正四面体の${PW[w]}を求める`,
      pic: () => mk().solo(),
      solve() {
        const b = steps(),
          f = mk();
        b.start(ctr(`AB=BC=CD=${a.s}`), { label: '問題の図', goal: `正四面体の${PW[w]}を求める`, desc: w === 's' ? '正四面体の面は、4つの合同な正三角形' : '正四面体は、どの辺も同じ長さ。高さは、$A$ から底面に垂直に下ろした $AH$', fig: f.solo(w === 's' ? {} : { names: 'ABCDH', lines: { AH: { pen: 'c', w: 3 } } }) });
        if (w === 's') {
          const m = halfOf(a);
          f.set({ names: 'ABCDM', labs: { BM: { v: m.s, pen: 'a' } }, lines: { AM: { pen: 'c', w: 2.4 } } });
          const am = take(b, f, {
            legs: ['BM', 'AM'],
            hyp: 'AB',
            v: { BM: m, AB: a },
            goal: '面の正三角形の高さ $AM$ を求める',
            desc: `$M$ は $BC$ の真ん中。$BM=${m.s}$`,
            say: '$△AMB$ は、$∠M=90°$ の直角三角形',
            why: why('なぜ、M は BC の真ん中なの？', '正三角形を高さ $AM$ で切ると、**合同な直角三角形が2つ**できる。だから、底辺はちょうど半分になる。', [{ lines: [ctr(`BM=CM=${m.s}`)], note: '$AB=AC$、$AM$ は共通、$∠M=90°$ なので、2つの直角三角形は合同' }]),
            quiz: askTri('AM', 'AMB', [
              ['ABC', '$ABC$ は正三角形。直角は無いよ。高さで半分に分けてみよう'],
              ['BCD', '$BCD$ は底面の正三角形。$AM$ が入っていないよ'],
            ]),
          });
          const one = calcG(b, `[1/2]×${a.s}×${am.s}`, { label: '面1つの面積を求める', goal: '正三角形1つの面積を求める', first: `底辺 $BC=${a.s}$、高さ $AM=${am.s}$`, unit: "'cm'^2", q: '正三角形1つの面積は？', ng: [[mulS(a.s, am.s), '三角形の面積だよ。半分にするのを、わすれていないかな'], [`[1/2]×${a.s}×${a.s}`, '高さは辺の長さではなく、$AM$ だよ']], fig: f.solo({ fills: [{ id: 'sd', p: 'A B C', pen: 'b', fill: 0.34, line: false }] }) });
          const S = calcG(b, `${one.s}×4`, { label: '4つの面をたす', goal: '同じ正三角形が、いくつあるかを数えてかける', first: '合同な正三角形が4つ', unit: "'cm'^2", q: '表面積は、どれ？', ng: [[`${one.s}×3`, '底面をたすのを、わすれていないかな'], [`${one.s}×6`, '6つあるのは辺の数。面はいくつかな']], fig: f.solo({ fills: ['A B C', 'A C D', 'A B D', 'B C D'].map((p, i) => ({ id: `sd${i}`, p, pen: i === 3 ? ('a' as const) : ('b' as const), fill: 0.2, line: false })) }), why: why('面は、いくつあるの？', '「四面体」は、**面が4つ**の立体。', [{ text: '側面が3つと、底面が1つ。正四面体では、4つとも同じ正三角形になっている。' }, { lines: [ctr('3+1=4')] }]) });
          return fits(b.done({ answer: cm2(S.s), check: `側面3つと底面1つに分けてもよい。$${fin(`${one.s}×3`).s}+${one.s}=${S.s}$ で、同じ！`, doneGoal: '表面積が求まった！' }));
        }
        const r = solveTri(b, f, a, a, w);
        return fits(b.done(w === 'h' ? { answer: cm(r.h.s), check: triCheckH(a, a, r.h), doneGoal: '高さが求まった！' } : { answer: cm3(r.V!.s), check: triCheckV(r.V!, r.S!, r.h), doneGoal: '体積が求まった！' }));
      },
    };
  },
};
const tpyr: Part1 = {
  kind: {
    k: 'tpyr',
    name: '正三角錐',
    group: '角錐・円錐',
    sub: '底面が正三角形',
    form: '底面の1辺が {0} cm、ほかの辺が {1} cm の\n正三角錐の{a}は？',
    f: [F1('底面の1辺'), F1('ほかの辺')],
    o: [{ name: '求めるもの', items: [{ v: 'h', t: '高さ' }, { v: 'v', t: '体積' }] }],
    ex: [vals('tpyr', [6, 4], ['h']), vals('tpyr', [6, 5], ['v']), vals('tpyr', ['3√3', 5], ['v'])],
    note: '底面が正三角形で、ほかの3つの辺が等しい三角錐',
  },
  read(v): Job {
    const a = rLen(v, 0, '底面の1辺'),
      l = rLen(v, 1, 'ほかの辺'),
      w = v.o[0] as 'h' | 'v';
    const bh = fin(`[${a.s}/√{3}]`.replace(/^\[\[(.+)\/(\d+)\]\/√\{3\}\]$/, '[$1/$2]÷√{3}'));
    if (N(l) <= N(bh) + 1e-9) throw new UserError(`この長さだと、3つの辺が上でとどきません。ほかの辺を、${roughCm(bh)} より長くしてください`);
    const mk = (): Fig => triFig(N(a), N(legOf(l, bh)), { labs: { BC: a.s, AC: l.s } }, '正三角錐');
    return {
      text: `底面の1辺${T(a)}・ほかの辺${T(l)}の正三角錐の${PW[w]}`,
      ask: { text: `底面が1辺 ${M(a.s)} cm の正三角形で、ほかの辺がどれも ${M(l.s)} cm の正三角錐 $ABCD$ がある。${PW[w]}を求めよう。` },
      start: `正三角錐の${PW[w]}を求める`,
      pic: () => mk().solo(),
      solve() {
        const b = steps(),
          f = mk();
        b.start(ctr(`BC=${a.s}," "AB=${l.s}`), { label: '問題の図', goal: `正三角錐の${PW[w]}を求める`, desc: '高さは、頂点 $A$ から底面に垂直に下ろした $AH$。$H$ は底面の真ん中', fig: f.solo({ names: 'ABCDH', lines: { AH: { pen: 'c', w: 3 } } }) });
        f.set({ labs: { BC: null } });
        const r = solveTri(b, f, a, l, w);
        return fits(b.done(w === 'h' ? { answer: cm(r.h.s), check: triCheckH(a, l, r.h), doneGoal: '高さが求まった！' } : { answer: cm3(r.V!.s), check: triCheckV(r.V!, r.S!, r.h), doneGoal: '体積が求まった！' }));
      },
    };
  },
};

export const PYRS: Part1[] = [pyr, tet, tpyr, rpyr];
export { F1, quick };
export type { Ng, Rat };
