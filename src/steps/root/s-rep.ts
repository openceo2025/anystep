/* 小数と分数：分数を小数にする（dec）・循環小数を分数にする（rep）。 */
import { gcd, Q, type Rat } from '../../core/rational.ts';
import { UserError, type EdNode } from '../../core/step.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { calc, calc0, ctr, eq } from '../../kit/line.ts';
import { rNum, vals } from '../../kit/vals.ts';
import { nMx, qnum } from '../../math/num.ts';
import { divFig, repFig, type RepRow } from './figs2.ts';
import { cycMx, dotD, factorMx, longMx, nMxS, type Part } from './part.ts';

/* ---- 循環小数を読む ---- */

export interface Cyc {
  /** 整数の部分・くり返さない部分・くり返す部分（数字のまま） */
  int: string;
  pre: string;
  cyc: string;
  neg: boolean;
  q: Rat;
}
/** 0.1212... のように、点を3つ打った小数を読む。ふつうの数なら null */
export function readCyc(a: readonly EdNode[], name: string): Cyc | null {
  const s = nMxS(a);
  const m = /^\(?(-?)(\d+)\.(\d*)\.\.\.?\)?$/.exec(s);
  if (!m) return null;
  const [, sg, int, d] = m;
  for (let len = 1; len <= 9; len++)
    for (let p = len; p >= 1; p--) {
      const pre = d.slice(0, len - p),
        rest = d.slice(len - p),
        cyc = rest.slice(0, p);
      if (rest.length < 2 * p) continue;
      if ([...rest].some((x, i) => x !== cyc[i % p])) continue;
      if (/^0+$/.test(cyc)) throw new UserError(`${name}は、0 が続いています。... をとって、${int}.${pre} のように入れてください`);
      if (/^9+$/.test(cyc)) throw new UserError(`${name}は、9 が続いています。9 が続く小数は、1つ上の位にくり上げた数と同じになります。ほかの小数を入れてください`);
      const all = Number(int + pre + cyc),
        head = Number(int + pre || '0');
      return { int: String(Number(int)), pre, cyc, neg: sg === '-', q: Q((all - head) * (sg ? -1 : 1), 10 ** pre.length * (10 ** p - 1)) };
    }
  throw new UserError(`${name}は、くり返しが分かるように、0.333... や 0.1212... のように、2回以上くり返して入れてください`);
}
export const cycLong = (c: Cyc, least: number = 4): string => (c.neg ? '-' : '') + longMx(c.int, c.pre, c.cyc, least);
export const cycDot = (c: Cyc): string => (c.neg ? '-' : '') + cycMx(c.int, c.pre, c.cyc);

/* ---- dec：分数 → 小数 ---- */

interface DecP {
  n: number;
  d: number;
}
export const dec: Part<DecP> = {
  kind: {
    k: 'dec',
    name: '分数を小数に',
    group: '数の分類',
    sub: '1/7 や 3/8 を小数で表す',
    form: '分数 {0} を小数で表すと？',
    f: [{ name: '分数', keys: ['frac'], ops: '', size: 'm' }],
    ex: [vals('dec', ['[1/3]']), vals('dec', ['[3/8]']), vals('dec', ['[1/7]']), vals('dec', ['[5/6]']), vals('dec', ['[4/33]']), vals('dec', ['[15/11]'])],
  },
  make: (t) => {
    const r = t.rng();
    if (r < 0.28) return vals('dec', [t.pick(['[3/8]', '[1/8]', '[5/8]', '[7/8]', '[3/4]', '[9/4]', '[3/20]', '[7/20]', '[4/25]', '[5/16]', '[7/40]'])]);
    if (r < 0.52) return vals('dec', [t.pick(['[1/3]', '[2/3]', '[4/3]', '[5/3]', '[1/9]', '[2/9]', '[4/9]', '[5/9]', '[7/9]', '[8/9]'])]);
    if (r < 0.76) return vals('dec', [t.pick(['[1/11]', '[2/11]', '[3/11]', '[5/11]', '[7/11]', '[15/11]', '[4/33]', '[7/33]', '[5/37]', '[1/27]', '[4/27]', '[5/27]'])]);
    if (r < 0.9) return vals('dec', [t.pick(['[1/6]', '[5/6]', '[7/6]', '[1/12]', '[5/12]', '[7/12]', '[4/15]', '[7/15]', '[1/15]', '[5/22]'])]);
    return vals('dec', [`[${t.ri(1, 6)}/7]`]);
  },
  read(v) {
    const q = rNum(v.f[0], '分数', { pos: true, max: 99 });
    if (q.d === 1) throw new UserError('分子が分母でわりきれて、整数になります。1/7 や 3/8 のような分数を入れてください');
    if (q.n > 9999 || q.d > 9999) throw new UserError('分母と分子のけた数が多すぎます。もう少し小さい数にしてください');
    if (run(q.n, q.d).digits.length > 12) throw new UserError(`この分数は、くり返しが長すぎて、画面に入りません（12けたまで）。分母を 7、11、13、27 などにしてください`);
    return { n: q.n, d: q.d };
  },
  text: (p) => `分数 ${p.n}/${p.d} を小数で表す`,
  ask: (p) => ({ text: '次の分数を、小数で表す。', lines: [ctr(`[${p.n}/${p.d}]`)] }),
  start: (p) => `$${p.n}÷${p.d}$ を、どこまでも計算する`,
  solve({ n, d }) {
    const b = steps();
    const { int, digits, rems, loop } = run(n, d);
    const tot = digits.length;
    const F = (show: number, o: { loop?: boolean; dots?: boolean; end?: boolean } = {}): ReturnType<typeof divFig> =>
      divFig({ int: String(int), digits, rems, show, total: tot, ...(o.loop && loop ? { loop } : {}), ...(o.dots && loop ? { dots: [loop[0] + 1, loop[1]] as [number, number] } : {}), end: o.end, alt: `${n}÷${d} の、商とあまりのならび` });
    b.start(ctr(`[${n}/${d}]=${n}÷${d}`), { label: 'わり算になおす', desc: `分数は「分子 ÷ 分母」。$${n}÷${d}$ を計算すると、小数になる${int === 0 ? `。$${n}$ は $${d}$ より小さいから、はじめの商は 0` : `。はじめの商は $${int}$、あまりは $${rems[0]}$`}`, goal: `$${n}÷${d}$ を、どこまでも計算する`, fig: F(0) });
    const last = digits.map((_, i) => ctr(`${rems[i]}0÷${d}=#a{${digits[i]}}"　あまり "#b{${rems[i + 1]}}`));
    b.group({
      label: 'わり算を続ける',
      goal: 'あまりに 0 をつけて、わり算を続ける',
      desc: loop ? `あまりが、前に出た $${rems[tot]}$ と同じになった` : 'あまりが 0 になって、わりきれた',
      quiz: choose('はじめの、小数第1位の数字は？', `$${digits[0]}$`, [
        [`$${rems[1]}$`, 'それは、あまり。商のほうを書くよ'],
        [`$${(digits[0] + 1) % 10}$`, `$${rems[0]}0÷${d}$ を計算してみよう`],
        [`$${(digits[0] + 9) % 10}$`, `$${rems[0]}0$ の中に、$${d}$ は何回入るかな`],
      ]),
    });
    last.forEach((l, i) => {
      const end = i === tot - 1;
      b.step(l, {
        label: `小数第${i + 1}位`,
        desc: end ? (loop ? `あまりが $${rems[i + 1]}$。前にも出てきた数にもどった！` : 'あまりが $0$ になった。ここで終わり') : `あまり $${rems[i]}$ に 0 をつけて、$${rems[i]}0÷${d}$。商は $${digits[i]}$、あまりは $${rems[i + 1]}$`,
        fresh: true,
        fig: F(i + 1, end ? { loop: true, end: true } : {}),
        ...(end
          ? {
              why: loop
                ? why('なぜ、同じならびがくり返すの？', `あまりが前と**同じ数**になると、そこから先は、まったく同じ計算をくり返すから。`, [
                    { fig: F(tot, { loop: true }), note: `あまりが $${rems[tot]}$ にもどったので、商もまた同じならびになる` },
                    { text: `$${d}$ でわったあまりは、$0$ から $${d - 1}$ までしかない。わりきれないときは、いつか必ず同じあまりが出るよ。` },
                  ])
                : why('なぜ、わりきれるの？', '分母の素因数が **2 と 5 だけ**のとき、分母を 10、100、1000… にできる。だから、終わりのある小数になる。', [
                    { lines: [ctr(`${d}=${factorMx(d)}`), ctr(`[${n}/${d}]=[${(n * 10 ** tot) / d}/${10 ** tot}]`)], note: `分母を $${10 ** tot}$ にできる` },
                  ]),
            }
          : {}),
      });
    });
    if (!loop) {
      const s = `${int}.${digits.join('')}`;
      b.add(ctr(`[${n}/${d}]=#a{${s}}`), {
        label: '有限小数',
        goal: '商をならべて、小数に書く',
        desc: 'とちゅうで終わる小数を、**有限小数**という',
        fresh: true,
        fig: F(tot, { end: true }),
        quiz: choose('この小数の名前は？', '有限小数', [['循環小数', '同じならびが、ずっと続いているかな'], ['無理数', '分数で表せる数は、有理数だよ']]),
        why: why('有限小数は、有理数なの？', '分数で表せる数が**有理数**。有限小数は、いつも分数になおせる。', [{ lines: ctr(`${s}=[${Math.round(Number(s) * 10 ** tot)}/${10 ** tot}]=[${n}/${d}]`) }]),
      });
      return b.done({ answer: `$${s}$（有限小数）`, check: `$${s}×${d}=${n}$。もとの分子にもどる！`, doneGoal: 'わりきれた！' });
    }
    const pre = digits.slice(0, loop[0]).join(''),
      cyc = digits.slice(loop[0]).join('');
    const C: Cyc = { int: String(int), pre, cyc, neg: false, q: Q(n, d) };
    b.add(ctr(`[${n}/${d}]=${cycLong(C, 6)}`), {
      label: '循環小数',
      goal: '商をならべて、小数に書く',
      desc: `$${cyc}$ が、どこまでもくり返す。このような小数を、**循環小数**という`,
      fresh: true,
      fig: F(tot, { loop: true }),
      quiz: choose('くり返す部分は、どれ？', `$'${cyc}'$`, [
        pre ? [`$'${pre + cyc}'$`, `はじめの $'${pre}'$ は、1回しか出てこないよ`] : null,
        cyc.length > 1 ? [`$'${cyc.slice(0, -1)}'$`, 'あまりがもどった所までを、見よう'] : [`$'${cyc}${(Number(cyc) + 1) % 10}'$`, '次の数字を、計算してたしかめよう'],
        ['くり返さない', '同じあまりが、出てこなかったかな'],
      ]),
      why: why('循環小数は、無理数なの？', '無理数ではない。**分数で表せる**から、循環小数も有理数。', [{ lines: ctr(`${cycLong(C)}=[${n}/${d}]`) }, { text: '無理数は、$√2$ や $π$ のように、終わりもなく、くり返しにもならない小数になる数だよ。' }]),
    });
    b.add(ctr(`[${n}/${d}]=${cycDot(C)}`), {
      label: '点をつけて書く',
      goal: 'くり返しを、点を使って短く書く',
      desc: cyc.length === 1 ? `くり返す数字 $${cyc}$ の上に、点をつける` : `くり返す部分の、**はじめ**の $${cyc[0]}$ と**終わり**の $${cyc[cyc.length - 1]}$ の上に、点をつける`,
      fresh: true,
      fig: F(tot, { loop: true, dots: true }),
      quiz: choose('点をつけた書き方は、どれ？', `$${cycDot(C)}$`, [
        cyc.length > 2 ? [`$${int}'.'${pre ? `'${pre}'` : ''}${[...cyc].map(dotD).join('')}$`, '点は、はじめと終わりの数字だけにつけるよ'] : null,
        pre ? [`$${int}'.'${dotD(pre[0])}${pre.length > 1 ? `'${pre.slice(1)}'` : ''}${cyc.length > 1 ? `'${cyc.slice(0, -1)}'` : ''}${dotD(cyc[cyc.length - 1])}$`, 'くり返しが始まる所を、見直そう'] : null,
        cyc.length > 1 ? [`$${int}'.'${pre ? `'${pre}'` : ''}${dotD(cyc[0])}'${cyc.slice(1)}'$`, 'くり返しの終わりにも、点がいるよ'] : [`$${int}'.'${pre ? `'${pre}'` : ''}'${cyc}'$`, '点が無いと、そこで終わる小数になってしまうよ'],
        [`$${dotD(String(int))}'.${pre + cyc}'$`, '点をつけるのは、小数点より右の、くり返す数字だよ'],
      ]),
      why: why('点は、どこにつけるの？', 'くり返す部分の**はじめと終わり**の数字の上。くり返しが1けたなら、点は1つ。', [
        { lines: [ctr(`0.333…=0'.'${dotD('3')}`), ctr(`0.1212…=0'.'${dotD('1')}${dotD('2')}`), ctr(`0.142857142857…=0'.'${dotD('1')}'4285'${dotD('7')}`)] },
      ], '3けた以上くり返すとき、ぜんぶの数字に点をつけないこと。'),
    });
    return b.done({ answer: `$${cycDot(C)}$（$=${cycLong(C, 6)}$、循環小数）`, check: `電卓で $${n}÷${d}$ を計算すると、$${trunc(n, d)}…$。同じならびになる！`, doneGoal: 'くり返しが、見つかった！' });
  },
};
/** 小数第8位までの数字（四捨五入しない） */
const trunc = (n: number, d: number): string => {
  if (n < 0) return `-${trunc(-n, d)}`;
  let r = n % d,
    s = `${Math.floor(n / d)}.`;
  for (let i = 0; i < 8; i++) {
    s += Math.floor((r * 10) / d);
    r = (r * 10) % d;
  }
  return s;
};
/** わり算を、わりきれるか、同じあまりが出るまで続ける */
export function run(n: number, d: number): { int: number; digits: number[]; rems: number[]; loop: [number, number] | null } {
  const int = Math.floor(n / d);
  const rems = [n % d],
    digits: number[] = [];
  for (let i = 0; i < 60; i++) {
    const r = rems[rems.length - 1] * 10;
    digits.push(Math.floor(r / d));
    const m = r % d;
    const at = rems.indexOf(m);
    rems.push(m);
    if (m === 0) return { int, digits, rems, loop: null };
    if (at >= 0) return { int, digits, rems, loop: [at, digits.length] };
  }
  return { int, digits, rems, loop: null };
}

/* ---- rep：小数 → 分数 ---- */

type RepP = { c: Cyc } | { s: string; q: Rat };
export const rep: Part<RepP> = {
  kind: {
    k: 'rep',
    name: '小数を分数に',
    group: '数の分類',
    sub: '0.1212… を分数で表す',
    form: '小数 {0} を分数で表すと？',
    f: [{ name: '小数', ops: '.', size: 'l' }],
    ex: [vals('rep', ['0.333...']), vals('rep', ['0.1212...']), vals('rep', ['0.1666...']), vals('rep', ['0.25']), vals('rep', ['1.4545...']), vals('rep', ['0.123123...'])],
    note: 'くり返す小数は、2回以上くり返したあとに「.」を3つ打つ（0.1212...）',
  },
  make: (t) => {
    const r = t.rng();
    if (r < 0.3) return vals('rep', [((d) => `0.${d}${d}${d}...`)(t.pick(['1', '2', '3', '4', '5', '6', '7', '8']))]);
    if (r < 0.66) {
      const c = t.pick(['12', '15', '18', '21', '24', '27', '36', '45', '54', '63', '72', '81', '09', '03', '06', '30', '42', '48', '57', '69', '75', '84', '39', '51', '16', '25', '34']);
      return vals('rep', [`${t.chance(0.8) ? 0 : 1}.${c}${c}...`]);
    }
    if (r < 0.88) {
      const a = t.ri(0, 9),
        c = [1, 2, 3, 4, 5, 6, 7, 8].filter((x) => x !== a);
      const d = t.pick(c);
      return vals('rep', [`0.${a}${d}${d}${d}...`]);
    }
    if (r < 0.95) {
      const c = t.pick(['123', '135', '148', '162', '216', '243', '324', '351', '405', '037']);
      return vals('rep', [`0.${c}${c}...`]);
    }
    return vals('rep', [t.pick(['0.25', '0.75', '0.125', '0.36', '0.48', '1.2', '0.45', '0.075', '2.4'])]);
  },
  read(v) {
    const c = readCyc(v.f[0], '小数');
    if (c) {
      if (c.neg) throw new UserError('小数は、0 より大きい数にしてください');
      if (c.pre.length + c.cyc.length > 6) throw new UserError('くり返すまでのけた数が多すぎます。合わせて6けたまでにしてください');
      if (Number(c.int) > 99) throw new UserError('整数の部分は、99 以下にしてください');
      return { c };
    }
    const q = rNum(v.f[0], '小数', { pos: true, max: 9999, noFrac: true });
    if (q.d === 1) throw new UserError('整数です。0.333... や 0.25 のような小数を入れてください');
    return { s: nMxS(v.f[0]), q };
  },
  text: (p) => ('c' in p ? `循環小数 ${p.c.int}.${p.c.pre}${p.c.cyc}${p.c.cyc}… を分数で表す` : `小数 ${p.s} を分数で表す`),
  ask: (p) => ({ text: '次の小数を、分数で表す。', lines: 'c' in p ? [ctr(p.c.pre.length + p.c.cyc.length <= 4 ? `${cycDot(p.c)}"  （ "${cycLong(p.c)}" ）"` : cycLong(p.c))] : [ctr(p.s)] }),
  start: () => 'くり返す部分を、ひき算で消す',
  solve(p) {
    const b = steps();
    if (!('c' in p)) return finiteToFrac(p.s, p.q);
    const { c } = p,
      { int, pre, cyc, q } = c;
    const np = pre.length,
      nc = cyc.length;
    const tail = (k: number): string => {
      /* 10^k 倍したときの、小数点より右の数字 */
      let s = pre;
      while (s.length < k + 12) s += cyc;
      return s.slice(k, k + 6);
    };
    const whole = (k: number): string => {
      let s = pre;
      while (s.length < k) s += cyc;
      return String(Number(int + s.slice(0, k)));
    };
    const dec1 = (k: number): string => `${whole(k)}.${tail(k).slice(0, Math.max(4, Math.min(6, 2 * nc)))}…`;
    const cx = (k: number): string => (k === 0 ? 'x' : `${10 ** k}x`);
    const row = (id: string, k: number, pen: RepRow['pen']): RepRow => ({ id, name: cx(k), int: whole(k), frac: tail(k), pen });
    const X0 = row('a', 0, 'a'),
      LO = np ? row('a', np, 'a') : X0,
      HI = row('b', np + nc, 'b');
    const D = 10 ** (np + nc) - 10 ** np,
      N = Number(whole(np + nc)) - Number(whole(np));
    const alt = (k: number): string => `${cx(k)} と x を、小数点をそろえてならべた図`;
    b.start(ctr(cycLong(c, 6)), { label: '問題の小数', desc: `くり返す部分は $'${cyc}'$（${nc}けた）${np ? `。その前の $'${pre}'$ は、1回だけ` : ''}`, goal: 'くり返す部分を、ひき算で消す', fig: repFig([X0], { alt: 'x の小数' }) });
    b.add(eq('x', dec1(0), '=', { tag: '①' }), { label: 'x とおく', goal: '求める数を、文字でおく', desc: '終わりのない小数を、文字 $x$ でおく', fresh: true, why: why('なぜ、x とおくの？', '終わりのない小数は、そのままでは分母を決められない。**文字でおく**と、何倍かしたり、ひいたりできる。', [{ text: `$${cycLong(c)}$ は、小数第何位で終わるとも言えないから、$[${np || c.int === '0' ? '' : c.int}${cyc}/${10 ** nc}]$ のようには書けないよ。` }]) });
    let tagHi = '②';
    if (np) {
      tagHi = '③';
      b.add(eq(cx(np), dec1(np), '=', { tag: '②' }), {
        label: 'くり返しの前まで動かす',
        goal: '小数点のすぐ右から、くり返しが始まるようにする',
        desc: `$${10 ** np}$ 倍すると、小数点のすぐ右から $'${cyc}'$ がくり返す`,
        fresh: true,
        fig: repFig([LO], { alt: `${10 ** np}倍した小数` }),
        why: why(`なぜ、先に $${10 ** np}$ 倍するの？`, 'くり返さない部分を、小数点の左へ出すため。右がわを、くり返しだけにする。', [{ play: [repFig([X0], { alt: 'x の小数' }), repFig([LO], { alt: '10倍した小数' })], note: `$'${pre}'$ が、小数点の左へ動く` }]),
      });
    }
    const kHi = np + nc;
    b.add(eq(cx(kHi), dec1(kHi), '=', { tag: tagHi }), {
      label: 'くり返し1回分動かす',
      goal: '小数点より右が、同じならびの式を作る',
      desc: `くり返しは ${nc}けた。${np ? `さらに ` : ''}$${10 ** nc}$ 倍すると、右がわがまた同じならびになる`,
      fresh: true,
      fig: repFig([HI, LO], { tail: 'mark', alt: alt(kHi) }),
      quiz: choose(`$${cx(np)}$ と、小数点より右が同じになるのは？`, `$${cx(kHi)}$`, [
        nc > 1 ? [`$${cx(np + 1)}$`, `くり返しは ${nc}けた。1けただけ動かすと、ならびがずれるよ`] : [`$${2 * 10 ** np}x$`, '2倍しても、小数点の場所は動かないよ'],
        nc !== 3 ? [`$${cx(np + nc + 1)}$`, 'くり返しは何けたかな。その分だけ、小数点を動かそう'] : null,
        [`$${nc + np + 1}x$`, '小数点を動かすには、10、100、1000… をかけるよ'],
      ]),
      why: why(`なぜ、$${10 ** nc}$ 倍なの？`, `くり返しが **${nc}けた**だから、小数点を ${nc}けた動かすと、右がわのならびがぴったり重なる。`, [{ fig: repFig([HI, LO], { tail: 'mark', alt: alt(kHi) }), note: '赤い点線の中が、どちらも同じならび' }]),
    });
    const cD = `${D}x`;
    b.add(eq(cD, String(N)), {
      label: '上から下をひく',
      goal: 'ひき算で、終わりのない部分を消す',
      desc: `${tagHi} − ${np ? '②' : '①'}。小数点より右は、同じならびだから、ひくと消える`,
      fresh: true,
      fig: repFig([HI, LO], { tail: 'cut', ans: { name: cD, v: String(N) }, alt: 'ひき算をして、小数点より右が消えた図' }),
      quiz: choose(`${tagHi} − ${np ? '②' : '①'} は、どうなる？`, `$${cD}=${N}$`, [
        [`$${cx(kHi)}=${N}$`, `左がわも、ひき算をするよ。$${cx(kHi)}-${cx(np)}$ は？`],
        Number(whole(np)) > 0 ? [`$${cD}=${whole(kHi)}$`, '整数の部分も、わすれずにひこう'] : [`$${cD}=${N}.${cyc}…$`, '小数点より右は、ひくと消えるよ'],
        [`$${10 ** kHi + 10 ** np}x=${N}$`, 'たすのではなく、ひくよ'],
      ]),
      why: why('終わりのない小数を、ひいていいの？', 'どちらも、どこまでも**同じならび**が続く。だから、どのけたも同じ数どうしのひき算で、ぜんぶ 0 になる。', [{ fig: repFig([HI, LO], { tail: 'cut', ans: { name: cD, v: String(N) }, alt: 'ひき算の図' }) }]),
    });
    const g = gcd(N, D);
    b.group({ label: 'x を求める', goal: 'x の値を、分数で表す', desc: g > 1 ? `$${D}$ でわって、約分する` : `両辺を $${D}$ でわる`, quiz: choose('x を分数で表すと？', `$${nMx(q)}$`, [
      np || c.int === '0' ? [`$[${cyc}/${10 ** nc}]$`, `それは $${Number(`0.${cyc}`)}$ で、とちゅうで終わる小数だよ`] : [`$[${c.int}${cyc}/${10 ** nc}]$`, `それは $${Number(`${c.int}.${cyc}`)}$ で、とちゅうで終わる小数だよ`],
      [`$${nMx(Q(D, N))}$`, '分母と分子が、逆になっていないかな'],
      [`$[${N}/${10 ** (np + nc)}]$`, `x についている数は、$${D}$ だよ`],
    ]) });
    b.step(eq('x', `[${N}/${D}]`), { label: `両辺をわる`, desc: `両辺を $${D}$ でわる` });
    if (g > 1) b.step(eq('x', nMx(q)), { label: '約分する', desc: `分母と分子を、$${g}$ でわる`, why: why('9 や 99 は、どこから来たの？', '10倍 − 1倍 = 9倍、100倍 − 1倍 = 99倍。くり返しのけた数だけ、9 がならぶ。', [{ lines: [ctr('0.111…=[1/9]'), ctr('0.0101…=[1/99]'), ctr('0.001001…=[1/999]')] }]) });
    return b.done({ answer: `$${nMx(q)}$`, check: `$${q.n}÷${q.d}$ を計算すると、$${trunc(q.n, q.d)}…$。もとの小数にもどる！`, doneGoal: '分数で、表せた！' });
  },
};
function finiteToFrac(s: string, q: Rat): ReturnType<Part<RepP>['solve']> {
  const b = steps();
  const k = (s.split('.')[1] ?? '').length,
    N = Math.round(Number(s) * 10 ** k),
    D = 10 ** k,
    g = gcd(N, D);
  const [i, f] = s.split('.');
  const fig = repFig([{ id: 'a', name: 'x', int: i, frac: f, pen: 'a' }], { alt: `小数 ${s}` });
  fig.els = fig.els.filter((e) => e.id !== 'ax');
  b.start(calc0(s), { label: '問題の小数', desc: `小数第${k}位で終わる小数（有限小数）`, goal: '分母が 10、100、1000… の分数にする', fig });
  b.add(calc(`[${N}/${D}]`), {
    label: `分母を${D}にする`,
    goal: '小数点より右のけた数から、分母を決める',
    desc: `小数第${k}位までの数だから、$[1/${D}]$ が $${N}$ 個`,
    why: why('分母は、どうやって決めるの？', '小数第1位までなら 10、第2位までなら 100、第3位までなら 1000。', [{ lines: [ctr('0.1=[1/10]'), ctr('0.01=[1/100]'), ctr('0.001=[1/1000]')] }]),
    quiz: choose('分数になおすと？', `$[${N}/${D}]$`, [[`$[${N}/${D * 10}]$`, '小数点より右が、何けたかを数えよう'], [`$[${N}/${D / 10 > 1 ? D / 10 : 1000}]$`, '小数点より右が、何けたかを数えよう'], [`$[1/${N}]$`, 'その小数を、逆数にしていないかな']]),
  });
  if (g > 1) b.add(calc(nMx(q)), { label: '約分する', goal: 'できるだけ小さい数の分数にする', desc: `分母と分子を $${g}$ でわる`, why: why('なぜ、約分するの？', '大きさは同じで、数が小さいほうが読みやすいから。', [{ lines: ctr(`[${N}÷${g}/${D}÷${g}]=${nMx(q)}`) }]), quiz: choose('約分すると、どれ？', `$${nMx(q)}$`, [[`$[${q.n + 1}/${q.d}]$`, '分母と分子を、同じ数でわろう'], [`$[${q.n}/${q.d * 2}]$`, '分母と分子を、同じ数でわろう']]) });
  return b.done({ answer: `$${nMx(q)}$`, check: `$${q.n}÷${q.d}=${String(qnum(q))}$。もとの小数にもどる！`, doneGoal: '分数で、表せた！' });
}
