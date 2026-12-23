/* 「□ になるのは何番目？」を解く手。まだ方程式の単元を習っていなくても読めるように、
 * 「はじめの分をよける → 何回分かを、わり算で求める」と、図の意味といっしょに進める。 */
import type { Builder } from '../../kit/build.ts';
import { ctr, eq } from '../../kit/line.ts';
import { sMx } from '../../math/num.ts';
import { chooseVal, askNum, fu, lin, pl, th, thT } from './base.ts';
import { bandFig, packs, whyDiv, whyEq, whyTake } from './whys.ts';

export interface Word {
  /** n は何か（「番号」「枚数」） */
  idx: string;
  /** 文の中の「n 番目」 */
  self: string;
  /** 文の中の「$33$ 番目」 */
  nm: (n: number) => string;
  /** 求める番号ではないほうの数（「全部の数」「かこんだ数の和」） */
  whole: string;
  /** 式の左に置く「33番目」 */
  lb: (n: number) => string;
}
export const NTH: Word = { idx: '番号', whole: '全部の数', self: '$n$ 番目', nm: thT, lb: th };
export interface RevOpt {
  /** an＋b ＝ T */
  a: number;
  b: number;
  T: number;
  unit: string;
  /** はじめの分が、図のどこか（「左はしの 1 本」） */
  baseT: string;
  /** n が番号でないとき（1辺の個数・紙の枚数・段）の言い方 */
  word?: Word;
}
export interface RevAns {
  /** 番号。ぴったりにならなければ null */
  n: number | null;
  /** ぴったりにならないとき：下・上の番号 */
  lo: number;
}

/** 式を立てる → 解く → 確かめる。ぴったりの番号が無いときは、前後の番号を調べる */
export function solveRev(b: Builder, o: RevOpt): RevAns {
  const { a, b: c, T, unit } = o;
  const f = lin(a, c);
  const w = o.word ?? NTH,
    nm = w.nm;
  const M = T - c;
  const u = unit ? ` ${unit}` : '';
  /* 「cm になる」のように、英字の単位のあとは空ける */
  const sp = unit === 'cm' || !unit ? ' ' : '';
  b.add([eq(f, `${T}`)], {
    label: '式を立てる',
    goal: `${w.self.replace(/\$/g, '')}が ${pl(T)}${unit}${sp}になる、という式を作る`,
    desc: `${w.self}は ${fu(f, unit)}。それが $${T}$${u}${sp}になる、という式`,
    fig: bandFig(a, c, T, unit, 0),
    why: whyEq(f, T, unit, w.idx, w.self, w.whole),
    quiz: chooseVal(`$${T}$${u}${sp}になる${w.idx}を求める式は？`, `$${f}=${T}$`, [
      c !== 0 && [`$${lin(a, 0)}=${T}$`, `${w.self}の式は $${f}$ だったね。もう1つの数も、わすれずに`],
      [`$n=${a}×${T}${c ? sMx(c) : ''}$`, `$n$ に $${T}$ を入れた式だよ。$${T}$ は、${w.idx}かな、${w.whole}かな`],
      [`$n${sMx(a)}=${T}$`, `$${a}$ ずつ増えるのは、$n$ の $${a}$ 倍。たすのではないよ`],
      c === 0 && [`$n=${T}$`, `$${T}$ は、${w.whole}だよ。${w.idx}とは、ちがうね`],
      [`$${lin(a, c)}=n$`, `$n$ は、求めたい${w.idx}。${w.whole}は、どれかな`],
    ]),
  });
  if (c !== 0) {
    const ok = `$${lin(a, 0)}=${M}$`;
    b.group({
      label: c > 0 ? 'はじめの分をよける' : `両辺に ${-c} をたす`,
      goal: `左を ${lin(a, 0)} だけにする`.replace(/-/g, '−'),
      desc: c > 0 ? `${o.baseT}をよけると、のこりは $${M}$${u}` : `左の $-${-c}$ をなくすために、両辺に $${-c}$ をたす`,
      quiz: chooseVal('次の行は、どれ？', ok, [
        [`$${lin(a, 0)}=${T + c}$`, c > 0 ? 'はじめの分をよけると、のこりは多くなるかな、少なくなるかな' : `左の $-${-c}$ をなくすには、何をすればよいかな`],
        [`$${lin(a, 0)}=${T}$`, '左だけを変えると、左右が等しくなくなるよ。右にも同じことをしよう'],
        a + c > 0 && [`$${lin(a + c, 0)}=${T}$`, `$${lin(a, 0)}$ と $${Math.abs(c)}$ は、$n$ がついているかどうかがちがう。まとめられないよ`],
      ]),
    });
    b.step([eq(lin(a, 0), `${T}#e{${sMx(-c)}}`)], {
      label: c > 0 ? `両辺から ${c} をひく` : `両辺に ${-c} をたす`,
      desc: c > 0 ? `${o.baseT}を、左からも右からもひく` : `左は $${f}+${-c}=${lin(a, 0)}$。右にも $${-c}$ をたす`,
      why: whyTake(a, c, T, unit, o.baseT || 'はじめの分'),
      fig: bandFig(a, c, T, unit, 1),
    });
    b.step([eq(lin(a, 0), `${M}`)], { label: '右を計算する', desc: `$${T}${sMx(-c)}=${M}$`, fig: bandFig(a, c, T, unit, 2) });
  }
  const q = Math.floor(M / a),
    r = M - a * q;
  if (r === 0) {
    if (a !== 1) {
      b.group({
        label: `両辺を ${a} でわる`,
        goal: `${pl(M)} の中に、${a} が何回分あるかを調べる`,
        desc: `$${M}$ の中に $${a}$ が $${q}$ 回分ある。だから $n=${q}$`,
        quiz: askNum(`$${lin(a, 0)}=${M}$ のとき、$n$ は？`, q, '', [
          [M - a, `$${lin(a, 0)}$ は $${a}×n$。ひき算ではもどせないよ`],
          [q + 1, `$${a}$ をかけて、$${M}$ になるか確かめよう`],
          [q - 1, `$${a}$ をかけて、$${M}$ になるか確かめよう`],
        ]),
      });
      b.step([eq('n', `${M}÷${a}`)], { label: `${a} でわる`, desc: `$${a}×n$ の逆は、$÷${a}$`, why: whyDiv(a, M, unit, w.idx), fig: packs(a, M, unit) });
      b.step([eq('n', `${q}`)], { label: '計算する', desc: `$${a}×${q}=${M}$ だから、$n=${q}$`, fig: packs(a, M, unit, q) });
    }
    return { n: q, lo: q };
  }
  /* わり切れない：その数には、ならない */
  b.add([ctr(`${M}÷${a}=${q}"あまり"${r}`)], {
    label: `${a} でわってみる`,
    goal: `${pl(M)} の中に、${a} が何回分あるかを調べる`,
    desc: `$${M}$ の中に $${a}$ は $${q}$ 回分で、$${r}$ あまる。$n$ が整数にならない`,
    fresh: true,
    why: whyDiv(a, M, unit, w.idx),
    fig: packs(a, M, unit, q, r),
    quiz: [
      {
        q: `$${lin(a, 0)}=${M}$ となる整数 $n$ は、ある？`,
        ok: `ない。$${M}$ は $${a}$ でわり切れない`,
        ng: [{ a: `ある。$${M}$ は $${a}$ でわり切れる`, why: `$${a}×${q}$ と $${a}×${q + 1}$ を計算して、$${M}$ とくらべてみよう` }],
      },
    ],
  });
  const at1 = a * q + c,
    at2 = at1 + a;
  b.add([eq(w.lb(q), `${at1}`), eq(w.lb(q + 1), `${at2}`)], {
    label: `前後の${w.idx}を調べる`,
    goal: `${pl(T)}${unit} に近い${w.idx}を見て、確かめる`,
    desc: `${nm(q)}は $${at1}$${u}、${nm(q + 1)}は $${at2}$${u}。$${T}$${u}は、そのあいだにある`,
    fresh: true,
    why: {
      title: `ちょうど ${pl(T)}${unit} が無いのは、なぜ？`,
      rule: `$${a}$${u}ずつ、とびとびに増えるから。**あいだの数にはならない**。`,
      blocks: [{ lines: [eq(w.lb(q), `${at1}`), eq(w.lb(q + 1), `${at1}+${a}=${at2}`)], note: `$${at1}$ の次は $${at2}$。$${T}$ は、とびこされている` }],
      warn: `${w.idx}は、$1$、$2$、$3$、… の整数だけ。小数や分数にはならないよ。`,
    },
  });
  return { n: null, lo: q };
}

/** 同じ数を2回かけて T になる数、1つちがいの2つの数をかけて T になる数をさがす */
export function findPair(T: number, next: boolean): { n: number | null; lo: number } {
  let k = 0;
  const g = (x: number): number => x * (next ? x + 1 : x);
  while (g(k + 1) <= T) k++;
  return { n: g(k) === T ? k : null, lo: k };
}
