/* 箱ひげ図STEP の共通の手：データを小さい順にならべて、四分位数を求めるまで。
 * データが1つの問題では1手ずつ、2つのデータをくらべる問題などでは、1つのデータを1まとまりにして見せる。 */
import { Q, qadd, qdiv, qeq, qmul, qsub, type Rat } from '../../core/rational.ts';
import { paper } from '../../figure/chart.ts';
import type { Scene } from '../../figure/scene.ts';
import { choose, why, type Builder, type Ng } from '../../kit/build.ts';
import { calc0, eq, say, type Line } from '../../kit/line.ts';
import type { Quiz, Why } from '../../kit/theme.ts';
import { chooseVal } from '../../kit/value.ts';
import { cards, em, listAlt, plot, posFig, rows, strip, type Look, type Stage } from './figs.ts';
import { avgMx, dataOf, iqrOf, M5, mean2, N5, NAME5, one, PEN5, posT, posT2, rangeOf, subMx, T, U, V, X, type Ctx, type Data, type Five } from './stat.ts';

/* ---- 図 ---- */

export interface St {
  stage: Stage;
  /** 色をつける四分位数（1〜3） */
  mark?: readonly number[];
  /** 見せる値 */
  got?: readonly number[];
  /** いま見ている半分 */
  half?: 'L' | 'R';
  spans?: readonly ('range' | 'iqr')[];
  look?: (r: number) => Look;
  label?: (i: number) => string;
  /** 部品の id の前につける文字（2つのデータを続けて見せるとき） */
  pre?: string;
  /** 下の表に出す値を、カードの値とは別に決めるとき */
  five?: Five;
}
/** カードと、5つの値の表 */
export function rawFig(D: Data, s: St, name: string = ''): Scene {
  const { n, cut: c } = D,
    mark = s.mark ?? [];
  const look = (r: number): Look => {
    const own = s.look?.(r) ?? {};
    if (s.stage === 0) return own;
    const k = mark.find((j) => r === c.pos[j].a || r === c.pos[j].b);
    const off = (s.half === 'L' && r > c.h) || (s.half === 'R' && r <= n - c.h);
    return { ...own, ...(k ? { pen: PEN5[k], hot: k === mark[mark.length - 1] && !s.spans } : {}), ...(off ? { o: 0.35, hot: false } : {}) };
  };
  const C = cards(D, s.stage, { look, label: s.label, pre: s.pre }),
    f = s.five ?? D.five,
    S = strip(f, s.got ?? [], C.h + 8, { spans: s.spans });
  const order = s.stage === 0 ? `データのカード。${(D.n <= 20 ? D.v : D.v.slice(0, 12)).map(X).join('、')}${D.n > 20 ? ' など' : ''}` : `小さい順にならべたカード。${listAlt(D)}`;
  const got = (s.got ?? []).map((k) => `${NAME5[k]} ${X(f[k])}`).join('、');
  return paper([...C.els, ...S.els], S.h + 4, `${name}${s.label ? (s.stage ? '小さい順にならべたカード' : 'データのカード') : order}${s.stage >= 2 ? '。前半と後半に分けてある' : ''}${got ? `。${got}` : ''}`);
}

/** 数のならびを、1行に入る長さで切る */
export function listRows(vs: readonly string[], room: number = 19): Line[] {
  const out: string[] = [];
  let s = '';
  vs.forEach((v, i) => {
    const t = s ? `${s}, ${v}` : v;
    if (s && em(t) > room) {
      out.push(`${s},`);
      s = v;
    } else s = t;
    if (i === vs.length - 1) out.push(s);
  });
  return out.map((x) => calc0(x));
}

/* ---- なぜ？ ---- */

function whySort(D: Data): Why {
  const p = D.cut.pos[2],
    i = p.a - 1,
    v = D.v[i],
    lo = D.v.filter((q) => V(q) < V(v)).length,
    hi = D.v.filter((q) => V(q) > V(v)).length;
  return why(
    'なぜ、小さい順にならべるの？',
    '四分位数は、データを **大きさの順で** 4つに分ける切れ目の値だから。',
    D.sorted
      ? [{ text: 'このデータは、はじめから小さい順にならんでいる。だから、このまま真ん中をさがせる。' }, { fig: rawFig(D, { stage: 1 }) }]
      : [
          { fig: rawFig(D, { stage: 0, look: (r) => (r === p.a ? { pen: 'e', hot: true } : { o: 0.5 }) }) },
          { text: `はじめの順のまま、真ん中あたりの $${T(v)}$ を見ても、$${T(v)}$ より小さい値は $${lo}$個、大きい値は $${hi}$個。${lo === hi ? 'たまたま同じ個数だけれど、いつもこうなるとはかぎらない。' : '同じ個数に分かれていないので、真ん中の値ではない。'}` },
        ],
    'ならべかえずに真ん中を見るのが、よくあるまちがい。',
  );
}
function whyMid(D: { n: number; cut: Data['cut'] }): Why {
  const c = D.cut,
    n = D.n;
  return why(
    c.odd ? `$${n}$個の真ん中は、どうやって見つけるの？` : `$${n}$個のとき、なぜ真ん中が2つあるの？`,
    '真ん中は、左と右に **同じ個数** が残る所。',
    [
      { play: [posFig(n, 1, [], `${n}個を小さい順にならべた列`), posFig(n, 1, [2], `${n}個の真ん中に色をつけた列`)] },
      c.odd
        ? { text: `$${n}$個のうち、$${c.pos[2].a}$番目なら、左に $${c.h}$個、右に $${c.h}$個。\n$(${n}+1)÷2=${c.pos[2].a}$ で求められる。` }
        : { text: `$${n}÷2=${c.h}$ だから、$${c.h}$個ずつに分かれる。真ん中の線は、$${c.h}$番目と $${c.h + 1}$番目の間。だから、この2つの平均を中央値にする。` },
    ],
    '「何番目か」と「その値」はちがう。番目の数を、そのまま答えにしないように。',
  );
}
function whySplit(D: Data): Why {
  const c = D.cut;
  return c.odd
    ? why(
        '中央値は、なぜ前半にも後半にも入れないの？',
        `真ん中の1個をのぞくと、前半と後半が **同じ個数** になるから。`,
        [
          { play: [posFig(D.n, 1, [2], `${D.n}個の列。真ん中に色がついている`), posFig(D.n, 2, [2], `真ん中の1個をのぞいて、${c.h}個ずつに分けた列`)] },
          { text: `のぞくと、$${c.h}$個と $${c.h}$個。もし前半に入れると、前半は $${c.h + 1}$個、後半は $${c.h}$個になって、そろわない。` },
        ],
        '個数が奇数のときだけ、真ん中の1個をのぞく。偶数のときは、のぞくものは無い。',
      )
    : why(
        `$${D.n}$個のときは、どこで分けるの？`,
        `個数が偶数なら、ちょうど半分の **$${c.h}$個ずつ** に分けられる。`,
        [{ play: [posFig(D.n, 1, [2], `${D.n}個の列`), posFig(D.n, 2, [2], `${c.h}個ずつに分けた列`)] }, { text: '中央値は、2つの値の「間」にある線。だから、のぞくデータは1つも無い。' }],
        '個数が奇数のときは、真ん中の1個をのぞいてから分ける。',
      );
}
function whyQ1(D: { n: number; cut: Data['cut'] }): Why {
  const c = D.cut,
    k = one(c.pos[1]) ? (c.h - 1) / 2 : c.h / 2;
  return why(
    'なぜ、前半の中央値が第1四分位数なの？',
    '半分にしたものを、もう1回半分にすると、**4つ** に分かれる。その1つめの切れ目が第1四分位数。',
    [
      { play: [posFig(D.n, 1, [2], '真ん中で分ける前の列'), posFig(D.n, 2, [2], '2つに分けた列'), posFig(D.n, 3, [2, 1, 3], '4つに分けた列')] },
      { text: `どの組も $${k}$個ずつ。「四分位数」は、**4つに分ける位置の数** という意味。第2四分位数は、中央値のこと。` },
    ],
  );
}
/** 表計算ソフトの、よく使われる求め方（個数−1 を 3/4 倍した所）。教科書の値とくらべるためだけに使う */
export function softQ3(s: readonly Rat[]): Rat {
  const t = qmul(Q(s.length - 1), Q(3, 4)),
    k = Math.floor(V(t) + 1e-9),
    r = qsub(t, Q(k));
  return qadd(s[k], qmul(r, qsub(s[Math.min(s.length - 1, k + 1)], s[k])));
}
function whyQ3(D: Data): Why {
  const w = softQ3(D.s),
    same = qeq(w, D.five[3]);
  return why(
    'コンピュータの答えとちがうのは、なぜ？',
    '四分位数の求め方は、1つではない。中学校では「前半・後半に分けて、それぞれの中央値」で求める。',
    [
      { text: `表計算ソフトには、番号の間を細かく分けて計算する求め方もある。このデータの第3四分位数を、その方法で求めると $${T(w)}$。教科書の方法では $${T(D.five[3])}$。${same ? 'このデータでは、たまたま同じになった。' : '少しちがうけれど、どちらも計算まちがいではない。'}` },
      { fig: rawFig(D, { stage: 3, mark: [1, 2, 3], got: [0, 1, 2, 3, 4] }) },
    ],
    'テストでは、教科書の方法で答えよう。',
  );
}
export function whyRange(f: Five, c: Ctx): Why {
  return why('範囲は、何を表しているの？', 'データの **はしからはしまでの広さ**。大きいほど、全体が広く散らばっている。', [
    { play: [plot(f, { alt: '箱ひげ図' }), plot(f, { spans: ['range'], alt: '箱ひげ図。最小値から最大値までに矢印がついている' })] },
    { text: `いちばん大きい値 ${U(f[4], c)} と、いちばん小さい値 ${U(f[0], c)} の差。間にあるデータは、計算に使わない。` },
  ]);
}
export function whyIqr(f: Five, c: Ctx): Why {
  const far = [f[0], f[1], f[2], f[3], qadd(f[4], rangeOf(f))] as unknown as Five;
  return why(
    '範囲があるのに、なぜ四分位範囲も使うの？',
    '四分位範囲は、両はしの約 $25$%ずつをのぞいた、**真ん中の約半分** の広さ。かけはなれた値のえいきょうを受けにくい。',
    [
      {
        fig: rows(
          [
            { id: 'wa', name: 'もと', f, pen: 'a', span: 'range', spanV: `"範囲 "${T(rangeOf(f))}` },
            { id: 'wb', name: '変えた', f: far, pen: 'b', span: 'range', spanV: `"範囲 "${T(rangeOf(far))}` },
          ],
          '最大値だけを大きくした箱ひげ図とくらべる図。箱は同じで、ひげだけがのびている',
        ),
      },
      { text: `最大値だけを ${U(far[4], c)} に変えてみると、範囲は $${T(rangeOf(f))}$ から $${T(rangeOf(far))}$ になる。でも、箱は動かないので、四分位範囲は変わらない。` },
    ],
    '範囲は「最大値 − 最小値」、四分位範囲は「第3四分位数 − 第1四分位数」。まざりやすいので注意。',
  );
}

/* ---- 手 ---- */

export interface QuartOpt {
  c: Ctx;
  /** 「A組」など。書くと、名前をつけて1まとまりにたたむ */
  fold?: string;
  /** たたんだまとまりの「いまの目的」 */
  goal?: string;
  /** 図を自分で決める（省くと、カードと表） */
  fig?: (s: St) => Scene;
}
/** 四分位数を1つ求める式 */
export function quartLine(D: Data, k: number): Line {
  const p = D.cut.pos[k],
    a = D.s[p.a - 1],
    b = D.s[p.b - 1];
  return eq(M5(k), one(p) || qeq(a, b) ? T(D.five[k]) : `${avgMx(a, b)}=${T(D.five[k])}`);
}
const quartDesc = (D: Data, k: number, c: Ctx, where: string): string => {
  const p = D.cut.pos[k],
    a = D.s[p.a - 1],
    b = D.s[p.b - 1];
  if (one(p)) return `${where}の値は ${U(a, c)}。これが${N5(k)}`;
  if (qeq(a, b)) return `${where}は、どちらも $${T(a)}$。平均も $${T(a)}$ で、これが${N5(k)}`;
  return `$${T(a)}$ と $${T(b)}$ の平均を計算して、${N5(k)}は ${U(D.five[k], c)}`;
};
/** 四分位数の値を聞く問い */
function quizQ(D: Data, k: number): Quiz[] {
  const p = D.cut.pos[k],
    { s, v, n, cut: c } = D,
    a = s[p.a - 1],
    b = s[p.b - 1],
    raw = mean2(v[p.a - 1], v[p.b - 1]);
  const incl = !c.odd || k === 2 ? null : k === 1 ? dataOf(s.slice(0, c.h + 1)).five[2] : dataOf(s.slice(n - c.h - 1)).five[2];
  const m = (q: Rat | number): string => `$${T(q)}$`;
  return chooseVal(`${NAME5[k]}は、いくつ？`, m(D.five[k]), [
    k === 2 && !D.sorted && [m(raw), 'ならべかえる前の真ん中を見ているよ。小さい順のカードで数えよう'],
    incl && [m(incl), '中央値を、半分の中に入れて数えていないかな'],
    !one(p) && [m(a), '真ん中は2つあるよ。片方だけでなく、2つの平均にしよう'],
    !one(p) && [m(b), '真ん中は2つあるよ。片方だけでなく、2つの平均にしよう'],
    one(p) && [m(p.a), 'それは「何番目か」の数。そのカードに書いてある値を答えよう'],
    p.b < n && [m(s[p.b]), 'となりのカードを見ているよ。もう1回、番目を数えよう'],
    p.a > 1 && [m(s[p.a - 2]), 'となりのカードを見ているよ。もう1回、番目を数えよう'],
  ]);
}
const half = (D: Data, k: 1 | 3): string => {
  const c = D.cut,
    r = c.h % 2 ? `$${(c.h + 1) / 2}$番目` : `$${c.h / 2}$番目と $${c.h / 2 + 1}$番目`;
  return k === 1 ? `前半 $${c.h}$個の真ん中は、${r}` : `後半 $${c.h}$個の真ん中は、後半の ${r}`;
};
/** 小さい順にならべる → 中央値 → 2つに分ける → 第1・第3四分位数 */
export function quart(b: Builder, D: Data, o: QuartOpt): void {
  const { n, cut: c } = D,
    F = o.fig ?? ((s: St) => rawFig(D, s)),
    ctx = o.c,
    fold = o.fold;
  const steps: { g: Parameters<Builder['group']>[0]; s: [Line | Line[], Parameters<Builder['step']>[1]][] }[] = [];
  const few = n <= 13;

  /* 1. ならべる */
  steps.push({
    g: {
      label: D.sorted ? 'ならび方を確かめる' : '小さい順にならべる',
      goal: '小さい順にならべて、分けられるようにする',
      desc: `${D.sorted ? 'もう小さい順にならんでいる' : '小さい順にならべかえた'}。左はしの $${T(D.s[0])}$ が${N5(0)}、右はしの $${T(D.s[n - 1])}$ が${N5(4)}`,
      quiz: D.sorted
        ? []
        : [
            {
              q: '四分位数を求めたい。はじめにすることは？',
              ok: '小さい順にならべる',
              ng: [
                { a: 'このままの順で、真ん中の値を見る', why: 'ばらばらの順の真ん中は、大きさの真ん中とはかぎらないよ' },
                { a: 'データをぜんぶたして、個数でわる', why: 'それは平均値の求め方。四分位数は、ならべて分けるよ' },
              ],
            },
          ],
    },
    s: [[few ? listRows(D.s.map(T)) : say(`${N5(0)} ${U(D.s[0], ctx)}、${N5(4)} ${U(D.s[n - 1], ctx)}`), { why: whySort(D), fig: F({ stage: 1, got: [0, 4] }) }]],
  });

  /* 2. 中央値 */
  const p2 = c.pos[2];
  steps.push({
    g: {
      label: '中央値を求める',
      goal: `$${n}$個の真ん中の値を求める`,
      desc: `${posT2(p2)}で、${N5(2)}は ${U(D.five[2], ctx)}`,
      quiz: [
        ...chooseVal2(`$${n}$個の真ん中は、小さいほうから何番目？`, posT(p2), [
          c.odd ? [`$${c.h}$番目`, `左に $${c.h - 1}$個、右に $${n - c.h}$個で、そろわないよ`] : [`$${c.h}$番目`, `左に $${c.h - 1}$個、右に $${n - c.h}$個で、そろわないよ`],
          c.odd ? [`$${p2.a}$番目と $${p2.a + 1}$番目`, '個数が奇数のときは、真ん中は1つだけだよ'] : [`$${c.h + 1}$番目`, `左に $${c.h}$個、右に $${n - c.h - 1}$個で、そろわないよ`],
          c.odd ? [`$${p2.a + 1}$番目`, `左に $${p2.a}$個、右に $${n - p2.a - 1}$個で、そろわないよ`] : null,
        ]),
        ...quizQ(D, 2),
      ],
    },
    s: [
      [say(`真ん中は、小さいほうから ${posT(p2)}`), { label: '真ん中の場所', desc: c.odd ? `左にも右にも $${c.h}$個ずつ残る所が、真ん中` : `$${n}÷2=${c.h}$ だから、$${c.h}$番目と $${c.h + 1}$番目の間が真ん中`, why: whyMid(D), fig: F({ stage: 1, mark: [2], got: [0, 4] }) }],
      [quartLine(D, 2), { label: '中央値の値', desc: quartDesc(D, 2, ctx, posT(p2)), fig: F({ stage: 1, mark: [2], got: [0, 2, 4] }) }],
    ],
  });

  /* 3. 前半と後半 */
  steps.push({
    g: {
      label: '前半と後半に分ける',
      goal: '同じ個数の、前半と後半に分ける',
      desc: c.odd ? `真ん中の1個（中央値）をのぞいて、前半 $${c.h}$個と後半 $${c.h}$個に分けた` : `ちょうど半分ずつ、前半 $${c.h}$個と後半 $${c.h}$個に分けた`,
      quiz: chooseVal2('前半と後半は、どう分ける？', c.odd ? `$${c.pos[2].a}$番目をのぞいて、$${c.h}$個ずつ` : `のぞかずに、$${c.h}$個ずつ`, [
        c.odd ? [`前半 $${c.h + 1}$個、後半 $${c.h}$個`, '前半と後半の個数がちがうよ。同じ個数にするには？'] : [`真ん中の2個をのぞいて、$${c.h - 1}$個ずつ`, '個数が偶数なら、何ものぞかなくても、同じ個数に分けられるよ'],
        [c.odd ? `$${c.pos[2].a}$番目を両方に入れて、$${c.h + 1}$個ずつ` : `前半 $${c.h + 1}$個、後半 $${c.h - 1}$個`, c.odd ? '教科書の方法では、中央値はどちらにも入れないよ' : '前半と後半の個数がちがうよ'],
      ]),
    },
    s: [[say(`前半 $1$〜$${c.h}$番目、後半 $${n - c.h + 1}$〜$${n}$番目`), { why: whySplit(D), fig: F({ stage: 2, mark: [2], got: [0, 2, 4] }) }]],
  });

  /* 4・5. 第1・第3四分位数 */
  ([1, 3] as const).forEach((k) => {
    const p = c.pos[k],
      before = k === 1 ? [0, 2, 4] : [0, 1, 2, 4],
      after = k === 1 ? [0, 1, 2, 4] : [0, 1, 2, 3, 4],
      H = k === 1 ? 'L' : 'R',
      stage = k === 1 ? 2 : 3;
    steps.push({
      g: {
        label: `${NAME5[k]}を求める`,
        goal: k === 1 ? '前半の中央値を求める' : '後半の中央値を求める',
        desc: `${k === 1 ? '前半' : '後半'}の中央値だから、${N5(k)}は ${U(D.five[k], ctx)}`,
        quiz: quizQ(D, k),
      },
      s: [
        [
          say(k === 1 ? `前半の真ん中は ${posT(p)}` : `後半の真ん中は ${posT(p)}`),
          { label: k === 1 ? '前半の真ん中' : '後半の真ん中', desc: k === 1 ? half(D, 1) : `${half(D, 3)}。全体で数えると ${posT(p)}`, why: fold ? undefined : k === 1 ? whyQ1(D) : whyQ3(D), fig: F({ stage, mark: k === 1 ? [2, 1] : [2, 1, 3], got: before, half: H }) },
        ],
        [quartLine(D, k), { label: `${NAME5[k]}の値`, desc: quartDesc(D, k, ctx, posT(p)), fig: F({ stage: 3, mark: k === 1 ? [2, 1] : [2, 1, 3], got: after, half: k === 1 ? 'L' : undefined }) }],
      ],
    });
  });

  if (!fold) {
    steps.forEach((x) => {
      b.group(x.g);
      x.s.forEach(([l, so]) => b.step(l, so));
    });
    return;
  }
  /* たたむとき：1つのデータを1まとまりに。問いは、最後の第3四分位数を1つだけ */
  const f = D.five;
  b.group({
    label: `${fold}の四分位数`,
    goal: o.goal ?? `${fold}の四分位数を求める`,
    desc: `${fold}は、${N5(1)} $${T(f[1])}$、${N5(2)} $${T(f[2])}$、${N5(3)} $${T(f[3])}$`,
    quiz: foldQuiz(D, fold),
  });
  steps.forEach((x, i) => {
    /* 場所をさがす手と、値を求める手を、1つにまとめる */
    const [l, so] = x.s[x.s.length - 1];
    if (i === 2) return;
    b.step(l, { ...so, label: x.g.label, desc: i === 0 ? x.g.desc : `${posT(c.pos[i === 1 ? 2 : i === 3 ? 1 : 3])}を見る。${so?.desc ?? ''}`, why: i === 0 ? whySort(D) : i === 1 ? whyMid(D) : i === 3 ? whySplit(D) : undefined });
  });
}
function foldQuiz(D: Data, name: string): Quiz[] {
  const f = D.five,
    t = (a: Rat, m: Rat, z: Rat): string => `$${T(a)}$、$${T(m)}$、$${T(z)}$`,
    { s, cut: c, n } = D;
  /* ならべかえずに、番目だけ正しく数えたとき */
  const [raw, raw2, raw3] = [1, 2, 3].map((k) => mean2(D.v[c.pos[k].a - 1], D.v[c.pos[k].b - 1]));
  const i1 = dataOf(s.slice(0, c.h + 1)).five[2],
    i3 = dataOf(s.slice(n - c.h - 1)).five[2];
  return chooseVal2(`${name}の四分位数は？（第1、中央値、第3の順）`, t(f[1], f[2], f[3]), [
    !D.sorted && [t(raw, raw2, raw3), 'ならべかえる前の順で、番目を数えているよ'],
    c.odd && [t(i1, f[2], i3), '中央値を、前半と後半に入れて数えていないかな'],
    [t(f[0], f[2], f[4]), '両はしは、最小値と最大値。四分位数は、半分ずつの真ん中だよ'],
    !one(c.pos[1]) && [t(s[c.pos[1].a - 1], f[2], s[c.pos[3].a - 1]), '真ん中が2つあるときは、2つの平均にしよう'],
    [t(s[Math.min(n - 1, c.pos[1].b)], f[2], s[Math.min(n - 1, c.pos[3].b)]), '前半と後半の真ん中を、もう1回数えよう'],
  ]);
}
/** ことばのまじった選択肢（見た目が同じものだけを除く） */
export const chooseVal2 = (q: string, ok: string, ng: readonly (Ng | null | undefined | false)[], good?: string): Quiz[] => choose(q, ok, ng, good, (a, b) => a.replace(/\s/g, '') === b.replace(/\s/g, ''), (a, b) => a.replace(/\s/g, '') === b.replace(/\s/g, ''));

/* ---- 範囲・四分位範囲 ---- */

export function addRange(b: Builder, f: Five, c: Ctx, fig: Scene, name: string = ''): void {
  const r = rangeOf(f);
  b.add(eq('"範囲"', `${subMx(f[4], f[0])}=${T(r)}`), {
    label: `${name}範囲を求める`,
    goal: `${name}最大値と最小値の差を求める`,
    desc: `${N5(4)} ${U(f[4], c)} から ${N5(0)} ${U(f[0], c)} をひいて、範囲は ${U(r, c)}`,
    why: whyRange(f, c),
    fig,
    quiz: chooseVal(`${name}範囲を求める式は、どれ？`, `$${subMx(f[4], f[0])}$`, [
      [`$${subMx(f[3], f[1])}$`, 'それは四分位範囲。範囲は、はしからはしまでだよ'],
      [`$${subMx(f[4], f[2])}$`, '中央値からではなく、いちばん小さい値からの広さだよ'],
      [`$${subMx(f[4], f[1])}$`, 'ひくのは、いちばん小さい値だよ'],
      [`$${T(f[4])}+${T(f[0]).startsWith('-') ? `(${T(f[0])})` : T(f[0])}$`, '広さは、たし算ではなく差で求めるよ'],
    ]),
  });
}
export function addIqr(b: Builder, f: Five, c: Ctx, fig: Scene, name: string = '', w: Why = whyIqr(f, c)): void {
  const r = iqrOf(f);
  b.add(eq('"四分位範囲"', `${subMx(f[3], f[1])}=${T(r)}`), {
    label: `${name}四分位範囲を求める`,
    goal: `${name}箱の長さ（真ん中の約半分の広さ）を求める`,
    desc: `${N5(3)} ${U(f[3], c)} から ${N5(1)} ${U(f[1], c)} をひいて、四分位範囲は ${U(r, c)}`,
    why: w,
    fig,
    quiz: chooseVal(`${name}四分位範囲は、いくつ？`, `$${T(r)}$`, [
      [`$${T(rangeOf(f))}$`, 'それは範囲。四分位範囲は、四分位数どうしの差だよ'],
      [`$${T(qsub(f[2], f[1]))}$`, 'ひかれる数は、中央値ではなく第3四分位数だよ'],
      [`$${T(qsub(f[4], f[1]))}$`, 'ひかれる数は、最大値ではなく第3四分位数だよ'],
      [`$${T(qdiv(qadd(f[1], f[3]), Q(2)))}$`, '平均ではなく、差を求めるよ'],
    ]),
  });
}
