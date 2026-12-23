/* 速さ・時間・道のり（1人で進む問題）。
 *   walk とちゅうで速さを変える（休む時間もふくむ） drive 時速と「2時間30分」の単位をそろえる   pass とうげをこえる往復 */
import { UserError } from '../../core/step.ts';
import { Road, StepTable, at, sheet, walker, type Block } from '../../figure/story.ts';
import { dotp, poly, seg, txt, type El, type Pen, type Scene } from '../../figure/scene.ts';
import { why } from '../../kit/build.ts';
import { ctr } from '../../kit/line.ts';
import { until } from '../../kit/rng.ts';
import { Simul } from '../../kit/simul.ts';
import type { KitSolution, Why } from '../../kit/theme.ts';
import { rInt, rOpt, vals } from '../../kit/vals.ts';
import { nMx } from '../../math/num.ts';
import { Flow, Q, about, askAns, askE, askT, askXY, cramer, fitPos, isPos, lin, name, nd, num, nx, pd, qadd, qdiv, qmul, qsub, td, type Kn, type Rat, type Word } from './word.ts';

/** 時間 ＝ 道のり ÷ 速さ。小さい数の例から */
export const whyTime = (v: number, u: string, t: string, x: 'x' | 'y' = 'x'): Why =>
  why('時間は、なぜわり算なの？', '時間 ＝ 道のり ÷ 速さ。道のりの中に、**1' + t + 'で進む分が何回入るか**をかぞえる。', [
    { lines: ctr(`${v * 3}÷${v}=3`), note: `1${t}に ${v} ${u}進むなら、${v * 3} ${u}には3${t}かかる` },
    { lines: ctr(`${x}÷${v}=[${x}/${v}]`), note: `道のりが $${x}$ ${u}でも、同じように ${v} でわる` },
  ], '「速さ ÷ 道のり」と逆にしないように。きょりが長いほど、時間も長くなるはず。'.replace('きょり', '道のり'));
export const whyDist = (v: number, u: string, t: string, x: 'x' | 'y' = 'x'): Why =>
  why('道のりは、なぜかけ算なの？', '道のり ＝ 速さ × 時間。**1' + t + 'で進む分が、時間の数だけ**ある。', [{ lines: ctr(`${v}×3=${v * 3}`), note: `1${t}に ${v} ${u}進むなら、3${t}では ${v * 3} ${u}` }, { lines: ctr(`${v}×${x}=${nx(v, x)}`), note: `$${x}$ ${t}でも、同じように書ける` }]);

/* ---- walk・drive ---- */

interface Tr {
  L: number;
  v1: number;
  v2: number;
  /** 全部の時間（分、または時間） */
  T: Rat;
  rest: number;
  /** 何を x、y にするか */
  how: 'dist' | 'time';
  car: boolean;
  /** 打ったままの時間（2時間30分） */
  hm?: [number, number];
}
function travel(p: Tr): KitSolution {
  const { L, v1, v2, T, rest, how, car, hm } = p;
  const dist = how === 'dist';
  const u = car ? 'km' : 'm',
    tu = car ? '時間' : '分',
    vs = car ? '時速' : '分速';
  const [n1, n2] = car ? ['一般道路', '高速道路'] : ['歩き', '走り'],
    [w1, w2] = car ? ['一般道路を走った', '高速道路を走った'] : ['歩いた', '走った'];
  const Tm = nMx(T),
    go = qsub(T, Q(rest));
  const r = dist ? cramer(1, 1, L, Q(1, v1), Q(1, v2), go)! : cramer(1, 1, go, v1, v2, L)!,
    { x, y } = r;
  const D1 = dist ? x : qmul(Q(v1), x),
    good = isPos(x) && isPos(y);
  const eTime = dist ? `[x/${v1}]${rest ? `+${rest}` : ''}+[y/${v2}]=${Tm}` : `x${rest ? `+${rest}` : ''}+y=${Tm}`,
    eDist = dist ? `x+y=${L}` : `${lin(v1, v2)}=${L}`;
  const f = new Flow(new Simul(dist ? eDist : eTime, dist ? eTime : eDist));
  /* 表の行：dist は 道のり→時間、time は 時間→道のり の順で開く */
  const [d1, d2, t1, t2] = dist ? ['x', 'y', `[x/${v1}]`, `[y/${v2}]`] : [nx(v1, 'x'), nx(v2, 'y'), 'x', 'y'];
  const conv = hm && hm[1] ? 1 : 0,
    KP = 3 + conv; // 「もう1つの量を表す」手の番号
  const Tshow = hm ? `${hm[0] ? `${hm[0]}"時間"` : ''}${hm[1] ? `${hm[1]}"分"` : ''}` : Tm;
  const cellRow = (a: string, b: string, k1: number, k2: number, mid: string | null, tot: string): (string | { v: string; at: number } | null)[] => [{ v: a, at: k1 }, ...(rest ? [mid] : []), { v: b, at: k2 }, tot];
  const tab = new StepTable(
    'w',
    [
      ['', n1, ...(rest ? ['休み'] : []), n2, '合計'],
      [`"道のり（${u}）"`, ...cellRow(d1, d2, dist ? 1 : KP, dist ? 1 : KP + 1, '0', `${L}`)],
      [`"${vs}（${u}）"`, `${v1}`, ...(rest ? [null] : []), `${v2}`, null],
      [`"時間（${tu}）"`, ...cellRow(t1, t2, dist ? KP : 1, dist ? KP + 1 : 1, `${rest}`, Tshow)],
    ],
    { head: 'both', size: 13.5 },
  );
  const nc = rest ? 4 : 3,
    row = (i: number): string[] => Array.from({ length: nc }, (_, j) => `${i}-${j + 1}`),
    signs = (i: number): { row: number; v: string[] } => ({ row: i, v: rest ? ['+', '+', '='] : ['+', '='] });
  const R = new Road('r', { len: L, places: [{ name: car ? '"A 市"' : '家', icon: 'house' }, { name: car ? '"B 市"' : '駅', icon: 'bldg' }], y: 0 });
  const M = (v: Kn): number => (v.x && v.y && good ? Math.min(L * 0.86, Math.max(L * 0.14, num(D1))) : L / 2);
  /** 時刻 t（0〜1）での位置。ほんとうの速さのちがいと、休む時間が見えるようにする */
  const pos = (t: number): number => {
    const m = L / 2,
      a = m / v1,
      b = m / v2,
      c = rest ? Math.min(a, b, rest) : 0,
      s = t * (a + b + c);
    return s < a ? v1 * s : s < a + c ? m : Math.min(L, m + v2 * (s - a - c));
  };
  const road = (k: number, v: Kn, where: number | null): Block => {
    const m = M(v),
      lab = (q: 1 | 2): string => {
        const val = q === 1 ? v.x : v.y,
          e = q === 1 ? d1 : d2,
          vq = q === 1 ? v1 : v2;
        return val ? `${nd(dist ? val : qmul(Q(vq), val))} '${u}'` : k >= (dist ? 1 : KP + q - 1) ? `${e} '${u}'` : '？';
      };
    return R.block([
      ...R.path('a', 0, m, 0, lab(1), { pen: k ? 'a' : 'g', ...(where === null ? {} : {}) }),
      ...R.path('b', m, L, 0, lab(2), { pen: k ? 'c' : 'g' }),
      dotp('pt', at(R.X(m), R.Y(0)), { pen: 'b', r: 4.5 }),
      ...R.walk('w', where ?? 0, 0, { by: car ? 'car' : 'walk', pen: 'd' }),
    ]);
  };
  const fig = (k: number, v: Kn = {}, where: number | null = null): Scene => {
    const set: Record<string, string> = {};
    const c2 = rest ? 3 : 2;
    if (conv && k >= 3) set[`3-${nc}`] = Tm;
    const put = (c: number, q: Rat, vq: number): void => {
      set[`1-${c}`] = nd(dist ? q : qmul(Q(vq), q));
      set[`3-${c}`] = nd(dist ? qdiv(q, Q(vq)) : q);
    };
    if (v.x) put(1, v.x, v1);
    if (v.y) put(c2, v.y, v2);
    const first = dist ? 1 : 3,
      second = dist ? 3 : 1;
    const h = k === 2 || v.on === 0 ? first : k === KP + 2 || v.on === 1 ? second : 0;
    return sheet(`${car ? 'A 市から B 市' : '家から駅'}までの道と、道のり・速さ・時間の表${k ? (v.x && v.y ? `。x は ${td(v.x)}、y は ${td(v.y)}` : '。分からない量は x と y') : ''}`, [
      () => road(k, v, where ?? (k ? L : 0)),
      (yy) => tab.at(k > KP + 1 ? 9 : k, { y: yy, set, ask: k === 0 ? [`${first}-1`, `${first}-${c2}`] : k === KP - 1 ? [`${second}-1`, `${second}-${c2}`] : k === KP ? [`${second}-${c2}`] : false, ...(v.both ? { hot: [...row(1), ...row(3)] } : h ? { hot: row(h), signs: signs(h) } : {}) }),
    ], { gap: 6 });
  };
  const total = `${hm ? `${hm[0] ? `${hm[0]} 時間` : ''}${hm[1] ? ` ${hm[1]} 分` : ''}`.trim() : `${td(T)} 分`}`;
  f.draw({ fig: fig(0, {}, L), tween: (t) => fig(0, {}, pos(t)), ms: 2800, desc: `とちゅうで速さが変わる。どこで変わるかは、まだ分からない。全部で ${L} ${u}、${total}` });
  const [X, Y] = dist ? [`${w1}道のり`, `${w2}道のり`] : [`${w1}時間`, `${w2}時間`];
  const [Xu, Yu] = dist ? [u, u] : [tu, tu];
  f.let(X, Xu, Y, Yu, {
    fig: fig(1),
    quiz: askXY(`${X} と ${Y}`, [
      [`${n1}の速さ と ${n2}の速さ`, '速さは、2つとも分かっているよ'],
      ['全部の道のり と 全部の時間', 'どちらも、問題に書いてあるよ'],
      dist ? [`${w1}道のり と ${w2}時間`, '道のりなら道のり、とそろえると、「合わせて」の式がつくれるよ'] : [`${w1}時間 と ${w2}道のり`, '時間なら時間、とそろえると、「合わせて」の式がつくれるよ'],
    ]),
    why: why(dist ? '時間のほうを x、y にしたら、だめなの？' : '道のりのほうを x、y にしたら、だめなの？', `だめじゃない。どちらでも解ける。**きかれているほう**を文字にすると、そのまま答えになる。`, [
      { lines: dist ? [ctr(`x+y${rest ? `+${rest}` : ''}=${Tm}`), ctr(`${lin(v1, v2)}=${L}`)] : [ctr(`x+y=${L}`), ctr(`[x/${v1}]+[y/${v2}]${rest ? `+${rest}` : ''}=${Tm}`)], note: dist ? '時間を $x$、$y$ とおいたときの2つの式。分数は出ないが、あとで道のりに直す手がいる' : '道のりを $x$、$y$ とおいたときの2つの式。時間が分数になる' },
    ], 'どちらを文字にしたかを、かならず書いておこう。'),
  });
  const eqTime = (i: 0 | 1, k: number): void => {
    f.eq(i, {
      fig: fig(k),
      label: '時間の式をつくる',
      desc: `表の「時間」の行を、横に見る。${rest ? `休んだ ${rest} 分も入れて、` : ''}合わせて ${total}${conv ? `（$${Tm}$ 時間）` : ''}`,
      quiz: askE('「時間」の行からできる式は、どれ？', eTime, [
        rest > 0 && [eTime.replace(`+${rest}`, ''), `休んだ ${rest} 分も、全部の時間に入っているよ`],
        dist && [`[${v1}/x]${rest ? `+${rest}` : ''}+[${v2}/y]=${Tm}`, '時間 ＝ 道のり ÷ 速さ。わる数は、どちらかな？'],
        dist && [`${lin(v1, v2)}=${Tm}`, '速さと道のりをかけても、時間にはならないよ'],
        [dist ? `[x/${v1}]${rest ? `+${rest}` : ''}+[y/${v2}]=${L}` : `x${rest ? `+${rest}` : ''}+y=${L}`, `${L} は道のりだよ。時間の合計は、いくつかな？`],
        !dist && [`x${rest ? `+${rest}` : ''}-y=${Tm}`, '合わせた時間だから、たすよ'],
      ]),
      why: rest
        ? why('なぜ、休んだ時間もたすの？', `「${T.n} 分かかった」は、**出発してから着くまで**の時間。休んでいる間も、時計は進む。`, [{ fig: fig(k), note: `${n1}・休み・${n2}の3つをたすと、全部の時間` }], '休んだ時間には、道のりは進まない。道のりの式には入れない。')
        : why('なぜ、時間どうしをたすの？', '前半にかかった時間と、後半にかかった時間を合わせると、**全部の時間**になるから。', [{ text: '同じ種類の量（時間と時間、道のりと道のり）どうしだけ、たすことができる。' }], '道のりの式に時間を入れたり、時間の式に道のりを入れたりしないように、表の行を見よう。'),
    });
  };
  const eqDist = (i: 0 | 1, k: number): void => {
    f.eq(i, {
      fig: fig(k),
      label: '道のりの式をつくる',
      desc: `表の「道のり」の行を、横に見る。合わせて ${L} ${u}`,
      quiz: askE('「道のり」の行からできる式は、どれ？', eDist, [
        [dist ? `x+y=${Tm}` : `${lin(v1, v2)}=${Tm}`, '右辺が、時間になっているよ。道のりの合計は、いくつかな？'],
        dist ? [`x-y=${L}`, '前半と後半を合わせると、全部の道のりになるよ'] : [`[x/${v1}]+[y/${v2}]=${L}`, '道のり ＝ 速さ × 時間 だよ'],
        !dist && [`${lin(v2, v1)}=${L}`, `$x$ は${X}だよ。${n1}の速さは、どちらかな？`],
        dist && [`${lin(v1, v2)}=${L}`, '$x$、$y$ は、もう道のりだよ。速さをかけなくてよいね'],
      ]),
      why: why('なぜ、道のりどうしをたすの？', '前半に進んだ道と、後半に進んだ道をつなぐと、**全部の道**になるから。', [{ fig: fig(k), note: `青い道と緑の道をつなぐと、ちょうど ${L} ${u}` }]),
    });
  };
  if (dist) eqDist(0, 2);
  else eqTime(0, 2);
  if (conv)
    f.put(ctr(`${hm![0] ? `${hm![0]}"時間"` : ''}${hm![1]}"分"=${Tm}"時間"`), {
      label: '時間の単位をそろえる',
      goal: '速さが時速なので、時間も「時間」の単位にする',
      desc: `1時間は 60 分だから、${hm![1]} 分は $[${hm![1]}/60]=${nMx(Q(hm![1], 60))}$ 時間${hm![0] ? `。${hm![0]} 時間と合わせて $${Tm}$ 時間` : ''}`,
      fig: fig(3),
      quiz: askE(`${total}は、何時間？`, Tm, [
        [`${hm![0]}.${hm![1] < 10 ? `0${hm![1]}` : hm![1]}`, `1時間は 60 分。${hm![1]} 分は、1時間のどれだけかな？`],
        [`${hm![0] * 60 + hm![1]}`, 'それは「分」の単位だよ。速さは時速だね'],
        [`[${hm![0] * 100 + hm![1]}/60]`, `${hm![0]} 時間を分に直すには、60 をかけるよ`],
      ]),
      why: why('なぜ、単位をそろえるの？', '時速は「**1時間に**進む道のり」。だから、時間も「何時間」で考えないと合わない。', [{ lines: ctr(`30"分"=[30/60]"時間"=[1/2]"時間"`), note: '30 分は、1時間の半分' }, { text: `時速 ${v1} km で 30 分進むと、${v1}×30 km ではなく、$${v1}×[1/2]=${nd(Q(v1, 2))}$（km）。` }], `${total}を ${hm![0]}.${hm![1] < 10 ? `0${hm![1]}` : hm![1]} 時間としないように。`),
    });
  const [e1, e2] = dist ? [t1, t2] : [d1, d2],
    W = dist ? '時間' : '道のり';
  f.put2(
    {
      label: `${W}を x、y で表す`,
      goal: `表の「？」を、x、y の式でうめる`,
      desc: dist ? `時間 ＝ 道のり ÷ 速さ。$${e1}$ ${tu}と、$${e2}$ ${tu}` : `道のり ＝ 速さ × 時間。$${e1}$ ${u} と、$${e2}$ ${u}`,
      quiz: askE(`${w1}${W}は、どれ？`, e1, dist ? [[`[${v1}/x]`, '道のりが長いほど、時間も長くなるはずだよ'], [nx(v1, 'x'), '速さ×道のりは、時間にはならないよ'], [`[x/${v2}]`, `${n1}の速さは、どちらかな？`]] : [[`[x/${v1}]`, '時間が長いほど、道のりも長くなるはずだよ'], [nx(v2, 'x'), `${n1}の速さは、どちらかな？`], [`${v1}+x`, '道のりは、速さと時間のかけ算だよ']]),
    },
    [
      { lines: [name(`${w1}${W}`, e1)], o: { label: `${n1}の${W}`, desc: dist ? `$x$ ${u} を${vs} ${v1} ${u} で進むから、$x÷${v1}=${e1}$（${tu}）` : `${vs} ${v1} ${u} で $x$ ${tu}進むから、$${v1}×x=${e1}$（${u}）`, fig: fig(KP), why: dist ? whyTime(v1, u, tu) : whyDist(v1, u, tu) } },
      { lines: [name(`${w1}${W}`, e1), name(`${w2}${W}`, e2)], o: { label: `${n2}の${W}`, desc: dist ? `$y$ ${u} を${vs} ${v2} ${u} で進むから、$y÷${v2}=${e2}$（${tu}）` : `${vs} ${v2} ${u} で $y$ ${tu}進むから、$${v2}×y=${e2}$（${u}）`, fig: fig(KP + 1) } },
    ],
  );
  if (dist) eqTime(1, KP + 2);
  else eqDist(1, KP + 2);
  f.solve((v) => fig(9, v));
  const l = dist
    ? [name('道のり', `${nd(x)}+${pd(y)}=${L}`), name('時間', `${nMx(qdiv(x, Q(v1)))}${rest ? `+${rest}` : ''}+${qdiv(y, Q(v2)).n < 0 ? `(${nMx(qdiv(y, Q(v2)))})` : nMx(qdiv(y, Q(v2)))}=${Tm}`)]
    : [name('時間', `${nd(x)}${rest ? `+${rest}` : ''}+${pd(y)}=${Tm}`), name('道のり', `${v1}×${pd(x)}+${v2}×${pd(y)}=${L}`)];
  if (!good) {
    const [q, z] = isPos(x) ? [y, Y] : [x, X];
    f.check(l, { ok: false, fig: fig(9, r), desc: `計算は合っている。でも、${z}が $${nd(q)}$ ${dist ? u : tu}は、おかしい`, why: fitPos(dist ? '道のり' : '時間') });
    const [s, q2] = [qdiv(Q(L), Q(Math.max(v1, v2))), qdiv(Q(L), Q(Math.min(v1, v2)))];
    return f.none(`この数だと、${z}が${q.n ? '負の数になる' : ` 0 ${dist ? u : tu}になる`}`, { desc: '式の解が、いつも答えになるとはかぎらない', check: `ずっと速いほうで進んでも $${nMx(s)}$ ${tu}、ずっとおそいほうなら $${nMx(q2)}$ ${tu}。${rest ? '休んだ時間をのぞいた' : 'かかった'}時間は、この間でないといけない。` });
  }
  f.check(l, { fig: fig(9, r), desc: `どちらも 0 より大きい。道のりも時間も、問題と合う`, why: fitPos(dist ? '道のり' : '時間') });
  const un = dist ? ` ${u}` : ` ${tu}`;
  const other = dist ? [qdiv(x, Q(v1)), qdiv(y, Q(v2))] : [qmul(Q(v1), x), qmul(Q(v2), y)];
  f.answer(`${X} **${td(x)}${un}**${about(x, un.trim())}、${Y} **${td(y)}${un}**${about(y, un.trim())}`, {
    desc: `$x$ は${X}、$y$ は${Y}。単位をつけて答える`,
    quiz: askAns(`${X} $${nd(x)}$${un}、${Y} $${nd(y)}$${un}`, [
      nd(x) !== nd(y) && [`${X} $${nd(y)}$${un}、${Y} $${nd(x)}$${un}`, '$x$ は、どちらだったかな？ はじめの行を見よう'],
      [`${X} $${nd(other[0])}$${un}、${Y} $${nd(other[1])}$${un}`, dist ? 'それは時間の数だよ。きかれているのは、道のりだね' : 'それは道のりの数だよ。きかれているのは、時間だね'],
    ]),
  });
  const vf = Math.max(v1, v2),
    vl = Math.min(v1, v2),
    slow = v1 <= v2;
  const time2 = dist ? qdiv(slow ? y : x, Q(vf)) : slow ? y : x;
  return f.done(`べつの考え方：$${nMx(go)}$ ${tu}ぜんぶを、おそいほうの${vs} ${vl} ${u} で進むと、$${vl}×${nMx(go)}=${nd(qmul(Q(vl), go))}$（${u}）。たりない $${nd(qsub(Q(L), qmul(Q(vl), go)))}$ ${u} を、1${tu}に ${vf - vl} ${u} ずつかせぐので、速いほうの時間は $${nMx(time2)}$ ${tu}。答えと合う。`);
}
export const walk: Word<Tr> = {
  kind: {
    k: 'walk',
    name: 'とちゅうで速さを変える',
    group: '速さ',
    sub: '歩いて、とちゅうから走る',
    form: '家から駅まで {0} m。\nはじめは分速 {1} m で歩き、\nとちゅうから分速 {2} m で走ると、\n全部で {3} 分かかった。\nそのうち休んだ時間は {4} 分。\n{a}を求める',
    f: [
      { name: '全部の道のり', ops: '', size: 'm' },
      { name: '歩く分速', ops: '', size: 's' },
      { name: '走る分速', ops: '', size: 's' },
      { name: '全部の時間', ops: '', size: 's' },
      { name: '休んだ時間', ops: '', size: 's' },
    ],
    o: [{ name: '求めるもの', items: [{ v: 'dist', t: '歩いた道のりと走った道のり' }, { v: 'time', t: '歩いた時間と走った時間' }] }],
    ex: [vals('walk', [1800, 60, 150, 24, 0], ['dist']), vals('walk', [1500, 70, 160, 15, 0], ['time']), vals('walk', [2400, 80, 200, 26, 5], ['dist'])],
    note: '休んでいないときは、「0 分」と入れる',
  },
  make: (t) =>
    until(() => {
      const v1 = t.pick([50, 60, 70, 75, 80]),
        v2 = t.pick([120, 150, 160, 180, 200]),
        a = t.ri(4, 20),
        b = t.ri(3, 12),
        rest = t.chance(0.4) ? t.ri(2, 6) : 0,
        L = v1 * a + v2 * b;
      return L >= 900 && L <= 3600 && L % 50 === 0 && a !== b && vals('walk', [L, v1, v2, a + b + rest, rest], [t.pick(['dist', 'time'])]);
    }),
  read: (v) => {
    const [L, v1, v2, T, rest] = v.f.map((x, i) => rInt(x, walk.kind.f[i].name, { min: i === 4 ? 0 : 1, max: i === 0 ? 100000 : 9999 }));
    if (v1 === v2) throw new UserError('歩く速さと走る速さが同じだと、どこで変わったかが決まりません。ちがう速さにしてください');
    if (rest >= T) throw new UserError('休んだ時間は、全部の時間より短くしてください');
    return { L, v1, v2, T: Q(T), rest, how: rOpt(v, 0, ['dist', 'time'] as const), car: false };
  },
  text: (p) => `${p.L}mを分速${p.v1}mと分速${p.v2}mで${td(p.T)}分${p.rest ? `（休み${p.rest}分）` : ''}`,
  ask: (p) => `家から ${p.L} m はなれた駅へ行く。はじめは分速 ${p.v1} m で歩き、とちゅうから分速 ${p.v2} m で走った。${p.rest ? `とちゅうで ${p.rest} 分休んだので、` : ''}家を出てから駅に着くまでに、全部で ${td(p.T)} 分かかった。${p.how === 'dist' ? '歩いた道のりと、走った道のりは、それぞれ何 m？' : '歩いた時間と、走った時間は、それぞれ何分？'}`,
  start: (p) => (p.how === 'dist' ? '歩いた道のりと走った道のりを求める' : '歩いた時間と走った時間を求める'),
  solve: travel,
};
export const drive: Word<Tr> = {
  kind: {
    k: 'drive',
    name: '単位をそろえる（時速）',
    group: '速さ',
    sub: '2時間30分を、時間の単位に',
    form: 'A 市から B 市まで {0} km。\n一般道路を時速 {1} km、\n高速道路を時速 {2} km で走ると、\n全部で {3} 時間 {4} 分かかった',
    f: [
      { name: '全部の道のり', ops: '', size: 's' },
      { name: '一般道路の時速', ops: '', size: 's' },
      { name: '高速道路の時速', ops: '', size: 's' },
      { name: '何時間', ops: '', size: 's' },
      { name: '何分', ops: '', size: 's' },
    ],
    ex: [vals('drive', [160, 40, 80, 2, 30]), vals('drive', [150, 30, 90, 2, 20]), vals('drive', [100, 40, 80, 1, 45])],
    note: '一般道路と高速道路の道のりを求める',
  },
  make: (t) =>
    until(() => {
      const v1 = t.pick([30, 40, 50]),
        v2 = t.pick([80, 90, 100]),
        x = t.ri(1, 12) * 10,
        y = t.ri(3, 20) * 10,
        m = (x / v1 + y / v2) * 60,
        r = Math.round(m);
      return Math.abs(m - r) < 1e-9 && r % 5 === 0 && r % 60 !== 0 && r >= 65 && r <= 240 && 60 % (r % 60 ? 60 / gcd60(r % 60) : 1) === 0 && 60 / gcd60(r % 60) <= 4 && vals('drive', [x + y, v1, v2, Math.floor(r / 60), r % 60]);
    }),
  read: (v) => {
    const [L, v1, v2, h, m] = v.f.map((x, i) => rInt(x, drive.kind.f[i].name, { min: i >= 3 ? 0 : 1, max: i === 4 ? 59 : i === 0 ? 100000 : 9999 }));
    if (v1 === v2) throw new UserError('2つの速さが同じだと、道のりが決まりません。ちがう速さにしてください');
    if (h + m === 0) throw new UserError('かかった時間は、0 より長くしてください');
    return { L, v1, v2, T: qadd(Q(h), Q(m, 60)), rest: 0, how: 'dist', car: true, hm: [h, m] };
  },
  text: (p) => `${p.L}kmを時速${p.v1}kmと時速${p.v2}kmで${p.hm![0]}時間${p.hm![1] ? `${p.hm![1]}分` : ''}`,
  ask: (p) => `A 市から ${p.L} km はなれた B 市まで、自動車で行く。一般道路を時速 ${p.v1} km、高速道路を時速 ${p.v2} km で走ると、全部で ${p.hm![0] ? `${p.hm![0]} 時間` : ''}${p.hm![1] ? ` ${p.hm![1]} 分` : ''}かかった。一般道路と高速道路の道のりは、それぞれ何 km？`.replace('で  ', 'で '),
  start: () => '一般道路と高速道路の道のりを求める',
  solve: travel,
};
function gcd60(m: number): number {
  let [a, b] = [60, m];
  while (b) [a, b] = [b, a % b];
  return a;
}

/* ---- pass：とうげをこえる往復 ---- */

interface PassP {
  up: number;
  down: number;
  T1: number;
  T2: number;
}
export const pass: Word<PassP> = {
  kind: {
    k: 'pass',
    name: 'とうげをこえる往復',
    group: '速さ',
    sub: '行きと帰りで、上りと下りが逆',
    form: 'A 町から、とうげをこえて B 町へ行く。\n上りは分速 {0} m、下りは分速 {1} m。\n行きは {2} 分、帰りは {3} 分かかった',
    f: [
      { name: '上りの分速', ops: '', size: 's' },
      { name: '下りの分速', ops: '', size: 's' },
      { name: '行きの時間', ops: '', size: 's' },
      { name: '帰りの時間', ops: '', size: 's' },
    ],
    ex: [vals('pass', [50, 75, 56, 64]), vals('pass', [40, 60, 65, 60]), vals('pass', [60, 80, 45, 53])],
    note: 'A 町からとうげ、とうげから B 町の道のりを求める',
  },
  make: (t) =>
    until(() => {
      const [a, b] = t.pick([[40, 60], [50, 75], [60, 80], [50, 80], [60, 90], [40, 80]] as const),
        x = t.ri(5, 30) * 100,
        y = t.ri(5, 30) * 100,
        T1 = x / a + y / b,
        T2 = x / b + y / a;
      return x !== y && T1 % 1 === 0 && T2 % 1 === 0 && T1 <= 90 && T2 <= 90 && vals('pass', [a, b, T1, T2]);
    }),
  read: (v) => {
    const [up, down, T1, T2] = v.f.map((x, i) => rInt(x, pass.kind.f[i].name, { min: 1, max: 9999 }));
    if (up === down) throw new UserError('上りと下りの速さが同じだと、行きも帰りも同じ時間になり、とうげの場所が決まりません。ちがう速さにしてください');
    return { up, down, T1, T2 };
  },
  text: (p) => `とうげをこえる往復：上り分速${p.up}m、下り分速${p.down}m、行き${p.T1}分、帰り${p.T2}分`,
  ask: (p) => `A 町から、とうげをこえて B 町まで行き、同じ道を帰ってきた。上り坂は分速 ${p.up} m、下り坂は分速 ${p.down} m で歩くと、行きは ${p.T1} 分、帰りは ${p.T2} 分かかった。A 町からとうげまでと、とうげから B 町までの道のりは、それぞれ何 m？`,
  start: () => 'とうげまでの道のりと、とうげからの道のりを求める',
  solve(p) {
    const { up, down, T1, T2 } = p;
    const r = cramer(Q(1, up), Q(1, down), T1, Q(1, down), Q(1, up), T2)!,
      { x, y } = r;
    const f = new Flow(new Simul(`[x/${up}]+[y/${down}]=${T1}`, `[x/${down}]+[y/${up}]=${T2}`));
    const tab = new StepTable('w', [['', '"A 〜 とうげ"', '"とうげ 〜 B"', '合計'], ['"道のり（m）"', { v: 'x', at: 1 }, { v: 'y', at: 1 }, null], ['行き（分）', { v: `[x/${up}]`, at: 2 }, { v: `[y/${down}]`, at: 2 }, `${T1}`], ['帰り（分）', { v: `[x/${down}]`, at: 4 }, { v: `[y/${up}]`, at: 4 }, `${T2}`]], { head: 'both', size: 13 });
    const ok = isPos(x) && isPos(y);
    const hill = (k: number, v: Kn, who: { s: number; back: boolean } | null): Block => {
      const fx = v.x && v.y && ok ? Math.min(0.72, Math.max(0.28, num(x) / (num(x) + num(y)))) : 0.5;
      const A: [number, number] = [26, 88],
        P: [number, number] = [26 + 275 * fx, 38],
        B: [number, number] = [301, 88];
      const px: Pen = k ? 'a' : 'g',
        py: Pen = k ? 'c' : 'g';
      const els: El[] = [poly('hill', [at(...A), at(...P), at(...B)], { fill: 0.1, line: false, pen: 'g', enter: 'none' }), seg('ha', at(...A), at(...P), { pen: px, w: 4 }), seg('hb', at(...P), at(...B), { pen: py, w: 4 })];
      els.push(txt('nA', at(10, 92), '"A"', { size: 14, bold: true }), txt('nB', at(317, 92), '"B"', { size: 14, bold: true }), dotp('pk', at(...P), { pen: 'b', r: 4.5 }));
      const lx = v.x ? `${nd(v.x)} 'm'` : k ? "x 'm'" : '？',
        ly = v.y ? `${nd(v.y)} 'm'` : k ? "y 'm'" : '？';
      els.push(txt('lx', at((A[0] + P[0]) / 2 + 14, 80), lx, { size: 14, bold: true, pen: px }), txt('ly', at((B[0] + P[0]) / 2 - 14, 80), ly, { size: 14, bold: true, pen: py }));
      if (who) {
        const s = Math.min(1, Math.max(0, who.s)),
          q = s < fx ? [A[0] + ((P[0] - A[0]) * s) / fx, A[1] + ((P[1] - A[1]) * s) / fx] : [P[0] + ((B[0] - P[0]) * (s - fx)) / (1 - fx), P[1] + ((B[1] - P[1]) * (s - fx)) / (1 - fx)];
        els.push(...walker('w', q[0], q[1] - 2, { pen: who.back ? 'e' : 'd', dir: who.back ? -1 : 1 }));
        els.push(txt('dir', at(who.back ? 284 : 44, 12), who.back ? '← 帰り' : '行き →', { size: 13.5, bold: true, pen: who.back ? 'e' : 'd', enter: 'none' }));
      }
      return { els, h: 100 };
    };
    const row = (i: number): string[] => [1, 2, 3].map((j) => `${i}-${j}`);
    const fig = (k: number, v: Kn = {}, who: { s: number; back: boolean } | null = null): Scene => {
      const set: Record<string, string> = { ...(v.x ? { '1-1': nd(v.x), '2-1': nd(qdiv(v.x, Q(up))), '3-1': nd(qdiv(v.x, Q(down))) } : {}), ...(v.y ? { '1-2': nd(v.y), '2-2': nd(qdiv(v.y, Q(down))), '3-2': nd(qdiv(v.y, Q(up))) } : {}) };
      const h = k === 3 || v.on === 0 ? 2 : k === 5 || v.on === 1 ? 3 : 0;
      return sheet(`A 町からとうげをこえて B 町へ行く坂道と、行き・帰りの時間の表${k ? `。A からとうげまで ${v.x ? td(v.x) : 'x'}m、とうげから B まで ${v.y ? td(v.y) : 'y'}m` : ''}`, [
        () => hill(k, v, who ?? { s: k === 0 || k >= 4 ? (k === 0 ? 1 : 0) : 1, back: k >= 4 }),
        (yy) => tab.at(k > 5 ? 9 : k === 3 ? 3 : k, { y: yy, set, ask: k === 0 ? ['1-1', '1-2'] : k === 1 ? ['2-1', '2-2'] : k === 3 ? ['3-1', '3-2'] : false, ...(v.both ? { hot: [...row(2), ...row(3)] } : h ? { hot: row(h), signs: { row: h, v: ['+', '='] } } : {}) }),
      ], { gap: 2 });
    };
    /** 坂を1回歩く動き。上りはおそく、下りは速い */
    const go = (k: number, back: boolean) => (t: number): Scene => {
      const a = 0.5 / up,
        b = 0.5 / down,
        s = t * (a + b),
        d = s < a ? s * up : 0.5 + (s - a) * down;
      return fig(k, {}, { s: back ? 1 - d : d, back });
    };
    f.draw({ fig: fig(0), tween: go(0, false), ms: 2600, desc: '行きは、A からとうげまでが上り、とうげから B までが下り' });
    f.let('A 町からとうげの道のり', 'm', 'とうげから B 町の道のり', 'm', {
      fig: fig(1),
      quiz: askXY('A 町からとうげの道のり と とうげから B 町の道のり', [
        ['行きの道のり と 帰りの道のり', '同じ道を往復するから、行きと帰りの道のりは同じだよ'],
        ['上りの速さ と 下りの速さ', '速さは、2つとも分かっているよ'],
      ]),
      why: why('なぜ、上りと下りの道のりを x、y にしないの？', '行きの上りと、帰りの上りは、**べつの坂**だから。', [{ text: '行きに上った坂は、帰りには下り坂になる。場所で分けておけば、行きでも帰りでも同じ $x$、$y$ が使える。' }]),
    });
    f.put([name('A 〜 とうげ', `[x/${up}] "分"`), name('とうげ 〜 B', `[y/${down}] "分"`)], {
      label: '行きの時間を表す',
      goal: '行きにかかる時間を、坂ごとに書く',
      desc: `行きは、$x$ m を上り（分速 ${up} m）、$y$ m を下る（分速 ${down} m）`,
      fig: fig(2),
      quiz: askT('行きの、A 町からとうげまでの時間は？', `$[x/${up}]$ 分`, [
        [`$[x/${down}]$ 分`, '行きは、A からとうげまでは上り坂だよ'],
        [`$[${up}/x]$ 分`, '時間 ＝ 道のり ÷ 速さ だよ'],
        [`$${nx(up, 'x')}$ 分`, '速さ×道のりは、時間にはならないよ'],
      ]),
      why: whyTime(up, 'm', '分'),
    });
    f.eq(0, {
      fig: fig(3),
      label: '行きの式をつくる',
      desc: `「行き」の行を、横に見る。合わせて ${T1} 分`,
      quiz: askE('「行き」の行からできる式は、どれ？', `[x/${up}]+[y/${down}]=${T1}`, [
        [`[x/${up}]+[y/${down}]=${T2}`, `${T2} 分は、帰りの時間だよ`],
        [`x+y=${T1}`, '$x+y$ は道のり。時間とは、＝ でむすべないよ'],
        [`${lin(up, down)}=${T1}`, '時間 ＝ 道のり ÷ 速さ だよ'],
      ]),
    });
    f.put([name('A 〜 とうげ', `[x/${down}] "分"`), name('とうげ 〜 B', `[y/${up}] "分"`)], {
      label: '帰りの時間を表す',
      goal: '帰りにかかる時間も、坂ごとに書く',
      desc: `帰りは反対の向き。$y$ m を上り、$x$ m を下る`,
      fig: fig(4, {}, { s: 0, back: true }),
      tween: go(4, true),
      ms: 2600,
      quiz: askT('帰りの、とうげと A 町の間の時間は？', `$[x/${down}]$ 分`, [
        [`$[x/${up}]$ 分`, '帰りは、その坂を下るよ'],
        [`$[y/${down}]$ 分`, 'とうげと A 町の間の道のりは、どちらの文字だったかな？'],
      ]),
      why: why('なぜ、わる数が入れかわるの？', '道のりは同じでも、**向きが変わると、上りと下りが入れかわる**から。', [{ play: [fig(4, {}, { s: 1, back: true }), fig(4, {}, { s: 0.75, back: true }), fig(4, {}, { s: 0.5, back: true }), fig(4, {}, { s: 0.25, back: true }), fig(4, {}, { s: 0, back: true })], note: '帰りは、緑の坂を上って、青い坂を下る', ms: 700 }], '帰りも $[x/' + up + ']$ のままにするのが、いちばん多いまちがい。'),
    });
    f.eq(1, {
      fig: fig(5),
      label: '帰りの式をつくる',
      desc: `「帰り」の行を、横に見る。合わせて ${T2} 分`,
      quiz: askE('「帰り」の行からできる式は、どれ？', `[x/${down}]+[y/${up}]=${T2}`, [
        [`[x/${up}]+[y/${down}]=${T2}`, '左辺が、行きのままだよ。上りと下りは入れかわったかな？'],
        [`[x/${down}]+[y/${up}]=${T1}`, `${T1} 分は、行きの時間だよ`],
      ]),
      why: why('なぜ、式が2つできるの？', '同じ道でも、**行きと帰りで、かかる時間がちがう**から。', [{ text: `上りと下りの速さがちがうので、行きは ${T1} 分、帰りは ${T2} 分。このちがいが、2つめの手がかりになる。` }]),
    });
    f.solve((v) => fig(6, v));
    const l = [name('行き', `${nd(qdiv(x, Q(up)))}+${pd(qdiv(y, Q(down)))}=${T1}`), name('帰り', `${nd(qdiv(x, Q(down)))}+${pd(qdiv(y, Q(up)))}=${T2}`)];
    if (!ok) {
      const q = isPos(x) ? y : x;
      f.check(l, { ok: false, fig: fig(6, r), desc: `計算は合っている。でも、道のりが $${nd(q)}$ m は、おかしい`, why: fitPos('道のり') });
      return f.none(`この数だと、道のりが${q.n ? '負の数になる' : ' 0 m になる'}`, { desc: '式の解が、いつも答えになるとはかぎらない', check: '上りと下りの速さのちがいにくらべて、行きと帰りの時間がちがいすぎる。' });
    }
    f.check(l, { fig: fig(6, r), desc: '行きも帰りも、かかる時間が問題と合う', why: fitPos('道のり') });
    f.answer(`A 町からとうげ **${td(x)} m**${about(x, 'm')}、とうげから B 町 **${td(y)} m**${about(y, 'm')}`, {
      desc: '$x$ は A 町からとうげまで、$y$ はとうげから B 町まで',
      quiz: askAns(`A 町からとうげ $${nd(x)}$ m、とうげから B 町 $${nd(y)}$ m`, [
        nd(x) !== nd(y) && [`A 町からとうげ $${nd(y)}$ m、とうげから B 町 $${nd(x)}$ m`, '$x$ は、どちらの道のりだったかな？'],
        [`全部で $${nd(qadd(x, y))}$ m`, 'とうげまでと、とうげからを、分けて答えよう'],
      ]),
    });
    const S = qadd(x, y);
    return f.done(`行きと帰りを合わせると、全部の道のり $${nd(S)}$ m を、上りで1回、下りで1回通ることになる。$[${nd(S)}/${up}]+[${nd(S)}/${down}]=${nd(qadd(qdiv(S, Q(up)), qdiv(S, Q(down))))}$（分）で、$${T1}+${T2}=${T1 + T2}$ と合う。`);
  },
};
