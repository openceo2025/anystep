/* 速さ・時間・道のりの問題（前半）。進む人が、図の中でじっさいに動く。
 *   chase 先に出た人に追いつく   meet 向かい合って出会う   pond 池のまわりを回る
 * 後半（往復・とちゅうで速さが変わる・おくれる早い）は speed2.ts。 */
import { Q, qadd, qdiv, qmul, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { LinEq } from '../../kit/algebra.ts';
import { choose, why } from '../../kit/build.ts';
import { until } from '../../kit/rng.ts';
import { Story, askEq, askExp, askSame, name, whyFit } from '../../kit/story.ts';
import type { Why } from '../../kit/theme.ts';
import { rInt, rOpt, vals } from '../../kit/vals.ts';
import { PW, Pond, Road, StepTable, at, bars, brace, sheet, type Mover } from '../../figure/story.ts';
import { seg, txt, type El, type Pen, type Scene } from '../../figure/scene.ts';
import { about, nd, num as val, nx, type Word } from './word.ts';

/* ---- 共通 ---- */

/** 速さ（分速 m）から、歩く・自転車・車の絵をえらぶ */
export const byM = (v: number): Mover => (v <= 135 ? 'walk' : v <= 420 ? 'bike' : 'car');
/** 時間 → 「7.5 分」（記法つき）と、「7 分 30 秒」（答えのかっこの中に書く。とちゅうで行が変わらないように、地の文の数字で） */
export function minutes(q: Rat): { main: string; sec: string } {
  const main = `$${nd(q)}$ 分`;
  const s = qmul(q, Q(60));
  if (q.d === 1 || s.d !== 1) return { main, sec: '' };
  const m = Math.floor(q.n / q.d);
  return { main, sec: `${m ? `${m}\u00a0分\u00a0` : ''}${s.n - m * 60}\u00a0秒` };
}
/** 1分・2分・3分…と進むときの、道のりの表 */
function growTable(v: number): Scene {
  const T = new StepTable('gt', [['時間（分）', '1', '2', '3', '…', 'x'].map((q) => ({ v: q })), [{ v: '"道のり（m）"' }, ...[1, 2, 3].map((k) => ({ v: `${v * k}` })), { v: '…' }, { v: nx(v), pen: 'a' as Pen, bold: true, fill: 'a' as Pen }]], { head: 'col' });
  return sheet(`分速 ${v}m で進むときの、時間と道のりの表`, [(y) => T.at(9, { y })]);
}
export const whyDist = (v: number, who: string): Why =>
  why('道のりは、なぜかけ算なの？', `道のり ＝ 速さ × 時間。分速は「**1分間に進む道のり**」のこと。`, [{ fig: growTable(v), note: `${who}は、1分ごとに $${v}$ m ずつ進む。$x$ 分なら、$${v}×x=${nx(v)}$（m）` }], '「み・は・じ」の図を思い出せなくても、「1分で $' + v + '$ m、2分では？」と考えれば、かけ算だと分かる。');

/** 2人の速さ・時間・道のりの表 */
const speedTable = (names: [string, string], v: [string, string], t: [string, string], d: [string, string], order: [number, number, number, number]): StepTable =>
  new StepTable(
    'w',
    [
      ['', ...names],
      ['"分速（m）"', ...v],
      ['時間（分）', { v: t[0], at: order[0] }, { v: t[1], at: order[1] }],
      ['"道のり（m）"', { v: d[0], at: order[2] }, { v: d[1], at: order[3] }],
    ],
    { head: 'both', rowH: 26 },
  );
const mul = (v: number | string, e: string): string => (/[+-]/.test(e) ? `${v}(${e})` : /^[a-z]/.test(e) ? `${v}${e}` : `${v}×${e}`);

/* ---- chase：追いつく ---- */

interface Chase {
  t: number;
  v1: number;
  v2: number;
  L: number | null;
}
export const chase: Word<Chase> = {
  kind: {
    k: 'chase',
    name: '追いつく',
    group: '速さ・時間・道のり',
    sub: '先に出た人を追いかける',
    form: '弟が家を出た {0} 分後に、\n姉が同じ道を追いかける。\n弟は分速 {1} m、\n姉は分速 {2} m。\n行き先までの道のりは {3} m',
    f: [
      { name: '何分あとに出発したか', ops: '', size: 's' },
      { name: '弟の分速', ops: '', size: 's' },
      { name: '姉の分速', ops: '', size: 's' },
      { name: '行き先までの道のり', ops: '', size: 'm' },
    ],
    ex: [vals('chase', [10, 60, 160, '']), vals('chase', [12, 70, 210, 1500]), vals('chase', [10, 60, 80, 1800])],
    note: '行き先までの道のりは、空けておいてもよい。入れると、着く前に追いつけるかも調べる',
  },
  make: (t) =>
    until(() => {
      const v1 = t.pick([50, 60, 60, 65, 70, 70, 75, 80]),
        v2 = t.pick([80, 90, 100, 120, 150, 160, 180, 200, 210, 220, 240]),
        d = t.ri(3, 16);
      if (v2 <= v1 * 1.15 || (v1 * d) % (v2 - v1)) return null;
      const x = (v1 * d) / (v2 - v1),
        D = v2 * x;
      if (x < 2 || x > 30 || D > 4000) return null;
      const r = t.rng();
      const L = r < 0.55 ? '' : r < 0.86 ? Math.ceil((D * (1.1 + t.rng() * 0.5)) / 100) * 100 : Math.max(Math.ceil((v1 * d) / 100) * 100 + 100, Math.floor((D * 0.8) / 100) * 100);
      if (L !== '' && Math.abs(L - D) < 50) return null;
      return vals('chase', [d, v1, v2, L]);
    }),
  read: (v) => {
    const t = rInt(v.f[0], '何分あとに出発したか', { min: 1, max: 1000 }),
      v1 = rInt(v.f[1], '弟の分速', { min: 1, max: 10000 }),
      v2 = rInt(v.f[2], '姉の分速', { min: 1, max: 10000 }),
      L = v.f[3].length ? rInt(v.f[3], '行き先までの道のり', { min: 1, max: 1000000 }) : null;
    if (v1 === v2) throw new UserError('2人の速さが同じだと、いつまでも追いつきません。ちがう速さにしてください');
    if (L !== null && v1 * t >= L) throw new UserError('姉が出発する前に、弟が行き先に着いてしまいます。行き先までの道のりを長くしてください');
    return { t, v1, v2, L };
  },
  text: (p) => `${p.t}分先に出た分速${p.v1}mの弟を、分速${p.v2}mで追いかける${p.L ? `（道のり${p.L}m）` : ''}`,
  ask: ({ t, v1, v2, L }) => `弟が家を出発して、${L ? `$${L}$ m はなれた駅へ` : ''}分速 $${v1}$ m で進んだ。その $${t}$ 分後に、姉が分速 $${v2}$ m で、同じ道を追いかけた。${L ? '姉は、弟が駅に着くまでに追いつける？ 追いつけるなら、姉が出発してから何分後？' : '姉が弟に追いつくのは、姉が出発してから何分後？'}`,
  start: ({ L }) => (L ? '駅に着くまでに追いつけるか、調べる' : '姉が出発してから何分後に追いつくかを求める'),
  solve(p) {
    const { t, v1, v2, L } = p,
      s = new Story();
    /* v1(x+t) = v2·x → x = v1·t ÷ (v2−v1) */
    const x = qdiv(Q(v1 * t), Q(v2 - v1)),
      D = qmul(Q(v2), x),
      slow = x.n < 0,
      late = !slow && L !== null && val(D) > L;
    const X = slow ? t : val(x),
      reach = slow ? v1 * (t + X) : val(D);
    const len = L !== null ? Math.max(L, reach) : reach * 1.16;
    const places = [{ name: '家', icon: 'house' as const }, L !== null ? { name: '駅', icon: 'bldg' as const, at: L } : null].filter((p) => p !== null);
    const R = new Road('r', { len, lanes: 2, laneH: 68, places: L !== null && L < len ? [{ name: '家', icon: 'house' }, { name: '駅', icon: 'bldg', at: L }] : places });
    /* 解いている間は、駅をかかない道を使う。追いつく所と駅がいっしょに見えると、追いつけるかどうかが、解く前に分かってしまう */
    const R2 = L === null ? R : new Road('r', { len: reach * 1.16, lanes: 2, laneH: 68, places: [{ name: '家', icon: 'house' }] });
    const xt = `x+${t}`,
      d1 = `${v1}(${xt})`,
      d2 = nx(v2);
    const T = speedTable(['弟', '姉'], [String(v1), String(v2)], [xt, 'x'], [d1, d2], [2, 1, 3, 4]);
    const alt = `家から同じ道を進む弟と姉。弟が${t}分先に出発した`;
    /** 姉が出発してから tm 分後のようす */
    const road = (tm: number, lab: 0 | 1 | 2 | 3 | 4 | 5, cap: number = Infinity, R: Road = R2): El[] => {
      const a = Math.min(cap, v1 * (t + tm)),
        b = Math.min(cap, v2 * tm),
        h = Math.min(cap, v1 * t);
      const els: El[] = [];
      if (lab <= 1) els.push(...R.path('a1', 0, h, 0, `"先に" ${t} 分`, { pen: 'c' }));
      else if (lab === 2 && R.X(a) - R.X(0) < 76) els.push(...R.path('a1', 0, h, 0, '', { pen: 'c' }), ...R.path('a2', h, a, 0, '', { pen: 'a' }), txt('r-al', at(R.X(0) + 40, R.Y(0) + 13), `(${xt}) 分`, { size: 13.5, pen: 'c', bold: true }), ...R.path('b', 0, b, 1, '', { pen: 'a' }));
      else if (lab === 2) els.push(...R.path('a1', 0, h, 0, `${t} 分`, { pen: 'c' }), ...R.path('a2', h, a, 0, tm > X * 0.25 ? '#a{x} 分' : '', { pen: 'a' }), ...R.path('b', 0, b, 1, tm > X * 0.25 ? '#a{x} 分' : '', { pen: 'a' }));
      else {
        /* 分数の道のりは、たてに長くて姉の名前に重なる。表のほうに出ているので、道には書かない */
        const v5 = nd(D).includes('[') ? '' : `${nd(D)} 'm'`;
        const la = lab === 5 ? v5 : `${d1} 'm'`,
          lb = lab === 5 ? v5 : lab >= 4 ? `${d2} 'm'` : '';
        els.push(...R.path('a1', 0, h, 0, '', { pen: 'c' }), ...R.path('a2', h, a, 0, '', { pen: 'c' }), txt('r-al', at(Math.max(R.X(0) + 34, (R.X(0) + R.X(a)) / 2), R.Y(0) + 13), la || '…', { size: 13.5, pen: 'c', bold: true }), ...R.path('b', 0, b, 1, lb, { pen: 'd' }));
      }
      els.push(...R.walk('p', a, 0, { name: '弟', pen: 'c', by: byM(v1) }), ...R.walk('q', b, 1, { name: '姉', pen: 'd', by: byM(v2) }));
      if (lab >= 2 && tm >= X - 1e-9 && !slow) els.push(seg('r-same', at(R.X(a), R.Y(0) + 5), at(R.X(a), R.Y(1) - 47), { pen: 'b', w: 2, dash: true, enter: 'fade' }));
      return els;
    };
    const fig = (n: number, tm: number = X): Scene =>
      sheet(`${alt}${['', '', '。追いつくまでの時間は、姉が x 分、弟が（x+' + t + '）分', '。弟の道のりは' + d1.replace(/-/g, '−') + 'm', '。姉の道のりは' + d2 + 'm', '。2人の進んだ道のりは等しい', `。${nd(x)}分後に${nd(D)}mの所で追いつく`][n]}`, [
        () => {
          const r = n === 0 || n === 6 ? R : R2;
          return r.block(road(n < 2 ? 0 : tm, (n < 2 ? n : n >= 6 ? 5 : n === 5 ? 4 : n) as 0 | 1 | 2 | 3 | 4 | 5, Infinity, r));
        },
        (y) => (n === 6 ? T.at(9, { y, set: { '2-1': nd(qadd(x, Q(t))), '2-2': nd(x), '3-1': nd(D), '3-2': nd(D) }, hot: ['3-1', '3-2'], signs: { row: 3, v: ['='], from: 1 } }) : T.at(Math.min(n, 4), { y, ask: n > 0 && n < 4, ...(n === 5 ? { hot: ['3-1', '3-2'], signs: { row: 3, v: ['='], from: 1 } } : {}) })),
      ]);
    s.draw(fig(0), { desc: `姉が出発するとき、弟はもう $${t}$ 分進んでいる` });
    s.let('姉が出発してから、追いつくまでの時間', '', {
      line: '姉が出発してから $#a{x}$ 分後に、追いつくとする',
      fig: fig(1),
      desc: `姉が進む時間を $x$ 分とする。表の、青い所${L === null ? '' : '。駅の場所は、最後にくらべる'}`,
      ng: [
        ['弟が先に進んだ時間', `$${t}$ 分と、もう分かっているよ`],
        ['2人の速さ', '分速は、2人とも分かっているよ'],
        ['弟が出発してからの時間', 'それも分からない数だけれど、きかれているのは「姉が」出発してからの時間だよ'],
      ],
      why: why('時間を x にするのは、どうして？', 'きかれているのが、**時間**だから。それに、時間が分かれば、速さとかけて道のりが書ける。', [{ text: '道のりを $x$ にしても解ける。でも、時間を出すのにわり算（分数）が要るので、式がややこしくなる。' }], '「**だれが**出発してからの時間か」を、はっきり書いておこう。弟と姉では、進んだ時間がちがう。'),
    });
    s.put(name('弟が進んだ時間', xt), {
      label: '弟の時間を x で表す',
      goal: '弟が進んだ時間を、x の式で書く',
      desc: `弟は $${t}$ 分先に出ているので、姉より $${t}$ 分長く進んでいる`,
      fig: fig(2),
      tween: (u) => fig(2, X * u),
      ms: 1900,
      quiz: askExp('姉が $x$ 分進んだとき、弟は何分進んでいる？', xt, [
        ['x', `弟は、姉より先に出発しているよ`],
        [`x-${t}`, `先に出た弟のほうが、進んだ時間は長いよ`],
        [nx(t), `$${t}$ 分は、出発のずれ。たし算で考えよう`],
      ]),
      why: why(`なぜ ${t} をたすの？`, `先に出た人のほうが、**進んだ時間が長い**から。`, [
        {
          fig: sheet('弟と姉が進んだ時間の帯', [
            (y) =>
              bars(
                'tm',
                [
                  { name: '弟', pen: 'c', parts: [{ n: 3, v: `${t} 分`, pen: 'c' }, { n: 6, v: '#a{x} 分', pen: 'a' }], up: [{ of: [0, 1], v: `(${xt}) 分`, pen: 'c' }] },
                  { name: '姉', pen: 'd', skip: 3, parts: [{ n: 6, v: '#a{x} 分', pen: 'a' }] },
                ],
                { y, gap: 6 },
              ),
          ]),
          note: '右の端が、追いついた時刻。弟の帯のほうが、出発のずれの分だけ長い',
        },
      ], `$x-${t}$ としないように。「追いつく」のは、姉より弟のほうが長く進んでいるとき。`),
    });
    s.b.group({
      label: '道のりを x で表す',
      goal: '2人の進んだ道のりを、x の式で書く',
      desc: `弟は $${d1}$ m、姉は $${d2}$ m`,
      quiz: askExp('弟が進んだ道のりは、どれ？', d1, [
        [nx(v1), `弟が進んだ時間は $(${xt})$ 分だよ`],
        [`${nx(v1)}+${t}`, `$${v1}$ は、$(${xt})$ の全部にかけるよ`],
        [`[${xt}/${v1}]`, '道のり ＝ 速さ × 時間 だよ'],
        [`${v2}(${xt})`, `弟の分速は $${v1}$ m だよ`],
      ]),
    });
    s.b.step(name('弟の道のり', d1), { label: '弟の道のりを表す', desc: `分速 $${v1}$ m で $(${xt})$ 分だから、$${v1}×(${xt})$`, fig: fig(3), why: whyDist(v1, '弟') });
    s.b.step([name('弟の道のり', d1), name('姉の道のり', d2)], { label: '姉の道のりを表す', desc: `分速 $${v2}$ m で $x$ 分だから、$${v2}×x$`, fig: fig(4) });
    const E = new LinEq(d1, d2);
    const snap = (u: number): Scene => {
      const tm = X * u,
        a = v1 * (t + tm),
        b = v2 * tm;
      return sheet(`姉が出発して${nd(Math.round(tm * 10) / 10)}分後の、2人の場所`, [() => R2.block(road(tm, 1)), (y) => ({ els: [txt('gap', at(PW / 2, y + 8), u >= 1 ? '#b{追いついた！}' : `2人の間は ${nd(Math.round((a - b) * 10) / 10)} 'm'`, { size: 14.5, bold: true, pen: 'b' })], h: y + 17 })]);
    };
    s.equate(E.line(), {
      same: '弟の道のりと、姉の道のり',
      desc: '追いついたとき、2人は同じ家から、同じ所まで進んでいる',
      fig: fig(5),
      quiz: [
        ...askSame('弟が進んだ道のりと、姉が進んだ道のり', [
          ['弟が進んだ時間と、姉が進んだ時間', `弟のほうが $${t}$ 分長く進んでいるよ`],
          ['弟の速さと、姉の速さ', `分速 $${v1}$ m と分速 $${v2}$ m で、ちがうよ`],
        ]),
        ...askEq(`${d1}=${d2}`, [
          [`${nx(v1)}=${v2}(${xt})`, `長い時間進んだのは、先に出た弟のほうだよ`],
          [`${nx(v1)}+${t}=${nx(v2)}`, `$${t}$ 分は時間。道のりにそのままたすことはできないよ`],
          [`${v1}(x-${t})=${nx(v2)}`, `弟が進んだ時間は、姉より長いよ`],
        ]),
      ],
      why: why('追いつくと、なぜ道のりが等しいの？', '**同じ場所から出て、同じ場所にいる**から。', [slow ? { fig: fig(5), note: '2人が同じ所にいるとき、家からの道のりは等しい' } : { play: [0, 1 / 3, 2 / 3, 1].map(snap), note: '出発した時刻はちがっても、「追いついた」ときは、家からの道のりが同じ' }], '等しいのは、**時間ではなく道のり**。何が等しいかを、図で見てから式をつくろう。'),
    });
    s.solve(E);
    const tx = minutes(x);
    if (slow) {
      s.check(name('x', nd(x)), { ok: false, desc: `$${nd(x)}$ 分後、というのは起こらない。姉のほうがおそいので、間は広がるばかり`, fig: sheet('姉のほうがおそいので、弟との間が広がっていくようす', [() => R2.block(road(t, 1))]), why: whyFit('time', '追いつくまでの時間') });
      return s.none('姉のほうがおそいので、追いつくことはない', { desc: '負の数の解は「これから先には起こらない」という意味', check: `弟は1分に $${v1}$ m、姉は1分に $${v2}$ m。1分ごとに、2人の間は $${v1 - v2}$ m ずつ広がる。` });
    }
    if (late) {
      const ta = qsub(qdiv(Q(L!), Q(v1)), Q(t));
      const figLate = sheet(`弟が駅に着いたとき、姉はまだとちゅうにいる`, [() => R.block(road(val(ta), 1, L!, R)), (y) => ({ els: [txt('gap', at(PW / 2, y + 8), `弟が先に駅に着く`, { size: 14.5, bold: true, pen: 'e' })], h: y + 17 })]);
      s.check([name('姉の道のり', `${v2}×${nd(x)}=${nd(D)}`)], {
        ok: false,
        desc: `追いつくのは $${nd(D)}$ m の所。でも、駅は $${L}$ m の所にある`,
        fig: figLate,
        quiz: choose(`追いつくのは $${nd(D)}$ m の所。駅は $${L}$ m の所。どうなる？`, '弟が先に駅に着く', [
          [`${tx.main}後に追いつく`, `$${nd(D)}$ m の所は、駅より先だよ。弟は、もう駅で止まっているね`],
          ['駅で、ちょうど追いつく', `$${nd(D)}$ m と $${L}$ m は、ちがう場所だよ`],
        ]),
        why: whyFit('time', '追いつくまでの時間', [{ text: `それに、追いつく場所が**行き先より手前**でないといけない。方程式には、「駅が $${L}$ m の所にある」とは書いていない。` }]),
      });
      return s.none('弟が駅に着くまでに、姉は追いつけない', { label: '答える', goal: 'x の値と問題のようすを、くらべて答える', desc: `$x=${nd(x)}$ は方程式の解。でも、そのとき弟はもう駅にいるので、答えにできない`, check: `弟が駅に着くのは、姉が出発してから $${nd(ta)}$ 分後。そのとき姉は $${v2}×${nd(ta)}=${nd(qmul(Q(v2), ta))}$ m の所で、まだ駅の手前にいる。` });
    }
    s.check([name('弟の道のり', `${v1}×(${nd(x)}+${t})=${nd(D)}`), name('姉の道のり', `${v2}×${nd(x)}=${nd(D)}`)], {
      desc: L !== null ? `2人とも $${nd(D)}$ m。駅までの $${L}$ m ${val(D) === L ? 'と同じなので、駅でちょうど追いつく' : 'より短いので、着く前に追いつく'}` : `2人とも $${nd(D)}$ m の所にいて、合っている`,
      fig: fig(6),
      why: whyFit('time', '追いつくまでの時間', L !== null ? [{ text: '追いつく場所が、行き先より手前にあるかも見る。' }] : []),
    });
    s.answer(`姉が出発してから **${nd(x).startsWith('[') ? `${x.n}/${x.d}` : nd(x)} 分後**${tx.sec ? `（${tx.sec}後）` : about(x, '分後')}`, {
      desc: '$x$ は「姉が出発してから」の時間だった',
      quiz: choose('きかれたことに、どう答える？', `$${nd(x)}$ 分後`, [
        [`$${nd(qadd(x, Q(t)))}$ 分後`, 'それは、弟が出発してからの時間。きかれているのは、姉が出発してからだよ'],
        [`$${nd(D)}$ m`, 'それは、追いつくまでの道のり。きかれているのは時間だよ'],
        [`$${t}$ 分後`, 'それは、出発のずれの時間だよ'],
      ]),
    });
    return s.done({ check: `べつの考え方：姉が出発するとき、弟は $${v1}×${t}=${v1 * t}$ m 先にいる。1分に $${v2}-${v1}=${v2 - v1}$ m ずつ近づくので、$${v1 * t}÷${v2 - v1}=${nd(x)}$ 分で追いつく。` });
  },
};

/* ---- meet：向かい合って出会う ---- */

interface Meet {
  L: number;
  v1: number;
  v2: number;
  t: number;
}
export const meet: Word<Meet> = {
  kind: {
    k: 'meet',
    name: '出会う',
    group: '速さ・時間・道のり',
    sub: '両がわから向かい合って進む',
    form: '{0} m はなれた2つの家から、\nA さんは分速 {1} m、\nB さんは分速 {2} m で、\n向かい合って進む。\nB さんは A さんの {3} 分後に出発する',
    f: [
      { name: '2人の間の道のり', ops: '', size: 'm' },
      { name: 'A さんの分速', ops: '', size: 's' },
      { name: 'B さんの分速', ops: '', size: 's' },
      { name: 'B さんが何分おくれて出るか', ops: '', size: 's' },
    ],
    ex: [vals('meet', [1200, 70, 50, 0]), vals('meet', [1700, 60, 80, 5]), vals('meet', [3600, 200, 100, 0])],
    note: '2人が同時に出発するときは、いちばん下の数を 0 にする',
  },
  make: (t) =>
    until(() => {
      const v1 = t.pick([50, 60, 70, 75, 80, 150, 200]),
        v2 = t.pick([50, 60, 65, 70, 80, 90, 160, 180]),
        late = t.chance(0.55) ? 0 : t.ri(2, 8),
        x = t.ri(5, 25);
      if (v1 === v2 || x <= late + 1) return null;
      const L = v1 * x + v2 * (x - late);
      return L % 50 || L < 600 || L > 6000 ? null : vals('meet', [L, v1, v2, late]);
    }),
  read: (v) => {
    const L = rInt(v.f[0], '2人の間の道のり', { min: 1, max: 1000000 }),
      v1 = rInt(v.f[1], 'A さんの分速', { min: 1, max: 10000 }),
      v2 = rInt(v.f[2], 'B さんの分速', { min: 1, max: 10000 }),
      t = v.f[3].length ? rInt(v.f[3], 'B さんが何分おくれて出るか', { min: 0, max: 1000 }) : 0;
    return { L, v1, v2, t };
  },
  text: (p) => `${p.L}mはなれた2人が、分速${p.v1}mと分速${p.v2}mで向かい合って進む${p.t ? `（${p.t}分ちがい）` : ''}`,
  ask: ({ L, v1, v2, t }) => `A さんの家と B さんの家は、$${L}$ m はなれている。A さんは分速 $${v1}$ m、B さんは分速 $${v2}$ m で、自分の家から相手の家に向かって進む。${t ? `A さんが出発してから $${t}$ 分後に、B さんが出発する。` : '2人は同時に出発する。'}2人が出会うのは、A さんが出発してから何分後？`,
  start: () => '2人が何分後に出会うかを求める',
  solve(p) {
    const { L, v1, v2, t } = p,
      s = new Story();
    /* v1·x + v2(x−t) = L */
    const x = qdiv(Q(L + v2 * t), Q(v1 + v2)),
      tb = qsub(x, Q(t)),
      good = val(tb) > 0;
    const X = val(x);
    const R = new Road('r', { len: L, places: [{ name: '"A の家"', icon: 'house' }, { name: '"B の家"', icon: 'house' }] });
    const e2 = t ? `x-${t}` : 'x',
      d1 = nx(v1),
      d2 = mul(v2, e2);
    const T = speedTable(['"A さん"', '"B さん"'], [String(v1), String(v2)], ['x', e2], [d1, d2], [1, 2, 3, 4]);
    const DA = good ? qmul(Q(v1), x) : Q(L);
    /** A が出発してから tm 分後 */
    const road = (tm: number, lab: number): El[] => {
      const b = Math.min(L, v2 * Math.max(0, tm - t)),
        /* B がまだ家にいるときは、A をその手前で止める（2人の名前が重ならないように） */
        a = Math.min(b > 0 ? L : L * 0.88, v1 * tm);
      const la = lab === 2 ? 'x 分' : lab === 6 ? `${nd(DA)} 'm'` : lab >= 3 ? `${d1} 'm'` : '',
        lb = lab === 2 ? (t ? `(${e2}) 分` : 'x 分') : lab === 6 ? `${nd(qsub(Q(L), DA))} 'm'` : lab >= 4 ? `${d2} 'm'` : '';
      const full = tm >= X * 0.4;
      return [
        ...(lab >= 2 && a > 0 ? R.path('a', 0, a, 0, full ? la : '', { pen: 'c' }) : []),
        ...(lab >= 2 && b > 0 ? R.path('b', L, L - b, 0, full ? lb : '', { pen: 'd' }) : []),
        ...R.walk('p', Math.max(0, a - (lab >= 2 ? L * 0.022 : 0)), 0, { name: 'A', pen: 'c', by: byM(v1) }),
        ...R.walk('q', Math.min(L, L - b + (lab >= 2 ? L * 0.022 : 0)), 0, { name: 'B', pen: 'd', by: byM(v2), dir: -1 }),
        ...brace('tot', R.X(0), R.X(L), R.Y(0) + 24, `${L} 'm'`, { down: true, pen: lab === 5 ? 'b' : 'g', ...(lab === 5 ? { hot: true } : {}) }),
      ];
    };
    const block = (els: El[]): { els: El[]; h: number } => ({ els: [...R.base(), ...els], h: R.Y(0) + 53 });
    const alt = `${L}m はなれた A の家と B の家から、2人が向かい合って進む図`;
    const fig = (n: number, tm: number = X): Scene =>
      sheet(`${alt}${['', '。A が進む時間は x 分', `。B が進む時間は ${e2.replace('-', '−')} 分`, `。A の道のりは ${d1}m`, `。B の道のりは ${d2.replace('-', '−')}m`, `。2人の道のりを合わせると ${L}m`, `。${nd(x)}分後に出会う`][n]}`, [
        () => block(road(n < 2 ? 0 : tm, n)),
        (y) => (n === 6 ? T.at(9, { y, set: { '2-1': nd(x), '2-2': nd(tb), '3-1': nd(DA), '3-2': nd(qsub(Q(L), DA)) }, hot: ['3-1', '3-2'], signs: { row: 3, v: ['+'], from: 1 } }) : T.at(Math.min(n, 4), { y, ask: n > 0 && n < 4, ...(n === 5 ? { hot: ['3-1', '3-2'], signs: { row: 3, v: ['+'], from: 1 } } : {}) })),
      ]);
    s.draw(fig(0), { desc: `2人は、$${L}$ m はなれた所から近づいていく` });
    s.let(t ? 'A さんが出発してから、出会うまでの時間' : '出会うまでの時間', '', {
      line: 'A さんが出発してから $#a{x}$ 分後に、出会うとする',
      fig: fig(1),
      desc: 'A さんが進む時間を $x$ 分とする',
      ng: [
        ['2人の間の道のり', `$${L}$ m と、もう分かっているよ`],
        ['2人の速さ', '分速は、2人とも分かっているよ'],
        ['A さんが進む道のり', 'それも分からないけれど、時間が分かれば出せるよ。きかれているのは時間だね'],
      ],
      why: why('時間を x にすると、何がいいの？', '時間が分かれば、**2人の道のり**が、どちらもかけ算で書けるから。', [{ text: `A さんは、1分に $${v1}$ m、B さんは、1分に $${v2}$ m。時間とかければ、進んだ道のりになる。` }], t ? 'どちらの人が出発してからの時間かを、はっきり書いておこう。' : undefined),
    });
    s.put(name('B さんの時間', e2), {
      label: 'B さんの時間を表す',
      goal: 'B さんが進む時間を、x の式で書く',
      desc: t ? `B さんは $${t}$ 分おくれて出るので、進む時間は $${t}$ 分短い` : '同時に出て、出会うまでだから、2人の進む時間は同じ',
      fig: fig(2),
      tween: (u) => fig(2, X * u),
      ms: 1900,
      quiz: askExp('A さんが $x$ 分進んだとき、B さんは何分進んでいる？', e2, [
        t ? ['x', `B さんは、$${t}$ 分おくれて出発したよ`] : ['2x', '2人は同時に出発して、同時に出会うよ'],
        [`x+${t || 1}`, t ? 'おくれて出た B さんのほうが、進む時間は短いよ' : '2人は同時に出発して、同時に出会うよ'],
        [`${L}-x`, `$${L}$ は道のりだよ。時間から道のりはひけないね`],
      ]),
      why: why('2人の時間は、どういう関係なの？', t ? `おくれて出た人のほうが、**進む時間が短い**。` : '**同時に出て、同時に出会う**から、進む時間は同じ。', [
        {
          fig: sheet('A さんと B さんが進んだ時間の帯', [
            (y) =>
              bars(
                'tm',
                [
                  { name: '"A さん"', pen: 'c', parts: [{ n: 9, v: '#a{x} 分', pen: 'a' }] },
                  { name: '"B さん"', pen: 'd', skip: t ? 3 : 0, parts: [{ n: t ? 6 : 9, v: t ? `(${e2}) 分` : '#a{x} 分', pen: t ? 'd' : 'a' }] },
                ],
                { y, gap: 6 },
              ),
          ]),
          note: '右の端が、出会った時刻。2人とも、そこで同時に止まる',
        },
      ]),
    });
    s.b.group({
      label: '道のりを x で表す',
      goal: '2人の進んだ道のりを、x の式で書く',
      desc: `A さんは $${d1}$ m、B さんは $${d2}$ m`,
      quiz: askExp('B さんが進んだ道のりは、どれ？', d2, [
        t ? [nx(v2), `B さんが進んだ時間は $(${e2})$ 分だよ`] : [nx(v1), `B さんの分速は $${v2}$ m だよ`],
        t ? [`${nx(v2)}-${t}`, `$${v2}$ は、$(${e2})$ の全部にかけるよ`] : [`[x/${v2}]`, '道のり ＝ 速さ × 時間 だよ'],
        [`${v2}+x`, '道のりは、速さと時間のかけ算だよ'],
      ]),
    });
    s.b.step(name('A さんの道のり', d1), { label: 'A さんの道のり', desc: `分速 $${v1}$ m で $x$ 分だから、$${v1}×x$`, fig: fig(3), why: whyDist(v1, 'A さん') });
    s.b.step([name('A さんの道のり', d1), name('B さんの道のり', d2)], { label: 'B さんの道のり', desc: `分速 $${v2}$ m で $${t ? `(${e2})` : 'x'}$ 分だから、$${v2}×${t ? `(${e2})` : 'x'}$`, fig: fig(4) });
    const E = new LinEq(`${d1}+${d2}`, String(L));
    const snap = (u: number): Scene => {
      const tm = X * u;
      const gap = Math.max(0, L - v1 * tm - v2 * Math.max(0, tm - t));
      return sheet(`A さんが出発して${nd(Math.round(tm * 10) / 10)}分後の、2人の場所`, [() => block(road(tm, u ? 7 : 0)), (y) => ({ els: [txt('gap', at(PW / 2, y + 8), u >= 1 ? '出会った！' : `2人の間は ${nd(Math.round(gap * 10) / 10)} 'm'`, { size: 14.5, bold: true, pen: 'b' })], h: y + 17 })]);
    };
    s.equate(E.line(), {
      same: '2人の道のりの和',
      desc: `2人の道のりを合わせると、家と家の間の $${L}$ m になる`,
      fig: fig(5),
      quiz: [
        ...askSame(`2人の道のりの和と、$${L}$ m`, [
          ['A さんの道のりと、B さんの道のり', '速さがちがうので、進んだ道のりもちがうよ。図を見てみよう'],
          [`2人の道のりの差と、$${L}$ m`, '向かい合って進むときは、2人の道のりをつなげて考えよう'],
        ]),
        ...askEq(`${d1}+${d2}=${L}`, [
          [`${d1}=${d2}`, '等しいのは、2人の道のりどうしではないよ'],
          [`${d1}-${mul(v2, e2)}=${L}`, '向かい合って進むので、2人の道のりはたすよ'],
          t > 0 && [`${nx(v1)}+${nx(v2)}=${L}`, `B さんが進んだ時間は、$x$ 分より短いよ`],
          [`x+${e2}=${L}`, 'それは時間の和。道のりにしてから、たそう'],
        ]),
      ],
      why: why('出会うと、なぜたして全体になるの？', '**A さんが進んだ所**と、**B さんが進んだ所**がつながって、すきまが無くなるから。', [good ? { play: [0, 1 / 3, 2 / 3, 1].map(snap), note: `緑の線と紫の線が、出会った所でつながる。合わせて $${L}$ m` } : { fig: fig(5), note: '2人の線がつながると、家から家までになる' }], '「追いつく」は道のりが**等しい**、「出会う」は道のりの**和**が全体。図をかけば、まちがえない。'),
    });
    s.solve(E);
    const tx = minutes(x);
    if (!good) {
      const ta = qdiv(Q(L), Q(v1));
      s.check(name('B さんの時間', `${nd(x)}-${t}=${nd(tb)}`), { ok: false, desc: 'B さんが進んだ時間が、$0$ か負の数になってしまう', fig: sheet('B さんが出発する前に、A さんが B さんの家に着く', [() => block(road(val(ta), 0))]), why: whyFit('time', 'B さんが進む時間') });
      return s.none('B さんが出発する前に、A さんが着いてしまう', { desc: `A さんは $${nd(ta)}$ 分で、B さんの家に着く。B さんの出発は $${t}$ 分後`, check: `A さんが $${L}$ m 進むのにかかる時間は $${L}÷${v1}=${nd(ta)}$ 分。B さんが出発する $${t}$ 分後より${val(ta) === t ? '、おそくない' : '早い'}。` });
    }
    s.check([name('道のりの和', `${v1}×${nd(x)}+${v2}×${nd(tb)}=${L}`)], { desc: `$${nd(DA)}$ m と $${nd(qsub(Q(L), DA))}$ m を合わせて $${L}$ m。時間も $0$ より大きい`, fig: fig(6), why: whyFit('time', '出会うまでの時間') });
    s.answer(`A さんが出発してから **${nd(x).startsWith('[') ? `${x.n}/${x.d}` : nd(x)} 分後**${tx.sec ? `（${tx.sec}後）` : about(x, '分後')}`, {
      desc: '$x$ は「A さんが出発してから」の時間だった',
      quiz: choose('きかれたことに、どう答える？', `$${nd(x)}$ 分後`, [
        t > 0 && [`$${nd(tb)}$ 分後`, 'それは、B さんが出発してからの時間だよ'],
        [`$${nd(DA)}$ m`, 'それは、A さんが進んだ道のり。きかれているのは時間だよ'],
        [`$${nd(qadd(x, tb))}$ 分後`, '2人の時間を、たさなくていいよ。同じ時刻に出会うからね'],
      ]),
    });
    return s.done({
      check: t
        ? `べつの考え方：はじめの $${t}$ 分で A さんが $${v1 * t}$ m 進み、残りは $${L - v1 * t}$ m。そのあとは1分に $${v1}+${v2}=${v1 + v2}$ m ずつ近づくので、$${L - v1 * t}÷${v1 + v2}=${nd(tb)}$ 分。合わせて $${nd(x)}$ 分。`
        : `べつの考え方：2人は、1分に $${v1}+${v2}=${v1 + v2}$ m ずつ近づく。$${L}÷${v1 + v2}=${nd(x)}$ 分で、間が $0$ になる。`,
    });
  },
};

/* ---- pond：池のまわり ---- */

interface PondP {
  L: number;
  v1: number;
  v2: number;
  dir: 'op' | 'same';
}
export const pond: Word<PondP> = {
  kind: {
    k: 'pond',
    name: '池のまわり',
    group: '速さ・時間・道のり',
    sub: '反対の向き・同じ向き',
    form: '1周 {0} m の池のまわりを、\nA さんは分速 {1} m、\nB さんは分速 {2} m で、\n同じ所から同時に\n{a}に進む。\nはじめて出会う（追いつく）のは何分後？',
    f: [
      { name: '池の1周の道のり', ops: '', size: 'm' },
      { name: 'A さんの分速', ops: '', size: 's' },
      { name: 'B さんの分速', ops: '', size: 's' },
    ],
    o: [
      { name: '進む向き', items: [{ v: 'op', t: '反対の向き' }, { v: 'same', t: '同じ向き' }] },
    ],
    ex: [vals('pond', [1200, 70, 50], ['op']), vals('pond', [1200, 160, 60], ['same']), vals('pond', [900, 65, 85], ['op'])],
    note: '反対の向きなら「出会う」、同じ向きなら、速い人が1周多く進んで「追いつく」',
  },
  make: (t) =>
    until(() => {
      const same = t.chance(0.5);
      const v1 = same ? t.pick([140, 150, 160, 180, 200, 210]) : t.pick([60, 65, 70, 75, 80, 150]),
        v2 = same ? t.pick([50, 60, 60, 70, 80]) : t.pick([50, 55, 60, 70, 80, 90]);
      const x = t.ri(4, 20),
        L = same ? (v1 - v2) * x : (v1 + v2) * x;
      if (v1 === v2 || L % 50 || L < 500 || L > 3000) return null;
      return vals('pond', t.chance(0.75) || same ? [L, v1, v2] : [L, v2, v1], [same ? 'same' : 'op']);
    }),
  read: (v) => {
    const dir = rOpt(v, 0, ['op', 'same'] as const);
    const L = rInt(v.f[0], '池の1周の道のり', { min: 1, max: 1000000 }),
      v1 = rInt(v.f[1], 'A さんの分速', { min: 1, max: 10000 }),
      v2 = rInt(v.f[2], 'B さんの分速', { min: 1, max: 10000 });
    if (dir === 'same' && v1 === v2) throw new UserError('同じ向きに同じ速さで進むと、いつまでも追いつきません。ちがう速さにしてください');
    return { L, v1, v2, dir };
  },
  text: (p) => `1周${p.L}mの池を、分速${p.v1}mと分速${p.v2}mで${p.dir === 'op' ? '反対の' : '同じ'}向きに進む`,
  ask: ({ L, v1, v2, dir }) => `1周 $${L}$ m の池がある。A さんは分速 $${v1}$ m、B さんは分速 $${v2}$ m で、同じ場所から同時に、${dir === 'op' ? '反対の向きに進む。2人がはじめて出会う' : `同じ向きに進む。${v1 > v2 ? 'A' : 'B'} さんが ${v1 > v2 ? 'B' : 'A'} さんにはじめて追いつく`}のは何分後？`,
  start: (p) => (p.dir === 'op' ? '2人が何分後に出会うかを求める' : '何分後に追いつくかを求める'),
  solve(p) {
    const { L, v1, v2, dir } = p,
      s = new Story();
    const op = dir === 'op';
    const x = qdiv(Q(L), Q(op ? v1 + v2 : Math.abs(v1 - v2)));
    const X = val(x);
    const d1 = nx(v1),
      d2 = nx(v2);
    /* 速いほうを F、おそいほうを S */
    const [F, S, vF, vS] = v1 >= v2 ? ['A', 'B', v1, v2] : ['B', 'A', v2, v1];
    const penOf = (n: string): Pen => (n === 'A' ? 'c' : 'd');
    const pd = new Pond('p', { cx: 66, cy: 66, r: 48 });
    const T = new StepTable(
      'w',
      [
        ['', '"A"', '"B"'],
        ['"分速（m）"', String(v1), String(v2)],
        ['時間（分）', { v: 'x', at: 1 }, { v: 'x', at: 1 }],
        ['"道のり（m）"', { v: d1, at: 2 }, { v: d2, at: 3 }],
      ],
      { head: 'both', rowH: 28, x: 143, w: PW - 143, size: 13.5, cols: [80, 52, 52] },
    );
    const DA = qmul(Q(v1), x),
      DB = qmul(Q(v2), x);
    const ring = (tm: number, on: boolean): El[] => {
      const a = (v1 * tm) / L,
        b = ((op ? -1 : 1) * v2 * tm) / L;
      return [...pd.base({ name: `1周\n${L} 'm'` }), ...(on ? [...pd.path('a', 0, a, { pen: 'c', r: 53 }), ...pd.path('b', 0, b, { pen: 'd', r: 43 })] : []), ...pd.token('A', a + (op ? 0.012 : 0), 'A', { pen: 'c', r: 58 }), ...pd.token('B', b - (op ? 0.012 : 0), 'B', { pen: 'd', r: 38 })];
    };
    /** 下の帯：反対の向きなら2人分をつなげて1周、同じ向きなら、速い人のほうが1周分長い */
    const tape = (n: number, y: number): ReturnType<typeof bars> => {
      const lab = (who: string): string => {
        const open = who === 'A' ? n >= 2 : n >= 3;
        return n === 5 ? `${nd(who === 'A' ? DA : DB)} 'm'` : open ? `${who === 'A' ? d1 : d2} 'm'` : `"${who} の道のり"`;
      };
      const pen = (who: string): Pen => ((who === 'A' ? n >= 2 : n >= 3) ? penOf(who) : 'g');
      if (op) return bars('t', [{ parts: [{ n: v1, v: lab('A'), pen: pen('A') }, { n: v2, v: lab('B'), pen: pen('B') }], down: [{ of: [0, 1], v: `1周 ${L} 'm'`, ...(n === 4 ? { pen: 'b' as Pen, hot: true } : {}) }] }], { y, h: 26 });
      return bars('t', [
        { name: F, pen: penOf(F), parts: [{ n: vF, v: lab(F), pen: pen(F), id: 'f' }] },
        { name: S, pen: penOf(S), parts: [{ n: vS, v: lab(S), pen: pen(S), id: 's' }, { n: vF - vS, v: `1周 ${L} 'm'`, pen: 'b', dash: true, id: 'd', ...(n === 4 ? { hot: true } : {}) }] },
      ], { y, h: 25, gap: 5 });
    };
    const alt = `1周 ${L}m の池のまわりを、2人が${op ? '反対の' : '同じ'}向きに進む図`;
    const fig = (n: number, tm: number = X): Scene =>
      sheet(`${alt}${['', '。進む時間は、2人とも x 分', `。A の道のりは ${d1}m`, `。B の道のりは ${d2}m`, op ? `。2人の道のりの和が1周` : '。2人の道のりの差が1周', `。${nd(x)}分後`][n]}`, [
        () => {
          const a = ring(n < 1 ? 0 : tm, n >= 1),
            t = n === 5 ? T.at(9, { y: 10, set: { '2-1': nd(x), '2-2': nd(x), '3-1': nd(DA), '3-2': nd(DB) } }) : T.at(Math.min(n, 3), { y: 10, ask: n > 0 && n < 3, ...(n === 4 ? { hot: ['3-1', '3-2'] } : {}) });
          return { els: [...a, ...t.els], h: 130 };
        },
        (y) => tape(n, y),
      ], { gap: 6 });
    const verb = op ? '出会う' : '追いつく';
    s.draw(fig(0), { desc: op ? '同じ所から、反対の向きに回る。むこうがわで出会う' : `同じ向きに回る。速い ${F} さんが先に進んで、うしろから ${S} さんに追いつく` });
    s.let(`${verb}までの時間`, '', {
      line: `出発してから $#a{x}$ 分後に、${verb}とする`,
      fig: fig(1),
      tween: (u) => fig(1, X * u),
      ms: op ? 1900 : 2600,
      desc: '同時に出発するので、2人の進む時間は、どちらも $x$ 分',
      ng: [
        ['池の1周の道のり', `$${L}$ m と、もう分かっているよ`],
        ['2人の速さ', '分速は、2人とも分かっているよ'],
        ['A さんが進む道のり', 'それも分からないけれど、時間が分かれば出せるよ。きかれているのは時間だね'],
      ],
      why: why('2人の時間は、なぜ同じ x 分なの？', '**同時に出発して、同時に出会う（追いつく）**から。', [{ text: 'ちがうのは、速さと、進んだ道のり。時間は、2人とも同じだけたっている。' }], '出発の時刻がちがう問題では、時間も $(x+5)$ 分のようにずれる。「同時に」と書いてあるかを、かならず見よう。'),
    });
    s.b.group({
      label: '道のりを x で表す',
      goal: '2人の進んだ道のりを、x の式で書く',
      desc: `A さんは $${d1}$ m、B さんは $${d2}$ m`,
      quiz: askExp('A さんが $x$ 分で進む道のりは？', d1, [
        [`[x/${v1}]`, '道のり ＝ 速さ × 時間 だよ'],
        [nx(v2), `A さんの分速は $${v1}$ m だよ`],
        [`${v1}+x`, '道のりは、速さと時間のかけ算だよ'],
      ]),
    });
    s.b.step(name('A さんの道のり', d1), { label: 'A さんの道のり', desc: `分速 $${v1}$ m で $x$ 分だから、$${v1}×x$`, fig: fig(2), why: whyDist(v1, 'A さん') });
    s.b.step([name('A さんの道のり', d1), name('B さんの道のり', d2)], { label: 'B さんの道のり', desc: `分速 $${v2}$ m で $x$ 分だから、$${v2}×x$`, fig: fig(3) });
    const eqL = op ? `${d1}+${d2}` : `${nx(vF)}-${nx(vS)}`;
    const E = new LinEq(eqL, String(L));
    const snaps = op ? [0, 1 / 3, 2 / 3, 1] : [0, 1 / 4, 1 / 2, 3 / 4, 1];
    /** なぜ？の動く図：池と、そのときの2人の道のり */
    const snapP = (u: number): Scene => {
      const r1 = (q: number): string => nd(Math.round(q * 10) / 10);
      const tm = X * u,
        [a, b] = [v1 * tm, v2 * tm];
      const row = (id: string, y: number, v: string, pen?: Pen): El => txt(id, at(160, y), v, { size: 15, anchor: 'l', bold: true, ...(pen ? { pen } : {}) });
      return sheet(`${r1(tm)}分後の2人の場所`, [() => ({ els: [...ring(tm, true), row('s0', 24, `${r1(tm)} 分後`), row('s1', 52, `"A は" ${r1(a)} 'm'`, 'c'), row('s2', 76, `"B は" ${r1(b)} 'm'`, 'd'), row('s3', 106, u >= 1 ? `${op ? '合わせて' : '差が'} 1周` : `${op ? '合わせて' : '差は'} ${r1(op ? a + b : Math.abs(a - b))} 'm'`, 'b')], h: 130 })]);
    };
    s.equate(E.line(), {
      same: op ? '2人の道のりの和' : '2人の道のりの差',
      desc: op ? `2人の道のりを合わせると、ちょうど1周の $${L}$ m` : `追いつくとき、速い ${F} さんは、ちょうど1周の $${L}$ m だけ多く進んでいる`,
      fig: fig(4),
      quiz: [
        ...choose(op ? '出会ったとき、2人の道のりを合わせると？' : `追いついたとき、${F} さんは ${S} さんより…`, op ? 'ちょうど1周' : 'ちょうど1周 多く進んでいる', [
          op ? ['ちょうど2周', '2人で、池のまわりを1つの輪にぬりつぶしたところだよ'] : ['同じだけ進んでいる', `速い ${F} さんのほうが、たくさん進んでいるよ`],
          op ? ['半周', `半周は、1人分くらいの道のり。2人分を合わせてみよう`] : ['半周 多く進んでいる', '半周の差だと、池の反対がわにいることになるよ'],
          op ? ['1周より長い', '1周をこえる前に、出会っているよ'] : ['2周 多く進んでいる', '「はじめて」追いつくのは、差が1周になったときだよ'],
        ]),
        ...askEq(`${eqL}=${L}`, [
          [`${op ? `${nx(vF)}-${nx(vS)}` : `${d1}+${d2}`}=${L}`, op ? '反対の向きだから、2人の道のりはたすよ' : '同じ向きだから、くらべるのは2人の道のりの差だよ'],
          [`${d1}=${d2}`, op ? '速さがちがうので、2人の道のりは同じではないよ' : `追いついても、${F} さんは1周よけいに回っているよ`],
          [`${eqL}=${2 * L}`, `1周は $${L}$ m だよ`],
        ]),
      ],
      why: why(op ? 'なぜ、たすと1周になるの？' : 'なぜ、差が1周になるの？', op ? '2人が進んだ道をつなぐと、池のまわりを**ちょうど1つの輪**にするから。' : `${F} さんがうしろから追いつくには、${S} さんより**1周多く**回らないといけないから。`, [{ play: snaps.map((u) => snapP(u)), note: op ? '緑の道と紫の道がつながると、1周になる' : `はじめ ${F} さんが前に出て、ぐるっと回って、うしろから追いつく`, ms: 900 }], op ? undefined : 'まっすぐな道の「追いつく」は道のりが等しい。池では、**1周の差**がつく。'),
    });
    s.solve(E);
    const tx = minutes(x);
    s.check([name(op ? '道のりの和' : '道のりの差', op ? `${nd(DA)}+${nd(DB)}=${L}` : `${nd(qmul(Q(vF), x))}-${nd(qmul(Q(vS), x))}=${L}`)], { desc: op ? `合わせて、ちょうど1周の $${L}$ m になる` : `差が、ちょうど1周の $${L}$ m になる`, fig: fig(5), why: whyFit('time', `${verb}までの時間`) });
    s.answer(`出発してから **${nd(x).startsWith('[') ? `${x.n}/${x.d}` : nd(x)} 分後**${tx.sec ? `（${tx.sec}後）` : about(x, '分後')}`, {
      desc: '$x$ は、出発してからの時間だった',
      quiz: choose('きかれたことに、どう答える？', `$${nd(x)}$ 分後`, [
        [`$${nd(DA)}$ m`, 'それは、A さんが進んだ道のり。きかれているのは時間だよ'],
        [`$${nd(qmul(x, Q(2)))}$ 分後`, `2人とも $${nd(x)}$ 分。たさなくていいよ`],
        [`$${nd(qdiv(Q(L), Q(v1)))}$ 分後`, 'それは、A さんが1人で1周するのにかかる時間だよ'],
      ]),
    });
    return s.done({ check: op ? `べつの考え方：2人で1分に $${v1}+${v2}=${v1 + v2}$ m ずつ、池のまわりを進んでいく。$${L}÷${v1 + v2}=${nd(x)}$ 分で1周になる。` : `べつの考え方：1分に $${vF}-${vS}=${vF - vS}$ m ずつ差がつく。差が1周の $${L}$ m になるのは、$${L}÷${vF - vS}=${nd(x)}$ 分後。` });
  },
};
