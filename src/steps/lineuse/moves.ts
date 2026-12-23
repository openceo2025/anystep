/* どの型でも使う「手」と「なぜ？」。
 *
 *   lineThrough … 傾きと、通る1点から、その区間の式をつくる（y＝ax＋b に点を入れて b を出す）
 *   useAt       … x の値から y を求める（どの式を使うかきめる → 代入する）
 *   useWhen     … y の値から x を求める（グラフの高さで、何回あるかを見る → 1つずつ解く）
 * とちゅうで変わる関数は、どの場面でも、この3つの組み合わせで解ける。 */
import { stairsOn } from '../../figure/funcfig.ts';
import { niceStep } from '../../figure/numline.ts';
import type { El } from '../../figure/scene.ts';
import { LinEq } from '../../kit/algebra.ts';
import { choose, why, type Builder, type Ng } from '../../kit/build.ts';
import { calc, ctr, eq, type Line } from '../../kit/line.ts';
import type { Quiz, Why, WhyBlock } from '../../kit/theme.ts';
import { chooseVal } from '../../kit/value.ts';
import { pMx, qnum } from '../../math/num.ts';
import { N, Q, dom, le, lin, lt, mk, pieceAt, qadd, qeq, qmul, qneg, qsub, yAt, type Duo, type Look, type Mark, type Pc, type Rat } from './core.ts';

export interface Ctx {
  b: Builder;
  D: Duo;
  /** グラフの線の id */
  id: string;
  pcs: readonly Pc[];
  /** 区間の名前（「AB の上」「休んでいる間」） */
  names: readonly string[];
  /** 時刻 t の絵とグラフ。o で、線や印を足す */
  look(t: number, o?: Partial<Look>): Look;
  /** x が n のときの言い方（「8 分後」） */
  when(n: string): string;
  /** y は何か（「面積」）と、その単位（記法のことば） */
  yn: string;
  uy: string;
}
/** 数に単位をつけた文 */
export const withU = (q: Rat, u: string): string => `$${N(q)}$ ${u}`;

/** 全部の区間の式の行 */
export const allLines = (ps: readonly Pc[]): Line[] => ps.map((p) => ctr(`y=${lin(p.a, p.b)}\u3000(${dom(p)})`));

/* ---- なぜ？ ---- */

/** 傾き＝1あたりに変わる量。グラフに階段をかいて見せる */
export function whySlope(c: Ctx, i: number, o: { title: string; rule: string; note: (u: string, d: string) => string; more?: WhyBlock[]; warn?: string }): Why {
  const p = c.pcs[i],
    x0 = qnum(p.x0),
    w = qnum(p.x1) - x0;
  /* 3段くらいになるように区切る。グラフの目もりに合う間かくをえらぶ */
  let u = niceStep(w, 3);
  if (u > w + 1e-9) u = w;
  const n = Math.max(1, Math.min(3, Math.floor(w / u + 1e-9)));
  const f = (x: number): number => qnum(p.a) * x + qnum(p.b);
  const d = qmul(p.a, Q(Math.round(u * 1000), 1000));
  const uT = N(Q(Math.round(u * 1000), 1000)),
    dT = (d.n > 0 ? '+' : '') + N(d);
  const frame = (k: number) =>
    c.D.at({
      ...c.look(x0 + k * u, { upto: { [c.id]: qnum(p.x1) }, hot: k === n ? [`${c.id}${i}`] : [], marks: [], names: [], loose: true }),
      on: (B): El[] => (k ? stairsOn(B.g, 's', f, Array.from({ length: k + 1 }, (_, j) => x0 + j * u), { ky: B.ky, tx: (j) => (j === 0 ? `+${uT}` : undefined), ty: (j) => (j === 0 ? dT : undefined) }) : []),
      alt: `グラフの上の階段。よこに ${uT} 進むたびに、たてに同じ量だけ変わる`,
    });
  return why(o.title, o.rule, [{ play: Array.from({ length: n + 1 }, (_, k) => frame(k)), note: o.note(uT, dT), ms: 900 }, ...(o.more ?? [])], o.warn);
}
/** 区間ごとに式がちがうわけ。それぞれの区間を、順に光らせる */
export function whyPieces(c: Ctx, o: { hide?: boolean; title?: string; rule: string; warn?: string }): Why {
  return why(
    o.title ?? 'なぜ式を分けるの？',
    o.rule,
    [
      {
        play: c.pcs.map((p, i) =>
          c.D.at({
            ...c.look((qnum(p.x0) + qnum(p.x1)) / 2, { hot: [`${c.id}${i}`], dim: c.pcs.map((_, j) => `${c.id}${j}`).filter((_, j) => j !== i), marks: [] }),
            now: [c.id],
            alt: `${c.names[i].replace(/\$/g, '')}のグラフが光っている`,
          }),
        ),
        note: c.pcs.map((p, i) => `${c.names[i]}：${o.hide ? `$${dom(p)}$` : `$y=${lin(p.a, p.b)}$`}`).join('\n'),
        ms: 1100,
      },
    ],
    o.warn,
  );
}
/** 「b は、とちゅうの点の y の値」ではないわけ。区間の線を、x＝0 までのばして見せる */
export function whyB(c: Ctx, i: number): Why {
  const p = c.pcs[i],
    y0 = yAt(p, p.x0);
  const base = c.look(qnum(p.x0), { upto: { [c.id]: qnum(p.x1) }, hot: [`${c.id}${i}`], marks: [mk(p.x0, y0)] });
  return why(
    '切片 b は、どうやって求めるの？',
    'グラフが通る点の $x$・$y$ を、式に入れる。$b$ だけが分からない方程式になる。',
    [
      { fig: c.D.at({ ...base, alt: `この区間の線は、x が ${N(p.x0)}、y が ${N(y0)} の点を通る` }), note: `この線は、点 $(${N(p.x0)}, ${N(y0)})$ を通る。だから、$x=${N(p.x0)}$ のとき $y=${N(y0)}$` },
      { lines: [ctr(`y=${lin(p.a, Q(0))}+b`), eq(`${pMx(p.a, true)}×${N(p.x0)}+b`, N(y0)), eq('b', N(p.b))] },
    ],
    `$b$ は、線を $x=0$ までのばしたときの $y$ の値。$x=${N(p.x0)}$ のときの $${N(y0)}$ とは、ちがうよ。`,
  );
}

/* ---- 式をつくる ---- */

export interface ThroughOpt {
  /** まとまりの名前（18字まで） */
  label: string;
  goal: string;
  /** 傾きが a になるわけ（1文） */
  aDesc: string;
  /** はじめに出す、傾きの計算の行（グラフの2点から出すとき） */
  slope?: { line: Line; desc: string };
  /** グラフがはじめから全部見えている問題（線をのばす動きをしない） */
  full?: boolean;
  /** 通る点の説明（1文） */
  pDesc: string;
  why?: Why;
  /** 問いのまちがい（はじめに使う） */
  ng?: (Ng | null | false)[];
  q?: string;
  /** 通る点（省くと、区間のはじめ） */
  at?: Rat;
  /** 図を、いつからいつまで動かすか（省くと、この区間） */
  run?: [number, number];
  /** 前の図のままにしておきたいもの */
  keep?: Partial<Look>;
  noDom?: boolean;
}
export function lineThrough(c: Ctx, i: number, o: ThroughOpt): void {
  const p = c.pcs[i],
    x0 = o.at ?? p.x0,
    y0 = yAt(p, x0),
    f = lin(p.a, p.b);
  const prev = i > 0 ? c.pcs[i - 1] : null;
  const up = { ...o.keep?.upto, ...(o.full ? {} : { [c.id]: qnum(p.x1) }) };
  const same: Partial<Look> = { ...o.keep, upto: up, hot: [`${c.id}${i}`] };
  const [t0, t1] = o.run ?? [qnum(p.x0), qnum(p.x1)];
  c.b.group({
    label: o.label,
    goal: o.goal,
    desc: `傾きは $${N(p.a)}$。点 $(${N(x0)}, ${N(y0)})$ を通るから、$y=${f}$`,
    quiz: chooseVal(
      o.q ?? 'この区間の式は、どれ？',
      `$y=${f}$`,
      [
        ...(o.ng ?? []).filter((x): x is Ng => !!x),
        !qeq(y0, p.b) && y0.n !== 0 ? [`$y=${lin(p.a, y0)}$`, `$${N(y0)}$ は、$x=${N(x0)}$ のときの $y$。切片は、$x=0$ のときの値だよ`] : null,
        prev && !qeq(prev.b, p.b) ? [`$y=${lin(p.a, prev.b)}$`, '前の区間の切片を、そのまま使っているよ。通る点を入れて求めよう'] : null,
        p.b.n !== 0 ? [`$y=${lin(p.a, Q(0))}$`, `$x=${N(x0)}$ を入れても、$y=${N(y0)}$ にならないよ`] : null,
        p.b.n !== 0 ? [`$y=${lin(p.a, qneg(p.b))}$`, `$x=${N(x0)}$ を入れて、$y=${N(y0)}$ になるか確かめよう`] : null,
        [`$y=${lin(qneg(p.a), p.b)}$`, p.a.n > 0 ? '右上がりの線だから、傾きは正の数だよ' : '右下がりの線だから、傾きは負の数だよ'],
      ],
    ),
  });
  if (o.slope) c.b.step([o.slope.line], { label: '傾きを計算する', desc: o.slope.desc, fresh: true, fig: c.D.at({ ...c.look(qnum(p.x1), { ...same, marks: [mk(p.x0, yAt(p, p.x0), { id: 'sa' }), mk(p.x1, yAt(p, p.x1), { id: 'sb' })] }) }) });
  c.b.step([ctr(`y=#${c.D.penOf(c.id)}{${lin(p.a, Q(0))}}+b`)], {
    label: '傾きをきめる',
    desc: o.aDesc,
    ...(o.why ? { why: o.why } : {}),
    ...c.D.run(t0, t1, (t) => c.look(t, { ...same, upto: { ...up, ...(o.full ? {} : { [c.id]: Math.max(qnum(p.x0), Math.min(t, qnum(p.x1))) }) }, now: [c.id] })),
  });
  const pt = c.D.at(c.look(qnum(x0), { ...same, xv: x0, yv: y0, marks: [...(o.keep?.marks ?? []), mk(x0, y0, { hot: true })] }));
  c.b.step([eq(`${pMx(p.a, true)}×#b{${N(x0)}}+b`, `#c{${N(y0)}}`)], { label: '通る点を入れる', desc: o.pDesc, why: whyB(c, i), fig: pt, fresh: true });
  const m = qmul(p.a, x0);
  if (m.n !== 0) c.b.step([eq(`${N(m)}+b`, N(y0))], { label: 'かけ算をする', desc: `$${pMx(p.a, true)}×${N(x0)}=${N(m)}$` });
  c.b.step([eq('b', N(p.b))], { label: 'b を求める', desc: m.n === 0 ? `$b$ は $${N(p.b)}$` : `$${N(y0)}${m.n > 0 ? '-' : '+'}${N(Q(Math.abs(m.n), m.d))}=${N(p.b)}$` });
  c.b.step([ctr(o.noDom ? `y=${f}` : `y=${f}\u3000(${dom(p)})`)], { label: '式ができた', desc: p.b.n === 0 ? `傾き $${N(p.a)}$、切片 $0$。この線をのばすと、原点を通る` : `傾き $${N(p.a)}$、切片 $${N(p.b)}$ の一次関数` });
}

/* ---- x から y ---- */

/** build は「まだ式が分からないので、使う区間の式を、ここでつくる」とき（グラフだけが分かっている問題） */
export function useAt(c: Ctx, x: Rat, o: { goal: string; keep?: Partial<Look>; label?: string; build?: (i: number) => void }): Rat {
  const i = pieceAt(c.pcs, x),
    p = c.pcs[i],
    y = yAt(p, x);
  const base = (t: number, m: Mark, yv?: Rat): Look => c.look(t, { ...(yv ? { yv } : {}), ...(t === qnum(x) ? { xv: x } : {}), ...o.keep, hot: [`${c.id}${i}`], marks: [...(o.keep?.marks ?? []), m] });
  if (c.pcs.length > 1) {
    const edge = qeq(x, p.x1) && i < c.pcs.length - 1;
    c.b.add([ctr(`#b{${N(x)}}\u3000"は"\u3000${dom(p)}\u3000"の中"`)], {
      label: o.build ? 'どの区間かきめる' : 'どの式を使うかきめる',
      goal: `$x=${N(x)}$ が、どの変域に入るかを見る`,
      desc: `$x=${N(x)}$ は「${c.names[i]}」。${o.build ? 'この区間の式を使う' : `$y=${lin(p.a, p.b)}$ を使う`}${edge ? '（さかい目なので、次の式に入れても同じ値になる）' : ''}`,
      quiz: o.build ? choose(
        `${c.when(`$${N(x)}$`)}は、グラフのどの区間？`,
        c.names[i],
        c.pcs.map((q, j): Ng | null => (j === i || (edge && j === i + 1) ? null : [c.names[j], `そこは $${dom(q)}$ の間だよ`])),
      ) : chooseVal(
        `${c.when(`$${N(x)}$`)}を求めるのに、どの式を使う？`,
        `$y=${lin(p.a, p.b)}$`,
        c.pcs.map((q, j): Ng | null => (j === i || (edge && j === i + 1) ? null : [`$y=${lin(q.a, q.b)}$`, `その式が使えるのは、$${dom(q)}$ のときだよ`])),
      ),
      why: whyPieces(c, { hide: !!o.build, rule: '変わり方がちがう所では、直線の傾きもちがう。式には、使える $x$ の範囲（変域）がある。', warn: '変域の外の $x$ を入れると、まちがった値が出てしまう。' }),
      ...c.D.run(0, qnum(x), (t) => ({ ...base(t, mk(x, y, { yt: '"？"', noDot: true })), now: [c.id] })),
    });
  }
  if (p.a.n !== 0) o.build?.(i);
  if (p.a.n === 0) {
    c.b.add([ctr(`y=${N(y)}`)], {
      label: `y の値を読む`,
      goal: o.goal,
      desc: `この間は、${c.yn}が変わらない。いつでも $y=${N(y)}$`,
      quiz: chooseVal(`$x=${N(x)}$ のときの $y$ は、どれ？`, `$y=${N(y)}$`, [
        ['$y=0$', '水平な線は「0」ではなく「変わらない」という意味だよ'],
        [`$y=${N(x)}$`, `$${N(x)}$ は $x$ の値だよ`],
        [`$y=${N(qmul(y, Q(2)))}$`, 'グラフの高さを、もう一度読もう'],
      ]),
      fig: c.D.at({ ...base(qnum(x), mk(x, y, { hot: true }), y) }),
      why: whyFlat(c, i),
    });
    return y;
  }
  const m = qmul(p.a, x);
  c.b.group({
    label: o.label ?? '式に代入する',
    goal: o.goal,
    desc: `$y=${lin(p.a, p.b)}$ に $x=${N(x)}$ を入れると、$y=${N(y)}$`,
    quiz: chooseVal(`$x=${N(x)}$ のとき、$y$ はいくつ？`, `$y=${N(y)}$`, [
      p.b.n !== 0 ? [`$y=${N(m)}$`, '切片をたす（ひく）のを、わすれていないかな'] : null,
      p.b.n !== 0 ? [`$y=${N(qsub(m, p.b))}$`, '切片の符号を、たしかめよう'] : null,
      [`$y=${N(qadd(qadd(p.a, x), p.b))}$`, `$${lin(p.a, Q(0))}$ は、$${N(p.a)}×x$ のことだよ`],
      [`$y=${N(qadd(y, p.a))}$`, '1つ分ずれているよ。かけ算をたしかめよう'],
    ]),
  });
  c.b.step([ctr(`y=${lin(p.a, p.b)}`)], { label: '使う式', desc: `$x$ に $${N(x)}$ を入れる`, fig: c.D.at({ ...base(qnum(x), mk(x, y, { yt: '"？"', noDot: true })) }), fresh: true, mid: true });
  c.b.step([ctr(`y=${pMx(p.a, true)}×#b{${N(x)}}${p.b.n ? (p.b.n > 0 ? '+' : '-') + N(Q(Math.abs(p.b.n), p.b.d)) : ''}`)], {
    label: 'x に数を入れる',
    desc: `$x$ の所に $${N(x)}$ を入れる`,
    why: whyPlug(c, i, x),
    fig: c.D.at({ ...base(qnum(x), mk(x, y, { yt: '"？"', noDot: true })) }),
  });
  if (p.b.n !== 0) c.b.step([ctr(`y=${N(m)}${p.b.n > 0 ? '+' : '-'}${N(Q(Math.abs(p.b.n), p.b.d))}`)], { label: 'かけ算をする', desc: `$${pMx(p.a, true)}×${N(x)}=${N(m)}$` });
  c.b.step([ctr(`y=#c{${N(y)}}`)], { label: 'y の値が出た', desc: `${c.when(`$${N(x)}$`)}の${c.yn}は ${withU(y, c.uy)}`, fig: c.D.at({ ...base(qnum(x), mk(x, y, { hot: true }), y) }) });
  return y;
}
/** 式に入れる ＝ グラフで、x から上へ行って、y を読む */
export function whyPlug(c: Ctx, i: number, x: Rat): Why {
  const p = c.pcs[i],
    y = yAt(p, x);
  const f = (k: number) =>
    c.D.at(
      c.look(qnum(x), {
        hot: [`${c.id}${i}`],
        marks: [k === 0 ? mk(x, Q(0), { yt: null, noDot: true }) : mk(x, y, { yt: k === 1 ? null : N(y), hot: k === 1 })],
        alt: ['横の軸で x の値をさがす', '上へ行って、グラフの線にぶつかる', '左へ行って、y の値を読む'][k],
      }),
    );
  return why('式に入れると、何が分かるの？', 'グラフの上の点は、どれも式に合う $x$ と $y$ の組。$x$ を入れれば、その真上の高さ $y$ が出る。', [{ play: [f(0), f(1), f(2)], note: `$x=${N(x)}$ から上へ → 線にぶつかったら左へ → $y=${N(y)}$`, ms: 1000 }]);
}
/** 水平な線の意味 */
export function whyFlat(c: Ctx, i: number, text?: string): Why {
  const p = c.pcs[i],
    y = yAt(p, p.x0);
  const f = (k: number) => {
    const t = qnum(p.x0) + ((qnum(p.x1) - qnum(p.x0)) * k) / 2;
    return c.D.at(c.look(t, { now: [c.id], hot: [`${c.id}${i}`], marks: [mk(p.x0, y, { xt: null, noDot: true })], alt: `時間が進んでも、${c.yn}は変わらない` }));
  };
  return why('なぜ、水平な線になるの？', `$x$ は進んでも、${c.yn}（$y$）が変わらないから。グラフの高さが、同じままになる。`, [{ play: [f(0), f(1), f(2)], note: text ?? `$x$ が $${N(p.x0)}$ から $${N(p.x1)}$ までの間、$y$ はずっと $${N(y)}$`, ms: 1100 }], '水平な線は「$y=0$」ではないよ。高さを読もう。');
}

/* ---- y から x ---- */

export interface Hits {
  xs: Rat[];
  /** ずっとその値になっている区間 */
  flat: Pc | null;
}
export function hitsOf(ps: readonly Pc[], y: Rat): { i: number; x: Rat }[] {
  const out: { i: number; x: Rat }[] = [];
  ps.forEach((p, i) => {
    if (p.a.n === 0) return;
    const d = qsub(y, p.b),
      x = Q(d.n * p.a.d, d.d * p.a.n);
    if (le(p.x0, x) && le(x, p.x1) && !out.some((h) => qeq(h.x, x))) out.push({ i, x });
  });
  return out;
}
export const flatOf = (ps: readonly Pc[], y: Rat): Pc | null => ps.find((p) => p.a.n === 0 && qeq(p.b, y)) ?? null;

export function useWhen(c: Ctx, y: Rat, o: { goal: string; keep?: Partial<Look>; build?: (i: number) => void }): Hits {
  const flat = flatOf(c.pcs, y);
  const hs = hitsOf(c.pcs, y).filter((h) => !flat || (!qeq(h.x, flat.x0) && !qeq(h.x, flat.x1)));
  const T1 = qnum(c.pcs[c.pcs.length - 1].x1);
  const hline =
    (k: number) =>
    (B: { g: { horiz: Duo['g']['horiz']; x1: number } }): El[] =>
      B.g.horiz('hy', qnum(y), { pen: 'c', dash: true, w: 2, to: B.g.x1 * k });
  const marks = (n: number): Mark[] => hs.slice(0, n).map((h) => mk(h.x, y, { id: `h${h.i}` }));
  const ghosts = hs.map((h) => mk(h.x, y, { id: `h${h.i}`, xt: null, yt: null, hot: true }));
  const many = hs.length > 1 || (!!flat && hs.length > 0);
  if (c.pcs.length > 1) {
    const cnt = hs.length;
    const ok = flat ? `$${dom(flat)}$ の間、ずっと` : cnt ? `${cnt} 回` : '1 回もない';
    c.b.add([ctr(`y=#c{${N(y)}}`)], {
      label: 'グラフの高さで見る',
      goal: `グラフの高さが $${N(y)}$ になる所を、ぜんぶさがす`,
      desc: flat
        ? `水平な所が、ちょうど $y=${N(y)}$。$${dom(flat)}$ の間、ずっと $${N(y)}$ になっている`
        : cnt > 1
          ? `$y=${N(y)}$ の高さで線をひくと、グラフと ${cnt} か所で交わる。答えは ${cnt} つある`
          : cnt
            ? `$y=${N(y)}$ の高さで線をひくと、「${c.names[hs[0].i]}」で交わる`
            : `$y=${N(y)}$ の高さで線をひいても、グラフと交わらない`,
      quiz: choose(`$y=${N(y)}$ になるのは、何回ある？`, ok, [
        flat ? ['1 回だけ', '水平な所では、同じ値が続いているよ'] : cnt === 1 ? ['2 回', 'グラフの高さが同じ所を、左から順に見ていこう'] : ['1 回', '左から右まで、グラフをぜんぶ見よう。まだほかにもあるかな'],
        cnt === 3 ? ['2 回', 'もう1か所、かくれていないかな'] : ['3 回', '線とグラフが交わる所を、数えてみよう'],
        cnt ? ['1 回もない', `グラフの高さが $${N(y)}$ になる所を、さがしてみよう`] : null,
      ]),
      why: why('なぜ、横の線をひくの？', `同じ高さの所は、どこも $y=${N(y)}$。横の線とグラフが交わる所の $x$ が、答えになる。`, [
        { play: [0.02, 0.5, 1].map((k) => c.D.at({ ...c.look(T1 * k, { ...o.keep, marks: k === 1 ? ghosts : [] }), on: hline(k), alt: `y が ${N(y)} の高さの横の線` })), note: `横の線は、$y=${N(y)}$ の点の集まり`, ms: 1000 },
      ], '見つけた1つで終わりにしないで、右のはしまで見よう。'),
      fig: c.D.at({ ...c.look(0, { ...o.keep, marks: ghosts }), on: hline(1) }),
    });
  }
  if (flat && !hs.length) return { xs: [], flat };
  hs.forEach((h, n) => {
    const p = c.pcs[h.i];
    o.build?.(h.i);
    const E = new LinEq(lin(p.a, p.b), N(y));
    const fig = c.D.at({ ...c.look(qnum(h.x), { ...o.keep, xv: null, yv: y, hot: [`${c.id}${h.i}`], marks: [...marks(n), mk(h.x, y, { id: `h${h.i}`, xt: '"？"', hot: true })] }), on: hline(1) });
    const done = c.D.at({ ...c.look(qnum(h.x), { ...o.keep, xv: h.x, yv: y, hot: [`${c.id}${h.i}`], marks: marks(n + 1) }), on: hline(1) });
    const nth = many ? `${n + 1}つ目の` : '';
    const line = E.line();
    c.b.add(line, {
      label: `${nth}方程式をつくる`,
      goal: c.pcs.length > 1 ? `「${c.names[h.i]}」の式で、$y=${N(y)}$ とおく` : o.goal,
      desc: `$y=${lin(p.a, p.b)}$ の $y$ に $${N(y)}$ を入れる`,
      quiz: chooseVal(c.pcs.length > 1 ? `「${c.names[h.i]}」で $y=${N(y)}$ になる時を求める式は？` : `$y=${N(y)}$ になる時を求める式は、どれ？`, `$${lin(p.a, p.b)}=${N(y)}$`, [
        [`$y=${pMx(p.a, true)}×${N(y)}${p.b.n ? (p.b.n > 0 ? '+' : '-') + N(Q(Math.abs(p.b.n), p.b.d)) : ''}$`, `$${N(y)}$ は $x$ ではなく、$y$ の値だよ`],
        ...c.pcs.map((q, j): Ng | null => (o.build || j === h.i || q.a.n === 0 ? null : [`$${lin(q.a, q.b)}=${N(y)}$`, `それは「${c.names[j]}」の式だよ`])),
        p.b.n !== 0 ? [`$${lin(p.a, Q(0))}=${N(y)}$`, '切片をわすれていないかな'] : null,
        p.b.n !== 0 ? [`$${lin(p.a, qneg(p.b))}=${N(y)}$`, '切片の符号を、たしかめよう'] : null,
        [`$${lin(qneg(p.a), p.b)}=${N(y)}$`, '傾きの符号を、たしかめよう'],
      ]),
      fig: p.b.n === 0 && qeq(p.a, Q(1)) ? done : fig,
      why: whyBack(c, h.i, y, h.x),
      fresh: true,
    });
    solveX(c.b, E, { label: many ? `${n + 1}つ目の x を求める` : 'x を求める', goal: `方程式を解いて、$x$ の値を求める`, done });
  });
  return { xs: hs.map((h) => h.x), flat };
}
/** y から x：グラフを、左から右、そして下へ読む */
function whyBack(c: Ctx, i: number, y: Rat, x: Rat): Why {
  const p = c.pcs[i];
  const f = (k: number) =>
    c.D.at(
      c.look(qnum(x), {
        xv: null,
        yv: y,
        hot: [`${c.id}${i}`],
        marks: [k === 0 ? mk(Q(0), y, { xt: null, noDot: true }) : mk(x, y, { xt: null, hot: true }), k === 2 ? mk(x, y, { xt: '"？"', id: 'q' , noDot: true }) : null],
        alt: ['たての軸で y の値をさがす', '右へ行って、グラフの線にぶつかる', '下へ行って、x の値を読む'][k],
      }),
    );
  return why('y が分かっているときは、どうするの？', '式の $y$ に、分かっている数を入れる。すると、$x$ だけの方程式になる。', [
    { play: [f(0), f(1), f(2)], note: `$y=${N(y)}$ から右へ → 線にぶつかったら下へ → $x$ が分かる`, ms: 1000 },
    { lines: [ctr(`y=${lin(p.a, p.b)}`), ctr(`${N(y)}=${lin(p.a, p.b)}`)] },
  ]);
}
/** 一次方程式を、1まとまりで解く。もう x＝数 になっているときは、何もしない */
export function solveX(b: Builder, E: LinEq, o: { label: string; goal: string; done: ReturnType<Duo['at']>; quiz?: boolean }): Rat {
  const r = E.root!;
  /* はじめから x＝○ の形なら、解く手はいらない */
  if (/^x=/.test(E.text())) return r;
  E.solve(b, { fold: o.label, goal: o.goal, ...(o.quiz === false ? { quiz: false } : {}), fig: (d) => (d ? { fig: o.done } : null) });
  /* 図や答えは小数で書くので、分数で出た解を小数になおしておく */
  if (r.d > 1 && !N(r).includes('[')) b.step([ctr(`x=[${r.n}/${r.d}]=${N(r)}`)], { label: '小数になおす', desc: `$${r.n}÷${r.d}=${N(r)}$`, fig: o.done });
  return r;
}
/** 折れ目から数えなおす、べつの確かめ方 */
export function checkFrom(c: Ctx, x: Rat): string {
  const i = pieceAt(c.pcs, x),
    p = c.pcs[i],
    y0 = yAt(p, p.x0),
    d = qsub(x, p.x0),
    m = qmul(p.a, d),
    y = yAt(p, x);
  if (p.a.n === 0) return `$${dom(p)}$ の間は、$y$ が変わらない。だから $${N(y)}$ のまま。`;
  if (d.n === 0) return `$x=${N(x)}$ は、ちょうどさかい目。グラフの点 $(${N(x)}, ${N(y)})$ と合っている。`;
  const way = `$${N(y0)}${p.a.n > 0 ? '+' : '-'}${N(Q(Math.abs(p.a.n), p.a.d))}×${N(d)}=${N(y)}$`;
  void m;
  return i === 0 && p.x0.n === 0 ? `はじめの $${N(y0)}$ から数えても、${way}。同じになる！` : `$x=${N(p.x0)}$ のときの $${N(y0)}$ から数えると、あと $${N(d)}$ で、${way}。同じになる！`;
}
export const quizOf = (q: string, ok: string, ng: readonly (Ng | null | false)[]): Quiz[] => chooseVal(q, ok, ng);
export { calc, ctr, eq, lt };
