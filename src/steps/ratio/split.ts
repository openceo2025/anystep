/* 比を使う問題（その2）：決まった比に分ける（2つ・3つ）・全体を求める・差から求める・長方形のまわりの長さ */
import { Q, qadd, qdiv, qeq, qmul, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { PW, at, boxAt } from '../../figure/chart.ts';
import { txt, type El, type Scene } from '../../figure/scene.ts';
import { bars, sheet, wOf, type BarPart, type BarSpan } from '../../figure/story.ts';
import { choose, why } from '../../kit/build.ts';
import { ctr, eq as eqL } from '../../kit/line.ts';
import { until, type Tools } from '../../kit/rng.ts';
import { Story } from '../../kit/story.ts';
import type { Why } from '../../kit/theme.ts';
import { chooseVal } from '../../kit/value.ts';
import { nodesStr, rOpt, vals } from '../../kit/vals.ts';
import { plain, type Pen } from '../../math/m.ts';
import { nMx } from '../../math/num.ts';
import { countName, nan, toIntBy, tsu, K, X, about, askProp, bd, isCount, nd, num, propMx, rPart, rPos, rootOf, simplest, sp, td, withU, type Prop, type Word } from './base.ts';
import { altOf, spread } from './figs.ts';
import { ratioVal, solveProp, whyScale } from './prop.ts';

export const x1 = X(1);
const PEN3: readonly Pen[] = ['a', 'b', 'c'];
/** 整数の比で、区切りが細かすぎないときだけ、1つ分ずつに区切る */
const cutOf = (r: Rat, all: Rat): { cut?: number } => (r.d === 1 && all.d === 1 && all.n <= 40 ? { cut: r.n } : {});
const sumQ = (rs: readonly Rat[]): Rat => rs.reduce((a, b) => qadd(a, b));

/** 1本の帯を、比で分けた図。up は帯の上（全体）、down は1つずつの下の文字 */
export function splitFig(rs: readonly Rat[], names: readonly string[], o: { total: string; stage: 0 | 1; down: readonly string[]; hot?: number; alt?: string }): Scene {
  const all = sumQ(rs);
  /* 小さすぎる部分は、見える幅にする */
  const fs = rs.map((r) => Math.max(num(qdiv(r, all)), 0.04)),
    fsum = fs.reduce((a, b) => a + b);
  const parts: BarPart[] = o.stage ? rs.map((r, i) => ({ n: fs[i] / fsum, pen: PEN3[i], id: `p${i}`, ...cutOf(r, all), ...(o.hot === i ? { hot: true } : {}) })) : [{ n: 1, pen: 'g', id: 'whole' }];
  const down: BarSpan[] = o.stage ? rs.map((_, i) => ({ of: [i, i] as const, v: o.down[i], pen: PEN3[i], id: `d${i}` })) : [];
  const B = bars('s', [{ parts, up: [{ of: [0, parts.length - 1], v: o.total, id: 'all' }], down }], { max: 1, h: 34 });
  /* 名前は、波かっこの文字の下に、そろえて書く */
  const cx = o.stage ? spread(names.map((_, i) => (B.X(i) + B.X(i + 1)) / 2), names.map((n, i) => Math.max(wOf(n, 13.5), wOf(o.down[i], 13.5)) + 2)) : [];
  const ns: El[] = o.stage ? names.map((n, i) => txt(`nm${i}`, at(cx[i], B.h + 8), n, { size: 13.5, bold: true, pen: PEN3[i] })) : [];
  const els = B.els.map((e): El => {
    const m = e.k === 'txt' && /-dd(\d)-t$/.exec(e.id);
    return m && e.k === 'txt' ? { ...e, p: [cx[Number(m[1])], e.p[1]] } : e;
  });
  return sheet(o.alt ?? `全体が ${altOf(o.total)} の帯${o.stage ? `を、${names.map((n, i) => `${n} ${altOf(o.down[i])}`).join('、')} に分けた図` : ''}`, [() => ({ els: [...els, ...ns], h: B.h + 20 })], { min: 124 });
}

/* ==== 2つに分ける ==== */

export const PAIR = {
  bro: { t: '兄と弟', a: '兄', b: '弟' },
  sis: { t: '姉と妹', a: '姉', b: '妹' },
  ab: { t: 'Aさんと Bさん', a: 'Aさん', b: 'Bさん' },
  cls: { t: '1組と2組', a: '1組', b: '2組' },
  mf: { t: '男子と女子', a: '男子', b: '女子' },
  milk: { t: 'コーヒーと牛乳', a: 'コーヒー', b: '牛乳' },
} as const;
export type PairK = keyof typeof PAIR;
const UNITS = [
  { v: 'yen', t: '円', w: 'お金' },
  { v: 'ko', t: '個', w: 'あめ' },
  { v: 'mai', t: '枚', w: '折り紙' },
  { v: 'ml', t: 'mL', w: 'ジュース' },
  { v: 'cm', t: 'cm', w: 'リボン' },
] as const;
type UK = (typeof UNITS)[number]['v'];
/** 2つに分けるときだけ、人数（男子と女子）も入れる。3つに分けるほうは「A・B・C の3人」もあり、「人を人に分ける」ことになるので入れない */
const UNITS2 = [...UNITS, { v: 'nin', t: '人', w: '生徒' }] as const;
type UK2 = (typeof UNITS2)[number]['v'];
const unitOf = (v: UK2): (typeof UNITS2)[number] => UNITS2.find((u) => u.v === v)!;
/** 「兄の分」「男子の人数」「牛乳の量」 */
const partWord = (w: PairK): string => (w === 'mf' ? '人数' : w === 'milk' ? '量' : '分');

interface ShareP {
  T: Rat;
  r: Rat[];
  u: UK2;
  w: PairK;
  /** 小数で書くか（分数で打ったら、分数のまま） */
  dec: boolean;
}
/** 「全体のうちの、比の a つ分」のなぜ */
function whyShare(rs: readonly Rat[], names: readonly string[], T: string): Why {
  const all = sumQ(rs);
  return why(
    'なぜ、比の合計とくらべるの？',
    `全体は、比の数をぜんぶ合わせた ${tsu(all)}分。${names[0]}は、そのうちの ${tsu(rs[0])}分。`,
    [
      { play: [splitFig(rs, names, { total: T, stage: 0, down: [] }), splitFig(rs, names, { total: T, stage: 1, down: rs.map(nd) })], note: `全体を ${tsu(all)}に分けた、${tsu(rs[0])}分が${names[0]}` },
      { lines: ctr(`${names[0]}:"全体"=${nd(rs[0])}:${nd(all)}`), note: `${names[0]}は、全体の $[${nd(rs[0])}/${nd(all)}]$` },
    ],
    `$${nd(rs[0])}:${nd(rs[1])}$ は、${names[0]}と${names[1]}の比。全体との比ではないよ。`,
  );
}
/** 数えられるものが整数にならなかったときの文 */
const notInt = (what: string, unit: string): string => `この数だと、${what}が、整数の${countName(unit)}にならない`;

export const shareW: Word<ShareP> = {
  kind: {
    k: 'share',
    name: '2つに分ける',
    group: '比を使う問題',
    sub: '2000円を 3：2 に分ける など',
    form: '{0} {a} を、{b}で\n{1} : {2} に分ける',
    f: [{ name: '全体の量', ops: '.', size: 'm' }, { name: '前の人の比', keys: ['frac'], ops: './', size: 's' }, { name: '後ろの人の比', keys: ['frac'], ops: './', size: 's' }],
    o: [{ name: '単位', items: UNITS2.map(({ v, t }) => ({ v, t })) }, { name: '分ける相手', items: Object.entries(PAIR).map(([v, p]) => ({ v, t: p.t })) }],
    ex: [vals('share', [2000, 3, 2], ['yen', 'bro']), vals('share', [480, 3, 5], ['ml', 'milk']), vals('share', [180, 5, 4], ['nin', 'mf']), vals('share', [84, 4, 3], ['mai', 'cls'])],
  },
  make: (t) =>
    until(() => {
      const [a, b] = [t.ri(1, 7), t.ri(1, 7)];
      const u = t.pick(UNITS2).v;
      const k = u === 'yen' ? t.ri(2, 12) * 100 : u === 'ml' ? t.ri(4, 30) * 10 : t.ri(4, 20);
      const T = k * (a + b);
      if (a === b || Q(a, b).d !== b || a + b < 4 || T > (u === 'yen' ? 9000 : u === 'ml' ? 1800 : u === 'cm' ? 240 : 150)) return null;
      return vals('share', [T, a, b], [u, u === 'nin' ? 'mf' : t.pick(u === 'ml' ? (['bro', 'sis', 'milk', 'milk'] as const) : (['bro', 'sis', 'ab', 'cls'] as const))]);
    }),
  read: (v) => {
    const p: ShareP = { T: rPos(v.f[0], '全体の量'), r: [rPart(v.f[1], '前の人の比'), rPart(v.f[2], '後ろの人の比')], u: rOpt(v, 0, UNITS2.map((x) => x.v)), w: rOpt(v, 1, Object.keys(PAIR) as PairK[]), dec: !v.f.some((f) => nodesStr(f).includes('[')) };
    /* 「お金を男子と女子に」「生徒を兄と弟に」のような、意味の通らない組み合わせは、直し方を言って断る */
    if ((p.u === 'nin') !== (p.w === 'mf')) throw new UserError(p.u === 'nin' ? '人数を分けるときは、分ける相手を「男子と女子」にしてください' : '「男子と女子」に分けるときは、単位を「人」にしてください');
    if (p.w === 'milk' && p.u !== 'ml') throw new UserError('「コーヒーと牛乳」に分けるときは、単位を「mL」にしてください');
    return p;
  },
  text: ({ T, r, u, w, dec }) => `${td(T)}${unitOf(u).t}を、${PAIR[w].t}で ${plain(nMx(r[0], dec))}：${plain(nMx(r[1], dec))} に分ける`,
  ask: ({ T, r, u, w, dec }) => {
    const R = `$${nMx(r[0], dec)}:${nMx(r[1], dec)}$`;
    if (w === 'mf') return { text: `ある学年の生徒は $${nd(T)}$ 人で、男子と女子の人数の比は ${R} である。男子と女子の人数は、それぞれ何人だろう？` };
    if (w === 'milk') return { text: `コーヒーと牛乳を ${R} の割合で混ぜて、コーヒー牛乳を $${nd(T)}$ mL 作る。コーヒーと牛乳は、それぞれ何 mL いるだろう？` };
    return { text: `$${nd(T)}$ ${sp(unitOf(u).t)}の${unitOf(u).w}を、${PAIR[w].t}で ${R} に分ける。${PAIR[w].t}の分は、それぞれ${nan(unitOf(u).t)}だろう？` };
  },
  start: ({ w }) => `${PAIR[w].t}の${partWord(w)}を、それぞれ求める`,
  fig: true,
  solve(p0) {
    /* 小数・分数の比は、整数の比になおしてから分ける（帯を区切れるように） */
    const whole = p0.r.every((q) => q.d === 1);
    const p = whole ? p0 : { ...p0, r: simplest(p0.r).map((n) => Q(n)) };
    const u = unitOf(p.u).t,
      { a: na, b: nb } = PAIR[p.w],
      names = [na, nb],
      pw = partWord(p.w);
    const T = withU(nd(p.T), u),
      [a, b] = p.r,
      all = qadd(a, b);
    const s = new Story();
    s.draw(splitFig(p.r, names, { total: T, stage: 0, down: [] }), { desc: `全体の $${T}$ を、1本の帯で表す` });
    if (!whole) {
      const [f0, f1] = p0.r.map((q) => nMx(q, p0.dec)),
        k = toIntBy(p0.r, !p0.dec),
        [m0, m1] = p0.r.map((q) => nd(qmul(q, Q(k)))),
        done = m0 === nd(a) && m1 === nd(b);
      s.put(done ? ctr(`${f0}:${f1}=${m0}:${m1}`) : [ctr(`${f0}:${f1}=${m0}:${m1}`), ctr(`${m0}:${m1}=${nd(a)}:${nd(b)}`)], {
        label: '整数の比になおす',
        goal: '小数や分数の比を、整数の比にしておく',
        desc: `両方に $${k}$ をかける${done ? '' : `。そのあと、両方を $${nd(qdiv(Q(Number(m0)), a))}$ でわる`}`,
        quiz: choose(`$${f0}:${f1}$ を、簡単な整数の比になおすと？`, `$${nd(a)}:${nd(b)}$`, [
          [`$${nd(b)}:${nd(a)}$`, '比は、順番も大切。前の数は前のままにしよう'],
          [`$${nd(qadd(a, Q(1)))}:${nd(b)}$`, '両方に、同じ数をかけたかな。もう一度計算しよう'],
          [`$${nd(a)}:${nd(qadd(b, Q(1)))}$`, '両方に、同じ数をかけたかな。もう一度計算しよう'],
        ], undefined, (x, y) => ratioVal(x) === ratioVal(y)),
        why: whyScale(p0.r[0], p0.r[1], k, true, p0.dec),
      });
    }
    s.put(ctr(`#a{${nd(a)}}+#b{${nd(b)}}=${nd(all)}`), {
      label: '全体を、比で表す',
      goal: '全体が、比のいくつ分かを出す',
      desc: `${na}が $${nd(a)}$、${nb}が $${nd(b)}$。だから、全体は $${nd(all)}$ にあたる`,
      fig: splitFig(p.r, names, { total: T, stage: 1, down: p.r.map(nd) }),
      quiz: chooseVal(`$${nd(a)}:${nd(b)}$ に分けるとき、全体はいくつ分？`, `$${nd(all)}$`, [
        [`$${nd(a.n * b.d > b.n * a.d ? a : b)}$`, 'それは、片方だけだね。2つを合わせると？'],
        [`$${nd(qmul(a, b))}$`, 'かけ算ではなく、合わせるので、たし算だよ'],
        [`$2$`, '2つに分けるから 2、ではないよ。比の数を合わせよう'],
      ]),
      why: whyShare(p.r, names, T),
    });
    const P: Prop = [x1, K(p.T), K(a), K(all)];
    const x = rootOf(P)!,
      y = qsub(p.T, x);
    s.let(`${na}の${pw}`, u, {
      fig: splitFig(p.r, names, { total: T, stage: 1, down: [withU('x', u), nd(b)], hot: 0 }),
      desc: `${na}の${pw}は、帯の#a{青い所}。全体の ${tsu(all)}のうちの ${tsu(a)}分`,
      ng: [['全体の量', `全体は $${T}$ と、もう分かっているよ`], ['比の合計', `比の合計は $${nd(all)}$ と、もう分かっているよ`]],
    });
    s.equate(ctr(propMx(P, ['a', null, 'a', null])), {
      label: '比例式をつくる',
      goal: `「${na}：全体」の比を2つ作って、＝ でむすぶ`,
      same: `${na}と全体の比`,
      desc: `どちらの比も「#a{${na}}：全体」の順にそろえる`,
      quiz: askProp(`「${na}：全体」の比で、比例式を作ると？`, P, [
        [[x1, K(p.T), K(a), K(b)], `$${nd(p.T)}$ は全体の量。$${nd(b)}$ は${nb}だけの比だから、そろっていないよ`],
        [[x1, K(p.T), K(b), K(all)], `それは「${nb}：全体」の比だね。$x$ は${na}の${pw}だよ`],
        [[x1, K(p.T), K(all), K(a)], '右の比の順が逆だよ。左と同じ順にそろえよう'],
      ]),
      why: why('部分と部分の比では、だめなの？', `$${nd(a)}:${nd(b)}$ は「${na}：${nb}」の比。左の比が「${na}：全体」なら、右も「${na}：全体」にする。`, [{ lines: ctr(propMx(P, ['a', null, 'a', null])), note: `$${nd(p.T)}$ と $${nd(all)}$ は、どちらも**全体**` }, { lines: ctr(propMx([x1, K(p.T), K(a), K(b)], ['a', null, 'a', 'b'])), note: `これはまちがい。$${nd(p.T)}$ は全体なのに、$${nd(b)}$ は${nb}だけ` }]),
    });
    solveProp(s.b, P, {
      fold: true,
      ng: () => [[`$x=${nd(qdiv(p.T, all))}$`, `それは、比の1つ分。${na}は ${tsu(a)}分だよ`], [`$x=${nd(y)}$`, `それは${nb}の${pw}になっているよ`]],
    });
    const done = splitFig(p.r, names, { total: T, stage: 1, down: [withU(nd(x), u), withU(nd(y), u)] });
    s.put(eqL(`"${nb}の${pw}"`, `${nd(p.T)}-${nd(x)}=${nd(y)}`), {
      label: `${nb}の${pw}を求める`,
      goal: `全体から${na}の${pw}をひいて、残りを出す`,
      desc: `全体の $${nd(p.T)}$ から、${na}の $${nd(x)}$ をひく`,
      fresh: true,
      fig: done,
    });
    const one = qdiv(p.T, all);
    if (isCount(u) && (x.d !== 1 || y.d !== 1)) return s.none(notInt(`${na}と${nb}の${pw}`, u), { label: 'ぴったり分けられない', goal: '求めた数が、問題に合うか確かめる', desc: `${na}の${pw}が $${nd(x)}$ ${u}になってしまう。1${u}より小さく分けることはできない`, check: `全体の量が $${nd(all)}$ でわり切れる数なら、ぴったり分けられる` });
    s.answer(`${na} **${bd(x)} ${u}**${about(x, u)}、${nb} **${bd(y)} ${u}**${about(y, u)}`, { desc: `合わせると $${nd(x)}+${nd(y)}=${nd(p.T)}$ で、全体になる` });
    return s.done({ check: `比の1つ分は $${nd(p.T)}÷${nd(all)}=${nd(one)}$。${na}は $${nd(one)}×${nd(a)}=${nd(x)}$、${nb}は $${nd(one)}×${nd(b)}=${nd(y)}$ で、同じ答え！` });
  },
};

/* ==== 3つに分ける ==== */

const TRIO = {
  abc: { t: 'A・B・C の3人', n: ['Aさん', 'Bさん', 'Cさん'] },
  cls: { t: '1組・2組・3組', n: ['1組', '2組', '3組'] },
  box: { t: '大・中・小の箱', n: ['大', '中', '小'] },
} as const;
interface Share3P {
  T: Rat;
  r: Rat[];
  u: UK;
  w: keyof typeof TRIO;
}
export const share3W: Word<Share3P> = {
  kind: {
    k: 'share3',
    name: '3つに分ける',
    group: '比を使う問題',
    sub: '2：3：4 のような、3つの比',
    form: '{0} {a} を、{b}に\n{1} : {2} : {3} に分ける',
    f: [{ name: '全体の量', ops: '.', size: 'm' }, ...['1つめの比', '2つめの比', '3つめの比'].map((name) => ({ name, ops: '.', size: 's' as const }))],
    o: [{ name: '単位', items: UNITS.map(({ v, t }) => ({ v, t })) }, { name: '分ける相手', items: Object.entries(TRIO).map(([v, p]) => ({ v, t: p.t })) }],
    ex: [vals('share3', [180, 2, 3, 4], ['mai', 'cls']), vals('share3', [3600, 3, 2, 1], ['yen', 'abc']), vals('share3', [120, 5, 4, 3], ['ko', 'box'])],
  },
  make: (t) =>
    until(() => {
      const w = t.pick(Object.keys(TRIO) as (keyof typeof TRIO)[]);
      let r = t.sample([1, 2, 3, 4, 5, 6], 3);
      if (w === 'box') r = r.sort((a, b) => b - a);
      if (simplest(r.map((x) => Q(x)))[0] !== r[0]) return null;
      const u = t.pick(UNITS).v,
        k = u === 'yen' ? t.ri(1, 6) * 100 : u === 'ml' ? t.ri(3, 12) * 10 : t.ri(3, 15);
      const T = k * (r[0] + r[1] + r[2]);
      return T > (u === 'yen' ? 6000 : u === 'ml' ? 1500 : 200) ? null : vals('share3', [T, ...r], [u, w]);
    }),
  read: (v) => ({ T: rPos(v.f[0], '全体の量'), r: ['1つめの比', '2つめの比', '3つめの比'].map((n, i) => rPart(v.f[i + 1], n)), u: rOpt(v, 0, UNITS.map((x) => x.v)), w: rOpt(v, 1, Object.keys(TRIO) as (keyof typeof TRIO)[]) }),
  text: ({ T, r, u }) => `${td(T)}${unitOf(u).t}を ${r.map(td).join('：')} に分ける`,
  ask: ({ T, r, u, w }) => ({ text: `$${nd(T)}$ ${sp(unitOf(u).t)}の${unitOf(u).w}を、${TRIO[w].t}に $${r.map(nd).join(':')}$ の割合で分ける。それぞれ${nan(unitOf(u).t)}になるだろう？` }),
  start: () => '3つの分を、それぞれ求める',
  fig: true,
  solve(p) {
    const u = unitOf(p.u).t,
      names = TRIO[p.w].n,
      T = withU(nd(p.T), u),
      all = sumQ(p.r),
      one = qdiv(p.T, all);
    const v = p.r.map((r) => qmul(r, one));
    const s = new Story();
    const F = (stage: 0 | 1, down: string[] = [], total = T): Scene => splitFig(p.r, names, { total, stage, down });
    s.draw(F(0), { desc: `全体の $${T}$ を、1本の帯で表す` });
    s.put(ctr(`${p.r.map((r, i) => `#${PEN3[i]}{${nd(r)}}`).join('+')}=${nd(all)}`), {
      label: '全体を、比で表す',
      goal: '全体が、比のいくつ分かを出す',
      desc: `3つの比の数を合わせると $${nd(all)}$。全体は ${tsu(all)}分`,
      fig: F(1, p.r.map(nd)),
      quiz: chooseVal('全体は、比でいうといくつ分？', `$${nd(all)}$`, [
        [`$${nd(qadd(p.r[0], p.r[1]))}$`, '3つめの分を、わすれているよ'],
        ['$3$', '3つに分けるから 3、ではないよ。比の数を合わせよう'],
        [`$${nd(qmul(qmul(p.r[0], p.r[1]), p.r[2]))}$`, 'かけ算ではなく、合わせるので、たし算だよ'],
      ]),
      why: whyShare(p.r, names, T),
    });
    s.put(eqL('"1つ分"', `${nd(p.T)}÷${nd(all)}=#e{${nd(one)}}`), {
      label: '比の1つ分を求める',
      goal: '帯の1区切りが、どれだけの量かを出す',
      desc: `全体の $${T}$ を $${nd(all)}$ 等分すると、1つ分は $${withU(nd(one), u)}$`,
      fresh: true,
      fig: F(1, p.r.map((r) => `${nd(r)}×${nd(one)}`)),
      quiz: chooseVal('比の1つ分は、どうやって求める？', `$${nd(p.T)}÷${nd(all)}$`, [
        [`$${nd(p.T)}÷3$`, '3つの分は、同じ大きさではないよ。区切りは、いくつあるかな'],
        [`$${nd(p.T)}÷${nd(p.r[0])}$`, `$${nd(p.r[0])}$ は、${names[0]}だけの比。全体でくらべよう`],
        [`$${nd(all)}÷${nd(p.T)}$`, 'わる順番が逆だよ。全体の量を、等しく分けよう'],
      ]),
      why: why('なぜ、1つ分を出すの？', '帯の区切りは、どれも**同じ大きさ**。1つ分が分かれば、何つ分でも、かけ算で出せる。', [{ fig: F(1, p.r.map(nd)), note: `区切りは、ぜんぶで ${tsu(all)}` }, { text: `これは、比例式 $x:${nd(p.T)}=1:${nd(all)}$ を解くのと同じこと。` }]),
    });
    s.b.group({
      label: 'それぞれの分を求める',
      goal: '1つ分に、比の数をかける',
      desc: `${names.map((n, i) => `${n}は $${nd(v[i])}$`).join('、')}`,
      quiz: chooseVal(`${names[0]}の分は、どの式？`, `$${nd(one)}×${nd(p.r[0])}$`, [
        [`$${nd(one)}×${nd(p.r[1])}$`, `$${nd(p.r[1])}$ は、${names[1]}の比だよ`],
        [`$${nd(one)}×${nd(all)}$`, 'それだと、全体にもどってしまうよ'],
        [`$${nd(one)}+${nd(p.r[0])}$`, '同じ大きさのものが、いくつ分あるかだから、かけ算だよ'],
      ]),
    });
    names.forEach((n, i) => {
      s.b.step(eqL(`"${n}"`, `#e{${nd(one)}}×#${PEN3[i]}{${nd(p.r[i])}}=${nd(v[i])}`), {
        label: `${n}の分`,
        desc: `${n}は、1つ分の $${nd(p.r[i])}$ 倍`,
        fresh: true,
        fig: F(1, p.r.map((r, j) => (j <= i ? withU(nd(v[j]), u) : `${nd(r)}×${nd(one)}`))),
        ...(i === 0 ? { why: why('比の数をかけるのは、なぜ？', `${n}の帯には、区切りが ${tsu(p.r[0])}ある。1つ分の $${nd(p.r[0])}$ 倍が、${n}の分。`, [{ fig: F(1, [`${nd(p.r[0])}×${nd(one)}`, nd(p.r[1]), nd(p.r[2])]) }]) } : {}),
      });
    });
    if (isCount(u) && v.some((x) => x.d !== 1)) return s.none(notInt('それぞれの分', u), { label: 'ぴったり分けられない', goal: '求めた数が、問題に合うか確かめる', desc: `1つ分が $${nd(one)}$ ${u}になってしまう。1${u}より小さく分けることはできない`, check: `全体の量が $${nd(all)}$ でわり切れる数なら、ぴったり分けられる` });
    s.answer(names.map((n, i) => `${n} **${bd(v[i])} ${u}**`).join('、'), { desc: `分ける順に、比は $${p.r.map(nd).join(':')}$` });
    return s.done({ check: `合わせると、$${v.map(nd).join('+')}=${nd(sumQ(v))}$。全体の $${T}$ にもどる！` });
  },
};

/* ==== 2つの量の組（全体を求める・差から求める・比が変わる） ==== */

export const SET = {
  money: { t: '兄と弟のお金（円）', a: '兄', b: '弟', u: '円', q: '兄と弟の、持っているお金', na: '兄のお金', nb: '弟のお金' },
  ball: { t: '赤と白の玉（個）', a: '赤い玉', b: '白い玉', u: '個', q: '赤い玉と白い玉の、個数', na: '赤い玉の数', nb: '白い玉の数' },
  ppl: { t: '大人と子ども（人）', a: '大人', b: '子ども', u: '人', q: '大人と子どもの、人数', na: '大人の人数', nb: '子どもの人数' },
  tape: { t: '赤と白のテープ（cm）', a: '赤いテープ', b: '白いテープ', u: 'cm', q: '赤いテープと白いテープの、長さ', na: '赤いテープの長さ', nb: '白いテープの長さ' },
} as const;
export type SetK = keyof typeof SET;
const setItems = Object.entries(SET).map(([v, s]) => ({ v, t: s.t }));
const setKeys = Object.keys(SET) as SetK[];
const scaleOf = (t: Tools, k: SetK): number => (k === 'money' ? t.ri(2, 9) * 100 : t.ri(3, 15));

interface TotP {
  r: [Rat, Rat];
  c: Rat;
  given: 'a' | 'b';
  k: SetK;
}
export const totW: Word<TotP> = {
  kind: {
    k: 'tot',
    name: '全体を求める',
    group: '比を使う問題',
    sub: '1つの量と比から、合計を出す',
    form: '{a}の\n比が {0} : {1}、\n{b}が {2}。\n合わせていくつ？',
    f: [{ name: '前の比', ops: '.', size: 's' }, { name: '後ろの比', ops: '.', size: 's' }, { name: '分かっている量', ops: '.', size: 's' }],
    o: [{ name: 'くらべるもの', items: setItems }, { name: '分かっているほう', items: [{ v: 'a', t: '前のほう' }, { v: 'b', t: '後ろのほう' }] }],
    ex: [vals('tot', [5, 3, 40], ['ball', 'a']), vals('tot', [2, 7, 21], ['ppl', 'b']), vals('tot', [4, 3, 1200], ['money', 'b'])],
    note: '「前のほう」は、先に書いてあるほう（兄と弟なら、兄）',
  },
  make: (t) =>
    until(() => {
      const [a, b] = [t.ri(1, 9), t.ri(1, 9)],
        k = t.pick(setKeys),
        g = t.pick(['a', 'b'] as const);
      if (a === b || Q(a, b).d !== b || a + b > 12) return null;
      const c = scaleOf(t, k) * (g === 'a' ? a : b);
      return c > (k === 'money' ? 4000 : 120) ? null : vals('tot', [a, b, c], [k, g]);
    }),
  read: (v) => ({ r: [rPart(v.f[0], '前の比'), rPart(v.f[1], '後ろの比')], c: rPos(v.f[2], '分かっている量'), k: rOpt(v, 0, setKeys), given: rOpt(v, 1, ['a', 'b']) }),
  text: ({ r, c, k, given }) => `${SET[k].a}と${SET[k].b}が ${td(r[0])}：${td(r[1])}、${given === 'a' ? SET[k].a : SET[k].b}が ${td(c)} ${SET[k].u}`,
  ask: ({ r, c, k, given }) => ({ text: `${SET[k].q}の比は $${nd(r[0])}:${nd(r[1])}$ で、${given === 'a' ? SET[k].na : SET[k].nb}は $${nd(c)}$ ${SET[k].u}。合わせると、${nan(SET[k].u)}だろう？` }),
  start: () => '合わせた量を求める',
  fig: true,
  solve(p) {
    const S = SET[p.k],
      names = [S.a, S.b],
      g = p.given === 'a' ? 0 : 1,
      gn = names[g],
      all = qadd(...p.r),
      C = withU(nd(p.c), S.u);
    const F = (total: string, d: (i: number) => string, hot?: number): Scene => splitFig(p.r, names, { total, stage: 1, down: [d(0), d(1)], ...(hot !== undefined ? { hot } : {}) });
    const s = new Story();
    s.draw(F('？', (i) => (i === g ? C : nd(p.r[i]))), { desc: `比は $${nd(p.r[0])}:${nd(p.r[1])}$。${gn}が $${C}$ と分かっている` });
    const X0 = withU('x', S.u);
    s.let('合わせた量', S.u, {
      fig: F(X0, (i) => (i === g ? C : nd(p.r[i]))),
      desc: '求めるのは、帯の全体の長さ',
      ng: [[`${g ? S.na : S.nb}`, 'それでも解けるけれど、きかれている「合わせた量」を $x$ にすると早いよ'], [g ? S.nb : S.na, `それは $${C}$ と、もう分かっているよ`]],
      why: why('もう片方を先に出しても、いいの？', 'もちろんよい。けれど、**全体との比**を使えば、1回で合わせた量が出せる。', [{ text: `合わせた量は、比でいうと $${nd(p.r[0])}+${nd(p.r[1])}=${nd(all)}$ にあたる。` }]),
    });
    const P: Prop = [K(p.c), x1, K(p.r[g]), K(all)];
    const x = rootOf(P)!;
    const pg = g ? 'b' : 'a';
    s.equate(ctr(propMx(P, [pg, null, pg, null])), {
      label: '比例式をつくる',
      goal: '「部分：全体」の比を2つ作って、＝ でむすぶ',
      same: '部分と全体の比',
      desc: `どちらも「${gn}：全体」の順。全体の比は $${nd(p.r[0])}+${nd(p.r[1])}=${nd(all)}$`,
      quiz: askProp(`「${gn}：全体」の比で、比例式を作ると？`, P, [
        [[K(p.c), x1, K(p.r[g]), K(p.r[1 - g])], `それだと、$x$ は${names[1 - g]}の量になるよ。全体の比は、いくつかな`],
        [[K(p.c), x1, K(p.r[1 - g]), K(all)], `$${C}$ は${gn}の量。右の比も、${gn}の数を前にしよう`],
        [[K(p.c), x1, K(all), K(p.r[g])], '右の比の順が逆だよ。左と同じ順にそろえよう'],
      ]),
      why: why('全体の比は、どうやって出すの？', `比の数を、ぜんぶ合わせる。全体は ${tsu(all)}分。`, [{ fig: F(X0, (i) => nd(p.r[i])), note: `${gn}は、${tsu(all)}のうちの ${tsu(p.r[g])}分` }], `$${nd(p.r[0])}:${nd(p.r[1])}$ は、部分と部分の比。全体との比とまぜないようにしよう。`),
    });
    const o = qsub(x, p.c);
    solveProp(s.b, P, { fold: true, ng: () => [[`$x=${nd(o)}$`, `それは${names[1 - g]}の量。合わせた量をきかれているよ`]] });
    if (isCount(S.u) && (x.d !== 1 || p.c.d !== 1)) return s.none(notInt('合わせた量', S.u), { label: '問題に合わない', goal: '求めた数が、問題に合うか確かめる', desc: `$x=${nd(x)}$ になるけれど、${S.u}で数えるものは、整数でないとおかしい`, check: `${gn}の量が $${nd(p.r[g])}$ でわり切れる数なら、うまくいく` });
    s.answer(`合わせて **${bd(x)} ${S.u}**${about(x, S.u)}`, { desc: '$x$ は、合わせた量', fig: F(withU(nd(x), S.u), (i) => withU(nd(i === g ? p.c : o), S.u)) });
    return s.done({ check: `${names[1 - g]}は $${nd(x)}-${nd(p.c)}=${nd(o)}$。$${g ? `${nd(o)}:${nd(p.c)}` : `${nd(p.c)}:${nd(o)}`}$ を簡単にすると $${simplest(p.r).join(':')}$ で、はじめの比と合う！` });
  },
};

interface DiffP {
  r: [Rat, Rat];
  d: Rat;
  k: SetK;
}
/** 2段の帯。上が前の量、下が後ろの量。差の所を、点線で見せる */
function diffFig(p: DiffP, o: { v: [string, string]; d: string; diff?: string }): Scene {
  const S = SET[p.k],
    [a, b] = p.r,
    all = qadd(a, b);
  const big = num(a) > num(b) ? 0 : 1;
  const m = Math.max(num(a), num(b));
  const row = (i: number): { name: string; pen: Pen; parts: BarPart[]; up?: BarSpan[]; down?: BarSpan[] } => {
    const r = p.r[i];
    const parts: BarPart[] = [{ n: num(r) / m, pen: PEN3[i], id: `r${i}`, ...cutOf(r, all) }];
    if (i !== big) parts.push({ n: 1 - num(r) / m, pen: 'e', dash: true, id: 'gap', v: o.d });
    const span: BarSpan[] = [{ of: [0, 0], v: o.v[i], pen: PEN3[i], id: 'v' }];
    return { name: S[i ? 'b' : 'a'].replace(/い(玉|テープ)/, '$1'), pen: PEN3[i], parts, ...(i ? { down: span } : { up: span }) };
  };
  const B = bars('d', [row(0), row(1)], { max: 1, h: 32, gap: 10 });
  return sheet(`${S.a} ${altOf(o.v[0])} と、${S.b} ${altOf(o.v[1])} の帯。差は ${altOf(o.d)}`, [() => B], { min: 134 });
}
export const diffW: Word<DiffP> = {
  kind: {
    k: 'diff',
    name: '差から求める',
    group: '比を使う問題',
    sub: '比と、2つの量の差から',
    form: '{a}の\n比が {0} : {1}、差が {2}。\nそれぞれの量は？',
    f: [{ name: '前の比', ops: '.', size: 's' }, { name: '後ろの比', ops: '.', size: 's' }, { name: '差', ops: '.', size: 's' }],
    o: [{ name: 'くらべるもの', items: setItems }],
    ex: [vals('diff', [5, 3, 600], ['money']), vals('diff', [4, 7, 24], ['ball']), vals('diff', [9, 4, 30], ['tape'])],
  },
  make: (t) =>
    until(() => {
      const [a, b] = [t.ri(1, 9), t.ri(1, 9)],
        k = t.pick(setKeys);
      if (Math.abs(a - b) < 2 || Q(a, b).d !== b) return null;
      const d = scaleOf(t, k) * Math.abs(a - b);
      return (d / Math.abs(a - b)) * Math.max(a, b) > (k === 'money' ? 5000 : 130) ? null : vals('diff', [a, b, d], [k]);
    }),
  read(v) {
    const p: DiffP = { r: [rPart(v.f[0], '前の比'), rPart(v.f[1], '後ろの比')], d: rPos(v.f[2], '差'), k: rOpt(v, 0, setKeys) };
    if (qeq(...p.r)) throw new UserError('比の2つの数が同じだと、差は 0 になります。ちがう数にしてください');
    return p;
  },
  text: ({ r, d, k }) => `${SET[k].a}と${SET[k].b}が ${td(r[0])}：${td(r[1])}、差が ${td(d)} ${SET[k].u}`,
  ask: ({ r, d, k }) => ({ text: `${SET[k].q}の比は $${nd(r[0])}:${nd(r[1])}$ で、差は $${nd(d)}$ ${sp(SET[k].u)}ある。${SET[k].na}と${SET[k].nb}を、それぞれ求めよう。` }),
  start: ({ k }) => `${SET[k].a}と${SET[k].b}の量を、それぞれ求める`,
  fig: true,
  solve(p) {
    const S = SET[p.k],
      names = [S.a, S.b],
      full = [S.na, S.nb];
    const g = num(p.r[0]) > num(p.r[1]) ? 0 : 1,
      l = 1 - g,
      R = p.r[g],
      r = p.r[l],
      dr = qsub(R, r),
      D = withU(nd(p.d), S.u);
    const V = (f: (i: number) => string): [string, string] => [f(0), f(1)];
    const s = new Story();
    s.draw(diffFig(p, { v: V((i) => nd(p.r[i])), d: D }), { desc: `長いほうが${names[g]}。赤い点線の所が、差の $${D}$` });
    s.put(ctr(`${nd(R)}-${nd(r)}=#e{${nd(dr)}}`), {
      label: '差を、比で表す',
      goal: '差が、比でいうといくつ分かを出す',
      desc: `${names[g]}が $${nd(R)}$、${names[l]}が $${nd(r)}$。差は、比の ${tsu(dr)}分`,
      fig: diffFig(p, { v: V((i) => nd(p.r[i])), d: `"比で "${nd(dr)}` }),
      quiz: chooseVal('差は、比でいうといくつ分？', `$${nd(dr)}$`, [
        [`$${nd(qadd(R, r))}$`, 'それは、合わせた量の比。差だから、ひき算だよ'],
        [`$${nd(R)}$`, `それは${names[g]}の比だよ。2つの帯の、ちがいの所を見よう`],
        [`$${nd(r)}$`, `それは${names[l]}の比だよ。2つの帯の、ちがいの所を見よう`],
      ]),
      why: why('差も、比で表せるの？', '2つの帯は、**同じ大きさの区切り**でできている。だから、差も「区切りいくつ分」で言える。', [{ fig: diffFig(p, { v: V((i) => nd(p.r[i])), d: `${nd(R)}-${nd(r)}` }), note: `${names[g]}の ${tsu(R)}から、${names[l]}の ${tsu(r)}をひく` }]),
    });
    const P: Prop = [x1, K(p.d), K(R), K(dr)];
    const x = rootOf(P)!,
      y = qsub(x, p.d);
    const pg = PEN3[g];
    s.let(full[g], S.u, {
      fig: diffFig(p, { v: V((i) => (i === g ? withU('x', S.u) : nd(r))), d: D }),
      desc: `差は $${D}$、比では ${tsu(dr)}分。${names[g]}は、比で ${tsu(R)}分`,
      ng: [['2つの量の差', `差は $${D}$ と、もう分かっているよ`], ['合わせた量', 'きかれているのは、それぞれの量だよ']],
    });
    s.equate(ctr(propMx(P, [pg, 'e', pg, 'e'])), {
      label: '比例式をつくる',
      goal: `「${names[g]}：差」の比を2つ作って、＝ でむすぶ`,
      same: `${names[g]}と差の比`,
      desc: `どちらの比も「#${pg}{${names[g]}}：#e{差}」の順にそろえる`,
      quiz: askProp(`「${names[g]}：差」の比で、比例式を作ると？`, P, [
        [[x1, K(p.d), K(R), K(r)], `$${nd(p.d)}$ は差の量。$${nd(r)}$ は${names[l]}の比だから、そろっていないよ`],
        [[x1, K(p.d), K(R), K(qadd(R, r))], `$${nd(p.d)}$ は差の量。合わせた量ではないよ`],
        [[x1, K(p.d), K(dr), K(R)], '右の比の順が逆だよ。左と同じ順にそろえよう'],
      ]),
      why: why('なぜ、差との比を使うの？', '分かっている量は**差**だけ。だから、差をふくむ比を作ると、$x$ が求められる。', [{ lines: ctr(propMx(P, [pg, 'e', pg, 'e'])), note: `$${nd(p.d)}$ と $${nd(dr)}$ は、どちらも差` }]),
    });
    solveProp(s.b, P, { fold: true, ng: () => [[`$x=${nd(qdiv(p.d, dr))}$`, `それは、比の1つ分。${names[g]}は ${tsu(R)}分だよ`], [`$x=${nd(y)}$`, `それは${full[l]}だよ`]] });
    const vals2 = V((i) => withU(nd(i === g ? x : y), S.u));
    s.put(eqL(`"${full[l]}"`, `${nd(x)}-${nd(p.d)}=${nd(y)}`), {
      label: 'もう1つの量を求める',
      goal: '多いほうから、差をひく',
      desc: `${names[l]}は、${names[g]}より $${D}$ ${S.u === 'cm' ? '短い' : '少ない'}`,
      fresh: true,
      fig: diffFig(p, { v: vals2, d: D }),
    });
    if (isCount(S.u) && (x.d !== 1 || y.d !== 1)) return s.none(notInt('それぞれの量', S.u), { label: '問題に合わない', goal: '求めた数が、問題に合うか確かめる', desc: `$x=${nd(x)}$ になるけれど、${S.u}で数えるものは、整数でないとおかしい`, check: `差が $${nd(dr)}$ でわり切れる数なら、うまくいく` });
    const [va, vb] = g ? [y, x] : [x, y];
    s.answer(`${S.a} **${bd(va)} ${S.u}**${about(va, S.u)}、${S.b} **${bd(vb)} ${S.u}**${about(vb, S.u)}`, { desc: `差は $${nd(x)}-${nd(y)}=${nd(p.d)}$` });
    return s.done({ check: `$${nd(va)}:${nd(vb)}$ を簡単にすると $${simplest(p.r).join(':')}$ で、はじめの比と合う！` });
  },
};

/* ==== 長方形のまわりの長さ ==== */

interface RectP {
  L: Rat;
  r: [Rat, Rat];
}
/** 長方形。half なら、たて1本とよこ1本（まわりの半分）を目立たせる */
function rectFig(p: RectP, t: { a: string; b: string; mid?: string }, half: boolean): Scene {
  const k = Math.max(0.35, Math.min(1.7, num(qdiv(p.r[0], p.r[1]))));
  const h = Math.min(92, 150 * k),
    w = h / k;
  const x0 = (PW - w) / 2,
    y0 = 14 + (92 - h) / 2;
  const els: El[] = [boxAt('re', x0, y0, w, h, { pen: 'g', fill: 0.07, w: 1.8 })];
  els.push({ k: 'seg', id: 'sa', a: at(x0, y0), b: at(x0, y0 + h), pen: 'a', w: half ? 5 : 3 }, { k: 'seg', id: 'sb', a: at(x0, y0 + h), b: at(x0 + w, y0 + h), pen: 'b', w: half ? 5 : 3 });
  els.push(txt('ta', at(x0 - 10, y0 + h / 2), t.a, { size: 15, pen: 'a', anchor: 'r', bold: true }), txt('tb', at(x0 + w / 2, y0 + h + 17), t.b, { size: 15, pen: 'b', bold: true }));
  if (t.mid) els.push(w < 116 ? txt('tm', at(x0 + w + 10, y0 + h / 2), t.mid, { size: 13, anchor: 'l' }) : txt('tm', at(x0 + w / 2, y0 + h / 2), t.mid, { size: 13 }));
  return sheet(`たて ${altOf(t.a)}、よこ ${altOf(t.b)} の長方形。まわりの長さは ${td(p.L)} cm`, [() => ({ els, h: 136 })]);
}
export const rectW: Word<RectP> = {
  kind: {
    k: 'rect',
    name: '長方形のたてとよこ',
    group: '比が変わる・つなぐ問題',
    sub: 'まわりの長さと、辺の比から',
    form: 'まわりの長さが {0} cm の長方形。\nたて : よこ = {1} : {2}',
    f: [{ name: 'まわりの長さ', ops: '.', size: 's' }, { name: 'たての比', ops: '.', size: 's' }, { name: 'よこの比', ops: '.', size: 's' }],
    ex: [vals('rect', [40, 2, 3]), vals('rect', [72, 5, 4]), vals('rect', [35, 3, 4])],
  },
  make: (t) =>
    until(() => {
      const [a, b] = [t.ri(1, 7), t.ri(1, 7)],
        k = t.ri(2, 12);
      if (a === b || Q(a, b).d !== b || a / b > 2.2 || b / a > 3.2) return null;
      const L = 2 * k * (a + b);
      return L > 150 ? null : vals('rect', [L, a, b]);
    }),
  read: (v) => ({ L: rPos(v.f[0], 'まわりの長さ', 1e6), r: [rPart(v.f[1], 'たての比'), rPart(v.f[2], 'よこの比')] }),
  text: ({ L, r }) => `まわりが ${td(L)} cm、たて：よこ＝${td(r[0])}：${td(r[1])} の長方形`,
  ask: ({ L, r }) => ({ text: `まわりの長さが $${nd(L)}$ cm の長方形がある。たてとよこの長さの比は $${nd(r[0])}:${nd(r[1])}$ である。たてとよこの長さを、それぞれ求めよう。` }),
  start: () => 'たてとよこの長さを、それぞれ求める',
  fig: true,
  solve(p) {
    const [a, b] = p.r,
      all = qadd(a, b),
      H = qdiv(p.L, Q(2)),
      ra = `"比 "${nd(a)}`,
      rb = `"比 "${nd(b)}`,
      c = (q: Rat): string => `${nd(q)}'cm'`;
    const s = new Story();
    const around = `"まわり "${c(p.L)}`;
    s.draw(rectFig(p, { a: ra, b: rb, mid: around }, false), { desc: `まわりの長さ $${c(p.L)}$ は、たて2本とよこ2本を合わせたもの` });
    s.put(eqL('"たて"+"よこ"', `${nd(p.L)}÷2=${nd(H)}`), {
      label: 'たて＋よこ を求める',
      goal: 'まわりの長さから、辺1本ずつの合計を出す',
      desc: `まわりの長さの半分が、たて1本とよこ1本を合わせた長さ`,
      fresh: true,
      fig: rectFig(p, { a: ra, b: rb, mid: `"合わせて "${c(H)}` }, true),
      quiz: chooseVal('たて1本とよこ1本を合わせると、何 cm？', `$${c(H)}$`, [
        [`$${c(p.L)}$`, 'それは、4本の辺をぜんぶ合わせた長さだよ'],
        [`$${c(qdiv(p.L, Q(4)))}$`, 'たてとよこは長さがちがうから、4でわっても出ないよ'],
        [`$${c(qmul(p.L, Q(2)))}$`, '2倍ではなく、半分になるよ。長方形には、同じ辺が何本ずつあるかな'],
      ]),
      why: why('なぜ、2でわるの？', '長方形には、たてが2本、よこが2本ある。半分にすると、**たて1本＋よこ1本**になる。', [{ play: [rectFig(p, { a: ra, b: rb, mid: around }, false), rectFig(p, { a: ra, b: rb, mid: `"合わせて "${c(H)}` }, true)], note: '太い2本で、まわりの半分' }], 'まわりの長さを、そのまま比で分けないように。'),
    });
    const P: Prop = [x1, K(H), K(a), K(all)];
    const x = rootOf(P)!,
      y = qsub(H, x);
    s.let('たての長さ', 'cm', {
      fig: rectFig(p, { a: "x'cm'", b: rb, mid: `"合わせて "${c(H)}` }, true),
      desc: `たてとよこを合わせると、比では $${nd(a)}+${nd(b)}$ で、${tsu(all)}分`,
      ng: [['まわりの長さ', `まわりの長さは $${c(p.L)}$ と、もう分かっているよ`], ['長方形の面積', 'きかれているのは、辺の長さだよ']],
    });
    s.equate(ctr(propMx(P, ['a', null, 'a', null])), {
      label: '比例式をつくる',
      goal: '「たて：たて＋よこ」の比を2つ作って、むすぶ',
      same: 'たてと、合わせた長さの比',
      desc: 'どちらの比も「#a{たて}：合わせた長さ」の順にそろえる',
      quiz: askProp('「たて：合わせた長さ」の比で、比例式を作ると？', P, [
        [[x1, K(p.L), K(a), K(all)], `$${nd(p.L)}$ は、たて2本とよこ2本の長さだよ。1本ずつなら？`],
        [[x1, K(H), K(a), K(b)], `$${nd(H)}$ は、合わせた長さ。$${nd(b)}$ は、よこだけの比だよ`],
        [[x1, K(H), K(b), K(all)], '$x$ は、たての長さ。右の比も、たての数を前にしよう'],
      ]),
      why: why('「合わせた長さ」とくらべるのは、なぜ？', '分かっている長さは、たてとよこを**合わせた**長さ。比も、合わせた数にそろえる。', [{ lines: ctr(propMx(P, ['a', null, 'a', null])), note: `$${nd(H)}$ と $${nd(all)}$ は、どちらも「合わせた」数` }]),
    });
    solveProp(s.b, P, { fold: true, ng: () => [[`$x=${nd(y)}$`, 'それは、よこの長さだよ']] });
    s.put(eqL('"よこ"', `${nd(H)}-${nd(x)}=${nd(y)}`), { label: 'よこの長さを求める', goal: '合わせた長さから、たてをひく', desc: `$${c(H)}$ から、たての $${c(x)}$ をひく`, fresh: true, fig: rectFig(p, { a: c(x), b: c(y) }, false) });
    s.answer(`たて **${bd(x)} cm**${about(x, 'cm')}、よこ **${bd(y)} cm**${about(y, 'cm')}`, { desc: `比は $${nd(a)}:${nd(b)}$ になっている` });
    return s.done({ check: `まわりの長さは $(${nd(x)}+${nd(y)})×2=${nd(p.L)}$（cm）。$${nd(x)}:${nd(y)}$ を簡単にすると $${simplest(p.r).join(':')}$ で、問題と合う！` });
  },
};
