/* 素因数分解STEP（中1）：入力の型と、読みとり。
 *   num.ts 整数の計算 ／ figs.ts・figs2.ts 図 ／ whys.ts なぜ？ ／ s-*.ts 解き方 ／ make.ts 出題 ／ points.ts まとめ */
import { UserError } from '../../core/step.ts';
import { paper, PW, at, boxAt } from '../../figure/chart.ts';
import { txt, type Scene } from '../../figure/scene.ts';
import { ctr } from '../../kit/line.ts';
import type { Ask, KitSolution, Kind, Theme } from '../../kit/theme.ts';
import { nodesStr, rInt, rList, rOpt, vals, type Vals } from '../../kit/vals.ts';
import { plain } from '../../math/m.ts';
import { boxW } from './figs.ts';
import { rectFig, timeFig } from './figs2.ts';
import { make } from './make.ts';
import { divisors, factor, gcdAll, isPrime, lcmAll, listMx, primesOf } from './num.ts';
import { points } from './points.ts';
import { readPow, solveIsp, solveMul, solvePf, solvePow, solveSieve } from './s-basic.ts';
import { solveBox, solveRt, solveSel } from './s-more.ts';
import { boxFig } from './figs3.ts';
import { solveDivs, solveFact, solveGcm, solveSq, split } from './s-div.ts';
import { lremAns, pairsGl, solveGl, solveGl2, solveLrem, solveMeet, solveRem, solveShare, solveTile, type Share } from './s-word.ts';
import { gridFits } from './figs2.ts';

/** 読みとった問題：タイトル・問題文・目的・解き方を、型ごとにまとめて持つ */
export interface P {
  text: string;
  ask: Ask;
  start: string;
  solve: () => KitSolution;
}

/* ---- 打っているあいだの図 ---- */

const nums = (a: readonly number[], alt: string): Scene => {
  const cw = Math.min(100, PW / a.length);
  return paper(
    a.flatMap((n, i) => {
      const x = PW / 2 + (i - (a.length - 1) / 2) * cw,
        w = Math.max(44, boxW(n) + 10);
      return [boxAt(`b${i}`, x - w / 2, 4, w, 32, { fill: 0.06, w: 2 }), txt(`t${i}`, at(x, 20), `${n}`, { size: 18, bold: true })];
    }),
    40,
    alt,
  );
};
/** 読めるときだけ図を出す（打ちかけのときは、何も出さない） */
const soft =
  (f: (v: Vals) => Scene) =>
  (v: Vals): Scene | null => {
    try {
      return f(v);
    } catch {
      return null;
    }
  };
const len = { min: 1, max: 1000 };

/* ---- 入力の型 ---- */

const I = (name: string, size: 's' | 'm' = 'm') => ({ name, ops: '', size }) as const;
const G1 = '素数と素因数分解',
  G2 = '約数と倍数',
  G3 = '応用',
  G4 = '文章題';
const kinds: Kind[] = [
  { k: 'pf', name: '素因数分解', group: G1, sub: '60 を素数のかけ算に', form: '{0} を素因数分解する', f: [I('数')], ex: [vals('pf', [60]), vals('pf', [84]), vals('pf', [360]), vals('pf', [97]), vals('pf', [1024])], note: '$2$ から $100000$ までの自然数', preview: soft((v) => nums([rInt(v.f[0], '数', { min: 2, max: 100000 })], '分ける数')) },
  { k: 'pow', name: '累乗の形で書く', group: G1, sub: '2×2×2×3 を指数で', form: '{0}\nを累乗の形で書く', f: [{ name: 'かけ算の式', ops: '*', size: 'full' }], ex: [vals('pow', ['2×2×2×5×5']), vals('pow', ['3×2×3×2×3']), vals('pow', ['7×7×7'])], note: '自然数を × でつなぐ' },
  { k: 'isp', name: '素数かどうか', group: G1, sub: '91 は素数？', form: '{0} は素数か', f: [I('数')], ex: [vals('isp', [91]), vals('isp', [97]), vals('isp', [51]), vals('isp', [1]), vals('isp', [2027])], note: '$1$ から $100000$ までの自然数' },
  { k: 'sel', name: '素数をえらぶ', group: G1, sub: '1、2、9、51 のうち素数は', form: '{0} の中から、\n素数をすべてえらぶ', f: [{ name: 'ならべる数', keys: [','], ops: '', size: 'full' }], ex: [vals('sel', ['1,2,9,17,27,51']), vals('sel', ['31,57,61,91']), vals('sel', ['2,15,23,39,49,83,87,97'])], note: '$1,2,9$ のように、コンマで区切って $8$ 個まで' },
  { k: 'sieve', name: '素数を書き出す', group: G1, sub: '1 から 50 までの素数', form: '{0} から {1} までの\n素数をすべて求める', f: [I('はじめの数', 's'), I('終わりの数', 's')], ex: [vals('sieve', [1, 50]), vals('sieve', [1, 100]), vals('sieve', [50, 80]), vals('sieve', [901, 1000])], note: '$1000$ までの、$100$ 個以内の数' },
  { k: 'mul', name: '倍数かどうか', group: G2, sub: '252 は 12 の倍数？', form: '{0} は {1} の倍数か', f: [I('調べる数'), I('もとになる数', 's')], ex: [vals('mul', [252, 12]), vals('mul', [630, 35]), vals('mul', [180, 24])], note: '素因数をくらべて調べる' },
  {
    k: 'divs',
    name: '約数を求める',
    group: G2,
    sub: '72 の約数をすべて・個数',
    form: '{0} の約数を\n{a} 求める',
    f: [I('数')],
    o: [{ name: '求めるもの', items: [{ v: 'all', t: 'すべて' }, { v: 'cnt', t: '個数だけ' }] }],
    ex: [vals('divs', [72], ['all']), vals('divs', [60], ['all']), vals('divs', [360], ['cnt']), vals('divs', [16], ['all']), vals('divs', [1], ['all'])],
    note: '$1$ から $100000$ までの自然数',
  },
  {
    k: 'gcm',
    name: '公約数・公倍数',
    group: G2,
    sub: '最大公約数・最小公倍数',
    form: '{0} の\n{a} を\n{b} で求める',
    f: [{ name: '数', keys: [','], ops: '', size: 'l' }],
    o: [{ name: '求めるもの', items: [{ v: 'g', t: '最大公約数' }, { v: 'l', t: '最小公倍数' }] }, { name: '方法', items: [{ v: 'lad', t: 'はしご算' }, { v: 'exp', t: '指数をくらべる方法' }] }],
    ex: [vals('gcm', ['24,36'], ['g', 'lad']), vals('gcm', ['24,36'], ['l', 'lad']), vals('gcm', ['60,72'], ['g', 'exp']), vals('gcm', ['12,18,30'], ['l', 'exp']), vals('gcm', ['8,12,15'], ['l', 'lad'])],
    note: '数は $24,36$ のように、コンマで区切って2つか3つ',
    preview: soft((v) => nums(readList(v), 'くらべる数')),
  },
  {
    k: 'sq',
    name: '2乗にする数',
    group: G3,
    sub: 'かけて・わって2乗にする',
    form: 'もとの数は {0}。\nできるだけ小さい自然数 {a}、\nある自然数の {b} にする',
    f: [I('もとの数')],
    o: [{ name: 'かけるか、わるか', items: [{ v: 'x', t: 'をかけて' }, { v: 'd', t: 'でわって' }] }, { name: '何乗', items: [{ v: 'p2', t: '2乗' }, { v: 'p3', t: '3乗' }] }],
    ex: [vals('sq', [60], ['x', 'p2']), vals('sq', [360], ['x', 'p2']), vals('sq', [504], ['d', 'p2']), vals('sq', [72], ['x', 'p3']), vals('sq', [144], ['x', 'p2'])],
    note: '$2$ から $100000$ までの自然数',
  },
  { k: 'rt', name: '何の2乗かを調べる', group: G3, sub: '324 は何の2乗？', form: '{0} は、\nどんな自然数の {a} か', f: [I('調べる数')], o: [{ name: '何乗', items: [{ v: 'p2', t: '2乗' }, { v: 'p3', t: '3乗' }] }], ex: [vals('rt', [324], ['p2']), vals('rt', [225], ['p2']), vals('rt', [216], ['p3']), vals('rt', [240], ['p2'])], note: '$2$ から $100000$ までの自然数' },
  { k: 'fact', name: '積にふくまれる素数', group: G3, sub: '1×2×…×20 の中の 2', form: '1 から {0} までの自然数の積を\n素因数分解したときの、\n素数 {1} の指数', f: [I('終わりの数', 's'), I('素数', 's')], ex: [vals('fact', [20, 2]), vals('fact', [30, 3]), vals('fact', [50, 5])], note: '終わりの数は $100$ まで。$5$ の指数は、積の終わりにならぶ $0$ の個数と同じ' },
  { k: 'gl', name: 'もう一方の数', group: G3, sub: '最大公約数などから求める', form: '最大公約数が {0}、\n最小公倍数が {1}、\n一方の数が {2} のとき、\nもう一方の数', f: [I('最大公約数', 's'), I('最小公倍数'), I('一方の数')], ex: [vals('gl', [6, 36, 12]), vals('gl', [12, 180, 36]), vals('gl', [14, 420, 84])] },
  { k: 'gl2', name: '2つの数の組', group: G3, sub: '最大公約数と最小公倍数', form: '最大公約数が {0}、\n最小公倍数が {1} の\n2つの自然数の組', f: [I('最大公約数', 's'), I('最小公倍数')], ex: [vals('gl2', [6, 36]), vals('gl2', [8, 240]), vals('gl2', [15, 90])] },
  {
    k: 'rem',
    name: 'わる数を求める',
    group: G3,
    sub: 'あまりから、わる数を',
    form: '{0} をわると {1} あまり、\n{2} をわると {3} あまる\n自然数を {a} 求める',
    f: [I('1つめの数'), I('1つめのあまり', 's'), I('2つめの数'), I('2つめのあまり', 's')],
    o: [{ name: '求めるもの', items: [{ v: 'max', t: 'いちばん大きいものだけ' }, { v: 'all', t: 'すべて' }] }],
    ex: [vals('rem', [50, 2, 65, 5], ['max']), vals('rem', [63, 3, 100, 4], ['all']), vals('rem', [77, 5, 110, 2], ['all'])],
  },
  { k: 'lrem', name: 'わられる数を求める', group: G3, sub: 'どちらでわっても同じあまり', form: '{0} でわっても {1} でわっても\n{2} あまる自然数のうち、\n{3} 以上でいちばん小さい数', f: [I('1つめのわる数', 's'), I('2つめのわる数', 's'), I('あまり', 's'), I('何以上')], ex: [vals('lrem', [6, 8, 1, 100]), vals('lrem', [12, 18, 5, 100]), vals('lrem', [4, 6, 3, 10])] },
  {
    k: 'tile',
    name: '長方形と正方形',
    group: G4,
    sub: 'タイルをしく・紙をならべる',
    form: 'たて {0} cm、よこ {1} cm の長方形\n{a} 正方形',
    f: [I('たて', 's'), I('よこ', 's')],
    o: [{ name: '分けるか、ならべるか', items: [{ v: 'cut', t: 'を分けた、いちばん大きい' }, { v: 'join', t: 'をならべた、いちばん小さい' }] }],
    ex: [vals('tile', [24, 36], ['cut']), vals('tile', [12, 18], ['join']), vals('tile', [90, 126], ['cut'])],
    preview: soft((v) => rectFig(rInt(v.f[0], 'たて', len), rInt(v.f[1], 'よこ', len))),
  },
  {
    k: 'box',
    name: '直方体と立方体',
    group: G4,
    sub: '箱をつむ・立方体に分ける',
    form: 'たて {0} cm、よこ {1} cm、\n高さ {2} cm の直方体\n{a} 立方体',
    f: [I('たて', 's'), I('よこ', 's'), I('高さ', 's')],
    o: [{ name: '分けるか、つむか', items: [{ v: 'cut', t: 'を分けた、いちばん大きい' }, { v: 'join', t: 'をつんだ、いちばん小さい' }] }],
    ex: [vals('box', [18, 30, 12], ['cut']), vals('box', [6, 8, 4], ['join']), vals('box', [12, 15, 10], ['join'])],
    preview: soft((v) => boxFig(rInt(v.f[0], 'たて', len), rInt(v.f[1], 'よこ', len), rInt(v.f[2], '高さ', len), null)),
  },
  {
    k: 'bus',
    name: 'バスの時刻',
    group: G4,
    sub: '次に同時に出るのは何時',
    form: '{0} 分おきのバスと\n{1} 分おきのバスが、\n{2} 時 {3} 分に同時に出た。\n次に同時に出る時刻',
    f: [I('1つめの間かく', 's'), I('2つめの間かく', 's'), I('時', 's'), I('分', 's')],
    ex: [vals('bus', [12, 18, 8, 0]), vals('bus', [15, 20, 9, 30]), vals('bus', [14, 24, 7, 50])],
    preview: soft((v) => {
      const a = rInt(v.f[0], '間かく', { min: 1, max: 180 }),
        c = rInt(v.f[1], '間かく', { min: 1, max: 180 });
      return timeFig(a, c, lcmAll([a, c]), { upA: 0, upB: 0, names: [`${a}分おき`, `${c}分おき`], unit: '分' });
    }),
  },
  {
    k: 'cyc',
    name: 'くりかえしが重なる',
    group: G4,
    sub: 'セミの年・見回りの日など',
    form: '{0} と {1} の\n{a} ごとに起こる2つのこと。\nいま同時に起きたとき、次は？',
    f: [I('1つめ', 's'), I('2つめ', 's')],
    o: [{ name: '時間の単位', items: [{ v: 'y', t: '年' }, { v: 'd', t: '日' }, { v: 'm', t: '分' }, { v: 's', t: '秒' }] }],
    ex: [vals('cyc', [13, 17], ['y']), vals('cyc', [6, 8], ['d']), vals('cyc', [45, 60], ['s'])],
    note: '$13$ 年ごとと $17$ 年ごとのセミ、当番の日、信号の秒など',
  },
  {
    k: 'share',
    name: '人に分ける',
    group: G4,
    sub: 'できるだけ多くの人に',
    form: 'みかん {0} 個と、りんご {1} 個を、\nできるだけ多くの人に等しく分ける。\nみかんは {2} 個 {a}、\nりんごは {3} 個 {b}',
    f: [I('みかん', 's'), I('りんご', 's'), I('みかんのあまり', 's'), I('りんごのあまり', 's')],
    o: [{ name: 'みかん', items: [{ v: 'over', t: 'あまる' }, { v: 'short', t: 'たりない' }] }, { name: 'りんご', items: [{ v: 'over', t: 'あまる' }, { v: 'short', t: 'たりない' }] }],
    ex: [vals('share', [48, 36, 0, 0], ['over', 'over']), vals('share', [50, 38, 2, 2], ['over', 'over']), vals('share', [51, 33, 3, 3], ['over', 'short'])],
    note: 'ちょうど分けられるときは、$0$ 個あまる とする',
  },
];

/* ---- 読みとり ---- */

const err = (s: string): never => {
  throw new UserError(s);
};
const readList = (v: Vals): number[] => rList(v.f[0], '数', { int: true, min: 2, max: 10000, minLen: 2, maxLen: 3 }).map((q) => q.n);
const UNIT = { y: '年', d: '日', m: '分', s: '秒' } as const;

function read(v: Vals): P {
  const n = (i: number, name: string, min: number, max: number): number => rInt(v.f[i], name, { min, max });
  switch (v.k) {
    case 'pf': {
      const a = n(0, '数', 0, 100000);
      if (a < 2) throw new UserError(`${a} は、素数のかけ算では表せません。2 以上の自然数を入れてください`);
      return { text: `${a} を素因数分解`, ask: { text: '素因数分解しよう。', lines: [ctr(`${a}`)] }, start: `${a} を素数だけのかけ算に分ける`, solve: () => solvePf(a) };
    }
    case 'pow': {
      const s = nodesStr(v.f[0]),
        ps = readPow(s);
      return { text: `${plain(s)} を累乗の形で`, ask: { text: '累乗の指数を使って表そう。', lines: [ctr(s)] }, start: '累乗の形で書く', solve: () => solvePow(ps) };
    }
    case 'isp': {
      const a = n(0, '数', 1, 100000);
      return { text: `${a} は素数か`, ask: { text: `$${a}$ は、素数かな？` }, start: `${a} が素数かを調べる`, solve: () => solveIsp(a) };
    }
    case 'sel': {
      const a = rList(v.f[0], 'ならべる数', { int: true, min: 1, max: 1000, minLen: 2, maxLen: 8 }).map((q) => q.n);
      if (new Set(a).size < a.length) err('同じ数が2つあります。ちがう数を入れてください');
      return { text: `${a.join('、')} の中の素数`, ask: { text: '次の数の中から、素数をすべてえらぼう。', lines: a.length > 5 ? [ctr(a.slice(0, 4).join('"、"')), ctr(a.slice(4).join('"、"'))] : [ctr(a.join('"、"'))] }, start: '素数でない数を見つけて消す', solve: () => solveSel(a) };
    }
    case 'sieve': {
      const a = n(0, 'はじめの数', 1, 1000),
        b = n(1, '終わりの数', 1, 1000);
      if (a >= b) err('終わりの数は、はじめの数より大きくしてください');
      if (b - a >= 100) err('一度に調べられるのは 100 個までです。範囲をせまくしてください');
      return { text: `${a} から ${b} までの素数`, ask: { text: `$${a}$ から $${b}$ までの自然数のうち、素数をすべて求めよう。` }, start: '素数でない数を、順に消していく', solve: () => solveSieve(a, b) };
    }
    case 'mul': {
      const a = n(0, '調べる数', 2, 10000),
        b = n(1, 'もとになる数', 2, 1000);
      return { text: `${a} は ${b} の倍数か`, ask: { text: `$${a}$ は、$${b}$ の倍数かな？\n素因数分解して調べよう。` }, start: `${a} が ${b} の倍数かを調べる`, solve: () => solveMul(a, b) };
    }
    case 'divs': {
      const a = n(0, '数', 1, 100000),
        w = rOpt(v, 0, ['all', 'cnt'] as const),
        f = factor(a),
        c = divisors(a).length;
      if (w === 'all' && a > 1) {
        const s = split(f);
        const side = s.side[1] + 1;
        if (c > 48 || (f.length > 1 && !gridFits(side, c / side))) err(`${a} の約数は ${c} 個もあり、画面に書ききれません。「個数だけ」をえらぶか、もっと小さい数にしてください`);
      }
      return { text: `${a} の約数${w === 'all' ? 'をすべて' : 'の個数'}`, ask: { text: w === 'all' ? `$${a}$ の約数を、すべて求めよう。` : `$${a}$ の約数は、何個あるかな？` }, start: w === 'all' ? `${a} の約数を ぜんぶ見つける` : `${a} の約数の個数を求める`, solve: () => solveDivs(a, w) };
    }
    case 'gcm': {
      const a = readList(v),
        w = rOpt(v, 0, ['g', 'l'] as const),
        h = rOpt(v, 1, ['lad', 'exp'] as const);
      if (new Set(a).size < a.length) err('同じ数が2つあります。ちがう数を入れてください');
      if (h === 'exp' && primesOf(a.map(factor)).length > 6) err('素数の種類が多くて、表に書ききれません。「はしご算」をえらんでください');
      if (w === 'l' && lcmAll(a) > 1e8) err('最小公倍数が大きくなりすぎます。もっと小さい数にしてください');
      const nm = w === 'g' ? '最大公約数' : '最小公倍数',
        by = h === 'lad' ? 'はしご算' : '指数をくらべる方法';
      return { text: `${a.join('、')} の${nm}`, ask: { text: `${nm}を求めよう。（${by}）`, lines: [ctr(a.join('"、"'))] }, start: `${a.join(' と ')} の${nm}を求める`, solve: () => solveGcm(a, w, h) };
    }
    case 'sq': {
      const o = rOpt(v, 0, ['x', 'd'] as const),
        k = rOpt(v, 1, ['p2', 'p3'] as const) === 'p2' ? 2 : 3,
        a = n(0, 'もとの数', 2, k === 2 ? 100000 : 10000);
      return {
        text: `${a} ${o === 'x' ? 'に何をかける' : 'を何でわる'}と ${k}乗になる？`,
        ask: { text: `$${a}$ ${o === 'x' ? 'に、できるだけ小さい自然数をかけて' : 'を、できるだけ小さい自然数でわって'}、ある自然数の${k}乗にしたい。\n${o === 'x' ? 'どんな数をかければ' : 'どんな数でわれば'}よいかな？ また、どんな数の${k}乗になるかな？` },
        start: `${a} ${o === 'x' ? 'に何をかける' : 'を何でわる'}と ${k}乗になる？`,
        solve: () => solveSq(a, o, k),
      };
    }
    case 'rt': {
      const a = n(0, '調べる数', 2, 100000),
        k = rOpt(v, 0, ['p2', 'p3'] as const) === 'p2' ? 2 : 3;
      return { text: `${a} は何の${k}乗か`, ask: { text: `素因数分解を使って、$${a}$ がどんな自然数の${k}乗になるかを調べよう。` }, start: `${a} がどんな数の ${k}乗かを調べる`, solve: () => solveRt(a, k) };
    }
    case 'fact': {
      const a = n(0, '終わりの数', 2, 100),
        p = n(1, '素数', 2, 100);
      if (!isPrime(p)) err(`${p} は素数ではありません。2、3、5 のような素数を入れてください`);
      if (p > a) err(`${p} は、1 から ${a} までの積の中に出てきません。${a} 以下の素数にしてください`);
      return { text: `1 から ${a} までの積の中の ${p}`, ask: { text: `$1$ から $${a}$ までの自然数の積を素因数分解する。\n$${p}$ の指数は、いくつになるかな？`, lines: [ctr(`1×2×3×…×${a}`)] }, start: `積の中に ${p} が何枚あるかを数える`, solve: () => solveFact(a, p) };
    }
    case 'gl': {
      const G = n(0, '最大公約数', 1, 1000),
        L = n(1, '最小公倍数', 1, 100000),
        A = n(2, '一方の数', 1, 100000);
      if (L % G) err('最小公倍数は、最大公約数の倍数になるはずです。数を見直してください');
      if (A % G) err(`一方の数は、最大公約数 ${G} の倍数になるはずです。数を見直してください`);
      if (L % A) err(`一方の数は、最小公倍数 ${L} の約数になるはずです。数を見直してください`);
      if (gcdAll([A / G, L / A]) > 1) err('この3つの数に合う、もう一方の数はありません。数を見直してください');
      return { text: `最大公約数 ${G}、最小公倍数 ${L}、一方が ${A}`, ask: { text: `2つの自然数がある。最大公約数は $${G}$、最小公倍数は $${L}$、一方の数は $${A}$。\nもう一方の数を求めよう。` }, start: 'もう一方の数を求める', solve: () => solveGl(G, L, A) };
    }
    case 'gl2': {
      const G = n(0, '最大公約数', 1, 1000),
        L = n(1, '最小公倍数', 1, 100000);
      if (L % G) err('最小公倍数は、最大公約数の倍数になるはずです。数を見直してください');
      if (L === G) err('最大公約数と最小公倍数が同じなら、2つの数も同じ数です。ちがう数を入れてください');
      if (pairsGl(G, L).length > 8) err('組が多すぎます。もっと小さい数にしてください');
      return { text: `最大公約数 ${G}、最小公倍数 ${L} の2つの数`, ask: { text: `最大公約数が $${G}$、最小公倍数が $${L}$ になる2つの自然数の組を、すべて求めよう。` }, start: '2つの数の組を ぜんぶ求める', solve: () => solveGl2(G, L) };
    }
    case 'rem': {
      const M = n(0, '1つめの数', 2, 10000),
        r = n(1, '1つめのあまり', 0, 1000),
        N = n(2, '2つめの数', 2, 10000),
        s = n(3, '2つめのあまり', 0, 1000),
        w = rOpt(v, 0, ['max', 'all'] as const);
      if (!r && !s) err('あまりがどちらも 0 なら、「公約数・公倍数」の型で、最大公約数を求めてください');
      if (r >= M || s >= N) err('あまりは、わられる数より小さい数にしてください');
      const g = gcdAll([M - r, N - s]);
      if (g <= Math.max(r, s)) err(`このあまりになる自然数はありません（両方をわりきる数は ${g} までで、あまりより大きくなりません）。数を見直してください`);
      if (divisors(g).length > 16) err('答えが多すぎます。もっと小さい数にしてください');
      return { text: `${M} は ${r} あまり、${N} は ${s} あまる数`, ask: { text: `ある自然数で $${M}$ をわると $${r}$ あまり、$${N}$ をわると $${s}$ あまる。\nこのような自然数${w === 'max' ? 'のうち、いちばん大きい数' : 'を、すべて'}求めよう。`.replace('数求め', '数を求め') }, start: 'わる数 □ を求める', solve: () => solveRem(M, r, N, s, w) };
    }
    case 'lrem': {
      const a = n(0, '1つめのわる数', 2, 1000),
        c = n(1, '2つめのわる数', 2, 1000),
        r = n(2, 'あまり', 0, 999),
        min = n(3, '何以上', 1, 100000);
      if (!r) err('あまりが 0 なら、「公約数・公倍数」の型で、最小公倍数を求めてください');
      if (r >= Math.min(a, c)) err('あまりは、わる数より小さい数にしてください');
      if (lcmAll([a, c]) > 1e6) err('公倍数が大きくなりすぎます。もっと小さい数にしてください');
      if (lremAns(a, c, r, min) < 1) err('答えが 0 になってしまいます。「何以上」を大きくしてください');
      return { text: `${a} でも ${c} でも ${r} あまる、${min} 以上の数`, ask: { text: `$${a}$ でわっても $${c}$ でわっても $${r}$ あまる自然数がある。\n$${min}$ 以上で、いちばん小さい数を求めよう。` }, start: '□ にあてはまる数を求める', solve: () => solveLrem(a, c, r, min) };
    }
    case 'tile': {
      const H = n(0, 'たて', 1, 1000),
        W = n(1, 'よこ', 1, 1000),
        w = rOpt(v, 0, ['cut', 'join'] as const);
      if (H === W) err('たてとよこが同じなので、はじめから正方形です。ちがう長さにしてください');
      return {
        text: `${H}cm×${W}cm の長方形${w === 'cut' ? 'を正方形に分ける' : 'をならべて正方形に'}`,
        ask: { text: w === 'cut' ? `たて $${H}'cm'$、よこ $${W}'cm'$ の長方形の床に、同じ大きさの正方形のタイルを、すき間なくしく。\nタイルをできるだけ大きくするとき、1辺は何 cm かな？ タイルは何枚いるかな？` : `たて $${H}'cm'$、よこ $${W}'cm'$ の長方形の紙を、同じ向きにすき間なくならべて、正方形を作る。\nいちばん小さい正方形の1辺は何 cm かな？ 紙は何枚いるかな？` },
        start: w === 'cut' ? 'いちばん大きい正方形の1辺を求める' : 'いちばん小さい正方形の1辺を求める',
        solve: () => solveTile(H, W, w),
      };
    }
    case 'box': {
      const A = n(0, 'たて', 1, 300),
        B = n(1, 'よこ', 1, 300),
        C = n(2, '高さ', 1, 300),
        w = rOpt(v, 0, ['cut', 'join'] as const);
      if (A === B && B === C) err('たて・よこ・高さが同じなので、はじめから立方体です。ちがう長さにしてください');
      if (w === 'join' && lcmAll([A, B, C]) > 10000) err('立方体が大きくなりすぎます。もっと小さい数にしてください');
      const at3 = `たて $${A}'cm'$、よこ $${B}'cm'$、高さ $${C}'cm'$ の直方体`;
      return {
        text: `${A}cm×${B}cm×${C}cm の直方体${w === 'cut' ? 'を立方体に分ける' : 'をつんで立方体に'}`,
        ask: { text: w === 'cut' ? `${at3}を、同じ大きさの立方体に、すき間なく分ける。\n立方体をできるだけ大きくするとき、1辺は何 cm かな？ 立方体は何個できるかな？` : `${at3}の箱を、同じ向きにすき間なくつみ重ねて、立方体を作る。\nいちばん小さい立方体の1辺は何 cm かな？ 箱は何個いるかな？` },
        start: w === 'cut' ? 'いちばん大きい立方体の1辺を求める' : 'いちばん小さい立方体の1辺を求める',
        solve: () => solveBox(A, B, C, w),
      };
    }
    case 'bus': {
      const a = n(0, '1つめの間かく', 1, 180),
        c = n(1, '2つめの間かく', 1, 180),
        h = n(2, '時', 0, 23),
        m = n(3, '分', 0, 59);
      if (a === c) err('間かくが同じなので、いつも同時に出ます。ちがう間かくにしてください');
      return { text: `${a}分おきと${c}分おきのバス`, ask: { text: `A 行きのバスは $${a}$ 分おき、B 行きのバスは $${c}$ 分おきに出る。\n$${h}"時"${m ? `${m}"分"` : ''}$ に、2つのバスが同時に出た。次に同時に出るのは、何時何分かな？` }, start: '次に同時に出る時刻を求める', solve: () => solveMeet(a, c, '分', { bus: { h, m } }) };
    }
    case 'cyc': {
      const a = n(0, '1つめ', 1, 1000),
        c = n(1, '2つめ', 1, 1000),
        u = UNIT[rOpt(v, 0, ['y', 'd', 'm', 's'] as const)];
      if (a === c) err('同じ間かくなので、いつも同時に起こります。ちがう数にしてください');
      const what =
        u === '年' ? `$${a}$ 年ごとに大量に出てくるセミ A と、$${c}$ 年ごとに大量に出てくるセミ B がいる。\n今年、両方が同時に出てきた。` : u === '日' ? `A さんは $${a}$ 日ごと、B さんは $${c}$ 日ごとに、花の水やりをする。\n今日、2人が同じ日に水やりをした。` : u === '分' ? `ふん水 A は $${a}$ 分ごと、ふん水 B は $${c}$ 分ごとにふき上がる。\nいま、2つが同時にふき上がった。` : `ランプ A は $${a}$ 秒ごと、ランプ B は $${c}$ 秒ごとに光る。\nいま、2つが同時に光った。`;
      return { text: `${a}${u}ごとと${c}${u}ごとが重なるとき`, ask: { text: `${what}次に同時になるのは、何${u}後かな？` }, start: `次に同時になるのは、何${u}後かを求める`, solve: () => solveMeet(a, c, u) };
    }
    case 'share': {
      const A = n(0, 'みかん', 1, 1000),
        B = n(1, 'りんご', 1, 1000),
        r0 = n(2, 'みかんのあまり', 0, 500),
        s0 = n(3, 'りんごのあまり', 0, 500);
      const sg = (i: number): 1 | -1 => (rOpt(v, i, ['over', 'short'] as const) === 'over' ? 1 : -1);
      const q: Share = { A, B, r: r0 * sg(0) || 0, s: s0 * sg(1) || 0 };
      if (q.r >= A || q.s >= B) err('あまりは、はじめの数より小さくしてください');
      const g = gcdAll([A - q.r, B - q.s]),
        lim = Math.max(r0, s0);
      if (g <= lim) err(`両方をわりきる人数は、多くても ${g} 人です。あまり（たりない数）は、人数より小さいはずなので、数を見直してください`);
      const w = (nm: string, d: number): string => `${nm}は ${d > 0 ? `$${d}$ 個あまり` : d < 0 ? `$${-d}$ 個たりなくなり` : 'ちょうど分けられ'}`;
      const how = q.r || q.s ? `${w('みかん', q.r)}、${w('りんご', q.s).replace(/り$/, 'る').replace(/られ$/, 'られる').replace(/なる$/, 'なる')}。` : 'どちらも、あまりなく分けられる。';
      return { text: `みかん${A}個とりんご${B}個を分ける`, ask: { text: `みかん $${A}$ 個と、りんご $${B}$ 個を、何人かに同じ数ずつ分ける。\n${how}\n人数をできるだけ多くすると、何人に分けられるかな？` }, start: 'できるだけ多い人数を求める', solve: () => solveShare(q) };
    }
    default:
      return err('この問題は開けませんでした。型をえらびなおしてください');
  }
}

export const theme: Theme<P> = {
  id: 'prime',
  kinds,
  make,
  read,
  text: (p) => p.text,
  ask: (p) => p.ask,
  start: (p) => p.start,
  solve: (p) => p.solve(),
  points,
};
export { listMx };
