/* おうぎ形の問題（順に求める）：円の何分のいくつ、弧の長さ・面積・周の長さ、同じ円での比例。 */
import { Q, qdiv, qeq, qmul, qsub, type Rat } from '../../core/rational.ts';
import { polar, type P2 } from '../../figure/geom.ts';
import { arc, circ, dotp, seg, txt, type El, type Scene } from '../../figure/scene.ts';
import { steps, why, type Builder, tsu } from '../../kit/build.ts';
import { eq } from '../../kit/line.ts';
import type { Why } from '../../kit/theme.ts';
import { rInt, vals } from '../../kit/vals.ts';
import { qnum } from '../../math/num.ts';
import { about, add2, ask, CM, CM2, dbl, decOf, Fm, frMx, half, LEN, mulRows, no, PI, qpMx, qp, R360, rDeg, rLen, rOpt, rAmt, sq, type Def, type Fac } from './base.ts';
import { flat, pic, sec, W, type SecO } from './figs.ts';
import { whyArc, whyKeep, whyPer, whyPi, whyRatio, whySec, whyShare } from './whys.ts';

/** 円を等しく分ける線を引けるときの、分ける数 */
const partsOf = (s: Rat): number | undefined => (s.d <= 24 && s.d > 1 ? s.d : undefined);

/* ---- 円の何分のいくつ ---- */

/** 中心角 → 円の何分のいくつ。base は、いまの図（半径の文字など） */
export function shareRows(b: Builder, a: Rat, f: Fm, base: SecO, o: { L?: string } = {}): Rat {
  const s = qdiv(a, R360),
    A = f.n(a),
    L = o.L ?? '"割合"';
  const [n0, d0] = a.d === 1 ? [`${a.n}`, '360'] : [f.n(a), '360'];
  b.group({
    label: '円の何分のいくつか調べる',
    goal: 'おうぎ形が、円全体のどれだけかを知る',
    desc: `1まわりは $360°$。$#e{${A}°}$ は、その $${frMx(s)}$`,
    quiz: ask('このおうぎ形は、円の何分のいくつ？', frMx(s), [
      [frMx(qdiv(a, Q(180))), 'もとにするのは、1まわりの 360°。180° は半円だよ'],
      [frMx(qsub(Q(1), s)), 'それは、おうぎ形ではない、残りのほうだよ'],
      [frMx(qdiv(a, Q(400))), '360 でわって、約分しよう'],
      s.n !== 1 && [`[1/${s.d}]`, '円を等分した、いくつ分かな？'],
    ]),
  });
  b.step(eq(L, `[#e{${n0}}/${d0}]`), { label: '中心角を360でわる', desc: `円の1まわりは $360°$。中心角は、そのうちの $#e{${A}°}$`, fig: sec({ ...base, whole: 'area', hot: 'a' }), why: whyShare(a, f) });
  const g = a.d === 1 ? a.n / s.n : 0;
  b.step(eq(L, g > 1 ? `[#e{~{${a.n}}{${s.n}}}/~{360}{${s.d}}]=#e{${frMx(s)}}` : `#e{${frMx(s)}}`), { label: '約分する', desc: `約分すると $#e{${frMx(s)}}$。${partsOf(s) ? `円を ${s.d} 個に等しく分けた、${s.n} 個分` : 'これが、円全体に対する割合'}`, fig: sec({ ...base, parts: partsOf(s), hot: 's' }) });
  return s;
}

/* ---- div：等分したおうぎ形の中心角 ---- */

interface Div {
  n: number;
  m: number;
  a: Rat;
}
const divFig = (d: Div, o: { all?: boolean; al?: string; lab?: string } = {}): Scene => {
  const c: P2 = [W / 2, 104],
    R = 80,
    one = 360 / d.n,
    A = one * d.m;
  const els: (El | false)[] = [circ('C', c, R, { fill: 0.05, w: 2 })];
  if (d.n <= 36) for (let i = 0; i < d.n; i++) els.push(seg(`sp${i}`, c, polar(c, R, one * i), { pen: 'g', w: 1.4, o: 0.8 }));
  els.push(arc('S', c, R, 0, o.all ? 359.9 : A, { pie: true, pen: 'c', fill: o.all ? 0.12 : 0.3, w: 2.2, hot: !o.all }));
  const big = o.al ? (o.all ? 360 : A) : 0;
  if (o.al) els.push({ k: 'ang', id: 'g', c, a0: 0, a1: Math.min(big, 359.9), r: big < 25 ? 36 : 22, pen: 'e', fill: 0.18, hot: true }, big < 25 ? txt('al', polar(c, R + 24, big / 2), o.al, { pen: 'e', bold: true, size: 16 }) : txt('al', polar(c, big > 300 ? 42 : big < 50 ? 52 : 42, big / 2), o.al, { pen: 'e', bold: true, size: 16, box: true }));
  els.push(dotp('O', c, { r: 3 }));
  if (o.lab) els.push(txt('lab', [W / 2 + R + 34, 24], o.lab, { pen: 'c', size: 14 }));
  return pic(208, [els], `円を${d.n}等分した図。そのうち${tsu(d.m)}分に色がついている`);
};
export const divK: Def<Div> = {
  kind: {
    k: 'div',
    name: '円を等分する',
    group: 'おうぎ形',
    sub: '等分したときの中心角',
    form: '円を {0} 等分した、{1} つ分の\nおうぎ形の中心角',
    f: [
      { name: '等分する数', ops: '', size: 's' },
      { name: 'いくつ分', ops: '', size: 's' },
    ],
    ex: [vals('div', [5, 1]), vals('div', [8, 3]), vals('div', [12, 5])],
  },
  read: (v) => {
    const n = rInt(v.f[0], '等分する数', { min: 2, max: 360 }),
      m = rInt(v.f[1], 'いくつ分', { min: 1, max: 360 });
    if (m >= n) throw no(`${n} 等分した ${tsu(m)}分だと、円1周${m > n ? 'をこえて' : 'になって'}しまいます。${n} より小さい数にしてください`);
    return { n, m, a: Q(360 * m, n) };
  },
  text: (d) => `円を${d.n}等分した${tsu(d.m)}分の中心角`,
  ask: (d) => ({ text: d.m === 1 ? `円を **${d.n} 等分** してできる、おうぎ形1つの**中心角**は何度？` : `円を **${d.n} 等分** した。そのうち **${tsu(d.m)}分** を合わせたおうぎ形の**中心角**は何度？` }),
  start: () => 'おうぎ形の中心角を求める',
  fig: (d) => divFig(d),
  solve(d) {
    const f = new Fm(false),
      b = steps(),
      one = Q(360, d.n);
    b.start([], { label: '問題の図', desc: `円を ${d.n} 個に等しく分けた。${d.m === 1 ? 'その1つ分' : `そのうち ${tsu(d.m)}分`}に、色をぬってある`, goal: '中心角を求める', fig: divFig(d) });
    b.add(eq('"1まわり"', '#e{360°}'), {
      label: '1まわりの角を見る',
      goal: 'もとになる、円全体の角を思い出す',
      desc: '円の中心を1まわりすると $360°$。これを等しく分ける',
      fig: divFig(d, { all: true, al: '360°' }),
      why: why('なぜ、1まわりは 360° なの？', '直角（$90°$）を4つならべると、ちょうど1まわりになる。$90°×4=360°$。', [{ play: [1, 2, 3, 4].map((k) => pic(168, [circ('C', [W / 2, 84], 66, { pen: 'g', dash: true, w: 1.4 }), arc('S', [W / 2, 84], 66, 0, Math.min(359.9, 90 * k), { pie: true, pen: 'e', fill: 0.2 }), txt('t', [W / 2 + 104, 84], `${90 * k}°`, { pen: 'e', bold: true, size: 17 })], `直角${k}つ分のおうぎ形`)), note: '直角が4つで、1まわり', ms: 700 }]),
      quiz: ask('円の1まわりは、何度？', '360°', [['180°', 'それは、まっすぐな線の角。半まわりだよ'], ['90°', 'それは直角。1まわりは、直角の4つ分だよ'], ['100°', '直角（90°）を、4つならべてみよう']]),
    });
    b.add(eq('"1つ分"', `360°÷${d.n}=#e{${f.n(one)}°}`), {
      label: '等分した1つ分の角',
      goal: '1つ分の中心角を求める',
      desc: `$360°$ を ${d.n} 個に等しく分けるので、$360÷${d.n}=${f.n(one)}$`,
      fig: divFig({ ...d, m: 1 }, { al: `${f.n(one)}°` }),
      why: why('なぜ、わり算でいいの？', '同じ大きさに分けたおうぎ形は、**中心角も全部等しい**。だから、$360°$ を個数でわればよい。', [{ text: '重ねると、ぴったり同じになる。弧の長さも、面積も、中心角も同じ。' }], '「円の半分」の $180°$ をわらないように。'),
      quiz: ask('1つ分の中心角を求める式は？', `360÷${d.n}`, [[`180÷${d.n}`, '1まわりは 360° だよ'], [`360-${d.n}`, '等しく分けるときは、わり算だよ'], [`360×${d.n}`, '分けるのだから、小さくなるはずだよ']]),
    });
    if (d.m > 1)
      b.add(eq('"中心角"', `${f.n(one)}°×${d.m}=#e{${f.n(d.a)}°}`), {
        label: `${tsu(d.m)}分の角にする`,
        goal: '合わせたおうぎ形の中心角を求める',
        desc: `$${f.n(one)}°$ が ${tsu(d.m)}分で、$${f.n(d.a)}°$`,
        fig: divFig(d, { al: `${f.n(d.a)}°` }),
        why: why('なぜ、かけ算でいいの？', 'おうぎ形を合わせると、中心角も合わさる。同じ角が何個かあるので、かけ算になる。', [{ lines: [eq('"中心角"', `360°×[${d.m}/${d.n}]`)], note: `円の $[${d.m}/${d.n}]$ のおうぎ形、と見ても同じ` }]),
        quiz: ask('合わせた中心角は、どれ？', `${f.n(d.a)}°`, [[`${f.n(qmul(one, Q(d.m + 1)))}°`, '色のついた所の数を、もう一度数えよう'], [`${f.n(qsub(R360, d.a))}°`, 'それは、色のついていないほうの角だよ'], [`${f.n(one)}°`, 'それは1つ分の角だよ']]),
      });
    const s = Q(d.m, d.n);
    return b.done({ answer: `$${f.n(d.a)}°$`, check: d.m === 1 ? `$${f.n(one)}°$ を ${d.n} 個集めると、$${f.n(one)}°×${d.n}=360°$。1まわりにもどる！` : `$${f.n(d.a)}÷360=${frMx(s)}$。円の $[${d.m}/${d.n}]$ になっている！`, doneGoal: '中心角が求められた！' });
  },
};

/* ---- part：円の何倍か ---- */

interface Part {
  a: Rat;
  f: Fm;
}
export const partK: Def<Part> = {
  kind: {
    k: 'part',
    name: '円の何分のいくつ',
    group: 'おうぎ形',
    sub: '中心角から割合を求める',
    form: '中心角 {0}° のおうぎ形は、\n円全体の何分のいくつ？',
    f: [{ name: '中心角', ops: '.', size: 's' }],
    ex: [vals('part', [60]), vals('part', [150]), vals('part', [72])],
  },
  read: (v) => ({ a: rDeg(v, 0), f: new Fm(decOf(v)) }),
  text: (d) => `中心角${d.f.t(d.a)}°のおうぎ形は、円の何分のいくつ`,
  ask: (d) => ({ text: `中心角が $${d.f.n(d.a)}°$ のおうぎ形は、同じ半径の円の**何分のいくつ**にあたる？` }),
  start: () => '円全体の、何分のいくつ？',
  fig: (d) => sec({ a: qnum(d.a), al: `${d.f.n(d.a)}°`, ids: { a: 'i0' } }),
  solve(d) {
    const { a, f } = d,
      b = steps();
    const base: SecO = { a: qnum(a), al: `${f.n(a)}°` };
    b.start([], { label: '問題の図', desc: '点線は、おうぎ形と同じ半径の円。おうぎ形は、その一部', goal: '円全体の、何分のいくつ？', fig: partK.fig(d) });
    b.add(eq('"1まわり"', '#e{360°}'), {
      label: 'もとにする角を決める',
      goal: '円全体の角と、くらべる',
      desc: '円全体は、中心角 $360°$ のおうぎ形とみることができる',
      fig: sec({ a: 359.9, whole: 'area', hot: 's' }),
      why: whyShare(a, f),
      quiz: ask('円全体と見くらべる。もとにする角は？', '360°', [['180°', 'それは半円の角。円全体は、1まわりだよ'], ['90°', 'それは円の4分の1の角だよ'], ['100°', '円の1まわりが、何度だったかな']]),
    });
    const s = shareRows(b, a, f, base);
    return b.done({
      answer: `$${frMx(s)}$`,
      check: `$360°×${frMx(s)}=${f.n(a)}°$。もとの中心角にもどる！`,
      doneGoal: '割合が求められた！',
    });
  },
};

/* ---- arc：弧の長さ・面積・周の長さ ---- */

interface Arc {
  r: Rat;
  a: Rat;
  w: 'arc' | 'area' | 'per';
  f: Fm;
}
const AN = { arc: '弧の長さ', area: '面積', per: '周の長さ' } as const;
const arcBase = (d: Arc, ids?: boolean): SecO => ({ a: qnum(d.a), rl: d.f.n(d.r) + CM, al: `${d.f.n(d.a)}°`, ...(ids ? { ids: { r: 'i0', a: 'i1' } } : {}) });
/** 弧の長さを求める行（割合がわかったあと） */
export function arcRows(b: Builder, r: Rat, s: Rat, f: Fm, base: SecO, o: { L?: string; end?: boolean } = {}): Rat {
  const at = f.n(r),
    S = frMx(s),
    L = o.L ?? '"弧"',
    parts = partsOf(s);
  b.group({
    label: '弧の長さの式をつくる',
    goal: '円周に、割合をかける',
    desc: `円周 $2π×#a{${at}}$ の、$#e{${S}}$ が弧の長さ`,
    quiz: ask('弧の長さを求める式は、どれ？', `2π×${at}×${S}`, [
      [`π×${f.sq(r)}×${S}`, '半径を2回かけるのは、面積の式だよ'],
      [`2π×${at}`, 'それは円1周分。おうぎ形の分だけにしよう'],
      [`π×${at}×${S}`, '円周は「直径×π」。半径の2つ分だよ'],
    ]),
  });
  b.step(eq('"円周"', `2π×#a{${at}}`), { label: '円周の式を書く', desc: `まず、円全体のまわりの長さ。$2πr$ に、半径 $#a{${at}}$ を入れる`, fig: sec({ ...base, whole: 'len', hot: 'r' }) });
  b.step(eq(L, `2π×#a{${at}}×#e{${S}}`), { label: '割合をかける', desc: `おうぎ形は円の $#e{${S}}$ だから、弧も円周の $#e{${S}}$`, fig: sec({ ...base, hot: 'b', parts }), why: whyArc(r, s, f) });
  const l = qmul(dbl(r), s);
  b.group({
    label: '計算する',
    goal: '約分して、π をうしろに書く',
    desc: `計算すると $#b{${f.pi(l)}}$`,
    quiz: ask('計算すると、どれ？', f.pi(l), [
      [f.n(l), 'π をつけ忘れているよ'],
      [f.pi(half(l)), '$2π$ の 2 も、かけたかな？'],
      [f.pi(qmul(l, Q(2))), '約分を、もう一度たしかめよう'],
    ]),
  });
  const lab = f.pi(l) + CM;
  mulRows(b, L, [{ v: Q(2), pi: true }, { v: r, pen: 'a' }], s, f, {
    end: { desc: `弧の長さは $#b{${f.pi(l)}}$ cm。まっすぐのばした長さと同じ`, fig: flat({ ...base, lab }, 1), tween: (t) => (t < 1 ? flat({ ...base, lab: undefined, tall: lab.includes('[') }, t) : flat({ ...base, lab }, 1)), ms: 1600 },
  });
  return l;
}
/** おうぎ形の面積を求める行（割合がわかったあと） */
export function secRows(b: Builder, r: Rat, s: Rat, f: Fm, base: SecO, o: { L?: string } = {}): Rat {
  const at = f.n(r),
    S = frMx(s),
    L = o.L ?? '"面積"',
    parts = partsOf(s),
    r2 = sq(r),
    v = qmul(r2, s);
  b.group({
    label: '面積の式をつくる',
    goal: '円の面積に、割合をかける',
    desc: `円の面積 $π×#a{${f.sq(r)}}$ の、$#e{${S}}$ がおうぎ形の面積`,
    quiz: ask('面積を求める式は、どれ？', `π×${f.sq(r)}×${S}`, [
      [`2π×${at}×${S}`, 'それは弧の長さ。面積は、半径を2回かけるよ'],
      [`π×${f.sq(r)}`, 'それは円全体の面積。おうぎ形の分だけにしよう'],
      [`π×${at}×${S}`, '半径は、2回かけるよ'],
    ]),
  });
  b.step(eq('"円の面積"', `π×#a{${f.sq(r)}}`), { label: '円の面積の式を書く', desc: `まず、円全体の面積。$πr^2$ に、半径 $#a{${at}}$ を入れる`, fig: sec({ ...base, whole: 'area', hot: 'r' }) });
  b.step(eq(L, `π×#a{${f.sq(r)}}×#e{${S}}`), { label: '割合をかける', desc: `おうぎ形は円の $#e{${S}}$ だから、面積も円の $#e{${S}}$`, fig: sec({ ...base, hot: 's', parts }), why: whySec(r, s, f) });
  b.group({
    label: '計算する',
    goal: '2乗 → 約分 の順に計算する',
    desc: `計算すると $#c{${f.pi(v)}}$`,
    quiz: ask('計算すると、どれ？', f.pi(v), [
      [f.pi(qmul(dbl(r), s)), `$${f.sq(r)}$ は $${at}×${at}$。2倍ではないよ`],
      [f.n(v), 'π をつけ忘れているよ'],
      [f.pi(qmul(v, Q(2))), '約分を、もう一度たしかめよう'],
    ]),
  });
  b.step(eq(L, `π×#a{${f.n(r2)}}×#e{${S}}`), { label: '2乗を計算する', desc: `$#a{${f.sq(r)}}=${at}×${at}=#a{${f.n(r2)}}$` });
  mulRows(b, L, [{ v: Q(1), pi: true }, { v: r2, pen: 'a' }], s, f, { end: { desc: `おうぎ形の面積は $#c{${f.pi(v)}${CM2}}$`, fig: sec({ ...base, al: undefined, hot: 's', sl: f.pi(v) + CM2 }) } });
  return v;
}
/** 弧に半径2本をたして、周の長さにする行 */
function perRows(b: Builder, r: Rat, a: Rat, l: Rat, f: Fm, base: SecO): string {
  const L = f.pi(l),
    at = f.n(r),
    R2 = f.n(dbl(r)),
    sum = qpMx(qp(l, dbl(r)), f);
  const o: SecO & { per: boolean; lab: string; labR: string; tall: boolean } = { ...base, per: true, lab: L + CM, labR: at + CM, tall: (L + at).includes('[') };
  b.group({
    label: '半径2本をたす',
    goal: '弧と、まっすぐな所を合わせて、1周分にする',
    desc: `まわりは、弧と半径2本。$#b{${L}}+#a{${at}}+#a{${at}}$`,
    quiz: ask('周の長さは、どれ？', sum, [
      [L, 'それは弧だけ。おうぎ形のまわりには、まっすぐな所もあるよ'],
      [`${L}+${at}`, 'まっすぐな所は、何本あるかな？'],
      [f.pi(add2(l, dbl(r))), 'π のつく数と、つかない数は、まとめられないよ'],
    ]),
  });
  b.step(eq('"周"', `#b{${L}}+#a{${at}}+#a{${at}}`), { label: '弧と半径2本をならべる', desc: 'まわりを1周なぞると、半径・弧・半径の順に通る', fig: flat(o, 1), tween: (t) => (t < 1 ? flat({ ...o, lab: undefined as never, labR: undefined as never }, t) : flat(o, 1)), ms: 1800, why: whyPer(r, a, L + CM, f) });
  b.step(eq('"周"', `#b{${L}}+#a{${R2}}`), { label: '数の部分をまとめる', desc: `半径2本で $#a{${R2}}$ cm。$${L}$ と $${R2}$ は、これ以上まとめられない`, why: whyKeep(L, R2, sum, qnum(l) * Math.PI + qnum(dbl(r))) });
  return sum;
}
const arcName = (d: Arc): string => (qeq(d.a, Q(180)) ? '半円' : 'おうぎ形');
export const arcK: Def<Arc> = {
  kind: {
    k: 'arc',
    name: '弧の長さ・面積',
    group: 'おうぎ形',
    sub: '半径と中心角から求める',
    form: '半径 {0} cm、中心角 {1}° の\nおうぎ形の{a}',
    f: [LEN('半径'), { name: '中心角', ops: '.', size: 's' }],
    o: [{ name: '求めるもの', items: [{ v: 'arc', t: '弧の長さ' }, { v: 'area', t: '面積' }, { v: 'per', t: '周の長さ' }] }],
    ex: [vals('arc', [6, 60], ['arc']), vals('arc', [6, 120], ['area']), vals('arc', [8, 45], ['per']), vals('arc', [10, 180], ['per'])],
    note: '半円は 180°、円の4分の1は 90°',
  },
  read: (v) => ({ r: rLen(v, 0, '半径'), a: rDeg(v, 1), w: rOpt(v, 0, ['arc', 'area', 'per']), f: new Fm(decOf(v)) }),
  text: (d) => (arcName(d) === '半円' ? `半径${d.f.t(d.r)}cmの半円の${AN[d.w]}` : `半径${d.f.t(d.r)}cm、中心角${d.f.t(d.a)}°のおうぎ形の${AN[d.w]}`),
  ask: (d) => ({ text: arcName(d) === '半円' ? `半径 $${d.f.n(d.r)}$ cm の**半円**の、**${AN[d.w]}**を求めよう。` : `半径 $${d.f.n(d.r)}$ cm、中心角 $${d.f.n(d.a)}°$ のおうぎ形の、**${AN[d.w]}**を求めよう。` }),
  start: (d) => `${arcName(d)}の${AN[d.w]}を求める`,
  fig: (d) => sec({ ...arcBase(d, true), hot: d.w === 'arc' ? 'b' : d.w === 'area' ? 's' : 'e' }),
  solve(d) {
    const { r, a, f, w } = d,
      b = steps(),
      base = arcBase(d);
    b.start([], {
      label: '問題の図',
      desc: w === 'arc' ? `求めるのは、#b{曲がった線（弧）}の長さ。点線は、同じ半径の円` : w === 'area' ? '求めるのは、#c{色のついた所}の広さ。点線は、同じ半径の円' : '求めるのは、図形のまわりを**1周した長さ**。どこを通るか、指でなぞってみよう',
      goal: arcK.start(d),
      fig: arcK.fig(d),
    });
    const s = shareRows(b, a, f, base);
    if (w === 'area') {
      const v = secRows(b, r, s, f, base),
        all = sq(r);
      return b.done({
        answer: `$${f.pi(v)}${CM2}$`,
        check: `円全体の面積は $${f.pi(all)}${CM2}$。$${f.pi(v)}$ は、その $${frMx(s)}$ になっている。中心角 $${f.n(a)}°$ のおうぎ形に合う大きさ！`,
        doneGoal: '面積が求められた！',
      });
    }
    const l = arcRows(b, r, s, f, base),
      full = f.pi(dbl(r));
    if (w === 'arc')
      return b.done({
        answer: `$${f.pi(l)}${CM}$`,
        check: `円周全体は $${full}$ cm。$${f.pi(l)}$ は、その $${frMx(s)}$ になっている。およそ ${about(qnum(l) * Math.PI)} cm。`,
        doneGoal: '弧の長さが求められた！',
      });
    const sum = perRows(b, r, a, l, f, base);
    return b.done({
      answer: `$(${sum})${CM}$`,
      check: `まわりを指でなぞると、弧（$${f.pi(l)}$ cm）が1本と、半径（$${f.n(r)}$ cm）が2本。3つとも入っている！ およそ ${about(qnum(l) * Math.PI + qnum(dbl(r)))} cm。`,
      doneGoal: '周の長さが求められた！',
    });
  },
};

/* ---- prop：同じ円で、中心角が何倍か ---- */

interface Prop {
  a: Rat;
  c: Rat;
  a2: Rat;
  /** 量に π がついているか */
  pi: boolean;
  w: 'arc' | 'area';
  f: Fm;
}
/** 量の書き方。π をつけずに打たれた数（弧の長さ 6cm など）は、π をつけずに書く */
const piOf = (d: Prop) => (x: Rat): string => (d.pi ? d.f.pi(x) : d.f.n(x));
/** 2つのおうぎ形をならべた図。左がわかっているほう */
const propFig = (d: Prop, o: { ans?: string; copies?: boolean; hot?: boolean } = {}): Scene => {
  const P = piOf(d);
  const R = 60,
    c1: P2 = [80, 96],
    c2: P2 = [250, 96],
    { f } = d;
  const u = d.w === 'arc' ? CM : CM2;
  const A = qnum(d.a),
    B = qnum(d.a2);
  const one = (id: string, c: P2, a: number, k: string, al: string, v: string, big: boolean): (El | false)[] => [
    circ(`C${id}`, c, R, { pen: 'g', dash: true, w: 1.3 }),
    arc(`S${id}`, c, R, 0, a, { pie: true, pen: 'c', fill: d.w === 'area' ? 0.3 : 0.12, w: 2, line: true }),
    arc(`A${id}`, c, R, 0, a, { pen: 'b', w: d.w === 'arc' ? 4 : 2 }),
    { k: 'ang', id: `g${id}`, c, a0: 0, a1: a, r: a < 30 ? 26 : 16, pen: 'e', fill: 0.2 },
    txt(id === '1' ? 'i0' : 'i2', [c[0], c[1] - R - 16], al, { pen: 'e', size: 15 }),
    txt(k, [c[0], c[1] + R + 17], v, { pen: d.w === 'arc' ? 'b' : 'c', bold: big, size: 16 }),
    dotp(`O${id}`, c, { r: 3 }),
  ];
  const n = qdiv(d.a2, d.a);
  const cuts: (El | false)[] = [];
  if (o.copies && A * 1.02 < B) for (let t = A, i = 1; t < B - 0.01 && i < 24; t += A, i++) cuts.push(seg(`k${i}`, c2, polar(c2, R, t), { pen: 'c', w: 2 }));
  return pic(
    196,
    [
      one('1', c1, A, 'i1', `"中心角" ${f.n(d.a)}°`, P(d.c) + u, false),
      one('2', c2, B, 'v2', `"中心角" ${f.n(d.a2)}°`, o.ans ? o.ans + u : 'x', !!o.ans),
      cuts,
      seg('ar', [150, 96], [180, 96], { pen: 'd', w: 2.6, ends: '>', hot: o.hot }),
      !!o.copies && txt('art', [165, 96], `${f.n(n)}"倍"`, { pen: 'd', bold: true, dy: f.n(n).includes('[') ? -25 : -16, size: 14 }),
    ],
    `同じ半径の円の、中心角 ${f.t(d.a)}° のおうぎ形と、中心角 ${f.t(d.a2)}° のおうぎ形`,
  );
};
export const propK: Def<Prop> = {
  kind: {
    k: 'prop',
    name: '中心角と比例',
    group: 'おうぎ形',
    sub: '中心角が何倍かで求める',
    form: '同じ円で、中心角 {0}° のおうぎ形の\n{a}が {1} のとき、\n中心角 {2}° では？',
    f: [{ name: 'はじめの中心角', ops: '.', size: 's' }, PI('弧の長さや面積'), { name: '求めるほうの中心角', ops: '.', size: 's' }],
    o: [{ name: 'くらべるもの', items: [{ v: 'arc', t: '弧の長さ（cm）' }, { v: 'area', t: '面積（cm²）' }] }],
    ex: [vals('prop', [40, '3π', 120], ['arc']), vals('prop', [40, 6, 100], ['arc']), vals('prop', [30, '5π', 150], ['area']), vals('prop', [60, '4π', 90], ['arc'])],
  },
  read: (v) => {
    const w = rOpt(v, 0, ['arc', 'area']),
      a = rDeg(v, 0, 'はじめの中心角'),
      a2 = rDeg(v, 2, '求めるほうの中心角'),
      { c, pi } = rAmt(v, 1, w === 'arc' ? '弧の長さ' : '面積', true);
    if (qeq(a, a2)) throw no('2つの中心角が同じです。ちがう角にしてください');
    return { a, a2, c, pi, w, f: new Fm(decOf(v)) };
  },
  text: (d) => `中心角${d.f.t(d.a)}°で${(d.pi ? d.f.tpi(d.c) : d.f.t(d.c))}${d.w === 'arc' ? 'cm' : 'cm²'}、${d.f.t(d.a2)}°では？`,
  ask: (d) => ({ text: `ある円で、中心角 $${d.f.n(d.a)}°$ のおうぎ形の${d.w === 'arc' ? '弧の長さ' : '面積'}は $${piOf(d)(d.c)}${d.w === 'arc' ? CM : CM2}$。同じ円で、中心角 $${d.f.n(d.a2)}°$ のおうぎ形の${d.w === 'arc' ? '弧の長さ' : '面積'}は？` }),
  start: (d) => `中心角 $${d.f.n(d.a2)}°$ のときの${d.w === 'arc' ? '弧の長さ' : '面積'}を求める`,
  fig: (d) => propFig(d),
  solve(d) {
    const { f, a, a2, c } = d,
      P = piOf(d),
      b = steps(),
      k = qdiv(a2, a),
      v = qmul(c, k),
      nm = d.w === 'arc' ? '弧の長さ' : '面積',
      col = d.w === 'arc' ? 'b' : 'c',
      u = d.w === 'arc' ? CM : CM2;
    b.start([], { label: '問題の図', desc: `同じ半径の円から切り取った、2つのおうぎ形。中心角だけがちがう`, goal: `もう1つのおうぎ形の${nm}を求める`, fig: propFig(d) });
    b.add(eq('"何倍か"', `#e{${f.n(a2)}}÷#e{${f.n(a)}}=#d{${f.n(k)}}`), {
      label: '中心角が何倍か調べる',
      goal: '2つの中心角を、くらべる',
      desc: `$${f.n(a2)}÷${f.n(a)}=${f.n(k)}$ だから、中心角は $#d{${f.n(k)}}$ 倍`,
      fig: propFig(d, { copies: true, hot: true }),
      why: whyRatio(nm),
      quiz: ask('中心角は、何倍になった？', f.n(k), [
        [f.n(qdiv(a, a2)), 'わる順番が反対だよ。「求めるほう ÷ はじめ」にしよう'],
        [f.n(qsub(a2, a)), 'ひき算ではなくて、何倍かを考えよう'],
        [f.n(qmul(k, Q(2))), '小さいほうの角をならべて、数えてみよう'],
      ]),
    });
    b.group({
      label: `${nm}も同じだけ倍にする`,
      goal: `${nm}は、中心角に比例することを使う`,
      desc: `中心角が $${f.n(k)}$ 倍なら、${nm}も $${f.n(k)}$ 倍`,
      quiz: ask(`${nm}を求める式は、どれ？`, `${P(c)}×${f.n(k)}`, [
        [`${P(c)}+${f.n(k)}`, '「何倍」だから、たし算ではないよ'],
        [`${P(c)}×${f.n(sq(k))}`, `半径は同じ。${nm}は、中心角と同じだけ倍になるよ`],
        [`${P(c)}÷${f.n(k)}`, '中心角は、大きくなった？ 小さくなった？'],
      ]),
    });
    b.step(eq(`"${nm}"`, `#${col}{${P(c)}}×#d{${f.n(k)}}`), { label: '倍にする式を書く', desc: `同じ円なら、中心角と${nm}は**比例**する` });
    b.step(eq(`"${nm}"`, `#${col}{${P(v)}}`), { label: '計算する', desc: `$${f.n(c)}×${f.n(k)}=${f.n(v)}$ だから、$${P(v)}$`, fig: propFig(d, { copies: true, ans: P(v) }), why: d.w === 'arc' || !d.pi ? whyChord(f) : whyPi(v, f) });
    return b.done({
      answer: `$${P(v)}${u}$`,
      check: `$1°$ 分の${nm}でくらべると、$${P(c)}÷${f.n(a)}$ と $${P(v)}÷${f.n(a2)}$ は、どちらも $${P(qdiv(c, a))}$。同じになる！`,
      doneGoal: `${nm}が求められた！`,
    });
  },
};
/** 弦の長さは、中心角に比例しない */
const whyChord = (f: Fm): Why => {
  const s = (a: number): Scene => {
    const c: P2 = [W / 2 - 30, 60],
      R = 88,
      A = polar(c, R, 0),
      B = polar(c, R, a);
    return pic(168, [arc('S', c, R, 0, a, { pie: true, pen: 'c', fill: 0.12, w: 1.8 }), a > 60 && seg('m', c, polar(c, R, 60), { pen: 'g', w: 1.4 }), arc('A', c, R, 0, a, { pen: 'b', w: 4 }), seg('ch', A, B, { pen: 'd', w: 3 }), a > 60 && seg('c1', A, polar(c, R, 60), { pen: 'd', w: 1.4, dash: true }), a > 60 && seg('c2', polar(c, R, 60), B, { pen: 'd', w: 1.4, dash: true }), txt('t', [c[0], c[1] - 26], `${a}°`, { pen: 'e', size: 16 })], `中心角 ${a}° の弧と弦`);
  };
  return why(
    '弦の長さも、比例するの？',
    '**弦は比例しない**。中心角を2倍にすると、弧は2倍になるけれど、弦は2倍より短くなる。',
    [{ play: [s(60), s(120)], note: `$${f.n(60)}°$ から $${f.n(120)}°$ へ。弧（#b{だいだい}）は2つ分。弦（#d{紫}）は、点線2本分のまわり道より、まっすぐな分だけ短い`, ms: 1200 }],
    '中心角に比例するのは、**弧の長さ**と**おうぎ形の面積**。',
  );
};
export const SECTOR: Def[] = [divK, partK, arcK, propK];
export type { Fac };
