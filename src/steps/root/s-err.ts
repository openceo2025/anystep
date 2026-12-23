/* 近似値：真の値の範囲（err）・誤差（gap）・有効数字（sig）・何の位まで測ったか（pla）。 */
import { Q, qabs, qsub } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { calc, calc0, ctr } from '../../kit/line.ts';
import { rInt, rOpt, vals } from '../../kit/vals.ts';
import { plain } from '../../math/m.ts';
import { nMx, pMx, qnum } from '../../math/num.ts';
import { bandFig, gapFig, sigFig } from './figs2.ts';
import { finite, nMxS, placeName, readN, type N, type Part } from './part.ts';
import { shift } from './s-apx.ts';

/* ---- err：真の値の範囲 ---- */

const PLACE = { k3: 3, k2: 2, k1: 1, k0: 0, d1: -1, d2: -2, d3: -3 } as const;
type Pl = keyof typeof PLACE;
const UNITS = { cm: ['cm', '長さ'], m: ['m', '長さ'], g: ['g', '重さ'], kg: ['kg', '重さ'], sec: ['秒', '時間'], none: ['', '数'] } as const;
type Un = keyof typeof UNITS;
interface ErrP {
  s: string;
  v: number;
  e: number;
  u: Un;
}
const unitMx = (u: Un): string => (u === 'none' ? '' : u === 'sec' ? '"秒"' : `'${UNITS[u][0]}'`);
/** 小数第 k 位まで（k ≦ 0 なら整数） */
const fx = (v: number, k: number): string => (Math.round(v * 10 ** Math.max(0, k)) / 10 ** Math.max(0, k)).toFixed(Math.max(0, k));

export const err: Part<ErrP> = {
  kind: {
    k: 'err',
    name: '真の値の範囲',
    group: '近似値',
    sub: '四捨五入で 157.4 になる数',
    form: '四捨五入して、{a}まで求めたら\n{0} {b} になった。\n真の値 a の範囲は？',
    f: [{ name: '測定値', ops: '.', size: 'm' }],
    o: [
      { name: '位', items: [{ v: 'k3', t: '千の位' }, { v: 'k2', t: '百の位' }, { v: 'k1', t: '十の位' }, { v: 'k0', t: '一の位' }, { v: 'd1', t: '小数第1位' }, { v: 'd2', t: '小数第2位' }, { v: 'd3', t: '小数第3位' }] },
      { name: '単位', items: [{ v: 'cm', t: 'cm' }, { v: 'm', t: 'm' }, { v: 'g', t: 'g' }, { v: 'kg', t: 'kg' }, { v: 'sec', t: '秒' }, { v: 'none', t: '（単位なし）' }] },
    ],
    ex: [vals('err', ['157.4'], ['d1', 'cm']), vals('err', [38], ['k0', 'kg']), vals('err', ['2.30'], ['d2', 'm']), vals('err', [1500], ['k2', 'g'])],
  },
  make(t) {
    const r = t.rng();
    if (r < 0.42) return vals('err', [(t.ri(1012, 1899) / 10).toFixed(1)], ['d1', 'cm']);
    if (r < 0.6) return vals('err', [t.ri(18, 95)], ['k0', t.pick(['kg', 'cm', 'g'])]);
    if (r < 0.78) return vals('err', [(t.ri(105, 980) / 100).toFixed(2)], ['d2', t.pick(['m', 'sec'])]);
    if (r < 0.9) return vals('err', [t.ri(12, 98) * 10], ['k1', t.pick(['m', 'g'])]);
    return vals('err', [t.ri(12, 89) * 100], ['k2', t.pick(['g', 'm'])]);
  },
  read(v) {
    const n = readN(v.f[0], '測定値', { pos: true, max: 999999, noFrac: true });
    const pl = rOpt(v, 0, Object.keys(PLACE) as Pl[]),
      u = rOpt(v, 1, Object.keys(UNITS) as Un[]);
    const e = PLACE[pl],
      val = qnum(n.q);
    const r = val / 10 ** e;
    if (Math.abs(r - Math.round(r)) > 1e-9) throw new UserError(`${placeName(e)}まで四捨五入した数は、${placeName(e)}より下に数字がありません。位か、測定値を見直してください`);
    if (r < 1) throw new UserError('測定値が小さすぎます。位を見直してください');
    return { s: fx(val, -e), v: val, e, u };
  },
  text: (p) => `四捨五入で ${p.s}${UNITS[p.u][0]} になる数の範囲`,
  ask: (p) => ({ text: `ある${UNITS[p.u][1]}を、四捨五入して${placeName(p.e)}まで求めたら、$${p.s}${unitMx(p.u)}$ になった。\n真の値を $a${p.u === 'none' ? '' : unitMx(p.u)}$ として、$a$ の範囲を不等号で表す。誤差の絶対値は、いちばん大きくてどのくらい？` }),
  start: () => '四捨五入する前の数を、数直線で考える',
  solve(p) {
    const b = steps();
    const { v, e } = p,
      u = 10 ** e,
      k = -e;
    const f = (x: number): string => (Math.abs(x / u - Math.round(x / u)) < 1e-6 ? fx(x, k) : fx(x, k + 1));
    const lo = f(v - u / 2),
      hi = f(v + u / 2),
      h = fx(u / 2, k + 1),
      U = fx(u, k),
      un = unitMx(p.u);
    const F = (st: 0 | 1 | 2 | 3): ReturnType<typeof bandFig> => bandFig({ v, u, f, st, alt: `${f(v - u)} から ${f(v + u)} までの数直線${st >= 2 ? `。${lo} から ${hi} までに色` : ''}` });
    const low = placeName(e - 1);
    b.start(ctr(`a≒${p.s}`), { label: '近似値', desc: `$${p.s}$ は、${low}を四捨五入した**近似値**。ほんとうの値（真の値）$a$ は、その近くにある`, goal: '四捨五入する前の数を、数直線で考える', fig: F(0) });
    b.add(ctr(`${U}÷2=${h}`), {
      label: '1目もりの半分を求める',
      goal: '四捨五入で切りかわる所を見つける',
      desc: `${placeName(e)}の1つ分は $${U}$。四捨五入は、その**半分**の $${h}$ で切りかわる`,
      fresh: true,
      why: why('なぜ、半分なの？', '四捨五入は、**近いほうの目もり**にそろえること。ちょうど真ん中が、さかい目になる。', [{ fig: F(2), note: `$${p.s}$ のまわりで、$${p.s}$ がいちばん近くなる所` }]),
      quiz: choose(`四捨五入のさかい目は、$${p.s}$ からどれだけはなれている？`, `$${h}$`, [
        [`$${U}$`, `それは1目もり分。となりの $${f(v + u)}$ まで行ってしまうよ`],
        [`$${fx(u * 0.4, k + 1)}$`, '4 までではなく、さかい目の数を考えよう'],
        [`$${fx(u / 20, k + 2)}$`, 'けたを、もう一度たしかめよう'],
      ]),
    });
    b.add(ctr(`#a{${p.s}-${h}=${lo}}`), {
      label: '小さいほうのはし',
      goal: `四捨五入して $${p.s}$ になる、いちばん小さい数をさがす`,
      desc: `$${lo}$ は、${low}が 5 だから切り上げて $${p.s}$。**ふくむ**`,
      fresh: true,
      fig: F(1),
      quiz: choose(`$${lo}$ を四捨五入すると？`, `$${p.s}$ になる`, [[`$${f(v - u)}$ になる`, `${low}は 5。5 は、切り上げるよ`]]),
      why: why('ちょうど 5 のときは、どうなるの？', '四捨五入では、**0〜4 は切り捨て、5〜9 は切り上げ**。', [{ lines: [ctr(`${fx(v - u / 2 - u / 10, k + 1)}→${f(v - u)}`), ctr(`${lo}→${p.s}`)], note: `$${lo}$ から、$${p.s}$ のなかまになる` }]),
    });
    b.add(ctr(`#b{${p.s}+${h}=${hi}}`), {
      label: '大きいほうのはし',
      goal: `四捨五入して $${p.s}$ になる数の、上のさかい目をさがす`,
      desc: `$${hi}$ は、四捨五入すると $${f(v + u)}$ になる。だから**ふくまない**`,
      fresh: true,
      fig: F(2),
      quiz: choose(`$${hi}$ を四捨五入すると？`, `$${f(v + u)}$ になる`, [[`$${p.s}$ になる`, `${low}は 5。5 は、切り上げるよ`]]),
      why: why(`$${fx(v + u / 2 - u / 10, k + 1)}$ までではないの？`, `$${fx(v + u / 2 - u / 100, k + 2)}$ や $${fx(v + u / 2 - u / 1000, k + 3)}$ も、四捨五入すると $${p.s}$。どこまでも $${hi}$ に近づける。だから「$${hi}$ より小さい」と書く。`, [{ fig: F(2), note: '白い丸は、その数をふくまない印' }]),
    });
    b.add(ctr(`#a{${lo}}≦a<#b{${hi}}`), {
      label: '不等号で表す',
      goal: '真の値の範囲を、1つの式で書く',
      desc: `小さいほうは $≦$（ふくむ）、大きいほうは $<$（ふくまない）`,
      fresh: true,
      why: why('≦ と ＜ は、どう使い分けるの？', '**≦** はその数をふくむ、**＜** はその数をふくまない。', [{ fig: F(2), note: 'ぬった丸が ≦、白い丸が ＜' }], '右のはしにも ≦ をつけるまちがいが、とても多いよ。'),
      quiz: choose('真の値 a の範囲は、どれ？', `$${lo}≦a<${hi}$`, [
        [`$${lo}≦a≦${hi}$`, `$${hi}$ を四捨五入すると、どうなるかな`],
        [`$${lo}<a<${hi}$`, `$${lo}$ を四捨五入すると、どうなるかな`],
        [`$${f(v - u)}≦a<${f(v + u)}$`, 'さかい目は、1目もりの半分の所だよ'],
      ]),
    });
    b.add(ctr(`"（誤差の絶対値）"≦#e{${h}}`), {
      label: '誤差の大きさ',
      goal: '近似値と真の値は、どれだけちがうかを考える',
      desc: `真の値と近似値のちがいは、大きくても $${h}${un}$`,
      fresh: true,
      fig: F(3),
      why: why('誤差って、なに？', '**誤差 ＝ 近似値 − 真の値**。どれだけずれているかを表す。', [{ fig: F(3), note: `$${p.s}$ から、いちばん遠いはしまでが $${h}$` }]),
      quiz: choose('誤差の絶対値は、いちばん大きくてどのくらい？', `$${h}${un}$`, [[`$${U}${un}$`, 'はしまでのきょりを、数直線で見よう'], [`$${p.s}${un}$`, 'これは近似値。真の値との「ちがい」を考えよう']]),
    });
    return b.done({ answer: `$${lo}≦a<${hi}$、誤差の絶対値は $${h}${un}$ 以下`, check: `$${lo}$ を四捨五入すると $${p.s}$、$${hi}$ を四捨五入すると $${f(v + u)}$。さかい目が合っている！`, doneGoal: '真の値の範囲が、分かった！' });
  },
};

/* ---- gap：誤差 ---- */

interface GapP {
  t: N;
  a: N;
}
export const gap: Part<GapP> = {
  kind: {
    k: 'gap',
    name: '誤差を求める',
    group: '近似値',
    sub: '誤差＝近似値−真の値',
    form: '真の値が {0}、近似値が {1} のとき、\n誤差は？',
    f: [
      { name: '真の値', keys: ['frac'], ops: '.', size: 'm' },
      { name: '近似値', keys: ['frac'], ops: '.', size: 'm' },
    ],
    ex: [vals('gap', ['4.68', '4.7']), vals('gap', ['157.43', '157.4']), vals('gap', ['[1/3]', '0.33']), vals('gap', ['2.654', '2.65'])],
  },
  make(t) {
    if (t.chance(0.25)) return vals('gap', t.pick([['[1/3]', '0.33'], ['[1/3]', '0.3'], ['[2/3]', '0.67'], ['[2/3]', '0.7'], ['[1/6]', '0.17'], ['[1/8]', '0.13'], ['[3/7]', '0.43']]));
    const k = t.pick([1, 1, 2]);
    let n = t.ri(120, 9899);
    if (n % 10 === 0) n += t.ri(1, 9);
    const v = n / 10 ** (k + 1);
    return vals('gap', [v.toFixed(k + 1), (Math.round(n / 10) / 10 ** k).toFixed(k)]);
  },
  read(v) {
    const t = readN(v.f[0], '真の値', { min: 0, max: 100000 }),
      a = readN(v.f[1], '近似値', { min: 0, max: 100000 });
    if (t.q.d > 1000 || a.q.d > 1000) throw new UserError('けた数が多すぎます。小数第3位までにしてください');
    return { t, a };
  },
  text: (p) => `真の値 ${plain(p.t.s)}、近似値 ${plain(p.a.s)} の誤差`,
  ask: (p) => ({ text: `真の値が $${p.t.s}$、近似値が $${p.a.s}$ のとき、誤差を求める。` }),
  start: () => '近似値が、真の値からどれだけずれているかを求める',
  solve({ t, a }) {
    const b = steps();
    const d = qsub(a.q, t.q),
      dec = finite(d) && (t.dec || a.dec || t.q.d === 1) && !t.s.includes('['),
      D = nMx(d, dec),
      A = nMx(qabs(d), dec);
    const tv = qnum(t.q),
      av = qnum(a.q);
    const F = (g?: string): ReturnType<typeof gapFig> => gapFig({ t: tv, a: av, tT: t.s, aT: a.s, ...(g ? { gap: g } : {}), alt: `数直線の上の、真の値 ${plain(t.s)} と近似値 ${plain(a.s)}` });
    b.start(ctr(`#c{${t.s}}"  と  "#a{${a.s}}`), { label: '真の値と近似値', desc: '#c{緑}が真の値、#a{青}が近似値', goal: '近似値が、真の値からどれだけずれているかを求める', fig: F() });
    b.add(calc0(`#a{${a.s}}-#c{${t.s}}`), {
      label: '誤差の式を書く',
      goal: 'ひく順番に気をつけて、式を書く',
      desc: '**誤差 ＝ 近似値 − 真の値**',
      fresh: true,
      fig: F('？'),
      why: why('なぜ、近似値からひくの？', '真の値をもとにして、近似値が**どちらへ、どれだけ**ずれたかを見るから。', [{ fig: F('？'), note: '矢印は、真の値から近似値へ向かう' }, { text: '大きすぎれば誤差は正の数、小さすぎれば負の数になる。' }], 'ひく順番を逆にすると、符号が反対になるよ。'),
      quiz: choose('誤差を求める式は？', `$${a.s}-${pMx(t.q, t.dec)}$`, [[`$${t.s}-${pMx(a.q, a.dec)}$`, 'もとにするのは、真の値のほうだよ'], [`$${a.s}+${t.s}$`, 'ずれの大きさは、ひき算で求めるよ']]),
    });
    if (!dec && t.s.includes('[') !== a.s.includes('[') && a.q.d > 1) b.add(calc(`${`[${a.q.n}/${a.q.d}]`}-${nMx(t.q)}`), { label: '分数にそろえる', goal: '分数と小数のどちらかにそろえる', desc: `$${a.s}$ を分数になおす`, why: why('なぜ、分数にそろえるの？', '真の値の分数を小数にすると、わりきれないことがある。分数なら、ちょうどの値で計算できる。', [{ lines: ctr(`${a.s}=${nMx(a.q)}`) }]) });
    b.add(calc(D), {
      label: '計算する',
      goal: 'ひき算をして、誤差を求める',
      desc: d.n === 0 ? '真の値と、ちょうど同じ' : `近似値のほうが、$${A}$ だけ${d.n > 0 ? '大きい' : '小さい'}`,
      fig: F(D),
      quiz: choose('計算すると、どれ？', `$${D}$`, [
        d.n !== 0 ? [`$${nMx(Q(-d.n, d.d), dec)}$`, d.n > 0 ? '近似値のほうが大きいね。符号は？' : '近似値のほうが小さいね。符号は？'] : ['$1$', '同じ数どうしのひき算だよ'],
        dec && d.n ? [`$${nMx(Q(d.n * 10, d.d), true)}$`, '小数点の位置を、そろえて計算しよう'] : [`$${nMx(a.q, a.dec)}$`, '真の値をひくのを、わすれていないかな'],
        dec && d.n ? [`$${nMx(Q(d.n, d.d * 10), true)}$`, '小数点の位置を、そろえて計算しよう'] : null,
      ]),
      why: why('誤差の符号は、何を表すの？', '$+$ なら近似値が大きすぎ、$-$ なら小さすぎ。大きさだけを言うときは、**誤差の絶対値**を使う。', [{ fig: F(D), note: `誤差の絶対値は $${A}$` }]),
    });
    return b.done({ answer: `$${D}$（誤差の絶対値は $${A}$）`, check: `真の値に誤差をたすと、$${t.s}+${pMx(d, dec)}=${a.s}$。近似値にもどる！`, doneGoal: 'ずれの大きさが、分かった！' });
  },
};

/* ---- sig：有効数字と a×10ⁿ ---- */

interface SigP {
  s: string;
  k: number;
  /** 数字のならび・小数点の場所・はじめの 0 でない数字 */
  d: string;
  at: number;
  f: number;
}
/** 数の文字 → 数字のならび */
function parts(s: string): { d: string; at: number; f: number } {
  const i = s.indexOf('.');
  const d = i < 0 ? s : s.slice(0, i) + s.slice(i + 1);
  return { d, at: i < 0 ? s.length : i, f: [...d].findIndex((x) => x !== '0') };
}
/** 四捨五入して k けたにした数字のならび（mant）と、10 の指数 */
export function sigOf(s: string, k: number): { mant: string; e: number; over: boolean; next: string } {
  const p = parts(s);
  const body = p.d.slice(p.f).padEnd(k + 1, '0');
  const next = p.d[p.f + k] ?? '';
  let n = Number(body.slice(0, k)) + (Number(next || '0') >= 5 ? 1 : 0),
    e = p.at - p.f - 1,
    over = false;
  if (n >= 10 ** k) {
    n /= 10;
    e++;
    over = true;
  }
  return { mant: String(n), e, over, next };
}
const mantMx = (m: string): string => (m.length > 1 ? `${m[0]}.${m.slice(1)}` : m);
const sciMx = (m: string, e: number): string => (e === 0 ? mantMx(m) : `${mantMx(m)}×${e > 0 ? `10${e === 1 ? '' : `^{${e}}`}` : `[1/10${e === -1 ? '' : `^{${-e}}`}]`}`);

export const sig: Part<SigP> = {
  kind: {
    k: 'sig',
    name: '有効数字',
    group: '近似値',
    sub: 'a×10ⁿ の形で表す',
    form: '{0} を、有効数字 {a} けたで\na×10ⁿ の形に表すと？',
    f: [{ name: '数', ops: '.', size: 'l' }],
    o: [{ name: 'けた数', items: ['1', '2', '3', '4', '5'].map((x) => ({ v: `n${x}`, t: x })) }],
    ex: [vals('sig', [2300], ['n3']), vals('sig', [149600000], ['n3']), vals('sig', ['0.0052'], ['n2']), vals('sig', [6378], ['n2']), vals('sig', ['0.03047'], ['n3'])],
  },
  make(t) {
    const r = t.rng();
    if (r < 0.34) {
      /* 終わりの 0 が有効数字になるもの */
      const n = t.ri(11, 99) * 10 ** t.pick([2, 2, 3, 4]);
      return vals('sig', [n], [`n${t.pick([3, 3, 2])}`]);
    }
    if (r < 0.72) return vals('sig', [t.ri(1012, 98799) * t.pick([1, 1, 10, 100])], [`n${t.pick([2, 3, 3])}`]);
    const k = t.pick([2, 3]);
    return vals('sig', [`0.${'0'.repeat(t.ri(1, 3))}${t.ri(12, 98)}${t.chance(0.5) ? t.ri(1, 9) : ''}`], [`n${k}`]);
  },
  read(v) {
    const n = readRaw(v.f[0]);
    const k = Number(rOpt(v, 0, ['n1', 'n2', 'n3', 'n4', 'n5'])[1]);
    const p = parts(n);
    return { s: n, k, ...p };
  },
  text: (p) => `${p.s} を有効数字${p.k}けたで表す`,
  ask: (p) => ({ text: `ある測定値 $${p.s}$ を、有効数字 $${p.k}$ けたとして、（整数の部分が1けたの数）×（10 の累乗）の形で表す。`, lines: [ctr(p.s)] }),
  start: (p) => `上から $${p.k}$ けたの、意味のある数字を決める`,
  solve(p) {
    const b = steps();
    const { mant, e, over, next } = sigOf(p.s, p.k);
    /* けた数がたりない小数（2.3 を3けた）は、うしろに 0 をおぎなって見せる */
    const pad = Math.max(p.d.length, p.f + p.k);
    const d0 = p.d.padEnd(pad, '0');
    const rs = shift(mantMx(mant), e);
    const q = parts(rs);
    const d1 = q.d.padEnd(q.f + p.k, '0');
    const rem = p.d.slice(p.f + p.k);
    const rounding = /[1-9]/.test(rem);
    const E = Math.abs(e);
    const fA = (st: 0 | 1): ReturnType<typeof sigFig> => sigFig({ digits: d0, at: p.at, first: p.f, keep: p.k, ...(rounding ? { next: p.f + p.k } : {}), st, hops: 0, alt: `${p.s} の数字のならび` });
    const fB = (st: 2 | 3): ReturnType<typeof sigFig> => sigFig({ digits: d1, at: q.at, first: q.f, keep: p.k, st, hops: e, alt: `有効数字 ${plain(mantMx(mant))} の数字のならび` });
    const L = `有効数字${p.k}けた`;
    b.start(ctr(p.s), { label: '問題の数', desc: '測定値には、信用できる数字と、位をあわせるだけの 0 がある', goal: `上から $${p.k}$ けたの、意味のある数字を決める`, fig: fA(0) });
    const keepS = d0.slice(p.f, p.f + p.k);
    b.add(ctr(paint(d0, p.at, p.f, p.k)), {
      label: '有効数字を決める',
      goal: `上から $${p.k}$ けたの、意味のある数字を決める`,
      desc: `0 でない、はじめの数字から数えて ${p.k}けた。$${[...keepS].join('$、$')}$ ${rounding ? `の次の $${next}$ を四捨五入する` : 'が有効数字'}`,
      fig: fA(1),
      quiz: choose(`${L}は、どの数字？`, `$${[...keepS].join('$、$')}$`, [
        p.f > 0 ? [`$${[...p.d.slice(0, p.k)].join('$、$')}$`, 'はじめの 0 は、位を表すだけ。数に入れないよ'] : null,
        keepS.endsWith('0') && p.k > 1 ? [`$${[...keepS.slice(0, -1)].join('$、$')}$`, `${p.k}けただから、うしろの 0 も入るよ`] : null,
        [`$${[...d0.slice(p.f, p.f + p.k + 1)].join('$、$')}$`, `けた数を数えてみよう。${p.k}けたかな`],
        p.k > 1 ? [`$${[...d0.slice(p.f, p.f + p.k - 1)].join('$、$')}$`, `けた数を数えてみよう。${p.k}けたかな`] : null,
      ]),
      why: why('有効数字って、なに？', '測って得た、**意味のある数字**のこと。位をあわせるためだけの 0 は、ふくまない。', [
        { lines: [ctr('#a{2}.#a{3}×10^3'), ctr('#a{2}.#a{3}#a{0}×10^3')], note: 'どちらも 2300。上は百の位まで、下は十の位まで測ったことを表す' },
      ], '0 でも、測って読んだ 0 なら有効数字。勝手に消さないように。'),
    });
    if (rounding)
      b.add(ctr(`${p.s}≒${rs}`), {
        label: '四捨五入する',
        goal: `${p.k}けたより下を、四捨五入する`,
        desc: `次の数字は $${next}$。${Number(next) >= 5 ? '5 以上だから、切り上げる' : '4 以下だから、切り捨てる'}${over ? '。くり上がって、けたが1つふえる' : ''}`,
        fig: fB(2),
        quiz: choose(`上から $${p.k}$ けたにすると？`, `$${rs}$`, [
          [`$${shift(mantMx(String(Number(d0.slice(p.f, p.f + p.k)) + (Number(next) >= 5 ? 0 : 1)).padStart(p.k, '0')), p.at - p.f - 1)}$`, `次の数字 $${next}$ は、切り上げ？ 切り捨て？`],
          p.at >= p.d.length ? [`$${mant}$`, '位をあわせる 0 を書かないと、大きさが変わってしまうよ'] : null,
        ]),
        why: why('どの数字を見て、四捨五入するの？', '残すけたの、**すぐ次の1けた**だけを見る。', [{ fig: fA(1), note: `だいだいの $${next}$ が ${Number(next) >= 5 ? '5 以上なので、切り上げ' : '4 以下なので、切り捨て'}` }]),
      });
    b.group({
      label: '小数点を動かす',
      goal: '整数の部分が1けたになるように、小数点を動かす',
      desc: e === 0 ? '整数の部分は、もう1けた' : `小数点を ${E}けた動かした分を、$${e > 0 ? `10^{${E}}` : `[1/10^{${E}}]`}$ で表す`,
      quiz: choose('a×10ⁿ の形は、どれ？', `$${sciMx(mant, e)}$`, [
        /0$/.test(mant) && p.k > 1 && e !== 0 ? [`$${sciMx(mant.replace(/0+$/, '') || '1', e)}$`, `有効数字は ${p.k}けた。うしろの 0 も、意味のある数字だよ`] : null,
        e !== 0 && p.k > 1 ? [`$${mant.slice(0, 2)}${mant.length > 2 ? `.${mant.slice(2)}` : ''}×${pw(e - 1)}$`, '整数の部分は、1けた（1 以上 10 未満）にするよ'] : null,
        [`$${sciMx(mant, e + (e === -1 ? -1 : 1))}$`, '小数点が何けた動いたか、数えなおそう'],
        [`$${sciMx(mant, e - (e === 1 ? 2 : 1) || -2)}$`, '小数点が何けた動いたか、数えなおそう'],
      ].filter((x) => x && !x[0].includes('×$')) as [string, string][]),
    });
    b.step(ctr(e === 0 ? mantMx(mant) : `${rs}=${mantMx(mant)}×${e > 0 ? 10 ** E : `[1/${10 ** E}]`}`), { label: '1けたの整数にする', desc: `$1$ 以上 $10$ 未満の数 $${mantMx(mant)}$ を作る${e === 0 ? '。10 の累乗は、いらない' : `。小数点が ${E}けた動く`}`, fig: fB(3) });
    if (E > 1)
      b.step(ctr(`${rs}=${sciMx(mant, e)}`), {
        label: '10の累乗で書く',
        desc: `$${10 ** E}$ は 10 を $${E}$ 回かけた数だから、$10^{${E}}$`,
        why: why(e > 0 ? '10 の指数は、どう決まるの？' : '1より小さい数は、どう表すの？', e > 0 ? '小数点を**左へ動かしたけた数**が、10 の指数になる。' : '小数点を**右へ動かしたけた数**だけ、$[1/10]$ をかけてもどす。', [{ fig: fB(3), note: `小数点は ${E}けた動いた` }, { lines: e > 0 ? [ctr('100=10^2'), ctr('1000=10^3')] : [ctr('0.01=[1/10^2]'), ctr('0.001=[1/10^3]')] }], '0 の個数ではなく、小数点が動いたけた数を数えよう。'),
      });
    return b.done({ answer: `$${sciMx(mant, e)}$`, check: `${e === 0 ? `$${mantMx(mant)}$ は、${rounding ? 'もとの数を四捨五入した数と、' : 'もとの数と、'}` : `$${mantMx(mant)}$ の小数点を ${E}けた、${e > 0 ? '右' : '左'}へもどすと $${rs}$。${rounding ? '四捨五入した数と、' : 'もとの数と、'}`}同じ大きさ！ 有効数字は $${[...mant].join('$、$')}$ の ${p.k}けた。`, doneGoal: '有効数字が、ひと目で分かる形！' });
  },
};
const pw = (e: number): string => (e === 0 ? '' : e > 0 ? `10${e === 1 ? '' : `^{${e}}`}` : `[1/10${e === -1 ? '' : `^{${-e}}`}]`);
function readRaw(a: Parameters<typeof readN>[0]): string {
  if (!a.length) throw new UserError('数が空です');
  const s = nMxS(a).replace(/^0+(?=\d)/, '');
  if (!/^\d+(\.\d+)?$/.test(s)) throw new UserError('数は、2300 や 0.0052 のように入れてください');
  if (!/[1-9]/.test(s)) throw new UserError('0 より大きい数を入れてください');
  if (s.replace('.', '').length > 11) throw new UserError('けた数が多すぎます。11けたまでにしてください');
  return s;
}

/** 数字のならびの、f 文字めから k 文字に色をつける */
function paint(d: string, at: number, f: number, k: number): string {
  const dot = (a: number, b: number): string => {
    const s = [...d].slice(a, b).map((c, i) => (a + i === at && a + i > 0 ? `.${c}` : c)).join('');
    return s ? `'${s}'` : '';
  };
  return `${dot(0, f)}#a{${dot(f, f + k)}}${dot(f + k, d.length)}`;
}

/* ---- pla：何の位まで測ったか ---- */

interface PlaP {
  a: string;
  n: number;
  dn: boolean;
}
export const pla: Part<PlaP> = {
  kind: {
    k: 'pla',
    name: '何の位まで測ったか',
    group: '近似値',
    sub: '2.30×10³ から読みとる',
    form: '測定値 {0} {a} の {1} 乗は、\n何の位まで測ったもの？',
    f: [
      { name: 'はじめの数 a', ops: '.', size: 's' },
      { name: '指数 n', ops: '', size: 's' },
    ],
    o: [{ name: 'かける数', items: [{ v: 'up', t: '×10' }, { v: 'dn', t: '×(1/10)' }] }],
    ex: [vals('pla', ['2.30', 3], ['up']), vals('pla', ['1.5', 4], ['up']), vals('pla', ['6.02', 2], ['up']), vals('pla', ['4.80', 1], ['up']), vals('pla', ['5.2', 3], ['dn'])],
  },
  make(t) {
    const k = t.pick([1, 2, 2, 2]);
    let d = String(t.ri(1, 9));
    for (let i = 0; i < k; i++) d += i === k - 1 && t.chance(0.5) ? '0' : t.ri(0, 9);
    const a = `${d[0]}.${d.slice(1)}`;
    return t.chance(0.85) ? vals('pla', [a, t.ri(1, 5)], ['up']) : vals('pla', [a, t.ri(1, 3)], ['dn']);
  },
  read(v) {
    const x = readN(v.f[0], 'はじめの数 a', { pos: true, noFrac: true });
    const a = nMxS(v.f[0]);
    if (qnum(x.q) < 1 || qnum(x.q) >= 10) throw new UserError('はじめの数 a は、1 以上 10 未満の数にしてください（2.30 のように、うしろの 0 も書けます）');
    if (!/^\d(\.\d{1,5})?$/.test(a)) throw new UserError('はじめの数 a は、小数第5位までにしてください');
    const n = rInt(v.f[1], '指数 n', { min: 1, max: 8 });
    const dn = rOpt(v, 0, ['up', 'dn']) === 'dn';
    if (dn && n > 5) throw new UserError('1より小さい数のときは、指数を 5 以下にしてください');
    return { a, n, dn };
  },
  text: (p) => `${p.a}×${p.dn ? '1/10' : '10'}の${p.n}乗 は何の位まで測ったか`,
  ask: (p) => ({ text: '次の測定値は、何の位まで測ったもの？ 有効数字も答える。', lines: [ctr(`${p.a}×${pw(p.dn ? -p.n : p.n)}`)] }),
  start: () => 'まず、有効数字がどれかを読みとる',
  solve({ a, n, dn }) {
    const b = steps();
    const e = dn ? -n : n,
      ds = a.replace('.', ''),
      k = ds.length;
    const V = shift(a, e),
      q = parts(V);
    const d = q.d.padEnd(q.f + k, '0');
    const last = e - (k - 1);
    const F = (st: 0 | 1 | 3): ReturnType<typeof sigFig> => sigFig({ digits: d, at: q.at, first: q.f, keep: k, st, hops: e, alt: `${V} の数字のならび` });
    const F0 = (st: 0 | 1): ReturnType<typeof sigFig> => sigFig({ digits: ds, at: 1, first: 0, keep: k, st, hops: 0, alt: `${a} の数字のならび` });
    b.start(calc0(`${a}×${pw(e)}`), { label: '測定値', desc: 'この形は、前の数を見れば、有効数字がひと目で分かる', goal: 'まず、有効数字がどれかを読みとる', fig: F0(0) });
    b.add(calc(`#a{${a}}×${pw(e)}`), {
      label: '有効数字を読む',
      goal: `$${a}$ の中の、意味のある数字を読む`,
      desc: `$${a}$ の数字は、ぜんぶ有効数字。$${[...ds].join('$、$')}$ の ${k}けた`,
      fig: F0(1),
      quiz: choose('有効数字は、どれ？', `$${[...ds].join('$、$')}$`, [
        ds.endsWith('0') ? [`$${[...ds.slice(0, -1)].join('$、$')}$`, 'うしろの 0 も、測って読んだ数字だよ'] : [`$${[...ds, '0'].join('$、$')}$`, '書かれていない 0 は、有効数字ではないよ'],
        [`$${n}$ だけ`, 'それは、けたの大きさを表す指数だよ'],
      ]),
      why: why('うしろの 0 は、いらないのでは？', `$${ds.endsWith('0') ? a : '2.30'}$ の 0 は「その位まで測ったら 0 だった」という印。消すと、測った細かさが変わってしまう。`, [{ lines: [ctr('2.3×10^3'), ctr('2.30×10^3')], note: '上は百の位まで、下は十の位まで測った' }]),
    });
    b.add(calc(V), {
      label: 'ふつうの数にもどす',
      goal: '小数点を動かして、ふつうの数にする',
      desc: `小数点を${dn ? '左' : '右'}へ${n}けた動かす`,
      fig: F(0),
      quiz: choose('ふつうの数にもどすと？', `$${V}$`, [[`$${shift(a, e + 1)}$`, '小数点を動かすけた数を、数えなおそう'], [`$${shift(a, e - 1)}$`, '小数点を動かすけた数を、数えなおそう'], [`$${ds}${'0'.repeat(dn ? 0 : n)}$`, 'つけたす 0 の数ではなく、小数点が動くけた数で考えよう']], undefined, (x, y) => x === y || Number(x.replace(/\$/g, '')) === Number(y.replace(/\$/g, ''))),
      why: why('0 をつける数は、指数と同じ？', '指数は、**小数点が動くけた数**。つけたす 0 の個数とは、かぎらない。', [{ fig: F(3), note: `小数点が ${n}けた動く` }]),
    });
    b.add(ctr(`"最後の有効数字 "#a{${ds[k - 1]}}" は、"${place(last)}`), {
      label: '最後の数字の位を見る',
      goal: 'いちばん下の有効数字が、何の位にあるかを見る',
      desc: `$${V}$ の中で、${k}けためは${placeName(last)}`,
      fresh: true,
      fig: F(1),
      quiz: choose('最後の有効数字は、何の位？', placeName(last), [
        [placeName(last + 1), '有効数字の、いちばん右を見よう'],
        [placeName(last - 1), '位をあわせるだけの 0 と、有効数字を見分けよう'],
        last !== 0 ? [placeName(0), 'その位まで、測っているかな'] : null,
      ]),
      why: why('なぜ、最後の有効数字を見るの？', '有効数字の、いちばん下の位が、**測った細かさ**を表す。', [{ fig: F(1), note: `青い数字の、いちばん右が${placeName(last)}` }]),
    });
    return b.done({ answer: `${placeName(last)}まで（有効数字は $${[...ds].join('$、$')}$ の ${k}けた）`, check: `$${V}$ の${placeName(last)}より下は、${last > 0 ? '位をあわせるための 0' : '測っていない'}。`, doneGoal: '測った細かさが、読みとれた！' });
  },
};
/** 位の名前を、式の中に書く（小数第1位 の 1 は数） */
const place = (e: number): string => `"${placeName(e)}"`;
