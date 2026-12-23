/* 箱ひげ図STEP の解説（2）：ヒストグラム・度数分布表と、箱ひげ図の対応。 */
import { Q, qadd, qmul, type Rat } from '../../core/rational.ts';
import { at, boxAt, paper, PW, table, type Cell } from '../../figure/chart.ts';
import { seg, txt, type El, type Pen, type Scene } from '../../figure/scene.ts';
import { steps, why } from '../../kit/build.ts';
import { calc0, ctr, say } from '../../kit/line.ts';
import type { KitSolution, Why } from '../../kit/theme.ts';
import { bars, bx, posFig, ruler, wd } from './figs.ts';
import type { Cand } from './hist.ts';
import type { PHis, PMatch } from './model.ts';
import { chooseVal2, listRows } from './quart.ts';
import { N5, NAME5, one, PEN5, posT, posT2, T, V, X, type Five } from './stat.ts';

/* ---- 階級のことば ---- */

const edge = (from: Rat, step: Rat, i: number): Rat => qadd(from, qmul(step, Q(i)));
/** 「10 以上 15 未満」 */
const clsT = (p: { from: Rat; step: Rat }, i: number): string => `$${T(edge(p.from, p.step, i))}$ 以上 $${T(edge(p.from, p.step, i + 1))}$ 未満`;
const clsX = (p: { from: Rat; step: Rat }, i: number): string => `${X(edge(p.from, p.step, i))}以上${X(edge(p.from, p.step, i + 1))}未満`;
const posShort = (a: { a: number; b: number }): string => (one(a) ? `${a.a}` : `${a.a}, ${a.b}`);

/* ---- 図 ---- */

interface HS {
  /** 累積度数を、何本目まで書くか */
  cum?: number;
  /** 階級に色をつける四分位数 */
  ks?: readonly number[];
  hot?: number;
  /** 候補のうち、消したもの */
  off?: readonly string[];
  win?: string;
  /** 候補の図に、階級の帯を重ねる四分位数 */
  band?: readonly number[];
}
function pickOf(p: PHis, ks: readonly number[]): Record<number, Pen> {
  const m: Record<number, Pen> = {};
  ks.forEach((k) => [p.cut.cls[k].a, p.cut.cls[k].b].forEach((i) => (m[i] = PEN5[k])));
  return m;
}
/** 箱ひげ図の候補（ア・イ・ウ） */
function candEls(cs: readonly Cand[], x: (v: number) => number, y0: number, dy: number, s: HS, nameX: number): El[] {
  return cs.flatMap((c, i) => {
    const y = y0 + i * dy,
      off = s.off?.includes(c.name),
      win = s.win === c.name,
      pen: Pen = win ? 'e' : 'k',
      /* 消す印は、名前にかからないように、箱の真ん中にかく */
      mx = (x(V(c.f[1])) + x(V(c.f[3]))) / 2;
    return [
      ...bx(`c${i}`, c.f, x, y, 9, { pen: win ? 'a' : 'g', o: off ? 0.25 : 1, hot: win ? 'box' : undefined }),
      txt(`cn${i}`, at(nameX, y), wd(c.name), { size: 14, bold: true, pen, ...(off ? { o: 0.35 } : {}) }),
      ...(off ? [seg(`cx${i}`, at(mx - 9, y - 9), at(mx + 9, y + 9), { pen: 'e', w: 3 }), seg(`cy${i}`, at(mx - 9, y + 9), at(mx + 9, y - 9), { pen: 'e', w: 3 })] : []),
    ];
  });
}
function hisFig(p: PHis, s: HS, note: string): Scene {
  const { freq, from, step } = p,
    box = p.to === 'box',
    ks = s.ks ?? [],
    pick = pickOf(p, ks);
  const alt = `${p.as === 'table' ? '度数分布表' : 'ヒストグラム'}。${freq.map((f, i) => `${clsX(p, i)}が${f}`).join('、')}${box ? '。箱ひげ図の候補が3つ、ア・イ・ウ' : ''}。${note}`;
  const band = (x: (v: number) => number, y0: number, y1: number): El[] =>
    (s.band ?? []).map((k) => {
      const { a, b } = p.cut.cls[k],
        lo = V(from) + V(step) * ((a + b) / 2);
      return boxAt(`bd${k}`, x(lo), y0, x(lo + V(step)) - x(lo), y1 - y0, { pen: PEN5[k], fill: 0.2, line: false });
    });
  if (p.as === 'graph') {
    const base = box ? 86 : 132,
      B = bars(freq, V(from), V(step), { x0: box ? 28 : 16, x1: PW - 14, top: 20, base, nums: true, pick, hot: s.hot === undefined ? undefined : p.cut.cls[s.hot].a, cum: s.cum });
    const els = [...B.els];
    if (s.cum) els.push(txt('cumt', at(PW / 2, base + 45), wd('左からの合計（累積度数）'), { size: 11.5, pen: 'c' }));
    if (!box) return paper(els, base + 54, alt);
    const y0 = base + 66;
    return paper([...band(B.x, y0 - 12, y0 + 72), ...els, ...candEls(p.cand, B.x, y0, 30, s, 9)], y0 + 74, alt);
  }
  /* 度数分布表 */
  const cum = s.cum ?? 0,
    full = !box,
    W = full ? 270 : 158;
  const rowsC: (string | Cell | null)[][] = [
    [wd('階級'), wd('度数'), full ? wd('累積度数') : wd('累積')],
    ...freq.map((f, i): (string | Cell | null)[] => {
      const c = pick[i],
        k = (v: string): Cell => ({ v, ...(c ? { pen: c, fill: c, bold: true } : {}) });
      return [k(full ? `${T(edge(from, step, i))}${wd('以上')}${T(edge(from, step, i + 1))}${wd('未満')}` : `${T(edge(from, step, i))}${wd('〜')}${T(edge(from, step, i + 1))}`), k(String(f)), i < cum ? k(String(p.cut.cum[i])) : null];
    }),
  ];
  const rh = freq.length > 6 ? 22 : 25,
    t = table('tb', rowsC, { head: 'row', rowH: rh, x: full ? (PW - W) / 2 : 0, w: W, cols: full ? [5, 2, 3] : [4, 2, 2], size: 13 });
  if (full) return paper(t.els, t.h + 4, alt);
  const H = Math.max(t.h, 170),
    A = ruler([V(from), V(edge(from, step, freq.length))], H - 26, { L: 196, R: 10, k: 3, to: 6 });
  return paper([...t.els, ...band(A.x, 6, H - 26), ...A.els, ...candEls(p.cand, A.x, 28, (H - 62) / 3, s, 176)], H + 2, alt);
}

/* ---- なぜ？ ---- */

const whyCum = (p: PHis): Why =>
  why('なぜ、左から度数をたすの？', '左から順にたした数（累積度数）を見ると、**何番目までが、どの階級か** がわかる。', [
    { play: [hisFig(p, {}, '累積度数はまだ書いていない'), hisFig(p, { cum: 1 }, '1つめの累積度数'), hisFig(p, { cum: p.freq.length }, '累積度数をぜんぶ書いた')] },
    { text: `${p.freq
        .slice(0, 3)
        .map((_, i) => `${clsT(p, i)}の終わりまでで $${p.cut.cum[i]}$番目`)
        .join('、')}。小さい順にならべたときの番号と、同じこと。` },
  ]);
const whyClass = (p: PHis, k: number): Why => {
  const { a, b } = p.cut.cls[k];
  return why('四分位数の値は、求められないの？', '度数だけでは、1つずつの値がわからない。わかるのは **どの階級に入るか** まで。', [
    { fig: hisFig(p, { cum: p.freq.length, ks: [k] }, `${NAME5[k]}の階級に色がついている`) },
    { text: a === b ? `${clsT(p, a)}の階級には $${p.freq[a]}$個ある。どれも、この階級の中のどこかの値。だから、箱ひげ図の線も、この階級の中にあるはず。` : `平均する2つの値が、となりどうしの別の階級にある。だから、${NAME5[k]}は、この2つの階級にまたがる所のどこか、とだけわかる。` },
  ]);
};
const whyShape = (p: PHis): Why =>
  why(
    '山の高い所では、箱は長い？ 短い？',
    '山の高い所は、データが **集まっている** 所。せまい所に約 $25$%が入るので、箱やひげは **短く** なる。',
    [{ fig: hisFig(p, { ks: [1, 2, 3], win: p.cand.find((c) => c.kind === 'ok')?.name, band: [1, 2, 3] }, '正しい箱ひげ図と、四分位数の階級を重ねた図') }, { text: '低い所がつづくほうは、約 $25$%を集めるのに広いはばがいるので、長くなる。' }],
    '「箱が長い所に、データがたくさんある」は、まちがい。',
  );

/* ---- 四分位数の階級・合う箱ひげ図 ---- */

export function solveHis(p: PHis): KitSolution {
  const b = steps(),
    { freq, cut: c } = p,
    n = c.n,
    m = freq.length,
    P = c.C.pos,
    what = p.as === 'table' ? '度数分布表' : 'ヒストグラム';
  b.start(listRows(freq.map(String)), {
    label: '問題の度数',
    desc: p.as === 'table' ? '度数分布表の、度数の列' : 'ヒストグラムの柱の高さを、左から順にならべた数',
    goal: p.to === 'box' ? `${what}に合う箱ひげ図をえらぶ` : '四分位数が入る階級を求める',
    fig: hisFig(p, {}, ''),
  });
  b.add(calc0(`${freq.join('+')}=${n}`), {
    label: '全部の個数を求める',
    goal: '何個を4つに分けるのかを調べる',
    desc: `度数をぜんぶたすと $${n}$個`,
    fig: hisFig(p, { cum: 0 }, ''),
    why: why('なぜ、はじめに個数を数えるの？', '四分位数の場所は、データの **個数だけ** で決まるから。', [{ fig: posFig(n, 1, [], `${n}個を1列にならべた図`) }, { text: `$${n}$個を小さい順に1列にならべたと考えて、真ん中をさがす。` }]),
  });
  b.add([1, 2, 3].map((k) => say(`${N5(k)}：${posT2(P[k])}`)), {
    label: '何番目かを調べる',
    goal: '四分位数が、小さいほうから何番目かを求める',
    desc: `$${n}$個を半分に、また半分に分けると、切れ目は ${[1, 2, 3].map((k) => posT(P[k])).join('、')}`,
    fig: hisFig(p, { cum: 0 }, ''),
    why: why(`$${n}$個のとき、どうやって4つに分けるの？`, c.C.odd ? `真ん中の $${P[2].a}$番目をのぞいて、$${c.C.h}$個ずつ。それぞれの真ん中が、第1・第3四分位数。` : `$${c.C.h}$個ずつに分ける。それぞれの真ん中が、第1・第3四分位数。`, [{ play: [posFig(n, 1, [2], '真ん中の場所'), posFig(n, 2, [2, 1], '前半の真ん中の場所'), posFig(n, 3, [2, 1, 3], '4つに分けた場所')] }]),
    quiz: chooseVal2(`$${n}$個のデータの第1四分位数は、何番目？`, posT2(P[1]), [
      [one(P[1]) ? `$${P[1].a}$番目と $${P[1].a + 1}$番目の平均` : `$${P[1].a}$番目`, '前半の個数は、奇数か偶数かを確かめよう'],
      [posT2(P[2]), 'それは中央値の場所。前半だけの真ん中をさがそう'],
      [one(P[1]) ? `$${P[1].a + 1}$番目` : `$${P[1].b}$番目`, '前半の両はしから、同じ個数ずつ数えてみよう'],
    ]),
  });
  b.add(listRows(c.cum.map((x) => `#c{${x}}`)), {
    label: '累積度数を書く',
    goal: '何番目が、どの階級に入るかを見えるようにする',
    desc: `左から順にたすと、${(m > 5 ? c.cum.slice(0, 3) : c.cum).map((x) => `$${x}$`).join('、')}${m > 5 ? `、…、$${n}$` : ''}。階級の終わりが何番目かを表す`,
    fig: hisFig(p, { cum: m }, '累積度数を書いた'),
    why: whyCum(p),
  });
  const span: number[] = [];
  [1, 2, 3].forEach((k) => {
    const { a, b: z } = c.cls[k],
      before = a ? c.cum[a - 1] : 0;
    if (a !== z) span.push(k);
    const okT = a === z ? clsT(p, a) : `${clsT(p, a)}と、${clsT(p, z)}にまたがる`;
    b.add(say(a === z ? `${N5(k)}：${clsT(p, a)}` : `${N5(k)}：$${P[k].a}$番目と $${P[k].b}$番目が、別の階級`), {
      label: `${NAME5[k]}の階級`,
      goal: `${posT(P[k])}が入る階級をさがす`,
      desc:
        a === z
          ? `${a ? `$${c.cum[a - 1]}$番目までは前の階級。` : ''}$${before + 1}$番目から $${c.cum[a]}$番目がこの階級だから、${posT(P[k])}はここに入る`
          : `$${P[k].a}$番目は ${clsT(p, a)}、$${P[k].b}$番目は ${clsT(p, z)}に入る。${N5(k)}は、この2つの値の平均`,
      fig: hisFig(p, { cum: m, ks: [k], hot: k }, `${NAME5[k]}の階級に色がついている`),
      why: k === 2 || a !== z ? whyClass(p, k) : k === 1 ? why('累積度数の、どこを見ればいいの？', '求めたい番号が、はじめて **入りきる** 階級をさがす。', [{ text: `${posT(P[k])}をさがすと、累積度数が $${c.cum[a]}$ になる所で、はじめて入りきる。${a ? `1つ前は $${c.cum[a - 1]}$番目までしかない。` : 'いちばんはじめの階級で、もう入りきっている。'}` }, { fig: hisFig(p, { cum: a + 1, ks: [1] }, '累積度数を、その階級まで書いた') }]) : undefined,
      quiz:
        k === 2 || a !== z
          ? chooseVal2(`${posT(P[k])}が入る階級は？`, okT, [
              ...(a !== z ? [[clsT(p, a), `$${P[k].b}$番目も、その階級に入るかな`] as [string, string], [clsT(p, z), `$${P[k].a}$番目も、その階級に入るかな`] as [string, string]] : []),
              ...[peak(freq), a + 1, a - 1].filter((i) => i >= 0 && i < m && i !== a && i !== z).map((i): [string, string] => [clsT(p, i), i === peak(freq) ? '柱がいちばん高い所が、真ん中とはかぎらないよ。累積度数で数えよう' : '累積度数で、何番目までがその階級かを確かめよう']),
            ])
          : undefined,
    });
  });
  if (p.to === 'cls')
    return b.done({
      answer: [1, 2, 3].map((k) => `${NAME5[k]}は ${c.cls[k].a === c.cls[k].b ? `${clsT(p, c.cls[k].a)}の階級` : `${clsT(p, c.cls[k].a)}の階級と、次の階級にまたがる所`}`).join('、'),
      check: `右から数えても確かめられる。第3四分位数は右から ${posT(P[1])}。右から度数をたすと、${c.cls[3].a === c.cls[3].b ? '同じ階級' : '同じ2つの階級'}に入る。`,
      doneGoal: '四分位数の階級がわかった',
    });

  const inK = (f: Five, k: number): boolean => {
    const u = (V(f[k]) - V(p.from)) / V(p.step),
      lo = (c.cls[k].a + c.cls[k].b) / 2;
    return u >= lo - 1e-9 && u < lo + 1 - 1e-9;
  };
  const ok = p.cand.find((x) => x.kind === 'ok')!,
    off2 = p.cand.filter((x) => !inK(x.f, 2)).map((x) => x.name),
    offQ = p.cand.filter((x) => !off2.includes(x.name) && x !== ok).map((x) => x.name);
  const said: Record<string, string> = {
    mirror: 'その図は、左右が逆。四分位数の階級と、箱の場所をくらべよう',
    left: 'その箱は、左によりすぎ。四分位数の階級と、箱の場所をくらべよう',
    right: 'その箱は、右によりすぎ。四分位数の階級と、箱の場所をくらべよう',
    wide: '箱が長い所は、データが散らばっている所。四分位数の階級と、箱のはしをくらべよう',
    narrow: 'その箱は、短すぎ。四分位数の階級と、箱のはしをくらべよう',
  };
  b.group({
    label: '箱ひげ図とくらべる',
    goal: '四分位数が、求めた階級に入る箱ひげ図をさがす',
    desc: `3つの四分位数が、どれも求めた階級に入っているのは **${ok.name}**`,
    quiz: [{ q: '四分位数の階級に合う箱ひげ図は、どれ？', ok: ok.name, ng: p.cand.filter((x) => x !== ok).map((x) => ({ a: x.name, why: said[x.kind] })) }],
  });
  b.step(say(off2.length ? `${N5(2)}が合わない：${off2.join('、')}` : `${N5(2)}は、3つとも合う`), {
    label: '中央値でくらべる',
    desc: off2.length ? `箱の中の線が、${N5(2)}の階級（赤い帯）に入っていないものを消す` : `箱の中の線は、どれも ${N5(2)}の階級（赤い帯）に入っている。ほかの四分位数で見分ける`,
    fig: hisFig(p, { cum: m, ks: [2], band: [2], off: off2, ...(offQ.length ? {} : { win: ok.name }) }, `中央値でくらべた。${off2.length ? `${off2.join('と')}は合わない` : 'どれも合う'}`),
    why: whyShape(p),
  });
  b.step(say(offQ.length ? `${N5(1)}か${N5(3)}が合わない：${offQ.join('、')}` : `${N5(1)}と${N5(3)}も合う：**${ok.name}**`), {
    label: '箱のはしでくらべる',
    desc: offQ.length ? `箱の左はしは ${N5(1)}、右はしは ${N5(3)}。どちらかが帯に入っていないものを消すと、**${ok.name}** が残る` : `**${ok.name}** の箱の左はしは${N5(1)}の階級、右はしは${N5(3)}の階級に入っている`,
    fig: hisFig(p, { cum: m, ks: [1, 2, 3], band: [1, 2, 3], off: [...off2, ...offQ], win: ok.name }, `合うのは${ok.name}`),
  });
  return b.done({
    answer: ok.name,
    check: `${ok.name} の図から読むと、箱はおよそ $${T(ok.f[1])}$ から $${T(ok.f[3])}$、中の線はおよそ $${T(ok.f[2])}$。どれも、求めた階級に入っている。`,
    doneGoal: '合う箱ひげ図がえらべた',
  });
}
const peak = (f: readonly number[]): number => f.indexOf(Math.max(...f));

/* ---- 3つのヒストグラムと、3つの箱ひげ図 ---- */

const NA = ['ア', 'イ', 'ウ'],
  NO = ['①', '②', '③'],
  PENS: readonly Pen[] = ['a', 'c', 'd'];
export function matchFig(p: PMatch, o: { done?: readonly number[]; now?: number; ks?: boolean }, note: string): Scene {
  const dy = 66,
    els: El[] = [],
    m = p.freqs[0].length,
    max = Math.max(...p.freqs.flat()),
    A = ruler([V(p.from), V(edge(p.from, p.step, m))], 3 * dy + 2, { L: 200, R: 10, k: 3, to: 8 });
  els.push(...A.els);
  p.freqs.forEach((f, i) => {
    const base = 48 + i * dy,
      c = p.cuts[i],
      on = o.done?.includes(i),
      pick: Record<number, Pen> = {};
    if (o.ks && o.now === i) [1, 3, 2].forEach((k) => [c.cls[k].a, c.cls[k].b].forEach((j) => (pick[j] = PEN5[k])));
    els.push(...bars(f, V(p.from), V(p.step), { id: `h${i}`, x0: 24, x1: 146, top: base - 40, base, max, pick, pen: on ? PENS[i] : 'g' }).els);
    els.push(txt(`hn${i}`, at(8, base - 20), wd(NA[i]), { size: 15, bold: true, pen: on || o.now === i ? PENS[i] : 'k' }));
  });
  p.order.forEach((src, j) => {
    const y = 30 + j * dy,
      on = o.done?.includes(src);
    els.push(...bx(`b${j}`, p.boxes[src], A.x, y, 11, { pen: on ? PENS[src] : 'g' }), txt(`bn${j}`, at(180, y), wd(NO[j]), { size: 15, bold: true, pen: on ? PENS[src] : 'k' }));
    if (on) els.push(seg(`mt${src}`, at(158, 34 + src * dy), at(170, y), { pen: PENS[src], w: 2.6 }));
  });
  return paper(els, 3 * dy + 24, `左にヒストグラム ア・イ・ウ、右に箱ひげ図 ①・②・③。${p.freqs.map((f, i) => `${NA[i]}の度数は左から ${f.join('、')}`).join('。')}。${note}`);
}
export function solveMatch(p: PMatch): KitSolution {
  const b = steps(),
    no = (i: number): string => NO[p.order.indexOf(i)];
  b.start(say('左がヒストグラム、右が箱ひげ図。目もりは同じ'), { label: '問題の図', desc: '形だけで決めずに、四分位数がどの階級に入るかを手がかりにする', goal: 'ヒストグラムに合う箱ひげ図を見つける', fig: matchFig(p, {}, '') });
  const done: number[] = [];
  [0, 1, 2].forEach((i) => {
    const c = p.cuts[i],
      f = p.boxes[i],
      last = i === 2,
      cT = (k: number): string => (c.cls[k].a === c.cls[k].b ? clsT(p, c.cls[k].a) : `$${T(edge(p.from, p.step, c.cls[k].b))}$ の前後`);
    const pk = peak(p.freqs[i]),
      lo = V(f[2]) - V(f[0]),
      hi = V(f[4]) - V(f[2]),
      shape = lo < hi * 0.8 ? '左' : hi < lo * 0.8 ? '右' : '真ん中';
    b.group({
      label: `${NA[i]}に合う図をさがす`,
      goal: `${NA[i]}の四分位数の階級を調べて、箱とくらべる`,
      desc: `${NA[i]}の${N5(2)}は ${cT(2)}。箱の中の線と、箱のはしが合うのは ${no(i)}`,
      quiz: last
        ? []
        : chooseVal2(`${NA[i]}に合う箱ひげ図は、どれ？`, no(i), [0, 1, 2].filter((j) => j !== i && !done.includes(j)).map((j) => [no(j), `${NA[i]}は $${c.n}$個。中央値の階級を調べて、箱の中の線とくらべよう`])),
    });
    b.step(
      [1, 2, 3].map((k) => say(`${N5(k)}（$${posShort(c.C.pos[k])}$番目）：${cT(k)}`)),
      {
        label: `${NA[i]}の四分位数の階級`,
        desc: `全部で $${c.n}$個。左から度数をたして、四分位数が入る階級に色をつけた`,
        fig: matchFig(p, { done: [...done], now: i, ks: true }, `${NA[i]}の四分位数の階級に色がついている`),
        why:
          i === 0
            ? why('山の形から、箱の形がわかるの？', '山の高い所はデータが集まっているので、箱やひげが **短く** なる。低く広がった所は **長く** なる。', [
                { fig: matchFig(p, { done: [...done], now: i, ks: true }, `${NA[i]}を調べている所`) },
                { text: `${NA[i]}は、${clsT(p, pk)}の柱がいちばん高い。データは${shape === '真ん中' ? '真ん中に集まり、左右に同じくらい広がっている。だから、箱は真ん中あたりにくる' : `${shape}によっている。だから、箱も${shape}にくる`}。` },
              ])
            : i === 1
              ? why('箱の長い所に、データが多いの？', 'ちがう。箱の左と右、2つのひげには、どれも **同じくらいの個数** が入る。長いのは、散らばっているから。', [{ text: `${NA[i]}では、4つの部分に約 $25$%ずつ、およそ $${Math.round(c.n / 4)}$個ずつ入っている。せまい所にまとまれば短く、広い所に散らばれば長くなる。` }, { fig: posFig(c.n, 3, [1, 2, 3], `${c.n}個を4つに分けた列`) }])
              : undefined,
      },
    );
    done.push(i);
    b.step(ctr(`"${NA[i]}　→　${no(i)}"`), { label: `${NA[i]}に合う図を決める`, desc: `${no(i)}は、箱がおよそ $${T(f[1])}$ から $${T(f[3])}$、中の線がおよそ $${T(f[2])}$。${NA[i]}の階級に、どれも入っている${last ? '。残った1つも、きちんと合っている' : ''}`, fig: matchFig(p, { done: [...done], now: i, ks: true }, `${done.map((j) => `${NA[j]}は${no(j)}`).join('、')}`) });
  });
  return b.done({
    answer: [0, 1, 2].map((i) => `${NA[i]} は ${no(i)}`).join('、'),
    check: `山のかたよりでも確かめる。${[0, 1, 2]
      .map((i) => {
        const f = p.boxes[i],
          u = (V(f[2]) - V(p.from)) / (V(p.step) * p.freqs[0].length);
        return `${NA[i]}の中央値は全体の${u < 0.4 ? '左より' : u > 0.6 ? '右より' : '真ん中あたり'}`;
      })
      .join('、')}で、箱の中の線の場所と同じ。`,
    doneGoal: '組み合わせがわかった',
  });
}
