/* 対角線の本数：1つの頂点から・全部で。1つの頂点からの本数から、何角形かを求める */
import { Board, angleScene, type FigSpec, type LineSpec } from '../../figure/anglefig.ts';
import { centroid } from '../../figure/geom.ts';
import { quiz, steps, why } from '../../kit/build.ts';
import { eq } from '../../kit/line.ts';
import { chooseVal } from '../../kit/value.ts';
import { rInt, rOpt, vals } from '../../kit/vals.ts';
import { tu, tuM, M, gon, gonField, inSum, rGon, type Sub } from './base.ts';
import { EXACT, H, fan, frames, shape } from './figs.ts';
import { whyTimes, whyTwo } from './whys.ts';

const NAMES = 'ABCDEFGHIJKL';
/** 対角線をぜんぶかいた図。from は、色をつけて目立たせる頂点。two は、A と C を結ぶ対角線を赤くする */
export function allFig(n: number, o: { from?: number; two?: boolean; h?: number } = {}): FigSpec {
  if (n > EXACT) return fan(n, 1);
  const s = shape(n, { x0: 50, y0: 26, x1: 293, y1: (o.h ?? H) - 26 }),
    g = centroid(s.ps);
  const ds: LineSpec[] = [];
  for (let i = 0; i < n; i++)
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      const mine = o.from !== undefined && (i === o.from || j === o.from),
        red = o.two && i === 0 && j === 2;
      ds.push({ id: `d${i}-${j}`, a: s.ps[i], b: s.ps[j], pen: red ? 'e' : mine || (o.from === undefined && !o.two) ? 'b' : 'g', w: red ? 3.2 : mine ? 2.6 : 1.5, o: red || mine || (o.from === undefined && !o.two) ? 1 : 0.35, hot: red });
    }
  return { h: o.h ?? H, lines: [...s.sides, ...ds], names: s.ps.map((p, i) => ({ p, v: NAMES[i], from: g, dot: true })), alt: `${gon(n)}に、対角線をぜんぶひいた図${o.two ? '。A と C を結ぶ対角線が目立つ' : ''}` };
}
/** 1つの頂点からだけ */
function oneFig(n: number, from: number, h = 170): FigSpec {
  const f = allFig(n, { from, h });
  return { ...f, lines: f.lines.filter((l) => !l.id.startsWith('d') || l.pen === 'b') };
}

interface D1 {
  n: number;
  ask: 'one' | 'all';
}
export const diag: Sub<D1> = {
  kind: {
    k: 'diag',
    name: '対角線の本数',
    group: '対角線',
    sub: '1つの頂点から・全部で',
    form: '{0} 角形の対角線は、\n{a} 何本？',
    f: [gonField('角の数')],
    o: [
      {
        name: '数えるもの',
        items: [
          { v: 'one', t: '1つの頂点から' },
          { v: 'all', t: '全部で' },
        ],
      },
    ],
    ex: [vals('diag', [6], ['all']), vals('diag', [8], ['one']), vals('diag', [10], ['all'])],
    note: '3 から 100 までの整数',
  },
  read: (v) => ({ n: rGon(v, 0, '角の数'), ask: rOpt(v, 0, ['one', 'all']) }),
  fig: (p) => angleScene(fan(p.n, 0)),
  text: (p) => `${gon(p.n)}の対角線の本数（${p.ask === 'one' ? '1つの頂点から' : '全部で'}）`,
  ask: (p) => ({ text: p.ask === 'one' ? `**${gon(p.n)}** の1つの頂点から、対角線は何本ひける？` : `**${gon(p.n)}** の対角線は、全部で何本ある？` }),
  start: () => '対角線の本数を求める',
  solve(p) {
    const { n } = p,
      b = steps(),
      bd = new Board(),
      ONE = '"1つの頂点から"',
      k = n - 3,
      all = (n * k) / 2;
    b.start(eq('対角線', '"？"'), { label: '問題の図', goal: '対角線の本数を求める', desc: `**対角線**は、となりあわない2つの頂点を結ぶ線分${n > EXACT ? '（図は、とちゅうを「…」で省いてある）' : ''}`, ...bd.show(fan(n, 0)) });
    b.group({
      label: '1つの頂点から数える',
      goal: 'まず、頂点 A からひける本数を数える',
      desc: '$A$ 自身と、両どなりの2つには、対角線がひけない',
      quiz: [
        quiz('$A$ から対角線がひけない頂点は、$A$ 自身をふくめていくつ？', '3つ', [
          ['1つ', '$A$ のとなりの頂点と結ぶと、対角線ではなくて、何になる？'],
          ['2つ', '両どなりの2つのほかに、$A$ 自身にもひけないよ'],
        ]),
        ...chooseVal('$A$ からひける対角線は何本？', `$${k}"本"$`, [
          [`$${n - 2}"本"$`, 'それは、分かれる三角形の数だよ'],
          [`$${n - 1}"本"$`, 'となりの頂点と結んだ線は、対角線ではなくて**辺**だよ'],
          [`$${n}"本"$`, '線がひけない頂点は、いくつあるかな？'],
        ]),
      ],
    });
    b.step(eq(ONE, `${n}-3`), {
      label: 'ひけない頂点をのぞく',
      desc: `頂点は ${tu(n)}。線がひけない 3つ（$A$ 自身と、両どなり）をのぞく`,
      why: why('なぜ、3 をひくの？', '$A$ から $A$ には線がひけない。両どなりの2つと結ぶと、**辺**と重なる。だから、合わせて 3つをのぞく。', [{ play: frames(...[4, 5, 6, 7].map((m) => fan(m, 1, { h: 160 }))), note: '四角形は 1本、五角形は 2本、六角形は 3本、七角形は 4本' }], '三角形の数は $n-2$、1つの頂点からの対角線の数は $n-3$。まちがえやすいので、四角形（三角形2つ、対角線1本）で確かめよう。'),
    });
    b.step(eq(ONE, `${k}"本"`), { label: '1つの頂点からの数', desc: k ? `${M(`${n}-3=${k}`)}。$A$ からは ${k}本ひける` : '1本もひけない。どの頂点も、となりどうしだから', ...bd.show(fan(n, 1)), ms: 1600 });
    if (p.ask === 'one' || k === 0) {
      b.add(eq('三角形の数', `${k}+1=${tuM(n - 2)}`), { label: '三角形の数とくらべる', goal: '線の数と、三角形の数のちがいを見る', desc: k ? `線を ${k}本ひくと、三角形は ${tu(n - 2)}。線の数より、1つ多い` : '線がないから、三角形は、もとのままで 1つ', ...bd.show(fan(n, 2)), why: whyTwo(n) });
      return b.done({ answer: `$${k}"本"$`, check: k ? `三角形に分けると ${tu(n - 2)}。間の線の数は、それより 1 少ない ${k}本で、合っている` : '三角形には、対角線がない', doneGoal: '対角線の本数が分かった' });
    }
    b.add(eq('ぜんぶの頂点から', `${k}×${n}=${k * n}"本"`), {
      label: 'どの頂点からも数える',
      goal: '頂点が全部でいくつあるかを考える',
      desc: `どの頂点からも ${k}本ずつ。頂点は ${tu(n)}だから、${M(`${k}×${n}=${k * n}`)}`,
      ...bd.show(allFig(n)),
      ms: 2400,
      quiz: chooseVal('ぜんぶの頂点から数えた本数をたすと？', `$${k}×${n}$`, [
        [`$${k}+${n}$`, `${k}本ずつが、${tu(n)}の頂点にあるよ`],
        [`$${n - 2}×${n}$`, '1つの頂点からひけるのは、何本だったかな？'],
      ]),
    });
    b.group({
      label: '2 でわる',
      goal: '同じ線を2回数えた分をなおす',
      desc: '$A$ から $C$ への線と、$C$ から $A$ への線は**同じ1本**。どの線も、2回ずつ数えている',
      quiz: chooseVal('対角線は全部で何本？', `$${all}"本"$`, [
        [`$${k * n}"本"$`, '$A$ から $C$ と、$C$ から $A$。同じ線を、2回数えていないかな？'],
        [`$${k * n - n}"本"$`, '2回数えているのは、頂点の数だけではなくて、**ぜんぶの線**だよ'],
        [`$${k * 2}"本"$`, '1つの頂点からの本数を、ぜんぶの頂点で数えてから考えよう'],
      ]),
    });
    b.step(eq('全部で', `${k * n}÷2`), {
      label: '2 でわる',
      desc: '$A$ から $C$ への線と、$C$ から $A$ への線は**同じ1本**。どの線も、両はしの頂点から 2回数えている',
      ...bd.show(allFig(n, { two: true })),
      why: why('なぜ、2 でわるの？', '1本の対角線には、はしが**2つ**ある。どちらのはしからも数えたので、ちょうど2倍になっている。', [{ play: frames(oneFig(5, 0), oneFig(5, 2)), note: '五角形で、$A$ から数えた線と、$C$ から数えた線。$A$ と $C$ を結ぶ線が、どちらにもある' }], '同じ対角線を2回数えたままにしないように。'),
    });
    b.step(eq('全部で', `${all}"本"`), { label: '計算する', desc: M(`${k * n}÷2=${all}`), ...bd.show(allFig(n)) });
    /* たしかめ：頂点 A から順に、まだ数えていない線だけをたす */
    const rows = [k, ...Array.from({ length: k }, (_, i) => k - i)];
    return b.done({ answer: `$${all}"本"$`, check: n <= 9 ? `$A$ から順に、**まだ数えていない線だけ**を数えると、${M(`${rows.join('+')}=${all}`)}。同じになる` : `頂点から2つをえらぶ線は、辺もふくめて ${M(`${n}×${n - 1}÷2=${(n * (n - 1)) / 2}`)} 本。辺の ${n}本をひくと、${M(`${(n * (n - 1)) / 2}-${n}=${all}`)}`, doneGoal: '対角線の本数が分かった' });
  },
  make: (t, lv) => vals('diag', [t.ri(5, lv === 1 ? 12 : 15)], [lv === 1 ? 'one' : t.chance(0.85) ? 'all' : 'one']),
};

/* ======== 1つの頂点からの本数 → 何角形 ======== */

interface D2 {
  k: number;
  ask: 'gon' | 'sum';
}
export const diagr: Sub<D2> = {
  kind: {
    k: 'diagr',
    name: '対角線から求める',
    group: '対角線',
    sub: '本数から、何角形かを求める',
    form: '1つの頂点から {0} 本の対角線が\nひける多角形の {a} は？',
    f: [{ name: '対角線の本数', ops: '', size: 's' }],
    o: [
      {
        name: '求めるもの',
        items: [
          { v: 'gon', t: '角の数（何角形か）' },
          { v: 'sum', t: '内角の和' },
        ],
      },
    ],
    ex: [vals('diagr', [4], ['gon']), vals('diagr', [6], ['sum']), vals('diagr', [9], ['sum'])],
    note: '1 から 97 までの整数',
  },
  read: (v) => ({ k: rInt(v.f[0], '対角線の本数', { min: 1, max: 97 }), ask: rOpt(v, 0, ['gon', 'sum']) }),
  fig: () => angleScene(fan(null, 1)),
  text: (p) => `1つの頂点から ${p.k}本の対角線がひける多角形${p.ask === 'sum' ? 'の内角の和' : ''}`,
  ask: (p) => ({ text: `1つの頂点から ${M(`${p.k}`)} 本の対角線がひける多角形${p.ask === 'gon' ? 'は、何角形？' : 'の、内角の和を求めよう。'}` }),
  start: (p) => (p.ask === 'gon' ? '何角形かを求める' : '内角の和を求める'),
  solve(p) {
    const { k } = p,
      n = k + 3,
      b = steps(),
      bd = new Board();
    b.start(eq('対角線', `${k}"本"`), { label: '問題の図', goal: this.start(p), desc: `頂点 $A$ から、対角線が ${k}本。角の数は、まだ分からない（図は、とちゅうを「…」にしてある）`, ...bd.show(fan(null, 1)) });
    b.add(eq('三角形の数', `${k}+1=${tuM(k + 1)}`), {
      label: '三角形の数を出す',
      goal: '対角線で、三角形がいくつできるかを見る',
      desc: `線を1本ひくごとに、三角形が1つふえる。線が ${k}本なら ${tu(k + 1)}`,
      ...bd.show(fan(n, 2)),
      ms: 2000,
      quiz: chooseVal('三角形はいくつできる？', `$${tuM(k + 1)}$`, [
        [`$${tuM(k)}$`, '線を1本ひくと、三角形はいくつになる？ 四角形で考えてみよう'],
        [`$${tuM(k + 2)}$`, '四角形なら、対角線1本で、三角形は 2つだよ'],
        k > 1 && [`$${tuM(k - 1)}$`, '線の数より、三角形の数のほうが多くなるよ'],
      ]),
      why: why('なぜ、線の数より1つ多いの？', 'テープを1回切ると2本、2回切ると3本になるのと同じ。**切る回数より、1つ多く**分かれる。', [{ play: frames(...[4, 5, 6].map((m) => fan(m, 2, { h: 160 }))), note: '線が 1本で 2つ、2本で 3つ、3本で 4つ' }]),
    });
    if (p.ask === 'gon') {
      b.add(eq('角の数', `${k + 1}+2=${n}`), {
        label: '2 をたす',
        goal: '三角形の数から、角の数にもどす',
        desc: '三角形の数は、角の数より 2 少ない。もどすときは、2 をたす',
        quiz: chooseVal('何角形？', gon(n), [
          k + 1 >= 3 && [gon(k + 1), 'それは、三角形の数だよ'],
          k + 2 >= 3 && [gon(k + 2), '四角形の対角線は1本。角の数は、線の数よりいくつ多い？'],
          [gon(n + 1), '線がひけないのは、$A$ 自身と、両どなりの2つだったね'],
        ]),
        why: whyTwo(n),
      });
      return b.done({ answer: gon(n), check: `${gon(n)}の1つの頂点からひける対角線は ${M(`${n}-3=${k}`)} 本。問題と合っている`, doneGoal: '何角形かが分かった' });
    }
    b.add(eq('内角の和', `180°×${k + 1}`), {
      label: '三角形の角を集める',
      goal: '内角の和を、三角形の角から作る',
      desc: `三角形1つの内角の和は $180°$。それが ${tu(k + 1)}分`,
      ...bd.show(fan(n, 3)),
      quiz: chooseVal('内角の和を求める式は？', `$180°×${k + 1}$`, [
        [`$180°×${k}$`, `${k} は線の数。かけるのは、三角形の数だよ`],
        [`$180°×${n}$`, `${n} は角の数。三角形は、いくつできた？`],
        [`$360°×${k + 1}$`, '三角形1つの内角の和は、何度だったかな？'],
      ]),
      why: whyTimes(n),
    });
    b.add(eq('内角の和', `${inSum(n)}°`), { label: '計算する', goal: 'かけ算をして、何度かを出す', desc: M(`180°×${k + 1}=${inSum(n)}°`) });
    return b.done({ answer: `$${inSum(n)}°$`, check: `対角線が ${k}本ひけるのは ${gon(n)}。公式でも ${M(`180°×(${n}-2)=${inSum(n)}°`)}`, doneGoal: '内角の和が分かった' });
  },
  make: (t) => vals('diagr', [t.ri(2, 12)], [t.pick(['gon', 'sum'])]),
};
