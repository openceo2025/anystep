/* 応用その1：時差、数直線の上のゲーム（さいころ・じゃんけん）、数の分類、集合と四則。 */
import { qdiv, qmul, qsub, qadd } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { dotp, type El, type Scene } from '../../figure/scene.ts';
import { steps, why } from '../../kit/build.ts';
import { chooseSet } from '../../kit/value.ts';
import { ctr } from '../../kit/line.ts';
import { until } from '../../kit/rng.ts';
import type { Why } from '../../kit/theme.ts';
import { Q, rOpt, vals } from '../../kit/vals.ts';
import type { Pen } from '../../math/m.ts';
import { nMx } from '../../math/num.ts';
import { choose, clip, cN, csv, dMx, fine, listT, M, penOf, rN, rNs, sg, T, weigh, type Num, type Sub } from './base.ts';
import { NLine } from './figs.ts';
import { setFig, setTable, timeFig, type Ball, type Zone } from './figs2.ts';

/* ================ 時差 ================ */

const GT = '時差・ゲーム';
/** その日の0時からの時間 → 「前の日の 19時30分」。day が false なら、日のことばをつけない */
const hm = (h: number, day: boolean = true): string => {
  const d = Math.floor(h / 24),
    m = Math.round((h - d * 24) * 60);
  return `${day && d ? (d < 0 ? '前の日の' : '次の日の') : ''}${Math.floor(m / 60)}時${m % 60 ? `${m % 60}分` : ''}`;
};
const ampm = (h: number): string => {
  const x = ((h % 24) + 24) % 24;
  return x < 12 ? `午前${Math.floor(x)}時` : `午後${Math.floor(x) - 12}時`;
};
const WHY_TZ: Why = why(
  'なぜ、場所によって時刻がちがうの？',
  '地球はまわっているので、**太陽がのぼる順番が、場所によってちがう**。だから、時刻もずれる。',
  [
    { text: '東京が朝の9時でも、西のほうの国は、まだ夜明け前や、前の日の夜だったりする。' },
    { fig: timeFig([-5, 9], [{ id: 't', h: 9, s: '"東京"9時', pen: 'a' }, { id: 'c', h: -5, s: '"都市"19時', pen: 'c' }], { a: 9, b: -5, s: '-14"時間"', pen: 'e' }, '東京が9時のとき、時差が −14 時間の都市は、前の日の19時'), note: '同じ「いま」を、2つの場所の時計で見ている。時差が − なら、時計はおくれている' },
  ],
  '− は「東京よりおくれている」、＋ は「東京より進んでいる」。',
);
const whyDay = (h: number): Why =>
  h < 0
    ? why('0 より小さい時刻って、何時？', '$0$ 時より前は、**前の日**。前の日の終わり（24時）から、もどって考える。', [{ lines: ctr(`24${dMx(h)}=${dMx(h + 24)}`), note: `$${dMx(h)}$ 時は、$0$ 時より $${dMx(-h)}$ 時間前。前の日の 24時から $${dMx(-h)}$ 時間もどる` }], '日付が変わったことを、わすれずに書こう。')
    : why('24 より大きい時刻って、何時？', '24時をこえたら、**次の日**。24 をひいた数が、次の日の時刻。', [{ lines: ctr(`${dMx(h)}-24=${dMx(h - 24)}`), note: `$${dMx(h)}$ 時は、24時をすぎてから $${dMx(h - 24)}$ 時間あと` }], '日付が変わったことを、わすれずに書こう。');

function readTime(v: Parameters<Sub<unknown>['read']>[0], i: number, d: Num): number {
  const h = rN(v.f[i], '時', { int: true, min: 0, max: 23 }).v;
  const m = v.f[i + 1].length ? rN(v.f[i + 1], '分', { int: true, min: 0, max: 59 }).v : 0;
  if (d.q.d !== 1 && m % 15) throw new UserError('時差に小数があるときは、分を 0、15、30、45 のどれかにしてください');
  return h + m / 60;
}
const okDiff = (d: Num): void => {
  if (4 % d.q.d) throw new UserError('時差は、整数か、0.5 や 0.75 のような 15分きざみの小数で入れてください');
};
/** 日付をまたぐときの、なおす手 */
function fixDay(b: ReturnType<typeof steps>, h: number, min: number, fig: Scene): void {
  const e = h + min;
  const day = Math.floor(e / 24);
  if (!day) return;
  b.add(ctr(`${day < 0 ? `24-${dMx(-h)}` : `${dMx(h)}-24`}=${dMx(h - 24 * day)}"→"#c{${hm(e)}}`), {
    label: '日付をなおす',
    goal: day < 0 ? '0 時より前なので、前の日の時刻にする' : '24 時をこえたので、次の日の時刻にする',
    desc: `${hm(e)}（${ampm(e)}${min ? 'すぎ' : ''}）`,
    why: whyDay(h),
    quiz: choose('正しい時刻は、どれ？', hm(e), [[hm(e - 24 * day), '日付が変わっていないかな'], [day < 0 ? `次の日の${hm(e, false)}` : `前の日の${hm(e, false)}`, day < 0 ? '$0$ 時より前だよ' : '24時より後だよ'], day < 0 && h !== -12 ? [`前の日の${dMx(-h)}時${min ? `${Math.round(min * 60)}分` : ''}`, '24時から、もどって考えよう'] : null]),
    fig,
  });
}

interface Tz {
  d: Num;
  t: number;
  city: boolean;
}
export const tz: Sub<Tz> = {
  kind: {
    k: 'tz',
    name: '時差と現地の時刻',
    group: GT,
    sub: '東京の時刻から、都市の時刻',
    form: '東京との時差が {0} 時間の都市がある。\n{a}が {1} 時 {2} 分のとき、もう一方は何時？',
    f: [{ name: '時差', ops: '+-.', size: 's' }, { name: '時', ops: '', size: 's' }, { name: '分', ops: '', size: 's' }],
    o: [{ name: 'わかっている時刻', items: [{ v: 'tokyo', t: '東京' }, { v: 'city', t: 'その都市' }] }],
    ex: [vals('tz', [-14, 9, ''], ['tokyo']), vals('tz', [-9, 20, 30], ['tokyo']), vals('tz', [3, 22, ''], ['tokyo']), vals('tz', [-14, 18, ''], ['city'])],
    note: '東京よりおくれている都市は、時差が負の数。分は、空なら 0 分',
  },
  read(v) {
    const d = rN(v.f[0], '時差', { min: -24, max: 24, noFrac: true });
    okDiff(d);
    return { d, t: readTime(v, 1, d), city: rOpt(v, 0, ['tokyo', 'city']) === 'city' };
  },
  text: ({ d, t, city }) => `時差 ${T(d.s)} 時間：${city ? '都市' : '東京'}が ${T(hm(t))} のとき`,
  ask: ({ d, t, city }) => ({ text: `ある都市と東京との時差は、東京をもとにすると $${d.v > 0 && !d.s.startsWith('+') ? '+' : ''}${d.s}$ 時間。${city ? `その都市が $${hm(t)}$ のとき、東京は何時かな。` : `東京が $${hm(t)}$ のとき、その都市は何時かな。`}` }),
  start: ({ city }) => (city ? '都市の時刻から、東京の時刻を求める' : '東京の時刻から、都市の時刻を求める'),
  make: (t) => {
    const d = t.pick([-14, -17, -13, -9, -8, -7, -6, 1, 3, -2]);
    return vals('tz', [d, t.ri(1, 23), t.chance(0.25) ? 30 : ''], [t.chance(0.7) ? 'tokyo' : 'city']);
  },
  solve({ d, t, city }) {
    const b = steps();
    const a = dMx(Math.abs(d.v));
    const move = city ? -d.v : d.v;
    /* 時差が整数なら「時」だけを計算して、分はそのまま。小数なら、9時30分を 9.5 時として計算する */
    const int = d.q.d === 1,
      h = int ? Math.floor(t + 1e-9) : t,
      min = int ? t - h : 0;
    const e = t + move,
      eh = h + move;
    const from = city ? '都市' : '東京',
      to = city ? '東京' : '都市';
    const fp: Pen = 'a',
      tp: Pen = 'c';
    const fig = (k: number): Scene =>
      timeFig(
        [t, e],
        [{ id: 'p', h: t, s: `"${from}"${hm(t)}`, pen: fp, hot: k === 0 }, ...(k >= 2 ? [{ id: 'q', h: e, s: k >= 3 || (e >= 0 && e < 24) ? `"${to}"${hm(e)}` : `"${to}"${dMx(eh)}時`, pen: tp, hot: true }] : [])],
        k >= 1 ? { a: t, b: k >= 2 ? e : t + move * 0.6, s: k >= 2 ? `${sg(move)}"時間"` : '', pen: penOf(move) } : null,
        `時刻の帯。${from}は ${T(hm(t))}${k >= 2 ? `、${to}は ${T(hm(e))}` : ''}`,
      );
    b.start(ctr(`"${from}"${hm(t)}、"時差"${cN(d.v, d.v > 0 ? sg(d.q) : d.s)}`), { label: '問題', desc: `時刻を、よこにのびる数直線で考える。右へ行くほど、あとの時刻`, goal: '時差の符号の意味を考える', fig: fig(0) });
    if (d.v === 0) {
      b.add(ctr(`#c{${hm(t)}}`), { label: '時差が 0', goal: '時差が 0 の意味を考える', desc: '時差が $0$ なので、東京と同じ時刻', why: WHY_TZ, quiz: choose('時刻は、どうなる？', '同じ', [['1日ずれる', '時差が $0$ とは、ずれが無いことだよ']]), fig: fig(3) });
      return b.done({ answer: M(hm(t)), check: '時差が $0$ なら、2つの時計はいつも同じ時刻をさす', doneGoal: '時刻が分かった！' });
    }
    b.add(ctr(`${cN(d.v, d.v > 0 ? sg(d.q) : d.s)}→"都市は、東京より"${a}"時間${d.v < 0 ? 'おそい' : '早い'}"`.replace('おそい', 'おくれ').replace('早い', '進み')), {
      label: '時差の意味を読む',
      goal: '都市の時計が、進んでいるかを見る',
      desc: `時差が${d.v < 0 ? '負の数なので、都市の時計は東京よりおくれている' : '正の数なので、都市の時計は東京より進んでいる'}${city ? `。東京から見ると反対なので、東京は都市より $${a}$ 時間${d.v < 0 ? '進んでいる' : 'おくれている'}` : ''}`,
      why: WHY_TZ,
      quiz: choose(`${to}の時刻は、${from}より？`, `$${a}$ 時間${move < 0 ? '前' : 'あと'}`, [[`$${a}$ 時間${move < 0 ? 'あと' : '前'}`, city ? 'いま知りたいのは、東京の時刻。都市が東京よりおくれているなら、東京は都市より…？' : '時差の符号を見よう。− は、東京よりおくれているという意味だよ'], ['同じ', '時差が $0$ ではないよ']]),
      fig: fig(1),
    });
    b.add(ctr(`${dMx(h)}${city ? '-' : '+'}(${sg(d.q)})=${Math.floor(e / 24) ? dMx(eh) : `#c{${dMx(eh)}}`}`), {
      label: '時刻を計算する',
      goal: city ? '都市の時刻から、時差をひく' : '東京の時刻に、時差をたす',
      desc: city ? `東京＝都市の時刻 − 時差。${min ? '分は、そのまま' : `$${dMx(eh)}$ 時になる`}` : `都市＝東京の時刻 ＋ 時差。${min ? '分は、そのまま' : `$${dMx(eh)}$ 時になる`}`,
      why: why(
        city ? 'なぜ、時差をひくの？' : 'なぜ、時差をたすの？',
        city ? '「東京 ＋ 時差 ＝ 都市」だから、**都市 − 時差 ＝ 東京**。' : '時差は「東京とくらべたちがい」。**もとにする東京の時刻に、たせばよい**。',
        [{ text: city ? `たしかめ：出てきた東京の時刻に、時差 $${d.s}$ をたすと、都市の $${hm(t)}$ にもどる。` : `$${cN(d.v, sg(d.q))}$ をたすと、数直線の${d.v < 0 ? '左（前の時刻）' : '右（あとの時刻）'}へ $${a}$ 進む。` }, { fig: fig(2), note: '時刻の帯の上で、時差の分だけ動く' }],
        'たすのかひくのかで迷ったら、「どちらの時計が進んでいるか」を先に考えよう。',
      ),
      quiz: choose('どんな式になる？', M(`${dMx(h)}${city ? '-' : '+'}(${sg(d.q)})`), [[M(`${dMx(h)}${city ? '+' : '-'}(${sg(d.q)})`), `${to}の時刻は、${from}より${move < 0 ? '前' : 'あと'}になるはずだよ`], [M(`(${sg(d.q)})-${dMx(h)}`), 'もとになるのは、わかっている時刻だよ']]),
      fig: fig(2),
    });
    fixDay(b, eh, min, fig(3));
    return b.done({ answer: M(hm(e)), check: `${to}の $${hm(e)}$ から $${a}$ 時間${move < 0 ? '進める' : 'もどす'}と、${from}の $${hm(t)}$ になる`, doneGoal: '時刻が分かった！' });
  },
};

interface Tz2 {
  a: Num;
  b: Num;
  t: number;
}
export const tz2: Sub<Tz2> = {
  kind: {
    k: 'tz2',
    name: '2つの都市の時差',
    group: GT,
    sub: '東京との時差から、都市どうし',
    form: '東京との時差：A市 {0} 時間、B市 {1} 時間。\nA市が {2} 時 {3} 分のとき、B市は何時？',
    f: [{ name: 'A市の時差', ops: '+-.', size: 's' }, { name: 'B市の時差', ops: '+-.', size: 's' }, { name: '時', ops: '', size: 's' }, { name: '分', ops: '', size: 's' }],
    ex: [vals('tz2', [-14, -9, 20, '']), vals('tz2', [-9, 2, 15, '']), vals('tz2', [3, -8, 7, 30])],
    note: '分は、空なら 0 分',
  },
  read(v) {
    const a = rN(v.f[0], 'A市の時差', { min: -24, max: 24, noFrac: true }),
      b = rN(v.f[1], 'B市の時差', { min: -24, max: 24, noFrac: true });
    okDiff(a);
    okDiff(b);
    if (a.v === b.v) throw new UserError('A市と B市の時差が同じなので、時刻も同じになります。ちがう数にしてください');
    if (Math.abs(a.v - b.v) > 24) throw new UserError('2つの都市の時刻が、24時間より大きくはなれています。時差を見直してください');
    return { a, b, t: readTime(v, 2, { ...a, q: qsub(b.q, a.q) }) };
  },
  text: ({ a, b, t }) => `時差 A市 ${T(a.s)}、B市 ${T(b.s)}：A市が ${T(hm(t))}`,
  ask: ({ a, b, t }) => ({ text: `東京をもとにした時差は、A市が $${sg(a.q)}$ 時間、B市が $${sg(b.q)}$ 時間。A市が $${hm(t)}$ のとき、B市は何時かな。` }),
  start: () => 'A市と B市のちがいを、東京をもとに考える',
  make: (t) => {
    const [a, c] = t.sample([-14, -17, -13, -9, -8, -7, 1, 3, -2, -5], 2);
    return vals('tz2', [a, c, t.ri(1, 23), t.chance(0.2) ? 30 : '']);
  },
  solve({ a, b: c, t }) {
    const b = steps();
    const D = qsub(c.q, a.q),
      dv = D.n / D.d,
      ds = dMx(Math.abs(dv));
    const int = D.d === 1,
      h = int ? Math.floor(t + 1e-9) : t,
      min = int ? t - h : 0;
    const e = t + dv,
      eh = h + dv;
    const L = new NLine([a.v, c.v], { flags: [{ id: 'a', v: a.v, s: '"A市"' }, { id: 'b', v: c.v, s: '"B市"' }], rows: 2.6, below: 46 });
    const nl = (k: number): Scene =>
      L.scene([dotp('o', [0, 0], { r: 6, pen: 'b' }), L.under('ot', 0, '"東京"', 'b'), ...L.flag('a', { pen: 'a', hot: k === 0 }), ...L.flag('b', { pen: 'c', hot: k === 0 }), ...(k ? L.arrow('g', a.v, c.v, 1.45, `${sg(D)}"時間"`, penOf(dv)) : [])], `東京を 0 とした時差の数直線。A市 ${T(a.s)}、B市 ${T(c.s)}`);
    const tf = (k: number): Scene => timeFig([t, e], [{ id: 'p', h: t, s: `"A市"${hm(t)}`, pen: 'a' }, ...(k ? [{ id: 'q', h: e, s: k > 1 || (e >= 0 && e < 24) ? `"B市"${hm(e)}` : `"B市"${dMx(eh)}時`, pen: 'c' as Pen, hot: true }] : [])], k ? { a: t, b: e, s: `${sg(D)}"時間"`, pen: penOf(dv) } : null, `時刻の帯。A市は ${T(hm(t))}${k ? `、B市は ${T(hm(e))}` : ''}`);
    b.start(ctr(`"A市"${sg(a.q)}、"B市"${sg(c.q)}`), { label: '問題', desc: '東京を $0$ とした数直線に、2つの都市の時差をとる', goal: '2つの都市のちがいを、数直線で見る', fig: nl(0) });
    b.add(ctr(`(${sg(c.q)})-(${sg(a.q)})=${cN(dv, sg(D))}`), {
      label: 'A市から見た B市',
      goal: 'A市をもとにした、B市の時差を求める',
      desc: `B市の時差から A市の時差をひく。B市は A市より $${ds}$ 時間${dv < 0 ? 'おくれている' : '進んでいる'}`,
      why: why('なぜ、B から A をひくの？', '「**A市をもとにした**ちがい」なので、もとになる A市のほうをひく。', [{ fig: nl(1), note: `数直線で、A市から B市へは${dv < 0 ? '左' : '右'}へ $${ds}$` }, { text: '基準を、東京から A市に取りかえたことになる。' }], '基準を取りちがえると、符号が反対になる。'),
      quiz: choose('B市の時計は、A市より？', `$${ds}$ 時間${dv < 0 ? 'おくれている' : '進んでいる'}`, [[`$${ds}$ 時間${dv < 0 ? '進んでいる' : 'おくれている'}`, '数直線で、右にあるほど時計が進んでいるよ'], [`$${dMx(Math.abs(a.v) + Math.abs(c.v)) === ds ? dMx(Math.abs(Math.abs(a.v) - Math.abs(c.v))) : dMx(Math.abs(a.v) + Math.abs(c.v))}$ 時間${dv < 0 ? 'おくれている' : '進んでいる'}`, '数直線で、2つの点の間を数えてみよう']]),
      fig: nl(1),
    });
    b.group({ label: '時刻を計算する', goal: 'A市の時刻に、ちがいをたす', desc: `A市の $${hm(t)}$ に、$${sg(D)}$ 時間をたす`, quiz: choose('B市の時刻を出す式は？', M(`${dMx(h)}+(${sg(D)})`), [[M(`${dMx(h)}-(${sg(D)})`), `B市は A市より${dv < 0 ? 'おくれている' : '進んでいる'}よ`], [M(`${dMx(h)}+(${sg(c.q)})`), 'その時差は、東京をもとにした数だよ。いま分かっているのは A市の時刻']]) });
    b.step(ctr(`"A市"${hm(t)}`), { label: '時刻の帯で考える', desc: 'こんどは、A市の時刻を帯の上にとる', why: WHY_TZ, fig: tf(0), fresh: true });
    b.step(ctr(`${dMx(h)}+(${sg(D)})=${Math.floor(e / 24) ? dMx(eh) : `#c{${dMx(eh)}}`}`), { label: 'ちがいをたす', desc: `$${ds}$ 時間${dv < 0 ? '前へもどる' : '先へ進む'}${min ? '。分は、そのまま' : ''}`, fig: tf(1) });
    fixDay(b, eh, min, tf(2));
    const tk = t - a.v;
    return b.done({ answer: `B市は $${hm(e)}$`, check: `いったん東京の時刻にすると $${hm(tk)}$。そこに B市の時差 $${sg(c.q)}$ をたしても、同じ時刻になる`, doneGoal: 'B市の時刻が分かった！' });
  },
};

/* ================ 数直線の上のゲーム ================ */

export const dice: Sub<{ ds: number[]; even: boolean }> = {
  kind: {
    k: 'dice',
    name: 'さいころで進む',
    group: GT,
    sub: '偶数は ＋、奇数は − に進む',
    form: 'さいころの目：{0}\n{a}の目は ＋ の向き、もう一方は − の向きに、\n目の数だけ 0 から進む',
    f: [{ name: 'さいころの目', keys: [','], ops: '', size: 'l' }],
    o: [{ name: '＋ に進む目', items: [{ v: 'even', t: '偶数' }, { v: 'odd', t: '奇数' }] }],
    ex: [vals('dice', ['4,3,6'], ['even']), vals('dice', ['5,2,6,1'], ['even']), vals('dice', ['3,6,4,1,2'], ['odd'])],
    note: '目は 1 から 6 まで。「,」で区切って、6回まで',
  },
  read(v) {
    return { ds: rNs(v.f[0], 'さいころの目', { int: true, min: 1, max: 6, least: 1, most: 6 }).map((n) => n.v), even: rOpt(v, 0, ['even', 'odd']) === 'even' };
  },
  text: ({ ds, even }) => `さいころ ${ds.join('、')}（${even ? '偶数' : '奇数'}は ＋ へ）`,
  ask: ({ ds, even }) => ({ text: `数直線の $0$ にコマを置く。さいころを投げて、${even ? '偶数' : '奇数'}の目なら正の方向へ、${even ? '奇数' : '偶数'}の目なら負の方向へ、出た目の数だけ進む。目が順に ${listT(ds.map(String))} と出たとき、コマはどこにあるかな。` }),
  start: () => 'コマが着く所の数を求める',
  make: (t) => until(() => {
    const ds = Array.from({ length: t.pick([3, 4, 4, 5]) }, () => t.ri(1, 6));
    return ds.some((d) => d % 2) && ds.some((d) => !(d % 2)) && vals('dice', [csv(ds)], [t.chance(0.75) ? 'even' : 'odd']);
  }),
  solve({ ds, even }) {
    const b = steps();
    const ms = ds.map((d) => ((d % 2 === 0) === even ? d : -d));
    const at = ms.reduce<number[]>((a, m) => [...a, a[a.length - 1] + m], [0]);
    const n = ds.length,
      end = at[n];
    const L = new NLine(at, { rows: n + 0.4, below: 46 });
    const fig = (k: number, ans = false): Scene => {
      const els: (El | null)[] = [];
      for (let i = 0; i < k; i++) {
        if (i) els.push(L.drop(`r${i}`, at[i], i, i - 1));
        els.push(...L.arrow(`m${i}`, at[i], at[i + 1], i, sg(ms[i]), penOf(ms[i])).map((e) => ({ ...e, ...(i < k - 1 ? { o: 0.55 } : {}) })));
      }
      if (k) els.push(L.drop('rz', at[k], k - 1));
      els.push(dotp('p', [at[k], 0], { pen: ans ? 'c' : 'd', r: 7.5, hot: true }));
      if (ans) els.push(L.under('ans', end, dMx(end), 'c'));
      return L.scene(els, k ? `0 から ${ms.slice(0, k).map((m) => T(sg(m))).join('、')} と進んで、${T(dMx(at[k]))} にあるコマ` : '0 の点にあるコマ');
    };
    const odd = ds.findIndex((_, i) => ms[i] < 0),
      qi = odd < 0 ? 0 : odd;
    b.start(ctr(ds.map(String).join('、')), { label: '出た目', desc: 'コマは、はじめ $0$ にある', goal: '出た目を、進む向きと数で表す', fig: fig(0) });
    b.add(ctr(ms.map((m) => cN(m, sg(m))).join('、')), {
      label: '符号をつけて表す',
      goal: '進む向きを、符号で表す',
      desc: `${even ? '偶数' : '奇数'}は #a{＋}（右へ）、${even ? '奇数' : '偶数'}は #e{−}（左へ）`,
      why: why('なぜ、符号をつけるの？', '右へ進むことと、左へ進むことは、**反対の向きの量**。＋ と − で表すと、たし算にまとめられる。', [{ text: `目の $${ds[qi]}$ は${ds[qi] % 2 ? '奇数' : '偶数'}なので、${ms[qi] < 0 ? '左' : '右'}へ $${ds[qi]}$。だから $${sg(ms[qi])}$。` }], '目の大小ではなく、偶数か奇数かで、向きが決まる。'),
      quiz: choose(`$${ds[qi]}$ の目が出たら、どう進む？`, M(sg(ms[qi])), [[M(sg(-ms[qi])), `$${ds[qi]}$ は、偶数かな、奇数かな`], ['$0$（進まない）', 'どの目でも、目の数だけ進むよ']]),
      fig: fig(0),
    });
    const abs = ds.reduce((s, d) => s + d, 0);
    b.group({ label: '順に進める', goal: 'コマを、1回ずつ進める', desc: '着いた所から、次の目の分だけ進む', quiz: choose('さいごに、コマはどこにある？', M(dMx(end)), [[M(dMx(abs)), '左へ進む目もあるよ。もどる分を考えよう'], end ? [M(dMx(-end)), '右と左の、どちらに多く進んだかな'] : null, [M(dMx(ms[n - 1])), 'さいごの目だけでなく、それまでに進んだ所から数えよう'], [M(dMx(end + 1)), '出発した点は、数えないよ']]) });
    for (let i = 0; i < n; i++)
      b.step(ctr(at.slice(0, i + 2).map((x, k) => (k === i + 1 ? (i === n - 1 ? `#c{${dMx(x)}}` : `#d{${dMx(x)}}`) : dMx(x))).join('→')), {
        label: `${i + 1}回め`,
        desc: `$${dMx(at[i])}$ から${ms[i] < 0 ? '左' : '右'}へ $${ds[i]}$ 進んで $${dMx(at[i + 1])}$`,
        fig: fig(i + 1, i === n - 1),
        ...(i === 0 ? { why: why('一度に計算しても、いいの？', '進んだ分を、**ぜんぶたせば**、着く所が出る。', [{ lines: ctr(ms.map((m) => `(${sg(m)})`).join('+')), note: '矢印を順につなぐことは、たし算と同じ' }]) } : {}),
      });
    const P = ms.filter((m) => m > 0).reduce((s, m) => s + m, 0),
      Ng = ms.filter((m) => m < 0).reduce((s, m) => s + m, 0);
    return b.done({ answer: M(dMx(end)), check: `右へ合わせて $${P}$、左へ合わせて $${-Ng}$。差は $${Math.abs(end)}$ で、${end ? `${end > 0 ? '右' : '左'}のほうが多い` : 'ちょうどもとの所'}`, doneGoal: 'コマの場所が分かった！' });
  },
};

export const janken: Sub<{ p: number; q: number; w: number; l: number }> = {
  kind: {
    k: 'janken',
    name: 'じゃんけんで進む',
    group: GT,
    sub: '勝つと ＋、負けると −',
    form: '0 から出発して、勝つと ＋{0}、負けると −{1} 進む。\n{2} 回勝って、{3} 回負けた',
    f: [{ name: '勝ったときに進む数', ops: '', size: 's' }, { name: '負けたときに進む数', ops: '', size: 's' }, { name: '勝った回数', ops: '', size: 's' }, { name: '負けた回数', ops: '', size: 's' }],
    ex: [vals('janken', [3, 2, 4, 6]), vals('janken', [2, 1, 3, 7]), vals('janken', [5, 3, 2, 5])],
    note: '負けたときは、左（負の方向）へ進む。あいこは数えない',
  },
  read(v) {
    const g = (i: number, name: string, max: number, min = 0): number => rN(v.f[i], name, { int: true, min, max }).v;
    const r = { p: g(0, '勝ったときに進む数', 20, 1), q: g(1, '負けたときに進む数', 20), w: g(2, '勝った回数', 20), l: g(3, '負けた回数', 20) };
    if (r.w + r.l === 0) throw new UserError('勝った回数と負けた回数の、少なくとも片方は 1 回以上にしてください');
    return r;
  },
  text: ({ p, q, w, l }) => `勝ち ＋${p}、負け −${q}：${w}勝${l}敗の位置`,
  ask: ({ p, q, w, l }) => ({ text: `数直線の $0$ にいる A さんは、じゃんけんで勝つと正の方向へ $${p}$、負けると負の方向へ $${q}$ 進む。$${w}$ 回勝って $${l}$ 回負けたとき、A さんはどこにいるかな。（あいこは数えない）` }),
  start: () => '勝った分と負けた分を合わせる',
  make: (t) => vals('janken', [t.ri(2, 5), t.ri(1, 4), t.ri(2, 7), t.ri(2, 8)]),
  solve({ p, q, w, l }) {
    const b = steps();
    const A = p * w,
      B = -q * l,
      e = A + B;
    const L = new NLine([A, e, 0], { rows: 2.4, below: 46 });
    /** 1回分の矢印を、回数だけつなぐ（細かくなりすぎるときは、1本にまとめる） */
    const chain = (id: string, from: number, one: number, n: number, row: number, pen: Pen): El[] => {
      if (!one || !n) return [];
      const many = L.unit * Math.abs(one) > 13;
      /* 小さい矢印の先（たてに広い）にかからないように、ことばを上げる。もどった所の点線の上に来るときは、横へずらす */
      const mid = from + (one * n) / 2,
        off = id === 'w' && l * q > 0 && Math.abs(L.px(mid) - L.px(e)) < 20 ? (L.px(mid) >= L.px(e) ? 22 : -22) : 0;
      const tot = L.arrow(id, from, from + one * n, row, sg(one * n), pen).map((g) => (g.k === 'txt' ? { ...g, dy: (g.dy ?? 0) - (many ? 4 : 0), dx: (g.dx ?? 0) + off } : g));
      return many ? [...Array.from({ length: n }, (_, i) => L.arrow(`${id}${i}`, from + one * i, from + one * (i + 1), row, '', pen)[0]), tot[1]] : tot;
    };
    const fig = (k: number): Scene =>
      L.scene([...(k >= 1 ? chain('w', 0, p, w, 0, 'a') : []), ...(k >= 2 ? [L.drop('d1', A, 1, 0), ...chain('l', A, -q, l, 1, 'e'), L.drop('d2', e, 1)] : []), dotp('p', [k === 0 ? 0 : k === 1 ? A : e, 0], { pen: k >= 3 ? 'c' : 'd', r: 7.5, hot: true }), k >= 3 ? L.under('ans', e, dMx(e), 'c') : null], k ? `0 から右へ ${A}${k >= 2 ? `、そこから左へ ${-B} 進んだ図` : ' 進んだ図'}` : '0 の点にいる A さん');
    b.start(ctr(`"勝ち"→#a{+${p}}、"負け"→${q ? `#e{-${q}}` : '0'}`), { label: '1回分の動き', desc: `勝つと右へ $${p}$、負けると左へ $${q}$`, goal: '勝った分だけを、先にまとめる', fig: fig(0) });
    b.add(ctr(`(#a{+${p}})×${w}=#a{${sg(A)}}`), { label: '勝った分をまとめる', goal: `勝った ${w} 回分で、どれだけ進むかを出す`, desc: `右へ $${p}$ ずつ、$${w}$ 回で $${A}$`, why: why('なぜ、順番どおりに考えなくていいの？', '勝ち負けの**順番が変わっても、着く所は同じ**。だから、勝った分・負けた分に分けてまとめてよい。', [{ lines: [ctr('(+3)+(-2)+(+3)=+4'), ctr('(+3)+(+3)+(-2)=+4')], note: 'たす順番を入れかえても、答えは変わらない' }]), quiz: choose('勝った分で、どれだけ進む？', M(sg(A)), [[M(`+${p + w}`), `$${p}$ ずつ $${w}$ 回進むよ`], [M(`+${p * (w + l)}`), '勝った回数だけを考えよう'], [M(sg(-A) === '0' ? '+1' : sg(-A)), '勝つと、右へ進むよ']]), fig: fig(1) });
    b.add(ctr(`(${q ? `#e{-${q}}` : '0'})×${l}=${cN(B, B ? sg(B) : '0')}`), { label: '負けた分をまとめる', goal: `負けた ${l} 回分で、どれだけ進むかを出す`, desc: `左へ $${q}$ ずつ、$${l}$ 回で $${B ? sg(B) : '0'}$`, why: why('負の数が何回分もあるときは？', `$-${q || 2}$ が何回もつづくと、**左へ、その回数分だけ進む**。だから、答えは負の数。`, [{ lines: ctr('(-2)+(-2)+(-2)=(-2)×3=-6'), note: '同じ数を3回たすことは、3をかけることと同じ' }]), quiz: choose('負けた分は、どう表せる？', M(B ? sg(B) : '0'), [B ? [M(sg(-B)), '負けると、どちらの向きに進むかな'] : ['$-1$', '負けても進まないきまりだよ'], [M(`-${q + l + (q + l === -B ? 1 : 0)}`), `$${q}$ ずつ $${l}$ 回だよ`]]), fig: fig(2) });
    b.add(ctr(`(${cN(A, A ? sg(A) : '0')})+(${cN(B, B ? sg(B) : '0')})=#c{${dMx(e)}}`), { label: '2つを合わせる', goal: '勝った分と負けた分を合わせる', desc: `右へ $${A}$、左へ $${-B}$。合わせると $${dMx(e)}$`, why: why('符号は、どう決まるの？', '右と左の、**たくさん進んだほう**の符号になる。', [{ fig: fig(3), note: e ? `${e > 0 ? '右' : '左'}へ進んだ分のほうが $${Math.abs(e)}$ 多い` : '右と左に同じだけ進んだので、$0$ にもどる' }]), quiz: choose('さいごに、どこにいる？', M(dMx(e)), [[M(dMx(A - B)), '負けた分は、左へもどるよ'], e ? [M(dMx(-e)), '右と左の、どちらに多く進んだかな'] : ['$1$', 'ちょうど打ち消し合わないかな'], [M(dMx(w * p - l)), `負けると $${q}$ ずつ進むよ`]]), fig: fig(3) });
    return b.done({ answer: M(dMx(e)), check: `$${dMx(e)}$ から、負けた分の $${-B}$ を右へもどすと $${A}$。勝った分と同じ`, doneGoal: 'さいごの場所が分かった！' });
  },
};

/* ================ 数の分類・集合 ================ */

const GS = '数の集合';
const zoneOf = (n: Num): Zone => (n.q.d !== 1 ? 'num' : n.v > 0 ? 'nat' : 'int');
const WHY_ZERO: Why = why(
  '$0$ は、自然数に入れないの？',
  '自然数は、**ものを数えるときの 1、2、3、…**。$0$ は自然数に入れない。',
  [
    { fig: setFig([{ id: 'a', s: '1', zone: 'nat' }, { id: 'b', s: '2', zone: 'nat' }, { id: 'c', s: '3', zone: 'nat' }, { id: 'd', s: '0', zone: 'int', hot: true }, { id: 'e', s: '-1', zone: 'int' }, { id: 'f', s: '-2', zone: 'int' }], {}, '自然数 1、2、3 は整数の中にあり、0、−1、−2 は自然数の外の整数'), note: '$0$ と負の整数は、「整数だけれど、自然数ではない」' },
  ],
  '$0$ は、正の数でも負の数でもない。でも、整数ではある。',
);
export const cls: Sub<{ ns: Num[] }> = {
  kind: {
    k: 'cls',
    name: '数をなかま分けする',
    group: GS,
    sub: '自然数・整数・負の数をえらぶ',
    form: '次の数を、自然数・整数・負の数に分ける\n{0}',
    f: [{ name: '数', keys: ['frac', ','], ops: '+-.', size: 'full' }],
    ex: [vals('cls', ['-4,0,7,-1.5,[2/3],3']), vals('cls', ['5,-[1/2],-8,0.6,0,12']), vals('cls', ['-3,1,-2.4,[6/2]'])],
    note: '数は「,」で区切って、8個まで',
  },
  read(v) {
    const ns = rNs(v.f[0], '数', { least: 2, most: 8, min: -9999, max: 9999 });
    fine(ns, '数');
    return { ns };
  },
  text: ({ ns }) => clip(`なかま分け：${ns.map((n) => T(n.s)).join('、')}`),
  ask: ({ ns }) => ({ text: '次の数の中から、自然数、整数、負の数を、それぞれぜんぶえらぼう。', lines: ns.length > 5 ? [ctr(ns.slice(0, Math.ceil(ns.length / 2)).map((n) => n.s).join('、')), ctr(ns.slice(Math.ceil(ns.length / 2)).map((n) => n.s).join('、'))] : [ctr(ns.map((n) => n.s).join('、'))] }),
  start: () => '自然数・整数・負の数を見分ける',
  make: (t) => {
    const xs: (string | number)[] = [-t.ri(1, 12), t.ri(1, 15), 0, t.pick(['-1.5', '-0.4', '-2.7', '-3.2']), t.pick(['[2/3]', '[3/4]', '-[1/2]', '-[5/3]', '0.8', '2.6'])];
    const more: (string | number)[] = [t.ri(16, 30), -t.ri(13, 20), t.pick(['-[7/4]', '0.05', '[9/2]'])];
    return vals('cls', [csv(t.shuffle([...xs.filter((x) => x !== 0 || t.chance(0.85)), ...more.slice(0, t.ri(0, 2))]))]);
  },
  solve({ ns }) {
    const b = steps();
    const fig = (k: number): Scene => {
      const shown = (n: Num): Zone | null => {
        const z = zoneOf(n);
        return k >= (z === 'num' ? 1 : z === 'nat' ? 2 : 3) ? z : null;
      };
      const balls: Ball[] = ns.map((n, i) => ({ id: `n${i}`, s: n.s, zone: shown(n), hot: k === 4 ? n.v < 0 : k > 0 && shown(n) !== null && k === (zoneOf(n) === 'num' ? 1 : zoneOf(n) === 'nat' ? 2 : 3), dim: k === 4 && n.v >= 0 }));
      return setFig(balls, { tray: true, on: k === 1 ? 'num' : k === 2 ? 'nat' : k === 3 ? 'int' : null }, `数全体の中に整数、整数の中に自然数がある図。${ns.map((n) => `${T(n.s)} は${shown(n) === 'nat' ? '自然数' : shown(n) === 'int' ? '自然数でない整数' : shown(n) === 'num' ? '整数でない数' : 'まだ分けていない'}`).join('、')}${k === 4 ? `。負の数を光らせている` : ''}`);
    };
    const L = (f: (n: Num) => boolean): string[] => ns.filter(f).map((n) => n.s);
    const non = L((n) => n.q.d !== 1),
      nat = L((n) => zoneOf(n) === 'nat'),
      rest = L((n) => zoneOf(n) === 'int'),
      int = L((n) => n.q.d === 1),
      neg = L((n) => n.v < 0);
    const say = (xs: readonly string[]): string => (xs.length ? listT(xs) : 'なし');
    const row = (name: string, xs: readonly string[]): ReturnType<typeof ctr> => ctr(`"${name}："${xs.length ? xs.join('、') : 'なし'}`);
    b.start(ns.length > 6 ? [ctr(ns.slice(0, 4).map((n) => n.s).join('、')), ctr(ns.slice(4).map((n) => n.s).join('、'))] : ctr(ns.map((n) => n.s).join('、')), { label: '問題', desc: '数全体の中に整数があり、整数の中に自然数がある', goal: 'まず、整数でない数を外へ出す', fig: fig(0) });
    const trick = ns.find((n) => n.q.d === 1 && n.s.includes('['));
    b.add(row('整数でない数', non), {
      label: '整数でない数を分ける',
      goal: '小数や分数で表す数を、整数の外に置く',
      desc: non.length ? `${listT(non)} は、整数と整数の間にある数${trick ? `。$${trick.s}$ は、わりきれて $${dMx(trick.q)}$ なので整数` : ''}` : '小数や分数の形の数は、ない',
      why: why('整数って、どんな数？', '…、$-3$、$-2$、$-1$、$0$、$1$、$2$、$3$、… のように、**1 おきにならぶ数**。小数や分数で表す、間の数は入らない。', [{ text: '負の数でも、$-3$ のような数は整数。$-1.5$ は、$-2$ と $-1$ の間にあるので、整数ではない。' }], '分数の形でも、$[6/3]=2$ のようにわりきれるものは整数。'),
      quiz: non.length ? choose('整数でない数は、どれ？', say(non), [rest.length || neg.length ? [say(neg), '負の数の中にも、整数があるよ'] : null, [say([...non, ...(ns.some((n) => n.v === 0) ? ['0'] : nat.slice(0, 1))]), ns.some((n) => n.v === 0) ? '$0$ は、整数に入るかな' : '1 おきにならぶ数は、整数だよ'], non.length > 1 ? [say(non.slice(0, 1)), 'ほかにも、小数や分数で表す数はないかな'] : null]) : [],
      fig: fig(1),
    });
    b.add(row('自然数', nat), {
      label: '自然数を分ける',
      goal: '整数の中から、正の整数を見つける',
      desc: `自然数は、$1$、$2$、$3$、… の**正の整数**${ns.some((n) => n.v === 0) ? '。$0$ は入らない' : ''}`,
      why: WHY_ZERO,
      quiz: chooseSet('自然数は、どれ？', say(nat), [ns.some((n) => n.v === 0) ? [say([...nat, '0']), '$0$ は、自然数に入れないよ'] : null, rest.length ? [say([...nat, ...rest.filter((x) => x !== '0')]), '負の整数は、自然数かな'] : null, [say(L((n) => n.v > 0)), '小数や分数は、自然数かな'], [say(int), '正の整数だけをえらぼう']]),
      fig: fig(2),
    });
    b.add(row('整数', int), {
      label: '整数をまとめる',
      goal: '自然数に、0 と負の整数を合わせる',
      desc: rest.length ? `残りの ${listT(rest)} は、自然数ではないけれど整数` : '整数は、いまの自然数だけ',
      why: why('負の数も、整数に入れるの？', '**負の整数・0・正の整数（自然数）を、合わせて整数**という。', [{ fig: fig(3), note: '自然数の外にあって、整数の中にあるのが、$0$ と負の整数' }], '「整数をえらべ」と言われたら、負の整数と $0$、それに自然数も入れる。'),
      quiz: choose('整数は、ぜんぶでどれ？', say(int), [nat.length && rest.length ? [say(nat), '$0$ や負の整数も、整数のなかまだよ'] : null, rest.length && nat.length ? [say(rest), '自然数も、整数のなかまだよ'] : null, [say(ns.map((n) => n.s)), '間にある、小数や分数の数は入らないよ']]),
      fig: fig(3),
    });
    b.add(row('負の数', neg), {
      label: '負の数をえらぶ',
      goal: '符号が − の数を、ぜんぶさがす',
      desc: '負の数は、$0$ より小さい数。整数でも、小数や分数でもよい',
      why: why('負の数は、どの集まりにあるの？', '負の数は、**整数の中にも、外にもある**。符号だけで決まる。', [{ text: `$-3$ は負の整数。$-1.5$ は、整数ではない負の数。どちらも「負の数」だね。` }]),
      quiz: neg.length ? choose('負の数は、どれ？', say(neg), [neg.some((x) => non.includes(x)) && neg.some((x) => !non.includes(x)) ? [say(neg.filter((x) => !non.includes(x))), '整数でない負の数もあるよ'] : null, ns.some((n) => n.v === 0) ? [say([...neg, '0']), '$0$ は、正の数でも負の数でもないよ'] : null, [say(rest), '符号が − の数を、もう一度さがそう'], ['なし', '符号を見てみよう']]) : [],
      fig: fig(4),
    });
    return b.done({ answer: `自然数：${say(nat)}\n整数：${say(int)}\n負の数：${say(neg)}`, check: '自然数にえらんだ数は、すべて整数にも入っている。$0$ があれば、整数だけに入っている', doneGoal: 'なかま分けができた！' });
  },
};

type SetK = 'nat' | 'int' | 'num';
type OpK = 'add' | 'sub' | 'mul' | 'div';
const SN: Record<SetK, string> = { nat: '自然数', int: '整数', num: '数全体' };
const ON: Record<OpK, [string, string, string]> = { add: ['加法', 'たし算', '+'], sub: ['減法', 'ひき算', '-'], mul: ['乗法', 'かけ算', '×'], div: ['除法', 'わり算', '÷'] };
/** はじめの2つは、うまくいく例。bad があれば、集まりの外に出る例 */
const EX: Record<SetK, Record<OpK, { ok: [string, string][]; bad?: [string, string] }>> = {
  nat: { add: { ok: [['3', '5'], ['12', '9']] }, sub: { ok: [['5', '3'], ['9', '2']], bad: ['3', '5'] }, mul: { ok: [['3', '4'], ['7', '6']] }, div: { ok: [['6', '3'], ['8', '4']], bad: ['5', '2'] } },
  int: { add: { ok: [['3', '-5'], ['-4', '-6']] }, sub: { ok: [['3', '5'], ['-4', '-6']] }, mul: { ok: [['-3', '4'], ['-2', '-6']] }, div: { ok: [['-6', '3'], ['8', '-4']], bad: ['-5', '2'] } },
  num: { add: { ok: [['-1.5', '4'], ['[1/2]', '-3']] }, sub: { ok: [['2', '3.5'], ['-1', '-0.5']] }, mul: { ok: [['-1.5', '2'], ['[1/2]', '-3']] }, div: { ok: [['5', '2'], ['1', '-3']] } },
};
const CAN = (s: SetK, o: OpK): boolean => !EX[s][o].bad;
export const set: Sub<{ s: SetK; o: OpK }> = {
  kind: {
    k: 'set',
    name: '集合と四則計算',
    group: GS,
    sub: 'いつも計算できるかを調べる',
    form: '{a}の範囲で、{b}は、いつもできる？',
    f: [],
    o: [
      { name: '数の集合', items: (['nat', 'int', 'num'] as const).map((k) => ({ v: k, t: SN[k] })) },
      { name: '計算', items: (['add', 'sub', 'mul', 'div'] as const).map((k) => ({ v: k, t: `${ON[k][0]}（${ON[k][1]}）` })) },
    ],
    ex: [vals('set', [], ['nat', 'sub']), vals('set', [], ['int', 'div']), vals('set', [], ['int', 'sub']), vals('set', [], ['num', 'div'])],
    note: '除法では、0 でわることは考えない',
  },
  read: (v) => ({ s: rOpt(v, 0, ['nat', 'int', 'num']), o: rOpt(v, 1, ['add', 'sub', 'mul', 'div']) }),
  text: ({ s, o }) => `${SN[s]}の範囲で、${ON[o][0]}はいつもできるか`,
  ask: ({ s, o }) => ({ text: `${SN[s]}の集合の中だけで考える。どんな2つの数をえらんでも、${ON[o][0]}（${ON[o][1]}）の答えは、いつも${SN[s]}になるかな。${o === 'div' ? '$0$ でわることは考えない。' : ''}` }),
  start: ({ s }) => `答えが、いつも${SN[s]}になるかを調べる`,
  make: (t) => vals('set', [], weigh(t, [[3, ['nat', 'sub']], [3, ['nat', 'div']], [2, ['int', 'div']], [2, ['int', 'sub']], [1, ['nat', 'add']], [1, ['nat', 'mul']], [1, ['int', 'add']], [1, ['int', 'mul']], [1, ['num', 'div']], [1, ['num', 'sub']]])),
  solve({ s, o }) {
    const b = steps();
    const { ok, bad } = EX[s][o];
    const sym = ON[o][2];
    const val = (x: string): ReturnType<typeof Q> => {
      const m = /^(-?)\[(\d+)\/(\d+)\]$/.exec(x);
      return m ? Q(Number(m[2]) * (m[1] ? -1 : 1), Number(m[3])) : Q(Math.round(Number(x) * 10), 10);
    };
    const f = { add: qadd, sub: qsub, mul: qmul, div: qdiv }[o];
    const show = (x: string, y: string): { q: ReturnType<typeof Q>; r: string; ex: string } => {
      const q = f(val(x), val(y)),
        fr = x.includes('[') || y.includes('[') || o === 'div';
      return { q, r: fr ? nMx(q) : dMx(q), ex: `${x.startsWith('-') ? `(${x})` : x}${sym}${y.startsWith('-') ? `(${y})` : y}` };
    };
    const zq = (q: { n: number; d: number }): Zone => (q.d !== 1 ? 'num' : q.n > 0 ? 'nat' : 'int');
    const fig = (p: [string, string] | null, res: boolean): Scene => {
      const balls: Ball[] = p ? [{ id: 'x', s: p[0], zone: zq(val(p[0])) }, { id: 'y', s: p[1], zone: zq(val(p[1])) }] : [];
      if (p && res) {
        const r = show(p[0], p[1]);
        balls.push({ id: 'r', s: r.r, zone: zq(r.q), hot: true });
      }
      return setFig(balls, { on: s }, p ? `${SN[s]}の集合。${T(show(p[0], p[1]).ex)}${res ? ` = ${T(show(p[0], p[1]).r)}` : ''}` : `数全体の中に整数、整数の中に自然数がある図。${SN[s]}を光らせている`);
    };
    const e1 = show(...ok[0]),
      e2 = show(...ok[1]);
    const Sname = SN[s];
    b.start(ctr(`"${Sname}"${sym}"${Sname}"`), { label: '問題', desc: `${Sname === '数全体' ? '数全体は、小数や分数、負の数もふくめた、すべての数' : `「${Sname}の集合」は、${Sname}をぜんぶ集めたもの`}`, goal: `答えが、${Sname}の中に入るかを見る`, why: why('「集合」って、何？', '**はっきりした条件で集めた、ものの集まり**を集合という。', [{ fig: fig(null, false), note: '自然数の集合は、整数の集合の中に入っている。整数の集合は、数全体の中に入っている' }]), fig: fig(null, false) });
    b.add(ctr(`${e1.ex}=#c{${e1.r}}`), {
      label: 'まず、例でためす',
      goal: '数をあてはめて、答えを見る',
      desc: `$${e1.r}$ は${Sname}。この例では、答えも${Sname}の中に入った`,
      why: why('1つできたら、「いつもできる」？', '「いつも」と言うには、**どんな2つの数でも**できないといけない。1つの例だけでは決められない。', [{ text: 'うまくいかない例が **1つでも** 見つかれば、「いつもできるとはかぎらない」と言える。' }]),
      quiz: choose('この1つの例だけで、「いつもできる」と言える？', '言えない', [['言える', 'ほかの数でも、かならずそうなるかな']]),
      fig: fig(ok[0], true),
    });
    if (bad) {
      const e3 = show(...bad);
      const out = zq(e3.q) === 'num' ? '整数ではない数' : '負の数';
      b.add(ctr(`${e3.ex}=#e{${e3.r}}`), {
        label: 'できない例をさがす',
        goal: `答えが${Sname}にならない例をさがす`,
        desc: `$${e3.r}$ は${out}。${Sname}の外に出てしまった！`,
        why: why('どうやって、例をさがすの？', o === 'sub' ? '**小さい数から大きい数をひく**と、答えが $0$ より小さくなる。' : '**わりきれない2つの数**をえらぶと、答えが整数にならない。', [{ lines: [ctr(`${e1.ex}=${e1.r}`), ctr(`${e3.ex}=${e3.r}`)], note: `上は${Sname}になる例、下はならない例` }]),
        quiz: choose(`答えが${Sname}にならないのは、どれ？`, M(e3.ex), [[M(e1.ex), `答えは $${e1.r}$。${Sname}だよ`], [M(e2.ex), `答えは $${e2.r}$。${Sname}だよ`]]),
        fig: fig(bad, true),
      });
    } else {
      const reason: Record<OpK, string> = {
        add: s === 'nat' ? '数えた数どうしを合わせても、また数えられる数になる' : s === 'int' ? '整数の目もりから、整数の分だけ進むと、また整数の目もりに着く' : 'どんな2つの数でも、たした答えの数がある',
        sub: s === 'int' ? '整数の目もりから、整数の分だけもどっても、また整数の目もりに着く。$0$ より左にも、負の整数がある' : '負の数があるので、どんな2つの数でも、ひいた答えの数がある',
        mul: s === 'num' ? 'どんな2つの数でも、かけた答えの数がある' : `同じ${Sname}を何回もたすことと同じなので、答えも${Sname}になる`,
        div: '分数があるので、わりきれないときも、答えを1つの数で表せる',
      };
      b.add(ctr(`${e2.ex}=#c{${e2.r}}`), {
        label: 'ちがう例でもためす',
        goal: `答えが${Sname}の外に出ないかを調べる`,
        desc: `$${e2.r}$ も${Sname}。外に出る例は、見つからない`,
        why: why(`なぜ、いつも${Sname}になるの？`, reason[o] + '。', [{ text: s === 'nat' ? `$${show(...ok[0]).ex}$ も $${show(...ok[1]).ex}$ も、答えは自然数だったね。` : o === 'div' ? '整数だけで考えると、$5÷2$ の答えは無い。分数や小数まで広げると、$[5/2]$ と答えられる。数の範囲を広げると、できる計算がふえる。' : s === 'int' ? '自然数だけだと $3-5$ はできない。負の整数まで広げたので、いつもできるようになった。' : '数全体なら、答えが外に出ることはない。' }]),
        quiz: choose(`$${e2.ex}$ の答えは、${Sname}の中に入る？`, '入る', [['入らない', `答えは $${e2.r}$。どの集まりに入るかな`]]),
        fig: fig(ok[1], true),
      });
    }
    const can = CAN(s, o);
    const cells = (['nat', 'int', 'num'] as const).map((x) => (['add', 'sub', 'mul', 'div'] as const).map((y) => (CAN(x, y) ? '○' : '×')));
    const hot: [number, number] = [['nat', 'int', 'num'].indexOf(s), ['add', 'sub', 'mul', 'div'].indexOf(o)];
    b.add(ctr(can ? '"いつもできる"→○' : '"いつもできるとはかぎらない"→×'), {
      label: 'まとめる',
      goal: '調べたことから、結論を出す',
      desc: `表の中の、色のついたますが、いま調べた所。○ はいつもできる、× はできないことがある`,
      why: why('数を広げると、なぜ ○ がふえるの？', '**負の数**を考えると、ひき算がいつもできる。**分数**を考えると、わり算もいつもできる。', [{ fig: setTable(cells, null, '四則がいつもできるかの表。自然数は加法と乗法だけ、整数は除法のほか、数全体はすべてできる'), note: '下の段へ行くほど（数の範囲が広いほど）、○ がふえる。除法は、$0$ でわる場合をのぞく' }]),
      quiz: choose(`${Sname}の範囲で、${ON[o][0]}は？`, can ? 'いつもできる' : 'いつもできるとはかぎらない', [[can ? 'いつもできるとはかぎらない' : 'いつもできる', can ? `答えが${Sname}にならない例は、あったかな` : 'できない例が、1つ見つかったね'], ['1回もできない', 'できる例もあったよ']]),
      fig: setTable(cells, hot, `四則がいつもできるかの表。${Sname}の${ON[o][0]}は ${can ? '○' : '×'}`),
    });
    const e3 = bad ? show(...bad) : null;
    return b.done({ answer: can ? 'いつもできる' : `いつもできるとはかぎらない（$${e3!.ex}=${e3!.r}$）`, check: can ? `$${e1.ex}=${e1.r}$、$${e2.ex}=${e2.r}$。どちらの答えも${Sname}` : `$${e3!.ex}$ の答え $${e3!.r}$ は、${Sname}ではない。できない例が1つあれば、「いつも」とは言えない`, doneGoal: 'いつもできるかが分かった！' });
  },
};
