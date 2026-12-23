/* 比を使う問題（その3）：いっしょに2倍・3倍になる2つの量（ガソリンと道のり、針金の長さと重さ、時間と枚数）。
 * 教科書の「比例式の利用」で、材料を混ぜる問題とならんで、よく出る形 */
import { Q, qdiv, qmul, type Rat } from '../../core/rational.ts';
import type { Scene } from '../../figure/scene.ts';
import { why } from '../../kit/build.ts';
import { ctr } from '../../kit/line.ts';
import { until } from '../../kit/rng.ts';
import { Story } from '../../kit/story.ts';
import { rOpt, vals } from '../../kit/vals.ts';
import { K, X, about, askProp, bd, nan, nd, num, propMx, rPos, rootOf, sp, td, type Prop, type Word } from './base.ts';
import { dual } from './figs.ts';
import { solveProp } from './prop.ts';

const PAIRS = {
  car: { t: 'ガソリンと道のり', a: 'ガソリンの量', ua: 'L', b: '走る道のり', ub: 'km', na: 'ガソリン', nb: '道のり' },
  wire: { t: '針金の長さと重さ', a: '針金の長さ', ua: 'm', b: '針金の重さ', ub: 'g', na: '長さ', nb: '重さ' },
  copy: { t: '印刷の時間と枚数', a: '印刷する時間', ua: '分', b: '印刷する枚数', ub: '枚', na: '時間', nb: '枚数' },
} as const;
type PairK = keyof typeof PAIRS;
interface ProP {
  t: PairK;
  a: Rat;
  b: Rat;
  c: Rat;
  /** 分かっているのは、前の量（a）か、後ろの量（b）か */
  given: 'a' | 'b';
}
const q = (n: Rat, unit: string): string => `$${nd(n)}$ ${sp(unit)}`;
/** stage 0 は、分かっている組だけ。1 は x の入った組も。2 は答え入り。小さいほうの組を左にかく */
function proFig(p: ProP, stage: 0 | 1 | 2, x: Rat): Scene {
  const M = PAIRS[p.t];
  const [ta, tb] = p.given === 'a' ? [p.c, x] : [x, p.c];
  const v = stage === 2 ? nd(x) : 'x';
  const first = { p: num(p.b), top: nd(p.a), bot: nd(p.b) };
  const second = { p: num(tb), top: p.given === 'a' ? nd(ta) : v, bot: p.given === 'b' ? nd(tb) : v, ...(p.given === 'a' ? { bPen: 'a' as const } : { tPen: 'a' as const }), hot: true };
  const list = stage ? (num(tb) < num(p.b) ? [second, first] : [first, second]) : [first];
  const unit = (u: string): string => (/[A-Za-z]/.test(u) ? `'${u}'` : u);
  return dual([`${M.na}(${unit(M.ua)})`, `${M.nb}(${unit(M.ub)})`], list, {});
}
export const proW: Word<ProP> = {
  kind: {
    k: 'pro',
    name: 'いっしょにふえる量',
    group: '比を使う問題',
    sub: 'ガソリン8Lで120km。20Lでは何km？',
    form: '{a}\n{0} で {1} のとき、\n{b}が {2} なら、\nもう一方は？',
    f: [{ name: '前の量', ops: '.', size: 's' }, { name: '後ろの量', ops: '.', size: 's' }, { name: 'もう1つの組の、分かっている量', ops: '.', size: 's' }],
    o: [
      { name: '場面', items: Object.entries(PAIRS).map(([v, m]) => ({ v, t: `${m.na}（${m.ua}）と${m.nb}（${m.ub}）` })) },
      { name: '分かっているもの', items: [{ v: 'a', t: '前の量' }, { v: 'b', t: '後ろの量' }] },
    ],
    ex: [vals('pro', [8, 120, 20], ['car', 'a']), vals('pro', [3, 240, 400], ['wire', 'b']), vals('pro', [3, 75, 8], ['copy', 'a'])],
    note: '「前の量」は、先に書いてあるほう（ガソリンと道のりなら、ガソリン）',
  },
  make: (t) =>
    until(() => {
      const k = t.pick(Object.keys(PAIRS) as PairK[]),
        given = t.pick(['a', 'b'] as const);
      const a = t.ri(2, k === 'car' ? 15 : 9),
        c = t.ri(2, k === 'car' ? 40 : 20);
      const b = k === 'car' ? a * t.ri(12, 25) : k === 'wire' ? t.ri(6, 60) * 5 : t.ri(6, 60) * 5;
      const d = (b * c) / a;
      /* 1つ分がきれいに割り切れる問題ばかりだと、比例式のよさが見えない。だから、b÷a は割り切れなくてもよい */
      if (a === c || !Number.isInteger(d) || d > 900 || d === c || a === b) return null;
      return vals('pro', [a, b, given === 'a' ? c : d], [k, given]);
    }),
  read: (v) => ({ t: rOpt(v, 0, Object.keys(PAIRS) as PairK[]), given: rOpt(v, 1, ['a', 'b'] as const), a: rPos(v.f[0], '前の量', 100000), b: rPos(v.f[1], '後ろの量', 100000), c: rPos(v.f[2], '分かっている量', 1e6) }),
  text: ({ t, a, b, c, given }) => {
    const M = PAIRS[t];
    return `${M.t}：${td(a)}${M.ua}で${td(b)}${M.ub}、${td(c)}${given === 'a' ? M.ua : M.ub}では？`;
  },
  ask: ({ t, a, b, c, given }) => {
    const M = PAIRS[t];
    const text = {
      car: `${q(a, 'L')}のガソリンで ${q(b, 'km')}走る自動車がある。${given === 'a' ? `${q(c, 'L')}では、${nan('km')}走るだろう？` : `${q(c, 'km')}走るには、ガソリンは${nan('L')}いるだろう？`}`,
      wire: `長さ ${q(a, 'm')}の重さが ${q(b, 'g')}の針金がある。${given === 'a' ? `この針金 ${q(c, 'm')}の重さは、${nan('g')}だろう？` : `この針金の重さが ${q(c, 'g')}のとき、長さは${nan('m')}だろう？`}`,
      copy: `${q(a, '分')}間に ${q(b, '枚')}印刷できるプリンターがある。${given === 'a' ? `${q(c, '分')}間では、${nan('枚')}印刷できるだろう？` : `${q(c, '枚')}印刷するには、${nan('分')}かかるだろう？`}`,
    }[t];
    return { text: text.replace(/ {2,}/g, ' ').replace(/何 (km|L|g|m) (?=だろう)/, '何 $1 '), alt: `${M.t}の問題` };
  },
  start: ({ t, given }) => `${given === 'a' ? PAIRS[t].b : PAIRS[t].a}を求める`,
  fig: true,
  solve(p) {
    const M = PAIRS[p.t],
      ord = `${M.na}：${M.nb}`;
    const [what, unit] = p.given === 'a' ? [M.b, M.ub] : [M.a, M.ua],
      [known, ku] = p.given === 'a' ? [M.a, M.ua] : [M.b, M.ub];
    const x1 = X(1);
    const P: Prop = p.given === 'a' ? [K(p.a), K(p.b), K(p.c), x1] : [K(p.a), K(p.b), x1, K(p.c)];
    const x = rootOf(P)!;
    const s = new Story();
    s.draw(proFig(p, 0, x), { desc: `上の数直線が${M.na}、下が${M.nb}。${q(p.a, M.ua)}と ${q(p.b, M.ub)}が、同じ場所にならぶ` });
    s.let(what, unit, {
      fig: proFig(p, 1, x),
      desc: `$${nd(p.c)}$ ${sp(ku)}と同じ場所にある数が、求める数`,
      ng: [[known, `${known}は $${nd(p.c)}$ ${sp(ku)}と、もう分かっているよ`], [`はじめの組の、${p.given === 'a' ? M.nb : M.na}`, `それは ${q(p.given === 'a' ? p.b : p.a, unit)}と、もう分かっているよ`]],
      why: why('なぜ、比例式が使えるの？', `${M.na}が2倍、3倍になると、${M.nb}も2倍、3倍になる。だから、**${M.na}と${M.nb}の比は、いつも同じ**。`, [
        { text: `$${nd(p.a)}$ ${sp(M.ua)}で $${nd(p.b)}$ ${sp(M.ub)}なら、2倍の $${nd(qmul(p.a, Q(2)))}$ ${sp(M.ua)}で $${nd(qmul(p.b, Q(2)))}$ ${M.ub}。` },
        { lines: ctr(`${nd(p.a)}:${nd(p.b)}=${nd(qmul(p.a, Q(2)))}:${nd(qmul(p.b, Q(2)))}`), note: '両方に 2 をかけただけだから、等しい比' },
      ]),
    });
    s.equate(ctr(propMx(P, ['a', 'b', 'a', 'b'])), {
      label: '比例式をつくる',
      goal: `「${ord}」の比を2つ作って、＝ でむすぶ`,
      same: `${M.na}と${M.nb}の比`,
      desc: `どちらの比も「#a{${M.na}}：#b{${M.nb}}」の順にそろえる`,
      quiz: askProp(`「${ord}」の比で、比例式を作ると？`, P, [
        [[P[0], P[1], P[3], P[2]], `右の比の順が逆だよ。左が「${ord}」なら、右も同じ順にしよう`],
        [p.given === 'a' ? [P[0], P[2], x1, P[1]] : [P[0], x1, P[3], P[1]], `数直線の、たてにならんだ組で比を作ろう。$${nd(p.a)}$ ${sp(M.ua)}と組になるのは、どれかな？`],
      ]),
      why: why('この式は、どこから来たの？', '数直線の**たてにならんだ組**が、そのまま1つの比になる。', [{ fig: proFig(p, 1, x), note: `1つの組が $${nd(p.a)}:${nd(p.b)}$、もう1つの組が $${p.given === 'a' ? `${nd(p.c)}:x` : `x:${nd(p.c)}`}$` }], `「${ord}」と「${M.nb}：${M.na}」を、まぜないように。`),
    });
    solveProp(s.b, P, { fold: true });
    s.answer(`${what}は **${bd(x)} ${unit}**${about(x, unit)}`, { desc: `$x$ は、${what}`, fig: proFig(p, 2, x) });
    /* たしかめは、比例式を使わずに「1つ分」から計算する */
    const one = qdiv(p.b, p.a),
      far = p.given === 'a' ? x : p.c,
      near = p.given === 'a' ? p.c : x;
    return s.done({ check: `1 ${sp(M.ua)}あたりでは $${nd(p.b)}÷${nd(p.a)}=${nd(one)}$（${M.ub}）。$${nd(one)}×${nd(near)}=${nd(far)}$（${M.ub}）で、ちゃんと合う！` });
  },
};
