/* 数量を文字で表す（代金・おつり・平均・速さ・割合・食塩水・単位・1つあたり）。画面には依存しない。 */
import { why, tsu } from '../../kit/build.ts';
import { calc, calc0, ctr, eq } from './lines.ts';
import type { Tools } from '../../kit/rng.ts';
import type { FieldDef, FnKey, Kind, Why } from '../../kit/theme.ts';
import { nodesStr, rOpt, vals, type Vals } from '../../kit/vals.ts';
import { nMx } from '../../math/num.ts';
import { bars, cups, type Scene } from './el.ts';
import { hue, sheet, unitRow, type UnitRow } from './figs.ts';
import { amt, letter, needLetter, solveQty, twoLetters, type Amt, type Env, type Mod, type Pre } from './flow.ts';
import { Q, qdiv, qmul, type Rat } from './rat.ts';
import { err } from './tree.ts';
import { wMore } from './whys.ts';

export const LET: FnKey[] = ['x', 'y', 'a', 'b', 'n'];
/** 数か文字を1つ入れる欄 */
export const F = (name: string, size: FieldDef['size'] = 's', keys: FnKey[] = LET): FieldDef => ({ name, keys, ops: '.', size });
export const NOTE = '数でも、文字でも入れられる（文字は $x$、$a$ のように）';
/** いくつ分か：小さい整数なら、その数だけ箱をかく */
export const cnt = (a: Amt): number | null => a.n;

/** 箱の図。total は手ごとの文字 */
export const units = (alt: string, rows: (Omit<UnitRow, 'keep' | 'total'> & { total?: (string | null)[] })[]) => (st: number): Scene =>
  sheet(
    alt,
    rows.map((r) => {
      const { total, ...o } = r;
      const t = total?.[Math.min(st, total.length - 1)];
      return (y: number) => unitRow({ ...o, keep: !!total, ...(t ? { total: t } : {}) }, y);
    }),
    { gap: 6 },
  );
/** 等しく分けた1つ分。わり算の式が出たら ÷ で、分数の形に書けたら分数で見せる（答えを先に出さない） */
const oneOf = (st: number, a: string, n: string): string => (st < 2 ? '？' : st === 2 ? `${hue(a)}÷${hue(n)}` : hue(`[${a}/${n}]`));
const wEach = (one: string, many: string, u: string): Why =>
  why(
    'なぜ、かけ算になるの？',
    '「1つ分の大きさ × いくつ分」で、全部の量になる。',
    [{ lines: [calc0(`${one}+${one}+${one}`), calc(`${one}×3`)], note: `3つ分なら、同じ数を 3 回たすことと同じ。だから、いくつ分かを表す数をかける${u}` }],
    `$${many}$ が文字でも、かけ算にすることは変わらないよ。`,
  );

/* ---- 代金（1種類） ---- */

interface Cost {
  a: Amt;
  b: Amt;
  env: Env;
}
export const cost: Mod<Cost> = {
  kind: {
    k: 'cost',
    name: '代金',
    group: '代金・平均',
    sub: '1個○円の品物を□個',
    form: '1個 {0} 円の品物を、{1} 個買うときの代金',
    f: [F('1個の値段', 'm'), F('個数')],
    ex: [vals('cost', ['80', 'x']), vals('cost', ['a', '3']), vals('cost', ['x', 'y'])],
    note: NOTE,
  },
  make: (t) => (t.chance(0.55) ? vals('cost', [t.ri(4, 30) * 10, letter(t)]) : t.chance(0.6) ? vals('cost', [letter(t), t.ri(2, 9)]) : vals('cost', twoLetters(t))),
  read(v) {
    const env: Env = {};
    const a = amt(v.f[0], '1個の値段', env, 100, { max: 99999 }),
      b = amt(v.f[1], '個数', env, 3, { int: true, max: 9999 });
    needLetter([a, b]);
    return { a, b, env };
  },
  text: ({ a, b }) => `1個${a.mx}円の品物を${b.mx}個買う代金`,
  ask: ({ a, b }) => `1個 ${a.t} 円の品物を ${b.t} 個買うときの代金を、文字の式で表そう。`,
  start: () => '代金を、文字の式で表す',
  solve({ a, b, env }) {
    const u = '円';
    return solveQty({
      what: '代金',
      env,
      unit: u,
      fig: units(`1個${a.mx}円の品物が${b.mx}個ならんだ図`, [{ id: 'u', each: `${hue(a.mx)}円`, n: cnt(b), count: `${hue(b.mx)}個`, total: ['代金 ？円', '代金 ？円', `代金 ${hue(`${a.mx}×${b.mx}`)} 円`, `代金 ${hue(a.mx)}×${hue(b.mx)} 円`] }]),
      look: `1個 ${a.t} 円の箱が、${b.t} 個ある。全部で何円かを考える`,
      words: '1個の値段×個数',
      wordsDesc: '同じ値段のものを、何個か買う。だから、かけ算',
      wordsNg: [['1個の値段+個数', '円と個は、たせないよ。3個買うときを考えてみよう'], ['1個の値段÷個数', '個数がふえると、代金はふえるよ。わると、へってしまう'], ['個数÷1個の値段', '「1つ分 × いくつ分」を思い出そう']],
      wordsWhy: wEach(a.mx, b.mx, ''),
      expr: `${a.mx}×${b.mx}`,
      exprDesc: `1個の値段は ${a.t}、個数は ${b.t}`,
      exprNg: [[`${a.mx}+${b.mx}`, 'かけ算にするよ。たし算ではない'], [`${a.mx}÷${b.mx}`, 'かけ算にするよ。わり算ではない'], [`${b.mx}÷${a.mx}`, 'ことばの式と、見くらべてみよう']],
    });
  },
};

/* ---- 代金の合計（2種類） ---- */

interface Cost2 {
  a: Amt;
  m: Amt;
  b: Amt;
  n: Amt;
  env: Env;
}
export const cost2: Mod<Cost2> = {
  kind: {
    k: 'costs',
    name: '代金の合計',
    group: '代金・平均',
    sub: '2種類の品物を買う',
    form: '1個 {0} 円のりんごを {1} 個と、\n1個 {2} 円のみかんを {3} 個買うときの、代金の合計',
    f: [F('りんご1個の値段', 'm'), F('りんごの個数'), F('みかん1個の値段', 'm'), F('みかんの個数')],
    ex: [vals('costs', ['a', '3', 'b', '2']), vals('costs', ['120', 'x', '50', 'y']), vals('costs', ['x', '4', '30', '5'])],
    note: NOTE,
  },
  make(t) {
    const [p, q] = twoLetters(t);
    const r = t.ri(0, 2);
    if (r === 0) return vals('costs', [p, t.ri(2, 6), q, t.ri(2, 6)]);
    if (r === 1) return vals('costs', [t.ri(10, 20) * 10, p, t.ri(3, 9) * 10, q]);
    return vals('costs', [letter(t), t.ri(2, 6), t.ri(3, 9) * 10, t.ri(2, 6)]);
  },
  read(v) {
    const env: Env = {};
    const a = amt(v.f[0], 'りんご1個の値段', env, 120, { max: 99999 }),
      m = amt(v.f[1], 'りんごの個数', env, 3, { int: true, max: 999 }),
      b = amt(v.f[2], 'みかん1個の値段', env, 50, { max: 99999 }),
      n = amt(v.f[3], 'みかんの個数', env, 2, { int: true, max: 999 });
    needLetter([a, m, b, n]);
    return { a, m, b, n, env };
  },
  text: ({ a, m, b, n }) => `${a.mx}円のりんご${m.mx}個と、${b.mx}円のみかん${n.mx}個の代金`,
  ask: ({ a, m, b, n }) => `1個 ${a.t} 円のりんごを ${m.t} 個と、1個 ${b.t} 円のみかんを ${n.t} 個買う。代金の合計を、文字の式で表そう。`,
  start: () => '代金の合計を、文字の式で表す',
  solve: ({ a, m, b, n, env }) =>
    solveQty({
      what: '代金の合計',
      env,
      unit: '円',
      fig: units('りんごの代金と、みかんの代金の図', [
        { id: 'u', name: 'りんご', each: `${hue(a.mx)}円`, n: cnt(m), count: `${hue(m.mx)}個`, max: 62, total: ['代金 ？円', '代金 ？円', `${hue(`${a.mx}×${m.mx}`)} 円`] },
        { id: 'w', name: 'みかん', each: `${hue(b.mx)}円`, n: cnt(n), count: `${hue(n.mx)}個`, max: 52, pen: 'c', total: ['代金 ？円', '代金 ？円', `${hue(`${b.mx}×${n.mx}`)} 円`] },
      ]),
      look: 'りんごの代金と、みかんの代金に分けて考える',
      words: 'りんごの代金+みかんの代金',
      wordsDesc: '2つの代金を、べつべつに求めてから、たす',
      wordsNg: [['りんごの代金×みかんの代金', '「合計」だから、たし算だよ'], ['りんごの代金-みかんの代金', 'ひくと、ちがい（差）になるよ'], ['(りんご+みかん)×個数', '値段も個数もちがうので、べつべつに計算しよう']],
      wordsWhy: wEach('120', 'x', '。2種類あるときは、種類ごとに計算してからたす'),
      expr: `${a.mx}×${m.mx}+${b.mx}×${n.mx}`,
      exprDesc: `りんごは $${a.mx}×${m.mx}$、みかんは $${b.mx}×${n.mx}$`,
      exprNg: [[`(${a.mx}+${b.mx})×(${m.mx}+${n.mx})`, '値段がちがうものは、まとめてかけられないよ'], [`${a.mx}×${n.mx}+${b.mx}×${m.mx}`, 'どの値段のものを、何個買うかを見よう'], [`${a.mx}+${m.mx}+${b.mx}+${n.mx}`, '1つ分 × いくつ分 で、それぞれの代金が出るよ']],
      exprWhy: wMore,
    }),
};

/* ---- おつり・残り ---- */

interface Change {
  t: Amt;
  a: Amt;
  m: Amt;
  env: Env;
}
const share3 = (total: number, used: number): [number, number] => {
  const r = Math.min(0.75, Math.max(0.35, used / total || 0.5));
  return [r, 1 - r];
};
export const change: Mod<Change> = {
  kind: {
    k: 'change',
    name: 'おつり',
    group: '代金・平均',
    sub: '出したお金 − 代金',
    form: '1個 {0} 円の品物を {1} 個買って、\n{2} 円出したときのおつり',
    f: [F('1個の値段', 'm'), F('個数'), F('出したお金', 'm')],
    ex: [vals('change', ['x', '3', '1000']), vals('change', ['120', 'n', '2000']), vals('change', ['a', '5', 'b'])],
    note: NOTE,
  },
  make(t) {
    const [p, q] = twoLetters(t);
    const r = t.ri(0, 2);
    return r === 0 ? vals('change', [p, t.ri(2, 8), t.pick([500, 1000, 2000])]) : r === 1 ? vals('change', [t.ri(5, 25) * 10, p, t.pick([1000, 2000, 5000])]) : vals('change', [p, t.ri(2, 8), q]);
  },
  read(v) {
    const env: Env = {};
    const a = amt(v.f[0], '1個の値段', env, 100, { max: 99999 }),
      m = amt(v.f[1], '個数', env, 3, { int: true, max: 999 }),
      t = amt(v.f[2], '出したお金', env, 5000, { max: 999999 });
    needLetter([a, m, t]);
    if (a.n && m.n && t.n && a.n * m.n > t.n) throw err('お金が足りません');
    return { a, m, t, env };
  },
  text: ({ t, a, m }) => `${t.mx}円で${a.mx}円の品物を${m.mx}個買ったおつり`,
  ask: ({ t, a, m }) => `1個 ${a.t} 円の品物を ${m.t} 個買って、${t.t} 円出した。おつりを、文字の式で表そう。`,
  start: () => 'おつりを、文字の式で表す',
  solve({ t, a, m, env }) {
    const pay = (st: number): string => (st < 2 ? '代金' : `代金 ${hue(`${a.mx}×${m.mx}`)} 円`);
    const val = (x: Amt): number => x.n ?? Number(env[/[a-z]/.exec(x.mx)![0]]?.n ?? 1);
    const [u, w] = share3(val(t), val(a) * val(m));
    return solveQty({
      what: 'おつり',
      env,
      unit: '円',
      fig: (st) =>
        sheet(
          '出したお金から代金をひいた残りがおつり、という図',
          [
            (y) => bars('t', [{ parts: [{ n: u, v: pay(st), pen: 'a' }, { n: w, v: 'おつり', pen: 'b', hot: st === 1 || st === 3 }], up: [{ of: [0, 1], v: `出したお金 ${hue(t.mx)} 円` }] }], { y, h: 32, size: 14.5 }),
            (y) => unitRow({ id: 'u', name: '代金', each: `${hue(a.mx)}円`, n: cnt(m), count: `${hue(m.mx)}個`, max: 60 }, y),
          ],
          { gap: 10 },
        ),
      look: '出したお金は、「代金」と「おつり」に分けられる',
      words: '出したお金-代金',
      wordsDesc: '出したお金から、代金をひいた残りが、おつり',
      wordsNg: [['代金-出したお金', '大きいほうから、小さいほうをひこう'], ['出したお金+代金', 'おつりは、出したお金より少ないはずだよ'], ['出したお金÷代金', '残りを求めるのは、ひき算だよ']],
      wordsWhy: why('なぜ、ひき算になるの？', '全部から、使った分をとった残りだから、ひき算。', [{ lines: [calc0('1000-300'), calc('700')], note: '1000 円出して、300 円の買い物をすると、おつりは 700 円。文字のときも、同じ考え方' }], '「合計」「残り」「差」「おつり」。どの量を答えるのかを、はじめにたしかめよう。'),
      expr: `${t.mx}-${a.mx}×${m.mx}`,
      exprDesc: `代金は $${a.mx}×${m.mx}$。それを ${t.t} からひく`,
      exprNg: [[`(${t.mx}-${a.mx})×${m.mx}`, 'ひくのは、1個分ではなく、代金ぜんぶだよ'], [`${a.mx}×${m.mx}-${t.mx}`, 'ひく順番が逆だよ'], [`${t.mx}-${a.mx}`, 'これでは、1個分しかひいていないよ']],
      exprWhy: why('かけ算とひき算、どちらが先？', '代金（かけ算）を先に計算してから、出したお金からひく。', [{ lines: [calc0('1000-100×3'), calc('1000-300'), calc('700')], note: 'かけ算が先。だから、かっこは要らない' }, { lines: [calc0('(1000-100)×3'), calc('2700')], note: 'かっこをつけると、おつりが 2700 円になって、おかしい' }], '$1000-3a$ を、$(1000-3)a$ のように、先にひいて $997a$ としないように。'),
    });
  },
};

/* ---- 平均 ---- */

interface Avg {
  as: Amt[];
  env: Env;
}
/** 「70,x,b」のような点数のならびを読む */
export function readScores(v: Vals, env: Env): Amt[] {
  const parts: (typeof v.f)[0][] = [[]];
  v.f[0].forEach((n) => (n.t === 'c' && n.v === ',' ? parts.push([]) : parts[parts.length - 1].push(n)));
  if (parts.length > 1 && !parts[parts.length - 1].length) parts.pop();
  if (parts.length < 2) throw err('点数は、「,」で区切って2個以上入れてください');
  if (parts.length > 5) throw err('点数は、5個までにしてください');
  const as = parts.map((x, i) => amt(x, `${i + 1}つめの点数`, env, [80, 60, 70, 90, 50][i], { zero: true, max: 1000 }));
  needLetter(as);
  if (new Set(as.filter((a) => !a.q).map((a) => a.mx)).size < as.filter((a) => !a.q).length) throw err('ちがう点数には、ちがう文字を使ってください');
  return as;
}
export const avg: Mod<Avg> = {
  kind: {
    k: 'avg',
    name: '平均',
    group: '代金・平均',
    sub: '点数や重さの平均',
    form: '点数が {0} 点のときの平均点',
    f: [{ name: '点数のならび', keys: ['a', 'b', 'c', 'x', ','], ops: '.', size: 'l' }],
    ex: [vals('avg', ['a,b,c']), vals('avg', ['70,x']), vals('avg', ['a,b,80,65'])],
    note: '「,」で区切って、2〜5個ならべる。数でも文字でもよい',
  },
  make: (t) => vals('avg', [t.pick([() => 'a,b,c', () => `${t.ri(50, 95)},x`, () => `a,b,${t.ri(12, 18) * 5}`, () => 'x,y', () => 'a,b,c,d', () => `x,${t.ri(12, 18) * 5},y`])()]),
  read(v) {
    const env: Env = {};
    return { as: readScores(v, env), env };
  },
  text: ({ as }) => `${as.map((a) => a.mx).join('点、')}点の平均点`,
  ask: ({ as }) => `${as.length} 回のテストの点数が、${as.map((a) => `${a.t} 点`).join('、')} だった。平均点を、文字の式で表そう。`,
  start: () => '平均点を、文字の式で表す',
  solve({ as, env }) {
    const n = as.length,
      ns = as.filter((a) => a.q),
      total = ns.reduce((s, a) => qAdd(s, a.q!), Q(0)),
      raw = as.map((a) => a.mx).join('+'),
      /* 数が2つ以上あるときは、先にたして、1つにしておく */
      sum = ns.length > 1 ? [...as.filter((a) => !a.q).map((a) => a.mx), nMx(total, true)].join('+') : raw;
    /* たしかめで入れる数は、平均がきりのよい数になるように、最後の文字で合わせる */
    const last = as.filter((a) => /^[a-z]$/.test(a.mx)).at(-1);
    if (last) {
      const s = as.reduce((q, a) => q + (a.n ?? env[/[a-z]/.exec(a.mx)![0]].n * Number(/^\d+/.exec(a.mx)?.[0] ?? 1)), 0),
        up = (n - (s % n)) % n;
      if (Number.isInteger(s) && up) env[last.mx] = Q(env[last.mx].n + up);
    }
    const v = as.map((a) => a.n ?? env[/[a-z]/.exec(a.mx)![0]].n);
    const tot = v.reduce((p, c) => p + c, 0);
    return solveQty({
      what: '平均点',
      env,
      unit: '点',
      collect: false,
      fig: (st) =>
        sheet(
          '点数の合計を、回数で同じ長さに分けた図',
          [
            (y) =>
              bars(
                't',
                [
                  { name: '合計', parts: as.map((a, i) => ({ n: Math.max(v[i], tot * 0.12), v: hue(a.mx), pen: (['a', 'c', 'd', 'a', 'c'] as const)[i], hot: st === 1 })) },
                  { name: '平均', parts: as.map((_, i) => ({ n: tot / n, v: i === 0 && st < 1 ? '？' : '平均', pen: 'b' as const, hot: st >= 2 })), down: [{ of: [0, n - 1], v: `${n}つに、等しく分ける` }] },
                ],
                { y, h: 34, size: 15, nameW: 42 },
              ),
          ],
        ),
      look: '点数を全部つないで、同じ長さに分けたものが、平均',
      words: '点数の合計÷回数',
      wordsDesc: '全部たしてから、回数でわる',
      wordsNg: [['点数の合計×回数', '平均は、1回分の点数。合計より小さくなるよ'], ['回数÷点数の合計', 'わられる数と、わる数が逆だよ'], ['点数の合計', 'これは合計。1回分にするには、どうする？']],
      wordsWhy: why('平均って、何のこと？', 'でこぼこした数を、同じ大きさにならした数が、平均。', [{ lines: [calc0('(80+60)÷2'), calc('140÷2'), calc('70')], note: '80 点と 60 点をならすと、どちらも 70 点' }], 'わるのは、合計のぜんぶ。最後の1つだけをわらないように、（ ）をつけるよ。'),
      expr: `(${sum})÷${n}`,
      exprDesc: ns.length > 1 ? `数どうしは、先にたして $${ns.map((a) => a.mx).join('+')}=${nMx(total, true)}$。合計を（ ）でまとめて、$${n}$ でわる` : `合計は $${sum}$。（ ）でまとめて、$${n}$ でわる`,
      exprNg: [[`${sum}÷${n}`, 'これでは、最後の1つだけをわることになるよ'], [`(${sum})×${n}`, '平均は、わり算で求めるよ'], [`${n}÷(${sum})`, 'わられる数と、わる数が逆だよ']],
      note: '文字の部分がちがう項は、これ以上まとめられない。',
    });
  },
};

/* ---- 道のり・速さ・時間 ---- */

type VU = 'kmh' | 'mmin' | 'msec';
type TU = 'h' | 'min' | 's';
const V: Record<VU, { pre: string; d: string; t: TU }> = { kmh: { pre: '時速', d: 'km', t: 'h' }, mmin: { pre: '分速', d: 'm', t: 'min' }, msec: { pre: '秒速', d: 'm', t: 's' } };
const TN: Record<TU, { t: string; s: number }> = { h: { t: '時間', s: 3600 }, min: { t: '分', s: 60 }, s: { t: '秒', s: 1 } };
const VOPT = { name: '速さの単位', items: [{ v: 'kmh', t: '時速（km）' }, { v: 'mmin', t: '分速（m）' }, { v: 'msec', t: '秒速（m）' }] };
const TOPT = { name: '時間の単位', items: [{ v: 'h', t: '時間' }, { v: 'min', t: '分' }, { v: 's', t: '秒' }] };
const DOPT = { name: '道のりの単位', items: [{ v: 'km', t: 'km' }, { v: 'm', t: 'm' }] };
const wSpeed: Why = why(
  '「速さ」は、何を表す数？',
  '速さは、**1時間（1分・1秒）に進む道のり**。だから、道のりは「速さ × 時間」。',
  [
    { fig: units('時速4kmで3時間進む図', [{ id: 'q', each: "#b{4}'km'", n: 3, count: '#b{3}時間', total: ["道のり #b{12}'km'"] }])(0), note: '時速 4 km は、1時間に 4 km 進む速さ。3 時間なら、$4×3=12$（km）' },
    { lines: [ctr('道のり=速さ×時間'), ctr('速さ=道のり÷時間'), ctr('時間=道のり÷速さ')], note: '1つを図で思い出せば、あとの2つは、わり算でもどせる' },
  ],
  '時間の単位に気をつけよう。時速なら「時間」、分速なら「分」にそろえるよ。',
);
/** 1つの量を、k 倍（または 1/k）して、単位を変える手。文字なら式のまま、数なら計算する */
export function conv(a: Amt, from: string, to: string, up: number, down: number, whyC: Why): { mx: string; pre: Pre } {
  const k = up !== 1 ? `×${up}` : `÷${down}`;
  let mx: string;
  if (a.q) {
    const q = qdiv(qmul(a.q, Q(up)), Q(down));
    mx = nMx(q, true);
  } else mx = up !== 1 ? times(a.mx, Q(up)) : frac(a.mx, down);
  const bad: [string, string][] = [[`$${a.q ? nMx(qdiv(qmul(a.q, Q(down)), Q(up)), true) : up !== 1 ? frac(a.mx, up) : times(a.mx, Q(down))}${to}$`, up !== 1 ? '小さい単位にすると、数は大きくなるよ' : '大きい単位にすると、数は小さくなるよ']];
  if (!a.q) bad.push([`$${a.mx}${to}$`, '単位だけを変えることはできないよ。1つ分の大きさがちがう']);
  return {
    mx,
    pre: {
      lines: [eq(`1${down !== 1 ? to : from}`, `${up !== 1 ? up : down}${down !== 1 ? from : to}`), eq(`${hue(a.mx)}${from}`, `${hue(mx)}${to}`)],
      label: '単位をそろえる',
      goal: '同じ単位どうしで計算できるようにする',
      desc: `$${a.mx}${from}$ を、$${to}$ で表す。$${a.mx}${k}$`,
      why: whyC,
      quiz: [{ q: `$${a.mx}${from}$ を $${to}$ で表すと、どれ？`, ok: `$${mx}${to}$`, ng: bad.filter((x) => x[0] !== `$${mx}${to}$`).map(([p, w]) => ({ a: p, why: w })) }].filter((x) => x.ng.length),
    },
  };
}
/** 2a × 100 → 200a */
function times(m: string, k: Rat): string {
  const g = /^([\d.]*)([a-z])$/.exec(m)!;
  const c = qmul(g[1] ? num(g[1]) : Q(1), k);
  return `${c.n === 1 && c.d === 1 ? '' : nMx(c, true)}${g[2]}`;
}
const num = (s: string): Rat => {
  const [i, f = ''] = s.split('.');
  return Q(Number(i + f), 10 ** f.length);
};
/** 2a ÷ 60 → [a/30] */
function frac(m: string, d: number): string {
  const g = /^([\d.]*)([a-z])$/.exec(m)!;
  const c = qdiv(g[1] ? num(g[1]) : Q(1), Q(d));
  return c.d === 1 ? `${c.n === 1 ? '' : c.n}${g[2]}` : `[${c.n === 1 ? '' : c.n}${g[2]}/${c.d}]`;
}
export const wConv = (big: string, k: number, small: string): Why =>
  why(
    '単位をかえると、数はどう変わる？',
    `$1${big}=${k}${small}$。小さい単位にすると数は ${k} 倍、大きい単位にすると $[1/${k}]$ になる。`,
    [
      { lines: [eq(`2${big}`, `2×${k}${small}`), eq(`a${big}`, `${k}a${small}`)], note: '数で考えてから、文字にしてみよう' },
      { lines: [eq(`${k * 2}${small}`, `${k * 2}÷${k}${big}`), eq(`b${small}`, `[b/${k}]${big}`)], note: '大きい単位になおすときは、わり算' },
    ],
    'ちがう単位のまま、たしたり、かけたりしないように。',
  );

interface Way {
  v: Amt;
  t: Amt;
  vu: VU;
  tu: TU;
  env: Env;
}
export const dist: Mod<Way> = {
  kind: {
    k: 'dist',
    name: '道のり',
    group: '速さ',
    sub: '速さ × 時間',
    form: '{a} {0} で、{1} {b} 進んだ道のり',
    f: [F('速さ', 'm'), F('時間')],
    o: [VOPT, TOPT],
    ex: [vals('dist', ['4', 'x'], ['kmh', 'h']), vals('dist', ['a', '5'], ['mmin', 'min']), vals('dist', ['a', 'b'], ['kmh', 'min'])],
    note: '時速と「分」のように、単位がちがっていてもよい',
  },
  make(t) {
    const [a, b] = twoLetters(t);
    const r = t.ri(0, 4);
    if (r === 0) return vals('dist', [t.ri(3, 6), letter(t)], ['kmh', 'h']);
    if (r === 1) return vals('dist', [letter(t), t.ri(5, 20)], ['mmin', 'min']);
    if (r === 2) return vals('dist', [a, b], ['kmh', 'h']);
    if (r === 3) return vals('dist', [t.ri(3, 60), letter(t)], ['kmh', 'min']);
    return vals('dist', [a, t.pick([10, 15, 20, 30, 40])], ['kmh', 'min']);
  },
  read(v) {
    const env: Env = {},
      vu = rOpt(v, 0, ['kmh', 'mmin', 'msec'] as const),
      tu = rOpt(v, 1, ['h', 'min', 's'] as const);
    const a = amt(v.f[0], '速さ', env, vu === 'kmh' ? 12 : vu === 'mmin' ? 60 : 5, { max: 99999 }),
      t = amt(v.f[1], '時間', env, V[vu].t === tu ? 3 : TN[tu].s < TN[V[vu].t].s ? 30 : 2, { max: 99999 });
    needLetter([a, t]);
    if (TN[V[vu].t].s / TN[tu].s > 60 || TN[tu].s / TN[V[vu].t].s > 60) throw err('時速と「秒」、秒速と「時間」の組み合わせは、数がきれいになりません。分になおして入れてください');
    return { v: a, t, vu, tu, env };
  },
  text: ({ v, t, vu, tu }) => `${V[vu].pre}${v.mx}${V[vu].d}で${t.mx}${TN[tu].t}進んだ道のり`,
  ask: ({ v, t, vu, tu }) => `${V[vu].pre} $${v.mx}'${V[vu].d}'$ で、${t.t} ${TN[tu].t}進んだ。進んだ道のりを、文字の式で表そう。`,
  start: () => '道のりを、文字の式で表す',
  solve({ v, t, vu, tu, env }) {
    const need = V[vu].t,
      U = `'${V[vu].d}'`,
      pre: Pre[] = [];
    let tm = t.mx;
    if (need !== tu) {
      const r = TN[need].s / TN[tu].s;
      const big = r > 1 ? need : tu,
        small = r > 1 ? tu : need;
      const c = conv(t, TN[tu].t, TN[need].t, r < 1 ? 60 : 1, r > 1 ? 60 : 1, wConv(TN[big].t, 60, TN[small].t));
      /* 30分 → 1/2時間 のように、割り切れない小数は分数で */
      tm = t.q ? nMx(qdiv(t.q, r > 1 ? Q(60) : Q(1, 60))) : c.mx;
      pre.push(t.q ? { ...c.pre, lines: [eq(`1${TN[big].t}`, `60${TN[small].t}`), eq(`${hue(t.mx)}${TN[tu].t}`, `${hue(tm)}${TN[need].t}`)], quiz: [{ q: `$${t.mx}${TN[tu].t}$ を $${TN[need].t}$ で表すと、どれ？`, ok: `$${tm}${TN[need].t}$`, ng: [{ a: `$${nMx(qmul(t.q, r > 1 ? Q(1, 100) : Q(100)), true)}${TN[need].t}$`, why: '1時間は 100 分ではなく、60 分だよ' }, { a: `$${t.mx}${TN[need].t}$`, why: '単位だけを変えることはできないよ' }] }] } : c.pre);
    }
    return solveQty({
      what: '道のり',
      env,
      unit: U,
      pre,
      fig: units(`1${TN[need].t}に${v.mx}${V[vu].d}ずつ進む図`, [{ id: 'u', each: `${hue(v.mx)}${U}`, n: need === tu ? cnt(t) : null, count: `${hue(t.mx)}${TN[tu].t}`, total: ['道のり ？', '道のり ？', `道のり ${hue(`${v.mx}×${tm}`)}${U}`] }]),
      look: `${V[vu].pre} $${v.mx}${U}$ は、1${TN[need].t}に $${v.mx}${U}$ 進む速さ。箱1つが、1${TN[need].t}分`,
      words: '速さ×時間',
      wordsDesc: `1${TN[need].t}に進む道のりが、時間の数だけある`,
      wordsNg: [['速さ÷時間', '長く進むほど、道のりは長くなるよ'], ['時間÷速さ', `1${TN[need].t}に進む道のりが、いくつ分あるかな`], ['速さ+時間', '速さと時間は、たせないよ']],
      wordsWhy: wSpeed,
      expr: `${v.mx}×${tm}`,
      exprDesc: `速さは ${v.t}、時間は $${tm}$`,
      exprNg: [...(need !== tu ? ([[`${v.mx}×${t.mx}`, `${V[vu].pre}だから、時間の単位は「${TN[need].t}」にそろえよう`]] as [string, string][]) : []), [`${v.mx}÷${tm}`, 'ことばの式は、かけ算だったよ'], [`${v.mx}+${tm}`, '速さと時間は、たせないよ']],
    });
  },
};
interface Way2 {
  d: Amt;
  x: Amt;
  du: 'km' | 'm';
  u: string;
  env: Env;
}
const SP: Record<string, string> = { h: '時速', min: '分速', s: '秒速' };
export const speed: Mod<Way2> = {
  kind: {
    k: 'speed',
    name: '速さ',
    group: '速さ',
    sub: '道のり ÷ 時間',
    form: '{0} {a} の道のりを、{1} {b} で進んだときの速さ',
    f: [F('道のり', 'm'), F('時間')],
    o: [DOPT, TOPT],
    ex: [vals('speed', ['x', '3'], ['km', 'h']), vals('speed', ['1200', 'a'], ['m', 'min']), vals('speed', ['a', 'b'], ['m', 's'])],
    note: NOTE,
  },
  make(t) {
    const r = t.ri(0, 2);
    return r === 0 ? vals('speed', [letter(t), t.ri(2, 6)], ['km', 'h']) : r === 1 ? vals('speed', [t.ri(6, 24) * 100, letter(t)], ['m', 'min']) : vals('speed', twoLetters(t), [t.pick(['km', 'm']), t.pick(['h', 'min'])]);
  },
  read(v) {
    const env: Env = {},
      du = rOpt(v, 0, ['km', 'm'] as const),
      u = rOpt(v, 1, ['h', 'min', 's'] as const);
    const d = amt(v.f[0], '道のり', env, du === 'km' ? 12 : 600, { max: 999999 }),
      x = amt(v.f[1], '時間', env, u === 'h' ? 3 : u === 'min' ? 10 : 100, { max: 99999 });
    needLetter([d, x]);
    if (d.mx.slice(-1) === x.mx.slice(-1) && !d.q && !x.q) throw err('道のりと時間には、ちがう文字を使ってください');
    return { d, x, du, u, env };
  },
  text: ({ d, x, du, u }) => `${d.mx}${du}を${x.mx}${TN[u as TU].t}で進んだ速さ`,
  ask: ({ d, x, du, u }) => `$${d.mx}'${du}'$ の道のりを、${x.t} ${TN[u as TU].t}で進んだ。このときの${SP[u]}（1${TN[u as TU].t}に進む道のり）を、文字の式で表そう。`,
  start: (p) => `${SP[p.u]}を、文字の式で表す`,
  solve({ d, x, du, u, env }) {
    const T1 = TN[u as TU].t,
      U = `'${du}'`;
    return solveQty({
      what: '速さ',
      lead: SP[u] + ' ',
      env,
      unit: U,
      fig: (st) => units(`${d.mx}${du}を${x.mx}個に等しく分けた図`, [{ id: 'u', each: oneOf(st, d.mx, x.mx), n: cnt(x), count: `${hue(x.mx)}${T1}`, total: [`道のり ${hue(d.mx)}${U}`], hot: st === 1 || st === 3 ? 'each' : undefined }])(st),
      look: `$${d.mx}${U}$ を、${x.t} ${T1}で進んだ。箱1つ（1${T1}分）が、${SP[u]}`,
      words: '道のり÷時間',
      wordsDesc: `道のりを、時間の数に等しく分けた1つ分が、1${T1}に進む道のり`,
      wordsNg: [['時間÷道のり', '分けるのは、道のりのほうだよ'], ['道のり×時間', '1つ分は、全部の道のりより短いよ'], ['道のり-時間', '等しく分けるときは、わり算だよ']],
      wordsWhy: wSpeed,
      expr: `${d.mx}÷${x.mx}`,
      exprDesc: `道のりは ${d.t}、時間は ${x.t}`,
      exprNg: [[`${x.mx}÷${d.mx}`, 'わられる数と、わる数が逆だよ'], [`${d.mx}×${x.mx}`, 'ことばの式は、わり算だったよ'], [`${d.mx}-${x.mx}`, 'ことばの式は、わり算だったよ']],
      note: '答えは「1つ分」なので、道のりより小さい数になる（時間が 1 より大きいとき）。',
    });
  },
};
export const time: Mod<Way2> = {
  kind: {
    k: 'time',
    name: 'かかる時間',
    group: '速さ',
    sub: '道のり ÷ 速さ',
    form: '{0} {a} の道のりを、\n{b} {1} で進むときにかかる時間',
    f: [F('道のり', 'm'), F('速さ', 'm')],
    o: [DOPT, VOPT],
    ex: [vals('time', ['x', '4'], ['km', 'kmh']), vals('time', ['900', 'a'], ['m', 'mmin']), vals('time', ['a', '60'], ['km', 'mmin'])],
    note: 'km と分速（m）のように、単位がちがっていてもよい',
  },
  make(t) {
    const r = t.ri(0, 3);
    return r === 0 ? vals('time', [letter(t), t.ri(3, 60)], ['km', 'kmh']) : r === 1 ? vals('time', [t.ri(6, 24) * 100, letter(t)], ['m', 'mmin']) : r === 2 ? vals('time', twoLetters(t), ['km', 'kmh']) : vals('time', [letter(t), t.pick([60, 70, 80])], ['km', 'mmin']);
  },
  read(v) {
    const env: Env = {},
      du = rOpt(v, 0, ['km', 'm'] as const),
      u = rOpt(v, 1, ['kmh', 'mmin', 'msec'] as const);
    const d = amt(v.f[0], '道のり', env, du === 'km' ? 12 : 600, { max: 999999 }),
      x = amt(v.f[1], '速さ', env, u === 'kmh' ? 4 : u === 'mmin' ? 60 : 5, { max: 99999 });
    needLetter([d, x]);
    if (d.mx.slice(-1) === x.mx.slice(-1) && !d.q && !x.q) throw err('道のりと速さには、ちがう文字を使ってください');
    return { d, x, du, u, env };
  },
  text: ({ d, x, du, u }) => `${d.mx}${du}を${V[u as VU].pre}${x.mx}${V[u as VU].d}で進む時間`,
  ask: ({ d, x, du, u }) => `$${d.mx}'${du}'$ の道のりを、${V[u as VU].pre} $${x.mx}'${V[u as VU].d}'$ で進む。かかる時間を、文字の式で表そう。`,
  start: () => 'かかる時間を、文字の式で表す',
  solve({ d, x, du, u, env }) {
    const w = V[u as VU],
      T1 = TN[w.t].t,
      U = `'${du}'`,
      W = `'${w.d}'`;
    const pre: Pre[] = [];
    let dm = d.mx;
    if (du !== w.d) {
      const c = conv(d, U, W, du === 'km' ? 1000 : 1, du === 'km' ? 1 : 1000, wConv("'km'", 1000, "'m'"));
      dm = c.mx;
      pre.push(c.pre);
    }
    return solveQty({
      what: '時間',
      env,
      pre,
      unit: T1,
      fig: (st) => units(`道のりの中に、1${T1}分がいくつあるかの図`, [{ id: 'u', each: `${hue(x.mx)}${W}`, n: null, count: st < 2 || dm.startsWith('[') ? `？${T1}` : `${hue(`${dm}÷${x.mx}`)} ${T1}`, total: [`道のり ${hue(d.mx)}${U}`], hot: st === 1 || st === 3 ? 'count' : undefined }])(st),
      look: `1${T1}に $${x.mx}${W}$ 進む。$${d.mx}${U}$ の中に、この箱がいくつ入るかを考える`,
      words: '道のり÷速さ',
      wordsDesc: `道のりの中に、1${T1}に進む分が、いくつあるか`,
      wordsNg: [['速さ÷道のり', 'わられる数と、わる数が逆だよ'], ['道のり×速さ', '速いほど、かかる時間は短くなるよ'], ['道のり-速さ', '「いくつ分あるか」は、わり算だよ']],
      wordsWhy: wSpeed,
      expr: `${dm}÷${x.mx}`,
      exprDesc: `道のりは $${dm}${W}$、速さは${w.pre} $${x.mx}${W}$`,
      exprNg: [...(du !== w.d ? ([[`${d.mx}÷${x.mx}`, '道のりの単位を、そろえてから計算しよう']] as [string, string][]) : []), [`${x.mx}÷${dm}`, 'わられる数と、わる数が逆だよ'], [`${dm}×${x.mx}`, 'ことばの式は、わり算だったよ']],
    });
  },
};

/* ---- 割合 ---- */

type PU = 'pct' | 'wari';
type PC = 'part' | 'up' | 'down';
interface Pct {
  a: Amt;
  p: Amt;
  u: string;
  pu: PU;
  c: PC;
  env: Env;
}
const UN: Record<string, string> = { yen: '円', nin: '人', ko: '個', g: "'g'", kg: "'kg'", m2: "'m'^2" };
/** 1%・1割 が何か */
const wPct = (pu: PU): Why =>
  why(
    pu === 'pct' ? 'x% は、なぜ x/100 なの？' : '1割は、なぜ 1/10 なの？',
    pu === 'pct' ? '% は、全体を **100 等分**したうちの、いくつ分かを表す。$1%=[1/100]$。' : '割は、全体を **10 等分**したうちの、いくつ分かを表す。1割 $=[1/10]$。',
    [
      {
        fig: sheet(pu === 'pct' ? '全体を100%とした帯。30%の所に色' : '全体を10割とした帯。3割の所に色', [
          (y) => bars('q', [{ parts: [{ n: 3, v: pu === 'pct' ? '30%' : '3割', pen: 'b' }, { n: 7, v: '', fill: 0.04, pen: 'g', cut: 7 }], up: [{ of: [0, 1], v: pu === 'pct' ? '全体 100%' : '全体 10割' }] }], { y, h: 32 }),
        ]),
      },
      { lines: pu === 'pct' ? [eq('30%', '[30/100]=0.3'), eq('x%', '[x/100]')] : [eq('3割', '[3/10]=0.3'), eq('x割', '[x/10]')], note: '数のときと同じように、文字のときも分数で書く' },
    ],
    pu === 'pct' ? '$40%$ を、$40$ のままかけないように。$a$ 円の $40%$ が $40a$ 円だと、もとの 40 倍になってしまう。' : '3割を $[3/100]$ としないように。1割は 10% だよ。',
  );
const wBase = (c: PC): Why =>
  c === 'part'
    ? why('「〜の何%」は、なぜかけ算？', '「もとの量 × 割合」で、その割合にあたる量になる。', [{ lines: [calc0('200×0.5'), calc('100')], note: '200 円の 50% は、半分の 100 円' }, { lines: [calc0('200×0.3'), calc('60')], note: '200 円の 30% は、60 円' }], '「の」の前にある量が、もとの量だよ。')
    : why(
        c === 'down' ? '「2割引き」は、なぜ × 0.8 なの？' : '「2割増し」は、なぜ × 1.2 なの？',
        c === 'down' ? 'もとを 1 とすると、2割ひいた残りは $1-0.2=0.8$。だから、もとの $0.8$ 倍。' : 'もとを 1 とすると、2割ふえた全体は $1+0.2=1.2$。だから、もとの $1.2$ 倍。',
        [{ lines: c === 'down' ? [calc0('1000-1000×0.2'), calc('1000-200'), calc('800'), calc('1000×0.8')] : [calc0('1000+1000×0.2'), calc('1000+200'), calc('1200'), calc('1000×1.2')], note: c === 'down' ? '1000 円の 2割引き。値引きの 200 円をひいても、0.8 をかけても、同じ 800 円' : '1000 円の 2割増し。200 円をたしても、1.2 をかけても、同じ 1200 円' }],
        c === 'down' ? '$×0.2$ だけだと、「値引きされた金額」になるよ。きかれているのは、残りの値段。' : '$×0.2$ だけだと、「ふえた分」だけになるよ。',
      );
/** 5% → 5/100 = 0.05。文字や、小数のついた % は、そのまま */
const viaFrac = (p: Amt, d: number, r: string): string => (p.q && p.q.d === 1 && !r.startsWith('[') ? `[${hue(p.mx)}/${d}]=${hue(r)}` : hue(r));
export const pct: Mod<Pct> = {
  kind: {
    k: 'pct',
    name: '割合',
    group: '割合・食塩水',
    sub: '○%・○割、引き・増し',
    form: '{0} {a} の {1} {b} {c}',
    f: [F('もとの量', 'm'), F('割合')],
    o: [
      { name: '単位', items: [{ v: 'yen', t: '円' }, { v: 'nin', t: '人' }, { v: 'ko', t: '個' }, { v: 'g', t: 'g' }, { v: 'kg', t: 'kg' }, { v: 'm2', t: 'm²' }] },
      { name: '割合の単位', items: [{ v: 'pct', t: '%' }, { v: 'wari', t: '割' }] },
      { name: '求めるもの', items: [{ v: 'part', t: 'にあたる量' }, { v: 'down', t: '引き（へらす）' }, { v: 'up', t: '増し（ふやす）' }] },
    ],
    ex: [vals('pct', ['a', '30'], ['yen', 'pct', 'part']), vals('pct', ['a', '2'], ['yen', 'wari', 'down']), vals('pct', ['500', 'x'], ['nin', 'pct', 'part']), vals('pct', ['a', 'b'], ['yen', 'wari', 'down'])],
    note: NOTE,
  },
  make(t) {
    const l = letter(t),
      r = t.ri(0, 6);
    if (r === 0) return vals('pct', [l, t.ri(1, 9) * 10 + t.pick([0, 0, 5])], [t.pick(['yen', 'g', 'nin']), 'pct', 'part']);
    if (r === 1) return vals('pct', [l, t.ri(1, 9)], [t.pick(['yen', 'kg']), 'wari', 'part']);
    if (r === 2) return vals('pct', [t.ri(2, 9) * 100, l], [t.pick(['yen', 'nin', 'g']), 'pct', 'part']);
    if (r === 3) return vals('pct', [l, t.ri(1, 5)], ['yen', 'wari', 'down']);
    if (r === 4) return vals('pct', [l, t.pick([10, 15, 20, 25, 30])], ['yen', 'pct', 'down']);
    if (r === 5) return vals('pct', [l, t.pick([5, 10, 20])], ['nin', 'pct', 'up']);
    return vals('pct', twoLetters(t), ['yen', t.pick(['pct', 'wari']), t.pick(['part', 'down'])]);
  },
  read(v) {
    const env: Env = {},
      u = rOpt(v, 0, ['yen', 'nin', 'ko', 'g', 'kg', 'm2'] as const),
      pu = rOpt(v, 1, ['pct', 'wari'] as const),
      c = rOpt(v, 2, ['part', 'down', 'up'] as const);
    const a = amt(v.f[0], 'もとの量', env, 500, { max: 999999 }),
      p = amt(v.f[1], '割合', env, pu === 'pct' ? 20 : 2, { max: 1000 });
    needLetter([a, p]);
    if (!a.q && !p.q && a.mx.slice(-1) === p.mx.slice(-1)) throw err('もとの量と割合には、ちがう文字を使ってください');
    if (c === 'down' && p.n !== null && p.n >= (pu === 'pct' ? 100 : 10)) throw err(`${pu === 'pct' ? '100%' : '10割'}以上をひくと、残りが無くなります。小さい割合にしてください`);
    return { a, p, u, pu, c, env };
  },
  text: ({ a, p, u, pu, c }) => `${a.mx}${UN[u].replace("'m'^2", 'm²').replace(/'/g, '')}の${p.mx}${pu === 'pct' ? '%' : '割'}${c === 'part' ? '' : c === 'down' ? '引き' : '増し'}`,
  ask({ a, p, u, pu, c }) {
    const P = `$${p.mx}${pu === 'pct' ? '%' : '割'}$`,
      A = `$${a.mx}${UN[u]}$`;
    if (c === 'part') return `${A} の ${P} にあたる量を、文字の式で表そう。`;
    if (u === 'yen') return c === 'down' ? `定価 ${A} の品物を、${P} 引きで買う。代金を、文字の式で表そう。` : `仕入れ値 ${A} の品物に、${P} の利益をつけて売る。売る値段を、文字の式で表そう。`;
    if (u === 'nin') return `去年の参加者は ${A} だった。今年は、去年より ${P} ${c === 'down' ? 'へった' : 'ふえた'}。今年の参加者の人数を、文字の式で表そう。`;
    return `はじめ ${A} あったものが、${P} ${c === 'down' ? 'へった' : 'ふえた'}。いまの量を、文字の式で表そう。`;
  },
  start: ({ c }) => (c === 'part' ? '割合にあたる量を、文字の式で表す' : c === 'down' ? 'へったあとの量を、文字の式で表す' : 'ふえたあとの量を、文字の式で表す'),
  solve({ a, p, u, pu, c, env }) {
    const d = pu === 'pct' ? 100 : 10,
      P = pu === 'pct' ? '%' : '割',
      U = UN[u],
      T = a.mx;
    const r = p.q ? nMx(qdiv(p.q, Q(d)), true) : frac(p.mx, d);
    const k = p.n !== null ? p.n / d : 0.25;
    const w = Math.min(0.85, Math.max(0.16, k));
    const ptxt = `${hue(p.mx)}${P}`;
    const fig = (st: number): Scene =>
      sheet(
        `もとの量を ${d}${P} とした帯の図`,
        [
          (y) =>
            bars(
              't',
              [
                c === 'part'
                  ? { parts: [{ n: w, v: ptxt, pen: 'b', hot: st >= 1 }, { n: 1 - w, v: '', pen: 'g', fill: 0.05 }], up: [{ of: [0, 1], v: `もとの量 ${hue(T)}${U}（${d}${P}）` }], down: [{ of: [0, 0], v: st < 2 ? '？' : `${hue(`${T}×${r}`)}`, pen: 'b' }] }
                  : c === 'down'
                    ? { parts: [{ n: 1 - w, v: '残り', pen: 'a', hot: st >= 1 }, { n: w, v: ptxt, pen: 'e', fill: 0.06, dash: true }], up: [{ of: [0, 1], v: `もと ${hue(T)}${U}（${d}${P}）` }], down: [{ of: [0, 0], v: st < 2 ? '？' : 'これを求める', pen: 'a' }] }
                    : { parts: [{ n: 1, v: `もと ${hue(T)}${U}（${d}${P}）`, pen: 'a' }, { n: Math.max(0.2, w), v: ptxt, pen: 'b' }], up: [], down: [{ of: [0, 1], v: st < 2 ? '？' : 'これを求める', pen: 'a', hot: st >= 1 }] },
              ],
              { y, h: 36, size: 15, tall: true },
            ),
        ],
      );
    const all = c === 'part' ? r : p.q ? nMx(c === 'down' ? qSub(Q(1), qdiv(p.q, Q(d))) : qAdd(Q(1), qdiv(p.q, Q(d))), true) : `(1${c === 'down' ? '-' : '+'}${r})`;
    const pre: Pre[] = [
      {
        lines: [eq(`1${P}`, `[1/${d}]`), eq(`${hue(p.mx)}${P}`, viaFrac(p, d, r))],
        label: '割合を分数か小数にする',
        goal: `「${P}」を、計算に使える数になおす`,
        desc: `$${p.mx}${P}$ は、全体を ${d} 等分したうちの ${tsu(p.t)}分`,
        why: wPct(pu),
        quiz: [
          {
            q: `$${p.mx}${P}$ を、分数や小数で表すと？`,
            ok: `$${r}$`,
            ng: [
              { a: `$${p.mx}$`, why: `$${P}$ をとっただけでは、割合にならないよ` },
              { a: `$${p.q ? nMx(qdiv(p.q, Q(pu === 'pct' ? 10 : 100)), true) : frac(p.mx, pu === 'pct' ? 10 : 100)}$`, why: pu === 'pct' ? '1% は、全体の 100 分の 1 だよ' : '1割は、全体の 10 分の 1 だよ' },
            ],
          },
        ],
      },
    ];
    if (c !== 'part')
      pre.push({
        lines: [eq(c === 'down' ? '残りの割合' : 'ふえた後の割合', p.q ? `1${c === 'down' ? '-' : '+'}${r}=${hue(all)}` : hue(all.slice(1, -1)))],
        label: c === 'down' ? '残りの割合を求める' : 'ふえた後の割合を求める',
        goal: 'もとを 1 として、求める量の割合を考える',
        desc: `もとの量は 1。そこから $${r}$ を${c === 'down' ? 'ひく' : 'たす'}`,
        why: wBase(c),
        quiz: [{ q: `もとを 1 とすると、${c === 'down' ? '残り' : 'ふえた後'}の割合は？`, ok: `$${p.q ? all : all.slice(1, -1)}$`, ng: [{ a: `$${r}$`, why: r === all ? '' : c === 'down' ? 'それは、へった分の割合だよ。残りはいくつ？' : 'それは、ふえた分だけの割合だよ' }, { a: `$${p.q ? nMx(c === 'down' ? qAdd(Q(1), qdiv(p.q, Q(d))) : qSub(Q(1), qdiv(p.q, Q(d))), true) : `1${c === 'down' ? '+' : '-'}${r}`}$`, why: c === 'down' ? 'へるのだから、1 より小さくなるよ' : 'ふえるのだから、1 より大きくなるよ' }].filter((x, i, all) => x.why && all.findIndex((y) => y.a === x.a) === i) }],
      });
    const what = c === 'part' ? '求める量' : u === 'yen' ? (c === 'down' ? '代金' : '売る値段') : u === 'nin' ? '今年の人数' : 'いまの量';
    return solveQty({
      what,
      env,
      unit: U,
      pre,
      fig,
      look: c === 'part' ? `もとの量 $${T}${U}$ の全体が ${d}${P}。そのうちの $${p.mx}${P}$ を求める` : `もとの量 $${T}${U}$ の全体が ${d}${P}。そこから $${p.mx}${P}$ ${c === 'down' ? 'へる' : 'ふえる'}`,
      words: 'もとの量×割合',
      wordsDesc: 'もとの量に、求める量の割合をかける',
      wordsNg: [['もとの量÷割合', '割合にあたる量は、かけ算で求めるよ'], ['もとの量-割合', '割合は「何倍か」を表す数。そのままひくことはできないよ'], ['割合÷もとの量', 'もとの量の、何倍かを考えよう']],
      wordsWhy: wBase('part'),
      expr: `${T}×${all}`,
      exprDesc: `もとの量は $${T}$、割合は $${all}$`,
      exprNg: [[`${T}×${p.mx}`, `$${p.mx}${P}$ を、分数か小数になおしてからかけよう`], ...(c !== 'part' ? ([[`${T}×${r}`, c === 'down' ? 'それは、へった分の量だよ' : 'それは、ふえた分だけだよ'], [`${T}${c === 'down' ? '-' : '+'}${r}`, '割合は、もとの量にかけて使うよ']] as [string, string][]) : ([[`${T}÷${r.startsWith('[') ? `(${r})` : r}`, 'ことばの式は、かけ算だったよ'], [`${T}-${r}`, '割合は、もとの量にかけて使うよ']] as [string, string][]))],
      note: p.q && qdiv(p.q, Q(d)).d === 1 ? '' : p.q && c === 'part' ? `$${T}×${nMx(qdiv(p.q, Q(d)))}$ のように、分数で書いてもよい。` : p.q ? '分数で書いてもよい。' : '',
    });
  },
};
const qAdd = (a: Rat, b: Rat): Rat => Q(a.n * b.d + b.n * a.d, a.d * b.d);
const qSub = (a: Rat, b: Rat): Rat => Q(a.n * b.d - b.n * a.d, a.d * b.d);

/* ---- 食塩水 ---- */

interface Salt {
  p: Amt;
  w: Amt;
  env: Env;
}
export const salt: Mod<Salt> = {
  kind: {
    k: 'salt',
    name: '食塩の量',
    group: '割合・食塩水',
    sub: '○%の食塩水にふくまれる食塩',
    form: '{0} % の食塩水 {1} g に\nふくまれる食塩の重さ',
    f: [F('濃度'), F('食塩水の重さ', 'm')],
    ex: [vals('salt', ['5', 'x']), vals('salt', ['a', '300']), vals('salt', ['x', 'y'])],
    note: NOTE,
  },
  make: (t) => (t.chance(0.45) ? vals('salt', [t.pick([3, 4, 5, 6, 8, 10, 12, 15]), letter(t)]) : t.chance(0.7) ? vals('salt', [letter(t), t.ri(1, 8) * 100]) : vals('salt', twoLetters(t))),
  read(v) {
    const env: Env = {};
    const p = amt(v.f[0], '濃度', env, 5, { max: 100, zero: false }),
      w = amt(v.f[1], '食塩水の重さ', env, 200, { max: 99999 });
    needLetter([p, w]);
    if (!w.q && !p.q && w.mx.slice(-1) === p.mx.slice(-1)) throw err('濃度と重さには、ちがう文字を使ってください');
    return { p, w, env };
  },
  text: ({ p, w }) => `${p.mx}%の食塩水${w.mx}gにふくまれる食塩`,
  ask: ({ p, w }) => `$${p.mx}%$ の食塩水が $${w.mx}'g'$ ある。ふくまれている食塩の重さを、文字の式で表そう。`,
  start: () => '食塩の重さを、文字の式で表す',
  solve({ p, w, env }) {
    const r = p.q ? nMx(qdiv(p.q, Q(100)), true) : frac(p.mx, 100);
    return solveQty({
      what: '食塩の重さ',
      env,
      unit: "'g'",
      fig: (st) => sheet('食塩水の入ったビーカーと、ふくまれる食塩の帯', [(y) => cups('s', [{ conc: Math.min(30, p.n ?? 10), text: `${hue(p.mx)}%`, weight: `食塩水 ${hue(w.mx)}'g'`, level: 0.72, salt: { k: 0.5, v: st < 2 ? '食塩 ？' : `${hue(`${w.mx}×${r}`)}'g'`, hot: st === 1 || st === 3 } }], { y, tall: true, h: 60 })]),
      look: `食塩水の重さの $${p.mx}%$ が、食塩の重さ`,
      pre: [
        {
          lines: [eq('1%', '[1/100]'), eq(`${hue(p.mx)}%`, viaFrac(p, 100, r))],
          label: '割合を分数か小数にする',
          goal: '% を、計算に使える数になおす',
          desc: `$${p.mx}%$ は、全体を 100 等分したうちの ${tsu(p.t)}分`,
          why: wPct('pct'),
          quiz: [{ q: `$${p.mx}%$ を、分数や小数で表すと？`, ok: `$${r}$`, ng: [{ a: `$${p.mx}$`, why: '% をとっただけでは、割合にならないよ' }, { a: `$${p.q ? nMx(qdiv(p.q, Q(10)), true) : frac(p.mx, 10)}$`, why: '1% は、全体の 100 分の 1 だよ' }] }],
        },
      ],
      words: '食塩水の重さ×濃度',
      wordsDesc: '濃度は、食塩水全体のうち、食塩がどれだけあるかの割合',
      wordsNg: [['食塩水の重さ÷濃度', '割合にあたる量は、かけ算で求めるよ'], ['食塩水の重さ-濃度', '濃度は重さではなく、割合だよ'], ['濃度÷食塩水の重さ', 'もとの量は、食塩水ぜんぶの重さだよ']],
      wordsWhy: shadeWhy,
      expr: `${w.mx}×${r}`,
      exprDesc: `食塩水の重さは ${w.t}、濃度は $${r}$`,
      exprNg: [[`${w.mx}×${p.mx}`, '% を、分数か小数になおしてからかけよう'], [`${w.mx}+${r}`, 'ことばの式は、かけ算だったよ'], [`${w.mx}-${r}`, 'ことばの式は、かけ算だったよ']],
    });
  },
};
const shadeWhy: Why = why(
  '濃度の % は、何の割合？',
  '濃度は、**食塩水ぜんぶ**の重さをもとにした、食塩の割合。',
  [
    { fig: sheet('5%の食塩水100g と 200g', [(y) => cups('z', [{ conc: 5, weight: "100'g'", level: 0.4, salt: { k: 0.35, v: "5'g'" } }, { conc: 5, weight: "200'g'", level: 0.8, salt: { k: 0.7, v: "10'g'" } }], { y })]), note: '同じ 5% でも、食塩水の量が 2 倍なら、食塩の量も 2 倍' },
    { lines: [calc0('200×0.05'), calc('10')], note: '5% の食塩水 200 g には、食塩が 10 g' },
  ],
  'もとになるのは、水の重さではなく、**水と食塩を合わせた**重さだよ。',
);

/* ---- 単位をそろえて、たす・ひく ---- */

type Dim = 'len' | 'wt' | 'vol' | 'tm';
const UM: Record<string, { t: string; mx: string; d: Dim; k: number }> = {
  km: { t: 'km', mx: "'km'", d: 'len', k: 1000000 },
  m: { t: 'm', mx: "'m'", d: 'len', k: 1000 },
  cm: { t: 'cm', mx: "'cm'", d: 'len', k: 10 },
  mm: { t: 'mm', mx: "'mm'", d: 'len', k: 1 },
  kg: { t: 'kg', mx: "'kg'", d: 'wt', k: 1000 },
  g: { t: 'g', mx: "'g'", d: 'wt', k: 1 },
  l: { t: 'L', mx: "'L'", d: 'vol', k: 1000 },
  dl: { t: 'dL', mx: "'dL'", d: 'vol', k: 100 },
  ml: { t: 'mL', mx: "'mL'", d: 'vol', k: 1 },
  h: { t: '時間', mx: '時間', d: 'tm', k: 3600 },
  min: { t: '分', mx: '分', d: 'tm', k: 60 },
  s: { t: '秒', mx: '秒', d: 'tm', k: 1 },
};
const DIM: Record<Dim, string> = { len: '長さ', wt: '重さ', vol: 'かさ', tm: '時間' };
/** 文の中の単位。「cm の」は空けて、「分の」はつめる。pre をつけると、前も空ける */
const sp = (to: string, pre = false): string => (/[a-zA-Z]/.test(UM[to].t) ? `${pre ? ' ' : ''}${UM[to].t} ` : UM[to].t);
const UOPT = (name: string) => ({ name, items: Object.entries(UM).map(([v, x]) => ({ v, t: x.t })) });
interface UnitP {
  a: Amt;
  b: Amt;
  ua: string;
  ub: string;
  c: 'add' | 'sub';
  to: string;
  env: Env;
}
export const unit: Mod<UnitP> = {
  kind: {
    k: 'unit',
    name: '単位をそろえる',
    group: '単位・1つあたり',
    sub: 'm と cm、時間と分、kg と g',
    form: '{0} {a} と {1} {b} の {c} を、\n{d} で表す',
    f: [F('1つめの量', 'm'), F('2つめの量', 'm')],
    o: [UOPT('1つめの単位'), UOPT('2つめの単位'), { name: '計算', items: [{ v: 'add', t: '和' }, { v: 'sub', t: '差' }] }, UOPT('答えの単位')],
    ex: [vals('unit', ['a', 'b'], ['m', 'cm', 'add', 'cm']), vals('unit', ['x', 'y'], ['h', 'min', 'add', 'h']), vals('unit', ['3', 'a'], ['kg', 'g', 'sub', 'g'])],
    note: '長さどうし、重さどうしで。差は、1つめから2つめをひく',
  },
  make(t) {
    const [p, q] = twoLetters(t);
    const [x, y] = t.pick([['m', 'cm'], ['km', 'm'], ['kg', 'g'], ['h', 'min'], ['min', 's'], ['l', 'ml'], ['m', 'cm'], ['h', 'min']] as const);
    const f = t.chance(0.7) ? [p, q] : t.chance(0.5) ? [String(t.ri(2, 9)), p] : [p, String(t.ri(2, 9) * 10)];
    return vals('unit', f, [x, y, t.chance(0.75) ? 'add' : 'sub', t.chance(0.6) ? y : x]);
  },
  read(v) {
    const env: Env = {},
      us = Object.keys(UM),
      ua = rOpt(v, 0, us),
      ub = rOpt(v, 1, us),
      c = rOpt(v, 2, ['add', 'sub'] as const),
      to = rOpt(v, 3, us);
    if (UM[ua].d !== UM[ub].d) throw err(`${DIM[UM[ua].d]}と${DIM[UM[ub].d]}は、たしたりひいたりできません。同じ種類の単位をえらんでください`);
    if (UM[to].d !== UM[ua].d) throw err(`答えの単位は、${DIM[UM[ua].d]}の単位をえらんでください`);
    const r = UM[ua].k / UM[ub].k;
    const a = amt(v.f[0], '1つめの量', env, r >= 1 ? 5 : 400, { max: 99999 }),
      b = amt(v.f[1], '2つめの量', env, r > 1 ? (UM[ua].d === 'tm' ? 30 : 50) : 3, { max: 99999 });
    needLetter([a, b]);
    if (!a.q && !b.q && a.mx.slice(-1) === b.mx.slice(-1)) throw err('2つの量には、ちがう文字を使ってください');
    for (const [x, u] of [[a, ua], [b, ub]] as const) {
      const f = UM[to].k / UM[u].k;
      if (f > 100000 || f < 0.00001) throw err('単位の大きさが、はなれすぎています。となりどうしの単位にしてください');
      void x;
    }
    return { a, b, ua, ub, c, to, env };
  },
  text: ({ a, b, ua, ub, c, to }) => `${a.mx}${UM[ua].t}と${b.mx}${UM[ub].t}の${c === 'add' ? '和' : '差'}を${UM[to].t}で表す`,
  ask: ({ a, b, ua, ub, c, to }) => `${UM[ua].d === 'tm' ? `$${a.mx}${UM[ua].mx}$ と $${b.mx}${UM[ub].mx}$` : `$${a.mx}${UM[ua].mx}$ と $${b.mx}${UM[ub].mx}$`} の${DIM[UM[ua].d]}の${c === 'add' ? '和' : '差'}を、${sp(to)}の単位で表そう。${c === 'sub' ? '（1つめのほうが大きい）' : ''}`,
  start: ({ to }) => `${sp(to)}の単位で、文字の式に表す`,
  solve({ a, b, ua, ub, c, to, env }) {
    const pre: Pre[] = [];
    const go = (x: Amt, u: string): string => {
      if (u === to) return x.mx;
      const up = UM[u].k > UM[to].k ? UM[u].k / UM[to].k : 1,
        down = UM[u].k < UM[to].k ? UM[to].k / UM[u].k : 1;
      const big = up > 1 ? u : to,
        small = up > 1 ? to : u;
      const r = conv(x, UM[u].mx, UM[to].mx, up, down, wConv(UM[big].mx, UM[big].k / UM[small].k, UM[small].mx));
      const mx = x.q ? nMx(qdiv(qmul(x.q, Q(up)), Q(down)), !needsFrac(qdiv(qmul(x.q, Q(up)), Q(down)))) : r.mx;
      pre.push(x.q && mx !== r.mx ? { ...r.pre, lines: [(r.pre.lines as ReturnType<typeof eq>[])[0], eq(`${hue(x.mx)}${UM[u].mx}`, `${hue(mx)}${UM[to].mx}`)], quiz: [] } : r.pre);
      return mx;
    };
    const A = go(a, ua),
      B = go(b, ub);
    const op = c === 'add' ? '+' : '-',
      what = `${DIM[UM[ua].d]}の${c === 'add' ? '和' : '差'}`;
    const fig = (st: number): Scene => {
      const f = st >= 1,
        L = `${hue(f ? A : a.mx)}${UM[f ? to : ua].mx}`,
        M = `${hue(f ? B : b.mx)}${UM[f ? to : ub].mx}`;
      return sheet(
        `${what}の帯の図`,
        [
          (y) =>
            c === 'add'
              ? bars('t', [{ parts: [{ n: 3, v: L, pen: 'a', hot: f && ua !== to }, { n: 2, v: M, pen: 'c', hot: f && ub !== to }], up: [{ of: [0, 1], v: f ? `${what}（どちらも ${UM[to].mx}）` : what }], down: st >= 2 ? [{ of: [0, 1], v: `${hue(`${A}+${B}`)} （${UM[to].mx}）`, hot: st >= 3 }] : [] }], { y, h: 44, size: 16 })
              : bars('t', [{ parts: [{ n: 5, v: L, pen: 'a', hot: f && ua !== to }] }, { parts: [{ n: 2, v: M, pen: 'c', hot: f && ub !== to }, { n: 3, v: '差', pen: 'b', dash: true, fill: 0.06 }] }], { y, h: 44, size: 16 }),
        ],
      );
    };
    if (!pre.length)
      pre.push({ lines: [ctr(`${hue(a.mx)}${UM[ua].mx} "と" ${hue(b.mx)}${UM[ub].mx}`)], label: '単位をたしかめる', goal: '単位がそろっているかを見る', desc: `どちらも ${UM[to].t}。そのまま計算できる`, why: wConv("'m'", 100, "'cm'") });
    return solveQty({
      what,
      env,
      unit: UM[to].mx,
      pre,
      fig,
      look: ua === to && ub === to ? '2つの量は、同じ単位' : `単位がちがうままでは、計算できない。どちらも${sp(to, true)}にそろえる`,
      words: `1つめの量${op}2つめの量`,
      wordsDesc: `単位がそろったので、${c === 'add' ? 'たす' : 'ひく'}`,
      wordsNg: c === 'add' ? [['1つめの量×2つめの量', '「和」は、たし算の答えのことだよ'], ['1つめの量-2つめの量', '「和」は、たし算の答えのことだよ']] : [['1つめの量+2つめの量', '「差」は、ひき算の答えのことだよ'], ['2つめの量-1つめの量', '大きいほうから、小さいほうをひこう']],
      wordsWhy: wMore,
      expr: `${A}${op}${B}`,
      exprDesc: `$${A}$ と $${B}$ を${c === 'add' ? 'たす' : 'ひく'}`,
      exprNg: [[`${a.mx}${op}${b.mx}`, '単位をそろえる前の数だよ。そろえてから計算しよう'], [`${A}${op === '+' ? '-' : '+'}${B}`, `「${c === 'add' ? '和' : '差'}」は、どんな計算だったかな`], [`${B}${op}${A}`, 'どちらから、どちらをひくのかな']],
    });
  },
};
/** 小数で書くと長くなる数か */
const needsFrac = (q: Rat): boolean => {
  let d = q.d;
  while (d % 2 === 0) d /= 2;
  while (d % 5 === 0) d /= 5;
  return d !== 1;
};

/* ---- 1つあたり ---- */

interface Per {
  a: Amt;
  b: Amt;
  c: 'm' | 'g';
  env: Env;
}
export const per: Mod<Per> = {
  kind: {
    k: 'per',
    name: '1つあたりの量',
    group: '単位・1つあたり',
    sub: '1 m あたりの重さ など',
    form: '{0} m の重さが {1} g の針金の、{a}',
    f: [F('長さ', 'm'), F('重さ', 'm')],
    o: [{ name: '求めるもの', items: [{ v: 'm', t: '1 m あたりの重さ' }, { v: 'g', t: '1 g あたりの長さ' }] }],
    ex: [vals('per', ['5', 'a'], ['m']), vals('per', ['x', '200'], ['m']), vals('per', ['a', 'b'], ['g'])],
    note: NOTE,
  },
  make(t) {
    const r = t.ri(0, 2);
    return vals('per', r === 0 ? [t.ri(3, 9), letter(t)] : r === 1 ? [letter(t), t.ri(5, 30) * 10] : twoLetters(t), [t.chance(0.7) ? 'm' : 'g']);
  },
  read(v) {
    const env: Env = {},
      c = rOpt(v, 0, ['m', 'g'] as const);
    const a = amt(v.f[0], '長さ', env, 4, { max: 99999 }),
      b = amt(v.f[1], '重さ', env, 100, { max: 99999 });
    needLetter([a, b]);
    if (!a.q && !b.q && a.mx.slice(-1) === b.mx.slice(-1)) throw err('長さと重さには、ちがう文字を使ってください');
    return { a, b, c, env };
  },
  text: ({ a, b, c }) => `${a.mx}mで${b.mx}gの針金の1${c}あたりの${c === 'm' ? '重さ' : '長さ'}`,
  ask: ({ a, b, c }) => `$${a.mx}'m'$ の重さが $${b.mx}'g'$ の針金がある。この針金 1 ${c} あたりの${c === 'm' ? '重さ' : '長さ'}を、文字の式で表そう。`,
  start: ({ c }) => `1 ${c} あたりの${c === 'm' ? '重さ' : '長さ'}を、文字の式で表す`,
  solve({ a, b, c, env }) {
    const by = c === 'm' ? a : b,
      of = c === 'm' ? b : a,
      U = c === 'm' ? "'g'" : "'m'",
      BU = c === 'm' ? "'m'" : "'g'",
      w = c === 'm' ? ['重さ', '長さ'] : ['長さ', '重さ'];
    return solveQty({
      what: `1 ${c} あたり`,
      env,
      unit: U,
      fig: (st) => units(`全部の${w[0]}を、${w[1]}の数に等しく分けた図`, [{ id: 'u', each: oneOf(st, of.mx, by.mx), n: cnt(by), count: `${hue(by.mx)}${BU}（1${BU}ずつ）`, total: [`${w[0]} ${hue(of.mx)}${U}`], hot: st === 1 || st === 3 ? 'each' : undefined }])(st),
      look: `「1 ${c} あたり」だから、箱1つを 1 ${c} 分にする`,
      words: `全部の${w[0]}÷全部の${w[1]}`,
      wordsDesc: `${w[0]}を、${w[1]}の数に等しく分ける。「1 ${c} あたり」なら、${c} の数でわる`,
      wordsNg: [[`全部の${w[1]}÷全部の${w[0]}`, `「1 ${c} あたり」だから、${c} の数でわるよ`], [`全部の${w[0]}×全部の${w[1]}`, '1つ分は、全部より小さいよ'], [`全部の${w[0]}-全部の${w[1]}`, '等しく分けるときは、わり算だよ']],
      wordsWhy: why('どちらの数で、わればいいの？', '「1○あたり」なら、**○のついた数でわる**。', [{ lines: [calc0("20'g'÷4'm'"), calc("5'g'")], note: '4 m で 20 g なら、1 m あたりは、20 g を 4 つに分けた 5 g' }, { lines: [calc0("4'm'÷20'g'"), calc("0.2'm'")], note: '1 g あたりの長さなら、4 m を 20 に分ける' }], '答えの単位を見ると、たしかめられる。重さをきかれたら、わられるのは重さのほう。'),
      expr: `${of.mx}÷${by.mx}`,
      exprDesc: `${w[0]}は ${of.t}、${w[1]}は ${by.t}`,
      exprNg: [[`${by.mx}÷${of.mx}`, `「1 ${c} あたり」だから、${c} の数でわるよ`], [`${of.mx}×${by.mx}`, 'ことばの式は、わり算だったよ'], [`${of.mx}-${by.mx}`, 'ことばの式は、わり算だったよ']],
    });
  },
};
interface Share {
  a: Amt;
  n: Amt;
  u: string;
  env: Env;
}
const SU: Record<string, string> = { ml: "'mL'", l: "'L'", m: "'m'", g: "'g'", ko: '個', yen: '円', mai: '枚' };
export const share: Mod<Share> = {
  kind: {
    k: 'share',
    name: '等しく分ける',
    group: '単位・1つあたり',
    sub: 'ジュースやリボンの1人分',
    form: '{0} {a} を、{1} 人で等しく分けたときの1人分',
    f: [F('全部の量', 'm'), F('人数')],
    o: [{ name: '単位', items: Object.entries(SU).map(([v, x]) => ({ v, t: x.replace(/'/g, '') })) }],
    ex: [vals('share', ['x', '5'], ['ml']), vals('share', ['3', 'a'], ['m']), vals('share', ['a', 'b'], ['ko'])],
    note: NOTE,
  },
  make: (t) => (t.chance(0.5) ? vals('share', [letter(t), t.ri(3, 9)], [t.pick(['ml', 'm', 'g', 'yen'])]) : t.chance(0.5) ? vals('share', [t.ri(2, 9), letter(t)], [t.pick(['l', 'm'])]) : vals('share', twoLetters(t), [t.pick(['ko', 'mai', 'ml'])])),
  read(v) {
    const env: Env = {},
      u = rOpt(v, 0, Object.keys(SU));
    const a = amt(v.f[0], '全部の量', env, 60, { max: 99999 }),
      n = amt(v.f[1], '人数', env, 4, { int: true, max: 9999 });
    needLetter([a, n]);
    if (!a.q && !n.q && a.mx.slice(-1) === n.mx.slice(-1)) throw err('量と人数には、ちがう文字を使ってください');
    return { a, n, u, env };
  },
  text: ({ a, n, u }) => `${a.mx}${SU[u].replace(/'/g, '')}を${n.mx}人で分けた1人分`,
  ask: ({ a, n, u }) => `$${a.mx}${SU[u]}$ を、${n.t} 人で等しく分ける。1人分の量を、文字の式で表そう。`,
  start: () => '1人分の量を、文字の式で表す',
  solve: ({ a, n, u, env }) =>
    solveQty({
      what: '1人分の量',
      env,
      unit: SU[u],
      fig: (st) => units('全部の量を、人数に等しく分けた図', [{ id: 'u', each: oneOf(st, a.mx, n.mx), n: cnt(n), count: `${hue(n.mx)}人`, total: [`全部 ${hue(a.mx)}${SU[u]}`], hot: st === 1 || st === 3 ? 'each' : undefined }])(st),
      look: `$${a.mx}${SU[u]}$ を、${n.t} 人分の箱に、同じだけ分ける`,
      words: '全部の量÷人数',
      wordsDesc: '等しく分けるときは、わり算',
      wordsNg: [['人数÷全部の量', '分けるのは、全部の量のほうだよ'], ['全部の量×人数', '1人分は、全部より少ないよ'], ['全部の量-人数', '等しく分けるときは、わり算だよ']],
      wordsWhy: why('なぜ、わり算なの？', '等しく分けた1つ分の大きさは、わり算で求める。', [{ lines: [calc0('60÷4'), calc('15')], note: '60 を 4 人で分けると、1人分は 15。$15×4=60$ で、もとにもどる' }], '÷ のうしろ（わる数）が、人数だよ。'),
      expr: `${a.mx}÷${n.mx}`,
      exprDesc: `全部の量は ${a.t}、人数は ${n.t}`,
      exprNg: [[`${n.mx}÷${a.mx}`, 'わられる数と、わる数が逆だよ'], [`${a.mx}×${n.mx}`, 'ことばの式は、わり算だったよ'], [`${a.mx}-${n.mx}`, 'ことばの式は、わり算だったよ']],
    }),
};
export const QTY1: Mod<never>[] = [cost, cost2, change, avg, dist, speed, time, pct, salt, unit, per, share] as unknown as Mod<never>[];
export type { Kind, Tools };
export { nodesStr };
